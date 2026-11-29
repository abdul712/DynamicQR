/**
 * 🟠 PROTECTED COMPONENT - PROPOSE CHANGES BEFORE MODIFYING
 *
 * This file contains: D1 persistence and KV edge-cache synchronization for
 * QR codes and daily scan rollups.
 *
 * @protected kvKeyForSlug, syncKvEntry, createQrCode, updateQrCode, deleteQrCode, recordScan
 *
 * Read /ARCHITECTURE.md and /CRITICAL_COMPONENTS.md first.
 */

import type {
  CreateQrInput,
  DailyScanPoint,
  DashboardStats,
  QrCodeRecord,
  QrCodeWithStats,
  UpdateQrInput,
} from "../shared/types.ts";
import type { KvQrEntry, WorkerEnv } from "./types.ts";

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // unambiguous lowercase
const DEFAULT_SLUG_LENGTH = 7;
const DAILY_HISTORY_DAYS = 14;

interface QrCodeRow {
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

interface DailyScanRow {
  qr_id: string;
  scan_date: string;
  count: number;
}

export function kvKeyForSlug(slug: string): string {
  return `slug:${slug.toLowerCase()}`;
}

export function generateRandomSlug(length: number = DEFAULT_SLUG_LENGTH): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

export function getUtcDateString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function mapRowToRecord(row: QrCodeRow): QrCodeRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    targetUrl: row.target_url,
    isActive: row.is_active === 1,
    scanCount: row.scan_count,
    fgColor: row.fg_color,
    bgColor: row.bg_color,
    label: row.label,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function buildDateRange(days: number, now: Date = new Date()): string[] {
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - i,
    ));
    dates.push(getUtcDateString(d));
  }
  return dates;
}

export async function syncKvEntry(
  kv: KVNamespace,
  slug: string,
  entry: KvQrEntry,
): Promise<void> {
  await kv.put(kvKeyForSlug(slug), JSON.stringify(entry));
}

