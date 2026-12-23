// «Лавка Левши» в браузере — для iPhone (с экрана «Домой») и компьютера. Тот же сервер и профиль, что у лавки на Android:
// витрина, лента, друзья, группы, люди, профиль, уведомления, итоги недели. Работает поверх site.js (Lavka).
"use strict";

const W = {
  ru: {
    tab_home: "Главная", tab_feed: "Лента", tab_friends: "Друзья", tab_me: "Мои",
    hello: "Добрый день", hello_m: "Доброе утро", hello_e: "Добрый вечер", hello_n: "Доброй ночи",
    for_you: "Новое для вас", nothing_new: "Пока тихо. Позовите друзей — будет веселее!",
    catalog: "Каталог", all_apps: "Все изделия", open: "Открыть",
    add_home: "Добавьте лавку на экран «Домой» — она откроется как приложение и сможет присылать уведомления.", how: "Как",
    welcome_t: "Профиль в лавке", welcome_s: "Один профиль для лавки и игр — на Android, iPhone и компьютере.",
    perks: ["Рекорды в таблицах мира", "Отзывы, посты и подковки", "Друзья, группы и уведомления", "Вернуть всё по коду на любом телефоне"],
    create: "Создать профиль", restore: "Войти по коду", later: "Позже",
    nick: "Ник", nick_ph: "Как вас называть (3–16 знаков)", pick_av: "Аватар", code_ph: "Код восстановления, например ABCD-EFGH-JKMN",
    need_profile: "Для этого нужен профиль — это минута.", made: "Профиль готов! Запишите код восстановления — он в «Мои».",
    welcome_back: "С возвращением, {n}!",
    write_ph: "Что нового в мастерской?", post: "Опубликовать", more: "Показать ещё", empty_feed: "В ленте пока пусто.",
    rec_new: "Новый рекорд: ", waves: "{n} волн", place_world: "место №{p} в мире", place_day: "место №{p} за день",
    rated: "Оценил(а) «{a}»", release: "Новая подкова: «{a}»", version: "версия {v}", workshop: "Мастерская Левши", master: "Мастер",
    comments: "Обсуждение", comment_ph: "Ваш комментарий…", send: "Отправить", no_comments: "Комментариев пока нет — будьте первым.",
    report: "Пожаловаться", reported: "Спасибо! Мастер посмотрит.", del: "Удалить", deleted: "Удалено.", block: "Заблокировать",
    unblock: "Разблокировать", blocked: "Заблокирован(а): больше не увидите его(её) посты и заявки.", sure_del: "Удалить навсегда?",
    friends: "Друзья", groups: "Группы", people: "Люди", search_ph: "Найти по нику…", found: "Нашлось", none_found: "Никого с таким ником.",
    requests: "Заявки в друзья", accept: "Принять", decline: "Отклонить", outgoing: "Ждут ответа", cancel: "Отменить",
    add_friend: "В друзья", sent: "Заявка отправлена", is_friend: "Друг", remove_friend: "Убрать из друзей",
    no_friends: "Друзей пока нет. Найдите человека по нику выше или пошлите ссылку на лавку.", share_shop: "Поделиться лавкой",
    online: "в сети", playing: "играет в «{g}»", playing_min: "играет в «{g}» · {m}", seen: "заходил(а) {t}", best: "рекорд {n}",
    blocks: "Заблокированные", blocks_s: "Кого вы не хотите видеть", no_blocks: "Никого не заблокировали.",
    my_groups: "Мои группы", no_groups: "Вы пока ни в одной группе. Создайте свою — например, для учебной группы — и позовите друзей по коду.",
    g_create: "Создать группу", g_join: "По коду", g_name_ph: "Название (3–30 знаков)", g_about_ph: "О чём группа (можно пусто)",
    g_code_ph: "Код приглашения", members: "{n} участн.", g_online: "{n} в сети", owner: "хозяин",
    g_feed: "Лента", g_board: "Рекорды", g_members: "Участники", g_invite: "Приглашение", g_copy: "Скопировать ссылку", copied: "Скопировано!",
    g_share: "Позвать", g_reset: "Новый код", g_leave: "Выйти из группы", g_kick: "Исключить", g_edit: "Изменить", save: "Сохранить",
    g_post_ph: "Написать группе…", g_empty: "В группе пока тихо — напишите первым!", board_empty: "Рекордов пока нет.",
    g_invite_text: "Заходи в мою группу «{g}» в «Лавке Левши»: {u}", join_t: "Приглашение в группу", joined: "Вы в группе «{g}»!",
    people_s: "Все игроки мастерской. Скрыться можно в профиле.", people_me: "Показать меня здесь",
    people_empty: "Никого не нашлось.", sort_new: "Новые", sort_league: "По лиге", sort_active: "Недавно были",
    lg: { brick: "Кирпичная лига", bronze: "Бронзовая лига", silver: "Серебряная лига", gold: "Золотая лига", platinum: "Платиновая лига", master: "Лига мастеров" },
    hero_t: "Герой", arena_n: "Арена: боёв {g}, побед {w}", arena_0: "На арене ещё не бился(ась)", rating: "рейтинг {n}",
    showcase: "Витрина", showcase_s: "Нажмите на своё достижение ниже — оно встанет на витрину (до трёх).", showcase_e: "Витрина пока пуста.",
    recent: "Последние бои", recent_hid: "Игрок скрыл свои бои.", recent_e: "Пока ни одного боя.",
    rc_arena: "Арена: против {o}", rc_prologue: "Пролог: волна {n}", rc_ascent: "Восхождение: волна {n}", rc_trial: "Испытание: волна {n}",
    rc_arcade: "Аркада: {n} очк.", rc_endurance: "Выносливость: {s}", rc_circuit: "Турниры: {n}/17",
    rc_challenge: "Испытания: {n}", rc_sparring: "Спарринг: {n} очк.",
    bx_arcade: "Аркада", bx_endurance: "Выносливость", bx_circuit: "Турниры", bx_bouts: "боёв", bx_kos: "нокаутов", bx_lkos: "молниенос.",
    best_box: "Аркада: {n} очк.", cmp_box_arc: "Бокс · Аркада, очк.", cmp_box_end: "Бокс · Выносливость",
    g_brick: "Кирпичная башня", g_box: "Super K.O. Boxing 2",
    rc_battle: "Бой: волна {n}", rc_win: "победа", rc_play: "бой", stats_hid: "Игрок скрыл статистику.",
    wall: "Стена", wall_ph: "Пара слов игроку…", wall_e: "На стене пока пусто — напишите первым.", wall_closed: "Писать на этой стене нельзя — так решил хозяин.",
    wall_del: "Удалить запись?", compare: "Сравнить", cmp_t: "Вы и {n}", you: "Вы", cmp_pts: "очки", cmp_ach: "достижения",
    cmp_best: "Восхождение, волн", cmp_pro: "Пролог, волн", cmp_arena: "победы на арене",
    pr_stats: "Кто видит мою статистику", pr_battles: "Кто видит мои последние бои", pr_wall: "Кто может писать на моей стене",
    who: { all: "Все", friends: "Друзья", none: "Никто" },
    mp_t: "Все игроки", mp_s: "Ник, дата, платформа, активность — без кодов и личных данных", mp_guest: "гость", mp_hidden: "скрыт(а)",
    mp_merged: "объединён(а)", mp_runs: "забегов: {n}", mp_arena: "арена: {n}", mp_seen: "был(а) {t}", mp_n: "Всего: {n}",
    vis_t: "Вас видно в «Людях»", vis_s: "Ник, значок и герой видны в общем списке игроков. Код и личное не видит никто.",
    vis_hide: "Скрыть меня", vis_ok: "Пусть видят",
    reg_note: "Ваш ник, значок и герой будут видны в списке игроков. Скрыться можно в профиле в любой момент.",
    ach: { first_run: "Первый забег", first_win: "Первая победа", waves10: "10 волн", waves20: "20 волн", waves30: "30 волн", kills100: "Сотня врагов",
      kills1000: "Тысяча врагов", boss1: "Победитель босса", boss10: "Гроза боссов", daily1: "Испытатель", daily_top: "Лучший дня", top10: "Десятка лучших",
      champion: "Чемпион мира", reviewer: "Первый отзыв", critic: "Ценитель", writer: "Первый пост", talker: "Собеседник", popular: "Любимец публики",
      liked50: "50 подковок", veteran: "Старожил", friendly: "Душа компании", master: "Мастер мастерской",
      box_first_fight: "Первый бой", box_first_win: "Первая победа", box_circuit_champ: "Чемпион турниров",
      box_ko10: "Нокаутёр", box_ko50: "Железный кулак", box_lko1: "Молниеносный удар",
      box_lko10: "Король ринга", box_endurance5: "Стойкий боец", box_endurance10: "Железная выдержка",
      box_arcade25: "Аркадный мастер", box_top10: "В десятке", box_champion: "Чемпион Лавки" },
    st_online: "сейчас в лавке", st_reg: "профилей", st_dl: "скачиваний", st_dl_uniq: "уник. / всего", st_groups: "групп", since: "в мастерской с {d}",
    pf_android: "Android", pf_iphone: "iPhone", pf_web: "браузер",
    notes: "Уведомления", notes_empty: "Новых уведомлений нет.", n_reply: "Мастер ответил на ваш отзыв о «{a}»",
    n_req: "{n} зовёт вас в друзья", n_acc: "{n} теперь ваш друг", n_beat: "{n} побил(а) ваш рекорд!", n_rec: "Новый рекорд у {n}",
    n_group: "{n} — в группе «{g}»", n_comment: "{n} — в обсуждении", tap_answer: "Нажмите, чтобы ответить",
    me_profile: "Мой профиль", me_edit: "Изменить профиль", status_ph: "Статус (до 40 знаков)", about_ph: "О себе (до 200 знаков)",
    frame: "Рамка", frame_locked: "откроется: {h}", photo: "Своё фото", photo_s: "Все видят пиксельный значок, друзья — настоящее фото.",
    photo_pick: "Выбрать фото", photo_clear: "Убрать фото", photo_real: "Друзьям — настоящее фото", photo_save: "Поставить",
    week: "Итоги недели", week_s: "Забеги, рекорды, место среди друзей — и картинка для друзей",
    w_runs: "забегов", w_wins: "побед", w_best: "лучший результат", w_kills: "врагов", w_time: "в игре", w_likes: "подковок",
    w_friends: "друзей", w_new: "новых друзей", w_place: "место среди друзей", w_top: "Самый заядлый друг: {n} ({r} заб.)", w_share: "Поделиться картинкой",
    settings: "Настройки", privacy: "Приватность", pr_people: "Показывать меня в «Людях»", pr_presence: "Друзья видят «в сети» и «играет в…»",
    pr_requests: "Принимать заявки в друзья", pr_photo: "Друзья видят моё настоящее фото",
    push: "Уведомления на этом устройстве", push_on: "Включить уведомления", push_off: "Выключить", push_ok: "Уведомления включены.",
    push_ios: "На iPhone уведомления работают, когда лавка добавлена на экран «Домой» (iOS 16.4 и новее).",
    push_no: "Этот браузер не умеет уведомления.", push_denied: "Браузер не разрешил уведомления. Если лавка открыта внутри другого приложения (мессенджер, соцсеть), откройте её в самом браузере — Chrome, Яндекс Браузер или Safari. Если уже там — разрешите уведомления в настройках сайта (значок слева от адреса).",
    push_dismissed: "Вопрос закрылся без ответа. Нажмите ещё раз и выберите «Разрешить».",
    push_soon: "Уведомления включатся в ближайшем обновлении сервера.", quiet: "Тихие часы: ночью (23:00–8:00) не беспокоить",
    k_friend_request: "Заявки в друзья", k_friend_accept: "Заявку приняли", k_friend_record: "Рекорды друзей",
    k_group_post: "Посты в группах", k_comment: "Комментарии", k_reply: "Ответы мастера",
    code: "Код восстановления", code_s: "По нему профиль вернётся на любом телефоне. Никому не показывайте.", show: "Показать", copy: "Скопировать",
    rotate: "Сменить код", rotated: "Новый код: {c}. Старый больше не работает.", logout: "Выйти на этом устройстве",
    logout_s: "Профиль останется — войти снова можно по коду.", delete: "Удалить профиль навсегда",
    delete_s: "Удалятся рекорды, отзывы, посты, фото, друзья и группы. Вернуть будет нельзя. Впишите свой ник для подтверждения:",
    help: "Помощь", points: "{n} очк.", achievements: "Достижения", games: "Игры", runs: "забегов", report_avatar: "Пожаловаться на аватар",
    err_net: "Нет связи с сервером — попробуйте ещё раз.", back: "Назад", ago_now: "только что", ago_m: "{n} мин назад", ago_h: "{n} ч назад", ago_d: "{n} дн назад",
    min: "{n} мин", hour: "{h} ч {m} мин", frames: { "": "Без рамки", wood: "Дерево", bronze: "Бронза", silver: "Серебро", gold: "Золото", master: "Мастер" },
    tab_catalog: "Каталог", c_all: "Все", c_games: "Игры", c_ports: "Порты", c_tools: "Приложения", c_search: "Найти игру или приложение…", c_none: "Ничего не нашлось — попробуйте другое слово.",
    profile_t: "Профиль", profile_s: "Ник, фото, рамка, приватность, код восстановления", friends_s: "Найти по нику, позвать в группу",
    road_t: "Дорожная карта", road_s: "Что мастер делает дальше", road_tip: "Вот что мастер делает дальше. Порядок может поменяться — предлагайте идеи и поддерживайте чужие!",
    st_now: "В работе", st_soon: "Скоро", st_idea: "Идеи на подумать", st_done_r: "Уже сделано", done_ideas: "Сделано по вашим идеям", by_idea: "по идее {n}",
    about_t: "О лавке", about_s: "Что это и как всё устроено", help_s: "Ответы на частые вопросы", share_t: "Поделиться лавкой", share_s: "Ссылка и QR-код для друзей",
    privacy_t: "Конфиденциальность", privacy_s: "Что мы храним, а что — нет", site_t: "Сайт мастерской",
    moder_t: "Модерация", moder_s: "Жалобы, скрытые отзывы, посты, комментарии, фото",
    deaths_t: "Где умирают игроки", deaths_s: "На какой волне падает башня — по режимам", deaths_died: "пали", deaths_won: "победы",
    deaths_reached: "дошли", deaths_empty: "Забегов пока нет.", deaths_note: "Только законченные забеги игроков с профилем за 90 дней. Если игра закрылась сама — такой забег не считается смертью.",
    deaths_wave: "Волна", m_campaign: "Пролог", m_endless: "Восхождение", m_daily: "Испытание дня", moder_empty: "Жалоб нет — тишина и порядок.", hide: "Скрыть", unhide: "Вернуть",
    mk_review: "отзыв", mk_post: "пост", mk_comment: "комментарий", mk_avatar: "фото", reports_n: "жалоб: {n}", hidden_l: "скрыто",
    lang_t: "Язык", whatsnew: "Что подковано", game_week: "Игра недели", game_week_s: "Мастер советует", help_q: "Найти ответ…",
    about_text: "Мастер Левша, по сказу Лескова, подковал английскую стальную блоху — да так тонко, что без «мелкоскопа» и не разглядеть. В его честь названа мастерская: здесь делают игры и приложения, и каждое — с клеймом мастера. А в «Лавке Левши» их можно взять. Бесплатно, без рекламы и покупок. Один профиль — для лавки и всех игр, на Android, iPhone и компьютере.",
    about_pts: ["Пряники — игры мастерской", "Подкова — оценка и «нравится»", "Подковать — обновить изделие до новой версии", "Что подковано — список изменений в новой версии", "Клеймо — подпись мастерской: лавка ставит только файлы с ней"],
    console: "Консоль", console_s: "Полноэкранный режим в духе PlayStation (PS1–PS5)", console_open: "Запустить Консоль",
    console_era: "Эпоха консоли", console_layout: "Вид полок", console_accent: "Акцент", console_sfx: "Звуковой набор",
    console_dim: "Приглушать экран в простое", layout_xmb: "XMB", layout_shelf: "Полка",
    sfx_xmb: "XMB эпохи", sfx_lavka: "Лавка", acc_gold: "Золото", acc_crystal: "Кристалл", acc_ps5: "PS5", acc_switch: "Switch",
    theme_t: "Тема", theme_sys: "Система", theme_light: "Сливочная", theme_dark: "Шоколадная",
    pal_t: "Палитра мастерской", pal_classic: "Классика", pal_obsidian: "Обсидиан", pal_pryanik: "Пряник", pal_kremlin: "Кремль", pal_forest: "Застава",
    replay_intro: "Посмотреть заставку",
    appear_t: "Вид и удобство", large_text: "Крупный шрифт", high_contrast: "Высокий контраст",
    reduce_motion: "Меньше анимации", seasonal: "Сезонные украшения",
    sound_vib_t: "Звук и отклик", sound_t: "Звук нажатий", vib_t: "Вибрация", replay_onb: "Повторить обучение",
    cache_t: "Кэш и офлайн", clear_cache: "Очистить кэш аватаров и игр", cache_cleared: "Кэш очищен.",
    sort_new: "Новые", sort_rating: "Оценка", sort_name: "А–Я", search_t: "Поиск",
    cat_shelf_new: "Новое в мастерской", cat_shelf_upd: "Недавно подковано", soon_t: "Скоро в лавке",
    play_btn: "Играть", get_btn: "Скачать", details_btn: "Подробнее",
    shop_ach: "Подковы лавки", shop_ach_sub: "Открыто {x} из {n}",
    tab_overview: "Обзор", tab_games: "Игры", tab_trophies: "Трофеи", tab_posts: "Посты",
    lvl: "УР.", trophies: "трофеев", playtime_total: "в играх", games_cnt: "игр", elo_lbl: "рейтинг",
    fav_game: "Любимая игра", trophies_total: "Всего трофеев", no_feed_posts: "Игрок пока ничего не публиковал.",
    master_hide_pl: "Скрыть игрока", master_show_pl: "Показать игрока", master_hide_post: "Скрыть (мастер)",
    games_in_prof: "Игры в профиле", open_showcase: "Открыть витрину и достижения",
    friends_board: "Рекорды друзей", secret_clue: "Ещё чуть-чуть… 🔍", for_you_ok: "Понятно",
    share_qr_s: "Покажите этот код другу — он наведёт камеру и откроет лавку.", share_dl_card: "Скачать карточку с кодом",
    feed_all_done: "Лента просмотрена до конца.",
  },
  en: {
    tab_home: "Home", tab_feed: "Feed", tab_friends: "Friends", tab_me: "Library",
    hello: "Good afternoon", hello_m: "Good morning", hello_e: "Good evening", hello_n: "Good night",
    for_you: "New for you", nothing_new: "It's quiet so far. Invite your friends — it's more fun together!",
    catalog: "Catalog", all_apps: "All items", open: "Open",
    add_home: "Add the shop to your Home Screen — it opens like an app and can send notifications.", how: "How",
    welcome_t: "Your shop profile", welcome_s: "One profile for the shop and the games — on Android, iPhone and computer.",
    perks: ["World leaderboards", "Reviews, posts and horseshoes", "Friends, groups and notifications", "Restore everything with a code on any phone"],
    create: "Create a profile", restore: "Sign in with a code", later: "Later",
    nick: "Nickname", nick_ph: "What should we call you (3–16 characters)", pick_av: "Avatar", code_ph: "Recovery code, e.g. ABCD-EFGH-JKMN",
    need_profile: "You need a profile for this — it takes a minute.", made: "Your profile is ready! Write down the recovery code — it's in Library.",
    welcome_back: "Welcome back, {n}!",
    write_ph: "What's new in the workshop?", post: "Post", more: "Show more", empty_feed: "The feed is empty so far.",
    rec_new: "New record: ", waves: "{n} waves", place_world: "#{p} worldwide", place_day: "#{p} today",
    rated: "Rated “{a}”", release: "New release: “{a}”", version: "version {v}", workshop: "Levsha's workshop", master: "Master",
    comments: "Discussion", comment_ph: "Your comment…", send: "Send", no_comments: "No comments yet — be the first.",
    report: "Report", reported: "Thanks! The master will take a look.", del: "Delete", deleted: "Deleted.", block: "Block",
    unblock: "Unblock", blocked: "Blocked: you won't see their posts and requests any more.", sure_del: "Delete forever?",
    friends: "Friends", groups: "Groups", people: "People", search_ph: "Find by nickname…", found: "Found", none_found: "Nobody with that nickname.",
    requests: "Friend requests", accept: "Accept", decline: "Decline", outgoing: "Waiting for an answer", cancel: "Cancel",
    add_friend: "Add friend", sent: "Request sent", is_friend: "Friend", remove_friend: "Remove friend",
    no_friends: "No friends yet. Find someone by nickname above or send them a link to the shop.", share_shop: "Share the shop",
    online: "online", playing: "playing “{g}”", playing_min: "playing “{g}” · {m}", seen: "seen {t}", best: "best {n}",
    blocks: "Blocked", blocks_s: "People you don't want to see", no_blocks: "You haven't blocked anyone.",
    my_groups: "My groups", no_groups: "You're not in any group yet. Create one — say, for your class — and invite friends with a code.",
    g_create: "Create a group", g_join: "By code", g_name_ph: "Name (3–30 characters)", g_about_ph: "What's the group about (optional)",
    g_code_ph: "Invite code", members: "{n} members", g_online: "{n} online", owner: "owner",
    g_feed: "Feed", g_board: "Records", g_members: "Members", g_invite: "Invitation", g_copy: "Copy the link", copied: "Copied!",
    g_share: "Invite", g_reset: "New code", g_leave: "Leave the group", g_kick: "Remove", g_edit: "Edit", save: "Save",
    g_post_ph: "Write to the group…", g_empty: "It's quiet here — write first!", board_empty: "No records yet.",
    g_invite_text: "Join my group “{g}” in Levsha's Shop: {u}", join_t: "Group invitation", joined: "You're in “{g}”!",
    people_s: "Every player in the workshop. You can hide in your profile.", people_me: "Show me here",
    people_empty: "Nobody found.", sort_new: "New", sort_league: "By league", sort_active: "Recently active",
    lg: { brick: "Brick league", bronze: "Bronze league", silver: "Silver league", gold: "Gold league", platinum: "Platinum league", master: "Masters league" },
    hero_t: "Hero", arena_n: "Arena: {g} battles, {w} wins", arena_0: "No arena battles yet", rating: "rating {n}",
    showcase: "Showcase", showcase_s: "Tap one of your achievements below to put it on the showcase (up to three).", showcase_e: "The showcase is empty.",
    recent: "Recent battles", recent_hid: "This player hides their battles.", recent_e: "No battles yet.",
    rc_arena: "Arena: vs {o}", rc_prologue: "Prologue: wave {n}", rc_ascent: "Ascent: wave {n}", rc_trial: "Challenge: wave {n}",
    rc_arcade: "Arcade: {n} pts", rc_endurance: "Endurance: {s}", rc_circuit: "Circuit: {n}/17",
    rc_challenge: "Challenges: {n}", rc_sparring: "Sparring: {n} pts",
    bx_arcade: "Arcade", bx_endurance: "Endurance", bx_circuit: "Circuit", bx_bouts: "bouts", bx_kos: "KOs", bx_lkos: "flash KOs",
    best_box: "Arcade: {n} pts", cmp_box_arc: "Boxing · Arcade, pts", cmp_box_end: "Boxing · Endurance",
    g_brick: "Brick Tower", g_box: "Super K.O. Boxing 2",
    rc_battle: "Battle: wave {n}", rc_win: "win", rc_play: "played", stats_hid: "This player hides their stats.",
    wall: "Wall", wall_ph: "A few words for the player…", wall_e: "The wall is empty — be the first to write.", wall_closed: "You can't write on this wall — the owner decided so.",
    wall_del: "Delete this note?", compare: "Compare", cmp_t: "You and {n}", you: "You", cmp_pts: "points", cmp_ach: "achievements",
    cmp_best: "Ascent, waves", cmp_pro: "Prologue, waves", cmp_arena: "arena wins",
    pr_stats: "Who sees my stats", pr_battles: "Who sees my recent battles", pr_wall: "Who can write on my wall",
    who: { all: "Everyone", friends: "Friends", none: "Nobody" },
    mp_t: "All players", mp_s: "Nick, date, platform, activity — no codes or personal data", mp_guest: "guest", mp_hidden: "hidden",
    mp_merged: "merged", mp_runs: "runs: {n}", mp_arena: "arena: {n}", mp_seen: "seen {t}", mp_n: "Total: {n}",
    vis_t: "You're visible in People", vis_s: "Your nick, badge and hero are in the player list. Nobody sees your code or personal data.",
    vis_hide: "Hide me", vis_ok: "Let them see",
    reg_note: "Your nick, badge and hero will be visible in the player list. You can hide any time in your profile.",
    ach: { first_run: "First run", first_win: "First win", waves10: "10 waves", waves20: "20 waves", waves30: "30 waves", kills100: "A hundred enemies",
      kills1000: "A thousand enemies", boss1: "Boss slayer", boss10: "Boss terror", daily1: "Challenger", daily_top: "Best of the day", top10: "Top ten",
      champion: "World champion", reviewer: "First review", critic: "Connoisseur", writer: "First post", talker: "Conversationalist", popular: "Crowd favourite",
      liked50: "50 likes", veteran: "Old-timer", friendly: "Life of the party", master: "Workshop master",
      box_first_fight: "First bout", box_first_win: "First victory", box_circuit_champ: "Circuit champion",
      box_ko10: "Knockout artist", box_ko50: "Iron fist", box_lko1: "Lightning strike",
      box_lko10: "King of the ring", box_endurance5: "Iron chin", box_endurance10: "Unbreakable",
      box_arcade25: "Arcade master", box_top10: "Top 10 contender", box_champion: "Lavka champion" },
    st_online: "in the shop now", st_reg: "profiles", st_dl: "downloads", st_dl_uniq: "unique / total", st_groups: "groups", since: "in the workshop since {d}",
    pf_android: "Android", pf_iphone: "iPhone", pf_web: "browser",
    notes: "Notifications", notes_empty: "No new notifications.", n_reply: "The master replied to your review of “{a}”",
    n_req: "{n} sent you a friend request", n_acc: "{n} is now your friend", n_beat: "{n} beat your record!", n_rec: "New record by {n}",
    n_group: "{n} — in “{g}”", n_comment: "{n} — in a discussion", tap_answer: "Tap to answer",
    me_profile: "My profile", me_edit: "Edit profile", status_ph: "Status (up to 40 characters)", about_ph: "About me (up to 200 characters)",
    frame: "Frame", frame_locked: "unlocks: {h}", photo: "Your photo", photo_s: "Everyone sees a pixel icon, friends see the real photo.",
    photo_pick: "Choose a photo", photo_clear: "Remove the photo", photo_real: "Friends see the real photo", photo_save: "Set",
    week: "Weekly summary", week_s: "Runs, records, your place among friends — and a picture to share",
    w_runs: "runs", w_wins: "wins", w_best: "best result", w_kills: "enemies", w_time: "played", w_likes: "horseshoes",
    w_friends: "friends", w_new: "new friends", w_place: "place among friends", w_top: "Keenest friend: {n} ({r} runs)", w_share: "Share the picture",
    settings: "Settings", privacy: "Privacy", pr_people: "Show me in People", pr_presence: "Friends see “online” and “playing…”",
    pr_requests: "Accept friend requests", pr_photo: "Friends see my real photo",
    push: "Notifications on this device", push_on: "Turn on notifications", push_off: "Turn off", push_ok: "Notifications are on.",
    push_ios: "On iPhone, notifications work when the shop is added to the Home Screen (iOS 16.4 or newer).",
    push_no: "This browser can't show notifications.", push_denied: "The browser didn't allow notifications. If the shop is open inside another app (a messenger or a social app), open it in the browser itself — Chrome, Safari and so on. If you're already there, allow notifications in the site settings (the icon left of the address).",
    push_dismissed: "The question closed without an answer. Tap again and choose “Allow”.",
    push_soon: "Notifications will turn on with the next server update.", quiet: "Quiet hours: don't disturb at night (23:00–8:00 Moscow)",
    k_friend_request: "Friend requests", k_friend_accept: "Request accepted", k_friend_record: "Friends' records",
    k_group_post: "Group posts", k_comment: "Comments", k_reply: "Master's replies",
    code: "Recovery code", code_s: "It brings your profile back on any phone. Don't show it to anyone.", show: "Show", copy: "Copy",
    rotate: "Change the code", rotated: "New code: {c}. The old one no longer works.", logout: "Sign out on this device",
    logout_s: "Your profile stays — sign back in with the code.", delete: "Delete the profile forever",
    delete_s: "Records, reviews, posts, photo, friends and groups will be deleted for good. Type your nickname to confirm:",
    help: "Help", points: "{n} pts", achievements: "Achievements", games: "Games", runs: "runs", report_avatar: "Report the avatar",
    err_net: "No connection to the server — please try again.", back: "Back", ago_now: "just now", ago_m: "{n} min ago", ago_h: "{n} h ago", ago_d: "{n} d ago",
    min: "{n} min", hour: "{h} h {m} min", frames: { "": "No frame", wood: "Wood", bronze: "Bronze", silver: "Silver", gold: "Gold", master: "Master" },
    tab_catalog: "Catalog", c_all: "All", c_games: "Games", c_ports: "Ports", c_tools: "Apps", c_search: "Find a game or an app…", c_none: "Nothing found — try another word.",
    profile_t: "Profile", profile_s: "Nickname, photo, frame, privacy, recovery code", friends_s: "Find by nickname, invite to a group",
    road_t: "Roadmap", road_s: "What the master does next", road_tip: "Here's what the master is working on. Order may change — suggest ideas and support others!",
    st_now: "In progress", st_soon: "Coming soon", st_idea: "Ideas being considered", st_done_r: "Done", done_ideas: "Done thanks to your ideas", by_idea: "idea by {n}",
    about_t: "About the shop", about_s: "What it is and how it works", help_s: "Answers to common questions", share_t: "Share the shop", share_s: "Link and QR code for friends",
    privacy_t: "Privacy", privacy_s: "What we store and what we don't", site_t: "Workshop website",
    moder_t: "Moderation", moder_s: "Reports, hidden reviews, posts, comments, photos",
    deaths_t: "Where players die", deaths_s: "Which wave the tower falls on — by mode", deaths_died: "fell", deaths_won: "wins",
    deaths_reached: "reached", deaths_empty: "No runs yet.", deaths_note: "Finished runs of players with a profile over 90 days. If the game closed by itself, the run isn't counted as a death.",
    deaths_wave: "Wave", m_campaign: "Prologue", m_endless: "Ascent", m_daily: "Daily challenge", moder_empty: "No reports — all calm.", hide: "Hide", unhide: "Restore",
    mk_review: "review", mk_post: "post", mk_comment: "comment", mk_avatar: "photo", reports_n: "reports: {n}", hidden_l: "hidden",
    lang_t: "Language", whatsnew: "What's new", game_week: "Game of the week", game_week_s: "The master recommends", help_q: "Find an answer…",
    about_text: "In Leskov's tale, the craftsman Levsha shod a tiny steel flea — so finely you need a microscope to see it. The workshop is named after him: it makes games and apps, each with the master's seal. Levsha's Shop is where you get them. Free, no ads, no purchases. One profile for the shop and all games, on Android, iPhone and computers.",
    about_pts: ["Gingerbread — the workshop's games", "Horseshoe — a rating and a “like”", "Shoe (update) — update an app to a new version", "What's new — list of changes", "Seal — the workshop's signature: the shop installs only signed files"],
    console: "Console", console_s: "Fullscreen PlayStation-era mode (PS1–PS5)", console_open: "Launch Console",
    console_era: "Console era", console_layout: "Layout", console_accent: "Accent", console_sfx: "Sound pack",
    console_dim: "OLED idle dimmer", layout_xmb: "XMB", layout_shelf: "Shelf",
    sfx_xmb: "Era XMB", sfx_lavka: "Shop", acc_gold: "Gold", acc_crystal: "Crystal", acc_ps5: "PS5", acc_switch: "Switch",
    theme_t: "Theme", theme_sys: "System", theme_light: "Light", theme_dark: "Dark",
    pal_t: "Workshop palette", pal_classic: "Classic", pal_obsidian: "Obsidian", pal_pryanik: "Pryanik", pal_kremlin: "Kremlin", pal_forest: "Forest",
    replay_intro: "Preview intro",
    appear_t: "Appearance & ease", large_text: "Large text", high_contrast: "High contrast",
    reduce_motion: "Reduce motion", seasonal: "Seasonal decorations",
    sound_vib_t: "Sound & haptics", sound_t: "Sound effects", vib_t: "Vibration", replay_onb: "Replay onboarding",
    cache_t: "Cache & offline", clear_cache: "Clear avatar & game cache", cache_cleared: "Cache cleared.",
    sort_new: "New", sort_rating: "Rating", sort_name: "A–Z", search_t: "Search",
    cat_shelf_new: "New in the workshop", cat_shelf_upd: "Recently updated", soon_t: "Coming soon",
    play_btn: "Play", get_btn: "Download", details_btn: "Details",
    shop_ach: "Shop horseshoes", shop_ach_sub: "Unlocked {x} of {n}",
    tab_overview: "Overview", tab_games: "Games", tab_trophies: "Trophies", tab_posts: "Posts",
    lvl: "LVL", trophies: "trophies", playtime_total: "played", games_cnt: "games", elo_lbl: "rating",
    fav_game: "Favourite game", trophies_total: "Total trophies", no_feed_posts: "No posts from this player yet.",
    master_hide_pl: "Hide player", master_show_pl: "Unhide player", master_hide_post: "Hide (master)",
    games_in_prof: "Games in profile", open_showcase: "Open showcase & achievements",
    friends_board: "Friends leaderboard", secret_clue: "Almost there… 🔍", for_you_ok: "Got it",
    share_qr_s: "Show this code to a friend — their camera opens the shop.", share_dl_card: "Download the code card",
    feed_all_done: "You've reached the end of the feed.",
  },
};
const AVATARS = ["levsha", "shooter", "enemy", "tower", "flea", "lens", "horseshoe", "samovar", "pryanik", "shop"];
const FRAMES = ["", "wood", "bronze", "silver", "gold", "master"];
const FRAME_HINT = { bronze: [10], silver: [40], gold: [120], master: ["master"] };
const KINDS = ["friend_request", "friend_accept", "friend_record", "group_post", "comment", "reply", "idea_status"];
const RANKS_EN = { "Новичок": "Novice", "Подмастерье": "Apprentice", "Мастеровой": "Craftsman", "Умелец": "Expert", "Левша": "Levsha" };
const PALETTE = [0x1c0e0e, 0x5a1430, 0x8e1a26, 0xc3271b, 0xe5502f, 0xf98a5a, 0x4a1f12, 0x874013, 0xc47216, 0xeba92a, 0xffdc6e,
  0xfffbe2, 0x3b1b14, 0x6b3015, 0xa1561f, 0xcd8340, 0xeab26c, 0xfff7e8, 0xf3dfba, 0xd3b48a, 0xa88a68, 0x20243a, 0x3d4663, 0x6b7898,
  0xaab6cf, 0xeef3fb, 0x7a3a2c, 0xc47a52, 0xefba8c, 0x141a3a, 0x1f2a5c, 0x2f4590, 0x5677cf, 0x8fb0f0, 0xffffff, 0xd4dbea, 0x9aa6c4,
  0x2a1410, 0x43201a, 0x6a3424, 0x15452e, 0x237841, 0x4fae4c, 0x9ad66a];

