// Звук, вибрация, настройки/темы/доступность, облачная синхронизация (store_prefs), подковы лавки и эффекты.
// Общий модуль для me.html и страниц сайта; все вызовы безопасны при отсутствии DOM/Audio/сети.
"use strict";

const STORE_ACHIEVEMENTS = [
  { id: "first_install", tier: "bronze", ru: "Первая подкова", en: "First horseshoe", descRu: "Поставили или запустили первое изделие", descEn: "Launched or downloaded your first app" },
  { id: "first_update", tier: "silver", ru: "Подковщик", en: "Farrier", descRu: "Обновили изделие до новой версии", descEn: "Updated an app to a new version" },
  { id: "flea", tier: "gold", ru: "Подкованная блоха", en: "Shod flea", descRu: "Попробовали все изделия мастерской", descEn: "Tried every app from the workshop" },
  { id: "profile", tier: "bronze", ru: "Свой человек", en: "One of us", descRu: "Завели профиль игрока", descEn: "Created a player profile" },
  { id: "social", tier: "silver", ru: "Слово мастеру", en: "A word to the master", descRu: "Написали отзыв, пост или комментарий", descEn: "Wrote a review, post or comment" },
  { id: "secret", tier: "gold", ru: "Блоха под микроскопом", en: "Flea under the microscope", descRu: "Нашли тайник в «О лавке»", descEn: "Found the secret in “About”" },
];

const Prefs = {
  KEY: "lavka_prefs",
  DEFAULTS: {
    theme: "SYSTEM",
    palette: "CLASSIC",
    lang: "RU",
    largeText: false,
    highContrast: false,
    reduceMotion: false,
    seasonal: true,
    sound: true,
    vibration: true,
    consoleMode: false,
    consoleEra: "PS5",
    consoleLayout: "XMB",
    consoleAccent: "GOLD",
    consoleSoundPack: "XMB",
    consoleOledDim: true,
    consoleFavorites: [],
    consoleRecent: [],
    unlocked: [],
    updatedAt: 0,
  },
  _cache: null,
  _pushTimer: 0,

  get() {
    if (this._cache) return this._cache;
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(this.KEY) || "{}") || {}; } catch (e) { raw = {}; }
    const p = { ...this.DEFAULTS, ...raw };
    const storedLang = Lavka.store("lang");
    if (storedLang === "ru" || storedLang === "en") p.lang = storedLang.toUpperCase();
    if (!Array.isArray(p.consoleFavorites)) p.consoleFavorites = [];
    if (!Array.isArray(p.consoleRecent)) p.consoleRecent = [];
    if (!Array.isArray(p.unlocked)) p.unlocked = [];
    this._cache = p;
    return p;
  },

  set(patch, skipSync = false) {
    const prev = this.get();
    const next = { ...prev, ...patch, updatedAt: Date.now() };
    this._cache = next;
    try { localStorage.setItem(this.KEY, JSON.stringify(next)); } catch (e) { /* ignore */ }
    if (patch.lang && typeof Lavka !== "undefined") {
      const l = String(patch.lang).toLowerCase();
      if (l !== Lavka.lang) Lavka.setLang(l);
    }
    this.apply();
    if (!skipSync) this.schedulePush();
    document.dispatchEvent(new CustomEvent("lavka:prefs", { detail: next }));
    return next;
  },

  apply() {
    const p = this.get();
    const root = document.documentElement;
    if (p.theme === "DARK") root.setAttribute("data-theme", "dark");
    else if (p.theme === "LIGHT") root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    if (p.palette && p.palette !== "CLASSIC") root.setAttribute("data-palette", p.palette.toLowerCase());
    else root.removeAttribute("data-palette");
    root.toggleAttribute("data-contrast", !!p.highContrast);
    root.toggleAttribute("data-large", !!p.largeText);
    root.toggleAttribute("data-reduce", !!p.reduceMotion);
    // Обновляем цвет системной строки состояния
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas.length) {
      const dark = p.theme === "DARK" || (p.theme === "SYSTEM" && matchMedia("(prefers-color-scheme: dark)").matches);
      metas.forEach(m => { if (!m.media) m.content = dark ? "#1A0D07" : "#2B140A"; });
    }
  },

  addRecent(appId) {
    if (!appId) return;
    const p = this.get();
    const next = [appId, ...p.consoleRecent.filter(x => x !== appId)].slice(0, 5);
    this.set({ consoleRecent: next });
  },

  toggleFav(appId) {
    if (!appId) return;
    const p = this.get();
    const has = p.consoleFavorites.includes(appId);
    const next = has ? p.consoleFavorites.filter(x => x !== appId) : [...p.consoleFavorites, appId];
    this.set({ consoleFavorites: next });
    return !has;
  },

  toCloudPayload() {
    const p = this.get();
    return {
      consoleMode: !!p.consoleMode,
      consoleEra: p.consoleEra,
      consoleLayout: p.consoleLayout,
      consoleAccent: p.consoleAccent,
      consoleSoundPack: p.consoleSoundPack,
      consoleOledDim: !!p.consoleOledDim,
      consoleFavorites: p.consoleFavorites,
      consoleRecent: p.consoleRecent.slice(0, 5),
      theme: p.theme,
      palette: p.palette || "CLASSIC",
      lang: (Lavka.lang || "ru").toUpperCase(),
      unlocked: p.unlocked,
      updatedAt: p.updatedAt || Date.now(),
    };
  },

  schedulePush() {
    if (typeof App === "undefined" || !App.me) return;
    clearTimeout(this._pushTimer);
    this._pushTimer = setTimeout(() => {
      if (!App.me) return;
      App.rpc("store_prefs_put", App.auth({ p_data: this.toCloudPayload() })).catch(() => {});
    }, 1500);
  },

  async syncFromCloud() {
    if (typeof App === "undefined" || !App.me) return;
    try {
      const res = await App.rpc("store_prefs_get", App.auth());
      const cur = this.get();
      if (!res || !res.data) {
        if (cur.updatedAt > 0) this.schedulePush();
        return;
      }
      const d = res.data;
      const remoteAt = Math.max(res.at ? Date.parse(res.at) || 0 : 0, +d.updatedAt || 0);
      const localAt = cur.updatedAt || 0;
      const applyScalar = remoteAt > localAt || localAt === 0;
      const validIds = new Set(STORE_ACHIEVEMENTS.map(a => a.id));
      const rFavs = Array.isArray(d.consoleFavorites) ? d.consoleFavorites.filter(Boolean) : [];
      const rRec = Array.isArray(d.consoleRecent) ? d.consoleRecent.filter(Boolean) : [];
      const rAch = Array.isArray(d.unlocked) ? d.unlocked.filter(x => validIds.has(x)) : [];

      const mergedFavs = [...new Set([...cur.consoleFavorites, ...rFavs])];
      const mergedAch = [...new Set([...cur.unlocked, ...rAch])];
      const mergedRec = [...new Set(applyScalar ? [...rRec, ...cur.consoleRecent] : [...cur.consoleRecent, ...rRec])].slice(0, 5);

      const patch = {
        consoleFavorites: mergedFavs,
        consoleRecent: mergedRec,
        unlocked: mergedAch,
      };
      if (applyScalar) {
        if (typeof d.consoleMode === "boolean") patch.consoleMode = d.consoleMode;
        if (["PS5", "PS4", "PS3", "PS2", "PS1"].includes(d.consoleEra)) patch.consoleEra = d.consoleEra;
        if (["XMB", "SHELF"].includes(d.consoleLayout)) patch.consoleLayout = d.consoleLayout;
        if (["GOLD", "CRYSTAL", "PS5", "SWITCH"].includes(d.consoleAccent)) patch.consoleAccent = d.consoleAccent;
        if (["XMB", "LAVKA"].includes(d.consoleSoundPack)) patch.consoleSoundPack = d.consoleSoundPack;
        if (typeof d.consoleOledDim === "boolean") patch.consoleOledDim = d.consoleOledDim;
        if (["SYSTEM", "LIGHT", "DARK"].includes(d.theme)) patch.theme = d.theme;
        if (["CLASSIC", "OBSIDIAN", "PRYANIK", "KREMLIN", "FOREST"].includes(d.palette)) patch.palette = d.palette;
        if (["RU", "EN"].includes(d.lang)) patch.lang = d.lang;
        patch.updatedAt = remoteAt || Date.now();
      }
      this._cache = { ...cur, ...patch };
      try { localStorage.setItem(this.KEY, JSON.stringify(this._cache)); } catch (e) { /* ignore */ }
      if (applyScalar && patch.lang && patch.lang.toLowerCase() !== Lavka.lang) {
        Lavka.setLang(patch.lang.toLowerCase());
      }
      this.apply();

      const needPush = cur.consoleFavorites.some(x => !rFavs.includes(x))
        || cur.unlocked.some(x => !rAch.includes(x))
        || (!applyScalar && localAt > remoteAt);
      if (needPush) this.schedulePush();
    } catch (e) { /* оффлайн или старый сервер — пропускаем */ }
  },
};

