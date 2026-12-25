// Страница изделия — одна для сайта (app.html) и лавки в браузере (me.html#app/<id>).
// Флагманский баннер, 4 факта (включая загрузки GitHub), трейлер, снимки с галереей, заметки разработчика,
// рекорды мира, полный функционал отзывов (удаление, жалоба, ответ/скрытие мастера, дозагрузка), история версий.
"use strict";

const AP_TX = {
  ru: { rec_t: "Рекорды мира", shot_alt: "Снимок экрана — нажмите, чтобы увеличить", m_endless: "Бесконечный", m_ascent: "Восхождение", m_campaign: "Кампания", m_daily: "Испытание дня", m_marathon: "Марафон недели",
        m_arcade: "Аркада", m_endurance: "Выносливость", m_circuit: "Турниры", m_challenge: "Испытания", m_sparring: "Спарринг",
        waves: ["волна", "волны", "волн"], wins: ["победа", "победы", "побед"], pts_s: "очк.", done_s: "испыт.",
        rec_empty: "Рекордов пока нет — будьте первым!", rec_more: "Играть и попасть в таблицу",
        rev_t: "Оценки и отзывы", rev_empty: "Отзывов пока нет.", rev_master: "Ответ мастера", rev_mine: "Ваша оценка",
        rev_ph: "Что понравилось, что поправить? (можно оставить пустым)", rev_send: "Сохранить отзыв", rev_saved: "Спасибо! Отзыв сохранён.",
        rev_del: "Удалить отзыв", rev_del_ok: "Отзыв удалён.", rev_del_sure: "Удалить ваш отзыв?",
        rev_report: "Пожаловаться", rev_reported: "Спасибо! Мастер посмотрит.", rev_reply: "Ответить", rev_edit_reply: "Изменить ответ",
        rev_reply_ph: "Ответ мастера (до 300 знаков)", rev_hide: "Скрыть", rev_hidden_me: "Ваш отзыв скрыт после жалоб.",
        rev_more: "Показать ещё отзывы", rev_need: "Оценить и написать отзыв можно с профилем лавки.", rev_login: "Войти или создать профиль",
        arch_t: "Все версии", arch_android: "Старая версия встанет только после удаления текущей: Android не даёт ставить версию ниже поверх новой. Данные игры на этом телефоне пропадут (рекорды и облачное сохранение останутся).",
        arch_other: "Скачать и поставить старую версию можно только на Android-телефоне. На iPhone и в браузере всегда открывается последняя версия.",
        dl_ver: "Скачать v{v}", sound_on: "Включить звук",
        d_normal: "Обычная", d_hard: "Трудная", d_easy: "Спокойная", d_label: "Сложность" },
  en: { rec_t: "World records", shot_alt: "Screenshot — press to enlarge", m_endless: "Endless", m_ascent: "Ascent", m_campaign: "Campaign", m_daily: "Daily challenge", m_marathon: "Weekly marathon",
        m_arcade: "Arcade", m_endurance: "Endurance", m_circuit: "Circuit", m_challenge: "Challenges", m_sparring: "Sparring",
        waves: ["wave", "waves", "waves"], wins: ["win", "wins", "wins"], pts_s: "pts", done_s: "done",
        rec_empty: "No records yet — be the first!", rec_more: "Play and get on the board",
        rev_t: "Ratings and reviews", rev_empty: "No reviews yet.", rev_master: "Master's answer", rev_mine: "Your rating",
        rev_ph: "What did you like, what to fix? (optional)", rev_send: "Save review", rev_saved: "Thanks! Your review is saved.",
        rev_del: "Delete review", rev_del_ok: "Review deleted.", rev_del_sure: "Delete your review?",
        rev_report: "Report", rev_reported: "Thanks! The master will take a look.", rev_reply: "Reply", rev_edit_reply: "Edit reply",
        rev_reply_ph: "Master's reply (up to 300 characters)", rev_hide: "Hide", rev_hidden_me: "Your review was hidden after reports.",
        rev_more: "Show more reviews", rev_need: "You need a shop profile to rate and review.", rev_login: "Sign in or create a profile",
        arch_t: "All versions", arch_android: "An older version installs only after removing the current one: Android doesn't allow installing a lower version on top. The game's data on this phone is lost (records and the cloud save stay).",
        arch_other: "Older versions can be downloaded and installed only on an Android phone. On iPhone and in the browser the latest version always opens.",
        dl_ver: "Download v{v}", sound_on: "Sound on",
        d_normal: "Normal", d_hard: "Hard", d_easy: "Relaxed", d_label: "Difficulty" },
};

