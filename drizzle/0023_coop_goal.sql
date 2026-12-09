-- 서버 공동 목표 (컨텐츠 확장 축 14-8, 2026-12-09): 매장별 기여량. 목표 id 는 public/tycoon-coop.mjs 의 COOP_GOALS.
-- 도달 구간(25/50/75/100)은 cafe_tycoon_meta 의 'coop_reached:<목표 id>' 에 남겨 뒤로 가지 않게 한다.
CREATE TABLE IF NOT EXISTS cafe_coop_contrib (
  goal_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (goal_id, member_id)
);
