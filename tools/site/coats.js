/*
 * Coat colours: the section on every breed page and the guide at /coat-colours/ (/de/fellfarben/).
 * Data: content/coats.json, one entry per breed:
 *   colours  "<colour id>", optionally "@akc" / "@fci" (only that standard accepts it) and "=English label/German label"
 *   flags    any | nm (no merle) | ukcnm | hound | poodle | mix | iberian (see FLAGS)
 *   note     [English, German]     src  standards the list was checked against
 * Drawings: img/coats/web/<colour id>.webp (tools/gen_coats.py). AKC lists: tools/fetch_coats.py.
 */
const fs = require("fs");
const path = require("path");
const L = require("./lib");
const { esc, BREEDS, BY_ID, crumbs, faqBlock } = L;

const COATS = JSON.parse(fs.readFileSync(path.join(L.ROOT, "content/coats.json"), "utf8"));

// id: [English name, German name, English text, German text]
const FAMILIES = [
  { en: "Solid colours", de: "Einfarbig", colours: {
    black: ["Black", "Schwarz", "Black from nose to tail. In strong sun the coat can fade to a rusty brown.", "Schwarz von Kopf bis Rute. In starker Sonne kann das Fell rostbraun ausbleichen."],
    brown: ["Brown (chocolate, liver)", "Braun (Schoko, Leber)", "Two copies of the brown gene turn all black pigment brown, so the nose is brown too.", "Zwei Kopien des Braun-Gens machen alles schwarze Pigment braun, auch die Nase."],
    white: ["White", "Weiß", "White fur, usually with a dark nose and dark eyes. This is not albinism.", "Weißes Fell, meist mit dunkler Nase und dunklen Augen. Das ist kein Albinismus."],
    cream: ["Cream", "Creme", "A very pale yellow, often with slightly darker ears.", "Ein sehr helles Gelb, oft mit etwas dunkleren Ohren."],
    gold: ["Gold or yellow", "Gold oder Gelb", "Anything from pale straw to deep gold.", "Alles von hellem Stroh bis zu tiefem Gold."],
    red: ["Red", "Rot", "From bright orange-red to dark mahogany.", "Von leuchtendem Orangerot bis zu dunklem Mahagoni."],
    apricot: ["Apricot", "Apricot", "A soft, warm orange, best known from Poodles. It often fades with age.", "Ein weiches, warmes Orange, vor allem vom Pudel bekannt. Es hellt mit dem Alter oft auf."],
    fawn: ["Fawn", "Falb", "Light to dark tan, often with a black mask.", "Helles bis dunkles Gelbbraun, oft mit schwarzer Maske."],
    wheaten: ["Wheaten", "Weizenfarben", "The warm straw colour of ripe wheat, a term used mostly for terriers.", "Das warme Strohgelb von reifem Weizen, ein Begriff vor allem bei Terriern."],
    grey: ["Grey or silver", "Grau oder Silber", "An even grey. Some breeds are born black and turn grey as they grow.", "Ein gleichmäßiges Grau. Manche Rassen werden schwarz geboren und vergrauen erst später."],
    blue: ["Blue", "Blau", "Black softened to slate grey, with a grey nose. In some breeds this dilution is linked to hair loss.", "Zu Schiefergrau aufgehelltes Schwarz, mit grauer Nase. Bei manchen Rassen hängt diese Verdünnung mit Haarausfall zusammen."],
    isabella: ["Isabella or lilac", "Isabella oder Lilac", "Brown softened to a pale grey-beige. In some breeds it is linked to hair loss, like blue.", "Zu hellem Graubeige aufgehelltes Braun. Wie Blau hängt es bei manchen Rassen mit Haarausfall zusammen."],
  } },
  { en: "Shaded and striped coats", de: "Schattiert und gestromt", colours: {
    sable: ["Sable", "Zobel", "Red or gold hairs with black tips, darkest along the back.", "Rote oder goldene Haare mit schwarzen Spitzen, am Rücken am dunkelsten."],
    "wolf-grey": ["Wolf grey (agouti)", "Wolfsgrau (Agouti)", "Each hair has light and dark bands, as on a wolf.", "Jedes Haar ist hell und dunkel gebändert, wie beim Wolf."],
    "pepper-salt": ["Pepper and salt", "Pfeffer-Salz", "Black and white banded hairs that blend into steel grey, best known from Schnauzers.", "Schwarz-weiß gebänderte Haare, die zusammen Stahlgrau ergeben, bekannt vom Schnauzer."],
    brindle: ["Brindle", "Gestromt", "Dark tiger stripes on a lighter coat.", "Dunkle Tigerstreifen auf hellerem Fell."],
  } },
  { en: "Tan points", de: "Mit Abzeichen", colours: {
    "black-tan": ["Black and tan", "Schwarz mit Loh", "Black with tan above the eyes and on the muzzle, chest and legs.", "Schwarz mit Loh über den Augen, an Fang, Brust und Beinen."],
    "black-silver": ["Black and silver", "Schwarz-Silber", "The same pattern, with silver or cream instead of tan.", "Dasselbe Muster, mit Silber oder Creme statt Loh."],
    "brown-tan": ["Brown and tan", "Braun mit Loh", "Brown with tan points and a brown nose.", "Braun mit lohfarbenen Abzeichen und brauner Nase."],
    "blue-tan": ["Blue and tan", "Blau mit Loh", "Slate or steel blue with tan points.", "Schiefer- oder Stahlblau mit lohfarbenen Abzeichen."],
  } },
  { en: "Coats with white", de: "Mit Weiß", colours: {
    "black-white": ["Black and white", "Schwarz-Weiß", "Anything from a few white markings to a white dog with black patches.", "Von wenigen weißen Abzeichen bis zum weißen Hund mit schwarzen Platten."],
    "brown-white": ["Brown and white", "Braun-Weiß", "Brown patches with white, and a brown nose.", "Braune Platten mit Weiß und brauner Nase."],
    "red-white": ["Red, orange or lemon and white", "Rot-, Orange- oder Zitronen-Weiß", "The same pattern in every shade from pale lemon to deep red.", "Dasselbe Muster in allen Tönen von hellem Zitronengelb bis tiefem Rot."],
    "sable-white": ["Sable and white", "Zobel-Weiß", "The Lassie coat: sable with a white collar, chest and legs.", "Das Lassie-Fell: Zobel mit weißem Kragen, weißer Brust und weißen Beinen."],
    "brindle-white": ["Brindle and white", "Gestromt-Weiß", "Brindle with white markings or patches.", "Gestromt mit weißen Abzeichen oder Platten."],
    "blue-white": ["Blue and white", "Blau-Weiß", "Slate blue with white.", "Schieferblau mit Weiß."],
    "grey-white": ["Grey and white", "Grau-Weiß", "Grey on top with a white face, belly and legs, as on many huskies.", "Oben grau, dazu Gesicht, Bauch und Beine weiß, wie bei vielen Huskys."],
    tricolour: ["Tricolour", "Dreifarbig (Tricolor)", "Usually black, tan and white, as on a Bernese Mountain Dog or many Beagles.", "Meist Schwarz, Loh und Weiß, wie beim Berner Sennenhund oder vielen Beagles."],
  } },
  { en: "Patterns", de: "Muster", colours: {
    "blue-merle": ["Blue merle", "Blue Merle", "Black patches on marbled grey. Two merles should never be bred together.", "Schwarze Flecken auf marmoriertem Grau. Zwei Merle-Hunde dürfen nie miteinander verpaart werden."],
    "red-merle": ["Red merle", "Red Merle", "Brown patches on marbled beige: merle on a brown dog.", "Braune Flecken auf marmoriertem Beige: Merle bei einem braunen Hund."],
    harlequin: ["Harlequin", "Harlekin", "In Great Danes, torn black patches on white, made by merle plus a second gene.", "Bei Doggen zerrissene schwarze Flecken auf Weiß, durch Merle und ein zweites Gen."],
    roan: ["Roan, ticked or belton", "Schimmel, getüpfelt oder Belton", "White areas filled with fine coloured hairs or flecks.", "Weiße Bereiche, die mit feinen farbigen Haaren oder Tupfen durchsetzt sind."],
    spotted: ["Spotted", "Getupft", "Clear, round spots on white, the Dalmatian's trademark.", "Klare, runde Tupfen auf Weiß, das Markenzeichen des Dalmatiners."],
  } },
];
const COLOURS = Object.assign({}, ...FAMILIES.map((f) => f.colours));

