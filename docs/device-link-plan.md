# 기기 연결 코드 — 폰·PC 진행 이어하기 (작업 계획)

> 상태: **구현·운영 배포 완료 (2026-12-03, main 3316bbb).** 실제로 만든 것과 계획에서 달라진 점은 맨 아래 8장. (처음 계획: 2026-12-03 사용자와 방향 합의: 회원가입(이메일·비밀번호)이나 소셜 로그인 대신 **기기 연결 코드**로 시작한다. 개인정보를 받지 않는다.)
> 새 작업은 `main`에서 새 브랜치(예: `feat/device-link`)를 따서 하고, main 병합 = 운영 배포이므로 사용자 확인 후 병합한다.

## 1. 목표

- PC에서 키운 가게를 폰에서(또는 그 반대로) 그대로 이어서 할 수 있다.
- 브라우저 데이터를 지워도 연결 코드로 다시 불러올 수 있다(사실상 백업 기능).
- 이메일·전화번호·비밀번호 등 개인정보를 받지 않는다.

**사용자 흐름**
1. 기기 A: 설정 → 「다른 기기에서 이어하기」 → 6자리 코드(예: `K7Q-4MZ`)와 남은 시간(10분)이 뜬다.
2. 기기 B: 첫 화면(개업 카드) 또는 설정 → 「코드로 이어하기」 → 코드 입력.
3. 기기 B에 기기 A의 가게가 뜬다. 이후 두 기기는 같은 가게를 공유한다. 나중에 저장한 쪽이 이긴다(아래 5장).

## 2. 지금 구조 (조사 결과 — 먼저 읽을 것)

| 항목 | 위치 | 현재 동작 |
|---|---|---|
| 기기 ID | `public/tycoon-v2.js` `ensureMemberId()`(108행 부근), 키 `gilmotungi-tycoon-v2-member` | 브라우저마다 무작위 UUID를 localStorage에 만든다. 이 값이 사실상 **비밀번호 역할**이다. |
| 서버 저장 | `lib/cafe-tycoon.mjs` `tycoonApi`, `app/api/tycoon/route.ts` | POST `{member, ...stats, stateJson}` → `memberHash(member)`(SHA-256)를 키로 D1 `cafe_tycoon_saves`에 upsert. `action:"reset"`이면 삭제. |
| 서버 불러오기 | 같은 파일 GET `?member=<uuid>` | 응답에 `save`가 들어 있지만 **클라이언트는 `rankings`만 쓰고 `save`는 버린다**(`tycoon-v2.js` 3662행 부근). |
| 로컬 저장 | `persistLocalSave` / `loadLocalSave`, 키 `gilmotungi-tycoon-v2-save` | 8초마다 + 주요 동작마다 로컬 저장. 시작할 때 **로컬 저장만** 읽는다. |
| 클라우드 저장 시점 | `syncCloud("save")` | 개업·정산·구매 등 주요 동작마다(909, 1060, 1157, 1655, 3017, 3335, 3424, 3642행 부근). 8초 주기 저장은 로컬만. |
| 직렬화 | `public/tycoon-save.mjs` `serializeSave` / `migrateSave` / `normalizeV3` | `SAVE_SOFT_LIMIT = 22_000`자. 넘으면 히스토리를 7 → 0으로 줄인다. |
| 서버 크기 제한 | `sanitizeStateJson` | 24,000자 초과 또는 깨진 JSON이면 **조용히 `"{}"`로 저장**한다. |
| 입장 게이트 | `lib/invite-gate.ts` | 베타 초대제일 때 브라우저마다 초대코드 세션 쿠키가 필요하다. 기기 ID와는 별개다. |

**핵심**: 서버에는 이미 가게 전체(`state_json`)가 올라가 있다. 하지만 지금까지는 **쓰기 전용 백업 + 랭킹용**이었고, 서버에서 가게를 불러오는 코드가 없다. 기기 연결은 결국 아래 두 가지다.
- (a) 기기 B가 기기 A의 기기 ID를 넘겨받는다.
- (b) 서버 저장을 불러와 화면에 띄운다.

