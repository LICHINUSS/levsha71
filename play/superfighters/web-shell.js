"use strict";
(() => {
  window.flashOfflineForeground = true;
  const MODES = ["fields", "wide", "4:3"];
  const LABELS = ["ПОЛЯ", "ШИРОК.", "4:3"];
  let modeIdx = 0;
  let muted = false;
  try {
    const saved = window.localStorage.getItem("sf_display_mode_v1");
    const i = MODES.indexOf(saved);
    if (i >= 0) modeIdx = i;
  } catch (_) {}

  // On desktop mouse+keyboard, start with touch buttons hidden by default unless user explicitly chose a mode
  let hasControlsPref = false;
  try { hasControlsPref = Boolean(window.localStorage.getItem("sf_cloud_controls_v1")); } catch (_) {}
  if (window.matchMedia && window.matchMedia("(pointer: fine)").matches && !hasControlsPref) {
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
      ratioBtn.textContent = LABELS[modeIdx];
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
