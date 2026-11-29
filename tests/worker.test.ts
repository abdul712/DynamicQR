import { describe, expect, it } from "vitest";
import { app } from "../src/worker/index.ts";
import { kvKeyForSlug } from "../src/worker/qr-service.ts";
import type { WorkerEnv } from "../src/worker/types.ts";

interface StoredQrRow {
  id: string;
  slug: string;
  name: string;
  target_url: string;
  is_active: number;
  scan_count: number;
  fg_color: string;
  bg_color: string;
  label: string;
  created_at: string;
  updated_at: string;
}

/**
 * Lightweight deterministic in-memory KV + D1 mock for CI-friendly Worker integration tests.
 */
function createMockEnv(overrides: Partial<WorkerEnv> = {}) {
  const kvStore = new Map<string, string>();
  const qrRows = new Map<string, StoredQrRow>();
  const dailyScans = new Map<string, number>(); // `${qr_id}::${scan_date}` -> count

  const kv = {
    async get(key: string) {
      return kvStore.get(key) ?? null;
    },
    async put(key: string, value: string) {
      kvStore.set(key, value);
    },
    async delete(key: string) {
      kvStore.delete(key);
    },
  } as unknown as KVNamespace;

  function makeStatement(sql: string, params: unknown[] = []) {
    const normalized = sql.replace(/\s+/g, " ").trim();

    const execute = async () => {
      if (normalized === "SELECT 1") {
        return { first: { "1": 1 }, results: [{ "1": 1 }] };
      }

      if (normalized.startsWith("INSERT INTO qr_codes")) {
        const [id, slug, name, target_url, fg_color, bg_color, label, created_at, updated_at] =
          params as string[];
        qrRows.set(id, {
          id,
          slug,
          name,
          target_url,
          is_active: 1,
          scan_count: 0,
          fg_color,
          bg_color,
          label,
          created_at,
          updated_at,
        });
        return { first: null, results: [] };
      }

      if (normalized.startsWith("SELECT id FROM qr_codes WHERE slug = ? AND id != ?")) {
        const [slug, id] = params as [string, string];
        const found = [...qrRows.values()].find((r) => r.slug === slug && r.id !== id);
        return { first: found ? { id: found.id } : null, results: [] };
      }

      if (normalized.startsWith("SELECT id FROM qr_codes WHERE slug = ?")) {
        const [slug] = params as [string];
        const found = [...qrRows.values()].find((r) => r.slug === slug);
        return { first: found ? { id: found.id } : null, results: [] };
      }

      if (normalized.startsWith("SELECT slug FROM qr_codes WHERE id = ?")) {
        const [id] = params as [string];
        const found = qrRows.get(id);
        return { first: found ? { slug: found.slug } : null, results: [] };
      }

      if (normalized.startsWith("SELECT id, target_url, is_active FROM qr_codes WHERE slug = ?")) {
        const [slug] = params as [string];
        const found = [...qrRows.values()].find((r) => r.slug === slug);
        return {
          first: found
            ? { id: found.id, target_url: found.target_url, is_active: found.is_active }
            : null,
          results: [],
        };
      }

      if (normalized.startsWith("SELECT") && normalized.includes("FROM qr_codes WHERE id = ?")) {
        const [id] = params as [string];
        return { first: qrRows.get(id) ?? null, results: [] };
      }

      if (normalized.includes("FROM qr_codes ORDER BY created_at DESC")) {
        const rows = [...qrRows.values()].sort((a, b) =>
          b.created_at.localeCompare(a.created_at),
        );
        return { first: rows[0] ?? null, results: rows };
      }

      if (normalized.startsWith("UPDATE qr_codes SET slug = ?")) {
        const [slug, name, target_url, is_active, fg_color, bg_color, label, updated_at, id] =
          params as [string, string, string, number, string, string, string, string, string];
        const row = qrRows.get(id);
        if (row) {
          Object.assign(row, {
            slug,
            name,
            target_url,
            is_active,
            fg_color,
            bg_color,
            label,
            updated_at,
          });
        }
        return { first: null, results: [] };
      }

      if (normalized.startsWith("UPDATE qr_codes SET scan_count = scan_count + 1 WHERE id = ?")) {
        const [id] = params as [string];
        const row = qrRows.get(id);
        if (row) row.scan_count += 1;
        return { first: null, results: [] };
      }

      if (normalized.startsWith("INSERT INTO qr_scans_daily")) {
        const [qr_id, scan_date] = params as [string, string];
        const key = `${qr_id}::${scan_date}`;
        dailyScans.set(key, (dailyScans.get(key) ?? 0) + 1);
        return { first: null, results: [] };
      }

      if (normalized.startsWith("DELETE FROM qr_scans_daily WHERE qr_id = ?")) {
        const [qr_id] = params as [string];
        for (const k of [...dailyScans.keys()]) {
          if (k.startsWith(`${qr_id}::`)) dailyScans.delete(k);
        }
        return { first: null, results: [] };
      }

      if (normalized.startsWith("DELETE FROM qr_codes WHERE id = ?")) {
        const [id] = params as [string];
        qrRows.delete(id);
        return { first: null, results: [] };
      }

      if (normalized.startsWith("SELECT qr_id, scan_date, count FROM qr_scans_daily WHERE qr_id = ?")) {
        const [qr_id, startDate] = params as [string, string];
        const results = [...dailyScans.entries()]
          .filter(([k]) => k.startsWith(`${qr_id}::`) && k.split("::")[1] >= startDate)
          .map(([k, count]) => ({ qr_id, scan_date: k.split("::")[1], count }));
        return { first: results[0] ?? null, results };
      }

      if (normalized.startsWith("SELECT qr_id, scan_date, count FROM qr_scans_daily WHERE scan_date >=")) {
        const [startDate] = params as [string];
        const results = [...dailyScans.entries()]
          .filter(([k]) => k.split("::")[1] >= startDate)
          .map(([k, count]) => {
            const [qr_id, scan_date] = k.split("::");
            return { qr_id, scan_date, count };
          });
        return { first: results[0] ?? null, results };
      }

      if (normalized.includes("COUNT(*) AS total_codes")) {
        const all = [...qrRows.values()];
        return {
          first: {
            total_codes: all.length,
            active_codes: all.filter((r) => r.is_active === 1).length,
            total_scans: all.reduce((sum, r) => sum + r.scan_count, 0),
          },
          results: [],
        };
      }

      if (normalized.includes("AS scans_last_7_days")) {
        const [startDate] = params as [string];
        let sum = 0;
        for (const [k, count] of dailyScans.entries()) {
          if (k.split("::")[1] >= startDate) sum += count;
        }
        return { first: { scans_last_7_days: sum }, results: [] };
      }

      throw new Error(`Unhandled mock SQL: ${normalized}`);
    };

    const stmt = {
      bind(...bound: unknown[]) {
        return makeStatement(sql, bound);
      },
      async first() {
        return (await execute()).first;
      },
      async all() {
        return { results: (await execute()).results };
      },
      async run() {
        await execute();
        return { success: true };
      },
      _execute: execute,
    };

    return stmt;
  }

  const db = {
    prepare(sql: string) {
      return makeStatement(sql);
    },
    async batch(stmts: Array<{ _execute: () => Promise<unknown> }>) {
      const out = [];
      for (const s of stmts) {
        out.push(await s._execute());
      }
      return out;
    },
  } as unknown as D1Database;

  const env: WorkerEnv = {
    DB: db,
    QR_CACHE: kv,
    ADMIN_PASSWORD: "owner-password-123",
    SESSION_SECRET: "test-session-secret-at-least-32-chars",
    ...overrides,
  };

  return { env, kvStore };
}

