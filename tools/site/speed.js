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

module.exports = { DATA, ranked, all, kmh, r1, BOLT, blocks };
