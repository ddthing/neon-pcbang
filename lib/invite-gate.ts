// Beta invitation gate and administrator-controlled public launch mode.
import {
  listFeedbackForAdmin,
  readLastNotifyResult,
  resolveNtfyConfig,
  rotateNtfyTopic,
  saveNotifySettings,
  sendFeedbackArrivalNotifications,
  updateFeedbackStatus,
} from "./cafe-feedback.mjs";
import { clientIpKey } from "./security-headers.mjs";
import { promoSummary } from "./cafe-promo.mjs";
import { SAVE_MOVE, findTycoonSavesByShop, moveTycoonSave, searchTycoonSaves, listTycoonSaveHistory, restoreTycoonSave, listAdminActions, ADMIN_ACTIONS, DORMANT, dormantSummary, SAVE_REJECT, saveRejectSummary } from "./cafe-tycoon.mjs";
import { LEGAL_DOCS, LEGAL_VERSION, legalPageBody } from "./legal-page.mjs";
import { readMaintenance, writeMaintenance, maintenancePhase, maintenanceStatus, maintenanceFromForm, maintenancePageBody, formatKst, kstLocalValue, MAINT_DEFAULT_MESSAGE } from "./maintenance.mjs";
import {
  FEEDBACK_STATUSES,
  feedbackCategoryLabel,
  feedbackStatusLabel,
} from "../public/tycoon-feedback.mjs";

type DB = D1Database;
type GateEnv = {
  DB?: DB;
  NEON_ADMIN_PASSWORD?: string;
  NEON_INVITE_VAULT_KEY?: string;
  NEON_NTFY_TOPIC?: string;
  NEON_NTFY_BASE_URL?: string;
  NEON_NTFY_TOKEN?: string;
  NEON_FEEDBACK_TG_TOKEN?: string;
  NEON_FEEDBACK_TG_CHAT_ID?: string;
};
const cookieName = "cafe_access";
// The admission record never expires. The browser cookie lasts a year and is renewed on each visit.
const userLife = 365 * 86400_000;
const userSessionExpiry = 253402300799000;
const adminLife = 12 * 3600_000;
const enc = new TextEncoder();
const entryStylesheet = "/invite-entry.css";
const entryBackdrop = "/invite-hall-3d.webp";
// 레티나·큰 화면용 2880px (12-09 사용자 「고화질로」). 작은 화면은 1800px 그대로
const entryBackdropHi = "/invite-hall-3d-2x.webp";
// 로고 (12-09 사용자 B안 「캐릭터 + 이름표」, 하트 없이). 600×448 투명 배경
const entryLogo = "/logo.webp";
// 입장 화면 제목 글꼴(마비옛체). 입장 전에도 받아야 하므로 허용 목록에 넣는다
const entryFont = "/fonts/MabinogiClassicR.woff2";
// 링크 공유 미리보기 이미지 — 초대 전(쿠키 없는) 크롤러도 받아야 하므로 입장 전 허용 목록에 넣는다
const shareImage = "/og-image.jpg";
const SHARE_TITLE = "길모퉁이 PC방";
const SHARE_DESC = "골목 구석 PC방 한 칸에서 시작해 전국에서 원정 오는 PC방까지. 좌석과 층을 늘리고, 알바를 뽑고, 매점부터 대회 무대까지 직접 꾸리는 PC방 경영 타이쿤.";
/** 공유 미리보기 태그 (카톡·디스코드 등). 이미지·주소는 요청한 사이트 기준 절대 주소 (운영·테스트 서버 각각) */
function shareMeta(origin: string) {
  return `<meta name="description" content="${esc(SHARE_DESC)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(SHARE_TITLE)}">
  <meta property="og:title" content="${esc(SHARE_TITLE)}">
  <meta property="og:description" content="${esc(SHARE_DESC)}">
  <meta property="og:url" content="${esc(origin)}/">
  <meta property="og:image" content="${esc(origin)}${shareImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="손님으로 꽉 찬 길모퉁이 PC방 밤 풍경">
  <meta property="og:locale" content="ko_KR">
  <meta name="twitter:card" content="summary_large_image">`;
}

async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", enc.encode(value));
  return [...new Uint8Array(bytes)].map((n) => n.toString(16).padStart(2, "0")).join("");
}
function equal(a: string, b: string) {
  const length = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < length; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
function esc(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (s) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]!));
}

function secureRandomHex() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)),
    (value) => value.toString(16).padStart(2, "0")).join("");
}

// 양식 토큰은 쓰임새별로 묶는다: 공개 초대 페이지에서 받은 토큰을 관리자 요청에 쓸 수 없다.
type FormPurpose = "invite" | "login" | "admin";
const formPurposeOf = (path: string): FormPurpose =>
  path === "/auth/redeem" ? "invite" : path === "/auth/admin-login" ? "login" : "admin";
const formTokenHash = (purpose: FormPurpose, token: string) => digest("form:" + purpose + ":" + token);

// 양식 토큰은 서버 비밀값으로 서명한 64자리 16진수다: 만료(초 4바이트) + 난수 12바이트 + HMAC 앞 16바이트.
// 화면을 열 때는 DB 에 쓰지 않는다 (예전엔 로그인 없이 /invite·/admin/login 을 열 때마다 DELETE+INSERT 2번 →
// 누구나 무제한으로 D1 쓰기를 일으킬 수 있었다, 12-09 보안 점검). 1회용은 제출할 때 「쓴 토큰」으로 한 줄 남겨 지킨다.
const FORM_TOKEN_TTL_MS = 30 * 60_000;
const formKeyCache = new Map<string, Promise<CryptoKey>>();
function formKey(secret: string) {
  let key = formKeyCache.get(secret);
  if (!key) {
    key = crypto.subtle.digest("SHA-256", enc.encode("neon-form-token-v1:" + secret))
      .then((raw) => crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]));
    if (formKeyCache.size > 4) formKeyCache.clear();
    formKeyCache.set(secret, key);
  }
  return key;
}
const toHex = (bytes: Uint8Array) => Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
async function formTokenMac(secret: string, purpose: FormPurpose, body: string) {
  const mac = await crypto.subtle.sign("HMAC", await formKey(secret), enc.encode(purpose + ":" + body));
  return toHex(new Uint8Array(mac).subarray(0, 16));
}
async function issueFormToken(secret: string, purpose: FormPurpose, now = Date.now()) {
  const bytes = new Uint8Array(16);
  new DataView(bytes.buffer).setUint32(0, Math.floor((now + FORM_TOKEN_TTL_MS) / 1000));
  crypto.getRandomValues(bytes.subarray(4));
  const body = toHex(bytes);
  return body + await formTokenMac(secret, purpose, body);
}
/** 서명·만료가 맞으면 만료 시각(ms), 아니면 0 */
async function verifyFormToken(secret: string, purpose: FormPurpose, token: string, now = Date.now()) {
  if (!/^[a-f0-9]{64}$/.test(token)) return 0;
  const body = token.slice(0, 32);
  const expiresAt = parseInt(body.slice(0, 8), 16) * 1000;
  if (!(expiresAt > now) || expiresAt > now + FORM_TOKEN_TTL_MS + 60_000) return 0;
  return equal(token.slice(32), await formTokenMac(secret, purpose, body)) ? expiresAt : 0;
}

async function pageWithForm(
  secret: string, title: string, html: string, status = 200,
  render: (title: string, body: string, status: number) => Response = page,
  purpose: FormPurpose = "admin",
) {
  // A cross-origin attacker cannot read the HTML containing the token.
  const token = await issueFormToken(secret, purpose);
  // GET 검색 양식에는 넣지 않는다 (토큰이 주소·방문 기록에 남지 않게)
  const safeHtml = html.replace(/(<form\b[^>]*\bmethod="post"[^>]*>)/gi,
    '$1<input type="hidden" name="csrf" value="' + token + '">');
  return render(title, safeHtml, status);
}

function htmlResponse(document: string, status: number, assets = "") {
  const headers = new Headers({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; " +
      (assets || "style-src 'unsafe-inline'") });
  return new Response(document, { status, headers });
}

const fontCss = `@import url("https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap");
  @font-face{font-family:"MabinogiClassic";src:url("https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2207-01@1.0/MabinogiClassicR.woff2") format("woff2");font-display:swap}`;
