/*
 * Interactive Embeddable Dog Size Comparison Widget Builder (/embed/ & /de/einbetten/)
 * AND chrome-free standalone widget renderer (/widget/).
 */
(function () {
  "use strict";

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  // ---------- 1. Standalone chrome-free /widget/ renderer ----------
  const widgetRoot = document.getElementById("dsc-widget");
  if (widgetRoot && window.BREED_ROWS && window.DOG_IMAGES) {
    const params = new URLSearchParams(location.search || location.hash.replace(/^#/, ""));
    const lang = params.get("lang") === "de" ? "de" : "en";
    const isDe = lang === "de";
    const view = params.get("view") === "front" ? "front" : "side";
    const humanCm = params.get("human") === "0" ? 0 : Math.max(90, Math.min(210, parseInt(params.get("human") || "175", 10) || 175));
    const I = isDe && window.I18N ? window.I18N : null;

    const rows = [...window.BREED_ROWS, ...(window.WILD_ROWS || [])];
    const byId = {};
    for (const r of rows) {
      const id = slug(r[0]);
      const hCm = Math.round(((r[4] + r[5]) / 2 + (r[6] + r[7]) / 2) / 2);
      const wild = r[1] === "Wild Canids";
      byId[id] = {
        id,
        name: I ? (I.names[id] || r[0]) : r[0],
        hCm,
        url: I ? (I.urls[id] || `/de/rassen/${id}/`) : (wild ? `/wolves/${id}/` : `/breeds/${id}/`),
      };
    }

    const rawIds = (params.get("b") || "chihuahua,beagle,labrador-retriever,great-dane")
      .split(",").map((s) => s.trim()).filter((id) => byId[id]);
    const ids = (rawIds.length ? rawIds : ["chihuahua", "beagle", "labrador-retriever", "great-dane"]).slice(0, 4);

    const COLORS = ["#a7421d", "#2f6db5", "#3d8b5a", "#8a4fbf"];
    const IM = view === "front" && window.DOG_IMAGES_FRONT ? window.DOG_IMAGES_FRONT : window.DOG_IMAGES;
    const imgDir = view === "front" ? "/img/dogs/front/" : "/img/dogs/web/";

    const objs = [];
    if (humanCm) objs.push({ kind: "human", hCm: humanCm, wCm: 0.34 * humanCm, maxY: 1 });
    ids.forEach((id, i) => {
      const b = byId[id];
      const [aspect, wy] = IM[id] || [1.2, 0.75];
      const maxY = 1 / wy;
      objs.push({ kind: "dog", b, id, hCm: b.hCm, wCm: aspect * maxY * b.hCm, maxY, color: COLORS[i % COLORS.length] });
    });

    const W = 740, H = 305, padL = 42, padR = 46, padT = 22, padB = 46;
    const maxTop = Math.max(...objs.map((o) => o.maxY * o.hCm), 80);
    const gap = Math.max(8, maxTop * 0.065);
    const totalW = objs.reduce((s, o, i) => s + o.wCm + (i ? gap : 0), 0);
    const k = Math.min((W - padL - padR) / totalW, (H - padT - padB) / (maxTop * 1.06));
    const groundY = H - padB;
    let x = padL + Math.max(0, (W - padL - padR - totalW * k) / 2);

    const visCm = (groundY - padT + 8) / k;
    const stepCm = visCm > 160 ? 50 : visCm > 80 ? 25 : 20;
    let grid = "";
    for (let v = 0; v <= visCm; v += stepCm) {
      const y = groundY - v * k;
      if (y < padT + 8) break;
      if (v > 0) grid += `<line x1="${padL - 4}" x2="${W - padR + 4}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#ece5d8"/>`;
      grid += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#536876">${v}</text>`;
      if (v > 0) grid += `<text x="${W - padR + 8}" y="${(y + 4).toFixed(1)}" font-size="10.5" fill="#536876">${Math.round(v / 2.54)}"</text>`;
    }
    grid += `<text x="${padL - 8}" y="${padT - 8}" text-anchor="end" font-size="10" fill="#536876">cm</text>`;
    grid += `<text x="${W - padR + 8}" y="${padT - 8}" font-size="10" fill="#536876">in</text>`;

    let body = "";
    objs.forEach((o, i) => {
      if (i) x += gap * k;
      const drawW = o.wCm * k;
      const drawH = o.maxY * o.hCm * k;
      const cx = x + drawW / 2;
      if (o.kind === "human") {
        const s = o.hCm * k;
        body += `<g transform="translate(${cx.toFixed(1)} ${groundY}) scale(${s.toFixed(3)} ${(-s).toFixed(3)})" fill="#8c8072" opacity="0.6"><circle cx="0" cy="0.925" r="0.068"/><path d="M-0.105 0.79Q0 0.83 0.105 0.79L0.085 0.5L-0.085 0.5Z"/><path d="M-0.045 0.5L-0.052 0.03M0.045 0.5L0.052 0.03" stroke="#8c8072" stroke-width="0.075" stroke-linecap="round"/></g>
          <text x="${cx.toFixed(1)}" y="${groundY + 16}" text-anchor="middle" font-size="11.5" font-weight="650" fill="#10293e">${isDe ? "Mensch" : "Human"}</text>
          <text x="${cx.toFixed(1)}" y="${groundY + 31}" text-anchor="middle" font-size="10.5" fill="#405e6d">${o.hCm} cm</text>`;
      } else {
        const inch = Math.round(o.hCm / 2.54);
        body += `<a href="https://dogsizecomparison.com${esc(o.b.url)}" target="_blank" rel="noopener">
          <image href="${imgDir}${esc(o.id)}.webp" x="${x.toFixed(1)}" y="${(groundY - drawH).toFixed(1)}" width="${drawW.toFixed(1)}" height="${drawH.toFixed(1)}" preserveAspectRatio="xMidYMax meet"/>
          <line x1="${(cx - 16).toFixed(1)}" x2="${(cx + 16).toFixed(1)}" y1="${groundY + 4}" y2="${groundY + 4}" stroke="${o.color}" stroke-width="3" stroke-linecap="round"/>
          <text x="${cx.toFixed(1)}" y="${groundY + 18}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#10293e">${esc(o.b.name)}</text>
          <text x="${cx.toFixed(1)}" y="${groundY + 32}" text-anchor="middle" font-size="10.5" fill="#405e6d">${o.hCm} cm · ${inch} in</text>
        </a>`;
      }
      x += drawW;
    });

    const fullUrl = `https://dogsizecomparison.com/${isDe ? "de/" : ""}#b=${ids.map((id) => `${id}:m`).join(",")}`;
    widgetRoot.innerHTML = `<div class="dsc-w-box">
      <svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;" role="img" aria-label="Dog Size Comparison to-scale chart">
        ${grid}
        <line x1="${padL - 4}" x2="${W - padR + 4}" y1="${groundY}" y2="${groundY}" stroke="#536876" stroke-width="1.5"/>
        ${body}
      </svg>
      <div class="dsc-w-foot">
        <span>${isDe ? "Maßstabsgetreu nach Schulterhöhe am Widerrist" : "Drawn to scale by height at the withers"}</span>
        <a href="${esc(fullUrl)}" target="_blank" rel="noopener">${isDe ? "Interaktiv auf DogSizeComparison.com öffnen →" : "Open interactive tool on DogSizeComparison.com →"}</a>
      </div>
    </div>`;
    return;
  }

  // ---------- 2. Embed Builder UI (/embed/ & /de/einbetten/) ----------
  const builderRoot = document.getElementById("embed-builder");
  const data = window.EMBED_DATA;
  if (!builderRoot || !data || !data.breeds) return;

  const breeds = data.breeds;
  const st = {
    b1: "chihuahua",
    b2: "beagle",
    b3: "labrador-retriever",
    b4: "great-dane",
    human: 175,
    view: "side",
  };

  function buildUrl() {
    const list = [st.b1, st.b2, st.b3, st.b4].filter(Boolean);
    return `https://dogsizecomparison.com/widget/?b=${list.join(",")}&lang=${DE ? "de" : "en"}&human=${st.human}&view=${st.view}`;
  }

  function renderBuilder() {
    const localUrl = buildUrl().replace("https://dogsizecomparison.com", "");
    const absUrl = buildUrl();
    const snippet = `<iframe src="${absUrl}" width="100%" height="356" style="border:1px solid #e4dbc9;border-radius:14px;max-width:780px;display:block;" loading="lazy" title="${DE ? "Hundegrößen-Vergleich — Dog Size Comparison" : "Dog Breed Size Comparison — Dog Size Comparison"}"></iframe>\n<p style="font-size:12px;margin:4px 0 0;">${DE ? "Grafik:" : "Chart via"} <a href="https://dogsizecomparison.com/${DE ? "de/" : ""}" rel="noopener">${DE ? "Hundegrößen-Vergleich" : "Dog Size Comparison"}</a></p>`;

    const opts = (sel, allowEmpty) =>
      (allowEmpty ? `<option value="">${DE ? "— Keine —" : "— None —"}</option>` : "") +
      breeds.map((b) => `<option value="${esc(b.id)}" ${b.id === sel ? "selected" : ""}>${esc(b.name)} (${b.draw} cm)</option>`).join("");

    builderRoot.innerHTML = `<section class="card">
      <h2>${DE ? "1. Rassen & Ansicht für dein Widget auswählen (bis zu 4)" : "1. Pick up to 4 breeds and view for your embed"}</h2>
      <div class="calc-fields-grid">
        <label class="calc-field-box"><span>${DE ? "Hund 1" : "Dog 1"}</span><select id="em-b1">${opts(st.b1, false)}</select></label>
        <label class="calc-field-box"><span>${DE ? "Hund 2" : "Dog 2"}</span><select id="em-b2">${opts(st.b2, true)}</select></label>
        <label class="calc-field-box"><span>${DE ? "Hund 3" : "Dog 3"}</span><select id="em-b3">${opts(st.b3, true)}</select></label>
        <label class="calc-field-box"><span>${DE ? "Hund 4" : "Dog 4"}</span><select id="em-b4">${opts(st.b4, true)}</select></label>
        <label class="calc-field-box"><span>${DE ? "Mensch als Maßstab" : "Human scale figure"}</span>
          <select id="em-human">
            <option value="175" ${st.human === 175 ? "selected" : ""}>${DE ? "Erwachsener (175 cm)" : "Adult (175 cm / 5'9\")"}</option>
            <option value="120" ${st.human === 120 ? "selected" : ""}>${DE ? "Kind (120 cm)" : "Child (120 cm / 3'11\")"}</option>
            <option value="0" ${st.human === 0 ? "selected" : ""}>${DE ? "Ohne Mensch" : "Hide human"}</option>
          </select>
        </label>
        <label class="calc-field-box"><span>${DE ? "Ansicht" : "View"}</span>
          <select id="em-view">
            <option value="side" ${st.view === "side" ? "selected" : ""}>${DE ? "Seitenansicht" : "Side view"}</option>
            <option value="front" ${st.view === "front" ? "selected" : ""}>${DE ? "Frontansicht" : "Front view"}</option>
          </select>
        </label>
      </div>
      <div class="presets" style="margin-bottom:14px;">
        <button type="button" data-ep="chihuahua,beagle,labrador-retriever,great-dane">${DE ? "Klein bis Riesig" : "Tiny to Giant"}</button>
        <button type="button" data-ep="toy-poodle,miniature-poodle,medium-poodle,standard-poodle">${DE ? "Pudel-Größen" : "Poodle Sizes"}</button>
        <button type="button" data-ep="siberian-husky,alaskan-malamute,samoyed">${DE ? "Schlittenhunde" : "Sled Dogs"}</button>
        <button type="button" data-ep="german-shepherd-dog,northwestern-wolf,great-dane">${DE ? "Hund vs. Wolf" : "Dog vs. Wolf"}</button>
      </div>

      <span class="control-label">${DE ? "Live-Vorschau" : "Live preview"}</span>
      <iframe src="${esc(localUrl)}" class="embed-preview-frame" title="Widget preview"></iframe>

      <div style="margin-top:14px;">
        <div class="anat-card-head">
          <span class="control-label">${DE ? "HTML-Einbettungscode (kostenlos nutzbar)" : "Copy-paste HTML embed code (free to use)"}</span>
          <button type="button" class="btn-primary" id="em-copy">${DE ? "Code kopieren" : "Copy HTML code"}</button>
        </div>
        <textarea id="em-code" class="embed-code-area" rows="4" readonly>${esc(snippet)}</textarea>
      </div>
    </section>`;

    ["b1", "b2", "b3", "b4"].forEach((k) => {
      document.getElementById(`em-${k}`).addEventListener("change", (e) => { st[k] = e.target.value; renderBuilder(); });
    });
    document.getElementById("em-human").addEventListener("change", (e) => { st.human = parseInt(e.target.value, 10); renderBuilder(); });
    document.getElementById("em-view").addEventListener("change", (e) => { st.view = e.target.value; renderBuilder(); });
    builderRoot.querySelectorAll("[data-ep]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const parts = btn.dataset.ep.split(",");
        st.b1 = parts[0] || ""; st.b2 = parts[1] || ""; st.b3 = parts[2] || ""; st.b4 = parts[3] || "";
        renderBuilder();
      })
    );
    document.getElementById("em-copy").addEventListener("click", () => {
      const ta = document.getElementById("em-code");
      ta.select();
      try { navigator.clipboard.writeText(ta.value); } catch { document.execCommand("copy"); }
      const b = document.getElementById("em-copy");
      b.textContent = DE ? "✓ Kopiert!" : "✓ Copied!";
      setTimeout(() => { b.textContent = DE ? "Code kopieren" : "Copy HTML code"; }, 1800);
    });
  }

  renderBuilder();
})();
