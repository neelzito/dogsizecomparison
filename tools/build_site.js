#!/usr/bin/env node
/*
 * Builds the static content pages from js/breeds.js and content/*.md:
 *   /breeds/…, /compare/…, /sizes/…, /groups/…, /origins/…,
 *   /articles/…, /calculators/…, /about/, sitemap.xml
 * and refreshes the generated parts of index.html (via build_seo.js) plus its
 * top bar and footer.
 *
 * Run after changing breed data or content:  node tools/build_site.js
 * Generated folders are wiped and rewritten on every run, so edit the
 * generator or content/ rather than the HTML output.
 */
const L = require("./site/lib");
const { place } = L;
const { fs, path, ROOT, esc, avg, round, list, pct, aName, H, W, H1, W1, FT, cm, inch, kg, lb, life, BREEDS, BY_ID, N, TRAIT_KEYS, TRAIT_INFO, BEHAV_KEYS, BEHAV_INFO,
  SIZES, SIZE_INFO, GROUPS, groupUrl, groupLabel, sizeUrl, sizeWord, COUNTRIES, countryUrl, cabin, CABIN, CABIN_MAX_DOG,
  share, nearest, bodyLandmark, bodyUnits, MALE, FEMALE, COLORS, scene, markdown, frontMatter, crumbs, page,
  breedCard, breedGrid, toolLink, spanH, spanW, faqBlock, slug, growthRows } = L;
const { PAIRS_CURATED, PAIRS_KEEP, GROUP_TEXT, COUNTRY_ADJ } = require("./site/content-data");
const AIRLINES = require(path.join(ROOT, "content/airlines.json"));
const { vsWolf, vsCoyote } = require("./site/wild");
const SPEED = require("./site/speed");
const { lookalikeLink, compareExtra } = require("./site/article-blocks");
const { conservationBanner } = require("./site/conservation");

const OUT_DIRS = ["breeds", "compare", "sizes", "groups", "origins", "articles", "calculators", "about", "legal-notice", "suggest-a-breed", "breed-finder", "breed-quiz", "photo-credits", "posters", "wolves", "speed", "lookalikes", "guess-the-breed", "toxic-foods-plants", "embed", "widget", "body-language", "lineage", "coat-genetics", "coat-colours", "genetics-health", "sports", "conservation", "glossary", "start-here", "de"];
const REPO = "neelzito/dogsizecomparison";
const pages = []; // { url, html, priority }
const emit = (url, html, priority = 0.6) => pages.push({ url, html, priority });
const groupSlugOf = (g) => L.groupSlug(g);
const today = new Date().toISOString().slice(0, 10);

// ======================================================================
// Comparison pairs
// ======================================================================
const pairKey = (a, b) => [a, b].sort().join("|");
const PAIRS = [];
const seenPairs = new Set();
function addPair(a, b, curated) {
  if (!BY_ID[a] || !BY_ID[b]) throw new Error(`unknown breed in pair ${a} / ${b}`);
  const k = pairKey(a, b);
  if (a === b || seenPairs.has(k)) return;
  seenPairs.add(k);
  PAIRS.push({ a: BY_ID[a], b: BY_ID[b], curated, url: `/compare/${a}-vs-${b}/` });
}
PAIRS_CURATED.forEach(([a, b]) => addPair(a, b, true));
PAIRS_KEEP.forEach(([a, b]) => addPair(a, b, false));
// every breed gets at least its closest same-group neighbour
for (const b of BREEDS) {
  const [n] = nearest(b, 1, (x) => x.group === b.group);
  if (n) addPair(...[b.id, n.id].sort(), false);
}
const PAIRS_BY_BREED = {};
for (const p of PAIRS) for (const x of [p.a, p.b]) (PAIRS_BY_BREED[x.id] ||= []).push(p);
const other = (p, b) => (p.a === b ? p.b : p.a);

// reference dog used next to a breed on its page
// ---------- social preview images (rendered by tools/build_og.py) ----------
const OG_JOBS = [];
const rng = (r, f, u) => (f(r[0]) === f(r[1]) ? `${f(r[0])} ${u}` : `${f(r[0])}–${f(r[1])} ${u}`);
const ogDog = (b, hCm, name, sub, color, muted = false) => {
  const s = L.shapeOf(b);
  return { img: `img/dogs/web/${b.id}.webp`, maxX: +s.maxX.toFixed(4), maxY: +s.maxY.toFixed(4), hCm: +hCm.toFixed(2), name, sub, color, muted };
};
function ogJob(job) {
  if (job.dogs.some((g) => !fs.existsSync(path.join(ROOT, g.img)))) return undefined; // no illustration yet: keep the default image
  OG_JOBS.push(job);
  return "/" + job.out;
}
function breedOg(b, ref) {
  const sexLine = (s, lbl) => [[`${lbl}  ${rng(b[s].h, cm, "cm")} · ${rng(b[s].w, kg, "kg")}`, "fact"], [`${rng(b[s].h, inch, "in")} · ${rng(b[s].w, lb, "lb")}`, "small"]];
  return ogJob({
    out: `img/og/breeds/${b.id}.png`, kind: "breed", kicker: "Dog breed size", title: b.name,
    lines: [...(b.sameSexes ? sexLine("m", "Adults") : [...sexLine("m", "Males"), ...sexLine("f", "Females")]),
      [`${b.size} · ${b.group === "Designer / Mixed" ? "Designer breed" : `${b.group} group`}`, "small"]],
    dogs: [ogDog(b, avg(b.m.h), b.name, `${cm(avg(b.m.h))} cm · ${kg(avg(b.m.w))} kg`, "#c2562b"),
      ogDog(ref, avg(ref.m.h), ref.name, `${cm(avg(ref.m.h))} cm · ${kg(avg(ref.m.w))} kg`, "#8c857a", true)],
  });
}
function compareOg(A, B, url) {
  return ogJob({
    out: `img/og${url.replace(/\/$/, "")}.png`, kind: "compare", kicker: "", title: `${A.name} vs ${B.name}`,
    lines: [["Drawn to scale", "fact"], ["average adult males", "fact"]],
    dogs: [A, B].map((x, i) => ogDog(x, avg(x.m.h), x.name, `${cm(avg(x.m.h))} cm (${inch(avg(x.m.h))} in) · ${kg(avg(x.m.w))} kg`, COLORS[i])),
  });
}

const refFor = (b) => (b.id === "labrador-retriever" ? BY_ID["golden-retriever"] : BY_ID["labrador-retriever"]);

// ======================================================================
// Breed pages
// ======================================================================
const sizeLifeAvg = Object.fromEntries(SIZES.map((s) => { const bs = BREEDS.filter((b) => b.size === s); return [s, bs.reduce((t, b) => t + b.lifeAvg, 0) / bs.length]; }));

const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const byHeight = [...BREEDS].sort((a, b) => b.hAvg - a.hAvg);
const byWeight = [...BREEDS].sort((a, b) => b.wAvg - a.wAvg);
/** "the tallest", "the 3rd tallest", "the 2nd shortest" or null in the middle of the field */
function heightRank(b) {
  const i = byHeight.indexOf(b) + 1, j = N - i + 1;
  if (i <= 10) return i === 1 ? "the tallest" : `the ${ordinal(i)} tallest`;
  if (j <= 10) return j === 1 ? "the shortest" : `the ${ordinal(j)} shortest`;
  return null;
}
function breedIntro(b) {
  const hS = share(b, "hAvg"), wS = share(b, "wAvg");
  const s = [];
  s.push(`The ${b.name} is ${L.article(sizeWord(b))} ${sizeWord(b)} dog breed from ${place(b.origin)}, in ${groupLabel(b.group)}.`);
  s.push(b.sameSexes
    ? `Adults stand ${H(b.m.h)} at the shoulder and weigh ${W(b.m.w)}; the breed standard gives the same range for males and females.`
    : `Males stand ${H(b.m.h)} at the shoulder and weigh ${W(b.m.w)}. Females stand ${H(b.f.h)} and weigh ${W(b.f.w)}.`);
  const rk = heightRank(b);
  if (rk) s.push(`On average that makes it ${rk} of the ${N} breeds on this site.`);
  else {
    const wi = byWeight.indexOf(b) + 1, wj = N - wi + 1;
    const heavy = wi <= 10 ? `it is ${wi === 1 ? "the heaviest" : `the ${ordinal(wi)} heaviest`} breed` : wj <= 10 ? `it is ${wj === 1 ? "the lightest" : `the ${ordinal(wj)} lightest`} breed` : `it is heavier than ${pct(wS)}`;
    s.push(`On average it is taller than ${pct(hS)} of the ${N} breeds on this site, and ${heavy}.`);
  }
  return s.join(" ");
}
function lifeText(b) {
  const d = b.lifeAvg - sizeLifeAvg[b.size];
  const rel = Math.abs(d) < 0.6 ? `about average for ${b.size.toLowerCase()} breeds` : `${d > 0 ? "longer" : "shorter"} than the ${round(sizeLifeAvg[b.size], 1)}-year average for ${b.size.toLowerCase()} breeds`;
  return `Typical life expectancy is ${life(b.life)}, ${rel}.`;
}
function cabinText(b) {
  const c = cabin(b);
  if (c === "yes") return `At ${W(spanW(b))}, it fits even the strictest airline cabin rule, where dog and carrier together may weigh ${CABIN.limitKg} kg (17.6 lb).`;
  if (c === "some") return `Lighter individuals fit airline cabin limits of ${CABIN.limitKg} kg (17.6 lb) for dog and carrier; heavier ones need an airline that weighs only the carrier size, or travel in the hold.`;
  if (b.size === "Small" || b.size === "Medium") return `It is too heavy for airlines that cap dog and carrier at ${CABIN.limitKg} kg (17.6 lb), so it usually flies in the hold unless the airline only checks the carrier size.`;
  return "";
}
function sexText(b) {
  if (b.sameSexes) return "";
  const dh = avg(b.m.h) - avg(b.f.h), dw = avg(b.m.w) / avg(b.f.w) - 1;
  if (Math.abs(dh) < 0.5 && Math.abs(dw) < 0.03) return `Males and females are practically the same size.`;
  const hPart = Math.abs(dh) < 0.5 ? "about the same height as" : `${round(Math.abs(dh), 1)} cm (${inch(Math.abs(dh))} in) ${dh >= 0 ? "taller than" : "shorter than"}`;
  const wPart = Math.abs(dw) < 0.03 ? "weighs about the same" : `is ${pct(Math.abs(dw))} ${dw >= 0 ? "heavier" : "lighter"}`;
  return `An average male is ${hPart} an average female and ${wPart}.`;
}

