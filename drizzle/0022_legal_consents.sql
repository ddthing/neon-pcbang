-- 이용약관·개인정보처리방침 동의 기록 (2026-12-08). 초대코드 입장(/auth/redeem) 때 동의 체크와 함께 한 줄 남긴다.
-- 동의 시각과 문서 판만 기록하고 개인정보는 더 모으지 않는다. 초대코드를 지워도 동의 기록은 남는다(외래키 없음).
CREATE TABLE IF NOT EXISTS legal_consents (
  id TEXT PRIMARY KEY NOT NULL,
  invite_id TEXT,
  session_id TEXT,
  terms_version TEXT NOT NULL,
  privacy_version TEXT NOT NULL,
  agreed_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS legal_consents_invite ON legal_consents(invite_id);
CREATE INDEX IF NOT EXISTS legal_consents_agreed ON legal_consents(agreed_at);
