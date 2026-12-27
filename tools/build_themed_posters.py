#!/usr/bin/env python3
"""Render themed, look-alike, front-view and wild-canid posters (English and German), all drawn to scale.

Three editorial layouts sharing the site's field-guide aesthetic (#f6f3ee, Georgia Bold, Avenir Next, #c2562b):
  * compare    — "Can you tell them apart?" rows: side view + breed cues + front view, all at one shared scale
  * front      — front-view lineup or 2-row grid with cm ruler and terracotta shoulder-height lines
  * side_story — side-view to-scale rows with optional section headers and terracotta job/habitat captions

Outputs per poster and language:
  poster/<file>.png, poster/<file>-preview.jpg, img/posters/<file>.jpg, img/posters/<file>-preview.webp
and updates tools/site/themed-posters.json for /posters/ and /de/poster/.

  .venv/bin/python tools/build_themed_posters.py [--only white-breeds,mastiffs] [--lang en|de]
"""
import argparse, json, os, subprocess, sys
from datetime import date
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_poster import BG, INK, INK2, INK3, ACCENT, LINE, ROOT, OUT_DIR, DISPLAY, font, slug, wrap, save_web  # noqa: E402

DEC = "."


def num(v):
    return f"{v:.0f}" if abs(v - round(v)) < 0.05 else f"{v:.1f}".replace(".", DEC)


def rng(a, b, unit="cm"):
    return f"{num(a)} {unit}" if abs(a - b) < 0.05 else f"{num(a)}–{num(b)} {unit}"


def span_rng(m, f, unit="cm"):
    return rng(min(m[0], f[0]), max(m[1], f[1]), unit)


def load_db():
    js = (
        "global.window={};"
        "require('./js/breeds.js');require('./js/wild.js');"
        "require('./js/dog-images.js');require('./js/dog-images-front.js');"
        "require('./js/i18n-de.js');"
        "console.log(JSON.stringify({"
        "breeds:window.BREED_ROWS,wild:window.WILD_ROWS,"
        "side:window.DOG_IMAGES,front:window.DOG_IMAGES_FRONT,"
        "de:window.I18N.names}))"
    )
    raw = json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))
    db = {}
    for is_wild, rows in [(False, raw["breeds"]), (True, raw["wild"])]:
        for r in rows:
            name = r[0]
            bid = slug(name)
            sa, swy, _ = raw["side"][bid]
            fa, fwy, _ = raw["front"][bid]
            m_h, f_h = (r[4], r[5]), (r[6], r[7])
            m_w, f_w = (r[8], r[9]), (r[10], r[11])
            h = (r[4] + r[5] + r[6] + r[7]) / 4
            db[name] = {
                "raw_name": name,
                "id": bid,
                "de": raw["de"].get(bid, name),
                "wild": is_wild,
                "m": m_h, "f": f_h, "wm": m_w, "wf": f_w,
                "same": (m_h == f_h and m_w == f_w),
                "h": h,
                "w_avg": (r[8] + r[9] + r[10] + r[11]) / 4,
                "sideW": (sa / swy) * h, "sideH": (1 / swy) * h,
                "frontW": (fa / fwy) * h, "frontH": (1 / fwy) * h,
            }
    return db


def label_name(b, lang, use_display=True):
    if lang == "de":
        return b["de"]
    if b["raw_name"] == "Akita Inu (Japanese)":
        return "Akita Inu"
    return DISPLAY.get(b["raw_name"], b["raw_name"]) if use_display else b["raw_name"]


def open_side(bid):
    return Image.open(os.path.join(ROOT, "img", "dogs", "web", f"{bid}.webp")).convert("RGBA")


def open_front(bid):
    return Image.open(os.path.join(ROOT, "img", "dogs", "front", "web", f"{bid}.webp")).convert("RGBA")


def save_outputs(im, filename):
    os.makedirs(OUT_DIR, exist_ok=True)
    out = os.path.join(OUT_DIR, filename + ".png")
    im.save(out, optimize=True)
    prev = im.copy()
    prev.thumbnail((2000, 2000), Image.LANCZOS)
    prev.save(os.path.join(OUT_DIR, filename + "-preview.jpg"), quality=88)
    save_web(im, filename)
    return im.size


