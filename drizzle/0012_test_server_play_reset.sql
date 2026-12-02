-- 테스트 서버 플레이 기록 전체 초기화 (초대·관리자 인증 테이블 제외)
DELETE FROM cafe_tycoon_saves;
--> statement-breakpoint
DELETE FROM cafe_leaderboard;
--> statement-breakpoint
DELETE FROM cafe_orders;
--> statement-breakpoint
DELETE FROM cafe_visitors;
--> statement-breakpoint
DELETE FROM cafe_loyalty;
--> statement-breakpoint
DELETE FROM cafe_chat_messages;
--> statement-breakpoint
DELETE FROM cafe_chat_rate_limits;
--> statement-breakpoint
DELETE FROM cafe_pvp_matches;