const FLAGS = {
  any: ["The standard allows almost any colour, so these are only the most common ones.", "Der Standard erlaubt fast alle Farben, hier stehen nur die häufigsten."],
  nm: ["Merle isn't accepted.", "Merle ist nicht zugelassen."],
  ukcnm: ["The UKC allows any colour except merle, so these are only the most common ones.", "Der UKC erlaubt alle Farben außer Merle, hier stehen nur die häufigsten."],
  hound: ["Any recognised hound colour is allowed, so there are more combinations than these.", "Jede anerkannte Houndfarbe ist erlaubt, es gibt also noch mehr Kombinationen."],
  poodle: ["The AKC accepts only solid colours at shows. The FCI also recognises two-coloured, tricolour and brindle Poodles.", "Die FCI erkennt neben einfarbigen auch zweifarbige, dreifarbige und gestromte Pudel an, der AKC auf Ausstellungen nur einfarbige."],
  mix: ["A cross has no breed standard. Puppies can take their colour from either parent, so these are only the most common ones, and many coats lighten with age.", "Für Kreuzungen gibt es keinen Standard. Welpen können die Farbe beider Elternrassen erben, hier stehen nur die häufigsten. Viele hellen mit dem Alter auf."],
  iberian: ["Neither the AKC nor the FCI recognises this breed, so these are its typical colours.", "Weder FCI noch AKC erkennen diese Rasse an, hier stehen die typischen Farben."],
};

