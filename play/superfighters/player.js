"use strict";

const stage = document.querySelector("#stage");
const status = document.querySelector("#status");
const config = window.flashOfflineConfig;
let api;
let playerEl;
let activityActive = window.flashOfflineForeground === true;
let loaded = false;
let playing = false;
let muted = false;
let guestSuspended = false;
let startupTimer;
let startupReady = false;
let startupFailed = false;

function applyMute() {
  if (api) {
    try {
      api.volume = (muted || guestSuspended) ? 0 : 1;
    } catch (_) {}
  }
  const rvid = document.querySelector("#remote-video");
  if (rvid) rvid.muted = muted;
  window.sfOnline?.setGuestMuted?.(muted);
}

window.flashSetMuted = (nextMuted) => {
  muted = Boolean(nextMuted);
  window.__sfMuted = muted;
  applyMute();
};

window.sfSetGuestStreamMode = (active) => {
  guestSuspended = Boolean(active);
  syncPlayback();
  applyMute();
};

window.sfFocusPlayer = () => {
  if (!playerEl) return;
  try {
    playerEl.focus({ preventScroll: true });
    const c = playerEl.shadowRoot?.querySelector("canvas");
    if (c && typeof c.focus === "function") c.focus({ preventScroll: true });
  } catch (_) {}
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
  const shouldPlay = activityActive && document.visibilityState === "visible" && !guestSuspended;
  syncStartupWatchdog(shouldPlay);
  if (!loaded) return;
  if (playing === shouldPlay) return;
  playing = shouldPlay;
  try {
    if (playing) {
      api.resume();
      applyMute();
    } else {
      api.suspend();
    }
  } catch (_) {}
  console.info("[offline-player] playback " + (playing ? "running" : "paused"));
}

window.flashOfflineActive = (active) => {
  activityActive = Boolean(active);
  syncPlayback();
};

document.addEventListener("visibilitychange", syncPlayback);
stage.addEventListener("contextmenu", (event) => event.preventDefault());

let autoClickCancelled = false;
let autoClickTimers = [];
function cancelAutoClick() {
  if (autoClickCancelled) return;
  autoClickCancelled = true;
  autoClickTimers.forEach((id) => window.clearTimeout(id));
  autoClickTimers = [];
}
window.addEventListener("pointerdown", cancelAutoClick, { once: true, capture: true });
window.addEventListener("keydown", cancelAutoClick, { once: true, capture: true });

function clickPreloaderPlay() {
  if (autoClickCancelled) return;
  try {
    if (document.querySelector(".sf-modal:not([hidden]), #sf-online-modal:not([hidden])")) return;
    const c = window.__sfFindCanvas?.() || playerEl;
    if (!c) return;
    const r = c.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    // Stage is 800x600 centered via showAll; PLAY / ИГРАТЬ button is at stage (392, 524)
    const stageW = Math.min(r.width, (r.height * 4) / 3);
    const stageLeft = r.left + (r.width - stageW) / 2;
    const cx = stageLeft + (392 / 800) * stageW;
    const cy = r.top + (524 / 600) * r.height;
    const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse", isPrimary: true };
    c.dispatchEvent(new PointerEvent("pointermove", opts));
    c.dispatchEvent(new MouseEvent("mousemove", opts));
    window.setTimeout(() => {
      c.dispatchEvent(new PointerEvent("pointerdown", opts));
      c.dispatchEvent(new MouseEvent("mousedown", opts));
      window.setTimeout(() => {
        const upOpts = Object.assign({}, opts, { buttons: 0 });
        c.dispatchEvent(new PointerEvent("pointerup", upOpts));
        c.dispatchEvent(new MouseEvent("mouseup", upOpts));
        c.dispatchEvent(new MouseEvent("click", upOpts));
        window.sfFocusPlayer();
      }, 60);
    }, 60);
  } catch (_) {}
}

function showReady(start) {
  if (startupReady || startupFailed) return;
  startupReady = true;
  window.clearTimeout(startupTimer);
  startupTimer = undefined;
  status.style.opacity = "0";
  window.setTimeout(() => {
    status.hidden = true;
    window.sfFocusPlayer();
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
  retry.style.cssText = "padding:10px 18px;border-radius:12px;border:0;background:#35e86c;color:#08160c;font-weight:700;";
  retry.addEventListener("click", () => window.location.reload());
  status.replaceChildren("Не удалось открыть локальный Flash-файл.", retry);
  console.error("[offline-player] local-load-error " + String(error && error.message || error));
}

async function loadMovie() {
  const start = performance.now();
  syncStartupWatchdog(activityActive && document.visibilityState === "visible");
  const engine = window.RufflePlayer?.newest();
  if (!engine) throw new Error("Missing packaged Ruffle engine");

  playerEl = engine.createPlayer();
  playerEl.setAttribute("tabindex", "0");
  stage.appendChild(playerEl);
  api = playerEl.ruffle();
  await api.load({
    url: new URL(config.movie, document.baseURI).href,
    allowNetworking: "internal",
    allowScriptAccess: false,
    allowFullscreen: false,
    openUrlMode: "deny",
    showSwfDownload: false,
    contextMenu: "off",
    autoplay: "on",
    unmuteOverlay: "hidden",
    splashScreen: false,
    forceScale: true,
    scale: "showAll",
    letterbox: "off",
    quality: "high",
    ...(config.renderer ? { preferredRenderer: config.renderer } : {}),
  });
  if (startupFailed) return;
  applyMute();
  loaded = true;
  playing = !api.suspended;
  syncPlayback();
  console.info("[offline-player] engine-start-ms " + Math.round(performance.now() - start));
  showReady(start);
  // Try auto-entering past preloader once its timer finishes (user can also tap ИГРАТЬ directly)
  autoClickTimers.push(window.setTimeout(clickPreloaderPlay, 5400));
  autoClickTimers.push(window.setTimeout(clickPreloaderPlay, 6200));
}

loadMovie().catch(showFailure);
