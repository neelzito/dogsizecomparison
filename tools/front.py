#!/usr/bin/env python3
"""Front views for the compare tool, in batches: draw, check, review, approve, publish.

  .venv/bin/python tools/front.py draw --next 30            # next 30 animals in tools/front-order.txt that have no drawing yet
  .venv/bin/python tools/front.py draw "Pug,Borzoi"         # named animals (names or ids); also redraws those marked "redraw"
       [--tries 3]     drawings per animal at most; it stops at the first one without a warning
       [--budget 3]    never spend more than this many dollars in one run
       [--dry]         only show what would be drawn and the cost
  .venv/bin/python tools/front.py review [names]            # rebuild the review page (default: everything not yet approved)
  .venv/bin/python tools/front.py approve "pug:2,borzoi"    # :2 picks drawing 2; without it the suggested one
  .venv/bin/python tools/front.py redraw "chow-chow=ears too big"   # the note is saved, not sent to the model
  .venv/bin/python tools/front.py publish [names]           # approved drawings -> img/dogs/front/ and js/dog-images-front.js
                                                            # with names: only those, the rest stays as published (all: ~25 min)
  .venv/bin/python tools/front.py status

Work files (not in Git): img/test/front/batch/<id>-<n>.png and review.html. Decisions: tools/front-status.json.
White fur cut away on the review page: add the id to tools/front-gentle.txt, delete its batch/cut/<id>-*, run review.
Prompt: tools/prompt-front.txt. Details per animal: tools/hints-front.json, else the side-view hints without their tail.
A drawing with a warning is still shown for review: the checks sort, a person decides.
"""
import argparse, base64, glob, html, json, os, re, subprocess, sys, threading
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_all import ROOT, breed_names, slug  # noqa: E402
from process_images import cutout, cutout_gentle  # noqa: E402

PRICE = 0.034        # dollars per image, google/nano-banana-2-lite on Replicate
MAX_H = 800          # px, height of a published front view
TOOLS = os.path.join(ROOT, "tools")
SIDE = os.path.join(ROOT, "img", "dogs")
WORK = os.path.join(ROOT, "img", "test", "front", "batch")
OUT = os.path.join(SIDE, "front")
STATUS = os.path.join(TOOLS, "front-status.json")
JS = os.path.join(ROOT, "js", "dog-images-front.js")

# Limits for the warnings, set on 90 test drawings judged by eye (2026-12-23)
TAIL_ROWS = 0.035    # share of the height in which something separate hangs between the front legs
PAW_ASYM = 0.085     # how much further one side reaches out than the other near the ground, as a share of the width
WHITE_SIDE, WHITE_FRONT = 0.05, 0.15   # white fur on the chest although the side view has none


# ---------- names, hints, status ----------
def load(path, default):
    return json.load(open(path)) if os.path.exists(path) else default


def all_names():
    wild = open(os.path.join(ROOT, "js", "wild.js")).read()
    wild = wild[wild.index("WILD_ROWS"):wild.index("];")]
    return breed_names() + re.findall(r'^\s*\[\s*"([^"]+)"', wild, re.M)


NAMES = {slug(n): n for n in all_names()}


def ids_in_order():
    p = os.path.join(TOOLS, "front-order.txt")
    first = [x.strip() for x in open(p) if x.strip() and not x.startswith("#")] if os.path.exists(p) else []
    return list(dict.fromkeys([i for i in first if i in NAMES] + list(NAMES)))


def to_ids(text):
    ids = [slug(x) for x in text.split(",") if x.strip()]
    bad = [i for i in ids if i not in NAMES]
    if bad:
        sys.exit("Unknown: " + ", ".join(bad))
    return list(dict.fromkeys(ids))


def without_tail(text):
    """Side-view hint without its tail details: naming a tail makes the model draw one."""
    out = []
    for part in re.split(r"([;,]\s*)", text):
        if re.search(r"\b(tail|tails|plume)\b", part):
            head = part.split(" and ")[0]
            if head == part or re.search(r"\b(tail|tails|plume|plumed)\b", head):
                out = out[:-1]           # also drop the separator in front
                continue
            part = head
        out.append(part)
    return "".join(out).strip(" ;,")


def hint(name):
    own = load(os.path.join(TOOLS, "hints-front.json"), {})
    side = {**load(os.path.join(TOOLS, "hints.json"), {}), **load(os.path.join(TOOLS, "wild_hints.json"), {})}
    return own.get(name) or without_tail(side.get(name, "")) or "as in the side view"


