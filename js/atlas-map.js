/*
 * Interactive World Dog Breed Atlas controller (/origins/ & /de/herkunft/).
 * Supports continent zoom, breed-group choropleth re-shading, hover tooltips,
 * and click-to-inspect country dossiers with direct to-scale compare links.
 */
(function () {
  "use strict";

  const svg = document.getElementById("atlas-svg");
  const panel = document.getElementById("atlas-dossier");
  const data = window.ATLAS_DATA;
  if (!svg || !panel || !data) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const paths = [...svg.querySelectorAll(".atlas-country")];
  const tip = document.getElementById("atlas-tip");
  const mapWrap = svg.parentElement;

  let activeGroup = "";
  let activeIso = data.defaultIso || "GB";

  function filteredBreeds(iso) {
    const c = data.countries[iso];
    if (!c) return [];
    if (!activeGroup) return c.breeds;
    return c.breeds.filter((b) => b.group === activeGroup);
  }

  function heatClass(n) {
    if (n >= 20) return "c-h4";
    if (n >= 8) return "c-h3";
    if (n >= 3) return "c-h2";
    if (n >= 1) return "c-h1";
    return "c-h0";
  }

  function updateChoropleth() {
    for (const p of paths) {
      const iso = p.dataset.iso;
      const list = filteredBreeds(iso);
      const n = list.length;
      p.classList.remove("c-h0", "c-h1", "c-h2", "c-h3", "c-h4", "has-breeds", "is-active");
      p.classList.add(heatClass(n));
      if (n > 0) p.classList.add("has-breeds");
      if (iso === activeIso) p.classList.add("is-active");
      const titleEl = p.querySelector("title");
      const cName = (data.countries[iso] && data.countries[iso].name) || (titleEl ? titleEl.textContent.split(" (")[0] : iso);
      if (titleEl) {
        titleEl.textContent = n
          ? `${cName} (${n} ${DE ? (n === 1 ? "Rasse" : "Rassen") : n === 1 ? "breed" : "breeds"})`
          : cName;
      }
    }
  }

  function renderDossier(iso) {
    activeIso = iso;
    updateChoropleth();
    const c = data.countries[iso];
    const breeds = filteredBreeds(iso);
    if (!c || !breeds.length) {
      const cName = c ? c.name : iso;
      panel.innerHTML = `<div class="dossier-empty">
        <h3>${esc(cName)}</h3>
        <p class="muted">${activeGroup
          ? (DE ? "Keine Rassen dieser Gruppe für dieses Land im Atlas. Filter zurücksetzen oder ein farbiges Land anklicken." : "No breeds in this group for this country. Clear the filter or click a shaded country.")
          : (DE ? "Für dieses Land sind aktuell noch keine heimischen Rassen im Atlas hinterlegt. Klicke ein farbig markiertes Land auf der Karte an." : "No native breeds are profiled for this country yet. Click any shaded country on the map to explore its breeds.")}</p>
      </div>`;
      return;
    }

    const sorted = [...breeds].sort((a, b) => b.draw - a.draw);
    const tallest = sorted[0];
    const smallest = sorted[sorted.length - 1];
    const avgCm = Math.round(breeds.reduce((s, b) => s + b.draw, 0) / breeds.length);
    const compareIds = sorted.slice(0, 8).map((b) => `${b.id}:m`).join(",");
    const toolBase = DE ? "/de/" : "/";

    const pageBtns = (c.pages || []).map((pg) => `<a class="btn-ghost" href="${esc(pg.url)}">${esc(pg.label)} →</a>`).join("");

    panel.innerHTML = `
      <div class="dossier-head">
        <div>
          <span class="kicker">${DE ? "Herkunftsland" : "Country of origin"}</span>
          <h3>${esc(c.name)} <span class="muted" style="font-weight:500;font-size:16px;">(${breeds.length} ${DE ? (breeds.length === 1 ? "Rasse" : "Rassen") : breeds.length === 1 ? "breed" : "breeds"})</span></h3>
        </div>
        <div class="dossier-actions">
          ${pageBtns}
          ${breeds.length >= 2
            ? `<a class="btn-primary" href="${toolBase}#b=${compareIds}">${DE ? `Bis zu ${Math.min(8, breeds.length)} im Maßstab vergleichen →` : `Compare ${Math.min(8, breeds.length)} to scale →`}</a>`
            : `<a class="btn-primary" href="${esc(breeds[0].url)}">${DE ? "Rasseporträt öffnen →" : "Open breed profile →"}</a>`}
        </div>
      </div>
      <div class="dossier-stats">
        <div><span>${DE ? "Ø Schulterhöhe" : "Avg. height"}</span><strong>${avgCm} cm</strong></div>
        <div><span>${DE ? "Größte Rasse" : "Tallest"}</span><strong>${esc(tallest.name)} (${tallest.draw} cm)</strong></div>
        ${breeds.length > 1 ? `<div><span>${DE ? "Kleinste Rasse" : "Smallest"}</span><strong>${esc(smallest.name)} (${smallest.draw} cm)</strong></div>` : ""}
      </div>
      <div class="bgrid">
        ${sorted.map((b) => `<a class="bcard" href="${esc(b.url)}">
          ${b.thumb
            ? `<img class="bcard-photo" src="${esc(b.thumb)}" alt="" loading="lazy" width="80" height="60">`
            : `<img src="/img/dogs/thumb/${esc(b.id)}.webp" alt="" loading="lazy" width="72" height="50">`}
          <span class="bcard-meta">
            <span class="bcard-name">${esc(b.name)}</span>
            <span class="bcard-st">${esc(b.height)}</span>
            <span class="bcard-x">${esc(b.groupLabel)}</span>
          </span>
        </a>`).join("")}
      </div>`;
  }

  svg.addEventListener("click", (e) => {
    const p = e.target.closest(".atlas-country");
    if (!p) return;
    if (filteredBreeds(p.dataset.iso).length > 0 || data.countries[p.dataset.iso]) {
      renderDossier(p.dataset.iso);
    }
  });
  svg.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const p = e.target.closest(".atlas-country");
    if (!p) return;
    e.preventDefault();
    renderDossier(p.dataset.iso);
  });

  if (tip && mapWrap) {
    svg.addEventListener("mousemove", (e) => {
      const p = e.target.closest(".atlas-country");
      if (!p) { tip.hidden = true; return; }
      const iso = p.dataset.iso;
      const list = filteredBreeds(iso);
      const c = data.countries[iso];
      const name = c ? c.name : (p.querySelector("title") ? p.querySelector("title").textContent.split(" (")[0] : iso);
      tip.textContent = list.length
        ? `${name} · ${list.length} ${DE ? (list.length === 1 ? "Rasse" : "Rassen") : list.length === 1 ? "breed" : "breeds"}`
        : name;
      const rect = mapWrap.getBoundingClientRect();
      tip.style.left = `${Math.min(rect.width - 170, Math.max(12, e.clientX - rect.left + 12))}px`;
      tip.style.top = `${Math.max(10, e.clientY - rect.top - 32)}px`;
      tip.hidden = false;
    });
    svg.addEventListener("mouseleave", () => { tip.hidden = true; });
  }

  document.querySelectorAll("[data-zoom-vb]").forEach((btn) =>
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-zoom-vb]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      svg.setAttribute("viewBox", btn.dataset.zoomVb);
    })
  );

  document.querySelectorAll("[data-atlas-group]").forEach((btn) =>
    btn.addEventListener("click", () => {
      activeGroup = btn.dataset.atlasGroup;
      document.querySelectorAll("[data-atlas-group]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      updateChoropleth();
      if (!filteredBreeds(activeIso).length) {
        const best = Object.keys(data.countries)
          .map((iso) => [iso, filteredBreeds(iso).length])
          .sort((a, b) => b[1] - a[1])[0];
        if (best && best[1] > 0) activeIso = best[0];
      }
      renderDossier(activeIso);
    })
  );

  renderDossier(activeIso);
})();
