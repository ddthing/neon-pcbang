// 사장님 휴식 오락기: 매장 오락기 코너(public/tycoon-v2.js 의 오락기 시트)가 window.cafeOpenGame(id)로
// 미니게임 창(app/cafe.html 의 <dialog id="pvp"> 등)을 열고, 이 모듈이 게임 코드를 처음 열 때만 불러온다.
import { mountLucianCafe } from "./cafe-lucian.js";
"use strict";

// 미니게임 11종 지연 로더
const gameLoaders = {
  pvp: () => import("./pvp.js").then(({ initPvp }) => initPvp()),
  tetris: () => import("./tetris.js").then(({ initTetris }) => initTetris()),
  bungeoppang: () => import("./tycoons.js").then(({ initBungeoppang }) => initBungeoppang()),
  "snack-tycoon": () => import("./tycoons.js").then(({ initSnackTycoon }) => initSnackTycoon()),
  acidrain: () => import("./acidrain.js").then(({ initAcidRain }) => initAcidRain()),
  arcade: () => import("./game.js").then(({ initArcade }) => initArcade()),
  mines: () => import("./game.js").then(({ initMines }) => initMines()),
  sudoku: () => import("./sudoku.js").then(({ initSudoku }) => initSudoku()),
  merge: () => import("./merge.js").then(({ initMerge }) => initMerge()),
  solitaire: () => import("./solitaire.js").then(({ initSolitaire }) => initSolitaire()),
  knit: () => import("./knit-unravel.js").then(({ initKnitUnravel }) => initKnitUnravel()),
};
const requestedGames = new Set();

window.openCafeWindow = openCafeWindow;
window.closeCafeWindow = closeCafeWindow;

/** 미니게임 창을 열고, 처음이면 게임 코드를 불러온다. origin 은 창이 닫힐 때 포커스를 돌려줄 요소. */
function openGame(id, origin = document.activeElement) {
  const dialog = gameLoaders[id] && document.getElementById(id);
  if (!dialog) return false;
  if (!dialog.open) openCafeWindow(dialog, origin instanceof HTMLElement ? origin : null);
  if (requestedGames.has(id)) return true;
  requestedGames.add(id);
  dialog.setAttribute("aria-busy", "true");
  const controls = [...dialog.querySelector(".dialog-inner").children].filter((el) => !el.inert && !el.matches(".dialog-head"));
  controls.forEach((el) => { el.inert = true; });
  gameLoaders[id]().catch(() => {
    requestedGames.delete(id);
    const status = dialog.querySelector(".game-status");
    if (status) status.textContent = "게임을 불러오지 못했어요. 페이지를 새로고침해 주세요.";
  }).finally(() => {
    controls.forEach((el) => { el.inert = false; });
    dialog.removeAttribute("aria-busy");
  });
  return true;
}
window.cafeOpenGame = openGame;

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => closeCafeWindow(button.closest("dialog")));
});

mountLucianCafe();
