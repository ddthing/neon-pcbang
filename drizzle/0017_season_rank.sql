-- 시즌제 랭킹 (컨텐츠 확장 계획 축 2, 2026-12-07): 매월 1일 0시(KST) 시즌 교체.
-- 시즌 매출 = total_earned - season_base. 시즌이 바뀌면 지난 시즌 순위를 cafe_season_results 에 남기고 base 를 다시 잡는다.
ALTER TABLE cafe_tycoon_saves ADD COLUMN season_key TEXT NOT NULL DEFAULT '';
ALTER TABLE cafe_tycoon_saves ADD COLUMN season_base INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS cafe_season_results (
  season_key TEXT NOT NULL,
  member_id TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  earned INTEGER NOT NULL,
  rank INTEGER NOT NULL,
  PRIMARY KEY (season_key, member_id)
);
CREATE INDEX IF NOT EXISTS cafe_season_results_member ON cafe_season_results (member_id, season_key);
CREATE INDEX IF NOT EXISTS cafe_tycoon_season_rank ON cafe_tycoon_saves (season_key, total_earned) WHERE save_version >= 3;
