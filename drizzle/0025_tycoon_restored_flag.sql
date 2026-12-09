-- 관리자 「세이브 되돌리기」 플래그 (2026-12-09). 0 = 되돌린 적 없음, 그 밖 = 마지막으로 되돌린 시각(ms).
-- 이 시각 이후 저장을 불러오지 않은 기기는 강제 저장(「이 기기 걸로 계속」)도 거절되고, 화면은 불러오기 버튼만 보인다.
-- 같은 열을 lib/cafe-tycoon.mjs ensureTycoonTable 도 만든다(로컬·테스트 DB 호환).
ALTER TABLE cafe_tycoon_saves ADD COLUMN restored_at INTEGER NOT NULL DEFAULT 0;
