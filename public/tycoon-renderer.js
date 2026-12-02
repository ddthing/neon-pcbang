// 길모퉁이 PC방 타이쿤 — 코지 파스텔 로우폴리 3D 아이소메트릭 디오라마 렌더러 (Three.js)
// 게임 로직(경제·매점·직원·옷장·미션·업적·존 해금)은 전혀 건드리지 않고 state 를 읽어 그리기만 한다.
// tycoon-v2.js 가 쓰는 API(render / hitTest / screenToWorld / panBy / stepZoom / zoomAt / centerOn …)는 2D 렌더러와 동일.
//
// 성능 수칙 (모바일 60fps):
// - 픽셀 비율 상한 MAX_PIXEL_RATIO(1.5)
// - 지오메트리·머티리얼은 모듈 레벨 레지스트리에서 한 번만 만들어 재사용하고, 반복 오브젝트는 전부 InstancedMesh 로 묶는다
//   (정적 디오라마·캐릭터·이펙트 모두 부품별 InstancedMesh → 드로우콜 수십 개)
// - 프레임 루프 안에서는 THREE 객체를 새로 만들지 않는다 (임시 벡터·행렬은 아래 _tmp 들을 재사용)
// - 화면 글자는 캔버스가 아니라 3D 좌표에 붙인 HTML 배지 오버레이로 그린다
// - dispose() 에서 geometry / material / InstancedMesh / renderer 를 모두 해제한다
import * as THREE from "./vendor/three/three.min.js";
import { AVATAR_WARDROBE, normalizeAvatarCode } from "./avatar-sprites.js";
import {
  WORLD_W, WORLD_H, TILE, GRID_COLS, GRID_ROWS, COUNTER_BOX, COUNTER_CHECKOUT_POINT, KIOSK_POINT,
  ZONES, FURNITURE_CATALOG, RECIPES, SEASONS, canPlaceFurniture, bossSkin, hasAutoCheckout,
  STAIRS_POINT, FUSEBOX_POINT, FLOOR2_FACILITIES, isFloor2Unlocked,
} from "./tycoon-engine.mjs";
import { facilityUpgradeCost } from "./tycoon-floors.mjs";
import { computeNoise } from "./tycoon-noise.mjs";
import { iconSVG, hasIcon } from "./pixel-icons.mjs";
import { eventEffects } from "./tycoon-events.mjs";

export const MAX_PIXEL_RATIO = 1.5;

// ── 아트 디렉션 팔레트 (순흑·형광 원색 금지) ─────────────────────────────
export const PALETTE = {
  cream: "#F7EFE5",
  woodWarm: "#E6CCB2",
  woodDeep: "#C89F7B",
  wall: "#FFF8F0",
  lavender: "#C8B6E2",
  pink: "#F4C2D7",
  mint: "#B8E0D2",
  butter: "#F7D478",
  peach: "#F6C9A8",
  sky: "#CFE6F5",
  plum: "#5E5370", // 모니터 베젤·눈동자 (검정 대신)
  ink: "#4A3A48",
  leaf: "#9ED4B1",
  leafDeep: "#7FBF98",
  cheek: "#F4A7B9",
  white: "#FFFDF8",
};
const ZONE_FLOOR = {
  starter: ["#E9F2E3", "#E1ECDA"],
  solo: ["#FBE6EE", "#F6DCE6"],
  couple: ["#E0F2EA", "#D6ECE2"],
  guild: ["#EEE6F7", "#E6DCF2"],
  island: ["#F9F1E6", "#F3E8DA"],
  vip: ["#FCF1D6", "#F7E8C4"],
};
const ZONE_ACCENT = { starter: PALETTE.mint, solo: PALETTE.pink, couple: PALETTE.mint, guild: PALETTE.lavender, island: PALETTE.lavender, vip: PALETTE.butter };
const LOCKED_FLOOR = ["#EADCCB", "#E4D4C1"];
const TIER_TINT = { 1: PALETTE.lavender, 2: PALETTE.pink, 3: PALETTE.butter };

const WALL_H = 3.2;
const BACK_WALL_Y = 48; // 월드 px: 이 위쪽은 2D 시절 뒷벽 영역

// ── 월드 px <-> 3D 씬 좌표 (1 타일 = 1 유닛, 원점 = 월드 중앙) ───────────────
export function worldToScene(x, y) {
  return { x: (x - WORLD_W / 2) / TILE, z: (y - WORLD_H / 2) / TILE };
}
export function sceneToWorld(x, z) {
  return { x: x * TILE + WORLD_W / 2, y: z * TILE + WORLD_H / 2 };
}
const SX = (x) => (x - WORLD_W / 2) / TILE;
const SZ = (y) => (y - WORLD_H / 2) / TILE;
const DIR_YAW = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };

/** 좌석 하나의 책상·모니터·의자 배치 (순수 함수, 모듈 로드 시 1회 계산) */
export function seatLayout(seat) {
  const vertical = seat.dir === "left" || seat.dir === "right";
  const w = vertical ? 20 : 32;
  const h = vertical ? 32 : 24;
  const dcx = seat.deskX + w / 2;
  const dcy = seat.deskY + h / 2;
  const dx = (seat.x - dcx) / TILE;
  const dz = (seat.y - dcy) / TILE;
  const len = Math.hypot(dx, dz) || 1;
  const dirX = dx / len, dirZ = dz / len;
  const yawToSeat = Math.atan2(dirX, dirZ);
  const desk = { x: SX(dcx), z: SZ(dcy), w: w / TILE, d: h / TILE };
  const alongZ = Math.abs(dirZ) >= Math.abs(dirX);
  const span = alongZ ? desk.w : desk.d; // 의자에서 봤을 때 책상 가로 폭
  const depth = alongZ ? desk.d : desk.w; // 책상 깊이
  const rx = Math.cos(yawToSeat), rz = -Math.sin(yawToSeat); // 모니터 기준 로컬 x 축
  const monitor = { x: desk.x - dirX * depth * 0.2, z: desk.z - dirZ * depth * 0.2 };
  const tower = { x: desk.x + rx * span * 0.32 - dirX * 0.05, z: desk.z + rz * span * 0.32 - dirZ * 0.05 };
  return {
    id: seat.id,
    desk,
    span,
    depth,
    rx,
    rz,
    faceSeat: yawToSeat, // 모니터 화면이 의자 쪽을 본다
    faceDesk: yawToSeat + Math.PI, // 앉은 손님·의자는 책상을 본다
    dirX,
    dirZ,
    monitor,
    screen: { x: monitor.x + dirX * 0.045, z: monitor.z + dirZ * 0.045 },
    tower,
    led: { x: tower.x + dirX * 0.29, z: tower.z + dirZ * 0.29 },
    partition: { x: desk.x - dirX * (depth / 2 + 0.05), z: desk.z - dirZ * (depth / 2 + 0.05) },
    chair: { x: SX(seat.x) - dirX * 0.15, z: SZ(seat.y) - dirZ * 0.15 },
  };
}
const SEAT_LAYOUT = new Map();
for (const z of ZONES) for (const s of z.seats) SEAT_LAYOUT.set(s.id, { ...seatLayout(s), zoneId: z.id, pick: Object.freeze({ kind: "seat", seatId: s.id }) });

// ── 종(species) 결정: 토끼 사장님 & 동물 손님 (곰·고양이·다람쥐) ───────────
const STAFF_SPECIES = {
  bear_cleaner: { species: "bear", outfit: PALETTE.mint, tag: "청소" },
  cat_server: { species: "cat", outfit: PALETTE.pink, tag: "서빙" },
  tech_squirrel: { species: "squirrel", outfit: PALETTE.lavender, tag: "수리" },
  dog_manager: { species: "dog", outfit: PALETTE.butter, tag: "매니저" },
};
const CUSTOMER_FALLBACK = ["bear", "cat", "squirrel"];
const FUR = {
  bunny: "#FFF6F6", cat: "#FFF1E4", bear: "#D9A57A", squirrel: "#C78D63", dog: "#EBCB9C", mouse: "#E6E0EA",
  tiger: "#F4A66A", giraffe: "#F5D27A", penguin: "#7D8599", dolphin: "#9CC4E2", human: "#FFDCC4",
};

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 아바타 코드 → 3D 치비 외형. role: "boss" | "customer" */
export function lookForAvatar(code, role = "customer", catBoss = false) {
  if (role === "boss" && catBoss) {
    return { species: "bunny", fur: FUR.bunny, outfit: "#B7A2D6", accent: PALETTE.cream, apron: PALETTE.pink, shoe: "#8E7AA6", hat: null, hair: null };
  }
  const cfg = normalizeAvatarCode(code, 0);
  const skin = AVATAR_WARDROBE.skins[cfg.skin] || AVATAR_WARDROBE.skins[0];
  const outfit = AVATAR_WARDROBE.outfits[cfg.outfit] || AVATAR_WARDROBE.outfits[0];
  const head = AVATAR_WARDROBE.headsets[cfg.headset] || AVATAR_WARDROBE.headsets[0];
  let species = skin.species;
  if (species === "human" && role === "customer") species = CUSTOMER_FALLBACK[hashStr(String(code)) % 3];
  return {
    species,
    fur: species === skin.species ? skin.base : FUR[species],
    outfit: outfit.hi || outfit.body,
    accent: outfit.accent,
    hat: head.kind ? { kind: head.kind, color: head.color, band: head.band } : null,
    hair: species === "human" ? (AVATAR_WARDROBE.hairColors[cfg.hairColor] || AVATAR_WARDROBE.hairColors[0]).hi : null,
  };
}

/** 알바 종류 → 3D 치비 외형 (직원 카드 초상화에도 사용) */
export function lookForStaff(type) {
  const meta = STAFF_SPECIES[type] || STAFF_SPECIES.dog_manager;
  return {
    species: meta.species, fur: FUR[meta.species], outfit: meta.outfit, accent: PALETTE.cream, apron: type === "cat_server" ? PALETTE.white : null,
    hat: type === "tech_squirrel" ? { kind: "headset", color: PALETTE.mint, band: PALETTE.plum } : null, hair: null,
  };
}

// ── 모듈 레벨 공유 리소스 (재사용 · dispose 시 해제 후 다음 생성 때 재구성) ──
let SHARED = null;
function shared() {
  if (SHARED) return SHARED;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const geo = {
    box,
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    cyl5: new THREE.CylinderGeometry(0.5, 0.5, 1, 5),
    cone: new THREE.ConeGeometry(0.5, 1, 7),
    ball: new THREE.IcosahedronGeometry(0.5, 1),
    head: new THREE.IcosahedronGeometry(0.5, 2),
    bush: new THREE.DodecahedronGeometry(0.5, 0),
    disc: new THREE.CylinderGeometry(0.5, 0.5, 1, 20),
    ring: new THREE.TorusGeometry(0.5, 0.06, 6, 20),
    arch: new THREE.TorusGeometry(0.5, 0.09, 6, 14, Math.PI),
    band: new THREE.TorusGeometry(0.5, 0.07, 5, 12, Math.PI),
  };
  const std = (extra = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.05, flatShading: true, ...extra });
  const mat = {
    std: std(),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    glass: std({ transparent: true, opacity: 0.32, roughness: 0.15, metalness: 0.1, depthWrite: false }),
    ghost: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }),
    // groundContact: 캐릭터·가구 밑 부드러운 접지 그림자 (실시간 그림자 보조, 비용 거의 0)
    shade: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false }),
  };
  SHARED = { geo, mat };
  return SHARED;
}
function disposeShared() {
  if (!SHARED) return;
  for (const g of Object.values(SHARED.geo)) g.dispose();
  for (const m of Object.values(SHARED.mat)) m.dispose();
  SHARED = null;
}

const COLOR_CACHE = new Map();
function col(hex) {
  let c = COLOR_CACHE.get(hex);
  if (!c) { c = new THREE.Color(hex); COLOR_CACHE.set(hex, c); }
  return c;
}

// 재사용 임시 객체 (프레임 루프 안 new 금지)
const _pos = new THREE.Vector3();
const _scl = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _local = new THREE.Matrix4();
const _world = new THREE.Matrix4();
const _root = new THREE.Matrix4();
const _proj = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _hit = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function compose(out, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  _pos.set(x, y, z);
  _scl.set(sx, sy, sz);
  _euler.set(rx, ry, rz, "YXZ");
  _quat.setFromEuler(_euler);
  return out.compose(_pos, _quat, _scl);
}

/**
 * 부품(geometry × material)별 InstancedMesh 묶음. 정적 디오라마는 상태가 바뀔 때만, 캐릭터·이펙트는 매 프레임 다시 채운다.
 */
class Batch {
  constructor(scene, { dynamic = false, shadows = true } = {}) {
    this.scene = scene;
    this.dynamic = dynamic;
    this.shadows = shadows;
    this.parts = new Map();
    this.parent = null; // 계층 변환 (캐릭터 루트)
  }

  part(geoName, matName) {
    const key = `${geoName}|${matName}`;
    let p = this.parts.get(key);
    if (!p) {
      p = { geoName, matName, mesh: null, cap: 0, count: 0, picks: [] };
      this.parts.set(key, p);
    }
    return p;
  }

  ensure(p, need) {
    if (p.mesh && p.cap >= need) return;
    const { geo, mat } = shared();
    const cap = Math.max(16, p.cap * 2, need);
    const mesh = new THREE.InstancedMesh(geo[p.geoName], mat[p.matName], cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    const solid = p.matName === "std";
    mesh.castShadow = this.shadows && solid;
    mesh.receiveShadow = solid;
    mesh.frustumCulled = !this.dynamic;
    mesh.userData.part = p;
    if (p.mesh) {
      mesh.instanceMatrix.array.set(p.mesh.instanceMatrix.array.subarray(0, p.count * 16));
      mesh.instanceColor.array.set(p.mesh.instanceColor.array.subarray(0, p.count * 3));
      this.scene.remove(p.mesh);
      p.mesh.dispose();
    }
    this.scene.add(mesh);
    p.mesh = mesh;
    p.cap = cap;
  }

  begin() {
    for (const p of this.parts.values()) { p.count = 0; p.picks.length = 0; }
    this.parent = null;
  }

  /** 상자/원통 등 한 조각 추가. pick 이 있으면 Raycaster 피킹 대상 */
  add(geoName, matName, hex, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, pick = null) {
    const p = this.part(geoName, matName);
    this.ensure(p, p.count + 1);
    compose(_local, x, y, z, sx, sy, sz, ry, rx, rz);
    if (this.parent) _world.multiplyMatrices(this.parent, _local);
    else _world.copy(_local);
    p.mesh.setMatrixAt(p.count, _world);
    p.mesh.setColorAt(p.count, col(hex));
    p.picks[p.count] = pick;
    p.count += 1;
  }

  end() {
    for (const p of this.parts.values()) {
      if (!p.mesh) continue;
      p.mesh.count = p.count;
      p.mesh.visible = p.count > 0;
      p.mesh.instanceMatrix.needsUpdate = true;
      if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
      p.mesh.boundingSphere = null;
      p.mesh.boundingBox = null;
      if (!this.dynamic && p.count > 0) p.mesh.computeBoundingSphere();
    }
  }

  pickables(out) {
    for (const p of this.parts.values()) {
      if (p.mesh && p.count > 0 && p.picks.some(Boolean)) out.push(p.mesh);
    }
    return out;
  }

  dispose() {
    for (const p of this.parts.values()) {
      if (!p.mesh) continue;
      this.scene.remove(p.mesh);
      p.mesh.dispose();
    }
    this.parts.clear();
  }
}

// ── 3D 조형 키트 (로우폴리 · 코드 생성, 외부 모델/텍스처 없음) ─────────────
function boxAt(b, hex, x, z, w, h, d, y0 = 0, ry = 0, pick = null, mat = "std") {
  b.add("box", mat, hex, x, y0 + h / 2, z, w, h, d, ry, 0, 0, pick);
}

function plant(b, x, z, s = 1, tall = false) {
  b.add("cyl6", "std", "#E8B4A0", x, 0.22 * s, z, 0.42 * s, 0.44 * s, 0.42 * s);
  b.add("cyl6", "std", "#D99A85", x, 0.45 * s, z, 0.46 * s, 0.06 * s, 0.46 * s);
  if (tall) {
    b.add("cyl6", "std", "#B58A68", x, 0.9 * s, z, 0.08 * s, 0.9 * s, 0.08 * s);
    b.add("bush", "std", PALETTE.leafDeep, x, 1.45 * s, z, 0.85 * s, 0.75 * s, 0.85 * s, 0.4);
    b.add("bush", "std", PALETTE.leaf, x + 0.18 * s, 1.75 * s, z - 0.08 * s, 0.6 * s, 0.55 * s, 0.6 * s, 1.2);
  } else {
    b.add("bush", "std", PALETTE.leaf, x, 0.72 * s, z, 0.62 * s, 0.55 * s, 0.62 * s, 0.7);
    b.add("bush", "std", PALETTE.leafDeep, x - 0.12 * s, 0.9 * s, z + 0.08 * s, 0.38 * s, 0.36 * s, 0.38 * s, 1.9);
  }
}

function sofa(b, x, z, w, hex, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const off = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  let p = off(0, 0); boxAt(b, hex, p[0], p[1], w, 0.42, 0.9, 0.08, ry);
  p = off(0, -0.36); boxAt(b, hex, p[0], p[1], w, 0.6, 0.24, 0.3, ry);
  p = off(-w / 2 + 0.1, 0); boxAt(b, hex, p[0], p[1], 0.22, 0.32, 0.9, 0.42, ry);
  p = off(w / 2 - 0.1, 0); boxAt(b, hex, p[0], p[1], 0.22, 0.32, 0.9, 0.42, ry);
  p = off(-w / 4, 0.05); boxAt(b, PALETTE.white, p[0], p[1], w / 2 - 0.12, 0.1, 0.62, 0.5, ry);
  p = off(w / 4, 0.05); boxAt(b, PALETTE.white, p[0], p[1], w / 2 - 0.12, 0.1, 0.62, 0.5, ry);
  b.add("cyl", "std", "#B58A68", x, 0.04, z, 0.12, 0.08, 0.12);
}

function coffeeTable(b, x, z, rugHex = PALETTE.pink) {
  b.add("disc", "std", rugHex, x, 0.015, z, 2.4, 0.03, 1.7);
  b.add("disc", "std", PALETTE.cream, x, 0.02, z, 2.0, 0.03, 1.35);
  b.add("cyl6", "std", "#D6B08C", x, 0.2, z, 0.14, 0.4, 0.14);
  b.add("disc", "std", PALETTE.woodWarm, x, 0.42, z, 0.95, 0.08, 0.95);
  b.add("cyl", "std", PALETTE.mint, x + 0.15, 0.52, z, 0.14, 0.14, 0.14);
}

function arcadeCab(b, x, z, ry = 0, hex = PALETTE.pink, pick = null) {
  boxAt(b, hex, x, z, 0.8, 1.5, 0.7, 0, ry, pick);
  const fx = Math.sin(ry) * 0.36, fz = Math.cos(ry) * 0.36;
  b.add("box", "std", PALETTE.lavender, x + fx * 0.6, 1.0, z + fz * 0.6, 0.82, 0.12, 0.5, ry, -0.5);
  b.add("box", "glow", "#BFE6F5", x + fx, 1.18, z + fz, 0.6, 0.42, 0.04, ry, -0.12);
  b.add("box", "std", "#9C82C8", x, 1.6, z, 0.84, 0.22, 0.74, ry);
  b.add("box", "glow", "#FFE6A8", x + fx, 1.6, z + fz, 0.6, 0.12, 0.04, ry);
  b.add("ball", "std", "#F28B9B", x + fx * 1.25, 0.98, z + fz * 1.25, 0.1, 0.1, 0.1);
}

function vending(b, x, z, ry = 0, hex = PALETTE.pink) {
  boxAt(b, hex, x, z, 0.9, 1.7, 0.75, 0, ry);
  const fx = Math.sin(ry) * 0.38, fz = Math.cos(ry) * 0.38;
  b.add("box", "glow", "#E9F6FF", x + fx, 1.05, z + fz, 0.56, 0.9, 0.04, ry);
  const cans = ["#F4A7B9", PALETTE.mint, PALETTE.butter, PALETTE.lavender];
  for (let i = 0; i < 4; i++) b.add("cyl", "std", cans[i], x + fx * 1.06 + Math.cos(ry) * (i - 1.5) * 0.12, 1.15, z + fz * 1.06 - Math.sin(ry) * (i - 1.5) * 0.12, 0.08, 0.16, 0.08);
  b.add("box", "std", PALETTE.cream, x + fx, 0.3, z + fz, 0.5, 0.16, 0.05, ry);
}

function kiosk(b, x, z, pick = null) {
  b.add("box", "std", PALETTE.lavender, x, 0.06, z, 0.7, 0.12, 0.6, 0, 0, 0, pick);
  b.add("box", "std", PALETTE.lavender, x, 0.7, z, 0.18, 1.2, 0.18, 0, 0, 0, pick);
  b.add("box", "std", "#B7A2D6", x, 1.35, z + 0.05, 0.7, 0.9, 0.16, 0, -0.18, 0, pick);
  b.add("box", "glow", "#CFF2E4", x, 1.36, z + 0.14, 0.56, 0.72, 0.03, 0, -0.18);
}

function shelfRack(b, x, z, w, ry = 0, colors = ["#F4A7B9", PALETTE.butter, PALETTE.mint, "#F6C9A8", PALETTE.lavender]) {
  boxAt(b, PALETTE.woodWarm, x, z, w, 1.5, 0.55, 0, ry);
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let row = 0; row < 3; row++) {
    const y = 0.32 + row * 0.42;
    b.add("box", "std", PALETTE.cream, x + s * 0.2, y - 0.06, z + c * 0.2, w - 0.12, 0.05, 0.3, ry);
    const n = Math.max(2, Math.round(w / 0.28));
    for (let i = 0; i < n; i++) {
      const lx = -w / 2 + 0.18 + i * ((w - 0.36) / Math.max(1, n - 1));
      b.add("box", "std", colors[(i + row) % colors.length], x + lx * c + s * 0.22, y + 0.08, z - lx * s + c * 0.22, 0.2, 0.24, 0.18, ry);
    }
  }
}