function createExecutionContext() {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(promise: Promise<unknown>) {
      pending.push(promise);
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;
  return {
    ctx,
    async flush() {
      await Promise.all(pending);
    },
  };
}

describe("DynamicQR Worker end-to-end flows", () => {
  it("reports healthy status on /health", async () => {
    const { env } = createMockEnv();
    const { ctx } = createExecutionContext();
    const res = await app.fetch(new Request("https://qr.example.com/health"), env, ctx);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; configured: boolean };
    expect(body.status).toBe("ok");
    expect(body.configured).toBe(true);
  });

  it("blocks unauthenticated API access and supports login + rate limiting", async () => {
    const { env } = createMockEnv();
    const { ctx } = createExecutionContext();

    const unauth = await app.fetch(new Request("https://qr.example.com/api/qr"), env, ctx);
    expect(unauth.status).toBe(401);

    // 10 failed logins trigger rate limiting on the 11th
    for (let i = 0; i < 10; i++) {
      const fail = await app.fetch(
        new Request("https://qr.example.com/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "CF-Connecting-IP": "203.0.113.5",
          },
          body: JSON.stringify({ password: "wrong" }),
        }),
        env,
        ctx,
      );
      expect(fail.status).toBe(401);
    }

    const throttled = await app.fetch(
      new Request("https://qr.example.com/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "CF-Connecting-IP": "203.0.113.5",
        },
        body: JSON.stringify({ password: "owner-password-123" }),
      }),
      env,
      ctx,
    );
    expect(throttled.status).toBe(429);
  });

  it("creates, redirects, counts scans, updates destination URL live, pauses, and deletes", async () => {
    const { env, kvStore } = createMockEnv();
    const { ctx, flush } = createExecutionContext();

    // 1. Login
    const loginRes = await app.fetch(
      new Request("https://qr.example.com/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: "owner-password-123" }),
      }),
      env,
      ctx,
    );
    expect(loginRes.status).toBe(200);
    const cookie = loginRes.headers.get("set-cookie")!.split(";")[0];

    // 2. Create QR code
    const createRes = await app.fetch(
      new Request("https://qr.example.com/api/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({
          name: "Lunch Menu",
          slug: "lunch-menu",
          targetUrl: "https://bistro.example.com/spring-menu.pdf",
          label: "SCAN FOR MENU",
        }),
      }),
      env,
      ctx,
    );
    expect(createRes.status).toBe(201);
    const { item } = (await createRes.json()) as { item: { id: string; slug: string } };
    expect(item.slug).toBe("lunch-menu");
    expect(kvStore.has(kvKeyForSlug("lunch-menu"))).toBe(true);

    // 3. Scan QR code -> immediate 302 redirect + async scan count
    const scan1 = await app.fetch(
      new Request("https://qr.example.com/q/lunch-menu"),
      env,
      ctx,
    );
    expect(scan1.status).toBe(302);
    expect(scan1.headers.get("location")).toBe("https://bistro.example.com/spring-menu.pdf");
    expect(scan1.headers.get("cache-control")).toContain("no-store");
    await flush();

    // 4. Edit destination URL without changing printed slug
    const patchRes = await app.fetch(
      new Request(`https://qr.example.com/api/qr/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({
          targetUrl: "https://bistro.example.com/summer-menu.pdf",
        }),
      }),
      env,
      ctx,
    );
    expect(patchRes.status).toBe(200);

    // 5. Same printed QR now redirects to the updated menu!
    const scan2 = await app.fetch(
      new Request("https://qr.example.com/q/lunch-menu"),
      env,
      ctx,
    );
    expect(scan2.status).toBe(302);
    expect(scan2.headers.get("location")).toBe("https://bistro.example.com/summer-menu.pdf");
    await flush();

    // 6. Verify KV miss falls back to D1 and backfills KV
    kvStore.delete(kvKeyForSlug("lunch-menu"));
    const scan3 = await app.fetch(
      new Request("https://qr.example.com/q/lunch-menu"),
      env,
      ctx,
    );
    expect(scan3.status).toBe(302);
    await flush();
    expect(kvStore.has(kvKeyForSlug("lunch-menu"))).toBe(true);

    // 7. Verify scan counts recorded accurately
    const statsRes = await app.fetch(
      new Request("https://qr.example.com/api/stats", {
        headers: { Cookie: cookie },
      }),
      env,
      ctx,
    );
    const stats = (await statsRes.json()) as { totalScans: number; scansLast7Days: number };
    expect(stats.totalScans).toBe(3);
    expect(stats.scansLast7Days).toBe(3);

    // 8. Pause QR -> returns 410 Gone
    await app.fetch(
      new Request(`https://qr.example.com/api/qr/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ isActive: false }),
      }),
      env,
      ctx,
    );
    const pausedScan = await app.fetch(
      new Request("https://qr.example.com/q/lunch-menu"),
      env,
      ctx,
    );
    expect(pausedScan.status).toBe(410);

    // 9. Delete QR -> KV cleared -> 404
    const delRes = await app.fetch(
      new Request(`https://qr.example.com/api/qr/${item.id}`, {
        method: "DELETE",
        headers: { Cookie: cookie },
      }),
      env,
      ctx,
    );
    expect(delRes.status).toBe(200);
    expect(kvStore.has(kvKeyForSlug("lunch-menu"))).toBe(false);

    const missingScan = await app.fetch(
      new Request("https://qr.example.com/q/lunch-menu"),
      env,
      ctx,
    );
    expect(missingScan.status).toBe(404);
  });
});
