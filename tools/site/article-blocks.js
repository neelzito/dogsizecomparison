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
  collie: [
    ["australian-shepherd", "Folded ears, solid build, often a short tail", "Kippohren, kräftig gebaut, oft kurze Rute"],
    ["miniature-american-shepherd", "Like a clearly smaller Australian Shepherd", "Wie ein deutlich kleinerer Australian Shepherd"],
    ["border-collie", "Erect or half-erect ears, lighter build, long low tail", "Steh- oder Halbstehohren, leichter gebaut, lange tiefe Rute"],
  ],
  hound: [
    ["beagle", "Smallest, long low-set ears, domed skull, big eyes", "Am kleinsten, lange tief angesetzte Ohren, gewölbter Schädel, große Augen"],
    ["harrier", "Middle size, short high-set ears, more pointed muzzle", "Mittelgroß, kurze hoch angesetzte Ohren, spitzerer Fang"],
    ["english-foxhound", "Biggest, long square muzzle, powerful build", "Am größten, langer quadratischer Fang, kräftig gebaut"],
  ],
  beard: [
    ["giant-schnauzer", "Square build, close-lying wiry coat, sharp beard and eyebrows", "Quadratischer Körperbau, anliegendes Drahthaar, markanter Bart und Brauen"],
    ["bouvier-des-flandres", "Shaggy, tousled coat, short compact body, often grey or brindle", "Zottiges, zerzaustes Fell, kurzer kompakter Körper, oft grau oder gestromt"],
    ["black-russian-terrier", "Biggest and heaviest, black, long hair down the legs", "Am größten und schwersten, schwarz, lange Haare an den Beinen"],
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
  collie: {
    en: ["/articles/australian-shepherd-vs-border-collie/", "Australian Shepherd vs Border Collie"],
    de: ["/de/ratgeber/australian-shepherd-oder-border-collie/", "Australian Shepherd oder Border Collie"],
  },
  hound: {
    en: ["/articles/beagle-vs-harrier-vs-foxhound/", "Beagle vs Harrier vs Foxhound"],
    de: ["/de/ratgeber/beagle-harrier-oder-foxhound/", "Beagle, Harrier oder Foxhound"],
  },
  beard: {
    en: ["/compare/giant-schnauzer-vs-bouvier-des-flandres/", "Giant Schnauzer vs Bouvier des Flandres"],
    de: ["/de/vergleich/riesenschnauzer-vs-bouvier-des-flandres/", "Riesenschnauzer vs. Bouvier des Flandres"],
  },
};

// The same coat on two breeds. "v" names a recoloured drawing in img/dogs/variants/.
const COLLIE_COLOURS = [
  { en: "Blue merle", de: "Blue Merle", dogs: [["australian-shepherd"], ["border-collie", "border-collie-merle"]] },
  { en: "Red and white", de: "Rot-weiß", dogs: [["australian-shepherd", "australian-shepherd-red"], ["border-collie", "border-collie-red"]] },
];
const HOUND_COLOURS = [
  { en: "Tricolour", de: "Dreifarbig (Tricolor)", dogs: [["beagle"], ["harrier", "harrier-tricolour"], ["english-foxhound"]] },
];

