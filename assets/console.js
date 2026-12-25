// Полноэкранный консольный режим (Console OS) для веб-лавки: 5 эпох PlayStation (PS1–PS5) + полка Nintendo Switch,
// 5 анимированных заставок, выезжающий Центр управления, стерео-звук, реактивные фоны, Game Hub, Профиль, Настройки,
// Поиск, Лента, клавиатура, мышь, касания и геймпад.
"use strict";

const ConsoleOS = {
  active: false,
  route: { name: "home", appId: null, tab: 0 },
  ps1Screen: "root", ps1Idx: 0,
  ps2Screen: "root", ps2Idx: 0,
  ps3Cat: 2, ps3Idx: 0,
  ps4Idx: 1,
  ps5Idx: 0, ps5Media: false,
  swIdx: 0,
  _el: null, _bgRaf: 0, _gpRaf: 0, _clockIv: 0, _idleTm: 0, _dim: false, _introStop: null,
  _gpLast: 0, _gpState: {},
  _bgSurge: 0, _ps5BgSlot: 0, _ps5Art: "",

  ERAS: [
    { id: "PS5", year: "2020", ru: "4K-витрина, Ken Burns и кольцо фокуса", en: "4K showcase, Ken Burns & focus ring" },
    { id: "PS4", year: "2013", ru: "Синий поток, △○✕□ и разворот плиток", en: "Blue flow, △○✕□ & unfurling tiles" },
    { id: "PS3", year: "2006", ru: "Классическая ось XMB и живые волны", en: "Classic XMB crossbar & reactive waves" },
    { id: "PS2", year: "2000", ru: "Космос, 7 сфер и кристальные часы", en: "Cosmic void, 7 orbs & crystal clock" },
    { id: "PS1", year: "1995", ru: "Серый BIOS, CRT и карта памяти", en: "Grey BIOS, CRT & Memory Card" },
  ],

  tx(ru, en) { return (typeof Lavka !== "undefined" && Lavka.lang === "en") ? en : ru; },
  apps() { return (App.cat && App.cat.apps) || []; },
  app(id) { return this.apps().find(a => a.id === id) || this.apps()[0] || null; },
  era() { return (typeof Prefs !== "undefined" ? Prefs.get().consoleEra : "PS5") || "PS5"; },
  layout() { return (typeof Prefs !== "undefined" ? Prefs.get().consoleLayout : "XMB") || "XMB"; },
  isSwitch() { return this.layout() === "SHELF"; },
  _ps5List() {
    const apps = this.apps();
    if (!this.ps5Media) return apps;
    const m = apps.filter(a => a.trailer || (a.screenshots || []).length);
    return m.length ? m : apps;
  },
  artOf(a) {
    if (!a) return "";
    return Lavka.coverFor(a) || (a.poster ? Lavka.thumb(a.poster) : "") || Lavka.thumb((Lavka.promoFor(a)[0] || (a.screenshots || [])[0] || ""));
  },
  pulseBg(strength = 1) {
    this._bgSurge = Math.min(1.6, Math.max(this._bgSurge, strength));
  },
  _playMove(idx, count, cross = false) {
    if (typeof Sfx === "undefined") return;
    const pan = Sfx.panFor ? Sfx.panFor(idx, count) : 0;
    if (this.isSwitch()) Sfx.switchMove(pan);
    else if (cross) Sfx.navCross(this.era(), pan);
    else Sfx.navMove(this.era(), pan);
  },
  _playOk() {
    if (typeof Sfx === "undefined") return;
    if (this.isSwitch()) Sfx.switchOk();
    else Sfx.navOk(this.era());
  },
  _playBack() {
    if (typeof Sfx === "undefined") return;
    if (this.isSwitch()) Sfx.switchBack();
    else Sfx.navBack(this.era());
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
    if (playIntro && !this.isSwitch() && !(typeof Effects !== "undefined" && Effects.reduced())) {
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
    if (this._bgResize) { removeEventListener("resize", this._bgResize); this._bgResize = null; }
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
    this._playOk();
    this.route = { name, appId, tab };
    this.render();
  },

  back() {
    this._playBack();
    const cc = this._el && this._el.querySelector(".con-cc, .con-modal");
    if (cc) { cc.remove(); return; }
    if (this.route.name !== "home") {
      this.route = { name: "home", appId: null, tab: 0 };
      this.render();
      return;
    }
    if (!this.isSwitch()) {
      const era = this.era();
      if (era === "PS1" && this.ps1Screen === "mc") { this.ps1Screen = "root"; this.render(); return; }
      if (era === "PS2" && this.ps2Screen === "browser") { this.ps2Screen = "root"; this.render(); return; }
    }
    this.exit();
  },

  launchGame(a) {
    if (!a) return;
    if (typeof Prefs !== "undefined") Prefs.addRecent(a.id);
    if (typeof ShopAch !== "undefined") ShopAch.unlock("first_install");
    const mode = this.isSwitch() ? "SWITCH" : this.era();
    if (typeof Sfx !== "undefined") Sfx.gameboot(mode);

    const art = this.artOf(a);
    const gb = document.createElement("div");
    gb.className = `con-gameboot gb-${mode}`;
    const sub = mode === "PS1" ? "PLAYSTATION · READING DISC…"
      : mode === "PS2" ? "PlayStation 2"
      : mode === "PS3" ? "PLAYSTATION 3"
      : mode === "SWITCH" ? this.tx("Запуск программы…", "Starting software…")
      : this.tx("Запуск…", "Launching…");
    gb.innerHTML = `${art && (mode === "PS5" || mode === "PS4") ? `<div class="gb-bg" style="background-image:url('${esc(Lavka.safeUrl(art))}')"></div>` : ""}
      ${mode === "PS3" ? `<div class="gb-sweep"></div>` : ""}
      ${mode === "SWITCH" ? `<div class="gb-ring"></div>` : ""}
      <img class="gb-icon" src="${esc(Lavka.safeUrl(a.icon))}" alt="">
      <h2>${esc(Lavka.L(a, "name"))}</h2>
      <small class="muted">${esc(sub)}</small>`;
    this._el.appendChild(gb);
    setTimeout(() => {
      gb.remove();
      const webUrl = Lavka.safeUrl(a.web);
      const apkUrl = Lavka.safeUrl(a.apk);
      if (webUrl) location.href = webUrl;
      else if (Lavka.platform() === "android" && apkUrl) { if (Lavka.recordDownload) Lavka.recordDownload(a.id); location.href = apkUrl; }
      else this.go("hub", a.id, 0);
    }, 680);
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
    addEventListener("resize", resize);
    const ctx = cv.getContext("2d");
    if (typeof Sfx !== "undefined") Sfx.boot(era);

    const dur = era === "PS1" || era === "PS2" ? 3000 : era === "PS5" ? 2850 : 2650;
    const t0 = performance.now();
    let raf = 0, closed = false;
    const finish = () => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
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
        orbs.forEach((o) => {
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
    const layout = this.layout();
    const acc = (typeof Prefs !== "undefined" ? Prefs.get().consoleAccent : "GOLD") || "GOLD";
    this._el.className = `era-${era} layout-${layout} acc-${acc}`;

    let body = "";
    if (this.route.name === "hub") body = this.viewHub(this.app(this.route.appId));
    else if (this.route.name === "profile") body = this.viewProfile();
    else if (this.route.name === "settings") body = this.viewSettings();
    else if (this.route.name === "search") body = this.viewSearch();
    else if (this.route.name === "feed") body = this.viewFeed();
    else body = layout === "SHELF" ? this.viewSwitchHome() : this.viewHome(era);

    const showPs5Bg = layout !== "SHELF" && era === "PS5" && this.route.name === "home";
    this._ps5BgSlot = 0;
    this._ps5Art = "";
    this._el.innerHTML = `<canvas class="con-bg"></canvas>
      ${showPs5Bg ? this.ps5BgHtml() : ""}
      <div class="con-layer">${body}</div>
      <div class="con-dim${this._dim ? " on" : ""}"></div>`;

    this.bindHandlers(this._el);
    this.startBgCanvas(layout === "SHELF" ? "SWITCH" : era);
    if (this.route.name === "profile") this.loadProfileData();
    if (this.route.name === "feed") this.loadFeedData();
  },

  topBar(title = "", showBack = false) {
    const label = this.isSwitch() ? "Switch" : this.era();
    const nick = App.me ? App.me.nick : this.tx("Гость", "Guest");
    const time = new Date().toLocaleTimeString(Lavka.lang === "en" ? "en-GB" : "ru-RU", { hour: "2-digit", minute: "2-digit" });
    return `<div class="con-top">
      ${showBack ? `<button class="con-icon-btn" data-cback aria-label="${this.tx("Назад", "Back")}">‹</button>` : `<button class="con-chip" data-cgo="exit">📱 ${this.tx("Лавка", "Shop")}</button>`}
      ${title ? `<b>${esc(title)}</b>` : ""}
      <div class="spacer"></div>
      <button class="con-icon-btn" data-cgo="search" aria-label="${this.tx("Поиск", "Search")}">🔍</button>
      <button class="con-icon-btn" data-cgo="feed" aria-label="${this.tx("Лента", "Feed")}">💬</button>
      <button class="con-chip" data-cgo="profile">👤 ${esc(nick)}</button>
      <button class="con-chip" data-cera>${label} ▾</button>
      <button class="con-icon-btn" data-cgo="settings" aria-label="${this.tx("Настройки", "Settings")}">⚙</button>
      <span class="con-clock">${time}</span>
    </div>`;
  },

  // ---------- Nintendo Switch Horizon Shelf ----------
  _swHeadHtml(cur) {
    if (!cur) return "";
    return `<h2 class="sw-title swap-in">${esc(Lavka.L(cur, "name"))}</h2>
      <p class="sw-sub swap-in">${esc(Lavka.L(cur, "tagline"))} · v${esc(cur.version_name || "1.0")}</p>`;
  },

  viewSwitchHome() {
    const apps = this.apps();
    if (this.swIdx >= apps.length) this.swIdx = 0;
    const cur = apps[this.swIdx] || null;
    return this.topBar("Nintendo Switch · Horizon", false) + `<div class="sw-wrap">
      <div class="sw-head">${this._swHeadHtml(cur)}</div>
      <div class="sw-shelf">${apps.map((a, i) => `<button class="sw-tile${this.swIdx === i ? " focus" : ""}" data-sw="${i}">
        <div class="sw-art"><img src="${esc(a.icon)}" alt="${esc(Lavka.L(a, "name"))}"></div>
        <span class="sw-go">▶ ${this.tx("Играть", "Start")}</span>
      </button>`).join("")}</div>
      <div class="sw-dock">
        <button class="sw-dock-btn" data-cgo="feed"><i style="color:#FF6B5A">💬</i><span>${this.tx("Новости", "News")}</span></button>
        <button class="sw-dock-btn" data-cgo="search"><i style="color:#FFB830">🔍</i><span>${this.tx("Поиск", "Search")}</span></button>
        ${cur ? `<button class="sw-dock-btn" data-hub="${esc(cur.id)}"><i style="color:#4DA6FF">ℹ</i><span>${this.tx("Обзор", "Hub")}</span></button>` : ""}
        <button class="sw-dock-btn" data-cgo="profile"><i style="color:#5BE39C">👤</i><span>${this.tx("Профиль", "Profile")}</span></button>
        <button class="sw-dock-btn" data-cera><i style="color:#36EEFF">🎮</i><span>${this.tx("Эпохи", "Eras")}</span></button>
        <button class="sw-dock-btn" data-cgo="settings"><i style="color:#CFD6E4">⚙</i><span>${this.tx("Настройки", "Settings")}</span></button>
        <button class="sw-dock-btn" data-cgo="exit"><i style="color:#FF5266">⏻</i><span>${this.tx("Лавка", "Shop")}</span></button>
      </div>
    </div>`;
  },

  // ---------- Вспомогательные фрагменты для плавного обновления фокуса без перерисовки DOM ----------
  _ps1PreviewHtml(cur) {
    if (!cur) return "";
    return `<div class="swap-in" style="display:flex;flex-direction:column;gap:10px">
      <img src="${esc(this.artOf(cur))}" style="width:100%;border-radius:6px;max-height:170px;object-fit:cover" alt="">
      <h3>${esc(Lavka.L(cur, "name"))}</h3><p style="margin:0;font-size:14px">${esc(Lavka.L(cur, "tagline"))}</p>
      <div class="btns"><button class="con-btn" data-launch="${esc(cur.id)}">▶ ${this.tx("Играть", "Play")}</button>
      <button class="con-btn ghost" data-hub="${esc(cur.id)}" style="color:#16181F;border-color:#5C6270">${this.tx("Подробнее", "Hub")}</button></div>
    </div>`;
  },
  _ps2CrystalHtml(cur) {
    if (!cur) return "";
    return `<div class="swap-in">
      <img src="${esc(this.artOf(cur))}" style="width:100%;border-radius:10px;max-height:190px;object-fit:cover" alt="">
      <h2 style="margin:10px 0 4px">${esc(Lavka.L(cur, "name"))}</h2><p class="muted" style="margin:0 0 12px">${esc(Lavka.L(cur, "tagline"))}</p>
      <div class="btns"><button class="con-btn" data-launch="${esc(cur.id)}">▶ ${this.tx("Играть", "Play")}</button>
      <button class="con-btn ghost" data-hub="${esc(cur.id)}">${this.tx("Подробнее", "Hub")}</button></div>
    </div>`;
  },
  _ps3ItemsHtml(list) {
    return list.length ? list.map((it, i) => {
      const a = typeof it[1] === "object" ? it[1] : null;
      return `<button class="ps3-item${this.ps3Idx === i ? " focus" : ""}" data-ps3i="${i}">
        ${a ? `<img src="${esc(a.icon)}" width="34" height="34" style="border-radius:8px" alt="">` : "<span>▸</span>"}
        <span>${esc(it[0])}</span></button>`;
    }).join("") : `<p class="muted">${this.tx("Пока пусто", "Empty")}</p>`;
  },
  _ps3PreviewHtml(c, curItem, curApp) {
    return `<div class="swap-in" style="display:flex;flex-direction:column;gap:12px">${curApp
      ? `<img class="art" src="${esc(this.artOf(curApp))}" alt="">
        <h2>${esc(Lavka.L(curApp, "name"))}</h2><p style="margin:0;opacity:.85">${esc(Lavka.L(curApp, "tagline"))}</p>
        <div class="btns"><button class="con-btn" data-launch="${esc(curApp.id)}">▶ ${this.tx("Играть", "Play")}</button>
        <button class="con-btn ghost" data-hub="${esc(curApp.id)}">${this.tx("Подробнее", "Hub")}</button></div>`
      : `<h3>${esc(c.t)}</h3><p style="opacity:.8">${curItem ? esc(curItem[0]) : ""}</p>`}</div>`;
  },
  _ps4BandHtml(curApp) {
    return curApp ? `<img class="swap-in" src="${esc(curApp.icon)}" width="54" height="54" style="border-radius:12px" alt="">
      <div class="grow swap-in"><h3 style="margin:0">${esc(Lavka.L(curApp, "name"))}</h3><small style="opacity:.85">${esc(Lavka.L(curApp, "tagline"))}</small></div>
      <button class="con-btn" data-launch="${esc(curApp.id)}">▶ ${this.tx("Запустить", "Start")}</button>
      <button class="con-btn ghost" data-hub="${esc(curApp.id)}">${this.tx("Обзор", "Overview")}</button>`
    : `<div class="grow swap-in"><h3 style="margin:0">${this.tx("Что нового в мастерской", "What's New")}</h3><small style="opacity:.85">${this.tx("Лента обновлений и рекордов", "Updates and records feed")}</small></div>
      <button class="con-btn" data-cgo="feed">${this.tx("Открыть ленту", "Open Feed")}</button>`;
  },
  _ps5BottomHtml(cur) {
    if (!cur) return "";
    const fav = typeof Prefs !== "undefined" && Prefs.get().consoleFavorites.includes(cur.id);
    return `<div class="ps5-hub swap-in">
        <h2>${esc(Lavka.L(cur, "name"))}</h2>
        <p style="opacity:.88;margin:0 0 14px">${esc(Lavka.L(cur, "tagline"))}</p>
        <div class="btns">
          <button class="con-btn white" data-launch="${esc(cur.id)}">▶ ${this.tx("Играть", "Play")}</button>
          <button class="con-icon-btn" data-hub="${esc(cur.id)}" aria-label="Details">•••</button>
          <button class="con-icon-btn" data-fav="${esc(cur.id)}" aria-label="Fav">${fav ? "★" : "☆"}</button>
        </div>
      </div>
      <div class="ps5-acts swap-in">
        <button class="ps5-card" data-lb="${esc(cur.id)}:0"><div class="th" style="background-image:url('${esc(this.artOf(cur))}')"></div><span>🖼 ${this.tx("Снимки и обзор", "Gallery & art")}</span></button>
        ${cur.trailer ? `<button class="ps5-card" data-lb="${esc(cur.id)}:trailer"><div class="th">▶</div><span>🎬 ${this.tx("Трейлер", "Trailer")}</span></button>` : ""}
        <button class="ps5-card" data-replay="PS5"><div class="th">✨</div><span>${this.tx("Заставка PS5", "Replay PS5 intro")}</span></button>
      </div>`;
  },

  // ---------- 5 дашбордов эпох ----------
  viewHome(era) {
    const apps = this.apps();
    if (era === "PS1") {
      if (this.ps1Screen === "root") {
        const items = [
          [this.tx("КАРТА ПАМЯТИ · ИГРЫ", "MEMORY CARD · GAMES"), () => { this._playOk(); this.ps1Screen = "mc"; this.ps1Idx = 0; this.render(); }],
          [this.tx("ПРОФИЛЬ ИГРОКА", "PLAYER PROFILE"), () => this.go("profile")],
          [this.tx("ПОИСК ПО ЛАВКЕ", "SEARCH SHOP"), () => this.go("search")],
          [this.tx("ЛЕНТА МАСТЕРСКОЙ", "WORKSHOP FEED"), () => this.go("feed")],
          [this.tx("НАСТРОЙКИ", "SETTINGS"), () => this.go("settings")],
          [this.tx("ЦЕНТР УПРАВЛЕНИЯ", "CONTROL CENTER"), () => this.openEraPicker()],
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
        <div class="ps1-preview">${this._ps1PreviewHtml(cur)}</div></div>`;
    }

    if (era === "PS2") {
      if (this.ps2Screen === "root") {
        const items = [
          [this.tx("Браузер игр", "Browser"), () => { this._playOk(); this.ps2Screen = "browser"; this.ps2Idx = 0; this.render(); }],
          [this.tx("Профиль и трофеи", "Profile"), () => this.go("profile")],
          [this.tx("Лента событий", "Feed"), () => this.go("feed")],
          [this.tx("Настройки системы", "System Configuration"), () => this.go("settings")],
          [this.tx("Центр управления", "Control Center"), () => this.openEraPicker()],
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
        <div class="ps2-crystal">${this._ps2CrystalHtml(cur)}</div></div>`;
    }

    if (era === "PS3") {
      const favs = typeof Prefs !== "undefined" ? Prefs.get().consoleFavorites : [];
      const cats = [
        { ic: "⚙", t: this.tx("Настройки", "Settings"), items: [[this.tx("Настройки консоли", "Console settings"), () => this.go("settings")], [this.tx("Центр управления", "Control Center"), () => this.openEraPicker()], [this.tx("Выйти в обычную лавку", "Exit to Phone Shop"), () => this.exit()]] },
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
          <div class="ps3-items">${this._ps3ItemsHtml(list)}</div>
          <div class="ps3-preview">${this._ps3PreviewHtml(c, curItem, curApp)}</div>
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
        <div class="ps4-band">${this._ps4BandHtml(curApp)}</div></div>`;
    }

    // PS5 (default)
    const list = this._ps5List();
    if (this.ps5Idx >= list.length) this.ps5Idx = 0;
    const cur = list[this.ps5Idx] || apps[0];
    return this.topBar("", false) + `<div class="ps5-wrap">
      <div style="display:flex;align-items:center;gap:14px">
        <button class="con-chip" data-ps5m="0" style="${!this.ps5Media ? "border-color:var(--c-acc);background:rgba(255,255,255,.16)" : ""}">${this.tx("Игры", "Games")}</button>
        <button class="con-chip" data-ps5m="1" style="${this.ps5Media ? "border-color:var(--c-acc);background:rgba(255,255,255,.16)" : ""}">${this.tx("Медиа", "Media")}</button>
      </div>
      <div class="ps5-ribbon">${list.map((a, i) => `<button class="ps5-icon${this.ps5Idx === i ? " focus" : ""}" data-ps5="${i}">
        <span class="ps5-icon-in"><img src="${esc(a.icon)}" alt="${esc(Lavka.L(a, "name"))}"></span></button>`).join("")}</div>
      <div>
        <div class="ps5-bottom">${this._ps5BottomHtml(cur)}</div>
        <div class="ps5-cc-bar"><button class="ps5-cc-pill" data-cera>⌃ ${this.tx("Центр управления · Эпохи", "Control Center · Eras")}</button></div>
      </div>
    </div>`;
  },

  ps5BgHtml() {
    const list = this._ps5List();
    const cur = list[this.ps5Idx % Math.max(1, list.length)] || this.apps()[0];
    const art = this.artOf(cur);
    this._ps5Art = art;
    this._ps5BgSlot = 0;
    return `<div class="ps5-bg-wrap">
      <div class="ps5-bg-layer on" data-ps5bg="0" style="background-image:url('${esc(art)}')"></div>
      <div class="ps5-bg-layer" data-ps5bg="1"></div>
      <div class="ps5-hero-vig"></div>
    </div>`;
  },

  // Плавное обновление фокуса без сброса DOM и фоновой анимации!
  syncHomeFocus(changedCat = false) {
    const r = this._el;
    if (!r || this.route.name !== "home") return;
    this.pulseBg(1);
    const apps = this.apps();
    const scrollTo = (el) => {
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    };

    if (this.isSwitch()) {
      const tiles = r.querySelectorAll("[data-sw]");
      tiles.forEach((b, i) => b.classList.toggle("focus", i === this.swIdx));
      scrollTo(tiles[this.swIdx]);
      const cur = apps[this.swIdx] || null;
      const head = r.querySelector(".sw-head");
      if (head) head.innerHTML = this._swHeadHtml(cur);
      const hubBtn = r.querySelector(".sw-dock [data-hub]");
      if (hubBtn && cur) hubBtn.dataset.hub = cur.id;
      return;
    }

    const era = this.era();
    if (era === "PS1") {
      if (this.ps1Screen === "root") {
        r.querySelectorAll("[data-ps1r]").forEach((b, i) => b.classList.toggle("focus", i === this.ps1Idx));
      } else {
        const slots = r.querySelectorAll("[data-ps1mc]");
        slots.forEach((b, i) => b.classList.toggle("focus", i === this.ps1Idx));
        scrollTo(slots[this.ps1Idx]);
        const prev = r.querySelector(".ps1-preview");
        if (prev) { prev.innerHTML = this._ps1PreviewHtml(apps[this.ps1Idx % Math.max(1, apps.length)]); this.bindHandlers(prev); }
      }
      return;
    }

    if (era === "PS2") {
      if (this.ps2Screen === "root") {
        r.querySelectorAll("[data-ps2r]").forEach((b, i) => b.classList.toggle("focus", i === this.ps2Idx));
      } else {
        const rows = r.querySelectorAll("[data-ps2b]");
        rows.forEach((b, i) => b.classList.toggle("focus", i === this.ps2Idx));
        scrollTo(rows[this.ps2Idx]);
        const cr = r.querySelector(".ps2-crystal");
        if (cr) { cr.innerHTML = this._ps2CrystalHtml(apps[this.ps2Idx % Math.max(1, apps.length)]); this.bindHandlers(cr); }
      }
      return;
    }

    if (era === "PS3" && this._ps3Cats) {
      const cats = r.querySelectorAll("[data-ps3c]");
      cats.forEach((b, i) => b.classList.toggle("focus", i === this.ps3Cat));
      scrollTo(cats[this.ps3Cat]);
      const c = this._ps3Cats[this.ps3Cat % this._ps3Cats.length];
      const list = c.items;
      const itemsEl = r.querySelector(".ps3-items");
      if (itemsEl) {
        if (changedCat) {
          itemsEl.innerHTML = `<div class="swap-in" style="display:flex;flex-direction:column;gap:6px">${this._ps3ItemsHtml(list)}</div>`;
          this.bindHandlers(itemsEl);
        } else {
          const rows = itemsEl.querySelectorAll("[data-ps3i]");
          rows.forEach((b, i) => b.classList.toggle("focus", i === this.ps3Idx));
          scrollTo(rows[this.ps3Idx]);
        }
      }
      const prev = r.querySelector(".ps3-preview");
      if (prev) {
        const curItem = list[this.ps3Idx % Math.max(1, list.length)];
        const curApp = curItem && typeof curItem[1] === "object" ? curItem[1] : null;
        prev.innerHTML = this._ps3PreviewHtml(c, curItem, curApp);
        this.bindHandlers(prev);
      }
      return;
    }

    if (era === "PS4" && this._ps4Tiles) {
      const tiles = r.querySelectorAll("[data-ps4]");
      tiles.forEach((b, i) => b.classList.toggle("focus", i === this.ps4Idx));
      scrollTo(tiles[this.ps4Idx]);
      const cur = this._ps4Tiles[this.ps4Idx % this._ps4Tiles.length];
      const curApp = cur && cur.id !== "__whatsnew" ? cur : null;
      const band = r.querySelector(".ps4-band");
      if (band) { band.innerHTML = this._ps4BandHtml(curApp); this.bindHandlers(band); }
      return;
    }

    // PS5: плавный crossfade двух слоёв Ken Burns + Focus Ring
    const list = this._ps5List();
    const icons = r.querySelectorAll("[data-ps5]");
    icons.forEach((b, i) => b.classList.toggle("focus", i === this.ps5Idx));
    scrollTo(icons[this.ps5Idx]);
    const cur = list[this.ps5Idx % Math.max(1, list.length)] || apps[0];
    const nextArt = this.artOf(cur);
    if (nextArt && nextArt !== this._ps5Art) {
      this._ps5Art = nextArt;
      const nextSlot = 1 - this._ps5BgSlot;
      const curBg = r.querySelector(`[data-ps5bg="${this._ps5BgSlot}"]`);
      const nextBg = r.querySelector(`[data-ps5bg="${nextSlot}"]`);
      if (nextBg) {
        const safeArt = Lavka.safeUrl(nextArt);
        if (safeArt) nextBg.style.backgroundImage = `url('${safeArt.replace(/['\\]/g, "\\$&")}')`;
        nextBg.classList.add("on");
      }
      if (curBg) curBg.classList.remove("on");
      this._ps5BgSlot = nextSlot;
    }
    const bottom = r.querySelector(".ps5-bottom");
    if (bottom) { bottom.innerHTML = this._ps5BottomHtml(cur); this.bindHandlers(bottom); }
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
        const p = await App.rpc("player_profile", { p_player: App.me.id, p_viewer: App.me.id, p_code: App.me.code });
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
      <div class="con-panel"><b>${this.tx("Раскладка интерфейса", "Interface Layout")}</b>
        <div class="con-tabs" style="margin-top:8px">
          <button class="con-chip${p.consoleLayout !== "SHELF" ? " focus" : ""}" data-cset-lay="XMB">🎮 PlayStation (PS1–PS5)</button>
          <button class="con-chip${p.consoleLayout === "SHELF" ? " focus" : ""}" data-cset-lay="SHELF">🕹 ${this.tx("Полка Nintendo Switch", "Nintendo Switch Shelf")}</button>
        </div></div>
      <div class="con-panel"><b>${this.tx("Эпоха PlayStation", "PlayStation Era")}</b>
        <div class="con-tabs" style="margin-top:8px">${["PS5", "PS4", "PS3", "PS2", "PS1"].map(e =>
          `<button class="con-chip${p.consoleLayout !== "SHELF" && p.consoleEra === e ? " focus" : ""}" data-cset-era="${e}">${e}</button>`).join("")}</div></div>
      <div class="con-panel"><b>${this.tx("Акцент, звук и отдача", "Accent, Sound & Haptics")}</b>
        <div class="con-tabs" style="margin-top:8px">
          ${["GOLD", "CRYSTAL", "PS5", "SWITCH"].map(a => `<button class="con-chip${p.consoleAccent === a ? " focus" : ""}" data-cset-acc="${a}">${a}</button>`).join("")}
          <button class="con-chip" data-cset-sfx>${this.tx("Звук", "Sound")}: ${p.sound ? "ON" : "OFF"}</button>
          <button class="con-chip" data-cset-vib>${this.tx("Вибрация", "Haptics")}: ${p.vibration ? "ON" : "OFF"}</button>
          <button class="con-chip" data-cset-pack>${this.tx("Набор", "Pack")}: ${p.consoleSoundPack}</button>
          <button class="con-chip" data-cset-oled>OLED: ${p.consoleOledDim ? "ON" : "OFF"}</button>
        </div></div>
      <div class="con-panel"><b>${this.tx("Палитра мастерской", "Workshop palette")}</b>
        <div class="con-tabs" style="margin-top:8px">${[["CLASSIC", w("pal_classic")], ["OBSIDIAN", w("pal_obsidian")], ["PRYANIK", w("pal_pryanik")], ["KREMLIN", w("pal_kremlin")], ["FOREST", w("pal_forest")]].map(([k, t]) =>
          `<button class="con-chip${(p.palette || "CLASSIC") === k ? " focus" : ""}" data-cset-pal="${k}">${t}</button>`).join("")}</div></div>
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

  // ---------- Выезжающий Центр управления (PS5 Control Center + выбор эпохи и Switch) ----------
  openEraPicker() { return this.openControlCenter(); },
  openControlCenter() {
    if (!this._el || this._el.querySelector(".con-cc, .con-modal")) return;
    this._playOk();
    const curEra = this.era();
    const isSw = this.isSwitch();
    const p = typeof Prefs !== "undefined" ? Prefs.get() : {};
    const m = document.createElement("div");
    m.className = "con-cc";
    m.innerHTML = `<div class="con-cc-sheet">
      <div class="con-cc-handle"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <h2 style="margin:0;font-size:20px">${this.tx("Центр управления · Эпохи", "Control Center · Eras")}</h2>
        <button class="con-icon-btn" data-mclose aria-label="${this.tx("Закрыть", "Close")}">✕</button>
      </div>
      <div class="era-cards">
        ${this.ERAS.map(e => `<button class="era-card${!isSw && e.id === curEra ? " on" : ""}" data-pick-era="${e.id}">
          <b style="font-size:19px;display:block">${e.id}</b><small class="muted">${e.year}</small>
          <p style="font-size:11px;margin:5px 0 0;opacity:.82;line-height:1.3">${Lavka.lang === "en" ? e.en : e.ru}</p></button>`).join("")}
        <button class="era-card sw${isSw ? " on" : ""}" data-pick-switch>
          <b style="font-size:19px;display:block;color:#36EEFF">Switch</b><small class="muted">2017</small>
          <p style="font-size:11px;margin:5px 0 0;opacity:.85;line-height:1.3">${this.tx("Полка Horizon, бирюзовая рамка и док", "Horizon shelf, cyan pulse & dock")}</p>
        </button>
      </div>
      <div class="con-cc-dock">
        <button class="con-cc-act${p.sound ? " on" : ""}" data-cc-sfx>🔊 ${this.tx("Звук", "Sound")}: ${p.sound ? "ON" : "OFF"}</button>
        <button class="con-cc-act${p.vibration ? " on" : ""}" data-cc-vib>📳 ${this.tx("Вибрация", "Haptics")}: ${p.vibration ? "ON" : "OFF"}</button>
        <button class="con-cc-act${p.consoleOledDim ? " on" : ""}" data-cc-oled>🌙 OLED: ${p.consoleOledDim ? "ON" : "OFF"}</button>
        ${!isSw ? `<button class="con-cc-act" data-replay-cur>✨ ${this.tx("Заставка", "Intro")}</button>` : ""}
        <button class="con-cc-act" data-cc-go="profile">👤 ${this.tx("Профиль", "Profile")}</button>
        <button class="con-cc-act" data-cc-go="settings">⚙ ${this.tx("Настройки", "Settings")}</button>
        <button class="con-cc-act" data-cc-exit>📱 ${this.tx("Обычная лавка", "Phone Shop")}</button>
      </div>
    </div>`;

    const close = () => { this._playBack(); m.remove(); };
    m.onclick = (e) => { if (e.target === m || e.target.closest("[data-mclose]")) close(); };
    const rep = m.querySelector("[data-replay-cur]");
    if (rep) rep.onclick = () => { m.remove(); this.playIntro(this.era()); };
    for (const b of m.querySelectorAll("[data-pick-era]")) b.onclick = () => {
      const next = b.dataset.pickEra;
      m.remove();
      if (typeof Prefs !== "undefined") Prefs.set({ consoleLayout: "XMB", consoleEra: next });
      this.route = { name: "home", appId: null, tab: 0 };
      this.render();
      if (!(typeof Effects !== "undefined" && Effects.reduced())) this.playIntro(next);
    };
    const swBtn = m.querySelector("[data-pick-switch]");
    if (swBtn) swBtn.onclick = () => {
      m.remove();
      if (typeof Prefs !== "undefined") Prefs.set({ consoleLayout: "SHELF" });
      if (typeof Sfx !== "undefined") Sfx.switchOk();
      this.route = { name: "home", appId: null, tab: 0 };
      this.render();
    };
    const sfxBtn = m.querySelector("[data-cc-sfx]");
    if (sfxBtn) sfxBtn.onclick = () => { Prefs.set({ sound: !Prefs.get().sound }); m.remove(); this.openControlCenter(); };
    const vibBtn = m.querySelector("[data-cc-vib]");
    if (vibBtn) vibBtn.onclick = () => { Prefs.set({ vibration: !Prefs.get().vibration }); m.remove(); this.openControlCenter(); };
    const oledBtn = m.querySelector("[data-cc-oled]");
    if (oledBtn) oledBtn.onclick = () => { Prefs.set({ consoleOledDim: !Prefs.get().consoleOledDim }); this.resetIdle(); m.remove(); this.openControlCenter(); };
    for (const b of m.querySelectorAll("[data-cc-go]")) b.onclick = () => { m.remove(); this.go(b.dataset.ccGo); };
    const ex = m.querySelector("[data-cc-exit]");
    if (ex) ex.onclick = () => { m.remove(); this.exit(); };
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
    m.onclick = (e) => { if (e.target === m || e.target.hasAttribute("data-mclose")) { this._playBack(); m.remove(); } };
    if (m.querySelector("#lbPrev")) m.querySelector("#lbPrev").onclick = () => { this._playMove(idx - 1, shots.length); m.remove(); this.openLightbox(a, (idx - 1 + shots.length) % shots.length); };
    if (m.querySelector("#lbNext")) m.querySelector("#lbNext").onclick = () => { this._playMove(idx + 1, shots.length); m.remove(); this.openLightbox(a, (idx + 1) % shots.length); };
    if (m.querySelector("#lbSw")) m.querySelector("#lbSw").onclick = () => { this._playOk(); m.remove(); this.openLightbox(a, isTr ? 0 : "trailer"); };
    this._el.appendChild(m);
  },

  // ---------- События UI, клавиатура, геймпад и фоны ----------
  bindHandlers(scope) {
    const r = scope || this._el; if (!r) return;
    for (const b of r.querySelectorAll("[data-cback]")) b.onclick = () => this.back();
    for (const b of r.querySelectorAll("[data-cera]")) b.onclick = () => this.openControlCenter();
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
      this._playOk();
      if (this.route.name === "home") this.syncHomeFocus(); else this.render();
    };
    for (const b of r.querySelectorAll("[data-ctab]")) b.onclick = () => {
      this.route.tab = +b.dataset.ctab;
      this._playMove(this.route.tab, 4);
      this.render();
    };
    for (const b of r.querySelectorAll("[data-lb]")) b.onclick = () => {
      const [id, spec] = b.dataset.lb.split(":");
      this._playOk();
      this.openLightbox(this.app(id), spec);
    };
    for (const b of r.querySelectorAll("[data-replay]")) b.onclick = () => this.playIntro(b.dataset.replay);

    // Switch Shelf clicks
    for (const b of r.querySelectorAll("[data-sw]")) b.onclick = () => {
      const i = +b.dataset.sw;
      const apps = this.apps();
      if (this.swIdx === i && apps[i]) this.launchGame(apps[i]);
      else { this.swIdx = i; this._playMove(i, apps.length); this.syncHomeFocus(); }
    };

    // PS1..PS5 clicks (без перезагрузки всего DOM!)
    for (const b of r.querySelectorAll("[data-ps1r]")) b.onclick = () => {
      const i = +b.dataset.ps1r;
      if (this.ps1Idx === i) this._ps1Actions[i][1]();
      else { this.ps1Idx = i; this._playMove(i, 6); this.syncHomeFocus(); }
    };
    for (const b of r.querySelectorAll("[data-ps1mc]")) b.onclick = () => {
      const i = +b.dataset.ps1mc;
      if (this.ps1Idx === i) this.go("hub", this.apps()[i].id, 0);
      else { this.ps1Idx = i; this._playMove(i, this.apps().length); this.syncHomeFocus(); }
    };
    for (const b of r.querySelectorAll("[data-ps2r]")) b.onclick = () => {
      const i = +b.dataset.ps2r;
      if (this.ps2Idx === i) this._ps2Actions[i][1]();
      else { this.ps2Idx = i; this._playMove(i, 5); this.syncHomeFocus(); }
    };
    for (const b of r.querySelectorAll("[data-ps2b]")) b.onclick = () => {
      const i = +b.dataset.ps2b;
      if (this.ps2Idx === i) this.go("hub", this.apps()[i].id, 0);
      else { this.ps2Idx = i; this._playMove(i, this.apps().length); this.syncHomeFocus(); }
    };
    for (const b of r.querySelectorAll("[data-ps3c]")) b.onclick = () => {
      this.ps3Cat = +b.dataset.ps3c; this.ps3Idx = 0;
      this._playMove(this.ps3Cat, 6, true);
      this.syncHomeFocus(true);
    };
    for (const b of r.querySelectorAll("[data-ps3i]")) b.onclick = () => {
      const i = +b.dataset.ps3i;
      const list = this._ps3Cats[this.ps3Cat].items;
      const item = list[i];
      if (this.ps3Idx === i && item) {
        if (typeof item[1] === "function") item[1]();
        else this.go("hub", item[1].id, 0);
      } else { this.ps3Idx = i; this._playMove(i, list.length); this.syncHomeFocus(false); }
    };
    for (const b of r.querySelectorAll("[data-ps4]")) b.onclick = () => {
      const i = +b.dataset.ps4;
      if (this.ps4Idx === i) {
        const t = this._ps4Tiles[i];
        if (t.id === "__whatsnew") this.go("feed"); else this.launchGame(t);
      } else { this.ps4Idx = i; this._playMove(i, this._ps4Tiles.length); this.syncHomeFocus(); }
    };
    for (const b of r.querySelectorAll("[data-ps5]")) b.onclick = () => {
      const i = +b.dataset.ps5;
      const list = this._ps5List();
      if (this.ps5Idx === i && list[i]) this.go("hub", list[i].id, 0);
      else { this.ps5Idx = i; this._playMove(i, list.length); this.syncHomeFocus(); }
    };
    for (const b of r.querySelectorAll("[data-ps5m]")) b.onclick = () => {
      this.ps5Media = b.dataset.ps5m === "1"; this.ps5Idx = 0;
      this._playMove(this.ps5Media ? 1 : 0, 2);
      this.render();
    };

    // Settings
    for (const b of r.querySelectorAll("[data-cset-lay]")) b.onclick = () => {
      Prefs.set({ consoleLayout: b.dataset.csetLay });
      this._playOk(); this.render();
    };
    for (const b of r.querySelectorAll("[data-cset-era]")) b.onclick = () => {
      Prefs.set({ consoleLayout: "XMB", consoleEra: b.dataset.csetEra });
      this._playOk(); this.render();
    };
    for (const b of r.querySelectorAll("[data-cset-acc]")) b.onclick = () => { Prefs.set({ consoleAccent: b.dataset.csetAcc }); this._playOk(); this.render(); };
    for (const b of r.querySelectorAll("[data-cset-pal]")) b.onclick = () => { Prefs.set({ palette: b.dataset.csetPal }); this._playOk(); this.render(); };
    const ss = r.querySelector("[data-cset-sfx]"); if (ss) ss.onclick = () => { Prefs.set({ sound: !Prefs.get().sound }); this.render(); };
    const sv = r.querySelector("[data-cset-vib]"); if (sv) sv.onclick = () => { Prefs.set({ vibration: !Prefs.get().vibration }); this._playOk(); this.render(); };
    const sp = r.querySelector("[data-cset-pack]"); if (sp) sp.onclick = () => { Prefs.set({ consoleSoundPack: Prefs.get().consoleSoundPack === "XMB" ? "LAVKA" : "XMB" }); this._playOk(); this.render(); };
    const so = r.querySelector("[data-cset-oled]"); if (so) so.onclick = () => { Prefs.set({ consoleOledDim: !Prefs.get().consoleOledDim }); this.resetIdle(); this._playOk(); this.render(); };
    const sl = r.querySelector("[data-cset-lang]"); if (sl) sl.onclick = () => { Prefs.set({ lang: sl.dataset.csetLang }); this._playOk(); this.render(); };
    const sf = r.querySelector("[data-cfull]"); if (sf) sf.onclick = () => {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    };

    // Search
    const sq = r.querySelector("#conSq");
    if (sq) {
      sq.focus();
      sq.selectionStart = sq.selectionEnd = sq.value.length;
      sq.oninput = () => {
        this._sq = sq.value;
        const cards = r.querySelector(".con-cards");
        if (!cards) { this.render(); return; }
        const q = (this._sq || "").toLowerCase();
        const fk = this._sf || "all";
        const list = this.apps().filter(a => (fk === "all" || (fk === "web" ? !!a.web : (a.category || "games") === fk))
          && (!q || [a.name, a.name_en, a.tagline, a.tagline_en].some(x => (x || "").toLowerCase().includes(q))));
        cards.innerHTML = list.map(a => `<div class="con-panel" style="display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;gap:10px;align-items:center"><img src="${esc(a.icon)}" width="48" height="48" style="border-radius:12px" alt="">
          <b class="grow">${esc(Lavka.L(a, "name"))}</b></div>
          <div class="btns"><button class="con-btn" data-launch="${esc(a.id)}">▶</button>
          <button class="con-btn ghost" data-hub="${esc(a.id)}">${this.tx("Обзор", "Hub")}</button></div></div>`).join("");
        this.bindHandlers(cards);
      };
    }
    for (const b of r.querySelectorAll("[data-csf]")) b.onclick = () => { this._sf = b.dataset.csf; this._playMove(0, 4); this.render(); };
  },

  onKey(e) {
    if (!this.active) return;
    this.resetIdle();
    if (this._introStop) { this._introStop(); return; }
    if (document.activeElement && document.activeElement.tagName === "INPUT" && e.key !== "Escape") return;

    const era = this.era();
    const isSw = this.isSwitch();
    const move = (dx, dy) => {
      if (this.route.name !== "home") return;
      const n = Math.max(1, this.apps().length);
      if (isSw) {
        this.swIdx = (this.swIdx + (dx || dy) + n) % n;
        this._playMove(this.swIdx, n);
        this.syncHomeFocus();
        return;
      }
      if (era === "PS1") {
        const lim = this.ps1Screen === "root" ? 6 : n;
        this.ps1Idx = (this.ps1Idx + (dy || dx) + lim) % lim;
        this._playMove(this.ps1Idx, lim);
        this.syncHomeFocus();
      } else if (era === "PS2") {
        const lim = this.ps2Screen === "root" ? 5 : n;
        this.ps2Idx = (this.ps2Idx + (dy || dx) + lim) % lim;
        this._playMove(this.ps2Idx, lim);
        this.syncHomeFocus();
      } else if (era === "PS3") {
        if (dx) {
          this.ps3Cat = (this.ps3Cat + dx + 6) % 6;
          this.ps3Idx = 0;
          this._playMove(this.ps3Cat, 6, true);
          this.syncHomeFocus(true);
        } else if (dy && this._ps3Cats) {
          const lim = Math.max(1, this._ps3Cats[this.ps3Cat].items.length);
          this.ps3Idx = (this.ps3Idx + dy + lim) % lim;
          this._playMove(this.ps3Idx, lim, false);
          this.syncHomeFocus(false);
        }
      } else if (era === "PS4") {
        const lim = Math.max(1, (this._ps4Tiles || this.apps()).length);
        this.ps4Idx = (this.ps4Idx + (dx || dy) + lim) % lim;
        this._playMove(this.ps4Idx, lim);
        this.syncHomeFocus();
      } else {
        const list = this._ps5List();
        const lim = Math.max(1, list.length);
        this.ps5Idx = (this.ps5Idx + (dx || dy) + lim) % lim;
        this._playMove(this.ps5Idx, lim);
        this.syncHomeFocus();
      }
    };

    if (e.key === "ArrowLeft") { e.preventDefault(); move(-1, 0); }
    else if (e.key === "ArrowRight") { e.preventDefault(); move(1, 0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(0, -1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); move(0, 1); }
    else if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); this.back(); }
    else if (e.key === "e" || e.key === "E" || e.key === "y" || e.key === "Y") { e.preventDefault(); this.openControlCenter(); }
    else if (e.key === "Enter" || e.key === " ") {
      if (this.route.name !== "home") return;
      e.preventDefault();
      if (isSw) {
        const cur = this.apps()[this.swIdx];
        if (cur) this.launchGame(cur);
      } else if (era === "PS1" && this.ps1Screen === "root" && this._ps1Actions) this._ps1Actions[this.ps1Idx][1]();
      else if (era === "PS1") { const cur = this.apps()[this.ps1Idx]; if (cur) this.go("hub", cur.id, 0); }
      else if (era === "PS2" && this.ps2Screen === "root" && this._ps2Actions) this._ps2Actions[this.ps2Idx][1]();
      else if (era === "PS2") { const cur = this.apps()[this.ps2Idx]; if (cur) this.go("hub", cur.id, 0); }
      else if (era === "PS3" && this._ps3Cats) {
        const item = this._ps3Cats[this.ps3Cat].items[this.ps3Idx];
        if (item) { if (typeof item[1] === "function") item[1](); else this.go("hub", item[1].id, 0); }
      } else if (era === "PS4" && this._ps4Tiles) {
        const t = this._ps4Tiles[this.ps4Idx];
        if (t) { if (t.id === "__whatsnew") this.go("feed"); else this.launchGame(t); }
      } else {
        const cur = this._ps5List()[this.ps5Idx];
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
      if (gp && now - this._gpLast > 165) {
        const axX = gp.axes[0] || 0, axY = gp.axes[1] || 0;
        const b = gp.buttons;
        const press = (i) => b[i] && b[i].pressed;
        if (press(14) || axX < -0.6) { this._gpLast = now; this.onKey({ key: "ArrowLeft", preventDefault() {} }); }
        else if (press(15) || axX > 0.6) { this._gpLast = now; this.onKey({ key: "ArrowRight", preventDefault() {} }); }
        else if (press(12) || axY < -0.6) { this._gpLast = now; this.onKey({ key: "ArrowUp", preventDefault() {} }); }
        else if (press(13) || axY > 0.6) { this._gpLast = now; this.onKey({ key: "ArrowDown", preventDefault() {} }); }
        else if (press(0) && !this._gpState.a) { this._gpLast = now; this.onKey({ key: "Enter", preventDefault() {} }); }
        else if (press(1) && !this._gpState.b) { this._gpLast = now; this.back(); }
        else if (press(3) && !this._gpState.y) { this._gpLast = now; this.openControlCenter(); }
        this._gpState = { a: press(0), b: press(1), y: press(3) };
      }
      this._gpRaf = requestAnimationFrame(poll);
    };
    this._gpRaf = requestAnimationFrame(poll);
  },

  startBgCanvas(era) {
    const cv = this._el && this._el.querySelector("canvas.con-bg");
    if (!cv || (typeof Effects !== "undefined" && Effects.reduced())) return;
    if (era === "PS1" || era === "SWITCH") return;
    const fit = () => { cv.width = innerWidth; cv.height = innerHeight; };
    fit();
    if (this._bgResize) removeEventListener("resize", this._bgResize);
    this._bgResize = fit;
    addEventListener("resize", fit);
    const ctx = cv.getContext("2d");
    const orbs = Array.from({ length: 7 }, (_, i) => ({ ang: (i / 7) * Math.PI * 2, r: 92 + (i % 2) * 38 }));
    const stars = Array.from({ length: 54 }, () => ({ x: Math.random(), y: Math.random(), s: 1.3 + Math.random() * 1.9, sp: 0.012 + Math.random() * 0.02 }));
    const symbols = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random(), y: Math.random(), kind: i % 4,
      sz: 12 + Math.random() * 14, sp: 0.014 + Math.random() * 0.022,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.6,
    }));
    let phase = 0, lastT = performance.now();

    const drawSymbol = (kind, x, y, sz, rot, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(175,222,255,${alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (kind === 0) { // △
        ctx.moveTo(0, -sz * 0.65); ctx.lineTo(sz * 0.6, sz * 0.5); ctx.lineTo(-sz * 0.6, sz * 0.5); ctx.closePath();
      } else if (kind === 1) { // ○
        ctx.arc(0, 0, sz * 0.52, 0, Math.PI * 2);
      } else if (kind === 2) { // ✕
        const d = sz * 0.45;
        ctx.moveTo(-d, -d); ctx.lineTo(d, d); ctx.moveTo(d, -d); ctx.lineTo(-d, d);
      } else { // □
        const d = sz * 0.46;
        ctx.rect(-d, -d, d * 2, d * 2);
      }
      ctx.stroke();
      ctx.restore();
    };

    const loop = (t) => {
      if (!this.active || !document.body.contains(cv)) {
        if (this._bgResize === fit) { removeEventListener("resize", fit); this._bgResize = null; }
        return;
      }
      const dt = Math.min(0.05, (t - lastT) / 1000);
      lastT = t;
      this._bgSurge = Math.max(0, this._bgSurge - dt * 2.1);
      const surge = this._bgSurge;
      phase += dt * (1 + surge * 2.4);
      const sec = t / 1000, W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);

      if (era === "PS2") {
        const cx = W * 0.34, cy = H * 0.52;
        if (this.ps2Screen === "root") {
          orbs.forEach((o, idx) => {
            const a = o.ang + phase * 0.92;
            const rad = o.r * (1 + surge * 0.14);
            const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 0.56;
            // Световой след (хвост) сферы PS2
            for (let k = 1; k <= 3; k++) {
              const ta = a - k * 0.16;
              const tx = cx + Math.cos(ta) * rad, ty = cy + Math.sin(ta) * rad * 0.56;
              ctx.fillStyle = `rgba(110,190,255,${(0.24 - k * 0.06) * (1 + surge * 0.6)})`;
              ctx.beginPath(); ctx.arc(tx, ty, 6.5 - k, 0, Math.PI * 2); ctx.fill();
            }
            const g = ctx.createRadialGradient(x, y, 1, x, y, 22 + surge * 10);
            g.addColorStop(0, `rgba(210,240,255,${Math.min(1, 0.9 + surge * 0.2)})`);
            g.addColorStop(0.35, `rgba(100,185,255,${0.55 + surge * 0.25})`);
            g.addColorStop(1, "rgba(40,120,255,0)");
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(x, y, 22 + surge * 10, 0, Math.PI * 2); ctx.fill();
            if (idx === 0) {
              const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 85 + surge * 30);
              cg.addColorStop(0, `rgba(80,165,255,${0.18 + surge * 0.16})`);
              cg.addColorStop(1, "rgba(10,30,90,0)");
              ctx.fillStyle = cg;
              ctx.beginPath(); ctx.arc(cx, cy, 85 + surge * 30, 0, Math.PI * 2); ctx.fill();
            }
          });
        } else {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + phase * 0.16;
            const len = Math.max(W, H) * 0.42;
            ctx.strokeStyle = `rgba(124,200,255,${0.14 + surge * 0.12})`; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(W / 2 + Math.cos(a) * len, H / 2 + Math.sin(a) * len); ctx.stroke();
          }
        }
      } else if (era === "PS3") {
        // Реактивные шёлковые волны XMB + звёздная пыль
        for (let l = 0; l < 4; l++) {
          ctx.beginPath();
          const amp = (28 + l * 13) * (1 + surge * 0.55);
          for (let x = 0; x <= W; x += 22) {
            const y = H * (0.50 + l * 0.04) + Math.sin(x * 0.0046 + phase * 0.72 + l * 0.9) * amp
              + Math.cos(x * 0.0024 - phase * 0.38 + l) * (amp * 0.35);
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(218,195,255,${(0.18 - l * 0.032) * (1 + surge * 0.55)})`;
          ctx.lineWidth = 2.6 + (l === 0 ? 1.4 : 0);
          ctx.stroke();
        }
        stars.forEach(s => {
          const y = ((s.y - sec * s.sp + 10) % 1) * H;
          ctx.fillStyle = `rgba(255,255,255,${0.18 + 0.32 * Math.sin(sec * 2.4 + s.x * 16)})`;
          ctx.fillRect(s.x * W, y, s.s, s.s);
        });
      } else if (era === "PS4") {
        // Синий поток (Blue Flow) + дрейфующие символы PlayStation △ ○ ✕ □
        for (let l = 0; l < 4; l++) {
          ctx.beginPath();
          const amp = (32 + l * 14) * (1 + surge * 0.5);
          for (let x = 0; x <= W; x += 24) {
            const y = H * (0.48 + l * 0.05) + Math.sin(x * 0.0042 - phase * 0.65 + l * 0.85) * amp;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(130,210,255,${(0.20 - l * 0.035) * (1 + surge * 0.45)})`;
          ctx.lineWidth = 4 - l * 0.5;
          ctx.stroke();
        }
        symbols.forEach(sym => {
          const y = ((sym.y - sec * sym.sp + 10) % 1) * H;
          const x = sym.x * W + Math.sin(sec * 0.5 + sym.rot) * 18;
          const a = (0.09 + 0.06 * Math.sin(sec * 1.4 + sym.rot)) * (1 + surge * 0.6);
          drawSymbol(sym.kind, x, y, sym.sz, sym.rot + sec * sym.vr, a);
        });
      } else if (era === "PS5") {
        // Тёплая золотистая объёмная пыльца PS5
        stars.forEach(s => {
          const y = ((s.y - sec * s.sp + 10) % 1) * H;
          const x = s.x * W + Math.sin(sec * 0.6 + s.y * 10) * 12;
          const a = 0.22 + 0.36 * Math.sin(sec * 2.1 + s.x * 14);
          ctx.fillStyle = `rgba(242,195,90,${a.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x, y, s.s * 0.9, 0, Math.PI * 2); ctx.fill();
        });
      }
      this._bgRaf = requestAnimationFrame(loop);
    };
    this._bgRaf = requestAnimationFrame(loop);
  },
};