export async function deleteKvEntry(
  kv: KVNamespace,
  slug: string,
): Promise<void> {
  await kv.delete(kvKeyForSlug(slug));
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export async function listQrCodesWithStats(
  env: WorkerEnv,
): Promise<QrCodeWithStats[]> {
  const dateRange = buildDateRange(DAILY_HISTORY_DAYS);
  const startDate = dateRange[0];

  const [codesResult, dailyResult] = await Promise.all([
    env.DB.prepare(
      `SELECT id, slug, name, target_url, is_active, scan_count,
              fg_color, bg_color, label, created_at, updated_at
       FROM qr_codes
       ORDER BY created_at DESC`,
    ).all<QrCodeRow>(),
    env.DB.prepare(
      `SELECT qr_id, scan_date, count
       FROM qr_scans_daily
       WHERE scan_date >= ?`,
    )
      .bind(startDate)
      .all<DailyScanRow>(),
  ]);

  const byQrId = new Map<string, Map<string, number>>();
  for (const row of dailyResult.results ?? []) {
    let dayMap = byQrId.get(row.qr_id);
    if (!dayMap) {
      dayMap = new Map<string, number>();
      byQrId.set(row.qr_id, dayMap);
    }
    dayMap.set(row.scan_date, row.count);
  }

  return (codesResult.results ?? []).map((row) => {
    const dayMap = byQrId.get(row.id);
    const dailyScans: DailyScanPoint[] = dateRange.map((date) => ({
      date,
      count: dayMap?.get(date) ?? 0,
    }));
    return {
      ...mapRowToRecord(row),
      dailyScans,
    };
  });
}

export async function getQrCodeById(
  env: WorkerEnv,
  id: string,
): Promise<QrCodeWithStats | null> {
  const row = await env.DB.prepare(
    `SELECT id, slug, name, target_url, is_active, scan_count,
            fg_color, bg_color, label, created_at, updated_at
     FROM qr_codes
     WHERE id = ?`,
  )
    .bind(id)
    .first<QrCodeRow>();

  if (!row) return null;

  const dateRange = buildDateRange(DAILY_HISTORY_DAYS);
  const dailyResult = await env.DB.prepare(
    `SELECT qr_id, scan_date, count
     FROM qr_scans_daily
     WHERE qr_id = ? AND scan_date >= ?`,
  )
    .bind(id, dateRange[0])
    .all<DailyScanRow>();

  const dayMap = new Map<string, number>();
  for (const d of dailyResult.results ?? []) {
    dayMap.set(d.scan_date, d.count);
  }

  return {
    ...mapRowToRecord(row),
    dailyScans: dateRange.map((date) => ({
      date,
      count: dayMap.get(date) ?? 0,
    })),
  };
}

export async function getQrBySlugFromDb(
  env: WorkerEnv,
  slug: string,
): Promise<KvQrEntry | null> {
  const row = await env.DB.prepare(
    `SELECT id, target_url, is_active
     FROM qr_codes
     WHERE slug = ?`,
  )
    .bind(slug.toLowerCase())
    .first<{ id: string; target_url: string; is_active: number }>();

  if (!row) return null;

  return {
    id: row.id,
    targetUrl: row.target_url,
    isActive: row.is_active === 1,
  };
}

export async function createQrCode(
  env: WorkerEnv,
  input: CreateQrInput,
): Promise<QrCodeWithStats> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const fgColor = input.fgColor ?? "#111827";
  const bgColor = input.bgColor ?? "#FFFFFF";
  const label = input.label ?? "";

  let slug = input.slug?.toLowerCase();
  if (slug) {
    const existing = await env.DB.prepare(
      `SELECT id FROM qr_codes WHERE slug = ?`,
    )
      .bind(slug)
      .first<{ id: string }>();
    if (existing) {
      throw new ConflictError(`The short link "${slug}" is already in use.`);
    }
  } else {
    // Generate a unique random slug with up to 5 collision retries
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateRandomSlug();
      const existing = await env.DB.prepare(
        `SELECT id FROM qr_codes WHERE slug = ?`,
      )
        .bind(candidate)
        .first<{ id: string }>();
      if (!existing) {
        slug = candidate;
        break;
      }
    }
    if (!slug) {
      throw new Error("Failed to generate a unique short link slug.");
    }
  }

  await env.DB.prepare(
    `INSERT INTO qr_codes
       (id, slug, name, target_url, is_active, scan_count, fg_color, bg_color, label, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, 0, ?, ?, ?, ?, ?)`,
  )
    .bind(id, slug, input.name, input.targetUrl, fgColor, bgColor, label, now, now)
    .run();

  await syncKvEntry(env.QR_CACHE, slug, {
    id,
    targetUrl: input.targetUrl,
    isActive: true,
  });

  const dateRange = buildDateRange(DAILY_HISTORY_DAYS);
  return {
    id,
    slug,
    name: input.name,
    targetUrl: input.targetUrl,
    isActive: true,
    scanCount: 0,
    fgColor,
    bgColor,
    label,
    createdAt: now,
    updatedAt: now,
    dailyScans: dateRange.map((date) => ({ date, count: 0 })),
  };
}