// Extra "tell them apart" section on a compare page, keyed by "a|b".
const COMPARE_EXTRA = {
  "giant-schnauzer|bouvier-des-flandres": {
    key: "beard",
    en: {
      h2: "How to tell them apart, with the Black Russian Terrier",
      intro: "Both are large, bearded working dogs that are often black, and in photos they are easy to mix up. The Black Russian Terrier belongs in the same line-up: the Giant Schnauzer is considered its main ancestor.",
      points: [
        ["Coat", "The Giant Schnauzer’s coat is wiry and lies close to the body. The Bouvier’s is thick, slightly tousled and about 6 cm long, so it looks shaggier. The Black Russian’s is 5–15 cm, slightly wavy, with long hair all over the legs."],
        ["Colour", "Giant Schnauzers are black or pepper and salt (the FCI also allows black and silver). Bouviers are usually grey, brindle or shaded with black, so a brindle dog points to the Bouvier. Black Russians are black, sometimes with some grey hairs."],
        ["Head", "The Giant Schnauzer has a long, rectangular head. The Bouvier’s is massive, with a muzzle clearly shorter than the skull. The Black Russian’s is very large and broad, with a blunt muzzle."],
        ["Build", "The Giant Schnauzer is square, about as long as it is tall. The Bouvier is short and compact with a level back. The Black Russian is a little longer than tall, with heavy bone."],
      ],
      size: (r) => `<strong>Size:</strong> it only helps with the Black Russian. On this site males are ${r}. The first two overlap almost completely.`,
      caveat: "Don’t rely on ears or tail: cropping and docking are banned in many countries but still done in others. Clipping also changes the outline a lot.",
      src: "Based on FCI breed standards 181, 191 and 327. Other kennel clubs differ in details.",
    },
    de: {
      h2: "So unterscheidest du sie, auch vom Schwarzen Russischen Terrier",
      intro: "Beide sind große, bärtige Gebrauchshunde, oft schwarz, und auf Fotos leicht zu verwechseln. Der Schwarze Russische Terrier gehört in dieselbe Reihe: Der Riesenschnauzer gilt als sein wichtigster Vorfahre.",
      points: [
        ["Fell", "Beim Riesenschnauzer ist es drahtig und liegt am Körper an. Beim Bouvier ist es dicht, leicht zerzaust und etwa 6 cm lang, er wirkt also zottiger. Beim Schwarzen Russen ist es 5–15 cm lang, leicht gewellt, mit langem Haar an den ganzen Beinen."],
        ["Farbe", "Riesenschnauzer sind schwarz, pfeffersalzfarben oder schwarz-silber. Bouviers sind meist grau, gestromt oder schwarz gewolkt, ein gestromter Hund spricht also für den Bouvier. Schwarze Russische Terrier sind schwarz, manchmal mit einigen grauen Haaren."],
        ["Kopf", "Der Riesenschnauzer hat einen langen, rechteckigen Kopf. Der Kopf des Bouviers ist massig, der Fang deutlich kürzer als der Schädel. Beim Schwarzen Russen ist er sehr groß und breit, mit stumpfem Fang."],
        ["Körperbau", "Der Riesenschnauzer ist quadratisch, etwa so lang wie hoch. Der Bouvier ist kurz und kompakt mit geradem Rücken. Der Schwarze Russe ist etwas länger als hoch und hat schwere Knochen."],
      ],
      size: (r) => `<strong>Größe:</strong> Sie hilft nur beim Schwarzen Russen. Auf dieser Website sind Rüden ${r}. Die ersten beiden überschneiden sich fast vollständig.`,
      caveat: "Verlass dich nicht auf Ohren oder Rute: Kupieren ist in vielen Ländern verboten, in anderen noch üblich. Auch die Schur verändert die Umrisse stark.",
      src: "Nach den FCI-Rassestandards 181, 191 und 327. Andere Zuchtverbände weichen im Detail ab.",
    },
  },
  "border-collie|australian-shepherd": {
    key: "collie",
    en: {
      h2: "Beyond size: how daily life, looks & health actually differ",
      intro: "On paper both breeds score identically on energy and exercise, and both share the same British rural herding ancestry—yet living with a Border Collie feels very different from living with an Australian Shepherd.",
      points: [
        ["Working style & voice", "Border Collies are silent sheep specialists ('strong eye', low stalking crouch). Australian Shepherds were bred on US ranches for cattle and property—working more upright ('loose eye'), barking more readily and sometimes nipping heels."],
        ["Guarding & strangers", "Border Collies focus intently on their handler and are often aloof with unfamiliar dogs, with little guarding instinct. Aussies carry a clear territorial/protective streak and are more reserved with visitors."],
        ["Everyday challenges", "Border Collies are more prone to noise sensitivity and visual fixation (cars, shadows, light spots) when over-aroused; Aussies more often test owners with barking, guarding and herding running kids. Both need calm rest ('off-switch') trained early."],
        ["Quick visual clues", "Border Collies have erect or half-erect ears, a long low tail (never a natural bobtail) and almost any coat colour. Aussies have folded triangular ears, a heavier build, possible natural bobtail and only 4 allowed base colours (black, red, blue merle, red merle)."],
        ["Health & DNA screening", "MDR1 drug sensitivity is far more prevalent in Australian Shepherds than in Border Collies, while CEA (Collie Eye Anomaly), epilepsy and Border Collie Collapse are major Border Collie checks. Both require HD/ED hip & elbow X-rays and strict avoidance of merle × merle (Double-Merle) matings."],
      ],
      size: (r) => `<strong>Size overlap:</strong> males average ${r}, so build and ear shape separate the full-size breeds better than height alone.`,
      caveat: "Working-line Border Collies vary widely in appearance, and crosses between these breeds are common.",
      links: [
        ["Full visual & temperament guide (with merle & red drawings) →", "/articles/australian-shepherd-vs-border-collie/"],
        ["Coat Colour & Double-Merle Calculator", "/coat-genetics/"],
        ["Genetic Health & DNA Panels (MDR1, CEA)", "/genetics-health/"],
        ["Breed Genetic Family Tree", "/lineage/"],
      ],
      src: "Based on FCI standards 297 (Border Collie), 342 (Australian Shepherd) and 367 (Miniature American Shepherd), plus Parker et al. (2017).",
    },
    de: {
      h2: "Mehr als die Größe: Unterschiede in Alltag, Optik & Gesundheit",
      intro: "Bei Energie und Auslauf wirken beide auf dem Papier fast identisch und teilen genetisch dieselbe britische Hütehund-Linie – im Alltag zieht mit dem Border Collie aber ein ganz anderer Typ Hund ein als mit dem Australian Shepherd.",
      points: [
        ["Hütestil & Stimme", "Der Border Collie ist ein leiser Schaf-Spezialist („starkes Auge“, geducktes Anschleichen). Der Australian Shepherd entstand auf US-Ranches für Rinder und Hof – er arbeitet aufrechter („loses Auge“), bellt schneller und neigt eher zum Fersenkneifen."],
        ["Wachtrieb & Fremde", "Border Collies sind stark menschenbezogen und verzichten oft auf fremde Hunde, bewachen aber selten gezielt. Aussies bringen einen deutlichen Schutz- und Wachtrieb mit und begegnen Besuch oft reservierter."],
        ["Typische Alltagsthemen", "Border Collies zeigen bei Überreizung häufiger Geräuschangst und zwanghaftes Fixieren (Autos, Schatten, Lichtpunkte); beim Aussie stehen eher Bellen, Revierdenken und das Hüten laufender Kinder im Vordergrund. Beide müssen früh lernen, ruhig abzuschalten."],
        ["Schnelle Erkennungsmerkmale", "Border Collies haben Steh- oder Halbstehohren, immer eine lange tiefe Rute (nie Natural Bobtail) und fast jede Fellfarbe. Aussies haben Kippohren, kräftigeren Bau, teils Natural Bobtail und nur 4 erlaubte Grundfarben (Schwarz, Rot, Blue Merle, Red Merle)."],
        ["Gesundheit & Gentests", "Der MDR1-Defekt ist beim Aussie deutlich häufiger als beim Border Collie; beim Border Collie stehen CEA, Epilepsie und Border-Collie-Kollaps stärker im Fokus. Bei beiden gehören HD-/ED-Röntgen und der strikte Ausschluss von Merle × Merle (Doppel-Merle, § 11b TierSchG) dazu."],
      ],
      size: (r) => `<strong>Größenvergleich:</strong> Rüden messen ${r} – Körperbau und Ohren trennen die großen Rassen klarer als die Schulterhöhe allein.`,
      caveat: "Arbeits-Border-Collies sehen sehr unterschiedlich aus, und Kreuzungen zwischen beiden Rassen sind häufig.",
      links: [
        ["Ausführlicher Vergleich mit Merle- & Rot-Zeichnungen →", "/de/ratgeber/australian-shepherd-oder-border-collie/"],
        ["Fellfarben-Genetik & Merle-Rechner", "/de/fellfarben-genetik/"],
        ["Gentests & Erbkrankheiten (MDR1, CEA)", "/de/erbkrankheiten/"],
        ["Stammbaum der Hunderassen", "/de/stammbaum/"],
      ],
      src: "Nach den FCI-Standards 297 (Border Collie), 342 (Australian Shepherd) und 367 (Miniature American Shepherd) sowie Parker et al. (2017).",
    },
  },
};

