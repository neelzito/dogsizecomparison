/* Interactive Dog Breed Match Quiz (/breed-quiz/, /de/rassen-quiz/).
 * Uses window.BREED_ROWS, window.BREED_TRAITS, window.DOG_IMAGES, and window.DogRenderer
 * to score all 268 breeds and render a live to-scale comparison chart of the top 3 matches. */
(() => {
  const root = document.getElementById("quiz-app");
  if (!root || !window.BREED_ROWS || !window.BREED_TRAITS) return;

  const DE = document.documentElement.lang === "de" || location.pathname.startsWith("/de/");
  const I18N = window.I18N || {};
  const NAMES_DE = I18N.names || {};
  const SLUGS_DE = I18N.deSlugs || {};

  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const avg = (r) => (r[0] + r[1]) / 2;
  const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
  const num = (v) => (DE ? String(v).replace(".", ",") : String(v));
  const sizeOf = (w) => (w < 5 ? "toy" : w < 10 ? "small" : w < 25 ? "medium" : w < 45 ? "large" : "giant");
  const cabinOf = (b) => {
    const m0 = b.m.w[0], m1 = b.m.w[1], f0 = b.f.w[0], f1 = b.f.w[1];
    const m = m1 <= 6.5 ? "yes" : m0 <= 6.5 ? "some" : "no";
    const f = f1 <= 6.5 ? "yes" : f0 <= 6.5 ? "some" : "no";
    return m === "yes" && f === "yes" ? "yes" : m === "no" && f === "no" ? "no" : "some";
  };

  const BREEDS = window.BREED_ROWS.map((r) => {
    const id = slug(r[0]);
    const tr = window.BREED_TRAITS[id] || [2, 2, 2, 2, 2, 2];
    const bh = (window.BREED_BEHAV && window.BREED_BEHAV[id]) || [2, 2, 2, 2, 2, 2];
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
      url: DE ? `/de/rassen/${SLUGS_DE[id] || id}/` : `/breeds/${id}/`,
    };
    b.cabin = cabinOf(b);
    return b;
  });

  const BY_ID = Object.fromEntries(BREEDS.map((b) => [b.id, b]));

  const T = DE ? {
    stepOf: (i, n) => `Frage ${i} von ${n}`,
    back: "Zurück",
    next: "Weiter →",
    finish: "Ergebnisse anzeigen →",
    skip: "Egal / überspringen",
    multiHint: "Mehrfachauswahl möglich",
    resTitle: "Deine besten Rasse-Treffer",
    resSub: (nPass, total, hasVeto) => hasVeto
      ? `${nPass} von ${total} Rassen erfüllen alle deine Muss-Kriterien – kostenlos und ohne Anmeldung.`
      : `Aus ${total} Rassen nach deinen Antworten bewertet – kostenlos und ohne Anmeldung.`,
    mustToggle: "Muss-Kriterium (unpassende Rassen strikt ausschließen)",
    mustBarTitle: "Muss-Kriterien (K.-o.-Filter) live anpassen:",
    mustNone: "Keine Rasse erfüllt alle gewählten Muss-Kriterien gleichzeitig. Schalte oben einen Filter aus, um passende Alternativen zu sehen.",
    tradeoffLbl: "Wichtiger Kompromiss",
    costLink: "Kosten ansehen →",
    exMin: ["30–45 Min./Tag", "45–75 Min./Tag", "90+ Min./Tag"],
    qShort: { home: "Wohnung", kids: "Kinder", energy: "Aktivität", novice: "Erfahrung", size: "Größe", cabin: "Kabine", shed: "Haaren", groom: "Pflege" },
    scaleTitle: "Deine Top 3 maßstabsgetreu neben einem Menschen (175 cm)",
    match: "Übereinstimmung",
    profile: "Rasseprofil →",
    compareTop: "Top 3 im Vergleichstool →",
    retake: "Quiz neu starten",
    copyLink: "Ergebnis-Link kopieren",
    copied: "Link kopiert!",
    person: "Mensch · 175 cm",
    years: "Jahre",
    sizeLabels: { toy: "Sehr klein (<5 kg)", small: "Klein (5–10 kg)", medium: "Mittel (10–25 kg)", large: "Groß (25–45 kg)", giant: "Riesig (45+ kg)" },
    fits: {
      kids3: "Sehr kinderlieb", kids2: "Kinderfreundlich",
      apt3: "Wohnungsgeeignet", novice3: "Ideal für Anfänger",
      shed1: "Haart wenig", groom1: "Pflegeleicht",
      cabin: "Kabinentauglich (≤ 8 kg)",
      e1: "Ruhiges Wesen", e2: "Ausgeglichene Energie", e3: "Sportlich & aktiv",
    },
    warns: {
      groom3: "Aufwendige Fellpflege", shed3: "Haart stark",
      novice1: "Erfahrung empfohlen", apt1: "Braucht viel Platz",
      energy3: "Hoher Bewegungsbedarf",
    },
  } : {
    stepOf: (i, n) => `Question ${i} of ${n}`,
    back: "Back",
    next: "Next →",
    finish: "Show my matches →",
    skip: "No preference / skip",
    multiHint: "Select one or more",
    resTitle: "Your top dog breed matches",
    resSub: (nPass, total, hasVeto) => hasVeto
      ? `${nPass} of ${total} breeds pass all your dealbreakers — free, instant, no sign-up.`
      : `Ranked from ${total} breeds using your answers — free, instant, no sign-up.`,
    mustToggle: "Dealbreaker / must-have (exclude breeds that don't fit this)",
    mustBarTitle: "Toggle dealbreakers (hard vetoes) live:",
    mustNone: "No single breed passes all of your selected dealbreakers at once. Click any dealbreaker chip above to relax it and see your closest matches.",
    tradeoffLbl: "Main trade-off",
    costLink: "Cost breakdown →",
    exMin: ["30–45 min/day", "45–75 min/day", "90+ min/day"],
    qShort: { home: "Home", kids: "Kids", energy: "Exercise", novice: "Experience", size: "Size", cabin: "Cabin", shed: "Shedding", groom: "Grooming" },
    scaleTitle: "Your top 3 matches drawn to scale next to a 175 cm (5′9″) person",
    match: "match",
    profile: "Breed profile →",
    compareTop: "Compare top 3 in the size tool →",
    retake: "Retake quiz",
    copyLink: "Copy results link",
    copied: "Copied!",
    person: "Person · 175 cm",
    years: "yrs",
    sizeLabels: { toy: "Toy (<5 kg)", small: "Small (5–10 kg)", medium: "Medium (10–25 kg)", large: "Large (25–45 kg)", giant: "Giant (45+ kg)" },
    fits: {
      kids3: "Great with kids", kids2: "Good with kids",
      apt3: "Apartment friendly", novice3: "First-time friendly",
      shed1: "Low shedding", groom1: "Easy grooming",
      cabin: "Cabin-sized (≤ 8 kg)",
      e1: "Calm & relaxed", e2: "Balanced energy", e3: "High-energy partner",
    },
    warns: {
      groom3: "Regular grooming needed", shed3: "Heavy shedder",
      novice1: "Best for experienced owners", apt1: "Needs yard / space",
      energy3: "Needs lots of exercise",
    },
  };

  const QUESTIONS = [
    {
      id: "home",
      q: DE ? "Wo wird dein Hund hauptsächlich leben?" : "Where will your dog spend most of its indoor time?",
      sub: DE ? "Wohnung oder Haus bestimmt, wie gut eine Rasse in deinen Alltag passt." : "Helps match breeds that stay settled in your living space.",
      opts: [
        { v: "3", label: DE ? "Stadtwohnung oder Etagenwohnung" : "Apartment or city flat", desc: DE ? "Ruhigere, anpassungsfähige Rassen bevorzugt" : "Favours quieter, adaptable indoor dogs" },
        { v: "2", label: DE ? "Haus mit kleinem Garten" : "House with a small yard", desc: DE ? "Flexibel für die meisten Größen" : "Works well for most small to large breeds" },
        { v: "1", label: DE ? "Haus mit großem Grundstück oder ländlich" : "Large garden or rural home", desc: DE ? "Auch große Hof- und Laufhunde passen gut" : "Plenty of room for working and giant breeds" },
      ],
    },
    {
      id: "kids",
      q: DE ? "Wer lebt noch in deinem Haushalt?" : "Who else shares your home?",
      sub: DE ? "Manche Rassen sind deutlich geduldiger mit Trubel und Kindern." : "Some breeds are naturally gentler with noise and busy homes.",
      opts: [
        { v: "3", label: DE ? "Familie mit jüngeren Kindern" : "Family with young children", desc: DE ? "Sehr geduldige, sanftmütige Rassen" : "Prioritises patient, sturdy, kid-friendly breeds" },
        { v: "2", label: DE ? "Ältere Kinder oder gelegentlicher Besuch" : "Older kids or visiting family", desc: DE ? "Gute Verträglichkeit reicht aus" : "Friendly breeds with moderate tolerance" },
        { v: "1", label: DE ? "Nur Erwachsene / ruhiger Haushalt" : "Adults only / quiet household", desc: DE ? "Auch sensiblere oder eigenständige Rassen" : "Opens up quieter or more independent breeds" },
      ],
    },
    {
      id: "energy",
      q: DE ? "Wie aktiv sieht ein normaler Tag bei dir aus?" : "How active is a typical day for you?",
      sub: DE ? "Sei ehrlich – das Aktivitätslevel entscheidet am stärksten über Zufriedenheit." : "Matching energy prevents boredom and keeps both of you happy.",
      opts: [
        { v: "1", label: DE ? "Gemütlich – kurze Runden & viel Kuschelzeit" : "Relaxed — short strolls & couch time", desc: DE ? "Ca. 30–45 Min. Spaziergang am Tag" : "Roughly 30–45 min of easy daily walking" },
        { v: "2", label: DE ? "Ausgewogen – tägliche Spaziergänge & Spiel" : "Balanced — daily walks & play", desc: DE ? "Ca. 45–75 Min. Bewegung & Beschäftigung" : "45–75 min of walks, sniffing, and games" },
        { v: "3", label: DE ? "Sehr aktiv – Wandern, Joggen oder Hundesport" : "Very active — hiking, running, or dog sports", desc: DE ? "Ausdauernde Begleiter für viel Bewegung" : "Endurance partners for long outdoor days" },
      ],
    },
    {
      id: "novice",
      q: DE ? "Wie viel Hundeerfahrung bringst du mit?" : "How much dog experience do you have?",
      sub: DE ? "Manche Rassen verzeihen Erziehungsfehler leichter als andere." : "Some breeds are eager to please; others test boundaries.",
      opts: [
        { v: "3", label: DE ? "Erster eigener Hund" : "First-time dog owner", desc: DE ? "Lernwillige, leichtführige Rassen bevorzugt" : "Eager-to-please, forgiving temperaments" },
        { v: "2", label: DE ? "Schon Erfahrung oder Hundeschule geplant" : "Had a dog before / planning classes", desc: DE ? "Mittlerer Erziehungsaufwand passt" : "Comfortable with moderate training needs" },
        { v: "1", label: DE ? "Sehr erfahren mit anspruchsvollen Rassen" : "Experienced dog handler", desc: DE ? "Auch eigenständige oder triebstarke Hunde" : "Happy with independent or strong-willed breeds" },
      ],
    },
    {
      id: "size",
      multi: true,
      q: DE ? "Welche Hundegröße fühlt sich richtig an?" : "What adult dog size feels right for you?",
      sub: DE ? "Wähle eine oder mehrere Größen – oder überspringe den Schritt." : "Pick one or more sizes, or skip to see every size class.",
      opts: [
        { v: "toy", label: DE ? "Sehr klein (< 5 kg)" : "Toy (< 5 kg / < 11 lb)", desc: DE ? "Handlich, z. B. Chihuahua" : "Lap-sized, e.g. Chihuahua" },
        { v: "small", label: DE ? "Klein (5–10 kg)" : "Small (5–10 kg / 11–22 lb)", desc: DE ? "Kompakt, z. B. Französische Bulldogge" : "Portable, e.g. French Bulldog" },
        { v: "medium", label: DE ? "Mittel (10–25 kg)" : "Medium (10–25 kg / 22–55 lb)", desc: DE ? "Allrounder, z. B. Beagle" : "All-rounder, e.g. Beagle" },
        { v: "large", label: DE ? "Groß (25–45 kg)" : "Large (25–45 kg / 55–99 lb)", desc: DE ? "Kräftig, z. B. Golden Retriever" : "Athletic, e.g. Golden Retriever" },
        { v: "giant", label: DE ? "Riesig (45+ kg)" : "Giant (45+ kg / 99+ lb)", desc: DE ? "Sanfte Riesen, z. B. Deutsche Dogge" : "Gentle giants, e.g. Great Dane" },
      ],
    },
    {
      id: "cabin",
      q: DE ? "Soll der Hund in der Flugzeugkabine mitfliegen können?" : "Do you want a dog small enough to fly in the airplane cabin?",
      sub: DE ? "Die meisten Airlines erlauben max. 8 kg inklusive Transporttasche." : "Most airlines limit cabin pets to ~8 kg (17.6 lb) including carrier.",
      opts: [
        { v: "yes", label: DE ? "Ja, unbedingt kabinentauglich" : "Yes — must fit cabin limits", desc: DE ? "Erwachsen unter ca. 6,5 kg" : "Adult weight under ~6.5 kg (14.3 lb)" },
        { v: "some", label: DE ? "Wäre praktisch, aber kein Muss" : "Nice to have, not a dealbreaker", desc: DE ? "Leichte Rassen bekommen einen Bonus" : "Gives lighter breeds a small boost" },
        { v: "any", label: DE ? "Nicht nötig" : "Not needed", desc: DE ? "Keine Einschränkung beim Fluggewicht" : "No airline cabin constraint" },
      ],
    },
    {
      id: "shed",
      q: DE ? "Wie viel Hundehaar im Haushalt ist für dich okay?" : "How much shedding around the house is okay?",
      sub: DE ? "Wenig haarende Hunde hinterlassen weniger Haare, brauchen oft aber mehr Scheren." : "Low-shedding dogs leave less hair on furniture, though some need trimming.",
      opts: [
        { v: "1", label: DE ? "Möglichst wenig Haaren" : "As little shedding as possible", desc: DE ? "Z. B. Pudel, Malteser, Schnauzer" : "E.g. Poodles, Bichons, Schnauzers" },
        { v: "2", label: DE ? "Moderates Haaren ist völlig okay" : "Moderate shedding is fine", desc: DE ? "Regelmäßiges Staubsaugen stört nicht" : "Normal brushing and occasional vacuuming" },
        { v: "3", label: DE ? "Fell auf dem Sofa stört mich nicht" : "Hair on the sofa doesn't bother me", desc: DE ? "Auch Rassen mit dichter Unterwolle" : "Includes heavy seasonal double-coat shedders" },
      ],
    },
    {
      id: "groom",
      q: DE ? "Wie viel Zeit möchtest du in die Fellpflege investieren?" : "How much time do you want to spend on grooming?",
      sub: DE ? "Vom wöchentlichen Drüberbürsten bis zum regelmäßigen Friseurbesuch." : "From quick weekly brushing to regular clipping and coat care.",
      opts: [
        { v: "1", label: DE ? "Schnell & pflegeleicht" : "Quick & low-maintenance", desc: DE ? "Kurzes Fell, gelegentliches Bürsten" : "Short wash-and-wear coat" },
        { v: "2", label: DE ? "Wöchentliches Bürsten ist okay" : "Weekly brushing at home", desc: DE ? "Normale Pflege ohne großen Aufwand" : "Standard coat upkeep" },
        { v: "3", label: DE ? "Aufwendige Pflege / Hundefriseur ist okay" : "Regular brushing or salon trims are fine", desc: DE ? "Auch Langhaar-, Locken- oder Rauhhaar-Rassen" : "Open to curly, corded, or long coats" },
      ],
    },
    {
      id: "bark",
      q: DE ? "Wie wichtig ist dir ein ruhiger Hund (wenig Bellen)?" : "How important is a quiet dog (low barking)?",
      sub: DE ? "Wach- und Laufhunde melden gern lautstark; in hellhörigen Wohnungen ist das oft entscheidend." : "Watchdogs, terriers and scenthounds tend to be vocal—a major factor in apartments or close neighbours.",
      opts: [
        { v: "1", label: DE ? "Möglichst ruhig / wenig Bellen" : "Quiet — low barking is important", desc: DE ? "Z. B. Cavalier, Greyhound, Französische Bulldogge" : "E.g. Cavalier, Greyhound, French Bulldog" },
        { v: "2", label: DE ? "Gelegentliches Melden ist okay" : "Occasional alert barking is fine", desc: DE ? "Typisches Mittelmaß der meisten Rassen" : "Average vocalness for most breeds" },
        { v: "3", label: DE ? "Bellfreudige Rassen stören mich nicht" : "Vocal breeds don't bother me", desc: DE ? "Auch Wach-, Hüte- oder Jagdhunde mit Stimme" : "Open to vocal watchdogs, huskies or hounds" },
      ],
    },
    {
      id: "alone",
      q: DE ? "Wie oft muss der Hund stundenweise allein bleiben?" : "How much alone time will your dog face on typical days?",
      sub: DE ? "Sehr anhängliche „Klettenhunde“ leiden oft unter Trennungsstress; eigenständigere Rassen stecken Pausen leichter weg." : "Velcro breeds struggle with long stretches alone; more independent breeds cope better (still needing gradual training).",
      opts: [
        { v: "1", label: DE ? "Fast nie allein (Homeoffice / Familie)" : "Rarely alone (work from home / family)", desc: DE ? "Auch stark menschenbezogene Rassen passen" : "Even close-bonding velcro breeds fit well" },
        { v: "2", label: DE ? "Ein paar Stunden pro Tag" : "A few hours a day", desc: DE ? "Ausgewogene Bindung bevorzugt" : "Prefers moderate independence" },
        { v: "3", label: DE ? "Regelmäßig halbtags allein" : "Regular half-day stretches alone", desc: DE ? "Eigenständigere Rassen bekommen einen klaren Bonus" : "Strongly favours more independent breeds" },
      ],
    },
  ];

  const SIZE_ORDER = ["toy", "small", "medium", "large", "giant"];

  function estMonthlyCost(b) {
    const kgVal = b.wAvg, t = b.traits, fx = DE ? 0.92 : 1.0;
    const food = (16 + 5.6 * Math.pow(kgVal, 0.75)) * fx;
    const sg = kgVal < 7 ? 0.8 : kgVal < 20 ? 1.0 : kgVal < 40 ? 1.25 : 1.5;
    const groom = (t.groom === 3 ? 64 * sg : t.groom === 2 ? 26 * sg : 10) * fx;
    const vet = (30 + 0.55 * Math.min(kgVal, 85)) * fx;
    const ins = (kgVal < 10 ? 34 : kgVal < 25 ? 44 : kgVal < 45 ? 58 : 78) * fx;
    const sup = (16 + 0.35 * Math.min(kgVal, 75)) * fx;
    const mid = food + groom + vet + ins + sup;
    const r5 = (v) => Math.round(v / 5) * 5;
    return DE ? `~${r5(mid * 0.85)}–${r5(mid * 1.15)} €/Mon.` : `~$${r5(mid * 0.85)}–$${r5(mid * 1.15)}/mo`;
  }

  function mainTradeoff(b) {
    const t = b.traits, bh = b.behav;
    if (bh.guard === 3 && bh.bark === 3) {
      return DE ? "Wachsam und bellfreudig – meldet Besuch deutlich und schützt das Revier." : "Vocal and protective — alerts loudly to visitors and guards home/yard.";
    }
    if (bh.prey === 3 && bh.train === 1) {
      return DE ? "Starker Jagd- & Hetztrieb bei hoher Eigenständigkeit – Rückruf im Freilauf oft schwierig." : "Strong prey drive & independent mind — unreliable off-leash around wildlife or cats.";
    }
    if (t.shed === 1 && t.groom === 3) {
      return DE ? "Haart wenig, braucht aber alle 6–8 Wochen den Hundefriseur." : "Low shedding, but needs professional grooming every 6–8 weeks.";
    }
    if (bh.alone === 1 && t.energy === 3) {
      return DE ? "Sehr menschenbezogen mit hohem Bewegungsdrang – tut sich allein schwer." : "Close-bonding, high-drive dog — struggles with long hours alone.";
    }
    if (bh.dogs === 1) {
      return DE ? "Gegenüber fremden Hunden oft wählerisch – kein klassischer Hundewiesen-Typ." : "Often selective with unfamiliar dogs — not a natural dog-park socialite.";
    }
    if ((b.size === "toy" || b.size === "small") && t.energy === 3) {
      return DE ? "Kompakt, aber sehr energiegeladen – braucht 90+ Min. Bewegung/Tag." : "Small frame, big engine — needs 90+ min/day of exercise despite its size.";
    }
    if (b.size === "giant") {
      return DE ? "Höhere Futter- & Tierarztkosten bei kürzerer Lebenserwartung." : "Higher monthly food & vet costs with a shorter typical lifespan.";
    }
    if (t.shed === 3) {
      return DE ? "Dichtes Fell mit starkem saisonalem Haarwechsel." : "Heavy coat shedding — expect frequent brushing and vacuuming.";
    }
    if (t.novice === 1) {
      return DE ? "Eigenständig oder arbeitsfreudig – braucht konsequente Führung." : "Independent or high-drive — rewards experienced, consistent training.";
    }
    if (t.groom === 3) {
      return DE ? "Aufwendige Fellpflege und regelmäßiges Bürsten nötig." : "High-maintenance coat that needs frequent brushing or clipping.";
    }
    if (t.energy === 3) {
      return DE ? "Hoher täglicher Bewegungs- und Beschäftigungsbedarf." : "Needs 90+ minutes of daily exercise and mental stimulation.";
    }
    if (b.size === "toy") {
      return DE ? "Sehr zierlich – Vorsicht bei Treppen, Sofas und grobem Spiel." : "Very small frame — fragile around rough play, stairs and cold weather.";
    }
    return DE ? "Ausgewogener Allrounder – individuelles Training bleibt entscheidend." : "Balanced temperament, though individual training and exercise still matter.";
  }

  function passesMust(b, ans) {
    const musts = Array.isArray(ans._must) ? ans._must : [];
    const t = b.traits;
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
      if (id === "bark" && b.behav.bark > +v) return false;
      if (id === "alone" && b.behav.alone < +v) return false;
      if (id === "cabin") {
        if (v === "yes" && b.cabin !== "yes") return false;
        if (v === "some" && b.cabin === "no") return false;
      }
    }
    return true;
  }

  function scoreBreed(b, ans) {
    let pts = 0;
    let maxPts = 0;
    const t = b.traits;

    // 1. Size (24 pts)
    maxPts += 24;
    const sizes = Array.isArray(ans.size) ? ans.size : [];
    if (!sizes.length) {
      pts += 24;
    } else if (sizes.indexOf(b.size) >= 0) {
      pts += 24;
    } else {
      const bi = SIZE_ORDER.indexOf(b.size);
      const minDist = Math.min(...sizes.map((s) => Math.abs(SIZE_ORDER.indexOf(s) - bi)));
      pts += minDist === 1 ? 10 : 0;
    }

    // 2. Kids (18 pts)
    if (ans.kids) {
      maxPts += 18;
      const target = +ans.kids;
      if (b.traits.kids >= target) pts += 18;
      else if (target - b.traits.kids === 1) pts += 7;
    }

    // 3. Energy (18 pts)
    if (ans.energy) {
      maxPts += 18;
      const diff = Math.abs(t.energy - +ans.energy);
      pts += diff === 0 ? 18 : diff === 1 ? 9 : 0;
    }

    // 4. Apartment / home (14 pts)
    if (ans.home) {
      maxPts += 14;
      const target = +ans.home;
      if (t.apt >= target) pts += 14;
      else if (target - t.apt === 1) pts += 6;
    }

    // 5. Experience (12 pts)
    if (ans.novice) {
      maxPts += 12;
      const target = +ans.novice;
      if (t.novice >= target) pts += 12;
      else if (target - t.novice === 1) pts += 5;
    }

    // 5b. Barking / quietness (12 pts)
    if (ans.bark) {
      maxPts += 12;
      const target = +ans.bark;
      if (b.behav.bark <= target) pts += 12;
      else if (b.behav.bark - target === 1) pts += 5;
    }

    // 5c. Alone-time tolerance (12 pts)
    if (ans.alone) {
      maxPts += 12;
      const target = +ans.alone;
      if (b.behav.alone >= target) pts += 12;
      else if (target - b.behav.alone === 1) pts += 5;
    }

    // 6. Shedding (8 pts)
    if (ans.shed) {
      maxPts += 8;
      const target = +ans.shed;
      if (t.shed <= target) pts += 8;
      else if (t.shed - target === 1) pts += 3;
    }

    // 7. Grooming (6 pts)
    if (ans.groom) {
      maxPts += 6;
      const target = +ans.groom;
      if (t.groom <= target) pts += 6;
      else if (t.groom - target === 1) pts += 3;
    }

    // 8. Cabin travel
    if (ans.cabin === "yes") {
      maxPts += 14;
      pts += b.cabin === "yes" ? 14 : b.cabin === "some" ? 5 : -18;
    } else if (ans.cabin === "some") {
      maxPts += 4;
      pts += b.cabin === "yes" ? 4 : b.cabin === "some" ? 2 : 0;
    }

    const basePct = maxPts ? (pts / maxPts) * 100 : 80;
    // Small deterministic tie-breaker from lifespan + closeness to typical 25 kg/mid build
    const tie = (b.lifeAvg - 10) * 0.12;
    const pct = Math.max(35, Math.min(99, Math.round(basePct + tie)));
    return { b, pct, raw: basePct + tie };
  }

  function renderScaleSvg(top3) {
    if (!window.DogRenderer || !window.DOG_IMAGES) return "";
    const COLORS = ["#c2562b", "#2f6db5", "#3d8b5a"];
    const objs = [{ kind: "human", shape: window.DogRenderer.human(), hCm: 175 }];
    top3.forEach((item, i) => {
      const b = item.b;
      const im = window.DOG_IMAGES[b.id];
      const shape = im
        ? { img: `/img/dogs/web/${b.id}.webp?v=2`, minX: 0, maxX: im[0] / im[1], maxY: 1 / im[1] }
        : window.DogRenderer.build(b.type, b.ov);
      objs.push({ kind: "dog", b, hCm: b.hAvg, color: COLORS[i], shape, label: `${i + 1}. ${b.name}`, sub: `${Math.round(b.hAvg)} cm · ${round(b.wAvg, b.wAvg < 10 ? 1 : 0)} kg` });
    });

    const width = 760, height = 340, padL = 44, padR = 44, padT = 26, padB = 50;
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
    grid += `<text class="sc-axis" x="${padL - 8}" y="${padT - 10}" text-anchor="end">cm</text>${DE ? "" : `<text class="sc-axis" x="${width - padR + 8}" y="${padT - 10}">in</text>`}`;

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
        labels += `<text class="sc-name" x="${round(lx, 1)}" y="${ly}" text-anchor="middle">${o.label}</text>`;
        labels += `<text class="sc-sub" x="${round(lx, 1)}" y="${ly + 13}" text-anchor="middle">${o.sub}</text>`;
      }
      x += o.wCm * k;
    }
    const rows = Math.max(1, ...slots.map((s) => s.row + 1));
    const total = groundY + 16 + rows * 30;
    return `<figure class="scene"><svg viewBox="0 0 ${width} ${total}" role="img" aria-label="${T.scaleTitle}">${grid}<line class="sc-ground" x1="${padL - 4}" x2="${width - padR + 4}" y1="${groundY}" y2="${groundY}"/>${body}${labels}</svg></figure>`;
  }

  function reasonsFor(b, ans) {
    const t = b.traits;
    const fits = [], warns = [];
    if (t.kids === 3) fits.push(T.fits.kids3);
    else if (t.kids === 2 && ans.kids === "2") fits.push(T.fits.kids2);
    if (t.apt === 3) fits.push(T.fits.apt3);
    if (t.novice === 3) fits.push(T.fits.novice3);
    if (t.shed === 1) fits.push(T.fits.shed1);
    if (t.groom === 1) fits.push(T.fits.groom1);
    if (b.cabin === "yes") fits.push(T.fits.cabin);
    if (!fits.length) fits.push(T.fits["e" + t.energy]);

    if (t.groom === 3 && ans.groom && +ans.groom < 3) warns.push(T.warns.groom3);
    if (t.shed === 3 && ans.shed && +ans.shed < 3) warns.push(T.warns.shed3);
    if (t.novice === 1 && ans.novice && +ans.novice > 1) warns.push(T.warns.novice1);
    if (t.apt === 1 && ans.home === "3") warns.push(T.warns.apt1);
    if (t.energy === 3 && ans.energy === "1") warns.push(T.warns.energy3);
    return { fits: fits.slice(0, 4), warns: warns.slice(0, 2) };
  }

  let step = 0;
  let answers = {};
  let showingResults = false;

  function loadHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    const raw = h.get("a");
    if (!raw) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(raw));
      if (parsed && typeof parsed === "object") {
        answers = parsed;
        showingResults = true;
      }
    } catch (_) {}
  }

  function saveHash() {
    const encoded = encodeURIComponent(JSON.stringify(answers));
    history.replaceState(null, "", `${location.pathname}#a=${encoded}`);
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
          <span class="quiz-step">${T.stepOf(step + 1, QUESTIONS.length)}</span>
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
          if (step < QUESTIONS.length - 1) {
            step++;
            render();
          } else {
            showingResults = true;
            saveHash();
            render();
          }
        }
      });
    });

    document.getElementById("q-back").addEventListener("click", () => {
      if (step > 0) { step--; render(); }
    });
    document.getElementById("q-skip").addEventListener("click", () => {
      delete answers[q.id];
      if (Array.isArray(answers._must)) {
        answers._must = answers._must.filter((x) => x !== q.id);
        if (!answers._must.length) delete answers._must;
      }
      if (step < QUESTIONS.length - 1) { step++; render(); }
      else { showingResults = true; saveHash(); render(); }
    });
    document.getElementById("q-next").addEventListener("click", () => {
      if (!hasAnswer && !q.multi) delete answers[q.id];
      if (step < QUESTIONS.length - 1) { step++; render(); }
      else { showingResults = true; saveHash(); render(); }
    });
  }

  function renderResults() {
    const activeMusts = Array.isArray(answers._must) ? answers._must.filter((id) => {
      const v = answers[id];
      return v && (!Array.isArray(v) || v.length > 0);
    }) : [];
    const eligible = activeMusts.length ? BREEDS.filter((b) => passesMust(b, answers)) : BREEDS;
    const scored = eligible.map((b) => scoreBreed(b, answers)).sort((a, b) => b.raw - a.raw);
    const top6 = scored.slice(0, 6);
    const top3 = scored.slice(0, 3);
    const cmpHref = (DE ? "/de/#b=" : "/#b=") + top3.map((x) => `${x.b.id}:m`).join(",");
    const costBase = DE ? "/de/rechner/hundekosten/" : "/calculators/dog-cost/";

    const answeredIds = QUESTIONS.map((q) => q.id).filter((id) => {
      const v = answers[id];
      return v && (!Array.isArray(v) || v.length > 0) && !(id === "cabin" && v === "any");
    });

    const mustBarHtml = answeredIds.length ? `<div class="quiz-must-bar">
      <span class="muted small">${T.mustBarTitle}</span>
      <div class="quiz-must-chips">${answeredIds.map((id) => {
        const on = activeMusts.indexOf(id) >= 0;
        return `<button type="button" class="qmust-chip" data-toggle-must="${id}" aria-pressed="${on}">${on ? "✓ " : "+ "}${T.qShort[id]}</button>`;
      }).join("")}</div>
    </div>` : "";

    root.innerHTML = `
      <div class="card quiz-res-head">
        <div>
          <h2 style="margin:0 0 4px">${T.resTitle}</h2>
          <p class="muted" style="margin:0">${T.resSub(eligible.length, BREEDS.length, activeMusts.length > 0)}</p>
        </div>
        <div class="quiz-actions">
          <button type="button" class="btn-ghost" id="q-copy">${T.copyLink}</button>
          <button type="button" class="btn-ghost" id="q-retake">${T.retake}</button>
        </div>
      </div>
      ${mustBarHtml}

      ${top3.length ? `<section class="card" style="margin-top:16px">
        ${renderScaleSvg(top3)}
        <p class="scene-note">${T.scaleTitle}</p>
        <div class="cta-row"><a class="btn" href="${cmpHref}">${T.compareTop}</a></div>
      </section>` : `<section class="card" style="margin-top:16px"><p>${T.mustNone}</p></section>`}

      <div class="quiz-results">
        ${top6.map((item, idx) => {
          const b = item.b;
          const { fits, warns } = reasonsFor(b, answers);
          const wStr = `${num(round(b.wAvg, b.wAvg < 10 ? 1 : 0))} kg`;
          const hStr = `${num(Math.round(b.hAvg))} cm`;
          const exStr = T.exMin[b.traits.energy - 1];
          const costStr = estMonthlyCost(b);
          const trade = mainTradeoff(b);
          return `<article class="card quiz-match">
            <div class="quiz-match-top">
              <span class="quiz-rank">#${idx + 1}</span>
              <span class="quiz-score">${item.pct}% ${T.match}</span>
            </div>
            <div class="quiz-match-body">
              <img class="quiz-thumb" src="/img/dogs/thumb/${b.id}.webp?v=2" alt="${b.name}" width="96" height="66" loading="lazy">
              <div>
                <h3 style="margin:0 0 4px"><a href="${b.url}">${b.name}</a></h3>
                <p class="muted small" style="margin:0 0 4px">${T.sizeLabels[b.size]} · Ø ${hStr} · Ø ${wStr} · ${b.life[0]}–${b.life[1]} ${T.years}</p>
                <p class="muted small" style="margin:0 0 8px">${exStr} · ${costStr}</p>
                <div class="quiz-tags">
                  ${fits.map((f) => `<span class="qtag qtag-good">${f}</span>`).join("")}
                  ${warns.map((w) => `<span class="qtag qtag-warn">${w}</span>`).join("")}
                </div>
                <p class="quiz-tradeoff"><strong>${T.tradeoffLbl}:</strong> ${trade}</p>
              </div>
            </div>
            <div class="quiz-match-foot">
              <a class="btn-link" href="${b.url}">${T.profile}</a>
              <a class="btn-link" href="${costBase}#breed=${b.id}">${T.costLink}</a>
            </div>
          </article>`;
        }).join("")}
      </div>`;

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

    document.getElementById("q-retake").addEventListener("click", () => {
      step = 0;
      answers = {};
      showingResults = false;
      history.replaceState(null, "", location.pathname);
      render();
    });
    document.getElementById("q-copy").addEventListener("click", async (e) => {
      try {
        await navigator.clipboard.writeText(location.href);
        e.currentTarget.textContent = T.copied;
      } catch (_) {}
    });
  }

  loadHash();
  render();
})();
