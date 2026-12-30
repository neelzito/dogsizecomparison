/*
 * Interactive Dog Sports & Activities Matrix (/sports/ & /de/hundesport/).
 */
(function () {
  "use strict";

  const root = document.getElementById("sports-studio");
  const data = window.SPORTS_DATA;
  if (!root || !data || !data.sports) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let activeId = data.sports[0].id;
  const hash = location.hash.replace(/^#/, "");
  if (hash && data.sports.some((s) => s.id === hash)) activeId = hash;

  function render() {
    const sp = data.sports.find((s) => s.id === activeId) || data.sports[0];
    const compareIds = sp.breeds.slice(0, 6).map((b) => `${b.id}:m`).join(",");
    const compareHref = `${DE ? "/de/" : "/"}#b=${compareIds}`;

    root.innerHTML = `
      <section class="card">
        <div class="disc-tabs" role="tablist" aria-label="${DE ? "Hundesportarten" : "Dog sports"}">
          ${data.sports.map((x) => `<button type="button" role="tab" class="disc-tab ${x.id === sp.id ? "is-active" : ""}" style="--dc:${x.color}" data-sp="${x.id}" aria-selected="${x.id === sp.id}">${esc(x.short)}</button>`).join("")}
        </div>

        <div class="disc-hero" style="border-left-color:${sp.color};">
          <div class="disc-hero-head">
            <div>
              <span class="disc-badge" style="background:${sp.color};">${esc(sp.badge)}</span>
              <h2 style="margin:6px 0 6px;font-family:var(--font-display);font-size:24px;">${esc(sp.name)}</h2>
              <p style="margin:0 0 12px;line-height:1.55;">${esc(sp.summary)}</p>
            </div>
            <div class="cta-row">
              <a class="btn-primary" href="${compareHref}">${DE ? `Top ${Math.min(6, sp.breeds.length)} im Maßstab vergleichen →` : `Compare top ${Math.min(6, sp.breeds.length)} to scale →`}</a>
              ${sp.extraLink ? `<a class="btn-ghost" href="${esc(sp.extraLink[0])}">${esc(sp.extraLink[1])}</a>` : ""}
            </div>
          </div>
          <div class="disc-meta-grid small">
            <div><strong>${DE ? "Worauf es ankommt:" : "What makes a great fit:"}</strong><br><span class="muted">${esc(sp.lookFor)}</span></div>
            <div><strong>${DE ? "Typische Größen:" : "Typical sizes:"}</strong><br><span class="muted">${esc(sp.size)}</span></div>
          </div>
        </div>

        <h3 style="margin:18px 0 10px;font-family:var(--font-display);font-size:18px;">${DE ? `Typische Rassen für ${sp.name} (${sp.breeds.length})` : `Popular breeds for ${sp.name} (${sp.breeds.length})`}</h3>
        <div class="disc-breed-grid">
          ${sp.breeds.map((b) => `<a class="disc-breed-card" href="${esc(b.url)}">
            <img src="/img/dogs/web/${esc(b.id)}.webp" alt="${esc(b.name)}" loading="lazy" width="128" height="90">
            <div class="disc-breed-info">
              <strong>${esc(b.name)}</strong>
              <span class="small muted">${esc(b.height)}</span>
              <span class="small muted">${esc(b.weight)}</span>
            </div>
          </a>`).join("")}
        </div>
      </section>
    `;

    root.querySelectorAll("[data-sp]").forEach((btn) =>
      btn.addEventListener("click", () => {
        activeId = btn.dataset.sp;
        try { history.replaceState(null, "", `#${activeId}`); } catch (_) {}
        render();
      })
    );
  }

  render();
})();
