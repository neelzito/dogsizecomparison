/* Shared site-wide helpers: theme toggle, unit preference persistence, and topbar breed search. */
(function () {
  "use strict";

  const DE = document.documentElement.lang === "de";
  const STORAGE_THEME = "dsc_theme";
  const STORAGE_UNITS = "dsc_units";

  function getStore(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  }
  function setStore(k, v) {
    try { localStorage.setItem(k, v); } catch {}
  }

  window.DSC = {
    getUnits() {
      const u = getStore(STORAGE_UNITS);
      return u === "imperial" || u === "metric" ? u : null;
    },
    setUnits(u) {
      if (u === "imperial" || u === "metric") setStore(STORAGE_UNITS, u);
    },
  };

  // ---------- theme toggle ----------
  function systemDark() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function currentTheme() {
    const t = document.documentElement.dataset.theme;
    if (t === "light" || t === "dark") return t;
    return systemDark() ? "dark" : "light";
  }
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    const isDark = t === "dark";
    btn.setAttribute("aria-pressed", String(isDark));
    const lbl = DE
      ? (isDark ? "Zum hellen Design wechseln" : "Zum dunklen Design wechseln")
      : (isDark ? "Switch to light mode" : "Switch to dark mode");
    btn.setAttribute("aria-label", lbl);
    btn.title = lbl;
    btn.innerHTML = isDark
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 14.5A8.5 8.5 0 0 1 9.5 3.8a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>';
  }

  const savedTheme = getStore(STORAGE_THEME);
  if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.dataset.theme = savedTheme;
  }
  applyTheme(currentTheme());

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      setStore(STORAGE_THEME, next);
      applyTheme(next);
    });
  }

  const menu = document.querySelector(".menu-btn");
  const family = document.querySelector(".family");
  if (menu && family) {
    const expanded = () => menu.getAttribute("aria-expanded") === "true";
    const setMenu = open => menu.setAttribute("aria-expanded", String(open));
    menu.addEventListener("click", () => setMenu(!expanded()));
    document.addEventListener("click", event => {
      if (!family.contains(event.target)) family.open = false;
      if (!event.target.closest(".menu-btn, .topnav")) setMenu(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      if (family.open) {
        family.open = false;
        family.querySelector("summary").focus();
      } else if (expanded()) {
        setMenu(false);
        menu.focus();
      }
    });
  }

  // ---------- static scene side/front view toggle ----------
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".scene-toggle button[data-set-view]");
    if (btn) {
      const fig = btn.closest(".scene");
      const view = btn.dataset.setView;
      if (!fig) return;
      fig.querySelectorAll(".scene-toggle button[data-set-view]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      fig.querySelectorAll("svg.sc-svg[data-view]").forEach((svg) => {
        const show = svg.dataset.view === view;
        svg.toggleAttribute("hidden", !show); // SVG elements have no .hidden property
        if (show) {
          svg.querySelectorAll("image[data-href]").forEach((im) => {
            im.setAttribute("href", im.dataset.href);
            im.removeAttribute("data-href");
          });
        }
      });
      return;
    }
    const copyBtn = e.target.closest(".copy-embed");
    if (copyBtn) {
      const box = copyBtn.closest(".embed-box");
      const ta = box && box.querySelector(".embed-code");
      if (!ta) return;
      const orig = copyBtn.dataset.orig || copyBtn.textContent;
      copyBtn.dataset.orig = orig;
      const done = () => {
        copyBtn.textContent = copyBtn.dataset.copied || "Copied!";
        setTimeout(() => { copyBtn.textContent = orig; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(done, () => { ta.select(); document.execCommand("copy"); done(); });
      } else {
        ta.select(); document.execCommand("copy"); done();
      }
    }
  });

  // ---------- topbar quick-jump breed search ----------
  const input = document.getElementById("nav-search");
  const list = document.getElementById("nav-results");
  if (!input || !list) return;

  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let loadPromise = null;
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function ensureData() {
    if (window.BREED_ROWS) return Promise.resolve();
    if (loadPromise) return loadPromise;
    const tasks = [];
    if (DE && !window.I18N) tasks.push(loadScript("/js/i18n-de.js"));
    tasks.push(loadScript("/js/breeds.js"));
    if (!window.WILD_ROWS) tasks.push(loadScript("/js/wild.js"));
    loadPromise = Promise.all(tasks);
    return loadPromise;
  }

  let itemsCache = null;
  function getItems() {
    if (itemsCache) return itemsCache;
    if (!window.BREED_ROWS) return [];
    const I = window.I18N || null;
    const rows = [...window.BREED_ROWS, ...(window.WILD_ROWS || [])];
    itemsCache = rows.map((r) => {
      const name = r[0];
      const id = slug(name);
      const wild = r[1] === "Wild Canids";
      const dname = DE && I ? (I.names[id] || name) : name;
      const aliases = ((wild ? window.WILD_ALIASES : window.BREED_ALIASES) || {})[name] || [];
      const allAliases = DE && dname !== name ? [name, ...aliases] : aliases;
      const keys = [
        slug(dname),
        ...(DE ? [slug(dname.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss"))] : []),
        id,
        ...allAliases.map(slug),
      ];
      const url = DE && I ? I.urls[id] : (wild ? `/wolves/${id}/` : `/breeds/${id}/`);
      return { id, dname, aliases: allAliases, keys, url, wild };
    }).sort((a, b) => a.dname.localeCompare(b.dname, DE ? "de" : "en"));
    return itemsCache;
  }

  let results = [];
  let active = 0;
  const close = () => { list.hidden = true; input.removeAttribute("aria-activedescendant"); input.setAttribute("aria-expanded", "false"); };
  function draw() {
    const raw = input.value.trim();
    const q = slug(raw);
    if (!q) { close(); return; }
    if (!results.length) {
      const suggest = DE ? "/de/rasse-vorschlagen/" : "/suggest-a-breed/";
      list.innerHTML = `<li id="nav-result-suggest" role="option" aria-selected="true" class="no-match" data-url="${suggest}?breed=${encodeURIComponent(raw)}">${DE ? `Keine Rasse gefunden. „${esc(raw)}“ vorschlagen →` : `No breed found. Suggest “${esc(raw)}” →`}</li>`;
      input.setAttribute("aria-activedescendant", "nav-result-suggest");
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
      return;
    }
    list.innerHTML = results.map((b, i) => {
      const alias = b.keys.slice(0, DE ? 2 : 1).some((k) => k.includes(q)) ? "" : (b.aliases.find((a) => slug(a).includes(q)) || "");
      return `<li id="nav-result-${i}" role="option" data-url="${esc(b.url)}" aria-selected="${i === active}"><span>${esc(b.dname)}${alias ? ` <em class="aka">(${esc(alias)})</em>` : ""}</span><small>${b.wild ? (DE ? "Wildhund" : "Wild") : (DE ? "Profil" : "Breed")}</small></li>`;
    }).join("");
    list.hidden = false;
    input.setAttribute("aria-activedescendant", `nav-result-${active}`);
    input.setAttribute("aria-expanded", "true");
  }

  function runFilter() {
    const q = slug(input.value);
    if (!q) { close(); return; }
    const all = getItems();
    const starts = (b) => (b.keys.some((k) => k.startsWith(q)) ? 0 : 1);
    results = all.filter((b) => b.keys.some((k) => k.includes(q)))
      .sort((a, b) => starts(a) - starts(b) || a.dname.localeCompare(b.dname, DE ? "de" : "en"))
      .slice(0, 10);
    active = 0;
    draw();
  }

  input.addEventListener("focus", () => {
    ensureData().then(() => { if (input.value.trim()) runFilter(); }).catch(() => {});
  });
  input.addEventListener("input", () => {
    ensureData().then(runFilter).catch(() => {});
  });
  input.addEventListener("keydown", (e) => {
    if (list.hidden) return;
    if (e.key === "ArrowDown") { active = Math.min(results.length - 1, active + 1); draw(); e.preventDefault(); }
    else if (e.key === "ArrowUp") { active = Math.max(0, active - 1); draw(); e.preventDefault(); }
    else if (e.key === "Enter") {
      if (!results.length) { location.href = list.firstElementChild.dataset.url; return; }
      if (results[active]) location.href = results[active].url;
      e.preventDefault();
    } else if (e.key === "Escape") { close(); }
  });
  list.addEventListener("mousedown", (e) => {
    const li = e.target.closest("li");
    if (!li) return;
    e.preventDefault();
    location.href = li.dataset.url;
  });
  input.addEventListener("blur", () => setTimeout(close, 120));
})();