# ======================================================================
# Layout 1: "Can you tell them apart?" (Side + Cues + Front, to scale)
# ======================================================================
def render_compare(spec, db, lang):
    global DEC
    DEC = "," if lang == "de" else "."
    t = spec[lang]
    items = []
    for entry in spec["items"]:
        b = db[entry["breed"]]
        items.append({
            "b": b,
            "name": label_name(b, lang, use_display=False),
            "cues": entry[f"cues_{lang}"],
            "tag": entry.get(f"tag_{lang}", ""),
        })

    W = spec.get("width", 3200)
    M = 140
    inner = W - 2 * M
    # Columns: [ruler 95] [side 38%] [gap 55] [text 36%] [gap 55] [front 20%]
    RULER_W = 95
    GAP = 55
    usable = inner - RULER_W - 2 * GAP
    side_col_w = round(usable * 0.42)
    text_col_w = round(usable * 0.37)
    front_col_w = usable - side_col_w - text_col_w

    max_side_w = max(it["b"]["sideW"] for it in items)
    max_front_w = max(it["b"]["frontW"] for it in items)
    max_h_cm = max(max(it["b"]["sideH"], it["b"]["frontH"]) for it in items)

    # Shared scale k (px/cm) fitting widest side view, widest front view, and comfortable row height
    max_row_dog_px = spec.get("max_dog_px", 500)
    k = min(
        (side_col_w - 40) / max_side_w,
        (front_col_w - 40) / max_front_w,
        max_row_dog_px / max_h_cm,
    )

    scratch = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    fTitle_sz = 124
    while scratch.textlength(t["title"], font=font("serif", fTitle_sz)) > inner:
        fTitle_sz -= 4
    fTitle = font("serif", fTitle_sz)
    fSub = font("medium", 44)
    sub_lines = wrap(scratch, t["sub"], fSub, inner)

    fCol = font("demi", 30)
    fName = font("demi", 54)
    fMetric = font("medium", 36)
    fCue = font("regular", 36)
    fRuler = font("regular", 28)

    # Measure every row height
    row_specs = []
    for it in items:
        b = it["b"]
        dog_h = round(max(b["sideH"], b["frontH"]) * k)
        name_lines = wrap(scratch, it["name"], fName, text_col_w)
        metric = f"{span_rng(b['m'], b['f'], 'cm')}  ·  {span_rng(b['wm'], b['wf'], 'kg')}"
        if it["tag"]:
            metric = f"{it['tag']}  ·  {metric}"
        cue_blocks = [wrap(scratch, "• " + c, fCue, text_col_w) for c in it["cues"]]
        text_h = len(name_lines) * 62 + 12 + 46 + 18 + sum(len(cb) * 46 + 10 for cb in cue_blocks)
        row_h = max(dog_h + 76, text_h + 68, 340)
        row_specs.append((it, dog_h, name_lines, metric, cue_blocks, text_h, row_h))

    head_h = M + fTitle_sz + 24 + len(sub_lines) * 56 + 56
    col_head_h = 54
    foot_h = 195
    H = head_h + col_head_h + sum(r[-1] for r in row_specs) + foot_h

    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)

    # Header
    y = M
    d.text((M, y), t["title"], font=fTitle, fill=INK)
    y += fTitle_sz + 24
    for sl in sub_lines:
        d.text((M, y), sl, font=fSub, fill=INK2)
        y += 56

    # Column labels
    side_x0 = M + RULER_W
    text_x0 = side_x0 + side_col_w + GAP
    front_x0 = text_x0 + text_col_w + GAP
    y_col = head_h
    col_labels = (
        ("SEITENANSICHT (MASSSTAB)", "ERKENNUNGSMERKMALE", "FRONTANSICHT")
        if lang == "de"
        else ("SIDE PROFILE (TO SCALE)", "KEY DIFFERENCES", "FRONT VIEW")
    )
    d.text((side_x0 + side_col_w / 2, y_col), col_labels[0], font=fCol, fill=INK3, anchor="mt")
    d.text((text_x0, y_col), col_labels[1], font=fCol, fill=INK3, anchor="lt")
    d.text((front_x0 + front_col_w / 2, y_col), col_labels[2], font=fCol, fill=INK3, anchor="mt")

    y = head_h + col_head_h
    d.line([(M, y), (W - M, y)], fill=LINE, width=3)

    step = 20 if max_h_cm > 45 else 10
    for idx, (it, dog_h, name_lines, metric, cue_blocks, text_h, row_h) in enumerate(row_specs):
        b = it["b"]
        ground = y + row_h - 36

        # Mini ruler on the left showing 0..shoulder height at the shared scale
        rx = side_x0 - 24
        top_tick = max(b["h"], step)
        d.line([(rx, ground), (rx, ground - top_tick * k)], fill=LINE, width=3)
        c = 0
        while c <= top_tick + 0.01:
            ty = round(ground - c * k)
            d.line([(rx - 10, ty), (rx, ty)], fill=INK3, width=2)
            if c > 0 and (c % (step * 2) == 0 or c == step):
                d.text((rx - 16, ty), f"{c}", font=fRuler, fill=INK3, anchor="rm")
            c += step
        d.text((rx - 16, ground), "0", font=fRuler, fill=INK3, anchor="rm")
        d.text((rx - 16, ground + 24), "cm", font=font("regular", 22), fill=INK3, anchor="rm")

        # Baseline under side and front drawings
        d.line([(side_x0, ground), (side_x0 + side_col_w, ground)], fill=LINE, width=3)
        d.line([(front_x0, ground), (front_x0 + front_col_w, ground)], fill=LINE, width=3)

        # Shoulder height tick in terracotta behind both views
        sh_y = round(ground - b["h"] * k)

        # Side view (centered in side column)
        sdw, sdh = max(1, round(b["sideW"] * k)), max(1, round(b["sideH"] * k))
        s_cx = side_x0 + side_col_w / 2
        s_left = round(s_cx - sdw / 2)
        d.line([(max(side_x0, s_left - 18), sh_y), (min(side_x0 + side_col_w, s_left + sdw + 18), sh_y)], fill=ACCENT, width=4)
        s_im = open_side(b["id"]).resize((sdw, sdh), Image.LANCZOS)
        im.paste(s_im, (s_left, ground - sdh), s_im)

        # Front view (centered in front column, exact same scale)
        fdw, fdh = max(1, round(b["frontW"] * k)), max(1, round(b["frontH"] * k))
        f_cx = front_x0 + front_col_w / 2
        f_left = round(f_cx - fdw / 2)
        d.line([(max(front_x0, f_left - 18), sh_y), (min(front_x0 + front_col_w, f_left + fdw + 18), sh_y)], fill=ACCENT, width=4)
        f_im = open_front(b["id"]).resize((fdw, fdh), Image.LANCZOS)
        im.paste(f_im, (f_left, ground - fdh), f_im)

        # Center text block (vertically centered in the row)
        ty = y + (row_h - text_h) / 2
        for nl in name_lines:
            d.text((text_x0, ty), nl, font=fName, fill=INK)
            ty += 62
        ty += 6
        d.text((text_x0, ty), metric, font=fMetric, fill=ACCENT)
        ty += 52
        for cb in cue_blocks:
            for cl in cb:
                d.text((text_x0, ty), cl, font=fCue, fill=INK2)
                ty += 46
            ty += 10

        y += row_h
        if idx < len(row_specs) - 1:
            d.line([(M, y), (W - M, y)], fill=LINE, width=2)

    # Footer
    fy = H - foot_h + 24
    d.line([(M, fy), (W - M, fy)], fill=LINE, width=3)
    note = t.get("note") or (
        "Alle Seiten- und Frontansichten im selben Maßstab (Mittelwert der Widerristhöhe, orange Linie). Brustbreiten sind illustrativ."
        if lang == "de"
        else "Every side and front view is drawn at the same scale (average shoulder height, orange line). Chest widths are illustrative."
    )
    site = "dogsizecomparison.com/de" if lang == "de" else "dogsizecomparison.com"
    d.text((M, fy + 34), note, font=font("regular", 32), fill=INK2)
    d.text((M, fy + 84), f"© {date.today().year} MILIVON", font=font("regular", 30), fill=INK3)
    d.text((W - M, fy + 34), site, font=font("demi", 44), fill=ACCENT, anchor="ra")

    w, h = save_outputs(im, t["file"])
    print(f"[compare] {t['file']} ({w}x{h}, {k:.2f} px/cm)")
    return w, h


