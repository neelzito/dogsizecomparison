/*
 * Rare & Vulnerable Native Dog Breeds Watchlist (/conservation/ & /de/bedrohte-rassen/)
 * plus conservation status callout banners for individual breed profile pages.
 *
 * Primary authorities cited:
 * - The Kennel Club (UK) Vulnerable Native Breeds (<300 UK registrations/year)
 * - GEH (Gesellschaft zur Erhaltung alter und gefährdeter Haustierrassen, Germany)
 * - National breed clubs & FCI rare native heritage registries
 */
const L = require("./lib");
const D = require("./de/lang");
const { BY_ID, esc, crumbs, page, faqBlock } = L;

const TIERS = [
  { id: "critical",   color: "#b91c1c", en: "Critical / Very Rare",    de: "Extrem selten / Kritisch" },
  { id: "vulnerable", color: "#c2621a", en: "Vulnerable Native Breed", de: "Gefährdete heimische Rasse" },
  { id: "watch",      color: "#2f6db5", en: "At Watch / Low Numbers",  de: "Beobachtungsliste / Selten" },
];

const WATCHLIST = [
  { id: "otterhound", tier: "critical", authority: "The Kennel Club (Vulnerable Native — <50/yr)",
    en: "One of the rarest native British breeds, with fewer than 50 UK puppy registrations in recent years and under 1,000 individuals worldwide.",
    de: "Eine der seltensten britischen Hunderassen überhaupt – mit teils unter 50 Welpen-Eintragungen pro Jahr in Großbritannien und unter 1.000 Tieren weltweit." },
  { id: "skye-terrier", tier: "critical", authority: "The Kennel Club (Vulnerable Native)",
    en: "Historic Scottish terrier famously immortalised by Greyfriars Bobby, now facing critically low annual registration numbers in its homeland.",
    de: "Historischer schottischer Terrier (berühmt durch „Greyfriars Bobby“) mit heute kritisch niedrigen jährlichen Welpenzahlen in seinem Ursprungsland." },
  { id: "sussex-spaniel", tier: "critical", authority: "The Kennel Club (Vulnerable Native)",
    en: "Golden-liver flushing spaniel from Sussex whose population nearly vanished after WWII and still hovers around ~50 UK registrations per year.",
    de: "Goldleberfarbener Stöberhund aus Sussex, der nach dem Zweiten Weltkrieg fast ausgestorben war und bis heute sehr niedrige Bestandszahlen hat." },
  { id: "dandie-dinmont-terrier", tier: "critical", authority: "The Kennel Club (Vulnerable Native)",
    en: "Unmistakable topknotted Scottish terrier with a long, low weasel-like build; fewer than 100 UK registrations annually keep it high on the watchlist.",
    de: "Unverwechselbarer schottischer Terrier mit Haarschopf und langem, tiefem Körperbau – dauerhaft sehr geringe jährliche Welpenzahlen." },
  { id: "sealyham-terrier", tier: "critical", authority: "The Kennel Club (Vulnerable Native)",
    en: "Once a Hollywood favourite in the 1930s, this sturdy white Welsh badger terrier declined sharply and remains a conservation priority.",
    de: "In den 1930ern weltweit beliebt, heute einer der seltensten Terrier aus Wales auf der obersten Schutzliste." },
  { id: "english-toy-spaniel", tier: "critical", authority: "The Kennel Club (Vulnerable Native — King Charles Spaniel)",
    en: "Distinct from the much more popular Cavalier King Charles Spaniel, the domed-headed King Charles Spaniel records very low annual registrations.",
    de: "Nicht zu verwechseln mit dem viel häufigeren Cavalier King Charles Spaniel – der klassische King Charles Spaniel gehört zu den seltensten britischen Zwergrassen." },
  { id: "harrier", tier: "critical", authority: "The Kennel Club (Vulnerable Native)",
    en: "Medium pack hound sitting right between the Beagle and English Foxhound; rare as a registered companion breed outside traditional packs.",
    de: "Mittelgroßer Meutehund genau zwischen Beagle und English Foxhound – außerhalb traditioneller Meuten heute extrem selten." },
  { id: "glen-of-imaal-terrier", tier: "critical", authority: "The Kennel Club (Vulnerable Native — Irish)",
    en: "Low-slung, muscular Irish farm terrier with quiet courage and very small global breeding pools.",
    de: "Kräftiger, tiefgestellter irischer Farm-Terrier mit sehr kleiner weltweiter Zuchtbasis." },
  { id: "bloodhound", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Legendary scent hound whose giant size and drool have kept modern pet registrations below the UK 300-puppy vulnerability threshold.",
    de: "Legendärer Schweiß- und Mantrailing-Hund, dessen Größe und Pflegeaufwand zu sehr niedrigen jährlichen Eintragungszahlen führen." },
  { id: "clumber-spaniel", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Heaviest of the spaniels, prized for methodical cover-hunting and calm household manners, yet rarely seen outside specialist breeders.",
    de: "Schwerster aller Spaniels mit ruhigem Wesen – außerhalb spezialisierter Zuchtstätten kaum noch anzutreffen." },
  { id: "field-spaniel", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "All-purpose black or liver flushing spaniel overshadowed for decades by Cocker and Springer Spaniels.",
    de: "Vielseitiger englischer Jagdspaniel, der über Jahrzehnte im Schatten von Cocker und Springer Spaniel stand." },
  { id: "curly-coated-retriever", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Oldest of the retriever breeds with a weatherproof coat of tight crisp curls, far rarer than its Labrador and Golden cousins.",
    de: "Älteste Retriever-Rasse mit eng gelocktem, wetterfestem Fell – im Gegensatz zu Labrador und Golden Retriever sehr selten." },
  { id: "irish-water-spaniel", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Tallest spaniel with a liver curly coat and smooth 'rat tail', bred for icy Irish waterfowl retrieving.",
    de: "Größter Spaniel mit leberbraunen Locken und unbehaarter „Rattenrute“, gezüchtet für eisige irische Gewässer." },
  { id: "irish-red-and-white-setter", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "The historic predecessor of the solid red Irish Setter, revived from near extinction in the late 20th century.",
    de: "Historischer Vorläufer des einfarbig roten Irish Setters, Ende des 20. Jahrhunderts vor dem Aussterben gerettet." },
  { id: "gordon-setter", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Black-and-tan Scottish bird dog of great stamina that fell below the UK 300-registration threshold.",
    de: "Schwarz-lohfarbener schottischer Vorstehhund mit großer Ausdauer und rückläufigen Zuchtzahlen." },
  { id: "english-setter", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Speckled 'belton' gundog whose numbers declined steeply compared with modern Retrievers and Pointers.",
    de: "Gefleckter englischer Vorstehhund („Belton“), dessen Bestände gegenüber modernen Retrievern stark zurückgegangen sind." },
  { id: "smooth-collie", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Short-coated twin of the Rough Collie; remarkably practical and athletic yet consistently below 100 UK registrations a year.",
    de: "Kurzhaarige Variante des Collies – pflegeleicht und sportlich, aber deutlich seltener als der Langhaar-Collie." },
  { id: "old-english-sheepdog", tier: "vulnerable", authority: "The Kennel Club (Vulnerable Native)",
    en: "Iconic shaggy British drover ('Bobtail') whose heavy coat-care demands pushed UK registrations into the Vulnerable Native category.",
    de: "Berühmter zotteliger Bobtail, dessen aufwendige Fellpflege die jährlichen Welpenzahlen stark sinken ließ." },
  { id: "bearded-collie", tier: "watch", authority: "The Kennel Club (At Watch — 300–450/yr)",
    en: "Bouncy Scottish highland herder now monitored on the UK At Watch list as annual puppy numbers hover just above 300.",
    de: "Lebhafter schottischer Hütehund auf der britischen Beobachtungsliste („At Watch“)." },
  { id: "bull-terrier", tier: "watch", authority: "The Kennel Club (Vulnerable Native — Miniature & Standard monitoring)",
    en: "Distinctive egg-headed British terrier monitored closely by native breed clubs to preserve genetic diversity.",
    de: "Unverwechselbarer britischer Terrier, dessen genetische Vielfalt von Zuchtclubs aktiv begleitet wird." },
  { id: "german-spitz-mittel", tier: "vulnerable", authority: "GEH Rote Liste (Germany — Extrem gefährdet / Stark gefährdet)",
    en: "Germany's traditional Mittelspitz and Großspitz farm watchdogs are listed on the GEH Red List of endangered native domestic breeds.",
    de: "Traditionelle deutsche Hof- und Wachhunde: Mittelspitz und Großspitz stehen auf der Roten Liste der GEH als gefährdete alte Haustierrassen." },
  { id: "norwegian-lundehund", tier: "critical", authority: "Norwegian Kennel Club / Genetic Bottleneck Conservation",
    en: "Unique six-toed puffin hunter that survived a 1960s bottleneck of only 6 dogs; managed globally through careful outcross conservation.",
    de: "Einzigartiger sechszehiger Papageitaucher-Jäger, der in den 1960ern aus nur 6 Hunden gerettet wurde und heute streng zuchtbetreut wird." },
  { id: "chinook", tier: "critical", authority: "UKC / Chinook Owners Association Rare Breed",
    en: "New Hampshire's official state sled dog—at one point down to fewer than 150 living dogs worldwide and still one of America's rarest breeds.",
    de: "Offizieller Schlittenhund von New Hampshire – zeitweise auf unter 150 lebende Hunde geschrumpft und noch immer eine der seltensten US-Rassen." },
  { id: "komondor", tier: "watch", authority: "Hungarian Heritage Breed (Hungarikum) · Low Global Numbers",
    en: "Corded Hungarian livestock guardian protected as national heritage yet rarely bred outside small dedicated lines.",
    de: "Ungarischer Herdenschutzhund mit markantem Zottelfell (Hungarikum) – weltweit nur noch in kleinen Zuchtpopulationen vertreten." },
];