const HUB = { en: "/coat-colours/", de: "/de/fellfarben/" };

function parse(token) {
  const [, id, only, label] = token.match(/^([a-z-]+)(?:@(akc|fci))?(?:=(.*))?$/) || [];
  if (!COLOURS[id]) throw new Error(`coats.json: unknown colour in "${token}"`);
  const [en, de] = (label || "").split("/");
  return { id, only, en: en || COLOURS[id][0], de: de || en || COLOURS[id][1] };
}
const PARSED = {};
for (const b of BREEDS) {
  if (!COATS[b.id]) throw new Error(`content/coats.json has no entry for ${b.id}`);
  PARSED[b.id] = COATS[b.id].colours.map(parse);
  // A colour listed twice (black and liver spots) has a second drawing, <id>-2.webp, if the breed has its own.
  PARSED[b.id].forEach((x, i, all) => { x.file = all.findIndex((y) => y.id === x.id) < i ? `${x.id}-2` : x.id; });
}

const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);


function sourceText(c, de) {
  if (!c.src) return "";
  const list = c.src.map((s) => s.replace(/^FCI (\d+)$/, de ? "FCI-Standard Nr. $1" : "FCI standard no. $1").replace(/^(AKC|UKC)$/, de ? "$1-Standard" : "$1 standard"));
  return (de ? "Quellen: " : "Sources: ") + list.join(", ") + ".";
}

// Breeds drawn in their own colours (BREEDS in tools/gen_coats.py): breed id -> folder in img/coats/web.
// The folder is the breed id itself, unless several breeds share one set of drawings.
const SHARED = {
  "toy-poodle": "poodle", "miniature-poodle": "poodle", "medium-poodle": "poodle", "standard-poodle": "poodle",
  "dachshund-standard": "dachshund", "dachshund-miniature": "dachshund",
  "miniature-american-shepherd": "australian-shepherd",
};
const WEB = path.join(__dirname, "../../img/coats/web");
const OWN = {};
for (const b of BREEDS) {
  const dir = SHARED[b.id] || b.id;
  if (!fs.existsSync(path.join(WEB, dir))) continue;
  OWN[b.id] = dir;
  for (const x of PARSED[b.id]) {
    if (!fs.existsSync(path.join(WEB, dir, `${x.file}.webp`))) throw new Error(`No ${dir} drawing for the colour ${x.file}: run tools/gen_coats.py ${dir}/${x.file}`);
  }
}

