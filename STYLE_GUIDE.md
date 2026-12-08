# 3D Art Style Guide: NDS Soft Low-Poly Plushie

이 문서는 프로젝트의 모든 3D 캐릭터, 소품, 배경 에셋이 **닌텐도 DS(NDS)·PS1 감성의 귀여운 봉제인형(Plushie) 로우폴리** 톤으로 통일되도록 강제하는 아트 바이블입니다.

AI(Gemini 등)와 작업할 때 이 파일과 레퍼런스 이미지를 함께 첨부하고, 모든 3D 코드가 아래 규칙과 셰이더 함수를 재사용하도록 지시하세요.

## 1. AI 작업 절대 규칙 (DO / DON'T)

### 반드시 지킬 것 (DO)

* **비율 고정**: 모든 캐릭터는 **1.5\~2등신 SD(Chibi)** 비율을 유지한다. (큰 만두형 머리 + 작은 배형 몸통 + 짧은 콩알 팔다리)

* **단일 베이스 바디 재사용**: 캐릭터마다 기본 머리·몸통 메시를 새로 설계하지 말고, 아래 `createSquircleHeadGeometry` / `createPlushBodyGeometry` 베이스를 공유한 뒤 **귀·앞머리·소품·컬러·얼굴 텍스처만 교체**한다.

* **전용 매트 셰이더 강제**: 모든 캐릭터와 소품 메시에는 반드시 `createNdsMatteMaterial()` 커스텀 셰이더를 적용한다.

* **2D 얼굴 텍스처**: 눈·코·입·볼터치는 3D 도형으로 모델링하지 말고 256×256 `CanvasTexture`로 그려 얼굴 중앙보다 약간 아래쪽(`y ≈ 136/256`)에 옹기종기 배치한다.

* **부드러운 실루엣**: 폴리곤 세그먼트는 적게(`segments = 8~12`) 유지하되, **Smooth Shading**을 사용해 각진 실루엣과 보들보들한 표면 음영을 동시에 얻는다.

* **팝업 창과 버튼은 한눈에 달라야 한다 (사용자 12-08 「팝업창과 그냥 버튼이 비슷해서 구분을 못해」).** ① HUD(상단 바·독·이름표)는 반투명 유리 ② 버튼은 아래 턱(안쪽 2px 그림자)이 있는 「누르는 키」, 누르면 1px 내려감 ③ 팝업 창(시트·모달·대화창·코치 카드·둘러보기)은 불투명 종이 `#fffdf9` + 1.5px 진한 테두리 + 안쪽 겹테 + 들뜬 그림자 + 크림 색 띠 제목줄(`--pop-*` 토큰, `tycoon-v2.css` 맨 아래). 새 팝업을 만들면 이 공통 틀 선택자 목록에 클래스를 넣는다. 팝업 뒤 화면은 충분히 어둡게(시트·모달 rgba(22,20,19,.6) + 흐림 + 채도 낮춤) 눌러서 창만 보이게 한다. 국경일 카드에는 태극기(`taegukgiSVG`, 비율·괘 위치 그대로)를 쓴다.

### 절대 금지할 것 (DON'T)

* `THREE.MeshStandardMaterial` / `MeshPhongMaterial` 기본 PBR 광택 사용 금지 (플라스틱처럼 보임).

* `flatShading: true` 사용 금지 (날카로운 삼각형 크리스탈 로우폴리 느낌 금지).

* 순수 검은색(`#000000`) 그림자, 강한 대비의 직사광선, 금속성(`metalness`)·광택(`specular`) 효과 금지.

* 손가락, 관절, 목, 사실적인 인체 비율 묘사 금지.

## 2. 파스텔 컬러 팔레트 표준

그림자 색상은 검은색을 섞지 말고, 베이스 색보다 채도를 살짝 유지하면서 명도만 낮춘 파스텔 톤(`shadow`)을 사용한다.

| 프리셋 이름 | Base (몸통) | Shadow (음영) | Accent (리본·소품) | Inner (귀 안·꼬리) | Blush (볼터치) | Line (눈·입) | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| 솜사탕 블루 | `#cdd7e2` | `#9aa8bc` | `#f3d5a5` | `#e8eef5` | `#f2a6b3` | `#3e4452` | 
| 밀크 베이지 | `#e6decb` | `#bfb297` | `#b8d7e8` | `#f5efe2` | `#ef9fa3` | `#4a4339` | 
| 딸기 우유 | `#ecc6cb` | `#c5959d` | `#f6e7b8` | `#fae2e5` | `#e67d8e` | `#4f3a3f` | 
| 말차 민트 | `#bcd6d2` | `#8eaead` | `#f5d2c8` | `#e0f0ed` | `#ef9fa3` | `#384a48` | 
| 코코아 베어 | `#c4a68d` | `#967860` | `#7bc47f` | `#e6d3be` | `#e88b8b` | `#3f2e22` | 
| 흑임자 캣 | `#373a42` | `#1f2128` | `#e06363` | `#565a66` | `#d97885` | `#e6d8cc` | 

