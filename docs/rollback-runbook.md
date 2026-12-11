# 롤백 매뉴얼 (유저 한 명 / 서버 전체)

2026-12-09 작성. 이날 버그로 한 유저의 골드가 -5007이 되어 터미널로 1시간 걸려 복구한 경험을 바탕으로 정리했다.

## 먼저 고르기

| 상황 | 방법 | 다른 유저 영향 |
|---|---|---|
| 유저 한두 명의 저장이 망가짐 (최근 7일 안) | **A. 관리자 화면 「세이브 되돌리기」** | 없음 |
| 유저 한 명인데 이력이 없음 (7일 넘음·이력 기능 배포 전) | B. Time Travel로 그 유저 행만 꺼내 오기 | 몇 분간 다른 유저 저장이 사라질 수 있음 |
| 배포·마이그레이션이 DB 전체를 망가뜨림 | C. 서버 전체 되돌리기 | **모든 유저**가 그 시점으로 돌아감 |

공통 주의: 그 유저의 게임 탭을 **먼저 닫게** 한다. 켜 둔 화면은 자동 저장으로 계속 덮어쓴다.

## A. 관리자 화면 「세이브 되돌리기」 (권장)

1. `/admin` → 「세이브 되돌리기」 → 가게 이름 일부나 사장 이름으로 찾기.
2. 가게가 여러 개면 「이력 보기」로 고른다.
3. 목록(그때 저장 시각·레벨·골드·일차)에서 정상이던 시점을 고르고 확인 체크 → 「이 시점으로 되돌리기」.
4. 유저에게: 「게임을 다시 켜면 '서버에 더 최신 가게가 있어요'가 뜨니 **불러오기**를 눌러 주세요.」

- 이력은 저장할 때 덮어쓰기 직전 행을 1시간에 한 번 남긴다. 최근 24시간은 전부, 7일까지는 하루 1개, 그 뒤는 지운다 (`SAVE_HISTORY`, `lib/cafe-tycoon.mjs`).
- 되돌리기·저장 옮기기를 실행하면 관리자 화면 맨 아래 「관리자 작업 기록」에 한 줄 남는다(`cafe_admin_actions`, 0026, 180일 보관). 누가 언제 어느 가게를 건드렸는지 여기서 확인한다.
- 되돌리면 저장 시각이 지금으로 올라간다. 그래서 망가진 저장을 들고 있는 기기는 다시 덮어쓰지 못한다(서버가 `stale`로 거절).
- 되돌린 가게는 「되돌림 플래그」(`cafe_tycoon_saves.restored_at`, 0 = 없음)가 붙는다. 그 뒤 저장을 아직 불러오지 않은 기기는 화면에 「운영자가 가게를 예전 시점으로 되돌렸어요」와 **불러오기 버튼만** 보이고(「이 기기 걸로 계속」 숨김), 강제 저장(`force`)도 서버가 거절한다. 불러오면 정상 저장된다.
- 되돌리기 직전 상태도 「되돌리기 직전」으로 남으니, 잘못 골랐으면 그걸 골라 다시 되돌리면 된다.
- 유저가 「저장 데이터 완전 초기화」를 하면 이력도 함께 지워진다(개인정보 삭제). 그 뒤엔 A로 되살릴 수 없다.

## B. Time Travel로 유저 한 명만 꺼내 오기

D1 Time Travel은 최근 30일 안 어느 시각으로든 **DB 전체**를 되돌린다. 잠깐 과거로 갔다가 그 유저 행만 뽑고 바로 현재로 돌아온다. ③~⑤ 사이 들어온 다른 유저 저장은 사라지니 사람 적은 시간에 빨리 한다.

준비: Node.js(LTS) 설치 → PowerShell → `npx wrangler login`(브라우저에서 허용). 운영 DB 이름은 `neon-pcbang`(`neon-pcbang-staging` 아님).

member_id 찾기 (Cloudflare 대시보드 → D1 → `neon-pcbang` → 콘솔, 또는 `wrangler d1 execute --remote --command`):

```sql
SELECT member_id, shop_name, owner_name, level, gold, day,
       datetime(updated_at/1000,'unixepoch','+9 hours') AS saved_kst
FROM cafe_tycoon_saves WHERE shop_name LIKE '%가게이름일부%' OR owner_name = '사장이름';
```

PowerShell에서 한 블록씩:

