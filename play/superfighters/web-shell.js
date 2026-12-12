"use strict";
(() => {
  window.flashOfflineForeground = true;
  const MODES = ["fields", "wide", "4:3"];
  const LABELS = ["ПОЛЯ", "ШИРОК.", "4:3"];
  let modeIdx = 0;
  let muted = false;

  // On desktop mouse+keyboard, start with touch buttons hidden by default unless user explicitly chose a mode
  if (window.matchMedia && window.matchMedia("(pointer: fine)").matches && !window.localStorage.getItem("sf_ui_controls_v2")) {
    window.addEventListener("DOMContentLoaded", () => {
      window.setTimeout(() => window.sfControls?.setMode("off"), 60);
    });
  }

  function initBar() {
    const bar = document.getElementById("web-bar");
    if (!bar) return;
    const ratioBtn = document.getElementById("wb-ratio");
    const fsBtn = document.getElementById("wb-fs");
    const muteBtn = document.getElementById("wb-mute");

    if (ratioBtn) {
      ratioBtn.addEventListener("click", () => {
        modeIdx = (modeIdx + 1) % MODES.length;
        ratioBtn.textContent = LABELS[modeIdx];
        window.flashSetDisplayMode?.(MODES[modeIdx], 0, 0, 0, 0);
      });
    }
    if (fsBtn) {
      const canFs = Boolean(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
      if (!canFs) fsBtn.hidden = true;
      fsBtn.addEventListener("click", () => {
        const el = document.documentElement;
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
        } else {
          (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
        }
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        muted = !muted;
        muteBtn.textContent = muted ? "🔇" : "🔊";
        window.flashSetMuted?.(muted);
      });
    }
    window.flashSetDisplayMode?.(MODES[modeIdx], 0, 0, 0, 0);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initBar);
  else initBar();
})();
