"use strict";

(() => {
  const PREF_KEY = "sf_ui_controls_v3";
  const LEGACY_KEY = "sf_ui_controls_v2";

  const KEY_MAPS = {
    1: {
      up:      { key: "ArrowUp",    code: "ArrowUp",    keyCode: 38 },
      down:    { key: "ArrowDown",  code: "ArrowDown",  keyCode: 40 },
      left:    { key: "ArrowLeft",  code: "ArrowLeft",  keyCode: 37 },
      right:   { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
      melee:   { key: "n",          code: "KeyN",       keyCode: 78 },
      shoot:   { key: "m",          code: "KeyM",       keyCode: 77 },
      grenade: { key: ",",          code: "Comma",      keyCode: 188 },
      powerup: { key: ".",          code: "Period",     keyCode: 190 },
      accept:  { key: " ",          code: "Space",      keyCode: 32 },
      back:    { key: "Escape",     code: "Escape",     keyCode: 27 },
    },
    2: {
      up:      { key: "w",          code: "KeyW",       keyCode: 87 },
      down:    { key: "s",          code: "KeyS",       keyCode: 83 },
      left:    { key: "a",          code: "KeyA",       keyCode: 65 },
      right:   { key: "d",          code: "KeyD",       keyCode: 68 },
      melee:   { key: "1",          code: "Digit1",     keyCode: 49 },
      shoot:   { key: "2",          code: "Digit2",     keyCode: 50 },
      grenade: { key: "3",          code: "Digit3",     keyCode: 51 },
      powerup: { key: "4",          code: "Digit4",     keyCode: 52 },
      accept:  { key: " ",          code: "Space",      keyCode: 32 },
      back:    { key: "Escape",     code: "Escape",     keyCode: 27 },
    },
  };

  let prefs = {
    mode: "1p",           // "1p" | "2p" | "off"
    layout: "modern",     // "modern" | "classic" | "claw"
    skin: "metal",        // "metal" | "glass" | "pixel"
    extraActions: true,   // show sprint, roll, swap helpers
    floatingStick: true,  // floating left-zone thumbstick (Dead Cells / Terraria style)
    opacity: 0.88,
    scale: 1.0,
    haptic: 1,            // 0 = off, 1 = soft, 2 = strong
    reserveMargins: true,
    padForP2: false,
    offsets: {},          // { dragId: { x, y } }
  };

  try {
    let saved = JSON.parse(window.localStorage.getItem(PREF_KEY) || "null");
    if (!saved) {
      const leg = JSON.parse(window.localStorage.getItem(LEGACY_KEY) || "null");
      if (leg && typeof leg === "object") {
        saved = Object.assign({}, leg, {
          layout: leg.moveStyle === "keys" ? "classic" : "modern",
          skin: "metal",
          extraActions: true,
        });
      }
    }
    if (saved && typeof saved === "object") {
      if (["1p", "2p", "off"].includes(saved.mode)) prefs.mode = saved.mode;
      if (["modern", "classic", "claw"].includes(saved.layout)) prefs.layout = saved.layout;
      if (["metal", "glass", "pixel"].includes(saved.skin)) prefs.skin = saved.skin;
      if (typeof saved.extraActions === "boolean") prefs.extraActions = saved.extraActions;
      if (typeof saved.floatingStick === "boolean") prefs.floatingStick = saved.floatingStick;
      if (typeof saved.opacity === "number") prefs.opacity = Math.min(1, Math.max(0.3, saved.opacity));
      if (typeof saved.scale === "number") prefs.scale = Math.min(1.2, Math.max(0.75, saved.scale));
      if ([0, 1, 2].includes(saved.haptic)) prefs.haptic = saved.haptic;
      if (typeof saved.reserveMargins === "boolean") prefs.reserveMargins = saved.reserveMargins;
      if (typeof saved.padForP2 === "boolean") prefs.padForP2 = saved.padForP2;
      if (saved.offsets && typeof saved.offsets === "object") prefs.offsets = saved.offsets;
    }
  } catch (_) {}

  function savePrefs() {
    try { window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  function haptic() {
    if (prefs.haptic <= 0) return;
    try {
      if (window.LavkaHapticBridge?.tickLevel) {
        window.LavkaHapticBridge.tickLevel(prefs.haptic);
      } else if (window.LavkaHapticBridge?.tick) {
        window.LavkaHapticBridge.tick();
      } else if (typeof navigator.vibrate === "function") {
        navigator.vibrate(prefs.haptic === 2 ? 18 : 8);
      }
    } catch (_) {}
  }

  // Reference-counted key state so D-pad + Jump + Aim + Smart Macros never fight each other
  const holdSources = { 1: Object.create(null), 2: Object.create(null) };
  const sprintTimers = { 1: 0, 2: 0 };
  const autoSprintActive = { 1: false, 2: false };
  const lastHorizDir = { 1: "right", 2: "left" };
  const swapBusy = { 1: false, 2: false };
  const macroTimers = { 1: [], 2: [] };
  let editMode = false;

  function emitKey(def, down) {
    if (!def) return;
    const target = window.__sfFindCanvas?.() || document.querySelector("ruffle-player") || document;
    if (down) window.sfFocusPlayer?.();
    const ev = new KeyboardEvent(down ? "keydown" : "keyup", {
      key: def.key,
      code: def.code,
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    try {
      Object.defineProperty(ev, "keyCode", { get: () => def.keyCode });
      Object.defineProperty(ev, "which", { get: () => def.keyCode });
    } catch (_) {}
    target.dispatchEvent(ev);
  }

  function triggerSprintPulse(player, dirAction) {
    const def = KEY_MAPS[player][dirAction];
    if (!def) return;
    if (sprintTimers[player]) window.clearTimeout(sprintTimers[player]);
    emitKey(def, true);
    sprintTimers[player] = window.setTimeout(() => {
      emitKey(def, false);
      sprintTimers[player] = window.setTimeout(() => {
        const s = holdSources[player][dirAction];
        if (s && s.size > 0 && !swapBusy[player]) emitKey(def, true);
        sprintTimers[player] = 0;
      }, 50);
    }, 50);
  }

  function setLocalAction(player, action, pressed, sourceId = "default") {
    if (action === "sprint") {
      autoSprintActive[player] = pressed;
      if (pressed && !swapBusy[player]) {
        if (holdSources[player].left?.size) triggerSprintPulse(player, "left");
        else if (holdSources[player].right?.size) triggerSprintPulse(player, "right");
      }
      return;
    }
    if (pressed && (action === "left" || action === "right")) {
      lastHorizDir[player] = action;
    }
    const def = KEY_MAPS[player][action];
    if (!def) return;

    let set = holdSources[player][action];
    if (!set) {
      set = new Set();
      holdSources[player][action] = set;
    }
    const wasDown = set.size > 0;
    if (pressed) set.add(sourceId);
    else set.delete(sourceId);
    const isDown = set.size > 0;

    if (wasDown === isDown) return;
    // While Weapon Pickup/Swap macro is running, suppress horizontal keys so the game never rolls!
    if (swapBusy[player] && (action === "left" || action === "right")) return;
    if (isDown && autoSprintActive[player] && (action === "left" || action === "right")) {
      triggerSprintPulse(player, action);
      return;
    }
    emitKey(def, isDown);
  }

  function setAction(player, action, pressed, sourceId = "touch") {
    if (window.sfOnline?.isGuestConnected()) {
      window.sfOnline.sendInput(action, pressed);
      return;
    }
    setLocalAction(player, action, pressed, sourceId);
  }

  // Smart 1-tap Combat Roll / Dive: moving + Down (if standing, starts dir 35ms before Down so it never just crouches)
  function triggerRollMacro(player, pressed) {
    if (!pressed) {
      setAction(player, "down", false, "macro_roll_d");
      setAction(player, "left", false, "macro_roll_l");
      setAction(player, "right", false, "macro_roll_r");
      return;
    }
    const moving = Boolean(holdSources[player].left?.size || holdSources[player].right?.size);
    const dir = holdSources[player].left?.size ? "left"
      : holdSources[player].right?.size ? "right"
      : lastHorizDir[player];
    if (moving) {
      setAction(player, "down", true, "macro_roll_d");
      const t = window.setTimeout(() => {
        setAction(player, "down", false, "macro_roll_d");
      }, 155);
      macroTimers[player].push(t);
    } else {
      setAction(player, dir, true, dir === "left" ? "macro_roll_l" : "macro_roll_r");
      const t1 = window.setTimeout(() => {
        setAction(player, "down", true, "macro_roll_d");
      }, 35);
      const t2 = window.setTimeout(() => {
        setAction(player, "down", false, "macro_roll_d");
        setAction(player, "left", false, "macro_roll_l");
        setAction(player, "right", false, "macro_roll_r");
      }, 190);
      macroTimers[player].push(t1, t2);
    }
  }

  // Exact Superfighters Weapon Pickup/Replace: stop moving -> crouch (Down) -> Melee (N) -> release
  function triggerSwapMacro(player, pressed) {
    if (!pressed || swapBusy[player]) return;
    swapBusy[player] = true;
    const isGuest = Boolean(window.sfOnline?.isGuestConnected());

    // Step 0: pause horizontal motion so Down never triggers a roll/dive!
    if (isGuest) {
      window.sfOnline.sendInput("left", false);
      window.sfOnline.sendInput("right", false);
    } else {
      if (holdSources[player].left?.size) emitKey(KEY_MAPS[player].left, false);
      if (holdSources[player].right?.size) emitKey(KEY_MAPS[player].right, false);
    }

    const t1 = window.setTimeout(() => {
      setAction(player, "down", true, "macro_swap_d");
    }, 35);
    const t2 = window.setTimeout(() => {
      setAction(player, "melee", true, "macro_swap_m");
    }, 85);
    const t3 = window.setTimeout(() => {
      setAction(player, "melee", false, "macro_swap_m");
    }, 145);
    const t4 = window.setTimeout(() => {
      setAction(player, "down", false, "macro_swap_d");
      swapBusy[player] = false;
      // Restore held movement if thumb is still steering
      if (!isGuest) {
        if (holdSources[player].left?.size) emitKey(KEY_MAPS[player].left, true);
        if (holdSources[player].right?.size) emitKey(KEY_MAPS[player].right, true);
      }
    }, 180);
    macroTimers[player].push(t1, t2, t3, t4);
  }

  function releaseAllFor(player) {
    autoSprintActive[player] = false;
    swapBusy[player] = false;
    if (sprintTimers[player]) {
      window.clearTimeout(sprintTimers[player]);
      sprintTimers[player] = 0;
    }
    while (macroTimers[player].length) {
      window.clearTimeout(macroTimers[player].pop());
    }
    for (const act of Object.keys(holdSources[player])) {
      const set = holdSources[player][act];
      if (set && set.size > 0) {
        set.clear();
        emitKey(KEY_MAPS[player][act], false);
      }
    }
  }

  function releaseAll() {
    releaseAllFor(1);
    releaseAllFor(2);
    document.querySelectorAll(".sf-btn.pressed, .sf-dir.pressed, .sf-cross-arm.pressed, .sf-stick.sprinting, .sf-stick.active, .sf-cross.sprinting").forEach((el) => {
      el.classList.remove("pressed", "sprinting", "active", "aim-up", "aim-down");
    });
  }

  window.sfControls = {
    setRemoteP2(action, pressed) {
      setLocalAction(2, action, Boolean(pressed), "remote");
    },
    releaseRemoteP2() {
      releaseAllFor(2);
    },
    releaseAll,
    getMode() { return prefs.mode; },
    setMode(m) {
      if (!["1p", "2p", "off"].includes(m)) return;
      prefs.mode = m;
      savePrefs();
      applyUiState();
    },
    refreshUi() { applyUiState(); },
  };

  // -------------------------------------------------------------------------
  // Drag-and-drop position offsets for Layout Editor
  // -------------------------------------------------------------------------
  function applyOffsets() {
    document.querySelectorAll("[data-drag-id]").forEach((el) => {
      const id = el.dataset.dragId;
      const off = prefs.offsets[id];
      if (off && (off.x || off.y)) {
        el.style.setProperty("--dx", off.x + "px");
        el.style.setProperty("--dy", off.y + "px");
      } else {
        el.style.removeProperty("--dx");
        el.style.removeProperty("--dy");
      }
    });
  }

  function bindDraggable(el) {
    const id = el.dataset.dragId;
    if (!id) return;
    let dragPid = null;
    let sx = 0, sy = 0, ox = 0, oy = 0;

    el.addEventListener("pointerdown", (e) => {
      if (!editMode) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      dragPid = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      const cur = prefs.offsets[id] || { x: 0, y: 0 };
      sx = e.clientX;
      sy = e.clientY;
      ox = cur.x;
      oy = cur.y;
      el.classList.add("dragging");
    }, { capture: true, passive: false });

    el.addEventListener("pointermove", (e) => {
      if (!editMode || e.pointerId !== dragPid) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const nx = Math.round(ox + (e.clientX - sx));
      const ny = Math.round(oy + (e.clientY - sy));
      prefs.offsets[id] = { x: nx, y: ny };
      el.style.setProperty("--dx", nx + "px");
      el.style.setProperty("--dy", ny + "px");
    }, { capture: true, passive: false });

    const stop = (e) => {
      if (e.pointerId !== dragPid) return;
      dragPid = null;
      el.classList.remove("dragging");
      savePrefs();
    };
    el.addEventListener("pointerup", stop, { capture: true });
    el.addEventListener("pointercancel", stop, { capture: true });
  }

  // -------------------------------------------------------------------------
  // Analog Virtual Stick (Modern Combat & 2P) with Auto-Sprint + Floating Mode
  // -------------------------------------------------------------------------
  function bindStick(padEl, player, floatZoneEl) {
    if (!padEl) return;
    let activePointerId = null;
    let activeHost = null;
    const activeDirs = { up: false, down: false, left: false, right: false };
    let rimSprint = false;

    function updateDirsFromPoint(clientX, clientY) {
      const r = padEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (clientX - cx) / (r.width / 2);
      const dy = (clientY - cy) / (r.height / 2);
      const dist = Math.hypot(dx, dy);

      const next = { up: false, down: false, left: false, right: false };
      if (dist > 0.22) {
        if (dx < -0.28) next.left = true;
        else if (dx > 0.28) next.right = true;
        if (dy < -0.38) next.up = true;
        else if (dy > 0.34) next.down = true;
      }

      const wantSprint = (next.left || next.right) && Math.abs(dx) > 0.78;
      if (wantSprint !== rimSprint) {
        rimSprint = wantSprint;
        padEl.classList.toggle("sprinting", rimSprint);
        setAction(player, "sprint", rimSprint, "stick");
      }

      const nub = padEl.querySelector(".sf-stick-nub");
      if (nub) {
        const clamped = Math.min(1, dist);
        const ang = Math.atan2(dy, dx);
        const tx = Math.cos(ang) * clamped * (r.width * 0.26);
        const ty = Math.sin(ang) * clamped * (r.height * 0.26);
        nub.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
      }

      for (const dir of ["up", "down", "left", "right"]) {
        if (next[dir] !== activeDirs[dir]) {
          activeDirs[dir] = next[dir];
          setAction(player, dir, next[dir], "stick");
          const arrow = padEl.querySelector(`.sf-dir[data-dir="${dir}"]`);
          if (arrow) arrow.classList.toggle("pressed", next[dir]);
        }
      }
    }

    function clearPad() {
      activePointerId = null;
      activeHost = null;
      padEl.classList.remove("active", "sprinting", "floating");
      padEl.style.removeProperty("--fx");
      padEl.style.removeProperty("--fy");
      if (rimSprint) {
        rimSprint = false;
        setAction(player, "sprint", false, "stick");
      }
      const nub = padEl.querySelector(".sf-stick-nub");
      if (nub) nub.style.transform = "translate(0px, 0px)";
      for (const dir of ["up", "down", "left", "right"]) {
        if (activeDirs[dir]) {
          activeDirs[dir] = false;
          setAction(player, dir, false, "stick");
          const arrow = padEl.querySelector(`.sf-dir[data-dir="${dir}"]`);
          if (arrow) arrow.classList.remove("pressed");
        }
      }
    }

    function attachHost(hostEl, isFloat) {
      if (!hostEl) return;
      hostEl.addEventListener("pointerdown", (e) => {
        if (editMode) return;
        if (isFloat && !prefs.floatingStick) return;
        e.preventDefault();
        if (activePointerId !== null) return;
        activePointerId = e.pointerId;
        activeHost = hostEl;
        try { hostEl.setPointerCapture(e.pointerId); } catch (_) {}
        if (isFloat) {
          padEl.style.removeProperty("--fx");
          padEl.style.removeProperty("--fy");
          const r = padEl.getBoundingClientRect();
          const scaleRatio = r.width / Math.max(1, padEl.offsetWidth);
          const rawFx = (e.clientX - (r.left + r.width / 2)) / Math.max(0.4, scaleRatio);
          const rawFy = (e.clientY - (r.top + r.height / 2)) / Math.max(0.4, scaleRatio);
          const fx = Math.max(-28, Math.min(86, rawFx));
          const fy = Math.max(-68, Math.min(28, rawFy));
          padEl.classList.add("floating");
          padEl.style.setProperty("--fx", fx.toFixed(1) + "px");
          padEl.style.setProperty("--fy", fy.toFixed(1) + "px");
        }
        padEl.classList.add("active");
        haptic();
        updateDirsFromPoint(e.clientX, e.clientY);
      }, { passive: false });

      hostEl.addEventListener("pointermove", (e) => {
        if (editMode || e.pointerId !== activePointerId || hostEl !== activeHost) return;
        e.preventDefault();
        updateDirsFromPoint(e.clientX, e.clientY);
      }, { passive: false });

      const end = (e) => {
        if (e.pointerId !== activePointerId || hostEl !== activeHost) return;
        e.preventDefault();
        clearPad();
      };
      hostEl.addEventListener("pointerup", end, { passive: false });
      hostEl.addEventListener("pointercancel", end, { passive: false });
      hostEl.addEventListener("lostpointercapture", () => {
        if (activePointerId !== null && hostEl === activeHost) clearPad();
      });
    }

    attachHost(padEl, false);
    if (floatZoneEl) attachHost(floatZoneEl, true);
  }

  // -------------------------------------------------------------------------
  // Tactile + Cross D-Pad (Classic Arcade & Pro Claw Grip)
  // -------------------------------------------------------------------------
  function bindCrossDpad(crossEl, player) {
    if (!crossEl) return;
    let activePid = null;
    const activeDirs = { up: false, down: false, left: false, right: false };

    function updateFromPoint(clientX, clientY) {
      const r = crossEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (clientX - cx) / (r.width / 2);
      const dy = (clientY - cy) / (r.height / 2);
      const dist = Math.hypot(dx, dy);

      const next = { up: false, down: false, left: false, right: false };
      if (dist > 0.18) {
        if (dx < -0.30) next.left = true;
        else if (dx > 0.30) next.right = true;
        if (dy < -0.34) next.up = true;
        else if (dy > 0.34) next.down = true;
      }

      for (const dir of ["up", "down", "left", "right"]) {
        if (next[dir] !== activeDirs[dir]) {
          activeDirs[dir] = next[dir];
          setAction(player, dir, next[dir], "cross");
          const arm = crossEl.querySelector(`.sf-cross-arm[data-dir="${dir}"]`);
          if (arm) arm.classList.toggle("pressed", next[dir]);
        }
      }
    }

    function clearCross() {
      activePid = null;
      crossEl.classList.remove("sprinting");
      for (const dir of ["up", "down", "left", "right"]) {
        if (activeDirs[dir]) {
          activeDirs[dir] = false;
          setAction(player, dir, false, "cross");
          const arm = crossEl.querySelector(`.sf-cross-arm[data-dir="${dir}"]`);
          if (arm) arm.classList.remove("pressed");
        }
      }
    }

    crossEl.addEventListener("pointerdown", (e) => {
      if (editMode) return;
      e.preventDefault();
      if (activePid !== null) return;
      activePid = e.pointerId;
      try { crossEl.setPointerCapture(e.pointerId); } catch (_) {}
      haptic();
      updateFromPoint(e.clientX, e.clientY);
    }, { passive: false });

    crossEl.addEventListener("pointermove", (e) => {
      if (editMode || e.pointerId !== activePid) return;
      e.preventDefault();
      updateFromPoint(e.clientX, e.clientY);
    }, { passive: false });

    const stop = (e) => {
      if (e.pointerId !== activePid) return;
      e.preventDefault();
      clearCross();
    };
    crossEl.addEventListener("pointerup", stop, { passive: false });
    crossEl.addEventListener("pointercancel", stop, { passive: false });
    crossEl.addEventListener("lostpointercapture", () => { if (activePid !== null) clearCross(); });
  }

  // -------------------------------------------------------------------------
  // Multi-touch Action Button (with Aim Slider + Smart 1-Tap Roll / Swap)
  // -------------------------------------------------------------------------
  function bindButton(btnEl, player, action) {
    if (!btnEl) return;
    const isAimable = btnEl.dataset.aim === "1";
    const pointers = new Set();
    let aimPid = null;
    let aimStartY = 0;
    let aimDir = 0;

    function setAimDir(nextDir) {
      if (nextDir === aimDir) return;
      if (aimDir === -1) setAction(player, "up", false, "aim_" + action);
      if (aimDir === 1) setAction(player, "down", false, "aim_" + action);
      aimDir = nextDir;
      btnEl.classList.toggle("aim-up", aimDir === -1);
      btnEl.classList.toggle("aim-down", aimDir === 1);
      if (aimDir === -1) setAction(player, "up", true, "aim_" + action);
      if (aimDir === 1) setAction(player, "down", true, "aim_" + action);
    }

    function dispatchAct(down) {
      if (action === "roll") triggerRollMacro(player, down);
      else if (action === "swap") triggerSwapMacro(player, down);
      else setAction(player, action, down, "btn_" + action);
    }

    function release(pid) {
      if (!pointers.delete(pid)) return;
      const hadAim = (pid === aimPid);
      if (hadAim) aimPid = null;
      if (pointers.size === 0) {
        btnEl.classList.remove("pressed");
        // Release Shoot / Grenade BEFORE releasing Up/Down aim so the shot keeps the aimed angle!
        dispatchAct(false);
      }
      if (hadAim) {
        window.setTimeout(() => {
          if (aimPid === null) setAimDir(0);
        }, 35);
      }
    }

    btnEl.addEventListener("pointerdown", (e) => {
      if (editMode) return;
      e.preventDefault();
      const wasEmpty = pointers.size === 0;
      pointers.add(e.pointerId);
      try { btnEl.setPointerCapture(e.pointerId); } catch (_) {}
      if (wasEmpty) {
        btnEl.classList.add("pressed");
        haptic();
        dispatchAct(true);
      }
      if (isAimable && aimPid === null) {
        aimPid = e.pointerId;
        aimStartY = e.clientY;
      }
    }, { passive: false });

    if (isAimable) {
      btnEl.addEventListener("pointermove", (e) => {
        if (editMode || e.pointerId !== aimPid) return;
        e.preventDefault();
        const dy = e.clientY - aimStartY;
        if (dy < -16) setAimDir(-1);
        else if (dy > 16) setAimDir(1);
        else setAimDir(0);
      }, { passive: false });
    }

    btnEl.addEventListener("pointerup", (e) => { e.preventDefault(); release(e.pointerId); }, { passive: false });
    btnEl.addEventListener("pointercancel", (e) => { e.preventDefault(); release(e.pointerId); }, { passive: false });
    btnEl.addEventListener("lostpointercapture", (e) => release(e.pointerId));
  }

  // -------------------------------------------------------------------------
  // Bluetooth / USB Hardware Gamepad polling (1 or 2 controllers)
  // -------------------------------------------------------------------------
  const prevPadState = [Object.create(null), Object.create(null)];
  function pollGamepads() {
    window.requestAnimationFrame(pollGamepads);
    if (document.visibilityState !== "visible") return;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const connected = [];
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) connected.push(pads[i]);
    }
    if (connected.length === 0) return;

    connected.slice(0, 2).forEach((pad, idx) => {
      const player = (connected.length === 1 && prefs.padForP2) ? 2 : (idx + 1);
      const b = pad.buttons || [];
      const axX = pad.axes?.[0] || 0;
      const axY = pad.axes?.[1] || 0;
      const on = (i) => Boolean(b[i] && (b[i].pressed || b[i].value > 0.45));

      const next = {
        up:      on(12) || axY < -0.45 || on(0),
        down:    on(13) || axY > 0.45,
        left:    on(14) || axX < -0.45,
        right:   on(15) || axX > 0.45,
        melee:   on(2),
        shoot:   on(1) || on(7),
        grenade: on(3) || on(5),
        powerup: on(4) || on(6),
        sprint:  on(10),
        accept:  on(9),
        back:    on(8),
      };

      const prev = prevPadState[idx];
      for (const act of Object.keys(next)) {
        if (Boolean(prev[act]) !== next[act]) {
          prev[act] = next[act];
          setAction(player, act, next[act], "pad" + idx);
        }
      }
    });
  }

  // -------------------------------------------------------------------------
  // UI Wiring
  // -------------------------------------------------------------------------
  function setEditMode(active) {
    editMode = Boolean(active);
    if (editMode) releaseAll();
    const layer = document.getElementById("gamepad-layer");
    const bar = document.getElementById("sf-edit-bar");
    if (layer) layer.classList.toggle("editing", editMode);
    if (bar) bar.hidden = !editMode;
  }

  function applyUiState() {
    const layer = document.getElementById("gamepad-layer");
    const isGuest = Boolean(window.sfOnline?.isGuestConnected());
    const effectiveMode = isGuest ? "1p" : prefs.mode;

    if (layer) {
      layer.dataset.mode = effectiveMode;
      layer.dataset.layout = prefs.layout;
      layer.dataset.skin = prefs.skin;
      layer.dataset.extra = prefs.extraActions ? "1" : "0";
      layer.dataset.floatStick = prefs.floatingStick ? "1" : "0";
      layer.style.setProperty("--gp-opacity", String(prefs.opacity));
      layer.style.setProperty("--gp-scale", String(prefs.scale));
      layer.hidden = (effectiveMode === "off");
    }

    window.sfSetReserveMargins?.(prefs.reserveMargins);
    applyOffsets();

    const guestTag = document.getElementById("sf-guest-badge");
    if (guestTag) guestTag.hidden = !isGuest;

    const modeBtn = document.getElementById("sf-btn-mode");
    if (modeBtn) {
      modeBtn.textContent = isGuest ? "ИГРОК 2" : (prefs.mode === "2p" ? "2P ЛОК." : prefs.mode === "off" ? "СКРЫТО" : "1P");
      modeBtn.classList.toggle("accent", prefs.mode === "2p" || isGuest);
    }

    document.querySelectorAll("[data-set-screen]").forEach((el) => {
      const cur = window.sfGetDisplayMode?.() || "wide";
      const match = el.dataset.setScreen === cur || (el.dataset.setScreen === "fields" && cur === "4:3");
      el.classList.toggle("active", match);
    });
    document.querySelectorAll("[data-set-mode]").forEach((el) => {
      el.classList.toggle("active", el.dataset.setMode === prefs.mode);
    });
    document.querySelectorAll("[data-set-layout]").forEach((el) => {
      el.classList.toggle("active", el.dataset.setLayout === prefs.layout);
    });
    document.querySelectorAll("[data-set-skin]").forEach((el) => {
      el.classList.toggle("active", el.dataset.setSkin === prefs.skin);
    });
    document.querySelectorAll("[data-set-haptic]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.setHaptic) === prefs.haptic);
    });
    document.querySelectorAll("[data-set-scale]").forEach((el) => {
      el.classList.toggle("active", Math.abs(Number(el.dataset.setScale) - prefs.scale) < 0.05);
    });

    const opRange = document.getElementById("sf-opt-opacity");
    const opVal = document.getElementById("sf-opt-opacity-val");
    if (opRange) opRange.value = String(Math.round(prefs.opacity * 100));
    if (opVal) opVal.textContent = Math.round(prefs.opacity * 100) + "%";

    const extraToggle = document.getElementById("sf-opt-extra");
    if (extraToggle) extraToggle.checked = prefs.extraActions;
    const floatToggle = document.getElementById("sf-opt-float");
    if (floatToggle) floatToggle.checked = prefs.floatingStick;
    const resToggle = document.getElementById("sf-opt-margins");
    if (resToggle) resToggle.checked = prefs.reserveMargins;
    const p2Toggle = document.getElementById("sf-opt-pad2");
    if (p2Toggle) p2Toggle.checked = prefs.padForP2;
  }

  function init() {
    document.querySelectorAll("[data-drag-id]").forEach(bindDraggable);

    bindStick(document.getElementById("dpad-1p-stick"), 1, document.getElementById("sf-float-zone"));
    bindCrossDpad(document.getElementById("dpad-1p-cross"), 1);
    bindCrossDpad(document.getElementById("dpad-1p-claw"), 1);

    document.querySelectorAll("#gp-1p [data-act]").forEach((el) => {
      bindButton(el, 1, el.dataset.act);
    });

    bindStick(document.getElementById("dpad-2p-p1"), 1);
    bindStick(document.getElementById("dpad-2p-p2"), 2);
    document.querySelectorAll("#gp-2p [data-act]").forEach((el) => {
      const p = Number(el.dataset.player || "1");
      bindButton(el, p, el.dataset.act);
    });

    const modeBtn = document.getElementById("sf-btn-mode");
    if (modeBtn) {
      modeBtn.addEventListener("click", () => {
        haptic();
        if (window.sfOnline?.isGuestConnected()) return;
        const order = ["1p", "2p", "off"];
        const next = order[(order.indexOf(prefs.mode) + 1) % order.length];
        releaseAll();
        prefs.mode = next;
        savePrefs();
        applyUiState();
      });
    }

    const cfgBtn = document.getElementById("sf-btn-cfg");
    const cfgModal = document.getElementById("settings-modal");
    const cfgClose = document.getElementById("sf-cfg-close");
    if (cfgBtn && cfgModal) cfgBtn.addEventListener("click", () => { haptic(); cfgModal.hidden = false; });
    if (cfgClose && cfgModal) cfgClose.addEventListener("click", () => { haptic(); cfgModal.hidden = true; window.sfFocusPlayer?.(); });
    if (cfgModal) {
      cfgModal.addEventListener("click", (e) => {
        if (e.target === cfgModal) { cfgModal.hidden = true; window.sfFocusPlayer?.(); }
      });
    }

    document.querySelectorAll("[data-set-screen]").forEach((el) => {
      el.addEventListener("click", () => {
        haptic();
        const nextScreen = el.dataset.setScreen;
        window.flashSetDisplayMode?.(nextScreen);
        try { window.LavkaDisplayBridge?.setMode?.(nextScreen); } catch (_) {}
        applyUiState();
      });
    });

    document.querySelectorAll("[data-set-mode]").forEach((el) => {
      el.addEventListener("click", () => { haptic(); releaseAll(); prefs.mode = el.dataset.setMode; savePrefs(); applyUiState(); });
    });
    document.querySelectorAll("[data-set-layout]").forEach((el) => {
      el.addEventListener("click", () => {
        haptic();
        releaseAll();
        prefs.layout = el.dataset.setLayout;
        if (prefs.mode === "off") prefs.mode = "1p";
        savePrefs();
        applyUiState();
      });
    });
    document.querySelectorAll("[data-set-skin]").forEach((el) => {
      el.addEventListener("click", () => { haptic(); prefs.skin = el.dataset.setSkin; savePrefs(); applyUiState(); });
    });
    document.querySelectorAll("[data-set-haptic]").forEach((el) => {
      el.addEventListener("click", () => { prefs.haptic = Number(el.dataset.setHaptic); savePrefs(); haptic(); applyUiState(); });
    });
    document.querySelectorAll("[data-set-scale]").forEach((el) => {
      el.addEventListener("click", () => { haptic(); prefs.scale = Number(el.dataset.setScale); savePrefs(); applyUiState(); });
    });

    const extraToggle = document.getElementById("sf-opt-extra");
    if (extraToggle) extraToggle.addEventListener("change", () => { prefs.extraActions = extraToggle.checked; savePrefs(); applyUiState(); });

    const floatToggle = document.getElementById("sf-opt-float");
    if (floatToggle) floatToggle.addEventListener("change", () => { prefs.floatingStick = floatToggle.checked; savePrefs(); applyUiState(); });

    const opRange = document.getElementById("sf-opt-opacity");
    if (opRange) opRange.addEventListener("input", () => { prefs.opacity = Number(opRange.value) / 100; savePrefs(); applyUiState(); });

    const resToggle = document.getElementById("sf-opt-margins");
    if (resToggle) resToggle.addEventListener("change", () => { prefs.reserveMargins = resToggle.checked; savePrefs(); applyUiState(); });

    const p2Toggle = document.getElementById("sf-opt-pad2");
    if (p2Toggle) p2Toggle.addEventListener("change", () => { prefs.padForP2 = p2Toggle.checked; savePrefs(); });

    const editStartBtn = document.getElementById("sf-btn-edit-layout");
    const editDoneBtn = document.getElementById("sf-edit-done");
    const editResetBtn = document.getElementById("sf-edit-reset");
    if (editStartBtn) {
      editStartBtn.addEventListener("click", () => {
        haptic();
        if (cfgModal) cfgModal.hidden = true;
        if (prefs.mode === "off") { prefs.mode = "1p"; savePrefs(); applyUiState(); }
        setEditMode(true);
      });
    }
    if (editDoneBtn) editDoneBtn.addEventListener("click", () => { haptic(); setEditMode(false); window.sfFocusPlayer?.(); });
    if (editResetBtn) {
      editResetBtn.addEventListener("click", () => {
        haptic();
        prefs.offsets = {};
        savePrefs();
        applyOffsets();
      });
    }

    document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") releaseAll(); });
    window.addEventListener("blur", releaseAll);

    window.addEventListener("sf:layout", () => {
      const cur = window.sfGetDisplayMode?.() || "wide";
      document.querySelectorAll("[data-set-screen]").forEach((el) => {
        const match = el.dataset.setScreen === cur || (el.dataset.setScreen === "fields" && cur === "4:3");
        el.classList.toggle("active", match);
      });
    });

    applyUiState();
    window.requestAnimationFrame(pollGamepads);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
