// 유튜브 플레이어블 버전 (scripts/build-playables.mjs, public/playables.js)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { playablesHtml, CSS_PATCHES, checkBundle, build, SDK_URL } from "../scripts/build-playables.mjs";
import { requestRewardedAd, youtubeRewardId, AD_REWARDS } from "../public/tycoon-ads.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("index.html: 유튜브 SDK 가 맨 앞 script, 게임 코드는 playables.js 가 불러온다", () => {
  const html = playablesHtml(read("app/cafe.html"));
  const scripts = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  assert.equal(scripts[0], `<script src="${SDK_URL}">`);
  assert.match(html, /<script src="\.\/playables\.js"><\/script>/);
  for (const s of ["consent-gate.js", "fonts.googleapis.com", "fonts.gstatic.com", 'rel="manifest"', 'rel="license"', "og:image", 'href="/terms"', 'href="/privacy"', 'id="tv2-consent"']) {
    assert.ok(!html.includes(s), `${s} 가 남아 있어요`);
  }
  assert.ok(!/<script src="\.\/(app|tycoon-v2|audio-engine|lucian-motion)\.js"/.test(html), "게임 코드를 바로 읽으면 유튜브 저장을 받기 전에 시작한다");
  const list = JSON.parse(html.match(/__PLAYABLES_SCRIPTS__ = (\[.*?\]);/)[1]);
  assert.deepEqual(list.map((s) => s.src), ["./audio-engine.js", "./lucian-motion.js", "./app.js", "./tycoon-v2.js"]);
  assert.ok(html.indexOf("noto-sans-kr.css") < html.indexOf("tycoon-v2.css"));
});

