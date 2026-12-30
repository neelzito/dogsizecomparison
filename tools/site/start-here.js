/*
 * "Start Here: First-Time Dog Owner 8-Step Roadmap" (/start-here/ & /de/einstieg/)
 * PLUS Homepage Interactive Showcase Grid helper for / and /de/.
 */
const L = require("./lib");
const D = require("./de/lang");
const { N, esc, crumbs, page, faqBlock } = L;

const STEPS = [
  {
    id: "step-match", num: 1, color: "#a7421d", timeEn: "4 min", timeDe: "4 Min.",
    en: {
      title: "Match a dog breed to your real daily life",
      summary: "Before falling in love with a look, check energy, shedding, apartment fit, kids and dealbreakers across all breeds.",
      links: [["Take the Breed Match Quiz →", "/breed-quiz/"], ["Filter in Breed Finder", "/breed-finder/"]],
    },
    de: {
      title: "Finde Rassen, die wirklich zu deinem Alltag passen",
      summary: "Prüfe vor der Entscheidung realistisch Energiebedarf, Haaren, Wohnungstauglichkeit, Kinderfreundlichkeit und Ausschlusskriterien.",
      links: [["Zum Rassen-Match-Quiz →", "/de/rassen-quiz/"], ["Im Rassefinder filtern", "/de/rassefinder/"]],
    },
  },
  {
    id: "step-size", num: 2, color: "#2f6db5", timeEn: "3 min", timeDe: "3 Min.",
    en: {
      title: "See your shortlist to scale beside a human",
      summary: "Compare height at the withers and adult weight side by side (side & front view) next to an adult, a 7-year-old child or a kitchen counter.",
      links: [["Open Size Comparison Tool →", "/"], ["World Dog Breed Atlas", "/origins/"], ["Look-alike breeds guide", "/lookalikes/"]],
    },
    de: {
      title: "Vergleiche deine Favoriten maßstabsgetreu neben dir",
      summary: "Sieh dir Schulterhöhe und Endgewicht in Seiten- und Frontansicht direkt neben einem Erwachsenen, Kind oder einer Küchenzeile an.",
      links: [["Größenvergleich öffnen →", "/de/"], ["Weltatlas der Hunderassen", "/de/herkunft/"], ["Ähnliche Rassen unterscheiden", "/de/doppelgaenger/"]],
    },
  },
  {
    id: "step-cost", num: 3, color: "#c2621a", timeEn: "4 min", timeDe: "4 Min.",
    en: {
      title: "Budget realistic monthly & lifetime costs",
      summary: "Food, vet care, insurance and grooming scale sharply with size and coat type—compare two breeds' lifetime costs before committing.",
      links: [["Dog Ownership Cost Calculator →", "/calculators/dog-cost/"]],
    },
    de: {
      title: "Plane monatliche & lebenslange Hundekosten realistisch",
      summary: "Futter, Tierarzt, Versicherung und Fellpflege steigen stark mit Größe und Felltyp – vergleiche zwei Rassen direkt nebeneinander.",
      links: [["Hundekosten-Rechner öffnen →", "/de/rechner/hundekosten/"]],
    },
  },
  {
    id: "step-gear", num: 4, color: "#7b4fb5", timeEn: "3 min", timeDe: "3 Min.",
    en: {
      title: "Size your crate, carrier and travel rules",
      summary: "Check the right adult crate dimensions and verify whether your chosen breed meets strict 8 kg airline in-cabin pet rules.",
      links: [["Crate Size Calculator →", "/calculators/crate-size/"], ["Airline Cabin Pet Check", "/calculators/airline-cabin/"]],
    },
    de: {
      title: "Wähle die richtige Hundebox & prüfe Flugregeln",
      summary: "Finde die passende Boxengröße fürs ausgewachsene Tier und prüfe, ob deine Wunschrasse unter die 8-kg-Kabinenregel passt.",
      links: [["Hundebox-Größenrechner →", "/de/rechner/hundebox-groesse/"], ["Flugzeugkabine-Check", "/de/rechner/flugzeugkabine/"]],
    },
  },
  {
    id: "step-health", num: 5, color: "#0f766e", timeEn: "6 min", timeDe: "6 Min.",
    en: {
      title: "Check breed genetic tests & health screenings",
      summary: "Know which DNA tests (MDR1, PRA, DM, EIC, vWD1) and X-ray screenings (HD/ED) ethical breeders should show for your breed—plus Double-Merle warnings.",
      links: [["Genetic Health & DNA Panels →", "/genetics-health/"], ["Coat Genetics & Merle Calculator", "/coat-genetics/"]],
    },
    de: {
      title: "Prüfe rassetypische Gentests & Zuchtuntersuchungen",
      summary: "Wisse, welche DNA-Tests (MDR1, PRA, DM, EIC, vWD1) und Röntgenbefunde (HD/ED) seriöse Züchter vorlegen sollten – inkl. Doppel-Merle-Warnung.",
      links: [["Gentests & Erbkrankheiten →", "/de/erbkrankheiten/"], ["Fellfarben-Genetik & Merle", "/de/fellfarben-genetik/"]],
    },
  },
  {
    id: "step-safety", num: 6, color: "#b91c1c", timeEn: "5 min", timeDe: "5 Min.",
    en: {
      title: "Puppy-proof your home against toxic foods & plants",
      summary: "Bookmark the 32 highest-risk foods (xylitol, grapes, chocolate, onions) and house/garden plants (sago palm, yew, lilies) before bringing your dog home.",
      links: [["Toxic Foods & Plants Lookup →", "/toxic-foods-plants/"]],
    },
    de: {
      title: "Sichere Wohnung & Garten gegen giftige Lebensmittel & Pflanzen",
      summary: "Speichere dir die 32 wichtigsten Giftstoffe (Xylit, Trauben, Schokolade, Zwiebeln, Eibe, Sagopalme) bevor dein Hund einzieht.",
      links: [["Giftige Lebensmittel & Pflanzen →", "/de/giftige-lebensmittel-pflanzen/"]],
    },
  },
  {
    id: "step-body", num: 7, color: "#15803d", timeEn: "6 min", timeDe: "6 Min.",
    en: {
      title: "Learn canine body language, calming signals & bite safety",
      summary: "Spot whale eye, lip licks, stiff freezes and early pain signs—essential reading for every adult and child living with a dog.",
      links: [["Body Language & Bite-Safety Lab →", "/body-language/"], ["Dog Glossary A–Z", "/glossary/"]],
    },
    de: {
      title: "Verstehe Hundesprache, Beschwichtigungssignale & Schmerzzeichen",
      summary: "Erkenne Whale Eye, Züngeln, Einfrieren und frühe Schmerzzeichen – Pflichtwissen für Erwachsene und Kinder im Haushalt.",
      links: [["Körpersprache & Sicherheits-Quiz →", "/de/koerpersprache/"], ["Hunde-Lexikon A–Z", "/de/hunde-lexikon/"]],
    },
  },
  {
    id: "step-grow", num: 8, color: "#475569", timeEn: "5 min", timeDe: "5 Min.",
    en: {
      title: "Track puppy growth, daily calories, vitals & dog sports",
      summary: "Monitor puppy weight, learn normal resting TPR + WSAVA 1–9 body condition, and pick a joint-safe sport once your dog matures.",
      links: [["Vitals, BCS & Calorie Calculator →", "/calculators/vitals-calories/"], ["Puppy Weight Predictor", "/calculators/puppy-weight/"], ["10 Dog Sports & Breeds", "/sports/"]],
    },
    de: {
      title: "Begleite Wachstum, Kalorien, Vitalwerte & passenden Hundesport",
      summary: "Verfolge das Welpengewicht, kenne normale PAT-Werte & WSAVA-BCS 1–9 und entdecke passende Sportarten für euer Team.",
      links: [["Vitalwerte, BCS & Kalorien →", "/de/rechner/vitalwerte-kalorien/"], ["Welpen-Endgewicht-Rechner", "/de/rechner/welpengewicht/"], ["10 Hundesportarten", "/de/hundesport/"]],
    },
  },
];