const $ = (id) => document.getElementById(id);
const esc = (s) => Lavka.esc(s);
function w(key, vars = {}) {
  let s = (W[Lavka.lang] || W.ru)[key] ?? W.ru[key] ?? key;
  if (typeof s === "string") for (const [k, v] of Object.entries(vars)) s = s.split("{" + k + "}").join(v);
  return s;
}
/** 1 волна, 2 волны, 5 волн (по-английски: 1 wave, 2 waves). */
function plural(n, forms) {
  n = Math.abs(+n || 0);
  if (Lavka.lang === "en") return n === 1 ? forms[3] : forms[4];
  const d = n % 10, dd = n % 100;
  return d === 1 && dd !== 11 ? forms[0] : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? forms[1] : forms[2];
}
const wavesTxt = (n) => n + " " + plural(n, ["волна", "волны", "волн", "wave", "waves"]);
const winsTxt = (n) => n + " " + plural(n, ["победа", "победы", "побед", "win", "wins"]);
const ptsTxt = (n) => `${n} ${Lavka.lang === "en" ? "pts" : "очк."}`;
function scoreTxt(game, mode, n) {
  if (game === "super-ko-boxing-2" || ["arcade", "endurance", "circuit", "challenge", "sparring"].includes(mode)) {
    if (mode === "circuit") return `${n}/17`;
    if (mode === "endurance") return winsTxt(n);
    if (mode === "challenge") return `${n} ${Lavka.lang === "en" ? "done" : "испыт."}`;
    return ptsTxt(n);
  }
  if (mode === "campaign") return `${n}/10`;
  if (mode === "marathon") return `${n}/30`;
  return wavesTxt(n);
}
const rank = (r) => (Lavka.lang === "en" && RANKS_EN[r]) || r || "";