# ======================================================================
# Layout 2: Front-view lineup / 2-row grid, drawn to scale
# ======================================================================
def render_front(spec, db, lang):
    global DEC
    DEC = "," if lang == "de" else "."
    t = spec[lang]
    raw_items = spec["items"]
    rows_def = spec.get("rows")
    if rows_def:
        groups = [[raw_items[i] for i in r] for r in rows_def]
    else:
        per = spec.get("per_row", len(raw_items))
        groups = [raw_items[i:i + per] for i in range(0, len(raw_items), per)]

    rows = []
    for grp in groups:
        row = []
        for entry in grp:
            name_key = entry["breed"] if isinstance(entry, dict) else entry
            b = db[name_key]
            row.append({
                "b": b,
                "name": label_name(b, lang, use_display=spec.get("use_display", True)),
                "tag": entry.get(f"tag_{lang}", "") if isinstance(entry, dict) else "",
            })
        rows.append(row)

    W = spec.get("width", 4400)
    M = round(W * 0.042)
    RULER_W = 135
    avail = W - 2 * M - RULER_W
    GAP = spec.get("gap", 42)
    n_cols = max(len(r) for r in rows)
    MIN_SLOT = max(290, min(420, int((avail - GAP * (n_cols - 1)) / n_cols * 0.92)))

    scratch = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    fTitle_sz = round(W * 0.036)
    while scratch.textlength(t["title"], font=font("serif", fTitle_sz)) > W - 2 * M:
        fTitle_sz -= 4
    fTitle = font("serif", fTitle_sz)
    fSub = font("medium", round(W * 0.0125))
    sub_lines = wrap(scratch, t["sub"], fSub, W - 2 * M)

    NAME_SZ = 44 if n_cols <= 7 else 38
    TAG_SZ = 32 if n_cols <= 7 else 28
    SUB_SZ = 32 if n_cols <= 7 else 28
    fName, fTag, fSubD, fRuler = font("demi", NAME_SZ), font("medium", TAG_SZ), font("regular", SUB_SZ), font("regular", 32)

    # Pre-wrap labels so slot widths are exact
    for r in rows:
        for it in r:
            b = it["b"]
            it["name_lines"] = wrap(scratch, it["name"], fName, max(MIN_SLOT, 320))
            it["tag_lines"] = wrap(scratch, it["tag"], fTag, max(MIN_SLOT, 320)) if it["tag"] else []
            if spec.get("compact_stats"):
                it["stat_lines"] = [
                    span_rng(b["m"], b["f"], "cm"),
                    span_rng(b["wm"], b["wf"], "kg"),
                ]
            else:
                if b["same"]:
                    it["stat_lines"] = [rng(*b["m"], "cm"), rng(*b["wm"], "kg")]
                else:
                    ml = "Rüde" if lang == "de" else "Male"
                    fl = "Hündin" if lang == "de" else "Female"
                    it["stat_lines"] = [f"{ml} {rng(*b['m'], 'cm')}", f"{fl} {rng(*b['f'], 'cm')}"]
            lw = max(
                [scratch.textlength(l, font=fName) for l in it["name_lines"]]
                + [scratch.textlength(l, font=fTag) for l in it["tag_lines"]]
                + [scratch.textlength(l, font=fSubD) for l in it["stat_lines"]]
            )
            it["label_w"] = max(lw + 14, MIN_SLOT)

    def row_slots(r, k):
        return [max(it["b"]["frontW"] * k, it["label_w"]) for it in r]

    max_dog_px = spec.get("max_dog_px", 860 if len(rows) == 1 else 740)
    tallest_overall = max(it["b"]["frontH"] for r in rows for it in r)
    lo, hi = 1.0, max_dog_px / tallest_overall
    for _ in range(40):
        mid = (lo + hi) / 2
        ok = all(sum(row_slots(r, mid)) + GAP * (len(r) - 1) <= avail for r in rows)
        lo, hi = (mid, hi) if ok else (lo, mid)
    k = lo

    head_h = M + fTitle_sz + 24 + len(sub_lines) * (round(W * 0.0125) + 12) + 70
    row_metrics = []
    for r in rows:
        tall_px = max(it["b"]["frontH"] for it in r) * k
        max_nl = max(len(it["name_lines"]) for it in r)
        max_tl = max(len(it["tag_lines"]) for it in r)
        max_sl = max(len(it["stat_lines"]) for it in r)
        label_h = (
            48
            + max_nl * (NAME_SZ + 8)
            + (max_tl * (TAG_SZ + 8) + 8 if max_tl else 0)
            + max_sl * (SUB_SZ + 8)
            + 56
        )
        row_metrics.append((tall_px, label_h))

    foot_h = 185
    H = round(head_h + sum(tp + lh + 45 for tp, lh in row_metrics) + foot_h)

    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)

    y = M
    d.text((M, y), t["title"], font=fTitle, fill=INK)
    y += fTitle_sz + 24
    for sl in sub_lines:
        d.text((M, y), sl, font=fSub, fill=INK2)
        y += round(W * 0.0125) + 12

    x0 = M + RULER_W
    y_cur = head_h
    for r, (tall_px, label_h) in zip(rows, row_metrics):
        ground = round(y_cur + tall_px + 25)
        c = 0
        while c * k <= tall_px + 12:
            gy = round(ground - c * k)
            d.line([(x0, gy), (W - M, gy)], fill=LINE, width=5 if c == 0 else 2)
            d.text((x0 - 20, gy), f"{c} cm" if c else "0", font=fRuler, fill=INK3, anchor="rm")
            c += 20

        sl = row_slots(r, k)
        gap = min((avail - sum(sl)) / max(1, len(r) - 1), 180) if len(r) > 1 else 0
        total_w = sum(sl) + gap * max(0, len(r) - 1)
        x = x0 + (avail - total_w) / 2

        for it, s in zip(r, sl):
            b = it["b"]
            cx = x + s / 2
            dw, dh = max(1, round(b["frontW"] * k)), max(1, round(b["frontH"] * k))
            sh_y = round(ground - b["h"] * k)
            left = round(cx - dw / 2)
            d.line([(max(x0, left - 12), sh_y), (min(W - M, left + dw + 12), sh_y)], fill=ACCENT, width=6)
            g = open_front(b["id"]).resize((dw, dh), Image.LANCZOS)
            im.paste(g, (left, ground - dh), g)

            ty = ground + 56
            for nl in it["name_lines"]:
                d.text((cx, ty), nl, font=fName, fill=INK, anchor="ms")
                ty += NAME_SZ + 8
            if it["tag_lines"]:
                ty += 2
                for tl in it["tag_lines"]:
                    d.text((cx, ty), tl, font=fTag, fill=ACCENT, anchor="ms")
                    ty += TAG_SZ + 8
                ty += 4
            for st in it["stat_lines"]:
                d.text((cx, ty), st, font=fSubD, fill=INK2, anchor="ms")
                ty += SUB_SZ + 8
            x += s + gap

        y_cur = ground + label_h + 20

    fy = H - foot_h + 20
    d.line([(M, fy), (W - M, fy)], fill=LINE, width=3)
    note = (
        "Orange Linie: mittlere Widerristhöhe laut Rassestandard (Mittelwert aus Rüden und Hündinnen). Brustbreiten sind illustrativ."
        if lang == "de"
        else "Orange line: average shoulder height from breed standards (midpoint of males and females). Chest widths are illustrative."
    )
    site = "dogsizecomparison.com/de" if lang == "de" else "dogsizecomparison.com"
    d.text((M, fy + 34), note, font=font("regular", 34), fill=INK2)
    d.text((M, fy + 86), f"© {date.today().year} MILIVON", font=font("regular", 32), fill=INK3)
    d.text((W - M, fy + 34), site, font=font("demi", 46), fill=ACCENT, anchor="ra")

    w, h = save_outputs(im, t["file"])
    print(f"[front]   {t['file']} ({w}x{h}, {k:.2f} px/cm)")
    return w, h