## 3. 구현 단계

### 단계 0 — 보안 정리 (기기 연결 전에 먼저)
1. **GET에서 `?member=` 제거.** 기기 ID가 주소에 실리면 서버 로그·브라우저 기록에 남는다.
   - 랭킹 조회는 member 없이 GET 하나로 하거나, POST `{member, action:"load"}`로 바꾼다.
   - 개인정보 규칙: 민감한 값은 URL 쿼리에 넣지 않는다.
2. 저장 불러오기 API를 POST `action:"load"`로 추가한다. 응답은 `{ok, save:{state_json, updated_at, ...}}`.
3. 테스트: `tests/tycoon-v2.test.mjs`에 load 케이스 추가, `member` 쿼리가 더 이상 쓰이지 않는지 확인.

### 단계 1 — 서버 저장 불러오기 (연결 코드 없이도 쓸모 있음)
1. 시작할 때(`initTycoonV2`) 로컬 저장을 먼저 띄우고, 백그라운드에서 서버 저장을 받아 비교한다.
   - 로컬 없음 + 서버 있음 → 서버 저장으로 시작한다(`migrateSave(JSON.parse(state_json))`). 개업 카드는 띄우지 않는다.
   - 둘 다 있음 → 아래 5장의 규칙을 따른다.
2. 로컬 저장에 `savedAt`(ms)을 넣어 서버 `updated_at`과 비교할 수 있게 한다.
   - `serializeSave`에 필드를 추가하되 `normalizeV3`가 버리지 않는지 확인한다.
   - 저장 스키마 버전은 그대로 둔다(필드 추가만).
3. 서버 `"{}"` 함정: `state_json`이 `"{}"`이거나 `migrateSave`가 `null`이면 **절대 로컬을 덮어쓰지 않는다**.
4. 크기 안전장치:
   - `serializeSave`가 `pack(0)` 후에도 24,000자를 넘으면 `syncCloud`가 전송하지 않고 콘솔 경고만 남긴다. 지금은 서버가 `{}`로 덮어써서 백업이 사라진다.
   - 실측 크기를 `docs/tycoon-v4-market.md` 또는 이 문서에 기록한다.

### 단계 2 — 연결 코드 발급·사용 API
새 D1 테이블(`ensureTycoonTable`처럼 `CREATE TABLE IF NOT EXISTS`로 지연 생성):
```sql
CREATE TABLE IF NOT EXISTS cafe_device_links (
  code_hash TEXT PRIMARY KEY NOT NULL,   -- SHA-256(정규화된 코드)
  sealed_member TEXT NOT NULL,           -- 기기 ID를 AES-GCM으로 봉인 (invite-gate.ts sealInvite 방식 재사용)
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,           -- 발급 + 10분
  used_at INTEGER                        -- 1회용
);
```
- 원본 기기 ID를 평문으로 저장하지 않는다.
  - 저장 키는 `memberHash`다. 기기 B에 원래 UUID를 돌려줘야 하므로 봉인(암호화)해서 보관한다.
  - 키는 기존 `NEON_INVITE_VAULT_KEY`를 재사용하거나 새 시크릿 `NEON_DEVICE_LINK_KEY`를 쓴다. 새 시크릿을 쓰면 Cloudflare 설정이 필요하니 사용자에게 먼저 묻는다.
- `POST /api/tycoon {member, action:"link-create"}`
  - 6자리 코드를 만든다. 문자 세트는 헷갈리는 0/O/1/I/L을 뺀 대문자+숫자 31자, 31^6 ≈ 8.9억 가지다.
  - 같은 member의 이전 미사용 코드는 지운다.
  - 응답은 `{code, expiresAt}`.
