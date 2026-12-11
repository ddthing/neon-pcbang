/* Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061 */
"use strict";

const cafeReducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const cafeWindowTransitions = new WeakMap();
const cafeWindowBound = new WeakSet();
const cafeActiveMotions = new Set();
const cafeWindowTiming = { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" };

cafeReducedMotion.addEventListener("change", () => {
  if (cafeReducedMotion.matches) cafeActiveMotions.forEach((animation) => animation.cancel());
});

function trackCafeMotion(animation) {
  cafeActiveMotions.add(animation);
  const clear = () => cafeActiveMotions.delete(animation);
  animation.finished.then(clear, clear);
  return animation;
}

function cafeWindowOrigin(origin) {
  if (cafeReducedMotion.matches || !(origin instanceof Element)) return null;
  const rect = origin.getBoundingClientRect();
  return rect.width && rect.height && rect.right > 0 && rect.bottom > 0 &&
    rect.left < innerWidth && rect.top < innerHeight ? rect : null;
}

function cafeWindowFrames(source, target) {
  const sx = Math.max(.045, source.width / target.width);
  const sy = Math.max(.045, source.height / target.height);
  return [
    { transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${sx}, ${sy})`, opacity: .25 },
    { transform: "none", opacity: 1 },
  ];
}

// Lucian #061 morphs the panel from its trigger. Transform and opacity keep it off the layout path.
function openCafeWindow(dialog, origin, source = cafeWindowOrigin(origin)) {
  if (!source) {
    dialog.showModal();
    return;
  }
  dialog.classList.add("u061-window");
  dialog.showModal();
  const entry = { origin, animation: trackCafeMotion(dialog.animate(cafeWindowFrames(source, dialog.getBoundingClientRect()), cafeWindowTiming)) };
  cafeWindowTransitions.set(dialog, entry);
  if (cafeWindowBound.has(dialog)) return;
  cafeWindowBound.add(dialog);
  dialog.addEventListener("cancel", (event) => {
    if (event.defaultPrevented || !cafeWindowTransitions.has(dialog)) return;
    event.preventDefault();
    closeCafeWindow(dialog);
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    const current = cafeWindowTransitions.get(dialog);
    cafeWindowTransitions.delete(dialog);
    dialog.classList.remove("u061-window");
    current?.animation.cancel();
  });
}

function closeCafeWindow(dialog) {
  const entry = cafeWindowTransitions.get(dialog);
  if (entry?.closing || !dialog.open) return;
  const source = entry && cafeWindowOrigin(entry.origin);
  if (!source) {
    dialog.close();
    return;
  }
  const moving = entry.animation.playState === "running";
  const style = moving ? getComputedStyle(dialog) : null;
  const from = moving ? { transform: style.transform, opacity: Number(style.opacity) } : null;
  entry.animation.cancel();
  entry.closing = true;
  const frames = cafeWindowFrames(source, dialog.getBoundingClientRect()).reverse();
  if (from) frames[0] = from;
  entry.animation = trackCafeMotion(dialog.animate(frames, cafeWindowTiming));
  const finish = () => {
    if (dialog.open && cafeWindowTransitions.get(dialog) === entry) dialog.close();
  };
  entry.animation.finished.then(finish, finish);
}
