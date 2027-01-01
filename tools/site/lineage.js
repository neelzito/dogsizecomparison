/*
 * Interactive Dog Breed Genetic Family Tree & Cladogram Explorer
 * (/lineage/ & /de/stammbaum/), grouping all 274 dog breeds into 9 major
 * evolutionary & functional clades inspired by Parker et al. (2017, Cell Reports),
 * branching from the Gray Wolf (Canis lupus).
 */
const L = require("./lib");
const D = require("./de/lang");
const { BREEDS, BY_ID, N, esc, crumbs, page, faqBlock } = L;

const CLADES = [
  {
    id: "spitz", color: "#2f6db5",
    en: { name: "Asian Spitz & Arctic Sled Dogs", short: "Asian Spitz & Arctic", summary: "Ancient northern and East Asian lineages retaining the closest genetic proximity to ancestral wolves (Basenji, Shiba Inu, Akita, Husky, Malamute, Samoyed, Chow Chow)." },
    de: { name: "Urtyp, Asiatische Spitze & Schlittenhunde", short: "Spitze & Schlittenhunde", summary: "Uralte nordische und ostasiatische Linien mit großer genetischer Nähe zum Wolf (Basenji, Shiba Inu, Akita, Husky, Malamute, Samojede, Chow-Chow)." },
  },
  {
    id: "sighthound", color: "#7b4fb5",
    en: { name: "Sighthounds & Primitive Hunters", short: "Sighthounds & Pariah", summary: "Lean coursing hounds and Mediterranean/African primitive hunters built for speed and visual tracking (Saluki, Afghan, Greyhound, Whippet, Borzoi, Podenco, Azawakh)." },
    de: { name: "Windhunde & Mediterrane Urtypen", short: "Windhunde & Urtypen", summary: "Schlanke Sichtjäger und ursprüngliche Mittelmeer- und Afrika-Rassen für Höchstgeschwindigkeit (Saluki, Afghane, Greyhound, Whippet, Barsoi, Podenco, Azawakh)." },
  },
  {
    id: "herding", color: "#15803d",
    en: { name: "Herding, Collies & Shepherds", short: "Herding & Shepherds", summary: "European pastoral working dogs selected for responsiveness, circling and livestock control (Border Collie, German Shepherd, Malinois, Australian Shepherd, Corgis)." },
    de: { name: "Hüte- & Schäferhunde", short: "Hüte- & Schäferhunde", summary: "Europäische Hirten- und Treibhunde, gezüchtet auf Zusammenarbeit, Wendigkeit und Herdenkontrolle (Border Collie, Schäferhund, Malinois, Aussie, Corgis)." },
  },
  {
    id: "gundog", color: "#a7421d",
    en: { name: "Retrievers, Spaniels, Pointers & Setters", short: "Retrievers & Gundogs", summary: "The Sporting / Gundog super-clade: water retrievers, flushing spaniels and pointing dogs (Labrador, Golden Retriever, Pointers, Vizsla, Weimaraner, Spaniels, Poodles)." },
    de: { name: "Retriever, Spaniels, Vorsteh- & Wasserhunde", short: "Jagd- & Apportierhunde", summary: "Große Familie der Apportier-, Stöber-, Wasser- und Vorstehhunde (Labrador, Golden Retriever, Deutsch Kurzhaar, Vizsla, Spaniels, Pudel)." },
  },
  {
    id: "scenthound", color: "#b0731a",
    en: { name: "Scenthounds & Dachshunds", short: "Scenthounds & Dachshunds", summary: "Cold-nose trail hounds and earth hounds bred for scent endurance and pack hunting (Beagle, Bloodhound, Basset, Coonhounds, Dachshund, Rhodesian Ridgeback)." },
    de: { name: "Lauf-, Schweißhunde & Dackel", short: "Laufhunde & Dackel", summary: "Spurlaute Nasenarbeiter, Schweißhunde und Dachshunde (Beagle, Bloodhound, Basset, Coonhounds, Dackel, Rhodesian Ridgeback)." },
  },
  {
    id: "terrier", color: "#c2410c",
    en: { name: "Terriers & Bull-Type Terriers", short: "Terriers & Bull-Type", summary: "Feisty British and European vermin hunters plus muscular bull-and-terrier crosses (Jack Russell, Fox, Airedale, Scottish, Staffordshire, Bull Terrier)." },
    de: { name: "Terrier & Bull-Typ-Terrier", short: "Terrier", summary: "Mutige britische und kontinentale Bau- und Rattenjäger sowie kräftige Bull-und-Terrier-Linien (Jack Russell, Fox, Airedale, Scottish, Staffordshire)." },
  },
  {
    id: "molosser", color: "#475569",
    en: { name: "Mastiffs, Molossers, Pinschers & Guardians", short: "Mastiffs & Guardians", summary: "Heavy livestock guardians, Roman-descended molossers, mountain dogs and German pinscher/schnauzer working lines (Great Dane, Mastiff, Rottweiler, Boxer, Bernese, Doberman)." },
    de: { name: "Molosser, Doggen, Herdenschutz & Pinscher", short: "Molosser & Wächter", summary: "Kräftige Herdenschutz-, Berg- und Doggenrassen sowie Pinscher- und Schnauzer-Linien (Deutsche Dogge, Mastiff, Rottweiler, Boxer, Berner Sennenhund, Dobermann)." },
  },
  {
    id: "companion", color: "#b84276",
    en: { name: "Toy & Companion Breeds", short: "Toy & Companion", summary: "Bichons, lap spaniels, Asian palace dogs and miniature companions selected over centuries for human companionship (Chihuahua, Cavalier, Pug, Shih Tzu, Maltese, Papillon)." },
    de: { name: "Gesellschafts- & Zwerghunde", short: "Begleit- & Zwerghunde", summary: "Bichons, Zwergspaniels, asiatische Palasthunde und kleine Begleiter (Chihuahua, Cavalier, Mops, Shih Tzu, Malteser, Papillon)." },
  },
  {
    id: "designer", color: "#0f766e",
    en: { name: "Modern Designer & Hybrid Crosses", short: "Designer Crosses", summary: "Late-20th/21st-century deliberate crosses combining established purebred clades—most commonly Poodle, Retriever, Spaniel and Spitz lines (Labradoodle, Goldendoodle, Cavapoo, Pomsky)." },
    de: { name: "Moderne Designer- & Hybridkreuzungen", short: "Designerkreuzungen", summary: "Moderne bewusste Kreuzungen aus etablierten Rassefamilien – meist Pudel-, Retriever-, Spaniel- und Spitz-Linien (Labradoodle, Goldendoodle, Cavapoo, Pomsky)." },
  },
];

