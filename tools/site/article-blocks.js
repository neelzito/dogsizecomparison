// Rich to-scale scenes, comparison tables and poster cards for size guide articles (EN and DE).
const L = require("./lib");
const { BY_ID, WILD_BY_ID, COLORS, scene, esc, avg, cm, kg, inch, lb, toolLink, posterCards } = L;

const ALL_BY_ID = { ...BY_ID, ...WILD_BY_ID };

const WOLF_SCENE_IDS = [
  "siberian-husky",
  "alaskan-malamute",
  "czechoslovakian-wolfdog",
  "eurasian-wolf",
  "northwestern-wolf",
  "dire-wolf",
];
const WOLF_TABLE_IDS = [
  "siberian-husky",
  "german-shepherd-dog",
  "alaskan-malamute",
  "czechoslovakian-wolfdog",
  "saarloos-wolfdog",
  "eurasian-wolf",
  "arctic-wolf",
  "northwestern-wolf",
  "dire-wolf",
  "newfoundland",
  "irish-wolfhound",
];
const HUMAN_SCENE_IDS = [
  "chihuahua",
  "beagle",
  "border-collie",
  "labrador-retriever",
  "great-dane",
  "irish-wolfhound",
];
const HUMAN_TABLE_IDS = [
  "chihuahua",
  "dachshund-miniature",
  "beagle",
  "border-collie",
  "labrador-retriever",
  "cane-corso",
  "great-dane",
  "mastiff-english",
  "irish-wolfhound",
];
const RUSSELL_IDS = [
  "jack-russell-terrier",
  "russell-terrier",
  "parson-russell-terrier",
];

// "How to tell them apart" guides. One entry per guide: the dogs in it and the one thing to look for on each.
const LOOKALIKES = {
  bully: [
    ["american-pit-bull-terrier", "Athletic, wedge-shaped head, legs half its height", "Athletisch, keilförmiger Kopf, Beine so lang wie die halbe Höhe"],
    ["american-staffordshire-terrier", "Stocky, deep head, very pronounced cheeks", "Stämmig, tiefer Kopf, sehr ausgeprägte Backen"],
    ["staffordshire-bull-terrier", "Clearly smaller, short muzzle", "Deutlich kleiner, kurzer Fang"],
    ["american-bully", "Wide and thick-set, square blocky head", "Breit und gedrungen, quadratischer Kopf"],
    ["american-bulldog", "Big, very deep stop, drop ears, often mostly white", "Groß, sehr tiefer Stopp, Hängeohren, oft überwiegend weiß"],
    ["bull-terrier", "Egg-shaped head, small triangular eyes", "Eiförmiger Kopf, kleine dreieckige Augen"],
  ],
  shepherd: [
    ["belgian-malinois", "Short coat, fawn, black mask", "Kurzhaar, falbfarben, schwarze Maske"],
    ["belgian-tervuren", "Long coat, fawn or grey with black tips, black mask", "Langhaar, falb oder grau mit schwarzen Spitzen, schwarze Maske"],
    ["belgian-sheepdog-groenendael", "Long coat, solid black", "Langhaar, rein schwarz"],
    ["belgian-laekenois", "Rough, tousled fawn coat", "Raues, zerzaustes falbfarbenes Fell"],
    ["dutch-shepherd", "Brindle stripes all over", "Gestromt am ganzen Körper"],
    ["german-shepherd-dog", "Sloping back, heavier, often black saddle", "Abfallende Rückenlinie, schwerer, oft schwarzer Sattel"],
  ],
  sled: [
    ["siberian-husky", "Lighter build, finer muzzle, ears set close", "Leichter gebaut, feinerer Fang, Ohren eng stehend"],
    ["alaskan-malamute", "Heavy build, broad skull, ears set wide, plumed tail", "Schwer gebaut, breiter Schädel, Ohren weit auseinander, Federrute"],
  ],
};

// The guide for each LOOKALIKES group: [url, link text].
const GUIDES = {
  bully: {
    en: ["/articles/pit-bull-type-dogs/", "pit bull type dogs"],
    de: ["/de/ratgeber/pitbull-artige-hunde-unterscheiden/", "Pitbull-artige Hunde"],
  },
  shepherd: {
    en: ["/articles/belgian-shepherd-types/", "Belgian, Dutch and German Shepherds"],
    de: ["/de/ratgeber/belgische-und-hollaendische-schaeferhunde/", "Belgische, Holländische und Deutsche Schäferhunde"],
  },
  sled: {
    en: ["/articles/husky-vs-malamute/", "Husky vs Malamute"],
    de: ["/de/ratgeber/husky-oder-malamute/", "Husky oder Malamute"],
  },
};