* **배경 권장 톤**: `#f9f8f5` (웜 오프화이트) 또는 파스텔 톤의 밝은 배경.

* **바닥 그림자**: 실시간 하드 섀도우(`castShadow`) 대신 캐릭터 발밑에 부드러운 원형 그라데이션 디스크(`rgba(120, 113, 108, 0.24)`) 배치 권장.

## 3. 표준 NDS 소프트 매트 셰이더 (Three.js)

Half-Lambert 래핑 음영 + 수직 AO + 미세한 패브릭 림라이트로 광택 없는 솜인형 질감을 구현한다.

```
import * as THREE from 'three';

export const NDS_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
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

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;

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
    vec3 color = mix(uShadowColor, uBaseColor, clamp(shade, 0.0, 1.0));

    // 3) 미세한 패브릭 림라이트 (플라스틱 광택 없음)
    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    color += vec3(1.0, 0.99, 0.97) * rim * 0.07;

    // 4) 256x256 저해상도 얼굴/디테일 텍스처 합성
    if (uHasMap > 0.5) {
      vec4 tex = texture2D(uMap, vUv);
      color = mix(color, tex.rgb * (0.86 + 0.14 * softLight), tex.a);
    }

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createNdsMatteMaterial({
  baseColor = '#cdd7e2',
  shadowColor = '#9aa8bc',
  shadowStrength = 0.4,
  aoMinY = -0.8,
  aoMaxY = 0.7,
  faceMap = null,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor:      { value: new THREE.Color(baseColor) },
      uShadowColor:    { value: new THREE.Color(shadowColor) },
      uLightDir:       { value: new THREE.Vector3(0.45, 0.78, 0.65).normalize() },
      uShadowStrength: { value: shadowStrength },
      uAoMinY:         { value: aoMinY },
      uAoMaxY:         { value: aoMaxY },
      uMap:            { value: faceMap },
      uHasMap:         { value: faceMap ? 1.0 : 0.0 },
    },
    vertexShader: NDS_VERTEX_SHADER,
    fragmentShader: NDS_FRAGMENT_SHADER,
  });
}

```

## 4. 베이스 캐릭터 지오메트리 & 256×256 얼굴 UV

### 1.5등신 만두형 머리 & 몸통 빌더

* `headMesh.rotation.y = -Math.PI / 2`를 적용해야 `SphereGeometry`의 UV 중앙 `(0.5, 0.5)`이 정면(`+Z`)을 향한다.

