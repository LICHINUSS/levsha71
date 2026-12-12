"use strict";

const stage = document.querySelector("#stage");
const status = document.querySelector("#status");
const config = window.flashOfflineConfig;
let api;
let activityActive = window.flashOfflineForeground === true;
let loaded = false;
let playing = false;
let muted = false;
let startupTimer;
let startupReady = false;
let startupFailed = false;

function applyMute() {
  if (!api) return;
  try {
    api.volume = muted ? 0 : 1;
  } catch (_) {}
}

window.flashSetMuted = (nextMuted) => {
  muted = Boolean(nextMuted);
  applyMute();
};

function syncStartupWatchdog(active) {
  if (!active || startupReady || loaded || startupFailed) {
    window.clearTimeout(startupTimer);
    startupTimer = undefined;
  } else if (startupTimer === undefined) {
    startupTimer = window.setTimeout(() => {
      startupTimer = undefined;
      if (!startupReady && !loaded && !startupFailed
          && activityActive && document.visibilityState === "visible") {
        showFailure(new Error("Flash startup timed out"));
      }
    }, 60000);
  }
}

function syncPlayback() {
  const shouldPlay = activityActive && document.visibilityState === "visible";
  syncStartupWatchdog(shouldPlay);
  if (!loaded) return;
  if (playing === shouldPlay) return;
  playing = shouldPlay;
  if (playing) {
    api.resume();
    applyMute();
  } else {
    api.suspend();
  }
  console.info("[offline-player] playback " + (playing ? "running" : "paused"));
}

window.flashOfflineActive = (active) => {
  activityActive = Boolean(active);
  syncPlayback();
};

document.addEventListener("visibilitychange", syncPlayback);
stage.addEventListener("contextmenu", (event) => event.preventDefault());

function showReady(start) {
  if (startupReady || startupFailed) return;
  startupReady = true;
  window.clearTimeout(startupTimer);
  startupTimer = undefined;
  status.style.opacity = "0";
  window.setTimeout(() => {
    status.hidden = true;
  }, 240);
  console.info("[offline-player] movie-ready-ms " + Math.round(performance.now() - start));
}

function showFailure(error) {
  if (startupFailed || startupReady || loaded) return;
  startupFailed = true;
  window.clearTimeout(startupTimer);
  startupTimer = undefined;
  loaded = false;
  stage.replaceChildren();
  status.style.opacity = "1";
  status.hidden = false;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Открыть снова";
  retry.style.cssText = "padding:10px 18px;border-radius:12px;border:0;background:#f2b531;color:#1b0f07;font-weight:700;";
  retry.addEventListener("click", () => window.location.reload());
  status.replaceChildren("Не удалось открыть локальный Flash-файл.", retry);
  console.error("[offline-player] local-load-error " + String(error.message));
}

async function loadMovie() {
  const start = performance.now();
  syncStartupWatchdog(activityActive && document.visibilityState === "visible");
  const engine = window.RufflePlayer?.newest();
  if (!engine) throw new Error("Missing packaged Ruffle engine");

  const player = engine.createPlayer();
  stage.appendChild(player);
  window.flashJacksmithFocus?.(player);
  api = player.ruffle();
  await api.load({
    url: new URL(config.movie, document.baseURI).href,
    allowNetworking: "internal",
    allowScriptAccess: false,
    allowFullscreen: false,
    openUrlMode: "deny",
    showSwfDownload: false,
    contextMenu: "off",
    autoplay: "off",
    unmuteOverlay: "hidden",
    splashScreen: false,
    forceScale: true,
    scale: "showAll",
    letterbox: "on",
    quality: "best",
    ...(config.diagnostics ? { logLevel: "info" } : {}),
    ...(config.renderer ? { preferredRenderer: config.renderer } : {}),
  });
  if (startupFailed) return;
  applyMute();
  console.info("[offline-player] engine-start-ms " + Math.round(performance.now() - start));
  if (config.diagnostics) {
    api.traceObserver = (line) => {
      if (typeof line === "string" && /^\[probe-(avm2|stress)\]/.test(line)) {
        console.info("[offline-player] " + line);
        if (line.startsWith("[probe-avm2] ready ")) showReady(start);
      }
    };
  } else {
    showReady(start);
  }
  loaded = true;
  playing = !api.suspended;
  syncPlayback();
}

loadMovie().catch(showFailure);
