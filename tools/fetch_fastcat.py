#!/usr/bin/env python3
"""
Fetch measured running speeds from the AKC Fast CAT rankings into content/speed.json.

Fast CAT is the AKC's timed 100-yard sprint: one dog at a time chases a lure down a
straight course and light gates time it. The yearly ranking lists, for every breed,
each dog's average of its three fastest runs that year (dogs need at least three runs).

For every breed on this site that the AKC ranks, we store:
  top    mph of the breed's fastest ranked dog
  top10  mean mph of its ten fastest ranked dogs (only when at least ten are ranked)
  n      how many dogs of the breed were ranked

Usage:  python3 tools/fetch_fastcat.py [--year 2025]
A full run takes about half an hour: the AKC pages are slow and large.
Uses only the standard library. Pauses between requests to go easy on the AKC site.
"""
import argparse, datetime, html, http.cookiejar, json, os, re, statistics, subprocess, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "content", "speed.json")
BASE = "https://www.apps.akc.org/apps/fastcat_ranking/"

# Site breed name -> AKC breed name, where they differ. AKC ranks some breeds as one
# (Poodle, Dachshund, Collie); we use the AKC figure only for the variety it best matches.
AKC_NAME = {
    "Löwchen": "Lowchen", "Kromfohrländer": "Kromfohrlander", "American Cocker Spaniel": "Cocker Spaniel",
    "Pointer (English)": "Pointer", "Small Münsterländer": "Small Munsterlander", "Large Münsterländer": "Large Munsterlander",
    "Petit Basset Griffon Vendéen": "Petit Basset Griffon Vendeen", "Grand Basset Griffon Vendéen": "Grand Basset Griffon Vendeen",
    "Mastiff (English)": "Mastiff", "Saint Bernard": "St. Bernard", "Akita (American)": "Akita",
    "Akita Inu (Japanese)": "Japanese Akitainu", "Belgian Sheepdog (Groenendael)": "Belgian Sheepdog",
    "Bulldog (English)": "Bulldog", "Saarloos Wolfdog": "Saarloos Wolfhond", "Shikoku": "Shikoku Ken",
    "Korean Jindo": "Korean Jindo Dog", "Xoloitzcuintli (Standard)": "Xoloitzcuintli", "Rough Collie": "Collie",
    "Standard Poodle": "Poodle", "Dachshund (Standard)": "Dachshund",
}
# Since 2022 the ranking can be split by height class. Use it where one AKC breed covers
# several of ours: Standard Poodles are the 18"+ class.
AKC_HEIGHT = {"Standard Poodle": '18" or greater'}


def slug(s):
    import unicodedata
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def site_breeds():
    js = "global.window={};eval(require('fs').readFileSync('js/breeds.js','utf8'));console.log(JSON.stringify(window.BREED_ROWS.map(r=>r[0])))"
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))


def text_of(page):
    t = re.sub(r"<script.*?</script>", "", page, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", html.unescape(t))


def summarise(mph):
    mph = sorted(mph, reverse=True)
    if not mph:
        return None
    r = {"top": mph[0], "n": len(mph)}
    if len(mph) >= 10:
        r["top10"] = round(statistics.mean(mph[:10]), 2)
    return r


def fetch(year, raw=None):
    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    op.addheaders = [("User-Agent", "Mozilla/5.0 (dog size comparison data script)"), ("Referer", BASE + "index.cfm")]
    form = op.open(BASE + "index.cfm", timeout=60).read().decode("utf8", "replace")
    sel = re.search(r'<select name="in_cde_bvg_num".*?</select>', form, re.S).group(0)
    akc = {name.strip(): code for code, name in re.findall(r'value="([^"]*)"[^>]*>([^<]*)', sel)}
    out = {}
    for name in site_breeds():
        akc_name = AKC_NAME.get(name, name)
        if akc_name not in akc:
            continue
        height = AKC_HEIGHT.get(name, "")
        if raw is not None:
            mph = raw.get(akc_name, {}).get(height or "ALL", [])
        else:
            if height:  # the site loads the height list first; the form needs it to accept the class
                op.open(BASE + "queries/check_dropdown.cfm?" + urllib.parse.urlencode({"in_year": year, "in_cde_bvg_num": akc[akc_name]}), data=b"", timeout=30).read()
            data = urllib.parse.urlencode({"in_year": year, "in_cde_bvg_num": akc[akc_name], "in_height": height}).encode()
            t = text_of(op.open(BASE + "index.cfm?display", data=data, timeout=90).read().decode("utf8", "replace"))
            i = t.find("Rank Dog Name Sex MPH")
            mph = [float(x) for x in re.findall(r" (?:Dog|Bitch) (\d+\.\d\d)\b", t[i:])] if i >= 0 else []
            time.sleep(1)
        s = summarise(mph)
        if s:
            out[slug(name)] = {"akc": akc_name, **s}
        print(f"{name:40} {s}", flush=True)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--year", type=int, default=datetime.date.today().year - 1)
    ap.add_argument("--raw", help="JSON of {AKC breed: {height class or 'ALL': [mph, ...]}} saved from an earlier download, instead of fetching rankings")
    a = ap.parse_args()
    breeds = fetch(a.year, json.load(open(a.raw)) if a.raw else None)
    doc = {
        "source": "AKC Fast CAT rankings",
        "url": BASE + "index.cfm",
        "year": a.year,
        "retrieved": datetime.date.today().isoformat(),
        "method": "Timed 100-yard sprint; each ranked dog's average of its three fastest runs in the year.",
        "breeds": dict(sorted(breeds.items())),
    }
    with open(OUT, "w") as f:
        json.dump(doc, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print(f"wrote {OUT}: {len(breeds)} breeds", file=sys.stderr)


if __name__ == "__main__":
    main()
