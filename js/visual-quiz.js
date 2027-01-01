/*
 * Interactive "Guess the Dog Breed!" Visual, Silhouette & Front-View Quiz
 * (/guess-the-breed/ & /de/rasse-raten/) powered by all 274 dog drawings.
 */
(function () {
  "use strict";

  const root = document.getElementById("visual-quiz-studio");
  const data = window.VISUAL_QUIZ_DATA;
  if (!root || !data || !data.breeds) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BEST_KEY = "dsc_visual_quiz_best_v1";

  const ICONIC_30 = new Set([
    "chihuahua", "pomeranian", "yorkshire-terrier", "pug", "french-bulldog",
    "dachshund-standard", "beagle", "pembroke-welsh-corgi", "border-collie",
    "australian-shepherd", "labrador-retriever", "golden-retriever",
    "german-shepherd-dog", "siberian-husky", "alaskan-malamute", "standard-poodle",
    "rottweiler", "doberman-pinscher", "boxer", "great-dane", "irish-wolfhound",
    "saint-bernard", "dalmatian", "greyhound", "shiba-inu", "akita-inu-japanese",
    "chow-chow", "bernese-mountain-dog", "samoyed", "bulldog-english",
  ]);

  const ROUND_LEN = 10;
  let best = 0;
  try { best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0; } catch (_) {}

  const st = {
    diff: "beginner", // beginner | all
    silhouette: false,
    frontView: false,
    pool: [],
    idx: 0,
    opts: [],
    picked: null,
    score: 0,
    streak: 0,
    maxStreak: 0,
    done: false,
  };

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startRound() {
    const base = st.diff === "beginner"
      ? data.breeds.filter((b) => ICONIC_30.has(b.id))
      : data.breeds;
    st.pool = shuffle(base).slice(0, ROUND_LEN);
    st.idx = 0;
    st.score = 0;
    st.streak = 0;
    st.maxStreak = 0;
    st.done = false;
    setupQuestion();
  }

  function setupQuestion() {
    st.picked = null;
    const target = st.pool[st.idx];
    const others = data.breeds.filter((b) => b.id !== target.id);
    const sameGrp = shuffle(others.filter((b) => b.group === target.group || b.size === target.size));
    const rest = shuffle(others.filter((b) => b.group !== target.group && b.size !== target.size));
    const distractors = [...sameGrp.slice(0, 2), ...rest].slice(0, 3);
    st.opts = shuffle([target, ...distractors]);
    render();
  }

  function render() {
    const target = st.pool[st.idx];
    const revealed = st.picked !== null;
    const isSil = st.silhouette && !revealed;
    const imgSrc = st.frontView
      ? `/img/dogs/front/${esc(target.id)}.webp`
      : `/img/dogs/web/${esc(target.id)}.webp`;

    root.innerHTML = `
      <section class="card">
        <div class="bq-top">
          <div class="finder-chips" role="group" aria-label="${DE ? "Spielmodus" : "Game mode"}">
            <button type="button" class="f-chip ${st.diff === "beginner" ? "is-on" : ""}" data-diff="beginner">${DE ? "Einsteiger (30 Klassiker)" : "Beginner (30 iconic breeds)"}</button>
            <button type="button" class="f-chip ${st.diff === "all" ? "is-on" : ""}" data-diff="all">${DE ? `Experte (alle ${data.breeds.length} Rassen)` : `Master (all ${data.breeds.length} breeds)`}</button>
            <button type="button" class="f-chip ${st.silhouette ? "is-on" : ""}" id="bq-sil" style="--cc:#7b4fb5">${DE ? "Schattenriss-Modus" : "Silhouette challenge"}</button>
            <button type="button" class="f-chip ${st.frontView ? "is-on" : ""}" id="bq-front" style="--cc:#2f6db5">${DE ? "Frontansicht" : "Front view"}</button>
          </div>
          <div class="bq-stats small">
            <span>${DE ? "Punkte:" : "Score:"} <strong>${st.score}</strong>/${ROUND_LEN}</span>
            <span>${DE ? "Serie:" : "Streak:"} <strong>${st.streak}</strong></span>
            <span>${DE ? "Bestwert:" : "Best:"} <strong>${best}</strong>/${ROUND_LEN}</span>
          </div>
        </div>

        ${st.done ? `
          <div class="bq-finish">
            <h2>${DE ? `Runde beendet: ${st.score} von ${ROUND_LEN} richtig!` : `Round complete: ${st.score} out of ${ROUND_LEN} correct!`}</h2>
            <p class="muted">${st.score >= 9
              ? (DE ? "Herausragend! Echte Hundekenner-Leistung – probiere jetzt den Experten-, Schattenriss- oder Frontansicht-Modus." : "Outstanding! True dog-breed expert—try Master mode, Silhouette, or Front-View next.")
              : st.score >= 6
                ? (DE ? "Starkes Ergebnis! Noch ein paar Runden und du erkennst fast jede Rasse auf einen Blick." : "Great job! A few more rounds and you'll spot breeds at a glance.")
                : (DE ? "Guter Einstieg – schau dir nach jeder Frage Schulterhöhe und Herkunft an, um dir die Rassen einzuprägen." : "Solid start—check the height and origin clue after each question to build your eye quickly.")}</p>
            <p class="small muted">${DE ? `Längste Serie: ${st.maxStreak} · Persönlicher Bestwert: ${best}/${ROUND_LEN}` : `Longest streak: ${st.maxStreak} · Personal best: ${best}/${ROUND_LEN}`}</p>
            <button type="button" class="btn-primary" id="bq-again">${DE ? "Neue 10er-Runde starten →" : "Play another 10-breed round →"}</button>
          </div>
        ` : `
          <div class="bq-progress small muted">${DE ? `Frage ${st.idx + 1} von ${ROUND_LEN}` : `Question ${st.idx + 1} of ${ROUND_LEN}`} · ${esc(target.group)} · ${esc(target.height)}</div>
          <div class="bq-stage">
            <img src="${imgSrc}" alt="${revealed ? esc(target.name) : (DE ? "Welche Hunderasse ist das?" : "Mystery dog breed")}" class="bq-img ${isSil ? "is-sil" : ""}">
          </div>
          <div class="bq-opts">
            ${st.opts.map((o) => {
              let cls = "quiz-opt";
              if (revealed) {
                if (o.id === target.id) cls += " is-right";
                else if (o.id === st.picked) cls += " is-wrong";
              }
              return `<button type="button" class="${cls}" data-pick="${esc(o.id)}" ${revealed ? "disabled" : ""}>${esc(o.name)}</button>`;
            }).join("")}
          </div>
          ${revealed ? `
            <div class="bcs-detail" style="border-left-color:${st.picked === target.id ? "#15803d" : "#b91c1c"};margin-top:12px;">
              <div class="bq-rev-row">
                <div>
                  <strong>${st.picked === target.id ? (DE ? "Richtig!" : "Correct!") : (DE ? `Gesucht war: ${target.name}` : `It's the ${target.name}`)}</strong>
                  <p class="small muted" style="margin:4px 0 0;">${esc(target.origin)} · ${esc(target.height)} · <a href="${esc(target.url)}">${DE ? "Rasseporträt öffnen →" : "Open full breed profile →"}</a></p>
                </div>
                <button type="button" class="btn-primary" id="bq-next">${st.idx + 1 < ROUND_LEN ? (DE ? "Nächster Hund →" : "Next dog →") : (DE ? "Ergebnis anzeigen →" : "See final score →")}</button>
              </div>
            </div>
          ` : ""}
        `}
      </section>
    `;

    root.querySelectorAll("[data-diff]").forEach((btn) =>
      btn.addEventListener("click", () => { st.diff = btn.dataset.diff; startRound(); })
    );
    document.getElementById("bq-sil").addEventListener("click", () => { st.silhouette = !st.silhouette; render(); });
    document.getElementById("bq-front").addEventListener("click", () => { st.frontView = !st.frontView; render(); });
    root.querySelectorAll("[data-pick]").forEach((btn) =>
      btn.addEventListener("click", () => {
        st.picked = btn.dataset.pick;
        if (st.picked === target.id) {
          st.score++;
          st.streak++;
          if (st.streak > st.maxStreak) st.maxStreak = st.streak;
        } else {
          st.streak = 0;
        }
        if (st.score > best) {
          best = st.score;
          try { localStorage.setItem(BEST_KEY, String(best)); } catch (_) {}
        }
        render();
      })
    );
    const nextBtn = document.getElementById("bq-next");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      if (st.idx + 1 < ROUND_LEN) { st.idx++; setupQuestion(); }
      else { st.done = true; render(); }
    });
    const againBtn = document.getElementById("bq-again");
    if (againBtn) againBtn.addEventListener("click", startRound);
  }

  startRound();
})();
