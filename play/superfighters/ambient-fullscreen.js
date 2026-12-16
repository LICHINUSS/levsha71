"use strict";

(() => {
  /* 1. Force preserveDrawingBuffer on Ruffle WebGL canvas for ambient glow & WebRTC captureStream. */
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") {
      const next = Object.assign({}, attrs || {}, { preserveDrawingBuffer: true });
      return origGetContext.call(this, type, next);
    }
    return origGetContext.call(this, type, attrs);
  };

  /* 2. Tee Ruffle Web Audio output so Online Host streams live sound + music to Player 2 (WebRTC + LAN). */
  let audioTapDest = null;
  let audioTapCtx = null;
  let pcmNode = null;
  let pcmCallback = null;

  function syncPcmTap() {
    if (!audioTapCtx || !audioTapDest) return;
    if (!pcmCallback) {
      if (pcmNode) {
        try { pcmNode.disconnect(); } catch (_) {}
        pcmNode.onaudioprocess = null;
        pcmNode = null;
      }
      return;
    }
    if (pcmNode) return;
    try {
      const src = audioTapCtx.createMediaStreamSource(audioTapDest.stream);
      const proc = audioTapCtx.createScriptProcessor(2048, 1, 1);
      const gain = audioTapCtx.createGain();
      gain.gain.value = 0;
      const inRate = audioTapCtx.sampleRate || 48000;
      const outRate = 22050;
      const step = inRate / outRate;
      proc.onaudioprocess = (ev) => {
        if (!pcmCallback) return;
        const inp = ev.inputBuffer.getChannelData(0);
        const outLen = Math.max(1, Math.floor(inp.length / step));
        const pkt = new Uint8Array(3 + outLen * 2);
        pkt[0] = 0x02;
        pkt[1] = outRate & 0xFF;
        pkt[2] = (outRate >> 8) & 0xFF;
        const dv = new DataView(pkt.buffer);
        let peak = 0;
        for (let i = 0; i < outLen; i++) {
          const s = inp[Math.min(inp.length - 1, Math.floor(i * step))];
          const a = s < 0 ? -s : s;
          if (a > peak) peak = a;
          const v = Math.max(-1, Math.min(1, s));
          dv.setInt16(3 + i * 2, v < 0 ? v * 32768 : v * 32767, true);
        }
        if (peak > 0.0008) pcmCallback(pkt);
      };
      src.connect(proc);
      proc.connect(gain);
      gain.connect(audioTapCtx.destination);
      pcmNode = proc;
      pcmNode.__src = src;
      pcmNode.__gain = gain;
    } catch (_) {}
  }

  const OrigAC = window.AudioContext || window.webkitAudioContext;
  if (OrigAC && OrigAC.prototype && AudioNode && AudioNode.prototype) {
    const origConnect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...rest) {
      const res = origConnect.call(this, dest, ...rest);
      try {
        const ctx = this.context;
        if (ctx && dest === ctx.destination && typeof ctx.createMediaStreamDestination === "function") {
          if (!ctx.__sfTapDest) {
            ctx.__sfTapDest = ctx.createMediaStreamDestination();
            audioTapDest = ctx.__sfTapDest;
            audioTapCtx = ctx;
            if (pcmCallback) syncPcmTap();
          }
          if (this !== ctx.__sfTapDest && this !== pcmNode?.__gain) {
            try { origConnect.call(this, ctx.__sfTapDest); } catch (_) {}
          }
        }
      } catch (_) {}
      return res;
    };
  }
  window.__sfGetAudioStream = () => (audioTapDest ? audioTapDest.stream : null);
  window.__sfSetPcmAudioTap = (cb) => {
    pcmCallback = typeof cb === "function" ? cb : null;
    if (!pcmCallback && pcmNode) {
      try { pcmNode.__src?.disconnect(); } catch (_) {}
      try { pcmNode.disconnect(); } catch (_) {}
      try { pcmNode.__gain?.disconnect(); } catch (_) {}
      pcmNode.onaudioprocess = null;
      pcmNode = null;
    } else if (pcmCallback) {
      syncPcmTap();
    }
  };

  // Display modes: "wide" (16:9 widescreen), "full" (100% fullscreen), "fields" (4:3 + ambient glow), "4:3" (pure black sidebars)
  const MODE_KEY = "sf_display_mode_v1";
  let displayMode = (() => {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved && ["fields", "wide", "full", "4:3"].includes(saved)) return saved;
    } catch (_) {}
    return "wide";
  })();
  let reserveMargins = true; // guarantees clean side margins for touch buttons even on narrower screens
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
      "filter:blur(22px) brightness(0.42) saturate(1.15)",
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

  function applyCrispPixelStyle() {
    const c = findRuffleCanvas();
    if (c) {
      c.style.imageRendering = "pixelated";
    }
  }

  function applyStageLayout() {
    const stage = document.querySelector("#stage");
    const rvid = document.querySelector("#remote-video-wrap");
    if (!stage) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const availW = Math.max(160, vw - safeInsets.l - safeInsets.r);
    const availH = Math.max(120, vh - safeInsets.t - safeInsets.b);

    let gw, gh;
    if (displayMode === "full") {
      // Full available screen edge-to-edge (respecting display cutout safeInsets)
      gh = availH;
      gw = availW;
    } else if (displayMode === "wide") {
      // 16:9 widescreen fill (1.778:1) without cropping HUD
      const targetRatio = Math.min(availW / availH, 16 / 9);
      gh = availH;
      gw = Math.min(availW, Math.floor(gh * targetRatio));
    } else {
      // Strict 4:3 aspect ratio
      let maxW = availW;
      // When touch buttons are visible & reserveMargins is ON, keep side strips on narrower screens
      const gpLayer = document.getElementById("gamepad-layer");
      const controlsVisible = gpLayer && !gpLayer.hidden;
      if (reserveMargins && controlsVisible && availW >= 540) {
        const minSide = Math.min(138, Math.floor(availW * 0.19));
        maxW = Math.max(280, availW - minSide * 2);
      }
      if (maxW * 3 >= availH * 4) {
        gh = availH;
        gw = Math.floor((gh * 4) / 3);
      } else {
        gw = maxW;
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

    for (const el of [stage, rvid]) {
      if (!el) continue;
      el.style.position = "fixed";
      el.style.left = ox + "px";
      el.style.top = oy + "px";
      el.style.width = gw + "px";
      el.style.height = gh + "px";
    }
    stage.style.zIndex = "1";

    const marginL = Math.max(0, ox - safeInsets.l);
    const marginR = Math.max(0, vw - safeInsets.r - (ox + gw));
    const root = document.documentElement;
    root.style.setProperty("--sf-safe-l", safeInsets.l + "px");
    root.style.setProperty("--sf-safe-r", safeInsets.r + "px");
    root.style.setProperty("--sf-safe-t", safeInsets.t + "px");
    root.style.setProperty("--sf-safe-b", safeInsets.b + "px");
    root.style.setProperty("--sf-margin-l", marginL + "px");
    root.style.setProperty("--sf-margin-r", marginR + "px");
    root.style.setProperty("--sf-stage-x", ox + "px");
    root.style.setProperty("--sf-stage-w", gw + "px");

    // Auto-scale side control panels so they NEVER overflow into the 4:3 game or #sf-topbar!
    const fitL = marginL > 60 ? Math.min(1.06, Math.max(0.56, (marginL - 14) / 146)) : 0.76;
    const fitR = marginR > 60 ? Math.min(1.06, Math.max(0.56, (marginR - 14) / 146)) : 0.76;
    const fitH = Math.min(1.06, Math.max(0.64, (availH - 92) / 285));
    const isWide = (displayMode === "wide" || displayMode === "full");
    const symFit = Math.min(fitH, Math.max(0.84, Math.min(fitL, fitR)));
    const ceilL = (reserveMargins && !isWide) ? Math.min(fitL, fitH) : fitH * 1.12;
    const ceilR = (reserveMargins && !isWide) ? Math.min(fitR, fitH) : fitH * 1.12;
    root.style.setProperty("--sf-auto-fit-l", (isWide ? symFit : Math.min(fitL, fitH)).toFixed(3));
    root.style.setProperty("--sf-auto-fit-r", (isWide ? symFit : Math.min(fitR, fitH)).toFixed(3));
    root.style.setProperty("--sf-max-scale-l", ceilL.toFixed(3));
    root.style.setProperty("--sf-max-scale-r", ceilR.toFixed(3));
    root.style.setProperty("--sf-2p-fit-l", Math.min(fitL, Math.max(0.58, (availH - 94) / 255)).toFixed(3));
    root.style.setProperty("--sf-2p-fit-r", Math.min(fitR, Math.max(0.58, (availH - 94) / 255)).toFixed(3));

    hasSidebars = gw < vw - 4;
    const c = ensureAmbientCanvas();
    c.style.opacity = (displayMode === "fields" && hasSidebars) ? "1" : "0";
    applyCrispPixelStyle();
    syncAmbientLoop();
    window.dispatchEvent(new CustomEvent("sf:layout", { detail: { ox, oy, gw, gh, vw, vh, marginL, marginR, displayMode } }));
  }

  function findRuffleCanvas() {
    if (cachedRuffleCanvas && cachedRuffleCanvas.isConnected) return cachedRuffleCanvas;
    const p = document.querySelector("ruffle-player");
    if (!p || !p.shadowRoot) return null;
    cachedRuffleCanvas = p.shadowRoot.querySelector("canvas");
    if (cachedRuffleCanvas) cachedRuffleCanvas.style.imageRendering = "pixelated";
    return cachedRuffleCanvas;
  }
  window.__sfFindCanvas = findRuffleCanvas;

  function tickAmbient(now) {
    rafId = 0;
    if (displayMode !== "fields" || !hasSidebars || document.visibilityState !== "visible") return;
    rafId = window.requestAnimationFrame(tickAmbient);
    // 5 FPS tiny 36x20 ambient glow = negligible GPU/battery overhead
    if (now - lastDraw < 200) return;
    lastDraw = now;

    const rvid = document.querySelector("#remote-video");
    const rcan = document.querySelector("#remote-canvas");
    const src = (rcan && !rcan.hidden && rcan.width > 0)
      ? rcan
      : ((rvid && !rvid.hidden && rvid.readyState >= 2) ? rvid : findRuffleCanvas());
    if (!src) return;
    const sw = src.videoWidth || src.width || 0;
    const sh = src.videoHeight || src.height || 0;
    if (sw <= 0 || sh <= 0) return;
    const dst = ensureAmbientCanvas();
    if (!ambientCtx) return;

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
      displayMode = ["fields", "wide", "full", "4:3"].includes(modeOrBool) ? modeOrBool : "wide";
    } else {
      displayMode = modeOrBool ? "fields" : "4:3";
    }
    try { localStorage.setItem(MODE_KEY, displayMode); } catch (_) {}
    if (typeof l === "number") {
      safeInsets = { l: Math.max(0, l), t: Math.max(0, t || 0), r: Math.max(0, r || 0), b: Math.max(0, b || 0) };
    }
    applyStageLayout();
  };

  window.sfGetDisplayMode = () => displayMode;

  window.sfSetReserveMargins = (enabled) => {
    reserveMargins = Boolean(enabled);
    applyStageLayout();
  };

  window.sfRefreshLayout = applyStageLayout;

  window.addEventListener("resize", applyStageLayout);
  document.addEventListener("visibilitychange", syncAmbientLoop);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyStageLayout);
  } else {
    applyStageLayout();
  }
})();
