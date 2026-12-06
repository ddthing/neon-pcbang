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

const ARCADE_STYLESHEETS = [
  "./style.css",
  "./lucian-motion.css",
  "./motion.css",
  "./pc.css",
  "./merge.css",
  "./game-shell.css",
  "./lucian-corner.css",
  "./corner-shop.css",
  "./cafe-interface.css",
  "./cafe-lucian.css",
];
let arcadeStylesPromise = null;

function ensureArcadeStyles() {
  if (arcadeStylesPromise) return arcadeStylesPromise;
  const anchor = document.querySelector('link[rel="stylesheet"][href*="tycoon-v2.css"]');
  const loads = ARCADE_STYLESHEETS.map((href) => {
    const existing = document.querySelector(`link[rel="stylesheet"][href="${href}"]`);
    if (existing) return Promise.resolve();
    return new Promise((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      const done = () => resolve();
      link.addEventListener("load", done, { once: true });
      link.addEventListener("error", done, { once: true });
      if (anchor?.parentNode) anchor.parentNode.insertBefore(link, anchor);
      else document.head.append(link);
    });
  });
  const timeout = new Promise((resolve) => setTimeout(resolve, 2000));
  arcadeStylesPromise = Promise.race([Promise.all(loads), timeout]).then(() => undefined);
  return arcadeStylesPromise;
}

window.openCafeWindow = openCafeWindow;
window.closeCafeWindow = closeCafeWindow;

/** 미니게임 창을 열고, 처음이면 스타일·게임 코드를 함께 불러온다. origin 은 창이 닫힐 때 포커스를 돌려줄 요소. */
function openGame(id, origin = document.activeElement) {
  const dialog = gameLoaders[id] && document.getElementById(id);
  if (!dialog) return false;
  if (requestedGames.has(id)) {
    if (!dialog.open) openCafeWindow(dialog, origin instanceof HTMLElement ? origin : null);
    return true;
  }
  requestedGames.add(id);
  const styleWait = ensureArcadeStyles();
  const gameWait = gameLoaders[id]();
  styleWait.then(() => {
    if (!dialog.open) openCafeWindow(dialog, origin instanceof HTMLElement ? origin : null);
    dialog.setAttribute("aria-busy", "true");
    const controls = [...dialog.querySelector(".dialog-inner").children].filter((el) => !el.inert && !el.matches(".dialog-head"));
    controls.forEach((el) => { el.inert = true; });
    gameWait.catch(() => {
      requestedGames.delete(id);
      const status = dialog.querySelector(".game-status");
      if (status) status.textContent = "게임을 불러오지 못했어요. 페이지를 새로고침해 주세요.";
    }).finally(() => {
      controls.forEach((el) => { el.inert = false; });
      dialog.removeAttribute("aria-busy");
    });
  });
  return true;
}
window.cafeOpenGame = openGame;

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => closeCafeWindow(button.closest("dialog")));
});

mountLucianCafe();
