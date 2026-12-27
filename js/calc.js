/*
 * Calculator pages (/calculators/…, /de/rechner/…). Each page has <section data-calc="name">
 * with a form and an output box. Tables (growth curve, crates, airlines, dog
 * years, breed traits) are written into the page by tools/build_site.js.
 */
(function () {
  "use strict";
  const root = document.querySelector("[data-calc]");
  if (!root) return;
  const kind = root.dataset.calc;
  const form = root.querySelector(".calc-form");
  const out = root.querySelector(".calc-out");

  // ---------- language ----------
  const I = window.I18N || null;
  const DE = !!I;
  const tx = (en, de) => (DE ? de : en);
  const nf = (v) => (DE ? String(v).replace(".", ",") : String(v));

  // ---------- data ----------
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const avg = (r) => (r[0] + r[1]) / 2;
  const BY_ID = {};
  for (const r of window.BREED_ROWS) {
    const b = { name: r[0], type: r[3], m: { h: [r[4], r[5]], w: [r[8], r[9]] }, f: { h: [r[6], r[7]], w: [r[10], r[11]] }, life: [r[12], r[13]], ov: r[14] || null };
    b.id = slug(b.name);
    b.dname = DE ? I.names[b.id] || b.name : b.name;
    b.url = DE ? I.urls[b.id] : `/breeds/${b.id}/`;
    const w = (avg(b.m.w) + avg(b.f.w)) / 2;
    b.hAvg = (avg(b.m.h) + avg(b.f.h)) / 2;
    b.wAvg = w;
    b.size = w < 5 ? "Toy" : w < 10 ? "Small" : w < 25 ? "Medium" : w < 45 ? "Large" : "Giant";
    BY_ID[b.id] = b;
  }

  // ---------- units ----------
  let units = "metric";
  const hasUnitToggle = !!form.querySelector(".calc-units");
  const round = (v, d = 0) => { const p = 10 ** d; return Math.round(v * p) / p; };
  const kgTo = (kg) => (units === "metric" ? kg : kg * 2.20462);
  const toKg = (v) => (units === "metric" ? v : v / 2.20462);
  const cmTo = (c) => (units === "metric" ? c : c / 2.54);
  const toCm = (v) => (units === "metric" ? v : v * 2.54);
  const wu = () => (units === "metric" ? "kg" : "lb");
  const hu = () => (units === "metric" ? "cm" : "in");
  const fW = (kg) => { const v = kgTo(kg); return `${nf(round(v, v < 10 ? 1 : 0))} ${wu()}`; };
  const fWR = (r) => { const a = kgTo(r[0]), b = kgTo(r[1]); const d = (v) => nf(round(v, v < 10 ? 1 : 0)); return d(a) === d(b) ? `${d(a)} ${wu()}` : `${d(a)}–${d(b)} ${wu()}`; };
  const fH = (c) => `${nf(round(cmTo(c), units === "metric" ? 0 : 1))} ${hu()}`;
  const sizeOfKg = (kg) => (kg < 5 ? "Toy" : kg < 10 ? "Small" : kg < 25 ? "Medium" : kg < 45 ? "Large" : "Giant");
  const sizeLc = (s) => (DE ? { Toy: "sehr kleine", Small: "kleine", Medium: "mittelgroße", Large: "große", Giant: "sehr große" }[s] : s.toLowerCase());
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function setUnits(next) {
    if (next === units || !hasUnitToggle) return;
    form.querySelectorAll(".unit[data-unit]").forEach((u) => {
      const input = u.parentElement.querySelector("input");
      const v = parseFloat(input.value);
      if (!isFinite(v)) return;
      const f = u.dataset.unit === "w" ? (next === "metric" ? 1 / 2.20462 : 2.20462) : (next === "metric" ? 2.54 : 1 / 2.54);
      input.value = round(v * f, 1);
    });
    units = next;
    form.querySelectorAll(".unit[data-unit]").forEach((u) => (u.textContent = u.dataset.unit === "w" ? wu() : hu()));
    form.querySelectorAll(".calc-units button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.u === units)));
  }

  // ---------- form plumbing ----------
  const val = (name) => form.elements[name] && form.elements[name].value;
  const num = (name) => parseFloat(val(name));
  const seg = (field) => { const b = form.querySelector(`[data-field="${field}"] [aria-pressed="true"]`); return b && b.dataset.v; };
  function showFields() {
    const mode = seg("mode");
    const nobreed = form.elements.breed && !val("breed");
    form.querySelectorAll("[data-show]").forEach((el) => {
      const s = el.dataset.show;
      el.hidden = s === "nobreed" ? !nobreed : mode ? s !== mode : false;
    });
  }
  form.addEventListener("click", (e) => {
    const b = e.target.closest(".seg button");
    if (!b) return;
    const group = b.parentElement;
    if (b.dataset.u && b.dataset.u !== units) {
      setUnits(b.dataset.u);
      if (window.DSC) window.DSC.setUnits(units);
    } else {
      group.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }
    run();
  });
  form.addEventListener("input", run);
  form.addEventListener("change", run);

  // ---------- puppy weight (v2: parent weights, dynamic uncertainty, thresholds, local log & PNG export) ----------
  const PUP_LOG_KEY = "dsc_puppy_log_v1";
  let lastPupSummary = null;

  function loadPupLog() {
    try {
      const raw = JSON.parse(localStorage.getItem(PUP_LOG_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter((x) => x && x.wk > 0 && x.kg > 0).sort((a, b) => a.wk - b.wk) : [];
    } catch { return []; }
  }
  function savePupLog(entries) {
    try { localStorage.setItem(PUP_LOG_KEY, JSON.stringify(entries.slice(0, 30))); } catch {}
  }

  function growthShare(size, wk) {
    const G = window.GROWTH, W = G.weeks, S = G[size];
    if (wk >= W[W.length - 1]) return 1;
    let i = 1;
    while (W[i] < wk) i++;
    return S[i - 1] + ((S[i] - S[i - 1]) * (wk - W[i - 1])) / (W[i] - W[i - 1]);
  }
  function weeksTo(size, share) {
    for (let wk = 1; wk <= 104; wk++) if (growthShare(size, wk) >= share) return wk;
    return 104;
  }
  function meter(range, point, maxV) {
    const p = (v) => Math.max(0, Math.min(100, (v / maxV) * 100));
    return `<div class="meter" aria-hidden="true"><div class="rng" style="left:${p(range[0])}%;width:${p(range[1]) - p(range[0])}%"></div><div class="pt" style="left:${p(point)}%"></div>`
      + `<span class="lbl" style="left:${p(range[0])}%">${fW(range[0])}</span><span class="lbl" style="left:${p(range[1])}%">${fW(range[1])}</span></div>`;
  }
  function growthCurveSvg(size, wkAge, curKg, estKg, loKg, hiKg, stdRange, logEntries) {
    const maxWk = size === "Giant" ? 104 : size === "Large" ? 78 : 52;
    const W = 460, H = 178, pL = 46, pR = 16, pT = 16, pB = 26;
    const maxLog = logEntries.length ? Math.max(...logEntries.map((e) => e.kg)) : 0;
    const maxY = Math.max(hiKg, stdRange ? stdRange[1] : 0, curKg, maxLog) * 1.12;
    const xOf = (wk) => pL + (Math.min(wk, maxWk) / maxWk) * (W - pL - pR);
    const yOf = (kg) => H - pB - (kg / maxY) * (H - pT - pB);
    const wks = window.GROWTH.weeks.filter((w) => w <= maxWk);
    const linePts = wks.map((w) => `${round(xOf(w), 1)},${round(yOf(estKg * growthShare(size, w)), 1)}`).join(" ");
    const bandTop = wks.map((w) => `${round(xOf(w), 1)},${round(yOf(hiKg * growthShare(size, w)), 1)}`);
    const bandBot = [...wks].reverse().map((w) => `${round(xOf(w), 1)},${round(yOf(loKg * growthShare(size, w)), 1)}`);
    const polyPts = [...bandTop, ...bandBot].join(" ");
    let stdBand = "";
    if (stdRange) {
      const yTop = yOf(stdRange[1]), yBot = yOf(stdRange[0]);
      stdBand = `<rect class="gc-std" x="${pL}" y="${round(yTop, 1)}" width="${W - pL - pR}" height="${round(Math.max(2, yBot - yTop), 1)}"/>`;
    }
    let logMarkup = "";
    if (logEntries.length) {
      if (logEntries.length >= 2) {
        const pts = logEntries.map((e) => `${round(xOf(e.wk), 1)},${round(yOf(e.kg), 1)}`).join(" ");
        logMarkup += `<polyline class="gc-log-line" points="${pts}"/>`;
      }
      logMarkup += logEntries.map((e) => `<circle class="gc-log-pt" cx="${round(xOf(e.wk), 1)}" cy="${round(yOf(e.kg), 1)}" r="3.5"/>`).join("");
    }
    const ticks = maxWk === 104 ? [0, 26, 52, 78, 104] : maxWk === 78 ? [0, 16, 39, 52, 78] : [0, 12, 26, 39, 52];
    const xTicks = ticks.map((w) => `<text class="gc-ax" x="${round(xOf(w), 1)}" y="${H - 6}" text-anchor="middle">${w === 0 ? "0" : w >= 52 ? `${round(w / 52, 1)}${tx("y", "J")}` : `${w}${tx("w", "W")}`}</text>`).join("");
    const cx = round(xOf(wkAge), 1), cy = round(yOf(curKg), 1);
    return `<figure class="calc-chart" id="pup-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tx("Projected puppy growth curve", "Geschätzte Wachstumskurve"))}">
      ${stdBand}
      <line class="gc-grid" x1="${pL}" x2="${W - pR}" y1="${round(yOf(estKg), 1)}" y2="${round(yOf(estKg), 1)}"/>
      <line class="gc-ax-line" x1="${pL}" x2="${W - pR}" y1="${H - pB}" y2="${H - pB}"/>
      <polygon class="gc-band" points="${polyPts}"/>
      <polyline class="gc-line" points="${linePts}"/>
      ${logMarkup}
      <circle class="gc-pt" cx="${cx}" cy="${cy}" r="4.5"/>
      <text class="gc-ax" x="${pL - 6}" y="${round(yOf(estKg) + 4, 1)}" text-anchor="end">${nf(round(kgTo(estKg), estKg < 10 ? 1 : 0))} ${wu()}</text>
      <text class="gc-ax" x="${pL - 6}" y="${H - pB + 4}" text-anchor="end">0</text>
      ${xTicks}
    </svg><figcaption class="muted small">${tx("Projected weight curve (shaded = confidence range; dark dot = current weigh-in", "Geschätzte Gewichtskurve (schattiert = Vertrauensbereich; dunkler Punkt = aktuelles Gewicht")}${logEntries.length ? tx("; hollow dots = saved weigh-ins", "; helle Punkte = gespeicherte Messungen") : ""}${stdRange ? tx("; green band = breed standard", "; grünes Band = Rassestandard") : ""}).</figcaption></figure>`;
  }

  function estHeightCm(b, size, estW) {
    if (b) {
      const ratio = b.hAvg ? avg(b.m.h) / Math.pow(avg(b.m.w), 1 / 3) : 18;
      return Math.min(110, Math.max(12, ratio * Math.pow(estW, 1 / 3)));
    }
    const base = { Toy: 22, Small: 30, Medium: 46, Large: 60, Giant: 74 }[size] || 46;
    const baseW = { Toy: 3.5, Small: 7.5, Medium: 17, Large: 33, Giant: 58 }[size] || 17;
    return Math.min(110, Math.max(12, base * Math.pow(estW / baseW, 1 / 3)));
  }

  function recommendCrateForKg(hiKg, b, size) {
    if (!window.CRATES) return null;
    const hCm = estHeightCm(b, size, hiKg);
    const needL = hCm * 1.18 + 7.5;
    const needH = hCm * 1.24 + 5;
    return window.CRATES.find((k) => k.l * 2.54 - 1 >= needL && k.h * 2.54 - 1 >= needH) || null;
  }

  function renderPupCardPng() {
    const svg = document.querySelector("#pup-chart svg");
    if (!svg || !lastPupSummary) throw new Error("no puppy chart");
    const s = lastPupSummary;
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    const font = "Inter, Helvetica, Arial, sans-serif";
    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "460"); clone.setAttribute("height", "178");
    const st = document.createElementNS("http://www.w3.org/2000/svg", "style");
    st.textContent = `.gc-grid{stroke:${v("--grid")};stroke-width:1;stroke-dasharray:3 3}.gc-ax-line{stroke:${v("--ink-3")};stroke-width:1.2}
      .gc-ax{fill:${v("--ink-3")};font:11px ${font}}.gc-std{fill:#2f8a5a;fill-opacity:.16}.gc-band{fill:${v("--accent")};fill-opacity:.18}
      .gc-line{fill:none;stroke:${v("--accent")};stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.gc-pt{fill:${v("--ink")};stroke:${v("--surface")};stroke-width:2}
      .gc-log-line{fill:none;stroke:${v("--ink-2")};stroke-width:1.5;stroke-dasharray:4 3}.gc-log-pt{fill:${v("--surface")};stroke:${v("--ink")};stroke-width:2}`;
    clone.insertBefore(st, clone.firstChild);
    const xml = new XMLSerializer().serializeToString(clone);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const W = 680, H = 410, scale = 2;
        const canvas = document.createElement("canvas");
        canvas.width = W * scale; canvas.height = H * scale;
        const ctx = canvas.getContext("2d");
        ctx.scale(scale, scale);
        ctx.fillStyle = v("--surface"); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = v("--ink-3"); ctx.font = `600 12px ${font}`;
        ctx.fillText(tx("ESTIMATED ADULT WEIGHT", "GESCHÄTZTES ENDGEWICHT"), 28, 36);
        ctx.fillStyle = v("--ink"); ctx.font = `700 34px Fraunces, Georgia, serif`;
        ctx.fillText(`${s.estStr}`, 28, 76);
        ctx.fillStyle = v("--ink-2"); ctx.font = `500 16px ${font}`;
        ctx.fillText(`${tx("Likely range:", "Wahrscheinlicher Bereich:")} ${s.rangeStr}  (${s.confLabel})`, 28, 102);
        ctx.fillStyle = v("--ink-3"); ctx.font = `13px ${font}`;
        ctx.fillText(s.subLine, 28, 124);
        ctx.drawImage(img, 24, 138, 632, 232);
        ctx.strokeStyle = v("--grid"); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(28, 376); ctx.lineTo(W - 28, 376); ctx.stroke();
        ctx.fillStyle = v("--ink-3"); ctx.font = `12px ${font}`;
        ctx.fillText(s.crateLine, 28, 396);
        ctx.fillStyle = v("--accent"); ctx.font = `600 13px ${font}`; ctx.textAlign = "right";
        ctx.fillText(DE ? "dogsizecomparison.com/de/" : "dogsizecomparison.com", W - 28, 396);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("blob failed"))), "image/png");
      };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  function puppy() {
    const b = BY_ID[val("breed")];
    const sex = seg("sex");
    const age = num("age"), wkAge = val("ageUnit") === "m" ? age * 4.345 : age;
    const cur = toKg(num("weight"));
    const momRaw = num("momW"), dadRaw = num("dadW");
    const momKg = momRaw > 0 ? toKg(momRaw) : null;
    const dadKg = dadRaw > 0 ? toKg(dadRaw) : null;
    const hasParents = momKg != null || dadKg != null;

    if (!(age > 0) || !(cur > 0)) return `<p>${tx("Enter your puppy's age and weight.", "Gib Alter und Gewicht deines Welpen ein.")}</p>`;
    if (wkAge < 6) return `<p>${tx("Puppies younger than 6 weeks grow too unevenly for a useful estimate. Try again at 8 weeks or later.", "Welpen unter 6 Wochen wachsen zu ungleichmäßig für eine brauchbare Schätzung. Versuch es ab 8 Wochen noch einmal.")}</p>`;

    // Parent anchor (best predictor for mixed breeds & doodles)
    let parentEst = null, parentSpread = 0;
    if (momKg != null && dadKg != null) {
      const mid = (momKg + dadKg) / 2;
      parentEst = mid * (sex === "m" ? 1.04 : 0.96);
      parentSpread = Math.abs(dadKg - momKg) / 2;
    } else if (momKg != null) {
      parentEst = momKg * (sex === "m" ? 1.12 : 1.0);
    } else if (dadKg != null) {
      parentEst = dadKg * (sex === "m" ? 1.0 : 0.88);
    }

    const size = b ? b.size : (parentEst ? sizeOfKg(parentEst) : val("size"));
    const share = growthShare(size, wkAge);
    const curveEst = cur / share;

    // Blend growth-curve projection with parent weights when provided (younger puppies rely more on parent genetics)
    let est = curveEst;
    if (parentEst != null && share < 0.95) {
      const wParent = wkAge < 12 ? 0.55 : wkAge < 20 ? 0.38 : wkAge < 30 ? 0.22 : 0.1;
      est = curveEst * (1 - wParent) + parentEst * wParent;
    }

    // Honest uncertainty band that reflects data quality & age
    let pctBand;
    if (share >= 0.98) pctBand = 0.06;
    else if (b && wkAge >= 16) pctBand = 0.12;
    else if (b) pctBand = 0.18;
    else if (momKg != null && dadKg != null) pctBand = wkAge >= 16 ? 0.14 : 0.19;
    else if (hasParents) pctBand = wkAge >= 16 ? 0.18 : 0.23;
    else pctBand = wkAge >= 16 ? 0.22 : 0.28;

    let lo = Math.max(cur, est * (1 - pctBand));
    let hi = est * (1 + pctBand);
    if (parentSpread > 0 && !b && share < 0.85) {
      // Mixed litters with very different parent sizes can skew toward either parent
      lo = Math.max(cur, Math.min(lo, est - parentSpread * 0.55));
      hi = Math.max(hi, est + parentSpread * 0.55);
    }

    const conf = pctBand <= 0.14
      ? { cls: "ok", lbl: tx("Higher confidence", "Höhere Genauigkeit") }
      : pctBand <= 0.2
      ? { cls: "warn-t", lbl: tx("Moderate confidence", "Mittlere Genauigkeit") }
      : { cls: "warn-t", lbl: tx("Wide range (mixed / young puppy)", "Breiter Bereich (Mischling / sehr jung)") };

    const logEntries = loadPupLog();
    const ageTxt = val("ageUnit") === "m" ? `${nf(age)} ${tx("months", "Monaten")}` : `${nf(age)} ${tx("weeks", "Wochen")}`;
    const reweighWk = wkAge < 16 ? 16 : wkAge < 24 ? 24 : wkAge < 36 ? 36 : null;

    let html = `<p class="kicker">${tx("Estimated adult weight", "Geschätztes Endgewicht")} · <span class="${conf.cls}">${conf.lbl}</span></p>`;
    html += `<p class="big">${fW(est)} <small>${tx("likely", "wahrscheinlich")} ${fWR([lo, hi])}</small></p>`;

    if (share >= 0.995) {
      html += `<p>${DE ? `In diesem Alter ist ein Hund einer ${sizeLc(size)}n Rasse meist ausgewachsen; das aktuelle Gewicht ist also das Endgewicht.` : `At this age a ${size.toLowerCase()} dog is usually fully grown, so the current weight is the adult weight.`}</p>`;
    } else {
      html += DE
        ? `<p>Ein typischer Welpe einer ${sizeLc(size)}n Rasse hat mit ${ageTxt} etwa <strong>${Math.round(share * 100)} %</strong> seines Endgewichts erreicht und kommt mit rund ${Math.round(weeksTo(size, 0.9) / 4.345)} Monaten auf 90 %.${hasParents ? " Das eingegebene Elterngewicht wurde berücksichtigt." : ""}</p>`
        : `<p>A typical ${size.toLowerCase()}-breed puppy has reached about <strong>${Math.round(share * 100)}%</strong> of its adult weight at ${ageTxt}, and reaches 90% at around ${Math.round(weeksTo(size, 0.9) / 4.345)} months.${hasParents ? " Your parent-weight input is blended into this range." : ""}</p>`;
    }

    if (!b && !hasParents && reweighWk) {
      html += `<p class="muted small">${DE
        ? `Tipp für Mischlinge: Ohne Elterngewichte bleibt die Spanne breit (±${Math.round(pctBand * 100)} %). Ergänze oben das Gewicht der Eltern oder wiege mit ${reweighWk} Wochen erneut, um den Bereich einzugrenzen.`
        : `Mixed-breed note: Without parent weights the range stays wide (±${Math.round(pctBand * 100)}%). Add mother/father weights above or re-weigh at ${reweighWk} weeks to narrow it.`}</p>`;
    } else if (reweighWk && share < 0.9) {
      html += `<p class="muted small">${DE
        ? `Nächster guter Kontrollpunkt: mit <strong>${reweighWk} Wochen</strong> erneut wiegen, um die Schätzung zu verfeinern.`
        : `Best next check-in: re-weigh at <strong>${reweighWk} weeks</strong> to narrow the range.`}</p>`;
    }

    html += growthCurveSvg(size, wkAge, cur, est, lo, hi, b ? b[sex].w : null, logEntries);

    // Threshold risk checks (cabin, apartment lease caps, crate sized for upper bound)
    const cabinStatus = hi <= 6.5
      ? { cls: "ok", text: tx("Likely fits (≤ 8 kg incl. carrier)", "Passt wahrscheinlich (≤ 8 kg inkl. Tasche)") }
      : lo <= 6.5
      ? { cls: "warn-t", text: tx("Borderline — upper estimate exceeds 8 kg limit", "Grenzfall – Obergrenze überschreitet 8-kg-Limit") }
      : { cls: "bad", text: tx("Too heavy for cabin (hold only)", "Zu schwer für die Kabine (Frachtraum)") };

    const leaseCapKg = units === "metric" ? 20 : 22.68; // 20 kg or 50 lb
    const leaseLabel = units === "metric" ? "20 kg" : "50 lb";
    const leaseStatus = hi <= leaseCapKg
      ? { cls: "ok", text: tx(`Stays under a ${leaseLabel} lease cap`, `Bleibt unter einem ${leaseLabel}-Limit`) }
      : lo <= leaseCapKg
      ? { cls: "warn-t", text: tx(`Could cross a ${leaseLabel} lease cap (upper end ${fW(hi)})`, `Könnte ${leaseLabel} überschreiten (bis ${fW(hi)})`) }
      : { cls: "bad", text: tx(`Likely over a ${leaseLabel} lease cap`, `Voraussichtlich über ${leaseLabel}`) };

    const recCrate = recommendCrateForKg(hi, b, size);
    const crateTxt = recCrate
      ? `${recCrate.name} (${units === "metric" ? `${Math.round(recCrate.l * 2.54)} cm / ${recCrate.l}″` : `${recCrate.l}″`}) — ${tx("buy for upper end + use divider", "für Obergrenze kaufen + Trenngitter")}`
      : tx("Giant / 54″+ heavy-duty crate", "Riesig / ab 137 cm (54″+)");

    html += `<div class="calc-thresholds">
      <div><strong>${tx("✈ Airline cabin", "✈ Flugzeugkabine")}</strong><span class="${cabinStatus.cls}">${cabinStatus.text}</span></div>
      <div><strong>${tx("🏠 Lease weight cap", "🏠 Wohnungs-/Gewichtslimit")}</strong><span class="${leaseStatus.cls}">${leaseStatus.text}</span></div>
      <div><strong>${tx("📦 Adult crate", "📦 Erwachsenen-Box")}</strong><span>${crateTxt}</span></div>
    </div>`;

    if (b) {
      const r = b[sex].w;
      const where = est < r[0] * 0.95 ? "below" : est > r[1] * 1.05 ? "above" : "within";
      const whereDe = { below: "unterhalb", above: "oberhalb", within: "innerhalb" }[where];
      html += DE
        ? `<p>Der Rassestandard für ${sex === "m" ? "einen Rüden" : "eine Hündin"} der Rasse ${esc(b.dname)} liegt bei <strong>${fWR(r)}</strong>. Deine Schätzung liegt <strong class="${where === "within" ? "ok" : "warn-t"}">${whereDe}</strong> dieses Bereichs.${where !== "within" ? " Mischlingsanteile, Arbeits- oder Showlinien und das Futter verschieben die Endgröße; frag im Zweifel in deiner Tierarztpraxis nach." : ""}</p>`
        : `<p>The breed standard for a ${sex === "m" ? "male" : "female"} ${esc(b.dname)} is <strong>${fWR(r)}</strong>. Your estimate is <strong class="${where === "within" ? "ok" : "warn-t"}">${where}</strong> that range.${where !== "within" ? " Mixed ancestry, working or show lines and feeding all shift adult size; ask your vet if you're unsure." : ""}</p>`;
      html += meter(r, est, Math.max(r[1], hi) * 1.15);
      html += `<p><a href="${b.url}">${esc(DE ? `${b.dname}: Größenprofil` : `${b.dname} size profile`)} →</a></p>`;
    }

    // Local no-account weigh-in tracker
    const logRows = logEntries.map((e, idx) =>
      `<li><span>${nf(round(e.wk, 1))} ${tx("wk", "Wo.")} · <strong>${fW(e.kg)}</strong>${e.date ? ` <small class="muted">(${esc(e.date)})</small>` : ""}</span><button type="button" class="pup-del" data-del-log="${idx}" aria-label="${tx("Remove", "Entfernen")}">×</button></li>`
    ).join("");
    html += `<div class="pup-log">
      <div class="pup-log-head">
        <strong>${tx("Weigh-in log (saved on this device only)", "Gewichtsverlauf (nur lokal im Browser gespeichert)")}</strong>
        <div class="pup-log-btns">
          <button type="button" class="btn-ghost" data-save-log>${tx("+ Save this weigh-in", "+ Messung speichern")}</button>
          ${logEntries.length ? `<button type="button" class="btn-ghost" data-clear-log>${tx("Clear", "Leeren")}</button>` : ""}
        </div>
      </div>
      ${logEntries.length ? `<ul class="pup-log-list">${logRows}</ul>` : `<p class="muted small">${tx("Save each weigh-in to plot your puppy's real growth dots on the curve above — no account needed.", "Speichere jede Messung, um das echte Wachstum als Punkte auf der Kurve zu sehen – ganz ohne Konto.")}</p>`}
    </div>`;

    const estH = round(estHeightCm(b, size, est), 1);
    const pupName = b ? `${b.dname} (est.)` : tx("My puppy (adult)", "Mein Welpe (erwachsen)");
    const pupType = b ? b.type : "retriever";
    const cmpHref = `${DE ? "/de/" : "/"}#b=my-dog:m${b ? `,${b.id}:${sex}` : ",labrador-retriever:m"}&my=${encodeURIComponent(pupName)}~${estH}~${round(est, 1)}~${pupType}${units === "imperial" ? "&u=imperial" : ""}`;
    const canCopyImg = typeof ClipboardItem !== "undefined" && navigator.clipboard && typeof navigator.clipboard.write === "function";

    html += `<div class="cta-row calc-cta">
      <a class="btn" href="${cmpHref}">${tx("See adult size next to a human →", "Endgröße neben einem Menschen ansehen →")}</a>
      <button type="button" class="btn-ghost" data-dl-pup>${tx("⤓ Download growth card", "⤓ Wachstumskarte (PNG)")}</button>
      ${canCopyImg ? `<button type="button" class="btn-ghost" data-copy-pup>${tx("Copy card", "Karte kopieren")}</button>` : ""}
    </div>`;

    lastPupSummary = {
      estStr: fW(est),
      rangeStr: fWR([lo, hi]),
      confLabel: conf.lbl,
      subLine: `${b ? b.dname : tx("Mixed breed", "Mischling")} · ${sex === "m" ? tx("Male", "Rüde") : tx("Female", "Hündin")} · ${tx("Now", "Aktuell")}: ${fW(cur)} @ ${ageTxt}`,
      crateLine: `${tx("Recommended adult crate:", "Empfohlene Box:")} ${recCrate ? `${recCrate.name} (${recCrate.l}″)` : "54″+"}`,
    };
    return html;
  }

  // ---------- true cost by breed & size ----------
  function computeDogCost(b, customKg, currency, care, groomMode) {
    const kg = b ? b.wAvg : customKg;
    const tr = (b && window.BREED_TRAITS && window.BREED_TRAITS[b.id]) || [2, 2, 2, 2, 2, 2];
    const shed = tr[1], groom = tr[2];
    const life = b ? b.life : (kg < 5 ? [12, 16] : kg < 10 ? [12, 15] : kg < 25 ? [11, 14] : kg < 45 ? [9, 12] : [7, 10]);
    const lifeAvg = avg(life);
    const fx = currency === "EUR" ? 0.92 : 1.0;
    const careMult = care === "low" ? 0.78 : care === "high" ? 1.32 : 1.0;

    // 1. Food: scales with metabolic body weight (kg^0.75). 20 kg typical dog ≈ $68/mo (~€63/mo)
    const foodMid = (16 + 5.6 * Math.pow(kg, 0.75)) * careMult * fx;

    // 2. Grooming: driven by coat tier (1-3) × dog size
    const sizeGroomMult = kg < 7 ? 0.8 : kg < 20 ? 1.0 : kg < 40 ? 1.25 : 1.5;
    let groomMid;
    if (groomMode === "diy") {
      groomMid = (groom === 3 ? 16 : groom === 2 ? 10 : 6) * fx;
    } else if (groom === 3) {
      groomMid = 64 * sizeGroomMult * (care === "low" ? 0.8 : care === "high" ? 1.25 : 1.0) * fx;
    } else if (groom === 2) {
      groomMid = 26 * sizeGroomMult * (care === "low" ? 0.65 : care === "high" ? 1.25 : 1.0) * fx;
    } else {
      groomMid = 10 * fx;
    }

    // 3. Routine vet & preventatives (doses & parasite meds scale with weight)
    const vetMid = (30 + 0.55 * Math.min(kg, 85)) * (care === "low" ? 0.85 : care === "high" ? 1.22 : 1.0) * fx;

    // 4. Insurance / emergency vet reserve (scales with size & giant-breed surgical/med costs)
    const insBase = kg < 10 ? 34 : kg < 25 ? 44 : kg < 45 ? 58 : 78;
    const insMid = insBase * (care === "low" ? 0.65 : care === "high" ? 1.45 : 1.0) * fx;

    // 5. Supplies, treats, waste bags, toys, beds
    const supMid = (16 + 0.35 * Math.min(kg, 75)) * careMult * fx;

    const monthlyMid = foodMid + groomMid + vetMid + insMid + supMid;
    const firstYearExtra = (580 + 7.5 * Math.min(kg, 75)) * (care === "low" ? 0.78 : care === "high" ? 1.3 : 1.0) * fx;
    const annualMid = monthlyMid * 12;
    const firstYearMid = annualMid + firstYearExtra;
    const lifeMid = firstYearExtra + annualMid * lifeAvg;

    return {
      name: b ? b.dname : `${tx("Mixed dog", "Mischling")} (${fW(kg)})`,
      b, kg, shed, groom, life, lifeAvg,
      food: foodMid, groomCost: groomMid, vet: vetMid, ins: insMid, sup: supMid,
      monthly: [monthlyMid * 0.85, monthlyMid * 1.15],
      annual: [annualMid * 0.85, annualMid * 1.15],
      firstYear: [firstYearMid * 0.85, firstYearMid * 1.15],
      lifetime: [lifeMid * 0.82, lifeMid * 1.18],
      monthlyMid, annualMid, firstYearMid, lifeMid, firstYearExtra,
    };
  }

  function dogCost() {
    const b1 = BY_ID[val("breed")];
    const b2 = BY_ID[val("breed2")];
    const customKg = toKg(num("weight")) || 20;
    const currency = seg("currency") || (DE ? "EUR" : "USD");
    const care = seg("care") || "mid";
    const groomMode = seg("groomMode") || "pro";
    const sym = currency === "EUR" ? "€" : "$";
    const fMoney = (v) => {
      const n = Math.round(v / 5) * 5;
      const s = n.toLocaleString(DE ? "de-DE" : "en-US");
      return currency === "EUR" ? `${s} €` : `${sym}${s}`;
    };
    const fMoneyR = (r) => `${fMoney(r[0])}–${fMoney(r[1])}`;

    const c1 = computeDogCost(b1, customKg, currency, care, groomMode);
    const c2 = b2 && (!b1 || b2.id !== b1.id) ? computeDogCost(b2, 20, currency, care, groomMode) : null;

    const cats = [
      { key: "food", lbl: tx("Food", "Futter"), col: "#c2562b" },
      { key: "groomCost", lbl: tx("Grooming", "Fellpflege / Salon"), col: "#8a4fbf" },
      { key: "vet", lbl: tx("Routine vet & meds", "Tierarzt & Vorsorge"), col: "#2f6db5" },
      { key: "ins", lbl: tx("Insurance / emergency fund", "Versicherung / Rücklage"), col: "#3d8b5a" },
      { key: "sup", lbl: tx("Toys, treats & gear", "Zubehör & Leckerlis"), col: "#c9962a" },
    ];

    let html = `<p class="kicker">${esc(c1.name)} · ${fW(c1.kg)} · ${c1.life[0]}–${c1.life[1]} ${tx("yrs lifespan", "Jahre Lebensdauer")}</p>`;
    html += `<div class="cost-cards">
      <div class="cost-tile"><span>${tx("Monthly", "Pro Monat")}</span><strong>${fMoneyR(c1.monthly)}</strong></div>
      <div class="cost-tile"><span>${tx("First year (incl. setup)", "1. Jahr (inkl. Erstausstattung)")}</span><strong>${fMoneyR(c1.firstYear)}</strong></div>
      <div class="cost-tile"><span>${tx(`Lifetime (${nf(round(c1.lifeAvg, 1))} yrs)`, `Lebenszeit (${nf(round(c1.lifeAvg, 1))} J.)`)}</span><strong>${fMoneyR(c1.lifetime)}</strong></div>
    </div>`;

    // Stacked horizontal bar
    html += `<div class="cost-bar" role="img" aria-label="${esc(tx("Monthly cost breakdown", "Monatliche Kostenverteilung"))}">${cats.map((k) => {
      const pct = (c1[k.key] / c1.monthlyMid) * 100;
      return `<span style="width:${pct.toFixed(1)}%;background:${k.col}" title="${esc(k.lbl)}: ~${fMoney(c1[k.key])}/${tx("mo", "Mon.")}"></span>`;
    }).join("")}</div>`;

    // Category breakdown table
    html += `<div class="table-scroll"><table class="data-table"><thead><tr><th>${tx("Category", "Kostenpunkt")}</th><th>${tx("Monthly", "Monatlich")}</th><th>${tx("Per year", "Pro Jahr")}</th><th>${tx("Share", "Anteil")}</th></tr></thead><tbody>`;
    for (const k of cats) {
      const m = c1[k.key];
      const pct = Math.round((m / c1.monthlyMid) * 100);
      html += `<tr><td><span class="dot" style="background:${k.col};display:inline-block;margin-right:6px"></span>${esc(k.lbl)}</td><td>~${fMoney(m)}</td><td>~${fMoney(m * 12)}</td><td>${pct}%</td></tr>`;
    }
    html += `<tr><td><strong>${tx("First-year setup (one-time)", "Erstausstattung & Impfungen (einmalig)")}</strong></td><td colspan="3">~${fMoney(c1.firstYearExtra)} ${tx("(crate, bed, leash, vaccines, spay/neuter — excludes purchase/adoption fee)", "(Box, Bett, Leine, Impfungen, Kastration – ohne Anschaffungspreis)")}</td></tr>`;
    html += `</tbody></table></div>`;

    // Honest breed-specific cost trade-off notes
    const notes = [];
    if (c1.shed === 1 && c1.groom === 3) {
      notes.push(DE
        ? `<strong>Wenig Haaren ≠ wenig Pflegekosten:</strong> ${esc(c1.name)} haart wenig, braucht aber regelmäßiges Scheren und professionelle Pflege – oft ein größerer Posten als das Futter.${groomMode === "diy" ? " Im DIY-Modus sparst du Salonkosten, brauchst aber Zeit und eigene Schermaschine." : ""}`
        : `<strong>Low shedding ≠ low cost:</strong> The ${esc(c1.name)} sheds little, but regular professional clipping often costs more per month than food.${groomMode === "diy" ? " DIY grooming saves salon fees but takes regular time and clipper gear." : ""}`);
    }
    if (c1.kg >= 45) {
      notes.push(DE
        ? `<strong>Riesenhund-Effekt:</strong> Futter, Parasitenmittel, Narkose- und OP-Kosten steigen deutlich mit dem Gewicht; gleichzeitig ist die Lebenserwartung (${c1.life[0]}–${c1.life[1]} Jahre) kürzer als bei kleinen Rassen.`
        : `<strong>Giant-breed effect:</strong> Food, preventative doses, anesthesia and surgical bills scale sharply with weight, though the shorter lifespan (${c1.life[0]}–${c1.life[1]} years) tempers the lifetime total.`);
    } else if (c1.kg < 8) {
      notes.push(DE
        ? `<strong>Langlebigkeits-Effekt:</strong> Kleine Hunde fressen wenig, leben aber oft ${c1.life[0]}–${c1.life[1]} Jahre – laufende Vorsorge, Zahnbehandlung und ggf. Fellpflege summieren sich über viele Jahre.`
        : `<strong>Longevity effect:</strong> Small dogs eat very little, but living ${c1.life[0]}–${c1.life[1]} years means routine vet care, dental cleanings and grooming add up over a much longer lifetime.`);
    }
    if (notes.length) html += `<div class="cost-notes">${notes.map((n) => `<p>${n}</p>`).join("")}</div>`;

    // Side-by-side comparison if Breed 2 selected
    if (c2) {
      const mDiff = c2.monthlyMid - c1.monthlyMid;
      const lDiff = c2.lifeMid - c1.lifeMid;
      const moreMo = mDiff >= 0 ? c2 : c1, lessMo = mDiff >= 0 ? c1 : c2;
      const moreLife = lDiff >= 0 ? c2 : c1, lessLife = lDiff >= 0 ? c1 : c2;
      html += `<h3>${esc(c1.name)} ${tx("vs", "vs.")} ${esc(c2.name)}</h3>`;
      html += `<div class="table-scroll"><table class="data-table"><thead><tr><th></th><th>${esc(c1.name)}</th><th>${esc(c2.name)}</th></tr></thead><tbody>
        <tr><td>${tx("Adult weight", "Gewicht (Ø)")}</td><td>${fW(c1.kg)}</td><td>${fW(c2.kg)}</td></tr>
        <tr><td>${tx("Typical lifespan", "Lebenserwartung")}</td><td>${c1.life[0]}–${c1.life[1]} ${tx("yrs", "J.")}</td><td>${c2.life[0]}–${c2.life[1]} ${tx("yrs", "J.")}</td></tr>
        <tr><td>${tx("Food / month", "Futter / Monat")}</td><td>~${fMoney(c1.food)}</td><td>~${fMoney(c2.food)}</td></tr>
        <tr><td>${tx("Grooming / month", "Pflege / Monat")}</td><td>~${fMoney(c1.groomCost)}</td><td>~${fMoney(c2.groomCost)}</td></tr>
        <tr><td><strong>${tx("Total / month", "Gesamt / Monat")}</strong></td><td><strong>${fMoneyR(c1.monthly)}</strong></td><td><strong>${fMoneyR(c2.monthly)}</strong></td></tr>
        <tr><td><strong>${tx("Estimated lifetime", "Geschätzte Lebenszeit")}</strong></td><td><strong>${fMoneyR(c1.lifetime)}</strong></td><td><strong>${fMoneyR(c2.lifetime)}</strong></td></tr>
      </tbody></table></div>`;
      html += `<p>${DE
        ? `<strong>Im Vergleich:</strong> ${esc(moreMo.name)} kostet pro Monat rund <strong>${fMoney(Math.abs(mDiff))} mehr</strong> als ${esc(lessMo.name)}. Über die gesamte Lebenszeit liegt ${esc(moreLife.name)} etwa <strong>${fMoney(Math.abs(lDiff))} höher</strong>.`
        : `<strong>Bottom line:</strong> The ${esc(moreMo.name)} runs roughly <strong>${fMoney(Math.abs(mDiff))}/month more</strong> than the ${esc(lessMo.name)}. Over a full lifetime, the ${esc(moreLife.name)} totals about <strong>${fMoney(Math.abs(lDiff))} more</strong>.`}</p>`;
    }

    const cmpIds = [b1 && b1.id, b2 && b2.id].filter(Boolean);
    if (cmpIds.length) {
      const href = `${DE ? "/de/" : "/"}#b=${cmpIds.map((id) => `${id}:m`).join(",")}`;
      html += `<p class="calc-cta"><a class="btn-ghost" href="${href}">${cmpIds.length > 1 ? tx("Compare their sizes side by side →", "Beide Rassen maßstabsgetreu vergleichen →") : tx("See this breed drawn to scale →", "Rasse maßstabsgetreu ansehen →")}</a></p>`;
    }
    return html;
  }

  // ---------- crate size ----------
  function crateSvg(lenCm, topCm, crateCm, b) {
    const cw = crateCm.l, ch = crateCm.h;
    const W = 400, H = 190, padL = 36, padR = 20, padT = 22, padB = 34;
    const maxL = Math.max(cw, lenCm) * 1.08, maxH = Math.max(ch, topCm) * 1.12;
    const k = Math.min((W - padL - padR) / maxL, (H - padT - padB) / maxH);
    const bx = padL + ((W - padL - padR) - cw * k) / 2;
    const by = H - padB;
    const cWpx = cw * k, cHpx = ch * k;
    let dogMarkup = "";
    if (window.DogRenderer) {
      const s = window.DogRenderer.build(b ? b.type : "retriever", b ? b.ov : null);
      const scale = (topCm / s.maxY) * k;
      const dw = (s.maxX - s.minX) * scale;
      const dx = bx + (cWpx - dw) / 2 - s.minX * scale;
      dogMarkup = `<g class="crate-dog" transform="translate(${round(dx, 1)} ${by}) scale(${round(scale, 3)} ${round(-scale, 3)})">${s.markup}</g>`;
    }
    return `<figure class="calc-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tx("Dog inside recommended crate", "Hund in der empfohlenen Box"))}">
      <rect class="crate-box" x="${round(bx, 1)}" y="${round(by - cHpx, 1)}" width="${round(cWpx, 1)}" height="${round(cHpx, 1)}" rx="6"/>
      ${dogMarkup}
      <line class="gc-ax-line" x1="${round(bx, 1)}" x2="${round(bx + cWpx, 1)}" y1="${by + 12}" y2="${by + 12}"/>
      <text class="gc-ax" x="${round(bx + cWpx / 2, 1)}" y="${by + 26}" text-anchor="middle">${fH(cw)}</text>
      <line class="gc-ax-line" x1="${round(bx - 10, 1)}" x2="${round(bx - 10, 1)}" y1="${round(by - cHpx, 1)}" y2="${by}"/>
      <text class="gc-ax" x="${round(bx - 14, 1)}" y="${round(by - cHpx / 2 + 4, 1)}" text-anchor="end">${fH(ch)}</text>
    </svg></figure>`;
  }
  function crate() {
    let len, top, note = "", b = null;
    const isIata = seg("crateKind") === "iata";
    if (seg("mode") === "breed") {
      b = BY_ID[val("breed")];
      if (!b) return `<p>${tx("Choose a breed, or switch to <strong>My measurements</strong>.", "Wähle eine Rasse oder wechsle zu <strong>Eigenen Maßen</strong>.")}</p>`;
      const sex = seg("sex");
      const [lu, tu] = window.CRATE_BODY[b.id];
      const r = b[sex].h, withers = r[0] + 0.75 * (r[1] - r[0]);
      len = lu * withers * 0.88; top = withers * Math.max(1.14, tu * 0.8);
      note = DE
        ? `<p>Geschätzt für ${sex === "m" ? "einen ausgewachsenen Rüden" : "eine ausgewachsene Hündin"} der Rasse ${esc(b.dname)} (${fH(withers)} Schulterhöhe): etwa ${fH(len)} lang und ${fH(top)} hoch bis zum Scheitel. Miss deinen Hund für eine genaue Passform.</p>`
        : `<p>Estimated for a fully grown ${sex === "m" ? "male" : "female"} ${esc(b.dname)} (${fH(withers)} at the shoulder): about ${fH(len)} long and ${fH(top)} tall to the top of the head. Measure your own dog for a precise fit.</p>`;
    } else {
      len = toCm(num("len")); top = toCm(num("top"));
      if (!(len > 0) || !(top > 0)) return `<p>${tx("Enter your dog's length and head height.", "Gib Länge und Kopfhöhe deines Hundes ein.")}</p>`;
    }
    const padL = isIata ? 10 : 7.5, padH = isIata ? 7.5 : 5;
    const needL = len + padL, needH = top + padH;
    const fit = window.CRATES.find((k) => k.l * 2.54 - 1 >= needL && k.h * 2.54 - 1 >= needH);
    const dims = (k) => units === "metric" ? `${Math.round(k.l * 2.54)} × ${Math.round(k.w * 2.54)} × ${Math.round(k.h * 2.54)} cm` : `${k.l} × ${k.w} × ${k.h} in`;
    let html = `<p class="kicker">${isIata ? tx("Recommended IATA travel crate size", "Empfohlene IATA-Flugbox") : tx("Recommended crate", "Empfohlene Hundebox")}</p>`;
    if (fit) html += DE ? `<p class="big">${fit.name} <small>${dims(fit)} (${fit.l}″)</small></p>` : `<p class="big">${fit.l}″ ${fit.name} <small>${dims(fit)}</small></p>`;
    else html += DE
      ? `<p class="big">Riesig / Sonderanfertigung <small>größer als 137-cm-Boxen</small></p><p>Dein Hund braucht mehr Platz, als übliche Boxen bieten. Suche nach besonders stabilen Boxen für sehr große Rassen (ab etwa 150 cm) oder einem maßgefertigten Zwinger.</p>`
      : `<p class="big">Giant / custom <small>larger than 54″ crates</small></p><p>Your dog needs more room than standard crates offer. Look for heavy-duty giant-breed crates (60″ and up) or a custom-built kennel.</p>`;
    html += DE
      ? `<p>Innen sollte die Box mindestens <strong>${fH(needL)} lang</strong> und <strong>${fH(needH)} hoch</strong> sein${isIata ? " (inkl. extra Kopffreiheit für IATA-Flugboxen mit aufrechten Ohren, plus harte Schale und Belüftung an vier Seiten)" : `: Länge des Hundes plus 7,5 cm, Kopfhöhe plus 5 cm`}.</p>${note}`
      : `<p>Inside, the crate should be at least <strong>${fH(needL)} long</strong> and <strong>${fH(needH)} high</strong>${isIata ? " (extra IATA headroom so ears do not touch when standing, hard-sided shell required)" : `: dog length plus ${units === "metric" ? "7.5 cm" : "3 in"}, head height plus ${units === "metric" ? "5 cm" : "2 in"}`}.</p>${note}`;
    html += crateSvg(len, top, fit ? { l: fit.l * 2.54, h: fit.h * 2.54 } : { l: needL + 5, h: needH + 5 }, b);
    if (fit) {
      const i = window.CRATES.indexOf(fit);
      html += `<table class="data-table"><tbody>${window.CRATES.slice(Math.max(0, i - 1), i + 2).map((k) => `<tr><td>${k.name} (${k.l}″)</td><td>${dims(k)}</td><td>${k === fit ? `<span class="ok">${tx("Best fit", "Passt am besten")}</span>` : window.CRATES.indexOf(k) < i ? `<span class="bad">${tx("Too small", "Zu klein")}</span>` : tx("Roomier", "Geräumiger")}</td></tr>`).join("")}</tbody></table>`;
    }
    return html;
  }

  // ---------- airline cabin ----------
  function airline() {
    let w, label, dogH = null, dogL = null;
    if (seg("mode") === "breed") {
      const b = BY_ID[val("breed")];
      if (!b) return `<p>${tx("Choose a breed, or switch to <strong>My dog's weight</strong>.", "Wähle eine Rasse oder wechsle zu <strong>Gewicht meines Hundes</strong>.")}</p>`;
      const sex = seg("sex");
      w = b[sex].w;
      label = DE ? `${sex === "m" ? "Ein Rüde" : "Eine Hündin"} der Rasse ${esc(b.dname)} wiegt ${fWR(w)}` : `A ${sex === "m" ? "male" : "female"} ${esc(b.dname)} weighs ${fWR(w)}`;
      const body = window.CRATE_BODY && window.CRATE_BODY[b.id];
      const withersAvg = avg(b[sex].h);
      dogH = withersAvg;
      if (body) dogL = body[0] * withersAvg * 0.85;
    } else {
      const x = toKg(num("weight"));
      if (!(x > 0)) return `<p>${tx("Enter your dog's weight.", "Gib das Gewicht deines Hundes ein.")}</p>`;
      w = [x, x]; label = tx(`Your dog weighs ${fW(x)}`, `Dein Hund wiegt ${fW(x)}`);
    }
    const carrier = toKg(num("carrier")) || 0;
    const region = val("region") || "";
    const list = window.AIRLINES.airlines.filter((a) => !region || a.region === region);
    const rows = list.map((a) => {
      let res, cls;
      const maxH = a.maxCm ? a.maxCm[2] : null;
      const maxL = a.maxCm ? a.maxCm[0] : null;
      const tightSize = dogH != null && maxH != null && (dogH > maxH + 2 || (dogL != null && maxL != null && dogL > maxL + 4));
      if (!a.cabin) { res = tx("No pets in cabin", "Keine Tiere in der Kabine"); cls = "bad"; }
      else if (a.limitKg == null) {
        if (w[0] > 9 || (dogH != null && maxH != null && dogH > maxH + 7)) {
          res = tx("No weight limit, but too big for an under-seat carrier", "Keine Gewichtsgrenze, aber zu groß für eine Tasche unter dem Sitz");
          cls = "bad";
        } else if (w[1] > 9 || tightSize) {
          res = dogH != null && maxH != null && dogH > maxH + 2
            ? tx(`No weight limit, but shoulder height (~${fH(dogH)}) is tall for a ${fH(maxH)} carrier`, `Keine Gewichtsgrenze, aber Schulterhöhe (~${fH(dogH)}) knapp für ${fH(maxH)} Höhe`)
            : tx("No weight limit; bigger dogs won't fit under the seat", "Keine Gewichtsgrenze; größere Hunde passen nicht unter den Sitz");
          cls = "warn-t";
        } else {
          res = tx("Fits (no weight limit, carrier must fit under seat)", "Passt (keine Gewichtsgrenze, Tasche muss unter den Sitz passen)");
          cls = "ok";
        }
      } else {
        const tot = [w[0] + carrier, w[1] + carrier];
        if (tot[1] <= a.limitKg) {
          if (tightSize) {
            res = tx(`Weight fits (${fW(tot[1])}/${fW(a.limitKg)}), but shoulder height (~${fH(dogH)}) exceeds ~${fH(maxH)} carrier`, `Gewicht passt (${fW(tot[1])}/${fW(a.limitKg)}), aber Schulterhöhe (~${fH(dogH)}) über ~${fH(maxH)} Tasche`);
            cls = "warn-t";
          } else {
            res = tx(`Fits (${fW(tot[1])} of ${fW(a.limitKg)})`, `Passt (${fW(tot[1])} von ${fW(a.limitKg)})`);
            cls = "ok";
          }
        } else if (tot[0] <= a.limitKg) {
          res = tx(`Lighter dogs only (limit ${fW(a.limitKg)})`, `Nur leichtere Hunde (Grenze ${fW(a.limitKg)})`);
          cls = "warn-t";
        } else {
          res = tx(`${fW(tot[0] - a.limitKg)} over the ${fW(a.limitKg)} limit`, `${fW(tot[0] - a.limitKg)} über der Grenze von ${fW(a.limitKg)}`);
          cls = "bad";
        }
      }
      return { a, res, cls };
    });
    const n = rows.filter((r) => r.cls === "ok").length, s = rows.filter((r) => r.cls === "warn-t").length;
    return `<p class="kicker">${tx("Result", "Ergebnis")}</p><p class="big">${n} <small>${DE ? `von ${rows.length} Airlines${s ? `, dazu ${s}, wenn Hund/Größe knapp passt` : ""}` : `of ${rows.length} airlines${s ? `, plus ${s} marginal or lighter dogs only` : ""}`}</small></p>
      <p>${label}${carrier ? tx(`, ${fW(carrier)} with the carrier added`, `, mit Tasche ${fW(carrier)} mehr`) : ""}${dogH != null ? tx(` (avg shoulder height ~${fH(dogH)})`, ` (Ø Schulterhöhe ~${fH(dogH)})`) : ""}.</p>
      <table class="data-table"><thead><tr><th>Airline</th><th>${tx("Cabin rule & fit", "Kabinenregel & Passform")}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.a.name)}${r.a.verified ? "" : "*"}</td><td class="${r.cls}">${esc(r.res)}</td></tr>`).join("")}</tbody></table>
      <p class="table-note">${DE ? `Regeln zuletzt geprüft: ${esc(window.AIRLINES.reviewed)}. * Nicht auf der Website der Airline bestätigt. Prüft Gewicht und – bei Rassen – geschätzte Schulterhöhe gegen übliche Taschenmaße unter dem Sitz.` : `Rules last reviewed ${esc(window.AIRLINES.reviewed)}. * Not confirmed on the airline's own website. Checks both weight and—for breeds—estimated shoulder height against under-seat carrier heights.`}</p>`;
  }

  // ---------- dog years ----------
  function dogYears() {
    const y = (num("years") || 0) + (num("months") || 0) / 12;
    if (!(y > 0)) return `<p>${tx("Enter your dog's age.", "Gib das Alter deines Hundes ein.")}</p>`;
    const b = BY_ID[val("breed")];
    const size0 = b ? b.size : val("size");
    const size = size0 === "Toy" ? "Small" : size0;
    const T = window.DOG_YEARS[size];
    let human;
    if (y < 1) human = T[0] * y;
    else if (y >= T.length) human = T[T.length - 1] + (y - T.length) * (T[T.length - 1] - T[T.length - 2]);
    else { const i = Math.floor(y); human = T[i - 1] + (T[i] - T[i - 1]) * (y - i); }
    const dna = y >= 0.5 ? 16 * Math.log(y) + 31 : null;
    let html = `<p class="kicker">${tx("In human years", "In Menschenjahren")}</p><p class="big">${Math.round(human)} <small>${tx("years old", "Jahre alt")}</small></p>`;
    html += DE
      ? `<p>Nach der tierärztlichen Alterstabelle für ${sizeLc(size0)} Hunde.${dna != null ? ` Die DNA-basierte Formel (16 × ln(Alter) + 31) ergibt <strong>${Math.round(dna)}</strong>.` : ""}</p>`
      : `<p>Based on the veterinary age chart for ${size0.toLowerCase()} dogs.${dna != null ? ` The DNA-based formula (16 × ln(age) + 31) gives <strong>${Math.round(dna)}</strong>.` : ""}</p>`;
    const stage = DE
      ? (human < 12 ? "Welpe" : human < 20 ? "Junghund" : human < 50 ? "Erwachsen" : human < 70 ? "Reifer Hund" : "Senior")
      : (human < 12 ? "a puppy" : human < 20 ? "an adolescent" : human < 50 ? "an adult" : human < 70 ? "a mature adult" : "a senior");
    html += `<p>${tx("Life stage", "Lebensphase")}: <strong>${stage}</strong>.</p>`;
    const typical = b ? avg(b.life) : { Toy: 14, Small: 13.5, Medium: 12.5, Large: 11, Giant: 9 }[size0];
    const lifePct = Math.min(100, Math.round((y / typical) * 100));
    html += `<div class="life-bar" aria-hidden="true"><div class="life-fill" style="width:${lifePct}%"></div></div>`;
    if (b) {
      html += DE
        ? `<p>Hunde der Rasse ${esc(b.dname)} werden typischerweise ${b.life[0]}–${b.life[1]} Jahre alt; dein Hund hat also etwa <strong>${Math.round((y / typical) * 100)} %</strong> einer typischen Lebensspanne erreicht. <a href="${b.url}">${esc(b.dname)}: Rasseporträt →</a></p>`
        : `<p>The ${esc(b.dname)} typically lives ${b.life[0]}–${b.life[1]} years, so your dog is about <strong>${Math.round((y / typical) * 100)}%</strong> of the way through a typical lifespan. <a href="${b.url}">${esc(b.dname)} profile →</a></p>`;
    }
    return html;
  }

  // ---------- output event delegation (puppy weigh-in log + growth card PNG) ----------
  out.addEventListener("click", async (e) => {
    if (e.target.closest("[data-save-log]")) {
      const age = num("age"), wkAge = val("ageUnit") === "m" ? age * 4.345 : age;
      const cur = toKg(num("weight"));
      if (wkAge >= 6 && cur > 0) {
        const list = loadPupLog().filter((x) => Math.abs(x.wk - wkAge) > 0.25);
        list.push({ wk: round(wkAge, 1), kg: round(cur, 2), date: new Date().toISOString().slice(0, 10) });
        list.sort((a, b) => a.wk - b.wk);
        savePupLog(list);
        run();
      }
      return;
    }
    if (e.target.closest("[data-clear-log]")) {
      savePupLog([]);
      run();
      return;
    }
    const delBtn = e.target.closest("[data-del-log]");
    if (delBtn) {
      const idx = +delBtn.dataset.delLog;
      const list = loadPupLog();
      list.splice(idx, 1);
      savePupLog(list);
      run();
      return;
    }
    const dlBtn = e.target.closest("[data-dl-pup]");
    if (dlBtn) {
      try {
        const blob = await renderPupCardPng();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = tx("puppy-growth-estimate.png", "welpen-wachstum-schaetzung.png");
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } catch (err) { console.error(err); }
      return;
    }
    const cpBtn = e.target.closest("[data-copy-pup]");
    if (cpBtn) {
      const orig = cpBtn.textContent;
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": renderPupCardPng() })]);
        cpBtn.textContent = tx("Copied!", "Kopiert!");
        setTimeout(() => { cpBtn.textContent = orig; }, 2000);
      } catch (err) {
        console.error(err);
        cpBtn.textContent = tx("Use Download instead", "Nutze Herunterladen");
        setTimeout(() => { cpBtn.textContent = orig; }, 2200);
      }
    }
  });

  function run() {
    showFields();
    out.innerHTML = { "puppy-weight": puppy, "dog-cost": dogCost, "crate-size": crate, "airline-cabin": airline, "dog-years": dogYears }[kind]();
  }
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.slice(1));
  const qb = h.get("breed") || q.get("breed");
  if (qb && BY_ID[qb] && form.elements.breed) form.elements.breed.value = qb;
  const qb2 = h.get("breed2") || q.get("breed2");
  if (qb2 && BY_ID[qb2] && form.elements.breed2) form.elements.breed2.value = qb2;
  if (hasUnitToggle && window.DSC && window.DSC.getUnits() === "imperial") setUnits("imperial");
  run();
})();