// name: how the page's own language writes the breed.
function coatSection(b, lang, name) {
  const de = lang === "de";
  const c = COATS[b.id];
  const cols = PARSED[b.id];
  const own = OWN[b.id];
  const merle = cols.some((x) => /merle|harlequin/.test(x.id));
  const cards = cols.map((x) => `<a class="colour-mini" href="${HUB[lang]}#${x.id}"><img src="/img/coats/web/${own ? `${own}/${x.file}` : x.id}.webp" alt="" width="${own ? 240 : 60}" height="${own ? 176 : 44}" loading="lazy" decoding="async"><span>${esc(x[lang])}${x.only ? `<small>${de ? "nur " : ""}${x.only.toUpperCase()}${de ? "" : " only"}</small>` : ""}</span></a>`).join("");
  const text = [...(c.flags || []).map((f) => FLAGS[f][de ? 1 : 0]), ...(c.note ? [c.note[de ? 1 : 0]] : [])].join(" ");
  const drawn = own ? "" : de ? "Die Zeichnungen zeigen jede Farbe am selben Musterhund, nicht an dieser Rasse." : "The drawings show each colour on the same model dog, not on this breed.";
  const split = cols.some((x) => x.only) ? (de ? " „Nur AKC“ oder „nur FCI“ heißt: Nur dieser Verband führt die Farbe im Standard." : " “AKC only” or “FCI only” means just that kennel club lists the colour in its standard.") : "";
  const warn = merle ? `<p>${de ? `<strong>Merle:</strong> Zwei Merle-Hunde dürfen nie miteinander verpaart werden, weil die Welpen taub oder blind sein können. <a href="/de/fellfarben-genetik/">So wird Merle vererbt →</a>` : `<strong>Merle:</strong> two merles should never be bred together, because the puppies can be born deaf or blind. <a href="/coat-genetics/">How merle is inherited →</a>`}</p>` : "";
  return `<h2 id="${de ? "fellfarben" : "colours"}">${de ? `Fellfarben: ${esc(name)}` : `${esc(name)} coat colours`}</h2>
  ${text ? `<p>${esc(text)}</p>` : ""}
  <div class="colour-mini-list${own ? " own" : ""}">${cards}</div>
  ${warn}
  <p class="muted small">${[drawn, split.trim(), sourceText(c, de)].filter(Boolean).join(" ")}</p>
  <p class="inline-links"><a href="${HUB[lang]}">${de ? "Alle Fellfarben im Überblick" : "All dog coat colours explained"} →</a></p>`;
}

