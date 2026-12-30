/*
 * Embeddable Interactive Size-Comparison Widget Builder (/embed/ & /de/einbetten/)
 * AND chrome-free standalone widget page (/widget/).
 */
const L = require("./lib");
const D = require("./de/lang");
const { BREEDS, WILD, esc, crumbs, page, faqBlock } = L;

module.exports = function buildEmbed({ emit, emitDe }) {
  // 1. Chrome-free standalone /widget/ page (noindex, lightweight)
  const widgetHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Dog Size Comparison Widget</title>
  <meta name="robots" content="noindex" />
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fffbf3; color: #10293e; font: 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; }
    .dsc-w-box { padding: 8px 10px 6px; }
    .dsc-w-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding-top: 6px; margin-top: 4px; border-top: 1px solid #e4dbc9; font-size: 12px; color: #536876; }
    .dsc-w-foot a { color: #a7421d; font-weight: 700; text-decoration: none; }
    .dsc-w-foot a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div id="dsc-widget"></div>
  <script src="/js/i18n-de.js"></script>
  <script src="/js/breeds.js"></script>
  <script src="/js/wild.js"></script>
  <script src="/js/dog-images.js"></script>
  <script src="/js/dog-images-front.js"></script>
  <script src="/js/embed-builder.js"></script>
</body>
</html>
`;
  emit("/widget/", widgetHtml, 0.1);

  // 2. Embed Builder pages (/embed/ & /de/einbetten/)
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/einbetten/" : "/embed/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Größen-Widget einbetten"]] : [["/", "Home"], [url, "Embed size widget"]]);

    const allRows = [...(de ? D.sortDe(BREEDS) : BREEDS), ...WILD];
    const breedsData = allRows.map((b) => ({
      id: b.id,
      name: de ? D.n(b) : b.name,
      draw: Math.round(b.hAvg),
    }));

    const faq = de ? [
      ["Darf ich das Hundegrößen-Widget kostenlos auf meinem Blog oder meiner Vereinsseite einbetten?", "Ja! Das Widget ist kostenlos für Hunde-Blogs, Züchter, Tierheime, Hundeschulen und Artikel nutzbar – solange der kleine Quellenlink zu dogsizecomparison.com unverändert bleibt."],
      ["Funktioniert das Widget auch auf Smartphones?", "Ja, die SVG-Grafik passt sich automatisch jeder Bildschirmbreite an."],
      ["Wie drucke ich eine Rasse- oder Vergleichsseite sauber aus?", "Jede Seite auf dogsizecomparison.com hat ein eigenes Druck-Stylesheet: Drücke einfach Strg+P (bzw. ⌘+P auf dem Mac), um Navigation und Fußzeile automatisch auszublenden."],
    ] : [
      ["Is the dog size comparison widget free to embed?", "Yes! Bloggers, breeders, shelters, rescues, trainers and journalists are welcome to embed the widget for free as long as the attribution link back to dogsizecomparison.com stays intact."],
      ["Is the embedded chart responsive on mobile?", "Yes—the to-scale SVG chart scales cleanly to fit any column or phone screen width."],
      ["How do I print a breed or comparison handout cleanly?", "Every page on dogsizecomparison.com includes a dedicated print stylesheet. Press Ctrl+P (or ⌘+P on Mac) on any breed, comparison or poster page to hide the header, navigation and footer automatically."],
    ];
    const fq = faqBlock(faq, de ? "Größen-Widget & Druck: häufige Fragen" : "Embeddable widget & printing: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Interaktives Hundegrößen-Widget zum Einbetten" : "Embeddable Dog Size Comparison Widget"}</h1>
  <p class="lede">${de
    ? "Stell bis zu 4 Hunderassen (oder Wölfe) in Seiten- oder Frontansicht neben einem Menschen zusammen und kopiere den fertigen HTML-Code für Blog, Tierheim, Züchterseite oder Artikel."
    : "Pick up to 4 dog breeds (or wild canids) in side or front view beside a human figure and copy a responsive iframe embed for your blog, rescue, breeder site or article."}</p>
</header>

<div id="embed-builder"></div>

<section class="card" style="margin-top:16px;">
  <h2>${de ? "Fertige Poster zum Ausdrucken" : "Ready-to-print posters"}</h2>
  <p class="muted small" style="margin:0 0 12px;">${de
    ? "Du suchst hochauflösende Plakate im Großformat statt eines Widgets? Schau dir unsere 21 kostenlosen Poster an."
    : "Looking for high-resolution printable wall charts instead of an interactive widget? Browse our 21 free to-scale posters."}</p>
  <div class="cta-row">
    <a class="btn-primary" href="${de ? "/de/poster/" : "/posters/"}">${de ? "Alle Poster ansehen →" : "Browse all posters →"}</a>
    <a class="btn-ghost" href="${de ? "/de/" : "/"}">${de ? "Großes Vergleichstool öffnen →" : "Open full comparison tool →"}</a>
  </div>
</section>

${fq.html}
<script>window.EMBED_DATA=${JSON.stringify({ breeds: breedsData }).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? "Hundegrößen-Widget einbetten: Kostenloser Größenvergleich für Blogs & Websites"
      : "Embeddable Dog Size Comparison Widget (Free HTML Iframe)";
    const description = de
      ? "Kostenloses, maßstabsgetreues Hundegrößen-Widget zum Einbetten per iframe. Bis zu 4 Rassen in Seiten- oder Frontansicht direkt in Artikel, Züchter- oder Tierheimseiten einbinden."
      : "Free responsive dog breed size comparison widget for blogs, shelters and breeders. Compare up to 4 breeds in side or front view with copy-paste iframe code.";

    const opts = {
      url, current: de ? "/de/poster/" : "/posters/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/embed-builder.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.75, "/embed/");
    else emit(url, page(opts), 0.75);
  }
};