const cmR = (r) => H(r).split(" (")[0];
// "Compared to a human": share of a 175 cm adult's height, body landmark, feet, and a 120 cm child.
function humanText(b) {
  const hm = avg(b.m.h), hf = avg(b.f.h);
  const s = [];
  s.push(`Next to a 175 cm (5′9″) adult, an average ${b.sameSexes ? "" : "male "}${b.name} stands ${H1(hm)} at the shoulder: ${pct(hm / 175)} of the person's height, reaching ${bodyLandmark(hm)}.`);
  if (!b.sameSexes) s.push(`An average female, at ${H1(hf)}, reaches ${bodyLandmark(hf)}.`);
  s.push(`In feet, ${b.sameSexes ? "adults stand" : "males stand"} ${FT(b.m.h)} tall at the shoulder${b.sameSexes ? "" : ` and females ${FT(b.f.h)}`}.`);
  s.push(`Next to a 120 cm (3′11″) child, about seven years old, the shoulder comes to ${bodyLandmark(hm, 120)}. The head sits higher than the shoulder, so the dog looks taller than these numbers suggest.`);
  return s.join(" ");
}
// Puppy weight-by-age table from the growth curve of the breed's size class.
function growthTable(b) {
  const age = (wk) => (wk < 16 ? `${wk} weeks` : wk === 104 ? "2 years" : `${Math.round(wk / 4.345)} months`);
  const rows = growthRows(b);
  const head = b.sameSexes ? `<th>Weight</th>` : `<th class="sex-m">♂ Male</th><th class="sex-f">♀ Female</th>`;
  const body = rows.map((r) => `<tr><td>${age(r.wk)}${r.s >= 1 ? " (adult)" : ""}</td><td>${W(r.m)}</td>${b.sameSexes ? "" : `<td>${W(r.f)}</td>`}</tr>`).join("");
  return `<div class="table-scroll"><table class="data-table"><thead><tr><th>Age</th>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// Real photo from Wikimedia Commons (tools/fetch_photos.py), with the credit the licence requires.
function photoFigure(b) {
  const p = b.photo;
  if (!p) return "";
  return `<figure class="breed-photo">
    <img src="${p.src}" width="${p.width}" height="${p.height}" alt="${esc(`${b.name} — ${sizeWord(b)} ${b.group === "Designer / Mixed" ? "designer" : b.group.toLowerCase()} dog breed`)}" loading="eager" decoding="async">
    <figcaption>${photoCredit(p)}</figcaption>
  </figure>`;
}

const photoCredit = (p) => {
  const lic = p.licenseUrl ? `<a href="${esc(p.licenseUrl)}" rel="license noopener" target="_blank">${esc(p.license)}</a>` : esc(p.license);
  return `Photo: <a href="${esc(p.source)}" rel="noopener" target="_blank">${esc(p.artist)}</a>, ${lic}, via Wikimedia Commons`;
};
// schema.org ImageObject with the licence details Google shows for image results.
const photoLd = (b) => b.photo && {
  "@type": "ImageObject", contentUrl: L.SITE + b.photo.src, width: b.photo.width, height: b.photo.height,
  name: `${b.name}`, creditText: b.photo.artist, creator: { "@type": "Person", name: b.photo.artist },
  license: b.photo.licenseUrl || undefined, acquireLicensePage: b.photo.source, copyrightNotice: `${b.photo.artist}, ${b.photo.license}`,
};
// Both breeds' photos side by side on comparison pages.
function comparePhotos(A, B) {
  if (!A.photo || !B.photo) return "";
  const fig = (x) => `<figure><a href="${x.url}"><img src="${x.photo.src}" width="${x.photo.width}" height="${x.photo.height}" alt="${esc(`${x.name} — ${sizeWord(x)} dog breed`)}" decoding="async"></a><span class="cmp-name"><a href="${x.url}">${esc(x.name)}</a></span><figcaption>${photoCredit(x.photo)}</figcaption></figure>`;
  return `<div class="cmp-photos">${fig(A)}${fig(B)}</div>`;
}

// "At a glance" ratings on breed pages: behaviour & temperament first, then lifestyle, exercise, cost & honest trade-offs.
function traitsCard(b) {
  const t = b.traits;
  const bh = b.behav;
  const r = L.breedReality(b, "en");
  const dotsRow = (lbl, val, txt) => `<li><span class="tr-k">${lbl}</span><span class="tr-v"><span class="dots" aria-hidden="true">${[1, 2, 3].map((i) => `<i${i <= val ? ' class="on"' : ""}></i>`).join("")}</span>${txt}</span></li>`;
  const behavRows = BEHAV_KEYS.map((k) => dotsRow(BEHAV_INFO[k].label, bh[k], BEHAV_INFO[k].vals[bh[k] - 1])).join("");
  const lifeRows = TRAIT_KEYS.map((k) => dotsRow(TRAIT_INFO[k].label, t[k], TRAIT_INFO[k].vals[t[k] - 1])).join("");
  const extraRows = `<li><span class="tr-k">Daily exercise</span><span class="tr-v">${r.exercise}</span></li><li><span class="tr-k">Est. monthly cost</span><span class="tr-v"><a href="/calculators/dog-cost/#breed=${b.id}">${r.cost}</a></span></li>`;
  const tradeHtml = r.tradeoffs.length ? `<ul class="tradeoff-list">${r.tradeoffs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  return `<div class="card traits"><h2>${esc(b.name)}: behaviour &amp; lifestyle</h2>
  <p class="behav-subhead" style="margin-top:0;padding-top:0;border-top:0;">Temperament &amp; behaviour</p>
  <ul class="trait-list">${behavRows}</ul>
  <p class="behav-subhead">Home, care &amp; daily life</p>
  <ul class="trait-list">${lifeRows}${extraRows}</ul>${tradeHtml}
  <p class="muted small">General breed tendencies; individual dogs vary.</p>
  <p><a href="/breed-finder/?size=${b.size.toLowerCase()}&amp;energy=${t.energy}">Find breeds like this in the breed finder →</a></p></div>`;
}

// Measured sprint speed (AKC Fast CAT) for a breed page: section, FAQ answer, fact tile, race link.
function breedSpeed(b, ref) {
  const s = SPEED.forBreed(b);
  if (!s) return null;
  const K = (v) => v.toFixed(1);
  const race = s.rank ? `/speed/?b=${b.id},${ref.id}` : null;
  const art = "/articles/fastest-dog-breeds/";
  const fast = s.rank === 1 ? "the fastest" : `the ${ordinal(s.rank)} fastest`;
  const text = s.rank
    ? `In the AKC's Fast CAT, a timed 100-yard sprint, the breed's ten fastest dogs averaged ${K(s.top10)} km/h (${K(s.top10Mph)} mph) in ${s.year}, and the fastest single dog ${K(s.top)} km/h. That makes the ${b.name} ${fast} of the ${s.of} breeds measured, and ${s.beatsBolt ? "faster" : "slower"} over 100 yards than Usain Bolt at his world-record pace (37.6 km/h).`
    : `Only ${s.n === 1 ? "one dog" : `${s.n} dogs`} of the breed ${s.n === 1 ? "was" : "were"} ranked in the AKC's Fast CAT, a timed 100-yard sprint, in ${s.year}: too few for a reliable breed average. ${s.n === 1 ? "That dog" : "The fastest"} averaged ${K(s.top)} km/h (${K(s.topMph)} mph) over its three best runs.`;
  return {
    race,
    section: `<h2 id="speed">How fast is ${aName(b)}?</h2>
  <p>${esc(text)}</p>
  <p class="inline-links">${race ? `<a href="${race}">Race the ${esc(b.name)} against the ${esc(ref.name)} →</a> · ` : ""}<a href="${art}">The fastest dog breeds</a>${s.beatsBolt ? ` · <a href="/articles/can-you-outrun-a-dog/">Can you outrun a dog?</a>` : ""}${s.rank && s.rank <= 10 ? ` · <a href="/articles/can-a-dog-outrun-a-bear/">Dog vs bear speed</a>` : ""}${s.rank && s.rank <= 5 ? ` · <a href="/articles/greyhound-vs-cheetah/">Greyhound vs cheetah</a>` : ""}</p>`,
    faq: [`How fast can ${aName(b)} run?`, s.rank
      ? `The breed's ten fastest dogs in the ${s.year} AKC Fast CAT rankings averaged ${K(s.top10)} km/h (${K(s.top10Mph)} mph) over a timed 100-yard sprint, and the fastest single dog ${K(s.top)} km/h. That is ${fast} of the ${s.of} breeds measured.`
      : `Only ${s.n === 1 ? "one dog" : `${s.n} dogs`} of the breed ${s.n === 1 ? "was" : "were"} timed in the ${s.year} AKC Fast CAT rankings. ${s.n === 1 ? "That dog" : "The fastest"} averaged ${K(s.top)} km/h (${K(s.topMph)} mph) over 100 yards.`],
    fact: ["Sprint speed", s.rank
      ? `<a href="#speed">${K(s.top10)} km/h</a><span class="fact-sub">${ordinal(s.rank)} of ${s.of}</span>`
      : `<a href="#speed">${K(s.top)} km/h</a><span class="fact-sub">fastest dog timed</span>`],
  };
}

const COATS = require("./site/coats");
function breedPage(b) {
  const url = b.url;
  const ref = refFor(b);
  const sexes = b.sameSexes ? [["m", "Adult"]] : [["m", "Male"], ["f", "Female"]];
  const dogs = sexes.map(([s, lbl]) => ({ b, hCm: avg(b[s].h), label: `${b.name}${b.sameSexes ? "" : ` ${s === "m" ? "♂" : "♀"}`}`, sub: `${cm(avg(b[s].h))} cm · ${kg(avg(b[s].w))} kg`, color: s === "m" ? MALE : FEMALE, dashed: s === "f" }));
  dogs.push({ b: ref, hCm: avg(ref.m.h), label: `${ref.name} ♂`, sub: `${cm(avg(ref.m.h))} cm · ${kg(avg(ref.m.w))} kg`, color: "#8c857a" });
  const similar = nearest(b, 6);
  const sameGroup = BREEDS.filter((x) => x.group === b.group && x !== b).sort((x, y) => L.distance(b, x) - L.distance(b, y)).slice(0, 12);
  const pairs = PAIRS_BY_BREED[b.id] || [];
  const custom = path.join(ROOT, "content/breeds", `${b.id}.md`);
  const handWritten = fs.existsSync(custom) ? markdown(frontMatter(fs.readFileSync(custom, "utf8")).body) : "";
  const cr = crumbs([["/", "Home"], ["/breeds/", "Breeds"], [sizeUrl(b.size), `${b.size} dogs`], [url, b.name]]);
  const c = cabin(b);
  const cu = countryUrl(b.country);
  const sp = breedSpeed(b, ref);
  const og = breedOg(b, ref);

  const faq = [
    [`How big does ${aName(b)} get?`, b.sameSexes
      ? `An adult ${b.name} stands ${H(b.m.h)} tall at the shoulder (withers) and weighs ${W(b.m.w)}.`
      : `A fully grown male ${b.name} stands ${H(b.m.h)} at the shoulder (withers) and weighs ${W(b.m.w)}. Females stand ${H(b.f.h)} and weigh ${W(b.f.w)}.`],
    [`How tall is ${aName(b)} in feet?`, b.sameSexes
      ? `An adult ${b.name} stands ${FT(b.m.h)} tall at the shoulder (${cmR(b.m.h)}). Next to a 5′9″ adult, that reaches ${bodyLandmark(avg(b.m.h))}.`
      : `A male ${b.name} stands ${FT(b.m.h)} tall at the shoulder (${cmR(b.m.h)}) and a female ${FT(b.f.h)} (${cmR(b.f.h)}). Next to a 5′9″ adult, an average male reaches ${bodyLandmark(avg(b.m.h))}.`],
    [`Is ${aName(b)} a small, medium or large dog?`, `With an average weight of about ${W1(b.wAvg)}, the ${b.name} counts as ${L.article(b.size)} ${b.size.toLowerCase()} dog breed on this site (${b.size.toLowerCase()} = ${SIZE_INFO[b.size].limit} on average). ${heightRank(b) ? `It is ${heightRank(b)} of the ${N} breeds listed.` : `It is taller than ${pct(share(b, "hAvg"))} of the ${N} breeds listed.`}`],
    [`How long does ${aName(b)} live?`, `${lifeText(b)}`],
    COATS.coatFaq(b, "en", `What colours does ${aName(b)} come in?`),
    [`Can ${aName(b)} fly in the airplane cabin?`, c === "yes" ? `Usually yes. ${cabinText(b)} Check your airline's rules and carrier size limits before booking.`
      : c === "some" ? `Sometimes. ${cabinText(b)} Rules vary by airline, so check before booking.`
      : `Usually not. A ${b.name} weighs ${W(spanW(b))}, well over the ${CABIN.limitKg} kg (17.6 lb) cabin limit many airlines set for dog and carrier, and is too big for an under-seat carrier. Most airlines fly dogs this size in the hold (cargo).`],
    ...(sp ? [sp.faq] : []),
  ];
  const fq = faqBlock(faq, `${b.name} size: common questions`);

  const facts = [
    ["Height", b.sameSexes ? H(b.m.h) : `♂ ${H(b.m.h)}<br>♀ ${H(b.f.h)}`],
    ["Weight", b.sameSexes ? W(b.m.w) : `♂ ${W(b.m.w)}<br>♀ ${W(b.f.w)}`],
    ["Size class", `<a href="${sizeUrl(b.size)}">${b.size}</a>`],
    ["Group", `<a href="${groupUrl(b.group)}">${esc(b.group)}</a>`],
    ["Origin", cu ? `<a href="${cu}">${esc(b.origin)}</a>` : esc(b.origin)],
    ["Life span", life(b.life)],
    ["Airplane cabin", c === "yes" ? `<span class="cabin cabin-yes">✈ Fits</span>` : c === "some" ? `<span class="cabin cabin-some">✈ Lighter dogs</span>` : `Over ${CABIN.limitKg} kg limit`],
    ["Height rank", `${ordinal(byHeight.indexOf(b) + 1)} of ${N}`],
    ...(sp ? [sp.fact] : []),
  ];
  const SRC_NAME = { AKC: "American Kennel Club (AKC)", FCI: "FCI", UKC: "United Kennel Club (UKC)", PTCA: "PTCA", RSCE: "Real Sociedad Canina de España (RSCE)", Xunta: "official Galician (Xunta de Galicia)", VDH: "German Kennel Club (VDH)", JHTV: "Jagdlicher Heideterrier Verein (JHTV)" };
  const srcLine = !b.source ? "" : b.source.src === "Typical"
    ? `There is no official breed standard, so these are typical ranges.${b.source.note ? ` ${b.source.note}` : ""}`
    : `Sizes follow the ${SRC_NAME[b.source.src] || b.source.src} breed standard.${b.source.note ? ` ${b.source.note}` : ""}`;

  const sexTable = b.sameSexes ? "" : `<div class="table-scroll"><table class="data-table"><thead><tr><th></th><th class="sex-m">♂ Male</th><th class="sex-f">♀ Female</th></tr></thead><tbody>
    <tr><td>Height (min–max)</td><td>${H(b.m.h)}</td><td>${H(b.f.h)}</td></tr>
    <tr><td>Average height</td><td>${H1(avg(b.m.h))}</td><td>${H1(avg(b.f.h))}</td></tr>
    <tr><td>Height in feet</td><td>${FT(b.m.h)}</td><td>${FT(b.f.h)}</td></tr>
    <tr><td>Weight (min–max)</td><td>${W(b.m.w)}</td><td>${W(b.f.w)}</td></tr>
    <tr><td>Average weight</td><td>${W1(avg(b.m.w))}</td><td>${W1(avg(b.f.w))}</td></tr></tbody></table></div>`;

  const body = `${cr.html}
<header class="page-head">
  <h1>${esc(b.name)}: temperament, size &amp; daily life</h1>
  <p class="lede">${esc(b.name)}: ${b.size === "Toy" && b.group === "Toy" ? "toy dog" : `${sizeWord(b)} ${esc(b.group === "Designer / Mixed" ? "designer" : b.group.toLowerCase())} dog`} from ${esc(place(b.origin))}. ${b.aliases.length ? `Also known as ${esc(L.list(b.aliases))}. ` : ""}Behaviour, daily reality, height and weight drawn to scale.</p>
</header>
<section class="card">
  ${scene(dogs, { title: `${b.name} drawn to scale next to a 175 cm person and a ${ref.name}` })}
  <p class="scene-note">Drawn to scale at average height, next to a 175 cm (5′9″) person and an average male ${esc(ref.name)}. Height is measured at the withers (top of the shoulder).</p>
  <div class="cta-row"><a class="btn" href="${toolLink([[b.id, "both"], [ref.id, "m"]])}">Compare the ${esc(b.name)} with other breeds →</a>${og ? `<a class="btn-ghost" href="${og}" download>Download chart (PNG)</a>` : ""}</div>
</section>
<section class="facts">${facts.map(([k, v]) => `<div class="fact"><span class="fact-k">${k}</span><span class="fact-v">${v}</span></div>`).join("")}</section>
<nav class="page-toc" aria-label="On this page">${handWritten ? `<a href="#about">Temperament &amp; living with one</a>` : ""}<a href="#size">Size &amp; vs human</a>${sp ? `<a href="#speed">Speed</a>` : ""}${b.sameSexes ? "" : `<a href="#male-vs-female">Male vs Female</a>`}<a href="#colours">Coat colours</a><a href="#growth-chart">Growth chart</a><a href="#similar">Similar breeds</a><a href="#faq">FAQ</a></nav>
<div class="cols">
<article class="prose">
  ${conservationBanner(b.id, false)}
  ${photoFigure(b)}
  ${handWritten ? `<h2 id="about">Temperament &amp; living with ${aName(b)}</h2>${handWritten}` : ""}
  ${lookalikeLink(b.id, "en")}
  ${pairs.length ? `<p class="inline-links">Head to head: ${pairs.slice(0, 4).map((p) => `<a href="${p.url}">${esc(p.a.name)} vs ${esc(p.b.name)}</a>`).join(" · ")}</p>` : ""}
  <h2 id="size">How big is ${aName(b)}?</h2>
  <p>${esc(breedIntro(b))}</p>
  <p>${esc(humanText(b))}</p>
  <p>${esc([lifeText(b), cabinText(b)].filter(Boolean).join(" "))}</p>${b.size === "Large" || b.size === "Giant" ? `\n  <p class="inline-links">See also: <a href="/articles/longest-living-large-dog-breeds/">longest-living large dog breeds</a></p>` : c !== "no" ? `\n  <p class="inline-links">Air travel: <a href="/articles/flying-with-a-dog-in-the-cabin/">flying with a dog in the cabin</a></p>` : ""}${sp ? `\n  ${sp.section}` : ""}
  ${b.sameSexes ? "" : `<h2 id="male-vs-female">Male vs female ${esc(b.name)}</h2><p>${esc(sexText(b))}</p>${sexTable}`}
  ${COATS.coatSection(b, "en", b.name)}
  <h2 id="growth-chart">${esc(b.name)} growth chart: weight by age</h2>
  <p>How heavy ${aName(b)} puppy typically is as it grows. ${b.size === "Large" || b.size === "Giant" ? `Like most ${b.size.toLowerCase()} breeds, it keeps filling out until about ${b.size === "Giant" ? "two years" : "18 months"}.` : `Like most ${b.size.toLowerCase()} breeds, it is close to adult weight by about ${b.size === "Medium" ? "a year" : "9 to 12 months"}.`}</p>
  ${growthTable(b)}
  <p class="muted small">Estimated from typical growth curves for ${b.size.toLowerCase()} breeds and the breed-standard adult weight; individual puppies vary. Enter your puppy's age and weight in the <a href="/calculators/puppy-weight/#breed=${b.id}">${esc(b.name)} puppy weight calculator</a> for a personal estimate.</p>
  ${srcLine ? `<p class="src-note">${esc(srcLine)}</p>` : ""}
  ${L.shareChartCard(og, `${b.name} size chart drawn to scale next to ${aName(ref)}`, "en")}
</article>
<aside class="side">
  ${traitsCard(b)}
${L.discover(url, false, b.id, cu)}
  ${pairs.length || vsWolf.en(b) || vsCoyote.en(b) ? `<div class="card"><h2>${esc(b.name)} comparisons</h2><ul class="link-list">${vsWolf.en(b) ? `<li><a href="${vsWolf.en(b)}">${esc(b.name)} vs wolf</a></li>` : ""}${vsCoyote.en(b) ? `<li><a href="${vsCoyote.en(b)}">${esc(b.name)} vs coyote</a></li>` : ""}${pairs.map((p) => `<li><a href="${p.url}">${esc(p.a.name)} vs ${esc(p.b.name)}</a></li>`).join("")}</ul></div>` : ""}
  <div class="card"><h2>${esc(b.name)} calculators</h2><ul class="link-list"><li><a href="/calculators/puppy-weight/#breed=${b.id}">How big will my ${esc(b.name)} puppy get?</a></li><li><a href="/calculators/dog-cost/#breed=${b.id}">${esc(b.name)} monthly &amp; lifetime cost</a></li><li><a href="/calculators/vitals-calories/">Vitals, WSAVA BCS &amp; daily calories</a></li><li><a href="/calculators/crate-size/#breed=${b.id}">Crate size for ${aName(b)}</a></li>${b.size === "Toy" || b.size === "Small" ? `<li><a href="/calculators/airline-cabin/#breed=${b.id}">Can ${aName(b)} fly in the cabin?</a></li>` : ""}<li><a href="/calculators/dog-years/#breed=${b.id}">${esc(b.name)} age in human years</a></li>${sp && sp.race ? `<li><a href="${sp.race}">Race the ${esc(b.name)} against other breeds</a></li>` : ""}</ul></div>
  <div class="card"><h2>More ${esc(b.group === "Designer / Mixed" ? "designer breeds" : `${b.group} breeds`)}</h2><ul class="link-list">${sameGroup.map((x) => `<li><a href="${x.url}">${esc(x.name)}</a></li>`).join("")}</ul><p><a href="${groupUrl(b.group)}">All ${esc(b.group === "Designer / Mixed" ? "designer & mixed" : b.group)} breeds →</a></p></div>
</aside>
</div>
<section id="similar">
  <h2 class="sec-h">Breeds of a similar size</h2>
  ${breedGrid(similar)}
  <p><a href="${toolLink([[b.id, "m"], ...similar.map((x) => [x.id, "m"])])}">See all ${similar.length + 1} side by side in the comparison tool →</a></p>
</section>
<div id="faq">${fq.html}</div>
<aside class="disclaimer" role="note">Sizes are breed-standard ranges for adult dogs; individual dogs, working lines and dogs from different countries can be bigger or smaller. Airline notes are a general guide only. Check with your airline and your vet. <a href="/about/#disclaimer">Disclaimer</a>.</aside>`;
  emit(url, page({
    url, current: "/breeds/",
    title: `${b.name}: Temperament, Size & Living With One`,
    description: `${b.name} behaviour, temperament & size: ${H1(avg(b.m.h))} tall, ${W1(avg(b.m.w))} avg—barking, prey drive, guarding, exercise, cost & to-scale human chart.`,
    body, ld: [cr.ld, fq.ld, photoLd(b)].filter(Boolean), ogImage: og, ogAlt: `${b.name} drawn to scale next to a ${ref.name}`,
  }), 0.7);
}

// ======================================================================
// Comparison pages
// ======================================================================
function compareSentences(A, B) {
  const s = [];
  const hA = avg(A.m.h), hB = avg(B.m.h), wA = avg(A.m.w), wB = avg(B.m.w);
  const [tall, short, ht, hs] = hA >= hB ? [A, B, hA, hB] : [B, A, hB, hA];
  const d = ht - hs;
  if (d < 2) s.push(`The ${A.name} and the ${B.name} are almost the same height at the shoulder: an average male ${A.name} stands ${H1(hA)} and an average male ${B.name} ${H1(hB)}.`);
  else s.push(`The ${tall.name} is the taller dog. An average male stands ${H1(ht)} at the shoulder, ${round(d, 1)} cm (${inch(d)} in) more than an average male ${short.name} at ${H1(hs)}${ht / hs >= 1.25 ? `, about ${round(ht / hs, 1)}× the height` : ""}.`);
  const [hv, lt, wh, wl] = wA >= wB ? [A, B, wA, wB] : [B, A, wB, wA];
  const r = wh / wl;
  if (r < 1.1) s.push(`They weigh about the same: ${W1(wA)} for an average male ${A.name} and ${W1(wB)} for a ${B.name}.`);
  else s.push(`By weight, the ${hv.name} is ${r < 1.95 ? `about ${pct(r - 1)} heavier` : `about ${r >= 10 ? Math.round(r) : round(r, 1)}× as heavy`}: ${W1(wh)} for an average male against ${W1(wl)} for the ${lt.name}.`);
  if (A.group === B.group) s.push(`Both are in ${groupLabel(A.group)}${A.country === B.country ? ` and come from ${place(A.country)}` : ""}.`);
  else s.push(`The ${A.name} belongs to ${groupLabel(A.group)} and comes from ${place(A.origin)}; the ${B.name} is in ${groupLabel(B.group)}, from ${place(B.origin)}.`);
  const dl = A.lifeAvg - B.lifeAvg;
  s.push(Math.abs(dl) < 1 ? `Their life expectancy is similar (${life(A.life)} and ${life(B.life)}).` : `The ${dl > 0 ? A.name : B.name} tends to live longer: ${life(dl > 0 ? A.life : B.life)} against ${life(dl > 0 ? B.life : A.life)}.`);
  const cA = cabin(A), cB = cabin(B);
  if (cA !== cB && (cA !== "no" || cB !== "no")) {
    const fits = cA === "yes" ? A : cB === "yes" ? B : cA === "some" ? A : B;
    s.push(`For air travel, the ${fits.name} ${cabin(fits) === "yes" ? "fits" : "can sometimes fit"} the ${CABIN.limitKg} kg cabin limit for dog and carrier; the ${other({ a: A, b: B }, fits).name} ${cabin(other({ a: A, b: B }, fits)) === "no" ? "does not" : "only sometimes does"}.`);
  }
  const tNotes = [];
  if (A.traits.energy !== B.traits.energy) {
    const hi = A.traits.energy > B.traits.energy ? A : B, lo = hi === A ? B : A;
    tNotes.push(`the ${hi.name} generally has higher energy than the ${lo.name}`);
  }
  if (A.traits.shed !== B.traits.shed) {
    const lo = A.traits.shed < B.traits.shed ? A : B;
    tNotes.push(`the ${lo.name} sheds less`);
  }
  if (tNotes.length) s.push(`In day-to-day life, ${tNotes.join(" and ")}.`);
  return s;
}

function comparePage(p) {
  const { a: A, b: B, url } = p;
  const dogs = [];
  [[A, COLORS[0]], [B, COLORS[1]]].forEach(([x, col]) => {
    const sexes = x.sameSexes ? ["m"] : ["m", "f"];
    for (const s of sexes) dogs.push({ b: x, hCm: avg(x[s].h), label: `${x.name}${x.sameSexes ? "" : s === "m" ? " ♂" : " ♀"}`, sub: `${cm(avg(x[s].h))} cm · ${kg(avg(x[s].w))} kg`, color: col, dashed: s === "f" });
  });
  const cr = crumbs([["/", "Home"], ["/compare/", "Comparisons"], [url, `${A.name} vs ${B.name}`]]);
  const sentences = compareSentences(A, B);
  const row = (k, fa, fb) => `<tr><td>${k}</td><td>${fa}</td><td>${fb}</td></tr>`;
  const cabinLbl = (x) => ({ yes: "✈ Fits", some: "✈ Lighter dogs only", no: `Over ${CABIN.limitKg} kg limit` }[cabin(x)]);
  const spA = SPEED.forBreed(A), spB = SPEED.forBreed(B);
  const spFmt = (sp, x) => !sp ? "—" : sp.rank ? `<a href="${x.url}#speed">${sp.top10.toFixed(1)} km/h</a> (${sp.top10Mph.toFixed(1)} mph)` : `<a href="${x.url}#speed">${sp.top.toFixed(1)} km/h</a> (fastest dog)`;
  const table = `<div class="table-scroll"><table class="data-table cmp-table"><thead><tr><th></th><th><a href="${A.url}">${esc(A.name)}</a></th><th><a href="${B.url}">${esc(B.name)}</a></th></tr></thead><tbody>
    ${row("Height ♂", H(A.m.h), H(B.m.h))}${row("Height ♀", H(A.f.h), H(B.f.h))}
    ${row("Weight ♂", W(A.m.w), W(B.m.w))}${row("Weight ♀", W(A.f.w), W(B.f.w))}
    ${row("Size class", `<a href="${sizeUrl(A.size)}">${A.size}</a>`, `<a href="${sizeUrl(B.size)}">${B.size}</a>`)}
    ${row("Group", `<a href="${groupUrl(A.group)}">${esc(A.group)}</a>`, `<a href="${groupUrl(B.group)}">${esc(B.group)}</a>`)}
    ${row("Origin", esc(A.origin), esc(B.origin))}${row("Life span", life(A.life), life(B.life))}
    ${row("Airplane cabin", cabinLbl(A), cabinLbl(B))}${spA || spB ? row("Sprint speed", spFmt(spA, A), spFmt(spB, B)) : ""}</tbody></table></div>`;
  const dots = (v) => `<span class="dots" aria-hidden="true">${[1, 2, 3].map((i) => `<i${i <= v ? ' class="on"' : ""}></i>`).join("")}</span>`;
  const traitCell = (b, k) => `<span class="tr-cell">${dots(b.traits[k])}<span>${TRAIT_INFO[k].vals[b.traits[k] - 1]}</span></span>`;
  const behavCell = (b, k) => `<span class="tr-cell">${dots(b.behav[k])}<span>${BEHAV_INFO[k].vals[b.behav[k] - 1]}</span></span>`;
  const diffRow = (lbl, a, b, diff) => `<tr${diff ? ' class="is-diff"' : ""}><td>${lbl}</td><td>${a}</td><td>${b}</td></tr>`;
  const rA = L.breedReality(A, "en"), rB = L.breedReality(B, "en");
  const traitsTable = `<div class="table-scroll"><table class="data-table cmp-table"><thead><tr><th>Behaviour &amp; lifestyle</th><th><a href="${A.url}">${esc(A.name)}</a></th><th><a href="${B.url}">${esc(B.name)}</a></th></tr></thead><tbody>
    <tr class="cmp-sec-row"><th colspan="3">Temperament &amp; behaviour (highlighted rows differ)</th></tr>
    ${BEHAV_KEYS.map((k) => diffRow(BEHAV_INFO[k].label, behavCell(A, k), behavCell(B, k), A.behav[k] !== B.behav[k])).join("")}
    <tr class="cmp-sec-row"><th colspan="3">Home, care &amp; daily life</th></tr>
    ${TRAIT_KEYS.map((k) => diffRow(TRAIT_INFO[k].label, traitCell(A, k), traitCell(B, k), A.traits[k] !== B.traits[k])).join("")}
    ${diffRow("Daily exercise", rA.exercise, rB.exercise, rA.exercise !== rB.exercise)}
    ${diffRow("Est. monthly cost", `<a href="/calculators/dog-cost/#breed=${A.id}&amp;breed2=${B.id}">${rA.cost}</a>`, `<a href="/calculators/dog-cost/#breed=${A.id}&amp;breed2=${B.id}">${rB.cost}</a>`, false)}</tbody></table></div>
    <p class="muted small">General breed tendencies; individual dogs vary. <a href="/calculators/dog-cost/#breed=${A.id}&amp;breed2=${B.id}">Compare full lifetime costs →</a> · <a href="/breed-finder/">Filter all breeds →</a></p>`;
  const hA = avg(A.m.h), hB = avg(B.m.h);
  const bigger = hA >= hB ? A : B, smaller = bigger === A ? B : A;
  const faq = faqBlock([
    [`Which is bigger, the ${A.name} or the ${B.name}?`, sentences[0]],
    [`How much does ${aName(A)} weigh compared with ${aName(B)}?`, `A male ${A.name} weighs ${W(A.m.w)} and a female ${W(A.f.w)}. A male ${B.name} weighs ${W(B.m.w)} and a female ${W(B.f.w)}.`],
  ], `${A.name} vs ${B.name}: questions`);
  const more = (x) => (PAIRS_BY_BREED[x.id] || []).filter((q) => q !== p).slice(0, 8);
  const moreList = (x) => more(x).length ? `<div class="card"><h2>More ${esc(x.name)} comparisons</h2><ul class="link-list">${more(x).map((q) => `<li><a href="${q.url}">${esc(x.name)} vs ${esc(other(q, x).name)}</a></li>`).join("")}</ul></div>` : "";
  const og = compareOg(A, B, url);
  const body = `${cr.html}
<header class="page-head"><h1>${esc(A.name)} vs ${esc(B.name)}: size comparison</h1>
<p class="lede">${esc(bigger.name)} or ${esc(smaller.name)}? Heights at the shoulder, weights for males and females, and both breeds drawn to scale next to a person.</p></header>
<section class="card">
  ${scene(dogs, { title: `${A.name} and ${B.name} drawn to scale` })}
  <p class="scene-note">Average male and female of each breed, drawn to scale next to a 175 cm (5′9″) person. Solid line = male, dashed = female.</p>
  <div class="cta-row"><a class="btn" href="${toolLink([[A.id, "both"], [B.id, "both"]])}">Open in the comparison tool →</a>${og ? `<a class="btn-ghost" href="${og}" download>Download chart (PNG)</a>` : ""}</div>
</section>${compareExtra(A, B, { lang: "en", nameOf: (b) => b.name, urlOf: (b) => b.url })}
<div class="cols">
<article class="prose">
  ${comparePhotos(A, B)}
  <h2>How the two breeds compare</h2>
  ${sentences.map((t) => `<p>${esc(t)}</p>`).join("")}
  <h2>Side by side</h2>
  ${table}
  <h2>Traits &amp; lifestyle</h2>
  ${traitsTable}
  ${L.shareChartCard(og, `${A.name} vs ${B.name} size comparison drawn to scale`, "en")}
</article>
<aside class="side">
  <div class="card"><h2>Breed pages</h2>${breedCard(A)}${breedCard(B)}</div>
  ${moreList(A)}${moreList(B)}
</aside>
</div>
${faq.html}`;
  emit(url, page({
    url, current: "/compare/",
    title: `${A.name} vs ${B.name}: Which Is Bigger? (To-Scale Chart)`,
    description: `${A.name} vs ${B.name}: compare height (${H1(avg(A.m.h))} vs ${H1(avg(B.m.h))}), weight, lifespan & traits drawn to scale next to a human.`,
    body, ld: [cr.ld, faq.ld, photoLd(A), photoLd(B)].filter(Boolean), ogImage: og, ogAlt: `${A.name} and ${B.name} drawn to scale side by side`,
    // only the hand-picked pairs people search for go to Google; the automatic ones stay live and linked
    noindex: !p.curated,
  }), p.curated ? 0.6 : 0.5);
}

function compareIndex() {
  const url = "/compare/";
  const cr = crumbs([["/", "Home"], [url, "Comparisons"]]);
  const li = (p) => `<li><a href="${p.url}">${esc(p.a.name)} vs ${esc(p.b.name)}</a></li>`;
  const byGroup = GROUPS.map((g) => [g, PAIRS.filter((p) => !p.curated && p.a.group === g)]).filter(([, ps]) => ps.length);
  const body = `${cr.html}
<header class="page-head"><h1>Dog breed size comparisons</h1>
<p class="lede">${PAIRS.length} head-to-head comparisons of popular and look-alike breeds, each drawn to scale. Want a different pair? <a href="/">Build your own comparison</a> with up to 10 breeds.</p><p class="inline-links">Breeds that are easy to mix up: <a href="/lookalikes/">Look-alikes: how to tell them apart →</a></p></header>
<section class="card"><h2>Popular comparisons</h2><ul class="link-cols">${PAIRS.filter((p) => p.curated).map(li).join("")}</ul></section>
<section class="card"><h2>Dog breeds vs wolf &amp; coyote</h2><ul class="link-cols">${L.WILD_VS.map((b) => `<li><a href="${vsWolf.en(b)}">${esc(b.name)} vs wolf</a></li>`).join("")}${L.WILD_COYOTE.map((b) => `<li><a href="${vsCoyote.en(b)}">${esc(b.name)} vs coyote</a></li>`).join("")}</ul><p><a href="/wolves/">All wolves and wild canids compared with dogs →</a></p></section>
${byGroup.map(([g, ps]) => `<section class="card"><h2>${esc(g === "Designer / Mixed" ? "Designer & mixed breeds" : `${g} group`)}</h2><ul class="link-cols">${ps.map(li).join("")}</ul></section>`).join("\n")}`;
  emit(url, page({ url, current: url, title: "Dog Breed Size Comparisons: Which Breed Is Bigger?", description: `${PAIRS.length} side-by-side dog breed size comparisons, drawn to scale, with heights and weights for males and females.`, body, ld: [cr.ld] }), 0.8);
}

// ======================================================================
// Collections: breeds index, sizes, groups, origins
// ======================================================================
function spread(bs, n) {
  if (bs.length <= n) return bs;
  return Array.from({ length: n }, (_, i) => bs[Math.round((i * (bs.length - 1)) / (n - 1))]);
}
function collectionScene(bs, title) {
  const pick = spread([...bs].sort((a, b) => b.hAvg - a.hAvg), 6);
  return scene(pick.map((b, i) => ({ b, hCm: avg(b.m.h), label: b.name, sub: `${cm(avg(b.m.h))} cm`, color: COLORS[i] })), { title, human: pick[0].hAvg > 25 ? 175 : 0 });
}
function collectionPage({ url, title, h1, lede, intro, bs, related, crumbLabel, parent, desc }) {
  const sorted = [...bs].sort((a, b) => b.hAvg - a.hAvg);
  const cr = crumbs([["/", "Home"], parent, [url, crumbLabel]]);
  const tall = sorted[0], short = sorted[sorted.length - 1];
  const heavy = [...bs].sort((a, b) => b.wAvg - a.wAvg)[0], light = [...bs].sort((a, b) => a.wAvg - b.wAvg)[0];
  const stats = bs.length > 2 ? `<p>The tallest is the <a href="${tall.url}">${esc(tall.name)}</a> (males ${H(tall.m.h)}) and the shortest the <a href="${short.url}">${esc(short.name)}</a> (${H(short.m.h)}). The heaviest is the <a href="${heavy.url}">${esc(heavy.name)}</a> at up to ${W1(heavy.m.w[1])}; the lightest the <a href="${light.url}">${esc(light.name)}</a> at ${W(light.m.w)}.</p>` : "";
  const body = `${cr.html}
<header class="page-head"><h1>${esc(h1)}</h1><p class="lede">${lede}</p></header>
<section class="card">${collectionScene(bs, h1)}<p class="scene-note">A selection from tallest to shortest, average males drawn to scale${sorted[0].hAvg > 25 ? " next to a 175 cm (5′9″) person" : ""}.</p>
<div class="cta-row"><a class="btn" href="${toolLink(spread(sorted, 10).map((b) => [b.id, "m"]))}">Compare these in the tool →</a></div></section>
<article class="prose">${intro}${stats}</article>
<section><h2 class="sec-h">All ${bs.length} breeds, tallest first</h2>${breedGrid(sorted)}</section>
${related ? `<section class="card"><h2>Related lists</h2><ul class="link-cols">${related}</ul></section>` : ""}`;
  emit(url, page({ url, current: "/breeds/", title, description: desc, body, ld: [cr.ld, { "@type": "ItemList", itemListElement: sorted.map((b, i) => ({ "@type": "ListItem", position: i + 1, url: L.SITE + b.url, name: b.name })) }] }), 0.7);
}

function sizePages() {
  for (const s of SIZES) {
    const bs = BREEDS.filter((b) => b.size === s);
    const sorted = [...bs].sort((a, b) => b.hAvg - a.hAvg);
    const info = SIZE_INFO[s];
    const nCabin = bs.filter((b) => cabin(b) !== "no").length;
    const intro = `<p>On this site a breed is <strong>${s.toLowerCase()}</strong> when its average adult weight, males and females together, is ${info.limit}. ${bs.length} of the ${N} breeds fall in this class. Kennel clubs and vets use slightly different cut-offs, so a breed near the edge may be called ${s === "Toy" ? "small" : s === "Giant" ? "large" : "the next size up or down"} elsewhere; see <a href="/articles/dog-size-classes-explained/">dog size classes explained</a>.</p>`
      + (nCabin ? `<p>${nCabin} of them ${nCabin === bs.length ? "all" : ""} fit, at least as lighter individuals, the ${CABIN.limitKg} kg airline cabin limit for dog and carrier. More in <a href="/articles/flying-with-a-dog-in-the-cabin/">flying with a dog in the cabin</a>.</p>` : "")
      + `<p>Typical life expectancy for ${s.toLowerCase()} breeds here averages ${round(sizeLifeAvg[s], 1)} years.</p>`;
    collectionPage({
      url: sizeUrl(s), crumbLabel: `${s} dogs`, parent: ["/breeds/", "Breeds"],
      title: `${s} Dog Breeds by Size: All ${bs.length} Ranked (Chart)`,
      h1: `${s} dog breeds`, lede: `${bs.length} ${info.blurb}, averaging ${info.limit} as adults. Sorted by height with male and female figures.`,
      desc: `${bs.length} ${s.toLowerCase()} dog breeds (${info.limit}) ranked tallest to shortest—from ${sorted[0].name} to ${sorted[sorted.length - 1].name}—with heights, weights & chart.`,
      intro, bs,
      related: SIZES.filter((x) => x !== s).map((x) => `<li><a href="${sizeUrl(x)}">${x} dog breeds</a></li>`).join(""),
    });
  }
}
function groupPages() {
  for (const g of GROUPS) {
    const bs = BREEDS.filter((b) => b.group === g);
    const sorted = [...bs].sort((a, b) => b.hAvg - a.hAvg);
    const label = g === "Designer / Mixed" ? "Designer & mixed" : g;
    const counts = SIZES.map((s) => [s, bs.filter((b) => b.size === s).length]).filter(([, n]) => n);
    collectionPage({
      url: groupUrl(g), crumbLabel: label, parent: ["/breeds/", "Breeds"],
      title: `${label} Dog Breeds by Size: All ${bs.length} Ranked`,
      h1: g === "Designer / Mixed" ? "Designer & mixed breeds by size" : `${g} group dog breeds by size`,
      lede: `${bs.length} breeds, from the ${esc(sorted[0].name)} down to the ${esc(sorted[sorted.length - 1].name)}.`,
      desc: `All ${bs.length} ${label.toLowerCase()} dog breeds ranked tallest to shortest—from ${sorted[0].name} to ${sorted[sorted.length - 1].name}—with heights, weights & to-scale chart.`,
      intro: `<p>${GROUP_TEXT[g]}</p><p>By size the group has ${list(counts.map(([s, n]) => `${n} ${s.toLowerCase()}`))} breed${bs.length > 1 ? "s" : ""}.</p>${g === "Terrier" ? `<p class="inline-links">See also: <a href="/articles/jack-russell-vs-parson-russell-vs-russell-terrier/">Jack Russell vs Parson Russell vs Russell Terrier</a> · <a href="/posters/terriers-to-scale/">Terriers to-scale poster</a></p>` : ""}`,
      bs,
      related: GROUPS.filter((x) => x !== g).map((x) => `<li><a href="${groupUrl(x)}">${esc(x === "Designer / Mixed" ? "Designer & mixed" : `${x} group`)}</a></li>`).join(""),
    });
  }
}
function originPages() {
  for (const c of COUNTRIES) {
    const bs = BREEDS.filter((b) => b.country === c);
    const sorted = [...bs].sort((a, b) => b.hAvg - a.hAvg);
    const adj = COUNTRY_ADJ[c] || c;
    collectionPage({
      url: countryUrl(c), crumbLabel: `${adj} breeds`, parent: ["/breeds/", "Breeds"],
      title: `${adj} Dog Breeds by Size: All ${bs.length} Ranked (Chart)`,
      h1: `${adj} dog breeds`, lede: `${bs.length} breeds from ${esc(place(c))}, sorted by height.`,
      desc: `${bs.length} ${adj.toLowerCase()} dog breeds from the ${sorted[0].name}${sorted[1] ? ` and ${sorted[1].name}` : ""} to the ${sorted[sorted.length - 1].name}—heights, weights & to-scale chart.`,
      intro: `<p>${bs.length} of the breeds on this site trace their origin to ${esc(place(c))}: ${list(SIZES.map((s) => [s, bs.filter((b) => b.size === s).length]).filter(([, n]) => n).map(([s, n]) => `${n} ${s.toLowerCase()}`))}. Breeds with a shared or disputed origin are listed under the first country named in their standard.</p>`,
      bs,
      related: COUNTRIES.filter((x) => x !== c).map((x) => `<li><a href="${countryUrl(x)}">${esc(COUNTRY_ADJ[x] || x)} breeds</a></li>`).join(""),
    });
  }
}
function breedsIndex() {
  const url = "/breeds/";
  const cr = crumbs([["/", "Home"], [url, "Breeds"]]);
  const letters = [...new Set(BREEDS.map((b) => b.name[0].toUpperCase()))];
  const body = `${cr.html}
<header class="page-head"><h1>All ${N} dog breeds by size</h1><p class="lede">Every breed on the site with its height at the shoulder and weight for males (♂) and females (♀). Open a breed for its full size profile, or browse by size, group or country.</p></header>
<section class="card"><p class="finder-cta">Not sure which breed? <a href="/breed-finder/">Use the breed finder</a> to filter by size, energy, shedding and lifestyle.</p><h2>Browse by size</h2><div class="pill-row">${SIZES.map((s) => `<a class="pill-link" href="${sizeUrl(s)}">${s} <span>${BREEDS.filter((b) => b.size === s).length}</span></a>`).join("")}</div>
<h2>By group</h2><div class="pill-row">${GROUPS.map((g) => `<a class="pill-link" href="${groupUrl(g)}">${esc(g === "Designer / Mixed" ? "Designer & mixed" : g)} <span>${BREEDS.filter((b) => b.group === g).length}</span></a>`).join("")}</div>
<h2>By country</h2><div class="pill-row">${COUNTRIES.map((c) => `<a class="pill-link" href="${countryUrl(c)}">${esc(c)} <span>${BREEDS.filter((b) => b.country === c).length}</span></a>`).join("")}</div></section>
<nav class="az" aria-label="Jump to letter">${letters.map((l) => `<a href="#${l}">${l}</a>`).join("")}</nav>
${letters.map((l) => `<section id="${l}" class="az-sec"><h2 class="sec-h">${l}</h2>${breedGrid(BREEDS.filter((b) => b.name[0].toUpperCase() === l))}</section>`).join("\n")}
<aside class="card suggest-cta"><h2>Missing a breed?</h2><p>We add breeds people ask for. <a href="/suggest-a-breed/">Suggest a breed →</a></p></aside>`;
  emit(url, page({ url, current: url, title: `All ${N} Dog Breeds by Size: Heights & Weights A–Z`, description: `Heights and weights of ${N} dog breeds, A–Z, for males and females. Browse by size class, breed group or country of origin.`, body, ld: [cr.ld] }), 0.9);
}

// ======================================================================
// Articles
// ======================================================================
const ARTICLES = []; // { url, title, description, date }
function rankedArticle({ slug: s, title, h1, description, lede, intro, ranked, n, sceneN = 5, human = true, itemText, outro = "" }) {
  const url = `/articles/${s}/`;
  const top = ranked.slice(0, n);
  const cr = crumbs([["/", "Home"], ["/articles/", "Articles"], [url, h1]]);
  const sc = scene(top.slice(0, sceneN).map((b, i) => ({ b, hCm: avg(b.m.h), label: `${i + 1}. ${b.name}`, sub: `${cm(avg(b.m.h))} cm · ${kg(avg(b.m.w))} kg`, color: COLORS[i] })), { title: h1, human: human ? 175 : 0 });
  const items = top.map((b, i) => `<li class="rank-item" id="${b.id}"><div class="rank-head"><span class="rank-n">${i + 1}</span><h3><a href="${b.url}">${esc(b.name)}</a></h3></div>
    <div class="rank-body"><img src="${b.img}" alt="${esc(b.name)}" loading="lazy" decoding="async" width="140" height="96"><div><p class="rank-st">${b.sameSexes ? `${H(b.m.h)} · ${W(b.m.w)}` : `♂ ${H(b.m.h)} · ${W(b.m.w)}<br>♀ ${H(b.f.h)} · ${W(b.f.w)}`} · ${life(b.life)}</p><p>${esc(itemText(b, i))}</p></div></div></li>`).join("");
  const body = `${cr.html}
<header class="page-head"><h1>${esc(h1)}</h1><p class="lede">${lede}</p><p class="byline">Updated ${today} · Data from kennel-club breed standards</p></header>
<section class="card">${sc}<p class="scene-note">The top ${Math.min(sceneN, n)}, average males drawn to scale${human ? " next to a 175 cm (5′9″) person" : ""}.</p>
<div class="cta-row"><a class="btn" href="${toolLink(top.slice(0, 10).map((b) => [b.id, "m"]))}">Compare the top 10 in the tool →</a></div></section>
<article class="prose">${intro}<ol class="rank-list">${items}</ol>${outro}</article>`;
  ARTICLES.push({ url, title: h1, description, date: today });
  emit(url, page({ url, current: "/articles/", title, description, body, ld: [cr.ld, { "@type": "Article", headline: h1, dateModified: today, author: { "@type": "Organization", name: L.SITE_NAME }, publisher: { "@type": "Organization", name: "MILIVON" }, copyrightHolder: { "@type": "Organization", name: "MILIVON" } }, { "@type": "ItemList", itemListElement: top.map((b, i) => ({ "@type": "ListItem", position: i + 1, url: L.SITE + b.url, name: b.name })) }] }), 0.7);
}

function rankedArticles() {
  const byW = [...BREEDS].sort((a, b) => a.wAvg - b.wAvg);
  rankedArticle({
    slug: "smallest-dog-breeds", n: 15, human: false,
    title: "The 15 Smallest Dog Breeds in the World, Ranked",
    h1: "The 15 smallest dog breeds",
    description: `The smallest dog breeds ranked by average adult weight, from the ${byW[0].name} up, with heights and weights for males and females.`,
    lede: "Ranked by average adult weight, the fairest single measure of how small a dog is. Every one of them fits in an airline cabin carrier.",
    intro: `<p>Height and weight don't always agree: a long, low dog like the Miniature Dachshund is among the shortest breeds but outweighs many toy breeds. This list ranks by <strong>average weight</strong> of males and females. For height alone, see the <a href="/sizes/toy/">toy breeds sorted by height</a>.</p>`,
    ranked: byW,
    itemText: (b, i) => `${i === 0 ? "The smallest breed of all. " : ""}The ${b.name} weighs ${W(spanW(b))} and stands ${H(spanH(b))} at the shoulder, ${bodyLandmark(b.hAvg)} on an adult. ${b.group === "Toy" ? "Part of the Toy group" : `Listed in ${groupLabel(b.group)}`}, from ${place(b.origin)}.`,
    outro: `<h2>Small, but not fragile</h2><p>Very small dogs need care around stairs, sofas and children, and they lose heat quickly. They also tend to live longest: the toy breeds here average ${round(sizeLifeAvg.Toy, 1)} years. See the <a href="/articles/longest-living-dog-breeds/">longest-living breeds</a>.</p>`,
  });
  const byH = [...BREEDS].sort((a, b) => b.hAvg - a.hAvg);
  rankedArticle({
    slug: "tallest-dog-breeds", n: 15,
    title: "The 15 Tallest Dog Breeds, Ranked by Height",
    h1: "The 15 tallest dog breeds",
    description: `The tallest dog breeds ranked by height at the shoulder, led by the ${byH[0].name}, drawn to scale next to a person.`,
    lede: "Ranked by average height at the withers (top of the shoulder), males and females together.",
    intro: `<p>Height is measured at the withers, not the head, so a tall dog standing up with its head raised looks far bigger than these figures. A male ${byH[0].name} at ${H1(byH[0].m.h[1])} can rest its chin on a kitchen counter, and many of these breeds can reach one standing on their hind legs.</p>`,
    ranked: byH,
    itemText: (b) => `Males stand ${H(b.m.h)} at the shoulder, ${bodyLandmark(avg(b.m.h))} on a 175 cm adult, and weigh ${W(b.m.w)}. ${b.group === "Hound" && b.type === "sighthound" ? "A lean sighthound built for speed, so it is lighter than its height suggests." : ""}`.trim(),
    outro: `<h2>Tall vs heavy</h2><p>Sighthounds like the Irish Wolfhound and Scottish Deerhound are tall but lean; mastiffs are heavier at the same height. For weight, see the <a href="/articles/heaviest-dog-breeds/">heaviest dog breeds</a>, or see <a href="/articles/dog-size-compared-to-human/">where each size reaches on a human</a>.</p>`,
  });
  const byWd = [...BREEDS].sort((a, b) => b.wAvg - a.wAvg);
  rankedArticle({
    slug: "heaviest-dog-breeds", n: 15,
    title: "The 15 Heaviest Dog Breeds, Ranked by Weight",
    h1: "The 15 heaviest dog breeds",
    description: `The heaviest dog breeds ranked by average adult weight, led by the ${byWd[0].name}, with male and female weights.`,
    lede: "Ranked by average adult weight, males and females together. Mostly mastiffs and livestock guardians.",
    intro: `<p>Breed standards often give only a minimum weight for giant breeds, and individual males can be far heavier than the ranges below. Weights here follow kennel-club standards and breed-club figures; see <a href="/about/">about the data</a>.</p>`,
    ranked: byWd,
    itemText: (b) => `Males weigh ${W(b.m.w)}, females ${W(b.f.w)}. At ${H(b.m.h)} at the shoulder for males, ${b.hAvg > 75 ? "it is also one of the tallest breeds" : "it carries its weight on a relatively compact frame"}.`,
    outro: `<h2>What weight means in practice</h2><p>Dogs this size need an XL or XXL crate (see the <a href="/calculators/crate-size/">crate size calculator</a>), fly in the hold if at all, and have the shortest life expectancy: giant breeds here average ${round(sizeLifeAvg.Giant, 1)} years.</p>`,
  });
  const byL = [...BREEDS].sort((a, b) => b.lifeAvg - a.lifeAvg || b.life[1] - a.life[1] || a.wAvg - b.wAvg);
  rankedArticle({
    slug: "longest-living-dog-breeds", n: 20, human: false,
    title: "The 20 Longest-Living Dog Breeds (and Why Small Dogs Live Longer)",
    h1: "The 20 longest-living dog breeds",
    description: "Dog breeds with the longest typical life expectancy, ranked, and how size affects lifespan across all breeds.",
    lede: "Ranked by the middle of each breed's typical life-expectancy range. Small breeds dominate.",
    intro: `<p>Across the ${N} breeds on this site, typical life expectancy falls as size rises: toy breeds average ${round(sizeLifeAvg.Toy, 1)} years, small ${round(sizeLifeAvg.Small, 1)}, medium ${round(sizeLifeAvg.Medium, 1)}, large ${round(sizeLifeAvg.Large, 1)} and giant ${round(sizeLifeAvg.Giant, 1)}. Big dogs age faster, a pattern researchers still try to explain. These figures are breed-club estimates, not guarantees.</p>`,
    ranked: byL,
    itemText: (b) => `Typical life expectancy ${life(b.life)}. ${sizeWord(b)[0].toUpperCase() + sizeWord(b).slice(1)} at ${W(spanW(b))}.`,
    outro: `<p>Large breeds that buck the trend are listed in <a href="/articles/longest-living-large-dog-breeds/">longest-living large dog breeds</a>. To see your dog's age in human years, use the <a href="/calculators/dog-years/">dog years calculator</a>.</p>`,
  });
  const bigL = BREEDS.filter((b) => b.size === "Large" || b.size === "Giant").sort((a, b) => b.lifeAvg - a.lifeAvg || b.life[1] - a.life[1]);
  rankedArticle({
    slug: "longest-living-large-dog-breeds", n: 12,
    title: "12 Large Dog Breeds That Live the Longest",
    h1: "Large dog breeds that live the longest",
    description: "Large and giant dog breeds with the longest typical life expectancy, with heights and weights.",
    lede: `Large and giant breeds (average weight 25 kg / 55 lb and up) ranked by typical life expectancy. The average for large breeds here is ${round(sizeLifeAvg.Large, 1)} years.`,
    intro: `<p>Want a big dog that's likely to be around for a long time? These large and giant breeds have the longest typical life expectancy among the ${bigL.length} on this site.</p>`,
    ranked: bigL,
    itemText: (b) => `Typical life expectancy ${life(b.life)}, at ${W(spanW(b))} and ${H(spanH(b))} at the shoulder.`,
  });
}

function mdArticles(blocks) {
  const dir = path.join(ROOT, "content/articles");
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
    const { meta, body: md } = frontMatter(fs.readFileSync(path.join(dir, f), "utf8"));
    const s = f.replace(/\.md$/, "");
    const url = `/articles/${s}/`;
    const cr = crumbs([["/", "Home"], ["/articles/", "Articles"], [url, meta.h1 || meta.title]]);
    const body = `${cr.html}
<header class="page-head"><h1>${esc(meta.h1 || meta.title)}</h1>${meta.lede ? `<p class="lede">${L.inline(meta.lede)}</p>` : ""}<p class="byline">Updated ${meta.date || today}</p></header>
<article class="prose prose-wide">${markdown(md, blocks)}</article>`;
    ARTICLES.push({ url, title: meta.h1 || meta.title, description: meta.description, date: meta.date || today });
    emit(url, page({ url, current: "/articles/", title: meta.title, description: meta.description, body, ld: [cr.ld, { "@type": "Article", headline: meta.h1 || meta.title, dateModified: meta.date || today, author: { "@type": "Organization", name: L.SITE_NAME }, publisher: { "@type": "Organization", name: "MILIVON" }, copyrightHolder: { "@type": "Organization", name: "MILIVON" } }] }), 0.7);
  }
}

