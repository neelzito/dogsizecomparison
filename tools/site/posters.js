/*
 * Individual indexable poster landing pages in English (/posters/<slug>/) and
 * German (/de/poster/<slug>/), with rich ImageObject JSON-LD, a linked table of
 * every breed/animal shown on the poster, a direct interactive-tool CTA, and a
 * copyable HTML embed snippet for blogs, clubs and forums.
 */
const L = require("./lib");
const D = require("./de/lang");

const PODENCO_IDS = [
  "maneto", "podenco-andaluz-small", "podenco-orito-espanol", "podengo-galego",
  "podenco-andaluz-medium", "podenco-valenciano", "podenco-andaluz-large",
  "podenco-canario", "ibizan-hound", "portuguese-podengo-pequeno",
  "cirneco-dell-etna", "portuguese-podengo-medium", "pharaoh-hound",
  "portuguese-podengo-large",
];

module.exports = function buildPosterPages({ emit, emitDe }) {
  const { fs, path, ROOT, SITE, esc, BY_ID, WILD_BY_ID, POSTERS, GROUP_KEYS, THEMED_SECTIONS, crumbs, page, posterCards } = L;
  const ALL_BY_ID = { ...BY_ID, ...WILD_BY_ID };

  // Ordered list of poster pairs: { enKey, deKey, ids, group }
  const SPECS = [
    { enKey: "akc", deKey: "akc", ids: [], group: "featured" },
    { enKey: "podencosEn", deKey: "podencosDe", ids: PODENCO_IDS, group: "featured" },
    ...THEMED_SECTIONS.lookalikes.map((k) => ({ enKey: "t_" + k + "En", deKey: "t_" + k + "De", ids: POSTERS["t_" + k + "En"].ids || [], group: "lookalikes" })),
    ...THEMED_SECTIONS.front.map((k) => ({ enKey: "t_" + k + "En", deKey: "t_" + k + "De", ids: POSTERS["t_" + k + "En"].ids || [], group: "front" })),
    ...THEMED_SECTIONS.themes.map((k) => ({ enKey: "t_" + k + "En", deKey: "t_" + k + "De", ids: POSTERS["t_" + k + "En"].ids || [], group: "themes" })),
    ...GROUP_KEYS.map((k) => ({ enKey: k + "En", deKey: k + "De", ids: POSTERS[k + "En"].ids || [], group: "groups" })),
  ];

  const pageUrl = (key, lang) => {
    const p = POSTERS[key];
    return lang === "de" ? `/de/poster/${p.file}/` : `/posters/${p.file}/`;
  };

  function renderOne(spec, lang) {
    const de = lang === "de";
    const key = de ? spec.deKey : spec.enKey;
    const p = POSTERS[key];
    const t = p[lang];
    const url = pageUrl(key, lang);
    const enUrl = pageUrl(spec.enKey, "en");
    const jpg = `/img/posters/${p.file}.jpg`;
    const webp = `/img/posters/${p.file}-preview.webp`;
    const mb = fs.statSync(path.join(ROOT, jpg)).size / 1048576;
    const mbStr = de ? mb.toFixed(1).replace(".", ",") : mb.toFixed(1);
    const pw = 1400, ph = Math.round(pw * p.h / p.w);

    const animals = (spec.ids || []).map((id) => ALL_BY_ID[id]).filter(Boolean);
    const namesList = animals.slice(0, 8).map((a) => (de ? D.n(a) : a.name));
    const altRich = animals.length
      ? (de
        ? `${t.title} — maßstabsgetreues Poster mit ${namesList.join(", ")}${animals.length > 8 ? ` und ${animals.length - 8} weiteren` : ""}`
        : `${t.title} — to-scale poster featuring ${namesList.join(", ")}${animals.length > 8 ? ` and ${animals.length - 8} more` : ""}`)
      : t.alt;

    const cr = crumbs(de
      ? [["/de/", "Start"], ["/de/poster/", "Poster"], [url, t.title]]
      : [["/", "Home"], ["/posters/", "Posters"], [url, t.title]]);

    const toolEntries = animals.slice(0, 10).map((a) => [a.id, "m"]);
    const toolHref = toolEntries.length
      ? (de ? D.toolLink(toolEntries) : L.toolLink(toolEntries))
      : (de ? "/de/" : "/");
    const toolLabel = animals.length
      ? (animals.length <= 10
        ? (de ? `Alle ${animals.length} im Vergleichstool öffnen →` : `Compare all ${animals.length} interactively →`)
        : (de ? "Erste 10 im Vergleichstool öffnen →" : "Open first 10 in comparison tool →"))
      : (de ? "Interaktives Vergleichstool öffnen →" : "Open interactive comparison tool →");

    // Table of breeds / animals on this poster
    let tableHtml = "";
    if (animals.length) {
      const H = de ? D.H : L.H;
      const W = de ? D.W : L.W;
      const rows = animals.map((a) => {
        const href = de ? D.breedUrl(a) : a.url;
        const nm = de ? D.n(a) : a.name;
        const hCol = a.sameSexes ? H(a.m.h) : `♂ ${H(a.m.h)}<br>♀ ${H(a.f.h)}`;
        const wCol = a.sameSexes ? W(a.m.w) : `♂ ${W(a.m.w)}<br>♀ ${W(a.f.w)}`;
        const orig = de ? (a.wild ? a.info.originDe : D.originName(a.origin)) : a.origin;
        return `<tr><td><a href="${href}">${esc(nm)}</a></td><td>${hCol}</td><td>${wCol}</td><td>${esc(orig)}</td></tr>`;
      }).join("");
      tableHtml = `<section class="card">
  <h2>${de ? `Auf diesem Poster (${animals.length})` : `Included on this poster (${animals.length})`}</h2>
  <div class="table-scroll"><table class="data-table"><thead><tr><th>${de ? "Rasse / Art" : "Breed / Species"}</th><th>${de ? "Schulterhöhe" : "Shoulder height"}</th><th>${de ? "Gewicht" : "Weight"}</th><th>${de ? "Herkunft" : "Origin"}</th></tr></thead><tbody>${rows}</tbody></table></div>
</section>`;
    } else {
      tableHtml = `<section class="card prose prose-wide">
  <h2>${de ? "Über dieses Poster" : "About this poster"}</h2>
  <p>${de
    ? `Das Poster zeigt über 200 vom American Kennel Club anerkannte Hunderassen maßstabsgetreu nach ihrer Widerristhöhe — vom Zwergdackel bis zum Irischen Wolfshund. Alle Rassen findest du einzeln im <a href="/de/rassen/">Rassenverzeichnis</a> und im <a href="/de/">Vergleichstool</a>.`
    : `This poster brings together more than 200 AKC-recognised breeds at one shared scale — from the Miniature Dachshund to the Irish Wolfhound. Browse every breed individually in the <a href="/breeds/">breed directory</a> or compare any ten side by side in the <a href="/">comparison tool</a>.`}</p>
</section>`;
    }

    // Embed / share snippet for blogs, clubs & forums (natural backlink magnet)
    const embedCode = `<a href="${SITE}${url}" title="${esc(t.title)}"><img src="${SITE}${webp}" alt="${esc(altRich)}" width="${pw}" height="${ph}" loading="lazy"></a>\n<p><small>${de ? "Poster" : "Poster"}: <a href="${SITE}${url}">${esc(t.title)}</a> — ${de ? "via" : "via"} <a href="${SITE}${de ? "/de/" : "/"}">dogsizecomparison.com</a></small></p>`;

    // Related posters (same section first, then others)
    const related = SPECS.filter((s) => s !== spec && s.group === spec.group)
      .concat(SPECS.filter((s) => s !== spec && s.group !== spec.group))
      .slice(0, 3)
      .map((s) => (de ? s.deKey : s.enKey));

    const imgLd = {
      "@type": "ImageObject",
      contentUrl: SITE + jpg,
      thumbnailUrl: SITE + webp,
      width: p.w,
      height: p.h,
      name: t.title,
      description: t.desc,
      caption: altRich,
      creditText: de ? "Hundegrößen-Vergleich" : "Dog Size Comparison",
      copyrightNotice: `© ${new Date().getFullYear()} MILIVON`,
      creator: { "@type": "Organization", name: "MILIVON", url: SITE + "/" },
      license: SITE + (de ? "/de/ueber-die-daten/#urheberrecht" : "/about/#copyright"),
      acquireLicensePage: SITE + url,
    };

    const body = `${cr.html}
<header class="page-head">
  <h1>${esc(t.title)}</h1>
  <p class="lede">${esc(t.desc)}</p>
</header>
<section class="card poster-hero">
  <a href="${jpg}"><img src="${webp}" alt="${esc(altRich)}" width="${pw}" height="${ph}" loading="eager" decoding="async"></a>
  <div class="cta-row">
    <a class="btn" href="${jpg}" download>${de ? `Poster herunterladen (JPG, ${mbStr} MB)` : `Download full-size poster (JPG, ${mbStr} MB)`}</a>
    <a class="btn-ghost" href="${toolHref}">${toolLabel}</a>
    <span class="muted small">${p.w} × ${p.h} px</span>
  </div>
</section>
${tableHtml}
<section class="card prose prose-wide">
  <h2>${de ? "Poster teilen oder auf deiner Website einbetten" : "Share or embed this poster"}</h2>
  <p>${de
    ? "Du darfst dieses Poster kostenlos für privat, Schule, Hundeschule oder Verein drucken und auf deiner Website oder in Foren einbetten — bitte mit Quellenangabe und Link auf dogsizecomparison.com."
    : "You're welcome to print this poster for personal, school or club use, and to embed it on blogs, forums or breed pages — please keep the credit line and link back to dogsizecomparison.com."}</p>
  <div class="embed-box">
    <textarea class="embed-code" rows="3" readonly aria-label="${de ? "HTML-Einbettungscode" : "HTML embed code"}">${esc(embedCode)}</textarea>
    <p><button type="button" class="btn-ghost copy-embed" data-copied="${de ? "Kopiert!" : "Copied!"}">${de ? "HTML-Code kopieren" : "Copy embed code"}</button></p>
  </div>
</section>
<section>
  <h2 class="sec-h">${de ? "Weitere maßstabsgetreue Poster" : "More to-scale posters"}</h2>
  ${posterCards(related, lang)}
  <p><a href="${de ? "/de/poster/" : "/posters/"}">${de ? "Alle Poster ansehen →" : "Browse all posters →"}</a></p>
</section>`;

    const metaTitle = de ? `${t.title} — Kostenloses Poster zum Ausdrucken` : `${t.title} — Free Printable To-Scale Poster`;
    const dlSuffix = de ? " Kostenloser JPG-Download." : " Free high-res JPG download.";
    const metaDesc = (t.desc + dlSuffix).length <= 155 ? t.desc + dlSuffix : L.clipDesc(t.desc, 155);
    const opts = {
      url,
      current: de ? "/de/poster/" : "/posters/",
      title: metaTitle,
      description: metaDesc,
      body,
      ld: [cr.ld, imgLd],
      ogImage: jpg,
      ogAlt: altRich,
      ogW: p.w,
      ogH: p.h,
    };
    if (de) emitDe(url, D.page(opts), 0.65, enUrl);
    else emit(url, page(opts), 0.65);
  }

  for (const spec of SPECS) {
    renderOne(spec, "en");
    renderOne(spec, "de");
  }
};
