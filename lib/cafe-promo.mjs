// 서로 게임 홍보 영상 집계 API (12-15). 개인 식별 정보는 저장하지 않고 영상·날짜·종류별 횟수만 센다.
import { PROMOS, PROMO_EVENT_KINDS, isPromoId } from "../public/tycoon-promo.mjs";
import { clientIpKey, readTextCapped } from "./security-headers.mjs";

const KST_MS = 9 * 3600_000;
export const PROMO_KEEP_DAYS = 30;
const KINDS = new Set(PROMO_EVENT_KINDS);

export const PROMO_TABLE_SQL = `CREATE TABLE IF NOT EXISTS cafe_promo_stats (
  promo_id TEXT NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (promo_id, day, kind)
)`;

function kstDay(ms) {
  return new Date((Number(ms) || 0) + KST_MS).toISOString().slice(0, 10);
}

const ready = new WeakSet();
export async function ensurePromoTable(db) {
  if (ready.has(db)) return;
  await db.prepare(PROMO_TABLE_SQL).bind().run();
  ready.add(db);
}

// 같은 접속 주소가 같은 영상·종류를 하루에 여러 번 보내도 시간당 몇 번까지만 센다 (숫자 부풀리기 막기, 인스턴스 메모리)
const PER_KEY_PER_HOUR = 6;
const seen = new Map(); // key → { n, resetAt }
function allow(key, now) {
  const hit = seen.get(key);
  if (!hit || hit.resetAt <= now) {
    if (seen.size > 20_000) seen.clear();
    seen.set(key, { n: 1, resetAt: now + 3600_000 });
    return true;
  }
  hit.n += 1;
  return hit.n <= PER_KEY_PER_HOUR;
}

/** 한 건 기록. { ok, counted } */
export async function recordPromoEvent(db, { promoId, kind, ipKey = "" }, now = Date.now()) {
  if (!isPromoId(promoId) || !KINDS.has(kind)) return { ok: false, error: "invalid" };
  if (!allow(`${ipKey}|${promoId}|${kind}`, now)) return { ok: true, counted: false };
  await ensurePromoTable(db);
  const day = kstDay(now);
  await db.batch([
    db.prepare(`INSERT INTO cafe_promo_stats (promo_id, day, kind, count) VALUES (?, ?, ?, 1)
      ON CONFLICT(promo_id, day, kind) DO UPDATE SET count = count + 1`).bind(promoId, day, kind),
    db.prepare(`DELETE FROM cafe_promo_stats WHERE day < ?`).bind(kstDay(now - PROMO_KEEP_DAYS * 86_400_000)),
  ]);
  return { ok: true, counted: true };
}

/** POST /api/promo { promoId, kind } */
export async function promoApi(request, db, now = Date.now()) {
  if (request.method !== "POST") return { status: 405, body: { error: "method_not_allowed" } };
  if (!db) return { status: 503, body: { error: "unavailable" } };
  const raw = await readTextCapped(request, 200);
  if (raw == null) return { status: 413, body: { error: "too_large" } };
  let body;
  try { body = JSON.parse(raw || "{}"); } catch { return { status: 400, body: { error: "invalid" } }; }
  const res = await recordPromoEvent(db, { promoId: String(body?.promoId || ""), kind: String(body?.kind || ""), ipKey: clientIpKey(request) }, now);
  return res.ok ? { status: 200, body: res } : { status: 400, body: res };
}

/** 관리자 화면용: 영상마다 { id, name, today: {kind: n}, week: {...}, total: {...} } (최근 PROMO_KEEP_DAYS 일) */
export async function promoSummary(db, now = Date.now()) {
  await ensurePromoTable(db);
  const { results } = await db.prepare(`SELECT promo_id, day, kind, count FROM cafe_promo_stats`).bind().all();
  const today = kstDay(now);
  const weekFrom = kstDay(now - 6 * 86_400_000);
  const blank = () => Object.fromEntries(PROMO_EVENT_KINDS.map((k) => [k, 0]));
  const out = PROMOS.map((p) => ({ id: p.id, name: p.name, today: blank(), week: blank(), total: blank() }));
  const byId = new Map(out.map((o) => [o.id, o]));
  for (const r of results || []) {
    const o = byId.get(String(r.promo_id));
    const kind = String(r.kind);
    if (!o || !KINDS.has(kind)) continue;
    const n = Number(r.count) || 0;
    o.total[kind] += n;
    if (String(r.day) >= weekFrom) o.week[kind] += n;
    if (String(r.day) === today) o.today[kind] += n;
  }
  return out;
}
