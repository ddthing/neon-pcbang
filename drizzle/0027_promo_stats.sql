-- 서로 게임 홍보 영상 집계 (12-15). 영상(promo_id)·한국 날짜·종류(play 재생 시작, complete 끝까지, click 게임 보러 가기)별 횟수.
-- 누가 봤는지는 남기지 않는다. 영상 목록은 public/tycoon-promo.mjs 의 PROMOS.
CREATE TABLE IF NOT EXISTS cafe_promo_stats (
  promo_id TEXT NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (promo_id, day, kind)
);
