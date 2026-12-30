/*
 * Interactive World Dog Breed Atlas (/origins/ & /de/herkunft/).
 * Uses the Robinson-projection SVG map (tools/site/atlas-world.json) to map
 * all 272 dog breeds by country of origin, with continent zoom, breed-group
 * choropleth filtering, click-to-inspect country dossiers, and links to all
 * dedicated country pages.
 */
const L = require("./lib");
const D = require("./de/lang");
const { fs, path, ROOT, esc, avg, BREEDS, N, GROUPS, COUNTRIES, countryUrl, crumbs, page, faqBlock } = L;

const WORLD = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/site/atlas-world.json"), "utf8"));
const WORLD_BY_ISO = Object.fromEntries(WORLD.regions.map((r) => [r.id, r]));

// Map origin tokens (after stripping parentheticals and splitting on "/") to ISO alpha-2 codes
const ORIGIN_TO_ISO = {
  "Afghanistan": ["AF"],
  "Argentina": ["AR"],
  "Australia": ["AU"],
  "Belgium": ["BE"],
  "Canada": ["CA"],
  "Caucasus": ["GE", "RU"],
  "Central Africa": ["CD"],
  "Central Asia": ["KZ"],
  "China": ["CN"],
  "Croatia": ["HR"],
  "Cuba": ["CU"],
  "Czech Republic": ["CZ"],
  "Czechoslovakia": ["CZ", "SK"],
  "Denmark": ["DK"],
  "England": ["GB"],
  "Finland": ["FI"],
  "France": ["FR"],
  "Germany": ["DE"],
  "Hungary": ["HU"],
  "Iceland": ["IS"],
  "Ireland": ["IE"],
  "Israel": ["IL"],
  "Italy": ["IT"],
  "Japan": ["JP"],
  "Madagascar": ["MG"],
  "Malta": ["IT"], // Malta is tiny on Robinson map; Italy/Mediterranean region fallback if MT missing
  "Mediterranean": ["IT", "GR"],
  "Mexico": ["MX"],
  "Middle East": ["IR", "IQ"],
  "Netherlands": ["NL"],
  "North Africa": ["MA", "DZ"],
  "Norway": ["NO"],
  "Poland": ["PL"],
  "Portugal": ["PT"],
  "Russia": ["RU"],
  "Scotland": ["GB"],
  "South Africa": ["ZA"],
  "South Korea": ["KR"],
  "Southern Africa": ["ZW", "ZA"],
  "Spain": ["ES"],
  "Sweden": ["SE"],
  "Switzerland": ["CH"],
  "Thailand": ["TH"],
  "Turkey": ["TR"],
  "UK": ["GB"],
  "United States": ["US"],
  "Wales": ["GB"],
  "West Africa": ["ML", "NE"],
};

// Map ISO code to dedicated country pages (GB links to England, Scotland & Wales)
const ISO_TO_COUNTRIES = {
  AU: ["Australia"],
  BE: ["Belgium"],
  CN: ["China"],
  FR: ["France"],
  DE: ["Germany"],
  HU: ["Hungary"],
  IE: ["Ireland"],
  IT: ["Italy"],
  JP: ["Japan"],
  NL: ["Netherlands"],
  PT: ["Portugal"],
  RU: ["Russia"],
  ES: ["Spain"],
  CH: ["Switzerland"],
  US: ["United States"],
  GB: ["England", "Scotland", "Wales"],
};

function isosForBreed(b) {
  const base = b.origin.replace(/\s*\(.*\)/, "");
  const parts = base.split("/").map((p) => p.trim());
  const out = new Set();
  for (const p of parts) {
    const mapped = ORIGIN_TO_ISO[p] || [];
    for (const iso of mapped) {
      if (WORLD_BY_ISO[iso]) out.add(iso);
    }
  }
  return [...out];
}

const ZOOMS = [
  { id: "world", vb: "0 0 1000 445", en: "World", de: "Welt" },
  { id: "europe", vb: "420 26 190 128", en: "Europe", de: "Europa" },
  { id: "americas", vb: "55 30 330 365", en: "Americas", de: "Amerika" },
  { id: "asia", vb: "555 32 355 245", en: "Asia & Middle East", de: "Asien & Nahost" },
  { id: "africa", vb: "425 145 210 215", en: "Africa", de: "Afrika" },
  { id: "oceania", vb: "730 225 255 185", en: "Oceania", de: "Ozeanien" },
];

