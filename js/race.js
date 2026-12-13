/* Dog race (/speed/, /de/hunde-wettrennen/): races up to five breeds over 100 yards at
 * their measured AKC Fast CAT speeds, in real time. The page ships the breeds and the
 * strings as JSON (#race-data). The lineup lives in the URL (?b=greyhound,whippet&m=f&x=bolt,cheetah)
 * so a race can be shared. Other runners (Usain Bolt, cheetah, cat…) are the x checkboxes.
 * Speed modes (m): a = top-10 average, f = fastest dog, t = top speed (dogs estimated, marked ≈). */
(function () {
  var el = document.getElementById("race-data");
  var form = document.getElementById("race-form");
  if (!el || !form) return;
  var D = JSON.parse(el.textContent);
  var T = D.t;
  var BY = {};
  D.runners.forEach(function (r) { BY[r.id] = r; });
  var METERS = D.yards * 0.9144;
  var lanesEl = document.getElementById("race-lanes");
  var clockEl = document.getElementById("race-clock");
  var resultEl = document.getElementById("race-result");
  var subEl = document.getElementById("race-sub");
  var goBtn = document.getElementById("race-go");
  var metricEl = document.getElementById("race-metric");
  var unitsEl = document.getElementById("race-units");
  var selects = Array.prototype.slice.call(form.querySelectorAll("select"));
  var xBoxes = Array.prototype.slice.call(form.querySelectorAll('input[name="x"]'));
  var XBY = {};
  D.extras.forEach(function (x) { XBY[x.id] = x; });
  var checkedX = function () { return xBoxes.filter(function (c) { return c.checked; }).map(function (c) { return c.value; }); };
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HUMAN = '<svg class="runner-human" viewBox="0 0 40 48" aria-hidden="true"><circle cx="27" cy="7" r="5"/><g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M25 15 19 29"/><path d="M24 17l8 4 5-5"/><path d="M24 17l-8 3-6 6"/><path d="M19 29l8 6-2 10"/><path d="M19 29l-7 7H4"/></g></svg>';

  var fmt = function (v, d) { return v.toLocaleString(D.lang, { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var metric = function () { return metricEl.querySelector('[aria-pressed="true"]').dataset.m; };
  var unit = function () { return unitsEl ? unitsEl.querySelector('[aria-pressed="true"]').dataset.u : "metric"; };

  function lineup() {
    var m = metric();
    var list = [];
    selects.forEach(function (s) {
      var r = BY[s.value];
      if (r) list.push({ id: r.id, name: r.name, url: r.url, img: r.img, kmh: r[m], approx: m === "t" });
    });
    checkedX().forEach(function (id) {
      var x = XBY[id];
      var v = m === "t" ? x.top : x.avg;
      if (v == null) return;
      list.push({ id: id, name: x.name + (x.est ? " (" + T.est + ")" : ""), kmh: v, extra: true, icon: x.icon });
    });
    list.forEach(function (r) { r.time = METERS / (r.kmh / 3.6); });
    return list;
  }

  var speedText = function (r) {
    var imp = unit() === "imperial";
    var v = imp ? r.kmh / 1.609344 : r.kmh;
    return (r.approx ? "≈ " : "") + fmt(v, 1) + (imp ? " mph" : " km/h");
  };

  var runners = [];
  function draw(starting) {
    var top = metric() === "t";
    subEl.textContent = top ? T.subTop : T.subAvg;
    xBoxes.forEach(function (c) {
      var off = !top && XBY[c.value].avg == null;
      c.disabled = off;
      c.parentNode.classList.toggle("chk-off", off);
    });
    runners = lineup();
    if (!starting) challenge.lineup(runners);
    resultEl.innerHTML = "";
    clockEl.textContent = fmt(0, 2) + " s";
    goBtn.disabled = runners.length < 1;
    lanesEl.innerHTML = runners.map(function (r) {
      var name = r.url ? '<a href="' + r.url + '">' + esc(r.name) + "</a>" : "<span>" + esc(r.name) + "</span>";
      var pic = r.icon === "human" ? HUMAN : r.icon ? '<span class="runner-emoji" aria-hidden="true"><span>' + r.icon + "</span></span>" : '<img src="' + r.img + '" alt="" width="64" height="46" decoding="async">';
      return '<li class="lane' + (r.extra ? " lane-ref" : "") + '"><div class="lane-lbl">' + name + ' <span class="lane-v">' + speedText(r) + '</span></div>'
        + '<div class="lane-track"><div class="runner" style="--x:0">' + pic + '</div><span class="lane-time"></span></div></li>';
    }).join("");
    runners.forEach(function (r, i) {
      var li = lanesEl.children[i];
      r.node = li.querySelector(".runner");
      r.timeEl = li.querySelector(".lane-time");
      r.li = li;
    });
    goBtn.textContent = T.start;
  }

  function save() {
    var ids = selects.map(function (s) { return s.value; }).filter(Boolean);
    var x = checkedX();
    var q = "?b=" + ids.join(",") + (metric() !== "a" ? "&m=" + metric() : "") + (unit() === "imperial" ? "&u=imperial" : "") + (x.join(",") === D.defX.join(",") ? "" : "&x=" + (x.join(",") || "none"));
    if (new URLSearchParams(location.search).get("guess") === "1") q += "&guess=1";
    try { history.replaceState(null, "", location.pathname + q); } catch (e) { /* file:// or sandbox */ }
  }

  function load() {
    var p = new URLSearchParams(location.search);
    var ids = (p.get("b") || "").split(",").filter(function (id) { return BY[id]; });
    if (!p.has("b")) ids = D.def;
    selects.forEach(function (s, i) { s.value = ids[i] || ""; });
    setMetric(["f", "t"].indexOf(p.get("m")) >= 0 ? p.get("m") : "a");
    var u = p.get("u") === "imperial" ? "imperial" : p.get("u") === "metric" ? "metric" : (window.DSC && window.DSC.getUnits()) || "metric";
    setUnit(u);
    var x = p.has("x") ? p.get("x").split(",") : p.get("bolt") === "0" ? [] : D.defX;
    xBoxes.forEach(function (c) { c.checked = x.indexOf(c.value) >= 0; });
  }

  function setMetric(m) {
    Array.prototype.forEach.call(metricEl.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.m === m)); });
  }
  function setUnit(u) {
    if (!unitsEl) return;
    Array.prototype.forEach.call(unitsEl.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.u === u)); });
  }

  var raf = 0;
  function finish(r) {
    r.done = true;
    r.node.style.setProperty("--x", 1);
    r.li.classList.add("lane-done");
    r.timeEl.textContent = fmt(r.time, 2) + " s";
  }

  function results() {
    var order = runners.slice().sort(function (a, b) { return a.time - b.time; });
    var w = order[0];
    var imp = unit() === "imperial";
    var distTotal = imp ? D.yards : METERS;
    var distUnit = imp ? " yd" : " m";
    var rows = order.map(function (r, i) {
      var gapDist = fmt(distTotal * (1 - r.kmh / w.kmh), 1) + distUnit;
      var gap = i === 0 ? "–" : "+" + fmt(r.time - w.time, 2) + " s · " + gapDist;
      return "<tr><td>" + (i + 1) + "</td><td class=\"breed\">" + (r.url ? '<a href="' + r.url + '">' + esc(r.name) + "</a>" : esc(r.name)) + "</td><td>" + fmt(r.time, 2) + " s</td><td>" + speedText(r) + "</td><td>" + gap + "</td></tr>";
    }).join("");
    var line = "";
    if (order.length > 1) {
      var margin = fmt(distTotal * (1 - order[1].kmh / w.kmh), 1);
      line = T.wins.replace("{w}", esc(w.name)).replace("{m}", margin).replace("{r}", esc(order[1].name));
      if (imp) line = line.replace(" m ", " yd ");
    }
    resultEl.innerHTML = (line ? '<p class="race-line">' + line + "</p>" : "")
      + '<div class="table-scroll"><table class="data-table"><thead><tr><th>' + T.place + "</th><th>" + T.runner + "</th><th>" + T.time + "</th><th>" + (metric() === "t" ? T.speedTop : T.speed) + "</th><th>" + T.behind + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
  }

  function run() {
    cancelAnimationFrame(raf);
    draw(true);
    if (!runners.length) return;
    challenge.start();
    lanesEl.classList.add("racing");
    goBtn.disabled = true;
    var end = Math.max.apply(null, runners.map(function (r) { return r.time; }));
    if (reduced) {
      runners.forEach(finish);
      clockEl.textContent = fmt(end, 2) + " s";
      return done();
    }
    var t0 = performance.now();
    (function tick(now) {
      var s = (now - t0) / 1000;
      runners.forEach(function (r) {
        if (r.done) return;
        if (s >= r.time) finish(r);
        else r.node.style.setProperty("--x", s / r.time);
      });
      clockEl.textContent = fmt(Math.min(s, end), 2) + " s";
      if (s < end) raf = requestAnimationFrame(tick);
      else done();
    })(t0);
  }

  function done() {
    lanesEl.classList.remove("racing");
    goBtn.disabled = false;
    goBtn.textContent = T.again;
    results();
    challenge.finish(runners, "time", document.documentElement.lang === "de"
      ? "Wechsle die Geschwindigkeitsmessung. Bleibt die Reihenfolge gleich? Erkläre, was sich geändert hat."
      : "Change the speed measure. Does the order stay the same? Explain what changed.");
  }

  function changed() { cancelAnimationFrame(raf); lanesEl.classList.remove("racing"); save(); draw(); }

  selects.forEach(function (s) { s.addEventListener("change", changed); });
  xBoxes.forEach(function (c) { c.addEventListener("change", changed); });
  metricEl.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    setMetric(b.dataset.m);
    changed();
  });
  if (unitsEl) {
    unitsEl.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      setUnit(b.dataset.u);
      if (window.DSC) window.DSC.setUnits(b.dataset.u);
      changed();
    });
  }
  document.getElementById("race-random").addEventListener("click", function () {
    var pool = D.runners.slice();
    selects.forEach(function (s, i) {
      if (i >= 4) { s.value = ""; return; }
      s.value = pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id;
    });
    changed();
  });
  goBtn.addEventListener("click", run);
  load();
  draw();
})();
