/*
 * Interactive Bilingual Dog & Cynology Glossary A–Z (EN + DE)
 * for /glossary/ & /de/hunde-lexikon/.
 */
const L = require("./lib");
const D = require("./de/lang");
const { esc, crumbs, page, faqBlock } = L;

const CATS = [
  { id: "size",   color: "#a7421d", en: "Size & Conformation", de: "Größe & Körperbau" },
  { id: "coat",   color: "#7b4fb5", en: "Coat & Genetics",     de: "Fell & Genetik" },
  { id: "health", color: "#b91c1c", en: "Health & Nutrition",  de: "Gesundheit & Futter" },
  { id: "behav",  color: "#15803d", en: "Behaviour & Training",de: "Verhalten & Training" },
  { id: "org",    color: "#2f6db5", en: "Registries & Sports", de: "Verbände & Sport" },
];

// [id, cat, enTerm, deTerm, enDef, deDef, enLink, deLink]
const TERMS = [
  ["withers", "size", "Withers", "Widerrist", "Highest point of the shoulder blades where a dog's official breed-standard height is measured vertically from the ground.", "Höchster Punkt der Schulterblätter – die offizielle Messstelle für die Schulterhöhe eines Hundes im Rassestandard.", "/articles/how-to-measure-your-dog/", "/de/ratgeber/hund-richtig-messen/"],
  ["stop", "size", "Stop", "Stop (Stirnabsatz)", "The step or indentation between the forehead and the nasal bridge; deep in Boxers and Pugs, nearly flat in Bull Terriers and Collies.", "Der Absatz zwischen Stirn und Nasenrücken – stark ausgeprägt bei Boxer und Mops, kaum sichtbar bei Bullterrier oder Collie.", null, null],
  ["brachycephalic", "size", "Brachycephalic", "Brachycephal (Kurzköpfig)", "Short-muzzled skull shape seen in Pugs, French Bulldogs and Bulldogs; linked to BOAS breathing and heat sensitivity.", "Stark verkürzte Schädelform (z. B. Mops, Französische Bulldogge), oft verbunden mit Atemwegs- und Hitzeempfindlichkeit (BOAS).", "/genetics-health/", "/de/erbkrankheiten/"],
  ["dolichocephalic", "size", "Dolichocephalic", "Dolichocephal (Langschädelig)", "Long, narrow skull and muzzle characteristic of sighthounds like the Borzoi, Afghan Hound, Greyhound and Rough Collie.", "Langer, schmaler Schädel und Fang, typisch für Windhunde (Barsoi, Greyhound, Afghane) und Langhaar-Collies.", "/lineage/", "/de/stammbaum/"],
  ["mesocephalic", "size", "Mesocephalic", "Mesocephal (Mittellangköpfig)", "Balanced, medium-length skull proportions typical of Golden Retrievers, Beagles, Labradors and German Shepherds.", "Ausgewogene, mittellange Kopfform wie bei Labrador, Golden Retriever, Beagle oder Schäferhund.", null, null],
  ["dewclaw", "size", "Dewclaw", "Afterkralle (Wolfskralle)", "Vestigial inner 'thumb' claw set higher up on the front (and sometimes hind) paw; front dewclaws help grip toys and stabilize tight turns.", "Höher angesetzte innere Kralle an den Vorder- (teils auch Hinter-)pfoten; vordere Krallen helfen beim Greifen und in engen Kurven.", null, null],
  ["hock", "size", "Hock", "Sprunggelenk", "The backward-pointing joint on a dog's hind leg—anatomically equivalent to the human ankle.", "Das nach hinten gewinkelte Gelenk am Hinterbein des Hundes – entspricht anatomisch dem menschlichen Knöchel.", null, null],
  ["croup", "size", "Croup", "Kruppe", "The pelvic region at the top rear of the back from hip to tail set; slopes sharply in some show-line shepherds or sits level in terriers.", "Der Beckenbereich am hinteren Rücken vom Hüftknochen bis zum Rutenansatz.", null, null],
  ["brisket", "size", "Brisket (Forechest)", "Vorbrust / Brusttiefe", "Lower chest between the front legs; deep brisket reaching the elbows provides strong lung capacity in sighthounds and sporting dogs.", "Unterer Brustbereich zwischen den Vorderläufen; eine tiefe Brust bis zum Ellenbogen bietet viel Raum für Herz und Lunge.", null, null],
  ["chondrodystrophy", "size", "Chondrodystrophy (CDDY)", "Chondrodystrophie (Kurzbeinigkeit)", "Genetic dwarfism causing short legs with normal-sized bodies (Dachshund, Corgi, Basset), associated with elevated IVDD disc risk.", "Genetisch bedingte Kurzbeinigkeit bei normal langem Rücken (Dackel, Corgi, Basset), gekoppelt an erhöhtes Bandscheibenrisiko (IVDD).", "/genetics-health/", "/de/erbkrankheiten/"],
  ["double-coat", "coat", "Double coat", "Doppeltes Fell (Deckhaar & Unterwolle)", "Weatherproof coat combining a dense insulating undercoat with longer guard hairs (Husky, Golden Retriever, German Shepherd); sheds seasonally ('blowing coat').", "Wetterfestes Fell aus dichter Unterwolle und längerem Deckhaar (Husky, Golden Retriever, Schäferhund) mit starkem saisonalem Fellwechsel.", "/breed-finder/", "/de/rassefinder/"],
  ["blowing-coat", "coat", "Blowing coat", "Fellwechsel (Abhaaren)", "Heavy seasonal shedding (usually spring and autumn) when double-coated breeds drop their dense winter or summer undercoat.", "Starker saisonaler Fellwechsel (meist Frühjahr und Herbst), bei dem Rassen mit Unterwolle massenhaft Wolle abwerfen.", null, null],
  ["merle", "coat", "Merle (M locus)", "Merle-Faktor (M-Lokus)", "Dominant PMEL gene diluting random patches of dark pigment into mottled blue or red merle. Never cross two merles (25% Double-Merle deafness/blindness risk).", "Dominantes PMEL-Gen, das dunkles Pigment fleckig aufhellt (Blue/Red Merle). Niemals Merle × Merle verpaaren (§ 11b TierSchG)!", "/coat-genetics/", "/de/fellfarben-genetik/"],
  ["double-merle", "coat", "Double Merle (M/M)", "Doppel-Merle (Weißtiger)", "Homozygous merle dog from breeding two merle parents; high risk of congenital deafness, blindness and malformed eyes.", "Homozygoter Merle-Hund aus zwei Merle-Eltern mit extrem hohem Risiko für Taubheit, Blindheit und schwere Augendefekte.", "/coat-genetics/", "/de/fellfarben-genetik/"],
  ["brindle", "coat", "Brindle (kbr)", "Gestromt (Brindle)", "Tiger-stripe coat pattern controlled by the kbr allele at the K locus (Boxer, Great Dane, French Bulldog, Whippet).", "Tigerstreifen-Muster durch das kbr-Allel am K-Lokus (Boxer, Deutsche Dogge, Französische Bulldogge, Whippet).", "/coat-genetics/", "/de/fellfarben-genetik/"],
  ["dilution", "coat", "Dilution (d/d — Blue / Isabella)", "Dilution / Farbverdünnung (Blau / Isabella)", "Recessive MLPH gene lightening black pigment to blue/grey and brown pigment to pale Isabella/lilac.", "Rezessives MLPH-Gen, das Schwarz zu Blau/Silbergrau und Braun zu hellem Isabella/Lilac aufhellt.", "/coat-genetics/", "/de/fellfarben-genetik/"],
  ["sable", "coat", "Sable (ay)", "Zobel (Fawn / Sable)", "Golden or tan coat with darker black-tipped hairs, controlled by the dominant ay allele on the Agouti (A) locus.", "Gold- oder rotbraunes Fell mit dunklen Haarspitzen, gesteuert durch das ay-Allel am Agouti-Lokus.", "/coat-genetics/", "/de/fellfarben-genetik/"],
  ["piebald", "coat", "Piebald / Parti-colour", "Scheckung (Piebald)", "Mostly white coat with coloured patches controlled by the S (MITF) spotting locus.", "Überwiegend weißes Fell mit farbigen Platten, gesteuert durch den S-Lokus (MITF).", null, null],
  ["hand-stripping", "coat", "Hand-stripping", "Trimmen (von Hand)", "Grooming technique pulling dead outer wire hair by hand or stripping knife (terriers, schnauzers, wirehaired dachshunds) to preserve harsh texture and colour.", "Pflegetechnik für Rauhaar-Rassen (Terrier, Schnauzer, Rauhaardackel), bei der abgestorbenes Deckhaar ausgezupft wird.", null, null],
  ["hypoallergenic", "coat", "Low-shedding ('Hypoallergenic')", "Wenig haarend („Allergikerfreundlich“)", "No dog is 100% allergen-free (allergens live in dander and saliva), though curly/hair-type breeds like Poodles and Bichons shed far less dander into the home.", "Kein Hund ist 100 % allergenfrei (Allergene sitzen in Hautschuppen und Speichel), aber kaum haarende Rassen wie Pudel verteilen deutlich weniger Haare.", "/breed-finder/", "/de/rassefinder/"],
  ["bcs", "health", "Body Condition Score (WSAVA 1–9)", "Body Condition Score (WSAVA 1–9)", "Standard 9-point veterinary scale grading a dog's body fat by feeling ribs and checking waist & tuck; 4–5 is ideal.", "Standardisierte 9-Punkte-Skala zur Bewertung des Ernährungszustands anhand von Rippen, Taille und Bauchlinie; 4–5 gilt als ideal.", "/calculators/vitals-calories/", "/de/rechner/vitalwerte-kalorien/"],
  ["rer-mer", "health", "RER & MER (Calorie Needs)", "RER & MER (Kalorienbedarf)", "Resting Energy Requirement (70 × kg^0.75) multiplied by a life-stage/activity factor gives Maintenance Energy Requirement (daily kcal).", "Ruheenergiebedarf (70 × kg^0,75) mal Aktivitäts-/Lebensphasen-Faktor ergibt den täglichen Kalorienbedarf (MER).", "/calculators/vitals-calories/", "/de/rechner/vitalwerte-kalorien/"],
  ["gdv", "health", "Bloat / GDV", "Magendrehung (GDV)", "Life-threatening emergency where a dog's stomach fills with gas and twists—highest risk in deep-chested giant breeds (Great Dane, Weimaraner, German Shepherd). Unproductive retching = ER immediately.", "Lebensbedrohlicher Notfall, bei dem sich der Magen aufgast und dreht – höchstes Risiko bei tiefbrüstigen Großrassen. Erfolgloses Würgen = sofort Tierklinik!", "/calculators/vitals-calories/", "/de/rechner/vitalwerte-kalorien/"],
  ["mdr1", "health", "MDR1 Drug Sensitivity", "MDR1-Defekt", "ABCB1 mutation common in Collies, Aussies and Shelties causing severe neurotoxicity from ivermectin and certain routine medications.", "ABCB1-Gendefekt vor allem bei Collies, Aussies und Shelties mit schwerer Unverträglichkeit gegen bestimmte Wurmmittel und Narkotika.", "/genetics-health/", "/de/erbkrankheiten/"],
  ["hd-ed", "health", "Hip & Elbow Dysplasia (HD / ED)", "Hüft- & Ellenbogendysplasie (HD / ED)", "Polygenic developmental joint laxity screened via official OFA, PennHIP or FCI/VDH X-rays of breeding parents.", "Erbliche Gelenkfehlentwicklung, die nicht per DNA-Test, sondern nur durch offizielles Röntgen der Elterntiere bewertet werden kann.", "/genetics-health/", "/de/erbkrankheiten/"],
  ["ivdd", "health", "IVDD (Slipped Disc)", "Bandscheibenvorfall (IVDD)", "Intervertebral Disc Disease causing back pain or hind-limb paralysis, especially prevalent in Dachshunds, Corgis and French Bulldogs.", "Erkrankung der Bandscheiben mit Rückenschmerzen oder Lähmungen, besonders häufig bei Dackeln, Corgis und Französischen Bulldoggen.", "/genetics-health/", "/de/erbkrankheiten/"],
  ["pra", "health", "PRA (Progressive Retinal Atrophy)", "PRA (Progressive Retinaatrophie)", "Inherited progressive blindness detectable in many breeds via DNA panels and annual veterinary eye exams.", "Erbliche fortschreitende Netzhautdegeneration bis zur Erblindung; durch Gentests und Augenuntersuchungen in der Zucht vermeidbar.", "/genetics-health/", "/de/erbkrankheiten/"],
  ["xylitol", "health", "Xylitol (Birch Sugar)", "Xylit (Birkenzucker)", "Sugar substitute found in gum and some peanut butters that triggers rapid, potentially fatal hypoglycaemia and liver failure in dogs.", "Zuckeraustauschstoff in Kaugummis und manchen Lebensmitteln – schon kleinste Mengen verursachen akute Unterzuckerung und Leberversagen.", "/toxic-foods-plants/", "/de/giftige-lebensmittel-pflanzen/"],
  ["theobromine", "health", "Theobromine", "Theobromin", "Bitter alkaloid in cocoa and chocolate that dogs metabolise very slowly; baking and dark chocolate are far more toxic than milk chocolate.", "Alkaloid in Kakao und Schokolade, das Hunde extrem langsam abbauen – Backkakao und dunkle Schokolade sind hochgiftig.", "/toxic-foods-plants/", "/de/giftige-lebensmittel-pflanzen/"],
  ["growth-plates", "health", "Growth Plates (Physes)", "Wachstumsfugen", "Soft cartilage zones at the ends of puppy bones that close between ~9 months (Toy) and ~18–24 months (Giant); avoid repetitive high-impact jumping until closed.", "Weiche Knorpelzonen an den Knochenenden von Welpen, die je nach Größe erst mit 9 bis 24 Monaten schließen – vorher starke Sprungbelastung meiden.", "/calculators/puppy-weight/", "/de/rechner/welpengewicht/"],
  ["calming-signals", "behav", "Calming Signals", "Beschwichtigungssignale", "Subtle dog body language (lip licking, yawning, head turn, whale eye, ground sniffing) used to defuse tension and ask for space.", "Feine Körpersprache (Züngeln, Gähnen, Kopfwegdrehen, Whale Eye, Bodenschnüffeln), mit der Hunde Konflikte vermeiden und Abstand erbitten.", "/body-language/", "/de/koerpersprache/"],
  ["whale-eye", "behav", "Whale Eye", "Whale Eye (Augenweiß)", "Visible crescent of white sclera when a dog turns its head away while keeping its eyes fixed sideways—a classic stress/discomfort warning.", "Sichtbare weiße Sichel am Augenrand bei weggedrehtem Kopf – klares Zeichen für Unwohlsein und Bitte um Abstand.", "/body-language/", "/de/koerpersprache/"],
  ["play-bow", "behav", "Play Bow", "Spielverbeugung (Play Bow)", "Front elbows dropped down with rump raised high—the universal canine invitation to friendly play.", "Vorderkörper tief, Hinterteil hoch – die universelle Einladung des Hundes zum freundlichen Spiel.", "/body-language/", "/de/koerpersprache/"],
  ["resource-guarding", "behav", "Resource Guarding", "Ressourcenverteidigung", "Freezing, hovering, growling or snapping over food bowls, chews, toys or resting spots; addressed safely with trade-up training rather than confrontation.", "Erstarren, Knurren oder Schnappen zur Verteidigung von Futter, Spielzeug oder Liegeplätzen – sicher über Tauschtraining statt Konfrontation bearbeiten.", "/body-language/", "/de/koerpersprache/"],
  ["socialisation", "behav", "Socialisation Window", "Sozialisierungsphase", "Critical early puppy window (~3 to 16 weeks of age) when calm, positive exposure to sounds, people, surfaces and gentle dogs shapes lifelong confidence.", "Prägende frühe Lebensphase (ca. 3.–16. Woche), in der ruhige, positive Umwelterfahrungen die Grundlage für einen sicheren Alltag legen.", "/start-here/", "/de/einstieg/"],
  ["recall", "behav", "Recall", "Rückruf", "The most important safety cue: returning immediately to the handler on voice or whistle even around distractions.", "Das wichtigste Sicherheitssignal im Alltag: sofortiges Zurückkommen auf Ruf oder Pfiff auch unter Ablenkung.", null, null],
  ["prey-drive", "behav", "Prey Drive", "Jagd- / Beutetrieb", "Instinctive urge to spot, stalk, chase or catch moving animals—strongest in sighthounds, terriers, sled dogs and many hunting breeds.", "Angeborener Instinkt zum Aufspüren, Hetzen oder Fangen bewegter Beute – stark ausgeprägt bei Windhunden, Terriern und vielen Jagdhunden.", "/sports/", "/de/hundesport/"],
  ["crate-training", "behav", "Crate Training", "Boxentraining (Hundebox)", "Teaching a dog to view an appropriately sized crate as a safe, calm den for travel, vet recovery or short rest—never as punishment.", "Positiver Aufbau einer passend großen Box als sicherer Rückzugsort für Auto, Reise und Ruhephasen – niemals als Strafe.", "/calculators/crate-size/", "/de/rechner/hundebox-groesse/"],
  ["fci", "org", "FCI (Fédération Cynologique Internationale)", "FCI (Welt-Hundezuchtverband)", "World Canine Organisation headquartered in Belgium covering 98+ countries (including Germany's VDH) and dividing breeds into 10 official FCI groups.", "Internationaler Dachverband des Hundewesens mit Sitz in Belgien (inkl. deutschem VDH), der Hunderassen in 10 offizielle FCI-Gruppen einteilt.", "/breeds/", "/de/rassen/"],
  ["akc", "org", "AKC (American Kennel Club)", "AKC (American Kennel Club)", "Primary US purebred dog registry organising recognised breeds into 7 groups (Sporting, Hound, Working, Terrier, Toy, Non-Sporting, Herding) and running Fast CAT sprint events.", "Wichtigster US-Zuchtverband mit 7 Rassegruppen und Ausrichter der Fast-CAT-Sprintmessungen.", "/about/", "/de/ueber-die-daten/"],
  ["vdh", "org", "VDH (Verband für das Deutsche Hundewesen)", "VDH (Verband für das Deutsche Hundewesen)", "Germany's national FCI member federation overseeing breed standards, health screening (HD/ED) and dog sport championships.", "Deutscher Dachverband für Hundezucht und Hundesport innerhalb der FCI (zuständig u. a. für Zuchtordnungen und HD-/ED-Kontrollen).", "/about/", "/de/ueber-die-daten/"],
  ["fast-cat", "org", "AKC Fast CAT", "Fast CAT (100-Yard-Sprint)", "Timed 100-yard straight-line lure dash open to all breeds, generating the real-world dog sprint speeds featured in our Dog Race simulator.", "Zeitgemessener 100-Yard-Sprint (91,4 m) hinter einem künstlichen Hasen – Datenbasis unseres Hunde-Wettrennens.", "/speed/", "/de/hunde-wettrennen/"],
  ["agility", "org", "Agility", "Agility", "Timed obstacle course sport with jumps, weave poles, tunnels and contact obstacles across four height classes.", "Temporeicher Hindernissport mit Hürden, Slalom, Tunneln und Kontaktzonengeräten in vier Größenklassen.", "/sports/#agility", "/de/hundesport/#agility"],
  ["mantrailing", "org", "Mantrailing", "Mantrailing", "Trailing a specific human's individual scent across urban or woodland terrain using a long line and harness.", "Verfolgen der individuellen Geruchsspur einer bestimmten Person an langer Leine und Geschirr.", "/sports/#mantrailing", "/de/hundesport/#mantrailing"],
  ["canicross", "org", "Canicross", "Canicross", "Cross-country trail running attached to a dog wearing a pulling harness via a shock-absorbing bungee line.", "Geländelauf im Team mit dem Hund im Zuggeschirr und Ruckdämpfer-Leine.", "/sports/#canicross", "/de/hundesport/#canicross"],
  ["clade", "org", "Genetic Clade", "Genetische Klade", "Group of breeds sharing a common ancestral genetic branch—Parker et al. (2017) identified 23 distinct dog breed clades.", "Gruppe von Hunderassen mit gemeinsamer genetischer Abstammungslinie (z. B. die 23 Kladen nach Parker et al., 2017).", "/lineage/", "/de/stammbaum/"],
  ["vulnerable-native", "org", "Vulnerable Native Breed", "Gefährdete heimische Rasse", "Designation by The Kennel Club (UK) for native breeds dropping below 300 annual registrations (parallel to Germany's GEH Red List).", "Schutzstatus des britischen Kennel Club für heimische Rassen unter 300 Welpen/Jahr (analog zur deutschen GEH-Roten Liste).", "/conservation/", "/de/bedrohte-rassen/"],
  ["in-cabin", "org", "In-Cabin Pet Limit", "Flugzeugkabinen-Grenze", "Strictest common airline rule allowing dog + soft carrier under the seat only up to 8 kg (17.6 lb) total, leaving ~6.5 kg for the dog.", "Häufigste europäische Airline-Grenze: Hund + Tasche maximal 8 kg Gesamtgewicht (ca. 6,5 kg für den Hund).", "/calculators/airline-cabin/", "/de/rechner/flugzeugkabine/"],
];

