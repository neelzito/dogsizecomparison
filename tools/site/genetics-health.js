/*
 * Canine Genetic Health & DNA Screening Panels Reference (EN + DE)
 * for /genetics-health/ & /de/erbkrankheiten/.
 * Grounded in OFA/CHIC, UC Davis VGL, Embark/Laboklin canine genetics literature.
 * Educational reference only — never veterinary advice.
 */
const L = require("./lib");
const D = require("./de/lang");
const { BY_ID, esc, crumbs, page, faqBlock } = L;

const GROUPS = [
  { id: "neuro", color: "#2f6db5", en: "Neurological & Drug Sensitivity", de: "Nerven & Medikamente" },
  { id: "eye",   color: "#7b4fb5", en: "Eye & Sensory",                   de: "Augen & Sinne" },
  { id: "blood", color: "#a7421d", en: "Blood, Heart & Muscle",           de: "Blut, Herz & Muskulatur" },
  { id: "ortho", color: "#15803d", en: "Spine, Joints & Structure",       de: "Wirbelsäule & Gelenke" },
];

const CONDITIONS = [
  {
    id: "mdr1", group: "neuro", code: "MDR1 / ABCB1", gene: "ABCB1",
    modeEn: "Incomplete dominant", modeDe: "Unvollständig dominant",
    breeds: ["rough-collie", "smooth-collie", "australian-shepherd", "shetland-sheepdog", "border-collie", "old-english-sheepdog", "white-swiss-shepherd-dog", "silken-windhound", "silken-windsprite", "miniature-american-shepherd"],
    en: {
      name: "MDR1 Multidrug Sensitivity",
      summary: "A deletion in the ABCB1 (P-glycoprotein) blood-brain barrier pump lets common antiparasitics (ivermectin, moxidectin), loperamide and some sedatives/chemo drugs accumulate to toxic levels in the brain.",
      action: "Both carriers (N/MDR1) and affected (MDR1/MDR1) dogs need vet-adjusted drug doses. Testing is essential for herding breeds and their mixes before routine worming or anaesthesia.",
    },
    de: {
      name: "MDR1-Medikamentenunverträglichkeit",
      summary: "Ein Defekt im ABCB1-Transporter der Blut-Hirn-Schranke bewirkt, dass bestimmte Antiparasitika (z. B. Ivermectin), Loperamid oder Narkosemittel ins Gehirn gelangen und schwere Vergiftungen auslösen.",
      action: "Sowohl Träger (+/−) als auch betroffene Hunde (−/−) benötigen angepasste Medikamentenpläne. Pflicht-Test für Hütehunde und deren Mischlinge vor Wurmkuren oder Narkosen.",
    },
  },
  {
    id: "dm", group: "neuro", code: "DM", gene: "SOD1",
    modeEn: "Autosomal recessive (incomplete penetrance)", modeDe: "Autosomal rezessiv (unvollst. Penetranz)",
    breeds: ["german-shepherd-dog", "pembroke-welsh-corgi", "cardigan-welsh-corgi", "boxer", "bernese-mountain-dog", "chesapeake-bay-retriever", "rhodesian-ridgeback", "borzoi", "pug"],
    en: {
      name: "Degenerative Myelopathy (DM)",
      summary: "Late-onset progressive spinal cord degeneration (typically age 8+) causing painless hind-limb weakness, knuckling and gradual paralysis.",
      action: "Dogs carrying two copies (DM/DM) are 'at risk' (though not every DM/DM dog develops clinical disease). Pairing carriers with clear (N/N) partners avoids producing at-risk puppies.",
    },
    de: {
      name: "Degenerative Myelopathie (DM)",
      summary: "Spät einsetzende (meist ab 8 Jahren), schmerzlose Degeneration des Rückenmarks mit fortschreitender Schwäche und Lähmung der Hinterhand.",
      action: "Homozygote Hunde (DM/DM) tragen ein erhöhtes Erkrankungsrisiko. Durch gezielte Verpaarung mit freien (N/N) Partnern lassen sich Risikowelpen vermeiden.",
    },
  },
  {
    id: "eic", group: "blood", code: "EIC", gene: "DNM1",
    modeEn: "Autosomal recessive", modeDe: "Autosomal rezessiv",
    breeds: ["labrador-retriever", "chesapeake-bay-retriever", "curly-coated-retriever", "pembroke-welsh-corgi", "german-wirehaired-pointer", "boykin-spaniel"],
    en: {
      name: "Exercise-Induced Collapse (EIC)",
      summary: "After 5–15 minutes of intense excited exercise (retrieving, agility, heat), affected dogs develop wobbly hind legs or collapse while remaining alert; usually recover within 10–30 minutes.",
      action: "Carriers (N/EIC) never show clinical collapse. Avoid carrier × carrier matings and manage affected dogs by stopping intense retrieval early, especially in warm weather.",
    },
    de: {
      name: "Exercise-Induced Collapse (EIC)",
      summary: "Nach 5–15 Minuten intensiver, aufregender Belastung (Apportieren, Hitze) knicken die Hinterbeine weg oder der Hund kollabiert bei vollem Bewusstsein; Erholung meist nach 10–30 Min.",
      action: "Träger (N/EIC) bleiben symptomfrei. Keine Träger × Träger-Verpaarungen; betroffene Hunde vor Überhitzung und Übererregung schützen.",
    },
  },
  {
    id: "pra", group: "eye", code: "PRA-prcd", gene: "PRCD",
    modeEn: "Autosomal recessive", modeDe: "Autosomal rezessiv",
    breeds: ["labrador-retriever", "golden-retriever", "toy-poodle", "miniature-poodle", "standard-poodle", "american-cocker-spaniel", "english-cocker-spaniel", "australian-cattle-dog", "australian-shepherd", "portuguese-water-dog", "nova-scotia-duck-tolling-retriever", "yorkshire-terrier"],
    en: {
      name: "Progressive Retinal Atrophy (PRA-prcd)",
      summary: "Inherited degeneration of retinal rod and cone cells starting with night blindness and progressing gradually to complete loss of sight.",
      action: "Because PRA-prcd is recessive and painless, DNA testing breeding stock + annual veterinary ophthalmologist (ECVO/CAER) eye exams prevent affected litters.",
    },
    de: {
      name: "Progressive Retinaatrophie (PRA-prcd)",
      summary: "Erbliche Degeneration der Netzhautzellen, die mit Nachtblindheit beginnt und schleichend zur vollständigen Erblindung führt.",
      action: "Da PRA-prcd rezessiv vererbt wird, verhindern DNA-Tests der Elterntiere sowie regelmäßige DOK-/ECVO-Augenuntersuchungen erkrankte Welpen.",
    },
  },
  {
    id: "cea", group: "eye", code: "CEA", gene: "NHEJ1",
    modeEn: "Autosomal recessive", modeDe: "Autosomal rezessiv",
    breeds: ["rough-collie", "smooth-collie", "shetland-sheepdog", "border-collie", "australian-shepherd", "nova-scotia-duck-tolling-retriever", "lancashire-heeler"],
    en: {
      name: "Collie Eye Anomaly (CEA)",
      summary: "Developmental abnormality of the choroid and optic disc ranging from mild choroidal hypoplasia (minimal vision impact) to retinal detachment and blindness.",
      action: "DNA testing identifies carriers and genetically affected dogs even when adult eye exams mask mild 'go-normal' lesions.",
    },
    de: {
      name: "Collie Eye Anomaly (CEA)",
      summary: "Angeborene Fehlentwicklung der Aderhaut und Sehnervenpapille – von kaum merklichen milden Formen bis zu Netzhautablösung und Blindheit.",
      action: "Der Gentest erkennt auch Träger und sogenannte „Go-Normal“-Hunde zuverlässig, deren milde Veränderungen im Erwachsenenalter oft übersehen werden.",
    },
  },
  {
    id: "vwd1", group: "blood", code: "vWD1", gene: "VWF",
    modeEn: "Autosomal recessive / incomplete", modeDe: "Autosomal rezessiv / unvollst.",
    breeds: ["doberman-pinscher", "standard-poodle", "miniature-poodle", "toy-poodle", "bernese-mountain-dog", "pembroke-welsh-corgi", "german-pinscher", "papillon", "manchester-terrier"],
    en: {
      name: "Von Willebrand Disease Type 1 (vWD1)",
      summary: "Deficiency of von Willebrand clotting factor causing prolonged bleeding after surgery, nail trims, trauma or heat cycles.",
      action: "Crucial to know before any spay/neuter or dental surgery so vets can prepare desmopressin or plasma support if needed.",
    },
    de: {
      name: "Von-Willebrand-Krankheit Typ 1 (vWD1)",
      summary: "Mangel am Von-Willebrand-Gerinnungsfaktor mit verlängerten Blutungen nach Operationen, Verletzungen oder während der Läufigkeit.",
      action: "Vor jeder Operation oder Kastration wichtig zu wissen, damit die Tierarztpraxis gerinnungsstützende Maßnahmen bereithalten kann.",
    },
  },
  {
    id: "ivdd", group: "ortho", code: "CDDY / IVDD", gene: "FGF4 (chr12)",
    modeEn: "Autosomal dominant (risk factor)", modeDe: "Autosomal dominant (Risikofaktor)",
    breeds: ["dachshund-standard", "dachshund-miniature", "pembroke-welsh-corgi", "cardigan-welsh-corgi", "french-bulldog", "beagle", "basset-hound", "cavalier-king-charles-spaniel", "shih-tzu", "american-cocker-spaniel", "dandie-dinmont-terrier"],
    en: {
      name: "Chondrodystrophy & Intervertebral Disc Disease (CDDY/IVDD)",
      summary: "An FGF4 retrogene on chromosome 12 produces short legs AND causes premature intervertebral disc calcification, raising the risk of painful slipped/herniated discs.",
      action: "Keep short-legged/long-backed dogs at lean BCS 4–5, use ramps instead of jumping off sofas/beds, and walk on a well-fitted harness rather than a neck collar.",
    },
    de: {
      name: "Chondrodystrophie & Bandscheibenvorfall (CDDY/IVDD)",
      summary: "Ein FGF4-Retrogen auf Chromosom 12 bewirkt kurze Beine UND eine vorzeitige Verkalkung der Bandscheiben, was das Risiko für schmerzhafte Bandscheibenvorfälle deutlich erhöht.",
      action: "Kurzbeinige/langrückige Hunde unbedingt schlank halten (BCS 4–5), Rampen statt Sofa-Sprünge nutzen und ein gut sitzendes Brustgeschirr statt Halsband wählen.",
    },
  },
  {
    id: "dcm", group: "blood", code: "DCM1 / DCM2", gene: "PDK4 / TTN",
    modeEn: "Complex / dominant risk", modeDe: "Komplex / dominanter Risikofaktor",
    breeds: ["doberman-pinscher", "great-dane", "irish-wolfhound", "boxer", "newfoundland", "saint-bernard", "portuguese-water-dog"],
    en: {
      name: "Dilated Cardiomyopathy (DCM)",
      summary: "Weakening and enlargement of the heart muscle leading to arrhythmias, fainting or heart failure—especially prevalent in Doberman Pinschers and giant breeds.",
      action: "DNA tests only capture known risk alleles (PDK4/TTN); annual cardiologist echocardiogram + 24-hour Holter screening remains the gold standard for at-risk breeds.",
    },
    de: {
      name: "Dilatative Kardiomyopathie (DCM)",
      summary: "Herzmuskelschwäche mit Erweiterung der Herzkammern, Herzrhythmusstörungen oder Herzversagen – besonders häufig bei Dobermännern und Riesenrassen.",
      action: "Gentests erfassen nur einzelne Risikogene; jährliche Herzultraschall- und 24-Std.-Holter-EKG-Untersuchungen bleiben der Goldstandard für Risikokandidaten.",
    },
  },
  {
    id: "huu", group: "blood", code: "HUU", gene: "SLC2A9",
    modeEn: "Autosomal recessive", modeDe: "Autosomal rezessiv",
    breeds: ["dalmatian", "bulldog-english", "black-russian-terrier", "weimaraner", "american-staffordshire-terrier", "giant-schnauzer"],
    en: {
      name: "Hyperuricosuria (HUU / Urate Stones)",
      summary: "Elevated uric acid in urine leading to painful bladder and kidney urate stones (present in almost all purebred Dalmatians unless from LUA backcross lines).",
      action: "Affected dogs benefit from low-purine diets and high water intake (floating kibble in water) to keep urine dilute.",
    },
    de: {
      name: "Hyperurikosurie (HUU / Uratsteine)",
      summary: "Erhöhte Harnsäure-Ausscheidung im Urin mit Neigung zu schmerzhaften Blasen- und Nierensteinen (nahezu alle klassischen Dalmatiner außer LUA-Linien).",
      action: "Purinarme Fütterung und hohe Flüssigkeitsaufnahme (Futter einweichen) helfen, die Steinbildung zu verhindern.",
    },
  },
  {
    id: "hd-ed", group: "ortho", code: "HD / ED", gene: "Polygenic (X-ray)",
    modeEn: "Polygenic + environmental", modeDe: "Polygen + Umweltfaktoren",
    breeds: ["german-shepherd-dog", "labrador-retriever", "golden-retriever", "rottweiler", "bernese-mountain-dog", "newfoundland", "saint-bernard", "great-dane", "cane-corso", "bulldog-english"],
    en: {
      name: "Hip & Elbow Dysplasia (OFA / PennHIP / FCI Scoring)",
      summary: "Joint laxity and malformation causing early osteoarthritis in medium, large and giant breeds. Cannot be ruled out by DNA alone—requires official X-ray scoring of both parents.",
      action: "Always ask breeders for official OFA/PennHIP or FCI/VDH hip & elbow scores of both parents, and keep growing large-breed puppies lean on large-breed puppy food.",
    },
    de: {
      name: "Hüft- & Ellenbogendysplasie (HD / ED-Röntgen)",
      summary: "Fehlentwicklung der Hüft- und Ellenbogengelenke mit früher Arthrose bei mittelgroßen bis sehr großen Rassen. Kann NICHT per Gentest ausgeschlossen werden – nur durch offizielles Röntgen!",
      action: "Beim Züchter stets offizielle FCI-/VDH-HD- und ED-Auswertungen beider Eltern einsehen und großwüchsige Welpen langsam und schlank großziehen.",
    },
  },
  {
    id: "double-merle", group: "eye", code: "M/M", gene: "PMEL (SILV)",
    modeEn: "Homozygous merle risk", modeDe: "Homozygotes Merle-Risiko",
    breeds: ["australian-shepherd", "border-collie", "dachshund-standard", "dachshund-miniature", "great-dane", "shetland-sheepdog", "cardigan-welsh-corgi", "catahoula-leopard-dog", "chihuahua"],
    en: {
      name: "Double-Merle Deafness & Eye Defects (M/M)",
      summary: "Inheriting two copies of the Merle (PMEL) allele strips pigment cells from the inner ear and eye, causing congenital deafness, microphthalmia or blindness.",
      action: "Never breed two merles together—DNA test any breed that carries merle (especially hidden merles on yellow/red/white coats). Try our interactive Coat Genetics Calculator.",
    },
    de: {
      name: "Doppel-Merle: Taubheit & Augendefekte (M/M)",
      summary: "Zwei Kopien des Merle-Allels (PMEL) zerstören Pigmentzellen in Innenohr und Auge und führen sehr häufig zu Taubheit, Blindheit oder fehlgebildeten Augen.",
      action: "Niemals zwei Merle-Träger verpaaren (in Deutschland nach § 11b TierSchG verboten). Vor jeder Zucht DNA-Test machen – auch bei verdecktem Merle auf gelbem/weißem Fell.",
    },
  },
  {
    id: "boas", group: "ortho", code: "BOAS", gene: "Polygenic (conformation)",
    modeEn: "Anatomical screening", modeDe: "Anatomische Zuchtprüfung",
    breeds: ["french-bulldog", "pug", "bulldog-english", "boston-terrier", "shih-tzu", "pekingese", "boxer", "cavalier-king-charles-spaniel"],
    en: {
      name: "Brachycephalic Obstructive Airway Syndrome (BOAS)",
      summary: "Shortened skull anatomy causing narrowed nostrils, elongated soft palate, noisy breathing, heat intolerance and exercise/sleep distress.",
      action: "Look for breeders participating in RFG / Cambridge BOAS respiratory grading, keep weight strictly lean, use a harness, and avoid heat exertion (and check airline brachycephalic bans).",
    },
    de: {
      name: "Brachycephales Obstruktives Atemwegssyndrom (BOAS)",
      summary: "Stark verkürzte Schädelform mit engen Nasenlöchern, langem Gaumensegel, Atemgeräuschen, Hitzeempfindlichkeit und Belastungsintoleranz.",
      action: "Auf Zuchtlinien mit freien Nasenlöchern und Belastungstest achten, strikt schlank halten, Brustgeschirr verwenden, Hitze meiden und Flug-Restriktionen beachten.",
    },
  },
];

