-- 가게 세이브 이력 (2026-12-09). 유저 한 명만 예전 시점으로 되돌리기 위한 스냅샷.
-- 저장할 때 덮어쓰기 직전 행을 유저마다 30분에 한 번 남긴다. 최근 24시간은 전부, 7일까지는 하루 1개, 그 뒤는 지운다.
-- 관리자 화면 「세이브 되돌리기」에서 고른다. 유저가 「저장 데이터 완전 초기화」를 하면 이력도 함께 지운다.
-- 같은 표를 lib/cafe-tycoon.mjs ensureTycoonTable 도 만든다(로컬·테스트 DB 호환).
CREATE TABLE IF NOT EXISTS cafe_tycoon_save_history (
  id INTEGER PRIMARY KEY,
  member_id TEXT NOT NULL,
  taken_at INTEGER NOT NULL,
  reason TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  avatar TEXT NOT NULL,
  level INTEGER NOT NULL,
  gold INTEGER NOT NULL,
  hearts INTEGER NOT NULL,
  day INTEGER NOT NULL,
  season TEXT NOT NULL,
  reputation REAL NOT NULL,
  total_earned INTEGER NOT NULL,
  state_json TEXT NOT NULL,
  saved_at INTEGER NOT NULL,
  save_version INTEGER NOT NULL,
  equipped_title TEXT NOT NULL,
  first_saved_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS cafe_tycoon_save_history_member ON cafe_tycoon_save_history (member_id, taken_at);
