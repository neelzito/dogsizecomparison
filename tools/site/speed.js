/*
 * Measured running speeds (AKC Fast CAT) for the "fastest dog breeds" article.
 * Data: content/speed.json, written by tools/fetch_fastcat.py.
 *
 * The ranking uses each breed's ten fastest ranked dogs (mean of their Fast CAT
 * averages), which is steadier than a single record dog. Breeds with fewer than ten
 * ranked dogs appear only in the full table.
 */
const L = require("./lib");
const { fs, path, ROOT, BY_ID } = L;

const FILE = path.join(ROOT, "content/speed.json");
const DATA = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : null;

const kmh = (mph) => mph * 1.609344;
const r1 = (v) => Math.round(v * 10) / 10;

// Usain Bolt, 100 m world record (Berlin 2009): 9.58 s, and his fastest 20 m split
// (60–80 m, 1.61 s) from the IAAF biomechanics report on that race.
const BOLT = { avgKmh: 100 / 9.58 * 3.6, peakKmh: 20 / 1.61 * 3.6 };

const rows = DATA
  ? Object.entries(DATA.breeds)
      .filter(([id]) => {
        if (!BY_ID[id]) throw new Error(`content/speed.json: unknown breed id "${id}"`);
        return true;
      })
      .map(([id, s]) => ({ b: BY_ID[id], top: s.top, top10: s.top10 ?? null, n: s.n }))
  : [];

/** Breeds with at least ten ranked dogs, fastest first (by mean of their top ten). */
const ranked = rows.filter((r) => r.top10 != null).sort((a, b) => b.top10 - a.top10);
/** Every breed with data, by its fastest dog. */
const all = [...rows].sort((a, b) => b.top - a.top);

const RANK = new Map(ranked.map((r, i) => [r.b.id, i + 1]));
const ROW = new Map(rows.map((r) => [r.b.id, r]));
/**
 * Speed facts for a breed page, or null if the AKC has no ranked dogs of the breed.
 * top10/top in km/h, *Mph in mph; rank (1 = fastest) only for breeds with ten or more dogs.
 */
function forBreed(b) {
  const r = ROW.get(b.id);
  if (!r) return null;
  return {
    top10: r.top10 != null ? kmh(r.top10) : null, top10Mph: r.top10, top: kmh(r.top), topMph: r.top,
    n: r.n, rank: RANK.get(b.id) || null, of: ranked.length, year: DATA.year,
    beatsBolt: r.top10 != null && kmh(r.top10) > BOLT.avgKmh,
  };
}

/**
 * Content blocks for the speed article, in either language.
 * T: { nameOf(b), urlOf(b), num(v) → string, t: { ...strings } }
 */
function blocks(T) {
  if (!DATA) return {};
  const { esc } = L;
  const { nameOf, urlOf, num, t } = T;
  const K = (mph) => num(kmh(mph).toFixed(1));
  const M = (mph) => num(mph.toFixed(1));
  const speed = (mph) => `${K(mph)} km/h (${M(mph)} mph)`;
  const N_RANK = 20;
  const top = ranked.slice(0, N_RANK);

  // Horizontal bars: top-ten mean, with the fastest dog as a tick; Bolt as reference rows.
  const max = Math.ceil(kmh(Math.max(...top.map((r) => r.top))) / 5) * 5 + 5;
  const pctOf = (v) => `${(v / max) * 100}%`;
  const bar = (label, href, v, tick, color, cls = "") => `<div class="bar-row ${cls}"><div class="lbl" title="${esc(label)}">${href ? `<a href="${href}">${esc(label)}</a>` : `<span>${esc(label)}</span>`}</div>
<div class="bar-track"><div class="bar-range" style="left:0;width:${pctOf(v)};background:${color};opacity:1"></div>${tick ? `<div class="bar-avg" style="left:${pctOf(tick)};background:${color}" title="${esc(t.fastestDog)}"></div>` : ""}${v / max > 0.4 ? `<span class="bar-val bar-val-in" style="right:${100 - (v / max) * 100}%">` : `<span class="bar-val" style="left:${pctOf(Math.max(v, tick || 0))}">`}${num(v.toFixed(1))} km/h</span></div></div>`;
  const rowsHtml = top.map((r, i) => bar(`${i + 1}. ${nameOf(r.b)}`, urlOf(r.b), kmh(r.top10), kmh(r.top), i < 3 ? "#c2562b" : "#2f6db5"));
  const boltRow = bar(t.boltPeak, null, BOLT.peakKmh, 0, "#8a8f98", "bar-ref");
  // place Bolt's peak where it falls in the list
  const at = top.findIndex((r) => kmh(r.top10) < BOLT.peakKmh);
  if (at >= 0) rowsHtml.splice(at, 0, boltRow); else rowsHtml.push(boltRow);
  const speed_chart = `<figure class="card speed-chart"><figcaption><strong>${esc(t.chartTitle)}</strong><br><span>${esc(t.chartNote)}</span></figcaption><div class="bars">${rowsHtml.join("")}</div></figure>`;

  const items = top.map((r, i) => `<li class="rank-item" id="${r.b.id}"><div class="rank-head"><span class="rank-n">${i + 1}</span><h3><a href="${urlOf(r.b)}">${esc(nameOf(r.b))}</a></h3></div>
<div class="rank-body"><img src="${r.b.img}" alt="${esc(nameOf(r.b))}" loading="lazy" decoding="async" width="140" height="96"><div><p class="rank-st">${esc(t.top10Label)}: <strong>${speed(r.top10)}</strong> · ${esc(t.fastestLabel)}: ${speed(r.top)}</p><p>${esc(t.itemText(r, i, { K, nameOf }))}</p></div></div></li>`).join("");
  const speed_ranking = `<ol class="rank-list">${items}</ol>`;

  const tr = all.map((r) => `<tr><td class="breed"><a href="${urlOf(r.b)}">${esc(nameOf(r.b))}</a></td><td>${K(r.top)}</td><td>${M(r.top)}</td><td>${r.top10 != null ? `${K(r.top10)}` : "–"}</td><td>${r.n}</td></tr>`).join("");
  const speed_table = `<div class="table-scroll"><table class="data-table"><thead><tr><th>${esc(t.thBreed)}</th><th>${esc(t.thFastest)} km/h</th><th>mph</th><th>${esc(t.thTop10)} km/h</th><th>${esc(t.thN)}</th></tr></thead><tbody>${tr}</tbody></table></div><p class="table-note">${t.tableNote}</p>`;

  return { speed_chart, speed_ranking, speed_table, speed_breed_count: String(all.length), speed_ranked_count: String(ranked.length) };
}

