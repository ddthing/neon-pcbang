# 가운데 점과 줄표 문구 목록 (2026-12-14, 고치기 전 확인용)

이번 배포 전부터 있던 문구 중 가운데 점(·)이나 줄표가 들어간 곳 전체예요. 아직 아무것도 고치지 않았어요.

| 묶음 | 개수 |
|---|---|
| 1. 띄어 쓴 「 · 」로 말을 이어 붙인 곳 | 382 |
| 2. 붙여 쓴 낱말 나열 (가게·손님·직원) | 144 |
| 3. 줄표 (—, -) | 21 |
| 4. 지난 업데이트 소식 | 54 |
| 5. 유저가 안 보는 곳 (개발 도구, 콘솔) | 8 |

## 1. 띄어 쓴 「 · 」로 말을 이어 붙인 곳

| 파일 | 줄 | 지금 문구 |
|---|---|---|
| cafe.html | 165 | 봄 1일 · 준비 중 |
| cafe.html | 244 | 6석에서 시작해 63석까지 · 첫 3일 임대료 면제 |
| cafe.html | 277 | 다음 · 가게 낼 동네 고르기 |
| cafe.html | 347 | 모퉁이 대국장 (오목 · 알까기) |
| cafe.html | 426 | 봉투: 통팥 0 · 슈크림 0 · 피자 0 |
| cafe.html | 493 | 초급 (9×9 · 10) |
| cafe.html | 494 | 중급 (16×16 · 40) |
| cafe.html | 495 | 고급 (24×16 · 80) |
| acidrain.js | 161 | ${score.toLocaleString()}점 · ${cpmText} |
| boot-guard.js | 114 | 조금만 기다려 주세요 · 처음엔 시간이 좀 걸려요 |
| knit-unravel.js | 58 | ${i}단계 · ${KNIT_PATTERNS[i - 1].name} |
| knit-unravel.js | 212 | ${game.stage}탄 도안 · ${game.patternName} |
| knit-unravel.js | 275 | ${game.patternName} · ${game.score.toLocaleString()}점 |
| merge.js | 310 | ${score.toLocaleString()}점 · 최고 타일 ${max} |
| pvp.js | 291 | 키보드로 두기 · 방향키로 이동, Enter로 착수 |
| pvp.js | 292 | 키보드로 튕기기 · [ ]로 돌 선택, ← →로 각도, ↑ ↓로 세기, Enter로 발사 |
| pvp.js | 559 | ${Math.floor(keyboardCell / 15) + 1}행 ${keyboardCell % 15 + 1}열 · ${stone === 1 ? "흑돌" : stone === 2 ? "백돌" : "빈 교차점"} |
| pvp.js | 563 | 내 돌 ${keyboardStone % stones.length + 1}번 · 위치 ${Math.round(stone.x)}, ${Math.round(stone.y)} · 각도 ${keyboardAngle}도 · 세기 ${keyboardPower} |
| solitaire.js | 265 | ${formatSec(elapsedSec)} · ${game.moves}수 |
| solitaire.js | 268 | ${total.toLocaleString()}점 · ${game.moves}수 |
| sudoku.js | 105 | ${pts.toLocaleString()}점 · ${metric} |
| tetris.js | 217 | ${lines}줄 · Lv.${level} |
| tetris.js | 218 | ${score.toLocaleString()}점 · ${lines}줄 |
| tetris.js | 352 | ← → 이동 · ↑ 회전 · Space 하드드롭 · C 홀드 |
| tycoon-achievements.mjs | 23 | 매점 매출 +40% · PC 요금 −20% |
| tycoon-achievements.mjs | 24 | PC 요금 +30% · 손님 −20% · 손님이 소음에 더 예민 |
| tycoon-achievements.mjs | 25 | 손님 +20% · 체류 −20% · 팁 없음 |
| tycoon-achievements.mjs | 26 | 유행 게임 손님 쏠림·요금 +30% · 그 외 게임 요금 −10% |
| tycoon-ads.mjs | 23 | 오늘 직접 조리 PERFECT · GOOD 판정 확대 |
| tycoon-ads.mjs | 131 | 오늘은 조리 PERFECT · GOOD 구간이 넓어져요 |
| tycoon-collection-data.mjs | 14 | 완성 기념 액자 · 단골 도감 |
| tycoon-collection-data.mjs | 20 | 완성 기념 액자 · 메뉴 도감 |
| tycoon-collection-data.mjs | 26 | 완성 기념 액자 · 칭호 도감 |
| tycoon-collection.mjs | 21 | 숨은 레시피 · 조합실에서 찾기 |
| tycoon-collection.mjs | 24 | ${limitedLabel(def)} · 아직 못 팔았으면 ${rerun}에도 다시 나와요 |
| tycoon-collection.mjs | 24 | ${limitedLabel(def)} · 그 시기가 오면 다시 나와요 |
| tycoon-engine.mjs | 144 | 포근한 6석 기본 PC존 & 오픈키친 (시간당 ${R.starter}G · 임대료 ${BALANCE.rent.starter}G/일) |
| tycoon-engine.mjs | 159 | 다 같이 모여 게임하는 5인 팔각 테이블 (시간당 ${R.guild}G · 임대료 +${BALANCE.rent.guild}G/일) |
| tycoon-engine.mjs | 176 | 민트 파스텔 커플 트윈 부스 (4석 · 시간당 ${R.couple}G · 임대료 +${BALANCE.rent.couple}G/일) |
| tycoon-engine.mjs | 190 | 프라이빗 파스텔 핑크 1인실 (4석 · 시간당 ${R.solo}G · 임대료 +${BALANCE.rent.solo}G/일) |
| tycoon-engine.mjs | 203 | 북측 대형 6인 아일랜드석 & LAN 허브 (시간당 ${R.island}G · 임대료 +${BALANCE.rent.island}G/일) |
| tycoon-engine.mjs | 217 | 하트·별·곰돌이 러그와 최상급 6인 파티룸 (시간당 ${R.vip}G · 임대료 +${BALANCE.rent.vip}G/일) |
| tycoon-engine.mjs | 245 | 3타일 안 구역의 소음 방출 −1 · 유지비 10G/일 |
| tycoon-engine.mjs | 247 | 두 구역 사이에 두면 소음 45% 흡수 · 유지비 6G/일 · 놓인 구역 알바 이동 −8% |
| tycoon-engine.mjs | 248 | 소음 65% 흡수 · 유지비 6G/일 · 놓인 구역 알바 이동 −8% |
| tycoon-engine.mjs | 249 | 놓인 구역의 소음 허용치 +1 · 전기 +6G/일 |
| tycoon-engine.mjs | 254 | 주변 좌석 요금 +12%(최대 +24%) · 만족도 +4 |
| tycoon-engine.mjs | 257 | 주변 만족도 +3 · 팁 확률 +8% |
| tycoon-engine.mjs | 609 | 동시 손님 +1/Lv · 손님 유입 가속 · 팁 +20%/Lv |
| tycoon-engine.mjs | 674 | ${e.storyTitle} 완결 · 인기도 +${e.hearts} |
| tycoon-engine.mjs | 689 | 제야의 종 · 인기도 +${ev.hearts} |
| tycoon-engine.mjs | 700 | 부럼 깨기 · 인기도 +${BOREUM.crackHearts} |
| tycoon-engine.mjs | 701 | ${state.kdays.boreum.year}년 정월대보름 · 부럼을 깸 |
| tycoon-engine.mjs | 726 | ${state.kdays.seol.year}년 설 · 알바 ${keys.length}명에게 세뱃돈 |
| tycoon-engine.mjs | 1470 | ${def.name} 채용 · 인기도 +10 |
| tycoon-engine.mjs | 1523 | ${def?.name \|\| "직원"} 퇴직 · ${severance}G |
| tycoon-engine.mjs | 1614 | · 조리 실패 60% |
| tycoon-engine.mjs | 1729 | 주간 미션 달성 · ${r.title} +${r.gold}G |
| tycoon-engine.mjs | 2471 | 양의 해 손님 ${town.name} 방문 · 인기도 +${NEWYEAR.sheepHearts} |
| tycoon-engine.mjs | 2477 | ${state.newYear.year}년 첫 손님 ${town.name} · 인기도 +${NEWYEAR.firstGuestHearts} |
| tycoon-engine.mjs | 2478 | ${state.newYear.year}년 첫 손님 · ${town.name} |
| tycoon-engine.mjs | 2484 | ${town.name}의 덕담 · 인기도 +${SEOL.deokdamHearts} |
| tycoon-engine.mjs | 2485 | 설 덕담 · ${town.name} |
| tycoon-engine.mjs | 2636 | 원격 강제종료 · 전원 퇴장! |
| tycoon-engine.mjs | 3102 | 밤 10시 · 청소년 손님 귀가 시간 |
| tycoon-engine.mjs | 3527 | 세금 자동 신고 완료 · −${f.paid + f.fee + f.penalty}G${f.penalty ? " (가산세 포함)" : ""} |
| tycoon-engine.mjs | 3527 | 세금 자동 신고 완료 · 낼 세금 없음 |
| tycoon-engine.mjs | 3533 | 내일 마감 때 세금 정산서가 와요 · 예상 약 ${taxNext.estimate}G |
| tycoon-engine.mjs | 3537 | 크리스마스 선물 · ${xmas.name}${xmas.kind === "part" ? " (옷장)" : " (배치 탭)"}${xmas.left ? |
| tycoon-engine.mjs | 3537 | : " · 선물을 모두 받았어요"} |
| tycoon-engine.mjs | 3542 | 지난주 미션 보상 · ${p.title} +${p.gold}G |
| tycoon-esports.mjs | 494 | ${p.name} 선수 영입! (실력 ${Math.round(p.skill)} · 잠재력 ${Math.round(p.potential)}) |
| tycoon-esports.mjs | 675 | · 프로 리그 우승! 우승 배너를 받았어요 |
| tycoon-esports.mjs | 676 | · ${ESPORTS.tiers[e.tier].name}로 올라가요 |
| tycoon-esports.mjs | 677 | · ${ESPORTS.tiers[e.tier].name}로 내려가요 |
| tycoon-esports.mjs | 954 | FA ${p.name} 선수 영입! (실력 ${Math.round(p.skill)} · 연봉 ${p.salary}G/일) |
| tycoon-esports.mjs | 1014 | ${p.name} 선수를 ${oppLabel(state, o)}에 보냈어요 · 이적료 +${o.fee}G |
| tycoon-events.mjs | 253 | 전기가 다시 들어왔어요 · 인기도 +${bonusHearts} |
| tycoon-floors.mjs | 14 | 가챠샵 · 인형뽑기 · 오락실 · 코인노래방 |
| tycoon-interior.mjs | 15 | 무늬 없이 매끈한 연회색 바닥 · 모던 |
| tycoon-interior.mjs | 17 | 결이 차분한 밝은 오크 와이드 마루 · 모던 |
| tycoon-interior.mjs | 18 | 발소리를 먹는 카펫 · 그 구역 소음 −15% |
| tycoon-interior.mjs | 19 | 따뜻한 회베이지 대형 타일 · 모던 |
| tycoon-interior.mjs | 24 | 라벤더 슬레이트 타일 · 네온 줄이 밤에 빛나요 |
| tycoon-interior.mjs | 32 | 차분한 회베이지 단색 벽 · 모던 |
| tycoon-interior.mjs | 34 | 무늬 없는 흰 벽 + 원목 걸레받이 · 모던 |
| tycoon-interior.mjs | 36 | 은은한 회색 미장 벽 · 모던 |
| tycoon-interior.mjs | 40 | 라벤더 흡음 패널 + LED 띠 · 밤에 빛나요 |
| tycoon-interior.mjs | 48 | 노란 전구색 펜던트 · 밤에 포근해짐 |
| tycoon-interior.mjs | 49 | 넓은 철갓 펜던트 · 밤에 아래만 환하게 |
| tycoon-interior.mjs | 50 | 나무 틀 한지 등 · 밤에 은은하게 |
| tycoon-interior.mjs | 51 | 색이 바뀌는 링 조명 · 밤에 화려하게 |
| tycoon-kdays.mjs | 392 | 팥죽 · PC 고장 -${pct}% |
| tycoon-kdays.mjs | 395 | 오곡밥 · PC 고장 -${Math.round(BOREUM.crackWard * 100)}% |
| tycoon-kdays.mjs | 395 | 부럼 깨기 · 오곡밥 판매 |
| tycoon-kdays.mjs | 397 | 가족 손님이 와요 · 떡국 판매 |
| tycoon-kdays.mjs | 397 | 손님이 조금 더 와요 · 떡국 판매 |
| tycoon-market.mjs | 120 | 하교 시간에 붐비고 밤 10시 이후 손님이 줄어요 · 임대료 −15% |
| tycoon-market.mjs | 122 | 오전·심야에도 손님이 오고 공부하러 오는 손님이 많아요 · 점심·하교는 약해요 |
| tycoon-market.mjs | 126 | 점심·퇴근 때 몰리고 팁이 후해요 · 오후는 한산 · 임대료 +10% |
| tycoon-market.mjs | 454 | 먹고 싶은 메뉴 · ${recipe.name} |
| tycoon-newyear.mjs | 201 | ${zodiacOf(n.year)}의 해 · 새해 복 많이 받으세요 |
| tycoon-noise.mjs | 108 | ${ZONE_SHORT[quiet.id] \|\| quiet.id}·${ZONE_SHORT[loud.id] \|\| loud.id} 사이 |
| tycoon-occasions.mjs | 77 | 기념 액자 · ${a.engrave} |
| tycoon-occasions.mjs | 174 | 자동 발주 · 품절 없음 |
| tycoon-occasions.mjs | 264 | ${def.name} 방송 반응 · 인기도 +${hearts} |
| tycoon-occasions.mjs | 293 | ${def.title} · 인기도 +${def.hearts} |
| tycoon-occasions.mjs | 338 | 방송 효과 · 손님 +${Math.round(o.buff.mult * 100)}% |
| tycoon-renderer.js | 8424 | ${ico("star")}<span>${esc(c.role)} ${esc(c.name)} · 방송 중</span> |
| tycoon-renderer.js | 8609 | <span>길 건너 · ${esc(ri.name)}</span><em>공사 중 D-${ri.daysToOpen}</em> |
| tycoon-renderer.js | 8610 | <span>길 건너 · ${esc(ri.name)}</span><em>내 점유율 ${Math.round(ri.share * 100)}%</em> |
| tycoon-renderer.js | 8659 | ${ico("lock")}<span>${esc(z.name)} · ${esc(z.rankName)} 등급에 열려요</span> |
| tycoon-renderer.js | 8661 | ${ico("hammer")}<b>${esc(z.name)}</b><em>${z.cost.toLocaleString("ko-KR")} G · ${z.seats.length}석</em> |
| tycoon-renderer.js | 8670 | 결승 단체 관람 중 · 관중 ${standCrowd(state)}/${standSeatCount(state)} |
| tycoon-renderer.js | 8671 | ${matchCaption(state) \|\| (tourney ? "대회 날" : "팀 연습")} ${n}/${z.seats.length} · 관중 ${standCrowd(state)}/${standSeatCount(state)} |
| tycoon-renderer.js | 8673 | <span>${esc(z.name)} · ${paused ? "등급이 내려가 쉬는 중" : live}</span> |
| tycoon-renderer.js | 8701 | ${ico("hammer")}<b>${esc(def.name)} 설치</b><em>${cost.toLocaleString("ko-KR")} G · ${esc(def.subtitle)}</em> |
| tycoon-rival.mjs | 230 | 유행 게임 대회 중 (${left}일 남음) · 같은 날 우리도 대회 이벤트를 열면 맞불 |
| tycoon-rival.mjs | 231 | ${r.promo.note \|\| "사고"} (${left}일 남음) · 지금이 치고 나갈 기회 |
| tycoon-rival.mjs | 384 | '${n}'이(가) 결국 문을 닫았어요! 이제 골목 손님은 우리 차지예요. 인기도 +${RIVAL.reward.hearts} · +${RIVAL.reward.gold}G${ev.firstWin ? " · 특성 포인트 +1" : ""}. 근데 ${RIV… |
| tycoon-scenarios.mjs | 49 | 빌리는 돈 ${SHARK.amount} G · 내일부터 ${SHARK.days}일 동안 매일 ${SHARK.perDay} G (영업 시작 때 빠져나감) · 총 ${SHARK.perDay * SHARK.days} G 상환 = 이자 ${SHARK.perD… |
| tycoon-scenarios.mjs | 177 | ${dayNo}/${def.days}일 · 순이익 ${g(sc.progress.net)} / ${g(def.goal)} |
| tycoon-scenarios.mjs | 178 | ${dayNo}/${def.days}일 · 매점 ≥ 임대료 ${sc.progress.snackDays}/${def.goal}일 |
| tycoon-scenarios.mjs | 181 | ${dayNo}/${def.days}일 · 남은 빚 ${g(old + shark)} · 목표 보유 ${g(def.goal)} |
| tycoon-stories.mjs | 229 | 단골 이야기 · ${def.title} |
| tycoon-v2.js | 585 | 사람 · 내추럴 숏컷 |
| tycoon-v2.js | 586 | 사람 · 포근 단발뱅 |
| tycoon-v2.js | 587 | 사람 · 롱 웨이브 |
| tycoon-v2.js | 588 | 사람 · 트윈 만두머리 |
| tycoon-v2.js | 589 | 사람 · 삐죽 숏컷 |
| tycoon-v2.js | 590 | 사람 · 코지 비니 |
| tycoon-v2.js | 591 | 사람 · 리본 반묶음 |
| tycoon-v2.js | 592 | 사람 · 하이 포니테일 |
| tycoon-v2.js | 593 | 사람 · 히메 롱 스트레이트 |
| tycoon-v2.js | 594 | 사람 · 똥머리 |
| tycoon-v2.js | 595 | 사람 · 양갈래 땋기 |
| tycoon-v2.js | 596 | 사람 · 뽀글 아프로 |
| tycoon-v2.js | 597 | 사람 · 트윈테일 |
| tycoon-v2.js | 598 | 사람 · 울프 레이어드 |
| tycoon-v2.js | 966 | 공동 목표 100% 달성! 인기도 +${hearts} · 「${top.title}」 칭호는 옷장에서 달 수 있어요 |
| tycoon-v2.js | 1215 | 새로 열림 · ${u} |
| tycoon-v2.js | 1498 | 이번 주 유행: ${gameDef(t.hot)?.name \|\| "-"} · 다음 주 유력: ${gameDef(t.rising)?.name \|\| "-"}. 상승세인 게임이 다음 주 유행이 되니까 PC 사양을 미리 맞춰 두세요. |
| tycoon-v2.js | 1597 | 새로 열림 · ${unlockShown + 1}/${unlockShown + list.length} |
| tycoon-v2.js | 2341 | ${h.d}일차 · ${prev ? |
| tycoon-v2.js | 2393 | 적자 상태 · 느긋 모드라 폐업은 없어요 |
| tycoon-v2.js | 2393 | 적자 상태 · ${fmtG(debtLimitFor(state))} 이하로 하루를 마치면 폐업 |
| tycoon-v2.js | 2405 | 매장 평점 ${rating.toFixed(1)} · ${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(1)}${reason} |
| tycoon-v2.js | 2411 | ${season.name} ${state.day}일 · 정산 대기 |
| tycoon-v2.js | 2412 | ${season.name} ${state.day}일 · ${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}${paused ? " (일시정지)" : ""} |
| tycoon-v2.js | 2607 | ${dist.name} · 오픈 준비 |
| tycoon-v2.js | 2629 | 계절 시즌 · ${ev.name} |
| tycoon-v2.js | 2630 | 계절 시즌 · ${ev.name} |
| tycoon-v2.js | 2635 | ${FINALS.title} · 단체 관람 (11월 ${fn.day}일) |
| tycoon-v2.js | 2637 | 신작 출시 · ${g.name} (PC Lv.${g.minTier}) |
| tycoon-v2.js | 2640 | 공동 목표 · ${cloudCoop.goal.short} ${cloudCoop.pct}%${cloudCoop.phase === "claim" ? " (끝)" : ""} |
| tycoon-v2.js | 2643 | 세금 신고 · ${tx.daysLeft}일 안에 |
| tycoon-v2.js | 2656 | 시나리오 · ${def.name} |
| tycoon-v2.js | 2687 | 눌러서 기념일 · 방문 예고 보기 |
| tycoon-v2.js | 2692 | 기념일 · 방문 예고 |
| tycoon-v2.js | 2713 | 기념 세일을 열었어요. 오늘 하루 요금 −20% · 손님 +25% |
| tycoon-v2.js | 2717 | 기념 세일 열기 (요금 −${Math.round((1 - OCCASIONS.sale.feeMult) * 100)}% · 손님 +${Math.round((OCCASIONS.sale.spawnMult - 1) * 100)}%) |
| tycoon-v2.js | 2722 | 기념 세일 진행 중 · 오늘 하루 요금 −20% · 손님 +25% |
| tycoon-v2.js | 2754 | ${s.pct}% · 인기도 +${s.hearts}${s.title ? |
| tycoon-v2.js | 2805 | 특별 단골 · ${it.endTitle} |
| tycoon-v2.js | 2805 | ${who?.name \|\| ""} · ${it.day}일차 완결 |
| tycoon-v2.js | 2876 | 동지 · 팥죽 |
| tycoon-v2.js | 2922 | 딱! 올 한 해 무탈하게 · PC 고장 -${pct}% |
| tycoon-v2.js | 2952 | 세뱃돈 -${r.cost}G · 알바 ${r.count}명 피로 0 |
| tycoon-v2.js | 2977 | ${n.year} ${zodiacOf(n.year)}의 해 · 새해 첫 주 |
| tycoon-v2.js | 2978 | 복주머니 · 양털 모자 선물 |
| tycoon-v2.js | 2979 | 양 손님 하루 1번 · 인기도 +${NEWYEAR.sheepHearts} |
| tycoon-v2.js | 3042 | 제야의 종 · |
| tycoon-v2.js | 3062 | 새해 인사 · ${NEWYEAR_GREETINGS[(start + i) % NEWYEAR_GREETINGS.length]} |
| tycoon-v2.js | 3091 | 복주머니 · 양털 모자를 받았어요 |
| tycoon-v2.js | 3113 | 방명록 · ${en.notes[0]} |
| tycoon-v2.js | 3118 | 내일부터 단골 이야기 「${st.title}」 · ${who?.name \|\| "단골"}님이 찾아와요 |
| tycoon-v2.js | 3158 | 마감 때 판정 · +${q.gold}G |
| tycoon-v2.js | 3187 | 이번 주 미션 · ${weekly.daysLeft}일 남음 |
| tycoon-v2.js | 3219 | 준비 완료 · 눌러서 진행 |
| tycoon-v2.js | 3367 | 유지되는 것: 업적 ${achievementSummary(state).done}개 · 해금한 특성 ${kept.perks.unlocked.length}개 · 보상 가구 ${kept.unlocks.furniture.length}종 · 단골 ${kept.… |
| tycoon-v2.js | 3368 | 초기화되는 것: 골드(${fmtG(BALANCE.startGold)}로 시작) · 구역 · 직원 · 가구 · 레시피. 개업 1–3일차는 임대료 면제예요. |
| tycoon-v2.js | 3414 | 장비 일괄 정비 · 지금은 정비할 구역이 없어요 |
| tycoon-v2.js | 3417 | 장비 일괄 정비 · ${plan.zones.length}개 구역 (${fmtG(plan.total)}) |
| tycoon-v2.js | 3432 | PC 일괄 업그레이드 · ${plan.zones.length}개 구역 (${fmtG(plan.total)}) |
| tycoon-v2.js | 3448 | 합계 ${fmtG(plan.total)} · 산 뒤 잔고 ${fmtG(plan.left)} |
| tycoon-v2.js | 3463 | 합계 ${fmtG(plan.total)} · 정비 후 잔고 ${fmtG(state.gold - plan.total)} |
| tycoon-v2.js | 3490 | 지금까지의 기록(누적 매출 ${fmtG(legacy?.totalEarned \|\| 0)} · ${legacy?.day \|\| 1}일차)은 '레거시 기록'으로 남겨 두고, 랭킹은 개편 뒤 매출로 새로 세요. |
| tycoon-v2.js | 3703 | 건의함 · 버그·건의 보내기 |
| tycoon-v2.js | 3738 | ${def.name} · 옮기기·회전·팔기 |
| tycoon-v2.js | 3909 | 업적 보상 · ${src.cat === "hidden" ? "???" : src.title} |
| tycoon-v2.js | 4037 | 벽지 미리보기 · 매장 전체 |
| tycoon-v2.js | 4039 | · 골드 부족 |
| tycoon-v2.js | 4083 | 바닥 · ${st.name} |
| tycoon-v2.js | 4089 | 벽지 · ${st.name} |
| tycoon-v2.js | 4096 | 조명 · ${st.name} |
| tycoon-v2.js | 4108 | ${def.name} · ${ownedN}개 |
| tycoon-v2.js | 4125 | · 지금 열린 구역 사이엔 소음 길목이 없어요 |
| tycoon-v2.js | 4129 | · 소리가 지나는 길이 아니에요. 노란 점선 위에 놓아 주세요. 가장 가까운 곳은 ${near.dist}칸 옆 ${near.label} |
| tycoon-v2.js | 4129 | · 소리가 지나는 길이 아니에요. 노란 점선 위에 놓아 주세요 |
| tycoon-v2.js | 4132 | · ${names} 소음 ${Math.round(d.absorb * 100)}% 차단 |
| tycoon-v2.js | 4139 | ${def.name} · ${rot * 90}° · ${!affordable ? "골드 부족" : !draft ? "놓을 칸 선택" : draft.issue ? FURNITURE_ISSUES[draft.issue] \|\| "놓을 수 없는 자리" : … |
| tycoon-v2.js | 4142 | 놓기 · 쿠폰 1장 |
| tycoon-v2.js | 4142 | 놓기 · ${fmtG(def.cost)} |
| tycoon-v2.js | 4142 | 놓기 · 무료 |
| tycoon-v2.js | 4152 | ${def.name} · 환불 ${refund} |
| tycoon-v2.js | 4155 | 판매 확정 · ${refund} |
| tycoon-v2.js | 4161 | 팔기 · ${refund} |
| tycoon-v2.js | 4383 | 바닥·벽지·조명 시공 · 인테리어 +${interiorDecor(state)}점 |
| tycoon-v2.js | 4405 | ${a.name} · 지금 ${cur?.name \|\| ""} |
| tycoon-v2.js | 4434 | ${area.name} 바닥 ${area.tiles}칸 · 넓을수록 시공비가 비싸요 |
| tycoon-v2.js | 4442 | ${area.name} 조명 · 밤이 되면 분위기가 달라져요 |
| tycoon-v2.js | 4448 | 세트 완성 · ${done.name} (인테리어 +${SET_BONUS}) |
| tycoon-v2.js | 4490 | 매장 구역 확장 · 좌석 증설 (최대 ${TOTAL_SEAT_SLOTS}석) |
| tycoon-v2.js | 4545 | 장비 상태: ${wearLabel(wr)} (${Math.round(wr * 100)}%) · 새 장비 손님 만족 +2 |
| tycoon-v2.js | 4548 | 장비 정비 (${fmtG(cost)}) · 지금 ${wearLabel(wr)} ${Math.round(wr * 100)}% · 고장 ×${wearBluescreenMult(state, z.id).toFixed(1)} |
| tycoon-v2.js | 4567 | 좌석 +${info.seats.length}석 증설 (${info.cost.toLocaleString("ko-KR")} G · 손님 유입 +${Math.round(BALANCE.seatExpansion.spawnPerStep * 100)}% · 좌석당… |
| tycoon-v2.js | 4692 | 「${q}」에 맞는 가구가 없어요 · 이름 일부, 초성(ㅅㅍ), 용도(조명·러그)로 찾아보세요 |
| tycoon-v2.js | 4697 | 자동화 설비 · 위층 확장 |
| tycoon-v2.js | 4765 | · 오늘 ${gameDef(LEAGUE_GAME).name} 대회 날 |
| tycoon-v2.js | 4765 | · ${gameDef(LEAGUE_GAME).name} 대회까지 ${TOURNAMENT_EVERY - ((state.day \|\| 1) % TOURNAMENT_EVERY)}일 |
| tycoon-v2.js | 4769 | ${z.seats.length}석 · 관람석 ${built ? standSeatCount(state) : STAND_ROW_SEATS_UI}석 |
| tycoon-v2.js | 4800 | ${what} 증설 (${xinfo.cost.toLocaleString("ko-KR")}G · 유지 +${z.expand.upkeep}G) |
| tycoon-v2.js | 4871 | 조리 PERFECT 140% · 실패 60%에 VIP·단골·세트 배율, 알바 자동 서빙 75%까지 곱해져요. 한 건씩 얼마 벌었는지는 서빙할 때 뜨는 「판매 +nG」로 보면 돼요. |
| tycoon-v2.js | 4934 | 해금 · ${cost}G |
| tycoon-v2.js | 4934 | 강화 · ${cost}G |
| tycoon-v2.js | 4957 | 메뉴 숙련도 ★${ms.lv} ${ms.label} · 누적 ${ms.qty}개 |
| tycoon-v2.js | 4958 | 메뉴 숙련도 ★${ms.lv} ${ms.label} · 누적 ${ms.qty}/${ms.nextQty}개 |
| tycoon-v2.js | 4959 | · 주문 +${Math.round(MASTERY_ORDER_PER_LV * ms.lv * 100)}%${ms.lv >= MASTERY_REGULAR_LV ? " · 단골 만족 +" + MASTERY_REGULAR_SAT : ""} |
| tycoon-v2.js | 4978 | ${rec.name.replace(/ \(.*\)$/, "")} · ${limitedLabel(rec).replace(/ 한정$/, "")}${lv ? |
| tycoon-v2.js | 4997 | 정원 ${roster.length}/${cap}명 · 구역 확장 시↑ |
| tycoon-v2.js | 5062 | + 추가 고용 #${roster.length + 1} (${hireCost} G · 일급 ${Math.round(mult * 100)}%) |
| tycoon-v2.js | 5102 | 게시판 · 명예의 전당 |
| tycoon-v2.js | 5112 | 매장 평점 · 데코 |
| tycoon-v2.js | 5112 | ${computeReputation(state).toFixed(1)} · ${computeDecorScore(state)}점 |
| tycoon-v2.js | 5113 | 보유 좌석 · 전체 최대 |
| tycoon-v2.js | 5116 | 오늘 입장 · 돌아감 |
| tycoon-v2.js | 5116 | ${live.guests}명 · ${live.lost}명 |
| tycoon-v2.js | 5145 | 오늘의 출석 (+${BALANCE.attendance.gold}G · 7일마다 가구 쿠폰) |
| tycoon-v2.js | 5181 | 적자 ${fmtG(state.gold)} · ${fmtG(debtLimitFor(state))}에 닿으면 폐업 |
| tycoon-v2.js | 5243 | ${Number(m)}월 시즌 · D-${left} · TOP10 칭호 |
| tycoon-v2.js | 5249 | ${rk.shop_name} · ${ownerNameBesideTitle(rk.owner_name, "") \|\| "사장님"} |
| tycoon-v2.js | 5287 | 내 가게: 10위 밖 · 정산 때 갱신 |
| tycoon-v2.js | 5413 | 같이 보내는 정보: ${state.shopName \|\| "내 PC방"} · Lv.${state.level \|\| 1} (${rankName}) · 기기/빌드 |
| tycoon-v2.js | 5536 | WASD/방향키·클릭 이동 · E/Space 상호작용 · B 배치 · 1~6 메뉴 · ESC 닫기/설정 · 왼쪽 드래그 화면 이동 · 오른쪽 드래그 회전 · 휠 확대/축소 |
| tycoon-v2.js | 5760 | 다른 기기에 입력 · 10분 · 1회용 |
| tycoon-v2.js | 5824 | 두 기기가 같은 가게 · 나중에 저장한 쪽이 남아요 |
| tycoon-v2.js | 5955 | 3일째 적자 · PC가 낡았어요 |
| tycoon-v2.js | 5973 | 오늘의 브리핑 · ${dist.name} |
| tycoon-v2.js | 6009 | 오늘의 달력 · 날씨 ${weather} |
| tycoon-v2.js | 6031 | 기념일 · 가게 연표 |
| tycoon-v2.js | 6046 | 신작 ${relG.name} · PC Lv.${relG.minTier} · ${rel.until - state.day + 1}일 남음 |
| tycoon-v2.js | 6047 | 유행 ${hot.name} · PC Lv.${hot.minTier} |
| tycoon-v2.js | 6048 | 뜨는 중 ${rising.name} · PC Lv.${rising.minTier} · 다음 주 유행 |
| tycoon-v2.js | 6062 | 이번 주 게임 차트 · ${weekLeft}일 뒤 교체 |
| tycoon-v2.js | 6077 | ${p.from}–${p.to}시 ${p.name} · 손님 ×${rates[i].toFixed(2)} |
| tycoon-v2.js | 6091 | ${g.name} ${n}명 · PC Lv.${g.minTier} 필요 |
| tycoon-v2.js | 6187 | 진행 중 · ${active.untilDay - state.day}일 남음 |
| tycoon-v2.js | 6223 | ${r.day}일차 · 매출 ${fmtG(r.rev)} · 순이익 ${signedG(r.net)} · 손님 ${(r.guests ?? 0).toLocaleString("ko-KR")}명${r.sat === null ? "" : |
| tycoon-v2.js | 6267 | · 신작 |
| tycoon-v2.js | 6267 | · 유행 |
| tycoon-v2.js | 6267 | · 뜨는 중 |
| tycoon-v2.js | 6267 | · 한물감 |
| tycoon-v2.js | 6267 | · D-${rn.dday} 출시 |
| tycoon-v2.js | 6304 | ${d.next.need}${d.unit} 더 모으면 ${d.next.pct}% · 칭호 '${d.next.title}'${d.next.pct === 100 ? " + 완성 기념 액자" : ""} |
| tycoon-v2.js | 6365 | 시나리오 · ${def.name} (${def.levelLabel}) |
| tycoon-v2.js | 6401 | 시나리오 성공 · ${def.name} |
| tycoon-v2.js | 6410 | 시나리오 실패 · ${def.name} |
| tycoon-v2.js | 6431 | ${def.levelLabel} · 목표: ${def.goalText} |
| tycoon-v2.js | 6484 | ${taxSeasonName(sum.bill)} 정산서 · 낼 세금 ${fmtG(sum.due)} · ${sum.daysLeft}일 안에 |
| tycoon-v2.js | 6485 | 다음 정산서 D-${sum.daysToBill} · 지금까지 예상 ${fmtG(sum.estimate)} |
| tycoon-v2.js | 6535 | 줄여 적었어요 · 적발 위험 ${pct(Math.min(1, t.risk + TAX.evade.risk))}로 올라가요 |
| tycoon-v2.js | 6543 | 4시즌 연속 성실 납세 · 환급 +${fmtG(r.loyal)} |
| tycoon-v2.js | 6556 | 세율: 시즌 매출 1만G 미만 0% · 2만G 미만 6% · 3만G 미만 10% · 그 이상 15%. 적자 시즌은 0원. 한 번에 잔고의 ${pct(TAX.cap)}까지만 내요 |
| tycoon-v2.js | 6562 | 문어 세무사 고용 (−${fmtG(TAX.octopus.hire)} · 신고마다 ${TAX.octopus.fee}G) |
| tycoon-v2.js | 6569 | 문어 세무사 상주 중 · 공제 자동 · 신고마다 ${TAX.octopus.fee}G |
| tycoon-v2.js | 6611 | 안 뺏김 · 우위 +1 |
| tycoon-v2.js | 6644 | 홍보 캠페인 진행 중 · ${ri.campaign.until - state.day + 1}일 남음 |
| tycoon-v2.js | 6645 | 홍보 캠페인 재정비 중 · ${can.readyDay - state.day}일 뒤 가능 |
| tycoon-v2.js | 6646 | 홍보 캠페인 (−${fmtG(ri.campaignCost)} · ${C.days}일간 매력 +${Math.round((C.boost - 1) * 100)}%) |
| tycoon-v2.js | 6697 | 아레나 매대 · 경기 중에만 자동 판매 · 재료비 70% · 경기 중 매대 알바비 |
| tycoon-v2.js | 6715 | 지난 경기 매대 매출 ${fmtG(lastStall)} · 재료비·알바비 빼면 ${fmtG(Math.round(lastStall * 0.3 - lastWage))} |
| tycoon-v2.js | 6745 | 코치 · 훈련 +${coachB(r.peak)}% |
| tycoon-v2.js | 6745 | 해설 · 경기마다 +${castG(r.peak)}G |
| tycoon-v2.js | 6752 | ${r.age}세 은퇴 · 최고 실력 ${Math.round(r.peak)} |
| tycoon-v2.js | 6773 | ${oppLabel(state, o)}의 제안 · ${p.age}세 · 실력 ${Math.round(p.skill)} |
| tycoon-v2.js | 6806 | : ""} · ${f.age}세 · 실력 ${Math.round(f.skill)} → ${Math.round(f.potential)} · ${f.salary}G/일 |
| tycoon-v2.js | 6836 | 발견 ${found}/${HIDDEN_RECIPES.length} · 오늘 ${left}/${LAB.perDay}번 |
| tycoon-v2.js | 6866 | 오늘 실험은 끝 · 내일 또 |
| tycoon-v2.js | 6986 | : ""} · 전력 ${Math.round(o.power)} |
| tycoon-v2.js | 6992 | 도전 · ${o.chance}% |
| tycoon-v2.js | 7000 | 우리 전력 ${Math.round(L.me.power)} · 선수 평균에 장비를 더한 값이고, 홈 이점은 없어요 |
| tycoon-v2.js | 7097 | ${NAME_MAX}글자까지 · 경기 결과·중계·유저 배틀에 그대로 나와요 |
| tycoon-v2.js | 7575 | 코치 ${e.coach.name} · 훈련 +${Math.round(coachTrainBonus(state) * 100)}% |
| tycoon-v2.js | 7576 | 해설 ${e.caster.name} · 경기마다 +${fmtG(casterIncome(state))} |
| tycoon-v2.js | 7610 | · 은퇴 임박 |
| tycoon-v2.js | 7610 | · 하락기 |
| tycoon-v2.js | 7611 | ${ESPORTS.origin[p.origin].label} · ${p.age}세${ageTag} · 실력 ${Math.round(p.skill)} → ${Math.round(p.potential)} · ${playerSalary(p)}G/일 |
| tycoon-v2.js | 7637 | 단골 숨은 재능 · 실력 ${Math.round(t.skill)}/${Math.round(t.potential)} · ${Math.max(0, t.until - state.day) + 1}일 남음 |
| tycoon-v2.js | 7675 | 이 구역을 좋아하는 게임: ${liked.map((g) => g.name).join(" · ")} · 전용석 지정은 Lv.${FIT.themeUnlockLevel}부터 |
| tycoon-v2.js | 7698 | ${g.genre} · 권장 PC Lv.${g.minTier}${g.minTier > tier ? " · 이 구역 PC로는 렉" : ""} |
| tycoon-v2.js | 7722 | : ""}${g.name} 하러 옴 · 권장 PC Lv.${g.minTier}${lag ? |
| tycoon-v2.js | 7746 | · 주 소음원 ${ZONES.find((x) => x.id === top.from)?.name} (${top.amount.toFixed(1)}) |
| tycoon-v2.js | 7749 | · 민원 확산 |
| tycoon-v2.js | 7749 | · 소음 경고 |
| tycoon-v2.js | 7801 | ${CATEGORY_LABELS[cat]} · 재고 약 ${stockServings(state, cat)}인분 |
| tycoon-v2.js | 7813 | 오늘 인기 · 주문 ×${BALANCE.snack.trendUp} |
| tycoon-v2.js | 7814 | 오늘 시들 · 주문 ×${BALANCE.snack.trendDown} |
| tycoon-v2.js | 7823 | 세트 최대 ${BALANCE.snack.maxSets}개 · 짝 메뉴 ${Math.round((1 - BALANCE.snack.setDiscount) * 100)}% 할인 |
| tycoon-v2.js | 7852 | 숙련도 Lv.${prof.lv} ${prof.label} · 최고 단계 |
| tycoon-v2.js | 7853 | 숙련도 Lv.${prof.lv} ${prof.label} · XP ${prof.xp}/${prof.nextXp} |
| tycoon-v2.js | 7854 | · 속도 +${Math.round((prof.speedMult - 1) * 100)}% · 피로 −${Math.round((1 - prof.fatigueMult) * 100)}% |
| tycoon-v2.js | 7883 | : ""} · 눌러서 ${on ? "빼기" : "넣기"} |
| tycoon-v2.js | 7891 | ${shiftLabel} · 일급 ×${wf}${hasNightBlock && !["full", "pm"].includes(rec.shift) ? " (심야 수당 포함)" : ""}${absent ? " · 오늘 결근" : ""} |
| tycoon-v2.js | 7907 | ${def.desc} · ${cost}G · 내일 하루 결근 |
| tycoon-v2.js | 7914 | 근무 시간표 · 8시간 넘게 이어서 일하면 피로가 빨리 쌓여요 |
| tycoon-v2.js | 7916 | 교육 ${cost}G · 내일 결근 |
| tycoon-v2.js | 7921 | 요금제 · 프로모션 · 심야 영업 |
| tycoon-v2.js | 7970 | 오늘 심야 영업 · 02시까지 |
| tycoon-v2.js | 7976 | 백업 회선 설치 (${c}G · 장애 10분으로) |
| tycoon-v2.js | 8071 | 이번 변경은 무료예요. 그다음부터는 ${SHOP_RENAME.steps.slice(1).map((g) => fmtG(g)).join(" → ")}로 올라요 · ${SHOP_RENAME.maxLen}자까지 |
| tycoon-v2.js | 8072 | 변경 비용 ${fmtG(cost)} · 보유 ${fmtG(state.gold)} · 다음 변경은 ${fmtG(shopRenameCostAt(shopRenameCount(state) + 1))} · ${SHOP_RENAME.maxLen}자까지 |
| tycoon-v2.js | 8094 | 사장님 정보 · 영구 특성 |
| tycoon-v2.js | 8170 | 영구 특성 · 포인트 ${m.perks.points} · 슬롯 ${state.perksEquipped.length}/${perkSlots(state)} |
| tycoon-v2.js | 8171 | 지금 교체 가능 · 장착한 것만 효과 |
| tycoon-v2.js | 8171 | 교체: 오픈 준비 · 09–10시 |
| tycoon-v2.js | 8194 | ${p.name} · 운영 방식 |
| tycoon-v2.js | 8225 | 꾸미기 · 드레스룸 |
| tycoon-v2.js | 8357 | 업적 '${achvDef.title}'을 달성하면 열려요 · 지금은 미리보기만 |
| tycoon-v2.js | 8357 | 아직 잠긴 꾸미기예요 · 지금은 미리보기만 |
| tycoon-v2.js | 8452 | ${PART_SLOT_LABEL[sel.slot] \|\| ""} · ${sel.speciesLabel \|\| "공용"} · ${sel.desc} |
| tycoon-v2.js | 8655 | ${p.name} 미리보기 중 · ${ownsPart(state, p.id) ? "장착은" : "구매는"} ${where} 탭에서 |
| tycoon-v2.js | 8710 | ${c.label}에서 ${n}개 찾음 · 그 칸으로 |
| tycoon-v2.js | 8717 | 이 칸엔 없어요 · 위 칸을 눌러 보세요 |
| tycoon-v2.js | 8764 | 가까운 목표부터 · 길게 누르면 조건과 보상 |
| tycoon-v2.js | 8856 | 특별 단골 · ${sp.title} |
| tycoon-v2.js | 8870 | 인기도 +${e.hearts} · ${c.name}님이 특별 단골이 됐어요.${e.kind === "stay" ? " 앞으로 더 자주 찾아와요." : |
| tycoon-v2.js | 8947 | 끝까지 보면 보상 · 골드는 안 줘요 |
| tycoon-v2.js | 9054 | 오늘 시청 ${todayUsed}/${AD_LIMITS.maxPerDay}회 · 다음 광고까지 ${Math.floor(cdSec / 60)}분 ${cdSec % 60}초 |
| tycoon-v2.js | 9055 | 오늘 시청 ${todayUsed}/${AD_LIMITS.maxPerDay}회 · 5분마다 선택 시청 가능 |
| tycoon-v2.js | 9056 | ${statusText} · 혜택은 정산서에서 |
| tycoon-v2.js | 9094 | ${sum.season.name} ${sum.day}일차 ${early ? "조기 마감" : "영업 마감"} · 손님 ${sum.guests}명 · 평점 ${sum.reputation} |
| tycoon-v2.js | 9251 | 목표 ${fmt(m.goal)} · ${pct} |
| tycoon-v2.js | 9276 | 메뉴별 판매 ${ms.items.length}종 · 1위 ${name(top.recipeId)} ${top.qty}개${ms.totals.bySet ? |
| tycoon-v2.js | 9533 | 전기가 다시 들어왔어요 · 인기도 +${res.hearts} |
| tycoon-v2.js | 9579 | 대성공! ${qDef.label} (+40% · 하트 +3) |
| tycoon-v2.js | 9580 | 실패 · ${customNote \|\| qDef.label} (60%) |
| tycoon-v2.js | 9583 | ${customNote \|\| detail} · 서빙하러 가요 |
| tycoon-v2.js | 9587 | ${sess.spec.name} ${qDef.label} · 손님 자리로 가져가는 중 |
| tycoon-v2.js | 9618 | ${spec.cookHint} · 제한 ${Math.ceil(timeLimit)}초 |
| tycoon-v2.js | 9987 | ${text} · 사장님은 다른 일 하셔도 돼요 |
| tycoon-v2.js | 10672 | ${season.name} ${state.day}일 · 오늘 운영비 |
| tycoon-v2.js | 10683 | 어제보다 ${sg(change.total)} · ${change.parts.map((x) => |
| tycoon-v2.js | 10816 | "${chatterLine(state, activeNpc, { salt: 1 }).text}" · 친밀도 ${res.hearts}/5 |
| tycoon-v2.js | 10824 | "헐 이거 저 주시는 거예요? 감동…" · 친밀도 ${res.hearts}/5 |
| tycoon-v2.js | 10877 | 깜짝 유행 · 오늘은 ${shiftGame.name} 손님이 몰려요 |
| tycoon-v2.js | 10881 | 이번 주 유행: ${hot.name} (PC Lv.${hot.minTier}) · 상승세: ${rising?.name \|\| "-"} |
| tycoon-v2.js | 11262 | ${state.shopName} 오픈 준비 중 · 다 꾸몄으면 영업 시작을 눌러 주세요 |
| tycoon-v2.js | 11277 | 정식 오픈했어요 · 베타 기록을 비우고 새 매장을 준비했어요 |
| tycoon-v2.js | 11311 | 업데이트로 없어진 미션 ${state.meta.questSwapNotice}개만 새 미션으로 바꿨어요 · 나머지 진행은 그대로예요 |
| tycoon-v2.js | 11317 | 매장 배치가 새로 정리됐어요 · 가구 ${moved}개를 새 자리로 옮겼어요${refunded ? |
| tycoon-v2.js | 11384 | 크리스마스 · 공동 목표 · 세금 개선 |
| tycoon-v2.js | 11406 | 시나리오 · 도감 · 아이템 검색 |
| tycoon-v2.js | 11418 | 새로고침 수정 · 선물 상자 · 조명 |
| tycoon-v2.js | 11430 | 인기 게임 · 결승 관람 · 인테리어 |
| tycoon-v2.js | 11442 | 가게 기념일 · 세금 신고 |
| tycoon-v2.js | 11463 | 1인 부스 소음 · 경쟁점 성격 |
| tycoon-v2.js | 11475 | 얼리 테스터 칭호 · 알바 표시 |
| tycoon-v2.js | 11486 | 베타 시작 · 알바 청소 정리 |
| tycoon-v2.js | 11497 | 탭 전환 · 매점 소품 |
| tycoon-v2.js | 11509 | 매장 배치 정리 · 매점 먹자리 |
| tycoon-v2.js | 11521 | 하단 5탭 · 방학·대회 달력 |
| tycoon-v2.js | 11533 | 주문 순서 · 알바 중복 · 실수 구매 방지 |
| tycoon-v2.js | 11545 | 영업 속도 · 레벨업 · 꾸미기 |
| tycoon-v2.js | 11557 | 드레스룸 · 3D 가구 미리보기 · 카드형 방명록 |
| tycoon-v2.js | 11568 | 저장 보호 · 꾸미기 · 장부 |
| tycoon-v2.js | 11654 | 확인 · 설정으로 |
| tycoon-v2.js | 11673 | 확인 · 설정으로 |
| tycoon-v2.js | 11757 | 점검 안내 · ${kstClock(st.startAt)}부터 서버 점검이에요 (약 ${mins}분 뒤${st.endAt ? |
| tycoon-v2.js | 11786 | 예상 종료 ${kstClock(st.endAt)} (한국 시간) · 저장된 가게는 그대로 있어요 |
| tycoons.js | 232 | "${customer.who}님 감사합니다!" +${pts}점 · ${combo}콤보 |
| tycoons.js | 261 | ${score.toLocaleString()}점 · ${servedCount}명 서빙 |
| tycoons.js | 462 | ${score.toLocaleString()}점 · ${delivered}건 배달 |

## 2. 붙여 쓴 낱말 나열 (가게·손님·직원)

| 파일 | 줄 | 지금 문구 |
|---|---|---|
| cafe.html | 264 | 한글·영문·숫자·공백·-만 입력 가능 (비우면 기본 이름) |
| cafe.html | 272 | 한글·영문·숫자·공백·-만 입력 가능 (비우면 기본 이름) |
| cafe.html | 279 | (선택) 내 다른 폰·PC에서 하던 가게 불러오기 |
| cafe.html | 364 | 백돌에도 쌍삼·장목 금수 적용 |
| cafe.html | 509 | 우클릭·F키로 깃발을 꽂고, 이미 열린 숫자를 클릭하면 주변 안전칸이 한 번에 열려요. |
| cafe.html | 527 | ← → 키 또는 마우스·터치로 패들을 움직여요. |
| cafe.html | 559 | 가로·세로 줄과 3×3 구역마다 1부터 9까지 한 번씩 채워요. |
| acidrain.js | 310 | 단어를 치고 Enter. 민트·노란·분홍 단어는 아이템이에요. |
| tycoon-achievements.mjs | 41 | 풀세팅 전 구역 무고장·무클레임 완주 |
| tycoon-achievements.mjs | 395 | 잔고 10G 이하 위기나 적자에서 흑자 전환·회복 |
| tycoon-achievements.mjs | 405 | 전 구역 최고사양(PC Lv.3) 풀세팅으로 고장·컴플레인 없이 하루 완주 |
| tycoon-collection-data.mjs | 19 | 한정·숨은 레시피까지 모든 메뉴를 판 사장님 |
| tycoon-cosmetic-parts.mjs | 232 | 여우 꼬리 양옆 허공에 둥실 떠서 일렁이는 민트·라일락 빛 도깨비불 3방울 |
| tycoon-cosmetic-parts.mjs | 305 | 삼일절·광복절 기념. 어깨 너머로 살랑이는 작은 태극기 |
| tycoon-cosmetic-parts.mjs | 366 | 눈덩이 몸통에 자두색 단추 셋, 코랄·민트 줄무늬 목도리 |
| tycoon-cosmetic-parts.mjs | 487 | 목에 두 번 감은 코랄·크림 줄무늬 머플러 |
| tycoon-economy.mjs | 20 | 미션·출석 |
| tycoon-economy.mjs | 20 | 이벤트·기타 |
| tycoon-economy.mjs | 23 | 유지비 (PC·방음·위층) |
| tycoon-engine.mjs | 233 | 밤·노을 시간대에 따스한 불빛을 밝혀요 |
| tycoon-engine.mjs | 239 | 불조절·붓기 조리의 GOOD 구간이 넓어져요 (+6) |
| tycoon-engine.mjs | 256 | 주변 학생·게이머 손님 만족도 +6 |
| tycoon-engine.mjs | 257 | 상주 고양이·캣타워 |
| tycoon-engine.mjs | 348 | 겨울 호떡·붕어빵 |
| tycoon-engine.mjs | 355 | 심야·게이머 손님이 즐겨 찾는 각성 드링크 |
| tycoon-engine.mjs | 361 | 낮에 대학생·직장인이 꼭 찾는 아아 |
| tycoon-engine.mjs | 426 | 찜기에서 막 꺼낸 단팥·야채 호빵 |
| tycoon-engine.mjs | 617 | 고사양·정숙 선호 |
| tycoon-engine.mjs | 625 | 컵라면·가성비 선호 |
| tycoon-engine.mjs | 633 | 단체·간식 선호 |
| tycoon-engine.mjs | 1451 | 직원 채용·강화 |
| tycoon-engine.mjs | 1487 | 직원 채용·강화 |
| tycoon-esports.mjs | 47 | 키보드·마우스 |
| tycoon-events.mjs | 29 | 원격 강제종료·퇴장 처리 |
| tycoon-events.mjs | 305 | 모임 손님이 늘고 커플존·길드존이 인기예요. |
| tycoon-feedback.mjs | 7 | 화면 오류·멈춤·이상 동작 |
| tycoon-feedback.mjs | 8 | 불편한 점·새 기능 바람 |
| tycoon-feedback.mjs | 9 | 응원·자유로운 한마디 |
| tycoon-floors.mjs | 61 | 추억의 리듬·격투 오락기. 회전이 빨라 수익이 좋아요 |
| tycoon-interior.mjs | 35 | 민트·크림 세로 줄무늬 |
| tycoon-interior.mjs | 97 | 로비·복도 |
| tycoon-market.mjs | 27 | 인강·과제 |
| tycoon-market.mjs | 495 | 회선·정전 |
| tycoon-occasions.mjs | 49 | 방송 촬영·대형 스트리머 |
| tycoon-pricing.mjs | 16 | 할인·서비스 쿠폰 |
| tycoon-quests.mjs | 15 | 학생 손님에게 라면·아이스티 |
| tycoon-rank-art.mjs | 206 | 귀여운 토끼·곰돌이 마스코트 인형이 담긴 유리 장식장 |
| tycoon-rank-art.mjs | 374 | 4주식 샴페인 골드 캐노피와 별·하트 쿠션이 놓인 최상위 VIP 소파 |
| tycoon-rank-art.mjs | 402 | 크로마키 벽면·흡음 폼·듀얼 모니터·링라이트가 갖춰진 4석 개인 방송 스튜디오 |
| tycoon-rank-art.mjs | 421 | 5대5 마주보기 무대·대형 중계 스크린 아치·우승 트로피 단상이 있는 10석 경기장 |
| tycoon-rank-art.mjs | 1053 | 로즈·스카이 양팀 포인트가 들어간 2단 계단식 단독 관람 벤치 |
| tycoon-rank-art.mjs | 1069 | 양팀 유니폼 저지·마스코트 봉제인형·기념품이 진열된 유리 쇼케이스 |
| tycoon-rank-art.mjs | 1077 | 뒷벽용 2단 진열 선반과 우승 컵·방패·메달·크리스탈 트로피 7종 |
| tycoon-rank-art.mjs | 1085 | 파스텔 아치 배경판·후광 링·양쪽 소프트박스 스튜디오 조명 포토스팟 |
| tycoon-rank-art.mjs | 1093 | 치킨 박스·응원 에이드 컵·스트라이프 차양이 어우러진 프로층 팬 간식 매대 |
| tycoon-rank-art.mjs | 1101 | 응원봉 거치대·팀 머플러 행거·포토카드 스탠드가 놓인 오픈형 팬 굿즈 판매대 |
| tycoon-rank-art.mjs | 1109 | 프로 선수 사인 액자와 팬 하트·별 스티커가 붙은 벽 밀착형 슬림 사인 보드 |
| tycoon-rank-art.mjs | 1117 | 경기 하이라이트 대형 스크린 스탠드와 앞쪽 폭신한 빈백 2개·라운지 러그 |
| tycoon-rank-art.mjs | 1125 | 파스텔 팀 컬러 삼각 깃발이 곡선 줄에 걸린 벽면 가랜드 (length·colors 인자 지원) |
| tycoon-rank-art.mjs | 1133 | e스포츠 대회 그래픽 3종(챔피언 컵·라이벌 VS·별빛 파이널)을 담은 벽걸이 액자 (variant 0~2) |
| tycoon-rank-art.mjs | 1141 | 프로 리그 후원 심볼과 기하학 리본 패턴이 들어간 가로형 벽면 현수막 (width·color 인자 지원) |
| tycoon-rank-art.mjs | 1149 | 낮에는 파스텔 몰딩, 밤(night)에 부드럽게 발광하는 벽면 네온 라이트 바 (length·color 인자 지원) |
| tycoon-rank-art.mjs | 1157 | 유리 팝콘 기계와 줄무늬 팝콘 통이 진열된 아레나 응원 매대 (live·night 인자 지원) |
| tycoon-rank-art.mjs | 1165 | 롤러 그릴과 핫도그 진열대·소스 통이 놓인 아레나 응원 매대 (live·night 인자 지원) |
| tycoon-rank-art.mjs | 1173 | 보온 진열장과 테이크아웃 너겟 박스 더미가 놓인 아레나 응원 매대 (live·night 인자 지원) |
| tycoon-rank-art.mjs | 1181 | 팀 컬러 디스펜서와 팀 컬러 컵 탑이 진열된 아레나 응원 매대 (teamColor·live·night 인자 지원) |
| tycoon-rank-art.mjs | 1189 | 선수 5명이 둘러앉는 방석·낮은 상과 1~3단계 회식 만찬 세트 (tier·teamColor 인자 지원) |
| tycoon-rank-art.mjs | 2195 | 키보드·마우스 |
| tycoon-rank-art.mjs | 2201 | 팀 컬러 데스크매트·커스텀 키보드·마우스 세트 (Lv.1~3) |
| tycoon-renderer.js | 4592 | PC 자리 (책상·모니터·의자) |
| tycoon-renderer.js | 4592 | 매장 PC 좌석 한 세트. 구역·PC 등급마다 색이 바뀌어요 |
| tycoon-renderer.js | 4595 | 스토브 3구·도마·컵라면이 놓인 긴 작업대 |
| tycoon-renderer.js | 4596 | 외벽에 붙은 싱크·재료 통·박스 더미 |
| tycoon-renderer.js | 4616 | 벽 액자·게임 포스터 |
| tycoon-renderer.js | 4624 | 앞벽 출입문 아치·매트·화분 |
| tycoon-renderer.js | 4626 | 1층과 2·3층을 잇는 계단 |
| tycoon-renderer.js | 4648 | 매장 밖 보도·동네의 나무 |
| tycoon-renderer.js | 4649 | 보도·뒷길·공원의 가로등 (밤에 켜짐) |
| tycoon-rival.mjs | 55 | 경품·대회로 손님을 몰아가요 |
| tycoon-rival.mjs | 377 | : ""}문을 열면 며칠은 손님이 줄어드니, 큰 구역·증설 같은 큰 구매는 그 뒤로 미루는 게 안전해요. 이제부터는 평점, 요금, PC 사양을 보고 손님이 갈라져요. 점유율은 경영 탭에서 볼 수 있어요. |
| tycoon-snackbar.mjs | 24 | 면·밥 |
| tycoon-snackbar.mjs | 30 | 호떡·붕어빵 + 아아 |
| tycoon-tax.mjs | 24 | PC·구역 투자 |
| tycoon-tax.mjs | 24 | PC 업그레이드·구역 확장·좌석 증설·장비 정비 |
| tycoon-tax.mjs | 26 | 가구·인테리어 |
| tycoon-tax.mjs | 26 | 가구 배치·바닥·벽지 시공 |
| tycoon-unlock-guide.mjs | 54 | 알바 교대·교육 |
| tycoon-unlock-guide.mjs | 56 | 주간·피크·심야로 나눠 두면 바쁜 시간에 손이 모자라지 않아요. |
| tycoon-unlock-guide.mjs | 63 | 2층에는 가챠샵·인형뽑기·오락실·코인노래방을 들일 수 있어요. |
| tycoon-unlock-guide.mjs | 91 | 「동네 아지트 우드 세트」 가구와 인더스트리얼·한옥 모던 인테리어는 가게 › 배치에 있어요. |
| tycoon-unlock-guide.mjs | 141 | 25·50·75·100%마다 작은 보상이 있고, 100%면 함께한 사장님 모두 한정 칭호를 받아요. |
| tycoon-v2.js | 165 | 매점·주방 설비와 겹침 |
| tycoon-v2.js | 168 | 매점·주방 설비와 겹침 |
| tycoon-v2.js | 605 | 나비넥타이·리본 |
| tycoon-v2.js | 1178 | 매점 운영 (재고·원가) |
| tycoon-v2.js | 1178 | 알바 교대·교육 |
| tycoon-v2.js | 1460 | 홀드·고스트 정통 블록 쌓기 |
| tycoon-v2.js | 1462 | 멀티볼·와이드 아이템 |
| tycoon-v2.js | 1466 | 클론다이크 1·3장 뽑기 |
| tycoon-v2.js | 1467 | 초급·중급·고급 |
| tycoon-v2.js | 1468 | 쉬움·보통·어려움 |
| tycoon-v2.js | 1470 | 알바냥 AI와 오목·알까기 |
| tycoon-v2.js | 1479 | 오픈 준비 중엔 시계가 멈춰 있어요. 「영업 시작」을 누르면 첫 손님이 와요. 손님 머리 위에 주문·청소·수리 말풍선이 뜨면 눌러 주세요. 사장님이 처리하러 가요. |
| tycoon-v2.js | 1504 | 협곡의 전설·오버가드·치킨 대소동처럼 시끄러운 게임 손님 옆에선 조용한 게임 손님이 괴로워해요. 구역 사이에 방음 파티션을 두거나 구역 전용석으로 손님을 나눠 보세요. |
| tycoon-v2.js | 1516 | 평점·요금·PC 사양으로 손님을 나눠 가져요. 점유율 ${Math.round(RIVAL.winShare * 100)}% 이상이면 하루에 우위 +1, 근소한 우세는 조금씩 쌓여요. 경영 탭에서 매일 볼 수 있어요. |
| tycoon-v2.js | 1633 | 골드·인기도·평점이 여기 보여요. 사장님 얼굴을 누르면 운영 방식 특성을 고를 수 있어요. |
| tycoon-v2.js | 2852 | 저녁 ${h0}~${h1}시에 아레나 관람석이 꽉 차요. 응원 치킨·에이드도 오늘 팔 수 있어요. |
| tycoon-v2.js | 2853 | 입구에 큰 스크린을 달았어요. 저녁 ${h0}~${h1}시에 다 같이 봐요. 응원 치킨·에이드도 오늘 팔 수 있어요. |
| tycoon-v2.js | 3449 | 내일부터 하루 운영비 ${fmtG(plan.reserve)} (전기·유지비 +${fmtG(plan.dailyUp)}) |
| tycoon-v2.js | 3489 | 이제 임대료·전기세·PC 유지비·알바 일급이 매일 나가요. 잔고가 −500G까지 떨어지면 폐업이에요. |
| tycoon-v2.js | 4077 | 가구 이름·초성(ㅅㅍ)·용도 |
| tycoon-v2.js | 4118 | 미리 볼 바닥재·벽지·조명을 고르세요 |
| tycoon-v2.js | 4449 | 프리미엄 세트: 벽 + 한 구역의 바닥·조명을 같은 라인(${PREMIUM_SETS.map((x) => x.name).join(" · ")})으로 맞추면 인테리어 +${SET_BONUS} |
| tycoon-v2.js | 4774 | 관객 입장료·간식·굿즈 |
| tycoon-v2.js | 4774 | 어제 간식·굿즈 ${sideSales.toLocaleString("ko-KR")}G |
| tycoon-v2.js | 4855 | 가구 이름·초성(ㅅㅍ)·용도 |
| tycoon-v2.js | 5498 | 골드·시설·직원을 초기화하고 업적과 특성을 이어 새 매장을 열어요. |
| tycoon-v2.js | 5512 | 지금 매장과 업적·특성이 전부 지워지고, 되돌릴 수 없어요. 베타 초대제 기간에는 초대 인증도 같이 풀려요. |
| tycoon-v2.js | 5626 | 흔들림·번쩍임 줄이기 |
| tycoon-v2.js | 7429 | 영입·훈련 |
| tycoon-v2.js | 7469 | 팀·선수 이름 바꾸기 |
| tycoon-v2.js | 7595 | 아레나를 지으면 홈경기: 전력·상금 보너스 |
| tycoon-v2.js | 7753 | 지금 앉아 있는 손님 기준이에요. 길드·아일랜드처럼 시끄러운 구역과 1인 부스처럼 예민한 구역 사이 통로에 두면 효과가 커요. 하나에 유지비 6G/일이 들고, 그 구역 알바 이동이 −8% 느려져요. |
| tycoon-v2.js | 7782 | 값을 올리면 한 그릇당 마진은 늘지만 학생·대학생 손님은 주문을 접기도 해요. 직장인이나 밤샘 손님은 가격을 덜 따져요. |
| tycoon-v2.js | 7790 | 재고 미리 구매·트렌드·세트 메뉴 |
| tycoon-v2.js | 7842 | 오늘 결근 (교육·과로) |
| tycoon-v2.js | 7857 | 교대·교육은 Lv.${BALANCE.unlockLevel.staffMgmt}부터 |
| tycoon-v2.js | 7952 | 길드·아일랜드 요금 +20%, 소음 ×1.5 |
| tycoon-v2.js | 8228 | 종족·헤어 |
| tycoon-v2.js | 8719 | 꾸미기 이름·초성 |
| tycoon-v2.js | 9145 | 오늘 순이익 (번 돈 − 운영비 − 매점 원가·이벤트 비용) |
| tycoon-v2.js | 9229 | 매점 원가·이벤트 비용 |
| tycoon-v2.js | 9299 | 산 것·받은 것 내역 |
| tycoon-v2.js | 10465 | 카운터·자판기·휴게 공간은 기본 시설이라 옮기거나 뺄 수 없어요 |
| tycoon-v2.js | 11066 | 한글·영문·숫자·공백·-만 쓸 수 있어요. 비우면 기본 이름이에요 |
| tycoon-v2.js | 11072 | 한글·영문·숫자·공백·-만 쓸 수 있어요. 비우면 기본 이름이에요 |
| tycoon-v2.js | 11572 | 결산 창을 ESC·Space로 닫을 수 있고, 장부 내역을 펼쳐 볼 수 있어요 |
| tycoon-wardrobe.mjs | 56 | 봄·외출 피크닉 |
| tycoon-wardrobe.mjs | 59 | 가을 캠핑·탐험 |
| tycoon-wardrobe.mjs | 89 | 바캉스 선글라스·튜브 |
| tycoon-wardrobe.mjs | 91 | 나비넥타이·리본 |
| tycoon-wardrobe.mjs | 92 | 피크닉 가방·카메라 |
| tycoon-wardrobe.mjs | 95 | 뱀파이어 망토·호박 |
| tycoon-weekly.mjs | 45 | 이번 주 면·밥 메뉴 판매 |

## 3. 줄표 (—, -)

| 파일 | 줄 | 지금 문구 |
|---|---|---|
| tycoon-names.mjs | 34 | 글자·숫자·띄어쓰기와 _ · - ! 만 쓸 수 있어요 |
| tycoon-renderer.js | 4627 | 이웃 건물 — 꽃집 (1층 가게 + 2층 주택) |
| tycoon-renderer.js | 4628 | 이웃 건물 — 동네 편의점 |
| tycoon-renderer.js | 4629 | 이웃 건물 — 골목 분식집 |
| tycoon-renderer.js | 4630 | 이웃 건물 — 세탁소 (3층 건물) |
| tycoon-renderer.js | 4631 | 이웃 건물 — 동네 카페 |
| tycoon-renderer.js | 4632 | 이웃 건물 — 학원 건물 |
| tycoon-renderer.js | 4633 | 이웃 건물 — 2층 단독주택 |
| tycoon-renderer.js | 4634 | 이웃 건물 — 동네 목욕탕 |
| tycoon-renderer.js | 4635 | 이웃 건물 — 필로티 빌라 |
| tycoon-renderer.js | 4636 | 이웃 건물 — 옥탑방 다세대 |
| tycoon-renderer.js | 4637 | 이웃 건물 — 붉은 벽돌 다가구 |
| tycoon-renderer.js | 4638 | 이웃 건물 — 우체국 |
| tycoon-renderer.js | 4639 | 이웃 건물 — 한옥 단층집 |
| tycoon-renderer.js | 4640 | 이웃 건물 — 동네 빵집 |
| tycoon-renderer.js | 4641 | 이웃 건물 — 작은 교회 |
| tycoon-renderer.js | 4642 | 이웃 건물 — 약국 (3층 상가) |
| tycoon-renderer.js | 4643 | 이웃 건물 — 동네 서점 |
| tycoon-v2.js | 5485 | <p><b>three.js</b> r187 — 3D 렌더링 · MIT License · <a href="https://threejs.org/" target="_blank" rel="noopener">threejs.org</a></p> |
| tycoon-v2.js | 5486 | <p><b>Noto Sans KR</b> — 본문 폰트 · SIL OFL 1.1 · Google Fonts</p> |
| tycoon-v2.js | 5487 | <p><b>마비옛체 (MabinogiClassic)</b> — 포인트 폰트 · NEXON Korea</p> |

## 4. 지난 업데이트 소식

| 파일 | 줄 | 지금 문구 |
|---|---|---|
| tycoon-v2.js | 11342 | [안내] 정식 오픈과 함께 베타 기록(가게·순위)은 모두 처음부터 다시 시작해요 |
| tycoon-v2.js | 11386 | [신규] 12/18~31 영업일마다 크리스마스 한정 꾸미기·가구 선물이 와요 |
| tycoon-v2.js | 11398 | [개선] 가게 안 가구·설비·장식이 전체적으로 새 그래픽으로 바뀌었어요 |
| tycoon-v2.js | 11409 | [신규] 단골·메뉴·칭호 도감을 채우면 칭호와 기념 액자를 줘요 |
| tycoon-v2.js | 11411 | [신규] 가구·꾸미기를 이름이나 초성(ㅅㅍ)으로 찾고, 핀으로 고정해요 |
| tycoon-v2.js | 11412 | [개선] 3층에 응원 매대·선수단 회식이 보이고, 단골 대화가 다양해져요 |
| tycoon-v2.js | 11422 | [신규] 시간대·계절 배경음과 소리 크기 설정이 생겼어요 |
| tycoon-v2.js | 11423 | [개선] 시간대·구역마다 조명 색이 달라져요 |
| tycoon-v2.js | 11424 | [개선] 기념일·새해 선물이 눌러서 여는 선물 상자로 와요 |
| tycoon-v2.js | 11434 | [신규] e스포츠 리그에 새 팀·스타 선수가 생기고, 이름을 직접 바꿀 수 있어요 |
| tycoon-v2.js | 11457 | [개선] 길 건너에 주택·공원·주차장이 생겼어요 |
| tycoon-v2.js | 11467 | [신규] 경쟁 PC방마다 저가형·고사양형·이벤트형 성격이 있어요 |
| tycoon-v2.js | 11503 | [개선] 셀프 코너에 소품이 늘고, 주변 상가·매점 이름표가 깔끔해졌어요 |
| tycoon-v2.js | 11523 | [개선] 아래 메뉴를 가게·손님·직원·꾸미기·게시판 5개 탭으로 묶고, 탭 안은 위쪽 칩으로 넘겨요 |
| tycoon-v2.js | 11524 | [신규] 여름·겨울방학과 봄 리그·가을 대회에 이름이 붙고, 시작하면 알려 줘요 |
| tycoon-v2.js | 11539 | [개선] 옷마다 몸 모양이 달라지고, 레벨업·알림이 더 오래 떠요. 완료 버튼도 정리했어요 |
| tycoon-v2.js | 11551 | [수정] 미션이 당일에 바뀌던 것, 작업 칩이 안 눌리던 것, 윙크·펭귄·여우 표정을 고쳤어요 |
| write-version.mjs | 46 | [안내] 정식 오픈과 함께 베타 기록(가게·순위)은 모두 처음부터 다시 시작해요 |
| write-version.mjs | 88 | 크리스마스 · 공동 목표 · 세금 개선 |
| write-version.mjs | 90 | [신규] 12/18~31 영업일마다 크리스마스 한정 꾸미기·가구 선물이 와요 |
| write-version.mjs | 102 | [개선] 가게 안 가구·설비·장식이 전체적으로 새 그래픽으로 바뀌었어요 |
| write-version.mjs | 110 | 시나리오 · 도감 · 아이템 검색 |
| write-version.mjs | 113 | [신규] 단골·메뉴·칭호 도감을 채우면 칭호와 기념 액자를 줘요 |
| write-version.mjs | 115 | [신규] 가구·꾸미기를 이름이나 초성(ㅅㅍ)으로 찾고, 핀으로 고정해요 |
| write-version.mjs | 116 | [개선] 3층에 응원 매대·선수단 회식이 보이고, 단골 대화가 다양해져요 |
| write-version.mjs | 122 | 새로고침 수정 · 선물 상자 · 조명 |
| write-version.mjs | 126 | [신규] 시간대·계절 배경음과 소리 크기 설정이 생겼어요 |
| write-version.mjs | 127 | [개선] 시간대·구역마다 조명 색이 달라져요 |
| write-version.mjs | 128 | [개선] 기념일·새해 선물이 눌러서 여는 선물 상자로 와요 |
| write-version.mjs | 134 | 인기 게임 · 결승 관람 · 인테리어 |
| write-version.mjs | 138 | [신규] e스포츠 리그에 새 팀·스타 선수가 생기고, 이름을 직접 바꿀 수 있어요 |
| write-version.mjs | 146 | 가게 기념일 · 세금 신고 |
| write-version.mjs | 161 | [개선] 길 건너에 주택·공원·주차장이 생겼어요 |
| write-version.mjs | 167 | 1인 부스 소음 · 경쟁점 성격 |
| write-version.mjs | 171 | [신규] 경쟁 PC방마다 저가형·고사양형·이벤트형 성격이 있어요 |
| write-version.mjs | 179 | 얼리 테스터 칭호 · 알바 표시 |
| write-version.mjs | 190 | 베타 시작 · 알바 청소 정리 |
| write-version.mjs | 201 | 탭 전환 · 매점 소품 |
| write-version.mjs | 207 | [개선] 셀프 코너에 소품이 늘고, 주변 상가·매점 이름표가 깔끔해졌어요 |
| write-version.mjs | 213 | 매장 배치 정리 · 매점 먹자리 |
| write-version.mjs | 225 | 하단 5탭 · 방학·대회 달력 |
| write-version.mjs | 227 | [개선] 아래 메뉴를 가게·손님·직원·꾸미기·게시판 5개 탭으로 묶고, 탭 안은 위쪽 칩으로 넘겨요 |
| write-version.mjs | 228 | [신규] 여름·겨울방학과 봄 리그·가을 대회에 이름이 붙고, 시작하면 알려 줘요 |
| write-version.mjs | 237 | 주문 순서 · 알바 중복 · 실수 구매 방지 |
| write-version.mjs | 243 | [개선] 옷마다 몸 모양이 달라지고, 레벨업·알림이 더 오래 떠요. 완료 버튼도 정리했어요 |
| write-version.mjs | 249 | 영업 속도 · 레벨업 · 꾸미기 |
| write-version.mjs | 255 | [수정] 미션이 당일에 바뀌던 것, 작업 칩이 안 눌리던 것, 윙크·펭귄·여우 표정을 고쳤어요 |
| write-version.mjs | 261 | 정산 장부 · 붓기 조리 |
| write-version.mjs | 266 | 매점 카드에서 판매가·원가·마진을, 이웃 간식은 가격을 볼 수 있어요. 이벤트 고를 시간도 늘었어요 |
| write-version.mjs | 273 | 메뉴 가격 · 마케팅 · 가게 등급 · 날씨와 달력 |
| write-version.mjs | 284 | 드레스룸 · 3D 가구 미리보기 · 카드형 방명록 |
| write-version.mjs | 295 | 저장 보호 · 꾸미기 · 장부 |
| write-version.mjs | 299 | 결산 창을 ESC·Space로 닫을 수 있고, 장부 내역을 펼쳐 볼 수 있어요 |
| write-version.mjs | 306 | 초반 경영 · 알바 |

## 5. 유저가 안 보는 곳 (개발 도구, 콘솔)

| 파일 | 줄 | 지금 문구 |
|---|---|---|
| outfit-lab.js | 140 | case \"...\": { ... } · outfit_이름(b, c, K) { ... } · acc번호_face(b, c, K) { ... } 모양의 코드를 찾지 못했어요. 제미나이 답의 코드 블록을 그대로 붙여 넣어 주세요. |
| outfit-lab.js | 162 | 목·소품 |
| outfit-lab.js | 251 | ${acc.kind} · 부품 ${accParts}개 |
| outfit-lab.js | 255 | 기본 옷 · 부품 ${partCount.get(base.id) ?? "?"}개 |
| outfit-lab.js | 347 | 파츠 ${list.length}개를 읽었어요 (머리 ${head} · 몸 ${body}). 체크한 것만 입혀요. |
| tycoon-synth.mjs | 254 | 곡 ${id}: drums 는 kick·snare·hat 만 |
| tycoon-synth.mjs | 266 | 곡 ${id}: wave 는 sine·triangle·square·sawtooth |
| tycoon-synth.mjs | 280 | 효과음 ${id}: pad·cheer 는 큰 사건(strong)만 |