module.exports = function buildGlossary({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/hunde-lexikon/" : "/glossary/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Hunde-Lexikon A–Z"]] : [["/", "Home"], [url, "Dog glossary A–Z"]]);

    const payload = {
      cats: CATS.map((c) => ({ id: c.id, color: c.color, label: de ? c.de : c.en })),
      terms: TERMS.map(([id, cat, enTerm, deTerm, enDef, deDef, enLink, deLink]) => ({
        id, cat,
        term: de ? deTerm : enTerm,
        other: de ? enTerm : deTerm,
        def: de ? deDef : enDef,
        link: de ? deLink : enLink,
      })),
    };

    const faq = de ? [
      ["Kann ich im Hunde-Lexikon auch nach englischen Fachbegriffen suchen?", "Ja! Jeder Eintrag enthält sowohl den deutschen als auch den englischen Fachbegriff (z. B. Widerrist ↔ Withers, Beschwichtigungssignale ↔ Calming Signals, Magendrehung ↔ Bloat/GDV) und lässt sich in beiden Sprachen durchsuchen."],
      ["Wofür brauche ich Begriffe wie Widerrist, BCS oder MDR1?", "Sie begegnen dir überall bei Züchtern, in Tierarztpraxen, in Hundeschulen und bei Airlines. Jeder Eintrag verlinkt direkt in unseren passenden Rechner oder Ratgeber."],
    ] : [
      ["Can I search the glossary in both English and German?", "Yes! Every entry pairs the English and German cynology term (e.g. Withers ↔ Widerrist, Whale Eye ↔ Augenweiß, Bloat/GDV ↔ Magendrehung) so you can search in either language."],
      ["How are glossary entries connected to the rest of the site?", "Key entries link straight into our interactive tools—including the Calorie/BCS Calculator, Toxic Foods Lookup, Coat Genetics Studio, Body Language Lab and Breed Family Tree."],
    ];
    const fq = faqBlock(faq, de ? "Hunde-Lexikon: häufige Fragen" : "Dog glossary: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? `Hunde-Lexikon A–Z (${TERMS.length} wichtige Fachbegriffe Deutsch ↔ Englisch)` : `Dog & Cynology Glossary A–Z (${TERMS.length} Terms, EN ↔ DE)`}</h1>
  <p class="lede">${de
    ? "Von Widerrist, Stop und Brachycephal bis Merle, WSAVA-BCS, MDR1 und Whale Eye – alle zentralen Fachbegriffe rund um Hundegröße, Genetik, Gesundheit und Verhalten."
    : "From withers, stop and brachycephalic to merle, WSAVA BCS, MDR1 and whale eye—plain-English and German definitions of essential dog terms."}</p>
</header>

<div id="glossary-studio"></div>

${fq.html}
<script>window.GLOSSARY_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? `Hunde-Lexikon A–Z: ${TERMS.length} Fachbegriffe (Kynologie, Gesundheit & Genetik)`
      : `Dog & Cynology Glossary A–Z: ${TERMS.length} Essential Terms (EN & DE)`;
    const description = de
      ? `Durchsuchbares zweisprachiges Hunde-Lexikon mit ${TERMS.length} Begriffen zu Körperbau, Fellfarben-Genetik, Gesundheit, Körpersprache und Hundesport.`
      : `Searchable bilingual dog glossary covering ${TERMS.length} key terms across conformation, coat genetics, health, body language, registries and dog sports.`;

    const opts = {
      url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/glossary-lab.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.75, "/glossary/");
    else emit(url, page(opts), 0.75);
  }
};
