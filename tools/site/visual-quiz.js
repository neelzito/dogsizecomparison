/*
 * "Guess the Dog Breed!" Visual, Silhouette & Front-View Recognition Game
 * (/guess-the-breed/ & /de/rasse-raten/), powered by all 272 side & front
 * field-guide illustrations.
 */
const L = require("./lib");
const D = require("./de/lang");
const { BREEDS, N, esc, crumbs, page, faqBlock } = L;

module.exports = function buildVisualQuiz({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/rasse-raten/" : "/guess-the-breed/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Rasse-Raten-Quiz"]] : [["/", "Home"], [url, "Guess the breed quiz"]]);

    const breedsData = BREEDS.map((b) => ({
      id: b.id,
      name: de ? D.n(b) : b.name,
      group: de ? D.groupName(b.group) : L.groupLabel(b.group),
      size: b.size,
      height: de ? D.H(b.m.h) : L.H(b.m.h),
      origin: de ? D.originName(b.origin) : b.origin,
      url: de ? D.breedUrl(b) : b.url,
    }));

    const faq = de ? [
      ["Wie unterscheidet sich das Rasse-Raten-Quiz vom Rassen-Quiz?", "Das Rasse-Raten-Quiz ist ein visuelles Erkennungsspiel mit allen 272 Hunde-Illustrationen (inklusive Schattenriss- und Frontansicht-Modus). Wenn du stattdessen suchst, welche Hunderasse zu deinem Alltag passt, nutze unser Rassen-Quiz („Welche Hunderasse passt zu mir?“)."],
      ["Wie schwer ist der Schattenriss-Modus?", "Im Schattenriss-Modus werden Fellfarben und Abzeichen komplett ausgeblendet – du erkennst die Rasse allein an Körperbau, Ohrenform, Rute und Proportionen."],
      ["Wird mein Bestwert gespeichert?", "Ja, dein persönlicher Bestwert wird lokal in deinem Browser gespeichert – ohne Konto oder Tracking."],
    ] : [
      ["How is this different from the Breed Match Quiz?", "Guess the Dog Breed is a visual recognition game using all 272 dog illustrations (including Silhouette and Front-View challenges). If you want to find which breed fits your lifestyle, try our Breed Match Quiz instead."],
      ["How does the Silhouette Challenge work?", "Silhouette mode hides coat colours and markings so you have to identify each dog purely from its outline, ear set, tail carriage and proportions."],
      ["What is the Front-View Challenge?", "Every breed on Dog Size Comparison has both a side and a front illustration. Front-View mode tests whether you can recognise breeds head-on by face shape, chest width and ear framing."],
    ];
    const fq = faqBlock(faq, de ? "Hunderassen-Erkennungsquiz: häufige Fragen" : "Guess the dog breed quiz: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Hunderasse raten: Bilder-, Schattenriss- & Frontansicht-Quiz" : "Guess the Dog Breed: Visual, Silhouette & Front-View Quiz"}</h1>
  <p class="lede">${de
    ? `Erkennst du alle ${N} Hunderassen an Körperbau, Ohren und Silhouette? Wähle Einsteiger (30 Klassiker) oder Experte (alle ${N} Rassen) – und schalte den Schattenriss- oder Frontansicht-Modus dazu.`
    : `Can you recognise all ${N} dog breeds from their build, ears and outline? Play Beginner (30 iconic breeds) or Master (all ${N} breeds)—and toggle Silhouette or Front-View mode for an extra challenge.`}</p>
</header>

<div id="visual-quiz-studio"></div>

<section class="card" style="margin-top:16px;">
  <h2>${de ? "Mehr entdecken" : "Keep exploring"}</h2>
  <div class="cta-row">
    <a class="btn-primary" href="${de ? "/de/rassen-quiz/" : "/breed-quiz/"}">${de ? "Welche Rasse passt zu mir? (Match-Quiz) →" : "Which breed fits you? (Match quiz) →"}</a>
    <a class="btn-ghost" href="${de ? "/de/doppelgaenger/" : "/lookalikes/"}">${de ? "Ähnliche Rassen unterscheiden →" : "Look-alike breeds guide →"}</a>
    <a class="btn-ghost" href="${de ? "/de/" : "/"}">${de ? "Größenvergleich öffnen →" : "Open size comparison →"}</a>
  </div>
</section>

${fq.html}
<script>window.VISUAL_QUIZ_DATA=${JSON.stringify({ breeds: breedsData }).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? `Hunderasse raten: Bilder- & Schattenriss-Quiz (${N} Rassen)`
      : `Guess the Dog Breed Quiz: Visual & Silhouette Challenge (${N} Breeds)`;
    const description = de
      ? `Teste dein Hundewissen im kostenlosen Bilder-, Schattenriss- und Frontansicht-Quiz mit allen ${N} Hunderassen – von Einsteiger bis Experte.`
      : `Test your dog breed knowledge with our free visual, silhouette and front-view quiz across all ${N} breeds—from 30 classics to Master mode.`;

    const opts = {
      url, current: de ? "/de/rassen/" : "/breeds/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/visual-quiz.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.85, "/guess-the-breed/");
    else emit(url, page(opts), 0.85);
  }
};