def save_status(st):
    tmp = STATUS + ".tmp"
    with open(tmp, "w") as f:
        json.dump(st, f, indent=1, ensure_ascii=False, sort_keys=True)
        f.write("\n")
    os.replace(tmp, STATUS)


def raw(i, n):
    return os.path.join(WORK, f"{i}-{n}.png")


def drawings(i):
    return sorted(int(m.group(1)) for f in glob.glob(os.path.join(WORK, i + "-*.png"))
                  if (m := re.fullmatch(re.escape(i) + r"-(\d+)\.png", os.path.basename(f))))


# ---------- images and checks ----------
def crop(im):
    return im.crop(im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())


def restore_white(normal, gentle):
    """Normal cut-out, plus the gentle one where the normal one tore fur away or left holes.
    Elsewhere the normal edge stays: the gentle edge shows as a white rim on a dark page."""
    n, g = np.array(normal.convert("RGBA")), np.array(gentle.convert("RGBA"))
    torn = ndimage.binary_opening((g[..., 3] > 127) & (n[..., 3] <= 127), iterations=6)
    area = ndimage.binary_dilation(torn, iterations=10) | ndimage.binary_erosion(g[..., 3] > 127, iterations=5)
    alpha = ndimage.grey_erosion(g[..., 3], size=5)
    take = area & (alpha > n[..., 3])
    n[take, :3] = g[take, :3]
    n[take, 3] = alpha[take]
    return Image.fromarray(n, "RGBA")


def cut(i, im):
    """Animals listed in tools/front-gentle.txt (white fur) get torn fur restored from the gentle removal."""
    p = os.path.join(TOOLS, "front-gentle.txt")
    out = cutout(im)
    if os.path.exists(p) and i in open(p).read().split():
        out = restore_white(out, cutout_gentle(im))
    p = os.path.join(TOOLS, "front-gaps.txt")   # "id x,y": a source pixel inside background enclosed by fur (topknot)
    points = [tuple(map(int, x[1].split(","))) for x in map(str.split, open(p)) if x and x[0] == i] if os.path.exists(p) else []
    if points:
        lab, _ = ndimage.label(255 - np.asarray(im.convert("RGB")).min(axis=2).astype(int) <= 14)
        a = np.array(out)
        a[np.isin(lab, [lab[y, x] for x, y in points if lab[y, x]]), 3] = 0
        out = Image.fromarray(a, "RGBA")
    return out


def white_share(px):
    opaque = px[..., 3] > 200
    return float((opaque & (px[..., :3].min(axis=2) >= 205)).sum() / max(1, opaque.sum()))