const SHOWCASE_CARDS = [
  { tagEn: "Atlas", tagDe: "Atlas", urlEn: "/origins/", urlDe: "/de/herkunft/",
    en: ["World Dog Breed Atlas", `Interactive world map tracing all ${N} dog breeds by country of origin and breed group.`],
    de: ["Weltatlas der Hunderassen", `Interaktive Weltkarte zur Herkunft aller ${N} Hunderassen nach Land und Gruppe.`] },
  { tagEn: "Quiz", tagDe: "Quiz", urlEn: "/guess-the-breed/", urlDe: "/de/rasse-raten/",
    en: ["Guess the Dog Breed!", `Visual, silhouette & front-view recognition challenge across all ${N} drawings.`],
    de: ["Hunderasse raten!", `Bilder-, Schattenriss- und Frontansicht-Quiz mit allen ${N} Illustrationen.`] },
  { tagEn: "Tool", tagDe: "Rechner", urlEn: "/calculators/vitals-calories/", urlDe: "/de/rechner/vitalwerte-kalorien/",
    en: ["Vitals (TPR), BCS & Calories", "Normal resting vitals by size, WSAVA 1–9 body condition and daily RER/MER kcal."],
    de: ["Vitalwerte, BCS & Kalorien", "Normale PAT-Werte nach Größe, WSAVA-BCS 1–9 und täglicher Kalorienbedarf."] },
  { tagEn: "Safety", tagDe: "Sicherheit", urlEn: "/toxic-foods-plants/", urlDe: "/de/giftige-lebensmittel-pflanzen/",
    en: ["Toxic Foods & Plants (32)", "Searchable lookup of chocolate, grapes, xylitol, onions and toxic house/garden plants."],
    de: ["Giftige Lebensmittel & Pflanzen", "Durchsuchbare Datenbank zu Schokolade, Trauben, Xylit, Zwiebeln und Giftpflanzen."] },
  { tagEn: "Lab", tagDe: "Labor", urlEn: "/body-language/", urlDe: "/de/koerpersprache/",
    en: ["Body Language & Bite Safety", "5 ear/face postures, 14 calming signals, pain checklist and family safety quiz."],
    de: ["Körpersprache & Sicherheit", "5 Gesichtsstellungen, 14 Signale, Schmerz-Checkliste und Beißpräventions-Quiz."] },
  { tagEn: "Atlas", tagDe: "Atlas", urlEn: "/lineage/", urlDe: "/de/stammbaum/",
    en: ["Breed Genetic Family Tree", `All ${N} breeds mapped from the gray wolf across 9 genetic lineages.`],
    de: ["Stammbaum der Hunderassen", `Alle ${N} Rassen vom Wolf in 9 genetischen Hauptlinien mit Verwandtschafts-Inspektor.`] },
  { tagEn: "Lab", tagDe: "Labor", urlEn: "/coat-genetics/", urlDe: "/de/fellfarben-genetik/",
    en: ["Coat Colour Genetics Studio", "Mendelian puppy colour calculator (E, K, A, B, D, Merle) with Double-Merle alerts."],
    de: ["Fellfarben-Genetik & Merle", "Mendelscher Welpenfarben-Rechner (E, K, A, B, D, Merle) inkl. Doppel-Merle-Alarm."] },
  { tagEn: "Guide", tagDe: "Ratgeber", urlEn: "/genetics-health/", urlDe: "/de/erbkrankheiten/",
    en: ["Genetic Health & DNA Panels", "MDR1, DM, PRA, EIC, vWD1, IVDD, DCM and HD/ED linked to affected breeds."],
    de: ["Gentests & Erbkrankheiten", "MDR1, DM, PRA, EIC, vWD1, IVDD, DCM und HD/ED direkt mit Rassen verknüpft."] },
  { tagEn: "Guide", tagDe: "Ratgeber", urlEn: "/sports/", urlDe: "/de/hundesport/",
    en: ["10 Dog Sports & Best Breeds", "Agility, Mantrailing, Fast CAT, Canicross, Dock Diving, Flyball, Herding & Therapy."],
    de: ["10 Hundesportarten & Rassen", "Agility, Mantrailing, Coursing, Canicross, Dock Diving, Flyball, Hüten & Therapie."] },
  { tagEn: "Atlas", tagDe: "Atlas", urlEn: "/conservation/", urlDe: "/de/bedrohte-rassen/",
    en: ["Rare & Vulnerable Breeds", "24 rare native breeds on UK Kennel Club Vulnerable & German GEH Red Lists."],
    de: ["Seltene & bedrohte Rassen", "24 seltene Rassen von Kennel-Club-Schutzliste und deutscher GEH-Roter Liste."] },
  { tagEn: "Guide", tagDe: "Lexikon", urlEn: "/glossary/", urlDe: "/de/hunde-lexikon/",
    en: ["Bilingual Dog Glossary A–Z", "48 essential dog & cynology terms searchable in both English and German."],
    de: ["Hunde-Lexikon A–Z (DE ↔ EN)", "48 wichtige Fachbegriffe zu Körperbau, Genetik, Gesundheit und Verhalten."] },
  { tagEn: "Tool", tagDe: "Widget", urlEn: "/embed/", urlDe: "/de/einbetten/",
    en: ["Embeddable Size Widget", "Free responsive iframe builder for blogs, shelters and breeders—plus print view."],
    de: ["Größen-Widget einbetten", "Kostenloser iframe-Generator für Blogs, Tierheime und Züchter inkl. Druckansicht."] },
];