```
export function createSquircleHeadGeometry(seg = 10) {
  const geo = new THREE.SphereGeometry(0.84, seg, Math.max(6, Math.round(seg * 0.8)));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // 볼살이 살짝 통통한 만두형 실루엣
    const cheek = y < 0 ? 1.0 + Math.abs(y) * 0.14 : 1.0 - y * 0.04;
    pos.setXYZ(i, x * 1.15 * cheek, y * 0.92, z * 0.96 * (y < 0 ? 1.05 : 1.0));
  }
  geo.computeVertexNormals();
  return geo;
}

export function createPlushBodyGeometry(seg = 10) {
  const geo = new THREE.SphereGeometry(0.48, seg, Math.max(6, Math.round(seg * 0.8)));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const tummy = y < 0 ? 1.12 : 0.92;
    pos.setXYZ(i, x * 0.96 * tummy, y * 1.02, z * 0.88 * tummy);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createCuteFaceTexture({
  lineColor = '#3e4452',
  blushRgba = '242, 166, 179',
  blushAlpha = 0.5,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const cx = 128;
  const cy = 136; // 얼굴 중앙보다 살짝 낮게 배치

  // 은은한 볼터치
  [-22, 22].forEach((dx) => {
    const g = ctx.createRadialGradient(cx + dx, cy + 5, 1, cx + dx, cy + 5, 13);
    g.addColorStop(0, `rgba(${blushRgba}, ${blushAlpha})`);
    g.addColorStop(1, `rgba(${blushRgba}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + dx, cy + 5, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  // 콩알 눈 + 화이트 하이라이트
  [-16, 16].forEach((dx) => {
    ctx.fillStyle = lineColor;
    ctx.beginPath();
    ctx.arc(cx + dx, cy - 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + dx - 1, cy - 3, 1.0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 작은 코와 입
  ctx.fillStyle = lineColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2.5, 2.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - 2.6, cy + 4.8, 2.6, 0.15 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 2.6, cy + 4.8, 2.6, 0.1 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

```

## 5. Blender `.glb` 모델에 동일 셰이더 일괄 적용하기

추후 Blender에서 모델링한 `.glb` 캐릭터나 소품을 `GLTFLoader`로 불러올 때 아래 헬퍼로 재질을 교체하면 코드 생성 에셋과 100% 동일한 톤이 유지된다.

```
export function applyNdsMatteToGltf(root, { shadowTint = 0.78, shadowStrength = 0.4 } = {}) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const src = obj.material;
    const baseCol = src.color ? src.color.clone() : new THREE.Color('#e6decb');
    const shadowCol = baseCol.clone().multiplyScalar(shadowTint);
    obj.material = createNdsMatteMaterial({
      baseColor: '#' + baseCol.getHexString(),
      shadowColor: '#' + shadowCol.getHexString(),
      shadowStrength,
      faceMap: src.map || null,
    });
  });
}

```

## 6. UI/UX 스타일 규칙: 모던 미니멀 플로팅 HUD

3D 캐릭터만 귀엽게 돋보이고 UI는 극도로 절제된 **모던 미니멀 플로팅 HUD** 원칙을 따른다.

### 반드시 지킬 것 (DO)

* **풀스크린 3D 뷰포트**: 3D 캔버스가 화면의 100%를 차지하도록 배치하고, 컨트롤은 필요한 항목만 화면 하단 중앙의 **반투명 플로팅 필(Floating Pill Dock)** 위에 올린다.
* **뉴트럴 95% + 차콜 주요 CTA + 은은한 파스텔 포인트(5% 이내)**: 배경(`#f5f3ef`), 기본 텍스트(`#23211f`), 보조 텍스트(`#57534e`), 얇은 구분선(`rgba(35, 33, 31, 0.08)`)을 기본으로 쓰고 주요 CTA·활성 탭은 차콜(`#23211f`)을 유지한다. 모달/시트 헤더, 안내 카드, 상태/작업 뱃지, 손익 카드 등 소면적 포인트에는 3D 코지 디오라마와 어울리는 저채도 은은한 파스텔 틴트(피치·세이지 민트·라벤더·크림, 투명도 8~16% 수준)를 허용한다.
* **고정 타이포그래피 시스템**:
  * **본문·일반 UI·수치·설명 텍스트**: `--font-body: "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;` (`11px~13px`, `font-weight: 500~600`, 수치 `tabular-nums`).
  * **포인트 폰트**: `--font-accent: "MabinogiClassic", "Noto Sans KR", sans-serif;` (**마비옛체 영구 고정**, `font-display: swap;`). 적용 대상은 게임 타이틀, 매장 간판, 상단 HUD 매장명, 레벨/상태 배지, 팝업 모달 헤더, 주요 CTA 버튼 라벨, 업적 달성 배너로 한정한다.

### 절대 금지할 것 (DON'T)

* 사이드바가 화면을 반 가르는 기본 어드민 대시보드 레이아웃 금지.
* 시스템 이모지, 고채도 원색 버튼 도배, 굵은 그라데이션 배지, 진하고 뚱뚱한 카드 그림자 금지.
* `MabinogiClassic`과 `Noto Sans KR` 외의 임의 포인트/픽셀 폰트(`Galmuri`, `TtukttakGamja`) 혼용 금지.
* 불필요한 설명 문구, 튜토리얼 배너, 장식용 아이콘 남발 금지.
* **글자 길이 때문에 버튼 크기가 바뀌거나 두 줄로 꺾이는 것 금지 (사용자 12-08 강하게 지적).** 버튼 글자는 짧게(2~5자 권장) 고정하고, 가격·개수처럼 바뀌는 값은 버튼 밖 안내 줄에 쓴다. 나란히 놓인 버튼은 같은 폭 한 줄(`grid` 균등 칸 + `white-space: nowrap`). 긴 설명이 필요하면 `aria-label`에 둔다. 새 버튼을 넣으면 360px 폭에서 한 줄인지 확인한다.

### 표준 CSS 토큰 (복붙용)

```css
@font-face {
  font-family: "MabinogiClassic";
  src: url("https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2207-01@1.0/MabinogiClassicR.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

:root {
  --bg-canvas: #f5f3ef;
  --ink-primary: #23211f;
  --ink-muted: #57534e;
  --hud-surface: rgba(255, 253, 249, 0.78);
  --hud-border: rgba(35, 33, 31, 0.08);
  --hud-shadow: 0 10px 30px rgba(35, 33, 31, 0.05);
  --font-body: "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
  --font-accent: "MabinogiClassic", "Noto Sans KR", sans-serif;
}

.hud-glass {
  background: var(--hud-surface);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--hud-border);
  box-shadow: var(--hud-shadow);
  border-radius: 9999px;
}

.hud-btn {
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-muted);
  padding: 6px 12px;
  border-radius: 9999px;
  background: transparent;
  border: 1px solid transparent;
  transition: all 0.15s ease;
}

.hud-btn.active {
  background: var(--ink-primary);
  color: #faf8f4;
}
```