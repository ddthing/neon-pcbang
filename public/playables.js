// 유튜브 플레이어블 버전 실행기 (scripts/build-playables.mjs 가 만든 index.html 에서만 쓴다. 웹사이트는 이 파일을 읽지 않는다).
// 유튜브 SDK(https://www.youtube.com/game_api/v1) 바로 다음, 게임 코드보다 먼저 읽는다.
//  1. 저장: 게임은 그대로 localStorage 에 쓰지만, 여기서 localStorage 를 메모리 저장소로 바꾸고 그 내용을 유튜브 저장(ytgame.game.saveData)으로 옮긴다.
//     유튜브 저장(loadData)을 다 받은 뒤에야 게임 코드를 불러온다(받기 전에 saveData 를 부르면 안 된다).
//  2. 우리 서버를 포함해 바깥으로 나가는 요청(fetch, sendBeacon, XHR, 새 창, 링크 이동)을 모두 막는다.
//  3. 일시정지와 재개는 유튜브 신호(onPause, onResume)만 따른다. 브라우저의 화면 숨김 신호는 게임에 전하지 않고,
//     게임이 듣는 visibilitychange 는 유튜브 신호로 바꿔 보낸다. 멈춘 동안 그리기(requestAnimationFrame)와 소리도 멈춘다.
//  4. 소리는 유튜브 음소거(isAudioEnabled, onAudioEnabledChange)를 따른다. 모든 AudioContext 의 출력에 음소거 단을 끼운다.
//  5. 로딩 화면이 보이면 firstFrameReady, 게임을 만질 수 있게 되면 gameReady.
//  6. Esc 키의 preventDefault 는 막는다(유튜브 규칙).
(function () {
  "use strict";
  var yt = typeof ytgame !== "undefined" ? ytgame : null;
  // 유튜브 밖(내 컴퓨터에서 묶음을 열어 볼 때)에서는 SDK 가 아무 일도 안 한다. 그때는 이 브라우저의 진짜 localStorage 한 칸에
  // 같은 모양으로 저장해서, 새로고침해도 이어지는지 확인할 수 있게 한다
  var inYouTube = Boolean(yt && yt.IN_PLAYABLES_ENV);
  var DEV_KEY = "pcbang-playables-dev-save";
  var nativeLocal = null;
  try { nativeLocal = window.localStorage; } catch (e) {}
  var backend = inYouTube
    ? { load: function () { return yt.game.loadData(); }, save: function (t) { return yt.game.saveData(t); } }
    : {
      load: function () { try { return Promise.resolve(nativeLocal ? nativeLocal.getItem(DEV_KEY) || "" : ""); } catch (e) { return Promise.resolve(""); } },
      save: function (t) { try { if (nativeLocal) nativeLocal.setItem(DEV_KEY, t); return Promise.resolve(); } catch (e) { return Promise.reject(e); } },
    };
  function logError() { if (inYouTube && yt.health) { try { yt.health.logError(); } catch (e) {} } }
  function logWarning() { if (inYouTube && yt.health) { try { yt.health.logWarning(); } catch (e) {} } }
  window.__PLAYABLES__ = true;
  document.documentElement.classList.add("is-playables");

  // ── 1. 저장 ────────────────────────────────────────────────────────────
  var SAVE_VERSION = 1;
  var MAX_SAVE = 2800000; // 유튜브 한도 3 MiB 보다 조금 작게
  var DROP_FIRST = /\.(bak|prelink|corrupt)$/; // 너무 크면 먼저 빼는 보조 저장
  function MemStorage(onChange) {
    var map = new Map();
    var api = {
      getItem: function (k) { k = String(k); return map.has(k) ? map.get(k) : null; },
      setItem: function (k, v) { map.set(String(k), String(v)); if (onChange) onChange(); },
      removeItem: function (k) { if (map.delete(String(k)) && onChange) onChange(); },
      clear: function () { if (map.size) { map.clear(); if (onChange) onChange(); } },
      key: function (i) { var ks = Array.from(map.keys()); return i >= 0 && i < ks.length ? ks[i] : null; },
      _map: map,
    };
    Object.defineProperty(api, "length", { get: function () { return map.size; } });
    return api;
  }
  var loaded = false; // loadData 를 받았을 때만 saveData 를 부른다
  var dirty = false;
  var saveTimer = 0;
  var lastSaveAt = 0;
  var saving = false;
  function packSave() {
    var obj = {};
    localMem._map.forEach(function (v, k) { obj[k] = v; });
    var text = JSON.stringify({ v: SAVE_VERSION, ls: obj });
    if (text.length > MAX_SAVE) {
      Object.keys(obj).forEach(function (k) { if (DROP_FIRST.test(k)) delete obj[k]; });
      text = JSON.stringify({ v: SAVE_VERSION, ls: obj });
    }
    return text.length > MAX_SAVE ? null : text;
  }
  function flushSave() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (!loaded || !dirty) return;
    if (saving) { scheduleSave(1500); return; }
    var text = packSave();
    if (text === null) { logWarning(); dirty = false; return; }
    dirty = false;
    saving = true;
    lastSaveAt = Date.now();
    Promise.resolve()
      .then(function () { return backend.save(text); })
      .catch(function () { dirty = true; scheduleSave(10000); })
      .then(function () { saving = false; });
  }
  function scheduleSave(ms) {
    if (saveTimer) return;
    saveTimer = setTimeout(flushSave, ms);
  }
  var localMem = MemStorage(function () {
    dirty = true;
    // 몰아서 쓴다: 바뀐 뒤 2초, 마지막 저장에서 최소 5초
    scheduleSave(Math.max(2000, 5000 - (Date.now() - lastSaveAt)));
  });
  var sessionMem = MemStorage(null);
  function defineStorage(name, store) {
    try { Object.defineProperty(window, name, { configurable: true, get: function () { return store; } }); } catch (e) {}
  }
  defineStorage("localStorage", localMem);
  defineStorage("sessionStorage", sessionMem);
  function readSave(text) {
    if (typeof text !== "string" || !text) return;
    try {
      var data = JSON.parse(text);
      var ls = data && typeof data === "object" ? data.ls : null;
      if (!ls || typeof ls !== "object") return;
      Object.keys(ls).forEach(function (k) { if (typeof ls[k] === "string") localMem._map.set(k, ls[k]); });
    } catch (e) {
      logError();
    }
  }

  // ── 2. 바깥 요청 막기 ───────────────────────────────────────────────────
  function blocked() { return Promise.reject(new TypeError("playables: network disabled")); }
  window.fetch = blocked;
  if (navigator.sendBeacon) { try { navigator.sendBeacon = function () { return false; }; } catch (e) {} }
  if (window.XMLHttpRequest) {
    window.XMLHttpRequest.prototype.send = function () { throw new TypeError("playables: network disabled"); };
  }
  window.open = function () { return null; };
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (a && !/^#/.test(a.getAttribute("href") || "")) e.preventDefault();
  }, true);

  // ── 3. 일시정지와 재개 ──────────────────────────────────────────────────
  var paused = false;
  var visTarget = new EventTarget();
  var docAdd = document.addEventListener.bind(document);
  var docRemove = document.removeEventListener.bind(document);
  document.addEventListener = function (type, fn, opts) {
    if (type === "visibilitychange") return visTarget.addEventListener(type, fn, opts);
    return docAdd(type, fn, opts);
  };
  document.removeEventListener = function (type, fn, opts) {
    if (type === "visibilitychange") return visTarget.removeEventListener(type, fn, opts);
    return docRemove(type, fn, opts);
  };
  try {
    Object.defineProperty(document, "hidden", { configurable: true, get: function () { return paused; } });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: function () { return paused ? "hidden" : "visible"; } });
  } catch (e) {}
  var rafNative = window.requestAnimationFrame.bind(window);
  var rafQueue = [];
  window.requestAnimationFrame = function (cb) {
    if (!paused) return rafNative(cb);
    rafQueue.push(cb);
    return 0;
  };

  // ── 4. 소리 ────────────────────────────────────────────────────────────
  var audioOn = inYouTube && yt.system ? yt.system.isAudioEnabled() !== false : true;
  var contexts = [];
  function gateLevel() { return audioOn && !paused ? 1 : 0; }
  function syncAudio() {
    var level = gateLevel();
    contexts.forEach(function (ctx) {
      try { ctx.__ytGate.gain.setValueAtTime(level, ctx.currentTime); } catch (e) {}
      if (paused && ctx.state === "running") ctx.__ytSuspend();
    });
  }
  ["AudioContext", "webkitAudioContext"].forEach(function (name) {
    var Native = window[name];
    if (typeof Native !== "function") return;
    var Wrapped = function (opts) {
      var ctx = opts === undefined ? new Native() : new Native(opts);
      var gate = ctx.createGain();
      gate.connect(ctx.destination);
      gate.gain.value = gateLevel();
      var nativeResume = ctx.resume.bind(ctx);
      var nativeSuspend = ctx.suspend.bind(ctx);
      Object.defineProperty(ctx, "destination", { configurable: true, get: function () { return gate; } });
      ctx.resume = function () { return paused ? Promise.resolve() : nativeResume(); }; // 멈춘 동안은 게임이 깨워도 그대로
      ctx.__ytGate = gate;
      ctx.__ytSuspend = function () { return nativeSuspend().catch(function () {}); };
      ctx.__ytResume = function () { return nativeResume().catch(function () {}); };
      contexts.push(ctx);
      return ctx;
    };
    Wrapped.prototype = Native.prototype;
    window[name] = Wrapped;
  });
  if (inYouTube && yt.system) {
    yt.system.onAudioEnabledChange(function (on) { audioOn = on !== false; syncAudio(); });
    yt.system.onPause(function () {
      if (paused) return;
      paused = true;
      syncAudio();
      visTarget.dispatchEvent(new Event("visibilitychange")); // 게임이 여기서 지금 상태를 localStorage 에 쓴다
      flushSave();
    });
    yt.system.onResume(function () {
      if (!paused) return;
      paused = false;
      contexts.forEach(function (ctx) { ctx.__ytResume(); });
      syncAudio();
      var q = rafQueue;
      rafQueue = [];
      q.forEach(function (cb) { rafNative(cb); });
      visTarget.dispatchEvent(new Event("visibilitychange"));
    });
  }

  // ── 6. Esc 는 막지 않는다 ───────────────────────────────────────────────
  var nativePrevent = Event.prototype.preventDefault;
  Event.prototype.preventDefault = function () {
    if (this && this.type && this.type.indexOf("key") === 0 && this.key === "Escape") return;
    return nativePrevent.call(this);
  };

  // ── 5. 준비 신호 + 게임 코드 불러오기 ───────────────────────────────────
  function signalFirstFrame() { if (inYouTube) { try { yt.game.firstFrameReady(); } catch (e) {} } }
  if (document.readyState === "loading") docAdd("DOMContentLoaded", signalFirstFrame, { once: true });
  else signalFirstFrame();
  function waitGameReady() {
    var loading = document.getElementById("tv2-loading");
    var ready = window.tycoonV2 && window.tycoonV2.ready && (!loading || loading.classList.contains("is-done"));
    if (!ready) { setTimeout(waitGameReady, 150); return; }
    if (inYouTube) { try { yt.game.gameReady(); } catch (e) {} }
  }
  function loadGameScripts() {
    var list = window.__PLAYABLES_SCRIPTS__ || [];
    list.forEach(function (item) {
      var s = document.createElement("script");
      s.src = item.src;
      if (item.module) s.type = "module";
      else s.async = false; // 순서대로
      document.head.appendChild(s);
    });
    waitGameReady();
  }
  function start(text) {
    readSave(text);
    loaded = true;
    if (document.readyState === "loading") docAdd("DOMContentLoaded", loadGameScripts, { once: true });
    else loadGameScripts();
  }
  var tries = 0;
  (function load() {
    Promise.resolve()
      .then(function () { return backend.load(); })
      .then(start, function () {
        tries += 1;
        if (tries < 3) { setTimeout(load, 600 * tries); return; }
        // 끝내 못 받으면 저장 없이 시작한다. 받은 적 없는 저장을 덮어쓰지 않게 loaded 는 false 그대로
        logError();
        if (document.readyState === "loading") docAdd("DOMContentLoaded", loadGameScripts, { once: true });
        else loadGameScripts();
      });
  })();
})();
