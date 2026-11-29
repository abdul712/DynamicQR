# Critical Components Registry

> **Read this before modifying security, redirect, or data-integrity code.**

## Protection Levels

| Level | Meaning |
| --- | --- |
| 🔴 **CRITICAL** | Security-critical. Requires explicit review and approval before any modification. |
| 🟠 **PROTECTED** | Core business logic or data integrity. Propose changes and verify no side effects. |
| 🟡 **CAUTION** | Shared configuration or schema. Verify backward compatibility. |

---

## Registered Components

| File | Level | Responsibility | Protected Symbols / Rules |
| --- | --- | --- | --- |
| `src/worker/auth.ts` | 🔴 CRITICAL | Timing-safe password verification and HMAC-SHA256 session cookies | `timingSafeEqualStrings`, `verifyAdminPassword`, `createSessionToken`, `verifySessionToken`, `buildSessionCookieHeader`. Never use `===` for secret comparison; never drop `HttpOnly` or `SameSite=Lax`. |
| `src/worker/rate-limit.ts` | 🔴 CRITICAL | KV-backed brute-force protection for `/api/auth/login` | `checkLoginRateLimit`, `recordFailedLogin`, `resetLoginRateLimit`. Never bypass or raise limits without approval. |
| `src/shared/validation.ts` | 🟠 PROTECTED | Input validation & open-redirect XSS prevention | `validateTargetUrl` (must only allow `http:` / `https:`), `validateSlug` (must block reserved routes), `validateHexColor`. |
| `src/worker/qr-service.ts` | 🟠 PROTECTED | D1 persistence and KV edge-cache synchronization | `createQrCode`, `updateQrCode`, `deleteQrCode`, `recordScan`. Always keep D1 and KV in sync; use `crypto.getRandomValues()` for slugs. |
| `src/worker/redirect.ts` | 🟠 PROTECTED | Public QR redirect engine and async scan counting | `handleQrRedirect`. Must always send `302` + `Cache-Control: no-store`, re-validate destination URL, and use `ctx.waitUntil()` for scan tracking. |
| `migrations/0001_init.sql` | 🟠 PROTECTED | D1 database schema | Never alter existing migrations in place; add new numbered migrations (`0002_*.sql`). |
| `wrangler.jsonc` | 🟡 CAUTION | Cloudflare bindings, routing, and observability | Preserve `run_worker_first` routes (`/api/*`, `/q/*`, `/health`) and `observability` settings. |