const BY_BREED_ID = Object.fromEntries(WATCHLIST.map((w) => [w.id, w]));
const TIER_MAP = Object.fromEntries(TIERS.map((t) => [t.id, t]));

/** Optional conservation callout rendered on breed profile pages. */
function conservationBanner(breedId, de = false) {
  const item = BY_BREED_ID[breedId];
  if (!item) return "";
  const t = TIER_MAP[item.tier];
  const hubUrl = de ? "/de/bedrohte-rassen/" : "/conservation/";
  return `<div class="cons-banner" style="border-left-color:${t.color};">
    <div class="anat-card-head">
      <span class="anat-badge" style="background:${t.color};">${esc(de ? t.de : t.en)}</span>
      <span class="small muted">${esc(item.authority)}</span>
    </div>
    <p>${esc(de ? item.de : item.en)} <a href="${hubUrl}">${de ? "Alle bedrohten Rassen ansehen →" : "See full rare-breed watchlist →"}</a></p>
  </div>`;
}

function buildConservation({ emit, emitDe }) {
  const validList = WATCHLIST.filter((w) => BY_ID[w.id]);

  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/bedrohte-rassen/" : "/conservation/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Seltene & bedrohte Hunderassen"]] : [["/", "Home"], [url, "Rare & vulnerable breeds"]]);

    const faq = de ? [
      ["Wann gilt eine Hunderasse als „gefährdet“ (Vulnerable Native Breed)?", "Der britische Kennel Club stuft heimische Rassen mit weniger als 300 jährlichen Welpen-Eintragungen als „Vulnerable Native Breed“ ein (300–450 als „At Watch“). In Deutschland führt die GEH (Gesellschaft zur Erhaltung alter und gefährdeter Haustierrassen) alte Hof- und Hütehunde wie Mittel- und Großspitz auf der Roten Liste."],
      ["Warum sind so viele traditionelle Rassen selten geworden?", "Veränderte Lebensweisen (Stadtwohnungen statt Bauernhof), Mode-Trends hin zu wenigen populären Rassen und aufwendige Fellpflege (z. B. Bobtail, Otterhound) ließen die Bestände vieler alter Gebrauchsrassen stark schrumpfen."],
    ] : [
      ["What makes a dog breed a 'Vulnerable Native Breed'?", "The UK Kennel Club classifies native British and Irish breeds with fewer than 300 annual puppy registrations as Vulnerable Native Breeds (and 300–450 as 'At Watch'). Germany's GEH maintains a similar Red List for native farm and herding breeds."],
      ["Why have historic working dog breeds declined?", "Modern urban lifestyles, social-media fashion cycles favouring a handful of popular breeds, and heavy grooming or exercise needs have shrunk the breeding pools of many historic hunting, farm and pastoral breeds."],
    ];
    const fq = faqBlock(faq, de ? "Seltene & bedrohte Hunderassen: häufige Fragen" : "Rare & vulnerable dog breeds: common questions");

    const cardsHtml = validList.map((w) => {
      const b = BY_ID[w.id];
      const t = TIER_MAP[w.tier];
      const nm = de ? D.n(b) : b.name;
      const bUrl = de ? D.breedUrl(b) : b.url;
      const ht = de ? D.H(b.m.h) : L.H(b.m.h);
      return `<article class="card cons-card" data-tier="${w.tier}" style="border-top:3px solid ${t.color};">
        <div class="cons-head">
          <img src="/img/dogs/thumb/${b.id}.webp" alt="${esc(nm)}" loading="lazy" width="76" height="54">
          <div>
            <span class="anat-badge" style="background:${t.color};">${esc(de ? t.de : t.en)}</span>
            <h3><a href="${bUrl}">${esc(nm)}</a></h3>
            <div class="small muted">${esc(ht)} · ${esc(de ? D.originName(b.origin) : b.origin)}</div>
          </div>
        </div>
        <p class="small" style="margin:10px 0 8px;line-height:1.5;">${esc(de ? w.de : w.en)}</p>
        <div class="small muted">${esc(w.authority)}</div>
      </article>`;
    }).join("");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? `Seltene & bedrohte Hunderassen (${validList.length} Rassen auf der Schutzliste)` : `Rare & Vulnerable Native Dog Breeds (${validList.length} Watchlist Profiles)`}</h1>
  <p class="lede">${de
    ? "Viele historische Hunderassen – vom Otterhound und Skye Terrier bis zum deutschen Mittelspitz und Norwegischen Lundehund – stehen heute auf Schutzlisten wie der Kennel-Club-Liste oder der GEH-Roten Liste."
    : "Many historic breeds—from the Otterhound and Skye Terrier to the Norwegian Lundehund and German Mittelspitz—face critically low registration numbers on UK Kennel Club and GEH conservation lists."}</p>