function glassFridge(b, x, z, ry = 0) {
  boxAt(b, PALETTE.mint, x, z, 1.1, 1.9, 0.8, 0, ry);
  const fx = Math.sin(ry) * 0.41, fz = Math.cos(ry) * 0.41;
  const bottles = ["#F4A7B9", PALETTE.butter, "#9CC4E2", PALETTE.lavender];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) {
      const lx = -0.33 + i * 0.22;
      b.add("cyl", "std", bottles[(i + row) % 4], x + lx * Math.cos(ry) + fx * 0.7, 0.42 + row * 0.48, z - lx * Math.sin(ry) + fz * 0.7, 0.12, 0.3, 0.12);
    }
  }
  b.add("box", "glass", "#E8F7FF", x + fx, 0.98, z + fz, 0.96, 1.6, 0.04, ry);
  b.add("box", "glow", "#FFF6DC", x + fx * 0.8, 1.83, z + fz * 0.8, 0.9, 0.05, 0.05, ry);
}

function pendantLamp(b, x, z, h = 2.9) {
  b.add("cyl", "std", PALETTE.plum, x, h + 0.45, z, 0.02, 0.9, 0.02);
  b.add("cone", "std", PALETTE.butter, x, h - 0.08, z, 0.55, 0.36, 0.55);
  b.add("ball", "glow", "#FFF1C8", x, h - 0.28, z, 0.2, 0.2, 0.2);
}

function fenceRun(b, x0, z0, x1, z1, pick) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 1.5));
  const ry = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.add("box", "std", PALETTE.white, x0 + (x1 - x0) * t, 0.45, z0 + (z1 - z0) * t, 0.14, 0.9, 0.14, 0, 0, 0, pick);
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const hex = i % 2 === 0 ? PALETTE.butter : PALETTE.cream;
    b.add("box", "std", hex, x0 + (x1 - x0) * t, 0.62, z0 + (z1 - z0) * t, 0.06, 0.2, len / n, ry, 0, 0, pick);
    b.add("box", "std", i % 2 === 0 ? PALETTE.cream : PALETTE.butter, x0 + (x1 - x0) * t, 0.32, z0 + (z1 - z0) * t, 0.06, 0.16, len / n, ry, 0, 0, pick);
  }
}

function crate(b, x, z, s = 1, pick = null) {
  b.add("box", "std", PALETTE.woodDeep, x, 0.3 * s, z, 0.62 * s, 0.6 * s, 0.62 * s, 0.2, 0, 0, pick);
  b.add("box", "std", PALETTE.woodWarm, x, 0.61 * s, z, 0.56 * s, 0.04 * s, 0.56 * s, 0.2, 0, 0, pick);
  b.add("box", "std", "#B58A68", x, 0.3 * s, z, 0.66 * s, 0.1 * s, 0.66 * s, 0.2);
}

function trafficCone(b, x, z) {
  b.add("box", "std", "#F2A97E", x, 0.03, z, 0.42, 0.06, 0.42);
  b.add("cone", "std", "#F2A97E", x, 0.36, z, 0.32, 0.62, 0.32);
  b.add("cyl", "std", PALETTE.white, x, 0.38, z, 0.22, 0.09, 0.22);
}

/** 배치 가구 (FURNITURE_CATALOG) 로우폴리 모형 */
function furnitureModel(b, itemId, cx, cz, w, d, mat = "std") {
  const M = mat;
  switch (itemId) {
    case "bear_rug":
      b.add("disc", M, "#D9A57A", cx, 0.02, cz, w * 0.8, 0.03, d * 0.75);
      b.add("disc", M, "#D9A57A", cx - w * 0.3, 0.02, cz - d * 0.32, 0.5, 0.03, 0.5);
      b.add("disc", M, "#D9A57A", cx + w * 0.3, 0.02, cz - d * 0.32, 0.5, 0.03, 0.5);
      b.add("disc", M, "#FFF1DE", cx, 0.03, cz + d * 0.1, 0.7, 0.03, 0.5);
      break;
    case "heart_rug":
      b.add("disc", M, "#F7B5CA", cx - w * 0.17, 0.02, cz - d * 0.1, w * 0.48, 0.03, d * 0.48);
      b.add("disc", M, "#F7B5CA", cx + w * 0.17, 0.02, cz - d * 0.1, w * 0.48, 0.03, d * 0.48);
      b.add("box", M, "#F7B5CA", cx, 0.02, cz + d * 0.1, w * 0.48, 0.03, d * 0.48, Math.PI / 4);
      break;
    case "star_rug":
      b.add("cyl5", M, PALETTE.butter, cx, 0.02, cz, w * 0.85, 0.03, d * 0.85);
      b.add("cyl5", M, "#FFEFB8", cx, 0.03, cz, w * 0.5, 0.03, d * 0.5, Math.PI / 5);
      break;
    case "paw_trail":
      b.add("disc", M, "#E8B4A0", cx, 0.02, cz + 0.08, 0.42, 0.03, 0.36);
      for (let i = 0; i < 3; i++) b.add("disc", M, "#E8B4A0", cx + (i - 1) * 0.18, 0.02, cz - 0.2, 0.14, 0.03, 0.14);
      break;
    case "red_carpet":
      b.add("box", M, "#E79AA6", cx, 0.015, cz, w * 0.92, 0.03, d * 0.92);
      b.add("box", M, PALETTE.butter, cx, 0.02, cz, w * 0.72, 0.03, d * 0.72);
      b.add("box", M, "#E79AA6", cx, 0.025, cz, w * 0.66, 0.03, d * 0.66);
      break;
    case "garland_set":
      b.add("cyl", M, PALETTE.woodDeep, cx - w / 2 + 0.1, 0.9, cz, 0.08, 1.8, 0.08);
      b.add("cyl", M, PALETTE.woodDeep, cx + w / 2 - 0.1, 0.9, cz, 0.08, 1.8, 0.08);
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        b.add("ball", M === "std" ? "glow" : M, ["#F2A2B8", "#FFE082", "#9ED4B1", "#CBB6EB"][i % 4], cx - w / 2 + 0.1 + (w - 0.2) * t, 1.7 - Math.sin(t * Math.PI) * 0.3, cz, 0.14, 0.14, 0.14);
      }
      break;
    case "plant_pot":
      plant(b, cx, cz, 1, true);
      break;
    case "floor_lamp":
      b.add("disc", M, PALETTE.woodDeep, cx, 0.04, cz, 0.5, 0.08, 0.5);
      b.add("cyl", M, PALETTE.woodDeep, cx, 0.9, cz, 0.06, 1.7, 0.06);
      b.add("cone", M, PALETTE.butter, cx, 1.8, cz, 0.6, 0.42, 0.6);
      b.add("ball", M === "std" ? "glow" : M, "#FFF1C8", cx, 1.62, cz, 0.2, 0.2, 0.2);
      break;
    case "bookshelf":
      boxAt(b, PALETTE.woodWarm, cx, cz, w * 0.9, 1.6, 0.5, 0, 0, null, M);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          b.add("box", M, ["#F4A7B9", PALETTE.mint, PALETTE.butter, PALETTE.lavender, "#9CC4E2", "#F6C9A8"][(i + row * 2) % 6], cx - w * 0.36 + i * (w * 0.72 / 5), 0.32 + row * 0.48, cz + 0.08, 0.16, 0.34 - (i % 2) * 0.06, 0.34);
        }
      }
      break;
    case "arcade_cab":
      if (M === "std") arcadeCab(b, cx, cz, 0); else boxAt(b, PALETTE.pink, cx, cz, 0.8, 1.6, 0.7, 0, 0, null, M);
      break;
    case "vending":
      if (M === "std") vending(b, cx, cz, 0); else boxAt(b, PALETTE.pink, cx, cz, 0.9, 1.7, 0.75, 0, 0, null, M);
      break;
    case "self_kiosk":
      if (M === "std") kiosk(b, cx, cz); else boxAt(b, PALETTE.lavender, cx, cz, 0.7, 1.8, 0.6, 0, 0, null, M);
      break;
    case "rest_sofa":
      if (M === "std") sofa(b, cx, cz, w * 0.9, PALETTE.mint); else boxAt(b, PALETTE.mint, cx, cz, w * 0.9, 0.9, 0.9, 0, 0, null, M);
      break;
    case "induction":
      boxAt(b, PALETTE.cream, cx, cz, 0.85, 0.7, 0.7, 0, 0, null, M);
      b.add("disc", M, PALETTE.plum, cx, 0.72, cz, 0.5, 0.03, 0.5);
      b.add("ring", M === "std" ? "glow" : M, "#F7A889", cx, 0.74, cz, 0.36, 0.36, 0.36, 0, Math.PI / 2);
      break;
    case "golden_ladle":
      b.add("cyl", M, "#E8B4A0", cx, 0.25, cz, 0.6, 0.5, 0.6);
      b.add("cyl", M, PALETTE.butter, cx + 0.1, 0.8, cz, 0.06, 0.8, 0.06, 0, 0, 0.3);
      b.add("ball", M, PALETTE.butter, cx - 0.02, 0.48, cz, 0.24, 0.12, 0.24);
      break;
    case "pro_cooler":
      boxAt(b, "#DDE8F2", cx, cz, 0.8, 0.8, 0.6, 0, 0, null, M);
      b.add("ring", M, "#9CC4E2", cx, 0.42, cz + 0.31, 0.5, 0.5, 0.5);
      b.add("cyl", M === "std" ? "glow" : M, "#BFE6F5", cx, 0.42, cz + 0.31, 0.12, 0.04, 0.12, 0, Math.PI / 2);
      break;
    case "sound_panel":
    case "partition":
    case "partition2": {
      const hex = itemId === "sound_panel" ? PALETTE.mint : itemId === "partition2" ? PALETTE.lavender : PALETTE.pink;
      boxAt(b, hex, cx, cz, 0.24, 1.7, d * 0.9, 0, 0, null, M);
      for (let i = 0; i < 3; i++) b.add("box", M, PALETTE.cream, cx + 0.13, 0.45 + i * 0.45, cz, 0.04, 0.28, d * 0.7);
      break;
    }
    case "white_noise":
      b.add("cyl", M, PALETTE.cream, cx, 0.2, cz, 0.6, 0.4, 0.6);
      b.add("cyl", M, PALETTE.lavender, cx, 0.42, cz, 0.5, 0.06, 0.5);
      break;
    default:
      boxAt(b, PALETTE.lavender, cx, cz, w * 0.8, 0.6, d * 0.8, 0, 0, null, M);
  }
}

// ── 치비 캐릭터 (2등신: 큰 머리 + 종별 귀 + 큰 눈 + 핑크 볼터치 + 둥근 몸통) ──
function earParts(b, look) {
  const f = look.fur;
  switch (look.species) {
    case "bunny":
      b.add("ball", "std", f, -0.15, 1.72, -0.02, 0.17, 0.62, 0.13, 0, 0, 0.12);
      b.add("ball", "std", f, 0.15, 1.72, -0.02, 0.17, 0.62, 0.13, 0, 0, -0.12);
      b.add("ball", "std", "#F8C6D4", -0.15, 1.72, 0.04, 0.08, 0.44, 0.04, 0, 0, 0.12);
      b.add("ball", "std", "#F8C6D4", 0.15, 1.72, 0.04, 0.08, 0.44, 0.04, 0, 0, -0.12);
      break;
    case "bear":
    case "mouse":
    case "giraffe": {
      const r = look.species === "mouse" ? 0.3 : 0.2;
      b.add("ball", "std", f, -0.3, 1.5, -0.02, r, r, 0.12);
      b.add("ball", "std", f, 0.3, 1.5, -0.02, r, r, 0.12);
      b.add("ball", "std", "#F3C9C0", -0.3, 1.5, 0.02, r * 0.55, r * 0.55, 0.06);
      b.add("ball", "std", "#F3C9C0", 0.3, 1.5, 0.02, r * 0.55, r * 0.55, 0.06);
      break;
    }
    case "dog":
      b.add("ball", "std", "#C49A6C", -0.4, 1.16, 0, 0.14, 0.36, 0.2, 0, 0, 0.35);
      b.add("ball", "std", "#C49A6C", 0.4, 1.16, 0, 0.14, 0.36, 0.2, 0, 0, -0.35);
      break;
    case "cat":
    case "tiger":
    case "squirrel":
      b.add("cone", "std", f, -0.22, 1.56, -0.02, 0.2, 0.26, 0.12, 0, 0, 0.32);
      b.add("cone", "std", f, 0.22, 1.56, -0.02, 0.2, 0.26, 0.12, 0, 0, -0.32);
      b.add("cone", "std", "#F8C6D4", -0.22, 1.54, 0.03, 0.1, 0.15, 0.05, 0, 0, 0.32);
      b.add("cone", "std", "#F8C6D4", 0.22, 1.54, 0.03, 0.1, 0.15, 0.05, 0, 0, -0.32);
      break;
    default:
      break;
  }
}

