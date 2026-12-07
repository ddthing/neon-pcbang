-- e스포츠 유저 배틀 (2026-12-07): 비동기 기록 대결. 판정은 서버, 하루 3번, 주간 순위 = 공격 승 + 방어 승.
-- lib/cafe-esports-battle.mjs ensureBattleTable 과 같은 스키마.
CREATE TABLE IF NOT EXISTS cafe_esports_battles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day_key TEXT NOT NULL,
  week_key TEXT NOT NULL,
  attacker TEXT NOT NULL,
  defender TEXT NOT NULL,
  win INTEGER NOT NULL,
  att_power REAL NOT NULL,
  def_power REAL NOT NULL,
  score TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS cafe_esports_battles_att ON cafe_esports_battles (attacker, day_key);
CREATE INDEX IF NOT EXISTS cafe_esports_battles_week ON cafe_esports_battles (week_key);
