#!/usr/bin/env python3
"""Recolour one reference dog (the Labrador drawing) into each coat colour, for the coat colour cards.

  .venv/bin/python tools/gen_coats.py [colour-id ...]
  .venv/bin/python tools/gen_coats.py poodle|dachshund|french-bulldog[/colour-id] ...

The second form recolours a breed's own drawing (BREEDS below) and writes to the subfolder of that name.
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
          "outline, body shape, %s, framing, line work and drawing style. Keep the background pure white, "
          "with no shadow and no text. The dog wears no collar.")


# Breeds drawn in their own colours. A colour given as None uses the breed drawing as it is;
# a (description, reference) pair starts from another drawing than the breed's "ref".
SOLID = "solid %s all over, with no white and no other colour anywhere"
DACHS_TAN = "img/dogs/dachshund-standard.png"
BREEDS = {
    "poodle": {
        "name": "Standard Poodle", "ref": "img/dogs/standard-poodle.png", "hair": "dense curly coat and trim",
        "coats": {
            "black": SOLID % "jet black" + ", black nose, curls still visible through soft grey highlights",
            "white": SOLID % "pure white" + ", light grey shading between the curls so the outline stays visible, black nose, dark eyes",
            "brown": SOLID % "dark chocolate brown" + ", brown nose",
            "grey": SOLID % "medium silver-grey" + ", black nose",
            "apricot": SOLID % "apricot, a light golden orange-tan like a dried apricot, paler than the reference, natural dog hair, not pink" + ", black nose",
            "red": SOLID % "deep copper red-brown like an Irish Setter or a chestnut horse, darker than the reference, natural dog hair, not crimson" + ", black nose",
            "cream": SOLID % "pale cream, a warm ivory" + ", black nose",
            "blue": SOLID % "dark slate grey, like faded black hair, an almost neutral charcoal, clearly lighter than black and not navy" + ", black nose",
            "isabella": SOLID % "cafe au lait, a pale milky-coffee greyish beige-brown" + ", brown nose",
            "black-white": "parti-colour black and white: mostly white coat with large clean-edged solid black patches on the back and the base of the tail, black head and ears with a white blaze and white muzzle, white neck, chest, belly and legs",
            "brown-white": "parti-colour brown and white: mostly white coat with large clean-edged solid chocolate brown patches on the back and the base of the tail, brown head and ears with a white blaze and white muzzle, white neck, chest, belly and legs, brown nose",
            "black-tan": "black and tan: solid black with clearly defined rich tan markings as spots above the eyes, on the sides of the muzzle, cheeks, throat, chest, lower legs and under the tail, no white",
            "tricolour": "tricolour: mostly white coat with large clean-edged solid black patches on the back and the base of the tail, black head and ears with a white blaze and rich tan eyebrows and tan cheeks, white neck, chest, belly and legs",
            "brindle": "dark brindle: a muted dark brown coat with soft, blurred, broken blackish streaks through the curls, dark stripes and brown ground about equal, black ears and dark head, natural and subtle, not orange and not like a tiger, no white",
        }},
    "dachshund": {
        "name": "smooth-haired Dachshund", "ref": "img/dogs/dachshund-miniature.png", "hair": "short smooth hair",
        "coats": {
            "red": None,
            "black-tan": (None, DACHS_TAN),
            "brown-tan": ("chocolate and tan: replace all black with rich dark chocolate brown, keep the light tan markings where they are, brown nose, no white", DACHS_TAN),
            "blue-tan": ("slate grey and tan: replace all black with an even mid grey like wet slate or a Blue Great Dane, clearly a grey dog and not a black one, only faintly bluish, keep the tan markings where they are, slate grey nose, no white", DACHS_TAN),
            "isabella": ("isabella and tan: replace all black with a pale greyish beige-brown (lilac fawn), keep pale tan markings where they are, pinkish brown nose, no white", DACHS_TAN),
            "blue-merle": ("black and tan dapple (merle): replace the black body with silvery grey marbled all over with irregular torn-edged black patches, keep the tan markings where they are, black nose, no white", DACHS_TAN),
            "sable": "wild boar (agouti): grizzled greyish brown, every hair banded in dark brown, black and light beige, darkest along the back, light brown on the legs, muzzle and eyebrows, black nose, no white",
            "cream": SOLID % "pale cream" + ", black nose",
            "wheaten": SOLID % "wheaten, a warm golden straw yellow" + ", black nose",
            "brindle": "brindle: a red-brown ground colour with clear narrow black stripes running down the body, neck and legs like a tiger, black nose, no white",
        }},
    "french-bulldog": {
        "name": "French Bulldog", "ref": "img/dogs/french-bulldog.png", "hair": "short smooth hair",
        "coats": {
            "fawn": None,
            "brindle": "dark brindle: a very dark, almost black coat with fine fawn-brown stripes showing through all over the body, head and legs, a small white patch on the chest only, black nose",
            "brindle-white": "brindle pied: mostly pure white body and legs with light grey shading so the outline stays visible, dark brindle ears and dark brindle patches around the eyes, one dark brindle patch over the rump, white blaze and muzzle, black nose",
            "red-white": "fawn pied: mostly pure white body and legs with light grey shading so the outline stays visible, fawn tan ears and fawn patches around the eyes, one fawn patch over the rump, white blaze and muzzle, black nose",
            "cream": SOLID % "pale cream, a warm ivory, without a dark mask" + ", black nose, dark eyes",
            "white": SOLID % "pure white, without a dark mask" + ", light grey shading so the outline stays visible, black nose, dark eyes",
        }},
}
BREED_GENTLE = {"white", "black-white", "brown-white", "tricolour", "brindle-white", "red-white"}


def job(i):
    """(raw png, webp, breed name, reference, description or None, hair, gentle cut-out)"""
    if "/" not in i:
        return (f"{OUT}/{i}.png", f"{OUT}/web/{i}.webp", "Labrador Retriever", REF, COATS[i], "short hair", i in GENTLE)
    breed, colour = i.split("/")
    b = BREEDS[breed]
    coat = b["coats"][colour]
    text, ref = coat if isinstance(coat, tuple) else (coat, b["ref"])
    return (f"{OUT}/{i}.png", f"{OUT}/web/{i}.webp", b["name"], ref, text, b["hair"], colour in BREED_GENTLE)


def run(i):
    raw, web, name, ref, text, hair, gentle = job(i)
    if text is None:
        raw = os.path.join(ROOT, ref)
    elif not os.path.exists(raw):
        with tempfile.NamedTemporaryFile("w", suffix=".txt") as f:
            f.write(PROMPT % (text, hair))
            f.flush()
            r = subprocess.run([sys.executable, os.path.join(ROOT, "tools/gen_dog.py"), name, "--out",
                                os.path.relpath(os.path.dirname(raw), ROOT), "--slug", os.path.basename(raw)[:-4],
                                "--prompt-file", f.name, "--ref", ref], cwd=ROOT, capture_output=True, text=True)
        if r.returncode:
            return i + ": " + r.stderr.strip()[-200:]
    src = Image.open(raw)
    im = cutout_gentle(src, []) if gentle else cutout(src)
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
    im.thumbnail((480, 480), Image.LANCZOS)
    im.save(web, "WEBP", quality=86, method=6)
    return i + " ok"


if __name__ == "__main__":
    ids = []
    for a in sys.argv[1:] or COATS:
        ids += [f"{a}/{c}" for c in BREEDS[a]["coats"]] if a in BREEDS else [a]
    for d in ["", *BREEDS]:
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
        os.makedirs(os.path.join(OUT, "web", d), exist_ok=True)
    with ThreadPoolExecutor(6) as ex:
        for m in ex.map(run, ids):
            print(m, flush=True)
