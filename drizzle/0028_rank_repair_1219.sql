-- 12-19 문의 「2호점에서 1호점으로 옮겼더니 랭킹이 내려감」 뒤처리 (한 번만, 두 단계).
-- 대상은 문의한 1위 한 명뿐이다 (12-19 사용자 「계산식 잘못해서 떨어진 1위만 복구」).
-- 랭킹에 「ENDZONE 2호점」으로 보이던 가게다. 1호점으로 옮긴 뒤엔 가게 이름이 바뀌므로 지금 저장, 세이브 이력,
-- 저장 본문의 비워 둔 가게 이름 중 하나라도 맞으면 그 사람으로 본다. 같은 이름이 둘 이상이면 아무도 건드리지 않는다.
CREATE TABLE IF NOT EXISTS _rank_repair_1219_target (member_id TEXT PRIMARY KEY NOT NULL);
INSERT OR IGNORE INTO _rank_repair_1219_target (member_id)
  SELECT member_id FROM cafe_tycoon_saves WHERE shop_name = 'ENDZONE 2호점'
  UNION SELECT member_id FROM cafe_tycoon_save_history WHERE shop_name = 'ENDZONE 2호점'
  UNION SELECT s.member_id FROM cafe_tycoon_saves s, json_each(s.state_json, '$.branches') b
    WHERE json_valid(s.state_json) AND json_extract(b.value, '$.shop.shopName') = 'ENDZONE 2호점';
DELETE FROM _rank_repair_1219_target WHERE (SELECT COUNT(*) FROM _rank_repair_1219_target) <> 1;
--
-- 1단계: 깎인 랭킹 매출과 일차를 바로 되돌린다.
-- 가게를 옮길 때 서버가 새 매장으로 착각해 랭킹 열(total_earned, day)을 시간 상한까지 잘랐다. 저장 본문(state_json)은 멀쩡하다.
-- 되돌리는 값은 세이브 이력(7일치)에 남은, 서버가 이미 한 번 받아 준 가장 큰 값이다. 다만 저장 본문이 말하는
-- 진짜 합(지금 가게 + 비워 둔 가게 + 닫은 가게)과 진짜 일차를 넘지 않게 한다. 그 뒤로 새 매장을 열었으면
-- 진짜 합이 작아서 옛 값으로 부풀지 않는다. 가게를 여럿 가진 저장(activeBranch)만 본다 (가게 하나는 이 버그가 없다).
UPDATE cafe_tycoon_saves
SET total_earned = MIN(
      (SELECT MAX(h.total_earned) FROM cafe_tycoon_save_history h
        WHERE h.member_id = cafe_tycoon_saves.member_id
          AND h.day <= CAST(json_extract(cafe_tycoon_saves.state_json, '$.day') AS INTEGER)),
      CAST(COALESCE(json_extract(cafe_tycoon_saves.state_json, '$.totalEarned'), 0) AS INTEGER)
        + COALESCE((SELECT SUM(CAST(json_extract(b.value, '$.shop.totalEarned') AS INTEGER))
            FROM json_each(cafe_tycoon_saves.state_json, '$.branches') b), 0)
        + CAST(COALESCE(json_extract(cafe_tycoon_saves.state_json, '$.meta.closedEarned'), 0) AS INTEGER)
    ),
    day = MAX(day, MIN(
      (SELECT MAX(h.day) FROM cafe_tycoon_save_history h
        WHERE h.member_id = cafe_tycoon_saves.member_id
          AND h.day <= CAST(json_extract(cafe_tycoon_saves.state_json, '$.day') AS INTEGER)),
      CAST(json_extract(cafe_tycoon_saves.state_json, '$.day') AS INTEGER)
    ))
WHERE member_id IN (SELECT member_id FROM _rank_repair_1219_target)
  AND state_json LIKE '%"activeBranch":"%'
  AND (SELECT MAX(h.total_earned) FROM cafe_tycoon_save_history h
        WHERE h.member_id = cafe_tycoon_saves.member_id
          AND h.day <= CAST(json_extract(cafe_tycoon_saves.state_json, '$.day') AS INTEGER)) > total_earned
  AND CAST(COALESCE(json_extract(state_json, '$.totalEarned'), 0) AS INTEGER)
        + COALESCE((SELECT SUM(CAST(json_extract(b.value, '$.shop.totalEarned') AS INTEGER))
            FROM json_each(state_json, '$.branches') b), 0)
        + CAST(COALESCE(json_extract(state_json, '$.meta.closedEarned'), 0) AS INTEGER) > total_earned;

-- 2단계: 시즌 기준점.
-- 가게를 옮길 때 서버가 누적 매출이 줄었다고 보고 새 매장으로 착각해 12월 시즌 기준점(season_base)을 0으로 만들었다.
-- 그대로 두면 매출이 돌아온 뒤 시즌 매출이 누적 매출 전체로 커진다.
-- 고치는 줄: 12월 시즌, 기준점 0, 12월 전부터 있던 가게, 가게를 여럿 가진 저장(activeBranch).
-- 기준점은 12월에 남은 가장 오래된 세이브 이력의 누적 매출로 잡는다(이력은 7일치라 12-12 무렵, 2호점이 나오기 전).
-- 진짜 기준점(12-01)보다 크게 잡혀 시즌 매출이 실제보다 조금 적게 보일 수는 있어도 부풀지는 않는다.
-- 그 이력보다 저장 본문의 일차가 작으면(그 뒤 새 매장으로 다시 시작) 건드리지 않는다.
-- 랭킹 열(day, total_earned)은 이 버그로 깎여 있을 수 있어 비교에 쓰지 않고, 깎이지 않은 저장 본문의 일차를 본다.
-- 1796050800000 = 2026-12-01 00:00 KST
UPDATE cafe_tycoon_saves
SET season_base = (
  SELECT h.total_earned FROM cafe_tycoon_save_history h
  WHERE h.member_id = cafe_tycoon_saves.member_id AND h.taken_at >= 1796050800000
  ORDER BY h.taken_at ASC, h.id ASC LIMIT 1
)
WHERE member_id IN (SELECT member_id FROM _rank_repair_1219_target)
  AND season_key = '2026-12'
  AND season_base = 0
  AND total_earned > 0
  AND first_saved_at < 1796050800000
  AND state_json LIKE '%"activeBranch":"%'
  AND EXISTS (
    SELECT 1 FROM cafe_tycoon_save_history h
    WHERE h.member_id = cafe_tycoon_saves.member_id AND h.taken_at >= 1796050800000
      AND h.day <= CAST(json_extract(cafe_tycoon_saves.state_json, '$.day') AS INTEGER)
      AND h.id = (
        SELECT h2.id FROM cafe_tycoon_save_history h2
        WHERE h2.member_id = cafe_tycoon_saves.member_id AND h2.taken_at >= 1796050800000
        ORDER BY h2.taken_at ASC, h2.id ASC LIMIT 1
      )
  );

DROP TABLE _rank_repair_1219_target;
