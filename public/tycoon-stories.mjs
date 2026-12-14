/**
 * 축 10-2 단골 연재 스토리.
 *
 * 한 편 = 5장면, 하루 1장면, 장면마다 선택지 2개. 그 단골이 온 날 말을 걸면 장면이 열리고, 못 보면 다음 날 이어진다(사라지지 않음).
 * 결말은 2갈래(머무는 결말 / 떠나는 결말)이고 나쁜 결말은 없다 — 보상의 종류만 다르다.
 *   공통: 인기도 +300, 특별 단골(금테) 등록
 *   머무는 결말: 그 단골이 올 확률 1.5배   /   떠나는 결말: 한정 가구 1개 (명예 단골로 가끔 방문)
 * 동시에 1편만. 한 편이 끝나고 7일 뒤 다음 편(시작 하루 전 예고).
 * 이 모듈은 엔진을 import 하지 않는다. 수치는 사용자 확정값(2026-12-07).
 */

export const STORY = {
  minRankTier: 1, // 동네 가게부터
  minRegulars: 1, // 단골 1명 이후
  gapDays: 7,
  hearts: 300,
  stayPickWeight: 1.5,
  comeAtMin: 11 * 60, // 이야기 주인공은 오전 11시 이후 첫 빈자리에 앉는다
  giftDecor: 12, // 기념 액자와 같은 꾸미기 점수
};

const S = (text, a, b) => ({ text, choices: [a, b] });
const C = (label, reply, lean) => ({ label, reply, lean });

