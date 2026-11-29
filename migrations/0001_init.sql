-- DynamicQR Initial D1 Schema
-- Source of truth for dynamic QR codes and privacy-friendly daily scan rollups.

CREATE TABLE IF NOT EXISTS qr_codes (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  target_url TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  scan_count INTEGER NOT NULL DEFAULT 0,
  fg_color TEXT NOT NULL DEFAULT '#111827',
  bg_color TEXT NOT NULL DEFAULT '#FFFFFF',
  label TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_qr_codes_slug ON qr_codes(slug);
CREATE INDEX IF NOT EXISTS idx_qr_codes_created_at ON qr_codes(created_at DESC);

CREATE TABLE IF NOT EXISTS qr_scans_daily (
  qr_id TEXT NOT NULL,
  scan_date TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (qr_id, scan_date),
  FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_qr_scans_daily_date ON qr_scans_daily(scan_date);
