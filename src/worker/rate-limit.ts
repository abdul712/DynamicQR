/**
 * 🔴 CRITICAL COMPONENT - DO NOT MODIFY WITHOUT APPROVAL
 *
 * This file contains: KV-backed fixed-window rate limiting for authentication.
 *
 * @protected checkLoginRateLimit, recordFailedLogin, resetLoginRateLimit
 *
 * Read /ARCHITECTURE.md and /CRITICAL_COMPONENTS.md first.
 */

const LOGIN_WINDOW_SECONDS = 15 * 60; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 10;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

function getKey(clientIp: string): string {
  return `rl:login:${clientIp}`;
}

export async function checkLoginRateLimit(
  kv: KVNamespace,
  clientIp: string,
): Promise<RateLimitResult> {
  const raw = await kv.get(getKey(clientIp));
  const count = raw ? Number.parseInt(raw, 10) : 0;
  const safeCount = Number.isFinite(count) && count > 0 ? count : 0;

  if (safeCount >= MAX_LOGIN_ATTEMPTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: LOGIN_WINDOW_SECONDS,
    };
  }

  return {
    allowed: true,
    remaining: MAX_LOGIN_ATTEMPTS - safeCount,
    retryAfterSeconds: 0,
  };
}

export async function recordFailedLogin(
  kv: KVNamespace,
  clientIp: string,
): Promise<void> {
  const key = getKey(clientIp);
  const raw = await kv.get(key);
  const current = raw ? Number.parseInt(raw, 10) : 0;
  const next = (Number.isFinite(current) && current > 0 ? current : 0) + 1;
  await kv.put(key, String(next), { expirationTtl: LOGIN_WINDOW_SECONDS });
}

export async function resetLoginRateLimit(
  kv: KVNamespace,
  clientIp: string,
): Promise<void> {
  await kv.delete(getKey(clientIp));
}
