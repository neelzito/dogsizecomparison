/*
 * Interactive Toxic Foods & Plants for Dogs Lookup
 * (/toxic-foods-plants/ & /de/giftige-lebensmittel-pflanzen/).
 */
(function () {
  "use strict";

  const root = document.getElementById("toxic-studio");
  const data = window.TOXIC_DATA;
  if (!root || !data || !data.items) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const riskMap = Object.fromEntries(data.risks.map((r) => [r.id, r]));
  const st = { q: "", kind: "all", risk: "all" };

  function render() {
    const qn = norm(st.q.trim());
    const list = data.items.filter((x) => {
      if (st.kind !== "all" && x.kind !== st.kind) return false;
      if (st.risk !== "all" && x.risk !== st.risk) return false;
      if (!qn) return true;
      return norm(x.name).includes(qn) || norm(x.other).includes(qn) || norm(x.latin).includes(qn) || norm(x.toxin).includes(qn) || norm(x.where).includes(qn) || norm(x.signs).includes(qn);
    });

    const activeInput = document.activeElement && document.activeElement.id === "tx-q";
    const selPos = activeInput ? document.activeElement.selectionStart : null;

    const nFoods = data.items.filter((x) => x.kind === "food").length;
    const nPlants = data.items.filter((x) => x.kind === "plant").length;

    root.innerHTML = `
      <section class="card">
        <div class="gl-controls">
          <label class="gl-search-wrap">
            <span class="sr-only">${DE ? "Lebensmittel oder Pflanze suchen" : "Search toxic foods or plants"}</span>
            <input type="search" id="tx-q" value="${esc(st.q)}" placeholder="${DE ? "Suchen, z. B. Schokolade, Trauben, Xylit, Zwiebel, Eibe, Monstera…" : "Search, e.g. chocolate, grapes, xylitol, onion, sago palm, lily…"}">
          </label>
          <div class="gl-count muted small"><strong>${list.length}</strong> / ${data.items.length} ${DE ? "Einträge" : "entries"}</div>
        </div>

        <div class="finder-chips" style="margin-top:12px;" role="group" aria-label="${DE ? "Kategorie" : "Category"}">
          <button type="button" class="f-chip ${st.kind === "all" ? "is-on" : ""}" data-kind="all">${DE ? "Alle" : "All"} (${data.items.length})</button>
          <button type="button" class="f-chip ${st.kind === "food" ? "is-on" : ""}" data-kind="food" style="--cc:#2f6db5">${DE ? "Lebensmittel" : "Foods"} (${nFoods})</button>
          <button type="button" class="f-chip ${st.kind === "plant" ? "is-on" : ""}" data-kind="plant" style="--cc:#3d8b5a">${DE ? "Pflanzen" : "Plants"} (${nPlants})</button>
        </div>

        <div class="finder-chips" style="margin-top:8px;" role="group" aria-label="${DE ? "Gefahrenstufe" : "Risk level"}">
          <button type="button" class="f-chip ${st.risk === "all" ? "is-on" : ""}" data-risk="all">${DE ? "Alle Stufen" : "All risk levels"}</button>
          ${data.risks.map((r) => {
            const cnt = data.items.filter((x) => (st.kind === "all" || x.kind === st.kind) && x.risk === r.id).length;
            return `<button type="button" class="f-chip ${st.risk === r.id ? "is-on" : ""}" data-risk="${r.id}" style="--cc:${r.color}">${esc(r.label)} (${cnt})</button>`;
          }).join("")}
        </div>

        <div class="tp-grid" style="margin-top:14px;">
          ${list.length === 0 ? `<p class="muted">${DE ? "Keine passenden Einträge gefunden." : "No matching foods or plants found."}</p>` : list.map((x) => {
            const r = riskMap[x.risk] || { color: "#b91c1c", label: "" };
            const kindLbl = x.kind === "food" ? (DE ? "Lebensmittel" : "Food") : (DE ? "Pflanze" : "Plant");
            return `<article class="tp-card" style="border-top-color:${r.color};">
              <div class="gl-card-head">
                <div>
                  <span class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.04em;">${kindLbl}</span>
                  <h3>${esc(x.name)}</h3>
                  <div class="small muted"><em>${esc(x.latin)}</em> · ${DE ? "EN:" : "DE:"} ${esc(x.other)}</div>
                </div>
                <span class="gl-cat-pill" style="color:#fff;border-color:${r.color};background:${r.color};">${esc(r.label)}</span>
              </div>
              <div class="tp-meta small">
                <span><strong>${DE ? "Wirkstoff:" : "Toxin:"}</strong> ${esc(x.toxin)}</span>
                <span><strong>${DE ? "Typische Quellen:" : "Common sources:"}</strong> ${esc(x.where)}</span>
              </div>
              <p class="small" style="margin:6px 0 8px;line-height:1.5;">${esc(x.signs)}</p>
              <div class="tp-tag ${x.risk === "emergency" ? "is-danger" : "is-warn"}">${esc(x.note)}</div>
            </article>`;
          }).join("")}
        </div>
      </section>
    `;

    const qEl = document.getElementById("tx-q");
    qEl.addEventListener("input", (e) => { st.q = e.target.value; render(); });
    if (activeInput) { qEl.focus(); if (selPos !== null) qEl.setSelectionRange(selPos, selPos); }

    root.querySelectorAll("[data-kind]").forEach((btn) =>
      btn.addEventListener("click", () => { st.kind = btn.dataset.kind; render(); })
    );
    root.querySelectorAll("[data-risk]").forEach((btn) =>
      btn.addEventListener("click", () => { st.risk = btn.dataset.risk; render(); })
    );
  }

  render();
})();