const AppPage = {
  mode: "endless", diff: "normal", ratings: {}, _revLimit: 10,
  x(k, vars = {}) { let s = (AP_TX[Lavka.lang] || AP_TX.ru)[k]; for (const [a, b] of Object.entries(vars)) s = s.replace("{" + a + "}", b); return s; },
  pluralForm(n, key) {
    const f = this.x(key), d = n % 10, dd = n % 100;
    if (Lavka.lang === "en") return n + " " + (n === 1 ? f[0] : f[1]);
    return n + " " + (d === 1 && dd !== 11 ? f[0] : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? f[1] : f[2]);
  },
  waves(n) { return this.pluralForm(n, "waves"); },
  score(game, mode, n) {
    if (game === "super-ko-boxing-2" || ["arcade", "endurance", "circuit", "challenge", "sparring"].includes(mode)) {
      if (mode === "circuit") return `${n}/17`;
      if (mode === "endurance") return this.pluralForm(n, "wins");
      if (mode === "challenge") return `${n} ${this.x("done_s")}`;
      return `${n} ${this.x("pts_s")}`;
    }
    if (mode === "campaign") return `${n}/10`;
    if (mode === "marathon") return `${n}/30`;
    return this.waves(n);
  },
  periodic() { return this.mode === "daily" || this.mode === "marathon"; },
  when(iso) { return iso ? new Date(iso).toLocaleDateString(Lavka.lang === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; },
  av(a) { return `assets/av/${/^[a-z]+$/.test(a || "") ? a : "levsha"}.png`; },
  profile() { try { return JSON.parse(localStorage.getItem("lavka_profile") || "null"); } catch (e) { return null; } },
  catBadge(a) {
    const k = a.category === "ports" ? "cat_port" : a.category === "tools" ? "cat_tool" : "cat_game";
    return `<span class="badge${a.category === "ports" ? " new" : ""}">${Lavka.t(k)}</span>`;
  },
  shoes(n, size = 16) {
    return `<span class="shoes" role="img" aria-label="${n}/5">${[1, 2, 3, 4, 5].map(i =>
      Lavka.shoe.replace("<svg", `<svg width="${size}" height="${size}" class="${i <= Math.round(n) ? "on" : ""}"`)).join("")}</span>`;
  },
  changes(h) {
    const ch = (Lavka.lang === "en" && h.changes_en) || h.changes;
    if (ch && Object.keys(ch).length) {
      return `<div class="changes">${["added", "fixed", "changed"].filter(k => ch[k] && ch[k].length).map(k =>
        `<h3 class="h-${k}">${Lavka.t("h_" + k)}</h3><ul>${ch[k].map(x => `<li>${Lavka.esc(x)}</li>`).join("")}</ul>`).join("")}</div>`;
    }
    return `<p>${Lavka.esc(Lavka.L(h, "changelog"))}</p>`;
  },
  trailer(a) {
    return `<div class="trailer-box">${Lavka.video(a.trailer, a.poster)}
      <button class="sound" type="button" aria-label="${this.x("sound_on")}">🔇</button></div>`;
  },
  _dlStem(a) {
    const file = (a.apk || "").split("/").pop() || "";
    const m = file.match(/^(.+?)-\d+\.\d+.*\.apk$/i);
    return m ? m[1] : a.id;
  },

  async render(page, id, opts = {}) {
    this._revLimit = 10;
    const c = Lavka.catalog || await Lavka.loadCatalog(), a = c && c.apps.find(x => x.id === id);
    if (!a) { page.innerHTML = `<p class="empty">${Lavka.t("notfound")} <a href="${Lavka.esc(Lavka.safeUrl(opts.back || "./"))}">${Lavka.t("back")}</a></p>`; return; }
    if (!opts.inApp) document.title = Lavka.L(a, "name") + " — " + Lavka.t("brand");
    const hist = a.history || [], r = this.ratings[a.id], plat = Lavka.platform();
    const hasBoards = a.category === "games" || (a.modes && a.modes.length > 0);
    const modeList = (a.modes && a.modes.length) ? a.modes : ["endless", "campaign", "daily"];
    if (!modeList.includes(this.mode)) this.mode = modeList[0];
    const shots = Lavka.promoFor(a).length ? Lavka.promoFor(a) : (a.screenshots || []);
    const heroArt = Lavka.safeUrl(Lavka.coverFor(a) || (a.poster ? Lavka.thumb(a.poster) : "") || Lavka.thumb(shots[0] || ""));
    const devNotes = Lavka.L(a, "dev_notes");

    page.innerHTML = `
      ${opts.inApp ? "" : `<p style="margin:16px 0 8px"><a href="${Lavka.esc(Lavka.safeUrl(opts.back || "./#catalog"))}">${Lavka.t("back")}</a></p>`}
      <div class="detail-hero">
        ${heroArt ? `<div class="detail-art" style="background-image:url('${Lavka.esc(heroArt)}')"></div>` : '<div class="detail-art"></div>'}
        <div class="detail-bar">
          ${opts.inApp ? `<a class="glass-btn" href="#catalog" aria-label="${Lavka.t("back")}">‹</a>` : "<span></span>"}
          <button class="glass-btn" type="button" id="apShare" aria-label="${Lavka.t("share")}">📤</button>
        </div>
        <div class="detail-head">
          <img class="icon px" src="${Lavka.esc(Lavka.safeUrl(a.icon))}" alt="">
          <div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
              ${this.catBadge(a)}
              <span class="muted" style="font-size:13px">${Lavka.esc(a.developer === "Мастерская Левши" && Lavka.lang === "en" ? "Levsha's workshop" : (a.developer || ""))}</span>
            </div>
            <h1>${Lavka.esc(Lavka.L(a, "name"))}</h1>
            <p class="sub" style="margin:2px 0 0">${Lavka.esc(Lavka.L(a, "tagline"))}</p>
          </div>
        </div>
      </div>
      <div class="app-actions" style="margin:12px 0">${Lavka.appButtons(a, false)}</div>
      <div class="facts">
        <div id="factRating"><b>${r && r.count ? Lavka.ratingHtml(r) : "—"}</b><span>${r && r.count ? Lavka.t("reviews", { n: r.count }) : Lavka.t("f_rating")}</span></div>
        <div><b>${Lavka.fmtSize(a.size) || "—"}</b><span>${Lavka.t("f_size")}</span></div>
        <div id="factDl"><b>—</b><span>${Lavka.t("downloads_lbl")}</span></div>
        <div><b>${(() => { const ms = a.min_sdk || 24; return ms >= 29 ? "10+" : ms >= 28 ? "9+" : ms >= 26 ? "8+" : ms >= 24 ? "7+" : ms >= 23 ? "6+" : "5+"; })()}</b><span>${Lavka.t("f_android")}</span></div>
      </div>
      ${(a.lands || []).length ? `<section><h2>${Lavka.t("app_lands")}</h2><div class="lands" tabindex="0" role="region" aria-label="${Lavka.t("app_lands")}">${a.lands.map(l =>
        `<figure><img src="${Lavka.esc(Lavka.safeUrl(Lavka.liveOk() ? l.anim || l.still : l.still || l.anim))}" alt="${Lavka.esc(Lavka.L(l, "name"))}"
          loading="lazy" width="480" height="270"><figcaption>${Lavka.esc(Lavka.L(l, "name"))}</figcaption></figure>`).join("")}</div></section>` : ""}
      ${a.trailer ? `<section><h2>${Lavka.t("app_trailer")}</h2>${this.trailer(a)}</section>` : ""}
      <section><h2>${Lavka.t("app_shots")}</h2>
        <div class="shots">${shots.map(s => Lavka.shotImg(s, this.x("shot_alt"), 'tabindex="0" role="button"')).join("")}</div></section>
      ${hist.length ? `<section><h2>${Lavka.t("app_whatsnew")}</h2>
        <p class="muted">v${Lavka.esc(hist[0].version_name)} · ${Lavka.fmtDate(hist[0].date)}</p>${this.changes(hist[0])}</section>` : ""}
      <section><h2>${Lavka.t("app_about")}</h2><p>${Lavka.esc(Lavka.L(a, "description"))}</p></section>
      ${devNotes ? `<section><details class="panel devnotes"><summary><b>${Lavka.t("dev_notes")}</b></summary>
        <p style="margin:10px 0 0;white-space:pre-wrap">${Lavka.esc(devNotes)}</p></details></section>` : ""}
      ${hasBoards ? `<section class="recSec"><h2>${this.x("rec_t")}</h2>
        <div class="chips" style="margin:6px 0 12px">${modeList.map(m =>
          `<button class="chip" data-mode="${m}" aria-pressed="${m === this.mode}">${this.x("m_" + m) || m}</button>`).join("")}</div>
        ${(a.difficulties || []).length > 1 ? `<div class="chips diffs" role="group" aria-label="${this.x("d_label")}" style="margin:-4px 0 12px"${this.periodic() ? " hidden" : ""}>${a.difficulties.map(d =>
          `<button class="chip small" data-diff="${d}" aria-pressed="${d === this.diff}">${this.x("d_" + d)}</button>`).join("")}</div>` : ""}
        <div class="recbox"><div class="skel"></div></div></section>` : ""}
      <section class="revSec"><h2>${this.x("rev_t")}</h2><div class="revSum"></div><div class="revForm"></div><div class="rev"><div class="skel"></div></div></section>
      ${hist.length > 1 ? `<section><h2>${this.x("arch_t")} <span class="muted" style="font-size:16px">(${hist.length})</span></h2>
        <p class="muted small">${plat === "android" ? this.x("arch_android") : this.x("arch_other")}</p>${hist.slice(1).map(h => `
        <details class="ver"><summary>v${Lavka.esc(h.version_name)} <span class="muted" style="font-weight:600">${Lavka.fmtDate(h.date)}</span></summary>
          ${this.changes(h)}${h.approx ? `<p class="approx">${Lavka.t("approx")}</p>` : ""}
          ${plat === "android" && Lavka.safeUrl(h.apk) ? `<p><a class="btn small ghost" data-dl-app="${Lavka.esc(a.id)}" href="${Lavka.esc(Lavka.safeUrl(h.apk))}">${this.x("dl_ver", { v: Lavka.esc(h.version_name) })}</a></p>` : ""}</details>`).join("")}</section>` : ""}`;

    const shareBtn = page.querySelector("#apShare");
    if (shareBtn) shareBtn.onclick = () => {
      const url = location.origin + location.pathname.replace(/[^/]*$/, "") + "app.html?id=" + encodeURIComponent(a.id);
      const txt = Lavka.L(a, "name") + " — " + url;
      if (typeof App !== "undefined") App.share(txt, url);
      else if (navigator.share) navigator.share({ text: txt, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => Lavka.toast(Lavka.t("copied"))).catch(() => {});
    };

    for (const act of page.querySelectorAll(".app-actions a.btn")) {
      act.addEventListener("click", () => {
        if (typeof Prefs !== "undefined") Prefs.addRecent(a.id);
        if (typeof ShopAch !== "undefined") ShopAch.unlock("first_install");
        if (typeof Sfx !== "undefined") Sfx.pop();
      });
    }

    for (const b of page.querySelectorAll("[data-mode]")) b.onclick = () => {
      this.mode = b.dataset.mode; for (const x of page.querySelectorAll("[data-mode]")) x.setAttribute("aria-pressed", x === b);
      const dr = page.querySelector(".diffs"); if (dr) dr.hidden = this.periodic();
      this.records(page, a);
    };
    for (const b of page.querySelectorAll("[data-diff]")) b.onclick = () => {
      this.diff = b.dataset.diff; for (const x of page.querySelectorAll("[data-diff]")) x.setAttribute("aria-pressed", x === b); this.records(page, a);
    };
    const v = page.querySelector("video.trailer"), snd = page.querySelector(".sound");
    if (v && snd) snd.onclick = () => { v.muted = !v.muted; if (!v.muted) v.play().catch(() => {}); snd.textContent = v.muted ? "🔇" : "🔊"; };

    const fullShots = shots.map(s => s);
    const shotEls = [...page.querySelectorAll(".shots img")];
    shotEls.forEach((img, idx) => {
      img.onclick = () => Lavka.zoom(img.dataset.full || img.src, fullShots, idx);
      img.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); Lavka.zoom(img.dataset.full || img.src, fullShots, idx); } };
    });

    Lavka.lazyVideos(page);
    if (hasBoards) this.records(page, a);
    this.reviews(page, a, opts);
    if (!this.ratings[a.id]) Lavka.ratings().then(rt => {
      this.ratings = rt;
      if (rt[a.id]) {
        const f = page.querySelector("#factRating");
        if (f) f.innerHTML = `<b>${Lavka.ratingHtml(rt[a.id])}</b><span>${Lavka.t("reviews", { n: rt[a.id].count })}</span>`;
      }
    });
    Promise.all([Lavka.appDownloads(), Lavka.uniqueDownloads()]).then(([dls, uniq]) => {
      const stem = this._dlStem(a);
      const rawT = dls[stem] != null ? dls[stem] : dls[a.id];
      const uMap = uniq && uniq.apps ? uniq.apps : null;
      const uEntry = uMap ? (uMap[a.id] || uMap[stem]) : null;
      const u = uMap ? (uEntry ? uEntry.unique : 0) : null;
      const t = rawT != null && u != null ? Math.max(rawT, u) : rawT;
      const box = page.querySelector("#factDl");
      const b = box && box.querySelector("b"), sp = box && box.querySelector("span");
      if (!b || !sp) return;
      if (u != null && t != null) {
        b.textContent = `${u} / ${t}`;
        sp.textContent = Lavka.t("downloads_uniq_lbl");
        box.title = Lavka.t("downloads_tip", { u, t });
      } else if (u != null) {
        b.textContent = String(u);
        sp.textContent = Lavka.t("downloads_only_uniq");
      } else if (t != null) {
        b.textContent = String(t);
        sp.textContent = Lavka.t("downloads_lbl");
      }
    });
  },

  async records(page, a) {
    const box = page.querySelector(".recbox"); if (!box) return;
    try {
      const q = { p_game: a.id, p_mode: this.mode, p_period: "all", p_limit: 10 };
      if (this.diff !== "normal" && !this.periodic() && (a.difficulties || []).includes(this.diff)) q.p_difficulty = this.diff;
      const rows = await Lavka.rpc("leaderboard", q);
      const me = this.profile(), link = (pid) => (document.getElementById("app") ? "#player/" : "me.html#player/") + encodeURIComponent(pid);
      box.innerHTML = rows.length ? `<ol class="board">${rows.map(r => `<li class="${me && me.id === r.player_id ? "me" : ""}">
          <span class="pl p${r.place}">${r.place}</span><img class="px" src="${this.av(r.avatar)}" alt="" width="34" height="34">
          <a href="${link(r.player_id)}">${Lavka.esc(r.nick)}</a>
          <b>${((this.mode === "campaign" || this.mode === "marathon" || this.mode === "circuit") && r.won ? "🏆 " : "") + this.score(a.id, this.mode, r.waves)}</b></li>`).join("")}</ol>`
        : `<p class="muted">${this.x("rec_empty")}</p>`;
      const safeWeb = Lavka.safeUrl(a.web);
      if (safeWeb) box.insertAdjacentHTML("beforeend", `<p><a class="btn small" href="${Lavka.esc(safeWeb)}">${this.x("rec_more")}</a></p>`);
    } catch (e) { box.innerHTML = `<p class="muted">—</p>`; }
  },

  async reviews(page, a, opts) {
    const box = page.querySelector(".rev"), sum = page.querySelector(".revSum"), form = page.querySelector(".revForm");
    const me = this.profile();
    const isMaster = typeof App !== "undefined" && App.info && App.info.is_master;
    const pLink = (pid) => (document.getElementById("app") ? "#player/" : "me.html#player/") + encodeURIComponent(pid);

    try {
      const [s, list] = await Promise.all([
        Lavka.rpc("review_summary", { p_app: a.id }),
        Lavka.rpc("reviews_list", { p_app: a.id, p_limit: this._revLimit, p_offset: 0 }),
      ]);
      if (s && s.count) {
        const max = Math.max(...s.dist, 1);
        sum.innerHTML = `<div class="revsum"><div class="big">${String(s.avg).replace(".", Lavka.lang === "ru" ? "," : ".")}
            ${this.shoes(s.avg, 14)}<small>${Lavka.t("reviews", { n: s.count })}</small></div>
          <div class="bars">${[5, 4, 3, 2, 1].map(n => `<div><span>${n}</span><i style="width:${Math.round(s.dist[n - 1] / max * 100)}%"></i></div>`).join("")}</div></div>`;
      } else { sum.innerHTML = ""; }

      box.innerHTML = (list.length ? list.map(r => `<article class="panel review" data-rid="${r.id}">
          <header>
            <a href="${pLink(r.player_id)}"><img class="px" src="${this.av(r.avatar)}" alt="" width="36" height="36"></a>
            <div class="grow">
              <a href="${pLink(r.player_id)}" style="color:inherit;text-decoration:none"><b>${Lavka.esc(r.nick)}</b></a>
              ${r.is_master ? `<span class="badge new">${Lavka.lang === "en" ? "Master" : "Мастер"}</span>` : ""}
              ${this.shoes(r.rating, 14)}<small class="muted">${this.when(r.updated_at || r.created_at)}</small>
            </div>
            ${me && me.id !== r.player_id ? `<button class="btn small ghost" data-rep="${r.id}" style="padding:5px 10px;font-size:12px">${this.x("rev_report")}</button>` : ""}
          </header>
          ${r.body ? `<p>${Lavka.esc(r.body)}</p>` : ""}
          ${r.reply ? `<div class="reply"><b>👑 ${this.x("rev_master")}</b><p>${Lavka.esc(r.reply)}</p></div>` : ""}
          ${isMaster ? `<div class="btns" style="margin-top:8px">
            <button class="btn small ghost" data-mrep="${r.id}">${r.reply ? this.x("rev_edit_reply") : this.x("rev_reply")}</button>
            <button class="btn small ghost danger" data-mhide="${r.id}">${this.x("rev_hide")}</button>
          </div><div class="mreply-box" hidden></div>` : ""}
        </article>`).join("")
        : `<p class="muted">${this.x("rev_empty")}</p>`)
        + (list.length >= this._revLimit ? `<button class="btn ghost wide" id="revMore">${this.x("rev_more")}</button>` : "");

      for (const b of box.querySelectorAll("[data-rep]")) b.onclick = async () => {
        b.disabled = true;
        try {
          await Lavka.rpc("report_review", { p_id: me.id, p_code: me.code, p_review_id: +b.dataset.rep, p_reason: "user" });
          Lavka.toast(this.x("rev_reported"));
        } catch (err) { Lavka.toast(err.message); b.disabled = false; }
      };
      for (const b of box.querySelectorAll("[data-mhide]")) b.onclick = async () => {
        b.disabled = true;
        try {
          await Lavka.rpc("master_hide", { p_id: me.id, p_code: me.code, p_review_id: +b.dataset.mhide, p_hidden: true });
          this.ratings = await Lavka.ratings();
          this.reviews(page, a, opts);
        } catch (err) { Lavka.toast(err.message); b.disabled = false; }
      };
      for (const b of box.querySelectorAll("[data-mrep]")) b.onclick = () => {
        const art = b.closest("[data-rid]"), mbox = art.querySelector(".mreply-box");
        const curReply = (list.find(x => x.id === +b.dataset.mrep) || {}).reply || "";
        mbox.hidden = !mbox.hidden;
        if (!mbox.hidden && !mbox.innerHTML) {
          mbox.innerHTML = `<textarea class="inp mrText" maxlength="300" rows="2" placeholder="${this.x("rev_reply_ph")}">${Lavka.esc(curReply)}</textarea>
            <button class="btn small mrSend">${this.x("rev_send")}</button>`;
          mbox.querySelector(".mrSend").onclick = async (e) => {
            e.target.disabled = true;
            try {
              await Lavka.rpc("master_reply", { p_id: me.id, p_code: me.code, p_review_id: +b.dataset.mrep, p_reply: mbox.querySelector(".mrText").value });
              this.reviews(page, a, opts);
            } catch (err) { Lavka.toast(err.message); e.target.disabled = false; }
          };
        }
      };
      const moreBtn = box.querySelector("#revMore");
      if (moreBtn) moreBtn.onclick = () => { this._revLimit += 20; this.reviews(page, a, opts); };
    } catch (e) { box.innerHTML = `<p class="muted">—</p>`; }

    if (!me) { form.innerHTML = `<p class="muted">${this.x("rev_need")} <a href="${opts.inApp ? "#me" : "me.html#me"}">${this.x("rev_login")}</a></p>`; return; }
    let mine = null; try { mine = await Lavka.rpc("my_review", { p_id: me.id, p_app: a.id }); } catch (e) { /* нет */ }
    let rating = (mine && mine.rating) || 0;
    form.innerHTML = `<div class="panel"><b>${this.x("rev_mine")}</b> <span class="muted">· ${Lavka.esc(me.nick)}</span>
      ${mine && mine.hidden ? `<p class="muted small" style="color:var(--brick)">${this.x("rev_hidden_me")}</p>` : ""}
      <div class="rate" role="radiogroup">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-r="${n}" aria-label="${n}">${Lavka.shoe}</button>`).join("")}</div>
      <textarea class="rvBody" maxlength="600" rows="3" placeholder="${this.x("rev_ph")}">${Lavka.esc((mine && mine.body) || "")}</textarea>
      <div class="btns"><button class="btn small rvSend" type="button">${this.x("rev_send")}</button>
      ${mine ? `<button class="btn small ghost danger rvDel" type="button">${this.x("rev_del")}</button>` : ""}</div></div>`;
    const paint = () => form.querySelectorAll("[data-r]").forEach(b => b.classList.toggle("on", +b.dataset.r <= rating));
    form.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
      rating = +b.dataset.r;
      paint();
      if (typeof Sfx !== "undefined") Sfx.starNote(rating);
      form.querySelectorAll("[data-r]").forEach((el, idx) => {
        if (idx < rating) {
          setTimeout(() => {
            el.classList.remove("shoe-pop");
            void el.offsetWidth;
            el.classList.add("shoe-pop");
          }, idx * 42);
        }
      });
      if (typeof Effects !== "undefined" && Effects.burst) {
        const r = b.getBoundingClientRect();
        Effects.burst(r.left + r.width / 2, r.top + r.height / 2, 6 + rating * 2, rating >= 4);
      }
    });
    paint();
    form.querySelector(".rvSend").onclick = async (e) => {
      if (!rating) { Lavka.toast(this.x("rev_mine") + " — 1…5"); return; }
      e.target.disabled = true;
      try {
        await Lavka.rpc("upsert_review", { p_id: me.id, p_code: me.code, p_app: a.id, p_rating: rating, p_body: form.querySelector(".rvBody").value });
        Lavka.toast(this.x("rev_saved"));
        if (typeof ShopAch !== "undefined") ShopAch.unlock("social");
        this.ratings = await Lavka.ratings();
        this.render(page, a.id, opts);
      } catch (err) { Lavka.toast(err.message); e.target.disabled = false; }
    };
    const delBtn = form.querySelector(".rvDel");
    if (delBtn) delBtn.onclick = async (e) => {
      if (!confirm(this.x("rev_del_sure"))) return;
      e.target.disabled = true;
      try {
        await Lavka.rpc("delete_review", { p_id: me.id, p_code: me.code, p_app: a.id });
        Lavka.toast(this.x("rev_del_ok"));
        this.ratings = await Lavka.ratings();
        this.render(page, a.id, opts);
      } catch (err) { Lavka.toast(err.message); e.target.disabled = false; }
    };
  },
};
