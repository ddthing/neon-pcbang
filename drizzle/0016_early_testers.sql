-- 베타(초대 코드) 참여 명단. 공개 전환 때 플레이 데이터를 비워도 이 표는 지우지 않는다.
-- key: m:<기기 해시> / p:<증표 해시> / i:<초대 코드 id> — 원문 기기 ID·코드는 저장하지 않는다.
CREATE TABLE IF NOT EXISTS cafe_early_testers (
  key TEXT PRIMARY KEY NOT NULL,
  created_at INTEGER NOT NULL
);