export const STORIES = [
  {
    id: "coco_job", townId: "town:coco", title: "코코의 면접 준비",
    intro: "밤샘 게이머 코코가 요즘 부쩍 말수가 줄었어요.",
    scenes: [
      S("사장님… 저 사실 취준 중이에요. 면접 또 떨어져서, 집에 있기 싫어서 왔어요.",
        C("여기서 쉬다 가요", "고마워요. 여기 오면 숨이 좀 쉬어져요.", "stay"),
        C("다음엔 꼭 될 거예요", "그 말, 진짜 오랜만에 들어요.", "leave")),
      S("자소서 또 쓰는 중인데요. 장점 칸에 뭘 쓰죠…",
        C("밤샘해도 끄떡없는 끈기", "푸핫, 그거 진짜 써도 돼요?", "stay"),
        C("포기 안 하는 게 장점", "…그러네요. 다섯 번 떨어지고도 또 쓰고 있으니까.", "leave")),
      S("서류 두 군데 붙었어요! 하나는 이 동네, 하나는 먼 도시 큰 회사요.",
        C("가까운 곳이면 자주 보겠네요", "그쵸? 퇴근하고 바로 올 수 있어요.", "stay"),
        C("큰 회사도 도전해 봐요", "떨리지만… 해 볼게요.", "leave")),
      S("내일 면접이라 오늘은 게임 안 하고 예상 질문만 볼게요. 구석 자리 하나만 쓸게요.",
        C("컵라면은 서비스예요", "사장님 최고… 힘낼게요!", "stay"),
        C("일찍 들어가서 푹 자요", "네, 오늘은 진짜 일찍 갈게요.", "leave")),
      S("사장님, 결과 나왔어요. 근데… 어떡하죠?",
        C("어디든 응원해요, 여긴 늘 열려 있어요", "그 말 들으니까 마음이 정해졌어요.", "stay"),
        C("가고 싶은 곳으로 가요", "네. 용기 내 볼게요.", "leave")),
    ],
    endings: {
      stay: { title: "퇴근길 단골", text: "코코는 동네 회사에 합격했어요. 이제 퇴근하면 넥타이를 풀고 제일 먼저 여기로 와요." },
      leave: { title: "명예 단골", text: "코코는 먼 도시의 큰 회사로 떠났어요. 떠나기 전, 응원 화분을 두고 갔어요. 휴가 때면 꼭 들른대요." },
    },
    gift: { id: "story_coco_plant", name: "코코의 응원 화분", desc: "코코가 떠나며 두고 간 화분. 작은 응원 팻말이 꽂혀 있다" },
  },
  {
    id: "jihoon_game", townId: "town:jihoon", title: "지훈의 첫 게임",
    intro: "펭귄 프로그래머 지훈이 구석 자리에서 뭔가를 만들고 있어요.",
    scenes: [
      S("아, 들켰다. 사실 게임하러 오는 게 아니라 제 게임 만들러 와요. 집에선 집중이 안 돼서.",
        C("여기서 마음껏 만들어요", "진짜요? 그럼 저 자리 이제 제 지정석이에요.", "stay"),
        C("완성되면 꼭 보여 줘요", "첫 번째 플레이어는 사장님이에요.", "leave")),
      S("버그가 안 잡혀요… 캐릭터가 자꾸 벽 뚫고 나가요. 사흘째예요.",
        C("잠깐 쉬었다 봐요", "…아, 쉬고 오니까 보이네요. 부호가 반대였어요.", "stay"),
        C("그것도 기능이라고 우겨요", "푸핫, 「벽 통과 모드」… 나쁘지 않은데요?", "leave")),
      S("데모 나왔어요. 여기 손님들한테 한 판씩 시켜 봐도 돼요?",
        C("제일 좋은 자리에 깔아요", "와, 줄 선 거 보세요. 꿈인가…", "stay"),
        C("솔직한 평가를 받아 봐요", "욕도 좀 먹었는데, 다 적어 놨어요.", "leave")),
      S("큰 게임 회사에서 같이 일하재요. 근데 가면 제 게임은 접어야 한대요.",
        C("만들던 게임은 어떡해요", "…그쵸. 저도 그게 제일 마음에 걸려요.", "stay"),
        C("큰 데서 배우는 것도 길이에요", "그쵸… 배워 와서 더 크게 만들면 되죠.", "leave")),
      S("오늘까지 답 줘야 해요. 사장님이면 어떻게 할 거예요?",
        C("여기서 끝까지 만들어 봐요", "네. 제 게임, 제 손으로 끝낼게요.", "stay"),
        C("좋은 기회는 잡아요", "다녀올게요. 진짜 놀러 올게요.", "leave")),
    ],
    endings: {
      stay: { title: "지정석 개발자", text: "지훈은 제안을 거절하고 게임을 완성했어요. 지금도 구석 지정석에서 다음 게임을 만들고 있어요." },
      leave: { title: "명예 단골", text: "지훈은 큰 회사로 갔어요. 떠나기 전, 자기 게임 데모가 든 작은 오락기를 선물했어요." },
    },
    gift: { id: "story_jihoon_cab", name: "지훈의 데모 오락기", desc: "지훈의 첫 게임 데모가 들어 있는 작은 오락기" },
  },
  {
    id: "seoa_live", townId: "town:seoa", title: "서아의 방송 슬럼프",
    intro: "고양이 스트리머 서아가 방송도 안 켜고 멍하니 앉아 있어요.",
    scenes: [
      S("요즘 방송이 재미없어요. 시청자 수만 보게 되고… 오늘은 그냥 게임만 할래요.",
        C("오늘은 그냥 놀다 가요", "응. 방송 안 켜고 게임하는 거 진짜 오랜만이다.", "stay"),
        C("푹 쉬고 다시 켜요", "그런가… 그럼 오늘은 재충전!", "leave")),
      S("옆자리 초딩이 제 플레이 보고 박수 쳤어요. 딱 한 명인데 이상하게 기분 좋더라고요.",
        C("처음 방송할 때 생각나죠", "맞아. 처음엔 세 명 보는데도 신났었는데.", "stay"),
        C("그 얘기 방송에서 해 봐요", "오, 썰 하나 생겼다.", "leave")),
      S("여기서 방송 켜 봤는데요, 뒤에서 손님들 훈수 두는 게 다 나갔거든요. 반응 미쳤어요.",
        C("그 자리 방송석으로 써요", "진짜? 「길모퉁이 방송」 시작해야겠다!", "stay"),
        C("어디서든 잘할 거예요", "헤헤, 자신감 좀 돌아왔어.", "leave")),
      S("대회 해설 제안이 왔어요. 근데 전국 돌아야 해서 여기 자주 못 올 것 같아요.",
        C("아쉽지만 고민되겠어요", "응… 여기 방송이 이제 막 재밌어졌는데.", "stay"),
        C("해설 목소리로 딱이에요", "그치? 나 목소리 하나는 자신 있거든.", "leave")),
      S("내일까지 답해야 해요. 솔직히 사장님 말 듣고 정하려고 왔어요.",
        C("여기 방송석은 늘 비워 둘게요", "…그럼 나, 여기 남을래.", "stay"),
        C("큰 무대에 서 봐요", "알았어. 해설석에서 길모퉁이 자랑할게!", "leave")),
    ],
    endings: {
      stay: { title: "길모퉁이 방송인", text: "서아는 해설 제안을 미루고 「길모퉁이 방송」을 이어 가요. 방송석은 이제 가게 명물이에요." },
      leave: { title: "명예 단골", text: "서아는 대회 해설자가 됐어요. 떠나기 전, 사인 보드를 걸어 두고 갔어요. 중계에서 가끔 가게 얘기를 해요." },
    },
    gift: { id: "story_seoa_sign", name: "서아의 사인 보드", desc: "서아가 떠나며 남긴 사인 보드. 「길모퉁이 최고!」" },
    // 남는 결말 대사 「방송석은 이제 가게 명물이에요」에 맞춘 선물 (12-14)
    stayGift: { id: "story_seoa_booth", name: "서아의 방송석", desc: "서아가 「길모퉁이 방송」을 하는 자리. 마이크와 작은 조명이 놓여 있어요" },
  },
];

