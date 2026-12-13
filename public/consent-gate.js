// 첫 입장 약관·처리방침 동의 (2026-12-13 노션 「공개 입장 첫 화면에 약관 동의 단계 추가」, 사용자 결정 「동의하기 누르고 로딩」).
// 정식 공개 뒤에는 초대코드 화면(동의 체크가 있던 곳)을 거치지 않으므로 게임 첫 화면에서 묻는다.
// 이 기기에서 지금 판(VERSION)에 동의했으면 묻지 않는다. 초대코드 입장 때 이미 동의한 기기는 서버가 알려 주면 넘어간다.
// 다른 스크립트보다 먼저(동기, head) 읽어 동의 화면이 로딩 화면보다 먼저 보이게 한다. CSP(script-src 'self') 때문에 파일로 둔다.
(function () {
  "use strict";
  var VERSION = "2026-12-08"; // lib/legal-docs.mjs LEGAL_VERSION 과 같아야 한다 (테스트가 지킨다)
  var KEY = "tv2-legal-consent";
  var root = document.documentElement;
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function remember() { try { localStorage.setItem(KEY, VERSION); } catch (e) {} }
  if (stored() === VERSION) return;
  root.classList.add("tv2-need-consent");

  function card() { return document.getElementById("tv2-consent"); }
  function reduced() {
    return root.classList.contains("tv2-reduce-fx") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function close() {
    remember();
    var box = card();
    if (!box || reduced()) { root.classList.remove("tv2-need-consent"); return; }
    box.classList.add("is-done");
    setTimeout(function () { root.classList.remove("tv2-need-consent"); }, 260);
  }

  // 초대코드로 들어와 그때 동의한 기기: 서버 기록이 있으면 다시 묻지 않는다
  try {
    fetch("/api/consent", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.agreed === true && d.version === VERSION && root.classList.contains("tv2-need-consent")) close(); })
      .catch(function () {});
  } catch (e) {}

  // 버튼은 화면에 보이는 즉시 눌려야 한다. DOMContentLoaded 는 게임 모듈(three.js 등)을 다 받고 실행한 뒤에야 와서,
  // 폰 첫 접속에선 그동안 「동의하고 시작하기」가 먹지 않았다 (12-13 사용자 「동의하니까 화면 안 넘어가」). 문서에 위임해 둔다
  var busy = false;
  function el(id) { return document.getElementById(id); }
  function sync() {
    var go = el("tv2-consent-go"), check = el("tv2-consent-check");
    if (go && check) go.disabled = busy || !check.checked;
  }
  document.addEventListener("change", function (e) { if (e.target && e.target.id === "tv2-consent-check") sync(); });
  document.addEventListener("click", function (e) {
    var go = e.target && e.target.closest ? e.target.closest("#tv2-consent-go") : null;
    var check = el("tv2-consent-check");
    var err = el("tv2-consent-err");
    if (!go || busy || !check || !check.checked) return;
    busy = true;
    sync();
    if (err) err.hidden = true;
    fetch("/api/consent", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agree: true, version: VERSION }),
    }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      close();
    }).catch(function (x) {
      busy = false;
      sync();
      if (!err) return;
      err.textContent = x && x.message === "429"
        ? "잠시 뒤에 다시 눌러 주세요."
        : "동의 기록을 보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.";
      err.hidden = false;
    });
  });
  // 뒤로 가기 등으로 체크가 남은 채 그려졌을 때 버튼 상태를 맞춘다 (카드는 body 맨 앞이라 짧게 기다리면 생긴다)
  var tries = 0;
  (function first() {
    if (el("tv2-consent-go")) { sync(); return; }
    if (++tries < 200) setTimeout(first, 25);
  })();
})();
