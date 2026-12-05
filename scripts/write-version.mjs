#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

function resolveVersion() {
  const sha = (process.env.GITHUB_SHA || "").trim();
  if (sha) return sha.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim() || "dev";
  } catch {
    return "dev";
  }
}

export const RELEASE_NOTES = [
  {
    version: "qa5b",
    date: "2026-12-05",
    title: "새 마감재 · 건설 카테고리 · 표정 수정",
    items: [
      "[신규] 모던 바닥·벽지 6종 (콘크리트·와이드 오크·그레이지 타일 등)",
      "[신규] 건설 탭 카테고리 칩 (전체·가구·설비·데코·마감재)",
      "[개선] 붓기 판매 금액 토스트, 떠나기 직전 손님 말풍선 경고",
      "[수정] 윙크·새침 눈, 펭귄 흰 얼굴, 호랑이 → 여우 귀·꼬리",
      "[개선] 패치노트는 최신 버전만 먼저, 지난 버전은 월별로 접어 보기",
    ],
  },
  {
    version: "qa5",
    date: "2026-12-05",
    title: "정산 장부 · 붓기 조리 · 표시 개선",
    items: [
      "정산 장부 상세 내역 합계가 보유 골드와 맞도록 정리, 블루스크린 환불 금액 표시",
      "붓기 조리 게이지가 누르는 동안 정확히 차오르고, 결과와 실패 이유를 알려 줘요",
      "기본 이름일 때 「초보 사장님 사장님」 겹침 수정, 랭킹에 「내 가게」 표시",
      "매점 카드에 판매가·원가·마진 표시, 이웃 간식 가격 표시, 이벤트 선택 시간 연장",
      "계산 대기 만족도 감소 완화, 정산창이 화면 밖으로 잘리던 문제 수정",
    ],
  },
  {
    version: "phase2",
    date: "2026-12-04",
    title: "메뉴 가격 · 마케팅 · 가게 등급 · 날씨와 달력",
    items: [
      "매점 메뉴 가격 ±20% 조정 (가격이 오르면 학생 손님이 주문을 포기하기도 해요)",
      "경영 탭에 가게 등급 · 마케팅 캠페인 · 7/14일 추이 차트 추가",
      "날씨·달력·돌발 유행이 손님 흐름에 영향, 정산서에 오늘 목표 대비 결과 표시",
      "알바 숙련도 성장, 단골 손님 요청, 다음 목표 안내, 헤어 7종·표정 7종 추가",
    ],
  },
  {
    version: "round2",
    date: "2026-12-04",
    title: "드레스룸 · 3D 가구 미리보기 · 카드형 방명록",
    items: [
      "하단 '꾸미기' 전용 드레스룸 및 좌측 상단 프로필(영구 특성) 메뉴 분리",
      "배치 카탈로그 3D 가구 미리보기(회전·사장님 크기 비교) 및 바닥 배치 고스트 즉시 표시",
      "동네 PC방 카드형 방명록(작성자 전신 캐릭터 스냅샷·칭호·좋아요·답글)",
      "접속 시 업데이트 공지 자동 표시 및 꾸미기 모드 기본 매장 시설 안내 추가",
    ],
  },
  {
    version: "qa4",
    date: "2026-12-04",
    title: "저장 보호 · 꾸미기 · 장부 상세 개선",
    items: [
      "데이터 초기화 시 이전 서버 세이브로 되돌아가지 않도록 저장 보호 강화",
      "꾸미기 모드에서 러그·소품 선택 및 드래그 이동 개선 + 배치 테두리 표시",
      "결산 창 ESC·Space 조작 및 장부 변동 내역 펼침 상세 추가",
      "모바일 상단 시계·영업 카드 레이아웃 정리 및 업데이트 알림 추가",
    ],
  },
  {
    version: "qa3",
    date: "2026-12-04",
    title: "초반 경영 밸런스 · 알바·조리 UX 개선",
    items: [
      "초반 개업 1–2일차 임대료 면제 및 손님 기본 정원 확대",
      "서빙냥 VIP·만족도 우선 서빙 및 이동 중 상태 배지 표시",
      "파스텔 5% 틴트 포인트 적용 및 작업 바로가기 필 추가",
    ],
  },
];

export function buildVersionPayload({ version = resolveVersion(), builtAt = new Date().toISOString() } = {}) {
  return {
    version,
    builtAt,
    notes: RELEASE_NOTES,
  };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("write-version.mjs")) {
  const payload = buildVersionPayload();
  const outPath = new URL("../public/version.json", import.meta.url);
  writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Wrote public/version.json (${payload.version})`);
}