// ---------- race page (/speed/, /de/hunde-wettrennen/) ----------
// The page ships the ranked breeds as JSON; js/race.js draws the lanes and runs the race.
// Average mode: each runner holds its measured average over 100 yards, so the finishing times
// match the measured ones. Fast CAT timing starts as the dog crosses the start line, a few strides
// after its release, so dogs get a short run-up that Bolt and the cheetah (standing starts) don't.
// Top-speed mode: everyone runs flat out from the first step (a thought experiment).
const RACE_DEFAULT = ["greyhound", "border-collie", "labrador-retriever", "french-bulldog"];
const RACE_LANES = 5;
const RACE_YARDS = 100;
// No dog breed's top speed has been measured. Estimate: top-10 average × this factor, the gap
// between racing Greyhounds' measured top speed, about 17 m/s (Usherwood & Wilson, Nature 2005;
// Jayes & Alexander 1982), and the Greyhound's top-10 Fast CAT average.
const GREYHOUND_TOP_KMH = 17 * 3.6;
const greyRow = ranked.find((r) => r.b.id === "greyhound");
const DOG_TOP_FACTOR = greyRow ? GREYHOUND_TOP_KMH / kmh(greyRow.top10) : 1;
// Other runners. avg: average over about 100 m from a standing start where a timed run exists
// (null: not in average mode); top: top speed. est marks rough figures with no timed run, which
// flatter the animal because it holds that speed for the whole race. Sources are in the page note.
const RACE_EXTRAS = [
  // Bolt: 100 m in 9.58 s; peak = fastest 20 m split (60-80 m, 1.61 s), Berlin 2009
  { id: "bolt", avg: BOLT.avgKmh, top: BOLT.peakKmh, icon: "human" },
  { id: "cat", avg: 30 * 1.609344, top: 30 * 1.609344, icon: "\u{1F408}", est: true },   // ~30 mph, widely repeated estimate
  { id: "bear", avg: 35 * 1.609344, top: 35 * 1.609344, icon: "\u{1F43B}", est: true },  // grizzly ~35 mph, US National Park Service
  // Winning Brew, 2 furlongs in 20.57 s = 70.76 km/h (Guinness, 2008): an average over a quarter
  // mile, so not comparable with 100 m averages; used as a (slightly low) top speed only
  { id: "horse", avg: null, top: 70.76, icon: "\u{1F40E}" },
  // avg: Sarah, Cincinnati Zoo, 100 m in 5.95 s (Guinness, 2012); top: wild cheetahs, 25.9 m/s (Wilson et al., Nature 2013)
  { id: "cheetah", avg: 100 / 5.95 * 3.6, top: 25.9 * 3.6, icon: "\u{1F406}" },
  // Asian elephant up to ~15 mph (Hutchinson et al., Nature 2003): already a top speed
  { id: "elephant", avg: 15 * 1.609344, top: 15 * 1.609344, icon: "\u{1F418}" },
];
const RACE_EXTRAS_DEFAULT = ["bolt"];

