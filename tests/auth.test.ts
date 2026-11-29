import { describe, expect, it } from "vitest";
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createSessionToken,
  extractCookie,
  SESSION_COOKIE_NAME,
  timingSafeEqualStrings,
  verifyAdminPassword,
  verifySessionToken,
} from "../src/worker/auth.ts";
import type { WorkerEnv } from "../src/worker/types.ts";

const mockEnv = {
  ADMIN_PASSWORD: "super-secret-bakery-password",
  SESSION_SECRET: "0123456789abcdef0123456789abcdef",
} as unknown as WorkerEnv;

describe("auth security primitives", () => {
  it("compares strings in constant time", async () => {
    expect(await timingSafeEqualStrings("abc", "abc")).toBe(true);
    expect(await timingSafeEqualStrings("abc", "abcd")).toBe(false);
    expect(await timingSafeEqualStrings("abc", "abd")).toBe(false);
  });

  it("verifies admin password and rejects when unconfigured", async () => {
    expect(await verifyAdminPassword(mockEnv, "super-secret-bakery-password")).toBe(true);
    expect(await verifyAdminPassword(mockEnv, "wrong-password")).toBe(false);

    const unconfigured = {} as unknown as WorkerEnv;
    expect(await verifyAdminPassword(unconfigured, "anything")).toBe(false);
  });

  it("issues and verifies signed HMAC session tokens", async () => {
    const now = 1_750_000_000_000;
    const token = await createSessionToken(mockEnv, now);

    expect(await verifySessionToken(mockEnv, token, now + 1000)).toBe(true);

    // Tampered payload
    const [payload, sig] = token.split(".");
    expect(await verifySessionToken(mockEnv, `${payload}x.${sig}`, now + 1000)).toBe(false);

    // Expired token (> 7 days later)
    const eightDaysLater = now + 8 * 24 * 60 * 60 * 1000;
    expect(await verifySessionToken(mockEnv, token, eightDaysLater)).toBe(false);
  });

  it("formats and extracts HttpOnly cookies safely", () => {
    const header = buildSessionCookieHeader("tok123", true);
    expect(header).toContain(`${SESSION_COOKIE_NAME}=tok123`);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Secure");

    const extracted = extractCookie(`foo=bar; ${SESSION_COOKIE_NAME}=tok123; baz=1`, SESSION_COOKIE_NAME);
    expect(extracted).toBe("tok123");

    const cleared = buildClearSessionCookieHeader(false);
    expect(cleared).toContain("Max-Age=0");
    expect(cleared).not.toContain("Secure");
  });
});