- `POST /api/tycoon {member, action:"link-use", code}`
  - 코드 해시로 찾고, 만료·사용 여부를 확인한다.
  - `used_at`을 기록한 뒤 `{member: 원래UUID, save}`를 돌려준다.
- **무차별 대입 방지**: `invite-gate.ts`의 `blockedLogin`처럼 IP 해시 기준으로 15분에 10회 실패하면 막는다.
- 정리: 만료된 행은 발급할 때 같이 지운다(`DELETE ... WHERE expires_at < now`).
- `Sec-Fetch-Site: cross-site` 차단은 기존 `tycoonApi`가 이미 하고 있다. 새 action도 같은 함수 안에 넣는다.

### 단계 3 — 화면 (STYLE_GUIDE.md 준수: 뉴트럴 + 차콜 `#23211f` 단일 강조, Noto Sans KR / 제목 마비옛체)
1. **설정 시트**(`activeTab === "settings"`)에 「다른 기기에서 이어하기」 버튼 추가.
   - 누르면 시트 안에 코드를 크게 보여주고, 남은 시간 카운트다운과 「복사」 버튼을 둔다.
   - 안내 문구: 「이 코드를 다른 기기에 입력하면 이 가게를 함께 쓸 수 있어요. 10분 동안 한 번만 쓸 수 있어요.」
2. **코드 입력**: 두 곳에서 연다.
   - 개업 카드(`#tv2-ob-open`이 있는 온보딩 카드)에 작은 링크 「(선택) 내 다른 폰·PC에서 하던 가게 불러오기」.
   - 설정 시트의 「코드로 이어하기」.
3. **덮어쓰기 확인**: 기기 B에 이미 가게가 있으면 덮어쓰기 전에 확인을 받는다.
   - 문구: 「지금 이 기기의 ○○ PC방(Lv.N, D일차)은 사라지고 △△ PC방으로 바뀌어요.」
   - 기존 로컬 저장은 `gilmotungi-tycoon-v2-save.bak` 방식으로 1회 백업해 둔다.
4. 성공하면:
   - `localStorage[MEMBER_KEY]`를 넘겨받은 UUID로 바꾼다.
   - 로컬 저장을 서버 저장으로 교체한다.
   - 페이지를 새로고침한다. 렌더러·엔진을 깨끗하게 다시 띄우는 가장 안전한 방법이다.
5. 글자는 HTML이다(`.tv2-*` 클래스, `public/tycoon-v2.css`). 렌더러(`tycoon-renderer.js`)는 건드릴 필요가 없다.

## 4. 하지 않을 것 (이번 범위 밖)
- 회원가입, 이메일, 비밀번호, 카카오·구글 로그인. 사람이 많아지면 그때 ②안(소셜 로그인)을 얹는다. 기기 ID를 계정에 붙이기만 하면 되므로 이번 설계와 충돌하지 않는다.
- 두 기기 동시 플레이 실시간 동기화. 마지막 저장이 이기는 방식으로 충분하다.
- 초대 게이트 변경. 베타 초대제인 동안은 기기 B도 초대코드 입장이 필요하다. 연결 화면에 그 사실을 적어 둔다.

## 5. 충돌 규칙 (두 기기가 같은 가게를 쓸 때)
- 저장마다 `savedAt`을 붙인다. 시작할 때와 탭으로 돌아올 때(`visibilitychange`) 서버 저장과 비교한다.
  - 서버가 더 최신이고 로컬과 다르면 HUD 아래에 작은 칩을 띄운다: 「다른 기기에서 더 진행했어요 · 불러오기」. 자동으로 덮어쓰지 않는다.
  - 영업 중(`dayPhase === "open"`)에는 칩만 띄우고 불러오기는 준비 단계에서만 허용한다.
- 서버 POST가 들고 온 `savedAt`이 서버 `updated_at`보다 오래됐으면 저장을 거절하고(`{error:"stale"}`) 위 칩을 띄운다. 오래된 기기가 새 진행을 덮어쓰는 사고를 막는다.

