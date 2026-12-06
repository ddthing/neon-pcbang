-- 베타 모집 직전 서버 플레이 기록 전체 초기화 + 기기 저장 초기화 시각 기록
-- 초대·관리자 테이블(invite_*)은 건드리지 않는다.
CREATE TABLE IF NOT EXISTS cafe_tycoon_saves (
  member_id TEXT PRIMARY KEY NOT NULL,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT '000000',
  level INTEGER NOT NULL DEFAULT 1,
  gold INTEGER NOT NULL DEFAULT 500,
  hearts INTEGER NOT NULL DEFAULT 30,
  day INTEGER NOT NULL DEFAULT 1,
  season TEXT NOT NULL DEFAULT 'spring',
  reputation REAL NOT NULL DEFAULT 3.0,
  total_earned INTEGER NOT NULL DEFAULT 0,
  state_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cafe_device_links (
  code_hash TEXT PRIMARY KEY NOT NULL,
  member_id TEXT NOT NULL,
  sealed_member TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cafe_device_link_attempts (
  id TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cafe_tycoon_meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
--> statement-breakpoint
DELETE FROM cafe_tycoon_saves;
--> statement-breakpoint
DELETE FROM cafe_device_links;
--> statement-breakpoint
DELETE FROM cafe_device_link_attempts;
--> statement-breakpoint
DELETE FROM cafe_board_posts;
--> statement-breakpoint
DELETE FROM cafe_leaderboard;
--> statement-breakpoint
DELETE FROM cafe_pvp_matches;
--> statement-breakpoint
DELETE FROM cafe_orders;
--> statement-breakpoint
DELETE FROM cafe_visitors;
--> statement-breakpoint
DELETE FROM cafe_loyalty;
--> statement-breakpoint
DELETE FROM cafe_chat_messages;
--> statement-breakpoint
DELETE FROM cafe_chat_rate_limits;
--> statement-breakpoint
INSERT INTO cafe_tycoon_meta (key, value)
VALUES ('play_reset_at', CAST(CAST(strftime('%s', 'now') AS INTEGER) * 1000 AS TEXT))
ON CONFLICT(key) DO UPDATE SET value = excluded.value;
