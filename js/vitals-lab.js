/*
 * Interactive WSAVA Body Condition Score (1-9) Explorer &
 * Daily Dog Calorie (RER/MER) + Water Intake Estimator
 * (/calculators/vitals-calories/ & /de/rechner/vitalwerte-kalorien/).
 */
(function () {
  "use strict";

  const root = document.getElementById("vitals-studio");
  const data = window.VITALS_DATA;
  if (!root || !data || !data.scores) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const scores = data.scores;
  const breeds = data.breeds || [];
  const byId = Object.fromEntries(breeds.map((b) => [b.id, b]));

  const FACTORS = [
    { id: "neutered", k: 1.6, en: "Neutered adult (typical)", de: "Kastriert, erwachsen (typisch)" },
    { id: "intact",   k: 1.8, en: "Intact adult (typical)",   de: "Unkastriert, erwachsen (typisch)" },
    { id: "inactive", k: 1.3, en: "Low activity / senior",    de: "Wenig aktiv / Senior" },
    { id: "loss",     k: 1.0, en: "Weight loss (ideal wt)",   de: "Abnehmen (auf Idealgewicht)" },
    { id: "active",   k: 2.2, en: "Active / sport dog",       de: "Sehr aktiv / Hundesport" },
    { id: "working",  k: 3.0, en: "Heavy working / sled",     de: "Schwere Arbeit / Leistung" },
    { id: "pup_young",k: 3.0, en: "Puppy (under 4 months)",   de: "Welpe (unter 4 Monate)" },
    { id: "pup_old",  k: 2.0, en: "Puppy (4–12 months)",      de: "Junghund (4–12 Monate)" },
  ];

  const st = {
    bcs: 5,
    breedId: "",
    weightKg: 20,
    stage: "neutered",
  };

  function render() {
    const s = scores.find((x) => x.n === st.bcs) || scores[4];
    const f = FACTORS.find((x) => x.id === st.stage) || FACTORS[0];

    // WSAVA / NRC formulas: RER = 70 * (kg ^ 0.75), MER = RER * factor
    const rer = 70 * Math.pow(Math.max(1, st.weightKg), 0.75);
    const mer = rer * f.k;
    const treatsMax = mer * 0.10;
    // Water: ~50–70 ml/kg/day (slightly higher for very active dogs)
    const wMultLo = st.stage === "active" || st.stage === "working" ? 60 : 50;
    const wMultHi = st.stage === "active" || st.stage === "working" ? 85 : 70;
    const waterLoMl = Math.round(st.weightKg * wMultLo);
    const waterHiMl = Math.round(st.weightKg * wMultHi);
    const kibbleGrams = Math.round(mer / 3.6); // ~360 kcal / 100 g average dry food

    const bcsNotice = s.band === "ideal"
      ? (DE ? "Zielbereich laut WSAVA (BCS 4–5): Rippen gut tastbar, sichtbare Taille und leicht aufgezogene Bauchlinie." : "WSAVA ideal target range (BCS 4–5): ribs easily felt, visible waist from above, clear abdominal tuck.")
      : s.band === "low"
        ? (DE ? "Untergewicht: Futtermenge, Parasitenstatus und Gesundheit tierärztlich prüfen lassen." : "Underweight: review calorie intake, parasites and medical causes with your veterinarian.")
        : (DE ? "Übergewicht: Erhöhtes Risiko für Arthrose, Kreuzbandriss, Atemnot und kürzere Lebenserwartung – Futterplan mit dem Tierarzt anpassen." : "Overweight: raises risk for arthritis, cruciate injury, diabetes and shorter lifespan—work with your vet on a safe weight-loss plan.");

    const selBreed = st.breedId ? byId[st.breedId] : null;

    root.innerHTML = `
      <section class="card">
        <h2>${DE ? "WSAVA Body Condition Score (BCS 1–9) interaktiv prüfen" : "Interactive WSAVA Body Condition Score (BCS 1–9)"}</h2>
        <p class="muted small">${DE ? "Die weltweite WSAVA-Skala bewertet den Ernährungszustand deines Hundes an Rippen, Taille (von oben) und Bauchlinie (von der Seite) – unabhängig von der Rasse." : "The WSAVA Global Nutrition Committee 1–9 scale evaluates body fat at three landmarks—ribs, waist from above, and abdominal tuck from the side—across every breed."}</p>
        <div class="bcs-bar" role="group" aria-label="WSAVA BCS 1-9">
          ${scores.map((x) => `<button type="button" class="bcs-btn ${x.n === st.bcs ? "is-active" : ""}" style="--bc:${x.color}" data-bcs="${x.n}" aria-pressed="${x.n === st.bcs}"><strong>${x.n}</strong><span>${esc(x.short)}</span></button>`).join("")}
        </div>
        <div class="bcs-detail" style="border-left-color:${s.color};">
          <div class="anat-card-head">
            <span class="anat-badge" style="background:${s.color}">BCS ${s.n} / 9</span>
            <strong>${esc(s.label)}</strong>
          </div>
          <p style="margin:8px 0 6px;">${esc(s.desc)}</p>
          <p class="small muted" style="margin:0;">${esc(bcsNotice)}</p>
        </div>
      </section>

      <section class="card" style="margin-top:16px;">
        <div class="calc-grid-2">
          <div>
            <h2>${DE ? "Täglicher Kalorien- (RER/MER) & Wasserbedarf" : "Daily calorie (RER/MER) & water estimator"}</h2>
            <p class="muted small">${DE ? "Wähle eine Rasse als Startwert oder gib das aktuelle (bzw. ideale) Körpergewicht direkt ein. Berechnung nach WSAVA: RER = 70 × kg^0,75." : "Pick any breed to pre-fill its typical adult weight or type your dog's current (or target ideal) weight. Uses WSAVA RER = 70 × kg^0.75."}</p>
            <div class="calc-fields-grid">
              <label class="calc-field-box">
                <span>${DE ? "Rasse (optional)" : "Breed preset (optional)"}</span>
                <select id="v-breed">
                  <option value="">${DE ? "— Eigenes Gewicht —" : "— Custom weight —"}</option>
                  ${breeds.map((b) => `<option value="${esc(b.id)}" ${b.id === st.breedId ? "selected" : ""}>${esc(b.name)} (~${b.w} kg)</option>`).join("")}
                </select>
              </label>
              <label class="calc-field-box">
                <span>${DE ? "Gewicht (kg)" : "Weight (kg)"}</span>
                <input type="number" id="v-wt" min="1" max="115" step="0.5" value="${st.weightKg}">
              </label>
              <label class="calc-field-box">
                <span>${DE ? "Lebensphase & Aktivität" : "Life stage & activity"}</span>
                <select id="v-stage">
                  ${FACTORS.map((x) => `<option value="${x.id}" ${x.id === st.stage ? "selected" : ""}>${esc(DE ? x.de : x.en)} (×${x.k})</option>`).join("")}
                </select>
              </label>
            </div>
            <div class="presets">
              ${[
                [3, DE ? "Zwerg (3 kg)" : "Toy (3 kg / 6.6 lb)"],
                [8, DE ? "Klein (8 kg)" : "Small (8 kg / 18 lb)"],
                [18, DE ? "Mittel (18 kg)" : "Medium (18 kg / 40 lb)"],
                [32, DE ? "Groß (32 kg)" : "Large (32 kg / 70 lb)"],
                [55, DE ? "Sehr groß (55 kg)" : "Giant (55 kg / 121 lb)"],
              ].map(([w, lbl]) => `<button type="button" data-vw="${w}">${esc(lbl)}</button>`).join("")}
            </div>
            ${selBreed ? `<p class="small muted" style="margin:10px 0 0;">${DE ? "Ausgewählte Rasse:" : "Selected breed:"} <a href="${esc(selBreed.url)}">${esc(selBreed.name)} →</a></p>` : ""}
          </div>

          <div class="calc-result-box">
            <span class="control-label">${DE ? "Geschätzter Tagesbedarf (MER)" : "Estimated daily calories (MER)"}</span>
            <div class="calc-big">${Math.round(mer).toLocaleString(DE ? "de-DE" : "en-US")} kcal / ${DE ? "Tag" : "day"}</div>
            <div class="calc-sub-grid">
              <div><span>${DE ? "Ruhebedarf (RER)" : "Resting energy (RER)"}</span><strong>${Math.round(rer)} kcal</strong></div>
              <div><span>${DE ? "Max. Leckerlis (10 %)" : "Max treats (10% rule)"}</span><strong>≤ ${Math.round(treatsMax)} kcal</strong></div>
              <div><span>${DE ? "Richtwert Trockenfutter*" : "Approx. kibble*"}</span><strong>~${kibbleGrams} g / ${DE ? "Tag" : "day"}</strong></div>
              <div><span>${DE ? "Trinkwasser / Tag" : "Fresh water / day"}</span><strong>${(waterLoMl / 1000).toFixed(2)}–${(waterHiMl / 1000).toFixed(2)} L</strong></div>
            </div>
            <p class="small muted" style="margin:10px 0 0;">${DE ? `*Annahme: durchschnittliches Trockenfutter mit ca. 360 kcal / 100 g. Immer die tatsächliche Energiedichte auf dem Futtersack prüfen und den Körperzustand (BCS 4–5) als Maßstab nutzen.` : `*Assumes average dry kibble (~360 kcal / 100 g). Always check your food's exact kcal per cup/100 g and adjust portions to maintain BCS 4–5.`}</p>
          </div>
        </div>
      </section>
    `;

    root.querySelectorAll("[data-bcs]").forEach((btn) => btn.addEventListener("click", () => { st.bcs = +btn.dataset.bcs; render(); }));
    document.getElementById("v-breed").addEventListener("change", (e) => {
      st.breedId = e.target.value;
      if (st.breedId && byId[st.breedId]) st.weightKg = byId[st.breedId].w;
      render();
    });
    document.getElementById("v-wt").addEventListener("change", (e) => {
      st.breedId = "";
      st.weightKg = Math.max(1, Math.min(115, parseFloat(e.target.value) || 20));
      render();
    });
    document.getElementById("v-stage").addEventListener("change", (e) => { st.stage = e.target.value; render(); });
    root.querySelectorAll("[data-vw]").forEach((btn) => btn.addEventListener("click", () => { st.breedId = ""; st.weightKg = +btn.dataset.vw; render(); }));
  }

  render();
})();
