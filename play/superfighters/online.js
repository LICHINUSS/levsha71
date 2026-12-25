"use strict";

/**
 * Superfighters Online Multiplayer v3 (Smart Hybrid Free Edition):
 * - Native 24 FPS synced capture (matches original SWF framerate, zero duplicate waste!)
 * - Anti-blur WebRTC: maintain-resolution, detail hint, smart VP9/H.264 codec choice, adaptive jitter buffer
 * - Smart AUTO quality engine with live telemetry (Direct P2P / IPv6 / Relay / LAN) + clear Russian descriptions
 * - Low-latency WebCodecs fast-path over DataChannel with automatic fallback to WebRTC <video>
 * - 1-tap Host Swap ("Поменяться хостом") + smart network tip when Guest has better connection
 * - Zero-internet Built-in Local Wi-Fi / Hotspot LAN mode ("РЯДОМ 📡") via Android LocalLanServer/Client + offline QR!
 * - Party / Spectators (up to 3 remote guests), Voice Chat, Pixel Emotes, Open Lobby, Lavka Friends
 */
(() => {
  const SUPABASE_WS =
    "wss://rzrdanmylecmkafgekye.supabase.co/realtime/v1/websocket" +
    "?apikey=sb_publishable_ELCLv7tzPupTFN0b7DpcnQ_viX4aUMS&vsn=1.0.0";

  const SHARE_BASE = "https://lichinuss.github.io/levsha71/play/superfighters/";

  const ICE_SERVERS = [
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302",
        "stun:stun.cloudflare.com:3478",
        "stun:openrelay.metered.ca:80",
      ],
    },
    {
      urls: [
        "turn:openrelay.metered.ca:80",
        "turn:openrelay.metered.ca:443",
        "turn:openrelay.metered.ca:443?transport=tcp",
        "turns:openrelay.metered.ca:443?transport=tcp",
      ],
      username: "openrelayproject",
      credential: "openrelayproject",
    },
  ];

  // Native SWF runs at 24.0 FPS — streaming 60 FPS only duplicated frames and starved 4G bitrate!
  const QUALITY_PROFILES = {
    auto: {
      id: "auto",
      label: "АВТО",
      maxH: 540,
      fps: 24,
      bitrate: 1_800_000,
      desc: "АВТО: сам подстраивает чёткость и кадры (родные 24 FPS) под ваш Wi-Fi или мобильный 4G без «мыла».",
    },
    eco: {
      id: "eco",
      label: "4G",
      maxH: 400,
      fps: 18,
      bitrate: 880_000,
      desc: "4G ЭКОНОМ: минимум трафика и задержки для слабого мобильного интернета (18 FPS, чёткий 400p).",
    },
    std: {
      id: "std",
      label: "24 FPS",
      maxH: 540,
      fps: 24,
      bitrate: 1_850_000,
      desc: "СТАНДАРТ 24: родная плавность оригинала (24 FPS) и чёткая картинка для стабильного 4G и Wi-Fi.",
    },
    max: {
      id: "max",
      label: "МАКС",
      maxH: 720,
      fps: 24,
      bitrate: 3_200_000,
      desc: "МАКСИМУМ: повышенная чёткость HD (до 720p, родные 24 FPS) для быстрого Wi-Fi без потерь.",
    },
  };

  // Smart AUTO ladder: steps FPS & resolution cleanly rather than crushing bitrate into macroblock mud!
  const AUTO_TIERS = [
    { maxH: 360, fps: 14, bitrate: 640_000,   name: "360p · 14fps" },
    { maxH: 420, fps: 18, bitrate: 940_000,   name: "420p · 18fps" },
    { maxH: 504, fps: 24, bitrate: 1_550_000, name: "504p · 24fps" },
    { maxH: 600, fps: 24, bitrate: 2_350_000, name: "600p · 24fps" },
  ];

  const EMOTES = {
    fire:    "🔥 КРАСИВО!",
    haha:    "😂 ХА-ХА!",
    oops:    "😱 ОЙ!",
    rematch: "🤜 РЕВАНШ!",
  };

  const UA = navigator.userAgent || "";
  const IS_APPLE = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/i.test(UA) && /Safari/i.test(UA) && !/Chrome|Chromium|Edg/i.test(UA));
  const myClientId = "sf_" + Math.random().toString(36).slice(2, 10);
  let myNick = "ИГРОК";
  let myPlayerId = "";
  let lavkaFriends = [];

  // Role & transport mode
  let role = "none";            // "none" | "host" | "guest"
  let transport = "none";       // "none" | "rtc" | "lan"
  let guestSubRole = "player2"; // "player2" | "spectator"
  let roomCode = "";
  let hostModeLabel = "БОЙ VS";
  let isPublicRoom = true;
  let streamQuality = "auto";
  let autoTier = 2;
  let autoBadStreak = 0;
  let autoGoodStreak = 0;
  let optWebCodecs = (() => {
    try {
      const s = localStorage.getItem("sf_opt_webcodecs_v1");
      return s === null ? true : s === "1";
    } catch (_) { return true; }
  })();
  let lanQuality = "std"; // "std" | "hd"

  // Live diagnostics
  let liveDiag = {
    linkType: "direct", // "lan" | "ipv6" | "direct" | "relay"
    rtt: 0,
    loss: 0,
    fps: 24,
    w: 0,
    h: 0,
    decoder: "webrtc",  // "webrtc" | "webcodecs" | "lan"
    guestNet: null,
    limitReason: "none",
  };

  // Room signaling WebSocket
  let ws = null;
  let wsRef = 1;
  let hbTimer = 0;
  let sigAttempt = 0;
  let sigRetryTimer = 0;

  // Lobby WebSocket
  let lobbyWs = null;
  let lobbyHb = 0;
  let lobbyReady = false;
  let adTimer = 0;
  let guestJoinRetryTimer = 0;
  const openRooms = new Map();
  let pendingInvite = null;

  // Host multi-peer map (WebRTC or LAN)
  const hostPeers = new Map();
  let activeP2Id = null;

  // Guest single peer (WebRTC)
  let guestPc = null;
  let guestPendingIce = [];
  let guestCtrlDc = null;
  let guestInDc = null;
  let guestWcDc = null;
  let guestSeq = 1;
  let guestHbTimer = 0;
  let guestPingTimer = 0;
  let guestReconnectTries = 0;
  let guestReconnectTimer = 0;
  let guestManualLeave = false;
  let guestHostNick = "ИГРОК 1";
  let guestVoiceEl = null;
  let guestVideoReceiver = null;
  let guestMuted = false;

  // Shared Host capture pipeline (single synced rAF loop for WebRTC + WebCodecs + LAN)
  let streamCanvas = null;
  let streamCtx = null;
  let streamTrack = null;
  let streamMedia = null;
  let useManualRequestFrame = false;
  let captureRafId = 0;
  let lastCaptureTs = 0;
  let statsTimer = 0;

  // WebCodecs Host encoder & Guest decoder state
  let myWcSupportedCodecs = [];
  let wcEncoder = null;
  let wcEncoderCodec = "";
  let wcEncoderW = 0;
  let wcEncoderH = 0;
  let wcFrameIdx = 0;
  let wcForceKey = false;
  let wcDecoder = null;
  let wcDecoderCodec = "";
  let wcGuestActive = false;
  let wcGuestHasFrame = false;
  let wcGuestFallbackTimer = 0;

  // LAN state (Android LocalLanServer / LocalLanClient)
  let lanHostInfo = null;
  let lanEncodingFrame = false;
  let lanCanWebp = false;
  const lanRooms = new Map();
  let lanGuestIp = "";
  let lanGuestPort = 7171;
  let lanGuestDecoding = false;
  let lanGuestPendingB64 = null;
  let lanAudioCtx = null;
  let lanNextAudioAt = 0;
  let lanFpsCount = 0;
  let lanFpsTs = 0;
  let lanLiveFps = 0;

  // Voice chat
  let micStream = null;
  let micEnabled = false;

  // Match HUD state
  let scoreP1 = 0;
  let scoreP2 = 0;
  let lastRttMs = 0;
  let peerConnected = false;
  let emoteTimer = 0;
  let vsTimer = 0;

  const $ = (id) => document.getElementById(id);

  function shortNick(n, fallback) {
    const clean = String(n || "").trim();
    if (!clean) return fallback;
    return clean.length > 12 ? clean.slice(0, 11) + "…" : clean;
  }

  function getNetInfo() {
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return { type: "unknown", eff: "4g", downlink: 0 };
    return {
      type: String(c.type || "unknown").toLowerCase(),
      eff: String(c.effectiveType || "4g").toLowerCase(),
      downlink: Number(c.downlink || 0),
    };
  }

  function pickInitialAutoTier() {
    const n = getNetInfo();
    if (n.type === "wifi" || n.type === "ethernet") return 3;
    if (n.eff === "3g" || n.eff === "2g" || n.eff === "slow-2g") return 1;
    return 2;
  }

  function getEffectiveProfile() {
    if (streamQuality === "auto") {
      return AUTO_TIERS[Math.max(0, Math.min(AUTO_TIERS.length - 1, autoTier))];
    }
    return QUALITY_PROFILES[streamQuality] || QUALITY_PROFILES.std;
  }

  function setStatus(text, isError = false) {
    const el = $("sf-net-status");
    if (el) {
      el.textContent = text;
      el.classList.toggle("err", Boolean(isError));
    }
  }

  function u8ToBase64(u8) {
    let bin = "";
    const step = 0x4000;
    for (let i = 0; i < u8.length; i += step) {
      bin += String.fromCharCode.apply(null, u8.subarray(i, i + step));
    }
    return btoa(bin);
  }

  function base64ToU8(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Probe WebCodecs support once at boot
  async function probeWebCodecs() {
    if (!window.isSecureContext || typeof VideoDecoder !== "function" || typeof VideoEncoder !== "function") {
      myWcSupportedCodecs = [];
      return;
    }
    const candidates = IS_APPLE ? ["avc1.42001f", "vp8"] : ["vp8", "avc1.42001f"];
    const ok = [];
    for (const codec of candidates) {
      try {
        const isAvc = codec.startsWith("avc1");
        const dec = await VideoDecoder.isConfigSupported({ codec });
        const encCfg = {
          codec,
          width: 640,
          height: 480,
          bitrate: 1_200_000,
          framerate: 24,
          latencyMode: "realtime",
        };
        if (isAvc) encCfg.avc = { format: "annexb" };
        const enc = await VideoEncoder.isConfigSupported(encCfg);
        if (dec?.supported && enc?.supported) ok.push(codec);
      } catch (_) {}
    }
    myWcSupportedCodecs = ok;
  }

  // Probe WebP canvas encoding support for LAN Hotspot mode
  try {
    const tc = document.createElement("canvas");
    tc.width = 4; tc.height = 4;
    lanCanWebp = tc.toDataURL("image/webp").startsWith("data:image/webp");
  } catch (_) {
    lanCanWebp = false;
  }

  // -------------------------------------------------------------------------
  // HUD, Diagnostics, VS Banner, Emotes & Party Roster
  // -------------------------------------------------------------------------
  function showVsBanner(p1Name, p2Name) {
    const el = $("sf-vs-banner");
    const n1 = $("sf-vs-p1");
    const n2 = $("sf-vs-p2");
    if (!el || !n1 || !n2) return;
    n1.textContent = shortNick(p1Name, "ИГРОК 1").toUpperCase();
    n2.textContent = shortNick(p2Name, "ИГРОК 2").toUpperCase();
    el.hidden = false;
    window.sfSfx?.vs?.();
    if (vsTimer) window.clearTimeout(vsTimer);
    vsTimer = window.setTimeout(() => { el.hidden = true; }, 1900);
  }

  function showEmoteToast(senderNick, emoteKey) {
    const txt = EMOTES[emoteKey];
    if (!txt) return;
    const el = $("sf-emote-toast");
    if (!el) return;
    el.textContent = `${shortNick(senderNick, "ИГРОК")}: ${txt}`;
    el.hidden = false;
    window.sfSfx?.emote?.();
    if (emoteTimer) window.clearTimeout(emoteTimer);
    emoteTimer = window.setTimeout(() => { el.hidden = true; }, 2200);
  }

  function renderDiagnostics() {
    const diagEl = $("sf-net-diag");
    const tipEl = $("sf-net-tip");
    const swapBtn = $("sf-btn-swap-host");
    const activeOnline = (role === "host" && hostPeers.size > 0) || (role === "guest" && peerConnected);

    if (swapBtn) {
      swapBtn.hidden = !(transport === "rtc" && activeOnline && (role === "host" ? Boolean(activeP2Id) : guestSubRole === "player2"));
    }

    if (!diagEl || !tipEl) return;
    if (!activeOnline) {
      diagEl.hidden = true;
      tipEl.hidden = true;
      return;
    }

    const rtt = role === "host"
      ? ((activeP2Id && hostPeers.get(activeP2Id)?.rtt) || liveDiag.rtt || 0)
      : lastRttMs;
    let linkLabel = "⚡ НАПРЯМУЮ (P2P)";
    let cls = "sf-net-diag";
    if (transport === "lan" || liveDiag.linkType === "lan") {
      linkLabel = "📡 РЯДОМ (WI-FI / МОДЕМ)";
    } else if (liveDiag.linkType === "ipv6") {
      linkLabel = "⚡ НАПРЯМУЮ (IPv6)";
    } else if (liveDiag.linkType === "relay") {
      linkLabel = "🌐 ЧЕРЕЗ СЕРВЕР (4G NAT)";
      cls = rtt > 150 || liveDiag.loss > 0.03 ? "sf-net-diag bad" : "sf-net-diag warn";
    } else if (rtt > 130 || liveDiag.loss > 0.03) {
      cls = "sf-net-diag warn";
    }

    const decTag = liveDiag.decoder === "webcodecs" ? " · ⚡Быстрый" : (liveDiag.decoder === "lan" ? " · Пиксель" : "");
    const resTag = liveDiag.h ? ` · ${liveDiag.h}p` : "";
    const fpsTag = liveDiag.fps ? ` · ${liveDiag.fps} FPS` : "";
    const rttTag = rtt ? ` · ${rtt}мс` : "";
    diagEl.className = cls;
    diagEl.textContent = `${linkLabel}${rttTag}${resTag}${fpsTag}${decTag}`;
    diagEl.hidden = false;

    // Smart advice banner
    let tip = "";
    if (transport === "rtc") {
      const myNet = getNetInfo();
      const guestIsWifi = liveDiag.guestNet && (liveDiag.guestNet.type === "wifi" || liveDiag.guestNet.type === "ethernet");
      const hostIsCell = myNet.type === "cellular" || myNet.type === "unknown";
      if (role === "host" && hostIsCell && guestIsWifi) {
        tip = "💡 У Игрока 2 есть Wi-Fi — нажмите «⇄ СМЕНИТЬ ХОСТА», чтобы картинка и отклик стали заметно лучше!";
      } else if (liveDiag.linkType === "relay") {
        tip = "💡 Связь идёт через сервер (мобильный 4G). Если вы сидите рядом — откройте вкладку «РЯДОМ 📡» через точку доступа: будет 1–5 мс и идеальная чёткость!";
      } else if (rtt > 140 || liveDiag.loss > 0.03) {
        tip = "💡 Высокая задержка или потери сети. Если вы рядом — перейдите на «РЯДОМ 📡» (через точку доступа), или переключите качество на «4G».";
      }
    }
    tipEl.textContent = tip;
    tipEl.hidden = !tip;
  }

  function updateHud() {
    const hud = $("sf-online-hud");
    const active = (role === "host" && hostPeers.size > 0) || (role === "guest" && peerConnected);
    if (hud) hud.hidden = !active;

    const p1El = $("sf-hud-p1");
    const p2El = $("sf-hud-p2");
    const s1El = $("sf-score-p1");
    const s2El = $("sf-score-p2");
    const resetEl = $("sf-score-reset");
    const sigEl = $("sf-hud-sig");
    const micBtn = $("sf-btn-mic");

    const p2Peer = activeP2Id ? hostPeers.get(activeP2Id) : null;
    const p1Name = role === "host" ? shortNick(myNick, "P1") : shortNick(guestHostNick, "P1");
    const p2Name = role === "host"
      ? shortNick(p2Peer?.nick, "P2")
      : (guestSubRole === "player2" ? shortNick(myNick, "P2") : "P2");

    if (p1El) p1El.textContent = p1Name;
    if (p2El) p2El.textContent = p2Name;
    if (s1El) { s1El.textContent = String(scoreP1); s1El.disabled = role !== "host"; }
    if (s2El) { s2El.textContent = String(scoreP2); s2El.disabled = role !== "host"; }
    if (resetEl) resetEl.hidden = role !== "host";

    if (sigEl) {
      const rtt = role === "host" ? (p2Peer?.rtt || liveDiag.rtt || 0) : lastRttMs;
      const prefix = transport === "lan" ? "📡" : (liveDiag.linkType === "relay" ? "🌐" : "⚡");
      if (role === "guest" && guestSubRole === "spectator") {
        sigEl.textContent = `👁${rtt ? ` ${rtt}мс` : ""}`;
        sigEl.className = "sf-hud-sig";
      } else if (rtt > 0) {
        sigEl.textContent = `${prefix} ${rtt}мс`;
        sigEl.className = "sf-hud-sig" + (rtt > 150 ? " bad" : rtt > 80 ? " warn" : "");
      } else {
        sigEl.textContent = `${prefix} ONLINE`;
        sigEl.className = "sf-hud-sig";
      }
    }

    if (micBtn) {
      micBtn.hidden = transport === "lan";
      micBtn.classList.toggle("mic-on", micEnabled);
      micBtn.classList.toggle("mic-muted", !micEnabled);
    }
    renderDiagnostics();
  }

  function renderPartyList() {
    const box = $("sf-party-box");
    const list = $("sf-party-list");
    if (!box || !list) return;
    if (role !== "host" || transport !== "rtc") {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    list.replaceChildren();

    const makeRow = (title, sub, actionLabel, onAction) => {
      const row = document.createElement("div");
      row.className = "sf-list-item";
      const meta = document.createElement("div");
      meta.className = "sf-list-item-meta";
      const t = document.createElement("strong");
      t.textContent = title;
      const s = document.createElement("span");
      s.className = "sf-list-item-sub";
      s.textContent = sub;
      meta.append(t, s);
      row.append(meta);
      if (actionLabel && onAction) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sf-mini-pill active";
        btn.textContent = actionLabel;
        btn.addEventListener("click", onAction);
        row.append(btn);
      }
      list.append(row);
    };

    makeRow(`★ ${shortNick(myNick, "ВЫ")} (ХОСТ)`, "ИГРОК 1", null, null);
    if (hostPeers.size === 0) {
      const empty = document.createElement("div");
      empty.className = "sf-empty-note";
      empty.textContent = "Ждём подключения Игрока 2…";
      list.append(empty);
      return;
    }
    for (const p of hostPeers.values()) {
      const isP2 = p.id === activeP2Id;
      const sub = (isP2 ? "ИГРОК 2" : "ЗРИТЕЛЬ") + (p.rtt ? ` · ${p.rtt}мс` : "");
      makeRow(
        shortNick(p.nick, isP2 ? "ИГРОК 2" : "ЗРИТЕЛЬ"),
        sub,
        isP2 ? null : "⇄ ДАТЬ ХОД",
        isP2 ? null : () => promoteSpectatorToP2(p.id)
      );
    }
  }

  function updateQualityDesc() {
    const descEl = $("sf-qual-desc");
    const prof = QUALITY_PROFILES[streamQuality] || QUALITY_PROFILES.auto;
    if (descEl) descEl.textContent = prof.desc;
    document.querySelectorAll("[data-qual]").forEach((b) => {
      b.classList.toggle("active", b.dataset.qual === streamQuality);
    });
  }

  function updatePill() {
    const pill = $("sf-btn-online");
    if (pill) {
      if (role === "host") {
        const p2 = activeP2Id ? hostPeers.get(activeP2Id) : null;
        if (transport === "lan") {
          pill.textContent = hostPeers.size > 0
            ? `📡 LAN${p2?.rtt ? ` · ${p2.rtt}мс` : ` (${hostPeers.size})`}`
            : `📡 LAN`;
        } else {
          pill.textContent = hostPeers.size > 0
            ? `🟢 ${roomCode}${p2?.rtt ? ` · ${p2.rtt}мс` : ""}`
            : `🟡 ${roomCode}`;
        }
        pill.classList.add("online-active");
      } else if (role === "guest") {
        const tag = transport === "lan" ? "📡 LAN" : (guestSubRole === "spectator" ? "ЗРИТ." : "P2");
        pill.textContent = peerConnected
          ? `🟢 ${tag}${lastRttMs ? ` · ${lastRttMs}мс` : ""}`
          : `🟡 ${roomCode || "LAN"}…`;
        pill.classList.add("online-active");
      } else {
        pill.textContent = "ОНЛАЙН";
        pill.classList.remove("online-active");
      }
    }

    const activeBox = $("sf-online-active-box");
    const chooseBox = $("sf-online-choose-box");
    if (activeBox && chooseBox) {
      const inRtc = role !== "none" && transport === "rtc";
      activeBox.hidden = !inRtc;
      chooseBox.hidden = inRtc;
    }
    const liveQual = $("sf-host-live-qual");
    if (liveQual) liveQual.hidden = !(role === "host" && transport === "rtc");

    const bigCode = $("sf-room-code-big");
    if (bigCode) bigCode.textContent = roomCode || "----";

    const roleHint = $("sf-room-role-hint");
    if (roleHint) {
      if (role === "host") {
        roleHint.textContent = hostPeers.size > 0
          ? `Подключено: ${hostPeers.size}. Закройте окно и выберите «2 ИГРОКА» в меню игры!`
          : "Отправьте ссылку или 4-значный код другу. Как только он войдёт, откройте «2 ИГРОКА».";
      } else if (role === "guest") {
        roleHint.textContent = peerConnected
          ? (guestSubRole === "spectator"
              ? "Вы смотрите бой как Зритель. Хост может передать вам ход в 1 клик!"
              : "Вы подключены как Игрок 2! Закройте окно и играйте.")
          : "Подключаемся к комнате хоста…";
      }
    }

    // LAN host UI state
    const lanIdle = $("sf-lan-host-idle");
    const lanAct = $("sf-lan-host-active");
    if (lanIdle && lanAct) {
      const isLanHost = role === "host" && transport === "lan";
      lanIdle.hidden = isLanHost;
      lanAct.hidden = !isLanHost;
      if (isLanHost) {
        const pEl = $("sf-lan-peers");
        if (pEl) {
          pEl.textContent = hostPeers.size > 0
            ? `Подключено гостей: ${hostPeers.size} (закройте окно и выберите «2 ИГРОКА»!)`
            : "Ждём подключения друга по QR-коду или через вкладку «РЯДОМ»…";
        }
      }
    }

    updateQualityDesc();
    renderPartyList();
    updateHud();
    window.sfControls?.refreshUi?.();
  }

  // -------------------------------------------------------------------------
  // Unified 24 FPS Synced Host Capture Pipeline (WebRTC + WebCodecs + LAN!)
  // -------------------------------------------------------------------------
  function stopCapturePipeline() {
    if (captureRafId) {
      window.cancelAnimationFrame(captureRafId);
      captureRafId = 0;
    }
    closeWcEncoder();
    if (streamTrack) {
      try { streamTrack.stop(); } catch (_) {}
      streamTrack = null;
    }
    streamMedia = null;
    useManualRequestFrame = false;
    window.__sfSetPcmAudioTap?.(null);
  }

  function ensureStreamCanvas() {
    if (!streamCanvas) {
      streamCanvas = document.createElement("canvas");
      streamCtx = streamCanvas.getContext("2d", { alpha: false, desynchronized: true });
    }
    return streamCanvas;
  }

  function drawSourceToStreamCanvas(maxH) {
    const src = window.__sfFindCanvas?.();
    if (!src || !src.width || !src.height) return false;
    ensureStreamCanvas();
    const aspect = src.width / src.height;
    const th = Math.min(maxH, src.height);
    const eh = Math.max(240, Math.round(th) & ~1);
    const tw = Math.max(320, Math.round(eh * aspect) & ~1);
    if (streamCanvas.width !== tw || streamCanvas.height !== eh) {
      streamCanvas.width = tw;
      streamCanvas.height = eh;
    }
    if (!streamCtx) return false;
    streamCtx.imageSmoothingEnabled = false;
    try {
      streamCtx.drawImage(src, 0, 0, tw, eh);
      return true;
    } catch (_) {
      return false;
    }
  }

  function hasActiveWcPeer() {
    for (const p of hostPeers.values()) {
      if (p.wcEnabled && p.wcDc && p.wcDc.readyState === "open") return true;
    }
    return false;
  }

  function tickCaptureLoop(now) {
    captureRafId = 0;
    if (role !== "host" || hostPeers.size === 0) return;
    captureRafId = window.requestAnimationFrame(tickCaptureLoop);
    if (document.visibilityState !== "visible") return;

    const isLan = transport === "lan";
    const prof = isLan
      ? (lanQuality === "hd" ? { maxH: 600, fps: 24, bitrate: 3_000_000 } : { maxH: 480, fps: 24, bitrate: 2_000_000 })
      : getEffectiveProfile();

    const interval = Math.max(38, Math.round(1000 / prof.fps) - 2); // ~40ms for 24 FPS
    if (now - lastCaptureTs < interval) return;
    lastCaptureTs = now;

    if (!drawSourceToStreamCanvas(prof.maxH)) return;
    liveDiag.w = streamCanvas.width;
    liveDiag.h = streamCanvas.height;

    if (isLan) {
      pushLanCanvasFrame();
      return;
    }

    // WebCodecs fast-path if negotiated with any peer
    if (hasActiveWcPeer()) {
      encodeWcFrame(prof);
    }

    // Push frame to standard WebRTC track (manual requestFrame = zero duplicate frames!)
    if (useManualRequestFrame && streamTrack && typeof streamTrack.requestFrame === "function") {
      try { streamTrack.requestFrame(); } catch (_) {}
    }
  }

  function startCaptureLoop() {
    if (!captureRafId && role === "host" && hostPeers.size > 0) {
      lastCaptureTs = 0;
      captureRafId = window.requestAnimationFrame(tickCaptureLoop);
    }
  }

  function ensureHostVideoStream() {
    const prof = getEffectiveProfile();
    drawSourceToStreamCanvas(prof.maxH);
    ensureStreamCanvas();
    if (!streamMedia && typeof streamCanvas.captureStream === "function") {
      const canManual = typeof CanvasCaptureMediaStreamTrack !== "undefined"
        && typeof CanvasCaptureMediaStreamTrack.prototype.requestFrame === "function";
      streamMedia = streamCanvas.captureStream(canManual ? 0 : prof.fps);
      streamTrack = streamMedia.getVideoTracks()[0] || null;
      useManualRequestFrame = Boolean(canManual && streamTrack && typeof streamTrack.requestFrame === "function");
      if (streamTrack && "contentHint" in streamTrack) {
        try { streamTrack.contentHint = "detail"; } catch (_) {}
      }
      if (useManualRequestFrame) {
        try { streamTrack.requestFrame(); } catch (_) {}
      }
    }
    startCaptureLoop();
    return streamMedia;
  }

  // -------------------------------------------------------------------------
  // Anti-Blur WebRTC Tuning & Codec Preference
  // -------------------------------------------------------------------------
  function preferVideoCodecs(pc, remoteIsApple) {
    try {
      if (typeof RTCRtpSender === "undefined" || typeof RTCRtpSender.getCapabilities !== "function") return;
      const caps = RTCRtpSender.getCapabilities("video");
      if (!caps || !caps.codecs || !caps.codecs.length) return;
      const wantH264First = IS_APPLE || Boolean(remoteIsApple);
      const rank = (mime) => {
        const m = String(mime || "").toLowerCase();
        if (wantH264First) {
          if (m === "video/h264") return 0;
          if (m === "video/vp9") return 1;
          if (m === "video/vp8") return 2;
        } else {
          if (m === "video/vp9") return 0;
          if (m === "video/h264") return 1;
          if (m === "video/vp8") return 2;
        }
        return 5;
      };
      const sorted = caps.codecs.slice().sort((a, b) => rank(a.mimeType) - rank(b.mimeType));
      for (const tr of pc.getTransceivers()) {
        if (tr.sender?.track?.kind === "video" && typeof tr.setCodecPreferences === "function") {
          tr.setCodecPreferences(sorted);
        }
      }
    } catch (_) {}
  }

  function applyHostBitrateToAll() {
    const prof = getEffectiveProfile();
    for (const p of hostPeers.values()) {
      if (!p.pc) continue;
      const pauseVideoTrack = Boolean(p.wcConfirmed && p.wcDc?.readyState === "open");
      for (const sender of p.pc.getSenders()) {
        if (sender.track && sender.track.kind === "video") {
          try {
            const params = sender.getParameters();
            if (!params.encodings || !params.encodings.length) params.encodings = [{}];
            params.degradationPreference = "maintain-resolution";
            params.encodings[0].active = !pauseVideoTrack;
            params.encodings[0].maxBitrate = prof.bitrate;
            params.encodings[0].maxFramerate = prof.fps;
            params.encodings[0].networkPriority = "high";
            params.encodings[0].priority = "high";
            sender.setParameters(params).catch(() => {});
          } catch (_) {}
        }
      }
    }
    if (wcEncoder && wcEncoder.state === "configured") {
      try {
        const cfg = {
          codec: wcEncoderCodec,
          width: wcEncoderW,
          height: wcEncoderH,
          bitrate: prof.bitrate,
          framerate: prof.fps,
          latencyMode: "realtime",
        };
        if (wcEncoderCodec.startsWith("avc1")) cfg.avc = { format: "annexb" };
        wcEncoder.configure(cfg);
      } catch (_) {}
    }
  }

  // -------------------------------------------------------------------------
  // WebCodecs Low-Latency Fast-Path (Host Encoder + Guest Decoder)
  // -------------------------------------------------------------------------
  function closeWcEncoder() {
    if (wcEncoder) {
      try { wcEncoder.close(); } catch (_) {}
      wcEncoder = null;
      wcEncoderCodec = "";
      wcEncoderW = 0;
      wcEncoderH = 0;
    }
  }

  function ensureWcEncoder(codec, w, h, prof) {
    if (wcEncoder && wcEncoder.state === "configured"
        && wcEncoderCodec === codec && wcEncoderW === w && wcEncoderH === h) {
      return true;
    }
    closeWcEncoder();
    try {
      wcEncoderCodec = codec;
      wcEncoderW = w;
      wcEncoderH = h;
      wcFrameIdx = 0;
      wcForceKey = true;
      wcEncoder = new VideoEncoder({
        output: (chunk) => {
          const dataLen = chunk.byteLength;
          const pkt = new Uint8Array(10 + dataLen);
          const dv = new DataView(pkt.buffer);
          const isAvc = wcEncoderCodec.startsWith("avc1");
          pkt[0] = 0x57; // 'W' WebCodecs video packet
          pkt[1] = (chunk.type === "key" ? 1 : 0) | (isAvc ? 2 : 0);
          dv.setUint32(2, (chunk.timestamp >>> 0), true);
          dv.setUint16(6, wcEncoderW, true);
          dv.setUint16(8, wcEncoderH, true);
          chunk.copyTo(pkt.subarray(10));
          for (const p of hostPeers.values()) {
            if (!p.wcEnabled || !p.wcDc || p.wcDc.readyState !== "open") continue;
            if (p.wcDc.bufferedAmount > 140_000) {
              if (chunk.type !== "key") { wcForceKey = true; continue; }
            }
            try { p.wcDc.send(pkt); } catch (_) {}
          }
        },
        error: () => {
          closeWcEncoder();
          for (const p of hostPeers.values()) {
            p.wcEnabled = false;
            p.wcConfirmed = false;
            sendCtrlToPeer(p, { t: "wc_off" });
          }
          applyHostBitrateToAll();
        },
      });
      const cfg = {
        codec,
        width: w,
        height: h,
        bitrate: prof.bitrate,
        framerate: prof.fps,
        latencyMode: "realtime",
      };
      if (codec.startsWith("avc1")) cfg.avc = { format: "annexb" };
      wcEncoder.configure(cfg);
      return true;
    } catch (_) {
      closeWcEncoder();
      return false;
    }
  }

  function encodeWcFrame(prof) {
    if (!streamCanvas || !streamCanvas.width || !streamCanvas.height) return;
    let codec = "";
    for (const p of hostPeers.values()) {
      if (p.wcEnabled && p.wcCodec) { codec = p.wcCodec; break; }
    }
    if (!codec) return;
    if (!ensureWcEncoder(codec, streamCanvas.width, streamCanvas.height, prof)) return;
    if (wcEncoder.encodeQueueSize > 2) return;
    try {
      const ts = Math.round(performance.now() * 1000);
      const vf = new VideoFrame(streamCanvas, { timestamp: ts });
      const keyFrame = wcForceKey || (wcFrameIdx % 48 === 0);
      wcForceKey = false;
      wcFrameIdx++;
      wcEncoder.encode(vf, { keyFrame });
      vf.close();
    } catch (_) {
      closeWcEncoder();
    }
  }

  function closeWcDecoder() {
    if (wcGuestFallbackTimer) { window.clearTimeout(wcGuestFallbackTimer); wcGuestFallbackTimer = 0; }
    if (wcDecoder) {
      try { wcDecoder.close(); } catch (_) {}
      wcDecoder = null;
    }
    wcDecoderCodec = "";
    wcGuestActive = false;
    wcGuestHasFrame = false;
  }

  function fallbackGuestToWebRtcVideo() {
    closeWcDecoder();
    const vid = $("remote-video");
    const rcan = $("remote-canvas");
    if (rcan) rcan.hidden = true;
    if (vid && vid.srcObject) vid.hidden = false;
    liveDiag.decoder = "webrtc";
    if (guestCtrlDc?.readyState === "open") {
      try { guestCtrlDc.send(JSON.stringify({ t: "wc_fail" })); } catch (_) {}
    }
    renderDiagnostics();
  }

  function handleGuestWcPacket(buf) {
    if (!(buf instanceof ArrayBuffer) || buf.byteLength < 12) return;
    const u8 = new Uint8Array(buf);
    if (u8[0] !== 0x57 || !optWebCodecs) return;
    const isKey = (u8[1] & 1) === 1;
    const pktCodec = (u8[1] & 2) ? "avc1.42001f" : "vp8";
    if (!wcDecoderCodec) {
      wcDecoderCodec = pktCodec;
      wcGuestActive = true;
    }
    if (!wcGuestActive || !wcDecoderCodec) return;
    const dv = new DataView(buf);
    const ts = dv.getUint32(2, true);
    const w = dv.getUint16(6, true);
    const h = dv.getUint16(8, true);

    if (!wcDecoder) {
      if (!isKey) {
        if (guestCtrlDc?.readyState === "open") {
          try { guestCtrlDc.send(JSON.stringify({ t: "wc_key" })); } catch (_) {}
        }
        return;
      }
      try {
        wcDecoder = new VideoDecoder({
          output: (frame) => {
            const rcan = $("remote-canvas");
            const vid = $("remote-video");
            const wrap = $("remote-video-wrap");
            if (rcan && wrap) {
              const fw = frame.displayWidth || w || 640;
              const fh = frame.displayHeight || h || 480;
              if (rcan.width !== fw || rcan.height !== fh) {
                rcan.width = fw;
                rcan.height = fh;
              }
              const rctx = rcan.getContext("2d", { alpha: false, desynchronized: true });
              if (rctx) {
                rctx.imageSmoothingEnabled = false;
                rctx.drawImage(frame, 0, 0, fw, fh);
              }
              wrap.hidden = false;
              rcan.hidden = false;
              if (vid) vid.hidden = true;
              if (!wcGuestHasFrame) {
                wcGuestHasFrame = true;
                if (wcGuestFallbackTimer) { window.clearTimeout(wcGuestFallbackTimer); wcGuestFallbackTimer = 0; }
                liveDiag.decoder = "webcodecs";
                if (guestCtrlDc?.readyState === "open") {
                  try { guestCtrlDc.send(JSON.stringify({ t: "wc_ok" })); } catch (_) {}
                }
                renderDiagnostics();
              }
            }
            frame.close();
          },
          error: () => fallbackGuestToWebRtcVideo(),
        });
        wcDecoder.configure({
          codec: wcDecoderCodec,
          optimizeForLatency: true,
        });
      } catch (_) {
        fallbackGuestToWebRtcVideo();
        return;
      }
    }

    if (wcDecoder.state !== "configured") return;
    if (wcDecoder.decodeQueueSize > 3 && !isKey) return;
    try {
      const chunk = new EncodedVideoChunk({
        type: isKey ? "key" : "delta",
        timestamp: ts,
        data: u8.subarray(10),
      });
      wcDecoder.decode(chunk);
    } catch (_) {
      if (guestCtrlDc?.readyState === "open") {
        try { guestCtrlDc.send(JSON.stringify({ t: "wc_key" })); } catch (_) {}
      }
    }
  }

  // -------------------------------------------------------------------------
  // Smart Adaptive Telemetry Monitor (Host WebRTC)
  // -------------------------------------------------------------------------
  function startAdaptiveStatsMonitor() {
    if (statsTimer) window.clearInterval(statsTimer);
    statsTimer = window.setInterval(async () => {
      if (role !== "host" || transport !== "rtc" || hostPeers.size === 0) return;
      let worstLoss = 0;
      let worstRtt = 0;
      let linkType = "direct";
      let realFps = getEffectiveProfile().fps;
      let limitReason = "none";
      let anyRelay = false;
      let anyIpv6 = false;
      let anyLan = false;

      for (const p of hostPeers.values()) {
        if (!p.pc || p.pc.connectionState !== "connected") continue;
        try {
          const stats = await p.pc.getStats();
          const locals = new Map();
          const remotes = new Map();
          const pairs = new Map();
          let selectedPairId = "";
          stats.forEach((s) => {
            if (s.type === "local-candidate") locals.set(s.id, s);
            else if (s.type === "remote-candidate") remotes.set(s.id, s);
            else if (s.type === "candidate-pair") pairs.set(s.id, s);
            else if (s.type === "transport" && s.selectedCandidatePairId) selectedPairId = s.selectedCandidatePairId;
          });
          let activePair = selectedPairId ? pairs.get(selectedPairId) : null;
          if (!activePair) {
            for (const pair of pairs.values()) {
              if (pair.nominated && pair.state === "succeeded") { activePair = pair; break; }
            }
          }
          if (activePair) {
            if (typeof activePair.currentRoundTripTime === "number") {
              const ms = Math.round(activePair.currentRoundTripTime * 1000);
              worstRtt = Math.max(worstRtt, ms);
              if (ms > 0) p.rtt = ms;
            }
            const lc = locals.get(activePair.localCandidateId);
            const rc = remotes.get(activePair.remoteCandidateId);
            const lt = lc?.candidateType || "";
            const rt = rc?.candidateType || "";
            if (lt === "relay" || rt === "relay") anyRelay = true;
            else if (lt === "host" && rt === "host") anyLan = true;
            const addr = String(lc?.address || lc?.ip || rc?.address || rc?.ip || "");
            if (addr.includes(":") && lt !== "relay") anyIpv6 = true;
          }
          stats.forEach((s) => {
            if (s.type === "remote-inbound-rtp" && s.kind === "video") {
              if (typeof s.fractionLost === "number") worstLoss = Math.max(worstLoss, s.fractionLost);
              if (typeof s.roundTripTime === "number" && !activePair) {
                worstRtt = Math.max(worstRtt, Math.round(s.roundTripTime * 1000));
              }
            } else if (s.type === "outbound-rtp" && s.kind === "video") {
              if (typeof s.framesPerSecond === "number" && s.framesPerSecond > 0) {
                realFps = Math.round(s.framesPerSecond);
              }
              if (s.qualityLimitationReason && s.qualityLimitationReason !== "none") {
                limitReason = s.qualityLimitationReason;
              }
            }
          });
        } catch (_) {}
      }

      if (anyRelay) linkType = "relay";
      else if (anyLan) linkType = "lan";
      else if (anyIpv6) linkType = "ipv6";
      else linkType = "direct";

      liveDiag.linkType = linkType;
      liveDiag.rtt = worstRtt;
      liveDiag.loss = worstLoss;
      liveDiag.fps = realFps;
      liveDiag.limitReason = limitReason;
      liveDiag.decoder = hasActiveWcPeer() ? "webcodecs" : "webrtc";

      // Smart AUTO tier adjustment with hysteresis (never kneecaps clarity on a single blip!)
      if (streamQuality === "auto") {
        const congested = worstLoss > 0.045 || worstRtt > 220 || (limitReason === "bandwidth" && worstRtt > 140);
        const severe = worstLoss > 0.09 && worstRtt > 260;
        const clean = worstLoss < 0.012 && (worstRtt === 0 || worstRtt < 110) && limitReason === "none";

        if (severe && autoTier > 0) {
          autoTier--;
          autoBadStreak = 0;
          autoGoodStreak = 0;
          applyHostBitrateToAll();
        } else if (congested) {
          autoBadStreak++;
          autoGoodStreak = 0;
          if (autoBadStreak >= 2 && autoTier > 0) {
            autoTier--;
            autoBadStreak = 0;
            applyHostBitrateToAll();
          }
        } else if (clean) {
          autoGoodStreak++;
          autoBadStreak = 0;
          const cap = anyRelay ? 2 : 3;
          if (autoGoodStreak >= 3 && autoTier < cap) {
            autoTier++;
            autoGoodStreak = 0;
            applyHostBitrateToAll();
          }
        }
      }

      const prof = getEffectiveProfile();
      broadcastCtrlAll({
        t: "net",
        link: linkType,
        fps: liveDiag.fps || prof.fps,
        h: liveDiag.h || prof.maxH,
        rtt: worstRtt,
        loss: Math.round(worstLoss * 1000) / 1000,
        dec: liveDiag.decoder,
      });
      updateHud();
    }, 2200);
  }

  function applyGuestJitterTarget(rttMs, loss) {
    const rec = guestVideoReceiver;
    if (!rec) return;
    // Adaptive micro-buffer: crisp 15ms on LAN/fast Wi-Fi, smooth 35-65ms on choppy 4G
    let sec = 0.025;
    if (rttMs > 130 || loss > 0.025 || liveDiag.linkType === "relay") sec = 0.06;
    else if (rttMs > 60 || loss > 0.01) sec = 0.038;
    else if (rttMs > 0 && rttMs <= 40) sec = 0.015;
    try {
      if ("playoutDelayHint" in rec) rec.playoutDelayHint = sec;
      if ("jitterBufferTarget" in rec) rec.jitterBufferTarget = Math.round(sec * 1000);
    } catch (_) {}
  }

  // -------------------------------------------------------------------------
  // Voice Chat (Optional Toggleable Mic over WebRTC)
  // -------------------------------------------------------------------------
  async function toggleMic() {
    window.LavkaHapticBridge?.tick?.();
    window.sfSfx?.toggle?.();
    if (transport === "lan") {
      setStatus("В локальном Wi-Fi режиме голосовой чат не нужен — вы же рядом!");
      return;
    }
    if (!micStream) {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("Микрофон не поддерживается на этом устройстве.", true);
        return;
      }
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false,
        });
        micEnabled = true;
        const track = micStream.getAudioTracks()[0];
        if (role === "host") {
          for (const p of hostPeers.values()) {
            if (p.pc && track) {
              p.pc.addTrack(track, micStream);
              await renegotiateHostPeer(p);
            }
          }
        } else if (role === "guest" && guestPc && track) {
          guestPc.addTrack(track, micStream);
          const offer = await guestPc.createOffer();
          await guestPc.setLocalDescription(offer);
          broadcastRoom({ type: "reoffer", sdp: offer });
        }
      } catch (_) {
        micEnabled = false;
        setStatus("Нет разрешения на микрофон.", true);
      }
    } else {
      micEnabled = !micEnabled;
      micStream.getAudioTracks().forEach((t) => { t.enabled = micEnabled; });
    }
    updateHud();
  }

  function stopMic() {
    micEnabled = false;
    if (micStream) {
      micStream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
      micStream = null;
    }
  }

  function attachVoicePlayback(stream, existingEl) {
    let el = existingEl;
    if (!el) {
      el = document.createElement("audio");
      el.autoplay = true;
      el.playsInline = true;
      el.hidden = true;
      document.body.appendChild(el);
    }
    el.srcObject = stream;
    el.play().catch(() => {});
    return el;
  }

  // -------------------------------------------------------------------------
  // Supabase Realtime Room Channel
  // -------------------------------------------------------------------------
  function wsSend(sock, topic, event, payload) {
    if (!sock || sock.readyState !== WebSocket.OPEN) return;
    sock.send(JSON.stringify({ topic, event, payload, ref: String(wsRef++) }));
  }

  function broadcastRoom(payload) {
    if (!roomCode) return;
    wsSend(ws, `realtime:sf-room-${roomCode}`, "broadcast", {
      type: "broadcast",
      event: "sig",
      payload: Object.assign({ from: myClientId }, payload),
    });
  }

  function connectSignaling(code, onJoined) {
    closeSignaling();
    roomCode = code;
    sigAttempt = 0;
    const topic = `realtime:sf-room-${code}`;

    function openSocket() {
      if (!roomCode || role === "none") return;
      sigAttempt++;
      setStatus(sigAttempt > 1 ? `Повторное подключение (${sigAttempt})…` : "Подключаемся к серверу комнат…");
      let joinedOk = false;
      const sock = new WebSocket(SUPABASE_WS);
      ws = sock;

      const joinTimeout = window.setTimeout(() => {
        if (!joinedOk && ws === sock && role !== "none") {
          try { sock.close(); } catch (_) {}
          if (sigAttempt < 5) {
            sigRetryTimer = window.setTimeout(openSocket, 750 * sigAttempt);
          } else {
            setStatus("Сервер комнат не отвечает. Проверьте интернет или используйте вкладку «РЯДОМ 📡».", true);
          }
        }
      }, 4500);

      sock.onopen = () => {
        if (ws !== sock) return;
        wsSend(sock, topic, "phx_join", {
          config: { broadcast: { self: false, ack: false }, presence: { key: myClientId } },
        });
        if (hbTimer) window.clearInterval(hbTimer);
        hbTimer = window.setInterval(() => wsSend(sock, "phoenix", "heartbeat", {}), 18000);
      };

      sock.onmessage = (evt) => {
        if (ws !== sock) return;
        let msg;
        try { msg = JSON.parse(evt.data); } catch (_) { return; }
        if (msg.event === "phx_reply" && msg.topic === topic) {
          window.clearTimeout(joinTimeout);
          if (msg.payload?.status === "ok") {
            joinedOk = true;
            onJoined();
          } else {
            setStatus("Не удалось войти в комнату. Проверьте интернет.", true);
          }
          return;
        }
        if (msg.event === "broadcast" && msg.payload?.event === "sig") {
          const data = msg.payload.payload;
          if (!data || data.from === myClientId) return;
          if (data.to && data.to !== myClientId) return;
          handleSignal(data).catch((e) => console.error("[sf-online] signal err", e));
        }
      };

      sock.onerror = () => {
        if (ws !== sock) return;
        if (!joinedOk && sigAttempt < 5) {
          window.clearTimeout(joinTimeout);
          try { sock.close(); } catch (_) {}
          sigRetryTimer = window.setTimeout(openSocket, 850);
        } else if (!joinedOk) {
          setStatus("Ошибка связи с сервером комнат. Проверьте интернет.", true);
        }
      };

      sock.onclose = () => {
        if (ws === sock && hbTimer) { window.clearInterval(hbTimer); hbTimer = 0; }
      };
    }

    openSocket();
  }

  // Batch outgoing ICE candidates (60ms) so mobile 4G & Supabase Realtime never throttle bursts
  const outIceQueues = new Map();
  let outIceTimer = 0;

  function queueOutIce(toPeerId, candJson) {
    const key = toPeerId || "*";
    let list = outIceQueues.get(key);
    if (!list) { list = []; outIceQueues.set(key, list); }
    list.push(candJson);
    if (!outIceTimer) {
      outIceTimer = window.setTimeout(flushOutIce, 60);
    }
  }

  function flushOutIce() {
    outIceTimer = 0;
    for (const [key, list] of outIceQueues.entries()) {
      if (!list.length) continue;
      const payload = { type: "ice_batch", candidates: list };
      if (key !== "*") payload.to = key;
      broadcastRoom(payload);
    }
    outIceQueues.clear();
  }

  function clearOutIce() {
    if (outIceTimer) { window.clearTimeout(outIceTimer); outIceTimer = 0; }
    outIceQueues.clear();
  }

  function closeSignaling() {
    clearOutIce();
    if (sigRetryTimer) { window.clearTimeout(sigRetryTimer); sigRetryTimer = 0; }
    if (hbTimer) { window.clearInterval(hbTimer); hbTimer = 0; }
    if (ws) {
      const prev = ws;
      ws = null;
      try { prev.close(); } catch (_) {}
    }
  }

  // -------------------------------------------------------------------------
  // Open Lobby & Friend Invites Channel
  // -------------------------------------------------------------------------
  function ensureLobbyConnected() {
    if (lobbyWs && (lobbyWs.readyState === WebSocket.OPEN || lobbyWs.readyState === WebSocket.CONNECTING)) return;
    const topic = "realtime:sf-lobby";
    const sock = new WebSocket(SUPABASE_WS);
    lobbyWs = sock;

    sock.onopen = () => {
      if (lobbyWs !== sock) return;
      wsSend(sock, topic, "phx_join", { config: { broadcast: { self: false, ack: false } } });
      if (lobbyHb) window.clearInterval(lobbyHb);
      lobbyHb = window.setInterval(() => wsSend(sock, "phoenix", "heartbeat", {}), 22000);
    };

    sock.onmessage = (evt) => {
      if (lobbyWs !== sock) return;
      let msg;
      try { msg = JSON.parse(evt.data); } catch (_) { return; }
      if (msg.event === "phx_reply" && msg.topic === topic && msg.payload?.status === "ok") {
        lobbyReady = true;
        wsSend(sock, topic, "broadcast", { type: "broadcast", event: "lobby", payload: { type: "who", from: myClientId } });
        if (role === "host" && transport === "rtc" && isPublicRoom) publishRoomAd();
        return;
      }
      if (msg.event === "broadcast" && msg.payload?.event === "lobby") {
        const d = msg.payload.payload;
        if (!d || d.from === myClientId) return;
        if (d.type === "who" && role === "host" && transport === "rtc" && isPublicRoom) {
          publishRoomAd();
        } else if (d.type === "room_ad" && /^\d{4}$/.test(String(d.code || ""))) {
          const code = String(d.code);
          const now = Date.now();
          for (const [k, v] of openRooms.entries()) if (now - v.ts > 16000) openRooms.delete(k);
          if (openRooms.size < 50 || openRooms.has(code)) {
            openRooms.set(code, Object.assign({}, d, { code, ts: now }));
            renderLobbyList();
          }
        } else if (d.type === "room_gone" && /^\d{4}$/.test(String(d.code || ""))) {
          openRooms.delete(String(d.code));
          renderLobbyList();
        } else if (d.type === "invite" && /^\d{4}$/.test(String(d.code || ""))) {
          const matchId = myPlayerId && d.toId && String(d.toId) === String(myPlayerId);
          const matchNick = myNick && d.toNick && myNick.toLowerCase() === String(d.toNick).toLowerCase();
          if (matchId || matchNick) showIncomingInvite(d);
        }
      }
    };

    sock.onclose = () => {
      if (lobbyWs === sock) {
        lobbyReady = false;
        if (lobbyHb) { window.clearInterval(lobbyHb); lobbyHb = 0; }
      }
    };
  }

  function publishRoomAd() {
    if (!lobbyReady || role !== "host" || transport !== "rtc" || !isPublicRoom || !roomCode) return;
    wsSend(lobbyWs, "realtime:sf-lobby", "broadcast", {
      type: "broadcast",
      event: "lobby",
      payload: {
        type: "room_ad",
        from: myClientId,
        code: roomCode,
        hostNick: shortNick(myNick, "ИГРОК 1"),
        mode: hostModeLabel,
        players: 1 + hostPeers.size,
        maxPlayers: 4,
      },
    });
  }

  function unpublishRoomAd() {
    if (!lobbyReady || !roomCode) return;
    wsSend(lobbyWs, "realtime:sf-lobby", "broadcast", {
      type: "broadcast",
      event: "lobby",
      payload: { type: "room_gone", from: myClientId, code: roomCode },
    });
  }

  function renderLobbyList() {
    const now = Date.now();
    for (const [k, v] of openRooms.entries()) {
      if (now - v.ts > 16000) openRooms.delete(k);
    }
    const cnt = $("sf-lobby-count");
    if (cnt) cnt.textContent = String(openRooms.size);
    const list = $("sf-lobby-list");
    if (!list) return;
    list.replaceChildren();
    if (openRooms.size === 0) {
      const empty = document.createElement("div");
      empty.className = "sf-empty-note";
      empty.textContent = "Пока нет открытых комнат. Создайте свою — и она появится здесь!";
      list.append(empty);
      return;
    }
    for (const r of openRooms.values()) {
      const row = document.createElement("div");
      row.className = "sf-list-item";
      const meta = document.createElement("div");
      meta.className = "sf-list-item-meta";
      const t = document.createElement("strong");
      t.textContent = `${r.hostNick} · ${r.mode || "БОЙ VS"}`;
      const s = document.createElement("span");
      s.className = "sf-list-item-sub";
      s.textContent = `Код ${r.code} · Участников: ${r.players || 1}/${r.maxPlayers || 4}`;
      meta.append(t, s);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sf-cta";
      btn.style.padding = "5px 10px";
      btn.textContent = (r.players >= 2) ? "👁 СМОТРЕТЬ" : "▶ ВОЙТИ";
      btn.addEventListener("click", () => {
        window.sfSfx?.confirm?.();
        switchOnlineTab("room");
        startGuest(r.code);
      });
      row.append(meta, btn);
      list.append(row);
    }
  }

  function renderFriendsList() {
    const list = $("sf-friends-list");
    if (!list) return;
    list.replaceChildren();
    if (!lavkaFriends.length) {
      const empty = document.createElement("div");
      empty.className = "sf-empty-note";
      empty.textContent = window.LavkaProfileBridge
        ? "Пока нет друзей в «Лавке Левши». Добавьте друзей в Лавке или отправьте ссылку-приглашение!"
        : "Список друзей доступен в Android-приложении с профилем «Лавки Левши». В браузере используйте «Ссылка»!";
      list.append(empty);
      return;
    }
    lavkaFriends.forEach((f) => {
      const row = document.createElement("div");
      row.className = "sf-list-item";
      const meta = document.createElement("div");
      meta.className = "sf-list-item-meta";
      const t = document.createElement("strong");
      t.textContent = f.nick || "Игрок";
      const s = document.createElement("span");
      s.className = "sf-list-item-sub";
      s.textContent = f.playing ? `в игре: ${f.playing}` : (f.online ? "● в сети" : "офлайн");
      if (f.online) s.style.color = "#6bff97";
      meta.append(t, s);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sf-cta";
      btn.style.padding = "5px 10px";
      btn.textContent = "⚔ ЗВАТЬ";
      btn.addEventListener("click", () => {
        window.sfSfx?.confirm?.();
        inviteLavkaFriend(f, btn);
      });
      row.append(meta, btn);
      list.append(row);
    });
  }

  function inviteLavkaFriend(friend, btnEl) {
    ensureLobbyConnected();
    const sendNow = () => {
      wsSend(lobbyWs, "realtime:sf-lobby", "broadcast", {
        type: "broadcast",
        event: "lobby",
        payload: {
          type: "invite",
          from: myClientId,
          fromNick: shortNick(myNick, "ДРУГ"),
          toId: friend.id || "",
          toNick: friend.nick || "",
          code: roomCode,
          mode: hostModeLabel,
        },
      });
      if (btnEl) {
        btnEl.textContent = "ОТПРАВЛЕНО ✓";
        window.setTimeout(() => { btnEl.textContent = "⚔ ЗВАТЬ"; }, 1800);
      }
      setStatus(`Приглашение отправлено игроку ${friend.nick} (код ${roomCode})!`);
    };

    if (role !== "host" || transport !== "rtc") {
      startHost(sendNow);
    } else {
      sendNow();
    }
  }

  function showIncomingInvite(inv) {
    pendingInvite = inv;
    const toast = $("sf-invite-toast");
    const txt = $("sf-inv-text");
    if (!toast || !txt) return;
    txt.textContent = `★ ${shortNick(inv.fromNick, "ДРУГ")} ЗОВЁТ В ${inv.mode || "БОЙ"}!`;
    toast.hidden = false;
    window.sfSfx?.invite?.();
  }

  // -------------------------------------------------------------------------
  // Host Multi-Peer Management (WebRTC + LAN unified)
  // -------------------------------------------------------------------------
  function closeHostPeer(peerId) {
    const p = hostPeers.get(peerId);
    if (!p) return;
    hostPeers.delete(peerId);
    if (p.voiceEl) { try { p.voiceEl.remove(); } catch (_) {} }
    try { p.ctrlDc?.close(); } catch (_) {}
    try { p.inDc?.close(); } catch (_) {}
    try { p.wcDc?.close(); } catch (_) {}
    try { p.pc?.close(); } catch (_) {}
    if (activeP2Id === peerId) {
      window.sfControls?.releaseRemoteP2?.();
      activeP2Id = null;
      const next = hostPeers.values().next().value;
      if (next) promoteSpectatorToP2(next.id);
    }
    if (hostPeers.size === 0) {
      stopCapturePipeline();
      if (statsTimer) { window.clearInterval(statsTimer); statsTimer = 0; }
    }
    if (transport === "rtc") publishRoomAd();
    updatePill();
  }

  function closeAllHostPeers() {
    for (const id of Array.from(hostPeers.keys())) closeHostPeer(id);
    stopCapturePipeline();
    if (statsTimer) { window.clearInterval(statsTimer); statsTimer = 0; }
  }

  function sendCtrlToPeer(p, obj) {
    if (!p) return;
    if (p.isLan) {
      try { window.LavkaLanBridge?.sendHostCtrl?.(p.id, JSON.stringify(obj)); } catch (_) {}
      return;
    }
    if (p.ctrlDc && p.ctrlDc.readyState === "open") {
      try { p.ctrlDc.send(JSON.stringify(obj)); } catch (_) {}
    }
  }

  function broadcastCtrlAll(obj) {
    for (const p of hostPeers.values()) sendCtrlToPeer(p, obj);
  }

  function promoteSpectatorToP2(peerId) {
    const target = hostPeers.get(peerId);
    if (!target) return;
    if (activeP2Id && activeP2Id !== peerId) {
      const prev = hostPeers.get(activeP2Id);
      if (prev) {
        prev.role = "spectator";
        sendCtrlToPeer(prev, { t: "role", r: "spectator" });
      }
      window.sfControls?.releaseRemoteP2?.();
    }
    activeP2Id = peerId;
    target.role = "player2";
    sendCtrlToPeer(target, { t: "role", r: "player2" });
    showVsBanner(myNick, target.nick);
    broadcastCtrlAll({ t: "vs", p1: myNick, p2: target.nick });
    updatePill();
  }

  async function renegotiateHostPeer(p) {
    if (!p?.pc) return;
    try {
      const offer = await p.pc.createOffer();
      await p.pc.setLocalDescription(offer);
      broadcastRoom({ type: "reoffer", to: p.id, sdp: offer });
    } catch (_) {}
  }

  async function acceptHostPeer(peerId, peerNick, joinMeta) {
    const existing = hostPeers.get(peerId);
    if (existing) {
      const age = Date.now() - (existing.createdAt || 0);
      const st = existing.pc?.connectionState;
      if (age < 3500 && (st === "new" || st === "connecting" || st === "connected")) {
        return; // Ignore duplicate join retries while handshake is already underway
      }
      closeHostPeer(peerId);
    }
    if (hostPeers.size >= 3) {
      broadcastRoom({ type: "full", to: peerId });
      return;
    }

    const assignedRole = activeP2Id ? "spectator" : "player2";
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    // Negotiate WebCodecs if both Host and Guest support a shared codec
    let negotiatedWcCodec = "";
    if (optWebCodecs && myWcSupportedCodecs.length && Array.isArray(joinMeta?.wcCodecs)) {
      for (const c of myWcSupportedCodecs) {
        if (joinMeta.wcCodecs.includes(c)) { negotiatedWcCodec = c; break; }
      }
    }
    if (joinMeta?.net) liveDiag.guestNet = joinMeta.net;

    const p = {
      id: peerId,
      nick: peerNick || (assignedRole === "player2" ? "ИГРОК 2" : "ЗРИТЕЛЬ"),
      role: assignedRole,
      isLan: false,
      createdAt: Date.now(),
      pc,
      pendingIce: [],
      ctrlDc: null,
      inDc: null,
      wcDc: null,
      wcCodec: negotiatedWcCodec,
      wcEnabled: Boolean(negotiatedWcCodec),
      wcConfirmed: false,
      lastSeq: 0,
      rtt: 0,
      voiceEl: null,
      iceRestartTimer: 0,
    };
    hostPeers.set(peerId, p);
    if (assignedRole === "player2") activeP2Id = peerId;

    pc.onicecandidate = (e) => {
      if (e.candidate) queueOutIce(peerId, e.candidate.toJSON());
    };

    pc.ontrack = (e) => {
      if (e.track.kind === "audio") {
        const s = (e.streams && e.streams[0]) || new MediaStream([e.track]);
        p.voiceEl = attachVoicePlayback(s, p.voiceEl);
      }
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (p.iceRestartTimer) { window.clearTimeout(p.iceRestartTimer); p.iceRestartTimer = 0; }
      if (st === "connected") {
        setStatus(assignedRole === "player2" ? `${p.nick} подключён как Игрок 2!` : `${p.nick} смотрит бой (Зритель).`);
        if (assignedRole === "player2") showVsBanner(myNick, p.nick);
        applyHostBitrateToAll();
        publishRoomAd();
        updatePill();
      } else if (st === "disconnected") {
        p.iceRestartTimer = window.setTimeout(() => {
          if (p.pc && p.pc.connectionState === "disconnected") {
            try { p.pc.restartIce(); } catch (_) {}
          }
        }, 2400);
      } else if (st === "failed" || st === "closed") {
        closeHostPeer(peerId);
      }
    };

    const vStream = ensureHostVideoStream();
    if (vStream) {
      for (const track of vStream.getVideoTracks()) pc.addTrack(track, vStream);
    }
    preferVideoCodecs(pc, Boolean(joinMeta?.isApple));

    const aStream = window.__sfGetAudioStream?.();
    if (aStream) {
      for (const track of aStream.getAudioTracks()) pc.addTrack(track, aStream);
    }
    if (micStream) {
      for (const track of micStream.getAudioTracks()) pc.addTrack(track, micStream);
    }
    applyHostBitrateToAll();
    startAdaptiveStatsMonitor();

    // Channel 1: Reliable control channel
    const ctrlDc = pc.createDataChannel("sf-ctrl", { ordered: true });
    p.ctrlDc = ctrlDc;
    ctrlDc.onopen = () => {
      sendCtrlToPeer(p, {
        t: "meta",
        hostNick: myNick,
        role: p.role,
        s1: scoreP1,
        s2: scoreP2,
        wcCodec: p.wcEnabled ? p.wcCodec : "",
      });
      updatePill();
    };
    ctrlDc.onmessage = (e) => {
      let d;
      try { d = JSON.parse(e.data); } catch (_) { return; }
      if (d.t === "ping") {
        sendCtrlToPeer(p, { t: "pong", ts: d.ts });
      } else if (d.t === "rtt") {
        p.rtt = d.ms || 0;
        updatePill();
      } else if (d.t === "emote") {
        showEmoteToast(p.nick, d.k);
        for (const other of hostPeers.values()) {
          if (other.id !== p.id) sendCtrlToPeer(other, { t: "emote", nick: p.nick, k: d.k });
        }
      } else if (d.t === "in" && p.id === activeP2Id) {
        window.sfControls?.setRemoteP2?.(d.a, Boolean(d.p));
      } else if (d.t === "wc_ok") {
        p.wcConfirmed = true;
        liveDiag.decoder = "webcodecs";
        applyHostBitrateToAll();
        renderDiagnostics();
      } else if (d.t === "wc_key") {
        wcForceKey = true;
      } else if (d.t === "wc_fail") {
        p.wcEnabled = false;
        p.wcConfirmed = false;
        applyHostBitrateToAll();
        renderDiagnostics();
      } else if (d.t === "req_swap" && p.id === activeP2Id) {
        executeHostSwap();
      }
    };

    // Channel 2: Unordered zero-retransmit binary input channel
    const inDc = pc.createDataChannel("sf-in", { ordered: false, maxRetransmits: 0 });
    inDc.binaryType = "arraybuffer";
    p.inDc = inDc;
    inDc.onmessage = (e) => {
      if (p.id !== activeP2Id) return;
      if (e.data instanceof ArrayBuffer && e.data.byteLength >= 4) {
        const dv = new DataView(e.data);
        const seq = dv.getUint16(0, true);
        const mask = dv.getUint16(2, true);
        const diff = (seq - p.lastSeq) & 0xFFFF;
        if (p.lastSeq === 0 || (diff > 0 && diff < 32768) || seq === p.lastSeq) {
          p.lastSeq = seq;
          window.sfControls?.applyRemoteP2Mask?.(mask);
        }
      }
    };

    // Channel 3: Optional WebCodecs fast-path binary video channel
    if (p.wcEnabled) {
      const wcDc = pc.createDataChannel("sf-wc", { ordered: true });
      wcDc.binaryType = "arraybuffer";
      p.wcDc = wcDc;
      wcDc.onopen = () => { wcForceKey = true; };
      wcDc.onclose = () => {
        p.wcEnabled = false;
        p.wcConfirmed = false;
        applyHostBitrateToAll();
      };
    }

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    broadcastRoom({ type: "offer", to: peerId, sdp: offer, hostNick: myNick, assignedRole });
  }

  // -------------------------------------------------------------------------
  // Guest WebRTC Management (with Auto-Reconnect, Adaptive Jitter, WebCodecs)
  // -------------------------------------------------------------------------
  function closeGuestPeer() {
    if (guestHbTimer) { window.clearInterval(guestHbTimer); guestHbTimer = 0; }
    if (guestPingTimer) { window.clearInterval(guestPingTimer); guestPingTimer = 0; }
    if (guestReconnectTimer) { window.clearTimeout(guestReconnectTimer); guestReconnectTimer = 0; }
    if (guestVoiceEl) { try { guestVoiceEl.remove(); } catch (_) {} guestVoiceEl = null; }
    closeWcDecoder();
    try { guestCtrlDc?.close(); } catch (_) {}
    try { guestInDc?.close(); } catch (_) {}
    try { guestWcDc?.close(); } catch (_) {}
    try { guestPc?.close(); } catch (_) {}
    guestCtrlDc = null;
    guestInDc = null;
    guestWcDc = null;
    guestPc = null;
    guestPendingIce = [];
    guestVideoReceiver = null;
    peerConnected = false;
    lastRttMs = 0;

    const wrap = $("remote-video-wrap");
    const vid = $("remote-video");
    const rcan = $("remote-canvas");
    const unlockBtn = $("sf-sound-unlock");
    const pauseEl = $("sf-host-pause");
    if (vid) { vid.srcObject = null; vid.hidden = true; }
    if (rcan) rcan.hidden = true;
    if (wrap) wrap.hidden = true;
    if (unlockBtn) unlockBtn.hidden = true;
    if (pauseEl) pauseEl.hidden = true;
    window.sfSetGuestStreamMode?.(false);
  }

  function unlockGuestAudio() {
    const vid = $("remote-video");
    const unlockBtn = $("sf-sound-unlock");
    if (vid && vid.srcObject && vid.muted && !guestMuted) {
      vid.muted = false;
      vid.play().catch(() => {});
    }
    if (lanAudioCtx && lanAudioCtx.state === "suspended") {
      lanAudioCtx.resume().catch(() => {});
    }
    if (unlockBtn) unlockBtn.hidden = true;
  }

  function createGuestPeer(hostNick) {
    closeGuestPeer();
    if (hostNick) guestHostNick = hostNick;
    guestPc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    guestPc.onicecandidate = (e) => {
      if (e.candidate) queueOutIce("", e.candidate.toJSON());
    };

    guestPc.onconnectionstatechange = () => {
      if (!guestPc) return;
      const st = guestPc.connectionState;
      if (st === "connected") {
        peerConnected = true;
        guestReconnectTries = 0;
        setStatus("Подключено к хосту!");
        updatePill();
        const modal = $("online-modal");
        if (modal) modal.hidden = true;
      } else if (st === "disconnected") {
        setStatus("Связь просела, восстанавливаем…");
      } else if (st === "failed") {
        peerConnected = false;
        updatePill();
        if (!guestManualLeave && roomCode && guestReconnectTries < 4) {
          guestReconnectTries++;
          setStatus(`Переподключение (${guestReconnectTries}/4)…`);
          guestReconnectTimer = window.setTimeout(() => {
            if (role === "guest" && transport === "rtc" && !guestManualLeave) {
              sendGuestJoin();
            }
          }, 1200);
        } else {
          setStatus("Связь потеряна. Попробуйте подключиться снова или сыграйте «РЯДОМ 📡».", true);
        }
      }
    };

    const remoteStream = new MediaStream();
    guestPc.ontrack = (e) => {
      if (e.track.kind === "video") {
        guestVideoReceiver = e.receiver || null;
        applyGuestJitterTarget(lastRttMs, liveDiag.loss);
      }
      const srcStream = e.streams && e.streams[0];
      if (srcStream) {
        srcStream.getTracks().forEach((t) => {
          if (!remoteStream.getTracks().includes(t)) remoteStream.addTrack(t);
        });
      } else if (e.track) {
        remoteStream.addTrack(e.track);
      }

      const wrap = $("remote-video-wrap");
      const vid = $("remote-video");
      const unlockBtn = $("sf-sound-unlock");
      if (vid && wrap) {
        vid.srcObject = remoteStream;
        if (!wcGuestHasFrame) vid.hidden = false;
        wrap.hidden = false;
        vid.muted = guestMuted;
        const p = vid.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            vid.muted = true;
            vid.play().catch(() => {});
            if (unlockBtn) unlockBtn.hidden = false;
          });
        }
      }
      window.sfSetGuestStreamMode?.(true);
    };

    guestPc.ondatachannel = (e) => {
      const ch = e.channel;
      if (ch.label === "sf-in") {
        guestInDc = ch;
        guestInDc.binaryType = "arraybuffer";
        guestInDc.onopen = () => {
          if (guestHbTimer) window.clearInterval(guestHbTimer);
          guestHbTimer = window.setInterval(() => {
            if (role === "guest" && transport === "rtc" && guestSubRole === "player2" && guestInDc?.readyState === "open") {
              sendBinaryMask(window.sfControls?.getGuestMask?.() || 0);
            }
          }, 150);
        };
      } else if (ch.label === "sf-wc") {
        guestWcDc = ch;
        guestWcDc.binaryType = "arraybuffer";
        guestWcDc.onmessage = (ev) => handleGuestWcPacket(ev.data);
        guestWcDc.onclose = () => { if (wcGuestActive) fallbackGuestToWebRtcVideo(); };
      } else {
        guestCtrlDc = ch;
        ch.onopen = () => {
          peerConnected = true;
          updatePill();
          if (guestPingTimer) window.clearInterval(guestPingTimer);
          guestPingTimer = window.setInterval(() => {
            if (guestCtrlDc?.readyState === "open") {
              guestCtrlDc.send(JSON.stringify({ t: "ping", ts: Date.now() }));
            }
          }, 2000);
        };
        ch.onclose = () => {
          peerConnected = false;
          updatePill();
        };
        ch.onmessage = (ev) => {
          let d;
          try { d = JSON.parse(ev.data); } catch (_) { return; }
          if (d.t === "pong") {
            lastRttMs = Math.max(1, Math.round((Date.now() - d.ts) / 2));
            applyGuestJitterTarget(lastRttMs, liveDiag.loss);
            try { ch.send(JSON.stringify({ t: "rtt", ms: lastRttMs })); } catch (_) {}
            updatePill();
          } else if (d.t === "meta") {
            if (d.hostNick) guestHostNick = d.hostNick;
            if (d.role) guestSubRole = d.role;
            if (typeof d.s1 === "number") scoreP1 = d.s1;
            if (typeof d.s2 === "number") scoreP2 = d.s2;
            if (d.wcCodec && optWebCodecs && myWcSupportedCodecs.includes(d.wcCodec)) {
              wcDecoderCodec = d.wcCodec;
              wcGuestActive = true;
              wcGuestHasFrame = false;
              wcGuestFallbackTimer = window.setTimeout(() => {
                if (wcGuestActive && !wcGuestHasFrame) fallbackGuestToWebRtcVideo();
              }, 3500);
            }
            if (guestSubRole === "player2") showVsBanner(guestHostNick, myNick);
            updatePill();
          } else if (d.t === "wc_off") {
            fallbackGuestToWebRtcVideo();
          } else if (d.t === "net") {
            liveDiag.linkType = d.link || "direct";
            liveDiag.fps = d.fps || 24;
            liveDiag.h = d.h || 0;
            liveDiag.loss = d.loss || 0;
            liveDiag.decoder = wcGuestHasFrame ? "webcodecs" : (d.dec || "webrtc");
            applyGuestJitterTarget(lastRttMs, liveDiag.loss);
            updateHud();
          } else if (d.t === "role") {
            guestSubRole = d.r || "spectator";
            window.sfSfx?.confirm?.();
            updatePill();
          } else if (d.t === "score") {
            scoreP1 = d.s1 || 0;
            scoreP2 = d.s2 || 0;
            window.sfSfx?.score?.();
            updateHud();
          } else if (d.t === "emote") {
            showEmoteToast(d.nick || guestHostNick, d.k);
          } else if (d.t === "vs") {
            showVsBanner(d.p1, d.p2);
          } else if (d.t === "pause") {
            const pEl = $("sf-host-pause");
            if (pEl) pEl.hidden = !d.v;
          } else if (d.t === "swap_host" && d.code) {
            const targetCode = String(d.code);
            if (!/^\d{4}$/.test(targetCode)) return;
            setStatus("Меняемся ролями — теперь вы Хост!");
            startHostWithCode(targetCode, () => {
              broadcastRoom({ type: "host_ready" });
            }, true);
          }
        };
      }
    };

    if (micStream) {
      for (const track of micStream.getAudioTracks()) guestPc.addTrack(track, micStream);
    }
    return guestPc;
  }

  function sendGuestJoin() {
    broadcastRoom({
      type: "join",
      nick: myNick,
      isApple: IS_APPLE,
      net: getNetInfo(),
      wcCodecs: optWebCodecs ? myWcSupportedCodecs : [],
    });
  }

  function sendBinaryMask(mask) {
    if (transport === "lan") {
      if (role !== "guest" || !peerConnected || guestSubRole !== "player2") return;
      guestSeq = (guestSeq + 1) & 0xFFFF;
      if (guestSeq === 0) guestSeq = 1;
      try { window.LavkaLanBridge?.sendClientInput?.(guestSeq, mask & 0x7FF); } catch (_) {}
      return;
    }
    if (!guestInDc || guestInDc.readyState !== "open") return;
    guestSeq = (guestSeq + 1) & 0xFFFF;
    if (guestSeq === 0) guestSeq = 1;
    const buf = new ArrayBuffer(4);
    const dv = new DataView(buf);
    dv.setUint16(0, guestSeq, true);
    dv.setUint16(2, mask & 0x7FF, true);
    try { guestInDc.send(buf); } catch (_) {}
  }

  // -------------------------------------------------------------------------
  // Host Swap ("⇄ СМЕНИТЬ ХОСТА")
  // -------------------------------------------------------------------------
  function executeHostSwap() {
    if (transport !== "rtc" || !roomCode) return;
    if (role === "host") {
      const p2 = activeP2Id ? hostPeers.get(activeP2Id) : null;
      if (!p2) return;
      const code = roomCode;
      sendCtrlToPeer(p2, { t: "swap_host", code });
      setStatus("Передаём роль хоста Игроку 2…");
      window.setTimeout(() => {
        startGuest(code, true);
      }, 450);
    } else if (role === "guest" && guestSubRole === "player2" && guestCtrlDc?.readyState === "open") {
      try { guestCtrlDc.send(JSON.stringify({ t: "req_swap" })); } catch (_) {}
      setStatus("Запросили передачу хоста…");
    }
  }

  async function flushIceQueue(pc, queue) {
    if (!pc || !pc.remoteDescription || !queue.length) return;
    const copy = queue.splice(0, queue.length);
    for (const cand of copy) {
      try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (_) {}
    }
  }

  // -------------------------------------------------------------------------
  // Signaling Dispatcher (Internet WebRTC)
  // -------------------------------------------------------------------------
  async function handleSignal(data) {
    if (role === "host" && transport === "rtc") {
      if (data.type === "join") {
        setStatus(`${shortNick(data.nick, "Игрок")} подключается…`);
        await acceptHostPeer(data.from, data.nick, data);
      } else if (data.type === "answer" && data.sdp) {
        const p = hostPeers.get(data.from);
        if (p?.pc && p.pc.signalingState === "have-local-offer") {
          await p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await flushIceQueue(p.pc, p.pendingIce);
        }
      } else if (data.type === "reoffer" && data.sdp) {
        const p = hostPeers.get(data.from);
        if (p?.pc) {
          await p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await flushIceQueue(p.pc, p.pendingIce);
          const ans = await p.pc.createAnswer();
          await p.pc.setLocalDescription(ans);
          broadcastRoom({ type: "reanswer", to: p.id, sdp: ans });
        }
      } else if (data.type === "reanswer" && data.sdp) {
        const p = hostPeers.get(data.from);
        if (p?.pc) {
          await p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await flushIceQueue(p.pc, p.pendingIce);
        }
      } else if ((data.type === "ice" && data.candidate) || (data.type === "ice_batch" && Array.isArray(data.candidates))) {
        const p = hostPeers.get(data.from);
        if (p?.pc) {
          const list = data.type === "ice_batch" ? data.candidates : [data.candidate];
          for (const c of list) {
            if (p.pc.remoteDescription) {
              try { await p.pc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {}
            } else {
              p.pendingIce.push(c);
            }
          }
        }
      } else if (data.type === "leave") {
        closeHostPeer(data.from);
        setStatus("Участник вышел из комнаты.");
      }
    } else if (role === "guest" && transport === "rtc") {
      if (data.type === "full") {
        disconnect();
        setStatus("Комната переполнена (максимум 4 участника).", true);
      } else if (data.type === "host_ready" && !peerConnected && !guestPc) {
        sendGuestJoin();
      } else if (data.type === "offer" && data.sdp) {
        const preIce = guestPendingIce.slice();
        guestSubRole = data.assignedRole || "player2";
        setStatus("Подключаем экран хоста…");
        const peer = createGuestPeer(data.hostNick);
        if (preIce.length) guestPendingIce.push(...preIce);
        await peer.setRemoteDescription(new RTCSessionDescription(data.sdp));
        await flushIceQueue(peer, guestPendingIce);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        broadcastRoom({ type: "answer", sdp: answer });
      } else if (data.type === "reoffer" && data.sdp && guestPc) {
        await guestPc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        await flushIceQueue(guestPc, guestPendingIce);
        const answer = await guestPc.createAnswer();
        await guestPc.setLocalDescription(answer);
        broadcastRoom({ type: "reanswer", sdp: answer });
      } else if (data.type === "reanswer" && data.sdp && guestPc) {
        await guestPc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        await flushIceQueue(guestPc, guestPendingIce);
      } else if ((data.type === "ice" && data.candidate) || (data.type === "ice_batch" && Array.isArray(data.candidates))) {
        const list = data.type === "ice_batch" ? data.candidates : [data.candidate];
        for (const c of list) {
          if (guestPc && guestPc.remoteDescription) {
            try { await guestPc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {}
          } else {
            guestPendingIce.push(c);
          }
        }
      } else if (data.type === "leave") {
        guestManualLeave = true;
        disconnect();
        setStatus("Хост закрыл комнату.", true);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Built-In Local Hotspot / Wi-Fi LAN Engine (Android APK Host & Guest!)
  // -------------------------------------------------------------------------
  function pushLanCanvasFrame() {
    if (lanEncodingFrame || !streamCanvas || !window.LavkaLanBridge?.pushVideoBase64) return;
    lanEncodingFrame = true;
    const mime = lanCanWebp ? "image/webp" : "image/jpeg";
    const mimeFlag = lanCanWebp ? 0 : 1;
    const q = lanQuality === "hd" ? 0.86 : 0.74;
    try {
      streamCanvas.toBlob((blob) => {
        if (!blob || role !== "host" || transport !== "lan" || hostPeers.size === 0) {
          lanEncodingFrame = false;
          return;
        }
        blob.arrayBuffer().then((ab) => {
          const src = new Uint8Array(ab);
          const pkt = new Uint8Array(2 + src.length);
          pkt[0] = 0x01;
          pkt[1] = mimeFlag;
          pkt.set(src, 2);
          try { window.LavkaLanBridge.pushVideoBase64(u8ToBase64(pkt)); } catch (_) {}
          lanEncodingFrame = false;
        }).catch(() => { lanEncodingFrame = false; });
      }, mime, q);
    } catch (_) {
      lanEncodingFrame = false;
    }
  }

  function startLanHost() {
    if (!window.LavkaLanBridge?.isAvailable?.()) {
      setStatus("Создание локальной комнаты доступно в Android-приложении Superfighters.", true);
      return;
    }
    disconnect();
    let info;
    try {
      info = JSON.parse(window.LavkaLanBridge.startHost(shortNick(myNick, "ИГРОК 1"), hostModeLabel));
    } catch (_) {
      info = { ok: false, err: "Ошибка локального сервера" };
    }
    if (!info || !info.ok) {
      setStatus(info?.err || "Не удалось запустить локальную комнату.", true);
      return;
    }
    role = "host";
    transport = "lan";
    scoreP1 = 0;
    scoreP2 = 0;
    lanHostInfo = info;
    liveDiag = { linkType: "lan", rtt: 2, loss: 0, fps: 24, w: 0, h: 0, decoder: "lan", guestNet: null, limitReason: "none" };

    const urlEl = $("sf-lan-url");
    const qrEl = $("sf-lan-qr");
    if (urlEl) {
      urlEl.textContent = info.url || "Включите Wi-Fi или Точку доступа и нажмите снова!";
    }
    if (qrEl) {
      const qrApi = (typeof QR !== "undefined" ? QR : window.QR);
      if (info.url && qrApi?.svg) {
        qrEl.innerHTML = qrApi.svg(info.url, { dark: "#000", light: "#fff", px: 140 });
      } else {
        qrEl.textContent = "Нет Wi-Fi IP";
      }
    }

    setStatus(info.ip
      ? `📡 Локальная комната открыта: ${info.url} — покажите QR-код другу!`
      : "Сервер запущен, но Wi-Fi / Точка доступа не найдены. Включите «Режим модема» и нажмите снова!", !info.ip);
    updatePill();
  }

  function stopLanHost() {
    try { window.LavkaLanBridge?.stopHost?.(); } catch (_) {}
    lanHostInfo = null;
    closeAllHostPeers();
  }

  function renderLanRooms() {
    const now = Date.now();
    for (const [k, v] of lanRooms.entries()) {
      if (now - v.ts > 6000) lanRooms.delete(k);
    }
    const list = $("sf-lan-rooms");
    if (!list) return;
    list.replaceChildren();
    if (lanRooms.size === 0) {
      const empty = document.createElement("div");
      empty.className = "sf-empty-note";
      empty.textContent = "Пока не найдено комнат рядом. Подключитесь к Wi-Fi точке доступа друга или введите его IP ниже!";
      list.append(empty);
      return;
    }
    for (const r of lanRooms.values()) {
      const row = document.createElement("div");
      row.className = "sf-list-item";
      const meta = document.createElement("div");
      meta.className = "sf-list-item-meta";
      const t = document.createElement("strong");
      t.textContent = `📡 ${r.hostNick || "ИГРОК 1"} · ${r.mode || "БОЙ VS"}`;
      const s = document.createElement("span");
      s.className = "sf-list-item-sub";
      s.textContent = `${r.ip}:${r.port} · Участников: ${r.players || 1}/${r.maxPlayers || 4}`;
      meta.append(t, s);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sf-cta";
      btn.style.padding = "5px 10px";
      btn.textContent = "▶ ВОЙТИ";
      btn.addEventListener("click", () => {
        window.sfSfx?.confirm?.();
        connectLanGuest(r.ip, r.port, r.token || "");
      });
      row.append(meta, btn);
      list.append(row);
    }
  }

  function isPrivateLanIp(ip) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return false;
    const p = ip.split(".").map(Number);
    if (p.some(n => n < 0 || n > 255)) return false;
    return p[0] === 10 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168);
  }

  function connectLanGuest(ipRaw, portRaw, tokenRaw = "") {
    if (!window.LavkaLanBridge?.isAvailable?.()) return;
    let tok = String(tokenRaw || "").replace(/[^a-fA-F0-9]/g, "");
    let raw = String(ipRaw || "").trim();
    const qIdx = raw.indexOf("?");
    if (qIdx >= 0) {
      if (!tok) tok = (new URLSearchParams(raw.slice(qIdx + 1)).get("t") || "").replace(/[^a-fA-F0-9]/g, "");
      raw = raw.slice(0, qIdx);
    }
    raw = raw.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    let ip = raw;
    let port = Number(portRaw || 7171);
    if (raw.includes(":")) {
      const [h, p] = raw.split(":");
      ip = h.trim();
      port = Number(p);
    }
    if (!isPrivateLanIp(ip) || !Number.isInteger(port) || port < 1024 || port > 65535) {
      setStatus("Введите локальный IP, например 192.168.43.1", true);
      return;
    }
    if (!tok) {
      const found = lanRooms.get(`${ip}:${port}`);
      if (found && found.token) tok = String(found.token).replace(/[^a-fA-F0-9]/g, "");
    }
    disconnect();
    role = "guest";
    transport = "lan";
    lanGuestIp = ip;
    lanGuestPort = port;
    guestSubRole = "player2";
    liveDiag = { linkType: "lan", rtt: 2, loss: 0, fps: 24, w: 0, h: 0, decoder: "lan", guestNet: null, limitReason: "none" };
    setStatus(`📡 Подключаемся к ${ip}:${port}…`);
    updatePill();
    try {
      const nick = shortNick(myNick, "ИГРОК 2");
      if (window.LavkaLanBridge.connectClientWithToken) {
        window.LavkaLanBridge.connectClientWithToken(ip, port, nick, tok);
      } else {
        window.LavkaLanBridge.connectClient(ip, port, nick);
      }
    } catch (_) {
      setStatus("Ошибка подключения к локальной комнате.", true);
    }
  }

  function ensureLanGuestAudio() {
    if (!lanAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) lanAudioCtx = new AC();
    }
    if (lanAudioCtx && lanAudioCtx.state === "suspended") {
      lanAudioCtx.resume().catch(() => {});
    }
  }

  function playLanPcm(u8) {
    if (guestMuted || !u8 || u8.length < 7) return;
    ensureLanGuestAudio();
    if (!lanAudioCtx || lanAudioCtx.state !== "running") return;
    const rate = u8[1] | (u8[2] << 8);
    if (rate < 8000 || rate > 48000) return;
    const samples = (u8.length - 3) >> 1;
    if (samples <= 0) return;
    const buf = lanAudioCtx.createBuffer(1, samples, rate);
    const ch = buf.getChannelData(0);
    const dv = new DataView(u8.buffer, u8.byteOffset + 3, samples * 2);
    for (let i = 0; i < samples; i++) ch[i] = dv.getInt16(i * 2, true) / 32768;
    const src = lanAudioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(lanAudioCtx.destination);
    const now = lanAudioCtx.currentTime;
    if (lanNextAudioAt < now - 0.04 || lanNextAudioAt > now + 0.16) lanNextAudioAt = now + 0.02;
    src.start(lanNextAudioAt);
    lanNextAudioAt += buf.duration;
  }

  function renderLanGuestVideo(b64) {
    if (lanGuestDecoding) {
      lanGuestPendingB64 = b64;
      return;
    }
    lanGuestDecoding = true;
    let u8;
    try { u8 = base64ToU8(b64); } catch (_) { lanGuestDecoding = false; return; }
    if (!u8 || u8.length < 4 || u8[0] !== 0x01) { lanGuestDecoding = false; return; }
    const mime = u8[1] === 0 ? "image/webp" : "image/jpeg";
    const blob = new Blob([u8.subarray(2)], { type: mime });
    const draw = (img) => {
      const wrap = $("remote-video-wrap");
      const rcan = $("remote-canvas");
      const vid = $("remote-video");
      if (rcan && wrap) {
        const w = img.width || 640;
        const h = img.height || 480;
        if (rcan.width !== w || rcan.height !== h) {
          rcan.width = w;
          rcan.height = h;
        }
        const rctx = rcan.getContext("2d", { alpha: false, desynchronized: true });
        if (rctx) {
          rctx.imageSmoothingEnabled = false;
          rctx.drawImage(img, 0, 0, w, h);
        }
        wrap.hidden = false;
        rcan.hidden = false;
        if (vid) vid.hidden = true;
        liveDiag.w = w;
        liveDiag.h = h;
      }
      if (typeof img.close === "function") img.close();
      lanFpsCount++;
      const now = performance.now();
      if (now - lanFpsTs >= 1000) {
        lanLiveFps = Math.round((lanFpsCount * 1000) / (now - lanFpsTs));
        liveDiag.fps = lanLiveFps;
        lanFpsCount = 0;
        lanFpsTs = now;
      }
      lanGuestDecoding = false;
      if (lanGuestPendingB64) {
        const next = lanGuestPendingB64;
        lanGuestPendingB64 = null;
        renderLanGuestVideo(next);
      }
    };
    if (typeof window.createImageBitmap === "function") {
      window.createImageBitmap(blob).then(draw).catch(() => { lanGuestDecoding = false; });
    } else {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); draw(img); };
      img.onerror = () => { URL.revokeObjectURL(url); lanGuestDecoding = false; };
      img.src = url;
    }
  }

  // Java -> JS LAN callbacks
  window.sfLanHostPeerJoined = (peerId) => {
    if (role !== "host" || transport !== "lan") return;
    const assignedRole = activeP2Id ? "spectator" : "player2";
    const p = {
      id: peerId,
      nick: assignedRole === "player2" ? "ИГРОК 2" : "ЗРИТЕЛЬ",
      role: assignedRole,
      isLan: true,
      lastSeq: 0,
      rtt: 2,
    };
    hostPeers.set(peerId, p);
    if (assignedRole === "player2") activeP2Id = peerId;
    sendCtrlToPeer(p, { t: "meta", hostNick: myNick, role: p.role, s1: scoreP1, s2: scoreP2 });
    startCaptureLoop();
    window.__sfSetPcmAudioTap?.((pkt) => {
      if (role === "host" && transport === "lan" && hostPeers.size > 0) {
        try { window.LavkaLanBridge?.pushAudioBase64?.(u8ToBase64(pkt)); } catch (_) {}
      }
    });
    setStatus(`📡 ${p.nick} подключился по Wi-Fi! Закройте окно и выберите «2 ИГРОКА».`);
    updatePill();
  };

  window.sfLanHostPeerLeft = (peerId) => {
    closeHostPeer(peerId);
    if (role === "host" && transport === "lan") {
      setStatus("Локальный участник отключился.");
    }
  };

  window.sfLanHostPeerInput = (peerId, seq, mask) => {
    const p = hostPeers.get(peerId);
    if (!p || peerId !== activeP2Id) return;
    const diff = (seq - p.lastSeq) & 0xFFFF;
    if (p.lastSeq === 0 || (diff > 0 && diff < 32768) || seq === p.lastSeq) {
      p.lastSeq = seq;
      window.sfControls?.applyRemoteP2Mask?.(mask);
    }
  };

  window.sfLanHostPeerCtrl = (peerId, jsonStr) => {
    const p = hostPeers.get(peerId);
    if (!p) return;
    let d;
    try { d = JSON.parse(jsonStr); } catch (_) { return; }
    if (d.t === "hello") {
      p.nick = shortNick(d.nick, p.role === "player2" ? "ИГРОК 2" : "ЗРИТЕЛЬ");
      if (p.role === "player2") showVsBanner(myNick, p.nick);
      updatePill();
    } else if (d.t === "ping") {
      sendCtrlToPeer(p, { t: "pong", ts: d.ts });
    } else if (d.t === "rtt") {
      p.rtt = d.ms || 2;
      updatePill();
    } else if (d.t === "emote") {
      showEmoteToast(p.nick, d.k);
      for (const other of hostPeers.values()) {
        if (other.id !== p.id) sendCtrlToPeer(other, { t: "emote", nick: p.nick, k: d.k });
      }
    }
  };

  window.sfLanClientConnected = () => {
    if (role !== "guest" || transport !== "lan") return;
    peerConnected = true;
    lastRttMs = 2;
    lanFpsCount = 0;
    lanFpsTs = performance.now();
    window.sfSetGuestStreamMode?.(true);
    ensureLanGuestAudio();
    setStatus(`📡 Подключено к ${lanGuestIp} (Wi-Fi)!`);
    const modal = $("online-modal");
    if (modal) modal.hidden = true;
    if (guestHbTimer) window.clearInterval(guestHbTimer);
    guestHbTimer = window.setInterval(() => {
      if (role === "guest" && transport === "lan" && peerConnected && guestSubRole === "player2") {
        sendBinaryMask(window.sfControls?.getGuestMask?.() || 0);
      }
    }, 150);
    if (guestPingTimer) window.clearInterval(guestPingTimer);
    guestPingTimer = window.setInterval(() => {
      if (role === "guest" && transport === "lan" && peerConnected) {
        try { window.LavkaLanBridge?.sendClientCtrl?.(JSON.stringify({ t: "ping", ts: Date.now() })); } catch (_) {}
      }
    }, 2000);
    updatePill();
  };

  window.sfLanClientDisconnected = (reason) => {
    if (transport !== "lan") return;
    if (guestHbTimer) { window.clearInterval(guestHbTimer); guestHbTimer = 0; }
    if (guestPingTimer) { window.clearInterval(guestPingTimer); guestPingTimer = 0; }
    peerConnected = false;
    role = "none";
    transport = "none";
    const wrap = $("remote-video-wrap");
    const rcan = $("remote-canvas");
    if (rcan) rcan.hidden = true;
    if (wrap) wrap.hidden = true;
    window.sfSetGuestStreamMode?.(false);
    setStatus(reason || "Локальная сессия завершена.", Boolean(reason && reason.includes("Не удалось")));
    updatePill();
  };

  window.sfLanClientVideo = (b64) => {
    if (role === "guest" && transport === "lan") renderLanGuestVideo(b64);
  };

  window.sfLanClientAudio = (b64) => {
    if (role === "guest" && transport === "lan") playLanPcm(base64ToU8(b64));
  };

  window.sfLanClientCtrl = (jsonStr) => {
    if (role !== "guest" || transport !== "lan") return;
    let d;
    try { d = JSON.parse(jsonStr); } catch (_) { return; }
    if (d.t === "pong") {
      lastRttMs = Math.max(1, Math.round((Date.now() - d.ts) / 2));
      try { window.LavkaLanBridge?.sendClientCtrl?.(JSON.stringify({ t: "rtt", ms: lastRttMs })); } catch (_) {}
      updatePill();
    } else if (d.t === "meta") {
      if (d.hostNick) guestHostNick = d.hostNick;
      if (d.role) guestSubRole = d.role;
      if (typeof d.s1 === "number") scoreP1 = d.s1;
      if (typeof d.s2 === "number") scoreP2 = d.s2;
      if (guestSubRole === "player2") showVsBanner(guestHostNick, myNick);
      updatePill();
    } else if (d.t === "role") {
      guestSubRole = d.r || "spectator";
      updatePill();
    } else if (d.t === "score") {
      scoreP1 = d.s1 || 0;
      scoreP2 = d.s2 || 0;
      window.sfSfx?.score?.();
      updateHud();
    } else if (d.t === "emote") {
      showEmoteToast(d.nick || guestHostNick, d.k);
    } else if (d.t === "vs") {
      showVsBanner(d.p1, d.p2);
    } else if (d.t === "pause") {
      const pEl = $("sf-host-pause");
      if (pEl) pEl.hidden = !d.v;
    }
  };

  window.sfLanRoomDiscovered = (jsonStr) => {
    try {
      const r = JSON.parse(jsonStr);
      const port = Number(r && r.port);
      if (r && isPrivateLanIp(String(r.ip || "")) && Number.isInteger(port) && port >= 1024 && port <= 65535) {
        const key = `${r.ip}:${port}`;
        const now = Date.now();
        for (const [k, v] of lanRooms.entries()) if (now - v.ts > 6000) lanRooms.delete(k);
        if (lanRooms.size < 20 || lanRooms.has(key)) {
          lanRooms.set(key, Object.assign({}, r, { port, ts: now }));
          renderLanRooms();
        }
      }
    } catch (_) {}
  };

  // -------------------------------------------------------------------------
  // Public Lifecycle & Actions (WebRTC + LAN)
  // -------------------------------------------------------------------------
  function startHostWithCode(code, onOpened, silentDisconnect = false) {
    disconnect(silentDisconnect);
    role = "host";
    transport = "rtc";
    roomCode = code;
    scoreP1 = 0;
    scoreP2 = 0;
    autoTier = pickInitialAutoTier();
    autoBadStreak = 0;
    autoGoodStreak = 0;
    liveDiag = { linkType: "direct", rtt: 0, loss: 0, fps: 24, w: 0, h: 0, decoder: "webrtc", guestNet: null, limitReason: "none" };
    updatePill();
    ensureLobbyConnected();
    connectSignaling(code, () => {
      setStatus(`Комната ${code} открыта! Ждём Игрока 2…`);
      publishRoomAd();
      if (adTimer) window.clearInterval(adTimer);
      adTimer = window.setInterval(publishRoomAd, 6000);
      updatePill();
      if (typeof onOpened === "function") onOpened();
    });
  }

  function startHost(onOpened) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    startHostWithCode(code, onOpened, false);
  }

  function startGuest(codeRaw, silentDisconnect = false) {
    const code = String(codeRaw || "").replace(/\D/g, "").slice(0, 4);
    if (code.length !== 4) {
      setStatus("Введите 4 цифры кода комнаты", true);
      return;
    }
    disconnect(silentDisconnect);
    role = "guest";
    transport = "rtc";
    roomCode = code;
    guestManualLeave = false;
    guestReconnectTries = 0;
    guestSubRole = "player2";
    liveDiag = { linkType: "direct", rtt: 0, loss: 0, fps: 24, w: 0, h: 0, decoder: "webrtc", guestNet: null, limitReason: "none" };
    updatePill();
    connectSignaling(code, () => {
      setStatus(`Ищем комнату ${code}…`);
      sendGuestJoin();
      let tries = 0;
      if (guestJoinRetryTimer) { window.clearInterval(guestJoinRetryTimer); guestJoinRetryTimer = 0; }
      guestJoinRetryTimer = window.setInterval(() => {
        tries++;
        if (role !== "guest" || transport !== "rtc" || peerConnected || guestPc || tries > 8) {
          window.clearInterval(guestJoinRetryTimer);
          guestJoinRetryTimer = 0;
          return;
        }
        sendGuestJoin();
      }, 1200);
    });
  }

  function disconnect(silent = false) {
    guestManualLeave = true;
    if (guestJoinRetryTimer) { window.clearInterval(guestJoinRetryTimer); guestJoinRetryTimer = 0; }
    if (lanAudioCtx) { try { lanAudioCtx.close(); } catch (_) {} lanAudioCtx = null; lanNextAudioAt = 0; }
    if (adTimer) { window.clearInterval(adTimer); adTimer = 0; }
    if (!silent && role === "host" && transport === "rtc") unpublishRoomAd();
    if (!silent && role !== "none" && transport === "rtc") {
      try { broadcastRoom({ type: "leave" }); } catch (_) {}
    }
    if (transport === "lan") {
      try { window.LavkaLanBridge?.stopHost?.(); } catch (_) {}
      try { window.LavkaLanBridge?.disconnectClient?.(); } catch (_) {}
      lanHostInfo = null;
    }
    closeAllHostPeers();
    closeGuestPeer();
    closeSignaling();
    stopMic();
    role = "none";
    transport = "none";
    roomCode = "";
    scoreP1 = 0;
    scoreP2 = 0;
    setStatus("Выберите: создать комнату, играть рядом по Wi-Fi/модему или войти по коду.");
    updatePill();
  }

  function sendEmote(key) {
    if (!EMOTES[key]) return;
    showEmoteToast(myNick, key);
    if (role === "host") {
      broadcastCtrlAll({ t: "emote", nick: myNick, k: key });
    } else if (role === "guest") {
      if (transport === "lan") {
        try { window.LavkaLanBridge?.sendClientCtrl?.(JSON.stringify({ t: "emote", k: key })); } catch (_) {}
      } else if (guestCtrlDc?.readyState === "open") {
        try { guestCtrlDc.send(JSON.stringify({ t: "emote", k: key })); } catch (_) {}
      }
    }
    const picker = $("sf-emote-picker");
    if (picker) picker.hidden = true;
  }

  function bumpScore(who) {
    if (role !== "host") return;
    window.LavkaHapticBridge?.tick?.();
    window.sfSfx?.score?.();
    if (who === 1) scoreP1++;
    else if (who === 2) scoreP2++;
    else { scoreP1 = 0; scoreP2 = 0; }
    broadcastCtrlAll({ t: "score", s1: scoreP1, s2: scoreP2 });
    updateHud();
  }

  function shareRoomLink() {
    if (!roomCode) return;
    const url = `${SHARE_BASE}?room=${roomCode}`;
    const text = `Го в Superfighters! Комната ${roomCode} (${hostModeLabel}): ${url}`;
    window.sfSfx?.confirm?.();
    if (window.LavkaShareBridge?.shareRoom) {
      try { window.LavkaShareBridge.shareRoom(roomCode, text, url); return; } catch (_) {}
    }
    if (navigator.share) {
      navigator.share({ title: "Superfighters — Онлайн-бой", text: `Залетай в комнату ${roomCode}!`, url }).catch(() => {});
      return;
    }
    try { navigator.clipboard?.writeText(url); } catch (_) {}
    const btn = $("sf-btn-share");
    if (btn) {
      btn.textContent = "СКОПИРОВАНО ✓";
      window.setTimeout(() => { btn.textContent = "🔗 ССЫЛКА"; }, 1600);
    }
  }

  function switchOnlineTab(tabName) {
    document.querySelectorAll("[data-otab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.otab === tabName);
    });
    document.querySelectorAll("[data-opanel]").forEach((p) => {
      p.hidden = p.dataset.opanel !== tabName;
    });
    if (tabName === "lan") {
      const hasApkLan = Boolean(window.LavkaLanBridge?.isAvailable?.());
      const apkBox = $("sf-lan-apk-ui");
      const webBox = $("sf-lan-web-hint");
      if (apkBox) apkBox.hidden = !hasApkLan;
      if (webBox) webBox.hidden = hasApkLan;
      if (hasApkLan) {
        try { window.LavkaLanBridge.startDiscovery(); } catch (_) {}
        renderLanRooms();
      }
    } else {
      try { window.LavkaLanBridge?.stopDiscovery?.(); } catch (_) {}
      if (tabName === "lobby") {
        ensureLobbyConnected();
        if (lobbyReady) {
          wsSend(lobbyWs, "realtime:sf-lobby", "broadcast", { type: "broadcast", event: "lobby", payload: { type: "who", from: myClientId } });
        }
        renderLobbyList();
      } else if (tabName === "friends") {
        ensureLobbyConnected();
        try { window.LavkaProfileBridge?.requestFriends?.(); } catch (_) {}
        renderFriendsList();
      }
    }
  }

  // Host pause sync
  document.addEventListener("visibilitychange", () => {
    if (role === "host" && hostPeers.size > 0) {
      broadcastCtrlAll({ t: "pause", v: document.visibilityState !== "visible" ? 1 : 0 });
    }
  });

  // Profile & deep-link hooks
  window.sfSetLavkaProfile = (nick, playerId) => {
    if (nick) myNick = String(nick);
    if (playerId) myPlayerId = String(playerId);
    if (myPlayerId) ensureLobbyConnected();
    updateHud();
  };

  window.sfSetLavkaFriends = (friendsJsonStr) => {
    try {
      const arr = typeof friendsJsonStr === "string" ? JSON.parse(friendsJsonStr) : friendsJsonStr;
      if (Array.isArray(arr)) {
        lavkaFriends = arr;
        renderFriendsList();
      }
    } catch (_) {}
  };

  window.sfJoinRoomFromLink = (code) => {
    const clean = String(code || "").replace(/\D/g, "").slice(0, 4);
    if (clean.length !== 4) return;
    const modal = $("online-modal");
    if (modal) modal.hidden = false;
    switchOnlineTab("room");
    const inp = $("sf-join-code");
    if (inp) inp.value = clean;
    startGuest(clean);
  };

  window.sfOnline = {
    isGuestConnected: () => role === "guest" && peerConnected,
    isSpectator: () => role === "guest" && guestSubRole === "spectator",
    isHost: () => role === "host",
    getRole: () => role,
    getTransport: () => transport,
    getCode: () => roomCode,
    unlockGuestAudio,
    setGuestMuted(m) {
      guestMuted = Boolean(m);
    },
    sendInputMask(mask, action, pressed) {
      if (role !== "guest" || guestSubRole !== "player2") return;
      if (transport === "lan") {
        sendBinaryMask(mask);
      } else if (guestInDc && guestInDc.readyState === "open") {
        sendBinaryMask(mask);
      } else if (guestCtrlDc && guestCtrlDc.readyState === "open") {
        try { guestCtrlDc.send(JSON.stringify({ t: "in", a: action, p: pressed ? 1 : 0 })); } catch (_) {}
      }
    },
    sendInput(action, pressed) {
      if (guestCtrlDc && guestCtrlDc.readyState === "open") {
        try { guestCtrlDc.send(JSON.stringify({ t: "in", a: action, p: pressed ? 1 : 0 })); } catch (_) {}
      }
    },
    startHost,
    startGuest,
    startLanHost,
    connectLanGuest,
    disconnect,
    getDiagnostics: () => Object.assign({}, liveDiag, { quality: streamQuality, autoTier, transport }),
    _debug: () => ({
      role, transport, roomCode, peerConnected,
      wsState: ws?.readyState,
      hostPeers: Array.from(hostPeers.values()).map(p => ({
        id: p.id, sig: p.pc?.signalingState, ice: p.pc?.iceConnectionState,
        gath: p.pc?.iceGatheringState, conn: p.pc?.connectionState, q: p.pendingIce?.length,
        ctrl: p.ctrlDc?.readyState, wc: p.wcDc?.readyState
      })),
      guest: guestPc ? {
        sig: guestPc.signalingState, ice: guestPc.iceConnectionState,
        gath: guestPc.iceGatheringState, conn: guestPc.connectionState, q: guestPendingIce.length,
        ctrl: guestCtrlDc?.readyState, wc: guestWcDc?.readyState
      } : null,
    }),
  };

  // -------------------------------------------------------------------------
  // UI Wiring
  // -------------------------------------------------------------------------
  function initUi() {
    probeWebCodecs();

    const modal = $("online-modal");
    const openBtn = $("sf-btn-online");
    const closeBtn = $("sf-online-close");
    const hostBtn = $("sf-btn-host");
    const joinBtn = $("sf-btn-join");
    const leaveBtn = $("sf-btn-leave");
    const copyBtn = $("sf-btn-copy");
    const shareBtn = $("sf-btn-share");
    const swapBtn = $("sf-btn-swap-host");
    const codeInput = $("sf-join-code");
    const pubToggle = $("sf-opt-public");
    const wcToggle = $("sf-opt-webcodecs");

    if (wcToggle) {
      wcToggle.checked = optWebCodecs;
      wcToggle.addEventListener("change", () => {
        window.sfSfx?.toggle?.();
        optWebCodecs = wcToggle.checked;
        try { localStorage.setItem("sf_opt_webcodecs_v1", optWebCodecs ? "1" : "0"); } catch (_) {}
      });
    }

    if (openBtn && modal) {
      openBtn.addEventListener("click", () => {
        window.LavkaHapticBridge?.tick?.();
        window.sfSfx?.click?.();
        window.sfControls?.exitEditMode?.();
        modal.hidden = false;
        ensureLobbyConnected();
        updatePill();
      });
    }
    const closeModal = () => {
      window.sfSfx?.back?.();
      try { window.LavkaLanBridge?.stopDiscovery?.(); } catch (_) {}
      if (modal) modal.hidden = true;
      window.sfFocusPlayer?.();
    };
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
    }

    document.querySelectorAll("[data-otab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.LavkaHapticBridge?.tick?.();
        window.sfSfx?.click?.();
        switchOnlineTab(btn.dataset.otab);
      });
    });

    document.querySelectorAll("[data-hmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.sfSfx?.toggle?.();
        hostModeLabel = btn.dataset.hmode;
        document.querySelectorAll("[data-hmode]").forEach((b) => b.classList.toggle("active", b === btn));
        if (transport === "lan") {
          try { window.LavkaLanBridge?.updateMeta?.(shortNick(myNick, "ИГРОК 1"), hostModeLabel); } catch (_) {}
        }
      });
    });

    document.querySelectorAll("[data-qual]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.sfSfx?.toggle?.();
        streamQuality = QUALITY_PROFILES[btn.dataset.qual] ? btn.dataset.qual : "auto";
        if (streamQuality === "auto") {
          autoTier = pickInitialAutoTier();
          autoBadStreak = 0;
          autoGoodStreak = 0;
        }
        if (role === "host" && transport === "rtc" && hostPeers.size > 0) {
          applyHostBitrateToAll();
        }
        updatePill();
      });
    });

    document.querySelectorAll("[data-lanqual]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.sfSfx?.toggle?.();
        lanQuality = btn.dataset.lanqual === "hd" ? "hd" : "std";
        document.querySelectorAll("[data-lanqual]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    if (pubToggle) {
      pubToggle.addEventListener("change", () => {
        window.sfSfx?.toggle?.();
        isPublicRoom = pubToggle.checked;
        if (role === "host" && transport === "rtc") {
          if (isPublicRoom) publishRoomAd();
          else unpublishRoomAd();
        }
      });
    }

    if (hostBtn) hostBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick?.(); window.sfSfx?.confirm?.(); startHost(); });
    if (joinBtn) joinBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick?.(); window.sfSfx?.confirm?.(); startGuest(codeInput?.value); });
    if (leaveBtn) leaveBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick?.(); window.sfSfx?.back?.(); disconnect(); });
    if (shareBtn) shareBtn.addEventListener("click", shareRoomLink);
    if (swapBtn) swapBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick?.(); window.sfSfx?.confirm?.(); executeHostSwap(); });
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        if (!roomCode) return;
        window.sfSfx?.confirm?.();
        try { navigator.clipboard?.writeText(roomCode); } catch (_) {}
        copyBtn.textContent = "СКОПИРОВАНО ✓";
        window.setTimeout(() => { copyBtn.textContent = "📋 КОД"; }, 1400);
      });
    }

    // LAN tab buttons
    $("sf-lan-start-host")?.addEventListener("click", () => { window.LavkaHapticBridge?.tick?.(); window.sfSfx?.confirm?.(); startLanHost(); });
    $("sf-lan-stop-host")?.addEventListener("click", () => { window.LavkaHapticBridge?.tick?.(); window.sfSfx?.back?.(); disconnect(); });
    $("sf-lan-copy-url")?.addEventListener("click", () => {
      const url = lanHostInfo?.url;
      if (!url) return;
      window.sfSfx?.confirm?.();
      try { navigator.clipboard?.writeText(url); } catch (_) {}
      const b = $("sf-lan-copy-url");
      if (b) { b.textContent = "СКОПИРОВАНО ✓"; window.setTimeout(() => { b.textContent = "📋 ССЫЛКА"; }, 1400); }
    });
    $("sf-lan-scan")?.addEventListener("click", () => {
      window.sfSfx?.click?.();
      try { window.LavkaLanBridge?.startDiscovery?.(); } catch (_) {}
      renderLanRooms();
    });
    $("sf-lan-join-ip")?.addEventListener("click", () => {
      window.LavkaHapticBridge?.tick?.();
      window.sfSfx?.confirm?.();
      connectLanGuest($("sf-lan-ip-input")?.value, 7171);
    });

    const lobbyRef = $("sf-lobby-refresh");
    if (lobbyRef) lobbyRef.addEventListener("click", () => {
      window.sfSfx?.click?.();
      ensureLobbyConnected();
      if (lobbyReady) wsSend(lobbyWs, "realtime:sf-lobby", "broadcast", { type: "broadcast", event: "lobby", payload: { type: "who", from: myClientId } });
      renderLobbyList();
    });

    const frRef = $("sf-friends-refresh");
    if (frRef) frRef.addEventListener("click", () => {
      window.sfSfx?.click?.();
      try { window.LavkaProfileBridge?.requestFriends?.(); } catch (_) {}
      renderFriendsList();
    });

    // HUD buttons
    $("sf-score-p1")?.addEventListener("click", () => bumpScore(1));
    $("sf-score-p2")?.addEventListener("click", () => bumpScore(2));
    $("sf-score-reset")?.addEventListener("click", () => bumpScore(0));
    $("sf-btn-mic")?.addEventListener("click", toggleMic);
    $("sf-btn-emote")?.addEventListener("click", () => {
      window.sfSfx?.click?.();
      const picker = $("sf-emote-picker");
      if (picker) picker.hidden = !picker.hidden;
    });
    document.querySelectorAll("[data-emote]").forEach((b) => {
      b.addEventListener("click", () => sendEmote(b.dataset.emote));
    });
    $("sf-sound-unlock")?.addEventListener("click", () => {
      window.sfSfx?.confirm?.();
      unlockGuestAudio();
    });

    // Incoming invite toast
    $("sf-inv-accept")?.addEventListener("click", () => {
      const toast = $("sf-invite-toast");
      if (toast) toast.hidden = true;
      if (pendingInvite?.code) {
        window.sfSfx?.confirm?.();
        window.sfJoinRoomFromLink(pendingInvite.code);
      }
    });
    $("sf-inv-decline")?.addEventListener("click", () => {
      window.sfSfx?.back?.();
      const toast = $("sf-invite-toast");
      if (toast) toast.hidden = true;
      pendingInvite = null;
    });

    // Touch keypad buttons for 4-digit code
    document.querySelectorAll("[data-digit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!codeInput) return;
        window.LavkaHapticBridge?.tick?.();
        window.sfSfx?.click?.();
        const d = btn.dataset.digit;
        if (d === "del") codeInput.value = codeInput.value.slice(0, -1);
        else if (codeInput.value.length < 4) codeInput.value += d;
      });
    });

    // Auto-join from URL ?room=XXXX
    try {
      const params = new URLSearchParams(window.location.search);
      const urlRoom = params.get("room");
      if (urlRoom && /^\d{4}$/.test(urlRoom)) {
        window.setTimeout(() => window.sfJoinRoomFromLink(urlRoom), 1200);
      }
    } catch (_) {}

    updatePill();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initUi);
  } else {
    initUi();
  }
})();