// "How to tell them apart" line for a breed page, empty if no guide covers the breed.
function lookalikeLink(id, lang) {
  const key = Object.keys(LOOKALIKES).find((k) => LOOKALIKES[k].some((r) => r[0] === id));
  if (!key) return "";
  const [url, text] = GUIDES[key][lang];
  return `\n  <p class="inline-links">${lang === "de" ? "So unterscheidest du sie" : "How to tell them apart"}: <a href="${url}">${text} →</a></p>`;
}

module.exports = function articleBlocks({ lang, nameOf, urlOf }) {
  const de = lang === "de";
  const loc = (v) => (de ? String(v).replace(".", ",") : String(v));
  const fmtRange = (r, fn, unit) => (fn(r[0]) === fn(r[1]) ? `${loc(fn(r[0]))} ${unit}` : `${loc(fn(r[0]))}–${loc(fn(r[1]))} ${unit}`);
  const hCell = (r) => (de ? fmtRange(r, cm, "cm") : `${fmtRange(r, cm, "cm")} (${fmtRange(r, inch, "in")})`);
  const wCell = (r) => (de ? fmtRange(r, kg, "kg") : `${fmtRange(r, kg, "kg")} (${fmtRange(r, lb, "lb")})`);
  const hrefFor = (b) => {
    if (b.wild) {
      if (de) {
        const D = require("./de/lang");
        return D.breedUrl(b);
      }
      return b.url;
    }
    return urlOf(b);
  };
  const labelFor = (b) => {
    if (b.wild && de) {
      const D = require("./de/lang");
      return D.n(b);
    }
    return nameOf(b);
  };
  const toolHref = (ids, extra = "") => {
    const base = de ? `/de/${toolLink(ids.map((id) => [id, "m"])).slice(1)}` : toolLink(ids.map((id) => [id, "m"]));
    return extra ? `${base}&${extra}` : base;
  };

  function makeScene(ids, title, note, ctaText, extraHash = "") {
    const dogs = ids.map((id) => ALL_BY_ID[id]).filter(Boolean);
    const sc = scene(
      dogs.map((b, i) => ({
        b,
        hCm: avg(b.m.h),
        label: labelFor(b),
        sub: `${loc(cm(avg(b.m.h)))} cm`,
        color: COLORS[i % COLORS.length],
      })),
      { lang, nameOf: labelFor, title }
    );
    return `${sc}<p class="scene-note">${esc(note)}</p><div class="cta-row"><a class="btn" href="${toolHref(ids, extraHash)}">${esc(ctaText)}</a></div>`;
  }

  const lookalikes = {};
  for (const [key, rows] of Object.entries(LOOKALIKES)) {
    const ids = rows.map((r) => r[0]);
    lookalikes[`${key}_heads`] = `<div class="tell-grid">${rows.map(([id, en, deText]) => {
      const b = ALL_BY_ID[id];
      const alt = (view) => esc(de ? `Kopf ${labelFor(b)}, ${view === "side" ? "von der Seite" : "von vorn"}` : `${labelFor(b)} head, ${view === "side" ? "side" : "front"} view`);
      return `<figure class="card tell-card"><div class="tell-heads">${["side", "front"].map((v) => `<img src="/img/heads/${id}-${v}.webp" alt="${alt(v)}" loading="lazy" decoding="async">`).join("")}</div><figcaption><a href="${hrefFor(b)}">${esc(labelFor(b))}</a><span>${esc(de ? deText : en)}</span></figcaption></figure>`;
    }).join("")}</div>`;
    lookalikes[`${key}_scene`] = makeScene(
      ids,
      de ? `${ids.map((id) => labelFor(ALL_BY_ID[id])).join(", ")} maßstabsgetreu nebeneinander` : `${ids.map((id) => labelFor(ALL_BY_ID[id])).join(", ")} drawn to scale side by side`,
      de ? "Durchschnittliche Rüden maßstabsgetreu neben einem 175 cm großen Menschen. Über dem Bild kannst du auf die Frontansicht umschalten."
        : "Average males to scale next to a 175 cm (5′9″) person. Switch to the front view above the picture to compare chest width.",
      de ? "Im Vergleichstool öffnen →" : "Open in the comparison tool →"
    );
  }

  // 1. Wolf vs dog blocks
  const wolfScene = makeScene(
    WOLF_SCENE_IDS,
    de
      ? "Husky, Malamute, Wolfhund, Eurasischer Wolf, Mackenzie-Wolf und Schreckenswolf maßstabsgetreu neben einem 175 cm großen Menschen"
      : "Siberian Husky, Alaskan Malamute, Czechoslovakian Wolfdog, Eurasian Wolf, Northwestern Wolf and Dire Wolf drawn to scale next to a 175 cm person",
    de
      ? "Durchschnittliche Rüden maßstabsgetreu nach Schulterhöhe neben einem 175 cm großen Menschen. Schalte oben auf die Frontansicht um."
      : "Average males drawn to scale by shoulder height next to a 175 cm (5′9″) person. Switch to Front view above to compare chest width and build.",
    de ? "Alle sechs im Vergleichstool öffnen →" : "Compare all six in the interactive tool →"
  );

  const wolfHead = de
    ? ["Rasse / Art", "Typ", "Schulterhöhe (♂)", "Gewicht (♂)"]
    : ["Breed / Species", "Type", "Shoulder height (♂)", "Weight (♂)"];
  const wolfType = (b) => {
    if (b.id === "dire-wolf") return de ? "Ausgestorbener Wildhund" : "Extinct wild canid";
    if (b.wild) return de ? "Wilder Wolf" : "Wild wolf";
    if (b.id.includes("wolfdog")) return de ? "Wolfhund" : "Wolfdog";
    if (b.size === "Giant") return de ? "Sehr großer Haushund" : "Giant domestic dog";
    return de ? "Haushund" : "Domestic dog";
  };
  const wolfTable = `<div class="table-scroll"><table class="data-table"><thead><tr>${wolfHead.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${WOLF_TABLE_IDS.map((id) => ALL_BY_ID[id]).filter(Boolean).map((b) => `<tr><td><a href="${hrefFor(b)}">${esc(labelFor(b))}</a></td><td>${esc(wolfType(b))}</td><td>${hCell(b.m.h)}</td><td>${wCell(b.m.w)}</td></tr>`).join("")}</tbody></table></div>`;

  const wolfPosters = posterCards(
    de ? ["t_wolf-lookalikesDe", "t_wild-canidsDe"] : ["t_wolf-lookalikesEn", "t_wild-canidsEn"],
    lang
  );

  // 2. Dog sizes compared to a human blocks
  const humanScene = makeScene(
    HUMAN_SCENE_IDS,
    de
      ? "Vom Chihuahua bis zum Irischen Wolfshund maßstabsgetreu neben einem 175 cm großen Menschen"
      : "From Chihuahua to Irish Wolfhound drawn to scale next to a 175 cm (5′9″) person",
    de
      ? "Sechs Orientierungspunkte von Knöchel- bis Hüfthöhe neben einem 175 cm großen Erwachsenen (durchschnittliche Rüden)."
      : "Six landmark breeds from ankle to upper hip next to a 175 cm (5′9″) adult (average males).",
    de ? "Mit deiner eigenen Körpergröße vergleichen →" : "Compare using your own height →"
  );

  const landmarkOf = (h) => {
    if (de) {
      if (h < 22) return "Knöchel";
      if (h < 38) return "Mitte Schienbein";
      if (h < 54) return "Knie";
      if (h < 68) return "Mitte Oberschenkel";
      if (h < 80) return "Hüfte";
      return "Oberkante Hüfte / Taille";
    }
    if (h < 22) return "Ankle";
    if (h < 38) return "Mid-shin";
    if (h < 54) return "Knee";
    if (h < 68) return "Mid-thigh";
    if (h < 80) return "Hip";
    return "Upper hip / waist";
  };
  const childLandmark = (h) => {
    if (de) {
      if (h < 22) return "Unteres Schienbein";
      if (h < 38) return "Knie";
      if (h < 54) return "Hüfte";
      if (h < 68) return "Taille / Bauch";
      if (h < 80) return "Brust";
      return "Schulterhöhe des Kindes";
    }
    if (h < 22) return "Lower shin";
    if (h < 38) return "Knee";
    if (h < 54) return "Hip";
    if (h < 68) return "Waist";
    if (h < 80) return "Chest";
    return "Child's shoulder";
  };
  const humanHead = de
    ? ["Rasse", "Schulterhöhe (♂)", "Reicht bei 175 cm bis …", "Reicht bei Kind (120 cm) bis …", "Gewicht (♂)"]
    : ["Breed", "Shoulder height (♂)", "On a 175 cm (5′9″) adult", "On a 120 cm (3′11″) child", "Weight (♂)"];
  const humanTable = `<div class="table-scroll"><table class="data-table"><thead><tr>${humanHead.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${HUMAN_TABLE_IDS.map((id) => ALL_BY_ID[id]).filter(Boolean).map((b) => {
    const h = avg(b.m.h);
    return `<tr><td><a href="${hrefFor(b)}">${esc(labelFor(b))}</a></td><td>${hCell(b.m.h)}</td><td>${esc(landmarkOf(h))}</td><td>${esc(childLandmark(h))}</td><td>${wCell(b.m.w)}</td></tr>`;
  }).join("")}</tbody></table></div>`;

  const humanPosters = posterCards(
    de ? ["t_ten-dogs-frontDe", "t_mastiffsDe"] : ["t_ten-dogs-frontEn", "t_mastiffsEn"],
    lang
  );

  // 3. Jack Russell vs Parson Russell vs Russell Terrier blocks
  const russellScene = makeScene(
    RUSSELL_IDS,
    de
      ? "Jack Russell Terrier, Russell Terrier und Parson Russell Terrier maßstabsgetreu nebeneinander"
      : "Jack Russell Terrier, Russell Terrier and Parson Russell Terrier drawn to scale side by side",
    de
      ? "Durchschnittliche Rüden maßstabsgetreu neben einem 175 cm großen Menschen. Der Parson Russell ist deutlich hochbeiniger."
      : "Average males drawn to scale next to a 175 cm (5′9″) person. Notice the Parson Russell's longer legs and taller, square build.",
    de ? "Alle drei Terrier im Tool vergleichen →" : "Compare all three terriers in the tool →"
  );

  const russellMeta = {
    "jack-russell-terrier": de
      ? { prop: "Länger als hoch (kurzbeinig)", club: "FCI, UKC, Australien" }
      : { prop: "Longer than tall (short-legged)", club: "FCI, UKC, Australia" },
    "russell-terrier": de
      ? { prop: "Länger als hoch (kurzbeinig)", club: "AKC (US-Name für den kurzen Typ)" }
      : { prop: "Longer than tall (short-legged)", club: "AKC (US name for the shorter type)" },
    "parson-russell-terrier": de
      ? { prop: "Quadratisch (hochbeinig)", club: "FCI, AKC, The Kennel Club" }
      : { prop: "Square build (long-legged)", club: "FCI, AKC, The Kennel Club" },
  };
  const russellHead = de
    ? ["Rasse", "Schulterhöhe", "Gewicht", "Körperbau", "Geführt bei"]
    : ["Breed", "Shoulder height", "Weight", "Build", "Recognised by"];
  const russellTable = `<div class="table-scroll"><table class="data-table"><thead><tr>${russellHead.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${RUSSELL_IDS.map((id) => ALL_BY_ID[id]).filter(Boolean).map((b) => {
    const m = russellMeta[b.id];
    const hStr = b.sameSexes ? hCell(b.m.h) : `♂ ${hCell(b.m.h)}<br>♀ ${hCell(b.f.h)}`;
    return `<tr><td><a href="${hrefFor(b)}">${esc(labelFor(b))}</a></td><td>${hStr}</td><td>${wCell(b.m.w)}</td><td>${esc(m.prop)}</td><td>${esc(m.club)}</td></tr>`;
  }).join("")}</tbody></table></div>`;

  const terrierPoster = posterCards(de ? ["terriersDe"] : ["terriersEn"], lang);

  return {
    ...lookalikes,
    wolf_size_scene: wolfScene,
    wolf_size_table: wolfTable,
    wolf_posters: wolfPosters,
    human_scale_scene: humanScene,
    human_landmarks_table: humanTable,
    human_posters: humanPosters,
    russell_scene: russellScene,
    russell_table: russellTable,
    terrier_poster: terrierPoster,
  };
};

module.exports.lookalikeLink = lookalikeLink;
