"use strict";

(() => {
  const CLOUD_KEY = "sf_cloud_controls_v1";
  const LEGACY_V3_KEY = "sf_ui_controls_v3";

  const ACTION_BITS = [
    "up", "down", "left", "right",
    "melee", "shoot", "grenade", "powerup",
    "accept", "back", "sprint"
  ];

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

  function makeDefaultSlot(layout = "modern", skin = "pixel") {
    return {
      layout,
      skin,
      extraActions: true,
      floatingStick: true,
      opacity: 0.88,
      scale: 1.0,
      btns: {}, // { [btnId]: { x, y, s, o, h } }
    };
  }

  let store = {
    v: 4,
    uiTheme: "sf",          // "sf" | "modern"
    mode: "1p",             // "1p" | "2p" | "off"
    haptic: 1,              // 0 | 1 | 2
    reserveMargins: true,
    padForP2: false,
    snapGrid: true,
    activeSlot: 0,
    slots: [
      makeDefaultSlot("modern", "pixel"),
      makeDefaultSlot("classic", "pixel"),
      makeDefaultSlot("claw", "metal"),
    ],
  };

  function sanitizeSlot(raw, fallbackLayout, fallbackSkin) {
    const base = makeDefaultSlot(fallbackLayout, fallbackSkin);
    if (!raw || typeof raw !== "object") return base;
    if (["modern", "classic", "claw"].includes(raw.layout)) base.layout = raw.layout;
    if (["pixel", "metal", "glass"].includes(raw.skin)) base.skin = raw.skin;
    if (typeof raw.extraActions === "boolean") base.extraActions = raw.extraActions;
    if (typeof raw.floatingStick === "boolean") base.floatingStick = raw.floatingStick;
    if (typeof raw.opacity === "number") base.opacity = Math.min(1, Math.max(0.3, raw.opacity));
    if (typeof raw.scale === "number") base.scale = Math.min(1.2, Math.max(0.75, raw.scale));
    if (raw.btns && typeof raw.btns === "object") {
      const clean = Object.create(null);
      const banned = new Set(["__proto__", "constructor", "prototype"]);
      for (const [id, cfg] of Object.entries(raw.btns)) {
        if (banned.has(id) || !/^[a-z0-9_]{1,24}$/i.test(id)) continue;
        if (!cfg || typeof cfg !== "object") continue;
        const entry = {};
        if (typeof cfg.x === "number" && isFinite(cfg.x)) entry.x = Math.round(Math.max(-900, Math.min(900, cfg.x)));
        if (typeof cfg.y === "number" && isFinite(cfg.y)) entry.y = Math.round(Math.max(-600, Math.min(600, cfg.y)));
        if (typeof cfg.s === "number" && isFinite(cfg.s)) entry.s = Math.max(0.65, Math.min(1.5, Number(cfg.s.toFixed(2))));
        if (typeof cfg.o === "number" && isFinite(cfg.o)) entry.o = Math.max(0.25, Math.min(1.0, Number(cfg.o.toFixed(2))));
        if (cfg.h === true) entry.h = true;
        if (Object.keys(entry).length > 0) clean[id] = entry;
      }
      base.btns = clean;
    }
    return base;
  }

  function loadStore() {
    try {
      const cloudRaw = window.localStorage.getItem(CLOUD_KEY);
      if (cloudRaw) {
        const parsed = JSON.parse(cloudRaw);
        if (parsed && typeof parsed === "object") {
          if (["sf", "modern"].includes(parsed.uiTheme)) store.uiTheme = parsed.uiTheme;
          if (["1p", "2p", "off"].includes(parsed.mode)) store.mode = parsed.mode;
          if ([0, 1, 2].includes(parsed.haptic)) store.haptic = parsed.haptic;
          if (typeof parsed.reserveMargins === "boolean") store.reserveMargins = parsed.reserveMargins;
          if (typeof parsed.padForP2 === "boolean") store.padForP2 = parsed.padForP2;
          if (typeof parsed.snapGrid === "boolean") store.snapGrid = parsed.snapGrid;
          if ([0, 1, 2].includes(parsed.activeSlot)) store.activeSlot = parsed.activeSlot;
          if (Array.isArray(parsed.slots)) {
            store.slots = [
              sanitizeSlot(parsed.slots[0], "modern", "pixel"),
              sanitizeSlot(parsed.slots[1], "classic", "pixel"),
              sanitizeSlot(parsed.slots[2], "claw", "metal"),
            ];
          }
          return;
        }
      }
      // Migrate from v3 if present
      const v3Raw = window.localStorage.getItem(LEGACY_V3_KEY);
      if (v3Raw) {
        const v3 = JSON.parse(v3Raw);
        if (v3 && typeof v3 === "object") {
          if (["1p", "2p", "off"].includes(v3.mode)) store.mode = v3.mode;
          if ([0, 1, 2].includes(v3.haptic)) store.haptic = v3.haptic;
          if (typeof v3.reserveMargins === "boolean") store.reserveMargins = v3.reserveMargins;
          if (typeof v3.padForP2 === "boolean") store.padForP2 = v3.padForP2;
          store.slots[0] = sanitizeSlot(v3, "modern", "pixel");
        }
      }
    } catch (_) {}
  }

  loadStore();

  function curSlot() {
    return store.slots[store.activeSlot] || store.slots[0];
  }

  function saveStore() {
    try {
      window.localStorage.setItem(CLOUD_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function haptic() {
    if (store.haptic <= 0) return;
    try {
      if (window.LavkaHapticBridge?.tickLevel) {
        window.LavkaHapticBridge.tickLevel(store.haptic);
      } else if (window.LavkaHapticBridge?.tick) {
        window.LavkaHapticBridge.tick();
      } else if (typeof navigator.vibrate === "function") {
        navigator.vibrate(store.haptic === 2 ? 18 : 8);
      }
    } catch (_) {}
  }

  // Reference-counted key state so D-pad + Jump + Aim + Smart Macros never fight each other
  const holdSources = { 1: Object.create(null), 2: Object.create(null) };
  const guestSources = Object.create(null);
  const sprintTimers = { 1: 0, 2: 0 };
  const autoSprintActive = { 1: false, 2: false };
  const lastHorizDir = { 1: "right", 2: "left" };
  const swapBusy = { 1: false, 2: false };
  const macroTimers = { 1: [], 2: [] };
  let remoteP2Mask = 0;
  let editMode = false;
  let selectedBtnId = null;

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
    if (swapBusy[player] && (action === "left" || action === "right")) return;
    if (isDown && autoSprintActive[player] && (action === "left" || action === "right")) {
      triggerSprintPulse(player, action);
      return;
    }
    emitKey(def, isDown);
  }

  function computeGuestMask() {
    let mask = 0;
    for (let i = 0; i < ACTION_BITS.length; i++) {
      const act = ACTION_BITS[i];
      if (guestSources[act] && guestSources[act].size > 0) {
        mask |= (1 << i);
      }
    }
    return mask;
  }

  function setAction(player, action, pressed, sourceId = "touch") {
    if (pressed) {
      window.sfOnline?.unlockGuestAudio?.();
    }
    if (window.sfOnline?.isGuestConnected()) {
      if (window.sfOnline?.isSpectator?.()) return;
      if (pressed && (action === "left" || action === "right")) {
        lastHorizDir[player] = action;
      }
      let set = guestSources[action];
      if (!set) {
        set = new Set();
        guestSources[action] = set;
      }
      const wasDown = set.size > 0;
      if (pressed) set.add(sourceId);
      else set.delete(sourceId);
      const isDown = set.size > 0;
      if (wasDown !== isDown) {
        window.sfOnline.sendInputMask?.(computeGuestMask(), action, isDown);
      }
      return;
    }
    setLocalAction(player, action, pressed, sourceId);
  }

  function applyRemoteP2Mask(mask) {
    const m = mask & 0x7FF;
    const diff = m ^ remoteP2Mask;
    if (diff === 0) return;
    remoteP2Mask = m;
    for (let i = 0; i < ACTION_BITS.length; i++) {
      const bit = 1 << i;
      if (diff & bit) {
        setLocalAction(2, ACTION_BITS[i], Boolean(m & bit), "remote");
      }
    }
  }

  // Smart 1-tap Combat Roll / Dive
  function triggerRollMacro(player, pressed) {
    if (!pressed) {
      setAction(player, "down", false, "macro_roll_d");
      setAction(player, "left", false, "macro_roll_l");
      setAction(player, "right", false, "macro_roll_r");
      return;
    }
    const isGuest = Boolean(window.sfOnline?.isGuestConnected());
    const srcMap = isGuest ? guestSources : holdSources[player];
    const moving = Boolean(srcMap.left?.size || srcMap.right?.size);
    const dir = srcMap.left?.size ? "left"
      : srcMap.right?.size ? "right"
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

  // Exact Superfighters Weapon Pickup / Replace: stop moving -> crouch (Down) -> Melee (N)
  function triggerSwapMacro(player, pressed) {
    if (!pressed || swapBusy[player]) return;
    swapBusy[player] = true;
    const isGuest = Boolean(window.sfOnline?.isGuestConnected());

    if (isGuest) {
      // Mask out left/right during pickup so host never sees moving+down
      const savedL = guestSources.left ? new Set(guestSources.left) : null;
      const savedR = guestSources.right ? new Set(guestSources.right) : null;
      if (guestSources.left) guestSources.left.clear();
      if (guestSources.right) guestSources.right.clear();
      window.sfOnline.sendInputMask?.(computeGuestMask(), "left", false);
      const t1 = window.setTimeout(() => setAction(player, "down", true, "macro_swap_d"), 35);
      const t2 = window.setTimeout(() => setAction(player, "melee", true, "macro_swap_m"), 85);
      const t3 = window.setTimeout(() => setAction(player, "melee", false, "macro_swap_m"), 145);
      const t4 = window.setTimeout(() => {
        setAction(player, "down", false, "macro_swap_d");
        swapBusy[player] = false;
        if (savedL && savedL.size) guestSources.left = savedL;
        if (savedR && savedR.size) guestSources.right = savedR;
        window.sfOnline.sendInputMask?.(computeGuestMask(), "sync", false);
      }, 180);
      macroTimers[player].push(t1, t2, t3, t4);
      return;
    }

    if (holdSources[player].left?.size) emitKey(KEY_MAPS[player].left, false);
    if (holdSources[player].right?.size) emitKey(KEY_MAPS[player].right, false);

    const t1 = window.setTimeout(() => setAction(player, "down", true, "macro_swap_d"), 35);
    const t2 = window.setTimeout(() => setAction(player, "melee", true, "macro_swap_m"), 85);
    const t3 = window.setTimeout(() => setAction(player, "melee", false, "macro_swap_m"), 145);
    const t4 = window.setTimeout(() => {
      setAction(player, "down", false, "macro_swap_d");
      swapBusy[player] = false;
      if (holdSources[player].left?.size) emitKey(KEY_MAPS[player].left, true);
      if (holdSources[player].right?.size) emitKey(KEY_MAPS[player].right, true);
    }, 180);
    macroTimers[player].push(t1, t2, t3, t4);
  }

  function releaseAllFor(player) {
    autoSprintActive[player] = false;
    swapBusy[player] = false;
    if (player === 2) remoteP2Mask = 0;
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
    for (const act of Object.keys(guestSources)) {
      if (guestSources[act]) guestSources[act].clear();
    }
    if (window.sfOnline?.isGuestConnected()) {
      window.sfOnline.sendInputMask?.(0, "reset", false);
    }
    document.querySelectorAll(".sf-btn.pressed, .sf-dir.pressed, .sf-cross-arm.pressed, .sf-stick.sprinting, .sf-stick.active, .sf-cross.sprinting").forEach((el) => {
      el.classList.remove("pressed", "sprinting", "active", "aim-up", "aim-down");
    });
  }

  window.sfControls = {
    setRemoteP2(action, pressed) {
      setLocalAction(2, action, Boolean(pressed), "remote");
    },
    setGuestAction(action, pressed, sourceId = "kb") {
      setAction(1, action, Boolean(pressed), sourceId);
    },
    applyRemoteP2Mask,
    releaseRemoteP2() {
      releaseAllFor(2);
    },
    getGuestMask: computeGuestMask,
    releaseAll,
    getMode() { return store.mode; },
    getUiTheme() { return store.uiTheme; },
    setMode(m) {
      if (!["1p", "2p", "off"].includes(m)) return;
      store.mode = m;
      saveStore();
      applyUiState();
    },
    reloadCloudControls() {
      loadStore();
      applyUiState();
    },
    exitEditMode() { if (editMode) setEditMode(false); },
    refreshUi() { applyUiState(); },
  };

  // -------------------------------------------------------------------------
  // Per-Button Individual Layout Editor (PUBG / CODM style)
  // -------------------------------------------------------------------------
  function applyBtnConfigs() {
    const btns = curSlot().btns || {};
    document.querySelectorAll("[data-btn-id]").forEach((el) => {
      const id = el.dataset.btnId;
      const cfg = btns[id];
      if (cfg && (cfg.x || cfg.y)) {
        el.style.setProperty("--bx", (cfg.x || 0) + "px");
        el.style.setProperty("--by", (cfg.y || 0) + "px");
      } else {
        el.style.removeProperty("--bx");
        el.style.removeProperty("--by");
      }
      if (cfg && typeof cfg.s === "number" && cfg.s !== 1) {
        el.style.setProperty("--bs", String(cfg.s));
      } else {
        el.style.removeProperty("--bs");
      }
      if (cfg && typeof cfg.o === "number" && cfg.o !== 1) {
        el.style.setProperty("--bo", String(cfg.o));
      } else {
        el.style.removeProperty("--bo");
      }
      el.classList.toggle("sf-user-hidden", Boolean(cfg && cfg.h));
      el.classList.toggle("sf-btn-selected", editMode && id === selectedBtnId);
    });
  }

  function updateEditorPropsBar() {
    const selLabel = document.getElementById("sf-edit-sel-name");
    const propsRow = document.getElementById("sf-edit-props");
    const scaleInput = document.getElementById("sf-eb-scale");
    const scaleVal = document.getElementById("sf-eb-scale-val");
    const opInput = document.getElementById("sf-eb-op");
    const opVal = document.getElementById("sf-eb-op-val");
    const hideBtn = document.getElementById("sf-eb-hide");

    document.querySelectorAll("[data-edit-slot]").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.editSlot) === store.activeSlot);
    });
    const snapBtn = document.getElementById("sf-edit-snap");
    if (snapBtn) snapBtn.classList.toggle("active", store.snapGrid);
    const gridEl = document.getElementById("sf-edit-grid");
    if (gridEl) gridEl.hidden = !(editMode && store.snapGrid);

    if (!selectedBtnId) {
      if (selLabel) selLabel.textContent = "НАЖМИТЕ НА КНОПКУ";
      if (propsRow) propsRow.classList.add("disabled");
      return;
    }
    const el = document.querySelector(`[data-btn-id="${selectedBtnId}"]`);
    const cfg = (curSlot().btns && curSlot().btns[selectedBtnId]) || {};
    const s = typeof cfg.s === "number" ? cfg.s : 1;
    const o = typeof cfg.o === "number" ? cfg.o : 1;
    const h = Boolean(cfg.h);

    if (selLabel) selLabel.textContent = "[ " + (el?.dataset.btnName || selectedBtnId) + " ]";
    if (propsRow) propsRow.classList.remove("disabled");
    if (scaleInput) scaleInput.value = String(Math.round(s * 100));
    if (scaleVal) scaleVal.textContent = Math.round(s * 100) + "%";
    if (opInput) opInput.value = String(Math.round(o * 100));
    if (opVal) opVal.textContent = Math.round(o * 100) + "%";
    if (hideBtn) {
      hideBtn.textContent = h ? "👁 ПОКАЗАТЬ" : "👁 СКРЫТЬ";
      hideBtn.classList.toggle("active", h);
    }
  }

  function ensureBtnCfg(id) {
    const slot = curSlot();
    if (!slot.btns) slot.btns = {};
    if (!slot.btns[id]) slot.btns[id] = {};
    return slot.btns[id];
  }

  function selectBtnForEdit(id) {
    selectedBtnId = id;
    applyBtnConfigs();
    updateEditorPropsBar();
  }

  function bindEditableButton(el) {
    const id = el.dataset.btnId;
    if (!id) return;
    let dragPid = null;
    let sx = 0, sy = 0, ox = 0, oy = 0, zoneScale = 1;

    el.addEventListener("pointerdown", (e) => {
      if (!editMode) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      dragPid = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      selectBtnForEdit(id);
      haptic();
      window.sfSfx?.click();

      const cfg = (curSlot().btns && curSlot().btns[id]) || {};
      sx = e.clientX;
      sy = e.clientY;
      ox = cfg.x || 0;
      oy = cfg.y || 0;
      // Measure actual scale of parent zone so finger tracks button 1:1
      const zone = el.closest(".sf-zone-left, .sf-zone-right, .sf-2p-left, .sf-2p-right");
      if (zone && zone.offsetWidth > 0) {
        zoneScale = Math.max(0.45, zone.getBoundingClientRect().width / zone.offsetWidth);
      } else {
        zoneScale = 1;
      }
      el.classList.add("dragging");
    }, { capture: true, passive: false });

    el.addEventListener("pointermove", (e) => {
      if (!editMode || e.pointerId !== dragPid) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      let nx = ox + (e.clientX - sx) / zoneScale;
      let ny = oy + (e.clientY - sy) / zoneScale;
      if (store.snapGrid) {
        nx = Math.round(nx / 12) * 12;
        ny = Math.round(ny / 12) * 12;
      } else {
        nx = Math.round(nx);
        ny = Math.round(ny);
      }
      const cfg = ensureBtnCfg(id);
      cfg.x = nx;
      cfg.y = ny;
      el.style.setProperty("--bx", nx + "px");
      el.style.setProperty("--by", ny + "px");
    }, { capture: true, passive: false });

    const stop = (e) => {
      if (e.pointerId !== dragPid) return;
      dragPid = null;
      el.classList.remove("dragging");
      saveStore();
    };
    el.addEventListener("pointerup", stop, { capture: true });
    el.addEventListener("pointercancel", stop, { capture: true });
  }

  function exportSlotCode() {
    try {
      const json = JSON.stringify(curSlot());
      const bytes = new TextEncoder().encode(json);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return "SF1-" + btoa(bin);
    } catch (_) {
      return "";
    }
  }

  function importSlotCode(codeRaw) {
    try {
      const trimmed = String(codeRaw || "").trim();
      if (!trimmed.startsWith("SF1-")) return false;
      const bin = atob(trimmed.slice(4));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      if (!parsed || typeof parsed !== "object") return false;
      store.slots[store.activeSlot] = sanitizeSlot(parsed, curSlot().layout, curSlot().skin);
      saveStore();
      applyUiState();
      updateEditorPropsBar();
      return true;
    } catch (_) {
      return false;
    }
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
        if (isFloat && !curSlot().floatingStick) return;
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
  // Multi-touch Action Button (with Aim Release Order Fix + Smart Macros)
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
      const player = (connected.length === 1 && store.padForP2) ? 2 : (idx + 1);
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
    if (editMode) {
      releaseAll();
      selectedBtnId = null;
    }
    const layer = document.getElementById("gamepad-layer");
    const bar = document.getElementById("sf-edit-bar");
    const grid = document.getElementById("sf-edit-grid");
    if (layer) layer.classList.toggle("editing", editMode);
    if (bar) bar.hidden = !editMode;
    if (grid) grid.hidden = !(editMode && store.snapGrid);
    applyBtnConfigs();
    updateEditorPropsBar();
  }

  function applyUiState() {
    const slot = curSlot();
    document.body.dataset.uiTheme = store.uiTheme;
    try { window.LavkaDisplayBridge?.setUiTheme?.(store.uiTheme); } catch (_) {}

    const layer = document.getElementById("gamepad-layer");
    const isGuest = Boolean(window.sfOnline?.isGuestConnected());
    const isSpec = Boolean(window.sfOnline?.isSpectator?.());
    const effectiveMode = isSpec ? "off" : (isGuest ? "1p" : store.mode);

    if (layer) {
      layer.dataset.mode = effectiveMode;
      layer.dataset.layout = slot.layout;
      layer.dataset.skin = slot.skin;
      layer.dataset.extra = slot.extraActions ? "1" : "0";
      layer.dataset.floatStick = slot.floatingStick ? "1" : "0";
      layer.style.setProperty("--gp-opacity", String(slot.opacity));
      layer.style.setProperty("--gp-scale", String(slot.scale));
      layer.hidden = (effectiveMode === "off");
    }

    window.sfSetReserveMargins?.(store.reserveMargins);
    applyBtnConfigs();
    if (editMode) updateEditorPropsBar();

    const guestTag = document.getElementById("sf-guest-badge");
    const onlineHud = document.getElementById("sf-online-hud");
    if (guestTag) {
      const hudShown = Boolean(onlineHud && !onlineHud.hidden);
      guestTag.hidden = !isGuest || hudShown;
      if (isGuest) guestTag.textContent = isSpec ? "👁 РЕЖИМ ЗРИТЕЛЯ" : "ИГРОК 2 · ОНЛАЙН";
    }

    const modeBtn = document.getElementById("sf-btn-mode");
    if (modeBtn) {
      modeBtn.textContent = isSpec ? "ЗРИТ." : isGuest ? "ИГРОК 2" : (store.mode === "2p" ? "2P ЛОК." : store.mode === "off" ? "СКРЫТО" : "1P");
      modeBtn.classList.toggle("accent", store.mode === "2p" || isGuest);
    }

    document.querySelectorAll("[data-set-theme]").forEach((el) => {
      el.classList.toggle("active", el.dataset.setTheme === store.uiTheme);
    });
    document.querySelectorAll("[data-set-screen]").forEach((el) => {
      const cur = window.sfGetDisplayMode?.() || "wide";
      const match = el.dataset.setScreen === cur || (el.dataset.setScreen === "fields" && cur === "4:3");
      el.classList.toggle("active", match);
    });
    document.querySelectorAll("[data-set-slot]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.setSlot) === store.activeSlot);
    });
    document.querySelectorAll("[data-set-mode]").forEach((el) => {
      el.classList.toggle("active", el.dataset.setMode === store.mode);
    });
    document.querySelectorAll("[data-set-layout]").forEach((el) => {
      el.classList.toggle("active", el.dataset.setLayout === slot.layout);
    });
    document.querySelectorAll("[data-set-skin]").forEach((el) => {
      el.classList.toggle("active", el.dataset.setSkin === slot.skin);
    });
    document.querySelectorAll("[data-set-haptic]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.setHaptic) === store.haptic);
    });
    document.querySelectorAll("[data-set-scale]").forEach((el) => {
      el.classList.toggle("active", Math.abs(Number(el.dataset.setScale) - slot.scale) < 0.05);
    });

    const opRange = document.getElementById("sf-opt-opacity");
    const opVal = document.getElementById("sf-opt-opacity-val");
    if (opRange) opRange.value = String(Math.round(slot.opacity * 100));
    if (opVal) opVal.textContent = Math.round(slot.opacity * 100) + "%";

    const extraToggle = document.getElementById("sf-opt-extra");
    if (extraToggle) extraToggle.checked = slot.extraActions;
    const floatToggle = document.getElementById("sf-opt-float");
    if (floatToggle) floatToggle.checked = slot.floatingStick;
    const resToggle = document.getElementById("sf-opt-margins");
    if (resToggle) resToggle.checked = store.reserveMargins;
    const p2Toggle = document.getElementById("sf-opt-pad2");
    if (p2Toggle) p2Toggle.checked = store.padForP2;
  }

  function init() {
    document.querySelectorAll("[data-btn-id]").forEach(bindEditableButton);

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
        window.sfSfx?.click();
        if (window.sfOnline?.isGuestConnected()) return;
        const order = ["1p", "2p", "off"];
        const next = order[(order.indexOf(store.mode) + 1) % order.length];
        releaseAll();
        store.mode = next;
        saveStore();
        applyUiState();
      });
    }

    const cfgBtn = document.getElementById("sf-btn-cfg");
    const cfgModal = document.getElementById("settings-modal");
    const cfgClose = document.getElementById("sf-cfg-close");
    if (cfgBtn && cfgModal) cfgBtn.addEventListener("click", () => { haptic(); window.sfSfx?.click(); if (editMode) setEditMode(false); cfgModal.hidden = false; });
    if (cfgClose && cfgModal) cfgClose.addEventListener("click", () => { haptic(); window.sfSfx?.back(); cfgModal.hidden = true; window.sfFocusPlayer?.(); });
    if (cfgModal) {
      cfgModal.addEventListener("click", (e) => {
        if (e.target === cfgModal) { window.sfSfx?.back(); cfgModal.hidden = true; window.sfFocusPlayer?.(); }
      });
    }

    document.querySelectorAll("[data-set-theme]").forEach((el) => {
      el.addEventListener("click", () => {
        haptic(); window.sfSfx?.toggle();
        store.uiTheme = el.dataset.setTheme;
        saveStore();
        applyUiState();
      });
    });

    document.querySelectorAll("[data-set-screen]").forEach((el) => {
      el.addEventListener("click", () => {
        haptic(); window.sfSfx?.toggle();
        const nextScreen = el.dataset.setScreen;
        window.flashSetDisplayMode?.(nextScreen);
        try { window.LavkaDisplayBridge?.setMode?.(nextScreen); } catch (_) {}
        applyUiState();
      });
    });

    document.querySelectorAll("[data-set-slot], [data-edit-slot]").forEach((el) => {
      el.addEventListener("click", () => {
        haptic(); window.sfSfx?.confirm();
        const idx = Number(el.dataset.setSlot ?? el.dataset.editSlot);
        if ([0, 1, 2].includes(idx)) {
          store.activeSlot = idx;
          selectedBtnId = null;
          saveStore();
          applyUiState();
        }
      });
    });

    document.querySelectorAll("[data-set-mode]").forEach((el) => {
      el.addEventListener("click", () => { haptic(); window.sfSfx?.toggle(); releaseAll(); store.mode = el.dataset.setMode; saveStore(); applyUiState(); });
    });
    document.querySelectorAll("[data-set-layout]").forEach((el) => {
      el.addEventListener("click", () => {
        haptic(); window.sfSfx?.toggle();
        releaseAll();
        curSlot().layout = el.dataset.setLayout;
        if (store.mode === "off") store.mode = "1p";
        saveStore();
        applyUiState();
      });
    });
    document.querySelectorAll("[data-set-skin]").forEach((el) => {
      el.addEventListener("click", () => { haptic(); window.sfSfx?.toggle(); curSlot().skin = el.dataset.setSkin; saveStore(); applyUiState(); });
    });
    document.querySelectorAll("[data-set-haptic]").forEach((el) => {
      el.addEventListener("click", () => { store.haptic = Number(el.dataset.setHaptic); saveStore(); haptic(); window.sfSfx?.toggle(); applyUiState(); });
    });
    document.querySelectorAll("[data-set-scale]").forEach((el) => {
      el.addEventListener("click", () => { haptic(); window.sfSfx?.toggle(); curSlot().scale = Number(el.dataset.setScale); saveStore(); applyUiState(); });
    });

    const extraToggle = document.getElementById("sf-opt-extra");
    if (extraToggle) extraToggle.addEventListener("change", () => { window.sfSfx?.toggle(); curSlot().extraActions = extraToggle.checked; saveStore(); applyUiState(); });

    const floatToggle = document.getElementById("sf-opt-float");
    if (floatToggle) floatToggle.addEventListener("change", () => { window.sfSfx?.toggle(); curSlot().floatingStick = floatToggle.checked; saveStore(); applyUiState(); });

    const opRange = document.getElementById("sf-opt-opacity");
    if (opRange) opRange.addEventListener("input", () => { curSlot().opacity = Number(opRange.value) / 100; saveStore(); applyUiState(); });

    const resToggle = document.getElementById("sf-opt-margins");
    if (resToggle) resToggle.addEventListener("change", () => { window.sfSfx?.toggle(); store.reserveMargins = resToggle.checked; saveStore(); applyUiState(); });

    const p2Toggle = document.getElementById("sf-opt-pad2");
    if (p2Toggle) p2Toggle.addEventListener("change", () => { window.sfSfx?.toggle(); store.padForP2 = p2Toggle.checked; saveStore(); });

    // Editor toolbar controls
    const editStartBtn = document.getElementById("sf-btn-edit-layout");
    const editDoneBtn = document.getElementById("sf-edit-done");
    const editResetBtn = document.getElementById("sf-edit-reset");
    const snapBtn = document.getElementById("sf-edit-snap");
    const ebScale = document.getElementById("sf-eb-scale");
    const ebOp = document.getElementById("sf-eb-op");
    const ebHide = document.getElementById("sf-eb-hide");
    const ebResetOne = document.getElementById("sf-eb-reset-one");

    if (editStartBtn) {
      editStartBtn.addEventListener("click", () => {
        haptic(); window.sfSfx?.confirm();
        if (cfgModal) cfgModal.hidden = true;
        if (store.mode === "off") { store.mode = "1p"; saveStore(); applyUiState(); }
        setEditMode(true);
      });
    }
    if (editDoneBtn) editDoneBtn.addEventListener("click", () => { haptic(); window.sfSfx?.confirm(); saveStore(); setEditMode(false); window.sfFocusPlayer?.(); });
    if (editResetBtn) {
      editResetBtn.addEventListener("click", () => {
        haptic(); window.sfSfx?.back();
        curSlot().btns = {};
        selectedBtnId = null;
        saveStore();
        applyBtnConfigs();
        updateEditorPropsBar();
      });
    }
    if (snapBtn) {
      snapBtn.addEventListener("click", () => {
        haptic(); window.sfSfx?.toggle();
        store.snapGrid = !store.snapGrid;
        saveStore();
        updateEditorPropsBar();
      });
    }
    if (ebScale) {
      ebScale.addEventListener("input", () => {
        if (!selectedBtnId) return;
        const val = Number(ebScale.value) / 100;
        ensureBtnCfg(selectedBtnId).s = Number(val.toFixed(2));
        applyBtnConfigs();
        updateEditorPropsBar();
      });
      ebScale.addEventListener("change", saveStore);
    }
    if (ebOp) {
      ebOp.addEventListener("input", () => {
        if (!selectedBtnId) return;
        const val = Number(ebOp.value) / 100;
        ensureBtnCfg(selectedBtnId).o = Number(val.toFixed(2));
        applyBtnConfigs();
        updateEditorPropsBar();
      });
      ebOp.addEventListener("change", saveStore);
    }
    if (ebHide) {
      ebHide.addEventListener("click", () => {
        if (!selectedBtnId) return;
        haptic(); window.sfSfx?.toggle();
        const cfg = ensureBtnCfg(selectedBtnId);
        cfg.h = !cfg.h;
        saveStore();
        applyBtnConfigs();
        updateEditorPropsBar();
      });
    }
    if (ebResetOne) {
      ebResetOne.addEventListener("click", () => {
        if (!selectedBtnId) return;
        haptic(); window.sfSfx?.back();
        if (curSlot().btns) delete curSlot().btns[selectedBtnId];
        saveStore();
        applyBtnConfigs();
        updateEditorPropsBar();
      });
    }

    // Layout Code Modal
    const codeBtn = document.getElementById("sf-edit-code");
    const codeModal = document.getElementById("sf-code-modal");
    const codeClose = document.getElementById("sf-code-close");
    const codeText = document.getElementById("sf-layout-code-text");
    const codeCopy = document.getElementById("sf-code-copy");
    const codeApply = document.getElementById("sf-code-apply");
    if (codeBtn && codeModal && codeText) {
      codeBtn.addEventListener("click", () => {
        haptic(); window.sfSfx?.click();
        codeText.value = exportSlotCode();
        codeModal.hidden = false;
      });
    }
    if (codeClose && codeModal) codeClose.addEventListener("click", () => { window.sfSfx?.back(); codeModal.hidden = true; });
    if (codeModal) codeModal.addEventListener("click", (e) => { if (e.target === codeModal) codeModal.hidden = true; });
    if (codeCopy && codeText) {
      codeCopy.addEventListener("click", () => {
        haptic(); window.sfSfx?.confirm();
        try { navigator.clipboard?.writeText(codeText.value); } catch (_) {}
        codeCopy.textContent = "СКОПИРОВАНО ✓";
        window.setTimeout(() => { codeCopy.textContent = "📋 КОПИРОВАТЬ"; }, 1400);
      });
    }
    if (codeApply && codeText) {
      codeApply.addEventListener("click", () => {
        haptic();
        if (importSlotCode(codeText.value)) {
          window.sfSfx?.confirm();
          codeApply.textContent = "ПРИМЕНЕНО ✓";
          window.setTimeout(() => {
            codeApply.textContent = "✓ ПРИМЕНИТЬ КОД";
            if (codeModal) codeModal.hidden = true;
          }, 900);
        } else {
          window.sfSfx?.back();
          codeApply.textContent = "НЕВЕРНЫЙ КОД";
          window.setTimeout(() => { codeApply.textContent = "✓ ПРИМЕНИТЬ КОД"; }, 1400);
        }
      });
    }

    window.addEventListener("sf:layout", () => {
      const cur = window.sfGetDisplayMode?.() || "wide";
      document.querySelectorAll("[data-set-screen]").forEach((el) => {
        const match = el.dataset.setScreen === cur || (el.dataset.setScreen === "fields" && cur === "4:3");
        el.classList.toggle("active", match);
      });
    });

    document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") releaseAll(); });
    window.addEventListener("blur", releaseAll);

    // Automatically hide native Android top-right Lavka bar whenever any web modal or editor is open
    const overlayIds = ["online-modal", "settings-modal", "sf-code-modal", "sf-edit-bar"];
    function syncNativeOverlay() {
      const anyOpen = overlayIds.some((id) => {
        const el = document.getElementById(id);
        return Boolean(el && !el.hidden);
      });
      try { window.LavkaDisplayBridge?.setOverlayOpen?.(anyOpen); } catch (_) {}
    }
    const overlayObs = new MutationObserver(syncNativeOverlay);
    overlayIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) overlayObs.observe(el, { attributes: true, attributeFilter: ["hidden"] });
    });
    syncNativeOverlay();

    applyUiState();
    window.requestAnimationFrame(pollGamepads);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
