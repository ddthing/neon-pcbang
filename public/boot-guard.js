// 첫 화면 지킴이: 게임을 시작하지 못하면(load 뒤 10초에도 tycoonV2 없음) 빈 화면으로 멈추던 것(12-08 사용자 제보
// 「새로고침하니까 화면이 안 켜진다」)을 막는다. 1분에 한 번만 자동으로 다시 불러오고, 그래도 안 되면 안내 카드를 띄운다.
// CSP(script-src 'self') 때문에 인라인이 아닌 파일로 두고, 다른 스크립트보다 먼저(동기) 읽는다.
(function () {
  "use strict";
  var KEY = "tv2-boot-retry";
  var settled = false;
  var reason = ""; // 카드에 작게 보여 줄 첫 원인 (어떤 파일을 못 받았는지·어떤 오류인지)
  function note(text) { if (!reason && text) reason = String(text).slice(0, 120); }
  function booted() { return !!(window.tycoonV2 && window.tycoonV2.ready); }
  function lastRetry() { try { return Number(sessionStorage.getItem(KEY)) || 0; } catch (e) { return Date.now(); } }
  function markRetry() { try { sessionStorage.setItem(KEY, String(Date.now())); return true; } catch (e) { return false; } }
  function showCard() {
    if (document.getElementById("tv2-boot-fail")) return;
    var box = document.createElement("div");
    box.id = "tv2-boot-fail";
    box.setAttribute("role", "alert");
    box.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;" +
      "background:#f4f2ee;font-family:'Noto Sans KR',sans-serif;color:#23211f;padding:24px;";
    var card = document.createElement("div");
    card.style.cssText = "max-width:320px;background:#fff;border-radius:16px;padding:22px 20px;text-align:center;" +
      "box-shadow:0 6px 24px rgba(35,33,31,.12);line-height:1.5;";
    var msg = document.createElement("p");
    msg.style.cssText = "margin:0 0 14px;font-size:15px;";
    msg.textContent = "화면을 다 불러오지 못했어요. 인터넷 연결을 확인하고 다시 불러와 주세요.";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "다시 불러오기";
    btn.style.cssText = "border:0;border-radius:999px;background:#23211f;color:#fff;font:inherit;font-size:15px;padding:10px 22px;cursor:pointer;";
    btn.addEventListener("click", function () { location.reload(); });
    card.appendChild(msg);
    card.appendChild(btn);
    if (reason) {
      var why = document.createElement("p");
      why.style.cssText = "margin:12px 0 0;font-size:11px;color:#8a857e;word-break:break-all;";
      why.textContent = "원인: " + reason;
      card.appendChild(why);
    }
    box.appendChild(card);
    (document.body || document.documentElement).appendChild(box);
  }
  function fail() {
    if (settled || booted()) return;
    settled = true;
    if (Date.now() - lastRetry() > 60000 && markRetry()) { location.reload(); return; }
    if (document.body) showCard();
    else document.addEventListener("DOMContentLoaded", showCard, { once: true });
  }
  // 파일을 못 받았거나(서버 오류·끊김) 시작 코드가 오류를 내면 원인만 적어 둔다.
  // 판정은 아래 load 뒤 한 번만 한다: 예전엔 파일 하나만 실패해도 1.5초 뒤 판정해서, 꼭 필요 없는 파일(효과음 등)이 늦거나
  // 큰 파일을 아직 받는 중인 느린 폰에서도 「불러오지 못했어요」가 떴다(12-08 「자꾸 접속이 안 된대」).
  window.addEventListener("error", function (e) {
    var t = e && e.target;
    if (t && t !== window && t.tagName) {
      var tag = t.tagName.toUpperCase();
      if (tag === "SCRIPT" || (tag === "LINK" && /stylesheet|modulepreload/i.test(t.rel || ""))) {
        note(String(t.src || t.href || tag).replace(/^.*\//, "") + " 받기 실패");
      }
      return;
    }
    if (e && e.message) note(e.message);
  }, true);
  window.addEventListener("unhandledrejection", function (e) {
    var r = e && e.reason;
    if (!booted()) note(r && r.message ? r.message : r);
  });
  // 게임 모듈은 load 전에 실행을 마치므로, load 뒤 10초에도 tycoonV2 가 없으면 진짜로 못 켠 것이다.
  window.addEventListener("load", function () { setTimeout(function () { if (!booted()) fail(); }, 10000); });
})();

// 첫 로딩 화면 (2026-12-11 노션 「첫 로딩 화면 추가」 — 아이보리 빈 화면을 오류로 알고 끄던 것).
// 화면은 app/cafe.html 맨 위 #tv2-loading (인라인 CSS·SVG). 여기서는 막대만 채운다:
// 시간이 갈수록 90%까지 천천히 차고(실제 다운로드 양은 브라우저가 알려 주지 않는다), 페이지 load 에서 한 번 당기고,
// 게임이 켜지면(tycoonV2) 100% 로 채우고 0.3초 만에 사라진다. 8초가 넘으면 「조금만 기다려 주세요」.
(function () {
  "use strict";
  var start = Date.now();
  var floor = 0; // load 이벤트 등으로 당겨 둔 최소값
  var shown = -1;
  var timer = 0;
  function el() { return document.getElementById("tv2-loading"); }
  function ready() { return !!(window.tycoonV2 && window.tycoonV2.ready); }
  function set(p) {
    var box = el();
    if (!box) return;
    var pct = Math.round(p * 100);
    if (pct === shown) return;
    shown = pct;
    box.style.setProperty("--p", String(p));
    var label = box.querySelector(".ld-pct");
    if (label) label.textContent = pct + "%";
  }
  function message(text) {
    var m = el() && el().querySelector(".ld-msg");
    if (m && m.textContent !== text) m.textContent = text;
  }
  function finish() {
    clearInterval(timer);
    set(1);
    var box = el();
    if (!box) return;
    box.setAttribute("aria-busy", "false");
    setTimeout(function () {
      box.classList.add("is-done");
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 400);
    }, 150);
  }
  function tick() {
    if (ready()) { finish(); return; }
    var t = (Date.now() - start) / 1000;
    var eased = 0.9 * (1 - Math.exp(-t / 5)); // 5초면 약 57%, 12초면 약 82%
    set(Math.max(floor, eased));
    if (document.getElementById("tv2-boot-fail")) { clearInterval(timer); message("불러오지 못했어요"); return; }
    if (t > 8) message("조금만 기다려 주세요 · 처음엔 시간이 좀 걸려요");
  }
  window.addEventListener("load", function () { floor = Math.max(floor, 0.8); tick(); });
  timer = setInterval(tick, 120);
})();
