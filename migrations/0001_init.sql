-- D1 Migration 0001: Initial schema for 星光工坊 (Personal Edition)
CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  title TEXT NOT NULL,
  config_json TEXT NOT NULL,
  password_hash TEXT,
  is_premium INTEGER NOT NULL DEFAULT 0,
  hide_watermark INTEGER NOT NULL DEFAULT 1,
  views INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  expires_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_works_created_at ON works(created_at DESC);