function articlesIndex() {
  const url = "/articles/";
  const cr = crumbs([["/", "Home"], [url, "Articles"]]);
  const body = `${cr.html}
<header class="page-head"><h1>Articles and guides</h1><p class="lede">Rankings built from breed-standard data, plus practical guides to measuring, crates and flying with a dog.</p><p class="inline-links">Breeds that are easy to mix up: <a href="/lookalikes/">Look-alikes: how to tell them apart →</a></p></header>
<div class="art-grid">${ARTICLES.map((a) => `<a class="art-card" href="${a.url}"><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p></a>`).join("")}</div>`;
  emit(url, page({ url, current: url, title: "Dog Size Articles & Guides", description: "Smallest, tallest and heaviest dog breeds, airline rules for flying with a dog, and how to measure your dog.", body, ld: [cr.ld] }), 0.8);
}

// One line on each breed in the speed ranking (content/articles/fastest-dog-breeds.md).
const SPEED_NOTES = {
  "greyhound": "Bred to course hares and refined on the race track. Many Greyhounds in Fast CAT are retired racers.",
  "whippet": "Bred in northern England as a small racing and rabbiting dog, the \"poor man's racehorse\". Almost as fast as the Greyhound at around half the weight.",
  "borzoi": "The Russian wolfhound, bred to course wolves, foxes and hares across open country.",
  "saluki": "One of the oldest sighthound types, bred in the Middle East to hunt gazelle and hare. Built for stamina as much as speed.",
  "belgian-malinois": "The fastest breed in the list that isn't a sighthound. A working shepherd used by police and the military.",
  "ibizan-hound": "A Mediterranean hound bred to chase rabbits over rough ground, as known for its jumping as for its speed.",
  "border-collie": "Bred to gather sheep on the hills of the Scottish borders, where quick acceleration matters as much as top speed.",
  "afghan-hound": "Under the long coat is a classic sighthound, bred to hunt in the mountains of Afghanistan.",
  "silken-windhound": "A young American sighthound breed. Few dogs are ranked, so its figure is less certain than most.",
  "dutch-shepherd": "A Dutch farm and police dog, a close relative of the Belgian Malinois.",
  "german-shepherd-dog": "Germany's best-known working dog, about as fast as a Labrador over 100 yards.",
  "labrador-retriever": "The surprise of the list: the fastest Labradors keep pace with German Shepherds and Vizslas.",
  "vizsla": "A Hungarian pointer bred to work all day in the field. Online lists often claim 60 km/h or more; the measured figures are lower.",
  "australian-shepherd": "A ranch herding dog developed in the American West, and one of the most-entered breeds in Fast CAT.",
  "xoloitzcuintli-standard": "The Mexican hairless dog. The standard size is lean, light and long-legged.",
  "german-shorthaired-pointer": "A German all-round gundog bred to quarter open fields at speed.",
  "dalmatian": "Once a carriage dog that ran beside horse-drawn coaches, built for distance as much as speed.",
  "rhodesian-ridgeback": "Bred in southern Africa to track game and hold lions at bay for hunters.",
  "golden-retriever": "Only a step behind its Labrador cousin.",
  "belgian-tervuren": "The long-coated relative of the Malinois, from the same Belgian shepherd family.",
};
function speedItemText(r, i) {
  return SPEED_NOTES[r.b.id] || `${L.article(sizeWord(r.b)).replace(/^a/, "A")} ${sizeWord(r.b)} breed in ${groupLabel(r.b.group)}, from ${place(r.b.origin)}.`;
}