function coatFaq(b, lang, q) {
  const de = lang === "de";
  const names = [...new Set(PARSED[b.id].map((x) => x[lang]))].map((s, i) => (i && !de && !/^(Blenheim|Ruby|Isabella|Landseer)/.test(s) ? lowerFirst(s) : s));
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} ${de ? "und" : "and"} ${names[names.length - 1]}` : names[0];
  const flags = (COATS[b.id].flags || []).map((f) => FLAGS[f][de ? 1 : 0]).join(" ");
  return [q, `${list}.${flags ? ` ${flags}` : ""}`];
}

function buildCoatsPage({ emit, emitDe }) {
  const D = require("./de/lang");
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = HUB[lang];
    const N = Object.keys(COLOURS).length;
    const h1 = de ? `Fellfarben beim Hund: ${N} Farben und Muster` : `Dog coat colours: ${N} colours and patterns`;
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Fellfarben"]] : [["/", "Home"], [url, "Coat colours"]]);
    const name = (b) => (de ? D.n(b) : b.name);
    const link = (b) => `<a href="${de ? D.breedUrl(b) : b.url}">${esc(name(b))}</a>`;
    const card = ([id, t]) => {
      const breeds = BREEDS.filter((b) => PARSED[b.id].some((x) => x.id === id)).sort((a, b) => name(a).localeCompare(name(b), lang));
      const n = breeds.length;
      return `<div class="colour-card" id="${id}"><img class="coat-thumb" src="/img/coats/web/${id}.webp" alt="${esc(de ? `Hund in der Fellfarbe ${t[1]}` : `Dog with a ${lowerFirst(t[0])} coat`)}" loading="lazy" decoding="async"><h3>${esc(t[de ? 1 : 0])}</h3><p>${esc(t[de ? 3 : 2])}</p><details><summary>${de ? `${n} ${n === 1 ? "Rasse" : "Rassen"}` : `${n} ${n === 1 ? "breed" : "breeds"}`}</summary><p>${breeds.map(link).join(", ")}</p></details></div>`;
    };
    const fq = faqBlock(de ? [
      ["Welche Fellfarbe ist beim Hund am seltensten?", "Das hängt von der Rasse ab. „Selten“ heißt oft nur, dass die Farbe nicht dem Standard entspricht. Blaue, Lilac- oder Merle-Welpen werden bei manchen Rassen teurer verkauft, obwohl die Farbe dort nicht zugelassen ist und gesundheitliche Risiken mitbringen kann."],
      ["Verändert sich die Fellfarbe von Welpen?", "Ja, bei vielen Rassen. Dalmatiner werden ohne Tupfen geboren, Kerry Blue Terrier schwarz, und viele Pudel und Doodles hellen in den ersten Jahren auf."],
      ["Sagt die Fellfarbe etwas über das Wesen aus?", "Darauf solltest du dich nicht verlassen. Rasse, Zuchtlinie, Aufzucht und Erziehung sagen viel mehr aus."],
    ] : [
      ["What is the rarest dog coat colour?", "It depends on the breed. “Rare” often just means the colour isn't in the breed standard. Blue, lilac or merle puppies of some breeds are sold for more, even though the colour isn't accepted and can bring health risks."],
      ["Do puppies change colour as they grow?", "Yes, in many breeds. Dalmatians are born without spots, Kerry Blue Terriers are born black, and many Poodles and doodles lighten over their first years."],
      ["Does coat colour affect temperament?", "Don't rely on it. Breed, breeding line, upbringing and training tell you far more."],
    ], de ? "Häufige Fragen zu Fellfarben" : "Coat colours: common questions");
    const body = `${cr.html}
<header class="page-head"><h1>${h1}</h1><p class="lede">${de
      ? "Alle Farben am selben Musterhund, damit du nur die Farbe vergleichst. Dazu die Rassen, bei denen sie vorkommt."
      : "Every colour on the same model dog, so the coat is the only thing that changes, with the breeds that come in it."}</p></header>
<nav class="page-toc" aria-label="${de ? "Auf dieser Seite" : "On this page"}">${FAMILIES.map((f, i) => `<a href="#f${i + 1}">${f[lang]}</a>`).join("")}</nav>
${FAMILIES.map((f, i) => `<section id="f${i + 1}"><h2 class="sec-h">${f[lang]}</h2><div class="colour-grid">${Object.entries(f.colours).map(card).join("")}</div></section>`).join("\n")}
<p class="muted small">${de
      ? "Die Rassenlisten folgen den Standards von FCI, AKC und UKC. Bei Rassen, die fast jede Farbe erlauben, sind nur die häufigsten aufgeführt. Kreuzungen haben keinen Standard, dort stehen typische Farben."
      : "Breed lists follow the AKC, FCI and UKC standards. For breeds that allow almost any colour, only the most common ones are listed. Crosses have no standard, so theirs are typical colours."}</p>
<p class="inline-links"><a href="${de ? "/de/fellfarben-genetik/" : "/coat-genetics/"}">${de ? "Welche Farben bekommen die Welpen? Zum Genetik-Rechner" : "Which colours will the puppies be? Try the genetics calculator"} →</a></p>
${fq.html}`;
    const opts = { url, current: de ? "/de/rassen/" : "/breeds/", body, ld: [cr.ld, fq.ld],
      title: de ? "Fellfarben beim Hund: alle Farben und Muster mit Rassen" : "Dog Coat Colours: Every Colour & Pattern, With Breeds",
      description: de ? `${N} Fellfarben und Muster beim Hund, alle am selben Musterhund gezeichnet: von Schwarz und Falb bis Merle und gestromt, mit den passenden Rassen.` : `${N} dog coat colours and patterns drawn on the same dog, from black and fawn to merle and brindle, with the breeds that come in each.` };
    if (de) emitDe(url, D.page(opts), 0.8, HUB.en);
    else emit(url, L.page(opts), 0.8);
  }
}

module.exports = { coatSection, coatFaq, buildCoatsPage };
