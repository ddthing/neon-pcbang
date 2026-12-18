// 길모퉁이 PC방 타이쿤 — NDS Soft Low-Poly Plushie 3D 아이소메트릭 디오라마 렌더러 (Three.js)
// 게임 로직(경제·매점·직원·옷장·미션·업적·존 해금)은 전혀 건드리지 않고 state 를 읽어 그리기만 한다.
// tycoon-v2.js 가 쓰는 API(render / hitTest / screenToWorld / panBy / stepZoom / zoomAt / centerOn …)는 기존과 동일.
//
// 아트 바이블 (NDS Soft Low-Poly Plushie):
// - 모든 캐릭터는 1.5~2등신 SD 봉제인형 비율(만두형 머리 + 배형 몸통 + 짧은 콩알 팔다리)
// - 전용 매트 셰이더(createNdsMatteMaterial: Half-Lambert wrap + 수직 AO + 미세 패브릭 림라이트)만 사용
//   (기본 PBR 광택·각진 flat shading·순흑 그림자 금지)
// - 눈·코·입·볼터치는 3D 도형 대신 256×256 CanvasTexture 얼굴 텍스처로 그려 머리 중앙 약간 아래에 배치
// - 실시간 하드 섀도우 대신 부드러운 원형 그라데이션 접지 그림자 디스크 사용
//
// 성능 수칙 (모바일 60fps):
// - 픽셀 비율 상한 MAX_PIXEL_RATIO(1.5)
// - 지오메트리·머티리얼·텍스처는 shared() 에서 한 번만 생성·재사용, 반복 오브젝트는 전부 InstancedMesh
// - 프레임 루프 안에서는 THREE 객체를 새로 만들지 않는다 (_tmp 재사용)
// - 화면 글자는 캔버스가 아니라 3D 좌표에 붙인 HTML 배지 오버레이(.tv3-*)로 그린다
// - dispose() 에서 geometry / material / texture / InstancedMesh / renderer 를 모두 해제한다
import * as THREE from "./vendor/three/three.min.js";
import { AVATAR_WARDROBE, normalizeAvatarCode } from "./tycoon-wardrobe.mjs";
import { drawOutfitFabricAtlas, drawBodyDetailLayer, drawPawDetailLayer, drawFaceDetailLayer, outfitFabricIndex, FABRIC_CLOTH_REPEAT, FABRIC_MOTIF_SPAN } from "./tycoon-fabric.mjs";
import {
  WORLD_W, WORLD_H, TILE, GRID_COLS, GRID_ROWS, COUNTER_BOX, COUNTER_CHECKOUT_POINT, KIOSK_POINT,
  ZONES, FURNITURE_CATALOG, RECIPES, SEASONS, bossSkin, hasAutoCheckout,
  STAIRS_POINT, FUSEBOX_POINT, FLOOR2_FACILITIES, isFloor2Unlocked, STOVE_POINT,
  activeZoneSeats, zoneSeatSlots, seatExpansionInfo, seatExpansionLevel, SNACK_HALL, shopRankTier,
} from "./tycoon-engine.mjs";
import { floorOf, wallOf, lightOf } from "./tycoon-interior.mjs";
import { issueDef } from "./tycoon-pcdesk.mjs";
import { josa } from "./tycoon-ko.mjs";
import { FURNITURE_MODELS } from "./tycoon-furniture-models.mjs";
import { CHARACTER_MODELS } from "./tycoon-character-models.mjs";
import { furnitureFootprint, furnitureRotation } from "./tycoon-pathfind.mjs";
import { facilityUpgradeCost } from "./tycoon-floors.mjs";
import { computeNoise, noisePathSegments, partitionPaths } from "./tycoon-noise.mjs";
import { iconSVG, hasIcon } from "./pixel-icons.mjs";
import { eventEffects, calendarEventsForDay, CALENDAR_EVENTS } from "./tycoon-events.mjs";
import { storyPending, storyDef, specialRegular } from "./tycoon-stories.mjs";
import { zodiacOf } from "./tycoon-newyear.mjs";
import { XMAS_FURNITURE_HEIGHT } from "./tycoon-xmas.mjs";
import { topGripe, SAT_GRIPES, gameDef } from "./tycoon-market.mjs";
import { rivalInfo } from "./tycoon-rival.mjs";
import { titleDef, ownerNameBesideTitle } from "./tycoon-achievements.mjs";
import { BALANCE } from "./tycoon-balance.mjs";
import {
  RANK_FURNITURE_BY_ID, RANK_FURNITURE_HEIGHT, RANK_ZONE_PALETTE, RANK_ZONE_PROPOSALS, RANK_PALETTE,
  RANK_FLOOR_PROPS, RANK_FLOOR_PROP_BY_ID, TEAM_GEAR_CATALOG, TEAM_GEAR_BY_ID,
  drawRankFurnitureModel, drawRankZoneConstruction, drawRankZoneModel, drawRankFloorProp, drawArenaStands,
  drawTeamGear, drawTeamBanner, drawTeamFeastTable, FEAST_SEAT_OFFSETS,
} from "./tycoon-rank-art.mjs";
import { TEAM_COLORS, TEAM_COLOR_BY_ID, teamPattern, nextOpponent, leagueTeamName } from "./tycoon-esports.mjs";
import {
  RANK_FLOOR_ZONES, ARENA_STANDS, STAND_ROW_SEATS, isRankFloorOpen, isRankZoneBuilt, isRankZoneActive, isTournamentDay, isMatchLive, ARENA_STALLS, isStallOn,
  rankFloorOccupancy, rankSeatCount, standSeatCount, standCrowd, rankExpandInfo, rankExpandLevel,
} from "./tycoon-rank-floor.mjs";
import { finalsWatching } from "./tycoon-kdays.mjs";
import {
  drawCosmeticPartsBody, drawCosmeticPartsTail, drawCosmeticPartsHead, drawCosmeticPartsEar, partsHideEars, partsHideTail, partSleeve, COSMETIC_PART_BY_ID,
} from "./tycoon-cosmetic-parts.mjs";
import {
  getRivalSeats, rivalClerkSpot, rivalVisitorSpots, rivalHalfWidth, rivalDepth, rivalGuestCount, drawRivalBuildingModel, RIVAL_SCALE, RIVAL_ORIGIN,
} from "./tycoon-rival-art.mjs";

export const MAX_PIXEL_RATIO = 1.5;
const FURNITURE_BY_ID = new Map(FURNITURE_CATALOG.map((item) => [item.id, item]));
const getFurnitureDef = (id) => FURNITURE_BY_ID.get(id) || RANK_FURNITURE_BY_ID.get(id);

// ── 아트 디렉션 팔레트 (순흑·형광 원색 금지 · NDS 파스텔 봉제인형 표준) ────────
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
  plum: "#5E5370", // 모니터 베젤·어두운 강조 (순흑 대신)
  ink: "#4A3A48",
  leaf: "#A8D5B9",
  leafDeep: "#85BE9E",
  cheek: "#F2A6B3",
  white: "#FFFDF8",
};

/**
 * 손님이 하는 게임별 모니터 색 (tycoon-market.mjs GAMES id). screen = 화면 바탕, ui = 화면 아래 게임 UI 띠.
 * HUD 범례(경영 탭 브리핑)도 같은 값을 쓴다.
 */
export const GAME_SCREEN = {
  aos: { screen: "#F6CBD3", ui: "#E58E9E" },    // 협곡의 전설 — 로즈
  fps: { screen: "#F8DDB4", ui: "#E0A55C" },    // 오버가드 — 앰버
  tac: { screen: "#F3C9C2", ui: "#D9786A" },    // 발로 포인트 — 코랄 레드
  br: { screen: "#F9E7A6", ui: "#E2BC45" },     // 치킨 대소동 — 치킨 노랑
  arpg: { screen: "#D9CDF6", ui: "#9C84DC" },   // 던전 격투가 — 바이올렛
  mmo: { screen: "#F8D3B8", ui: "#E79A68" },    // 단풍 이야기 — 단풍 주황
  rts: { screen: "#C9D3EE", ui: "#7F93CB" },    // 스타 배틀 — 남청
  soccer: { screen: "#CFE6C0", ui: "#86BC7A" }, // 킥오프 온라인 — 잔디 초록
  kart: { screen: "#C3E3F6", ui: "#6FB3DF" },   // 질주 카트 — 하늘
  study: { screen: "#F6F3EA", ui: "#B9B2A4" },  // 인강·과제 — 종이 흰색
};

/** 축 12: 모니터 뒷면 색 — 게임 대표 색을 베젤 색 쪽으로 반쯤 섞어 은은하게 (아이콘 대신 색으로만 구분) */
const mixHex = (a, b, t) => {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, "0")).join("");
};
export const GAME_BACK = Object.freeze(Object.fromEntries(Object.entries(GAME_SCREEN).map(([id, c]) => [id, mixHex(c.ui, "#8E7FA6", 0.45)])));
/** 축 12: 손님이 앉을 때 모니터 모서리에 게임 아이콘을 잠깐만 (상시 표시 금지, 토글 없음) */
export const SIT_ICON_MS = 2500;
/** 손님은 앉았는데 게임 정보가 없는 자리의 모니터 색 (0.9초마다 돌아간다) */
const SEAT_IDLE_SCREENS = Object.freeze(["#BFE6F5", "#CFF2E4", "#F9D9E6", "#FFF0C2"]);

/** STYLE_GUIDE.md §2 공식 파스텔 봉제인형 컬러 프리셋 */
export const NDS_PALETTE = {
  cottonBlue:     { base: "#cdd7e2", shadow: "#9aa8bc", accent: "#f3d5a5", inner: "#e8eef5", blush: "#f2a6b3", line: "#3e4452" },
  milkBeige:      { base: "#e6decb", shadow: "#bfb297", accent: "#b8d7e8", inner: "#f5efe2", blush: "#ef9fa3", line: "#4a4339" },
  strawberryMilk: { base: "#ecc6cb", shadow: "#c5959d", accent: "#f6e7b8", inner: "#fae2e5", blush: "#e67d8e", line: "#4f3a3f" },
  matchaMint:     { base: "#bcd6d2", shadow: "#8eaead", accent: "#f5d2c8", inner: "#e0f0ed", blush: "#ef9fa3", line: "#384a48" },
  cocoaBear:      { base: "#c4a68d", shadow: "#967860", accent: "#7bc47f", inner: "#e6d3be", blush: "#e88b8b", line: "#3f2e22" },
  sesameCat:      { base: "#373a42", shadow: "#1f2128", accent: "#e06363", inner: "#565a66", blush: "#d97885", line: "#e6d8cc" },
};

// ── 표준 NDS 소프트 매트 셰이더 (Half-Lambert + 수직 AO + 패브릭 림라이트) ────
export const NDS_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  varying vec3 vInstColor;
  #ifdef USE_FABRIC
    attribute float instFabric;
    varying float vFabric;
  #endif
  #ifdef USE_DETAIL
    attribute float instDetail;
    varying float vDetail;
  #endif

  void main() {
    vUv = uv;
    vLocalPos = position;
    #ifdef USE_FABRIC
      vFabric = instFabric;
    #endif
    #ifdef USE_DETAIL
      vDetail = instDetail;
    #endif
    #ifdef USE_INSTANCING
      vec4 worldPos = modelMatrix * (instanceMatrix * vec4(position, 1.0));
      vec3 c0 = instanceMatrix[0].xyz;
      vec3 c1 = instanceMatrix[1].xyz;
      vec3 c2 = instanceMatrix[2].xyz;
      vec3 nScaled = c0 * (normal.x / max(dot(c0, c0), 0.000001))
                   + c1 * (normal.y / max(dot(c1, c1), 0.000001))
                   + c2 * (normal.z / max(dot(c2, c2), 0.000001));
      vNormal = normalize(mat3(modelMatrix) * nScaled);
    #else
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vNormal = normalize(mat3(modelMatrix) * normal);
    #endif
    #ifdef USE_INSTANCING_COLOR
      vInstColor = instanceColor;
    #else
      vInstColor = vec3(1.0);
    #endif
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const NDS_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uShadowColor;
  uniform vec3 uLightDir;
  uniform float uShadowStrength;
  uniform float uAoMinY;
  uniform float uAoMaxY;
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uUseInstColor;
  uniform vec3 uSceneTint;
  uniform vec3 uShadowTint;
  uniform float uRimStrength;
  uniform float uNightExterior;
  uniform vec4 uStoreBounds;
  // 구역 빛 웅덩이: 구역마다 다른 빛 색(PC 자리=모니터 찬 빛, 매점=주황, 간판=네온)을 깔고 경계에서 섞는다
  uniform vec4 uZoneLight[ZL_MAX];     // 중심 x·z, 반폭 x·z (월드)
  uniform vec4 uZoneLightCol[ZL_MAX];  // 빛 색 rgb, 세기 a
  uniform float uZoneLightCount;
  uniform float uZoneLightStrength;    // 시간대 세기 (낮 약하게, 밤 강하게)
  // 시간대 색보정(LUT 대용): 채도 → 밝은 쪽 곱 → 어두운 쪽 띄우기
  uniform vec3 uGradeLift;
  uniform vec3 uGradeGain;
  uniform float uGradeSat;
  // 매장 바깥 빛 (12-11 노션 「계절별 배경」 조명): 계절·시간대·날씨 빛 색을 곱하고, 매장에서 멀수록 옅은 안개를 섞는다
  uniform vec3 uOutTint;
  uniform vec4 uOutHaze;               // 안개 색 rgb, 가장 먼 곳 세기 a

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  varying vec3 vInstColor;
  #ifdef USE_FABRIC
    uniform sampler2D uFabric;
    uniform sampler2D uFabricMotif;
    varying float vFabric;
  #endif
  #ifdef USE_GROUND_TILE
    uniform sampler2D uGround;   // 보도블록·점자블록 무늬 (2×2 단위마다 반복, 월드 좌표 기준)
    uniform vec3 uGroundAvg;     // 무늬 평균 색: 인스턴스 색(평소 색·비/눈 날 색)에 무늬 결만 곱한다
  #endif
  #ifdef USE_DETAIL
    uniform sampler2D uWood;
    uniform sampler2D uWeave;
    varying float vDetail;
  #endif

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // 1) Half-Lambert wrap shading (부드러운 파스텔 명암)
    float ndl = dot(N, L) * 0.5 + 0.5;
    float softLight = smoothstep(0.08, 0.92, ndl);

    // 2) 수직 Ambient Occlusion (봉제인형 입체감)
    float ao = smoothstep(uAoMinY, uAoMaxY, vLocalPos.y);
    float shade = mix(1.0 - uShadowStrength, 1.0, softLight * (0.72 + 0.28 * ao));

    vec3 baseCol = uUseInstColor > 0.5 ? (uBaseColor * vInstColor) : uBaseColor;
    #ifdef USE_GROUND_TILE
      if (N.y > 0.5) baseCol *= texture2D(uGround, vWorldPos.xz * 0.5).rgb / max(uGroundAvg, vec3(0.05));
    #endif
    // 파스텔 음영: 검은색을 섞지 않고 채도를 살짝 유지하면서 명도만 낮춘다
    vec3 instShadow = pow(max(baseCol, vec3(0.0001)), vec3(1.26)) * uShadowTint;
    vec3 shadowCol = uUseInstColor > 0.5 ? instShadow : uShadowColor;
    vec3 color = mix(shadowCol, baseCol, clamp(shade, 0.0, 1.0)) * uSceneTint;

    // 3) 미세한 패브릭 림라이트 (플라스틱 광택 없음)
    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    color += vec3(1.0, 0.99, 0.97) * rim * uRimStrength;

    // 3.5) 옷감 무늬: 흰 바탕 회색조 4×4 아틀라스(옷 16벌)를 옷 색에 곱한다. 인스턴스마다 instFabric 칸, -1 이면 옷감 없음
    #ifdef USE_FABRIC
      if (vFabric > -0.5) {
        float fi = floor(vFabric + 0.5);
        vec2 cell = vec2(mod(fi, 4.0), 3.0 - floor(fi / 4.0));
        // 원단은 한 바퀴에 여러 번 감아 무늬가 가로로 늘어나지 않게, 앞 장식은 앞 가운데에 한 번만
        vec2 clothUv = clamp(vec2(fract(vUv.x * ${FABRIC_CLOTH_REPEAT.toFixed(1)}), vUv.y), vec2(0.004), vec2(0.996));
        vec3 fab = texture2D(uFabric, (cell + clothUv) * 0.25).rgb;
        float mx = (vUv.x - 0.5) * ${FABRIC_MOTIF_SPAN.toFixed(1)} + 0.5;
        if (mx > 0.004 && mx < 0.996) {
          vec4 motif = texture2D(uFabricMotif, (cell + vec2(mx, clamp(vUv.y, 0.004, 0.996))) * 0.25);
          fab = mix(fab, motif.rgb, motif.a);
        }
        color *= mix(vec3(1.0), fab, 0.9);
      }
    #endif

    // 3.6) 가구 결 (12-11 노션 「가구 디테일 보강」): 나무 색 조각은 나뭇결, 쿠션 조각은 천 짜임을 옅게 곱한다.
    //      UV 대신 월드 좌표 3면 투영이라 길쭉한 조각에서도 결이 늘어나지 않는다. 1 = 나무, 2 = 천, 0 = 없음
    #ifdef USE_DETAIL
      if (vDetail > 0.5) {
        vec3 tw = pow(abs(N), vec3(4.0));
        tw /= (tw.x + tw.y + tw.z);
        float dk;
        if (vDetail < 1.5) {
          vec3 p = vWorldPos * 0.62;
          dk = texture2D(uWood, p.zy).r * tw.x + texture2D(uWood, p.xz).r * tw.y + texture2D(uWood, p.xy).r * tw.z;
        } else {
          vec3 p = vWorldPos * 0.9;
          dk = texture2D(uWeave, p.zy).r * tw.x + texture2D(uWeave, p.xz).r * tw.y + texture2D(uWeave, p.xy).r * tw.z;
        }
        color *= mix(1.0, dk, vDetail < 1.5 ? 0.9 : 0.55);
      }
    #endif

    // 4) 256x256 저해상도 얼굴/디테일 텍스처 합성
    if (uHasMap > 0.5) {
      vec4 tex = texture2D(uMap, vUv);
      color = mix(color, tex.rgb * (0.86 + 0.14 * softLight) * uSceneTint, tex.a);
    }

    // 5) 구역 빛: 사각 구역 안은 고르게, 밖으로 2.2칸에 걸쳐 옅어진다. 겹치는 곳은 두 빛 색이 섞인다
    // 구역 빛은 전부 매장 안에 있다: 매장 밖(+ 번짐 2.2칸) 픽셀은 반복문을 건너뛴다 (이웃 동네가 화면 절반이라 큰 절약)
    vec2 zOut = max(uStoreBounds.xy - vWorldPos.xz, vWorldPos.xz - uStoreBounds.zw);
    if (uZoneLightStrength > 0.001 && max(zOut.x, zOut.y) < 2.2) {
      vec3 zl = vec3(0.0);
      float zw = 0.0;
      for (int i = 0; i < ZL_MAX; i++) {
        if (float(i) >= uZoneLightCount) break;
        vec4 r = uZoneLight[i];
        vec2 q = abs(vWorldPos.xz - r.xy) - r.zw;
        float f = (1.0 - smoothstep(0.0, 2.2, length(max(q, 0.0)))) * uZoneLightCol[i].a;
        zl += uZoneLightCol[i].rgb * f;
        zw += f;
      }
      if (zw > 0.001) {
        vec3 lc = zl / zw;
        float k = min(zw, 1.0) * uZoneLightStrength * (1.0 - smoothstep(2.4, 4.2, vWorldPos.y));
        color = mix(color, color * lc * 1.2 + lc * 0.035, k);
      }
    }

    if (uNightExterior > 0.5) {
      vec2 outside = max(uStoreBounds.xy - vWorldPos.xz, vWorldPos.xz - uStoreBounds.zw);
      float fade = smoothstep(0.0, 2.0, max(outside.x, outside.y));
      color *= mix(vec3(1.0), vec3(0.46, 0.53, 0.75), fade);
    }
    {
      vec2 outD = max(uStoreBounds.xy - vWorldPos.xz, vWorldPos.xz - uStoreBounds.zw);
      float od = max(outD.x, outD.y);
      float ofade = smoothstep(0.0, 2.0, od);
      color *= mix(vec3(1.0), uOutTint, ofade);
      // 안개: 가게 앞 길은 또렷하게 두고 4~28칸에 걸쳐 짙어진다 (원근감)
      color = mix(color, uOutHaze.rgb, uOutHaze.a * smoothstep(4.0, 28.0, od));
    }

    // 6) 시간대 색보정 (발광·유리 재질은 제외라 등·간판 빛은 그대로 또렷하다)
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    color = mix(vec3(lum), color, uGradeSat);
    color = color * uGradeGain + uGradeLift * (1.0 - clamp(lum, 0.0, 1.0));

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** 구역 빛·색보정 uniform 은 모든 NDS 재질이 같은 객체를 공유한다 (한 번 바꾸면 전부 반영, 프레임당 alloc 0) */
export const ZONE_LIGHT_MAX = 12;
const NDS_SHARED_UNIFORMS = {
  uZoneLight: { value: Array.from({ length: ZONE_LIGHT_MAX }, () => new THREE.Vector4()) },
  uZoneLightCol: { value: Array.from({ length: ZONE_LIGHT_MAX }, () => new THREE.Vector4()) },
  uZoneLightCount: { value: 0 },
  uZoneLightStrength: { value: 0 },
  uGradeLift: { value: new THREE.Vector3(0, 0, 0) },
  uGradeGain: { value: new THREE.Vector3(1, 1, 1) },
  uGradeSat: { value: 1 },
  uOutTint: { value: new THREE.Vector3(1, 1, 1) },
  uOutHaze: { value: new THREE.Vector4(1, 1, 1, 0) },
};

export function createNdsMatteMaterial({
  baseColor = "#cdd7e2",
  shadowColor = "#9aa8bc",
  shadowStrength = 0.4,
  aoMinY = -0.8,
  aoMaxY = 0.7,
  faceMap = null,
  instanced = false,
  rimStrength = 0.07,
  fabricMap = null,
  groundMap = null,
  detailMap = null,
} = {}) {
  return new THREE.ShaderMaterial({
    defines: { ZL_MAX: ZONE_LIGHT_MAX, ...(fabricMap ? { USE_FABRIC: "" } : {}), ...(groundMap ? { USE_GROUND_TILE: "" } : {}), ...(detailMap ? { USE_DETAIL: "" } : {}) },
    uniforms: {
      uBaseColor:      { value: new THREE.Color(baseColor) },
      uShadowColor:    { value: new THREE.Color(shadowColor) },
      uLightDir:       { value: new THREE.Vector3(0.45, 0.78, 0.65).normalize() },
      uShadowStrength: { value: shadowStrength },
      uAoMinY:         { value: aoMinY },
      uAoMaxY:         { value: aoMaxY },
      uMap:            { value: faceMap },
      uHasMap:         { value: faceMap ? 1.0 : 0.0 },
      uUseInstColor:   { value: instanced ? 1.0 : 0.0 },
      uSceneTint:      { value: new THREE.Color("#FFFFFF") },
      uShadowTint:     { value: new THREE.Vector3(0.75, 0.71, 0.82) },
      uRimStrength:    { value: rimStrength },
      uNightExterior:  { value: 0 },
      uStoreBounds:    { value: [STREET.store.x0, STREET.store.z0, STREET.store.x1, STREET.store.z1] },
      ...NDS_SHARED_UNIFORMS,
      ...(fabricMap ? { uFabric: { value: fabricMap.cloth }, uFabricMotif: { value: fabricMap.motif } } : {}),
      ...(groundMap ? { uGround: { value: groundMap }, uGroundAvg: { value: groundMap.userData.avg } } : {}),
      ...(detailMap ? { uWood: { value: detailMap.wood }, uWeave: { value: detailMap.weave } } : {}),
    },
    vertexShader: NDS_VERTEX_SHADER,
    fragmentShader: NDS_FRAGMENT_SHADER,
  });
}

/** 추후 외부 Blender .glb 모델에도 동일한 NDS 소프트 매트 셰이더를 일괄 적용하기 위한 헬퍼 */
export function applyNdsMatteToGltf(root, { shadowTint = 0.78, shadowStrength = 0.4 } = {}) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const src = obj.material;
    const baseCol = src.color ? src.color.clone() : new THREE.Color("#e6decb");
    const shadowCol = baseCol.clone().multiplyScalar(shadowTint);
    obj.material = createNdsMatteMaterial({
      baseColor: "#" + baseCol.getHexString(),
      shadowColor: "#" + shadowCol.getHexString(),
      shadowStrength,
      faceMap: src.map || null,
    });
  });
}

/** 고를 수 있는 표정 (옷장 expressions 의 style). 12-11 노션: 9종 추가 → 16종 (아바타 코드 한 칸 = 최대 16) */
export const FACE_EXPRESSIONS = new Set(["happy", "cool", "sleepy", "wink", "starry", "surprised", "heart", "laugh", "tongue", "goofy", "pout", "teary", "sob", "snooze", "angry"]);

/** 256×256 저해상도 2D 봉제인형 얼굴 그리기 (3D 텍스처 및 표정 견본 공용) */
export function drawCuteFace(ctx, w, h, {
  lineColor = "#3e4452",
  noseColor = null,
  blushRgba = "242, 166, 179",
  blushAlpha = 0.54,
  style = "cute",
  expression = null,
} = {}) {
  const sx = w / 256, sy = h / 256;
  ctx.save();
  ctx.scale(sx, sy);
  const cx = 128;
  const cy = 122; // 42° 아이소메트릭 시점과 정면 초상화 모두에서 눈·볼·입이 또렷하게 배치
  const nose = noseColor || lineColor;
  const rawExpr = expression || (FACE_EXPRESSIONS.has(style) || style === "sparkle" || style === "blink" ? style : "cute");
  const expr = rawExpr === "sparkle" ? "wink" : rawExpr;

  // 구면 UV 보정: 경도(360°) 대비 위도(180°) 및 만두형 가로폭(1.16/0.92)을 고려해 세로 비율 보정
  const oval = (x, y, rx, ry) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  };

  // 1) 종별 얼굴 마스킹 (곰·강아지·다람쥐 주둥이 / 펭귄 흰 얼굴)
  if (style === "penguin") {
    ctx.fillStyle = "#faf5ee";
    oval(cx - 10, cy + 4, 15, 23);
    ctx.fill();
    oval(cx + 10, cy + 4, 15, 23);
    ctx.fill();
    oval(cx, cy + 12, 22, 18);
    ctx.fill();
  } else if (style === "muzzle") {
    ctx.fillStyle = "#fff5e8";
    oval(cx, cy + 9, 13.5, 14.5);
    ctx.fill();
  }

  // 2) 은은한 파스텔 볼터치
  const blushBoost = expr === "happy" || expr === "starry" || expr === "wink" ? 0.1 : 0;
  // 새 9종은 볼터치를 기본 얼굴과 똑같이 (12-11 사용자 「볼터치 다 다르게 하지 말고」)
  for (const dx of [-20.5, 20.5]) {
    ctx.save();
    ctx.translate(cx + dx, cy + 9.5);
    ctx.scale(1, 1.45);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 11.8);
    g.addColorStop(0, `rgba(${blushRgba}, ${Math.min(0.74, blushAlpha + 0.06 + blushBoost)})`);
    g.addColorStop(1, `rgba(${blushRgba}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3) 확대된 콩알 눈 + 다중 화이트 하이라이트 + 표정/깜빡임 바리에이션
  const eyeRx = style === "boss" || expr === "starry" ? 5.6 : 5.1;
  const eyeRy = style === "boss" || expr === "starry" ? 10.6 : 9.6;
  ctx.strokeStyle = lineColor;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const dx of [-13.5, 13.5]) {
    if (expr === "blink") {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 2, 5.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (expr === "happy") {
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 1, 5.4, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else if (expr === "wink" && dx > 0) {
      // 찡긋한 눈은 「<」 모양 (사용자 피드백 2026-12-05: 「>」로 뒤집혀 보였다)
      ctx.lineWidth = 2.9;
      ctx.beginPath();
      ctx.moveTo(cx + dx + 4.4, cy - 5.4);
      ctx.lineTo(cx + dx - 4.4, cy - 1.2);
      ctx.lineTo(cx + dx + 4.4, cy + 3.0);
      ctx.stroke();
    } else if (expr === "sleepy") {
      ctx.fillStyle = lineColor;
      oval(cx + dx, cy + 0.5, 4.9, 5.2);
      ctx.fill();
      ctx.fillStyle = "#fffdf8";
      oval(cx + dx - 1.1, cy - 1.2, 1.6, 1.8);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx + dx - 5.4, cy - 3.6);
      ctx.lineTo(cx + dx + 5.4, cy - 3.6);
      ctx.stroke();
    } else if (expr === "cool") {
      ctx.fillStyle = lineColor;
      oval(cx + dx, cy - 0.5, 5.0, 6.8);
      ctx.fill();
      ctx.fillStyle = "#fffdf8";
      oval(cx + dx - 1.2, cy - 2.6, 1.7, 2.3);
      ctx.fill();
      // 새침한 눈꺼풀: 양쪽 눈을 좌우 대칭으로 (바깥쪽이 살짝 높게). 예전엔 왼쪽 눈 선만 눈을 가로질러 삐뚤어졌다
      const side = Math.sign(dx);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + dx + 5.6 * side, cy - 7.0);
      ctx.lineTo(cx + dx - 5.6 * side, cy - 4.6);
      ctx.stroke();
    } else if (expr === "surprised") {
      ctx.fillStyle = "#fffdf8";
      oval(cx + dx, cy - 2, 6.2, 9.2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = lineColor;
      oval(cx + dx, cy - 1.5, 2.7, 4.1);
      ctx.fill();
      ctx.fillStyle = "#fffdf8";
      oval(cx + dx - 0.8, cy - 3.4, 1.0, 1.4);
      ctx.fill();
    } else if (expr === "heart") {
      // 하트 눈: 눈 자리에 분홍 하트 (하이라이트 없음)
      const hx = cx + dx, hy = cy - 2;
      ctx.fillStyle = "#EE8FA6";
      ctx.beginPath();
      ctx.moveTo(hx, hy + 9.5);
      ctx.bezierCurveTo(hx - 9, hy + 2, hx - 7, hy - 9.5, hx, hy - 4);
      ctx.bezierCurveTo(hx + 7, hy - 9.5, hx + 9, hy + 2, hx, hy + 9.5);
      ctx.fill();
    } else if (expr === "laugh" || expr === "sob" || (expr === "tongue" && dx > 0)) {
      // > < 꽉 감은 눈 (눈꼬리가 안쪽으로 모인다). 메롱은 오른쪽만 「<」
      const side = Math.sign(dx);
      ctx.lineWidth = 2.9;
      ctx.beginPath();
      ctx.moveTo(cx + dx + 4.4 * side, cy - 5.4);
      ctx.lineTo(cx + dx - 4.4 * side, cy - 1.2);
      ctx.lineTo(cx + dx + 4.4 * side, cy + 3.0);
      ctx.stroke();
    } else if (expr === "goofy") {
      // 사시: 흰자 + 왼쪽 동공은 위, 오른쪽 동공은 아래
      ctx.fillStyle = "#fffdf8";
      oval(cx + dx, cy - 2, 6.2, 9.2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = lineColor;
      oval(cx + dx + (dx < 0 ? 1.2 : -1.2), cy - 2 + (dx < 0 ? -4.2 : 4.2), 2.9, 4.4);
      ctx.fill();
    } else if (expr === "snooze") {
      // 쿨쿨: 완전히 감은 일자 눈
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + dx - 5.4, cy);
      ctx.lineTo(cx + dx + 5.4, cy);
      ctx.stroke();
    } else if (expr === "starry") {
      ctx.fillStyle = lineColor;
      oval(cx + dx, cy - 2, eyeRx, eyeRy);
      ctx.fill();
      // 큰 크림골드 4각 별 하이라이트
      ctx.fillStyle = "#FFF7D6";
      ctx.beginPath();
      const sx0 = cx + dx, sy0 = cy - 3.4;
      ctx.moveTo(sx0, sy0 - 5.6);
      ctx.lineTo(sx0 + 1.4, sy0 - 1.5);
      ctx.lineTo(sx0 + 4.3, sy0);
      ctx.lineTo(sx0 + 1.4, sy0 + 1.5);
      ctx.lineTo(sx0, sy0 + 5.6);
      ctx.lineTo(sx0 - 1.4, sy0 + 1.5);
      ctx.lineTo(sx0 - 4.3, sy0);
      ctx.lineTo(sx0 - 1.4, sy0 - 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fffdf8";
      oval(cx + dx + 1.8, cy + 3.2, 1.3, 1.8);
      ctx.fill();
    } else {
      const ey = expr === "pout" ? 1.5 : 0; // 삐짐: 눈을 살짝 아래로
      ctx.fillStyle = lineColor;
      oval(cx + dx, cy - 2 + ey, eyeRx, eyeRy);
      ctx.fill();
      ctx.fillStyle = "#fffdf8";
      oval(cx + dx - 1.3, cy - 5.4 + ey, eyeRx * 0.4, eyeRy * 0.34);
      ctx.fill();
      oval(cx + dx + 1.4, cy + 2.2 + ey, eyeRx * 0.22, eyeRy * 0.2);
      ctx.fill();
      if (style === "boss") {
        oval(cx + dx + 1.8, cy - 4.8, 1.0, 1.6);
        ctx.fill();
      }
    }
  }
  if (expr === "surprised") {
    ctx.fillStyle = "#8FC9E6";
    ctx.beginPath();
    ctx.moveTo(cx + 22.5, cy - 16);
    ctx.quadraticCurveTo(cx + 25.5, cy - 9, cx + 22.5, cy - 6.5);
    ctx.quadraticCurveTo(cx + 19.5, cy - 9, cx + 22.5, cy - 16);
    ctx.fill();
  }

  if (expr === "pout" || expr === "angry") {
    // 역팔자 눈썹 (안쪽이 아래로). 화남은 더 세게·굵게
    const k = expr === "angry" ? 1 : 0.55;
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = expr === "angry" ? 3.0 : 2.4;
    // 펭귄은 흰 얼굴 안쪽에 오도록 조금 낮게·짧게 (짙은 털 위에선 눈썹이 안 보였다)
    const by = style === "penguin" ? cy - 15.5 : cy - 18;
    const bw = style === "penguin" ? 4.4 : 5.6;
    for (const dx of [-13.5, 13.5]) {
      const side = Math.sign(dx);
      ctx.beginPath();
      ctx.moveTo(cx + dx + bw * side, by - 3.2 * k);
      ctx.lineTo(cx + dx - (bw - 0.4) * side, by + 3.4 * k);
      ctx.stroke();
    }
  }
  if (expr === "teary") {
    // 울먹: 눈 아래 물방울 하나씩
    ctx.fillStyle = "#9ECFEA";
    for (const dx of [-13.5, 13.5]) {
      const x = cx + dx + Math.sign(dx) * 2, y = cy + 9;
      ctx.beginPath();
      ctx.moveTo(x, y - 4.5);
      ctx.quadraticCurveTo(x + 3.2, y + 1.5, x, y + 3.6);
      ctx.quadraticCurveTo(x - 3.2, y + 1.5, x, y - 4.5);
      ctx.fill();
    }
  }
  if (expr === "sob") {
    // 눈물 폭포: 감은 눈 아래로 줄줄 흐르는 굵은 눈물 줄기
    ctx.fillStyle = "rgba(158, 207, 234, 0.95)";
    for (const dx of [-13.5, 13.5]) {
      const x = cx + dx;
      ctx.beginPath();
      ctx.moveTo(x - 2.6, cy + 3);
      ctx.lineTo(x + 2.6, cy + 3);
      ctx.quadraticCurveTo(x + 3.4, cy + 16, x + 1.8, cy + 24);
      ctx.quadraticCurveTo(x, cy + 26.5, x - 1.8, cy + 24);
      ctx.quadraticCurveTo(x - 3.4, cy + 16, x - 2.6, cy + 3);
      ctx.fill();
    }
  }

  // 4) 코와 귀여운 입 (펭귄은 둥근 주황 부리)
  const tongue = (x, y, rx, ry) => {
    ctx.fillStyle = "#EE8FA6";
    oval(x, y, rx, ry);
    ctx.fill();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - ry * 0.55);
    ctx.lineTo(x, y + ry * 0.35);
    ctx.stroke();
  };
  if (style === "penguin") {
    ctx.fillStyle = "#f0b26a";
    oval(cx, cy + 6, 5.6, 6.6);
    ctx.fill();
    ctx.fillStyle = "#f8d39c";
    oval(cx, cy + 4, 3.0, 2.4);
    ctx.fill();
    // 펭귄은 부리 아래로 혀만 내민다 (메롱·개그 멍청이)
    if (expr === "tongue") tongue(cx, cy + 15, 2.6, 4.4);
    if (expr === "goofy") tongue(cx + 1, cy + 18, 3.0, 7.5);
  } else if (style === "octo") {
    // 문어: 코·웃는 입 대신 3D 주둥이(렌더러 addTaxman)가 붙는 자리에 은은한 그림자만
    const g = ctx.createRadialGradient(cx, cy + 16, 1, cx, cy + 16, 11);
    g.addColorStop(0, "rgba(214, 112, 140, 0.5)");
    g.addColorStop(1, "rgba(214, 112, 140, 0)");
    ctx.fillStyle = g;
    oval(cx, cy + 16, 11, 11);
    ctx.fill();
  } else {
    ctx.fillStyle = nose;
    oval(cx, cy + 4.8, 2.7, 3.3);
    ctx.fill();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.3;
    ctx.lineCap = "round";
    if (expr === "surprised") {
      ctx.fillStyle = "#E8889E";
      oval(cx, cy + 12.2, 2.8, 4.4);
      ctx.fill();
      ctx.stroke();
    } else if (expr === "laugh") {
      // 크게 벌린 웃음: 어두운 입 속 + 아래쪽 혀
      ctx.fillStyle = "#6E4656";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 11, 5.2, 7.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#EE8FA6";
      oval(cx, cy + 17, 4.6, 4.2);
      ctx.fill();
      ctx.restore();
      ctx.stroke();
    } else if (expr === "tongue" || expr === "goofy") {
      // 메롱: 살짝 벌린 입 + 짧은 혀 / 개그 멍청이: 일자 입 + 길게 내민 혀
      tongue(cx + (expr === "goofy" ? 1 : 0), expr === "goofy" ? cy + 17 : cy + 14.5, expr === "goofy" ? 3.0 : 2.6, expr === "goofy" ? 7.5 : 4.4);
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      if (expr === "goofy") { ctx.moveTo(cx - 4.5, cy + 10.4); ctx.lineTo(cx + 4.5, cy + 10.4); }
      else ctx.arc(cx, cy + 9.6, 3.6, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (expr === "pout") {
      // 삐짐: 「-(」 입 — 일자 선 오른쪽 끝에 작은 괄호 (12-11 사용자 스케치)
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, cy + 11.5);
      ctx.lineTo(cx + 2.3, cy + 11.5);
      ctx.moveTo(cx + 4.6, cy + 6.8);
      ctx.quadraticCurveTo(cx + 0.2, cy + 11.5, cx + 4.6, cy + 16.2);
      ctx.stroke();
    } else if (expr === "teary") {
      // 울먹: 작게, 입꼬리가 내려간 입
      ctx.lineWidth = 2.2;
      ctx.save();
      ctx.translate(cx, cy + 13.5);
      ctx.scale(1, 1.45);
      ctx.beginPath();
      ctx.arc(0, 1.6, 3.2, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
    } else if (expr === "sob") {
      // 눈물 폭포: 작게 벌린 ㅁ 입
      ctx.fillStyle = "#6E4656";
      ctx.beginPath();
      ctx.rect(cx - 3.2, cy + 9, 6.4, 7.6);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (expr === "snooze") {
      // 쿨쿨: 작게 벌린 동그라미 입
      ctx.lineWidth = 2;
      oval(cx, cy + 12, 2.0, 2.9);
      ctx.stroke();
    } else if (expr === "angry") {
      // 화남: 꾹 다문 굵은 일자 입
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(cx - 4.2, cy + 11);
      ctx.lineTo(cx + 4.2, cy + 11);
      ctx.stroke();
    } else if (expr === "starry") {
      ctx.fillStyle = "#E8889E";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 11.2, 4.6, 5.2, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(cx, cy + 9.4);
      ctx.scale(1, 1.55);
      ctx.beginPath();
      ctx.arc(-2.8, 0, 2.8, 0.12 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2.8, 0, 2.8, 0.08 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5) 옷장 얼굴 소품 (동글 안경 · 파스텔 선글라스)
  if (style === "glasses") {
    ctx.strokeStyle = "#4a3a48";
    ctx.lineWidth = 1.9;
    for (const dx of [-13.0, 13.0]) {
      oval(cx + dx, cy - 1.8, 8.0, 14.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 5.0, cy - 1.8);
    ctx.lineTo(cx + 5.0, cy - 1.8);
    ctx.stroke();
  } else if (style === "shades") {
    ctx.fillStyle = "rgba(86, 74, 108, 0.84)";
    ctx.strokeStyle = "#4a3a48";
    ctx.lineWidth = 1.8;
    for (const dx of [-13.0, 13.0]) {
      oval(cx + dx, cy - 1.8, 8.2, 14.0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 253, 248, 0.55)";
      oval(cx + dx - 2.3, cy - 6.4, 1.8, 3.2);
      ctx.fill();
      ctx.fillStyle = "rgba(86, 74, 108, 0.84)";
    }
    ctx.beginPath();
    ctx.moveTo(cx - 4.8, cy - 2.2);
    ctx.lineTo(cx + 4.8, cy - 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

/** 256×256 저해상도 2D 봉제인형 얼굴 CanvasTexture (3D 눈/입 모델링 대신 사용) */
export function createCuteFaceTexture(opts = {}) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  // topTint: 머리 위쪽에서 눈 위까지 은은하게 짙어지는 그라데이션 (문어 세무사 전용, 머리 둘레 전체)
  if (opts.topTint) {
    const g = ctx.createLinearGradient(0, 0, 0, 108);
    g.addColorStop(0, `rgba(${opts.topTint}, 0.8)`);
    g.addColorStop(1, `rgba(${opts.topTint}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 108);
  }
  drawCuteFace(ctx, 256, 256, opts);
  drawFaceDetailLayer(ctx, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * 몸통 표면 무늬 (256×256 CanvasTexture, 몸통 지오메트리 UV 에 감긴다 → 곡면을 따라가고 몸과 함께 움직인다).
 * 가로 = 몸 둘레 360°(가운데 = 정면), 세로 = 위→아래. 바탕색은 인스턴스 색(옷 색) 그대로, 여기선 반투명 덧칠만 한다.
 * 모든 무늬 공통: 은은한 배털 그라데이션 + 옆 솔기 박음선 (민자 몸 방지).
 * pat: 0 없음 · 1 턱시도 · 2 호랑이 줄무늬 · 3 젖소 점박이 · 4 하트 · 5 별
 */
export function drawBodyPattern(ctx, w, h, pat = 0, { base = true, belly = true } = {}) {
  const sx = w / 256, sy = h / 256;
  ctx.save();
  ctx.scale(sx, sy);
  const oval = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
  if (base && belly) {
    // 배털: 정면 아래쪽 밝은 타원 (부드러운 가장자리)
    const g = ctx.createRadialGradient(128, 150, 6, 128, 150, 62);
    g.addColorStop(0, "rgba(255, 253, 248, 0.62)");
    g.addColorStop(0.7, "rgba(255, 253, 248, 0.42)");
    g.addColorStop(1, "rgba(255, 253, 248, 0)");
    ctx.fillStyle = g;
    oval(128, 150, 62, 70);
    ctx.fill();
  }
  if (base) {
    // 옆 솔기 박음선 (좌우 측면 세로 점선) + 목 둘레 박음선
    ctx.strokeStyle = "rgba(74, 58, 72, 0.32)";
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    for (const x of [64, 192]) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, 214); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(256, 62); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (pat === 1) {
    // 턱시도: 정면 흰 셔츠 앞판 (V 깃)
    ctx.fillStyle = "rgba(255, 253, 248, 0.94)";
    ctx.beginPath();
    ctx.moveTo(100, 60); ctx.lineTo(128, 96); ctx.lineTo(156, 60);
    ctx.quadraticCurveTo(176, 140, 160, 222); ctx.lineTo(96, 222); ctx.quadraticCurveTo(80, 140, 100, 60);
    ctx.fill();
    ctx.fillStyle = "rgba(74, 58, 72, 0.55)";
    for (const y of [130, 160, 190]) { oval(128, y, 4.5, 4.5); ctx.fill(); }
  } else if (pat === 2) {
    // 호랑이 줄무늬: 옆·뒤를 감싸는 물결 띠 (정면 배는 비움)
    ctx.fillStyle = "rgba(112, 78, 58, 0.72)";
    const stripe = (x, y0, len, lean) => {
      ctx.beginPath();
      ctx.moveTo(x - 7, y0);
      ctx.quadraticCurveTo(x + lean, y0 + len * 0.5, x - 2, y0 + len);
      ctx.quadraticCurveTo(x + lean + 9, y0 + len * 0.5, x + 7, y0);
      ctx.closePath();
      ctx.fill();
    };
    for (const [x, y, len, lean] of [[16, 78, 62, 10], [44, 96, 70, -8], [72, 82, 46, 8], [184, 82, 46, -8], [212, 96, 70, 8], [240, 78, 62, -10], [16, 160, 44, -6], [240, 160, 44, 6], [44, 178, 34, 6], [212, 178, 34, -6]]) stripe(x, y, len, lean);
    // 정면에서도 보이게: 가슴 양옆 짧은 줄무늬 (배 가운데는 비움)
    for (const [x, y, len, lean] of [[94, 74, 30, 6], [162, 74, 30, -6], [88, 112, 26, -5], [168, 112, 26, 5]]) stripe(x, y, len, lean);
  } else if (pat === 3) {
    // 젖소 점박이: 몸 전체에 흩어진 불규칙 반점 (둘레를 넘어가는 반점은 반대편에도 그려 이음새 없앰)
    ctx.fillStyle = "rgba(78, 66, 82, 0.82)";
    const blob = (x, y, r) => {
      for (const ox of [0, -256, 256]) {
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const rr = r * (0.78 + 0.22 * Math.sin(a * 3 + x));
          const px = x + ox + Math.cos(a) * rr * 1.15, py = y + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.fill();
      }
    };
    for (const [x, y, r] of [[96, 100, 17], [158, 170, 21], [22, 130, 22], [222, 92, 18], [198, 190, 14], [62, 196, 15], [250, 150, 12]]) blob(x, y, r);
  } else if (pat === 4) {
    // 하트 패치: 가슴 중앙 봉제 하트 + 테두리 박음선
    ctx.fillStyle = "rgba(244, 153, 178, 0.95)";
    ctx.beginPath();
    ctx.moveTo(128, 150);
    ctx.bezierCurveTo(92, 124, 104, 92, 128, 108);
    ctx.bezierCurveTo(152, 92, 164, 124, 128, 150);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 253, 248, 0.85)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.stroke(); ctx.setLineDash([]);
  } else if (pat === 5) {
    // 별 패치: 가슴 중앙 버터 별 + 박음선
    ctx.fillStyle = "rgba(247, 212, 120, 0.96)";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 11 : 26;
      const px = 128 + Math.cos(a) * r, py = 124 + Math.sin(a) * r * 1.1;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255, 253, 248, 0.85)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  // 천 결·목 아래·겨드랑이 음영·바느질 (옷감·손발·얼굴과 같은 [7,5] 바느질)
  if (base) drawBodyDetailLayer(ctx, w, h);
}

export const BODY_PATTERN_COUNT = 6;

function createBodyPatternTexture(pat, opts) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawBodyPattern(ctx, 256, 256, pat, opts);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/** 손·발 앞쪽 박음선 (손가락·발가락 구분) — 봉제인형 손발 */
/**
 * 가구 결 텍스처 (흰 바탕 회색조, 128px 이음매 없는 타일). 색에 곱해 옅은 손그림 결만 남긴다 — 사진 질감·과한 디테일 금지.
 * 나무: 가로로 흐르는 물결 결 몇 줄 + 작은 옹이 하나. 천: 16px 간격 리넨 짜임.
 */
function seededRand(seed) {
  let t = seed >>> 0;
  return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; };
}
function createWoodGrainTexture() {
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S; canvas.height = S;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const r = seededRand(7);
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const y0 = (i + 0.3 + r() * 0.5) * S / 9;
    const amp = 1.2 + r() * 2.2, ph = r() * Math.PI * 2, per = 1 + Math.floor(r() * 2);
    ctx.strokeStyle = `rgba(90, 70, 50, ${0.07 + r() * 0.06})`;
    ctx.lineWidth = 0.9 + r() * 1.3;
    for (const dy of [-S, 0, S]) {
      ctx.beginPath();
      for (let x = 0; x <= S; x += 4) {
        const y = y0 + dy + Math.sin(x / S * Math.PI * 2 * per + ph) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  // 옹이: 가운데 근처 작은 타원 두 겹 (가장자리에 안 닿아 이음매가 안 생긴다)
  ctx.strokeStyle = "rgba(90, 70, 50, 0.12)";
  ctx.lineWidth = 1.1;
  for (const [rx, ry] of [[7, 3.2], [3.6, 1.6]]) { ctx.beginPath(); ctx.ellipse(78, 60, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
function createClothWeaveTexture() {
  const S = 128, C = 16;
  const canvas = document.createElement("canvas");
  canvas.width = S; canvas.height = S;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const r = seededRand(11);
  // 리넨 짜임: 가로·세로 실 줄이 살짝 흔들리며 겹친다 (16px 간격, 아주 옅게)
  ctx.lineCap = "round";
  for (const vertical of [false, true]) {
    for (let i = 0; i < S / C; i++) {
      const o = i * C + C / 2 + (r() - 0.5) * 3;
      ctx.strokeStyle = `rgba(80, 70, 80, ${0.07 + r() * 0.04})`;
      ctx.lineWidth = 2.2 + r() * 1.4;
      ctx.beginPath();
      for (let t = 0; t <= S; t += 8) {
        const w = Math.sin(t / S * Math.PI * 2 * 2 + i) * 0.8;
        if (vertical) { if (t === 0) ctx.moveTo(o + w, t); else ctx.lineTo(o + w, t); }
        else { if (t === 0) ctx.moveTo(t, o + w); else ctx.lineTo(t, o + w); }
      }
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createPawStitchTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.strokeStyle = "rgba(74, 58, 72, 0.5)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const x of [56, 72]) { ctx.beginPath(); ctx.moveTo(x, 46); ctx.lineTo(x, 66); ctx.stroke(); }
  // 발등 위 밝은 하이라이트 (털 결)
  const g = ctx.createRadialGradient(64, 40, 2, 64, 40, 30);
  g.addColorStop(0, "rgba(255, 253, 248, 0.28)");
  g.addColorStop(1, "rgba(255, 253, 248, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  drawPawDetailLayer(ctx, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// ── 한국 보도블록 바닥 무늬 (제미나이 의뢰 outdoor-paver-round-3, 원본 docs/gemini/outdoor-paver-round-3-answer.js) ──
// 인도(walk)·골목(alley)·횡단보도 앞 점자블록(tactile). 128px 한 장이 바닥 2×2 단위를 덮고, 셰이더가 월드 x·z 로 반복한다.
const PAVER_LOOK = Object.freeze({
  // 큰길 인도: 기존 #EFE6DC 평균 명도 유지 + 은은한 장밋빛 포인트 블록
  walk: {
    blocks: ["#F1E8DF", "#EFE6DC", "#ECE2D8", "#F3EBE2"],
    accent: "#EAD8D3",
    grout: "#DDD2C6",
  },
  // 동네 골목: 기존 #E6DBD0 평균 명도 유지 + 연한 살구 포인트 블록
  alley: {
    blocks: ["#E8DDD2", "#E6DBD0", "#E2D6CA", "#EBE1D6"],
    accent: "#E5D0BD",
    grout: "#D4C7BA",
  },
  // 점자블록: 차분한 파스텔 버터색 바탕 + 한 톤 진한 점·이음매
  tactile: {
    base: "#F0D98E",
    dot: "#E2C46F",
    grout: "#D6BC70",
  },
});

// P-1 보도블록 타일 (4×8 반 칸 엇갈림 벽돌 쌓기, 상하좌우 이음새 없음)
function drawPaverTile(ctx, S, look) {
  const cols = 4;
  const rows = 8;
  const bw = S / cols;
  const bh = S / rows;
  const g = S / 64;
  const halfG = g / 2;

  ctx.fillStyle = look.grout;
  ctx.fillRect(0, 0, S, S);

  for (let row = 0; row < rows; row++) {
    const shift = (row % 2) * (bw / 2);
    const y = row * bh + halfG;
    for (let col = 0; col < cols; col++) {
      const x = col * bw + shift;
      const isAccent = (row === 2 && col === 1) || (row === 6 && col === 3);
      ctx.fillStyle = isAccent
        ? look.accent
        : look.blocks[(row * 3 + col * 5) % look.blocks.length];

      ctx.fillRect(x + halfG, y, bw - g, bh - g);
      // 홀수 줄 오른쪽 경계를 넘는 블록은 왼쪽 끝에도 같은 색으로 이어 그리기
      if (x + bw > S) {
        ctx.fillRect(x - S + halfG, y, bw - g, bh - g);
      }
    }
  }
}

// P-2 노란 점형 점자블록 타일 (2×2 정사각 블록, 블록당 4×4 둥근 점)
function drawTactileTile(ctx, S, look) {
  const cells = 2;
  const dots = 4;
  const cell = S / cells;
  const g = S / 64;
  const halfG = g / 2;
  const inner = cell - g;
  const step = inner / dots;
  const r = step * 0.27;

  ctx.fillStyle = look.grout;
  ctx.fillRect(0, 0, S, S);

  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const bx = cx * cell + halfG;
      const by = cy * cell + halfG;

      ctx.fillStyle = look.base;
      ctx.fillRect(bx, by, inner, inner);

      ctx.fillStyle = look.dot;
      for (let dr = 0; dr < dots; dr++) {
        for (let dc = 0; dc < dots; dc++) {
          ctx.beginPath();
          ctx.arc(bx + (dc + 0.5) * step, by + (dr + 0.5) * step, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

/** 바닥 무늬 텍스처 (브라우저 밖이면 null → 무늬 없이 단색). userData.avg = 평균 색 (인스턴스 색에 결만 곱하려고) */
function createGroundTileTexture(draw, look) {
  if (typeof document === "undefined") return null;
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, S, look);
  const px = ctx.getImageData(0, 0, S, S).data;
  let r = 0, g = 0, bl = 0;
  for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; bl += px[i + 2]; }
  const n = (px.length / 4) * 255;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4; // 비스듬히 내려다봐도 줄눈이 뭉개지거나 지글거리지 않게
  // 셰이더는 sRGB 텍스처를 선형으로 읽는다 → 평균도 선형으로
  texture.userData.avg = new THREE.Color().setRGB(r / n, g / n, bl / n, THREE.SRGBColorSpace);
  texture.needsUpdate = true;
  return texture;
}

/** 옷 16벌 옷감 4×4 아틀라스 (512×512, 한 칸 128 — 화면 속 옷은 수십 픽셀이라 1024는 메모리만 4배였음 · 12-08 성능 점검). cloth: 흰 바탕 회색조 원단, motif: 투명 바탕 앞 장식 → 셰이더가 겹쳐 옷 색에 곱함 */
function createOutfitFabricTexture(layer = "cloth") {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawOutfitFabricAtlas(ctx, 128, layer);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** 원단·앞 장식 아틀라스 한 쌍 (브라우저 밖이면 null → 옷감 없음) */
function createOutfitFabricPair() {
  const cloth = createOutfitFabricTexture("cloth");
  if (!cloth) return null;
  return { cloth, motif: createOutfitFabricTexture("motif"), dispose() { cloth.dispose(); this.motif?.dispose(); } };
}

/** 발바닥 젤리 패드 텍스처 (앉은 자세에서 앞쪽으로 보이는 핑크 발바닥 콩 3개 + 큰 패드) */
function createPawPadTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const drawBean = (x, y, rx, ry, rot = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = "#F3A2B6";
    ctx.strokeStyle = "#D98299";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 248, 244, 0.52)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.25, -ry * 0.28, rx * 0.3, ry * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  // 큰 발바닥 메인 패드 + 발가락 젤리 3개 (CircleGeometry +Y = 위쪽 발가락 방향)
  drawBean(64, 78, 26, 21, 0);
  drawBean(35, 44, 11, 14, -0.32);
  drawBean(64, 34, 11, 14, 0);
  drawBean(93, 44, 11, 14, 0.32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
/**
 * 태극기 텍스처 (국경일 게양대·손 태극기). 규격대로 그린다: 가로 3 : 세로 2, 태극 지름 = 세로의 1/2,
 * 태극은 대각선(왼쪽 위 → 오른쪽 아래)을 따라 위 빨강·아래 파랑, 괘는 왼쪽 위 건 · 오른쪽 아래 곤 · 오른쪽 위 감 · 왼쪽 아래 리.
 * 괘 길이 = 지름의 1/2, 두께 = 지름의 1/3(효 1/12, 사이 1/24), 태극과 괘 사이 = 지름의 1/4. 괘 색은 순흑 대신 차콜.
 */
function createTaegeukTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const D = 256, R = D / 2, th = Math.atan2(2, 3);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 768, 512);
  ctx.translate(384, 256);
  ctx.save();
  ctx.rotate(th);
  ctx.fillStyle = "#CD2E3A";
  ctx.beginPath(); ctx.arc(0, 0, R, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#0047A0";
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI); ctx.fill();
  ctx.fillStyle = "#CD2E3A";
  ctx.beginPath(); ctx.arc(-R / 2, 0, R / 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0047A0";
  ctx.beginPath(); ctx.arc(R / 2, 0, R / 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 괘: [각도, 효 3개가 이어졌는지(태극에 가까운 쪽부터)]
  const bar = D / 12, gap = D / 24, len = D / 2, dist = R + D / 4;
  const trigrams = [[th + Math.PI, [1, 1, 1]], [th, [0, 0, 0]], [-th, [0, 1, 0]], [Math.PI - th, [1, 0, 1]]];
  ctx.fillStyle = "#23211f";
  for (const [ang, lines] of trigrams) {
    ctx.save();
    ctx.rotate(ang);
    for (let i = 0; i < 3; i++) {
      const x0 = dist + i * (bar + gap);
      if (lines[i]) ctx.fillRect(x0, -len / 2, bar, len);
      else { ctx.fillRect(x0, -len / 2, bar, (len - gap) / 2); ctx.fillRect(x0, gap / 2, bar, (len - gap) / 2); }
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
function createShadowDiscTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, "rgba(110, 100, 96, 0.34)");
  g.addColorStop(0.55, "rgba(110, 100, 96, 0.16)");
  g.addColorStop(1, "rgba(110, 100, 96, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** 가로등 빛 웅덩이: 가운데 따뜻한 빛이 가장자리로 사라지는 원 (128px) */
function createLampPoolTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, "rgba(255, 228, 170, 0.66)");
  g.addColorStop(0.45, "rgba(255, 218, 160, 0.32)");
  g.addColorStop(1, "rgba(255, 210, 150, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const ZONE_FLOOR = {
  starter: ["#EBF2E4", "#E3ECDB"],
  solo: ["#FBE9F0", "#F5DFE8"],
  couple: ["#E3F3EC", "#D8EDE4"],
  guild: ["#EFE8F8", "#E7DEF3"],
  island: ["#FAF2E8", "#F3E9DC"],
  vip: ["#FCF2D9", "#F7E9C8"],
  ...Object.fromEntries(RANK_ZONE_PROPOSALS.map((z) => [z.id, z.floorPair])),
};
// 의자 밑 러그 (구역 바닥보다 한 톤 밝은 파스텔)
const ZONE_RUG = {
  starter: "#D3EBD8", solo: "#F9DCE7", couple: "#D3EEE2", guild: "#E6DCF4", island: "#E9E0F7", vip: "#FBEDC9",
  ...Object.fromEntries(RANK_ZONE_PROPOSALS.map((z) => [z.id, z.rug])),
};
const ZONE_ACCENT = {
  starter: PALETTE.mint, solo: PALETTE.pink, couple: PALETTE.mint, guild: PALETTE.lavender, island: PALETTE.lavender, vip: PALETTE.butter,
  ...Object.fromEntries(RANK_ZONE_PROPOSALS.map((z) => [z.id, z.accent])),
};
const LOCKED_FLOOR = ["#ECE0D1", "#E5D7C6"];
// 3층 프로층: 차분한 회보라 바닥 · 크림 칸막이 · 관람석 (왼쪽 단 로즈팀, 오른쪽 단 스카이팀 색)
const F3_FLOOR = ["#D6DCEE", "#CDD4EA"];
const F3_FENCE = "#F7F2FB";
const F3_GATE_TILES = 3;
// 관객이 앉는 순서: 단마다 가운데 통로 쪽부터 섞어서 (꽉 차지 않아도 고르게 보이게)
// 3층 소품 자리 (월드 px): 스튜디오·아레나 사이 뒷벽, 계단과 관람석 사이 빈 바닥
const F3_PROPS = [["trophy_wall", 344, 58, 0], ["photo_zone", 344, 340, 0], ["merch_display", 344, 430, 0]];
/** 3층 왼쪽 아래 팬 라운지 (px, ry). 왼쪽 벽 = x 0, 소품 앞면이 매장 안쪽(+X)을 본다 */
const F3_LOUNGE = [
  ["signature_wall", 2.4, 352, Math.PI / 2],
  ["fan_snack_bar", 30, 400, Math.PI / 2],
  ["merch_stall", 30, 470, Math.PI / 2],
  ["highlight_tv", 104, 506, 0],
];
/** 아레나 응원 매대 4칸 (월드 px, 제미나이 drawRankFloorProp): 오른쪽 벽을 따라 관람석 옆, 앞면이 매장 안쪽(−X) */
const F3_STALL_SLOTS = { popcorn: [778, 352], hotdog: [778, 396], nuggets: [778, 440], team_drink: [778, 484] };
/** 선수단 회식 상 자리 (계단 옆 대기 라운지를 회식 동안 대신한다) */
const F3_FEAST = [176, 396];
/** 회식 중인지: 회식을 쏜 뒤 다음 경기 전까지 (경기 중엔 선수가 아레나에 있다) */
function feastOn(state) {
  const e = state.esports;
  return Boolean(e?.founded && e.feastBuff && e.players?.length >= 5 && !isMatchLive(state));
}
const F3_STAND_ORDER = (() => {
  const order = [];
  for (let row = 0; row < 4; row++) for (const c of [3, 4, 1, 6, 2, 5, 0, 7]) order.push(row * 8 + c);
  return order;
})();
const F3_SPECTATOR_AVATARS = ["010545", "7009a3", "100350", "800899", "942899", "500620", "200410"];
// 구역 바닥 줄눈 (타일 사이 얇은 선 — 바닥색보다 한 톤 진하게)
const ZONE_GROUT = {
  starter: "#D3DFC9", solo: "#EBCBD8", couple: "#C4E0D3", guild: "#D8CDEA", island: "#E8D9C6", vip: "#EDD9AE",
  ...Object.fromEntries(RANK_ZONE_PROPOSALS.map((z) => [z.id, z.grout])),
};
// 매점 주방 바닥: 흰·연분홍 체크 타일 (홀 나무 바닥과 구분)
const KITCHEN_FLOOR = ["#FFFFFF", "#F4E3EE"];

// ── 바닥재·벽지 모양 (tycoon-interior.mjs 의 FLOOR_STYLES / WALL_STYLES 와 같은 id) ──────────
// 구역마다 다른 색은 pastel(구역 체크)·carpet(구역 카펫)만. 나머지 재질은 어디에 깔아도 같은 색.
const LOBBY_PASTEL = { a: PALETTE.woodWarm, b: "#EBD5BE", grout: PALETTE.woodDeep };
const ZONE_CARPET = {
  lobby: "#E7D3C8", starter: "#C4E0C9", solo: "#F3CBD9", couple: "#BFE3D3", guild: "#D6C9EE", island: "#E2D3F1", vip: "#F4DCA6",
  ...Object.fromEntries(RANK_ZONE_PROPOSALS.map((z) => [z.id, z.rug])),
};
const FLOOR_LOOK = {
  plain: { a: "#F4F2EF", b: "#EDEAE6", grout: "#D9D4CE" },
  concrete: { slabs: ["#E3E0DB", "#E1DED9", "#E5E2DD"], grout: "#D3CEC7" },
  oak_wide: { planks: ["#EAD9C3", "#E7D5BE", "#ECDCC7", "#E5D2BA"], grout: "#CDB698" },
  greige_tile: { a: "#DED8D0", b: "#DBD5CD", grout: "#CBC4BB" },
  wood: { planks: ["#E9C9A4", "#E2BD95", "#EDD2B0", "#DDB58C"], grout: "#BC9470" },
  // 12-08: 어둡고 네모 무늬로 읽히던 것 → 밝은 꿀색, 열마다 방향이 바뀌는 V자 줄
  herringbone: { slats: ["#E9C9A0", "#E3BE91", "#EDD2AE"], grout: "#CDA77F" },
  terrazzo: { a: "#F4F0EA", b: "#F1ECE5", grout: "#DCD3C9", chips: ["#E8A7B5", "#9CC4E2", "#B9DDC6", "#F2D48A", "#C9B8E8"] },
  // 12-08: 무료 흰 타일과 구분이 안 되던 것 → 웜 화이트 판 + 또렷한 결 + 금색 줄눈(판 이음매)
  // 12-08 2차 (사용자 「마블 별로」): 긁힌 줄 + 금 격자 → 흰·장밋빛 판 번갈이 + 판 모서리 금테 마름모 + 판 사이 연한 줄눈
  marble: { slabs: ["#FAF6F2", "#F7F1EC"], rose: ["#F5EAE6", "#F3E6E2"], grout: "#E6DAD3", inlay: "#D8CDEA", inlayRim: "#E2C58C" },
  // 프리미엄 (축 13): 색이 아니라 입체·조명 반응이 다르다
  rgb_tile: { a: "#6E6788", b: "#686182", grout: "#4F4966", hi: "#7F7899", led: ["#8FE6F2", "#F6A6D6"], ledDay: "#A49CC6" },
  checker_plate: { slabs: ["#D3CDC5", "#CBC5BD", "#D8D2CB"], grout: "#ABA59D", speck: ["#B8B1A9", "#E4DFD8"], rivet: "#9C9790" },
  daecheong: { planks: ["#DCB78D", "#D4AD82", "#E1BF98"], grout: "#B8916A", beam: "#AE8460" },
};
// 바닥을 그리는 동안 밤인지 (조명 반응 마감: RGB 줄눈 LED). rebuildStatic 이 그릴 때마다 맞춘다
let paintNight = false;
/** 구역(또는 로비)의 바닥 팔레트 */
function floorPalette(style, areaId) {
  if (style === "pastel") return areaId === "lobby" ? LOBBY_PASTEL : { a: ZONE_FLOOR[areaId][0], b: ZONE_FLOOR[areaId][1], grout: ZONE_GROUT[areaId] };
  if (style === "carpet") { const c = ZONE_CARPET[areaId] || ZONE_CARPET.lobby; return { a: c, b: c, grout: c }; }
  return FLOOR_LOOK[style] || FLOOR_LOOK.plain;
}
const fhash = (a, b, c = 0) => (((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) >>> 0);

/** 바닥 한 칸(최대 1×1, 구역 가장자리는 잘린 칸) 그리기 — 칸 좌표 (i, j) 로 무늬를 이어 붙인다 */
function paintCell(b, style, P, x0, z0, w, h, i, j, y) {
  const cx = x0 + w / 2, cz = z0 + h / 2;
  switch (style) {
    case "carpet": {
      // 12-08 2차 (사용자 「카펫 별로」): 바둑판 음영 → 한 색으로 깔린 카펫 + 은은한 마름모 격자 무늬 (구역 테두리 띠는 zoneFloor)
      b.add("plane", "std", P.a, cx, y, cz, w + 0.002, 1, h + 0.002);
      if (w > 0.5 && h > 0.5) b.add("plane", "std", mixHex(P.a, "#FFFFFF", 0.16), cx, y + 0.001, cz, 0.26, 1, 0.26); // 등각 시점에선 돌리지 않은 네모가 마름모로 보인다
      b.add("plane", "std", mixHex(P.a, "#6B5560", 0.07), x0, y + 0.001, z0, 0.1, 1, 0.1);
      return;
    }
    case "wood":
    case "oak_wide": {
      // 반 칸 폭 널빤지 두 줄 · 줄마다 이음매를 한 칸씩 엇갈린다
      for (let k = 0; k < 2; k++) {
        const r = j * 2 + k;
        const seamL = (i + r) % 2 === 0, seamR = (i + 1 + r) % 2 === 0;
        const xa = x0 + (seamL ? 0.012 : 0), xb = x0 + w - (seamR ? 0.012 : 0);
        const plank = Math.floor((i + (r % 2)) / 2);
        b.add("plane", "std", P.planks[fhash(plank, r) % 4], (xa + xb) / 2, y, z0 + h * (k + 0.5) / 2, xb - xa, 1, h / 2 - 0.022);
      }
      return;
    }
    case "herringbone":
      for (let a = 0; a < 2; a++) {
        for (let c = 0; c < 2; c++) {
          const ry = ((a + i * 2) % 2 ? 1 : -1) * Math.PI / 4; // 열(반 칸)마다 방향이 바뀌어 위아래로 V자 줄이 생긴다
          b.add("plane", "std", P.slats[fhash(i, j, a * 2 + c) % 3], x0 + w * (a + 0.5) / 2, y, z0 + h * (c + 0.5) / 2, 0.6 * Math.min(1, w * 1.2), 1, 0.19, ry);
        }
      }
      return;
    case "terrazzo": {
      b.add("plane", "std", (i + j) % 2 ? P.b : P.a, cx, y, cz, w - 0.03, 1, h - 0.03);
      for (let k = 0; k < 3; k++) {
        const hsh = fhash(i, j, k + 3);
        const px = x0 + w * (0.18 + ((hsh % 64) / 64) * 0.64), pz = z0 + h * (0.18 + (((hsh >> 6) % 64) / 64) * 0.64);
        const s = 0.08 + ((hsh >> 12) % 5) * 0.02;
        b.add("plane", "std", P.chips[(hsh >> 15) % P.chips.length], px, y + 0.001, pz, s, 1, s * 0.8, ((hsh >> 18) % 8) * 0.4);
      }
      return;
    }
    case "marble": {
      // 2×2칸 판: 흰 판과 장밋빛 판을 바둑판으로 번갈아 (이음매는 짝수 칸 경계에만, 연한 줄눈)
      const si = i >> 1, sj = j >> 1, rose = (si + sj) % 2 === 1;
      const gx0 = i % 2 === 0 ? 0.01 : 0, gx1 = i % 2 === 1 ? 0.01 : 0;
      const gz0 = j % 2 === 0 ? 0.01 : 0, gz1 = j % 2 === 1 ? 0.01 : 0;
      const slab = (rose ? P.rose : P.slabs)[fhash(si, sj) % 2];
      b.add("plane", "std", slab, x0 + gx0 + (w - gx0 - gx1) / 2, y, z0 + gz0 + (h - gz0 - gz1) / 2, w - gx0 - gx1, 1, h - gz0 - gz1);
      // (결 줄은 등각 시점에서 긁힌 자국처럼 보여 넣지 않는다 — 두 톤 판 + 금테 마름모로 대리석을 읽힌다)
      // 판 네 귀가 만나는 곳: 금테 두른 라벤더 마름모
      if (i % 2 === 0 && j % 2 === 0 && i > 0 && j > 0) {
        b.add("plane", "std", P.inlayRim, x0, y + 0.0015, z0, 0.42, 1, 0.42); // 화면에서 마름모
        b.add("plane", "std", P.inlay, x0, y + 0.002, z0, 0.32, 1, 0.32);
      }
      return;
    }
    case "concrete": {
      // 2×2 칸 크기 판 (이음매는 짝수 칸 경계에만) + 몇 칸에 흐르는 결
      const gx0 = i % 2 === 0 ? 0.012 : 0, gx1 = i % 2 === 1 ? 0.012 : 0;
      const gz0 = j % 2 === 0 ? 0.012 : 0, gz1 = j % 2 === 1 ? 0.012 : 0;
      b.add("plane", "std", P.slabs[fhash(i >> 1, j >> 1) % 3], x0 + gx0 + (w - gx0 - gx1) / 2, y, z0 + gz0 + (h - gz0 - gz1) / 2, w - gx0 - gx1, 1, h - gz0 - gz1);
      const v = fhash(i, j, 7);
      if (P.vein && v % 3 === 0) b.add("plane", "std", P.vein, cx, y + 0.001, cz, 0.035, 1, 0.85 * Math.min(w, h), (v % 6) * Math.PI / 6);
      return;
    }
    case "rgb_tile": {
      // 차분한 라벤더 슬레이트 타일 + 위쪽 모서리 밝은 턱 + 3칸마다 이어지는 네온 줄 (낮엔 파스텔, 밤엔 빛남)
      b.add("plane", "std", (i + j) % 2 ? P.b : P.a, cx, y, cz, w - 0.05, 1, h - 0.05);
      b.add("plane", "std", P.hi, cx, y + 0.0005, z0 + 0.05, w - 0.08, 1, 0.04);
      b.add("plane", "std", P.hi, x0 + 0.05, y + 0.0005, cz, 0.04, 1, h - 0.08);
      if (j % 3 === 0) b.add("plane", paintNight ? "glow" : "std", paintNight ? P.led[(j / 3) % 2] : P.ledDay, cx, y + 0.001, z0 + 0.012, w + 0.002, 1, 0.05);
      return;
    }
    case "checker_plate": {
      // 2×2칸짜리 큰 콘크리트 판 + 판 모서리 리벳 + 골재 점 (매끈한 로프트 바닥)
      const si = i >> 1, sj = j >> 1;
      b.add("plane", "std", P.slabs[fhash(si, sj) % 3], cx, y, cz, w + 0.002, 1, h + 0.002);
      if (i % 2 === 0) b.add("plane", "std", P.grout, x0 + 0.015, y + 0.0005, cz, 0.03, 1, h);
      if (j % 2 === 0) b.add("plane", "std", P.grout, cx, y + 0.0005, z0 + 0.015, w, 1, 0.03);
      if (i % 2 === 0 && j % 2 === 0) b.add("cyl", "std", P.rivet, x0 + 0.12, y + 0.004, z0 + 0.12, 0.07, 0.008, 0.07);
      for (let k = 0; k < 2; k++) {
        const hsh = fhash(i, j, k + 7);
        b.add("cyl", "std", P.speck[k], x0 + 0.15 + (hsh % 70) / 100, y + 0.001, z0 + 0.15 + ((hsh >> 7) % 70) / 100, 0.045, 0.002, 0.045);
      }
      return;
    }
    case "daecheong": {
      // 꿀색 짧은 마루널 3장 + 2칸마다 살짝 도드라진 귀틀
      for (let k = 0; k < 3; k++) b.add("plane", "std", P.planks[fhash(i, j, k) % 3], x0 + w * (k + 0.5) / 3, y, cz, w / 3 - 0.018, 1, h - 0.018);
      if (j % 2 === 0) b.add("box", "std", P.beam, cx, y + 0.012, z0 + 0.03, w + 0.002, 0.024, 0.06);
      if (i % 3 === 0) b.add("box", "std", P.beam, x0 + 0.03, y + 0.012, cz, 0.06, 0.024, h + 0.002);
      return;
    }
    default: // plain · pastel: 줄눈 있는 체크
      b.add("plane", "std", (i + j) % 2 ? P.b : P.a, cx, y, cz, w - 0.03, 1, h - 0.03);
  }
}

/** 벽지: 윗벽 색 · 웨인스코팅(하부 패널) · 줄눈 · 무늬 */
const WALL_LOOK = {
  plain: { wall: "#F5F3F0", wain: "#EDEAE6", seam: "#E0DBD5" },
  pastel: { wall: "#F0E8F6", wain: "#F1E1EC", seam: "#E2D2E6" }, // 「라벤더 페인트」인데 크림색이던 것 → 연보라 (12-08)
  greige: { wall: "#E9E4DD", wain: "#E2DCD4", seam: "#D7D0C7" },
  white_wood: { wall: "#F7F5F1", wain: "#F7F5F1", seam: "#F7F5F1" },
  microcement: { wall: "#DDD9D3", wain: "#D4CFC8", seam: "#C8C2BA" },
  stripe: { wall: "#F4FAF6", wain: "#F1E6F0", seam: "#E6D6E8", stripe: "#CDEAD8" },
  dots: { wall: "#FBF6EC", wain: "#EEE3F2", seam: "#E2D2E6", dot: "#F4D98E" },
  panel: { wall: "#FAF4EC", wain: "#DDB892", seam: "#C49C74", tall: true },
  stars: { wall: "#CEC5EE", wain: "#B8ADE0", seam: "#A99DD6", star: "#FFE8A6" },
  // 프리미엄 (축 13): LED 띠(밤에 빛남) · 튀어나온 벽돌 · 입체 창살
  rgb_panel: { wall: "#958EB2", wain: "#7D7699", seam: "#A59EC0", led: ["#8FE6F2", "#F6A6D6", "#C3B3F5"], ledDay: "#A49CC6" },
  brick: { wall: "#F3E6DC", wain: "#8E8882", seam: "#7A746E", brick: ["#E8B8A4", "#EDC3B0", "#E2AE99"], tall: true },
  hanok_lattice: { wall: "#FBF4E4", wain: "#C49A72", seam: "#AD835E", lattice: "#B48A64", thin: true },
};
const TIER_TINT = { 1: PALETTE.lavender, 2: PALETTE.pink, 3: PALETTE.butter };

const WALL_H = 3.2;
const BACK_WALL_Y = 48; // 월드 px: 이 위쪽은 2D 시절 뒷벽 영역

// ── 길모퉁이 거리 배치 (씬 단위 사각형 x0..x1 · z0..z1) ────────────────────────
// 매장 앞(+z)·오른쪽(+x)이 차도, 뒤·왼쪽은 골목 너머 상가. 건물(lots)은 차도·보도·골목·매장과
// 겹치지 않는다 (tests/tycoon-renderer-3d.test.mjs 가 검사). 좌표를 바꿀 땐 이 표만 고친다.
export const STREET = Object.freeze({
  store: { x0: -25.6, x1: 25.6, z0: -15, z1: 18 },
  roads: [
    { id: "front", x0: -300, x1: 300, z0: 23, z1: 30.2 },
    { id: "side", x0: 31.2, x1: 38.4, z0: -300, z1: 300 },
  ],
  walks: [
    { id: "front", x0: -300, x1: 31.2, z0: 17.8, z1: 23 },
    // 오른쪽 보도는 매장 외벽 바깥면(25.55)에 붙는다 (예전엔 0.45 틈으로 잔디가 보였다)
    { id: "side", x0: 25.55, x1: 31.2, z0: -300, z1: 17.8 },
    { id: "far", x0: -300, x1: 31.2, z0: 30.2, z1: 32.9 },
    { id: "farSide", x0: 25.55, x1: 31.2, z0: 32.9, z1: 300 },
    { id: "park", x0: 38.4, x1: 41.6, z0: -300, z1: 23 },
    { id: "parkFront", x0: 41.6, x1: 300, z0: 17.8, z1: 23 },
    { id: "corner", x0: 38.4, x1: 300, z0: 30.2, z1: 32.9 },
    { id: "cornerSide", x0: 38.4, x1: 41.6, z0: 32.9, z1: 300 },
  ],
  alleys: [
    { id: "back", x0: -29.5, x1: 26, z0: -18.5, z1: -15 },
    { id: "left", x0: -29.5, x1: -25.6, z0: -18.5, z1: 17.8 },
    // 동네 안길: 첫 줄 뒤 가로 안길 · 왼쪽 첫 줄 바깥 세로 안길 (뒷줄 건물 정면이 앞줄에 가리지 않게 넉넉히 띄운다)
    { id: "lane", x0: -60, x1: 26, z0: -33, z1: -26.5 },
    { id: "leftLane", x0: -46, x1: -38.5, z0: -26.5, z1: 17.8 },
    // 건물 사이 샛길 (뒷골목과 안길을 잇는다)
    { id: "gap1", x0: -15, x1: -12, z0: -26.5, z1: -18.5 },
    { id: "gap2", x0: -1.5, x1: 1.5, z0: -26.5, z1: -18.5 },
    { id: "gap3", x0: 10.5, x1: 13.5, z0: -26.5, z1: -18.5 },
    { id: "gap4", x0: -38.5, x1: -29.5, z0: -19.5, z1: -16.5 },
    { id: "gap5", x0: -38.5, x1: -29.5, z0: -4, z1: -1 },
  ],
  // face: 가게 정면 방향. +z = 뒷골목 쪽, +x = 왼쪽 골목 쪽 (둘 다 카메라를 향한다)
  lots: [
    { id: "flower", kind: "flower", x0: -25, x1: -15, z0: -26.5, z1: -18.5, face: "+z", h: 4.8, floors: 2, wall: "#F9D7E4" },
    { id: "mart", kind: "mart", x0: -12, x1: -1.5, z0: -26.5, z1: -18.5, face: "+z", h: 3.7, floors: 1, wall: "#E3F3EA" },
    { id: "snack", kind: "snack", x0: 1.5, x1: 10.5, z0: -26.5, z1: -18.5, face: "+z", h: 4.6, floors: 2, wall: "#FBEBC4" },
    { id: "laundry", kind: "laundry", x0: 13.5, x1: 23.5, z0: -26.5, z1: -18.5, face: "+z", h: 5.6, floors: 3, wall: "#DCE3F7" },
    { id: "house", kind: "house", x0: -38.5, x1: -30.5, z0: -26.5, z1: -19.5, face: "+x", h: 4.8, floors: 2, wall: "#FBDCCB" },
    { id: "cafe", kind: "cafe", x0: -38.5, x1: -30.5, z0: -16.5, z1: -4, face: "+x", h: 4.6, floors: 2, wall: "#EBD7F2" },
    { id: "academy", kind: "academy", x0: -38.5, x1: -30.5, z0: -1, z1: 14, face: "+x", h: 6, floors: 3, wall: "#D2EEDF" },
    // 두 번째 줄: 안길 건너 주택가 (모바일 세로 화면 위쪽이 빈 잔디로 남지 않게). 사이사이 마당을 두어 한 채씩 보이게
    { id: "apt1", kind: "bathhouse", x0: -27, x1: -9, z0: -43, z1: -33, face: "+z", h: 6, floors: 3, wall: "#F3E3EC" },
    { id: "apt2", kind: "villa", x0: -5, x1: 8.5, z0: -43, z1: -33, face: "+z", h: 6.6, floors: 3, wall: "#E4EAF6" },
    { id: "apt3", kind: "rooftop", x0: 12.5, x1: 25, z0: -43, z1: -33, face: "+z", h: 7.4, floors: 4, wall: "#EEF0DC" },
    { id: "hanok2", kind: "hanok", x0: -43, x1: -32, z0: -41.5, z1: -34, face: "+z", h: 3.4, floors: 1, wall: "#F7F1E8" },
    { id: "bookstore", kind: "bookstore", x0: -58, x1: -47, z0: -42.5, z1: -34, face: "+z", h: 4.4, floors: 2, wall: "#DDE8E4" },
    { id: "apt4", kind: "villa", x0: -56, x1: -46, z0: 0, z1: 14, face: "+x", h: 7.6, floors: 4, wall: "#F6E6D6" },
    { id: "apt5", kind: "brick", x0: -57, x1: -46, z0: -24, z1: -4, face: "+x", h: 6.4, floors: 3, wall: "#E6DDF3" },
    // 길 건너 동네: 경쟁 PC방 양옆 주택 + 뒤쪽 주택가 (예전엔 빈 잔디밭이었다). 차도·경쟁점을 가리지 않게 낮게 짓는다
    { id: "farHouse1", kind: "house", x0: -25, x1: -16.5, z0: 34.5, z1: 41, face: "+z", h: 4.2, floors: 2, wall: "#FBE7C9" },
    { id: "farHouse2", kind: "brick", x0: -38, x1: -28.5, z0: 34.5, z1: 41, face: "+z", h: 4.4, floors: 2, wall: "#DDEBF7" },
    { id: "farHouse3", kind: "house", x0: -27, x1: -17.5, z0: 44.5, z1: 51, face: "+z", h: 4.4, floors: 2, wall: "#F3E3EC" },
    { id: "farApt1", kind: "post", x0: -22, x1: -8, z0: 56.5, z1: 64, face: "+z", h: 4.4, floors: 2, wall: "#E6DDF3" },
    { id: "farHouse4", kind: "hanok", x0: -5, x1: 4, z0: 56.5, z1: 63, face: "+z", h: 3.2, floors: 1, wall: "#D2EEDF" },
    { id: "farPharmacy", kind: "pharmacy", x0: -41, x1: -29.5, z0: 44, z1: 51, face: "+z", h: 6, floors: 3, wall: "#F3EEE4" },
    { id: "farBakery", kind: "bakery", x0: 8.5, x1: 18.5, z0: 56.5, z1: 63.5, face: "+z", h: 4.6, floors: 2, wall: "#FBE3D0" },
    // 두 차도 건너 모퉁이: 뾰족탑 교회 (이 동네 랜드마크)
    { id: "church", kind: "church", x0: 43.5, x1: 55.5, z0: 35, z1: 47, face: "+z", h: 5, floors: 1, wall: "#FBF7F1" },
    { id: "farApt2", kind: "rooftop", x0: 8.5, x1: 22.5, z0: 44.5, z1: 52, face: "+z", h: 5.4, floors: 3, wall: "#FBDCCB" },
  ],
  rival: { x0: -13.5, x1: 4.7, z0: 33, z1: 50.8 }, // 길 건너 경쟁 PC방 대지 (Lv.3 최대 크기 17.4 × 17.2 + 여유)
});

// ── 월드 px <-> 3D 씬 좌표 (1 타일 = 1 유닛, 원점 = 월드 중앙) ───────────────
export function worldToScene(x, y) {
  return { x: (x - WORLD_W / 2) / TILE, z: (y - WORLD_H / 2) / TILE };
}
export function sceneToWorld(x, z) {
  return { x: x * TILE + WORLD_W / 2, y: z * TILE + WORLD_H / 2 };
}
const SX = (x) => (x - WORLD_W / 2) / TILE;
const SZ = (y) => (y - WORLD_H / 2) / TILE;
/** 좌우 한 쌍(-1, 1)을 도는 반복문용. 프레임마다 배열을 새로 만들지 않는다 */
const SIDE_PAIR = Object.freeze([-1, 1]);
/** 손님 객체 → 클릭 정보 { kind: "npc", data } (손님이 사라지면 같이 사라진다) */
const npcPicks = new WeakMap();
const DIR_YAW = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };

/** 5인 길드 원형 테이블 (월드 px 중심 · 씬 반지름). 엔진의 길드 책상 사각형은 서로 겹쳐서 원형 배치로 다시 그린다 */
export const GUILD_TABLE = Object.freeze({ x: 304, y: 306, r: 2.5 });

/** 좌석 하나의 책상·모니터·의자 배치 (순수 함수, 모듈 로드 시 1회 계산) */
export function seatLayout(seat) {
  if (seat.id.startsWith("gd-")) return guildSeatLayout(seat);
  const vertical = seat.dir === "left" || seat.dir === "right";
  const w = vertical ? 20 : 32;
  const h = vertical ? 32 : 24;
  const dcx = seat.deskX + w / 2;
  const dcy = seat.deskY + h / 2;
  const dx = (seat.x - dcx) / TILE;
  const dz = (seat.y - dcy) / TILE;
  // 엔진 좌석 좌표(손님이 걸어가는 지점)는 책상과의 거리·각도가 제각각이라(0.1~1.5칸, 대각선)
  // 의자는 책상 정면 축에 똑바로, 모든 좌석이 같은 간격(CHAIR_GAP)으로 놓는다
  const dirX = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0;
  const dirZ = dirX === 0 ? Math.sign(dz) || 1 : 0;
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
    chair: { x: desk.x + dirX * (depth / 2 + CHAIR_GAP), z: desk.z + dirZ * (depth / 2 + CHAIR_GAP) },
  };
}
/** 책상 앞 가장자리 ~ 의자 중심 (씬 단위). 앉은 손님 무릎이 책상 밑으로 살짝 들어가는 거리 */
export const CHAIR_GAP = 0.5;

/** 길드 좌석: 원형 테이블 중심에서 좌석 쪽 방향으로, 테이블 가장자리 안쪽에 모니터 · 바깥에 의자 (모두 같은 간격) */
function guildSeatLayout(seat) {
  const cx = SX(GUILD_TABLE.x), cz = SZ(GUILD_TABLE.y);
  const dx = SX(seat.x) - cx, dz = SZ(seat.y) - cz;
  const len = Math.hypot(dx, dz) || 1;
  const dirX = dx / len, dirZ = dz / len;
  const yawToSeat = Math.atan2(dirX, dirZ);
  const depth = 0.9, span = 1.5;
  const R = GUILD_TABLE.r;
  const desk = { x: cx + dirX * (R - depth / 2), z: cz + dirZ * (R - depth / 2), w: span, d: depth };
  const rx = Math.cos(yawToSeat), rz = -Math.sin(yawToSeat);
  const monitor = { x: desk.x - dirX * depth * 0.2, z: desk.z - dirZ * depth * 0.2 };
  const tower = { x: desk.x + rx * span * 0.32 - dirX * 0.05, z: desk.z + rz * span * 0.32 - dirZ * 0.05 };
  return {
    id: seat.id, desk, span, depth, rx, rz, round: true,
    faceSeat: yawToSeat, faceDesk: yawToSeat + Math.PI, dirX, dirZ, monitor,
    screen: { x: monitor.x + dirX * 0.045, z: monitor.z + dirZ * 0.045 },
    tower,
    led: { x: tower.x + dirX * 0.29, z: tower.z + dirZ * 0.29 },
    partition: { x: desk.x - dirX * (depth / 2 + 0.05), z: desk.z - dirZ * (depth / 2 + 0.05) },
    chair: { x: desk.x + dirX * (depth / 2 + CHAIR_GAP), z: desk.z + dirZ * (depth / 2 + CHAIR_GAP) },
  };
}
const SEAT_LAYOUT = new Map();
for (const z of ZONES) for (const s of zoneSeatSlots(z)) SEAT_LAYOUT.set(s.id, { ...seatLayout(s), zoneId: z.id, pick: Object.freeze({ kind: "seat", seatId: s.id }) });

// ── 종(species) 결정: 토끼 사장님 & 동물 손님 (곰·고양이·다람쥐) ───────────
const STAFF_SPECIES = {
  bear_cleaner: { species: "bear", outfit: NDS_PALETTE.matchaMint.base, tag: "청소" },
  cat_server: { species: "cat", outfit: NDS_PALETTE.strawberryMilk.base, tag: "서빙" },
  tech_squirrel: { species: "squirrel", outfit: PALETTE.lavender, tag: "수리" },
  dog_manager: { species: "dog", outfit: PALETTE.butter, tag: "매니저" },
};
const CUSTOMER_FALLBACK = ["bear", "cat", "squirrel"];
const FUR = {
  bunny: "#F7ECEE", cat: "#F2ECE1", bear: "#C4A68D", squirrel: "#BF9374", dog: "#E6DECB", mouse: "#CDD7E2",
  tiger: "#E8AA7B", giraffe: "#ECD494", penguin: "#626B80", dolphin: "#B7CFE0", human: "#F5D7C4",
  sheep: "#EAD3C0", // 양(신년 한정 방문 손님 전용 — 플레이어·주민 종족이 아니다)
};
const EAR_INNER = {
  bunny: "#F5C6D4", cat: "#F5C6D4", bear: "#E6D3BE", squirrel: "#E6D3BE", dog: "#BFA288", mouse: "#F2C8D4",
  tiger: "#F5DFC8", giraffe: "#F5E4BA",
};

/** 종별 봉제인형 몸 실루엣 비율 (단일 body 지오메트리를 공유하고 스케일·어깨·발 간격만 차별화) */
export const SPECIES_BODY = {
  human:    { sx: 0.98, sy: 1.02, sz: 0.96, armX: 0.29,  footX: 0.145, tailZ: -0.30 },
  cat:      { sx: 0.90, sy: 1.05, sz: 0.90, armX: 0.275, footX: 0.135, tailZ: -0.28 },
  bear:     { sx: 1.15, sy: 1.00, sz: 1.12, armX: 0.34,  footX: 0.17,  tailZ: -0.35 },
  bunny:    { sx: 0.97, sy: 1.02, sz: 0.99, armX: 0.295, footX: 0.15,  tailZ: -0.31 },
  mouse:    { sx: 0.92, sy: 0.94, sz: 0.94, armX: 0.28,  footX: 0.135, tailZ: -0.29 },
  giraffe:  { sx: 0.91, sy: 1.09, sz: 0.92, armX: 0.28,  footX: 0.14,  tailZ: -0.29 },
  tiger:    { sx: 1.09, sy: 1.02, sz: 1.06, armX: 0.325, footX: 0.16,  tailZ: -0.33 },
  dog:      { sx: 1.04, sy: 1.00, sz: 1.04, armX: 0.31,  footX: 0.155, tailZ: -0.32 },
  squirrel: { sx: 0.93, sy: 0.97, sz: 0.95, armX: 0.28,  footX: 0.14,  tailZ: -0.29 },
  penguin:  { sx: 1.14, sy: 0.98, sz: 1.12, armX: 0.34,  footX: 0.165, tailZ: -0.34 },
  dolphin:  { sx: 1.02, sy: 1.00, sz: 1.06, armX: 0.305, footX: 0.15,  tailZ: -0.32 },
};

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

const LOOK_CACHE = new Map();

/** 아바타 코드 → 3D 치비 외형. role: "boss" | "customer" */
export function lookForAvatar(code, role = "customer", catBoss = false) {
  // 손님은 아바타 코드로 바로 찾는다 (매 프레임 손님 수만큼 불리는데 그때마다 열쇠 문자열을 만들었다, 12-11 성능 점검 4-6)
  const customer = role === "customer" && !catBoss && typeof code === "string";
  if (customer) { const hit = CUSTOMER_LOOKS.get(code); if (hit) return hit; }
  const key = `${code ?? ""}|${role}|${catBoss ? 1 : 0}`;
  const cached = LOOK_CACHE.get(key);
  if (cached) { if (customer) rememberCustomerLook(code, cached); return cached; }
  let look;
  if (role === "boss" && catBoss) {
    look = Object.freeze({
      species: "bunny", fur: FUR.bunny, outfit: "#C6B6E2", outfitStyle: "apron", outfitSub: "#9B86BD", accent: PALETTE.cream,
      apron: "#F4C4D7", shoe: "#A592BE", hat: null, hair: null, hairStyle: 0, accessory: 0, pattern: 0, expression: 0, isBoss: true,
    });
  } else {
    const cfg = normalizeAvatarCode(code, 0);
    const skin = AVATAR_WARDROBE.skins[cfg.skin] || AVATAR_WARDROBE.skins[0];
    const outfit = AVATAR_WARDROBE.outfits[cfg.outfit] || AVATAR_WARDROBE.outfits[0];
    const head = AVATAR_WARDROBE.headsets[cfg.headset] || AVATAR_WARDROBE.headsets[0];
    let species = skin.species;
    if (species === "human" && role === "customer") species = CUSTOMER_FALLBACK[hashStr(String(code)) % 3];
    look = Object.freeze({
      species,
      fur: species === skin.species ? skin.base : FUR[species],
      outfit: outfit.hi || outfit.body,
      outfitStyle: outfit.style || "overalls",
      outfitSub: outfit.sub || PALETTE.plum,
      accent: outfit.accent,
      tie: outfit.tie || PALETTE.butter,
      hat: head.kind ? { kind: head.kind, color: head.color, band: head.band } : null,
      hair: species === "human" ? (AVATAR_WARDROBE.hairColors[cfg.hairColor] || AVATAR_WARDROBE.hairColors[0]).base : null,
      hairStyle: cfg.hair || 0,
      accessory: cfg.accessory || 0,
      pattern: 0, // 몸 무늬는 12-11에 뺐다 (드레스룸 「무늬」 탭 삭제). 예전 저장의 무늬 값은 읽기만 하고 그리지 않는다
      expression: cfg.expression || 0,
      isBoss: role === "boss",
    });
  }
  if (LOOK_CACHE.size >= 512) {
    const oldest = LOOK_CACHE.keys().next().value;
    if (oldest !== undefined) LOOK_CACHE.delete(oldest);
  }
  LOOK_CACHE.set(key, look);
  if (customer) rememberCustomerLook(code, look);
  return look;
}
const CUSTOMER_LOOKS = new Map();
function rememberCustomerLook(code, look) {
  if (CUSTOMER_LOOKS.size >= 512) CUSTOMER_LOOKS.clear();
  CUSTOMER_LOOKS.set(code, look);
}

/** e스포츠 선수 → 손님 외형 + 팀 유니폼(팀 색 후드 · 헤드셋 · 우승 무늬). 직원 탭 초상화와 3층 아레나 경기에 쓴다 */
const PLAYER_LOOK_CACHE = new Map();
/** 이번 시즌 리그 상대 팀 색: 시즌·리그가 바뀌면 다른 팀, 우리 색과 겹치지 않는다 */
export function opponentTeamColor(team) {
  const pool = TEAM_COLORS.filter((c) => c.id !== team?.color);
  const k = ((team?.season?.no || 1) * 3 + (team?.tier || 0)) % pool.length;
  return pool[k] || TEAM_COLORS[0];
}

export function lookForPlayer(code, colorId, pattern = 0) {
  const key = `${code}|${colorId}|${pattern}`;
  const hit = PLAYER_LOOK_CACHE.get(key);
  if (hit) return hit;
  const c = TEAM_COLOR_BY_ID[colorId] || TEAM_COLORS[0];
  const look = Object.freeze({
    ...lookForAvatar(code, "customer"),
    outfit: c.body, outfitStyle: "hoodie", outfitSub: c.sub, accent: c.trim, tie: c.trim,
    hat: { kind: "headset", color: c.sub, band: c.trim }, pattern,
  });
  if (PLAYER_LOOK_CACHE.size >= 128) PLAYER_LOOK_CACHE.delete(PLAYER_LOOK_CACHE.keys().next().value);
  PLAYER_LOOK_CACHE.set(key, look);
  return look;
}

/** e스포츠 팬 손님 (12-13): 주민 얼굴 그대로 + 우리 팀 색 응원 후드 (선수와 달리 헤드셋 없음) */
const FAN_LOOK_CACHE = new Map();
export function lookForFan(code, colorId) {
  const key = `${code}|${colorId}`;
  const hit = FAN_LOOK_CACHE.get(key);
  if (hit) return hit;
  const c = TEAM_COLOR_BY_ID[colorId] || TEAM_COLORS[0];
  const look = Object.freeze({ ...lookForAvatar(code, "customer"), outfit: c.body, outfitStyle: "hoodie", outfitSub: c.sub, accent: c.trim, tie: c.trim });
  if (FAN_LOOK_CACHE.size >= 128) FAN_LOOK_CACHE.delete(FAN_LOOK_CACHE.keys().next().value);
  FAN_LOOK_CACHE.set(key, look);
  return look;
}

/**
 * 예고형 방문자(유튜버·스트리머) 외형: 주민 얼굴에 방송용 후드와 고양이 귀 헤드셋(RGB)을 씌워 한눈에 구분되게 한다.
 * 방문자 등급마다 후드 색이 다르다 (유튜버 민트 · 중견 스트리머 코랄 · 대형 스트리머 버터+플럼).
 */
const VISITOR_STYLE = {
  "visitor:youtuber": { body: "#BFE6D2", sub: "#8CC29E", trim: "#FAF0E2", set: "#F4B5C8" },
  "visitor:streamer": { body: "#F7B7A3", sub: "#E59D6C", trim: "#FAF0E2", set: "#A993D1" },
  "visitor:star": { body: "#FBE7A8", sub: "#5B4A6F", trim: "#F296A6", set: "#5B4A6F" },
};
const VISITOR_LOOK_CACHE = new Map();
export function lookForVisitor(code, visitorId) {
  const key = `${code}|${visitorId}`;
  const hit = VISITOR_LOOK_CACHE.get(key);
  if (hit) return hit;
  const v = VISITOR_STYLE[visitorId] || VISITOR_STYLE["visitor:youtuber"];
  const look = Object.freeze({
    ...lookForAvatar(code, "customer"),
    outfit: v.body, outfitStyle: "hoodie", outfitSub: v.sub, accent: v.trim, tie: v.trim,
    hat: { kind: "catphone", color: v.set, band: v.trim },
  });
  VISITOR_LOOK_CACHE.set(key, look);
  return look;
}

/** 양의 해 한정 방문 손님: 살구빛 얼굴 + 크림 양털 옷 + 다홍 목도리 (양털 뭉치·뿔·처진 귀는 earParts/tail 에서) */
const SHEEP_LOOK = Object.freeze({
  species: "sheep", fur: FUR.sheep, outfit: "#FFF7EB", outfitStyle: "hoodie", outfitSub: "#F3E6D2", accent: "#ED8E96", tie: "#ED8E96",
  hat: null, hair: null, hairStyle: 0, accessory: 0, pattern: 0, expression: 0, isBoss: false,
});

/**
 * 방문자 자리 옆 촬영 장비: 삼각대 카메라(녹화 불빛 깜빡임). 중견 이상은 링 조명, 대형은 붐 마이크까지.
 * 프레임마다 동적 배치에 그리므로 공유 지오메트리만 쓴다 (새 객체 생성 없음).
 */
// ── 축 11 문어 세무사 (NPC 전용 종족): 만두형 몸통 + 전용 중절모 + 팔 8개가 소품 8종을 하나씩 든 실루엣 ──
// 신고 기간(정산서)엔 팔 8개가 동시에 바삐 움직이고, 수상한 제안 중이면 먹물병에서 먹물이 튀어 장부 숫자를 가린다.
export const TAXMAN_PICK = Object.freeze({ kind: "taxman" });
export const TAXMAN_SPOT = Object.freeze({ x: 5.5, z: 19.2 });
const TAXMAN_FUR = "#F7B7C0"; // 사탕 분홍(살색처럼 보이지 않게)
// 다리 그라데이션: 뿌리(몸 색) → 끝(크림 복숭아). 마디마다 한 단계씩 밝아진다 (마디 3 + 손끝 1)
const TAXMAN_LEG_COLS = ["#F7B7C0", "#F9C4C6", "#FCD3CD", "#FFE3D6"];
// 팔 각도(앞 = 0)·높이: 짧고 통통한 봉제 인형 팔. 앞 팔은 낮게(얼굴을 가리지 않게), 옆·뒤 팔만 살짝 들어 8개가 보이게
const TAXMAN_ARMS = [
  { a: -2.35, lift: 1.25, reach: 0.6, prop: "abacus" },
  { a: -1.75, lift: 0.85, reach: 0.75, prop: "receipts" },
  { a: -1.15, lift: 0.45, reach: 0.8, prop: "ink" },
  { a: -0.5, lift: 0.12, reach: 0.7, prop: "ledger" },
  { a: 0.5, lift: 0.12, reach: 0.7, prop: "calculator" },
  { a: 1.15, lift: 0.55, reach: 0.8, prop: "pen" },
  { a: 1.75, lift: 0.85, reach: 0.75, prop: "stamp" },
  { a: 2.35, lift: 1.25, reach: 0.6, prop: "coffee" },
];
const _armTip = [];
const TENTACLE_SEG = 3;
function taxmanProp(b, kind, x, y, z, a, t, stained) {
  // 소품 안쪽 부속은 팔 각도 a 로 같이 돈다 (예전엔 월드 x·z 로 비켜 놓아 팔 방향과 어긋남 — 제미나이 검수 12-08)
  const ca = Math.cos(a), sa = Math.sin(a);
  const ox = (dx, dz) => x + dx * ca + dz * sa, oz = (dx, dz) => z - dx * sa + dz * ca;
  switch (kind) {
    case "calculator":
      b.add("box", "plush", "#F3EBDD", x, y, z, 0.26, 0.06, 0.3, a, -0.5);
      b.add("box", "glow", "#A9D6C2", ox(0, -0.04), y + 0.05, oz(0, -0.04), 0.18, 0.02, 0.08, a, -0.5);
      for (let k = 0; k < 3; k++) b.add("box", "plush", "#C9BBD8", ox(-0.06 + k * 0.06, 0.06), y + 0.04, oz(-0.06 + k * 0.06, 0.06), 0.04, 0.02, 0.04, a, -0.5);
      break;
    case "stamp":
      b.add("cyl", "plush", "#7A4B4B", x, y - 0.06, z, 0.16, 0.06, 0.16);
      b.add("cyl", "plush", "#D9706E", x, y + 0.05, z, 0.07, 0.16, 0.07);
      b.add("ball", "plush", "#D9706E", x, y + 0.15, z, 0.12, 0.1, 0.12);
      break;
    case "pen":
      b.add("cyl", "plush", "#3F4A6B", x, y + 0.06, z, 0.04, 0.34, 0.04, a, 0, 0.55);
      b.add("cone", "plush", "#E8C46A", ox(0.15, 0), y - 0.03, oz(0.15, 0), 0.04, 0.07, 0.04, a, 0, 0.55 + Math.PI);
      break;
    case "ledger":
      b.add("box", "plush", "#6FA08A", x, y, z, 0.36, 0.07, 0.27, a, -0.35);
      b.add("box", "plush", "#FBF6EA", x, y + 0.045, z, 0.32, 0.03, 0.23, a, -0.35);
      if (stained) {
        // 먹물에 가려진 숫자
        b.add("ball", "plush", "#3A3550", x - 0.05, y + 0.07, z - 0.02, 0.16, 0.03, 0.12, a);
        b.add("ball", "plush", "#3A3550", x + 0.07, y + 0.07, z + 0.04, 0.09, 0.03, 0.08, a);
      }
      break;
    case "ink":
      b.add("ball", "plush", "#3A3550", x, y, z, 0.19, 0.2, 0.19);
      b.add("cyl", "plush", "#3A3550", x, y + 0.12, z, 0.08, 0.08, 0.08);
      b.add("cyl", "plush", "#E8C46A", x, y + 0.17, z, 0.09, 0.03, 0.09);
      break;
    case "abacus":
      b.add("box", "plush", PALETTE.woodDeep, x, y, z, 0.34, 0.24, 0.04, a);
      b.add("box", "plush", "#F3EBDD", x, y, z, 0.28, 0.18, 0.02, a);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
        const slide = Math.sin(t * 3 + r * 1.7) * 0.03;
        b.add("ball", "plush", ["#D9706E", "#8FC9E6", "#E8C46A"][r], x + Math.cos(a) * (-0.08 + k * 0.06 + slide), y - 0.06 + r * 0.06, z - Math.sin(a) * (-0.08 + k * 0.06 + slide), 0.05, 0.05, 0.05);
      }
      break;
    case "receipts":
      for (let k = 0; k < 3; k++) b.add("box", "plush", k % 2 ? "#FBF6EA" : "#F1E8D6", x, y - 0.05 + k * 0.045, z, 0.2, 0.035, 0.28, a + (k - 1) * 0.25);
      b.add("box", "plush", "#D9706E", x, y + 0.01, z, 0.21, 0.13, 0.03, a);
      break;
    case "coffee":
      b.add("cyl", "plush", "#F3EBDD", x, y, z, 0.15, 0.17, 0.15);
      b.add("cyl", "plush", "#7A5640", x, y + 0.085, z, 0.12, 0.01, 0.12);
      b.add("ring", "plush", "#F3EBDD", ox(0.09, 0), y, oz(0.09, 0), 0.1, 0.1, 0.1, a, Math.PI / 2);
      if (Math.floor(t * 1.2) % 2 === 0) b.add("ball", "glow", "#FFFFFF", x, y + 0.2, z, 0.05, 0.08, 0.05);
      break;
  }
}
/** mood: { busy: 신고 기간, scheming: 수상한 제안 중, stained: 줄여 적음 } */
function addTaxman(b, x, z, t, mood = {}, pick = TAXMAN_PICK) {
  const busy = Boolean(mood.busy);
  b.parent = null;
  softShadow(b, x, z, 1.7, 1.4);
  const bob = Math.sin(t * (busy ? 3.2 : 1.8)) * 0.03;
  const S = 1.3;
  compose(_root, x, bob, z, S, S, S, 0, 0, 0);
  b.parent = _root;
  // 몸통: 큰 동그란 머리(2등신 인형) + 낮게 퍼진 아래쪽. 얼룩처럼 보이던 점무늬·빨판은 없앴다
  b.add("ball", "plush", TAXMAN_FUR, 0, 0.28, 0, 0.86, 0.3, 0.82, 0, 0, 0, pick);
  b.add("head", "face_octo", TAXMAN_FUR, 0, 0.84, 0, 0.84, 0.8, 0.8, 0, 0, 0, pick);
  // 문어 주둥이: 입 자리에서 앞으로 쏙 나온 「ㅇ」 모양 관 (몸보다 짙은 분홍 + 도톰한 입술 고리 + 어두운 구멍)
  b.add("cyl", "plush", "#F29DB2", 0, 0.7, 0.66, 0.13, 0.1, 0.12, 0, Math.PI / 2 - 0.25, 0, pick);
  b.add("ring", "plush", "#EE8FA8", 0, 0.69, 0.71, 0.13, 0.12, 0.35, 0, -0.25, 0);
  b.add("ball", "plush", "#7A3E56", 0, 0.69, 0.725, 0.075, 0.07, 0.03, 0, -0.25, 0);
  // 전용 모자 1종: 남색 중절모 + 금색 띠 + 작은 깃(펜촉 모양)
  b.add("disc", "plush", "#3F4A6B", 0.04, 1.43, -0.04, 0.96, 0.05, 0.9, 0, -0.1, 0.06, pick);
  b.add("dome", "plush", "#3F4A6B", 0.04, 1.45, -0.06, 0.6, 0.4, 0.56, 0, -0.1, 0.06, pick);
  b.add("cyl", "plush", "#E8C46A", 0.04, 1.5, -0.06, 0.61, 0.08, 0.57, 0, -0.1, 0.06);
  b.add("cone", "plush", "#FBF6EA", 0.34, 1.62, -0.04, 0.07, 0.24, 0.07, 0, 0, -0.45);
  // 팔 8개: 몸통 아래에서 뻗어 나와 끝으로 갈수록 가늘어지고 끝이 살짝 말려 올라가는 촉수 (캡슐 4마디를 이어 붙임)
  const speed = busy ? 3.6 : 1.4, amp = busy ? 0.7 : 0.3; // 바쁠 때도 꼼지락 정도로
  TAXMAN_ARMS.forEach((arm, i) => {
    const w = Math.sin(t * speed + i * 0.79);
    const lift = arm.lift + w * 0.1 * amp;
    let px = 0, py = 0, pz = 0;
    for (let k = 0; k <= TENTACLE_SEG; k++) {
      const s = k / TENTACLE_SEG;
      const a = arm.a + w * 0.14 * amp * s; // 끝으로 갈수록 더 흔들림
      const r = 0.32 + 0.62 * s * arm.reach;
      const y = 0.14 + lift * s * s + (k === TENTACLE_SEG ? 0.04 + Math.sin(t * speed * 1.3 + i) * 0.03 * amp : 0);
      const nx = Math.sin(a) * r, nz = Math.cos(a) * r;
      if (k > 0) {
        const dx = nx - px, dy = y - py, dz = nz - pz;
        const len = Math.hypot(dx, dy, dz) || 1e-6;
        const rad = 0.22 - 0.03 * k; // 0.19 → 0.13 (짧고 통통한 봉제 팔)
        // 캡슐(세로축)을 마디 방향으로: YXZ 오일러 → ry = 수평 방향, rx = 수직에서 기운 각
        b.add("pill", "plush", TAXMAN_LEG_COLS[k - 1], (px + nx) / 2, (py + y) / 2, (pz + nz) / 2,
          rad / 0.32, (len + rad * 1.6) / 1.08, rad / 0.32, Math.atan2(dx, dz), Math.acos(Math.max(-1, Math.min(1, dy / len))));
      }
      px = nx; py = y; pz = nz;
    }
    // 동그란 손끝(벙어리장갑처럼)
    b.add("ball", "plush", TAXMAN_LEG_COLS[3], px, py, pz, 0.15, 0.13, 0.15);
    const a = arm.a + w * 0.14 * amp;
    _armTip[i] = [px + Math.sin(a) * 0.06, py + 0.1, pz + Math.cos(a) * 0.06, a];
    taxmanProp(b, arm.prop, _armTip[i][0], _armTip[i][1], _armTip[i][2], a, t + i, mood.stained || (mood.scheming && (t % 4) / 4 > 0.8));
  });
  // 먹물 연출: 4초마다 먹물병 → 장부로 먹물 세 방울
  if (mood.scheming) {
    const p = (t % 4) / 4;
    if (p > 0.55 && p < 0.85) {
      const from = _armTip[TAXMAN_ARMS.findIndex((m) => m.prop === "ink")];
      const to = _armTip[TAXMAN_ARMS.findIndex((m) => m.prop === "ledger")];
      for (let d = 0; d < 3; d++) {
        const q = Math.min(1, (p - 0.55) / 0.3 + d * 0.12);
        const fx = from[0] + (to[0] - from[0]) * q, fz = from[2] + (to[2] - from[2]) * q;
        const fy = from[1] + (to[1] - from[1]) * q + Math.sin(q * Math.PI) * 0.25;
        b.add("ball", "plush", "#3A3550", fx, fy, fz, 0.07 - d * 0.015, 0.07 - d * 0.015, 0.07 - d * 0.015);
      }
    }
  }
  b.parent = null;
}

function visitorRig(b, visitorId, x, z, t) {
  softShadow(b, x, z, 0.8, 0.8);
  b.add("cyl", "std", PALETTE.plum, x - 0.16, 0.5, z + 0.1, 0.05, 1.02, 0.05, 0, 0, -0.16);
  b.add("cyl", "std", PALETTE.plum, x + 0.16, 0.5, z + 0.1, 0.05, 1.02, 0.05, 0, 0, 0.16);
  b.add("cyl", "std", PALETTE.plum, x, 0.5, z - 0.14, 0.05, 1.02, 0.05, 0, 0.2, 0);
  b.add("box", "plush", "#6B5A80", x, 1.14, z, 0.42, 0.3, 0.34);
  b.add("cyl", "std", PALETTE.plum, x, 1.14, z + 0.22, 0.2, 0.14, 0.2, 0, Math.PI / 2);
  b.add("cyl", "glow", "#C8EAF7", x, 1.14, z + 0.3, 0.13, 0.03, 0.13, 0, Math.PI / 2);
  if (Math.floor(t * 1.4) % 2 === 0) b.add("ball", "glow", "#F296A6", x + 0.15, 1.33, z + 0.05, 0.08, 0.08, 0.08);
  if (visitorId !== "visitor:youtuber") {
    const lx = x + 0.62;
    softShadow(b, lx, z, 0.6, 0.6);
    b.add("cyl", "std", PALETTE.plum, lx, 0.72, z, 0.05, 1.44, 0.05);
    b.add("cyl", "std", PALETTE.plum, lx, 0.04, z, 0.36, 0.06, 0.36);
    b.add("ring", "glow", "#FFF3D6", lx, 1.62, z, 0.62, 0.62, 0.62);
  }
  if (visitorId === "visitor:star") {
    const mx = x - 0.6;
    b.add("cyl", "std", PALETTE.plum, mx, 0.8, z, 0.05, 1.6, 0.05);
    b.add("cyl", "std", PALETTE.plum, mx, 0.04, z, 0.32, 0.06, 0.32);
    b.add("cyl", "std", PALETTE.plum, mx + 0.22, 1.62, z, 0.04, 0.6, 0.04, 0, 0, Math.PI / 2 - 0.25);
    b.add("ball", "plush", "#D9CBEF", mx + 0.5, 1.7, z, 0.2, 0.32, 0.2, 0, 0, Math.PI / 2 - 0.25);
  }
}

/** 알바 종류 → 3D 치비 외형 (직원 카드 초상화에도 사용) */
export function lookForStaff(type) {
  const meta = STAFF_SPECIES[type] || STAFF_SPECIES.dog_manager;
  return {
    species: meta.species, fur: FUR[meta.species], outfit: meta.outfit, outfitStyle: "staff", outfitSub: PALETTE.plum, accent: PALETTE.cream,
    apron: type === "cat_server" ? PALETTE.white : null,
    hat: type === "tech_squirrel" ? { kind: "headset", color: PALETTE.mint, band: PALETTE.plum } : null,
    hair: null, hairStyle: 0, accessory: type === "dog_manager" ? 4 : 0, pattern: 0, expression: 0, isBoss: false,
  };
}

// ── 1.5등신 만두형 머리 & 배형 몸통 지오메트리 빌더 (STYLE_GUIDE.md §4) ──────
// 모든 지오메트리 인스턴스는 shared() 한 곳에서 생성해 재사용한다.
export function createSquircleHeadGeometry(seg = 10) {
  const geo = new THREE.SphereGeometry(0.84, seg, Math.max(6, Math.round(seg * 0.8)));
  // UV 중앙 (0.5, 0.5) 이 정면(+Z)을 향하도록 먼저 회전한 뒤 만두형 볼살 변형
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const cheek = y < 0 ? 1.0 + Math.abs(y) * 0.14 : 1.0 - y * 0.04;
    pos.setXYZ(i, x * 1.15 * cheek, y * 0.92, z * 0.96 * (y < 0 ? 1.05 : 1.0));
  }
  geo.computeVertexNormals();
  return geo;
}

export function createPlushBodyGeometry(seg = 10) {
  const geo = new THREE.SphereGeometry(0.48, seg, Math.max(6, Math.round(seg * 0.8)));
  // 무늬 텍스처의 가로 가운데(u = 0.5)가 정면(+Z)을 보도록 머리와 같은 방식으로 돌린다
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tummy = y < 0 ? 1.12 : 0.92;
    pos.setXYZ(i, x * 0.96 * tummy, y * 1.02, z * 0.88 * tummy);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 몸통 위에 덧입히는 별도 3D 의상 껍질 (넥라인 여밈 + 도톰한 셔츠/원피스 헴 실루엣) */
function createOutfitShellGeometry(seg = 12) {
  const geo = new THREE.CylinderGeometry(0.39, 0.54, 0.68, seg, 6, false);
  // CylinderGeometry +Z 방향 UV (0.5) 정렬: 몸통(Sphere -PI/2) 과 동일하게 앞쪽 중심에 무늬가 감기게 맞춘다
  geo.rotateY(Math.PI);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const h = (y + 0.34) / 0.68; // 0(밑단) ~ 1(어깨/넥라인)
    const puff = 1 + Math.sin(h * Math.PI) * 0.09 + (h < 0.2 ? 0.05 : 0);
    pos.setXYZ(i, x * puff, y, z * puff * 0.92);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 치마형 원피스 껍질 (12-08 사용자 「치마가 갑자기 뚝 끊기고」 → 「패턴이 깨져 보이는데?」 → 「패턴이 늘어나 밀도가 떨어져」)
 * 껍질과 같은 높이·같은 세로 무늬 좌표에, 허리 아래만 둥글게 1.3배까지 퍼진다(한 조각이라 위아래로 이어짐).
 * 퍼진 만큼 가로 무늬 좌표를 앞 중심 기준으로 늘려(무늬·옷감 둘 다 가로 반복) 무늬 크기·밀도가 껍질과 같다.
 * 그 대신 등 뒤 한 줄은 무늬가 맞물리지 않는다(실제 옷의 뒷솔기 자리). 밑단엔 아주 얕은 물결.
 */
const DRESS_FLARE = 0.3;
function createOutfitDressGeometry(seg = 12) {
  const geo = new THREE.CylinderGeometry(0.39, 0.54, 0.68, seg, 8, true);
  geo.rotateY(Math.PI); // 껍질과 같은 쪽(앞 중심 u=0.5)에 무늬
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const h = (y + 0.34) / 0.68; // 0(밑단) ~ 1(어깨) — 껍질과 같은 식
    const puff = 1 + Math.sin(h * Math.PI) * 0.09 + (h < 0.2 ? 0.05 : 0);
    // 허리 아래로 0 → 1. 밑단 y가 Float32 반올림으로 -0.34보다 살짝 작아 s가 1을 넘으면 pow(음수)가 NaN → 밑단이 깨졌다 (12-08)
    const s = Math.min(1, Math.max(0, (0.55 - h) / 0.55));
    const flare = 1 + DRESS_FLARE * (1 - Math.pow(1 - s, 1.7));
    const wave = 1 + Math.sin(Math.atan2(x, z) * 7) * 0.025 * s * s;
    const k = puff * flare * wave;
    pos.setXYZ(i, x * k, y, z * k * 0.92);
    uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * flare); // 둘레가 늘어난 만큼 무늬를 더 감는다 → 밀도 유지
  }
  geo.computeVertexNormals();
  return geo;
}

/** 둥글고 통통한 봉제인형 삼각 귀 (고양이·다람쥐·호랑이 · 뾰족한 크리스탈 원뿔 대신 부드러운 귀) */
function createPlushEarGeometry(seg = 8) {
  const geo = new THREE.SphereGeometry(0.5, seg, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, y + 0.5));
    const w = 1.08 - t * 0.72;
    const d = 0.58 - t * 0.24;
    pos.setXYZ(i, x * w, y * 1.12, z * d);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 몽글몽글한 부드러운 나무·화분 수관 (각진 십이면체 대신 포근한 구름형) */
function createPlushBushGeometry(seg = 10, rings = 8) {
  const geo = new THREE.SphereGeometry(0.5, seg, rings);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const puff = y < 0 ? 1.06 : 0.96;
    pos.setXYZ(i, x * puff, y < 0 ? y * 0.82 : y * 0.94, z * puff);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 봉제인형 발: 바닥은 평평, 앞코는 둥글게 앞으로 (UV 가운데 = 앞코) */
function createPlushFootGeometry(seg = 10, rings = 8) {
  const geo = new THREE.SphereGeometry(0.5, seg, rings);
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    pos.setXYZ(i, x * 0.92, y < 0 ? y * 0.42 : y * 0.9, z > 0 ? z * 1.18 : z * 0.86);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 봉제인형 손: 살짝 납작한 벙어리장갑 (UV 가운데 = 손등 앞) */
function createPlushHandGeometry(seg = 8, rings = 7) {
  const geo = new THREE.SphereGeometry(0.5, seg, rings);
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    pos.setXYZ(i, x * 0.82, y * (y < 0 ? 1.08 : 0.96), z * 0.9);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 부드럽게 S자로 말려 올라가는 봉제인형 꼬리 (고양이·호랑이·강아지·생쥐·기린 공용 곡선 베이스) */
function createPlushTailCurveGeometry(seg = 8) {
  // 단면 고리를 꼬리 척추에 수직으로 세운다 (예전엔 단면이 늘 xz 평면이라 꼬리가 뒤로 누운 구간에서
  // 납작한 띠로 눌려 옆에서 보면 지느러미처럼 깨져 보였다 — 12-08 사용자 「종족별로 폴리곤 깨짐」)
  const geo = new THREE.SphereGeometry(0.5, seg, 16);
  const pos = geo.attributes.position;
  const spine = (u) => [0.44 * u * u + 0.04 * u, -0.48 * Math.sin(u * Math.PI * 0.62) - 0.04 * u];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const u = Math.max(0, Math.min(1, y + 0.5));
    const r = 0.12 * (0.78 + 0.28 * Math.sin(u * Math.PI)) * Math.pow(Math.sin(u * Math.PI), 0.42);
    const [py, pz] = spine(u);
    const ty = 0.88 * u + 0.04, tz = -0.48 * Math.PI * 0.62 * Math.cos(u * Math.PI * 0.62) - 0.04;
    const tl = Math.hypot(ty, tz) || 1;
    const ny = -tz / tl, nz = ty / tl; // 척추에 수직인 방향 (yz 평면)
    const a = Math.atan2(z, x);
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.setXYZ(i, r * ca, py + r * sa * ny, pz + r * sa * nz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 몽글몽글한 5각 별 봉제인형 셰이프 (정면 +Z, 위 꼭짓점 +Y) */
function createPlushStarGeometry(seg = 20, rings = 8, phiStart = 0) {
  const geo = new THREE.SphereGeometry(0.5, seg, rings, phiStart);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, y) / 0.5;
    if (r > 1e-4) {
      const phi = Math.atan2(x, y);
      const sr = r * (0.34 + 0.16 * Math.cos(5 * phi));
      pos.setXYZ(i, sr * Math.sin(phi), sr * Math.cos(phi), z * 0.38);
    } else {
      pos.setXYZ(i, 0, 0, z * 0.38);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** 통통한 봉제 하트 셰이프 (정면 +Z, 윗볼록 +Y, 끝점 -Y) */
function createPlushHeartGeometry(seg = 20, rings = 8) {
  const geo = new THREE.SphereGeometry(0.5, seg, rings);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, y) / 0.5;
    if (r > 1e-4) {
      const phi = Math.atan2(x, y);
      const hx = (16 * Math.pow(Math.sin(phi), 3)) / 33;
      const hy = (13 * Math.cos(phi) - 5 * Math.cos(2 * phi) - 2 * Math.cos(3 * phi) - Math.cos(4 * phi)) / 32 + 0.08;
      pos.setXYZ(i, r * hx, r * hy + (1 - r) * 0.03, z * 0.4);
    } else {
      pos.setXYZ(i, 0, 0.03, z * 0.4);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** 반구형 부드러운 돔 캡 (아랫면 납작, 윗면 포근한 반구) */
function createPlushDomeGeometry(seg = 10) {
  const geo = new THREE.SphereGeometry(0.5, seg, Math.max(6, Math.round(seg * 0.8)));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    pos.setXYZ(i, x, y >= 0 ? y : y * 0.12, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 도깨비불·물방울형 끝이 둥글게 휘어진 봉제 불꽃 셰이프 */
function createPlushFlameGeometry(seg = 10) {
  const geo = new THREE.SphereGeometry(0.5, seg, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const u = Math.max(0, Math.min(1, y + 0.5));
    const taper = (1 - u * 0.78) * (0.85 + 0.25 * Math.sin(u * Math.PI));
    const sway = Math.sin(u * Math.PI * 1.35) * 0.14 * u;
    pos.setXYZ(i, x * taper + sway, y * 1.18, z * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

// ── 모듈 레벨 공유 리소스 (재사용 · dispose 시 해제 후 다음 생성 때 재구성) ──
let SHARED = null;
function shared() {
  if (SHARED) return SHARED;
  const shadowPlane = new THREE.PlaneGeometry(1, 1);
  shadowPlane.rotateX(-Math.PI / 2);
  const geo = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
    cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    cyl5: new THREE.CylinderGeometry(0.5, 0.5, 1, 5),
    cone: new THREE.ConeGeometry(0.5, 1, 10),
    ball: new THREE.SphereGeometry(0.5, 10, 8),
    pill: new THREE.CapsuleGeometry(0.32, 0.44, 4, 8),
    head: createSquircleHeadGeometry(20),
    headLo: createSquircleHeadGeometry(14), // 기본 줌 게임 화면용 (CHAR_LO)
    body: createPlushBodyGeometry(12),
    outfitShell: createOutfitShellGeometry(12),
    outfitDress: createOutfitDressGeometry(12),
    foot: createPlushFootGeometry(14),
    footLo: createPlushFootGeometry(10),
    hand: createPlushHandGeometry(12),
    handLo: createPlushHandGeometry(8),
    // 멀리 보일 때(CHAR_FAR, 폰 기본 줌): 화면에서 3~4px 인 손발은 분할을 더 줄인다
    footFar: createPlushFootGeometry(8, 5),
    handFar: createPlushHandGeometry(6, 5),
    tailCurve: createPlushTailCurveGeometry(12),
    tailCurveLo: createPlushTailCurveGeometry(8),
    star: createPlushStarGeometry(20),
    heart: createPlushHeartGeometry(20),
    dome: createPlushDomeGeometry(10),
    flame: createPlushFlameGeometry(10),
    sole: new THREE.CircleGeometry(0.5, 12),
    earCat: createPlushEarGeometry(12),
    earCatLo: createPlushEarGeometry(8),
    bush: createPlushBushGeometry(10),
    bushHi: createPlushBushGeometry(16, 11), // 길가 큰 가로수: 화면에서 커서 10각이면 모가 보인다
    disc: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
    plane: shadowPlane,
    ring: new THREE.TorusGeometry(0.5, 0.06, 6, 16),
    arch: new THREE.TorusGeometry(0.5, 0.09, 6, 14, Math.PI),
    band: new THREE.TorusGeometry(0.5, 0.07, 6, 12, Math.PI),
    // 캐릭터 부품 경량판 (CHAR_LOD): 화면에서 몇 픽셀인 작은 부품은 면을 줄이고, 남는 몫은 머리(14분할)에 준다
    ballTiny: new THREE.SphereGeometry(0.5, 6, 4),
    // 캐릭터의 큰 부품(귀·꼬리·소매·모자 등, 가장 긴 축 0.25 이상)은 외곽선이 각져 보여 매끈판 (12-08 사용자 「종족별로 폴리곤 깨짐」)
    ballHi: new THREE.SphereGeometry(0.5, 14, 10),
    pillHi: new THREE.CapsuleGeometry(0.32, 0.44, 4, 12),
    pillTiny: new THREE.CapsuleGeometry(0.32, 0.44, 2, 6),
    ringTiny: new THREE.TorusGeometry(0.5, 0.06, 4, 8),
    bandTiny: new THREE.TorusGeometry(0.5, 0.07, 4, 6, Math.PI),
    // 매장 소품 경량판 (PROP_LOD): 정적 장면의 작은 별·하트·고리 (10분할 별은 18° 돌려야 꼭짓점이 산다)
    starLite: createPlushStarGeometry(10, 5, Math.PI / 10),
    heartLite: createPlushHeartGeometry(14, 5),
    ringLite: new THREE.TorusGeometry(0.5, 0.06, 4, 12),
    ballLite: new THREE.SphereGeometry(0.5, 8, 6),
    domeLite: createPlushDomeGeometry(7),
    domeMid: createPlushDomeGeometry(16), // 캐릭터 후드 (기본 줌)
    domeHi: createPlushDomeGeometry(22), // 캐릭터 후드 (크게 보일 때·미리보기)
    bushLite: createPlushBushGeometry(7),
  };

  const tex = {
    shadow: createShadowDiscTexture(),
    lampPool: createLampPoolTexture(),
    taegeuk: createTaegeukTexture(),
    paw: createPawStitchTexture(),
    fabric: createOutfitFabricPair(),
    wood: createWoodGrainTexture(),
    weave: createClothWeaveTexture(),
    pawPad: createPawPadTexture(),
    paverWalk: createGroundTileTexture(drawPaverTile, PAVER_LOOK.walk),
    paverAlley: createGroundTileTexture(drawPaverTile, PAVER_LOOK.alley),
    paverTactile: createGroundTileTexture(drawTactileTile, PAVER_LOOK.tactile),
  };
  // 얼굴·몸 무늬 텍스처는 처음 쓸 때 만든다 (12-11 성능 점검 4-7): 예전엔 부팅 때 얼굴 56장 + 몸 무늬 12장을 한 번에 그려
  // CPU 4배 감속 기기에서 0.5초 넘게 멈췄다. 한 화면에 실제로 쓰는 건 16~20장. 256² 캔버스 한 장은 첫 사용 때 그려도 표가 안 난다.
  const lazyTex = {
    body0: () => createBodyPatternTexture(0),
    body1: () => createBodyPatternTexture(1),
    body2: () => createBodyPatternTexture(2),
    body3: () => createBodyPatternTexture(3),
    body4: () => createBodyPatternTexture(4),
    body5: () => createBodyPatternTexture(5),
    // 옷 껍질용: 배털 밝은 타원 없이 무늬만 (옷 배에 흰 그라데이션이 번져 보였다 — 12-08 사용자)
    ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`shell${i}`, () => createBodyPatternTexture(i, { belly: false })])),
    faceCute: () => createCuteFaceTexture({ lineColor: "#3e4452", noseColor: "#e68ea0", blushRgba: "242, 166, 179", style: "cute" }),
    faceBoss: () => createCuteFaceTexture({ lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 156, 180", blushAlpha: 0.58, style: "boss" }),
    faceMuzzle: () => createCuteFaceTexture({ lineColor: "#46372c", noseColor: "#5c4335", blushRgba: "238, 152, 156", style: "muzzle" }),
    facePenguin: () => createCuteFaceTexture({ lineColor: "#373a42", blushRgba: "242, 166, 179", style: "penguin" }),
    faceGlasses: () => createCuteFaceTexture({ lineColor: "#3e4452", noseColor: "#e68ea0", blushRgba: "242, 166, 179", style: "glasses" }),
    faceShades: () => createCuteFaceTexture({ lineColor: "#3e4452", noseColor: "#e68ea0", blushRgba: "242, 166, 179", style: "shades" }),
    faceDark: () => createCuteFaceTexture({ lineColor: "#e6d8cc", noseColor: "#f2a6b3", blushRgba: "217, 120, 133", style: "cute" }),
    faceBlink: () => createCuteFaceTexture({ lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179", expression: "blink" }),
    faceHappy: () => createCuteFaceTexture({ lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 156, 180", blushAlpha: 0.62, expression: "happy" }),
    faceCool: () => createCuteFaceTexture({ lineColor: "#3e4452", noseColor: "#e68ea0", blushRgba: "242, 166, 179", expression: "cool" }),
    faceSleepy: () => createCuteFaceTexture({ lineColor: "#4a4339", noseColor: "#e69da8", blushRgba: "242, 166, 179", expression: "sleepy" }),
    faceWink: () => createCuteFaceTexture({ lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 156, 180", blushAlpha: 0.62, expression: "wink" }),
    faceStarry: () => createCuteFaceTexture({ lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 156, 180", blushAlpha: 0.64, style: "boss", expression: "starry" }),
    faceOcto: () => createCuteFaceTexture({ lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 140, 168", blushAlpha: 0.6, style: "octo", topTint: "236, 138, 164" }),
    faceSurprised: () => createCuteFaceTexture({ lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179", expression: "surprised" }),
  };

  const nds = (extra = {}) => createNdsMatteMaterial({ baseColor: "#FFFFFF", instanced: true, ...extra });
  const mat = {
    std: nds({ shadowStrength: 0.62, aoMinY: -0.5, aoMaxY: 0.5, rimStrength: 0.045 }),
    plush: nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08 }),
    // 보도·골목·점자블록 바닥 (std 와 같은 명암 + 윗면에 보도블록 무늬). 무늬가 없으면(브라우저 밖) std 와 같다
    paverWalk: nds({ shadowStrength: 0.62, aoMinY: -0.5, aoMaxY: 0.5, rimStrength: 0.045, groundMap: tex.paverWalk }),
    paverAlley: nds({ shadowStrength: 0.62, aoMinY: -0.5, aoMaxY: 0.5, rimStrength: 0.045, groundMap: tex.paverAlley }),
    paverTactile: nds({ shadowStrength: 0.62, aoMinY: -0.5, aoMaxY: 0.5, rimStrength: 0.045, groundMap: tex.paverTactile }),
    // 가구 전용 (Batch.furn 일 때 std·plush 대신): 같은 명암에 인스턴스마다 결 종류(instDetail)만 더한다
    furn: nds({ shadowStrength: 0.62, aoMinY: -0.5, aoMaxY: 0.5, rimStrength: 0.045, detailMap: { wood: tex.wood, weave: tex.weave } }),
    furnPlush: nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, detailMap: { wood: tex.wood, weave: tex.weave } }),
    // 손발 박음선 · 발바닥 젤리 패드
    paw: nds({ shadowStrength: 0.44, aoMinY: -0.6, aoMaxY: 0.6, rimStrength: 0.08, faceMap: tex.paw }),
    paw_pad: nds({ shadowStrength: 0.36, aoMinY: -0.5, aoMaxY: 0.5, rimStrength: 0.06, faceMap: tex.pawPad }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    glass: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }),
    ghost: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }),
    // groundContact: 부드러운 원형 그라데이션 디스크 그림자 (하드 섀도우 대체)
    shade: new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex.shadow, transparent: true, opacity: 0.95, depthWrite: false }),
    // 밤 가로등 아래 따뜻한 빛 웅덩이 (바닥에 얹는 둥근 그라데이션, 조명·톤매핑 안 탐)
    lampPool: new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex.lampPool, transparent: true, depthWrite: false, toneMapped: false }),
    // 태극기 천 (국경일): 색이 틀어지지 않게 조명·톤매핑을 타지 않는다
    flag: new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex.taegeuk, side: THREE.DoubleSide, toneMapped: false }),
    // 입구 게양대 태극기: 밤 거리(uNightExterior)엔 살짝 어둡게 (syncNdsLighting)
    flagStreet: new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex.taegeuk, side: THREE.DoubleSide, toneMapped: false }),
  };
  // 무늬·표정 재질도 처음 쓸 때 만든다 (그 재질이 읽는 텍스처도 그때 함께). 만든 재질은 ndsMats 에 넣고 지금 조명 값을 맞춘다
  const ndsMats = [];
  const lazyMat = {
    // 몸통 무늬별 재질 (무늬 텍스처가 몸 표면 UV 에 감긴다)
    body_p0: () => nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, faceMap: tex.body0 }),
    body_p1: () => nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, faceMap: tex.body1 }),
    body_p2: () => nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, faceMap: tex.body2 }),
    body_p3: () => nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, faceMap: tex.body3 }),
    body_p4: () => nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, faceMap: tex.body4 }),
    body_p5: () => nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, faceMap: tex.body5 }),
    // 옷 껍질: 털 무늬(body_p*) 그대로 + 옷감 아틀라스를 곱한다 (인스턴스마다 instFabric)
    ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`shell_p${i}`, () => nds({ shadowStrength: 0.46, aoMinY: -0.62, aoMaxY: 0.58, rimStrength: 0.08, faceMap: tex[`shell${i}`], fabricMap: tex.fabric })])),
    face_cute: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceCute, rimStrength: 0.075 }),
    face_boss: () => nds({ shadowStrength: 0.38, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceBoss, rimStrength: 0.085 }),
    face_muzzle: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceMuzzle, rimStrength: 0.075 }),
    face_penguin: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.facePenguin, rimStrength: 0.075 }),
    face_glasses: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceGlasses, rimStrength: 0.075 }),
    face_shades: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceShades, rimStrength: 0.075 }),
    face_dark: () => nds({ shadowStrength: 0.42, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceDark, rimStrength: 0.085 }),
    face_blink: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceBlink, rimStrength: 0.075 }),
    face_happy: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceHappy, rimStrength: 0.08 }),
    face_cool: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceCool, rimStrength: 0.075 }),
    face_sleepy: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceSleepy, rimStrength: 0.075 }),
    face_wink: () => nds({ shadowStrength: 0.38, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceWink, rimStrength: 0.085 }),
    face_starry: () => nds({ shadowStrength: 0.38, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceStarry, rimStrength: 0.085 }),
    face_octo: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceOcto, rimStrength: 0.08 }),
    face_surprised: () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex.faceSurprised, rimStrength: 0.075 }),
  };
  // 표정 + 종족 얼굴 무늬(펭귄 흰 얼굴 · 곰·강아지 등 주둥이)를 함께 그린 표정 재질.
  // 예전엔 표정을 고르면 종족 무늬 없는 공용 표정 텍스처가 덮어 펭귄 흰 얼굴이 사라졌다 (사용자 피드백 2026-12-05)
  const EXPR_FACE_OPTS = {
    blink: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    happy: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 156, 180", blushAlpha: 0.62 },
    cool: { lineColor: "#3e4452", noseColor: "#e68ea0", blushRgba: "242, 166, 179" },
    sleepy: { lineColor: "#4a4339", noseColor: "#e69da8", blushRgba: "242, 166, 179" },
    wink: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 156, 180", blushAlpha: 0.62 },
    starry: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "244, 156, 180", blushAlpha: 0.64 },
    surprised: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    // 12-11 추가 9종 (노션 「얼굴 10종 추가」 중 「진지 단호」 제외 — 화남과 구분이 약함)
    heart: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    laugh: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    tongue: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    goofy: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    pout: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    teary: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    sob: { lineColor: "#4a3a48", noseColor: "#ee9bb5", blushRgba: "242, 166, 179" },
    snooze: { lineColor: "#4a4339", noseColor: "#e69da8", blushRgba: "242, 166, 179" },
    angry: { lineColor: "#3e4452", noseColor: "#e68ea0", blushRgba: "242, 166, 179" },
  };
  // 추가 9종의 기본(무늬 없는 종) 얼굴 재질 — 예전 7종은 위에서 하나씩 만든다
  for (const expr of ["heart", "laugh", "tongue", "goofy", "pout", "teary", "sob", "snooze", "angry"]) {
    lazyTex[`face_${expr}`] = () => createCuteFaceTexture({ ...EXPR_FACE_OPTS[expr], expression: expr });
    lazyMat[`face_${expr}`] = () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex[`face_${expr}`], rimStrength: 0.075 });
  }
  for (const [expr, opts] of Object.entries(EXPR_FACE_OPTS)) {
    for (const variant of ["penguin", "muzzle"]) {
      const key = `face_${expr}_${variant}`;
      lazyTex[key] = () => createCuteFaceTexture({ ...opts, ...(variant === "muzzle" ? { lineColor: "#46372c", noseColor: "#5c4335" } : {}), style: variant, expression: expr });
      lazyMat[key] = () => nds({ shadowStrength: 0.4, aoMinY: -0.8, aoMaxY: 0.7, faceMap: tex[key], rimStrength: 0.075 });
    }
  }
  for (const key of Object.keys(lazyTex)) lazyShared(tex, key, lazyTex[key]);
  for (const m of Object.values(mat)) if (m.uniforms?.uSceneTint) ndsMats.push(m);
  for (const key of Object.keys(lazyMat)) {
    lazyShared(mat, key, () => {
      const m = lazyMat[key]();
      // 지금 장면 조명(syncNdsLighting 이 재질마다 넣는 값)을 이미 있는 재질에서 그대로 옮긴다
      const from = mat.plush.uniforms, to = m.uniforms;
      to.uLightDir.value.copy(from.uLightDir.value);
      to.uSceneTint.value.copy(from.uSceneTint.value);
      to.uShadowTint.value.copy(from.uShadowTint.value);
      to.uNightExterior.value = from.uNightExterior.value;
      ndsMats.push(m);
      return m;
    });
  }
  SHARED = { geo, mat, tex, ndsMats };
  return SHARED;
}

/**
 * 처음 읽을 때 만들어 그 자리에 값으로 굳히는 속성. 아직 안 읽은 속성은 만들지 않는다 —
 * 그래서 전부 훑을 때는 Object.values() 대신 madeValues() 를 쓴다 (Object.values 는 읽는 순간 전부 만들어 버린다)
 */
function lazyShared(obj, key, make) {
  Object.defineProperty(obj, key, {
    configurable: true,
    enumerable: true,
    get() {
      const value = make();
      Object.defineProperty(obj, key, { value, writable: true, configurable: true, enumerable: true });
      return value;
    },
  });
}
/** 이미 만들어진 값만 (아직 안 만든 lazyShared 속성은 건너뛴다) */
function madeValues(obj) {
  const out = [];
  for (const d of Object.values(Object.getOwnPropertyDescriptors(obj))) if ("value" in d && d.value) out.push(d.value);
  return out;
}

function disposeShared() {
  if (!SHARED) return;
  for (const g of Object.values(SHARED.geo)) g.dispose();
  for (const m of madeValues(SHARED.mat)) m.dispose();
  for (const t of madeValues(SHARED.tex)) t.dispose?.();
  SHARED = null;
}

/** NDS 매트 셰이더 전체에 조명 방향·시간대 파스텔 틴트 적용 (프레임당 alloc 0) */
function syncNdsLighting(lx, ly, lz, tintHex, shR, shG, shB, nightExterior = 0) {
  if (!SHARED) return;
  const tint = typeof tintHex === "string" ? col(tintHex) : tintHex;
  // 미리보기(초상화·옷장)는 중립: 게임 화면은 매 프레임 syncNdsGrade 로 다시 건다
  const U = NDS_SHARED_UNIFORMS;
  U.uZoneLightStrength.value = 0;
  U.uGradeLift.value.set(0, 0, 0);
  U.uGradeGain.value.set(1, 1, 1);
  U.uGradeSat.value = 1;
  U.uOutTint.value.set(1, 1, 1);
  U.uOutHaze.value.w = 0;
  for (const m of SHARED.ndsMats) {
    m.uniforms.uLightDir.value.set(lx, ly, lz).normalize();
    m.uniforms.uSceneTint.value.copy(tint);
    m.uniforms.uShadowTint.value.set(shR, shG, shB);
    m.uniforms.uNightExterior.value = nightExterior;
  }
  SHARED.mat.flagStreet.color.set(nightExterior ? 0xb6c0d4 : 0xffffff);
}

/** 시간대 색보정 + 구역 빛 세기·개수 (게임 화면 전용, 프레임당 alloc 0) */
function syncNdsGrade(g, zoneCount) {
  const U = NDS_SHARED_UNIFORMS;
  U.uGradeLift.value.set(g.lift[0], g.lift[1], g.lift[2]);
  U.uGradeGain.value.set(g.gain[0], g.gain[1], g.gain[2]);
  U.uGradeSat.value = g.sat;
  U.uZoneLightStrength.value = g.zone;
  U.uZoneLightCount.value = zoneCount;
  if (g.outTint) {
    U.uOutTint.value.set(g.outTint[0], g.outTint[1], g.outTint[2]);
    U.uOutHaze.value.set(g.outHaze[0], g.outHaze[1], g.outHaze[2], g.outHaze[3]);
  }
}

/**
 * 시간대 색보정 표 (LUT 대용 — 개별 조명을 다 바꾸지 않고 화면 전체 색감을 한 곳에서 잡는다).
 * 낮=밝고 중립, 노을=따뜻하게, 밤=네온 대비, 심야=차갑고 어둡게. zone 은 구역 빛 웅덩이 세기.
 * 순흑 금지: lift 는 0 이상, gain 은 0.88 이상으로 둔다
 */
export const GRADES = Object.freeze({
  morning:  { bg: "#F1F4F6", dir: [-0.28, 0.68, 0.62], tint: "#F6FAFF", sh: [0.6, 0.6, 0.74],   ext: 0, lift: [0, 0.008, 0.022],  gain: [1, 1, 1.01],        sat: 0.96, zone: 0.1 },
  day:      { bg: "#F5F3EF", dir: [-0.42, 0.82, 0.5],  tint: "#FFFFFF", sh: [0.58, 0.54, 0.7],  ext: 0, lift: [0, 0, 0],          gain: [1, 1, 1],           sat: 1,    zone: 0.16 },
  dusk:     { bg: "#F4DFD8", dir: [-0.5, 0.66, 0.56],  tint: "#FFEAD9", sh: [0.66, 0.56, 0.7],  ext: 0, lift: [0.03, 0.012, 0],   gain: [1.02, 0.99, 0.95],  sat: 1.04, zone: 0.4 },
  night:    { bg: "#6B648C", dir: [-0.35, 0.82, 0.52], tint: "#F2E8DC", sh: [0.56, 0.52, 0.58], ext: 1, lift: [0, 0.006, 0.03],   gain: [0.98, 0.97, 1.01],  sat: 1.03, zone: 0.62 },
  latenight:{ bg: "#5A5478", dir: [-0.32, 0.84, 0.52], tint: "#DCD6EC", sh: [0.5, 0.47, 0.6],   ext: 1, lift: [0, 0.01, 0.042],   gain: [0.9, 0.92, 0.99],   sat: 0.88, zone: 0.52 },
  arena:    { bg: "#4C4666", dir: [-0.3, 0.84, 0.5],   tint: "#C9C1E2", sh: [0.44, 0.4, 0.58],  ext: 1, lift: [0.012, 0, 0.034], gain: [0.92, 0.9, 0.99],   sat: 1,    zone: 0.7 },
  blackout: { bg: "#3D3752", dir: [-0.35, 0.78, 0.52], tint: "#746C90", sh: [0.48, 0.44, 0.64], ext: 0, lift: [0, 0, 0.02],       gain: [0.95, 0.95, 1],     sat: 0.75, zone: 0 },
});

/**
 * 매장 바깥 빛 (12-11 노션 「계절별 배경 변화」 조명, 사용자 결정: 실외만).
 * 시간대마다 바깥 빛 색(tint)과 먼 곳 안개(haze, 세기 a)를 정하고, 계절·날씨가 그 위에 옅게 얹힌다.
 * 매장 안은 그대로다(셰이더가 매장 밖에서만 건다). 번개·반딧불이 같은 움직이는 효과는 없다 (차분한 UI 원칙)
 */
export const OUTDOOR_LIGHT = Object.freeze({
  morning:   { tint: [0.99, 1.0, 1.03],  haze: "#EEF2F6", a: 0.32 }, // 아침 옅은 안개
  day:       { tint: [1, 1, 1],          haze: "#F3F1EC", a: 0.1 },
  dusk:      { tint: [1.03, 0.97, 0.92], haze: "#F4D6C8", a: 0.2 },  // 노을빛
  night:     { tint: [1, 1, 1],          haze: "#5E5A80", a: 0.24 }, // 밤 감광은 uNightExterior 가 따로 건다
  latenight: { tint: [0.96, 0.97, 1.0],  haze: "#4E4A6C", a: 0.3 },
});
/** 계절 빛 색 (낮 기준, 노을엔 50%·밤엔 35%만): 봄 분홍빛 · 여름 쨍한 볕 · 가을 금빛 · 겨울 푸르고 차갑게 */
export const SEASON_LIGHT = Object.freeze({
  spring: [1.03, 0.97, 0.99],
  summer: [1.04, 1.03, 0.94],
  autumn: [1.05, 0.96, 0.86],
  winter: [0.93, 0.97, 1.06],
});
/** 날씨 빛: 비 = 흐리고 회색 안개, 눈 = 희고 차가운 안개, 더운 날 = 따뜻한 아지랑이 */
export const WEATHER_LIGHT = Object.freeze({
  rainy_day: { tint: [0.86, 0.89, 0.95], haze: "#B9BFCB", a: 0.26 },
  snowy_day: { tint: [0.98, 1.0, 1.04],  haze: "#F1F4F8", a: 0.18 },
  hot_day:   { tint: [1.03, 1.01, 0.95], haze: "#F7EBD9", a: 0.06 },
});
const SEASON_LIGHT_WEIGHT = { morning: 1, day: 1, dusk: 0.5, night: 0.35, latenight: 0.35 };
/** 바깥 빛 목표값 { tint:[r,g,b], haze:[r,g,b,a] } (색은 렌더러 작업 색공간). out 을 주면 거기에 채운다 */
export function outdoorLight({ phase, hour, season = "summer", weather = "" }, out = { tint: [1, 1, 1], haze: [1, 1, 1, 0] }) {
  const g = phase === "night" ? (hour < 6 ? "latenight" : "night") : phase === "dusk" ? "dusk" : hour < 10 ? "morning" : "day";
  const base = OUTDOOR_LIGHT[g];
  const sl = SEASON_LIGHT[season] || SEASON_LIGHT.summer, w = SEASON_LIGHT_WEIGHT[g];
  const wx = WEATHER_LIGHT[weather];
  const night = g === "night" || g === "latenight";
  const hz = col(base.haze);
  let hr = hz.r, hg = hz.g, hb = hz.b, a = base.a;
  for (let i = 0; i < 3; i++) out.tint[i] = Math.min(1.1, base.tint[i] * (1 + (sl[i] - 1) * w) * (wx ? 1 + (wx.tint[i] - 1) * (night ? 0.5 : 1) : 1));
  if (wx) {
    const wc = col(wx.haze), m = night ? 0.4 : 0.8;
    hr += (wc.r - hr) * m; hg += (wc.g - hg) * m; hb += (wc.b - hb) * m;
    a += wx.a * (night ? 0.6 : 1);
  }
  out.haze[0] = hr; out.haze[1] = hg; out.haze[2] = hb; out.haze[3] = Math.min(0.5, a);
  return out;
}

/** 지금 화면에 걸 색보정 이름 (아침 / 낮 / 노을 / 밤 / 심야 / 아레나 경기 / 정전) */
export function gradeName({ phase, hour, blackout = false, arenaShow = false }) {
  if (blackout) return "blackout";
  if (arenaShow) return "arena";
  if (phase === "night") return hour < 6 ? "latenight" : "night";
  if (phase === "dusk") return "dusk";
  return hour < 10 ? "morning" : "day";
}

/** 구역 빛 색: PC 자리 = 모니터의 찬 청백색, 매점 = 따뜻한 주황, 간판 = 네온 분홍 */
export const ZONE_LIGHT_COLORS = Object.freeze({
  monitor: "#C9DAFF",
  kitchen: "#FFC88C",
  neon: "#FFB0DA",
  // 축 13 프리미엄 조명: PC 자리 찬 빛에 등 색을 반쯤 섞는다 (전구색은 따뜻하게, RGB 는 보랏빛)
  style: { warm: "#FFE2A6", iron: "#FFDDA8", hanji: "#FFF0D2", rgb: "#D2BEFF" },
});

/**
 * 층·구역별 빛 웅덩이 목록 (정적 장면을 다시 지을 때만 계산). 반환: { x, z, hx, hz, hex, w }[] — 월드 좌표 중심·반폭, 색, 세기.
 * 간판 네온은 밤에만, 매점 주황은 노을부터 진해진다. 정전이면 아무 빛도 없다(색보정 zone 0)
 */
export function zoneLightPools(state, { phase = "day", floor = 1, unlocked = null, lightPreview = null } = {}) {
  const out = [];
  const night = phase === "night", dusk = phase === "dusk";
  const rect = (r, hex, w) => out.push({ x: SX(r.x + r.w / 2), z: SZ(r.y + r.h / 2), hx: r.w / TILE / 2, hz: r.h / TILE / 2, hex, w });
  if (floor === 2) {
    const f2 = state.floors?.[2]?.facilities || {};
    for (const def of FLOOR2_FACILITIES) if ((f2[def.id] || 0) > 0) rect(def.rect, mixHex(def.accent, "#FFFFFF", 0.15), 0.8);
  } else if (floor === 3) {
    for (const z of RANK_FLOOR_ZONES) {
      if (!isRankZoneBuilt(state, z.id)) continue;
      const spec = RANK_ZONE_PALETTE[z.id];
      rect(z.rect, spec ? mixHex(spec.accent, "#FFFFFF", 0.3) : ZONE_LIGHT_COLORS.monitor, 0.9);
    }
  } else {
    const has = (id) => (unlocked ? unlocked.has(id) : (state.unlockedZones || ["starter"]).includes(id));
    for (const z of ZONES) {
      if (!has(z.id)) continue;
      const style = lightPreview?.areaId === z.id ? lightPreview.styleId : lightOf(state, z.id);
      const s = ZONE_LIGHT_COLORS.style[style];
      rect(z.rect, s ? mixHex(ZONE_LIGHT_COLORS.monitor, s, 0.5) : ZONE_LIGHT_COLORS.monitor, 1);
    }
    rect({ x: COUNTER_BOX.x, y: COUNTER_BOX.y, w: COUNTER_BOX.w, h: SNACK_B_BOTTOM - COUNTER_BOX.y }, ZONE_LIGHT_COLORS.kitchen, night || dusk ? 0.85 : 0.6);
    // 뒷벽 가운데 간판 아래 네온 띠 (밤에만)
    //  (중심을 벽 안쪽으로 1.6칸 당겨 벽 너머 건물까지 번지지 않게)
    if (night || dusk) out.push({ x: 0, z: SZ(BACK_WALL_Y) + 1.6, hx: 4.5, hz: 0.4, hex: ZONE_LIGHT_COLORS.neon, w: night ? 0.9 : 0.45 });
  }
  return out.slice(0, ZONE_LIGHT_MAX);
}

/** 구역 빛 목록을 공유 uniform 에 올린다 (정적 장면 재구성 때만) */
function uploadZoneLights(pools) {
  const U = NDS_SHARED_UNIFORMS;
  for (let i = 0; i < pools.length; i++) {
    const p = pools[i], c = col(p.hex);
    U.uZoneLight.value[i].set(p.x, p.z, p.hx, p.hz);
    U.uZoneLightCol.value[i].set(c.r, c.g, c.b, p.w);
  }
  return pools.length;
}

const COLOR_CACHE = new Map();
function col(hex) {
  let c = COLOR_CACHE.get(hex);
  if (!c) { c = new THREE.Color(hex); COLOR_CACHE.set(hex, c); }
  return c;
}

/** 가구 조각 색이 나무 색(주황·갈색 계열, 너무 진하거나 너무 연하지 않음)이면 1 = 나뭇결, 아니면 0. 색마다 한 번만 계산 */
const WOOD_CACHE = new Map();
const _hsl = { h: 0, s: 0, l: 0 };
function woodDetail(hex) {
  let v = WOOD_CACHE.get(hex);
  if (v === undefined) {
    col(hex).getHSL(_hsl);
    const deg = _hsl.h * 360;
    v = deg >= 16 && deg <= 46 && _hsl.s >= 0.18 && _hsl.s <= 0.7 && _hsl.l >= 0.3 && _hsl.l <= 0.86 ? 1 : 0;
    WOOD_CACHE.set(hex, v);
  }
  return v;
}

/** 쿠션(plush) 조각은 천 짜임 2. 다만 초록(화분 잎)은 천이 아니라 0 */
const CLOTH_CACHE = new Map();
function clothDetail(hex) {
  let v = CLOTH_CACHE.get(hex);
  if (v === undefined) {
    col(hex).getHSL(_hsl);
    const deg = _hsl.h * 360;
    v = deg >= 75 && deg <= 170 && _hsl.s >= 0.15 ? 0 : 2;
    CLOTH_CACHE.set(hex, v);
  }
  return v;
}

// 재사용 임시 객체 (프레임 루프 안 new 금지)
const _pos = new THREE.Vector3();
const _scl = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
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
 * 캐릭터 부품 해상도 재배분 (2026-12-08). addCharacter 가 그리는 동안(b.charLod) 눈 반짝이·매듭·단추처럼
 * 화면에서 몇 픽셀인 점 부품(캐릭터 기준 가장 긴 축 0.1 미만)만 경량판을 쓰고, 나머지는 원본 그대로.
 * 처음엔 0.1~0.3 부품용 중간 단계도 있었지만 부품 종류마다 InstancedMesh(그리기 호출)가 늘어
 * 영업 중 46 → 56회가 됐고 삼각형은 2%만 줄어 뺐다 (12-08 성능 점검).
 */
const CHAR_LOD = { ball: "ballTiny", pill: "pillTiny", ring: "ringTiny", band: "bandTiny" };
const CHAR_HI = { ball: "ballHi", pill: "pillHi" };
export const CHAR_LOD_TINY = 0.1;
export const CHAR_HI_MIN = 0.25;
// 매끈판(ballHi·pillHi)은 캐릭터가 크게 보일 때만: 게임 화면에서 1유닛이 이 픽셀 이상(캐릭터 키 약 85px)일 때.
// 기본 줌(폰 약 15, PC 약 31 px/유닛)에선 각짐이 안 보이는데 손님 30명 기준 삼각형이 운영판보다 +23% 늘어 (12-08 성능 점검)
export const CHAR_HI_PX_PER_UNIT = 45;
// 캐릭터가 작게 보일 때(매끈판을 안 쓸 때) 머리·손발·귀·휜 꼬리는 분할이 적은 판 (운영판과 같은 분할)
const CHAR_LO = { head: "headLo", foot: "footLo", hand: "handLo", tailCurve: "tailCurveLo", earCat: "earCatLo" };
// 의상 후드처럼 머리를 감싸는 큰 반구(가장 긴 축 1 이상)는 10분할이면 뒷모습 외곽이 10각으로 각져 보인다 (12-10 사용자
// 「후드 뒷모습 매끄럽게」). 큰 반구만 분할을 올린다 — 작은 반구(단추·모자 꼭지·소품)는 그대로라 그리기 호출은 최대 +1.
export const CHAR_DOME_BIG = 1;
// 멀리 보일 때(far): 게임 화면에서 1유닛이 이 픽셀 미만일 때 — 폰 세로 기본 줌(약 15px/유닛, 캐릭터 키 약 35px).
// 이때는 공·캡슐·고리·별·하트·손발을 한 단계 더 가벼운 판으로 그린다 (12-11 성능 점검 4-2: 후반 영업 중 프레임당 삼각형
// 73.8만 중 캐릭터가 29.6만, 그중 고리 192·공 140·캡슐 144 삼각형짜리가 20만). 지름 0.5유닛 공이 화면에서 8px 이라
// 8각과 10각의 외곽 차이가 0.3px 아래다. 조금만 확대해도(20px/유닛 이상) 원래 판으로 돌아가고, PC 기본 줌(약 31)·미리보기는 해당 없음.
export const CHAR_FAR_PX_PER_UNIT = 20;
// far 에서도 큰 부품(가장 긴 축이 이 값 이상: 망토·양털 뭉치 같은 큰 공, 큰 별)은 원본 그대로.
// 고리(옷깃·목도리·헤드셋 띠)만은 크기와 상관없이 가벼운 판: 관 굵기가 화면에서 1px 이라 16각 → 12각 차이가 0.15px
export const CHAR_FAR_KEEP = 0.5;
const CHAR_FAR = { ball: "ballLite", pill: "pillTiny", ring: "ringLite", star: "starLite", heart: "heartLite" };
const CHAR_FAR_LO = { foot: "footFar", hand: "handFar" };
export function charLodGeo(geoName, sx, sy, sz, hi = true, far = false) {
  if (geoName === "dome") return Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sz)) >= CHAR_DOME_BIG ? (hi ? "domeHi" : "domeMid") : geoName;
  if (!hi && CHAR_LO[geoName]) return (far && CHAR_FAR_LO[geoName]) || CHAR_LO[geoName];
  const lod = CHAR_LOD[geoName];
  if (!lod && !(far && CHAR_FAR[geoName])) return geoName;
  const m = Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sz));
  if (lod && m < CHAR_LOD_TINY) return lod;
  if (far && !hi) return (m < CHAR_FAR_KEEP || geoName === "ring") && CHAR_FAR[geoName] ? CHAR_FAR[geoName] : geoName;
  return hi && m >= CHAR_HI_MIN && CHAR_HI[geoName] ? CHAR_HI[geoName] : geoName;
}

// 매장 소품 경량판 (PROP_LOD): 정적 디오라마에서 화면에 몇 픽셀인 작은 부품은 면이 적은 도형으로 그린다.
// 가구 1~14차 리디자인으로 가는 봉·작은 공·별이 크게 늘어 삼각형이 2배가 된 것을 되돌리는 장치. 미리보기·캐릭터는 그대로.
export const PROP_LOD = Object.freeze({ ball: 0.13, ballMid: 0.3, dome: 0.3, bush: 0.5, disc: 0.5, star: 0.36, heart: 0.36, ring: 0.5, rodDiameter: 0.1 });
const PILL_TO_CYL_R = 0.64; // 캡슐 지름(0.32×2) → 원통 지름 1
const PILL_TO_CYL_H = 1.08; // 캡슐 전체 길이(0.44 + 0.32×2) → 원통 높이 1
export function propLodGeo(geoName, sx, sy, sz) {
  const big = Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sz));
  if (geoName === "ball") return big < PROP_LOD.ball ? "ballTiny" : big < PROP_LOD.ballMid ? "ballLite" : geoName;
  if (geoName === "dome") return big < PROP_LOD.dome ? "domeLite" : geoName;
  if (geoName === "bush") return big < PROP_LOD.bush ? "bushLite" : geoName;
  if (geoName === "disc") return big < PROP_LOD.disc ? "cyl" : geoName; // 16분할 원판 → 10분할 원통 (같은 묶음이라 그리기 호출 안 늚)
  if (geoName === "star") return big < PROP_LOD.star ? "starLite" : geoName;
  if (geoName === "heart") return big < PROP_LOD.heart ? "heartLite" : geoName;
  if (geoName === "ring") return big < PROP_LOD.ring ? "ringLite" : geoName;
  // 가는 봉(지름 < 0.1 × 0.64)은 둥근 끝이 안 보이니 같은 크기의 원통으로
  if (geoName === "pill" && Math.min(Math.abs(sx), Math.abs(sz)) < PROP_LOD.rodDiameter) return "rod";
  return geoName;
}

/**
 * 부품(geometry × material)별 InstancedMesh 묶음. 정적 디오라마는 상태가 바뀔 때만, 캐릭터·이펙트는 매 프레임 다시 채운다.
 */
/** 조각 하나(단위 도형 × 변환 행렬)의 대략 경계 = 중심 ± 가장 긴 축의 반 */
function growBounds(bd, e) {
  const r = 0.5 * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
  if (e[12] - r < bd.minX) bd.minX = e[12] - r;
  if (e[12] + r > bd.maxX) bd.maxX = e[12] + r;
  if (e[13] - r < bd.minY) bd.minY = e[13] - r;
  if (e[13] + r > bd.maxY) bd.maxY = e[13] + r;
  if (e[14] - r < bd.minZ) bd.minZ = e[14] - r;
  if (e[14] + r > bd.maxZ) bd.maxZ = e[14] + r;
}

/**
 * 인스턴스 칸 중 실제로 쓴 앞부분(count개)만 GPU에 다시 올린다.
 * needsUpdate 만 켜면 용량(cap) 전체를 매 프레임 올린다 (바쁜 가게에서 조용한 가게로 옮기면 약 5배, 12-18 점검)
 */
function markUsed(attr, count) {
  if (count <= 0) return; // 안 그리는 부품은 올릴 것도 없다
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, count * attr.itemSize);
  attr.needsUpdate = true;
}

class Batch {
  constructor(scene, { dynamic = false } = {}) {
    this.scene = scene;
    this.dynamic = dynamic;
    this.parts = new Map();
    // geo → (mat → 부품). 예전엔 add() 마다 `${geo}|${mat}` 문자열을 만들어 프레임당 수천 개가 쌓였다 (12-09 성능 점검)
    this.partIndex = new Map();
    this.parent = null; // 계층 변환 (캐릭터 루트)
    this.furniturePick = null;
    this.furnitureGhost = false;
    this.charLod = false; // addCharacter 가 그리는 동안만 true (CHAR_LOD)
    this.charHi = true; // 매끈판 사용 (미리보기는 늘 true, 게임 화면은 줌에 따라)
    this.charFar = false; // 멀리 보일 때 경량판 (게임 화면의 폰 기본 줌에서만 true — CHAR_FAR_PX_PER_UNIT)
    this.fabric = -1; // 옷 껍질(shell_p*)에 넣을 옷감 칸 (addCharacter 가 정함)
    this.furn = false; // 가구를 그리는 동안 true: std·plush 조각을 결 있는 가구 재질(furn·furnPlush)로 보낸다
    this.mute = false; // true 면 add() 를 버린다 (드레스룸 「아이템만」 썸네일: 몸은 빼고 아이템만)
    this.bounds = null; // { minX, minY, minZ, maxX, maxY, maxZ } 를 주면 그린 조각들의 대략 경계를 넓힌다 (아이템 구도 맞추기)
    this.rec = null; // 조각 기억(앉은 캐릭터): 값이 있으면 add() 가 넣은 조각을 여기에도 적는다 (addSeatedCharacter)
    this.seatedEvery = 0; // 앉은 캐릭터 기억을 몇 초마다 새로 계산하나 (게임 화면이 줌에 따라 정한다, 0 = 매번)
    this.gen = 0; // dispose() 마다 올린다 — 옛 묶음의 부품을 가리키는 기억을 버리게
  }

  part(geoName, matName) {
    let byMat = this.partIndex.get(geoName);
    if (!byMat) { byMat = new Map(); this.partIndex.set(geoName, byMat); }
    let p = byMat.get(matName);
    if (!p) {
      p = { geoName, matName, mesh: null, cap: 0, count: 0, prevCount: 0, picks: [], hasPick: false, geo: null, fab: null, det: null };
      byMat.set(matName, p);
      this.parts.set(`${geoName}|${matName}`, p);
    }
    return p;
  }

  ensure(p, need) {
    if (p.mesh && p.cap >= need) return;
    const { geo, mat } = shared();
    const cap = Math.max(16, p.cap * 2, need);
    // 옷감 재질은 인스턴스마다 옷감 칸(instFabric)이 필요해 이 부품 전용 지오메트리 사본에 붙인다
    let partGeo = geo[p.geoName];
    if (mat[p.matName]?.defines?.USE_FABRIC !== undefined) {
      const fab = new THREE.InstancedBufferAttribute(new Float32Array(cap).fill(-1), 1);
      fab.setUsage(THREE.DynamicDrawUsage); // 캐릭터 묶음은 매 프레임 다시 채운다
      if (p.fab) fab.array.set(p.fab.array.subarray(0, p.count));
      p.geo?.dispose();
      p.geo = partGeo.clone();
      p.geo.setAttribute("instFabric", fab);
      p.fab = fab;
      partGeo = p.geo;
    }
    // 가구 결 재질은 인스턴스마다 결 종류(instDetail)가 필요하다 (옷감과 같은 방식)
    if (mat[p.matName]?.defines?.USE_DETAIL !== undefined) {
      const det = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
      det.setUsage(THREE.DynamicDrawUsage);
      if (p.det) det.array.set(p.det.array.subarray(0, p.count));
      p.geo?.dispose();
      p.geo = partGeo.clone();
      p.geo.setAttribute("instDetail", det);
      p.det = det;
      partGeo = p.geo;
    }
    const mesh = new THREE.InstancedMesh(partGeo, mat[p.matName], cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    mesh.frustumCulled = !this.dynamic;
    if (this.dynamic) {
      // 동적 묶음은 매 프레임 움직이므로 경계 구를 다시 재지 않고 월드 전체를 덮는 구 하나로 고정한다.
      // (null 로 비우면 three 가 그릴 순서를 정할 때마다 모든 인스턴스를 돌며 다시 계산했다, 12-09 성능 점검)
      mesh.count = 0;
      mesh.computeBoundingSphere();
      mesh.boundingSphere.center.set(0, 0, 0);
      mesh.boundingSphere.radius = 1e5;
    }
    mesh.renderOrder = p.matName === "shade" ? 1 : p.matName === "glass" || p.matName === "ghost" ? 2 : 0;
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
    // picks 는 비우지 않는다: 매 프레임 0으로 줄였다 다시 키우면 부품마다 배열을 새로 늘린다. 남는 꼬리는 end() 에서 자른다
    for (const p of this.parts.values()) { p.count = 0; p.hasPick = false; }
    this.parent = null;
  }

  /** 상자/원통 등 한 조각 추가. pick 이 있으면 Raycaster 피킹 대상 */
  add(geoName, matName, hex, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, pick = null) {
    if (this.mute) return;
    if (this.charLod) geoName = charLodGeo(geoName, sx, sy, sz, this.charHi, this.charFar);
    else if (!this.dynamic) {
      geoName = propLodGeo(geoName, sx, sy, sz);
      if (geoName === "rod") { geoName = "cyl"; sx *= PILL_TO_CYL_R; sy *= PILL_TO_CYL_H; sz *= PILL_TO_CYL_R; }
    }
    let detail = 0;
    if (this.furn && !this.furnitureGhost && (matName === "std" || matName === "plush")) {
      detail = matName === "plush" ? clothDetail(hex) : woodDetail(hex);
      matName = matName === "plush" ? "furnPlush" : "furn";
    }
    const p = this.part(geoName, this.furnitureGhost ? "ghost" : matName);
    this.ensure(p, p.count + 1);
    // 조각 변환(Euler YXZ · 크기 · 위치)을 쿼터니언을 거치지 않고 바로 행렬로 쓴다 — compose() 와 같은 값.
    // 프레임당 수천 번 불리는 곳이라 Vector3·Euler·Quaternion 을 거치는 값만으로 렌더 JS 의 1/3 이었다 (12-11 성능 점검 4-1)
    const we = _world.elements;
    const cy = ry ? Math.cos(ry) : 1, sny = ry ? Math.sin(ry) : 0;
    let m0, m1, m2, m4, m5, m6, m8, m9, m10;
    if (rx || rz) {
      const cx = Math.cos(rx), snx = Math.sin(rx), cz = Math.cos(rz), snz = Math.sin(rz);
      m0 = (cy * cz + sny * snz * snx) * sx; m1 = cx * snz * sx; m2 = (cy * snz * snx - sny * cz) * sx;
      m4 = (sny * cz * snx - cy * snz) * sy; m5 = cx * cz * sy; m6 = (sny * snz + cy * cz * snx) * sy;
      m8 = cx * sny * sz; m9 = -snx * sz; m10 = cx * cy * sz;
    } else {
      m0 = cy * sx; m1 = 0; m2 = -sny * sx;
      m4 = 0; m5 = sy; m6 = 0;
      m8 = sny * sz; m9 = 0; m10 = cy * sz;
    }
    if (this.parent) {
      const pe = this.parent.elements;
      const a0 = pe[0], a1 = pe[1], a2 = pe[2], a4 = pe[4], a5 = pe[5], a6 = pe[6], a8 = pe[8], a9 = pe[9], a10 = pe[10];
      we[0] = a0 * m0 + a4 * m1 + a8 * m2; we[1] = a1 * m0 + a5 * m1 + a9 * m2; we[2] = a2 * m0 + a6 * m1 + a10 * m2;
      we[4] = a0 * m4 + a4 * m5 + a8 * m6; we[5] = a1 * m4 + a5 * m5 + a9 * m6; we[6] = a2 * m4 + a6 * m5 + a10 * m6;
      we[8] = a0 * m8 + a4 * m9 + a8 * m10; we[9] = a1 * m8 + a5 * m9 + a9 * m10; we[10] = a2 * m8 + a6 * m9 + a10 * m10;
      we[12] = a0 * x + a4 * y + a8 * z + pe[12]; we[13] = a1 * x + a5 * y + a9 * z + pe[13]; we[14] = a2 * x + a6 * y + a10 * z + pe[14];
    } else {
      we[0] = m0; we[1] = m1; we[2] = m2; we[4] = m4; we[5] = m5; we[6] = m6; we[8] = m8; we[9] = m9; we[10] = m10;
      we[12] = x; we[13] = y; we[14] = z;
    }
    we[3] = 0; we[7] = 0; we[11] = 0; we[15] = 1;
    const at = p.count, im = p.mesh.instanceMatrix.array, io = at * 16;
    for (let k = 0; k < 16; k++) im[io + k] = we[k];
    if (this.bounds) growBounds(this.bounds, we);
    const hc = col(hex), ic = p.mesh.instanceColor.array;
    ic[at * 3] = hc.r; ic[at * 3 + 1] = hc.g; ic[at * 3 + 2] = hc.b;
    if (p.fab) p.fab.array[p.count] = this.fabric;
    if (p.det) p.det.array[p.count] = detail;
    const pk = this.furniturePick || pick;
    p.picks[p.count] = pk;
    if (pk) p.hasPick = true;
    p.count += 1;
    const rec = this.rec;
    if (rec) {
      const i = rec.n;
      if (i >= rec.cap) growCharRecord(rec);
      rec.parts[i] = p;
      rec.picks[i] = pk;
      rec.f[i] = this.fabric;
      const m = rec.m, o = i * 16;
      rec.c[i * 3] = hc.r; rec.c[i * 3 + 1] = hc.g; rec.c[i * 3 + 2] = hc.b;
      for (let k = 0; k < 16; k++) m[o + k] = we[k];
      rec.n = i + 1;
    }
  }

  /** 기억해 둔 조각들을 변환 계산 없이 그대로 다시 넣는다 (같은 순서 · 같은 부품) */
  replay(rec) {
    const parts = rec.parts, picks = rec.picks, m = rec.m, c = rec.c, f = rec.f;
    for (let i = 0, n = rec.n; i < n; i++) {
      const p = parts[i];
      if (p.count >= p.cap) this.ensure(p, p.count + 1);
      const at = p.count, dst = p.mesh.instanceMatrix.array, o = at * 16, s = i * 16;
      for (let k = 0; k < 16; k++) dst[o + k] = m[s + k];
      const dc = p.mesh.instanceColor.array;
      dc[at * 3] = c[i * 3]; dc[at * 3 + 1] = c[i * 3 + 1]; dc[at * 3 + 2] = c[i * 3 + 2];
      if (p.fab) p.fab.array[at] = f[i];
      if (p.det) p.det.array[at] = 0;
      const pk = picks[i];
      p.picks[at] = pk;
      if (pk) p.hasPick = true;
      p.count = at + 1;
    }
  }

  end() {
    for (const p of this.parts.values()) {
      if (p.picks.length > p.count) p.picks.length = p.count; // 지난 프레임보다 줄었을 때만 꼬리를 자른다 (사라진 대상을 붙잡지 않게)
      if (!p.mesh) continue;
      const wasZero = p.prevCount === 0;
      p.prevCount = p.count;
      if (p.count === 0 && wasZero) { p.mesh.visible = false; continue; }
      p.mesh.count = p.count;
      p.mesh.visible = p.count > 0;
      markUsed(p.mesh.instanceMatrix, p.count);
      if (p.mesh.instanceColor) markUsed(p.mesh.instanceColor, p.count);
      if (p.fab) markUsed(p.fab, p.count);
      if (p.det) markUsed(p.det, p.count);
      if (!this.dynamic) {
        p.mesh.boundingSphere = null;
        p.mesh.boundingBox = null;
        if (p.count > 0) p.mesh.computeBoundingSphere();
      }
    }
  }

  pickables(out) {
    for (const p of this.parts.values()) {
      if (p.mesh && p.count > 0 && p.hasPick) out.push(p.mesh);
    }
    return out;
  }

  dispose() {
    for (const p of this.parts.values()) {
      if (!p.mesh) continue;
      this.scene.remove(p.mesh);
      p.mesh.dispose();
      p.geo?.dispose();
    }
    this.parts.clear();
    this.partIndex.clear();
    this.gen += 1;
  }
}

// ── 3D 조형 키트 (NDS 부드러운 로우폴리 · 100% 코드 지오메트리) ─────────────
function boxAt(b, hex, x, z, w, h, d, y0 = 0, ry = 0, pick = null, mat = "std") {
  b.add("box", mat, hex, x, y0 + h / 2, z, w, h, d, ry, 0, 0, pick);
}

function softShadow(b, x, z, w, d = w, y = 0.015) {
  b.add("plane", "shade", "#FFFFFF", x, y, z, w, 1, d);
}

/**
 * 매장 고정 화분 (입구·창가·카운터·매점·구역 모서리 등). 12-08: 1차 업그레이드 「몬스테라 화분」(plant_pot) 과 같은
 * 도자기 화분 + 하트 잎 모양으로 다시 그림. 바닥 지름은 예전과 같다(약 0.5 × s).
 * tall = 이끼 기둥을 타고 오르는 키 큰 몬스테라(약 1.9 × s), 아니면 낮은 몬스테라(약 1.0 × s).
 */
const PLANT_LEAVES = ["#85BE9E", "#6EA888", "#A8D5B9"];
const PLANT_LOW = [[0, 0.24, 0.78, 0.44, 0.95], [-1.15, 0.24, 0.72, 0.42, 0.9], [1.15, 0.24, 0.74, 0.42, 0.9], [-2.4, 0.22, 0.82, 0.42, 0.85], [2.4, 0.22, 0.84, 0.42, 0.85], [0.2, 0.1, 0.98, 0.44, 1.25]];
const PLANT_TALL = [[0.5, 0.28, 0.8, 0.58, 0.95], [-0.9, 0.3, 0.96, 0.6, 0.9], [1.7, 0.28, 1.1, 0.58, 0.9], [-2.2, 0.28, 1.24, 0.56, 0.85], [2.6, 0.26, 1.38, 0.56, 0.9], [-0.2, 0.26, 1.52, 0.56, 1.0], [1.0, 0.22, 1.66, 0.5, 1.1], [-1.4, 0.2, 1.76, 0.46, 1.2]];
function plant(b, x, z, s = 1, tall = false, pick = null) {
  softShadow(b, x, z, 0.85 * s);
  const add = (g, m, c, px, py, pz, sx, sy, sz, ry = 0, rx = 0) => b.add(g, m, c, x + px * s, py * s, z + pz * s, sx * s, sy * s, sz * s, ry, rx, 0, pick);
  const potH = tall ? 0.46 : 0.32, soil = potH + 0.085;
  add("cyl", "std", "#E4B293", 0, potH / 2, 0, 0.44, potH, 0.44);
  add("cyl", "std", "#F2C9AE", 0, potH + 0.03, 0, 0.52, 0.1, 0.52);
  add("ring", "std", PALETTE.white, 0, potH + 0.08, 0, 0.54, 0.54, 0.45, 0, Math.PI / 2);
  add("disc", "std", "#7C5D4A", 0, soil, 0, 0.44, 0.03, 0.44);
  add("ball", "std", "#D9D2CA", 0.1, soil + 0.02, 0.07, 0.08, 0.04, 0.07);
  if (tall) add("cyl", "plush", "#A77E5C", 0, soil + 0.62, -0.03, 0.08, 1.24, 0.08);
  const leaves = tall ? PLANT_TALL : PLANT_LOW;
  for (let i = 0; i < leaves.length; i++) {
    const [a, r, ly, size, tilt] = leaves[i];
    const lx = Math.sin(a) * r, lz = Math.cos(a) * r;
    // 줄기: 낮은 화분은 흙에서 잎까지, 키 큰 화분은 기둥에서 옆으로 뻗는다
    if (tall) add("pill", "plush", "#6AA684", lx * 0.5, ly - 0.05, lz * 0.5, 0.035, r, 0.035, a, 1.2);
    else add("pill", "plush", "#6AA684", lx * 0.5, (soil + ly) * 0.5, lz * 0.5, 0.04, (ly - soil) * 0.9, 0.04, a, 0.35);
    add("heart", "plush", PLANT_LEAVES[i % 3], lx, ly, lz, size, size * 0.94, 0.04, a, -tilt);
  }
  add("heart", "plush", "#C8EBCE", 0, tall ? 1.88 : 0.98, 0.02, 0.18, 0.18, 0.03, 0, -1.2);
}

const ARCADE_PICK = Object.freeze({ kind: "arcade" });
const FIXED_PROP = Object.freeze({ kind: "fixed_prop" });

function arcadeCab(b, x, z, ry = 0, hex = PALETTE.pink, pick = null) {
  softShadow(b, x, z, 1.2, 1.1);
  boxAt(b, hex, x, z, 0.8, 1.5, 0.7, 0, ry, pick);
  const fx = Math.sin(ry) * 0.36, fz = Math.cos(ry) * 0.36;
  b.add("box", "std", PALETTE.lavender, x + fx * 0.6, 1.0, z + fz * 0.6, 0.82, 0.12, 0.5, ry, -0.5, 0, pick);
  b.add("box", "glow", "#C8EAF7", x + fx, 1.18, z + fz, 0.6, 0.42, 0.04, ry, -0.12, 0, pick);
  b.add("box", "std", "#A993D1", x, 1.6, z, 0.84, 0.22, 0.74, ry, 0, 0, pick);
  b.add("box", "glow", "#FFEAB8", x + fx, 1.6, z + fz, 0.6, 0.12, 0.04, ry, 0, 0, pick);
  b.add("ball", "plush", "#F296A6", x + fx * 1.25, 0.98, z + fz * 1.25, 0.12, 0.12, 0.12, 0, 0, 0, pick);
}

function vending(b, x, z, ry = 0, hex = PALETTE.pink, pick = null) {
  softShadow(b, x, z, 1.3, 1.15);
  boxAt(b, hex, x, z, 0.96, 1.74, 0.78, 0, ry, pick);
  const c = Math.cos(ry), s = Math.sin(ry);
  const off = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  let p = off(-0.1, 0.39);
  b.add("box", "glow", "#EDF7FF", p[0], 1.1, p[1], 0.56, 0.96, 0.04, ry, 0, 0, pick);
  const rows = [
    ["#F4A7B9", PALETTE.mint, PALETTE.butter, PALETTE.lavender],
    [PALETTE.sky, "#F7C59F", "#F2A8B8", PALETTE.cream],
    [PALETTE.lavender, PALETTE.mint, PALETTE.butter, "#B8DDF2"],
  ];
  for (let r = 0; r < rows.length; r++) {
    const cy = 1.38 - r * 0.28;
    p = off(-0.1, 0.415);
    b.add("box", "std", PALETTE.white, p[0], cy - 0.11, p[1], 0.52, 0.025, 0.04, ry, 0, 0, pick);
    p = off(-0.1, 0.432);
    b.add("box", "glow", PALETTE.butter, p[0], cy - 0.125, p[1], 0.48, 0.035, 0.02, ry, 0, 0, pick);
    for (let i = 0; i < 4; i++) {
      const cp = off(-0.1 + (i - 1.5) * 0.115, 0.42);
      b.add("cyl", "plush", rows[r][i], cp[0], cy, cp[1], 0.082, 0.16, 0.082, 0, 0, 0, pick);
    }
  }
  p = off(0.31, 0.4);
  b.add("box", "std", PALETTE.cream, p[0], 1.02, p[1], 0.18, 0.52, 0.03, ry, 0, 0, pick);
  p = off(0.31, 0.42);
  b.add("box", "glow", PALETTE.butter, p[0], 1.2, p[1], 0.11, 0.06, 0.02, ry, 0, 0, pick);
  p = off(-0.08, 0.4);
  b.add("box", "std", PALETTE.cream, p[0], 0.3, p[1], 0.54, 0.18, 0.05, ry, 0, 0, pick);
  p = off(-0.08, 0.425);
  b.add("box", "std", "#6D625E", p[0], 0.29, p[1], 0.44, 0.1, 0.03, ry, 0, 0, pick);
}

function kiosk(b, x, z, pick = null) {
  softShadow(b, x, z, 1.1, 1.0);
  b.add("box", "std", PALETTE.lavender, x, 0.06, z, 0.7, 0.12, 0.6, 0, 0, 0, pick);
  b.add("box", "std", PALETTE.lavender, x, 0.7, z, 0.18, 1.2, 0.18, 0, 0, 0, pick);
  b.add("box", "std", "#B9A5D6", x, 1.35, z + 0.05, 0.7, 0.9, 0.16, 0, -0.18, 0, pick);
  b.add("box", "glow", "#D4F4E7", x, 1.36, z + 0.14, 0.56, 0.72, 0.03, 0, -0.18, 0, pick);
}

/** 매점 블록(주방·먹자리)이 내려오는 앞쪽 외벽 안쪽 끝 (= SNACK_HALL 아래 끝) */
const SNACK_B_BOTTOM = SNACK_HALL.y + SNACK_HALL.h;
/**
 * 매점 먹자리 (12-06): 커플존 아래 ~ 앞 외벽, 매점 카운터 오른쪽 끝 ~ 오른쪽 벽(SNACK_HALL).
 * 위 = 바 + 스툴 5 + 펜던트 · 가운데 = 러그 위 원형 테이블 4 · 아래 외벽 = 셀프 코너 · 입간판 · 반납대 · 화분.
 * 충돌 상자는 엔진 FIXED_OBSTACLES 와 맞춘다 (위치를 바꾸면 거기도 같이).
 */
function snackLounge(b, pick) {
  const x0 = SNACK_HALL.x, x1 = SNACK_HALL.x + SNACK_HALL.w, y0 = SNACK_HALL.y, y1 = 448;
  const cx = SX((x0 + x1) / 2);
  const barZ = SZ(y0 + 16), barW = (x1 - x0 - 24) / TILE;
  const floorRect = (ax0, ay0, ax1, ay1, hex, y = 0.012) =>
    b.add("box", "std", hex, SX((ax0 + ax1) / 2), y, SZ((ay0 + ay1) / 2), (ax1 - ax0) / TILE, 0.01, (ay1 - ay0) / TILE, 0, 0, 0, pick);
  // 매점 주방(카운터) 오른쪽부터 아래 외벽까지 한 장: 위 = 바·테이블, 아래 = 셀프 코너. 사이에 끊기는 일반 바닥 없음.
  // 매점 카운터 오른쪽 끝(x 640)에 맞춘 직사각형 한 장 — 카운터·픽업대와 겹치지 않는다
  floorRect(x0, y0, x1, SNACK_B_BOTTOM, "#F6E6DA");
  // 셀프 코너 (아래 외벽에 붙여 한 줄): 라면 진열대 2 → 전자레인지 → 정수기. 손님 쪽(북쪽)을 본다.
  const wz = SZ(SNACK_B_BOTTOM - 10);
  drawFixture(b, "snack_shelf", SX(664), wz, pick);
  drawFixture(b, "snack_shelf", SX(696), wz, pick, { alt: true });
  drawFixture(b, "snack_microwave", SX(730), wz, pick);
  drawFixture(b, "snack_water", SX(766), wz, pick);
  // 테이블 아래 큰 러그 + 가장자리 줄무늬
  floorRect(656, 388, 768, 482, "#F2D3C4", 0.016);
  floorRect(662, 394, 762, 476, "#F8E4D8", 0.02);
  // 입구 쪽 입간판(오늘의 메뉴) · 반납대(쟁반 더미) · 모서리 화분 3개
  drawFixture(b, "snack_sign", SX(x0 + 10), SZ(y0 + 104), pick);
  drawFixture(b, "snack_return", SX(x1 - 10), SZ(SNACK_B_BOTTOM - 44) - 0.4, pick);
  plant(b, SX(x0 + 8), SZ(SNACK_B_BOTTOM - 10), 0.75, false, pick);
  plant(b, SX(x1 - 8), SZ(y0 + 40), 0.7, false, pick);
  plant(b, SX(x1 - 8), SZ(y1 + 14), 0.6, false, pick);
  // 바 위 가랜드 전구
  for (let i = 0; i <= 12; i++) {
    const gx = SX(x0 + 14 + i * ((x1 - x0 - 28) / 12));
    b.add("ball", "glow", ["#FFE6A8", "#F9C6D3", "#CDEFD9"][i % 3], gx, 2.35 - Math.sin((i / 12) * Math.PI) * 0.25, barZ - 0.1, 0.14, 0.14, 0.14, 0, 0, 0, pick);
  }
  // 커플존 아래 벽을 따라 바 테이블 + 스툴 5개
  drawFixture(b, "snack_bar", cx, barZ, pick);
  for (const lx of [x0 + 50, (x0 + x1) / 2, x1 - 50]) pendantLamp(b, SX(lx), barZ + 0.1, 2.6);
  // 가운데 높은 원형 테이블 2개 + 스툴
  for (const [tx, ty] of [[672, 404], [748, 404], [672, 462], [748, 462]]) drawFixture(b, "snack_table", SX(tx), SZ(ty), pick);
  // 화분은 통로를 막지 않게 바깥 모서리에만
}

function pendantLamp(b, x, z, h = 2.9) {
  b.add("cyl", "std", PALETTE.plum, x, h + 0.45, z, 0.025, 0.9, 0.025);
  b.add("cone", "plush", PALETTE.butter, x, h - 0.08, z, 0.58, 0.36, 0.58);
  b.add("ball", "glow", "#FFF3CF", x, h - 0.28, z, 0.22, 0.22, 0.22);
}

function fenceRun(b, x0, z0, x1, z1, pick) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 1.5));
  const ry = Math.atan2(-(z1 - z0), x1 - x0); // 울타리 칸의 +X 가 (x0,z0)→(x1,z1) 방향을 보게
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    drawFixture(b, "build_fence", x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, pick, { i, end: i === n - 1 }, ry, len / n);
  }
}

function crate(b, x, z, s = 1, pick = null) {
  drawFixture(b, "build_crate", x, z, pick, {}, 0, 0.66 * s, 0.66 * s);
}

// 이웃 가게 색·지붕 실루엣·간판 이름 (차양 · 간판 · 문틀). 회색·검정 없이 파스텔 + 한 톤 진한 강조
const SHOP_LOOK = {
  flower: { awning: "#F4A7B9", sign: "#E58FA6", trim: "#D98AA0", roof: "gable", label: "봄날 꽃집" },
  mart: { awning: "#9ED4B1", sign: "#6FBF97", trim: "#7CBFA0", roof: "stepped", label: "모퉁이 마트" },
  snack: { awning: "#F7A889", sign: "#EE8C6B", trim: "#E39A7A", roof: "gable", label: "골목 분식" },
  laundry: { awning: "#9EC3E0", sign: "#7FA6D3", trim: "#8CB0D8", roof: "rooftop", label: "뽀송 세탁소" },
  cafe: { awning: "#C89F7B", sign: "#A97D5C", trim: "#B58A68", roof: "terrace", label: "크림 카페" },
  academy: { awning: "#B8E0D2", sign: "#5FA88B", trim: "#8CC7AE", roof: "stepped", label: "별빛 학원" },
  house: { awning: "#E8C3A8", sign: "#D9B39A", trim: "#D9B39A", roof: "gable", label: null },
};

/**
 * 골목 너머 이웃 가게 한 채 (STREET.lots 한 칸). 1층 = 유리 진열창 + 줄무늬 차양 + 간판(업종 아이콘),
 * 위층 = 창문 줄(주택은 발코니), 카메라에 보이는 옆면에도 창. 4종 지붕 실루엣으로 건물마다 표정을 달리한다.
 */
/** 길 건너 동네 나무 자리 (공원 · 주택 사이 · 뒷길 · 주택가 뒤 숲) */
const FAR_TREES = Object.freeze([
  [8.6, 39.8], [14.6, 39.6], [16.9, 34.4], [25, 39.5], [-15.2, 44.6], [-26.8, 37], [-40.5, 38], [-43.5, 46],
  [-28, 45], [7, 55], [24.6, 53.6], [-36, 57], [-27, 58], [-30, 66], [6.5, 60], [14, 67], [21.5, 60], [-12, 67], [2, 66.5], [30, 50],
  [58.5, 36], [59, 45], [44.5, 50.5], [53, 51.5], [49, 55],
].map((p) => Object.freeze(p)));

function streetShop(b, y0, night, s) {
  const fz = s.face === "+z";
  const W = fz ? s.x1 - s.x0 : s.z1 - s.z0;
  const D = fz ? s.z1 - s.z0 : s.x1 - s.x0;
  const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
  // 로컬 (u = 정면 가로, v = 정면에서 바깥쪽, y = 높이) → 월드. +x 정면은 Y축 90° 회전
  const add = (geo, mat, hex, u, y, v, su, sy, sv) => (fz
    ? b.add(geo, mat, hex, cx + u, y0 + y, s.z1 + v, su, sy, sv)
    : b.add(geo, mat, hex, s.x1 + v, y0 + y, cz - u, su, sy, sv, Math.PI / 2));
  const look = SHOP_LOOK[s.kind] || SHOP_LOOK.house;
  const h = s.h;
  const seed = s.seed ?? Math.round(cx + cz);
  const lit = (i) => night && (i * 7 + seed) % 3 !== 0;
  // 몸체 · 처마 몰딩 · 바닥 띠
  add("box", "std", s.wall, 0, h / 2, -D / 2, W, h, D);
  add("box", "std", PALETTE.cream, 0, h + 0.09, -D / 2, W + 0.34, 0.18, D + 0.34);
  add("box", "std", look.trim, 0, 0.14, 0.03, W, 0.28, 0.06);
  const shopW = W - 2;
  if (s.kind === "house" || s.kind === "apt") {
    // 주택: 1층도 창 + 현관문 + 작은 계단
    add("box", "std", look.trim, W / 2 - 1.6, 0.95, 0.04, 1.1, 1.9, 0.06);
    add("box", "std", PALETTE.cream, W / 2 - 1.6, 0.08, 0.45, 1.6, 0.16, 0.8);
    for (let c = 0; c < 3; c++) {
      add("box", "std", PALETTE.cream, -W / 2 + 1.4 + c * 2.3, 1.3, 0.03, 1.2, 1.1, 0.05);
      add("box", lit(c) ? "glow" : "std", lit(c) ? "#FFE3A8" : "#B9CFE6", -W / 2 + 1.4 + c * 2.3, 1.3, 0.06, 1.0, 0.9, 0.03);
    }
  } else {
    // 진열창 + 문
    add("box", night ? "glow" : "glass", night ? "#FFE9C2" : "#E8F3FF", -0.7, 1.0, 0.05, shopW - 1.6, 1.5, 0.05);
    add("box", "std", PALETTE.cream, -0.7, 1.78, 0.06, shopW - 1.4, 0.08, 0.08);
    add("box", "std", look.trim, shopW / 2 - 0.3, 0.95, 0.05, 1.15, 1.9, 0.06);
    add("box", "glass", "#E8F3FF", shopW / 2 - 0.3, 1.05, 0.09, 0.75, 1.4, 0.02);
    // 줄무늬 차양 + 물결 가장자리
    const aw = shopW + 0.8, n = Math.max(4, Math.round(aw / 0.8));
    for (let i = 0; i < n; i++) {
      const u = -aw / 2 + (i + 0.5) * (aw / n), hex = i % 2 ? PALETTE.white : look.awning;
      add("box", "std", hex, u, 2.15, 0.55, aw / n, 0.1, 1.1);
      add("ball", "plush", hex, u, 2.06, 1.1, aw / n, 0.24, 0.2);
    }
    // 간판 + 업종 아이콘 (간판 왼쪽)
    const signW = Math.min(W - 1.2, 8);
    add("box", "std", look.sign, 0, 2.78, 0.08, signW, 0.7, 0.14);
    add("box", night ? "glow" : "std", night ? "#FFF3DA" : PALETTE.white, 0.5, 2.78, 0.16, signW - 1.8, 0.42, 0.03);
    const iu = -signW / 2 + 0.55;
    if (s.kind === "mart") {
      for (let i = 0; i < 3; i++) add("box", "std", [PALETTE.mint, PALETTE.butter, "#F2A97E"][i], iu - 0.2 + i * 0.2, 2.78, 0.2, 0.16, 0.5, 0.04);
    } else if (s.kind === "snack") {
      add("ball", "plush", PALETTE.white, iu, 2.7, 0.22, 0.56, 0.3, 0.2);
      add("box", "std", PALETTE.woodWarm, iu + 0.12, 2.95, 0.24, 0.05, 0.5, 0.04);
    } else if (s.kind === "flower") {
      for (let i = 0; i < 3; i++) add("ball", "plush", [PALETTE.pink, PALETTE.butter, PALETTE.lavender][i], iu - 0.18 + i * 0.18, 2.86 - (i % 2) * 0.14, 0.22, 0.24, 0.24, 0.08);
    } else if (s.kind === "cafe") {
      add("cyl", "plush", PALETTE.white, iu, 2.76, 0.22, 0.34, 0.38, 0.12);
      add("ring", "std", PALETTE.white, iu + 0.24, 2.78, 0.22, 0.2, 0.2, 0.2);
    } else if (s.kind === "laundry") {
      add("ring", "std", PALETTE.white, iu, 2.78, 0.2, 0.44, 0.44, 0.44);
      add("ball", "plush", "#CFE3F5", iu, 2.78, 0.2, 0.28, 0.28, 0.06);
    } else if (s.kind === "academy") {
      add("box", "std", PALETTE.white, iu - 0.12, 2.78, 0.2, 0.22, 0.44, 0.05);
      add("box", "std", PALETTE.butter, iu + 0.12, 2.78, 0.2, 0.22, 0.44, 0.05);
    }
    // 가게 앞 소품 (골목 안쪽, 벽에 붙여서)
    if (s.kind === "flower") for (let i = 0; i < 4; i++) {
      add("cyl", "plush", "#D9A57A", -shopW / 2 + 0.6 + i * 0.9, 0.22, 0.45, 0.5, 0.44, 0.5);
      add("ball", "plush", [PALETTE.pink, PALETTE.butter, PALETTE.lavender, PALETTE.pink][i], -shopW / 2 + 0.6 + i * 0.9, 0.58, 0.45, 0.6, 0.46, 0.6);
    }
    if (s.kind === "mart") add("box", "glass", "#DFF2EA", -shopW / 2 + 0.6, 0.7, 0.4, 0.9, 1.4, 0.6);
    if (s.kind === "cafe") for (const du of [-1.6, 0.2]) {
      add("cyl", "plush", PALETTE.white, du, 0.55, 0.9, 0.7, 0.06, 0.7);
      add("cyl", "plush", "#C2997A", du, 0.28, 0.9, 0.08, 0.56, 0.08);
    }
  }
  // 위층 창 (주택류는 발코니 난간)
  const balcony = s.kind === "house" || s.kind === "apt" || s.kind === "flower" || s.kind === "laundry";
  const cols = Math.max(2, Math.floor(W / 2.3));
  for (let f = 1; f < (s.floors || 1); f++) {
    const wy = 3.3 + (f - 0.5) * ((h - 3.3) / Math.max(1, (s.floors || 1) - 1));
    for (let c = 0; c < cols; c++) {
      const u = -W / 2 + (c + 0.5) * (W / cols), on = lit(f * 5 + c);
      add("box", "std", PALETTE.cream, u, wy, 0.03, 1.2, 1.0, 0.05);
      add("box", on ? "glow" : "std", on ? "#FFE3A8" : "#B9CFE6", u, wy, 0.06, 1.0, 0.82, 0.03);
      if (balcony) {
        add("box", "std", PALETTE.cream, u, wy - 0.5, 0.3, 1.5, 0.08, 0.6);
        add("box", "std", look.trim, u, wy - 0.28, 0.58, 1.5, 0.36, 0.05);
      }
    }
  }
  // 카메라에 보이는 옆면 창 (+z 정면은 +x 옆면, +x 정면은 +z 옆면)
  const sideU = s.side ? s.side * (W / 2 + 0.02) : fz ? W / 2 + 0.02 : -W / 2 - 0.02;
  for (let f = 0; f < (s.floors || 1); f++) {
    const wy = f === 0 ? 1.3 : 3.3 + (f - 0.5) * ((h - 3.3) / Math.max(1, (s.floors || 1) - 1));
    for (let v = -1.5; v > -D + 1; v -= 2.6) {
      const on = lit(f * 3 + Math.round(-v));
      add("box", on ? "glow" : "std", on ? "#FFE3A8" : "#B9CFE6", sideU, wy, v, 0.05, 0.82, 1.0);
    }
  }
  // 4종 지붕 실루엣 (박공 Gable · 계단식 Stepped · 옥상 테라스 Terrace · 모던 옥탑 Rooftop)
  const roof = look.roof || (s.id === "apt1" || s.id === "apt3" ? "terrace" : "rooftop");
  if (roof === "gable") {
    const pitchD = D * 0.62, ryY = y0 + h + 0.72;
    if (fz) {
      b.add("box", "std", look.trim, cx, ryY, cz + D * 0.24, W + 0.7, 0.22, pitchD, 0, 0.42, 0);
      b.add("box", "std", look.sign, cx, ryY, cz - D * 0.24, W + 0.7, 0.22, pitchD, 0, -0.42, 0);
      b.add("box", "std", PALETTE.cream, cx, y0 + h + 1.32, cz, W + 0.85, 0.24, 0.34);
    } else {
      b.add("box", "std", look.trim, cx + D * 0.24, ryY, cz, pitchD, 0.22, W + 0.7, 0, 0, -0.42);
      b.add("box", "std", look.sign, cx - D * 0.24, ryY, cz, pitchD, 0.22, W + 0.7, 0, 0, 0.42);
      b.add("box", "std", PALETTE.cream, cx, y0 + h + 1.32, cz, 0.34, 0.24, W + 0.85);
    }
    add("box", "std", s.wall, 0, h + 0.65, -D / 2, W * 0.94, 0.96, D * 0.42);
    add("box", "std", look.trim, -W * 0.3, h + 1.35, -D * 0.68, 0.82, 1.05, 0.82);
    add("box", "std", PALETTE.cream, -W * 0.3, h + 1.92, -D * 0.68, 0.98, 0.16, 0.98);
    if (s.kind === "flower") {
      for (let i = 0; i < 3; i++) add("bush", "plush", i % 2 ? PALETTE.pink : PALETTE.leaf, -W / 2 + 1.8 + i * 2.1, h + 0.42, -0.35, 0.78, 0.52, 0.78);
    }
  } else if (roof === "stepped") {
    add("box", "std", s.wall, 0, h + 0.56, -0.22, W * 0.76, 0.82, 0.42);
    add("box", "std", look.sign, 0, h + 1.15, -0.2, W * 0.44, 0.72, 0.48);
    add("box", "std", PALETTE.cream, 0, h + 1.56, -0.2, W * 0.5, 0.16, 0.58);
    add("cyl", "plush", PALETTE.butter, 0, h + 1.14, 0.08, 0.66, 0.12, 0.66, 0, Math.PI / 2);
    add("box", "std", "#E7DED6", -W / 2 + 1.5, h + 0.42, -D / 2, 1.2, 0.66, 0.8);
  } else if (roof === "terrace") {
    add("box", "std", "#D9B89C", 0, h + 0.22, -D / 2, W * 0.88, 0.12, D * 0.82);
    add("box", "glass", "#E8F3FF", 0, h + 0.58, -0.18, W - 0.6, 0.72, 0.06);
    add("box", "std", look.trim, 0, h + 0.96, -0.18, W - 0.5, 0.09, 0.12);
    add("cyl", "std", PALETTE.woodWarm, -W * 0.14, h + 1.02, -D * 0.48, 0.1, 1.55, 0.1);
    add("cone", "plush", look.awning, -W * 0.14, h + 1.86, -D * 0.48, 2.5, 0.72, 2.5);
    add("cyl", "plush", PALETTE.white, -W * 0.14, h + 0.58, -D * 0.48, 1.15, 0.1, 1.15);
    for (let i = 0; i < 3; i++) add("bush", "plush", i % 2 ? PALETTE.leaf : PALETTE.leafDeep, W * 0.18 + i * 1.15, h + 0.56, -1.1, 0.95, 0.68, 0.95);
  } else {
    add("box", "std", PALETTE.cream, W * 0.12, h + 0.72, -D * 0.54, W * 0.48, 1.16, D * 0.46);
    add("box", "std", look.trim, W * 0.12, h + 1.36, -D * 0.54, W * 0.52, 0.16, D * 0.5);
    add("box", night ? "glow" : "glass", night ? "#FFE9C2" : "#DCEEFB", W * 0.12, h + 0.72, -D * 0.3, W * 0.28, 0.62, 0.06);
    add("cyl", "std", PALETTE.white, -W * 0.3, h + 0.66, -D + 1.6, 0.95, 0.95, 0.95);
    add("cone", "std", look.trim, -W * 0.3, h + 1.24, -D + 1.6, 1.04, 0.24, 1.04);
  }
}

/** 이웃 건물 기본 모델 (15차 제미나이 의뢰 대상): 로컬 원점 = 대지 가운데, 정면 = +Z. 옛 streetShop 을 그대로 부른다 */
function townLegacyModel(kind) {
  return (b, cx, cz, w, d, M, P, K, season, o = {}) => streetShop(b, 0, !!o.night, {
    id: o.id || kind, kind: TOWN_LEGACY_KIND[kind] || kind, face: "+z", side: o.side || 1, seed: o.seed,
    x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, h: o.h || 4.6, floors: o.floors || 2, wall: o.wall || "#F3E3EC",
  });
}
// 새 건물 종류가 제미나이 모델을 받기 전까지 빌려 쓰는 옛 업종 틀
const TOWN_LEGACY_KIND = { bathhouse: "apt", villa: "apt", rooftop: "apt", officetel: "apt", brick: "house", hanok: "house", post: "apt", bakery: "apt", church: "house", pharmacy: "apt", bookstore: "house" };
/** 이웃 건물 한 채: 대지(STREET.lots) 가운데에 놓고 +x 정면이면 90° 돌린다 */
function drawTownLot(b, s, y0, night) {
  const fz = s.face === "+z";
  const W = fz ? s.x1 - s.x0 : s.z1 - s.z0, D = fz ? s.z1 - s.z0 : s.x1 - s.x0;
  compose(_root, (s.x0 + s.x1) / 2, y0, (s.z0 + s.z1) / 2, 1, 1, 1, fz ? 0 : Math.PI / 2);
  b.parent = _root;
  fixtureFn(`town_${s.kind}`)(b, 0, 0, W, D, "std", "plush", FURNITURE_KIT, 0, { id: s.id, h: s.h, floors: s.floors, wall: s.wall, night, side: fz ? 1 : -1, seed: Math.round((s.x0 + s.x1) / 2 + (s.z0 + s.z1) / 2) });
  b.parent = null;
}

function trafficCone(b, x, z) {
  drawFixture(b, "build_cone", x, z);
}

/** 배치 가구 (FURNITURE_CATALOG) 로우폴리 모형 */
function positionedFurniture(b, def, tx, ty, rot, mat = "std", pick = null, seasonIdx = 0) {
  const { w, h } = furnitureFootprint(def, rot);
  const cx = SX((tx + w / 2) * TILE), cz = SZ((ty + h / 2) * TILE);
  compose(_root, cx, 0, cz, 1, 1, 1, furnitureRotation(rot) * Math.PI / 2);
  b.parent = _root;
  b.furniturePick = pick;
  b.furnitureGhost = mat === "ghost";
  b.furn = true;
  furnitureModel(b, def.id, 0, 0, def.w, def.h, mat, seasonIdx);
  b.furn = false;
  b.parent = null;
  b.furniturePick = null;
  b.furnitureGhost = false;
}

/** 가게 기념일 한정 기념 액자 (tycoon-occasions.mjs ANNIV_FURNITURE): 원목 이젤 + 액자 + 리본. 종류별로 속지·리본 색만 다르다 */
const ANNIV_FRAME_TONES = { open: ["#F4B5C8", "#F296A6"], guests: ["#BFE6D2", "#8CC29E"], regular: ["#FBE7A8", "#E8C46A"], national: ["#D9CBEF", "#A993D1"], menu: ["#F7D2B0", "#E2A574"], title: ["#E9E4DA", "#23211f"] };
// 축 14-5 도감 완성 기념 액자 (tycoon-collection-data.mjs DEX_FURNITURE: dex_regular·dex_menu·dex_title)도 같은 이젤 액자를 쓴다
// 11차 새 모델: 같은 종류 액자는 대표 id 하나의 모델을 같이 쓴다 (dex_regular → 단골 액자)
const ANNIV_FRAME_MODEL = { open: "anniv_open100", guests: "anniv_guests1000", regular: "anniv_regular365", national: "anniv_national365", menu: "dex_menu", title: "dex_title" };
function annivFrame(b, itemId, cx, cz, M, P) {
  const kind = Object.keys(ANNIV_FRAME_TONES).find((k) => itemId.startsWith(`anniv_${k}`) || itemId === `dex_${k}`) || "open";
  const shared = FURNITURE_MODELS[ANNIV_FRAME_MODEL[kind]];
  if (shared) { shared(b, cx, cz, 1, 1, M, P, FURNITURE_KIT, 0); return; }
  const [paper, ribbon] = ANNIV_FRAME_TONES[kind];
  if (M === "std") softShadow(b, cx, cz, 0.9, 0.8);
  // 이젤 다리 (앞 두 개는 살짝 벌어지고 뒤 하나가 받친다)
  b.add("cyl", P, PALETTE.woodDeep, cx - 0.24, 0.5, cz + 0.06, 0.07, 1.0, 0.07, 0, 0, -0.1);
  b.add("cyl", P, PALETTE.woodDeep, cx + 0.24, 0.5, cz + 0.06, 0.07, 1.0, 0.07, 0, 0, 0.1);
  b.add("cyl", P, PALETTE.woodDeep, cx, 0.5, cz - 0.2, 0.07, 1.02, 0.07, 0, 0.3, 0);
  b.add("box", P, PALETTE.woodWarm, cx, 0.5, cz + 0.12, 0.66, 0.06, 0.12);
  // 액자: 원목 테두리 + 크림 여백 + 색 속지 + 각인 줄
  b.add("box", P, PALETTE.woodWarm, cx, 0.94, cz + 0.1, 0.72, 0.82, 0.08, 0, -0.12, 0);
  b.add("box", P, PALETTE.cream, cx, 0.94, cz + 0.145, 0.6, 0.7, 0.03, 0, -0.12, 0);
  b.add("box", P, paper, cx, 1.0, cz + 0.165, 0.46, 0.4, 0.02, 0, -0.12, 0);
  b.add("box", P, PALETTE.woodDeep, cx, 0.7, cz + 0.2, 0.36, 0.05, 0.02, 0, -0.12, 0);
  // 리본 매듭
  b.add("ball", P, ribbon, cx - 0.1, 1.38, cz + 0.08, 0.2, 0.14, 0.1);
  b.add("ball", P, ribbon, cx + 0.1, 1.38, cz + 0.08, 0.2, 0.14, 0.1);
  b.add("ball", P, paper, cx, 1.38, cz + 0.1, 0.1, 0.1, 0.1);
}

/** 기념일 당일 가게 앞 축하 소품: 입구 기둥 풍선 다발 · 축하 화환 · 기념 케이크 탁자 (정적 배치, 하루 한 번만 다시 그린다) */
const PARTY_BALLOONS = ["#F4B5C8", "#FBE7A8", "#BFE6D2", "#D9CBEF", "#C8EAF7"];
function anniversaryProps(b, night) {
  // 풍선 다발 (입구 기둥 양옆)
  for (const side of SIDE_PAIR) {
    const bx = side * 2.35, bz = 18.35;
    b.add("cyl", "std", PALETTE.plum, bx, 0.12, bz, 0.34, 0.24, 0.34); // 누름돌
    for (let i = 0; i < 5; i++) {
      const ox = (i - 2) * 0.2 * side, top = 2.5 + (i % 3) * 0.32 + (i === 2 ? 0.34 : 0);
      b.add("cyl", "std", PALETTE.cream, bx + ox / 2, top / 2 + 0.1, bz, 0.025, top, 0.025, 0, 0, -ox / top);
      b.add("ball", "plush", PARTY_BALLOONS[(i + (side > 0 ? 2 : 0)) % PARTY_BALLOONS.length], bx + ox, top + 0.3, bz + (i % 2) * 0.12, 0.46, 0.56, 0.46);
    }
  }
  // 축하 화환 (입구 왼쪽): 삼각 받침 + 꽃 고리 + 리본
  const wx = -4.7, wz = 18.75;
  softShadow(b, wx, wz, 1.3, 0.9);
  b.add("cyl", "std", PALETTE.woodDeep, wx - 0.32, 0.8, wz, 0.07, 1.62, 0.07, 0, 0, -0.16);
  b.add("cyl", "std", PALETTE.woodDeep, wx + 0.32, 0.8, wz, 0.07, 1.62, 0.07, 0, 0, 0.16);
  b.add("cyl", "std", PALETTE.woodDeep, wx, 0.8, wz - 0.28, 0.07, 1.64, 0.07, 0, 0.3, 0);
  b.add("ring", "plush", "#8CC29E", wx, 1.82, wz + 0.04, 1.1, 1.1, 1.1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.add("ball", "plush", PARTY_BALLOONS[i % 4], wx + Math.cos(a) * 0.55, 1.82 + Math.sin(a) * 0.55, wz + 0.12, 0.3, 0.3, 0.22);
  }
  b.add("box", "plush", PALETTE.cream, wx - 0.16, 0.98, wz + 0.1, 0.2, 0.9, 0.03, 0, 0, -0.12);
  b.add("box", "plush", PALETTE.cream, wx + 0.16, 0.98, wz + 0.1, 0.2, 0.9, 0.03, 0, 0, 0.12);
  // 기념 케이크 탁자 (화환 옆): 둥근 탁자 + 2단 케이크 + 초
  const kx = -6.5, kz = 18.8;
  softShadow(b, kx, kz, 1.25, 1.25);
  b.add("cyl", "plush", PALETTE.woodWarm, kx, 0.36, kz, 0.2, 0.72, 0.2);
  b.add("disc", "plush", PALETTE.cream, kx, 0.76, kz, 1.05, 0.08, 1.05);
  b.add("cyl", "plush", "#FAF0E2", kx, 0.98, kz, 0.72, 0.36, 0.72);
  b.add("cyl", "plush", "#F4B5C8", kx, 1.28, kz, 0.48, 0.26, 0.48);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.add("ball", "plush", "#F296A6", kx + Math.cos(a) * 0.3, 1.19, kz + Math.sin(a) * 0.3, 0.12, 0.1, 0.12);
  }
  b.add("cyl", "plush", PALETTE.butter, kx, 1.52, kz, 0.05, 0.22, 0.05);
  b.add("ball", night ? "glow" : "plush", "#FFD98A", kx, 1.68, kz, 0.1, 0.14, 0.1);
}

/** 오늘 열린 계절 시즌 테마 id ("" = 없음). 날짜·계절·가게 등급이 바뀔 때만 다시 계산한다 */
let seasonThemeKey = "", seasonThemeId = "";
function activeSeasonTheme(state) {
  const key = `${state.day}|${state.seasonIndex}|${state.meta?.shopRank?.id || ""}`;
  if (key !== seasonThemeKey) {
    seasonThemeKey = key;
    seasonThemeId = calendarEventsForDay(state).active.find((id) => CALENDAR_EVENTS[id]?.theme) || "";
  }
  return seasonThemeId;
}

const NATIONAL_TITLE = { samil: "삼일절", gwangbok: "광복절" };
/** 입구 현수막 테마: 새해 첫 주(실제 달력)에는 계절 시즌 대신 새해 현수막을 건다 */
function entranceTheme(state) {
  return state.newYear?.week ? "newyear_week" : state.kdays?.active === "dongji" ? "dongji" : state.kdays?.active === "seol" ? "seol" : state.kdays?.active === "daeboreum" ? "daeboreum" : state.kdays?.active === "samil" || state.kdays?.active === "gwangbok" ? "national" : state.kdays?.active === "finals" ? "finals" : activeSeasonTheme(state);
}

/** 패치 러시 날 「임시 쿨링팬 빌리기」를 골랐으면 그날 하루 스타터 홀 PC 줄 옆에 대형 쿨링팬 (제미나이 가구 20차 event_cool_fan) */
const COOL_FAN_SPOTS = [[578, 246], [578, 274]];
function coolFanDay(state) {
  const ev = state.event;
  return Boolean(ev && ev.day === state.day && ev.id === "patch_rush" && ev.choice === "cool" && ev.status !== "scheduled");
}

/** 단골 연재 스토리 선물 3종 (tycoon-stories.mjs STORY_FURNITURE) */
function storyGift(b, itemId, cx, cz, M, P) {
  if (M === "std") softShadow(b, cx, cz, 0.9, 0.9);
  if (itemId === "story_coco_plant") {
    // 응원 화분: 토분 + 둥근 잎 + 작은 응원 팻말
    b.add("cyl", P, "#E8A58C", cx, 0.26, cz, 0.56, 0.52, 0.56);
    b.add("cyl", P, "#D98F76", cx, 0.54, cz, 0.62, 0.08, 0.62);
    b.add("ball", P, "#8CC29E", cx - 0.1, 0.92, cz, 0.6, 0.56, 0.6);
    b.add("ball", P, "#A9D8B8", cx + 0.16, 1.16, cz - 0.04, 0.42, 0.4, 0.42);
    b.add("cyl", P, PALETTE.woodDeep, cx + 0.26, 0.86, cz + 0.2, 0.04, 0.6, 0.04);
    b.add("box", P, PALETTE.cream, cx + 0.26, 1.18, cz + 0.22, 0.34, 0.22, 0.03);
    b.add("box", P, "#F296A6", cx + 0.26, 1.18, cz + 0.24, 0.2, 0.05, 0.02);
  } else if (itemId === "story_jihoon_cab") {
    // 데모 오락기: 작은 탁상 오락기 + 받침
    b.add("box", P, PALETTE.woodWarm, cx, 0.3, cz, 0.7, 0.6, 0.6);
    b.add("box", P, "#8FC9E6", cx, 0.92, cz, 0.6, 0.66, 0.5);
    b.add("box", M === "std" ? "glow" : M, "#C8EAF7", cx, 1.0, cz + 0.26, 0.42, 0.32, 0.02, 0, -0.14, 0);
    b.add("box", P, "#6FAFD0", cx, 0.7, cz + 0.3, 0.52, 0.06, 0.2);
    b.add("ball", P, "#F296A6", cx - 0.12, 0.78, cz + 0.32, 0.1, 0.1, 0.1);
    b.add("ball", P, PALETTE.butter, cx + 0.12, 0.76, cz + 0.32, 0.08, 0.06, 0.08);
    b.add("box", P, PALETTE.butter, cx, 1.3, cz, 0.62, 0.1, 0.52);
  } else {
    // 사인 보드: 스탠드 + 크림 보드 + 사인 줄 + 고양이 귀
    b.add("cyl", P, PALETTE.plum, cx, 0.04, cz, 0.5, 0.08, 0.5);
    b.add("cyl", P, PALETTE.plum, cx, 0.5, cz, 0.07, 0.92, 0.07);
    b.add("box", P, "#A993D1", cx, 1.14, cz, 0.84, 0.66, 0.08);
    b.add("box", P, PALETTE.cream, cx, 1.14, cz + 0.045, 0.72, 0.54, 0.02);
    b.add("box", P, "#F296A6", cx - 0.04, 1.2, cz + 0.06, 0.46, 0.05, 0.02, 0, 0, 0.16);
    b.add("box", P, "#F296A6", cx + 0.06, 1.06, cz + 0.06, 0.34, 0.04, 0.02, 0, 0, -0.1);
    b.add("earCat", P, "#A993D1", cx - 0.26, 1.56, cz, 0.22, 0.24, 0.1, 0, 0, 0.2);
    b.add("earCat", P, "#A993D1", cx + 0.26, 1.56, cz, 0.22, 0.24, 0.1, 0, 0, -0.2);
  }
}

/**
 * 계절 시즌(축 10-4) 입구 장식: 입구 위 현수막(색만 교체) + 시즌 소품 1세트 (정적 배치).
 * exam_week 책 더미·연필꽂이 / monsoon_week 우산꽂이·물웅덩이 / heat_week 선풍기·아이스박스 / yearend_week 조명 줄·선물 상자
 */
const SEASON_THEME_TONES = { newyear_week: "#ED8E96", dongji: "#C98A8A", seol: "#E8A0B4", daeboreum: "#E8BC5D", national: "#F4F1EA", finals: "#E58E9E", exam_week: "#B8C7F5", monsoon_week: "#8FC9E6", heat_week: "#F7B7A3", yearend_week: "#F296A6" };
function seasonThemeProps(b, themeId, night) {
  const tone = SEASON_THEME_TONES[themeId];
  if (!tone) return;
  // 현수막: 입구 아치 위 천 + 양끝 매듭
  b.add("box", "plush", tone, 0, 3.72, 17.8, 3.6, 0.62, 0.06);
  b.add("box", "plush", PALETTE.cream, 0, 3.72, 17.8, 3.3, 0.4, 0.1);
  b.add("ball", "plush", tone, -1.86, 3.72, 17.8, 0.2, 0.2, 0.2);
  b.add("ball", "plush", tone, 1.86, 3.72, 17.8, 0.2, 0.2, 0.2);
  const x = -8.6, z = 18.75; // 입구 왼쪽 (기념일 화환·케이크 자리 바깥)
  softShadow(b, x, z, 1.5, 1.0);
  if (themeId === "exam_week") {
    for (let i = 0; i < 4; i++) b.add("box", "plush", ["#F4B5C8", "#BFE6D2", "#FBE7A8", "#D9CBEF"][i], x - 0.3 + (i % 2) * 0.06, 0.1 + i * 0.18, z, 0.7, 0.16, 0.5, i * 0.2);
    b.add("cyl", "plush", PALETTE.cream, x + 0.5, 0.24, z + 0.1, 0.3, 0.48, 0.3);
    for (let i = 0; i < 3; i++) b.add("cyl", "plush", ["#F296A6", "#8FC9E6", "#E8C46A"][i], x + 0.42 + i * 0.08, 0.6, z + 0.1, 0.05, 0.5, 0.05, 0, 0, (i - 1) * 0.14);
  } else if (themeId === "monsoon_week") {
    b.add("cyl", "plush", "#6B5A80", x, 0.34, z, 0.6, 0.68, 0.6);
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 0.16;
      b.add("cyl", "plush", ["#F4B5C8", "#FBE7A8", "#8FC9E6"][i], x + ox, 0.86, z, 0.1, 0.9, 0.1, 0, 0, ox * 0.5);
      b.add("ball", "plush", PALETTE.plum, x + ox * 1.3, 1.34, z, 0.1, 0.1, 0.1);
    }
    b.add("disc", "std", "#C8EAF7", x + 0.9, 0.03, z + 0.2, 0.8, 0.02, 0.5);
    b.add("disc", "std", "#C8EAF7", x - 0.8, 0.03, z + 0.3, 0.5, 0.02, 0.36);
  } else if (themeId === "heat_week") {
    b.add("cyl", "plush", PALETTE.cream, x - 0.3, 0.06, z, 0.5, 0.1, 0.5);
    b.add("cyl", "plush", PALETTE.cream, x - 0.3, 0.6, z, 0.08, 1.0, 0.08);
    b.add("ring", "plush", "#8FC9E6", x - 0.3, 1.24, z + 0.02, 0.7, 0.7, 0.7);
    b.add("ball", "plush", "#C8EAF7", x - 0.3, 1.24, z + 0.04, 0.24, 0.24, 0.1);
    b.add("box", "plush", "#8FC9E6", x + 0.55, 0.26, z + 0.05, 0.7, 0.5, 0.5);
    b.add("box", "plush", PALETTE.cream, x + 0.55, 0.55, z + 0.05, 0.74, 0.1, 0.54);
  } else if (themeId === "national") {
    // 국경일: 입구 왼쪽 게양대에 큰 태극기 (규격대로 그린 텍스처 한 장 — createTaegeukTexture)
    const fx = -4.4, fz = 19.3;
    softShadow(b, fx, fz, 1.2, 1.0);
    b.add("cyl", "plush", PALETTE.cream, fx, 0.1, fz, 0.7, 0.2, 0.7);
    b.add("cyl", "plush", "#D9D4CC", fx, 2.75, fz, 0.09, 5.3, 0.09);
    b.add("ball", "plush", "#E8BC5D", fx, 5.48, fz, 0.22, 0.22, 0.22);
    // 천 왼쪽 끝을 깃대에 붙이고 고리 2개로 건다. 거리 깃발은 밤에 혼자 형광처럼 뜨지 않게 flagStreet (제미나이 검수 12-08)
    b.add("plane", "flagStreet", "#FFFFFF", fx + 1.38, 4.4, fz, 2.7, 1, 1.8, 0, Math.PI / 2);
    for (const ry of [5.22, 3.58]) b.add("ring", "plush", "#E8BC5D", fx + 0.02, ry, fz, 0.2, 0.2, 0.35, 0, Math.PI / 2);
  } else if (themeId === "finals") {
    // 협곡 결승: 입구 왼쪽 큰 관람 스크린 (받침 + 테두리 + 협곡 화면) + 응원봉 통
    softShadow(b, x + 0.3, z + 0.05, 2.6, 1.1);
    b.add("box", "plush", "#6B5A80", x, 0.18, z, 1.6, 0.36, 0.7);
    b.add("cyl", "plush", "#D9D4CC", x, 0.9, z, 0.12, 1.2, 0.12);
    b.add("box", "plush", "#4A4058", x, 1.95, z, 2.4, 1.45, 0.14);
    b.add("box", "glow", GAME_SCREEN.aos.screen, x, 1.95, z + 0.08, 2.18, 1.24, 0.02);
    b.add("box", "glow", GAME_SCREEN.aos.ui, x, 1.5, z + 0.09, 2.0, 0.16, 0.02);
    b.add("cyl", "plush", PALETTE.cream, x + 1.2, 0.24, z + 0.2, 0.36, 0.48, 0.36);
    for (let i = 0; i < 3; i++) b.add("cyl", "glow", ["#F296A6", "#8FC9E6", "#FBE7A8"][i], x + 1.1 + i * 0.1, 0.74, z + 0.2, 0.07, 0.6, 0.07, 0, 0, (i - 1) * 0.2);
  } else if (themeId === "daeboreum") {
    // 정월대보름: 입구 옆 보름달 등 + 부럼 바구니 (호두·땅콩)
    softShadow(b, x - 0.3, z, 0.6, 0.6);
    softShadow(b, x + 0.6, z + 0.05, 0.95, 0.95);
    b.add("cyl", "plush", "#D9B78F", x - 0.3, 0.8, z, 0.08, 1.6, 0.08);
    b.add("ball", "glow", "#FFF3C4", x - 0.3, 1.9, z, 0.7, 0.7, 0.5);
    b.add("cyl", "plush", "#C9A27A", x + 0.6, 0.18, z + 0.05, 0.6, 0.3, 0.6);
    // 바구니 테두리 + 안쪽 짙은 속 (도마 위 구슬처럼 보이지 않게, 제미나이 검수 12-08)
    b.add("ring", "plush", "#B88F66", x + 0.6, 0.33, z + 0.05, 0.62, 0.62, 0.45, 0, Math.PI / 2);
    b.add("disc", "plush", "#8F6A48", x + 0.6, 0.335, z + 0.05, 0.52, 0.02, 0.52);
    for (let i = 0; i < 5; i++) b.add("ball", "plush", i % 2 ? "#B98A5E" : "#E3C9A0", x + 0.6 + Math.sin(i * 1.3) * 0.16, 0.38, z + 0.05 + Math.cos(i * 1.3) * 0.16, 0.16, 0.14, 0.16);
  } else if (themeId === "seol") {
    // 설: 현수막 양끝 복주머니 + 입구 옆 방패연과 얼레
    for (const s of SIDE_PAIR) {
      b.add("ball", "plush", "#ED8E96", s * 1.86, 3.3, 17.86, 0.3, 0.3, 0.24);
      b.add("cyl", "plush", "#E8BC5D", s * 1.86, 3.48, 17.86, 0.14, 0.08, 0.12);
    }
    // 방패연: 띠·방구멍·살을 연 판과 같은 기울기(rx −0.22)로 판 앞면에 붙인다 (제미나이 검수 12-08)
    softShadow(b, x + 0.3, z + 0.05, 1.5, 0.8);
    const kr = -0.22, kc = Math.cos(kr), ks = Math.sin(kr);
    const ky = (dy, dz) => 0.72 + dy * kc - dz * ks, kz = (dy, dz) => z + dy * ks + dz * kc;
    b.add("box", "plush", "#FFF9EE", x, 0.72, z, 0.9, 1.1, 0.06, 0, kr);
    b.add("box", "plush", "#ED8E96", x, ky(0.4, 0.01), kz(0.4, 0.01), 0.9, 0.22, 0.06, 0, kr);
    b.add("box", "plush", "#8FC9E6", x, ky(-0.42, 0.01), kz(-0.42, 0.01), 0.9, 0.2, 0.06, 0, kr);
    b.add("disc", "plush", "#E8BC5D", x, ky(0.02, 0.035), kz(0.02, 0.035), 0.26, 0.03, 0.26, 0, Math.PI / 2 + kr);
    // 대나무 살: 세로·가로·대각선 2개
    b.add("cyl", "plush", "#D9B78F", x, ky(0, 0.045), kz(0, 0.045), 0.025, 1.08, 0.025, 0, kr);
    b.add("cyl", "plush", "#D9B78F", x, ky(0.02, 0.045), kz(0.02, 0.045), 0.025, 0.88, 0.025, 0, kr, Math.PI / 2);
    for (const sd of SIDE_PAIR) b.add("cyl", "plush", "#D9B78F", x, ky(0, 0.05), kz(0, 0.05), 0.02, 1.4, 0.02, 0, kr, sd * Math.atan2(0.9, 1.1));
    b.add("cyl", "plush", "#D9B78F", x + 0.75, 0.2, z + 0.1, 0.22, 0.34, 0.22, 0, 0, Math.PI / 2);
  } else if (themeId === "dongji") {
    // 동지: 입구 옆 팥죽 가마솥 (솥 + 팥죽 + 새알심 + 국자)
    softShadow(b, x, z, 1.3, 1.3);
    b.add("cyl", "plush", "#6B5A80", x, 0.3, z, 0.9, 0.6, 0.9);
    // 솥 양옆 손잡이 + 국자 머리 (제미나이 검수 12-08)
    for (const sd of SIDE_PAIR) b.add("ring", "plush", "#5A4A6E", x + sd * 0.47, 0.5, z, 0.2, 0.2, 0.35);
    b.add("ball", "plush", "#D9B78F", x + 0.19, 0.63, z - 0.1, 0.18, 0.08, 0.18);
    b.add("disc", "plush", "#9B5C5C", x, 0.61, z, 0.8, 0.04, 0.8);
    for (let i = 0; i < 4; i++) b.add("ball", "plush", "#FFF9EE", x + Math.sin(i * 1.7) * 0.2, 0.64, z + Math.cos(i * 1.7) * 0.2, 0.14, 0.1, 0.14);
    b.add("cyl", "plush", "#D9B78F", x + 0.34, 0.86, z - 0.1, 0.06, 0.6, 0.06, 0, 0, -0.5);
  } else if (themeId === "newyear_week") {
    // 새해: 현수막 양끝 복주머니 + 입구 옆 양털 뭉치 인형과 금빛 종
    for (const s of SIDE_PAIR) {
      b.add("ball", "plush", "#ED8E96", s * 1.86, 3.3, 17.86, 0.3, 0.3, 0.24);
      b.add("cyl", "plush", "#E8BC5D", s * 1.86, 3.48, 17.86, 0.14, 0.08, 0.12);
    }
    b.add("ball", "plush", "#FFF9EE", x - 0.3, 0.36, z, 0.72, 0.62, 0.66);
    for (let i = 0; i < 5; i++) b.add("ball", "plush", "#FFF9EE", x - 0.3 + Math.sin(i * 1.26) * 0.3, 0.52 + Math.cos(i * 1.26) * 0.18, z + 0.1, 0.34, 0.3, 0.34);
    b.add("ball", "plush", "#EAD3C0", x - 0.3, 0.5, z + 0.34, 0.3, 0.28, 0.2);
    b.add("dome", night ? "glow" : "plush", "#E8BC5D", x + 0.5, 0.2, z + 0.1, 0.5, 0.5, 0.5);
    b.add("ball", "plush", "#C9A24A", x + 0.5, 0.48, z + 0.1, 0.12, 0.12, 0.12);
    b.add("disc", "plush", "#C9A24A", x + 0.5, 0.2, z + 0.1, 0.56, 0.05, 0.56);
  } else {
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      b.add("ball", night ? "glow" : "plush", PARTY_BALLOONS[i % 5], -1.7 + t * 3.4, 3.26 - Math.sin(t * Math.PI) * 0.22, 17.9, 0.16, 0.16, 0.16);
    }
    b.add("box", "plush", "#F296A6", x - 0.3, 0.3, z, 0.6, 0.6, 0.6);
    b.add("box", "plush", PALETTE.cream, x - 0.3, 0.3, z, 0.62, 0.62, 0.12);
    b.add("box", "plush", "#8CC29E", x + 0.4, 0.2, z + 0.1, 0.42, 0.4, 0.42);
    b.add("box", "plush", PALETTE.butter, x + 0.4, 0.2, z + 0.1, 0.44, 0.42, 0.1);
    b.add("ball", "plush", PALETTE.butter, x - 0.3, 0.66, z, 0.18, 0.12, 0.18);
  }
}

/**
 * PC 자리 한 세트(책상·파티션·모니터·본체·키보드·게이밍 의자) — 로컬 좌표: 원점 = 책상 중심, 앞(+Z) = 의자 쪽,
 * w = 책상 가로(의자에서 본 폭), d = 책상 깊이. 의자 중심은 z = d/2 + CHAIR_GAP.
 * 게임이 따로 그리는 자리(바꾸면 안 됨): 모니터 화면 (0, 1.16, -0.2d ± 0.045) 0.86×0.5 · 본체 LED (0.32w, 0.48, 0.24) ·
 * 앉은 손님 (의자 중심, 앉은 키 ≈ 0.45). o = { tier 1~3, tint 등급색, accent 구역색, rug 의자 러그색, solo 1인 부스, round 길드 원형 테이블, night }
 * FURNITURE_MODELS.pc_seat 가 있으면 그걸 쓴다 (웹 제미나이 업그레이드 대상).
 */
function pcSeatModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const G = M === "std" ? "glow" : M;
  const span = w, depth = d;
  const tint = o.tint || PALETTE.lavender, accent = o.accent || PALETTE.lavender;
  if (!o.round) {
    if (M === "std") softShadow(b, cx, cz, span + 0.5, depth + 0.45);
    b.add("box", M, PALETTE.woodWarm, cx, 0.74, cz, span * 0.96, 0.08, depth * 0.9);
    for (const side of SIDE_PAIR) b.add("box", M, accent, cx + span * 0.44 * side, 0.36, cz, 0.08, 0.7, depth * 0.8);
    // 파스텔 파티션 (모니터 뒤)
    b.add("box", M, accent, cx, 0.95, cz - (depth / 2 + 0.05), span * 0.95, 1.0, 0.08);
    b.add("box", M, PALETTE.cream, cx, 1.47, cz - (depth / 2 + 0.05), span, 0.06, 0.12);
  }
  // 모니터 베젤 + 받침
  const mz = cz - depth * 0.2;
  b.add("cyl6", M, PALETTE.plum, cx, 0.86, mz, 0.12, 0.18, 0.12);
  b.add("box", M, PALETTE.plum, cx, 1.16, mz, 1.0, 0.62, 0.07);
  // 짙은 장패드 위 크림 키보드 + 마우스
  const kz = cz + depth * 0.25;
  const padW = Math.min(1.3, span * 0.82);
  b.add("box", M, "#4A4560", cx + 0.12, 0.787, kz, padW, 0.014, 0.4);
  b.add("box", M, PALETTE.cream, cx - 0.08, 0.805, kz, 0.68, 0.035, 0.22);
  b.add("ball", P, PALETTE.white, cx + (padW / 2 - 0.12), 0.81, kz, 0.11, 0.06, 0.15);
  // 본체 (등급색)
  b.add("box", M, tint, cx + span * 0.32, 0.3, cz - 0.05, 0.3, 0.6, 0.55);
  // 의자 밑 둥근 러그 + 그림자
  const chz = cz + depth / 2 + CHAIR_GAP;
  b.add("disc", P, o.rug || PALETTE.cream, cx, 0.034, chz, 1.6, 0.012, 1.6);
  if (M === "std") softShadow(b, cx, chz, 1.05, 1.05, 0.045);
  // 헤드셋 (PC Lv.2 부터 책상 옆판에 걸림)
  if ((o.tier || 1) >= 2 && !o.round) {
    const hx = cx + span * 0.44 + 0.07;
    b.add("ring", M, PALETTE.plum, hx, 0.5, cz, 0.34, 0.34, 0.34, Math.PI / 2);
    b.add("ball", P, tint, hx, 0.36, cz, 0.1, 0.16, 0.16);
  }
  if (o.solo) {
    // 1인 집중 부스: 책상 양옆에서 의자 뒤까지 이어지는 칸막이 벽 + 스탠드 조명
    const len = depth + CHAIR_GAP + 0.75;
    const mid = len / 2 - depth / 2;
    for (const side of SIDE_PAIR) {
      b.add("box", M, accent, cx + (span / 2 + 0.06) * side, 0.68, cz + mid, 0.1, 1.36, len);
      b.add("box", M, PALETTE.cream, cx + (span / 2 + 0.06) * side, 1.38, cz + mid, 0.16, 0.06, len + 0.04);
    }
    const lx = cx - span * 0.34, lz = cz - depth * 0.15;
    b.add("cyl", M, PALETTE.cream, lx, 0.82, lz, 0.2, 0.04, 0.2);
    b.add("cyl", M, PALETTE.cream, lx, 1.05, lz, 0.04, 0.46, 0.04);
    b.add("cone", o.night ? G : P, o.night ? "#FFE7B0" : PALETTE.butter, lx, 1.32, lz, 0.32, 0.2, 0.32);
  }
  // 게이밍 의자 (포근한 봉제 쿠션)
  b.add("cyl", M, PALETTE.plum, cx, 0.04, chz, 0.6, 0.06, 0.6);
  b.add("cyl", M, PALETTE.plum, cx, 0.22, chz, 0.08, 0.36, 0.08);
  b.add("ball", P, tint, cx, 0.44, chz, 0.72, 0.22, 0.68);
  b.add("box", P, tint, cx, 0.86, chz + 0.3, 0.62, 0.76, 0.14, 0, 0.1);
  b.add("ball", P, PALETTE.white, cx, 1.12, chz + 0.301, 0.46, 0.2, 0.18, 0, 0.1);
}

/** 매장 PC 자리 한 세트를 좌석 배치(L)에 맞춰 돌려 그린다 */
function drawPcSeat(b, L, o) {
  compose(_root, L.desk.x, 0, L.desk.z, 1, 1, 1, L.faceSeat);
  b.parent = _root;
  b.furniturePick = L.pick;
  b.furn = true;
  fixtureFn("pc_seat")(b, 0, 0, L.span, L.depth, "std", "plush", FURNITURE_KIT, 0, o);
  b.furn = false;
  b.parent = null;
  b.furniturePick = null;
}

/** 매장 고정 소품을 같은 이름 가구의 새 모델로 그린다 (모델이 없으면 false → 옛 도우미로 그림) */
function modelAt(b, itemId, x, z, ry = 0, pick = null, size = null) {
  const fn = FURNITURE_MODELS[itemId];
  const def = fn && (size || getFurnitureDef(itemId));
  if (!def) return false;
  compose(_root, x, 0, z, 1, 1, 1, ry);
  b.parent = _root;
  b.furniturePick = pick;
  b.furn = true;
  fn(b, 0, 0, def.w, def.h, "std", "plush", FURNITURE_KIT, 0);
  b.furn = false;
  b.parent = null;
  b.furniturePick = null;
  return true;
}

// ── 매점 주방 고정 설비 (5차 업그레이드 대상). 원점 = 설비 바닥 중심, +Z = 카메라 쪽(주방 안/남쪽), -Z = 홀(북쪽).
//    게임은 돌리지 않고 제자리에 옮겨서만 부른다 (drawFixture). FURNITURE_MODELS 에 같은 id 가 있으면 그걸 쓴다.
/** 픽업 카운터 (홀을 보는 긴 카운터, 가로 10). 위에 쟁반·호출벨·라면·음료·메뉴 스탠드 */
function snackPickupModel(b, cx, cz, w, d, M, P) {
  if (M === "std") softShadow(b, cx, cz, w + 0.4, 1.4);
  b.add("box", M, PALETTE.lavender, cx, 0.5, cz, w, 1.0, 0.9);
  b.add("box", M, PALETTE.cream, cx, 1.04, cz, w + 0.2, 0.08, 1.05);
  b.add("box", M, "#B7A2D6", cx, 0.5, cz - 0.46, w - 0.1, 0.7, 0.02);
  for (let i = 0; i < 4; i++) b.add("box", M, [PALETTE.pink, PALETTE.butter, PALETTE.mint, "#A8CCE6"][i], cx - w / 2 + 1.2 + i * (w - 2.4) / 3, 0.5, cz - 0.475, 0.5, 0.5, 0.02);
  b.add("box", P, "#E9DCCB", cx - 2, 1.1, cz, 1.5, 0.04, 0.66);
  b.add("box", P, "#D9C7B2", cx - 2, 1.115, cz, 1.36, 0.012, 0.52);
  b.add("cyl", M, PALETTE.plum, cx - 0.5, 1.1, cz + 0.12, 0.26, 0.04, 0.26);
  b.add("ball", M, PALETTE.butter, cx - 0.5, 1.14, cz + 0.12, 0.22, 0.14, 0.22);
  b.add("cyl", M, "#F7A889", cx - 2.5, 1.2, cz, 0.4, 0.24, 0.4);
  b.add("cyl", M, "#FFF3CF", cx - 2.5, 1.33, cz, 0.32, 0.03, 0.32);
  b.add("cyl", P, "#A8CCE6", cx - 1.5, 1.2, cz + 0.1, 0.16, 0.26, 0.16);
  b.add("box", M, PALETTE.cream, cx + 1, 1.3, cz, 0.8, 0.44, 0.08, 0, -0.25, 0);
  b.add("box", M, PALETTE.butter, cx + 1, 1.32, cz - 0.05, 0.64, 0.3, 0.02, 0, -0.25, 0);
  b.add("ball", M, "#F6C9A8", cx + 2.75, 1.2, cz, 0.42, 0.24, 0.42);
}
/** POS 계산대 + 뒤 세로 요금판. 화면은 줄 선 손님 쪽(서쪽 -X)을 본다 */
function snackPosModel(b, cx, cz, w, d, M, P) {
  const G = M === "std" ? "glow" : M;
  if (M === "std") softShadow(b, cx, cz, 1.3, 1.3);
  b.add("box", M, PALETTE.lavender, cx, 0.5, cz, 1.0, 1.0, 1.0);
  b.add("box", M, PALETTE.cream, cx, 1.04, cz, 1.12, 0.08, 1.12);
  b.add("box", M, PALETTE.plum, cx + 0.1, 1.28, cz, 0.36, 0.36, 0.5);
  b.add("box", G, PALETTE.mint, cx - 0.09, 1.32, cz, 0.02, 0.24, 0.4);
  b.add("box", M, "#F28B9B", cx - 0.3, 1.12, cz + 0.28, 0.24, 0.06, 0.2);
  const bx = cx + 0.36, bz = cz - 0.44;
  b.add("cyl", M, PALETTE.cream, bx, 1.62, bz, 0.08, 1.16, 0.08);
  b.add("box", M, PALETTE.plum, bx, 2.42, bz, 1.0, 0.78, 0.07);
  b.add("box", G, "#FFF3DA", bx, 2.42, bz + 0.04, 0.86, 0.64, 0.01);
  for (let i = 0; i < 3; i++) {
    const ry = 2.62 - i * 0.2;
    b.add("box", M, [PALETTE.mint, PALETTE.butter, PALETTE.pink][i], bx - 0.22, ry, bz + 0.05, 0.3, 0.09, 0.01);
    b.add("box", M, "#CFC6D8", bx + 0.2, ry, bz + 0.05, 0.34, 0.05, 0.01);
  }
}
/** 조리 라인 (가로 7.5): 긴 작업대 + 스토브 3구(가운데 = 사장님 조리 자리, x = cx-2.25) + 도마 + 컵라면 탑 */
function snackCooklineModel(b, cx, cz, w, d, M, P) {
  if (M === "std") softShadow(b, cx, cz, w + 0.4, 1.5);
  b.add("box", M, PALETTE.cream, cx, 0.47, cz, w, 0.94, 1.1);
  b.add("box", M, "#DDE3EA", cx, 0.97, cz, w + 0.08, 0.06, 1.16);
  b.add("box", M, "#EFE3D3", cx, 0.45, cz - 0.56, w - 0.3, 0.6, 0.02);
  for (let i = 0; i < 3; i++) {
    const sx = cx - 2.25 + (i - 1) * 0.62;
    b.add("cyl", M, PALETTE.plum, sx, 1.02, cz, 0.46, 0.04, 0.46);
    b.add("cyl", M, "#F7A889", sx, 1.14, cz, 0.38, 0.2, 0.38);
  }
  b.add("box", M, "#E8C9A0", cx + 0.75, 1.02, cz, 1.0, 0.05, 0.62);
  b.add("ball", M, PALETTE.leaf, cx + 0.5, 1.08, cz, 0.2, 0.1, 0.2);
  for (let i = 0; i < 6; i++) {
    b.add("cyl", P, ["#F28B9B", "#F7D478", "#F6C9A8"][i % 3], cx + 2.125 + (i % 3) * 0.34, 1.12 + Math.floor(i / 3) * 0.26, cz + (i >= 3 ? 0.05 : 0.2), 0.28, 0.24, 0.28);
  }
}
/** 뒤 작업대 (외벽에 붙은 가로 7.75): 싱크·수전 · 재료 통 3 · 라면 박스 더미 · 접시 더미 */
function snackBackbenchModel(b, cx, cz, w, d, M, P) {
  if (M === "std") softShadow(b, cx, cz, w + 0.3, 1.1);
  b.add("box", M, PALETTE.cream, cx, 0.45, cz, w, 0.9, 0.85);
  b.add("box", M, "#DDE3EA", cx, 0.93, cz, w + 0.06, 0.06, 0.9);
  b.add("box", M, "#C9D6E2", cx - 2.625, 0.97, cz, 1.2, 0.04, 0.6);
  b.add("cyl", M, "#B8C4D0", cx - 2.625, 1.2, cz + 0.24, 0.07, 0.46, 0.07);
  for (let i = 0; i < 3; i++) b.add("cyl", P, [PALETTE.mint, PALETTE.pink, PALETTE.butter][i], cx - 0.875 + i * 0.625, 1.1, cz, 0.42, 0.3, 0.42);
  for (let i = 0; i < 3; i++) b.add("box", M, ["#F6C9A8", "#F28B9B", "#F7D478"][i], cx + 1.875, 1.1 + i * 0.3, cz, 0.9, 0.28, 0.6, 0, 0.1 * i, 0);
  for (let i = 0; i < 4; i++) b.add("cyl", M, PALETTE.white, cx + 3.25, 1.0 + i * 0.06, cz, 0.5, 0.05, 0.5);
}
/** 유리 냉장고 (앞 = +Z, 음료가 유리문 너머로 보이게) */
function snackFridgeModel(b, cx, cz, w, d, M, P) {
  const G = M === "std" ? "glow" : M, GL = M === "std" ? "glass" : M;
  if (M === "std") softShadow(b, cx, cz, 1.3, 1.0);
  boxAt(b, PALETTE.mint, cx, cz, 1.1, 1.9, 0.8, 0, 0, null, M);
  const bottles = ["#F4A7B9", PALETTE.butter, "#A8CCE6", PALETTE.lavender];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) b.add("cyl", P, bottles[(i + row) % 4], cx - 0.33 + i * 0.22, 0.42 + row * 0.48, cz + 0.287, 0.12, 0.3, 0.12);
  }
  b.add("box", GL, "#E8F7FF", cx, 0.98, cz + 0.41, 0.96, 1.6, 0.04);
  b.add("box", G, "#FFF6DC", cx, 1.83, cz + 0.328, 0.9, 0.05, 0.05);
}

// ── 매점 먹자리 고정 설비 (6차 업그레이드 대상). 같은 규칙: 원점 = 바닥 중심, +Z = 카메라 쪽(남쪽 외벽), -Z = 북쪽(커플존) ──
/** 라면 진열대 (가로 1.8, 3단). o.alt = 두 번째 진열대 색 */
function snackShelfModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const colors = o.alt ? ["#F6C9A8", "#F4A7B9", PALETTE.butter] : ["#F4A7B9", PALETTE.butter, PALETTE.mint, "#F6C9A8", PALETTE.lavender];
  boxAt(b, PALETTE.woodWarm, cx, cz, w, 1.5, 0.55, 0, 0, null, M);
  const n = Math.max(2, Math.round(w / 0.28));
  for (let row = 0; row < 3; row++) {
    const y = 0.32 + row * 0.42;
    b.add("box", M, PALETTE.cream, cx, y - 0.06, cz + 0.2, w - 0.12, 0.05, 0.3);
    for (let i = 0; i < n; i++) b.add("box", P, colors[(i + row) % colors.length], cx - w / 2 + 0.18 + i * ((w - 0.36) / Math.max(1, n - 1)), y + 0.08, cz + 0.22, 0.2, 0.24, 0.18);
  }
}
/** 전자레인지: 하부장 위 흰 본체 + 왼쪽 어두운 유리문(안 불빛) + 오른쪽 버튼판 */
function snackMicrowaveModel(b, cx, cz, w, d, M, P) {
  const G = M === "std" ? "glow" : M;
  b.add("box", M, PALETTE.woodWarm, cx, 0.45, cz, 1.6, 0.9, 0.8);
  b.add("box", M, PALETTE.cream, cx, 0.92, cz, 1.66, 0.05, 0.86);
  b.add("box", M, PALETTE.white, cx, 1.25, cz, 1.2, 0.62, 0.7);
  b.add("box", M, "#4A3F55", cx - 0.14, 1.25, cz + 0.36, 0.74, 0.44, 0.02);
  b.add("box", G, "#FFD98A", cx - 0.14, 1.2, cz + 0.37, 0.5, 0.22, 0.02);
  b.add("box", M, "#DDE3EA", cx + 0.42, 1.25, cz + 0.36, 0.26, 0.48, 0.02);
  b.add("box", G, "#9EE6B8", cx + 0.42, 1.42, cz + 0.375, 0.18, 0.07, 0.01);
  for (let i = 0; i < 3; i++) b.add("disc", M, PALETTE.plum, cx + 0.42, 1.28 - i * 0.1, cz + 0.375, 0.06, 0.01, 0.06, Math.PI / 2);
}
/** 정수기: 흰 몸통 + 위에 뒤집힌 파란 물통 + 앞 빨강·파랑 꼭지 + 컵 받침 */
function snackWaterModel(b, cx, cz, w, d, M, P) {
  const GL = M === "std" ? "glass" : M;
  b.add("box", M, PALETTE.white, cx, 0.6, cz, 0.66, 1.2, 0.62);
  b.add("cyl", GL, "#7EC8F0", cx, 1.55, cz, 0.5, 0.62, 0.5);
  b.add("ball", GL, "#7EC8F0", cx, 1.86, cz, 0.5, 0.24, 0.5);
  b.add("box", M, "#C9D6E2", cx, 0.82, cz + 0.3, 0.5, 0.36, 0.04);
  b.add("cyl", M, "#F28B9B", cx - 0.12, 0.92, cz + 0.34, 0.08, 0.12, 0.08);
  b.add("cyl", M, "#6FA8DC", cx + 0.12, 0.92, cz + 0.34, 0.08, 0.12, 0.08);
  b.add("box", M, "#B8C4D0", cx, 0.66, cz + 0.34, 0.5, 0.04, 0.16);
  b.add("cyl", GL, "#E6F4FB", cx - 0.12, 0.74, cz + 0.34, 0.1, 0.14, 0.1);
}
/** 오늘의 메뉴 입간판 (매점 입구 쪽, 판은 서쪽 -X 를 보고 비스듬히 기댐) */
function snackSignModel(b, cx, cz, w, d, M, P) {
  b.add("box", M, PALETTE.woodWarm, cx, 0.55, cz, 0.08, 1.1, 0.7, 0, 0, 0.18);
  b.add("box", M, PALETTE.plum, cx + 0.06, 0.7, cz, 0.04, 0.7, 0.58, 0, 0, 0.18);
  for (let i = 0; i < 3; i++) b.add("box", M, [PALETTE.pink, PALETTE.butter, PALETTE.mint][i], cx + 0.09, 0.9 - i * 0.16, cz, 0.01, 0.07, 0.36, 0, 0, 0.18);
}
/** 쟁반 반납대: 3단 선반에 쟁반 + 위 「반납」 표지판 + 북쪽(-Z) 옆 잔반 통. 판은 서쪽(-X, 손님 쪽)을 본다 */
function snackReturnModel(b, cx, cz, w, d, M, P) {
  const G = M === "std" ? "glow" : M;
  const rz = cz + 0.4;
  if (M === "std") softShadow(b, cx, rz, 1.0, 1.4);
  for (const dz of [-0.6, 0.6]) b.add("box", M, PALETTE.woodWarm, cx, 0.75, rz + dz, 0.8, 1.5, 0.08);
  for (let i = 0; i < 3; i++) {
    b.add("box", M, PALETTE.cream, cx, 0.2 + i * 0.5, rz, 0.8, 0.05, 1.2);
    for (let k = 0; k < 2; k++) b.add("box", P, [PALETTE.mint, PALETTE.pink, PALETTE.butter][i], cx + 0.05, 0.27 + i * 0.5 + k * 0.06, rz, 0.62, 0.04, 1.0);
  }
  b.add("box", M, PALETTE.plum, cx, 1.72, rz, 0.06, 0.34, 0.9);
  b.add("box", G, "#FFE6A8", cx - 0.04, 1.72, rz, 0.01, 0.12, 0.6);
  b.add("cyl", M, "#9ED4B1", cx - 0.1, 0.36, rz - 1.0, 0.5, 0.72, 0.5);
  b.add("cyl", M, "#6FBF97", cx - 0.1, 0.74, rz - 1.0, 0.54, 0.06, 0.54);
}
/** 먹자리 스툴 하나 (바·원형 테이블 공용, 모델 함수 안에서만 쓴다) */
function loungeStool(b, x, z, seat, M, P) {
  if (M === "std") softShadow(b, x, z, 0.5, 0.5, 0.02);
  b.add("cyl", M, "#B58A68", x, 0.3, z, 0.07, 0.6, 0.07);
  b.add("disc", M, "#C9A27E", x, 0.18, z, 0.34, 0.03, 0.34);
  b.add("cyl", P, seat, x, 0.66, z, 0.42, 0.13, 0.42);
}
/** 벽 바 테이블 (가로 7.5): 북쪽 벽에 붙은 긴 바 + 앞(+Z)에 스툴 5 + 위에 라면 그릇·컵 */
function snackBarModel(b, cx, cz, w, d, M, P) {
  const G = M === "std" ? "glow" : M, GL = M === "std" ? "glass" : M;
  if (M === "std") softShadow(b, cx, cz, w + 0.3, 1.0);
  b.add("box", M, PALETTE.peach, cx, 0.5, cz, w, 1.0, 0.55);
  b.add("box", M, PALETTE.woodWarm, cx, 1.04, cz + 0.05, w + 0.2, 0.09, 0.8);
  for (let i = 0; i < 5; i++) {
    const sx = cx - w / 2 + 0.875 + i * ((w - 1.75) / 4);
    loungeStool(b, sx, cz + 0.85, [PALETTE.pink, PALETTE.mint, PALETTE.butter, PALETTE.lavender, PALETTE.pink][i], M, P);
    if (i % 2 === 0) { b.add("cyl", P, PALETTE.cream, sx, 1.16, cz + 0.1, 0.32, 0.16, 0.32); b.add("disc", G, "#F4B860", sx, 1.25, cz + 0.1, 0.24, 0.02, 0.24); }
    else b.add("cyl", GL, "#BFE6F5", sx, 1.2, cz + 0.1, 0.16, 0.26, 0.16);
  }
}
/** 높은 원형 테이블 + 양옆 스툴 2 */
function snackTableModel(b, cx, cz, w, d, M, P) {
  if (M === "std") softShadow(b, cx, cz, 1.1, 1.1, 0.02);
  b.add("cyl", M, "#B58A68", cx, 0.45, cz, 0.12, 0.9, 0.12);
  b.add("disc", M, "#C9A27E", cx, 0.05, cz, 0.6, 0.05, 0.6);
  b.add("disc", P, PALETTE.cream, cx, 0.93, cz, 1.05, 0.08, 1.05);
  b.add("cyl", P, PALETTE.mint, cx + 0.12, 1.05, cz, 0.18, 0.18, 0.18);
  loungeStool(b, cx - 0.75, cz, PALETTE.butter, M, P);
  loungeStool(b, cx + 0.75, cz, PALETTE.lavender, M, P);
}

// ── 공사 중 소품·3층 라운지 (7차 업그레이드 대상). 원점 = 바닥 중심, 앞 = +Z. drawFixture 가 방향(ry)·크기(w·d)를 정해 부른다 ──
/** 나무 상자 (잠긴 구역·2층 공사 터). w = d = 0.66 × 크기 배율 */
function buildCrateModel(b, cx, cz, w, d, M, P) {
  const s = w / 0.66;
  b.add("box", M, PALETTE.woodDeep, cx, 0.3 * s, cz, 0.62 * s, 0.6 * s, 0.62 * s, 0.2);
  b.add("box", M, PALETTE.woodWarm, cx, 0.61 * s, cz, 0.56 * s, 0.04 * s, 0.56 * s, 0.2);
  b.add("box", M, "#B58A68", cx, 0.3 * s, cz, 0.66 * s, 0.1 * s, 0.66 * s, 0.2);
}
/** 라바콘 */
function buildConeModel(b, cx, cz, w, d, M, P) {
  b.add("box", M, "#F2A97E", cx, 0.03, cz, 0.42, 0.06, 0.42);
  b.add("cone", P, "#F2A97E", cx, 0.36, cz, 0.32, 0.62, 0.32);
  b.add("cyl", P, PALETTE.white, cx, 0.38, cz, 0.22, 0.09, 0.22);
}
/** 공사 울타리 한 칸 (가로 w ≈ 1.5, X 방향으로 뻗음). 왼쪽 기둥 + 가로대 2줄. o.i = 몇 번째 칸(색 번갈아), o.end = 마지막 칸이면 오른쪽 기둥도 */
function buildFenceModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const even = (o.i || 0) % 2 === 0;
  for (const sx of o.end ? [-1, 1] : [-1]) b.add("box", M, PALETTE.white, cx + sx * w / 2, 0.45, cz, 0.14, 0.9, 0.14);
  b.add("box", M, even ? PALETTE.butter : PALETTE.cream, cx, 0.62, cz, w, 0.2, 0.06);
  b.add("box", M, even ? PALETTE.cream : PALETTE.butter, cx, 0.32, cz, w, 0.16, 0.06);
}
/** 3층 대기 라운지 소파 (가로 2.6, 등받이 = 뒤 -Z). o.hex = 천 색 */
function loungeSofaModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const hex = o.hex || PALETTE.lavender;
  if (M === "std") softShadow(b, cx, cz, w + 0.45, 1.35);
  boxAt(b, hex, cx, cz, w, 0.3, 0.88, 0.09, 0, null, P);
  boxAt(b, hex, cx, cz - 0.35, w, 0.58, 0.24, 0.32, 0, null, P);
  for (const sx of SIDE_PAIR) b.add("pill", P, hex, cx + sx * (w / 2 - 0.11), 0.54, cz, 0.36, 0.78, 0.46, 0, Math.PI / 2, 0);
  const seatW = w / 2 - 0.18;
  for (const sx of [-1, 1]) {
    boxAt(b, PALETTE.cream, cx + sx * w / 4, cz + 0.04, seatW, 0.12, 0.72, 0.38, 0, null, P);
    b.add("ball", P, PALETTE.white, cx + sx * w / 4, 0.62, cz - 0.14, seatW * 0.9, 0.34, 0.32, 0, 0.2, 0);
  }
  b.add("ball", P, PALETTE.butter, cx - w / 2 + 0.28, 0.54, cz + 0.05, 0.26, 0.28, 0.34, 0, 0, 0.22);
  b.add("ball", P, PALETTE.pink, cx + w / 2 - 0.28, 0.54, cz + 0.05, 0.26, 0.28, 0.34, 0, 0, -0.22);
  for (const [lx, lz] of [[-w / 2 + 0.16, -0.32], [w / 2 - 0.16, -0.32], [-w / 2 + 0.16, 0.32], [w / 2 - 0.16, 0.32]]) b.add("cyl", M, "#B58A68", cx + lx, 0.05, cz + lz, 0.1, 0.1, 0.1);
}
/** 3층 대기 라운지 커피 테이블 + 타원 러그 (러그 2.4×1.7) */
function loungeTableModel(b, cx, cz, w, d, M, P) {
  b.add("disc", P, PALETTE.lavender, cx, 0.015, cz, 2.4, 0.03, 1.7);
  b.add("disc", P, PALETTE.cream, cx, 0.022, cz, 2.0, 0.03, 1.35);
  if (M === "std") softShadow(b, cx, cz, 1.25, 1.25, 0.038);
  b.add("cyl", M, "#D6B08C", cx, 0.2, cz, 0.16, 0.4, 0.16);
  b.add("disc", P, PALETTE.woodWarm, cx, 0.42, cz, 0.98, 0.09, 0.98);
  b.add("cyl", P, PALETTE.mint, cx + 0.15, 0.53, cz, 0.15, 0.15, 0.15);
}

// ── 2층 놀이 시설 (12차 업그레이드 대상). 원점 = 기계 바닥 중심, +Z = 카메라 쪽, -Z = 시설 뒷벽.
//    게임은 돌리지 않고 제자리에 옮겨서만 부른다 (floor2Static). o = { hex: 시설 색, i: 몇 번째 기계(0~5), lv: 시설 단계(1~3) }
/** 가챠 머신 (캡슐이 보이는 유리 돔 + 손잡이) */
function f2GachaModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const GL = M === "std" ? "glass" : M;
  b.add("box", M, o.hex || "#f4c2d7", cx, 0.45, cz, 1.3, 0.9, 1.1);
  b.add("ball", GL, "#FFFFFF", cx, 1.32, cz, 1.1, 1.0, 1.0);
  const caps = ["#F4C2D7", "#FFE082", "#BFE3C8", "#9EC3E0", "#E2D6F5", "#F7A889"];
  for (let i = 0; i < 6; i++) b.add("ball", M, caps[i], cx - 0.25 + (i % 3) * 0.25, 1.1 + Math.floor(i / 3) * 0.24, cz + (i % 2 ? 0.15 : -0.12), 0.22, 0.22, 0.22);
  b.add("cyl", M, PALETTE.butter, cx, 0.55, cz + 0.56, 0.22, 0.06, 0.22, 0, Math.PI / 2);
}
/** 인형뽑기 기계 (유리 상자 + 집게 + 인형) */
function f2ClawModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const GL = M === "std" ? "glass" : M;
  b.add("box", M, o.hex || "#bfe3c8", cx, 0.4, cz, 1.3, 0.8, 1.2);
  b.add("box", GL, "#FFFFFF", cx, 1.3, cz, 1.24, 1.0, 1.14);
  b.add("box", M, PALETTE.lavender, cx, 1.86, cz, 1.34, 0.14, 1.24);
  b.add("cyl", M, PALETTE.plum, cx, 1.6, cz, 0.04, 0.4, 0.04);
  b.add("ball", M, "#D9A57A", cx - 0.25, 0.95, cz, 0.36, 0.3, 0.3);
  b.add("ball", M, PALETTE.pink, cx + 0.25, 0.95, cz + 0.1, 0.34, 0.3, 0.3);
}
/** 레트로 오락실 기계 (예전엔 1층 오락기 도우미 arcadeCab 을 시설 색으로 그렸다) */
function f2ArcadeModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const G = M === "std" ? "glow" : M;
  if (M === "std") softShadow(b, cx, cz, 1.2, 1.1);
  boxAt(b, o.hex || "#ffe082", cx, cz, 0.8, 1.5, 0.7, 0, 0, null, M);
  b.add("box", M, PALETTE.lavender, cx, 1.0, cz + 0.216, 0.82, 0.12, 0.5, 0, -0.5, 0);
  b.add("box", G, "#C8EAF7", cx, 1.18, cz + 0.36, 0.6, 0.42, 0.04, 0, -0.12, 0);
  b.add("box", M, "#A993D1", cx, 1.6, cz, 0.84, 0.22, 0.74);
  b.add("box", G, "#FFEAB8", cx, 1.6, cz + 0.36, 0.6, 0.12, 0.04);
  b.add("ball", P, "#F296A6", cx, 0.98, cz + 0.45, 0.12, 0.12, 0.12);
}
/** 코인노래방 부스 (방 한 칸 + 앞 화면 + 위 조명) */
function f2KaraokeModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const G = M === "std" ? "glow" : M;
  b.add("box", M, "#C9B5E8", cx, 0.9, cz, 1.5, 1.8, 1.2);
  b.add("box", G, "#E2D6F5", cx, 1.15, cz + 0.61, 1.0, 0.6, 0.02);
  b.add("ball", G, "#FFE6A8", cx, 2.05, cz, 0.3, 0.3, 0.3);
}
/** 시설 뒷벽 띠 (연 시설의 뒷벽을 따라 낮은 시설 색 띠, 가로 w = 시설 폭) */
function f2BackdropModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  b.add("box", M, o.hex || PALETTE.lavender, cx, 0.25, cz, w, 0.5, d);
}
/** 안 연 시설 가운데의 공사 안내판 (누르면 설치). o.afford = 골드가 충분하면 노란 판 */
function f2SignModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  b.add("box", M, PALETTE.woodDeep, cx - 0.9, 0.6, cz, 0.12, 1.2, 0.12);
  b.add("box", M, PALETTE.woodDeep, cx + 0.9, 0.6, cz, 0.12, 1.2, 0.12);
  b.add("box", M, o.afford ? PALETTE.butter : PALETTE.cream, cx, 1.1, cz + 0.04, 2.4, 0.9, 0.12);
}

// ── 매장 벽 장식 (13차 업그레이드 대상). 원점 = 장식이 차지하는 바닥 사각형 중심, 벽면 = cz - d/2, 앞 = +Z(방 안쪽).
//    뒷벽은 그대로, 왼쪽 벽은 ry = π/2 로 돌려 그린다 (shellWalls). 1·2·3층이 같은 벽을 쓴다. o.phase = "day" | "dusk" | "night"
/** 액자·포스터. w = 그림 폭, o.h = 그림 높이, o.bg = 그림 바탕색, o.accent = 가운데 동그라미 색, o.glow = 빛나는 판, o.big = 왼쪽 벽 대형 포스터 */
function wallFrameModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const G = M === "std" ? "glow" : M;
  const fh = o.h || 1.6, bg = o.bg || PALETTE.pink, ac = o.accent || PALETTE.mint;
  if (o.big) {
    b.add("box", M, PALETTE.woodDeep, cx, 2.02, cz - 0.09, w + 0.23, fh + 0.22, 0.08);
    b.add("box", G, bg, cx, 2.02, cz - 0.04, w, fh, 0.04);
    b.add("ball", P, ac, cx, 2.16, cz - 0.01, 0.72, 0.72, 0.08);
    b.add("box", M, PALETTE.white, cx, 1.44, cz - 0.01, 1.7, 0.16, 0.04);
    return;
  }
  b.add("box", M, PALETTE.woodDeep, cx, 1.95, cz - 0.09, w + 0.18, fh + 0.18, 0.06);
  b.add("box", o.glow ? G : M, bg, cx, 1.95, cz - 0.05, w, fh, 0.03);
  b.add("ball", M, ac, cx, 2.08, cz - 0.025, Math.min(0.68, w * 0.4), Math.min(0.68, fh * 0.34), 0.06);
  b.add("box", M, PALETTE.white, cx, 1.95 - fh * 0.34, cz - 0.025, w * 0.62, 0.12, 0.02);
}
/** e스포츠 트로피 선반 (선반 + 컵 3개 + 위 우승 현수막) */
function wallTrophyModel(b, cx, cz, w, d, M, P) {
  const G = M === "std" ? "glow" : M;
  b.add("box", M, PALETTE.woodWarm, cx, 1.56, cz - 0.01, 2.0, 0.08, 0.44);
  b.add("box", M, PALETTE.lavender, cx, 2.34, cz - 0.17, 1.5, 0.62, 0.05);
  b.add("box", G, PALETTE.butter, cx, 2.34, cz - 0.14, 1.15, 0.36, 0.03);
  for (let i = 0; i < 3; i++) {
    const tx = cx - 0.6 + i * 0.6, cupCol = i === 1 ? "#F4CE6A" : i === 0 ? "#E3E8F0" : "#E6B48F";
    b.add("box", M, PALETTE.woodDeep, tx, 1.64, cz - 0.01, 0.24, 0.08, 0.24);
    b.add("cyl", P, cupCol, tx, 1.82, cz - 0.01, 0.22, 0.26, 0.22);
    b.add("ball", G, PALETTE.cream, tx, 1.96, cz - 0.01, 0.16, 0.12, 0.16);
  }
}
/** 벽시계 */
function wallClockModel(b, cx, cz, w, d, M) {
  b.add("cyl", M, PALETTE.white, cx, 2.1, cz - 0.07, 0.8, 0.08, 0.8, 0, Math.PI / 2);
  b.add("ring", M, PALETTE.lavender, cx, 2.1, cz - 0.03, 0.84, 0.84, 0.84);
  b.add("box", M, PALETTE.plum, cx, 2.2, cz - 0.01, 0.05, 0.26, 0.02);
  b.add("box", M, PALETTE.plum, cx + 0.08, 2.1, cz - 0.01, 0.2, 0.04, 0.02);
}
/** 창문 (바깥 하늘 + 유리 + 창살 + 창턱, 창 아래 바닥 화분). 하늘색은 o.phase 로 바뀐다 */
function wallWindowModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const G = M === "std" ? "glow" : M, GL = M === "std" ? "glass" : M;
  const sky = o.phase === "night" ? "#7C76B0" : o.phase === "dusk" ? "#F6C7A8" : PALETTE.sky;
  b.add("box", M, PALETTE.lavender, cx, 1.85, cz - 0.23, 3.4, 1.9, 0.12);
  b.add("box", G, sky, cx, 1.85, cz - 0.17, 3.0, 1.55, 0.04);
  b.add("box", GL, "#FFFFFF", cx, 1.85, cz - 0.11, 3.0, 1.55, 0.03);
  b.add("box", M, PALETTE.white, cx, 1.85, cz - 0.1, 0.08, 1.55, 0.05);
  b.add("box", M, PALETTE.white, cx, 1.85, cz - 0.1, 3.0, 0.08, 0.05);
  b.add("box", M, PALETTE.woodWarm, cx, 0.86, cz - 0.03, 3.5, 0.08, 0.36);
  if (M === "std") plant(b, cx - 1.1, cz + 0.05, 0.45);
}
/** 가랜드 전구 한 줄 (가로 w, 전구 17개, 물결). 낮이 아니면 빛난다 */
function wallGarlandModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const bulbs = ["#F2A2B8", "#FFE082", "#9ED4B1", "#CBB6EB"];
  const mat = M !== "std" ? M : o.phase === "day" ? "std" : "glow";
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    b.add("ball", mat, bulbs[i % 4], cx - w / 2 + w * t, 2.95 - Math.sin(t * Math.PI * 4) * 0.12, cz - 0.03, 0.16, 0.2, 0.16);
  }
}
/** 뒷벽 가게 간판 판 (가게 이름 글자는 HTML 배지가 앞에 뜬다) */
function wallSignboardModel(b, cx, cz, w, d, M) {
  b.add("box", M, PALETTE.woodDeep, cx, 2.55, cz - 0.11, 9.0, 1.08, 0.16);
  b.add("box", M, "#E2D6F5", cx, 2.55, cz - 0.02, 8.6, 0.88, 0.06);
}

// ── 입구·왼쪽 벽·설비 (14차 업그레이드 대상). 같은 규칙: 원점 = 바닥 사각형 중심, 앞 = +Z
/** 왼쪽 벽 진열 선반 (선반 + 피규어 상자 5개). 게임이 ry = π/2 로 돌려 벽에 붙인다 */
function wallShelfModel(b, cx, cz, w, d, M) {
  b.add("box", M, PALETTE.woodWarm, cx, 1.9, cz + 0.1, 2.4, 0.06, 0.4);
  for (let i = 0; i < 5; i++) b.add("box", M, [PALETTE.pink, PALETTE.mint, PALETTE.butter, PALETTE.lavender, "#9CC4E2"][i], cx + 0.9 - i * 0.42, 2.12, cz + 0.1, 0.22, 0.36 - (i % 2) * 0.08, 0.26);
}
/** 왼쪽 벽 유리 콜렉터블 진열장 (바닥에 서는 장 + 유리 + 피규어 4쌍) */
function wallCaseModel(b, cx, cz, w, d, M, P) {
  const GL = M === "std" ? "glass" : M;
  b.add("box", M, PALETTE.woodDeep, cx, 0.5, cz + 0.11, 2.8, 0.68, 0.62);
  b.add("box", GL, "#E6F4FA", cx, 1.45, cz + 0.11, 2.65, 1.2, 0.56);
  b.add("box", M, PALETTE.cream, cx, 2.1, cz + 0.11, 2.86, 0.1, 0.64);
  b.add("box", M, PALETTE.woodWarm, cx, 1.42, cz + 0.11, 2.5, 0.05, 0.5);
  for (let i = 0; i < 4; i++) {
    b.add("ball", P, [PALETTE.pink, PALETTE.mint, PALETTE.butter, PALETTE.lavender][i], cx + 0.82 - i * 0.55, 1.62, cz + 0.11, 0.26, 0.3, 0.26);
    b.add("box", P, [PALETTE.butter, PALETTE.lavender, PALETTE.pink, PALETTE.mint][i], cx + 0.82 - i * 0.55, 1.04, cz + 0.11, 0.34, 0.32, 0.28);
  }
}
/** 아치형 입구 (기둥 2 + 아치 + 문 앞 매트 + 키 큰 화분 2). 문 폭 = 기둥 사이 3.6, 앞벽 = cz - 0.65 */
function shopEntranceModel(b, cx, cz, w, d, M, P) {
  const gap = 1.8, wz = cz - 0.65;
  if (M === "std") { softShadow(b, cx - gap, wz, 0.95); softShadow(b, cx + gap, wz, 0.95); }
  b.add("cyl", P, PALETTE.lavender, cx - gap, 1.1, wz, 0.42, 2.2, 0.42);
  b.add("cyl", P, PALETTE.lavender, cx + gap, 1.1, wz, 0.42, 2.2, 0.42);
  b.add("ball", P, PALETTE.cream, cx - gap, 2.2, wz, 0.48, 0.24, 0.48);
  b.add("ball", P, PALETTE.cream, cx + gap, 2.2, wz, 0.48, 0.24, 0.48);
  b.add("arch", P, PALETTE.lavender, cx, 2.2, wz, gap * 2, gap * 1.45, 2.2);
  b.add("box", M, PALETTE.pink, cx, 0.02, cz + 0.2, 3.2, 0.04, 1.4);
  if (M === "std") { plant(b, cx - 2.8, cz + 0.3, 1.1, true); plant(b, cx + 2.8, cz + 0.3, 1.1, true); }
}
/** 입구 옆 돌출형 PC 간판 (기둥 + 세로 판 + 양면 모니터 아이콘). 판의 두 면이 ±X 를 본다. 낮이 아니면 화면이 빛난다 */
function shopPcSignModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const day = o.phase === "day";
  const lit = M !== "std" ? M : day ? "std" : "glow";
  if (M === "std") softShadow(b, cx, cz, 0.7);
  b.add("cyl", M, PALETTE.plum, cx, 1.45, cz, 0.14, 2.9, 0.14);
  b.add("box", P, PALETTE.lavender, cx, 2.55, cz, 0.16, 1.5, 1.05);
  b.add("box", M, PALETTE.cream, cx, 3.33, cz, 0.22, 0.08, 1.12);
  for (const side of SIDE_PAIR) {
    const fx = cx + side * 0.09;
    b.add("box", M, PALETTE.plum, fx, 2.7, cz, 0.02, 0.56, 0.74);
    b.add("box", lit, day ? "#BFE6F5" : "#A8F0D8", fx + side * 0.006, 2.72, cz, 0.02, 0.42, 0.6);
    b.add("box", M, PALETTE.plum, fx, 2.33, cz, 0.02, 0.18, 0.08);
    b.add("box", M, PALETTE.plum, fx, 2.23, cz, 0.02, 0.05, 0.34);
    b.add("box", lit, PALETTE.butter, fx, 2.0, cz, 0.02, 0.12, 0.72);
  }
}
/** 층 계단 (4단, 뒤 -Z 로 올라감) + 양옆 난간. o.toFloor = 올라갈(2) / 내려갈(1) 층 */
function shopStairsModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  for (let st = 0; st < 4; st++) {
    const top = (st + 1) * 0.3;
    const z = cz + 0.6 - st * 0.42;
    b.add("box", M, PALETTE.woodDeep, cx, top / 2, z, 1.96, top, 0.42);
    b.add("box", M, st % 2 === 0 ? PALETTE.woodWarm : PALETTE.cream, cx, top + 0.02, z, 2.0, 0.05, 0.44);
  }
  const rail = o.toFloor === 2 ? PALETTE.mint : PALETTE.lavender;
  b.add("box", M, rail, cx - 1.05, 1.0, cz, 0.1, 0.1, 1.9, 0, 0.35);
  b.add("box", M, rail, cx + 1.05, 1.0, cz, 0.1, 0.1, 1.9, 0, 0.35);
}
/** 뒷벽 배전반 (정전 때 누르는 곳). 상태 LED 는 게임이 (cx + 0.24, 1.82, cz + 0.13) 에 따로 그린다 */
function shopFuseboxModel(b, cx, cz, w, d, M) {
  b.add("box", M, "#DCD3E6", cx, 1.5, cz - 0.03, 0.8, 1.0, 0.2);
  b.add("box", M, PALETTE.lavender, cx, 1.5, cz + 0.08, 0.66, 0.84, 0.04);
}
// ── 잠긴 구역 소품·길가 (12-2차 업그레이드 대상, 2층 놀이 시설 12차와 같은 날 따로 진행). 원점 = 바닥 중심(길가는 보도 높이), 앞 = +Z ──
/** 천을 덮은 책상 (잠긴 구역 좌석 자리마다). w·d = 책상 크기, o.tarp = 구역 타프 색 */
function buildCoverDeskModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  b.add("box", M, PALETTE.woodWarm, cx, 0.36, cz, w * 0.9, 0.72, d * 0.84);
  b.add("box", M, "#F5F0E8", cx, 0.78, cz, w * 0.98, 0.12, d * 0.92);
  b.add("box", M, o.tarp || "#E6DDD3", cx, 0.5, cz + d * 0.46, w * 0.98, 0.46, 0.04);
}
/** 기대 세운 사다리 (뒤 -Z 로 기울어짐) */
function buildLadderModel(b, cx, cz, w, d, M) {
  for (const side of [-0.32, 0.32]) b.add("box", M, PALETTE.butter, cx + side, 1.1, cz, 0.08, 2.2, 0.08, 0, -0.18);
  for (let r = 0; r < 5; r++) b.add("box", M, PALETTE.butter, cx, 0.3 + r * 0.42, cz + 0.06 - r * 0.08, 0.64, 0.06, 0.08, 0, -0.18);
}
/** 톱질 받침대 (긴 판 + 위로 모이는 다리 4개) */
function buildSawhorseModel(b, cx, cz, w, d, M) {
  b.add("box", M, PALETTE.woodWarm, cx, 0.75, cz, 1.8, 0.1, 0.3);
  for (const dx of [-0.7, 0.7]) for (const dz of [-0.25, 0.25]) b.add("box", M, PALETTE.woodDeep, cx + dx, 0.36, cz + dz, 0.08, 0.76, 0.08, 0, -dz * 0.9);
}
/** 포장된 PC 박스 더미 (2개 + 위에 1개). o.deck = 구역 포장 띠 색 */
function buildPcBoxModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  for (let i = 0; i < 3; i++) {
    const bx = cx + (i === 1 ? -0.4 : 0.4), bz = cz + (i === 2 ? 0.05 : -0.05), by = i === 2 ? 0.95 : 0.35;
    b.add("box", M, "#E8D3B6", bx, by, bz, 0.8, 0.6, 0.6, 0.1 * i);
    b.add("box", M, o.deck || PALETTE.butter, bx, by, bz, 0.82, 0.1, 0.62, 0.1 * i);
  }
}
/**
 * 매장 바깥 4계절 풍경 (제미나이 의뢰 outdoor-season-round-1, 원본 docs/gemini/outdoor-season-round-1-answer.js).
 * 색표 SEASON_OUTDOOR = 잔디·생울타리, SEASON_MODELS = 바닥 흩뿌림(꽃잎·낙엽·눈 더미) · 공원 소품 1개.
 * 가로수 계절 색은 지금 나무 모양(tycoon-furniture-models.mjs street_tree)에 제미나이 색을 입혀 그쪽에 둔다.
 * 여름은 예전 모습 그대로. 정적 장면이라 계절이 바뀔 때(주 1회)만 다시 짓는다 — 움직임 없음.
 */
const SEASON_OUTDOOR = Object.freeze({
  spring: { grass: "#DFEAD3", leafDeep: "#96C7A3", leaf: "#B9DFB8" },
  summer: { grass: "#D5E6CF", leafDeep: "#85BE9E", leaf: "#A8D5B9" },
  autumn: { grass: "#E5DEC7", leafDeep: "#CC966E", leaf: "#E4B584" },
  winter: { grass: "#E4EBF0", leafDeep: "#8FA8A8", leaf: "#DCE5EB" },
});

const SEASON_MODELS = {
  // C-3 바닥 흩뿌림 소품 (최대 4조각, 발자국 1.2×1.2, 높이 0.15 이하)
  ground(b, cx, cz, season, i) {
    if (season === "summer") return;
    const v = i % 3;
    const r = (i * 1.37) % 6.28;

    if (season === "spring") {
      // 떨어진 벚꽃잎 3~4장
      b.add("earCat", "plush", "#F7CAD6", cx - 0.22, 0.02, cz - 0.14, 0.22, 0.24, 0.03, r, Math.PI / 2, 0);
      b.add("earCat", "plush", "#EFA9BE", cx + 0.24, 0.02, cz + 0.1, 0.2, 0.22, 0.03, r + 1.8, Math.PI / 2, 0);
      b.add("disc", "plush", "#FBE2E9", cx + 0.02, 0.015, cz + 0.28, 0.22, 0.02, 0.18, r + 0.9);
      if (v !== 2) {
        b.add("earCat", "plush", "#F7CAD6", cx - 0.06, 0.02, cz - 0.34, 0.18, 0.2, 0.03, r + 3.4, Math.PI / 2, 0);
      }
      return;
    }

    if (season === "autumn") {
      // 떨어진 파스텔 낙엽 3~4장
      b.add("earCat", "plush", "#E9906F", cx - 0.2, 0.02, cz + 0.12, 0.26, 0.28, 0.03, r, Math.PI / 2, 0);
      b.add("earCat", "plush", "#EBC36A", cx + 0.24, 0.02, cz - 0.16, 0.24, 0.26, 0.03, r + 2.1, Math.PI / 2, 0);
      b.add("earCat", "plush", "#F2B27A", cx + 0.04, 0.02, cz + 0.28, 0.22, 0.24, 0.03, r + 4.0, Math.PI / 2, 0);
      if (v === 0) {
        b.add("earCat", "plush", "#DFAC62", cx - 0.26, 0.02, cz - 0.24, 0.2, 0.22, 0.03, r + 1.1, Math.PI / 2, 0);
      }
      return;
    }

    // 겨울: 납작한 눈 더미 (높이 0.14 이하)
    b.add("disc", "plush", "#E9EEF2", cx, 0.015, cz, 0.92, 0.03, 0.82, r);
    b.add("dome", "plush", "#F6F7F4", cx - 0.12, 0.02, cz + 0.06, 0.62, 0.22, 0.56, r);
    if (v !== 1) {
      b.add("dome", "plush", "#F6F7F4", cx + 0.22, 0.02, cz - 0.14, 0.42, 0.16, 0.38, r + 1.2);
    }
  },

  // C-4 공원 계절 상징 소품 (최대 12조각, 발자국 2.5×2.5, 키 2.5 이하)
  landmark(b, cx, cz, season) {
    if (season === "spring") {
      // 벚꽃 피크닉 돗자리 + 바구니 + 꽃 화분 (10조각)
      b.add("box", "std", "#F7CAD6", cx, 0.02, cz, 2.0, 0.04, 1.7, 0.15);
      b.add("box", "std", "#FFF8F0", cx, 0.042, cz, 1.56, 0.02, 1.26, 0.15);
      b.add("ball", "plush", "#DFB88C", cx - 0.42, 0.24, cz - 0.24, 0.62, 0.42, 0.48, 0.3);
      b.add("dome", "plush", "#C89F7B", cx - 0.42, 0.38, cz - 0.24, 0.58, 0.24, 0.44, 0.3);
      b.add("pill", "plush", "#B5855A", cx - 0.42, 0.54, cz - 0.24, 0.12, 0.42, 0.12, 0.3, 0, Math.PI / 2);
      b.add("cyl", "plush", "#E6A48C", cx + 0.52, 0.2, cz + 0.18, 0.42, 0.36, 0.42);
      b.add("bush", "plush", "#A8D5B9", cx + 0.52, 0.48, cz + 0.18, 0.58, 0.4, 0.58, 0.5);
      b.add("ball", "plush", "#F7CAD6", cx + 0.42, 0.7, cz + 0.26, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#F7D478", cx + 0.64, 0.72, cz + 0.2, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#EFA9BE", cx + 0.52, 0.74, cz + 0.04, 0.2, 0.2, 0.2);
      return;
    }

    if (season === "summer") {
      // 파스텔 파라솔 + 돗자리 + 수박 & 수박 조각 (9조각)
      b.add("disc", "plush", "#D4BEA6", cx, 0.04, cz, 0.72, 0.08, 0.72);
      b.add("cyl", "plush", "#C89F7B", cx, 1.05, cz, 0.12, 2.0, 0.12);
      b.add("cone", "plush", "#9BD5F2", cx, 2.0, cz, 2.2, 0.68, 2.2);
      b.add("dome", "plush", "#FFF8F0", cx, 2.02, cz, 1.15, 0.48, 1.15);
      b.add("ball", "plush", "#FFF8F0", cx, 2.36, cz, 0.18, 0.18, 0.18);
      b.add("disc", "std", "#F7EFE5", cx + 0.35, 0.02, cz + 0.38, 1.1, 0.03, 1.1);
      b.add("ball", "plush", "#7CB79C", cx + 0.38, 0.24, cz + 0.36, 0.46, 0.42, 0.46);
      b.add("pill", "plush", "#5B7D6A", cx + 0.38, 0.47, cz + 0.36, 0.08, 0.14, 0.08, 0, 0, 0.25);
      b.add("dome", "plush", "#ED8E96", cx + 0.68, 0.14, cz + 0.56, 0.32, 0.26, 0.12, 0.5, 0, 0.2);
      return;
    }

    if (season === "autumn") {
      // 풍성한 단풍 낙엽 더미 + 기댄 나무 갈퀴 (10조각)
      b.add("bush", "plush", "#E9906F", cx - 0.1, 0.42, cz, 1.8, 0.92, 1.7, 0.4);
      b.add("bush", "plush", "#EBC36A", cx + 0.38, 0.32, cz + 0.24, 1.25, 0.72, 1.15, 1.9);
      b.add("bush", "plush", "#F2B27A", cx - 0.28, 0.62, cz - 0.18, 1.05, 0.62, 1.0, 3.1);
      b.add("earCat", "plush", "#E9906F", cx - 0.85, 0.03, cz + 0.46, 0.28, 0.3, 0.04, 0.6, Math.PI / 2, 0);
      b.add("earCat", "plush", "#EBC36A", cx + 0.75, 0.03, cz + 0.62, 0.26, 0.28, 0.04, 2.2, Math.PI / 2, 0);
      b.add("cyl", "plush", "#C89F7B", cx + 0.52, 0.85, cz - 0.22, 0.09, 1.75, 0.09, 0.3, 0, -0.35);
      b.add("box", "plush", "#A67C5B", cx + 0.82, 0.14, cz - 0.22, 0.62, 0.1, 0.12, 0.3, 0, -0.35);
      for (const s of [-1, 0, 1]) {
        b.add("pill", "plush", "#A67C5B", cx + 0.82 + s * 0.2, 0.08, cz - 0.22 - s * 0.06, 0.08, 0.18, 0.08, 0.3, 0, -0.35);
      }
      return;
    }

    // 겨울: 목도리·비니 쓴 봉제 눈사람 (12조각, 눈·단추 자두색, 코 살구색)
    b.add("disc", "plush", "#E9EEF2", cx, 0.03, cz, 1.7, 0.06, 1.7);
    b.add("ball", "plush", "#F6F7F4", cx, 0.54, cz, 1.18, 1.06, 1.18);
    b.add("ball", "plush", "#F6F7F4", cx, 1.32, cz, 0.84, 0.78, 0.84);
    b.add("cyl", "plush", "#ED8E96", cx, 0.98, cz, 0.72, 0.18, 0.72);
    b.add("pill", "plush", "#ED8E96", cx + 0.28, 0.78, cz + 0.34, 0.2, 0.42, 0.14, 0.2, -0.25, -0.22);
    b.add("cone", "plush", "#F2A874", cx, 1.32, cz + 0.48, 0.16, 0.34, 0.16, 0, Math.PI / 2, 0);
    b.add("ball", "plush", "#5B4E6B", cx - 0.16, 1.42, cz + 0.38, 0.11, 0.11, 0.11);
    b.add("ball", "plush", "#5B4E6B", cx + 0.16, 1.42, cz + 0.38, 0.11, 0.11, 0.11);
    b.add("ball", "plush", "#5B4E6B", cx, 0.68, cz + 0.56, 0.12, 0.12, 0.12);
    b.add("ball", "plush", "#5B4E6B", cx, 0.46, cz + 0.58, 0.12, 0.12, 0.12);
    b.add("dome", "plush", "#9BD5F2", cx, 1.62, cz, 0.72, 0.52, 0.72);
    b.add("ball", "plush", "#F6F7F4", cx, 1.94, cz, 0.22, 0.22, 0.22);
  },
};
/** 가로수 (게임에선 tycoon-furniture-models.mjs 의 street_tree 가 덮어쓴다 — 계절 색도 그쪽). o.seed = 수관을 돌리는 값, o.hi = 가까운 길가 나무 */
function streetTreeModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  const bush = o.hi ? "bushHi" : "bush", seed = o.seed || 0;
  softShadow(b, cx, cz, 2.2, 2.2, 0.015);
  b.add("cyl", P, "#C2997A", cx, 0.9, cz, 0.24, 1.8, 0.24);
  b.add(bush, P, PALETTE.leafDeep, cx, 2.2, cz, 2.0, 1.68, 2.0, seed);
  b.add(bush, P, PALETTE.leaf, cx + 0.35, 2.75, cz - 0.2, 1.32, 1.08, 1.32, seed * 1.7);
  if (o.hi) b.add("disc", P, "#D4BEA6", cx, 0.01, cz, 1.25, 0.02, 1.25);
}
/** 가로등. o.night = 밤(등이 켜짐) */
function streetLampModel(b, cx, cz, w, d, M, P, K, season, o = {}) {
  softShadow(b, cx, cz, 0.9, 0.9, 0.015);
  b.add("cyl", P, "#8E84A4", cx, 1.5, cz, 0.14, 3.0, 0.14);
  b.add("disc", P, "#B5A8CC", cx, 0.08, cz, 0.42, 0.16, 0.42);
  b.add("ball", o.night ? "glow" : P, o.night ? "#FFE7B0" : "#FFF8E8", cx, 3.08, cz, 0.46, 0.42, 0.46);
  b.add("cone", P, PALETTE.lavender, cx, 3.38, cz, 0.54, 0.24, 0.54);
}

/** 매장 고정 설비 표: 모델 크기(w = 가로, d = 깊이) · 기본 그리기 함수. 미리보기는 dz 만큼 밀어 그린다 */
const FIXTURE_MODELS = {
  pc_seat: { fn: pcSeatModel, w: 2, d: 1.5, dz: -0.5 },
  snack_pickup: { fn: snackPickupModel, w: 10, d: 0.9 },
  snack_pos: { fn: snackPosModel, w: 1.12, d: 1.12 },
  snack_cookline: { fn: snackCooklineModel, w: 7.5, d: 1.1 },
  snack_backbench: { fn: snackBackbenchModel, w: 7.75, d: 0.85 },
  snack_fridge: { fn: snackFridgeModel, w: 1.1, d: 0.8 },
  snack_shelf: { fn: snackShelfModel, w: 1.8, d: 0.55 },
  snack_microwave: { fn: snackMicrowaveModel, w: 1.66, d: 0.86 },
  snack_water: { fn: snackWaterModel, w: 0.66, d: 0.62 },
  snack_sign: { fn: snackSignModel, w: 1, d: 1 },
  snack_return: { fn: snackReturnModel, w: 1, d: 2.2 },
  snack_bar: { fn: snackBarModel, w: 7.5, d: 2 },
  snack_table: { fn: snackTableModel, w: 2.5, d: 1.25 },
  build_crate: { fn: buildCrateModel, w: 0.66, d: 0.66 },
  build_cone: { fn: buildConeModel, w: 0.42, d: 0.42 },
  build_fence: { fn: buildFenceModel, w: 1.5, d: 0.14 },
  lounge_sofa: { fn: loungeSofaModel, w: 2.6, d: 0.9 },
  lounge_table: { fn: loungeTableModel, w: 2.4, d: 1.7 },
  f2_gacha: { fn: f2GachaModel, w: 2.2, d: 1.8 },
  f2_claw: { fn: f2ClawModel, w: 2.2, d: 1.8 },
  f2_arcade: { fn: f2ArcadeModel, w: 2.2, d: 1.8 },
  f2_karaoke: { fn: f2KaraokeModel, w: 2.2, d: 1.8 },
  f2_backdrop: { fn: f2BackdropModel, w: 19.8, d: 0.6 },
  f2_sign: { fn: f2SignModel, w: 2.4, d: 0.16 },
  // 15차: 매장 둘레 이웃 건물 (w·d 는 대표 대지 크기, 게임은 대지마다 실제 크기를 넘긴다)
  town_flower: { fn: townLegacyModel("flower"), w: 12, d: 8.5 },
  town_mart: { fn: townLegacyModel("mart"), w: 12.5, d: 8.5 },
  town_snack: { fn: townLegacyModel("snack"), w: 10.5, d: 8.5 },
  town_laundry: { fn: townLegacyModel("laundry"), w: 10.5, d: 8.5 },
  town_cafe: { fn: townLegacyModel("cafe"), w: 15.5, d: 8 },
  town_academy: { fn: townLegacyModel("academy"), w: 16, d: 8 },
  town_house: { fn: townLegacyModel("house"), w: 8.5, d: 6.5 },
  town_bathhouse: { fn: townLegacyModel("bathhouse"), w: 20, d: 10 },
  town_villa: { fn: townLegacyModel("villa"), w: 15, d: 10 },
  town_rooftop: { fn: townLegacyModel("rooftop"), w: 12.5, d: 10 },
  town_brick: { fn: townLegacyModel("brick"), w: 23, d: 10 },
  town_post: { fn: townLegacyModel("post"), w: 14, d: 7.5 },
  town_hanok: { fn: townLegacyModel("hanok"), w: 9, d: 6.5 },
  town_bakery: { fn: townLegacyModel("bakery"), w: 10, d: 7 },
  town_church: { fn: townLegacyModel("church"), w: 12, d: 12 },
  town_pharmacy: { fn: townLegacyModel("pharmacy"), w: 11.5, d: 7 },
  town_bookstore: { fn: townLegacyModel("bookstore"), w: 11, d: 8.5 },
  wall_frame: { fn: wallFrameModel, w: 1.3, d: 0.3 },
  wall_trophy: { fn: wallTrophyModel, w: 2.0, d: 0.5 },
  wall_clock: { fn: wallClockModel, w: 0.84, d: 0.3 },
  wall_window: { fn: wallWindowModel, w: 3.5, d: 0.5 },
  wall_garland: { fn: wallGarlandModel, w: 17, d: 0.3 },
  wall_signboard: { fn: wallSignboardModel, w: 9.0, d: 0.3 },
  wall_shelf: { fn: wallShelfModel, w: 2.4, d: 0.6 },
  wall_case: { fn: wallCaseModel, w: 2.86, d: 0.7 },
  shop_entrance: { fn: shopEntranceModel, w: 6.8, d: 1.8 },
  shop_pc_sign: { fn: shopPcSignModel, w: 0.3, d: 1.15 },
  shop_stairs: { fn: shopStairsModel, w: 2.2, d: 1.9 },
  shop_fusebox: { fn: shopFuseboxModel, w: 0.8, d: 0.3 },
  build_cover_desk: { fn: buildCoverDeskModel, w: 2, d: 1.5 },
  build_ladder: { fn: buildLadderModel, w: 0.72, d: 0.6 },
  build_sawhorse: { fn: buildSawhorseModel, w: 1.8, d: 0.6 },
  build_pcbox: { fn: buildPcBoxModel, w: 1.7, d: 0.75 },
  street_tree: { fn: streetTreeModel, w: 2.2, d: 2.2 },
  street_lamp: { fn: streetLampModel, w: 0.9, d: 0.9 },
};
/** 길가 가로등 + 밤엔 등 아래 바닥에 따뜻한 빛 웅덩이(지름 5칸, 12-11 바깥 조명) */
function streetLamp(b, x, z, night, y0) {
  drawFixture(b, "street_lamp", x, z, null, { night }, 0, 0.9, 0.9, y0);
  if (night) b.add("disc", "lampPool", "#FFFFFF", x, y0 + 0.035, z, 5, 0.005, 5);
}
const fixtureFn = (id) => FURNITURE_MODEL_OVERRIDES.get(id) || FURNITURE_MODELS[id] || FIXTURE_MODELS[id].fn;
/** 매장 고정 설비를 (x, z) 에 그린다. ry = 방향(기본 0), w·d = 크기(기본은 표 값), y0 = 바닥 높이(길가 = 보도) */
/**
 * 매장 바깥 날씨 (제미나이 의뢰 outdoor-weather-round-2, 원본 docs/gemini/outdoor-weather-round-2-answer.js).
 * 비·눈 오는 날만: 보도·차도·잔디 색 + 바닥 물웅덩이/눈 둔덕(정적, 그날 고정) + 바깥에만 내리는 비·눈(동적).
 * 내리는 효과는 차분한 UI 원칙 ①의 예외(12-11 사용자 결정): 성기고 느리게, 1층 바깥만,
 * 「흔들림 줄이기」·prefers-reduced-motion 이면 내림 없이 멈춘 풍경만.
 */
const WEATHER_OUTDOOR = Object.freeze({
  // 비: 한 톤 차갑고 촉촉한 연회청·라벤더 톤 (보도·차도 명도 차 유지)
  rainy_day: { walk: "#DFDCE3", road: "#A7A2B8", grass: "#C4D5CE" },
  // 눈: 눈 덮여 한 톤 밝은 크림 화이트 톤 (차도는 살짝 눌러 길 구분 유지)
  snowy_day: { walk: "#F2F3F0", road: "#C9C9D6", grass: "#EEF1F3" },
});

const WEATHER_MODELS = {
  // A-2 비 오는 날 바닥: 납작한 물웅덩이 (최대 3조각, 발자국 1.6×1.6, 높이 0.04 이하)
  rainSpot(b, cx, cz, i) {
    const v = i % 3;
    const r = (i * 1.61) % 6.28;
    const w = v === 0 ? 1.18 : v === 1 ? 0.96 : 1.08;
    const d = v === 0 ? 0.9 : v === 1 ? 0.84 : 0.78;
    b.add("disc", "std", "#B9C6D8", cx, 0.012, cz, w, 0.02, d, r);
    b.add("disc", "std", "#C9D3E0", cx + (v - 1) * 0.24, 0.015, cz + 0.16, w * 0.58, 0.02, d * 0.56, r + 1.2);
    if (v !== 2) {
      b.add("disc", "std", "#D6DEE8", cx - 0.14, 0.024, cz - 0.08, w * 0.34, 0.012, d * 0.26, r + 0.4);
    }
  },

  // A-3 눈 오는 날 바닥: 길가에 치워 쌓은 둥근 눈 둔덕 (최대 4조각, 발자국 1.6×1.6, 높이 0.35 이하)
  snowSpot(b, cx, cz, i) {
    const v = i % 3;
    const r = (i * 1.37) % 6.28;
    b.add("disc", "plush", "#E9EEF2", cx, 0.02, cz, 1.38, 0.04, 1.24, r);
    b.add("dome", "plush", "#F6F7F4", cx - 0.08, 0.03, cz + 0.04, 1.04, 0.54, 0.92, r);
    b.add("dome", "plush", "#F6F7F4", cx + 0.32, 0.03, cz - 0.16, 0.68, 0.4, 0.64, r + 1.1);
    if (v !== 1) {
      b.add("bush", "plush", "#E9EEF2", cx - 0.32, 0.14, cz + 0.18, 0.48, 0.3, 0.44, r + 2.3);
    }
  },

  // B-1 빗방울 한 알 (1조각, 가벼운 box, 회전·계산 없음)
  rainDrop(b, x, y, z) {
    // 게임 화면 확인 뒤 조정(클로드): 반투명 재질에 밝은 회청은 밝은 바닥 위에서 안 보여 한 톤 진하게·조금 굵게
    b.add("box", "ghost", "#8E9BB8", x, y, z, 0.05, 0.5, 0.05);
  },

  // B-2 눈송이 한 알 (1조각, 가벼운 ballTiny)
  snowFlake(b, x, y, z) {
    // 게임 화면 확인 뒤 조정(클로드): 반투명 흰색은 눈 덮인 바닥에서 사라져 매트 재질로(그늘이 져서 보인다)
    b.add("ballTiny", "plush", "#F6F7F4", x, y, z, 0.17, 0.17, 0.17);
  },
};

// B-3 내리는 비·눈 권장 수치 (성기고 차분한 쪽)
const WEATHER_FALL = Object.freeze({
  rain: { count: 48, speed: 6.8, drift: 0.35, top: 10 },
  snow: { count: 38, speed: 1.0, drift: 0.22, top: 10 },
});
let weatherKey = "", weatherIdCache = "";
/** 오늘 날씨 id (rainy_day · snowy_day · hot_day · sunny_day). 같은 날엔 다시 계산하지 않는다 */
function weatherOf(state) {
  const key = `${state.day}|${state.seasonIndex}`;
  if (key !== weatherKey) { weatherKey = key; weatherIdCache = calendarEventsForDay(state).weather || ""; }
  return weatherIdCache;
}
const reducedMotionMq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
/** 「흔들림 줄이기」 설정이나 기기의 움직임 줄이기가 켜져 있나 (비·눈과 같은 조건 — 계절 입자·말풍선·기분 배지도 이걸 본다) */
const motionReduced = () => typeof document !== "undefined"
  && (document.documentElement.classList.contains("tv2-reduce-fx") || Boolean(reducedMotionMq?.matches));
/** 매장 건물 바닥(장면 좌표) — 비·눈은 이 안쪽에 내리지 않는다 */
const SHOP_ROOF = Object.freeze({ x0: -26, x1: 26, z0: -14, z1: 18.4 });
const overShop = (x, z) => x > SHOP_ROOF.x0 && x < SHOP_ROOF.x1 && z > SHOP_ROOF.z0 && z < SHOP_ROOF.z1;
/** 바깥에 내리는 비·눈. 카메라 중심 둘레 창(2W×2W)에 고정 개수, 위치는 번호 해시로 정해져 새 객체 없이 되풀이 */
function weatherFall(b, weather, t, cx, cz) {
  const rain = weather === "rainy_day";
  const F = rain ? WEATHER_FALL.rain : WEATHER_FALL.snow;
  const W = 24, span = W * 2; // 기본 줌 화면을 덮는 정도 (넓히면 같은 개수가 더 성기게 보인다)
  for (let i = 0; i < F.count; i++) {
    const h1 = Math.sin(i * 12.9898) * 43758.5453, h2 = Math.sin(i * 78.233) * 12345.6789, h3 = Math.sin(i * 39.425) * 24634.6345;
    const fx = h1 - Math.floor(h1), fz = h2 - Math.floor(h2), fp = h3 - Math.floor(h3);
    const fall = t * F.speed * (0.85 + fp * 0.3) + fp * F.top;
    const y = F.top - (fall % F.top);
    const sway = rain ? t * F.drift : t * F.drift + Math.sin(t * 0.8 + i) * 0.35;
    let x = cx - W + (((fx * span + sway) % span) + span) % span;
    let z = cz - W + (((fz * span) % span) + span) % span;
    if (overShop(x, z)) continue;
    // 아이소 화면에선 높이 떠 있는 알이 뒤쪽 바닥과 겹쳐 보인다 → 화면상 매장 위에 보이는 알도 뺀다 (카메라 고도 0.74rad, 방위 45°)
    const back = y * 0.77;
    if (overShop(x - back, z - back)) continue;
    if (rain) WEATHER_MODELS.rainDrop(b, x, y, z);
    else WEATHER_MODELS.snowFlake(b, x, y, z);
  }
}
/**
 * 건물 옆 애매한 잔디 틈 포장 (12-11 사용자 「건물 옆에 애매하게 남은 공간」).
 * 이웃 건물 대지와 보도·골목 사이에 좁게 남은 띠를 골목 보도블록으로 채워 「건물 옆 통로」처럼 보이게 한다.
 * 건물과 건물 사이 마당(나무가 있는 곳)은 그대로 잔디. 장면 좌표, 끝은 맞닿는 보도·골목·경쟁점 대지 가장자리에 맞춘다.
 */
const LOT_SIDE_PAVES = Object.freeze([
  { x0: 23.5, x1: 25.55, z0: -26.5, z1: -18.5 }, // 뽀송 세탁소 오른쪽 → 옆 보도
  { x0: -30.5, x1: -29.5, z0: -16.5, z1: -4 },   // 크림 카페 앞 → 왼쪽 골목
  { x0: -38.5, x1: -29.5, z0: 14, z1: 17.8 },    // 별빛 학원 앞 → 앞 보도 (옆 띠와 만나는 모퉁이까지)
  { x0: -30.5, x1: -29.5, z0: -1, z1: 14 },      // 별빛 학원 옆 → 왼쪽 골목
  { x0: 25, x1: 25.55, z0: -43, z1: -33 },       // 안길 건너 옥탑 다세대 오른쪽 → 옆 보도
  { x0: -43, x1: -32, z0: -34, z1: -33 },        // 한옥 앞 → 안길
  { x0: -58, x1: -47, z0: -34, z1: -33 },        // 책방 앞 → 안길
  { x0: -56, x1: -46, z0: 14, z1: 17.8 },        // 왼쪽 빌라 앞 → 앞 보도
  { x0: -57, x1: -46, z0: -26.5, z1: -24 },      // 왼쪽 벽돌집 뒤 → 안길
  { x0: -25, x1: -16.5, z0: 32.9, z1: 34.5 },    // 길 건너 주택1 앞 → 건너 보도
  { x0: -16.5, x1: -13.5, z0: 34.5, z1: 41 },    // 길 건너 주택1 옆 → 경쟁점 대지
  { x0: -38, x1: -28.5, z0: 32.9, z1: 34.5 },    // 길 건너 주택2 앞 → 건너 보도
  { x0: -17.5, x1: -13.5, z0: 44.5, z1: 51 },    // 뒤 주택3 옆 → 경쟁점 대지
  { x0: 43.5, x1: 55.5, z0: 32.9, z1: 35 },      // 교회 앞 → 모퉁이 보도
  { x0: 41.6, x1: 43.5, z0: 35, z1: 47 },        // 교회 옆 → 모퉁이 옆 보도
  { x0: 22.5, x1: 25.55, z0: 44.5, z1: 52 },     // 뒤 다세대 오른쪽 → 건너 옆 보도
  { x0: 4.7, x1: 8.5, z0: 44.5, z1: 52 },        // 뒤 다세대 왼쪽 → 경쟁점 대지
]);
/** 횡단보도 앞 점자블록 (장면 좌표). 앞 차도 횡단보도 x 26.4~30.8 · 옆 차도 횡단보도 z 18.2~22.6, 연석 안쪽 깊이 1칸 */
const TACTILE_PADS = Object.freeze([
  { x0: 26.4, x1: 30.0, z0: 21.9, z1: 22.9 },  // 앞 보도 → 앞 차도 (모퉁이 패드와 안 겹치게 30.0까지)
  { x0: 26.4, x1: 30.8, z0: 30.3, z1: 31.3 },  // 길 건너 보도 → 앞 차도
  { x0: 30.1, x1: 31.1, z0: 18.2, z1: 22.6 },  // 앞 보도 모퉁이 → 옆 차도
  { x0: 38.5, x1: 39.5, z0: 18.2, z1: 22.6 },  // 공원 쪽 보도 → 옆 차도
]);
/**
 * 골목 생활 소품 4종 (제미나이 의뢰 outdoor-alley-props-round-4, 원본 docs/gemini/outdoor-alley-props-round-4-answer.js).
 * 건물 옆 틈 중 넓은 곳 4군데에만 1~2개씩 (많으면 산만하다). 정면 = +z, ry 로 돌린다. 정적 장면.
 */
const ALLEY_MODELS = Object.freeze({
  // A-1 벽돌 화단 (최대 12조각, 2.34×0.88, 키 0.82, 4계절 분기)
  flower_bed(b, cx, cz, season, o) {
    const seed = (o && o.seed) || 0;
    // 벽돌 화단 틀 + 윗테두리 + 흙 (3조각)
    b.add("box", "std", "#D99E86", cx, 0.16, cz, 2.26, 0.32, 0.82);
    b.add("box", "std", "#E8C9B8", cx, 0.33, cz, 2.34, 0.06, 0.88);
    b.add("box", "plush", "#A88974", cx, 0.35, cz, 2.06, 0.06, 0.64);

    if (season === "spring") {
      // 봄: 연두 풀 + 연분홍·노랑 꽃 (9조각)
      b.add("bush", "plush", "#A8D5B9", cx - 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed);
      b.add("bush", "plush", "#85BE9E", cx, 0.54, cz, 0.82, 0.42, 0.6, seed + 1.1);
      b.add("bush", "plush", "#A8D5B9", cx + 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed + 2.2);
      b.add("ball", "plush", "#F7CAD6", cx - 0.76, 0.7, cz + 0.12, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#F7D478", cx - 0.42, 0.72, cz - 0.08, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#EFA9BE", cx - 0.08, 0.76, cz + 0.14, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#F7D478", cx + 0.22, 0.74, cz - 0.1, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#F7CAD6", cx + 0.54, 0.71, cz + 0.12, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#EFA9BE", cx + 0.8, 0.69, cz - 0.06, 0.17, 0.17, 0.17);
      return;
    }

    if (season === "summer") {
      // 여름: 풍성한 초록 풀 + 보라 꽃 (8조각)
      b.add("bush", "plush", "#85BE9E", cx - 0.66, 0.56, cz, 0.76, 0.46, 0.6, seed);
      b.add("bush", "plush", "#A8D5B9", cx, 0.58, cz, 0.86, 0.5, 0.62, seed + 1.3);
      b.add("bush", "plush", "#85BE9E", cx + 0.66, 0.56, cz, 0.76, 0.46, 0.6, seed + 2.5);
      b.add("ball", "plush", "#C8B6E2", cx - 0.7, 0.78, cz + 0.1, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#A895D1", cx - 0.22, 0.82, cz - 0.08, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#C8B6E2", cx + 0.14, 0.8, cz + 0.14, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#A895D1", cx + 0.56, 0.79, cz - 0.06, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#C8B6E2", cx + 0.82, 0.74, cz + 0.1, 0.17, 0.17, 0.17);
      return;
    }

    if (season === "autumn") {
      // 가을: 차분한 풀 + 살구·다홍·노랑 국화 (9조각)
      b.add("bush", "plush", "#9AB082", cx - 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed);
      b.add("bush", "plush", "#B8A97C", cx, 0.54, cz, 0.8, 0.42, 0.58, seed + 0.9);
      b.add("bush", "plush", "#9AB082", cx + 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed + 1.9);
      b.add("ball", "plush", "#E9906F", cx - 0.74, 0.7, cz + 0.1, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#EBC36A", cx - 0.4, 0.72, cz - 0.08, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#F2B27A", cx - 0.06, 0.75, cz + 0.12, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#E9906F", cx + 0.24, 0.73, cz - 0.1, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#EBC36A", cx + 0.56, 0.71, cz + 0.12, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#F2B27A", cx + 0.8, 0.68, cz - 0.06, 0.18, 0.18, 0.18);
      return;
    }

    // 겨울: 짚 덮개 + 크림 화이트 눈 더미 (6조각)
    b.add("dome", "plush", "#DFC698", cx - 0.64, 0.36, cz, 0.74, 0.34, 0.56);
    b.add("dome", "plush", "#D2B784", cx, 0.36, cz, 0.82, 0.38, 0.58);
    b.add("dome", "plush", "#DFC698", cx + 0.64, 0.36, cz, 0.74, 0.34, 0.56);
    b.add("dome", "plush", "#F6F7F4", cx - 0.52, 0.48, cz + 0.04, 0.58, 0.26, 0.46);
    b.add("dome", "plush", "#E9EEF2", cx + 0.12, 0.5, cz - 0.04, 0.66, 0.28, 0.48);
    b.add("dome", "plush", "#F6F7F4", cx + 0.68, 0.46, cz + 0.06, 0.5, 0.24, 0.42);
  },

  // A-2 자전거 거치대 + 자전거 2대 (14조각, 2.24×0.9, 키 0.72)
  bike_rack(b, cx, cz, season, o) {
    const seed = (o && o.seed) || 0;
    const alt = Math.abs(Math.floor(seed * 5)) % 2;
    const col1 = alt === 0 ? "#9BC3E6" : "#ED8E96";
    const col2 = alt === 0 ? "#F2D98A" : "#A8D5B9";

    // 바닥 거치 레일 + 아치 거치대 3개 (4조각)
    b.add("box", "std", "#B5A8CC", cx, 0.03, cz - 0.12, 2.24, 0.06, 0.14);
    for (const dx of [-0.75, 0, 0.75]) {
      b.add("arch", "plush", "#8E84A4", cx + dx, 0.06, cz - 0.12, 0.54, 0.62, 0.45, Math.PI / 2);
    }

    // 세워 둔 자전거 2대 (각 5조각 = 10조각)
    for (const [dx, col] of [
      [-0.4, col1],
      [0.4, col2],
    ]) {
      const bx = cx + dx;
      b.add("ring", "plush", "#5B4E6B", bx, 0.22, cz + 0.24, 0.42, 0.42, 0.45, Math.PI / 2);
      b.add("ring", "plush", "#5B4E6B", bx, 0.22, cz - 0.24, 0.42, 0.42, 0.45, Math.PI / 2);
      b.add("pill", "plush", col, bx, 0.44, cz, 0.11, 0.56, 0.11, 0, Math.PI / 2 - 0.15, 0);
      b.add("pill", "plush", "#C9D3E0", bx, 0.66, cz + 0.18, 0.1, 0.42, 0.1, 0, 0, Math.PI / 2);
      b.add("ball", "plush", "#C89F7B", bx, 0.6, cz - 0.16, 0.14, 0.09, 0.22);
    }
  },

  // A-3 분리수거함 세트 + 묶은 종이 상자 더미 (12조각, 2.16×0.58, 키 0.84)
  recycle_bins(b, cx, cz, season, o) {
    const seed = (o && o.seed) || 0;
    const alt = Math.abs(Math.floor(seed * 7)) % 2;
    const cols = ["#9BC3E6", "#F2D98A", alt === 0 ? "#A8D5B9" : "#ED8E96"];
    const lidCol = season === "winter" ? "#F6F7F4" : "#FFF8F0";

    // 파스텔 뚜껑 분리수거함 3개 (각 3조각 = 9조각)
    for (let i = 0; i < 3; i++) {
      const bx = cx - 0.72 + i * 0.56;
      b.add("box", "plush", cols[i], bx, 0.36, cz, 0.48, 0.72, 0.52);
      b.add("dome", "plush", lidCol, bx, 0.72, cz, 0.5, 0.24, 0.54);
      b.add("box", "plush", "#5B4E6B", bx, 0.56, cz + 0.26, 0.28, 0.09, 0.04);
    }

    // 옆에 묶어 둔 종이 상자 더미 (3조각)
    b.add("box", "plush", "#DFB88C", cx + 0.88, 0.14, cz + 0.04, 0.4, 0.28, 0.46, 0.08);
    b.add("box", "plush", "#D2A77B", cx + 0.88, 0.36, cz + 0.02, 0.36, 0.18, 0.42, -0.1);
    b.add("box", "plush", "#F7EFE5", cx + 0.88, 0.26, cz + 0.03, 0.42, 0.44, 0.06, 0.04);
  },

  // A-4 에어컨 실외기 2대 (10조각, 1.88×0.56, 키 0.79)
  ac_units(b, cx, cz, season, o) {
    const topCol = season === "winter" ? "#F6F7F4" : "#C9D3E0";
    for (const dx of [-0.5, 0.5]) {
      const ux = cx + dx;
      b.add("box", "std", "#8E84A4", ux, 0.05, cz, 0.76, 0.1, 0.54);
      b.add("box", "plush", "#DCE4EE", ux, 0.42, cz, 0.86, 0.64, 0.52);
      b.add("disc", "plush", "#8E84A4", ux - 0.12, 0.42, cz + 0.265, 0.44, 0.04, 0.44, 0, Math.PI / 2, 0);
      b.add("ball", "plush", "#5B4E6B", ux - 0.12, 0.42, cz + 0.28, 0.14, 0.14, 0.06);
      b.add("box", "plush", topCol, ux, 0.76, cz, 0.88, 0.06, 0.54);
    }
  },
});
/** 골목 소품 자리 (장면 좌표). w·d = 그림자 크기 */
const ALLEY_SPOTS = Object.freeze([
  { id: "bike_rack", x: -34.5, z: 16.1, ry: 0, seed: 1, w: 2.4, d: 1.0 },              // 별빛 학원 앞 (학생 자전거)
  { id: "ac_units", x: 24.05, z: -22.5, ry: Math.PI / 2, seed: 0, w: 2.0, d: 0.7 },     // 뽀송 세탁소 옆벽
  { id: "recycle_bins", x: -53, z: 15.2, ry: 0, seed: 2, w: 2.2, d: 0.8 },             // 왼쪽 빌라 앞
  { id: "flower_bed", x: -48.4, z: 15.3, ry: 0, seed: 3, w: 2.4, d: 0.9 },             // 왼쪽 빌라 앞
  { id: "flower_bed", x: -27.75, z: -19.4, ry: 0, seed: 5, w: 2.4, d: 0.9 },           // 꽃집·주택 사이 마당
]);
/** 계절 바닥 흩뿌림 자리 (보도 가장자리·잔디·안길, 건물·차도 밖) */
const SEASON_GROUND_SPOTS = Object.freeze([
  [-24, 19.4], [-15, 21.8], [-6, 19.6], [2, 21.8], [13, 19.4], [22, 21.8],
  [27.4, 6], [29.8, -6], [27.4, -17],
  [46.5, -20], [52, -10], [47.5, 9],
  [-22, 32.6], [-4, 32.4], [14, 32.8],
  [-20, -29.4], [6, -30], [-42.6, -18], [-41.6, 0], [-34, -29.4],
]);
/** 공원 계절 소품 자리 (옆 차도 건너 공원 잔디) */
const SEASON_LANDMARK = Object.freeze([50.5, -12.5]);
function seasonIdOf(state) {
  return SEASONS[(state.seasonIndex || 0) % SEASONS.length].id;
}
/** 계절 모양 함수(원점 기준)를 (x, y0, z)에 옮겨 그린다 — drawFixture 와 같은 방식 */
function seasonAt(b, x, z, y0, fn, ry = 0) {
  compose(_root, x, y0, z, 1, 1, 1, ry);
  b.parent = _root;
  fn(b);
  b.parent = null;
}

function drawFixture(b, id, x, z, pick = null, o = {}, ry = 0, w = FIXTURE_MODELS[id].w, d = FIXTURE_MODELS[id].d, y0 = 0) {
  compose(_root, x, y0, z, 1, 1, 1, ry);
  b.parent = _root;
  b.furniturePick = pick;
  b.furn = !id.startsWith("street_"); // 가로수·가로등은 가구가 아니다
  fixtureFn(id)(b, 0, 0, w, d, "std", "plush", FURNITURE_KIT, 0, o);
  b.furn = false;
  b.parent = null;
  b.furniturePick = null;
}

/** 작업대용: 2층 시설 기계는 그 시설 색·3단계·첫 기계로 */
function f2PreviewOptions(itemId) {
  const def = FLOOR2_FACILITIES.find((f) => `f2_${f.id}` === itemId);
  return { hex: def?.accent || PALETTE.lavender, i: 0, lv: 3, afford: true };
}

/** 작업대용: 벽 장식은 게임 속 대표 값으로 (액자 = 뒷벽 두 번째 액자, 계단 = 1층에서 2층으로) */
/** 작업대용: 이웃 건물은 그 종류의 첫 대지 값으로 (낮, 옆면은 +X) */
function townPreviewOptions(itemId) {
  const s = STREET.lots.find((l) => `town_${l.kind}` === itemId);
  return s ? { id: s.id, h: s.h, floors: s.floors, wall: s.wall, night: false, side: 1, seed: 0 } : { night: false, side: 1, seed: 0 };
}
const WALL_PREVIEW_OPTS = {
  wall_frame: { h: 1.6, bg: PALETTE.butter, accent: PALETTE.lavender, glow: false },
  shop_stairs: { toFloor: 2 },
};

/** 작업대 미리보기 전용 가짜 가구 (게임 카탈로그에 없는 매장 고정 설비). 미리보기 칸은 의자까지 들어가게 깊게 잡는다 */
export const PREVIEW_FIXTURES = Object.freeze({
  pc_seat: Object.freeze({ id: "pc_seat", name: "PC 자리 (책상·모니터·의자)", w: 2, h: 3, desc: "매장 PC 좌석 한 세트. 구역·PC 등급마다 색이 바뀌어요" }),
  snack_pickup: Object.freeze({ id: "snack_pickup", name: "매점 픽업 카운터", w: 10, h: 1, desc: "홀을 보는 긴 카운터. 손님이 음식을 받아 가요" }),
  snack_pos: Object.freeze({ id: "snack_pos", name: "매점 POS 계산대", w: 1, h: 1, desc: "계산대와 뒤 세로 요금판. 줄 선 손님 쪽을 봐요" }),
  snack_cookline: Object.freeze({ id: "snack_cookline", name: "매점 조리 라인", w: 8, h: 1, desc: "스토브 3구·도마·컵라면이 놓인 긴 작업대" }),
  snack_backbench: Object.freeze({ id: "snack_backbench", name: "매점 뒤 작업대", w: 8, h: 1, desc: "외벽에 붙은 싱크·재료 통·박스 더미" }),
  snack_fridge: Object.freeze({ id: "snack_fridge", name: "매점 유리 냉장고", w: 1, h: 1, desc: "음료가 보이는 유리문 냉장고" }),
  snack_shelf: Object.freeze({ id: "snack_shelf", name: "먹자리 라면 진열대", w: 2, h: 1, desc: "셀프 코너의 3단 라면 진열대 (2개)" }),
  snack_microwave: Object.freeze({ id: "snack_microwave", name: "먹자리 전자레인지", w: 2, h: 1, desc: "하부장 위 전자레인지" }),
  snack_water: Object.freeze({ id: "snack_water", name: "먹자리 정수기", w: 1, h: 1, desc: "물통을 얹은 냉온 정수기" }),
  snack_sign: Object.freeze({ id: "snack_sign", name: "오늘의 메뉴 입간판", w: 1, h: 1, desc: "먹자리 입구의 기대 세운 메뉴판" }),
  snack_return: Object.freeze({ id: "snack_return", name: "쟁반 반납대", w: 1, h: 2, desc: "쟁반 꽂는 3단 랙과 잔반 통" }),
  snack_bar: Object.freeze({ id: "snack_bar", name: "먹자리 벽 바 테이블", w: 8, h: 2, desc: "벽을 따라 긴 바와 스툴 5개" }),
  snack_table: Object.freeze({ id: "snack_table", name: "먹자리 원형 테이블", w: 3, h: 1, desc: "높은 원형 테이블과 스툴 2개 (4세트)" }),
  build_crate: Object.freeze({ id: "build_crate", name: "공사 터 나무 상자", w: 1, h: 1, desc: "잠긴 구역에 놓인 나무 상자" }),
  build_cone: Object.freeze({ id: "build_cone", name: "라바콘", w: 1, h: 1, desc: "잠긴 구역 모서리의 라바콘" }),
  build_fence: Object.freeze({ id: "build_fence", name: "공사 울타리 한 칸", w: 2, h: 1, desc: "잠긴 구역 둘레 울타리 (여러 칸 이어 붙임)" }),
  lounge_sofa: Object.freeze({ id: "lounge_sofa", name: "3층 라운지 소파", w: 3, h: 1, desc: "대기 라운지에 마주 보는 소파" }),
  lounge_table: Object.freeze({ id: "lounge_table", name: "3층 라운지 커피 테이블", w: 3, h: 2, desc: "소파 사이 낮은 테이블과 러그" }),
  f2_gacha: Object.freeze({ id: "f2_gacha", name: "2층 가챠 머신", w: 2, h: 2, desc: "가챠샵에 단계마다 2대씩 (최대 6대)" }),
  f2_claw: Object.freeze({ id: "f2_claw", name: "2층 인형뽑기 기계", w: 2, h: 2, desc: "인형뽑기 존에 단계마다 2대씩 (최대 6대)" }),
  f2_arcade: Object.freeze({ id: "f2_arcade", name: "2층 오락실 기계", w: 2, h: 2, desc: "레트로 오락실에 단계마다 2대씩 (최대 6대)" }),
  f2_karaoke: Object.freeze({ id: "f2_karaoke", name: "2층 코인노래방 부스", w: 2, h: 2, desc: "코인노래방에 단계마다 2칸씩 (최대 6칸)" }),
  f2_backdrop: Object.freeze({ id: "f2_backdrop", name: "2층 시설 뒷벽 장식", w: 20, h: 1, desc: "연 시설의 뒷벽을 따라 한 줄" }),
  f2_sign: Object.freeze({ id: "f2_sign", name: "2층 공사 안내판", w: 3, h: 1, desc: "아직 안 연 시설 가운데. 누르면 설치" }),
  wall_frame: Object.freeze({ id: "wall_frame", name: "벽 액자·게임 포스터", w: 2, h: 1, desc: "뒷벽 액자 5개 + 왼쪽 벽 대형 포스터 2개" }),
  wall_trophy: Object.freeze({ id: "wall_trophy", name: "뒷벽 트로피 선반", w: 2, h: 1, desc: "e스포츠 우승컵 3개와 현수막" }),
  wall_clock: Object.freeze({ id: "wall_clock", name: "벽시계", w: 1, h: 1, desc: "뒷벽 동그란 시계" }),
  wall_window: Object.freeze({ id: "wall_window", name: "뒷벽 창문", w: 4, h: 1, desc: "바깥 하늘이 보이는 창 (6개) + 창턱 화분" }),
  wall_garland: Object.freeze({ id: "wall_garland", name: "뒷벽 가랜드 전구 한 줄", w: 17, h: 1, desc: "간판 양옆 벽 위쪽에 한 줄씩" }),
  wall_signboard: Object.freeze({ id: "wall_signboard", name: "뒷벽 가게 간판 판", w: 9, h: 1, desc: "가게 이름 글자가 앞에 뜨는 판" }),
  wall_shelf: Object.freeze({ id: "wall_shelf", name: "왼쪽 벽 진열 선반", w: 3, h: 1, desc: "피규어 상자를 올린 벽 선반 (2개)" }),
  wall_case: Object.freeze({ id: "wall_case", name: "왼쪽 벽 콜렉터블 진열장", w: 3, h: 1, desc: "유리 진열장 안 피규어" }),
  shop_entrance: Object.freeze({ id: "shop_entrance", name: "가게 입구 아치", w: 7, h: 2, desc: "앞벽 출입문 아치·매트·화분" }),
  shop_pc_sign: Object.freeze({ id: "shop_pc_sign", name: "입구 옆 돌출형 PC 간판", w: 1, h: 2, desc: "길에서 「PC방」으로 읽히는 세로 간판" }),
  shop_stairs: Object.freeze({ id: "shop_stairs", name: "층 계단", w: 3, h: 2, desc: "1층과 2·3층을 잇는 계단" }),
  shop_fusebox: Object.freeze({ id: "shop_fusebox", name: "뒷벽 배전반", w: 1, h: 1, desc: "정전 때 사장님이 가서 고치는 곳" }),  town_flower: Object.freeze({ id: "town_flower", name: "이웃 건물 — 꽃집 (1층 가게 + 2층 주택)", w: 12, h: 8, desc: "매장 둘레 배경 건물" }),
  town_mart: Object.freeze({ id: "town_mart", name: "이웃 건물 — 동네 편의점", w: 12, h: 8, desc: "매장 둘레 배경 건물" }),
  town_snack: Object.freeze({ id: "town_snack", name: "이웃 건물 — 골목 분식집", w: 10, h: 8, desc: "매장 둘레 배경 건물" }),
  town_laundry: Object.freeze({ id: "town_laundry", name: "이웃 건물 — 세탁소 (3층 건물)", w: 10, h: 8, desc: "매장 둘레 배경 건물" }),
  town_cafe: Object.freeze({ id: "town_cafe", name: "이웃 건물 — 동네 카페", w: 16, h: 8, desc: "매장 둘레 배경 건물" }),
  town_academy: Object.freeze({ id: "town_academy", name: "이웃 건물 — 학원 건물", w: 16, h: 8, desc: "매장 둘레 배경 건물" }),
  town_house: Object.freeze({ id: "town_house", name: "이웃 건물 — 2층 단독주택", w: 8, h: 6, desc: "매장 둘레 배경 건물" }),
  town_bathhouse: Object.freeze({ id: "town_bathhouse", name: "이웃 건물 — 동네 목욕탕", w: 20, h: 10, desc: "매장 둘레 배경 건물" }),
  town_villa: Object.freeze({ id: "town_villa", name: "이웃 건물 — 필로티 빌라", w: 15, h: 10, desc: "매장 둘레 배경 건물" }),
  town_rooftop: Object.freeze({ id: "town_rooftop", name: "이웃 건물 — 옥탑방 다세대", w: 12, h: 10, desc: "매장 둘레 배경 건물" }),
  town_brick: Object.freeze({ id: "town_brick", name: "이웃 건물 — 붉은 벽돌 다가구", w: 23, h: 10, desc: "매장 둘레 배경 건물" }),
  town_post: Object.freeze({ id: "town_post", name: "이웃 건물 — 우체국", w: 14, h: 8, desc: "매장 둘레 배경 건물" }),
  town_hanok: Object.freeze({ id: "town_hanok", name: "이웃 건물 — 한옥 단층집", w: 9, h: 6, desc: "매장 둘레 배경 건물" }),
  town_bakery: Object.freeze({ id: "town_bakery", name: "이웃 건물 — 동네 빵집", w: 10, h: 7, desc: "매장 둘레 배경 건물" }),
  town_church: Object.freeze({ id: "town_church", name: "이웃 건물 — 작은 교회", w: 12, h: 12, desc: "매장 둘레 배경 건물" }),
  town_pharmacy: Object.freeze({ id: "town_pharmacy", name: "이웃 건물 — 약국 (3층 상가)", w: 11, h: 7, desc: "매장 둘레 배경 건물" }),
  town_bookstore: Object.freeze({ id: "town_bookstore", name: "이웃 건물 — 동네 서점", w: 11, h: 8, desc: "매장 둘레 배경 건물" }),
  build_cover_desk: Object.freeze({ id: "build_cover_desk", name: "천 덮인 책상", w: 2, h: 2, desc: "잠긴 구역 좌석 자리마다 놓인 덮개 책상" }),
  build_ladder: Object.freeze({ id: "build_ladder", name: "공사 사다리", w: 1, h: 1, desc: "잠긴 구역에 기대 세운 사다리" }),
  build_sawhorse: Object.freeze({ id: "build_sawhorse", name: "톱질 받침대", w: 2, h: 1, desc: "잠긴 구역의 나무 받침대" }),
  build_pcbox: Object.freeze({ id: "build_pcbox", name: "포장된 PC 박스 더미", w: 2, h: 1, desc: "잠긴 구역에 쌓인 새 PC 상자" }),
  street_tree: Object.freeze({ id: "street_tree", name: "가로수", w: 3, h: 3, desc: "매장 밖 보도·동네의 나무" }),
  street_lamp: Object.freeze({ id: "street_lamp", name: "가로등", w: 1, h: 1, desc: "보도·뒷길·공원의 가로등 (밤에 켜짐)" }),
});
let FIXTURE_PREVIEW_OPTS = { tier: 1 };
export function setFixturePreviewOptions(o) { FIXTURE_PREVIEW_OPTS = { ...(o || {}) }; }
const PREVIEW_SEAT_DEFAULTS = { tint: PALETTE.lavender, accent: PALETTE.mint, rug: ZONE_RUG.starter };
/** 작업대용: 구역·PC 등급으로 PC 자리 옵션 만들기 (게임 seatsAndZones 와 같은 규칙) */
export function pcSeatPreviewOptions(zoneId = "starter", tier = 1, night = false) {
  const t = Math.min(3, Math.max(1, tier | 0));
  return { tier: t, tint: TIER_TINT[t] || PALETTE.lavender, accent: ZONE_ACCENT[zoneId] || PALETTE.lavender, rug: ZONE_RUG[zoneId] || PALETTE.cream, solo: zoneId === "solo", round: zoneId === "guild", night: !!night };
}

/**
 * 가구 모델 작업대(웹 제미나이가 만든 새 모델을 지금 모델과 나란히 비교, docs/gemini/furniture-brief.md)용 덮어쓰기.
 * 게임에선 늘 비어 있고, 작업대 페이지만 채운다. 함수 모양: (b, cx, cz, w, d, M, P, K, seasonIdx)
 */
const FURNITURE_MODEL_OVERRIDES = new Map();
export function setFurnitureModelOverrides(models) {
  FURNITURE_MODEL_OVERRIDES.clear();
  for (const [id, fn] of Object.entries(models || {})) if (typeof fn === "function") FURNITURE_MODEL_OVERRIDES.set(id, fn);
}
/** 새 모델 코드가 쓸 수 있는 도우미 (b.add 외에는 이것만) */
export const FURNITURE_KIT = Object.freeze({ PALETTE, boxAt, softShadow, plant });

function furnitureModel(b, itemId, cx, cz, w, d, mat = "std", seasonIdx = 0) {
  const M = mat;
  const P = mat === "std" ? "plush" : mat;
  const F = FIXTURE_MODELS[itemId];
  if (F) {
    const o = itemId === "pc_seat" ? { ...PREVIEW_SEAT_DEFAULTS, ...FIXTURE_PREVIEW_OPTS } : itemId === "build_fence" ? { i: 0, end: true } : itemId === "street_tree" ? { hi: true, seed: 1 } : itemId.startsWith("f2_") ? f2PreviewOptions(itemId) : itemId.startsWith("town_") ? townPreviewOptions(itemId) : WALL_PREVIEW_OPTS[itemId] || { phase: "day" };
    fixtureFn(itemId)(b, cx, cz + (F.dz || 0), F.w, F.d, M, P, FURNITURE_KIT, seasonIdx, o);
    return;
  }
  const override = FURNITURE_MODEL_OVERRIDES.size ? FURNITURE_MODEL_OVERRIDES.get(itemId) : null;
  if (override) { override(b, cx, cz, w, d, M, P, FURNITURE_KIT, seasonIdx); return; }
  const model = FURNITURE_MODELS[itemId];
  if (model) { model(b, cx, cz, w, d, M, P, FURNITURE_KIT, seasonIdx); return; }
  if (itemId.startsWith("anniv_") || itemId.startsWith("dex_")) { annivFrame(b, itemId, cx, cz, M, P); return; }
  if (itemId.startsWith("story_")) { storyGift(b, itemId, cx, cz, M, P); return; }
  if (drawRankFurnitureModel(b, itemId, cx, cz, w, d, mat)) return;
  boxAt(b, PALETTE.lavender, cx, cz, w * 0.8, 0.6, d * 0.8, 0, 0, null, M);
}

// ── NDS 소프트 로우폴리 봉제인형 캐릭터 (1.5~2등신 SD · 2D 얼굴 텍스처 · 부드러운 실루엣) ──
const EXPR_MATS = [null, "face_happy", "face_cool", "face_sleepy", "face_wink", "face_starry", "face_surprised",
  "face_heart", "face_laugh", "face_tongue", "face_goofy", "face_pout", "face_teary", "face_sob", "face_snooze", "face_angry"];
/** 눈을 감고 있는 표정 (졸림 · 깔깔 · 엉엉 · 쿨쿨) — 깜빡임 텍스처로 바꾸면 눈이 떠 보인다 */
const CLOSED_EYE_EXPRESSIONS = new Set([3, 8, 13, 14]);
const MUZZLE_SPECIES = new Set(["bear", "dog", "squirrel", "tiger", "giraffe"]);
function faceMatFor(look, blinking = false) {
  // 종족 얼굴 무늬가 있는 종은 표정·깜빡임에서도 무늬를 유지한다
  const variant = look.species === "penguin" ? "penguin" : MUZZLE_SPECIES.has(look.species) ? "muzzle" : null;
  if (blinking) return variant ? `face_blink_${variant}` : "face_blink";
  const exprMat = EXPR_MATS[look.expression || 0];
  if (exprMat) return variant ? `${exprMat}_${variant}` : exprMat;
  if (variant === "penguin") return "face_penguin";
  if (look.isBoss && look.species === "bunny") return "face_boss";
  if (variant === "muzzle") return "face_muzzle";
  return "face_cute";
}

// 우비 후드 위 귀: 그 동물 귀 모양 그대로, 털 색만 우비 색으로 (프레임마다 새 객체를 만들지 않게 모양·색별로 기억)
const HOOD_EAR_SCALE = 1.3;
const CHEF_HAT_HIDES_EARS = new Set(["cat", "tiger"]);
const HOOD_EAR_LIFT = 0.02;
const HOOD_EAR_LOOKS = new Map();
function hoodEarLook(look) {
  const key = `${look.species}|${look.hat.color}`;
  let v = HOOD_EAR_LOOKS.get(key);
  if (!v) {
    // 귀 안쪽은 우비 색을 흰색 쪽으로 40% 밝혀 귀 모양이 보이게
    const base = parseInt(String(look.hat.color).slice(1), 16) || 0;
    const lit = [16, 8, 0].map((sh) => { const ch = (base >> sh) & 255; return Math.round(ch + (255 - ch) * 0.4); });
    v = { ...look, fur: look.hat.color, earInnerOverride: `#${lit.map((n) => n.toString(16).padStart(2, "0")).join("")}` };
    if (HOOD_EAR_LOOKS.size > 64) HOOD_EAR_LOOKS.clear();
    HOOD_EAR_LOOKS.set(key, v);
  }
  return v;
}

const HANBOK_SLEEVE = "#F7E3A8"; // 설빔 저고리 연노랑 (cp_seol_hanbok 몸판과 같은 색)
function hasHanbokTop(parts) {
  if (!parts?.length) return false;
  for (const p of parts) if ((p?.id ?? p) === "cp_seol_hanbok") return true;
  return false;
}
// 몸 전체를 덮는 크리스마스 옷(12-09): 원래 옷 장식(소매 색·멜빵·밑단)이 겉옷 밖으로 튀어나오지 않게
// 장식은 빼고 껍질은 겉옷 안쪽 크기로 숨긴다. 값 = 소매 색 (눈사람 = 눈덩이 흰색, 루돌프 = 몸통 갈색)
const FULL_SUIT_SLEEVE = { cp_xmas_snowman_suit: "#FFFDF8", cp_xmas_rudolph_suit: "#9E6E4C" };
function fullSuitSleeve(parts) {
  if (!parts?.length) return null;
  for (const p of parts) { const id = p?.id ?? p; const c = FULL_SUIT_SLEEVE[id] || partSleeve(id); if (c) return c; }
  return null;
}

function earParts(b, look) {
  const f = look.fur;
  const inner = look.earInnerOverride || EAR_INNER[look.species] || "#F5C6D4";
  switch (look.species) {
    case "bunny":
      // 토끼: 길고 보들보들한 봉제 귀 (pill) + 핑크 귀 안쪽
      b.add("pill", "plush", f, -0.23, 1.74, -0.03, 0.34, 0.6, 0.26, 0, 0, 0.16);
      b.add("pill", "plush", f, 0.23, 1.74, -0.03, 0.34, 0.6, 0.26, 0, 0, -0.16);
      b.add("pill", "plush", inner, -0.23, 1.72, 0.05, 0.17, 0.4, 0.1, 0, 0, 0.16);
      b.add("pill", "plush", inner, 0.23, 1.72, 0.05, 0.17, 0.4, 0.1, 0, 0, -0.16);
      break;
    case "bear":
    case "mouse":
    case "giraffe": {
      const r = look.species === "mouse" ? 0.42 : 0.32;
      b.add("ball", "plush", f, -0.39, 1.48, -0.02, r, r, r * 0.56);
      b.add("ball", "plush", f, 0.39, 1.48, -0.02, r, r, r * 0.56);
      b.add("ball", "plush", inner, -0.39, 1.48, 0.05, r * 0.56, r * 0.56, r * 0.28);
      b.add("ball", "plush", inner, 0.39, 1.48, 0.05, r * 0.56, r * 0.56, r * 0.28);
      if (look.species === "giraffe") {
        b.add("pill", "plush", "#B88C54", -0.14, 1.62, -0.02, 0.12, 0.22, 0.12);
        b.add("pill", "plush", "#B88C54", 0.14, 1.62, -0.02, 0.12, 0.22, 0.12);
      }
      break;
    }
    case "dog":
      // 강아지: 머리 옆에서 붙어 아래로 벌어지며 축 처진 봉제 귀 (윗끝이 머리 쪽, 아랫끝이 바깥쪽)
      b.add("pill", "plush", "#C5A888", -0.54, 1.1, -0.02, 0.3, 0.52, 0.28, 0, 0, -0.28);
      b.add("pill", "plush", "#C5A888", 0.54, 1.1, -0.02, 0.3, 0.52, 0.28, 0, 0, 0.28);
      break;
    case "tiger":
      // 여우(내부 키 tiger): 고양이보다 길쭉하고 뾰족한 귀 + 흰 안쪽 귀
      b.add("earCat", "plush", f, -0.32, 1.58, -0.02, 0.42, 0.62, 0.34, 0, 0, 0.26);
      b.add("earCat", "plush", f, 0.32, 1.58, -0.02, 0.42, 0.62, 0.34, 0, 0, -0.26);
      b.add("earCat", "plush", PALETTE.white, -0.32, 1.55, 0.07, 0.24, 0.38, 0.16, 0, 0, 0.26);
      b.add("earCat", "plush", PALETTE.white, 0.32, 1.55, 0.07, 0.24, 0.38, 0.16, 0, 0, -0.26);
      break;
    case "cat":
    case "squirrel":
      // 고양이·다람쥐: 통통한 둥근 삼각 봉제 귀 + 파스텔 안쪽 귀
      b.add("earCat", "plush", f, -0.33, 1.52, -0.02, 0.44, 0.44, 0.36, 0, 0, 0.32);
      b.add("earCat", "plush", f, 0.33, 1.52, -0.02, 0.44, 0.44, 0.36, 0, 0, -0.32);
      b.add("earCat", "plush", inner, -0.33, 1.5, 0.07, 0.24, 0.27, 0.16, 0, 0, 0.32);
      b.add("earCat", "plush", inner, 0.33, 1.5, 0.07, 0.24, 0.27, 0.16, 0, 0, -0.32);
      break;
    case "dolphin":
      b.add("earCat", "plush", f, 0, 1.56, -0.18, 0.26, 0.34, 0.32, 0, -0.45, 0);
      break;
    case "sheep": {
      // 양: 얼굴만 남기고 머리 전체를 덮는 풍성한 양털(실루엣 식별자) + 옆으로 처진 귀 + 작은 뿔
      const wool = "#FFF9EE";
      // 뒤통수·정수리를 통째로 덮는 큰 덩어리
      b.add("ball", "plush", wool, 0, 1.3, -0.2, 1.02, 0.98, 0.86);
      b.add("ball", "plush", wool, 0, 1.6, -0.04, 0.86, 0.6, 0.84);
      // 이마 위 앞머리 털 (얼굴 윗선을 따라 5개)
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.42;
        b.add("ball", "plush", wool, Math.sin(a) * 0.4, 1.5 + Math.cos(a) * 0.06, 0.3 * Math.cos(a), 0.34, 0.3, 0.3);
      }
      // 정수리 몽글 털 (두 겹 고리 + 꼭대기)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.add("ball", "plush", wool, Math.sin(a) * 0.36, 1.72, -0.04 + Math.cos(a) * 0.34, 0.36, 0.32, 0.36);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        b.add("ball", "plush", wool, Math.sin(a) * 0.18, 1.9, -0.04 + Math.cos(a) * 0.18, 0.32, 0.3, 0.32);
      }
      b.add("ball", "plush", wool, 0, 2.0, -0.04, 0.3, 0.26, 0.3);
      // 옆·뒤 둘레 털 (볼 옆에서 뒤통수까지)
      for (let i = 0; i < 9; i++) {
        const a = 0.95 + (i / 8) * (Math.PI * 2 - 1.9);
        b.add("ball", "plush", wool, Math.sin(a) * 0.5, 1.22 + (i % 2) * 0.16, -0.06 + Math.cos(a) * 0.46, 0.38, 0.36, 0.38);
      }
      // 처진 귀 (털 밖으로 나온다) + 뿔
      b.add("pill", "plush", f, -0.66, 1.2, 0.08, 0.2, 0.38, 0.16, 0, 0, -1.15);
      b.add("pill", "plush", f, 0.66, 1.2, 0.08, 0.2, 0.38, 0.16, 0, 0, 1.15);
      b.add("pill", "plush", "#F5C6D4", -0.66, 1.19, 0.13, 0.1, 0.24, 0.06, 0, 0, -1.15);
      b.add("pill", "plush", "#F5C6D4", 0.66, 1.19, 0.13, 0.1, 0.24, 0.06, 0, 0, 1.15);
      b.add("ring", "plush", "#D9B78F", -0.5, 1.62, 0.04, 0.26, 0.26, 0.6);
      b.add("ring", "plush", "#D9B78F", 0.5, 1.62, 0.04, 0.26, 0.26, 0.6);
      break;
    }
    default:
      break;
  }
}

function hairAndHatParts(b, look, t = 0, dy = 0, cover = null) {
  const y = (v) => v + dy;
  if (look.hair) {
    // 인간 캐릭터 헤어(0~13)별 고유 3D 실루엣 — 모델은 tycoon-character-models.mjs, 아래 분기는 모델이 없을 때 대비 + 몽글 앞머리
    const hs = look.hairStyle | 0;
    const hAcc = look.accent || PALETTE.pink;
    const hairFn = charModel(`hair_${hs}`);
    // headPart: 꾸미기 머리 파츠(프로펠러 캡 등)를 씀, hood: 우비 후드·후드 파츠처럼 머리를 감쌈 — 지금은 뽀글 아프로만 본다 (12-10 뮤즈 검수)
    if (hairFn) hairFn(b, { look, hc: look.hair, acc: hAcc, y, hasHat: Boolean(look.hat), headPart: Boolean(cover?.headPart), hood: Boolean(cover?.hood), t }, CHAR_KIT);
    else b.add("head", "plush", look.hair, 0, y(1.145), -0.05, 0.665, 0.65, 0.655);
    if (hairFn) {
    } else if (hs === 0) {
      // 0: 내추럴 숏컷 — 부드러운 가르마 앞머리 + 구레나룻 + 둥근 목선 볼륨
      b.add("ball", "plush", look.hair, -0.22, y(1.4), 0.34, 0.28, 0.21, 0.22, 0, 0, 0.22);
      b.add("ball", "plush", look.hair, 0.03, y(1.44), 0.37, 0.28, 0.2, 0.22, 0, 0, -0.08);
      b.add("ball", "plush", look.hair, 0.24, y(1.39), 0.34, 0.26, 0.21, 0.22, 0, 0, -0.22);
      b.add("pill", "plush", look.hair, -0.42, y(1.16), 0.08, 0.14, 0.28, 0.16, 0, 0, 0.1);
      b.add("pill", "plush", look.hair, 0.42, y(1.16), 0.08, 0.14, 0.28, 0.16, 0, 0, -0.1);
    } else if (hs === 1) {
      // 1: 포근 단발뱅 — 턱선 단발 C컬 커튼 + 일자 풀뱅 앞머리
      b.add("ball", "plush", look.hair, 0, y(1.41), 0.38, 0.62, 0.2, 0.22);
      b.add("pill", "plush", look.hair, -0.45, y(1.06), -0.04, 0.26, 0.46, 0.32, 0, 0, -0.12);
      b.add("pill", "plush", look.hair, 0.45, y(1.06), -0.04, 0.26, 0.46, 0.32, 0, 0, 0.12);
      b.add("ball", "plush", look.hair, 0, y(0.96), -0.34, 0.62, 0.36, 0.28);
    } else if (hs === 2) {
      // 2: 롱 웨이브 — 어깨 아래 3단 풍성한 웨이브 + 여신 사이드 록
      b.add("ball", "plush", look.hair, -0.22, y(1.41), 0.34, 0.3, 0.22, 0.22, 0, 0, 0.2);
      b.add("ball", "plush", look.hair, 0.22, y(1.41), 0.34, 0.3, 0.22, 0.22, 0, 0, -0.2);
      b.add("pill", "plush", look.hair, -0.49, y(0.88), -0.1, 0.3, 0.68, 0.28);
      b.add("pill", "plush", look.hair, 0.49, y(0.88), -0.1, 0.3, 0.68, 0.28);
      b.add("ball", "plush", look.hair, 0, y(0.82), -0.36, 0.72, 0.68, 0.32);
      b.add("ball", "plush", look.hair, -0.44, y(0.64), -0.1, 0.26, 0.22, 0.26);
      b.add("ball", "plush", look.hair, 0.44, y(0.64), -0.1, 0.26, 0.22, 0.26);
    } else if (hs === 3) {
      // 3: 트윈 만두머리 — 큼직한 양갈래 경단 번 + 파스텔 머리끈
      b.add("ball", "plush", look.hair, -0.2, y(1.4), 0.35, 0.28, 0.21, 0.22, 0, 0, 0.18);
      b.add("ball", "plush", look.hair, 0.2, y(1.4), 0.35, 0.28, 0.21, 0.22, 0, 0, -0.18);
      for (const s of SIDE_PAIR) {
        b.add("ball", "plush", look.hair, s * 0.47, y(1.54), -0.04, 0.35, 0.34, 0.32);
        b.add("ring", "plush", hAcc, s * 0.41, y(1.45), -0.04, 0.24, 0.24, 0.24, 0, Math.PI / 2 - s * 0.4);
      }
    } else if (hs === 4) {
      // 4: 삐죽 숏컷 — 역동적 5개 뾰족 뿔(아호게) + 사선 앞머리
      b.add("earCat", "plush", look.hair, -0.24, y(1.41), 0.34, 0.24, 0.26, 0.16, 0, 0, -2.5);
      b.add("earCat", "plush", look.hair, 0.04, y(1.42), 0.37, 0.24, 0.28, 0.16, 0, 0, 2.9);
      b.add("earCat", "plush", look.hair, 0.26, y(1.39), 0.33, 0.22, 0.24, 0.16, 0, 0, 2.3);
      b.add("earCat", "plush", look.hair, -0.22, y(1.62), -0.04, 0.24, 0.32, 0.2, 0, 0, 0.42);
      b.add("earCat", "plush", look.hair, 0.06, y(1.67), -0.06, 0.26, 0.36, 0.22, 0, -0.1, -0.12);
      b.add("earCat", "plush", look.hair, 0.28, y(1.59), -0.08, 0.22, 0.3, 0.2, 0, 0, -0.5);
    } else if (hs === 5) {
      // 5: 코지 비니 — 니트 크림 비니 + 몽글 폼폼 + 양옆 포인트 헤어
      b.add("ball", "plush", "#EDE2D5", 0, y(1.42), -0.05, 1.26, 0.64, 1.12);
      b.add("ring", "plush", "#D8C6B4", 0, y(1.31), -0.04, 1.24, 1.06, 1.5, 0, Math.PI / 2);
      if (!look.hat) b.add("ball", "plush", PALETTE.cream, 0, y(1.76), -0.06, 0.24, 0.22, 0.24);
      b.add("ball", "plush", look.hair, -0.24, y(1.29), 0.36, 0.24, 0.18, 0.2, 0, 0, 0.2);
      b.add("ball", "plush", look.hair, 0.24, y(1.29), 0.36, 0.24, 0.18, 0.2, 0, 0, -0.2);
      b.add("pill", "plush", look.hair, -0.45, y(1.06), 0.06, 0.18, 0.34, 0.18, 0, 0, 0.14);
      b.add("pill", "plush", look.hair, 0.45, y(1.06), 0.06, 0.18, 0.34, 0.18, 0, 0, -0.14);
    } else {
      // 6: 리본 반묶음 — 긴 하프업 뒷머리 + 뒷통수 반묶음 번 + 큰 파스텔 리본 핀
      b.add("ball", "plush", look.hair, -0.22, y(1.4), 0.34, 0.28, 0.21, 0.22, 0, 0, 0.18);
      b.add("ball", "plush", look.hair, 0.22, y(1.4), 0.34, 0.28, 0.21, 0.22, 0, 0, -0.18);
      b.add("ball", "plush", look.hair, 0, y(0.86), -0.34, 0.64, 0.56, 0.28);
      b.add("pill", "plush", look.hair, -0.44, y(0.96), -0.08, 0.22, 0.48, 0.22);
      b.add("pill", "plush", look.hair, 0.44, y(0.96), -0.08, 0.22, 0.48, 0.22);
      b.add("ball", "plush", look.hair, 0, y(1.4), -0.48, 0.28, 0.24, 0.24);
      b.add("ball", "plush", hAcc, -0.14, y(1.41), -0.58, 0.2, 0.14, 0.1, 0, 0, 0.24);
      b.add("ball", "plush", hAcc, 0.14, y(1.41), -0.58, 0.2, 0.14, 0.1, 0, 0, -0.24);
      b.add("ball", "plush", PALETTE.cream, 0, y(1.41), -0.6, 0.1, 0.1, 0.08);
      b.add("ball", "plush", hAcc, 0.38, y(1.42), 0.28, 0.15, 0.11, 0.09, 0, 0, -0.3);
    }
  }
  const hat = look.hat;
  const hatFn = hat && charModel(`hat_${hat.kind}`);
  if (hatFn) {
    const cHat = _cHat;
    cHat.look = look; cHat.col = hat.color || PALETTE.lavender; cHat.band = hat.band || PALETTE.cream; cHat.y = y; cHat.species = look.species; cHat.t = t;
    hatFn(b, cHat, CHAR_KIT);
  }
  else if (hat) {
    const c = hat.color || PALETTE.lavender;
    const band = hat.band || PALETTE.cream;
    switch (hat.kind) {
      case "headset":
      case "catphone":
      case "earmuffs":
        b.add("band", "plush", band, 0, y(1.16), 0, 1.18, 1.12, 1.12);
        b.add("ball", "plush", c, -0.6, y(1.08), 0, 0.2, 0.32, 0.3);
        b.add("ball", "plush", c, 0.6, y(1.08), 0, 0.2, 0.32, 0.3);
        if (hat.kind === "catphone") {
          const rgbHex = ["#F4A9C4", "#9ED9C5", "#B8C7F5"][Math.floor(Math.max(0, t) * 1.6) % 3];
          b.add("earCat", "plush", c, -0.32, y(1.66), 0, 0.26, 0.28, 0.16, 0, 0, 0.3);
          b.add("earCat", "plush", c, 0.32, y(1.66), 0, 0.26, 0.28, 0.16, 0, 0, -0.3);
          b.add("earCat", "glow", rgbHex, -0.32, y(1.66), 0.06, 0.14, 0.16, 0.09, 0, 0, 0.3);
          b.add("earCat", "glow", rgbHex, 0.32, y(1.66), 0.06, 0.14, 0.16, 0.09, 0, 0, -0.3);
          b.add("disc", "glow", rgbHex, -0.63, y(1.08), 0, 0.16, 0.04, 0.16, 0, 0, Math.PI / 2);
          b.add("disc", "glow", rgbHex, 0.63, y(1.08), 0, 0.16, 0.04, 0.16, 0, 0, Math.PI / 2);
        }
        break;
      case "witch":
      case "santa":
      case "sleepcap":
        b.add("disc", "plush", band, 0, y(1.54), 0, 0.96, 0.08, 0.96);
        b.add("cone", "plush", c, 0, y(1.84), -0.04, 0.72, 0.64, 0.72, 0, -0.2);
        b.add("ball", "plush", band, 0, y(2.14), -0.14, 0.18, 0.18, 0.18);
        break;
      case "chefhat":
        b.add("cyl", "plush", c, 0, y(1.6), 0, 0.66, 0.3, 0.66);
        b.add("ball", "plush", c, 0, y(1.84), 0, 0.78, 0.42, 0.78);
        break;
      case "strawhat":
      case "safari":
      case "bucket":
        b.add("disc", "plush", c, 0, y(1.52), 0, 1.24, 0.06, 1.24);
        b.add("cyl", "plush", c, 0, y(1.64), 0, 0.7, 0.26, 0.7);
        b.add("cyl", "plush", band, 0, y(1.56), 0, 0.72, 0.07, 0.72);
        break;
      case "crown":
        b.add("cyl5", "plush", c, 0, y(1.62), 0, 0.46, 0.24, 0.46);
        break;
      case "flower":
        // 앞쪽 이마 라인을 따라 5송이 화관 (토끼·곰·기린 귀/뿔과 겹치지 않게 앞쪽 아치 배치)
        for (let i = 0; i < 5; i++) {
          const a = -1.1 + (i / 4) * 2.2;
          b.add("ball", "plush", i % 2 ? c : band, Math.sin(a) * 0.42, y(1.44), Math.cos(a) * 0.36 + 0.08, 0.16, 0.15, 0.15);
        }
        break;
      default: // beret, beanie, rainhood (납작 둥근 베레모 · 비니)
        b.add("ball", "plush", c, 0, y(1.52), -0.04, 1.02, 0.42, 0.96, 0, -0.14);
        b.add("ball", "plush", band, 0, y(1.74), -0.08, 0.15, 0.14, 0.15);
    }
  }
  const faceZ = look.species === "penguin" ? 0.54 : 0.505;
  const accN = look.accessory | 0;
  if (accHasModel(accN)) {
    const cFace = _cAccFace;
    cFace.look = look; cFace.y = y; cFace.faceZ = faceZ; cFace.species = look.species; cFace.t = t;
    charModel(`acc${accN}_face`)?.(b, cFace, CHAR_KIT);
  } else if (look.accessory === 1) {
    for (const s of SIDE_PAIR) {
      b.add("ring", "plush", "#5B4F61", s * 0.19, y(1.07), faceZ, 0.25, 0.25, 0.28);
      b.add("pill", "plush", "#5B4F61", s * 0.34, y(1.08), faceZ - 0.18, 0.032, 0.36, 0.032, 0, Math.PI / 2, s * 0.18);
    }
    b.add("pill", "plush", "#5B4F61", 0, y(1.08), faceZ + 0.005, 0.036, 0.11, 0.036, 0, 0, Math.PI / 2);
  } else if (look.accessory === 2) {
    for (const s of SIDE_PAIR) {
      b.add("ring", "plush", "#F2C6A0", s * 0.195, y(1.07), faceZ, 0.26, 0.22, 0.28);
      b.add("disc", "plush", "#3B3548", s * 0.195, y(1.07), faceZ + 0.004, 0.22, 0.04, 0.18, 0, Math.PI / 2);
      b.add("ball", "glow", "#FFFDF8", s * 0.195 - 0.04, y(1.1), faceZ + 0.025, 0.04, 0.03, 0.02);
      b.add("pill", "plush", "#F2C6A0", s * 0.35, y(1.08), faceZ - 0.18, 0.035, 0.36, 0.035, 0, Math.PI / 2, s * 0.18);
    }
    b.add("pill", "plush", "#F2C6A0", 0, y(1.09), faceZ + 0.005, 0.042, 0.12, 0.04, 0, 0, Math.PI / 2);
  } else if (look.accessory === 12) {
    for (const s of SIDE_PAIR) {
      const lx = s * 0.195;
      b.add("ball", "plush", "#F29BB5", lx - 0.055, y(1.1), faceZ, 0.14, 0.14, 0.06);
      b.add("ball", "plush", "#F29BB5", lx + 0.055, y(1.1), faceZ, 0.14, 0.14, 0.06);
      b.add("earCat", "plush", "#F29BB5", lx, y(1.02), faceZ, 0.22, 0.18, 0.06, 0, 0, Math.PI);
      b.add("disc", "plush", "#694158", lx, y(1.07), faceZ + 0.015, 0.18, 0.04, 0.14, 0, Math.PI / 2);
      b.add("pill", "plush", "#E6C265", s * 0.35, y(1.08), faceZ - 0.18, 0.034, 0.36, 0.034, 0, Math.PI / 2, s * 0.18);
    }
    b.add("pill", "plush", "#E6C265", 0, y(1.09), faceZ + 0.012, 0.04, 0.11, 0.04, 0, 0, Math.PI / 2);
  } else if (look.accessory === 11) {
    // 사탕 홍조 스파클: 볼에 진한 사탕빛 홍조 + 반짝이 별 (12-07, 그리는 코드가 없어 안 보이던 것)
    for (const s of SIDE_PAIR) {
      b.add("ball", "glow", "#F59BB4", s * 0.3, y(0.97), faceZ - 0.035, 0.15, 0.085, 0.05);
      b.add("star", "glow", "#FFE6A3", s * 0.43, y(1.2), faceZ - 0.05, 0.13, 0.13, 0.05, 0, 0, s * 0.3);
    }
    b.add("star", "glow", "#FFF6D8", 0.47, y(1.02), faceZ - 0.07, 0.08, 0.08, 0.04);
  } else if (look.accessory === 14) {
    const visorCol = ["#F4A9C4", "#9ED9C5", "#B8C7F5"][Math.floor(Math.max(0, t) * 1.8) % 3];
    b.add("box", "plush", "#5A4F6B", 0, y(1.1), faceZ + 0.01, 0.56, 0.16, 0.06);
    b.add("box", "glow", visorCol, 0, y(1.1), faceZ + 0.025, 0.5, 0.11, 0.05);
    b.add("band", "plush", "#5A4F6B", 0, y(1.18), 0, 1.15, 1.06, 1.08);
    b.add("earCat", "glow", visorCol, -0.34, y(1.54), 0.14, 0.24, 0.26, 0.14, 0, 0, 0.32);
    b.add("earCat", "glow", visorCol, 0.34, y(1.54), 0.14, 0.24, 0.26, 0.14, 0, 0, -0.32);
  }
}


/** 의상 껍질 실루엣 (가로·세로·깊이 배율, 세로 위치, hem: 아래로 퍼지는 원피스 껍질) */
const OUTFIT_SHAPE = {
  default: { sx: 0.67, sy: 0.56, sz: 0.67, dy: 0 },
  overalls: { sx: 0.63, sy: 0.46, sz: 0.64, dy: -0.06 },
  overalls_daily: { sx: 0.63, sy: 0.46, sz: 0.64, dy: -0.06 },
  gardener: { sx: 0.63, sy: 0.46, sz: 0.64, dy: -0.06 },
  hoodie: { sx: 0.73, sy: 0.6, sz: 0.72, dy: 0.01 },
  pajama: { sx: 0.7, sy: 0.64, sz: 0.69, dy: -0.03 },
  winter: { sx: 0.76, sy: 0.62, sz: 0.75, dy: 0 },
  christmas: { sx: 0.74, sy: 0.6, sz: 0.73, dy: 0 },
  raincoat: { sx: 0.7, sy: 0.6, sz: 0.69, dy: 0, hem: true },
  fairy: { sx: 0.64, sy: 0.5, sz: 0.64, dy: 0.03, hem: true },
  picnic: { sx: 0.65, sy: 0.52, sz: 0.65, dy: 0.02, hem: true },
  idol: { sx: 0.65, sy: 0.52, sz: 0.65, dy: 0.02, hem: true },
  chef: { sx: 0.69, sy: 0.6, sz: 0.68, dy: -0.02 },
  camping: { sx: 0.71, sy: 0.58, sz: 0.7, dy: 0 },
};

/** 의상 종류별 3D 봉제 디테일 (멜빵 끈/단추 · 후드·끈 · 세일러 V칼라 · 겨울 퍼 · 요정 꽃잎 등) */
function outfitDetailParts(b, look, bodyY, sb, pat) {
  if (look.apron || look.outfitStyle === "staff") return;
  const fz = 0.33 * sb.sz;
  const sub = look.outfitSub || PALETTE.plum;
  const acc = look.accent || PALETTE.cream;
  const tie = look.tie || PALETTE.butter;
  const hasNeckAcc = look.accessory === 3 || look.accessory === 4 || look.isBoss;
  const hasCenterPat = pat === 1 || pat === 4 || pat === 5;

  switch (look.outfitStyle) {
    case "overalls":
    case "overalls_daily":
    case "gardener":
      for (const s of SIDE_PAIR) {
        b.add("pill", "plush", sub, s * 0.14 * sb.sx, bodyY + 0.08 * sb.sy, fz - 0.025, 0.078 * sb.sx, 0.22 * sb.sy, 0.075 * sb.sz, 0, -0.18, s * 0.08);
        b.add("ball", "plush", tie, s * 0.14 * sb.sx, bodyY + 0.01 * sb.sy, fz + 0.01, 0.068, 0.068, 0.05);
      }
      if (!hasCenterPat) b.add("box", "plush", sub, 0, bodyY - 0.10 * sb.sy, fz + 0.004, 0.18 * sb.sx, 0.10 * sb.sy, 0.05);
      break;
    case "hoodie":
      b.add("ring", "plush", sub, 0, bodyY + 0.20 * sb.sy, -0.02 * sb.sz, 0.54 * sb.sx, 0.54 * sb.sz, 0.52, 0, Math.PI / 2);
      b.add("ball", "plush", sub, 0, bodyY + 0.17 * sb.sy, -0.31 * sb.sz, 0.28 * sb.sx, 0.16 * sb.sy, 0.16 * sb.sz, 0, 0.3);
      for (const s of SIDE_PAIR) {
        b.add("pill", "plush", acc, s * 0.078 * sb.sx, bodyY + 0.09 * sb.sy, fz - 0.005, 0.038, 0.15 * sb.sy, 0.038, 0, -0.15);
        b.add("ball", "plush", tie, s * 0.078 * sb.sx, bodyY + 0.015 * sb.sy, fz + 0.012, 0.048, 0.048, 0.048);
      }
      if (!hasCenterPat) b.add("ball", "plush", sub, 0, bodyY - 0.11 * sb.sy, fz + 0.005, 0.26 * sb.sx, 0.12 * sb.sy, 0.07);
      break;
    case "raincoat":
      b.add("ring", "plush", acc, 0, bodyY + 0.20 * sb.sy, 0, 0.53 * sb.sx, 0.53 * sb.sz, 0.48, 0, Math.PI / 2);
      for (const s of SIDE_PAIR) b.add("box", "plush", sub, s * 0.17 * sb.sx, bodyY - 0.11 * sb.sy, fz - 0.015, 0.11 * sb.sx, 0.08 * sb.sy, 0.05);
      if (!hasCenterPat) {
        for (const dy of [0.10, 0.0, -0.10]) b.add("ball", "plush", acc, 0, bodyY + dy * sb.sy, fz + 0.006, 0.056, 0.056, 0.04);
      }
      break;
    case "school":
    case "idol":
      for (const s of SIDE_PAIR) {
        b.add("pill", "plush", acc, s * 0.108 * sb.sx, bodyY + 0.16 * sb.sy, fz - 0.025, 0.085 * sb.sx, 0.18 * sb.sy, 0.06, 0, -0.2, s * 0.48);
      }
      if (!hasNeckAcc && !hasCenterPat) {
        b.add("ball", "plush", tie, 0, bodyY + 0.13 * sb.sy, fz - 0.005, 0.075, 0.07, 0.06);
        b.add("earCat", "plush", tie, 0, bodyY + 0.03 * sb.sy, fz, 0.11, 0.16, 0.05, 0, -0.12, Math.PI);
      }
      if (look.outfitStyle === "idol") {
        for (const s of SIDE_PAIR) b.add("ball", "plush", acc, s * 0.12 * sb.sx, bodyY - 0.06 * sb.sy, fz + 0.005, 0.058, 0.058, 0.045);
      }
      break;
    case "pajama":
    case "chef":
      for (const s of SIDE_PAIR) b.add("ball", "plush", acc, s * 0.10 * sb.sx, bodyY + 0.18 * sb.sy, fz - 0.025, 0.14 * sb.sx, 0.08 * sb.sy, 0.09);
      if (!hasCenterPat && look.outfitStyle === "chef") {
        for (const s of SIDE_PAIR) for (const dy of [0.07, -0.05]) b.add("ball", "plush", tie, s * 0.068 * sb.sx, bodyY + dy * sb.sy, fz + 0.008, 0.052, 0.052, 0.04);
      } else if (!hasCenterPat && look.outfitStyle === "pajama") {
        for (const dy of [0.09, -0.01, -0.11]) b.add("ball", "plush", acc, 0, bodyY + dy * sb.sy, fz + 0.008, 0.054, 0.054, 0.04);
        b.add("box", "plush", acc, 0.15 * sb.sx, bodyY + 0.02 * sb.sy, fz - 0.01, 0.09 * sb.sx, 0.09 * sb.sy, 0.04);
      }
      break;
    case "winter":
    case "christmas": {
      const trim = look.outfitStyle === "christmas" ? tie : acc;
      b.add("ring", "plush", trim, 0, bodyY + 0.20 * sb.sy, 0, 0.54 * sb.sx, 0.54 * sb.sz, 0.56, 0, Math.PI / 2);
      b.add("ring", "plush", trim, 0, bodyY - 0.18 * sb.sy, 0, 0.70 * sb.sx, 0.66 * sb.sz, 0.58, 0, Math.PI / 2);
      if (!hasCenterPat) {
        for (const dy of [0.06, -0.05]) b.add("pill", "plush", look.outfitStyle === "christmas" ? trim : tie, 0, bodyY + dy * sb.sy, fz + 0.008, 0.044, 0.11 * sb.sx, 0.044, 0, 0, Math.PI / 2);
      }
      break;
    }
    case "fairy":
      for (const s of [-1.3, -0.45, 0.45, 1.3]) {
        b.add("ball", "plush", acc, s * 0.12 * sb.sx, bodyY - 0.11 * sb.sy, fz - Math.abs(s) * 0.02, 0.14 * sb.sx, 0.10 * sb.sy, 0.08, 0, 0, -s * 0.18);
      }
      if (!hasCenterPat) b.add("ball", "plush", tie, 0, bodyY + 0.08 * sb.sy, fz + 0.008, 0.075, 0.075, 0.05);
      break;
    case "picnic":
      b.add("ring", "plush", tie, 0, bodyY - 0.04 * sb.sy, 0, 0.64 * sb.sx, 0.60 * sb.sz, 0.44, 0, Math.PI / 2);
      for (const s of SIDE_PAIR) b.add("ball", "plush", acc, s * 0.095 * sb.sx, bodyY + 0.18 * sb.sy, fz - 0.025, 0.13 * sb.sx, 0.075 * sb.sy, 0.08);
      break;
    case "vacation":
      for (const s of SIDE_PAIR) b.add("pill", "plush", acc, s * 0.10 * sb.sx, bodyY + 0.15 * sb.sy, fz - 0.025, 0.08 * sb.sx, 0.16 * sb.sy, 0.055, 0, -0.2, s * 0.45);
      if (!hasCenterPat) for (const dy of [0.05, -0.07]) b.add("ball", "plush", tie, 0, bodyY + dy * sb.sy, fz + 0.008, 0.054, 0.054, 0.04);
      break;
    case "camping":
      for (const s of SIDE_PAIR) b.add("box", "plush", acc, s * 0.15 * sb.sx, bodyY - 0.06 * sb.sy, fz - 0.01, 0.10 * sb.sx, 0.10 * sb.sy, 0.05);
      if (!hasNeckAcc) b.add("earCat", "plush", tie, 0, bodyY + 0.12 * sb.sy, fz, 0.18 * sb.sx, 0.13 * sb.sy, 0.06, 0, -0.15, Math.PI);
      break;
    case "halloween":
      b.add("ring", "plush", acc, 0, bodyY + 0.19 * sb.sy, 0, 0.54 * sb.sx, 0.54 * sb.sz, 0.5, 0, Math.PI / 2);
      if (!hasNeckAcc) b.add("ball", "plush", tie, 0, bodyY + 0.14 * sb.sy, fz, 0.075, 0.075, 0.05);
      break;
    default:
      break;
  }
  outfitSilhouettePart(b, look, bodyY, sb, fz, hasNeckAcc);
}

/**
 * 옷마다 한 벌에 하나씩 더하는 실루엣 부품 (제미나이 제안표, 노션 「기존 옷 16벌 옷감 무늬 보완」 12-08).
 * 이미 같은 역할의 3D 부품이 있는 옷(후드·잠옷 깃·캠핑 반다나·교복 넥타이·크리스마스 퍼 깃)은 더하지 않는다.
 */
function outfitSilhouettePart(b, look, bodyY, sb, fz, hasNeckAcc) {
  const sub = look.outfitSub || PALETTE.plum;
  const acc = look.accent || PALETTE.cream;
  const tie = look.tie || PALETTE.butter;
  const bz = -fz;
  switch (look.outfitStyle) {
    case "overalls": // 등 뒤 X 멜빵 교차 버클
      b.add("box", "plush", tie, 0, bodyY + 0.06 * sb.sy, bz - 0.01, 0.11 * sb.sx, 0.09 * sb.sy, 0.04, 0, 0.18, Math.PI / 4);
      break;
    case "overalls_daily": // 오른쪽 가슴 명찰
      b.add("box", "plush", acc, 0.13 * sb.sx, bodyY + 0.13 * sb.sy, fz - 0.02, 0.1 * sb.sx, 0.06 * sb.sy, 0.03, 0, -0.18);
      break;
    case "fairy": // 등 위 반짝 별 브로치
      b.add("star", "plush", tie, 0, bodyY + 0.1 * sb.sy, bz - 0.02, 0.13, 0.13, 0.06, Math.PI);
      break;
    case "picnic": // 목 앞 나비 리본
      if (!hasNeckAcc) for (const s of SIDE_PAIR) b.add("ball", "plush", tie, s * 0.045, bodyY + 0.17 * sb.sy, fz - 0.01, 0.08, 0.06, 0.04, 0, 0, s * 0.35);
      break;
    case "vacation": // 등 뒤 세일러 뒷깃
      b.add("box", "plush", acc, 0, bodyY + 0.12 * sb.sy, bz - 0.02, 0.34 * sb.sx, 0.15 * sb.sy, 0.035, 0, -0.22);
      break;
    case "raincoat": // 목 뒤 접힌 우비 모자
      b.add("dome", "plush", look.outfit, 0, bodyY + 0.16 * sb.sy, bz - 0.03, 0.3 * sb.sx, 0.18 * sb.sy, 0.16, 0, -1.2);
      break;
    case "winter": // 목도리 앞 끝자락
      if (!hasNeckAcc) b.add("pill", "plush", look.accent || PALETTE.cream, 0.1 * sb.sx, bodyY + 0.04 * sb.sy, fz + 0.02, 0.09, 0.22 * sb.sy, 0.06, 0, -0.12, 0.12);
      break;
    case "chef": // 목 앞 네커치프 매듭
      if (!hasNeckAcc) b.add("ball", "plush", acc, 0, bodyY + 0.16 * sb.sy, fz - 0.01, 0.09, 0.08, 0.06);
      break;
    case "gardener": // 등 뒤 앞치마 허리 매듭
      b.add("ball", "plush", sub, 0, bodyY - 0.06 * sb.sy, bz - 0.02, 0.1, 0.08, 0.06);
      break;
    case "idol": // 한쪽 어깨 별 견장
      b.add("star", "plush", acc, -0.22 * sb.sx, bodyY + 0.17 * sb.sy, 0.05, 0.12, 0.12, 0.05, 0.4, -0.5);
      break;
    case "halloween": // 가슴 위 호박 핀
      b.add("ball", "plush", acc, 0.13 * sb.sx, bodyY + 0.1 * sb.sy, fz - 0.005, 0.08, 0.07, 0.05);
      break;
    default:
      break;
  }
}

/** 종별 봉제인형 꼬리 (곡선 꼬리 · 호랑이 줄무늬 · 다람쥐 복슬 꼬리 · 돌고래 꼬리지느러미) */
function tailParts(b, look, bodyY, sb, tailWag) {
  const f = look.fur;
  const tz = sb.tailZ;
  switch (look.species) {
    case "cat":
      b.add("tailCurve", "plush", f, 0, bodyY - 0.10, tz, 0.95, 0.95, 0.95, tailWag * 1.4, -0.05, tailWag * 0.7);
      break;
    case "tiger":
      // 여우(내부 키 tiger): 굵고 복슬한 꼬리 + 흰 꼬리 끝 (예전 호랑이 줄무늬 링은 여우처럼 보여 혼란)
      b.add("tailCurve", "plush", f, 0, bodyY - 0.10, tz, 1.45, 1.05, 1.45, tailWag * 1.3, -0.05, tailWag * 0.6);
      b.add("ball", "plush", f, 0, bodyY + 0.06, tz - 0.42, 0.3, 0.3, 0.3, tailWag * 1.1);
      b.add("ball", "plush", PALETTE.white, 0, bodyY + 0.26, tz - 0.52, 0.22, 0.22, 0.22, tailWag * 1.1);
      break;
    case "dog":
      b.add("tailCurve", "plush", f, 0, bodyY - 0.06, tz, 1.10, 0.62, 0.85, tailWag * 2.1, -0.1, tailWag * 1.1);
      break;
    case "bunny":
    case "bear":
      b.add("ball", "plush", look.species === "bunny" ? PALETTE.white : f, 0, bodyY - 0.09, tz - 0.02, 0.24, 0.23, 0.24, tailWag);
      break;
    case "sheep":
      // 양: 등 뒤 양털 뭉치 + 동그란 꼬리
      // 몸통을 한 바퀴 두르는 양털 (목 둘레 + 허리 둘레) + 동그란 꼬리
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.add("ball", "plush", "#FFF9EE", Math.sin(a) * 0.3, bodyY + 0.2, Math.cos(a) * 0.3, 0.3, 0.24, 0.3);
        b.add("ball", "plush", "#FFF9EE", Math.sin(a + 0.4) * 0.34, bodyY - 0.02, Math.cos(a + 0.4) * 0.34, 0.32, 0.28, 0.32);
      }
      b.add("ball", "plush", "#FFF9EE", 0, bodyY - 0.1, tz - 0.08, 0.28, 0.26, 0.28, tailWag);
      break;
    case "squirrel":
      b.add("ball", "plush", f, 0, bodyY + 0.14, tz - 0.11, 0.40, 0.58, 0.36, tailWag, -0.3);
      b.add("ball", "plush", "#EDD0B2", 0, bodyY + 0.48, tz - 0.18, 0.33, 0.36, 0.30, tailWag);
      break;
    case "mouse":
      b.add("tailCurve", "plush", "#EBBAC6", 0, bodyY - 0.12, tz, 0.55, 0.85, 0.88, tailWag * 1.6, -0.32, tailWag * 0.6);
      break;
    case "giraffe":
      b.add("tailCurve", "plush", f, 0, bodyY - 0.06, tz, 0.58, 0.72, 0.72, tailWag * 1.2, -1.05);
      b.add("ball", "plush", "#7C5A3C", 0, bodyY - 0.24, tz - 0.38, 0.14, 0.16, 0.14, tailWag);
      break;
    case "penguin":
      b.add("earCat", "plush", f, 0, bodyY - 0.12, tz - 0.02, 0.26, 0.28, 0.20, tailWag, -1.15);
      break;
    case "dolphin":
      b.add("pill", "plush", f, 0, bodyY - 0.08, tz - 0.08, 0.18, 0.34, 0.18, tailWag, -0.95);
      b.add("earCat", "plush", f, -0.12, bodyY - 0.04, tz - 0.28, 0.22, 0.24, 0.12, tailWag + 0.45, -1.35);
      b.add("earCat", "plush", f, 0.12, bodyY - 0.04, tz - 0.28, 0.22, 0.24, 0.12, tailWag - 0.45, -1.35);
      break;
    default:
      break;
  }
}

// 캐릭터 작업대 전용: 붙여 넣은 새 부위 코드를 잠깐 끼워 그린다 (게임에선 늘 비어 있다)
const CHARACTER_MODEL_OVERRIDES = new Map();
export function setCharacterModelOverrides(models) {
  CHARACTER_MODEL_OVERRIDES.clear();
  ACC_HAS_MODEL.clear();
  for (const [id, fn] of Object.entries(models || {})) if (typeof fn === "function") CHARACTER_MODEL_OVERRIDES.set(id, fn);
}
const charModel = (id) => (CHARACTER_MODEL_OVERRIDES.size && CHARACTER_MODEL_OVERRIDES.get(id)) || CHARACTER_MODELS[id];
// 소품(21차): acc<n>_face(머리 기준) · acc<n>_body(몸 기준) · acc<n>_hand(손 기준) 중 하나라도 있으면 그 소품은 옛 코드 전체를 건너뛴다
const ACC_PHASES = ["face", "body", "hand"];
// 소품 번호마다 한 번만 찾는다 (캐릭터마다 세 번씩 문자열 3개를 만들어 찾던 것). 모델을 바꿔 끼우면(setCharacterModelOverrides) 비운다
const ACC_HAS_MODEL = new Map();
const accHasModel = (n) => {
  if (!(n > 0)) return false;
  let has = ACC_HAS_MODEL.get(n);
  if (has === undefined) { has = ACC_PHASES.some((ph) => charModel(`acc${n}_${ph}`)); ACC_HAS_MODEL.set(n, Boolean(has)); }
  return Boolean(has);
};
/** 캐릭터 부위 기본 모델 (CHARACTER_MODELS 에 같은 id 가 없을 때). 제미나이 의뢰서의 「지금 코드」 */
const CHAR_KIT = Object.freeze({ PALETTE });
const BODY_MATS = Object.freeze(Array.from({ length: BODY_PATTERN_COUNT }, (_, i) => `body_p${i}`));
function defaultTorso(b, c) {
  const { sb } = c;
  b.add("body", c.bodyMat, c.look.fur, 0, c.bodyY, 0, 0.56 * sb.sx, 0.62 * sb.sy, 0.56 * sb.sz, 0, 0, 0, c.pick);
}
function defaultFeet(b, c) {
  const { sb, pawCol } = c;
  if (c.sitting) {
    const sitRx = -1.32;
    const fz = 0.30 * sb.sz;
    for (const side of SIDE_PAIR) {
      b.add("foot", "paw", pawCol, side * sb.footX, 0.24, fz, 0.24, 0.24, 0.28, 0, sitRx);
      if (c.hasPawPad) b.add("sole", "paw_pad", pawCol, side * sb.footX, 0.24 - 0.0145, fz + 0.0566, 0.195, 0.23, 1, 0, Math.PI / 2 + sitRx);
    }
  } else {
    b.add("foot", "paw", pawCol, -sb.footX, 0.06 + c.stepYL, c.stepZ + 0.05, 0.24, 0.24, 0.28, 0, -c.toeTilt);
    b.add("foot", "paw", pawCol, sb.footX, 0.06 + c.stepYR, -c.stepZ + 0.05, 0.24, 0.24, 0.28, 0, c.toeTilt);
  }
}
function defaultArm(b, c) {
  const { side, sw, az, tilt, sx, sy, sitting } = c, half = 0.15;
  // 소매 (옷 색, 어깨에서 비스듬히 내려옴) — 손은 소매 끝에 정확히 겹쳐 붙인다
  b.add("pill", "plush", c.look.outfit, sx, sy, az, 0.19, 0.27, 0.19, 0, sw, tilt);
  // 소매 끝 = 중심에서 (0, −half) 를 z 축 tilt 만큼 돌린 뒤 x 축 sw 스윙 반영
  const ex = sx + Math.sin(tilt) * half, ey = sy - Math.cos(tilt) * half * Math.cos(sw), ez = az + Math.sin(sw) * half;
  const sitLift = sitting ? 0.06 : 0;
  b.add("hand", "paw", c.look.fur, ex, ey - 0.04 + sitLift, ez + 0.02 + (sitting ? 0.1 : 0), 0.19, 0.19, 0.19, 0, sw * 0.6, tilt * 0.5);
  const out = c.out || {};
  out.hx = ex + side * 0.03; out.hy = ey - 0.04 + sitLift; out.hz = ez + 0.1 + (sitting ? 0.1 : 0);
  return out;
}

/** 눈 깜빡임(2.6~4.7초 간격, 0.14초 동안). 감은 눈 표정은 깜빡이지 않는다 */
function charBlinking(t, lookSeed, look) {
  const blinkPeriod = 2.6 + (lookSeed % 2.1);
  const blinkPhase = ((t + lookSeed) % blinkPeriod + blinkPeriod) % blinkPeriod;
  return blinkPhase < 0.14 && !CLOSED_EYE_EXPRESSIONS.has(look.expression);
}

/**
 * 앉은 캐릭터 조각 기억 (2026-12-11 성능 점검 4-1). 앉은 손님은 자리·방향·옷이 그대로인데도 매 프레임 조각 60여 개의
 * 변환 행렬을 다시 계산했다(후반 매장에서 렌더 JS 의 대부분). 한 번 그린 조각(행렬·색·옷감 칸·클릭 대상)을 적어 두고
 * 같은 조건이면 그대로 다시 넣는다. 앉은 자세에서 시간에 따라 움직이는 것은 꼬리 살랑(±0.06rad)·귀 흔들림(±0.008)·
 * 헤드셋 불빛 색뿐이라 seatedRefreshSec 초에 한 번(캐릭터마다 엇갈리게)만 새로 계산한다. 화면에서 작게 보일수록 드물게:
 * 꼬리 끝이 한 번에 옮겨 가는 거리가 어느 줌에서도 0.2px 아래다 (기본 폰 줌 15px/유닛에서 0.2초 = 0.15px).
 * 눈 깜빡임·자리·방향·크기·줌 단계(LOD)가 바뀌면 그 프레임에 바로 다시 계산한다. 걷는 캐릭터는 늘 매 프레임.
 * 기억은 렌더러가 가진 WeakMap(손님 객체 → 기억)에만 둔다 — state 에는 쓰지 않는다.
 */
export const SEATED_REFRESH = Object.freeze({ far: 0.2, mid: 0.1, near: 0.05, midPx: 24 });
/** 화면에서 1유닛이 pxPerUnit 픽셀일 때 앉은 캐릭터를 몇 초마다 새로 계산하나 */
export function seatedRefreshSec(pxPerUnit) {
  return pxPerUnit >= CHAR_HI_PX_PER_UNIT ? SEATED_REFRESH.near : pxPerUnit >= SEATED_REFRESH.midPx ? SEATED_REFRESH.mid : SEATED_REFRESH.far;
}
const CHAR_REC_START = 96;
let charRecSeq = 0;
function newCharRecord() {
  return {
    b: null, gen: -1, n: 0, cap: CHAR_REC_START, phase: (charRecSeq++ % 8) / 8, at: 0, parts: [], picks: [],
    m: new Float32Array(CHAR_REC_START * 16), c: new Float32Array(CHAR_REC_START * 3), f: new Float32Array(CHAR_REC_START),
    look: null, x: 0, z: 0, yaw: 0, scale: 0, y: 0, hi: false, far: false, blink: false, pick: null,
  };
}
function growCharRecord(rec) {
  const cap = rec.cap * 2;
  const m = new Float32Array(cap * 16), c = new Float32Array(cap * 3), f = new Float32Array(cap);
  m.set(rec.m); c.set(rec.c); f.set(rec.f);
  rec.m = m; rec.c = c; rec.f = f; rec.cap = cap;
}
const _seatOpts = { pick: null, scale: 1, blinkSeed: 0, y: 0 };
// 부위 모델에 넘기는 정보 묶음: 캐릭터·부위마다 새 객체를 만들지 않고 이 칸들을 돌려쓴다 (12-11 성능 점검 4-6).
// 모델 함수는 받은 묶음을 그 자리에서 읽기만 한다 (붙잡아 두지 않는다)
const _cTorso = { look: null, sb: null, bodyY: 0, bodyMat: "", pick: null, sitting: false, walking: false, t: 0 };
const _cOutfit = { look: null, sb: null, bodyY: 0, shape: null, shell: null, fz: 0, sub: "", acc: "", tie: "", hasNeckAcc: false, hasCenterPat: false, t: 0 };
const _cAccBody = { look: null, sb: null, bodyY: 0, fz: 0, sitting: false, walking: false, t: 0 };
const _cFeet = { look: null, sb: null, pawCol: "", sitting: false, walking: false, stepZ: 0, stepYL: 0, stepYR: 0, toeTilt: 0, hasPawPad: false };
const _cArm = { look: null, sb: null, side: 0, sw: 0, az: 0, tilt: 0, sx: 0, sy: 0, sitting: false, walking: false, out: { hx: 0, hy: 0, hz: 0 } };
const _cAccHand = { look: null, side: 0, hx: 0, hy: 0, hz: 0, sitting: false, walking: false, t: 0 };
const _cTail = { look: null, sb: null, bodyY: 0, f: "", tz: 0, tailWag: 0 };
const _cEar = { look: null, f: "", inner: "", hood: false };
const _cHat = { look: null, col: "", band: "", y: 0, species: "", t: 0 };
const _cAccFace = { look: null, y: 0, faceZ: 0, species: "", t: 0 };
function addSeatedCharacter(b, cache, owner, look, x, z, yaw, pose, t, scale, blinkSeed, y = 0, pick = null) {
  let rec = cache.get(owner);
  if (!rec) { rec = newCharRecord(); cache.set(owner, rec); }
  const blink = charBlinking(t, blinkSeed, look);
  const age = t - rec.at; // 시계가 거꾸로 가도(음수) 새로 계산한다
  if (rec.b === b && rec.gen === b.gen && age >= 0 && age < b.seatedEvery && rec.look === look && rec.x === x && rec.z === z && rec.yaw === yaw
    && rec.scale === scale && rec.y === y && rec.hi === b.charHi && rec.far === b.charFar && rec.blink === blink && rec.pick === pick) {
    b.replay(rec);
    return;
  }
  // 처음 기억할 때만 시각을 캐릭터마다 엇갈리게 당겨 둔다 — 같은 프레임에 한꺼번에 새로 계산하지 않게
  rec.at = rec.b === null ? t - rec.phase * b.seatedEvery : t;
  rec.b = b; rec.gen = b.gen; rec.look = look; rec.x = x; rec.z = z; rec.yaw = yaw; rec.scale = scale; rec.y = y; rec.hi = b.charHi; rec.far = b.charFar; rec.blink = blink; rec.pick = pick;
  rec.n = 0;
  _seatOpts.pick = pick; _seatOpts.scale = scale; _seatOpts.blinkSeed = blinkSeed; _seatOpts.y = y;
  b.rec = rec;
  addCharacter(b, look, x, z, yaw, pose, t, _seatOpts);
  b.rec = null;
  if (rec.parts.length > rec.n) { rec.parts.length = rec.n; rec.picks.length = rec.n; } // 조각이 줄었으면 꼬리를 자른다 (사라진 대상을 붙잡지 않게)
}

/**
 * 1.5~2등신 봉제인형 캐릭터 한 명을 배치 b 에 추가. pose: walk | idle | sit, tool: broom | tray | null
 */
function addCharacter(b, look, x, z, yaw, pose, t, opts = {}) {
  const scale = opts.scale ?? 1;
  const walking = pose === "walk";
  const sitting = pose === "sit";
  const walkPhase = t * 11.0;
  const bounce = walking ? Math.abs(Math.sin(walkPhase)) * 0.16 : sitting ? 0.26 : Math.sin(t * 2.6) * 0.022;
  // 스쿼시 & 스트레치 (걷기 보폭 탄성 + 대기 호흡)
  const breath = Math.sin(t * 2.6);
  const bodySy = walking ? 1 + Math.sin(walkPhase * 2) * 0.075 : sitting ? 1 : 1 + breath * 0.028;
  const bodySx = 1 / Math.sqrt(bodySy);
  const waddle = walking ? Math.sin(walkPhase) * 0.075 : 0;

  itemZone(b, opts, null); // 아이템만 그릴 땐 그림자·몸부터 버린다
  // 부드러운 원형 그라데이션 바닥 그림자
  if (!opts.noShadow) {
    b.parent = null;
    const s = (1.16 - bounce * 0.7) * scale;
    b.add("plane", "shade", "#FFFFFF", x, 0.015, z, s, 1, s * 0.92);
  }
  compose(_root, x, bounce + (opts.y || 0), z, scale * bodySx, scale * bodySy, scale * bodySx, yaw, 0, waddle);
  b.parent = _root;
  b.charLod = true;
  const pick = opts.pick || null;
  const cosmeticParts = opts.cosmeticParts || look.cosmeticParts || null;
  const f = look.fur;
  const shoe = look.shoe || "#A592BE";
  const sb = SPECIES_BODY[look.species] || SPECIES_BODY.bunny;

  // 1) 종별 체형 실루엣 + 속몸통(동물 털) + 별도 3D 의상 껍질(무늬 UV) + 의상별 3D 디테일 + 목 소품
  const bodyY = sitting ? 0.44 : 0.42;
  const pat = Math.max(0, Math.min(BODY_PATTERN_COUNT - 1, look.pattern || 0));
  const cTorso = _cTorso;
  cTorso.look = look; cTorso.sb = sb; cTorso.bodyY = bodyY; cTorso.bodyMat = BODY_MATS[pat]; cTorso.pick = pick; cTorso.sitting = sitting; cTorso.walking = walking; cTorso.t = t;
  (charModel("char_torso") || defaultTorso)(b, cTorso, CHAR_KIT);
  // 의상마다 껍질 실루엣을 다르게 — 멜빵은 짧고 몸에 붙게, 후드·방한복은 넉넉하게, 잠옷·우비는 길게, 치마형은 아래로 퍼지게
  // (뮤즈 재검수 12-06: 옷 4종의 몸통 실루엣이 같고 색·무늬만 바뀜)
  const shape = OUTFIT_SHAPE[look.outfitStyle] || OUTFIT_SHAPE.default;
  b.fabric = outfitFabricIndex(look.outfitStyle);
  // 치마형(hem)은 껍질과 자락이 한 조각인 원피스 껍질 — 무늬가 위아래로 끊기지 않는다
  const shell = (sh, hex = look.outfit) => b.add(sh.hem ? "outfitDress" : "outfitShell", `shell_p${pat}`, hex, 0, bodyY + (sh.dy - 0.015) * sb.sy, 0, sh.sx * sb.sx, sh.sy * sb.sy, sh.sz * sb.sz, 0, 0, 0, pick);
  // VIP 제복(소품 15)은 옷 전체를 덮는 재킷이라 옷 장식(멜빵 끈·후드 등)이 재킷 밖으로 뚫고 나오지 않게 껍질만 (클릭 판정용)
  const vipCoat = ((look.accessory | 0) === 15 && accHasModel(15)) || hasHanbokTop(cosmeticParts); // 설빔 저고리도 몸판을 덮어 멜빵이 뚫고 나왔다 (12-09)
  const suitSleeve = vipCoat ? null : fullSuitSleeve(cosmeticParts);
  const outfitFn = !look.apron && !vipCoat && !suitSleeve && charModel(`outfit_${look.outfitStyle}`);
  itemZone(b, opts, "outfit");
  // 의상 방식으로 다시 그린 기본 옷(plainCloth)은 짠 옷감 무늬 없이 매트 단색 (12-10 사용자 「기본옷 느낌이 너무 달라」). 고른 몸 무늬는 그대로
  if (outfitFn?.plainCloth) b.fabric = -1;
  if (suitSleeve) {
    shell({ sx: 0.6, sy: 0.5, sz: 0.6, dy: 0.04 }); // 클릭 판정용 껍질만, 겉옷 안쪽 크기
  } else if (vipCoat) {
    shell(shape);
  } else if (outfitFn) {
    const hasNeckAcc = look.accessory === 3 || look.accessory === 4 || look.isBoss;
    const hasCenterPat = pat === 1 || pat === 4 || pat === 5;
    const cOutfit = _cOutfit;
    cOutfit.look = look; cOutfit.sb = sb; cOutfit.bodyY = bodyY; cOutfit.shape = shape; cOutfit.shell = shell; cOutfit.fz = 0.33 * sb.sz;
    cOutfit.sub = look.outfitSub || PALETTE.plum; cOutfit.acc = look.accent || PALETTE.cream; cOutfit.tie = look.tie || PALETTE.butter;
    cOutfit.hasNeckAcc = hasNeckAcc; cOutfit.hasCenterPat = hasCenterPat; cOutfit.t = t;
    outfitFn(b, cOutfit, CHAR_KIT);
  } else {
    shell(shape);
    if (!look.apron) b.add("ring", "plush", look.accent || PALETTE.cream, 0, bodyY + 0.175 * sb.sy, 0, 0.52 * sb.sx, 0.52 * sb.sz, 0.36, 0, Math.PI / 2);
    outfitDetailParts(b, look, bodyY, sb, pat);
  }
  if (look.apron) {
    // 사장님·서빙 고양이 앞치마
    b.add("box", "plush", look.apron, 0, bodyY - 0.04, 0.335 * sb.sz, 0.4 * sb.sx, 0.4 * sb.sy, 0.06, 0, -0.14);
    b.add("box", "plush", PALETTE.white, 0.07 * sb.sx, bodyY - 0.11, 0.37 * sb.sz, 0.15, 0.11, 0.03, 0, -0.14);
    b.add("ball", "plush", PALETTE.butter, -0.11 * sb.sx, bodyY + 0.08, 0.35 * sb.sz, 0.09, 0.09, 0.05);
  }
  // 목도리 · 나비넥타이 · 배낭 · 요정 날개 소품
  itemZone(b, opts, "acc");
  const accN = look.accessory | 0;
  const accNew = accHasModel(accN);
  if (accNew) {
    const cAcc = _cAccBody;
    cAcc.look = look; cAcc.sb = sb; cAcc.bodyY = bodyY; cAcc.fz = 0.33 * sb.sz; cAcc.sitting = sitting; cAcc.walking = walking; cAcc.t = t;
    charModel(`acc${accN}_body`)?.(b, cAcc, CHAR_KIT);
  }
  if (look.accessory === 3 && !accNew) {
    // 포근 겨울 목도리: 분홍 옷·토끼 위에서도 보이게 벽돌빛 니트 + 크림 줄무늬 (12-07)
    b.add("ring", "plush", "#C9705F", 0, bodyY + 0.23 * sb.sy, 0, 0.62 * sb.sx, 0.62 * sb.sz, 0.66, 0, Math.PI / 2);
    b.add("ring", "plush", PALETTE.cream, 0, bodyY + 0.23 * sb.sy, 0, 0.635 * sb.sx, 0.635 * sb.sz, 0.18, 0, Math.PI / 2);
    b.add("pill", "plush", "#C9705F", 0.18 * sb.sx, bodyY + 0.05 * sb.sy, 0.33 * sb.sz, 0.17, 0.32, 0.12, 0, -0.15, 0.15);
    b.add("box", "plush", PALETTE.cream, 0.2 * sb.sx, bodyY - 0.1 * sb.sy, 0.35 * sb.sz, 0.15, 0.05, 0.1, 0, -0.15, 0.15);
  } else if ((look.accessory === 4 && !accNew) || (look.isBoss && !(accNew && accN === 4))) {
    // 나비넥타이를 고르면 사장님 기본 분홍 리본보다 크고 의상 포인트 색으로 (12-07: 장착해도 차이가 없던 것)
    const chosen = look.accessory === 4;
    const bow = chosen ? (look.tie || PALETTE.butter) : PALETTE.pink;
    const k = chosen ? 1.35 : 1;
    b.add("ball", "plush", bow, -0.09 * k, bodyY + 0.19 * sb.sy, 0.32 * sb.sz, 0.14 * k, 0.1 * k, 0.08, 0, 0, 0.2);
    b.add("ball", "plush", bow, 0.09 * k, bodyY + 0.19 * sb.sy, 0.32 * sb.sz, 0.14 * k, 0.1 * k, 0.08, 0, 0, -0.2);
    b.add("ball", "plush", chosen ? "#5A4F6B" : PALETTE.cream, 0, bodyY + 0.19 * sb.sy, 0.34 * sb.sz, 0.08, 0.08, 0.07);
  }
  if (accNew) {
  } else if (look.accessory === 5) {
    // 피크닉 가방·카메라: 등엔 버들 바구니 가방, 가슴엔 끈에 매단 카메라 (12-07: 배낭과 똑같던 것)
    b.add("box", "plush", "#E3B878", 0, bodyY + 0.0, -0.37 * sb.sz, 0.36, 0.3, 0.2);
    b.add("box", "plush", "#C99A5B", 0, bodyY + 0.1, -0.38 * sb.sz, 0.38, 0.05, 0.22);
    // 카메라 끈: 수평 목걸이 대신 어깨에서 사선으로 메는 크로스 끈 (제미나이 검수 12-08)
    b.add("ring", "plush", "#7C6A8A", 0, bodyY + 0.1 * sb.sy, 0, 0.66 * sb.sx, 0.62 * sb.sz, 0.12, 0, Math.PI / 2, 0.24);
    b.add("box", "plush", "#5A4F6B", 0.1 * sb.sx, bodyY - 0.04 * sb.sy, 0.37 * sb.sz + 0.02, 0.24, 0.16, 0.1, 0, -0.14);
    b.add("cyl", "plush", "#D9DFEA", 0.1 * sb.sx, bodyY - 0.045 * sb.sy, 0.43 * sb.sz + 0.02, 0.11, 0.06, 0.11, Math.PI / 2 - 0.14);
    b.add("ball", "glow", "#FFFDF8", 0.06 * sb.sx, bodyY + 0.02 * sb.sy, 0.42 * sb.sz + 0.02, 0.03, 0.03, 0.02);
  } else if (look.accessory === 6) {
    b.add("ball", "plush", "#D8A888", 0, bodyY + 0.02, -0.37 * sb.sz, 0.36, 0.38, 0.22);
  } else if (look.accessory === 8) {
    // 뱀파이어 망토: 등을 덮는 보라 망토 + 붉은 안감 세운 깃 (호박 바구니는 손에 든다)
    // 방한복처럼 두꺼운 옷(껍질 깊이 ~0.39) 안으로 파묻히지 않게 등 뒤로 더 띄운다 (제미나이 검수 12-08)
    b.add("ball", "plush", "#4A3E59", 0, bodyY - 0.02, -0.40 * sb.sz - 0.03, 0.74 * sb.sx, 0.6 * sb.sy, 0.16);
    b.add("ball", "plush", "#9C4257", 0, bodyY + 0.02, -0.37 * sb.sz - 0.02, 0.6 * sb.sx, 0.48 * sb.sy, 0.1);
    for (const s of SIDE_PAIR) {
      b.add("earCat", "plush", "#9C4257", s * 0.3 * sb.sx, bodyY + 0.36 * sb.sy, 0.02, 0.28, 0.34, 0.07, -0.15, s * 0.5, -s * 0.45);
      b.add("pill", "plush", "#4A3E59", s * 0.36 * sb.sx, bodyY + 0.02 * sb.sy, 0.04, 0.1, 0.42 * sb.sy, 0.1, 0, 0, s * 0.12);
    }
  } else if (look.accessory === 10) {
    b.add("ball", "plush", "#E8F4FA", -0.34 * sb.sx, bodyY + 0.14, -0.33 * sb.sz, 0.3, 0.22, 0.08, 0.35, 0, 0.3);
    b.add("ball", "plush", "#E8F4FA", 0.34 * sb.sx, bodyY + 0.14, -0.33 * sb.sz, 0.3, 0.22, 0.08, -0.35, 0, -0.3);
  } else if (look.accessory === 13) {
    b.add("box", "plush", "#F7E3A8", 0, bodyY - 0.03 * sb.sy, 0.33 * sb.sz, 0.38 * sb.sx, 0.38 * sb.sy, 0.07, 0, -0.14);
    for (const s of SIDE_PAIR) b.add("pill", "plush", "#E6C265", s * 0.13 * sb.sx, bodyY + 0.12 * sb.sy, 0.31 * sb.sz, 0.065, 0.22 * sb.sy, 0.055);
    b.add("box", "plush", "#E6C265", 0, bodyY - 0.11 * sb.sy, 0.36 * sb.sz, 0.22 * sb.sx, 0.11 * sb.sy, 0.04, 0, -0.14);
    for (const dy of [0.1, 0.0]) b.add("ball", "glow", "#FFF3C4", 0, bodyY + dy * sb.sy, 0.37 * sb.sz, 0.055, 0.055, 0.04);
  } else if (look.accessory === 15) {
    for (const s of SIDE_PAIR) {
      b.add("box", "plush", "#4A3E59", s * 0.13 * sb.sx, bodyY + 0.04 * sb.sy, 0.31 * sb.sz, 0.14 * sb.sx, 0.34 * sb.sy, 0.07, 0, -0.12);
      b.add("pill", "plush", "#E6C265", s * 0.24 * sb.sx, bodyY + 0.22 * sb.sy, 0.02, 0.07, 0.14 * sb.sx, 0.08, 0, 0, s * 1.15);
      for (const dy of [0.1, -0.02]) b.add("ball", "plush", "#F7D478", s * 0.09 * sb.sx, bodyY + dy * sb.sy, 0.355 * sb.sz, 0.048, 0.048, 0.04);
    }
    b.add("pill", "plush", "#DB7A8C", 0.04 * sb.sx, bodyY + 0.04 * sb.sy, 0.33 * sb.sz, 0.07, 0.42 * sb.sy, 0.05, 0, -0.14, 0.38);
  }
  itemZone(b, opts, "parts");
  if (cosmeticParts?.length) drawCosmeticPartsBody(b, cosmeticParts, look, bodyY, sb, t);
  itemZone(b, opts, null);

  // 2) 봉제 발 (앉은 자세 젤리 발바닥 패드 포함) & 팔 (옷소매 + 털색 벙어리장갑 손)
  const stepZ = walking ? Math.sin(walkPhase) * 0.17 : 0;
  const stepYL = walking ? Math.max(0, Math.sin(walkPhase)) * 0.07 : 0;
  const stepYR = walking ? Math.max(0, -Math.sin(walkPhase)) * 0.07 : 0;
  const toeTilt = walking ? Math.sin(walkPhase) * 0.22 : 0;
  const pawCol = look.species === "human" ? shoe : look.species === "penguin" ? "#F0B26A" : f;
  const hasPawPad = look.species !== "human" && look.species !== "penguin" && look.species !== "dolphin";
  const cFeet = _cFeet;
  cFeet.look = look; cFeet.sb = sb; cFeet.pawCol = pawCol; cFeet.sitting = sitting; cFeet.walking = walking;
  cFeet.stepZ = stepZ; cFeet.stepYL = stepYL; cFeet.stepYR = stepYR; cFeet.toeTilt = toeTilt; cFeet.hasPawPad = hasPawPad;
  (charModel("char_feet") || defaultFeet)(b, cFeet, CHAR_KIT);
  const armLookVip = vipCoat ? { ...look, outfit: (look.accessory | 0) === 15 && accHasModel(15) ? "#4A3E59" : HANBOK_SLEEVE } : suitSleeve ? { ...look, outfit: suitSleeve } : null; // VIP 제복·설빔 저고리·크리스마스 옷 소매도 겉옷 색 (드문 경우만 새 객체)
  const armSwing = walking ? Math.sin(walkPhase) * 0.54 : sitting ? -0.75 : Math.sin(t * 2.6) * 0.05;
  for (const side of SIDE_PAIR) {
    const sw = side < 0 ? armSwing : -armSwing;
    const az = walking ? -side * stepZ * 0.45 : 0.04;
    // 소매 (옷 색, 어깨에서 비스듬히 내려옴) — 손은 소매 끝에 정확히 겹쳐 붙인다
    const tilt = side * 0.42;
    const sx = side * sb.armX, sy = bodyY + 0.08 * sb.sy;
    const cArm = _cArm;
    cArm.look = armLookVip || look; cArm.sb = sb; cArm.side = side; cArm.sw = sw; cArm.az = az; cArm.tilt = tilt; cArm.sx = sx; cArm.sy = sy; cArm.sitting = sitting; cArm.walking = walking;
    // 손 위치는 cArm.out 칸에 적어 돌려준다 (팔마다 새 객체를 만들지 않는다). out 을 안 쓰는 옛 모델이 새 객체를 돌려줘도 된다
    const { hx, hy, hz } = (charModel("char_arm") || defaultArm)(b, cArm, CHAR_KIT);
    // 손에 드는 악세사리 (업무 도구를 들고 있으면 생략): 오른손 마이크, 왼손 텀블러·호박 바구니 (12-07, 그리는 코드가 없어 안 보이던 것)
    itemZone(b, opts, "acc");
    if (!opts.tool) {
      if (accNew) {
        const cHand = _cAccHand;
        cHand.look = look; cHand.side = side; cHand.hx = hx; cHand.hy = hy; cHand.hz = hz; cHand.sitting = sitting; cHand.walking = walking; cHand.t = t;
        charModel(`acc${accN}_hand`)?.(b, cHand, CHAR_KIT);
      } else if (side > 0 && look.accessory === 7) {
        b.add("pill", "plush", "#4A3E59", hx, hy + 0.08, hz, 0.09, 0.34, 0.09, 0.25);
        b.add("ring", "plush", "#F29BB5", hx, hy + 0.24, hz + 0.05, 0.17, 0.17, 0.4, Math.PI / 2 + 0.25);
        b.add("ball", "plush", "#DCD6E6", hx, hy + 0.33, hz + 0.08, 0.24, 0.24, 0.24);
        b.add("ball", "glow", "#FFFDF8", hx - 0.06, hy + 0.38, hz + 0.16, 0.06, 0.06, 0.04);
      } else if (side < 0 && look.accessory === 9) {
        b.add("cyl", "plush", "#E39A72", hx, hy + 0.1, hz + 0.04, 0.21, 0.36, 0.21);
        b.add("cyl", "plush", PALETTE.cream, hx, hy + 0.07, hz + 0.04, 0.22, 0.12, 0.22);
        b.add("cyl", "plush", "#7A5E4E", hx, hy + 0.31, hz + 0.04, 0.18, 0.07, 0.18);
        b.add("ball", "glow", "#FFFDF8", hx, hy + 0.42, hz + 0.04, 0.07, 0.11, 0.07);
      } else if (side < 0 && look.accessory === 8) {
        b.add("pill", "plush", "#5A4F6B", hx, hy + 0.06, hz, 0.03, 0.18, 0.03, 0, 0, Math.PI / 2);
        b.add("ball", "plush", "#EDA672", hx, hy - 0.12, hz, 0.28, 0.22, 0.28);
        b.add("ball", "plush", "#D98A55", hx, hy - 0.12, hz, 0.18, 0.23, 0.3);
        b.add("pill", "plush", "#8CB37A", hx, hy + 0.0, hz, 0.04, 0.08, 0.04);
        b.add("ball", "plush", "#4A3E59", hx, hy - 0.1, hz + 0.14, 0.05, 0.04, 0.02);
      }
    }
    itemZone(b, opts, null);
  }

  // 3) 보들보들한 종별 꼬리 (걷기/대기 미세 흔들림)
  const tailWag = walking ? Math.sin(walkPhase) * 0.14 : Math.sin(t * 2.8) * 0.06;
  const tailFn = charModel(`tail_${look.species}`);
  if (partsHideTail(cosmeticParts)) {
    // 의상이 자기 꼬리를 그리면 종족 꼬리는 숨긴다 (의상 미리보기 파츠)
  } else if (tailFn) {
    const cTail = _cTail;
    cTail.look = look; cTail.sb = sb; cTail.bodyY = bodyY; cTail.f = look.fur; cTail.tz = sb.tailZ; cTail.tailWag = tailWag;
    tailFn(b, cTail, CHAR_KIT);
  }
  else tailParts(b, look, bodyY, sb, tailWag);
  itemZone(b, opts, "parts");
  if (cosmeticParts?.length) drawCosmeticPartsTail(b, cosmeticParts, look, bodyY, sb, tailWag, t);
  itemZone(b, opts, null);

  // 4) 1.5~2등신 큰 만두형 머리 + 2차 지연 모션 + 눈 깜빡임 + 대기 두리번거림
  const lagT = t - 0.085;
  const headLagY = walking ? Math.sin(lagT * 22.0) * 0.032 : (sitting ? 0 : Math.sin(lagT * 2.6) * 0.014);
  const headRoll = walking ? Math.sin(lagT * 11.0) * 0.055 : 0;
  const lookSeed = opts.blinkSeed ?? (hashStr(`${look.species}:${look.fur}`) % 97) * 0.13;
  const lookAround = (!walking && !sitting && Math.sin(t * 0.72 + lookSeed) > 0.76) ? Math.sin((t + lookSeed) * 3.1) * 0.2 : 0;
  const blinking = charBlinking(t, lookSeed, look); // 2.6~4.7초 간격 자연스러운 깜빡임 (감은 눈 표정은 깜빡이지 않는다)
  const headY = (sitting ? 1.04 : 1.06) + (sb.sy - 1) * 0.22;

  compose(_root, x, bounce + headLagY * scale, z, scale * bodySx, scale * bodySy, scale * bodySx, yaw + lookAround, 0, headRoll);
  if (opts.itemOnly) b.mute = !opts.itemShowHead; // 후드 썸네일은 얼굴을 같이 (후드 안쪽 면이 막혀 있어 머리 없이는 공처럼 보인다)
  b.add("head", faceMatFor(look, blinking), f, 0, headY, 0, 0.62, 0.62, 0.62, 0, 0, 0, pick);
  itemZone(b, opts, opts.itemOnly === "hat" ? "hat" : "acc"); // 아이템만: 미리보기가 머리카락을 빼고 넘긴다 → 모자·얼굴 소품만
  hairAndHatParts(b, look, t, headY - 1.06, look.hair ? {
    headPart: Boolean(cosmeticParts?.some((p) => COSMETIC_PART_BY_ID.get(typeof p === "string" ? p : p?.id)?.slot === "head")),
    hood: look.hat?.kind === "rainhood" || partsHideEars(cosmeticParts, "human"),
  } : null);
  itemZone(b, opts, "parts");
  if (cosmeticParts?.length) drawCosmeticPartsHead(b, cosmeticParts, look, t, headY - 1.06);
  itemZone(b, opts, null);

  // 5) 동물 귀 (한 박자 더 늦은 2차 지연 모션)
  const earLagY = walking ? Math.sin((t - 0.14) * 22.0) * 0.025 : Math.sin((t - 0.14) * 2.6) * 0.008;
  compose(_root, x, bounce + (headY - 1.06 + headLagY + earLagY) * scale, z, scale, scale, scale, yaw + lookAround, 0, headRoll * 1.35);
  const earFn = charModel(`ear_${look.species}`);
  // 우비 후드를 쓰면 진짜 귀는 후드 안에 넣고, 그 동물 귀 모양을 우비 색으로 후드 위에 단다 (12-09 사용자
  // 「귀 모양은 살리되 우비 재질과 색으로 그 위에」). 후드가 머리보다 커서 귀를 머리 중심 기준으로 키워 후드 겉에 얹는다. 토끼 긴 귀는 그대로 밖으로
  if (look.hat?.kind === "rainhood" && look.species !== "bunny") {
    const k = HOOD_EAR_SCALE;
    compose(_root, x, bounce + (headY - 1.06 + headLagY + earLagY) * scale + 1.06 * scale * (1 - k) + HOOD_EAR_LIFT * scale, z, scale * k, scale * k, scale * k, yaw + lookAround, 0, headRoll * 1.35);
    const hoodLook = hoodEarLook(look);
    if (earFn) { const cEar = _cEar; cEar.look = hoodLook; cEar.f = hoodLook.fur; cEar.inner = hoodLook.earInnerOverride; cEar.hood = true; earFn(b, cEar, CHAR_KIT); }
    else earParts(b, hoodLook);
  } else if (look.hat?.kind === "chefhat" && CHEF_HAT_HIDES_EARS.has(look.species)) {
    // 셰프 모자는 원통이라 고양이·여우 귀가 모자 옆을 반쯤 뚫고 나왔다 (12-09 요리사옷 점검) → 모자 속에 넣는다. 곰·쥐·강아지 귀는 모자 밖이라 그대로
  } else if (partsHideEars(cosmeticParts, look.species)) {
    // 눈사람 실크햇: 토끼·고양이·여우 귀가 옆에서 모자를 뚫어서 모자 속에 넣는다 (12-09 사용자)
  } else if (earFn) { const cEar = _cEar; cEar.look = look; cEar.f = look.fur; cEar.inner = EAR_INNER[look.species] || "#F5C6D4"; cEar.hood = false; earFn(b, cEar, CHAR_KIT); }
  else earParts(b, look);
  itemZone(b, opts, "parts");
  if (cosmeticParts?.length) drawCosmeticPartsEar(b, cosmeticParts, look, t);
  itemZone(b, opts, null);
  compose(_root, x, bounce, z, scale, scale, scale, yaw);

  // 6) 업무 도구: 빗자루(청소) / 쟁반(서빙)
  if (opts.tool === "broom") {
    const a = (opts.swing ? Math.sin(t * 14) * 0.45 : 0) - 0.25;
    const vx = Math.sin(a), vy = -Math.cos(a);
    const hx = 0.42, hy = 0.68, hz = 0.24;
    b.add("cyl", "plush", "#C49A6C", hx + vx * 0.42, hy + vy * 0.42, hz, 0.06, 0.84, 0.06, 0, 0, a);
    b.add("cone", "plush", PALETTE.butter, hx + vx * 0.9, Math.max(0.14, hy + vy * 0.9), hz, 0.36, 0.32, 0.22, 0, 0, a);
  } else if (opts.tool === "tray") {
    b.add("disc", "plush", PALETTE.cream, 0, 2.08, 0.06, 0.66, 0.06, 0.66);
    b.add("ball", "plush", opts.trayHex || "#F6C9A8", 0, 2.2, 0.06, 0.38, 0.22, 0.38);
    b.add("ball", "glow", "#FFFDF8", 0.1, 2.34, 0.06, 0.09, 0.14, 0.09);
  }
  b.parent = null;
  b.mute = false;
  b.charLod = false;
}

/** 드레스룸 「아이템만」 썸네일(opts.itemOnly = "outfit" | "hat" | "acc" | "parts"): 그 구역만 그리고 나머지(몸·머리·팔다리)는 버린다. 게임 화면은 itemOnly 가 없어 아무 일 없음 */
function itemZone(b, opts, zone) {
  if (opts.itemOnly) b.mute = !zone || zone !== opts.itemOnly;
}

// ── HUD·옷장·온보딩용 3D 봉제인형 치비 미리보기 ────────────────────────────────
// WebGL 컨텍스트를 늘리지 않도록 모듈 공용 오프스크린 렌더러 1개로 그린 뒤 대상 2D 캔버스에 복사한다.
let PREVIEW = null;
let previewUsers = 0;
let mainRendererUsers = 0;
function previewKit() {
  if (PREVIEW) return PREVIEW;
  shared();
  const glCanvas = document.createElement("canvas");
  const gl = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1.02;
  gl.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, 0.1, 50);
  cam.position.set(1.2, 1.9, 6);
  cam.lookAt(0, 1.0, 0);
  const batch = new Batch(scene, { dynamic: true });
  PREVIEW = { gl, glCanvas, scene, cam, batch };
  return PREVIEW;
}

function drawFallbackChibi2d(ctx, w, h, look) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, headY = h * 0.44, r = Math.min(w, h) * 0.25;
  // 몸통
  ctx.fillStyle = look.outfit || "#84ba9f";
  ctx.beginPath();
  ctx.ellipse(cx, headY + r * 1.12, r * 0.62, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  // 귀
  ctx.fillStyle = look.fur || "#f7ecee";
  if (look.species === "bunny") {
    for (const dx of [-0.42, 0.42]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * r, headY - r * 1.15, r * 0.22, r * 0.46, dx * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.species !== "human") {
    for (const dx of [-0.62, 0.62]) {
      ctx.beginPath();
      ctx.arc(cx + dx * r, headY - r * 0.72, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 머리
  ctx.beginPath();
  ctx.ellipse(cx, headY, r * 1.08, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  // 눈 + 볼터치
  ctx.fillStyle = "rgba(242, 166, 179, 0.55)";
  for (const dx of [-0.44, 0.44]) {
    ctx.beginPath();
    ctx.arc(cx + dx * r, headY + r * 0.22, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#4a3a48";
  for (const dx of [-0.3, 0.3]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx * r, headY + r * 0.04, r * 0.11, r * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * 작은 2D 캔버스에 3D 봉제인형 치비를 그린다. render(아바타코드, { role, catBoss, dir, pose, t, framing })
 * WebGL 미리보기가 실패해도 2D 폴백 치비를 그려 빈 화면을 방지한다.
 */
const BUST_FRAME = Object.freeze({ half: 0.88, camX: 0.9, camY: 1.8, lookY: 1.15, yaw: 0.16 });
const BUST_FRAME_TALL = Object.freeze({ half: 1.06, camX: 0.9, camY: 1.98, lookY: 1.33, yaw: 0.16 });
const BODY_FRAME = Object.freeze({ half: 0.72, camX: 0.9, camY: 1.1, lookY: 0.5, yaw: 0.28 });

const ITEM_BOUNDS = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
/** 아이템만 그린 썸네일: 그린 조각들의 경계 구에 맞춰 같은 각도(전신 구도와 같은 방향)에서 꽉 차게 */
function fitItemCamera(cam, bd, aspect) {
  const cx = (bd.minX + bd.maxX) / 2, cy = (bd.minY + bd.maxY) / 2, cz = (bd.minZ + bd.maxZ) / 2;
  const r = 0.5 * Math.hypot(bd.maxX - bd.minX, bd.maxY - bd.minY, bd.maxZ - bd.minZ);
  const half = Math.max(0.25, r * 0.9) / Math.min(1, aspect);
  cam.left = -half * aspect; cam.right = half * aspect; cam.top = half; cam.bottom = -half;
  cam.position.set(cx + 1.3, cy + 1.0, cz + 6);
  cam.lookAt(cx, cy, cz);
  cam.updateProjectionMatrix();
}

export function createChibiPreview(canvas) {
  previewUsers += 1;
  let alive = true;
  const ctx = canvas.getContext("2d");
  return {
    render(code, { role = "customer", catBoss = false, dir = "down", pose = "idle", t = 0, framing = "full", look = null, cosmeticParts = null, itemOnly = null } = {}) {
      if (!alive || !ctx) return false;
      let resolvedLook = look || lookForAvatar(code, role, catBoss);
      // 아이템만(드레스룸 썸네일, 12-10 사용자 「입힌 모습은 위에 크게 뜨니 아래는 아이템 자체만」): 그 아이템만 남기고 머리카락·사장님 리본은 뺀다
      if (itemOnly) resolvedLook = { ...resolvedLook, hair: null, isBoss: false, hat: itemOnly === "hat" ? resolvedLook.hat : null, accessory: itemOnly === "acc" ? resolvedLook.accessory : 0 };
      const forcedFail = typeof location !== "undefined" && /[?&]force_webgl_fail=1\b/.test(location.search || "");
      try {
        if (forcedFail) throw new Error("forced_webgl_fail");
        const kit = previewKit();
        const w = Math.max(16, canvas.width), h = Math.max(16, canvas.height);
        if (kit.glCanvas.width !== w || kit.glCanvas.height !== h) kit.gl.setSize(w, h, false);
        const aspect = w / h;
        // 전신은 키 큰 모자·귀가 위로 잘리지 않게 여유를 둔다 (뮤즈 QA5 하: 드레스룸 미리보기 상단 잘림)
        // 모자·긴 귀(토끼)·꾸미기 파츠(헤일로·왕관 등)는 머리 위로 더 솟으므로 위쪽 여백을 더 준다
        const hasCosmetic = Boolean(cosmeticParts?.length || resolvedLook.cosmeticParts?.length);
        // "body" = 몸통·손 확대 (드레스룸 작은 악세사리 썸네일: 목도리·마이크·텀블러 등)
        // 초상(bust)은 머리 파츠(실크햇·뿔·헤일로·양털 모자 등)를 끼면 꼭대기·양끝이 잘려서 한 단계 넓게 (12-09 사용자)
        const headParts = framing === "bust" && (cosmeticParts || resolvedLook.cosmeticParts || []).some((p) => COSMETIC_PART_BY_ID.get(typeof p === "string" ? p : p?.id)?.slot === "head");
        const zoom = framing === "bust" ? (headParts ? BUST_FRAME_TALL : BUST_FRAME) : framing === "body" ? BODY_FRAME : null;
        const tallTop = !zoom && (resolvedLook.hat || resolvedLook.species === "bunny" || hasCosmetic) ? (hasCosmetic ? 0.24 : 0.14) : 0;
        const half = zoom ? zoom.half : 1.46 + tallTop;
        kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
        kit.cam.position.set(zoom ? zoom.camX : 1.3, zoom ? zoom.camY : 2.1 + tallTop, 6);
        kit.cam.lookAt(0, zoom ? zoom.lookY : 1.1 + tallTop, 0);
        kit.cam.updateProjectionMatrix();
        syncNdsLighting(0.45, 0.78, 0.65, "#FFFFFF", 0.75, 0.71, 0.82);
        const b = kit.batch;
        b.begin();
        if (itemOnly) {
          const bd = ITEM_BOUNDS;
          bd.minX = bd.minY = bd.minZ = Infinity; bd.maxX = bd.maxY = bd.maxZ = -Infinity;
          b.bounds = bd;
        }
        // 후드는 안쪽 면이 막혀 있어 머리 없이 그리면 동그란 공 → 얼굴(머리)을 같이 그려 「쓴 머리」로
        const hoodItem = itemOnly && ((itemOnly === "parts" && partsHideEars(cosmeticParts, "human")) || (itemOnly === "hat" && resolvedLook.hat?.kind === "rainhood"));
        addCharacter(b, resolvedLook, 0, 0, (DIR_YAW[dir] ?? 0) + (zoom && !itemOnly ? zoom.yaw : 0.28) , pose, t, { noShadow: Boolean(zoom) || Boolean(itemOnly), cosmeticParts, itemOnly, itemShowHead: Boolean(hoodItem) });
        b.bounds = null;
        if (itemOnly && ITEM_BOUNDS.maxX > ITEM_BOUNDS.minX) fitItemCamera(kit.cam, ITEM_BOUNDS, aspect);
        b.end();
        kit.gl.render(kit.scene, kit.cam);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(kit.glCanvas, 0, 0, canvas.width, canvas.height);
        return true;
      } catch {
        drawFallbackChibi2d(ctx, canvas.width, canvas.height, resolvedLook);
        return false;
      }
    },
    dispose() {
      if (!alive) return;
      alive = false;
      previewUsers -= 1;
      if (previewUsers <= 0 && PREVIEW) {
        PREVIEW.batch.dispose();
        PREVIEW.gl.renderLists.dispose();
        PREVIEW.gl.dispose();
        PREVIEW = null;
        previewUsers = 0;
        if (mainRendererUsers <= 0) disposeShared();
      }
    },
  };
}

const FURNITURE_HEIGHT = {
  town_flower: 5, town_mart: 4, town_snack: 5, town_laundry: 6, town_cafe: 5, town_academy: 6.4, town_house: 5, town_bathhouse: 7, town_villa: 7, town_rooftop: 7.5, town_brick: 6.8, town_post: 4.8, town_hanok: 3.6, town_bakery: 5, town_church: 11.5, town_pharmacy: 6.6, town_bookstore: 5.8,
  pc_seat: 1.55, snack_pickup: 1.45, snack_pos: 2.85, snack_cookline: 1.45, snack_backbench: 1.9, snack_fridge: 1.95,
  snack_shelf: 1.5, snack_microwave: 1.56, snack_water: 2.0, snack_sign: 1.1, snack_return: 1.9, snack_bar: 1.3, snack_table: 1.15,
  build_crate: 0.62, build_cone: 0.67, build_fence: 0.9, lounge_sofa: 0.9, lounge_table: 0.6,
  build_cover_desk: 0.85, build_ladder: 2.2, build_sawhorse: 0.8, build_pcbox: 1.25, street_tree: 3.3, street_lamp: 3.5,
  bear_rug: 0.25, heart_rug: 0.25, star_rug: 0.25, paw_trail: 0.25, red_carpet: 0.25,
  white_noise: 0.55, induction: 0.85, pro_cooler: 0.88, rest_sofa: 0.95, golden_ladle: 1.0,
  plant_pot: 1.15, air_purifier: 1.15, massage_chair: 1.25, self_ramen: 1.35, charger_station: 1.45,
  season_prop: 1.55, bookshelf: 1.65, arcade_cab: 1.65, cat_tower: 1.65, neon_sign: 1.7,
  figure_case: 1.72, partition: 1.72, partition2: 1.72, sound_panel: 1.72, vending: 1.75,
  self_kiosk: 1.85, garland_set: 1.9, floor_lamp: 2.0,
  anniv_open100: 1.45, anniv_guests1000: 1.45, anniv_regular365: 1.45, anniv_national365: 1.45, dex_menu: 1.45, dex_title: 1.45,
  story_coco_plant: 1.35, story_jihoon_cab: 1.4, story_seoa_sign: 1.7, story_seoa_booth: 1.5,
  award_gold: 1.4, award_silver: 1.25, award_bronze: 1.1,
  call_bell: 0.95, print_station: 1.15, gaming_chair: 1.25, headset_stand: 1.05, night_pass_board: 1.4, blanket_box: 1.0,
  ...XMAS_FURNITURE_HEIGHT,
  ...RANK_FURNITURE_HEIGHT,
};

function drawFallbackFurniture2d(ctx, w, h, def) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#EDE4D7";
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.78, w * 0.34, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  const bw = Math.min(w * 0.56, Math.max(w * 0.28, (def?.w || 1) * w * 0.22));
  const bh = (FURNITURE_HEIGHT[def?.id] || 1.2) <= 0.35 ? h * 0.14 : h * 0.42;
  ctx.fillStyle = "#D9D0EC";
  ctx.beginPath();
  ctx.roundRect((w - bw) / 2, h * 0.74 - bh, bw, bh, 8);
  ctx.fill();
}

/**
 * 작은 2D 캔버스에 배치 가구(FURNITURE_CATALOG 및 등급 전용 가구)의 로우폴리 3D 미리보기를 그린다.
 * withBoss=true 이면 왼쪽에 사장님 치비를 세워 1:1 크기 비교를 보여 준다.
 */
export function createFurniturePreview(canvas) {
  previewUsers += 1;
  let alive = true;
  const ctx = canvas.getContext("2d");
  return {
    render({
      itemId,
      seasonIndex = 0,
      yaw = 0,
      rot = 0,
      withBoss = false,
      bossCode = null,
      catBoss = false,
      bossLook = null,
    } = {}) {
      const def = getFurnitureDef(itemId) || PREVIEW_FIXTURES[itemId];
      if (!alive || !ctx || !def) return false;
      const forcedFail = typeof location !== "undefined" && /[?&]force_webgl_fail=1\b/.test(location.search || "");
      const itemH = FURNITURE_HEIGHT[def.id] || 1.35;
      try {
        if (forcedFail) throw new Error("forced_webgl_fail");
        const kit = previewKit();
        const w = Math.max(16, canvas.width), h = Math.max(16, canvas.height);
        if (kit.glCanvas.width !== w || kit.glCanvas.height !== h) kit.gl.setSize(w, h, false);
        const aspect = w / h;
        const isFlat = itemH <= 0.3;
        const rotYaw = (rot || 0) * (Math.PI / 2) + (yaw || 0);
        if (withBoss) {
          const span = Math.max(def.w, def.h);
          const half = Math.max(1.45, span * 0.52 + 0.72);
          const lookY = Math.max(0.86, itemH * 0.48);
          kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
          kit.cam.position.set(1.1, lookY + 1.45, 6.0);
          kit.cam.lookAt(0, lookY, 0);
          kit.cam.updateProjectionMatrix();
          syncNdsLighting(0.45, 0.78, 0.65, "#FFFFFF", 0.75, 0.71, 0.82);
          const b = kit.batch;
          b.begin();
          const resolvedLook = bossLook || lookForAvatar(bossCode, "boss", catBoss);
          const bossX = -(span * 0.46 + 0.52);
          addCharacter(b, resolvedLook, bossX, 0.12, 0.26, "idle", 0, { noShadow: false });
          compose(_root, 0.42, 0, 0, 1, 1, 1, rotYaw);
          b.parent = _root;
          furnitureModel(b, def.id, 0, 0, def.w, def.h, "std", seasonIndex);
          b.parent = null;
          b.end();
        } else {
          const span = Math.max(def.w, def.h, itemH * 0.94);
          const half = Math.max(0.68, span * (isFlat ? 0.52 : span > 6 ? 0.8 : 0.54));
          const lookY = isFlat ? 0.08 : itemH * 0.46;
          const camElev = isFlat ? half * 1.95 : half * 1.35;
          kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
          // 큰 것(이웃 건물 등)은 카메라를 물려 앞이 잘리지 않게 (직교 카메라라 크기는 그대로)
          const far = span > 6 ? span / 4 : 1;
          kit.cam.far = 50 * far;
          kit.cam.position.set(1.35 * far, lookY + camElev * far, 5.6 * far);
          kit.cam.lookAt(0, lookY, 0);
          kit.cam.updateProjectionMatrix();
          syncNdsLighting(0.45, 0.78, 0.65, "#FFFFFF", 0.75, 0.71, 0.82);
          const b = kit.batch;
          b.begin();
          compose(_root, 0, 0, 0, 1, 1, 1, rotYaw);
          b.parent = _root;
          furnitureModel(b, def.id, 0, 0, def.w, def.h, "std", seasonIndex);
          b.parent = null;
          b.end();
        }
        kit.gl.render(kit.scene, kit.cam);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(kit.glCanvas, 0, 0, canvas.width, canvas.height);
        return true;
      } catch {
        drawFallbackFurniture2d(ctx, canvas.width, canvas.height, def);
        return false;
      }
    },
    dispose() {
      if (!alive) return;
      alive = false;
      previewUsers -= 1;
      if (previewUsers <= 0 && PREVIEW) {
        PREVIEW.batch.dispose();
        PREVIEW.gl.renderLists.dispose();
        PREVIEW.gl.dispose();
        PREVIEW = null;
        previewUsers = 0;
        if (mainRendererUsers <= 0) disposeShared();
      }
    },
  };
}

/**
 * 상위 등급 신규 구역(스트리머 스튜디오존 · 전국구 e스포츠 아레나) 3D 시안 미리보기 렌더러.
 */
export function createRankZonePreview(canvas) {
  previewUsers += 1;
  let alive = true;
  const ctx = canvas.getContext("2d");
  return {
    render({ zoneId = "streaming_studio", unlocked = true, night = false, yaw = 0.22, decorOnly = false } = {}) {
      const spec = RANK_ZONE_PALETTE[zoneId] || RANK_ZONE_PROPOSALS[0];
      if (!alive || !ctx || !spec) return false;
      try {
        const kit = previewKit();
        const w = Math.max(16, canvas.width), h = Math.max(16, canvas.height);
        if (kit.glCanvas.width !== w || kit.glCanvas.height !== h) kit.gl.setSize(w, h, false);
        const aspect = w / h;
        const hw = spec.tileW / 2, hh = spec.tileH / 2;
        const span = Math.max(spec.tileW, spec.tileH);
        const half = (span * 0.56) / Math.min(1, aspect);
        kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
        kit.cam.position.set(8.5, 11.5, 14.5);
        kit.cam.lookAt(0, 0.9, 0);
        kit.cam.updateProjectionMatrix();
        if (night) syncNdsLighting(-0.35, 0.82, 0.52, "#E4DCFA", 0.56, 0.52, 0.58);
        else syncNdsLighting(-0.42, 0.82, 0.5, "#FFFFFF", 0.58, 0.54, 0.7);
        const b = kit.batch;
        b.begin();
        compose(_root, 0, 0, 0, 1, 1, 1, yaw);
        b.parent = _root;
        const bounds = { x0: -hw, x1: hw, z0: -hh, z1: hh, cx: 0, cz: 0 };
        if (unlocked) {
          b.add("plane", "std", spec.grout, 0, 0.002, 0, spec.tileW, 1, spec.tileH);
          for (let j = 0; j < spec.tileH; j++) {
            for (let i = 0; i < spec.tileW; i++) {
              b.add("plane", "std", spec.floorPair[(i + j) % 2], -hw + i + 0.5, 0.006, -hh + j + 0.5, 0.97, 1, 0.97);
            }
          }
          const inlay = 0.16;
          b.add("box", "std", spec.accent, 0, 0.03, -hh + inlay / 2, spec.tileW, 0.02, inlay);
          b.add("box", "std", spec.accent, 0, 0.03, hh - inlay / 2, spec.tileW, 0.02, inlay);
          b.add("box", "std", spec.accent, -hw + inlay / 2, 0.03, 0, inlay, 0.02, spec.tileH - inlay * 2);
          b.add("box", "std", spec.accent, hw - inlay / 2, 0.03, 0, inlay, 0.02, spec.tileH - inlay * 2);
          drawRankZoneModel(b, spec.id, bounds, { night, decorOnly });
        } else {
          b.add("box", "std", spec.constTheme.tarp, 0, 0.012, 0, spec.tileW - 0.8, 0.02, spec.tileH - 0.8);
          b.add("box", "std", spec.constTheme.strip, 0, 0.022, -hh + 0.14, spec.tileW - 0.5, 0.016, 0.14);
          b.add("box", "std", spec.constTheme.strip, 0, 0.022, hh - 0.14, spec.tileW - 0.5, 0.016, 0.14);
          drawRankZoneConstruction(b, spec.id, bounds, null);
        }
        b.parent = null;
        b.end();
        kit.gl.render(kit.scene, kit.cam);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(kit.glCanvas, 0, 0, canvas.width, canvas.height);
        return true;
      } catch {
        return false;
      }
    },
    dispose() {
      if (!alive) return;
      alive = false;
      previewUsers -= 1;
      if (previewUsers <= 0 && PREVIEW) {
        PREVIEW.batch.dispose();
        PREVIEW.gl.renderLists.dispose();
        PREVIEW.gl.dispose();
        PREVIEW = null;
        previewUsers = 0;
        if (mainRendererUsers <= 0) disposeShared();
      }
    },
  };
}

/**
 * 3층 프로층 전용 소품(관람석 단 · 아레나 관람석 · 굿즈 진열대 · 트로피 벽 · 포토존) 3D 미리보기 렌더러.
 */
export function createRankFloorPropPreview(canvas) {
  previewUsers += 1;
  let alive = true;
  const ctx = canvas.getContext("2d");
  return {
    render({ propId = "bleachers", night = false, yaw = 0.38, ry = 0, openRows = 4 } = {}) {
      const spec = RANK_FLOOR_PROP_BY_ID.get(propId) || RANK_FLOOR_PROPS[0];
      if (!alive || !ctx || !spec) return false;
      try {
        const kit = previewKit();
        const w = Math.max(16, canvas.width), h = Math.max(16, canvas.height);
        if (kit.glCanvas.width !== w || kit.glCanvas.height !== h) kit.gl.setSize(w, h, false);
        const aspect = w / h;
        const padW = Math.ceil(spec.w) + 2;
        const padD = Math.ceil(spec.d) + 2;
        const half = (Math.max(spec.w * 0.62, spec.d * 0.72, spec.height * 1.15) + 0.6) / Math.min(1, aspect);
        kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
        kit.cam.position.set(0, 11.2, 17.5);
        kit.cam.lookAt(0, spec.height * 0.42, 0);
        kit.cam.updateProjectionMatrix();
        if (night) syncNdsLighting(-0.35, 0.82, 0.52, "#E4DCFA", 0.56, 0.52, 0.58);
        else syncNdsLighting(-0.42, 0.82, 0.5, "#FFFFFF", 0.58, 0.54, 0.7);
        const b = kit.batch;
        b.begin();
        compose(_root, 0, 0, 0, 1, 1, 1, yaw);
        b.parent = _root;
        const tw = padW, td = padD;
        for (let j = 0; j < td; j++) {
          for (let i = 0; i < tw; i++) {
            b.add("plane", "std", F3_FLOOR[(i + j) % 2], -tw / 2 + i + 0.5, 0.004, -td / 2 + j + 0.5, 0.97, 1, 0.97);
          }
        }
        drawRankFloorProp(b, spec.id, 0, 0, ry, { night, openRows });
        b.parent = null;
        b.end();
        kit.gl.render(kit.scene, kit.cam);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(kit.glCanvas, 0, 0, canvas.width, canvas.height);
        return true;
      } catch {
        return false;
      }
    },
    dispose() {
      if (!alive) return;
      alive = false;
      previewUsers -= 1;
      if (previewUsers <= 0 && PREVIEW) {
        PREVIEW.batch.dispose();
        PREVIEW.gl.renderLists.dispose();
        PREVIEW.gl.dispose();
        PREVIEW = null;
        previewUsers = 0;
        if (mainRendererUsers <= 0) disposeShared();
      }
    },
  };
}

/**
 * e스포츠 팀 장비(키보드·마우스 / 게이밍 헤드셋 / 게이밍 의자 Lv.1~3) 및 우승 팀 깃발 3D 미리보기 렌더러.
 */
export function createTeamGearPreview(canvas) {
  previewUsers += 1;
  let alive = true;
  const ctx = canvas.getContext("2d");
  return {
    render({ kind = "gear", gearId = "keyboard", level = 1, color = "lavender", banners = 0, night = false, yaw = 0.42, ry = 0 } = {}) {
      if (!alive || !ctx) return false;
      const colObj = typeof color === "string" ? (TEAM_COLOR_BY_ID[color] || TEAM_COLORS[0]) : (color || TEAM_COLORS[0]);
      try {
        const kit = previewKit();
        const w = Math.max(16, canvas.width), h = Math.max(16, canvas.height);
        if (kit.glCanvas.width !== w || kit.glCanvas.height !== h) kit.gl.setSize(w, h, false);
        const aspect = w / h;

        const isBanner = kind === "banner";
        const spec = !isBanner ? (TEAM_GEAR_BY_ID.get(gearId) || TEAM_GEAR_CATALOG[0]) : null;
        if (isBanner) {
          const half = 1.9 / Math.min(1, aspect);
          kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
          kit.cam.position.set(0, 5.2, 8.8);
          kit.cam.lookAt(0, 1.32, 0);
        } else if (spec.surface === "desk") {
          const isKb = spec.id === "keyboard";
          const half = (isKb ? 0.72 : 0.56) / Math.min(1, aspect);
          kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
          kit.cam.position.set(0, isKb ? 1.85 : 1.55, isKb ? 2.15 : 2.65);
          kit.cam.lookAt(0, isKb ? 0.06 : 0.34, 0);
        } else {
          const half = 1.15 / Math.min(1, aspect);
          kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
          kit.cam.position.set(0, 3.8, 6.4);
          kit.cam.lookAt(0, 0.72, 0);
        }
        kit.cam.updateProjectionMatrix();
        if (night) syncNdsLighting(-0.35, 0.82, 0.52, "#E4DCFA", 0.56, 0.52, 0.58);
        else syncNdsLighting(-0.42, 0.82, 0.5, "#FFFFFF", 0.58, 0.54, 0.7);

        const b = kit.batch;
        b.begin();
        compose(_root, 0, 0, 0, 1, 1, 1, yaw);
        b.parent = _root;
        if (isBanner || spec.surface === "floor") {
          for (let j = 0; j < 3; j++) {
            for (let i = 0; i < 3; i++) {
              b.add("plane", "std", F3_FLOOR[(i + j) % 2], -1.5 + i + 0.5, 0.004, -1.5 + j + 0.5, 0.97, 1, 0.97);
            }
          }
          if (isBanner) drawTeamBanner(b, 0, 0, ry, { color: colObj, banners, night, y: 0 });
          else drawTeamGear(b, spec.id, level, 0, 0, ry, { color: colObj, night, y: 0 });
        } else {
          const isKb = spec.id === "keyboard";
          b.add("box", "std", PALETTE.woodWarm, 0, -0.05, 0, isKb ? 1.32 : 0.8, 0.1, isKb ? 0.78 : 0.8);
          drawTeamGear(b, spec.id, level, 0, 0, ry, { color: colObj, night, y: 0 });
        }
        b.parent = null;
        b.end();
        kit.gl.render(kit.scene, kit.cam);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(kit.glCanvas, 0, 0, canvas.width, canvas.height);
        return true;
      } catch {
        return false;
      }
    },
    dispose() {
      if (!alive) return;
      alive = false;
      previewUsers -= 1;
      if (previewUsers <= 0 && PREVIEW) {
        PREVIEW.batch.dispose();
        PREVIEW.gl.renderLists.dispose();
        PREVIEW.gl.dispose();
        PREVIEW = null;
        previewUsers = 0;
        if (mainRendererUsers <= 0) disposeShared();
      }
    },
  };
}

/**
 * 길 건너 경쟁 PC방(번개 PC존 등) 3D 컷어웨이 미리보기 렌더러.
 */
const PREVIEW_RIVAL_LOOKS = ["212000", "100000", "011100", "023450", "0a0b0c", "300545", "112200", "220110", "310200", "130400"]
  .map((c) => lookForAvatar(c, "customer"));
const PREVIEW_RIVAL_CLERK = lookForStaff("dog_manager");
const PREVIEW_RIVAL_SIT_OPT = Object.freeze({ scale: 0.84, noShadow: true, blinkSeed: 1.1 });
const PREVIEW_RIVAL_STAND_OPT = Object.freeze({ scale: 0.86, blinkSeed: 2.3 });

export function createRivalPreview(canvas) {
  previewUsers += 1;
  let alive = true;
  const ctx = canvas.getContext("2d");
  return {
    render({ level = 1, tier = 1, style = "budget", status = "open", promo = null, night = false, yaw = 0.16 } = {}) {
      if (!alive || !ctx) return false;
      try {
        const kit = previewKit();
        const w = Math.max(16, canvas.width), h = Math.max(16, canvas.height);
        if (kit.glCanvas.width !== w || kit.glCanvas.height !== h) kit.gl.setSize(w, h, false);
        const aspect = w / h;
        const half = 7.4 / Math.min(1, aspect);
        kit.cam.left = -half * aspect; kit.cam.right = half * aspect; kit.cam.top = half; kit.cam.bottom = -half;
        kit.cam.position.set(11.5, 11.4, 13.5);
        kit.cam.lookAt(0, 1.0, 0);
        kit.cam.updateProjectionMatrix();
        if (night) syncNdsLighting(-0.35, 0.82, 0.52, "#E4DCFA", 0.56, 0.52, 0.58);
        else syncNdsLighting(-0.42, 0.82, 0.5, "#FFFFFF", 0.58, 0.54, 0.7);
        const b = kit.batch;
        b.begin();
        compose(_root, 0, 0, 0, 1, 1, 1, yaw);
        b.parent = _root;
        const mockRv = { status, level, tier, style, promo: promo ? { kind: promo, until: 99 } : null };
        drawRivalBuildingModel(b, mockRv, { night, day: 1, originX: 0, originZ: 0 });
        if (status === "open") {
          const seats = getRivalSeats(level);
          const guests = rivalGuestCount(mockRv, 1);
          for (let i = 0; i < guests; i++) {
            const s = seats[i];
            addCharacter(b, PREVIEW_RIVAL_LOOKS[i % PREVIEW_RIVAL_LOOKS.length], s.dx, s.dz, s.yaw, "sit", i * 0.8, PREVIEW_RIVAL_SIT_OPT);
          }
          const clerkSpot = rivalClerkSpot(level);
          addCharacter(b, PREVIEW_RIVAL_CLERK, clerkSpot.dx, clerkSpot.dz, clerkSpot.yaw, "idle", 0.4, PREVIEW_RIVAL_STAND_OPT);
        }
        b.parent = null;
        b.end();
        kit.gl.render(kit.scene, kit.cam);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(kit.glCanvas, 0, 0, canvas.width, canvas.height);
        return true;
      } catch {
        return false;
      }
    },
    dispose() {
      if (!alive) return;
      alive = false;
      previewUsers -= 1;
      if (previewUsers <= 0 && PREVIEW) {
        PREVIEW.batch.dispose();
        PREVIEW.gl.renderLists.dispose();
        PREVIEW.gl.dispose();
        PREVIEW = null;
        previewUsers = 0;
        if (mainRendererUsers <= 0) disposeShared();
      }
    },
  };
}

const FURN_THUMB_CACHE = new Map();
let FURN_THUMB_CANVAS = null;
let FURN_THUMB_PREV = null;

/** 가구 3D 썸네일 Data URL 반환 (itemId+seasonIndex+크기별 1회 렌더 후 캐시) */
export function renderFurnitureDataUrl(itemId, { seasonIndex = 0, w = 128, h = 96 } = {}) {
  if (!itemId || typeof document === "undefined") return "";
  const key = `${itemId}|${seasonIndex}|${w}x${h}`;
  const cached = FURN_THUMB_CACHE.get(key);
  if (cached) return cached;
  if (!FURN_THUMB_CANVAS) {
    FURN_THUMB_CANVAS = document.createElement("canvas");
    FURN_THUMB_CANVAS.width = w;
    FURN_THUMB_CANVAS.height = h;
    FURN_THUMB_PREV = createFurniturePreview(FURN_THUMB_CANVAS);
  } else if (FURN_THUMB_CANVAS.width !== w || FURN_THUMB_CANVAS.height !== h) {
    FURN_THUMB_CANVAS.width = w;
    FURN_THUMB_CANVAS.height = h;
  }
  FURN_THUMB_PREV.render({ itemId, seasonIndex });
  const url = FURN_THUMB_CANVAS.toDataURL("image/png");
  FURN_THUMB_CACHE.set(key, url);
  return url;
}

// ── 배지 HTML (깔끔한 3D 고정 오버레이) ─────────────────────────────────
/** 대회 중 아레나 중계 자막: 「우리 팀 vs 상대」 (플레이어가 바꾼 이름 그대로) — 대회 시간이 아니면 "" */
const matchCaption = (state) => {
  const e = state?.esports;
  if (!e?.founded || !isMatchLive(state)) return "";
  return `${e.name} vs ${leagueTeamName(state, nextOpponent(state))} ·`;
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ico = (id, s = 1) => (id && hasIcon(id) ? `<span class="tv3-ico">${iconSVG(id, s)}</span>` : "");

const BUBBLE_ICON = { repair: "wrench", vip: "crown", order: "bowl", clean: "broom", checkout: "gold", fusebox: "bolt", extend: "alarm" };
// 알바가 맡은 작업 말풍선: 흐리게만 두지 않고 누가 하는 중인지 아이콘·문구로 보여 준다 (뮤즈 검수 12-07)
const STAFF_BUSY = {
  bear_cleaner: { icon: "paw", caption: "곰돌이 청소 중" },
  cat_server: { icon: "cat", caption: "알바냥 서빙 중" },
  tech_squirrel: { icon: "wrench", caption: "다람쥐 수리 중" },
};
const BUBBLE_PRIORITY = { fusebox: -2, checkout: -1, repair: 0, vip: 1, extend: 1.5, order: 2, clean: 3 };
const CLOSING_BADGE_LIMIT = 12;
const BADGE_BOSS_NAME = Object.freeze({ dy: 22, optional: true });

export function bubbleList(state, unlockedSet) {
  const list = [];
  // 알바가 맡아 가는 중인 좌석 (사장님이 또 잡지 않게 잠금 표시 — 사용자 지시 12-06)
  const staffOn = {};
  for (const stf of state.staffEntities || []) {
    if (stf.targetSeatId && (stf.type === "cat_server" || stf.type === "tech_squirrel" || stf.type === "bear_cleaner")) staffOn[stf.targetSeatId] = stf.type;
  }
  for (const zone of ZONES) {
    if (!unlockedSet.has(zone.id)) continue;
    let dirtyCount = 0, cleanerCount = 0;
    for (const s of activeZoneSeats(state, zone)) {
      const ss = state.seatStates[s.id];
      if (!ss) continue;
      let kind, caption = "";
      let icon = null;
      if (ss.need === "repair") {
        // PC 문제 종류마다 아이콘·이름 (12-13): 블루스크린·렉·패치·로그인·헤드셋
        kind = "repair";
        const issue = issueDef(ss.repairKind);
        icon = issue.icon;
        caption = issue.label;
      } else if (ss.need === "extend") {
        kind = "extend";
        caption = "연장?";
      } else if (ss.need === "order") {
        kind = ss.vip ? "vip" : "order";
        const rec = RECIPES.find((rc) => rc.id === ss.recipeId);
        caption = ss.vip ? "VIP" : (rec?.name?.split(" ")[0].slice(0, 4) || "주문");
      } else {
        // 청소 곰돌이가 치우러 가는 자리는 사장님 몫에서 뺀다 (서빙·수리와 같은 잠금 표시)
        if (ss.dirty && !ss.occupantId) { if (staffOn[s.id] === "bear_cleaner") cleanerCount++; else dirtyCount++; }
        continue;
      }
      const cust = ss.occupantId ? state.customers?.find((c) => c.id === ss.occupantId) : null;
      // 주문 만료 임박: 손님이 곧 자리를 뜨거나(남은 체류 8초 이하) 불만으로 나가기 직전이면 경고
      let urgent = false;
      if (kind === "extend" && cust) {
        // 시간 충전: 받으면 덤, 놓쳐도 손해 없는 일이라 남은 초·붉은 경고로 재촉하지 않는다 (12-13 사용자)
        caption = "연장?";
      } else if (kind !== "repair" && cust) {
        const leftSec = (cust.stayDuration || 0) - (cust.elapsed || 0);
        const walkAt = BALANCE.sat?.walkoutAt ?? 30;
        urgent = leftSec <= 8 || (cust.sat ?? 100) <= walkAt + 10;
        if (urgent) caption = leftSec <= 8 ? `곧 떠나요 ${Math.max(0, Math.ceil(leftSec))}초` : "곧 나가요!";
      }
      const staff = kind === "repair" ? "tech_squirrel" : "cat_server";
      const handled = kind === "extend" ? false : (kind === "repair" ? staffOn[s.id] === "tech_squirrel" || ss.repairLockedBy === "tech_squirrel" : staffOn[s.id] === "cat_server");
      if (handled && !urgent) caption = STAFF_BUSY[staff].caption;
      list.push({ seatId: s.id, kind, icon, caption, sat: cust?.sat ?? null, wx: s.x, wy: s.y, urgent, muted: handled, staff: handled ? staff : null, wait: ss.orderWaitSec || 0 });
    }
    if (dirtyCount || cleanerCount) {
      const r = zone.rect;
      list.push({ zoneId: zone.id, kind: "clean", caption: dirtyCount ? `청소 ${dirtyCount}석` : STAFF_BUSY.bear_cleaner.caption, sat: null,
        wx: r.x + r.w / 2, wy: r.y + r.h / 2, muted: !dirtyCount, staff: dirtyCount ? null : "bear_cleaner" });
    }
  }
  // 주문 접수 순번 (사용자 지적 12-06: 들어온 순서가 안 보여 오래된 주문을 알 수 없음) — 오래 기다린 주문이 1번
  list.filter((bb) => bb.kind === "order" || bb.kind === "vip").sort((a, b) => b.wait - a.wait).forEach((bb, i) => { bb.no = i + 1; });
  return list.sort((a, b) => BUBBLE_PRIORITY[a.kind] - BUBBLE_PRIORITY[b.kind]);
}

export function createTycoonRenderer(canvas, opts = {}) {
  shared();
  mainRendererUsers += 1;
  let gl = null;
  try {
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl || !gl.getContext()) throw new Error("WebGL context unavailable");
  } catch (err) {
    mainRendererUsers = Math.max(0, mainRendererUsers - 1);
    if (mainRendererUsers <= 0 && previewUsers <= 0) disposeShared();
    // 그래픽 컨텍스트가 유실된 캔버스에서는 새로 만들 수 없다(같은 캔버스 = 같은 유실된 컨텍스트).
    // 여기서 그냥 던지면 복구 신호(webglcontextrestored)를 듣는 곳이 없어지므로, 복구되면 부른 쪽이 다시 만들 수 있게 한 번 알려 준다
    let lost = false;
    try { lost = Boolean((canvas.getContext("webgl2") || canvas.getContext("webgl"))?.isContextLost()); } catch {}
    if (lost) {
      err.contextLost = true;
      if (typeof opts.onRestorable === "function") canvas.addEventListener("webglcontextrestored", () => opts.onRestorable(), { once: true });
    }
    throw err;
  }
  gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  gl.outputColorSpace = THREE.SRGBColorSpace;
  // 파스텔 색이 탁해지지 않는 뉴트럴 톤매핑 (ACES 는 파스텔을 회색으로 누른다)
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1.03;
  // STYLE_GUIDE.md: 실시간 하드 섀도우(castShadow) 대신 부드러운 원형 그라데이션 바닥 그림자 디스크 사용
  gl.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#F5F3EF");
  const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 700);

  const staticBatch = new Batch(scene, { dynamic: false });
  const dynBatch = new Batch(scene, { dynamic: true });

  // HTML 배지 오버레이 (캔버스 위 · HUD 아래)
  const overlay = document.createElement("div");
  overlay.className = "tv3-overlay";
  overlay.setAttribute("aria-hidden", "true");
  canvas.insertAdjacentElement("afterend", overlay);
  const badges = new Map();
  let badgeFrame = 0;
  let badgeNow = 0; // 이번 프레임 시각(ms) — 안 쓰는 배지를 프레임 수가 아니라 시간으로 치운다
  let badgesHidden = false;
  let deferredBadges = null;
  // 배지 크기 캐시: 같은 (클래스, 내용)이면 폭·높이가 같으므로 프레임 중간에 offsetWidth 를 다시 읽지 않는다
  // (내용을 바꾼 직후에 읽으면 그때마다 강제 레이아웃이 일어났다). 값 = 폭 * 4096 + 높이
  const badgeSizes = new Map();
  const BADGE_SIZE_MAX = 600;
  /** 글꼴이 늦게 오거나 화면 크기가 바뀌면 폭이 달라지므로 전부 다시 잰다 */
  const resetBadgeSizes = () => {
    if (disposed) return;
    badgeSizes.clear();
    for (const b of badges.values()) { b.w = 0; b.h = 0; b.x = NaN; }
  };
  if (typeof document !== "undefined" && document.fonts?.ready) {
    document.fonts.ready.then(resetBadgeSizes).catch(() => {});
    document.fonts.addEventListener?.("loadingdone", resetBadgeSizes);
  }
  /** 배지 폭·높이: 캐시에 있으면 그 값, 없으면 한 번 재서 넣는다 (0 = 아직 화면에 없어 못 잰 것 → 캐시하지 않는다) */
  function sizeBadge(b, sizeKey) {
    const known = badgeSizes.get(sizeKey);
    if (known !== undefined) { b.w = Math.floor(known / 4096); b.h = known % 4096; return; }
    b.w = b.el.offsetWidth;
    b.h = b.el.offsetHeight;
    if (b.w > 0 && b.h > 0) {
      if (badgeSizes.size >= BADGE_SIZE_MAX) badgeSizes.clear();
      badgeSizes.set(sizeKey, b.w * 4096 + b.h);
    }
  }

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
  const layerStats = { staticBuilds: 0, lastBuildMs: 0, frames: 0, lastFrameMs: 0, avgFrameMs: 0, drawCalls: 0, triangles: 0 };
  let staticKey = "";
  const staffLooks = {};
  // 앉은 캐릭터 조각 기억: 손님 객체(1층) · 좌석 정의(3층) · 회식 방석 자리 → 기억 (state 에 쓰지 않는다)
  const seatedRecs = new WeakMap();
  // 정적 장면 키 조각: 가구 배치(가구마다 uid·종류·칸·방향 5칸)와 바닥재·조명을 지난 프레임 값으로 기억해 두고, 달라졌을 때만 번호를 올린다
  const charOpts = { pick: null, tool: null, swing: false, trayHex: undefined, scale: 1, blinkSeed: 0, cosmeticParts: null };
  const roleSeen = {};
  const staffTags = new WeakMap();
  const bossTag = { name: undefined, title: undefined, carrying: undefined, html: "" };
  const furnSeen = [];
  let furnVersion = 0;
  const floorSeen = [];
  let floorVersion = 0;
  let bossPose = null;
  let disposed = false;
  let lastNow = null;
  let needsResize = true;
  const onCanvasResize = () => { needsResize = true; };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onCanvasResize) : null;
  ro?.observe(canvas);
  if (typeof window !== "undefined") window.addEventListener("resize", onCanvasResize);
  const qaMode = typeof location !== "undefined" && /[?&]qa=1\b/.test(location.search || "");
  let qaLogged = false;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    if (!needsResize && camera.sized && dpr === camera.dpr) return false;
    needsResize = false;
    const rect = canvas.getBoundingClientRect();
    // 그림 버퍼는 캔버스가 실제로 보이는 크기 그대로. 예전엔 최소 300으로 올려서 폭 300 미만 화면(280px 폰)에서
    // 버퍼만 넓어져 배지·터치 좌표가 최대 20px 어긋났다
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    if (w === camera.vw && h === camera.vh && dpr === camera.dpr && camera.sized) return false;
    if (w !== camera.vw) resetBadgeSizes(); // 화면 폭에 따라 배지 글자 크기가 달라진다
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
    camera.fitZoom = VIEW_HALF / Math.max(maxY * 1.04, (maxX * 1.04) / aspect);
    // 팬 한계: 매장 + (있으면) 길 건너 경쟁점까지. 화면 맞춤 줌은 매장 기준 그대로
    const frontZ = camera.frontZ || 18;
    if (frontZ > 18) {
      for (const x of [-25.5, 25.5]) for (const z of [frontZ]) for (const y of [0, 6]) {
        const rx = x * ca - z * sa;
        const ry = y * ce - (x * sa + z * ca) * se;
        maxX = Math.max(maxX, Math.abs(rx - cxs));
        maxY = Math.max(maxY, Math.abs(ry - cys));
      }
    }
    camera.extX = maxX * 1.04; // 팬 한계 (화면 단위) — clampTarget 에서 사용
    camera.extY = maxY * 1.04;
    // 운영 중인 영역(연 구역 + 로비·카운터)이 화면에 꽉 차는 줌 = focusZoom. 기본 줌은 이걸 따른다
    // (매장 전체 맞춤이면 초반엔 6석 스타터 홀이 화면의 1/10 크기로 작게 보였다)
    const fr = camera.focusRect;
    if (fr) {
      let fx = 0, fy = 0;
      const fcx = SX(fr.x + fr.w / 2), fcz = SZ(fr.y + fr.h / 2);
      const ccx = fcx * ca - fcz * sa, ccy = -(fcx * sa + fcz * ca) * se;
      for (const x of [SX(fr.x), SX(fr.x + fr.w)]) for (const z of [SZ(fr.y), SZ(fr.y + fr.h)]) for (const y of [0, 2]) {
        const rx = x * ca - z * sa;
        const ry = y * ce - (x * sa + z * ca) * se;
        fx = Math.max(fx, Math.abs(rx - ccx));
        fy = Math.max(fy, Math.abs(ry - ccy));
      }
      camera.focusZoom = VIEW_HALF / Math.max(fy * 1.12, (fx * 1.12) / aspect);
    } else camera.focusZoom = camera.fitZoom;
    camera.minZoom = camera.fitZoom * 0.85;
    camera.maxZoom = camera.fitZoom * 5;
    if (!camera.userZoom) camera.zoomGoal = defaultZoom();
    camera.zoomGoal = Math.min(camera.maxZoom, Math.max(camera.minZoom, camera.zoomGoal));
    if (!camera.zoomInit) { camera.zoom = camera.zoomGoal; camera.zoomInit = true; }
  }

  function setFrontZ(z) {
    if (camera.frontZ === z) return;
    camera.frontZ = z;
    computeFit();
  }

  function defaultZoom() {
    const portrait = camera.vh > camera.vw;
    const base = camera.fitZoom * (portrait ? 2.4 : camera.vw < 900 ? 1.5 : 1.0);
    // 운영 영역 맞춤과 기존 기본값 중 더 가까운 쪽 (단 매장 전체 맞춤의 3배는 넘지 않게)
    return Math.min(camera.fitZoom * 3, Math.max(base, camera.focusZoom || 0));
  }

  /** 운영 중인 영역(월드 px 사각형)이 바뀌면 기본 줌을 다시 잡는다 (사용자가 직접 줌을 바꿨으면 그대로 둔다) */
  function setFocusRect(rect) {
    const key = `${rect.x},${rect.y},${rect.w},${rect.h}`;
    if (camera.focusKey === key) return;
    camera.focusKey = key;
    camera.focusRect = rect;
    computeFit();
  }

  function applyCamera() {
    const halfH = VIEW_HALF / camera.zoom;
    const halfW = halfH * (camera.vw / camera.vh);
    cam.left = -halfW; cam.right = halfW; cam.top = halfH; cam.bottom = -halfH;
    cam.updateProjectionMatrix();
    const dist = 220; // 정사영이라 거리는 화면 크기와 무관. 멀리 둬야 줌아웃 때 화면 아래(카메라 쪽) 땅이 근평면에 잘리지 않는다
    _camOffset.set(Math.sin(camera.az) * Math.cos(camera.el), Math.sin(camera.el), Math.cos(camera.az) * Math.cos(camera.el)).multiplyScalar(dist);
    // 큰 사건(승급·칭호·우승) 때만 0.4초 살짝 흔들림 — 연출만, 설정 「흔들림·번쩍임 줄이기」면 부르지 않는다
    let sx = 0, sz = 0;
    if (shakeAmp > 0) {
      const now = performance.now();
      const k = 1 - (now - shakeAt) / 400;
      if (k > 0) { sx = shakeAmp * k * Math.sin(now * 0.06); sz = shakeAmp * k * Math.cos(now * 0.077); } else shakeAmp = 0;
    }
    cam.position.set(camera.target.x + sx + _camOffset.x, _camOffset.y, camera.target.z + sz + _camOffset.z);
    cam.lookAt(camera.target.x + sx, 0, camera.target.z + sz);
    cam.updateMatrixWorld();
  }
  let shakeAt = 0, shakeAmp = 0;
  function shake(amp = 0.18) {
    shakeAmp = Math.min(0.4, Math.max(0, Number(amp) || 0));
    shakeAt = performance.now();
  }

  // 줌아웃으로 매장 전체가 보일 땐 가운데 고정, 확대할수록 팬 가능 범위가 넓어진다 (빈 바깥만 보이는 일 방지)
  const FLOOR_ZC = (SZ(BACK_WALL_Y) + 17.5) / 2;
  // 쉬는 날 동네 구경 때 카메라가 갈 수 있는 범위: 동네 건물 대지 전체 + 여백 (끝없이 밀리지 않게, 12-14 검수)
  const TOWN_BOX = STREET.lots.reduce((b, l) => ({
    x0: Math.min(b.x0, l.x0), x1: Math.max(b.x1, l.x1), z0: Math.min(b.z0, l.z0), z1: Math.max(b.z1, l.z1),
  }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity });
  function clampTarget() {
    if (camera.freeLook) { // 쉬는 날 동네 가게 구경: 매장 밖까지 가되 동네 안에서만 (resetSmartCamera 가 풀어 준다)
      camera.target.x = Math.max(TOWN_BOX.x0 - 4, Math.min(TOWN_BOX.x1 + 4, camera.target.x));
      camera.target.z = Math.max(TOWN_BOX.z0 - 4, Math.min(TOWN_BOX.z1 + 4, camera.target.z));
      return;
    }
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
    camera.freeLook = false;
    camera.userZoom = false;
    camera.zoomInit = false;
    camera.az = AZ0;
    camera.el = EL0;
    camera.followBoss = true;
    camera.centered = false;
    camera.lastNow = null;
    camera.sized = false;
    needsResize = true;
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

  function centerOn(wx, wy, { free = false } = {}) {
    camera.freeLook = Boolean(free);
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

  /** 벽면 글자 배지(간판·현수막)를 판이 화면에서 기운 각도만큼 같이 기울인다 (x 방향으로 놓인 판 기준). */
  function tiltBadge(key, y, z) {
    const b = badges.get(key);
    if (!b) return;
    const p0 = projectScene(-1, y, z), x0 = p0.sx, y0 = p0.sy;
    const p1 = projectScene(1, y, z);
    const tilt = Math.round(Math.atan2(p1.sy - y0, p1.sx - x0) * 1800 / Math.PI) / 10;
    if (b.tilt !== tilt) { b.el.style.setProperty("--tilt", `${tilt}deg`); b.tilt = tilt; }
  }

  // ── 배지 풀 (뷰포트·HUD 안전 영역 밖 배지는 깔끔하게 숨겨 잘림/겹침 방지) ────
  function badge(key, cls, html, x, y, z, { dy = 0, click = null, optional = false, bar = null } = {}, avoid = null) {
    if (badgesHidden) return null;
    if (optional && deferredBadges) {
      deferredBadges.push([key, cls, html, x, y, z, { dy, click, bar }]);
      return null;
    }
    let b = badges.get(key);
    if (!b) {
      const el = document.createElement("div");
      el.className = `tv3-badge ${cls}`;
      el.style.display = "none";
      overlay.append(el);
      b = { el, cls, html: null, w: 0, h: 0, x: NaN, y: NaN, shown: false, frame: 0, barEl: null, barPct: -1, barLow: -1 };
      badges.set(key, b);
    }
    if (b.cls !== cls) { b.el.className = `tv3-badge ${cls}`; b.cls = cls; b.html = null; b.w = 0; b.barEl = null; b.barPct = -1; b.barLow = -1; }
    if (b.html !== html || !b.w) {
      // 말풍선 숫자(주문 순번·남은 초)는 글자 폭이 같으니(tabular-nums) 숫자를 0으로 바꿔 크기 기억을 같이 쓴다.
      // 숫자가 바뀔 때마다 새로 재면 프레임 중간에 화면 계산이 강제로 일어났다 (12-18 점검)
      const sizeKey = cls.includes("tv3-bubble") ? `${cls}\n${html.replace(/\d/g, "0")}` : `${cls}\n${html}`;
      // 크기를 이미 아는 내용이면 재려고 잠깐 보이게 했다 숨기는 일도 건너뛴다
      const wasHidden = !b.shown && !badgeSizes.has(sizeKey);
      if (wasHidden) { b.el.style.visibility = "hidden"; b.el.style.display = ""; }
      if (b.html !== html) {
        b.el.innerHTML = html;
        b.html = html;
        b.barEl = b.el.querySelector(".tv3-patience, .tv3-fatigue");
        b.barPct = -1;
        b.barLow = -1;
      }
      if (bar && b.barEl) {
        if (b.barPct !== bar.pct) { b.barEl.style.setProperty("--p", `${bar.pct}%`); b.barPct = bar.pct; }
        if (b.barLow !== bar.low) { b.barEl.dataset.low = String(bar.low); b.barLow = bar.low; }
      }
      sizeBadge(b, sizeKey);
      if (wasHidden) { b.el.style.display = "none"; b.el.style.visibility = ""; }
    } else if (bar && b.barEl) {
      if (b.barPct !== bar.pct) { b.barEl.style.setProperty("--p", `${bar.pct}%`); b.barPct = bar.pct; }
      if (b.barLow !== bar.low) { b.barEl.dataset.low = String(bar.low); b.barLow = bar.low; }
    }
    _proj.set(x, y, z).project(cam);
    const sx = Math.round((_proj.x + 1) * 0.5 * camera.vw);
    let sy = Math.round((1 - _proj.y) * 0.5 * camera.vh + dy);
    const mobile = camera.vw <= 768;
    const topSafe = mobile ? 114 : 92;
    const bottomSafe = camera.vh - (mobile ? 84 : 90);
    const w = b.w || 40;
    const halfW = w / 2;
    const h = b.h || 24;
    const left = Math.round(Math.max(6, Math.min(camera.vw - w - 6, sx - halfW)));
    let blocked = false;
    if (avoid) {
      const overlaps = (y) => avoid.some((a) => left < a.x + a.w && left + w > a.x && y - h < a.y + a.h && y > a.y);
      if (overlaps(sy)) {
        if (click && sy + 36 <= bottomSafe && !overlaps(sy + 36)) sy += 36;
        else if (click && !overlaps(sy - 36)) sy -= 36;
        else blocked = true;
      }
    }
    if (sx < 16 || sx > camera.vw - 16 || sy - h < topSafe || sy > bottomSafe || blocked) {
      if (b.shown) { b.el.style.display = "none"; b.shown = false; }
      b.frame = badgeFrame;
      return b;
    }
    if (left !== b.x || sy !== b.y) {
      b.el.style.transform = `translate3d(${left}px, ${sy - h}px, 0)`;
      b.x = left;
      b.y = sy;
    }
    if (!b.shown) { b.el.style.display = ""; b.shown = true; }
    b.frame = badgeFrame;
    if (click) {
      const pad = mobile ? 10 : 6;
      const cw = Math.max(w + pad * 2, 52), ch = Math.max(h + pad * 2, 52);
      hitTargets.push({ x: left + halfW - cw / 2, y: sy - h / 2 - ch / 2, w: cw, h: ch, ...click });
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
    if (b.cls !== cls) { b.el.className = `tv3-badge ${cls}`; b.cls = cls; }
    if (b.html !== html) { b.el.innerHTML = html; b.html = html; sizeBadge(b, `${cls}\n${html}`); }
    if (sx !== b.x || sy !== b.y) { b.el.style.transform = `translate3d(${sx}px, ${sy}px, 0)`; b.x = sx; b.y = sy; }
    if (!b.shown) { b.el.style.display = ""; b.shown = true; }
    b.frame = badgeFrame;
    if (click) hitTargets.push({ x: sx - 6, y: sy - 6, w: Math.max(52, b.w + 12), h: Math.max(52, b.h + 12), ...click });
  }

  // 안 쓰는 배지는 3초 뒤에 지운다. 예전엔 600프레임 기준이라 느린 기기(19fps = 30초)일수록 DOM 이 쌓였다.
  // 3초 = 번갈아 뜨는 기분 배지가 쉬는 시간(최대 2.4초)보다 길어, 같은 배지를 지웠다 다시 만들지 않는다
  const BADGE_KEEP_MS = 3000;
  function sweepBadge(b, key) {
    if (b.frame === badgeFrame) { b.seen = badgeNow; return; }
    if (b.shown) { b.el.style.display = "none"; b.shown = false; }
    if (badgeNow - (b.seen ?? badgeNow) > BADGE_KEEP_MS) { b.el.remove(); badges.delete(key); }
    else if (b.seen == null) b.seen = badgeNow;
  }
  function sweepBadges() {
    badges.forEach(sweepBadge);
  }

  // ── 정적 디오라마 빌드 (바닥 타일은 2-삼각형 plane 인스턴스로 6배 경량화) ───────
  function floorTiles(b, tint) {
    b.add("box", "std", PALETTE.woodDeep, 0, -0.18, (SZ(BACK_WALL_Y) + 17.5) / 2, 50.4, 0.34, 17.5 - SZ(BACK_WALL_Y) + 0.4);
    for (let ty = BACK_WALL_Y / TILE; ty < GRID_ROWS; ty++) {
      for (let tx = 0; tx < GRID_COLS; tx++) {
        const px = tx * TILE + 8, py = ty * TILE + 8;
        const pair = tint(px, py);
        if (!pair) continue; // 위에 판(구역 바닥)이 통째로 덮는 타일
        const hex = pair[(tx + ty) % 2];
        b.add("plane", "std", hex, SX(px), 0.0, SZ(py), 0.985, 1, 0.985);
      }
    }
  }

  /**
   * 구역 바닥 판: 칸막이(사각형 가장자리)에 딱 맞춰 깐다. 체크 무늬는 구역 원점에서 시작하고
   * 끝줄은 남는 만큼만 (타일 격자와 구역 경계가 어긋나 색이 칸막이 밖으로 새던 문제).
   */
  function zonePlate(b, r, pair, grout) {
    const x0 = SX(r.x), z0 = SZ(r.y), w = r.w / TILE, h = r.h / TILE;
    b.add("plane", "std", grout, x0 + w / 2, 0.003, z0 + h / 2, w, 1, h);
    for (let v = 0, j = 0; v < h - 0.01; v += 1, j++) {
      const th = Math.min(1, h - v);
      for (let u = 0, i = 0; u < w - 0.01; u += 1, i++) {
        const tw = Math.min(1, w - u);
        b.add("plane", "std", pair[(i + j) % 2], x0 + u + tw / 2, 0.006, z0 + v + th / 2, tw - 0.03, 1, th - 0.03);
      }
    }
  }
  /** 로비 바닥: 구역·매점 판 아래로 통째로 들어가는 칸은 건너뛰고 산 바닥재로 칠한다 */
  function lobbyFloor(b, style, plates) {
    const P = floorPalette(style, "lobby");
    b.add("box", "std", P.grout, 0, -0.18, (SZ(BACK_WALL_Y) + 17.5) / 2, 50.4, 0.34, 17.5 - SZ(BACK_WALL_Y) + 0.4);
    for (let ty = BACK_WALL_Y / TILE; ty < GRID_ROWS; ty++) {
      for (let tx = 0; tx < GRID_COLS; tx++) {
        const px = tx * TILE + 8, py = ty * TILE + 8;
        if (plates.some((r) => tileInside(px, py, r))) continue;
        paintCell(b, style, P, SX(px) - 0.5, SZ(py) - 0.5, 1, 1, tx, ty, 0);
      }
    }
  }
  /** 구역 바닥: 칸막이에 딱 맞는 판 (줄눈 판 위에 칸마다 무늬) */
  function zoneFloor(b, r, style, areaId) {
    const P = floorPalette(style, areaId);
    const x0 = SX(r.x), z0 = SZ(r.y), w = r.w / TILE, h = r.h / TILE;
    b.add("plane", "std", P.grout, x0 + w / 2, 0.003, z0 + h / 2, w, 1, h);
    for (let v = 0, j = 0; v < h - 0.01; v += 1, j++) {
      for (let u = 0, i = 0; u < w - 0.01; u += 1, i++) {
        paintCell(b, style, P, x0 + u, z0 + v, Math.min(1, w - u), Math.min(1, h - v), i, j, 0.006);
      }
    }
    if (style === "carpet" && w > 2 && h > 2) {
      // 카펫 테두리 띠: 가장자리에서 조금 안쪽에 진한 띠 + 안쪽 밝은 실선 (깔개처럼 읽히게)
      const band = mixHex(P.a, "#6B5560", 0.14), line = mixHex(P.a, "#FFFFFF", 0.35), y = 0.0085;
      for (const [bx, bz, bw, bh] of [[x0 + w / 2, z0 + 0.32, w - 0.5, 0.14], [x0 + w / 2, z0 + h - 0.32, w - 0.5, 0.14], [x0 + 0.32, z0 + h / 2, 0.14, h - 0.78], [x0 + w - 0.32, z0 + h / 2, 0.14, h - 0.78]]) {
        b.add("plane", "std", band, bx, y, bz, bw, 1, bh);
      }
      for (const [bx, bz, bw, bh] of [[x0 + w / 2, z0 + 0.48, w - 0.86, 0.03], [x0 + w / 2, z0 + h - 0.48, w - 0.86, 0.03], [x0 + 0.48, z0 + h / 2, 0.03, h - 0.99], [x0 + w - 0.48, z0 + h / 2, 0.03, h - 0.99]]) {
        b.add("plane", "std", line, bx, y, bz, bw, 1, bh);
      }
    }
  }
  /** 구역 조명 (축 13): 구역 네 모서리 위 높이 매단 등 4개 — 좌석 위를 가리지 않게 모서리만. 밤에 빛난다 */
  const LIGHT_LOOK = {
    warm: { shade: "#F6E3B8", bulb: "#FFE6A0", pool: "#FFF1CF" },
    iron: { shade: "#7D7772", rim: "#F3E6CF", bulb: "#FFE2A8", pool: "#FBEBD0", cone: true },
    hanji: { shade: "#FBF3E2", bulb: "#FFF3D6", pool: "#FBF3E2", frame: "#B48A64" },
    rgb: { shade: "#C3B3F5", bulb: "#E6DDFB", pool: "#E6DDFB", ring: ["#8FE6F2", "#F6A6D6", "#C3B3F5", "#A6EBC4"] },
  };
  function zoneLights(b, r, style, night, floorHex = "#E8E2DA") {
    const L = LIGHT_LOOK[style];
    if (!L) return;
    const x0 = SX(r.x), z0 = SZ(r.y), w = r.w / TILE, h = r.h / TILE;
    const pts = [[x0 + 0.7, z0 + 0.7], [x0 + w - 0.7, z0 + 0.7], [x0 + 0.7, z0 + h - 0.7], [x0 + w - 0.7, z0 + h - 0.7]];
    pts.forEach(([x, z], k) => {
      const lampY = 2.25;
      b.add("box", "std", "#7A7480", x, lampY + 0.55, z, 0.025, 1.0, 0.025); // 줄
      if (L.cone) {
        // 철갓 펜던트: 넓은 원뿔 갓 + 안쪽 크림 테
        b.add("dome", "std", L.shade, x, lampY - 0.02, z, 0.62, 0.36, 0.62);
        b.add("cyl", "std", L.rim, x, lampY - 0.03, z, 0.56, 0.02, 0.56);
      } else if (L.frame) {
        // 한지 등: 통통한 상자 등 + 나무 틀 (위·아래·네 기둥)
        b.add("box", night ? "glow" : "std", L.shade, x, lampY, z, 0.56, 0.62, 0.56);
        for (const yy of [-0.32, 0.32]) b.add("box", "std", L.frame, x, lampY + yy, z, 0.62, 0.05, 0.62);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add("box", "std", L.frame, x + dx * 0.29, lampY, z + dz * 0.29, 0.04, 0.62, 0.04);
      } else if (L.ring) {
        // RGB 링: 크게, 낮에도 파스텔로 보이게
        b.add("ring", night ? "glow" : "std", night ? L.ring[k % L.ring.length] : L.shade, x, lampY, z, 0.85, 0.85, 0.85, 0, Math.PI / 2);
      } else b.add("ball", "std", L.shade, x, lampY + 0.06, z, 0.5, 0.34, 0.5);
      b.add("ball", night ? "glow" : "std", L.bulb, x, lampY - 0.1, z, 0.2, 0.2, 0.2);
      // 밤: 등 아래 바닥 빛 웅덩이 (크게)
      if (night) b.add("disc", "std", mixHex(floorHex, L.ring ? L.ring[k % L.ring.length] : L.pool, 0.35), x, 0.012, z, 2.2, 0.005, 2.2);
    });
  }
  /**
   * 매점 오픈키친 조명: 홀 쪽 픽업 카운터 위 버터색 펜던트 3개. 노을부터 켜지고(발광 + 카운터·바닥 빛),
   * 낮엔 꺼진 갓만. 정적 장면이라 phase 가 바뀔 때만 다시 그린다
   */
  function kitchenLights(b, lit) {
    const cb = COUNTER_BOX;
    const xa = SX(cb.x + 16) + 0.9, xb = SX(cb.x + cb.w) - 0.9, z = SZ(cb.y) + 0.47;
    for (let i = 0; i < 3; i++) {
      const x = xa + ((xb - xa) * i) / 2, lampY = 2.35;
      b.add("box", "std", "#7A7480", x, lampY + 0.5, z, 0.025, 0.9, 0.025); // 줄
      b.add("dome", "std", "#F3D98E", x, lampY, z, 0.5, 0.3, 0.5);
      b.add("cyl", "std", "#FFF6E2", x, lampY - 0.01, z, 0.44, 0.02, 0.44);
      b.add("ball", lit ? "glow" : "std", lit ? "#FFE3A0" : "#F7EBCB", x, lampY - 0.08, z, 0.22, 0.22, 0.22);
      // 빛 웅덩이는 홀 쪽(카운터 앞, 손님이 서는 곳)에 — 주방 안쪽은 카운터에 가려 안 보인다
      if (lit) b.add("disc", "ghost", "#FFF1CC", x, 0.03, z - 1.45, 1.8, 0.005, 1.4);
    }
  }
  /** 타일(16px 칸)이 사각형 안에 통째로 들어가면 아래 나무 타일을 생략 */
  const tileInside = (px, py, r) => px - 8 >= r.x && px + 8 <= r.x + r.w && py - 8 >= r.y && py + 8 <= r.y + r.h;

  /** 매장 밖 "길모퉁이": 앞·오른쪽 보도 + 차도 + 횡단보도 + 가로수·가로등 + 이웃 건물 (허공 대신 장소감) */
  function exterior(b, phase, y0 = 0, season = "summer", weather = "") {
    const night = phase === "night";
    const sea = SEASON_OUTDOOR[season] || SEASON_OUTDOOR.summer;
    const wx = WEATHER_OUTDOOR[weather] || null; // 비·눈 오는 날 보도·차도·잔디 색
    // 지면 (세이지 잔디) · 차도 · 보도 · 골목 — 전부 STREET 표 한 곳에서 (건물이 길 위에 올라가지 않게)
    b.add("box", "std", wx ? wx.grass : sea.grass, 0, y0 - 0.45, 0, 600, 0.5, 600);
    const rect = (r, hex, y, hgt, m = "std") => b.add("box", m, hex, (r.x0 + r.x1) / 2, y0 + y, (r.z0 + r.z1) / 2, r.x1 - r.x0, hgt, r.z1 - r.z0);
    for (const r of STREET.roads) rect(r, wx ? wx.road : "#BDB4C8", -0.17, 0.1);
    // 인도·골목: 한국 보도블록 무늬 (제미나이 3차). 비·눈 오는 날 색은 무늬 위에 덮인다
    for (const r of STREET.walks) rect(r, wx ? wx.walk : "#EFE6DC", -0.12, 0.24, "paverWalk");
    for (const r of STREET.alleys) rect(r, "#E6DBD0", -0.1, 0.2, "paverAlley");
    for (const r of LOT_SIDE_PAVES) rect(r, "#E6DBD0", -0.1, 0.2, "paverAlley"); // 건물 옆 틈 포장
    // 횡단보도 앞 노란 점형 점자블록 (연석 바로 안쪽, 횡단보도 폭만큼)
    for (const r of TACTILE_PADS) rect(r, PAVER_LOOK.tactile.base, 0.006, 0.01, "paverTactile");
    // 차선 (교차로 안은 비운다)
    for (let x = -150; x <= 160; x += 3.2) if (x < 29.5 || x > 40) b.add("box", "std", PALETTE.butter, x, y0 - 0.11, 26.6, 1.6, 0.02, 0.18);
    for (let z = -150; z <= 160; z += 3.2) if (z < 21.5 || z > 31.7) b.add("box", "std", PALETTE.butter, 34.8, y0 - 0.11, z, 0.18, 0.02, 1.6);
    // 연석 (차도와 닿는 보도 가장자리마다). 보도 줄눈은 보도블록 무늬가 대신한다 (옛 줄눈 상자 약 70개 제거)
    const curb = (x0, x1, z0, z1) => b.add("box", "std", PALETTE.cream, (x0 + x1) / 2, y0 - 0.06, (z0 + z1) / 2, Math.max(0.2, x1 - x0), 0.12, Math.max(0.2, z1 - z0));
    curb(-300, 31.2, 23, 23); curb(38.4, 300, 23, 23); curb(-300, 31.2, 30.2, 30.2); curb(38.4, 300, 30.2, 30.2);
    curb(31.2, 31.2, -300, 23); curb(31.2, 31.2, 30.2, 300); curb(38.4, 38.4, -300, 23); curb(38.4, 38.4, 30.2, 300);
    // 횡단보도 (모퉁이 양쪽: 앞 차도 · 옆 차도)
    for (let i = 0; i < 6; i++) b.add("box", "std", PALETTE.white, 28.6, y0 - 0.1, 24 + i * 0.8 + 0.4, 4.4, 0.02, 0.45);
    for (let i = 0; i < 8; i++) b.add("box", "std", PALETTE.white, 31.8 + i * 0.85, y0 - 0.1, 20.4, 0.45, 0.02, 4.4);
    // 가로수 · 가로등 (부드러운 몽글 봉제 수관 + 원형 접지 그림자)
    for (const [x, z] of [[-20, 20.8], [-11, 20.8], [9, 20.8], [18, 20.8], [28.8, 10], [28.8, -2], [28.8, -12]]) {
      drawFixture(b, "street_tree", x, z, null, { hi: true, seed: x, season }, 0, 2.2, 2.2, y0);
    }
    for (const [x, z] of [[-15.5, 22.4], [4.5, 22.4], [24, 22.4], [30.6, 4], [30.6, -8],
      // 동네 안길 가로등 (샛길 어귀 · 왼쪽 안길)
      [-13.5, -27.2], [0, -27.2], [12, -27.2], [-28, -32.4], [-39.2, -10], [-39.2, 6]]) streetLamp(b, x, z, night, y0);
    // 길 건너 보도 가로수 (경쟁점 자리 앞은 비운다) · 옆 차도 건너 작은 공원
    for (const [x, z] of [[-26, 31.6], [-17, 31.6], [10, 31.6], [20, 31.6], ...FAR_TREES, [45, -16], [48.5, -6], [44.8, 4], [50, 12], [53, -24],
      [-50, -47], [-38, -46.5], [-28, -47], [-18, -48], [-7, -47], [3, -48], [13, -47], [23, -48],
      // 안길 마당 나무 (건물 사이 빈 마당 · 왼쪽 모퉁이)
      [-7, -38.5], [10.5, -37], [-45, -36], [-29.5, -40.5], [-52, -30], [-51, -2], [-60, -14], [-60, 8]]) {
      drawFixture(b, "street_tree", x, z, null, { seed: x, season }, 0, 2.2, 2.2, y0);
    }
    for (let i = 0; i < 26; i++) b.add("bush", "plush", i % 2 ? sea.leaf : sea.leafDeep, 42.6, y0 + 0.5, -26 + i * 1.6, 1.4, 1.0, 1.4, i);
    for (const [x, z, hex] of [[46.5, -1, PALETTE.pink], [47.4, -0.4, PALETTE.butter], [46.9, 0.2, PALETTE.lavender], [51, 6, PALETTE.pink], [51.8, 6.6, PALETTE.butter]]) {
      b.add("disc", "plush", "#C9A98A", x, y0 + 0.06, z, 1.1, 0.1, 1.1);
      b.add("ball", "plush", hex, x, y0 + 0.32, z, 0.5, 0.42, 0.5);
    }
    // 옆 보도 버스 정류장 (모퉁이 가까이)
    b.add("box", "std", PALETTE.lavender, 29.9, y0 + 2.3, 13.2, 1.6, 0.14, 3.4);
    for (const dz of [-1.5, 1.5]) b.add("box", "std", "#8E84A4", 30.5, y0 + 1.15, 13.2 + dz, 0.1, 2.3, 0.1);
    b.add("box", "glass", "#E8F3FF", 29.15, y0 + 1.3, 13.2, 0.05, 1.7, 3.2);
    b.add("box", "std", PALETTE.woodWarm, 29.6, y0 + 0.5, 13.2, 0.5, 0.1, 2.4);
    b.add("cyl", "std", "#8E84A4", 30.7, y0 + 1.3, 15.5, 0.06, 2.6, 0.06);
    b.add("cyl", "std", PALETTE.mint, 30.7, y0 + 2.6, 15.5, 0.5, 0.06, 0.5, 0, Math.PI / 2);
    farSide(b, y0, night, sea, wx ? wx.walk : "#EFE6DC");
    // 계절 바닥 흩뿌림(꽃잎·낙엽·눈 더미, 여름은 없음) · 공원 계절 소품 1개
    for (let i = 0; i < SEASON_GROUND_SPOTS.length; i++) {
      const [x, z] = SEASON_GROUND_SPOTS[i];
      seasonAt(b, x, z, y0, (bb) => SEASON_MODELS.ground(bb, 0, 0, season, i));
    }
    seasonAt(b, SEASON_LANDMARK[0], SEASON_LANDMARK[1], y0, (bb) => SEASON_MODELS.landmark(bb, 0, 0, season));
    // 건물 옆 골목 생활 소품 (화단은 계절마다 꽃이 바뀐다)
    for (let i = 0; i < ALLEY_SPOTS.length; i++) {
      const sp = ALLEY_SPOTS[i];
      seasonAt(b, sp.x, sp.z, y0, (bb) => {
        softShadow(bb, 0, 0, sp.w, sp.d, 0.015);
        ALLEY_MODELS[sp.id](bb, 0, 0, season, sp);
      }, sp.ry);
    }
    // 비·눈 오는 날 바닥 (물웅덩이 · 길가 눈 둔덕) — 계절 흩뿌림과 겹치지 않게 1.4칸 옆
    if (weather === "rainy_day" || weather === "snowy_day") {
      for (let i = 0; i < SEASON_GROUND_SPOTS.length; i++) {
        const [x, z] = SEASON_GROUND_SPOTS[i];
        seasonAt(b, x + 1.4, z, y0, (bb) => (weather === "rainy_day" ? WEATHER_MODELS.rainSpot : WEATHER_MODELS.snowSpot)(bb, 0, 0, i));
      }
    }
    // 골목 너머 상가 (뒤·왼쪽) — 정면이 카메라 쪽을 향하는 1층 가게 + 위층
    for (const s of STREET.lots) drawTownLot(b, s, y0, night);
  }

  /**
   * 길 건너 동네 풍경 (앞 차도 건너편, 경쟁 PC방 자리 양옆·뒤). 건물은 STREET.lots 의 far* 칸이 그리고,
   * 여기서는 그 사이를 채우는 낮은 것들만: 뒷길 · 쌈지공원(연못·벤치·꽃밭) · 주차장 · 생울타리 · 가로등.
   */
  function farSide(b, y0, night, sea = SEASON_OUTDOOR.summer, walk = "#EFE6DC") {
    const flat = (x0, x1, z0, z1, hex, y = 0.012, m = "std") => b.add("plane", m, hex, (x0 + x1) / 2, y0 + y, (z0 + z1) / 2, x1 - x0, 1, z1 - z0);
    const R = STREET.rival;
    // 경쟁점 대지: 건물이 작을 때 남는 자리는 타일 깔린 앞마당 (레벨이 오르면 건물이 채운다)
    flat(R.x0, R.x1, R.z0, R.z1, "#EDE4DA", 0.006);
    for (let x = R.x0 + 1.3; x < R.x1; x += 2.6) b.add("box", "std", "#E2D6CA", x, y0 + 0.012, (R.z0 + R.z1) / 2, 0.06, 0.02, R.z1 - R.z0);
    // 뒷길 (대지 뒤 보행로) + 대지 양옆 샛길
    flat(-41, 25.5, 52.4, 55, walk, 0.012, "paverWalk");
    for (let x = -40; x <= 25; x += 2) b.add("box", "std", "#E2D6CA", x, y0 + 0.02, 53.7, 0.06, 0.02, 2.5);
    flat(-16, -14, 32.9, 52.4, walk, 0.012, "paverWalk");
    flat(5.2, 6.8, 32.9, 52.4, walk, 0.012, "paverWalk");
    // 쌈지공원 (경쟁점 오른쪽): 흙길 원 + 연못 + 벤치 + 꽃밭
    const px = 11.8, pz = 37.5;
    flat(7.2, 16.4, 33.6, 41.4, "#DCEBD2");
    b.add("disc", "plush", "#EADCC8", px, y0 + 0.02, pz, 5.6, 0.03, 5.6);
    b.add("disc", "plush", "#F6EEE2", px, y0 + 0.06, pz, 3.3, 0.12, 3.3);
    b.add("disc", "glass", "#BFE6F5", px, y0 + 0.13, pz, 2.8, 0.03, 2.8);
    b.add("ball", "plush", PALETTE.cream, px, y0 + 0.3, pz, 0.7, 0.5, 0.7);
    b.add("ball", "plush", PALETTE.white, px, y0 + 0.62, pz, 0.36, 0.3, 0.36);
    for (const [dx, dz, yaw] of [[-3.3, 0, Math.PI / 2], [3.3, 0, Math.PI / 2], [0, 3.1, 0]]) {
      softShadow(b, px + dx, pz + dz, 1.9, 1.9, y0 + 0.02);
      b.add("box", "std", PALETTE.woodWarm, px + dx, y0 + 0.42, pz + dz, 1.6, 0.1, 0.5, yaw);
      b.add("box", "std", PALETTE.woodDeep, px + dx, y0 + 0.2, pz + dz, 1.3, 0.36, 0.3, yaw);
    }
    for (const [dx, dz, hex] of [[-3.5, -2.9, PALETTE.pink], [-2.6, -3.2, PALETTE.butter], [2.7, -3.1, PALETTE.lavender], [3.6, -2.7, PALETTE.pink],
      [-3.4, 2.9, PALETTE.butter], [3.5, 3.0, PALETTE.lavender]]) {
      b.add("disc", "plush", "#C9A98A", px + dx, y0 + 0.06, pz + dz, 1.0, 0.1, 1.0);
      b.add("ball", "plush", hex, px + dx, y0 + 0.3, pz + dz, 0.46, 0.4, 0.46);
    }
    // 주차장 (공원 오른쪽): 옅은 아스팔트 + 주차선 + 세워 둔 차 두 대
    flat(17.6, 24.8, 33.6, 41.2, "#CFC8D8");
    for (let i = 0; i <= 3; i++) b.add("box", "std", PALETTE.white, 18.0 + i * 2.2, y0 + 0.02, 36, 0.1, 0.02, 3.6);
    car(b, 19.1, 36.2, 0, "#BFE6F5", false);
    car(b, 23.5, 36.2, Math.PI, PALETTE.butter, false);
    // 생울타리: 공원·주차장 뒤 · 주택 마당 앞
    for (let i = 0; i < 11; i++) b.add("bush", "plush", i % 2 ? sea.leaf : sea.leafDeep, 7.6 + i * 1.65, y0 + 0.42, 42, 1.3, 0.84, 1.1, i);
    for (let i = 0; i < 14; i++) b.add("bush", "plush", i % 2 ? sea.leafDeep : sea.leaf, -38.4 + i * 1.6, y0 + 0.42, 33.6, 1.3, 0.84, 1.0, i);
    // 주택 마당 우편함
    for (const [x, z, hex] of [[-20.8, 41.7, PALETTE.coral], [-33.2, 41.7, PALETTE.lavender], [-22.2, 51.7, PALETTE.butter]]) {
      b.add("cyl", "std", "#8E84A4", x, y0 + 0.5, z, 0.08, 1.0, 0.08);
      b.add("box", "plush", hex, x, y0 + 1.08, z, 0.5, 0.36, 0.36);
    }
    // 가로등 (뒷길 · 샛길 · 공원)
    for (const [x, z] of [[-27, 52.8], [-15, 52.8], [6, 52.8], [17, 52.8], [6, 43], [-15, 42], [px, 33.9]]) streetLamp(b, x, z, night, y0);
  }

  /**
   * 길 건너(앞 차도 건너편) 경쟁 PC방. 상태: announced = 공사 현장 · open = 컷어웨이 디오라마(좌석·카운터·입체 간판·행사/사고 연출)
   * · closed = 셔터 + 「임대」. 배지(.tv3-label.is-rival)가 같은 자리 위에 뜨고, 건물 어디를 눌러도 { kind: "rival" } 로 잡힌다.
   */
  const seatGuest = new Map(); // 프레임마다 재사용 (seatId → 앉은 손님)
  const seatSitAt = new Map(); // seatId → { id, at } 손님이 앉은 시각 (새 손님이 앉을 때만 갱신)
  let sitBoot = -1; // 화면을 처음 그릴 때 이미 앉아 있던 손님에겐 아이콘을 띄우지 않는다
  const RIVAL_X = -4.4, RIVAL_Z = 41.9; // 대지 한가운데 (STREET.rival 중심)
  const RIVAL_OX = RIVAL_ORIGIN.x, RIVAL_OZ = RIVAL_ORIGIN.z, RS = RIVAL_SCALE; // 건물 원점 · 배율
  const _rivalRoot = compose(new THREE.Matrix4(), RIVAL_OX, 0, RIVAL_OZ, RS, RS, RS);
  const RIVAL_PICK = Object.freeze({ kind: "rival" });
  const RIVAL_SEATS_BY_LV = [getRivalSeats(1), getRivalSeats(2), getRivalSeats(3)];
  const RIVAL_CLERK_SPOTS = [rivalClerkSpot(1), rivalClerkSpot(2), rivalClerkSpot(3)];
  const RIVAL_VISITOR_SPOTS_BY_LV = [rivalVisitorSpots(1), rivalVisitorSpots(2), rivalVisitorSpots(3)];
  const RIVAL_PATRON_LOOKS = ["212000", "100000", "011100", "023450", "0a0b0c", "300545", "112200", "220110", "310200", "130400"]
    .map((code) => lookForAvatar(code, "customer"));
  const RIVAL_PATRON_DRAW_MAX = 10;
  const RIVAL_PATRON_OPTS = Array.from({ length: 30 }, (_, i) => Object.freeze({
    pick: RIVAL_PICK, scale: 0.84 * RS, noShadow: true, blinkSeed: 0.9 + i * 0.67,
  }));
  const RIVAL_CLERK_LOOKS = [
    lookForStaff("dog_manager"),
    lookForStaff("cat_server"),
    lookForStaff("tech_squirrel"),
  ];
  const RIVAL_CLERK_OPT = Object.freeze({ pick: RIVAL_PICK, scale: 0.86 * RS, blinkSeed: 2.1 });
  const RIVAL_WORKER_LOOK = lookForStaff("bear_cleaner");
  const RIVAL_WORKER_OPT = Object.freeze({ pick: RIVAL_PICK, scale: 0.86 * RS, blinkSeed: 4.3 });
  const RIVAL_VISITOR_OPTS = [
    Object.freeze({ pick: RIVAL_PICK, scale: 0.82 * RS, blinkSeed: 1.5 }),
    Object.freeze({ pick: RIVAL_PICK, scale: 0.82 * RS, blinkSeed: 3.1 }),
  ];

  function rivalBuilding(b, rv, night, day) {
    if (!rv || rv.disabled || rv.status === "none") return;
    const dep = rivalDepth(rv.level);
    softShadow(b, RIVAL_OX, RIVAL_OZ + (dep - 5.5) / 2 * RS, (rivalHalfWidth(rv.level) * 2 + 1.5) * RS, (dep + 1.5) * RS);
    // 디오라마는 원점 기준으로 그리고 통째로 RIVAL_SCALE 배 (사람 크기를 본 매장과 맞춘다)
    b.parent = _rivalRoot;
    drawRivalBuildingModel(b, rv, { night, day, pick: RIVAL_PICK, originX: 0, originZ: 0 });
    b.parent = null;
  }

  function rivalLife(b, rv, t, day) {
    if (!rv || rv.disabled || rv.status === "none") return;
    if (rv.status === "announced") {
      addCharacter(b, RIVAL_WORKER_LOOK, RIVAL_OX + 3.4 * RS, RIVAL_OZ + 0.7 * RS, -Math.PI * 0.45, "idle", t + 0.5, RIVAL_WORKER_OPT);
      return;
    }
    if (rv.status === "closed") return;
    if (rv.status !== "open") return;
    const lvIdx = Math.min(2, Math.max(0, (Number(rv.level) || 1) - 1));
    const seats = RIVAL_SEATS_BY_LV[lvIdx];
    const guests = Math.min(seats.length, rivalGuestCount(rv, day));
    // 캐릭터 한 명이 삼각형 약 3,200개(12-08 재배분 후)라 길 건너 손님은 최대 10명만 그린다 (켜진 모니터 자리에 고르게 나눠 앉힌다)
    const drawn = Math.min(guests, RIVAL_PATRON_DRAW_MAX);
    for (let i = 0; i < drawn; i++) {
      const s = seats[Math.floor((i * guests) / drawn)];
      addCharacter(b, RIVAL_PATRON_LOOKS[i % RIVAL_PATRON_LOOKS.length], RIVAL_OX + s.dx * RS, RIVAL_OZ + s.dz * RS, s.yaw, "sit", t + i * 0.9, RIVAL_PATRON_OPTS[i % RIVAL_PATRON_OPTS.length]);
    }
    addCharacter(
      b,
      RIVAL_CLERK_LOOKS[lvIdx],
      RIVAL_OX + RIVAL_CLERK_SPOTS[lvIdx].dx * RS,
      RIVAL_OZ + RIVAL_CLERK_SPOTS[lvIdx].dz * RS,
      RIVAL_CLERK_SPOTS[lvIdx].yaw,
      "idle",
      t + 1.2,
      RIVAL_CLERK_OPT,
    );
    const promo = rv.promo && rv.promo.until >= day ? rv.promo.kind : null;
    if (promo !== "mishap") {
      const visCount = promo === "event" || promo === "opening" || promo === "pricewar" || promo === "tourney" ? 2 : 1;
      for (let k = 0; k < visCount; k++) {
        const sp = RIVAL_VISITOR_SPOTS_BY_LV[lvIdx][k];
        addCharacter(
          b,
          RIVAL_PATRON_LOOKS[(7 + k * 2 + lvIdx) % RIVAL_PATRON_LOOKS.length],
          RIVAL_OX + sp.dx * RS,
          RIVAL_OZ + sp.dz * RS,
          sp.yaw,
          "idle",
          t + 2.4 + k * 1.1,
          RIVAL_VISITOR_OPTS[k],
        );
      }
    }
  }

  // ── 거리의 생활감: 보도를 걷는 행인 · 차도를 달리는 자동차 (매 프레임, 할당 없음) ─────
  // 행인은 앞 보도 → 모퉁이 → 옆 보도를 따라 걷는다 (두 줄, 서로 반대 방향). 자동차는 차선마다 한 대씩,
  // 교차로를 지나는 시각을 서로 다른 칸(slot)에 둬서 교차로에서 겹치지 않는다.
  const PASSERS = ["212000", "100000", "011100", "023450", "0a0b0c", "300545"].map((code, i) => ({
    look: lookForAvatar(code, "customer"),
    lane: i % 2, // 0 = 바깥 줄(동→북), 1 = 안쪽 줄(북→동, 반대 방향)
    phase: i / 6,
    speed: 1.25 + (i % 3) * 0.18,
  }));
  const WALK_LANES = [
    { fz: 19.2, sx: 27.8 }, // 앞 보도 z · 옆 보도 x
    { fz: 20.25, sx: 26.6 },
  ];
  const ROAD_L = 150, CAR_V = 5.5;
  const CARS = [
    { road: "front", lane: 25.1, dir: 1, enter: 100, slot: 0, hex: "#F4A7B9" },
    { road: "front", lane: 28.1, dir: -1, enter: 40.4, slot: 7, hex: "#9EC3E0" },
    { road: "side", lane: 33.1, dir: 1, enter: 91.8, slot: 13.5, hex: "#FFE08A" },
    { road: "side", lane: 36.5, dir: -1, enter: 48.6, slot: 20, hex: "#B8E0D2" },
  ];
  const CAR_WHEELS = [[-0.52, 0.62], [0.52, 0.62], [-0.52, -0.68], [0.52, -0.68]];
  const CAR_LAMPS = [-0.34, 0.34];
  // 차 부품 위치는 배열을 새로 만들지 않고 이 두 칸에 써서 돌려쓴다 (매 프레임 차 4대 × 부품 9개, 12-09 성능 점검)
  let carPx = 0, carPz = 0;
  function car(b, x, z, yaw, hex, night) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (lx, lz) => { carPx = x + lx * c + lz * s; carPz = z - lx * s + lz * c; };
    const y = -0.12; // 차도 윗면
    b.add("plane", "shade", "#FFFFFF", x, y + 0.012, z, 1.5, 1, 2.6, yaw);
    b.add("box", "plush", hex, x, y + 0.5, z, 1.1, 0.55, 2.1, yaw);
    at(0, -0.15);
    b.add("box", "plush", hex, carPx, y + 0.98, carPz, 0.98, 0.46, 1.15, yaw);
    b.add("box", "glass", "#E8F3FF", carPx, y + 0.98, carPz, 1.0, 0.34, 1.0, yaw);
    b.add("box", "plush", PALETTE.cream, carPx, y + 1.22, carPz, 0.9, 0.06, 1.05, yaw);
    for (let i = 0; i < CAR_WHEELS.length; i++) {
      at(CAR_WHEELS[i][0], CAR_WHEELS[i][1]);
      b.add("ball", "std", "#6E6488", carPx, y + 0.22, carPz, 0.18, 0.44, 0.44, yaw);
    }
    for (let i = 0; i < CAR_LAMPS.length; i++) {
      const lx = CAR_LAMPS[i];
      at(lx, 1.06);
      b.add("ball", night ? "glow" : "std", night ? "#FFF1C4" : PALETTE.white, carPx, y + 0.52, carPz, 0.2, 0.16, 0.06, yaw);
      at(lx, -1.06);
      b.add("ball", night ? "glow" : "std", "#F28B9B", carPx, y + 0.52, carPz, 0.2, 0.12, 0.06, yaw);
    }
  }
  function streetLife(b, t, night) {
    for (const cv of CARS) {
      const off = cv.enter - CAR_V * cv.slot;
      const sd = (((t * CAR_V + off) % ROAD_L) + ROAD_L) % ROAD_L;
      const along = cv.dir > 0 ? -70 + sd : 80 - sd;
      if (cv.road === "front") car(b, along, cv.lane, cv.dir > 0 ? Math.PI / 2 : -Math.PI / 2, cv.hex, night);
      else car(b, cv.lane, along, cv.dir > 0 ? 0 : Math.PI, cv.hex, night);
    }
    for (const p of PASSERS) {
      const ln = WALK_LANES[p.lane];
      const legA = ln.sx + 70, legB = ln.fz + 60, total = legA + legB;
      let d = (((t * p.speed) / total + p.phase) % 1) * total;
      if (p.lane === 1) d = total - d; // 반대 방향
      let x, z, yaw;
      if (d < legA) { x = -70 + d; z = ln.fz; yaw = p.lane === 1 ? -Math.PI / 2 : Math.PI / 2; }
      else { x = ln.sx; z = ln.fz - (d - legA); yaw = p.lane === 1 ? 0 : Math.PI; }
      addCharacter(b, p.look, x, z, yaw, "walk", t * 1.1 + p.phase * 7, { scale: 0.82, blinkSeed: p.phase * 3.1 });
    }
  }

  /** 미해금 구역: 구역별 고유 보호 타프 톤 + 구역 예고 소품(천 덮인 책상 · 사다리 · 톱질 받침대 · 포장된 박스) */
  const ZONE_CONST_THEME = {
    guild: { tarp: "#E6DFF4", strip: "#AE97D8", deck: "#C5B4E3" },
    couple: { tarp: "#F5E1E7", strip: "#E49AB0", deck: "#F2BCCB" },
    solo: { tarp: "#DCEBF7", strip: "#8CB4DB", deck: "#B3D1ED" },
    island: { tarp: "#DCEFE5", strip: "#7FB99D", deck: "#A8D6BF" },
    vip: { tarp: "#F5EBD6", strip: "#D9B46F", deck: "#ECD39D" },
    ...Object.fromEntries(RANK_ZONE_PROPOSALS.map((z) => [z.id, z.constTheme])),
  };
  function constructionZone(b, zone, pick) {
    const { x, y, w, h } = zone.rect;
    const x0 = SX(x), x1 = SX(x + w), z0 = SZ(y), z1 = SZ(y + h);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const theme = ZONE_CONST_THEME[zone.id] || { tarp: "#E6DDD3", strip: "#DFC28D", deck: PALETTE.butter };
    // 구역별 보호 타프 바닥 + 테마 경고 띠
    b.add("box", "std", theme.tarp, cx, 0.012, cz, x1 - x0 - 0.8, 0.02, z1 - z0 - 0.8, 0, 0, 0, pick);
    b.add("box", "std", theme.strip, cx, 0.022, z0 + 0.14, x1 - x0 - 0.5, 0.016, 0.14, 0, 0, 0, pick);
    b.add("box", "std", theme.strip, cx, 0.022, z1 - 0.14, x1 - x0 - 0.5, 0.016, 0.14, 0, 0, 0, pick);
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5;
      b.add("box", "std", i % 2 ? PALETTE.cream : theme.strip, x0 + 0.6 + (x1 - x0 - 1.2) * t, 0.026, z0 + 0.7, 0.9, 0.02, 0.16, 0.6);
    }
    // 앞으로 놓일 좌석 자리: 천을 덮은 책상 (테마 띠)
    for (const s of zone.seats) {
      const L = SEAT_LAYOUT.get(s.id);
      const d = L.desk;
      drawFixture(b, "build_cover_desk", d.x, d.z, pick, { tarp: theme.tarp }, 0, d.w, d.d);
    }
    // 구역별 미리보기 소품 (길드 깃발/원탁 · 커플 트윈 박스 · 1인 방음 부스 · 6인 중앙 허브 · VIP 레드카펫 롤)
    if (zone.id === "guild") {
      b.add("disc", "plush", theme.deck, cx, 0.035, cz, 2.3, 0.04, 2.3, 0, 0, 0, pick);
      for (let i = 0; i < 3; i++) {
        b.add("cyl", "std", PALETTE.woodDeep, x0 + 1.2 + i * 0.65, 0.75, z0 + 1.8, 0.06, 1.5, 0.06, 0, 0, 0, pick);
        b.add("box", "plush", [PALETTE.lavender, PALETTE.pink, PALETTE.butter][i], x0 + 1.38 + i * 0.65, 1.32, z0 + 1.8, 0.36, 0.28, 0.04, 0, 0, 0, pick);
      }
    } else if (zone.id === "couple") {
      b.add("box", "plush", theme.deck, cx - 0.55, 0.36, z0 + 1.8, 0.95, 0.66, 0.72, 0, 0, 0, pick);
      b.add("box", "plush", PALETTE.butter, cx + 0.55, 0.36, z0 + 1.8, 0.95, 0.66, 0.72, 0, 0, 0, pick);
      b.add("ball", "plush", PALETTE.pink, cx, 0.78, z0 + 1.8, 0.42, 0.32, 0.42, 0, 0, 0, pick);
    } else if (zone.id === "solo") {
      b.add("box", "std", theme.strip, x0 + 1.4, 0.85, cz, 0.16, 1.7, 1.9, 0, 0, 0, pick);
      b.add("box", "std", PALETTE.cream, x0 + 1.5, 0.9, cz, 0.06, 1.2, 1.5, 0, 0, 0, pick);
    } else if (zone.id === "island") {
      b.add("cyl", "plush", theme.deck, cx, 0.4, cz, 1.35, 0.8, 1.35, 0, 0, 0, pick);
      b.add("box", "std", PALETTE.cream, cx, 0.86, cz, 0.86, 0.14, 0.86, 0, 0, 0, pick);
    } else if (zone.id === "vip") {
      b.add("cyl", "plush", "#E7A0AC", cx - 0.9, 0.24, z1 - 1.5, 0.44, 1.5, 0.44, Math.PI / 2, 0, 0, pick);
      b.add("box", "glass", "#EDF7FF", cx + 1.0, 0.75, z1 - 1.7, 0.75, 1.5, 0.75, 0, 0, 0, pick);
      b.add("ball", "plush", PALETTE.butter, cx + 1.0, 0.82, z1 - 1.7, 0.36, 0.42, 0.36, 0, 0, 0, pick);
    } else if (RANK_ZONE_PALETTE[zone.id]) {
      drawRankZoneConstruction(b, zone.id, { x0, x1, z0, z1, cx, cz }, pick);
    }
    // 사다리 · 톱질 받침대 · 포장된 PC 박스
    drawFixture(b, "build_ladder", x1 - 2.2, z0 + 2.2);
    drawFixture(b, "build_sawhorse", x0 + 2.4, z1 - 2.0);
    drawFixture(b, "build_pcbox", x1 - 2.0, z1 - 3.15, pick, { deck: theme.deck });
  }

  function shellWalls(b, phase, signTitle, wallStyle = "pastel") {
    const WL = WALL_LOOK[wallStyle] || WALL_LOOK.plain;
    const zb = SZ(BACK_WALL_Y);
    // 뒷벽 · 왼쪽 벽 (높게) / 앞·오른쪽 벽 (낮게 잘라 내부가 보이는 디오라마)
    b.add("box", "std", WL.wall, 0, WALL_H / 2, zb - 0.25, 50.6, WALL_H, 0.5);
    b.add("box", "std", PALETTE.woodWarm, 0, 0.18, zb + 0.02, 50.4, 0.36, 0.06);
    b.add("box", "std", PALETTE.lavender, 0, WALL_H + 0.06, zb - 0.25, 50.8, 0.14, 0.62);
    b.add("box", "std", WL.wall, -25.3, WALL_H / 2, (zb + 17.5) / 2, 0.5, WALL_H, 17.5 - zb + 0.5);
    b.add("box", "std", PALETTE.lavender, -25.3, WALL_H + 0.06, (zb + 17.5) / 2, 0.62, 0.14, 17.5 - zb + 0.6);
    b.add("box", "std", PALETTE.woodWarm, -25.03, 0.18, (zb + 17.5) / 2, 0.06, 0.36, 17.5 - zb);
    // 웨인스코팅(하부 패널) + 체어레일 + 세로 패널 줄눈 — 벽지마다 색·높이가 다르다 (원목 패널은 허리 위까지)
    const wainH = WL.tall ? 1.5 : 0.9, wainY = 0.17 + wainH / 2, railY = 0.19 + wainH;
    const seamStep = WL.tall ? 0.8 : 2;
    b.add("box", "std", WL.wain, 0, wainY, zb + 0.03, 50.4, wainH, 0.04);
    b.add("box", "std", PALETTE.cream, 0, railY, zb + 0.06, 50.4, 0.07, 0.08);
    b.add("box", "std", WL.wain, -25.02, wainY, (zb + 17.5) / 2, 0.04, wainH, 17.5 - zb);
    b.add("box", "std", PALETTE.cream, -24.99, railY, (zb + 17.5) / 2, 0.08, 0.07, 17.5 - zb);
    for (let x = -24; x <= 24; x += seamStep) b.add("box", "std", WL.seam, x, wainY, zb + 0.055, 0.05, wainH - 0.1, 0.02);
    for (let z = Math.ceil(zb) + 1; z <= 17; z += seamStep) b.add("box", "std", WL.seam, -25.0, wainY, z, 0.02, wainH - 0.1, 0.05);
    // 윗벽 무늬 (창문·액자가 앞에 놓인다)
    const top = railY + 0.06, upH = WALL_H - 0.17 - top, upY = top + upH / 2;
    const zLeft0 = zb + 0.5, zLeft1 = 17.2;
    if (WL.stripe) {
      for (let x = -24.75; x <= 24.8; x += 1) b.add("box", "std", WL.stripe, x, upY, zb + 0.008, 0.42, upH, 0.012);
      for (let z = zLeft0; z <= zLeft1; z += 1) b.add("box", "std", WL.stripe, -25.044, upY, z, 0.012, upH, 0.42);
    }
    if (WL.dot) {
      for (let row = 0; row < 3; row++) {
        const y = top + 0.32 + row * (upH - 0.5) / 2;
        const off = row % 2 ? 0.4 : 0;
        for (let x = -24.6 + off; x <= 24.8; x += 0.8) b.add("cyl", "std", WL.dot, x, y, zb + 0.01, 0.22, 0.012, 0.22, 0, Math.PI / 2);
        for (let z = zLeft0 + off; z <= zLeft1; z += 0.8) b.add("cyl", "std", WL.dot, -25.04, y, z, 0.22, 0.012, 0.22, 0, 0, Math.PI / 2);
      }
    }
    if (WL.star) {
      for (let k = 0; k < 90; k++) {
        const hsh = fhash(k, 11, 5);
        const y = top + 0.15 + ((hsh % 97) / 97) * (upH - 0.3);
        const s = 0.14 + ((hsh >> 8) % 4) * 0.05;
        const rot = ((hsh >> 11) % 6) * 0.4;
        if (k < 58) b.add("cyl5", "std", WL.star, -24.6 + (k / 57) * 49.2 + (((hsh >> 4) % 7) - 3) * 0.08, y, zb + 0.01, s, 0.012, s, 0, Math.PI / 2, rot);
        else b.add("cyl5", "std", WL.star, -25.04, y, zLeft0 + ((k - 58) / 31) * (zLeft1 - zLeft0), s, 0.012, s, rot, 0, Math.PI / 2);
      }
    }
    if (WL.led) {
      // 체어레일 자리 LED 띠 + 윗벽 세로 LED 줄 (밤에만 빛난다)
      const night = phase === "night";
      const ledMat = night ? "glow" : "std";
      for (let x = -24.5, k = 0; x <= 24.6; x += 2.45, k++) {
        const col = night ? WL.led[k % WL.led.length] : WL.ledDay || WL.seam;
        b.add("box", ledMat, col, x, railY, zb + 0.09, 2.4, 0.06, 0.04);
        if (k % 2 === 0) b.add("box", ledMat, col, x, upY, zb + 0.02, 0.06, upH * 0.8, 0.03);
      }
      for (let z = zLeft0, k = 0; z <= zLeft1; z += 2.45, k++) {
        const col = night ? WL.led[k % WL.led.length] : WL.ledDay || WL.seam;
        b.add("box", ledMat, col, -24.96, railY, z, 0.04, 0.06, 2.4);
        if (k % 2 === 0) b.add("box", ledMat, col, -25.03, upY, z, 0.03, upH * 0.8, 0.06);
      }
    }
    if (WL.brick) {
      // 벽면보다 살짝 튀어나온 벽돌 (줄마다 반 장씩 엇갈림)
      const bw = 0.78, bh = 0.26, rows = Math.floor(upH / (bh + 0.05));
      for (let r = 0; r < rows; r++) {
        const y = top + 0.04 + r * (bh + 0.05) + bh / 2, off = r % 2 ? bw / 2 : 0;
        for (let x = -24.8 + off; x <= 24.4; x += bw + 0.05) b.add("box", "std", WL.brick[fhash(Math.round(x * 10), r) % 3], x + bw / 2, y, zb + 0.03, bw, bh, 0.06);
        for (let z = zLeft0 + off; z <= zLeft1 - bw; z += bw + 0.05) b.add("box", "std", WL.brick[fhash(Math.round(z * 10), r, 2) % 3], -25.02, y, z + bw / 2, 0.06, bh, bw);
      }
    }
    if (WL.lattice) {
      // 한지 위 나무 창살: 세로 살 + 가로 살 (입체)
      // 띠살: 가는 세로 살을 촘촘히, 2.4칸마다 굵은 기둥
      for (let x = -24.6, k = 0; x <= 24.7; x += 0.4, k++) b.add("box", "std", WL.lattice, x, upY, zb + 0.03, k % 6 ? 0.03 : 0.09, upH, k % 6 ? 0.03 : 0.07);
      for (let z = zLeft0, k = 0; z <= zLeft1; z += 0.4, k++) b.add("box", "std", WL.lattice, -25.02, upY, z, k % 6 ? 0.03 : 0.07, upH, k % 6 ? 0.03 : 0.09);
      for (let k = 1; k <= 3; k++) {
        const y = top + (upH * k) / 4;
        b.add("box", "std", WL.lattice, 0, y, zb + 0.035, 49.6, 0.05, 0.05);
        b.add("box", "std", WL.lattice, -25.025, y, (zLeft0 + zLeft1) / 2, 0.05, 0.05, zLeft1 - zLeft0);
      }
    }
    b.add("box", "std", PALETTE.cream, 0, WALL_H - 0.12, zb + 0.06, 50.4, 0.1, 0.1);
    // 벽 장식: 대형 게임 포스터 · e스포츠 트로피 선반 · 유리 피규어 진열장 · 벽시계 (창문/간판/배전반 사이)
    // 13·14차 업그레이드 대상: 벽 장식은 고정 설비 모델(wall_*). 뒷벽은 앞 = +Z, 왼쪽 벽(벽면 x = -25.05)은 ry = π/2
    const frames = [[-18.1, PALETTE.pink, PALETTE.mint, 1.25, 1.6], [-12.8, PALETTE.butter, PALETTE.lavender, 1.3, 1.6], [16.95, PALETTE.lavender, PALETTE.butter, 1.15, 1.7], [-23.65, "#9BC8EC", PALETTE.pink, 1.85, 1.95], [23.0, "#8B7CB3", PALETTE.butter, 2.75, 1.8]];
    for (const [fx, a, c, fw, fh] of frames) drawFixture(b, "wall_frame", fx, zb + 0.15, null, { h: fh, bg: a, accent: c, glow: fw > 1.8 }, 0, fw);
    // 뒷벽 e스포츠 트로피 선반 (x=5.6 빈 벽) · 벽시계
    drawFixture(b, "wall_trophy", 5.6, zb + 0.25);
    drawFixture(b, "wall_clock", -6.2, zb + 0.15);
    // 왼쪽 벽: 진열 선반(±6) + 대형 포스터 2종(-10.8, 11.4) + 유리 콜렉터블 진열장(0)
    const LEFT = Math.PI / 2;
    for (const sz of [-6, 6]) drawFixture(b, "wall_shelf", -24.75, sz, null, {}, LEFT);
    for (const [pz, bgCol, orbCol] of [[-10.8, "#F2B6C6", PALETTE.butter], [11.4, "#9CC4E2", PALETTE.pink]]) drawFixture(b, "wall_frame", -24.9, pz, null, { h: 1.74, bg: bgCol, accent: orbCol, big: true }, LEFT, 2.72);
    drawFixture(b, "wall_case", -24.7, 0, null, {}, LEFT);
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
    drawFixture(b, "shop_entrance", 0, 18.4);
    // 입구 옆 돌출형 PC 간판 (길에서 「PC방」으로 읽히게): 기둥 + 세로 판 + 양면 모니터 아이콘. 밤엔 화면이 빛난다
    drawFixture(b, "shop_pc_sign", 4.4, 18.35, null, { phase });
    }
    // 창문 (반투명 유리 + 하늘색 패널)
    for (const wx of [44, 124, 214, 514, 604, 686]) drawFixture(b, "wall_window", SX(wx + 26), zb + 0.25, null, { phase });
    // 가랜드 전구 (뒷벽 상단)
    for (const [x0, x1] of [[-24, -7], [7, 24]]) drawFixture(b, "wall_garland", (x0 + x1) / 2, zb + 0.15, null, { phase }, 0, x1 - x0);
    // 간판 보드 (글자는 HTML 배지 — 간판 폭 확장으로 자간 여유)
    drawFixture(b, "wall_signboard", 0, zb + 0.15);
    void signTitle;
  }

  function seatsAndZones(b, state, unlockedSet, night = false) {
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
        constructionZone(b, zone, pick);
        crate(b, x0 + 1.3, z0 + 1.4, 1, pick);
        crate(b, x0 + 2.1, z0 + 1.2, 0.8, pick);
        trafficCone(b, x1 - 1.3, z0 + 1.3);
        trafficCone(b, x0 + 1.3, z1 - 1.3);
        continue;
      }
      // 열린 구역 경계 = 바닥에 박힌 구역색 띠 (서서 걷는 높이의 난간은 없다).
      // 길찾기는 난간을 막지 않아서 예전엔 손님·사장님이 난간을 뚫고 지나갔다 (전체 해금 시 주요 동선 63개 중 48개).
      const accent = ZONE_ACCENT[zone.id] || PALETTE.lavender;
      const inlay = 0.16;
      b.add("box", "std", accent, cx, 0.03, z0 + inlay / 2, x1 - x0, 0.02, inlay);
      b.add("box", "std", accent, cx, 0.03, z1 - inlay / 2, x1 - x0, 0.02, inlay);
      b.add("box", "std", accent, x0 + inlay / 2, 0.03, cz, inlay, 0.02, z1 - z0 - inlay * 2);
      b.add("box", "std", accent, x1 - inlay / 2, 0.03, cz, inlay, 0.02, z1 - z0 - inlay * 2);

      if (zone.id === "starter") {
        // (예전 민트 깔개는 구역 전체를 덮어 사 놓은 바닥재가 안 보였다 → 바닥은 zoneFloor 가 그린다)
        plant(b, x0 + 0.9, z1 - 0.9, 0.8);
        plant(b, x1 - 0.9, z1 - 0.9, 0.8);
      } else if (zone.id === "guild") {
        // 원형 테이블 (모니터 5대가 가장자리에 둘러앉는다) + 가운데 다리 · 접지 그림자
        const gx = SX(GUILD_TABLE.x), gz = SZ(GUILD_TABLE.y), gd = GUILD_TABLE.r * 2;
        softShadow(b, gx, gz, gd + 0.6, gd + 0.6);
        b.add("cyl", "std", PALETTE.woodDeep, gx, 0.36, gz, 0.9, 0.72, 0.9);
        b.add("cyl", "plush", PALETTE.woodWarm, gx, 0.74, gz, gd, 0.08, gd);
        b.add("cyl", "plush", PALETTE.lavender, gx, 0.69, gz, gd + 0.08, 0.05, gd + 0.08);
        b.add("cyl", "plush", "#EFE8F8", gx, 0.785, gz, gd * 0.42, 0.012, gd * 0.42);
      } else if (zone.id === "vip") {
        // 두 줄 사이 통로에 하트·별 러그 (책상·의자와 안 겹치게)
        b.add("disc", "std", "#F7B5CA", SX(72), 0.02, SZ(416), 2.6, 0.03, 1.5);
        b.add("cyl5", "std", PALETTE.butter, SX(148), 0.02, SZ(416), 1.8, 0.03, 1.8);
        b.add("disc", "std", "#D9A57A", SX(120), 0.02, SZ(520), 2.2, 0.03, 1.2);
      } else if (zone.id === "island") {
        b.add("box", "std", PALETTE.lavender, SX(402), 0.4, SZ(128), 16, 0.06, 0.3);
      } else if (RANK_ZONE_PALETTE[zone.id]) {
        drawRankZoneModel(b, zone.id, { x0, x1, z0, z1, cx, cz }, { night, decorOnly: true });
      }

      // 구역 모서리 화분 · 휴지통 (책상·의자와 겹치지 않는 모서리에만)
      if (zone.id !== "starter") {
        const clear = (px, pz) => zoneSeatSlots(zone).every((s) => {
          const L = SEAT_LAYOUT.get(s.id);
          return Math.hypot(px - L.desk.x, pz - L.desk.z) > Math.max(L.span, L.depth) / 2 + 0.9 && Math.hypot(px - L.chair.x, pz - L.chair.z) > 1.3;
        });
        let n = 0;
        for (const [px, pz] of [[x0 + 0.95, z0 + 0.95], [x1 - 0.95, z1 - 0.95], [x1 - 0.95, z0 + 0.95], [x0 + 0.95, z1 - 0.95]]) {
          if (!clear(px, pz)) continue;
          if (n % 2 === 0) plant(b, px, pz, 0.85, n === 0);
          else {
            softShadow(b, px, pz, 0.7);
            b.add("cyl", "plush", PALETTE.cream, px, 0.3, pz, 0.46, 0.6, 0.46);
            b.add("cyl", "plush", accent, px, 0.63, pz, 0.5, 0.08, 0.5);
          }
          n++;
        }
      }
      const tier = state.zonePcTier?.[zone.id] || 1;
      const tint = TIER_TINT[Math.min(3, tier)] || PALETTE.lavender;
      for (const s of activeZoneSeats(state, zone)) {
        drawPcSeat(b, SEAT_LAYOUT.get(s.id), {
          tier, tint, accent, rug: ZONE_RUG[zone.id] || PALETTE.cream,
          solo: zone.id === "solo", round: zone.id === "guild", night,
        });
      }
      expansionSlots(b, state, zone, accent);
    }
  }

  /**
   * 아직 안 산 증설 자리: 바닥 테이프로 책상 자리를 표시하고, 바로 다음에 살 2석은
   * 반투명 책상·의자로 미리 보여준다 (클릭 = 증설 시도 · 가격은 HTML 배지).
   */
  function expansionSlots(b, state, zone, accent) {
    const info = seatExpansionInfo(state, zone.id);
    if (!info || info.maxed) return;
    const next = new Set(info.seats.map((s) => s.id));
    const pick = { kind: "seat-expand", zoneId: zone.id };
    for (const s of info.remaining) {
      const L = SEAT_LAYOUT.get(s.id);
      const d = L.desk;
      const hw = d.w / 2, hd = d.d / 2;
      // 모서리 ㄱ자 테이프 4개 (바닥 표시)
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        b.add("box", "std", accent, d.x + sx * (hw - 0.2), 0.03, d.z + sz * hd, 0.4, 0.012, 0.07);
        b.add("box", "std", accent, d.x + sx * hw, 0.03, d.z + sz * (hd - 0.2), 0.07, 0.012, 0.4);
      }
      if (!next.has(s.id)) continue;
      const c = L.chair;
      b.add("box", "ghost", accent, d.x, 0.4, d.z, d.w * 0.94, 0.8, d.d * 0.88, 0, 0, 0, pick);
      b.add("box", "ghost", PALETTE.plum, L.monitor.x, 1.12, L.monitor.z, 0.9, 0.55, 0.07, L.faceSeat, 0, 0, pick);
      b.add("ball", "ghost", accent, c.x, 0.45, c.z, 0.7, 0.5, 0.66, 0, 0, 0, pick);
      b.add("disc", "std", ZONE_RUG[zone.id] || PALETTE.cream, c.x, 0.03, c.z, 1.3, 0.01, 1.3, 0, 0, 0, pick);
    }
  }

  function lobbyProps(b, state) {
    const kp = KIOSK_POINT;
    // 로비 고정 키오스크는 「무인 결제 키오스크」를 샀을 때만. 셀프 키오스크 가구를 놓으면 그 가구가 키오스크 역할을 하므로
    // 여기서 또 그리면 보라색 키오스크가 2대가 된다 (사용자 재제보 12-06). 매니저 고용만으로는 키오스크를 그리지 않는다.
    const placedKiosk = (state.placedFurniture || []).some((f) => f.itemId === "self_kiosk");
    // 키오스크·오락기·자판기는 같은 이름 가구의 새 모델(FURNITURE_MODELS)을 쓴다. 새 모델은 몸통이 칸 뒤쪽에 있고
    // 앞쪽에 발판·스툴이 붙어서, 몸통이 예전 자리에 오도록 중심을 앞(+Z)으로 민다.
    if (state.upgrades?.autoKiosk && !placedKiosk) modelAt(b, "self_kiosk", SX(kp.x), SZ(kp.y - 10) + 0.24, 0, FIXED_PROP) || kiosk(b, SX(kp.x), SZ(kp.y - 10), FIXED_PROP);
    // 오락기 코너 = 사장님 휴식 오락기 (누르면 미니게임 목록, tycoon-v2.js 「arcade」 시트)
    modelAt(b, "arcade_cab", SX(224), SZ(522) + 0.26, 0, ARCADE_PICK) || arcadeCab(b, SX(224), SZ(522), 0, PALETTE.pink, ARCADE_PICK);
    modelAt(b, "arcade_cab", SX(246), SZ(522) + 0.26, 0, ARCADE_PICK) || arcadeCab(b, SX(246), SZ(522), 0, PALETTE.lavender, ARCADE_PICK);
    modelAt(b, "vending", SX(270), SZ(522) + 0.18, 0, FIXED_PROP) || vending(b, SX(270), SZ(522), 0, PALETTE.pink, FIXED_PROP);
    b.add("box", "std", PALETTE.mint, SX(292), 0.5, SZ(524), 0.7, 1.0, 0.6, 0, 0, 0, FIXED_PROP);
    b.add("box", "glow", PALETTE.butter, SX(292), 0.75, SZ(524) + 0.31, 0.4, 0.2, 0.02, 0, 0, 0, FIXED_PROP);
    // 매점 먹자리 (셀프바·테이블·셀프 코너)
    snackLounge(b, FIXED_PROP);

    // 매점 — 동선 한 줄: 계산대(서쪽 입구 옆) → 입구 → 조리 위치 → 바로 앞 스토브.
    //   북쪽: 홀을 보는 픽업 카운터(손님은 여기서 안을 들여다본다) · 서쪽 끝: POS 계산대
    //   남쪽: 조리 라인(스토브 3구 · 도마 · 라면 진열) · 동쪽 끝: 유리 냉장고
    const cb = COUNTER_BOX;
    const counterPick = { kind: "counter" };
    const kx = (px) => SX(px), kz = (py) => SZ(py);
    // 주방 안 통로 고무 매트 (보스가 서는 줄)
    b.add("box", "std", "#EADCE6", kx(cb.x + 24), 0.014, kz(cb.y + 24), 2.9, 0.012, 0.86, 0, 0, 0, counterPick);
    for (let i = 0; i < 6; i++) b.add("box", "std", "#DCCAD8", kx(cb.x + 2) + 0.25 + i * 0.48, 0.022, kz(cb.y + 24), 0.06, 0.008, 0.7, 0, 0, 0, counterPick);
    // 주방 설비 5종은 따로 뗀 모델(snack*Model, 5차 업그레이드)을 제자리에 그린다. 스토브·계산대·픽업 자리는 엔진 좌표 그대로
    const pcx = (cb.x + 16 + cb.x + cb.w) / 2;
    drawFixture(b, "snack_pickup", kx(pcx), kz(cb.y) + 0.47, counterPick);
    drawFixture(b, "snack_pos", kx(cb.x + 8), kz(cb.y + 8), counterPick);
    drawFixture(b, "snack_cookline", kx(cb.x + 76), kz(cb.y + 52), counterPick);
    drawFixture(b, "snack_fridge", kx(cb.x + 158), kz(cb.y + 56), counterPick);
    plant(b, kx(cb.x + 160), kz(cb.y + 26), 0.6, false, counterPick);
    pendantLamp(b, kx(cb.x + 24), kz(cb.y + 30));
    pendantLamp(b, kx(cb.x + 88), kz(cb.y + 30));
    // 주방을 ㄷ자로 막는다 (12-06) — 북 = 픽업 카운터(기존), 서 = 낮은 칸막이 + 스윙 도어(사장님 출입), 동 = 낮은 칸막이,
    //   남 = 외벽에 붙인 뒤 작업대(싱크·재료 박스·라면 박스). 조리 라인·스토브 위치는 그대로.
    const lowWall = (px, py0, py1) => {
      const z0 = kz(py0), z1 = kz(py1), len = z1 - z0;
      // 뮤즈 재검수: 칸막이가 별도 오브젝트로 안 보임 → 키를 높이고 진한 나무 상판·양끝 기둥으로 윤곽을 세운다
      b.add("box", "std", PALETTE.lavender, kx(px), 0.6, (z0 + z1) / 2, 0.3, 1.2, len, 0, 0, 0, counterPick);
      b.add("box", "std", PALETTE.woodWarm, kx(px), 1.24, (z0 + z1) / 2, 0.44, 0.09, len + 0.06, 0, 0, 0, counterPick);
      for (const z of [z0, z1]) b.add("box", "std", PALETTE.woodDeep, kx(px), 0.66, z, 0.4, 1.32, 0.16, 0, 0, 0, counterPick);
    };
    const bottom = SNACK_B_BOTTOM;
    lowWall(cb.x + 2, cb.y + 40, bottom);          // 서쪽 (위쪽 cb.y+16~40 은 스윙 도어)
    // 스윙 도어: 문틀 기둥 + 살짝 열린 반쪽 문 두 짝 (사장님 출입구)
    b.add("box", "std", PALETTE.woodDeep, kx(cb.x + 2), 0.66, kz(cb.y + 15), 0.4, 1.32, 0.16, 0, 0, 0, counterPick);
    for (const [pz, ry] of [[cb.y + 21, 0.35], [cb.y + 35, -0.35]]) {
      b.add("box", "std", PALETTE.butter, kx(cb.x + 2) + 0.12, 0.62, kz(pz), 0.08, 0.8, 0.68, ry, 0, 0, counterPick);
      b.add("box", "std", "#E9C46A", kx(cb.x + 2) + 0.12, 1.04, kz(pz), 0.1, 0.06, 0.68, ry, 0, 0, counterPick);
    }
    lowWall(cb.x + cb.w - 2, cb.y + 14, bottom);   // 동쪽 (먹자리와 경계)
    // 뒤 작업대 (외벽 쪽 한 줄)
    drawFixture(b, "snack_backbench", kx(cb.x + 78), kz(bottom - 10), counterPick);

    // 바닥 안내: 입구 → 계산대 줄 발자국 · 홀로 가는 통로 러너
    const q = COUNTER_CHECKOUT_POINT;
    b.add("box", "std", "#E9D3C1", SX(400), 0.012, SZ(480), 1.8, 0.012, 96 / TILE);
    b.add("box", "std", "#F3E4D6", SX(400), 0.016, SZ(480), 1.5, 0.012, 96 / TILE - 0.3);
    b.add("box", "std", "#E9D3C1", (SX(400) + SX(q.x)) / 2 + 0.4, 0.012, SZ(q.y), SX(q.x) - SX(400) - 0.2, 0.012, 1.0);
    b.add("box", "std", "#F3E4D6", (SX(400) + SX(q.x)) / 2 + 0.4, 0.016, SZ(q.y), SX(q.x) - SX(400) - 0.4, 0.012, 0.7);
    for (let i = 0; i < 3; i++) {
      const fx = SX(q.x) - 0.9 - i * 0.95;
      b.add("disc", "std", PALETTE.lavender, fx, 0.022, SZ(q.y) - 0.12, 0.22, 0.008, 0.3);
      b.add("disc", "std", PALETTE.lavender, fx + 0.3, 0.022, SZ(q.y) + 0.12, 0.22, 0.008, 0.3);
    }
    b.add("box", "std", PALETTE.lavender, SX(q.x) + 0.12, 0.024, SZ(q.y), 0.08, 0.012, 1.0);

    // 배전반 (뒷벽)
    drawFixture(b, "shop_fusebox", SX(FUSEBOX_POINT.x), SZ(BACK_WALL_Y) + 0.15, { kind: "fusebox" });
    // 2층 계단
    if (isFloor2Unlocked(state)) stairs(b, 2);
  }

  function stairs(b, toFloor) {
    drawFixture(b, "shop_stairs", SX(STAIRS_POINT.x), SZ(STAIRS_POINT.y), { kind: "stairs", toFloor }, { toFloor });
  }

  function placedFurniture(b, state, movingUid, seasonIdx = 0) {
    for (const f of state.placedFurniture || []) {
      if (f.uid === movingUid) continue;
      const def = getFurnitureDef(f.itemId);
      if (!def) continue;
      positionedFurniture(b, def, f.tx, f.ty, f.rot, "std", { kind: "furniture", uid: f.uid }, seasonIdx);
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
        drawFixture(b, "f2_sign", (x0 + x1) / 2, (z0 + z1) / 2, pick, { afford: state.gold >= facilityUpgradeCost(def, 0) });
        continue;
      }
      drawFixture(b, "f2_backdrop", (x0 + x1) / 2, z0 + 0.15, null, { hex: def.accent }, 0, x1 - x0 - 0.2);
      const count = lv * 2;
      for (let m = 0; m < count; m++) {
        const mx = SX(x + 34 + (m % 3) * 92 + 22), mz = SZ(y + 36 + Math.floor(m / 3) * 62 + 24);
        // 설치된 기계는 클릭 대상이 아니다 (강화는 「강화」 배지에서만 — 실수로 골드가 나가지 않게)
        drawFixture(b, `f2_${def.id}`, mx, mz, null, { hex: def.accent, i: m, lv });
      }
    }
  }

  /**
   * 3층 움직이는 연출 (매 프레임, 상태는 읽기만): 방송 중 ON AIR 깜빡임 · 방송 없으면 꺼진 간판,
   * 대회 중 전광판을 가로지르는 빛줄기와 관람객. 좌표는 제미나이 모델(drawRankZoneModel)과 같은 식.
   */
  function f3Motion(b, state, now, t) {
    const st = RANK_FLOOR_ZONES[0], ar = RANK_FLOOR_ZONES[1];
    if (isRankZoneActive(state, st.id)) {
      const r = st.rect, cx = SX(r.x + r.w / 2), z0 = SZ(r.y);
      const live = rankFloorOccupancy(state, st.id) > 0;
      // 간판 글자판(제미나이: cx+2.8, 1.52, z0+0.52) 앞을 덮는다: 꺼짐 = 회색, 방송 중 = 0.6초마다 깜빡
      if (!live) b.add("box", "std", "#C9C2D3", cx + 2.8, 1.52, z0 + 0.56, 1.88, 0.37, 0.02);
      else if (Math.floor(now / 600) % 2) b.add("box", "std", "#E3B2C6", cx + 2.8, 1.52, z0 + 0.56, 1.88, 0.37, 0.02);
      // 촬영 조명: 방송 중인 자리마다 옆에 소프트박스(스탠드 + 발광 판) + 스트리머를 비추는 은은한 빛 웅덩이
      const seats = live ? state.floors?.[3]?.seats?.[st.id] : null;
      if (seats) {
        for (let i = 0; i < st.seats.length; i++) {
          if (!(seats[i]?.left > 0)) continue;
          const sx = SX(st.seats[i].x), sz = SZ(st.seats[i].y);
          const bx = sx + 1.05, bz = sz + 0.35;
          b.add("cyl", "std", "#5E5670", bx, 0.75, bz, 0.04, 1.5, 0.04);
          b.add("box", "std", "#5E5670", bx, 1.62, bz, 0.66, 0.5, 0.08, -0.7);
          b.add("box", "glow", "#FFF6E6", bx - 0.03, 1.62, bz - 0.03, 0.56, 0.4, 0.02, -0.7);
          b.add("disc", "ghost", "#FFF3DC", sx, 0.05, sz, 2.0, 0.01, 2.0);
          b.add("disc", "ghost", "#FFFFFF", sx, 0.055, sz, 1.0, 0.01, 1.0);
        }
      }
    }
    if (!isRankZoneActive(state, ar.id)) return;
    const match = isMatchLive(state);
    if (match) {
      const r = ar.rect, x0 = SX(r.x), x1 = SX(r.x + r.w), cx = (x0 + x1) / 2, z0 = SZ(r.y);
      const archW = Math.min((x1 - x0) - 2.8, 12.6), sw = archW - 0.8, archZ = z0 + 0.95;
      const k = (now / 1600) % 1;
      b.add("box", "glow", "#FFFFFF", cx - sw / 2 + 0.3 + k * (sw - 0.6), 2.75, archZ + 0.235, 0.5, 1.0, 0.02);
      // 경기 조명: 무대 집중 조명(고정) + 관중석을 훑는 빛 두 줄기 (바닥 빛 웅덩이, 장면은 조명 단계에서 어둡게)
      const zc = (z0 + SZ(r.y + r.h)) / 2;
      // 무대 판 윗면(약 0.25) 위에 얹는다 — 더 낮으면 판에 가려 안 보인다
      b.add("disc", "ghost", "#FFF4D2", cx, 0.27, archZ + 1.5, Math.min(sw, 8), 0.01, 2.4);
      for (let i = 0; i < 2; i++) {
        const a = now / 1400 + i * Math.PI;
        const lx = cx + Math.sin(a) * (x1 - x0) * 0.26, lz = zc + Math.cos(a * 0.8) * 1.2;
        // 바깥 번짐 + 안쪽 심지를 겹쳐 가장자리가 부드러운 빛 웅덩이로
        b.add("disc", "ghost", i ? "#FFE9C8" : "#E2F3FF", lx, 0.28, lz, 2.8, 0.01, 2.8);
        b.add("disc", "ghost", "#FFFFFF", lx, 0.29, lz, 1.5, 0.01, 1.5);
      }
    }
    // 관객: 연 관람석 중 정해진 순서(F3_STAND_ORDER)로 앞에서부터 채운다. 대회 중엔 번갈아 들썩이며 응원
    const open = standSeatCount(state);
    const n = standCrowd(state);
    let shown = 0;
    for (let k = 0; k < F3_STAND_ORDER.length && shown < n; k++) {
      const idx = F3_STAND_ORDER[k];
      if (idx >= open) continue;
      const p = ARENA_STANDS[idx];
      const look = lookForAvatar(F3_SPECTATOR_AVATARS[idx % F3_SPECTATOR_AVATARS.length], "customer");
      const cheer = match ? Math.max(0, Math.sin(t * 5 + idx * 1.7)) * 0.12 : 0;
      addCharacter(b, look, SX(p.x), SZ(p.y), DIR_YAW.up, "sit", t + idx * 0.9, { scale: 0.85, blinkSeed: idx * 0.53 + 2, y: p.rowH + 0.14 + cheer });
      shown += 1;
    }
  }

  /** 스트리머 방송 부스 하나 (제미나이 drawRankZoneModel 스튜디오 포드와 같은 모양: 책상·듀얼 모니터·링라이트·붐마이크·게이밍 체어) */
  function studioPod(b, px, pz) {
    const C = RANK_PALETTE;
    b.add("disc", "plush", "#E5DDF5", px, 0.025, pz + 0.35, 2.9, 0.02, 2.3);
    b.add("plane", "shade", "#FFFFFF", px, 0.03, pz, 2.4, 1, 1.6);
    b.add("box", "std", C.woodWarm, px, 0.765, pz - 0.3, 2.2, 0.09, 0.95);
    for (const sx of [-0.96, 0.96]) b.add("box", "std", C.lavenderDeep, px + sx, 0.36, pz - 0.3, 0.1, 0.72, 0.84);
    b.add("box", "std", C.plum, px - 0.38, 1.14, pz - 0.52, 0.88, 0.54, 0.06, 0.14);
    b.add("box", "glow", C.sky, px - 0.38, 1.14, pz - 0.48, 0.78, 0.44, 0.02, 0.14);
    b.add("box", "std", C.plum, px + 0.46, 1.14, pz - 0.52, 0.76, 0.5, 0.06, -0.22);
    b.add("box", "glow", C.pink, px + 0.46, 1.14, pz - 0.48, 0.66, 0.4, 0.02, -0.22);
    b.add("cyl", "std", C.plum, px + 0.02, 1.04, pz - 0.66, 0.05, 0.52, 0.05);
    b.add("ring", "glow", C.white, px + 0.02, 1.56, pz - 0.64, 0.52, 0.52, 0.52);
    b.add("cyl", "std", C.plum, px - 0.82, 1.02, pz - 0.35, 0.04, 0.48, 0.04, 0, 0, -0.45);
    b.add("ball", "plush", C.lavender, px - 0.64, 1.24, pz - 0.28, 0.13, 0.13, 0.13);
    b.add("cyl", "std", C.plum, px, 0.2, pz + 0.62, 0.12, 0.36, 0.12);
    b.add("ball", "plush", C.pink, px, 0.46, pz + 0.62, 0.8, 0.24, 0.74);
    b.add("box", "plush", C.pink, px, 0.9, pz + 0.94, 0.7, 0.84, 0.16);
    b.add("ball", "plush", C.white, px, 1.2, pz + 0.9, 0.48, 0.2, 0.18);
  }

  /** 아레나 앞 계단식 관람석: 단마다 통로를 사이에 둔 긴 벤치 두 개, 뒤 단일수록 높다. 안 연 단은 바닥 표시만 */
  /** 구역 낮은 칸막이 (왼쪽·오른쪽·앞, 앞 가운데는 입구 아치) — 뒤쪽은 제미나이 모델 뒷벽이 있어 비운다 */
  function zoneFence(b, r, accent, night) {
    const x0 = SX(r.x), x1 = SX(r.x + r.w), z0 = SZ(r.y), z1 = SZ(r.y + r.h), cx = (x0 + x1) / 2;
    const H = 0.62, T = 0.16, gap = F3_GATE_TILES / 2;
    const wall = (x, z, w, d) => {
      b.add("box", "plush", F3_FENCE, x, H / 2, z, w, H, d);
      b.add("box", "plush", accent, x, H + 0.04, z, w + 0.04, 0.08, d + 0.04);
    };
    wall(x0 + T / 2, (z0 + z1) / 2 + 0.6, T, (z1 - z0) - 1.2);
    wall(x1 - T / 2, (z0 + z1) / 2 + 0.6, T, (z1 - z0) - 1.2);
    const segW = (cx - gap) - x0;
    wall(x0 + segW / 2, z1 - T / 2, segW, T);
    wall(x1 - segW / 2, z1 - T / 2, segW, T);
    // 입구 아치: 기둥 두 개 + 구역 색 들보 (밤에는 들보 아래 불빛)
    for (const sx of [cx - gap, cx + gap]) {
      b.add("box", "plush", F3_FENCE, sx, 1.15, z1 - T / 2, 0.3, 2.3, 0.3);
      b.add("ball", "plush", accent, sx, 2.36, z1 - T / 2, 0.34, 0.2, 0.34);
    }
    b.add("box", "plush", accent, cx, 2.25, z1 - T / 2, gap * 2 + 0.3, 0.28, 0.34);
    b.add("box", night ? "glow" : "std", night ? "#FFE6A8" : PALETTE.cream, cx, 2.08, z1 - T / 2 + 0.12, gap * 2 - 0.4, 0.06, 0.04);
  }

  /** 3층 등급 전용층: 제미나이 원본 모델(drawRankZoneModel)을 구역 판 위에 올린다 */
  /**
   * 아레나 왼쪽(우리 팀) 5석: 산 장비(키보드·헤드셋·의자, 제미나이 drawTeamGear)와 팀 깃발(drawTeamBanner, 우승 배너 수만큼 별).
   * 좌표는 제미나이 아레나 모델과 같은 식: 책상 cx−3.1, 의자 cx−4.55, 자리 간격 stD×0.56/4.
   */
  function arenaTeamKit(b, state, bounds, night) {
    const team = state.esports;
    if (!team?.founded) return;
    const color = TEAM_COLOR_BY_ID[team.color] || TEAM_COLORS[0];
    const h = bounds.z1 - bounds.z0, stD = h * 0.66;
    const deskX = bounds.cx - 3.1, chairX = bounds.cx - 4.55;
    const gear = team.gear || {};
    for (let i = 0; i < 5; i++) {
      const sz = bounds.cz - stD * 0.28 + i * ((stD * 0.56) / 4);
      drawTeamGear(b, "keyboard", gear.keyboard || 0, deskX - 0.22, sz, -Math.PI / 2, { color, night, y: 0.98 });
      drawTeamGear(b, "headset", gear.headset || 0, deskX - 0.22, sz + (stD * 0.56) / 8, -Math.PI / 2, { color, night, y: 0.98 });
      drawTeamGear(b, "chair", gear.chair || 0, chairX, sz, Math.PI / 2, { color, night, y: 0.22 });
    }
    drawTeamBanner(b, chairX, bounds.cz - stD * 0.44, 0, { color, banners: team.banners || 0, night, y: 0.22 });
    // 오른쪽 = 이번 시즌 리그 상대(NPC). 색은 시즌·리그마다 바뀌고(우리 색은 피함), 장비는 리그 단계만큼
    const opp = opponentTeamColor(team);
    const oppLv = Math.min(3, (team.tier || 0) + 1);
    const oDeskX = bounds.cx + 3.1, oChairX = bounds.cx + 4.55;
    for (let i = 0; i < 5; i++) {
      const sz = bounds.cz - stD * 0.28 + i * ((stD * 0.56) / 4);
      drawTeamGear(b, "keyboard", oppLv, oDeskX + 0.22, sz, Math.PI / 2, { color: opp, night, y: 0.98 });
      drawTeamGear(b, "chair", oppLv, oChairX, sz, -Math.PI / 2, { color: opp, night, y: 0.22 });
    }
    drawTeamBanner(b, oChairX, bounds.cz - stD * 0.44, 0, { color: opp, banners: 0, night, y: 0.22 });
  }

  /** 3층 바닥 안내 카펫: 계단 → 가운데 복도 → 스튜디오 입구 / 아레나 관람석 통로 (px 좌표, 소품·관람석을 피해 간다) */
  const F3_RUNNERS = [[240, 452, 240, 312], [168, 312, 568, 312], [176, 312, 176, 290], [560, 312, 560, 306]];
  function f3Runners(b, state) {
    const W = 1.15;
    const seg = (x0, y0, x1, y1) => {
      const ax = SX(x0), az = SZ(y0), bx = SX(x1), bz = SZ(y1);
      const vert = x0 === x1;
      const cx = (ax + bx) / 2, cz = (az + bz) / 2;
      const len = Math.max(Math.abs(bx - ax), Math.abs(bz - az)) + W;
      const [w, d] = vert ? [W, len] : [len, W];
      b.add("box", "plush", "#E9CFDA", cx, 0.03, cz, w, 0.02, d);
      // 금색 테두리 두 줄
      if (vert) for (const s of SIDE_PAIR) b.add("box", "std", "#E7C77B", cx + s * (W / 2 - 0.08), 0.045, cz, 0.06, 0.012, d - 0.1);
      else for (const s of SIDE_PAIR) b.add("box", "std", "#E7C77B", cx, 0.045, cz + s * (W / 2 - 0.08), w - 0.1, 0.012, 0.06);
    };
    for (const [x0, y0, x1, y1] of F3_RUNNERS) {
      if (x1 === 176 && !isRankZoneBuilt(state, "streaming_studio")) continue;
      if (x1 === 560 && y1 === 306 && !isRankZoneBuilt(state, "esports_arena")) continue;
      seg(x0, y0, x1, y1);
    }
  }

  function floor3Static(b, state, night) {
    floorTiles(b, (px, py) => {
      for (const z of RANK_FLOOR_ZONES) if (tileInside(px, py, z.rect)) return null;
      return F3_FLOOR;
    });
    stairs(b, 1);
    f3Runners(b, state);
    for (const z of RANK_FLOOR_ZONES) {
      const r = z.rect;
      const x0 = SX(r.x), x1 = SX(r.x + r.w), z0 = SZ(r.y), z1 = SZ(r.y + r.h);
      const bounds = { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
      const spec = RANK_ZONE_PALETTE[z.id];
      if (isRankZoneBuilt(state, z.id)) {
        zonePlate(b, r, ZONE_FLOOR[z.id], ZONE_GROUT[z.id]);
        const inlay = 0.16, w = x1 - x0, h = z1 - z0;
        b.add("box", "std", spec.accent, bounds.cx, 0.03, z0 + inlay / 2, w, 0.02, inlay);
        b.add("box", "std", spec.accent, bounds.cx, 0.03, z1 - inlay / 2, w, 0.02, inlay);
        b.add("box", "std", spec.accent, x0 + inlay / 2, 0.03, bounds.cz, inlay, 0.02, h - inlay * 2);
        b.add("box", "std", spec.accent, x1 - inlay / 2, 0.03, bounds.cz, inlay, 0.02, h - inlay * 2);
        // 스튜디오 부스는 증설 수만큼 직접 그린다 (제미나이 모델은 벽·소품만, 부스 모양은 studioPod 에 그대로 옮김)
        const studio = z.id === "streaming_studio";
        drawRankZoneModel(b, z.id, bounds, { night, decorOnly: studio });
        if (studio) {
          const open = rankSeatCount(state, z.id);
          for (let i = 0; i < z.seats.length; i++) {
            const sp = z.seats[i];
            if (i < open) studioPod(b, bounds.cx + sp.dx, bounds.cz + sp.deskDz);
            else b.add("disc", "plush", "#EAE4F4", bounds.cx + sp.dx, 0.02, bounds.cz + sp.deskDz + 0.35, 2.6, 0.02, 2.0);
          }
        }
        if (z.id === "esports_arena") arenaTeamKit(b, state, bounds, night);
        zoneFence(b, r, spec.accent, night);
      } else {
        const pick = { kind: "rank-zone-build", zoneId: z.id };
        zonePlate(b, r, LOCKED_FLOOR, "#D9CAB8");
        b.add("box", "std", spec.constTheme.tarp, bounds.cx, 0.012, bounds.cz, (x1 - x0) - 0.8, 0.02, (z1 - z0) - 0.8, 0, 0, 0, pick);
        b.add("box", "std", spec.constTheme.strip, bounds.cx, 0.022, z0 + 0.14, (x1 - x0) - 0.5, 0.016, 0.14);
        b.add("box", "std", spec.constTheme.strip, bounds.cx, 0.022, z1 - 0.14, (x1 - x0) - 0.5, 0.016, 0.14);
        drawRankZoneConstruction(b, z.id, bounds, pick);
      }
    }
    // 아레나 앞 계단식 관람석 (연 단만)
    // (제미나이 모델 drawArenaStands: ARENA_STANDS 좌표와 1:1, 잠긴 단은 바닥 안내만)
    if (isRankZoneBuilt(state, "esports_arena")) drawArenaStands(b, { openRows: standSeatCount(state) / STAND_ROW_SEATS, night });
    // 빈 바닥이 휑하지 않게: 계단 옆 대기 라운지 · 자판기 · 화분
    const team = state.esports?.founded ? state.esports : null;
    const teamCol = team ? (TEAM_COLOR_BY_ID[team.color] || TEAM_COLORS[0]) : null;
    if (feastOn(state)) {
      // 선수단 회식 (회식비 등급 = 팀 등급: 150 / 250 / 400 G → 음식 1~3단계), 선수 5명은 동적 레이어에서 앉힌다
      drawTeamFeastTable(b, SX(F3_FEAST[0]), SZ(F3_FEAST[1]), 0, { tier: Math.min(3, (team.tier || 0) + 1), teamColor: teamCol, night });
    } else {
      drawFixture(b, "lounge_table", SX(176), SZ(392));
      drawFixture(b, "lounge_sofa", SX(176), SZ(352), null, { hex: PALETTE.lavender });
      drawFixture(b, "lounge_sofa", SX(176), SZ(436), null, { hex: PALETTE.pink }, Math.PI);
    }
    // 아레나 응원 매대: 산 칸만 오른쪽 벽에. 경기 중(17~23시)엔 불이 켜지고 평소엔 셔터가 내려간다
    const stallsOn = isRankZoneBuilt(state, "esports_arena") ? ARENA_STALLS.filter((st) => isStallOn(state, st.id)) : [];
    if (stallsOn.length) {
      const live = isMatchLive(state);
      for (const st of stallsOn) {
        const [x, y] = F3_STALL_SLOTS[st.id];
        drawRankFloorProp(b, st.id, SX(x), SZ(y), -Math.PI / 2, { live, night, teamColor: teamCol });
      }
    } else modelAt(b, "vending", SX(772) - 0.18, SZ(420), -Math.PI / 2, null) || vending(b, SX(772), SZ(420), -Math.PI / 2, PALETTE.lavender);
    // 제미나이 3층 소품 (drawRankFloorProp, ry=0 은 화면 앞 +Z): 뒷벽 트로피 벽 · 가운데 포토존·굿즈 진열대 · 스튜디오 앞 팬석
    for (const [id, x, y, ry] of F3_PROPS) drawRankFloorProp(b, id, SX(x), SZ(y), ry, { night });
    if (isRankZoneBuilt(state, "streaming_studio")) drawRankFloorProp(b, "bleachers", SX(96), SZ(318), Math.PI, { night });
    // 왼쪽 아래 팬 라운지 (제미나이 팬 라운지 소품): 왼쪽 벽을 따라 응원 간식 매대·굿즈 판매대, 앞쪽 하이라이트 TV, 벽에 선수 사인 벽
    for (const [id, x, y, ry] of F3_LOUNGE) drawRankFloorProp(b, id, SX(x), SZ(y), ry, { night });
    // 프로층 벽 장식: 뒷벽 깃발 줄·포스터·스폰서 현수막, 왼쪽 벽 네온 띠 (깃발 줄은 우리 팀 색부터)
    const flagCols = teamCol ? [teamCol.body, teamCol.trim, teamCol.sub] : undefined;
    const backZ = SZ(BACK_WALL_Y) + 0.15, leftX = -25.0 + 0.15;
    drawRankFloorProp(b, "pennant_string", SX(176), backZ, 0, { night, length: 8, colors: flagCols });
    drawRankFloorProp(b, "tourney_poster", SX(286), backZ, 0, { night, variant: 0 });
    drawRankFloorProp(b, "tourney_poster", SX(402), backZ, 0, { night, variant: 1 });
    drawRankFloorProp(b, "sponsor_banner", SX(472), backZ, 0, { night, color: teamCol || undefined });
    drawRankFloorProp(b, "pennant_string", SX(680), backZ, 0, { night, length: 6, colors: flagCols });
    drawRankFloorProp(b, "neon_strip", leftX, SZ(430), Math.PI / 2, { night, length: 5 });
    drawRankFloorProp(b, "tourney_poster", leftX, SZ(520), Math.PI / 2, { night, variant: 2 });
    plant(b, SX(28), SZ(506), 1, true);
    if (!stallsOn.length) {
      plant(b, SX(772), SZ(506), 1, true);
      plant(b, SX(772), SZ(336), 0.9);
    }
    plant(b, SX(316), SZ(492), 0.85);
  }

  function rebuildStatic(state, phase, unlockedSet, preview, movingUid) {
    const buildT0 = performance.now();
    staticBatch.begin();
    const b = staticBatch;
    if (state.activeFloor === 2 || state.activeFloor === 3) {
      exterior(b, phase, -WALL_H, seasonIdOf(state), weatherOf(state));
      // 2층 아래 1층 외벽 (지면에서 2층 바닥까지)
      b.add("box", "std", "#F3E7EE", 0, -WALL_H / 2 - 0.2, (SZ(BACK_WALL_Y) + 17.5) / 2, 51, WALL_H - 0.3, 17.5 - SZ(BACK_WALL_Y) + 1);
      b.add("box", "std", PALETTE.lavender, 0, -0.32, 18.05, 51.2, 0.2, 0.3);
      if (state.activeFloor === 3) floor3Static(b, state, phase === "night");
      else floor2Static(b, state);
      // 3층은 별빛 벽지로 고정 (1·2층과 다른 층이라는 게 한눈에 보이게)
      shellWalls(b, phase, null, state.activeFloor === 3 ? "stars" : wallOf(state));
    } else {
      exterior(b, phase, 0, seasonIdOf(state), weatherOf(state));
      if (state.occasions?.anniv?.day === (state.day || 1)) anniversaryProps(b, phase === "night"); // 가게 기념일 당일 축하 소품
      seasonThemeProps(b, entranceTheme(state), phase === "night"); // 계절 시즌(또는 새해 첫 주) 현수막·소품
      rivalBuilding(b, state.rival, phase === "night", state.day || 1);
      // 매점 주방 바닥은 앞쪽 외벽까지 (그 아래 빈 띠 없음). 그림만 늘리고 엔진 COUNTER_BOX 는 그대로 — 뒤 작업대는 FIXED_OBSTACLES
      const cb = { ...COUNTER_BOX, h: SNACK_B_BOTTOM - COUNTER_BOX.y };
      const plates = [...ZONES.map((z) => z.rect), cb];
      paintNight = phase === "night";
      const displayedFloor = (id) => preview?.kind !== "light" && preview?.areaId === id ? preview.styleId : floorOf(state, id);
      lobbyFloor(b, displayedFloor("lobby"), plates);
      for (const z of ZONES) {
        if (unlockedSet.has(z.id)) zoneFloor(b, z.rect, displayedFloor(z.id), z.id);
        else zonePlate(b, z.rect, LOCKED_FLOOR, "#D9CAB8");
      }
      zonePlate(b, cb, KITCHEN_FLOOR, "#D8CCD6");
      kitchenLights(b, phase !== "day");
      for (const z of ZONES) if (unlockedSet.has(z.id)) zoneLights(b, z.rect, preview?.kind === "light" && preview.areaId === z.id ? preview.styleId : lightOf(state, z.id), phase !== "day", floorPalette(displayedFloor(z.id), z.id).a || floorPalette(displayedFloor(z.id), z.id).slabs?.[0] || floorPalette(displayedFloor(z.id), z.id).planks?.[0]);
      shellWalls(b, phase, state.shopName || "", preview && preview.kind !== "light" && preview.areaId === null ? preview.styleId : wallOf(state));
      seatsAndZones(b, state, unlockedSet, phase === "night");
      lobbyProps(b, state);
      if (coolFanDay(state)) for (const [px, py] of COOL_FAN_SPOTS) modelAt(b, "event_cool_fan", SX(px), SZ(py), 0, FIXED_PROP, { w: 0.8, h: 0.8 });
      placedFurniture(b, state, movingUid, state.seasonIndex || 0);
    }
    staticBatch.end();
    zoneLightN = uploadZoneLights(zoneLightPools(state, {
      phase, floor: state.activeFloor === 2 || state.activeFloor === 3 ? state.activeFloor : 1, unlocked: unlockedSet,
      lightPreview: preview?.kind === "light" ? preview : null,
    }));
    layerStats.staticBuilds += 1;
    layerStats.lastBuildMs = Number((performance.now() - buildT0).toFixed(2));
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
    dust: { n: 2, colors: ["#F3E8D8", "#FFF8F0"], geo: "ball", up: 0.55, spread: 0.55, size: 0.14, life: 0.42, glow: false, y: 0.08 },
  };
  let lastBossDust = 0;
  let lastNpcDust = 0;
  let rivalAt = -1e9;
  let rivalHtml = "";
  function spawnFx(tag, worldX, worldY) {
    const p = FX_PRESETS[tag] || FX_PRESETS.sparkle;
    const x = SX(worldX), z = SZ(worldY);
    for (let i = 0; i < p.n; i++) {
      if (particles.length >= 180) particles.shift();
      const a = (i / p.n) * Math.PI * 2 + Math.random() * 0.6;
      const sp = p.spread * (0.4 + Math.random() * 0.6);
      particles.push({
        geo: p.geo, glow: p.glow, hex: p.colors[i % p.colors.length], float: Boolean(p.float),
        x, y: p.y ?? 1.2, z, vx: Math.cos(a) * sp, vy: p.up * (0.6 + Math.random() * 0.5), vz: Math.sin(a) * sp,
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
      const p = q.age / q.life;
      const s = q.size * Math.sin(Math.min(1, p) * Math.PI) * 1.15;
      if (s > 0.01) b.add(q.geo, q.glow ? "glow" : "plush", q.hex, q.x, q.y, q.z, s, q.geo === "cyl" ? s * 0.3 : s, s, q.spin + q.age * 6, q.geo === "cyl" ? Math.PI / 2 : 0);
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

  // 플로팅 숫자는 배지 40개를 돌려 쓴다 (예전엔 숫자마다 새 배지를 만들고 나중에 지웠다)
  const floats = [];
  const FLOAT_POOL = 40;
  const FLOAT_KEYS = Array.from({ length: FLOAT_POOL }, (_, i) => `float:${i}`);
  const floatSlotUsed = new Array(FLOAT_POOL).fill(false);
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
    while (floats.length >= FLOAT_POOL) floatSlotUsed[floats.shift().slot] = false;
    const slot = floatSlotUsed.indexOf(false);
    floatSlotUsed[slot] = true;
    floats.push({ id: ++floatSeq, slot, fresh: true, key, text, icon: icon && hasIcon(icon) ? icon : null, kind, x: wx, y: wy, lane: Math.min(2, lane), born: t, sum: m ? Number(m[1]) : null });
  }
  function drawFloats(now) {
    let live = 0;
    for (let i = 0; i < floats.length; i++) {
      const f = floats[i];
      if (now - f.born < FLOAT_MS) floats[live++] = f;
      else floatSlotUsed[f.slot] = false;
    }
    floats.length = live;
    if (badgesHidden) return;
    for (const f of floats) {
      const slotKey = FLOAT_KEYS[f.slot];
      if (f.fresh) {
        // 돌려 쓰는 배지에 글자가 같은 새 숫자가 와도 톡 튀는 등장 효과가 다시 돌게 내용을 새로 쓰게 한다
        f.fresh = false;
        const old = badges.get(slotKey);
        if (old) old.html = null;
      }
      const p = (now - f.born) / FLOAT_MS;
      const rise = 34 * Math.min(1, p * 1.4) + f.lane * 22;
      const b = badge(slotKey, `tv3-float is-${f.kind}`, `${ico(f.icon)}<span>${esc(f.text)}</span>`, SX(f.x), 1.8, SZ(f.y), { dy: -rise });
      b.el.style.opacity = p > 0.7 ? String(1 - (p - 0.7) / 0.3) : "1";
    }
  }

  // ── 동적 프레임 ─────────────────────────────────────────
  function bubbleIcon(bb) {
    return (bb.muted && STAFF_BUSY[bb.staff]?.icon) || bb.icon || BUBBLE_ICON[bb.kind] || "star";
  }
  function bubbleHtml(bb) {
    const bar = bb.sat !== null && (bb.kind === "order" || bb.kind === "vip" || bb.kind === "repair")
      ? `<i class="tv3-patience"></i>` : "";
    const no = bb.no ? `<b class="tv3-order-no">${bb.no}</b>` : "";
    return `${no}${ico(bubbleIcon(bb), 2)}${bb.caption ? `<span>${esc(bb.caption)}</span>` : ""}${bar}`;
  }

  // 첫날 안내가 가리키는 말풍선 종류 ("order" = 주문·VIP 주문 중 첫 번째, "clean" = 구역 청소 중 첫 번째)
  let bubbleNudge = null;
  function drawBubbles(list, now) {
    const placed = [];
    const nudgeAt = bubbleNudge === "order" ? list.findIndex((bb) => bb.kind === "order" || bb.kind === "vip")
      : bubbleNudge === "clean" ? list.findIndex((bb) => bb.zoneId) : -1;
    const bob = motionReduced() ? 0 : Math.sin(now / 260) * 3; // 흔들림 줄이기면 말풍선이 제자리에 멈춘다
    for (let i = 0; i < list.length; i++) {
      const bb = list[i];
      const p = worldToScreen(bb.wx, bb.wy, 2.3);
      let dy = bb.kind === "clean" ? 0 : bob;
      for (let tries = 0; tries < 3; tries++) {
        if (!placed.some((q) => Math.abs(q.sx - p.sx) < 40 && Math.abs(q.sy - (p.sy + dy)) < 36)) break;
        dy -= 34;
      }
      placed.push({ sx: p.sx, sy: p.sy + dy });
      // 알바가 맡은 말풍선은 누가 맡았는지(staff)를 같이 넘겨, 누르는 사이 알바가 일을 끝내도 안내가 뜨게 한다 (뮤즈 재검수 12-07)
      const busy = bb.muted && bb.staff ? { staff: bb.staff } : null;
      const click = bb.zoneId ? { kind: "zone-clean", zoneId: bb.zoneId, ...busy }
        : bb.seatId ? { kind: "seat-task", seatId: bb.seatId, ...busy } : { kind: bb.kind };
      const bar = bb.sat !== null && (bb.kind === "order" || bb.kind === "vip" || bb.kind === "repair")
        ? { pct: Math.max(4, Math.round(bb.sat)), low: bb.sat < 40 ? 2 : bb.sat < 60 ? 1 : 0 } : null;
      badge(`bubble:${bb.seatId || bb.zoneId || bb.kind}`, `tv3-bubble is-${bb.kind}${bb.muted ? " is-muted" : ""}${bb.urgent ? " is-urgent" : ""}${i === nudgeAt ? " is-nudge" : ""}`, bubbleHtml(bb), SX(bb.wx), bb.h ?? 2.3, SZ(bb.wy), { dy, click, bar });
    }
  }

  function drawOffscreenMarkers(list) {
    const mobile = camera.vw <= 768;
    const top = mobile ? 174 : 118;
    const bottom = camera.vh - (mobile ? 92 : 98);
    const used = { L: [], R: [] };
    for (const bb of list) {
      const id = bb.seatId || bb.zoneId || bb.kind;
      const shown = badges.get(`bubble:${id}`);
      if (bb.kind === "clean" && shown?.shown && shown.frame === badgeFrame) continue;
      const p = worldToScreen(bb.wx, bb.wy, 2.3);
      const offL = p.sx < 44, offR = p.sx > camera.vw - 44;
      if (!offL && !offR) continue;
      const side = offL ? "L" : "R";
      let sy = Math.round(Math.max(top, Math.min(bottom, p.sy - 14)));
      while (used[side].some((u) => Math.abs(u - sy) < 42) && sy <= bottom) sy += 42;
      if (sy > bottom) continue;
      used[side].push(sy);
      const key = `edge:${id}`;
      const bw = Math.max(60, badges.get(key)?.w || 62);
      const sx = offL ? 8 : Math.max(8, camera.vw - bw - 8);
      screenBadge(key, `tv3-edge is-${bb.kind}${bb.muted ? " is-muted" : ""}${bb.urgent ? " is-urgent" : ""}`, `${ico(offL ? "arrow_l" : "arrow_r")}${ico(bubbleIcon(bb))}`, sx, sy, { kind: "pan-to", wx: bb.wx, wy: bb.wy });
    }
  }

  // 휴식 오락기 코너가 화면 밖이면 (좁은 화면 기본 카메라에선 입구 왼쪽 밖) 가장자리에 작은 표시.
  // 영업 준비 중에만 — 영업 중 가장자리는 주문·청소 화살표 자리다. 누르면 바로 오락기 시트가 열린다.
  const ARCADE_SPOT = { x: 235, y: 522 };
  function drawArcadeEdge() {
    const p = worldToScreen(ARCADE_SPOT.x, ARCADE_SPOT.y, 2.2);
    const offL = p.sx < 44, offR = p.sx > camera.vw - 44;
    const offV = p.sy < 0 || p.sy > camera.vh;
    if (!offL && !offR && !offV) return;
    const mobile = camera.vw <= 768;
    const bottom = camera.vh - (mobile ? 92 : 98);
    const top = mobile ? 174 : 118;
    // 작업 화살표(위쪽부터 쌓임)와 겹치지 않게 아래쪽에 둔다
    const sy = Math.round(Math.max(top, Math.min(bottom - 40, p.sy - 14)));
    const key = "edge:arcade";
    const bw = Math.max(80, badges.get(key)?.w || 96);
    const left = !offR;
    const sx = left ? 8 : Math.max(8, camera.vw - bw - 8);
    screenBadge(key, "tv3-edge is-arcade", `${ico(left ? "arrow_l" : "arrow_r")}${ico("joystick")}<span>오락기</span>`, sx, sy, ARCADE_PICK);
  }

  const unlockedSet = new Set();

  // 시간대 색보정 현재값 (목표 GRADES 항목으로 지수 보간 — 프레임당 alloc 0)
  const gradeNow = { dir: [0, 0, 0], sh: [0, 0, 0], lift: [0, 0, 0], gain: [1, 1, 1], sat: 1, zone: 0, ext: 0, outTint: [1, 1, 1], outHaze: [1, 1, 1, 0] };
  const outTarget = { tint: [1, 1, 1], haze: [1, 1, 1, 0] };
  const gradeTint = new THREE.Color("#FFFFFF");
  let gradeReady = false;
  let zoneLightN = 0;
  function stepGrade(g, dt, o = null) {
    const k = gradeReady ? 1 - Math.exp(-3 * dt) : 1;
    gradeReady = true;
    const lerp3 = (a, b) => { a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; a[2] += (b[2] - a[2]) * k; };
    lerp3(gradeNow.dir, g.dir); lerp3(gradeNow.sh, g.sh); lerp3(gradeNow.lift, g.lift); lerp3(gradeNow.gain, g.gain);
    gradeNow.sat += (g.sat - gradeNow.sat) * k;
    gradeNow.zone += (g.zone - gradeNow.zone) * k;
    if (o) {
      lerp3(gradeNow.outTint, o.tint);
      for (let i = 0; i < 4; i++) gradeNow.outHaze[i] += (o.haze[i] - gradeNow.outHaze[i]) * k;
    }
    gradeNow.ext = g.ext; // 매장 밖 밤 감광은 정적 장면(가로등 불빛)과 같이 바뀌어야 해서 바로 건다
    gradeTint.lerp(col(g.tint), k);
    scene.background.lerp(col(g.bg), k);
    syncNdsLighting(gradeNow.dir[0], gradeNow.dir[1], gradeNow.dir[2], gradeTint, gradeNow.sh[0], gradeNow.sh[1], gradeNow.sh[2], gradeNow.ext);
    syncNdsGrade(gradeNow, zoneLightN);
  }

  function render(state, { decorate = false, furnitureDraft = null, movingFurnitureUid = null, selectedFurnitureUid = null, previewInterior = null, now = performance.now(), showNoise = false, nearestInteractable = null, hideBadges = false, buildSheetOpen = false, nudge = null } = {}) {
    bubbleNudge = nudge;
    if (disposed) return;
    const frameStart = performance.now();
    const dt = lastNow == null ? 1 / 60 : Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const t = now / 1000;
    resize();
    hitTargets = [];
    badgeFrame += 1;
    badgeNow = now;
    badgesHidden = hideBadges;
    const calm = motionReduced();

    const hour = Math.floor(state.minutes / 60) % 24;
    const phase = hour >= 19 || hour < 6 ? "night" : hour >= 16 ? "dusk" : "day";
    const season = SEASONS[(state.seasonIndex || 0) % SEASONS.length].id;
    const floor = state.activeFloor === 2 || state.activeFloor === 3 ? state.activeFloor : 1;
    unlockedSet.clear();
    const uz = state.unlockedZones || ["starter"];
    for (let i = 0; i < uz.length; i++) unlockedSet.add(uz[i]);
    const bubbles = floor === 1 && !hideBadges ? bubbleList(state, unlockedSet) : [];
    deferredBadges = state.dayPhase === "closing" && bubbles.some((bb) => bb.kind === "clean") ? [] : null;

    // 1) 정적 디오라마 (상태 키가 바뀔 때만 재구성)
    //    골드로 살 수 있는지(노란 표시)는 매 프레임 그리는 해금 배지만 쓰므로 키에 넣지 않는다
    //    (넣으면 골드가 구역 가격을 넘나들 때마다 정적 장면 전체를 다시 지었다, 12-09 성능 점검)
    //    무인 키오스크(upgrades.autoKiosk)는 로비 키오스크 모델을 켜므로 키에 넣는다
    //    (자동 정산 여부만 넣으면 매니저가 이미 있을 때 키오스크를 사도 모델이 바로 안 나타났다)
    //    키 조각은 문자열을 매 프레임 다시 잇지 않는다 (12-11 성능 점검 4-6): 구역 사양·자리 확장은 숫자 하나로,
    //    가구 배치·바닥재는 지난 프레임 값과 하나씩 견줘 달라졌을 때만 올리는 번호(furnKey·floorKey)로 넣는다
    let unlockedMask = 0;
    //    (구역마다 6비트씩: 사양 단계·확장 단계 모두 64 미만, 구역 8개까지 겹치지 않는다)
    let tierKey = 0, expandKey = 0;
    const zTiers = state.zonePcTier;
    for (let i = 0; i < ZONES.length; i++) {
      const z = ZONES[i];
      if (unlockedSet.has(z.id)) unlockedMask |= 1 << i;
      tierKey = tierKey * 64 + (Number(zTiers?.[z.id]) || 1);
      expandKey = expandKey * 64 + seatExpansionLevel(state, z);
    }
    const f2 = state.floors?.[2];
    let f2Key = "";
    if (floor === 2) {
      for (let i = 0; i < FLOOR2_FACILITIES.length; i++) {
        const d = FLOOR2_FACILITIES[i];
        f2Key += `${d.id}${f2?.facilities?.[d.id] || 0}${state.gold >= facilityUpgradeCost(d, 0) ? "a" : ""}`;
      }
    }
    let f3Key = "";
    if (floor === 3) {
      for (let i = 0; i < RANK_FLOOR_ZONES.length; i++) {
        const id = RANK_FLOOR_ZONES[i].id;
        f3Key += `${isRankZoneBuilt(state, id) ? 1 : 0}${rankExpandLevel(state, id)}`;
      }
      const e = state.esports;
      if (e?.founded) f3Key += `e${e.color}${e.gear?.keyboard || 0}${e.gear?.headset || 0}${e.gear?.chair || 0}b${e.banners || 0}t${e.tier || 0}s${e.season?.no || 0}`;
      for (let i = 0; i < ARENA_STALLS.length; i++) f3Key += isStallOn(state, ARENA_STALLS[i].id) ? "S" : "s";
      f3Key += `${isMatchLive(state) ? "L" : ""}${feastOn(state) ? "F" : ""}`;
    }
    const pf = state.placedFurniture;
    const pfLen = pf ? pf.length : 0;
    let furnChanged = furnSeen.length !== pfLen * 5;
    if (furnChanged) furnSeen.length = pfLen * 5;
    for (let i = 0, o = 0; i < pfLen; i++, o += 5) {
      const f = pf[i], rot = furnitureRotation(f.rot);
      if (furnSeen[o] !== f.uid || furnSeen[o + 1] !== f.itemId || furnSeen[o + 2] !== f.tx || furnSeen[o + 3] !== f.ty || furnSeen[o + 4] !== rot) {
        furnSeen[o] = f.uid; furnSeen[o + 1] = f.itemId; furnSeen[o + 2] = f.tx; furnSeen[o + 3] = f.ty; furnSeen[o + 4] = rot;
        furnChanged = true;
      }
    }
    if (furnChanged) furnVersion += 1;
    const furnKey = furnVersion;
    const fl = state.interior?.floors;
    let floorKey = floorVersion; // 바닥재·조명이 달라졌으면 아래에서 번호를 올린다
    let floorChanged = floorSeen[0] !== fl?.lobby;
    floorSeen[0] = fl?.lobby;
    for (let i = 0, o = 1; i < ZONES.length; i++, o += 2) {
      const a = fl?.[ZONES[i].id], l = state.interior?.lights?.[ZONES[i].id];
      if (floorSeen[o] !== a || floorSeen[o + 1] !== l) { floorSeen[o] = a; floorSeen[o + 1] = l; floorChanged = true; }
    }
    if (floorChanged) floorKey = floorVersion += 1;
    const rv = state.rival;
    const rivalPromo = rv?.promo && rv.promo.until >= (state.day || 1) ? rv.promo.kind : "";
    const rivalKey = rv && !rv.disabled ? `${rv.status}|${rv.level}|${rv.tier}|${rv.style || ""}|${rivalPromo}` : "";
    // 길 건너 경쟁점이 생기면 그쪽까지 팬할 수 있게 카메라 범위를 넓힌다 (기본 화면 맞춤은 매장 기준 유지)
    setFrontZ(floor === 1 && rv && !rv.disabled && rv.status !== "none" ? STREET.rival.z1 + 1 : 18);
    if (floor === 1) {
      // 로비 중심부(키오스크·카운터·입구) + 연 구역들
      let x0 = 340, y0 = 205, x1 = 660, y1 = 548;
      for (let i = 0; i < ZONES.length; i++) {
        const z = ZONES[i];
        if (!unlockedSet.has(z.id)) continue;
        x0 = Math.min(x0, z.rect.x); y0 = Math.min(y0, z.rect.y);
        x1 = Math.max(x1, z.rect.x + z.rect.w); y1 = Math.max(y1, z.rect.y + z.rect.h);
      }
      setFocusRect({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    } else setFocusRect({ x: 0, y: BACK_WALL_Y, w: WORLD_W, h: WORLD_H - BACK_WALL_Y });
    const weather = weatherOf(state);
    const key = `${floor}|${phase}|${season}|${weather}|${unlockedMask}|${tierKey}.${expandKey}|${furnKey}|${f2Key}${f3Key}|${isFloor2Unlocked(state) ? 1 : 0}|${hasAutoCheckout(state) ? 1 : 0}|${state.upgrades?.autoKiosk ? 1 : 0}|${rivalKey}|${state.occasions?.anniv?.day === (state.day || 1) ? state.occasions.anniv.key : ""}${entranceTheme(state)}|${coolFanDay(state) ? "fan" : ""}|${wallOf(state)}:${floorKey}|${previewInterior?.kind || ""}${previewInterior?.areaId}:${previewInterior?.styleId}|${movingFurnitureUid}`;
    if (key !== staticKey) { staticKey = key; rebuildStatic(state, phase, unlockedSet, previewInterior, movingFurnitureUid); }

    // 2) NDS 소프트 매트 조명 · 시간대 색보정 · 배경 톤 (순흑 금지)
    //    아침(6~10시) 서늘한 자연광 / 낮 중립 / 노을 따뜻하게 / 밤 네온 대비 / 심야(0~6시) 차갑고 어둡게 / 아레나 경기 / 정전.
    //    정적 장면은 낮·노을·밤 3단계로만 다시 짓고(간판·창 불빛), 나머지는 GRADES 표 하나를 1초쯤에 걸쳐 부드럽게 옮겨 간다
    const blackout = Boolean(state.blackout);
    const arenaShow = floor === 3 && isMatchLive(state);
    stepGrade(GRADES[gradeName({ phase, hour, blackout, arenaShow })], dt, outdoorLight({ phase, hour, season, weather }, outTarget));

    // 3) 카메라: 사장님 추적 Lerp + 부드러운 줌
    const boss = state.boss;
    const bossMoving = Boolean(boss.movingUntil && now < boss.movingUntil) || (boss.path?.length > 0) || Math.hypot(boss.targetX - boss.x, boss.targetY - boss.y) > 2;
    if (!camera.centered) {
      // 처음엔 운영 영역 한가운데서 시작 (사장님이 움직이면 그때부터 따라간다)
      const fr = camera.focusRect;
      camera.target.x = fr ? SX(fr.x + fr.w / 2) : SX(boss.x);
      camera.target.z = fr ? SZ(fr.y + fr.h / 2) : SZ(boss.y);
      camera.centered = true;
      camera.followBoss = false;
    } else if (!decorate && (camera.followBoss || bossMoving)) {
      const distFromTarget = Math.hypot(SX(boss.x) - camera.target.x, SZ(boss.y) - camera.target.z);
      if (bossMoving && distFromTarget > 6.0) camera.followBoss = true;
      if (camera.followBoss) {
        const k = 1 - Math.exp(-8.5 * dt);
        camera.target.x += (SX(boss.x) - camera.target.x) * k;
        camera.target.z += (SZ(boss.y) - camera.target.z) * k;
      }
    }
    clampTarget();
    camera.zoom += (camera.zoomGoal - camera.zoom) * (1 - Math.exp(-12 * dt));
    applyCamera();

    // 4) 동적 배치 (캐릭터 · 모니터 화면 · LED · 파티클 · 고스트 표시)
    const b = dynBatch;
    b.charHi = 1 / worldPerPixel() >= CHAR_HI_PX_PER_UNIT;
    const pxPerUnit = 1 / worldPerPixel();
    b.charFar = pxPerUnit < CHAR_FAR_PX_PER_UNIT;
    b.seatedEvery = seatedRefreshSec(pxPerUnit);
    b.begin();
    if (floor === 1) {
      // 손님이 하는 게임을 모니터 색으로 (대화창을 안 열어도 매장 구성이 읽힌다). 사양 미달이면 화면이 끊긴다
      seatGuest.clear();
      for (const c of state.customers || []) if (c.seatId && c.state === "sitting") seatGuest.set(c.seatId, c);
      for (const zone of ZONES) {
        if (!unlockedSet.has(zone.id)) continue;
        for (const s of activeZoneSeats(state, zone)) {
          const L = SEAT_LAYOUT.get(s.id);
          const ss = state.seatStates[s.id];
          const guest = ss?.occupantId ? seatGuest.get(s.id) : null;
          const gameCol = guest?.game ? GAME_SCREEN[guest.game] : null;
          let screen = "#C9D6E6";
          if (blackout) screen = "#5E5370";
          else if (ss?.need === "repair") screen = Math.floor(now / 300) % 2 ? "#8FB4F2" : "#B8D0FA";
          else if (gameCol) screen = guest.specGap > 0 && Math.floor(now / 170 + s.id.charCodeAt(3)) % 5 === 0 ? "#8C8698" : gameCol.screen;
          else if (ss?.occupantId) screen = SEAT_IDLE_SCREENS[(s.id.charCodeAt(3) + Math.floor(now / 900)) % 4];
          else if (phase === "night") screen = "#8C86B8";
          b.add("box", "glow", screen, L.screen.x, 1.16, L.screen.z, 0.86, 0.5, 0.02, L.faceSeat, 0, 0, L.pick);
          if (gameCol) {
            // 모니터 뒷면: 게임별로 은은하게 다른 색 (카메라 쪽에서 보이는 면)
            b.add("box", "std", GAME_BACK[guest.game], L.monitor.x - L.dirX * 0.045, 1.16, L.monitor.z - L.dirZ * 0.045, 0.86, 0.5, 0.02, L.faceSeat);
            let sit = seatSitAt.get(s.id);
            if (sitBoot < 0) sitBoot = now;
            if (!sit || sit.id !== guest.id) { sit = { id: guest.id, at: now - sitBoot < 800 ? now - SIT_ICON_MS : now }; seatSitAt.set(s.id, sit); }
            const g = gameDef(guest.game);
            if (g && now - sit.at < SIT_ICON_MS) {
              badge(`sitg:${s.id}`, "tv3-label is-game-pop", `${ico(g.icon)}<span>${g.name}</span>`, L.monitor.x + L.rx * 0.38, 1.5, L.monitor.z + L.rz * 0.38, { optional: true });
            }
          }
          if (gameCol && !blackout && ss?.need !== "repair") {
            // 화면 속 게임 UI 띠 (장르 강조색) — 같은 색 손님끼리 모여 있으면 전용석 구성이 한눈에 보인다
            b.add("box", "glow", gameCol.ui, L.screen.x + L.dirX * 0.004, 0.98, L.screen.z + L.dirZ * 0.004, 0.78, 0.08, 0.02, L.faceSeat);
          }
          const led = ss?.dirty && !ss.occupantId ? "#E8BC89" : ss?.occupantId && !blackout ? PALETTE.mint : "#E9E1F2";
          b.add("box", "glow", led, L.led.x, 0.48, L.led.z, 0.08, 0.08, 0.02, L.faceSeat);
          if (guest && !blackout) {
            // 타닥타닥: 키보드 위 눌린 키 불빛이 좌우로 옮겨 다닌다 (손님이 실제로 게임 중인 느낌)
            const k = ((Math.floor(now / 110) + s.id.charCodeAt(3) * 3) % 5) - 2;
            const kx = L.desk.x + L.dirX * L.depth * 0.25 + L.rx * k * 0.12, kz = L.desk.z + L.dirZ * L.depth * 0.25 + L.rz * k * 0.12;
            b.add("box", "glow", gameCol?.ui || PALETTE.mint, kx, 0.825, kz, 0.1, 0.02, 0.07, L.faceSeat);
          }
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
    if (boss.path?.length && !boss.task && !decorate) {
      b.add("ring", "ghost", "#9ED4B1", SX(boss.targetX), 0.04, SZ(boss.targetY), 0.8, 0.8, 0.8, 0, Math.PI / 2);
    }
    b.add("ring", "ghost", "#9ED4B1", SX(boss.x), 0.04, SZ(boss.y), 1.2, 1.2, 1.2, 0, Math.PI / 2);
    // 캐릭터 옵션은 칸 하나(charOpts)를 돌려쓴다 — 캐릭터마다 새 객체를 만들지 않는다 (addCharacter 는 그 자리에서 읽기만 한다)
    charOpts.pick = null; charOpts.tool = carrying ? "tray" : bossTool; charOpts.swing = Boolean(bossTool); charOpts.trayHex = "#F6C9A8"; charOpts.scale = 1.15; charOpts.blinkSeed = 0.7;
    charOpts.cosmeticParts = state.boss?.cosmeticParts || state.meta?.cosmeticParts || state.cosmeticParts || null;
    addCharacter(b, bossLook, SX(boss.x), SZ(boss.y), bossYaw, bossMoving ? "walk" : "idle", t, charOpts);
    charOpts.cosmeticParts = null; charOpts.trayHex = undefined;
    if (bossMoving && now - lastBossDust > 220) {
      lastBossDust = now;
      spawnFx("dust", boss.x, boss.y);
    }
    // 사장님 이름표 글자는 이름·칭호·들고 있는 음식이 바뀔 때만 다시 만든다
    if (bossTag.name !== state.ownerName || bossTag.title !== state.equippedTitle || bossTag.carrying !== carrying) {
      bossTag.name = state.ownerName; bossTag.title = state.equippedTitle; bossTag.carrying = carrying;
      const ownerLabel = ownerNameBesideTitle(state.ownerName, state.equippedTitle);
      const tDef = state.equippedTitle ? titleDef(state.equippedTitle) : null;
      const titleHtml = tDef ? `<em class="tv3-title-tag is-${tDef.tier}">${esc(tDef.name)}</em>` : "";
      bossTag.html = `${carrying ? ico(carrying.cookIcon || "bowl") : ""}${titleHtml}${ownerLabel ? `<span>${esc(ownerLabel)}</span>` : ""}`;
    }
    badge("name:boss", "tv3-name is-boss", bossTag.html, SX(boss.x), 0, SZ(boss.y), BADGE_BOSS_NAME);
    if (blackout) b.add("disc", "ghost", "#FFEAB0", SX(boss.x), 0.03, SZ(boss.y), 3.4, 0.01, 3.4);

    if (floor === 1) {
      for (const k in roleSeen) roleSeen[k] = 0;
      for (const stf of state.staffEntities || []) {
        roleSeen[stf.type] = (roleSeen[stf.type] || 0) + 1;
        const idxInRole = roleSeen[stf.type];
        const mgmt = state.staffMgmt?.[stf.mgmtKey || stf.type] || state.staffMgmt?.[stf.type];
        if (mgmt?.offDay === state.day) continue;
        const meta = STAFF_SPECIES[stf.type] || STAFF_SPECIES.dog_manager;
        const moving = Boolean(stf.targetSeatId || stf.patrolTarget);
        const look = staffLooks[stf.type] || (staffLooks[stf.type] = lookForStaff(stf.type));
        const tool = stf.type === "bear_cleaner" ? "broom" : stf.type === "cat_server" && moving ? "tray" : null;
        charOpts.pick = null; charOpts.tool = tool; charOpts.swing = stf.type === "bear_cleaner" && !moving; charOpts.scale = 0.92; charOpts.blinkSeed = 1.3 + stf.type.length * 0.4 + idxInRole;
        addCharacter(b, look, SX(stf.x), SZ(stf.y), DIR_YAW[stf.dir] ?? 0, moving ? "walk" : "idle", t + stf.x * 0.01 + idxInRole * 0.7, charOpts);
        if (moving && now - lastNpcDust > 260) {
          lastNpcDust = now;
          spawnFx("dust", stf.x, stf.y);
        }
        const fatigue = mgmt?.fatigue || 0;
        // 이름표 글자·옵션은 알바마다 기억해 두고(렌더러 안 WeakMap) 순번·이동 여부·피로 막대가 바뀔 때만 다시 만든다
        let tag = staffTags.get(stf);
        if (!tag) { tag = { idx: -1, going: null, tired: null, key: "", cls: "", html: "", bar: { pct: 0, low: 0 }, click: null, opt: { dy: 20, optional: true, bar: null, click: null } }; staffTags.set(stf, tag); }
        const going = Boolean(stf.targetSeatId), tired = fatigue >= 40;
        if (tag.idx !== idxInRole || tag.going !== going || tag.tired !== tired || tag.type !== stf.type || tag.id !== stf.id) {
          tag.idx = idxInRole; tag.going = going; tag.tired = tired; tag.type = stf.type; tag.id = stf.id;
          const bar = tired ? `<i class="tv3-fatigue"></i>` : "";
          const statusTag = going ? `<em class="tv3-staff-act">이동 중</em>` : "";
          const numSuffix = idxInRole > 1 ? ` #${idxInRole}` : "";
          tag.key = `name:${stf.id || stf.type}`;
          tag.cls = `tv3-name is-staff is-role-${stf.type}`;
          tag.html = `<span>${meta.tag}${numSuffix}</span>${statusTag}${bar}`;
          // 일하러 가는 알바의 이름표를 누르면 무엇을 하는 중인지 안내한다 (뮤즈 재검수 12-07: 알바 본인 말풍선 클릭 무반응)
          tag.click = going && STAFF_BUSY[stf.type] ? { kind: "staff-busy", staff: stf.type } : null;
        }
        if (tired) { tag.bar.pct = Math.round(fatigue); tag.bar.low = fatigue >= 90 ? 2 : fatigue >= 70 ? 1 : 0; }
        tag.opt.bar = tired ? tag.bar : null;
        tag.opt.click = tag.click;
        badge(tag.key, tag.cls, tag.html, SX(stf.x), 0, SZ(stf.y), tag.opt);
      }

      streetLife(b, t, phase === "night" || blackout);
      rivalLife(b, state.rival, t, state.day || 1);
      // 문어 세무사: 고용하면 상주, 아니면 신고 기간에만 방문 (동네 명소부터)
      const tx = state.tax;
      if (tx && (tx.hired || (tx.bill && shopRankTier(state) >= 2))) {
        const scheming = Boolean(tx.bill?.offer && !tx.bill.evaded);
        addTaxman(b, TAXMAN_SPOT.x, TAXMAN_SPOT.z, t, { busy: Boolean(tx.bill), scheming, stained: Boolean(tx.bill?.evaded) });
        badge("taxman", "tv3-name is-staff is-taxman", `${ico("stats")}<span>문어 세무사${tx.bill ? (scheming ? " · 수상한 제안" : " · 신고 기간") : ""}</span>`, TAXMAN_SPOT.x, 0, TAXMAN_SPOT.z, { dy: 20, click: TAXMAN_PICK });
      }
      const cheering = (state.newYear?.cheerUntil || 0) > Date.now();
      const fanColor = state.esports?.color || "lavender";
      (state.customers || []).forEach((c, idx) => {
        const look = c.sheep ? SHEEP_LOOK : c.visitor ? lookForVisitor(c.avatar, c.townId) : c.fan ? lookForFan(c.avatar, fanColor) : lookForAvatar(c.avatar, "customer");
        // 손님별 클릭 정보는 손님 객체에 묶어 한 번만 만든다 (state 에는 쓰지 않는다 — 렌더러 안 WeakMap)
        let pick = npcPicks.get(c);
        if (!pick) { pick = { kind: "npc", data: c }; npcPicks.set(c, pick); }
        if (c.state === "sitting" && SEAT_LAYOUT.has(c.seatId)) {
          const L = SEAT_LAYOUT.get(c.seatId);
          // 제야의 종: 타종 순간 손님들이 자리에서 들썩이며 함께 새해를 맞는다
          // (모니터를 본 채 앉은 자세 그대로 자리에서 들썩인다 — 돌아서거나 의자 위에 서면 의자를 뚫는다)
          // 앉은 손님은 조각 기억을 다시 넣는다 (들썩일 때는 높이가 매 프레임 달라 기억이 안 맞으니 늘 새로 계산)
          addSeatedCharacter(b, seatedRecs, c, look, L.chair.x, L.chair.z, L.faceDesk, "sit", t + idx, 0.9, idx * 0.71, cheering ? Math.abs(Math.sin(t * 5.5 + idx * 1.3)) * 0.3 : 0, pick);
          if (c.sheep) badge(`name:${c.id}`, "tv3-name is-newyear", `${ico("star")}<span>${esc(c.role)} ${esc(c.name)}</span>`, L.chair.x, 0, L.chair.z, { dy: 20 });
          else if (c.firstGuest) badge(`name:${c.id}`, "tv3-name is-newyear", `${ico("star")}<span>${c.firstGuest}년 첫 손님 ${esc(c.name)}</span>`, L.chair.x, 0, L.chair.z, { dy: 20 });
          const storyNow = storyPending(state) && storyDef(state.stories.active.id).townId === c.townId;
          if (storyNow) badge(`story:${c.id}`, "tv3-mood is-story", `${ico("chat")}<span>이야기</span>`, L.chair.x, 2.5, L.chair.z, { dy: calm ? 0 : Math.floor(now / 420) % 2 });
          // 양·새해 첫 손님은 위에서 이미 이름표를 썼다: 같은 키를 또 쓰면 「첫 손님」이 덮이고 매 프레임 두 번 쓴다
          else if (!c.sheep && !c.firstGuest && c.regular && specialRegular(state, c.townId)) badge(`name:${c.id}`, "tv3-name is-special", `${ico("star")}<span>${esc(c.name)}</span>`, L.chair.x, 0, L.chair.z, { dy: 20, optional: true });
          if (c.visitor) {
            // 예고형 방문자: 이름표 + 자리 뒤 촬영 장비 (책상 반대쪽으로 1칸)
            visitorRig(b, c.townId, L.chair.x - Math.sin(L.faceDesk) * 1.15, L.chair.z - Math.cos(L.faceDesk) * 1.15, t);
            badge(`name:${c.id}`, "tv3-name is-visitor", `${ico("star")}<span>${esc(c.role)} ${esc(c.name)} 방송 중</span>`, L.chair.x, 0, L.chair.z, { dy: 20 });
          }
          const ss = state.seatStates?.[c.seatId];
          if (!ss?.need) {
            const sat = c.sat ?? 70;
            if (sat >= 80 && (Math.floor(now / 1200) + idx) % 3 === 0) badge(`mood:${c.id}`, "tv3-mood", ico("sparkle"), L.chair.x, 2.1, L.chair.z);
            else if (sat < 56) {
              // 불만이 쌓인 손님은 가장 큰 이유를 한마디로 말한다 (렉 걸려… / 시끄러워!)
              const gripe = SAT_GRIPES[topGripe(c)];
              if (gripe && (Math.floor(now / 1700) + idx) % 2 === 0) badge(`mood:${c.id}`, "tv3-mood is-gripe", `<i class="tv3-drop"></i><span>${gripe}</span>`, L.chair.x, 2.15, L.chair.z);
              else if (sat < 48) badge(`mood:${c.id}`, "tv3-mood is-sweat", `<i class="tv3-drop"></i>`, L.chair.x, 2.1, L.chair.z, { dy: calm ? 0 : Math.floor(now / 320 + idx) % 2 });
            }
          }
        } else {
          const moving = c.state !== "checkout_wait";
          charOpts.pick = pick; charOpts.tool = null; charOpts.swing = false; charOpts.scale = 0.9; charOpts.blinkSeed = idx * 0.89;
          addCharacter(b, look, SX(c.x), SZ(c.y), DIR_YAW[c.dir] ?? 0, moving ? "walk" : "idle", t + idx * 0.37, charOpts);
          if (c.visitor) badge(`name:${c.id}`, "tv3-name is-visitor", `${ico("star")}<span>${esc(c.role)} ${esc(c.name)}</span>`, SX(c.x), 0, SZ(c.y), { dy: 20 });
          if (moving && now - lastNpcDust > 260) {
            lastNpcDust = now;
            spawnFx("dust", c.x, c.y);
          }
        }
      });
    } else if (floor === 3) {
      // 3층 손님은 의자에 앉아 방송·경기 중 (자리 정보만 읽는다)
      const f3 = state.floors?.[3];
      // 대회 중이면 아레나 앞 5석은 우리 e스포츠 팀 선수(팀 유니폼)
      const team = state.esports?.founded && state.esports.players.length >= 5 && isMatchLive(state) ? state.esports : null;
      for (let zi = 0; zi < RANK_FLOOR_ZONES.length; zi++) {
        const z = RANK_FLOOR_ZONES[zi];
        const seats = f3?.seats?.[z.id];
        if (!seats || !isRankZoneActive(state, z.id)) continue;
        for (let i = 0; i < z.seats.length; i++) {
          const occ = seats[i];
          if (!occ || !(occ.left > 0)) continue;
          const sp = z.seats[i];
          const player = team && z.id === "esports_arena" && i < 5 ? team.players[i] : null;
          const look = player ? lookForPlayer(player.avatar, team.color, teamPattern(team)) : lookForAvatar(occ.avatar || "300545", "customer");
          addSeatedCharacter(b, seatedRecs, sp, look, SX(sp.x), SZ(sp.y), DIR_YAW[sp.dir] ?? 0, "sit", t + i * 0.6 + zi, 0.9, (i + 1) * 0.37 + zi, sp.seatY || 0);
        }
      }
      // 선수단 회식: 우리 팀 선수 5명이 상 둘레 방석에 앉는다
      if (feastOn(state)) {
        const e = state.esports, fx = SX(F3_FEAST[0]), fz = SZ(F3_FEAST[1]);
        for (let i = 0; i < FEAST_SEAT_OFFSETS.length; i++) {
          const off = FEAST_SEAT_OFFSETS[i], p = e.players[i];
          addSeatedCharacter(b, seatedRecs, off, lookForPlayer(p.avatar, e.color, teamPattern(e)), fx + off.x, fz + off.z, off.ry, "sit", t + i * 0.7, 0.9, (i + 1) * 0.53, 0.06);
        }
      }
      f3Motion(b, state, now, t);
    } else {
      for (const g of f2?.guests || []) {
        addCharacter(b, lookForAvatar(g.avatar || "300545", "customer"), SX(g.x), SZ(g.y), DIR_YAW[g.dir] ?? 0, g.wait > 0 ? "idle" : "walk", t + g.x * 0.01, { scale: 0.9, blinkSeed: (g.x || 1) * 0.17 });
      }
    }

    // 배치 모드: 격자 + 배치된 가구 선택 테두리 + 미리보기
    if (decorate && !previewInterior && floor === 1) {
      // 격자선을 진하게 해 눈으로 본 칸과 실제 칸이 어긋나 보이지 않게 한다 (뮤즈 오후 제보: 타일 경계가 옅음)
      for (let tx = 2; tx <= GRID_COLS - 2; tx++) b.add("box", "ghost", "#5F5866", SX(tx * TILE), 0.04, (SZ(4 * TILE) + SZ((GRID_ROWS - 2) * TILE)) / 2, 0.05, 0.01, GRID_ROWS - 6);
      for (let ty = 4; ty <= GRID_ROWS - 2; ty++) b.add("box", "ghost", "#5F5866", 0, 0.04, SZ(ty * TILE), GRID_COLS - 4, 0.01, 0.05);
      for (const f of state.placedFurniture || []) {
        if (f.uid === movingFurnitureUid) continue;
        const def = getFurnitureDef(f.itemId);
        if (!def) continue;
        const { w, h } = furnitureFootprint(def, f.rot);
        const sel = f.uid === selectedFurnitureUid;
        const rx = SX((f.tx + w / 2) * TILE), rz = SZ((f.ty + h / 2) * TILE);
        b.add("box", "ghost", sel ? "#F7D478" : "#B8E0D2", rx, sel ? 0.055 : 0.045, rz, w + 0.14, sel ? 0.05 : 0.03, h + 0.14);
        if (sel && def.radiusTiles && !furnitureDraft) {
          b.add("disc", "ghost", "#B8E0D2", rx, 0.042, rz, def.radiusTiles * 2, 0.01, def.radiusTiles * 2);
        }
      }
      if (furnitureDraft) {
        const { def, tx, ty, rot, valid } = furnitureDraft;
        const { w, h } = furnitureFootprint(def, rot);
        const cx = SX((tx + w / 2) * TILE), cz = SZ((ty + h / 2) * TILE);
        // 방음 파티션: 소음 길목(두 구역 중심을 잇는 선)을 바닥 노란 점선으로 보여 준다 (뮤즈 재검수 12-07)
        let offPath = false;
        if (def.absorb) {
          for (const seg of noisePathSegments(state)) {
            const ax = SX(seg.a.x), az = SZ(seg.a.y), dx = SX(seg.b.x) - ax, dz = SZ(seg.b.y) - az;
            const len = Math.hypot(dx, dz);
            const ry = -Math.atan2(dz, dx);
            for (let t = 0.3; t < len; t += 0.9) {
              b.add("box", "std", "#E9B949", ax + (dx * t) / len, 0.06, az + (dz * t) / len, 0.55, 0.03, 0.2, ry);
            }
          }
          offPath = valid && !partitionPaths(state, def.id, tx, ty, rot).length;
        }
        b.add("box", "ghost", !valid ? "#EB7680" : offPath ? "#F2D27A" : "#84C99B", cx, 0.05, cz, w, 0.06, h);
        // 놓일 칸 테두리: 진한 4변 (고스트가 옅어 어느 칸에 놓이는지 잘 안 보였다)
        const edge = valid ? "#2F6F59" : "#B44B52";
        b.add("box", "ghost", edge, cx, 0.09, cz - h / 2, w + 0.08, 0.04, 0.08);
        b.add("box", "ghost", edge, cx, 0.09, cz + h / 2, w + 0.08, 0.04, 0.08);
        b.add("box", "ghost", edge, cx - w / 2, 0.09, cz, 0.08, 0.04, h + 0.08);
        b.add("box", "ghost", edge, cx + w / 2, 0.09, cz, 0.08, 0.04, h + 0.08);
        // 놓을 수 없는 칸: 책상·가구에 가려 바닥 빨강이 안 보였다 (뮤즈 재검수 12-06) — 반투명 빨간 기둥으로 위로 띄운다
        if (!valid) b.add("box", "ghost", "#EB7680", cx, 0.5, cz, w + 0.04, 1.0, h + 0.04);
        if (def.radiusTiles) {
          b.add("disc", "ghost", valid ? "#B8E0D2" : "#F5B8CC", cx, 0.042, cz, def.radiusTiles * 2, 0.01, def.radiusTiles * 2);
        }
        positionedFurniture(b, def, tx, ty, rot, "ghost", null, state.seasonIndex || 0);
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
    if (floor === 1 && showNoise && !hideBadges) {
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

    // 매장 안 계절 파티클(꽃잎·반딧불·낙엽·눈)은 뺐다 (12-11 사용자 결정: 상시 움직임 금지, 계절감은 매장 바깥 풍경과 비·눈이 맡는다)

    // 상호작용 하이라이트 링 · 조리 대기 표시
    if (nearestInteractable && !decorate && !hideBadges) {
      const pulse = 1 + Math.sin(now / 180) * 0.08;
      b.add("ring", "ghost", PALETTE.butter, SX(nearestInteractable.x), 0.05, SZ(nearestInteractable.y), 1.5 * pulse, 1.5 * pulse, 1.5 * pulse, 0, Math.PI / 2);
      const action = { clean: "청소", order: "조리", repair: "수리", checkout: "정산", fusebox: "복구", stairs: "이동", npc: "대화", "unlock-zone": "구역 열기" };
      const label = action[nearestInteractable.taskKind || nearestInteractable.kind] || "상호작용";
      badge("interact", "tv3-key", `<b>E</b> <span>${label}</span>`, SX(nearestInteractable.x), 2.4, SZ(nearestInteractable.y), { dy: -18 });
    }
    if (floor === 1 && bubbles.some((bb) => bb.kind === "order" || bb.kind === "vip") && !decorate) {
      const cb = COUNTER_BOX;
      const blink = Math.floor(now / 260) % 2 === 0;
      b.add("box", "ghost", blink ? "#FFE082" : "#FFD166", SX(cb.x + 40), 1.3, SZ(cb.y + 62), 2.2, 0.06, 1.1);
      badge("cook", "tv3-label is-gold", `${ico("pan")}<span>조리</span>`, SX(cb.x + 40), 1.6, SZ(cb.y + 62), { dy: calm ? 0 : Math.sin(now / 190) * 3 });
    }

    // 바깥 비·눈 (1층, 흔들림 줄이기·움직임 줄이기면 없음)
    if (floor === 1 && (weather === "rainy_day" || weather === "snowy_day")
      && !document.documentElement.classList.contains("tv2-reduce-fx") && !reducedMotionMq?.matches) {
      weatherFall(b, weather, now / 1000, camera.target.x, camera.target.z);
    }
    stepParticles(dt, b);
    stepCoins(b, now);
    b.end();

    // 5) HTML 배지: 간판 · 존 해금 · 말풍선 · 2층 시설
    const zb = SZ(BACK_WALL_Y);
    if (floor === 1) {
      badge("sign", "tv3-sign", `<span>${esc(state.shopName || "길모퉁이 PC방")}</span>`, 0, 2.55, zb + 0.18, { optional: true });
      tiltBadge("sign", 2.55, zb + 0.18);
      // 계절 시즌 현수막 글자 (입구 아치 위 천 위치)
      const themeId = entranceTheme(state);
      if (themeId) {
        const bannerText = themeId === "newyear_week" ? `${state.newYear.year} ${zodiacOf(state.newYear.year)}의 해` : themeId === "dongji" ? "동지 팥죽" : themeId === "seol" ? "새해 복 많이" : themeId === "daeboreum" ? "정월대보름" : themeId === "national" ? NATIONAL_TITLE[state.kdays.active] : themeId === "finals" ? "협곡 결승 단체 관람" : CALENDAR_EVENTS[themeId].title;
        badge("season-banner", "tv3-label is-season", `<span>${esc(bannerText)}</span>`, 0, 3.72, 17.9, { optional: true });
        tiltBadge("season-banner", 3.72, 17.9);
      }
      // 이웃 가게 이름표 · 매점/먹자리/셀프 코너 설명 이름표는 뺐다 (사용자 12-06: 불필요한 이름표가 정신없음).
      // 화면 글자는 누를 수 있거나 플레이에 필요한 것만 남긴다 — 가게 간판 · 오락기 입구 · 해금/증설 · 계단 · 소음/예약.
      badge("arcade", "tv3-label", `${ico("joystick")}<span>휴식 오락기</span>`, SX(235), 2.2, SZ(522), { optional: true, click: ARCADE_PICK });
      // 길 건너 경쟁점 (입구 왼쪽 길가). 1초에 한 번만 다시 계산한다
      if (now - rivalAt > 1000) {
        rivalAt = now;
        const ri = rivalInfo(state);
        rivalHtml = !ri || ri.status === "none" || ri.status === "closed" ? ""
          : ri.status === "announced" ? `<span>길 건너 ${esc(ri.name)}</span><em>공사 중 D-${ri.daysToOpen}</em>`
          : `<span>길 건너 ${esc(ri.name)}</span><em>내 점유율 ${Math.round(ri.share * 100)}%</em>`;
      }
      if (rivalHtml) {
        const rvSignY = (6.35 + Math.min(2, Math.max(0, (rv?.level || 1) - 1)) * 0.32) * RS;
        badge("rival", "tv3-label is-rival", rivalHtml, RIVAL_OX, rvSignY, RIVAL_OZ - 2.52 * RS, { click: RIVAL_PICK });
      }
      // 구역 구매 카드는 영업 준비·마감 때만 (사용자 제보 12-06: 영업 중 서빙하다 잘못 눌러 돈이 나감)
      for (const zone of state.dayPhase === "open" ? [] : ZONES) {
        if (unlockedSet.has(zone.id)) continue;
        const r = zone.rect;
        const afford = state.gold >= zone.cost;
        badge(`unlock:${zone.id}`, `tv3-unlock${afford ? " is-afford" : ""}`, `${ico("lock")}<b>${esc(zone.name)}</b><em>${zone.cost.toLocaleString("ko-KR")} G</em>`, SX(r.x + r.w / 2), 1.7, SZ(r.y + r.h / 2), { click: { kind: "unlock-zone", zoneId: zone.id } });
      }
      // 좌석 증설: 다음 2석 자리 위에 가격 배지 (영업 준비·마감 때만 — 영업 중엔 말풍선과 겹치지 않게)
      if (state.dayPhase !== "open" && !buildSheetOpen && !hideBadges) {
        for (const zone of ZONES) {
          if (!unlockedSet.has(zone.id)) continue;
          const info = seatExpansionInfo(state, zone.id);
          if (!info || info.maxed || state.gold < info.cost) continue;
          const ls = info.seats.map((s) => SEAT_LAYOUT.get(s.id).desk);
          const bx = ls.reduce((a, d) => a + d.x, 0) / ls.length, bz = ls.reduce((a, d) => a + d.z, 0) / ls.length;
          badge(`seatx:${zone.id}`, "tv3-label is-gold", `${ico("hammer")}<span>+${info.seats.length}석 ${info.cost.toLocaleString("ko-KR")}G</span>`, bx, 1.6, bz, { click: { kind: "seat-expand", zoneId: zone.id }, optional: true });
        }
      }
      if (isFloor2Unlocked(state)) badge("stairs", "tv3-label is-gold", "<span>2F 계단</span>", SX(STAIRS_POINT.x), 1.9, SZ(STAIRS_POINT.y), { click: { kind: "stairs", toFloor: 2 } });
      else if (isRankFloorOpen(state)) badge("stairs", "tv3-label is-gold", "<span>3F 계단</span>", SX(STAIRS_POINT.x), 1.9, SZ(STAIRS_POINT.y), { click: { kind: "stairs", toFloor: 3 } });
      if (state.counterQueue?.length > 0 && !hasAutoCheckout(state)) {
        const q = state.counterQueue.length;
        // 만족도가 깎이기 시작한(warnSec 초과) 손님이 있으면 말풍선으로 먼저 알린다
        const urgent = state.counterQueue.some((e) => (e?.waitSec || 0) > (BALANCE.manualCheckout?.warnSec ?? 7) - 3);
        bubbles.push({ seatId: null, kind: "checkout", caption: `${urgent ? "급해요! " : ""}${q > 1 ? `정산×${q}` : "정산"}`, sat: null, wx: COUNTER_CHECKOUT_POINT.x, wy: COUNTER_CHECKOUT_POINT.y, h: 2.2 });
      }
      if (blackout) bubbles.push({ seatId: null, kind: "fusebox", caption: "정전 복구!", sat: null, wx: FUSEBOX_POINT.x, wy: BACK_WALL_Y + 6, h: 2.6 });
      if (!hideBadges) {
        drawBubbles(bubbles, now);
        drawOffscreenMarkers(bubbles);
        if (state.dayPhase === "prep" && !decorate) drawArcadeEdge();
      }
    } else if (floor === 3) {
      badge("sign2", "tv3-sign", "<span>3F 프로층</span>", 0, 2.55, zb + 0.18);
      tiltBadge("sign2", 2.55, zb + 0.18);
      badge("stairs", "tv3-label is-mint", "<span>1F PC방으로</span>", SX(STAIRS_POINT.x), 1.9, SZ(STAIRS_POINT.y), { click: { kind: "stairs", toFloor: 1 } });
      const tier = shopRankTier(state);
      const tourney = isTournamentDay(state);
      for (const z of RANK_FLOOR_ZONES) {
        const r = z.rect;
        const cx = SX(r.x + r.w / 2), cz = SZ(r.y + r.h / 2);
        if (!isRankZoneBuilt(state, z.id)) {
          if (tier < z.reqTier) {
            badge(`f3:${z.id}`, "tv3-label", `${ico("lock")}<span>${esc(josa(z.name, "은/는"))} ${esc(z.rankName)} 등급에 열려요</span>`, cx, 1.7, cz);
          } else {
            badge(`f3:${z.id}`, `tv3-unlock${state.gold >= z.cost ? " is-afford" : ""}`, `${ico("hammer")}<b>${esc(z.name)}</b><em>${z.cost.toLocaleString("ko-KR")} G, ${z.seats.length}석</em>`, cx, 1.7, cz, { click: { kind: "rank-zone-build", zoneId: z.id } });
          }
          continue;
        }
        const n = rankFloorOccupancy(state, z.id);
        const booths = rankSeatCount(state, z.id);
        const live = z.id === "streaming_studio"
          ? (n > 0 ? `방송 중 ${n}/${booths}` : "방송 쉬는 중")
          : finalsWatching(state)
            ? `결승 단체 관람 중, 관중 ${standCrowd(state)}/${standSeatCount(state)}`
            : `${matchCaption(state) || (tourney ? "대회 날" : "팀 연습")} ${n}/${z.seats.length}, 관중 ${standCrowd(state)}/${standSeatCount(state)}`;
        const paused = !isRankZoneActive(state, z.id);
        badge(`f3:${z.id}`, `tv3-label${!paused && ((tourney || finalsWatching(state)) && z.id === "esports_arena") ? " is-gold" : ""}`, `<span>${esc(z.name)} ${paused ? "등급이 내려가 쉬는 중" : live}</span>`, cx, 3.2, SZ(r.y + 8));
        // 증설 배지: 다음에 열릴 자리 위 (영업 중에는 숨김, 1층 좌석 증설과 같은 규칙)
        const info = rankExpandInfo(state, z.id);
        if (!paused && info && !info.maxed && state.dayPhase !== "open") {
          let bx, bz, by = 1.4;
          if (z.id === "streaming_studio") {
            // 다음 빈 부스 자리 바로 위 (구역 이름표와 겹치지 않게 낮게)
            const sp = z.seats[booths];
            bx = SX(sp.x); bz = SZ(sp.y) + 0.4; by = 0.8;
          } else {
            const p0 = ARENA_STANDS[standSeatCount(state)];
            bx = SX(560); bz = SZ(p0.y);
          }
          const what = z.id === "streaming_studio" ? `+${info.step}부스` : `관람석 +${info.step}석`;
          badge(`f3x:${z.id}`, `tv3-label ${state.gold >= info.cost ? "is-gold" : ""}`, `${ico("hammer")}<span>${what} ${info.cost.toLocaleString("ko-KR")}G</span>`, bx, by, bz, { click: { kind: "rank-expand", zoneId: z.id } });
        }
      }
    } else {
      badge("sign2", "tv3-sign", "<span>2F 복합 놀이공간</span>", 0, 2.55, zb + 0.18);
      tiltBadge("sign2", 2.55, zb + 0.18);
      badge("stairs", "tv3-label is-mint", "<span>1F PC방으로</span>", SX(STAIRS_POINT.x), 1.9, SZ(STAIRS_POINT.y), { click: { kind: "stairs", toFloor: 1 } });
      for (const def of FLOOR2_FACILITIES) {
        const lv = f2?.facilities?.[def.id] || 0;
        const r = def.rect;
        const cx = SX(r.x + r.w / 2), cz = SZ(r.y + r.h / 2);
        if (lv === 0) {
          if (state.dayPhase === "open") continue;
          const cost = facilityUpgradeCost(def, 0);
          badge(`f2:${def.id}`, `tv3-unlock${state.gold >= cost ? " is-afford" : ""}`, `${ico("hammer")}<b>${esc(def.name)} 설치</b><em>${cost.toLocaleString("ko-KR")} G, ${esc(def.subtitle)}</em>`, cx, 1.7, cz, { click: { kind: "floor2-upgrade", facilityId: def.id } });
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
    drawFloats(now);
    if (deferredBadges?.length) {
      // 마감 청소 중에는 작업 말풍선·화살표에 자리와 클릭 우선권을 준다.
      let visible = 0;
      for (const b of badges.values()) if (b.frame === badgeFrame && b.shown) visible++;
      const taskHits = hitTargets;
      hitTargets = [];
      for (const args of deferredBadges) {
        if (visible >= CLOSING_BADGE_LIMIT) break;
        if (badge(...args, taskHits)?.shown) visible++;
      }
      hitTargets.push(...taskHits);
    }
    sweepBadges();

    gl.render(scene, cam);

    const elapsed = performance.now() - frameStart;
    layerStats.frames += 1;
    layerStats.lastFrameMs = Number(elapsed.toFixed(3));
    const n = Math.min(layerStats.frames, 60);
    layerStats.avgFrameMs = Number(((layerStats.avgFrameMs * (n - 1) + elapsed) / n).toFixed(3));
    layerStats.drawCalls = gl.info.render.calls;
    layerStats.triangles = gl.info.render.triangles;
    if (qaMode && layerStats.frames === 90 && !qaLogged) {
      qaLogged = true;
      const snap = sampleCanvas();
      const json = JSON.stringify(snap);
      overlay.dataset.qaMetrics = json;
      console.info("THREE_QA_METRICS", json);
    }
  }

  function queueBossPose(name) {
    bossPose = { name, pending: true };
  }

  /** 클릭/터치 판정: ① HTML 배지 ② Raycaster 로 3D 메시(userData 피킹 정보) */
  let lastState = null;
  const renderWithState = (state, opts) => { lastState = state; render(state, opts); };

  function hitTest(clientX, clientY, furnitureOnly = false) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    for (let i = furnitureOnly ? -1 : hitTargets.length - 1; i >= 0; i--) {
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
    let fixedFallback = null;
    for (const hit of hits) {
      const part = hit.object.userData.part;
      const pick = part?.picks[hit.instanceId];
      if (!pick) continue;
      if (furnitureOnly) {
        if (pick.kind === "furniture") return pick;
        if (!fixedFallback && (pick.kind === "fixed_prop" || pick.kind === "counter" || pick.kind === "arcade")) {
          fixedFallback = pick;
        }
        continue;
      }
      if (pick.kind === "furniture" || pick.kind === "fixed_prop") continue;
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
    return furnitureOnly ? fixedFallback : null;
  }

  function drawBossPortrait() {
    return false; // HUD 초상화는 createChibiPreview(canvas) 가 3D 봉제인형으로 그린다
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
        shadowCasters: 0, shadowMap: 0, dprCap: MAX_PIXEL_RATIO, postPasses: 0,
      },
    };
  }
  if (typeof window !== "undefined") window.__THREE_GAME_DIAGNOSTICS__ = { sampleCanvas, stats: () => ({ ...layerStats }), parts: () => ({ static: [...staticBatch.parts.values()].filter((p) => p.count).map((p) => [`${p.geoName}|${p.matName}`, p.count]), dynamic: [...dynBatch.parts.values()].filter((p) => p.count).map((p) => [`${p.geoName}|${p.matName}`, p.count]) }) };

  function onContextLost(e) {
    e.preventDefault();
    staticKey = "";
    opts.onContextLost?.();
  }
  function onContextRestored() {
    staticKey = "";
    camera.sized = false;
    needsResize = true;
    resize();
    applyCamera();
    opts.onContextRestored?.();
  }
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  /** 언마운트: geometry · material · texture · InstancedMesh · renderer 해제 */
  function dispose() {
    if (disposed) return;
    disposed = true;
    mainRendererUsers = Math.max(0, mainRendererUsers - 1);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    if (typeof document !== "undefined") document.fonts?.removeEventListener?.("loadingdone", resetBadgeSizes);
    ro?.disconnect();
    if (typeof window !== "undefined") window.removeEventListener("resize", onCanvasResize);
    staticBatch.dispose();
    dynBatch.dispose();
    if (mainRendererUsers <= 0 && previewUsers <= 0) disposeShared();
    gl.renderLists.dispose();
    gl.dispose();
    overlay.remove();
    badges.clear();
  }

  resize();
  applyCamera();

  return {
    camera,
    saveCamera: () => {
      const { target, az, el, zoom, zoomGoal, followBoss, centered, userZoom, zoomInit } = camera;
      const position = { ...target };
      return () => {
        Object.assign(camera, { target: position, az, el, zoom, zoomGoal, followBoss, centered, userZoom, zoomInit });
        applyCamera();
      };
    },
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
    shake,
    preloadFx: () => {},
    queueBossPose,
    drawBossPortrait,
    dispose,
    /** 그래픽 컨텍스트 유실 중인가. 유실 중엔 dispose 후 다시 만들지 말고 자동 복구(onContextRestored)를 기다려야 한다 */
    isContextLost: () => !disposed && Boolean(gl.getContext()?.isContextLost()),
    getLayerStats: () => ({ ...layerStats, badges: badges.size, particles: particles.length }),
  };
}
