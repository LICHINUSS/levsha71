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

  play(name, rate = 1) {
    if (!Prefs.get().sound) return;
    const ac = this._ac();
    if (ac && this._buf.has(name)) {
      try {
        const s = ac.createBufferSource();
        s.buffer = this._buf.get(name);
        if (rate !== 1) s.playbackRate.value = rate;
        s.connect(ac.destination);
        s.start(0);
        return;
      } catch (e) { /* fallback */ }
    }
    this._load(name).then(buf => {
      if (!buf || !Prefs.get().sound) return;
      try {
        const s = this._ac().createBufferSource();
        s.buffer = buf;
        if (rate !== 1) s.playbackRate.value = rate;
        s.connect(this._ac().destination);
        s.start(0);
      } catch (e) { /* ignore */ }
    });
  },

  tick() { this.play("tick"); },
  pop() { this.play("pop", 0.94 + Math.random() * 0.14); },
  coin() { this.play("coin"); },
  anvil() { this.play("anvil", 0.96 + Math.random() * 0.08); },
  bell() { this.play("bell"); },
  steam() { this.play("steam"); },
  whoosh() { this.play("whoosh"); },
  gameboot() {
    this.bell();
    setTimeout(() => this.coin(), 140);
    this.buzz("hit");
  },

  _eraKey(era) { return String(era || Prefs.get().consoleEra || "PS5").toLowerCase(); },
  navMove(era) {
    if (Prefs.get().consoleSoundPack === "LAVKA") this.tick();
    else this.play(`sfx_${this._eraKey(era)}_move`);
  },
  navOk(era) {
    if (Prefs.get().consoleSoundPack === "LAVKA") this.pop();
    else this.play(`sfx_${this._eraKey(era)}_ok`);
  },
  navBack(era) {
    if (Prefs.get().consoleSoundPack === "LAVKA") this.whoosh();
    else this.play(`sfx_${this._eraKey(era)}_back`);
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
      if (type === "hit") navigator.vibrate(35);
      else if (type === "success") navigator.vibrate([0, 25, 70, 40]);
      else navigator.vibrate(12);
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

  forgeIntro(onDone) {
    if (this.reduced() || Prefs.get().consoleMode) { onDone && onDone(); return; }
    try {
      if (sessionStorage.getItem("levsha_intro_seen")) { onDone && onDone(); return; }
      sessionStorage.setItem("levsha_intro_seen", "1");
    } catch (e) {}

    const ov = document.createElement("div");
    ov.className = "forge-intro";
    const en = typeof Lavka !== "undefined" && Lavka.lang === "en";
    ov.innerHTML = `<div class="forge-glow"></div>
      <div class="forge-stage">
        <div class="forge-mascot-wrap">
          <img class="px forge-mascot" src="assets/mascot_wave1.png" alt="">
          <img class="px forge-flea" src="assets/flea.png" alt="">
        </div>
        <div class="forge-stamp-wrap">
          <div class="forge-ring"></div>
          <img class="px forge-stamp" src="assets/stamp_256.png" alt="71">
        </div>
        <div class="forge-pill">${en ? "WORKSHOP · LEVSHA 71" : "МАСТЕРСКАЯ · ЛЕВША 71"}</div>
      </div>
      <button class="forge-skip" type="button">${en ? "Tap to skip" : "Нажмите, чтобы пропустить"}</button>`;
    document.body.appendChild(ov);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      ov.classList.add("out");
      setTimeout(() => { ov.remove(); onDone && onDone(); }, 300);
    };
    ov.onclick = finish;
    const onKey = (e) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    addEventListener("keydown", onKey, { once: true });

    setTimeout(() => {
      if (done) return;
      ov.classList.add("slam");
      Sfx.anvil();
      Sfx.buzz("hit");
      Effects.sparks(innerWidth / 2, innerHeight / 2 + 20, 32);
    }, 620);
    setTimeout(finish, 2100);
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
};

document.addEventListener("DOMContentLoaded", () => Prefs.apply());
