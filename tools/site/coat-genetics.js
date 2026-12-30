/*
 * Interactive Dog Coat Colours, Patterns & Mendelian Coat Genetics Calculator
 * (/coat-genetics/ & /de/fellfarben-genetik/).
 * Implements exact Mendelian inheritance across 6 core canine coat loci:
 *   E (Extension / MC1R), K (Dominant Black / Brindle / CBD103),
 *   A (Agouti / ASIP), B (Brown/Liver / TYRP1), D (Dilution / MLPH),
 *   M (Merle / PMEL — with explicit Double-Merle deafness/blindness health warning!).
 */
const L = require("./lib");
const D = require("./de/lang");
const { esc, crumbs, page, faqBlock } = L;

const LOCI_REF = [
  {
    code: "E (MC1R)", color: "#a7421d",
    en: { name: "Extension — Yellow / Red vs. Dark Pigment", desc: "Two recessive copies (e/e) switch off all black/brown eumelanin in the coat, producing Yellow Labs, Golden Retrievers, Red Setters and Cream Frenchies—hiding any K, A or Merle genes underneath!" },
    de: { name: "Extension (E-Lokus) — Gelb/Rot vs. dunkles Pigment", desc: "Zwei rezessive Kopien (e/e) blockieren dunkles Eumelanin im Fell und erzeugen Gelbe Labradore, Golden Retriever oder rote Hunde – darunter können K-, A- oder sogar Merle-Gene unsichtbar verborgen liegen!" },
  },
  {
    code: "K (CBD103)", color: "#1e293b",
    en: { name: "Dominant Black & Brindle", desc: "Hierarchy: KB (solid dark coat) > kbr (brindle tiger stripes) > ky (lets the Agouti A-locus express sable, tan points or wolf-sable). Black Labs and solid poodles carry KB." },
    de: { name: "K-Lokus — Dominantes Schwarz & Gestromt (Brindle)", desc: "Dominanzreihe: KB (einfarbig dunkel) > kbr (gestromt/Brindle) > ky (lässt den Agouti-A-Lokus sichtbar werden, z. B. Zobel oder Black-and-Tan)." },
  },
  {
    code: "A (ASIP)", color: "#b0731a",
    en: { name: "Agouti — Sable, Tan Points & Recessive Black", desc: "Only visible when a dog is ky/ky and has at least one E allele. Hierarchy: ay (fawn/sable) > aw (agouti/wolf-sable) > at (black-and-tan / tricolour like Rottweilers & Aussies) > a (recessive black)." },
    de: { name: "Agouti (A-Lokus) — Zobel, Loh-Abzeichen & Rezessives Schwarz", desc: "Wird nur bei ky/ky sichtbar. Reihe: ay (Fawn/Zobel) > aw (Wolfsgrau/Agouti) > at (Black-and-Tan / Tricolour wie Rottweiler & Aussies) > a (rezessives Schwarz)." },
  },
  {
    code: "B (TYRP1)", color: "#78350f",
    en: { name: "Brown / Chocolate / Liver", desc: "Recessive (b/b) converts black pigment into chocolate/liver across coat, nose leather and eye rims (Chocolate Labrador, Red Australian Shepherd, Liver Vizsla/Weimaraner base)." },
    de: { name: "Braun / Schoko / Liver (B-Lokus)", desc: "Rezessiv (b/b) wandelt schwarzes Pigment in Schokoladenbraun/Liver an Fell, Nasenspiegel und Lidrändern um (z. B. brauner Labrador, Red Aussie)." },
  },
  {
    code: "D (MLPH)", color: "#475569",
    en: { name: "Dilution — Blue & Isabella (Lilac)", desc: "Recessive (d/d) dilutes black pigment to steel-blue/slate (Weimaraner, Blue French Bulldog, Blue Dane) and chocolate (b/b d/d) to Isabella/Lilac. In some breeds, d/d carries Colour Dilution Alopecia (CDA) risk." },
    de: { name: "Dilution / Verdünnung (D-Lokus) — Blau & Isabella", desc: "Rezessiv (d/d) hellt Schwarz zu Blau/Silbergrau (Weimaraner, blaue Dogge) und Braun (b/b d/d) zu Isabella/Lilac auf. Bei manchen Rassen besteht Risiko für Farbmutantenalopezie (CDA)." },
  },
  {
    code: "M (PMEL)", color: "#b91c1c",
    en: { name: "Merle — Mottled Patches & Double-Merle Warning", desc: "Single copy (M/m) creates mottled blue/red merle coats (Australian Shepherd, Border Collie, Dachshund dapple). Crossing two merles produces 25% homozygous Double-Merle (M/M) puppies with severe congenital deafness and eye defects—banned by ethical breed clubs and German Tierschutzgesetz (§11b Qualzucht)." },
    de: { name: "Merle (M-Lokus) — Marmorierung & Doppel-Merle-Warnung!", desc: "Einfach (M/m) erzeugt Blue- oder Red-Merle (Aussie, Border Collie, Tigerdackel). Die Verpaarung zweier Merle-Träger erzeugt 25 % homozygote Doppel-Merle (M/M) mit hoher Gefahr für Taubheit und schwere Augendefekte – in Deutschland nach § 11b Tierschutzgesetz (Qualzucht) verboten!" },
  },
];

