/*
 * Interactive Dog Body Language Decoder, Canine Pain Checklist &
 * Bite-Safety Quiz (/body-language/ & /de/koerpersprache/).
 */
(function () {
  "use strict";

  const root = document.getElementById("body-language-studio");
  const data = window.BODY_LANG_DATA;
  if (!root || !data) return;

  const DE = document.documentElement.lang === "de";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const moodMap = Object.fromEntries(data.moods.map((m) => [m.id, m]));
  const st = {
    postureId: data.postures[0].id,
    mood: "all",
    pain: Object.fromEntries(data.pain.map((u) => [u.id, 0])),
    quizIdx: 0,
    quizPick: null,
    quizScore: 0,
    quizDone: false,
  };

  function dogHeadSvg(p, color) {
    const eyeEl = p.eye === "whale"
      ? `<circle cx="72" cy="48" r="4.6" fill="#fff" stroke="${color}" stroke-width="1.3"/><circle cx="74" cy="48" r="2.2" fill="currentColor"/>`
      : p.eye === "hard"
        ? `<circle cx="72" cy="48" r="3.4" fill="currentColor"/><line x1="65" y1="42" x2="78" y2="44.5" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`
        : p.eye === "wide"
          ? `<circle cx="72" cy="48" r="3.4" fill="currentColor"/>`
          : `<path d="M68,48 Q72,44.5 76,48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`;

    const mouthEl = p.mouth === "open"
      ? `<path d="M84,64 Q93,68 98,64 Q94,74 86,70" fill="${color}33" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`
      : p.mouth === "lick"
        ? `<path d="M84,64 L98,63" stroke="currentColor" stroke-width="1.7"/><path d="M97,62 Q104,58 102,54" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>`
        : p.mouth === "snarl"
          ? `<path d="M82,63 L87,60 L92,63 L97,60 L101,64" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/><path d="M85,63 L86.5,68 M91,62.5 L92.5,68 M96,62 L97.5,67" stroke="${color}" stroke-width="1.6"/>`
          : `<path d="M84,64 L99,64" stroke="${p.mouth === "tight" ? color : "currentColor"}" stroke-width="${p.mouth === "tight" ? "2.4" : "1.8"}" stroke-linecap="round"/>`;

    return `<svg viewBox="0 0 120 92" width="96" height="74" aria-hidden="true" style="display:block;margin:0 auto;">
      <!-- Canine head & neck silhouette facing right -->
      <path d="M22,88 C26,64 36,44 50,34 L66,33 C76,34 83,42 90,48 L102,51 C106,53 106,61 100,66 C94,70 86,70 78,69 C68,69 60,74 56,88" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.78"/>
      <!-- Nose -->
      <ellipse cx="102" cy="53" rx="3.4" ry="2.6" fill="currentColor" opacity="0.85"/>
      ${eyeEl}
      ${mouthEl}
      <!-- Expressive ear rotated around base (52,36) -->
      <path d="M46,38 Q42,14 55,10 Q63,17 58,38 Z" fill="${color}" stroke="${color}" stroke-width="1.5" transform="rotate(${p.earDeg} 52 36)"/>
    </svg>`;
  }

  function render() {
    const active = data.postures.find((x) => x.id === st.postureId) || data.postures[0];
    const activeMood = moodMap[active.mood];
    const filteredSignals = data.signals.filter((s) => st.mood === "all" || s.mood === st.mood);

    const painTotal = Object.values(st.pain).reduce((a, b) => a + b, 0);
    const painBand = painTotal === 0
      ? { color: "#15803d", txt: DE ? "0 / 10 — Keine auffälligen Schmerzzeichen ausgewählt." : "0 / 10 — No pain indicators selected." }
      : painTotal <= 3
        ? { color: "#c2621a", txt: DE ? `${painTotal} / 10 — Leichte bis mittlere Auffälligkeiten: genau beobachten, Aktivität schonen und bei Anhalten tierärztlich abklären.` : `${painTotal} / 10 — Mild to moderate cues: monitor closely, rest from strenuous play and consult your vet if signs persist.` }
        : { color: "#b91c1c", txt: DE ? `${painTotal} / 10 — Deutliche Schmerzzeichen: zeitnahe tierärztliche Untersuchung empfohlen!` : `${painTotal} / 10 — Clear signs of possible pain: prompt veterinary assessment recommended.` };

    const q = data.quiz[st.quizIdx];

    root.innerHTML = `
      <section class="card">
        <h2>${DE ? "1. Gesichts- & Ohrensprache des Hundes (5 Kernzustände)" : "1. Canine face & ear posture (5 core states)"}</h2>
        <p class="muted small">${DE ? "Lies Ohren, Augen, Maul und Körperhaltung immer zusammen – Rassen mit Schlappohren oder dichtem Fell zeigen Signale subtiler, aber nach demselben Prinzip." : "Always read ears, eyes, mouth and body together—flop-eared or heavily coated breeds show the same signals more subtly at the ear base and muzzle."}</p>
        <div class="ear-grid">
          ${data.postures.map((p) => {
            const m = moodMap[p.mood];
            return `<button type="button" class="ear-btn ${p.id === st.postureId ? "is-active" : ""}" style="--ec:${m.color}" data-pos="${p.id}" aria-pressed="${p.id === st.postureId}">
              ${dogHeadSvg(p, m.color)}
              <strong>${esc(p.name)}</strong>
              <span class="small muted">${esc(p.summary)}</span>
            </button>`;
          }).join("")}
        </div>
        <div class="bcs-detail" style="border-left-color:${activeMood.color};margin-top:12px;">
          <div class="anat-card-head">
            <span class="anat-badge" style="background:${activeMood.color}">${esc(activeMood.label)}</span>
            <strong>${esc(active.name)}</strong>
          </div>
          <p style="margin:8px 0 0;">${esc(active.detail)}</p>
        </div>
      </section>

      <section class="card" style="margin-top:16px;">
        <h2>${DE ? "2. Körpersprache & Beschwichtigungssignale (14 Schlüsselsignale)" : "2. Body language & calming signals decoder (14 key cues)"}</h2>
        <div class="finder-chips" style="margin:10px 0 14px;" role="group">
          <button type="button" class="f-chip ${st.mood === "all" ? "is-on" : ""}" data-mood="all">${DE ? "Alle" : "All"} (${data.signals.length})</button>
          ${data.moods.map((m) => {
            const cnt = data.signals.filter((s) => s.mood === m.id).length;
            return `<button type="button" class="f-chip ${st.mood === m.id ? "is-on" : ""}" data-mood="${m.id}" style="--cc:${m.color}">${esc(m.label)} (${cnt})</button>`;
          }).join("")}
        </div>
        <div class="tp-grid">
          ${filteredSignals.map((s) => {
            const m = moodMap[s.mood];
            return `<article class="tp-card" style="border-top-color:${m.color};">
              <div class="gl-card-head">
                <div>
                  <span class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.04em;">${esc(s.part)}</span>
                  <h3>${esc(s.name)}</h3>
                </div>
                <span class="gl-cat-pill" style="color:#fff;border-color:${m.color};background:${m.color};">${esc(m.label)}</span>
              </div>
              <p class="small" style="margin:6px 0 4px;"><strong>${esc(s.meaning)}</strong></p>
              <p class="small muted" style="margin:0;line-height:1.5;">${esc(s.detail)}</p>
            </article>`;
          }).join("")}
        </div>
      </section>

      <section class="card" style="margin-top:16px;">
        <h2>${DE ? "3. Schmerzzeichen beim Hund erkennen (Lern-Checkliste)" : "3. Recognising hidden pain in dogs (educational checklist)"}</h2>
        <p class="muted small">${DE ? "Viele Hunde zeigen Schmerzen nicht durch Jaulen, sondern durch Rückzug, Steifheit, Hecheln in Ruhe oder plötzliches Schnappen bei Berührung (reines Lernwerkzeug, ersetzt keine tierärztliche Diagnose)." : "Dogs rarely whimper from chronic pain—more often they show stiffness, restlessness, panting at rest or sudden touch sensitivity. Click through the 5 domains below (educational reference only)."}</p>
        <div class="hgs-grid">
          ${data.pain.map((u) => {
            const val = st.pain[u.id];
            const desc = val === 0 ? u.s0 : val === 1 ? u.s1 : u.s2;
            return `<div class="hgs-row">
              <div class="hgs-head">
                <strong>${esc(u.name)}</strong>
                <div class="hgs-btns" role="group">
                  ${[0, 1, 2].map((v) => `<button type="button" class="hgs-btn ${val === v ? "is-on" : ""}" data-pain="${u.id}" data-val="${v}">${v}</button>`).join("")}
                </div>
              </div>
              <p class="small muted" style="margin:6px 0 0;">${esc(desc)}</p>
            </div>`;
          }).join("")}
        </div>
        <div class="bcs-detail" style="border-left-color:${painBand.color};margin-top:12px;">
          <strong style="color:${painBand.color};">${esc(painBand.txt)}</strong>
        </div>
      </section>

      <section class="card" style="margin-top:16px;">
        <h2>${DE ? "4. Praxis-Quiz: Kannst du Hunde sicher lesen?" : "4. Bite-safety quiz: can you read a dog safely?"}</h2>
        ${st.quizDone ? `
          <div class="bcs-detail" style="border-left-color:#15803d;">
            <strong>${DE ? `Ergebnis: ${st.quizScore} von ${data.quiz.length} richtig!` : `Score: ${st.quizScore} out of ${data.quiz.length} correct!`}</strong>
            <p class="small muted" style="margin:6px 0 10px;">${DE ? "Goldene Regel für Kinder und Erwachsene: Immer zuerst fragen, den Hund herankommen lassen, Stresssignale (Whale Eye, Züngeln, Einfrieren) respektieren und niemals beim Fressen oder Schlafen stören." : "Golden rule for kids and adults: always ask first, let the dog approach you, respect calming signals (whale eye, lip lick, freeze) and never disturb a sleeping or eating dog."}</p>
            <button type="button" class="btn-primary" id="bl-restart">${DE ? "Quiz neu starten" : "Restart quiz"}</button>
          </div>
        ` : `
          <p class="small muted" style="margin:0 0 8px;">${DE ? `Frage ${st.quizIdx + 1} von ${data.quiz.length}` : `Question ${st.quizIdx + 1} of ${data.quiz.length}`}</p>
          <p style="font-weight:700;margin:0 0 10px;">${esc(q.q)}</p>
          <div class="quiz-opts">
            ${q.opts.map((opt, idx) => {
              let cls = "quiz-opt";
              if (st.quizPick !== null) {
                if (idx === q.ans) cls += " is-right";
                else if (idx === st.quizPick) cls += " is-wrong";
              }
              return `<button type="button" class="${cls}" data-qopt="${idx}" ${st.quizPick !== null ? "disabled" : ""}>${esc(opt)}</button>`;
            }).join("")}
          </div>
          ${st.quizPick !== null ? `
            <div class="bcs-detail" style="border-left-color:${st.quizPick === q.ans ? "#15803d" : "#b91c1c"};margin-top:10px;">
              <strong>${st.quizPick === q.ans ? (DE ? "Richtig!" : "Correct!") : (DE ? "Nicht ganz:" : "Not quite:")}</strong>
              <p class="small" style="margin:4px 0 10px;">${esc(q.exp)}</p>
              <button type="button" class="btn-primary" id="bl-next">${st.quizIdx + 1 < data.quiz.length ? (DE ? "Nächste Frage →" : "Next question →") : (DE ? "Auswertung anzeigen →" : "See results →")}</button>
            </div>
          ` : ""}
        `}
      </section>
    `;

    root.querySelectorAll("[data-pos]").forEach((btn) =>
      btn.addEventListener("click", () => { st.postureId = btn.dataset.pos; render(); })
    );
    root.querySelectorAll("[data-mood]").forEach((btn) =>
      btn.addEventListener("click", () => { st.mood = btn.dataset.mood; render(); })
    );
    root.querySelectorAll("[data-pain]").forEach((btn) =>
      btn.addEventListener("click", () => { st.pain[btn.dataset.pain] = +btn.dataset.val; render(); })
    );
    root.querySelectorAll("[data-qopt]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const pick = +btn.dataset.qopt;
        st.quizPick = pick;
        if (pick === q.ans) st.quizScore++;
        render();
      })
    );
    const nextBtn = document.getElementById("bl-next");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      if (st.quizIdx + 1 < data.quiz.length) { st.quizIdx++; st.quizPick = null; }
      else st.quizDone = true;
      render();
    });
    const rstBtn = document.getElementById("bl-restart");
    if (rstBtn) rstBtn.addEventListener("click", () => {
      st.quizIdx = 0; st.quizPick = null; st.quizScore = 0; st.quizDone = false;
      render();
    });
  }

  render();
})();
