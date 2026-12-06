-- 베타 모집 직전 옛 테스트 초대코드·사용자 세션 일괄 회수
-- 회수 후 기존 테스터(뮤즈 포함)는 새 초대코드가 필요하다. 관리자 세션·사이트 공개 설정은 유지한다.
UPDATE invite_codes
SET revoked_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE revoked_at IS NULL;
--> statement-breakpoint
DELETE FROM invite_sessions
WHERE role = 'user';
