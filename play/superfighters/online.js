"use strict";

/**
 * Superfighters Online Multiplayer (Room Code + Live Screen Stream + Low-Latency P2 Input)
 * - Signaling: Supabase Realtime Broadcast over WebSocket (instant, zero-schema, room code topic)
 * - Media + Controls: WebRTC RTCPeerConnection (30fps canvas video + live Web Audio + RTCDataChannel)
 */
(() => {
  const SUPABASE_WS =
    "wss://rzrdanmylecmkafgekye.supabase.co/realtime/v1/websocket" +
    "?apikey=sb_publishable_ELCLv7tzPupTFN0b7DpcnQ_viX4aUMS&vsn=1.0.0";

  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
    // Free public OpenRelay TURN servers (UDP + TCP + TLS 443) for strict mobile NATs
    {
      urls: [
        "turn:openrelay.metered.ca:80",
        "turn:openrelay.metered.ca:443",
        "turn:openrelay.metered.ca:443?transport=tcp",
      ],
      username: "openrelayproject",
      credential: "openrelayproject",
    },
  ];

  const myClientId = "sf_" + Math.random().toString(36).slice(2, 10);

  let role = "none";       // "none" | "host" | "guest"
  let roomCode = "";
  let ws = null;
  let wsRef = 1;
  let hbTimer = 0;
  let pc = null;
  let dc = null;
  let pingTimer = 0;
  let lastRttMs = 0;
  let peerConnected = false;
  let joinedCode = "";

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function setStatus(text, isError = false) {
    const el = $("sf-net-status");
    if (el) {
      el.textContent = text;
      el.classList.toggle("err", Boolean(isError));
    }
  }

  function updatePill() {
    const pill = $("sf-btn-online");
    if (!pill) return;
    if (role === "host") {
      pill.textContent = peerConnected
        ? `🟢 ${roomCode}${lastRttMs ? ` · ${lastRttMs}мс` : ""}`
        : `🟡 КОД ${roomCode}`;
      pill.classList.add("online-active");
    } else if (role === "guest") {
      pill.textContent = peerConnected
        ? `🟢 ИГРОК 2${lastRttMs ? ` · ${lastRttMs}мс` : ""}`
        : `🟡 ${roomCode}…`;
      pill.classList.add("online-active");
    } else {
      pill.textContent = "🌐 ОНЛАЙН";
      pill.classList.remove("online-active");
    }

    const activeBox = $("sf-online-active-box");
    const chooseBox = $("sf-online-choose-box");
    if (activeBox && chooseBox) {
      const inRoom = role !== "none";
      activeBox.hidden = !inRoom;
      chooseBox.hidden = inRoom;
    }
    const bigCode = $("sf-room-code-big");
    if (bigCode) bigCode.textContent = roomCode || "----";
    const roleHint = $("sf-room-role-hint");
    if (roleHint) {
      if (role === "host") {
        roleHint.textContent = peerConnected
          ? "Игрок 2 подключён! Закройте окно и выберите «2 ИГРОКА» в меню игры."
          : "Передайте этот 4-значный код другу. Как только он войдёт, откройте «2 ИГРОКА» в игре.";
      } else if (role === "guest") {
        roleHint.textContent = peerConnected
          ? "Вы подключены как Игрок 2! Закройте окно и играйте."
          : "Подключаемся к комнате хоста…";
      }
    }
    window.sfControls?.refreshUi();
  }

  // -------------------------------------------------------------------------
  // Supabase Realtime Broadcast Channel (Phoenix protocol v1)
  // -------------------------------------------------------------------------
  function wsSend(topic, event, payload) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const msg = JSON.stringify({ topic, event, payload, ref: String(wsRef++) });
    ws.send(msg);
  }

  function broadcast(payload) {
    if (!roomCode) return;
    wsSend(`realtime:sf-room-${roomCode}`, "broadcast", {
      type: "broadcast",
      event: "sig",
      payload: Object.assign({ from: myClientId }, payload),
    });
  }

  let sigAttempt = 0;
  let sigRetryTimer = 0;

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
          if (sigAttempt < 4) {
            sigRetryTimer = window.setTimeout(openSocket, 800);
          } else {
            setStatus("Сервер комнат не отвечает. Проверьте интернет.", true);
          }
        }
      }, 4500);

      sock.onopen = () => {
        if (ws !== sock) return;
        wsSend(topic, "phx_join", {
          config: {
            broadcast: { self: false, ack: false },
            presence: { key: myClientId },
          },
        });
        if (hbTimer) window.clearInterval(hbTimer);
        hbTimer = window.setInterval(() => {
          wsSend("phoenix", "heartbeat", {});
        }, 24000);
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
          handleSignal(data).catch((e) => {
            console.error("[sf-online] signal err", e);
          });
        }
      };

      sock.onerror = () => {
        if (ws !== sock) return;
        if (!joinedOk && sigAttempt < 4) {
          window.clearTimeout(joinTimeout);
          try { sock.close(); } catch (_) {}
          sigRetryTimer = window.setTimeout(openSocket, 900);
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
  // WebRTC Peer Connection
  // -------------------------------------------------------------------------
  function closePeer() {
    if (pingTimer) { window.clearInterval(pingTimer); pingTimer = 0; }
    if (dc) {
      try { dc.close(); } catch (_) {}
      dc = null;
    }
    if (pc) {
      try { pc.close(); } catch (_) {}
      pc = null;
    }
    peerConnected = false;
    lastRttMs = 0;
    window.sfControls?.releaseRemoteP2();
    const wrap = $("remote-video-wrap");
    const vid = $("remote-video");
    if (vid) {
      vid.srcObject = null;
      vid.hidden = true;
    }
    if (wrap) wrap.hidden = true;
    window.sfSetGuestStreamMode?.(false);
  }

  function createPeer() {
    closePeer();
    pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        broadcast({ type: "ice", candidate: e.candidate.toJSON() });
      }
    };

    pc.onconnectionstatechange = () => {
      if (!pc) return;
      const st = pc.connectionState;
      if (st === "connected") {
        peerConnected = true;
        setStatus(role === "host" ? "Игрок 2 подключён!" : "Подключено к хосту!");
        updatePill();
        if (role === "guest") {
          const modal = $("online-modal");
          if (modal) modal.hidden = true;
        }
      } else if (st === "disconnected") {
        setStatus("Связь просела, восстанавливаем…");
        if (role === "host" && typeof pc.restartIce === "function") {
          try { pc.restartIce(); } catch (_) {}
        }
      } else if (st === "failed") {
        peerConnected = false;
        window.sfControls?.releaseRemoteP2();
        setStatus("Не удалось соединить устройства. Попробуйте пересоздать комнату или сменить сеть.", true);
        updatePill();
      }
    };

    if (role === "host") {
      // Capture Ruffle WebGL canvas at 30 FPS + live Web Audio tap
      const canvas = window.__sfFindCanvas?.();
      if (canvas && typeof canvas.captureStream === "function") {
        const vStream = canvas.captureStream(30);
        for (const track of vStream.getVideoTracks()) {
          const sender = pc.addTrack(track, vStream);
          try {
            const p = sender.getParameters();
            if (!p.encodings || !p.encodings.length) p.encodings = [{}];
            p.encodings[0].maxBitrate = 1_800_000;
            p.encodings[0].maxFramerate = 30;
            sender.setParameters(p).catch(() => {});
          } catch (_) {}
        }
      }
      const aStream = window.__sfGetAudioStream?.();
      if (aStream) {
        for (const track of aStream.getAudioTracks()) {
          pc.addTrack(track, aStream);
        }
      }

      dc = pc.createDataChannel("sf-input", { ordered: true });
      setupDataChannel(dc);
    } else if (role === "guest") {
      const remoteStream = new MediaStream();
      pc.ontrack = (e) => {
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
        if (vid && wrap) {
          vid.srcObject = remoteStream;
          vid.hidden = false;
          wrap.hidden = false;
          vid.play().catch(() => {});
        }
        window.sfSetGuestStreamMode?.(true);
      };
      pc.ondatachannel = (e) => {
        dc = e.channel;
        setupDataChannel(dc);
      };
    }

    return pc;
  }

  function setupDataChannel(channel) {
    channel.onopen = () => {
      peerConnected = true;
      updatePill();
      if (role === "guest") {
        pingTimer = window.setInterval(() => {
          if (dc && dc.readyState === "open") {
            dc.send(JSON.stringify({ t: "ping", ts: Date.now() }));
          }
        }, 2000);
      }
    };
    channel.onclose = () => {
      peerConnected = false;
      window.sfControls?.releaseRemoteP2();
      updatePill();
    };
    channel.onmessage = (e) => {
      let d;
      try { d = JSON.parse(e.data); } catch (_) { return; }
      if (d.t === "in" && role === "host") {
        window.sfControls?.setRemoteP2(d.a, Boolean(d.p));
      } else if (d.t === "ping" && role === "host") {
        try { channel.send(JSON.stringify({ t: "pong", ts: d.ts })); } catch (_) {}
      } else if (d.t === "pong" && role === "guest") {
        lastRttMs = Math.max(1, Math.round((Date.now() - d.ts) / 2));
        updatePill();
      }
    };
  }

  async function handleSignal(data) {
    if (role === "host") {
      if (data.type === "join") {
        setStatus("Игрок 2 найден! Устанавливаем связь…");
        const peer = createPeer();
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        broadcast({ type: "offer", sdp: offer });
      } else if (data.type === "answer" && pc && data.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      } else if (data.type === "ice" && pc && data.candidate) {
        try { await pc.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch (_) {}
      } else if (data.type === "leave") {
        closePeer();
        setStatus("Игрок 2 вышел. Ждём нового подключения…");
        updatePill();
      }
    } else if (role === "guest") {
      if (data.type === "offer" && data.sdp) {
        setStatus("Получен сигнал хоста, подключаем экран…");
        const peer = createPeer();
        await peer.setRemoteDescription(new RTCSessionDescription(data.sdp));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        broadcast({ type: "answer", sdp: answer });
      } else if (data.type === "ice" && pc && data.candidate) {
        try { await pc.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch (_) {}
      } else if (data.type === "leave") {
        disconnect();
        setStatus("Хост закрыл комнату.", true);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------
  function startHost() {
    disconnect();
    role = "host";
    const code = String(1000 + Math.floor(Math.random() * 9000));
    updatePill();
    connectSignaling(code, () => {
      setStatus(`Комната ${code} открыта! Ждём Игрока 2…`);
      updatePill();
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
    joinedCode = code;
    updatePill();
    connectSignaling(code, () => {
      setStatus(`Ищем комнату ${code}…`);
      broadcast({ type: "join" });
      // Retry join ping a couple times in case host opens room right after
      let tries = 0;
      const retry = window.setInterval(() => {
        tries++;
        if (role !== "guest" || peerConnected || pc || tries > 5) {
          window.clearInterval(retry);
          return;
        }
        broadcast({ type: "join" });
      }, 1500);
    });
  }

  function disconnect() {
    if (role !== "none") {
      try { broadcast({ type: "leave" }); } catch (_) {}
    }
    closePeer();
    closeSignaling();
    role = "none";
    roomCode = "";
    setStatus("Выберите: создать комнату или войти по коду друга.");
    updatePill();
  }

  window.sfOnline = {
    isGuestConnected: () => role === "guest" && peerConnected,
    isHost: () => role === "host",
    getRole: () => role,
    getCode: () => roomCode,
    sendInput(action, pressed) {
      if (dc && dc.readyState === "open") {
        try { dc.send(JSON.stringify({ t: "in", a: action, p: pressed ? 1 : 0 })); } catch (_) {}
      }
    },
    startHost,
    startGuest,
    disconnect,
  };

  // -------------------------------------------------------------------------
  // Modal UI Wiring (with built-in touch numpad so no Android IME blocks screen)
  // -------------------------------------------------------------------------
  function initUi() {
    const modal = $("online-modal");
    const openBtn = $("sf-btn-online");
    const closeBtn = $("sf-online-close");
    const hostBtn = $("sf-btn-host");
    const joinBtn = $("sf-btn-join");
    const leaveBtn = $("sf-btn-leave");
    const copyBtn = $("sf-btn-copy");
    const codeInput = $("sf-join-code");

    if (openBtn && modal) {
      openBtn.addEventListener("click", () => {
        window.LavkaHapticBridge?.tick();
        modal.hidden = false;
        updatePill();
      });
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener("click", () => {
        modal.hidden = true;
        window.sfFocusPlayer?.();
      });
    }
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) { modal.hidden = true; window.sfFocusPlayer?.(); }
      });
    }
    if (hostBtn) hostBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick(); startHost(); });
    if (joinBtn) joinBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick(); startGuest(codeInput?.value); });
    if (leaveBtn) leaveBtn.addEventListener("click", () => { window.LavkaHapticBridge?.tick(); disconnect(); });
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        if (!roomCode) return;
        try { navigator.clipboard?.writeText(roomCode); } catch (_) {}
        copyBtn.textContent = "СКОПИРОВАНО ✓";
        window.setTimeout(() => { copyBtn.textContent = "КОПИРОВАТЬ КОД"; }, 1400);
      });
    }

    // Touch keypad buttons for 4-digit code
    document.querySelectorAll("[data-digit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!codeInput) return;
        window.LavkaHapticBridge?.tick();
        const d = btn.dataset.digit;
        if (d === "del") {
          codeInput.value = codeInput.value.slice(0, -1);
        } else if (codeInput.value.length < 4) {
          codeInput.value += d;
        }
      });
    });

    updatePill();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initUi);
  } else {
    initUi();
  }
})();
