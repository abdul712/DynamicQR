/**
 * 🟠 PROTECTED COMPONENT - PROPOSE CHANGES BEFORE MODIFYING
 *
 * This file contains: Edge redirect resolution (KV-first with D1 fallback)
 * and non-blocking scan counting via ctx.waitUntil().
 *
 * @protected handleQrRedirect
 *
 * Read /ARCHITECTURE.md and /CRITICAL_COMPONENTS.md first.
 */

import type { Context } from "hono";
import { validateTargetUrl } from "../shared/validation.ts";
import { logEvent } from "./logger.ts";
import {
  getQrBySlugFromDb,
  kvKeyForSlug,
  recordScan,
  syncKvEntry,
} from "./qr-service.ts";
import type { KvQrEntry, WorkerEnv } from "./types.ts";

function renderStatusHtml(title: string, message: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — DynamicQR</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fafaf9; color: #1c1917; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
    .card { max-width: 420px; width: 100%; background: #ffffff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 32px; text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,0.04); }
    h1 { margin: 0 0 8px; font-size: 20px; font-weight: 600; }
    p { margin: 0; color: #57534e; font-size: 15px; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
}

export async function handleQrRedirect(
  c: Context<{ Bindings: WorkerEnv; Variables: { requestId: string } }>,
): Promise<Response> {
  const slug = c.req.param("slug")?.trim().toLowerCase();
  const requestId = c.get("requestId");

  if (!slug || slug.length > 64) {
    return c.html(
      renderStatusHtml("QR code not found", "This QR code link is invalid."),
      404,
      { "Cache-Control": "no-store" },
    );
  }

  let entry: KvQrEntry | null = null;
  let cacheStatus: "hit" | "miss" = "hit";

  const cached = await c.env.QR_CACHE.get(kvKeyForSlug(slug));
  if (cached) {
    try {
      entry = JSON.parse(cached) as KvQrEntry;
    } catch {
      entry = null;
    }
  }

  if (!entry) {
    cacheStatus = "miss";
    entry = await getQrBySlugFromDb(c.env, slug);
    if (entry) {
      const backfill = entry;
      c.executionCtx.waitUntil(
        syncKvEntry(c.env.QR_CACHE, slug, backfill).catch((err) => {
          logEvent("warn", "kv_backfill_failed", {
            requestId,
            slug,
            error: String(err),
          });
        }),
      );
    }
  }

  if (!entry) {
    return c.html(
      renderStatusHtml(
        "QR code not found",
        "This link doesn't exist or has been removed by its owner.",
      ),
      404,
      { "Cache-Control": "no-store" },
    );
  }

  if (!entry.isActive) {
    return c.html(
      renderStatusHtml(
        "QR code paused",
        "This QR code is temporarily paused by its owner. Please check back later.",
      ),
      410,
      { "Cache-Control": "no-store" },
    );
  }

  // Defense-in-depth: always validate stored destination URL before redirecting
  const safeUrl = validateTargetUrl(entry.targetUrl);
  if (!safeUrl.ok) {
    logEvent("error", "invalid_stored_target_url", {
      requestId,
      qrId: entry.id,
      slug,
    });
    return c.html(
      renderStatusHtml(
        "Invalid destination",
        "This QR code points to an invalid URL. Please contact the owner.",
      ),
      502,
      { "Cache-Control": "no-store" },
    );
  }

  // Count real GET scans asynchronously without delaying the redirect
  if (c.req.method === "GET") {
    const qrId = entry.id;
    c.executionCtx.waitUntil(
      recordScan(c.env, qrId).catch((err) => {
        logEvent("error", "scan_record_failed", {
          requestId,
          qrId,
          slug,
          error: String(err),
        });
      }),
    );
  }

  logEvent("info", "qr_redirect", {
    requestId,
    slug,
    cacheStatus,
  });

  return new Response(null, {
    status: 302,
    headers: {
      Location: safeUrl.value,
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      Pragma: "no-cache",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
