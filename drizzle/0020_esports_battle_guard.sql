-- e스포츠 유저 배틀 보강 (2026-12-07 검수): 동시 요청으로 하루 3번·같은 상대 한 번 제한이 뚫리던 문제,
-- 도전할 때마다 저장 전체를 훑던 문제. lib/cafe-esports-battle.mjs BATTLE_SCHEMA 와 같은 스키마.
-- 유일 색인을 만들기 전에 (혹시 생긴) 같은 날 같은 상대 중복 기록을 하나만 남긴다.
DELETE FROM cafe_esports_battles WHERE id NOT IN (SELECT MIN(id) FROM cafe_esports_battles GROUP BY attacker, day_key, defender);
CREATE UNIQUE INDEX IF NOT EXISTS cafe_esports_battles_pair ON cafe_esports_battles (attacker, day_key, defender);
CREATE TABLE IF NOT EXISTS cafe_esports_offers (
  attacker TEXT NOT NULL,
  day_key TEXT NOT NULL,
  ref TEXT NOT NULL,
  defender TEXT NOT NULL,
  PRIMARY KEY (attacker, day_key, ref)
);
CREATE INDEX IF NOT EXISTS cafe_esports_offers_day ON cafe_esports_offers (day_key);
CREATE INDEX IF NOT EXISTS cafe_tycoon_saves_updated ON cafe_tycoon_saves (updated_at);