# ======================================================================
# Layout 3: Side-view to-scale with optional sections and job/habitat tags
# ======================================================================
def render_side_story(spec, db, lang):
    global DEC
    DEC = "," if lang == "de" else "."
    t = spec[lang]

    sections = []
    for sec in spec["sections"]:
        sec_title = sec.get(f"title_{lang}")
        entries = []
        for entry in sec["items"]:
            name_key = entry["breed"] if isinstance(entry, dict) else entry
            b = db[name_key]
            entries.append({
                "b": b,
                "name": label_name(b, lang, use_display=spec.get("use_display", True)),
                "tag": entry.get(f"tag_{lang}", "") if isinstance(entry, dict) else "",
            })
        sections.append((sec_title, entries))

    W = spec.get("width", 4800)
    M = round(W * 0.045)
    RULER_W = 135
    avail_w = W - 2 * M - RULER_W
    DOG_GAP = 64
    MIN_LABEL_W = 310

    NAME_SZ, TAG_SZ, SUB_SZ, SEC_SZ = 44, 34, 32, 38
    fName, fTag, fSub, fSec, fRuler = (
        font("demi", NAME_SZ), font("medium", TAG_SZ), font("regular", SUB_SZ), font("demi", SEC_SZ), font("regular", 28)
    )
    scratch = ImageDraw.Draw(Image.new("RGB", (10, 10)))

    def build_rows(k):
        out = []
        for sec_title, entries in sections:
            sl = []
            for it in entries:
                b = it["b"]
                dw, dh = b["sideW"] * k, b["sideH"] * k
                cap_w = max(dw, MIN_LABEL_W)
                n_lines = wrap(scratch, it["name"], fName, cap_w)
                t_lines = wrap(scratch, it["tag"], fTag, cap_w) if it["tag"] else []
                if spec.get("show_weight"):
                    if b["same"]:
                        s_lines = [rng(*b["m"], "cm"), rng(*b["wm"], "kg")]
                    else:
                        ml = "Rüde" if lang == "de" else "Male"
                        fl = ("Fähe" if b["wild"] else "Hündin") if lang == "de" else "Female"
                        s_lines = [
                            f"{ml} {rng(*b['m'], 'cm')} · {rng(*b['wm'], 'kg')}",
                            f"{fl} {rng(*b['f'], 'cm')} · {rng(*b['wf'], 'kg')}",
                        ]
                else:
                    if b["same"]:
                        s_lines = [rng(*b["m"], "cm"), rng(*b["wm"], "kg")]
                    else:
                        ml = "Rüde" if lang == "de" else "Male"
                        fl = "Hündin" if lang == "de" else "Female"
                        s_lines = [f"{ml} {rng(*b['m'], 'cm')}", f"{fl} {rng(*b['f'], 'cm')}"]
                lw = max(
                    [scratch.textlength(l, font=fName) for l in n_lines]
                    + [scratch.textlength(l, font=fTag) for l in t_lines]
                    + [scratch.textlength(l, font=fSub) for l in s_lines]
                )
                sl.append({
                    "b": b, "dw": dw, "dh": dh,
                    "n_lines": n_lines, "t_lines": t_lines, "s_lines": s_lines,
                    "w": max(dw, lw + 10),
                })
            out.append((sec_title, sl))
        return out

    max_dog_px = spec.get("max_dog_px", 720)
    tallest_all = max(it["b"]["sideH"] for _, entries in sections for it in entries)
    lo, hi = 0.5, max_dog_px / tallest_all
    for _ in range(40):
        mid = (lo + hi) / 2
        rows = build_rows(mid)
        max_w = max(sum(s["w"] for s in sl) + DOG_GAP * (len(sl) - 1) for _, sl in rows)
        lo, hi = (mid, hi) if max_w <= avail_w else (lo, mid)
    k = lo
    rows = build_rows(k)

    fTitle_sz = round(W * 0.04)
    while scratch.textlength(t["title"], font=font("serif", fTitle_sz)) > W - 2 * M:
        fTitle_sz -= 4
    fTitle = font("serif", fTitle_sz)
    fHeadSub = font("medium", round(W * 0.0125))
    head_sub_lines = wrap(scratch, t["sub"], fHeadSub, W - 2 * M)

    head_h = M + fTitle_sz + 26 + len(head_sub_lines) * (round(W * 0.0125) + 12) + 60
    foot_h = 200

    row_heights = []
    for sec_title, sl in rows:
        nl = max(len(s["n_lines"]) for s in sl)
        tl = max(len(s["t_lines"]) for s in sl)
        sls = max(len(s["s_lines"]) for s in sl)
        sec_h = SEC_SZ + 52 if sec_title else 34
        dogs_h = max(s["dh"] for s in sl)
        labels_h = 24 + nl * (NAME_SZ + 8) + (tl * (TAG_SZ + 8) + 8 if tl else 0) + sls * (SUB_SZ + 6) + 75
        row_heights.append((sec_h, dogs_h, labels_h))

    H = round(head_h + sum(a + b + c for a, b, c in row_heights) + foot_h)

    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)

    y = M
    d.text((M, y), t["title"], font=fTitle, fill=INK)
    y += fTitle_sz + 26
    for sl_txt in head_sub_lines:
        d.text((M, y), sl_txt, font=fHeadSub, fill=INK2)
        y += round(W * 0.0125) + 12

    y = head_h
    for (sec_title, sl), (sec_h, dogs_h, labels_h) in zip(rows, row_heights):
        if sec_title:
            d.text((M + RULER_W, y), sec_title.upper(), font=fSec, fill=ACCENT)
        ground = round(y + sec_h + dogs_h)
        rx = M + RULER_W - 30
        tallest = max(s["b"]["h"] for s in sl)
        d.line([(rx, ground), (rx, round(ground - tallest * k))], fill=LINE, width=4)
        c = 0
        while c <= tallest + 0.01:
            ty = round(ground - c * k)
            d.line([(rx - 14, ty), (rx, ty)], fill=INK3, width=3)
            if c and (c % 20 == 0 or tallest < 55):
                d.text((rx - 22, ty), str(c), font=fRuler, fill=INK3, anchor="rm")
            c += 10
        d.text((rx - 22, ground + 6), "cm", font=fRuler, fill=INK3, anchor="rt")
        d.line([(rx, ground), (W - M, ground)], fill=LINE, width=4)

        used = sum(s["w"] for s in sl)
        gap = (avail_w - used) / (len(sl) - 1) if len(sl) > 1 else 0
        x = M + RULER_W
        for s in sl:
            b = s["b"]
            dw, dh = max(1, round(s["dw"])), max(1, round(s["dh"]))
            dog = open_side(b["id"]).resize((dw, dh), Image.LANCZOS)
            cx = x + s["w"] / 2
            im.paste(dog, (round(cx - dw / 2), round(ground - dh)), dog)
            ly = ground + 22
            for line in s["n_lines"]:
                d.text((cx, ly), line, font=fName, fill=INK, anchor="mt")
                ly += NAME_SZ + 8
            if s["t_lines"]:
                for line in s["t_lines"]:
                    d.text((cx, ly), line, font=fTag, fill=ACCENT, anchor="mt")
                    ly += TAG_SZ + 8
                ly += 6
            for line in s["s_lines"]:
                d.text((cx, ly), line, font=fSub, fill=INK3, anchor="mt")
                ly += SUB_SZ + 6
            x += s["w"] + gap

        y += sec_h + dogs_h + labels_h

    fy = H - foot_h + 24
    d.line([(M, fy), (W - M, fy)], fill=LINE, width=3)
    note = t.get("note") or (
        "Widerristhöhe laut Rassestandard (Mittelwert aus Rüden und Hündinnen). Einzelne Hunde können außerhalb des Standards liegen."
        if lang == "de"
        else "Height at the withers from breed standards (midpoint of males and females). Individual dogs can fall outside the standard."
    )
    site = "dogsizecomparison.com/de" if lang == "de" else "dogsizecomparison.com"
    d.text((M, fy + 36), note, font=font("regular", 34), fill=INK2)
    d.text((M, fy + 90), f"© {date.today().year} MILIVON", font=font("regular", 32), fill=INK3)
    d.text((W - M, fy + 36), site, font=font("demi", round(W * 0.0135)), fill=ACCENT, anchor="ra")

    w, h = save_outputs(im, t["file"])
    print(f"[story]   {t['file']} ({w}x{h}, {k:.2f} px/cm)")
    return w, h