export function storyDef(id) {
  return STORIES.find((s) => s.id === id) || null;
}

/** 가구 카탈로그에 들어갈 스토리 선물 (무료 · 떠나는 결말에서 해금 · 1개만) */
export const STORY_FURNITURE = STORIES.flatMap((s) => [s.gift, s.stayGift].filter(Boolean).map((g) => ({
  id: g.id, name: g.name, category: "prop", cost: 0, decor: STORY.giftDecor, w: 1, h: 1,
  reward: true, limit: 1, story: s.id, stats: [`데코 +${STORY.giftDecor}`, "이야기 한정"], desc: g.desc,
})));

const int = (v, fb = 0) => (Number.isFinite(Number(v)) && v !== null ? Math.floor(Number(v)) : fb);

export function ensureStories(state) {
  let st = state.stories;
  if (!st || typeof st !== "object" || Array.isArray(st)) st = state.stories = { active: null, done: {}, nextDay: null };
  if (!st.done || typeof st.done !== "object" || Array.isArray(st.done)) st.done = {};
  for (const [k, v] of Object.entries(st.done)) {
    if (!storyDef(k) || !v || (v.ending !== "stay" && v.ending !== "leave")) delete st.done[k];
    else st.done[k] = { ending: v.ending, day: int(v.day, 1) };
  }
  const a = st.active;
  if (a && (!storyDef(a.id) || st.done[a.id])) st.active = null;
  else if (a) {
    st.active = {
      id: a.id, from: int(a.from, 1), scene: Math.max(0, Math.min(storyDef(a.id).scenes.length - 1, int(a.scene))),
      seenDay: int(a.seenDay), cameDay: int(a.cameDay), stay: Math.max(0, int(a.stay)), leave: Math.max(0, int(a.leave)),
    };
  }
  st.nextDay = st.nextDay == null ? null : int(st.nextDay, 1);
  return st;
}

/** 하루 넘김: 조건이 되면 다음 편을 예고한다 (내일부터 시작). ctx = { rankTier, regulars } */
export function storiesRollover(state, ctx = {}) {
  const st = ensureStories(state);
  const out = { announced: [] };
  const day = state.day || 1;
  if (st.active) return out;
  if ((ctx.rankTier || 0) < STORY.minRankTier || (ctx.regulars?.length || 0) < STORY.minRegulars) return out;
  if (st.nextDay != null && day < st.nextDay) return out;
  const next = STORIES.find((s) => !st.done[s.id]);
  if (!next) return out;
  st.active = { id: next.id, from: day + 1, scene: 0, seenDay: 0, cameDay: 0, stay: 0, leave: 0 };
  out.announced.push({ id: next.id, title: next.title, townId: next.townId, intro: next.intro });
  return out;
}

/** 오늘 볼 장면이 남아 있는지 */
export function storyPending(state) {
  const a = state.stories?.active;
  const day = state.day || 1;
  return Boolean(a && day >= a.from && a.seenDay < day);
}

