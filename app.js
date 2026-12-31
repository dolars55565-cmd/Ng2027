/* ============================================================
   Логика новогоднего сайта
   ============================================================ */
(function () {
  "use strict";

  const CFG = typeof CONFIG !== "undefined" ? CONFIG : { recipients: [], together: {}, year: new Date().getFullYear() + 1 };
  const STORAGE_KEY = "ny_wishes_" + CFG.year;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Мелкие помощники ---------- */

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function safe(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  }

  function getWishes() {
    const raw = safe(() => localStorage.getItem(STORAGE_KEY), null);
    if (!raw) return [];
    const parsed = safe(() => JSON.parse(raw), []);
    return Array.isArray(parsed) ? parsed.filter(w => w && typeof w.text === "string" && w.text.trim()) : [];
  }

  function storeWishes(list) {
    return safe(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); return true; }, false);
  }

  function formatDate(ts) {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* пробуем запасной способ */ }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ---------- Иконки ---------- */

  const svg = (inner) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  const ICONS = {
    heart: svg('<path d="M12 20.3s-7.6-4.6-9.7-9.2A5.2 5.2 0 0 1 12 6.7a5.2 5.2 0 0 1 9.7 4.4c-2.1 4.6-9.7 9.2-9.7 9.2Z"/>'),
    flower: svg('<circle cx="12" cy="12" r="2.4"/><path d="M12 9.6c0-2.8-1.4-4.6 0-6.1 1.4 1.5 0 3.3 0 6.1ZM12 14.4c0 2.8 1.4 4.6 0 6.1-1.4-1.5 0-3.3 0-6.1ZM9.6 12c-2.8 0-4.6-1.4-6.1 0 1.5 1.4 3.3 0 6.1 0ZM14.4 12c2.8 0 4.6 1.4 6.1 0-1.5-1.4-3.3 0-6.1 0ZM10.3 10.3c-2-2-3.9-2.6-4.3-4.3 1.7.4 2.3 2.3 4.3 4.3ZM13.7 13.7c2 2 3.9 2.6 4.3 4.3-1.7-.4-2.3-2.3-4.3-4.3ZM13.7 10.3c2-2 2.6-3.9 4.3-4.3-.4 1.7-2.3 2.3-4.3 4.3ZM10.3 13.7c-2 2-2.6 3.9-4.3 4.3.4-1.7 2.3-2.3 4.3-4.3Z"/>'),
    star: svg('<path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3 7.6 14 3 9.6l6.3-.8L12 3Z"/>'),
    mug: svg('<path d="M4 8h12v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M16 9.5h1.6a2.9 2.9 0 0 1 0 5.8H16"/><path d="M8 4.5c-.6.9-.6 1.6 0 2.4M12 4.5c-.6.9-.6 1.6 0 2.4"/>'),
    home: svg('<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.6V20h13V9.6"/><path d="M10 20v-5.5h4V20"/>'),
    gift: svg('<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5"/><path d="M12 8.5V20"/><path d="M12 8.5S10.8 4 8.4 4a2.2 2.2 0 0 0 0 4.5H12Zm0 0s1.2-4.5 3.6-4.5a2.2 2.2 0 0 1 0 4.5H12Z"/>'),
    tree: svg('<path d="M12 3 7 10h3l-4 6h4l-2 4h8l-2-4h4l-4-6h3L12 3Z"/>'),
    snowflake: svg('<path d="M12 2.5v19M3.8 7.3l16.4 9.4M20.2 7.3 3.8 16.7"/><path d="M9.5 4 12 6.5 14.5 4M9.5 20 12 17.5l2.5 2.5M4 11.2l3.4-1-1 3.4M20 12.8l-3.4 1 1-3.4M20 11.2l-3.4-1 1 3.4M4 12.8l3.4 1-1-3.4"/>'),
    sparkle: svg('<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z"/><path d="M19 16c.3 2 1 2.7 3 3-2 .3-2.7 1-3 3-.3-2-1-2.7-3-3 2-.3 2.7-1 3-3Z"/>')
  };
  const iconSvg = (name) => ICONS[name] || ICONS.star;

  /* ---------- Снег ---------- */

  // Пастельные снежинки-блестки — чтобы было видно на светлом фоне
  const SNOW_COLORS = ["#9db8e8", "#b9a5e6", "#ec9fbd", "#eec27f", "#8fc9e8"];

  function initSnow() {
    const canvas = $("#snow");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0, flakes = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(30, Math.min(150, Math.round((w * h) / 15000)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    }

    function makeFlake(anywhere) {
      const depth = Math.random();
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: 0.9 + depth * 2.6,
        speed: 0.35 + depth * 1.15,
        drift: 0.35 + Math.random() * 0.8,
        sway: Math.random() * Math.PI * 2,
        alpha: 0.4 + depth * 0.5,
        color: SNOW_COLORS[Math.floor(Math.random() * SNOW_COLORS.length)],
        depth
      };
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        if (!reduceMotion) {
          f.sway += 0.012;
          f.y += f.speed;
          f.x += Math.sin(f.sway) * f.drift * 0.5 + 0.12 * f.depth;
          if (f.y - f.r > h) { f.y = -6; f.x = Math.random() * w; }
          if (f.x > w + 8) f.x = -8;
          if (f.x < -8) f.x = w + 8;
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop() {
      draw();
      if (!reduceMotion) requestAnimationFrame(loop);
    }

    resize();
    loop();
    let t;
    window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { resize(); if (reduceMotion) draw(); }, 150); });
  }

  /* ---------- Конфетти ---------- */

  const confettiState = { particles: [], running: false, last: 0 };
  const CONFETTI_COLORS = ["#f39ab6", "#f6c66d", "#7fd6ad", "#7fb9ef", "#b79bea", "#ffab7a", "#ffffff"];

  function initConfetti() {
    const canvas = $("#confetti");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function tick(now) {
      const dt = Math.min(40, now - confettiState.last || 16);
      confettiState.last = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const alive = [];
      for (const p of confettiState.particles) {
        p.life -= dt;
        if (p.life <= 0) continue;
        p.vy += 0.00045 * dt * 60 * 0.5;
        p.vx *= 0.992;
        p.vy *= 0.992;
        p.x += p.vx * dt * 0.06 * 10;
        p.y += p.vy * dt * 0.06 * 10;
        p.rot += p.vr * dt * 0.06;
        p.x += Math.sin((p.life + p.seed) * 0.01) * 0.4;
        const alpha = Math.min(1, p.life / 700);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
        alive.push(p);
      }
      confettiState.particles = alive;
      if (alive.length) {
        requestAnimationFrame(tick);
      } else {
        confettiState.running = false;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }

    window.NYConfetti = function burst(x, y, count) {
      if (reduceMotion) return;
      const n = count || 90;
      const cx = x === undefined ? window.innerWidth / 2 : x;
      const cy = y === undefined ? window.innerHeight * 0.4 : y;
      for (let i = 0; i < n; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 11;
        confettiState.particles.push({
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 6,
          w: 6 + Math.random() * 7,
          h: 8 + Math.random() * 9,
          vr: (Math.random() - 0.5) * 0.4,
          rot: Math.random() * Math.PI,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          life: 2400 + Math.random() * 1600,
          maxLife: 4000,
          seed: Math.random() * 1000,
          round: Math.random() < 0.22
        });
      }
      if (!confettiState.running) {
        confettiState.running = true;
        confettiState.last = performance.now();
        requestAnimationFrame(tick);
      }
    };
  }

  function celebrate(x, y, count) {
    if (window.NYConfetti) window.NYConfetti(x, y, count);
  }

  /* ---------- Модальное окно ---------- */

  let lastFocused = null;
  let currentModalOptions = null;

  function openModal(contentNode, opts) {
    const modal = $("#modal");
    const holder = $("#modalContent");
    if (!modal || !holder) return;
    // Если поверх открытого окна показываем новое (например, поздравление после выбора),
    // запоминаем элемент, с которого всё началось на странице, — на него и вернём фокус
    const openNow = modal.classList.contains("is-open");
    if (!openNow || !modal.contains(document.activeElement)) lastFocused = document.activeElement;
    currentModalOptions = opts || null;
    holder.replaceChildren(contentNode);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    const dialog = $(".modal__dialog", modal);
    if (dialog) dialog.scrollTop = 0;
    const closeBtn = $(".modal__close", modal);
    if (closeBtn) {
      closeBtn.hidden = !!(opts && opts.required);
      if (!opts || !opts.required) closeBtn.focus({ preventScroll: true });
    }
    if (opts && opts.required) {
      // В обязательном окне сразу ставим фокус на первый вариант выбора
      const firstChoice = $(".who-card", holder);
      if (firstChoice) firstChoice.focus({ preventScroll: true });
    }
    if (opts && typeof opts.afterOpen === "function") opts.afterOpen();
  }

  function closeModal(force) {
    const modal = $("#modal");
    if (!modal || !modal.classList.contains("is-open")) return;
    if (currentModalOptions && currentModalOptions.required && !force) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    currentModalOptions = null;
    const target = lastFocused;
    lastFocused = null;
    if (target && typeof target.focus === "function" && document.contains(target) && target.offsetParent !== null) {
      target.focus({ preventScroll: true });
    }
    // Убираем якорь открытого поздравления, чтобы обновление страницы не открывало окно заново
    if (document.body.dataset.page === "home" && /^#(greet|wish|who)/.test(location.hash)) {
      safe(() => history.replaceState(null, "", location.pathname + location.search), null);
    }
  }

  function setupModal() {
    const modal = $("#modal");
    if (!modal) return;
    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (!modal.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        // Обязательное окно выбора нельзя закрыть по Esc
        if (currentModalOptions && currentModalOptions.required) { e.preventDefault(); return; }
        closeModal();
        return;
      }
      if (e.key !== "Tab") return;
      // Держим фокус внутри открытого окна
      const dialog = $(".modal__dialog", modal);
      if (!dialog) return;
      const focusables = $$('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
        .filter(n => n.offsetParent !== null || n === document.activeElement);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------- Пожелания в модальном окне ---------- */

  function samePerson(a, b) {
    const norm = (s) => String(s || "").toLocaleLowerCase("ru").replace(/ё/g, "е").trim();
    const x = norm(a);
    const y = norm(b);
    if (!x || !y) return true; // подпись не указана — считаем, что это хозяин таблички
    return x === y || x.includes(y) || y.includes(x);
  }

  function buildWishArea(recipient) {
    const area = el("div", "wish-area");
    // Показываем пожелание от хозяина таблички (если писал кто-то другой — даём чистую форму,
    // чтобы, например, Алёна могла написать пожелание за маму)
    const existing = getWishes().filter(w => w.recipientId === recipient.id && samePerson(w.from, recipient.name)).pop();

    function renderForm(initialText, initialFrom, editId) {
      area.replaceChildren();
      const editingId = editId || null;
      const form = el("form", "wish-form");
      form.noValidate = true;

      form.appendChild(el("h3", "wish-form__title", "Напиши мне пожелание"));
      form.appendChild(el("p", "wish-form__hint", "Оно появится внизу страницы, в разделе «Пожелания». Потом его можно будет изменить или скопировать."));

      const labelFor = el("label", "field");
      const labelTop = el("span", "field__label");
      labelTop.appendChild(el("span", "", "От кого пожелание"));
      const who = el("input", "field__input");
      who.type = "text";
      who.name = "from";
      who.maxLength = 60;
      who.autocomplete = "name";
      who.placeholder = "Например: " + recipient.name;
      who.value = initialFrom !== undefined ? initialFrom : recipient.name;
      who.setAttribute("aria-label", "От кого пожелание");
      labelTop.appendChild(el("em", "", "необязательно"));
      labelFor.appendChild(labelTop);
      labelFor.appendChild(who);
      form.appendChild(labelFor);

      const labelText = el("label", "field");
      const labelTextTop = el("span", "field__label");
      labelTextTop.appendChild(el("span", "", "Пожелание"));
      const counter = el("em", "counter", "0 / 1000");
      labelTextTop.appendChild(counter);
      labelText.appendChild(labelTextTop);
      const textarea = el("textarea", "field__input");
      textarea.name = "wish";
      textarea.maxLength = 1000;
      textarea.rows = 5;
      textarea.required = true;
      textarea.placeholder = "Пиши всё, что хочется сказать...";
      textarea.value = initialText || "";
      labelText.appendChild(textarea);
      form.appendChild(labelText);

      const row = el("div", "wish-form__row");
      const status = el("p", "wish-status");
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      const submit = el("button", "btn btn--red", "Сохранить пожелание");
      submit.type = "submit";
      row.appendChild(status);
      row.appendChild(submit);
      form.appendChild(row);

      function updateCounter() {
        const len = textarea.value.length;
        counter.textContent = len + " / 1000";
        counter.classList.toggle("is-near", len > 900);
      }
      textarea.addEventListener("input", () => { updateCounter(); if (status.textContent) { status.textContent = ""; status.className = "wish-status"; } });
      updateCounter();

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = textarea.value.trim();
        if (text.length < 2) {
          status.textContent = "Напиши хотя бы пару слов 🙂";
          status.className = "wish-status is-err";
          textarea.focus();
          return;
        }
        const from = who.value.trim().slice(0, 60);
        let list = getWishes();
        const old = editingId ? list.find(x => x.id === editingId) : null;
        // Если форму открыли для редактирования — заменяем старую запись, а не плодим дубли
        if (old) list = list.filter(x => x.id !== editingId);
        const wish = {
          id: editingId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)),
          recipientId: recipient.id,
          recipientName: recipient.name,
          role: recipient.role,
          from: from,
          text: text,
          ts: old ? old.ts : Date.now(),
          editedAt: old ? Date.now() : null
        };
        list.push(wish);
        if (!storeWishes(list)) {
          status.textContent = "Не получилось сохранить: браузер запретил хранилище. Скопируй текст вручную.";
          status.className = "wish-status is-err";
          return;
        }
        renderSaved(wish);
        renderWishesSection();
        // Окно могло прокрутиться вниз — мягко возвращаем к началу блока с пожеланием
        requestAnimationFrame(() => area.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" }));
        const rect = submit.getBoundingClientRect();
        celebrate(rect.left + rect.width / 2, rect.top, 80);
      });

      area.appendChild(form);
      return { textarea, who };
    }

    function renderSaved(wish) {
      area.replaceChildren();
      const box = el("div", "wish-saved");
      box.appendChild(el("p", "wish-saved__head", "✓ Пожелание сохранено — спасибо!"));
      box.setAttribute("role", "status");
      const meta = el("p", "wish-form__hint", "От: " + (wish.from || recipient.name) + " · " + formatDate(wish.ts) + (wish.editedAt ? " · изменено" : ""));
      meta.style.marginTop = "4px";
      box.appendChild(meta);
      box.appendChild(el("p", "wish-saved__text", wish.text));

      const actions = el("div", "wish-saved__actions");

      const edit = el("button", "btn btn--ghost btn--small", "Изменить");
      edit.type = "button";
      edit.addEventListener("click", () => { const f = renderForm(wish.text, wish.from || "", wish.id); f.textarea.focus(); });
      actions.appendChild(edit);

      const copy = el("button", "btn btn--gold btn--small", "Скопировать");
      copy.type = "button";
      copy.addEventListener("click", async () => {
        const ok = await copyText(wish.text);
        copy.textContent = ok ? "Скопировано ✓" : "Не удалось скопировать";
        setTimeout(() => { copy.textContent = "Скопировать"; }, 2200);
      });
      actions.appendChild(copy);

      const all = el("button", "btn btn--ghost btn--small", "Все пожелания");
      all.type = "button";
      all.addEventListener("click", () => {
        closeModal(true);
        const section = $("#wishes");
        if (section) section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
      actions.appendChild(all);

      box.appendChild(actions);
      area.appendChild(box);
    }

    if (existing) renderSaved(existing);
    else {
      const f = renderForm("");
      f.textarea.focus({ preventScroll: true });
    }

    return { area, focusField: () => { const f = $("textarea, .wish-saved__text", area); if (f) { if (f.focus) f.focus({ preventScroll: false }); } } };
  }

  /* ---------- Поздравление родному ---------- */

  function recipientLabel(r) {
    return "Я — " + String(r.role || "").toLocaleLowerCase("ru");
  }

  // Как человек показывается в выборе и на карточке: «Мама (Оксана)» и т. п.
  function personLabel(r) {
    if (r.title) return r.title;
    const name = String(r.name || "").trim();
    const role = String(r.role || "").trim();
    if (role && name && name.toLocaleLowerCase("ru") !== role.toLocaleLowerCase("ru")) {
      return role + " (" + name + ")";
    }
    return name || role;
  }

  function chosenLabel(r) {
    return /папа|дедушка/i.test(r.role || "") ? "выбрал сам" : "выбрала сама";
  }

  function buildGreetingModal(recipient) {
    const wrap = el("div", "greet");
    wrap.style.setProperty("--tone", recipient.tone || "#b0516f");

    const top = el("div", "greet__top");
    const avatar = el("div", "greet__avatar");
    avatar.innerHTML = iconSvg(recipient.icon);
    top.appendChild(avatar);

    const info = el("div");
    const label = el("p", "card__badge greet__label");
    label.innerHTML = iconSvg("sparkle");
    label.appendChild(document.createTextNode(recipientLabel(recipient)));
    info.appendChild(label);

    const name = el("h2", "greet__name", recipient.name);
    name.id = "modalName";
    info.appendChild(name);
    info.appendChild(el("p", "greet__caption", recipient.caption || ""));
    top.appendChild(info);
    wrap.appendChild(top);

    wrap.appendChild(el("p", "greet__text", recipient.greeting || ""));
    if (recipient.sign) wrap.appendChild(el("p", "greet__sign", "— " + recipient.sign));

    const divider = el("div", "divider", "❄");
    wrap.appendChild(divider);

    const wish = buildWishArea(recipient);
    wrap.appendChild(wish.area);

    return { node: wrap, focusField: wish.focusField };
  }

  function openGreeting(id, opts) {
    const recipient = (CFG.recipients || []).find(r => r.id === id);
    if (!recipient) return;
    // Если окно уже открыто поверх другого (например, выбор «кто вы») — запомним, куда вернуть фокус
    const built = buildGreetingModal(recipient);
    openModal(built.node, {
      afterOpen: () => {
        if (opts && opts.focusWish) {
          const area = $(".wish-area", built.node);
          if (area) setTimeout(() => {
            area.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
            const target = $("textarea", area);
            if (target) target.focus({ preventScroll: true });
          }, 320);
        }
      }
    });
  }

  /* ---------- Общее поздравление ---------- */

  function buildTogetherModal() {
    const t = CFG.together || {};
    const wrap = el("div", "greet");
    wrap.style.setProperty("--tone", "#b0516f");

    const top = el("div", "greet__top");
    const avatar = el("div", "greet__avatar");
    avatar.innerHTML = iconSvg("tree");
    top.appendChild(avatar);
    const info = el("div");
    const label = el("p", "card__badge greet__label");
    label.innerHTML = iconSvg("sparkle");
    label.appendChild(document.createTextNode("Для всех родных"));
    info.appendChild(label);
    const name = el("h2", "greet__name", t.title || "С Новым годом!");
    name.id = "modalName";
    info.appendChild(name);
    top.appendChild(info);
    wrap.appendChild(top);

    wrap.appendChild(el("p", "greet__text", t.greeting || ""));
    const togetherSign = t.sign || (CFG.author ? "С любовью, " + CFG.author : "");
    if (togetherSign) wrap.appendChild(el("p", "greet__sign", "— " + togetherSign));

    const divider = el("div", "divider", "❄");
    wrap.appendChild(divider);

    const actions = el("div", "together__actions");
    const back = el("button", "btn btn--ghost btn--small", "К табличкам родных");
    back.type = "button";
    back.addEventListener("click", () => { closeModal(); const section = $("#family"); if (section) section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); });
    actions.appendChild(back);
    wrap.appendChild(actions);

    return wrap;
  }

  /* ---------- Окно выбора «кто ты» ---------- */

  function buildWhoModal() {
    const wrap = el("div", "who");

    const head = el("div", "who__head");
    head.appendChild(el("p", "section__kicker", "Сначала самое главное"));
    const title = el("h2", "who__title", "Кто вы?");
    title.id = "modalName";
    head.appendChild(title);
    head.appendChild(el("p", "who__sub", "Выберите свою табличку — я открою ваше поздравление. Потом можно будет посмотреть и остальные."));
    wrap.appendChild(head);

    const grid = el("div", "who-grid");
    (CFG.recipients || []).forEach((r) => {
      const btn = el("button", "who-card");
      btn.type = "button";
      btn.dataset.who = r.id;
      btn.style.setProperty("--tone", r.tone || "#b0516f");

      const avatar = el("span", "who-card__avatar");
      avatar.innerHTML = iconSvg(r.icon);
      avatar.setAttribute("aria-hidden", "true");
      btn.appendChild(avatar);

      const label = personLabel(r);
      btn.setAttribute("aria-label", "Выбрать: " + label);
      btn.appendChild(el("span", "who-card__name", label));
      btn.appendChild(el("span", "who-card__role", r.caption || recipientLabel(r)));
      grid.appendChild(btn);
    });
    wrap.appendChild(grid);
    wrap.appendChild(el("p", "who__note", "Выбор можно поменять в любой момент — кнопка «Выбрать, кто я» остаётся на странице."));

    wrap.addEventListener("click", (e) => {
      const card = e.target.closest("[data-who]");
      if (!card) return;
      const id = card.dataset.who;
      const recipient = (CFG.recipients || []).find(r => r.id === id);
      if (!recipient) return;
      const rect = card.getBoundingClientRect();
      celebrate(rect.left + rect.width / 2, rect.top + 10, 70);
      openGreeting(id);
    });

    return wrap;
  }

  function openWhoModal() {
    openModal(buildWhoModal(), { required: true });
  }

  /* ---------- Карточки на главной ---------- */

  function renderCards() {
    const holder = $("#cards");
    if (!holder) return;
    const frag = document.createDocumentFragment();

    (CFG.recipients || []).forEach((r, i) => {
      const card = el("article", "card");
      card.style.setProperty("--i", String(i));

      const ribbon = el("div", "card__ribbon");
      const badge = el("span", "card__badge");
      badge.innerHTML = iconSvg("gift");
      badge.appendChild(document.createTextNode(recipientLabel(r)));
      ribbon.appendChild(badge);
      ribbon.appendChild(el("span", "card__date", chosenLabel(r)));
      card.appendChild(ribbon);

      const body = el("div", "card__body");
      body.tabIndex = 0;
      body.setAttribute("role", "button");
      body.setAttribute("aria-label", "Открыть поздравление: " + personLabel(r));
      body.dataset.openGreet = r.id;

      body.appendChild(el("h3", "card__name", personLabel(r)));
      if (r.caption) body.appendChild(el("p", "card__caption", r.caption));

      const excerpt = (r.greeting || "").replace(/\s+/g, " ").trim();
      body.appendChild(el("p", "card__excerpt", excerpt));

      const actions = el("div", "card__actions");
      const open = el("button", "btn btn--gold btn--small", "Поздравление");
      open.type = "button";
      open.dataset.openGreet = r.id;
      actions.appendChild(open);

      const wish = el("button", "btn btn--ghost btn--small", "Пожелание");
      wish.type = "button";
      wish.dataset.wish = r.id;
      actions.appendChild(wish);

      body.appendChild(actions);
      card.appendChild(body);
      frag.appendChild(card);
    });

    holder.replaceChildren(frag);
  }

  function setupCards() {
    const holder = $("#cards");
    if (!holder) return;
    holder.addEventListener("click", (e) => {
      const wishBtn = e.target.closest("[data-wish]");
      if (wishBtn) {
        e.stopPropagation();
        openGreeting(wishBtn.dataset.wish, { focusWish: true });
        return;
      }
      const openBtn = e.target.closest("[data-open-greet]");
      if (openBtn) {
        openGreeting(openBtn.dataset.openGreet);
      }
    });
    holder.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const body = e.target.closest(".card__body");
      if (body && e.target === body) {
        e.preventDefault();
        openGreeting(body.dataset.openGreet);
      }
    });
  }

  /* ---------- Счётчик до Нового года ---------- */

  function initCountdown() {
    const root = $("#countdown");
    if (!root) return;

    let year = Number(CFG.year) || new Date().getFullYear() + 1;
    let target = new Date(year, 0, 1, 0, 0, 0);
    const now = new Date();
    if (target.getTime() <= now.getTime()) {
      year = now.getFullYear() + 1;
      target = new Date(year, 0, 1, 0, 0, 0);
    }
    const yLabel = $("#targetYear");
    const fLabel = $("#footerYear");
    if (yLabel) yLabel.textContent = String(year);
    if (fLabel) fLabel.textContent = String(year);

    const parts = {
      days: { el: $("#cdDays"), unit: $('[data-unit="days"]', root), forms: ["день", "дня", "дней"] },
      hours: { el: $("#cdHours"), unit: $('[data-unit="hours"]', root), forms: ["час", "часа", "часов"] },
      minutes: { el: $("#cdMinutes"), unit: $('[data-unit="minutes"]', root), forms: ["минута", "минуты", "минут"] },
      seconds: { el: $("#cdSeconds"), unit: $('[data-unit="seconds"]', root), forms: ["секунда", "секунды", "секунд"] }
    };

    let timer = null;
    function tick() {
      const diff = target.getTime() - Date.now();
      if (diff <= 0) {
        if (root.dataset.done !== "1") {
          root.dataset.done = "1";
          const done = el("div", "countdown__done", "🎄 С Новым годом! 🎄");
          done.setAttribute("role", "status");
          root.replaceChildren(done);
          celebrate(window.innerWidth / 2, window.innerHeight * 0.3, 140);
        }
        if (timer) clearInterval(timer);
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const vals = {
        days: Math.floor(totalSec / 86400),
        hours: Math.floor((totalSec % 86400) / 3600),
        minutes: Math.floor((totalSec % 3600) / 60),
        seconds: totalSec % 60
      };
      Object.keys(parts).forEach((key) => {
        const p = parts[key];
        const v = vals[key];
        if (p.el) p.el.textContent = key === "days" ? String(v) : String(v).padStart(2, "0");
        if (p.unit) p.unit.textContent = plural(v, p.forms[0], p.forms[1], p.forms[2]);
      });
    }

    tick();
    timer = setInterval(tick, 1000);
  }

  /* ---------- Анимация появления ---------- */

  function initReveal() {
    const items = $$(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window) || reduceMotion) {
      items.forEach(n => n.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(n => io.observe(n));
  }

  /* ---------- Музыка (Jingle Bells, Web Audio) ---------- */

  function initMusic() {
    const btn = $("#musicBtn");
    if (!btn) return;
    const label = btn.textContent;
    btn.dataset.labelOn = label;
    btn.dataset.labelOff = "♪ Остановить музыку";

    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      btn.hidden = true;
      return;
    }

    let ctx = null;
    let master = null;
    let timer = null;
    let playing = false;
    let active = [];

    // [нота MIDI, длительность в долях]  — Jingle Bells в до мажоре
    const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67;
    const melody = [
      [E4, 1], [E4, 1], [E4, 2],
      [E4, 1], [E4, 1], [E4, 2],
      [E4, 1], [G4, 1], [C4, 1], [D4, 1], [E4, 3],
      [F4, 1], [F4, 1], [F4, 1.5], [F4, 0.5], [F4, 1], [E4, 1], [E4, 1], [E4, 0.5], [E4, 0.5], [E4, 1], [D4, 1], [D4, 1], [E4, 1], [D4, 2], [G4, 2],
      [E4, 1], [E4, 1], [E4, 2],
      [E4, 1], [E4, 1], [E4, 2],
      [E4, 1], [G4, 1], [C4, 1], [D4, 1], [E4, 3],
      [F4, 1], [F4, 1], [F4, 1.5], [F4, 0.5], [F4, 1], [E4, 1], [E4, 1], [E4, 0.5], [E4, 0.5], [E4, 1], [D4, 1], [D4, 1], [E4, 1], [D4, 2], [G4, 2],
      [G4, 1], [G4, 1], [F4, 1], [D4, 1], [C4, 3]
    ];
    const beat = 0.36;

    const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

    function scheduleLoop(startAt) {
      const t0 = startAt === undefined ? ctx.currentTime + 0.08 : startAt;
      let t = t0;
      for (const [note, beats] of melody) {
        const dur = beats * beat;
        playTone(midiToFreq(note), t, dur * 0.92, 0.075);
        playTone(midiToFreq(note + 12), t, dur * 0.5, 0.016, "sine");
        t += dur;
      }
      return t;
    }

    function playTone(freq, start, dur, gainValue, type) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.05);
      active.push(osc);
      osc.onended = () => { active = active.filter(o => o !== osc); };
    }

    function stopAll() {
      if (timer) { clearTimeout(timer); timer = null; }
      active.forEach((osc) => { try { osc.stop(); } catch (e) { /* уже остановлен */ } });
      active = [];
    }

    function runLoop() {
      const end = scheduleLoop();
      const pause = 1.1;
      const waitMs = Math.max(200, (end - ctx.currentTime + pause) * 1000);
      timer = setTimeout(() => { if (playing) runLoop(); }, waitMs);
    }

    btn.addEventListener("click", async () => {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") { try { await ctx.resume(); } catch (e) { /* ignore */ } }

      if (playing) {
        playing = false;
        stopAll();
        btn.textContent = btn.dataset.labelOn;
        btn.setAttribute("aria-pressed", "false");
      } else {
        playing = true;
        runLoop();
        btn.textContent = btn.dataset.labelOff;
        btn.setAttribute("aria-pressed", "true");
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (!ctx || !playing) return;
      if (document.hidden) { if (ctx.state === "running") ctx.suspend(); }
      else if (ctx.state === "suspended") ctx.resume();
    });
  }

  /* ---------- Все пожелания (внизу главной и на отдельной странице) ---------- */

  function renderWishesSection() {
    const listNode = $("#wishesList");
    if (!listNode) return;
    const wishes = getWishes().sort((a, b) => (b.ts || 0) - (a.ts || 0));

    const counter = $("#wishesCount");
    if (counter) {
      counter.textContent = wishes.length
        ? wishes.length + " " + plural(wishes.length, "пожелание", "пожелания", "пожеланий")
        : "Пока пусто";
    }

    const actions = $("#wishesActions");
    if (actions) actions.hidden = wishes.length === 0;

    if (!wishes.length) {
      const empty = el("div", "empty");
      empty.appendChild(el("strong", "", "Здесь пока тихо…"));
      empty.appendChild(document.createTextNode("Выберите свою табличку, прочитайте поздравление и напишите пожелание — оно появится здесь."));
      const link = el("a", "btn btn--gold btn--small", "К табличкам родных");
      link.href = "#family";
      link.style.marginTop = "18px";
      empty.appendChild(link);
      listNode.replaceChildren(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    wishes.forEach((w, i) => {
      const card = el("article", "wish-card");
      card.style.animationDelay = Math.min(i * 60, 480) + "ms";

      const head = el("div", "wish-card__head");
      head.appendChild(el("span", "wish-card__who", "От: " + (w.from || w.recipientName || "родные")));
      const badge = el("span", "badge", "для " + CFG.author);
      head.appendChild(badge);
      head.appendChild(el("span", "wish-card__date", formatDate(w.ts) + (w.editedAt ? " · изменено" : "")));
      card.appendChild(head);

      card.appendChild(el("p", "wish-card__text", w.text));

      const del = el("button", "wish-card__del", "✕");
      del.type = "button";
      del.title = "Удалить пожелание";
      del.setAttribute("aria-label", "Удалить пожелание от " + (w.from || w.recipientName || "родных"));
      del.addEventListener("click", () => {
        const next = getWishes().filter(x => x.id !== w.id);
        storeWishes(next);
        renderWishesSection();
      });
      card.appendChild(del);
      frag.appendChild(card);
    });
    listNode.replaceChildren(frag);
  }

  function initWishesTools() {
    renderWishesSection();

    const copyAll = $("#copyAllBtn");
    if (copyAll) {
      copyAll.addEventListener("click", async () => {
        const wishes = getWishes().sort((a, b) => (a.ts || 0) - (b.ts || 0));
        if (!wishes.length) return;
        const text = "Пожелания для " + (CFG.authorGenitive || CFG.author) + ":\n\n" + wishes.map(w =>
          "— " + (w.from || w.recipientName || "родные") + " (" + formatDate(w.ts) + "):\n" + w.text
        ).join("\n\n");
        const ok = await copyText(text);
        copyAll.textContent = ok ? "Скопировано ✓" : "Не удалось скопировать";
        setTimeout(() => { copyAll.textContent = "Скопировать все"; }, 2200);
      });
    }

    const dl = $("#downloadBtn");
    if (dl) {
      dl.addEventListener("click", () => {
        const wishes = getWishes().sort((a, b) => (a.ts || 0) - (b.ts || 0));
        if (!wishes.length) return;
        const text = "Пожелания для " + (CFG.authorGenitive || CFG.author) + "\n\n" + wishes.map(w =>
          "— " + (w.from || w.recipientName || "родные") + " (" + formatDate(w.ts) + "):\n" + w.text
        ).join("\n\n");
        const blob = new Blob(["\ufeff" + text], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "пожелания.txt";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      });
    }
  }

  function applyAuthorNames() {
    const genitive = CFG.authorGenitive || CFG.author || "";
    $$("[data-author]").forEach((node) => { node.textContent = CFG.author || ""; });
    $$("[data-author-genitive]").forEach((node) => { node.textContent = genitive; });
  }

  function initWishesPage() {
    if (document.body.dataset.page !== "wishes") return;
    applyAuthorNames();
    const genitive = CFG.authorGenitive || CFG.author || "";
    if (genitive) document.title = "Пожелания для " + genitive + " · Новый год";
    initWishesTools();
    // Обновляем список, если пожелание изменили в другой вкладке
    window.addEventListener("storage", (e) => { if (e.key === STORAGE_KEY) renderWishesSection(); });
  }

  /* ---------- Старт ---------- */

  function init() {
    initSnow();
    initConfetti();
    setupModal();

    const page = document.body.dataset.page;

    if (page === "home") {
      applyAuthorNames();
      renderCards();
      setupCards();
      initWishesTools();
      initCountdown();
      initReveal();
      initMusic();

      const generalBtn = $("#generalBtn");
      if (generalBtn) generalBtn.addEventListener("click", () => {
        openModal(buildTogetherModal());
        celebrate(window.innerWidth / 2, window.innerHeight * 0.35, 90);
      });

      const confettiBtn = $("#confettiBtn");
      if (confettiBtn) confettiBtn.addEventListener("click", () => {
        const rect = confettiBtn.getBoundingClientRect();
        celebrate(rect.left + rect.width / 2, rect.top, 110);
      });

      const whoBtn = $("#whoBtn");
      if (whoBtn) whoBtn.addEventListener("click", openWhoModal);

      // Пожелания, сохранённые в другой вкладке, сразу появляются внизу
      window.addEventListener("storage", (e) => { if (e.key === STORAGE_KEY) renderWishesSection(); });

      // Первая хлопушка при загрузке — мягкая
      if (!reduceMotion) setTimeout(() => celebrate(window.innerWidth * 0.5, window.innerHeight * 0.18, 60), 650);

      // Открыть поздравление сразу по ссылке (#greet-alena или #wish-alena)
      function openFromHash() {
        const m = /^#(greet|wish)-(.+)$/.exec(location.hash || "");
        if (!m) return false;
        const known = (CFG.recipients || []).some(r => r.id === m[2]);
        if (!known) return false;
        openGreeting(m[2], { focusWish: m[1] === "wish" });
        return true;
      }

      // При входе на сайт спрашиваем, кто вы (если только не открыта конкретная ссылка)
      if (!openFromHash()) openWhoModal();
      window.addEventListener("hashchange", () => { openFromHash(); });
    }

    if (page === "wishes") {
      initWishesPage();
      initReveal();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