# ======================================================================
# Poster Catalog (10 themed posters, EN + DE)
# ======================================================================
POSTERS = {
    # ---------- Look-alikes & side+front ID guides ----------
    "poodle-sizes": {
        "layout": "compare",
        "section": "lookalikes",
        "en": {
            "file": "poodle-sizes-to-scale",
            "title": "Poodle sizes: Toy, Miniature, Medium, Standard",
            "sub": "The four sizes of the FCI, the international kennel federation, from the side and the front, drawn to scale.",
            "desc": "Toy, Miniature, Medium and Standard Poodle at one scale, side and front, with FCI heights and typical weights.",
            "note": "Heights: FCI standard No. 172, each dog drawn at the middle of its range (orange line). The standard sets no weights; those are typical figures.",
        },
        "de": {
            "file": "pudelgroessen-massstabsgetreu",
            "title": "Pudelgrößen: Toy, Zwerg, Klein und Groß",
            "sub": "Die vier Größen der FCI, des Weltverbands der Hundezucht, von der Seite und von vorn, maßstabsgetreu.",
            "desc": "Toy-, Zwerg-, Klein- und Großpudel im selben Maßstab, von der Seite und von vorn, mit FCI-Höhen und typischen Gewichten.",
            "note": "Höhen: FCI-Standard Nr. 172, gezeichnet in der Mitte des Bereichs (orange Linie). Gewichte nennt der Standard nicht; das sind Richtwerte.",
        },
        "items": [
            {"breed": "Toy Poodle",
             "cues_en": ["The smallest, ideally 25 cm", "About half the height of a Standard"],
             "cues_de": ["Der kleinste, ideal sind 25 cm", "Etwa halb so hoch wie ein Großpudel"]},
            {"breed": "Miniature Poodle",
             "cues_en": ["The American Miniature reaches higher, to 38 cm", "Lighter ones can fit airline cabin limits"],
             "cues_de": ["Der „Miniature“ der USA reicht höher, bis 38 cm", "Leichtere passen unter Kabinen-Grenzen"]},
            {"breed": "Medium Poodle",
             "cues_en": ["Also called Moyen; not a size in the US or UK", "The reference size of the FCI standard"],
             "cues_de": ["Auch „Moyen“; in USA und UK keine eigene Größe", "Die Bezugsgröße im FCI-Standard"]},
            {"breed": "Standard Poodle",
             "cues_en": ["The largest, an athletic water retriever", "Parent of the large doodles"],
             "cues_de": ["Der größte, ein sportlicher Wasserapportierhund", "Elternteil der großen Doodles"]},
        ],
    },
    "white-breeds": {
        "layout": "compare",
        "section": "lookalikes",
        "en": {
            "file": "five-white-breeds-compared",
            "title": "Five white breeds: can you tell them apart?",
            "sub": "Volpino Italiano, Japanese Spitz, American Eskimo Dog, Samoyed and White Swiss Shepherd — side and front views, drawn to scale.",
            "desc": "Five white spitz and shepherd breeds side by side — profile and front view at one shared scale, with quick visual cues to tell them apart.",
        },
        "de": {
            "file": "fuenf-weisse-hunderassen-im-vergleich",
            "title": "Fünf weiße Rassen: Kannst du sie unterscheiden?",
            "sub": "Volpino Italiano, Japan-Spitz, American Eskimo Dog, Samojede und Weißer Schweizer Schäferhund — Seiten- und Frontansicht im selben Maßstab.",
            "desc": "Fünf weiße Spitze und Schäferhunde im direkten Vergleich: Seiten- und Frontansicht maßstabsgetreu nebeneinander, mit den wichtigsten Erkennungsmerkmalen.",
        },
        "items": [
            {
                "breed": "Volpino Italiano",
                "cues_en": ["Smallest of the five, compact square build", "Fine fox-like muzzle and tight pointed ears"],
                "cues_de": ["Kleinster der fünf mit kompaktem, quadratischem Körperbau", "Feiner, fuchsartiger Fang und eng stehende Spitzohren"],
            },
            {
                "breed": "Japanese Spitz",
                "cues_en": ["Pure white double coat with clean, rounded ruff", "Small triangular ears and dark, almond-shaped eyes"],
                "cues_de": ["Reinweißes Doppelfell mit gleichmäßiger Halskrause", "Kleine Dreiecksohren und dunkle, mandelförmige Augen"],
            },
            {
                "breed": "American Eskimo Dog",
                "cues_en": ["Taller and slightly heavier than the Japanese Spitz", "Broader muzzle with a rich lion-like chest ruff"],
                "cues_de": ["Größer und kräftiger als der Japan-Spitz", "Breiterer Fang und üppige, löwenartige Brustkrause"],
            },
            {
                "breed": "Samoyed",
                "cues_en": ["Heavy-boned sled dog with upturned mouth corners (“Sammy smile”)", "Thick, weatherproof coat and broad rounded ears"],
                "cues_de": ["Kräftiger Schlittenhund mit nach oben gezogenen Lefzen („Samojeden-Lächeln“)", "Sehr dichtes Winterfell und breite, abgerundete Ohren"],
            },
            {
                "breed": "White Swiss Shepherd Dog",
                "cues_en": ["Tall, athletic shepherd silhouette with longer back", "Large upright ears and downward-carried bushy tail"],
                "cues_de": ["Große, athletische Schäferhund-Silhouette mit gestrecktem Rücken", "Hohe Stehohren und tief getragene, buschige Rute"],
            },
        ],
    },
    "small-white-dogs": {
        "layout": "compare",
        "section": "lookalikes",
        "en": {
            "file": "small-white-dogs-compared",
            "title": "Five small white dogs: can you tell them apart?",
            "sub": "Maltese, Bichon Frise, Coton de Tulear, Bolognese and West Highland White Terrier — side and front views, drawn to scale.",
            "desc": "Five look-alike small white breeds shown from the side and the front at one shared scale, with key coat, ear and proportion differences.",
        },
        "de": {
            "file": "kleine-weisse-hunde-im-vergleich",
            "title": "Fünf kleine weiße Hunde: Kannst du sie unterscheiden?",
            "sub": "Malteser, Bichon Frisé, Coton de Tuléar, Bologneser und West Highland White Terrier — Seiten- und Frontansicht im selben Maßstab.",
            "desc": "Fünf oft verwechselte kleine weiße Hunderassen in Seiten- und Frontansicht maßstabsgetreu nebeneinander, mit den wichtigsten Unterschieden bei Fell, Ohren und Körperbau.",
        },
        "items": [
            {
                "breed": "Maltese",
                "cues_en": ["Smallest and lightest, with long, straight silky hair", "Dark button eyes and drop ears blended into the coat"],
                "cues_de": ["Kleinster und leichtester mit langem, glattem Seidenhaar", "Dunkle Knopfaugen und im Fell verborgene Hängeohren"],
            },
            {
                "breed": "Bichon Frise",
                "cues_en": ["Plush, curly powder-puff coat that stands off the body", "Rounded head silhouette and dark halos around eyes and nose"],
                "cues_de": ["Dichtes, lockiges Fell, das plüschig vom Körper absteht", "Runde Kopfsilhouette mit dunklen Augen- und Nasenrändern"],
            },
            {
                "breed": "Coton de Tulear",
                "cues_en": ["Soft, cotton-like wavy coat — fluffier than a Maltese, less curly than a Bichon", "Slightly longer body with a rounded muzzle"],
                "cues_de": ["Weiches, baumwollartiges Fell – luftiger als Malteser, weniger lockig als Bichon", "Etwas längerer Rücken und abgerundeter Fang"],
            },
            {
                "breed": "Bolognese",
                "cues_en": ["Compact, square build with open, flocky curls all over", "Calm expression; fuller coat on the head and ears"],
                "cues_de": ["Kompakter, quadratischer Körperbau mit lockeren Flockenlocken", "Ruhiger Ausdruck, dichtes Fell an Kopf und Ohren"],
            },
            {
                "breed": "West Highland White Terrier",
                "cues_en": ["Sturdy terrier with a harsh, double wire coat", "Small, sharp upright ears and an upright carrot-shaped tail"],
                "cues_de": ["Kräftiger Terrier mit rauem, drahtigem Doppelfell", "Kleine, spitze Stehohren und aufrecht getragene Rute"],
            },
        ],
    },
    "wolf-lookalikes": {
        "layout": "compare",
        "section": "lookalikes",
        "max_dog_px": 410,
        "en": {
            "file": "wolf-lookalikes-vs-wolves",
            "title": "Wolf look-alikes vs. real wolves",
            "sub": "From the Siberian Husky to the Northwestern wolf and the extinct dire wolf — side and front views, all drawn to scale.",
            "desc": "How closely do Huskies, Malamutes and wolfdogs really match wild wolves? Seven canids side by side, in profile and from the front, drawn to scale.",
        },
        "de": {
            "file": "wolfsaehnliche-hunde-vs-woelfe",
            "title": "Wolfsähnliche Hunde vs. echte Wölfe",
            "sub": "Vom Siberian Husky bis zum Mackenzie-Wolf und dem ausgestorbenen Schreckenswolf — Seiten- und Frontansicht im selben Maßstab.",
            "desc": "Wie nah kommen Husky, Malamute und Wolfhunde echten Wölfen? Sieben Hundeartige in Seiten- und Frontansicht maßstabsgetreu nebeneinander.",
        },
        "items": [
            {
                "breed": "Siberian Husky",
                "tag_en": "Dog breed", "tag_de": "Hunderasse",
                "cues_en": ["Much smaller and lighter than a gray wolf, with a neat fox-brush tail", "Clean white facial mask and often bright blue eyes"],
                "cues_de": ["Deutlich kleiner und leichter als ein Grauwolf, mit buschiger Rute", "Klar abgegrenzte weiße Gesichtsmaske, oft blaue Augen"],
            },
            {
                "breed": "Alaskan Malamute",
                "tag_en": "Dog breed", "tag_de": "Hunderasse",
                "cues_en": ["Broad chest, heavy bone and wide-set ears — stockier than a wolf", "Plumed tail curled high over the back (wolves never curl theirs)"],
                "cues_de": ["Breite Brust, kräftiger Knochenbau – gedrungener als ein Wolf", "Stark behaarte Rute über dem Rücken geringelt (Wölfe tragen sie hängend)"],
            },
            {
                "breed": "Czechoslovakian Wolfdog",
                "tag_en": "Wolfdog breed", "tag_de": "Wolfhundrasse",
                "cues_en": ["Bred from German Shepherds and Carpathian wolves in 1955", "High-legged, light-framed build with pale wolf mask and amber eyes"],
                "cues_de": ["1955 aus Deutschen Schäferhunden und Karpatenwölfen gezüchtet", "Hochbeiniger, leichter Körperbau mit heller Wolfsmaske und Bernsteinaugen"],
            },
            {
                "breed": "Saarloos Wolfdog",
                "tag_en": "Wolfdog breed", "tag_de": "Wolfhundrasse",
                "cues_en": ["Long, lean body and broad skull with slightly lower-set ears", "Slightly heavier than the Czechoslovakian Wolfdog"],
                "cues_de": ["Langer, schlanker Körper und breiter Schädel mit etwas tieferen Ohren", "Meist etwas schwerer als der Tschechoslowakische Wolfhund"],
            },
            {
                "breed": "Eurasian Wolf",
                "tag_en": "Wild · Europe & Asia", "tag_de": "Wild · Europa & Asien",
                "cues_en": ["Longer legs, narrower chest and larger paws than dogs of similar height", "Straight, bushy tail carried low or level"],
                "cues_de": ["Längere Beine, schmalere Brust und größere Pfoten als gleich hohe Hunde", "Gerade, buschige Rute, tief oder waagerecht getragen"],
            },
            {
                "breed": "Northwestern Wolf",
                "tag_en": "Wild · Canada & Alaska", "tag_de": "Wild · Kanada & Alaska",
                "cues_en": ["One of the largest living gray wolves — taller than 99% of dog breeds", "Deep winter ruff, massive paws and long stride"],
                "cues_de": ["Eine der größten lebenden Grauwolf-Unterarten – höher als 99\u00a0% aller Hunderassen", "Dichte Wintermähne, riesige Pfoten und langer Schritt"],
            },
            {
                "breed": "Dire Wolf",
                "tag_en": "Extinct · Ice Age Americas", "tag_de": "Ausgestorben · Eiszeit",
                "cues_en": ["Similar shoulder height to a northern gray wolf, but ~20–25% heavier", "Broader skull, thicker neck and heavier bone for tackling megafauna"],
                "cues_de": ["Ähnlich hoch wie ein nördlicher Grauwolf, aber rund 20–25\u00a0% schwerer", "Breiterer Schädel, kräftigerer Hals und massiverer Knochenbau"],
            },
        ],
    },

    # ---------- Front-view to-scale posters ----------
    "ten-dogs-front": {
        "layout": "front",
        "section": "front",
        "width": 4800,
        "max_dog_px": 940,
        "compact_stats": True,
        "en": {
            "file": "ten-dogs-from-the-front",
            "title": "From the Chihuahua to the Irish Wolfhound, seen from the front",
            "sub": "Ten breeds across the full range of dog sizes, all drawn to scale. Orange lines mark average shoulder height.",
            "desc": "Ten iconic breeds from the Chihuahua to the Irish Wolfhound lined up head-on at one shared scale — showing chest width, stance and height side by side.",
        },
        "de": {
            "file": "zehn-hunde-von-vorn",
            "title": "Vom Chihuahua bis zum Irischen Wolfshund, von vorn gesehen",
            "sub": "Zehn Rassen über die gesamte Bandbreite der Hundegrößen, alle im selben Maßstab. Orange Linien zeigen die mittlere Schulterhöhe.",
            "desc": "Zehn bekannte Rassen vom Chihuahua bis zum Irischen Wolfshund maßstabsgetreu von vorn nebeneinander — Brustbreite, Stand und Schulterhöhe auf einen Blick.",
        },
        "items": [
            "Chihuahua", "Yorkshire Terrier", "Pembroke Welsh Corgi", "French Bulldog", "Beagle",
            "Bulldog (English)", "Border Collie", "Rottweiler", "Great Dane", "Irish Wolfhound",
        ],
    },
    "mastiffs": {
        "layout": "front",
        "section": "front",
        "width": 4200,
        "per_row": 5,
        "compact_stats": True,
        "en": {
            "file": "working-mastiffs-to-scale",
            "title": "Working mastiffs, drawn to scale",
            "sub": "Ten mastiff breeds seen from the front, ranked from tallest to shortest by average shoulder height.",
            "desc": "Ten mastiff breeds from around the world — from the Spanish and English Mastiff to the Boerboel and Dogue de Bordeaux — seen head-on and drawn to scale.",
        },
        "de": {
            "file": "mastiffs-der-welt-massstabsgetreu",
            "title": "Mastiffs der Welt, maßstabsgetreu",
            "sub": "Zehn Mastiff-Rassen von vorn gesehen, geordnet von der größten bis zur kompaktesten nach mittlerer Schulterhöhe.",
            "desc": "Zehn Mastiff-Rassen aus aller Welt — vom Spanischen und Englischen Mastiff bis zum Boerboel und zur Bordeauxdogge — maßstabsgetreu von vorn gesehen.",
        },
        "items": [
            {"breed": "Mastiff (English)", "tag_en": "England", "tag_de": "England"},
            {"breed": "Spanish Mastiff", "tag_en": "Spain", "tag_de": "Spanien"},
            {"breed": "Pyrenean Mastiff", "tag_en": "Spain", "tag_de": "Spanien"},
            {"breed": "Neapolitan Mastiff", "tag_en": "Italy", "tag_de": "Italien"},
            {"breed": "Tibetan Mastiff", "tag_en": "Tibet", "tag_de": "Tibet"},
            {"breed": "Tosa", "tag_en": "Japan", "tag_de": "Japan"},
            {"breed": "Cane Corso", "tag_en": "Italy", "tag_de": "Italien"},
            {"breed": "Bullmastiff", "tag_en": "England", "tag_de": "England"},
            {"breed": "Dogue de Bordeaux", "tag_en": "France", "tag_de": "Frankreich"},
            {"breed": "Boerboel", "tag_en": "South Africa", "tag_de": "Südafrika"},
        ],
    },
    "guard-dogs": {
        "layout": "front",
        "section": "front",
        "width": 4600,
        "per_row": 7,
        "compact_stats": True,
        "en": {
            "file": "guard-protection-dogs-front",
            "title": "Guard and protection breeds, seen from the front",
            "sub": "Fourteen well-known protective breeds, drawn head-on at one shared scale from smallest to largest.",
            "desc": "Fourteen guard and protection breeds — from the German Pinscher and Boxer to the Rottweiler, Cane Corso and Kangal — shown from the front at one shared scale.",
        },
        "de": {
            "file": "wach-und-schutzhunde-von-vorn",
            "title": "Wach- und Schutzhunde, von vorn gesehen",
            "sub": "Vierzehn bekannte Wach- und Schutzrassen, maßstabsgetreu von vorn gezeichnet — von der kleinsten bis zur größten.",
            "desc": "Vierzehn Wach- und Schutzhunderassen — vom Deutschen Pinscher und Boxer bis zu Rottweiler, Cane Corso und Kangal — maßstabsgetreu von vorn nebeneinander.",
        },
        "items": [
            {"breed": "German Pinscher", "tag_en": "Alert & agile", "tag_de": "Wachsam & wendig"},
            {"breed": "Boxer", "tag_en": "Athletic & bold", "tag_de": "Athletisch & mutig"},
            {"breed": "Belgian Malinois", "tag_en": "Fast & driven", "tag_de": "Schnell & fokussiert"},
            {"breed": "German Shepherd Dog", "tag_en": "Versatile guardian", "tag_de": "Vielseitiger Schutzhund"},
            {"breed": "Rottweiler", "tag_en": "Steady & powerful", "tag_de": "Ruhig & kraftvoll"},
            {"breed": "Akita Inu (Japanese)", "tag_en": "Reserved & loyal", "tag_de": "Zurückhaltend & treu"},
            {"breed": "Boerboel", "tag_en": "Farm guardian", "tag_de": "Farm-Wachhund"},
            {"breed": "Dogue de Bordeaux", "tag_en": "Heavy & watchful", "tag_de": "Massig & wachsam"},
            {"breed": "Dogo Argentino", "tag_en": "Big-game protector", "tag_de": "Kräftiger Beschützer"},
            {"breed": "Bullmastiff", "tag_en": "Silent estate guard", "tag_de": "Stiller Revierwächter"},
            {"breed": "Cane Corso", "tag_en": "Property guardian", "tag_de": "Hof- und Schutzhund"},
            {"breed": "Doberman Pinscher", "tag_en": "Swift & disciplined", "tag_de": "Schnell & diszipliniert"},
            {"breed": "Caucasian Shepherd Dog", "tag_en": "Mountain guardian", "tag_de": "Herdenschutzhund"},
            {"breed": "Kangal Shepherd Dog", "tag_en": "Flock protector", "tag_de": "Anatolischer Wächter"},
        ],
    },
    "livestock-guardians": {
        "layout": "front",
        "section": "front",
        "width": 4200,
        "per_row": 5,
        "compact_stats": True,
        "en": {
            "file": "livestock-guardian-dogs-to-scale",
            "title": "Livestock guardian dogs, drawn to scale",
            "sub": "Ten mountain and steppe flock-guarding breeds, seen from the front at one shared scale.",
            "desc": "Ten traditional livestock guardian breeds — from the Estrela and Great Pyrenees to the Komondor, Kangal and Spanish Mastiff — drawn head-on to scale.",
        },
        "de": {
            "file": "herdenschutzhunde-massstabsgetreu",
            "title": "Herdenschutzhunde, maßstabsgetreu",
            "sub": "Zehn traditionelle Gebirgs- und Steppen-Herdenschutzhunde, von vorn im selben Maßstab gezeichnet.",
            "desc": "Zehn klassische Herdenschutzhunderassen — vom Estrela-Berghund und Pyrenäenberghund bis zu Komondor, Kangal und Spanischem Mastiff — maßstabsgetreu von vorn.",
        },
        "items": [
            {"breed": "Caucasian Shepherd Dog", "tag_en": "Caucasus", "tag_de": "Kaukasus"},
            {"breed": "Estrela Mountain Dog", "tag_en": "Portugal", "tag_de": "Portugal"},
            {"breed": "Anatolian Shepherd Dog", "tag_en": "Turkey", "tag_de": "Türkei"},
            {"breed": "Central Asian Shepherd Dog", "tag_en": "Central Asia", "tag_de": "Zentralasien"},
            {"breed": "Great Pyrenees", "tag_en": "France / Spain", "tag_de": "Frankreich / Spanien"},
            {"breed": "Kuvasz", "tag_en": "Hungary", "tag_de": "Ungarn"},
            {"breed": "Komondor", "tag_en": "Hungary", "tag_de": "Ungarn"},
            {"breed": "Kangal Shepherd Dog", "tag_en": "Turkey", "tag_de": "Türkei"},
            {"breed": "Pyrenean Mastiff", "tag_en": "Spain", "tag_de": "Spanien"},
            {"breed": "Spanish Mastiff", "tag_en": "Spain", "tag_de": "Spanien"},
        ],
    },

    # ---------- Side-view story / wild / regional posters ----------
    "wild-canids": {
        "layout": "side_story",
        "section": "themes",
        "width": 4800,
        "show_weight": True,
        "use_display": False,
        "en": {
            "file": "wolves-and-wild-canids-to-scale",
            "title": "Wolves and wild canids, drawn to scale",
            "sub": "Fifteen wild canids — seven gray wolf subspecies, the extinct dire wolf, and seven wild relatives — all at one shared scale.",
            "desc": "All 15 wolves and wild canids in our database, from the African Golden Wolf and Dhole to the Northwestern Wolf, Maned Wolf and extinct Dire Wolf, drawn to scale.",
            "note": "Wild animals have no breed standard: figures are typical adult ranges from field studies (and fossil estimates for the extinct dire wolf).",
        },
        "de": {
            "file": "woelfe-und-wildhunde-massstabsgetreu",
            "title": "Wölfe und Wildhunde, maßstabsgetreu",
            "sub": "Fünfzehn wilde Hundeartige — sieben Grauwolf-Unterarten, der ausgestorbene Schreckenswolf und sieben Verwandte — alle im selben Maßstab.",
            "desc": "Alle 15 Wölfe und Wildhunde unserer Datenbank, vom Afrikanischen Goldwolf und Rothund bis zu Mackenzie-Wolf, Mähnenwolf und dem ausgestorbenen Schreckenswolf.",
            "note": "Wildtiere haben keinen Rassestandard: Die Werte sind typische Bereiche aus Feldstudien (beim ausgestorbenen Schreckenswolf Schätzungen aus Fossilien).",
        },
        "sections": [
            {
                "title_en": "Gray wolves & the extinct dire wolf",
                "title_de": "Grauwölfe & der ausgestorbene Schreckenswolf",
                "items": [
                    {"breed": "Arabian Wolf", "tag_en": "Arabian Peninsula", "tag_de": "Arabische Halbinsel"},
                    {"breed": "Indian Wolf", "tag_en": "India & SW Asia", "tag_de": "Indien & SW-Asien"},
                    {"breed": "Iberian Wolf", "tag_en": "Spain & Portugal", "tag_de": "Spanien & Portugal"},
                    {"breed": "Arctic Wolf", "tag_en": "High Arctic", "tag_de": "Hohe Arktis"},
                    {"breed": "Mexican Wolf", "tag_en": "Mexico & SW USA", "tag_de": "Mexiko & SW-USA"},
                    {"breed": "Eurasian Wolf", "tag_en": "Europe & Asia", "tag_de": "Europa & Asien"},
                    {"breed": "Dire Wolf", "tag_en": "Extinct · Americas", "tag_de": "Ausgestorben · Amerika"},
                    {"breed": "Northwestern Wolf", "tag_en": "Canada & Alaska", "tag_de": "Kanada & Alaska"},
                ],
            },
            {
                "title_en": "Other wolves & wild relatives",
                "title_de": "Andere Wolfsarten & wilde Verwandte",
                "items": [
                    {"breed": "African Golden Wolf", "tag_en": "North & East Africa", "tag_de": "Nord- & Ostafrika"},
                    {"breed": "Dhole", "tag_en": "South & SE Asia", "tag_de": "Süd- & Südostasien"},
                    {"breed": "Dingo", "tag_en": "Australia", "tag_de": "Australien"},
                    {"breed": "Ethiopian Wolf", "tag_en": "Ethiopian Highlands", "tag_de": "Äthiopisches Hochland"},
                    {"breed": "Coyote", "tag_en": "North America", "tag_de": "Nordamerika"},
                    {"breed": "Red Wolf", "tag_en": "Eastern USA", "tag_de": "Osten der USA"},
                    {"breed": "Maned Wolf", "tag_en": "South America", "tag_de": "Südamerika"},
                ],
            },
        ],
    },
    "northern-jobs": {
        "layout": "side_story",
        "section": "themes",
        "width": 4800,
        "max_dog_px": 760,
        "show_weight": True,
        "en": {
            "file": "six-northern-dogs-six-jobs",
            "title": "Six northern dogs, six different jobs",
            "sub": "Similar spitz coats, completely different working lives across the far north — all drawn to scale.",
            "desc": "Six Nordic working breeds drawn to scale alongside their traditional jobs: puffin hunting, bird pointing, reindeer herding, moose tracking, fast sled teams and heavy freight.",
        },
        "de": {
            "file": "sechs-nordische-hunde-sechs-aufgaben",
            "title": "Sechs nordische Hunde, sechs Aufgaben",
            "sub": "Ähnliches Nordland-Fell, völlig verschiedene Aufgaben im hohen Norden — alle im selben Maßstab gezeichnet.",
            "desc": "Sechs nordische Arbeitsrassen maßstabsgetreu mit ihren ursprünglichen Aufgaben: Papageitaucherjagd, Vogeljagd, Rentierhüten, Elchjagd, schnelle Schlitten und schwere Lasten.",
        },
        "sections": [
            {
                "items": [
                    {"breed": "Norwegian Lundehund", "tag_en": "Hunting puffins on cliffs", "tag_de": "Papageitaucher auf Klippen"},
                    {"breed": "Finnish Spitz", "tag_en": "Bark-pointing forest birds", "tag_de": "Waldvögel verbellen"},
                    {"breed": "Finnish Lapphund", "tag_en": "Herding reindeer", "tag_de": "Rentiere hüten"},
                    {"breed": "Norwegian Elkhound", "tag_en": "Tracking moose", "tag_de": "Elche aufspüren"},
                    {"breed": "Siberian Husky", "tag_en": "Fast sled teams", "tag_de": "Schnelle Schlitten"},
                    {"breed": "Alaskan Malamute", "tag_en": "Hauling heavy freight", "tag_de": "Schwere Lasten ziehen"},
                ],
            },
        ],
    },
    "japanese-breeds": {
        "layout": "side_story",
        "section": "themes",
        "width": 4800,
        "max_dog_px": 760,
        "show_weight": True,
        "use_display": False,
        "en": {
            "file": "japanese-dog-breeds-to-scale",
            "title": "Japanese dog breeds, drawn to scale",
            "sub": "From the tiny Japanese Chin and Shiba Inu to the Akita Inu and Tosa — all seven breeds at one shared scale.",
            "desc": "Seven Japanese breeds drawn to scale from smallest to largest, with their traditional roles from imperial lapdog to mountain boar hunter.",
        },
        "de": {
            "file": "japanische-hunderassen-massstabsgetreu",
            "title": "Japanische Hunderassen, maßstabsgetreu",
            "sub": "Vom kleinen Japan Chin und Shiba Inu bis zu Akita Inu und Tosa — alle sieben Rassen im selben Maßstab.",
            "desc": "Sieben japanische Hunderassen maßstabsgetreu von klein nach groß, mit ihren ursprünglichen Aufgaben vom Palasthund bis zum Gebirgsjäger.",
        },
        "sections": [
            {
                "items": [
                    {"breed": "Japanese Chin", "tag_en": "Imperial companion", "tag_de": "Palast-Begleithund"},
                    {"breed": "Japanese Spitz", "tag_en": "Companion spitz", "tag_de": "Begleitspitz"},
                    {"breed": "Shiba Inu", "tag_en": "Small-game brush hunter", "tag_de": "Kleinwildjäger"},
                    {"breed": "Kai Ken", "tag_en": "Mountain climber & hunter", "tag_de": "Gebirgsjäger"},
                    {"breed": "Shikoku", "tag_en": "Wild-boar tracker", "tag_de": "Wildschweinjäger"},
                    {"breed": "Akita Inu (Japanese)", "tag_en": "Big-game & estate guard", "tag_de": "Großwild- & Wachhund"},
                    {"breed": "Tosa", "tag_en": "Japanese mastiff", "tag_de": "Japanischer Mastiff"},
                ],
            },
        ],
    },
}