const App = {
  me: null,          // { id, code, nick, avatar }
  info: null,        // ответ me(): статус, рамка, приватность…
  cat: null, posts: new Map(), pixels: new Map(), pending: null,

  // ---------- сервер ----------
  async rpc(fn, body = {}) {
    let r;
    try {
      r = await fetch(API + fn, { method: "POST", body: JSON.stringify(body), headers: { apikey: API_KEY, "Content-Type": "application/json" } });
    } catch (e) { throw new Error(w("err_net")); }
    const text = await r.text();
    let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { /* пусто */ }
    if (!r.ok) {
      if (data && data.code === "28000") { this.signOut(true); }
      throw new Error((data && data.message) || w("err_net"));
    }
    return data;
  },
  auth(extra = {}) { return { p_id: this.me.id, p_code: this.me.code, ...extra }; },
  save() { Lavka.store("lavka_profile", this.me ? JSON.stringify(this.me) : ""); },
  load() { try { this.me = JSON.parse(Lavka.store("lavka_profile") || "null"); } catch (e) { this.me = null; } },
  signOut(silent) {
    this.me = null; this.info = null; this.save();
    if (!silent) location.hash = "#me";
  },
  async refreshMe() {
    if (!this.me) return;
    try {
      this.info = await this.rpc("me", this.auth());
      Object.assign(this.me, { nick: this.info.nick, avatar: this.info.avatar, photo_ver: this.info.photo_ver }); this.save();
    } catch (e) { /* без сети — работаем с сохранённым */ }
  },

  // ---------- мелочи интерфейса ----------
  toast(text) { Lavka.toast(text); },
  ago(iso) {
    if (!iso) return "";
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return w("ago_now");
    if (s < 3600) return w("ago_m", { n: Math.floor(s / 60) });
    if (s < 86400) return w("ago_h", { n: Math.floor(s / 3600) });
    if (s < 86400 * 30) return w("ago_d", { n: Math.floor(s / 86400) });
    return new Date(iso).toLocaleDateString(Lavka.lang === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  },
  dur(sec) {
    const m = Math.max(1, Math.floor(sec / 60));
    return m < 60 ? w("min", { n: m }) : w("hour", { h: Math.floor(m / 60), m: m % 60 });
  },
  gameName(id) { const a = this.cat && this.cat.apps.find(x => x.id === id); return a ? Lavka.L(a, "name") : id; },
  presence(o) {
    if (o.playing) {
      const g = this.gameName(o.playing);
      return o.playing_since ? w("playing_min", { g, m: this.dur((Date.now() - new Date(o.playing_since)) / 1000) }) : w("playing", { g });
    }
    if (o.online) return w("online");
    if (o.last_seen) return w("seen", { t: this.ago(o.last_seen) });
    return "";
  },
  /** Аватар: своё пиксельное фото или значок из набора; в рамке; с зелёной точкой «в сети». */
  av(o, size = 44, extra = "") {
    const id = o.player_id || o.id;
    const px = id && o.photo_ver ? this.pixels.get(id + "_" + o.photo_ver) : null;
    if (id && o.photo_ver && !px) this.wantPixels(id, o.photo_ver);
    const src = px || `assets/av/${AVATARS.includes(o.avatar) ? o.avatar : "levsha"}.png`;
    return `<span class="av f-${esc(o.frame || "")} ${extra}" style="--s:${size}px" data-av="${esc(id || "")}_${o.photo_ver || 0}">
      <img class="px" src="${src}" alt="" loading="lazy">${o.online ? '<i class="dot"></i>' : ""}</span>`;
  },
  /** Пиксельный двойник героя (assets/look.js); без файла облика — пусто. */
  hero(look, size = 40, cls = "") { return typeof HeroLook === "object" ? HeroLook.img(look, size, cls) : ""; },
  heroFill(root) { if (typeof HeroLook === "object") HeroLook.fill(root || document); },
  league(k) { k = k || "brick"; return `<span class="lg lg-${esc(k)}">${esc(w("lg")[k] || w("lg").brick)}</span>`; },
  achName(k) { return w("ach")[k] || k; },
  _want: new Set(), _wantTimer: 0,
  wantPixels(id, ver) {
    const key = id + "_" + ver;
    const cached = Lavka.store("px_" + key);
    if (cached) { this.pixels.set(key, cached); return; }
    this._want.add(id);
    clearTimeout(this._wantTimer);
    this._wantTimer = setTimeout(async () => {
      const ids = [...this._want]; this._want.clear();
      try {
        const rows = await this.rpc("avatars_pixels", { p_players: ids });
        for (const r of rows || []) {
          const uri = Lavka.safeDataImg("image/png", r.pixel);
          if (!uri) continue;
          const k = r.player_id + "_" + r.ver;
          this.pixels.set(k, uri); Lavka.store("px_" + k, uri);
          for (const el of document.querySelectorAll(`[data-av="${k}"] img`)) el.src = uri;
        }
      } catch (e) { /* значки из набора остаются */ }
    }, 60);
  },
  needProfile() {
    if (this.me) return false;
    this.toast(w("need_profile")); location.hash = "#me"; return true;
  },
  busy(btn, on) { if (btn) { btn.disabled = on; btn.classList.toggle("off", on); } },
  async act(btn, fn) {
    this.busy(btn, true);
    try { return await fn(); } catch (e) { this.toast(e.message); } finally { this.busy(btn, false); }
  },
  copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => this.toast(w("copied")))
      .catch(() => prompt("", text));
  },
  share(text, url) {
    if (navigator.share) navigator.share({ text, url }).catch(() => {});
    else this.copy(text);
  },
  site() { return location.href.replace(/[^/]*([?#].*)?$/, ""); },

  // ---------- навигация ----------
  route() {
    if (typeof Prefs !== "undefined" && Prefs.get().consoleMode && typeof ConsoleOS === "object") {
      ConsoleOS.enter();
      return;
    }
    const h = decodeURIComponent(location.hash.slice(1)) || document.body.dataset.start || "home";
    const [view, arg] = h.split("/");
    const tab = { home: "home", catalog: "catalog", app: "catalog", search: "catalog", feed: "feed", post: "feed" }[view] || (view === "home" ? "home" : "me");
    for (const b of document.querySelectorAll(".tabbar a")) b.toggleAttribute("aria-current", b.dataset.tab === tab);
    if (typeof Effects !== "undefined" && Effects.syncTabPill) requestAnimationFrame(() => Effects.syncTabPill());
    const main = $("app");
    main.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel short"></div>';
    window.scrollTo(0, 0);
    const views = { home: () => this.home(), feed: () => this.feed(), post: () => this.post(+arg), friends: () => this.friends(arg || "friends"),
      group: () => this.group(+arg), player: () => this.player(arg), blocks: () => this.blocks(), join: () => this.join(arg),
      me: () => this.mine(), week: () => this.week(), notes: () => this.notes(), settings: () => this.settings(), edit: () => this.edit(),
      profile: () => this.edit(), catalog: () => this.catalog(), search: () => this.search(), share: () => this.sharePage(),
      app: () => this.appPage(arg), help: () => this.help(), about: () => this.about(),
      roadmap: () => this.roadmap(), moder: () => this.moder(), deaths: () => this.deaths(), mplayers: () => this.mplayers() };
    this._depth = (this._depth || 0) + 1;
    const extra = this.extraViews && this.extraViews[view];
    (extra ? extra(arg) : (views[view] || views.home)()).catch(e => { main.innerHTML = `<p class="empty">${esc(e.message)}</p>`; });
  },
  page(html) {
    const el = $("app");
    el.innerHTML = html;
    el.classList.remove("view-enter");
    void el.offsetWidth;
    el.classList.add("view-enter");
    if (typeof Effects !== "undefined" && Effects.cozyAura) {
      el.querySelectorAll(".home-banner, .detail-hero").forEach(h => Effects.cozyAura(h));
    }
  },
  head(title, back) {
    return `<div class="vhead">${back ? `<a class="iconbtn" href="${back}" aria-label="${w("back")}">‹</a>` : ""}<h1>${esc(title)}</h1></div>`;
  },

  _catLabel(a) {
    const k = a.category === "ports" ? "cat_port" : a.category === "tools" ? "cat_tool" : "cat_game";
    return `<span class="tag-pill${a.category === "ports" ? " port" : ""}">${esc(Lavka.t(k))}</span>`;
  },
  _primaryAction(a) {
    const p = Lavka.platform();
    if (a.web) return { href: a.web, label: w("play_btn"), play: true };
    if (p === "android" && a.apk) return { href: a.apk, label: w("get_btn"), play: false };
    return { href: "#app/" + encodeURIComponent(a.id), label: w("details_btn"), play: false };
  },
  _shelfCard(a, ratings) {
    const art = Lavka.coverFor(a) || (a.poster ? Lavka.thumb(a.poster) : "") || Lavka.thumb((Lavka.promoFor(a)[0] || (a.screenshots || [])[0] || ""));
    const r = ratings[a.id], act = this._primaryAction(a);
    return `<article class="shelf-card tappable">
      <a class="sc-art" href="#app/${encodeURIComponent(a.id)}" style="background-image:url('${esc(art)}')">
        ${this._catLabel(a)}
        <div class="sc-chips">${r && r.count ? `<span>${Lavka.ratingHtml(r)}</span>` : ""}${a.size ? `<span>${esc(Lavka.fmtSize(a.size))}</span>` : ""}</div>
      </a>
      <div class="sc-body">
        <img class="icon sm" src="${esc(a.icon)}" alt="">
        <a class="grow" href="#app/${encodeURIComponent(a.id)}"><b>${esc(Lavka.L(a, "name"))}</b><small class="muted clamp1">${esc(Lavka.L(a, "tagline"))}</small></a>
        <a class="pill-btn" data-act="${esc(a.id)}" href="${esc(act.href)}">${act.play ? "▶" : "›"}</a>
      </div>
    </article>`;
  },

  // ---------- Главная ----------
  async home() {
    const hour = new Date().getHours();
    const hi = hour < 5 ? w("hello_n") : hour < 12 ? w("hello_m") : hour < 18 ? w("hello") : w("hello_e");
    const cat = this.cat || await Lavka.loadCatalog(); this.cat = cat;
    const ratings = await Lavka.ratings();
    const ios = Lavka.platform() === "ios" && !Lavka.standalone();
    const apps = (cat && cat.apps) || [];
    const achN = typeof ShopAch !== "undefined" ? ShopAch.unlocked().length : 0;
    const achTot = typeof ShopAch !== "undefined" ? ShopAch.list().length : 6;
    const profCircle = this.me
      ? `<a class="prof-circle" href="#profile" aria-label="${w("profile_t")}">${esc((this.me.nick || "?").slice(0, 1).toUpperCase())}</a>`
      : `<a class="prof-circle" href="#me" aria-label="${w("create")}">+</a>`;

    let html = `<div class="home-banner">
      <div class="hb-top">
        <button type="button" class="console-pill tappable" id="goConsole">🎮 ${w("console")}</button>
        <div class="hb-acts">
          <a class="glass-btn" href="#search" aria-label="${w("search_t")}">🔍</a>
          <a class="glass-btn" href="#settings" aria-label="${w("settings")}">⚙</a>
          ${profCircle}
        </div>
      </div>
      <div class="hb-bot">
        <div id="homeMascot" class="hb-mascot"></div>
        <div class="hb-greet">
          <h1>${esc(Lavka.t("brand"))}</h1>
          <p>${esc(hi)}${this.me ? ", " + esc(this.me.nick) : ""}!</p>
        </div>
      </div>
    </div>`;

    html += `<div class="ribbon">
      <a class="rpill tappable" href="#catalog">📦 ${w("catalog")} · ${apps.length}</a>
      <a class="rpill tappable" href="#feed">💬 ${w("tab_feed")} &amp; ${w("friends")}</a>
      <a class="rpill tappable" href="#me">🏅 ${w("shop_ach")} ${achN}/${achTot}</a>
      <a class="rpill tappable" href="#ideas">⭐ ${w("ideas_t")}</a>
      <button type="button" class="rpill tappable" id="ribConsole">🕹 ${w("console")}</button>
    </div>`;

    const seas = typeof Effects !== "undefined" ? Effects.season() : null;
    if (seas) html += `<div class="panel tip season-banner">✨ ${esc(Lavka.lang === "en" ? seas.en : seas.ru)}</div>`;
    if (ios) html += `<div class="panel tip">${w("add_home")} <a href="install.html#iphone">${w("how")}</a></div>`;

    const top = cat && (apps.find(a => a.id === cat.featured) || apps[0]);
    if (top) {
      const topArt = Lavka.coverFor(top) || (top.poster ? Lavka.thumb(top.poster) : "") || Lavka.thumb((Lavka.promoFor(top)[0] || (top.screenshots || [])[0] || ""));
      const act = this._primaryAction(top), r = ratings[top.id];
      html += `<div class="hero-glass">
        <div class="hg-bg" style="background-image:url('${esc(topArt)}')"></div>
        <div class="hg-top">
          <span class="hg-badge">${w("game_week")}</span>
          <div class="hg-meta">${r && r.count ? `<span>${Lavka.ratingHtml(r)}</span>` : ""}${top.size ? `<span>${esc(Lavka.fmtSize(top.size))}</span>` : ""}</div>
        </div>
        <div class="hg-panel">
          <img class="icon" src="${esc(top.icon)}" alt="">
          <div class="grow"><b>${esc(Lavka.L(top, "name"))}</b><small>${esc(Lavka.L(top, "tagline"))}</small></div>
          <div class="hg-ctas">
            <a class="btn small" data-act="${esc(top.id)}" href="${esc(act.href)}">${act.play ? "▶ " : ""}${act.label}</a>
            <a class="btn small ghost" href="#app/${encodeURIComponent(top.id)}">${w("details_btn")}</a>
          </div>
        </div>
      </div>`;
    }

    if (this.me) html += `<div id="foryou"><div class="skel short"></div></div>`;
    else html += this.welcomeCard();

    const newest = [...apps].sort((a, b) => String(b.added || "").localeCompare(String(a.added || ""))).slice(0, 6);
    const used = new Set(newest.map(a => a.id));
    const updated = [...apps].filter(a => !used.has(a.id)).sort((a, b) => String(b.updated || "").localeCompare(String(a.updated || ""))).slice(0, 6);
    if (newest.length) {
      html += `<div class="sec-head"><h2 class="sec">${w("cat_shelf_new")}</h2><a href="#catalog">${w("all_apps")} →</a></div>
        <div class="hshelf">${newest.map(a => this._shelfCard(a, ratings)).join("")}</div>`;
    }
    if (updated.length) {
      html += `<div class="sec-head"><h2 class="sec">${w("cat_shelf_upd")}</h2><a href="#catalog">${w("all_apps")} →</a></div>
        <div class="hshelf">${updated.map(a => this._shelfCard(a, ratings)).join("")}</div>`;
    }

    const fresh = cat ? [...apps.filter(a => a.history && a.history[0]).map(a => [Lavka.L(a, "name"), a.history[0], "#app/" + a.id]),
      cat.store && cat.store.history && cat.store.history[0] ? [Lavka.t("brand"), cat.store.history[0], "#about"] : null].filter(Boolean)
      .sort((x, y) => String(y[1].date).localeCompare(String(x[1].date))) : [];
    if (fresh.length) html += `<h2 class="sec">${w("whatsnew")}</h2>` + fresh.slice(0, 2).map(([n, h, href]) =>
      `<a class="panel row card-row" href="${href}"><span class="grow"><b>${esc(n)} · v${esc(h.version_name)}</b>
        <span class="muted clamp2">${esc(((Lavka.lang === "en" && h.changes_en) || h.changes || {}).added ? ((Lavka.lang === "en" && h.changes_en) || h.changes).added.join("; ") : Lavka.L(h, "changelog"))}</span></span><span class="chev">›</span></a>`).join("");

    const soon = ((cat && cat.roadmap) || []).filter(r => r.status !== "done").slice(0, 3);
    if (soon.length) {
      html += `<div class="sec-head"><h2 class="sec">${w("soon_t")}</h2><a href="#roadmap">${w("road_t")} →</a></div>
        <div class="list">${soon.map(r => `<a class="row" href="#roadmap"><span class="dotst st-${esc(r.status)}"></span>
          <span class="grow"><b>${esc(Lavka.L(r, "title"))}</b></span><span class="chev">›</span></a>`).join("")}</div>`;
    }

    this.page(html);
    this.bindWelcome();
    if (typeof Effects !== "undefined") {
      Effects.livingMascot($("homeMascot"));
      Effects.seasonalOverlay(document.querySelector(".home-banner"));
    }
    const openCon = () => {
      if (typeof Sfx !== "undefined") Sfx.pop();
      if (typeof Prefs !== "undefined") Prefs.set({ consoleMode: true });
      if (typeof ConsoleOS === "object") ConsoleOS.enter();
    };
    if ($("goConsole")) $("goConsole").onclick = openCon;
    if ($("ribConsole")) $("ribConsole").onclick = openCon;
    for (const el of document.querySelectorAll("[data-act]")) {
      el.addEventListener("click", () => {
        if (typeof Prefs !== "undefined") Prefs.addRecent(el.dataset.act);
        if (typeof ShopAch !== "undefined") ShopAch.unlock("first_install");
        if (typeof Sfx !== "undefined") Sfx.pop();
      });
    }
    if (this.me) this.forYou();
  },
  async forYou() {
    const box = $("foryou");
    if (!box) return;
    try {
      const since = Lavka.store("notes_seen") || new Date(Date.now() - 7 * 864e5).toISOString();
      const notes = (await this.rpc("notifications2", this.auth({ p_since: since }))) || [];
      if (!notes.length) { box.innerHTML = ""; return; }
      box.innerHTML = `<div class="panel"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
        <b class="grow">🔔 ${w("for_you")}</b><button class="btn small ghost" id="fyOk">${w("for_you_ok")}</button></div>
        <div class="list" style="margin:0">${notes.slice(0, 4).map(n => this.noteRow(n)).join("")}</div></div>`;
      $("fyOk").onclick = () => { Lavka.store("notes_seen", new Date().toISOString()); this.badge(0); box.innerHTML = ""; };
    } catch (e) { box.innerHTML = ""; }
  },

  // ---------- Профиль: создать или войти ----------
  welcomeCard() {
    return `<div class="panel welcome">
      <img class="px" src="assets/mascot_wave1.png" alt="" width="84">
      <h2>${w("welcome_t")}</h2><p class="muted">${w("welcome_s")}</p>
      <ul class="perks">${w("perks").map(p => `<li>${esc(p)}</li>`).join("")}</ul>
      <div id="wform"><div class="btns"><button class="btn" id="wCreate">${w("create")}</button>
        <button class="btn ghost" id="wRestore">${w("restore")}</button></div></div></div>`;
  },
  bindWelcome() {
    const c = $("wCreate"), r = $("wRestore");
    if (!c) return;
    c.onclick = () => {
      $("wform").innerHTML = `<label class="field"><span>${w("nick")}</span><input id="wNick" maxlength="16" autocomplete="nickname" placeholder="${w("nick_ph")}"></label>
        <span class="lbl">${w("pick_av")}</span><div class="avgrid">${AVATARS.map((a, i) =>
          `<button class="avpick" data-a="${a}" aria-pressed="${i === 0}"><img class="px" src="assets/av/${a}.png" alt="${a}"></button>`).join("")}</div>
        <p class="muted small">${w("reg_note")}</p>
        <button class="btn wide" id="wGo">${w("create")}</button>`;
      let av = AVATARS[0];
      for (const b of document.querySelectorAll(".avpick")) b.onclick = () => {
        av = b.dataset.a; for (const x of document.querySelectorAll(".avpick")) x.setAttribute("aria-pressed", x === b);
      };
      $("wNick").focus();
      $("wGo").onclick = (e) => this.act(e.target, async () => {
        const p = await this.rpc("register_player", { p_nick: $("wNick").value.trim(), p_avatar: av });
        this.me = { id: p.id, code: p.code, nick: p.nick, avatar: p.avatar }; this.save();
        await this.afterSignIn(); this.toast(w("made"));
        if ((typeof Acc === "object")) Acc.saveDialog();
      });
    };
    r.onclick = () => {
      $("wform").innerHTML = `<label class="field"><span>${w("code")}</span><input id="wCode" autocapitalize="characters" autocomplete="off" placeholder="${w("code_ph")}"></label>
        <button class="btn wide" id="wGo">${w("restore")}</button>`;
      const inp = $("wCode"); inp.focus();
      inp.oninput = () => {   // дефисы сами, как в лавке на Android
        const raw = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
        inp.value = raw.match(/.{1,4}/g)?.join("-") || "";
      };
      $("wGo").onclick = (e) => this.act(e.target, async () => {
        const p = await this.rpc("restore_player", { p_code: inp.value.trim() });
        this.me = { id: p.id, code: p.code || inp.value.trim(), nick: p.nick, avatar: p.avatar }; this.save();
        if ((typeof Acc === "object")) Acc.markSaved();
        await this.afterSignIn(); this.toast(w("welcome_back", { n: p.nick }));
      });
    };
  },
  async loadFriendsBoard(game = "brick-tower") {
    const box = $("frBoard");
    if (!box) return;
    const mode = game === "super-ko-boxing-2" ? "arcade" : "endless";
    try {
      const rows = await this.rpc("friends_board", this.auth({ p_game: game, p_mode: mode }));
      const sw = `<div class="chips" style="margin:6px 0 10px">
        <button class="chip small" data-fbg="brick-tower" aria-pressed="${game === "brick-tower"}">${w("g_brick")}</button>
        <button class="chip small" data-fbg="super-ko-boxing-2" aria-pressed="${game === "super-ko-boxing-2"}">${w("g_box")}</button></div>`;
      box.innerHTML = sw + (rows && rows.length ? `<div class="list">${rows.map(r => `<a class="row" href="#player/${r.player_id}">
        <span class="place p${r.place}">${r.place}</span>${this.av(r, 38)}<b class="grow">${esc(r.nick)}</b><b>${scoreTxt(game, mode, r.waves)}</b></a>`).join("")}</div>`
        : `<p class="muted pad">${w("board_empty")}</p>`);
      for (const btn of box.querySelectorAll("[data-fbg]")) btn.onclick = () => this.loadFriendsBoard(btn.dataset.fbg);
    } catch (e) { box.innerHTML = `<p class="muted pad">—</p>`; }
  },
  async afterSignIn() {
    if (typeof ShopAch !== "undefined") ShopAch.unlock("profile");
    await this.refreshMe(); this.here();
    if (typeof Prefs !== "undefined") Prefs.syncFromCloud();
    const next = this.pending ? "#join/" + this.pending : this.pendingHash || null;
    this.pending = null; this.pendingHash = null;
    if (next && location.hash !== next) location.hash = next;   // смена адреса сама перерисует экран
    else this.route();
  },

  // ---------- Лента ----------
  _releaseItems() {
    const c = this.cat;
    if (!c) return [];
    const out = []; let n = -1;
    for (const a of (c.apps || [])) {
      for (const h of (a.history || [])) {
        out.push({ id: n--, player_id: null, nick: Lavka.L(a, "name"), avatar: a.id, is_master: false, title: "",
          kind: "release", app_id: a.id, body: Lavka.L(h, "changelog"), data: { version: h.version_name, icon: a.icon },
          likes: 0, liked: false, created_at: (h.date || "2026-01-01") + "T00:00:00Z", comments: 0 });
      }
    }
    for (const h of ((c.store && c.store.history) || [])) {
      out.push({ id: n--, player_id: null, nick: Lavka.t("brand"), avatar: "shop", is_master: false, title: "",
        kind: "release", app_id: null, body: Lavka.L(h, "changelog"), data: { version: h.version_name },
        likes: 0, liked: false, created_at: (h.date || "2026-01-01") + "T00:00:00Z", comments: 0 });
    }
    return out;
  },
  async feed(before) {
    if (!before) this._feedServer = [];
    const list = await this.rpc("feed", { p_viewer: this.me ? this.me.id : null, p_before: before || null, p_limit: 20 });
    this._feedServer = (this._feedServer || []).concat(list);
    for (const p of list) this.posts.set(p.id, p);
    const more = list.length >= 20;
    const oldest = this._feedServer.reduce((m, x) => Math.min(m, Date.parse(x.created_at) || Infinity), Infinity);
    const rels = this._releaseItems().filter(r => !more || (Date.parse(r.created_at) || 0) >= oldest);
    const blended = [...this._feedServer, ...rels].sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));
    const html = blended.map(p => this.postCard(p)).join("");
    if (before) {
      $("posts").innerHTML = (html || `<p class="empty">${w("empty_feed")}</p>`) + this.moreBtn(list);
    } else {
      const hub = `<div class="ribbon" style="margin-bottom:10px">
        <a class="rpill tappable" href="#friends">👑 ${w("friends")}</a>
        <a class="rpill tappable" href="#friends/groups">👥 ${w("groups")}</a>
        <a class="rpill tappable" href="#week">📅 ${w("week")}</a>
        <a class="rpill tappable" href="#ideas">⭐ ${w("ideas_t")}</a>
        ${this.me ? `<a class="rpill tappable" href="#player/${this.me.id}">🏅 ${w("profile_t")}</a>` : ""}
      </div>`;
      this.page(this.head(w("tab_feed")) + hub + (this.me ? `<div class="panel composer">${this.av(this.me, 40)}
          <textarea id="pBody" rows="2" maxlength="300" placeholder="${w("write_ph")}"></textarea>
          <button class="btn small" id="pSend">${w("post")}</button></div>` : "")
        + `<div id="posts">${html || `<p class="empty">${w("empty_feed")}</p>`}${this.moreBtn(list)}</div>`);
      if (this.me) $("pSend").onclick = (e) => this.act(e.target, async () => {
        const body = $("pBody").value.trim(); if (!body) return;
        await this.rpc("create_post", this.auth({ p_body: body }));
        if (typeof ShopAch !== "undefined") ShopAch.unlock("social");
        this.feed();
      });
    }
    this.bindPosts();
  },
  moreBtn(list) {
    if (list.length >= 20) return `<button class="btn ghost wide" id="more" data-before="${list[list.length - 1].id}">${w("more")}</button>`;
    return `<p class="muted center small" style="padding:12px 0">${w("feed_all_done")}</p>`;
  },
  postCard(p, full) {
    const rel = p.kind === "release";
    const app = p.app_id ? this.gameName(p.app_id) : "";
    let body = "";
    if (p.kind === "record") {
      const d = p.data || {}, mode = d.mode;
      body = `<a class="rec" href="app.html?id=${encodeURIComponent(p.app_id)}"><span class="star">★</span><span>
        <b>${w("rec_new")}${scoreTxt(p.app_id, mode, d.waves)}</b>
        <small>«${esc(app)}» · ${d.place ? (mode === "daily" ? w("place_day", { p: d.place }) : w("place_world", { p: d.place })) : ""}</small></span></a>`;
    } else if (p.kind === "review") {
      body = `<p class="muted">${w("rated", { a: esc(app) })} ${AppPage.shoes((p.data || {}).rating || 0, 14)}</p>${p.body ? `<p>${esc(p.body)}</p>` : ""}`;
    } else if (rel) {
      const a = this.cat && this.cat.apps.find(x => x.id === p.app_id);
      body = `<a class="rec" href="app.html?id=${encodeURIComponent(p.app_id || "")}">${a ? `<img class="icon sm" src="${esc(a.icon)}" alt="">` : ""}<span>
        <b>${w("release", { a: esc(p.nick) })}</b><small>${w("version", { v: esc((p.data || {}).version || "") })}</small></span></a>
        ${p.body ? `<p class="clamp">${esc(p.body)}</p>` : ""}`;
    } else body = `<p>${esc(p.body)}</p>`;
    const who = rel ? `<img class="icon sm" src="assets/stamp_256.png" alt="">` : `<a href="#player/${p.player_id}" aria-label="${esc(p.nick)}">${this.av(p, 42)}</a>`;
    const name = rel ? w("workshop") : esc(p.nick);
    return `<article class="panel post" data-id="${p.id}">
      <header>${who}<div class="grow"><span class="nm"><b>${name}</b>${p.is_master || rel ? `<span class="badge new">${w("master")}</span>` : ""}</span>
        <small class="muted">${rel ? "" : esc(rank(p.title)) + " · "}${this.ago(p.created_at)}</small></div>
        ${!rel && this.me ? `<button class="iconbtn menu" aria-label="…">⋯</button>` : ""}</header>
      ${body}
      ${rel ? "" : `<footer><button class="like${p.liked ? " on" : ""}">${Lavka.shoe}<span>${p.likes || 0}</span></button>
        ${full ? "" : `<a class="cm" href="#post/${p.id}">💬 <span>${p.comments || 0}</span></a>`}</footer>`}
    </article>`;
  },
  bindPosts() {
    const more = $("more");
    if (more) more.onclick = () => this.feed(+more.dataset.before);
    for (const el of document.querySelectorAll(".post")) {
      const id = +el.dataset.id, p = this.posts.get(id);
      const like = el.querySelector(".like");
      if (like) like.onclick = () => {
        if (this.needProfile()) return;
        this.act(like, async () => {
          const r = await this.rpc("like_post", this.auth({ p_post: id }));
          like.classList.toggle("on", r.liked); like.querySelector("span").textContent = r.likes;
          if (r.liked && navigator.vibrate) navigator.vibrate(15);
        });
      };
      const menu = el.querySelector(".menu");
      if (menu && p) {
        const master = this.info && this.info.is_master;
        const items = p.player_id === this.me.id
          ? [[w("del"), async () => { if (!confirm(w("sure_del"))) return; await this.rpc("delete_post", this.auth({ p_post: id })); el.remove(); this.toast(w("deleted")); }]]
          : [[w("report"), async () => { await this.rpc("report_post", this.auth({ p_post: id })); this.toast(w("reported")); }],
             [w("block") + " " + p.nick, async () => { await this.rpc("block_player", this.auth({ p_target: p.player_id, p_on: true })); this.toast(w("blocked")); this.route(); }],
             ...(master ? [[w("master_hide_post"), async () => { await this.rpc("master_hide_post", this.auth({ p_post: id, p_hidden: true })); el.remove(); this.toast("✓"); }]] : [])];
        menu.onclick = () => this.menu(menu, items);
      }
    }
  },
  /** Небольшое меню у кнопки «⋯». */
  menu(anchor, items) {
    document.querySelector(".asheet")?.remove();
    const m = document.createElement("div");
    m.className = "asheet";
    m.innerHTML = `<div class="asheet-in" role="menu">${items.map((it, i) => `<button role="menuitem" data-i="${i}">${esc(it[0])}</button>`).join("")}
      <button class="cancel" data-i="">${w("cancel")}</button></div>`;
    document.body.appendChild(m);
    requestAnimationFrame(() => { m.classList.add("on"); m.querySelector("button").focus(); });
    const close = () => { m.classList.remove("on"); setTimeout(() => m.remove(), 200); anchor && anchor.focus && anchor.focus(); };
    m.onkeydown = (e) => {
      const bs = [...m.querySelectorAll("button")], k = bs.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); bs[(k + (e.key === "ArrowDown" ? 1 : bs.length - 1)) % bs.length].focus(); }
    };
    m.onclick = (e) => {
      const i = e.target.dataset ? e.target.dataset.i : undefined;
      if (e.target === m || i !== undefined) { close(); if (i) this.act(null, items[+i][1]); }
    };
  },
  async loadFriendsBoard(game = "brick-tower") {
    const box = $("frBoard");
    if (!box) return;
    const mode = game === "super-ko-boxing-2" ? "arcade" : "endless";
    try {
      const rows = await this.rpc("friends_board", this.auth({ p_game: game, p_mode: mode }));
      const sw = `<div class="chips" style="margin:6px 0 10px">
        <button class="chip small" data-fbg="brick-tower" aria-pressed="${game === "brick-tower"}">${w("g_brick")}</button>
        <button class="chip small" data-fbg="super-ko-boxing-2" aria-pressed="${game === "super-ko-boxing-2"}">${w("g_box")}</button></div>`;
      box.innerHTML = sw + (rows && rows.length ? `<div class="list">${rows.map(r => `<a class="row" href="#player/${r.player_id}">
        <span class="place p${r.place}">${r.place}</span>${this.av(r, 38)}<b class="grow">${esc(r.nick)}</b><b>${scoreTxt(game, mode, r.waves)}</b></a>`).join("")}</div>`
        : `<p class="muted pad">${w("board_empty")}</p>`);
      for (const btn of box.querySelectorAll("[data-fbg]")) btn.onclick = () => this.loadFriendsBoard(btn.dataset.fbg);
    } catch (e) { box.innerHTML = `<p class="muted pad">—</p>`; }
  },
  async post(id) {
    const p = this.posts.get(id);
    const list = await this.rpc("comments", { p_post: id, p_viewer: this.me ? this.me.id : null });
    this.page(this.head(w("comments"), "#feed") + (p ? this.postCard(p, true) : "")
      + `<div class="list" id="cms">${list.length ? list.map(c => `<div class="row" data-c="${c.id}">
          <a href="#player/${c.player_id}" aria-label="${esc(c.nick)}">${this.av(c, 36)}</a>
          <div class="grow"><b>${esc(c.nick)}</b> <small class="muted">${this.ago(c.created_at)}</small><p>${esc(c.body)}</p></div>
          ${this.me ? `<button class="iconbtn cmenu" data-mine="${c.mine ? 1 : ""}">⋯</button>` : ""}</div>`).join("")
          : `<p class="empty">${w("no_comments")}</p>`}</div>`
      + (this.me ? `<div class="panel composer">${this.av(this.me, 36)}<textarea id="cBody" rows="2" maxlength="300" placeholder="${w("comment_ph")}"></textarea>
          <button class="btn small" id="cSend">${w("send")}</button></div>` : ""));
    this.bindPosts();
    if (this.me) {
      $("cSend").onclick = (e) => this.act(e.target, async () => {
        const body = $("cBody").value.trim(); if (!body) return;
        await this.rpc("add_comment", this.auth({ p_post: id, p_body: body }));
        if (p) p.comments = (p.comments || 0) + 1;
        if (typeof ShopAch !== "undefined") ShopAch.unlock("social");
        this.post(id);
      });
      const master = this.info && this.info.is_master;
      for (const b of document.querySelectorAll(".cmenu")) {
        const cid = +b.closest("[data-c]").dataset.c;
        const items = b.dataset.mine
          ? [[w("del"), async () => { await this.rpc("delete_comment", this.auth({ p_comment: cid })); b.closest("[data-c]").remove(); }]]
          : [[w("report"), async () => { await this.rpc("report_comment", this.auth({ p_comment: cid })); this.toast(w("reported")); }],
             ...(master ? [[w("master_hide_post"), async () => { await this.rpc("master_hide_comment", this.auth({ p_comment: cid, p_hidden: true })); b.closest("[data-c]").remove(); }]] : [])];
        b.onclick = () => this.menu(b, items);
      }
    }
  },

  // ---------- Друзья, группы, люди ----------
  subTabs(cur) {
    return `<div class="chips sub">${["friends", "groups", "people"].map(k =>
      `<a class="chip" href="#friends/${k}" aria-pressed="${k === cur}">${w(k)}</a>`).join("")}</div>`;
  },
  async friends(sub) {
    if (sub === "groups") return this.groups();
    if (sub === "people") return this.people();
    if (!this.me) { this.page(this.head(w("friends"), "#me") + this.subTabs("friends") + this.welcomeCard()); this.bindWelcome(); return; }
    const list = await this.rpc("friends_list", this.auth());
    const inc = list.filter(f => f.state === "incoming"), fr = list.filter(f => f.state === "friend"), out = list.filter(f => f.state === "outgoing");
    const friendBest = (f) => {
      if (!f.best) return "";
      if (f.best["brick-tower"] != null) return w("best", { n: f.best["brick-tower"] });
      if (f.best["super-ko-boxing-2"] != null) return w("best_box", { n: f.best["super-ko-boxing-2"] });
      return "";
    };
    const row = (f, btns, wide) => `<div class="row${wide ? " wrap" : ""}" data-p="${f.player_id}"><a href="#player/${f.player_id}" aria-label="${esc(f.nick)}">${this.av(f, 46)}</a>
      <a class="grow" href="#player/${f.player_id}"><b>${esc(f.nick)}</b>${f.status_text ? `<span class="muted">${esc(f.status_text)}</span>` : ""}
        <small class="${f.playing ? "playing" : "muted"}">${esc([this.presence(f), friendBest(f)].filter(Boolean).join(" · "))}</small></a>
        ${btns ? (wide ? `<div class="acts">${btns}</div>` : btns) : ""}</div>`;
    let html = this.head(w("friends"), "#me") + this.subTabs("friends")
      + `<label class="search"><input id="fq" type="search" placeholder="${w("search_ph")}" autocomplete="off"></label><div id="fres"></div>`;
    if (inc.length) html += `<h2 class="sec">${w("requests")}</h2><div class="list">${inc.map(f => row(f,
      `<button class="btn small" data-ans="1">${w("accept")}</button><button class="btn small ghost" data-ans="0">${w("decline")}</button>`, true)).join("")}</div>`;
    html += `<h2 class="sec">${w("friends")} · ${fr.length}</h2>`;
    html += fr.length ? `<div class="list">${fr.map(f => row(f)).join("")}</div>`
      : `<div class="panel center"><img class="px" src="assets/mascot_idle.png" width="90" alt=""><p>${w("no_friends")}</p>
          <button class="btn" id="shareShop">${w("share_shop")}</button></div>`;
    if (out.length) html += `<h2 class="sec">${w("outgoing")}</h2><div class="list">${out.map(f => row(f, `<button class="btn small ghost" data-cancel>${w("cancel")}</button>`)).join("")}</div>`;
    html += `<h2 class="sec">${w("friends_board")}</h2><div id="frBoard"><div class="skel short"></div></div>`;
    html += `<a class="row link" href="#blocks"><span class="grow"><b>${w("blocks")}</b><small class="muted">${w("blocks_s")}</small></span><span class="chev">›</span></a>`;
    this.page(html);
    this.loadFriendsBoard();
    $("shareShop") && ($("shareShop").onclick = () => this.share(Lavka.t("brand") + " — " + this.site(), this.site()));
    for (const b of document.querySelectorAll("[data-ans]")) b.onclick = () => this.act(b, async () => {
      await this.rpc("friend_answer", this.auth({ p_from: b.closest("[data-p]").dataset.p, p_accept: b.dataset.ans === "1" })); this.route();
    });
    for (const b of document.querySelectorAll("[data-cancel]")) b.onclick = () => this.act(b, async () => {
      await this.rpc("friend_remove", this.auth({ p_other: b.closest("[data-p]").dataset.p })); this.route();
    });
    let timer = 0;
    $("fq").oninput = () => {
      clearTimeout(timer);
      const qv = $("fq").value.trim();
      if (qv.length < 2) { $("fres").innerHTML = ""; return; }
      timer = setTimeout(async () => {
        try {
          const res = await this.rpc("player_search", this.auth({ p_q: qv }));
          $("fres").innerHTML = res.length ? `<div class="list">${res.map(p => row(p, p.state === "none" ? `<button class="btn small" data-add>${w("add_friend")}</button>`
            : `<span class="badge">${p.state === "friend" ? w("is_friend") : p.state === "outgoing" ? w("sent") : w("requests")}</span>`)).join("")}</div>`
            : `<p class="muted pad">${w("none_found")}</p>`;
          for (const b of document.querySelectorAll("[data-add]")) b.onclick = () => this.act(b, async () => {
            const r = await this.rpc("friend_request", this.auth({ p_target: b.closest("[data-p]").dataset.p }));
            b.outerHTML = `<span class="badge">${r.state === "friend" ? w("is_friend") : w("sent")}</span>`;
          });
        } catch (e) { $("fres").innerHTML = `<p class="muted pad">${esc(e.message)}</p>`; }
      }, 300);
    };
  },
  async loadFriendsBoard(game = "brick-tower") {
    const box = $("frBoard");
    if (!box) return;
    const mode = game === "super-ko-boxing-2" ? "arcade" : "endless";
    try {
      const rows = await this.rpc("friends_board", this.auth({ p_game: game, p_mode: mode }));
      const sw = `<div class="chips" style="margin:6px 0 10px">
        <button class="chip small" data-fbg="brick-tower" aria-pressed="${game === "brick-tower"}">${w("g_brick")}</button>
        <button class="chip small" data-fbg="super-ko-boxing-2" aria-pressed="${game === "super-ko-boxing-2"}">${w("g_box")}</button></div>`;
      box.innerHTML = sw + (rows && rows.length ? `<div class="list">${rows.map(r => `<a class="row" href="#player/${r.player_id}">
        <span class="place p${r.place}">${r.place}</span>${this.av(r, 38)}<b class="grow">${esc(r.nick)}</b><b>${scoreTxt(game, mode, r.waves)}</b></a>`).join("")}</div>`
        : `<p class="muted pad">${w("board_empty")}</p>`);
      for (const btn of box.querySelectorAll("[data-fbg]")) btn.onclick = () => this.loadFriendsBoard(btn.dataset.fbg);
    } catch (e) { box.innerHTML = `<p class="muted pad">—</p>`; }
  },
  async blocks() {
    if (this.needProfile()) return;
    const list = await this.rpc("blocks_list", this.auth());
    this.page(this.head(w("blocks"), "#friends") + (list.length ? `<div class="list">${list.map(b => `<div class="row" data-p="${b.player_id}">
      ${this.av(b, 40)}<b class="grow">${esc(b.nick)}</b><button class="btn small ghost">${w("unblock")}</button></div>`).join("")}</div>`
      : `<p class="empty">${w("no_blocks")}</p>`));
    for (const b of document.querySelectorAll("[data-p] button")) b.onclick = () => this.act(b, async () => {
      await this.rpc("block_player", this.auth({ p_target: b.closest("[data-p]").dataset.p, p_on: false })); this.route();
    });
  },
  async groups() {
    if (!this.me) { this.page(this.head(w("groups"), "#me") + this.subTabs("groups") + this.welcomeCard()); this.bindWelcome(); return; }
    const list = await this.rpc("my_groups", this.auth());
    this.page(this.head(w("groups"), "#me") + this.subTabs("groups")
      + `<div class="btns"><button class="btn" id="gNew">${w("g_create")}</button><button class="btn ghost" id="gCode">${w("g_join")}</button></div><div id="gform"></div>`
      + `<h2 class="sec">${w("my_groups")}</h2>` + (list.length ? `<div class="list">${list.map(g => `<a class="row card-row" href="#group/${g.id}">
          <span class="gicon">${esc((g.name || "?").slice(0, 1).toUpperCase())}</span>
          <span class="grow"><b>${esc(g.name)}</b><small class="muted">${w("members", { n: g.members })}${g.online ? " · " + w("g_online", { n: g.online }) : ""}${g.is_owner ? " · " + w("owner") : ""}</small></span>
          <span class="chev">›</span></a>`).join("")}</div>` : `<p class="muted pad">${w("no_groups")}</p>`));
    $("gNew").onclick = () => {
      $("gform").innerHTML = `<div class="panel"><input class="inp" id="gName" maxlength="30" placeholder="${w("g_name_ph")}">
        <input class="inp" id="gAbout" maxlength="120" placeholder="${w("g_about_ph")}"><button class="btn wide" id="gGo">${w("g_create")}</button></div>`;
      $("gName").focus();
      $("gGo").onclick = (e) => this.act(e.target, async () => {
        const g = await this.rpc("group_create", this.auth({ p_name: $("gName").value, p_about: $("gAbout").value }));
        location.hash = "#group/" + g.id;
      });
    };
    $("gCode").onclick = () => {
      $("gform").innerHTML = `<div class="panel"><input class="inp" id="gInv" maxlength="12" autocapitalize="characters" placeholder="${w("g_code_ph")}">
        <button class="btn wide" id="gGo">${w("g_join")}</button></div>`;
      $("gInv").focus();
      $("gGo").onclick = () => { location.hash = "#join/" + $("gInv").value.trim(); };
    };
  },
  async loadFriendsBoard(game = "brick-tower") {
    const box = $("frBoard");
    if (!box) return;
    const mode = game === "super-ko-boxing-2" ? "arcade" : "endless";
    try {
      const rows = await this.rpc("friends_board", this.auth({ p_game: game, p_mode: mode }));
      const sw = `<div class="chips" style="margin:6px 0 10px">
        <button class="chip small" data-fbg="brick-tower" aria-pressed="${game === "brick-tower"}">${w("g_brick")}</button>
        <button class="chip small" data-fbg="super-ko-boxing-2" aria-pressed="${game === "super-ko-boxing-2"}">${w("g_box")}</button></div>`;
      box.innerHTML = sw + (rows && rows.length ? `<div class="list">${rows.map(r => `<a class="row" href="#player/${r.player_id}">
        <span class="place p${r.place}">${r.place}</span>${this.av(r, 38)}<b class="grow">${esc(r.nick)}</b><b>${scoreTxt(game, mode, r.waves)}</b></a>`).join("")}</div>`
        : `<p class="muted pad">${w("board_empty")}</p>`);
      for (const btn of box.querySelectorAll("[data-fbg]")) btn.onclick = () => this.loadFriendsBoard(btn.dataset.fbg);
    } catch (e) { box.innerHTML = `<p class="muted pad">—</p>`; }
  },
  async join(code) {
    if (!this.me) { this.pending = code; this.page(this.head(w("join_t")) + this.welcomeCard()); this.bindWelcome(); return; }
    const g = await this.rpc("group_join", this.auth({ p_invite: code }));
    this.toast(w("joined", { g: g.name }));
    location.replace("#group/" + g.id);
  },
  async group(id, tab = "feed") {
    if (this.needProfile()) return;
    const g = await this.rpc("group_info", this.auth({ p_group: id }));
    const link = this.site() + "join.html#" + g.invite;
    let html = this.head(g.name, "#friends/groups")
      + `<div class="panel">${g.about ? `<p>${esc(g.about)}</p>` : ""}<p class="muted">${w("members", { n: g.members.length })}</p>
        <div class="invite"><span class="muted">${w("g_invite")}:</span> <b class="code">${esc(g.invite)}</b></div>
        <div class="btns"><button class="btn small" id="gShare">${w("g_share")}</button><button class="btn small ghost" id="gCopy">${w("g_copy")}</button>
        ${g.is_owner ? `<button class="btn small ghost" id="gReset">${w("g_reset")}</button><button class="btn small ghost" id="gEdit">${w("g_edit")}</button>` : ""}</div>
        <div id="gedit"></div></div>`
      + `<div class="chips sub">${["feed", "board", "members"].map(k => `<button class="chip" data-gt="${k}" aria-pressed="${k === tab}">${w("g_" + k)}</button>`).join("")}</div>
        <div id="gbody"></div>
        <button class="btn ghost wide danger" id="gLeave">${w("g_leave")}</button>`;
    this.page(html);
    const text = w("g_invite_text", { g: g.name, u: link });
    $("gShare").onclick = () => this.share(text, link);
    $("gCopy").onclick = () => this.copy(link);
    if (g.is_owner) {
      $("gReset").onclick = (e) => this.act(e.target, async () => { await this.rpc("group_invite_reset", this.auth({ p_group: id })); this.group(id, tab); });
      $("gEdit").onclick = () => {
        $("gedit").innerHTML = `<input class="inp" id="geName" maxlength="30" value="${esc(g.name)}"><input class="inp" id="geAbout" maxlength="120" value="${esc(g.about)}">
          <button class="btn small" id="geSave">${w("save")}</button>`;
        $("geSave").onclick = (e) => this.act(e.target, async () => {
          await this.rpc("group_edit", this.auth({ p_group: id, p_name: $("geName").value, p_about: $("geAbout").value })); this.group(id, tab);
        });
      };
    }
    $("gLeave").onclick = (e) => { if (confirm(w("g_leave") + "?")) this.act(e.target, async () => {
      await this.rpc("group_leave", this.auth({ p_group: id })); location.hash = "#friends/groups"; }); };
    for (const c of document.querySelectorAll("[data-gt]")) c.onclick = () => {
      for (const x of document.querySelectorAll("[data-gt]")) x.setAttribute("aria-pressed", x === c);
      this.groupTab(g, c.dataset.gt);
    };
    this.groupTab(g, tab);
  },
  async groupTab(g, tab) {
    const box = $("gbody");
    box.innerHTML = '<div class="skel"></div>';
    try {
      if (tab === "members") {
        box.innerHTML = `<div class="list">${g.members.map(m => `<div class="row" data-p="${m.player_id}"><a href="#player/${m.player_id}" aria-label="${esc(m.nick)}">${this.av(m, 44)}</a>
          <a class="grow" href="#player/${m.player_id}"><b>${esc(m.nick)}</b> ${m.owner ? `<span class="badge">${w("owner")}</span>` : ""}
          <small class="${m.playing ? "playing" : "muted"}">${esc(this.presence(m) || rank(m.title))}</small></a>
          ${g.is_owner && !m.owner ? `<button class="btn small ghost" data-kick>${w("g_kick")}</button>` : ""}</div>`).join("")}</div>`;
        for (const b of box.querySelectorAll("[data-kick]")) b.onclick = () => this.act(b, async () => {
          await this.rpc("group_kick", this.auth({ p_group: g.id, p_player: b.closest("[data-p]").dataset.p })); this.group(g.id, "members");
        });
      } else if (tab === "board") {
        const game = this._grpGame || "brick-tower";
        const mode = game === "super-ko-boxing-2" ? "arcade" : "endless";
        const b = await this.rpc("group_board", this.auth({ p_group: g.id, p_game: game, p_mode: mode }));
        const sw = `<div class="chips" style="margin:6px 0 10px">
          <button class="chip small" data-bg="brick-tower" aria-pressed="${game === "brick-tower"}">${w("g_brick")}</button>
          <button class="chip small" data-bg="super-ko-boxing-2" aria-pressed="${game === "super-ko-boxing-2"}">${w("g_box")}</button></div>`;
        box.innerHTML = sw + (b.length ? `<div class="list">${b.map(r => `<a class="row" href="#player/${r.player_id}">
          <span class="place p${r.place}">${r.place}</span>${this.av(r, 38)}<b class="grow">${esc(r.nick)}</b><b>${scoreTxt(game, mode, r.waves)}</b></a>`).join("")}</div>`
          : `<p class="empty">${w("board_empty")}</p>`);
        for (const btn of box.querySelectorAll("[data-bg]")) btn.onclick = () => {
          this._grpGame = btn.dataset.bg;
          this.groupTab(g, "board");
        };
      } else {
        const list = await this.rpc("group_feed", this.auth({ p_group: g.id }));
        for (const p of list) this.posts.set(p.id, p);
        box.innerHTML = `<div class="panel composer">${this.av(this.me, 36)}<textarea id="gpBody" rows="2" maxlength="300" placeholder="${w("g_post_ph")}"></textarea>
          <button class="btn small" id="gpSend">${w("send")}</button></div>`
          + (list.length ? list.map(p => this.postCard(p, true)).join("") : `<p class="empty">${w("g_empty")}</p>`);
        this.bindPosts();
        $("gpSend").onclick = (e) => this.act(e.target, async () => {
          await this.rpc("group_post", this.auth({ p_group: g.id, p_body: $("gpBody").value })); this.groupTab(g, "feed");
        });
      }
    } catch (e) { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  },
  async people() {
    const [st, dl, udl] = await Promise.all([
      this.rpc("stats_public").catch(() => null),
      Site.downloads(),
      Lavka.uniqueDownloads ? Lavka.uniqueDownloads().catch(() => null) : Promise.resolve(null),
    ]);
    const uTotal = udl && udl.total_unique != null ? udl.total_unique : null;
    const dlCell = uTotal != null && dl != null ? [`${uTotal} / ${Math.max(dl, uTotal)}`, w("st_dl_uniq")] : [dl, w("st_dl")];
    let html = this.head(w("people"), "#me") + this.subTabs("people");
    if (st) html += `<div class="stats mini">${[[st.online, w("st_online")], [st.registered, w("st_reg")], dlCell, [st.groups, w("st_groups")]]
      .filter(x => x[0] != null).map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("")}</div>`;
    const hidden = this.me && this.info && this.info.privacy && !this.info.privacy.people;
    html += `<p class="muted pad">${w("people_s")}${hidden ? ` <button class="btn small ghost" id="pMe">${w("people_me")}</button>` : ""}</p>
      <input class="inp" id="pQ" maxlength="16" placeholder="${w("search_ph")}" value="${esc(this._pq || "")}" autocomplete="off">
      <div class="chips sub">${["new", "league", "active"].map(k =>
        `<button class="chip small" data-ps="${k}" aria-pressed="${k === (this._ps || "new")}">${w("sort_" + k)}</button>`).join("")}</div>
      <div id="plist"><div class="skel"></div></div>`;
    this.page(html);
    const load = async () => {
      let list;
      try {
        list = await this.rpc("people", { p_viewer: this.me ? this.me.id : null, p_limit: 50, p_q: this._pq || null, p_sort: this._ps || "new" });
      } catch (e) { if ($("plist")) $("plist").innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
      const box = $("plist");
      if (!box) return;
      box.innerHTML = list.length ? `<div class="list">${list.map(p => this.personRow(p)).join("")}</div>` : `<p class="empty">${w("people_empty")}</p>`;
      this.heroFill(box);
    };
    let t = 0;
    $("pQ").oninput = (e) => { this._pq = e.target.value.trim(); clearTimeout(t); t = setTimeout(load, 300); };
    for (const b of document.querySelectorAll("[data-ps]")) b.onclick = () => {
      this._ps = b.dataset.ps;
      for (const x of document.querySelectorAll("[data-ps]")) x.setAttribute("aria-pressed", x === b);
      load();
    };
    $("pMe") && ($("pMe").onclick = (e) => this.act(e.target, async () => {
      await this.rpc("set_privacy", this.auth({ p_people: true })); await this.refreshMe(); this.route();
    }));
    load();
  },
  personRow(p) {
    return `<a class="row" href="#player/${p.player_id}">${this.av(p, 44)}
      <span class="grow"><b>${esc(p.nick)}</b>${p.status_text ? `<span class="muted">${esc(p.status_text)}</span>` : ""}
      <small class="muted">${p.league ? this.league(p.league) + " · " : ""}${esc(rank(p.title))} · ${w("pf_" + (p.platform || "android"))}</small></span>${this.hero(p.look, 40)}</a>`;
  },
  async player(id) {
    const viewer = this.me ? this.me.id : null;
    const [p, rel, photo, wall] = await Promise.all([this.rpc("player_profile", { p_player: id, p_viewer: viewer, p_code: this.me ? this.me.code : null }),
      this.me && this.me.id !== id ? this.rpc("player_relation", this.auth({ p_other: id })).catch(() => null) : null,
      this.rpc("avatar_get", { p_player: id, p_id: viewer, p_code: this.me ? this.me.code : null }).catch(() => null),
      this.rpc("wall_list", { p_owner: id, p_viewer: viewer, p_limit: 30, p_code: this.me ? this.me.code : null }).catch(() => null)]);
    if (!p) { this.page(this.head("—", "#friends") + `<p class="empty">—</p>`); return; }
    const cat = this.cat || await Lavka.loadCatalog(); this.cat = cat;
    const mine = this.me && this.me.id === id;
    const isMaster = this.info && this.info.is_master;
    const can = p.can || { stats: true, battles: true, wall: true };
    const origUri = photo && photo.orig ? Lavka.safeDataImg("image/jpeg", photo.orig) : "";
    const hasRealPhoto = !!origUri;
    const big = hasRealPhoto
      ? `<button type="button" class="photo-btn" id="pZoom"><img class="photo" src="${origUri}" alt=""></button>`
      : this.av(p, 96, "big");

    const SOCIAL_ACH = ["reviewer", "critic", "writer", "talker", "popular", "liked50", "veteran", "friendly", "master"];
    const GAME_ACH = ["first_run", "first_win", "waves10", "waves20", "waves30", "kills100", "kills1000", "boss1", "boss10", "daily1", "daily_top", "top10", "champion"];
    const BOX_ACH = ["box_first_fight", "box_first_win", "box_circuit_champ", "box_ko10", "box_ko50", "box_lko1", "box_lko10", "box_endurance5", "box_endurance10", "box_arcade25", "box_top10", "box_champion"];
    const gameAchIds = (gid) => gid === "super-ko-boxing-2" ? BOX_ACH : (gid === "jacksmith" || gid === "superfighters" || gid === "teeny-titans" || gid === "teeny-titans-2") ? [] : GAME_ACH;

    const gamesList = p.games || [];
    const socialEarned = SOCIAL_ACH.filter(x => (p.achievements || []).includes(x)).length;
    let gEarned = 0, gTotal = 0;
    if (can.stats) {
      for (const g of gamesList) {
        const ids = gameAchIds(g.game);
        gTotal += ids.length;
        gEarned += ids.filter(x => (g.achievements || []).includes(x)).length;
      }
    }
    const trEarned = socialEarned + gEarned, trTotal = SOCIAL_ACH.length + gTotal;
    const trPct = trTotal ? Math.round(trEarned * 100 / trTotal) : 0;
    const totalSec = gamesList.reduce((s, g) => s + (g.seconds || 0), 0);
    const pts = p.points || 0;
    const lvl = 1 + Math.floor(pts / 15);
    const nextCap = pts < 10 ? 10 : pts < 40 ? 40 : pts < 120 ? 120 : pts < 300 ? 300 : null;
    const prevCap = pts < 10 ? 0 : pts < 40 ? 10 : pts < 120 ? 40 : pts < 300 ? 120 : 300;
    const xpPct = nextCap ? Math.min(100, Math.round((pts - prevCap) * 100 / (nextCap - prevCap))) : 100;

    const fav = [...gamesList].sort((a, b) => (b.seconds || 0) - (a.seconds || 0))[0];
    const favApp = fav && cat && cat.apps.find(a => a.id === fav.game);
    const bgArt = favApp ? (Lavka.thumb(favApp.poster || (favApp.screenshots || [])[0] || "")) : "";

    let btns = "";
    if (rel) {
      btns = rel.state === "friend" ? `<button class="btn ghost small" data-fr="remove">${w("remove_friend")}</button>`
        : rel.state === "incoming" ? `<button class="btn small" data-fr="accept">${w("accept")}</button>`
        : rel.state === "outgoing" ? `<span class="badge">${w("sent")}</span>` : `<button class="btn small" data-fr="add">${w("add_friend")}</button>`;
      btns += ` <button class="btn ghost small" id="pCmp">${w("compare")}</button> <button class="iconbtn" id="pMenu">⋯</button>`;
    }
    const shown = p.showcase || [];
    const chip = (k) => mine ? `<button class="badge pick" data-sc="${esc(k)}" aria-pressed="${shown.includes(k)}">🏅 ${esc(this.achName(k))}</button>`
      : `<span class="badge">🏅 ${esc(this.achName(k))}</span>`;

    const gameCard = (g) => {
      const isPlaytimeOnly = g.game === "jacksmith" || g.game === "superfighters" || g.game === "teeny-titans" || g.game === "teeny-titans-2";
      const ids = gameAchIds(g.game);
      const ge = ids.filter(x => (g.achievements || []).includes(x)).length, gt = ids.length;
      const gpct = gt ? Math.round(ge * 100 / gt) : 0;
      const app = cat && cat.apps.find(a => a.id === g.game);
      const cells = isPlaytimeOnly
        ? [[this.dur(g.seconds || 0), w("w_time")]]
        : g.game === "super-ko-boxing-2"
        ? [[g.best_arcade != null ? ptsTxt(g.best_arcade) : null, w("bx_arcade")],
           [g.best_endurance != null ? winsTxt(g.best_endurance) : null, w("bx_endurance")],
           [g.best_circuit != null ? `${g.best_circuit}/17` : null, w("bx_circuit")],
           [g.runs, w("bx_bouts")], [g.wins, w("w_wins")], [g.kills, w("bx_kos")]]
        : [[g.best_endless, w("w_best")], [g.runs, w("runs")], [g.wins, w("w_wins")], [g.kills, w("w_kills")]];
      return `<div class="panel">
        <div class="row" style="padding:0 0 8px;border:0">
          ${app ? `<img class="icon sm" src="${esc(app.icon)}" alt="">` : ""}
          <div class="grow"><b>${esc(this.gameName(g.game))}</b><small class="muted">${w("w_time")}: ${this.dur(g.seconds || 0)}</small></div>
          ${gt ? `<span class="badge">${ge}/${gt} · ${gpct}%</span>` : ""}
        </div>
        ${gt ? `<div class="xpbar"><i style="width:${gpct}%"></i></div>` : ""}
        <div class="stats small" style="margin-top:8px">${cells.filter(x => x[0] != null).map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("")}</div>
        ${(g.achievements || []).length ? `<div class="chips">${g.achievements.map(chip).join("")}</div>` : ""}
      </div>`;
    };

    const rc = (r) => {
      const n = r.waves || 0;
      const isBox = r.game === "super-ko-boxing-2" || ["arcade", "endurance", "circuit", "challenge", "sparring"].includes(r.mode);
      const t = r.kind === "arena" ? w("rc_arena", { o: esc(r.opponent || "?") }) + (r.delta ? ` (${r.delta > 0 ? "+" : ""}${r.delta})` : "")
        : isBox ? (r.mode === "circuit" ? w("rc_circuit", { n })
          : r.mode === "endurance" ? w("rc_endurance", { s: winsTxt(n) })
          : r.mode === "challenge" ? w("rc_challenge", { n })
          : r.mode === "sparring" ? w("rc_sparring", { n })
          : w("rc_arcade", { n }))
        : r.mode === "campaign" ? w("rc_prologue", { n }) : r.mode === "endless" || r.mode === "ascent" ? w("rc_ascent", { n })
        : ["daily", "marathon", "trial"].includes(r.mode) ? w("rc_trial", { n }) : w("rc_battle", { n });
      return `<div class="row"><span class="nicon">${r.kind === "arena" ? "⚔️" : isBox ? "🥊" : "🧱"}</span><span class="grow"><b>${t}</b>
        <small class="muted">${this.ago(r.at)}</small></span><span class="badge${r.won ? " ok" : ""}">${r.won ? w("rc_win") : w("rc_play")}</span></div>`;
    };

    const ptab = this._ptab || "overview";
    const tabContent = () => {
      if (ptab === "games") {
        return `<h2 class="sec">${w("games")}</h2>` + (!can.stats ? `<p class="muted">${w("stats_hid")}</p>`
          : (gamesList.length ? gamesList.map(gameCard).join("") : `<p class="muted">—</p>`));
      }
      if (ptab === "trophies") {
        return `<div class="panel"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <b>${w("trophies_total")}</b><span class="badge">${trEarned}/${trTotal} · ${trPct}%</span></div>
            <div class="xpbar"><i style="width:${trPct}%"></i></div></div>
          ${(p.achievements || []).length ? `<h2 class="sec">${w("achievements")}</h2><div class="chips">${p.achievements.map(chip).join("")}</div>` : ""}
          ${can.stats ? gamesList.filter(g => (g.achievements || []).length).map(g =>
            `<h2 class="sec">${esc(this.gameName(g.game))}</h2><div class="chips">${g.achievements.map(chip).join("")}</div>`).join("") : ""}`;
      }
      if (ptab === "posts") {
        return `<div class="stats mini"><div><b>${p.runs ?? "—"}</b><span>${w("runs")}</span></div>
            <div><b>${p.posts || 0}</b><span>${w("tab_posts")}</span></div>
            <div><b>${p.reviews || 0}</b><span>${w("mk_review")}</span></div>
            <div><b>${p.likes || 0}</b><span>${w("w_likes")}</span></div></div>
          <div id="plPosts"><div class="skel short"></div></div>`;
      }
      // overview
      return `<div id="cmpBox"></div>
        ${fav && can.stats ? `<h2 class="sec">${w("fav_game")}</h2>${gameCard(fav)}` : ""}
        <div class="panel row herocard">${this.hero(p.look, 72, "big")}<span class="grow"><b>${w("hero_t")}</b>
          ${p.league ? `<span>${this.league(p.league)}${p.elo != null ? ` <small class="muted">· ${w("rating", { n: p.elo })}</small>` : ""}</span>` : ""}
          <small class="muted">${p.arena_games ? w("arena_n", { g: p.arena_games, w: p.arena_wins || 0 }) : w("arena_0")}</small></span></div>
        ${shown.length || mine ? `<h2 class="sec">${w("showcase")}</h2>${shown.length ? `<div class="chips showcase">${shown.map(k =>
          `<span class="badge big">🏅 ${esc(this.achName(k))}</span>`).join("")}</div>` : `<p class="muted">${w("showcase_e")}</p>`}
          ${mine ? `<p class="muted small">${w("showcase_s")}</p>` : ""}` : ""}
        <h2 class="sec">${w("recent")}</h2>${!can.battles ? `<p class="muted">${w("recent_hid")}</p>`
          : (p.recent || []).length ? `<div class="list">${p.recent.map(rc).join("")}</div>` : `<p class="muted">${w("recent_e")}</p>`}
        ${wall !== null ? `<h2 class="sec">${w("wall")}</h2><div id="wallBox">${this.wallInner(wall, can.wall, mine)}</div>` : ""}`;
    };

    this.page(this.head(p.nick, mine ? "#me" : "#friends/people")
      + `<div class="panel profile p-banner">
          ${bgArt ? `<div class="pb-bg" style="background-image:url('${esc(bgArt)}')"></div>` : ""}
          <div class="pb-in">
            ${big}
            <div class="pb-title">
              <h2>${esc(p.nick)} ${p.is_master ? `<span class="badge new">${w("master")}</span>` : ""} <span class="lvl-pill">${w("lvl")} ${lvl}</span></h2>
              ${p.status_text ? `<p style="margin:2px 0">${esc(p.status_text)}</p>` : ""}
              <p class="muted small">${esc(rank(p.title))} · ${w("points", { n: pts })} · ${w("since", { d: new Date(p.since).toLocaleDateString(Lavka.lang === "ru" ? "ru-RU" : "en-GB", { month: "long", year: "numeric" }) })}</p>
            </div>
            <div class="xpbar" title="${pts}${nextCap ? " / " + nextCap : ""}"><i style="width:${xpPct}%"></i></div>
            ${p.about ? `<p style="margin:8px 0 0">${esc(p.about)}</p>` : ""}
            <div class="btns center" style="margin-top:10px">${btns}${mine ? `<a class="btn small" href="#edit">${w("me_edit")}</a>` : ""}
              ${isMaster && !mine ? `<button class="btn small ghost danger" id="pHidePl">${w("master_hide_pl")}</button>` : ""}</div>
          </div>
        </div>`
      + `<div class="stats mini">
          <div><b>${trEarned}/${trTotal}</b><span>${w("trophies")} · ${trPct}%</span></div>
          <div><b>${this.dur(totalSec)}</b><span>${w("playtime_total")}</span></div>
          <div><b>${gamesList.length}</b><span>${w("games_cnt")}</span></div>
          <div><b>${p.elo != null ? p.elo : (p.runs ?? "—")}</b><span>${p.elo != null ? w("elo_lbl") : w("runs")}</span></div>
        </div>`
      + `<div class="chips sub">${[["overview", "tab_overview"], ["games", "tab_games"], ["trophies", "tab_trophies"], ["posts", "tab_posts"]].map(([k, lbl]) =>
          `<button class="chip" data-ptab="${k}" aria-pressed="${ptab === k}">${w(lbl)}</button>`).join("")}</div>`
      + `<div id="pTabBody">${tabContent()}</div>`);

    this.heroFill();
    this.bindWall(id, can.wall, mine);

    if ($("pZoom") && hasRealPhoto) $("pZoom").onclick = () => Lavka.zoom(origUri);
    for (const b of document.querySelectorAll("[data-ptab]")) b.onclick = () => {
      this._ptab = b.dataset.ptab;
      this.player(id);
    };
    if (ptab === "posts") {
      this.rpc("feed", { p_viewer: viewer, p_limit: 50 }).then(rows => {
        const box = $("plPosts"); if (!box) return;
        const mineRows = (rows || []).filter(x => x.player_id === id);
        for (const r of mineRows) this.posts.set(r.id, r);
        box.innerHTML = mineRows.length ? mineRows.map(r => this.postCard(r)).join("") : `<p class="muted">${w("no_feed_posts")}</p>`;
        this.bindPosts();
      }).catch(() => { if ($("plPosts")) $("plPosts").innerHTML = ""; });
    }
    if ($("pHidePl")) $("pHidePl").onclick = (e) => this.act(e.target, async () => {
      await this.rpc("master_hide_player", this.auth({ p_target: id, p_hidden: true }));
      this.toast("✓"); location.hash = "#friends/people";
    });
    for (const b of document.querySelectorAll("[data-fr]")) b.onclick = () => this.act(b, async () => {
      const k = b.dataset.fr;
      if (k === "add") await this.rpc("friend_request", this.auth({ p_target: id }));
      else if (k === "accept") await this.rpc("friend_answer", this.auth({ p_from: id, p_accept: true }));
      else if (confirm(w("remove_friend") + "?")) await this.rpc("friend_remove", this.auth({ p_other: id }));
      this.route();
    });
    for (const b of document.querySelectorAll("[data-sc]")) b.onclick = () => this.act(b, async () => {
      const k = b.dataset.sc, cur = shown.filter(x => x !== k);
      if (!shown.includes(k)) { if (cur.length >= 3) cur.shift(); cur.push(k); }
      await this.rpc("set_showcase", this.auth({ p_keys: cur })); this.route();
    });
    if ($("pCmp")) $("pCmp").onclick = (e) => this.act(e.target, async () => {
      const box = $("cmpBox");
      if (box.innerHTML) { box.innerHTML = ""; return; }
      const me = await this.rpc("player_profile", { p_player: this.me.id, p_viewer: this.me.id, p_code: this.me.code });
      box.innerHTML = this.cmpTable(me, p);
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    if ($("pMenu")) $("pMenu").onclick = () => this.menu($("pMenu"), [
      [rel.blocked ? w("unblock") : w("block"), async () => { await this.rpc("block_player", this.auth({ p_target: id, p_on: !rel.blocked })); this.toast(rel.blocked ? "✓" : w("blocked")); this.route(); }],
      ...(p.photo_ver ? [[w("report_avatar"), async () => { await this.rpc("report_avatar", this.auth({ p_target: id })); this.toast(w("reported")); }]] : [])]);
  },
  /** «Сравнить»: я и игрок — по очкам, достижениям, рекордам и арене; скрытое игроком — прочерк. */
  cmpTable(a, b) {
    const gOf = (p, id) => (p.games || []).find(x => x.game === id) || {};
    const openA = !a.can || a.can.stats, openB = !b.can || b.can.stats;
    const hasBox = (openA && gOf(a, "super-ko-boxing-2").runs) || (openB && gOf(b, "super-ko-boxing-2").runs);
    const num = (p) => {
      const g = gOf(p, "brick-tower"), bx = gOf(p, "super-ko-boxing-2"), open = !p.can || p.can.stats;
      const base = [p.points, (p.achievements || []).length + (p.games || []).reduce((s, x) => s + (x.achievements || []).length, 0),
        open ? g.best_endless : null, open ? g.best_campaign : null];
      if (hasBox) base.push(open ? bx.best_arcade : null, open ? bx.best_endurance : null);
      base.push(open ? g.runs : null, p.arena_wins);
      return base;
    };
    const x = num(a), y = num(b);
    const names = [w("cmp_pts"), w("cmp_ach"), w("cmp_best"), w("cmp_pro"),
      ...(hasBox ? [w("cmp_box_arc"), w("cmp_box_end")] : []), w("runs"), w("cmp_arena")];
    const cell = (v, o) => `<td class="${v != null && o != null && v > o ? "win" : ""}">${v == null ? "—" : v}</td>`;
    return `<div class="panel"><h2>${w("cmp_t", { n: esc(b.nick) })}</h2><table class="cmp"><tr><th></th><th>${this.hero(a.look, 32)}<br>${w("you")}</th>
      <th>${this.hero(b.look, 32)}<br>${esc(b.nick)}</th></tr>${names.map((n, i) => `<tr><th>${n}</th>${cell(x[i], y[i])}${cell(y[i], x[i])}</tr>`).join("")}</table></div>`;
  },
  /** Стена профиля: писать — если хозяин разрешил; удалить — своё, на своей стене, мастер. */
  wallInner(list, canWrite, ownerIsMe) {
    const master = this.info && this.info.is_master;
    let h = "";
    if (this.me && canWrite) h += `<div class="composer panel"><textarea id="wBody" maxlength="300" rows="2" placeholder="${w("wall_ph")}"></textarea>
      <button class="btn small" id="wSend">${w("send")}</button></div>`;
    else if (this.me && !ownerIsMe) h += `<p class="muted">${w("wall_closed")}</p>`;
    h += list.length ? `<div class="list">${list.map(x => `<div class="row wrap">${this.av(x.author, 36)}
      <span class="grow"><span class="nm"><a href="#player/${x.author.id}"><b>${esc(x.author.nick)}</b></a><small class="muted">${this.ago(x.at)}</small></span>
      <span class="pre">${esc(x.body)}</span></span>${x.mine || ownerIsMe || master ? `<button class="iconbtn" data-wd="${x.id}" aria-label="${w("del")}">✕</button>` : ""}</div>`).join("")}</div>`
      : `<p class="muted">${w("wall_e")}</p>`;
    return h;
  },
  bindWall(id, canWrite, ownerIsMe) {
    const box = $("wallBox");
    if (!box) return;
    const redraw = (list) => { box.innerHTML = this.wallInner(list || [], canWrite, ownerIsMe); this.bindWall(id, canWrite, ownerIsMe); };
    if ($("wSend")) $("wSend").onclick = (e) => this.act(e.target, async () => {
      const body = $("wBody").value.trim();
      if (body) redraw(await this.rpc("wall_post", this.auth({ p_owner: id, p_body: body })));
    });
    for (const b of box.querySelectorAll("[data-wd]")) b.onclick = () => {
      if (confirm(w("wall_del"))) this.act(b, async () => redraw(await this.rpc("wall_delete", this.auth({ p_post: +b.dataset.wd }))));
    };
  },
  async loadFriendsBoard(game = "brick-tower") {
    const box = $("frBoard");
    if (!box) return;
    const mode = game === "super-ko-boxing-2" ? "arcade" : "endless";
    try {
      const rows = await this.rpc("friends_board", this.auth({ p_game: game, p_mode: mode }));
      const sw = `<div class="chips" style="margin:6px 0 10px">
        <button class="chip small" data-fbg="brick-tower" aria-pressed="${game === "brick-tower"}">${w("g_brick")}</button>
        <button class="chip small" data-fbg="super-ko-boxing-2" aria-pressed="${game === "super-ko-boxing-2"}">${w("g_box")}</button></div>`;
      box.innerHTML = sw + (rows && rows.length ? `<div class="list">${rows.map(r => `<a class="row" href="#player/${r.player_id}">
        <span class="place p${r.place}">${r.place}</span>${this.av(r, 38)}<b class="grow">${esc(r.nick)}</b><b>${scoreTxt(game, mode, r.waves)}</b></a>`).join("")}</div>`
        : `<p class="muted pad">${w("board_empty")}</p>`);
      for (const btn of box.querySelectorAll("[data-fbg]")) btn.onclick = () => this.loadFriendsBoard(btn.dataset.fbg);
    } catch (e) { box.innerHTML = `<p class="muted pad">—</p>`; }
  },
  // Мастеру: все игроки (без кодов и личных данных), с поиском по нику.
  async mplayers() {
    if (!(this.info && this.info.is_master)) { location.hash = "#me"; return; }
    this.page(this.head(w("mp_t"), "#me") + `<p class="muted pad">${w("mp_s")}</p>
      <input class="inp" id="mpQ" maxlength="16" placeholder="${w("search_ph")}" autocomplete="off"><div id="mpl"><div class="skel"></div></div>`);
    const loc = Lavka.lang === "ru" ? "ru-RU" : "en-GB";
    const load = async () => {
      const rows = await this.rpc("master_players", this.auth({ p_q: ($("mpQ").value || "").trim() || null, p_limit: 200 }));
      const box = $("mpl");
      if (!box) return;
      box.innerHTML = `<p class="muted small">${w("mp_n", { n: rows.length })}</p><div class="list">${rows.map(r => `<a class="row" href="#player/${r.id}">${this.hero(r.look, 36)}
        <span class="grow"><span class="nm"><b>${esc(r.nick)}</b>${r.guest ? `<span class="badge">${w("mp_guest")}</span>` : ""}
        ${r.hidden ? `<span class="badge new">${w("mp_hidden")}</span>` : ""}${r.merged ? `<span class="badge">${w("mp_merged")}</span>` : ""}</span>
        <small class="muted">${w("pf_" + (r.platform || "android"))} · ${new Date(r.created_at).toLocaleDateString(loc)} · ${w("mp_runs", { n: r.runs })} · ${w("mp_arena", { n: r.arena_games })}${r.last_seen ? " · " + w("mp_seen", { t: this.ago(r.last_seen) }) : ""}</small></span></a>`).join("")}</div>`;
      this.heroFill(box);
    };
    let t = 0;
    $("mpQ").oninput = () => { clearTimeout(t); t = setTimeout(() => load().catch(e => this.toast(e.message)), 300); };
    await load();
  },

  // ---------- Уведомления ----------
  noteRow(n) {
    const a = n.app_id ? this.gameName(n.app_id) : "";
    let title, body = "", href = "#notes";
    switch (n.kind) {
      case "reply": title = w("n_reply", { a }); body = n.body; href = "app.html?id=" + encodeURIComponent(n.app_id || ""); break;
      case "friend_request": title = w("n_req", { n: n.nick }); body = w("tap_answer"); href = "#friends"; break;
      case "friend_accept": title = w("n_acc", { n: n.nick }); href = "#player/" + n.player_id; break;
      case "friend_record": {
        let d = {}; try { d = JSON.parse(n.body); } catch (e) { /* пусто */ }
        title = d.beat_me ? w("n_beat", { n: n.nick }) : w("n_rec", { n: n.nick }); body = `«${a}»: ${scoreTxt(n.app_id, d.mode, d.waves)}`; href = "#player/" + n.player_id; break;
      }
      case "group_post": title = w("n_group", { n: n.nick, g: n.app_id }); body = n.body; href = "#group/" + n.item_id; break;
      case "idea_status": title = w("n_idea_status", { t: n.body }); body = w("st_" + n.app_id); href = "#idea/" + n.item_id; break;
      case "idea_new": title = w(n.app_id === "bug" ? "n_bug_new" : n.app_id === "question" ? "n_q_new" : "n_idea_new"); body = n.body + (n.nick ? " · " + n.nick : ""); href = "#idea/" + n.item_id; break;
      default: title = w("n_comment", { n: n.nick }); body = n.body; href = "#post/" + n.item_id;
    }
    const icon = { reply: "👑", friend_request: "⭐", friend_accept: "⭐", friend_record: "🏅", group_post: "👥", idea_status: "💡", idea_new: "📬" }[n.kind] || "💬";
    return `<a class="row note" href="${href}"><span class="nicon">${icon}</span><span class="grow"><b>${esc(title)}</b>
      ${body ? `<span class="muted clamp2">${esc(body)}</span>` : ""}<small class="muted">${this.ago(n.at)}</small></span></a>`;
  },
  async notes() {
    if (this.needProfile()) return;
    const list = await this.rpc("notifications2", this.auth());
    Lavka.store("notes_seen", new Date().toISOString()); this.badge(0);
    this.page(this.head(w("notes"), "#me") + (list.length ? `<div class="list">${list.map(n => this.noteRow(n)).join("")}</div>`
      : `<p class="empty">${w("notes_empty")}</p>`) + `<a class="row link" href="#settings"><b class="grow">${w("push")}</b><span class="chev">›</span></a>`);
  },
  async checkNotes() {
    if (!this.me || document.hidden) return;
    try {
      const since = Lavka.store("notes_seen") || new Date(Date.now() - 7 * 864e5).toISOString();
      const list = await this.rpc("notifications2", this.auth({ p_since: since }));
      this.badge(list.length);
    } catch (e) { /* позже */ }
  },
  badge(n) {
    const b = $("nbadge");
    for (const el of [b, $("nb2"), $("fbadge")]) if (el) { el.textContent = n > 9 ? "9+" : n; el.hidden = !n; }
    if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  },

  // ---------- «Мои» ----------
  async mine() {
    const row = (href, icon, title, sub, extra = "") => `<a class="row link" href="${href}"><span class="nicon">${icon}</span>
      <span class="grow"><b>${title}</b>${sub ? `<small class="muted">${sub}</small>` : ""}</span>${extra}<span class="chev">›</span></a>`;
    let top;
    if (!this.me) top = this.welcomeCard();
    else {
      await this.refreshMe();
      const i = this.info || {};
      top = `<a class="panel row card-row" href="#profile">${this.av({ ...this.me, frame: i.frame }, 64)}
        <span class="grow"><b class="big">${esc(this.me.nick)}</b><span class="muted">${esc(i.status_text ? "«" + i.status_text + "»" : w("profile_s"))}</span></span>
        ${i.is_master ? `<span class="badge new">${w("master")}</span>` : ""}<span class="chev">›</span></a>`;
    }
    const master = this.info && this.info.is_master;
    const vis = this.me && this.info && this.info.privacy && this.info.privacy.people && !Lavka.store("vis_seen")
      ? `<div class="panel tip" id="visTip"><b>${w("vis_t")}</b><p class="muted">${w("vis_s")}</p><div class="btns">
        <button class="btn small" id="visOk">${w("vis_ok")}</button><button class="btn small ghost" id="visHide">${w("vis_hide")}</button></div></div>` : "";
    const remind = this.me && (typeof Acc === "object") && !Acc.saved() ? `<a class="panel tip row" href="#accounts"><span class="nicon">🔑</span>
        <span class="grow"><b>${w("save_t")}</b><small class="muted">${w("save_remind")}</small></span><span class="chev">›</span></a>` : "";

    const achList = typeof ShopAch !== "undefined" ? ShopAch.list() : [];
    const unlocked = typeof ShopAch !== "undefined" ? ShopAch.unlocked() : [];
    const achTot = achList.length || 6;
    const achPct = Math.round(unlocked.length * 100 / achTot);
    const achHtml = achList.length ? `<div class="sec-head"><h2 class="sec">${w("shop_ach")}</h2><span class="muted small">${w("shop_ach_sub", { x: unlocked.length, n: achTot })}</span></div>
      <div class="xpbar" style="margin-bottom:10px"><i style="width:${Math.max(3, achPct)}%"></i></div>
      <div class="ach-row">${achList.filter(a => a.id !== "secret" || unlocked.includes(a.id)).map(a => {
        const on = unlocked.includes(a.id), en = Lavka.lang === "en";
        return `<div class="ach-card tier-${a.tier}${on ? " on" : ""}">
          <div class="ach-ic">${Lavka.shoe}</div>
          <b>${esc(en ? a.en : a.ru)}</b>
          <small>${on ? esc(en ? a.descEn : a.descRu) : "?"}</small>
        </div>`;
      }).join("")}</div>` : "";

    this.page(this.head(w("tab_me")) + top + vis + remind + `<div class="list">
        ${this.me ? row("#notes", "🔔", w("notes"), "", '<span class="badge new" id="nb2" hidden></span>') : ""}
        ${row("#friends", "👑", w("friends") + " · " + w("groups"), w("friends_s"))}
        ${this.me ? row("#week", "📅", w("week"), w("week_s")) : ""}
        ${this.me && (typeof Acc === "object") ? row("#accounts", "🔗", w("acc_t"), w("acc_s")) : ""}
      </div><div class="list">
        <button type="button" class="row link" id="mineCon"><span class="nicon">🎮</span><span class="grow"><b>${w("console_open")}</b><small class="muted">${w("console_s")}</small></span><span class="chev">›</span></button>
        ${row("#ideas", "⭐", w("ideas_t"), w("ideas_s"))}
        ${master ? row("#inbox", "📬", w("inbox_t"), "") + row("#moder", "🛡", w("moder_t"), w("moder_s"))
          + row("#deaths", "📉", w("deaths_t"), w("deaths_s")) + row("#mplayers", "👥", w("mp_t"), w("mp_s")) : ""}
      </div>${achHtml}<div class="list">
        ${row("#settings", "⚙️", w("settings"), w("push") + " · " + w("lang_t"))}
        ${row("#share", "📤", w("share_t"), w("share_s"))}
        ${row("#roadmap", "🗓", w("road_t"), w("road_s"))}
        ${row("#about", "ℹ️", w("about_t"), w("about_s"))}
        ${row("#help", "❓", w("help"), w("help_s"))}
      </div>`);
    if ($("mineCon")) $("mineCon").onclick = () => {
      if (typeof Prefs !== "undefined") Prefs.set({ consoleMode: true });
      if (typeof ConsoleOS === "object") ConsoleOS.enter();
    };
    if ($("visOk")) $("visOk").onclick = () => { Lavka.store("vis_seen", "1"); $("visTip").remove(); };
    if ($("visHide")) $("visHide").onclick = (e) => this.act(e.target, async () => {
      await this.rpc("set_privacy", this.auth({ p_people: false })); Lavka.store("vis_seen", "1"); await this.refreshMe(); $("visTip").remove();
    });
    this.bindWelcome();
  },
  async edit() {
    if (this.needProfile()) return;
    await this.refreshMe();
    const i = this.info || {};
    const frames = i.frames || [""];
    const pr = i.privacy || {};
    const prof = await this.rpc("player_profile", { p_player: this.me.id, p_viewer: this.me.id, p_code: this.me.code }).catch(() => null);
    const myGames = (prof && prof.games) || [];
    const totalSec = myGames.reduce((s, g) => s + (g.seconds || 0), 0);
    const totalAch = ((prof && prof.achievements) || []).length + myGames.reduce((s, g) => s + (g.achievements || []).length, 0);

    const sw = (k, on, label) => `<label class="switch"><span>${label}</span><input type="checkbox" data-pr="${k}" ${on ? "checked" : ""}><i></i></label>`;
    const who = (k, v, label) => `<label class="field"><span>${label}</span><select class="inp" data-who="${k}">${["all", "friends", "none"].map(o =>
      `<option value="${o}" ${(v || "all") === o ? "selected" : ""}>${w("who")[o]}</option>`).join("")}</select></label>`;

    const gamesHtml = myGames.length ? `<div class="panel"><b>${w("games_in_prof")}</b><div class="list" style="margin:8px 0 0;border:0">
      ${myGames.map(g => {
        const app = this.cat && this.cat.apps.find(a => a.id === g.game);
        const isPlaytimeOnly = g.game === "jacksmith" || g.game === "superfighters" || g.game === "teeny-titans" || g.game === "teeny-titans-2";
        const bestStr = isPlaytimeOnly ? "" : g.game === "super-ko-boxing-2"
          ? (g.best_arcade != null ? ptsTxt(g.best_arcade) : g.best_endurance != null ? winsTxt(g.best_endurance) : g.best_circuit != null ? `${g.best_circuit}/17` : "")
          : (g.best_endless != null ? wavesTxt(g.best_endless) : "");
        return `<a class="row" href="#player/${this.me.id}">${app ? `<img class="icon sm" src="${esc(app.icon)}" alt="">` : ""}
          <span class="grow"><b>${esc(this.gameName(g.game))}</b>
          <small class="muted">${w("w_time")}: ${this.dur(g.seconds || 0)}${bestStr ? " · " + w("best", { n: bestStr }).replace("рекорд ", "") : ""}</small></span><span class="chev">›</span></a>`;
      }).join("")}</div></div>` : "";

    this.page(this.head(w("profile_t"), "#me")
      + `<div class="panel profile p-banner"><div class="pb-in">
          ${this.av({ ...this.me, frame: i.frame }, 76, "big")}
          <h2 style="margin-top:8px">${esc(this.me.nick)} ${i.is_master ? `<span class="badge new">${w("master")}</span>` : ""}</h2>
          ${i.status_text ? `<p class="muted" style="margin:2px 0">«${esc(i.status_text)}»</p>` : ""}
          <div class="stats mini" style="margin-top:10px">
            <div><b>${totalAch}</b><span>${w("trophies")}</span></div>
            <div><b>${this.dur(totalSec)}</b><span>${w("playtime_total")}</span></div>
            <div><b>${frames.length}</b><span>${w("frame")}</span></div>
            <div><b>${(prof && prof.points) || 0}</b><span>${w("cmp_pts")}</span></div>
          </div>
          <a class="btn wide" href="#player/${this.me.id}">★ ${w("open_showcase")}</a>
        </div></div>`
      + gamesHtml
      + `<div class="panel">
        <label class="field"><span>${w("nick")}</span><input id="eNick" maxlength="16" value="${esc(this.me.nick)}"></label>
        <span class="lbl">${w("pick_av")}</span><div class="avgrid">${AVATARS.map(a =>
          `<button class="avpick" data-a="${a}" aria-pressed="${a === this.me.avatar}"><img class="px" src="assets/av/${a}.png" alt="${a}"></button>`).join("")}</div>
        <label class="field"><span>${w("status_ph")}</span><input id="eStatus" maxlength="40" value="${esc(i.status_text || "")}"></label>
        <label class="field"><span>${w("about_ph")}</span><textarea id="eAbout" maxlength="200" rows="2">${esc(i.about || "")}</textarea></label>
        <button class="btn wide" id="eSave">${w("save")}</button></div>
      <h2 class="sec">${w("photo")}</h2><div class="panel"><p class="muted">${w("photo_s")}</p>
        <div class="btns"><label class="btn small">${w("photo_pick")}<input type="file" id="ePhoto" accept="image/*" hidden></label>
        ${this.me.photo_ver ? `<button class="btn small ghost" id="eClear">${w("photo_clear")}</button>` : ""}</div><div id="crop"></div></div>
      <h2 class="sec">${w("frame")}</h2><div class="frames">${FRAMES.map(f => {
        const open = frames.includes(f);
        return `<button class="frame" data-f="${f}" ${open ? "" : "disabled"} aria-pressed="${(i.frame || "") === f}">
          ${this.av({ ...this.me, frame: f }, 52)}<small>${esc(w("frames")[f])}</small>
          ${open ? "" : `<small class="muted">${w("frame_locked", { h: f === "master" ? w("master") : w("points", { n: FRAME_HINT[f][0] }) })}</small>`}</button>`;
      }).join("")}</div>`
      + `<h2 class="sec">${w("privacy")}</h2><div class="panel">${sw("people", pr.people, w("pr_people"))}${sw("presence", pr.presence, w("pr_presence"))}
         ${sw("requests", pr.requests, w("pr_requests"))}${sw("photo", pr.photo, w("pr_photo"))}
         ${who("stats", pr.stats, w("pr_stats"))}${who("battles", pr.battles, w("pr_battles"))}${who("wall", pr.wall, w("pr_wall"))}</div>
         <a class="row link panel" href="#blocks"><span class="nicon">🚫</span><span class="grow"><b>${w("blocks")}</b><small class="muted">${w("blocks_s")}</small></span><span class="chev">›</span></a>`
      + `<h2 class="sec">${w("code")}</h2><div class="panel"><p class="muted">${w("code_s")}</p>
         <p class="code big" id="code">••••-••••-••••</p><div class="btns"><button class="btn small ghost" id="cShow">${w("show")}</button>
         <button class="btn small ghost" id="cCopy">${w("copy")}</button><button class="btn small ghost" id="cRot">${w("rotate")}</button></div></div>
         ${(typeof Acc === "object") ? `<a class="row link panel" href="#accounts"><span class="nicon">🔗</span><span class="grow"><b>${w("acc_t")}</b><small class="muted">${w("acc_s")}</small></span><span class="chev">›</span></a>` : ""}`
      + `<div class="panel"><button class="btn ghost wide" id="out">${w("logout")}</button><p class="muted small">${w("logout_s")}</p>
         <button class="btn ghost wide danger" id="del">${w("delete")}</button></div>`);
    for (const c of document.querySelectorAll("[data-pr]")) c.onchange = () => this.act(c, async () => {
      await this.rpc("set_privacy", this.auth({ ["p_" + c.dataset.pr]: c.checked })); await this.refreshMe();
    });
    for (const c of document.querySelectorAll("[data-who]")) c.onchange = () => this.act(c, async () => {
      await this.rpc("set_privacy", this.auth({ ["p_" + c.dataset.who]: c.value })); await this.refreshMe();
    });
    $("cShow").onclick = () => { $("code").textContent = this.me.code; };
    $("cCopy").onclick = () => this.copy(this.me.code);
    $("cRot").onclick = (e) => { if (confirm(w("rotate") + "?")) this.act(e.target, async () => {
      const r = await this.rpc("rotate_code", this.auth()); this.me.code = r.code; this.save();
      $("code").textContent = r.code; alert(w("rotated", { c: r.code }));
      if ((typeof Acc === "object")) { Acc.markSaved(false); Acc.saveDialog(); }
    }); };
    $("out").onclick = () => { if (confirm(w("logout") + "?")) { Push.off(true); this.signOut(); } };
    $("del").onclick = (e) => {
      const nick = prompt(w("delete_s"));
      if (nick) this.act(e.target, async () => { await this.rpc("delete_player", this.auth({ p_confirm_nick: nick })); Push.off(true); this.signOut(); });
    };
    let av = this.me.avatar;
    for (const b of document.querySelectorAll(".avpick")) b.onclick = () => {
      av = b.dataset.a; for (const x of document.querySelectorAll(".avpick")) x.setAttribute("aria-pressed", x === b);
    };
    $("eSave").onclick = (e) => this.act(e.target, async () => {
      const nick = $("eNick").value.trim();
      if (nick !== this.me.nick || av !== this.me.avatar) {
        const r = await this.rpc("update_profile", this.auth({ p_nick: nick, p_avatar: av }));
        this.me.nick = r.nick || nick; this.me.avatar = r.avatar || av; this.save();
      }
      if ($("eStatus").value.trim() !== (i.status_text || "")) await this.rpc("set_status", this.auth({ p_text: $("eStatus").value }));
      if ($("eAbout").value.trim() !== (i.about || "")) await this.rpc("set_about", this.auth({ p_about: $("eAbout").value }));
      this.toast("✓"); this.refreshMe();
    });
    for (const b of document.querySelectorAll(".frame:not([disabled])")) b.onclick = () => this.act(b, async () => {
      await this.rpc("set_frame", this.auth({ p_frame: b.dataset.f }));
      for (const x of document.querySelectorAll(".frame")) x.setAttribute("aria-pressed", x === b);
    });
    $("eClear") && ($("eClear").onclick = (e) => this.act(e.target, async () => {
      await this.rpc("avatar_clear", this.auth()); this.me.photo_ver = 0; this.save(); this.route();
    }));
    $("ePhoto").onchange = () => { const f = $("ePhoto").files[0]; if (f) Photo.open(f, $("crop")); };
  },
  async settings() {
    const p = typeof Prefs !== "undefined" ? Prefs.get() : { theme: "SYSTEM", consoleEra: "PS5", consoleLayout: "XMB", consoleAccent: "GOLD", consoleSoundPack: "XMB", consoleOledDim: true, largeText: false, highContrast: false, reduceMotion: false, seasonal: true, sound: true, vibration: true };
    const sw = (id, on, lbl) => `<label class="switch"><span>${lbl}</span><input type="checkbox" id="${id}" ${on ? "checked" : ""}><i></i></label>`;
    const master = this.info && this.info.is_master;
    this.page(this.head(w("settings"), "#me")
      + `<h2 class="sec">${w("appear_t")}</h2><div class="panel">
          <span class="lbl">${w("theme_t")}</span>
          <div class="chips" style="margin-bottom:10px">${[["SYSTEM", w("theme_sys")], ["LIGHT", w("theme_light")], ["DARK", w("theme_dark")]].map(([k, t]) =>
            `<button class="chip small" data-th="${k}" aria-pressed="${p.theme === k}">${t}</button>`).join("")}</div>
          <span class="lbl">${w("pal_t")}</span>
          <div class="chips" style="margin-bottom:10px">${[["CLASSIC", w("pal_classic")], ["OBSIDIAN", w("pal_obsidian")], ["PRYANIK", w("pal_pryanik")], ["KREMLIN", w("pal_kremlin")], ["FOREST", w("pal_forest")]].map(([k, t]) =>
            `<button class="chip small" data-pal="${k}" aria-pressed="${(p.palette || "CLASSIC") === k}">${t}</button>`).join("")}</div>
          <span class="lbl">${w("lang_t")}</span>
          <div class="chips" style="margin-bottom:10px">${["ru", "en"].map(l =>
            `<button class="chip small" data-l="${l}" aria-pressed="${Lavka.lang === l}">${l === "ru" ? "Русский" : "English"}</button>`).join("")}</div>
          ${sw("sLarge", p.largeText, w("large_text"))}
          ${sw("sCont", p.highContrast, w("high_contrast"))}
          ${sw("sRed", p.reduceMotion, w("reduce_motion"))}
          ${sw("sSeas", p.seasonal, w("seasonal"))}
        </div>`
      + `<h2 class="sec">${w("console")}</h2><div class="panel">
          <p class="muted small" style="margin-top:0">${w("console_s")}</p>
          <button class="btn wide" id="sConGo" style="margin-bottom:12px">🎮 ${w("console_open")}</button>
          <span class="lbl">${w("console_era")}</span>
          <div class="chips" style="margin-bottom:10px">${["PS5", "PS4", "PS3", "PS2", "PS1"].map(e =>
            `<button class="chip small" data-era="${e}" aria-pressed="${p.consoleEra === e}">${e}</button>`).join("")}</div>
          <span class="lbl">${w("console_layout")}</span>
          <div class="chips" style="margin-bottom:10px">${[["XMB", w("layout_xmb")], ["SHELF", w("layout_shelf")]].map(([k, t]) =>
            `<button class="chip small" data-clay="${k}" aria-pressed="${p.consoleLayout === k}">${t}</button>`).join("")}</div>
          <span class="lbl">${w("console_accent")}</span>
          <div class="chips" style="margin-bottom:10px">${[["GOLD", w("acc_gold")], ["CRYSTAL", w("acc_crystal")], ["PS5", w("acc_ps5")], ["SWITCH", w("acc_switch")]].map(([k, t]) =>
            `<button class="chip small" data-cacc="${k}" aria-pressed="${p.consoleAccent === k}">${t}</button>`).join("")}</div>
          <span class="lbl">${w("console_sfx")}</span>
          <div class="chips" style="margin-bottom:10px">${[["XMB", w("sfx_xmb")], ["LAVKA", w("sfx_lavka")]].map(([k, t]) =>
            `<button class="chip small" data-csfx="${k}" aria-pressed="${p.consoleSoundPack === k}">${t}</button>`).join("")}</div>
          ${sw("sOled", p.consoleOledDim, w("console_dim"))}
        </div>`
      + `<h2 class="sec">${w("sound_vib_t")}</h2><div class="panel">
          ${sw("sSnd", p.sound, w("sound_t"))}
          ${sw("sVib", p.vibration, w("vib_t"))}
          <div class="btns" style="margin-top:10px">
            <button class="btn small ghost" id="sIntro">${w("replay_intro")}</button>
            <button class="btn small ghost" id="sOnb">${w("replay_onb")}</button>
          </div>
        </div>`
      + `<h2 class="sec">${w("push")}</h2><div class="panel" id="push">${this.me ? '<div class="skel short"></div>' : `<p class="muted">${w("need_profile")}</p>`}</div>`
      + `<h2 class="sec">${w("cache_t")}</h2><div class="panel"><button class="btn ghost wide" id="sClear">${w("clear_cache")}</button></div>`
      + `<div class="list">
        ${master ? `<a class="row link" href="#moder"><span class="nicon">🛡</span><b class="grow">${w("moder_t")}</b><span class="chev">›</span></a>` : ""}
        <a class="row link" href="#ideas"><span class="nicon">⭐</span><b class="grow">${w("ideas_t")}</b><span class="chev">›</span></a>
        <a class="row link" href="#help"><span class="nicon">❓</span><b class="grow">${w("help")}</b><span class="chev">›</span></a>
        <a class="row link" href="./"><span class="nicon">🏠</span><b class="grow">${w("site_t")}</b><span class="chev">›</span></a>
        <a class="row link" href="#share"><span class="nicon">📤</span><span class="grow"><b>${w("share_t")}</b><small class="muted">${w("share_s")}</small></span><span class="chev">›</span></a>
        <a class="row link" href="privacy.html"><span class="nicon">🔒</span><span class="grow"><b>${w("privacy_t")}</b><small class="muted">${w("privacy_s")}</small></span><span class="chev">›</span></a></div>`);

    const setPref = (patch) => { if (typeof Prefs !== "undefined") Prefs.set(patch); };
    for (const b of document.querySelectorAll("[data-th]")) b.onclick = () => {
      setPref({ theme: b.dataset.th });
      for (const x of document.querySelectorAll("[data-th]")) x.setAttribute("aria-pressed", x === b);
    };
    for (const b of document.querySelectorAll("[data-pal]")) b.onclick = () => {
      setPref({ palette: b.dataset.pal });
      for (const x of document.querySelectorAll("[data-pal]")) x.setAttribute("aria-pressed", x === b);
    };
    $("sIntro") && ($("sIntro").onclick = () => { if (typeof Effects !== "undefined") Effects.forgeIntro(() => {}, true); });
    for (const b of document.querySelectorAll("[data-l]")) b.onclick = () => setPref({ lang: b.dataset.l.toUpperCase() });
    for (const b of document.querySelectorAll("[data-era]")) b.onclick = () => {
      setPref({ consoleEra: b.dataset.era });
      for (const x of document.querySelectorAll("[data-era]")) x.setAttribute("aria-pressed", x === b);
    };
    for (const b of document.querySelectorAll("[data-clay]")) b.onclick = () => {
      setPref({ consoleLayout: b.dataset.clay });
      for (const x of document.querySelectorAll("[data-clay]")) x.setAttribute("aria-pressed", x === b);
    };
    for (const b of document.querySelectorAll("[data-cacc]")) b.onclick = () => {
      setPref({ consoleAccent: b.dataset.cacc });
      for (const x of document.querySelectorAll("[data-cacc]")) x.setAttribute("aria-pressed", x === b);
    };
    for (const b of document.querySelectorAll("[data-csfx]")) b.onclick = () => {
      setPref({ consoleSoundPack: b.dataset.csfx });
      for (const x of document.querySelectorAll("[data-csfx]")) x.setAttribute("aria-pressed", x === b);
    };
    $("sLarge").onchange = (e) => setPref({ largeText: e.target.checked });
    $("sCont").onchange = (e) => setPref({ highContrast: e.target.checked });
    $("sRed").onchange = (e) => setPref({ reduceMotion: e.target.checked });
    $("sSeas").onchange = (e) => setPref({ seasonal: e.target.checked });
    $("sOled").onchange = (e) => setPref({ consoleOledDim: e.target.checked });
    $("sSnd").onchange = (e) => setPref({ sound: e.target.checked });
    $("sVib").onchange = (e) => setPref({ vibration: e.target.checked });
    $("sOnb").onclick = () => { if (typeof Effects !== "undefined") Effects.onboardingModal(true); };
    $("sConGo").onclick = () => {
      setPref({ consoleMode: true });
      if (typeof ConsoleOS === "object") ConsoleOS.enter();
    };
    $("sClear").onclick = async () => {
      this.pixels.clear();
      for (const k of Object.keys(localStorage)) if (k.startsWith("px_") || k.startsWith("dl_cache")) localStorage.removeItem(k);
      if ("caches" in window) {
        for (const k of await caches.keys()) if (k.startsWith("game-")) await caches.delete(k);
      }
      this.toast(w("cache_cleared"));
    };
    if (this.me) Push.panel($("push"));
  },

  // ---------- Каталог и поиск ----------
  _kind: "all", _sort: "new", _q: "",
  async catalog() {
    const cat = this.cat || await Lavka.loadCatalog(); this.cat = cat;
    const ratings = await Lavka.ratings();
    this.page(this.head(w("tab_catalog")) + `<label class="search"><input id="cq" type="search" placeholder="${w("c_search")}" value="${esc(this._q)}" autocomplete="off"></label>
      <div class="chips sub" style="margin-bottom:8px">${["all", "games", "ports", "tools"].map(k => `<button class="chip" data-k="${k}" aria-pressed="${this._kind === k}">${w("c_" + k)}</button>`).join("")}</div>
      <div class="chips sub">${[["new", "sort_new"], ["rating", "sort_rating"], ["name", "sort_name"]].map(([s, lbl]) =>
        `<button class="chip small" data-sort="${s}" aria-pressed="${this._sort === s}">${w(lbl)}</button>`).join("")}</div>
      <div id="clist"></div>`);
    const draw = () => {
      const q = this._q.toLowerCase();
      let list = cat.apps.filter(a => (this._kind === "all" || (a.category || "games") === this._kind) &&
        (!q || [a.name, a.name_en, a.tagline, a.tagline_en, a.description, a.description_en].some(x => (x || "").toLowerCase().includes(q))));
      list = [...list].sort((a, b) => {
        if (this._sort === "rating") return ((ratings[b.id] && ratings[b.id].avg) || 0) - ((ratings[a.id] && ratings[a.id].avg) || 0);
        if (this._sort === "name") return Lavka.L(a, "name").localeCompare(Lavka.L(b, "name"));
        return String(b.updated || b.added || "").localeCompare(String(a.updated || a.added || ""));
      });
      $("clist").innerHTML = list.length ? `<div class="cat-grid">${list.map(a => {
        const art = Lavka.coverFor(a) || (a.poster ? Lavka.thumb(a.poster) : "") || Lavka.thumb((Lavka.promoFor(a)[0] || (a.screenshots || [])[0] || ""));
        const r = ratings[a.id], act = this._primaryAction(a);
        return `<article class="app-card tappable">
          <a class="ac-art" href="#app/${encodeURIComponent(a.id)}" style="background-image:url('${esc(art)}')">
            ${this._catLabel(a)}
            <div class="sc-chips">${r && r.count ? `<span>${Lavka.ratingHtml(r)}</span>` : ""}${a.size ? `<span>${esc(Lavka.fmtSize(a.size))}</span>` : ""}</div>
          </a>
          <div class="ac-body">
            <img class="icon sm" src="${esc(a.icon)}" alt="">
            <a class="grow" href="#app/${encodeURIComponent(a.id)}"><b>${esc(Lavka.L(a, "name"))}</b><small class="muted clamp2">${esc(Lavka.L(a, "tagline"))}</small></a>
            <a class="btn small" data-act="${esc(a.id)}" href="${esc(act.href)}">${act.play ? "▶ " : ""}${act.label}</a>
          </div>
        </article>`;
      }).join("")}</div>` : `<p class="empty">${w("c_none")}</p>`;
      for (const el of $("clist").querySelectorAll("[data-act]")) {
        el.addEventListener("click", () => {
          if (typeof Prefs !== "undefined") Prefs.addRecent(el.dataset.act);
          if (typeof ShopAch !== "undefined") ShopAch.unlock("first_install");
        });
      }
    };
    for (const b of document.querySelectorAll("[data-k]")) b.onclick = () => {
      this._kind = b.dataset.k; for (const x of document.querySelectorAll("[data-k]")) x.setAttribute("aria-pressed", x === b); draw();
    };
    for (const b of document.querySelectorAll("[data-sort]")) b.onclick = () => {
      this._sort = b.dataset.sort; for (const x of document.querySelectorAll("[data-sort]")) x.setAttribute("aria-pressed", x === b); draw();
    };
    $("cq").oninput = () => { this._q = $("cq").value.trim(); draw(); };
    draw();
  },
  async search() {
    const cat = this.cat || await Lavka.loadCatalog(); this.cat = cat;
    const ratings = await Lavka.ratings();
    this.page(this.head(w("search_t"), "#home") + `<label class="search"><input id="sq" type="search" placeholder="${w("c_search")}" autocomplete="off"></label><div id="sres"></div>`);
    const inp = $("sq"); inp.focus();
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      const list = (cat && cat.apps || []).filter(a => !q || [a.name, a.name_en, a.tagline, a.tagline_en, a.description, a.description_en].some(x => (x || "").toLowerCase().includes(q)));
      $("sres").innerHTML = list.length ? `<div class="list">${list.map(a => `<a class="row card-row" href="#app/${encodeURIComponent(a.id)}">
        <img class="icon sm" src="${esc(a.icon)}" alt=""><span class="grow"><b>${esc(Lavka.L(a, "name"))}</b><span class="muted clamp1">${esc(Lavka.L(a, "tagline"))}</span>
        <span class="meta">${Lavka.ratingHtml(ratings[a.id])} ${a.version_name ? esc(Lavka.t("version", { v: a.version_name })) : ""}</span></span><span class="chev">›</span></a>`).join("")}</div>`
        : `<div class="panel center"><img class="px" src="assets/mascot_idle.png" width="84" alt=""><p class="muted">${w("c_none")}</p></div>`;
    };
    inp.oninput = draw;
    draw();
  },
  async sharePage() {
    const url = this.site();
    this.page(this.head(w("share_t"), "#me") + `<div class="panel center pryanik">
      <img class="px" src="assets/qr.png" alt="QR" style="width:220px;border-radius:16px;margin:8px auto;display:block;background:#fff;padding:8px">
      <h2>${esc(Lavka.t("brand"))}</h2>
      <p class="muted">${w("share_qr_s")}</p>
      <p class="code">${esc(url)}</p>
      <div class="btns center">
        <button class="btn" id="shLink">${w("share_shop")}</button>
        <a class="btn ghost" href="assets/qr_card.png" download>${w("share_dl_card")}</a>
      </div>
    </div>`);
    $("shLink").onclick = () => this.share(Lavka.t("brand") + " — " + url, url);
  },
  async appPage(id) {
    this.page(this.head("", "#catalog") + '<div id="apage"><div class="skel"></div></div>');
    await AppPage.render($("apage"), id, { inApp: true });
  },

  // ---------- Помощь, О лавке, Дорожная карта — из каталога (те же, что в лавке на Android и на сайте) ----------
  async help() {
    const cat = this.cat || await Lavka.loadCatalog(); this.cat = cat;
    const groups = (cat && cat.help) || [];
    this.page(this.head(w("help"), "#me") + `<label class="search"><input id="hq" type="search" placeholder="${w("help_q")}" autocomplete="off"></label><div id="hl"></div>`);
    const draw = () => {
      const q = $("hq").value.trim().toLowerCase();
      $("hl").innerHTML = groups.map(g => {
        const hit = g.items.filter(it => !q || (Lavka.L(it, "q") + Lavka.L(it, "a")).toLowerCase().includes(q));
        return hit.length ? `<h2 class="sec">${esc(Lavka.L(g, "title"))}</h2><div class="list">` + hit.map(it =>
          `<details class="faq"><summary>${esc(Lavka.L(it, "q"))}</summary><div class="a">${Lavka.md(Lavka.L(it, "a"))}</div></details>`).join("") + `</div>` : "";
      }).join("") || `<p class="empty">${w("c_none")}</p>`;
    };
    $("hq").oninput = draw;
    draw();
  },
  async about() {
    const cat = this.cat || await Lavka.loadCatalog(); this.cat = cat;
    const h = cat && cat.store && cat.store.history && cat.store.history[0];
    const ver = (cat && cat.store && cat.store.version_name) || (h && h.version_name) || "5.5.0";
    this.page(this.head(w("about_t"), "#me") + `<div class="panel center"><img class="px" src="assets/stamp_256.png" alt="" width="96">
        <h2>${esc(Lavka.t("brand"))}</h2>
        <button type="button" class="ver-tap" id="aboutVer">v${esc(ver)}</button>
        <p>${esc(w("about_text"))}</p></div>
      <div class="list">${w("about_pts").map(t => { const [k, d] = t.split(" — ");
        return `<div class="row"><span class="nicon" style="color:var(--gold-text)">${Lavka.shoe.replace("<svg", '<svg width="20" height="20"')}</span><span class="grow"><b>${esc(k)}</b> — ${esc(d)}</span></div>`; }).join("")}</div>
      ${h ? `<h2 class="sec">${w("whatsnew")} · v${esc(h.version_name)}</h2><div class="panel">${AppPage.changes(h)}</div>` : ""}
      <div class="btns"><a class="btn" href="#roadmap">${w("road_t")}</a><a class="btn ghost" href="#ideas">${w("ideas_t")}</a></div>`);
    let taps = 0;
    $("aboutVer").onclick = (ev) => {
      taps++;
      if (typeof Sfx !== "undefined") Sfx.secretTap(taps);
      if (typeof Effects !== "undefined" && Effects.burst) {
        const r = ev.currentTarget.getBoundingClientRect();
        Effects.burst(r.left + r.width / 2, r.top + r.height / 2, taps >= 7 ? 20 : 6, taps >= 5);
      }
      if (taps >= 3 && taps < 7) this.toast(w("secret_clue"));
      if (taps >= 7) {
        taps = 0;
        if (typeof ShopAch !== "undefined") ShopAch.unlock("secret");
      }
    };
  },
  async roadmap() {
    const cat = this.cat || await Lavka.loadCatalog(); this.cat = cat;
    const items = (cat && cat.roadmap) || [];
    let html = this.head(w("road_t"), "#me") + `<div class="panel tip">${esc(w("road_tip"))}</div>
      <a class="btn wide" href="#ideas" style="margin-bottom:8px">⭐ ${w("ideas_t")}</a>`;
    for (const [st, title] of [["now", w("st_now")], ["soon", w("st_soon")], ["idea", w("st_idea")], ["done", w("st_done_r")]]) {
      const list = items.filter(r => r.status === st);
      if (list.length) html += `<h2 class="sec">${title}</h2><div class="list">${list.map(r => `<div class="row"><span class="dotst st-${st}"></span>
        <span class="grow"><b>${esc(Lavka.L(r, "title"))}</b>${r.note ? `<small class="muted">${esc(Lavka.L(r, "note"))}</small>` : ""}</span></div>`).join("")}</div>`;
    }
    html += `<div id="rdone"></div>`;
    this.page(html);
    try {
      const d = await this.rpc("ideas_done", { p_limit: 10 });
      if (d.length) $("rdone").innerHTML = `<h2 class="sec">${w("done_ideas")}</h2><div class="list">${d.map(x => `<a class="row link" href="#idea/${x.id}">
        <span class="dotst st-done"></span><span class="grow"><b>${esc(x.title)}</b>${x.nick ? `<small class="muted">${w("by_idea", { n: esc(x.nick) })}</small>` : ""}</span><span class="chev">›</span></a>`).join("")}</div>`;
    } catch (e) { /* без этого блока */ }
  },

  // ---------- Модерация (мастер): жалобы на отзывы, посты, комментарии и фото — как на Android ----------
  async moder() {
    if (!(this.info && this.info.is_master)) { location.hash = "#me"; return; }
    const list = await this.rpc("master_queue", this.auth());
    this.page(this.head(w("moder_t"), "#me") + (list.length ? `<div class="list">${list.map((m, n) => `<div class="row wrap" data-n="${n}">
        <span class="grow"><span class="nm"><span class="badge">${w("mk_" + m.kind)}</span><b>${esc(m.nick)}</b>
        ${m.reports ? `<small class="muted">${w("reports_n", { n: m.reports })}</small>` : ""}${m.hidden ? `<span class="badge new">${w("hidden_l")}</span>` : ""}</span>
        <span class="clamp2">${esc(m.body || "")}</span></span>
        <div class="acts"><button class="btn small ghost" data-h="${m.hidden ? 0 : 1}">${m.hidden ? w("unhide") : w("hide")}</button></div></div>`).join("")}</div>`
      : `<p class="empty">${w("moder_empty")}</p>`));
    for (const b of document.querySelectorAll("[data-h]")) b.onclick = () => this.act(b, async () => {
      const m = list[+b.closest("[data-n]").dataset.n], on = b.dataset.h === "1";
      const call = { review: ["master_hide", { p_review_id: m.item_id }], post: ["master_hide_post", { p_post: m.item_id }],
        comment: ["master_hide_comment", { p_comment: m.item_id }], avatar: ["master_hide_avatar", { p_target: m.app_id }] }[m.kind];
      await this.rpc(call[0], this.auth({ ...call[1], p_hidden: on })); this.moder();
    });
  },
  // «Где умирают игроки» (мастеру): по каждому режиму — сколько дошло до волны и сколько на ней пало.
  async deaths() {
    if (!(this.info && this.info.is_master)) { location.hash = "#me"; return; }
    const rows = await this.rpc("master_death_stats", this.auth({ p_game: "brick-tower", p_days: 90 }));
    if (!rows.length) { this.page(this.head(w("deaths_t"), "#me") + `<p class="empty">${w("deaths_empty")}</p>`); return; }
    let html = this.head(w("deaths_t"), "#me") + `<p class="muted">${w("deaths_note")}</p>`;
    for (const mode of ["campaign", "endless", "daily"]) {
      const rs = rows.filter(r => r.mode === mode);
      if (!rs.length) continue;
      const total = rs.reduce((a, r) => a + r.died + r.won, 0);
      const maxW = Math.max(...rs.map(r => r.wave));
      const by = Object.fromEntries(rs.map(r => [r.wave, r]));
      let left = total, bars = "";
      const peak = Math.max(...rs.map(r => r.died), 1);
      for (let wv = 1; wv <= maxW; wv++) {
        const r = by[wv] || { died: 0, won: 0 };
        bars += `<div class="row" style="gap:10px;min-height:0;padding:4px 12px"><span style="width:2.4em;text-align:right" class="muted">${wv}</span>
          <span class="grow"><i style="display:block;height:12px;border-radius:6px;background:var(--brick);width:${Math.max(r.died ? 4 : 0, 100 * r.died / peak)}%"></i></span>
          <span style="width:9em;text-align:right">${r.died ? w("deaths_died") + " " + r.died : ""}${r.won ? " · " + w("deaths_won") + " " + r.won : ""}</span>
          <span class="muted" style="width:6em;text-align:right">${w("deaths_reached")} ${left}</span></div>`;
        left -= r.died + r.won;
      }
      html += `<h2 class="sec">${w("m_" + mode)} · ${total}</h2><div class="list">${bars}</div>`;
    }
    this.page(html);
  },
  async week() {
    if (this.needProfile()) return;
    const s = await this.rpc("week_summary", this.auth());
    const bestVal = s.best ?? (s.box_best != null ? ptsTxt(s.box_best) : "—");
    const bestLbl = (s.best == null && s.box_best != null) ? w("bx_arcade") : w("w_best");
    const frPlace = s.friends_place ?? s.box_friends_place ?? "—";
    const cells = [[s.runs, w("w_runs")], [s.wins, w("w_wins")], [bestVal, bestLbl], [s.kills, w("w_kills")],
      [this.dur(s.seconds || 0), w("w_time")], [s.likes, w("w_likes")], [s.friends, w("w_friends")], [frPlace, w("w_place")]];
    this.page(this.head(w("week"), "#me") + `<div class="panel"><div class="stats">${cells.map(c => `<div><b>${esc(c[0])}</b><span>${c[1]}</span></div>`).join("")}</div>
      ${s.top_friend ? `<p class="center">${w("w_top", { n: esc(s.top_friend.nick), r: s.top_friend.runs })}</p>` : ""}
      <canvas id="wcard" width="1080" height="1350" class="wcard"></canvas>
      <button class="btn wide" id="wShare">${w("w_share")}</button></div>`);
    const cv = $("wcard");
    await Card.week(cv, this.me, s, cells);
    $("wShare").onclick = () => cv.toBlob(async (b) => {
      const file = new File([b], "levsha-week.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: Lavka.t("brand") + " — " + this.site() }).catch(() => {});
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = file.name; a.click(); }
    });
  },

  // ---------- «я здесь» ----------
  here() {
    if (!this.me || document.hidden) return;
    const pf = Lavka.platform() === "ios" ? "iphone" : "web";
    this.rpc("presence_set", this.auth({ p_game: null, p_platform: pf })).catch(() => {});
  },
  ping() {
    let id = Lavka.store("install_id");
    if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); Lavka.store("install_id", id); }
    this.rpc("install_ping", { p_install: id, p_platform: Lavka.platform() === "ios" ? "iphone" : "web", p_ver: "web" }).catch(() => {});
  },

  async init() {
    Lavka.init();
    this.load();
    for (const el of document.querySelectorAll("[data-w]")) el.textContent = w(el.dataset.w);
    document.addEventListener("lavka:lang", () => { for (const el of document.querySelectorAll("[data-w]")) el.textContent = w(el.dataset.w); this.route(); });
    addEventListener("hashchange", () => this.route());
    // жест «назад»: провести пальцем от левого края экрана вправо
    let sx = null, sy = 0;
    addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX < 24 ? t.clientX : null; sy = t.clientY; }, { passive: true });
    addEventListener("touchend", (e) => {
      if (sx === null) return;
      const t = e.changedTouches[0];
      if (t.clientX - sx > 80 && Math.abs(t.clientY - sy) < 60 && location.hash && location.hash !== "#home") history.back();
      sx = null;
    }, { passive: true });
    $("bell").onclick = () => { location.hash = this.me ? "#notes" : "#me"; };
    this.cat = await Lavka.loadCatalog();
    if (this.me) await this.refreshMe();
    if (typeof Prefs !== "undefined") {
      Prefs.apply();
      if (this.me) await Prefs.syncFromCloud();
    }
    if (typeof Effects !== "undefined") {
      Effects.forgeIntro(() => {
        if (!(typeof Prefs !== "undefined" && Prefs.get().consoleMode)) Effects.onboardingModal(false);
      });
    }
    this.route();
    this.ping(); this.here(); this.checkNotes();
    setInterval(() => { this.here(); this.checkNotes(); }, 120000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { this.here(); this.checkNotes(); } });
  },
};

