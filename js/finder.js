/* Breed finder (/breed-finder/, /de/rassefinder/): filters the server-rendered breed cards.
 * Filters and shortlist live in the URL (?size=small,medium&energy=1&shed=1…) so results can be shared. */
(function () {
  var form = document.getElementById("finder");
  var grid = document.getElementById("finder-grid");
  if (!form || !grid) return;
  var cards = Array.prototype.slice.call(grid.children);
  var countEl = document.getElementById("finder-count");
  var emptyEl = document.getElementById("finder-empty");
  var cmpEl = document.getElementById("finder-compare");
  var repEl = document.getElementById("finder-report");
  var clearPickBtn = document.getElementById("finder-clear-pick");
  var SELECTS = ["maxw", "shed", "groom", "kids", "novice", "apt", "bark", "prey", "dogs", "alone", "group"];
  var chipGroups = form.querySelectorAll(".chips");
  var DE = !!window.I18N;
  var picked = [];

  var slug = function (s) {
    var v = s.toLowerCase();
    if (DE) v = v.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
    return v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  };

  function chipValues(name) {
    return Array.prototype.slice.call(form.querySelectorAll('.chips[data-f="' + name + '"] [aria-pressed="true"]')).map(function (b) { return b.dataset.v; });
  }

  function passes(d, st) {
    if (st.q) {
      var words = st.q.split("-").filter(Boolean);
      for (var i = 0; i < words.length; i++) {
        if ((d.search || "").indexOf(words[i]) < 0) return false;
      }
    }
    if (st.size.length && st.size.indexOf(d.size) < 0) return false;
    if (st.maxw && parseFloat(d.w) > parseFloat(st.maxw)) return false;
    if (st.energy.length && st.energy.indexOf(d.energy) < 0) return false;
    if (st.shed && parseInt(d.shed, 10) > parseInt(st.shed, 10)) return false;
    if (st.groom && parseInt(d.groom, 10) > parseInt(st.groom, 10)) return false;
    if (st.kids && parseInt(d.kids, 10) < parseInt(st.kids, 10)) return false;
    if (st.novice && parseInt(d.novice, 10) < parseInt(st.novice, 10)) return false;
    if (st.apt && parseInt(d.apt, 10) < parseInt(st.apt, 10)) return false;
    if (st.bark && parseInt(d.bark, 10) > parseInt(st.bark, 10)) return false;
    if (st.prey && parseInt(d.prey, 10) > parseInt(st.prey, 10)) return false;
    if (st.dogs && parseInt(d.dogs, 10) < parseInt(st.dogs, 10)) return false;
    if (st.alone && parseInt(d.alone, 10) < parseInt(st.alone, 10)) return false;
    if (st.cabin && d.cabin === "no") return false;
    if (st.group && d.group !== st.group) return false;
    return true;
  }

  function state() {
    var st = {
      q: slug(form.q ? form.q.value : ""),
      qRaw: form.q ? form.q.value.trim() : "",
      size: chipValues("size"),
      energy: chipValues("energy"),
      cabin: form.cabin.checked,
      sort: form.sort.value,
    };
    SELECTS.forEach(function (k) { st[k] = form[k] ? form[k].value : ""; });
    return st;
  }

  function sortCards(list, how) {
    var parts = how.split("-");
    var key = parts[0], dir = parts[1] === "asc" ? 1 : -1;
    return list.sort(function (a, b) {
      if (how === "name") return a.querySelector(".bcard-name").textContent.localeCompare(b.querySelector(".bcard-name").textContent, DE ? "de" : "en");
      return (parseFloat(a.dataset[key]) - parseFloat(b.dataset[key])) * dir;
    });
  }

  function writeUrl(st) {
    var q = new URLSearchParams();
    if (st.qRaw) q.set("q", st.qRaw);
    if (st.size.length) q.set("size", st.size.join(","));
    if (st.energy.length) q.set("energy", st.energy.join(","));
    SELECTS.forEach(function (k) { if (st[k]) q.set(k, st[k]); });
    if (st.cabin) q.set("cabin", "1");
    if (st.sort !== "name") q.set("sort", st.sort);
    if (picked.length) q.set("pick", picked.join(","));
    var s = q.toString();
    history.replaceState(null, "", location.pathname + (s ? "?" + s : ""));
  }

  function syncPicks() {
    cards.forEach(function (c) {
      var on = picked.indexOf(c.dataset.id) >= 0;
      c.classList.toggle("picked", on);
      var btn = c.querySelector(".fcard-pick");
      if (btn) {
        btn.setAttribute("aria-pressed", String(on));
        btn.textContent = on ? "✓" : "+";
      }
    });
    if (clearPickBtn) clearPickBtn.hidden = picked.length === 0;
  }

  function apply() {
    var st = state();
    var shown = sortCards(cards.filter(function (c) { return passes(c.dataset, st); }), st.sort);
    cards.forEach(function (c) { c.hidden = true; });
    shown.forEach(function (c) { c.hidden = false; grid.appendChild(c); });
    countEl.innerHTML = "<strong>" + shown.length + "</strong> " + (DE
      ? (shown.length === 1 ? "Rasse passt" : shown.length === cards.length ? "Rassen" : "Rassen passen")
      : (shown.length === 1 ? "breed matches" : shown.length === cards.length ? "breeds" : "breeds match"))
      + (picked.length ? (DE ? " · <strong>" + picked.length + "</strong> vorgemerkt" : " · <strong>" + picked.length + "</strong> shortlisted") : "");
    emptyEl.hidden = shown.length > 0;

    var ids = picked.length ? picked.slice(0, 10) : shown.slice(0, 10).map(function (c) { return c.dataset.id; });
    cmpEl.hidden = ids.length === 0;
    cmpEl.href = (DE ? "/de/#b=" : "/#b=") + ids.map(function (id) { return id + ":m"; }).join(",");
    if (repEl) {
      var repIds = picked.length ? picked.slice(0, 5) : shown.slice(0, 5).map(function (c) { return c.dataset.id; });
      repEl.hidden = repIds.length === 0;
      repEl.href = (DE ? "/de/rassen-quiz/#shortlist=" : "/breed-quiz/#shortlist=") + repIds.join(",");
      repEl.textContent = picked.length
        ? (DE ? "PDF-Report (" + repIds.length + " gewählte) →" : "PDF Report (" + repIds.length + " shortlisted) →")
        : (DE ? "PDF-Report (Top " + repIds.length + ") →" : "PDF Report (Top " + repIds.length + ") →");
    }
    if (picked.length) {
      cmpEl.textContent = DE
        ? (picked.length === 1 ? "Ausgewählte Rasse ansehen →" : "Diese " + picked.length + " Ausgewählten vergleichen →")
        : (picked.length === 1 ? "View shortlisted breed →" : "Compare " + picked.length + " shortlisted →");
    } else {
      cmpEl.textContent = DE
        ? (shown.length > 10 ? "Die ersten 10 im Tool vergleichen →" : shown.length === 1 ? "Im Tool ansehen →" : "Diese " + shown.length + " im Tool vergleichen →")
        : (shown.length > 10 ? "Compare the first 10 in the tool →" : "Compare " + (shown.length === 1 ? "it" : "these " + shown.length) + " in the tool →");
    }
    syncPicks();
    writeUrl(st);
  }

  function readUrl() {
    var q = new URLSearchParams(location.search);
    if (form.q) form.q.value = q.get("q") || "";
    ["size", "energy"].forEach(function (name) {
      var vals = (q.get(name) || "").split(",");
      form.querySelectorAll('.chips[data-f="' + name + '"] button').forEach(function (b) { b.setAttribute("aria-pressed", vals.indexOf(b.dataset.v) >= 0 ? "true" : "false"); });
    });
    SELECTS.forEach(function (k) {
      var v = q.get(k) || "";
      // backwards compatibility: old ?kids=1 / ?novice=1 / ?apt=1 meant top rating (3)
      if ((k === "kids" || k === "novice" || k === "apt") && v === "1") v = "3";
      if (form[k]) form[k].value = form[k].querySelector('option[value="' + v + '"]') ? v : "";
    });
    form.cabin.checked = q.get("cabin") === "1";
    form.sort.value = form.sort.querySelector('option[value="' + (q.get("sort") || "name") + '"]') ? q.get("sort") || "name" : "name";
    var valid = {};
    cards.forEach(function (c) { valid[c.dataset.id] = true; });
    picked = (q.get("pick") || "").split(",").filter(function (id) { return valid[id]; }).slice(0, 10);
  }

  chipGroups.forEach(function (g) {
    g.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
      apply();
    });
  });
  form.addEventListener("change", apply);
  if (form.q) form.q.addEventListener("input", apply);
  grid.addEventListener("click", function (e) {
    var btn = e.target.closest(".fcard-pick");
    if (!btn) return;
    var id = btn.dataset.pick;
    var idx = picked.indexOf(id);
    if (idx >= 0) picked.splice(idx, 1);
    else if (picked.length < 10) picked.push(id);
    apply();
  });
  if (clearPickBtn) {
    clearPickBtn.addEventListener("click", function () {
      picked = [];
      apply();
    });
  }
  document.getElementById("finder-reset").addEventListener("click", function () {
    picked = [];
    history.replaceState(null, "", location.pathname);
    readUrl();
    apply();
  });

  readUrl();
  apply();
})();
