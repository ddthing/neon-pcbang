-- 유저 배틀 부계정 차단 (2026-12-07 운영 점검): 서버에 처음 저장한 시각. 첫 저장 3일 미만 가게는 배틀 도전·상대 후보에서 빠진다.
-- 기존 가게는 0 (= 오래된 가게로 보고 통과). 새 저장은 lib/cafe-tycoon.mjs upsertTycoonSave 가 INSERT 때만 채우고 이후엔 바꾸지 않는다.
ALTER TABLE cafe_tycoon_saves ADD COLUMN first_saved_at INTEGER NOT NULL DEFAULT 0;
