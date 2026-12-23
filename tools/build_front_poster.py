#!/usr/bin/env python3
"""Pilot: six breeds from the front, to scale, plus a side-view twin with the same breeds and layout.

Front drawings: img/test/front/<id>-final.png (tools/gen_dog.py with tools/prompt-front.txt and the side view as --ref).
Scale: the withers can't be seen head-on, so each front view gets the same total height as the breed's side view
at the same shoulder height (DOG_IMAGES withersY). Widths are illustrative; breed standards give no chest width.
Writes poster/six-dogs-{front,side}.png and -preview.jpg only (gitignored; nothing on the website).

  .venv/bin/python tools/build_front_poster.py
"""
import os, sys
from datetime import date
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_podenco_poster import load, rng  # noqa: E402
import build_podenco_poster as bp  # noqa: E402
from build_poster import BG, INK, INK2, INK3, ACCENT, LINE, ROOT, OUT_DIR, DISPLAY, font, wrap  # noqa: E402
from process_images import cutout  # noqa: E402

BREEDS = ["Chihuahua", "Pembroke Welsh Corgi", "Bulldog (English)", "Greyhound", "Rottweiler", "Great Dane"]
W, M, RULER = 3000, 130, 130
NAME, SUB = 50, 38
MIN_SLOT, GAP = 370, 50
H_POSTER = 2380
# tails hanging between the front legs, painted out (left, top, right, bottom in thousandths of the drawing)
TAILS = {"chihuahua": (480, 675, 540, 735), "greyhound": (492, 576, 530, 745),
         "rottweiler": (476, 641, 547, 706), "great-dane": (483, 602, 519, 702)}


def dog_image(b, view):
    if view == "side":
        return Image.open(os.path.join(ROOT, "img", "dogs", "web", b["id"] + ".webp")).convert("RGBA")
    im = Image.open(os.path.join(ROOT, "img", "test", "front", b["id"] + "-final.png")).convert("RGB")
    if b["id"] in TAILS:
        l, t, r, bt = TAILS[b["id"]]
        ImageDraw.Draw(im).rectangle([im.width * l // 1000, im.height * t // 1000, im.width * r // 1000, im.height * bt // 1000], fill="white")
    im = cutout(im)
    return im.crop(im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())


def build(view, title, sub):
    bp.DEC = "."
    dogs = load("en", [(None, BREEDS)])[0][1]
    for b in dogs:
        b["im"] = dog_image(b, view)
        b["tot"] = b["unitH"] * b["h"]                       # cm, ground to top of head or ears
        b["wid"] = b["tot"] * b["im"].width / b["im"].height
    avail = W - 2 * M - RULER
    rows = [dogs] if view == "front" else [dogs[:3], dogs[3:]]
    TOP, LABEL, FOOT = 420, 290, 190
    slots = lambda row, k: [max(b["wid"] * k, MIN_SLOT) for b in row]

    def fits(k):
        wide = all(sum(slots(r, k)) + GAP * (len(r) - 1) <= avail for r in rows)
        return wide and TOP + sum(max(b["tot"] for b in r) * k + LABEL for r in rows) + FOOT <= H_POSTER
    lo, hi = 1.0, 40.0
    for _ in range(40):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if fits(mid) else (lo, mid)
    k, H = lo, H_POSTER
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.text((M, 100), title, font=font("serif", 136), fill=INK)
    d.text((M, 275), sub, font=font("medium", 50), fill=INK2)
    x0 = M + RULER
    spare = (H - TOP - FOOT - sum(max(b["tot"] for b in r) * k + LABEL for r in rows)) / len(rows)
    ground = TOP
    for row in rows:
        tall = max(b["tot"] for b in row) * k
        ground = round(ground + spare + tall)
        c = 0
        while c * k <= tall + 1:
            y = round(ground - c * k)
            d.line([(x0, y), (W - M, y)], fill=LINE, width=5 if c == 0 else 2)
            d.text((x0 - 22, y), f"{c} cm" if c else "0", font=font("regular", 36), fill=INK3, anchor="rm")
            c += 20
        sl = slots(row, k)
        gap = min((avail - sum(sl)) / (len(row) - 1), 260)
        x = x0 + (avail - sum(sl) - gap * (len(row) - 1)) / 2
        for b, s in zip(row, sl):
            cx, dw, dh = x + s / 2, round(b["wid"] * k), round(b["tot"] * k)
            y = round(ground - b["h"] * k)
            g = b["im"].resize((dw, dh), Image.LANCZOS)
            l = round(cx - dw / 2)
            d.line([(l - 10, y), (min(l + dw + 10, W - M), y)], fill=ACCENT, width=6)   # shoulder height, behind the dog
            im.paste(g, (l, ground - dh), g)
            ty = ground + 78
            lines = wrap(d, DISPLAY.get(b["name"], b["name"]), font("demi", NAME), 460)
            for line in lines:
                d.text((cx, ty), line, font=font("demi", NAME), fill=INK, anchor="ms")
                ty += NAME + 8
            ty += 2
            for t in ([rng(*b["m"])] if b["m"] == b["f"] else [f"Male {rng(*b['m'])}", f"Female {rng(*b['f'])}"]):
                d.text((cx, ty), t, font=font("regular", SUB), fill=INK2, anchor="ms")
                ty += SUB + 10
            x += s + gap
        ground += LABEL
    fy = H - 165
    d.line([(M, fy), (W - M, fy)], fill=LINE, width=3)
    note = "Orange line: height at the top of the shoulders, average of males and females (AKC breed standards)."
    if view == "front":
        note += " Widths are illustrative."
    d.text((M, fy + 34), note, font=font("regular", 36), fill=INK2)
    d.text((M, fy + 86), f"© {date.today().year} MILIVON", font=font("regular", 32), fill=INK3)
    d.text((W - M, fy + 34), "dogsizecomparison.com", font=font("demi", 46), fill=ACCENT, anchor="ra")
    out = os.path.join(OUT_DIR, f"six-dogs-{view}")
    im.save(out + ".png", optimize=True)
    im.thumbnail((2000, 2000))
    im.save(out + "-preview.jpg", quality=90)
    print(view, (W, H), f"{k:.2f} px/cm", {b["id"]: (round(b["h"], 1), round(b["wid"], 1)) for b in dogs}, ACCENT)


build("front", "Six dogs, seen from the front", "From the Chihuahua to the Great Dane, all drawn at the same scale.")
build("side", "Six dogs, seen from the side", "From the Chihuahua to the Great Dane, all drawn at the same scale.")