test("CSS: 바깥 글꼴 주소를 빼고 마비옛체는 묶음 안 상대 경로", () => {
  const v2 = CSS_PATCHES["tycoon-v2.css"](read("public/tycoon-v2.css"));
  assert.ok(!/cdn\.jsdelivr|url\("\/fonts/.test(v2));
  assert.match(v2, /url\("\.\/fonts\/MabinogiClassicR\.woff2"\)/);
  const shell = CSS_PATCHES["game-shell.css"](read("public/game-shell.css"));
  assert.ok(!/https?:\/\//.test(shell.match(/url\([^)]*\)/g)?.join("") || ""));
});

test("묶음 검사: 바깥 주소와 쓸 수 없는 파일 이름을 잡는다", () => {
  const dir = mkdtempSync(join(tmpdir(), "pl-check-"));
  try {
    execFileSync("sh", ["-c", `printf 'a{background:url("https://x.example/a.png")}' > "${dir}/a.css"; printf x > "${dir}/한글.png"`]);
    const r = checkBundle(dir);
    assert.equal(r.errors.length, 2, r.errors.join("\n"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("묶음 만들기: 규칙을 지키고, 게임에 안 쓰는 파일은 빠진다", { skip: !existsSync("/usr/bin/zip") && "zip 없음" }, () => {
  const dir = mkdtempSync(join(tmpdir(), "pl-build-"));
  try {
    const r = build({ out: join(dir, "out"), zip: join(dir, "p.zip") });
    assert.deepEqual(r.errors, []);
    assert.ok(r.total < 30 * 1024 * 1024);
    for (const f of ["index.html", "playables.js", "tycoon-v2.js", "noto-sans-kr.css", "fonts/MabinogiClassicR.woff2", "fonts/noto-sans-kr/OFL.txt", "fonts/MabinogiClassic-NOTICE.txt"]) assert.ok(existsSync(join(dir, "out", f)), f);
    // 마비옛체는 원본 파일 그대로 (라이선스: 수정 금지)
    assert.ok(readFileSync(join(dir, "out", "fonts/MabinogiClassicR.woff2")).equals(readFileSync(new URL("../public/fonts/MabinogiClassicR.woff2", import.meta.url))));
    for (const f of ["tycoon-staging-seed.mjs", "invite-admin.js", "outfit-lab.html"]) assert.ok(!existsSync(join(dir, "out", f)), f);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("유튜브 보상형 광고: 보상 종류마다 고정 id, 끝까지 봐야만 보상", async () => {
  const ids = AD_REWARDS.map((r) => youtubeRewardId(r.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^pcbang-[a-z0-9-]+$/);
  const calls = [];
  const run = (result) => new Promise((resolve) => {
    globalThis.__PLAYABLES__ = true;
    globalThis.ytgame = { ads: { requestRewardedAd: (id) => { calls.push(id); return typeof result === "function" ? result() : Promise.resolve(result); } } };
    requestRewardedAd({ rewardId: "guest_boost", onComplete: (x) => resolve({ ok: x.provider }), onFail: (x) => resolve({ fail: x }), onShowMock: () => resolve({ mock: true }) });
  });
  try {
    assert.deepEqual(await run(true), { ok: "youtube" });
    assert.deepEqual(await run(false), { fail: "cancelled" });
    assert.deepEqual(await run(() => Promise.reject(new Error("x"))), { fail: "unavailable" });
    assert.deepEqual(calls, ["pcbang-guest-boost", "pcbang-guest-boost", "pcbang-guest-boost"]);
    delete globalThis.ytgame; // SDK 가 없어도 다른 광고로 새지 않는다
    assert.deepEqual(await new Promise((resolve) => requestRewardedAd({ rewardId: "guest_boost", onComplete: () => resolve("ok"), onFail: (x) => resolve(x), onShowMock: () => resolve("mock") })), "unavailable");
  } finally { delete globalThis.__PLAYABLES__; delete globalThis.ytgame; }
});

test("tycoon-v2.js: 유튜브 버전은 서버 저장, 순위, 의견 보내기, 버전 확인을 쓰지 않는다", () => {
  const src = read("public/tycoon-v2.js");
  assert.match(src, /const PLAYABLES = Boolean\(globalThis\.__PLAYABLES__\);/);
  assert.match(src, /const NO_CLOUD = TEST_SERVER_NO_SAVE \|\| PLAYABLES;/);
  assert.match(src, /if \(NO_CLOUD && \(PLAYABLES \|\| action !== "reset"\)\) return false;/);
  for (const fn of ["sendPromoEvent", "checkAppVersion", "checkMaintenance"]) {
    const body = src.slice(src.indexOf(`function ${fn}(`), src.indexOf(`function ${fn}(`) + 400);
    assert.match(body, /if \(PLAYABLES\) return/, fn);
  }
});

test("playables.js: 유튜브 규칙 (화면 숨김 API 대신 onPause, 저장은 loadData 뒤에만, Esc 기본 동작 유지)", () => {
  const src = read("public/playables.js");
  assert.doesNotThrow(() => new Function(src));
  assert.ok(!/navigator\.language/.test(src));
  assert.match(src, /onPause/);
  assert.match(src, /onResume/);
  assert.match(src, /onAudioEnabledChange/);
  assert.match(src, /firstFrameReady/);
  assert.match(src, /gameReady/);
  assert.ok(src.indexOf("loadData") > 0 && /loaded/.test(src), "저장은 불러오기가 끝난 뒤에만");
  // 웹사이트는 이 파일을 읽지 않는다
  assert.ok(!read("app/cafe.html").includes("playables.js"));
});

test("테스트 서버 /yt-test/: 테스트 서버에서만 묶음을 올리고 열어 준다", () => {
  const worker = readFileSync(new URL("../worker/index.ts", import.meta.url), "utf8");
  const staging = readFileSync(new URL("../.github/workflows/deploy-staging.yml", import.meta.url), "utf8");
  const prod = readFileSync(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
  assert.match(staging, /node scripts\/staging-playables\.mjs/);
  assert.doesNotMatch(prod, /staging-playables/);
  assert.match(worker, /pathname\.startsWith\("\/yt-test\/"\)\) && !isOutfitLabHost\(reqUrl\.hostname\)/);
  assert.match(worker, /script-src 'self' 'unsafe-inline'/);
});
