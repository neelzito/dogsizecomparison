/*
 * Interactive Bilingual Dog & Cynology Glossary (/glossary/ & /de/hunde-lexikon/).
 */
(function () {
  "use strict";

  const root = document.getElementById("glossary-studio");
  const data = window.GLOSSARY_DATA;
  if (!root || !data || !data.terms) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const catMap = Object.fromEntries(data.cats.map((c) => [c.id, c]));
  const sorted = [...data.terms].sort((a, b) => a.term.localeCompare(b.term, DE ? "de" : "en"));

  const st = { q: "", cat: "all", letter: "" };

  function firstLetter(term) {
    const ch = norm(term).replace(/[^a-z0-9]/g, "").charAt(0).toUpperCase();
    return /[A-Z]/.test(ch) ? ch : "#";
  }

  function render() {
    const qn = norm(st.q.trim());
    const catFiltered = sorted.filter((t) => st.cat === "all" || t.cat === st.cat);
    const availableLetters = new Set(catFiltered.map((t) => firstLetter(t.term)));

    const list = catFiltered.filter((t) => {
      if (st.letter && firstLetter(t.term) !== st.letter) return false;
      if (!qn) return true;
      return norm(t.term).includes(qn) || norm(t.other).includes(qn) || norm(t.def).includes(qn);
    });

    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const activeInput = document.activeElement && document.activeElement.id === "gl-q";
    const selPos = activeInput ? document.activeElement.selectionStart : null;

    root.innerHTML = `
      <section class="card">
        <div class="gl-controls">
          <label class="gl-search-wrap">
            <span class="sr-only">${DE ? "Begriff suchen (Deutsch oder Englisch)" : "Search terms (English or German)"}</span>
            <input type="search" id="gl-q" value="${esc(st.q)}" placeholder="${DE ? "Begriff suchen, z. B. Widerrist, Merle, MDR1, Whale Eye, BCS…" : "Search terms, e.g. withers, merle, MDR1, whale eye, BCS, Widerrist…"}">
          </label>
          <div class="gl-count muted small"><strong>${list.length}</strong> / ${sorted.length} ${DE ? "Begriffe" : "terms"}</div>
        </div>

        <div class="finder-chips" style="margin-top:12px;" role="group" aria-label="${DE ? "Kategorien" : "Categories"}">
          <button type="button" class="f-chip ${st.cat === "all" ? "is-on" : ""}" data-cat="all">${DE ? "Alle" : "All"} (${sorted.length})</button>
          ${data.cats.map((c) => {
            const cnt = sorted.filter((t) => t.cat === c.id).length;
            return `<button type="button" class="f-chip ${st.cat === c.id ? "is-on" : ""}" data-cat="${c.id}" style="--cc:${c.color}">${esc(c.label)} (${cnt})</button>`;
          }).join("")}
        </div>

        <div class="gl-alpha" role="group" aria-label="A–Z">
          <button type="button" class="gl-let ${st.letter === "" ? "is-on" : ""}" data-let="">${DE ? "Alle" : "All"}</button>
          ${letters.map((L) => {
            const has = availableLetters.has(L);
            return `<button type="button" class="gl-let ${st.letter === L ? "is-on" : ""}" data-let="${L}" ${has ? "" : "disabled"}>${L}</button>`;
          }).join("")}
        </div>
      </section>

      <div class="gl-grid" style="margin-top:16px;">
        ${list.length === 0 ? `<div class="card"><p class="muted" style="margin:0;">${DE ? "Keine passenden Begriffe gefunden." : "No matching terms found."}</p></div>` : list.map((t) => {
          const c = catMap[t.cat] || { color: "#2f6db5", label: "" };
          return `<article class="gl-card" id="term-${esc(t.id)}">
            <div class="gl-card-head">
              <h3>${esc(t.term)}</h3>
              <span class="gl-cat-pill" style="color:#fff;border-color:${c.color};background:${c.color};">${esc(c.label)}</span>
            </div>
            <div class="gl-other small muted">${DE ? "Englisch:" : "German:"} <strong>${esc(t.other)}</strong></div>
            <p class="small" style="margin:6px 0 8px;line-height:1.55;">${esc(t.def)}</p>
            ${t.link ? `<a class="small gl-link" href="${esc(t.link)}">${DE ? "Im Werkzeug / Ratgeber vertiefen →" : "Explore in tool / guide →"}</a>` : ""}
          </article>`;
        }).join("")}
      </div>
    `;

    const qEl = document.getElementById("gl-q");
    qEl.addEventListener("input", (e) => { st.q = e.target.value; st.letter = ""; render(); });
    if (activeInput) { qEl.focus(); if (selPos !== null) qEl.setSelectionRange(selPos, selPos); }

    root.querySelectorAll("[data-cat]").forEach((btn) =>
      btn.addEventListener("click", () => { st.cat = btn.dataset.cat; st.letter = ""; render(); })
    );
    root.querySelectorAll("[data-let]").forEach((btn) =>
      btn.addEventListener("click", () => { st.letter = btn.dataset.let; render(); })
    );
  }

  render();
})();