## 6. 검수 기준
- [ ] `node --test tests/*.test.mjs` 전부 통과. 새 테스트 `tests/tycoon-device-link.test.mjs`에 아래 항목을 넣는다:
  - 코드 발급·사용·만료·1회용
  - 다른 member의 이전 코드 무효화
  - 무차별 대입 차단
  - `"{}"` 저장이 로컬을 덮어쓰지 않음
  - stale 저장 거절
  - URL에 member가 없음
- [ ] `npm run build` 통과.
- [ ] 정적 미리보기(`node scripts/dev/static-preview.mjs`)는 `/api/*`가 404라 연결 흐름을 볼 수 없다.
  - **`npm run dev`(포트 5173, D1 로컬)** 로 브라우저 탭 두 개(일반 + 시크릿 = 서로 다른 기기)를 띄운다.
  - 탭 A에서 코드 발급 → 탭 B에서 입력 → 같은 가게가 뜨는지 확인한다.
  - B에서 하루 정산 → A로 돌아가면 「다른 기기에서 더 진행했어요」 칩이 뜨는지 확인한다.
- [ ] 폰 크기(375×812)에서 코드 화면·입력 칸이 잘리지 않는다.
- [ ] `artifacts/game-progress.md` 「브랜치 상태」에 기록하고, 사용자 확인 후 main 병합.

## 7. 함정·주의
- `clearAllPlayRecords()`(설정의 기록 초기화)는 `MEMBER_KEY`도 지운다. 초기화 후에는 새 기기 ID가 되니 연결도 끊긴다.
  - 안내 문구에 「초기화하면 다른 기기와의 연결도 끊겨요」를 넣는다.
  - 서버의 `action:"reset"`은 공유 중인 다른 기기의 가게도 지운다. 확인 창 문구에 반드시 반영한다.
- `TEST_SERVER_NO_SAVE`(`tycoon-v2.js` 58행)가 `true`면 클라우드 저장을 전부 건너뛴다. 연결 기능도 같이 꺼야 한다.
- `memberHash`는 소금(salt) 없는 SHA-256이다. UUID는 추측이 불가능해서 지금은 괜찮다. 다만 연결 코드(6자리)는 추측 가능한 길이이므로 **반드시 만료 + 1회용 + 시도 제한**을 둔다.
- 다른 API(`/api/arcade`, `/api/pvp`, `/api/presence`, `/api/cafe-board`)가 쓰는 플레이어 식별값이 타이쿤 기기 ID와 같은지 확인한다. 다르면 연결 후에도 미니게임 랭킹 이름 등이 기기별로 따로 남을 수 있다. 이번 범위에서 맞출지는 사용자와 정한다.

## 8. 구현 결과 (2026-12-03, `feat/device-link`)

**만든 것**
- 서버 `lib/cafe-tycoon.mjs`: GET은 랭킹만 돌려준다(`?member=` 무시). POST `action`: `load`(저장 불러오기) · `peek`(저장 시각만) · `link-create` · `link-use` · 기존 `save`/`reset`. 테이블 `cafe_device_links`, `cafe_device_link_attempts`는 `ensureTycoonTable`에서 지연 생성(마이그레이션 파일 없음).
- 순수 로직 `public/tycoon-cloud.mjs`: `parseCloudSave`, `cloudDecision`(adopt/newer/mark/none), 코드 입력 정리·표시, 오류 문구.
- 화면 `public/tycoon-v2.js`: `tycoonPost`, `adoptCloudSave`, `renderCloudChip`, `peekCloud`, `renderLinkSection`(설정 시트), 개업 카드의 「(선택) 내 다른 폰·PC에서 하던 가게 불러오기」(`#tv2-ob-link*`).
- 테스트 `tests/tycoon-device-link.test.mjs` 9개.

