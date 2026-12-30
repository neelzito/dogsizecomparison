/*
 * Interactive Progress Tracker for "Start Here: First-Time Dog Owner Roadmap"
 * (/start-here/ & /de/einstieg/). Persists completed steps in localStorage.
 */
(function () {
  "use strict";

  const root = document.getElementById("roadmap-tracker");
  if (!root) return;

  const DE = document.documentElement.lang === "de";
  const KEY = "dsc_roadmap_done_v1";
  const cards = [...document.querySelectorAll("[data-step-id]")];
  if (!cards.length) return;

  let done = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(saved)) done = new Set(saved);
  } catch (_) {}

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch (_) {}
  }

  function sync() {
    const n = cards.filter((c) => done.has(c.dataset.stepId)).length;
    const pct = Math.round((n / cards.length) * 100);
    root.innerHTML = `
      <div class="rm-progress-row">
        <div>
          <strong>${DE ? `Dein Fortschritt: ${n} von ${cards.length} Schritten erledigt (${pct} %)` : `Your progress: ${n} of ${cards.length} steps completed (${pct}%)`}</strong>
          <div class="small muted">${n === cards.length
            ? (DE ? "Stark! Du hast alle 8 Grundlagen-Schritte durchgesehen." : "Well done! You've covered all 8 core dog-owner fundamentals.")
            : (DE ? "Hake jeden Schritt ab, sobald du ihn durchgesehen hast (wird lokal im Browser gespeichert)." : "Tick off each step as you explore it (saved privately in your browser).")}</div>
        </div>
        ${n > 0 ? `<button type="button" class="f-chip" id="rm-reset">${DE ? "Zurücksetzen" : "Reset"}</button>` : ""}
      </div>
      <div class="rm-bar"><div class="rm-bar-fill" style="width:${pct}%"></div></div>
    `;
    const rst = document.getElementById("rm-reset");
    if (rst) rst.addEventListener("click", () => { done.clear(); save(); sync(); });

    for (const card of cards) {
      const id = card.dataset.stepId;
      const isDone = done.has(id);
      card.classList.toggle("is-done", isDone);
      const cb = card.querySelector("input[type=checkbox]");
      if (cb) cb.checked = isDone;
    }
  }

  for (const card of cards) {
    const cb = card.querySelector("input[type=checkbox]");
    if (!cb) continue;
    cb.addEventListener("change", () => {
      if (cb.checked) done.add(card.dataset.stepId);
      else done.delete(card.dataset.stepId);
      save();
      sync();
    });
  }

  sync();
})();