def check(i, path):
    """Warnings for one drawing. They find tails, stray hind paws and wrongly white chests; nothing else."""
    im = Image.open(path)
    im.thumbnail((900, 1200))
    warn = []
    a0 = np.asarray(im.convert("L")) < 200
    if a0[0].any() or a0[-1].any() or a0[:, 0].any() or a0[:, -1].any():
        warn.append("touches the edge")
    px = np.asarray(crop(cut(i, im)))
    a = px[..., 3] > 128
    h, w = a.shape
    left = np.where(a.any(axis=1), a.argmax(axis=1), w // 2)
    right = np.where(a.any(axis=1), w - 1 - a[:, ::-1].argmax(axis=1), w // 2)
    centre = np.median((left + right)[int(h * .30):int(h * .65)]) / 2
    feet = (left[int(h * .90):].min() + right[int(h * .90):].max()) / 2

    rows = 0
    for y in range(int(h * .60), h):
        d = np.diff(np.r_[0, a[y].astype(int), 0])
        runs = [(s, e) for s, e in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if e - s >= max(2, w * .004)]
        rows += any(abs((s + e) / 2 - feet) < w * .10 and e - s < w * .30 for s, e in runs[1:-1])
    if rows / h > TAIL_ROWS:
        warn.append("tail between the legs?")

    low = slice(int(h * .80), h - 2)
    if np.abs((right[low] - centre) - (centre - left[low])).max() / w > PAW_ASYM:
        warn.append("one side sticks out (hind paw, turned)?")

    side = np.asarray(Image.open(os.path.join(SIDE, "web", i + ".webp")).convert("RGBA"))
    sh, sw = side.shape[:2]
    before = max(white_share(side), white_share(side[int(sh * .30):int(sh * .75), int(sw * .60):]))
    chest = white_share(px[int(h * .38):int(h * .75), int(w * .25):int(w * .75)])
    if before < WHITE_SIDE and chest > WHITE_FRONT:
        warn.append("white chest, not in the side view?")
    return warn


def side_scale():
    s = open(os.path.join(ROOT, "js", "dog-images.js")).read()
    return json.loads(re.sub(r",\s*}$", "}", s[s.index("{"):s.rindex("}") + 1]))


def head_height(i, withers_x):
    """Top of the head as a share of the side view's height. Below 1 when the tail is the highest point (Beagle)."""
    a = np.asarray(Image.open(os.path.join(SIDE, "web", i + ".webp")).convert("RGBA").getchannel("A")) > 128
    h, w = a.shape
    return (h - int(a[:, int(withers_x * w):].any(axis=1).argmax())) / h


# ---------- draw ----------
class Run:
    def __init__(self, st, budget):
        self.st, self.lock, self.stop, self.spent = st, threading.Lock(), None, 0
        self.max = int(budget / PRICE + 1e-9)

    def one(self, i, n):
        with self.lock:
            if self.stop or self.spent >= self.max:
                self.stop = self.stop or "budget reached"
                return False
            self.spent += 1
        prompt = open(os.path.join(TOOLS, "prompt-front.txt")).read().replace("{hint}", hint(NAMES[i]))
        pf = os.path.join(WORK, f"{i}-{n}.prompt.txt")
        with open(pf, "w") as f:
            f.write(prompt)
        r = subprocess.run([sys.executable, os.path.join(TOOLS, "gen_dog.py"), NAMES[i], "--out", os.path.relpath(WORK, ROOT), "--slug", f"{i}-{n}",
                            "--ref", f"img/dogs/{i}.png", "--prompt-file", os.path.relpath(pf, ROOT), "--aspect", "3:4"], capture_output=True, text=True)
        if r.returncode == 0:
            return True
        msg = (r.stderr or r.stdout).strip()[-200:]
        with self.lock:
            self.spent -= 1
            if re.search(r"HTTP 40[123]|REPLICATE_API_TOKEN", msg) and not self.stop:
                self.stop = "Replicate refused: " + ("no credit left" if "402" in msg else msg)
        print(f"  {i}: failed: {msg}", flush=True)
        return False

    def animal(self, job):
        i, tries = job
        for _ in range(tries):
            known = max([e["n"] for e in self.st.get(i, {}).get("drawings", [])] or [0])
            paid = [n for n in drawings(i) if n > known]      # drawn, but the run ended before it was recorded
            n = paid[0] if paid else known + 1
            if not paid and not self.one(i, n):
                return
            try:
                warn = check(i, raw(i, n))
            except Exception as err:  # a broken drawing must not end the batch
                warn = [f"check failed: {err}"]
            with self.lock:
                add_drawing(self.st, i, n, warn)
                save_status(self.st)
            print(f"  {i}-{n}: {'; '.join(warn) or 'no warning'}", flush=True)
            if not warn:
                return


def add_drawing(st, i, n, warn):
    e = st.setdefault(i, {"drawings": []})
    e["drawings"].append({"n": n, "warnings": warn})
    e["state"] = "review"
    since = [d for d in e["drawings"] if d["n"] > e.get("rejected", 0)]
    e["pick"] = min(since, key=lambda d: (len(d["warnings"]), -d["n"]))["n"]


def cmd_draw(a, st):
    if a.names:
        ids = to_ids(a.names)
        done = [i for i in ids if st.get(i, {}).get("state") in ("review", "approved")]
        if done:
            print("Already drawn (mark as redraw first):", ", ".join(done))
        ids = [i for i in ids if i not in done]
    else:
        ids = [i for i in ids_in_order() if st.get(i, {}).get("state") == "redraw"]
        ids += [i for i in ids_in_order() if i not in st][:a.next]
    if not ids:
        print("Nothing to draw. Use --next N or give names.")
        return
    lo, hi = len(ids) * PRICE, min(len(ids) * a.tries * PRICE, a.budget)
    print(f"{len(ids)} animals, about ${lo:.2f} to ${hi:.2f} (limit ${a.budget:.2f}): {', '.join(ids)}")
    if a.dry:
        return
    os.makedirs(WORK, exist_ok=True)
    run = Run(st, a.budget)
    with ThreadPoolExecutor(a.jobs) as ex:
        list(ex.map(run.animal, [(i, a.tries) for i in ids]))
    got = [i for i in ids if st.get(i, {}).get("state") == "review"]
    clean = [i for i in got if not picked(st[i])["warnings"]]
    print(f"\n{run.spent} images, about ${run.spent * PRICE:.2f}. {len(got)} of {len(ids)} animals drawn, {len(clean)} without a warning.")
    if run.stop:
        rest = [i for i in ids if i not in got]
        print("STOPPED EARLY:", run.stop + ".", f'To continue: tools/front.py draw "{",".join(rest)}"' if rest else "Every animal has a drawing.")
    if got:
        review(st, [i for i in ids_in_order() if st.get(i, {}).get("state") == "review"])


def picked(e):
    return next(d for d in e["drawings"] if d["n"] == e["pick"])


# ---------- review ----------
def inline(path):
    """Images sit inside the page, so it also works in viewers that block linked files."""
    with open(path, "rb") as f:
        return "data:image/webp;base64," + base64.b64encode(f.read()).decode()


def review(st, ids):
    shots = os.path.join(WORK, "cut")
    os.makedirs(shots, exist_ok=True)
    scale, cards, H = side_scale(), [], 300
    for i in ids:
        e = st[i]
        imgs = []
        head = head_height(i, scale[i][2])
        for d in sorted(e["drawings"], key=lambda d: d["n"] != e["pick"]):
            src, dst = raw(i, d["n"]), os.path.join(shots, f"{i}-{d['n']}.webp")
            if d["n"] <= e.get("rejected", 0) or not os.path.exists(src):
                continue
            if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
                im = crop(cut(i, Image.open(src)))
                im.thumbnail((900, 700), Image.LANCZOS)
                im.save(dst, "WEBP", quality=85)
            warn = "".join(f"<em>{html.escape(w)}</em>" for w in d["warnings"])
            imgs.append(f'<label class="front"><img src="{inline(dst)}" style="height:{H * head:.0f}px">'
                        f'<span><input type="radio" name="{i}" value="{d["n"]}"{" checked" if d["n"] == e["pick"] else ""}> drawing {d["n"]} {warn}</span></label>')
        if not imgs:
            continue
        note = f'<p class="old">Last time: {html.escape(e["note"])}</p>' if e.get("note") else ""
        cards.append(f'<article id="{i}" data-key="{i}:{max(d["n"] for d in e["drawings"])}"><h2>{html.escape(NAMES[i])}</h2>{note}<div class="row"><figure><img src="{inline(os.path.join(SIDE, "web", i + ".webp"))}" '
                     f'style="height:{H}px"><figcaption>side view</figcaption></figure>{"".join(imgs)}</div>'
                     f'<div class="act"><button data-v="approve">Approve</button><button data-v="redraw">Redraw</button><input class="note" placeholder="What is wrong? (optional)"></div></article>')
    page = PAGE.replace("{{cards}}", "\n".join(cards)).replace("{{n}}", str(len(cards)))
    p = os.path.join(WORK, "review.html")
    with open(p, "w") as f:
        f.write(page)
    print(f"Review page, {len(cards)} animals: {p}")


PAGE = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Front views: review</title>
<style>
:root{--bg:#c6dcee}body{font:16px/1.4 system-ui;margin:0;background:#f4f4f2;color:#1b1b1b}header{padding:16px 20px 0;max-width:900px}h1{font-size:22px;margin:0 0 6px}
article{background:#fff;margin:16px 20px;border-radius:10px;padding:14px 16px;border-left:8px solid #ccc}article.approve{border-color:#2e8b57}article.redraw{border-color:#c0392b}
h2{font-size:18px;margin:0 0 8px}.row{display:flex;gap:28px;align-items:flex-end;overflow-x:auto;background:var(--bg);padding:16px;border-radius:6px}
figure{margin:0}figcaption,.front span{display:block;font-size:14px;margin-top:8px}.front{cursor:pointer;max-width:420px}.front img,figure img{display:block;width:auto}em{display:block;color:#a11;font-style:normal;font-weight:600}
.act{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}button{font:inherit;padding:7px 16px;border:1px solid #888;border-radius:6px;background:#fff;cursor:pointer}
.approve button[data-v=approve]{background:#2e8b57;color:#fff}.redraw button[data-v=redraw]{background:#c0392b;color:#fff}.note{font:inherit;padding:6px 10px;flex:1;min-width:200px;border:1px solid #bbb;border-radius:6px}.old{margin:0 0 8px;color:#666}
footer{position:sticky;bottom:0;background:#1b1b1b;color:#fff;padding:12px 20px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}textarea{flex:1;min-width:260px;height:52px;font:13px ui-monospace,monospace}
</style>
<header><h1>Front views to review: {{n}}</h1><p>Side view and front view are at the same scale. Check that it looks like the breed: ears, head, coat, colours, leg length. Red text is an automatic warning and can be wrong. Missing white parts and cut-off fur are not checked automatically: they show up as background colour.</p>
<p>Background: <button data-bg="#c6dcee">blue</button> <button data-bg="#ffffff">white</button> <button data-bg="#3a3f46">dark</button></p></header>
{{cards}}
<footer><span id="count"></span><textarea id="out" readonly></textarea><button id="copy">Copy decisions</button></footer>
<script>
let mem={};const KEY='front-review';try{mem=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}
const cards=[...document.querySelectorAll('article')];
function show(){const ap=[],re=[];for(const c of cards){const m=mem[c.dataset.key]||{};c.className=m.v||'';
 if(m.v==='approve')ap.push(c.id+':'+c.querySelector('input[type=radio]:checked').value);
 if(m.v==='redraw')re.push(c.id+(m.note?'='+m.note.replace(/[,="$`\\\\]/g,' ').trim():''))}
 count.textContent=`${ap.length} approved, ${re.length} to redraw, ${cards.length-ap.length-re.length} open`;
 out.value=[ap.length&&`tools/front.py approve "${ap.join(',')}"`,re.length&&`tools/front.py redraw "${re.join(',')}"`].filter(Boolean).join('\\n');
 try{localStorage.setItem(KEY,JSON.stringify(mem))}catch{}}
for(const c of cards){const k=c.dataset.key,set=o=>{mem[k]={...mem[k],...o};show()},note=c.querySelector('.note'),m=mem[k]||{};note.value=m.note||'';
 if(m.n){const r=c.querySelector(`input[value="${m.n}"]`);if(r)r.checked=true}
 c.querySelectorAll('.act button').forEach(b=>b.onclick=()=>set({v:(mem[k]||{}).v===b.dataset.v?'':b.dataset.v}));
 c.querySelectorAll('input[type=radio]').forEach(r=>r.onchange=()=>set({n:r.value}));note.oninput=()=>set({note:note.value})}
document.querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>document.documentElement.style.setProperty('--bg',b.dataset.bg));
const count=document.getElementById('count'),out=document.getElementById('out');
document.getElementById('copy').onclick=async e=>{out.select();try{await navigator.clipboard.writeText(out.value)}catch{document.execCommand('copy')}e.target.textContent='Copied';setTimeout(()=>e.target.textContent='Copy decisions',1500)};
show();
</script></html>
"""


# ---------- decisions ----------
def cmd_approve(a, st):
    todo = []
    for part in a.names.split(","):
        name, _, n = part.strip().partition(":")
        i = to_ids(name)[0]
        if i not in st:
            sys.exit(f"{i}: no drawing yet")
        if not n and st[i]["state"] == "redraw":
            sys.exit(f"{i}: marked as redraw; name the drawing to approve it anyway, e.g. {i}:{st[i]['pick']}")
        n = int(n) if n else st[i]["pick"]
        if n not in [d["n"] for d in st[i]["drawings"]] or not os.path.exists(raw(i, n)):
            sys.exit(f"{i}: there is no drawing {n}")
        todo.append((i, n))
    for i, n in todo:            # only after every name was valid
        st[i].update(state="approved", pick=n)
        st[i].pop("note", None)
    save_status(st)
    print(f"{len(todo)} approved. Next: tools/front.py publish")


def cmd_redraw(a, st):
    todo = []
    for part in a.names.split(","):
        name, _, note = part.partition("=")
        i = to_ids(name)[0]
        if i not in st:
            sys.exit(f"{i}: no drawing yet")
        todo.append((i, note.strip()))
    for i, note in todo:
        st[i].update(state="redraw", rejected=max(d["n"] for d in st[i]["drawings"]), note=note)
        if not note:
            st[i].pop("note")
    save_status(st)
    print(f"{len(todo)} marked. If the same fault may come back, add details to tools/hints-front.json first. Next: tools/front.py draw")


# ---------- publish ----------
def cmd_publish(a, st):
    """Same three values as js/dog-images.js. The withers can't be seen from the front, so the front view gets the
    height the head has in the side view at the same shoulder height."""
    os.makedirs(os.path.join(OUT, "web"), exist_ok=True)
    scale, data = side_scale(), {}
    approved = sorted(i for i, e in st.items() if e["state"] == "approved")
    only = {slug(n) for n in a.names.split(",")} if a.names else set()
    if only - set(approved):
        sys.exit(f"not approved: {', '.join(sorted(only - set(approved)))}")
    if only:
        js = open(JS).read()
        old = json.loads(js[js.index("{"):js.rindex("}") + 1])
        data = {i: old[i] for i in approved if i in old and i not in only}
    for i in approved:
        if i in data:
            continue
        keep, src = os.path.join(OUT, i + ".png"), raw(i, st[i]["pick"])
        if os.path.exists(src):
            with open(src, "rb") as f, open(keep, "wb") as g:
                g.write(f.read())
        elif not os.path.exists(keep):
            sys.exit(f"{i}: approved drawing {src} is missing")
        im = crop(cut(i, Image.open(keep)))
        if im.height > MAX_H:
            im = im.resize((round(im.width * MAX_H / im.height), MAX_H), Image.LANCZOS)
        im.save(os.path.join(OUT, "web", i + ".webp"), "WEBP", quality=88, method=6)
        _, wy, wx = scale[i]
        al = np.asarray(im.getchannel("A")) > 128
        body = al[int(im.height * .30):int(im.height * .65)]
        mid = float(np.median([(r.argmax() + len(r) - 1 - r[::-1].argmax()) / 2 for r in body if r.any()]))
        data[i] = [round(im.width / im.height, 4), round(wy / head_height(i, wx), 4), round(mid / im.width, 4)]
    for f in glob.glob(os.path.join(OUT, "*.png")) + glob.glob(os.path.join(OUT, "web", "*.webp")):
        if os.path.splitext(os.path.basename(f))[0] not in data:
            os.remove(f)         # no longer approved
    with open(JS, "w") as f:
        f.write("// Generated by tools/front.py — front views, [aspect, withersY, withersX] per breed id.\n")
        f.write("window.DOG_IMAGES_FRONT = " + json.dumps(dict(sorted(data.items())), separators=(",", ":")) + ";\n")
    size = sum(os.path.getsize(f) for f in glob.glob(os.path.join(OUT, "web", "*.webp")))
    print(f"{len(data)} front views in img/dogs/front/web ({size / 1e6:.1f} MB) and js/dog-images-front.js. Nothing is live until you push.")


def cmd_status(a, st):
    for s in ("approved", "review", "redraw"):
        ids = [i for i in ids_in_order() if st.get(i, {}).get("state") == s]
        print(f"{s}: {len(ids)}" + (" (" + ", ".join(ids) + ")" if ids and s != "approved" else ""))
    print(f"not drawn: {len([i for i in NAMES if i not in st])} of {len(NAMES)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("draw")
    d.add_argument("names", nargs="?", default="")
    d.add_argument("--next", type=int, default=0)
    d.add_argument("--tries", type=int, default=3)
    d.add_argument("--budget", type=float, default=3.0)
    d.add_argument("--jobs", type=int, default=2)
    d.add_argument("--dry", action="store_true")
    sub.add_parser("review").add_argument("names", nargs="?", default="")
    sub.add_parser("approve").add_argument("names")
    sub.add_parser("redraw").add_argument("names")
    sub.add_parser("publish").add_argument("names", nargs="?", default="")
    sub.add_parser("status")
    a = ap.parse_args()
    st = load(STATUS, {})
    if a.cmd == "review":
        ids = to_ids(a.names) if a.names else [i for i in ids_in_order() if st.get(i, {}).get("state") == "review"]
        review(st, [i for i in ids if i in st])
    else:
        {"draw": cmd_draw, "approve": cmd_approve, "redraw": cmd_redraw, "publish": cmd_publish, "status": cmd_status}[a.cmd](a, st)


if __name__ == "__main__":
    main()