function compareExtra(A, B, { lang, nameOf, urlOf }) {
  const x = COMPARE_EXTRA[`${A.id}|${B.id}`] || COMPARE_EXTRA[`${B.id}|${A.id}`];
  if (!x) return "";
  const t = x[lang];
  const de = lang === "de";
  const blocks = module.exports({ lang, nameOf, urlOf });
  const range = (r) => r.map((v) => (de ? String(v).replace(".", ",") : String(v))).join("–");
  const sizes = LOOKALIKES[x.key].map(([id]) => {
    const b = ALL_BY_ID[id];
    return `${range(b.m.h)} cm ${de ? "und" : "and"} ${range(b.m.w)} kg (${esc(nameOf(b))})`;
  }).join(", ");
  const linksHtml = t.links ? `<div class="cta-row" style="margin:12px 0;">${t.links.map(([lbl, href], i) => `<a class="${i === 0 ? "btn-primary" : "btn-ghost"}" href="${href}">${esc(lbl)}</a>`).join("")}</div>` : "";
  return `\n<section class="prose">
  <h2>${esc(t.h2)}</h2>
  <p>${esc(t.intro)}</p>
  ${blocks[`${x.key}_heads`]}
  <ul>${t.points.map(([k, v]) => `<li><strong>${k}:</strong> ${esc(v)}</li>`).join("")}<li>${t.size(sizes)}</li></ul>
  <p>${esc(t.caveat)}</p>
  ${linksHtml}
  <p class="muted small">${esc(t.src)}</p>
</section>
<section class="card">${blocks[`${x.key}_scene`]}</section>`;
}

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

  const colourRows = (rows) => rows.map((c) => `<div class="tell-grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${c.dogs.map(([id, v]) => {
    const b = ALL_BY_ID[id];
    const src = v ? [`/img/dogs/variants/${v}-side.webp`, `/img/dogs/variants/${v}-front.webp`] : [`/img/dogs/web/${id}.webp`, `/img/dogs/front/web/${id}.webp`];
    const alt = (i) => esc(`${labelFor(b)}, ${c[lang]}, ${de ? ["von der Seite", "von vorn"][i] : ["side view", "front view"][i]}`);
    return `<figure class="card tell-card"><div class="tell-heads">${src.map((s, i) => `<img src="${s}" alt="${alt(i)}" loading="lazy" decoding="async">`).join("")}</div><figcaption><a href="${hrefFor(b)}">${esc(labelFor(b))}</a><span>${esc(c[lang])}</span></figcaption></figure>`;
  }).join("")}</div>`).join("");
  lookalikes.collie_colours = colourRows(COLLIE_COLOURS);
  lookalikes.hound_colours = colourRows(HOUND_COLOURS);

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
module.exports.compareExtra = compareExtra;
module.exports.LOOKALIKES = LOOKALIKES;