/** Homepage interactive encyclopedia showcase + beginner roadmap banner. */
function homeShowcase(de = false) {
  const startUrl = de ? "/de/einstieg/" : "/start-here/";
  const quizUrl = de ? "/de/rasse-raten/" : "/guess-the-breed/";
  const cards = SHOWCASE_CARDS.map((c) => {
    const [t, d] = de ? c.de : c.en;
    return `<a class="hub-card" href="${de ? c.urlDe : c.urlEn}">
      <span class="hub-tag">${esc(de ? c.tagDe : c.tagEn)}</span>
      <strong>${esc(t)}</strong>
      <span class="muted">${esc(d)}</span>
    </a>`;
  }).join("\n");

  return `<section class="start-banner" aria-label="${de ? "Einstieg für Ersthundehalter" : "Beginner dog owner roadmap"}">
  <div>
    <h2>${de ? "Neu beim Thema Hund? Folge unserem 8-Schritte-Plan" : "Getting your first dog? Follow our 8-step Beginner's Roadmap"}</h2>
    <p class="small muted" style="margin:0;">${de ? "Von Rassenwahl, Größenvergleich und Kosten bis Gift-Check, Körpersprache und Vitalwerten – mit Fortschritts-Checkliste." : "From breed matching, to-scale sizing and costs to toxic-food safety, body language and daily calories—with a progress checklist."}</p>
  </div>
  <div class="cta-row">
    <a class="btn-primary" href="${startUrl}">${de ? "8-Schritte-Plan starten →" : "Start the 8-step roadmap →"}</a>
    <a class="btn-ghost" href="${quizUrl}">${de ? "Rasse-Raten-Quiz spielen →" : "Play Guess the Breed →"}</a>
  </div>
</section>
<section class="card" aria-labelledby="hub-h">
  <div class="card-head">
    <h2 id="hub-h">${de ? "Entdecke alle interaktiven Hunde-Tools, Atlanten & Ratgeber" : "Explore the interactive dog encyclopedia & tools"}</h2>
    <a class="suggest-link" href="${de ? "/de/rechner/" : "/calculators/"}">${de ? "Alle Rechner →" : "All calculators →"}</a>
  </div>
  <div class="hub-grid">
${cards}
  </div>
</section>`;
}