/**
 * T: { lang, nameOf(b), urlOf(b), t: { ...strings for the page and js/race.js },
 *      presets: [[label, [breed ids]]] }
 * Returns the tool and preset-race HTML; the caller adds header, text and FAQ.
 */
function raceTool(T) {
  if (!DATA) return "";
  const { esc } = L;
  const { lang, nameOf, urlOf, t } = T;
  const runners = ranked
    .map((r) => ({ id: r.b.id, name: nameOf(r.b), url: urlOf(r.b), img: r.b.img, a: r1(kmh(r.top10)), f: r1(kmh(r.top)), t: r1(kmh(r.top10) * DOG_TOP_FACTOR) }))
    .sort((x, y) => x.name.localeCompare(y.name, lang));
  const has = new Set(runners.map((r) => r.id));
  for (const id of [...RACE_DEFAULT, ...T.presets.flatMap((p) => p[1])]) {
    if (!has.has(id)) throw new Error(`race page: "${id}" has no top-10 speed in content/speed.json`);
  }
  const extras = RACE_EXTRAS.map((x) => ({ id: x.id, name: t.extras[x.id], avg: x.avg == null ? null : r1(x.avg), top: r1(x.top), icon: x.icon, est: !!x.est }));
  const data = { lang, lanes: RACE_LANES, yards: RACE_YARDS, def: RACE_DEFAULT, defX: RACE_EXTRAS_DEFAULT, extras, runners, t: t.js };
  const opts = `<option value="">${esc(t.none)}</option>` + runners.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join("");
  const selects = Array.from({ length: RACE_LANES }, (_, i) => `<label class="race-pick"><span>${esc(t.lane)} ${i + 1}</span><select name="b${i}">${opts}</select></label>`).join("");
  const presetHref = (ids) => `?b=${ids.join(",")}`;
  return `<section class="card race-setup" aria-label="${esc(t.setupLabel)}">
<form id="race-form" onsubmit="return false">
<div class="race-picks">${selects}</div>
<fieldset class="race-extras"><legend>${esc(t.extrasLabel)}</legend>${extras.map((x) => `<label class="chk"><input type="checkbox" name="x" value="${x.id}"${RACE_EXTRAS_DEFAULT.includes(x.id) ? " checked" : ""}> <span>${x.icon === "human" ? "" : `<span class="chk-icon" aria-hidden="true">${x.icon}</span> `}${esc(x.name)}${x.est ? ` <span class="muted">(${esc(t.js.est)})</span>` : ""}${x.avg == null ? ` <span class="muted">(${esc(t.extrasTopOnly)})</span>` : ""}</span></label>`).join("")}</fieldset>
<div class="race-opts">
  <div class="seg" role="group" aria-label="${esc(t.metricLabel)}" id="race-metric"><button type="button" data-m="a" aria-pressed="true">${esc(t.metricTop10)}</button><button type="button" data-m="f" aria-pressed="false">${esc(t.metricFastest)}</button><button type="button" data-m="t" aria-pressed="false">${esc(t.metricTop)}</button></div>
  <div class="seg" role="group" aria-label="${esc(lang === "de" ? "Einheiten" : "Units")}" id="race-units"><button type="button" data-u="metric" aria-pressed="true">km/h · m</button><button type="button" data-u="imperial" aria-pressed="false">mph · yd</button></div>
  <button type="button" class="btn-ghost" id="race-random">${esc(t.random)}</button>
  <button type="button" class="btn race-go" id="race-go">${esc(t.start)}</button>
</div>
</form>
</section>
<section class="card race" aria-label="${esc(t.trackLabel)}">
<div class="race-head"><span>${esc(t.startLine)}</span><span class="race-clock" id="race-clock" aria-hidden="true">0.00 s</span><span>${esc(t.finishLine)}</span></div>
<p class="race-sub" id="race-sub">${esc(t.js.subAvg)}</p>
<ol class="race-lanes" id="race-lanes"></ol>
<noscript><p>${t.noscript}</p></noscript>
<div class="race-result" id="race-result" aria-live="polite"></div>
<p class="table-note">${t.note}</p>
</section>
<section class="card"><h2>${esc(t.presetsTitle)}</h2><div class="pill-row">${T.presets.map(([label, ids]) => `<a class="pill-link" href="${presetHref(ids)}">${esc(label)}</a>`).join("")}</div></section>
<script type="application/json" id="race-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<script src="/js/challenge.js" defer></script>
<script src="/js/race.js" defer></script>`;
}

module.exports = { DATA, ranked, all, kmh, r1, BOLT, blocks, raceTool, RACE_YARDS, RACE_EXTRAS, DOG_TOP_FACTOR, forBreed };
