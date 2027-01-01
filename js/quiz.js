/* Behaviour-First Dog Breed Match Quiz & Editorial PDF Dossier (/breed-quiz/, /de/rassen-quiz/).
 * Scores all 274 breeds across 17 behaviour & lifestyle questions (or renders a Finder shortlist via #shortlist=a,b,c),
 * building a consultation-grade report with 6-axis SVG radar chart, to-scale lineup, Top 5 behaviour matrix,
 * health/welfare flags, personalised No-Go list, tailored breeder checklist, and A4 vector Print-to-PDF layout. */
(() => {
  const root = document.getElementById("quiz-app");
  if (!root || !window.BREED_ROWS || !window.BREED_TRAITS) return;

  const DE = document.documentElement.lang === "de" || location.pathname.startsWith("/de/");
  const I18N = window.I18N || {};
  const NAMES_DE = I18N.names || {};
  const SLUGS_DE = I18N.deSlugs || {};
  const META = window.BREED_META || {};

  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const avg = (r) => (r[0] + r[1]) / 2;
  const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
  const num = (v) => (DE ? String(v).replace(".", ",") : String(v));
  const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sizeOf = (w) => (w < 5 ? "toy" : w < 10 ? "small" : w < 25 ? "medium" : w < 45 ? "large" : "giant");
  const cabinOf = (b) => {
    const m0 = b.m.w[0], m1 = b.m.w[1], f0 = b.f.w[0], f1 = b.f.w[1];
    const m = m1 <= 6.5 ? "yes" : m0 <= 6.5 ? "some" : "no";
    const f = f1 <= 6.5 ? "yes" : f0 <= 6.5 ? "some" : "no";
    return m === "yes" && f === "yes" ? "yes" : m === "no" && f === "no" ? "no" : "some";
  };
  const crateFor = (b) => {
    const h = b.hAvg;
    if (h < 25) return DE ? "46 cm (18″)" : "18″ (46 cm)";
    if (h < 33) return DE ? "61 cm (24″)" : "24″ (61 cm)";
    if (h < 43) return DE ? "76 cm (30″)" : "30″ (76 cm)";
    if (h < 53) return DE ? "91 cm (36″)" : "36″ (91 cm)";
    if (h < 63) return DE ? "107 cm (42″)" : "42″ (107 cm)";
    if (h < 72) return DE ? "122 cm (48″)" : "48″ (122 cm)";
    return DE ? "137 cm (54″)" : "54″ (137 cm)";
  };

  const BREEDS = window.BREED_ROWS.map((r) => {
    const id = slug(r[0]);
    const tr = window.BREED_TRAITS[id] || [2, 2, 2, 2, 2, 2];
    const bh = (window.BREED_BEHAV && window.BREED_BEHAV[id]) || [2, 2, 2, 2, 2, 2];
    const mt = META[id] || { t: ["HD / ED", "Eye Exam"], f: [], s: ["mantrailing", "obedience"] };
    const m = { h: [r[4], r[5]], w: [r[8], r[9]] };
    const f = { h: [r[6], r[7]], w: [r[10], r[11]] };
    const hAvg = (avg(m.h) + avg(f.h)) / 2;
    const wAvg = (avg(m.w) + avg(f.w)) / 2;
    const lifeAvg = avg([r[12], r[13]]);
    const b = {
      id,
      name: (DE && NAMES_DE[id]) || r[0],
      group: r[1],
      type: r[3],
      m,
      f,
      life: [r[12], r[13]],
      ov: r[14] || null,
      hAvg,
      wAvg,
      lifeAvg,
      size: sizeOf(wAvg),
      traits: { energy: tr[0], shed: tr[1], groom: tr[2], kids: tr[3], novice: tr[4], apt: tr[5] },
      behav: { bark: bh[0], prey: bh[1], guard: bh[2], dogs: bh[3], train: bh[4], alone: bh[5] },
      meta: mt,
      url: DE ? `/de/rassen/${SLUGS_DE[id] || id}/` : `/breeds/${id}/`,
    };
    b.cabin = cabinOf(b);
    // 1 = fine, 2 = needs care, 3 = poor fit. Stairs: can the dog be carried, and is its back at risk?
    const longBack = (mt.f || []).includes("ivdd");
    b.stairs = wAvg >= 40 || (longBack && wAvg >= 15) ? 3 : wAvg >= 15 || longBack ? 2 : 1;
    b.heat = mt.h || 1;
    return b;
  });

  const BY_ID = Object.fromEntries(BREEDS.map((b) => [b.id, b]));

  // Curated pool of 30 high-popularity breeds used for the personalised "Think Twice / No-Go" reality check
  const POPULAR_POOL = [
    "belgian-malinois", "siberian-husky", "border-collie", "australian-shepherd", "french-bulldog",
    "bulldog-english", "pug", "cane-corso", "rottweiler", "german-shepherd-dog", "jack-russell-terrier",
    "beagle", "dachshund-standard", "chihuahua", "great-dane", "bernese-mountain-dog", "chow-chow",
    "akita-inu-japanese", "shiba-inu", "dalmatian", "vizsla", "weimaraner", "greyhound",
    "great-pyrenees", "saint-bernard", "samoyed", "pomeranian", "golden-retriever", "labrador-retriever",
    "standard-poodle",
  ].filter((id) => BY_ID[id]);

  const SPORT_NAMES = DE ? {
    agility: "Agility", mantrailing: "Mantrailing", fastcat: "Coursing / Sprint", canicross: "Canicross",
    obedience: "Obedience / Rally", "dock-diving": "Dock Diving", herding: "Hüten / Treibball",
    flyball: "Flyball", igp: "Gebrauchshund (IGP)", therapy: "Besuchs- & Therapiehund",
  } : {
    agility: "Agility", mantrailing: "Mantrailing", fastcat: "Coursing / Sprint", canicross: "Canicross",
    obedience: "Obedience / Rally", "dock-diving": "Dock Diving", herding: "Herding",
    flyball: "Flyball", igp: "Working (IGP)", therapy: "Therapy / Assistance",
  };

  const FLAG_INFO = DE ? {
    brachy: { lvl: "warn", label: "Kurzschnäuzigkeit / BOAS", note: "Atemwege, Hitzeempfindlichkeit und freie Nasenlöcher bei Zuchtlinien streng prüfen." },
    ivdd: { lvl: "mid", label: "Rücken- & Bandscheiben-Vorsorge", note: "Langer Rücken/kurze Beine: schlank halten, Rampen statt Sprünge und Brustgeschirr nutzen." },
    shortlife: { lvl: "warn", label: "Kürzere Lebenserwartung", note: "Typische Lebenserwartung unter 9,5 Jahren – nach Langlebigkeit und Herz-/Krebsvorsorge der Linien fragen." },
    bsl: { lvl: "warn", label: "Rasselisten / Haltungsauflagen prüfen", note: "In einzelnen Bundesländern, Kantonen oder Ländern gelten Listenhund-, Steuer- oder Maulkorbregeln." },
    merle: { lvl: "mid", label: "Merle-Genetik beachten", note: "Niemals zwei Merle-Eltern verpaaren (Taubheits-/Blindheitsrisiko durch Doppel-Merle)." },
    sighthound: { lvl: "mid", label: "Windhund-Besonderheiten", note: "Geringes Körperfett erfordert windhunderfahrene Narkosen; sicher eingezäunte Sprintflächen einplanen." },
  } : {
    brachy: { lvl: "warn", label: "Brachycephalic / BOAS watch", note: "Verify open nostrils & respiratory grading (BOAS); manage summer heat strictly and use a harness." },
    ivdd: { lvl: "mid", label: "Spine & IVDD watch", note: "Long back / short legs: keep lean (BCS 4–5), use furniture ramps, and walk on a harness." },
    shortlife: { lvl: "warn", label: "Shorter average lifespan", note: "Typical lifespan under 9.5 years — ask breeders openly about parent longevity, heart and cancer history." },
    bsl: { lvl: "warn", label: "Check local breed rules (BSL)", note: "Subject to breed legislation, insurance or landlord restrictions in some regions and airlines." },
    merle: { lvl: "mid", label: "Merle genetics watch", note: "Never buy from a Merle × Merle mating due to Double-Merle deafness and eye defects." },
    sighthound: { lvl: "mid", label: "Sighthound specifics", note: "Minimal body fat requires sighthound-aware anaesthesia; plan safe fenced sprint areas." },
  };

  const TEST_DESC = DE ? {
    "MDR1 / ABCB1": "MDR1-Gentest (Medikamentenunverträglichkeit vor Wurmkuren & Narkosen)",
    "DM": "DM-Gentest (Degenerative Myelopathie des Rückenmarks)",
    "EIC": "EIC-Gentest (Belastungsinduzierter Kollaps)",
    "PRA-prcd": "PRA-prcd-Gentest + jährliche DOK-/ECVO-Augenuntersuchung",
    "CEA": "CEA-Gentest (Collie Eye Anomaly)",
    "vWD1": "vWD1-Gentest (Von-Willebrand-Blutgerinnungsstörung)",
    "CDDY / IVDD": "Rücken-/Bandscheibenvorsorge (CDDY/IVDD-Status & schlanke Figur)",
    "DCM1 / DCM2": "Jährlicher Kardiologen-Herzultraschall & EKG (DCM-Vorsorge)",
    "HUU": "HUU-Gentest (Harnsäuresteine / purinarme Fütterung)",
    "HD / ED": "Offizielles FCI-/VDH-Hüft- & Ellbogen-Röntgen (HD/ED) beider Eltern",
    "M/M": "Merle-DNA-Nachweis (Ausschluss verbotener Doppel-Merle-Verpaarung)",
    "BOAS": "Atemwegs- & Belastungstest (BOAS-Prüfung, freie Nasenlöcher)",
    "BAER": "BAER-Hörtest bei Welpen (Ausschluss angeborener Taubheit)",
    "MVD Heart": "Kardiologischer Herzcheck beider Eltern (Mitralklappen-Vorsorge)",
    "GDV Bloat": "Aufklärung zu Magendrehung (GDV): 2 kleine Mahlzeiten & Ruhe nach dem Fressen",
    "Patella": "Tierärztliche Patellaluxations-Untersuchung (Kniescheiben) beider Eltern",
    "Dental": "Kiefer-/Zahnstatus prüfen & tägliches Zähneputzen einplanen",
    "Eye Exam": "Aktuelle augenärztliche Untersuchung (DOK/ECVO) beider Eltern",
  } : {
    "MDR1 / ABCB1": "MDR1 / ABCB1 DNA test (critical drug sensitivity before routine wormers & anaesthesia)",
    "DM": "Degenerative Myelopathy (DM) DNA clearance",
    "EIC": "Exercise-Induced Collapse (EIC) DNA clearance",
    "PRA-prcd": "PRA-prcd DNA clearance + annual veterinary ophthalmologist eye exam (CAER/ECVO)",
    "CEA": "Collie Eye Anomaly (CEA) DNA clearance",
    "vWD1": "Von Willebrand Disease (vWD1) clotting DNA test",
    "CDDY / IVDD": "Spine & disc health awareness (CDDY/IVDD status + lean weight management)",
    "DCM1 / DCM2": "Annual cardiologist echocardiogram & Holter screening for DCM",
    "HUU": "Hyperuricosuria (HUU) DNA test (urate stone prevention)",
    "HD / ED": "Official parent Hip & Elbow X-ray evaluations (OFA / PennHIP / FCI)",
    "M/M": "Merle DNA confirmation (verify no Merle × Merle mating)",
    "BOAS": "Respiratory / BOAS grading (Cambridge RFG) & open-nostril conformation",
    "BAER": "Puppy BAER hearing test (congenital deafness screening)",
    "MVD Heart": "Cardiologist heart auscultation / echo of both parents (Mitral Valve Disease)",
    "GDV Bloat": "Bloat (GDV) prevention plan (smaller meals, post-meal rest, discuss gastropexy)",
    "Patella": "Official patellar luxation (kneecap) exam on both parents",
    "Dental": "Jaw/bite check & daily tooth-brushing routine for small mouths",
    "Eye Exam": "Current veterinary ophthalmologist eye exam (CAER/ECVO) on both parents",
  };

  const T = DE ? {
    stepOf: (i, n) => `Frage ${i} von ${n}`,
    phases: { life: "Lebensstil", behav: "Verhalten", care: "Größe & Pflege" },
    back: "Zurück",
    next: "Weiter →",
    finish: "Kompatibilitäts-Report erstellen →",
    skip: "Egal / überspringen",
    multiHint: "Mehrfachauswahl möglich",
    mustToggle: "Muss-Kriterium (unpassende Rassen strikt ausschließen)",
    mustBarTitle: "K.-o.-Filter (Muss-Kriterien) live anpassen:",
    mustNone: "Keine Rasse erfüllt alle gewählten Muss-Kriterien gleichzeitig. Schalte oben einen K.-o.-Filter aus, um deine besten Alternativen zu sehen.",
    reportKicker: "DOG SIZE COMPARISON · PERSÖNLICHER KOMPATIBILITÄTS-REPORT",
    shortlistKicker: "DOG SIZE COMPARISON · PERSÖNLICHER VERGLEICHS-REPORT",
    reportTitle: "Dein Hunderassen-Dossier",
    shortlistTitle: "Dein Rassen-Vergleichsdossier",
    preparedFor: "Erstellt für:",
    namePh: "Optionaler Name (z. B. Familie Müller)",
    dateLabel: "Datum",
    dlPdf: "PDF-Report herunterladen",
    pdfHint: "Öffnet Drucken → Als PDF speichern (gestochen scharfes A4-Vektorlayout)",
    copyLink: "Report-Link kopieren",
    copied: "Link kopiert!",
    compareTop: "Top 3 im Größentool →",
    retake: "Quiz neu starten",
    takeQuiz: "17-Fragen-Quiz starten →",
    freeNote: "Als Nächstes kommt dein ganzes Ergebnis: kostenlos, ohne E-Mail.",
    quickTitle: "Dein Ergebnis auf einen Blick",
    quickBest: "Deine beste Übereinstimmung",
    quickSecond: "Ebenfalls kennenlernen",
    quickAvoid: "Beliebt, aber gut überlegen",
    quickMore: "Der ganze Report mit allen fünf Treffern steht direkt darunter.",
    readyTitle: "Bevor du dir einen Hund holst",
    readySub: "Diese Punkte gelten für jede Rasse und zählen nicht in die Übereinstimmung. Hake ab, was geklärt ist.",
    ready: [
      ["carer", "Jemand kümmert sich um den Hund, wenn ich krank oder verreist bin.", "Frag zwei Menschen in deiner Nähe, bevor der Hund einzieht, und lass sie ihn früh kennenlernen. Eine Hundepension kann die Reserve sein."],
      ["time", "Ich kann mir für die ersten Wochen Zeit nehmen.", "Ein Welpe muss alle paar Stunden raus und lernt das Alleinbleiben nur in kleinen Schritten. Plane Urlaub ein oder denk über einen erwachsenen Hund nach."],
      ["fence", "Es gibt einen sicher eingezäunten Platz zum Freilaufen.", "Ein eigener Garten ist kein Muss. Such einen eingezäunten Hundeplatz in der Nähe und nimm bis dahin eine Schleppleine."],
      ["car", "Der Hund kommt sicher zum Tierarzt und passt ins Auto.", "Miss den Kofferraum aus und vergleiche ihn mit der Boxengröße im Report. Ohne Auto: Prüf die Regeln im Nahverkehr und den Weg zur Praxis."],
      ["vet", "Eine unerwartete Tierarztrechnung wäre bezahlbar.", "Eine Operation kann mehrere Tausend Euro kosten. Hol vor dem Einzug Angebote für eine OP- oder Krankenversicherung ein oder leg monatlich etwas zurück."],
    ],
    resSub: (nPass, total, hasVeto) => hasVeto
      ? `${nPass} von ${total} Rassen erfüllen alle deine Muss-Kriterien – bewertet nach deinen Antworten zu Verhalten & Alltag.`
      : `Alle ${total} Rassen wurden nach deinen Antworten zu Verhalten & Alltag ausgewertet.`,
    shortSub: (n) => `Direktvergleich deiner ${n} ausgewählten Rassen aus dem Rassefinder – inklusive Verhalten, Gesundheit, Kosten & Checkliste.`,
    radarTitle: "Dein Alltagsprofil vs. Platz 1",
    radarYou: "Dein Profil",
    radarAxes: ["Aktivität", "Ruhe (wenig Bellen)", "Alleinbleiben", "Wenig Jagdtrieb", "Familie & Hunde", "Pflegeleicht"],
    scaleTitle: "Deine Top 3 maßstabsgetreu neben einem Menschen (175 cm)",
    matrixTitle: "Top-5-Verhaltens- & Alltagsmatrix im Direktvergleich",
    matrixSub: "Grün = passt genau zu deinem Profil · Gelb = machbarer Kompromiss · Rot = spürbarer Reibungspunkt.",
    deepTitle: "Detailprofile deiner Top 5 Treffer",
    whyFits: "Warum diese Rasse zu DEINEN Antworten passt",
    tradeoffLbl: "Ehrlicher Kompromiss",
    welfareLbl: "Gesundheit, Qualzucht- & Vorsorge-Check",
    welfareStd: "Standard-Vorsorge",
    welfareMid: "Gezielte Vorsorge beachten",
    welfareWarn: "Wichtige Gesundheits-/Auflagen-Hinweise",
    sportsLbl: "Passende Auslastung",
    nogoTitle: "Beliebte Rassen, die du kritisch prüfen solltest (No-Go-Liste)",
    nogoSub: "Diese sehr gefragten Rassen kollidieren am stärksten mit deinen Alltagsangaben – ehrliche Einordnung vor dem Kauf:",
    checkTitle: "Deine druckbare Züchter- & Tierheim-Checkliste",
    checkSub: "Speziell zusammengestellt für deine Top-Rassen – einfach abhaken oder ausdrucken und zum Kennenlernen mitnehmen.",
    checkHealthH: "1. Konkrete Gesundheits- & DNA-Nachweise erfragen",
    checkBehavH: "2. Wesen, Elterntiere & Aufzucht vor Ort prüfen",
    checkSetupH: "3. Praxis-Überblick & nächste Schritte",
    behavChecks: [
      "Muttertier (und idealerweise Vater) persönlich erleben: Wirkt sie gelassen, freundlich und nervenstark gegenüber Besuch?",
      "Aufzuchtumgebung prüfen: Wachsen die Welpen mitten im Familienalltag auf und kennen bereits Haushaltsgeräusche?",
      "Offen nach Schattenseiten fragen: Seriöse Züchter und Tierheime nennen typische Schwächen und lehnen unpassende Käufer auch ab.",
      "Bei Arbeits- oder Jagdrassen klären: Stammen die Eltern aus ruhigerer Familien-/Showlinie oder hochdrehender Arbeitslinie?",
      "Rücknahme-Klausel & Nachbetreuung: Bleibt der Züchter bzw. Verein lebenslang Ansprechpartner, falls sich Lebensumstände ändern?",
    ],
    setupCrate: "Empfohlene Boxengröße (Top 3)",
    setupCost: "Grobe monatliche Kosten-Spanne",
    setupYear1: "10-Jahres-Orientierung (laufend)",
    setupBsl: "Achtung Rasselisten: Mindestens eine deiner Top-Rassen unterliegt je nach Bundesland/Kanton Auflagen – unbedingt vor Anschaffung bei Gemeinde & Vermieter prüfen!",
    linksTitle: "Nützliche Werkzeuge für den nächsten Schritt",
    match: "Übereinstimmung",
    profile: "Vollprofil →",
    costLink: "Kostenrechner →",
    exMin: ["30–45 Min./Tag", "45–75 Min./Tag", "90+ Min./Tag"],
    person: "Mensch · 175 cm",
    years: "Jahre",
    sizeLabels: { toy: "Sehr klein (<5 kg)", small: "Klein (5–10 kg)", medium: "Mittel (10–25 kg)", large: "Groß (25–45 kg)", giant: "Riesig (45+ kg)" },
    qShort: { home: "Wohnung", kids: "Kinder", energy: "Aktivität", novice: "Erfahrung", alone: "Alleinbleiben", bark: "Wenig Bellen", prey: "Wenig Jagdtrieb", guard: "Schutztrieb", dogs: "Andere Hunde", train: "Trainierbarkeit", size: "Größe", cabin: "Kabine", stairs: "Treppen", heat: "Heiße Sommer", budget: "Budget", shed: "Haaren", groom: "Pflege" },
    mRows: {
      size: "Größe & Gewicht", life: "Lebenserwartung", energy: "Tägliche Bewegung", cost: "Kosten / Monat",
      cabin: "Flugkabine (≤8 kg)", bark: "Bellen", prey: "Jagd-/Hetztrieb", guard: "Wach-/Schutztrieb",
      dogs: "Mit Hunden", train: "Trainierbarkeit", alone: "Alleinbleiben", shed: "Haaren", groom: "Fellpflege", stairs: "Treppen ohne Aufzug", heat: "Hitze-Risiko",
    },
    lvl3: {
      bark: ["Ruhig", "Mittel", "Bellfreudig"],
      prey: ["Gering", "Mittel", "Stark"],
      guard: ["Offen", "Wachsam", "Stark"],
      dogs: ["Wählerisch", "Mittel", "Sehr sozial"],
      train: ["Eigenständig", "Gut", "Sehr leicht"],
      alone: ["Anhänglich", "Mittel", "Eigenständig"],
      shed: ["Wenig", "Mittel", "Stark"],
      groom: ["Einfach", "Mittel", "Aufwendig"],
      stairs: ["Unproblematisch", "Mit Vorsicht", "Ungünstig"],
      heat: ["Nicht erhöht", "Erhöht", "Hoch"],
      cabin: { yes: "Ja", some: "Teils", no: "Nein" },
    },
    printFoot: "dogsizecomparison.com/de/rassen-quiz/ · Kostenloser Rassen-Kompatibilitätsreport · Orientierungshilfe, ersetzt keine individuelle Beratung.",
  } : {
    stepOf: (i, n) => `Question ${i} of ${n}`,
    phases: { life: "Lifestyle", behav: "Behaviour", care: "Size & Care" },
    back: "Back",
    next: "Next →",
    finish: "Build My Compatibility Report →",
    skip: "No preference / skip",
    multiHint: "Select one or more",
    mustToggle: "Dealbreaker / must-have (strictly exclude breeds that don't fit)",
    mustBarTitle: "Toggle dealbreakers (hard vetoes) live:",
    mustNone: "No single breed passes all selected dealbreakers at once. Click any dealbreaker chip above to relax it and see your closest matches.",
    reportKicker: "DOG SIZE COMPARISON · PERSONAL BREED COMPATIBILITY REPORT",
    shortlistKicker: "DOG SIZE COMPARISON · CUSTOM COMPARISON REPORT",
    reportTitle: "Your Dog Breed Compatibility Dossier",
    shortlistTitle: "Your Shortlisted Breeds Comparison Dossier",
    preparedFor: "Prepared for:",
    namePh: "Optional name (e.g. Alex & Family)",
    dateLabel: "Date",
    dlPdf: "Download PDF Report",
    pdfHint: "Opens Print → Save as PDF (crisp multi-page A4 vector layout)",
    copyLink: "Copy Report Link",
    copied: "Link copied!",
    compareTop: "Compare Top 3 to Scale →",
    retake: "Retake Quiz",
    takeQuiz: "Take 17-Question Quiz →",
    freeNote: "Your full result comes next: free, no email.",
    quickTitle: "Your result at a glance",
    quickBest: "Your best match",
    quickSecond: "Also worth meeting",
    quickAvoid: "Popular, but think twice",
    quickMore: "The full report with all five matches is right below.",
    readyTitle: "Before you get a dog",
    readySub: "These points apply to every breed and don't count towards your match. Tick off what is sorted.",
    ready: [
      ["carer", "Someone can look after the dog if I'm ill or away.", "Ask two people nearby before the dog moves in, and let them get to know each other early. A boarding kennel can be the backup."],
      ["time", "I can take time for the first few weeks.", "A puppy needs to go out every few hours and learns to be alone only in small steps. Plan some leave, or consider an adult dog."],
      ["fence", "There is a securely fenced place to run off the lead.", "You don't need your own garden. Look for a fenced dog field nearby and use a long line until then."],
      ["car", "The dog can get to the vet safely and fits in the car.", "Measure the boot and compare it with the crate size in this report. No car? Check public transport rules and the route to the vet."],
      ["vet", "I could pay an unexpected vet bill.", "An operation can cost several thousand. Get insurance quotes before the dog moves in, or put some money aside every month."],
    ],
    resSub: (nPass, total, hasVeto) => hasVeto
      ? `${nPass} of ${total} breeds pass all your dealbreakers — ranked by your behaviour & lifestyle answers.`
      : `All ${total} breeds scored against your behaviour & lifestyle answers — free, instant, no sign-up.`,
    shortSub: (n) => `Head-to-head dossier of your ${n} shortlisted breeds from the Breed Finder — behaviour, welfare, costs & checklist.`,
    radarTitle: "Your Target Profile vs. #1 Match",
    radarYou: "Your Profile",
    radarAxes: ["Activity", "Quietness", "Alone Time", "Low Prey / Off-Leash", "Family & Dogs", "Easy Care"],
    scaleTitle: "Your Top 3 matches drawn to exact scale next to a 175 cm (5′9″) person",
    matrixTitle: "Top 5 Behaviour & Reality Comparison Matrix",
    matrixSub: "Green = strong fit for your answers · Amber = manageable trade-off · Red = clear daily friction point.",
    deepTitle: "Deep-Dive Profiles of Your Top 5 Matches",
    whyFits: "Why this fits YOUR answers",
    tradeoffLbl: "Honest trade-off",
    welfareLbl: "Health, Welfare & Conformation Watch",
    welfareStd: "Standard preventive checks",
    welfareMid: "Targeted screening advised",
    welfareWarn: "High-priority welfare / policy watch",
    sportsLbl: "Best-fit activities",
    nogoTitle: "Popular Breeds to Think Twice About (Your Personal No-Go List)",
    nogoSub: "These widely popular breeds clashed hardest with your real-world answers — honest reality checks before you fall for looks alone:",
    checkTitle: "Your Printable Breeder & Shelter Readiness Checklist",
    checkSub: "Auto-tailored to your shortlisted matches — check items off on screen or print and bring to meetings.",
    checkHealthH: "1. Specific Health & DNA Clearances to Request",
    checkBehavH: "2. Meeting the Parents & Behaviour Checks",
    checkSetupH: "3. Practical Readiness & Next Steps",
    behavChecks: [
      "Meet the mother (and father if possible) in person: is she calm, friendly, and confident around visitors?",
      "Inspect the raising environment: are puppies raised inside everyday home life with early sound & surface exposure?",
      "Ask openly about downsides: ethical breeders and rescues gladly share breed quirks and say 'no' to poor matches.",
      "Clarify show vs. working lines: in herding and sporting breeds, working lines carry dramatically higher daily drive.",
      "Lifetime support & return clause: will the breeder or rescue take the dog back at any age if circumstances change?",
    ],
    setupCrate: "Suggested crate sizes (Top 3)",
    setupCost: "Estimated monthly running cost",
    setupYear1: "Estimated 10-year ongoing budget",
    setupBsl: "Local legislation check: At least one matched breed faces breed-specific laws, landlord or airline limits in some areas — verify locally before committing!",
    linksTitle: "Helpful tools for your next step",
    match: "match",
    profile: "Full profile →",
    costLink: "Cost calculator →",
    exMin: ["30–45 min/day", "45–75 min/day", "90+ min/day"],
    person: "Person · 175 cm",
    years: "yrs",
    sizeLabels: { toy: "Toy (<5 kg)", small: "Small (5–10 kg)", medium: "Medium (10–25 kg)", large: "Large (25–45 kg)", giant: "Giant (45+ kg)" },
    qShort: { home: "Home", kids: "Kids", energy: "Activity", novice: "Experience", alone: "Alone time", bark: "Quietness", prey: "Low prey", guard: "Guarding", dogs: "Other dogs", train: "Trainability", size: "Size", cabin: "Cabin", stairs: "Stairs", heat: "Hot summers", budget: "Budget", shed: "Shedding", groom: "Grooming" },
    mRows: {
      size: "Size & Weight", life: "Lifespan", energy: "Daily Exercise", cost: "Est. Monthly Cost",
      cabin: "Airline Cabin (≤8 kg)", bark: "Barking", prey: "Prey / Chase Drive", guard: "Guarding",
      dogs: "With Other Dogs", train: "Trainability", alone: "Alone Time", shed: "Shedding", groom: "Grooming", stairs: "Stairs, No Lift", heat: "Heat Risk",
    },
    lvl3: {
      bark: ["Quiet", "Moderate", "Vocal"],
      prey: ["Low", "Moderate", "High"],
      guard: ["Open", "Watchful", "Protective"],
      dogs: ["Selective", "Moderate", "Social"],
      train: ["Independent", "Good", "Eager"],
      alone: ["Velcro", "Moderate", "Independent"],
      shed: ["Low", "Moderate", "Heavy"],
      groom: ["Easy", "Moderate", "High"],
      stairs: ["Fine", "With care", "Poor fit"],
      heat: ["Not raised", "Raised", "High"],
      cabin: { yes: "Yes", some: "Some", no: "No" },
    },
    printFoot: "dogsizecomparison.com/breed-quiz/ · Free Personal Breed Compatibility Report · General breed guidance; always meet individual dogs & consult professionals.",
  };

  const QUESTIONS = [
    {
      id: "home", phase: "life",
      q: DE ? "Wo wird dein Hund hauptsächlich leben?" : "Where will your dog spend most of its indoor time?",
      sub: DE ? "Wohnung oder Grundstück bestimmt, wie entspannt eine Rasse in deinen Alltag passt." : "Helps match breeds that stay settled and happy in your living space.",
      opts: [
        { v: "3", label: DE ? "Stadtwohnung oder Etagenwohnung" : "Apartment or city flat", desc: DE ? "Anpassungsfähige, drinnen ruhige Rassen bevorzugt" : "Favours adaptable, calm indoor dogs" },
        { v: "2", label: DE ? "Haus mit kleinem Garten" : "House with a small yard", desc: DE ? "Flexibel für die meisten kleinen bis großen Rassen" : "Works well for most small to large breeds" },
        { v: "1", label: DE ? "Haus mit großem Grundstück oder ländlich" : "Large garden or rural home", desc: DE ? "Auch große Hof-, Wach- und Laufhunde passen" : "Plenty of room for working, guardian, and giant breeds" },
      ],
    },
    {
      id: "stairs", phase: "life",
      q: DE ? "Wie kommst du mit dem Hund nach draußen?" : "How will you and the dog get outside?",
      sub: DE ? "Welpen, alte und kranke Hunde müssen auf der Treppe oft getragen werden. Hunde mit langem Rücken sollten Treppen möglichst meiden." : "Puppies, old dogs and ill dogs often have to be carried on stairs, and long-backed breeds should avoid them where possible.",
      opts: [
        { v: "1", label: DE ? "Mehrere Stockwerke ohne Aufzug" : "Several floors, no lift", desc: DE ? "Bevorzugt Hunde, die du notfalls tragen kannst" : "Favours dogs you could carry if you had to" },
        { v: "2", label: DE ? "Ein Stockwerk oder wenige Stufen" : "One floor or a few steps", desc: DE ? "Sehr schwere Hunde und lange Rücken zählen etwas weniger" : "Very heavy and long-backed dogs count a little less" },
        { v: "3", label: DE ? "Ebenerdig oder mit Aufzug" : "Ground level, or there is a lift", desc: DE ? "Treppen spielen keine Rolle" : "Stairs make no difference" },
      ],
    },
    {
      id: "kids", phase: "life",
      q: DE ? "Wer lebt noch in deinem Haushalt?" : "Who else shares your home?",
      sub: DE ? "Manche Rassen sind deutlich geduldiger mit Trubel, Besuch und kleinen Kindern." : "Some breeds are naturally gentler and sturdier around noise and kids.",
      opts: [
        { v: "3", label: DE ? "Familie mit jüngeren Kindern" : "Family with young children", desc: DE ? "Geduldige, robuste, sehr kinderfreundliche Rassen" : "Prioritises patient, sturdy, kid-friendly temperaments" },
        { v: "2", label: DE ? "Ältere Kinder oder gelegentlicher Besuch" : "Older kids or visiting family", desc: DE ? "Gute Verträglichkeit reicht aus" : "Friendly breeds with good general tolerance" },
        { v: "1", label: DE ? "Nur Erwachsene / ruhiger Haushalt" : "Adults only / quiet household", desc: DE ? "Öffnet auch sensiblere, zierliche oder eigenständige Rassen" : "Opens up quieter, delicate, or independent breeds" },
      ],
    },
    {
      id: "energy", phase: "life",
      q: DE ? "Wie aktiv sieht ein ganz normaler Wochentag bei dir aus?" : "How active is a normal weekday for you (be honest!)?",
      sub: DE ? "Ehrlichkeit lohnt sich: Unterforderte Arbeitshunde entwickeln schnell Stress und Probleme." : "Matching real daily energy is the #1 predictor of a peaceful home.",
      opts: [
        { v: "1", label: DE ? "Gemütlich – ca. 30–45 Min. Spaziergang & Kuschelzeit" : "Relaxed — 30–45 min walks & sofa time", desc: DE ? "Ruhige Begleiter ohne Leistungssport-Anspruch" : "Calm companions happy with easy neighbourhood strolls" },
        { v: "2", label: DE ? "Ausgewogen – ca. 45–75 Min. Bewegung & Spiel" : "Balanced — 45–75 min daily walks & games", desc: DE ? "Flotte Runden, Schnüffeln und Wochenend-Ausflüge" : "Brisk walks, sniffing, and weekend adventures" },
        { v: "3", label: DE ? "Sehr aktiv – 90+ Min. Wandern, Joggen oder Hundesport" : "Very active — 90+ min hiking, running, or dog sports", desc: DE ? "Ausdauernde Sport- und Arbeitspartner" : "High-stamina athletic & working partners" },
      ],
    },
    {
      id: "novice", phase: "life",
      q: DE ? "Wie viel praktische Hundeerfahrung bringst du mit?" : "How much hands-on dog experience do you have?",
      sub: DE ? "Manche Rassen verzeihen kleine Fehler leicht; andere testen Grenzen konsequent aus." : "Some breeds are forgiving; others immediately exploit inconsistent rules.",
      opts: [
        { v: "3", label: DE ? "Erster eigener Hund" : "First-time dog owner", desc: DE ? "Lernwillige, gutmütige, leichtführige Rassen bevorzugt" : "Eager-to-please, forgiving temperaments" },
        { v: "2", label: DE ? "Schon Erfahrung oder Hundeschule fest eingeplant" : "Had a dog before / planning structured classes", desc: DE ? "Mittlerer Erziehungsaufwand passt gut" : "Comfortable with steady training commitment" },
        { v: "1", label: DE ? "Sehr erfahren mit anspruchsvollen Rassen" : "Experienced with strong-willed / working dogs", desc: DE ? "Auch eigenständige, triebstarke oder schutzstarke Hunde" : "Confident with independent, high-drive, or guardian breeds" },
      ],
    },
    {
      id: "alone", phase: "life",
      q: DE ? "Wie oft muss der Hund stundenweise allein bleiben?" : "How much alone time will your dog face on typical days?",
      sub: DE ? "Sehr anhängliche „Klettenhunde“ leiden oft unter Trennungsstress; eigenständigere Rassen stecken Pausen leichter weg." : "Velcro breeds struggle with long solo stretches; independent breeds cope better (with gradual training).",
      opts: [
        { v: "1", label: DE ? "Fast nie allein (Homeoffice / Familie)" : "Rarely alone (work from home / family)", desc: DE ? "Auch stark menschenbezogene Rassen passen bestens" : "Even close-bonding velcro breeds thrive" },
        { v: "2", label: DE ? "Ein paar Stunden pro Tag (ca. 2–4 Std.)" : "A few hours a day (~2–4 hrs)", desc: DE ? "Ausgewogene Bindung bevorzugt" : "Prefers balanced independence" },
        { v: "3", label: DE ? "Regelmäßig halbtags allein (ca. 4–6 Std.)" : "Regular half-day stretches (~4–6 hrs)", desc: DE ? "Eigenständigere Rassen bekommen einen klaren Vorteil" : "Strongly favours more independent, low-anxiety breeds" },
      ],
    },
    {
      id: "heat", phase: "life",
      q: DE ? "Wie heiß wird es bei dir im Sommer?" : "How hot do your summers get?",
      sub: DE ? "Flache Schnauzen, dichtes Fell und hohes Gewicht erhöhen das Risiko für einen Hitzschlag." : "Flat faces, thick coats and heavy builds raise the risk of heatstroke.",
      opts: [
        { v: "1", label: DE ? "Oft über 30 °C oder eine aufgeheizte Wohnung" : "Often above 30 °C (86 °F), or a home that heats up", desc: DE ? "Rassen mit hohem Hitze-Risiko fallen deutlich zurück" : "Breeds with a high heat risk drop well down the list" },
        { v: "2", label: DE ? "Warm, mit einzelnen heißen Wochen" : "Warm, with a few hot weeks", desc: DE ? "Rassen mit hohem Hitze-Risiko zählen etwas weniger" : "Breeds with a high heat risk count a little less" },
        { v: "3", label: DE ? "Meist mild, und die Wohnung bleibt kühl" : "Mostly mild, and the home stays cool", desc: DE ? "Hitze spielt keine Rolle" : "Heat makes no difference" },
      ],
    },
    {
      id: "bark", phase: "behav",
      q: DE ? "Wie wichtig ist dir ein ruhiger Hund (wenig Bellen)?" : "How important is a quiet dog (low barking)?",
      sub: DE ? "Wach-, Hüte- und Laufhunde kommentieren gern lautstark – entscheidend bei nahen Nachbarn." : "Watchdogs, spitzes, and hounds are naturally vocal — crucial in flats or close suburbs.",
      opts: [
        { v: "1", label: DE ? "Möglichst leise / wenig Bellen" : "Quiet — low barking matters a lot", desc: DE ? "Z. B. Cavalier, Greyhound, Whippet, Boston Terrier" : "E.g. Cavalier, Greyhound, Whippet, Boston Terrier" },
        { v: "2", label: DE ? "Gelegentliches Melden an der Tür ist okay" : "Occasional alert barking is fine", desc: DE ? "Normales Mittelmaß der meisten Hunderassen" : "Typical average vocalness" },
        { v: "3", label: DE ? "Bellfreudige Rassen stören mich nicht" : "Vocal breeds don't bother me", desc: DE ? "Auch gesprächige Wach-, Hüte- oder Laufhunde" : "Open to vocal watchdogs, huskies, or scenthounds" },
      ],
    },
    {
      id: "prey", phase: "behav",
      q: DE ? "Wie wichtig sind entspannter Freilauf & Verträglichkeit mit Katzen/Kleintieren?" : "How important are relaxed off-leash walks & safety around cats/small pets?",
      sub: DE ? "Starker Jagd- und Hetztrieb (Wind-, Jagd-, Nordhunde) macht Freilauf im Wald oft dauerhaft unmöglich." : "Strong prey drive (sighthounds, scenthounds, huskies, terriers) makes off-leash recall tough around wildlife or cats.",
      opts: [
        { v: "1", label: DE ? "Sehr wichtig – möglichst geringer Jagdtrieb" : "Very important — low prey drive preferred", desc: DE ? "Für Katzenhaushalte oder entspannte Freilauf-Spaziergänge" : "Best for homes with cats/small pets or easier off-leash walks" },
        { v: "2", label: DE ? "Mittlerer Jagdtrieb ist mit Training okay" : "Moderate prey drive is manageable", desc: DE ? "Schleppleine im Wald und Rückruftraining sind eingeplant" : "Happy managing wildlife areas with recall training or long lines" },
        { v: "3", label: DE ? "Starker Jagd- oder Hetztrieb ist kein Problem" : "High hunting or chase drive is fine", desc: DE ? "Eingezäunte Flächen, Schleppleine oder Jagd-/Coursing-Sport" : "Comfortable using secure runs, leashes, or hunting/coursing outlets" },
      ],
    },
    {
      id: "guard", phase: "behav",
      q: DE ? "Wie soll dein Hund auf fremde Menschen & Besucher reagieren?" : "How should your dog react to strangers & house guests?",
      sub: DE ? "Manche Rassen begrüßen jeden wie einen alten Freund; echte Wächter prüfen Besucher ernsthaft." : "Some breeds greet everyone like a long-lost friend; true guardians stay reserved and protective.",
      opts: [
        { v: "1", label: DE ? "Offen & freundlich zu fast jedem" : "Friendly & open with almost everyone", desc: DE ? "Kaum Schutztrieb – ideal bei viel Besuch & Stadtleben" : "Low guarding — ideal for busy social homes and cafés" },
        { v: "2", label: DE ? "Aufmerksamer Melder, aber höflich nach Vorstellung" : "Alert watchdog, polite once introduced", desc: DE ? "Kündigt Besuch an, bleibt aber gut lenkbar" : "Announces arrivals without intense territorial sharpness" },
        { v: "3", label: DE ? "Ernsthafter Wach- & Schutztrieb erwünscht" : "Natural reserve & protective guardian instinct", desc: DE ? "Reserviert gegenüber Fremden – schützt Haus & Hof" : "Naturally aloof and protective of home and family" },
      ],
    },
    {
      id: "dogs", phase: "behav",
      q: DE ? "Wie wichtig ist unkomplizierter Kontakt zu anderen Hunden?" : "How important is easygoing sociability with other dogs?",
      sub: DE ? "Viele Urtyp-, Terrier- und Molosserrassen sind erwachsen gegenüber fremden Hunden wählerisch." : "Many primitive, terrier, and guardian breeds become selective with unfamiliar adult dogs.",
      opts: [
        { v: "3", label: DE ? "Sehr wichtig (Zweithund / Hundewiese / Freunde mit Hund)" : "Very important (multi-dog home / dog parks)", desc: DE ? "Bevorzugt ausgesprochen verträgliche, gesellige Rassen" : "Prioritises naturally social, pack-friendly breeds" },
        { v: "2", label: DE ? "Normale Verträglichkeit bei ruhigen Begegnungen reicht" : "Polite on walks / with familiar dogs is enough", desc: DE ? "Muss nicht jeden fremden Hund lieben" : "Doesn't need to be a dog-park socialite" },
        { v: "1", label: DE ? "Wählerische Einzelhunde sind völlig okay" : "Dog-selective solo companions are fine", desc: DE ? "Management an der Leine bei Hundebegegnungen ist okay" : "Happy managing calm leashed walks without dog parks" },
      ],
    },
    {
      id: "train", phase: "behav",
      q: DE ? "Welcher Typ „Mitarbeit“ im Training passt zu dir?" : "What kind of training personality clicks with you?",
      sub: DE ? "„Will to Please“ (Pudel, Retriever) vs. stolze Eigenständigkeit (Shiba, Windhund, Dackel)." : "Eager-to-please partners vs. proud, independent thinkers who ask 'what's in it for me?'",
      opts: [
        { v: "3", label: DE ? "Sehr kooperativ & leicht trainierbar („Will to Please“)" : "Eager to please & quick to train", desc: DE ? "Liebt gemeinsames Lernen, Tricks und zuverlässige Signale" : "Loves working closely with you and picking up cues fast" },
        { v: "2", label: DE ? "Gut motivierbar mit Geduld & Belohnung" : "Trainable with consistent rewards & patience", desc: DE ? "Normale Lernbereitschaft mit eigenem Köpfchen" : "Balanced biddability with a bit of personality" },
        { v: "1", label: DE ? "Eigenständiger Charakter / Dickkopf macht mir Spaß" : "Independent, cat-like or stubborn charm is fine", desc: DE ? "Kein Bedarf an perfektem Hundeplatz-Gehorsam" : "No need for crisp obedience-ring precision" },
      ],
    },
    {
      id: "size", phase: "care", multi: true,
      q: DE ? "Welche Hundegröße fühlt sich für dich richtig an?" : "What adult dog size feels right for you?",
      sub: DE ? "Wähle eine oder mehrere Größen – oder überspringe den Schritt für maximale Auswahl." : "Pick one or more sizes, or skip to consider every size class.",
      opts: [
        { v: "toy", label: DE ? "Sehr klein (< 5 kg)" : "Toy (< 5 kg / < 11 lb)", desc: DE ? "Handlich, z. B. Papillon, Havaneser" : "Lap-sized, e.g. Papillon, Havanese" },
        { v: "small", label: DE ? "Klein (5–10 kg)" : "Small (5–10 kg / 11–22 lb)", desc: DE ? "Kompakt, z. B. Cavalier, Boston Terrier" : "Portable, e.g. Cavalier, Boston Terrier" },
        { v: "medium", label: DE ? "Mittel (10–25 kg)" : "Medium (10–25 kg / 22–55 lb)", desc: DE ? "Allrounder, z. B. Whippet, Cocker Spaniel" : "All-rounder, e.g. Whippet, Cocker Spaniel" },
        { v: "large", label: DE ? "Groß (25–45 kg)" : "Large (25–45 kg / 55–99 lb)", desc: DE ? "Kräftig, z. B. Golden Retriever, Collie" : "Athletic, e.g. Golden Retriever, Collie" },
        { v: "giant", label: DE ? "Riesig (45+ kg)" : "Giant (45+ kg / 99+ lb)", desc: DE ? "Sanfte Riesen, z. B. Neufundländer, Dogge" : "Gentle giants, e.g. Newfoundland, Great Dane" },
      ],
    },
    {
      id: "cabin", phase: "care",
      q: DE ? "Soll der Hund in der Flugzeugkabine mitfliegen können?" : "Do you want a dog small enough to fly in the airplane cabin?",
      sub: DE ? "Viele Airlines begrenzen Hund + Tasche auf 8 kg (und verbieten kurzschnäuzige Rassen im Frachtraum)." : "Most airlines limit dog + carrier to ~8 kg (17.6 lb).",
      opts: [
        { v: "yes", label: DE ? "Ja, unbedingt kabinentauglich" : "Yes — must fit cabin limits", desc: DE ? "Erwachsen unter ca. 6,5 kg" : "Adult weight under ~6.5 kg (14.3 lb)" },
        { v: "some", label: DE ? "Praktisch, aber kein Muss" : "Nice to have, not a dealbreaker", desc: DE ? "Kleiner Bonus für leichte Rassen" : "Small boost for cabin-sized breeds" },
        { v: "any", label: DE ? "Nicht nötig" : "Not needed", desc: DE ? "Keine Gewichtseinschränkung fürs Fliegen" : "No airline cabin constraint" },
      ],
    },
    {
      id: "budget", phase: "care",
      q: DE ? "Wie viel kannst du jeden Monat für den Hund ausgeben?" : "How much can you spend on the dog each month?",
      sub: DE ? "Futter, Vorsorge, Versicherung, Pflege und Zubehör. Kaufpreis und große Tierarztrechnungen kommen dazu." : "Food, routine vet care, insurance, grooming and supplies. The purchase price and big vet bills come on top.",
      opts: [
        { v: "1", label: DE ? "Bis etwa 160 €" : "Up to about $175", desc: DE ? "Bevorzugt kleinere, pflegeleichte Rassen" : "Favours smaller, easy-care breeds" },
        { v: "2", label: DE ? "Etwa 160 bis 230 €" : "About $175 to $250", desc: DE ? "Passt zu den meisten kleinen bis großen Rassen" : "Covers most small to large breeds" },
        { v: "3", label: DE ? "Mehr, oder es kommt nicht darauf an" : "More, or it doesn't matter", desc: DE ? "Auch sehr große und pflegeintensive Rassen" : "Includes giant and high-maintenance breeds" },
      ],
    },
    {
      id: "shed", phase: "care",
      q: DE ? "Wie viel Hundehaar im Haushalt ist für dich okay?" : "How much shedding around the house is okay?",
      sub: DE ? "Wenig haarende Rassen verlieren kaum Haare, brauchen aber meist regelmäßige Schur." : "Low-shedding breeds leave less fur on clothes, though most need regular clipping.",
      opts: [
        { v: "1", label: DE ? "Möglichst wenig Haaren" : "As little shedding as possible", desc: DE ? "Z. B. Pudel, Bichon, Havaneser, Schnauzer" : "E.g. Poodles, Bichon, Havanese, Schnauzers" },
        { v: "2", label: DE ? "Moderates Haaren ist völlig okay" : "Moderate shedding is fine", desc: DE ? "Normales Bürsten und Staubsaugen stört nicht" : "Routine brushing and vacuuming is fine" },
        { v: "3", label: DE ? "Fell auf dem Sofa stört mich nicht" : "Hair on the sofa doesn't bother me", desc: DE ? "Auch Rassen mit starkem saisonalem Fellwechsel" : "Includes heavy seasonal double-coat shedders" },
      ],
    },
    {
      id: "groom", phase: "care",
      q: DE ? "Wie viel Zeit & Budget für Fellpflege sind realistisch?" : "How much grooming time & salon budget feels realistic?",
      sub: DE ? "Vom kurzen „Abwischen & fertig“-Fell bis zum Salontermin alle 6–8 Wochen." : "From quick wash-and-wear coats to salon trims every 6–8 weeks.",
      opts: [
        { v: "1", label: DE ? "Schnell & pflegeleicht" : "Quick & low-maintenance", desc: DE ? "Kurzes Fell, kaum Bürst- oder Salonaufwand" : "Short wash-and-wear coat" },
        { v: "2", label: DE ? "Wöchentliches Bürsten zu Hause ist okay" : "Weekly brushing at home", desc: DE ? "Normale Pflege ohne hohe Friseurkosten" : "Standard brushing without frequent salon trims" },
        { v: "3", label: DE ? "Intensives Bürsten / Hundefriseur ist okay" : "Frequent brushing or salon trims are fine", desc: DE ? "Auch Langhaar-, Locken- oder Trimmrassen" : "Open to curly, long, corded, or hand-stripped coats" },
      ],
    },
  ];

  const SIZE_ORDER = ["toy", "small", "medium", "large", "giant"];

  function costNumbers(b) {
    const kgVal = b.wAvg, t = b.traits, fx = DE ? 0.92 : 1.0;
    const food = (16 + 5.6 * Math.pow(kgVal, 0.75)) * fx;
    const sg = kgVal < 7 ? 0.8 : kgVal < 20 ? 1.0 : kgVal < 40 ? 1.25 : 1.5;
    const groom = (t.groom === 3 ? 64 * sg : t.groom === 2 ? 26 * sg : 10) * fx;
    const vet = (30 + 0.55 * Math.min(kgVal, 85)) * fx;
    const ins = (kgVal < 10 ? 34 : kgVal < 25 ? 44 : kgVal < 45 ? 58 : 78) * fx;
    const sup = (16 + 0.35 * Math.min(kgVal, 75)) * fx;
    const mid = food + groom + vet + ins + sup;
    const r5 = (v) => Math.round(v / 5) * 5;
    const lo = r5(mid * 0.85), hi = r5(mid * 1.15);
    const yrs = Math.min(10, Math.round(b.lifeAvg));
    const tenK = Math.round((mid * 12 * yrs) / 500) * 500;
    return {
      lo, hi, mid, yrs, tenK,
      moStr: DE ? `~${lo}–${hi} €/Mon.` : `~$${lo}–$${hi}/mo`,
      tenStr: DE ? `~${tenK.toLocaleString("de-DE")} € (${yrs} J.)` : `~$${tenK.toLocaleString("en-US")} (${yrs} yrs)`,
    };
  }

  // Same bands in both languages: costNumbers() converts dollars to euros, so undo that first.
  const budgetLevel = (b) => { const usd = costNumbers(b).mid / (DE ? 0.92 : 1); return usd <= 175 ? 1 : usd <= 250 ? 2 : 3; };
  const NEW_LIMITS = { stairs: (b) => b.stairs, heat: (b) => b.heat, budget: budgetLevel };
  // Answers that mean "makes no difference" are left out of scoring and the dealbreaker bar.
  const isNeutral = (id, v) => (id === "cabin" && v === "any") || (Boolean(NEW_LIMITS[id]) && v === "3");

  function mainTradeoff(b) {
    const t = b.traits, bh = b.behav, fl = b.meta.f || [];
    if (fl.includes("brachy")) {
      return DE ? "Kurze Schnauze: Hitzeempfindlich, mögliche Atemgeräusche – Zucht mit freien Atemwegen (BOAS) wählen." : "Short muzzle: heat-sensitive with BOAS breathing risk — prioritise open-nostril, health-tested lines.";
    }
    if (bh.guard === 3 && bh.bark === 3) {
      return DE ? "Wachsam und stimmstark – meldet Besuch deutlich und verteidigt das Revier." : "Vocal and protective — alerts loudly to visitors and guards home/yard.";
    }
    if (bh.prey === 3 && bh.train === 1) {
      return DE ? "Starker Jagd- & Hetztrieb bei eigenständigem Kopf – Freilauf bei Wild kaum sicher möglich." : "Strong prey drive & independent mind — unreliable off-leash around wildlife or cats.";
    }
    if (t.shed === 1 && t.groom === 3) {
      return DE ? "Haart kaum, braucht aber alle 6–8 Wochen den Hundefriseur & regelmäßiges Bürsten." : "Low shedding, but requires frequent brushing plus salon trims every 6–8 weeks.";
    }
    if (bh.alone === 1 && t.energy === 3) {
      return DE ? "Sehr menschenbezogen mit hohem Arbeitsdrang – leidet bei langen Alleinzeiten." : "Close-bonding, high-drive dog — struggles with long stretches alone.";
    }
    if (bh.dogs === 1) {
      return DE ? "Gegenüber fremden Hunden oft wählerisch – kein entspannter Hundewiesen-Typ." : "Often selective with unfamiliar dogs — skip chaotic off-leash dog parks.";
    }
    if (fl.includes("shortlife")) {
      return DE ? "Kürzere typische Lebenserwartung und höhere Futter- & Tierarztkosten." : "Shorter average lifespan alongside higher large/giant vet & food costs.";
    }
    if ((b.size === "toy" || b.size === "small") && t.energy === 3) {
      return DE ? "Kompakt, aber sehr energiegeladen – braucht 90+ Min. Bewegung & Kopfauslastung/Tag." : "Small frame, big engine — needs 90+ min/day of activity despite its size.";
    }
    if (t.shed === 3) {
      return DE ? "Dichtes Doppelfell mit kräftigem saisonalem Haarwechsel." : "Heavy double-coat shedding — expect frequent brushing and vacuuming.";
    }
    if (t.novice === 1) {
      return DE ? "Eigenständig oder arbeitsfreudig – belohnt erfahrene, absolut konsequente Führung." : "Independent or high-drive — rewards confident, consistent handling.";
    }
    if (t.groom === 3) {
      return DE ? "Aufwendige Fellpflege und regelmäßiges Durchbürsten bis auf die Haut nötig." : "High-maintenance coat needing frequent line-brushing or clipping.";
    }
    if (t.energy === 3) {
      return DE ? "Hoher täglicher Bewegungs- und Beschäftigungsbedarf (90+ Min./Tag)." : "Needs 90+ minutes of real daily exercise and mental engagement.";
    }
    if (b.size === "toy") {
      return DE ? "Zierlicher Knochenbau – Vorsicht bei Treppen, Sofasprüngen und ruppigem Spiel." : "Fine-boned tiny frame — protect from sofa leaps, rough play, and winter cold.";
    }
    return DE ? "Ausgewogener Allrounder – individuelles Training und Sozialisierung bleiben entscheidend." : "Balanced temperament, though consistent early training and enrichment still matter.";
  }

  function passesMust(b, ans) {
    const musts = Array.isArray(ans._must) ? ans._must : [];
    const t = b.traits, bh = b.behav;
    for (const id of musts) {
      const v = ans[id];
      if (!v || (Array.isArray(v) && !v.length)) continue;
      if (id === "size" && v.indexOf(b.size) < 0) return false;
      if (id === "kids" && t.kids < +v) return false;
      if (id === "energy" && t.energy !== +v) return false;
      if (id === "home" && t.apt < +v) return false;
      if (id === "novice" && t.novice < +v) return false;
      if (id === "shed" && t.shed > +v) return false;
      if (id === "groom" && t.groom > +v) return false;
      if (id === "bark" && bh.bark > +v) return false;
      if (id === "alone" && bh.alone < +v) return false;
      if (id === "prey" && bh.prey > +v) return false;
      if (id === "guard" && bh.guard !== +v) return false;
      if (id === "dogs" && bh.dogs < +v) return false;
      if (id === "train" && bh.train < +v) return false;
      if (NEW_LIMITS[id] && NEW_LIMITS[id](b) > +v) return false;
      if (id === "cabin") {
        if (v === "yes" && b.cabin !== "yes") return false;
        if (v === "some" && b.cabin === "no") return false;
      }
    }
    return true;
  }

  function scoreBreed(b, ans) {
    let pts = 0, maxPts = 0;
    const t = b.traits, bh = b.behav;

    // Behaviour & daily lifestyle (primary weight ~74%)
    if (ans.energy) { maxPts += 18; const d = Math.abs(t.energy - +ans.energy); pts += d === 0 ? 18 : d === 1 ? 8 : 0; }
    if (ans.kids)   { maxPts += 16; const tg = +ans.kids; pts += t.kids >= tg ? 16 : tg - t.kids === 1 ? 6 : 0; }
    if (ans.home)   { maxPts += 14; const tg = +ans.home; pts += t.apt >= tg ? 14 : tg - t.apt === 1 ? 5 : 0; }
    if (ans.alone)  { maxPts += 14; const tg = +ans.alone; pts += bh.alone >= tg ? 14 : tg - bh.alone === 1 ? 6 : 0; }
    if (ans.novice) { maxPts += 14; const tg = +ans.novice; pts += t.novice >= tg ? 14 : tg - t.novice === 1 ? 5 : 0; }
    if (ans.prey)   { maxPts += 12; const tg = +ans.prey; pts += bh.prey <= tg ? 12 : bh.prey - tg === 1 ? 4 : 0; }
    if (ans.bark)   { maxPts += 12; const tg = +ans.bark; pts += bh.bark <= tg ? 12 : bh.bark - tg === 1 ? 4 : 0; }
    if (ans.dogs)   { maxPts += 10; const tg = +ans.dogs; pts += bh.dogs >= tg ? 10 : tg - bh.dogs === 1 ? 4 : 0; }
    if (ans.train)  { maxPts += 10; const tg = +ans.train; pts += bh.train >= tg ? 10 : tg - bh.train === 1 ? 4 : 0; }
    if (ans.guard)  { maxPts += 10; const d = Math.abs(bh.guard - +ans.guard); pts += d === 0 ? 10 : d === 1 ? 5 : 0; }

    // Stairs, heat and budget: a limit, so only breeds above it lose points
    for (const [id, w] of [["stairs", 9], ["heat", 11], ["budget", 11]]) {
      if (!ans[id] || isNeutral(id, ans[id])) continue;
      maxPts += w;
      const over = NEW_LIMITS[id](b) - +ans[id];
      // Heatstroke can kill, so a high-risk breed in a hot home must not win on its other answers
      pts += over <= 0 ? w : over === 1 ? w * 0.4 : id === "heat" ? -30 : 0;
    }

    // Size & practical care (~26%)
    const sizes = Array.isArray(ans.size) ? ans.size : [];
    if (sizes.length) {
      maxPts += 16;
      if (sizes.indexOf(b.size) >= 0) pts += 16;
      else {
        const bi = SIZE_ORDER.indexOf(b.size);
        const minDist = Math.min(...sizes.map((s) => Math.abs(SIZE_ORDER.indexOf(s) - bi)));
        pts += minDist === 1 ? 7 : 0;
      }
    }
    if (ans.shed)  { maxPts += 9; const tg = +ans.shed; pts += t.shed <= tg ? 9 : t.shed - tg === 1 ? 3 : 0; }
    if (ans.groom) { maxPts += 8; const tg = +ans.groom; pts += t.groom <= tg ? 8 : t.groom - tg === 1 ? 3 : 0; }
    if (ans.cabin === "yes") { maxPts += 12; pts += b.cabin === "yes" ? 12 : b.cabin === "some" ? 4 : -18; }
    else if (ans.cabin === "some") { maxPts += 4; pts += b.cabin === "yes" ? 4 : b.cabin === "some" ? 2 : 0; }

    const basePct = maxPts ? (pts / maxPts) * 100 : 82;
    const tie = (b.lifeAvg - 10) * 0.1;
    const pct = Math.max(18, Math.min(99, Math.round(basePct + tie)));
    return { b, pct, raw: basePct + tie };
  }

  function computeArchetype(ans) {
    const e = +(ans.energy || 2), h = +(ans.home || 2), k = +(ans.kids || 2), n = +(ans.novice || 2);
    const b = +(ans.bark || 2), g = +(ans.guard || 1), t = +(ans.train || 2);
    if (e === 3 && t >= 2 && n <= 2) {
      return DE
        ? { title: "Aktiver Sport- & Outdoor-Partner", desc: "Du suchst einen ausdauernden, lernfreudigen Hund für lange Touren oder Hundesport – mit echter körperlicher und geistiger Zusammenarbeit im Alltag." }
        : { title: "Active Outdoor & Dog-Sport Partner", desc: "You want an athletic, engaged teammate built for 90+ minute adventures, trails, or dog sports — with genuine daily mental partnership." };
    }
    if (k === 3 && g === 1) {
      return DE
        ? { title: "Herzlicher Familien-Allrounder", desc: "Geduld mit Kindern, Offenheit gegenüber Besuch und ein verlässliches, gut lenkbares Wesen stehen bei dir klar vor Status-Optik." }
        : { title: "Warm Family All-Rounder", desc: "Patience with children, easygoing hospitality around guests, and a forgiving, dependable temperament sit at the heart of your ideal match." };
    }
    if (h === 3 && (b === 1 || e === 1)) {
      return DE
        ? { title: "Ruhiger Stadt- & Wohnungsbegleiter", desc: "Ein entspannter, leiser und anpassungsfähiger Hund, der sich im Wohnzimmer wohlfühlt und deinen urbanen Alltag gelassen begleitet." }
        : { title: "Calm City & Apartment Companion", desc: "You thrive with a quiet, adaptable indoor companion that settles effortlessly in a flat and handles neighbourhood walks without drama." };
    }
    if (g === 3 && n <= 2) {
      return DE
        ? { title: "Souveräner Wächter- & Charakter-Typ", desc: "Du schätzt wachsame, eigenständige Persönlichkeiten mit natürlicher Distanz zu Fremden und bringst Konsequenz für klare Führung mit." }
        : { title: "Confident Guardian & Character Handler", desc: "You appreciate dignified, protective breeds with natural reserve toward strangers and bring calm, consistent leadership." };
    }
    if (n === 3) {
      return DE
        ? { title: "Einsteigerfreundlicher Lebensbegleiter", desc: "Als Ersthalter profitierst du besonders von kooperativen, ausgeglichenen Rassen, die freundlich lernen und kleine Trainingsfehler verzeihen." }
        : { title: "First-Time Friendly Companion Seeker", desc: "As a first-time owner, you'll shine with upbeat, forgiving, eager-to-learn breeds that make everyday training genuinely enjoyable." };
    }
    return DE
      ? { title: "Ausgeglichener Alltags-Entdecker", desc: "Du suchst einen vielseitigen, stabilen Partner, der tägliche Spaziergänge genauso genießt wie entspannte Stunden zu Hause." }
      : { title: "Balanced Everyday Explorer", desc: "You're looking for a versatile, emotionally steady companion equally happy on brisk daily outings and relaxed evenings at home." };
  }

  function userVector(ans) {
    const e = +(ans.energy || 2);
    const q = 4 - +(ans.bark || 2);
    const al = +(ans.alone || 2);
    const pr = 4 - +(ans.prey || 2);
    const soc = (+(ans.kids || 2) + +(ans.dogs || 2)) / 2;
    const care = (8 - +(ans.shed || 2) - +(ans.groom || 2)) / 2;
    return [e, q, al, pr, soc, care].map((v) => Math.max(25, Math.min(100, Math.round((v / 3) * 100))));
  }

  function breedVector(b) {
    const t = b.traits, bh = b.behav;
    const e = t.energy;
    const q = 4 - bh.bark;
    const al = bh.alone;
    const pr = 4 - bh.prey;
    const soc = (t.kids + bh.dogs) / 2;
    const care = (8 - t.shed - t.groom) / 2;
    return [e, q, al, pr, soc, care].map((v) => Math.max(25, Math.min(100, Math.round((v / 3) * 100))));
  }

  function renderRadarSvg(ans, topBreed, isShortlist) {
    const cx = 195, cy = 148, R = 94;
    const axes = T.radarAxes;
    const bVec = breedVector(topBreed);
    const uVec = isShortlist ? null : userVector(ans);
    const pt = (i, pct) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 6;
      const r = (pct / 100) * R;
      return [round(cx + Math.cos(a) * r, 1), round(cy + Math.sin(a) * r, 1)];
    };
    const poly = (vec) => vec.map((v, i) => pt(i, v).join(",")).join(" ");

    let rings = "";
    [33, 66, 100].forEach((p) => {
      const pts = axes.map((_, i) => pt(i, p).join(",")).join(" ");
      rings += `<polygon points="${pts}" fill="none" stroke="#d8d1c5" stroke-width="${p === 100 ? 1.2 : 0.8}" />`;
    });
    let spokes = "", lbls = "";
    axes.forEach((lbl, i) => {
      const [x2, y2] = pt(i, 100);
      spokes += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#e2dcd2" stroke-width="0.9" />`;
      const [lx, ly] = pt(i, 124);
      const anchor = Math.abs(lx - cx) < 12 ? "middle" : lx > cx ? "start" : "end";
      lbls += `<text x="${lx}" y="${round(ly + 3, 1)}" text-anchor="${anchor}" class="dr-axis-lbl">${esc(lbl)}</text>`;
    });

    const userPoly = uVec
      ? `<polygon points="${poly(uVec)}" fill="rgba(194,86,43,0.14)" stroke="#c2562b" stroke-width="2" stroke-dasharray="5 3" />`
      : "";
    const breedPoly = `<polygon points="${poly(bVec)}" fill="rgba(45,122,77,0.22)" stroke="#2d7a4d" stroke-width="2.2" />`
      + bVec.map((v, i) => { const [x, y] = pt(i, v); return `<circle cx="${x}" cy="${y}" r="3.2" fill="#2d7a4d" />`; }).join("");

    return `
      <div class="dr-radar-wrap">
        <svg viewBox="0 0 390 296" role="img" aria-label="${esc(T.radarTitle)}" class="dr-radar-svg">
          ${rings}${spokes}${breedPoly}${userPoly}${lbls}
        </svg>
        <div class="dr-radar-leg">
          <span class="dr-leg-item"><i class="dr-sw dr-sw-breed"></i>#1 ${esc(topBreed.name)}</span>
          ${uVec ? `<span class="dr-leg-item"><i class="dr-sw dr-sw-you"></i>${esc(T.radarYou)}</span>` : ""}
        </div>
      </div>`;
  }

  function renderScaleSvg(top3) {
    if (!window.DogRenderer || !window.DOG_IMAGES || !top3.length) return "";
    const COLORS = ["#2d7a4d", "#2f6db5", "#c2562b"];
    const objs = [{ kind: "human", shape: window.DogRenderer.human(), hCm: 175 }];
    top3.forEach((item, i) => {
      const b = item.b;
      const im = window.DOG_IMAGES[b.id];
      const shape = im
        ? { img: `/img/dogs/web/${b.id}.webp?v=2`, minX: 0, maxX: im[0] / im[1], maxY: 1 / im[1] }
        : window.DogRenderer.build(b.type, b.ov);
      objs.push({ kind: "dog", b, hCm: b.hAvg, color: COLORS[i], shape, label: `${i + 1}. ${b.name}`, sub: `${Math.round(b.hAvg)} cm · ${round(b.wAvg, b.wAvg < 10 ? 1 : 0)} kg` });
    });

    const width = 760, height = 310, padL = 44, padR = 44, padT = 24, padB = 46;
    const maxTop = Math.max(...objs.map((o) => o.shape.maxY * o.hCm), 30);
    const maxH = Math.max(...objs.map((o) => o.hCm));
    const gap = Math.max(10, maxH * 0.22);
    let wCm = 0;
    objs.forEach((o, i) => { o.wCm = (o.shape.maxX - o.shape.minX) * o.hCm; o.gap = i ? gap : 0; wCm += o.wCm + o.gap; });
    const k = Math.min((width - padL - padR) / wCm, (height - padT - padB) / (maxTop * 1.05));
    const groundY = Math.min(height, Math.ceil(maxTop * 1.05 * k + padT + padB)) - padB;
    let x = padL + Math.max(0, (width - padL - padR - wCm * k) / 2);

    const niceStep = (r, t) => { const raw = r / t, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p; };
    const visCm = (groundY - padT + 10) / k;
    const stepCm = niceStep(visCm, 5), stepIn = niceStep(visCm / 2.54, 5);
    let grid = "";
    for (let v = 0; v <= visCm; v += stepCm) {
      const y = groundY - v * k;
      if (v > 0) grid += `<line class="sc-grid" x1="${padL - 4}" x2="${width - padR + 4}" y1="${y}" y2="${y}"/>`;
      grid += `<text class="sc-axis" x="${padL - 8}" y="${y + 4}" text-anchor="end">${num(round(v, 1))}</text>`;
    }
    for (let v = stepIn; !DE && v <= visCm / 2.54; v += stepIn) {
      const y = groundY - v * 2.54 * k;
      grid += `<text class="sc-axis" x="${width - padR + 8}" y="${y + 4}">${round(v, 1)}</text>`;
    }
    grid += `<text class="sc-axis" x="${padL - 8}" y="${padT - 8}" text-anchor="end">cm</text>${DE ? "" : `<text class="sc-axis" x="${width - padR + 8}" y="${padT - 8}">in</text>`}`;

    let body = "", labels = "";
    const slots = [];
    for (const o of objs) {
      x += o.gap * k;
      const s = o.hCm * k, ox = x - o.shape.minX * s, cx = x + (o.wCm * k) / 2;
      if (o.kind === "human") {
        body += `<g class="sc-human" transform="translate(${round(ox, 2)} ${groundY}) scale(${round(s, 3)} ${round(-s, 3)})">${o.shape.markup}</g>`;
        labels += `<text class="sc-sub" x="${round(cx, 1)}" y="${groundY + 18}" text-anchor="middle">${T.person}</text>`;
        slots.push({ x: cx, w: 96, row: 0 });
      } else {
        const iw = o.shape.maxX * s, ih = o.shape.maxY * s;
        if (o.shape.img) body += `<image href="${o.shape.img}" x="${round(ox, 2)}" y="${round(groundY - ih, 2)}" width="${round(iw, 2)}" height="${round(ih, 2)}" preserveAspectRatio="none"/>`;
        else body += `<g style="color:${o.color}" transform="translate(${round(ox, 2)} ${groundY}) scale(${round(s, 3)} ${round(-s, 3)})">${o.shape.markup}</g>`;
        body += `<line class="sc-key" x1="${round(ox + iw * 0.12, 1)}" x2="${round(ox + iw * 0.88, 1)}" y1="${groundY + 3}" y2="${groundY + 3}" stroke="${o.color}"/>`;
        const estW = Math.max(o.label.length * 7 + 12, 76);
        const lx = Math.min(Math.max(cx, estW / 2 + 2), width - estW / 2 - 2);
        let row = 0;
        while (slots.some((sl) => sl.row === row && Math.abs(sl.x - lx) < (sl.w + estW) / 2 + 4)) row++;
        slots.push({ x: lx, w: estW, row });
        const ly = groundY + 18 + row * 30;
        labels += `<text class="sc-name" x="${round(lx, 1)}" y="${ly}" text-anchor="middle">${esc(o.label)}</text>`;
        labels += `<text class="sc-sub" x="${round(lx, 1)}" y="${ly + 13}" text-anchor="middle">${esc(o.sub)}</text>`;
      }
      x += o.wCm * k;
    }
    const rows = Math.max(1, ...slots.map((s) => s.row + 1));
    const total = groundY + 16 + rows * 30;
    return `<figure class="scene"><svg viewBox="0 0 ${width} ${total}" role="img" aria-label="${esc(T.scaleTitle)}">${grid}<line class="sc-ground" x1="${padL - 4}" x2="${width - padR + 4}" y1="${groundY}" y2="${groundY}"/>${body}${labels}</svg></figure>`;
  }

  function fitClass(kind, val, ans) {
    if (!ans || !Object.keys(ans).length) return "dot-neu";
    if (kind === "energy" && ans.energy) { const d = Math.abs(val - +ans.energy); return d === 0 ? "dot-good" : d === 1 ? "dot-mid" : "dot-warn"; }
    if (kind === "bark" && ans.bark) return val <= +ans.bark ? "dot-good" : val - +ans.bark === 1 ? "dot-mid" : "dot-warn";
    if (kind === "prey" && ans.prey) return val <= +ans.prey ? "dot-good" : val - +ans.prey === 1 ? "dot-mid" : "dot-warn";
    if (kind === "guard" && ans.guard) { const d = Math.abs(val - +ans.guard); return d === 0 ? "dot-good" : d === 1 ? "dot-mid" : "dot-warn"; }
    if (kind === "dogs" && ans.dogs) return val >= +ans.dogs ? "dot-good" : +ans.dogs - val === 1 ? "dot-mid" : "dot-warn";
    if (kind === "train" && ans.train) return val >= +ans.train ? "dot-good" : +ans.train - val === 1 ? "dot-mid" : "dot-warn";
    if (kind === "alone" && ans.alone) return val >= +ans.alone ? "dot-good" : +ans.alone - val === 1 ? "dot-mid" : "dot-warn";
    if (kind === "shed" && ans.shed) return val <= +ans.shed ? "dot-good" : val - +ans.shed === 1 ? "dot-mid" : "dot-warn";
    if (kind === "groom" && ans.groom) return val <= +ans.groom ? "dot-good" : val - +ans.groom === 1 ? "dot-mid" : "dot-warn";
    if (kind === "cabin" && ans.cabin === "yes") return val === "yes" ? "dot-good" : val === "some" ? "dot-mid" : "dot-warn";
    if (NEW_LIMITS[kind] && ans[kind] && !isNeutral(kind, ans[kind])) return val <= +ans[kind] ? "dot-good" : val - +ans[kind] === 1 ? "dot-mid" : "dot-warn";
    return "dot-neu";
  }

  function personalisedReasons(b, ans) {
    const t = b.traits, bh = b.behav;
    const out = [];
    if (ans.energy && t.energy === +ans.energy) {
      out.push(DE ? `Passt genau zu deinem Aktivitätslevel (${T.exMin[t.energy - 1]})` : `Matches your daily activity pace (${T.exMin[t.energy - 1]})`);
    }
    if (ans.home === "3" && t.apt === 3) {
      out.push(DE ? "Ruhiges, anpassungsfähiges Wesen für deine Wohnung" : "Calm, adaptable indoor temperament suited to apartment living");
    }
    if (ans.stairs === "1" && b.stairs === 1) {
      out.push(DE ? `Mit Ø ${num(round(b.wAvg, b.wAvg < 10 ? 1 : 0))} kg im Treppenhaus notfalls noch zu tragen` : `At ~${round(b.wAvg, b.wAvg < 10 ? 1 : 0)} kg, still light enough to carry upstairs if needed`);
    }
    if (ans.heat === "1" && b.heat === 1) {
      out.push(DE ? "Kein erhöhtes Hitze-Risiko durch flache Schnauze, dichtes Fell oder sehr hohes Gewicht" : "No raised heat risk from a flat face, thick coat or very heavy build");
    }
    if (ans.budget && !isNeutral("budget", ans.budget) && budgetLevel(b) <= +ans.budget) {
      out.push(DE ? `Laufende Kosten passen zu deinem Budget (${costNumbers(b).moStr})` : `Running costs fit your budget (${costNumbers(b).moStr})`);
    }
    if (ans.kids === "3" && t.kids === 3) {
      out.push(DE ? "Sehr geduldig & freundlich für deinen Familienhaushalt mit Kindern" : "Patient, family-friendly temperament for a home with young kids");
    }
    if (ans.novice === "3" && t.novice === 3) {
      out.push(DE ? "Kooperativ & fehlerverzeihend – ideal für den ersten eigenen Hund" : "Forgiving and eager to learn — ideal for a first-time owner");
    }
    if (ans.bark === "1" && bh.bark === 1) {
      out.push(DE ? "Angenehm ruhig mit geringer Bellneigung" : "Naturally quiet with minimal nuisance barking");
    }
    if (ans.prey === "1" && bh.prey === 1) {
      out.push(DE ? "Geringer Jagdtrieb – deutlich entspannter im Freilauf & mit Kleintieren" : "Low prey drive — much easier off-leash and around household pets");
    }
    if (ans.alone === "3" && bh.alone === 3) {
      out.push(DE ? "Eigenständigeres Wesen – steckt halbtags Alleinbleiben leichter weg" : "More independent nature — copes better with regular alone time");
    }
    if (ans.dogs === "3" && bh.dogs === 3) {
      out.push(DE ? "Sehr verträglich mit anderen Hunden" : "Naturally social and easygoing with other dogs");
    }
    if (ans.train === "3" && bh.train === 3) {
      out.push(DE ? "Hoher „Will to Please“ – lernt neue Signale blitzschnell" : "High willingness to please — picks up training quickly");
    }
    if (ans.guard === "1" && bh.guard === 1) {
      out.push(DE ? "Offen & freundlich gegenüber Gästen statt scharfem Schutztrieb" : "Warm and welcoming toward visitors with minimal guarding edge");
    } else if (ans.guard === "3" && bh.guard === 3) {
      out.push(DE ? "Natürlicher Schutz- & Wachinstinkt wie gewünscht" : "Matches your preference for a naturally watchful, protective guardian");
    }
    if (ans.shed === "1" && t.shed === 1) {
      out.push(DE ? "Haart kaum – deutlich weniger Hundehaare auf Möbeln & Kleidung" : "Very low shedding — far less hair around the house");
    }
    if (ans.cabin === "yes" && b.cabin === "yes") {
      out.push(DE ? "Erfüllt die typische 8-kg-Kabinen-Grenze vieler Airlines" : "Fits standard ~8 kg (17.6 lb) airline cabin weight limits");
    }
    // Fallbacks (especially in shortlist mode)
    if (out.length < 3) {
      if (t.kids === 3 && !out.some((x) => /kind|kid/i.test(x))) out.push(DE ? "Ausgesprochen kinderlieb und familienfreundlich" : "Great reputation with families and children");
      if (t.novice === 3 && !out.some((x) => /erst|first/i.test(x))) out.push(DE ? "Sehr gut für engagierte Ersthalter geeignet" : "Approachable for dedicated first-time owners");
      if (t.shed === 1 && !out.some((x) => /haar|shed/i.test(x))) out.push(DE ? "Haart nur sehr wenig" : "Very low shedding coat");
      if (t.groom === 1 && !out.some((x) => /pfleg|groom/i.test(x))) out.push(DE ? "Pflegeleichtes Fell ohne häufige Salonbesuche" : "Low-maintenance, wash-and-wear coat");
      if (bh.train === 3 && !out.some((x) => /lern|train/i.test(x))) out.push(DE ? "Sehr lernfreudig und kooperativ" : "Quick, enthusiastic learner");
      if (bh.bark === 1 && !out.some((x) => /bell|quiet/i.test(x))) out.push(DE ? "Ruhiges, kaum kläffendes Wesen" : "Quiet indoor companion");
    }
    return out.slice(0, 4);
  }

  function clashReasons(b, ans) {
    const t = b.traits, bh = b.behav, fl = b.meta.f || [];
    const reasons = [];
    if (ans.energy === "1" && t.energy === 3) {
      reasons.push(DE ? "Braucht 90+ Min. echte Auslastung/Tag – kollidiert mit deinem gemütlichen Alltag" : "Demands 90+ min/day of serious exercise — clashes sharply with your relaxed routine");
    }
    if (ans.novice === "3" && t.novice === 1) {
      reasons.push(DE ? "Anspruchsvolle Rasse für erfahrene Hände – überfordert Ersthalter schnell" : "High-demand breed best for experienced handlers — tough match for a first dog");
    }
    if (ans.home === "3" && t.apt === 1) {
      reasons.push(DE ? "Für Wohnungshaltung schlecht geeignet (Raum-, Bewegungs- oder Revieranspruch)" : "Poor fit for apartment living due to size, territory, or indoor energy");
    }
    if (ans.bark === "1" && bh.bark === 3) {
      reasons.push(DE ? "Ausgesprochen bellfreudig – Reibungspunkt bei deinem Wunsch nach Ruhe" : "Very vocal / frequent barker — conflicts with your quiet-dog priority");
    }
    if (ans.prey === "1" && bh.prey === 3) {
      reasons.push(DE ? "Sehr starker Jagd- & Hetztrieb – Risiko für Kleintiere und kaum entspannter Freilauf" : "Intense prey/chase drive — unreliable off-leash and risky around cats/small pets");
    }
    if (ans.kids === "3" && t.kids === 1) {
      reasons.push(DE ? "Wenig tolerant gegenüber hektischem Kindertrubel" : "Low tolerance for noisy, boisterous young children");
    }
    const hotClash = ans.heat === "1" && b.heat === 3;
    if (hotClash) {
      reasons.unshift(DE ? "Hohes Hitzschlag-Risiko – schwierig bei deinen heißen Sommern" : "High heatstroke risk — a hard match for your hot summers");
    }
    if (ans.stairs === "1" && b.stairs === 3) {
      reasons.push(DE ? `Mit Ø ${num(round(b.wAvg, 0))} kg im Treppenhaus kaum zu tragen, wenn er krank oder alt ist` : `At ~${round(b.wAvg, 0)} kg, very hard to carry upstairs when old or ill`);
    }
    if (ans.budget === "1" && budgetLevel(b) === 3) {
      reasons.push(DE ? `Laufende Kosten von ${costNumbers(b).moStr} liegen klar über deinem Budget` : `Running costs of ${costNumbers(b).moStr} are well above your budget`);
    }
    if (ans.guard === "1" && bh.guard === 3) {
      reasons.push(DE ? "Starker Schutz- & Territorialtrieb statt offenem Jedermann-Hund" : "Strong guarding & stranger wariness rather than an open extrovert");
    }
    if (ans.dogs === "3" && bh.dogs === 1) {
      reasons.push(DE ? "Häufig wählerisch bis unverträglich mit fremden Hunden" : "Frequently selective or intolerant with unfamiliar dogs");
    }
    if (ans.alone === "3" && bh.alone === 1) {
      reasons.push(DE ? "Starker „Klettenhund“ – leidet stark bei regelmäßigem Alleinsein" : "Intense velcro dog — prone to separation distress when left alone regularly");
    }
    if (ans.shed === "1" && t.shed === 3) {
      reasons.push(DE ? "Haart extrem stark trotz deines Wunsches nach wenig Hundehaaren" : "Heavy seasonal shedder despite your low-shedding preference");
    }
    if (ans.groom === "1" && t.groom === 3) {
      reasons.push(DE ? "Hoher Bürst- & Salonaufwand statt pflegeleichtem Fell" : "Heavy grooming/clipping commitment vs. your low-maintenance preference");
    }
    if (ans.cabin === "yes" && b.cabin === "no") {
      reasons.push(DE ? `Mit Ø ${num(round(b.wAvg, 0))} kg viel zu schwer für die Flugzeugkabine` : `At ~${round(b.wAvg, 0)} kg, far too heavy for airline cabin travel`);
    }
    if (fl.includes("brachy") && !hotClash && reasons.length < 3) {
      reasons.push(DE ? "Kurzschnäuzigkeit (BOAS) birgt Hitze- & Atemwegsrisiken" : "Brachycephalic airway/heat risks require careful health scrutiny");
    }
    return reasons.slice(0, 3);
  }

  function welfareSummary(b) {
    const fl = b.meta.f || [];
    const hasWarn = fl.some((k) => FLAG_INFO[k] && FLAG_INFO[k].lvl === "warn");
    const hasMid = fl.length > 0;
    const status = hasWarn ? { cls: "wf-warn", label: T.welfareWarn } : hasMid ? { cls: "wf-mid", label: T.welfareMid } : { cls: "wf-good", label: T.welfareStd };
    return { status, flags: fl.map((k) => FLAG_INFO[k]).filter(Boolean), tests: b.meta.t || [] };
  }

  let step = 0;
  let answers = {};
  let showingResults = false;
  let shortlistIds = [];
  let userName = "";

  function loadHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    const sl = h.get("shortlist");
    if (sl) {
      const valid = sl.split(",").filter((id) => BY_ID[id]).slice(0, 5);
      if (valid.length) {
        shortlistIds = valid;
        showingResults = true;
        userName = h.get("name") || "";
        return;
      }
    }
    const raw = h.get("a");
    if (!raw) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(raw));
      if (parsed && typeof parsed === "object") {
        answers = parsed;
        shortlistIds = [];
        showingResults = true;
        userName = h.get("name") || "";
      }
    } catch (_) {}
  }

  function saveHash() {
    const p = new URLSearchParams();
    if (shortlistIds.length) p.set("shortlist", shortlistIds.join(","));
    else p.set("a", encodeURIComponent(JSON.stringify(answers)));
    if (userName.trim()) p.set("name", userName.trim());
    history.replaceState(null, "", `${location.pathname}#${p.toString()}`);
  }

  function finish() {
    showingResults = true;
    saveHash();
    render();
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
  }

  function render() {
    if (showingResults) return renderResults();
    const q = QUESTIONS[step];
    const pctDone = Math.round(((step + 1) / QUESTIONS.length) * 100);
    const cur = answers[q.id];
    const hasAnswer = q.multi ? Array.isArray(cur) && cur.length > 0 : Boolean(cur);
    const isMust = Array.isArray(answers._must) && answers._must.indexOf(q.id) >= 0;

    root.innerHTML = `
      <div class="card quiz-card">
        <div class="quiz-top">
          <div class="quiz-top-l">
            <span class="quiz-phase">${T.phases[q.phase]}</span>
            <span class="quiz-step">${T.stepOf(step + 1, QUESTIONS.length)}</span>
          </div>
          ${q.multi ? `<span class="quiz-hint">${T.multiHint}</span>` : ""}
        </div>
        <div class="quiz-prog" role="progressbar" aria-valuenow="${pctDone}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pctDone}%"></span></div>
        <h2 class="quiz-q">${q.q}</h2>
        <p class="quiz-sub">${q.sub}</p>
        <label class="quiz-must"><input type="checkbox" id="q-must" ${isMust ? "checked" : ""}><span>${T.mustToggle}</span></label>
        <div class="quiz-opts">
          ${q.opts.map((o) => {
            const on = q.multi ? Array.isArray(cur) && cur.indexOf(o.v) >= 0 : cur === o.v;
            return `<button type="button" class="quiz-opt" data-val="${o.v}" aria-pressed="${on}">
              <span class="quiz-opt-title">${o.label}</span>
              <span class="quiz-opt-desc">${o.desc}</span>
            </button>`;
          }).join("")}
        </div>
        <div class="quiz-nav">
          <button type="button" class="btn-ghost" id="q-back" ${step === 0 ? "disabled" : ""}>${T.back}</button>
          <div class="quiz-nav-r">
            <button type="button" class="btn-link" id="q-skip">${T.skip}</button>
            <button type="button" class="btn" id="q-next">${step === QUESTIONS.length - 1 ? T.finish : T.next}</button>
          </div>
        </div>
        ${step === QUESTIONS.length - 1 ? `<p class="quiz-free">${T.freeNote}</p>` : ""}
      </div>`;

    document.getElementById("q-must").addEventListener("change", (e) => {
      const list = Array.isArray(answers._must) ? answers._must.slice() : [];
      const idx = list.indexOf(q.id);
      if (e.target.checked && idx < 0) list.push(q.id);
      else if (!e.target.checked && idx >= 0) list.splice(idx, 1);
      if (list.length) answers._must = list;
      else delete answers._must;
    });

    root.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.val;
        if (q.multi) {
          const list = Array.isArray(answers[q.id]) ? answers[q.id].slice() : [];
          const idx = list.indexOf(val);
          if (idx >= 0) list.splice(idx, 1);
          else list.push(val);
          answers[q.id] = list;
          render();
        } else {
          answers[q.id] = val;
          if (step < QUESTIONS.length - 1) { step++; render(); }
          else finish();
        }
      });
    });

    document.getElementById("q-back").addEventListener("click", () => { if (step > 0) { step--; render(); } });
    document.getElementById("q-skip").addEventListener("click", () => {
      delete answers[q.id];
      if (Array.isArray(answers._must)) {
        answers._must = answers._must.filter((x) => x !== q.id);
        if (!answers._must.length) delete answers._must;
      }
      if (step < QUESTIONS.length - 1) { step++; render(); }
      else finish();
    });
    document.getElementById("q-next").addEventListener("click", () => {
      if (!hasAnswer && !q.multi) delete answers[q.id];
      if (step < QUESTIONS.length - 1) { step++; render(); }
      else finish();
    });
  }

  function renderResults() {
    const isShortlist = shortlistIds.length > 0;
    const activeMusts = isShortlist ? [] : (Array.isArray(answers._must) ? answers._must.filter((id) => {
      const v = answers[id];
      return v && (!Array.isArray(v) || v.length > 0);
    }) : []);

    let scored, eligible;
    if (isShortlist) {
      eligible = shortlistIds.map((id) => BY_ID[id]).filter(Boolean);
      scored = eligible.map((b) => ({ b, pct: null, raw: 100 }));
    } else {
      eligible = activeMusts.length ? BREEDS.filter((b) => passesMust(b, answers)) : BREEDS;
      scored = eligible.map((b) => scoreBreed(b, answers)).sort((a, b) => b.raw - a.raw);
    }

    const top5 = scored.slice(0, 5);
    const top3 = scored.slice(0, 3);
    const topIds = new Set(scored.slice(0, 8).map((x) => x.b.id));
    const cmpHref = (DE ? "/de/#b=" : "/#b=") + top3.map((x) => `${x.b.id}:m`).join(",");
    const costBase = DE ? "/de/rechner/hundekosten/" : "/calculators/dog-cost/";
    const sportBase = DE ? "/de/hundesport/" : "/sports/";
    const todayStr = new Date().toLocaleDateString(DE ? "de-DE" : "en-GB", { year: "numeric", month: "short", day: "numeric" });

    // No-Go popular breeds (only in quiz mode when user answered at least 2 questions)
    const answeredIds = QUESTIONS.map((q) => q.id).filter((id) => {
      const v = answers[id];
      return v && (!Array.isArray(v) || v.length > 0) && !isNeutral(id, v);
    });

    const noGoList = (!isShortlist && answeredIds.length >= 2)
      ? POPULAR_POOL
          .filter((id) => !topIds.has(id))
          .map((id) => scoreBreed(BY_ID[id], answers))
          .sort((a, b) => a.raw - b.raw)
          .filter((x) => clashReasons(x.b, answers).length > 0)
          .slice(0, 4)
      : [];

    // Aggregate health tests across Top 3-5 for tailored breeder checklist
    const testMap = new Map();
    top5.forEach((item) => {
      (item.b.meta.t || []).forEach((code) => {
        if (!testMap.has(code)) testMap.set(code, []);
        testMap.get(code).push(item.b.name);
      });
    });
    const hasAnyBsl = top5.some((item) => (item.b.meta.f || []).includes("bsl"));
    const costsTop3 = top3.map((x) => costNumbers(x.b));
    const minMo = costsTop3.length ? Math.min(...costsTop3.map((c) => c.lo)) : 0;
    const maxMo = costsTop3.length ? Math.max(...costsTop3.map((c) => c.hi)) : 0;
    const minTen = costsTop3.length ? Math.min(...costsTop3.map((c) => c.tenK)) : 0;
    const maxTen = costsTop3.length ? Math.max(...costsTop3.map((c) => c.tenK)) : 0;
    const arch = computeArchetype(answers);

    const mustBarHtml = (!isShortlist && answeredIds.length) ? `<div class="quiz-must-bar no-print">
      <span class="muted small">${T.mustBarTitle}</span>
      <div class="quiz-must-chips">${answeredIds.map((id) => {
        const on = activeMusts.indexOf(id) >= 0;
        return `<button type="button" class="qmust-chip" data-toggle-must="${id}" aria-pressed="${on}">${on ? "✓ " : "+ "}${T.qShort[id]}</button>`;
      }).join("")}</div>
    </div>` : "";

    // Matrix builder
    const renderMatrix = () => {
      if (!top5.length) return "";
      const cell = (val, cls = "dot-neu") => `<td><span class="dr-mcell"><i class="dr-dot ${cls}"></i><span>${esc(val)}</span></span></td>`;
      const rows = [
        [T.mRows.size, top5.map((x) => `<td>${esc(T.sizeLabels[x.b.size].split(" (")[0])}<br><span class="muted small">${Math.round(x.b.hAvg)} cm · ${num(round(x.b.wAvg, x.b.wAvg < 10 ? 1 : 0))} kg</span></td>`)],
        [T.mRows.life, top5.map((x) => `<td>${x.b.life[0]}–${x.b.life[1]} ${T.years}</td>`)],
        [T.mRows.energy, top5.map((x) => cell(T.exMin[x.b.traits.energy - 1], fitClass("energy", x.b.traits.energy, answers)))],
        [T.mRows.cost, top5.map((x) => cell(costNumbers(x.b).moStr, fitClass("budget", budgetLevel(x.b), answers)))],
        [T.mRows.cabin, top5.map((x) => cell(T.lvl3.cabin[x.b.cabin], fitClass("cabin", x.b.cabin, answers)))],
        [T.mRows.bark, top5.map((x) => cell(T.lvl3.bark[x.b.behav.bark - 1], fitClass("bark", x.b.behav.bark, answers)))],
        [T.mRows.prey, top5.map((x) => cell(T.lvl3.prey[x.b.behav.prey - 1], fitClass("prey", x.b.behav.prey, answers)))],
        [T.mRows.guard, top5.map((x) => cell(T.lvl3.guard[x.b.behav.guard - 1], fitClass("guard", x.b.behav.guard, answers)))],
        [T.mRows.dogs, top5.map((x) => cell(T.lvl3.dogs[x.b.behav.dogs - 1], fitClass("dogs", x.b.behav.dogs, answers)))],
        [T.mRows.train, top5.map((x) => cell(T.lvl3.train[x.b.behav.train - 1], fitClass("train", x.b.behav.train, answers)))],
        [T.mRows.alone, top5.map((x) => cell(T.lvl3.alone[x.b.behav.alone - 1], fitClass("alone", x.b.behav.alone, answers)))],
        [T.mRows.shed, top5.map((x) => cell(T.lvl3.shed[x.b.traits.shed - 1], fitClass("shed", x.b.traits.shed, answers)))],
        [T.mRows.groom, top5.map((x) => cell(T.lvl3.groom[x.b.traits.groom - 1], fitClass("groom", x.b.traits.groom, answers)))],
        [T.mRows.stairs, top5.map((x) => cell(T.lvl3.stairs[x.b.stairs - 1], fitClass("stairs", x.b.stairs, answers)))],
        [T.mRows.heat, top5.map((x) => cell(T.lvl3.heat[x.b.heat - 1], fitClass("heat", x.b.heat, answers)))],
      ];
      return `
      <section class="card dr-section dr-page-break">
        <div class="dr-sec-head">
          <span class="dr-sec-num">02</span>
          <div>
            <h2>${T.matrixTitle}</h2>
            <p class="muted small">${T.matrixSub}</p>
          </div>
        </div>
        <div class="dr-table-wrap">
          <table class="dr-matrix">
            <thead>
              <tr>
                <th></th>
                ${top5.map((x, i) => `<th><span class="dr-th-rank">#${i + 1}</span><br><a href="${x.b.url}">${esc(x.b.name)}</a>${x.pct !== null ? `<br><span class="dr-th-pct">${x.pct}%</span>` : ""}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${rows.map(([label, cells]) => `<tr><th>${esc(label)}</th>${cells.join("")}</tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>`;
    };

    // Short answer first: best match, runner-up and the popular breed that fits worst
    const quick = [];
    if (!isShortlist && top5.length) {
      const fit = (x) => personalisedReasons(x.b, answers)[0];
      quick.push(["best", T.quickBest, top5[0], fit(top5[0])]);
      if (top5[1]) quick.push(["second", T.quickSecond, top5[1], fit(top5[1])]);
      if (noGoList[0]) quick.push(["avoid", T.quickAvoid, noGoList[0], clashReasons(noGoList[0].b, answers)[0]]);
    }
    const quickHtml = quick.length ? `<section class="card qr no-print">
      <h2>${T.quickTitle}</h2>
      <div class="qr-grid">${quick.map(([cls, label, x, why]) => `<article class="qr-card qr-${cls}">
        <span class="qr-label">${label}</span>
        <img src="/img/dogs/web/${x.b.id}.webp?v=2" alt="" height="120">
        <h3><a href="${x.b.url}">${esc(x.b.name)}</a></h3>
        <span class="qr-pct">${x.pct}% ${T.match}</span>
        ${why ? `<p>${esc(why)}</p>` : ""}
      </article>`).join("")}</div>
      <p class="muted small">${T.quickMore}</p>
    </section>` : "";

    const readyDone = Array.isArray(answers._ready) ? answers._ready : [];
    const readyNum = noGoList.length ? 5 : 4;

    root.innerHTML = `
      ${quickHtml}
      <div class="card dr-toolbar no-print">
        <div class="dr-toolbar-l">
          <label class="dr-prep-label">
            <span>${T.preparedFor}</span>
            <input type="text" id="dr-name-in" value="${esc(userName)}" placeholder="${esc(T.namePh)}" maxlength="50">
          </label>
        </div>
        <div class="dr-toolbar-r">
          <button type="button" class="btn dr-pdf-btn" id="dr-pdf" title="${esc(T.pdfHint)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            ${T.dlPdf}
          </button>
          <button type="button" class="btn-ghost" id="q-copy">${T.copyLink}</button>
          ${isShortlist
            ? `<button type="button" class="btn-ghost" id="q-retake">${T.takeQuiz}</button>`
            : `<button type="button" class="btn-ghost" id="q-retake">${T.retake}</button>`}
        </div>
        <p class="dr-pdf-hint muted small">${T.pdfHint}</p>
      </div>
      ${mustBarHtml}

      <div class="dr-dossier" id="dr-dossier">
        <!-- PAGE 1: EDITORIAL MASTHEAD + EXECUTIVE SUMMARY + RADAR + TO-SCALE LINEUP -->
        <section class="card dr-cover">
          <div class="dr-mast">
            <div>
              <span class="dr-kicker">${isShortlist ? T.shortlistKicker : T.reportKicker}</span>
              <h2 class="dr-title">${isShortlist ? T.shortlistTitle : T.reportTitle}</h2>
              <p class="dr-sub">${isShortlist ? T.shortSub(top5.length) : T.resSub(eligible.length, BREEDS.length, activeMusts.length > 0)}</p>
            </div>
            <div class="dr-meta-box">
              <div id="dr-prep-out" ${userName.trim() ? "" : "hidden"}><strong>${T.preparedFor}</strong> <span id="dr-prep-val">${esc(userName.trim())}</span></div>
              <div><strong>${T.dateLabel}:</strong> ${esc(todayStr)}</div>
              <div><strong>${DE ? "Rassen geprüft" : "Breeds analysed"}:</strong> ${BREEDS.length}</div>
            </div>
          </div>

          ${top5.length ? `
          <div class="dr-exec-grid">
            <div class="dr-exec-left">
              ${!isShortlist ? `
              <div class="dr-arch">
                <span class="dr-arch-k">${DE ? "Dein Halter-Profil" : "Your Lifestyle Archetype"}</span>
                <h3>${esc(arch.title)}</h3>
                <p>${esc(arch.desc)}</p>
              </div>` : ""}
              <div class="dr-podium">
                <span class="dr-arch-k">${DE ? "Deine Top 5 Treffer" : "Your Top 5 Ranked Matches"}</span>
                <ol class="dr-podium-list">
                  ${top5.map((x, i) => `<li>
                    <span class="dr-p-rank">#${i + 1}</span>
                    <img src="/img/dogs/thumb/${x.b.id}.webp?v=2" alt="" width="44" height="30" loading="lazy">
                    <span class="dr-p-name"><a href="${x.b.url}">${esc(x.b.name)}</a><small>${esc(T.sizeLabels[x.b.size].split(" (")[0])} · ${esc(T.exMin[x.b.traits.energy - 1])}</small></span>
                    ${x.pct !== null ? `<span class="dr-p-pct">${x.pct}%</span>` : ""}
                  </li>`).join("")}
                </ol>
              </div>
            </div>
            <div class="dr-exec-right">
              <span class="dr-arch-k">${T.radarTitle}</span>
              ${renderRadarSvg(answers, top5[0].b, isShortlist)}
            </div>
          </div>

          <div class="dr-scale-box">
            ${renderScaleSvg(top3)}
            <p class="scene-note">${T.scaleTitle}</p>
            <div class="cta-row no-print"><a class="btn" href="${cmpHref}">${T.compareTop}</a></div>
          </div>` : `<div class="dr-empty"><p>${T.mustNone}</p></div>`}
        </section>

        ${top5.length ? `
        <!-- PAGE 2: TOP 5 BEHAVIOUR & REALITY MATRIX -->
        ${renderMatrix()}

        <!-- PAGES 3–4: DEEP-DIVE TOP 5 CARDS -->
        <section class="dr-section dr-page-break">
          <div class="card dr-sec-banner">
            <div class="dr-sec-head">
              <span class="dr-sec-num">03</span>
              <div>
                <h2>${T.deepTitle}</h2>
                <p class="muted small">${DE ? "Konkrete Stärken, ehrliche Kompromisse, Gesundheits- & Qualzucht-Einordnung sowie passende Aktivitäten." : "Personalised match reasons, honest daily trade-offs, health/welfare watch-outs, and best-fit activities."}</p>
              </div>
            </div>
          </div>

          <div class="dr-deep-list">
            ${top5.map((item, idx) => {
              const b = item.b;
              const c = costNumbers(b);
              const reasons = personalisedReasons(b, answers);
              const trade = mainTradeoff(b);
              const wf = welfareSummary(b);
              const hStr = `${num(Math.round(b.hAvg))} cm`;
              const wStr = `${num(round(b.wAvg, b.wAvg < 10 ? 1 : 0))} kg`;
              return `
              <article class="card dr-breed-card">
                <div class="dr-bc-head">
                  <div class="dr-bc-id">
                    <span class="dr-bc-rank">#${idx + 1}</span>
                    <img class="dr-bc-img" src="/img/dogs/thumb/${b.id}.webp?v=2" alt="${esc(b.name)}" width="110" height="76" loading="lazy">
                    <div>
                      <h3><a href="${b.url}">${esc(b.name)}</a></h3>
                      <p class="muted small" style="margin:2px 0 0">${esc(T.sizeLabels[b.size])} · Ø ${hStr} · Ø ${wStr} · ${b.life[0]}–${b.life[1]} ${T.years}</p>
                    </div>
                  </div>
                  ${item.pct !== null ? `<div class="dr-bc-score"><strong>${item.pct}%</strong><span>${T.match}</span></div>` : ""}
                </div>

                <div class="dr-bc-stats">
                  <div><span>${T.mRows.energy}</span><strong>${esc(T.exMin[b.traits.energy - 1])}</strong></div>
                  <div><span>${T.mRows.cost}</span><strong>${esc(c.moStr)}</strong></div>
                  <div><span>${T.setupYear1}</span><strong>${esc(c.tenStr)}</strong></div>
                  <div><span>${DE ? "Empfohlene Box" : "Crate size"}</span><strong>${esc(crateFor(b))}</strong></div>
                </div>

                <div class="dr-bc-cols">
                  <div class="dr-bc-box">
                    <h4>${T.whyFits}</h4>
                    <ul class="dr-fits">
                      ${reasons.map((r) => `<li>${esc(r)}</li>`).join("")}
                    </ul>
                  </div>
                  <div class="dr-bc-box dr-bc-box-warn">
                    <h4>${T.tradeoffLbl}</h4>
                    <p>${esc(trade)}</p>
                    <div class="dr-sports-row">
                      <span class="small muted"><strong>${T.sportsLbl}:</strong></span>
                      ${(b.meta.s || []).map((sid) => `<a class="dr-sport-pill" href="${sportBase}#${sid}">${esc(SPORT_NAMES[sid] || sid)}</a>`).join("")}
                    </div>
                  </div>
                </div>

                <div class="dr-welfare ${wf.status.cls}">
                  <div class="dr-wf-top">
                    <span class="dr-wf-badge">${esc(wf.status.label)}</span>
                    <span class="dr-wf-tests">${wf.tests.map((tc) => `<code>${esc(tc)}</code>`).join(" ")}</span>
                  </div>
                  ${wf.flags.length ? `<ul class="dr-wf-notes">${wf.flags.map((fl) => `<li><strong>${esc(fl.label)}:</strong> ${esc(fl.note)}</li>`).join("")}</ul>` : ""}
                </div>

                <div class="dr-bc-foot no-print">
                  <a class="btn-link" href="${b.url}">${T.profile}</a>
                  <a class="btn-link" href="${costBase}#breed=${b.id}">${T.costLink}</a>
                </div>
              </article>`;
            }).join("")}
          </div>
        </section>

        ${noGoList.length ? `
        <!-- PAGE 5: PERSONAL NO-GO LIST -->
        <section class="card dr-section dr-page-break dr-nogo-sec">
          <div class="dr-sec-head">
            <span class="dr-sec-num dr-num-warn">04</span>
            <div>
              <h2>${T.nogoTitle}</h2>
              <p class="muted small">${T.nogoSub}</p>
            </div>
          </div>
          <div class="dr-nogo-grid">
            ${noGoList.map((item) => {
              const b = item.b;
              const clashes = clashReasons(b, answers);
              return `<article class="dr-nogo-card">
                <div class="dr-nogo-top">
                  <img src="/img/dogs/thumb/${b.id}.webp?v=2" alt="${esc(b.name)}" width="68" height="48" loading="lazy">
                  <div>
                    <h3><a href="${b.url}">${esc(b.name)}</a></h3>
                    <span class="dr-nogo-pct">${item.pct}% ${T.match}</span>
                  </div>
                </div>
                <ul class="dr-nogo-list">
                  ${clashes.map((c) => `<li>${esc(c)}</li>`).join("")}
                </ul>
              </article>`;
            }).join("")}
          </div>
        </section>` : ""}

        <!-- READINESS: applies to any dog, not scored -->
        <section class="card dr-section dr-ready${noGoList.length ? "" : " dr-page-break"}">
          <div class="dr-sec-head">
            <span class="dr-sec-num">0${readyNum}</span>
            <div>
              <h2>${T.readyTitle}</h2>
              <p class="muted small">${T.readySub}</p>
            </div>
          </div>
          <ul class="dr-checklist">
            ${T.ready.map(([id, line, tip]) => `<li><label><input type="checkbox" data-ready="${id}" ${readyDone.indexOf(id) >= 0 ? "checked" : ""}><span><strong>${esc(line)}</strong><span class="dr-ready-tip">${esc(tip)}</span></span></label></li>`).join("")}
          </ul>
        </section>

        <!-- LAST PAGE: PRINTABLE BREEDER & SHELTER CHECKLIST -->
        <section class="card dr-section dr-page-break dr-check-sec">
          <div class="dr-sec-head">
            <span class="dr-sec-num">0${readyNum + 1}</span>
            <div>
              <h2>${T.checkTitle}</h2>
              <p class="muted small">${T.checkSub}</p>
            </div>
          </div>

          <div class="dr-check-grid">
            <div class="dr-check-block">
              <h3>${T.checkHealthH}</h3>
              <ul class="dr-checklist">
                ${Array.from(testMap.entries()).slice(0, 8).map(([code, names]) => `
                  <li><label><input type="checkbox"><span><strong>${esc(code)}</strong> — ${esc(TEST_DESC[code] || code)} <em class="muted">(${esc(names.slice(0, 3).join(", "))})</em></span></label></li>
                `).join("")}
              </ul>
            </div>

            <div class="dr-check-block">
              <h3>${T.checkBehavH}</h3>
              <ul class="dr-checklist">
                ${T.behavChecks.map((line) => `<li><label><input type="checkbox"><span>${esc(line)}</span></label></li>`).join("")}
              </ul>
            </div>
          </div>

          <div class="dr-setup-box">
            <h3>${T.checkSetupH}</h3>
            <div class="dr-setup-stats">
              <div><span>${T.setupCrate}</span><strong>${top3.map((x) => `${x.b.name}: ${crateFor(x.b)}`).join(" · ")}</strong></div>
              <div><span>${T.setupCost}</span><strong>${DE ? `~${minMo}–${maxMo} €/Mon.` : `~$${minMo}–$${maxMo}/mo`}</strong></div>
              <div><span>${T.setupYear1}</span><strong>${DE ? `~${minTen.toLocaleString("de-DE")}–${maxTen.toLocaleString("de-DE")} €` : `~$${minTen.toLocaleString("en-US")}–$${maxTen.toLocaleString("en-US")}`}</strong></div>
            </div>
            ${hasAnyBsl ? `<p class="dr-bsl-note">${T.setupBsl}</p>` : ""}
            <div class="dr-next-links no-print">
              <span class="small muted"><strong>${T.linksTitle}:</strong></span>
              <a href="${DE ? "/de/einstieg/" : "/start-here/"}">${DE ? "8-Schritte-Einstieg" : "Start Here Roadmap"}</a>
              <a href="${DE ? "/de/erbkrankheiten/" : "/genetics-health/"}">${DE ? "Gentests & Erbkrankheiten" : "Genetic Health Guide"}</a>
              <a href="${DE ? "/de/giftige-lebensmittel-pflanzen/" : "/toxic-foods-plants/"}">${DE ? "Giftige Lebensmittel & Pflanzen" : "Toxic Foods & Plants"}</a>
              <a href="${DE ? "/de/koerpersprache/" : "/body-language/"}">${DE ? "Körpersprache & Sicherheit" : "Body Language Lab"}</a>
            </div>
          </div>
        </section>` : ""}

        <footer class="dr-print-foot">${T.printFoot}</footer>
      </div>`;

    // Wire interactive events
    const nameIn = document.getElementById("dr-name-in");
    if (nameIn) {
      nameIn.addEventListener("input", () => {
        userName = nameIn.value;
        const box = document.getElementById("dr-prep-out");
        const val = document.getElementById("dr-prep-val");
        if (box && val) {
          box.hidden = !userName.trim();
          val.textContent = userName.trim();
        }
        saveHash();
      });
    }

    const pdfBtn = document.getElementById("dr-pdf");
    if (pdfBtn) {
      pdfBtn.addEventListener("click", () => {
        const origTitle = document.title;
        const suffix = userName.trim() ? "-" + slug(userName.trim()) : "";
        document.title = (DE ? "Hunderassen-Kompatibilitaetsreport" : "Dog-Breed-Compatibility-Report") + suffix;
        const restore = () => { document.title = origTitle; window.removeEventListener("afterprint", restore); };
        window.addEventListener("afterprint", restore);
        window.print();
        setTimeout(restore, 2000);
      });
    }

    root.querySelectorAll("[data-toggle-must]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.toggleMust;
        const list = Array.isArray(answers._must) ? answers._must.slice() : [];
        const idx = list.indexOf(id);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(id);
        if (list.length) answers._must = list;
        else delete answers._must;
        saveHash();
        renderResults();
      });
    });

    root.querySelectorAll("[data-ready]").forEach((box) => {
      box.addEventListener("change", () => {
        answers._ready = [...root.querySelectorAll("[data-ready]:checked")].map((x) => x.dataset.ready);
        if (!answers._ready.length) delete answers._ready;
        saveHash();
      });
    });

    document.getElementById("q-retake").addEventListener("click", () => {
      step = 0;
      answers = {};
      shortlistIds = [];
      showingResults = false;
      history.replaceState(null, "", location.pathname);
      render();
    });

    document.getElementById("q-copy").addEventListener("click", async (e) => {
      saveHash();
      try {
        await navigator.clipboard.writeText(location.href);
        e.currentTarget.textContent = T.copied;
        setTimeout(() => { e.currentTarget.textContent = T.copyLink; }, 1800);
      } catch (_) {}
    });
  }

  loadHash();
  render();
})();