// ---------- Уведомления на устройстве (Web Push) ----------
const Push = {
  supported() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; },
  b64u(s) { const p = "=".repeat((4 - s.length % 4) % 4); const b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); },
  prefs() {
    const def = { kinds: KINDS.concat(App.info && App.info.is_master ? ["idea_new"] : []), quiet: true };
    try { return JSON.parse(Lavka.store("push_prefs") || "null") || def; } catch (e) { return def; }
  },
  /** Служба сайта (sw.js); если браузер её не запустил — не ждём вечно. */
  async reg() {
    if (!this.supported()) return null;
    const r = await navigator.serviceWorker.getRegistration().catch(() => null);
    if (r && r.active) return r;
    return Promise.race([navigator.serviceWorker.ready, new Promise(ok => setTimeout(() => ok(null), 4000))]);
  },
  async sub() { const r = await this.reg(); return r ? r.pushManager.getSubscription() : null; },
  async on() {
    const key = await App.rpc("push_key");
    if (!key) throw new Error(w("push_soon"));
    const reg = await this.reg();
    if (!reg) throw new Error(w("push_no"));
    const perm = await Notification.requestPermission();
    if (perm !== "granted") throw new Error(w(perm === "default" ? "push_dismissed" : "push_denied"));
    const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: this.b64u(key) });
    await this.send(s);
  },
  async send(s) {
    const j = s.toJSON(), p = this.prefs();
    await App.rpc("push_subscribe", App.auth({ p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth,
      p_kinds: p.kinds, p_quiet: p.quiet, p_lang: Lavka.lang }));
  },
  async off(silent) {
    try {
      const s = await this.sub();
      if (s) { await App.rpc("push_unsubscribe", { p_endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); }
    } catch (e) { if (!silent) App.toast(e.message); }
  },
  async panel(box) {
    const ios = Lavka.platform() === "ios";
    if (!this.supported()) { box.innerHTML = `<p class="muted">${ios && !Lavka.standalone() ? w("push_ios") : w("push_no")}</p>`; return; }
    const reg = await this.reg();
    if (!reg) { box.innerHTML = `<p class="muted">${w("push_no")}</p>`; return; }
    const s = await reg.pushManager.getSubscription().catch(() => null), p = this.prefs();
    const denied = Notification.permission === "denied";
    box.innerHTML = (s ? `<p>✅ ${w("push_ok")}</p>` : `<p class="muted">${denied ? w("push_denied") : ios ? w("push_ios") : ""}</p>`)
      + KINDS.map(k => `<label class="switch"><span>${w("k_" + k)}</span><input type="checkbox" data-k="${k}" ${p.kinds.includes(k) ? "checked" : ""}><i></i></label>`).join("")
      + (App.info && App.info.is_master ? `<label class="field"><span>${w("k_idea_new")}</span><select class="inp" id="ideaMode">
          ${[["idea_new", w("idea_hourly")], ["idea_digest", w("idea_daily")], ["", w("idea_never")]].map(([v, t]) =>
            `<option value="${v}" ${(v ? p.kinds.includes(v) : !p.kinds.some(k => k.startsWith("idea_n") || k === "idea_digest")) ? "selected" : ""}>${t}</option>`).join("")}</select></label>` : "")
      + `<label class="switch"><span>${w("quiet")}</span><input type="checkbox" id="quiet" ${p.quiet ? "checked" : ""}><i></i></label>`
      + `<button class="btn wide ${s ? "ghost" : ""}" id="pushBtn" ${denied ? "disabled" : ""}>${s ? w("push_off") : w("push_on")}</button>`;
    const savePrefs = async () => {
      const np = { kinds: [...box.querySelectorAll("[data-k]")].filter(c => c.checked).map(c => c.dataset.k), quiet: $("quiet").checked };
      if ($("ideaMode") && $("ideaMode").value) np.kinds.push($("ideaMode").value);
      Lavka.store("push_prefs", JSON.stringify(np));
      const cur = await this.sub().catch(() => null);
      if (cur) await this.send(cur).catch(e => App.toast(e.message));
    };
    for (const c of box.querySelectorAll("input, select")) c.onchange = savePrefs;
    $("pushBtn").onclick = (e) => App.act(e.target, async () => {
      if (s) await this.off(); else { await this.on(); App.toast(w("push_ok")); }
      this.panel(box);
    });
  },
};

