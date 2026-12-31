#!/usr/bin/env python3
"""Head close-ups for the "how to tell them apart" guides, cut from the side and front drawings.

  .venv/bin/python tools/build_heads.py

Writes img/heads/<id>-side.webp and <id>-front.webp.
"""
import json, os, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDS = ["american-pit-bull-terrier", "american-staffordshire-terrier", "staffordshire-bull-terrier", "american-bully",
       "american-bulldog", "bull-terrier", "belgian-malinois", "belgian-tervuren", "belgian-sheepdog-groenendael",
       "belgian-laekenois", "dutch-shepherd", "german-shepherd-dog", "siberian-husky", "alaskan-malamute",
       "giant-schnauzer", "bouvier-des-flandres", "black-russian-terrier",
       "jack-russell-terrier", "russell-terrier", "parson-russell-terrier",
       "toy-poodle", "miniature-poodle", "medium-poodle", "standard-poodle",
       "australian-shepherd", "miniature-american-shepherd", "border-collie",
       "beagle", "harrier", "english-foxhound"]
# Breeds whose heads are cut from a recoloured drawing in img/dogs/variants/ (same outline as the main one).
VARIANT = {"harrier": "harrier-tricolour"}


def side_data():
    js = open(os.path.join(ROOT, "js", "dog-images.js")).read()
    return json.loads(re.search(r"window\.DOG_IMAGES\s*=\s*(\{.*?\})\s*;", js, re.S).group(1))


def main():
    out = os.path.join(ROOT, "img", "heads")
    os.makedirs(out, exist_ok=True)
    data = side_data()
    for i in IDS:
        side = Image.open(os.path.join(ROOT, f"img/dogs/variants/{VARIANT[i]}-side.webp" if i in VARIANT else f"img/dogs/web/{i}.webp")).convert("RGBA")
        w, h = side.size
        _, wy, wx = data[i]
        head = side.crop((round(w * (wx - 0.02)), 0, w, round(h * min(1, 1 - wy + 0.24))))
        head.crop(head.getbbox()).save(os.path.join(out, i + "-side.webp"), "WEBP", quality=88, method=6)
        front = Image.open(os.path.join(ROOT, f"img/dogs/variants/{VARIANT[i]}-front.webp" if i in VARIANT else f"img/dogs/front/web/{i}.webp")).convert("RGBA")
        w, h = front.size
        face = front.crop((0, 0, w, round(h * 0.34)))
        face.crop(face.getbbox()).save(os.path.join(out, i + "-front.webp"), "WEBP", quality=88, method=6)
    print(len(IDS), "heads in img/heads")


if __name__ == "__main__":
    main()