RENDERERS = {
    "compare": render_compare,
    "front": render_front,
    "side_story": render_side_story,
}


def item_ids(spec):
    if "items" in spec:
        names = [x["breed"] if isinstance(x, dict) else x for x in spec["items"]]
    else:
        names = [x["breed"] if isinstance(x, dict) else x for s in spec["sections"] for x in s["items"]]
    return [slug(n) for n in names]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma-separated keys: " + ", ".join(POSTERS))
    ap.add_argument("--lang", choices=["en", "de"], help="default: both")
    a = ap.parse_args()
    keys = a.only.split(",") if a.only else list(POSTERS)
    bad = [k for k in keys if k not in POSTERS]
    if bad:
        sys.exit("Unknown poster key(s): " + ", ".join(bad))

    db = load_db()
    man_path = os.path.join(ROOT, "tools", "site", "themed-posters.json")
    man = json.load(open(man_path, encoding="utf-8")) if os.path.exists(man_path) else {}

    for k in keys:
        spec = POSTERS[k]
        fn = RENDERERS[spec["layout"]]
        ids = item_ids(spec)
        for lang in ([a.lang] if a.lang else ["en", "de"]):
            w, h = fn(spec, db, lang)
            t = spec[lang]
            man.setdefault(k, {})[lang] = {
                "file": t["file"],
                "w": w,
                "h": h,
                "title": t["title"],
                "desc": t["desc"],
                "section": spec["section"],
                "n": len(ids),
                "ids": ids,
            }

    man = {k: man[k] for k in POSTERS if k in man}
    with open(man_path, "w", encoding="utf-8") as f:
        json.dump(man, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
