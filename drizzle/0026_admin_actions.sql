-- 관리자 작업 기록 (2026-12-09). 「가게 저장 옮기기」·「세이브 되돌리기」를 실행할 때마다 한 줄 남긴다.
-- 작업과 같은 batch 안에서 쓰므로 작업만 되고 기록이 빠지는 일은 없다. 180일 지난 줄은 다음 기록 때 지운다.
-- 유저가 「저장 데이터 완전 초기화」를 하면 그 유저 줄의 이름·기기 해시·내용은 비우고 시각과 작업 종류만 남긴다.
-- 같은 표를 lib/cafe-tycoon.mjs ensureTycoonTable 도 만든다(로컬·테스트 DB 호환).
CREATE TABLE IF NOT EXISTS cafe_admin_actions (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  member_id TEXT NOT NULL,
  from_id TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  detail TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cafe_admin_actions_at ON cafe_admin_actions (at);