module.exports = function buildCoatGenetics({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/fellfarben-genetik/" : "/coat-genetics/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Fellfarben-Genetik"]] : [["/", "Home"], [url, "Coat colour genetics"]]);

    const faq = de ? [
      ["Warum darf man niemals zwei Merle-Hunde miteinander verpaaren?", "Bei einer Merle × Merle-Verpaarung (M/m × M/m) erben statistisch 25 % der Welpen das Merle-Allel doppelt (M/M, Doppel-Merle). Dadurch fehlt Pigment im Innenohr und in der Augenanlage, was sehr häufig zu Taubheit, Blindheit oder Mikrophthalmie führt. Auch versteckte „Cryptic Merles“ oder e/e-Hunde können Merle tragen – daher ist vor jeder Zucht ein DNA-Test Pflicht."],
      ["Wie entstehen die drei Labrador-Farben Schwarz, Braun und Gelb?", "Nur zwei Gene reichen aus: E (MC1R) und B (TYRP1). Jeder e/e-Labrador wird gelb (unabhängig von B); bei E/_ entscheidet B/_ (schwarz) gegen b/b (schokoladenbraun)."],
      ["Was bedeutet „Isabella“ oder „Lilac“ beim Hund?", "Isabella (auch Lilac genannt) entsteht, wenn ein Hund gleichzeitig reinerbig braun (b/b) UND reinerbig verdünnt (d/d) ist – wie beim Weimaraner oder seltenen Dobermännern."],
    ] : [
      ["Why should two merle dogs NEVER be bred together?", "Crossing two merle dogs (M/m × M/m) produces a 25% risk of homozygous Double-Merle (M/M) puppies. Loss of pigment cells in the inner ear and developing eye frequently causes profound deafness, blindness or microphthalmia. Because e/e yellow/red coats can hide merle invisibly, DNA testing is essential before breeding."],
      ["How do Labrador Retrievers produce black, chocolate and yellow puppies?", "Just two loci—E (MC1R) and B (TYRP1). Any e/e dog is yellow regardless of B; dogs with at least one E are black if B/_ or chocolate if b/b."],
      ["What creates a 'blue' or 'Isabella / lilac' coat?", "Two copies of the recessive Dilution gene (d/d) dilute black pigment into blue/grey and dilute chocolate pigment (b/b d/d) into pale fawn-taupe known as Isabella or lilac."],
    ];
    const fq = faqBlock(faq, de ? "Hundefarben & Genetik: häufige Fragen" : "Dog coat genetics: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Fellfarben-Genetik beim Hund & Mendelscher Welpenfarben-Rechner" : "Dog Coat Colour Genetics & Mendelian Puppy Coat Calculator"}</h1>
  <p class="lede">${de
    ? "Verstehe die 6 wichtigsten Farbloci des Hundes (E, K, A, B, D und M/Merle) und berechne exakte Mendelsche Wahrscheinlichkeiten für Verpaarungen – inklusive automatischer Doppel-Merle-Warnung."
    : "Explore the 6 core canine coat-colour loci (E, K, A, B, D and M/Merle) and compute exact Mendelian litter probabilities—with automatic Double-Merle health warnings."}</p>
</header>

<div id="coat-genetics-studio"></div>

<section class="card" style="margin-top:16px;">
  <h2>${de ? "Die 6 wichtigsten Fellfarben-Gene im Überblick" : "The 6 core canine coat-colour loci explained"}</h2>
  <div class="tp-grid">
    ${LOCI_REF.map((l) => {
      const t = de ? l.de : l.en;
      return `<article class="tp-card" style="border-top-color:${l.color};">
        <div class="gl-card-head">
          <h3>${esc(t.name)}</h3>
          <span class="gl-cat-pill" style="color:#fff;border-color:${l.color};background:${l.color};">${esc(l.code)}</span>
        </div>
        <p class="small muted" style="margin:8px 0 0;line-height:1.55;">${esc(t.desc)}</p>
      </article>`;
    }).join("")}
  </div>
</section>

${fq.html}`;

    const title = de
      ? "Fellfarben-Genetik Hund & Welpenfarben-Rechner (E, K, A, B, D, Merle)"
      : "Dog Coat Colour Genetics & Puppy Colour Calculator (E, K, A, B, D, Merle)";
    const description = de
      ? "Interaktiver Fellfarben-Rechner für Hunde nach Mendel: berechne Labrador-Farben, Blue/Isabella-Verdünnung, Black-and-Tan, Brindle und Merle inkl. Doppel-Merle-Warnung."
      : "Interactive Mendelian dog coat colour calculator covering Extension, Dominant Black/Brindle, Agouti, Brown, Dilution (blue/lilac) and Merle with Double-Merle risk warnings.";

    const opts = {
      url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/coat-genetics-lab.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.8, "/coat-genetics/");
    else emit(url, page(opts), 0.8);
  }
};
