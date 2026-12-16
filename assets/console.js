// Полноэкранный консольный режим (Console OS) для веб-лавки: 5 эпох PlayStation (PS1–PS5),
// 5 анимированных заставок, Game Hub, Профиль, Настройки, Поиск, Лента, клавиатура, мышь и геймпад.
"use strict";

const ConsoleOS = {
  active: false,
  route: { name: "home", appId: null, tab: 0 },
  ps1Screen: "root", ps1Idx: 0,
  ps2Screen: "root", ps2Idx: 0,
  ps3Cat: 2, ps3Idx: 0,
  ps4Idx: 1,
  ps5Idx: 0, ps5Media: false,
  _el: null, _bgRaf: 0, _gpRaf: 0, _clockIv: 0, _idleTm: 0, _dim: false, _introStop: null,
  _gpLast: 0, _gpState: {},

  ERAS: [
    { id: "PS5", year: "2020", ru: "Новое поколение, 4K-витрина и карточки событий", en: "Next-gen 4K showcase & activity cards" },
    { id: "PS4", year: "2013", ru: "Синий поток, плитки и быстрый старт", en: "Dynamic blue flow & live tiles" },
    { id: "PS3", year: "2006", ru: "Классическая ось XMB и шёлковые волны", en: "Classic XMB crossbar & silk waves" },
    { id: "PS2", year: "2000", ru: "Космос, 7 сфер и кристальные часы", en: "Cosmic void, 7 orbs & crystal clock" },
    { id: "PS1", year: "1995", ru: "Серый BIOS и карта памяти", en: "Grey BIOS & Memory Card" },
  ],

  tx(ru, en) { return (typeof Lavka !== "undefined" && Lavka.lang === "en") ? en : ru; },
  apps() { return (App.cat && App.cat.apps) || []; },
  app(id) { return this.apps().find(a => a.id === id) || this.apps()[0] || null; },
  era() { return (typeof Prefs !== "undefined" ? Prefs.get().consoleEra : "PS5") || "PS5"; },
  artOf(a) {
    if (!a) return "";
    return Lavka.coverFor(a) || (a.poster ? Lavka.thumb(a.poster) : "") || Lavka.thumb((Lavka.promoFor(a)[0] || (a.screenshots || [])[0] || ""));
  },

  async enter(playIntro = true) {
    if (this.active) { this.render(); return; }
    this.active = true;
    document.body.classList.add("console-active");
    if (!App.cat) App.cat = await Lavka.loadCatalog();

    const root = document.createElement("div");
    root.id = "console-os";
    document.body.appendChild(root);
    this._el = root;
    this.route = { name: "home", appId: null, tab: 0 };

    this._onKeyBound = (e) => this.onKey(e);
    this._onActBound = () => this.resetIdle();
    addEventListener("keydown", this._onKeyBound);
    ["pointerdown", "pointermove", "wheel"].forEach(ev => root.addEventListener(ev, this._onActBound, { passive: true }));

    this._clockIv = setInterval(() => {
      const cl = this._el && this._el.querySelector(".con-clock");
      if (cl) cl.textContent = new Date().toLocaleTimeString(Lavka.lang === "en" ? "en-GB" : "ru-RU", { hour: "2-digit", minute: "2-digit" });
    }, 5000);
    this.resetIdle();
    this.startGamepadLoop();

    const era = this.era();
    this.render();
    if (playIntro && !(typeof Effects !== "undefined" && Effects.reduced())) {
      this.playIntro(era);
    }
  },

  exit() {
    if (!this.active) return;
    this.active = false;
    if (this._introStop) this._introStop();
    cancelAnimationFrame(this._bgRaf);
    cancelAnimationFrame(this._gpRaf);
    clearInterval(this._clockIv);
    clearTimeout(this._idleTm);
    removeEventListener("keydown", this._onKeyBound);
    if (this._el) { this._el.remove(); this._el = null; }
    document.body.classList.remove("console-active");
    if (typeof Prefs !== "undefined") Prefs.set({ consoleMode: false });
    if (typeof Sfx !== "undefined") Sfx.stopBoot();
    App.route();
  },

  resetIdle() {
    clearTimeout(this._idleTm);
    if (this._dim) {
      this._dim = false;
      const d = this._el && this._el.querySelector(".con-dim");
      if (d) d.classList.remove("on");
    }
    if (typeof Prefs !== "undefined" && !Prefs.get().consoleOledDim) return;
    this._idleTm = setTimeout(() => {
      this._dim = true;
      const d = this._el && this._el.querySelector(".con-dim");
      if (d) d.classList.add("on");
    }, 90000);
  },

  go(name, appId = null, tab = 0) {
    if (typeof Sfx !== "undefined") Sfx.navOk(this.era());
    this.route = { name, appId, tab };
    this.render();
  },

  back() {
    if (typeof Sfx !== "undefined") Sfx.navBack(this.era());
    if (this._el && this._el.querySelector(".con-modal")) {
      this._el.querySelector(".con-modal").remove();
      return;
    }
    if (this.route.name !== "home") {
      this.route = { name: "home", appId: null, tab: 0 };
      this.render();
      return;
    }
    const era = this.era();
    if (era === "PS1" && this.ps1Screen === "mc") { this.ps1Screen = "root"; this.render(); return; }
    if (era === "PS2" && this.ps2Screen === "browser") { this.ps2Screen = "root"; this.render(); return; }
    this.exit();
  },

  launchGame(a) {
    if (!a) return;
    if (typeof Prefs !== "undefined") Prefs.addRecent(a.id);
    if (typeof ShopAch !== "undefined") ShopAch.unlock("first_install");
    if (typeof Sfx !== "undefined") Sfx.gameboot();

    const gb = document.createElement("div");
    gb.className = "con-gameboot";
    gb.innerHTML = `<img src="${esc(a.icon)}" alt=""><h2>${esc(Lavka.L(a, "name"))}</h2><small class="muted">${this.tx("Запуск…", "Launching…")}</small>`;
    this._el.appendChild(gb);
    setTimeout(() => {
      gb.remove();
      if (a.web) location.href = a.web;
      else if (Lavka.platform() === "android" && a.apk) location.href = a.apk;
      else this.go("hub", a.id, 0);
    }, 650);
  },

  // ---------- 5 заставок (Canvas + WAV) ----------
  playIntro(era) {
    if (this._introStop) this._introStop();
    const wrap = document.createElement("div");
    wrap.className = "con-intro";
    wrap.innerHTML = `<canvas></canvas><button class="skip" type="button">${this.tx("Пропустить", "Skip")}</button>`;
    this._el.appendChild(wrap);
    const cv = wrap.querySelector("canvas");
    const resize = () => { cv.width = innerWidth; cv.height = innerHeight; };
    resize();
    const ctx = cv.getContext("2d");
    if (typeof Sfx !== "undefined") Sfx.boot(era);

    const dur = era === "PS1" || era === "PS2" ? 3000 : era === "PS5" ? 2850 : 2650;
    const t0 = performance.now();
    let raf = 0, closed = false;
    const finish = () => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      wrap.remove();
      this._introStop = null;
    };
    this._introStop = finish;
    wrap.onclick = finish;

    const orbs = Array.from({ length: 7 }, (_, i) => ({ ang: (i / 7) * Math.PI * 2, r: 90 + (i % 2) * 35 }));
    const stars = Array.from({ length: 48 }, () => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2 }));
    const dust = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), sp: 0.04 + Math.random() * 0.08, s: 1.5 + Math.random() * 2.5 }));

    const frame = (now) => {
      if (closed) return;
      const p = Math.min(1, (now - t0) / dur);
      const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
      ctx.clearRect(0, 0, W, H);

      if (era === "PS1") {
        if (p < 0.45) {
          ctx.fillStyle = "#F4F5F7"; ctx.fillRect(0, 0, W, H);
          const a = Math.min(1, p * 4);
          ctx.globalAlpha = a;
          ctx.fillStyle = "#E8871E";
          ctx.beginPath(); ctx.moveTo(cx, cy - 68); ctx.lineTo(cx + 56, cy - 12); ctx.lineTo(cx, cy + 44); ctx.lineTo(cx - 56, cy - 12); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#20243A"; ctx.font = "900 28px Georgia, serif"; ctx.textAlign = "center";
          ctx.fillText("LEVSHA", cx, cy + 88);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = "#06070B"; ctx.fillRect(0, 0, W, H);
          const k = Math.min(1, (p - 0.45) * 3);
          ctx.globalAlpha = k;
          const colors = ["#E0503A", "#F2B531", "#3FB06A", "#3D7BF0"];
          colors.forEach((c, i) => {
            ctx.fillStyle = c;
            ctx.fillRect(cx - 52 + i * 26, cy - 42 + (i % 2) * 10, 22, 60);
          });
          ctx.fillStyle = "#fff"; ctx.font = "800 22px Nunito, sans-serif"; ctx.textAlign = "center";
          ctx.fillText("Лавка Левши™", cx, cy + 68);
          ctx.globalAlpha = 1;
        }
      } else if (era === "PS2") {
        const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.6);
        g.addColorStop(0, "#14388A"); g.addColorStop(1, "#02040A");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 24; i++) {
          const x = ((i * 97) % W), y = ((i * 151) % H);
          ctx.fillStyle = `rgba(90,170,255,${0.18 + 0.12 * Math.sin(p * 6 + i)})`;
          ctx.fillRect(x, y, 22, 46);
        }
        orbs.forEach((o, i) => {
          const a = o.ang + p * Math.PI * 3.5;
          const x = cx + Math.cos(a) * o.r * (1 - p * 0.45);
          const y = cy + Math.sin(a) * o.r * 0.55 * (1 - p * 0.45);
          ctx.fillStyle = "#7CC8FF";
          ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = "#E6F0FF"; ctx.font = "900 32px Nunito, sans-serif"; ctx.textAlign = "center";
        ctx.globalAlpha = Math.max(0, (p - 0.35) * 1.6);
        ctx.fillText("PS2 · LEVSHA 71", cx, cy + 90);
        ctx.globalAlpha = 1;
      } else if (era === "PS3") {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#101324"); g.addColorStop(0.5, "#2F1A52"); g.addColorStop(1, "#0E0A1D");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        stars.forEach(s => {
          ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.sin(p * 8 + s.x * 10)})`;
          ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
        });
        for (let l = 0; l < 3; l++) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 24) {
            const y = cy + Math.sin(x * 0.008 + p * 6 + l) * (36 + l * 14);
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(210,185,255,${0.22 - l * 0.05})`; ctx.lineWidth = 3; ctx.stroke();
        }
        ctx.fillStyle = "#fff"; ctx.font = "300 44px Nunito, sans-serif"; ctx.textAlign = "right";
        ctx.globalAlpha = Math.min(1, p * 2.5);
        ctx.fillText("PS3", W - 54, cy + 16);
        ctx.globalAlpha = 1;
      } else if (era === "PS4") {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#091D48"); g.addColorStop(1, "#1759C4");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        for (let l = 0; l < 4; l++) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 24) {
            const y = cy + 60 * Math.cos(x * 0.006 - p * 5 + l * 0.7);
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(120,195,255,${0.26 - l * 0.05})`; ctx.lineWidth = 5; ctx.stroke();
        }
        ctx.fillStyle = "#fff"; ctx.font = "900 34px Nunito, sans-serif"; ctx.textAlign = "center";
        ctx.globalAlpha = Math.min(1, p * 2.2);
        ctx.fillText(this.tx("Добро пожаловать", "Welcome"), cx, cy + 12);
        ctx.globalAlpha = 1;
      } else {
        const g = ctx.createRadialGradient(cx * 0.8, cy * 0.7, 20, cx, cy, Math.max(W, H) * 0.75);
        g.addColorStop(0, "#243542"); g.addColorStop(0.5, "#111622"); g.addColorStop(1, "#07090E");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = "#F2B531";
        ctx.beginPath(); ctx.moveTo(W * 0.25, 0); ctx.lineTo(W * 0.45, 0); ctx.lineTo(W * 0.75, H); ctx.lineTo(W * 0.48, H); ctx.closePath(); ctx.fill();
        ctx.restore();
        dust.forEach(d => {
          const y = ((d.y - p * d.sp + 1) % 1) * H;
          ctx.fillStyle = `rgba(242,181,49,${0.35 + 0.55 * Math.sin(p * 12 + d.x * 20)})`;
          ctx.beginPath(); ctx.arc(d.x * W, y, d.s, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = "#fff"; ctx.font = "900 38px Nunito, sans-serif"; ctx.textAlign = "center";
        ctx.globalAlpha = Math.min(1, p * 2.4);
        ctx.fillText("LEVSHA 71", cx, cy + 12);
        ctx.globalAlpha = 1;
      }

      if (p < 1) raf = requestAnimationFrame(frame);
      else setTimeout(finish, 180);
    };
    raf = requestAnimationFrame(frame);
  },

  // ---------- Основной рендер ----------
  render() {
    if (!this._el) return;
    cancelAnimationFrame(this._bgRaf);
    const era = this.era();
    const acc = (typeof Prefs !== "undefined" ? Prefs.get().consoleAccent : "GOLD") || "GOLD";
    this._el.className = `era-${era} acc-${acc}`;

    let body = "";
    if (this.route.name === "hub") body = this.viewHub(this.app(this.route.appId));
    else if (this.route.name === "profile") body = this.viewProfile();
    else if (this.route.name === "settings") body = this.viewSettings();
    else if (this.route.name === "search") body = this.viewSearch();
    else if (this.route.name === "feed") body = this.viewFeed();
    else body = this.viewHome(era);

    this._el.innerHTML = `<canvas class="con-bg"></canvas>
      ${era === "PS5" && this.route.name === "home" ? this.ps5BgHtml() : ""}
      <div class="con-layer">${body}</div>
      <div class="con-dim${this._dim ? " on" : ""}"></div>`;

    this.bindHandlers();
    this.startBgCanvas(era);
    if (this.route.name === "profile") this.loadProfileData();
    if (this.route.name === "feed") this.loadFeedData();
  },

  topBar(title = "", showBack = false) {
    const era = this.era();
    const nick = App.me ? App.me.nick : this.tx("Гость", "Guest");
    const time = new Date().toLocaleTimeString(Lavka.lang === "en" ? "en-GB" : "ru-RU", { hour: "2-digit", minute: "2-digit" });
    return `<div class="con-top">
      ${showBack ? `<button class="con-icon-btn" data-cback aria-label="${this.tx("Назад", "Back")}">‹</button>` : `<button class="con-chip" data-cgo="exit">📱 ${this.tx("Лавка", "Shop")}</button>`}
      ${title ? `<b>${esc(title)}</b>` : ""}
      <div class="spacer"></div>
      <button class="con-icon-btn" data-cgo="search" aria-label="${this.tx("Поиск", "Search")}">🔍</button>
      <button class="con-icon-btn" data-cgo="feed" aria-label="${this.tx("Лента", "Feed")}">💬</button>
      <button class="con-chip" data-cgo="profile">👤 ${esc(nick)}</button>
      <button class="con-chip" data-cera>${era} ▾</button>
      <button class="con-icon-btn" data-cgo="settings" aria-label="${this.tx("Настройки", "Settings")}">⚙</button>
      <span class="con-clock">${time}</span>
    </div>`;
  },

  // ---------- 5 дашбордов эпох ----------
  viewHome(era) {
    const apps = this.apps();
    if (era === "PS1") {
      if (this.ps1Screen === "root") {
        const items = [
          [this.tx("КАРТА ПАМЯТИ · ИГРЫ", "MEMORY CARD · GAMES"), () => { this.ps1Screen = "mc"; this.render(); }],
          [this.tx("ПРОФИЛЬ ИГРОКА", "PLAYER PROFILE"), () => this.go("profile")],
          [this.tx("ПОИСК ПО ЛАВКЕ", "SEARCH SHOP"), () => this.go("search")],
          [this.tx("ЛЕНТА МАСТЕРСКОЙ", "WORKSHOP FEED"), () => this.go("feed")],
          [this.tx("НАСТРОЙКИ", "SETTINGS"), () => this.go("settings")],
          [this.tx("СМЕНИТЬ ЭПОХУ", "CHANGE ERA"), () => this.openEraPicker()],
        ];
        this._ps1Actions = items;
        return this.topBar("PS1 BIOS (1995)", false) + `<div class="ps1-bios">
          <div class="ps1-spheres"><div class="ps1-orb"></div><div class="ps1-orb"></div><div class="ps1-orb"></div><div class="ps1-orb"></div><div class="ps1-orb"></div></div>
          <div class="ps1-menu"><div class="ps1-plaque">MAIN MENU</div>
            ${items.map((it, i) => `<button class="ps1-ban${this.ps1Idx === i ? " focus" : ""}" data-ps1r="${i}">${it[0]}</button>`).join("")}
          </div></div>`;
      }
      const cur = apps[this.ps1Idx % Math.max(1, apps.length)];
      return this.topBar("MEMORY CARD", true) + `<div class="ps1-mc">
        <div class="ps1-slots">${apps.map((a, i) => `<button class="ps1-slot${this.ps1Idx === i ? " focus" : ""}" data-ps1mc="${i}">
          <img src="${esc(a.icon)}" alt=""><small><b>${esc(Lavka.L(a, "name"))}</b></small></button>`).join("")}</div>
        <div class="ps1-preview">${cur ? `<img src="${esc(this.artOf(cur))}" style="width:100%;border-radius:6px;max-height:170px;object-fit:cover" alt="">
          <h3>${esc(Lavka.L(cur, "name"))}</h3><p style="margin:0;font-size:14px">${esc(Lavka.L(cur, "tagline"))}</p>
          <div class="btns"><button class="con-btn" data-launch="${esc(cur.id)}">▶ ${this.tx("Играть", "Play")}</button>
          <button class="con-btn ghost" data-hub="${esc(cur.id)}" style="color:#16181F;border-color:#5C6270">${this.tx("Подробнее", "Hub")}</button></div>` : ""}
        </div></div>`;
    }

    if (era === "PS2") {
      if (this.ps2Screen === "root") {
        const items = [
          [this.tx("Браузер игр", "Browser"), () => { this.ps2Screen = "browser"; this.ps2Idx = 0; this.render(); }],
          [this.tx("Профиль и трофеи", "Profile"), () => this.go("profile")],
          [this.tx("Лента событий", "Feed"), () => this.go("feed")],
          [this.tx("Настройки системы", "System Configuration"), () => this.go("settings")],
          [this.tx("Сменить эпоху", "Change Era"), () => this.openEraPicker()],
        ];
        this._ps2Actions = items;
        return this.topBar("PS2 (2000)", false) + `<div class="ps2-root"><div></div>
          <div class="ps2-menu">${items.map((it, i) => `<button class="ps2-item${this.ps2Idx === i ? " focus" : ""}" data-ps2r="${i}">${it[0]}</button>`).join("")}</div></div>`;
      }
      const cur = apps[this.ps2Idx % Math.max(1, apps.length)];
      return this.topBar("PS2 Browser", true) + `<div class="ps2-browser">
        <div class="ps2-list">${apps.map((a, i) => `<button class="ps2-row${this.ps2Idx === i ? " focus" : ""}" data-ps2b="${i}">
          <img src="${esc(a.icon)}" width="40" height="40" style="border-radius:10px" alt="">
          <span class="grow"><b>${esc(Lavka.L(a, "name"))}</b><small>${esc(a.version_name || "")}</small></span></button>`).join("")}</div>
        <div class="ps2-crystal">${cur ? `<img src="${esc(this.artOf(cur))}" style="width:100%;border-radius:10px;max-height:190px;object-fit:cover" alt="">
          <h2 style="margin:10px 0 4px">${esc(Lavka.L(cur, "name"))}</h2><p class="muted" style="margin:0 0 12px">${esc(Lavka.L(cur, "tagline"))}</p>
          <div class="btns"><button class="con-btn" data-launch="${esc(cur.id)}">▶ ${this.tx("Играть", "Play")}</button>
          <button class="con-btn ghost" data-hub="${esc(cur.id)}">${this.tx("Подробнее", "Hub")}</button></div>` : ""}</div></div>`;
    }

    if (era === "PS3") {
      const favs = typeof Prefs !== "undefined" ? Prefs.get().consoleFavorites : [];
      const cats = [
        { ic: "⚙", t: this.tx("Настройки", "Settings"), items: [[this.tx("Настройки консоли", "Console settings"), () => this.go("settings")], [this.tx("Сменить эпоху", "Change era"), () => this.openEraPicker()], [this.tx("Выйти в обычную лавку", "Exit to Phone Shop"), () => this.exit()]] },
        { ic: "👤", t: this.tx("Профиль", "Profile"), items: [[this.tx("Мой профиль и трофеи", "My profile & trophies"), () => this.go("profile")], [this.tx("Лента мастерской", "Workshop feed"), () => this.go("feed")]] },
        { ic: "🎮", t: this.tx("Игры", "Games"), items: apps.filter(a => (a.category || "games") === "games").map(a => [Lavka.L(a, "name"), a]) },
        { ic: "🕹", t: this.tx("Порты", "Ports"), items: apps.filter(a => a.category === "ports").map(a => [Lavka.L(a, "name"), a]) },
        { ic: "★", t: this.tx("Избранное", "Favorites"), items: apps.filter(a => favs.includes(a.id)).map(a => [Lavka.L(a, "name"), a]) },
        { ic: "🔍", t: this.tx("Поиск", "Search"), items: [[this.tx("Поиск по каталогу", "Search catalog"), () => this.go("search")]] },
      ];
      this._ps3Cats = cats;
      const c = cats[this.ps3Cat % cats.length];
      const list = c.items;
      const curItem = list[this.ps3Idx % Math.max(1, list.length)];
      const curApp = curItem && typeof curItem[1] === "object" ? curItem[1] : null;
      return this.topBar("XMB™ (2006)", false) + `<div class="ps3-xmb">
        <div class="ps3-cats">${cats.map((x, i) => `<button class="ps3-cat${this.ps3Cat === i ? " focus" : ""}" data-ps3c="${i}"><i>${x.ic}</i><span>${esc(x.t)}</span></button>`).join("")}</div>
        <div class="ps3-main">
          <div class="ps3-items">${list.length ? list.map((it, i) => {
            const a = typeof it[1] === "object" ? it[1] : null;
            return `<button class="ps3-item${this.ps3Idx === i ? " focus" : ""}" data-ps3i="${i}">
              ${a ? `<img src="${esc(a.icon)}" width="34" height="34" style="border-radius:8px" alt="">` : "<span>▸</span>"}
              <span>${esc(it[0])}</span></button>`;
          }).join("") : `<p class="muted">${this.tx("Пока пусто", "Empty")}</p>`}</div>
          <div class="ps3-preview">${curApp ? `<img class="art" src="${esc(this.artOf(curApp))}" alt="">
            <h2>${esc(Lavka.L(curApp, "name"))}</h2><p style="margin:0;opacity:.85">${esc(Lavka.L(curApp, "tagline"))}</p>
            <div class="btns"><button class="con-btn" data-launch="${esc(curApp.id)}">▶ ${this.tx("Играть", "Play")}</button>
            <button class="con-btn ghost" data-hub="${esc(curApp.id)}">${this.tx("Подробнее", "Hub")}</button></div>`
            : `<h3>${esc(c.t)}</h3><p style="opacity:.8">${curItem ? esc(curItem[0]) : ""}</p>`}</div>
        </div></div>`;
    }

    if (era === "PS4") {
      const tiles = [{ id: "__whatsnew", name: this.tx("Что нового", "What's New") }, ...apps];
      this._ps4Tiles = tiles;
      const cur = tiles[this.ps4Idx % tiles.length];
      const curApp = cur && cur.id !== "__whatsnew" ? cur : null;
      return this.topBar("PS4 (2013)", false) + `<div class="ps4-wrap">
        <div class="ps4-strip">${tiles.map((t, i) => {
          const isWN = t.id === "__whatsnew";
          return `<button class="ps4-tile${this.ps4Idx === i ? " focus" : ""}" data-ps4="${i}">
            <div class="sq" style="${!isWN ? `background-image:url('${esc(t.icon)}')` : ""}">${isWN ? "△○✕□" : ""}</div>
            <div class="go">${isWN ? this.tx("Открыть", "Open") : "▶ " + this.tx("Играть", "Play")}</div>
          </button>`;
        }).join("")}</div>
        <div class="ps4-band">
          ${curApp ? `<img src="${esc(curApp.icon)}" width="54" height="54" style="border-radius:12px" alt="">
            <div class="grow"><h3 style="margin:0">${esc(Lavka.L(curApp, "name"))}</h3><small style="opacity:.85">${esc(Lavka.L(curApp, "tagline"))}</small></div>
            <button class="con-btn" data-launch="${esc(curApp.id)}">▶ ${this.tx("Запустить", "Start")}</button>
            <button class="con-btn ghost" data-hub="${esc(curApp.id)}">${this.tx("Обзор", "Overview")}</button>`
          : `<div class="grow"><h3 style="margin:0">${this.tx("Что нового в мастерской", "What's New")}</h3><small style="opacity:.85">${this.tx("Лента обновлений и рекордов", "Updates and records feed")}</small></div>
            <button class="con-btn" data-cgo="feed">${this.tx("Открыть ленту", "Open Feed")}</button>`}
        </div></div>`;
    }

    // PS5 (default)
    const mediaList = apps.filter(a => a.trailer || (a.screenshots || []).length);
    const list = this.ps5Media ? mediaList : apps;
    const cur = list[this.ps5Idx % Math.max(1, list.length)] || apps[0];
    const fav = cur && typeof Prefs !== "undefined" && Prefs.get().consoleFavorites.includes(cur.id);
    return this.topBar("", false) + `<div class="ps5-wrap">
      <div style="display:flex;align-items:center;gap:16px">
        <button class="con-chip" data-ps5m="0" style="${!this.ps5Media ? "border-color:var(--c-acc)" : ""}">${this.tx("Игры", "Games")}</button>
        <button class="con-chip" data-ps5m="1" style="${this.ps5Media ? "border-color:var(--c-acc)" : ""}">${this.tx("Медиа", "Media")}</button>
      </div>
      <div class="ps5-ribbon">${list.map((a, i) => `<button class="ps5-icon${this.ps5Idx === i ? " focus" : ""}" data-ps5="${i}">
        <img src="${esc(a.icon)}" alt="${esc(Lavka.L(a, "name"))}"></button>`).join("")}</div>
      ${cur ? `<div class="ps5-bottom">
        <div class="ps5-hub">
          <h2>${esc(Lavka.L(cur, "name"))}</h2>
          <p style="opacity:.88;margin:0 0 14px">${esc(Lavka.L(cur, "tagline"))}</p>
          <div class="btns">
            <button class="con-btn white" data-launch="${esc(cur.id)}">▶ ${this.tx("Играть", "Play")}</button>
            <button class="con-icon-btn" data-hub="${esc(cur.id)}" aria-label="Details">•••</button>
            <button class="con-icon-btn" data-fav="${esc(cur.id)}" aria-label="Fav">${fav ? "★" : "☆"}</button>
          </div>
        </div>
        <div class="ps5-acts">
          <button class="ps5-card" data-lb="${esc(cur.id)}:0"><div class="th" style="background-image:url('${esc(this.artOf(cur))}')"></div><span>🖼 ${this.tx("Снимки и обзор", "Gallery & art")}</span></button>
          ${cur.trailer ? `<button class="ps5-card" data-lb="${esc(cur.id)}:trailer"><div class="th">▶</div><span>🎬 ${this.tx("Трейлер", "Trailer")}</span></button>` : ""}
          <button class="ps5-card" data-replay="PS5"><div class="th">✨</div><span>${this.tx("Заставка PS5", "Replay PS5 intro")}</span></button>
        </div>
      </div>` : ""}
    </div>`;
  },
  ps5BgHtml() {
    const cur = this.apps()[this.ps5Idx % Math.max(1, this.apps().length)];
    const art = this.artOf(cur);
    return `<div class="ps5-hero-bg" style="background-image:url('${esc(art)}')"></div><div class="ps5-hero-vig"></div>`;
  },

  // ---------- Внутренние экраны Console OS ----------
  viewHub(a) {
    if (!a) return this.topBar(this.tx("Обзор", "Hub"), true);
    const t = this.route.tab || 0;
    const shots = Lavka.promoFor(a).length ? Lavka.promoFor(a) : (a.screenshots || []);
    const hist = a.history || [];
    const dev = Lavka.L(a, "dev_notes");
    const fav = typeof Prefs !== "undefined" && Prefs.get().consoleFavorites.includes(a.id);
    let body = "";
    if (t === 1) {
      body = `<div class="con-panel">
        ${a.trailer ? `<div style="margin-bottom:12px"><button class="con-btn" data-lb="${esc(a.id)}:trailer">🎬 ${this.tx("Смотреть трейлер", "Watch trailer")}</button></div>` : ""}
        <div class="con-cards">${shots.map((s, i) => `<button class="ps5-card" style="width:100%" data-lb="${esc(a.id)}:${i}">
          <div class="th" style="height:120px;background-image:url('${esc(Lavka.thumb(s))}')"></div>
          <span>${this.tx("Снимок", "Screenshot")} ${i + 1}</span></button>`).join("")}</div>
      </div>`;
    } else if (t === 2) {
      body = `<div class="con-panel">${hist.map(h => `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.12)">
        <b>v${esc(h.version_name)}</b> <small class="muted">${Lavka.fmtDate(h.date)}</small>
        <p style="margin:4px 0 0;opacity:.88">${esc(Lavka.L(h, "changelog"))}</p></div>`).join("") || "—"}</div>`;
    } else if (t === 3) {
      body = `<div class="con-panel"><p style="white-space:pre-wrap;margin:0">${esc(dev || this.tx("Заметок пока нет.", "No developer notes yet."))}</p></div>`;
    } else {
      body = `<div class="con-panel"><p style="margin:0;line-height:1.5">${esc(Lavka.L(a, "description"))}</p></div>`;
    }
    return this.topBar(Lavka.L(a, "name"), true) + `<div class="con-sub">
      <div class="con-panel" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <img src="${esc(a.icon)}" width="76" height="76" style="border-radius:18px" alt="">
        <div class="grow"><h2 style="margin:0">${esc(Lavka.L(a, "name"))}</h2>
          <p style="margin:4px 0;opacity:.85">${esc(Lavka.L(a, "tagline"))}</p>
          <small class="muted">v${esc(a.version_name || "—")} · ${esc(Lavka.fmtSize(a.size))}</small></div>
        <button class="con-btn" data-launch="${esc(a.id)}">▶ ${this.tx("Играть", "Play")}</button>
        <button class="con-icon-btn" data-fav="${esc(a.id)}" aria-label="Fav">${fav ? "★" : "☆"}</button>
      </div>
      <div class="con-tabs">${[this.tx("Обзор", "Overview"), this.tx("Медиа", "Media"), this.tx("Версии", "Versions"), this.tx("Заметки", "Dev notes")].map((lbl, i) =>
        `<button class="con-chip${t === i ? " focus" : ""}" data-ctab="${i}">${lbl}</button>`).join("")}</div>
      ${body}
    </div>`;
  },

  viewProfile() {
    const t = this.route.tab || 0;
    const achTot = typeof ShopAch !== "undefined" ? ShopAch.list().length : 6;
    const achOn = typeof ShopAch !== "undefined" ? ShopAch.unlocked().length : 0;
    return this.topBar(this.tx("Профиль игрока", "Player Profile"), true) + `<div class="con-sub">
      <div class="con-grid2">
        <div class="con-panel">
          <h3>${esc(App.me ? App.me.nick : this.tx("Без профиля", "No profile"))}</h3>
          <p class="muted">${this.tx("Подковы лавки", "Shop horseshoes")}: ${achOn}/${achTot}</p>
          ${!App.me ? `<button class="con-btn" data-cgo="exit-me">${this.tx("Создать профиль", "Create profile")}</button>` : ""}
        </div>
        <div>
          <div class="con-tabs" style="margin-bottom:10px">${[this.tx("Игры", "Games"), this.tx("Трофеи", "Trophies"), this.tx("Друзья", "Friends"), this.tx("Рамки", "Frames")].map((lbl, i) =>
            `<button class="con-chip${t === i ? " focus" : ""}" data-ctab="${i}">${lbl}</button>`).join("")}</div>
          <div class="con-panel" id="conProfBody">${this.tx("Загрузка…", "Loading…")}</div>
        </div>
      </div></div>`;
  },
  async loadProfileData() {
    const box = this._el && this._el.querySelector("#conProfBody");
    if (!box) return;
    if (!App.me) { box.innerHTML = `<p class="muted">${this.tx("Войдите в профиль в обычной лавке.", "Sign in from the phone shop.")}</p>`; return; }
    const t = this.route.tab || 0;
    try {
      if (t === 2) {
        const list = (await App.rpc("friends_list", App.auth())).filter(f => f.state === "friend");
        box.innerHTML = list.length ? list.map(f => `<div style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.1)"><b>${esc(f.nick)}</b> <small class="muted">${esc(App.presence(f))}</small></div>`).join("")
          : `<p class="muted">${this.tx("Друзей пока нет.", "No friends yet.")}</p>`;
      } else if (t === 3) {
        const frames = (App.info && App.info.frames) || [""];
        const cur = (App.info && App.info.frame) || "";
        box.innerHTML = `<div class="con-tabs">${FRAMES.map(f => `<button class="con-chip${cur === f ? " focus" : ""}" data-cf="${f}" ${frames.includes(f) ? "" : "disabled"}>${esc(w("frames")[f])}</button>`).join("")}</div>`;
        for (const b of box.querySelectorAll("[data-cf]")) b.onclick = async () => {
          await App.rpc("set_frame", App.auth({ p_frame: b.dataset.cf }));
          await App.refreshMe();
          this.loadProfileData();
        };
      } else {
        const p = await App.rpc("player_profile", { p_player: App.me.id, p_viewer: App.me.id });
        if (t === 1) {
          const all = [...(p.achievements || []), ...(p.games || []).flatMap(g => g.achievements || [])];
          box.innerHTML = all.length ? `<div class="con-tabs">${all.map(k => `<span class="con-chip">🏅 ${esc(App.achName(k))}</span>`).join("")}</div>`
            : `<p class="muted">${this.tx("Трофеев пока нет.", "No trophies yet.")}</p>`;
        } else {
          const gs = p.games || [];
          box.innerHTML = gs.length ? gs.map(g => `<div style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.1)">
            <b>${esc(App.gameName(g.game))}</b> · <small class="muted">${App.dur(g.seconds || 0)}</small></div>`).join("")
            : `<p class="muted">${this.tx("Вы ещё не играли с этим профилем.", "No games played yet.")}</p>`;
        }
      }
    } catch (e) { box.innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
  },

  viewSettings() {
    const p = typeof Prefs !== "undefined" ? Prefs.get() : {};
    return this.topBar(this.tx("Настройки консоли", "Console Settings"), true) + `<div class="con-sub">
      <div class="con-panel"><b>${this.tx("Эпоха консоли", "Console Era")}</b>
        <div class="con-tabs" style="margin-top:8px">${["PS5", "PS4", "PS3", "PS2", "PS1"].map(e =>
          `<button class="con-chip${p.consoleEra === e ? " focus" : ""}" data-cset-era="${e}">${e}</button>`).join("")}</div></div>
      <div class="con-panel"><b>${this.tx("Акцент и звук", "Accent & Sound")}</b>
        <div class="con-tabs" style="margin-top:8px">
          ${["GOLD", "CRYSTAL", "PS5", "SWITCH"].map(a => `<button class="con-chip${p.consoleAccent === a ? " focus" : ""}" data-cset-acc="${a}">${a}</button>`).join("")}
          <button class="con-chip" data-cset-sfx>${this.tx("Звук", "Sound")}: ${p.sound ? "ON" : "OFF"}</button>
          <button class="con-chip" data-cset-pack>${this.tx("Набор", "Pack")}: ${p.consoleSoundPack}</button>
          <button class="con-chip" data-cset-oled>OLED: ${p.consoleOledDim ? "ON" : "OFF"}</button>
        </div></div>
      <div class="con-panel"><b>${this.tx("Язык и экран", "Language & Display")}</b>
        <div class="con-tabs" style="margin-top:8px">
          <button class="con-chip" data-cset-lang="${Lavka.lang === "ru" ? "EN" : "RU"}">${Lavka.lang === "ru" ? "Русский → EN" : "English → RU"}</button>
          <button class="con-chip" data-cfull>⛶ ${this.tx("На весь экран", "Fullscreen")}</button>
          <button class="con-btn" data-cgo="exit">📱 ${this.tx("Выйти в обычную лавку", "Exit to Phone Shop")}</button>
        </div></div>
    </div>`;
  },

  viewSearch() {
    const q = (this._sq || "").toLowerCase();
    const fk = this._sf || "all";
    const list = this.apps().filter(a => (fk === "all" || (fk === "web" ? !!a.web : (a.category || "games") === fk))
      && (!q || [a.name, a.name_en, a.tagline, a.tagline_en].some(x => (x || "").toLowerCase().includes(q))));
    return this.topBar(this.tx("Поиск", "Search"), true) + `<div class="con-sub">
      <div class="con-panel" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input id="conSq" class="inp" style="margin:0;flex:1;min-width:200px" value="${esc(this._sq || "")}" placeholder="${w("c_search")}">
        ${[["all", this.tx("Все", "All")], ["games", this.tx("Игры", "Games")], ["ports", this.tx("Порты", "Ports")], ["web", this.tx("В браузере", "In browser")]].map(([k, t]) =>
          `<button class="con-chip${fk === k ? " focus" : ""}" data-csf="${k}">${t}</button>`).join("")}
      </div>
      <div class="con-cards">${list.map(a => `<div class="con-panel" style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;gap:10px;align-items:center"><img src="${esc(a.icon)}" width="48" height="48" style="border-radius:12px" alt="">
        <b class="grow">${esc(Lavka.L(a, "name"))}</b></div>
        <div class="btns"><button class="con-btn" data-launch="${esc(a.id)}">▶</button>
        <button class="con-btn ghost" data-hub="${esc(a.id)}">${this.tx("Обзор", "Hub")}</button></div></div>`).join("")}</div>
    </div>`;
  },

  viewFeed() {
    return this.topBar(this.tx("Лента мастерской", "Workshop Feed"), true) + `<div class="con-sub">
      <div><button class="con-chip" data-cgo="feed">↻ ${this.tx("Обновить", "Refresh")}</button></div>
      <div id="conFeedBox" class="con-panel">${this.tx("Загрузка…", "Loading…")}</div>
    </div>`;
  },
  async loadFeedData() {
    const box = this._el && this._el.querySelector("#conFeedBox");
    if (!box) return;
    try {
      const list = await App.rpc("feed", { p_viewer: App.me ? App.me.id : null, p_limit: 15 });
      box.innerHTML = list.length ? list.map(p => `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.12)">
        <b>${esc(p.nick)}</b> <small class="muted">${App.ago(p.created_at)}</small>
        <p style="margin:4px 0 0">${esc(p.body || p.kind)}</p></div>`).join("") : "—";
    } catch (e) { box.innerHTML = esc(e.message); }
  },

  // ---------- Модалки эпох и медиа ----------
  openEraPicker() {
    if (!this._el || this._el.querySelector(".con-modal")) return;
    const cur = this.era();
    const m = document.createElement("div");
    m.className = "con-modal";
    m.innerHTML = `<div class="con-modal-in">
      <h2 style="margin:0">${this.tx("Выберите эпоху консоли", "Choose Console Era")}</h2>
      <div class="era-cards">${this.ERAS.map(e => `<button class="era-card${e.id === cur ? " on" : ""}" data-pick-era="${e.id}">
        <b style="font-size:20px;display:block">${e.id}</b><small class="muted">${e.year}</small>
        <p style="font-size:12px;margin:6px 0 0;opacity:.85">${Lavka.lang === "en" ? e.en : e.ru}</p></button>`).join("")}</div>
      <div class="btns">
        <button class="con-btn" data-replay-cur>✨ ${this.tx("Повторить заставку", "Replay intro")}</button>
        <button class="con-btn ghost" data-mclose>${this.tx("Закрыть", "Close")}</button>
      </div>
    </div>`;
    m.onclick = (e) => { if (e.target === m || e.target.hasAttribute("data-mclose")) m.remove(); };
    m.querySelector("[data-replay-cur]").onclick = () => { m.remove(); this.playIntro(this.era()); };
    for (const b of m.querySelectorAll("[data-pick-era]")) b.onclick = () => {
      const next = b.dataset.pickEra;
      m.remove();
      if (typeof Prefs !== "undefined") Prefs.set({ consoleEra: next });
      this.render();
      this.playIntro(next);
    };
    this._el.appendChild(m);
  },

  openLightbox(a, spec) {
    if (!a || !this._el) return;
    const shots = Lavka.promoFor(a).length ? Lavka.promoFor(a) : (a.screenshots || []);
    const isTr = spec === "trailer";
    const idx = isTr ? 0 : Math.max(0, Math.min(shots.length - 1, +spec || 0));
    const m = document.createElement("div");
    m.className = "con-modal";
    m.innerHTML = `<div class="con-modal-in" style="max-width:860px;text-align:center">
      ${isTr && a.trailer ? `<video src="${esc(a.trailer)}" poster="${esc(a.poster || "")}" controls autoplay style="width:100%;max-height:68vh;border-radius:12px"></video>`
        : `<img src="${esc(shots[idx] || "")}" style="max-width:100%;max-height:68vh;border-radius:12px" alt="">`}
      <div class="btns" style="justify-content:center;margin-top:12px">
        ${!isTr && shots.length > 1 ? `<button class="con-btn ghost" id="lbPrev">‹</button><span>${idx + 1}/${shots.length}</span><button class="con-btn ghost" id="lbNext">›</button>` : ""}
        ${a.trailer ? `<button class="con-btn ghost" id="lbSw">${isTr ? this.tx("Снимки", "Screenshots") : this.tx("Трейлер", "Trailer")}</button>` : ""}
        <button class="con-btn" data-mclose>${this.tx("Закрыть", "Close")}</button>
      </div>
    </div>`;
    m.onclick = (e) => { if (e.target === m || e.target.hasAttribute("data-mclose")) m.remove(); };
    if (m.querySelector("#lbPrev")) m.querySelector("#lbPrev").onclick = () => { m.remove(); this.openLightbox(a, (idx - 1 + shots.length) % shots.length); };
    if (m.querySelector("#lbNext")) m.querySelector("#lbNext").onclick = () => { m.remove(); this.openLightbox(a, (idx + 1) % shots.length); };
    if (m.querySelector("#lbSw")) m.querySelector("#lbSw").onclick = () => { m.remove(); this.openLightbox(a, isTr ? 0 : "trailer"); };
    this._el.appendChild(m);
  },

  // ---------- События UI, клавиатура, геймпад и фоны ----------
  bindHandlers() {
    const r = this._el; if (!r) return;
    for (const b of r.querySelectorAll("[data-cback]")) b.onclick = () => this.back();
    for (const b of r.querySelectorAll("[data-cera]")) b.onclick = () => this.openEraPicker();
    for (const b of r.querySelectorAll("[data-cgo]")) b.onclick = () => {
      const k = b.dataset.cgo;
      if (k === "exit") this.exit();
      else if (k === "exit-me") { this.exit(); location.hash = "#me"; }
      else this.go(k);
    };
    for (const b of r.querySelectorAll("[data-launch]")) b.onclick = () => this.launchGame(this.app(b.dataset.launch));
    for (const b of r.querySelectorAll("[data-hub]")) b.onclick = () => this.go("hub", b.dataset.hub, 0);
    for (const b of r.querySelectorAll("[data-fav]")) b.onclick = () => {
      if (typeof Prefs !== "undefined") Prefs.toggleFav(b.dataset.fav);
      if (typeof Sfx !== "undefined") Sfx.pop();
      this.render();
    };
    for (const b of r.querySelectorAll("[data-ctab]")) b.onclick = () => {
      this.route.tab = +b.dataset.ctab;
      if (typeof Sfx !== "undefined") Sfx.navMove(this.era());
      this.render();
    };
    for (const b of r.querySelectorAll("[data-lb]")) b.onclick = () => {
      const [id, spec] = b.dataset.lb.split(":");
      this.openLightbox(this.app(id), spec);
    };
    for (const b of r.querySelectorAll("[data-replay]")) b.onclick = () => this.playIntro(b.dataset.replay);

    // PS1..PS5 clicks
    for (const b of r.querySelectorAll("[data-ps1r]")) b.onclick = () => { this.ps1Idx = +b.dataset.ps1r; this._ps1Actions[this.ps1Idx][1](); };
    for (const b of r.querySelectorAll("[data-ps1mc]")) b.onclick = () => {
      const i = +b.dataset.ps1mc;
      if (this.ps1Idx === i) this.go("hub", this.apps()[i].id, 0);
      else { this.ps1Idx = i; if (typeof Sfx !== "undefined") Sfx.navMove("PS1"); this.render(); }
    };
    for (const b of r.querySelectorAll("[data-ps2r]")) b.onclick = () => { this.ps2Idx = +b.dataset.ps2r; this._ps2Actions[this.ps2Idx][1](); };
    for (const b of r.querySelectorAll("[data-ps2b]")) b.onclick = () => {
      const i = +b.dataset.ps2b;
      if (this.ps2Idx === i) this.go("hub", this.apps()[i].id, 0);
      else { this.ps2Idx = i; if (typeof Sfx !== "undefined") Sfx.navMove("PS2"); this.render(); }
    };
    for (const b of r.querySelectorAll("[data-ps3c]")) b.onclick = () => {
      this.ps3Cat = +b.dataset.ps3c; this.ps3Idx = 0;
      if (typeof Sfx !== "undefined") Sfx.navMove("PS3");
      this.render();
    };
    for (const b of r.querySelectorAll("[data-ps3i]")) b.onclick = () => {
      const i = +b.dataset.ps3i;
      const item = this._ps3Cats[this.ps3Cat].items[i];
      if (this.ps3Idx === i && item) {
        if (typeof item[1] === "function") item[1]();
        else this.go("hub", item[1].id, 0);
      } else { this.ps3Idx = i; if (typeof Sfx !== "undefined") Sfx.navMove("PS3"); this.render(); }
    };
    for (const b of r.querySelectorAll("[data-ps4]")) b.onclick = () => {
      const i = +b.dataset.ps4;
      if (this.ps4Idx === i) {
        const t = this._ps4Tiles[i];
        if (t.id === "__whatsnew") this.go("feed"); else this.launchGame(t);
      } else { this.ps4Idx = i; if (typeof Sfx !== "undefined") Sfx.navMove("PS4"); this.render(); }
    };
    for (const b of r.querySelectorAll("[data-ps5]")) b.onclick = () => {
      const i = +b.dataset.ps5;
      if (this.ps5Idx === i) this.go("hub", this.apps()[i].id, 0);
      else { this.ps5Idx = i; if (typeof Sfx !== "undefined") Sfx.navMove("PS5"); this.render(); }
    };
    for (const b of r.querySelectorAll("[data-ps5m]")) b.onclick = () => { this.ps5Media = b.dataset.ps5m === "1"; this.ps5Idx = 0; this.render(); };

    // Settings
    for (const b of r.querySelectorAll("[data-cset-era]")) b.onclick = () => { Prefs.set({ consoleEra: b.dataset.csetEra }); this.render(); };
    for (const b of r.querySelectorAll("[data-cset-acc]")) b.onclick = () => { Prefs.set({ consoleAccent: b.dataset.csetAcc }); this.render(); };
    const ss = r.querySelector("[data-cset-sfx]"); if (ss) ss.onclick = () => { Prefs.set({ sound: !Prefs.get().sound }); this.render(); };
    const sp = r.querySelector("[data-cset-pack]"); if (sp) sp.onclick = () => { Prefs.set({ consoleSoundPack: Prefs.get().consoleSoundPack === "XMB" ? "LAVKA" : "XMB" }); this.render(); };
    const so = r.querySelector("[data-cset-oled]"); if (so) so.onclick = () => { Prefs.set({ consoleOledDim: !Prefs.get().consoleOledDim }); this.render(); };
    const sl = r.querySelector("[data-cset-lang]"); if (sl) sl.onclick = () => { Prefs.set({ lang: sl.dataset.csetLang }); this.render(); };
    const sf = r.querySelector("[data-cfull]"); if (sf) sf.onclick = () => {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    };

    // Search
    const sq = r.querySelector("#conSq");
    if (sq) {
      sq.focus();
      sq.selectionStart = sq.selectionEnd = sq.value.length;
      sq.oninput = () => { this._sq = sq.value; this.render(); };
    }
    for (const b of r.querySelectorAll("[data-csf]")) b.onclick = () => { this._sf = b.dataset.csf; this.render(); };
  },

  onKey(e) {
    if (!this.active) return;
    this.resetIdle();
    if (this._introStop) { this._introStop(); return; }
    if (document.activeElement && document.activeElement.tagName === "INPUT" && e.key !== "Escape") return;

    const era = this.era();
    const move = (dx, dy) => {
      if (typeof Sfx !== "undefined") Sfx.navMove(era);
      if (this.route.name !== "home") return;
      const n = Math.max(1, this.apps().length);
      if (era === "PS1") {
        const lim = this.ps1Screen === "root" ? 6 : n;
        this.ps1Idx = (this.ps1Idx + (dy || dx) + lim) % lim;
      } else if (era === "PS2") {
        const lim = this.ps2Screen === "root" ? 5 : n;
        this.ps2Idx = (this.ps2Idx + (dy || dx) + lim) % lim;
      } else if (era === "PS3") {
        if (dx) { this.ps3Cat = (this.ps3Cat + dx + 6) % 6; this.ps3Idx = 0; }
        if (dy && this._ps3Cats) {
          const lim = Math.max(1, this._ps3Cats[this.ps3Cat].items.length);
          this.ps3Idx = (this.ps3Idx + dy + lim) % lim;
        }
      } else if (era === "PS4") {
        const lim = Math.max(1, (this._ps4Tiles || this.apps()).length);
        this.ps4Idx = (this.ps4Idx + (dx || dy) + lim) % lim;
      } else {
        this.ps5Idx = (this.ps5Idx + (dx || dy) + n) % n;
      }
      this.render();
    };

    if (e.key === "ArrowLeft") { e.preventDefault(); move(-1, 0); }
    else if (e.key === "ArrowRight") { e.preventDefault(); move(1, 0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(0, -1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); move(0, 1); }
    else if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); this.back(); }
    else if (e.key === "e" || e.key === "E" || e.key === "y" || e.key === "Y") { e.preventDefault(); this.openEraPicker(); }
    else if (e.key === "Enter" || e.key === " ") {
      if (this.route.name !== "home") return;
      e.preventDefault();
      if (era === "PS1" && this.ps1Screen === "root" && this._ps1Actions) this._ps1Actions[this.ps1Idx][1]();
      else if (era === "PS2" && this.ps2Screen === "root" && this._ps2Actions) this._ps2Actions[this.ps2Idx][1]();
      else if (era === "PS3" && this._ps3Cats) {
        const item = this._ps3Cats[this.ps3Cat].items[this.ps3Idx];
        if (item) { if (typeof item[1] === "function") item[1](); else this.go("hub", item[1].id, 0); }
      } else if (era === "PS4" && this._ps4Tiles) {
        const t = this._ps4Tiles[this.ps4Idx];
        if (t) { if (t.id === "__whatsnew") this.go("feed"); else this.launchGame(t); }
      } else {
        const cur = this.apps()[this.ps5Idx];
        if (cur) this.launchGame(cur);
      }
    }
  },

  startGamepadLoop() {
    if (!navigator.getGamepads) return;
    const poll = (now) => {
      if (!this.active) return;
      const gps = navigator.getGamepads();
      const gp = gps && gps[0];
      if (gp && now - this._gpLast > 180) {
        const axX = gp.axes[0] || 0, axY = gp.axes[1] || 0;
        const b = gp.buttons;
        const press = (i) => b[i] && b[i].pressed;
        if (press(14) || axX < -0.6) { this._gpLast = now; this.onKey({ key: "ArrowLeft", preventDefault() {} }); }
        else if (press(15) || axX > 0.6) { this._gpLast = now; this.onKey({ key: "ArrowRight", preventDefault() {} }); }
        else if (press(12) || axY < -0.6) { this._gpLast = now; this.onKey({ key: "ArrowUp", preventDefault() {} }); }
        else if (press(13) || axY > 0.6) { this._gpLast = now; this.onKey({ key: "ArrowDown", preventDefault() {} }); }
        else if (press(0) && !this._gpState.a) { this._gpLast = now; this.onKey({ key: "Enter", preventDefault() {} }); }
        else if (press(1) && !this._gpState.b) { this._gpLast = now; this.back(); }
        else if (press(3) && !this._gpState.y) { this._gpLast = now; this.openEraPicker(); }
        this._gpState = { a: press(0), b: press(1), y: press(3) };
      }
      this._gpRaf = requestAnimationFrame(poll);
    };
    this._gpRaf = requestAnimationFrame(poll);
  },

  startBgCanvas(era) {
    const cv = this._el && this._el.querySelector("canvas.con-bg");
    if (!cv || (typeof Effects !== "undefined" && Effects.reduced())) return;
    if (era === "PS1") return;
    cv.width = innerWidth; cv.height = innerHeight;
    const ctx = cv.getContext("2d");
    const orbs = Array.from({ length: 7 }, (_, i) => ({ ang: (i / 7) * Math.PI * 2, r: 95 + (i % 2) * 35 }));
    const stars = Array.from({ length: 42 }, () => ({ x: Math.random(), y: Math.random(), s: 1.5 }));
    const loop = (t) => {
      if (!this.active || !document.body.contains(cv)) return;
      const sec = t / 1000, W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      if (era === "PS2") {
        const cx = W * 0.34, cy = H * 0.52;
        if (this.ps2Screen === "root") {
          orbs.forEach(o => {
            const a = o.ang + sec * 0.85;
            const x = cx + Math.cos(a) * o.r, y = cy + Math.sin(a) * o.r * 0.55;
            ctx.fillStyle = "rgba(124,200,255,.78)";
            ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
          });
        } else {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + sec * 0.12;
            ctx.strokeStyle = "rgba(124,200,255,.16)"; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(W / 2 + Math.cos(a) * 260, H / 2 + Math.sin(a) * 260); ctx.stroke();
          }
        }
      } else if (era === "PS3" || era === "PS4") {
        for (let l = 0; l < 3; l++) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 28) {
            const y = H * 0.55 + Math.sin(x * 0.005 + sec * 0.65 + l) * (28 + l * 14);
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = era === "PS4" ? `rgba(140,210,255,${0.14 - l * 0.03})` : `rgba(210,185,255,${0.14 - l * 0.03})`;
          ctx.lineWidth = 3; ctx.stroke();
        }
      } else if (era === "PS5") {
        stars.forEach(s => {
          const y = ((s.y - sec * 0.018 + 10) % 1) * H;
          ctx.fillStyle = `rgba(242,181,49,${0.25 + 0.35 * Math.sin(sec * 2 + s.x * 12)})`;
          ctx.fillRect(s.x * W, y, s.s, s.s);
        });
      }
      this._bgRaf = requestAnimationFrame(loop);
    };
    this._bgRaf = requestAnimationFrame(loop);
  },
};