// blocks usable inside content/*.md as {{name}}
function contentBlocks() {
  const cabinYes = BREEDS.filter((b) => cabin(b) === "yes").sort((a, b) => a.wAvg - b.wAvg);
  const cabinSome = BREEDS.filter((b) => cabin(b) === "some").sort((a, b) => a.wAvg - b.wAvg);
  const fmtLimit = (a) => (a.limitKg == null ? "No weight limit" : `${a.limitKg} kg (${lb(a.limitKg)} lb)${a.includesCarrier ? " incl. carrier" : ""}`);
  return {
    airline_table: `<div class="table-scroll"><table class="data-table"><thead><tr><th>Airline</th><th>Pets in cabin</th><th>Weight limit</th><th>Max carrier size</th><th>Notes</th><th>Source</th></tr></thead><tbody>${AIRLINES.airlines.map((a) => `<tr><td>${esc(a.name)}</td><td>${a.cabin ? "Yes" : "No"}</td><td>${a.cabin ? fmtLimit(a) : "–"}</td><td>${esc(a.carrier || "–")}</td><td>${esc(a.notes || "")}</td><td>${a.verified ? `<a href="${esc(a.source)}" rel="noopener nofollow">Airline site</a>` : `<a href="${esc(a.source)}" rel="noopener nofollow">Not confirmed*</a>`}</td></tr>`).join("")}</tbody></table></div><p class="table-note">Last reviewed ${esc(AIRLINES.reviewed)} against each airline's own pet policy page. * We could not confirm this on the airline's own website; it comes from travel guides. Rules change and often differ by route, aircraft and cabin class, so always confirm with the airline before booking.</p>`,
    cabin_breeds: `<h3>Fit across their whole weight range (${cabinYes.length})</h3>${breedGrid(cabinYes)}<h3>Fit if the dog is on the lighter side (${cabinSome.length})</h3>${breedGrid(cabinSome)}`,
    cabin_count: `<p>${cabinYes.length} breeds on this site stay at or under ${CABIN_MAX_DOG} kg (${lb(CABIN_MAX_DOG)} lb) across their whole weight range, and ${cabinSome.length} more do if the individual dog is on the lighter side.</p>`,
    size_class_table: `<div class="table-scroll"><table class="data-table"><thead><tr><th>Size class</th><th>Average adult weight</th><th>Breeds on this site</th><th>Typical height range</th><th>Examples</th></tr></thead><tbody>${SIZES.map((s) => { const bs = BREEDS.filter((b) => b.size === s); const hs = bs.map((b) => b.hAvg).sort((a, b) => a - b); const ex = [...bs].sort((a, b) => b.hAvg - a.hAvg); return `<tr><td><a href="${sizeUrl(s)}">${s}</a></td><td>${SIZE_INFO[s].limit}</td><td>${bs.length}</td><td>${cm(hs[Math.floor(hs.length * 0.1)])}–${cm(hs[Math.floor(hs.length * 0.9)])} cm</td><td>${spread(ex, 3).map((b) => `<a href="${b.url}">${esc(b.name)}</a>`).join(", ")}</td></tr>`; }).join("")}</tbody></table></div>`,
    group_table: `<div class="table-scroll"><table class="data-table"><thead><tr><th>Group</th><th>Breeds</th><th>Bred for</th></tr></thead><tbody>${GROUPS.map((g) => `<tr><td><a href="${groupUrl(g)}">${esc(g)}</a></td><td>${BREEDS.filter((b) => b.group === g).length}</td><td>${esc(GROUP_TEXT[g].split(". ")[0])}.</td></tr>`).join("")}</tbody></table></div>`,
    measure_diagram: measureDiagram(),
    breed_count: String(N),
    ...SPEED.blocks({
      nameOf: (b) => b.name, urlOf: (b) => b.url, num: (v) => String(v),
      t: {
        chartTitle: "Top 20 breeds by measured sprint speed",
        chartNote: "Bar: average of each breed's ten fastest dogs. Tick: the single fastest dog.",
        fastestDog: "Fastest dog of the breed",
        boltPeak: "Usain Bolt, top speed",
        top10Label: "Top-10 average", fastestLabel: "fastest dog",
        thBreed: "Breed", thFastest: "Fastest dog", thTop10: "Top-10 average", thN: "Dogs ranked",
        tableNote: `Source: <a href="${SPEED.DATA ? SPEED.DATA.url : ""}" rel="noopener nofollow">AKC Fast CAT rankings</a> for ${SPEED.DATA ? SPEED.DATA.year : ""}, retrieved ${SPEED.DATA ? SPEED.DATA.retrieved : ""}. Each dog's figure is the average of its three fastest 100-yard runs that year. The top-10 average is shown only for breeds with at least ten ranked dogs. Breeds the AKC doesn't rank, or with no ranked dogs that year, are not listed.`,
        itemText: (r, i) => speedItemText(r, i),
      },
    }),
  };
}
function measureDiagram() {
  const b = BY_ID["labrador-retriever"], s = L.shapeOf(b);
  const hpx = 200, k = hpx, w = s.maxX * k, h = s.maxY * k, gx = 60, gy = 40 + h;
  const wx = gx + s.withersX * k, wy = gy - k;
  const u = bodyUnits(b);
  return `<figure class="scene diagram"><svg viewBox="0 0 ${gx + w + 120} ${gy + 50}" role="img" aria-label="Where to measure a dog: height at the withers, length and head height">
  <image href="${b.img}" x="${gx}" y="${gy - h}" width="${w}" height="${h}" preserveAspectRatio="none"/>
  <line class="sc-ground" x1="20" x2="${gx + w + 100}" y1="${gy}" y2="${gy}"/>
  <line class="dg-line" x1="${wx}" x2="${wx}" y1="${gy}" y2="${wy}"/><line class="dg-line" x1="${wx - 30}" x2="${wx + 30}" y1="${wy}" y2="${wy}"/>
  <text class="dg-text" x="${wx - 36}" y="${wy - 8}" text-anchor="end">Withers height</text>
  <line class="dg-line dg-alt" x1="${gx + w + 30}" x2="${gx + w + 30}" y1="${gy}" y2="${gy - h}"/><text class="dg-text" x="${gx + w + 36}" y="${gy - h + 14}">Head height</text>
  <line class="dg-line dg-alt2" x1="${gx + w - u.len * k * 0.98}" x2="${gx + w * 0.98}" y1="${gy + 22}" y2="${gy + 22}"/><text class="dg-text" x="${gx + w / 2}" y="${gy + 42}" text-anchor="middle">Length: nose to base of tail</text>
  </svg></figure>`;
}

