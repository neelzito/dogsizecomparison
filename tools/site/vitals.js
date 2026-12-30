/*
 * Interactive Dog Vital Signs (TPR), WSAVA Body Condition Score (1–9) &
 * Daily Calorie (RER/MER) + Water Estimator (/calculators/vitals-calories/ &
 * /de/rechner/vitalwerte-kalorien/).
 * Educational reference grounded in WSAVA Global Nutrition Guidelines and
 * AAHA / veterinary reference norms — never a substitute for veterinary care.
 */
const L = require("./lib");
const D = require("./de/lang");
const { BREEDS, esc, crumbs, page, faqBlock } = L;

const VITALS = [
  {
    en: { name: "Body temperature (rectal)", val: "38.0–39.2 °C (100.5–102.5 °F)", note: "Measured at rest with a digital rectal thermometer. Dogs naturally run warmer than humans.", alert: "Call a vet promptly below 37.2 °C (99 °F) or above 39.7 °C (103.5 °F) — emergency above 40.5 °C (105 °F)." },
    de: { name: "Körpertemperatur (rektal)", val: "38,0–39,2 °C (Welpen bis 39,5 °C)", note: "In Ruhe mit einem digitalen Fieberthermometer gemessen. Hunde haben eine höhere Normaltemperatur als Menschen.", alert: "Unter 37,2 °C oder über 39,7 °C tierärztlich abklären – ab 40,5 °C akuter Notfall (Hitzschlag/hohes Fieber)!" },
  },
  {
    en: { name: "Resting heart rate (pulse)", val: "60–100 bpm (large) · 100–140 bpm (toy/small)", note: "Smaller dogs naturally have faster resting heart rates than giant breeds; athletic dogs may sit near 50–60 bpm at deep rest. Puppies: 120–160 bpm.", alert: "Seek veterinary advice for persistent >160 bpm at rest, irregular pounding, weakness or fainting." },
    de: { name: "Ruhepuls (Herzfrequenz)", val: "60–100 / Min. (groß) · 100–140 / Min. (klein)", note: "Kleine Rassen schlagen von Natur aus schneller als Riesenrassen; trainierte Hunde liegen im Tiefschlaf teils bei 50–60 / Min. Welpen: 120–160 / Min.", alert: "Bei anhaltend >160 Schlägen/Min. in Ruhe, schwachem Puls oder Kollaps sofort zum Tierarzt." },
  },
  {
    en: { name: "Resting respiratory rate", val: "15–30 breaths / minute", note: "Count chest rises while sleeping or calmly resting (not panting after play or heat). One rise-and-fall = one breath.", alert: "Resting breathing persistently >35–40 / min, laboured belly breathing or open-mouth breathing at rest = urgent vet check." },
    de: { name: "Atemfrequenz in Ruhe", val: "15–30 Atemzüge / Minute", note: "Brustkorb-Hebungen im Schlaf oder in entspannter Ruhe zählen (nicht beim Hecheln nach Spiel oder Hitze).", alert: "Dauerhaft >35–40 Atemzüge/Min. im Schlaf, starke Bauchatmung oder Atemnot = Notfall!" },
  },
  {
    en: { name: "Gum colour & capillary refill (CRT)", val: "Salmon pink · moist · CRT < 2 sec", note: "Press gently on the gum above a canine tooth until it blanches, then release. Pink colour should return within 1–2 seconds (ignore natural dark pigment patches).", alert: "Pale/white, blue/grey, brick-red or yellow gums, or CRT >2.5 seconds = immediate emergency." },
    de: { name: "Schleimhäute & KFZ", val: "Rosa · feucht · KFZ < 2 Sek.", note: "Kurz auf das Zahnfleisch drücken, bis es blass wird, dann loslassen: Die rosa Farbe sollte in 1–2 Sekunden zurückkehren (natürliche dunkle Pigmentflecken ignorieren).", alert: "Blasse/weiße, bläuliche, gelbe oder ziegelrote Schleimhäute sowie KFZ >2,5 Sek. = sofortiger Notfall!" },
  },
  {
    en: { name: "Hydration & skin tent", val: "Snaps back immediately · gums slick", note: "Gently lift skin over the shoulder blades and release; well-hydrated skin rebounds right away and gums feel slick rather than tacky.", alert: "Dry/tacky gums, sunken eyes or skin staying tented alongside vomiting/diarrhoea needs veterinary fluids." },
    de: { name: "Flüssigkeitshaushalt (Hautfalte)", val: "Glättet sich sofort · feuchtes Maul", note: "Hautfalte im Nacken/Schulterbereich sanft anheben und loslassen: Bei guter Hydrierung legt sie sich sofort wieder an.", alert: "Klebriges Zahnfleisch oder stehende Hautfalte bei Durchfall/Erbrechen tierärztlich versorgen lassen." },
  },
  {
    en: { name: "Daily water intake (guideline)", val: "~50–70 ml per kg body weight", note: "Varies with dry kibble vs. wet food, ambient heat and exercise. A 20 kg dog typically drinks ~1.0–1.4 litres daily.", alert: "Sudden excessive thirst (polydipsia, >100 ml/kg/day) or refusing water for >24 hours warrants a vet check." },
    de: { name: "Trinkmenge (Richtwert)", val: "ca. 50–70 ml pro kg Körpergewicht", note: "Abhängig von Trocken- vs. Nassfutter, Hitze und Bewegung. Ein 20-kg-Hund trinkt typischerweise ca. 1,0–1,4 Liter pro Tag.", alert: "Plötzlich stark erhöhter Durst (>100 ml/kg/Tag) oder Trinkverweigerung >24 Std. tierärztlich abklären." },
  },
];

