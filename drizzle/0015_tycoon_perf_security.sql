ALTER TABLE cafe_tycoon_saves ADD COLUMN save_version INTEGER NOT NULL DEFAULT 3;
--> statement-breakpoint
ALTER TABLE cafe_tycoon_saves ADD COLUMN equipped_title TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE cafe_tycoon_saves
SET save_version = CASE WHEN json_valid(state_json) THEN COALESCE(CAST(json_extract(state_json, '$.version') AS INTEGER), 2) ELSE 0 END,
    equipped_title = CASE WHEN json_valid(state_json) THEN COALESCE(CAST(json_extract(state_json, '$.equippedTitle') AS TEXT), '') ELSE '' END;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cafe_tycoon_v3_rank ON cafe_tycoon_saves (total_earned DESC, level DESC) WHERE save_version >= 3;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cafe_tycoon_rate_limits (
  id TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cafe_tycoon_rate_limits_reset ON cafe_tycoon_rate_limits (reset_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cafe_device_link_attempts_reset ON cafe_device_link_attempts (reset_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS invite_login_attempts_reset ON invite_login_attempts (reset_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS invite_codes_list ON invite_codes (created_at DESC, label, id);
