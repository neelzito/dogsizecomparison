/*
 * Interactive Dog Breed Genetic Family Tree & Lineage Explorer
 * (/lineage/ & /de/stammbaum/).
 */
(function () {
  "use strict";

  const root = document.getElementById("lineage-studio");
  const data = window.LINEAGE_DATA;
  if (!root || !data || !data.groups) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const groups = data.groups;
  const breeds = data.breeds;
  const parentsMap = data.parents || {};
  const byId = Object.fromEntries(breeds.map((b) => [b.id, b]));
  const groupById = Object.fromEntries(groups.map((g) => [g.id, g]));
  const breedGroup = {};
  for (const g of groups) for (const id of g.breeds) breedGroup[id] = g.id;

  const childrenMap = {};
  for (const [childId, pList] of Object.entries(parentsMap)) {
    for (const pId of pList) {
      if (!childrenMap[pId]) childrenMap[pId] = [];
      childrenMap[pId].push(childId);
    }
  }

  const hp = new URLSearchParams(location.hash.replace(/^#/, ""));
  let activeGroup = groupById[hp.get("g")] ? hp.get("g") : "all";
  let activeBreed = byId[hp.get("b")] ? hp.get("b") : "labrador-retriever";
  let searchQ = "";

  function renderTreeSvg() {
    const rootX = 195, rootY = 200;
    const nodeX = 525;
    const ys = [32, 74, 116, 158, 200, 242, 284, 326, 368];

    const branches = groups.map((g, i) => {
      const y = ys[i];
      const isActive = activeGroup === g.id || (activeGroup === "all" && breedGroup[activeBreed] === g.id);
      const isDim = activeGroup !== "all" && activeGroup !== g.id;
      const midX = 355;
      const d = `M${rootX + 88},${rootY} C${midX},${rootY} ${midX},${y} ${nodeX - 10},${y}`;
      return `<g class="lin-node ${isActive ? "is-active" : ""} ${isDim ? "is-dim" : ""}" data-group="${g.id}" tabindex="0" role="button" aria-label="${esc(g.name)} (${g.breeds.length})">
        <path d="${d}" fill="none" stroke="${g.color}" stroke-width="${isActive ? 4 : 2.5}" opacity="${isDim ? 0.25 : 0.85}"/>
        <rect x="${nodeX - 10}" y="${y - 16}" width="325" height="32" rx="16" fill="${isActive ? g.color : "var(--surface)"}" stroke="${g.color}" stroke-width="2"/>
        <circle cx="${nodeX + 10}" cy="${y}" r="5.5" fill="${isActive ? "#fff" : g.color}"/>
        <text x="${nodeX + 24}" y="${y + 4.5}" font-size="13" font-weight="700" fill="${isActive ? "#fff" : "var(--ink)"}">${esc(g.short)}</text>
        <text x="${nodeX + 302}" y="${y + 4}" text-anchor="end" font-size="11.5" font-weight="700" fill="${isActive ? "rgba(255,255,255,.92)" : "var(--ink-3)"}">${g.breeds.length} ${DE ? "Rassen" : "breeds"}</text>
      </g>`;
    }).join("");

    return `<svg viewBox="0 0 865 404" class="lineage-svg" role="img" aria-label="${DE ? `Stammbaum der ${breeds.length} Hunderassen in 9 Hauptlinien` : `Family tree of all ${breeds.length} dog breeds across 9 lineages`}">
      <path d="M18,255 L92,255" stroke="currentColor" stroke-width="3" opacity="0.45"/>
      <text x="20" y="244" font-size="11.5" font-weight="700" fill="currentColor" opacity="0.75">Canis lupus</text>
      <path d="M92,255 C118,255 118,200 135,200" fill="none" stroke="#0b1c32" stroke-width="3"/>
      <path d="M92,255 C118,255 118,342 135,342" fill="none" stroke="#8a7c6d" stroke-width="2.2" stroke-dasharray="5 4"/>

      <g>
        <rect x="135" y="162" width="148" height="76" rx="12" fill="#0b1c32"/>
        <text x="209" y="186" text-anchor="middle" fill="#ffcf77" font-size="11" font-weight="700">${DE ? "VOR ~15–30 TSD. J." : "15–30K YEARS AGO"}</text>
        <text x="209" y="205" text-anchor="middle" fill="#fffbf3" font-size="14" font-weight="700">${DE ? "Haushund" : "Domestic Dog"}</text>
        <text x="209" y="223" text-anchor="middle" fill="#d3dfe4" font-size="11">Canis familiaris</text>
      </g>

      <a href="${DE ? "/de/woelfe/" : "/wolves/"}">
        <rect x="135" y="316" width="174" height="52" rx="10" fill="var(--bg)" stroke="#8a7c6d" stroke-width="1.6" stroke-dasharray="4 3"/>
        <text x="222" y="338" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="700">${DE ? "Wölfe & Wildhunde" : "Wolves & Wild Canids"}</text>
        <text x="222" y="355" text-anchor="middle" fill="var(--ink-3)" font-size="11">${DE ? "15 Arten vergleichen →" : "Compare 15 wild species →"}</text>
      </a>

      ${branches}
    </svg>`;
  }

  function renderInspector() {
    const b = byId[activeBreed];
    if (!b) return "";
    const g = groupById[breedGroup[b.id]];
    const parents = (parentsMap[b.id] || []).map((id) => byId[id]).filter(Boolean);
    const children = (childrenMap[b.id] || []).map((id) => byId[id]).filter(Boolean);
    const siblings = g.breeds.filter((id) => id !== b.id).slice(0, 4).map((id) => byId[id]).filter(Boolean);
    const compareIds = [b.id, ...parents.slice(0, 2).map((x) => x.id), ...children.slice(0, 2).map((x) => x.id)];
    const finalCompare = (compareIds.length > 1 ? compareIds : [b.id, ...siblings.slice(0, 3).map((x) => x.id)]).slice(0, 5);
    const compareHref = `${DE ? "/de/" : "/"}#b=${finalCompare.map((id) => `${id}:m`).join(",")}`;

    const chip = (x) => `<button type="button" class="lin-chip" data-breed="${x.id}"><img src="/img/dogs/thumb/${x.id}.webp" alt="" width="34" height="24"><span>${esc(x.name)}</span></button>`;

    return `<aside class="card lin-inspector">
      <div class="lin-insp-head">
        <img src="/img/dogs/web/${b.id}.webp" alt="${esc(b.name)}" class="lin-insp-img">
        <div>
          <span class="anat-badge" style="background:${g.color}">${esc(g.short)}</span>
          <h3 style="margin:6px 0 3px;font-family:var(--font-display);font-size:23px;">${esc(b.name)}</h3>
          <p class="muted small" style="margin:0;">${esc(b.height)} · ${esc(b.origin)}</p>
        </div>
      </div>

      <div class="lin-rel-sec">
        <span class="control-label">${DE ? "Dokumentierte Eltern- / Vorläuferrassen" : "Documented parent / foundation breeds"}</span>
        ${parents.length
          ? `<div class="lin-chip-row">${parents.map(chip).join("")}</div>`
          : `<p class="small muted" style="margin:4px 0 0;">${DE ? "Etablierte historische Rasse innerhalb ihrer Hauptlinie ohne einzelne moderne Kreuzungsvorläufer in diesem Graphen." : "Established historical breed within its clade without a single modern parent cross in this graph."}</p>`}
      </div>

      <div class="lin-rel-sec">
        <span class="control-label">${DE ? `Mitgeprägte Nachfahren / Kreuzungen (${children.length})` : `Breeds & crosses influenced by ${b.name} (${children.length})`}</span>
        ${children.length
          ? `<div class="lin-chip-row">${children.map(chip).join("")}</div>`
          : `<p class="small muted" style="margin:4px 0 0;">${DE ? "Weitere enge Verwandte in derselben Hauptlinie:" : "Close relatives in the same lineage:"}</p><div class="lin-chip-row">${siblings.map(chip).join("")}</div>`}
      </div>

      <div class="cta-row" style="margin-top:14px;">
        <a class="btn-primary" href="${esc(b.url)}">${DE ? "Rasseporträt öffnen →" : "Open breed profile →"}</a>
        <a class="btn-ghost" href="${compareHref}">${DE ? "Linie im Maßstab vergleichen" : "Compare lineage to scale"}</a>
      </div>
    </aside>`;
  }

  function render() {
    const q = searchQ.trim().toLowerCase();
    const visibleGroups = activeGroup === "all" ? groups : groups.filter((g) => g.id === activeGroup);

    const breedButtonsHtml = visibleGroups.map((g) => {
      const list = g.breeds.map((id) => byId[id]).filter((b) => b && (!q || b.name.toLowerCase().includes(q) || b.origin.toLowerCase().includes(q)));
      if (!list.length) return "";
      return `<div class="lin-cluster-card card">
        <div class="lin-cluster-head">
          <h3 style="margin:0;color:${g.color};">${esc(g.name)}</h3>
          <span class="muted small">${list.length} ${DE ? "Rassen" : "breeds"}</span>
        </div>
        <p class="small muted" style="margin:4px 0 10px;">${esc(g.summary)}</p>
        <div class="lin-chip-row">
          ${list.map((b) => `<button type="button" class="lin-chip ${b.id === activeBreed ? "is-active" : ""}" data-breed="${b.id}"><img src="/img/dogs/thumb/${b.id}.webp" alt="" width="34" height="24" loading="lazy"><span>${esc(b.name)}</span></button>`).join("")}
        </div>
      </div>`;
    }).join("");

    root.innerHTML = `
      <section class="card">
        <div class="atlas-toolbar">
          <div class="atlas-ctl-group">
            <span class="control-label">${DE ? "Nach Hauptlinie filtern" : "Filter by lineage"}</span>
            <div class="presets">
              <button type="button" data-filter-g="all" aria-pressed="${activeGroup === "all"}">${DE ? `Alle 9 Linien (${breeds.length})` : `All 9 lineages (${breeds.length})`}</button>
              ${groups.map((g) => `<button type="button" data-filter-g="${g.id}" aria-pressed="${activeGroup === g.id}">${esc(g.short)} (${g.breeds.length})</button>`).join("")}
            </div>
          </div>
        </div>
        <div class="lineage-grid">
          <div class="lineage-tree-box">${renderTreeSvg()}</div>
          ${renderInspector()}
        </div>
      </section>

      <div class="card" style="margin-top:16px;">
        <div class="lin-search-bar">
          <h2 style="margin:0;">${DE ? `Alle ${breeds.length} Hunderassen nach Abstammungslinie` : `All ${breeds.length} dog breeds by genetic lineage`}</h2>
          <input type="search" id="lin-search" placeholder="${DE ? "Rasse oder Herkunft filtern…" : "Filter breeds or origin…"}" value="${esc(searchQ)}">
        </div>
        <p class="muted small" style="margin:6px 0 14px;">${DE ? "Klicke eine beliebige Rasse an, um oben ihre Vorfahren, Nachfahren und Verwandten zu erkunden." : "Click any breed below to inspect its documented parent breeds, descendants and clade relatives above."}</p>
        <div class="lin-clusters-grid">${breedButtonsHtml || `<p class="muted">${DE ? "Keine passenden Rassen gefunden." : "No matching breeds found."}</p>`}</div>
      </div>
    `;

    root.querySelectorAll("[data-group], [data-filter-g]").forEach((el) => {
      const handler = () => {
        const gId = el.dataset.group || el.dataset.filterG;
        activeGroup = activeGroup === gId && el.dataset.group ? "all" : gId;
        if (activeGroup !== "all" && breedGroup[activeBreed] !== activeGroup) {
          activeBreed = groupById[activeGroup].breeds[0];
        }
        render();
      };
      el.addEventListener("click", handler);
      if (el.hasAttribute("tabindex")) {
        el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handler(); } });
      }
    });

    root.querySelectorAll("[data-breed]").forEach((btn) =>
      btn.addEventListener("click", () => {
        activeBreed = btn.dataset.breed;
        render();
        const insp = root.querySelector(".lin-inspector");
        if (insp && window.innerWidth < 900) insp.scrollIntoView({ behavior: "smooth", block: "nearest" });
      })
    );

    const sInput = document.getElementById("lin-search");
    if (sInput) {
      sInput.addEventListener("input", () => {
        searchQ = sInput.value;
        const pos = sInput.selectionStart;
        render();
        const next = document.getElementById("lin-search");
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
  }

  render();
})();
