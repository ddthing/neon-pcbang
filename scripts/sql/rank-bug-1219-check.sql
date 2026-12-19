-- 12-19 「가게를 옮기면 랭킹이 깎이던 버그」에 걸린 사장님 찾기 (읽기 전용, 아무것도 바꾸지 않음).
-- 실행: npx wrangler d1 execute neon-pcbang --remote --file scripts/sql/rank-bug-1219-check.sql
-- rank_te/rank_day: 지금 랭킹에 보이는 값. hist_te/hist_day: 세이브 이력(7일)에 남은 깎이기 전 값.
-- real_te/real_day: 저장 본문의 진짜 합과 일차. season_zeroed: 시즌 기준점이 0이 된 12월 전 가게면 1.
WITH s AS (
  SELECT member_id, shop_name, owner_name, level, day AS rank_day, total_earned AS rank_te, season_base, first_saved_at, updated_at,
    CAST(json_extract(state_json, '$.day') AS INTEGER) AS real_day,
    CAST(COALESCE(json_extract(state_json, '$.totalEarned'), 0) AS INTEGER)
      + COALESCE((SELECT SUM(CAST(json_extract(b.value, '$.shop.totalEarned') AS INTEGER)) FROM json_each(state_json, '$.branches') b), 0)
      + CAST(COALESCE(json_extract(state_json, '$.meta.closedEarned'), 0) AS INTEGER) AS real_te,
    (SELECT MIN(h.total_earned) FROM cafe_tycoon_save_history h WHERE h.member_id = cafe_tycoon_saves.member_id AND h.taken_at >= 1796050800000) AS dec_hist_min,
    (SELECT h.total_earned FROM cafe_tycoon_save_history h WHERE h.member_id = cafe_tycoon_saves.member_id AND h.taken_at >= 1796050800000 ORDER BY h.taken_at ASC, h.id ASC LIMIT 1) AS dec_hist_first,
    (SELECT datetime(MIN(h.taken_at)/1000, 'unixepoch', '+9 hours') FROM cafe_tycoon_save_history h WHERE h.member_id = cafe_tycoon_saves.member_id) AS hist_from_kst,
    season_key
  FROM cafe_tycoon_saves
  WHERE state_json LIKE '%"activeBranch":"%'
), x AS (
  SELECT s.*,
    (SELECT MAX(h.total_earned) FROM cafe_tycoon_save_history h WHERE h.member_id = s.member_id AND h.day <= s.real_day) AS hist_te,
    (SELECT MAX(h.day) FROM cafe_tycoon_save_history h WHERE h.member_id = s.member_id AND h.day <= s.real_day) AS hist_day
  FROM s
)
SELECT shop_name, owner_name, level, dec_hist_first, dec_hist_min, hist_from_kst, season_key, season_base, first_saved_at, rank_te, rank_day, hist_te, hist_day, real_te, real_day,
  MIN(hist_te, real_te) - rank_te AS missing_te,
  CASE WHEN season_key = '2026-12' AND season_base = 0 AND rank_te > 0 AND first_saved_at < 1796050800000 THEN 1 ELSE 0 END AS season_zeroed,
  datetime(updated_at / 1000, 'unixepoch', '+9 hours') AS updated_kst
FROM x
WHERE (hist_te > rank_te AND real_te > rank_te) OR rank_day < MIN(COALESCE(hist_day, 0), real_day) - 1
ORDER BY missing_te DESC;