// Explicit clade overrides for breeds whose AKC group differs from their genetic clade (Parker et al. 2017)
const CLADE_OVERRIDES = {
  // Spitz & Arctic & Ancient
  "basenji": "spitz", "shiba-inu": "spitz", "akita-inu-japanese": "spitz", "akita-american": "spitz",
  "chow-chow": "spitz", "chinese-shar-pei": "spitz", "siberian-husky": "spitz", "alaskan-malamute": "spitz",
  "samoyed": "spitz", "alaskan-klee-kai": "spitz", "american-eskimo-dog": "spitz", "pomeranian": "spitz",
  "finnish-spitz": "spitz", "finnish-lapphund": "spitz", "norwegian-elkhound": "spitz", "norwegian-buhund": "spitz",
  "norwegian-lundehund": "spitz", "icelandic-sheepdog": "spitz", "swedish-vallhund": "spitz", "keeshond": "spitz",
  "eurasier": "spitz", "german-spitz-mittel": "spitz", "japanese-spitz": "spitz", "volpino-italiano": "spitz",
  "schipperke": "spitz", "karelia-bear-dog": "spitz", "karelian-bear-dog": "spitz", "shika": "spitz", "shikoku": "spitz",
  "hokkaido": "spitz", "kai-ken": "spitz", "kishu-ken": "spitz", "korean-jindo": "spitz", "thai-ridgeback": "spitz",
  "canaan-dog": "spitz", "new-guinea-singing-dog": "spitz", "xoloitzcuintli-standard": "spitz", "xoloitzcuintli-miniature": "spitz",
  "peruvian-inca-orchid": "spitz", "chinook": "spitz", "greenland-dog": "spitz", "yakutian-laika": "spitz",
  "czechoslovakian-wolfdog": "spitz", "saarloos-wolfdog": "spitz", "tamaskan-dog": "spitz",

  // Sighthounds & Primitive Hunters
  "greyhound": "sighthound", "whippet": "sighthound", "italian-greyhound": "sighthound", "saluki": "sighthound",
  "afghan-hound": "sighthound", "borzoi": "sighthound", "irish-wolfhound": "sighthound", "scottish-deerhound": "sighthound",
  "azawakh": "sighthound", "sloughi": "sighthound", "pharaoh-hound": "sighthound", "ibizan-hound": "sighthound",
  "cirneco-dell-etna": "sighthound", "portuguese-podengo-large": "sighthound", "portuguese-podengo-medium": "sighthound",
  "portuguese-podengo-pequeno": "sighthound", "silken-windhound": "sighthound", "silken-windsprite": "sighthound",
  "spanish-galgo": "sighthound", "galgo-espanol": "sighthound", "magyar-agar": "sighthound", "chart-polski": "sighthound",

  // Poodles & Water Dogs genetically cluster with Gundogs / Retrievers
  "standard-poodle": "gundog", "medium-poodle": "gundog", "miniature-poodle": "gundog", "toy-poodle": "gundog",
  "barbet": "gundog", "portuguese-water-dog": "gundog", "spanish-water-dog": "gundog", "lagotto-romagnolo": "gundog",

  // Molossers, Bulldogs, Pinschers & Schnauzers
  "bulldog-english": "molosser", "french-bulldog": "molosser", "boston-terrier": "molosser",
  "miniature-pinscher": "molosser", "affenpinscher": "molosser", "miniature-schnauzer": "molosser",
  "standard-schnauzer": "molosser", "giant-schnauzer": "molosser", "doberman-pinscher": "molosser",
  "german-pinscher": "molosser", "pug": "companion", "dalmatian": "scenthound",
};

