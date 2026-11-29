# DynamicQR Architecture

## 1. Technology Stack
- **Compute**: Cloudflare Workers (single Worker serving both API/redirects and static assets)
- **Web Framework**: Hono (`src/worker/index.ts`)
- **Primary Database**: Cloudflare D1 (`DB` binding) — source of truth for QR records and daily scan rollups
- **Edge Cache & Rate Limit Store**: Cloudflare KV (`QR_CACHE` binding) — sub-10ms redirect lookups + login rate-limit windows
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Vite (`@cloudflare/vite-plugin`), served via Workers Static Assets
- **QR Print Engine**: Client-side vector SVG & high-DPI Canvas PNG exporter (`qrcode`, Error Correction Level `H`)
- **Observability**: Workers Logs & Traces enabled (`observability.enabled` + `observability.traces.enabled`), structured JSON logging with `cf-ray` / UUID request correlation IDs

---

## 2. System Data Flows

### A. Public QR Scan Redirect (`GET /q/:slug`)
1. Worker intercepts `/q/:slug` (`run_worker_first` in `wrangler.jsonc`).
2. Looks up `slug:<slug>` in **KV** (`QR_CACHE`).
3. On KV miss, falls back to **D1** (`qr_codes`) and asynchronously backfills KV via `ctx.waitUntil()`.
4. Re-validates destination URL (`http:` / `https:` only) as defense-in-depth against open-redirect XSS.
5. Returns `302 Found` immediately with `Cache-Control: no-store, no-cache, must-revalidate, max-age=0` so phones never permanently cache stale destinations.
6. Increments `qr_codes.scan_count` and upserts `qr_scans_daily(qr_id, scan_date)` asynchronously in a D1 batch inside `ctx.waitUntil()`.

### B. Owner Authentication (`/api/auth/*`)
1. Requires `ADMIN_PASSWORD` Worker secret (fails safe with `503` if unconfigured).
2. `POST /api/auth/login` checks KV fixed-window rate limit (`rl:login:<ip>`, max 10 attempts per 15 minutes).
3. Verifies password using constant-time SHA-256 digest comparison (`timingSafeEqualStrings`).
4. Issues a stateless HMAC-SHA256 signed cookie (`dynamicqr_session`, `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS, 7-day TTL).

### C. QR Code CRUD (`/api/qr*`)
1. All writes validate inputs via `src/shared/validation.ts` (URL protocol/length, slug regex + reserved words, 6-digit hex colors).
2. Writes commit to **D1** first, then synchronously update or delete the corresponding `slug:<slug>` key in **KV**.
3. If a slug is renamed during `PATCH`, the old KV key is deleted before writing the new key.

---

## 3. Database Schema (`migrations/0001_init.sql`)
- `qr_codes`: `id` (PK), `slug` (UNIQUE), `name`, `target_url`, `is_active`, `scan_count`, `fg_color`, `bg_color`, `label`, `created_at`, `updated_at`
- `qr_scans_daily`: `(qr_id, scan_date)` composite PK, `count`, `FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE`

---

## 4. Key Design Decisions & Trade-Offs
- **302 instead of 301**: Browsers cache `301` indefinitely, which defeats editable QR codes. `302` + `Cache-Control: no-store` guarantees destination edits take effect immediately.
- **Daily rollups instead of raw scan logs**: Keeps D1 row count tiny (at most 1 row/day/QR code) so small businesses stay on the Cloudflare Free Tier indefinitely while avoiding PII storage (no IP addresses or user-agent logs stored).
- **Client-side SVG/PNG generation**: Zero server CPU cost for rendering high-resolution print assets and instant live preview while editing colors/labels.