</header>

<section class="card">
  <div class="finder-chips" id="cons-filters" role="group" aria-label="${DE_OR(de, "Gefährdungsstufe", "Conservation tier")}">
    <button type="button" class="f-chip is-on" data-tier="all">${de ? `Alle (${validList.length})` : `All (${validList.length})`}</button>
    ${TIERS.map((t) => {
      const cnt = validList.filter((w) => w.tier === t.id).length;
      return `<button type="button" class="f-chip" data-tier="${t.id}" style="--cc:${t.color}">${esc(de ? t.de : t.en)} (${cnt})</button>`;
    }).join("")}
  </div>
</section>

<div class="cons-grid" id="cons-grid">${cardsHtml}</div>

${fq.html}
<script>(function(){var f=document.getElementById("cons-filters"),g=document.getElementById("cons-grid");if(!f||!g)return;f.addEventListener("click",function(e){var b=e.target.closest("[data-tier]");if(!b)return;var t=b.dataset.tier;f.querySelectorAll("[data-tier]").forEach(function(x){x.classList.toggle("is-on",x===b);});g.querySelectorAll(".cons-card").forEach(function(c){c.hidden=t!=="all"&&c.dataset.tier!==t;});});})();</script>`;

    const title = de
      ? `Seltene & bedrohte Hunderassen: Schutzliste (${validList.length} Rassen)`
      : `Rare & Vulnerable Native Dog Breeds Watchlist (${validList.length} Breeds)`;
    const description = de
      ? "Welche Hunderassen sind vom Aussterben bedroht oder besonders selten? Übersicht nach Kennel Club Vulnerable Native Breeds & GEH Roter Liste."
      : "Discover the rarest and most vulnerable native dog breeds—including the Otterhound, Skye Terrier, Sussex Spaniel, Norwegian Lundehund and German Spitz.";

    const opts = {
      url, current: de ? "/de/rassen/" : "/breeds/", title, description, body,
      ld: [cr.ld, fq.ld],
    };
    if (de) emitDe(url, D.page(opts), 0.75, "/conservation/");
    else emit(url, page(opts), 0.75);
  }
}

function DE_OR(de, a, b) { return de ? a : b; }

module.exports = buildConservation;
module.exports.conservationBanner = conservationBanner;