const Sfx = {
  _ctx: null,
  _buf: new Map(),
  _loading: new Map(),
  _bootEl: null,

  _ac() {
    if (!this._ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this._ctx = new AC();
    }
    if (this._ctx && this._ctx.state === "suspended") this._ctx.resume().catch(() => {});
    return this._ctx;
  },

  async _load(name) {
    if (this._buf.has(name)) return this._buf.get(name);
    if (this._loading.has(name)) return this._loading.get(name);
    const p = (async () => {
      const ac = this._ac();
      if (!ac) return null;
      const r = await fetch(`assets/sfx/${name}.wav`);
      if (!r.ok) return null;
      const arr = await r.arrayBuffer();
      const buf = await ac.decodeAudioData(arr);
      this._buf.set(name, buf);
      return buf;
    })().catch(() => null);
    this._loading.set(name, p);
    return p;
  },

  play(name, rate = 1, vol = 1, pan = 0) {
    if (!Prefs.get().sound) return;
    const ac = this._ac();
    const fire = (buf) => {
      if (!buf || !Prefs.get().sound) return;
      try {
        const s = ac.createBufferSource();
        s.buffer = buf;
        if (rate !== 1) s.playbackRate.value = Math.max(0.5, Math.min(2, rate));
        let node = s;
        if (vol < 0.99 && ac.createGain) {
          const g = ac.createGain();
          g.gain.value = Math.max(0.05, Math.min(1.2, vol));
          node.connect(g);
          node = g;
        }
        if (Math.abs(pan) > 0.01 && typeof ac.createStereoPanner === "function") {
          const p = ac.createStereoPanner();
          p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
          node.connect(p);
          node = p;
        }
        node.connect(ac.destination);
        s.start(0);
      } catch (e) { /* ignore */ }
    };
    if (ac && this._buf.has(name)) {
      fire(this._buf.get(name));
      return;
    }
    this._load(name).then(fire);
  },

  _jit(base, spread = 0.05) { return base + (Math.random() - 0.5) * 2 * spread; },
  _lastDown: 0,
  _lastPop: 0,

  tick() { this.play("tick", this._jit(1, 0.05), 0.45); },
  pop() { this.play("pop", 0.92 + Math.random() * 0.2, 0.6); },
  coin() { this.play("coin", this._jit(1, 0.03), 0.8); },
  anvil() { this.play("anvil", 0.94 + Math.random() * 0.14, 0.9); },
  bell() { this.play("bell", 1, 0.85); },
  steam() { this.play("steam", 1, 0.7); },
  whoosh() { this.play("whoosh", this._jit(1, 0.05), 0.55); },

  // Живая игрушечная звуковая палитра (полная пара с Android Sounds.kt)
  tapDown() {
    const now = performance.now();
    if (now - this._lastDown < 30) return;
    this._lastDown = now;
    this.play("tick", this._jit(0.82, 0.05), 0.24);
    this.buzz("soft");
  },
  tapUp(pitch = 1) {
    const now = performance.now();
    if (now - this._lastPop < 26) return;
    this._lastPop = now;
    this.play("pop", this._jit(1.02 * pitch, 0.06), 0.44);
    this.buzz("jelly");
  },
  buttonClick() {
    const now = performance.now();
    if (now - this._lastPop < 26) return;
    this._lastPop = now;
    this.play("pop", this._jit(1.06, 0.05), 0.56);
    this.play("tick", this._jit(1.18, 0.04), 0.22);
    this.buzz("bounce");
  },
  chipTick(step = 0) {
    const scale = [0.92, 0.99, 1.06, 1.14, 1.22];
    const r = scale[Math.abs(step) % scale.length];
    this.play("tick", this._jit(r, 0.03), 0.36);
    this.play("pop", this._jit(r * 1.04, 0.03), 0.22);
    this.buzz("tap");
  },
  switchOn() {
    this.play("pop", this._jit(1.22, 0.03), 0.5);
    this.play("tick", 1.32, 0.2);
    this.buzz("switchOn");
  },
  switchOff() {
    this.play("pop", this._jit(0.76, 0.03), 0.42);
    this.buzz("switchOff");
  },
  tabHop(idx = 0) {
    const notes = [0.88, 1.0, 1.13, 1.27];
    const r = notes[Math.max(0, Math.min(notes.length - 1, idx))];
    this.play("pop", r, 0.48);
    this.play("tick", r * 1.1, 0.2);
    this.buzz("tab");
  },
  starNote(stars = 1) {
    const notes = [0.84, 0.96, 1.08, 1.22, 1.38];
    const r = notes[Math.max(0, Math.min(notes.length - 1, stars - 1))];
    this.play("pop", r, 0.46);
    this.play("coin", r, 0.34 + stars * 0.06);
    this.buzz(stars >= 5 ? "success" : "star");
  },
  cardOpen() {
    const now = performance.now();
    if (now - this._lastPop < 28) return;
    this._lastPop = now;
    this.play("whoosh", this._jit(1.18, 0.05), 0.32);
    this.play("pop", this._jit(1.06, 0.04), 0.32);
    this.buzz("jelly");
  },
  backSoft() {
    this.play("pop", this._jit(0.80, 0.04), 0.34);
    this.play("whoosh", 0.86, 0.2);
    this.buzz("soft");
  },
  likePop(on = true) {
    if (on) {
      this.play("pop", 1.24, 0.54);
      this.play("coin", 1.14, 0.42);
      this.buzz("bounce");
    } else {
      this.play("pop", 0.78, 0.36);
      this.buzz("soft");
    }
  },
  secretTap(step = 1) {
    const r = Math.min(1.65, 0.86 + Math.min(7, step) * 0.1);
    this.play("tick", r, 0.44);
    this.play("pop", r * 1.05, 0.32);
    this.buzz(step >= 7 ? "success" : "star");
  },
  lockedShake() {
    this.play("tick", 0.62, 0.34);
    this.buzz("switchOff");
  },
  introGather() {
    this.play("whoosh", 0.72, 0.34);
    this.play("steam", 0.84, 0.22);
    this.buzz("soft");
  },
  introSingularity() {
    this.play("whoosh", 1.12, 0.52);
    this.play("tick", 1.48, 0.18);
    this.buzz("consoleLaunch");
  },
  introSupernova() {
    this.play("anvil", 0.96, 0.78);
    this.play("bell", 1.04, 0.72);
    this.play("coin", 1.14, 0.44);
    this.buzz("hit");
  },
  panFor(index, count) {
    if (!count || count <= 1) return 0;
    const t = Math.max(0, Math.min(1, index / (count - 1)));
    return (t - 0.5) * 1.3;
  },

  gameboot(era = null) {
    const k = String(era || (Prefs.get().consoleLayout === "SHELF" ? "SWITCH" : Prefs.get().consoleEra) || "PS5").toUpperCase();
    if (k === "SWITCH") {
      this.play("pop", 1.32, 0.56);
      setTimeout(() => this.play("coin", 1.18, 0.64), 95);
    } else if (k === "PS1") {
      this.play("bell", 0.88, 0.72);
      setTimeout(() => this.play("whoosh", 0.9, 0.45), 110);
    } else if (k === "PS2") {
      this.play("bell", 0.76, 0.78);
      setTimeout(() => this.play("coin", 0.82, 0.52), 140);
    } else if (k === "PS3") {
      this.play("bell", 1.06, 0.82);
      setTimeout(() => this.play("coin", 1.14, 0.68), 130);
    } else if (k === "PS4") {
      this.play("whoosh", 1.22, 0.5);
      setTimeout(() => this.play("bell", 1.12, 0.74), 85);
    } else {
      this.play("bell", 1.02, 0.78);
      setTimeout(() => this.play("coin", 1.08, 0.62), 120);
    }
    this.buzz("consoleLaunch");
  },

  _eraKey(era) { return String(era || Prefs.get().consoleEra || "PS5").toLowerCase(); },
  navMove(era, pan = 0) {
    if (Prefs.get().consoleSoundPack === "LAVKA") {
      this.play("tick", this._jit(1, 0.04), 0.46, pan);
    } else {
      this.play(`sfx_${this._eraKey(era)}_move`, this._jit(1, 0.025), 0.92, pan);
    }
    this.buzz("consoleMove");
  },
  navCross(era, pan = 0) {
    if (Prefs.get().consoleSoundPack === "LAVKA") {
      this.play("whoosh", this._jit(1.12, 0.04), 0.36, pan);
      this.play("tick", this._jit(1.06, 0.03), 0.36, pan);
    } else {
      this.play(`sfx_${this._eraKey(era)}_move`, this._jit(1.14, 0.03), 0.96, pan);
    }
    this.buzz("consoleCross");
  },
  navOk(era) {
    if (Prefs.get().consoleSoundPack === "LAVKA") this.play("pop", this._jit(1.06, 0.03), 0.62);
    else this.play(`sfx_${this._eraKey(era)}_ok`, 1, 0.95);
    this.buzz("consoleOk");
  },
  navBack(era) {
    if (Prefs.get().consoleSoundPack === "LAVKA") this.play("whoosh", 0.9, 0.5);
    else this.play(`sfx_${this._eraKey(era)}_back`, 1, 0.9);
    this.buzz("consoleBack");
  },
  navEdge(era) {
    if (Prefs.get().consoleSoundPack === "LAVKA") this.play("tick", 0.68, 0.32);
    else this.play(`sfx_${this._eraKey(era)}_move`, 0.72, 0.5);
    this.buzz("consoleEdge");
  },
  switchMove(pan = 0) {
    if (Prefs.get().consoleSoundPack === "LAVKA") {
      this.play("tick", this._jit(1.18, 0.03), 0.48, pan);
    } else {
      this.play("tick", this._jit(1.26, 0.03), 0.44, pan);
      this.play("pop", this._jit(1.12, 0.025), 0.24, pan);
    }
    this.buzz("consoleMove");
  },
  switchOk() {
    this.play("pop", 1.24, 0.54);
    this.play("tick", 1.38, 0.28);
    this.buzz("consoleOk");
  },
  switchBack() {
    this.play("pop", 0.82, 0.44);
    this.buzz("consoleBack");
  },

  boot(era) {
    this.stopBoot();
    if (!Prefs.get().sound) return;
    try {
      const a = new Audio(`assets/sfx/boot_${this._eraKey(era)}.wav`);
      a.volume = 0.85;
      this._bootEl = a;
      a.play().catch(() => {});
    } catch (e) { /* ignore */ }
  },
  stopBoot() {
    if (this._bootEl) {
      try { this._bootEl.pause(); this._bootEl.currentTime = 0; } catch (e) {}
      this._bootEl = null;
    }
  },

  buzz(type = "tap") {
    if (!Prefs.get().vibration || !navigator.vibrate) return;
    try {
      const map = {
        soft: 7,
        tap: 11,
        jelly: 14,
        tab: 15,
        star: [10, 16, 12],
        bounce: [14, 22, 10],
        switchOn: [10, 16, 16],
        switchOff: 14,
        hit: 35,
        success: [0, 25, 65, 42],
        consoleMove: 6,
        consoleCross: [7, 12, 7],
        consoleOk: [12, 18, 10],
        consoleBack: 9,
        consoleEdge: [6, 12, 6],
        consoleLaunch: [18, 28, 36],
      };
      navigator.vibrate(map[type] || 12);
    } catch (e) { /* ignore */ }
  },
};