**계획과 달라진 점 (이유)**
1. **`savedAt`(기기 시계)을 쓰지 않는다.** 기기마다 시계가 다르면 판정이 틀린다. 대신 서버가 돌려준 `updated_at`을 기기가 `gilmotungi-tycoon-v2-cloud-at`(localStorage)에 기억하고, 저장할 때 `baseAt`으로 보낸다. 서버 저장이 `baseAt`보다 새로우면 409 `stale`. 저장 스키마(`serializeSave`)는 건드리지 않았다. `baseAt`을 안 보내는 예전 클라이언트(캐시된 JS)는 지금처럼 그대로 저장된다.
2. **칩에 버튼이 두 개다**: 「그 가게 불러오기」와 「이 기기 걸로 계속」(`force: true`로 덮어씀). 하나만 있으면 불러오기 싫은 사람은 칩이 영영 안 사라지고 저장도 계속 거절된다.
3. **불러오기는 영업 중에도 된다.** 어차피 이 기기의 상태를 통째로 버리고 새로고침하므로 준비 단계까지 기다리게 할 이유가 없었다. 바꾸기 전 가게는 `gilmotungi-tycoon-v2-save.prelink`에 1회 백업한다.
4. **봉인 키 = SHA-256(서버 시크릿 + 코드).** 기존 `NEON_INVITE_VAULT_KEY`를 재사용하므로 Cloudflare 설정을 새로 할 필요가 없다. 시크릿이 없는 환경(로컬)에서도 코드만으로 동작한다. 행은 10분 뒤 다음 발급 때 지워진다.
5. **코드를 쓴 기기가 원래 갖고 있던 서버 저장은 지운다**(설정에서 덮어쓰기를 확인한 경우, `dropOld`). 안 지우면 랭킹에 주인 없는 가게가 남는다.
6. **크기·깨진 저장 가드를 서버에도 뒀다.** 쓸 수 없는 `stateJson`이 오면 멀쩡한 기존 저장을 `"{}"`로 덮지 않고 400 `state`. 클라이언트도 24,000자를 넘으면 보내지 않는다.
7. 덮어쓰기 확인 문구에 상대 가게 이름은 넣지 못했다. 코드가 1회용이라 쓰기 전에는 이름을 알 수 없다.

**검증한 것**
- `node --test tests/*.test.mjs` 228/228, `npm run build` 통과.
- `npm run dev`(로컬 D1)에서 주소 두 개(`localhost:5173` / `127.0.0.1:5173` = 저장소가 서로 다른 두 기기)로 실제 진행: A 개업 → 설정에서 코드 발급 → B 개업 카드에서 틀린 코드(오류 문구) → 맞는 코드 → B에 같은 가게 → B에서 더 진행·저장 → A를 열면 칩 → 「그 가게 불러오기」로 반영 → 다른 기기가 또 저장한 뒤 A가 저장 시도 → 거절·칩 → 「이 기기 걸로 계속」으로 서버가 A 것으로 바뀜. 375×812에서 설정의 코드 화면·입력 칸·덮어쓰기 확인이 잘리지 않음.

**검증하지 못한 것 / 남은 것**
- 운영 D1에서의 동작(테이블 지연 생성 포함)과 실제 폰 기기. 병합 후 확인 필요.
- 시도 제한은 `CF-Connecting-IP` 기준이라 로컬에서는 모두 `unknown` 한 묶음이다. 실제 차단은 단위 테스트로만 확인했다.
- 미니게임 쪽 식별값(`/api/arcade` 등)은 맞추지 않았다(7장 마지막 항목 그대로).
- 로컬에서 `npm run dev`를 처음 띄울 때: `.dev.vars`에 `NEON_ADMIN_PASSWORD`(16자 이상)가 있어야 하고, 로컬 D1(`.wrangler/state/v3/d1/...sqlite`)에 `drizzle/*.sql`을 적용한 뒤 `invite_settings.site_access`를 `public`으로 바꿔야 초대 게이트를 지난다.