export async function updateQrCode(
  env: WorkerEnv,
  id: string,
  patch: UpdateQrInput,
): Promise<QrCodeWithStats> {
  const existing = await env.DB.prepare(
    `SELECT id, slug, name, target_url, is_active, scan_count,
            fg_color, bg_color, label, created_at, updated_at
     FROM qr_codes
     WHERE id = ?`,
  )
    .bind(id)
    .first<QrCodeRow>();

  if (!existing) {
    throw new NotFoundError("QR code not found.");
  }

  const nextSlug = patch.slug ? patch.slug.toLowerCase() : existing.slug;
  if (nextSlug !== existing.slug) {
    const conflict = await env.DB.prepare(
      `SELECT id FROM qr_codes WHERE slug = ? AND id != ?`,
    )
      .bind(nextSlug, id)
      .first<{ id: string }>();
    if (conflict) {
      throw new ConflictError(`The short link "${nextSlug}" is already in use.`);
    }
  }

  const nextName = patch.name ?? existing.name;
  const nextTargetUrl = patch.targetUrl ?? existing.target_url;
  const nextIsActive =
    patch.isActive !== undefined ? patch.isActive : existing.is_active === 1;
  const nextFgColor = patch.fgColor ?? existing.fg_color;
  const nextBgColor = patch.bgColor ?? existing.bg_color;
  const nextLabel = patch.label !== undefined ? patch.label : existing.label;
  const updatedAt = new Date().toISOString();

  await env.DB.prepare(
    `UPDATE qr_codes
     SET slug = ?, name = ?, target_url = ?, is_active = ?,
         fg_color = ?, bg_color = ?, label = ?, updated_at = ?
     WHERE id = ?`,
  )
    .bind(
      nextSlug,
      nextName,
      nextTargetUrl,
      nextIsActive ? 1 : 0,
      nextFgColor,
      nextBgColor,
      nextLabel,
      updatedAt,
      id,
    )
    .run();

  // Keep KV immediately synchronized so printed QR codes resolve to the new URL
  if (nextSlug !== existing.slug) {
    await deleteKvEntry(env.QR_CACHE, existing.slug);
  }
  await syncKvEntry(env.QR_CACHE, nextSlug, {
    id,
    targetUrl: nextTargetUrl,
    isActive: nextIsActive,
  });

  const updated = await getQrCodeById(env, id);
  if (!updated) {
    throw new NotFoundError("QR code not found after update.");
  }
  return updated;
}

export async function deleteQrCode(env: WorkerEnv, id: string): Promise<void> {
  const existing = await env.DB.prepare(
    `SELECT slug FROM qr_codes WHERE id = ?`,
  )
    .bind(id)
    .first<{ slug: string }>();

  if (!existing) {
    throw new NotFoundError("QR code not found.");
  }

  await env.DB.batch([
    env.DB.prepare(`DELETE FROM qr_scans_daily WHERE qr_id = ?`).bind(id),
    env.DB.prepare(`DELETE FROM qr_codes WHERE id = ?`).bind(id),
  ]);

  await deleteKvEntry(env.QR_CACHE, existing.slug);
}

export async function recordScan(
  env: WorkerEnv,
  qrId: string,
  now: Date = new Date(),
): Promise<void> {
  const today = getUtcDateString(now);
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE qr_codes SET scan_count = scan_count + 1 WHERE id = ?`,
    ).bind(qrId),
    env.DB.prepare(
      `INSERT INTO qr_scans_daily (qr_id, scan_date, count)
       VALUES (?, ?, 1)
       ON CONFLICT(qr_id, scan_date)
       DO UPDATE SET count = count + 1`,
    ).bind(qrId, today),
  ]);
}

export async function getDashboardStats(
  env: WorkerEnv,
): Promise<DashboardStats> {
  const sevenDaysAgo = buildDateRange(7)[0];

  const [totals, recent] = await Promise.all([
    env.DB.prepare(
      `SELECT
         COUNT(*) AS total_codes,
         COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) AS active_codes,
         COALESCE(SUM(scan_count), 0) AS total_scans
       FROM qr_codes`,
    ).first<{
      total_codes: number;
      active_codes: number;
      total_scans: number;
    }>(),
    env.DB.prepare(
      `SELECT COALESCE(SUM(count), 0) AS scans_last_7_days
       FROM qr_scans_daily
       WHERE scan_date >= ?`,
    )
      .bind(sevenDaysAgo)
      .first<{ scans_last_7_days: number }>(),
  ]);

  return {
    totalCodes: totals?.total_codes ?? 0,
    activeCodes: totals?.active_codes ?? 0,
    totalScans: totals?.total_scans ?? 0,
    scansLast7Days: recent?.scans_last_7_days ?? 0,
  };
}
