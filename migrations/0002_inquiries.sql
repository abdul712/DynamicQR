-- Cloud Edition: One-Time Setup & Commercial License Inquiries

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  plan TEXT NOT NULL,
  email TEXT NOT NULL,
  business_name TEXT NOT NULL DEFAULT '',
  domain TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries(created_at DESC);