// Documented parent/ancestral links between breeds in our catalog
const PARENTS = {
  "labradoodle-standard": ["labrador-retriever", "standard-poodle"],
  "labradoodle-miniature": ["labrador-retriever", "miniature-poodle"],
  "goldendoodle-standard": ["golden-retriever", "standard-poodle"],
  "goldendoodle-miniature": ["golden-retriever", "miniature-poodle"],
  "cavapoo": ["cavalier-king-charles-spaniel", "miniature-poodle"],
  "cockapoo": ["american-cocker-spaniel", "miniature-poodle"],
  "maltipoo": ["maltese", "toy-poodle"],
  "bernedoodle-standard": ["bernese-mountain-dog", "standard-poodle"],
  "aussiedoodle-standard": ["australian-shepherd", "standard-poodle"],
  "sheepadoodle-standard": ["old-english-sheepdog", "standard-poodle"],
  "schnoodle-miniature": ["miniature-schnauzer", "miniature-poodle"],
  "pomsky": ["pomeranian", "siberian-husky"],
  "puggle": ["pug", "beagle"],
  "chiweenie": ["chihuahua", "dachshund-miniature"],
  "cavachon": ["cavalier-king-charles-spaniel", "bichon-frise"],
  "morkie": ["maltese", "yorkshire-terrier"],
  "doberman-pinscher": ["rottweiler", "german-pinscher", "weimaraner", "greyhound"],
  "eurasier": ["chow-chow", "keeshond", "samoyed"],
  "black-russian-terrier": ["giant-schnauzer", "airedale-terrier", "rottweiler", "newfoundland"],
  "bullmastiff": ["mastiff-english", "bulldog-english"],
  "boston-terrier": ["bulldog-english", "bull-terrier"],
  "french-bulldog": ["bulldog-english"],
  "boxer": ["bulldog-english"],
  "silken-windhound": ["borzoi", "whippet"],
  "silken-windsprite": ["whippet", "shetland-sheepdog"],
  "whippet": ["greyhound", "italian-greyhound"],
  "airedale-terrier": ["otterhound"],
  "heideterrier": ["airedale-terrier", "jagdterrier"],
  "jagdterrier": ["wire-fox-terrier", "welsh-terrier"],
  "golden-retriever": ["flat-coated-retriever", "irish-setter", "bloodhound"],
  "chesapeake-bay-retriever": ["newfoundland", "curly-coated-retriever"],
  "leonberger": ["newfoundland", "saint-bernard", "great-pyrenees"],
  "dogo-argentino": ["great-dane", "boxer", "bull-terrier", "great-pyrenees"],
  "czechoslovakian-wolfdog": ["german-shepherd-dog"],
  "saarloos-wolfdog": ["german-shepherd-dog"],
  "white-swiss-shepherd-dog": ["german-shepherd-dog"],
  "shiloh-shepherd": ["german-shepherd-dog", "alaskan-malamute"],
  "miniature-american-shepherd": ["australian-shepherd"],
  "american-bully-standard": ["american-pit-bull-terrier", "american-staffordshire-terrier", "bulldog-english"],
  "american-bully-xl": ["american-pit-bull-terrier", "american-staffordshire-terrier", "mastiff-english"],
  "american-bully-pocket": ["american-pit-bull-terrier", "french-bulldog"],
  "rhodesian-ridgeback": ["great-dane", "bloodhound", "greyhound"],
  "weimaraner": ["bloodhound"],
  "german-shorthaired-pointer": ["bloodhound"],
  "flat-coated-retriever": ["newfoundland", "irish-setter"],
};

function cladeFor(b) {
  if (CLADE_OVERRIDES[b.id]) return CLADE_OVERRIDES[b.id];
  if (b.group === "Designer / Mixed") return "designer";
  if (b.group === "Herding") return "herding";
  if (b.group === "Sporting") return "gundog";
  if (b.group === "Hound") return "scenthound";
  if (b.group === "Terrier") return "terrier";
  if (b.group === "Working") return "molosser";
  if (b.group === "Toy") return "companion";
  return "companion";
}

