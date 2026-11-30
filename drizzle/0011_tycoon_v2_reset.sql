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
DELETE FROM cafe_pvp_matches;
--> statement-breakpoint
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
CREATE INDEX IF NOT EXISTS cafe_tycoon_rank ON cafe_tycoon_saves (total_earned DESC, level DESC);