function hatParts(b, look) {
  const hat = look.hat;
  if (!hat) {
    if (look.hair) b.add("head", "std", look.hair, 0, 1.2, -0.04, 0.9, 0.62, 0.86);
    return;
  }
  const c = hat.color || PALETTE.lavender;
  const band = hat.band || PALETTE.cream;
  if (look.hair) b.add("head", "std", look.hair, 0, 1.18, -0.05, 0.88, 0.56, 0.84);
  switch (hat.kind) {
    case "headset":
    case "catphone":
    case "earmuffs":
      b.add("band", "std", band, 0, 1.12, 0, 0.92, 0.92, 0.92);
      b.add("ball", "std", c, -0.45, 1.08, 0, 0.16, 0.26, 0.26);
      b.add("ball", "std", c, 0.45, 1.08, 0, 0.16, 0.26, 0.26);
      if (hat.kind === "catphone") {
        b.add("cone", "std", c, -0.26, 1.58, 0, 0.18, 0.22, 0.1, 0, 0, 0.3);
        b.add("cone", "std", c, 0.26, 1.58, 0, 0.18, 0.22, 0.1, 0, 0, -0.3);
      }
      break;
    case "witch":
    case "santa":
    case "sleepcap":
      b.add("disc", "std", band, 0, 1.42, 0, 0.76, 0.08, 0.76);
      b.add("cone", "std", c, 0, 1.72, -0.04, 0.62, 0.6, 0.62, 0, -0.2);
      b.add("ball", "std", band, 0, 2.02, -0.14, 0.14, 0.14, 0.14);
      break;
    case "chefhat":
      b.add("cyl", "std", c, 0, 1.52, 0, 0.56, 0.32, 0.56);
      b.add("ball", "std", c, 0, 1.76, 0, 0.66, 0.36, 0.66);
      break;
    case "strawhat":
    case "safari":
    case "bucket":
      b.add("disc", "std", c, 0, 1.4, 0, 1.06, 0.05, 1.06);
      b.add("cyl", "std", c, 0, 1.52, 0, 0.6, 0.24, 0.6);
      b.add("cyl", "std", band, 0, 1.45, 0, 0.62, 0.06, 0.62);
      break;
    case "crown":
      b.add("cyl5", "std", c, 0, 1.52, 0, 0.42, 0.22, 0.42);
      break;
    case "flower":
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        b.add("ball", "std", i % 2 ? c : band, Math.sin(a) * 0.32, 1.42, Math.cos(a) * 0.3 - 0.02, 0.15, 0.15, 0.15);
      }
      break;
    default: // beret, beanie, rainhood
      b.add("ball", "std", c, 0, 1.4, -0.04, 0.82, 0.42, 0.82, 0, -0.15);
      b.add("ball", "std", band, 0, 1.64, -0.08, 0.12, 0.12, 0.12);
  }
}

/**
 * 캐릭터 한 명을 배치 b 에 추가. pose: walk | idle | sit, tool: broom | tray | null
 */
function addCharacter(b, look, x, z, yaw, pose, t, opts = {}) {
  const scale = opts.scale ?? 1;
  const walking = pose === "walk";
  const sitting = pose === "sit";
  const bounce = walking ? Math.abs(Math.sin(t * 11)) * 0.14 : sitting ? 0.32 : Math.sin(t * 2.4) * 0.02;
  // 접지 그림자 (걸을 때 튀어 오르면 살짝 작아짐)
  if (!opts.noShadow) {
    b.parent = null;
    const s = (0.95 - bounce * 0.8) * scale;
    b.add("disc", "shade", PALETTE.ink, x, 0.015, z, s, 0.01, s * 0.9);
  }
  compose(_root, x, bounce, z, scale, scale, scale, yaw);
  b.parent = _root;
  const pick = opts.pick || null;
  const f = look.fur;
  const shoe = look.shoe || "#A08CB0";

  // 몸통 · 옷(배 패치 · 칼라) · 신발
  const bodyY = sitting ? 0.42 : 0.5;
  b.add("ball", "std", look.outfit, 0, bodyY, 0, 0.66, 0.66, 0.58, 0, 0, 0, pick);
  b.add("ball", "std", look.accent || PALETTE.cream, 0, bodyY - 0.04, 0.2, 0.36, 0.36, 0.22);
  b.add("ring", "std", look.accent || PALETTE.cream, 0, bodyY + 0.27, 0, 0.5, 0.5, 0.42, 0, Math.PI / 2);
  if (look.apron) {
    // 사장님 앞치마 (가슴판 + 주머니 + 끈)
    b.add("box", "std", look.apron, 0, bodyY - 0.02, 0.27, 0.42, 0.46, 0.06, 0, -0.18);
    b.add("box", "std", PALETTE.white, 0.08, bodyY - 0.1, 0.31, 0.16, 0.12, 0.03, 0, -0.18);
    b.add("box", "std", look.apron, 0, bodyY + 0.12, 0.02, 0.62, 0.05, 0.56);
    b.add("box", "std", PALETTE.butter, -0.12, bodyY + 0.12, 0.3, 0.1, 0.07, 0.03);
  }
  const step = walking ? Math.sin(t * 11) * 0.16 : 0;
  if (sitting) {
    b.add("ball", "std", look.outfit, -0.15, 0.22, 0.26, 0.22, 0.18, 0.3);
    b.add("ball", "std", look.outfit, 0.15, 0.22, 0.26, 0.22, 0.18, 0.3);
    b.add("ball", "std", shoe, -0.15, 0.2, 0.46, 0.18, 0.14, 0.16);
    b.add("ball", "std", shoe, 0.15, 0.2, 0.46, 0.18, 0.14, 0.16);
  } else {
    b.add("ball", "std", shoe, -0.15, 0.08, step + 0.03, 0.2, 0.15, 0.28);
    b.add("ball", "std", shoe, 0.15, 0.08, -step + 0.03, 0.2, 0.15, 0.28);
  }
  // 팔 + 손 (걷기 스윙, 착석 시 키보드 쪽)
  const armSwing = walking ? Math.sin(t * 11) * 0.5 : sitting ? -0.9 : 0;
  b.add("ball", "std", look.outfit, -0.34, bodyY + 0.04, 0.02, 0.16, 0.3, 0.16, 0, armSwing, 0.25);
  b.add("ball", "std", look.outfit, 0.34, bodyY + 0.04, 0.02, 0.16, 0.3, 0.16, 0, -armSwing, -0.25);
  const hy = bodyY - 0.12, hz = Math.sin(armSwing) * 0.14;
  b.add("ball", "std", f, -0.4, hy + (sitting ? 0.1 : 0), sitting ? 0.2 : hz, 0.13, 0.13, 0.13);
  b.add("ball", "std", f, 0.4, hy + (sitting ? 0.1 : 0), sitting ? 0.2 : -hz, 0.13, 0.13, 0.13);

  // 꼬리
  if (look.species === "squirrel") {
    b.add("ball", "std", f, 0, 0.55, -0.42, 0.34, 0.6, 0.3, 0, -0.35);
    b.add("ball", "std", "#E9C3A0", 0, 0.98, -0.5, 0.28, 0.32, 0.26);
  } else if (look.species === "bunny" || look.species === "bear") {
    b.add("ball", "std", look.species === "bunny" ? PALETTE.white : f, 0, 0.34, -0.33, 0.18, 0.18, 0.18);
  } else if (look.species === "cat" || look.species === "tiger" || look.species === "dog") {
    b.add("cyl6", "std", f, 0, 0.5, -0.38, 0.08, 0.5, 0.08, 0, -0.7);
  }

  // 머리 (큰 머리 · 큰 눈 2개 · 핑크 볼터치)
  const headY = sitting ? 1.02 : 1.08;
  b.add("head", "std", f, 0, headY, 0, 0.92, 0.84, 0.86, 0, 0, 0, pick);
  const muzzle = look.species === "bear" || look.species === "dog" || look.species === "tiger" || look.species === "squirrel" || look.species === "mouse";
  if (muzzle) b.add("ball", "std", "#FFF4E6", 0, headY - 0.14, 0.36, 0.34, 0.22, 0.2);
  b.add("ball", "std", "#E88AA0", 0, headY - 0.07, 0.45, 0.08, 0.06, 0.06);
  b.add("ball", "std", PALETTE.ink, -0.17, headY + 0.03, 0.38, 0.13, 0.16, 0.08);
  b.add("ball", "std", PALETTE.ink, 0.17, headY + 0.03, 0.38, 0.13, 0.16, 0.08);
  b.add("ball", "glow", "#FFFFFF", -0.14, headY + 0.08, 0.42, 0.05, 0.05, 0.03);
  b.add("ball", "glow", "#FFFFFF", 0.2, headY + 0.08, 0.42, 0.05, 0.05, 0.03);
  b.add("ball", "std", PALETTE.cheek, -0.29, headY - 0.1, 0.32, 0.13, 0.08, 0.05);
  b.add("ball", "std", PALETTE.cheek, 0.29, headY - 0.1, 0.32, 0.13, 0.08, 0.05);
  // 입: 작은 미소 호 (half torus 를 뒤집음)
  b.add("band", "std", PALETTE.ink, 0, headY - 0.13, 0.42, 0.13, 0.11, 0.1, 0, -0.25, Math.PI);
  if (look.species === "penguin") b.add("cone", "std", "#F0A95B", 0, headY - 0.08, 0.48, 0.14, 0.14, 0.14, 0, Math.PI / 2);
  // 귀·모자 (서 있을 때 머리 높이 1.08 기준으로 만든 부품을 착석 높이에 맞춰 올리고 내린다)
  compose(_root, x, bounce + (headY - 1.08) * scale, z, scale, scale, scale, yaw);
  earParts(b, look);
  hatParts(b, look);
  compose(_root, x, bounce, z, scale, scale, scale, yaw);

  // 도구: 빗자루(청소 · 흔들기) / 쟁반(서빙)
  if (opts.tool === "broom") {
    // 손(피벗)에서 아래로 뻗는 자루 + 끝의 솔. z 축 기울기 a 로 좌우로 쓸어낸다
    const a = (opts.swing ? Math.sin(t * 14) * 0.45 : 0) - 0.25;
    const vx = Math.sin(a), vy = -Math.cos(a);
    const hx = 0.4, hy = 0.72, hz = 0.26;
    b.add("cyl6", "std", "#C49A6C", hx + vx * 0.42, hy + vy * 0.42, hz, 0.06, 0.84, 0.06, 0, 0, a);
    b.add("cone", "std", PALETTE.butter, hx + vx * 0.9, Math.max(0.12, hy + vy * 0.9), hz, 0.34, 0.3, 0.2, 0, 0, a);
  } else if (opts.tool === "tray") {
    b.add("disc", "std", PALETTE.cream, 0, 2.05, 0.05, 0.62, 0.05, 0.62);
    b.add("ball", "std", opts.trayHex || "#F6C9A8", 0, 2.16, 0.05, 0.36, 0.2, 0.36);
    b.add("ball", "glow", "#FFFFFF", 0.1, 2.3, 0.05, 0.08, 0.14, 0.08);
  }
  b.parent = null;
}

// ── HUD·옷장·온보딩용 3D 치비 미리보기 ─────────────────────────────────
// WebGL 컨텍스트를 늘리지 않도록 모듈 공용 오프스크린 렌더러 1개로 그린 뒤 대상 2D 캔버스에 복사한다.
let PREVIEW = null;
let previewUsers = 0;
function previewKit() {
  if (PREVIEW) return PREVIEW;
  shared();
  const glCanvas = document.createElement("canvas");
  const gl = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xfff3e0, 1.5);
  key.position.set(-2, 4, 3);
  scene.add(key, new THREE.HemisphereLight(0xfffdf8, 0xd7c4e2, 1.05));
  const cam = new THREE.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 50);
  cam.position.set(1.6, 2.6, 6);
  cam.lookAt(0, 1.0, 0);
  const batch = new Batch(scene, { dynamic: true, shadows: false });
  PREVIEW = { gl, glCanvas, scene, cam, batch };
  return PREVIEW;
}

/**
 * 작은 2D 캔버스에 3D 로우폴리 치비를 그린다. render(아바타코드, { role, catBoss, dir, pose, t, framing })
 * framing: "full"(전신, 기본) | "bust"(얼굴 위주 · HUD 초상화)
 */
export function createChibiPreview(canvas) {
  previewUsers += 1;
  let alive = true;
  const ctx = canvas.getContext("2d");
  return {
    render(code, { role = "customer", catBoss = false, dir = "down", pose = "idle", t = 0, framing = "full", look = null } = {}) {
      if (!alive || !ctx) return false;
      const kit = previewKit();
      const w = Math.max(16, canvas.width), h = Math.max(16, canvas.height);
      if (kit.glCanvas.width !== w || kit.glCanvas.height !== h) kit.gl.setSize(w, h, false);
      const aspect = w / h;
      const half = framing === "bust" ? 0.78 : 1.25;
      kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
      kit.cam.position.set(1.6, framing === "bust" ? 2.4 : 2.6, 6);
      kit.cam.lookAt(0, framing === "bust" ? 1.25 : 1.0, 0);
      kit.cam.updateProjectionMatrix();
      const b = kit.batch;
      b.begin();
      addCharacter(b, look || lookForAvatar(code, role, catBoss), 0, 0, (DIR_YAW[dir] ?? 0) + 0.35, pose, t);
      b.end();
      kit.gl.render(kit.scene, kit.cam);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(kit.glCanvas, 0, 0, canvas.width, canvas.height);
      return true;
    },
    dispose() {
      if (!alive) return;
      alive = false;
      previewUsers -= 1;
      if (previewUsers <= 0 && PREVIEW) {
        PREVIEW.batch.dispose();
        PREVIEW.gl.dispose();
        PREVIEW = null;
        previewUsers = 0;
      }
    },
  };
}

// ── 배지 HTML (깔끔한 3D 고정 오버레이) ─────────────────────────────────
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ico = (id, s = 1) => (id && hasIcon(id) ? `<span class="tv3-ico">${iconSVG(id, s)}</span>` : "");

const BUBBLE_ICON = { repair: "wrench", vip: "crown", order: "bowl", clean: "broom", checkout: "gold", fusebox: "bolt" };
const BUBBLE_PRIORITY = { fusebox: -2, checkout: -1, repair: 0, vip: 1, order: 2, clean: 3 };

