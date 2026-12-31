/*
 * Interactive Dog Sports & Activities Matrix (10 global sports, EN + DE)
 * for /sports/ & /de/hundesport/.
 */
const L = require("./lib");
const D = require("./de/lang");
const { BY_ID, esc, crumbs, page, faqBlock } = L;

const SPORTS = [
  {
    id: "agility", color: "#2f6db5", badgeEn: "FCI / AKC · All sizes", badgeDe: "FCI / VDH · Alle Größen",
    sizeEn: "4 jump height classes (Small to Large)", sizeDe: "4 Größenklassen (Small bis Large)",
    breeds: ["border-collie", "shetland-sheepdog", "australian-shepherd", "papillon", "jack-russell-terrier", "miniature-poodle", "belgian-malinois", "australian-kelpie", "vizsla", "pembroke-welsh-corgi"],
    en: { name: "Agility", short: "Agility", summary: "Fast-paced obstacle courses combining jumps, tunnels, weave poles, A-frame and seesaw guided purely by handler voice and body cues.", lookFor: "Agile, athletic build, keen handler focus, light lean frame (healthy joints) and enthusiasm for speed." },
    de: { name: "Agility", short: "Agility", summary: "Tempoträchtiger Hindernisparcours aus Hürden, Tunneln, Slalom, Wand und Wippe – rein über Körpersprache und Hörzeichen geführt.", lookFor: "Wendiger, schlanker Körperbau, hohe Führigkeit, gesunde Gelenke und Freude an Tempo." },
  },
  {
    id: "mantrailing", color: "#3d8b5a", badgeEn: "Nosework · Low impact", badgeDe: "Nasenarbeit · Gelenkschonend",
    sizeEn: "Every size & age (even seniors)", sizeDe: "Alle Größen & Altersklassen (auch Senioren)",
    breeds: ["bloodhound", "beagle", "bavarian-mountain-scent-hound", "basset-hound", "labrador-retriever", "german-shepherd-dog", "dachshund-standard", "english-cocker-spaniel", "weimaraner", "golden-retriever"],
    en: { name: "Mantrailing & Nosework", short: "Mantrailing", summary: "Following a specific person's scent trail through streets, parks or woodland—or searching for hidden target odours (K9 Nose Work).", lookFor: "Any dog with a nose! Mentally exhausting yet gentle on joints, making it ideal for scent hounds, shy dogs, heavy breeds and seniors alike." },
    de: { name: "Mantrailing & Nasenarbeit", short: "Mantrailing", summary: "Verfolgen einer individuellen menschlichen Geruchsspur in Stadt oder Wald – oder gezielte Zielobjektsuche.", lookFor: "Für fast jeden Hund geeignet! Geistig extrem auslastend und gleichzeitig gelenkschonend – perfekt für Laufhunde, unsichere Hunde und Senioren." },
  },
  {
    id: "fastcat", color: "#a7421d", badgeEn: "AKC Fast CAT · Coursing", badgeDe: "Coursing · Windhundsport",
    sizeEn: "Open to all breeds (measured mph/km/h)", sizeDe: "Offen für viele Rassen (Sprint & Coursing)",
    extraLink: { en: ["/speed/", "Open interactive 100-yard Dog Race →"], de: ["/de/hunde-wettrennen/", "Zum interaktiven Hunde-Wettrennen →"] },
    breeds: ["greyhound", "whippet", "borzoi", "saluki", "italian-greyhound", "rhodesian-ridgeback", "vizsla", "doberman-pinscher", "belgian-malinois", "silken-windhound"],
    en: { name: "Lure Coursing & Fast CAT", short: "Coursing / Sprint", summary: "Chasing a mechanised lure across a straight 100-yard dash (Fast CAT) or zig-zag open-field coursing track simulating hare pursuit.", lookFor: "High prey/chase drive, explosive acceleration and lean athletic conditioning. Check real measured sprint times in our Dog Race simulator!" },
    de: { name: "Lure Coursing & Sprintrennen", short: "Coursing / Sprint", summary: "Verfolgung eines künstlichen Hasen auf gerader Sprintstrecke (Fast CAT) oder im freien Gelände-Parcours mit engen Haken.", lookFor: "Ausgeprägter Hetz- und Laufwille, hohe Beschleunigung und sportliche Kondition. Vergleiche echte Sprintzeiten in unserem Hunde-Wettrennen!" },
  },
  {
    id: "canicross", color: "#c2621a", badgeEn: "ICF / VDSV · Endurance", badgeDe: "VDSV / ICF · Zughundesport",
    sizeEn: "Usually 12–40 kg (athletic runners)", sizeDe: "Meist 12–40 kg (ausdauernde Läufer)",
    breeds: ["german-shorthaired-pointer", "siberian-husky", "weimaraner", "vizsla", "belgian-malinois", "australian-shepherd", "border-collie", "alaskan-malamute", "samoyed", "dalmatian"],
    en: { name: "Canicross & Bikejöring", short: "Canicross", summary: "Cross-country trail running or off-road cycling where your dog pulls ahead in a specialised X-back pulling harness attached by a bungee line.", lookFor: "Sustained trotting/galloping stamina, love of pulling into a harness, heat tolerance (run cool mornings!) and mature joints (12–18+ months)." },
    de: { name: "Canicross & Bikejöring", short: "Canicross", summary: "Geländelauf oder Mountainbiken im Team: Der Hund läuft im speziellen Zuggeschirr mit Ruckdämpfer-Leine vorweg.", lookFor: "Hohe Ausdauer, Zugfreude, ausgewachsene Gelenke (ab ca. 12–18 Monaten) und Training bei kühlen Temperaturen." },
  },
  {
    id: "obedience", color: "#7b4fb5", badgeEn: "FCI / AKC · Precision", badgeDe: "FCI / VDH · Präzision",
    sizeEn: "All sizes (from Toy to Giant)", sizeDe: "Alle Größen (von Zwerg bis Riese)",
    breeds: ["border-collie", "golden-retriever", "standard-poodle", "labrador-retriever", "german-shepherd-dog", "belgian-tervuren", "shetland-sheepdog", "papillon", "doberman-pinscher", "rottweiler"],
    en: { name: "Obedience & Rally Obedience", short: "Obedience / Rally", summary: "High-precision heelwork, recalls, retrieves and scent discrimination—or the more relaxed, sign-guided Rally Obedience course.", lookFor: "Eagerness to work closely with a human partner, impulse control and steady concentration around distractions." },
    de: { name: "Obedience & Rally Obedience", short: "Obedience / Rally", summary: "Höchste Präzision bei Fußarbeit, Abruf, Apportieren und Distanzkontrolle – oder der einsteigerfreundliche Schilderparcours im Rally Obedience.", lookFor: "Große Kooperationsbereitschaft („Will to Please“), Konzentration und Freude an feiner Teamarbeit." },
  },
  {
    id: "dock-diving", color: "#0284c7", badgeEn: "NADD · Water sport", badgeDe: "Dock Diving · Wassersport",
    sizeEn: "Medium to Large water lovers", sizeDe: "Mittelgroße bis große Wasserratten",
    breeds: ["labrador-retriever", "belgian-malinois", "chesapeake-bay-retriever", "flat-coated-retriever", "golden-retriever", "whippet", "portuguese-water-dog", "nova-scotia-duck-tolling-retriever", "german-shorthaired-pointer", "standard-poodle"],
    en: { name: "Dock Diving", short: "Dock Diving", summary: "Dogs sprint down a 40-foot dock and launch into a pool chasing a floating bumper, judged by horizontal distance, vertical height or retrieval speed.", lookFor: "Fearless love of water, strong toy drive and powerful hind-end propulsion." },
    de: { name: "Dock Diving (Wasserspringen)", short: "Dock Diving", summary: "Hunde sprinten über einen Steg und springen einem Spielzeug hinterher weit oder hoch ins Wasserbecken.", lookFor: "Begeisterung für Wasser, starker Apportier- und Spieltrieb sowie kräftige Hinterhand." },
  },
  {
    id: "herding", color: "#15803d", badgeEn: "FCI / AKC · Pastoral", badgeDe: "FCI / VDH · Hütesport",
    sizeEn: "Herding breeds (10–38 kg)", sizeDe: "Hütehunde (ca. 10–38 kg)",
    breeds: ["border-collie", "australian-kelpie", "australian-shepherd", "australian-cattle-dog", "german-shepherd-dog", "pembroke-welsh-corgi", "cardigan-welsh-corgi", "bearded-collie", "beauceron", "briard"],
    en: { name: "Herding Trials", short: "Herding", summary: "Guiding sheep, ducks or cattle calmly through gates, pens and sheds—channelling centuries-old pastoral instincts under quiet voice and whistle control.", lookFor: "Natural instinct to gather or drive livestock without gripping, paired with biddability and stamina." },
    de: { name: "Hüten & Treibball", short: "Hüten / Treibball", summary: "Ruhiges, kontrolliertes Führen von Schafen oder Enten über Pfeifsignale – oder als städtische Alternative das gezielte Treiben großer Gymnastikbälle (Treibball).", lookFor: "Natürlicher Hütetrieb, hohe Führigkeit auf Distanz und gute Impulskontrolle." },
  },
  {
    id: "flyball", color: "#d97706", badgeEn: "NAFA / EFC · Team relay", badgeDe: "Flyball · Team-Staffel",
    sizeEn: "Height dog (small) + fast sprinters", sizeDe: "Kleiner Höhenhund + schnelle Sprinter",
    breeds: ["border-collie", "whippet", "jack-russell-terrier", "staffordshire-bull-terrier", "australian-kelpie", "shetland-sheepdog", "belgian-malinois", "beagle", "miniature-poodle", "cairn-terrier"],
    en: { name: "Flyball", short: "Flyball", summary: "Head-to-head 4-dog relay races over four hurdles to trigger a spring-loaded tennis-ball box and race back—the team's smallest dog sets the hurdle height for everyone!", lookFor: "Explosive ball motivation, tight box-turn athleticism and comfort running closely past other dogs." },
    de: { name: "Flyball", short: "Flyball", summary: "Spannende 4er-Staffel über vier Hürden zur Ballmaschine und zurück – der kleinste Hund im Team bestimmt die Sprunghöhe für alle!", lookFor: "Hohe Ballbegeisterung, schnelle Wendigkeit und Verträglichkeit bei hoher Erregung." },
  },
  {
    id: "igp", color: "#475569", badgeEn: "FCI IGP · 3-phase working", badgeDe: "FCI IGP · Gebrauchshund",
    sizeEn: "Large working breeds (25–55 kg)", sizeDe: "Große Gebrauchshunde (25–55 kg)",
    breeds: ["belgian-malinois", "german-shepherd-dog", "rottweiler", "doberman-pinscher", "boxer", "giant-schnauzer", "dutch-shepherd", "beauceron", "bouvier-des-flandres", "airedale-terrier"],
    en: { name: "Working Trials (IGP / Schutzhund)", short: "Working (IGP)", summary: "Three-phase working sport combining precise ground tracking, high-drive obedience and controlled sleeve-work testing nerve stability and release on command.", lookFor: "Confident, stable temperament, strong toy/tug drive, athletic substance and crisp off-switch control." },
    de: { name: "Gebrauchshundesport (IGP)", short: "Gebrauchshund (IGP)", summary: "Dreiteiliger Vielseitigkeitssport aus Fährtenarbeit, Unterordnung und sportlichem Schutzdienst mit Fokus auf Nervenstärke und zuverlässiges Ablassen.", lookFor: "Wesensfester, belastbarer Hund mit starkem Arbeitswillen und sehr guter Kontrollierbarkeit." },
  },
  {
    id: "therapy", color: "#b84276", badgeEn: "Therapy & Assistance", badgeDe: "Besuchs- & Assistenzhund",
    sizeEn: "All sizes (calm, people-loving)", sizeDe: "Alle Größen (ruhig & menschenfreundlich)",
    breeds: ["golden-retriever", "labrador-retriever", "cavalier-king-charles-spaniel", "standard-poodle", "bernese-mountain-dog", "newfoundland", "havanese", "bichon-frise", "pug", "rough-collie"],
    en: { name: "Therapy & Assistance Work", short: "Therapy / Assist", summary: "Visiting hospitals, care homes, schools and reading programmes—or performing trained service tasks for people with disabilities.", lookFor: "Unflappable calm around wheelchairs, crowds and sudden noises, plus gentle, genuine enjoyment of human contact." },
    de: { name: "Therapie- & Besuchshund", short: "Therapie / Besuch", summary: "Einsätze in Seniorenheimen, Schulen, Kliniken oder als ausgebildeter Assistenzhund im Alltag.", lookFor: "Ausgeglichenes, freundliches Wesen, hohe Stresstoleranz gegenüber Rollstühlen/Geräuschen und echte Freude an Menschenkontakt." },
  },
];

