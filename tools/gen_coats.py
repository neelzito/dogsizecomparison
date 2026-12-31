#!/usr/bin/env python3
"""Recolour one reference dog (the Labrador drawing) into each coat colour, for the coat colour cards.

  .venv/bin/python tools/gen_coats.py [colour-id ...]

Writes img/coats/<id>.png (raw, not in git, kept if it exists) and img/coats/web/<id>.webp.
Uses Replicate through gen_dog.py, about $0.03 per image. The ids are those in tools/site/coats.js.
"""
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

from process_images import ROOT, cutout, cutout_gentle

REF = "img/dogs/labrador-retriever.png"
OUT = os.path.join(ROOT, "img", "coats")
COATS = {
    "black": "solid black all over, black nose",
    "brown": "solid chocolate brown (liver) all over, brown nose",
    "white": "solid pure white all over with light grey shading lines so the outline stays visible, black nose, dark eyes",
    "cream": "solid pale cream all over, black nose",
    "gold": "solid rich golden yellow all over, black nose",
    "red": "solid deep mahogany red like an Irish Setter all over, no black hair",
    "apricot": "solid apricot, a soft warm orange, all over, black nose",
    "fawn": "fawn, a light tan body, with a black mask on the muzzle and dark ears",
    "wheaten": "solid wheaten, the pale warm straw colour of ripe wheat, slightly redder along the back, black nose",
    "grey": "solid silver-grey all over, dark grey nose",
    "blue": "solid blue, a dark steel blue-grey, all over, slate grey nose",
    "isabella": "solid isabella (lilac), a pale greyish beige-brown, all over, pinkish brown nose",
    "sable": "sable: a warm golden red coat with black-tipped hairs forming a dark overlay along the back, neck and top of the tail, clear red-gold legs and face",
    "wolf-grey": "wolf grey (agouti): a grizzled mix of grey, black and cream banded hairs over the back and sides, pale cream-grey legs, cheeks and belly",
    "pepper-salt": "pepper and salt: an even, fine grizzled mix of black and white hairs that looks steel grey, darker mask, lighter legs",
    "brindle": "brindle: a golden brown ground colour with clear narrow dark black stripes running down the body and legs like a tiger, no white",
    "black-tan": "black and tan: glossy black with clearly defined rich tan markings above the eyes, on the muzzle, cheeks, chest, lower legs and under the tail",
    "black-silver": "black and silver: glossy black with clearly defined silver-white markings above the eyes, on the muzzle, cheeks, chest, lower legs and under the tail",
    "brown-tan": "brown and tan: chocolate brown with clearly defined light tan markings above the eyes, on the muzzle, cheeks, chest, lower legs and under the tail, brown nose",
    "blue-tan": "blue and tan: dark steel blue-grey with clearly defined tan markings above the eyes, on the muzzle, cheeks, chest, lower legs and under the tail",
    "black-white": "black and white: large black patches over the back and head, with white blaze, muzzle, neck fur, chest, belly, legs and tail tip",
    "brown-white": "brown and white: large chocolate brown patches over the back and head, with white blaze, muzzle, neck fur, chest, belly, legs and tail tip, brown nose",
    "red-white": "red and white: large orange-red patches over the back and head, with white blaze, muzzle, neck fur, chest, belly, legs and tail tip",
    "sable-white": "sable and white: golden brown with black-tipped hairs over the back and head, with white blaze, muzzle, white neck fur, chest, belly, legs and tail tip",
    "brindle-white": "brindle and white: brown with clear dark tiger stripes over the back and head, with white blaze, muzzle, neck fur, chest, belly, legs and tail tip",
    "blue-white": "blue and white: steel blue-grey patches over the back and head, with white blaze, muzzle, neck fur, chest, belly, legs and tail tip",
    "grey-white": "wolf grey and white like a Siberian Husky: medium grey with darker tips over the back, neck and top of the head, with white face, chest, belly, legs and underside of the tail",
    "tricolour": "tricolour: black over the back and neck, rich tan on the cheeks, eyebrows, and between black and white on the legs, and white on the blaze, muzzle, chest, belly, feet and tail tip",
    "blue-merle": "blue merle: silvery blue-grey, marbled with irregular torn-edged black patches all over the body and head, small tan markings on cheeks and legs, white chest",
    "red-merle": "red merle: pale beige-cream, marbled with irregular torn-edged liver-red patches all over the body and head, small tan markings on cheeks and legs, white chest, brown nose",
    "harlequin": "harlequin like a Great Dane: pure white with irregular torn-edged solid black patches scattered over the whole body, no grey, mostly white neck",
    "roan": "roan and ticked like a German Shorthaired Pointer: solid liver brown head and one large brown patch on the back, the rest of the body an even mix of white and brown hairs with many small brown flecks",
    "spotted": "spotted like a Dalmatian: pure white with many clear round black spots of even size all over the body, head, legs and tail",
}
GENTLE = {"white", "cream", "harlequin", "spotted"}
PROMPT = ("Recolour the dog in the attached illustration of a {breed}. New coat: %s. Keep exactly the same dog, pose, "
          "outline, body shape, short hair, framing, line work and drawing style. Keep the background pure white, "
          "with no shadow and no text. The dog wears no collar.")


def run(i):
    if not os.path.exists(os.path.join(OUT, i + ".png")):
        with tempfile.NamedTemporaryFile("w", suffix=".txt") as f:
            f.write(PROMPT % COATS[i])
            f.flush()
            r = subprocess.run([sys.executable, os.path.join(ROOT, "tools/gen_dog.py"), "Labrador Retriever", "--out", "img/coats",
                                "--slug", i, "--prompt-file", f.name, "--ref", REF], cwd=ROOT, capture_output=True, text=True)
        if r.returncode:
            return i + ": " + r.stderr.strip()[-200:]
    src = Image.open(os.path.join(OUT, i + ".png"))
    im = cutout_gentle(src, []) if i in GENTLE else cutout(src)
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
    im.thumbnail((480, 480), Image.LANCZOS)
    im.save(os.path.join(OUT, "web", i + ".webp"), "WEBP", quality=86, method=6)
    return i + " ok"


if __name__ == "__main__":
    os.makedirs(os.path.join(OUT, "web"), exist_ok=True)
    with ThreadPoolExecutor(6) as ex:
        for m in ex.map(run, sys.argv[1:] or COATS):
            print(m, flush=True)
