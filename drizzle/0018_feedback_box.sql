CREATE TABLE IF NOT EXISTS cafe_feedback (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL,
  member_id TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('bug', 'suggestion', 'other')),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'checked', 'applied', 'rejected')),
  shop_name TEXT NOT NULL DEFAULT '',
  shop_level INTEGER NOT NULL DEFAULT 1,
  shop_rank TEXT NOT NULL DEFAULT '',
  build_version TEXT NOT NULL DEFAULT '',
  device_info TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cafe_feedback_status_created
  ON cafe_feedback (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cafe_feedback_created
  ON cafe_feedback (created_at DESC);

CREATE TABLE IF NOT EXISTS cafe_feedback_rate_limits (
  id TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cafe_feedback_rate_limits_reset
  ON cafe_feedback_rate_limits (reset_at);

CREATE TABLE IF NOT EXISTS cafe_feedback_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