module.exports = function buildAtlas({ emit, emitDe }) {
  // Build ISO → breeds map once
  const byIso = {};
  for (const b of BREEDS) {
    for (const iso of isosForBreed(b)) {
      (byIso[iso] ||= []).push(b);
    }
  }

  const heatClass = (n) => (n >= 20 ? "c-h4" : n >= 8 ? "c-h3" : n >= 3 ? "c-h2" : n >= 1 ? "c-h1" : "c-h0");

  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/herkunft/" : "/origins/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Weltatlas"]] : [["/", "Home"], [url, "World Atlas"]]);

    const countriesData = {};
    for (const [iso, bs] of Object.entries(byIso)) {
      const reg = WORLD_BY_ISO[iso];
      const dedicated = (ISO_TO_COUNTRIES[iso] || [])
        .filter((c) => COUNTRIES.includes(c))
        .map((c) => ({
          label: de ? D.countryAdjList(c) : `${c} breeds`,
          url: de ? D.countryUrl(c) : countryUrl(c),
        }));
      countriesData[iso] = {
        name: de ? reg.de : reg.en,
        pages: dedicated,
        breeds: bs.map((b) => ({
          id: b.id,
          name: de ? D.n(b) : b.name,
          group: b.group,
          groupLabel: de ? D.groupName(b.group) : L.groupLabel(b.group),
          size: b.size,
          draw: Math.round(b.hAvg),
          height: de ? D.H(b.m.h) : L.H(b.m.h),
          url: de ? D.breedUrl(b) : b.url,
          thumb: b.photo ? b.photo.thumb : null,
        })),
      };
    }

    const svgPaths = WORLD.regions.map((r) => {
      const cnt = (byIso[r.id] || []).length;
      const nm = de ? r.de : r.en;
      const cls = `atlas-country ${heatClass(cnt)}${cnt ? " has-breeds" : ""}`;
      const title = cnt ? `${nm} (${cnt} ${de ? (cnt === 1 ? "Rasse" : "Rassen") : cnt === 1 ? "breed" : "breeds"})` : nm;
      return `<path class="${cls}" data-iso="${r.id}" d="${r.d}"${cnt ? ' tabindex="0" role="button"' : ""}><title>${esc(title)}</title></path>`;
    }).join("");

    const countryCards = COUNTRIES.map((c) => {
      const bs = BREEDS.filter((b) => b.origin.replace(/\s*\(.*\)/, "").split("/").map((p) => p.trim()).includes(c));
      const cUrl = de ? D.countryUrl(c) : countryUrl(c);
      const title = de ? D.country(c).name : c;
      const sample = bs.slice(0, 4).map((b) => (de ? D.n(b) : b.name)).join(", ");
      return `<a class="country-card" href="${cUrl}"><div class="country-card-head"><strong>${esc(title)}</strong><span class="muted small">${bs.length} ${de ? "Rassen" : "breeds"}</span></div><p class="small muted">${esc(sample)}${bs.length > 4 ? " …" : ""}</p></a>`;
    }).join("");

    const mappedCountryCount = Object.keys(byIso).length;
    const payload = { defaultIso: de ? "DE" : "GB", countries: countriesData };

    const faq = de ? [
      ["Welche Länder haben die meisten Hunderassen hervorgebracht?", "Großbritannien (England, Schottland und Wales zusammen), Deutschland, Frankreich und die USA führen den Weltatlas mit jeweils über 20 bis über 50 dokumentierten Rassen an."],
      ["Wie werden Rassen mit mehreren Herkunftsländern gezählt?", "Rassen wie der Border Collie (England/Schottland) oder der Große Pyrenäenhund (Frankreich/Spanien) erscheinen in beiden Ursprungsländern auf der Karte."],
      ["Kann ich die Rassen eines Landes direkt im Maßstab vergleichen?", "Ja. Klicke ein farbig markiertes Land auf der Karte an und wähle oben rechts im Länder-Dossier „Im Vergleichstool ansehen“, um bis zu 8 Rassen dieses Landes maßstabsgetreu nebeneinanderzustellen."],
    ] : [
      ["Which countries produced the most dog breeds?", "The United Kingdom (England, Scotland and Wales combined), Germany, France and the United States lead the atlas with dozens of native breeds each."],
      ["How are breeds with shared origins counted?", "Cross-border breeds such as the Border Collie (England/Scotland) or Great Pyrenees (France/Spain) appear under both origin countries on the map."],
      ["Can I compare a country's breeds side by side to scale?", "Yes. Click any shaded country on the map and use the “Compare to scale” button in the dossier panel to open up to 8 breeds from that country in the comparison tool."],
    ];
    const fq = faqBlock(faq, de ? "Weltatlas der Hunderassen: häufige Fragen" : "World dog breed atlas: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Weltatlas der Hunderassen" : "World Dog Breed Atlas"}</h1>
  <p class="lede">${de
    ? `Erkunde die geografische Herkunft aller ${N} Hunderassen aus ${mappedCountryCount} Ländern auf einer interaktiven Weltkarte – nach Rasse-Gruppe filterbar und direkt mit dem Größenvergleich verknüpft.`
    : `Explore where all ${N} dog breeds originate across ${mappedCountryCount} countries on an interactive world map—filter by breed group and jump straight into a to-scale comparison.`}</p>
</header>

<section class="card atlas-card">
  <div class="atlas-toolbar">
    <div class="atlas-ctl-group">
      <span class="control-label">${de ? "Region zoomen" : "Zoom region"}</span>
      <div class="presets">
        ${ZOOMS.map((z, i) => `<button type="button" data-zoom-vb="${z.vb}" aria-pressed="${i === 0}">${de ? z.de : z.en}</button>`).join("")}
      </div>
    </div>
    <div class="atlas-ctl-group">
      <span class="control-label">${de ? "Nach Gruppe filtern" : "Filter by group"}</span>
      <div class="presets">
        <button type="button" data-atlas-group="" aria-pressed="true">${de ? `Alle (${N})` : `All (${N})`}</button>
        ${GROUPS.map((g) => `<button type="button" data-atlas-group="${esc(g)}" aria-pressed="false">${esc(de ? D.groupName(g) : L.groupLabel(g))}</button>`).join("")}
      </div>
    </div>
  </div>

  <div class="atlas-wrap">
    <svg id="atlas-svg" class="atlas-svg" viewBox="0 0 1000 445" role="img" aria-label="${de ? "Interaktive Weltkarte der Hunderassen nach Herkunftsland" : "Interactive world map of dog breeds by country of origin"}">
      <rect class="atlas-ocean" x="0" y="0" width="1000" height="445"/>
      ${svgPaths}
    </svg>
    <div id="atlas-tip" class="atlas-tip" hidden></div>
  </div>

  <div class="atlas-legend">
    <span class="small muted">${de ? "Rassen pro Land:" : "Breeds per country:"}</span>
    <span class="leg-chip"><i class="sw c-h1"></i>1–2</span>
    <span class="leg-chip"><i class="sw c-h2"></i>3–7</span>
    <span class="leg-chip"><i class="sw c-h3"></i>8–19</span>
    <span class="leg-chip"><i class="sw c-h4"></i>20+</span>
  </div>
</section>

<section id="atlas-dossier" class="card dossier-card" aria-live="polite"></section>

<section style="margin-top:20px;">
  <h2 class="sec-h">${de ? `Länderseiten im Überblick (${COUNTRIES.length} Länder)` : `Dedicated country pages (${COUNTRIES.length} countries)`}</h2>
  <div class="country-grid">${countryCards}</div>
</section>

${fq.html}
<script>window.ATLAS_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? `Weltatlas der Hunderassen: ${N} Rassen nach Herkunftsland`
      : `World Dog Breed Atlas: ${N} Breeds by Country of Origin`;
    const description = de
      ? `Interaktive Weltkarte aller ${N} Hunderassen nach Herkunftsland. Filtere nach FCI-/AKC-Gruppe, zoome in Regionen und vergleiche heimische Rassen maßstabsgetreu.`
      : `Interactive world map of all ${N} dog breeds by country of origin. Filter by breed group, zoom by continent, and compare native breeds side by side to scale.`;

    const opts = {
      url, current: de ? "/de/rassen/" : "/breeds/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/atlas-map.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.85, "/origins/");
    else emit(url, page(opts), 0.85);
  }
};