const BCS_SCORES = [
  { n: 1, band: "low", color: "#b91c1c", en: { short: "Emaciated", label: "1 — Emaciated", desc: "Ribs, lumbar vertebrae, pelvic bones and all bony prominences visible from a distance. No discernible body fat and obvious loss of muscle mass." }, de: { short: "Abgemagert", label: "1 — Stark abgemagert", desc: "Rippen, Lendenwirbel und Beckenknochen schon aus der Entfernung deutlich sichtbar. Kein tastbares Körperfett, deutlicher Muskelabbau." } },
  { n: 2, band: "low", color: "#c2410c", en: { short: "Very thin", label: "2 — Very thin", desc: "Ribs, lumbar vertebrae and pelvic bones easily visible. No palpable fat; minimal loss of muscle mass." }, de: { short: "Sehr dünn", label: "2 — Sehr dünn", desc: "Rippen, Wirbelsäule und Becken leicht sichtbar. Kein tastbares Fett, beginnender Muskelverlust." } },
  { n: 3, band: "low", color: "#d97706", en: { short: "Thin", label: "3 — Thin", desc: "Ribs easily palpated and may be visible with no palpable fat. Tops of lumbar vertebrae visible; waist and abdominal tuck very pronounced." }, de: { short: "Dünn", label: "3 — Dünn", desc: "Rippen sehr leicht tastbar und teils sichtbar ohne Fettauflage. Sehr ausgeprägte Taille und stark aufgezogener Bauch." } },
  { n: 4, band: "ideal", color: "#15803d", en: { short: "Ideal (lean)", label: "4 — Ideal (athletic / lean)", desc: "Ribs easily palpable with minimal fat covering (feels like the back of your hand). Waist easily noted from above; clear abdominal tuck. Ideal for sighthounds and athletic breeds." }, de: { short: "Ideal (schlank)", label: "4 — Ideal (athletisch / schlank)", desc: "Rippen leicht tastbar mit minimaler Fettschicht. Taille von oben deutlich sichtbar, Bauchlinie klar aufgezogen – ideal für Windhunde und sehr sportliche Rassen." } },
  { n: 5, band: "ideal", color: "#15803d", en: { short: "Ideal", label: "5 — Ideal body condition", desc: "Ribs palpable without excess fat covering (like fingers run gently over knuckles of a flat hand). Waist observed behind ribs from above; abdomen tucked up when viewed from the side." }, de: { short: "Idealgewicht", label: "5 — Idealgewicht (WSAVA-Ziel)", desc: "Rippen ohne Druck gut tastbar mit feiner Fettschicht. Taille von oben klar erkennbar, Bauchlinie von der Seite leicht aufgezogen." } },
  { n: 6, band: "high", color: "#ca8a04", en: { short: "Above ideal", label: "6 — Above ideal", desc: "Ribs palpable with slight excess fat covering. Waist is discernible from above but not prominent; abdominal tuck still apparent." }, de: { short: "Leicht erhöht", label: "6 — Leicht über Ideal", desc: "Rippen mit etwas Druck tastbar, leichte Fettauflage. Taille von oben noch erkennbar, aber wenig ausgeprägt." } },
  { n: 7, band: "high", color: "#c2621a", en: { short: "Heavy", label: "7 — Heavy / overweight", desc: "Ribs palpable with difficulty under heavy fat cover. Noticeable fat deposits over lumbar area and base of tail; waist absent or barely visible." }, de: { short: "Übergewichtig", label: "7 — Übergewichtig", desc: "Rippen nur schwer unter deutlicher Fettschicht tastbar. Fettpolster an Lende und Rutenansatz, Taille kaum noch sichtbar." } },
  { n: 8, band: "high", color: "#b91c1c", en: { short: "Obese", label: "8 — Obese", desc: "Ribs not palpable under very heavy fat cover (or only with significant pressure). Heavy fat deposits over lumbar area and tail base; no waist, obvious abdominal distension." }, de: { short: "Stark übergewichtig", label: "8 — Adipositas", desc: "Rippen kaum oder gar nicht mehr tastbar. Starke Fettpolster an Rücken, Brust und Rutenansatz; keine Taille, hängender Bauch." } },
  { n: 9, band: "high", color: "#7f1d1d", en: { short: "Severely obese", label: "9 — Severely obese", desc: "Massive fat deposits over thorax, spine, tail base, neck and limbs. Marked abdominal distension; elevated joint, breathing and metabolic disease risk." }, de: { short: "Schwere Adipositas", label: "9 — Schwere Adipositas", desc: "Massive Fettpolster über Brustkorb, Wirbelsäule, Hals, Rutenansatz und Gliedmaßen. Deutlich erhöhtes Risiko für Gelenk-, Herz- und Stoffwechselerkrankungen." } },
];

