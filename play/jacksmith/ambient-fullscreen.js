"use strict";

(() => {
  /* Force preserveDrawingBuffer on Ruffle's WebGL canvas so sidebars can sample live frames. */
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") {
      const next = Object.assign({}, attrs || {}, { preserveDrawingBuffer: true });
      return origGetContext.call(this, type, next);
    }
    return origGetContext.call(this, type, attrs);
  };

  // Display modes: "fields" (4:3 + soft ambient sidebars), "wide" (gentle fill up to 1.62:1), "4:3" (pure black)
  let displayMode = "fields";
  let safeInsets = { l: 0, t: 0, r: 0, b: 0 };
  let ambientCanvas = null;
  let ambientCtx = null;
  let cachedRuffleCanvas = null;
  let rafId = 0;
  let lastDraw = 0;
  let hasSidebars = false;

  function ensureAmbientCanvas() {
    if (ambientCanvas) return ambientCanvas;
    const c = document.createElement("canvas");
    c.id = "ambient";
    c.width = 36;
    c.height = 20;
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = [
      "position:fixed",
      "inset:0",
      "width:100%",
      "height:100%",
      "z-index:0",
      "pointer-events:none",
      "filter:blur(22px) brightness(0.50) saturate(1.15)",
      "transform:scale(1.06)",
      "will-change:opacity",
      "transition:opacity 180ms ease"
    ].join(";");
    document.body.prepend(c);
    ambientCanvas = c;
    ambientCtx = c.getContext("2d", { alpha: false });
    return c;
  }

  function stopAmbientLoop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function syncAmbientLoop() {
    const shouldRun = (displayMode === "fields") && hasSidebars && document.visibilityState === "visible";
    if (shouldRun && !rafId) {
      rafId = window.requestAnimationFrame(tickAmbient);
    } else if (!shouldRun) {
      stopAmbientLoop();
    }
  }

  function applyStageLayout() {
    const stage = document.querySelector("#stage");
    if (!stage) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const availW = Math.max(160, vw - safeInsets.l - safeInsets.r);
    const availH = Math.max(120, vh - safeInsets.t - safeInsets.b);

    let gw, gh;
    if (displayMode === "wide") {
      const targetRatio = Math.min(availW / availH, 1.62);
      gh = availH;
      gw = Math.min(availW, Math.floor(gh * targetRatio));
    } else {
      if (availW * 3 >= availH * 4) {
        gh = availH;
        gw = Math.floor((gh * 4) / 3);
      } else {
        gw = availW;
        gh = Math.floor((gw * 3) / 4);
      }
    }
    let ox = Math.floor((vw - gw) / 2);
    const maxOx = Math.max(safeInsets.l, vw - safeInsets.r - gw);
    if (ox < safeInsets.l) ox = safeInsets.l;
    if (ox > maxOx) ox = maxOx;
    let oy = Math.floor((vh - gh) / 2);
    const maxOy = Math.max(safeInsets.t, vh - safeInsets.b - gh);
    if (oy < safeInsets.t) oy = safeInsets.t;
    if (oy > maxOy) oy = maxOy;

    stage.style.position = "fixed";
    stage.style.left = ox + "px";
    stage.style.top = oy + "px";
    stage.style.width = gw + "px";
    stage.style.height = gh + "px";
    stage.style.zIndex = "1";

    hasSidebars = gw < vw - 4;
    const c = ensureAmbientCanvas();
    c.style.opacity = (displayMode === "fields" && hasSidebars) ? "1" : "0";
    syncAmbientLoop();
  }

  function findRuffleCanvas() {
    if (cachedRuffleCanvas && cachedRuffleCanvas.isConnected) return cachedRuffleCanvas;
    const p = document.querySelector("ruffle-player");
    if (!p || !p.shadowRoot) return null;
    cachedRuffleCanvas = p.shadowRoot.querySelector("canvas");
    return cachedRuffleCanvas;
  }

  function tickAmbient(now) {
    rafId = 0;
    if (displayMode !== "fields" || !hasSidebars || document.visibilityState !== "visible") return;
    rafId = window.requestAnimationFrame(tickAmbient);
    // 5 FPS tiny 36x20 ambient glow saves >85% GPU readback bandwidth
    if (now - lastDraw < 200) return;
    lastDraw = now;

    const src = findRuffleCanvas();
    if (!src || src.width <= 0 || src.height <= 0) return;
    const dst = ensureAmbientCanvas();
    if (!ambientCtx) return;

    const sw = src.width;
    const sh = src.height;
    const stripW = Math.max(8, Math.floor(sw * 0.14));
    const dw = dst.width;
    const dh = dst.height;
    const halfW = Math.floor(dw / 2);

    try {
      ambientCtx.save();
      ambientCtx.translate(halfW, 0);
      ambientCtx.scale(-1, 1);
      ambientCtx.drawImage(src, 0, 0, stripW, sh, 0, 0, halfW, dh);
      ambientCtx.restore();

      ambientCtx.save();
      ambientCtx.translate(dw, 0);
      ambientCtx.scale(-1, 1);
      ambientCtx.drawImage(src, sw - stripW, 0, stripW, sh, 0, 0, dw - halfW, dh);
      ambientCtx.restore();
    } catch (_) {}
  }

  window.flashSetDisplayMode = (modeOrBool, l, t, r, b) => {
    if (typeof modeOrBool === "string") {
      displayMode = ["fields", "wide", "4:3"].includes(modeOrBool) ? modeOrBool : "fields";
    } else {
      displayMode = modeOrBool ? "fields" : "4:3";
    }
    if (typeof l === "number") {
      safeInsets = { l: Math.max(0, l), t: Math.max(0, t || 0), r: Math.max(0, r || 0), b: Math.max(0, b || 0) };
    }
    applyStageLayout();
  };

  window.addEventListener("resize", applyStageLayout);
  document.addEventListener("visibilitychange", syncAmbientLoop);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyStageLayout);
  } else {
    applyStageLayout();
  }
})();
