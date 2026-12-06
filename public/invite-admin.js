"use strict";

// 관리 화면 복사 버튼: data-copy="대상 id" (코드 · 초대 문구 · 묶음 전체)
document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const target = document.getElementById(button.dataset.copy);
  const status = button.closest(".code-reveal")?.querySelector(".copy-status");
  if (!target) return;
  try {
    await navigator.clipboard.writeText(target.value);
    if (status) status.textContent = button.dataset.copy === "issued-message" ? "초대 문구를 복사했어요." : "복사했어요.";
  } catch {
    target.hidden = false;
    target.focus();
    target.select();
    if (status) status.textContent = "선택한 내용을 직접 복사해 주세요.";
  }
});
