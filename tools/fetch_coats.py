#!/usr/bin/env python3
"""Coat colours per breed from the AKC breed pages, written to content/coats-akc.json.

  python3 tools/fetch_coats.py [breed-id ...]     # default: every breed not in the file yet

{ breed id: {"slug": AKC page, "s": [colours in the breed standard], "a": [others the AKC registers]} }
Markings (merle, ticking, masks) are not in the page data; the ones that matter are in content/coats.json.
Breeds the AKC does not list are written by hand in content/coats.json.
"""
import html, json, os, re, subprocess, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "content", "coats-akc.json")
# Our id -> AKC page, where the names differ.
SLUG = {
    "american-cocker-spaniel": "cocker-spaniel", "akita-american": "akita", "akita-inu-japanese": "japanese-akitainu",
    "mastiff-english": "mastiff", "bulldog-english": "bulldog", "pointer-english": "pointer",
    "dachshund-standard": "dachshund", "dachshund-miniature": "dachshund",
    "rough-collie": "collie", "smooth-collie": "collie", "belgian-sheepdog-groenendael": "belgian-sheepdog",
    "xoloitzcuintli-standard": "xoloitzcuintli", "german-spitz-mittel": "german-spitz",
    "toy-manchester-terrier": "manchester-terrier-toy", "manchester-terrier": "manchester-terrier-standard",
    "standard-poodle": "poodle-standard", "miniature-poodle": "poodle-miniature", "toy-poodle": "poodle-toy",
    "cirneco-dell-etna": "cirneco-delletna", "czechoslovakian-wolfdog": "czechoslovakian-vlcak", "korean-jindo": "jindo",
}


def ids():
    js = 'global.window={};const L=require("./tools/site/lib.js");console.log(JSON.stringify(Object.keys(L.BY_ID)))'
    return json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True).stdout.splitlines()[-1])


def fetch(i):
    slug = SLUG.get(i, i)
    req = urllib.request.Request(f"https://www.akc.org/dog-breeds/{slug}/", headers={"User-Agent": "Mozilla/5.0"})
    for n in range(3):
        try:
            with urllib.request.urlopen(req, timeout=45) as r:
                s = html.unescape(r.read().decode("utf-8", "ignore"))
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return i, None
            time.sleep(5 * (n + 1))
        except OSError:
            time.sleep(5 * (n + 1))
    else:
        return i, None
    out = {"slug": slug, "s": [], "a": []}
    for obj in re.findall(r'\{"color_index":[^{}]*\}', s):
        try:
            o = json.loads(obj)
        except ValueError:
            continue
        if o.get("breed_name_url") != slug:
            continue
        name = o.get("color_long")
        k = "s" if o.get("standard_alternate") == "S" else "a"
        if name and name not in out[k]:
            out[k].append(name)
    return i, out if out["s"] or out["a"] else None


def main():
    data = json.load(open(OUT)) if os.path.exists(OUT) else {}
    todo = sys.argv[1:] or [i for i in ids() if i not in data]
    missing = []
    with ThreadPoolExecutor(4) as ex:
        for i, v in ex.map(fetch, todo):
            if v:
                data[i] = v
            else:
                missing.append(i)
    json.dump(dict(sorted(data.items())), open(OUT, "w"), indent=1, ensure_ascii=False)
    print(len(data), "breeds; not found:", " ".join(missing))


if __name__ == "__main__":
    main()