```powershell
mkdir $HOME\d1-restore -ErrorAction SilentlyContinue; cd $HOME\d1-restore
$MID = '<member_id>'
$AT  = '2026-12-09T16:00:00+09:00'      # 정상이던 시각 (한국 시간)

# ① 지금 위치 기록 (출력의 bookmark 를 복사)
npx wrangler d1 time-travel info neon-pcbang
$BM = '<①의 bookmark>'

# ② 현재 표 백업 (파이프 | 로 받으면 한글이 깨지니 --output 으로)
npx wrangler d1 export neon-pcbang --remote --table=cafe_tycoon_saves --no-schema --output=now-saves.sql

# ③~⑤ 끊지 말고 이어서. 질문엔 y
npx wrangler d1 time-travel restore neon-pcbang --timestamp="$AT"
npx wrangler d1 export neon-pcbang --remote --table=cafe_tycoon_saves --no-schema --output=old-saves.sql
npx wrangler d1 time-travel restore neon-pcbang --bookmark="$BM"

# ⑥ 그 유저 행만 골라내기 → 마지막 숫자가 1 이어야 한다
$lines = Get-Content old-saves.sql -Encoding UTF8 | Where-Object { $_.Contains("'$MID'") } | ForEach-Object { $_ -replace '^INSERT INTO', 'INSERT OR REPLACE INTO' }; [IO.File]::WriteAllLines("$PWD\fix.sql", [string[]]$lines); @($lines).Count

# ⑦ 덮어쓰고 곧바로 저장 시각을 지금으로 + 되돌림 플래그 (빠뜨리면 유저 기기가 망가진 저장으로 다시 덮어쓴다)
npx wrangler d1 execute neon-pcbang --remote --file=fix.sql
npx wrangler d1 execute neon-pcbang --remote --command "UPDATE cafe_tycoon_saves SET updated_at = CAST(strftime('%s','now') AS INTEGER)*1000, restored_at = CAST(strftime('%s','now') AS INTEGER)*1000 WHERE member_id='$MID'"

# ⑧ 확인
npx wrangler d1 execute neon-pcbang --remote --command "SELECT level, gold, day, datetime(updated_at/1000,'unixepoch','+9 hours') AS saved_kst FROM cafe_tycoon_saves WHERE member_id='$MID'"
```

- ③ 뒤에 무엇이든 막히면 **먼저 ⑤**를 실행해 현재로 돌아온다.
- `restored_at` 열은 0025 배포 뒤에 있다. 그 전이면 ⑦ 둘째 줄에서 `, restored_at = ...` 부분을 빼고 실행한다.
- 유저에게 「불러오기」를 누르라고 전한다(A의 4번과 같음).

## C. 서버 전체 되돌리기

운영 배포 워크플로(`.github/workflows/deploy.yml`)는 마이그레이션 직전에 DB 북마크를 남긴다. GitHub → Actions → 해당 「Deploy」 실행 → 요약(Summary)의 「배포 직전 DB 북마크」에 명령이 그대로 있다.

```powershell
npx wrangler d1 time-travel restore neon-pcbang --bookmark=<요약의 bookmark>
```

되돌린 **직후 곧바로** 모든 가게의 저장 시각과 되돌림 플래그를 지금으로 올린다(빠뜨리면 켜져 있던 기기들이 되돌리기 전 저장으로 다시 덮어쓴다 — 서버는 `updated_at`이 옛 값이라 그 저장을 「더 최신」으로 받는다).

```powershell
npx wrangler d1 execute neon-pcbang --remote --command "UPDATE cafe_tycoon_saves SET updated_at = CAST(strftime('%s','now') AS INTEGER)*1000, restored_at = CAST(strftime('%s','now') AS INTEGER)*1000"

# 확인: 두 숫자가 같아야 한다 (전체 가게 수 = 방금 올린 가게 수)
npx wrangler d1 execute neon-pcbang --remote --command "SELECT COUNT(*) AS total, SUM(restored_at > 0 AND updated_at = restored_at) AS bumped FROM cafe_tycoon_saves"
```

- 이 뒤로 각 기기는 「서버에 더 최신 가게가 있어요 → 불러오기」만 보게 되고, 불러온 뒤에는 평소처럼 저장된다. A·B의 유저 한 명 되돌리기와 같은 동작이다.
- `restored_at` 열은 0025 배포 뒤에 있다. 그 전 시점으로 되돌렸으면 `, restored_at = ...` 부분을 빼고 실행한다(그 경우 켜져 있던 기기의 「이 기기 걸로 계속」까지는 막지 못한다).
- 북마크 대신 시각으로도 된다: `--timestamp=2026-12-09T16:00:00+09:00`.
- 되돌린 뒤 출력되는 「undo」 북마크를 적어 두면 되돌리기를 다시 취소할 수 있다.
- **코드도 함께** 되돌려야 한다. DB만 되돌리면 새 코드가 옛 표 구조로 돈다. main에서 문제 커밋을 revert 해 다시 배포한다.
- **되돌린 뒤 재배포가 `duplicate column name` 으로 막히면**: 일부 열(`save_version`·`equipped_title`·`season_key`·`season_base`·`first_saved_at`·`restored_at`)은 마이그레이션(0015·0017·0021·0025)과 워커(`lib/cafe-tycoon.mjs` `ensureTycoonTable`)가 둘 다 추가한다. 그 마이그레이션 이전 시점으로 되돌리면 `d1_migrations` 기록은 「미적용」으로 돌아가는데, 배포 전까지 돌던 워커가 첫 요청에서 열을 먼저 만들어 버려 마이그레이션의 `ALTER TABLE ... ADD COLUMN` 이 실패한다. 이때는 열이 이미 있는지 확인하고(`PRAGMA table_info(cafe_tycoon_saves)`), 있으면 그 마이그레이션만 적용된 것으로 기록한 뒤 다시 배포한다: `npx wrangler d1 execute neon-pcbang --remote --command "INSERT INTO d1_migrations (name) VALUES ('<막힌 파일 이름>.sql')"`.
- 모든 유저의 그 이후 진행이 사라지므로 공지 후에 한다. 서버 전체 초기화 시각(`cafe_tycoon_meta.play_reset_at`)은 건드리지 않는다.
