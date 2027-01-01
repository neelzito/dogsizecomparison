(function () {
  "use strict";

  // ---------- language ----------
  // The German page (/de/) loads js/i18n-de.js first, which sets window.I18N with
  // German breed names, page URLs, group/size/origin names. UI text is inline: tx(en, de).
  const I = window.I18N || null;
  const DE = !!I;
  const tx = (en, de) => (DE ? de : en);

  // ---------- data ----------
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const avg = (r) => (r[0] + r[1]) / 2;

  // Dog breeds plus wolves and other wild canids (js/wild.js, group "Wild Canids").
  const ROWS = [...window.BREED_ROWS, ...(window.WILD_ROWS || [])];
  const BREEDS = ROWS.map((r) => {
    const b = {
      name: r[0], group: r[1], origin: r[2], type: r[3],
      m: { h: [r[4], r[5]], w: [r[8], r[9]] },
      f: { h: [r[6], r[7]], w: [r[10], r[11]] },
      life: [r[12], r[13]],
      ov: r[14] || null,
    };
    b.id = slug(b.name);
    b.dname = DE ? I.names[b.id] || b.name : b.name; // display name
    b.wild = b.group === "Wild Canids";
    b.aliases = (b.wild ? window.WILD_ALIASES : window.BREED_ALIASES || {})?.[b.name] || [];
    if (DE && b.dname !== b.name) b.aliases = [b.name, ...b.aliases];
    b.keys = [slug(b.dname), ...(DE ? [slug(b.dname.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss"))] : []), b.id, ...b.aliases.map(slug)];
    const w = (avg(b.m.w) + avg(b.f.w)) / 2;
    b.size = w < 5 ? "Toy" : w < 10 ? "Small" : w < 25 ? "Medium" : w < 45 ? "Large" : "Giant";
    b.hAvg = (avg(b.m.h) + avg(b.f.h)) / 2;
    b.wAvg = w;
    return b;
  }).sort((a, b) => a.dname.localeCompare(b.dname, DE ? "de" : "en"));
  const BY_ID = Object.fromEntries(BREEDS.map((b) => [b.id, b]));
  const matches = (b, q) => b.keys.some((k) => k.includes(q));
  const aliasHit = (b, q) => (b.keys.slice(0, DE ? 2 : 1).some((k) => k.includes(q)) ? "" : b.aliases.find((a) => slug(a).includes(q)) || "");
  const breedUrl = (b) => (DE ? I.urls[b.id] : b.wild ? `/wolves/${b.id}/` : `/breeds/${b.id}/`);
  const aboutTitle = (b) => (b.wild ? tx(`About the ${b.dname}`, `${b.dname}: Größe und Steckbrief`) : tx(`About the ${b.dname}`, `${b.dname}: Rasseporträt`));
  const infoLink = (b, cls = "info") => b.custom ? "" : `<a class="${cls}" href="${breedUrl(b)}" title="${esc(tx(`About the ${b.dname}: sizes, facts and comparisons`, `${b.dname}: Größe, Fakten und Vergleiche`))}" aria-label="${esc(aboutTitle(b))}">i</a>`;
  const sizeName = (s) => (DE ? I.sizes[s] : s);
  const groupName = (g) => (DE ? I.groups[g] || g : g);
  const originName = (o) => (DE ? I.origins[o] || o : o);
  const SIZES = ["Toy", "Small", "Medium", "Large", "Giant"];
  const GROUPS = [...new Set(BREEDS.map((b) => b.group))].sort();
  const COLORS = ["#c2562b", "#2f6db5", "#3d8b5a", "#8a4fbf", "#c9962a", "#1f8a8a", "#c2457a", "#6b6f2a", "#5b5bd6", "#8c5a3c"];
  const MAX = 10;

  // Illustrations (img/dogs/web/<id>.webp) are described in withers units like the
  // generated silhouettes: 1 unit = withers height, ground at y = 0, facing right.
  const DOG_IMAGES = window.DOG_IMAGES || {};
  const imageShape = (id) => {
    const [aspect, wy, wx] = DOG_IMAGES[id];
    const h = 1 / wy, w = aspect * h;
    return { img: `/img/dogs/web/${id}.webp?v=2`, minX: 0, maxX: w, maxY: h, withersX: wx * w };
  };
  // Front views (img/dogs/front/web, tools/front.py) exist for some animals only; the rest stay in side view.
  const DOG_IMAGES_FRONT = window.DOG_IMAGES_FRONT || {};
  const frontShape = (id) => {
    const [aspect, wy, wx] = DOG_IMAGES_FRONT[id];
    const h = 1 / wy, w = aspect * h;
    return { img: `/img/dogs/front/web/${id}.webp?v=1`, front: true, minX: 0, maxX: w, maxY: h, withersX: wx * w };
  };
  const shapeCache = {};

  // ---------- your own dog ----------
  const MY_ID = "my-dog";
  const MY_TYPES = DE ? [
    ["retriever", "Retriever / Labrador"], ["shepherd", "Schäferhund"], ["terrier", "Terrier"], ["spitz", "Spitz / Zwergspitz"],
    ["toy", "Zwerghund / Chihuahua"], ["longcoat", "Langhaar / Shih Tzu"], ["poodle", "Pudel / Doodle"], ["spaniel", "Spaniel"],
    ["scenthound", "Laufhund / Beagle"], ["sighthound", "Windhund / Whippet"], ["bully", "Bullrasse / Staffordshire"], ["brachy", "Mops / Französische Bulldogge"],
    ["longlow", "Dackel"], ["corgi", "Corgi"], ["nordic", "Husky"], ["mountain", "Sennenhund"], ["mastiff", "Mastiff / Dogge"], ["shaggy", "Zottelig / Hütehund"],
  ] : [
    ["retriever", "Retriever / Labrador"], ["shepherd", "Shepherd"], ["terrier", "Terrier"], ["spitz", "Spitz / Pomeranian"],
    ["toy", "Toy / Chihuahua"], ["longcoat", "Long coat / Shih Tzu"], ["poodle", "Poodle / doodle"], ["spaniel", "Spaniel"],
    ["scenthound", "Hound / Beagle"], ["sighthound", "Greyhound / Whippet"], ["bully", "Bull breed / Staffie"], ["brachy", "Pug / French Bulldog"],
    ["longlow", "Dachshund"], ["corgi", "Corgi"], ["nordic", "Husky"], ["mountain", "Mountain dog"], ["mastiff", "Mastiff"], ["shaggy", "Shaggy / sheepdog"],
  ];
  const MY_DEFAULT = tx("My dog", "Mein Hund");
  function syncMyDogs() {
    for (const k of Object.keys(BY_ID)) if (BY_ID[k].custom) { delete BY_ID[k]; delete shapeCache[k]; }
    state.customs.forEach((my) => {
      const w = my.w;
      BY_ID[my.id] = {
        id: my.id, name: my.name || MY_DEFAULT, dname: my.name || MY_DEFAULT, group: tx("Your dog", "Dein Hund"), origin: "—", type: my.type, custom: true,
        m: { h: [my.h, my.h], w: [w, w] }, f: { h: [my.h, my.h], w: [w, w] }, life: null, ov: null,
        size: w < 5 ? "Toy" : w < 10 ? "Small" : w < 25 ? "Medium" : w < 45 ? "Large" : "Giant", hAvg: my.h, wAvg: w,
      };
    });
  }
  const sideShape = (b) => (shapeCache[b.id] ||= DOG_IMAGES[b.id] ? imageShape(b.id) : DogRenderer.build(b.type, b.ov));
  const frontCache = {};
  const shapeOf = (b) => (state.view === "front" && !b.custom && DOG_IMAGES_FRONT[b.id] ? (frontCache[b.id] ||= frontShape(b.id)) : sideShape(b));

  // ---------- state ----------
  const state = {
    entries: [], // { id, sex: 'm'|'f'|'both' }
    defaultSex: "m",
    units: "metric",
    sizeMode: "avg",
    view: "side", // 'side'|'front'
    human: true,
    humanH: 175,
    ranges: true,
    dims: false,
    lib: { q: "", group: "", size: "", sort: "name", cabin: "" },
    customs: [], // { id, name, h (cm), w (kg), type }
  };

  const PRESETS = [
    { label: tx("Smallest vs largest", "Klein gegen groß"), ids: ["chihuahua", "irish-wolfhound", "mastiff-english", "dachshund-miniature"] },
    { label: tx("Family favourites", "Familienhunde"), ids: ["labrador-retriever", "golden-retriever", "french-bulldog", "beagle", "german-shepherd-dog"] },
    { label: tx("Giants", "Riesen"), ids: ["great-dane", "irish-wolfhound", "mastiff-english", "saint-bernard", "leonberger", "newfoundland"] },
    { label: tx("Poodles & doodles", "Pudel & Doodles"), ids: ["toy-poodle", "miniature-poodle", "medium-poodle", "standard-poodle", "cockapoo", "labradoodle-standard", "bernedoodle-standard"] },
    { label: tx("Wolves & look-alikes", "Wölfe & Doppelgänger"), ids: ["siberian-husky", "alaskan-malamute", "czechoslovakian-wolfdog", "eurasian-wolf", "northwestern-wolf", "dire-wolf"] },
    { label: tx("White look-alikes", "Weiße Doppelgänger"), ids: ["japanese-spitz", "american-eskimo-dog", "samoyed", "siberian-husky", "white-swiss-shepherd-dog"] },
  ];

  // Four dog breeds (no wild canids) that aren't on screen yet, so every click shows something new.
  function pickRandom() {
    const shown = new Set(state.entries.map((e) => e.id));
    const pool = BREEDS.filter((b) => !b.wild && !shown.has(b.id));
    const picks = [];
    while (picks.length < 4 && pool.length) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    state.entries = picks.map((b) => ({ id: b.id, sex: state.defaultSex }));
    update();
  }

  // ---------- units ----------
  const cm2in = (v) => v / 2.54;
  const kg2lb = (v) => v * 2.20462;
  const round = (v, d) => { const p = 10 ** d; return Math.round(v * p) / p; };
  const nf = (v) => (DE ? String(v).replace(".", ",") : String(v));
  function fmtH(cm, withUnit = true) {
    const v = state.units === "metric" ? round(cm, cm < 20 ? 1 : 0) : round(cm2in(cm), 1);
    return withUnit ? `${nf(v)} ${state.units === "metric" ? "cm" : "in"}` : nf(v);
  }
  function fmtW(kg, withUnit = true) {
    const raw = state.units === "metric" ? kg : kg2lb(kg);
    const v = round(raw, raw < 10 ? 1 : 0);
    return withUnit ? `${nf(v)} ${state.units === "metric" ? "kg" : "lb"}` : nf(v);
  }
  const fmtHR = (r) => (fmtH(r[0]) === fmtH(r[1]) ? fmtH(r[0]) : `${fmtH(r[0], false)}–${fmtH(r[1])}`);
  const fmtWR = (r) => (fmtW(r[0]) === fmtW(r[1]) ? fmtW(r[0]) : `${fmtW(r[0], false)}–${fmtW(r[1])}`);
  const yrs = tx("yrs", "J.");
  const fmtLife = (r) => (!r ? "—" : r[0] === r[1] ? `${r[0]} ${yrs}` : `${r[0]}–${r[1]} ${yrs}`);

  // ---------- airplane cabin ----------
  // Strictest common airline rule: dog + carrier ≤ 8 kg (Lufthansa, KLM, Air France, Turkish Airlines).
  // American Airlines allows 20 lb (9.07 kg) incl. carrier; Delta/United set no weight limit but the
  // carrier must fit under the seat. A soft carrier weighs roughly 1–2 kg; we allow 1.5 kg.
  const CABIN = { limitKg: 8, carrierKg: 1.5 };
  const CABIN_MAX_DOG = CABIN.limitKg - CABIN.carrierKg;
  /** 'yes' = whole weight range fits, 'some' = only lighter individuals fit, 'no' = none fit. */
  const cabinFor = (w) => (w[1] <= CABIN_MAX_DOG ? "yes" : w[0] <= CABIN_MAX_DOG ? "some" : "no");
  function cabinBreed(b) {
    const m = cabinFor(b.m.w), f = cabinFor(b.f.w);
    return m === "yes" && f === "yes" ? "yes" : m === "no" && f === "no" ? "no" : "some";
  }
  const CABIN_TEXT = {
    yes: tx("✈ Cabin", "✈ Kabine"),
    some: tx("✈ Some", "✈ Teils"),
    no: tx("Hold only", "Nur Frachtraum"),
  };
  const cabinTitle = (s) => (DE ? {
    yes: `Erfüllt die strenge Kabinenregel: Hund + Tasche ≤ ${CABIN.limitKg} kg (Hund bis etwa ${nf(CABIN_MAX_DOG)} kg).`,
    some: `Nur leichtere Hunde passen unter die Kabinengrenze von ${CABIN.limitKg} kg (Hund + Tasche); schwerere fliegen im Frachtraum.`,
    no: `Zu schwer für die Kabinengrenze von ${CABIN.limitKg} kg (Hund + Tasche); fliegt im Frachtraum.`,
  } : {
    yes: `Fits the strict airline cabin rule: dog + carrier ≤ ${CABIN.limitKg} kg (dog up to about ${CABIN_MAX_DOG} kg).`,
    some: `Only lighter dogs fit the ${CABIN.limitKg} kg cabin limit (dog + carrier); heavier ones travel in the hold.`,
    no: `Too heavy for the ${CABIN.limitKg} kg cabin limit (dog + carrier); travels in the hold.`,
  })[s];

  // ---------- sources ----------
  const SOURCES = window.BREED_SOURCES || {};
  const SRC_LABEL = { AKC: "AKC", FCI: "FCI", UKC: "UKC", PTCA: "PTCA", VDH: "VDH", JHTV: tx("JHTV (breed club)", "JHTV (Rasseverein)"), RSCE: tx("RSCE (Spain)", "RSCE (Spanien)"), Xunta: tx("Xunta de Galicia (Spain)", "Xunta de Galicia (Spanien)"), Typical: tx("Typical (no standard)", "Typisch (kein Standard)") };
  const FLAG_DE = { male: "Rüde", female: "Hündin", height: "Größe", weight: "Gewicht", min: "min.", max: "max." };
  function sourceInfo(b, sex) {
    if (b.custom) return { label: tx("Your measurements", "Deine Maße"), warn: false, notes: "" };
    const s = SOURCES[b.name] || { src: "Unverified" };
    const flagged = (s.unverified || []).filter((f) => f.startsWith(sex === "m" ? "male" : "female"));
    const notes = [];
    if (flagged.length) notes.push(DE ? `Kein offizieller Wert für: ${flagged.map((f) => f.split(" ").map((w) => FLAG_DE[w] || w).join(" ")).join(", ")}; typischer Wert angezeigt.` : `No official figure for: ${flagged.join(", ")} — typical value shown.`);
    if (s.note) notes.push(DE ? `Hinweis der Quelle (englisch): ${s.note}` : s.note);
    return { label: SRC_LABEL[s.src] || s.src, warn: flagged.length > 0 || !!s.note || s.src === "Typical" || s.src === "Unverified", notes: notes.join(" ") };
  }
  const pick = (r) => (state.sizeMode === "min" ? r[0] : state.sizeMode === "max" ? r[1] : avg(r));

  // ---------- helpers ----------
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sexSym = { m: "♂", f: "♀" };
  const sexWord = DE ? { m: "Rüde", f: "Hündin" } : { m: "Male", f: "Female" };

  function colorFor(i) { return COLORS[i % COLORS.length]; }

  /** Flatten entries into drawable items (one per sex). */
  function items() {
    const out = [];
    state.entries.forEach((e, i) => {
      const b = BY_ID[e.id];
      if (!b) return;
      const sexes = b.custom ? ["m"] : e.sex === "both" ? ["m", "f"] : [e.sex];
      for (const s of sexes) out.push({ b, sex: s, idx: i, color: colorFor(i), h: b[s].h, w: b[s].w });
    });
    return out;
  }

  function addBreed(id) {
    if (!BY_ID[id]) return;
    if (state.entries.some((e) => e.id === id)) return;
    if (state.entries.length >= MAX) { toast(tx(`You can compare up to ${MAX} breeds`, `Du kannst bis zu ${MAX} Rassen vergleichen`)); return; }
    state.entries.push({ id, sex: state.defaultSex });
    update();
  }
  function removeBreed(id) {
    state.entries = state.entries.filter((e) => e.id !== id);
    if (id.startsWith(MY_ID)) {
      state.customs = state.customs.filter((c) => c.id !== id);
      syncMyDogs();
    }
    update();
  }
  function moveBreed(id, dir) {
    const idx = state.entries.findIndex((e) => e.id === id);
    const next = idx + dir;
    if (idx < 0 || next < 0 || next >= state.entries.length) return;
    const [item] = state.entries.splice(idx, 1);
    state.entries.splice(next, 0, item);
    update({ library: false });
  }
  function toggleBreed(id) {
    state.entries.some((e) => e.id === id) ? removeBreed(id) : addBreed(id);
  }

  let toastTimer;
  function toast(msg) {
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 1800);
  }

  // ---------- stage (SVG visualisation) ----------
  function niceStep(rangeUnits, targetLines) {
    const raw = rangeUnits / targetLines;
    const pow = 10 ** Math.floor(Math.log10(raw));
    const n = raw / pow;
    const step = n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10;
    return step * pow;
  }

  function renderViewNote() {
    const note = $("#view-note");
    if (!note) return;
    note.hidden = state.view !== "front";
    if (note.hidden) return;
    const missing = [...new Set(items().map((it) => it.b))].filter((b) => b.custom || !DOG_IMAGES_FRONT[b.id]).map((b) => b.dname);
    const list = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} ${tx("and", "und")} ${missing[missing.length - 1]}` : missing[0];
    note.textContent = tx("Front view: heights are to scale, widths are illustrative.", "Frontansicht: Die Höhen sind maßstabsgetreu, die Breiten nur zur Veranschaulichung.") +
      (missing.length ? " " + tx(`No front view yet for ${list}: shown from the side.`, `Noch keine Frontansicht für ${list}: von der Seite gezeigt.`) : "");
  }

  function renderStage() {
    renderViewNote();
    const el = $("#stage");
    el.style.height = "";
    const Wpx = el.clientWidth || 900;
    const Hpx = el.clientHeight || 460;
    const its = items();

    if (!its.length && !state.human) {
      el.innerHTML = `<svg viewBox="0 0 ${Wpx} ${Hpx}"><text class="empty-msg" x="${Wpx / 2}" y="${Hpx / 2}" text-anchor="middle">${tx("Add a breed to start comparing", "Füge eine Rasse hinzu, um zu vergleichen")}</text></svg>`;
      return;
    }

    // Build layout in cm
    const objs = [];
    if (state.human) {
      const hs = DogRenderer.human();
      objs.push({ kind: "human", shape: hs, hCm: state.humanH });
    }
    for (const it of its) objs.push({ kind: "dog", it, shape: shapeOf(it.b), hCm: pick(it.h) });

    const maxTopCm = Math.max(...objs.map((o) => o.shape.maxY * o.hCm), 30);
    const maxHCm = Math.max(...objs.map((o) => o.hCm));
    const front = state.view === "front";
    const gapCm = Math.max(10, maxHCm * (front ? 0.24 : 0.18)); // front views are narrow: more room for the names
    let widthCm = 0;
    objs.forEach((o, i) => {
      o.wCm = (o.shape.maxX - o.shape.minX) * o.hCm;
      // male + female of the same breed sit closer together
      o.gapBefore = !i ? 0 : (o.it && objs[i - 1].it && objs[i - 1].it.idx === o.it.idx) ? gapCm * 0.35 : gapCm;
      widthCm += o.wCm + o.gapBefore;
    });

    const padL = 46, padR = 16, padT = state.dims ? 56 : 34, padB = 58;
    const k = Math.min((Wpx - padL - padR) / widthCm, (Hpx - padT - padB) / (maxTopCm * 1.04));
    // When width is the limiting factor, shrink the drawing height to fit the content.
    const usedH = Math.max(220, Math.ceil(maxTopCm * 1.04 * k + padT + padB));
    const groundY = Math.min(Hpx, usedH) - padB;
    const contentW = widthCm * k;
    let x = padL + Math.max(0, (Wpx - padL - padR - contentW) / 2);

    // grid
    const metric = state.units === "metric";
    const unitCm = metric ? 1 : 2.54;
    const visibleUnits = (groundY - padT + 12) / k / unitCm;
    const step = niceStep(visibleUnits, 6);
    let grid = "";
    for (let v = 0; v <= visibleUnits; v += step) {
      const y = groundY - v * unitCm * k;
      const isTop = v + step > visibleUnits;
      if (v > 0) grid += `<line class="grid-line" x1="${padL - 6}" x2="${Wpx - padR}" y1="${y}" y2="${y}"/>`;
      grid += `<text class="grid-label" x="${padL - 10}" y="${y + 4}" text-anchor="end">${nf(round(v, 1))}</text>`;
      if (isTop) grid += `<text class="grid-label" x="${padL - 4}" y="${y - 6}" text-anchor="start">${metric ? "cm" : "in"}</text>`;
    }

    let body = "";
    let labels = "";
    const labelSlots = [];
    objs.forEach((o, i) => {
      x += o.gapBefore * k;
      const s = o.hCm * k; // px per withers unit
      const ox = x - o.shape.minX * s;
      const centerX = x + o.wCm * k / 2;
      if (o.kind === "human") {
        body += `<g class="human" transform="translate(${ox} ${groundY}) scale(${s} ${-s})">${o.shape.markup}</g>`;
        labels += `<text class="label-sub" x="${centerX}" y="${groundY + 18}" text-anchor="middle">${tx("Human", "Mensch")} · ${fmtH(o.hCm)}</text>`;
        labelSlots.push({ x: centerX, w: 100, row: 0 });
      } else {
        const it = o.it;
        const cls = `dog ${it.sex === "f" ? "female" : "male"}`;
        if (o.shape.img) {
          const iw = o.shape.maxX * s, ih = o.shape.maxY * s;
          body += `<image class="${cls} dog-img" href="${o.shape.img}" x="${ox}" y="${groundY - ih}" width="${iw}" height="${ih}" preserveAspectRatio="none"><title>${esc(it.b.dname)}</title></image>`;
          // colour key under the paws, matching the numbered badge
          body += `<line class="dog-key${it.sex === "f" ? " female" : ""}" x1="${ox + iw * 0.12}" x2="${ox + iw * 0.88}" y1="${groundY + 3}" y2="${groundY + 3}" stroke="${it.color}"/>`;
        } else {
          body += `<g class="${cls}" style="color:${it.color}" transform="translate(${ox} ${groundY}) scale(${s} ${-s})">${o.shape.markup}</g>`;
        }

        // withers marker + range bar; beside a front view, where it would otherwise cross the face
        const wx = o.shape.front ? ox - 6 : ox + o.shape.withersX * s;
        const wy = groundY - o.hCm * k;
        if (state.ranges) {
          const y0 = groundY - it.h[0] * k, y1 = groundY - it.h[1] * k;
          body += `<line class="withers-line" x1="${wx - (o.shape.front ? 6 : 14)}" x2="${wx + 14}" y1="${wy}" y2="${wy}"/>`;
          if (y0 - y1 > 1.5) {
            body += `<g><line class="range-halo" x1="${wx}" x2="${wx}" y1="${y0}" y2="${y1}"/><line class="range-bar" x1="${wx}" x2="${wx}" y1="${y0}" y2="${y1}"/>` +
              `<line class="range-bar" x1="${wx - 4}" x2="${wx + 4}" y1="${y0}" y2="${y0}"/><line class="range-bar" x1="${wx - 4}" x2="${wx + 4}" y1="${y1}" y2="${y1}"/></g>`;
          }
        }
        // badge above head
        const topY = groundY - o.shape.maxY * o.hCm * k;
        if (state.dims) {
          const headH = o.shape.maxY * o.hCm;
          const spanCm = o.wCm;
          const rightX = ox + o.wCm * k + 4;
          body += `<line class="dim-line" x1="${ox}" x2="${rightX + 6}" y1="${topY}" y2="${topY}"/>`;
          // widths of front views aren't data, so only the height is given
          body += `<text class="dim-label" x="${centerX}" y="${Math.max(10, topY - 26)}" text-anchor="middle">${fmtH(headH)} ↑${o.shape.front ? "" : ` · ${fmtH(spanCm)} ↔`}</text>`;
        }
        const by = Math.max(12, topY - (state.dims ? 38 : 14));
        labels += `<circle cx="${centerX}" cy="${by}" r="9" fill="${it.color}"/><text class="badge-text" x="${centerX}" y="${by + 4}" text-anchor="middle">${it.idx + 1}</text>`;

        // ground labels, staggered when crowded
        const name = it.b.dname.length > 22 ? it.b.dname.slice(0, 20) + "…" : it.b.dname;
        const estW = Math.max(name.length * 7.2 + 14, 80);
        const lx = Math.min(Math.max(centerX, estW / 2 + 4), Wpx - estW / 2 - 4);
        let row = 0;
        while (labelSlots.some((sl) => sl.row === row && Math.abs(sl.x - lx) < (sl.w + estW) / 2 + 6)) row++;
        labelSlots.push({ x: lx, w: estW, row });
        const ly = groundY + 17 + row * 30;
        const nameText = `<text class="label-name" x="${lx}" y="${ly}" text-anchor="middle">${esc(name)}${it.b.custom ? "" : ` <tspan fill="${it.sex === "m" ? "var(--male)" : "var(--female)"}">${sexSym[it.sex]}</tspan>`}</text>`;
        labels += it.b.custom ? nameText : `<a class="label-link" href="${breedUrl(it.b)}"><title>${esc(aboutTitle(it.b))}</title>${nameText}</a>`;
        labels += `<text class="label-sub" x="${lx}" y="${ly + 13}" text-anchor="middle">${fmtH(o.hCm)} · ${fmtW(pick(it.w))}</text>`;
      }
      x += o.wCm * k;
    });

    const rows = labelSlots.length ? Math.max(...labelSlots.map((s) => s.row)) + 1 : 1;
    const totalH = groundY + 14 + rows * 30;
    el.innerHTML =
      `<svg viewBox="0 0 ${Wpx} ${totalH}" role="group" aria-label="${tx("Dog size comparison drawn to scale", "Hundegrößen maßstabsgetreu im Vergleich")}">` +
      grid +
      `<line class="ground" x1="${padL - 6}" x2="${Wpx - padR}" y1="${groundY}" y2="${groundY}"/>` +
      body + labels +
      `</svg>`;
    el.style.height = `${totalH}px`;
  }

  // ---------- bars ----------
  function renderBars() {
    const its = items();
    const hb = $("#height-bars"), wb = $("#weight-bars");
    if (!its.length) {
      hb.innerHTML = wb.innerHTML = `<div class="empty">${tx("No breeds selected yet.", "Noch keine Rassen ausgewählt.")}</div>`;
      return;
    }
    const maxH = Math.max(...its.map((i) => i.h[1])) * 1.28;
    const maxW = Math.max(...its.map((i) => i.w[1])) * 1.32;
    const row = (it, r, max, fmt) => {
      const l = (r[0] / max) * 100, w = ((r[1] - r[0]) / max) * 100, a = (avg(r) / max) * 100;
      return `<div class="bar-row">
        <div class="lbl"><span class="dot" style="background:${it.color}"></span><span>${esc(it.b.dname)}${it.b.custom ? "" : ` <span class="sex-${it.sex}">${sexSym[it.sex]}</span>`}</span></div>
        <div class="bar-track" title="${esc(it.b.dname)} ${sexWord[it.sex]}: ${fmt(r)}">
          <div class="bar-range" style="left:${l}%;width:${Math.max(w, 0.6)}%;background:${it.color}"></div>
          <div class="bar-avg" style="left:${a}%;background:${it.color}"></div>
          <div class="bar-val">${fmt(r)}</div>
        </div></div>`;
    };
    hb.innerHTML = its.map((it) => row(it, it.h, maxH, fmtHR)).join("");
    wb.innerHTML = its.map((it) => row(it, it.w, maxW, fmtWR)).join("");
  }

  // ---------- table ----------
  function renderTable() {
    const its = items();
    const t = $("#data-table");
    if (!its.length) { t.innerHTML = `<tbody><tr><td class="muted">${tx("Add breeds to see their measurements.", "Füge Rassen hinzu, um ihre Maße zu sehen.")}</td></tr></tbody>`; return; }
    const ref = its[0];
    const hU = state.units === "metric" ? "cm" : "in";
    const wU = state.units === "metric" ? "kg" : "lb";
    const head = DE ? `<thead><tr>
      <th>#</th><th>Rasse</th><th>Geschlecht</th>
      <th>Größe (Bereich)</th><th>Ø Größe</th><th>Gewicht (Bereich)</th><th>Ø Gewicht</th>
      <th>Größe vs. Nr. 1</th><th>Gewicht vs. Nr. 1</th>
      <th>Flugzeugkabine</th><th>Größenklasse</th><th>Gruppe</th><th>Herkunft</th><th>Lebenserwartung</th><th>Quelle</th></tr></thead>` : `<thead><tr>
      <th>#</th><th>Breed</th><th>Sex</th>
      <th>Height range</th><th>Avg height</th><th>Weight range</th><th>Avg weight</th>
      <th>Height vs #1</th><th>Weight vs #1</th>
      <th>Airplane cabin</th><th>Size class</th><th>Group</th><th>Origin</th><th>Life span</th><th>Source</th></tr></thead>`;
    let prev = -1;
    const rows = its.map((it) => {
      const hRel = avg(it.h) / avg(ref.h), wRel = avg(it.w) / avg(ref.w);
      const same = it === ref;
      const tr = `<tr class="${it.idx !== prev && prev !== -1 ? "group-start" : ""}">
        <td><span class="dot" style="background:${it.color};display:inline-block"></span> ${it.idx + 1}</td>
        <td class="breed">${it.b.custom ? esc(it.b.dname) : `<a href="${breedUrl(it.b)}">${esc(it.b.dname)}</a>`}</td>
        <td class="sex-${it.sex}">${it.b.custom ? "—" : `${sexSym[it.sex]} ${sexWord[it.sex]}`}</td>
        <td>${fmtHR(it.h)}</td><td>${fmtH(avg(it.h))}</td>
        <td>${fmtWR(it.w)}</td><td>${fmtW(avg(it.w))}</td>
        <td class="rel">${same ? "—" : nf(round(hRel, 2)) + "×"}</td>
        <td class="rel">${same ? "—" : nf(round(wRel, 2)) + "×"}</td>
        ${(() => { const c = cabinFor(it.w); return `<td><span class="cabin cabin-${c}" title="${esc(cabinTitle(c))}">${c === "yes" ? tx("✈ Yes", "✈ Ja") : c === "some" ? tx("✈ Lighter dogs", "✈ Leichtere Hunde") : tx("No (hold)", "Nein (Frachtraum)")}</span></td>`; })()}
        <td>${sizeName(it.b.size)}</td><td>${esc(groupName(it.b.group))}</td><td>${esc(originName(it.b.origin))}</td>
        <td>${fmtLife(it.b.life)}</td>
        ${(() => { const s = sourceInfo(it.b, it.sex); return `<td class="src${s.warn ? " warn" : ""}"${s.notes ? ` title="${esc(s.notes)}"` : ""}>${esc(s.label)}${s.warn ? " ⚠" : ""}</td>`; })()}</tr>`;
      prev = it.idx;
      return tr;
    }).join("");
    t.innerHTML = head + `<tbody>${rows}</tbody>` +
      `<caption style="caption-side:bottom;text-align:left;padding-top:10px;color:var(--ink-3);font-size:12px">${DE ? `Größen in ${hU} am Widerrist, Gewichte in ${wU}. „vs. Nr. 1“ vergleicht die Durchschnittswerte mit der ersten Zeile. ⚠ = die Quelle nennt für einen Teil dieser Zeile keinen genauen Wert; Details beim Darüberfahren.` : `Heights in ${hU} at the withers, weights in ${wU}. “vs #1” compares averages to the first row. ⚠ = the source gives no exact figure for part of this row; hover for details.`}</caption>`;
  }

  // ---------- traits, behaviour & speed ----------
  const TRAITS = window.BREED_TRAITS || {};
  const BEHAV = window.BREED_BEHAV || {};
  const SPEED = window.BREED_SPEED || {};
  const TRAIT_META = DE ? [
    ["Energie", ["Niedrig", "Mittel", "Hoch"]],
    ["Haaren", ["Wenig", "Mittel", "Stark"]],
    ["Fellpflege", ["Wenig", "Mittel", "Viel"]],
    ["Mit Kindern", ["Mit Vorsicht", "Gut", "Sehr gut"]],
    ["Für Anfänger", ["Erfahrene", "Geht", "Sehr gut"]],
    ["Wohnung", ["Braucht Platz", "Möglich", "Gut"]],
  ] : [
    ["Energy", ["Low", "Moderate", "High"]],
    ["Shedding", ["Low", "Moderate", "High"]],
    ["Grooming", ["Low", "Moderate", "High"]],
    ["With children", ["Needs care", "Good", "Great"]],
    ["First-time owners", ["Experienced", "OK", "Great"]],
    ["Apartment living", ["Needs space", "Possible", "Good"]],
  ];
  const BEHAV_META = DE ? [
    ["Bellen", ["Ruhig", "Mittel", "Bellfreudig"]],
    ["Jagdtrieb", ["Gering", "Mittel", "Stark"]],
    ["Wachtrieb", ["Offen", "Wachsam", "Schutztrieb"]],
    ["Andere Hunde", ["Wählerisch", "Mittel", "Verträglich"]],
    ["Trainierbar", ["Eigenständig", "Mittel", "Lernwillig"]],
    ["Alleinbleiben", ["Klettenhund", "Mittel", "Eigenständig"]],
  ] : [
    ["Barking", ["Quiet", "Moderate", "Vocal"]],
    ["Prey drive", ["Low", "Moderate", "High"]],
    ["Guarding", ["Welcoming", "Alert", "Protective"]],
    ["Other dogs", ["Selective", "Moderate", "Social"]],
    ["Trainability", ["Independent", "Balanced", "Eager"]],
    ["Alone time", ["Velcro", "Moderate", "Independent"]],
  ];

  function renderTraits() {
    const card = $("#traits-card"), tbl = $("#traits-table");
    if (!card || !tbl) return;
    const breeds = state.entries.map((e, i) => ({ b: BY_ID[e.id], idx: i, color: colorFor(i) })).filter((x) => x.b && TRAITS[x.b.id]);
    if (!breeds.length) { card.hidden = true; tbl.innerHTML = ""; return; }
    card.hidden = false;
    const dots = (v) => `<span class="dots" aria-hidden="true">${[1, 2, 3].map((i) => `<i${i <= v ? ' class="on"' : ""}></i>`).join("")}</span>`;
    const exMin = DE ? ["30–45 Min.", "45–75 Min.", "90+ Min."] : ["30–45 min", "45–75 min", "90+ min"];
    const estCost = (b, t) => {
      const kgVal = b.wAvg, fx = DE ? 0.92 : 1.0;
      const food = (16 + 5.6 * Math.pow(kgVal, 0.75)) * fx;
      const sg = kgVal < 7 ? 0.8 : kgVal < 20 ? 1.0 : kgVal < 40 ? 1.25 : 1.5;
      const groom = (t[2] === 3 ? 64 * sg : t[2] === 2 ? 26 * sg : 10) * fx;
      const vet = (30 + 0.55 * Math.min(kgVal, 85)) * fx;
      const ins = (kgVal < 10 ? 34 : kgVal < 25 ? 44 : kgVal < 45 ? 58 : 78) * fx;
      const sup = (16 + 0.35 * Math.min(kgVal, 75)) * fx;
      const mid = food + groom + vet + ins + sup;
      const r5 = (v) => Math.round(v / 5) * 5;
      return DE ? `~${r5(mid * 0.85)}–${r5(mid * 1.15)} €` : `~$${r5(mid * 0.85)}–$${r5(mid * 1.15)}`;
    };
    const hasSpeed = breeds.some((x) => SPEED[x.b.id]);
    const head = `<thead><tr><th>#</th><th>${tx("Breed", "Rasse")}</th>${BEHAV_META.map(([lbl]) => `<th>${lbl}</th>`).join("")}${TRAIT_META.map(([lbl]) => `<th>${lbl}</th>`).join("")}<th>${tx("Daily walk", "Bewegung/Tag")}</th><th>${tx("Est. cost/mo", "Kosten/Mon.")}</th>${hasSpeed ? `<th>${tx("Sprint speed", "Sprinttempo")}</th>` : ""}</tr></thead>`;
    const costBase = DE ? "/de/rechner/hundekosten/" : "/calculators/dog-cost/";
    const rows = breeds.map(({ b, idx, color }) => {
      const t = TRAITS[b.id];
      const bh = BEHAV[b.id] || [2, 2, 2, 2, 2, 2];
      const sp = SPEED[b.id];
      let spCell = "";
      if (hasSpeed) {
        if (!sp) spCell = `<td class="muted">—</td>`;
        else {
          const mph = sp[0] != null ? sp[0] : sp[1];
          const val = state.units === "metric" ? `${nf(round(mph * 1.609344, 1))} km/h` : `${nf(round(mph, 1))} mph`;
          const sub = sp[2] ? ` (#${sp[2]})` : tx(" (1 dog)", " (1 Hund)");
          spCell = `<td><a href="${breedUrl(b)}#${DE ? "tempo" : "speed"}">${val}</a><span class="muted small">${sub}</span></td>`;
        }
      }
      return `<tr><td><span class="dot" style="background:${color};display:inline-block"></span> ${idx + 1}</td><td class="breed"><a href="${breedUrl(b)}">${esc(b.dname)}</a></td>${bh.map((v, i) => `<td><span class="tr-cell">${dots(v)}<span>${BEHAV_META[i][1][v - 1]}</span></span></td>`).join("")}${t.map((v, i) => `<td><span class="tr-cell">${dots(v)}<span>${TRAIT_META[i][1][v - 1]}</span></span></td>`).join("")}<td>${exMin[t[0] - 1]}</td><td><a href="${costBase}#breed=${b.id}" title="${esc(tx("Open full cost breakdown", "Volle Kostenaufstellung öffnen"))}">${estCost(b, t)}</a></td>${spCell}</tr>`;
    }).join("");
    // Honest myth-busting trade-off notes under the traits table
    const notes = [];
    for (const { b } of breeds) {
      const t = TRAITS[b.id];
      if (t[1] === 1 && t[2] === 3) {
        notes.push(DE ? `${esc(b.dname)}: haart wenig, braucht aber regelmäßiges Scheren (Hundefriseur).` : `${esc(b.dname)}: low shedding, but trades vacuuming for regular professional grooming.`);
      } else if ((b.size === "Toy" || b.size === "Small") && t[0] === 3) {
        notes.push(DE ? `${esc(b.dname)}: kompakt, aber sehr energiegeladen – kein reiner „Sofahund“.` : `${esc(b.dname)}: compact size, high energy — needs 90+ min/day of activity.`);
      }
    }
    tbl.innerHTML = head + `<tbody>${rows}</tbody>` + (notes.length ? `<caption style="caption-side:bottom;text-align:left;padding-top:8px;color:var(--ink-2);font-size:12.5px"><strong>${tx("Trade-offs to know:", "Wichtige Kompromisse:")}</strong> ${notes.slice(0, 3).join(" · ")}</caption>` : "");
  }

  // ---------- insight ----------
  function renderInsight() {
    const its = items();
    const el = $("#insight");
    if (its.length < 2) { el.innerHTML = ""; return; }
    const byH = [...its].sort((a, b) => avg(b.h) - avg(a.h));
    const big = byH[0], small = byH[byH.length - 1];
    const hx = avg(big.h) / avg(small.h);
    const wx = avg(big.w) / avg(small.w);
    const sexNote = (it) => (state.entries.length !== its.length || its.filter((x) => x.b === it.b).length > 1 ? ` (${DE ? sexWord[it.sex] : sexWord[it.sex].toLowerCase()})` : "");
    const n = (it) => `<strong>${it.b.custom ? esc(it.b.dname) : `<a href="${breedUrl(it.b)}">${esc(it.b.dname)}</a>`}</strong>${sexNote(it)}`;
    // German: "Der <a>Deutsche Schäferhund</a> ist im Schnitt …" (article + weak adjective form from i18n-de.js)
    const nDe = (it, cap) => { if (it.b.custom) return n(it); const [art, weak] = I.der[it.b.id]; return `${cap ? art[0].toUpperCase() + art.slice(1) : art} <strong><a href="${breedUrl(it.b)}">${esc(weak)}</a></strong>${sexNote(it)}`; };
    let extra = "";
    if (state.entries.length === 2 && !its[0].b.custom && !its[1].b.custom && its[0].b !== its[1].b) {
      const a = its[0].b, b = its[1].b;
      const ta = TRAITS[a.id], tb = TRAITS[b.id];
      const ca = cabinBreed(a), cb = cabinBreed(b);
      if (ca !== cb && (ca === "yes" || cb === "yes")) {
        const fit = ca === "yes" ? a : b;
        extra = DE ? ` Nur ${I.der[fit.id][0]} ${I.der[fit.id][1]} passt sicher in die 8-kg-Flugzeugkabine.` : ` Only the ${fit.name} fits comfortably under an 8 kg cabin limit.`;
      } else if (ta && tb && Math.abs(ta[1] - tb[1]) >= 2) {
        const low = ta[1] < tb[1] ? a : b, high = low === a ? b : a;
        extra = DE ? ` ${I.der[low.id][0][0].toUpperCase() + I.der[low.id][0].slice(1)} ${I.der[low.id][1]} haart deutlich weniger als ${I.der[high.id][0]} ${I.der[high.id][1]}.` : ` The ${low.name} sheds much less than the ${high.name}.`;
      } else if (a.life && b.life && Math.abs(avg(a.life) - avg(b.life)) >= 2.5) {
        const lng = avg(a.life) > avg(b.life) ? a : b;
        extra = DE ? ` ${I.der[lng.id][0][0].toUpperCase() + I.der[lng.id][0].slice(1)} ${I.der[lng.id][1]} lebt typischerweise ${nf(round(Math.abs(avg(a.life) - avg(b.life)), 1))} Jahre länger.` : ` The ${lng.name} typically lives about ${round(Math.abs(avg(a.life) - avg(b.life)), 1)} years longer.`;
      }
    }
    el.innerHTML = DE
      ? `<span class="pill">${nDe(big, true)} ist im Schnitt <strong>${nf(round(hx, 1))}-mal</strong> so groß und etwa <strong>${nf(round(wx, 1))}-mal</strong> so schwer wie ${nDe(small, false)}.${extra}</span>`
      : `<span class="pill">An average ${n(big)} stands <strong>${round(hx, 1)}×</strong> as tall and weighs about <strong>${round(wx, 1)}×</strong> as much as an average ${n(small)}.${extra}</span>`;
  }

  // ---------- chips ----------
  function renderChips() {
    const ul = $("#chips");
    if (!state.entries.length) { ul.innerHTML = `<li class="empty">${tx("No breeds yet — search above, pick a preset, or browse the library below.", "Noch keine Rassen: Suche oben, wähle eine Vorauswahl oder stöbere unten in der Rassenliste.")}</li>`; return; }
    const multi = state.entries.length > 1;
    ul.innerHTML = state.entries.map((e, i) => {
      const b = BY_ID[e.id];
      const btn = (v, lbl, title) => `<button data-sex="${v}" aria-pressed="${e.sex === v}" title="${title}">${lbl}</button>`;
      const move = multi ? `<span class="chip-move"><button type="button" data-move="-1" ${i === 0 ? "disabled" : ""} aria-label="${esc(tx(`Move ${b.dname} left`, `${b.dname} nach links`))}" title="${esc(tx("Move left", "Nach links"))}">‹</button><button type="button" data-move="1" ${i === state.entries.length - 1 ? "disabled" : ""} aria-label="${esc(tx(`Move ${b.dname} right`, `${b.dname} nach rechts`))}" title="${esc(tx("Move right", "Nach rechts"))}">›</button></span>` : "";
      return `<li class="chip" data-id="${e.id}">
        <span class="num" style="background:${colorFor(i)}">${i + 1}</span>
        <span class="name" title="${esc(b.dname)}">${esc(b.dname)}</span>
        ${infoLink(b)}
        ${b.custom ? "" : `<span class="mini-seg">${btn("m", "♂", sexWord.m)}${btn("f", "♀", sexWord.f)}${btn("both", "♂♀", tx("Male and female", "Rüde und Hündin"))}</span>`}
        ${move}
        <button class="x" aria-label="${esc(tx(`Remove ${b.dname}`, `${b.dname} entfernen`))}">×</button></li>`;
    }).join("");
  }

  // ---------- library ----------
  function miniSvg(b) {
    const s = sideShape(b); // thumbnails exist for the side view only
    if (s.img) return `<img class="lib-thumb" src="${s.img.replace("/web/", "/thumb/")}" alt="${esc(b.dname)}" loading="lazy" decoding="async" width="64" height="44">`;
    const w = s.maxX - s.minX, h = s.maxY;
    return `<svg viewBox="${s.minX} ${-h} ${w} ${h}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g transform="scale(1 -1)">${s.markup}</g></svg>`;
  }

  function renderLibrary() {
    const { q, group, size, sort, cabin } = state.lib;
    const qq = slug(q);
    let list = BREEDS.filter((b) => (!qq || matches(b, qq) || slug(b.origin).includes(qq) || (DE && slug(originName(b.origin)).includes(qq))) && (!group || b.group === group) && (!size || b.size === size)
      && (!cabin || (cabin === "yes" ? cabinBreed(b) === "yes" : cabinBreed(b) !== "no")));
    const cmp = {
      name: (a, b) => a.dname.localeCompare(b.dname, DE ? "de" : "en"),
      "h-desc": (a, b) => b.hAvg - a.hAvg, "h-asc": (a, b) => a.hAvg - b.hAvg,
      "w-desc": (a, b) => b.wAvg - a.wAvg, "w-asc": (a, b) => a.wAvg - b.wAvg,
    }[sort];
    list.sort(cmp);
    $("#lib-count").textContent = `· ${list.length} ${tx("of", "von")} ${BREEDS.length}`;
    const sel = new Set(state.entries.map((e) => e.id));
    $("#lib-list").innerHTML = list.map((b) => `<div class="lib-cell">
      <button class="lib-item${sel.has(b.id) ? " selected" : ""}" data-id="${b.id}" aria-pressed="${sel.has(b.id)}">
        ${miniSvg(b)}
        <span class="meta"><span class="nm" style="display:block">${esc(b.dname)}${cabinBreed(b) !== "no" ? ` <span class="cabin cabin-${cabinBreed(b)}" title="${esc(cabinTitle(cabinBreed(b)))}">${CABIN_TEXT[cabinBreed(b)]}</span>` : ""}</span>
        <span class="st" style="display:block">♂ ${fmtHR(b.m.h)} · ${fmtWR(b.m.w)}</span>
        <span class="st" style="display:block">♀ ${fmtHR(b.f.h)} · ${fmtWR(b.f.w)}</span></span>
        <span class="add">${sel.has(b.id) ? "✓" : "+"}</span>
      </button>${infoLink(b, "info lib-info")}</div>`).join("") || `<p class="muted">${tx("No breeds match.", "Keine Rasse gefunden.")} <a href="${SUGGEST_URL}${qq ? `?breed=${encodeURIComponent(q)}` : ""}">${tx("Suggest a breed →", "Rasse vorschlagen →")}</a></p>`;
  }

  const SUGGEST_URL = tx("/suggest-a-breed/", "/de/rasse-vorschlagen/");

  // ---------- controls ----------
  function syncSeg(sel, val) {
    document.querySelectorAll(`${sel} button`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === val)));
  }
  function renderControls() {
    const allSame = state.entries.length && state.entries.every((e) => e.sex === state.entries[0].sex) ? state.entries[0].sex : state.entries.length ? "" : state.defaultSex;
    syncSeg("#sex-all", allSame);
    syncSeg("#units", state.units);
    syncSeg("#size-mode", state.sizeMode);
    syncSeg("#view", state.view);
    $("#human-on").checked = state.human;
    $("#human-h").value = state.humanH;
    $("#human-h").disabled = !state.human;
    $("#human-h-out").textContent = state.units === "metric" ? `${state.humanH} cm` : `${Math.floor(cm2in(state.humanH) / 12)}′ ${Math.round(cm2in(state.humanH) % 12)}″`;
    document.querySelectorAll("#human-presets button").forEach((b) => {
      b.setAttribute("aria-pressed", String(state.human && state.humanH === +b.dataset.h));
    });
    $("#ranges-on").checked = state.ranges;
    if ($("#dims-on")) $("#dims-on").checked = state.dims;
  }

  // ---------- URL state ----------
  function writeHash() {
    const p = new URLSearchParams();
    if (state.entries.length) p.set("b", state.entries.map((e) => `${e.id}:${e.sex}`).join(","));
    if (state.units !== "metric") p.set("u", state.units);
    if (state.sizeMode !== "avg") p.set("s", state.sizeMode);
    if (state.view === "front") p.set("v", "front");
    if (!state.human) p.set("h", "0"); else if (state.humanH !== 175) p.set("h", state.humanH);
    if (!state.ranges) p.set("r", "0");
    if (state.dims) p.set("d", "1");
    const activeCustoms = state.customs.filter((c) => state.entries.some((e) => e.id === c.id));
    if (activeCustoms.length) {
      p.set("my", activeCustoms.map((c) => [c.name.replace(/[;~]/g, " "), round(c.h, 1), round(c.w, 1), c.type].join("~")).join(";"));
    }
    const h = p.toString();
    history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search);
  }
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    state.customs = [];
    if (p.has("my")) {
      p.get("my").split(";").forEach((part, idx) => {
        const [name, h, w, type] = part.split("~");
        if (+h > 0 && +w > 0) {
          const id = idx === 0 ? MY_ID : `${MY_ID}-${idx + 1}`;
          state.customs.push({
            id,
            name: (name || MY_DEFAULT).slice(0, 24),
            h: Math.min(120, +h),
            w: Math.min(120, +w),
            type: MY_TYPES.some((t) => t[0] === type) ? type : "retriever",
          });
        }
      });
    }
    syncMyDogs();
    if (p.has("b")) {
      state.entries = p.get("b").split(",").map((s) => { const [id, sex] = s.split(":"); return { id, sex: ["m", "f", "both"].includes(sex) ? sex : "m" }; })
        .filter((e) => BY_ID[e.id]).slice(0, MAX);
    }
    if (p.get("u") === "imperial") state.units = "imperial";
    else if (p.get("u") === "metric") state.units = "metric";
    else if (window.DSC && window.DSC.getUnits()) state.units = window.DSC.getUnits();
    if (["min", "max"].includes(p.get("s"))) state.sizeMode = p.get("s");
    state.view = p.get("v") === "front" ? "front" : "side";
    if (p.get("h") === "0") state.human = false; else if (+p.get("h")) state.humanH = Math.min(210, Math.max(90, +p.get("h")));
    if (p.get("r") === "0") state.ranges = false;
    state.dims = p.get("d") === "1";
    return p.has("b");
  }

  function askSize() {
    const dogs = items();
    if (dogs.length < 2) return challenge.clear();
    const sorted = dogs.slice().sort((a, b) => pick(a.h) - pick(b.h));
    const short = sorted[0], tall = sorted[sorted.length - 1];
    const low = pick(short.h), high = pick(tall.h);
    if (!(low > 0) || fmtH(low) === fmtH(high)) return challenge.clear();
    const label = dog => dog.b.dname + (dogs.some(other => other !== dog && other.b === dog.b)
      ? " (" + sexWord[dog.sex] + ")" : "");
    const ratio = high / low;
    const fact = label(short) + " · " + fmtH(low) + ". " + label(tall) + " · " + fmtH(high) + ".";
    const next = tx("Point to their shoulders. Can you add a dog whose shoulders fall in between?",
      "Zeig auf die Schultern. Findest du einen Hund, dessen Schulterhöhe dazwischenliegt?");
    const scale = {whole: label(tall) + " · " + fmtH(high), unit: label(short) + " · " + fmtH(low), ratio};
    if (ratio >= 1.5) {
      const nearest = Math.round(ratio);
      const options = [...new Set([1, 2, nearest, nearest + 2])].sort((a, b) => a - b);
      const times = nf(round(ratio, 1));
      challenge.compare(tx(
        "How many times does the shoulder height of " + label(short) + " fit into that of " + label(tall) + "? Pick the closest number.",
        "Wie oft passt die Schulterhöhe von " + label(short) + " in die von " + label(tall) + "? Wähle die nächste ganze Zahl."),
        options.map(n => n + "×"), options.indexOf(nearest),
        fact + tx(" That’s about " + times + " times as tall.", " Das ist etwa die " + times + "-fache Schulterhöhe."), next, scale);
    } else {
      const pair = dogs.filter(dog => dog === short || dog === tall);
      challenge.compare(tx("Which dog has the higher shoulders here?", "Welcher Hund hat hier die höhere Schulter?"),
        pair.map(label), pair.indexOf(tall), fact, next, scale);
    }
  }

  // ---------- update ----------
  function update({ library = true } = {}) {
    renderChips();
    renderControls();
    renderStage();
    askSize();
    renderInsight();
    renderBars();
    renderTable();
    renderTraits();
    if (library) renderLibrary();
    writeHash();
  }

  // ---------- quick search ----------
  function setupQuickSearch() {
    const input = $("#quick-search"), list = $("#quick-results");
    let results = [], active = 0;
    const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); };
    const draw = () => {
      const q = input.value.trim();
      if (!results.length && q) { list.innerHTML = `<li class="no-match"><a href="${SUGGEST_URL}?breed=${encodeURIComponent(q)}">${DE ? `Keine Rasse gefunden. „${esc(q)}“ vorschlagen →` : `No breed found. Suggest “${esc(q)}” →`}</a></li>`; list.hidden = false; return; }
      list.innerHTML = results.map((b, i) => `<li role="option" data-id="${b.id}" aria-selected="${i === active}"><span>${esc(b.dname)}${aliasHit(b, slug(input.value)) ? ` <em class="aka">(${esc(aliasHit(b, slug(input.value)))})</em>` : ""}</span><small>${sizeName(b.size)} · ${fmtHR([Math.min(b.m.h[0], b.f.h[0]), Math.max(b.m.h[1], b.f.h[1])])}</small></li>`).join("");
      list.hidden = !results.length;
    };
    input.addEventListener("input", () => {
      const q = slug(input.value);
      if (!q) { close(); return; }
      const starts = (b) => (b.keys.some((k) => k.startsWith(q)) ? 0 : 1);
      results = BREEDS.filter((b) => matches(b, q))
        .sort((a, b) => starts(a) - starts(b) || a.dname.localeCompare(b.dname, DE ? "de" : "en"))
        .slice(0, 12);
      active = 0; draw();
    });
    input.addEventListener("keydown", (e) => {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { active = Math.min(results.length - 1, active + 1); draw(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { active = Math.max(0, active - 1); draw(); e.preventDefault(); }
      else if (e.key === "Enter") { if (!results.length) { location.href = list.querySelector(".no-match a").href; return; } if (results[active]) { addBreed(results[active].id); input.value = ""; close(); } e.preventDefault(); }
      else if (e.key === "Escape") close();
    });
    list.addEventListener("mousedown", (e) => {
      const li = e.target.closest("li"); if (!li) return;
      if (li.classList.contains("no-match")) { location.href = li.querySelector("a").href; return; }
      e.preventDefault(); addBreed(li.dataset.id); input.value = ""; close(); input.focus();
    });
    input.addEventListener("blur", () => setTimeout(close, 100));
  }

  // ---------- "add your own dog" form ----------
  function setupMyDog() {
    const form = $("#mydog-form"), toggle = $("#mydog-toggle");
    form.elements.type.innerHTML = MY_TYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
    const open = (on) => {
      form.hidden = !on; toggle.setAttribute("aria-expanded", String(on));
      if (!on) return;
      const metric = state.units === "metric";
      $(".mydog-hu").textContent = metric ? "cm" : "in";
      $(".mydog-wu").textContent = metric ? "kg" : "lb";
      form.elements.name.value = "";
      form.elements.h.value = "";
      form.elements.w.value = "";
      form.elements.h.focus();
    };
    toggle.addEventListener("click", () => open(form.hidden));
    $("#mydog-cancel").addEventListener("click", () => open(false));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const metric = state.units === "metric";
      const h = +form.elements.h.value, w = +form.elements.w.value;
      if (!(h > 0) || !(w > 0)) return;
      let idx = 1;
      let id = MY_ID;
      while (state.customs.some((c) => c.id === id)) { idx++; id = `${MY_ID}-${idx}`; }
      const entry = {
        id,
        name: form.elements.name.value.trim().slice(0, 24) || (idx === 1 ? MY_DEFAULT : `${MY_DEFAULT} ${idx}`),
        h: Math.min(120, metric ? h : h * 2.54),
        w: Math.min(120, metric ? w : w / 2.20462),
        type: form.elements.type.value,
      };
      if (state.entries.length >= MAX) { toast(tx(`You can compare up to ${MAX} breeds`, `Du kannst bis zu ${MAX} Rassen vergleichen`)); return; }
      state.customs.push(entry);
      syncMyDogs();
      state.entries.unshift({ id, sex: "m" });
      open(false);
      update();
    });
  }

  // ---------- download / share the drawing as a PNG ----------
  const dataUrlCache = {};
  async function toDataUrl(url) {
    if (dataUrlCache[url]) return dataUrlCache[url];
    const blob = await fetch(url).then((r) => r.blob());
    return (dataUrlCache[url] = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); }));
  }
  async function renderPng() {
    const svg = $("#stage svg");
    if (!svg) throw new Error("nothing to export");
    const vb = svg.viewBox.baseVal, W = vb.width, H = vb.height;
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    const font = "Inter, Helvetica, Arial, sans-serif";
    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", W); clone.setAttribute("height", H);
    await Promise.all([...clone.querySelectorAll("image")].map(async (im) => im.setAttribute("href", await toDataUrl(im.getAttribute("href")))));
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = `.grid-line{stroke:${v("--grid")}}.grid-label{fill:${v("--ink-3")};font:11px ${font}}.ground{stroke:${v("--ink-3")};stroke-width:1.5}
      .human{color:${v("--ink-3")};fill:${v("--ink-3")};opacity:.45}.dog .far,.dog .ear{filter:brightness(.72)}.dog .eye{fill:${v("--surface")};opacity:.9}.dog.female{opacity:.78}.dog-img.female{opacity:1}
      .dog-key{stroke-width:3;stroke-linecap:round}.dog-key.female{stroke-dasharray:6 4}.label-link{text-decoration:none}.label-name{fill:${v("--ink")};font:600 12.5px ${font}}
      .label-sub{fill:${v("--ink-3")};font:11.5px ${font}}.badge-text{fill:#fff;font:700 11px ${font}}.range-bar{stroke:${v("--ink")};stroke-width:2}
      .range-halo{stroke:${v("--surface")};stroke-width:5;opacity:.85}.withers-line{stroke:${v("--ink-2")};stroke-width:1;stroke-dasharray:3 3;opacity:.7}.dim-line{stroke:${v("--accent")};stroke-width:1;stroke-dasharray:2 3;opacity:.75}.dim-label{fill:${v("--accent")};font:600 11px ${font}}`;
    clone.insertBefore(style, clone.firstChild);
    const xml = new XMLSerializer().serializeToString(clone).replace(/var\(--male\)/g, v("--male")).replace(/var\(--female\)/g, v("--female"));
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = 2, padX = 16, head = 72, foot = 38;
    const outW = W + padX * 2, outH = H + head + foot;
    const canvas = document.createElement("canvas");
    canvas.width = outW * scale; canvas.height = outH * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.fillStyle = v("--surface"); ctx.fillRect(0, 0, outW, outH);
    const names = [...new Set(items().map((it) => it.b.dname))];
    let title = names.join(tx(" vs ", " vs. "));
    if (title.length > 68) title = tx(`${names.length} dog breeds compared`, `${names.length} Hunderassen im Vergleich`);
    ctx.fillStyle = v("--ink"); ctx.font = `700 22px Fraunces, Georgia, serif`; ctx.fillText(title, padX + 8, 36);
    const humanStr = state.human
      ? ` · ${tx("Human", "Mensch")} ${state.units === "metric" ? `${state.humanH} cm` : `${Math.floor(cm2in(state.humanH) / 12)}′${Math.round(cm2in(state.humanH) % 12)}″`}`
      : "";
    const viewStr = state.view === "front" ? tx(" · Front view (widths illustrative)", " · Frontansicht (Breiten zur Orientierung)") : "";
    ctx.fillStyle = v("--ink-3"); ctx.font = `13px ${font}`;
    ctx.fillText(`${tx("Drawn to scale by height at the shoulder", "Maßstabsgetreu nach Schulterhöhe")}${humanStr} · ${state.units === "metric" ? "cm / kg" : "in / lb"}${viewStr}`, padX + 8, 56);
    ctx.drawImage(img, padX, head, W, H);
    ctx.strokeStyle = v("--grid"); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padX + 8, H + head + 6); ctx.lineTo(outW - padX - 8, H + head + 6); ctx.stroke();
    ctx.fillStyle = v("--ink-3"); ctx.font = `12px ${font}`; ctx.textAlign = "left";
    ctx.fillText(tx("Free interactive dog size tool", "Kostenloses interaktives Hundegrößen-Tool"), padX + 8, H + head + 25);
    ctx.fillStyle = v("--accent"); ctx.font = `600 13px ${font}`; ctx.textAlign = "right";
    ctx.fillText(DE ? "dogsizecomparison.com/de/" : "dogsizecomparison.com", outW - padX - 8, H + head + 25);
    URL.revokeObjectURL(url);
    return new Promise((res) => canvas.toBlob(res, "image/png"));
  }
  const fileName = () => `${tx("dog-size-comparison", "hundegroessen-vergleich")}-${state.entries.slice(0, 3).map((e) => e.id).join("-") || "chart"}${state.view === "front" ? tx("-front", "-vorne") : ""}.png`;
  function setupExport() {
    $("#dl-png").addEventListener("click", async () => {
      try {
        const blob = await renderPng();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = fileName();
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        toast(tx("Image downloaded", "Bild heruntergeladen"));
      } catch (err) { console.error(err); toast(tx("Couldn't create the image", "Bild konnte nicht erstellt werden")); }
    });
    const copyBtn = $("#copy-png");
    if (copyBtn) {
      const canCopyImg = typeof ClipboardItem !== "undefined" && navigator.clipboard && typeof navigator.clipboard.write === "function";
      copyBtn.hidden = !canCopyImg;
      copyBtn.addEventListener("click", async () => {
        try {
          // Pass a Promise<Blob> inside ClipboardItem so Safari preserves user activation during async rendering.
          await navigator.clipboard.write([new ClipboardItem({ "image/png": renderPng() })]);
          toast(tx("Image copied — paste anywhere", "Bild kopiert – überall einfügbar"));
        } catch (err) {
          console.error(err);
          toast(tx("Couldn't copy image — try Download instead", "Kopieren nicht möglich – nutze Herunterladen"));
        }
      });
    }
    const share = $("#share-png");
    try { share.hidden = !(navigator.canShare && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] })); } catch { share.hidden = true; }
    share.addEventListener("click", async () => {
      try {
        const blob = await renderPng();
        await navigator.share({ files: [new File([blob], fileName(), { type: "image/png" })], title: tx("Dog size comparison", "Hundegrößen-Vergleich"), url: location.href });
      } catch (err) { if (err.name !== "AbortError") toast(tx("Sharing isn't available here", "Teilen ist hier nicht verfügbar")); }
    });
  }

  // ---------- wire up ----------
  function init() {
    // filters
    $("#lib-group").innerHTML = `<option value="">${tx("All groups", "Alle Gruppen")}</option>` + [...GROUPS].sort((a, b) => groupName(a).localeCompare(groupName(b), DE ? "de" : "en")).map((g) => `<option value="${esc(g)}">${esc(groupName(g))}</option>`).join("");
    $("#lib-size").innerHTML = [`<button data-v="" aria-pressed="true">${tx("All sizes", "Alle Größen")}</button>`, ...SIZES.map((s) => `<button data-v="${s}" aria-pressed="false">${sizeName(s)}</button>`)].join("");
    $("#presets").innerHTML = PRESETS.map((p, i) => `<button data-i="${i}">${p.label}</button>`).join("") + `<button data-random>${tx("🎲 Random", "🎲 Zufall")}</button><button data-clear>${tx("Clear", "Leeren")}</button>`;

    $("#presets").addEventListener("click", (e) => {
      const btn = e.target.closest("button"); if (!btn) return;
      if (btn.hasAttribute("data-clear")) { state.entries = []; update(); return; }
      if (btn.hasAttribute("data-random")) { pickRandom(); return; }
      const p = PRESETS[+btn.dataset.i];
      state.entries = p.ids.filter((id) => BY_ID[id]).map((id) => ({ id, sex: state.defaultSex }));
      update();
    });

    $("#chips").addEventListener("click", (e) => {
      const li = e.target.closest(".chip"); if (!li) return;
      const id = li.dataset.id;
      if (e.target.closest(".x")) { removeBreed(id); return; }
      const mv = e.target.closest("[data-move]");
      if (mv) { moveBreed(id, +mv.dataset.move); return; }
      const sb = e.target.closest("[data-sex]");
      if (sb) { state.entries.find((x) => x.id === id).sex = sb.dataset.sex; update({ library: false }); }
    });

    $("#sex-all").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.defaultSex = b.dataset.v;
      state.entries.forEach((x) => (x.sex = b.dataset.v));
      update({ library: false });
    });
    $("#units").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.units = b.dataset.v;
      if (window.DSC) window.DSC.setUnits(state.units);
      update();
    });
    $("#size-mode").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.sizeMode = b.dataset.v; update({ library: false });
    });
    $("#view").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.view = b.dataset.v; update({ library: false });
    });
    $("#human-on").addEventListener("change", (e) => { state.human = e.target.checked; update({ library: false }); });
    $("#human-h").addEventListener("input", (e) => { state.humanH = +e.target.value; update({ library: false }); });
    $("#human-presets").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.humanH = +b.dataset.h; state.human = true; update({ library: false });
    });
    $("#ranges-on").addEventListener("change", (e) => { state.ranges = e.target.checked; update({ library: false }); });
    if ($("#dims-on")) $("#dims-on").addEventListener("change", (e) => { state.dims = e.target.checked; update({ library: false }); });

    $("#lib-search").addEventListener("input", (e) => { state.lib.q = e.target.value; renderLibrary(); });
    $("#lib-group").addEventListener("change", (e) => { state.lib.group = e.target.value; renderLibrary(); });
    $("#lib-sort").addEventListener("change", (e) => { state.lib.sort = e.target.value; renderLibrary(); });
    $("#lib-cabin").addEventListener("change", (e) => { state.lib.cabin = e.target.value; renderLibrary(); });
    $("#cabin-rule").textContent = DE
      ? `✈ Flugzeugtauglich = Hund + Tasche höchstens ${CABIN.limitKg} kg, die strengste übliche Kabinengrenze (Lufthansa, KLM, Air France, Turkish Airlines). Für den Hund bleiben damit etwa ${nf(CABIN_MAX_DOG)} kg. „Teils“ heißt: Nur leichtere Hunde der Rasse passen. Die Regeln unterscheiden sich je nach Airline und Strecke, frag also immer bei deiner nach.`
      : `✈ Airplane friendly = dog + carrier within ${CABIN.limitKg} kg, the strictest common cabin limit (Lufthansa, KLM, Air France, Turkish Airlines). That leaves about ${CABIN_MAX_DOG} kg for the dog. “Some” means only lighter dogs of the breed fit. Rules vary by airline and route, so always check with yours.`;
    $("#lib-size").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.lib.size = b.dataset.v;
      $("#lib-size").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderLibrary();
    });
    $("#lib-list").addEventListener("click", (e) => {
      const b = e.target.closest(".lib-item"); if (b) toggleBreed(b.dataset.id);
    });

    $("#copy-link").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(location.href); toast(tx("Link copied", "Link kopiert")); }
      catch { toast(tx("Copy the address bar to share", "Kopiere zum Teilen die Adresszeile")); }
    });

    setupQuickSearch();
    setupMyDog();
    setupExport();

    if (!readHash()) {
      state.entries = ["chihuahua", "beagle", "labrador-retriever", "great-dane"].map((id) => ({ id, sex: "m" }));
    }

    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(renderStage, 80); });
    window.addEventListener("hashchange", () => { readHash(); update(); });

    update();
  }

  init();
})();