/** 오늘 가게에 올 이야기 주인공 townId (아직 안 왔고 볼 장면이 남았으면) */
export function storyGuestDue(state) {
  const a = state.stories?.active;
  if (!a || !storyPending(state) || a.cameDay >= (state.day || 1) || (state.minutes || 0) < STORY.comeAtMin) return null;
  return storyDef(a.id).townId;
}
export function markStoryGuestCame(state) {
  if (state.stories?.active) state.stories.active.cameDay = state.day || 1;
}

/** 이 주민에게 말을 걸면 열리는 오늘의 장면 (없으면 null) */
export function storyScene(state, townId) {
  const a = state.stories?.active;
  if (!a || !storyPending(state)) return null;
  const def = storyDef(a.id);
  if (def.townId !== townId) return null;
  const sc = def.scenes[a.scene];
  return { storyId: def.id, title: def.title, index: a.scene, total: def.scenes.length, text: sc.text, choices: sc.choices.map((c) => c.label) };
}

/**
 * 선택지를 고른다. 마지막 장면이면 결말을 낸다.
 * 반환: { ok, reply, ending?: { kind, title, text, hearts, gift?, townId, storyTitle } } — 인기도·단골·가구 지급은 엔진이 한다.
 */
export function chooseStory(state, choiceIdx) {
  const a = state.stories?.active;
  if (!a || !storyPending(state)) return { ok: false, reason: "none" };
  const def = storyDef(a.id);
  const choice = def.scenes[a.scene].choices[choiceIdx];
  if (!choice) return { ok: false, reason: "invalid" };
  const day = state.day || 1;
  a[choice.lean] += 1;
  a.seenDay = day;
  if (a.scene < def.scenes.length - 1) {
    a.scene += 1;
    return { ok: true, reply: choice.reply, left: def.scenes.length - a.scene };
  }
  const kind = a.stay > a.leave ? "stay" : "leave";
  state.stories.done[def.id] = { ending: kind, day };
  state.stories.active = null;
  state.stories.nextDay = day + STORY.gapDays;
  const end = def.endings[kind];
  return {
    ok: true, reply: choice.reply,
    ending: { kind, title: end.title, text: end.text, hearts: STORY.hearts, gift: endGift(def, kind)?.id || null, giftName: endGift(def, kind)?.name || null, townId: def.townId, storyId: def.id, storyTitle: def.title },
  };
}

/** 결말 선물: 떠나면 gift, 남으면 stayGift(있는 이야기만) */
function endGift(def, kind) {
  return kind === "leave" ? def.gift : def.stayGift || null;
}

/** 특별 단골(금테) 여부와 결말 */
export function specialRegular(state, townId) {
  for (const s of STORIES) {
    const d = state.stories?.done?.[s.id];
    if (d && s.townId === townId) return { storyId: s.id, title: s.endings[d.ending].title, ending: d.ending, day: d.day };
  }
  return null;
}

/** 단골 추첨 가중치 (머무는 결말의 특별 단골은 1.5배) */
export function storyPickWeight(state, townId) {
  return specialRegular(state, townId)?.ending === "stay" ? STORY.stayPickWeight : 1;
}

/** 예고 배너·시트용 */
export function storyForecast(state) {
  const a = state.stories?.active;
  if (!a) return [];
  const def = storyDef(a.id);
  const day = state.day || 1;
  return [{
    kind: "story", id: def.id, title: `단골 이야기 · ${def.title}`, dday: Math.max(0, a.from - day),
    scene: a.scene + 1, total: def.scenes.length, pending: storyPending(state), townId: def.townId, intro: def.intro,
  }];
}

/** 시트용 전체 목록: 끝난 편(결말)·진행 중·아직 안 열린 편 */
export function storyShelf(state) {
  const st = state.stories || {};
  return STORIES.map((s) => {
    const d = st.done?.[s.id];
    if (d) return { id: s.id, title: s.title, townId: s.townId, status: "done", ending: d.ending, endTitle: s.endings[d.ending].title, text: s.endings[d.ending].text, day: d.day };
    if (st.active?.id === s.id) return { id: s.id, title: s.title, townId: s.townId, status: "active", scene: st.active.scene + 1, total: s.scenes.length };
    return { id: s.id, title: "???", townId: null, status: "locked" };
  });
}