module.exports = function buildLineage({ emit, emitDe }) {
  // Assign every breed to one of the 9 clades
  const byClade = Object.fromEntries(CLADES.map((c) => [c.id, []]));
  for (const b of BREEDS) {
    byClade[cladeFor(b)].push(b.id);
  }
  // Filter PARENTS to valid IDs only
  const validParents = {};
  for (const [k, list] of Object.entries(PARENTS)) {
    if (!BY_ID[k]) continue;
    const filtered = list.filter((id) => BY_ID[id]);
    if (filtered.length) validParents[k] = filtered;
  }

  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/stammbaum/" : "/lineage/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Stammbaum"]] : [["/", "Home"], [url, "Breed family tree"]]);

    const payload = {
      groups: CLADES.map((c) => ({
        id: c.id,
        color: c.color,
        breeds: byClade[c.id],
        ...(de ? c.de : c.en),
      })),
      breeds: BREEDS.map((b) => ({
        id: b.id,
        name: de ? D.n(b) : b.name,
        height: de ? D.H(b.m.h) : L.H(b.m.h),
        origin: de ? D.originName(b.origin) : b.origin,
        url: de ? D.breedUrl(b) : b.url,
      })),
      parents: validParents,
    };

    const faq = de ? [
      ["Stammen wirklich alle Hunderassen vom Wolf ab?", "Ja. Alle heutigen Haushunde stammen von einer heute ausgestorbenen eiszeitlichen Wolfspopulation (Canis lupus) ab, die vor mindestens 15.000–30.000 Jahren domestiziert wurde. Moderne Wölfe sind die engsten lebenden Verwandten."],
      ["Auf welcher Forschung basiert die Kladen-Einteilung?", "Die genetische Gruppierung orientiert sich an der großen Genomstudie von Parker et al. (2017, Cell Reports, 161 Rassen in 23 genetischen Kladen), zusammengefasst in 9 übersichtliche Hauptlinien für alle 274 Rassen."],
      ["Warum stehen Pudel und Wasserhunde bei den Jagd- & Apportierhunden?", "Genetisch und historisch waren Pudel ursprünglich Wasser-Apportierhunde – keine Schoßhunde. Ihre nächsten Verwandten im Erbgut sind Barbet, Spaniels und Retriever."],
    ] : [
      ["Do all domestic dog breeds really descend from wolves?", "Yes. Every modern dog breed descends from an extinct Pleistocene gray wolf population (Canis lupus) domesticated at least 15,000–30,000 years ago; living gray wolves are their closest sister lineage."],
      ["What research is this family tree based on?", "The clade structure is grounded in the landmark whole-genome study by Parker et al. (2017, Cell Reports, 161 breeds across 23 clades), organised into 9 clear major lineages covering all 274 breeds."],
      ["Why are Poodles grouped with Retrievers and Gundogs?", "Historically and genetically, Poodles were bred as water retrievers—not toy companions—and cluster closely with water dogs, spaniels and retrievers."],
    ];
    const fq = faqBlock(faq, de ? "Stammbaum der Hunderassen: häufige Fragen" : "Dog breed family tree: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? `Stammbaum der Hunderassen: Alle ${N} Rassen in 9 Hauptlinien` : `Dog Breed Family Tree: All ${N} Breeds Across 9 Lineages`}</h1>
  <p class="lede">${de
    ? "Entdecke, wie alle Hunderassen vom eiszeitlichen Wolf in 9 genetische und funktionale Hauptlinien abzweigen – klicke jede Rasse an, um Vorfahren, Nachfahren und verwandte Rassen im Größenvergleich zu sehen."
    : "Explore how all domestic dog breeds branch from ancestral gray wolves across 9 genetic and functional lineages—click any breed to inspect its documented parent breeds, descendants and to-scale relatives."}</p>
</header>

<div id="lineage-studio"></div>

${fq.html}
<script>window.LINEAGE_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? `Stammbaum der Hunderassen: Genetische Kladen & Verwandtschaft (${N} Rassen)`
      : `Dog Breed Family Tree & Genetic Lineage Explorer (${N} Breeds)`;
    const description = de
      ? `Interaktiver Stammbaum aller ${N} Hunderassen vom Wolf über 9 Hauptlinien (Spitze, Windhunde, Hütehunde, Jagdhunde, Terrier, Molosser). Rassen anklicken und im Maßstab vergleichen.`
      : `Interactive cladogram of all ${N} dog breeds from the gray wolf across 9 major genetic lineages. Inspect parent breeds, descendants and compare relatives to scale.`;

    const opts = {
      url, current: de ? "/de/rassen/" : "/breeds/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/lineage-tree.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.85, "/lineage/");
    else emit(url, page(opts), 0.85);
  }
};