const ShopAch = {
  _queue: [],
  _showing: false,

  list() { return STORE_ACHIEVEMENTS; },
  unlocked() { return Prefs.get().unlocked || []; },
  has(id) { return this.unlocked().includes(id); },

  unlock(id) {
    const a = STORE_ACHIEVEMENTS.find(x => x.id === id);
    if (!a || this.has(id)) return false;
    const next = [...this.unlocked(), id];
    Prefs.set({ unlocked: next });
    this._queue.push(a);
    this._nextToast();
    return true;
  },

  _nextToast() {
    if (this._showing || !this._queue.length) return;
    this._showing = true;
    const a = this._queue.shift();
    Sfx.coin();
    Sfx.buzz("success");
    Effects.sparks(innerWidth / 2, innerHeight - 110, 32);

    const el = document.createElement("div");
    el.className = `ach-toast tier-${a.tier}`;
    const en = typeof Lavka !== "undefined" && Lavka.lang === "en";
    el.innerHTML = `<div class="ach-icon">${typeof Lavka !== "undefined" ? Lavka.shoe : "🏅"}</div>
      <div class="ach-body"><small>${en ? "Shop horseshoe unlocked!" : "Получена подкова лавки!"}</small>
      <b>${en ? a.en : a.ru}</b><span>${en ? a.descEn : a.descRu}</span></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
    setTimeout(() => {
      el.classList.remove("on");
      setTimeout(() => {
        el.remove();
        this._showing = false;
        this._nextToast();
      }, 260);
    }, 3200);
  },
};

const Effects = {
  reduced() {
    return Prefs.get().reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  },

  sparks(cx = innerWidth / 2, cy = innerHeight / 2, count = 34) {
    if (this.reduced()) return;
    const cv = document.createElement("canvas");
    cv.className = "fx-canvas";
    cv.width = innerWidth;
    cv.height = innerHeight;
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d");
    const colors = ["#F2B531", "#FFE08A", "#E0503A", "#FBE2B8"];
    const parts = Array.from({ length: count }, () => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 280;
      return {
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 3 + Math.floor(Math.random() * 5),
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.5 + Math.random() * 0.45,
      };
    });
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, cv.width, cv.height);
      let alive = false;
      for (const p of parts) {
        p.life -= dt;
        if (p.life <= 0) continue;
        alive = true;
        p.vy += 520 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      if (alive) requestAnimationFrame(tick);
      else cv.remove();
    };
    requestAnimationFrame(tick);
  },

  season() {
    if (!Prefs.get().seasonal) return null;
    const d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    if ((m === 12 && day >= 20) || (m === 1 && day <= 10)) {
      return { id: "ny", ru: "С Новым годом! Мастерская украшена к празднику.", en: "Happy New Year! The workshop is dressed for winter." };
    }
    if (m === 3 && day >= 1 && day <= 8) {
      return { id: "march8", ru: "Весна в мастерской — тёплых игр и ярких побед!", en: "Spring in the workshop — warm games and bright wins!" };
    }
    if (m === 10 && day >= 10 && day <= 12) {
      return { id: "bday", ru: "День рождения «Лавки Левши»! Спасибо, что вы с нами.", en: "Levsha's Shop birthday! Thanks for being with us." };
    }
    return null;
  },

  seasonalOverlay(container) {
    const s = this.season();
    if (!s || !container || this.reduced()) return;
    const cv = document.createElement("canvas");
    cv.className = "season-cv";
    container.appendChild(cv);
    const resize = () => { cv.width = container.clientWidth || 360; cv.height = container.clientHeight || 190; };
    resize();
    const ctx = cv.getContext("2d");
    const flakes = Array.from({ length: 24 }, () => ({
      x: Math.random() * cv.width,
      y: Math.random() * cv.height,
      vy: 18 + Math.random() * 28,
      vx: -10 + Math.random() * 20,
      sz: 3 + Math.random() * 3,
      c: s.id === "ny" ? "#EEF3FB" : s.id === "march8" ? "#F98A5A" : "#F2B531",
    }));
    let raf = 0, last = performance.now();
    const loop = (now) => {
      if (!document.body.contains(cv)) { cancelAnimationFrame(raf); return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const f of flakes) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.y > cv.height) { f.y = -6; f.x = Math.random() * cv.width; }
        if (f.x < 0) f.x = cv.width;
        if (f.x > cv.width) f.x = 0;
        ctx.fillStyle = f.c;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.sz, f.sz);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  },

  forgeIntro(onDone, force = false) {
    if (this.reduced() || Prefs.get().consoleMode) { onDone && onDone(); return; }
    if (!force) {
      try {
        if (sessionStorage.getItem("levsha_intro_seen")) { onDone && onDone(); return; }
        sessionStorage.setItem("levsha_intro_seen", "1");
      } catch (e) {}
    }

    const ov = document.createElement("div");
    ov.className = "forge-intro";
    const en = typeof Lavka !== "undefined" && Lavka.lang === "en";
    ov.innerHTML = `<canvas class="forge-cv"></canvas>
      <div class="forge-stage">
        <div class="forge-hero-wrap">
          <div class="forge-mascot-wrap">
            <img class="px forge-mascot" src="assets/mascot_wave1.png" alt="">
            <img class="px forge-flea" src="assets/flea.png" alt="">
          </div>
          <img class="px forge-stamp" src="assets/stamp_256.png" alt="71">
        </div>
        <h1 class="forge-title">${en ? "Levsha's Shop" : "Лавка Левши"}</h1>
        <p class="forge-sub">${en ? "games and apps from the workshop" : "игры и приложения мастерской"}</p>
        <div class="forge-pill">${en ? "WORKSHOP · LEVSHA 71" : "МАСТЕРСКАЯ · ЛЕВША 71"}</div>
      </div>
      <button class="forge-skip" type="button">${en ? "Tap to skip" : "Нажмите, чтобы пропустить"}</button>`;
    document.body.appendChild(ov);

    const cv = ov.querySelector(".forge-cv");
    const ctx = cv.getContext("2d");
    const mascotWrap = ov.querySelector(".forge-mascot-wrap");
    const stampEl = ov.querySelector(".forge-stamp");
    const titleEl = ov.querySelector(".forge-title");
    const subEl = ov.querySelector(".forge-sub");
    const pillEl = ov.querySelector(".forge-pill");
    const skipEl = ov.querySelector(".forge-skip");

    let W = innerWidth, H = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      W = innerWidth; H = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener("resize", resize);

    const smoothstep = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    const easeOut = (x) => {
      const t = Math.max(0, Math.min(1, x));
      return 1 - (1 - t) * (1 - t) * (1 - t);
    };
    const pal = [[255, 233, 163], [242, 181, 49], [255, 123, 71], [255, 248, 232]];
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

    const fireflies = Array.from({ length: 48 }, (_, i) => ({
      ang: (i / 48) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
      r0: 0.72 + Math.random() * 0.42,
      dir: i % 2 === 0 ? 1 : -1,
      spin: 1.9 + Math.random() * 2.1,
      delay: Math.random() * 0.48,
      orbit: 0.13 + Math.random() * 0.16,
      cfreq: 4.2 + Math.random() * 4.6,
      cph: Math.random() * 6.28,
      sz: 2.0 + Math.random() * 2.5,
      ci: i % 4,
    }));
    const embers = Array.from({ length: 72 }, (_, i) => {
      const depth = 0.35 + Math.random() * 0.65;
      return {
        bx: Math.random(),
        sy: -0.35 + Math.random() * 1.15,
        spd: (0.13 + Math.random() * 0.16) * (0.65 + 0.55 * depth),
        swayA: 10 + Math.random() * 20,
        swayF: 1.1 + Math.random() * 1.3,
        ph: Math.random() * 6.28,
        sz: (1.5 + Math.random() * 2.2) * (0.65 + 0.55 * depth),
        depth,
        ci: i % 4,
      };
    });

    const ffPos = (f, tSec, cx, cy, minDim) => {
      const local = Math.max(0, Math.min(1, (tSec - f.delay) / (2.22 - f.delay)));
      let rNorm;
      if (local < 0.52) {
        const u = easeOut(local / 0.52);
        rNorm = f.r0 * (1 - u) + f.orbit * u;
      } else if (local < 0.80) {
        const u = (local - 0.52) / 0.28;
        const struggle = Math.sin(tSec * f.cfreq + f.cph) * 0.065 * (1 - u * 0.4);
        rNorm = Math.max(0.05, f.orbit * (1 - u * 0.22) + struggle);
      } else {
        const u = (local - 0.80) / 0.20;
        rNorm = f.orbit * 0.78 * Math.pow(1 - u, 2.3);
      }
      const sp = f.dir * (local * f.spin + (local > 0.52 ? Math.pow(local - 0.52, 2) * 8.5 : 0));
      const a = f.ang + sp;
      const rad = rNorm * minDim;
      return {
        x: cx + Math.cos(a) * rad,
        y: cy + Math.sin(a) * rad,
        al: smoothstep(0, 0.14, local) * (1 - smoothstep(0.92, 1, local)),
      };
    };

    let done = false, raf = 0, firedG = false, firedS = false, firedF = false;
    const t0 = performance.now();
    const finish = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("keydown", onKey);
      ov.classList.add("out");
      setTimeout(() => { ov.remove(); onDone && onDone(); }, 260);
    };
    const onKey = (e) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    ov.onclick = finish;
    addEventListener("keydown", onKey);

    const frame = (now) => {
      if (done) return;
      const sec = (now - t0) / 1000;
      if (!firedG && sec >= 0.14) { firedG = true; Sfx.introGather(); }
      if (!firedS && sec >= 1.38) { firedS = true; Sfx.introSingularity(); }
      if (!firedF && sec >= 2.24) { firedF = true; Sfx.introSupernova(); }
      if (sec >= 4.78) { finish(); return; }

      const cx = W / 2, cy = H * 0.45;
      const minDim = Math.max(1, Math.min(W, H));
      const maxDim = Math.max(1, Math.max(W, H));
      const warm = smoothstep(2.22, 3.05, sec);

      // Фон: от глубокой тьмы к тёплому горну мастерской
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxDim * 0.72);
      const r0 = Math.round(10 + 48 * warm), g0 = Math.round(6 + 21 * warm), b0 = Math.round(11 + 1 * warm);
      const r1 = Math.round(5 + 24 * warm), g1 = Math.round(3 + 10 * warm), b1 = Math.round(7 - 1 * warm);
      bg.addColorStop(0, `rgb(${r0},${g0},${b0})`);
      bg.addColorStop(0.55, `rgb(${r1},${g1},${b1})`);
      bg.addColorStop(1, "rgb(4,2,4)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Акт 1 & 2: светлячки, борьба потоков и чёрная дыра
      if (sec < 2.34) {
        const holeGrow = smoothstep(0.85, 1.82, sec);
        const pre = smoothstep(1.94, 2.25, sec);
        const fadeOut = 1 - smoothstep(2.22, 2.32, sec);
        const hE = holeGrow * fadeOut;

        if (hE > 0.005) {
          const nebR = Math.max(1, minDim * (0.44 - pre * 0.18));
          const ng = ctx.createRadialGradient(cx, cy, 2, cx, cy, nebR);
          ng.addColorStop(0, rgba([255, 184, 77], (0.28 + pre * 0.22) * hE));
          ng.addColorStop(0.5, rgba([217, 74, 43], 0.14 * hE));
          ng.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = ng;
          ctx.beginPath(); ctx.arc(cx, cy, nebR, 0, Math.PI * 2); ctx.fill();

          const boost = 1 + pre * 2.4;
          ctx.lineCap = "round";
          for (let k = 0; k < 14; k++) {
            const ba = (k / 14) * Math.PI * 2 + sec * 0.95 * boost;
            const outR = minDim * (0.58 - pre * 0.22 + 0.08 * Math.sin(sec * 2.1 + k));
            const inR = minDim * (0.045 * (1 - pre * 0.72));
            const ca = ba + 0.65 + pre * 0.55;
            const cr = (outR + inR) * 0.44;
            ctx.strokeStyle = rgba(k % 3 === 0 ? [255, 122, 69] : [255, 223, 142], (0.14 + pre * 0.18) * hE);
            ctx.lineWidth = 1.6 + pre * 1.4;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ba) * outR, cy + Math.sin(ba) * outR);
            ctx.quadraticCurveTo(cx + Math.cos(ca) * cr, cy + Math.sin(ca) * cr, cx + Math.cos(ba + 1.25) * inR, cy + Math.sin(ba + 1.25) * inR);
            ctx.stroke();
          }
        }

        ctx.lineCap = "round";
        for (const f of fireflies) {
          if (sec < f.delay) continue;
          const head = ffPos(f, sec, cx, cy, minDim);
          if (head.al <= 0.01) continue;
          const col = pal[f.ci];
          let px = head.x, py = head.y;
          for (let s = 1; s <= 10; s++) {
            const pt = ffPos(f, Math.max(f.delay, sec - s * 0.014), cx, cy, minDim);
            const k = Math.pow(1 - s / 11, 1.4);
            ctx.strokeStyle = rgba(col, head.al * k * 0.50);
            ctx.lineWidth = Math.max(0.8, f.sz * 1.45 * k);
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(pt.x, pt.y); ctx.stroke();
            px = pt.x; py = pt.y;
          }
          const hR = Math.max(2, f.sz * 4.4);
          const og = ctx.createRadialGradient(head.x, head.y, 0.5, head.x, head.y, hR);
          og.addColorStop(0, rgba([255, 255, 255], head.al * 0.92));
          og.addColorStop(0.28, rgba(col, head.al * 0.62));
          og.addColorStop(0.62, rgba(col, head.al * 0.16));
          og.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = og;
          ctx.beginPath(); ctx.arc(head.x, head.y, hR, 0, Math.PI * 2); ctx.fill();
        }

        if (hE > 0.01) {
          const pulse = 1 + Math.sin(sec * 9.5) * 0.045 * (1 - pre);
          const baseR = minDim * (0.088 * holeGrow * pulse * (1 - pre * 0.82));
          const haloR = Math.max(1, baseR * 2.5 + 18);
          const hg = ctx.createRadialGradient(cx, cy, Math.max(1, baseR * 0.7), cx, cy, haloR);
          hg.addColorStop(0, rgba([255, 244, 209], (0.78 + pre * 0.22) * hE));
          hg.addColorStop(0.42, rgba([242, 181, 49], 0.55 * hE));
          hg.addColorStop(0.75, rgba([224, 80, 58], 0.24 * hE));
          hg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = hg;
          ctx.beginPath(); ctx.arc(cx, cy, haloR, 0, Math.PI * 2); ctx.fill();

          const ringR = Math.max(4, baseR * 1.24);
          for (let a = 0; a < 3; a++) {
            const sa = sec * (2.9 + a * 0.95) * (a % 2 === 0 ? 1 : -1);
            ctx.strokeStyle = rgba(a === 0 ? [255, 241, 194] : [242, 181, 49], 0.72 * hE);
            ctx.lineWidth = 3 - a * 0.6;
            ctx.beginPath(); ctx.arc(cx, cy, ringR, sa, sa + (2.0 - a * 0.3)); ctx.stroke();
          }
          if (baseR > 2) {
            ctx.fillStyle = `rgba(2,1,4,${fadeOut.toFixed(3)})`;
            ctx.beginPath(); ctx.arc(cx, cy, baseR, 0, Math.PI * 2); ctx.fill();
          }
          const ig = smoothstep(2.08, 2.24, sec);
          if (ig > 0.01) {
            const igR = Math.max(1, minDim * 0.075 * ig + 6);
            const igg = ctx.createRadialGradient(cx, cy, 1, cx, cy, igR);
            igg.addColorStop(0, "#fff");
            igg.addColorStop(0.5, rgba([255, 229, 153], 0.8));
            igg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = igg;
            ctx.beginPath(); ctx.arc(cx, cy, igR, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Акт 3: эпичная мягкая золотая вспышка, растушёванные лучи и волны
      if (sec >= 2.22) {
        const flashT = Math.min(1, (sec - 2.22) / 1.18);
        const rayT = Math.min(1, (sec - 2.22) / 1.85);
        if (rayT < 1) {
          const rA = smoothstep(0, 0.14, rayT) * (1 - smoothstep(0.26, 1, rayT)) * 0.26;
          const rLen = maxDim * (0.42 + 0.52 * easeOut(rayT));
          ctx.lineCap = "round";
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 + sec * 0.12;
            const ex = cx + Math.cos(a) * rLen, ey = cy + Math.sin(a) * rLen;
            const lg = ctx.createLinearGradient(cx, cy, ex, ey);
            lg.addColorStop(0, rgba([255, 244, 204], rA));
            lg.addColorStop(0.45, rgba([242, 181, 49], rA * 0.35));
            lg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.strokeStyle = lg;
            ctx.lineWidth = 34;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
            ctx.lineWidth = 14;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
          }
        }
        if (flashT < 1) {
          for (let w = 0; w < 2; w++) {
            const wt = Math.max(0, Math.min(1, (sec - 2.24 - w * 0.18) / 0.96));
            if (wt > 0.001 && wt < 1) {
              const wr = Math.max(2, minDim * (0.14 + easeOut(wt) * 0.92));
              const wa = Math.pow(1 - wt, 1.7) * (w === 0 ? 0.42 : 0.22);
              const wg = ctx.createRadialGradient(cx, cy, wr * 0.72, cx, cy, wr);
              wg.addColorStop(0, "rgba(0,0,0,0)");
              wg.addColorStop(0.54, rgba([255, 229, 154], wa));
              wg.addColorStop(0.82, rgba([242, 181, 49], wa * 0.45));
              wg.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = wg;
              ctx.beginPath(); ctx.arc(cx, cy, wr, 0, Math.PI * 2); ctx.fill();
            }
          }
          const bA = smoothstep(0, 0.12, flashT) * (1 - smoothstep(0.16, 0.92, flashT)) * 0.92;
          if (bA > 0.005) {
            const bR = Math.max(1, maxDim * (0.38 + easeOut(flashT) * 0.95));
            const fg = ctx.createRadialGradient(cx, cy, 4, cx, cy, bR);
            fg.addColorStop(0, rgba([255, 254, 248], bA));
            fg.addColorStop(0.45, rgba([255, 227, 148], bA * 0.80));
            fg.addColorStop(0.75, rgba([242, 181, 49], bA * 0.36));
            fg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(cx, cy, bR, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Акт 4: падающие сверху вниз мягкие светящиеся золотые частицы-огоньки
      if (sec >= 2.30) {
        const fs = sec - 2.30;
        const fIn = smoothstep(0, 0.65, fs);
        for (const e of embers) {
          const yn = e.sy + fs * e.spd;
          if (yn < -0.05 || yn > 1.08) continue;
          const x = e.bx * W + Math.sin(fs * e.swayF + e.ph) * e.swayA;
          const y = yn * H;
          const edge = smoothstep(-0.04, 0.10, yn) * (1 - smoothstep(0.84, 1.05, yn));
          const tw = 0.62 + 0.38 * Math.sin(fs * 3.1 + e.ph);
          const a = fIn * edge * tw * (0.36 + 0.54 * e.depth);
          if (a <= 0.01) continue;
          const col = pal[e.ci];
          const er = Math.max(2, e.sz * 3.8);
          const eg = ctx.createRadialGradient(x, y, 0.5, x, y, er);
          eg.addColorStop(0, rgba(e.depth > 0.72 ? [255, 255, 255] : col, a));
          eg.addColorStop(0.32, rgba(col, a * 0.55));
          eg.addColorStop(0.68, rgba(col, a * 0.14));
          eg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = eg;
          ctx.beginPath(); ctx.arc(x, y, er, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Мягкое появление маскота, клейма «71» и титров сквозь падающие искры
      const mR = easeOut((sec - 2.68) / 0.78);
      const sR = easeOut((sec - 2.94) / 0.60);
      const tR = easeOut((sec - 3.00) / 0.64);
      const pR = easeOut((sec - 3.22) / 0.54);
      const breath = sec > 2.6 ? Math.sin((sec - 2.6) * 2.4) * 3.5 : 0;

      if (mR > 0.01) {
        const haloR = Math.max(1, minDim * 0.48 * (1 + Math.sin(sec * 2) * 0.04));
        const mh = ctx.createRadialGradient(cx, cy, 8, cx, cy, haloR);
        mh.addColorStop(0, rgba([242, 181, 49], 0.26 * mR));
        mh.addColorStop(0.55, rgba([224, 80, 58], 0.10 * mR));
        mh.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = mh;
        ctx.beginPath(); ctx.arc(cx, cy, haloR, 0, Math.PI * 2); ctx.fill();
      }

      mascotWrap.style.opacity = mR.toFixed(3);
      mascotWrap.style.transform = `translateY(${((1 - mR) * 28 + breath).toFixed(1)}px) scale(${(0.86 + 0.14 * mR).toFixed(3)})`;
      stampEl.style.opacity = sR.toFixed(3);
      stampEl.style.transform = `scale(${(0.68 + 0.32 * sR).toFixed(3)}) rotate(${((1 - sR) * -18).toFixed(1)}deg)`;
      titleEl.style.opacity = tR.toFixed(3);
      titleEl.style.transform = `translateY(${((1 - tR) * 18).toFixed(1)}px) scale(${(0.94 + 0.06 * tR).toFixed(3)})`;
      subEl.style.opacity = (tR * 0.88).toFixed(3);
      subEl.style.transform = `translateY(${((1 - tR) * 12).toFixed(1)}px)`;
      pillEl.style.opacity = pR.toFixed(3);
      pillEl.style.transform = `translateY(${((1 - pR) * 12).toFixed(1)}px)`;
      skipEl.style.opacity = (smoothstep(0.65, 1.25, sec) * (1 - smoothstep(4.0, 4.4, sec)) * 0.45).toFixed(3);

      const endFade = 1 - smoothstep(4.22, 4.76, sec);
      ov.style.opacity = endFade.toFixed(3);
      ov.style.transform = `scale(${(1 + (1 - endFade) * 0.045).toFixed(4)})`;

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  },

  onboardingModal(force = false) {
    if (!force && Lavka.store("onboard_done")) return;
    const en = typeof Lavka !== "undefined" && Lavka.lang === "en";
    const pages = en ? [
      { img: "assets/mascot_wave1.png", t: "Welcome to Levsha's Shop!", p: "Games and apps from the workshop — free, no ads or microtransactions. Every file carries our seal." },
      { img: "assets/stamp_256.png", t: "Forge & Play anywhere", p: "On Android the shop installs and updates APKs automatically. On iPhone and PC you can play right in the browser." },
      { img: "assets/flea.png", t: "A workshop of people", p: "One profile across all games: leaderboards, friends, groups, reviews, and weekly cards — also works without a profile." },
    ] : [
      { img: "assets/mascot_wave1.png", t: "Добро пожаловать в «Лавку Левши»!", p: "Игры и приложения мастерской — бесплатно, без рекламы и покупок внутри. Каждое изделие с нашим клеймом." },
      { img: "assets/stamp_256.png", t: "Подковать и играть везде", p: "На Android лавка ставит и обновляет игры сама. На iPhone и компьютере игры запускаются прямо в браузере." },
      { img: "assets/flea.png", t: "Мастерская — это люди", p: "Один профиль для всех игр: рекорды, друзья, группы, отзывы и итоги недели — а можно просто играть и без профиля." },
    ];
    let idx = 0;
    const m = document.createElement("div");
    m.className = "modal on";
    const draw = () => {
      const pg = pages[idx];
      m.innerHTML = `<div class="modal-in onb-card">
        <img class="px" src="${pg.img}" alt="" width="88" height="88" style="margin:4px auto 10px;display:block;object-fit:contain">
        <h2>${pg.t}</h2>
        <p class="muted">${pg.p}</p>
        <div class="onb-dots">${pages.map((_, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("")}</div>
        <div class="btns col">
          <button class="btn" id="onbNext">${idx < pages.length - 1 ? (en ? "Next" : "Дальше") : (en ? "Let's go!" : "Поехали!")}</button>
          <button class="btn ghost small" id="onbSkip">${en ? "Skip" : "Пропустить"}</button>
        </div>
      </div>`;
      m.querySelector("#onbNext").onclick = () => {
        Sfx.pop();
        if (idx < pages.length - 1) { idx++; draw(); }
        else close();
      };
      m.querySelector("#onbSkip").onclick = close;
    };
    const close = () => {
      Lavka.store("onboard_done", "1");
      m.classList.remove("on");
      setTimeout(() => m.remove(), 180);
    };
    m.onclick = (e) => { if (e.target === m) close(); };
    document.body.appendChild(m);
    draw();
  },

  livingMascot(container) {
    if (!container) return;
    const en = typeof Lavka !== "undefined" && Lavka.lang === "en";
    const quips = en
      ? ["Every pixel forged with soul!", "Try Console Mode in the top left!", "The flea can jump higher than a tower!", "Free, no ads — just play!"]
      : ["Каждый пиксель выкован с душой!", "Попробуйте «Консоль» вверху слева!", "Блоха прыгает выше кирпичной башни!", "Бесплатно и без рекламы — просто играйте!"];
    let qIdx = 0;
    container.innerHTML = `<button type="button" class="mascot-live tappable" aria-label="Левша">
      <img class="px ml-body" src="assets/mascot_idle.png" alt="">
      <img class="px ml-flea" src="assets/flea.png" alt="">
    </button>
    <div class="mascot-quip" hidden></div>`;
    const btn = container.querySelector(".mascot-live");
    const img = container.querySelector(".ml-body");
    const flea = container.querySelector(".ml-flea");
    const quip = container.querySelector(".mascot-quip");

    const frames = ["mascot_idle", "mascot_blink", "mascot_idle", "mascot_wave1", "mascot_idle"];
    let fi = 0;
    const iv = setInterval(() => {
      if (!document.body.contains(btn)) { clearInterval(iv); return; }
      if (this.reduced() || btn.classList.contains("hop")) return;
      fi = (fi + 1) % frames.length;
      img.src = `assets/${frames[fi]}.png`;
      if (fi === 3) flea.classList.add("leap");
      else flea.classList.remove("leap");
    }, 1500);

    let qTimer = 0;
    btn.onclick = (e) => {
      Sfx.coin();
      Sfx.buzz("tap");
      img.src = "assets/mascot_happy.png";
      btn.classList.remove("hop");
      flea.classList.remove("leap");
      void btn.offsetWidth;
      btn.classList.add("hop");
      flea.classList.add("leap");
      const r = btn.getBoundingClientRect();
      this.sparks(r.left + r.width / 2, r.top + r.height / 2, 12);
      quip.textContent = quips[qIdx++ % quips.length];
      quip.hidden = false;
      clearTimeout(qTimer);
      qTimer = setTimeout(() => {
        quip.hidden = true;
        btn.classList.remove("hop");
        img.src = "assets/mascot_idle.png";
      }, 2200);
    };
  },

  // ---------- Глобальный живой игрушечный отклик: искры от касаний, отдача, пилюля вкладок и тёплый уют ----------
  _fxCv: null,
  _fxCtx: null,
  _fxParts: [],
  _fxRings: [],
  _fxRaf: 0,
  _fxLast: 0,
  _toyReady: false,

  _ensureFx() {
    if (this._fxCv && document.body.contains(this._fxCv)) return this._fxCtx;
    const cv = document.createElement("canvas");
    cv.className = "fx-canvas";
    cv.id = "toy-fx-canvas";
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.floor(innerWidth * dpr);
      cv.height = Math.floor(innerHeight * dpr);
      cv.style.width = innerWidth + "px";
      cv.style.height = innerHeight + "px";
      if (this._fxCtx) this._fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    document.body.appendChild(cv);
    this._fxCv = cv;
    this._fxCtx = cv.getContext("2d");
    resize();
    addEventListener("resize", resize);
    return this._fxCtx;
  },

  _runFx() {
    if (this._fxRaf) return;
    this._fxLast = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - this._fxLast) / 1000);
      this._fxLast = now;
      const ctx = this._fxCtx;
      if (!ctx) { this._fxRaf = 0; return; }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = this._fxRings.length - 1; i >= 0; i--) {
        const r = this._fxRings[i];
        r.life -= dt;
        if (r.life <= 0) { this._fxRings.splice(i, 1); continue; }
        const p = 1 - r.life / r.max;
        const e = 1 - (1 - p) * (1 - p);
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.36;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.4 * (1 - p) + 0.8;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 7 + e * r.rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = this._fxParts.length - 1; i >= 0; i--) {
        const p = this._fxParts[i];
        p.life -= dt;
        if (p.life <= 0) { this._fxParts.splice(i, 1); continue; }
        p.vx *= Math.max(0.5, 1 - dt * 1.8);
        p.vy += 310 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const ratio = p.life / p.max;
        const sz = p.sz * (0.45 + 0.55 * ratio);
        ctx.save();
        ctx.globalAlpha = Math.min(0.9, ratio * 1.4);
        ctx.fillStyle = p.color;
        if (p.pix) {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, sz * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (this._fxParts.length || this._fxRings.length) {
        this._fxRaf = requestAnimationFrame(step);
      } else {
        this._fxRaf = 0;
      }
    };
    this._fxRaf = requestAnimationFrame(step);
  },

  _inConsole() {
    return !!(document.getElementById("console-os") || document.body.classList.contains("console-active") || document.querySelector(".console-root") || document.querySelector(".forge-intro"));
  },

  burst(x, y, count = 8, celeb = true) {
    if (this.reduced() || this._inConsole()) return;
    if (!this._ensureFx()) return;
    const cols = celeb
      ? ["#F2B531", "#FFE28A", "#E0503A", "#FFF4DC"]
      : ["#F2B531", "#FFE28A", "#FFC56B", "#FFF4DC"];
    const spdBase = celeb ? 190 : 110;
    for (let i = 0; i < count; i++) {
      if (this._fxParts.length >= 52) this._fxParts.shift();
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.85;
      const spd = spdBase * (0.45 + Math.random() * 0.85);
      const max = (celeb ? 0.50 : 0.36) + Math.random() * 0.20;
      this._fxParts.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (celeb ? 76 : 42),
        sz: (celeb ? 5.0 : 3.6) + Math.random() * 3.0,
        life: max, max,
        color: cols[Math.floor(Math.random() * cols.length)],
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 6,
        pix: Math.random() > 0.45,
      });
    }
    this._runFx();
  },

  cozyAura(container) {
    if (!container || this.reduced() || container.querySelector(".cozy-cv")) return;
    const cv = document.createElement("canvas");
    cv.className = "cozy-cv";
    container.appendChild(cv);
    const resize = () => { cv.width = container.clientWidth || 360; cv.height = container.clientHeight || 196; };
    resize();
    const ctx = cv.getContext("2d");
    const motes = Array.from({ length: 13 }, () => ({
      x: Math.random(), y: Math.random(),
      spd: 0.28 + Math.random() * 0.45,
      r: 1.6 + Math.random() * 2.4,
      ph: Math.random() * 6.28,
    }));
    const t0 = performance.now();
    let raf = 0;
    const loop = (now) => {
      if (!document.body.contains(cv) || this.reduced()) { cancelAnimationFrame(raf); return; }
      const sec = (now - t0) / 1000;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const m of motes) {
        const p = (sec * 0.10 * m.spd + m.y) % 1;
        const x = cv.width * (0.06 + 0.88 * m.x) + Math.sin(sec * 0.85 + m.ph) * 14;
        const y = cv.height * (1.02 - p * 1.08);
        const a = Math.sin(p * Math.PI) * (0.55 + 0.45 * Math.sin(sec * 2.2 + m.ph)) * 0.55;
        ctx.fillStyle = "rgba(255, 226, 138, " + (a * 0.35).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(x, y, m.r * 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 236, 175, " + a.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(x, y, m.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  },

  syncTabPill() {
    const bar = document.querySelector(".tabbar");
    if (!bar) return;
    let pill = bar.querySelector(".tab-jelly-pill");
    if (!pill) {
      pill = document.createElement("span");
      pill.className = "tab-jelly-pill";
      pill.setAttribute("aria-hidden", "true");
      bar.prepend(pill);
    }
    const cur = bar.querySelector('a[aria-current]');
    if (!cur) return;
    const br = bar.getBoundingClientRect();
    const cr = cur.getBoundingClientRect();
    const targetX = cr.left - br.left + (cr.width - 54) / 2;
    const prevX = parseFloat(pill.dataset.x || String(targetX));
    const travel = Math.abs(targetX - prevX);
    pill.dataset.x = String(targetX);
    pill.style.setProperty("--px", targetX.toFixed(1) + "px");
    if (travel > 4 && !this.reduced()) {
      pill.classList.remove("stretch");
      void pill.offsetWidth;
      pill.classList.add("stretch");
    }
  },

  initToyFeel() {
    if (this._toyReady) return;
    this._toyReady = true;

    const SEL = ".btn, .chip, .rpill, .iconbtn, .glass-btn, .tabbar a, .row.link, .row.card-row, .card, .shelf-card, .app-card, .like, .vote, .ach-card, .pill-btn, .console-pill, .prof-circle, .tappable, details summary, .ver-tap";
    let downEl = null;
    let lastTrailX = 0, lastTrailY = 0;

    document.addEventListener("pointerdown", (e) => {
      if (e.button && e.button !== 0) return;
      if (this._inConsole()) return;
      lastTrailX = e.clientX; lastTrailY = e.clientY;
      this.burst(e.clientX, e.clientY, 5, false);

      const el = e.target && e.target.closest ? e.target.closest(SEL) : null;
      downEl = el;
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0) {
          const bias = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
          el.style.setProperty("--tilt", (bias * 1.8).toFixed(2) + "deg");
        }
        if (!el.closest(".rate") && !el.classList.contains("mascot-live") && !el.classList.contains("ver-tap")) {
          Sfx.tapDown();
        }
      }
    }, { passive: true });

    document.addEventListener("pointermove", (e) => {
      if (!e.buttons || this.reduced() || this._inConsole()) return;
      const dist = Math.hypot(e.clientX - lastTrailX, e.clientY - lastTrailY);
      if (dist > 56) {
        lastTrailX = e.clientX; lastTrailY = e.clientY;
        if (!this._ensureFx()) return;
        if (this._fxParts.length < 44) {
          this._fxParts.push({
            x: e.clientX, y: e.clientY,
            vx: (Math.random() - 0.5) * 40, vy: -35 - Math.random() * 25,
            sz: 3.5 + Math.random() * 2.5, life: 0.36, max: 0.36,
            color: "#FFE28A", rot: 0, vr: 3, pix: false,
          });
          this._runFx();
        }
      }
    }, { passive: true });

    const rebound = (el) => {
      if (!el || this.reduced()) return;
      el.classList.remove("toy-rebound");
      void el.offsetWidth;
      el.classList.add("toy-rebound");
      clearTimeout(el._toyT);
      el._toyT = setTimeout(() => el.classList.remove("toy-rebound"), 460);
    };

    document.addEventListener("pointerup", () => {
      if (downEl) { rebound(downEl); downEl = null; }
    }, { passive: true });
    document.addEventListener("pointercancel", () => { downEl = null; }, { passive: true });

    // Автоматические живые звуки и эффекты для каждого типа элемента управления
    document.addEventListener("click", (e) => {
      if (this._inConsole()) return;
      const t = e.target;
      if (!t || !t.closest) return;

      const stamp = t.closest("footer img, .detail-head .icon, .app-head .icon");
      if (stamp) {
        rebound(stamp);
        Sfx.coin();
        Sfx.buzz("bounce");
        const r = stamp.getBoundingClientRect();
        this.burst(r.left + r.width / 2, r.top + r.height / 2, 14, true);
        return;
      }

      const ach = t.closest(".ach-card");
      if (ach) {
        const r = ach.getBoundingClientRect();
        if (ach.classList.contains("on")) {
          rebound(ach);
          Sfx.coin();
          Sfx.buzz("bounce");
          this.burst(r.left + r.width / 2, r.top + r.height * 0.35, 14, true);
        } else {
          ach.classList.remove("toy-shake");
          void ach.offsetWidth;
          ach.classList.add("toy-shake");
          Sfx.lockedShake();
        }
        return;
      }

      const tab = t.closest(".tabbar a");
      if (tab) {
        const tabs = [...document.querySelectorAll(".tabbar a")];
        Sfx.tabHop(tabs.indexOf(tab));
        const r = tab.getBoundingClientRect();
        this.burst(r.left + r.width / 2, r.top + 18, 5, false);
        setTimeout(() => this.syncTabPill(), 20);
        return;
      }

      if (t.closest(".rate button, .mascot-live, .ver-tap")) return;

      const btn = t.closest(".btn");
      if (btn && !btn.disabled) {
        Sfx.buttonClick();
        const r = btn.getBoundingClientRect();
        this.burst(e.clientX || (r.left + r.width / 2), e.clientY || (r.top + r.height / 2), btn.classList.contains("ghost") ? 6 : 12, !btn.classList.contains("ghost"));
        return;
      }

      const like = t.closest(".like, .vote");
      if (like) {
        const willBeOn = !like.classList.contains("on");
        Sfx.likePop(willBeOn);
        if (willBeOn) {
          const r = like.getBoundingClientRect();
          this.burst(r.left + r.width / 2, r.top + r.height / 2, 12, true);
        }
        return;
      }

      if (t.closest(".iconbtn, .glass-btn")) {
        const back = t.closest(".iconbtn, .glass-btn").getAttribute("aria-label") || "";
        if (/назад|back|закрыть|close/i.test(back)) Sfx.backSoft();
        else Sfx.chipTick(1);
        return;
      }

      if (t.closest(".chip, .rpill, .pill-btn, .console-pill, .prof-circle, details summary")) {
        Sfx.chipTick(Math.floor(Math.random() * 5));
        return;
      }

      if (t.closest(".card, .shelf-card, .app-card, .row.link, .row.card-row")) {
        Sfx.cardOpen();
      }
    }, true);

    // Пружинистые переключатели .switch
    document.addEventListener("change", (e) => {
      const inp = e.target;
      if (inp && inp.type === "checkbox" && inp.closest(".switch")) {
        if (inp.checked) Sfx.switchOn(); else Sfx.switchOff();
        const sw = inp.closest(".switch").querySelector("i");
        if (sw) {
          const r = sw.getBoundingClientRect();
          this.burst(r.left + r.width / 2, r.top + r.height / 2, inp.checked ? 10 : 4, inp.checked);
        }
      }
    });

    // Подхватываем .home-banner / .hero / .detail-hero для тёплой ауры
    const scanAura = () => {
      document.querySelectorAll(".home-banner, .hero, .detail-hero").forEach(el => this.cozyAura(el));
      this.syncTabPill();
    };
    scanAura();
    addEventListener("resize", () => this.syncTabPill());
    addEventListener("hashchange", () => setTimeout(() => this.syncTabPill(), 30));
  },
};

document.addEventListener("DOMContentLoaded", () => {
  Prefs.apply();
  Effects.initToyFeel();
});