// ---------- Своё фото: обрезка в квадрат, пиксельный значок 32×32 и фото для друзей ----------
const Photo = {
  async open(file, box) {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = URL.createObjectURL(file); });
    box.innerHTML = `<div class="cropwrap"><canvas id="cc" width="320" height="320"></canvas><canvas id="cp" width="32" height="32" class="px"></canvas></div>
      <input type="range" id="cz" min="1" max="3" step="0.01" value="1" aria-label="zoom">
      <label class="switch"><span>${w("photo_real")}</span><input type="checkbox" id="creal" checked><i></i></label>
      <button class="btn wide" id="cgo">${w("photo_save")}</button>`;
    const cc = $("cc"), cx = cc.getContext("2d"), cp = $("cp");
    let zoom = 1, dx = 0, dy = 0;
    const side = Math.min(img.width, img.height);
    const draw = () => {
      const s = side / zoom;
      const maxX = (img.width - s) / 2, maxY = (img.height - s) / 2;
      dx = Math.max(-maxX, Math.min(maxX, dx)); dy = Math.max(-maxY, Math.min(maxY, dy));
      const sx = (img.width - s) / 2 + dx, sy = (img.height - s) / 2 + dy;
      cx.imageSmoothingQuality = "high";
      cx.drawImage(img, sx, sy, s, s, 0, 0, 320, 320);
      this.pixelize(cc, cp);
    };
    $("cz").oninput = () => { zoom = +$("cz").value; draw(); };
    let drag = null;
    cc.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; cc.setPointerCapture(e.pointerId); };
    cc.onpointermove = (e) => {
      if (!drag) return;
      const k = side / zoom / cc.clientWidth;
      dx -= (e.clientX - drag[0]) * k; dy -= (e.clientY - drag[1]) * k; drag = [e.clientX, e.clientY]; draw();
    };
    cc.onpointerup = () => { drag = null; };
    draw();
    $("cgo").onclick = (e) => App.act(e.target, async () => {
      const pixel = cp.toDataURL("image/png").split(",")[1];
      let orig = null;
      if ($("creal").checked) {
        const big = document.createElement("canvas"); big.width = big.height = 256;
        big.getContext("2d").drawImage(cc, 0, 0, 256, 256);
        for (let q = 0.85; q >= 0.4; q -= 0.1) {   // заново нарисованная картинка — без EXIF и координат
          orig = big.toDataURL("image/jpeg", q).split(",")[1];
          if (orig.length * 0.75 <= 80000) break;
        }
      }
      const r = await App.rpc("avatar_put", App.auth({ p_pixel: pixel, p_orig: orig }));
      App.me.photo_ver = r.photo_ver; App.save();
      const pxUri = Lavka.safeDataImg("image/png", pixel);
      if (pxUri) {
        App.pixels.set(App.me.id + "_" + r.photo_ver, pxUri);
        Lavka.store("px_" + App.me.id + "_" + r.photo_ver, pxUri);
      }
      App.toast("✓"); location.hash = "#me";
    });
  },
  /** Как в лавке на Android: уменьшить, добавить сочности, раскрасить цветами палитры бренда. */
  pixelize(src, dst) {
    const d = dst.getContext("2d");
    d.imageSmoothingEnabled = true; d.imageSmoothingQuality = "high";
    d.drawImage(src, 0, 0, 32, 32);
    const im = d.getImageData(0, 0, 32, 32), a = im.data;
    const ct = (v) => Math.max(0, Math.min(1, (v - 0.5) * 1.12 + 0.5));
    for (let i = 0; i < a.length; i += 4) {
      let r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255;
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      r = ct(l + (r - l) * 1.25); g = ct(l + (g - l) * 1.25); b = ct(l + (b - l) * 1.25);
      const R = r * 255 | 0, G = g * 255 | 0, B = b * 255 | 0;
      let best = PALETTE[0], bestD = Infinity;
      for (const p of PALETTE) {
        const pr = p >> 16 & 255, pg = p >> 8 & 255, pb = p & 255, rm = (R + pr) / 2;
        const dist = ((512 + rm) * (R - pr) ** 2) / 256 + 4 * (G - pg) ** 2 + ((767 - rm) * (B - pb) ** 2) / 256;
        if (dist < bestD) { bestD = dist; best = p; }
      }
      a[i] = best >> 16 & 255; a[i + 1] = best >> 8 & 255; a[i + 2] = best & 255; a[i + 3] = 255;
    }
    d.putImageData(im, 0, 0);
  },
};