module.exports = function buildGeneticsHealth({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/erbkrankheiten/" : "/genetics-health/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Gentests & Erbkrankheiten"]] : [["/", "Home"], [url, "Genetic health & DNA panels"]]);

    const payload = {
      groups: GROUPS.map((g) => ({ id: g.id, color: g.color, label: de ? g.de : g.en })),
      conditions: CONDITIONS.map((c) => ({
        id: c.id,
        group: c.group,
        code: c.code,
        gene: c.gene,
        mode: de ? c.modeDe : c.modeEn,
        breeds: c.breeds.filter((id) => BY_ID[id]).map((id) => ({
          id,
          name: de ? D.n(BY_ID[id]) : BY_ID[id].name,
          url: de ? D.breedUrl(BY_ID[id]) : BY_ID[id].url,
        })),
        ...(de ? c.de : c.en),
      })),
    };

    const faq = de ? [
      ["Reicht ein DNA-Test (z. B. Embark, Wisdom Panel, Laboklin), um einen gesunden Welpen zu garantieren?", "Nein! DNA-Tests erfassen klar definierte Einzelgen-Mutationen (wie MDR1, DM, PRA, vWD1, EIC). Komplexe Erkrankungen wie Hüft-/Ellenbogendysplasie (HD/ED), Herzerkrankungen (DCM, Mitralklappe), Patellaluxation oder Augenkrankheiten erfordern weiterhin tierärztliche Röntgen-, Ultraschall- und DOK-/ECVO-Untersuchungen beider Elterntiere."],
      ["Was bedeutet „Träger“ (N/Mut) bei einem rezessiven Gentest?", "Bei autosomal-rezessiven Erkrankungen (z. B. PRA-prcd, EIC, CEA) ist ein Träger (N/Mut) selbst klinisch völlig gesund. In der Zucht darf ein Träger aber niemals mit einem zweiten Träger verpaart werden, sondern nur mit einem freien (N/N) Partner."],
      ["Brauchen Mischlinge auch Gentests?", "Ja – gerade bei Hütehund-Mischlingen (MDR1!), Doodles (PRA, vWD1, DM) oder kurzbeinigen Mixen (CDDY/IVDD) sind häufige Risikogene oft auch in Mischlingen vorhanden."],
    ] : [
      ["Does a DNA test (Embark, Wisdom Panel, UC Davis VGL) guarantee a healthy puppy?", "No. DNA panels reliably detect single-gene mutations (such as MDR1, DM, PRA, vWD1 and EIC), but polygenic conditions—including hip/elbow dysplasia, heart disease (DCM, MVD), patellar luxation and many eye disorders—require official X-ray, cardiac and ophthalmologist screening of both parents."],
      ["What does 'carrier' mean on a recessive dog DNA test?", "For autosomal recessive traits (such as PRA-prcd, EIC or CEA), a carrier (one copy) stays healthy throughout life. Breeders simply avoid crossing two carriers (which would give each puppy a 25% chance of being affected) and pair carriers only with clear (N/N) dogs."],
      ["Do mixed-breed and designer dogs inherit breed genetic conditions?", "Yes! Conditions shared across multiple breeds—such as MDR1 in herding mixes, PRA/vWD1 in Poodle mixes and IVDD/CDDY in short-legged mixes—regularly appear in mixed-breed dogs too."],
    ];
    const fq = faqBlock(faq, de ? "Hunde-Gentests & Erbkrankheiten: häufige Fragen" : "Dog DNA tests & genetic health: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Hunde-Gentests, DNA-Panels & rassetypische Erbkrankheiten" : "Dog Genetic Health & DNA Screening Panels Guide"}</h1>
  <p class="lede">${de
    ? "Die 12 wichtigsten testbaren Erbkrankheiten und Zuchtuntersuchungen (MDR1, DM, PRA, EIC, vWD1, IVDD, DCM, HD/ED, Doppel-Merle) – filterbar nach Bereich und direkt mit betroffenen Hunderassen verknüpft."
    : "The 12 most important canine DNA tests and clinical screenings (MDR1, DM, PRA, EIC, vWD1, IVDD, DCM, HD/ED, Double-Merle)—searchable and linked directly to breed profiles."}</p>
</header>

<div id="genetics-health-studio"></div>

<section class="card" style="margin-top:16px;">
  <h2>${de ? "Weiterführende Werkzeuge" : "Related tools"}</h2>
  <div class="cta-row">
    <a class="btn-primary" href="${de ? "/de/fellfarben-genetik/" : "/coat-genetics/"}">${de ? "Fellfarben-Genetik & Merle-Rechner →" : "Coat Colour & Merle Calculator →"}</a>
    <a class="btn-ghost" href="${de ? "/de/rechner/vitalwerte-kalorien/" : "/calculators/vitals-calories/"}">${de ? "Vitalwerte & BCS 1–9 →" : "Vitals & WSAVA BCS 1–9 →"}</a>
    <a class="btn-ghost" href="${de ? "/de/stammbaum/" : "/lineage/"}">${de ? "Stammbaum der Hunderassen →" : "Breed Family Tree →"}</a>
  </div>
</section>

${fq.html}
<script>window.GENETICS_HEALTH_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? "Hunde-Gentests & Erbkrankheiten: MDR1, DM, PRA, IVDD, EIC & HD/ED"
      : "Dog Genetic Health & DNA Panels: MDR1, DM, PRA, EIC, vWD1, IVDD & HD";
    const description = de
      ? "Übersicht der wichtigsten Hunde-Gentests und Gesundheitsuntersuchungen (MDR1, DM, PRA, EIC, vWD1, IVDD, DCM, HD/ED, BOAS) mit betroffenen Rassen."
      : "Plain-English reference to major canine DNA tests and health screenings—MDR1, DM, PRA, EIC, vWD1, IVDD, DCM, HD/ED and BOAS—linked to dog breeds.";

    const opts = {
      url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/genetics-health-lab.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.8, "/genetics-health/");
    else emit(url, page(opts), 0.8);
  }
};
module.exports.CONDITIONS = CONDITIONS;
