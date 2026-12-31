/*
 * The "Look-alikes" hub (/lookalikes/ and /de/doppelgaenger/): every "how to tell them apart"
 * guide on one page, plus the look-alike posters. Guide titles and texts come from the article
 * front matter; a new guide only needs a line in GUIDE_PAGES.
 */
const L = require("./lib");
const D = require("./de/lang");
const { LOOKALIKES } = require("./article-blocks");

const ids = (key) => LOOKALIKES[key].map((r) => r[0]);

// article: [English slug, German slug] — otherwise give url/title/text per language.
const GUIDE_PAGES = [
  { article: ["pit-bull-type-dogs", "pitbull-artige-hunde-unterscheiden"], ids: ids("bully") },
  { article: ["belgian-shepherd-types", "belgische-und-hollaendische-schaeferhunde"], ids: ids("shepherd") },
  { article: ["husky-vs-malamute", "husky-oder-malamute"], ids: ids("sled") },
  { article: ["australian-shepherd-vs-border-collie", "australian-shepherd-oder-border-collie"], ids: ids("collie") },
  { article: ["beagle-vs-harrier-vs-foxhound", "beagle-harrier-oder-foxhound"], ids: ids("hound") },
  {
    ids: ids("beard"),
    en: { url: "/compare/giant-schnauzer-vs-bouvier-des-flandres/", title: "Giant Schnauzer vs Bouvier des Flandres", text: "Two big bearded dogs, plus the Black Russian Terrier: coat, colour, head and build, drawn to scale." },
    de: { url: "/de/vergleich/riesenschnauzer-vs-bouvier-des-flandres/", title: "Riesenschnauzer oder Bouvier des Flandres?", text: "Zwei große bärtige Hunde und dazu der Schwarze Russische Terrier: Fell, Farbe, Kopf und Körperbau, maßstabsgetreu." },
  },
  { article: ["jack-russell-vs-parson-russell-vs-russell-terrier", "jack-russell-vs-parson-russell-terrier"], ids: ["jack-russell-terrier", "russell-terrier", "parson-russell-terrier"] },
  { article: ["poodle-sizes", "pudel-groessen"], ids: ["toy-poodle", "miniature-poodle", "medium-poodle", "standard-poodle"] },
];

module.exports = function buildLookalikesPage({ emit, emitDe }) {
  const { fs, path, ROOT, esc, BY_ID, crumbs, page, posterCards, frontMatter, THEMED_SECTIONS } = L;
  const front = (rel) => frontMatter(fs.readFileSync(path.join(ROOT, rel), "utf8")).meta;

  function guide(g, de) {
    if (!g.article) return g[de ? "de" : "en"];
    const slug = g.article[de ? 1 : 0];
    const meta = front(`content/${de ? "de/" : ""}articles/${slug}.md`);
    return { url: `${de ? "/de/ratgeber/" : "/articles/"}${slug}/`, title: meta.h1, text: meta.description };
  }

  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/doppelgaenger/" : "/lookalikes/";
    const h1 = de ? "Doppelgänger: ähnliche Hunderassen unterscheiden" : "Look-alike dogs: how to tell them apart";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Doppelgänger"]] : [["/", "Home"], [url, "Look-alikes"]]);
    const name = (id) => (de ? D.n(BY_ID[id]) : BY_ID[id].name);
    const cards = GUIDE_PAGES.map((g) => {
      const t = guide(g, de);
      const heads = g.ids.map((id) => `<img src="/img/heads/${id}-side.webp" alt="${esc(name(id))}" title="${esc(name(id))}" loading="lazy" decoding="async">`).join("");
      return `<a class="art-card" href="${t.url}"><div class="look-heads${g.ids.length > 4 ? " many" : ""}">${heads}</div><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p></a>`;
    }).join("");
    const body = `${cr.html}
<header class="page-head"><h1>${h1}</h1><p class="lede">${de
      ? "Manche Rassen sehen sich so ähnlich, dass selbst Hundemenschen zweimal hinschauen. Hier findest du die Merkmale, an denen du sie auseinanderhältst, mit Zeichnungen im Maßstab."
      : "Some breeds look so alike that even dog people look twice. Here is what sets them apart, with drawings to scale."}</p></header>
<div class="art-grid">${cards}</div>
<section>
  <h2 class="sec-h">${de ? "Doppelgänger-Poster zum Ausdrucken" : "Look-alike posters to print"}</h2>
  ${posterCards(THEMED_SECTIONS.lookalikes.map((k) => `t_${k}${de ? "De" : "En"}`), lang)}
</section>`;
    const title = de ? "Ähnliche Hunderassen unterscheiden: Doppelgänger-Ratgeber" : "Look-Alike Dog Breeds: How to Tell Them Apart";
    const description = de
      ? "Pitbull-Typen, Schäferhunde, Husky oder Malamute, Schnauzer oder Bouvier: so hältst du ähnliche Hunderassen auseinander, mit Zeichnungen im Maßstab."
      : "Pit bull types, shepherds, husky or malamute, Schnauzer or Bouvier: how to tell look-alike dog breeds apart, with drawings to scale.";
    const opts = { url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body, ld: [cr.ld] };
    if (de) emitDe(url, D.page(opts), 0.8, "/lookalikes/");
    else emit(url, page(opts), 0.8);
  }
};
