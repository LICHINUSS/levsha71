"use strict";

/**
 * Superfighters Online Multiplayer v2 (Pro Edition):
 * - Offscreen crisp pixel stream canvas (4G / Standard / Wi-Fi 60 FPS) + adaptive anti-lag bitrate
 * - Unordered low-latency binary Input Bitmask + 150ms heartbeat (zero stuck keys)
 * - Auto-reconnect, host pause indicator, iPhone/browser audio auto-unlock
 * - Voice chat (toggleable mic), pixel emotes, VS intro banner, series scoreboard
 * - Party / Spectators (up to 3 remote guests: 1 Player 2 + 2 Spectators + 1-tap role swap)
 * - Open Lobby rooms, Lavka Friends invites & Share Link (?room=XXXX)
 */
(() => {
  const SUPABASE_WS =
    "wss://rzrdanmylecmkafgekye.supabase.co/realtime/v1/websocket" +
    "?apikey=sb_publishable_ELCLv7tzPupTFN0b7DpcnQ_viX4aUMS&vsn=1.0.0";

  const SHARE_BASE = "https://lichinuss.github.io/levsha71/play/superfighters/";

  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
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

  const QUALITY_PROFILES = {
    low:  { maxH: 360, fps: 24, bitrate: 750_000,   label: "4G" },
    med:  { maxH: 480, fps: 30, bitrate: 1_500_000, label: "НОРМА" },
    high: { maxH: 600, fps: 60, bitrate: 2_800_000, label: "WI-FI 60" },
  };

  const EMOTES = {
    fire:    "🔥 КРАСИВО!",
    haha:    "😂 ХА-ХА!",
    oops:    "😱 ОЙ!",
    rematch: "🤜 РЕВАНШ!",
  };

  const myClientId = "sf_" + Math.random().toString(36).slice(2, 10);
  let myNick = "ИГРОК";
  let myPlayerId = "";
  let lavkaFriends = [];

  // Role & room state
  let role = "none";          // "none" | "host" | "guest"
  let guestSubRole = "player2"; // "player2" | "spectator"
  let roomCode = "";
  let hostModeLabel = "БОЙ VS";
  let isPublicRoom = true;
  let streamQuality = "med";
  let adaptiveScale = 1.0;

  // Room signaling WebSocket
  let ws = null;
  let wsRef = 1;
  let hbTimer = 0;
  let sigAttempt = 0;
  let sigRetryTimer = 0;

  // Lobby WebSocket (open rooms + friend invites)
  let lobbyWs = null;
  let lobbyHb = 0;
  let lobbyReady = false;
  let adTimer = 0;
  const openRooms = new Map(); // code -> { code, hostNick, mode, players, ts }
  let pendingInvite = null;

  // Host multi-peer map (supports P2 + up to 2 spectators)
  const hostPeers = new Map(); // peerId -> { id, nick, role, pc, ctrlDc, inDc, lastSeq, rtt, voiceEl }
  let activeP2Id = null;

  // Guest single peer
  let guestPc = null;
  let guestCtrlDc = null;
  let guestInDc = null;
  let guestSeq = 1;
  let guestHbTimer = 0;
  let guestPingTimer = 0;
  let guestReconnectTries = 0;
  let guestReconnectTimer = 0;
  let guestManualLeave = false;
  let guestHostNick = "ИГРОК 1";
  let guestVoiceEl = null;

  // Shared stream canvas (Host)
  let streamCanvas = null;
  let streamCtx = null;
  let streamTrack = null;
  let streamMedia = null;
  let streamPumpTimer = 0;
  let statsTimer = 0;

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

  function setStatus(text, isError = false) {
    const el = $("sf-net-status");
    if (el) {
      el.textContent = text;
      el.classList.toggle("err", Boolean(isError));
    }
  }

  // -------------------------------------------------------------------------
  // HUD, VS Banner, Emotes & Party Roster
  // -------------------------------------------------------------------------
  function showVsBanner(p1Name, p2Name) {
    const el = $("sf-vs-banner");
    const n1 = $("sf-vs-p1");
    const n2 = $("sf-vs-p2");
    if (!el || !n1 || !n2) return;
    n1.textContent = shortNick(p1Name, "ИГРОК 1").toUpperCase();
    n2.textContent = shortNick(p2Name, "ИГРОК 2").toUpperCase();
    el.hidden = false;
    window.sfSfx?.vs();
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
    window.sfSfx?.emote();
    if (emoteTimer) window.clearTimeout(emoteTimer);
    emoteTimer = window.setTimeout(() => { el.hidden = true; }, 2200);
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
    if (s1El) {
      s1El.textContent = String(scoreP1);
      s1El.disabled = role !== "host";
    }
    if (s2El) {
      s2El.textContent = String(scoreP2);
      s2El.disabled = role !== "host";
    }
    if (resetEl) resetEl.hidden = role !== "host";

    if (sigEl) {
      const rtt = role === "host" ? (p2Peer?.rtt || 0) : lastRttMs;
      if (role === "guest" && guestSubRole === "spectator") {
        sigEl.textContent = `👁${rtt ? ` ${rtt}мс` : ""}`;
        sigEl.className = "sf-hud-sig";
      } else if (rtt > 0) {
        sigEl.textContent = `● ${rtt}мс`;
        sigEl.className = "sf-hud-sig" + (rtt > 160 ? " bad" : rtt > 85 ? " warn" : "");
      } else {
        sigEl.textContent = "● ONLINE";
        sigEl.className = "sf-hud-sig";
      }
    }

    if (micBtn) {
      micBtn.classList.toggle("mic-on", micEnabled);
      micBtn.classList.toggle("mic-muted", !micEnabled);
    }
  }

  function renderPartyList() {
    const box = $("sf-party-box");
    const list = $("sf-party-list");
    if (!box || !list) return;
    if (role !== "host") {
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

  function updatePill() {
    const pill = $("sf-btn-online");
    if (pill) {
      if (role === "host") {
        const p2 = activeP2Id ? hostPeers.get(activeP2Id) : null;
        pill.textContent = hostPeers.size > 0
          ? `🟢 ${roomCode}${p2?.rtt ? ` · ${p2.rtt}мс` : ""}`
          : `🟡 ${roomCode}`;
        pill.classList.add("online-active");
      } else if (role === "guest") {
        pill.textContent = peerConnected
          ? `🟢 ${guestSubRole === "spectator" ? "ЗРИТ." : "P2"}${lastRttMs ? ` · ${lastRttMs}мс` : ""}`
          : `🟡 ${roomCode}…`;
        pill.classList.add("online-active");
      } else {
        pill.textContent = "ОНЛАЙН";
        pill.classList.remove("online-active");
      }
    }

    const activeBox = $("sf-online-active-box");
    const chooseBox = $("sf-online-choose-box");
    if (activeBox && chooseBox) {
      const inRoom = role !== "none";
      activeBox.hidden = !inRoom;
      chooseBox.hidden = inRoom;
    }
    const liveQual = $("sf-host-live-qual");
    if (liveQual) liveQual.hidden = role !== "host";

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

    document.querySelectorAll("[data-qual]").forEach((b) => {
      b.classList.toggle("active", b.dataset.qual === streamQuality);
    });

    renderPartyList();
    updateHud();
    window.sfControls?.refreshUi();
  }

  // -------------------------------------------------------------------------
  // Host Offscreen Crisp Pixel Stream Canvas (no 3K GPU choke!)
  // -------------------------------------------------------------------------
  function stopStreamPump() {
    if (streamPumpTimer) {
      window.clearInterval(streamPumpTimer);
      streamPumpTimer = 0;
    }
    if (streamTrack) {
      try { streamTrack.stop(); } catch (_) {}
      streamTrack = null;
    }
    streamMedia = null;
  }

  function ensureHostVideoStream() {
    const prof = QUALITY_PROFILES[streamQuality] || QUALITY_PROFILES.med;
    if (!streamCanvas) {
      streamCanvas = document.createElement("canvas");
      streamCtx = streamCanvas.getContext("2d", { alpha: false, desynchronized: true });
    }
    const drawFrame = () => {
      const src = window.__sfFindCanvas?.();
      if (!src || !src.width || !src.height) return;
      const aspect = src.width / src.height;
      const th = Math.min(prof.maxH, src.height);
      const tw = Math.max(320, Math.round(th * aspect) & ~1);
      const eh = Math.max(240, Math.round(th) & ~1);
      if (streamCanvas.width !== tw || streamCanvas.height !== eh) {
        streamCanvas.width = tw;
        streamCanvas.height = eh;
      }
      if (streamCtx) {
        streamCtx.imageSmoothingEnabled = false;
        try { streamCtx.drawImage(src, 0, 0, tw, eh); } catch (_) {}
      }
    };

    drawFrame();
    if (!streamMedia && typeof streamCanvas.captureStream === "function") {
      streamMedia = streamCanvas.captureStream(prof.fps);
      streamTrack = streamMedia.getVideoTracks()[0] || null;
      if (streamTrack && "contentHint" in streamTrack) {
        try { streamTrack.contentHint = "detail"; } catch (_) {}
      }
    }
    if (streamPumpTimer) window.clearInterval(streamPumpTimer);
    streamPumpTimer = window.setInterval(() => {
      if (document.visibilityState === "visible" && hostPeers.size > 0) drawFrame();
    }, Math.max(16, Math.round(1000 / prof.fps)));

    return streamMedia;
  }

  function applyHostBitrateToAll() {
    const prof = QUALITY_PROFILES[streamQuality] || QUALITY_PROFILES.med;
    const targetBps = Math.max(350_000, Math.round(prof.bitrate * adaptiveScale));
    for (const p of hostPeers.values()) {
      if (!p.pc) continue;
      for (const sender of p.pc.getSenders()) {
        if (sender.track && sender.track.kind === "video") {
          try {
            const params = sender.getParameters();
            if (!params.encodings || !params.encodings.length) params.encodings = [{}];
            params.encodings[0].maxBitrate = targetBps;
            params.encodings[0].maxFramerate = prof.fps;
            sender.setParameters(params).catch(() => {});
          } catch (_) {}
        }
      }
    }
  }

  function startAdaptiveStatsMonitor() {
    if (statsTimer) window.clearInterval(statsTimer);
    statsTimer = window.setInterval(async () => {
      if (role !== "host" || hostPeers.size === 0) return;
      let worstLoss = 0;
      let worstRtt = 0;
      for (const p of hostPeers.values()) {
        if (!p.pc || p.pc.connectionState !== "connected") continue;
        try {
          const stats = await p.pc.getStats();
          stats.forEach((s) => {
            if (s.type === "remote-inbound-rtp" && s.kind === "video") {
              if (typeof s.fractionLost === "number") worstLoss = Math.max(worstLoss, s.fractionLost);
              if (typeof s.roundTripTime === "number") worstRtt = Math.max(worstRtt, s.roundTripTime * 1000);
            }
          });
        } catch (_) {}
      }
      if (worstLoss > 0.04 || worstRtt > 220) {
        adaptiveScale = Math.max(0.55, adaptiveScale - 0.15);
        applyHostBitrateToAll();
      } else if (adaptiveScale < 1.0 && worstLoss < 0.01 && worstRtt < 120) {
        adaptiveScale = Math.min(1.0, adaptiveScale + 0.1);
        applyHostBitrateToAll();
      }
    }, 2500);
  }

  // -------------------------------------------------------------------------
  // Voice Chat (Optional Toggleable Mic over WebRTC)
  // -------------------------------------------------------------------------
  async function toggleMic() {
    window.LavkaHapticBridge?.tick();
    window.sfSfx?.toggle();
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
            setStatus("Сервер комнат не отвечает. Проверьте интернет.", true);
          }
        }
      }, 4500);

      sock.onopen = () => {
        if (ws !== sock) return;
        wsSend(sock, topic, "phx_join", {
          config: { broadcast: { self: false, ack: false }, presence: { key: myClientId } },
        });
        if (hbTimer) window.clearInterval(hbTimer);
        hbTimer = window.setInterval(() => wsSend(sock, "phoenix", "heartbeat", {}), 22000);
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

  function closeSignaling() {
    if (sigRetryTimer) { window.clearTimeout(sigRetryTimer); sigRetryTimer = 0; }
    if (hbTimer) { window.clearInterval(hbTimer); hbTimer = 0; }
    if (ws) {
      const prev = ws;
      ws = null;
      try { prev.close(); } catch (_) {}
    }
  }

  // -------------------------------------------------------------------------
  // Open Lobby & Friend Invites Channel (realtime:sf-lobby)
  // -------------------------------------------------------------------------
  function ensureLobbyConnected() {
    if (lobbyWs && (lobbyWs.readyState === WebSocket.OPEN || lobbyWs.readyState === WebSocket.CONNECTING)) return;
    const topic = "realtime:sf-lobby";
    const sock = new WebSocket(SUPABASE_WS);
    lobbyWs = sock;

    sock.onopen = () => {
      if (lobbyWs !== sock) return;
      wsSend(sock, topic, "phx_join", {
        config: { broadcast: { self: false, ack: false } },
      });
      if (lobbyHb) window.clearInterval(lobbyHb);
      lobbyHb = window.setInterval(() => wsSend(sock, "phoenix", "heartbeat", {}), 24000);
    };

    sock.onmessage = (evt) => {
      if (lobbyWs !== sock) return;
      let msg;
      try { msg = JSON.parse(evt.data); } catch (_) { return; }
      if (msg.event === "phx_reply" && msg.topic === topic && msg.payload?.status === "ok") {
        lobbyReady = true;
        wsSend(sock, topic, "broadcast", { type: "broadcast", event: "lobby", payload: { type: "who", from: myClientId } });
        if (role === "host" && isPublicRoom) publishRoomAd();
        return;
      }
      if (msg.event === "broadcast" && msg.payload?.event === "lobby") {
        const d = msg.payload.payload;
        if (!d || d.from === myClientId) return;
        if (d.type === "who" && role === "host" && isPublicRoom) {
          publishRoomAd();
        } else if (d.type === "room_ad" && d.code) {
          openRooms.set(d.code, Object.assign({}, d, { ts: Date.now() }));
          renderLobbyList();
        } else if (d.type === "room_gone" && d.code) {
          openRooms.delete(d.code);
          renderLobbyList();
        } else if (d.type === "invite" && d.code) {
          const matchId = myPlayerId && d.toId && String(d.toId) === String(myPlayerId);
          const matchNick = myNick && d.toNick && myNick.toLowerCase() === String(d.toNick).toLowerCase();
          if (matchId || matchNick) {
            showIncomingInvite(d);
          }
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
    if (!lobbyReady || role !== "host" || !isPublicRoom || !roomCode) return;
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
        window.sfSfx?.confirm();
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
        : "Список друзей доступен в Android-приложении с профилем «Лавки Левши». В браузере используйте «Поделиться ссылкой»!";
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
        window.sfSfx?.confirm();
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

    if (role !== "host") {
      startHost(() => sendNow());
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
    window.sfSfx?.invite();
  }

  // -------------------------------------------------------------------------
  // Host Multi-Peer WebRTC Management
  // -------------------------------------------------------------------------
  function closeHostPeer(peerId) {
    const p = hostPeers.get(peerId);
    if (!p) return;
    hostPeers.delete(peerId);
    if (p.voiceEl) { try { p.voiceEl.remove(); } catch (_) {} }
    try { p.ctrlDc?.close(); } catch (_) {}
    try { p.inDc?.close(); } catch (_) {}
    try { p.pc?.close(); } catch (_) {}
    if (activeP2Id === peerId) {
      window.sfControls?.releaseRemoteP2();
      activeP2Id = null;
      // Auto-promote first spectator if available
      const next = hostPeers.values().next().value;
      if (next) promoteSpectatorToP2(next.id);
    }
    if (hostPeers.size === 0) {
      stopStreamPump();
      if (statsTimer) { window.clearInterval(statsTimer); statsTimer = 0; }
    }
    publishRoomAd();
    updatePill();
  }

  function closeAllHostPeers() {
    for (const id of Array.from(hostPeers.keys())) closeHostPeer(id);
    stopStreamPump();
    if (statsTimer) { window.clearInterval(statsTimer); statsTimer = 0; }
  }

  function sendCtrlToPeer(p, obj) {
    if (p?.ctrlDc && p.ctrlDc.readyState === "open") {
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
      window.sfControls?.releaseRemoteP2();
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

  async function acceptHostPeer(peerId, peerNick) {
    if (hostPeers.has(peerId)) closeHostPeer(peerId);
    if (hostPeers.size >= 3) {
      broadcastRoom({ type: "full", to: peerId });
      return;
    }

    const assignedRole = activeP2Id ? "spectator" : "player2";
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const p = { id: peerId, nick: peerNick || (assignedRole === "player2" ? "ИГРОК 2" : "ЗРИТЕЛЬ"), role: assignedRole, pc, ctrlDc: null, inDc: null, lastSeq: 0, rtt: 0, voiceEl: null };
    hostPeers.set(peerId, p);
    if (assignedRole === "player2") activeP2Id = peerId;

    pc.onicecandidate = (e) => {
      if (e.candidate) broadcastRoom({ type: "ice", to: peerId, candidate: e.candidate.toJSON() });
    };

    pc.ontrack = (e) => {
      if (e.track.kind === "audio") {
        const s = (e.streams && e.streams[0]) || new MediaStream([e.track]);
        p.voiceEl = attachVoicePlayback(s, p.voiceEl);
      }
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === "connected") {
        setStatus(assignedRole === "player2" ? `${p.nick} подключён как Игрок 2!` : `${p.nick} смотрит бой (Зритель).`);
        if (assignedRole === "player2") {
          showVsBanner(myNick, p.nick);
        }
        publishRoomAd();
        updatePill();
      } else if (st === "disconnected") {
        try { pc.restartIce(); } catch (_) {}
      } else if (st === "failed" || st === "closed") {
        closeHostPeer(peerId);
      }
    };

    // Attach crisp offscreen video stream + game Web Audio + optional mic
    const vStream = ensureHostVideoStream();
    if (vStream) {
      for (const track of vStream.getVideoTracks()) pc.addTrack(track, vStream);
    }
    const aStream = window.__sfGetAudioStream?.();
    if (aStream) {
      for (const track of aStream.getAudioTracks()) pc.addTrack(track, aStream);
    }
    if (micStream) {
      for (const track of micStream.getAudioTracks()) pc.addTrack(track, micStream);
    }
    applyHostBitrateToAll();
    startAdaptiveStatsMonitor();

    // Channel 1: Reliable control channel (pings, score, emotes, pause, roles)
    const ctrlDc = pc.createDataChannel("sf-ctrl", { ordered: true });
    p.ctrlDc = ctrlDc;
    ctrlDc.onopen = () => {
      sendCtrlToPeer(p, { t: "meta", hostNick: myNick, role: p.role, s1: scoreP1, s2: scoreP2 });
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
        window.sfControls?.setRemoteP2(d.a, Boolean(d.p));
      }
    };

    // Channel 2: Unordered zero-retransmit binary channel for low-latency Input Bitmask!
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
          window.sfControls?.applyRemoteP2Mask(mask);
        }
      }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    broadcastRoom({ type: "offer", to: peerId, sdp: offer, hostNick: myNick, assignedRole });
  }

  // -------------------------------------------------------------------------
  // Guest WebRTC Management (with Auto-Reconnect & iPhone Audio Unlock)
  // -------------------------------------------------------------------------
  function closeGuestPeer() {
    if (guestHbTimer) { window.clearInterval(guestHbTimer); guestHbTimer = 0; }
    if (guestPingTimer) { window.clearInterval(guestPingTimer); guestPingTimer = 0; }
    if (guestReconnectTimer) { window.clearTimeout(guestReconnectTimer); guestReconnectTimer = 0; }
    if (guestVoiceEl) { try { guestVoiceEl.remove(); } catch (_) {} guestVoiceEl = null; }
    try { guestCtrlDc?.close(); } catch (_) {}
    try { guestInDc?.close(); } catch (_) {}
    try { guestPc?.close(); } catch (_) {}
    guestCtrlDc = null;
    guestInDc = null;
    guestPc = null;
    peerConnected = false;
    lastRttMs = 0;

    const wrap = $("remote-video-wrap");
    const vid = $("remote-video");
    const unlockBtn = $("sf-sound-unlock");
    const pauseEl = $("sf-host-pause");
    if (vid) { vid.srcObject = null; vid.hidden = true; }
    if (wrap) wrap.hidden = true;
    if (unlockBtn) unlockBtn.hidden = true;
    if (pauseEl) pauseEl.hidden = true;
    window.sfSetGuestStreamMode?.(false);
  }

  function unlockGuestAudio() {
    const vid = $("remote-video");
    const unlockBtn = $("sf-sound-unlock");
    if (vid && !vid.hidden && vid.muted) {
      vid.muted = false;
      vid.play().catch(() => {});
    }
    if (unlockBtn) unlockBtn.hidden = true;
  }

  function createGuestPeer(hostNick) {
    closeGuestPeer();
    if (hostNick) guestHostNick = hostNick;
    guestPc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    guestPc.onicecandidate = (e) => {
      if (e.candidate) broadcastRoom({ type: "ice", candidate: e.candidate.toJSON() });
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
            if (role === "guest" && !guestManualLeave) {
              broadcastRoom({ type: "join", nick: myNick });
            }
          }, 1200);
        } else {
          setStatus("Связь потеряна. Попробуйте подключиться снова.", true);
        }
      }
    };

    const remoteStream = new MediaStream();
    guestPc.ontrack = (e) => {
      // Minimize video decode/jitter delay on guest
      try {
        if (e.receiver && "playoutDelayHint" in e.receiver) e.receiver.playoutDelayHint = 0;
        if (e.receiver && "jitterBufferTarget" in e.receiver) e.receiver.jitterBufferTarget = 0;
      } catch (_) {}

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
        vid.hidden = false;
        wrap.hidden = false;
        vid.muted = false;
        const p = vid.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            // Autoplay blocked with sound (iPhone/Safari): play muted & show 1-tap unlock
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
          // 150ms Input State Heartbeat — guarantees zero stuck keys on mobile networks!
          guestHbTimer = window.setInterval(() => {
            if (role === "guest" && guestSubRole === "player2" && guestInDc?.readyState === "open") {
              const mask = window.sfControls?.getGuestMask?.() || 0;
              sendBinaryMask(mask);
            }
          }, 150);
        };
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
            try { ch.send(JSON.stringify({ t: "rtt", ms: lastRttMs })); } catch (_) {}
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
            window.sfSfx?.confirm();
            updatePill();
          } else if (d.t === "score") {
            scoreP1 = d.s1 || 0;
            scoreP2 = d.s2 || 0;
            window.sfSfx?.score();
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
      }
    };

    if (micStream) {
      for (const track of micStream.getAudioTracks()) guestPc.addTrack(track, micStream);
    }
    return guestPc;
  }

  function sendBinaryMask(mask) {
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
  // Signaling Dispatcher
  // -------------------------------------------------------------------------
  async function handleSignal(data) {
    if (role === "host") {
      if (data.type === "join") {
        setStatus(`${shortNick(data.nick, "Игрок")} подключается…`);
        await acceptHostPeer(data.from, data.nick);
      } else if (data.type === "answer" && data.sdp) {
        const p = hostPeers.get(data.from);
        if (p?.pc) await p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      } else if (data.type === "reoffer" && data.sdp) {
        const p = hostPeers.get(data.from);
        if (p?.pc) {
          await p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          const ans = await p.pc.createAnswer();
          await p.pc.setLocalDescription(ans);
          broadcastRoom({ type: "reanswer", to: p.id, sdp: ans });
        }
      } else if (data.type === "reanswer" && data.sdp) {
        const p = hostPeers.get(data.from);
        if (p?.pc) await p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      } else if (data.type === "ice" && data.candidate) {
        const p = hostPeers.get(data.from);
        if (p?.pc) { try { await p.pc.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch (_) {} }
      } else if (data.type === "leave") {
        closeHostPeer(data.from);
        setStatus("Участник вышел из комнаты.");
      }
    } else if (role === "guest") {
      if (data.type === "full") {
        disconnect();
        setStatus("Комната переполнена (максимум 4 участника).", true);
      } else if (data.type === "offer" && data.sdp) {
        guestSubRole = data.assignedRole || "player2";
        setStatus("Подключаем экран хоста…");
        const peer = createGuestPeer(data.hostNick);
        await peer.setRemoteDescription(new RTCSessionDescription(data.sdp));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        broadcastRoom({ type: "answer", sdp: answer });
      } else if (data.type === "reoffer" && data.sdp && guestPc) {
        await guestPc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        const answer = await guestPc.createAnswer();
        await guestPc.setLocalDescription(answer);
        broadcastRoom({ type: "reanswer", sdp: answer });
      } else if (data.type === "reanswer" && data.sdp && guestPc) {
        await guestPc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      } else if (data.type === "ice" && guestPc && data.candidate) {
        try { await guestPc.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch (_) {}
      } else if (data.type === "leave") {
        guestManualLeave = true;
        disconnect();
        setStatus("Хост закрыл комнату.", true);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Public Lifecycle & Actions
  // -------------------------------------------------------------------------
  function startHost(onOpened) {
    disconnect();
    role = "host";
    scoreP1 = 0;
    scoreP2 = 0;
    adaptiveScale = 1.0;
    const code = String(1000 + Math.floor(Math.random() * 9000));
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

  function startGuest(codeRaw) {
    const code = String(codeRaw || "").replace(/\D/g, "").slice(0, 4);
    if (code.length !== 4) {
      setStatus("Введите 4 цифры кода комнаты", true);
      return;
    }
    disconnect();
    role = "guest";
    guestManualLeave = false;
    guestReconnectTries = 0;
    guestSubRole = "player2";
    updatePill();
    connectSignaling(code, () => {
      setStatus(`Ищем комнату ${code}…`);
      broadcastRoom({ type: "join", nick: myNick });
      let tries = 0;
      const retry = window.setInterval(() => {
        tries++;
        if (role !== "guest" || peerConnected || guestPc || tries > 5) {
          window.clearInterval(retry);
          return;
        }
        broadcastRoom({ type: "join", nick: myNick });
      }, 1500);
    });
  }

  function disconnect() {
    guestManualLeave = true;
    if (adTimer) { window.clearInterval(adTimer); adTimer = 0; }
    if (role === "host") unpublishRoomAd();
    if (role !== "none") {
      try { broadcastRoom({ type: "leave" }); } catch (_) {}
    }
    closeAllHostPeers();
    closeGuestPeer();
    closeSignaling();
    stopMic();
    role = "none";
    roomCode = "";
    scoreP1 = 0;
    scoreP2 = 0;
    setStatus("Выберите: создать комнату, войти по коду или выбрать открытую комнату.");
    updatePill();
  }

  function sendEmote(key) {
    if (!EMOTES[key]) return;
    showEmoteToast(myNick, key);
    if (role === "host") {
      broadcastCtrlAll({ t: "emote", nick: myNick, k: key });
    } else if (role === "guest" && guestCtrlDc?.readyState === "open") {
      try { guestCtrlDc.send(JSON.stringify({ t: "emote", k: key })); } catch (_) {}
    }
    const picker = $("sf-emote-picker");
    if (picker) picker.hidden = true;
  }

  function bumpScore(who) {
    if (role !== "host") return;
    window.LavkaHapticBridge?.tick();
    window.sfSfx?.score();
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
    window.sfSfx?.confirm();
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
      btn.textContent = "ССЫЛКА СКОПИРОВАНА ✓";
      window.setTimeout(() => { btn.textContent = "🔗 ПОДЕЛИТЬСЯ ССЫЛКОЙ"; }, 1600);
    }
  }

  function switchOnlineTab(tabName) {
    document.querySelectorAll("[data-otab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.otab === tabName);
    });
    document.querySelectorAll("[data-opanel]").forEach((p) => {
      p.hidden = p.dataset.opanel !== tabName;
    });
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

  // Host pause sync
  document.addEventListener("visibilitychange", () => {
    if (role === "host" && hostPeers.size > 0) {
      broadcastCtrlAll({ t: "pause", v: document.visibilityState !== "visible" ? 1 : 0 });
    }
  });

  // Expose profile & deep-link hooks for Android / Web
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
    getCode: () => roomCode,
    unlockGuestAudio,
    sendInputMask(mask, action, pressed) {
      if (role !== "guest" || guestSubRole !== "player2") return;
      if (guestInDc && guestInDc.readyState === "open") {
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
    disconnect,
  };

  // -------------------------------------------------------------------------
  // UI Wiring
  // -------------------------------------------------------------------------
  function initUi() {
    const modal = $("online-modal");
    const openBtn = $("sf-btn-online");
    const closeBtn = $("sf-online-close");
    const hostBtn = $("sf-btn-host");
    const joinBtn = $("sf-btn-join");
    const leaveBtn = $("sf-btn-leave");
    const copyBtn = $("sf-btn-copy");
    const shareBtn = $("sf-btn-share");
    const codeInput = $("sf-join-code");
    const pubToggle = $("sf-opt-public");

    if (openBtn && modal) {
      openBtn.addEventListener("click", () => {
        window.LavkaHapticBridge?.tick();
        window.sfSfx?.click();
        window.sfControls?.exitEditMode?.();
        modal.hidden = false;
        ensureLobbyConnected();
        updatePill();
      });
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener("click", () => { window.sfSfx?.back(); modal.hidden = true; window.sfFocusPlayer?.(); });
    }
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) { window.sfSfx?.back(); modal.hidden = true; window.sfFocusPlayer?.(); }
      });
    }

    document.querySelectorAll("[data-otab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.LavkaHapticBridge?.tick();
        window.sfSfx?.click();
        switchOnlineTab(btn.dataset.otab);
      });
    });

    document.querySelectorAll("[data-hmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.sfSfx?.toggle();
        hostModeLabel = btn.dataset.hmode;
        document.querySelectorAll("[data-hmode]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    document.querySelectorAll("[data-qual]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.sfSfx?.toggle();
        streamQuality = btn.dataset.qual;
        adaptiveScale = 1.0;
        if (role === "host" && hostPeers.size > 0) {
          ensureHostVideoStream();
          applyHostBitrateToAll();
        }
        updatePill();
      });
    });

    if (pubToggle) {
      pubToggle.addEventListener("change", () => {
        window.sfSfx?.toggle();
        isPublicRoom = pubToggle.checked;
        if (role === "host") {
          if (isPublicRoom) publishRoomAd();
          else unpublishRoomAd();
        }
      });
    }

    if (hostBtn) hostBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick(); window.sfSfx?.confirm(); startHost(); });
    if (joinBtn) joinBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick(); window.sfSfx?.confirm(); startGuest(codeInput?.value); });
    if (leaveBtn) leaveBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick(); window.sfSfx?.back(); disconnect(); });
    if (shareBtn) shareBtn.addEventListener("click", shareRoomLink);
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        if (!roomCode) return;
        window.sfSfx?.confirm();
        try { navigator.clipboard?.writeText(roomCode); } catch (_) {}
        copyBtn.textContent = "СКОПИРОВАНО ✓";
        window.setTimeout(() => { copyBtn.textContent = "📋 КОД"; }, 1400);
      });
    }

    const lobbyRef = $("sf-lobby-refresh");
    if (lobbyRef) lobbyRef.addEventListener("click", () => {
      window.sfSfx?.click();
      ensureLobbyConnected();
      if (lobbyReady) wsSend(lobbyWs, "realtime:sf-lobby", "broadcast", { type: "broadcast", event: "lobby", payload: { type: "who", from: myClientId } });
      renderLobbyList();
    });

    const frRef = $("sf-friends-refresh");
    if (frRef) frRef.addEventListener("click", () => {
      window.sfSfx?.click();
      try { window.LavkaProfileBridge?.requestFriends?.(); } catch (_) {}
      renderFriendsList();
    });

    // HUD buttons (score, mic, emotes, audio unlock)
    $("sf-score-p1")?.addEventListener("click", () => bumpScore(1));
    $("sf-score-p2")?.addEventListener("click", () => bumpScore(2));
    $("sf-score-reset")?.addEventListener("click", () => bumpScore(0));
    $("sf-btn-mic")?.addEventListener("click", toggleMic);
    $("sf-btn-emote")?.addEventListener("click", () => {
      window.sfSfx?.click();
      const picker = $("sf-emote-picker");
      if (picker) picker.hidden = !picker.hidden;
    });
    document.querySelectorAll("[data-emote]").forEach((b) => {
      b.addEventListener("click", () => sendEmote(b.dataset.emote));
    });
    $("sf-sound-unlock")?.addEventListener("click", () => {
      window.sfSfx?.confirm();
      unlockGuestAudio();
    });

    // Incoming invite toast
    $("sf-inv-accept")?.addEventListener("click", () => {
      const toast = $("sf-invite-toast");
      if (toast) toast.hidden = true;
      if (pendingInvite?.code) {
        window.sfSfx?.confirm();
        window.sfJoinRoomFromLink(pendingInvite.code);
      }
    });
    $("sf-inv-decline")?.addEventListener("click", () => {
      window.sfSfx?.back();
      const toast = $("sf-invite-toast");
      if (toast) toast.hidden = true;
      pendingInvite = null;
    });

    // Touch keypad buttons for 4-digit code
    document.querySelectorAll("[data-digit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!codeInput) return;
        window.LavkaHapticBridge?.tick();
        window.sfSfx?.click();
        const d = btn.dataset.digit;
        if (d === "del") codeInput.value = codeInput.value.slice(0, -1);
        else if (codeInput.value.length < 4) codeInput.value += d;
      });
    });

    // Auto-join from URL ?room=XXXX (Web / iPhone invite link!)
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
