/*
 * Calculator pages (/calculators/…, /de/rechner/…). Each page has <section data-calc="name">
 * with a form and an output box. Tables (growth curve, crates, airlines, dog
 * years) are written into the page by tools/build_site.js.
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

  // ---------- puppy weight ----------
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
  function growthCurveSvg(size, wkAge, curKg, estKg, loKg, hiKg, stdRange) {
    const maxWk = size === "Giant" ? 104 : size === "Large" ? 78 : 52;
    const W = 460, H = 170, pL = 42, pR = 16, pT = 16, pB = 26;
    const maxY = Math.max(hiKg, stdRange ? stdRange[1] : 0, curKg) * 1.12;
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
    const ticks = maxWk === 104 ? [0, 26, 52, 78, 104] : maxWk === 78 ? [0, 16, 39, 52, 78] : [0, 12, 26, 39, 52];
    const xTicks = ticks.map((w) => `<text class="gc-ax" x="${round(xOf(w), 1)}" y="${H - 6}" text-anchor="middle">${w === 0 ? "0" : w >= 52 ? `${round(w / 52, 1)}y` : `${w}w`}</text>`).join("");
    const cx = round(xOf(wkAge), 1), cy = round(yOf(curKg), 1);
    return `<figure class="calc-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tx("Projected puppy growth curve", "Geschätzte Wachstumskurve"))}">
      ${stdBand}
      <line class="gc-grid" x1="${pL}" x2="${W - pR}" y1="${round(yOf(estKg), 1)}" y2="${round(yOf(estKg), 1)}"/>
      <line class="gc-ax-line" x1="${pL}" x2="${W - pR}" y1="${H - pB}" y2="${H - pB}"/>
      <polygon class="gc-band" points="${polyPts}"/>
      <polyline class="gc-line" points="${linePts}"/>
      <circle class="gc-pt" cx="${cx}" cy="${cy}" r="4.5"/>
      <text class="gc-ax" x="${pL - 6}" y="${round(yOf(estKg) + 4, 1)}" text-anchor="end">${nf(round(kgTo(estKg), estKg < 10 ? 1 : 0))} ${wu()}</text>
      <text class="gc-ax" x="${pL - 6}" y="${H - pB + 4}" text-anchor="end">0</text>
      ${xTicks}
    </svg><figcaption class="muted small">${tx("Projected weight curve (shaded = ±15% range; dot = your puppy now", "Geschätzte Gewichtskurve (schattiert = ±15 %-Bereich; Punkt = aktuelles Gewicht")}${stdRange ? tx("; horizontal band = breed standard", "; waagrechtes Band = Rassestandard") : ""}).</figcaption></figure>`;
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
  function puppy() {
    const b = BY_ID[val("breed")];
    const size = b ? b.size : val("size");
    const sex = seg("sex");
    const age = num("age"), wkAge = val("ageUnit") === "m" ? age * 4.345 : age;
    const cur = toKg(num("weight"));
    if (!(age > 0) || !(cur > 0)) return `<p>${tx("Enter your puppy's age and weight.", "Gib Alter und Gewicht deines Welpen ein.")}</p>`;
    if (wkAge < 6) return `<p>${tx("Puppies younger than 6 weeks grow too unevenly for a useful estimate. Try again at 8 weeks or later.", "Welpen unter 6 Wochen wachsen zu ungleichmäßig für eine brauchbare Schätzung. Versuch es ab 8 Wochen noch einmal.")}</p>`;
    const share = growthShare(size, wkAge);
    const est = cur / share;
    const lo = est / 1.15, hi = est * 1.15;
    let html = `<p class="kicker">${tx("Estimated adult weight", "Geschätztes Endgewicht")}</p><p class="big">${fW(est)} <small>${tx("likely", "wahrscheinlich")} ${fWR([lo, hi])}</small></p>`;
    const ageTxt = val("ageUnit") === "m" ? `${nf(age)} ${tx("months", "Monaten")}` : `${nf(age)} ${tx("weeks", "Wochen")}`;
    if (share >= 0.995) html += `<p>${DE ? `In diesem Alter ist ein Hund einer ${sizeLc(size)}n Rasse meist ausgewachsen; das aktuelle Gewicht ist also das Endgewicht.` : `At this age a ${size.toLowerCase()} dog is usually fully grown, so the current weight is the adult weight.`}</p>`;
    else html += DE
      ? `<p>Ein typischer Welpe einer ${sizeLc(size)}n Rasse hat mit ${ageTxt} etwa <strong>${Math.round(share * 100)} %</strong> seines Endgewichts erreicht und kommt mit etwa ${Math.round(weeksTo(size, 0.9) / 4.345)} Monaten auf 90 %.</p>`
      : `<p>A typical ${size.toLowerCase()}-breed puppy has reached about <strong>${Math.round(share * 100)}%</strong> of its adult weight at ${ageTxt}, and reaches 90% at about ${Math.round(weeksTo(size, 0.9) / 4.345)} months.</p>`;
    html += growthCurveSvg(size, wkAge, cur, est, lo, hi, b ? b[sex].w : null);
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
    const estH = round(estHeightCm(b, size, est), 1);
    const pupName = b ? `${b.dname} (est.)` : tx("My puppy (adult)", "Mein Welpe (erwachsen)");
    const pupType = b ? b.type : "retriever";
    const cmpHref = `${DE ? "/de/" : "/"}#b=my-dog:m${b ? `,${b.id}:${sex}` : ",labrador-retriever:m"}&my=${encodeURIComponent(pupName)}~${estH}~${round(est, 1)}~${pupType}${units === "imperial" ? "&u=imperial" : ""}`;
    html += `<p class="calc-cta"><a class="btn-ghost" href="${cmpHref}">${tx("See predicted adult size next to a human →", "Geschätzte Endgröße neben einem Menschen ansehen →")}</a></p>`;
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

  function run() {
    showFields();
    out.innerHTML = { "puppy-weight": puppy, "crate-size": crate, "airline-cabin": airline, "dog-years": dogYears }[kind]();
  }
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.slice(1));
  const qb = h.get("breed") || q.get("breed");
  if (qb && BY_ID[qb] && form.elements.breed) form.elements.breed.value = qb;
  if (hasUnitToggle && window.DSC && window.DSC.getUnits() === "imperial") setUnits("imperial");
  run();
})();
