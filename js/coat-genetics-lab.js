/*
 * Interactive Dog Coat Colour Mendelian Genetics Studio
 * (/coat-genetics/ & /de/fellfarben-genetik/).
 * Exact Punnett-square combinations across E, K, A, B, D and M loci.
 */
(function () {
  "use strict";

  const root = document.getElementById("coat-genetics-studio");
  if (!root) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const LOCI = [
    { key: "E", label: DE ? "E (Gelb/Rot)" : "E (Extension)", opts: ["EE", "Ee", "ee"] },
    { key: "K", label: DE ? "K (Schwarz/Brindle)" : "K (Black/Brindle)", opts: ["KBKB", "KBkbr", "KBky", "kbrkbr", "kbrky", "kyky"] },
    { key: "A", label: DE ? "A (Agouti/Loh)" : "A (Agouti)", opts: ["ayay", "ayat", "ayaw", "awaw", "awat", "atat", "ata", "aa"] },
    { key: "B", label: DE ? "B (Braun/Liver)" : "B (Brown/Liver)", opts: ["BB", "Bb", "bb"] },
    { key: "D", label: DE ? "D (Dilution/Blau)" : "D (Dilution)", opts: ["DD", "Dd", "dd"] },
    { key: "M", label: DE ? "M (Merle)" : "M (Merle)", opts: ["mm", "Mm", "MM"] },
  ];

  // Split genotype string into 2 alleles
  const ALLELES = {
    EE: ["E", "E"], Ee: ["E", "e"], ee: ["e", "e"],
    KBKB: ["KB", "KB"], KBkbr: ["KB", "kbr"], KBky: ["KB", "ky"], kbrkbr: ["kbr", "kbr"], kbrky: ["kbr", "ky"], kyky: ["ky", "ky"],
    ayay: ["ay", "ay"], ayat: ["ay", "at"], ayaw: ["ay", "aw"], awaw: ["aw", "aw"], awat: ["aw", "at"], atat: ["at", "at"], ata: ["at", "a"], aa: ["a", "a"],
    BB: ["B", "B"], Bb: ["B", "b"], bb: ["b", "b"],
    DD: ["D", "D"], Dd: ["D", "d"], dd: ["d", "d"],
    mm: ["m", "m"], Mm: ["M", "m"], MM: ["M", "M"],
  };

  function crossLocus(g1, g2) {
    const a1 = ALLELES[g1], a2 = ALLELES[g2];
    const counts = {};
    for (const x of a1) {
      for (const y of a2) {
        const pair = [x, y].sort(alleleOrder).join("");
        counts[pair] = (counts[pair] || 0) + 0.25;
      }
    }
    return Object.entries(counts);
  }

  const ORDER = ["E", "e", "KB", "kbr", "ky", "ay", "aw", "at", "a", "B", "b", "D", "d", "M", "m"];
  function alleleOrder(a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); }

  function phenotype(g) {
    const isDoubleMerle = g.M === "MM";
    const isMerle = g.M === "Mm";
    const isYellow = g.E === "ee";
    const isBrown = g.B === "bb";
    const isDilute = g.D === "dd";

    let baseColor, swatch;
    if (isBrown && isDilute) {
      baseColor = DE ? "Isabella (Lilac)" : "Isabella (Lilac)";
      swatch = "#a8978e";
    } else if (isBrown) {
      baseColor = DE ? "Braun / Schoko (Liver)" : "Chocolate / Liver";
      swatch = "#6b3e26";
    } else if (isDilute) {
      baseColor = DE ? "Blau / Schiefergrau" : "Blue / Slate";
      swatch = "#607080";
    } else {
      baseColor = DE ? "Schwarz" : "Black";
      swatch = "#1e2228";
    }

    if (isYellow) {
      const nose = isBrown
        ? (DE ? "braune Nase" : "brown/liver nose")
        : isDilute
          ? (DE ? "blaue/graue Nase" : "slate nose")
          : (DE ? "schwarze Nase" : "black nose");
      const hiddenMerle = isDoubleMerle
        ? (DE ? " · ⚠ VERSTECKTER DOPPEL-MERLE (M/M)!" : " · ⚠ HIDDEN DOUBLE-MERLE (M/M)!")
        : isMerle
          ? (DE ? " (versteckter Merle-Träger)" : " (hidden merle carrier)")
          : "";
      return {
        name: `${DE ? "Gelb / Rot / Creme (ee)" : "Yellow / Red / Cream (ee)"} (${nose})${hiddenMerle}`,
        swatch: "linear-gradient(135deg, #e8c37d, #d49b4b)",
        danger: isDoubleMerle,
      };
    }

    let pattern = "";
    if (g.K.includes("KB")) {
      pattern = DE ? "Einfarbig" : "Solid";
    } else if (g.K.includes("kbr")) {
      pattern = DE ? "Gestromt (Brindle)" : "Brindle";
      swatch = `repeating-linear-gradient(120deg, ${swatch}, ${swatch} 6px, #c48a47 6px, #c48a47 11px)`;
    } else {
      // kyky -> A locus expresses
      if (g.A.includes("ay")) {
        pattern = DE ? "Zobel / Fawn (Sable)" : "Fawn / Sable";
        swatch = `linear-gradient(135deg, #d6984c, ${swatch})`;
      } else if (g.A.includes("aw")) {
        pattern = DE ? "Wolfsgrau / Agouti" : "Wolf Sable / Agouti";
        swatch = `linear-gradient(135deg, #8b857b, ${swatch})`;
      } else if (g.A.includes("at")) {
        pattern = DE ? "mit Loh-Abzeichen (Tan Points)" : "with Tan Points (Tricolour)";
        swatch = `linear-gradient(135deg, ${swatch} 60%, #c88440 60%)`;
      } else {
        pattern = DE ? "Rezessiv einfarbig" : "Recessive solid";
      }
    }

    const merleTag = isDoubleMerle
      ? (DE ? "⚠ DOPPEL-MERLE (M/M) — Hohes Risiko für Taubheit & Augendefekte!" : "⚠ DOUBLE-MERLE (M/M) — High deafness & eye defect risk!")
      : isMerle
        ? (isBrown ? (DE ? "Red / Chocolate Merle" : "Red / Chocolate Merle") : (DE ? "Blue Merle" : "Blue Merle"))
        : "";

    if (isDoubleMerle) {
      swatch = "radial-gradient(circle at 30% 30%, #ffffff 45%, #d6d3ce 70%, #b91c1c 100%)";
    } else if (isMerle) {
      swatch = `radial-gradient(circle at 25% 30%, #d8dde3 22%, ${swatch.startsWith("#") ? swatch : "#374151"} 24%, #cbd5e1 62%, ${swatch.startsWith("#") ? swatch : "#1f2937"} 65%)`;
    }

    return {
      name: merleTag ? `${merleTag} · ${baseColor} (${pattern})` : `${baseColor} — ${pattern}`,
      swatch,
      danger: isDoubleMerle,
    };
  }

  const PRESETS = [
    {
      en: "Labrador trio (Black EeBb × Black EeBb)",
      de: "Labrador-Trio (Schwarz EeBb × Schwarz EeBb)",
      sire: { E: "Ee", K: "KBKB", A: "atat", B: "Bb", D: "DD", M: "mm" },
      dam:  { E: "Ee", K: "KBKB", A: "atat", B: "Bb", D: "DD", M: "mm" },
    },
    {
      en: "Safe Aussie Merle (Blue Merle × Black Tri)",
      de: "Sichere Aussie-Paarung (Blue Merle × Black Tri)",
      sire: { E: "EE", K: "kyky", A: "atat", B: "Bb", D: "DD", M: "Mm" },
      dam:  { E: "EE", K: "kyky", A: "atat", B: "Bb", D: "DD", M: "mm" },
    },
    {
      en: "⚠ Unsafe Merle × Merle (25% Double-Merle)",
      de: "⚠ Risiko Merle × Merle (25 % Doppel-Merle!)",
      sire: { E: "EE", K: "kyky", A: "atat", B: "BB", D: "DD", M: "Mm" },
      dam:  { E: "EE", K: "kyky", A: "atat", B: "BB", D: "DD", M: "Mm" },
    },
    {
      en: "Dilution demo (Black BbDd × Black BbDd → Blue & Isabella)",
      de: "Dilution-Demo (Schwarz BbDd × BbDd → Blau & Isabella)",
      sire: { E: "EE", K: "KBKB", A: "atat", B: "Bb", D: "Dd", M: "mm" },
      dam:  { E: "EE", K: "KBKB", A: "atat", B: "Bb", D: "Dd", M: "mm" },
    },
  ];

  const st = {
    sire: { ...PRESETS[0].sire },
    dam:  { ...PRESETS[0].dam },
  };

  function computeOutcomes() {
    let dist = [{ g: {}, p: 1 }];
    for (const loc of LOCI) {
      const outcomes = crossLocus(st.sire[loc.key], st.dam[loc.key]);
      const next = [];
      for (const cur of dist) {
        for (const [geno, prob] of outcomes) {
          next.push({ g: { ...cur.g, [loc.key]: geno }, p: cur.p * prob });
        }
      }
      dist = next;
    }
    const grouped = {};
    for (const item of dist) {
      const ph = phenotype(item.g);
      if (!grouped[ph.name]) grouped[ph.name] = { ...ph, p: 0 };
      grouped[ph.name].p += item.p;
    }
    return Object.values(grouped).sort((a, b) => (b.danger - a.danger) || (b.p - a.p));
  }

  function render() {
    const sirePh = phenotype(st.sire);
    const damPh = phenotype(st.dam);
    const outcomes = computeOutcomes();
    const doubleMerleRisk = outcomes.filter((o) => o.danger).reduce((s, o) => s + o.p, 0);

    const parentCard = (who, title, ph) => `<div class="parent-card">
      <div class="parent-head">
        <h3>${title}</h3>
        <span class="coat-swatch" style="background:${ph.swatch};width:32px;height:32px;"></span>
      </div>
      <p class="small" style="margin:0 0 8px;"><strong>${esc(ph.name)}</strong></p>
      <div class="dna-grid">
        ${LOCI.map((loc) => `<label class="dna-row">
          <span>${esc(loc.label)}</span>
          <select data-who="${who}" data-loc="${loc.key}">
            ${loc.opts.map((o) => `<option value="${o}" ${st[who][loc.key] === o ? "selected" : ""}>${o}</option>`).join("")}
          </select>
        </label>`).join("")}
      </div>
    </div>`;

    root.innerHTML = `
      <section class="card">
        <span class="control-label">${DE ? "Typische Beispiel-Verpaarungen laden" : "Load classic breeding examples"}</span>
        <div class="presets" style="margin:6px 0 14px;">
          ${PRESETS.map((pr, i) => `<button type="button" data-pre="${i}">${esc(DE ? pr.de : pr.en)}</button>`).join("")}
        </div>
        <div class="parent-grid">
          ${parentCard("sire", DE ? "♂ Rüde (Vater)" : "♂ Sire (Father)", sirePh)}
          ${parentCard("dam", DE ? "♀ Hündin (Mutter)" : "♀ Dam (Mother)", damPh)}
        </div>
      </section>

      ${doubleMerleRisk > 0 ? `<section class="cons-banner">
        <strong>⚠ ${DE ? `Doppel-Merle-Alarm: ${Math.round(doubleMerleRisk * 100)} % Risiko für M/M-Welpen!` : `Double-Merle Health Warning: ${Math.round(doubleMerleRisk * 100)}% risk of M/M puppies!`}</strong>
        <p>${DE ? "Diese Verpaarung kombiniert zwei Merle-Träger. Homozygote Doppel-Merle-Welpen (M/M) tragen ein stark erhöhtes Risiko für angeborene Taubheit, Blindheit und Fehlbildungen der Augen. In Deutschland gilt Merle × Merle als Qualzucht nach § 11b Tierschutzgesetz." : "This cross combines two merle carriers. Homozygous Double-Merle (M/M) puppies face severe risk of congenital deafness, blindness and microphthalmia. Responsible breeders never cross two merles."}</p>
      </section>` : ""}

      <section class="card">
        <h2>${DE ? `Erwartete Welpen-Fellfarben (${outcomes.length} mögliche Ausprägungen)` : `Expected puppy coat outcomes (${outcomes.length} phenotypes)`}</h2>
        <div class="coat-grid">
          ${outcomes.map((o) => {
            const pct = (o.p * 100).toFixed(o.p * 100 >= 10 ? 1 : 2).replace(/\.0+$/, "");
            return `<article class="coat-card ${o.danger ? "is-danger" : ""}">
              <div class="coat-top">
                <span class="coat-swatch" style="background:${o.swatch};"></span>
                <div>
                  <div class="coat-pct">${pct}%</div>
                  <div class="small" style="font-weight:700;line-height:1.3;">${esc(o.name)}</div>
                </div>
              </div>
              <div class="coat-bar"><span style="width:${Math.max(2, Math.round(o.p * 100))}%"></span></div>
            </article>`;
          }).join("")}
        </div>
      </section>
    `;

    root.querySelectorAll("[data-pre]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const pr = PRESETS[+btn.dataset.pre];
        st.sire = { ...pr.sire };
        st.dam = { ...pr.dam };
        render();
      })
    );
    root.querySelectorAll("select[data-who]").forEach((sel) =>
      sel.addEventListener("change", () => {
        st[sel.dataset.who][sel.dataset.loc] = sel.value;
        render();
      })
    );
  }

  render();
})();
