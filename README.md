<div align="center">

<h1>DynamicQR — Print once, edit the link forever</h1>

<a href="https://dynamicqr.mabdulrahim.workers.dev">
  <img src="./assets/logo.svg" alt="DynamicQR Logo" width="160" height="160" />
</a>

<br />
<br />

<p>
  <a href="https://github.com/abdul712/DynamicQR/releases"><img src="https://img.shields.io/badge/release-v1.0.0-163300?style=flat-square" alt="Release v1.0.0" /></a>
  <a href="https://github.com/abdul712/DynamicQR/actions/workflows/ci.yml"><img src="https://github.com/abdul712/DynamicQR/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-Personal%20Use-9FE870?style=flat-square&labelColor=163300" alt="License: Personal Use" /></a>
  <a href="https://workers.cloudflare.com/"><img src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1%20%2B%20KV-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers + D1 + KV" /></a>
  <a href="https://dynamicqr.mabdulrahim.workers.dev"><img src="https://img.shields.io/badge/demo-live-0f5c46?style=flat-square" alt="Live Demo" /></a>
</p>

<p>
  <a href="https://dynamicqr.mabdulrahim.workers.dev"><strong>Live Demo</strong></a>
  &nbsp;•&nbsp;
  <a href="#core-features"><strong>Features</strong></a>
  &nbsp;•&nbsp;
  <a href="#1-click-deploy-to-cloudflare"><strong>1-Click Deploy</strong></a>
  &nbsp;•&nbsp;
  <a href="#local-development"><strong>Local Setup</strong></a>
  &nbsp;•&nbsp;
  <a href="#api-reference"><strong>API Reference</strong></a>
  &nbsp;•&nbsp;
  <a href="#license--usage-terms"><strong>License</strong></a>
</p>

<br />

<a href="https://dynamicqr.mabdulrahim.workers.dev">
  <img src="./assets/demo.gif" alt="DynamicQR Product Walkthrough" width="820" />
</a>

<p>
  <sub>13-second walkthrough: Free Print-Ready QR Studio → Seasonal Edge Redirects → Owner Dashboard → Vector SVG / 2048px PNG Export → Help Guide (<a href="./assets/demo.mp4">Download HD MP4</a>)</sub>
</p>

</div>

---

DynamicQR is a self-hosted, source-available dynamic QR code manager built on a single **Cloudflare Worker + D1 + KV** deployment. Fork a copy, deploy it to your own Cloudflare account, and manage your own editable QR codes with zero expiration.

> **Personal Use Only:** This repository is free to self-host and manage on your own Cloudflare account for **personal, non-commercial use only**. You may not sell, resell, white-label, or monetize DynamicQR as a hosted/managed service for others. See [LICENSE](./LICENSE) for full terms.

## Core Features

- **Editable Destination URLs**: Every QR code points to a permanent short link (`/q/:slug`) on your own domain. Change where it redirects anytime without reprinting menus, flyers, or yard signs.
- **Fast Edge Redirects (KV + D1)**: Redirects resolve from Cloudflare KV at the edge in milliseconds, with automatic D1 fallback and `Cache-Control: no-store` so URL updates apply immediately.
- **Basic, Privacy-Friendly Scan Counts**: Tracks total scans and 14-day daily rollups asynchronously via `ctx.waitUntil()` — no cookies, no user tracking, no slowdown.
- **Print-Ready SVG & High-DPI PNG Exporter**: Built-in print studio generating crisp vector SVG and 1024px/2048px PNG files with **Error Correction Level H** (30% damage recovery), custom ink/paper colors, and optional CTA labels (e.g., *"SCAN FOR MENU"*).
- **Zero Expiration**: Your QR codes live on your own Cloudflare account and never expire.

---

## 1-Click Deploy to Cloudflare

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/abdul712/DynamicQR)

After deploying:
1. Open your Worker in the Cloudflare Dashboard → **Settings → Variables and Secrets**.
2. Add a secret named `ADMIN_PASSWORD` (and optionally `SESSION_SECRET` — a random 32+ character string).
3. Run the D1 schema migration (`npm run db:migrate:remote`) if not automatically applied during deploy.
4. Visit your Worker URL and sign in.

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

## License & Usage Terms

This repository is licensed under the **DynamicQR Personal Use Only License** ([LICENSE](./LICENSE)):

- **Allowed**: Download, fork, modify, and self-host on your own Cloudflare account for your own **personal, non-commercial use**.
- **Not allowed**: Selling, reselling, white-labeling, deploying for paid clients, or offering DynamicQR as a hosted/managed SaaS service without a separate written commercial license.

---

## Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, data flows, and trade-offs.
- [CRITICAL_COMPONENTS.md](./CRITICAL_COMPONENTS.md) — Security and data-integrity component registry.
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Contribution guidelines.