// ---------- Картинка «Итоги недели» ----------
const Card = {
  img(src) { return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); },
  async week(cv, me, s, cells) {
    await document.fonts.ready.catch(() => {});
    const c = cv.getContext("2d"), W0 = cv.width, H0 = cv.height;
    const g = c.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, "#2B140A"); g.addColorStop(1, "#140B07");
    c.fillStyle = g; c.fillRect(0, 0, W0, H0);
    c.imageSmoothingEnabled = false;
    const kr = await this.img("assets/kremlin_px.png");
    if (kr) { c.globalAlpha = 0.35; c.drawImage(kr, 0, 0, W0, W0 * kr.height / kr.width); c.globalAlpha = 1; }
    const av = await this.img(App.pixels.get(me.id + "_" + me.photo_ver) || `assets/av/${me.avatar || "levsha"}.png`);
    if (av) c.drawImage(av, 80, 120, 200, 200);
    c.fillStyle = "#FBE2B8"; c.font = "900 76px Nunito, sans-serif"; c.fillText(me.nick, 310, 220);
    c.fillStyle = "#F2B531"; c.font = "800 44px Nunito, sans-serif"; c.fillText(w("week"), 310, 285);
    c.font = "800 40px Nunito, sans-serif";
    cells.forEach((cell, i) => {
      const x = 80 + (i % 2) * 470, y = 420 + Math.floor(i / 2) * 200;
      c.fillStyle = "rgba(251,226,184,.08)"; c.beginPath(); c.roundRect ? c.roundRect(x, y, 440, 170, 28) : c.rect(x, y, 440, 170); c.fill();
      c.fillStyle = "#F2B531"; c.font = "900 72px Nunito, sans-serif"; c.fillText(String(cell[0]), x + 32, y + 92);
      c.fillStyle = "#C9A27A"; c.font = "700 34px Nunito, sans-serif"; c.fillText(cell[1], x + 32, y + 140);
    });
    const st = await this.img("assets/stamp_256.png");
    if (st) c.drawImage(st, W0 - 210, H0 - 210, 150, 150);
    c.fillStyle = "#FBE2B8"; c.font = "900 46px Nunito, sans-serif"; c.fillText(Lavka.t("brand"), 80, H0 - 120);
    c.fillStyle = "#C9A27A"; c.font = "700 30px Nunito, sans-serif"; c.fillText("lichinuss.github.io/levsha71", 80, H0 - 72);
  },
};

const Site = { downloads: () => Lavka.downloads() };

// запуск — когда подключены все файлы (ideas.js добавляет свои разделы)
if (document.getElementById("app")) document.addEventListener("DOMContentLoaded", () => App.init());
