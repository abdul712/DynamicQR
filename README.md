# DynamicQR

**Print once. Edit the destination forever. Zero subscription ransom.**

DynamicQR is a self-hosted, open-source dynamic QR code manager built for restaurants, realtors, local shops, and event hosts. It replaces \$15–\$49/mo QR SaaS tools with a single **Cloudflare Worker + D1 + KV** deployment that runs comfortably on the **Cloudflare Cardless Free Tier**.

## Core Features

- **Editable Destination URLs**: Every QR code points to a permanent short link (`/q/:slug`) on your own domain. Change where it redirects anytime without reprinting menus, flyers, or yard signs.
- **Fast Edge Redirects (KV + D1)**: Redirects resolve from Cloudflare KV at the edge in milliseconds, with automatic D1 fallback and `Cache-Control: no-store` so URL updates apply immediately.
- **Basic, Privacy-Friendly Scan Counts**: Tracks total scans and 14-day daily rollups asynchronously via `ctx.waitUntil()` — no cookies, no user tracking, no slowdown.
- **Print-Ready SVG & High-DPI PNG Exporter**: Built-in print studio generating crisp vector SVG and 1024px/2048px PNG files with **Error Correction Level H** (30% damage recovery), custom brand ink/paper colors, and optional CTA labels (e.g., *"SCAN FOR MENU"*).
- **Zero Expiration**: Your QR codes live on your own Cloudflare account and never expire.

---

## 1-Click Deploy to Cloudflare (Cardless Free Tier)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/your-org/dynamicqr)

After deploying:
1. Open your Worker in the Cloudflare Dashboard → **Settings → Variables and Secrets**.
2. Add a secret named `ADMIN_PASSWORD` (and optionally `SESSION_SECRET` — a random 32+ character string).
3. Run the D1 schema migration (`npm run db:migrate:remote`) if not automatically applied during deploy.
4. Visit your Worker URL and sign in!

---

## Local Development

### Prerequisites
- Node.js 20+
- npm 10+

### Setup & Run
```bash
# 1. Install dependencies
npm install

# 2. Configure local admin password
cp .dev.vars.example .dev.vars
# Edit .dev.vars and set ADMIN_PASSWORD

# 3. Apply D1 schema migration locally
npm run db:migrate:local

# 4. Start local Worker + React dashboard (single command)
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) and sign in with the `ADMIN_PASSWORD` from `.dev.vars`.

### Useful Scripts
| Script | Purpose |
| --- | --- |
| `npm run dev` | Run Workers runtime + React Vite dev server together |
| `npm run typecheck` | Type-check both client and Worker TypeScript projects |
| `npm test` | Run Vitest unit and Worker integration tests |
| `npm run build` | Build production Worker bundle + static assets |
| `npm run deploy` | Build and deploy to Cloudflare Workers via Wrangler |
| `npm run db:migrate:local` | Apply D1 migrations to local dev database |
| `npm run db:migrate:remote` | Apply D1 migrations to production D1 database |

---

## Production Deployment (CLI)

```bash
# 1. Authenticate with Cloudflare
npx wrangler login

# 2. Create D1 database and KV namespace (one-time)
npx wrangler d1 create dynamicqr-db
npx wrangler kv namespace create QR_CACHE
# Paste the returned database_id and KV id into wrangler.jsonc

# 3. Apply D1 schema to production
npm run db:migrate:remote

# 4. Set required secrets
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET

# 5. Build and deploy
npm run deploy
```

---

## API Reference

| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /q/:slug` | Public | `302 Found` redirect to current destination URL (records scan asynchronously). Returns `410` if paused, `404` if missing. |
| `GET /health` | Public | Readiness probe verifying D1 and KV connectivity. |
| `GET /api/auth/status` | Public | Returns `{ configured, authenticated }`. |
| `POST /api/auth/login` | Public | Verifies `ADMIN_PASSWORD` (rate-limited: 10 attempts / 15m per IP) and sets `HttpOnly` HMAC session cookie. |
| `POST /api/auth/logout` | Public | Clears session cookie. |
| `GET /api/stats` | Owner | Aggregate counts (`totalCodes`, `activeCodes`, `totalScans`, `scansLast7Days`). |
| `GET /api/qr` | Owner | Lists all QR codes with 14-day daily scan history. |
| `POST /api/qr` | Owner | Creates a QR code in D1 and syncs `slug:<slug>` to KV. |
| `GET /api/qr/:id` | Owner | Fetches a single QR code with 14-day scan history. |
| `PATCH /api/qr/:id` | Owner | Updates destination URL, name, slug, active state, or print styling; immediately syncs KV. |
| `DELETE /api/qr/:id` | Owner | Deletes QR code and its daily scan rollups from D1 and removes the KV entry. |

---

## Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, data flows, and trade-offs.
- [CRITICAL_COMPONENTS.md](./CRITICAL_COMPONENTS.md) — Security and data-integrity component registry.