module.exports = function buildSports({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/hundesport/" : "/sports/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Hundesport & Aktivitäten"]] : [["/", "Home"], [url, "Dog sports & activities"]]);

    const payload = {
      sports: SPORTS.map((sp) => ({
        id: sp.id,
        color: sp.color,
        badge: de ? sp.badgeDe : sp.badgeEn,
        size: de ? sp.sizeDe : sp.sizeEn,
        extraLink: sp.extraLink ? (de ? sp.extraLink.de : sp.extraLink.en) : null,
        ...(de ? sp.de : sp.en),
        breeds: sp.breeds.filter((id) => BY_ID[id]).map((id) => {
          const b = BY_ID[id];
          return {
            id,
            name: de ? D.n(b) : b.name,
            height: de ? D.H(b.m.h) : L.H(b.m.h),
            weight: de ? D.W(b.m.w) : L.W(b.m.w),
            url: de ? D.breedUrl(b) : b.url,
          };
        }),
      })),
    };

    const faq = de ? [
      ["Ab welchem Alter darf ein Hund mit Sprung- oder Zughundesport beginnen?", "Intensives Springen (Agility, Flyball, Dock Diving) oder Ziehen (Canicross) sollte erst starten, wenn die Wachstumsfugen geschlossen sind – je nach Größe ab etwa 12 Monaten bei kleinen bis 18+ Monaten bei großen Rassen. Nasenarbeit (Mantrailing) und spielerisches Rally Obedience sind dagegen schon im Welpenalter möglich."],
      ["Können auch Mischlinge im Hundesport starten?", "Ja! Fast alle modernen Hundesportarten (Agility, Rally Obedience, Mantrailing, Canicross, Flyball, Fast CAT) stehen Mischlingen und Rassehunden gleichermaßen offen."],
      ["Welcher Hundesport eignet sich für sehr große, schwere oder ältere Hunde?", "Mantrailing, Nasenarbeit, Rally Obedience und Besuchshund-Einsätze fordern den Kopf intensiv, ohne Gelenke durch hohe Sprünge zu belasten."],
    ] : [
      ["At what age can a dog start jumping or pulling sports?", "Full-height jumping (Agility, Flyball, Dock Diving) and pulling (Canicross) should wait until growth plates close—typically around 12 months for small breeds and 18+ months for large/giant breeds. Nosework, Mantrailing and foundation Rally Obedience can start safely as a puppy."],
      ["Can mixed-breed dogs compete in dog sports?", "Yes! Agility, Rally Obedience, Nosework, Canicross, Flyball, Dock Diving and AKC Fast CAT all welcome mixed-breed dogs alongside purebreds."],
      ["What dog sports are best for giant breeds or senior dogs?", "Mantrailing, Scentwork, Rally Obedience and Therapy visits deliver deep mental enrichment without high-impact jumping."],
    ];
    const fq = faqBlock(faq, de ? "Hundesport & Aktivitäten: häufige Fragen" : "Dog sports & activities: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Hundesport & Aktivitäten: 10 Sportarten & passende Hunderassen" : "Dog Sports & Activities Matrix: 10 Sports & Best-Fit Breeds"}</h1>
  <p class="lede">${de
    ? "Von Agility, Mantrailing und Canicross bis Coursing, Dock Diving und Besuchshund – wähle eine Sportart und vergleiche typische Hunderassen direkt im Maßstab."
    : "From Agility, Mantrailing and Canicross to Fast CAT, Dock Diving and Therapy work—explore 10 dog sports and compare classic matching breeds to scale."}</p>
</header>

<div id="sports-studio"></div>

${fq.html}
<script>window.SPORTS_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? "Hundesport & Aktivitäten: 10 Sportarten mit passenden Hunderassen"
      : "Dog Sports & Activities: 10 Canine Sports & Top Breeds Compared";
    const description = de
      ? "Welche Hunderasse passt zu Agility, Mantrailing, Canicross, Obedience, Flyball, Dock Diving, Coursing oder Therapiearbeit? 10 Hundesportarten im interaktiven Überblick."
      : "Explore 10 dog sports—Agility, Mantrailing, Fast CAT, Canicross, Obedience, Dock Diving, Herding, Flyball, IGP and Therapy—and compare top matching breeds to scale.";

    const opts = {
      url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/sports-lab.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.8, "/sports/");
    else emit(url, page(opts), 0.8);
  }
};
module.exports.SPORTS = SPORTS;