function aboutPage(blocks) {
  const url = "/about/";
  const { meta, body: md } = frontMatter(fs.readFileSync(path.join(ROOT, "content/about.md"), "utf8"));
  const cr = crumbs([["/", "Home"], [url, "About the data"]]);
  const body = `${cr.html}<header class="page-head"><h1>${esc(meta.h1)}</h1><p class="lede">${L.inline(meta.lede)}</p></header><article class="prose prose-wide">${markdown(md, blocks)}</article>`;
  emit(url, page({ url, title: meta.title, description: meta.description, body, ld: [cr.ld] }), 0.4);
}

function legalNoticePage() {
  const url = "/legal-notice/";
  const cr = crumbs([["/", "Home"], [url, "Legal notice"]]);
  const body = `${cr.html}
<header class="page-head"><h1>Publisher</h1><p class="lede">Dog Size Comparison is published by MILIVON.</p></header>
<article class="prose prose-wide">
  <h2>Publisher</h2>
  <p><strong>MILIVON</strong><br>Sole proprietorship registered in Singapore</p>
  <p>60 Paya Lebar Road, #06-28<br>Paya Lebar Square<br>Singapore 409051</p>
  <h2>Contact</h2>
  <p>Email: <a href="mailto:support@milivon.com">support@milivon.com</a></p>
  <p>Found an inaccuracy in one of our breed measurements or missing a breed? Please let us know by email or <a href="/suggest-a-breed/">suggest a breed</a>. We review corrections openly against kennel-club standards.</p>
  <h2 id="privacy">Privacy</h2>
  <p>Dog Size Comparison runs without ads or accounts. Your browser saves your theme and preferred units on this device. Clear site data to reset them. Check your comparison link for any names or measurements you want to keep private before sharing it.</p>
  <p>We count visits with Cloudflare Web Analytics. It sets no cookies and stores nothing on your device. For each page view, Cloudflare receives technical data such as the page address, the referring page, your browser type and your IP address, and shows us only totals. See <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener">Cloudflare's privacy policy</a>.</p>
  <p>Our hosting provider receives ordinary web requests, including your IP address. Other sites have their own privacy policies.</p>
  <h2>Copyright &amp; disclaimer</h2>
  <p>Text, data compilation and custom breed illustrations are copyright © ${new Date().getFullYear()} MILIVON. Breed photos are used under Wikimedia Commons licences and credited on <a href="/photo-credits/">Photo credits</a>. See <a href="/about/#copyright">About the data &amp; disclaimer</a> for full source and usage notes.</p>
  <h2>Sister sites</h2>
  <p>MILIVON also runs <a href="https://animalsize.com/">Animal Size</a> and <a href="https://www.explainmyworld.com/en/">Explain my World</a>.</p>
</article>`;
  emit(url, page({
    url,
    title: "Publisher · Dog Size Comparison",
    description: "Legal notice and publisher information for Dog Size Comparison (MILIVON, Singapore).",
    body,
    ld: [cr.ld],
  }), 0.3);
}

// ======================================================================
// Photo credits
// ======================================================================
function photoCreditsPage() {
  const url = L.PHOTO_CREDITS_URL.en;
  const rows = BREEDS.filter((b) => b.photo).sort((a, b) => a.name.localeCompare(b.name, "en")).map((b) => ({ b, name: b.name, url: b.url }));
  const cr = crumbs([["/", "Home"], ["/about/", "About the data"], [url, "Photo credits"]]);
  const body = `${cr.html}
<header class="page-head"><h1>Photo credits</h1><p class="lede">The ${rows.length} breed photos on this site come from Wikimedia Commons. Thank you to everyone who took and shared them.</p></header>
<section class="card prose prose-wide">
<p>Each photo is used under the licence shown below: Creative Commons Attribution (CC BY), Attribution-ShareAlike (CC BY-SA), CC0 or public domain. Follow the source link for the original file, its full author details and the licence terms. The photos are not covered by this site's copyright notice. You may reuse them under their own licences.</p>
<p><strong>Changes:</strong> photos are resized and converted to WebP. The small thumbnails on breed cards are also cropped to a 4:3 frame. Under CC BY-SA, these adapted versions are shared under the same licence as the original.</p>
<p>Authors are credited as named on each Commons file page, sometimes by their Wikimedia username. If you took one of these photos and would like a different credit, or would like it removed, please <a href="https://github.com/${REPO}/issues">tell us</a>.</p>
</section>
<section class="card">${L.photoCreditsTable(rows, "en")}</section>`;
  emit(url, page({ url, title: "Photo credits", description: `Authors, licences and sources of the ${rows.length} Wikimedia Commons breed photos used on Dog Size Comparison.`, body, ld: [cr.ld] }), 0.2);
}

// ======================================================================
// Posters
// ======================================================================
function postersPage() {
  const url = L.POSTERS_URL.en;
  const cr = crumbs([["/", "Home"], [url, "Posters"]]);
  const body = `${cr.html}
<header class="page-head"><h1>Dog size posters</h1><p class="lede">Free posters of dog breeds and wild canids drawn to scale, made with the same side and front illustrations and breed-standard sizes as the <a href="/">comparison tool</a>.</p></header>
${L.posterCards(["akc", "podencosEn", "podencosDe"], "en")}
<h2 class="sec-h">Look-alikes: side and front view</h2>
<p class="inline-links"><a href="/lookalikes/">All look-alike guides →</a></p>
${L.posterCards(L.THEMED_SECTIONS.lookalikes.map((k) => "t_" + k + "En"), "en")}
<h2 class="sec-h">Seen from the front</h2>
${L.posterCards(L.THEMED_SECTIONS.front.map((k) => "t_" + k + "En"), "en")}
<h2 class="sec-h">Wolves, working roles and regional breeds</h2>
${L.posterCards(L.THEMED_SECTIONS.themes.map((k) => "t_" + k + "En"), "en")}
<h2 class="sec-h">Breed groups</h2>
${L.posterCards(L.GROUP_KEYS.map((k) => k + "En"), "en")}
<section class="card prose prose-wide"><h2>Sharing and printing</h2>
<p>You're welcome to print these posters for your home, school or club, and to share them in forums, groups and on social media. Please keep the credit line on the poster, and link to dogsizecomparison.com where you can. For commercial use, please <a href="https://github.com/${REPO}/issues">ask us first</a>.</p>
<p>The heights are the breed-standard heights at the withers (the top of the shoulder). Individual dogs can be bigger or smaller. See <a href="/about/">about the data</a> for where the figures come from.</p></section>`;
  emit(url, page({ url, current: url, title: "Dog Size Posters: Breeds, Look-Alikes, Front Views & Wolves, to Scale", description: "Free printable posters drawn to scale: look-alike breed guides (side and front views), working mastiffs, guard dogs, wolves and wild canids, breed groups and every AKC breed.", body, ld: [cr.ld] }), 0.5);
}

// ======================================================================
// Suggest a breed
// ======================================================================
function suggestPage() {
  const url = "/suggest-a-breed/";
  const cr = crumbs([["/", "Home"], ["/breeds/", "Breeds"], [url, "Suggest a breed"]]);
  const known = BREEDS.map((b) => [b.name, b.url, b.aliases]);
  const body = `${cr.html}
<header class="page-head"><h1>Suggest a dog breed</h1><p class="lede">Missing a breed? Tell us which one and we'll look up its breed standard and add it to the comparison tool. We currently list ${N} breeds.</p></header>
<section class="card">
<form id="suggest-form" class="calc-form suggest-form" novalidate>
  <label class="fld"><span>Breed name *</span><input name="breed" required maxlength="80" autocomplete="off" placeholder="e.g. Podenco Campanero"></label>
  <p id="suggest-known" class="suggest-known" hidden></p>
  <label class="fld"><span>Country of origin</span><input name="origin" maxlength="60" placeholder="e.g. Spain"></label>
  <label class="fld"><span>Kennel club or standard, if you know it</span><input name="standard" maxlength="200" placeholder="e.g. FCI No. 123, RSCE, link to the standard"></label>
  <label class="fld"><span>Anything else?</span><textarea name="notes" rows="4" maxlength="1000" placeholder="Sizes, size varieties, other names…"></textarea></label>
  <div class="suggest-actions">
    <button class="btn" type="submit">Send via GitHub</button>
    <button class="btn-ghost" type="button" id="suggest-copy">Copy suggestion</button>
  </div>
  <p id="suggest-status" class="muted small" aria-live="polite"></p>
  <p class="muted small"><strong>Send via GitHub</strong> opens a public issue on our <a href="https://github.com/${REPO}/issues">GitHub page</a> (requires a free GitHub account). No GitHub account? Use <strong>Copy suggestion</strong> and send it via <a href="https://milivon.com" rel="noopener">milivon.com</a>. Please don't include personal details.</p>
</form>
</section>
<script>
(function () {
  var KNOWN = ${JSON.stringify(known)};
  var REPO = ${JSON.stringify(REPO)};
  var slug = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };
  var f = document.getElementById("suggest-form"), out = document.getElementById("suggest-known"), status = document.getElementById("suggest-status");
  var q = new URLSearchParams(location.search).get("breed");
  if (q) f.breed.value = q.slice(0, 80);
  function check() {
    var v = slug(f.breed.value);
    var hits = v.length < 3 ? [] : KNOWN.filter(function (k) { return [k[0]].concat(k[2]).some(function (n) { var s = slug(n); return s.indexOf(v) >= 0 || v.indexOf(s) >= 0; }); }).slice(0, 4);
    out.hidden = !hits.length;
    out.innerHTML = hits.length ? "Already on the site: " + hits.map(function (k) { return '<a href="' + k[1] + '">' + k[0].replace(/[&<>]/g, "") + "</a>"; }).join(", ") : "";
  }
  function buildBody() {
    var b = f.breed.value.trim();
    if (!b) { f.breed.focus(); return null; }
    return "**Breed:** " + b + "\\n**Origin:** " + (f.origin.value.trim() || "-") + "\\n**Standard:** " + (f.standard.value.trim() || "-") + "\\n\\n" + (f.notes.value.trim() || "") + "\\n\\n_Sent from dogsizecomparison.com/suggest-a-breed/_";
  }
  f.breed.addEventListener("input", check); check();
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var body = buildBody(); if (!body) return;
    window.open("https://github.com/" + REPO + "/issues/new?title=" + encodeURIComponent("Breed suggestion: " + f.breed.value.trim()) + "&body=" + encodeURIComponent(body), "_blank", "noopener");
  });
  document.getElementById("suggest-copy").addEventListener("click", async function () {
    var body = buildBody(); if (!body) return;
    try { await navigator.clipboard.writeText("Breed suggestion: " + f.breed.value.trim() + "\\n\\n" + body); status.textContent = "Suggestion copied to clipboard."; }
    catch (err) { status.textContent = "Couldn't copy automatically — please copy your text from the form."; }
  });
})();
</script>`;
  emit(url, page({ url, current: "/breeds/", title: "Suggest a Dog Breed", description: `Missing a dog breed? Suggest it and we'll add it to the dog size comparison tool. ${N} breeds listed so far.`, body, ld: [cr.ld] }), 0.3);
}

