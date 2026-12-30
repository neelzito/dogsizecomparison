/*
 * Interactive Canine Genetic Health & DNA Panels Explorer
 * (/genetics-health/ & /de/erbkrankheiten/).
 */
(function () {
  "use strict";

  const root = document.getElementById("genetics-health-studio");
  const data = window.GENETICS_HEALTH_DATA;
  if (!root || !data || !data.conditions) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const grpMap = Object.fromEntries(data.groups.map((g) => [g.id, g]));
  const st = { q: "", grp: "all" };

  function render() {
    const qn = norm(st.q.trim());
    const list = data.conditions.filter((c) => {
      if (st.grp !== "all" && c.group !== st.grp) return false;
      if (!qn) return true;
      return norm(c.name).includes(qn) || norm(c.code).includes(qn) || norm(c.gene).includes(qn) || norm(c.summary).includes(qn)
        || c.breeds.some((b) => norm(b.name).includes(qn));
    });

    const activeInput = document.activeElement && document.activeElement.id === "gh-q";
    const selPos = activeInput ? document.activeElement.selectionStart : null;

    root.innerHTML = `
      <section class="card">
        <div class="gl-controls">
          <label class="gl-search-wrap">
            <span class="sr-only">${DE ? "Erbkrankheit, Gen oder Rasse suchen" : "Search condition, gene or breed"}</span>
            <input type="search" id="gh-q" value="${esc(st.q)}" placeholder="${DE ? "Suchen, z. B. MDR1, Collie, Labrador, IVDD, Dackel, PRA, HD…" : "Search, e.g. MDR1, Collie, Labrador, IVDD, Dachshund, PRA, hip…"}">
          </label>
          <div class="gl-count muted small"><strong>${list.length}</strong> / ${data.conditions.length} ${DE ? "Themen" : "conditions"}</div>
        </div>

        <div class="finder-chips" style="margin-top:12px;" role="group">
          <button type="button" class="f-chip ${st.grp === "all" ? "is-on" : ""}" data-grp="all">${DE ? "Alle" : "All"} (${data.conditions.length})</button>
          ${data.groups.map((g) => {
            const cnt = data.conditions.filter((c) => c.group === g.id).length;
            return `<button type="button" class="f-chip ${st.grp === g.id ? "is-on" : ""}" data-grp="${g.id}" style="--cc:${g.color}">${esc(g.label)} (${cnt})</button>`;
          }).join("")}
        </div>
      </section>

      <div class="gen-grid">
        ${list.length === 0 ? `<div class="card"><p class="muted" style="margin:0;">${DE ? "Keine passenden Einträge gefunden." : "No matching conditions found."}</p></div>` : list.map((c) => {
          const g = grpMap[c.group] || { color: "#2f6db5", label: "" };
          return `<article class="card gen-card" style="border-top:3px solid ${g.color};">
            <div class="gl-card-head">
              <div>
                <span class="small muted" style="font-weight:700;">${esc(c.gene)} · ${esc(c.mode)}</span>
                <h3 style="margin:2px 0 0;">${esc(c.name)}</h3>
              </div>
              <span class="gl-cat-pill" style="color:#fff;border-color:${g.color};background:${g.color};">${esc(c.code)}</span>
            </div>
            <p class="small" style="margin:10px 0 8px;line-height:1.55;">${esc(c.summary)}</p>
            <p class="small muted" style="margin:0 0 10px;line-height:1.5;"><strong>${DE ? "Praxis & Zucht:" : "Screening & care:"}</strong> ${esc(c.action)}</p>
            ${c.breeds.length ? `<div class="lin-chip-row">
              ${c.breeds.map((b) => `<a class="lin-chip" href="${esc(b.url)}" style="text-decoration:none;"><img src="/img/dogs/thumb/${esc(b.id)}.webp" alt="" width="28" height="20" loading="lazy"><span>${esc(b.name)}</span></a>`).join("")}
            </div>` : ""}
          </article>`;
        }).join("")}
      </div>
    `;

    const qEl = document.getElementById("gh-q");
    qEl.addEventListener("input", (e) => { st.q = e.target.value; render(); });
    if (activeInput) { qEl.focus(); if (selPos !== null) qEl.setSelectionRange(selPos, selPos); }
    root.querySelectorAll("[data-grp]").forEach((btn) =>
      btn.addEventListener("click", () => { st.grp = btn.dataset.grp; render(); })
    );
  }

  render();
})();
