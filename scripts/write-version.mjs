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
    version: "qa5f",
    date: "2026-12-06",
    title: "탭 전환 · 매점 소품 다듬기",
    items: [
      "[개선] 탭·필터 전환이 부드럽게, 상위 탭은 세그먼트 모양으로",
      "[수정] 명예의 전당 1등 캐릭터가 떨리던 모션 수정",
      "[수정] 매점 설비 위에서 '배치 가능'으로 뜨던 안내 수정",
      "[수정] 가구 옮기기 칩이 10초 뒤 확실히 닫히게",
      "[개선] 셀프 코너 소품 보강, 주변 상가·매점 이름표 정리",
    ],
  },
  {
    version: "qa5e",
    date: "2026-12-06",
    title: "매장 배치 정리 · 매점 먹자리",
    items: [
      "[개선] 구역 사이 통로를 모두 2칸으로 통일하고 바닥 칸에 맞춰 정렬",
      "[신규] 커플존 아래 매점 먹자리: 셀프바·원형 테이블 4개·셀프 코너",
      "[개선] 매점 주방을 ㄷ자로 막고 뒤 작업대(싱크·재료) 추가",
      "[수정] 먹자리 소품·주방 뒤로 손님이 지나가지 않게 막음",
      "[개선] 기존 가구는 새 배치에 맞춰 자동으로 옮겨져요",
    ],
  },
  {
    version: "qa5d",
    date: "2026-12-06",
    title: "하단 5탭 · 방학·대회 달력",
    items: [
      "[개선] 하단 메뉴 5탭(가게·손님·직원·꾸미기·게시판), 탭 안은 위 칩으로 전환",
      "[신규] 여름·겨울방학, 봄 리그·가을 대회 이름과 시작 안내",
      "[신규] 브리핑에 이번 주 7일 달력과 다가오는 이벤트 D-day",
      "[개선] 명예의 전당: 매출 0G 제외, 4위부터 접기, 내 순위·같은 이름 구분",
      "[개선] 모바일 상단 HUD 두 줄 정리, 보기 버튼은 상단으로",
    ],
  },
  {
    version: "qa5c",
    date: "2026-12-06",
    title: "주문 순서 · 알바 중복 · 실수 구매 방지",
    items: [
      "[개선] 주문 말풍선에 접수 순번, 알바는 먼저 온 주문부터",
      "[개선] 알바가 처리 중인 일은 잠금 표시, 영업 중엔 구역 구매 카드 숨김",
      "[수정] 조리 중 주문을 알바가 가로채 PERFECT 금액이 깎이던 문제",
      "[수정] 심야 미해금 심야 미션, 키오스크 2대, 모바일 소리 꺼짐",
      "[개선] 옷별 몸통 실루엣, 레벨업·알림 오래 표시, 완료 버튼 정리",
    ],
  },
  {
    version: "qa5b",
    date: "2026-12-05",
    title: "영업 속도 · 레벨업 · 꾸미기 개선",
    items: [
      "[신규] 영업 중 일시정지·2배속, 배경 음악 켜기",
      "[신규] 레벨업 연출, 랭킹 시상대, 메뉴별 판매표",
      "[신규] 모던 바닥·벽지 6종, 배치 탭 카테고리",
      "[개선] 가구를 누르면 바로 옮기기, 보유 수량·골드 부족 표시",
      "[수정] 미션 당일 교체, 작업 칩 클릭, 윙크·펭귄·여우 표정",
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