// ======================================================================
// Breed finder
// ======================================================================
function finderPage() {
  const url = "/breed-finder/";
  const cr = crumbs([["/", "Home"], ["/breeds/", "Breeds"], [url, "Breed finder"]]);
  const chips = (name, opts) => `<div class="chips" role="group" data-f="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="false">${t}</button>`).join("")}</div>`;
  const lvl = ["Low", "Moderate", "High"];
  const card = (b) => {
    const t = b.traits;
    const bh = b.behav;
    const search = [b.name, ...b.aliases].map(slug).join(" ");
    const attrs = ` data-id="${b.id}" data-search="${esc(search)}" data-size="${b.size.toLowerCase()}" data-group="${groupSlugOf(b.group)}" data-h="${round(b.hAvg, 1)}" data-w="${round(b.wAvg, 1)}" data-life="${round(b.lifeAvg, 1)}" data-cabin="${cabin(b)}" ${TRAIT_KEYS.map((k) => `data-${k}="${t[k]}"`).join(" ")} ${BEHAV_KEYS.map((k) => `data-${k}="${bh[k]}"`).join(" ")}`;
    const kidsTxt = t.kids === 3 ? " · great w/ kids" : t.kids === 2 ? " · good w/ kids" : "";
    const aptTxt = t.apt === 3 ? " · apt OK" : "";
    return `<div class="fcard"${attrs}>${breedCard(b, { extra: `${b.size} · ${lvl[t.energy - 1].toLowerCase()} energy · ${["low", "mod", "high"][t.shed - 1]} shed${kidsTxt}${aptTxt}` })}<button type="button" class="fcard-pick" data-pick="${b.id}" aria-pressed="false" title="Add to comparison shortlist" aria-label="Select ${esc(b.name)} to compare">+</button></div>`;
  };
  const sorted = [...BREEDS].sort((a, b) => a.name.localeCompare(b.name));
  const faq = faqBlock([
    ["Which dog breeds are best for apartments?", `Small, calm breeds usually cope best with apartment life: for example the ${["cavalier-king-charles-spaniel", "french-bulldog", "shih-tzu", "bichon-frise", "havanese"].map((id) => BY_ID[id].name).join(", ")}. Some big but laid-back breeds, such as the Greyhound, also do well. Energy matters more than size: a bored terrier or herding dog is harder to live with in a flat than a sleepy giant.`],
    ["Which dog breeds shed the least?", `Breeds with a continuously growing coat, such as poodles, Bichon Frisé, Maltese, Havanese and the schnauzers, shed very little, as do hairless breeds like the Chinese Crested. No dog is truly hypoallergenic: low-shedding coats need regular clipping or brushing instead.`],
    ["Which breeds are good for first-time owners?", `Breeds known for being eager to please and easy-going, such as the ${["cavalier-king-charles-spaniel", "labrador-retriever", "golden-retriever", "standard-poodle", "papillon"].map((id) => BY_ID[id].name).join(", ")}. Strong-willed guardians, sighthounds and high-drive working breeds are better with experienced owners.`],
    ["How are the ratings chosen?", "Each breed is rated 1 to 3 for energy, shedding, grooming, how it usually is with children, how well it suits first-time owners and apartment life. The ratings summarise breed-club and kennel-club descriptions. They describe typical dogs of the breed, not any individual dog, so always meet the dog and talk to breeders or rescues."],
  ], "Breed finder: common questions");
  const sel = (name, label, opts) => `<label class="ff"><span class="ff-k">${label}</span><select name="${name}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>`;
  const body = `${cr.html}
<header class="page-head"><h1>Dog breed finder</h1><p class="lede">Filter ${N} breeds by size, energy, shedding and lifestyle, then shortlist your favourites to compare side by side.</p></header>
<div class="card quiz-banner"><div><strong>Not sure which traits to filter?</strong><br><span class="muted small">Answer 17 quick behaviour &amp; lifestyle questions to get your personal Breed Compatibility Report + downloadable PDF.</span></div><a class="btn" href="/breed-quiz/">Take the Breed Match Quiz →</a></div>
<div class="finder">
<form class="card finder-form" id="finder" onsubmit="return false" aria-label="Breed filters">
  <label class="ff"><span class="ff-k">Search</span><input type="search" name="q" placeholder="Breed or other name…" autocomplete="off"></label>
  <div class="ff"><span class="ff-k">Size</span>${chips("size", SIZES.map((s) => [s.toLowerCase(), s]))}</div>
  ${sel("maxw", "Max adult weight", [["", "Any weight"], ["5", "Up to 5 kg (11 lb)"], ["10", "Up to 10 kg (22 lb)"], ["15", "Up to 15 kg (33 lb)"], ["25", "Up to 25 kg (55 lb)"], ["35", "Up to 35 kg (77 lb)"], ["45", "Up to 45 kg (99 lb)"]])}
  <div class="ff"><span class="ff-k">Energy</span>${chips("energy", lvl.map((t, i) => [i + 1, t]))}</div>
  ${sel("shed", "Shedding", [["", "Any"], ["1", "Low only"], ["2", "Low or moderate"]])}
  ${sel("groom", "Grooming", [["", "Any"], ["1", "Easy only"], ["2", "Easy or moderate"]])}
  ${sel("kids", "With children", [["", "Any"], ["3", "Great with kids"], ["2", "Good or great"]])}
  ${sel("novice", "First-time owners", [["", "Any"], ["3", "Great for beginners"], ["2", "OK or great"]])}
  ${sel("apt", "Apartment living", [["", "Any"], ["3", "Good in apartments"], ["2", "Possible or good"]])}
  ${sel("bark", "Barking / vocalness", [["", "Any"], ["1", "Quiet only"], ["2", "Quiet or moderate"]])}
  ${sel("prey", "Prey & chase drive", [["", "Any"], ["1", "Low only (easier off-leash)"], ["2", "Low or moderate"]])}
  ${sel("dogs", "With other dogs", [["", "Any"], ["3", "Very social"], ["2", "Moderate or social"]])}
  ${sel("alone", "Alone-time tolerance", [["", "Any"], ["3", "Independent"], ["2", "Moderate or independent"]])}
  <label class="chk"><input type="checkbox" name="cabin"> <span>Can fly in the cabin (8 kg limit)</span></label>
  <label class="ff"><span class="ff-k">Group</span><select name="group"><option value="">All groups</option>${GROUPS.map((g) => `<option value="${groupSlugOf(g)}">${esc(g === "Designer / Mixed" ? "Designer & mixed" : g)}</option>`).join("")}</select></label>
  <label class="ff"><span class="ff-k">Sort by</span><select name="sort"><option value="name">Name</option><option value="h-desc">Tallest first</option><option value="h-asc">Smallest first</option><option value="w-desc">Heaviest first</option><option value="w-asc">Lightest first</option><option value="life-desc">Longest-living first</option></select></label>
  <button type="button" class="btn-link" id="finder-reset">Reset filters</button>
</form>
<section class="finder-res" aria-live="polite">
  <div class="finder-bar"><p id="finder-count"><strong>${N}</strong> breeds</p><div class="finder-actions"><button type="button" class="btn-link" id="finder-clear-pick" hidden>Clear shortlist</button><a class="btn-ghost" id="finder-report" href="/breed-quiz/" hidden>Comparison PDF Report →</a><a class="btn" id="finder-compare" href="${toolLink(sorted.slice(0, 10).map((b) => [b.id, "m"]))}">Compare in the tool →</a></div></div>
  <div class="bgrid" id="finder-grid">${sorted.map(card).join("")}</div>
  <p id="finder-empty" class="card" hidden>No breed matches all of these filters. Try removing one, or <a href="/suggest-a-breed/">suggest a breed</a> we're missing.</p>
</section>
</div>
<aside class="disclaimer" role="note">Ratings are general tendencies for each breed, summarised from breed-club and kennel-club descriptions. Individual dogs vary a lot with genetics, upbringing and training. Meet the dog, and talk to breeders, rescues and your vet before choosing. <a href="/about/#disclaimer">Disclaimer</a>.</aside>
${faq.html}
<script src="/js/finder.js" defer></script>`;
  emit(url, page({
    url, current: url,
    title: "Dog Breed Finder: Filter Breeds by Size, Energy & Shedding",
    description: `Find the right dog breed: filter ${N} breeds by size, energy, shedding, grooming, apartment living, children and first-time owners.`,
    body, ld: [cr.ld, faq.ld, { "@type": "WebApplication", name: "Dog breed finder", url: L.SITE + url, applicationCategory: "ReferenceApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }],
  }), 0.8);
}

// ======================================================================
// Breed match quiz (/breed-quiz/)
// ======================================================================
function quizPage() {
  const url = "/breed-quiz/";
  const cr = crumbs([["/", "Home"], ["/breed-finder/", "Breed finder"], [url, "Breed match quiz"]]);
  const faq = faqBlock([
    ["How does the breed match quiz work?", `It scores all ${N} breeds on this site across 17 behaviour-first and lifestyle factors — home, stairs, kids, daily activity, experience, alone time, summer heat, barking, prey drive, guarding, other dogs, trainability, size, cabin travel, monthly budget, shedding, and grooming — then builds a full Breed Compatibility Dossier with a 6-axis radar chart, Top 5 deep dives, No-Go warnings, and a tailored breeder checklist.`],
    ["Can I download my results as a PDF report?", "Yes — completely free, with no email or paywall. Click 'Download PDF Report' on your results page to save a clean, multi-page A4 vector PDF complete with your lifestyle radar chart, to-scale breed lineup, Top 5 behaviour matrix, No-Go breeds, and printable breeder checklist."],
    ["How does the quiz judge heat and stairs?", 'Heat risk is raised for flat-faced, thick-coated and very heavy breeds. It builds on a <a href="https://doi.org/10.1038/s41598-020-66015-8" rel="noopener">2020 study of UK vet records</a>, which found the highest odds of heatstroke in breeds such as the Chow Chow and Bulldog, and on our own breed profiles. Stairs count against dogs that are hard to carry and breeds prone to back problems. Both are our own simplified ratings, not veterinary advice.'],
    ["How should I use the results?", "Use your Top 5 matches and dealbreaker toggles to refine your shortlist, check the health-screening and No-Go sections carefully, and bring the printed checklist when meeting breeders or shelters."],
  ], "Breed match quiz: common questions");
  const body = `${cr.html}
<header class="page-head"><h1>Which dog breed fits you best?</h1><p class="lede">Find your best match among ${N} breeds, four more worth meeting, and the popular breeds to think twice about. <strong>17 questions. You see the full result straight away: no payment, no email.</strong></p></header>
<div id="quiz-app"></div>
<aside class="disclaimer" role="note">Matches reflect general breed tendencies summarised from kennel-club descriptions. Individual dogs vary widely by upbringing and genetics; always meet the dog and consult breeders, rescues, or your vet. <a href="/about/#disclaimer">Disclaimer</a>.</aside>
${faq.html}
<script src="/js/breeds.js" defer></script>
<script src="/js/breed-extras.js" defer></script>
<script src="/js/dog-images.js" defer></script>
<script src="/js/dog-renderer.js" defer></script>
<script src="/js/quiz.js" defer></script>`;
  emit(url, page({
    url, current: "/breed-finder/",
    title: "Dog Breed Quiz & Free PDF Compatibility Report (274 Breeds)",
    description: `17 questions, ${N} breeds: your best match, four more to meet and popular breeds to think twice about. Full result at once: no payment, no email.`,
    body, ld: [cr.ld, faq.ld, { "@type": "WebApplication", name: "Dog breed match quiz & PDF report", url: L.SITE + url, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }],
  }), 0.85);
}

// ======================================================================
// Dog race (/speed/)
// ======================================================================
function racePage() {
  if (!SPEED.DATA) return;
  const url = "/speed/";
  const art = "/articles/fastest-dog-breeds/";
  const cr = crumbs([["/", "Home"], ["/calculators/", "Calculators"], [url, "Dog race"]]);
  const D = SPEED.DATA;
  const tool = SPEED.raceTool({
    lang: "en", nameOf: (b) => b.name, urlOf: (b) => b.url,
    presets: [
      ["Greyhound vs Whippet", ["greyhound", "whippet"]],
      ["Labrador vs German Shepherd", ["labrador-retriever", "german-shepherd-dog"]],
      ["Malinois vs Border Collie", ["belgian-malinois", "border-collie"]],
      ["Husky vs Malamute", ["siberian-husky", "alaskan-malamute"]],
      ["Golden vs Labrador", ["golden-retriever", "labrador-retriever"]],
      ["Corgi vs Dachshund vs French Bulldog", ["pembroke-welsh-corgi", "dachshund-standard", "french-bulldog"]],
      ["Great Dane vs Chihuahua", ["great-dane", "chihuahua"]],
      ["The four sighthounds", ["greyhound", "whippet", "borzoi", "saluki"]],
    ],
    t: {
      none: "— none —", lane: "Lane", setupLabel: "Choose the runners", metricLabel: "Which speed",
      metricTop10: "Top-10 average", metricFastest: "Fastest dog", metricTop: "Top speed", extrasLabel: "Also race", extrasTopOnly: "top speed only",
      extras: { bolt: "Usain Bolt", cat: "House cat", bear: "Grizzly bear", horse: "Racehorse", cheetah: "Cheetah", elephant: "Asian elephant" },
      random: "Random lineup", start: "Start the race", trackLabel: "Race track",
      startLine: "Start", finishLine: `Finish · ${SPEED.RACE_YARDS} yd`,
      noscript: `The race needs JavaScript. Every breed's measured speed is in the table in <a href="${art}#every-breed-measured">the fastest dog breeds</a>.`,
      note: `Speeds from the <a href="${D.url}" rel="noopener nofollow">AKC Fast CAT rankings</a> ${D.year}, a timed 100-yard sprint. <strong>Top-10 average</strong> is the average of the breed's ten fastest dogs; <strong>fastest dog</strong> is its single fastest. Timing starts as each dog crosses the start line, a few strides after its release, so the dogs get a short run-up that Usain Bolt and the cheetah don't. Only the ${SPEED.ranked.length} breeds with at least ten ranked dogs can race.</p><p class="table-note">Other runners: Usain Bolt at his 100 m world-record pace (9.58 s, 2009); the cheetah Sarah, 100 m in 5.95 s at the Cincinnati Zoo (Guinness World Records, 2012); and Asian elephants, filmed at up to about 24 km/h (Hutchinson and others, <em>Nature</em>, 2003). The house cat (about 48 km/h) and grizzly bear (about 56 km/h, US National Park Service) are rough top-speed estimates, not timed runs. They hold that speed for the whole race, so they look faster than they would be.</p><p class="table-note"><strong>Top speed</strong> is a thought experiment: everyone runs flat out from the first step. No dog breed's top speed has been measured, so each breed's is estimated as its top-10 average plus ${((SPEED.DOG_TOP_FACTOR - 1) * 100).toFixed(1)}%, the gap between racing Greyhounds' measured top speed (about 17 m/s, 61 km/h; Usherwood and Wilson, <em>Nature</em>, 2005) and their 100-yard average here. The other runners use measured top speeds: Usain Bolt 44.7 km/h (his fastest 20 m, Berlin 2009), wild cheetahs 93 km/h (tracking collars; Wilson and others, <em>Nature</em>, 2013) and the racehorse Winning Brew 70.8 km/h, its record average over a quarter mile (Guinness World Records, 2008), so its real peak was a little higher.`,
      presetsTitle: "Popular races",
      js: {
        start: "Start the race", again: "Race again", est: "estimate",
        place: "Place", runner: "Runner", time: "100 yd", speed: "Average speed", speedTop: "Top speed", behind: "Behind the winner",
        subAvg: "Every speed is the average over 100 yards, not a top speed. Dogs get a short run-up before the timing starts.",
        subTop: "Top speed: everyone runs flat out from the first step, which no runner really does. Dog top speeds are estimates (≈).",
        wins: "<strong>{w}</strong> wins. {r} is {m} m behind at the finish.",
      },
    },
  });
  const faq = faqBlock([
    ["How fast can a Greyhound run?", `In the ${D.year} AKC Fast CAT rankings the ten fastest Greyhounds averaged ${kmh1(BY_ID_SPEED("greyhound").top10)} km/h over 100 yards, and the fastest single Greyhound ${kmh1(BY_ID_SPEED("greyhound").top)} km/h. Racing Greyhounds on the track are timed at 60–70 km/h.`],
    ["Could a dog beat Usain Bolt?", `Most could. Bolt's 100 m world record works out to 37.6 km/h on average, and ${SPEED.ranked.filter((r) => SPEED.kmh(r.top10) > SPEED.BOLT.avgKmh).length} of the ${SPEED.ranked.length} ranked breeds average faster than that over 100 yards. Even at his top speed, about 44.7 km/h, he'd lose to every sighthound.`],
    ["Aren't cheetahs much faster than 60 km/h?", "At top speed, yes. Radar clocked the cheetah Sarah at about 98 km/h during her record 100 m, and wild cheetahs wearing tracking collars have been measured at up to about 93 km/h. The race uses a different number: the average speed over the whole sprint, which gives the real finishing time. Sarah ran 100 m in 5.95 s, an average of 60.5 km/h, because her first strides are spent getting up to speed. Every runner here is measured the same way: Usain Bolt peaked at about 44.7 km/h but averaged 37.6 km/h, and the dogs' figures are averages over 100 yards too, after a short run-up. Switch the race to Top speed to see the cheetah flat out."],
    ["Could a dog outrun a cheetah?", `Over 100 yards it would be close. The ten fastest Greyhounds averaged ${kmh1(BY_ID_SPEED("greyhound").top10)} km/h over 100 yards, against 60.5 km/h for the cheetah Sarah over her record 100 m. Over a longer sprint the cheetah's much higher top speed should pull it clear, but cheetahs can only keep a sprint going for a few hundred metres.`],
    ["Why do these speeds look lower than other lists?", "Many lists repeat figures without a source. These are timed runs: the average speed over 100 yards, timed from a few strides after the start. A dog's peak speed is a few km/h higher, but not the 10–20 km/h some lists claim."],
    ["Why can't I race every breed?", `A breed needs at least ten ranked dogs for a fair top-10 average. Rarer breeds, and breeds the AKC doesn't rank, are left out of the race. The full table in the article lists the fastest dog of all ${SPEED.all.length} breeds with data.`],
  ], "Dog race: common questions");
  const body = `${cr.html}
<header class="page-head"><h1>Dog race: which breed is faster?</h1><p class="lede">Pick up to five breeds and race them over 100 yards at their measured sprint speeds, in real time. Usain Bolt, a cheetah and other animals can join in.</p></header>
${tool}
<section class="card prose"><h2>Where the speeds come from</h2>
<p>The speeds are timed, not estimated. In the AKC's <strong>Fast CAT</strong>, dogs sprint one at a time down a straight 100-yard course after a lure, and light gates time each run. A dog's yearly figure is the average of its three fastest runs.</p>
<p>The race uses each breed's top-10 average by default: the average of the ten fastest dogs of the breed. Switch to <em>fastest dog</em> to race each breed's single quickest runner instead. These are pet and sport dogs, not trained racing dogs, so a well-conditioned dog of your breed could be faster or slower.</p>
<p>For the full ranking, the slowest breeds and why many online speeds are too high, read <a href="${art}">the fastest dog breeds</a>. More head-to-heads: <a href="/articles/can-you-outrun-a-dog/">can you outrun a dog?</a>, <a href="/articles/greyhound-vs-cheetah/">Greyhound vs cheetah</a> and <a href="/articles/can-a-dog-outrun-a-bear/">can a dog outrun a bear?</a></p></section>
${faq.html}`;
  emit(url, page({
    url, current: "/calculators/",
    title: "Dog Race: Which Breed Is Faster? Race Dog Breeds Over 100 Yards",
    description: `Race up to five dog breeds over 100 yards at their measured AKC Fast CAT speeds, against Usain Bolt, a cheetah and other animals. ${SPEED.ranked.length} breeds, real times, in km/h.`,
    body, ld: [cr.ld, faq.ld, { "@type": "WebApplication", name: "Dog race", url: L.SITE + url, applicationCategory: "ReferenceApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }],
  }), 0.7);
}
const BY_ID_SPEED = (id) => SPEED.ranked.find((r) => r.b.id === id);
const kmh1 = (mph) => SPEED.kmh(mph).toFixed(1);

// ======================================================================
// Calculators
// ======================================================================
const CALC_DISCLAIMER = {
  "puppy-weight": "This is an estimate based on typical growth curves and optional parent weights, not a guarantee for your puppy. Growth varies with genetics, diet and health. If you're worried about your puppy's weight or growth, ask your vet.",
  "dog-cost": "Ownership costs are rough planning ranges based on metabolic food intake, coat grooming needs, routine veterinary care and size-scaled gear. Local vet fees, regional prices, pet insurance rates and unexpected medical bills can change totals substantially. Purchase or adoption fees are excluded.",
  "crate-size": "Breed-based results are estimates from typical proportions. Measure your dog and check the manufacturer's inside dimensions before buying. For travel crates, airlines set their own (IATA) size rules.",
  "airline-cabin": "Airline rules change often and can differ by route, aircraft, cabin class and destination. This check covers weight only and is not travel advice: always confirm the current pet policy, carrier size and entry requirements with your airline before booking. We accept no liability for travel decisions based on this tool.",
  "dog-years": "Dog-to-human age conversions are approximations for fun and general orientation, not a measure of your dog's health. Your vet can tell you how your dog is ageing.",
};
const CALCS = [
  { slug: "puppy-weight", title: "Puppy Weight Calculator: How Big Will My Puppy Get?", h1: "How big will my puppy get?", nav: "Puppy adult weight", desc: "Estimate your puppy's adult weight range from breed, age, current weight and optional parent weights, with growth log and threshold checks." },
  { slug: "dog-cost", title: "Dog Cost Calculator by Breed & Size: Monthly & Lifetime Cost", h1: "Dog ownership cost by breed & size", nav: "Dog cost by size", desc: "Estimate monthly, first-year and lifetime dog costs by breed, weight, coat grooming needs and lifespan — or compare two breeds side by side." },
  { slug: "crate-size", title: "Dog Crate Size Calculator by Breed or Measurements", h1: "Dog crate size calculator", nav: "Crate size", desc: "Find the right crate size for your dog by breed or by measuring, with standard crate sizes in inches and centimetres." },
  { slug: "airline-cabin", title: "Can My Dog Fly in the Cabin? Airline Weight Check", h1: "Can my dog fly in the cabin?", nav: "Airline cabin check", desc: "Check your dog's weight against the in-cabin pet rules of major airlines, by breed or exact weight." },
  { slug: "dog-years", title: "Dog Years to Human Years Calculator (by Size)", h1: "Dog years to human years", nav: "Dog years", desc: "Convert your dog's age to human years using size-based ageing, plus the newer DNA-based formula." },
];
const breedOptions = (placeholder) => `<option value="">${placeholder}</option>` + BREEDS.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join("");

function calcBody(c) {
  const unitSeg = `<div class="seg calc-units" role="group" aria-label="Units"><button type="button" data-u="metric" aria-pressed="true">cm · kg</button><button type="button" data-u="imperial" aria-pressed="false">in · lb</button></div>`;
  const sexSeg = `<div class="seg" role="group" aria-label="Sex" data-field="sex"><button type="button" data-v="m" aria-pressed="true">♂ Male</button><button type="button" data-v="f" aria-pressed="false">♀ Female</button></div>`;
  if (c.slug === "puppy-weight") return {
    form: `<label class="fld"><span>Breed</span><select name="breed">${breedOptions("Mixed breed / not sure")}</select></label>
<label class="fld" data-show="nobreed"><span>Expected adult size</span><select name="size">${SIZES.map((s) => `<option${s === "Medium" ? " selected" : ""}>${s}</option>`).join("")}</select></label>
<div class="fld"><span>Sex</span>${sexSeg}</div>
<label class="fld"><span>Age</span><span class="inline"><input name="age" type="number" min="1" max="104" step="1" value="16" inputmode="numeric"><select name="ageUnit"><option value="w">weeks</option><option value="m">months</option></select></span></label>
<label class="fld"><span>Current weight</span><span class="inline"><input name="weight" type="number" min="0.2" max="100" step="0.1" value="8" inputmode="decimal"><span class="unit" data-unit="w">kg</span></span></label>
<details class="calc-more"><summary>Optional: parents' weights (narrows mixed-breed range)</summary>
  <label class="fld"><span>Mother's adult weight</span><span class="inline"><input name="momW" type="number" min="1" max="110" step="0.5" placeholder="optional" inputmode="decimal"><span class="unit" data-unit="w">kg</span></span></label>
  <label class="fld"><span>Father's adult weight</span><span class="inline"><input name="dadW" type="number" min="1" max="110" step="0.5" placeholder="optional" inputmode="decimal"><span class="unit" data-unit="w">kg</span></span></label>
</details>
<div class="fld"><span>Units</span>${unitSeg}</div>`,
    content: `<h2>How the estimate works</h2><p>Puppies grow fast at first and then level off. Small breeds reach adult weight at around 9–12 months; giant breeds keep filling out until 18–24 months. The calculator divides your puppy's current weight by the share of adult weight a typical puppy of that size has reached at that age, and blends in parents' weights when you know them — especially helpful for mixed breeds and doodles.</p>
<div class="table-scroll"><table class="data-table"><thead><tr><th>Age</th>${SIZES.map((s) => `<th>${s}</th>`).join("")}</tr></thead><tbody>${[8, 12, 16, 20, 26, 39, 52, 78].map((wk) => `<tr><td>${wk < 26 ? `${wk} weeks` : `${round(wk / 4.345, 0)} months`}</td>${SIZES.map((s) => `<td>${pct(L.growthShare(s, wk))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
<p class="table-note">Typical share of adult weight reached, by adult size. Built from published puppy growth charts; uncertainty is shown wider for young and mixed-breed puppies and narrows as you log weigh-ins or add parent weights.</p>
<h2>Why we show a range, not one number</h2><ul><li>Growth comes in spurts, so a single weigh-in can mislead. Save weigh-ins every 2–4 weeks to see your puppy's actual curve.</li><li>Mixed breeds can follow either parent's growth curve, which is why entering mother and father weights is the best way to narrow the range.</li><li>When buying a crate or checking lease weight caps, plan for the <strong>upper end</strong> of the range rather than the midpoint.</li></ul>`,
    faq: [["When do puppies stop growing?", "Toy and small breeds reach adult height at about 6–8 months and adult weight by 9–12 months. Medium breeds finish at about 12 months, large breeds at 12–18 months and giant breeds at 18–24 months."], ["How accurate are mixed-breed puppy weight calculators?", "Without knowing the parents, mixed-breed predictions carry a wide range (±22–28%) because a puppy may inherit either parent's growth curve. Adding mother and father weights and re-weighing around 16 and 24 weeks narrows the estimate substantially."], ["Is a puppy half its adult weight at 4 months?", "For medium breeds that's roughly right at about 4–5 months. Small breeds are past half by 4 months; large and giant breeds reach half their adult weight later, around 5–7 months."]],
  };
  if (c.slug === "dog-cost") return {
    form: `<label class="fld"><span>Breed</span><select name="breed">${breedOptions("Mixed breed / custom weight")}</select></label>
<label class="fld" data-show="nobreed"><span>Adult weight</span><span class="inline"><input name="weight" type="number" min="1" max="110" step="0.5" value="20" inputmode="decimal"><span class="unit" data-unit="w">kg</span></span></label>
<label class="fld"><span>Compare with a 2nd breed (optional)</span><select name="breed2">${breedOptions("None — single breed")}</select></label>
<div class="fld"><span>Currency</span><div class="seg" role="group" aria-label="Currency" data-field="currency"><button type="button" data-v="USD" aria-pressed="true">$ USD</button><button type="button" data-v="EUR" aria-pressed="false">€ EUR</button></div></div>
<div class="fld"><span>Care level</span><div class="seg" role="group" aria-label="Care level" data-field="care"><button type="button" data-v="low" aria-pressed="false">Budget</button><button type="button" data-v="mid" aria-pressed="true">Typical</button><button type="button" data-v="high" aria-pressed="false">Premium</button></div></div>
<div class="fld"><span>Grooming</span><div class="seg" role="group" aria-label="Grooming" data-field="groomMode"><button type="button" data-v="pro" aria-pressed="true">By breed (pro)</button><button type="button" data-v="diy" aria-pressed="false">DIY at home</button></div></div>
<div class="fld"><span>Units</span>${unitSeg}</div>`,
    content: `<h2>Why dog size and coat drive real ownership cost</h2><p>Annual dog costs can easily vary by <strong>2× or more</strong> between breeds. Choosing size and coat with your monthly budget in mind is the single biggest lever you control:</p>
<ul><li><strong>Food scales with metabolic weight:</strong> A 3 kg Chihuahua eats roughly a sixth of what a 30 kg Labrador eats, and a tenth of a 70 kg Mastiff.</li><li><strong>Low shedding usually means higher grooming bills:</strong> Breeds that barely shed (Poodles, Bichons, Maltese, doodles) trade vacuuming for professional clipping every 6–8 weeks — often costing more per month than food.</li><li><strong>Vet meds &amp; insurance rise with size:</strong> Flea, tick and heartworm preventatives, anesthesia, surgical doses and pet insurance premiums all scale up with adult weight brackets.</li><li><strong>Lifespan flips the lifetime math:</strong> Giant breeds cost the most per month, while toy and small breeds live 12–16 years — so routine vet care and grooming compound over a much longer lifetime.</li></ul>
<h2>What's included (and excluded)</h2><p>Monthly estimates cover food, grooming, routine vet care &amp; preventatives, an insurance or emergency vet reserve, and everyday supplies (toys, bags, treats). First-year setup covers a size-appropriate crate, bed, leash, puppy vaccines and spay/neuter. Breeder purchase prices, adoption fees, boarding and dog walkers are excluded because they vary wildly by city and lifestyle.</p>`,
    faq: [["How much does a dog cost per month by size?", "As a rough planning range, small low-grooming breeds often run $100–$170/month, medium breeds $150–$240/month, and giant breeds $220–$360+/month — before boarding, dog walkers or major uninsured emergencies."], ["Are small dogs always cheaper than big dogs?", "Per month, usually yes — unless the small breed requires frequent professional grooming (like a Toy Poodle or Maltese). Over a full lifetime, small dogs live 4–6 years longer than giant breeds, narrowing the gap."], ["Does low shedding mean lower grooming cost?", "Usually the opposite. Low-shedding coats grow continuously and mat easily, requiring regular brushing at home plus professional grooming every 6–8 weeks."]],
  };
  if (c.slug === "crate-size") return {
    form: `<div class="fld"><span>Size from</span><div class="seg" role="group" data-field="mode"><button type="button" data-v="breed" aria-pressed="true">Breed</button><button type="button" data-v="measure" aria-pressed="false">My measurements</button></div></div>
<div class="fld"><span>Use</span><div class="seg" role="group" data-field="crateKind"><button type="button" data-v="wire" aria-pressed="true">Home wire crate</button><button type="button" data-v="iata" aria-pressed="false">Air travel (IATA)</button></div></div>
<label class="fld" data-show="breed"><span>Breed</span><select name="breed">${breedOptions("Choose a breed")}</select></label>
<div class="fld" data-show="breed"><span>Sex</span>${sexSeg}</div>
<label class="fld" data-show="measure"><span>Length, nose to base of tail</span><span class="inline"><input name="len" type="number" min="10" max="200" step="1" value="80"><span class="unit" data-unit="h">cm</span></span></label>
<label class="fld" data-show="measure"><span>Height, floor to top of head</span><span class="inline"><input name="top" type="number" min="10" max="150" step="1" value="65"><span class="unit" data-unit="h">cm</span></span></label>
<div class="fld"><span>Units</span>${unitSeg}</div>`,
    content: `<h2>How to size a crate</h2><p>A dog should be able to stand without ducking, turn around and lie flat on its side. The usual rule: the crate's inside length should be your dog's length from nose to base of tail plus about 7.5 cm (3 in), and its inside height your dog's standing head height plus about 5 cm (2 in). See <a href="/articles/how-to-measure-your-dog/">how to measure your dog</a>.</p>
<p>For breeds the calculator assumes a dog in the upper part of the breed's height range, so most adults will fit. If your dog is big for its breed, measure it. For a puppy, buy the adult size and close off part of it with a divider.</p>
<h2>Standard crate sizes</h2><div class="table-scroll"><table class="data-table"><thead><tr><th>Name</th><th>Length × width × height</th><th>Typical dogs</th></tr></thead><tbody>${L.CRATES.map((k) => `<tr><td>${k.name}</td><td>${k.l}″ × ${k.w}″ × ${k.h}″ (${Math.round(k.l * 2.54)} × ${Math.round(k.w * 2.54)} × ${Math.round(k.h * 2.54)} cm)</td><td>${esc(k.ex)}</td></tr>`).join("")}</tbody></table></div><p class="table-note">Outside dimensions of common wire crates. Inside space is a little smaller than the outside size, which the calculator allows for.</p>`,
    faq: [["Should a dog crate be big or small?", "Just big enough for your dog to stand, turn and lie stretched out. A much larger crate lets a puppy use one end as a toilet, which makes house-training harder."], ["What size crate for a puppy?", "Buy the crate for the adult size and use a divider panel to shrink the space while the puppy grows."]],
  };
  if (c.slug === "airline-cabin") return {
    form: `<div class="fld"><span>Weight from</span><div class="seg" role="group" data-field="mode"><button type="button" data-v="breed" aria-pressed="true">Breed</button><button type="button" data-v="weight" aria-pressed="false">My dog's weight</button></div></div>
<label class="fld" data-show="breed"><span>Breed</span><select name="breed">${breedOptions("Choose a breed")}</select></label>
<div class="fld" data-show="breed"><span>Sex</span>${sexSeg}</div>
<label class="fld" data-show="weight"><span>Dog's weight</span><span class="inline"><input name="weight" type="number" min="0.5" max="100" step="0.1" value="6"><span class="unit" data-unit="w">kg</span></span></label>
<label class="fld"><span>Carrier weight</span><span class="inline"><input name="carrier" type="number" min="0" max="10" step="0.1" value="1.5"><span class="unit" data-unit="w">kg</span></span></label>
<label class="fld"><span>Region</span><select name="region"><option value="">All airlines</option><option value="eu">Europe</option><option value="na">North America</option><option value="other">Other</option></select></label>
<div class="fld"><span>Units</span>${unitSeg}</div>`,
    content: `<h2>How cabin rules work</h2><p>Airlines that allow pets in the cabin set two kinds of limit: a <strong>weight limit</strong>, usually for dog and carrier together, and a <strong>carrier size</strong> that fits under the seat in front. European airlines mostly cap the total at 8 kg (17.6 lb); several North American airlines set no weight limit but the dog must still fit in an under-seat carrier and be able to stand and turn around in it.</p>
<p>Soft carriers weigh about 1–2 kg (2–4 lb). Weigh yours with the bedding you'll use. For the full rules, see <a href="/articles/flying-with-a-dog-in-the-cabin/">flying with a dog in the cabin</a>.</p>`,
    faq: [["What is the weight limit for dogs in the airplane cabin?", "Most European airlines allow 8 kg (17.6 lb) for dog and carrier together. Several US airlines set no weight limit but require the carrier to fit under the seat. Some airlines, including British Airways, Ryanair and easyJet, don't accept pets in the cabin at all, apart from assistance dogs."], ["Which dog breeds can fly in the cabin?", "Breeds that stay under about 6.5 kg (14 lb), such as the Chihuahua, Yorkshire Terrier, Pomeranian, Maltese and Toy Poodle. Small breeds like the Shih Tzu or Miniature Dachshund often fit if the dog is on the lighter side."]],
  };
  return {
    form: `<div class="fld"><span>Dog's age</span><span class="inline"><input name="years" type="number" min="0" max="25" step="1" value="5" aria-label="Years"><span class="unit">years</span><input name="months" type="number" min="0" max="11" step="1" value="0" aria-label="Months"><span class="unit">months</span></span></div>
<label class="fld"><span>Breed</span><select name="breed">${breedOptions("Mixed breed / not sure")}</select></label>
<label class="fld" data-show="nobreed"><span>Adult size</span><select name="size">${SIZES.map((s) => `<option${s === "Medium" ? " selected" : ""}>${s}</option>`).join("")}</select></label>`,
    content: `<h2>Why "multiply by 7" is wrong</h2><p>Dogs mature very fast: a one-year-old dog is roughly as developed as a 15-year-old person, and a two-year-old as a 24-year-old. After that, ageing slows, but how much depends on size. Large and giant dogs age faster in later life, which is why they have shorter lifespans.</p>
<div class="table-scroll"><table class="data-table"><thead><tr><th>Dog age</th>${["Toy & small", "Medium", "Large", "Giant"].map((s) => `<th>${s}</th>`).join("")}</tr></thead><tbody>${[1, 2, 3, 5, 7, 10, 12, 14, 16].map((y) => `<tr><td>${y} year${y > 1 ? "s" : ""}</td>${["Small", "Medium", "Large", "Giant"].map((s) => `<td>${L.dogYears(s, y)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
<p class="table-note">Human-equivalent years by adult size, based on the widely used veterinary age chart.</p>
<h2>The DNA-based formula</h2><p>A 2019 study of DNA methylation in Labrador Retrievers proposed <strong>human age = 16 × ln(dog age) + 31</strong>. It ages young dogs even faster (a 1-year-old is 31) and was calibrated on one breed only, so the calculator shows it as a second opinion.</p>`,
    faq: [["How old is a 1-year-old dog in human years?", "About 15 human years for most dogs, about 12 for giant breeds that mature more slowly."], ["Do small dogs age slower?", "After about age 3, yes. A 10-year-old small dog is roughly 56 in human years, a 10-year-old giant breed nearer 79."]],
  };
}

function calcPages() {
  for (const c of CALCS) {
    const url = `/calculators/${c.slug}/`;
    const cr = crumbs([["/", "Home"], ["/calculators/", "Calculators"], [url, c.h1]]);
    const x = calcBody(c);
    const fq = faqBlock(x.faq);
    const bodyMap = Object.fromEntries(BREEDS.map((b) => { const u = bodyUnits(b); return [b.id, [round(u.len, 3), round(u.top, 3)]]; }));
    const extra = c.slug === "crate-size" ? `<script>window.CRATE_BODY=${JSON.stringify(bodyMap)};window.CRATES=${JSON.stringify(L.CRATES)};</script>`
      : c.slug === "airline-cabin" ? `<script>window.AIRLINES=${JSON.stringify(AIRLINES)};window.CRATE_BODY=${JSON.stringify(bodyMap)};</script>`
      : c.slug === "puppy-weight" ? `<script>window.GROWTH=${JSON.stringify(L.GROWTH)};window.CRATES=${JSON.stringify(L.CRATES)};</script>`
      : c.slug === "dog-cost" ? ""
      : `<script>window.DOG_YEARS=${JSON.stringify(L.DOG_YEARS)};</script>`;
    const scripts = c.slug === "crate-size" ? ["/js/breeds.js", "/js/dog-renderer.js", "/js/calc.js"]
      : c.slug === "dog-cost" ? ["/js/breeds.js", "/js/breed-extras.js", "/js/calc.js"]
      : ["/js/breeds.js", "/js/calc.js"];
    const body = `${cr.html}
<header class="page-head"><h1>${esc(c.h1)}</h1><p class="lede">${esc(c.desc)}</p></header>
<section class="card calc" data-calc="${c.slug}"><form class="calc-form" onsubmit="return false">${x.form}</form><div class="calc-out" aria-live="polite"></div></section>
<aside class="disclaimer" role="note"><strong>Disclaimer:</strong> ${esc(CALC_DISCLAIMER[c.slug])}</aside>
<article class="prose">${x.content}</article>
${fq.html}
<section class="card"><h2>More calculators</h2><ul class="link-list">${CALCS.filter((o) => o !== c).map((o) => `<li><a href="/calculators/${o.slug}/">${esc(o.h1)}</a></li>`).join("")}</ul></section>
${extra}`;
    emit(url, page({ url, current: "/calculators/", title: c.title, description: c.desc, body, ld: [cr.ld, fq.ld, { "@type": "WebApplication", name: c.h1, url: L.SITE + url, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }], scripts }), 0.8);
  }
  const url = "/calculators/";
  const cr = crumbs([["/", "Home"], [url, "Calculators"]]);
  const body = `${cr.html}<header class="page-head"><h1>Dog size calculators</h1><p class="lede">Quick tools built on the same breed data as the comparison tool.</p></header>
<div class="art-grid">${CALCS.map((c) => `<a class="art-card" href="/calculators/${c.slug}/"><h2>${esc(c.h1)}</h2><p>${esc(c.desc)}</p></a>`).join("")}<a class="art-card" href="/calculators/vitals-calories/"><h2>Dog Vitals (TPR), WSAVA BCS 1–9 &amp; Calorie Calculator</h2><p>Normal resting temperature, pulse and breathing by size, interactive WSAVA 1–9 Body Condition Score guide, and daily RER/MER calorie &amp; water estimator.</p></a>${SPEED.DATA ? `<a class="art-card" href="/speed/"><h2>Dog race: which breed is faster?</h2><p>Race up to five breeds over 100 yards at their measured sprint speeds, against Usain Bolt, a cheetah or a grizzly bear.</p></a>` : ""}<a class="art-card" href="/coat-genetics/"><h2>Dog Coat Colour Genetics Calculator</h2><p>Compute Mendelian puppy coat probabilities across 6 canine loci (E, K, A, B, D, Merle) with automatic Double-Merle health warnings.</p></a></div>`;
  emit(url, page({ url, current: url, title: "Dog Size Calculators: Puppy Weight, Crate Size, Airline Cabin, Dog Years", description: "Free dog calculators: predict your puppy's adult weight, pick a crate size, check airline cabin limits and convert dog years.", body, ld: [cr.ld] }), 0.8);
}

// ======================================================================
// Write everything
// ======================================================================
for (const d of OUT_DIRS) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

BREEDS.forEach(breedPage);
breedsIndex();
PAIRS.forEach(comparePage);
compareIndex();
sizePages();
groupPages();
originPages();
const blocks = {
  ...contentBlocks(),
  ...require("./site/poodles")({ lang: "en", nameOf: (b) => b.name, urlOf: (b) => b.url }),
  ...require("./site/article-blocks")({ lang: "en", nameOf: (b) => b.name, urlOf: (b) => b.url }),
};
rankedArticles();
mdArticles(blocks);
articlesIndex();
aboutPage(blocks);
legalNoticePage();
photoCreditsPage();
postersPage();
calcPages();
suggestPage();
finderPage();
quizPage();
racePage();

// German pages (/de/…), built from the same data; returns its pages and the EN → DE URL pairs
const DE = require("./site/de/build")({ PAIRS, PAIRS_BY_BREED, ogJob, ogDog, refFor, today, REPO, AIRLINES, spread, sizeLifeAvg });
// wolves and wild canids (/wolves/, /de/woelfe/, "<breed> vs wolf"), EN and DE
const emitDePair = (url, html, priority, enUrl) => { DE.pages.push({ url, html, priority }); if (enUrl) DE.pairs[enUrl] = url; };
require("./site/wild")({ emit, emitDe: emitDePair, ogJob, ogDog });
// individual poster landing pages (/posters/<slug>/ and /de/poster/<slug>/)
require("./site/posters")({ emit, emitDe: emitDePair });
// the look-alikes hub (/lookalikes/ and /de/doppelgaenger/)
require("./site/lookalikes-page")({ emit, emitDe: emitDePair });
// Interactive World Dog Breed Atlas (/origins/ & /de/herkunft/)
require("./site/atlas")({ emit, emitDe: emitDePair });
// Visual & Silhouette Guess-the-Breed Quiz (/guess-the-breed/ & /de/rasse-raten/)
require("./site/visual-quiz")({ emit, emitDe: emitDePair });
// Dog Vitals (TPR), WSAVA BCS 1-9 & Calorie Calculator (/calculators/vitals-calories/ & /de/rechner/vitalwerte-kalorien/)
require("./site/vitals")({ emit, emitDe: emitDePair });
// Toxic Foods & Plants Lookup (/toxic-foods-plants/ & /de/giftige-lebensmittel-pflanzen/)
require("./site/toxic-guide")({ emit, emitDe: emitDePair });
// Embeddable Size Widget Builder & /widget/ (/embed/ & /de/einbetten/)
require("./site/embed")({ emit, emitDe: emitDePair });
// Body Language, Calming Signals & Bite-Safety Lab (/body-language/ & /de/koerpersprache/)
require("./site/body-language")({ emit, emitDe: emitDePair });
// Dog Breed Genetic Family Tree (/lineage/ & /de/stammbaum/)
require("./site/lineage")({ emit, emitDe: emitDePair });
// Coat Colour Genetics Studio (/coat-genetics/ & /de/fellfarben-genetik/)
require("./site/coat-genetics")({ emit, emitDe: emitDePair });
COATS.buildCoatsPage({ emit, emitDe: emitDePair });
// Genetic Health & DNA Panels (/genetics-health/ & /de/erbkrankheiten/)
require("./site/genetics-health")({ emit, emitDe: emitDePair });
// Dog Sports & Activities Matrix (/sports/ & /de/hundesport/)
require("./site/sports")({ emit, emitDe: emitDePair });
// Rare & Vulnerable Native Dog Breeds Watchlist (/conservation/ & /de/bedrohte-rassen/)
require("./site/conservation")({ emit, emitDe: emitDePair });
// Bilingual Dog & Cynology Glossary A-Z (/glossary/ & /de/hunde-lexikon/)
require("./site/glossary")({ emit, emitDe: emitDePair });
// First-Time Dog Owner 8-Step Roadmap (/start-here/ & /de/einstieg/)
require("./site/start-here")({ emit, emitDe: emitDePair });
const allPages = [...pages, ...DE.pages];

// Last-modified dates: tools/site/lastmod.json keeps a hash of every page's HTML (with today's date taken
// out) and the date that hash last changed. A page's date, in the sitemap and in its dateModified, only moves
// when its content changes, not on every build.
const LASTMOD_FILE = path.join(ROOT, "tools", "site", "lastmod.json");
const lastmod = fs.existsSync(LASTMOD_FILE) ? JSON.parse(fs.readFileSync(LASTMOD_FILE, "utf8")) : {};
const seenUrls = new Set();
// German pages write the date out ("29. November 2026"), so that form is taken out and put back too.
const { deDate } = require("./site/de/lang");
const todayDe = deDate(today);
function stamp(url, html) {
  const h = require("crypto").createHash("sha1").update(html.split(today).join("").split(todayDe).join("").replace(/\?v=[0-9a-f]{8}"/g, '"')).digest("hex").slice(0, 16);
  if (!lastmod[url] || lastmod[url][0] !== h) lastmod[url] = [h, today];
  seenUrls.add(url);
  const d = lastmod[url][1];
  return html.split(today).join(d).split(todayDe).join(deDate(d));
}
const isNoindex = (html) => /<meta name="robots" content="noindex"/.test(html);
const noindexUrls = new Set();

// Write compact trait, behaviour, speed & health/welfare/sports metadata for js/app.js and js/quiz.js.
{
  const traits = Object.fromEntries(BREEDS.map((b) => [b.id, TRAIT_KEYS.map((k) => b.traits[k])]));
  const behav = Object.fromEntries(BREEDS.map((b) => [b.id, BEHAV_KEYS.map((k) => b.behav[k])]));
  const speed = {};
  for (const b of BREEDS) {
    const sp = SPEED.forBreed(b);
    if (sp) speed[b.id] = [sp.top10Mph, sp.topMph, sp.rank, sp.of, sp.n];
  }
  const GEN_CONDS = require("./site/genetics-health").CONDITIONS || [];
  const SPORT_LIST = require("./site/sports").SPORTS || [];
  const BRACHY = new Set(["french-bulldog", "pug", "bulldog-english", "boston-terrier", "shih-tzu", "pekingese", "boxer", "cavalier-king-charles-spaniel", "brussels-griffon", "japanese-chin", "english-toy-spaniel", "dogue-de-bordeaux", "bullmastiff", "affenpinscher", "puggle"]);
  const IVDD = new Set(["dachshund-standard", "dachshund-miniature", "pembroke-welsh-corgi", "cardigan-welsh-corgi", "basset-hound", "french-bulldog", "pekingese", "shih-tzu", "dandie-dinmont-terrier", "skye-terrier", "swedish-vallhund"]);
  const BSL = new Set(["american-pit-bull-terrier", "american-staffordshire-terrier", "staffordshire-bull-terrier", "bull-terrier", "dogo-argentino", "tosa", "cane-corso", "caucasian-shepherd-dog", "central-asian-shepherd-dog", "kangal-shepherd-dog", "anatolian-shepherd-dog", "boerboel", "rottweiler", "neapolitan-mastiff", "bullmastiff", "dogue-de-bordeaux", "american-bulldog", "american-bully"]);
  const MERLE = new Set(["australian-shepherd", "border-collie", "shetland-sheepdog", "rough-collie", "smooth-collie", "miniature-american-shepherd", "cardigan-welsh-corgi", "dachshund-standard", "dachshund-miniature", "great-dane", "catahoula-leopard-dog", "beauceron", "chihuahua", "aussiedoodle-standard", "mudi", "pyrenean-shepherd"]);
  const SIGHTHOUND = new Set(["greyhound", "whippet", "italian-greyhound", "afghan-hound", "borzoi", "saluki", "sloughi", "azawakh", "irish-wolfhound", "scottish-deerhound", "pharaoh-hound", "ibizan-hound", "silken-windhound", "silken-windsprite"]);
  // Heat risk, 3 = high: flat faces (BRACHY) plus breeds whose own page warns about heat. 2 = raised: thick
  // shedding coats, dogs over 50 kg and breeds with higher odds in the VetCompass study of UK dogs
  // (Hall et al. 2020, doi 10.1038/s41598-020-66015-8). Everything else is 1.
  const HEAT_HIGH = new Set(["chow-chow", "alaskan-malamute", "siberian-husky", "samoyed", "bernese-mountain-dog", "greater-swiss-mountain-dog", "newfoundland", "landseer-european", "leonberger", "saint-bernard", "tibetan-mastiff", "great-pyrenees", "pyrenean-mastiff", "caucasian-shepherd-dog", "neapolitan-mastiff", "mastiff-english", "american-bully", "keeshond", "norwegian-elkhound", "finnish-lapphund", "old-english-sheepdog", "chinese-shar-pei", "akita-american", "akita-inu-japanese"]);
  const HEAT_RAISED = new Set(["golden-retriever", "greyhound", "english-springer-spaniel", "bouvier-des-flandres", "black-russian-terrier", "norwich-terrier", "shiba-inu"]);
  const BAER = new Set(["dalmatian", "australian-cattle-dog", "dogo-argentino", "bull-terrier", "miniature-bull-terrier", "english-setter", "jack-russell-terrier", "parson-russell-terrier", "boston-terrier", "old-english-sheepdog"]);
  const MVD = new Set(["cavalier-king-charles-spaniel", "cavapoo", "cavachon", "english-toy-spaniel", "chihuahua", "dachshund-miniature", "whippet"]);

  const meta = {};
  for (const b of BREEDS) {
    const tSet = new Set();
    for (const c of GEN_CONDS) {
      if (c.breeds.includes(b.id)) tSet.add(c.code);
    }
    if (BRACHY.has(b.id)) tSet.add("BOAS");
    if (BAER.has(b.id)) tSet.add("BAER");
    if (MVD.has(b.id)) tSet.add("MVD Heart");
    const wAvg = (b.m.w[0] + b.m.w[1] + b.f.w[0] + b.f.w[1]) / 4;
    const lifeAvg = (b.life[0] + b.life[1]) / 2;
    if (wAvg >= 22) tSet.add("HD / ED");
    if (wAvg >= 32) tSet.add("GDV Bloat");
    if (wAvg < 8) { tSet.add("Patella"); tSet.add("Dental"); }
    if (tSet.size < 2) tSet.add("Eye Exam");

    const flags = [];
    if (BRACHY.has(b.id)) flags.push("brachy");
    if (IVDD.has(b.id)) flags.push("ivdd");
    if (lifeAvg < 9.6) flags.push("shortlife");
    if (BSL.has(b.id)) flags.push("bsl");
    if (MERLE.has(b.id)) flags.push("merle");
    if (SIGHTHOUND.has(b.id)) flags.push("sighthound");

    const sp = [];
    for (const s of SPORT_LIST) {
      if (s.breeds.includes(b.id)) sp.push(s.id);
    }
    if (sp.length < 2) {
      if (b.behav.train === 3 && b.traits.energy >= 2 && !sp.includes("obedience")) sp.push("obedience");
      if (b.traits.energy === 3 && wAvg >= 10 && wAvg <= 40 && !sp.includes("canicross")) sp.push("canicross");
      if (b.traits.kids === 3 && b.behav.guard === 1 && !sp.includes("therapy")) sp.push("therapy");
      if (SIGHTHOUND.has(b.id) && !sp.includes("fastcat")) sp.push("fastcat");
      if (b.group === "Herding" && !sp.includes("herding")) sp.push("herding");
      if (!sp.includes("mantrailing")) sp.push("mantrailing");
      if (b.traits.energy >= 2 && wAvg <= 30 && !sp.includes("agility")) sp.push("agility");
    }
    const heat = BRACHY.has(b.id) || HEAT_HIGH.has(b.id) ? 3
      : HEAT_RAISED.has(b.id) || wAvg > 50 || (b.traits.shed === 3 && b.traits.groom >= 2) ? 2 : 1;
    meta[b.id] = { t: [...tSet].slice(0, 5), f: flags, s: sp.slice(0, 3), ...(heat > 1 ? { h: heat } : {}) };
  }
  fs.writeFileSync(path.join(ROOT, "js/breed-extras.js"), `// Generated by tools/build_site.js — breed traits, behaviour, speed & report metadata for js/app.js and js/quiz.js.\nwindow.BREED_TRAITS=${JSON.stringify(traits)};\nwindow.BREED_BEHAV=${JSON.stringify(behav)};\nwindow.BREED_SPEED=${JSON.stringify(speed)};\nwindow.BREED_META=${JSON.stringify(meta)};\n`);
}

require("./site/de/tool").writeI18n(); // before pages, so their ?v= hash is current
for (const p of allPages) {
  const file = path.join(ROOT, p.url, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const html = stamp(p.url, L.finalizeHtml(p.html, p.url, DE.pairs));
  if (isNoindex(html)) noindexUrls.add(p.url);
  fs.writeFileSync(file, html);
}

// social preview images
{
  const { spawnSync } = require("child_process");
  const py = [path.join(ROOT, ".venv/bin/python"), "python3"].find((p) => p === "python3" || fs.existsSync(p));
  const r = spawnSync(py, [path.join(ROOT, "tools/build_og.py")], { input: JSON.stringify(OG_JOBS), encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status === 0) process.stdout.write(r.stdout);
  else console.warn(`WARNING: preview images not rendered (${(r.stderr || r.error || "").toString().trim().split("\n").pop()}).\n  Set up once: python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt`);
}

// index.html: SEO blocks, then top bar and site footer
require("./build_seo.js");
const indexFile = path.join(ROOT, "index.html");
let index = fs.readFileSync(indexFile, "utf8");
const put = (name, content) => {
  const re = new RegExp(`(<!-- site:${name} -->)[\\s\\S]*?(<!-- /site:${name} -->)`);
  if (!re.test(index)) throw new Error(`marker site:${name} missing in index.html`);
  index = index.replace(re, (_, a, b) => `${a}\n${content}\n${b}`);
};
put("topbar", L.topbar("/#"));
put("footer", L.siteFooter());
put("showcase", require("./site/start-here").homeShowcase(false));
put("discover", L.discover("/"));
put("analytics", L.analyticsTag());
put("hreflang", L.HREFLANG);
fs.writeFileSync(indexFile, stamp("/", L.finalizeHtml(index, "/", DE.pairs)));
// German comparison tool: /de/index.html, translated from index.html
require("./site/de/tool")(index, DE.pairs);
{
  const deIndex = path.join(ROOT, "de", "index.html");
  fs.writeFileSync(deIndex, stamp("/de/", fs.readFileSync(deIndex, "utf8")));
}
for (const u of Object.keys(lastmod)) if (!seenUrls.has(u)) delete lastmod[u]; // pages that no longer exist
fs.writeFileSync(LASTMOD_FILE, JSON.stringify(Object.fromEntries(Object.entries(lastmod).sort()), null, 0).replace(/\],"/g, '],\n"') + "\n");

// sitemap
const urls = [{ url: "/", priority: 1 }, { url: "/de/", priority: 1 }, ...allPages.filter((p) => !noindexUrls.has(p.url))];
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((p) => `  <url><loc>${L.SITE}${p.url}</loc><lastmod>${lastmod[p.url][1]}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`).join("\n")}
</urlset>
`);
const count = (pre) => pages.filter((p) => p.url.startsWith(pre)).length;
console.log(`sitemap: ${urls.length} URLs (${noindexUrls.size} noindex pages left out)`);

// llms.txt: concise machine-readable site guide for AI search and citation engines
{
  const posterLinksEn = Object.entries(L.POSTERS)
    .filter(([k]) => !k.endsWith("De"))
    .map(([, p]) => `- [${p.en.title}](${L.SITE}/posters/${p.file}/): ${p.en.desc}`);
  const llms = [
    `# ${L.SITE_NAME}`,
    ``,
    `> Bilingual (English and German) to-scale visual reference comparing ${N} dog breeds and ${L.WILD.length} wolves and wild canids (including the extinct Dire Wolf). Every illustration is scaled by height at the withers from official kennel-club standards (AKC, FCI, UKC, The Kennel Club, RSCE) and published field studies for wild canids.`,
    ``,
    `## Interactive Tools & Calculators`,
    `- [Dog Size Comparison Tool (EN)](${L.SITE}/): Compare up to 10 breeds or wild canids side by side in side or front view, next to a configurable human (90–210 cm), with downloadable/copyable PNG charts.`,
    `- [Hundegrößen-Vergleich Tool (DE)](${L.SITE}/de/): German version of the interactive to-scale comparison tool.`,
    `- [Breed Finder](${L.SITE}/breed-finder/): Filter all ${N} breeds by size, energy, shedding, grooming, kids, apartment living and airline cabin eligibility.`,
    `- [Breed Match Quiz](${L.SITE}/breed-quiz/): Guided quiz matching lifestyle to dog breeds.`,
    `- [Puppy Adult Weight Calculator](${L.SITE}/calculators/puppy-weight/): Estimate adult weight range from current age, weight and optional parent weights, with growth log and threshold checks.`,
    `- [Dog Ownership Cost Calculator](${L.SITE}/calculators/dog-cost/): Estimate monthly, first-year and lifetime dog costs by breed, size, grooming tier and lifespan, or compare two breeds.`,
    `- [Dog Crate Size Calculator](${L.SITE}/calculators/crate-size/): Match breed measurements to standard crate sizes.`,
    `- [Airline Cabin Check](${L.SITE}/calculators/airline-cabin/): Check breed weight and height against major airline cabin pet rules.`,
    `- [Dog Years to Human Years](${L.SITE}/calculators/dog-years/): Size-adjusted veterinary and DNA methylation age conversion.`,
    `- [Dog Vitals (TPR), WSAVA BCS 1–9 & Calorie Calculator](${L.SITE}/calculators/vitals-calories/): Normal resting vitals by dog size, interactive WSAVA 1–9 body condition guide and daily RER/MER calorie & water estimator.`,
    `- [Dog Race (Sprint Speed Comparison)](${L.SITE}/speed/): Race breeds over 100 yards using AKC Fast CAT data.`,
    `- [Guess the Dog Breed! Visual & Silhouette Quiz](${L.SITE}/guess-the-breed/): Visual, silhouette and front-view breed recognition game across all ${N} drawings.`,
    `- [Dog Coat Colours](${L.SITE}/coat-colours/): 33 coat colours and patterns drawn on the same dog, with the breeds that come in each. Every breed page lists its standard colours.`,
    `- [Dog Coat Colour Genetics Calculator](${L.SITE}/coat-genetics/): Mendelian puppy coat colour calculator across 6 loci (E, K, A, B, D, Merle) with Double-Merle alerts.`,
    `- [Embeddable Size Comparison Widget](${L.SITE}/embed/): Responsive iframe builder for blogs, shelters and breeders.`,
    ``,
    `## Interactive Atlases, Safety & Reference Labs`,
    `- [World Dog Breed Atlas](${L.SITE}/origins/) | [German](${L.SITE}/de/herkunft/): Interactive Robinson world map of all ${N} breeds by country of origin.`,
    `- [Toxic Foods & Plants for Dogs Lookup](${L.SITE}/toxic-foods-plants/) | [German](${L.SITE}/de/giftige-lebensmittel-pflanzen/): Searchable database of 32 toxic foods and plants sorted by severity.`,
    `- [Dog Body Language, Calming Signals & Bite-Safety Lab](${L.SITE}/body-language/) | [German](${L.SITE}/de/koerpersprache/): 5 face/ear postures, 14 calming signals, pain checklist and bite-safety quiz.`,
    `- [Dog Breed Genetic Family Tree](${L.SITE}/lineage/) | [German](${L.SITE}/de/stammbaum/): All ${N} breeds mapped from the gray wolf across 9 genetic lineages.`,
    `- [Genetic Health & DNA Panels Guide](${L.SITE}/genetics-health/) | [German](${L.SITE}/de/erbkrankheiten/): MDR1, DM, PRA, EIC, vWD1, IVDD, DCM and HD/ED linked to affected breeds.`,
    `- [10 Dog Sports & Activities Matrix](${L.SITE}/sports/) | [German](${L.SITE}/de/hundesport/): Agility, Mantrailing, Fast CAT, Canicross, Dock Diving, Flyball, Herding and Therapy.`,
    `- [Rare & Vulnerable Native Dog Breeds](${L.SITE}/conservation/) | [German](${L.SITE}/de/bedrohte-rassen/): Watchlist from The Kennel Club & German GEH Red List.`,
    `- [Bilingual Dog & Cynology Glossary A–Z](${L.SITE}/glossary/) | [German](${L.SITE}/de/hunde-lexikon/): 48 EN ↔ DE dog terms.`,
    `- [Start Here: First-Time Dog Owner 8-Step Roadmap](${L.SITE}/start-here/) | [German](${L.SITE}/de/einstieg/): Interactive beginner checklist.`,
    ``,
    `## Core Reference Hubs`,
    `- [All ${N} Dog Breeds A–Z](${L.SITE}/breeds/) | [German directory](${L.SITE}/de/rassen/)`,
    `- [Head-to-Head Breed Comparisons](${L.SITE}/compare/) | [German comparisons](${L.SITE}/de/vergleich/)`,
    `- [Wolves & Wild Canids vs Dogs](${L.SITE}/wolves/) | [German wolf hub](${L.SITE}/de/woelfe/)`,
    `- [Free Printable To-Scale Posters](${L.SITE}/posters/) | [German posters](${L.SITE}/de/poster/)`,
    `- [About the Data & Sources](${L.SITE}/about/)`,
    ``,
    `## Size Classes & Groups`,
    ...SIZES.map((s) => `- [${s} Dog Breeds](${L.SITE}${sizeUrl(s)}): ${SIZE_INFO[s].limit}`),
    ...GROUPS.map((g) => `- [${g} Group](${L.SITE}${groupUrl(g)})`),
    ``,
    `## Guides & Articles (English)`,
    ...ARTICLES.map((a) => `- [${a.title}](${L.SITE}${a.url}): ${a.description}`),
    ``,
    `## Printable To-Scale Posters (English, with HTML embed snippets)`,
    ...posterLinksEn,
    ``,
    `## Complete Index`,
    `- [XML Sitemap (${urls.length} indexed EN & DE URLs)](${L.SITE}/sitemap.xml)`,
    ``,
  ].join("\n");
  fs.writeFileSync(path.join(ROOT, "llms.txt"), llms);
}

console.log(`site: ${allPages.length} pages, ${DE.pages.length + 1} of them German (breeds ${count("/breeds/")}, compare ${count("/compare/")}, sizes ${count("/sizes/")}, groups ${count("/groups/")}, origins ${count("/origins/")}, articles ${count("/articles/")}, calculators ${count("/calculators/")}) + sitemap + llms.txt`);