// 관리 화면도 게임과 같은 톤 (STYLE_GUIDE: 뉴트럴 95% + 차콜 #23211f 단일 강조, 본문 Noto Sans KR · 포인트 마비옛체)
function page(title: string, body: string, status = 200, adminTools = false) {
  return htmlResponse(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · 길모퉁이 PC방</title><style>
  ${fontCss}
  :root{--bg:#f5f3ef;--card:#fff;--ink:#23211f;--muted:#57534e;--soft:#8a847c;--line:#e7e2da;--chip:#efebe5;--good:#2f6f59;--good-soft:#e3f1ea;--bad:#b44b52;--bad-soft:#f8e5e6;
    font-family:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;color:var(--ink);background:var(--bg);color-scheme:light}
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px}
  main{width:min(100%,560px);padding:32px;background:var(--card);border:1px solid var(--line);border-radius:24px;box-shadow:0 18px 50px #23211f14}
  h1{margin:4px 0 12px;font:400 27px/1.2 "MabinogiClassic","Noto Sans KR",sans-serif}h2{font-size:16px;font-weight:700;margin:0 0 12px}p{line-height:1.65;margin:0 0 10px}
  label{font-size:13px;font-weight:600;display:block;margin:0 0 6px;color:var(--muted)}
  input,textarea{width:100%;font:inherit;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:#fbfaf8;color:var(--ink)}
  textarea{font:600 13px/1.7 ui-monospace,Menlo,monospace;resize:vertical}
  button,.button{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;background:var(--ink);color:#fff;padding:11px 18px;border-radius:999px;font-family:inherit;font-size:14px;font-weight:600;line-height:1.2;cursor:pointer;text-decoration:none}
  button:hover{background:#3a3733}button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
  a{color:var(--ink)}form{margin:12px 0}.hint{color:var(--soft);font-size:13px}.error{color:var(--bad);font-weight:600}
  .eyebrow{color:var(--soft);font-size:12px;font-weight:600;letter-spacing:.06em;margin:0}
  .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.row>*{flex-shrink:0}
  table{border-collapse:collapse;width:100%;font-size:13px}th,td{border-bottom:1px solid var(--line);padding:11px 8px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{color:var(--soft);font-weight:600;font-size:12px}
  .muted{color:var(--soft)}
  main.admin{width:min(100%,980px);padding:clamp(16px,4vw,34px)}.admin-header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .admin-header h1{margin-bottom:0}.admin-header form,.admin td form{margin:0}
  .admin section{margin-top:18px;padding:18px;border:1px solid var(--line);border-radius:18px;background:#fdfcfa}
  .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px}
  .stat{padding:14px 16px;border-radius:16px;background:var(--chip)}.stat b{display:block;font-size:26px;line-height:1.2}.stat span{font-size:12px;color:var(--muted)}
  .admin-fields{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:10px;align-items:end}
  .pill{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:var(--chip);font-size:12px;font-weight:600;color:var(--muted)}
  .pill.is-on{background:var(--good-soft);color:var(--good)}
  .admin-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:18px 0 4px;padding:4px;border-radius:14px;background:var(--chip);position:sticky;top:8px;z-index:5}
  .admin-tabs a{text-align:center;padding:9px 6px;border-radius:10px;font-size:14px;font-weight:600;color:var(--muted);text-decoration:none;white-space:nowrap}
  .admin-header .row{flex-wrap:wrap}
  main.admin{min-width:0;max-width:100%}body:has(main.admin){grid-template-columns:minmax(0,1fr);justify-items:center}
  .admin table.reject-table{min-width:0}.reject-table td{width:52px;text-align:right;vertical-align:top}.reject-table thead th+th{text-align:right}.reject-table th[scope="row"]{font-weight:600;white-space:normal}
  .admin-tabs a:hover{color:#23211f}
  .admin-tabs a.is-on{background:#fff;color:#23211f;box-shadow:0 1px 3px rgba(35,33,31,.12)}
  .admin .quiet{background:var(--chip);color:var(--ink)}.admin .quiet:hover{background:#e5e0d8}
  .admin .table-wrap{overflow:auto}.admin table{min-width:620px}.admin .actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
  .admin summary{cursor:pointer;color:var(--muted);font-size:13px}.admin td a{font-size:13px}
  .admin .danger summary{color:var(--bad)}.admin .danger p{font-size:12px;color:var(--muted);margin:6px 0}.admin .danger button{background:var(--bad);padding:7px 12px;font-size:12px}
  .admin .bulk-clean{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}
  .admin .bulk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:10px}
  .admin .bulk-grid form{margin:0;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:#fff}
  .admin .check-row{display:flex;gap:8px;align-items:center;font-weight:500;font-size:12px;color:var(--muted);margin:8px 0 10px}
  .admin .check-row input{width:auto;margin:0}
  .badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap;background:var(--chip);color:var(--muted)}
  .badge.is-live{background:var(--good-soft);color:var(--good)}.badge.is-off{background:var(--bad-soft);color:var(--bad)}
  .code-reveal{padding:14px;border-radius:14px;background:var(--chip)}.code-reveal .row{align-items:stretch}
  .code-reveal input{flex:1 1 220px;width:auto;min-width:0;font:700 clamp(15px,2.4vw,20px) ui-monospace,Menlo,monospace;letter-spacing:.08em;background:#fff}
  .copy-status{min-height:1.4em;margin:6px 0 0}
  select{font:inherit;min-height:36px;padding:6px 10px;border:1px solid #d4cfc7;border-radius:10px;background:#fff;color:#23211f}
  .fb-notice{margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#eef3f9;color:#1e3a5f;font-size:13px;font-weight:600}
  .fb-filters{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 14px}
  .fb-filter{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:999px;border:1px solid #d4cfc7;background:#fff;color:#23211f;text-decoration:none;font-size:13px;font-weight:600}
  .fb-filter.is-on{background:#23211f;border-color:#23211f;color:#fff}
  .fb-list{display:grid;gap:10px}
  .fb-card{padding:14px;border:1px solid #e5e0d8;border-radius:14px;background:#fcfbf9;display:grid;gap:8px}
  .fb-card{scroll-margin-top:16px}.fb-card:target{border-color:#23211f;box-shadow:0 0 0 2px rgba(35,33,31,.18)}
  .fb-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
  .fb-badges{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
  .fb-cat{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:#ece7df;color:#23211f}
  .fb-cat-bug{background:#fdeceb;color:#991b1b}
  .fb-cat-suggestion{background:#eef3f9;color:#1e40af}
  .fb-status{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:#ece7df;color:#3f3a36}
  .fb-status-received{background:#fef3c7;color:#92400e}
  .fb-status-checked{background:#e0f2fe;color:#075985}
  .fb-status-applied{background:#dcfce7;color:#166534}
  .fb-status-rejected{background:#f3f4f6;color:#4b5563}
  .fb-content{margin:0;white-space:pre-wrap;word-break:break-word;line-height:1.55;color:#23211f;font-size:14px}
  .fb-meta{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:#66605a}
  .fb-status-form{display:inline-flex;align-items:center;gap:6px}
  .fb-ntfy{margin-top:14px;padding:12px 14px;border:1px solid #e5e0d8;border-radius:12px;background:#f8f6f2}
  .fb-ntfy>summary{cursor:pointer;font-weight:700;color:#23211f;font-size:14px}
  .fb-ntfy-body{margin-top:10px;display:grid;gap:10px}
  .fb-ntfy-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .fb-ntfy .code-reveal input{font-size:13px;letter-spacing:.02em}
  .fb-copy-label{display:block;margin:0 0 6px;font-size:12px;font-weight:700;color:#23211f}
  .fb-ntfy-diag{margin:0;padding:10px 12px;border-radius:10px;background:#fff;border:1px solid #e5e0d8;font-size:12.5px;line-height:1.5;color:#23211f}
  .fb-ntfy-warn{margin:0;padding:10px 12px;border-radius:10px;background:#fef3c7;border:1px solid #f59e0b55;color:#78350f;font-size:12.5px;line-height:1.55}
  .fb-ntfy-config{margin-top:4px;padding-top:12px;border-top:1px solid #e5e0d8;display:grid;gap:8px}
  .fb-ntfy-config h3{margin:0;font-size:13.5px;font-weight:700;color:#23211f}
  .fb-ntfy-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .fb-field{display:grid;gap:4px;font-size:12px;color:#57534e}
  .fb-field input{width:100%;min-height:36px;padding:6px 10px;border:1px solid #d4cfc7;border-radius:10px;background:#fff;color:#23211f;font:inherit}
  .fb-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#57534e;cursor:pointer}
  .fb-check input{width:auto;min-height:0;margin:0}
  .fb-empty{margin:8px 0;color:#66605a;font-size:14px}
  @media(max-width:640px){.admin-tabs{grid-template-columns:1fr 1fr}body{padding:10px}.stats{grid-template-columns:1fr 1fr 1fr}.stat b{font-size:20px}.admin-fields{grid-template-columns:1fr 1fr}.admin-fields>div:first-child{grid-column:1 / -1}.fb-ntfy-grid{grid-template-columns:1fr}}
  </style>${adminTools ? '<script defer src="/invite-admin.js"></script>' : ""}</head><body><main${adminTools ? ' class="admin"' : ""}>${body}</main></body></html>`, status,
    "style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com https://cdn.jsdelivr.net" + (adminTools ? "; script-src 'self'" : ""));
}
function go(path: string, cookie?: string) {
  const headers = new Headers({ Location: path, "Cache-Control": "no-store" });
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
function getCookie(request: Request) {
  const raw = request.headers.get("Cookie") || "";
  return raw.split(";").map((value) => value.trim()).find((p) => p.startsWith(cookieName + "="))?.slice(cookieName.length + 1) || "";
}
function cookie(value: string, request: Request, seconds: number) {
  return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;
}
function clearCookie(request: Request) { return cookie("", request, 0); }
// Called only on authenticated page loads (after gate() has authorized the request).
export function renewUserCookie(request: Request) {
  const token = getCookie(request);
  return /^u_[a-f0-9]{64}$/.test(token) ? cookie(token, request, Math.floor(userLife / 1000)) : null;
}
const GATE_CACHE_TTL_MS = 15_000;
// 게임 파일 입장 확인 결과는 10분 기억한다. 파일 수십 개가 새로고침마다 D1 을 다시 읽다 하나라도 실패하면
// 화면이 안 켜졌다(12-08 「자꾸 접속이 안 된대」). 코드 회수는 invalidateGateCache 가 바로 지우고, API 는 매번 확인한다.
const STATIC_SESSION_TTL_MS = 10 * 60_000;
const STATIC_SESSION_CACHE_MAX = 200;
const accessModeCache = new WeakMap<DB, { mode: "invite" | "public"; expiresAt: number }>();
const staticSessionCache = new WeakMap<DB, Map<string, number>>();

function setCachedAccessMode(db: DB, mode: "invite" | "public", now = Date.now()) {
  accessModeCache.set(db, { mode, expiresAt: now + GATE_CACHE_TTL_MS });
}

function getCachedAccessMode(db: DB, now = Date.now()): "invite" | "public" | null {
  const hit = accessModeCache.get(db);
  return hit && hit.expiresAt > now ? hit.mode : null;
}

function setCachedStaticSession(db: DB, tokenHash: string, now = Date.now()) {
  let map = staticSessionCache.get(db);
  if (!map) {
    map = new Map();
    staticSessionCache.set(db, map);
  }
  if (!map.has(tokenHash) && map.size >= STATIC_SESSION_CACHE_MAX) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(tokenHash, now + STATIC_SESSION_TTL_MS);
}

function hasCachedStaticSession(db: DB, tokenHash: string, now = Date.now()) {
  const map = staticSessionCache.get(db);
  const exp = map?.get(tokenHash);
  if (exp === undefined) return false;
  if (exp <= now) {
    map!.delete(tokenHash);
    return false;
  }
  return true;
}

export function invalidateGateCache(db: DB, tokenHash?: string) {
  accessModeCache.delete(db);
  if (tokenHash) staticSessionCache.get(db)?.delete(tokenHash);
  else staticSessionCache.delete(db);
}

// 게임 파일 요청은 새로고침마다 수십 개가 한꺼번에 온다. D1 이 잠깐 실패하면 그중 하나가 503 이 되어
// 화면 전체가 안 켜졌으므로(12-08 제보) 읽기 한 번은 잠깐 쉬고 다시 해 본다.
async function retryOnce<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch {
    await new Promise((r) => setTimeout(r, 150));
    return fn();
  }
}

function isCacheableStaticAsset(method: string, path: string) {
  if (method !== "GET" && method !== "HEAD") return false;
  if (path.startsWith("/api/") || path === "/world.js") return false;
  if (path === "/invite-admin.js" || path === "/version.json") return false;
  return /\.(?:js|mjs|css|woff2|png|webp|ico|svg|webmanifest)$/i.test(path);
}

async function accessMode(db: DB): Promise<"invite" | "public"> {
  const setting = await db.prepare("SELECT value FROM invite_settings WHERE key = 'site_access'")
    .first<{ value: string }>();
  const mode = setting?.value === "public" ? "public" : "invite";
  setCachedAccessMode(db, mode);
  return mode;
}
type FormResult = { params: URLSearchParams; error?: never } | { params?: never; error: string };
async function form(request: Request, db: DB, secret: string, purpose: FormPurpose): Promise<FormResult> {
  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) {
    return { error: "CONTENT_TYPE" };
  }
  const input = await request.text();
  if (input.length > 2048) return { error: "SIZE" };
  const params = new URLSearchParams(input);
  const token = params.get("csrf") || "";
  const now = Date.now();
  const expiresAt = await verifyFormToken(secret, purpose, token, now);
  if (!expiresAt) return { error: "FORM_TOKEN" };
  // 서명이 맞는 토큰만 「쓴 토큰」으로 기록한다 (같은 토큰을 두 번 내면 두 번째는 거절)
  const [, used] = await db.batch([
    db.prepare("DELETE FROM invite_form_tokens WHERE expires_at <= ?").bind(now),
    db.prepare("INSERT INTO invite_form_tokens (token_hash, expires_at) VALUES (?, ?) ON CONFLICT(token_hash) DO NOTHING")
      .bind(await formTokenHash(purpose, token), expiresAt),
  ]);
  if (!used.meta.changes) return { error: "FORM_TOKEN" };
  params.delete("csrf");
  return { params };
}
function entryDocument(title: string, body: string, status: number, origin = "https://motoongpc.com", variant: "entry" | "legal" = "entry", extraHead = "") {
  return htmlResponse(`<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#f5f3ef">
  <meta name="robots" content="noindex,nofollow">
  ${shareMeta(origin)}
  <title>${esc(title)} · 길모퉁이 PC방</title>
  <link rel="preload" href="${entryFont}" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${entryStylesheet}">${extraHead}
</head>
<body${variant === "legal" ? ' class="is-legal"' : ""}>
  ${variant === "legal" ? "" : `<img class="entry-art" src="${entryBackdrop}" srcset="${entryBackdrop} 1800w, ${entryBackdropHi} 2880w" sizes="100vw" width="1800" height="1125" fetchpriority="high" alt="">`}
  <header class="entry-bar">
    <span class="entry-brand">길모퉁이 PC방</span>
    <span class="entry-tag"><i aria-hidden="true"></i> 베타 테스트 · 초대제</span>
  </header>
  <main class="${variant === "legal" ? "legal-layout" : "entry-layout"}">${body}</main>
</body>
</html>`, status, "style-src 'self' https://fonts.googleapis.com; img-src 'self'; font-src 'self' https://cdn.jsdelivr.net https://fonts.gstatic.com");
}

async function invitePage(secret: string, message = "", status = 200, origin?: string) {
  return pageWithForm(secret, "초대코드 입장", `
    <section class="entry-card" aria-labelledby="entry-title">
      <img class="entry-logo" src="${entryLogo}" width="600" height="448" alt="길모퉁이 PC방">
      <p class="entry-eyebrow">BETA ENTRANCE</p>
      <h1 id="entry-title">어서 오세요, 사장님</h1>
      <p class="entry-description" id="entry-help">초대받은 분만 들어올 수 있는 베타 테스트예요. 받은 초대코드를 입력하면 내 PC방을 열 수 있어요.</p>
      <form method="post" action="/auth/redeem">
        <label for="code">초대코드</label>
        <input id="code" name="code" maxlength="64" autocomplete="one-time-code" autocapitalize="characters"
          spellcheck="false" required placeholder="XXXX-XXXX-XXXX"
          aria-describedby="entry-help${message ? " entry-error" : ""}"${message ? ' aria-invalid="true"' : ""}>
        <label class="entry-agree">
          <input type="checkbox" name="agree" value="yes" required>
          <span><a href="/terms" target="_blank" rel="noopener">이용약관</a> 및 <a href="/privacy" target="_blank" rel="noopener">개인정보처리방침</a>에 동의합니다. <em>(필수)</em></span>
        </label>
        ${message ? `<p class="entry-error" id="entry-error" role="alert">${esc(message)}</p>` : ""}
        <button type="submit">입장하기 <span aria-hidden="true">→</span></button>
      </form>
      <p class="entry-note">코드가 없다면 초대해 준 분께 받아 주세요. 한 번 입장한 기기는 다음부터 바로 들어와요.</p>
    </section>`, status, (t, b, st) => entryDocument(t, b, st, origin), "invite");
}
async function adminLogin(secret: string, message = "") {
  return pageWithForm(secret, "관리자 로그인", `<p class="eyebrow">길모퉁이 PC방 · 관리자</p><h1>관리자 로그인</h1>
  ${message ? `<p class="error">${esc(message)}</p>` : ""}
  <form method="post" action="/auth/admin-login"><label for="password">관리자 비밀번호</label><input type="password" id="password" name="password" maxlength="256" required autocomplete="current-password"><p style="margin-top:14px"><button>로그인</button></p></form>
  <p><a href="/invite">초대코드 입력으로 돌아가기</a></p>`, 200, page, "login");
}
async function currentSession(db: DB, request: Request, precomputed?: { token: string; hash: string }) {
  const token = precomputed ? precomputed.token : getCookie(request);
  if (!/^[ua]_[a-f0-9]{64}$/.test(token)) return null;
  const hash = precomputed ? precomputed.hash : await digest(token);
  const now = Date.now();
  const row = await db.prepare(`SELECT s.id, s.role, s.invite_id FROM invite_sessions s
    LEFT JOIN invite_codes c ON c.id = s.invite_id
    WHERE s.token_hash = ? AND s.expires_at > ?
    AND (s.role = 'admin' OR (s.role = 'user' AND c.id IS NOT NULL AND c.revoked_at IS NULL))
    LIMIT 1`).bind(hash, now).first<{ id: string; role: string; invite_id: string | null }>();
  if (row) setCachedStaticSession(db, hash, now);
  else staticSessionCache.get(db)?.delete(hash);
  return row;
}
async function createSession(db: DB, role: "admin" | "user", inviteId: string | null, request: Request, consentAt?: number) {
  const token = (role === "user" ? "u_" : "a_") +
    Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, "0")).join("");
  const life = role === "admin" ? adminLife : userLife;
  const now = Date.now();
  const tokenHash = await digest(token);
  const sessionId = crypto.randomUUID();
  const statements = [
    db.prepare("DELETE FROM invite_sessions WHERE expires_at <= ?").bind(now),
    db.prepare("INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(sessionId, tokenHash, role, inviteId, now, role === "user" ? userSessionExpiry : now + life),
  ];
  // 약관·처리방침 동의 기록: 언제(agreed_at) 어느 판(version)에 동의했는지만 남긴다 (초대 ID·세션 ID로 연결, 개인정보 추가 수집 없음)
  if (consentAt) {
    statements.push(db.prepare(`INSERT INTO legal_consents (id, invite_id, session_id, terms_version, privacy_version, agreed_at)
      VALUES (?, ?, ?, ?, ?, ?)`).bind(crypto.randomUUID(), inviteId, sessionId, LEGAL_VERSION, LEGAL_VERSION, consentAt));
  }
  await db.batch(statements);
  setCachedStaticSession(db, tokenHash, now);
  return cookie(token, request, Math.floor(life / 1000));
}
// 폰으로 치기 쉬운 12자리 (헷갈리는 0·O·1·I·L 제외 31자, 약 59비트) — 입력 시도 제한과 함께 쓴다
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function generateCode() {
  let out = "";
  while (out.length < 12) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < 248 && out.length < 12) out += CODE_ALPHABET[b % 31]; // 248 = 31×8, 치우침 없이
    }
  }
  return out.match(/.{4}/g)!.join("-");
}
/** 입력한 글자를 저장 형식으로 — 새 12자리(XXXX-XXXX-XXXX) 또는 예전 24자리 16진수(XXXXXX-…) */
export function normalizeInviteCode(raw: string) {
  const plain = String(raw || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (plain.length === 12 && [...plain].every((c) => CODE_ALPHABET.includes(c))) return plain.match(/.{4}/g)!.join("-");
  if (/^[0-9A-F]{24}$/.test(plain)) return plain.match(/.{6}/g)!.join("-");
  return null;
}
function vaultConfigured(secret?: string): secret is string {
  return typeof secret === "string" && /^[0-9a-f]{64}$/i.test(secret);
}
async function vaultKey(secret: string) {
  const bytes = new Uint8Array(32);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(secret.slice(i * 2, i * 2 + 2), 16);
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function sealInvite(code: string, id: string, secret: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: enc.encode(id) }, await vaultKey(secret), enc.encode(code),
  );
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)));
}
async function readInvite(sealed: string, id: string, secret: string) {
  const bytes = Uint8Array.from(atob(sealed), (char) => char.charCodeAt(0));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: enc.encode(id) }, await vaultKey(secret), bytes.slice(12),
  );
  return new TextDecoder().decode(plain);
}

type InviteRow = {
  id: string; label: string; created_at: number; expires_at: number; max_uses: number;
  uses: number; revoked_at: number | null; recoverable: number;
};
function inviteStatus(item: Pick<InviteRow, "revoked_at" | "expires_at" | "max_uses" | "uses">, now: number) {
  if (item.revoked_at !== null) return "회수됨";
  if (item.expires_at <= now) return "만료됨";
  if (item.uses >= item.max_uses) return "사용 완료";
  return "사용 가능";
}
const seoulDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric",
});
const seoulDateTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
});

type SaveRow = { member_id: string; shop_name: string; owner_name: string; level: number; day: number; total_earned: number; updated_at: number };
const SAVE_MOVE_MSG: Record<string, [string, boolean]> = {
  moved: ["옮겼어요. 테스터에게 새로고침 후 「그 가게 불러오기」를 누르라고 알려 주세요.", true],
  confirm: ["확인 체크를 해 주세요.", false],
  same: ["옛 가게와 새 가게로 같은 저장을 골랐어요.", false],
  missing: ["고른 저장을 찾지 못했어요. 다시 검색해 주세요.", false],
  id: ["옛 가게와 새 가게를 하나씩 골라 주세요.", false],
};
// 관리자 전용: 브라우저 데이터를 지워 기기 ID를 잃은 테스터의 가게를 새 기기로 옮긴다
async function renderSaveMoveSection(db: DB, url: URL) {
  const fromName = (url.searchParams.get("moveFrom") || "").trim().slice(0, SAVE_MOVE.nameMax);
  const toName = (url.searchParams.get("moveTo") || "").trim().slice(0, SAVE_MOVE.nameMax);
  const msg = SAVE_MOVE_MSG[url.searchParams.get("moveMsg") || ""];
  const [fromRows, toRows] = fromName && toName
    ? await Promise.all([findTycoonSavesByShop(db, fromName), findTycoonSavesByShop(db, toName)]) as [SaveRow[], SaveRow[]]
    : [[], []];
  const table = (rows: SaveRow[], field: string, label: string) => rows.length
    ? `<div class="table-wrap" tabindex="0" role="region" aria-label="${label}"><table><thead><tr><th scope="col">선택</th><th scope="col">사장 이름</th><th scope="col">레벨</th><th scope="col">일차</th><th scope="col">누적 매출</th><th scope="col">마지막 저장</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr><td><input type="radio" name="${field}" value="${esc(r.member_id)}" aria-label="${esc(r.owner_name)} 선택" style="width:auto"${rows.length === 1 && i === 0 ? " checked" : ""} required></td>
        <td>${esc(r.owner_name)}</td><td>${Number(r.level) || 0}</td><td>${Number(r.day) || 0}</td>
        <td>${(Number(r.total_earned) || 0).toLocaleString("ko-KR")}</td><td>${seoulDateTime.format(Number(r.updated_at) || 0)}</td></tr>`).join("")}
      </tbody></table></div>`
    : `<p class="error">「${esc(label)}」 이름의 저장이 없어요.</p>`;
  const results = fromName && toName ? `<form method="post" action="/auth/admin-save-move">
      <h3 style="font-size:14px;margin:14px 0 6px">옛 가게 · ${esc(fromName)}</h3>${table(fromRows, "from", fromName)}
      <h3 style="font-size:14px;margin:14px 0 6px">새 임시 가게 · ${esc(toName)}</h3>${table(toRows, "to", toName)}
      ${fromRows.length && toRows.length ? `<label class="check-row"><input type="checkbox" name="confirm" value="yes" required> 사장 이름·레벨·일차를 테스터에게 확인했어요. 새 임시 가게는 지워져요.</label>
      <button type="submit">저장 옮기기</button>` : ""}
    </form>` : "";
  return `<section id="save-move"><h2>가게 저장 옮기기</h2>
  <p class="hint">브라우저 데이터를 지워 가게를 잃은 테스터용이에요. 테스터가 겹치지 않는 이름으로 임시 가게를 개업하면, 옛 가게를 그 기기로 옮겨요. 가게 이름은 누구나 같게 지을 수 있으니 사장 이름·레벨·일차를 꼭 확인하세요.</p>
  ${msg ? `<p class="${msg[1] ? "fb-notice" : "error"}" role="status">${esc(msg[0])}</p>` : ""}
  <form method="get" action="/admin#save-move"><div class="admin-fields" style="grid-template-columns:1fr 1fr auto">
    <div><label for="move-from">옛 가게 이름</label><input id="move-from" name="moveFrom" maxlength="${SAVE_MOVE.nameMax}" value="${esc(fromName)}" required></div>
    <div><label for="move-to">새 임시 가게 이름</label><input id="move-to" name="moveTo" maxlength="${SAVE_MOVE.nameMax}" value="${esc(toName)}" required></div>
    <div><button type="submit" class="quiet">찾기</button></div></div></form>
  ${results}</section>`;
}
type HistoryRow = { id: number; taken_at: number; reason: string; saved_at: number; shop_name: string; level: number; gold: number; hearts: number; day: number; total_earned: number };
type FoundRow = SaveRow & { gold: number };
const SAVE_RESTORE_MSG: Record<string, [string, boolean]> = {
  restored: ["되돌렸어요. 유저에게 게임을 다시 켜고 「불러오기」를 누르라고 알려 주세요. 되돌리기 직전 상태도 목록에 「되돌리기 직전」으로 남았어요.", true],
  confirm: ["확인 체크를 해 주세요.", false],
  missing: ["고른 시점을 찾지 못했어요. 다시 검색해 주세요.", false],
  id: ["되돌릴 시점을 골라 주세요.", false],
};
const memberIdPattern = /^[a-f0-9]{64}$/;
const num = (v: unknown) => (Number(v) || 0).toLocaleString("ko-KR");
// 관리자 전용: 유저 한 명의 저장만 예전 시점(30분 단위 이력)으로 되돌린다. 서버 전체 되돌리기는 docs/rollback-runbook.md
async function renderSaveRestoreSection(db: DB, url: URL) {
  const q = (url.searchParams.get("restoreQ") || "").trim().slice(0, SAVE_MOVE.nameMax);
  const msg = SAVE_RESTORE_MSG[url.searchParams.get("restoreMsg") || ""];
  const found = q ? await searchTycoonSaves(db, q) as FoundRow[] : [];
  const pickedParam = url.searchParams.get("restoreMember") || "";
  const picked = found.find((r) => r.member_id === pickedParam) || (found.length === 1 ? found[0] : null);
  const history = picked ? await listTycoonSaveHistory(db, picked.member_id) as HistoryRow[] : [];
  const pickLink = (r: FoundRow) => `/admin?restoreQ=${encodeURIComponent(q)}&restoreMember=${r.member_id}#save-restore`;
  const foundTable = q ? (found.length
    ? `<div class="table-wrap" tabindex="0" role="region" aria-label="검색한 가게"><table><thead><tr><th scope="col">가게</th><th scope="col">사장 이름</th><th scope="col">레벨</th><th scope="col">골드</th><th scope="col">일차</th><th scope="col">마지막 저장</th><th scope="col"></th></tr></thead><tbody>
      ${found.map((r) => `<tr${picked?.member_id === r.member_id ? ' aria-current="true"' : ""}><td>${esc(r.shop_name)}</td><td>${esc(r.owner_name)}</td><td>${Number(r.level) || 0}</td><td>${num(r.gold)}</td><td>${Number(r.day) || 0}</td>
        <td>${seoulDateTime.format(Number(r.updated_at) || 0)}</td><td>${picked?.member_id === r.member_id ? "선택됨" : `<a href="${pickLink(r)}">이력 보기</a>`}</td></tr>`).join("")}
      </tbody></table></div>`
    : `<p class="error">「${esc(q)}」(으)로 찾은 가게가 없어요.</p>`) : "";
  const reasonLabel = (r: string) => (r === "restore" ? "되돌리기 직전" : "자동");
  const historyForm = picked ? (history.length
    ? `<form method="post" action="/auth/admin-save-restore">
      <input type="hidden" name="member" value="${esc(picked.member_id)}"><input type="hidden" name="q" value="${esc(q)}">
      <h3 style="font-size:14px;margin:14px 0 6px">${esc(picked.shop_name)} · ${esc(picked.owner_name)} — 지금: 레벨 ${Number(picked.level) || 0} · 골드 ${num(picked.gold)} · ${Number(picked.day) || 0}일차</h3>
      <div class="table-wrap" tabindex="0" role="region" aria-label="저장 이력"><table><thead><tr><th scope="col">선택</th><th scope="col">그때 저장 시각</th><th scope="col">레벨</th><th scope="col">골드</th><th scope="col">일차</th><th scope="col">하트</th><th scope="col">누적 매출</th><th scope="col">종류</th></tr></thead><tbody>
      ${history.map((h) => `<tr><td><input type="radio" name="snap" value="${Number(h.id)}" aria-label="${seoulDateTime.format(Number(h.saved_at) || 0)} 선택" style="width:auto" required></td>
        <td>${seoulDateTime.format(Number(h.saved_at) || 0)}</td><td>${Number(h.level) || 0}</td><td>${num(h.gold)}</td><td>${Number(h.day) || 0}</td>
        <td>${num(h.hearts)}</td><td>${num(h.total_earned)}</td><td>${reasonLabel(String(h.reason))}</td></tr>`).join("")}
      </tbody></table></div>
      <label class="check-row"><input type="checkbox" name="confirm" value="yes" required> 이 유저의 저장만 고른 시점으로 되돌려요. 유저에게 게임을 닫아 달라고 먼저 알렸어요.</label>
      <button type="submit">이 시점으로 되돌리기</button>
    </form>`
    : `<p class="error">이 가게는 아직 저장 이력이 없어요. 이력은 저장할 때 30분에 한 번씩 쌓여요. 이력이 쌓이기 전 시점은 docs/rollback-runbook.md 의 Time Travel 방법으로 되돌려요.</p>`) : "";
  return `<section id="save-restore"><h2>세이브 되돌리기</h2>
  <p class="hint">버그 등으로 망가진 유저 한 명의 저장만 예전 시점으로 되돌려요. 다른 유저에게는 영향이 없어요. 이력은 최근 24시간은 30분 단위, 7일까지는 하루 1개씩 남아요.</p>
  ${msg ? `<p class="${msg[1] ? "fb-notice" : "error"}" role="status">${esc(msg[0])}</p>` : ""}
  <form method="get" action="/admin#save-restore"><div class="admin-fields" style="grid-template-columns:1fr auto">
    <div><label for="restore-q">가게 이름(일부) 또는 사장 이름</label><input id="restore-q" name="restoreQ" maxlength="${SAVE_MOVE.nameMax}" value="${esc(q)}" required></div>
    <div><button type="submit" class="quiet">찾기</button></div></div></form>
  ${foundTable}${historyForm}</section>`;
}
type AdminActionRow = { id: number; at: number; action: string; member_id: string; from_id: string; shop_name: string; owner_name: string; detail: string };
// 관리자 전용: 저장 옮기기·되돌리기를 언제 어느 가게에 했는지 (읽기만, 지우는 버튼 없음)
async function renderAdminActionsSection(db: DB) {
  const rows = await listAdminActions(db) as AdminActionRow[];
  const days = Math.round(ADMIN_ACTIONS.keepMs / 86_400_000);
  const label = (a: string) => (a === "move" ? "저장 옮기기" : a === "restore" ? "세이브 되돌리기" : a);
  const short = (id: string) => (id ? esc(String(id).slice(0, 8)) : "");
  const table = rows.length
    ? `<div class="table-wrap" tabindex="0" role="region" aria-label="관리자 작업 기록"><table><thead><tr><th scope="col">시각</th><th scope="col">작업</th><th scope="col">가게 · 사장</th><th scope="col">내용</th><th scope="col">기기 해시</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${seoulDateTime.format(Number(r.at) || 0)}</td><td>${esc(label(String(r.action)))}</td>
        <td>${r.member_id ? `${esc(r.shop_name)} · ${esc(r.owner_name)}` : "(유저가 데이터를 지움)"}</td><td>${esc(r.detail)}</td>
        <td>${r.from_id ? `${short(r.from_id)} → ` : ""}${short(r.member_id)}</td></tr>`).join("")}
      </tbody></table></div>`
    : `<p class="hint">아직 기록이 없어요.</p>`;
  return `<section id="admin-actions"><h2>관리자 작업 기록</h2>
  <p class="hint">「가게 저장 옮기기」·「세이브 되돌리기」를 실행하면 자동으로 한 줄 남아요. 최근 ${ADMIN_ACTIONS.listMax}건을 보여 주고, ${days}일 지난 기록은 지워져요.</p>
  ${table}</section>`;
}
type DormantRow = { shop_name: string; owner_name: string; level: number; updated_at: number; removeAt: number };
// 관리자 전용: 휴면 가게 정리(1년 미접속, 개인정보처리방침 제3조) 현황. 읽기만 한다 — 정리는 서버가 날마다 저절로 한다
async function renderDormantSection(db: DB) {
  type Summary = { due: number; soon: number; lastAt: number; lastRemoved: number; list: DormantRow[] };
  let s: Summary;
  try {
    s = await dormantSummary(db) as Summary;
  } catch (err) {
    // 게임 표가 아직 없거나 읽기에 실패해도 관리자 화면 전체는 열려야 한다
    console.error("dormant summary failed", err instanceof Error ? err.message : "err");
    return `<section id="dormant"><h2>휴면 가게 정리</h2><p class="hint">현황을 읽지 못했어요. 잠시 뒤 새로고침해 주세요.</p></section>`;
  }
  const days = (ms: number) => Math.round(ms / 86_400_000);
  const startDate = seoulDateTime.format(DORMANT.startAt);
  const table = s.list.length
    ? `<div class="table-wrap" tabindex="0" role="region" aria-label="곧 정리될 가게"><table><thead><tr><th scope="col">가게</th><th scope="col">사장 이름</th><th scope="col">레벨</th><th scope="col">마지막 저장</th><th scope="col">정리 예정</th></tr></thead><tbody>
      ${s.list.map((r) => `<tr><td>${esc(r.shop_name)}</td><td>${esc(r.owner_name)}</td><td>${Number(r.level) || 0}</td>
        <td>${seoulDateTime.format(Number(r.updated_at) || 0)}</td><td>${seoulDateTime.format(Number(r.removeAt) || 0)}</td></tr>`).join("")}
      </tbody></table></div>`
    : `<p class="hint">${days(DORMANT.noticeMs)}일 안에 정리될 가게가 없어요.</p>`;
  return `<section id="dormant"><h2>휴면 가게 정리</h2>
  <p class="hint">${days(DORMANT.idleMs)}일 동안 저장이 없던 가게는 서버가 하루 한 번 저절로 지워요(${startDate}부터). 베타 참여 명단·약관 동의 기록·건의는 남아요.</p>
  <p>지금 정리 대상 <b>${s.due}</b>곳 · ${days(DORMANT.noticeMs)}일 안에 대상이 될 가게 <b>${s.soon}</b>곳 · 마지막 정리 ${s.lastAt ? `${seoulDateTime.format(s.lastAt)} (${s.lastRemoved}곳)` : "아직 없음"}</p>
  ${table}</section>`;
}
// 관리자 전용: 저장 거절 이유별 횟수 (최근 7일, 한국 날짜). 읽기만 한다. 0인 이유는 줄을 만들지 않아 짧게 보인다
async function renderSaveRejectSection(db: DB) {
  type Day = { date: string; counts: Record<string, number>; maxChars: number };
  let days: Day[];
  try {
    days = await saveRejectSummary(db) as Day[];
  } catch (err) {
    console.error("save reject summary failed", err instanceof Error ? err.message : "err");
    return `<section id="save-rejects"><h2>저장 거절</h2><p class="hint">현황을 읽지 못했어요. 잠시 뒤 새로고침해 주세요.</p></section>`;
  }
  const reasons = SAVE_REJECT.reasons as ReadonlyArray<{ id: string; label: string; hint: string }>;
  const sum = (id: string, list: Day[]) => list.reduce((a, d) => a + (Number(d.counts[id]) || 0), 0);
  const total = reasons.reduce((a, r) => a + sum(r.id, days), 0);
  const maxChars = Math.max(0, ...days.map((d) => Number(d.maxChars) || 0));
  const intro = `<p class="hint">서버가 게임 저장을 받지 않은 횟수예요. 거절된 동안 그 가게는 랭킹이 오르지 않아요. 한국 날짜 기준이에요.</p>`;
  if (!total) {
    return `<section id="save-rejects"><h2>저장 거절</h2>${intro}<p>최근 ${SAVE_REJECT.keepDays}일 동안 거절된 저장이 없어요.</p></section>`;
  }
  const rows = reasons.filter((r) => sum(r.id, days)).map((r) => `<tr><th scope="row">${esc(r.label)}<br><small class="muted">${esc(r.hint)}</small></th>
    <td>${sum(r.id, days.slice(0, 1))}</td><td>${sum(r.id, days.slice(1, 2))}</td><td><b>${sum(r.id, days)}</b></td></tr>`).join("");
  return `<section id="save-rejects"><h2>저장 거절</h2>${intro}
  <p>최근 ${SAVE_REJECT.keepDays}일 합계 <b>${total}</b>번${maxChars ? `, 가장 큰 저장 ${Math.round(maxChars / 1000)}K자 (한도 200K자)` : ""}</p>
  <div class="table-wrap" tabindex="0" role="region" aria-label="저장 거절 이유별 횟수"><table class="reject-table"><thead><tr><th scope="col">이유</th><th scope="col">오늘</th><th scope="col">어제</th><th scope="col">${SAVE_REJECT.keepDays}일</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
/** 서로 게임 홍보 영상 횟수 (12-15). 누가 봤는지는 남기지 않는다 */
async function renderPromoSection(db: DB) {
  type Counts = { play: number; complete: number; click: number };
  type Row = { id: string; name: string; today: Counts; week: Counts; total: Counts };
  let list: Row[];
  try {
    list = await promoSummary(db) as Row[];
  } catch (err) {
    console.error("promo summary failed", err instanceof Error ? err.message : "err");
    return `<section id="promo-stats"><h2>홍보 영상</h2><p class="hint">현황을 읽지 못했어요. 잠시 뒤 새로고침해 주세요.</p></section>`;
  }
  const cell = (c: Counts) => `${c.play} / <b>${c.complete}</b> / ${c.click}`;
  const rows = list.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${cell(r.today)}</td><td>${cell(r.week)}</td><td>${cell(r.total)}</td></tr>`).join("");
  return `<section id="promo-stats"><h2>홍보 영상</h2>
  <p class="hint">게임 안에서 튼 다른 게임 홍보 영상 횟수예요. 칸마다 재생 시작, 끝까지 본 수, 게임 보러 가기를 누른 수 순서예요. 한국 날짜 기준이고 30일까지 남아요.</p>
  <div class="table-wrap" tabindex="0" role="region" aria-label="홍보 영상 횟수"><table class="reject-table"><thead><tr><th scope="col">영상</th><th scope="col">오늘</th><th scope="col">7일</th><th scope="col">30일</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
const inviteIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function inviteMessage(origin: string, code: string) {
  return `길모퉁이 PC방 베타 테스트에 초대합니다!\n입장 주소: ${origin}/invite\n초대코드: ${code}`;
}
function statusBadge(status: string) {
  const cls = status === "사용 가능" ? " is-live" : status === "회수됨" ? " is-off" : "";
  return `<span class="badge${cls}">${status}</span>`;
}

function fbEsc(raw: unknown) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const feedbackKstFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function feedbackNoticeText(code: string) {
  if (code === "status_updated") return "건의 상태를 변경했어요.";
  if (code === "both_sent") return "ntfy와 텔레그램 테스트 도착 알림을 모두 보냈어요.";
  if (code === "ntfy_sent") return "ntfy 테스트 도착 알림을 보냈어요.";
  if (code === "tg_only_sent") return "ntfy 전송은 실패했지만 텔레그램 테스트 도착 알림은 정상 전송됐어요.";
  if (code === "ntfy_quota") return "ntfy.sh 공용 서버 일일 한도(42908)로 전송이 막혔어요. 아래 '최근 알림 진단' 안내를 확인해 주세요.";
  if (code === "ntfy_failed") return "알림 테스트 전송에 실패했어요. 아래 '최근 알림 진단'에서 응답 코드를 확인해 주세요.";
  if (code === "ntfy_rotated") return "새 ntfy 토픽을 발급했어요. 앱/웹에 새 토픽 이름을 다시 구독해 주세요.";
  if (code === "ntfy_saved") return "알림 전송 설정을 저장했어요.";
  if (code === "invalid_ntfy_url") return "ntfy 서버 주소는 공개 https:// 주소만 저장할 수 있어요.";
  if (code === "invalid_ntfy_token") return "ntfy 토큰 형식을 확인해 주세요. (공백 없는 4~256자)";
  if (code === "invalid_telegram") return "텔레그램 봇 토큰과 숫자 채팅 ID를 모두 바르게 입력해 주세요.";
  if (code === "error") return "건의함 요청을 처리하지 못했어요.";
  return "";
}

type FeedbackNotifySummary = {
  at?: number;
  isTest?: boolean;
  ntfy?: { sent?: boolean; status?: number; code?: number; error?: string };
  telegram?: { configured?: boolean; sent?: boolean; status?: number; error?: string };
} | null;

function renderFeedbackSection(
  feedbackData: Awaited<ReturnType<typeof listFeedbackForAdmin>>,
  ntfyCfg: Awaited<ReturnType<typeof resolveNtfyConfig>>,
  lastNotify: FeedbackNotifySummary,
  noticeCode: string,
  openNtfy: boolean,
) {
  const filters = [
    { id: "all", label: "전체", count: feedbackData.counts.all },
    ...FEEDBACK_STATUSES.map((s) => ({
      id: s.id,
      label: s.label,
      count: feedbackData.counts[s.id as keyof typeof feedbackData.counts] ?? 0,
    })),
  ];
  const filterHtml = filters
    .map(
      (f) =>
        `<a class="fb-filter${feedbackData.statusFilter === f.id ? " is-on" : ""}" href="/admin?fbStatus=${fbEsc(f.id)}#feedback-list">${fbEsc(f.label)} (${Number(f.count || 0)})</a>`,
    )
    .join("");
  const notice = feedbackNoticeText(noticeCode);
  const noticeHtml = notice ? `<p class="fb-notice" role="status">${fbEsc(notice)}</p>` : "";

  const rowsHtml = feedbackData.items.length
    ? `<div class="fb-list">${feedbackData.items
        .map((item: {
          id?: string;
          invite_id?: string;
          member_id?: string;
          category?: string;
          content?: string;
          status?: string;
          shop_name?: string;
          shop_level?: number;
          shop_rank?: string;
          build_version?: string;
          device_info?: string;
          created_at?: number;
        }) => {
          const cat = item.category === "bug" || item.category === "suggestion" ? item.category : "other";
          const st = FEEDBACK_STATUSES.some((s) => s.id === item.status) ? item.status : "received";
          const shopText = item.shop_name
            ? `${item.shop_name} · Lv.${Number(item.shop_level || 1)}${item.shop_rank ? ` (${item.shop_rank})` : ""}`
            : "클라우드 저장 없음";
          const timeText = `${feedbackKstFmt.format(Number(item.created_at || Date.now()))} KST`;
          const options = FEEDBACK_STATUSES.map(
            (s) => `<option value="${fbEsc(s.id)}"${s.id === st ? " selected" : ""}>${fbEsc(s.label)}</option>`,
          ).join("");
          return `<article class="fb-card" id="fb-${fbEsc(item.id)}">
            <div class="fb-head">
              <div class="fb-badges">
                <span class="fb-cat fb-cat-${cat}">${fbEsc(feedbackCategoryLabel(cat))}</span>
                <span class="fb-status fb-status-${st}">${fbEsc(feedbackStatusLabel(st))}</span>
                <span class="muted">${fbEsc(timeText)}</span>
              </div>
              <form method="post" action="/auth/feedback-status" class="fb-status-form">
                <input type="hidden" name="id" value="${fbEsc(item.id)}">
                <input type="hidden" name="fbStatus" value="${fbEsc(feedbackData.statusFilter)}">
                <select name="status" aria-label="건의 처리 상태">${options}</select>
                <button type="submit" class="quiet">저장</button>
              </form>
            </div>
            <p class="fb-content">${fbEsc(item.content)}</p>
            <div class="fb-meta">
              <span>가게: ${fbEsc(shopText)}</span>
              <span>빌드: ${fbEsc(item.build_version || "정보 없음")}</span>
              <span>기기: ${fbEsc(item.device_info || "정보 없음")}</span>
              <span>초대ID: ${fbEsc(item.invite_id)}${item.member_id ? ` · ${fbEsc(String(item.member_id).slice(0, 8))}` : ""}</span>
            </div>
          </article>`;
        })
        .join("")}</div>`
    : `<p class="fb-empty">아직 접수된 건의가 없어요.</p>`;

  const envNotice =
    ntfyCfg.source === "env"
      ? `<p class="muted">환경 변수 NEON_NTFY_TOPIC으로 고정된 토픽을 사용 중입니다.</p>`
      : "";

  let diagHtml = "";
  if (lastNotify && lastNotify.at) {
    const atText = `${feedbackKstFmt.format(Number(lastNotify.at))} KST`;
    const kindText = lastNotify.isTest ? "테스트 발송" : "건의 도착 발송";
    const nInfo = lastNotify.ntfy || {};
    const nStatus = nInfo.sent
      ? `성공 (HTTP ${Number(nInfo.status || 200)})`
      : `실패 (HTTP ${Number(nInfo.status || 0)}${nInfo.code ? ` · code ${Number(nInfo.code)}` : ""}${nInfo.error ? ` · ${nInfo.error}` : ""})`;
    const tInfo = lastNotify.telegram || {};
    const tLine = tInfo.configured
      ? `<br><strong>텔레그램 보조 알림</strong>: ${tInfo.sent ? `성공 (HTTP ${Number(tInfo.status || 200)})` : `실패 (HTTP ${Number(tInfo.status || 0)}${tInfo.error ? ` · ${tInfo.error}` : ""})`}`
      : "";
    const isQuota429 = !nInfo.sent && (Number(nInfo.status) === 429 || Number(nInfo.code) === 42908);
    const quotaWarn = isQuota429
      ? `<p class="fb-ntfy-warn"><strong>왜 안 왔나요?</strong> <code>ntfy.sh</code> 무료 공용 서버는 IP당 하루 250건으로 제한되어, Cloudflare Workers 공유 발신 IP의 일일 한도(<code>42908</code>)가 먼저 소진되면 알림이 거절됩니다.<br>해결: ① 아래에 유료 ntfy 토큰 또는 개인 ntfy 서버(<code>https://...</code>)를 입력하거나, ② 무료 <strong>텔레그램 도착 알림</strong>(봇 토큰 + 채팅 ID)을 연결해 주세요. (어느 방식이든 알림에는 가게 이름·분류와 건의 본문 전체가 실리고, 초대 ID·기기 정보·이메일은 보내지 않습니다.)</p>`
      : "";
    diagHtml = `<div class="fb-ntfy-diag"><strong>최근 알림 진단</strong> (${fbEsc(kindText)} · ${fbEsc(atText)})<br><strong>ntfy</strong>: ${fbEsc(nStatus)}${tLine}</div>${quotaWarn}`;
  }

  return `<section id="feedback-list">
    <h2>건의함 (${Number(feedbackData.counts.all || 0)})</h2>
    <p class="muted">초대코드로 입장한 사장님들이 보낸 버그·건의 목록입니다. 서버가 가게·빌드·기기 정보를 자동으로 기록합니다.</p>
    ${noticeHtml}
    <div class="fb-filters">${filterHtml}</div>
    ${rowsHtml}
    <details class="fb-ntfy"${openNtfy ? " open" : ""}>
      <summary>ntfy 도착 알림 설정</summary>
      <div class="fb-ntfy-body">
        <p class="muted">외부 알림에는 <strong>가게 이름·분류와 건의 본문 전체</strong>(최대 1000자)가 실립니다(초대 ID·기기 정보 제외). 알림을 누르면 이 화면의 해당 건의로 이동합니다. 토픽 이름을 아는 사람은 알림을 볼 수 있으니 토픽을 공유하지 마세요.</p>
        <div class="code-reveal">
          <span class="fb-copy-label">1) 휴대폰 ntfy 앱 '+' 구독용 토픽 이름</span>
          <div class="row">
            <input id="ntfy-topic-name" type="text" readonly value="${fbEsc(ntfyCfg.topic)}" aria-label="ntfy 토픽 이름">
            <button type="button" class="quiet" data-copy="ntfy-topic-name">토픽 이름 복사</button>
          </div>
          <p class="copy-status muted" role="status"></p>
          <p class="muted">ntfy 앱에서 <code>+</code>를 눌러 구독할 때는 전체 주소가 아니라 위 <strong>토픽 이름</strong>만 붙여 넣으세요.</p>
        </div>
        <div class="code-reveal">
          <span class="fb-copy-label">2) 전체 구독 주소 (웹·셀프호스팅용)</span>
          <div class="row">
            <input id="ntfy-subscribe-url" type="text" readonly value="${fbEsc(ntfyCfg.subscribeUrl)}" aria-label="ntfy 구독 주소">
            <button type="button" class="quiet" data-copy="ntfy-subscribe-url">구독 주소 복사</button>
            <a class="button quiet" href="${fbEsc(ntfyCfg.subscribeUrl)}" target="_blank" rel="noopener noreferrer">웹에서 열기</a>
          </div>
          <p class="copy-status muted" role="status"></p>
        </div>
        ${diagHtml}
        ${envNotice}
        <div class="fb-ntfy-actions">
          <form method="post" action="/auth/feedback-ntfy-test">
            <input type="hidden" name="fbStatus" value="${fbEsc(feedbackData.statusFilter)}">
            <button type="submit" class="quiet">테스트 알림 보내기</button>
          </form>
          <form method="post" action="/auth/feedback-ntfy-rotate">
            <input type="hidden" name="fbStatus" value="${fbEsc(feedbackData.statusFilter)}">
            <button type="submit" class="quiet">토픽 재발급</button>
          </form>
        </div>
        <form method="post" action="/auth/feedback-ntfy-config" class="fb-ntfy-config">
          <input type="hidden" name="fbStatus" value="${fbEsc(feedbackData.statusFilter)}">
          <h3>전송 서버·토큰 및 텔레그램 보조 알림 설정 (선택)</h3>
          <div class="fb-ntfy-grid">
            <label class="fb-field">
              <span>개인/유료 ntfy 서버 주소 (비우면 ntfy.sh)</span>
              <input type="url" name="ntfyBaseUrl" maxlength="256" value="${fbEsc(ntfyCfg.baseUrlSource === "db" ? ntfyCfg.baseUrl : "")}" placeholder="https://ntfy.sh (기본값)">
            </label>
            <label class="fb-field">
              <span>ntfy 액세스 토큰 ${ntfyCfg.hasNtfyToken ? "(저장됨)" : "(미설정)"}</span>
              <input type="password" name="ntfyToken" maxlength="256" autocomplete="new-password" placeholder="${ntfyCfg.hasNtfyToken ? "새 토큰 입력 시 교체 (현재 저장됨)" : "tk_... (선택)"}">
            </label>
            <label class="fb-field">
              <span>텔레그램 봇 토큰 ${ntfyCfg.hasTelegram ? "(연결됨)" : "(선택 · 무료)"}</span>
              <input type="password" name="tgBotToken" maxlength="128" autocomplete="new-password" placeholder="${ntfyCfg.hasTelegram ? "새 토큰 입력 시 교체 (현재 연결됨)" : "123456:ABC... (도착 알림 전용)"}">
            </label>
            <label class="fb-field">
              <span>텔레그램 채팅 ID ${ntfyCfg.hasTelegram ? "(저장됨)" : "(선택)"}</span>
              <input type="text" name="tgChatId" maxlength="32" placeholder="${ntfyCfg.hasTelegram ? "새 ID 입력 시 교체 (현재 연결됨)" : "-100... 또는 숫자 채팅 ID"}">
            </label>
          </div>
          <div class="fb-ntfy-actions">
            ${ntfyCfg.hasNtfyToken ? `<label class="fb-check"><input type="checkbox" name="clearNtfyToken" value="1"> 저장된 ntfy 토큰 삭제</label>` : ""}
            ${ntfyCfg.hasTelegram ? `<label class="fb-check"><input type="checkbox" name="clearTelegram" value="1"> 텔레그램 연결 해제</label>` : ""}
            <button type="submit" class="quiet">알림 설정 저장</button>
          </div>
        </form>
      </div>
    </details>
  </section>`;
}

/** 관리자 화면 「서버 점검」: 예약(지금·N분 뒤) / 끝내기 */
async function renderMaintenanceSection(db: DB) {
  const now = Date.now();
  const m = await readMaintenance(db, now);
  const phase = maintenancePhase(m, now);
  const state = phase === "on" ? `<p><strong>점검 중</strong> · ${esc(formatKst(m!.startAt))} 시작${m!.endAt ? ` · 예상 종료 ${esc(formatKst(m!.endAt))}` : ""}</p>`
    : phase === "notice" ? `<p><strong>점검 예고 중</strong> · ${esc(formatKst(m!.startAt))}에 시작 (게임 안에 안내 띠가 떠 있어요)${m!.endAt ? ` · 예상 종료 ${esc(formatKst(m!.endAt))}` : ""}</p>`
    : `<p class="hint">지금은 정상 운영 중이에요.</p>`;
  const endForm = phase === "off" ? "" : `<form method="post" action="/auth/maintenance"><input type="hidden" name="action" value="end">
      <button type="submit">점검 끝내기 (바로 정상 입장)</button></form>`;
  return `<section id="maintenance"><h2>서버 점검</h2>
  ${state}
  <p class="hint">점검이 시작되면 관리자 말고는 첫 화면에 점검 안내가 뜨고 저장이 멈춰요. 예고 시간 동안 접속 중인 사장님에게 「곧 점검」 띠가 뜨고 게임이 저장을 한 번 더 해 둬요.</p>
  <form method="post" action="/auth/maintenance"><input type="hidden" name="action" value="start">
    <div class="admin-fields" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">
      <label>시작<select name="startIn">
        <option value="10">10분 뒤 (예고)</option><option value="5">5분 뒤 (예고)</option><option value="30">30분 뒤 (예고)</option><option value="0">지금 바로</option>
      </select></label>
      <label>예상 종료 (한국 시간)<input type="datetime-local" name="endAt" value="${esc(kstLocalValue(now + 70 * 60_000))}"></label>
    </div>
    <label>안내 문구<input name="message" maxlength="200" value="${esc(m?.message || MAINT_DEFAULT_MESSAGE)}"></label>
    <p style="margin-top:10px"><button type="submit">${phase === "off" ? "점검 예약" : "점검 시간 다시 정하기"}</button></p>
  </form>
  ${endForm}
  </section>`;
}

/**
 * 관리자 화면은 탭으로 나눠 한 번에 한 묶음만 보여 준다 (12-14 사용자 「아래로만 줄줄 길어져서 관리가 힘듦」).
 * 주소에 tab 이 없으면 작업 뒤 돌아온 주소의 값(검색어·메시지)으로 어느 탭인지 고른다.
 */
const ADMIN_TABS = [
  { id: "feedback", label: "건의함" },
  { id: "save", label: "게임 저장" },
  { id: "server", label: "서버" },
  { id: "invite", label: "초대와 공개" },
] as const;
type AdminTab = (typeof ADMIN_TABS)[number]["id"];
function adminTabOf(url: URL): AdminTab {
  const q = url.searchParams;
  const asked = q.get("tab");
  if (ADMIN_TABS.some((t) => t.id === asked)) return asked as AdminTab;
  if (["moveFrom", "moveTo", "moveMsg", "restoreQ", "restoreMsg", "restoreMember"].some((k) => q.has(k))) return "save";
  if (["page", "code", "batch"].some((k) => q.has(k))) return "invite";
  return "feedback";
}

async function adminPanel(db: DB, url: URL, env: GateEnv = {}) {
  const secret = env.NEON_INVITE_VAULT_KEY;
  const fbStatusParam = url.searchParams.get("fbStatus") || "all";
  const fbMsgParam = url.searchParams.get("fbMsg") || "";
  const fbOpenNtfy = url.searchParams.get("openNtfy") === "1";
  const tab = adminTabOf(url);
  const [feedbackData, ntfyCfg, lastNotify] = await Promise.all([
    listFeedbackForAdmin(db, { status: fbStatusParam, limit: 60 }),
    resolveNtfyConfig(db, env),
    readLastNotifyResult(db),
  ]);
  const canIssue = vaultConfigured(secret);
  const mode = await accessMode(db);
  const requestedPage = Number(url.searchParams.get("page") || 1);
  const pageNumber = Number.isSafeInteger(requestedPage) ? Math.min(100000, Math.max(1, requestedPage)) : 1;
  const pageSize = 25;
  const selected = url.searchParams.get("code") || "";
  const batch = Number(url.searchParams.get("batch") || 0);
  const now = Date.now();
  const { results } = await db.prepare(`SELECT c.id, c.label, c.created_at, c.expires_at, c.max_uses, c.uses, c.revoked_at,
    v.invite_id IS NOT NULL AS recoverable FROM invite_codes c
    LEFT JOIN invite_code_vault v ON v.invite_id = c.id
    ORDER BY c.created_at DESC, c.label, c.id LIMIT ? OFFSET ?`)
    .bind(pageSize + 1, (pageNumber - 1) * pageSize).all<InviteRow>();
  const stats = await db.prepare(`SELECT
      (SELECT COUNT(*) FROM invite_codes) AS total,
      (SELECT COUNT(*) FROM invite_codes WHERE revoked_at IS NULL AND expires_at > ? AND uses < max_uses) AS live,
      (SELECT COUNT(*) FROM invite_sessions s JOIN invite_codes c ON c.id = s.invite_id
        WHERE s.role = 'user' AND c.revoked_at IS NULL) AS members,
      (SELECT COUNT(*) FROM invite_codes WHERE revoked_at IS NOT NULL OR expires_at <= ?) AS closed`)
    .bind(now, now).first<{ total: number; live: number; members: number; closed: number }>();

  let reveal = "";
  if (inviteIdPattern.test(selected)) {
    const item = await db.prepare(`SELECT c.label, c.expires_at, c.max_uses, c.uses, c.revoked_at, v.sealed
      FROM invite_codes c LEFT JOIN invite_code_vault v ON v.invite_id = c.id WHERE c.id = ?`)
      .bind(selected).first<InviteRow & { sealed: string | null }>();
    if (!item) reveal = '<p class="error" role="status">선택한 초대코드를 찾을 수 없어요.</p>';
    else if (!item.sealed) reveal = '<p class="hint" role="status">이전 발급분은 원문을 보관하지 않아 다시 볼 수 없어요.</p>';
    else if (!canIssue) reveal = '<p class="error" role="status">코드 보관 설정을 확인해 주세요.</p>';
    else {
      try {
        const code = await readInvite(item.sealed, selected, secret);
        reveal = `<div class="code-reveal">
          <label for="issued-code">${esc(item.label || "초대코드")} · ${inviteStatus(item, now)}</label>
          <div class="row"><input id="issued-code" value="${esc(code)}" readonly spellcheck="false">
          <button type="button" data-copy="issued-code">코드 복사</button>
          <button type="button" class="quiet" data-copy="issued-message">초대 문구 복사</button></div>
          <textarea id="issued-message" rows="3" readonly hidden>${esc(inviteMessage(url.origin, code))}</textarea>
          <p class="hint copy-status" role="status"></p>
        </div>`;
      } catch {
        reveal = '<p class="error" role="status">보관된 코드를 열 수 없어요. 암호화 설정을 확인해 주세요.</p>';
      }
    }
  } else if (Number.isSafeInteger(batch) && batch > 0) {
    const { results: items } = await db.prepare(`SELECT c.id, c.label, v.sealed FROM invite_codes c
      JOIN invite_code_vault v ON v.invite_id = c.id WHERE c.created_at = ? ORDER BY c.label LIMIT 50`)
      .bind(batch).all<{ id: string; label: string; sealed: string }>();
    if (!items.length || !canIssue) reveal = '<p class="error" role="status">이 묶음의 코드를 열 수 없어요.</p>';
    else {
      try {
        const lines: string[] = [];
        for (const it of items) lines.push(`${it.label} · ${await readInvite(it.sealed, it.id, secret)}`);
        reveal = `<div class="code-reveal">
          <label for="issued-batch">방금 발급한 ${items.length}장 · 한 줄에 한 사람씩 보내 주세요</label>
          <textarea id="issued-batch" rows="${Math.min(12, items.length + 1)}" readonly spellcheck="false">${esc(lines.join("\n"))}</textarea>
          <div class="row" style="margin-top:8px"><button type="button" data-copy="issued-batch">전체 복사</button>
          <span class="hint">입장 주소: ${esc(url.origin)}/invite</span></div>
          <p class="hint copy-status" role="status"></p>
        </div>`;
      } catch {
        reveal = '<p class="error" role="status">보관된 코드를 열 수 없어요. 암호화 설정을 확인해 주세요.</p>';
      }
    }
  }

  const rows = results.slice(0, pageSize).map((item) => {
    const status = inviteStatus(item, now);
    const view = item.recoverable
      ? `<a href="/admin?page=${pageNumber}&amp;code=${encodeURIComponent(item.id)}#invite-code">코드 보기</a>`
      : '<span class="muted">이전 발급분 · 원문 없음</span>';
    const revoke = item.revoked_at !== null ? "" : `<details class="danger"><summary>회수</summary>
      <p>이 코드로 이미 입장한 기기도 더는 들어올 수 없어요.</p>
      <form method="post" action="/auth/invite-revoke"><input type="hidden" name="id" value="${esc(item.id)}">
      <button type="submit">코드 회수 확인</button></form></details>`;
    const del = `<details class="danger"><summary>삭제</summary>
      <p>목록에서 영구 삭제돼요. 이 코드로 입장한 기기도 로그아웃돼요.</p>
      <form method="post" action="/auth/invite-delete"><input type="hidden" name="id" value="${esc(item.id)}">
      <button type="submit">영구 삭제 확인</button></form></details>`;
    return `<tr><td><strong>${esc(item.label || "초대권")}</strong><br><small class="muted">${seoulDate.format(item.created_at)} 발급</small></td>
      <td>${statusBadge(status)}</td><td>${item.uses} / ${item.max_uses}회<br><small class="muted">${Math.max(0, item.max_uses - item.uses)}회 남음</small></td>
      <td>${seoulDate.format(item.expires_at)}</td><td><div class="actions">${view}${revoke}${del}</div></td></tr>`;
  }).join("");
  return pageWithForm(env.NEON_ADMIN_PASSWORD || "", "초대코드 관리", `
  <header class="admin-header"><div><p class="eyebrow">길모퉁이 PC방 · 관리자</p><h1>초대코드 관리</h1></div>
  <div class="row"><span class="pill${mode === "invite" ? " is-on" : ""}">${mode === "public" ? "정식 공개 중" : "베타 초대제"}</span>
  <a class="button quiet" href="/">PC방으로</a>
  <form method="post" action="/auth/admin-logout"><button class="quiet">로그아웃</button></form></div></header>
  <nav class="admin-tabs" aria-label="관리 메뉴">${ADMIN_TABS.map((t) => `<a href="/admin?tab=${t.id}"${t.id === tab ? ' class="is-on" aria-current="page"' : ""}>${t.label}${t.id === "feedback" ? ` (${Number(feedbackData.counts.received || 0)})` : ""}</a>`).join("")}</nav>
  ${tab === "invite" ? `<div class="stats" aria-label="요약">
    <div class="stat"><b>${stats?.live ?? 0}</b><span>지금 쓸 수 있는 코드</span></div>
    <div class="stat"><b>${stats?.members ?? 0}</b><span>입장한 기기</span></div>
    <div class="stat"><b>${stats?.closed ?? 0}</b><span>회수·만료된 코드</span></div>
  </div>
  ${reveal ? `<section id="invite-code"><h2>발급한 코드</h2>${reveal}</section>` : ""}
  <section id="invite-new"><h2>새 코드 발급</h2>
  ${canIssue ? `<form method="post" action="/auth/invite-create"><div class="admin-fields">
    <div><label for="label">메모</label><input id="label" name="label" maxlength="40" placeholder="예: 베타 1차, 친구 지민"></div>
    <div><label for="sheets">발급 장수</label><input id="sheets" name="sheets" type="number" min="1" max="50" value="1" required></div>
    <div><label for="count">한 장당 입장 횟수</label><input id="count" name="count" type="number" min="1" max="100" value="1" required></div>
    <div><label for="days">유효 기간(일)</label><input id="days" name="days" type="number" min="1" max="365" value="14" required></div>
    </div><p class="hint" style="margin-top:8px">한 사람에 한 장씩, 입장 1회로 발급하는 걸 권해요. 코드가 새면 그 장만 회수하면 돼요.</p>
    <button type="submit">초대코드 발급</button></form>`
    : '<p class="error" role="status">코드 보관 설정이 준비되면 새 코드를 발급할 수 있어요.</p>'}
  </section>
  <section id="invite-list"><h2>발급 목록</h2>
  <div class="table-wrap" tabindex="0" role="region" aria-label="초대코드 발급 목록">
    <table><thead><tr><th scope="col">메모</th><th scope="col">상태</th><th scope="col">입장</th><th scope="col">만료일</th><th scope="col">관리</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5">아직 발급한 코드가 없어요.</td></tr>'}</tbody></table></div>
  ${pageNumber > 1 || results.length > pageSize ? `<nav class="row" aria-label="목록 페이지" style="margin-top:10px">
    ${pageNumber > 1 ? `<a href="/admin?page=${pageNumber - 1}#invite-list">이전</a>` : ""}
    <span class="muted">${pageNumber}페이지</span>
    ${results.length > pageSize ? `<a href="/admin?page=${pageNumber + 1}#invite-list">다음</a>` : ""}
  </nav>` : ""}
  ${(stats?.total ?? 0) > 0 ? `<details class="danger bulk-clean"><summary>발급 목록 일괄 삭제</summary>
    <p>지운 코드는 복구할 수 없고, 해당 코드로 입장한 기기도 로그아웃돼요. 관리자 로그인은 유지돼요.</p>
    <div class="bulk-grid">
      ${(stats?.closed ?? 0) > 0 ? `<form method="post" action="/auth/invite-purge">
        <input type="hidden" name="scope" value="closed">
        <label class="check-row"><input type="checkbox" name="confirm" value="yes" required> 회수·만료된 ${stats?.closed ?? 0}건만 영구 삭제할게요</label>
        <button type="submit">회수·만료 코드 일괄 삭제</button>
      </form>` : ""}
      <form method="post" action="/auth/invite-purge">
        <input type="hidden" name="scope" value="all">
        <label class="check-row"><input type="checkbox" name="confirm" value="yes" required> 발급된 ${stats?.total ?? 0}건 전체를 영구 삭제할게요</label>
        <button type="submit">발급 목록 전체 삭제</button>
      </form>
    </div></details>` : ""}</section>
  <section id="access-settings"><h2>사이트 공개 설정</h2>
  ${mode === "invite"
    ? `<p class="hint">정식 공개로 바꾸면 누구나 초대코드 없이 들어올 수 있어요.</p>
       <form method="post" action="/auth/access-mode"><input type="hidden" name="mode" value="public">
       <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="confirm" value="yes" required style="width:auto"> 모든 방문자에게 입장을 허용하는 것을 확인했어요</label>
       <button type="submit" class="quiet">정식 공개로 전환</button></form>`
    : `<p class="hint">초대제로 돌아가면 초대 인증을 받은 기기만 들어올 수 있어요.</p>
       <form method="post" action="/auth/access-mode"><input type="hidden" name="mode" value="invite">
       <button type="submit" class="quiet">베타 초대제로 전환</button></form>`}
  </section>` : ""}
  ${tab === "feedback" ? renderFeedbackSection(feedbackData, ntfyCfg, lastNotify, fbMsgParam, fbOpenNtfy) : ""}
  ${tab === "save" ? `${await renderSaveRejectSection(db)}
  ${await renderSaveRestoreSection(db, url)}
  ${await renderSaveMoveSection(db, url)}
  ${await renderAdminActionsSection(db)}` : ""}
  ${tab === "server" ? `${await renderMaintenanceSection(db)}
  ${await renderPromoSection(db)}
  ${await renderDormantSection(db)}` : ""}`, 200, (title, body, status) => page(title, body, status, true));
}

const CONSENT_LIMIT = 20; // 같은 주소에서 15분에 동의 기록 20번까지 (한 집·학교 와이파이를 넉넉히, 표 채우기 공격은 막는다)
/**
 * GET  → { agreed, version }: 이 기기의 입장 세션(초대코드 때 동의)이 지금 판에 동의했는지. 기기 쪽 기록은 게임이 따로 본다.
 * POST → 동의 시각을 한 줄 남긴다 (초대 ID·세션 ID가 있으면 연결, 개인정보 추가 수집 없음).
 */
async function consentApi(db: DB, request: Request) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers });
  const session = await currentSession(db, request);
  if (request.method === "GET" || request.method === "HEAD") {
    let agreed = session?.role === "admin";
    if (!agreed && session) {
      const row = await db.prepare(`SELECT 1 AS hit FROM legal_consents
        WHERE terms_version = ? AND privacy_version = ? AND (session_id = ? OR (invite_id IS NOT NULL AND invite_id = ?)) LIMIT 1`)
        .bind(LEGAL_VERSION, LEGAL_VERSION, session.id, session.invite_id).first();
      agreed = Boolean(row);
    }
    return reply({ agreed, version: LEGAL_VERSION });
  }
  if (request.method !== "POST") return reply({ error: "method" }, 405);
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return reply({ error: "origin" }, 403);
  let body: { agree?: unknown; version?: unknown } = {};
  try { body = await request.json(); } catch { return reply({ error: "request" }, 400); }
  if (body.agree !== true || body.version !== LEGAL_VERSION) return reply({ error: "version", version: LEGAL_VERSION }, 400);
  if (await takeAttempt(db, request, "legal-consent", CONSENT_LIMIT)) return reply({ error: "rate_limit" }, 429);
  await db.prepare(`INSERT INTO legal_consents (id, invite_id, session_id, terms_version, privacy_version, agreed_at)
    VALUES (?, ?, ?, ?, ?, ?)`).bind(crypto.randomUUID(), session?.invite_id ?? null, session?.id ?? null, LEGAL_VERSION, LEGAL_VERSION, Date.now()).run();
  return reply({ ok: true, version: LEGAL_VERSION });
}

async function rateLimit(db: DB, request: Request, success: boolean, scope = "admin-login", limit = 5) {
  const ip = clientIpKey(request);
  const key = await digest(scope + ":" + ip);
  if (success) {
    await db.prepare("DELETE FROM invite_login_attempts WHERE id = ?").bind(key).run();
    return false;
  }
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM invite_login_attempts WHERE reset_at < ?").bind(now),
    db.prepare(`INSERT INTO invite_login_attempts(id, count, reset_at) VALUES (?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET count = CASE WHEN reset_at < ? THEN 1 ELSE count + 1 END,
      reset_at = CASE WHEN reset_at < ? THEN ? ELSE reset_at END`)
      .bind(key, now + 15 * 60_000, now, now, now + 15 * 60_000),
  ]);
  const record = await db.prepare("SELECT count FROM invite_login_attempts WHERE id = ?").bind(key).first<{ count: number }>();
  return (record?.count ?? 0) >= limit;
}
/**
 * 시도를 먼저 세고(한 문장에서 올리고 돌려받는다) 한도를 넘었으면 true. 「확인 후 기록」이면 동시에 보낸 요청이 모두 검사를 통과한다 (12-11 검수).
 * 맞는 입력이었으면 부른 쪽이 되돌린다 (초대 코드: refundAttempt, 관리자 로그인: rateLimit(success))
 */
async function takeAttempt(db: DB, request: Request, scope = "admin-login", limit = 5) {
  const key = await digest(scope + ":" + clientIpKey(request));
  const now = Date.now();
  const until = now + 15 * 60_000;
  const [, row] = await Promise.all([
    db.prepare("DELETE FROM invite_login_attempts WHERE reset_at < ?").bind(now).run(),
    db.prepare(`INSERT INTO invite_login_attempts(id, count, reset_at) VALUES (?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET count = CASE WHEN reset_at < ? THEN 1 ELSE count + 1 END,
      reset_at = CASE WHEN reset_at < ? THEN ? ELSE reset_at END
      RETURNING count`).bind(key, until, now, now, until).first<{ count: number }>(),
  ]);
  return (row?.count ?? 0) > limit;
}
async function refundAttempt(db: DB, request: Request, scope: string) {
  const key = await digest(scope + ":" + clientIpKey(request));
  await db.prepare("UPDATE invite_login_attempts SET count = count - 1 WHERE id = ? AND count > 0").bind(key).run();
}
async function blockedLogin(db: DB, request: Request, scope = "admin-login", limit = 5) {
  const ip = clientIpKey(request);
  const key = await digest(scope + ":" + ip);
  const record = await db.prepare("SELECT count, reset_at FROM invite_login_attempts WHERE id = ?")
    .bind(key).first<{ count: number; reset_at: number }>();
  return Boolean(record && record.count >= limit && record.reset_at > Date.now());
}
// 초대코드 입력은 IP당 15분에 10번까지 틀릴 수 있다 (무작위 대입 방지)
const REDEEM_SCOPE = "invite-redeem";
const REDEEM_LIMIT = 10;
export async function feedbackInviteSession(db: DB | undefined, request: Request) {
  if (!db) return null;
  const session = await currentSession(db, request);
  if (!session || (session.role !== "user" && session.role !== "admin")) return null;
  let inviteId = (session as { invite_id?: string | null }).invite_id || null;
  if (!inviteId && session.role === "user") {
    const row = await db
      .prepare("SELECT invite_id FROM invite_sessions WHERE id = ? LIMIT 1")
      .bind(session.id)
      .first<{ invite_id: string | null }>();
    inviteId = row?.invite_id || null;
  }
  if (session.role === "user" && !inviteId) return null;
  return { sessionId: session.id, role: session.role, inviteId: inviteId || "admin" };
}
/** Clears only a regular beta user's invitation session (never an admin session). Returns an expired Set-Cookie header or null. */
/**
 * 얼리 테스터 판정용: 초대 코드(또는 운영자)로 들어온 세션이면 그 초대 id와
 * 지금 초대 전용 기간인지(open)를 돌려준다. 세션이 없으면 null.
 */
export async function earlyTesterInvite(db: DB | undefined, request: Request): Promise<{ inviteId: string; open: boolean } | null> {
  if (!db) return null;
  const session = await currentSession(db, request);
  if (!session) return null;
  const inviteId = session.role === "user" ? session.invite_id : `admin:${session.id}`;
  if (!inviteId) return null;
  return { inviteId, open: (await accessMode(db)) === "invite" };
}

export async function clearUserInviteSession(db: DB | undefined, request: Request): Promise<string | null> {
  if (!db) return null;
  const token = getCookie(request);
  if (!/^u_[a-f0-9]{64}$/.test(token)) return null;
  const hash = await digest(token);
  await db.prepare("DELETE FROM invite_sessions WHERE token_hash = ? AND role = 'user'").bind(hash).run();
  invalidateGateCache(db, hash);
  return clearCookie(request);
}

export async function gate(request: Request, env: GateEnv): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  // Only the invitation screen's decorative assets are needed before admission.
  if ((request.method === "GET" || request.method === "HEAD") &&
      (path === entryStylesheet || path === entryBackdrop || path === entryBackdropHi || path === entryLogo || path === entryFont || path === shareImage)) return null;
  // 이용약관·개인정보처리방침은 입장 전에도 읽을 수 있어야 한다 (초대코드 화면의 동의 체크에서 연결)
  if ((request.method === "GET" || request.method === "HEAD") && (path === "/terms" || path === "/privacy")) {
    const kind = path === "/terms" ? "terms" : "privacy";
    return entryDocument(LEGAL_DOCS[kind].title, legalPageBody(kind), 200, url.origin, "legal");
  }
  // 서버 점검 상태: 게임이 1분마다 묻는다 (입장 전에도 답한다 — 숨길 정보 없음)
  if (request.method === "GET" && path === "/api/status") {
    const m = await readMaintenance(env.DB);
    return new Response(JSON.stringify(maintenanceStatus(m)), {
      status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  const isAdminRoute = path === "/admin" || path === "/admin/login" || path === "/invite-admin.js" ||
    path.startsWith("/auth/admin-") || path.startsWith("/auth/invite-") || path.startsWith("/auth/feedback-");
  const isAuthRoute = path === "/invite" || path.startsWith("/auth/") || isAdminRoute;
  const db = env.DB;
  if (!db || !env.NEON_ADMIN_PASSWORD || env.NEON_ADMIN_PASSWORD.length < 16) {
    return page("설정 필요", "<h1>초대 시스템 설정이 필요합니다</h1><p>관리자 비밀번호 또는 D1 연결이 준비되지 않았습니다. 사이트 관리자에게 문의하세요.</p>", 503);
  }
  const formSecret = env.NEON_ADMIN_PASSWORD;
  if (request.method !== "GET" && request.method !== "HEAD" && request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD, POST" } });
  }
  try {
    const cacheableStatic = isCacheableStaticAsset(request.method, path);
    if (cacheableStatic && !isAuthRoute) {
      const now = Date.now();
      const token = getCookie(request);
      const wellFormed = /^[ua]_[a-f0-9]{64}$/.test(token);
      try {
        const cachedMode = getCachedAccessMode(db, now);
        const mode = cachedMode ?? await retryOnce(() => accessMode(db));
        if (mode === "public") return null;
        if (!wellFormed) return go("/invite");
        const tokenHash = await digest(token);
        if (hasCachedStaticSession(db, tokenHash, now)) return null;
        const session = await retryOnce(() => currentSession(db, request, { token, hash: tokenHash }));
        return session ? null : go("/invite");
      } catch (error) {
        // D1 이 잠깐 안 되면, 입장 쿠키를 가진 사람에게는 게임 파일(코드·그림)만 그대로 준다.
        // 첫 화면(/)과 API 는 여전히 매번 확인하므로 개인 데이터는 열리지 않는다.
        if (wellFormed) {
          console.error("Static gate D1 failure, serving file", error instanceof Error ? error.message : "D1 error");
          return null;
        }
        throw error;
      }
    }

    // 서버 점검 중: 관리자 말고는 첫 화면 = 점검 안내, API = 503. 게임 파일(js·css·그림)은 위에서 이미 통과했다(화면이 없으니 쓸 데가 없다)
    if (!isAuthRoute) {
      const maint = await readMaintenance(db);
      if (maintenancePhase(maint) === "on" && (await currentSession(db, request))?.role !== "admin") {
        const retry = { "Retry-After": "60", "Cache-Control": "no-store" };
        if (path.startsWith("/api/") || path === "/world.js") {
          return new Response(JSON.stringify({ error: "maintenance", ...maintenanceStatus(maint) }), {
            status: 503, headers: { "Content-Type": "application/json; charset=utf-8", ...retry },
          });
        }
        const res = entryDocument("서버 점검 중", maintenancePageBody(maint), 503, url.origin, "entry", '\n  <meta http-equiv="refresh" content="60">');
        res.headers.set("Retry-After", "60");
        return res;
      }
    }

    // 첫 입장 약관·처리방침 동의 (12-13 노션 「공개 입장 첫 화면에 약관 동의 단계」): 공개 입장에는 초대코드 화면이 없어
    // 게임 첫 화면(consent-gate.js)이 묻고 여기에 기록한다. 초대 모드·공개 모드 모두 같은 길
    if (path === "/api/consent") return await consentApi(db, request);

    // 게임 화면(/)·API 도 정적 파일처럼 15초 기억한 접속 모드를 쓴다 (요청마다 D1 1번 아낌, 12-09 성능 점검).
    // 초대코드·관리자 경로는 매번 새로 읽는다.
    const mode = (!isAuthRoute && getCachedAccessMode(db)) || await accessMode(db);
    // Public release does not require invitations for pages, assets, or APIs.
    // Administrator authentication and management endpoints remain protected.
    if (mode === "public" && !isAuthRoute) return null;
    const session = await currentSession(db, request);
    const admin = session?.role === "admin";
    if (path === "/invite") {
      if (mode === "public" || session) return go("/");
      const err = url.searchParams.get("error");
      return invitePage(formSecret, err === "busy" ? "입력 시도가 너무 많아요. 15분 뒤에 다시 시도해 주세요."
        : err === "agree" ? "이용약관 및 개인정보처리방침에 동의하셔야 입장할 수 있습니다."
        : err ? "초대코드를 다시 확인해 주세요. 이미 쓴 코드이거나 기간이 지났을 수 있어요." : "", 200, url.origin);
    }
    if (path === "/admin/login") return admin ? go("/admin") : adminLogin(formSecret, url.searchParams.get("error") ? "로그인에 실패했습니다." : "");
    if (path === "/admin") return admin ? adminPanel(db, url, env) : go("/admin/login");
    if (path === "/invite-admin.js") return admin ? null : new Response("Forbidden", { status: 403 });
    if (path.startsWith("/auth/")) {
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
      const parsed = await form(request, db, formSecret, formPurposeOf(path));
      if (!parsed.params) {
        if (path === "/auth/redeem") {
          return invitePage(formSecret, "입장 요청을 확인하지 못했어요. 초대코드를 다시 입력해 주세요.", 403, url.origin);
        }
        // Codes indicate which browser request validation failed without
        // printing passwords, tokens, cookies, or other sensitive values.
        const reason = parsed.error || "UNKNOWN";
        return page("요청 확인", `<h1>로그인 요청을 확인할 수 없습니다</h1>
          <p>관리자 비밀번호를 확인하기 전 요청이 거부되었습니다. 로그인 페이지를 새로 열어주세요.</p>
          <p class="hint">요청 확인 코드: ${esc(reason)}</p><p><a href="/admin/login">관리자 로그인으로 돌아가기</a></p>`, 403);
      }
      const input = parsed.params;
      if (path === "/auth/redeem") {
        if (mode === "public") return go("/");
        if (await blockedLogin(db, request, REDEEM_SCOPE, REDEEM_LIMIT)) return go("/invite?error=busy");
        // 동의 없이는 코드를 쓰지 않는다 (코드 사용 횟수·입력 시도 제한에도 셈하지 않음)
        if (input.get("agree") !== "yes") return go("/invite?error=agree");
        // 먼저 세고 검사한다. 맞는 코드면 아래에서 되돌린다
        if (await takeAttempt(db, request, REDEEM_SCOPE, REDEEM_LIMIT)) return go("/invite?error=busy");
        const code = normalizeInviteCode(input.get("code") || "");
        if (!code) return go("/invite?error=1");
        const now = Date.now();
        const hash = await digest(code);
        const updated = await db.prepare(`UPDATE invite_codes SET uses = uses + 1
          WHERE code_hash = ? AND revoked_at IS NULL AND expires_at > ? AND uses < max_uses`)
          .bind(hash, now).run();
        if (!updated.meta.changes) return go("/invite?error=1");
        await refundAttempt(db, request, REDEEM_SCOPE).catch(() => {});
        try {
          const invite = await db.prepare("SELECT id FROM invite_codes WHERE code_hash = ?").bind(hash).first<{ id: string }>();
          if (!invite) throw new Error("invite row missing");
          return go("/", await createSession(db, "user", invite.id, request, now));
        } catch (error) {
          // 세션을 못 만들었으면 방금 쓴 횟수를 돌려놓는다 (1회용 코드가 입장도 못 하고 소모되지 않게)
          await db.prepare("UPDATE invite_codes SET uses = uses - 1 WHERE code_hash = ? AND uses > 0").bind(hash).run().catch(() => {});
          throw error;
        }
      }
      if (path === "/auth/admin-login") {
        // 먼저 세고 검사한다 (맞는 비밀번호면 아래 rateLimit(success) 가 기록을 지운다)
        if (await blockedLogin(db, request) || await takeAttempt(db, request)) return adminLogin(formSecret, "로그인 시도가 너무 많습니다. 15분 뒤 다시 시도해주세요.");
        const pass = input.get("password") || "";
        const valid = equal(await digest(pass), await digest(env.NEON_ADMIN_PASSWORD));
        if (!valid) return go("/admin/login?error=1");
        await rateLimit(db, request, true);
        return go("/admin", await createSession(db, "admin", null, request));
      }
      if (path === "/auth/logout" || path === "/auth/admin-logout") {
        if (session) {
          await db.prepare("DELETE FROM invite_sessions WHERE id = ?").bind(session.id).run();
          const token = getCookie(request);
          invalidateGateCache(db, token ? await digest(token) : undefined);
        }
        return go(path === "/auth/admin-logout" ? "/admin/login" : "/invite", clearCookie(request));
      }
      if (!admin) return new Response("Forbidden", { status: 403 });
      if (path === "/auth/maintenance") {
        if (input.get("action") === "end") {
          await writeMaintenance(db, null);
          return go("/admin?tab=server#maintenance");
        }
        const next = maintenanceFromForm(input);
        if (!next) return new Response("Bad Request", { status: 400 });
        await writeMaintenance(db, next);
        return go("/admin?tab=server#maintenance");
      }
      if (path === "/auth/access-mode") {
        const next = input.get("mode");
        if (next !== "public" && next !== "invite") return new Response("Bad Request", { status: 400 });
        if (next === "public" && input.get("confirm") !== "yes") return new Response("Confirmation Required", { status: 400 });
        await db.prepare("UPDATE invite_settings SET value = ? WHERE key = 'site_access'").bind(next).run();
        invalidateGateCache(db);
        return go("/admin?tab=invite#access-settings");
      }
      if (path === "/auth/invite-create") {
        const secret = env.NEON_INVITE_VAULT_KEY;
        if (!vaultConfigured(secret)) {
          return page("발급 오류", '<h1>코드 보관 설정을 확인해 주세요</h1><p><a href="/admin?tab=invite">관리 화면으로 돌아가기</a></p>', 503);
        }
        const label = (input.get("label") || "").trim().slice(0, 40);
        const count = Number(input.get("count"));
        const days = Number(input.get("days"));
        const sheets = Number(input.get("sheets") || 1);
        if (!Number.isInteger(count) || count < 1 || count > 100 || !Number.isInteger(days) || days < 1 || days > 365
          || !Number.isInteger(sheets) || sheets < 1 || sheets > 50) {
          return page("입력 오류", '<h1>입력값을 확인해주세요</h1><p><a href="/admin?tab=invite">돌아가기</a></p>', 400);
        }
        // 여러 장을 한 번에 발급하면 같은 발급 시각을 묶음 번호로 쓴다 (스키마 변경 없이 묶음 보기)
        const now = Date.now();
        const statements: D1PreparedStatement[] = [];
        let firstId = "";
        for (let i = 0; i < sheets; i++) {
          const code = generateCode();
          const id = crypto.randomUUID();
          if (!firstId) firstId = id;
          const name = sheets > 1 ? `${label || "초대권"} #${i + 1}` : label;
          const [hash, sealed] = await Promise.all([digest(code), sealInvite(code, id, secret)]);
          statements.push(
            db.prepare(`INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses)
              VALUES (?, ?, ?, ?, ?, ?, 0)`).bind(id, hash, name, now, now + days * 86400_000, count),
            db.prepare("INSERT INTO invite_code_vault (invite_id, sealed) VALUES (?, ?)").bind(id, sealed),
          );
        }
        await db.batch(statements);
        return go(sheets > 1 ? `/admin?batch=${now}#invite-code` : "/admin?code=" + firstId + "#invite-code");
      }
      if (path === "/auth/invite-revoke") {
        const id = input.get("id") || "";
        if (!inviteIdPattern.test(id)) return new Response("Bad Request", { status: 400 });
        await db.prepare("UPDATE invite_codes SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").bind(Date.now(), id).run();
        invalidateGateCache(db);
        return go("/admin?tab=invite#invite-list");
      }
      if (path === "/auth/invite-delete") {
        const id = input.get("id") || "";
        if (!inviteIdPattern.test(id)) return new Response("Bad Request", { status: 400 });
        await db.batch([
          db.prepare("DELETE FROM invite_sessions WHERE invite_id = ?").bind(id),
          db.prepare("DELETE FROM invite_code_vault WHERE invite_id = ?").bind(id),
          db.prepare("DELETE FROM invite_codes WHERE id = ?").bind(id),
        ]);
        invalidateGateCache(db);
        return go("/admin?tab=invite#invite-list");
      }
      if (path === "/auth/invite-purge") {
        const scope = input.get("scope");
        if (scope !== "closed" && scope !== "all") return new Response("Bad Request", { status: 400 });
        if (input.get("confirm") !== "yes") return new Response("Confirmation Required", { status: 400 });
        if (scope === "closed") {
          const now = Date.now();
          await db.batch([
            db.prepare(`DELETE FROM invite_sessions WHERE invite_id IN (
              SELECT id FROM invite_codes WHERE revoked_at IS NOT NULL OR expires_at <= ?
            )`).bind(now),
            db.prepare(`DELETE FROM invite_code_vault WHERE invite_id IN (
              SELECT id FROM invite_codes WHERE revoked_at IS NOT NULL OR expires_at <= ?
            )`).bind(now),
            db.prepare("DELETE FROM invite_codes WHERE revoked_at IS NOT NULL OR expires_at <= ?").bind(now),
          ]);
        } else {
          await db.batch([
            db.prepare("DELETE FROM invite_sessions WHERE invite_id IS NOT NULL").bind(),
            db.prepare("DELETE FROM invite_code_vault").bind(),
            db.prepare("DELETE FROM invite_codes").bind(),
          ]);
        }
        invalidateGateCache(db);
        return go("/admin?tab=invite#invite-list");
      }
      if (path === "/auth/admin-save-move") {
        const back = (m: string) => go(`/admin?moveMsg=${m}#save-move`);
        if (input.get("confirm") !== "yes") return back("confirm");
        const moved = await moveTycoonSave(db, input.get("from") || "", input.get("to") || "");
        return back(moved.ok ? "moved" : moved.error || "id");
      }
      if (path === "/auth/admin-save-restore") {
        const member = String(input.get("member") || "");
        const q = String(input.get("q") || "").trim().slice(0, SAVE_MOVE.nameMax);
        const back = (m: string) => go(`/admin?restoreMsg=${m}${q ? `&restoreQ=${encodeURIComponent(q)}` : ""}${memberIdPattern.test(member) ? `&restoreMember=${member}` : ""}#save-restore`);
        if (input.get("confirm") !== "yes") return back("confirm");
        const restored = await restoreTycoonSave(db, member, input.get("snap") || "");
        return back(restored.ok ? "restored" : restored.error || "id");
      }
      if (path.startsWith("/auth/feedback-")) {
        const rawFilter = String(input.get("fbStatus") || "all");
        const fbFilter = FEEDBACK_STATUSES.some((s) => s.id === rawFilter) ? rawFilter : "all";
        const backToFeedback = (msg: string, openNtfy = false) =>
          go(
            `/admin?fbStatus=${encodeURIComponent(fbFilter)}&fbMsg=${encodeURIComponent(msg)}${openNtfy ? "&openNtfy=1" : ""}#feedback-list`,
          );
        if (path === "/auth/feedback-status") {
          const id = String(input.get("id") || "");
          const status = String(input.get("status") || "");
          const res = await updateFeedbackStatus(db, { id, status });
          return backToFeedback(res.ok ? "status_updated" : "error");
        }
        if (path === "/auth/feedback-ntfy-test") {
          const notify = await sendFeedbackArrivalNotifications(db, env, { isTest: true });
          let msg = "ntfy_failed";
          if (notify.ntfy.sent && notify.telegram.sent) msg = "both_sent";
          else if (notify.ntfy.sent) msg = "ntfy_sent";
          else if (notify.telegram.sent) msg = "tg_only_sent";
          else if (notify.ntfy.status === 429 || notify.ntfy.code === 42908) msg = "ntfy_quota";
          return backToFeedback(msg, true);
        }
        if (path === "/auth/feedback-ntfy-rotate") {
          await rotateNtfyTopic(db, env);
          return backToFeedback("ntfy_rotated", true);
        }
        if (path === "/auth/feedback-ntfy-config") {
          const res = await saveNotifySettings(db, env, {
            ntfyBaseUrl: String(input.get("ntfyBaseUrl") || ""),
            ntfyToken: String(input.get("ntfyToken") || ""),
            clearNtfyToken: input.get("clearNtfyToken") === "1",
            tgBotToken: String(input.get("tgBotToken") || ""),
            tgChatId: String(input.get("tgChatId") || ""),
            clearTelegram: input.get("clearTelegram") === "1",
          });
          return backToFeedback(res.ok ? "ntfy_saved" : ("error" in res && res.error ? res.error : "error"), true);
        }
      }
      return new Response("Not Found", { status: 404 });
    }
    if (isAuthRoute) return new Response("Not Found", { status: 404 });
    if (!session) {
      if (path.startsWith("/api/")) return Response.json({ error: "invitation_required" }, { status: 401, headers: { "Cache-Control": "no-store" } });
      return go("/invite");
    }
    return null;
  } catch (error) {
    console.error("Invitation access failure", error instanceof Error ? error.message : "D1 error");
    return page("접속 오류", "<h1>접속을 확인할 수 없습니다</h1><p>잠시 후 다시 시도해주세요.</p>", 503);
  }
}