function buildStartHere({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/einstieg/" : "/start-here/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Einstieg: 8-Schritte-Plan"]] : [["/", "Home"], [url, "Start here"]]);

    const cards = STEPS.map((s) => {
      const t = de ? s.de : s.en;
      return `<article class="rm-card" data-step-id="${s.id}" style="--rc:${s.color}">
        <div class="rm-head">
          <div class="rm-title-wrap">
            <span class="rm-num">${s.num}</span>
            <div>
              <h2>${esc(t.title)}</h2>
              <span class="small muted">~${esc(de ? s.timeDe : s.timeEn)}</span>
            </div>
          </div>
          <label class="rm-check"><input type="checkbox"><span>${de ? "Erledigt" : "Completed"}</span></label>
        </div>
        <p class="small muted" style="margin:8px 0 0;line-height:1.55;">${esc(t.summary)}</p>
        <div class="rm-links">
          ${t.links.map(([lbl, href]) => `<a href="${href}">${esc(lbl)}</a>`).join("")}
        </div>
      </article>`;
    }).join("\n");

    const faq = de ? [
      ["Wie lange dauert der 8-Schritte-Plan?", "Etwa 35 Minuten insgesamt – du kannst ihn schrittweise durchgehen; dein Fortschritt bleibt lokal in deinem Browser gespeichert."],
      ["Ist der Plan nur für Welpenkäufer oder auch für Tierheimhunde gedacht?", "Für beide! Besonders Schritt 2 (Größenvergleich), Schritt 6 (Gift-Check), Schritt 7 (Körpersprache) und Schritt 8 (Vitalwerte & Kalorien) helfen auch bei erwachsenen Tierschutzhunden sofort weiter."],
    ] : [
      ["How long does the 8-step roadmap take?", "About 35 minutes total—you can work through it at your own pace and your ticked steps stay saved privately in your browser."],
      ["Does this roadmap work for rescue dogs as well as puppies?", "Yes! Sizing, realistic budgets, toxic-food safety, body language and vitals/calorie checks apply directly to adult shelter and rescue dogs as well as puppies."],
    ];
    const fq = faqBlock(faq, de ? "Einstieg-Plan: häufige Fragen" : "Beginner roadmap: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Einstieg: Dein 8-Schritte-Plan für den ersten Hund" : "Start Here: First-Time Dog Owner's 8-Step Roadmap"}</h1>
  <p class="lede">${de
    ? "Alle wichtigen Rechner, Atlanten und Sicherheits-Ratgeber auf Dog Size Comparison in der sinnvollsten Reihenfolge – zum Abhaken vor und nach dem Einzug."
    : "Every essential tool, calculator and safety guide on Dog Size Comparison arranged in the order you actually need them—with a private browser checklist."}</p>
</header>

<div id="roadmap-tracker" class="rm-tracker"></div>
<div class="rm-list">${cards}</div>

${fq.html}`;

    const title = de
      ? "Einstieg für Ersthundehalter: 8-Schritte-Plan & Checkliste"
      : "Start Here: First-Time Dog Owner 8-Step Roadmap & Checklist";
    const description = de
      ? "In 8 klaren Schritten zum passenden Hund: Rassen-Quiz, Größenvergleich, Hundekosten, Hundebox, Gentests, Gift-Check, Körpersprache & Kalorienrechner."
      : "An 8-step interactive checklist for future and new dog owners covering breed matching, to-scale size, costs, crates, DNA tests, toxic foods, body language and daily calories.";

    const opts = {
      url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/start-here.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.85, "/start-here/");
    else emit(url, page(opts), 0.85);
  }
}

module.exports = buildStartHere;
module.exports.homeShowcase = homeShowcase;
