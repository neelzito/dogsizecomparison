// Blocks for the poodle size article: {{poodle_scene}}, {{poodle_table}}, {{poodle_poster}} (EN and DE).
const L = require("./lib");
const { fs, path, BY_ID, COLORS, scene, esc, avg, cm, kg, toolLink } = L;
const IDS = ["toy-poodle", "miniature-poodle", "medium-poodle", "standard-poodle"];

module.exports = function poodleBlocks({ lang, nameOf, urlOf }) {
  const de = lang === "de";
  const dogs = IDS.map((id) => BY_ID[id]);
  const range = (r) => `${de ? String(cm(r[0])).replace(".", ",") : cm(r[0])}–${de ? String(cm(r[1])).replace(".", ",") : cm(r[1])}`;
  const loc = (v) => (de ? String(v).replace(".", ",") : String(v));
  const kgs = (b) => `${loc(kg(Math.min(b.m.w[0], b.f.w[0])))}–${loc(kg(Math.max(b.m.w[1], b.f.w[1])))} kg`;
  const sc = scene(dogs.map((b, i) => ({ b, hCm: avg(b.m.h), label: nameOf(b), sub: `${range(b.m.h)} cm`, color: COLORS[i] })),
    { lang, nameOf, title: de ? "Die vier Pudelgrößen maßstabsgetreu neben einem 175 cm großen Menschen" : "The four Poodle sizes drawn to scale next to a 175 cm person" });
  const note = de ? "Jeweils in der Mitte des FCI-Größenbereichs gezeichnet, neben einem 175 cm großen Menschen."
    : "Each drawn at the middle of its FCI height range, next to a 175 cm (5′9″) person.";
  const cta = de ? "Im Vergleichstool öffnen →" : "Open in the comparison tool →";
  const head = de ? ["Größe", "Schulterhöhe (FCI)", "Typisches Gewicht"] : ["Size", "Height at the withers (FCI)", "Typical weight"];
  const inches = (b) => (de ? "" : ` (${L.inch(b.m.h[0])}–${L.inch(b.m.h[1])} in)`);
  const pounds = (b) => (de ? "" : ` (${L.lb(Math.min(b.m.w[0], b.f.w[0]))}–${L.lb(Math.max(b.m.w[1], b.f.w[1]))} lb)`);
  const table = `<div class="table-scroll"><table class="data-table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${dogs.map((b) => `<tr><td><a href="${urlOf(b)}">${esc(nameOf(b))}</a></td><td>${range(b.m.h)} cm${inches(b)}</td><td>${kgs(b)}${pounds(b)}</td></tr>`).join("")}</tbody></table></div>`;

  const p = JSON.parse(fs.readFileSync(path.join(__dirname, "themed-posters.json"), "utf8"))["poodle-sizes"];
  if (!p) throw new Error("themed-posters.json: no poodle-sizes poster; run tools/build_themed_posters.py --only poodle-sizes");
  const v = p[lang], src = `/img/posters/${v.file}.jpg`;
  return {
    poodle_scene: `${sc}<p class="scene-note">${note}</p><div class="cta-row"><a class="btn" href="${toolLink(IDS.map((id) => [id, "m"]))}">${cta}</a></div>`,
    poodle_table: table,
    poodle_poster: `<figure class="card poster-card"><a href="${src}"><img src="/img/posters/${v.file}-preview.webp" alt="Poster: ${esc(v.title)}" width="1400" height="${Math.round(1400 * v.h / v.w)}" loading="lazy" decoding="async"></a><figcaption><p><a class="btn" href="${src}" download>${de ? "Poster herunterladen" : "Download the poster"}</a></p></figcaption></figure>`,
  };
};
