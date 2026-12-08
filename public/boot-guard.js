// 첫 화면 지킴이: 게임 파일(모듈·CSS) 중 하나라도 못 받거나 시작 중 오류가 나면 빈 화면으로 멈추던 것(12-08 사용자 제보
// 「새로고침하니까 화면이 안 켜진다」)을 막는다. 1분에 한 번만 자동으로 다시 불러오고, 그래도 안 되면 안내 카드를 띄운다.
// CSP(script-src 'self') 때문에 인라인이 아닌 파일로 두고, 다른 스크립트보다 먼저(동기) 읽는다.
(function () {
  "use strict";
  var KEY = "tv2-boot-retry";
  var settled = false;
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
  // 게임 스크립트·스타일을 못 받으면(서버 오류·끊김) 곧바로 처리
  window.addEventListener("error", function (e) {
    var t = e && e.target;
    if (!t || t === window || !t.tagName) return;
    var tag = t.tagName.toUpperCase();
    if (tag !== "SCRIPT" && !(tag === "LINK" && /stylesheet|modulepreload/i.test(t.rel || ""))) return;
    setTimeout(fail, 1500);
  }, true);
  // 시작 코드가 오류로 멈춘 경우(파일은 받았지만 tycoonV2 가 안 생김)
  window.addEventListener("load", function () { setTimeout(function () { if (!booted()) fail(); }, 10000); });
})();