export function createTycoonRenderer(canvas) {
  shared();
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  gl.outputColorSpace = THREE.SRGBColorSpace;
  // 파스텔 색이 탁해지지 않는 뉴트럴 톤매핑 (ACES 는 파스텔을 회색으로 누른다)
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1.05;
  gl.shadowMap.enabled = true;
  // r18x 에서 PCFSoftShadowMap 은 제거되고 PCFShadowMap 이 소프트 필터링을 맡는다 (shadow.radius 로 가장자리 부드럽게)
  gl.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#EFE6F2");
  const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);

  // 조명: 주광(대각선 위, 실시간 그림자) + 파스텔 반구광 + 매점 펜던트 포인트 라이트 1개
  const sun = new THREE.DirectionalLight(0xfff3e0, 1.35);
  sun.position.set(-14, 26, 16);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 80 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xfffdf8, 0xd7c4e2, 0.95);
  scene.add(hemi);
  // 필 라이트: 카메라 쪽에서 약하게 (그림자 없음) — 캐릭터 얼굴·흰 털이 회색으로 죽지 않게
  const fill = new THREE.DirectionalLight(0xf6ecff, 0.42);
  fill.position.set(18, 12, 14);
  scene.add(fill);
  const pendant = new THREE.PointLight(0xffe2b0, 0, 9, 1.6);
  pendant.position.set(SX(COUNTER_BOX.x + 88), 2.4, SZ(COUNTER_BOX.y + 40));
  scene.add(pendant);
  const torch = new THREE.PointLight(0xffe8aa, 0, 10, 1.4); // 정전 시 사장님 손전등
  scene.add(torch);

  const staticBatch = new Batch(scene, { dynamic: false });
  const dynBatch = new Batch(scene, { dynamic: true });

  // HTML 배지 오버레이 (캔버스 위 · HUD 아래)
  const overlay = document.createElement("div");
  overlay.className = "tv3-overlay";
  overlay.setAttribute("aria-hidden", "true");
  canvas.insertAdjacentElement("afterend", overlay);
  const badges = new Map();
  let badgeFrame = 0;

  // 카메라 상태 (아이소메트릭 3/4 쿼터뷰 · 줌/팬/소폭 회전)
  const AZ0 = Math.PI / 4;
  const EL0 = 0.74; // ≈ 42°
  const camera = {
    target: { x: SX(420), z: SZ(440) },
    az: AZ0,
    el: EL0,
    zoom: 1,
    zoomGoal: 1,
    fitZoom: 1,
    minZoom: 0.6,
    maxZoom: 5,
    followBoss: true,
    centered: false,
    vw: 1280,
    vh: 800,
    dpr: 1,
    lastNow: null,
  };
  const VIEW_HALF = 12; // 줌 1 에서 화면 세로 절반에 보이는 유닛

  let hitTargets = [];
  const pickList = [];
  const raycaster = new THREE.Raycaster();
  const layerStats = { staticBuilds: 0, frames: 0, lastFrameMs: 0, avgFrameMs: 0, drawCalls: 0, triangles: 0 };
  let staticKey = "";
  const staffLooks = {};
  let bossPose = null;
  let disposed = false;
  let lastNow = null;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width || window.innerWidth));
    const h = Math.max(300, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    if (w === camera.vw && h === camera.vh && dpr === camera.dpr && camera.sized) return false;
    camera.vw = w;
    camera.vh = h;
    camera.dpr = dpr;
    camera.sized = true;
    gl.setPixelRatio(dpr);
    gl.setSize(w, h, false);
    computeFit();
    return true;
  }

  function computeFit() {
    // 매장 전체(바닥 + 벽)가 들어오는 줌 = fitZoom. 모바일 세로는 더 가깝게 시작
    const aspect = camera.vw / camera.vh;
    const ca = Math.cos(camera.az), sa = Math.sin(camera.az);
    const se = Math.sin(camera.el), ce = Math.cos(camera.el);
    // 화면 x = p·right(ca,0,-sa), 화면 y = p·up(-sa·se, ce, -ca·se) — 바닥 중심 기준 최대 범위
    const zc = (SZ(BACK_WALL_Y) + 17.5) / 2;
    const cxs = -zc * sa, cys = -zc * ca * se;
    let maxX = 0, maxY = 0;
    for (const x of [-25.5, 25.5]) for (const z of [SZ(BACK_WALL_Y) - 0.5, 18]) for (const y of [0, WALL_H]) {
      const rx = x * ca - z * sa;
      const ry = y * ce - (x * sa + z * ca) * se;
      maxX = Math.max(maxX, Math.abs(rx - cxs));
      maxY = Math.max(maxY, Math.abs(ry - cys));
    }
    camera.extX = maxX * 1.04; // 매장 투영 반폭 (화면 단위) — clampTarget 에서 사용
    camera.extY = maxY * 1.04;
    camera.fitZoom = VIEW_HALF / Math.max(camera.extY, camera.extX / aspect);
    camera.minZoom = camera.fitZoom * 0.85;
    camera.maxZoom = camera.fitZoom * 5;
    if (!camera.userZoom) camera.zoomGoal = defaultZoom();
    camera.zoomGoal = Math.min(camera.maxZoom, Math.max(camera.minZoom, camera.zoomGoal));
    if (!camera.zoomInit) { camera.zoom = camera.zoomGoal; camera.zoomInit = true; }
  }

  function defaultZoom() {
    const portrait = camera.vh > camera.vw;
    return camera.fitZoom * (portrait ? 2.4 : camera.vw < 900 ? 1.5 : 1.0);
  }

  function applyCamera() {
    const halfH = VIEW_HALF / camera.zoom;
    const halfW = halfH * (camera.vw / camera.vh);
    cam.left = -halfW; cam.right = halfW; cam.top = halfH; cam.bottom = -halfH;
    cam.updateProjectionMatrix();
    const dist = 60;
    _camOffset.set(Math.sin(camera.az) * Math.cos(camera.el), Math.sin(camera.el), Math.cos(camera.az) * Math.cos(camera.el)).multiplyScalar(dist);
    cam.position.set(camera.target.x + _camOffset.x, _camOffset.y, camera.target.z + _camOffset.z);
    cam.lookAt(camera.target.x, 0, camera.target.z);
    cam.updateMatrixWorld();
  }

  // 줌아웃으로 매장 전체가 보일 땐 가운데 고정, 확대할수록 팬 가능 범위가 넓어진다 (빈 바깥만 보이는 일 방지)
  const FLOOR_ZC = (SZ(BACK_WALL_Y) + 17.5) / 2;
  function clampTarget() {
    // 화면 좌표(오른쪽 rx · 위쪽 ry)에서 매장 투영 범위를 넘지 않게 자른 뒤 바닥 좌표로 되돌린다
    const z = Math.max(camera.zoom, camera.zoomGoal);
    const halfH = VIEW_HALF / z, halfW = halfH * (camera.vw / camera.vh);
    const ca = Math.cos(camera.az), sa = Math.sin(camera.az), se = Math.sin(camera.el);
    const dx = camera.target.x, dz = camera.target.z - FLOOR_ZC;
    let rx = dx * ca - dz * sa;
    let ry = -(dx * sa + dz * ca) * se;
    const lx = Math.max(0, (camera.extX ?? 25) - halfW), ly = Math.max(0, (camera.extY ?? 12) - halfH);
    rx = Math.max(-lx, Math.min(lx, rx));
    ry = Math.max(-ly, Math.min(ly, ry));
    const depth = -ry / se;
    camera.target.x = rx * ca + depth * sa;
    camera.target.z = FLOOR_ZC - rx * sa + depth * ca;
  }

  function worldPerPixel() {
    return (2 * VIEW_HALF / camera.zoom) / camera.vh;
  }

  function resetSmartCamera() {
    camera.userZoom = false;
    camera.zoomInit = false;
    camera.az = AZ0;
    camera.el = EL0;
    camera.followBoss = true;
    camera.centered = false;
    camera.lastNow = null;
    camera.sized = false;
    resize();
    applyCamera();
  }

  function setCameraMode() {
    camera.followBoss = true;
    return "iso3d";
  }

  function getCameraInfo() {
    const w = sceneToWorld(camera.target.x, camera.target.z);
    return {
      mode: "iso3d",
      k: Number((camera.zoom / camera.fitZoom).toFixed(3)),
      zoom: camera.zoom,
      dpr: camera.dpr,
      deviceW: Math.round(camera.vw * camera.dpr),
      deviceH: Math.round(camera.vh * camera.dpr),
      x: Math.round(w.x),
      y: Math.round(w.y),
      fx: w.x,
      fy: w.y,
      azimuth: camera.az,
      elevation: camera.el,
      followBoss: camera.followBoss,
      fit: { fitZoom: camera.fitZoom, minZoom: camera.minZoom, maxZoom: camera.maxZoom },
      canPan: true,
    };
  }

  /** 화면 픽셀만큼 바닥 평면을 따라 이동 (수동 드래그 시 추적 해제, 사장님이 움직이면 복귀) */
  function panBy(dx, dy) {
    const wpp = worldPerPixel();
    const ca = Math.cos(camera.az), sa = Math.sin(camera.az);
    const fwd = wpp / Math.max(0.35, Math.sin(camera.el));
    // 화면 오른쪽 = (cos az, 0, -sin az), 화면 위쪽(바닥 투영) = (-sin az, 0, -cos az)
    // 손가락을 따라 장면이 움직이도록: 오른쪽 드래그 → 타깃은 왼쪽, 아래 드래그 → 타깃은 화면 위쪽(안쪽)
    camera.target.x += -dx * wpp * ca - dy * fwd * sa;
    camera.target.z += dx * wpp * sa - dy * fwd * ca;
    camera.followBoss = false;
    camera.centered = true;
    clampTarget();
    applyCamera();
  }

  /** 우클릭 드래그 · 두 손가락 이동: 소폭 회전 (바닥 아래로 내려가지 않게 고도 제한) */
  function rotateBy(dx, dy = 0) {
    camera.az = Math.max(AZ0 - 0.5, Math.min(AZ0 + 0.5, camera.az - dx * 0.006));
    camera.el = Math.max(0.52, Math.min(1.08, camera.el + dy * 0.004));
    computeFit();
    clampTarget();
    applyCamera();
  }

  function groundAt(sx, sy, out) {
    _ndc.set((sx / camera.vw) * 2 - 1, -(sy / camera.vh) * 2 + 1);
    raycaster.setFromCamera(_ndc, cam);
    return raycaster.ray.intersectPlane(GROUND, out);
  }

  function zoomAround(nextZoom, sx, sy) {
    const z = Math.min(camera.maxZoom, Math.max(camera.minZoom, nextZoom));
    if (Math.abs(z - camera.zoomGoal) < 1e-6) return false;
    camera.userZoom = true;
    // 커서 아래 바닥 점이 고정되도록 타깃 이동 (정사영이라 비율만큼)
    if (sx != null && groundAt(sx, sy, _hit)) {
      const ratio = camera.zoomGoal / z;
      camera.target.x = _hit.x + (camera.target.x - _hit.x) * ratio;
      camera.target.z = _hit.z + (camera.target.z - _hit.z) * ratio;
      clampTarget();
    }
    camera.zoomGoal = z;
    return true;
  }

  function stepZoom(delta, sx = camera.vw / 2, sy = camera.vh / 2) {
    return zoomAround(camera.zoomGoal * Math.pow(1.2, delta), sx, sy);
  }

  function zoomAt(factor, sx, sy) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    zoomAround(camera.zoomGoal * factor, sx, sy);
  }

  function endZoomGesture() {}

  function centerOn(wx, wy) {
    camera.target.x = SX(wx);
    camera.target.z = SZ(wy);
    camera.followBoss = false;
    camera.centered = true;
    clampTarget();
    applyCamera();
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    if (!groundAt(sx, sy, _hit)) return { wx: WORLD_W / 2, wy: WORLD_H / 2, sx, sy };
    return { wx: _hit.x * TILE + WORLD_W / 2, wy: _hit.z * TILE + WORLD_H / 2, sx, sy };
  }

  function projectScene(x, y, z) {
    _proj.set(x, y, z).project(cam);
    return { sx: (_proj.x + 1) * 0.5 * camera.vw, sy: (1 - _proj.y) * 0.5 * camera.vh };
  }

  function worldToScreen(wx, wy, h = 0) {
    return projectScene(SX(wx), h, SZ(wy));
  }

  // ── 배지 풀 ───────────────────────────────────────────
  function badge(key, cls, html, x, y, z, { dy = 0, click = null } = {}) {
    let b = badges.get(key);
    if (!b) {
      const el = document.createElement("div");
      el.className = `tv3-badge ${cls}`;
      overlay.append(el);
      b = { el, cls, html: null, w: 0, h: 0, x: NaN, y: NaN, shown: false, frame: 0 };
      badges.set(key, b);
    }
    if (b.cls !== cls) { b.el.className = `tv3-badge ${cls}`; b.cls = cls; b.html = null; }
    if (b.html !== html) {
      b.el.innerHTML = html;
      b.html = html;
      b.w = b.el.offsetWidth;
      b.h = b.el.offsetHeight;
    }
    _proj.set(x, y, z).project(cam);
    const sx = Math.round((_proj.x + 1) * 0.5 * camera.vw);
    const sy = Math.round((1 - _proj.y) * 0.5 * camera.vh + dy);
    if (sx !== b.x || sy !== b.y) {
      b.el.style.transform = `translate3d(${sx - b.w / 2}px, ${sy - b.h}px, 0)`;
      b.x = sx;
      b.y = sy;
    }
    if (!b.shown) { b.el.style.display = ""; b.shown = true; }
    b.frame = badgeFrame;
    if (click) {
      const pad = camera.vw <= 768 ? 8 : 4;
      const w = Math.max(b.w + pad * 2, 44), h = Math.max(b.h + pad * 2, 44);
      hitTargets.push({ x: sx - w / 2, y: sy - b.h / 2 - h / 2, w, h, ...click });
    }
    return b;
  }

  function screenBadge(key, cls, html, sx, sy, click = null) {
    let b = badges.get(key);
    if (!b) {
      const el = document.createElement("div");
      el.className = `tv3-badge ${cls}`;
      overlay.append(el);
      b = { el, cls, html: null, w: 0, h: 0, x: NaN, y: NaN, shown: false, frame: 0 };
      badges.set(key, b);
    }
    if (b.html !== html) { b.el.innerHTML = html; b.html = html; b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; }
    if (sx !== b.x || sy !== b.y) { b.el.style.transform = `translate3d(${sx}px, ${sy}px, 0)`; b.x = sx; b.y = sy; }
    if (!b.shown) { b.el.style.display = ""; b.shown = true; }
    b.frame = badgeFrame;
    if (click) hitTargets.push({ x: sx - 6, y: sy - 6, w: Math.max(44, b.w + 12), h: Math.max(44, b.h + 12), ...click });
  }

  function sweepBadges() {
    for (const [key, b] of badges) {
      if (b.frame === badgeFrame) continue;
      if (b.shown) { b.el.style.display = "none"; b.shown = false; }
      if (badgeFrame - b.frame > 600) { b.el.remove(); badges.delete(key); }
    }
  }

  // ── 정적 디오라마 빌드 ─────────────────────────────────────
  function floorTiles(b, tint) {
    b.add("box", "std", PALETTE.woodDeep, 0, -0.22, (SZ(BACK_WALL_Y) + 17.5) / 2, 50.4, 0.3, 17.5 - SZ(BACK_WALL_Y) + 0.4);
    for (let ty = BACK_WALL_Y / TILE; ty < GRID_ROWS; ty++) {
      for (let tx = 0; tx < GRID_COLS; tx++) {
        const px = tx * TILE + 8, py = ty * TILE + 8;
        const pair = tint(px, py);
        const hex = pair[(tx + ty) % 2];
        b.add("box", "std", hex, SX(px), -0.05, SZ(py), 0.985, 0.1, 0.985);
      }
    }
  }

  /** 매장 밖 "길모퉁이": 앞·오른쪽 보도 + 차도 + 횡단보도 + 가로수·가로등 + 이웃 건물 (허공 대신 장소감) */
  function exterior(b, phase, y0 = 0) {
    const night = phase === "night";
    // 지면 (세이지 잔디) · 보도 · 차도
    b.add("box", "std", "#D5E6CF", 6, y0 - 0.45, 4, 110, 0.5, 90);
    b.add("box", "std", "#EFE6DC", 2, y0 - 0.12, 20.4, 60, 0.24, 5.2);
    b.add("box", "std", "#EFE6DC", 28.6, y0 - 0.12, 0, 5.2, 0.24, 46);
    b.add("box", "std", "#BDB4C8", 2, y0 - 0.17, 26.6, 74, 0.1, 7.2);
    b.add("box", "std", "#BDB4C8", 34.8, y0 - 0.17, -2, 7.2, 0.1, 64);
    for (let i = -28; i <= 36; i += 3.2) b.add("box", "std", PALETTE.butter, i, y0 - 0.11, 26.6, 1.6, 0.02, 0.18);
    for (let i = -28; i <= 22; i += 3.2) b.add("box", "std", PALETTE.butter, 34.8, y0 - 0.11, i, 0.18, 0.02, 1.6);
    // 보도 블록 줄눈 + 연석
    for (let x = -27; x <= 30; x += 2) b.add("box", "std", "#E2D6CA", x, y0 + 0.005, 20.4, 0.06, 0.02, 5.1);
    for (let z = -20; z <= 22; z += 2) b.add("box", "std", "#E2D6CA", 28.6, y0 + 0.005, z, 5.1, 0.02, 0.06);
    b.add("box", "std", PALETTE.cream, 2, y0 - 0.06, 23.05, 60, 0.12, 0.2);
    b.add("box", "std", PALETTE.cream, 31.25, y0 - 0.06, 0, 0.2, 0.12, 46);
    // 횡단보도 (모퉁이)
    for (let i = 0; i < 6; i++) b.add("box", "std", PALETTE.white, 28.6, y0 - 0.1, 24 + i * 0.8 + 0.4, 4.4, 0.02, 0.45);
    // 가로수 · 가로등 · 벤치 · 우체통
    for (const [x, z] of [[-20, 20.8], [-11, 20.8], [9, 20.8], [18, 20.8], [28.8, 10], [28.8, -2], [28.8, -12]]) {
      b.add("cyl6", "std", "#B58A68", x, y0 + 0.9, z, 0.22, 1.8, 0.22);
      b.add("bush", "std", PALETTE.leafDeep, x, y0 + 2.2, z, 1.9, 1.6, 1.9, x);
      b.add("bush", "std", PALETTE.leaf, x + 0.35, y0 + 2.75, z - 0.2, 1.2, 1.0, 1.2, z);
      b.add("disc", "std", "#C8B49A", x, y0 + 0.01, z, 1.2, 0.02, 1.2);
    }
    for (const [x, z] of [[-15.5, 22.4], [4.5, 22.4], [24, 22.4], [30.6, 4], [30.6, -8]]) {
      b.add("cyl6", "std", PALETTE.plum, x, y0 + 1.6, z, 0.12, 3.2, 0.12);
      b.add("box", "std", PALETTE.plum, x, y0 + 3.2, z, 0.5, 0.1, 0.5);
      b.add("ball", night ? "glow" : "std", night ? "#FFE7B0" : "#FFF6E4", x, y0 + 3.05, z, 0.38, 0.32, 0.38);
    }
    if (y0 === 0) sofa(b, -6.5, 21.6, 2, PALETTE.woodWarm, Math.PI);
    b.add("box", "std", "#F28B9B", 12.4, y0 + 0.55, 22.2, 0.5, 1.1, 0.5);
    b.add("box", "std", "#E57C8C", 12.4, y0 + 1.12, 22.2, 0.6, 0.12, 0.6);
    // 이웃 건물 (왼쪽·뒤쪽, 낮은 파스텔 블록 + 창문 줄)
    // 매장보다 낮게(주인공은 매장) · 따뜻한 파스텔 (회색 금지)
    const blocks = [
      [-33, 2, 12, 3.4, 14, "#EBD7F2"], [-33, -12, 12, 4.2, 12, "#FBDCCB"], [-31, 14, 8, 2.8, 8, "#D2EEDF"],
      [-14, -24, 18, 3.8, 12, "#F9D7E4"], [8, -24, 16, 4.6, 12, "#DCE3F7"], [27, -24, 14, 3.2, 12, "#FBEBC4"],
    ];
    for (const [x, z, w, h, d, hex] of blocks) {
      b.add("box", "std", hex, x, y0 + h / 2, z, w, h, d);
      b.add("box", "std", PALETTE.cream, x, y0 + h + 0.08, z, w + 0.3, 0.16, d + 0.3);
      const rows = Math.max(1, Math.floor((h - 1) / 1.6));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < Math.floor(w / 2.2); c++) {
          const wx = x - w / 2 + 1.3 + c * 2.2;
          const lit = night && ((c * 7 + r * 3 + Math.round(x)) % 3 !== 0);
          b.add("box", lit ? "glow" : "std", lit ? "#FFE3A8" : "#B9CFE6", wx, y0 + 1.2 + r * 1.6, z + d / 2 + 0.02, 0.9, 0.9, 0.05);
          b.add("box", lit ? "glow" : "std", lit ? "#FFE3A8" : "#B9CFE6", x + w / 2 + 0.02, y0 + 1.2 + r * 1.6, z - d / 2 + 1.3 + c * 2.2 * (d / w), 0.05, 0.9, 0.9);
        }
      }
    }
  }

  /** 미해금 구역: 빈 회색 바닥 대신 "공사 중" 디오라마 (천 덮인 책상 · 사다리 · 페인트 · 포장된 PC 박스 · 바닥 테이프) */
  function constructionZone(b, zone, pick) {
    const { x, y, w, h } = zone.rect;
    const x0 = SX(x), x1 = SX(x + w), z0 = SZ(y), z1 = SZ(y + h);
    // 보호 비닐 바닥 + 대각 테이프
    b.add("box", "std", "#F3E6D6", (x0 + x1) / 2, 0.012, (z0 + z1) / 2, x1 - x0 - 0.8, 0.02, z1 - z0 - 0.8);
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5;
      b.add("box", "std", i % 2 ? PALETTE.butter : "#E8C66A", x0 + 0.6 + (x1 - x0 - 1.2) * t, 0.026, z0 + 0.7, 0.9, 0.02, 0.16, 0.6);
    }
    // 앞으로 놓일 좌석 자리: 천을 덮은 책상
    for (const s of zone.seats) {
      const L = SEAT_LAYOUT.get(s.id);
      const d = L.desk;
      b.add("box", "std", PALETTE.woodWarm, d.x, 0.36, d.z, d.w * 0.9, 0.72, d.d * 0.84);
      b.add("box", "std", "#F3EEE6", d.x, 0.78, d.z, d.w * 0.98, 0.12, d.d * 0.92);
      b.add("box", "std", "#ECE5DA", d.x, 0.5, d.z + d.d * 0.46, d.w * 0.98, 0.46, 0.04);
    }
    // 사다리 · 톱질 받침대 · 페인트 통 · 포장된 PC 박스
    const lx = x1 - 2.2, lz = z0 + 2.2;
    for (const side of [-0.32, 0.32]) b.add("box", "std", PALETTE.butter, lx + side, 1.1, lz, 0.08, 2.2, 0.08, 0, -0.18);
    for (let r = 0; r < 5; r++) b.add("box", "std", PALETTE.butter, lx, 0.3 + r * 0.42, lz + 0.06 - r * 0.08, 0.64, 0.06, 0.08, 0, -0.18);
    const sx = x0 + 2.4, sz = z1 - 2.0;
    b.add("box", "std", PALETTE.woodWarm, sx, 0.75, sz, 1.8, 0.1, 0.3);
    for (const dx of [-0.7, 0.7]) for (const dz of [-0.18, 0.18]) b.add("box", "std", PALETTE.woodDeep, sx + dx, 0.36, sz + dz * 2, 0.08, 0.76, 0.08, 0, dz * 1.2);
    for (const [px, pz, hex] of [[x0 + 1.4, z0 + 2.4, PALETTE.pink], [x0 + 1.9, z0 + 2.9, PALETTE.mint], [x1 - 1.4, z1 - 1.4, PALETTE.lavender]]) {
      b.add("cyl", "std", PALETTE.white, px, 0.25, pz, 0.46, 0.5, 0.46);
      b.add("cyl", "std", hex, px, 0.51, pz, 0.42, 0.03, 0.42);
    }
    for (let i = 0; i < 3; i++) {
      const bx = x1 - 1.6 - (i % 2) * 0.8, bz = z1 - 3.2 + Math.floor(i / 2) * 0.1, by = i === 2 ? 0.95 : 0.35;
      b.add("box", "std", "#E8D3B6", bx, by, bz, 0.8, 0.6, 0.6, 0.1 * i, 0, 0, pick);
      b.add("box", "std", PALETTE.butter, bx, by, bz, 0.82, 0.1, 0.62, 0.1 * i);
    }
  }

  function shellWalls(b, phase, signTitle) {
    const zb = SZ(BACK_WALL_Y);
    // 뒷벽 · 왼쪽 벽 (높게) / 앞·오른쪽 벽 (낮게 잘라 내부가 보이는 디오라마)
    b.add("box", "std", PALETTE.wall, 0, WALL_H / 2, zb - 0.25, 50.6, WALL_H, 0.5);
    b.add("box", "std", PALETTE.woodWarm, 0, 0.18, zb + 0.02, 50.4, 0.36, 0.06);
    b.add("box", "std", PALETTE.lavender, 0, WALL_H + 0.06, zb - 0.25, 50.8, 0.14, 0.62);
    b.add("box", "std", PALETTE.wall, -25.3, WALL_H / 2, (zb + 17.5) / 2, 0.5, WALL_H, 17.5 - zb + 0.5);
    b.add("box", "std", PALETTE.lavender, -25.3, WALL_H + 0.06, (zb + 17.5) / 2, 0.62, 0.14, 17.5 - zb + 0.6);
    b.add("box", "std", PALETTE.woodWarm, -25.03, 0.18, (zb + 17.5) / 2, 0.06, 0.36, 17.5 - zb);
    // 웨인스코팅(하부 패널) + 체어레일 + 세로 패널 줄눈 — 벽 재질 트림
    b.add("box", "std", "#F1E6F0", 0, 0.62, zb + 0.03, 50.4, 0.9, 0.04);
    b.add("box", "std", PALETTE.cream, 0, 1.09, zb + 0.06, 50.4, 0.07, 0.08);
    b.add("box", "std", "#F1E6F0", -25.02, 0.62, (zb + 17.5) / 2, 0.04, 0.9, 17.5 - zb);
    b.add("box", "std", PALETTE.cream, -24.99, 1.09, (zb + 17.5) / 2, 0.08, 0.07, 17.5 - zb);
    for (let x = -24; x <= 24; x += 2) b.add("box", "std", "#E6D6E8", x, 0.62, zb + 0.055, 0.05, 0.8, 0.02);
    for (let z = Math.ceil(zb) + 1; z <= 17; z += 2) b.add("box", "std", "#E6D6E8", -25.0, 0.62, z, 0.02, 0.8, 0.05);
    b.add("box", "std", PALETTE.cream, 0, WALL_H - 0.12, zb + 0.06, 50.4, 0.1, 0.1);
    // 벽 장식: 액자 포스터 · 벽시계 · 선반 (창문 사이)
    // 창문(x≈-20.6/-15.6/-10/8.75/14.4/19.5, 폭 3.4)·간판(±4.2)·배전반(12.5) 사이 빈 벽에만 배치
    const frames = [[-18.1, PALETTE.pink, PALETTE.mint], [-12.8, PALETTE.butter, PALETTE.lavender], [5.6, PALETTE.mint, PALETTE.pink], [16.95, PALETTE.lavender, PALETTE.butter], [23, PALETTE.pink, PALETTE.butter]];
    for (const [fx, a, c] of frames) {
      b.add("box", "std", PALETTE.woodDeep, fx, 1.95, zb + 0.06, 1.2, 1.5, 0.06);
      b.add("box", "std", a, fx, 1.95, zb + 0.1, 1.0, 1.3, 0.03);
      b.add("ball", "std", c, fx, 2.1, zb + 0.12, 0.46, 0.46, 0.06);
      b.add("box", "std", PALETTE.white, fx, 1.58, zb + 0.12, 0.64, 0.12, 0.02);
    }
    b.add("cyl", "std", PALETTE.white, -6.2, 2.1, zb + 0.08, 0.8, 0.08, 0.8, 0, Math.PI / 2);
    b.add("ring", "std", PALETTE.lavender, -6.2, 2.1, zb + 0.12, 0.84, 0.84, 0.84);
    b.add("box", "std", PALETTE.plum, -6.2, 2.2, zb + 0.14, 0.05, 0.26, 0.02);
    b.add("box", "std", PALETTE.plum, -6.12, 2.1, zb + 0.14, 0.2, 0.04, 0.02);
    for (const sx of [-24.85]) {
      for (const sz of [-6, 6]) {
        b.add("box", "std", PALETTE.woodWarm, sx + 0.2, 1.9, sz, 0.4, 0.06, 2.4);
        for (let i = 0; i < 5; i++) b.add("box", "std", [PALETTE.pink, PALETTE.mint, PALETTE.butter, PALETTE.lavender, "#9CC4E2"][i], sx + 0.2, 2.12, sz - 0.9 + i * 0.42, 0.26, 0.36 - (i % 2) * 0.08, 0.22);
      }
    }
    b.add("box", "std", PALETTE.wall, 25.3, 0.35, (zb + 17.5) / 2, 0.5, 0.7, 17.5 - zb + 0.5);
    b.add("box", "std", PALETTE.lavender, 25.3, 0.74, (zb + 17.5) / 2, 0.6, 0.1, 17.5 - zb + 0.6);
    // 앞벽 + 아치형 입구 (라벤더 프레임). 2층은 출입구 없이 막힌 앞벽
    if (signTitle === null) {
      b.add("box", "std", PALETTE.wall, 0, 0.35, 17.75, 51, 0.7, 0.5);
      b.add("box", "std", PALETTE.lavender, 0, 0.74, 17.75, 51, 0.1, 0.6);
    }
    const gap = signTitle === null ? 0 : 1.8;
    if (gap > 0) {
    b.add("box", "std", PALETTE.wall, (-25.5 - gap) / 2, 0.35, 17.75, 25.5 - gap, 0.7, 0.5);
    b.add("box", "std", PALETTE.wall, (25.5 + gap) / 2, 0.35, 17.75, 25.5 - gap, 0.7, 0.5);
    b.add("box", "std", PALETTE.lavender, (-25.5 - gap) / 2, 0.74, 17.75, 25.5 - gap, 0.1, 0.6);
    b.add("box", "std", PALETTE.lavender, (25.5 + gap) / 2, 0.74, 17.75, 25.5 - gap, 0.1, 0.6);
    b.add("box", "std", PALETTE.lavender, -gap, 1.1, 17.75, 0.3, 2.2, 0.5);
    b.add("box", "std", PALETTE.lavender, gap, 1.1, 17.75, 0.3, 2.2, 0.5);
    b.add("arch", "std", PALETTE.lavender, 0, 2.2, 17.75, gap * 2, gap * 1.4, 2.6);
    b.add("box", "std", PALETTE.pink, 0, 0.02, 18.6, 3.2, 0.04, 1.4);
    plant(b, -2.8, 18.7, 1.1, true);
    plant(b, 2.8, 18.7, 1.1, true);
    }
    // 창문 (반투명 유리 + 하늘색 패널)
    const sky = phase === "night" ? "#7C76B0" : phase === "dusk" ? "#F6C7A8" : PALETTE.sky;
    for (const wx of [44, 124, 214, 514, 604, 686]) {
      const cx = SX(wx + 26);
      b.add("box", "std", PALETTE.lavender, cx, 1.85, zb + 0.02, 3.4, 1.9, 0.12);
      b.add("box", "glow", sky, cx, 1.85, zb + 0.08, 3.0, 1.55, 0.04);
      b.add("box", "glass", "#FFFFFF", cx, 1.85, zb + 0.14, 3.0, 1.55, 0.03);
      b.add("box", "std", PALETTE.white, cx, 1.85, zb + 0.15, 0.08, 1.55, 0.05);
      b.add("box", "std", PALETTE.white, cx, 1.85, zb + 0.15, 3.0, 0.08, 0.05);
      b.add("box", "std", PALETTE.woodWarm, cx, 0.86, zb + 0.22, 3.5, 0.08, 0.36);
      plant(b, cx - 1.1, zb + 0.3, 0.45);
    }
    // 가랜드 전구 (뒷벽 상단)
    const bulbs = ["#F2A2B8", "#FFE082", "#9ED4B1", "#CBB6EB"];
    for (const [x0, x1] of [[-24, -7], [7, 24]]) {
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        b.add("ball", phase === "day" ? "std" : "glow", bulbs[i % 4], x0 + (x1 - x0) * t, 2.95 - Math.sin(t * Math.PI * 4) * 0.12, zb + 0.12, 0.16, 0.2, 0.16);
      }
    }
    // 간판 보드 (글자는 HTML 배지)
    b.add("box", "std", PALETTE.woodDeep, 0, 2.55, zb + 0.04, 8.4, 1.0, 0.16);
    b.add("box", "std", "#E2D6F5", 0, 2.55, zb + 0.13, 8.0, 0.8, 0.06);
    void signTitle;
  }

  function seatsAndZones(b, state, unlockedSet) {
    for (const zone of ZONES) {
      const { x, y, w, h } = zone.rect;
      const unlocked = unlockedSet.has(zone.id);
      const x0 = SX(x), x1 = SX(x + w), z0 = SZ(y), z1 = SZ(y + h);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (!unlocked) {
        const pick = { kind: "unlock-zone", zoneId: zone.id };
        fenceRun(b, x0 + 0.3, z0 + 0.3, x1 - 0.3, z0 + 0.3, null);
        fenceRun(b, x1 - 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3, null);
        fenceRun(b, x1 - 0.3, z1 - 0.3, x0 + 0.3, z1 - 0.3, null);
        fenceRun(b, x0 + 0.3, z1 - 0.3, x0 + 0.3, z0 + 0.3, null);
        constructionZone(b, zone, null);
        crate(b, x0 + 1.3, z0 + 1.4, 1);
        crate(b, x0 + 2.1, z0 + 1.2, 0.8);
        trafficCone(b, x1 - 1.3, z0 + 1.3);
        trafficCone(b, x0 + 1.3, z1 - 1.3);
        // 해금 안내 입간판 (클릭 = 해금 시도)
        const afford = state.gold >= zone.cost;
        b.add("box", "std", PALETTE.woodDeep, cx - 0.9, 0.6, cz, 0.12, 1.2, 0.12, 0, 0, 0, pick);
        b.add("box", "std", PALETTE.woodDeep, cx + 0.9, 0.6, cz, 0.12, 1.2, 0.12, 0, 0, 0, pick);
        b.add("box", "std", afford ? PALETTE.butter : PALETTE.cream, cx, 1.1, cz + 0.04, 2.4, 0.9, 0.12, 0, 0, 0, pick);
        continue;
      }
      // 낮은 파스텔 레일 칸막이 (각 변 가운데 3타일 출입구)
      const accent = ZONE_ACCENT[zone.id] || PALETTE.lavender;
      const rail = (ax, az, bx, bz) => {
        const len = Math.hypot(bx - ax, bz - az);
        const ry = Math.atan2(bx - ax, bz - az);
        const half = (len - 3) / 2;
        if (half <= 0.2) return;
        for (const [s0, s1] of [[0, half], [len - half, len]]) {
          const m0 = s0 / len, m1 = s1 / len;
          const mx = ax + (bx - ax) * (m0 + m1) / 2, mz = az + (bz - az) * (m0 + m1) / 2;
          b.add("box", "std", accent, mx, 0.25, mz, 0.18, 0.5, s1 - s0, ry);
          b.add("box", "std", PALETTE.cream, mx, 0.53, mz, 0.24, 0.06, s1 - s0, ry);
        }
        for (const t of [0, 1]) b.add("cyl6", "std", PALETTE.cream, ax + (bx - ax) * t, 0.35, az + (bz - az) * t, 0.22, 0.7, 0.22);
      };
      rail(x0 + 0.15, z0 + 0.15, x1 - 0.15, z0 + 0.15);
      rail(x1 - 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15);
      rail(x1 - 0.15, z1 - 0.15, x0 + 0.15, z1 - 0.15);
      rail(x0 + 0.15, z1 - 0.15, x0 + 0.15, z0 + 0.15);

      if (zone.id === "starter") {
        b.add("box", "std", "#B0CFB2", cx, 0.012, cz, (x1 - x0) - 1.4, 0.02, (z1 - z0) - 1.4);
        b.add("box", "std", "#E6F0DE", cx, 0.02, cz, (x1 - x0) - 1.8, 0.02, (z1 - z0) - 1.8);
        plant(b, x0 + 0.9, z1 - 0.9, 0.8);
        plant(b, x1 - 0.9, z1 - 0.9, 0.8);
      } else if (zone.id === "guild") {
        b.add("cyl6", "std", PALETTE.woodWarm, SX(298), 0.36, SZ(298), 4.2, 0.72, 3.8, Math.PI / 6);
        b.add("cyl6", "std", PALETTE.lavender, SX(298), 0.74, SZ(298), 4.4, 0.06, 4.0, Math.PI / 6);
      } else if (zone.id === "vip") {
        b.add("disc", "std", "#F7B5CA", SX(70), 0.02, SZ(440), 2.6, 0.03, 1.8);
        b.add("cyl5", "std", PALETTE.butter, SX(170), 0.02, SZ(440), 2.2, 0.03, 2.2);
        b.add("disc", "std", "#D9A57A", SX(120), 0.02, SZ(520), 2.2, 0.03, 1.2);
      } else if (zone.id === "island") {
        b.add("box", "std", PALETTE.lavender, SX(402), 0.4, SZ(136), 16, 0.06, 0.4);
      }

      const tier = state.zonePcTier?.[zone.id] || 1;
      const tint = TIER_TINT[Math.min(3, tier)] || PALETTE.lavender;
      for (const s of zone.seats) {
        const L = SEAT_LAYOUT.get(s.id);
        const pick = L.pick;
        const d = L.desk;
        // 우드 책상 + 파스텔 측판
        b.add("box", "std", PALETTE.woodWarm, d.x, 0.74, d.z, d.w * 0.96, 0.08, d.d * 0.9, 0, 0, 0, pick);
        for (const side of [-1, 1]) {
          b.add("box", "std", accent, d.x + L.rx * L.span * 0.44 * side, 0.36, d.z + L.rz * L.span * 0.44 * side, 0.08, 0.7, L.depth * 0.8, L.faceSeat, 0, 0, pick);
        }
        // 파스텔 파티션 (모니터 뒤)
        const pt = L.partition;
        b.add("box", "std", accent, pt.x, 0.95, pt.z, L.span * 0.95, 1.0, 0.08, L.faceSeat, 0, 0, pick);
        b.add("box", "std", PALETTE.cream, pt.x, 1.47, pt.z, L.span, 0.06, 0.12, L.faceSeat);
        // 모니터 베젤 + 받침
        const m = L.monitor;
        b.add("cyl6", "std", PALETTE.plum, m.x, 0.86, m.z, 0.12, 0.18, 0.12);
        b.add("box", "std", PALETTE.plum, m.x, 1.16, m.z, 1.0, 0.62, 0.07, L.faceSeat, 0, 0, pick);
        // 키보드
        b.add("box", "std", PALETTE.cream, d.x + L.dirX * L.depth * 0.25, 0.8, d.z + L.dirZ * L.depth * 0.25, 0.7, 0.03, 0.22, L.faceSeat);
        // 본체 (티어 컬러)
        b.add("box", "std", tint, L.tower.x, 0.3, L.tower.z, 0.3, 0.6, 0.55, L.faceSeat, 0, 0, pick);
        // 게이밍 의자 (책상을 바라봄)
        const c = L.chair;
        const backX = c.x + L.dirX * 0.3, backZ = c.z + L.dirZ * 0.3;
        b.add("cyl", "std", PALETTE.plum, c.x, 0.04, c.z, 0.62, 0.06, 0.62);
        b.add("cyl6", "std", PALETTE.plum, c.x, 0.22, c.z, 0.08, 0.36, 0.08);
        b.add("box", "std", tint, c.x, 0.44, c.z, 0.66, 0.14, 0.62, L.faceSeat, 0, 0, pick);
        b.add("box", "std", tint, backX, 0.86, backZ, 0.62, 0.78, 0.14, L.faceSeat, 0.1, 0, pick);
        b.add("box", "std", PALETTE.white, backX, 1.12, backZ + 0.001, 0.42, 0.14, 0.16, L.faceSeat, 0.1);
      }
    }
  }

  function lobbyProps(b, state) {
    const kp = KIOSK_POINT;
    kiosk(b, SX(kp.x), SZ(kp.y - 10), null);
    // 왼쪽 휴게 공간: 소파 + 커피 테이블 + 러그 + 화분
    sofa(b, SX(258), SZ(404), 2.6, PALETTE.mint);
    sofa(b, SX(312), SZ(404), 2.2, PALETTE.pink);
    coffeeTable(b, SX(286), SZ(430), PALETTE.lavender);
    plant(b, SX(224), SZ(404), 1, true);
    // 오락기 코너
    arcadeCab(b, SX(224), SZ(522), 0, PALETTE.pink);
    arcadeCab(b, SX(246), SZ(522), 0, PALETTE.lavender);
    vending(b, SX(270), SZ(522), 0, PALETTE.pink);
    b.add("box", "std", PALETTE.mint, SX(292), 0.5, SZ(524), 0.7, 1.0, 0.6);
    b.add("box", "glow", PALETTE.butter, SX(292), 0.75, SZ(524) + 0.31, 0.4, 0.2, 0.02);
    plant(b, SX(306), SZ(528), 0.8);
    // 오른쪽 대기 라운지
    sofa(b, SX(690), SZ(352), 3, PALETTE.lavender);
    coffeeTable(b, SX(690), SZ(378), PALETTE.pink);
    plant(b, SX(758), SZ(350), 1.2, true);
    // 매점 셀프바 (COUNTER_BOX 오른쪽)
    shelfRack(b, SX(660), SZ(458), 1.8, 0);
    shelfRack(b, SX(692), SZ(458), 1.8, 0, ["#F6C9A8", "#F4A7B9", PALETTE.butter]);
    b.add("box", "std", PALETTE.cream, SX(724), 0.5, SZ(456), 1.6, 1.0, 0.8);
    b.add("box", "std", PALETTE.plum, SX(722), 1.2, SZ(456), 1.0, 0.5, 0.6);
    b.add("box", "glow", "#FFE6A8", SX(722), 1.2, SZ(456) + 0.31, 0.6, 0.32, 0.02);
    b.add("cyl", "std", PALETTE.cream, SX(756), 0.55, SZ(458), 0.6, 1.1, 0.6);
    b.add("cyl", "glass", "#BFE6F5", SX(756), 1.35, SZ(458), 0.5, 0.6, 0.5);
    b.add("cyl", "std", PALETTE.lavender, SX(756), 0.5, SZ(496), 0.5, 1.0, 0.5);
    for (let i = 0; i < 3; i++) b.add("box", "std", [PALETTE.mint, PALETTE.butter, PALETTE.pink][i], SX(652) + i * 0.62, 0.35, SZ(512), 0.55, 0.7, 0.6);
    plant(b, SX(726), SZ(508), 1, true);

    // 매점 카운터 (라벤더) + 유리 냉장고 + 조리대 + 라면 진열대 + 펜던트 조명
    const cb = COUNTER_BOX;
    b.add("box", "std", "#F5EAF4", SX(cb.x + cb.w / 2), 0.012, SZ(cb.y + cb.h / 2), cb.w / TILE, 0.02, cb.h / TILE);
    glassFridge(b, SX(cb.x + 18), SZ(cb.y + 14), 0);
    b.add("box", "std", PALETTE.cream, SX(cb.x + 80), 0.48, SZ(cb.y + 12), 2.0, 0.96, 0.9);
    b.add("box", "std", "#DDE3EA", SX(cb.x + 72), 0.98, SZ(cb.y + 12), 0.7, 0.04, 0.6);
    b.add("box", "std", PALETTE.plum, SX(cb.x + 92), 0.98, SZ(cb.y + 12), 0.8, 0.04, 0.6);
    b.add("cyl", "std", "#E8B4A0", SX(cb.x + 92), 1.12, SZ(cb.y + 12), 0.42, 0.26, 0.42);
    shelfRack(b, SX(cb.x + 144), SZ(cb.y + 10), 2.0, 0, ["#F28B9B", "#F7D478", "#F6C9A8"]);
    plant(b, SX(cb.x + 168), SZ(cb.y + 20), 0.7);
    const counterPick = { kind: "counter" };
    b.add("box", "std", PALETTE.lavender, SX(cb.x + 96), 0.5, SZ(cb.y + 64), 9.6, 1.0, 0.9, 0, 0, 0, counterPick);
    b.add("box", "std", PALETTE.cream, SX(cb.x + 96), 1.04, SZ(cb.y + 64), 9.9, 0.08, 1.05, 0, 0, 0, counterPick);
    b.add("box", "std", "#B7A2D6", SX(cb.x + 96), 0.5, SZ(cb.y + 64) + 0.46, 9.5, 0.7, 0.02);
    // 라면 스토브 3구
    for (let i = 0; i < 3; i++) {
      b.add("cyl", "std", PALETTE.plum, SX(cb.x + 22) + i * 0.62, 1.1, SZ(cb.y + 62), 0.42, 0.04, 0.42);
      b.add("cyl", "std", "#F7A889", SX(cb.x + 22) + i * 0.62, 1.22, SZ(cb.y + 62), 0.36, 0.22, 0.36);
    }
    // POS 계산대
    b.add("box", "std", PALETTE.plum, SX(cb.x + 84), 1.26, SZ(cb.y + 62), 0.5, 0.36, 0.36, 0, 0, 0, counterPick);
    b.add("box", "glow", PALETTE.mint, SX(cb.x + 84), 1.32, SZ(cb.y + 62) + 0.19, 0.4, 0.22, 0.02);
    b.add("ball", "std", "#F6C9A8", SX(cb.x + 128), 1.2, SZ(cb.y + 62), 0.42, 0.24, 0.42);
    b.add("box", "std", "#F28B9B", SX(cb.x + 150), 1.16, SZ(cb.y + 62), 0.6, 0.16, 0.24);
    pendantLamp(b, SX(cb.x + 48), SZ(cb.y + 56));
    pendantLamp(b, SX(cb.x + 132), SZ(cb.y + 56));
    // 배전반 (뒷벽)
    b.add("box", "std", "#DCD3E6", SX(FUSEBOX_POINT.x), 1.5, SZ(BACK_WALL_Y) + 0.12, 0.8, 1.0, 0.2, 0, 0, 0, { kind: "fusebox" });
    b.add("box", "std", PALETTE.lavender, SX(FUSEBOX_POINT.x), 1.5, SZ(BACK_WALL_Y) + 0.23, 0.66, 0.84, 0.04, 0, 0, 0, { kind: "fusebox" });
    // 2층 계단
    if (isFloor2Unlocked(state)) stairs(b, 2);
  }

  function stairs(b, toFloor) {
    const sx = SX(STAIRS_POINT.x), sz = SZ(STAIRS_POINT.y);
    const pick = { kind: "stairs", toFloor };
    for (let st = 0; st < 4; st++) {
      const top = (st + 1) * 0.3;
      const z = sz + 0.6 - st * 0.42;
      b.add("box", "std", PALETTE.woodDeep, sx, top / 2, z, 1.96, top, 0.42, 0, 0, 0, pick);
      b.add("box", "std", st % 2 === 0 ? PALETTE.woodWarm : PALETTE.cream, sx, top + 0.02, z, 2.0, 0.05, 0.44, 0, 0, 0, pick);
    }
    b.add("box", "std", toFloor === 2 ? PALETTE.mint : PALETTE.lavender, sx - 1.05, 1.0, sz, 0.1, 0.1, 1.9, 0, 0.35);
    b.add("box", "std", toFloor === 2 ? PALETTE.mint : PALETTE.lavender, sx + 1.05, 1.0, sz, 0.1, 0.1, 1.9, 0, 0.35);
  }

  function placedFurniture(b, state) {
    for (const f of state.placedFurniture || []) {
      const def = FURNITURE_CATALOG.find((item) => item.id === f.itemId);
      if (!def) continue;
      const cx = SX((f.tx + def.w / 2) * TILE), cz = SZ((f.ty + def.h / 2) * TILE);
      furnitureModel(b, f.itemId, cx, cz, def.w, def.h);
    }
  }

  function floor2Static(b, state) {
    const f2 = state.floors?.[2] || { facilities: {} };
    floorTiles(b, (px, py) => {
      for (const def of FLOOR2_FACILITIES) {
        const r = def.rect;
        if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) {
          return (f2.facilities?.[def.id] || 0) > 0 ? [def.floorColor, def.floorColor] : LOCKED_FLOOR;
        }
      }
      return px >= 376 && px < 424 && py >= 62 && py < 506 ? ["#F7DDEB", "#F4E1EE"] : [PALETTE.woodWarm, "#EBD5BE"];
    });
    stairs(b, 1);
    for (const def of FLOOR2_FACILITIES) {
      const lv = f2.facilities?.[def.id] || 0;
      const { x, y, w, h } = def.rect;
      const x0 = SX(x), x1 = SX(x + w), z0 = SZ(y), z1 = SZ(y + h);
      const pick = { kind: "floor2-upgrade", facilityId: def.id };
      if (lv === 0) {
        fenceRun(b, x0 + 0.3, z0 + 0.3, x1 - 0.3, z0 + 0.3, null);
        fenceRun(b, x0 + 0.3, z1 - 0.3, x1 - 0.3, z1 - 0.3, null);
        crate(b, x0 + 1.4, z0 + 1.6, 1);
        crate(b, x1 - 1.4, z1 - 1.6, 0.9);
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        b.add("box", "std", PALETTE.woodDeep, cx - 0.9, 0.6, cz, 0.12, 1.2, 0.12, 0, 0, 0, pick);
        b.add("box", "std", PALETTE.woodDeep, cx + 0.9, 0.6, cz, 0.12, 1.2, 0.12, 0, 0, 0, pick);
        b.add("box", "std", state.gold >= facilityUpgradeCost(def, 0) ? PALETTE.butter : PALETTE.cream, cx, 1.1, cz + 0.04, 2.4, 0.9, 0.12, 0, 0, 0, pick);
        continue;
      }
      b.add("box", "std", def.accent, (x0 + x1) / 2, 0.25, z0 + 0.15, x1 - x0 - 0.2, 0.5, 0.2);
      const count = lv * 2;
      for (let m = 0; m < count; m++) {
        const mx = SX(x + 34 + (m % 3) * 92 + 22), mz = SZ(y + 36 + Math.floor(m / 3) * 62 + 24);
        // 설치된 기계는 클릭 대상이 아니다 (강화는 「강화」 배지에서만 — 실수로 골드가 나가지 않게)
        if (def.id === "gacha") {
          b.add("box", "std", def.accent, mx, 0.45, mz, 1.3, 0.9, 1.1);
          b.add("ball", "glass", "#FFFFFF", mx, 1.32, mz, 1.1, 1.0, 1.0);
          const caps = ["#F4C2D7", "#FFE082", "#BFE3C8", "#9EC3E0", "#E2D6F5", "#F7A889"];
          for (let i = 0; i < 6; i++) b.add("ball", "std", caps[i], mx - 0.25 + (i % 3) * 0.25, 1.1 + Math.floor(i / 3) * 0.24, mz + (i % 2 ? 0.15 : -0.12), 0.22, 0.22, 0.22);
          b.add("cyl", "std", PALETTE.butter, mx, 0.55, mz + 0.56, 0.22, 0.06, 0.22, 0, Math.PI / 2);
        } else if (def.id === "claw") {
          b.add("box", "std", def.accent, mx, 0.4, mz, 1.3, 0.8, 1.2);
          b.add("box", "glass", "#FFFFFF", mx, 1.3, mz, 1.24, 1.0, 1.14);
          b.add("box", "std", PALETTE.lavender, mx, 1.86, mz, 1.34, 0.14, 1.24);
          b.add("cyl", "std", PALETTE.plum, mx, 1.6, mz, 0.04, 0.4, 0.04);
          b.add("ball", "std", "#D9A57A", mx - 0.25, 0.95, mz, 0.36, 0.3, 0.3);
          b.add("ball", "std", PALETTE.pink, mx + 0.25, 0.95, mz + 0.1, 0.34, 0.3, 0.3);
        } else if (def.id === "arcade") {
          arcadeCab(b, mx, mz, 0, def.accent);
        } else {
          b.add("box", "std", "#C9B5E8", mx, 0.9, mz, 1.5, 1.8, 1.2);
          b.add("box", "glow", "#E2D6F5", mx, 1.15, mz + 0.61, 1.0, 0.6, 0.02);
          b.add("ball", "glow", "#FFE6A8", mx, 2.05, mz, 0.3, 0.3, 0.3);
        }
      }
    }
  }

  function rebuildStatic(state, phase, unlockedSet) {
    staticBatch.begin();
    const b = staticBatch;
    if (state.activeFloor === 2) {
      exterior(b, phase, -WALL_H);
      // 2층 아래 1층 외벽 (지면에서 2층 바닥까지)
      b.add("box", "std", "#F3E7EE", 0, -WALL_H / 2 - 0.2, (SZ(BACK_WALL_Y) + 17.5) / 2, 51, WALL_H - 0.3, 17.5 - SZ(BACK_WALL_Y) + 1);
      b.add("box", "std", PALETTE.lavender, 0, -0.32, 18.05, 51.2, 0.2, 0.3);
      floor2Static(b, state);
      shellWalls(b, phase, null);
    } else {
      exterior(b, phase, 0);
      const zoneAt = (px, py) => {
        for (const z of ZONES) {
          const r = z.rect;
          if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return z;
        }
        return null;
      };
      const cb = COUNTER_BOX;
      floorTiles(b, (px, py) => {
        const z = zoneAt(px, py);
        if (z) return unlockedSet.has(z.id) ? ZONE_FLOOR[z.id] : LOCKED_FLOOR;
        if (px >= cb.x && px < cb.x + cb.w && py >= cb.y && py < cb.y + cb.h) return ["#FBF3F8", "#F2E4EE"];
        return [PALETTE.woodWarm, "#EBD5BE"];
      });
      shellWalls(b, phase, state.shopName || "");
      seatsAndZones(b, state, unlockedSet);
      lobbyProps(b, state);
      placedFurniture(b, state);
    }
    staticBatch.end();
    layerStats.staticBuilds += 1;
  }

  // ── 이펙트 (3D 파티클) · 코인 비행 · 플로팅 숫자 ─────────────────────
  const particles = [];
  const FX_PRESETS = {
    coin: { n: 6, colors: [PALETTE.butter, "#FFE6A8"], geo: "cyl", up: 3.2, spread: 1.4, size: 0.22, life: 0.8, glow: false },
    heart: { n: 5, colors: ["#F7A8C0", PALETTE.pink], geo: "ball", up: 2.2, spread: 0.8, size: 0.24, life: 1.0, glow: false, float: true },
    clean: { n: 10, colors: [PALETTE.white, PALETTE.mint, "#E9F6FF"], geo: "ball", up: 1.6, spread: 1.6, size: 0.26, life: 0.7, glow: false },
    unlock: { n: 20, colors: [PALETTE.pink, PALETTE.butter, PALETTE.mint, PALETTE.lavender], geo: "box", up: 4.5, spread: 3, size: 0.2, life: 1.3, glow: false },
    steam: { n: 5, colors: [PALETTE.white, "#F3EEF8"], geo: "ball", up: 1.0, spread: 0.3, size: 0.3, life: 1.2, glow: false, float: true },
    alert: { n: 6, colors: ["#F28B6B", "#F7D478"], geo: "ball", up: 2.6, spread: 1.2, size: 0.2, life: 0.8, glow: true },
    sparkle: { n: 6, colors: ["#FFF1C8", PALETTE.white], geo: "ball", up: 2.0, spread: 1.0, size: 0.16, life: 0.8, glow: true },
  };
  function spawnFx(tag, worldX, worldY) {
    const p = FX_PRESETS[tag] || FX_PRESETS.sparkle;
    const x = SX(worldX), z = SZ(worldY);
    for (let i = 0; i < p.n; i++) {
      if (particles.length >= 180) particles.shift();
      const a = (i / p.n) * Math.PI * 2 + Math.random() * 0.6;
      const sp = p.spread * (0.4 + Math.random() * 0.6);
      particles.push({
        geo: p.geo, glow: p.glow, hex: p.colors[i % p.colors.length], float: Boolean(p.float),
        x, y: 1.2, z, vx: Math.cos(a) * sp, vy: p.up * (0.6 + Math.random() * 0.5), vz: Math.sin(a) * sp,
        age: 0, life: p.life * (0.8 + Math.random() * 0.4), size: p.size, spin: Math.random() * 6,
      });
    }
    return true;
  }
  function stepParticles(dt, b) {
    let w = 0;
    for (let i = 0; i < particles.length; i++) {
      const q = particles[i];
      q.age += dt;
      if (q.age >= q.life) continue;
      q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt;
      if (q.float) { q.vx *= 0.92; q.vz *= 0.92; q.vy *= 0.98; } else { q.vy -= 9 * dt; if (q.y < 0.1) { q.y = 0.1; q.vy *= -0.4; } }
      const s = q.size * (1 - q.age / q.life * 0.6);
      b.add(q.geo, q.glow ? "glow" : "std", q.hex, q.x, q.y, q.z, s, q.geo === "cyl" ? s * 0.3 : s, s, q.spin + q.age * 6, q.geo === "cyl" ? Math.PI / 2 : 0);
      particles[w++] = q;
    }
    particles.length = w;
  }

  let flyingCoins = [];
  const COIN_FLIGHT_MS = 540;
  function spawnKioskCoin(fromX, fromY, toX, toY, gold) {
    flyingCoins.push({ fromX, fromY, toX, toY, gold: Math.round(gold || 0), born: performance.now() });
    if (flyingCoins.length > 24) flyingCoins = flyingCoins.slice(-24);
  }
  function stepCoins(b, now) {
    if (!flyingCoins.length) return;
    let w = 0;
    for (let i = 0; i < flyingCoins.length; i++) {
      const fc = flyingCoins[i];
      const p = (now - fc.born) / COIN_FLIGHT_MS;
      if (p >= 1) {
        if (fc.gold > 0) spawnFloat(`+${fc.gold}G`, fc.toX, fc.toY - 6, { icon: "gold", kind: "gold" });
        spawnFx("coin", fc.toX, fc.toY);
        continue;
      }
      const e = 1 - (1 - p) * (1 - p);
      const x = SX(fc.fromX + (fc.toX - fc.fromX) * e), z = SZ(fc.fromY + (fc.toY - fc.fromY) * e);
      b.add("cyl", "std", PALETTE.butter, x, 1.4 + Math.sin(p * Math.PI) * 1.8, z, 0.36, 0.08, 0.36, p * 20, Math.PI / 2);
      flyingCoins[w++] = fc;
    }
    flyingCoins.length = w;
  }

  let floats = [];
  const FLOAT_MS = 1200;
  let floatSeq = 0;
  function spawnFloat(text, wx, wy, { icon = null, kind = "gold" } = {}) {
    const t = performance.now();
    const key = `${Math.round(wx / 8)}:${Math.round(wy / 8)}`;
    const m = /^\+(\d+)G$/.exec(text);
    if (m) {
      const prev = floats.find((f) => f.key === key && f.sum != null && t - f.born < 400);
      if (prev) { prev.sum += Number(m[1]); prev.text = `+${prev.sum}G`; prev.born = t; return; }
    }
    const lane = floats.filter((f) => f.key === key && t - f.born < FLOAT_MS).length;
    floats.push({ id: ++floatSeq, key, text, icon: icon && hasIcon(icon) ? icon : null, kind, x: wx, y: wy, lane: Math.min(2, lane), born: t, sum: m ? Number(m[1]) : null });
    if (floats.length > 40) floats = floats.slice(-40);
  }
  function drawFloats(now) {
    floats = floats.filter((f) => now - f.born < FLOAT_MS);
    for (const f of floats) {
      const p = (now - f.born) / FLOAT_MS;
      const rise = 34 * Math.min(1, p * 1.4) + f.lane * 22;
      const b = badge(`float:${f.id}`, `tv3-float is-${f.kind}`, `${ico(f.icon)}<span>${esc(f.text)}</span>`, SX(f.x), 1.8, SZ(f.y), { dy: -rise });
      b.el.style.opacity = p > 0.7 ? String(1 - (p - 0.7) / 0.3) : "1";
    }
  }

  // ── 동적 프레임 ─────────────────────────────────────────
  function bubbleList(state, unlockedSet) {
    const list = [];
    for (const zone of ZONES) {
      if (!unlockedSet.has(zone.id)) continue;
      for (const s of zone.seats) {
        const ss = state.seatStates[s.id];
        if (!ss) continue;
        let kind = null, caption = "";
        if (ss.need === "repair") kind = "repair";
        else if (ss.need === "order") {
          kind = ss.vip ? "vip" : "order";
          const rec = RECIPES.find((rc) => rc.id === ss.recipeId);
          caption = ss.vip ? "VIP" : (rec?.name?.split(" ")[0].slice(0, 4) || "주문");
        } else if (ss.dirty && !ss.occupantId) kind = "clean";
        if (!kind) continue;
        const cust = ss.occupantId ? state.customers?.find((c) => c.id === ss.occupantId) : null;
        list.push({ seatId: s.id, kind, caption, sat: cust?.sat ?? null, wx: s.x, wy: s.y });
      }
    }
    list.sort((a, b) => BUBBLE_PRIORITY[a.kind] - BUBBLE_PRIORITY[b.kind]);
    return list;
  }

  function bubbleHtml(bb) {
    const bar = bb.sat !== null && (bb.kind === "order" || bb.kind === "vip" || bb.kind === "repair")
      ? `<i class="tv3-patience" style="--p:${Math.max(4, Math.round(bb.sat))}%" data-low="${bb.sat < 40 ? 2 : bb.sat < 60 ? 1 : 0}"></i>` : "";
    return `${ico(BUBBLE_ICON[bb.kind] || "star", 2)}${bb.caption ? `<span>${esc(bb.caption)}</span>` : ""}${bar}`;
  }

  function drawBubbles(list, now) {
    const placed = [];
    const bob = Math.sin(now / 260) * 3;
    for (const bb of list) {
      const p = worldToScreen(bb.wx, bb.wy, 2.3);
      let dy = bob;
      for (let tries = 0; tries < 3; tries++) {
        if (!placed.some((q) => Math.abs(q.sx - p.sx) < 40 && Math.abs(q.sy - (p.sy + dy)) < 36)) break;
        dy -= 34;
      }
      placed.push({ sx: p.sx, sy: p.sy + dy });
      const click = bb.kind === "checkout" ? { kind: "checkout" } : bb.kind === "fusebox" ? { kind: "fusebox" } : { kind: "seat-task", seatId: bb.seatId };
      badge(`bubble:${bb.seatId || bb.kind}`, `tv3-bubble is-${bb.kind}`, bubbleHtml(bb), SX(bb.wx), bb.h ?? 2.3, SZ(bb.wy), { dy, click });
    }
  }

  function drawOffscreenMarkers(list) {
    const top = 112, bottom = camera.vh - 92;
    const used = { L: [], R: [] };
    for (const bb of list) {
      const p = worldToScreen(bb.wx, bb.wy, 2.3);
      const offL = p.sx < 4, offR = p.sx > camera.vw - 4;
      if (!offL && !offR) continue;
      const side = offL ? "L" : "R";
      let sy = Math.round(Math.max(top, Math.min(bottom, p.sy - 14)));
      while (used[side].some((u) => Math.abs(u - sy) < 40) && sy <= bottom) sy += 40;
      if (sy > bottom) continue;
      used[side].push(sy);
      const sx = offL ? 6 : camera.vw - 54;
      screenBadge(`edge:${bb.seatId || bb.kind}`, `tv3-edge is-${bb.kind}`, `${ico(offL ? "arrow_l" : "arrow_r")}${ico(BUBBLE_ICON[bb.kind])}`, sx, sy, { kind: "pan-to", wx: bb.wx, wy: bb.wy });
    }
  }

  function render(state, { buildItemId = null, hoverTile = null, now = performance.now(), showNoise = false, nearestInteractable = null } = {}) {
    if (disposed) return;
    const frameStart = performance.now();
    const dt = lastNow == null ? 1 / 60 : Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const t = now / 1000;
    resize();
    hitTargets = [];
    badgeFrame += 1;

    const hour = Math.floor(state.minutes / 60) % 24;
    const phase = hour >= 19 || hour < 6 ? "night" : hour >= 16 ? "dusk" : "day";
    const season = SEASONS[(state.seasonIndex || 0) % SEASONS.length].id;
    const floor = state.activeFloor === 2 ? 2 : 1;
    const unlockedSet = new Set(state.unlockedZones || ["starter"]);

    // 1) 정적 디오라마 (상태 키가 바뀔 때만 재구성)
    let affordBits = 0;
    ZONES.forEach((z, i) => { if (!unlockedSet.has(z.id) && state.gold >= z.cost) affordBits |= 1 << i; });
    const f2 = state.floors?.[2];
    const f2Key = floor === 2 ? FLOOR2_FACILITIES.map((d) => `${d.id}${f2?.facilities?.[d.id] || 0}${state.gold >= facilityUpgradeCost(d, 0) ? "a" : ""}`).join("") : "";
    const furnKey = (state.placedFurniture || []).map((f) => `${f.itemId}@${f.tx},${f.ty}`).join(";");
    const tierKey = ZONES.map((z) => state.zonePcTier?.[z.id] || 1).join("");
    const key = `${floor}|${phase}|${[...unlockedSet].sort().join(",")}|${affordBits}|${tierKey}|${furnKey}|${f2Key}|${isFloor2Unlocked(state) ? 1 : 0}`;
    if (key !== staticKey) { staticKey = key; rebuildStatic(state, phase, unlockedSet); }

    // 2) 조명 · 하늘 (낮 / 노을 / 밤 / 정전)
    const blackout = Boolean(state.blackout);
    if (blackout) {
      scene.background.set("#3A3550");
      sun.intensity = 0.12; hemi.intensity = 0.22;
    } else if (phase === "night") {
      scene.background.set("#5A5480");
      sun.color.set("#C9C2F0"); sun.intensity = 0.5;
      hemi.color.set("#D9D0F5"); hemi.groundColor.set("#9C8CC0"); hemi.intensity = 0.62;
    } else if (phase === "dusk") {
      scene.background.set("#F3D9D4");
      sun.color.set("#FFD2B0"); sun.intensity = 1.05;
      hemi.color.set("#FFF1E6"); hemi.groundColor.set("#D7C4E2"); hemi.intensity = 0.85;
    } else {
      scene.background.set("#EFE6F2");
      sun.color.set(0xfff3e0); sun.intensity = 1.35;
      hemi.color.set(0xfffdf8); hemi.groundColor.set(0xd7c4e2); hemi.intensity = 0.95;
    }
    fill.intensity = blackout ? 0.05 : phase === "night" ? 0.22 : 0.42;
    pendant.intensity = floor === 1 ? (blackout ? 0 : phase === "night" ? 2.4 : phase === "dusk" ? 1.2 : 0.5) : 0;

    // 3) 카메라: 사장님 추적 Lerp + 부드러운 줌
    const boss = state.boss;
    const bossMoving = Boolean(boss.movingUntil && now < boss.movingUntil) || (boss.path?.length > 0) || Math.hypot(boss.targetX - boss.x, boss.targetY - boss.y) > 2;
    if (!camera.centered) {
      camera.target.x = SX(boss.x); camera.target.z = SZ(boss.y); camera.centered = true;
    } else if (camera.followBoss || bossMoving) {
      if (bossMoving) camera.followBoss = true;
      const k = 1 - Math.exp(-8.5 * dt);
      camera.target.x += (SX(boss.x) - camera.target.x) * k;
      camera.target.z += (SZ(boss.y) - camera.target.z) * k;
    }
    clampTarget();
    camera.zoom += (camera.zoomGoal - camera.zoom) * (1 - Math.exp(-12 * dt));
    applyCamera();

    // 4) 동적 배치 (캐릭터 · 모니터 화면 · LED · 파티클 · 고스트 표시)
    const b = dynBatch;
    b.begin();
    if (floor === 1) {
      for (const zone of ZONES) {
        if (!unlockedSet.has(zone.id)) continue;
        for (const s of zone.seats) {
          const L = SEAT_LAYOUT.get(s.id);
          const ss = state.seatStates[s.id];
          let screen = "#C9D6E6";
          if (blackout) screen = "#5E5370";
          else if (ss?.need === "repair") screen = Math.floor(now / 300) % 2 ? "#8FB4F2" : "#B8D0FA";
          else if (ss?.occupantId) screen = ["#BFE6F5", "#CFF2E4", "#F9D9E6", "#FFF0C2"][(s.id.charCodeAt(3) + Math.floor(now / 900)) % 4];
          else if (phase === "night") screen = "#8C86B8";
          b.add("box", "glow", screen, L.screen.x, 1.16, L.screen.z, 0.86, 0.5, 0.02, L.faceSeat, 0, 0, L.pick);
          b.add("box", "glow", ss?.occupantId && !blackout ? PALETTE.mint : "#E9E1F2", L.led.x, 0.48, L.led.z, 0.08, 0.08, 0.02, L.faceSeat);
          if (ss?.dirty && !ss.occupantId) {
            // 월드 안 신호: 쏟은 얼룩 · 컵 · 과자 봉지 · 부스러기
            b.add("disc", "std", "#D8C6A8", L.chair.x + 0.3, 0.02, L.chair.z + 0.2, 0.62, 0.02, 0.44);
            b.add("cyl", "std", PALETTE.white, L.desk.x + L.rx * 0.45, 0.9, L.desk.z + L.rz * 0.45, 0.14, 0.2, 0.14);
            b.add("box", "std", "#F28B9B", L.desk.x - L.rx * 0.3, 0.82, L.desk.z - L.rz * 0.3, 0.22, 0.05, 0.16, 0.4, 0.2);
            for (let k = 0; k < 4; k++) b.add("box", "std", "#E8B4A0", L.chair.x - 0.2 + k * 0.17, 0.02, L.chair.z + 0.35 - (k % 2) * 0.2, 0.06, 0.03, 0.06, k);
          }
          if (ss?.need === "repair" && !blackout) {
            // 고장 PC: 본체 위로 연기 + 깜빡이는 스파크
            for (let k = 0; k < 3; k++) {
              const ph = (t * 0.7 + k / 3) % 1;
              b.add("ball", "std", "#D9D2E0", L.tower.x, 0.7 + ph * 1.2, L.tower.z, 0.22 + ph * 0.3, 0.2 + ph * 0.25, 0.22 + ph * 0.3, ph * 3);
            }
            if (Math.floor(now / 140) % 3 === 0) b.add("cone", "glow", "#FFD166", L.tower.x + 0.1, 0.72, L.tower.z, 0.14, 0.22, 0.14, t * 9, 0.6);
          }
        }
      }
      // 배전반 LED (정전 시 점멸)
      const blink = Math.floor(now / 280) % 2 === 0;
      b.add("ball", "glow", blackout ? (blink ? "#F28B6B" : "#F7D478") : PALETTE.mint, SX(FUSEBOX_POINT.x) + 0.24, 1.82, SZ(BACK_WALL_Y) + 0.28, 0.12, 0.12, 0.06);
    }

    // 캐릭터: 사장님 (토끼) · 알바 · 손님
    if (bossPose?.pending && !bossMoving) bossPose = { name: bossPose.name, until: now + 1000 };
    if (bossPose && !bossPose.pending && now > bossPose.until) bossPose = null;
    const catBoss = bossSkin(state) === "cat";
    const bossLook = lookForAvatar(state.avatar, "boss", catBoss);
    const bossYaw = DIR_YAW[boss.dir] ?? 0;
    const bossTool = bossPose?.name === "serve_clean" ? "broom" : null;
    const carrying = boss.carryingRecipeId ? RECIPES.find((r) => r.id === boss.carryingRecipeId) : null;
    b.add("ring", "ghost", "#9ED4B1", SX(boss.x), 0.04, SZ(boss.y), 1.2, 1.2, 1.2, 0, Math.PI / 2);
    addCharacter(b, bossLook, SX(boss.x), SZ(boss.y), bossYaw, bossMoving ? "walk" : "idle", t, {
      tool: carrying ? "tray" : bossTool, swing: Boolean(bossTool), trayHex: "#F6C9A8", scale: 1.15,
    });
    const ownerLabel = (state.ownerName || "").trim() || "사장님";
    badge("name:boss", "tv3-name is-boss", `${carrying ? ico(carrying.cookIcon || "bowl") : ""}<span>${esc(ownerLabel)}</span>`, SX(boss.x), 0, SZ(boss.y), { dy: 22 });
    if (blackout) { torch.position.set(SX(boss.x), 2.2, SZ(boss.y)); torch.intensity = 5; } else torch.intensity = 0;

    if (floor === 1) {
      for (const stf of state.staffEntities || []) {
        const mgmt = state.staffMgmt?.[stf.type];
        if (mgmt?.offDay === state.day) continue;
        const meta = STAFF_SPECIES[stf.type] || STAFF_SPECIES.dog_manager;
        const moving = Boolean(stf.targetSeatId || stf.patrolTarget);
        const look = staffLooks[stf.type] || (staffLooks[stf.type] = lookForStaff(stf.type));
        const tool = stf.type === "bear_cleaner" ? "broom" : stf.type === "cat_server" && moving ? "tray" : null;
        addCharacter(b, look, SX(stf.x), SZ(stf.y), DIR_YAW[stf.dir] ?? 0, moving ? "walk" : "idle", t + stf.x * 0.01, { tool, swing: stf.type === "bear_cleaner" && !moving, scale: 0.92 });
        const fatigue = mgmt?.fatigue || 0;
        const bar = fatigue >= 40 ? `<i class="tv3-fatigue" style="--p:${Math.round(fatigue)}%" data-low="${fatigue >= 90 ? 2 : fatigue >= 70 ? 1 : 0}"></i>` : "";
        badge(`name:${stf.type}`, "tv3-name", `<span>${meta.tag}</span>${bar}`, SX(stf.x), 0, SZ(stf.y), { dy: 20 });
      }

      (state.customers || []).forEach((c, idx) => {
        const look = lookForAvatar(c.avatar, "customer");
        const pick = { kind: "npc", data: c };
        if (c.state === "sitting" && SEAT_LAYOUT.has(c.seatId)) {
          const L = SEAT_LAYOUT.get(c.seatId);
          addCharacter(b, look, L.chair.x, L.chair.z, L.faceDesk, "sit", t + idx, { pick, scale: 0.9 });
          const ss = state.seatStates?.[c.seatId];
          if (!ss?.need) {
            const sat = c.sat ?? 70;
            if (sat >= 80 && (Math.floor(now / 1200) + idx) % 3 === 0) badge(`mood:${c.id}`, "tv3-mood", ico("sparkle"), L.chair.x, 2.1, L.chair.z);
            else if (sat < 48) badge(`mood:${c.id}`, "tv3-mood is-sweat", `<i class="tv3-drop"></i>`, L.chair.x, 2.1, L.chair.z, { dy: Math.floor(now / 320 + idx) % 2 });
          }
        } else {
          const moving = c.state !== "checkout_wait";
          addCharacter(b, look, SX(c.x), SZ(c.y), DIR_YAW[c.dir] ?? 0, moving ? "walk" : "idle", t + idx * 0.37, { pick, scale: 0.9 });
        }
      });
    } else {
      for (const g of f2?.guests || []) {
        addCharacter(b, lookForAvatar(g.avatar || "300545", "customer"), SX(g.x), SZ(g.y), DIR_YAW[g.dir] ?? 0, g.wait > 0 ? "idle" : "walk", t + g.x * 0.01, { scale: 0.9 });
      }
    }

    // 배치 모드: 격자 + 미리보기
    if (buildItemId && floor === 1) {
      for (let tx = 2; tx <= GRID_COLS - 2; tx += 2) b.add("box", "ghost", "#8F79B8", SX(tx * TILE), 0.04, (SZ(4 * TILE) + SZ((GRID_ROWS - 2) * TILE)) / 2, 0.07, 0.01, (GRID_ROWS - 6), 0);
      for (let ty = 4; ty <= GRID_ROWS - 2; ty += 2) b.add("box", "ghost", "#8F79B8", 0, 0.04, SZ(ty * TILE), GRID_COLS - 4, 0.01, 0.07);
      if (hoverTile) {
        const def = FURNITURE_CATALOG.find((f) => f.id === buildItemId);
        const valid = canPlaceFurniture(state, buildItemId, hoverTile.tx, hoverTile.ty);
        const w = def?.w || 1, h = def?.h || 1;
        const cx = SX((hoverTile.tx + w / 2) * TILE), cz = SZ((hoverTile.ty + h / 2) * TILE);
        b.add("box", "ghost", valid ? "#84C99B" : "#EB7680", cx, 0.05, cz, w, 0.06, h);
        if (valid) furnitureModel(b, buildItemId, cx, cz, w, h, "ghost");
      }
    }

    // 단체 예약석 · 소음 히트맵
    const evFx = eventEffects(state);
    if (floor === 1 && evFx.reservedZone) {
      const z = ZONES.find((zz) => zz.id === evFx.reservedZone);
      if (z) {
        const r = z.rect;
        const x0 = SX(r.x), x1 = SX(r.x + r.w), z0 = SZ(r.y), z1 = SZ(r.y + r.h);
        for (const [x, zz, w, d] of [[(x0 + x1) / 2, z0 + 0.2, x1 - x0, 0.12], [(x0 + x1) / 2, z1 - 0.2, x1 - x0, 0.12], [x0 + 0.2, (z0 + z1) / 2, 0.12, z1 - z0], [x1 - 0.2, (z0 + z1) / 2, 0.12, z1 - z0]]) {
          b.add("box", "ghost", PALETTE.butter, x, 0.06, zz, w, 0.04, d);
        }
        badge("reserved", "tv3-label is-gold", "<span>단체 예약석 (19시)</span>", (x0 + x1) / 2, 1.2, z0 + 0.6);
      }
    }
    if (floor === 1 && (showNoise || buildItemId)) {
      const noise = computeNoise(state);
      for (const z of ZONES) {
        const n = noise[z.id];
        if (!n) continue;
        const r = z.rect;
        b.add("box", "ghost", n.excess > 0 ? "#F28B80" : "#9ED4B1", SX(r.x + r.w / 2), 0.08, SZ(r.y + r.h / 2), r.w / TILE - 0.4, 0.02, r.h / TILE - 0.4);
        badge(`noise:${z.id}`, `tv3-label ${n.excess > 0 ? "is-warn" : "is-calm"}`, `<span>${n.excess > 0 ? `소음 ${n.felt.toFixed(1)} / 허용 ${n.tol}` : `조용함 ${n.felt.toFixed(1)} / ${n.tol}`}</span>`, SX(r.x + r.w / 2), 0.2, SZ(r.y + r.h - 12));
        for (const src of n.sources) {
          if (src.amount < 1) continue;
          const o = ZONES.find((zz) => zz.id === src.from);
          if (!o) continue;
          const ax = SX(o.rect.x + o.rect.w / 2), az = SZ(o.rect.y + o.rect.h / 2);
          const bx = SX(r.x + r.w / 2), bz = SZ(r.y + r.h / 2);
          b.add("box", "ghost", "#F28B80", (ax + bx) / 2, 0.12, (az + bz) / 2, Math.min(0.3, 0.08 + src.amount * 0.04), 0.03, Math.hypot(bx - ax, bz - az), Math.atan2(bx - ax, bz - az));
        }
      }
    }

    // 계절 파티클 (봄 꽃잎 · 여름 반딧불 · 가을 낙엽 · 겨울 눈)
    const sp = { spring: ["#F7B5CA", "#FDE0EA"], summer: ["#FFEA8A", "#FFF4B8"], autumn: ["#E8A06E", "#E3876F"], winter: [PALETTE.white, "#E8EEF7"] }[season];
    for (let i = 0; i < 22; i++) {
      const fall = season === "summer" ? 0 : (t * (0.6 + (i % 4) * 0.2) + i * 1.7) % 4.5;
      const x = -24 + ((i * 7.3 + Math.sin(t * 0.5 + i) * 1.5) % 48 + 48) % 48;
      const z = SZ(BACK_WALL_Y) + 1 + ((i * 5.1) % 30);
      const y = season === "summer" ? 1.2 + Math.sin(t * 1.3 + i) * 0.5 : 4.5 - fall;
      b.add(season === "summer" ? "ball" : "box", season === "summer" ? "glow" : "std", sp[i % 2], x, y, z, 0.12, season === "summer" ? 0.12 : 0.03, 0.12, t + i, t * 0.7 + i);
    }

    // 상호작용 하이라이트 링 · 조리 대기 표시
    if (nearestInteractable && !buildItemId) {
      const pulse = 1 + Math.sin(now / 180) * 0.08;
      b.add("ring", "ghost", PALETTE.butter, SX(nearestInteractable.x), 0.05, SZ(nearestInteractable.y), 1.5 * pulse, 1.5 * pulse, 1.5 * pulse, 0, Math.PI / 2);
      badge("interact", "tv3-key", "<b>E</b>", SX(nearestInteractable.x), 2.4, SZ(nearestInteractable.y), { dy: -18 });
    }
    const bubbles = floor === 1 ? bubbleList(state, unlockedSet) : [];
    if (floor === 1 && bubbles.some((bb) => bb.kind === "order" || bb.kind === "vip") && !buildItemId) {
      const cb = COUNTER_BOX;
      const blink = Math.floor(now / 260) % 2 === 0;
      b.add("box", "ghost", blink ? "#FFE082" : "#FFD166", SX(cb.x + 40), 1.3, SZ(cb.y + 62), 2.2, 0.06, 1.1);
      badge("cook", "tv3-label is-gold", `${ico("pan")}<span>조리</span>`, SX(cb.x + 40), 1.6, SZ(cb.y + 62), { dy: Math.sin(now / 190) * 3 });
    }

    stepParticles(dt, b);
    stepCoins(b, performance.now());
    b.end();

    // 5) HTML 배지: 간판 · 존 해금 · 말풍선 · 2층 시설
    const zb = SZ(BACK_WALL_Y);
    if (floor === 1) {
      badge("sign", "tv3-sign", `<span>${esc(state.shopName || "길모퉁이 PC방")}</span>`, 0, 3.0, zb + 0.2);
      badge("snack", "tv3-label is-gold", "<span>매점 · SNACK</span>", SX(COUNTER_BOX.x + 124), 2.6, SZ(COUNTER_BOX.y));
      for (const zone of ZONES) {
        if (unlockedSet.has(zone.id)) continue;
        const r = zone.rect;
        const afford = state.gold >= zone.cost;
        badge(`unlock:${zone.id}`, `tv3-unlock${afford ? " is-afford" : ""}`, `${ico("lock")}<b>${esc(zone.name)}</b><em>${zone.cost.toLocaleString("ko-KR")} G</em>`, SX(r.x + r.w / 2), 1.7, SZ(r.y + r.h / 2), { click: { kind: "unlock-zone", zoneId: zone.id } });
      }
      if (isFloor2Unlocked(state)) badge("stairs", "tv3-label is-gold", "<span>2F 계단</span>", SX(STAIRS_POINT.x), 1.9, SZ(STAIRS_POINT.y), { click: { kind: "stairs", toFloor: 2 } });
      if (state.counterQueue?.length > 0 && !hasAutoCheckout(state)) {
        const q = state.counterQueue.length;
        bubbles.push({ seatId: null, kind: "checkout", caption: q > 1 ? `정산×${q}` : "정산", sat: null, wx: COUNTER_CHECKOUT_POINT.x, wy: COUNTER_CHECKOUT_POINT.y, h: 2.2 });
      }
      if (blackout) bubbles.push({ seatId: null, kind: "fusebox", caption: "정전 복구!", sat: null, wx: FUSEBOX_POINT.x, wy: BACK_WALL_Y + 6, h: 2.6 });
      drawBubbles(bubbles, now);
      drawOffscreenMarkers(bubbles);
    } else {
      badge("sign2", "tv3-sign", "<span>2F 복합 놀이공간</span>", 0, 3.0, zb + 0.2);
      badge("stairs", "tv3-label is-mint", "<span>1F PC방으로</span>", SX(STAIRS_POINT.x), 1.9, SZ(STAIRS_POINT.y), { click: { kind: "stairs", toFloor: 1 } });
      for (const def of FLOOR2_FACILITIES) {
        const lv = f2?.facilities?.[def.id] || 0;
        const r = def.rect;
        const cx = SX(r.x + r.w / 2), cz = SZ(r.y + r.h / 2);
        if (lv === 0) {
          const cost = facilityUpgradeCost(def, 0);
          badge(`f2:${def.id}`, `tv3-unlock${state.gold >= cost ? " is-afford" : ""}`, `${ico("hammer")}<b>${esc(def.name)} 설치</b><em>${cost.toLocaleString("ko-KR")} G · ${esc(def.subtitle)}</em>`, cx, 1.7, cz, { click: { kind: "floor2-upgrade", facilityId: def.id } });
        } else {
          badge(`f2:${def.id}`, "tv3-label", `<span>${esc(def.name)} Lv.${lv}</span>`, cx, 2.6, SZ(r.y + 10));
          if (lv < def.maxLv) {
            const next = facilityUpgradeCost(def, lv);
            badge(`f2up:${def.id}`, `tv3-label ${state.gold >= next ? "is-gold" : ""}`, `${ico("hammer")}<span>강화 ${next}G</span>`, cx, 0.4, SZ(r.y + r.h - 10), { click: { kind: "floor2-upgrade", facilityId: def.id } });
          }
        }
      }
      const pend = Math.floor(f2?.pendingGold || 0);
      if (pend >= 5) badge("f2collect", "tv3-bubble is-checkout", `${ico("gold", 2)}<span>+${Math.round(pend * 1.2)}G 수거</span>`, 0, 1.6, SZ(264), { dy: Math.sin(now / 260) * 3, click: { kind: "floor2-collect" } });
    }
    drawFloats(performance.now());
    sweepBadges();

    gl.render(scene, cam);

    const elapsed = performance.now() - frameStart;
    layerStats.frames += 1;
    layerStats.lastFrameMs = Number(elapsed.toFixed(3));
    const n = Math.min(layerStats.frames, 60);
    layerStats.avgFrameMs = Number(((layerStats.avgFrameMs * (n - 1) + elapsed) / n).toFixed(3));
    layerStats.drawCalls = gl.info.render.calls;
    layerStats.triangles = gl.info.render.triangles;
  }

  function queueBossPose(name) {
    bossPose = { name, pending: true };
  }

  /** 클릭/터치 판정: ① HTML 배지 ② Raycaster 로 3D 메시(userData 피킹 정보) */
  let lastState = null;
  const renderWithState = (state, opts) => { lastState = state; render(state, opts); };

  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    for (let i = hitTargets.length - 1; i >= 0; i--) {
      const h = hitTargets[i];
      if (sx >= h.x && sx <= h.x + h.w && sy >= h.y && sy <= h.y + h.h) return h;
    }
    _ndc.set((sx / camera.vw) * 2 - 1, -(sy / camera.vh) * 2 + 1);
    raycaster.setFromCamera(_ndc, cam);
    pickList.length = 0;
    staticBatch.pickables(pickList);
    dynBatch.pickables(pickList);
    const hits = raycaster.intersectObjects(pickList, false);
    const state = lastState;
    for (const hit of hits) {
      const part = hit.object.userData.part;
      const pick = part?.picks[hit.instanceId];
      if (!pick) continue;
      if (pick.kind === "seat") {
        const ss = state?.seatStates?.[pick.seatId];
        if (ss?.need || (ss?.dirty && !ss?.occupantId)) return { kind: "seat-task", seatId: pick.seatId };
        if (ss?.occupantId) {
          const c = state.customers?.find((cc) => cc.id === ss.occupantId);
          if (c) return { kind: "npc", data: c };
        }
        continue;
      }
      if (pick.kind === "counter") {
        if (state?.counterQueue?.length > 0 && !hasAutoCheckout(state)) return { kind: "checkout" };
        continue;
      }
      if (pick.kind === "fusebox") {
        if (state?.blackout) return { kind: "fusebox" };
        continue;
      }
      return pick;
    }
    return null;
  }

  function drawBossPortrait() {
    return false; // HUD 초상화는 avatar-sprites 의 렌더러가 그린다
  }

  /**
   * QA 계측 (threejs-qa-release 인스펙터와 같은 지표). 호출할 때만 한 프레임을 다시 그려 픽셀을 읽는다.
   * colorEntropyBits · dominantColorShare · edgeDensity · luminance{p5,p95,contrast} + renderBudget
   */
  function sampleCanvas() {
    gl.render(scene, cam);
    const ctx = gl.getContext();
    const w = ctx.drawingBufferWidth, h = ctx.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
    const hist = new Map();
    const lum = new Float32Array(w * h);
    for (let i = 0, j = 0; i < px.length; i += 4, j++) {
      const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
      hist.set(key, (hist.get(key) || 0) + 1);
      lum[j] = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
    }
    const n = w * h;
    let entropy = 0, dominant = 0;
    for (const c of hist.values()) { const p = c / n; entropy -= p * Math.log2(p); dominant = Math.max(dominant, p); }
    let edges = 0, samples = 0;
    for (let y = 1; y < h - 1; y += 2) {
      for (let x = 1; x < w - 1; x += 2) {
        const i = y * w + x;
        const g = Math.abs(lum[i + 1] - lum[i - 1]) + Math.abs(lum[i + w] - lum[i - w]);
        if (g > 48) edges++;
        samples++;
      }
    }
    const sorted = Array.from(lum).sort((a, b) => a - b);
    const p5 = sorted[Math.floor(n * 0.05)], p95 = sorted[Math.floor(n * 0.95)];
    return {
      size: [w, h],
      colorEntropyBits: Number(entropy.toFixed(2)),
      dominantColorShare: Number(dominant.toFixed(3)),
      edgeDensity: Number((edges / samples).toFixed(4)),
      luminance: { p5: Math.round(p5), p95: Math.round(p95), contrast: Math.round(p95 - p5) },
      renderBudget: {
        calls: gl.info.render.calls, triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries, textures: gl.info.memory.textures,
        shadowCasters: 1, shadowMap: sun.shadow.mapSize.x, dprCap: MAX_PIXEL_RATIO, postPasses: 0,
      },
    };
  }
  if (typeof window !== "undefined") window.__THREE_GAME_DIAGNOSTICS__ = { sampleCanvas, stats: () => ({ ...layerStats }) };

  function onContextLost(e) { e.preventDefault(); staticKey = ""; }
  function onContextRestored() { staticKey = ""; }
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  /** 언마운트: geometry · material · InstancedMesh · renderer 해제 */
  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    staticBatch.dispose();
    dynBatch.dispose();
    sun.shadow.map?.dispose();
    disposeShared();
    gl.renderLists.dispose();
    gl.dispose();
    overlay.remove();
    badges.clear();
  }

  resize();
  applyCamera();

  return {
    camera,
    resetSmartCamera,
    setCameraMode,
    getCameraInfo,
    panBy,
    rotateBy,
    stepZoom,
    zoomAt,
    endZoomGesture,
    centerOn,
    spawnFloat,
    spawnKioskCoin,
    screenToWorld,
    worldToScreen,
    render: renderWithState,
    hitTest,
    spawnFx,
    preloadFx: () => {},
    queueBossPose,
    drawBossPortrait,
    dispose,
    getLayerStats: () => ({ ...layerStats, badges: badges.size, particles: particles.length }),
  };
}