module.exports = function buildVitals({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/rechner/vitalwerte-kalorien/" : "/calculators/vitals-calories/";
    const calcHub = de ? "/de/rechner/" : "/calculators/";
    const cr = crumbs(de
      ? [["/de/", "Start"], [calcHub, "Rechner"], [url, "Vitalwerte, BCS & Kalorien"]]
      : [["/", "Home"], [calcHub, "Calculators"], [url, "Vitals, BCS & calories"]]);

    const breedOpts = (de ? D.sortDe(BREEDS) : BREEDS).map((b) => ({
      id: b.id,
      name: de ? D.n(b) : b.name,
      w: Math.round(b.wAvg * 10) / 10,
      size: b.size,
      url: de ? D.breedUrl(b) : b.url,
    }));

    const payload = {
      scores: BCS_SCORES.map((s) => ({ n: s.n, band: s.band, color: s.color, ...(de ? s.de : s.en) })),
      breeds: breedOpts,
    };

    const faq = de ? [
      ["Wie berechne ich den täglichen Kalorienbedarf meines Hundes?", "Tierärztliche Ernährungsleitlinien (WSAVA / NRC) nutzen zuerst den Ruheenergiebedarf RER = 70 × (Gewicht in kg)^0,75 und multiplizieren ihn mit einem Aktivitäts- bzw. Lebensphasen-Faktor (MER), z. B. ca. 1,6 für kastrierte erwachsene Hunde oder 1,8 für unkastrierte."],
      ["Was ist der ideale Body Condition Score (BCS) beim Hund?", "Auf der international etablierten WSAVA-Skala von 1 bis 9 gelten 4 bis 5 als ideal: Die Rippen sind ohne starken Druck gut tastbar, von oben zeigt sich eine klare Taille und von der Seite steigt die Bauchlinie leicht an."],
      ["Warum haben kleine Hunde einen höheren Ruhepuls als große?", "Kleine Säugetiere besitzen eine größere Körperoberfläche im Verhältnis zum Volumen und einen schnelleren Stoffwechsel. Ein Chihuahua liegt in Ruhe oft bei 100–140 Schlägen/Min., eine Deutsche Dogge eher bei 60–90 Schlägen/Min."],
    ] : [
      ["How are a dog's daily calories calculated?", "Veterinary nutrition guidelines (WSAVA / NRC) start with Resting Energy Requirement: RER = 70 × (weight in kg)^0.75, then multiply by a life-stage and activity factor (MER)—for example ~1.6× for a typical neutered adult or ~1.8× for an intact adult."],
      ["What is the ideal WSAVA Body Condition Score (BCS) for a dog?", "On the 9-point WSAVA scale, 4–5 is ideal: you should feel the ribs easily under a thin fat layer (without pressing hard), see a defined waist from above, and observe an upward abdominal tuck from the side."],
      ["Why do small dogs have a higher resting heart rate than giant dogs?", "Smaller dogs have a higher metabolic rate per kilogram of body weight, so a healthy resting Toy or Small breed often beats at 100–140 bpm compared with 60–100 bpm in a large or giant breed."],
    ];
    const fq = faqBlock(faq, de ? "Vitalwerte, BCS & Kalorien: häufige Fragen" : "Dog vitals, BCS & calories: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Hunde-Vitalwerte (PAT), WSAVA-BCS 1–9 & Kalorienrechner" : "Dog Vital Signs (TPR), WSAVA BCS 1–9 & Daily Calorie Calculator"}</h1>
  <p class="lede">${de
    ? "Normwerte für Temperatur, Puls, Atmung und Schleimhäute nach Hundegröße, die interaktive WSAVA-Body-Condition-Skala (1–9) und ein täglicher Kalorien- & Wasserbedarfsrechner (RER/MER)."
    : "Normal temperature, pulse, respiration and gum checks by dog size, an interactive WSAVA 1–9 Body Condition Score guide, and a daily calorie (RER/MER) & water intake calculator."}</p>
</header>

<section class="card">
  <h2>${de ? "Normale Vitalwerte eines gesunden Hundes in Ruhe" : "Normal resting vital signs in a healthy adult dog"}</h2>
  <p class="muted small" style="margin:0 0 12px;">${de
    ? "Übe das Messen einmal, wenn dein Hund entspannt und gesund ist, damit du seine persönlichen Ruhewerte kennst. Reine Orientierung – ersetzt niemals eine tierärztliche Untersuchung."
    : "Practise checking these when your dog is calm and healthy so you know their personal baseline. Educational reference only—always contact a vet if anything looks off."}</p>
  <div class="vital-grid">
    ${VITALS.map((v) => {
      const t = de ? v.de : v.en;
      return `<article class="vital-card">
        <h3>${esc(t.name)}</h3>
        <div class="vital-val">${esc(t.val)}</div>
        <p class="small muted" style="margin:6px 0 10px;">${esc(t.note)}</p>
        <div class="vital-alert">⚠ ${esc(t.alert)}</div>
      </article>`;
    }).join("")}
  </div>
</section>

<div id="vitals-studio"></div>

${fq.html}
<script>window.VITALS_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? "Hunde-Vitalwerte (PAT), WSAVA BCS 1–9 & Kalorienrechner"
      : "Dog Vital Signs (TPR), WSAVA BCS 1–9 & Daily Calorie Calculator";
    const description = de
      ? "Normwerte für Fieber, Puls und Atmung beim Hund, interaktive WSAVA Body-Condition-Score-Skala (1–9) und Kalorien- (RER/MER) & Wasserbedarfsrechner."
      : "Check normal dog temperature, pulse and breathing rates, explore the WSAVA 1–9 Body Condition Score scale, and calculate daily calories (RER/MER) and water intake.";

    const opts = {
      url, current: calcHub, title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/vitals-lab.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.85, "/calculators/vitals-calories/");
    else emit(url, page(opts), 0.85);
  }
};
