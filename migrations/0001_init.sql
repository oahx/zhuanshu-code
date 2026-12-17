-- D1 Migration 0001: Initial schema for 专属代码 (Zhuanshu Code)
CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  title TEXT NOT NULL,
  config_json TEXT NOT NULL,
  password_hash TEXT,
  is_premium INTEGER NOT NULL DEFAULT 0,
  hide_watermark INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  expires_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_works_created_at ON works(created_at DESC);

CREATE TABLE IF NOT EXISTS danmaku (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_id TEXT NOT NULL,
  nickname TEXT NOT NULL,
  content TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#FFF1F2',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_danmaku_work_created ON danmaku(work_id, created_at DESC);

CREATE TABLE IF NOT EXISTS redeem_codes (
  code TEXT PRIMARY KEY,
  plan TEXT NOT NULL DEFAULT 'vip_single',
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  note TEXT DEFAULT '',
  created_at INTEGER NOT NULL
);

-- Seed 3 local demo/testing redeem codes (remove or rotate in production)
INSERT OR IGNORE INTO redeem_codes (code, plan, max_uses, used_count, note, created_at)
VALUES
  ('DEMO-VIP-2026', 'vip_unlimited', 999, 0, '本地测试演示卡密', 1765929600000),
  ('LOVE-520-PRO', 'vip_single', 5, 0, '浪漫高级模板体验码', 1765929600000),
  ('BIRTHDAY-888', 'vip_single', 5, 0, '生日定制体验码', 1765929600000);
