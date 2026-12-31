#!/usr/bin/env python3
"""Recolour one reference dog (the Labrador drawing) into each coat colour, for the coat colour cards.

  .venv/bin/python tools/gen_coats.py [colour-id ...]
  .venv/bin/python tools/gen_coats.py <breed>[/colour-id] ...   e.g. poodle, beagle/blue-white

The second form recolours a breed's own drawing (BREEDS below) and writes to the subfolder of that name.
Writes img/coats/<id>.png (raw, not in git, kept if it exists) and img/coats/web/<id>.webp.
Uses Replicate through gen_dog.py, about $0.03 per image. The ids are those in tools/site/coats.js.
"""
import os, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from scipy import ndimage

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
# The rest of the AKC top 70 (2025); the Miniature American Shepherd shares the Australian Shepherd's drawings. The key is the breed id, and "ref" is img/dogs/<id>.png.
SMOOTH, FEATHERED = "short smooth hair", "long feathered coat"
TAN = "markings exactly where the tan markings are now"
AUSSIE = ("a plain tricolour Australian Shepherd that is NOT merle: the whole back, sides, rump, ears and top of the head are one "
          "plain even %s, like the coat of a Bernese Mountain Dog, painted over so that no dark blotches, spots or mottling "
          "remain. The tan markings, white collar of fur, white chest and white paws stay as they are")
PLACE = "Keep all white areas exactly where they are now"
for _id, _name, _hair, _coats in [
    ("labrador-retriever", "Labrador Retriever", SMOOTH, {
        "black": SOLID % "glossy black" + ", black nose",
        "gold": None,
        "brown": SOLID % "chocolate brown" + ", brown nose"}),
    ("golden-retriever", "Golden Retriever", FEATHERED, {
        "gold": None,
        "cream": SOLID % "pale cream, clearly shaded so the outline stays visible" + ", black nose"}),
    ("german-shepherd-dog", "German Shepherd Dog", "dense medium-length coat", {
        "black-tan": None,
        "sable": "sable (wolf grey): grey-tan with black-tipped hairs grizzled over the whole back, sides, neck and tail, no solid black saddle, tan legs, dark muzzle, black nose",
        "black": SOLID % "black" + ", black nose",
        "black-silver": "black and silver: the same black saddle, black mask and black tail as now, but every tan area becomes pale silver-grey, no tan or brown anywhere",
        "blue": "blue: the same pattern as now, but every black area (saddle, mask, tail) becomes a medium slate grey, clearly lighter than black, and the tan areas become pale muted tan, slate grey nose",
        "brown": "liver: the same pattern as now, but every black area (saddle, mask, tail) becomes chocolate brown, no black anywhere, tan areas stay light tan, brown nose"}),
    ("beagle", "Beagle", SMOOTH, {
        "tricolour": None,
        "red-white": "red and white: the black saddle and every other black or tan area becomes one even golden tan-brown like a ginger biscuit, natural dog hair, not pink, no black in the coat. " + PLACE,
        "brown-white": "brown and white: every black and tan area becomes chocolate brown, no black, brown nose. " + PLACE,
        "black-white": "black and white: every black and every tan area becomes solid black, no tan or brown anywhere, black head and ears. " + PLACE,
        "blue-white": "blue, tan and white: the black saddle becomes a diluted medium slate grey, clearly lighter than black, tan areas stay tan. " + PLACE,
        "white": SOLID % "pure white" + ", light grey shading so the outline stays visible, black nose, dark eyes"}),
    ("rottweiler", "Rottweiler", SMOOTH, {"black-tan": None}),
    ("german-shorthaired-pointer", "German Shorthaired Pointer", SMOOTH, {
        "brown": SOLID % "liver brown" + ", brown nose",
        "roan": "liver roan: solid liver brown head and ears, the whole body, neck, legs and tail a dense even mix of brown and white hairs that looks greyish brown all over, with one or two solid liver patches on the back, no clear white areas, brown nose",
        "brown-white": None,
        "black": "one plain uniform glossy neutral black all over like a black Labrador, no blue tint; remove every spot, patch and fleck completely, soft grey highlights on the muscles, no white, black nose",
        "black-white": "black and white: every brown area and every brown spot becomes solid black, black head, black nose. " + PLACE}),
    ("bulldog-english", "English Bulldog", SMOOTH, {
        "red": "solid rich red-brown all over including the chest, legs and paws, with no white, a slightly darker muzzle, black nose",
        "fawn": "solid light fawn tan all over including the chest, legs and paws, with no white, a slightly darker muzzle, black nose",
        "white": SOLID % "pure white" + ", light grey shading so the outline and wrinkles stay visible, black nose, dark eyes",
        "brindle": "brindle: brown ground colour with dense soft narrow blackish stripes over the body, head and legs, natural and subtle, no white, black nose",
        "red-white": None,
        "brindle-white": "brindle and white: every red-brown area becomes dark brindle, brown with dense soft narrow blackish stripes. " + PLACE}),
    ("cane-corso", "Cane Corso", SMOOTH, {
        "black": SOLID % "glossy black" + ", no stripes, black nose",
        "grey": SOLID % "medium slate grey" + ", no stripes, grey nose",
        "fawn": "solid light fawn tan all over with a black mask on the muzzle not reaching above the eyes, no stripes, black nose",
        "red": "solid deep red-brown fawn like a fox-red stag all over with a black mask on the muzzle not reaching above the eyes, no stripes, black nose",
        "brindle": None}),
    ("yorkshire-terrier", "Yorkshire Terrier", "long silky coat", {
        "blue-tan": None,
        "black-tan": "black and tan: the steel blue hair on the back, sides and tail becomes glossy black, the head, chest and legs stay rich golden tan"}),
    ("cavalier-king-charles-spaniel", "Cavalier King Charles Spaniel", FEATHERED, {
        "red-white": None,
        "tricolour": "tricolour: every chestnut patch becomes solid black, with small tan spots above the eyes, tan on the cheeks and inside the ears. " + PLACE,
        "red": "ruby: solid rich chestnut red all over including the face, chest, legs and tail, with no white anywhere, black nose",
        "black-tan": "black and tan: solid black all over with rich tan spots above the eyes, on the cheeks, muzzle sides, chest, lower legs and under the tail, with no white anywhere, black nose"}),
    ("australian-shepherd", "Australian Shepherd", FEATHERED, {
        "blue-merle": None,
        "red-merle": "red merle: the grey becomes pale beige-cream and every black patch becomes liver red-brown, no black or grey anywhere, brown nose. Keep the tan and white markings exactly where they are now",
        # From a first pass (the drawing above in black, kept as a raw file), as the merle spots show through in one step.
        # "red" in turn starts from the finished black dog.
        "black": (AUSSIE % "deep black", "img/coats/australian-shepherd/first-pass.png"),
        "red": (AUSSIE % "liver red-brown" + ", with no black or grey anywhere and a brown nose", "img/coats/australian-shepherd/black.png")}),
    ("doberman-pinscher", "Doberman Pinscher", SMOOTH, {
        "black-tan": None,
        "brown-tan": "replace all black with rich dark chocolate brown, warm rusty orange-tan " + TAN + ", like on the reference, brown nose, no white",
        "blue-tan": "replace all black with an even mid slate grey like a Weimaraner but cooler, clearly a grey dog and not a black one, rust " + TAN + ", grey nose, no white",
        "isabella": "replace all black with a pale greyish beige-brown (fawn), light rust " + TAN + ", pinkish brown nose, no white"}),
    ("pembroke-welsh-corgi", "Pembroke Welsh Corgi", "dense medium-length coat", {
        "red-white": None,
        "sable-white": "sable with white: red-gold with many black-tipped hairs forming a dark overlay along the back, neck, sides and tail, and a dark widow's peak on the forehead. " + PLACE,
        "fawn": "fawn with white: every red area becomes a pale sandy fawn, clearly lighter and less orange than now. " + PLACE,
        "black-tan": "black and tan with white: solid black over the back, sides, neck, top of the head and tail, rich tan on the cheeks, eyebrows, ears and upper legs between the black and the white. " + PLACE}),
    ("miniature-schnauzer", "Miniature Schnauzer", "wiry coat, beard and leg furnishings", {
        "pepper-salt": None,
        "black-silver": "black and silver: solid black body, neck, ears and tail, with silver-white eyebrows, beard, chest patch, lower legs and belly",
        "black": SOLID % "black, including beard, eyebrows and legs" + ", black nose",
        "white": SOLID % "pure white" + ", light grey shading so the outline and hair stay visible, black nose, dark eyes"}),
    ("boxer", "Boxer", SMOOTH, {
        "fawn": None,
        "brindle": "brindle: the fawn ground colour with clear narrow soft-edged black stripes running down the ribs, neck and legs, natural and not like a tiger. Keep the black mask and the white markings exactly where they are now"}),
    ("pomeranian", "Pomeranian", "long fluffy double coat", {
        "gold": None,
        "red": SOLID % "deep copper red-brown like a chestnut horse, darker and browner than now, natural dog hair, not crimson" + ", black nose",
        "cream": SOLID % "pale cream" + ", black nose",
        "sable": "orange sable: a golden orange coat with many black-tipped hairs forming a dark overlay over the back, ruff and tail, dark muzzle, clear lighter legs, black nose",
        "black": SOLID % "black" + ", black nose",
        "brown": SOLID % "chocolate brown" + ", brown nose",
        "white": SOLID % "pure white" + ", light grey shading so the outline and hair stay visible, black nose, dark eyes",
        "blue": SOLID % "medium slate grey, clearly lighter than black, not navy" + ", grey nose",
        "wolf-grey": "wolf sable: an even silver-grey coat, finely and softly grizzled with black hair tips over the whole back, sides and ruff, no bands and no hard-edged patches, paler silver legs and tail, dark muzzle and ears, no orange, black nose",
        "black-tan": "black and tan: solid black with clearly defined rich tan spots above the eyes, on the muzzle sides, cheeks, chest, lower legs and under the tail, no white",
        "tricolour": "parti-colour: mostly white coat with large solid black patches over the back and the head, tan spots above the eyes and tan cheeks, white blaze, ruff, chest, belly and legs",
        "blue-merle": "blue merle with tan: silvery grey marbled with irregular torn-edged black patches over the body and head, tan spots above the eyes, on the cheeks and lower legs, no orange body, black nose"}),
    ("bernese-mountain-dog", "Bernese Mountain Dog", FEATHERED, {"tricolour": None}),
    ("shih-tzu", "Shih Tzu", "long silky coat and topknot", {
        "gold": SOLID % "warm light golden tan" + ", black nose",
        "black-white": "black and white: every golden area becomes solid black, black ears and eye patches with a white blaze, no gold or brown anywhere. " + PLACE,
        "red-white": None,
        "brown-white": "brown and white: every golden area becomes dark chocolate liver brown, brown ears and eye patches with a white blaze, brown nose. " + PLACE,
        "blue-white": "blue and white: every golden area becomes a medium slate grey, clearly a neutral grey and not navy, grey ears and eye patches with a white blaze, no gold anywhere. " + PLACE,
        "brindle-white": "brindle and white: every golden area becomes dark brindle, brown hair streaked with soft irregular black strands, dark ears and eye patches with a white blaze. " + PLACE,
        "grey": SOLID % "light silver-grey" + ", darker grey ears, black nose",
        "black": SOLID % "black" + ", soft grey highlights so the long strands stay visible, black nose",
        "brown": SOLID % "chocolate liver brown" + ", brown nose"}),
    ("great-dane", "Great Dane", SMOOTH, {
        "fawn": None,
        "brindle": "brindle: golden fawn ground colour with clear narrow black stripes following the ribs, neck and legs, natural and irregular. Keep the black mask and dark ears",
        "harlequin": "harlequin: pure white with irregular torn-edged solid black patches of different sizes spread over the whole body and head, mostly white neck, no grey and no fawn, no mask, light grey shading so the outline stays visible",
        "black": SOLID % "glossy black" + ", black nose",
        "blue": SOLID % "steel grey, a clear mid slate grey, not navy" + ", no mask, grey nose",
        "blue-merle": "merle: light to mid grey ground colour with irregular torn-edged solid black patches spread over the whole body, head and legs, a small white patch on the chest, no fawn or tan anywhere, no mask, black nose",
        "black-white": "mantle, like a Boston Terrier: a solid black blanket over the back, sides and thighs, black skull and ears with a white blaze and white muzzle, the short hair on the front half of the neck is white and runs smoothly into the white chest with no line across the neck, white belly, forelegs, hind feet and tail tip, no fawn anywhere"}),
    ("boston-terrier", "Boston Terrier", SMOOTH, {
        "brindle-white": "brindle and white: every black area becomes dark brindle, blackish brown with fine clearly visible fawn-brown stripes. " + PLACE,
        "black-white": None,
        "brown-white": "seal and white: every black area becomes a very dark seal brown, almost black with a clear warm reddish-brown cast. " + PLACE}),
    ("chihuahua", "smooth-coat Chihuahua", SMOOTH, {
        "fawn": None,
        "cream": SOLID % "pale cream" + ", black nose, dark eyes",
        "black": SOLID % "black" + ", black nose",
        "brown": SOLID % "chocolate brown" + ", brown nose",
        "red": SOLID % "deep copper red-brown, natural dog hair, not crimson" + ", black nose",
        "black-tan": "black and tan: solid black with clearly defined tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and underside of the tail, no white",
        "brown-tan": "chocolate and tan: solid chocolate brown with clearly defined light tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and underside of the tail, brown nose, no white",
        "blue-tan": "blue and tan: solid medium slate grey, a neutral grey clearly lighter than black and not navy, with clearly defined tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and underside of the tail, grey nose, no white",
        "red-white": "red and white: large clean-edged copper red patches over the back and on the head and ears, white blaze and muzzle, white neck, chest, belly, legs and tail tip",
        "tricolour": "tricolour: large clean-edged black patches over the back and on the head and ears, small tan spots above the eyes and tan cheeks, white blaze and muzzle, white neck, chest, belly, legs and tail tip"}),
    ("havanese", "Havanese", "long wavy coat", {
        "white": SOLID % "pure white" + ", light grey shading so the outline and waves stay visible, black nose, dark eyes",
        "cream": SOLID % "pale cream" + ", black nose",
        "fawn": SOLID % "light fawn, a soft beige-tan" + ", black nose",
        "gold": SOLID % "rich warm golden, clearly stronger than beige" + ", black nose",
        "red": SOLID % "deep copper red-brown, natural dog hair, not crimson" + ", black nose",
        "brown": SOLID % "chocolate brown" + ", brown nose",
        "black": SOLID % "black" + ", soft grey highlights so the waves stay visible, black nose",
        "black-tan": "black and tan: solid black with tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and under the tail, no white",
        "sable": "sable: golden tan coat with black-tipped hairs forming a soft dark overlay over the back, sides, ears and tail, clear golden legs and face, no white, black nose",
        "brindle": "brindle: brown coat with soft irregular blackish streaks through the waves of the whole body, darker ears, natural and subtle, not like a tiger, no white, black nose",
        "black-silver": "black and silver: solid black with silver-grey eyebrows, muzzle, cheeks, chest patch, lower legs and under the tail, no tan or brown"}),
    ("border-collie", "Border Collie", FEATHERED, {
        "black-white": "black and white: every tan area becomes black where it touches black and white on the face and lower legs, so no tan or brown is left anywhere, black tail with a white tip. " + PLACE,
        "brown-white": "chocolate and white: every black area becomes chocolate red-brown and every tan area becomes white or chocolate, no black or tan anywhere, brown nose. " + PLACE,
        "tricolour": None,
        "blue-merle": "blue merle and white: every black area becomes silvery grey marbled with irregular torn-edged black patches, tan areas stay tan. " + PLACE,
        "red-merle": "red merle and white: every black area becomes pale beige marbled with irregular torn-edged liver red-brown patches, no black or grey anywhere, tan areas stay tan, brown nose. " + PLACE,
        "sable": "sable and white: every black and tan area becomes one even golden red-brown like a Rough Collie, with only a light scatter of fine dark hair tips on the back and tail, no black patch or saddle. " + PLACE,
        "blue-white": "blue and white, only two colours: the black back, sides, tail, ears and head become an even medium slate grey, a neutral grey clearly lighter than black and not navy; all tan on the face becomes grey, all tan on the legs becomes white, so all four lower legs and paws are pure white and no tan, orange or brown is left anywhere, grey nose",
        "isabella": "lilac and white: every black area becomes an even pale greyish beige-brown like a Weimaraner, every tan area becomes the same colour or white, no black, pinkish brown nose. " + PLACE,
        "gold": "gold and white: every black and tan area becomes an even light creamy gold, the pale coat of a light Golden Retriever, soft wheat-beige, neither orange nor bright yellow, no black in the coat. " + PLACE}),
    ("english-springer-spaniel", "English Springer Spaniel", FEATHERED, {
        "brown-white": None,
        "black-white": "black and white: every brown area and every brown fleck becomes solid black, no brown anywhere, black nose. " + PLACE,
        "tricolour": "tricolour: every brown area and fleck becomes solid black, with rich tan spots above the eyes, tan cheeks and tan under the tail, black nose. " + PLACE}),
    ("shetland-sheepdog", "Shetland Sheepdog", FEATHERED, {
        "sable-white": None,
        "tricolour": "tricolour: every golden area becomes solid deep black over the back, sides, neck, ears and top of the head, with rich tan spots above the eyes, tan cheeks and tan on the legs between black and white. " + PLACE,
        "blue-merle": "blue merle: every golden area becomes silvery blue-grey marbled with irregular torn-edged black patches, tan spots above the eyes, tan cheeks and tan on the legs. " + PLACE,
        "black-white": "black and white: every golden area becomes solid deep black, no tan or brown anywhere. " + PLACE,
        "black-tan": "black and tan: solid deep black over the whole body, neck, ears and top of the head, rich tan spots above the eyes, tan muzzle sides, cheeks, chest, legs and under the tail, no white anywhere"}),
    ("siberian-husky", "Siberian Husky", "dense medium-length double coat", {
        "grey-white": None,
        "black-white": "black and white: every grey area becomes solid black over the back, sides, neck, outer tail, ears and cap on the head, white face mask, chest, belly and legs",
        "red-white": "red and white: every grey area becomes warm copper red over the back, sides, neck, outer tail, ears and cap on the head, white face mask, chest, belly and legs, brown nose, no grey",
        "sable-white": "sable and white: every grey area becomes reddish tan with black-tipped hairs over the back, sides, neck, outer tail, ears and cap on the head, white face mask, chest, belly and legs, black nose, no grey",
        "brown-white": "brown and white: every grey area becomes dark chocolate brown over the back, sides, neck, outer tail, ears and cap on the head, white face mask, chest, belly and legs, brown nose, no grey",
        "wolf-grey": "agouti and white like a wolf: grizzled dark grey-brown with banded black and tan hairs over the back, sides, neck, tail and most of the head, small off-white areas on the muzzle, belly and lower legs, black nose",
        "black": SOLID % "black" + ", black nose",
        "white": SOLID % "pure white" + ", light grey shading so the outline stays visible, black nose"}),
    ("brittany", "Brittany", "short slightly wavy hair, but without the white sticker border around the dog", {
        "red-white": "orange and white: the colours and patches stay exactly as they are",
        "brown-white": "liver and white: every orange area and fleck becomes dark liver brown, brown nose. " + PLACE,
        "black-white": "black and white: every orange area and fleck becomes solid black, no orange or tan anywhere, black nose. " + PLACE,
        "tricolour": "tricolour: every orange area on the body, ears and top of the head becomes dark liver brown, with small orange-tan spots above the eyes, orange-tan cheeks and orange-tan under the tail. " + PLACE,
        "roan": "orange roan: orange head and ears and one or two orange patches on the back, every white area becomes a dense even mix of white and orange hairs with many fine flecks"}),
    ("belgian-malinois", "Belgian Malinois", "short dense coat", {
        "fawn": None,
        "sable": "mahogany with black overlay: dark warm brown like polished walnut wood, natural dog hair, not red and not crimson, with many black-tipped hairs over the whole back, neck, sides and tail, black mask and black ears, black nose"}),
    ("american-cocker-spaniel", "American Cocker Spaniel", FEATHERED, {
        "cream": SOLID % "buff, a pale warm creamy beige" + ", black nose",
        "brown-white": "brown and white: every buff area becomes chocolate brown, brown nose. " + PLACE,
        "red-white": None,
        "black": SOLID % "black" + ", black nose",
        "brown": SOLID % "chocolate brown" + ", brown nose",
        "red": SOLID % "deep copper red-brown, natural dog hair, not crimson" + ", black nose",
        "black-tan": "black and tan: solid black with clearly defined rich tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and under the tail, no white and no spots or flecks",
        "brown-tan": "brown and tan: solid chocolate brown with clearly defined light tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and under the tail, brown nose, no white and no spots or flecks",
        "black-white": "black and white: every coloured area becomes solid black, no brown or tan anywhere, black nose. " + PLACE,
        "tricolour": "tricolour: every coloured area becomes solid black, with rich tan spots above the eyes, tan cheeks and tan under the tail. " + PLACE,
        "roan": "blue roan: solid black head and ears, the body and legs a dense even mix of black and white hairs that looks grey, with a few black patches, no buff or tan"}),
    ("basset-hound", "Basset Hound", SMOOTH, {
        "tricolour": None,
        "red-white": "red and white: the black saddle, the black on the neck and tail and every tan area become one even warm red-tan, no black in the coat. " + PLACE,
        "black-white": "black and white: every tan area becomes solid black, black head and ears, no tan or brown anywhere. " + PLACE,
        "brown-white": "brown and white: every black and tan area becomes chocolate brown, no black, brown nose. " + PLACE}),
    ("english-cocker-spaniel", "English Cocker Spaniel", FEATHERED, {
        "gold": SOLID % "warm light golden, no spots or flecks" + ", black nose",
        "brown-white": None,
        "red-white": "orange and white: every brown area and fleck becomes light orange-tan, natural dog hair, black nose. " + PLACE,
        "black": SOLID % "black" + ", black nose",
        "brown": SOLID % "chocolate brown" + ", brown nose",
        "red": SOLID % "deep copper red-brown, natural dog hair, not crimson" + ", black nose",
        "black-tan": "black and tan: solid black with clearly defined rich tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and under the tail, no white and no spots or flecks",
        "brown-tan": "brown and tan: solid chocolate brown with clearly defined light tan spots above the eyes, tan muzzle sides, cheeks, chest patch, lower legs and under the tail, brown nose, no white and no spots or flecks",
        "black-white": "black and white: every coloured area becomes solid black, no brown or tan anywhere, black nose. " + PLACE,
        "tricolour": "tricolour: every coloured area becomes solid black, with rich tan spots above the eyes, tan cheeks and tan under the tail. " + PLACE,
        "roan": "blue roan: solid black head and ears, the whole body and legs a dense even mix of black and white hairs that looks blue-grey, with one or two black patches on the back, no brown, black nose"}),
    ("vizsla", "Vizsla", SMOOTH, {"gold": None}),
    ("maltese", "Maltese", "long silky coat", {"white": None}),
    ("pug", "Pug", SMOOTH, {
        "fawn": None,
        "black": SOLID % "black" + ", soft grey highlights so the wrinkles stay visible, black nose"}),
    ("rough-collie", "Rough Collie", "long thick coat", {
        "sable-white": None,
        "tricolour": "tricolour: every golden brown area becomes solid deep black over the back, sides, neck, ears and top of the head, with rich tan spots above the eyes, tan cheeks and tan on the legs between black and white. " + PLACE,
        "blue-merle": "blue merle: every golden brown area becomes silvery grey marbled with irregular torn-edged black patches, tan spots above the eyes, tan cheeks and tan on the legs, no gold on the body. " + PLACE,
        "white": "white with a coloured head: the whole body, neck, legs and tail pure white with light grey shading so the outline stays visible, only the head and ears stay golden sable with a white blaze"}),
    ("smooth-collie", "Smooth Collie", SMOOTH, {
        "sable-white": "sable and white: every black, grey and tan area becomes golden brown with a light scatter of dark hair tips, no black patches. " + PLACE,
        "tricolour": None,
        "blue-merle": "blue merle: every black area becomes silvery grey marbled with irregular torn-edged black patches, tan areas stay tan. " + PLACE,
        "white": "white with a coloured head: the whole body, neck, legs and tail pure white with light grey shading so the outline stays visible, only the head and ears golden sable with a white blaze"}),
    ("mastiff-english", "English Mastiff", SMOOTH, {
        "fawn": None,
        "apricot": "apricot: every fawn area becomes a warm light orange-tan like a dried apricot, clearly warmer than now, natural dog hair, not pink. Keep the black mask and ears",
        "brindle": "brindle: brown fawn ground colour with dense clear narrow black stripes following the ribs, neck and legs, natural and irregular. Keep the black mask and ears"}),
    ("rhodesian-ridgeback", "Rhodesian Ridgeback", "short smooth hair, ridge on the back", {
        "wheaten": SOLID % "light wheaten, a pale golden straw colour, clearly lighter than now" + ", black nose",
        "red": None}),
    ("papillon", "Papillon", "long silky coat and ear fringes", {
        "black-white": "black and white: every brown area becomes solid black, black ears and black around the eyes with a white blaze, no brown or tan anywhere. " + PLACE,
        "tricolour": "tricolour: every brown area becomes solid black, black ears, with rich tan spots above the eyes, tan cheeks and tan inside the ears, white blaze. " + PLACE,
        "red-white": None,
        "sable-white": "sable and white: every brown area becomes golden brown clearly overlaid with black-tipped hairs, dark ear fringes. " + PLACE}),
    ("portuguese-water-dog", "Portuguese Water Dog", "wavy coat", {
        "black": None,
        "brown": SOLID % "chocolate brown" + ", brown nose",
        "white": SOLID % "pure white" + ", light grey shading so the outline and waves stay visible, black nose, dark eyes",
        "black-white": "black and white: black with a clean white muzzle and blaze, white chest and front of the neck, white lower legs and white tail tip, black nose",
        "brown-white": "brown and white: chocolate brown with a clean white muzzle and blaze, white chest and front of the neck, white lower legs and white tail tip, brown nose"}),
    ("shiba-inu", "Shiba Inu", "short dense double coat", {
        "red": None,
        "black-tan": "black and tan: solid black over the back, sides, neck, outer tail, ears and top of the head, rusty tan spots above the eyes and tan between the black and the pale areas on cheeks and legs, off-white cheeks, front of the chest, belly and inner legs, the neck and shoulder plain black without any white bar or stripe",
        # The drawing in use is a half-and-half blend of this and a too dark one: the model drew it plain red.
        "sable": "red sesame like a sable German Shepherd: the coat stays clearly orange-red underneath, and over the back, sides, neck, outer tail and top of the head it is evenly peppered with many visible black hair tips, legs and cheeks stay orange-red, no solid black or brown patches. " + PLACE,
        "cream": "cream: every red area becomes a very pale even cream, shaded so the outline stays visible, black nose. " + PLACE}),
    ("west-highland-white-terrier", "West Highland White Terrier", "rough coat", {"white": None}),
    ("newfoundland", "Newfoundland", "long thick coat", {
        "black": None,
        "brown": SOLID % "dark chocolate brown" + ", brown nose",
        "black-white": "Landseer: mostly white coat with a black head with a narrow white blaze, a large black saddle patch on the back and a black patch on the rump and tail base, white neck, chest, belly, legs and tail",
        "grey": SOLID % "medium slate grey, a neutral grey clearly lighter than black and not navy" + ", grey nose"}),
    ("australian-cattle-dog", "Australian Cattle Dog", "short dense coat", {
        "roan": None,
        "roan-2": "red speckle: every blue-grey and black area becomes an even fine speckle of red-brown and white hairs, with solid red-brown ears, eye patches and a red-brown patch at the base of the tail, no black or grey anywhere, tan areas become the same red-brown, black nose"}),
    ("whippet", "Whippet", SMOOTH, {
        "fawn": SOLID % "light fawn tan" + ", black nose",
        "red": SOLID % "deep copper red-brown, natural dog hair, not crimson" + ", black nose",
        "black": SOLID % "glossy black" + ", black nose",
        "blue": SOLID % "medium slate grey, a neutral grey clearly lighter than black and not navy" + ", grey nose",
        "cream": SOLID % "pale cream" + ", black nose",
        "white": SOLID % "pure white" + ", light grey shading so the outline stays visible, black nose, dark eyes",
        "brindle": "brindle: brown ground colour with dense clear narrow black stripes following the ribs, neck and thighs, natural and irregular, no white, black nose",
        "red-white": "red and white: every fawn area becomes copper red-brown, natural dog hair. " + PLACE,
        "black-white": "black and white: every fawn area becomes solid black, no tan or brown anywhere. " + PLACE,
        "brindle-white": "brindle and white: every fawn area becomes brown brindle with dense clear narrow black stripes. " + PLACE,
        "blue-white": "blue and white: every fawn area becomes a medium slate grey, a neutral grey and not navy, no tan or brown anywhere, grey nose. " + PLACE}),
    ("bichon-frise", "Bichon Frise", "dense curly coat", {
        "white": SOLID % "pure white, also on the ears" + ", light grey shading so the outline and curls stay visible, black nose, dark eyes",
        "cream": "white with clear light apricot-cream shading on the ears, along the back and on the tail, black nose, dark eyes"}),
    ("dalmatian", "Dalmatian", SMOOTH, {
        "spotted": None,
        "spotted-2": "white with liver spots: every black spot becomes chocolate liver brown, no black anywhere, brown nose, all spots stay in place"}),
    ("wirehaired-pointing-griffon", "Wirehaired Pointing Griffon", "wiry coat, beard and eyebrows", {
        "grey": None,
        "brown": SOLID % "chocolate liver brown" + ", brown nose",
        "roan": "liver roan: solid liver brown head and ears, the body and legs a dense even mix of brown and white hairs that looks reddish brown, one or two solid liver patches, brown nose",
        "brown-white": "white and brown: mostly clean white body, neck and legs with two or three large clean-edged liver brown patches, liver brown head and ears with a white blaze, brown nose",
        "red-white": "white and orange: mostly clean white body, neck and legs with two or three large clean-edged light orange-tan patches, orange-tan head and ears with a white blaze, brown nose"}),
    ("giant-schnauzer", "Giant Schnauzer", "wiry coat, beard and leg furnishings", {
        "black": None,
        "pepper-salt": "pepper and salt: an even fine grizzled mix of black and white hairs that looks mid steel grey over the whole body, darker face mask, paler silver eyebrows, beard, chest and legs, no solid black areas",
        "black-silver": "black and silver: solid black body, neck, ears and tail, with silver-white eyebrows, beard, chest patch, lower legs and belly"}),
    ("italian-greyhound", "Italian Greyhound", SMOOTH, {
        "grey": SOLID % "medium slate grey, a neutral grey clearly lighter than black and not navy" + ", grey nose",
        "black": SOLID % "glossy black" + ", black nose",
        "isabella": SOLID % "isabella, a pale greyish beige" + ", greyish nose",
        "red": SOLID % "deep copper red-brown, natural dog hair, not crimson" + ", black nose",
        "cream": SOLID % "pale cream, also the whole tail to its tip" + ", black nose",
        "fawn": None,
        "sable": "sable: a warm fawn coat with many black-tipped hairs forming a soft dark overlay over the back, sides, neck and top of the tail, clear fawn legs, black nose",
        "red-white": "red and white: large clean-edged copper red patches over the back and on the head, white blaze, neck, chest, belly, legs and tail tip, black nose"}),
    ("weimaraner", "Weimaraner", SMOOTH, {"grey": None}),
    ("samoyed", "Samoyed", "long fluffy double coat", {
        "white": SOLID % "pure snow white" + ", light grey shading so the outline and hair stay visible, black nose, dark eyes",
        "cream": "white with clear biscuit (light beige-gold) shading on the ears, head, along the back and on the tail, black nose, dark eyes"}),
    ("chesapeake-bay-retriever", "Chesapeake Bay Retriever", "short wavy coat", {
        "brown": SOLID % "medium to dark chocolate brown" + ", brown nose",
        "red": SOLID % "sedge, a clearly reddish copper brown, natural dog hair" + ", brown nose",
        "wheaten": SOLID % "deadgrass, a pale dull straw-tan like dry reeds" + ", brown nose"}),
    ("scottish-terrier", "Scottish Terrier", "wiry coat, beard and skirt", {
        "black": SOLID % "black" + ", soft grey highlights so the wiry hair stays visible, black nose",
        "brindle": None,
        "wheaten": SOLID % "wheaten, a pale golden straw colour" + ", black nose"}),
    ("german-wirehaired-pointer", "German Wirehaired Pointer", "wiry coat, beard and eyebrows", {
        "roan": None,
        # From the brown and white dog (draw that one first): the many flecks of the breed drawing show through.
        "brown": ("one plain uniform dark liver brown all over like a chocolate Labrador; paint over every spot, fleck, patch and "
                  "mottling on the body and legs completely, no white, brown nose", "img/coats/german-wirehaired-pointer/brown-white.png"),
        "brown-white": "liver and white: clean pure white body, neck and legs with only a few small brown flecks, solid liver brown head and ears, and the two large solid liver patches on the back, brown nose"}),
    ("bloodhound", "Bloodhound", SMOOTH, {
        "black-tan": None,
        "brown-tan": "liver and tan: every black area becomes dark liver brown, no black anywhere, tan areas stay tan, brown nose",
        "red": SOLID % "tawny red-tan" + ", no dark saddle, slightly darker ears, black nose"}),
    ("russell-terrier", "Russell Terrier", SMOOTH, {
        "red-white": None,
        "black-white": "white and black: every tan area becomes solid black, no tan or brown anywhere. " + PLACE,
        "tricolour": "tricolour: white body, a black patch around the eye and on the ear edged with rich tan on the cheek and eyebrow, and a black patch at the base of the tail. " + PLACE}),
    ("staffordshire-bull-terrier", "Staffordshire Bull Terrier", "short smooth hair, but without the white sticker border around the dog", {
        "red": SOLID % "deep copper red-brown, natural dog hair, not crimson" + ", black nose",
        "fawn": SOLID % "light fawn tan, with no stripes" + ", black nose",
        "black": SOLID % "glossy black" + ", black nose",
        "blue": SOLID % "medium slate grey, a neutral grey clearly lighter than black and not navy" + ", grey nose",
        "white": SOLID % "pure white" + ", light grey shading so the outline stays visible, black nose, dark eyes",
        "brindle": "brindle: brown ground colour with dense clear narrow black stripes following the ribs, neck and legs, natural and irregular, no white, black nose",
        "black-white": "black and white: solid black over the back, sides, tail, ears and head, with a white blaze, muzzle, neck, chest, belly and lower legs",
        "red-white": "red and white: copper red-brown over the back, sides, tail, ears and head, with a white blaze, muzzle, neck, chest, belly and lower legs, black nose",
        "blue-white": "blue and white: medium neutral slate grey over the back, sides, tail, ears and head, with a white blaze, muzzle, neck, chest, belly and lower legs, grey nose",
        "brindle-white": "brindle and white: brown brindle with clear narrow black stripes over the back, sides, tail, ears and head, with a white blaze, muzzle, neck, chest, belly and lower legs, black nose"}),
    ("akita-american", "American Akita", "dense double coat", {
        "red": "even natural ginger red-brown like a red fox, not bright orange, over the back, sides, neck, outer tail and head, with no black overlay on the body, a black mask on the muzzle, white chest, belly and lower legs, black nose",
        "fawn": None,
        "white": SOLID % "pure white" + ", light grey shading so the outline stays visible, no mask, black nose, dark eyes",
        "brown": "even chocolate brown over the back, sides, neck, outer tail and head, white chest and paws, brown nose, no black",
        "brindle": "brindle: dark brown ground colour with dense irregular black stripes over the back, sides, neck, legs, outer tail and head, black mask, white chest and paws, black nose",
        "black": "solid black over the back, sides, neck, legs, outer tail and head, white chest patch and paws, no red or brown, black nose",
        "black-white": "pinto: pure white body, neck and legs with large clean-edged solid black patches on the back and the base of the tail, a black head with a white blaze, black nose"}),
    ("akita-inu-japanese", "Japanese Akita", "dense double coat", {
        "red": None,
        "sable": "sesame: an orange-red coat clearly and evenly peppered with black hair tips over the back, sides, neck and outer tail, no solid black patches, no black mask. " + PLACE,
        "brindle": "brindle: every red area becomes greyish brown with dense irregular soft black stripes, no black mask. " + PLACE,
        "white": SOLID % "pure white" + ", light grey shading so the outline stays visible, black nose, dark eyes"}),
    ("saint-bernard", "Saint Bernard", "dense medium-length coat", {
        "red-white": "white and red: every red-brown area becomes a lighter reddish tan, the natural hair colour of a red Golden Retriever, not bright orange, dark face mask and ears stay. " + PLACE,
        "brown-white": None,
        "brindle-white": "white and brindle: every red-brown area becomes brown brindle with irregular dark stripes, dark face mask and ears stay. " + PLACE}),
    ("boykin-spaniel", "Boykin Spaniel", FEATHERED, {"brown": None}),
    ("cardigan-welsh-corgi", "Cardigan Welsh Corgi", "dense medium-length coat", {
        "blue-merle": "blue merle: every black area becomes silvery grey marbled with irregular torn-edged black patches, tan points stay tan. " + PLACE,
        "brindle-white": "brindle and white: every black and tan area becomes brown brindle with dense irregular black stripes. " + PLACE,
        "red-white": "red and white: every black and tan area becomes one even golden red, no black in the coat, black nose. " + PLACE,
        "sable-white": "sable and white: every black and tan area becomes golden red clearly overlaid with black-tipped hairs along the back, neck, sides and tail, no solid black patches, black nose. " + PLACE,
        "tricolour": None}),
    ("great-pyrenees", "Great Pyrenees", "long thick coat", {
        "white": "white with a few soft pale badger markings: light grey-tan shading on the ears, the side of the head and a small patch at the base of the tail, the rest pure white with light grey shading so the outline stays visible, black nose, dark eyes"}),
    ("miniature-pinscher", "Miniature Pinscher", SMOOTH, {
        "red": None,
        "black-tan": "black and rust: solid glossy black with clearly defined rust-tan spots above the eyes, rust muzzle sides, cheeks, throat, chest spots, lower legs and under the tail, no white, black nose",
        "brown-tan": "chocolate and rust: solid dark chocolate brown with clearly defined warm rust-tan spots above the eyes, rust muzzle sides, cheeks, throat, chest spots, lower legs and under the tail, no white, brown nose"}),
    ("cairn-terrier", "Cairn Terrier", "shaggy rough coat", {
        "cream": SOLID % "pale cream" + ", black nose",
        "wheaten": SOLID % "wheaten, a warm golden straw colour, with no stripes" + ", slightly darker ears and muzzle, black nose",
        "red": SOLID % "warm copper red-brown, natural dog hair" + ", dark ears and muzzle, black nose",
        "grey": SOLID % "medium silver-grey, a neutral grey" + ", darker ears and muzzle, black nose",
        "brindle": None,
        "black": SOLID % "black" + ", soft grey highlights so the shaggy hair stays visible, black nose"}),
    ("nova-scotia-duck-tolling-retriever", "Nova Scotia Duck Tolling Retriever", FEATHERED, {"red": None}),
    ("airedale-terrier", "Airedale Terrier", "dense wiry coat", {
        "black-tan": "black saddle and tan: the whole saddle, top of the neck and outer tail become plain deep solid black, sharply set against the warm tan head, ears, chest and legs",
        "wolf-grey": None}),
]:
    BREEDS[_id] = {"name": _name, "ref": f"img/dogs/{_id}.png", "hair": _hair, "coats": _coats}

# These breeds' drawings are two-coloured, and the patches would show through a solid colour. So their solid colours
# start from one that came out clean (a raw file: draw that one first).
for _id, _clean, _colours in [
    ("english-cocker-spaniel", "gold", ["black", "brown", "red", "black-tan", "brown-tan"]),
    ("american-cocker-spaniel", "cream", ["black", "brown", "black-tan", "brown-tan"]),
    ("whippet", "fawn", ["black", "blue", "red"]),
    ("staffordshire-bull-terrier", "fawn", ["red", "black", "blue", "white", "brindle", "black-white", "red-white", "blue-white", "brindle-white"]),
    ("akita-american", "red", ["white", "brown", "brindle", "black", "black-white"]),
    ("cairn-terrier", "wheaten", ["cream", "red", "grey", "black"]),
    ("scottish-terrier", "wheaten", ["black"]),
]:
    for _c in _colours:
        BREEDS[_id]["coats"][_c] = (BREEDS[_id]["coats"][_c], f"img/coats/{_id}/{_clean}.png")
# The brindle stripes took two passes to go: the first one is kept as first-pass.png.
BREEDS["cairn-terrier"]["coats"]["wheaten"] = (SOLID % "wheaten, one even warm golden straw colour like a Norwich Terrier"
                                               + "; remove every stripe, streak and dark patch on the body, black nose",
                                               "img/coats/cairn-terrier/first-pass.png")

BREED_GENTLE = {"akita-inu-japanese/sable", "bichon-frise/cream", "samoyed/cream", "spotted", "spotted-2", "white", "harlequin", "black-white", "brown-white", "tricolour", "brindle-white", "red-white"}


# Curled tails with background showing through: box (x0, y0, x1, y1) in the raw drawing, where any enclosed
# near-white area is cut out as well.
TAIL_GAPS = {"havanese": (0, 0, 420, 480), "havanese/white": (285, 255, 365, 355),
             "papillon": (330, 290, 430, 390), "shiba-inu": (340, 225, 420, 300), "pug": (315, 235, 395, 305), "akita-american": (310, 230, 400, 310), "akita-inu-japanese": (335, 230, 425, 310),
             "basset-hound/red-white": (270, 640, 360, 800)}


def clean(im, src, i):
    """Cut out TAIL_GAPS and drop stray marks away from the dog."""
    a = np.array(im)
    box = TAIL_GAPS.get(i) or TAIL_GAPS.get(i.split("/")[0])
    if box:
        x0, y0, x1, y1 = box
        light = np.asarray(src.convert("RGB"))[y0:y1, x0:x1].min(axis=2) >= 250
        lab, n = ndimage.label(light)
        big = np.isin(lab, [k for k in range(1, n + 1) if (lab == k).sum() >= 25])
        a[y0:y1, x0:x1, 3][ndimage.binary_dilation(big, iterations=1)] = 0
    lab, n = ndimage.label(a[..., 3] > 24)
    dog = lab == 1 + int(np.argmax(ndimage.sum(lab > 0, lab, range(1, n + 1))))
    near = set(np.unique(lab[ndimage.binary_dilation(dog, iterations=8)]))
    a[~np.isin(lab, list(near)) & (lab > 0), 3] = 0
    return Image.fromarray(a, "RGBA")


def job(i):
    """(raw png, webp, breed name, reference, description or None, hair, gentle cut-out)"""
    if "/" not in i:
        return (f"{OUT}/{i}.png", f"{OUT}/web/{i}.webp", "Labrador Retriever", REF, COATS[i], "short hair", i in GENTLE)
    breed, colour = i.split("/")
    b = BREEDS[breed]
    coat = b["coats"][colour]
    text, ref = coat if isinstance(coat, tuple) else (coat, b["ref"])
    return (f"{OUT}/{i}.png", f"{OUT}/web/{i}.webp", b["name"], ref, text, b["hair"], colour in BREED_GENTLE or i in BREED_GENTLE)


def run(i):
    raw, web, name, ref, text, hair, gentle = job(i)
    if text is None:
        raw = os.path.join(ROOT, ref)
    elif not os.path.exists(raw):
        with tempfile.NamedTemporaryFile("w", suffix=".txt") as f:
            f.write(PROMPT % (text, hair))
            f.flush()
            for _ in range(40):
                r = subprocess.run([sys.executable, os.path.join(ROOT, "tools/gen_dog.py"), name, "--out",
                                    os.path.relpath(os.path.dirname(raw), ROOT), "--slug", os.path.basename(raw)[:-4],
                                    "--prompt-file", f.name, "--ref", ref], cwd=ROOT, capture_output=True, text=True)
                if '"status":429' not in r.stderr.replace(" ", ""):
                    break
                time.sleep(11)   # under $5 of credit Replicate allows only 6 images a minute
        if r.returncode:
            return i + ": " + r.stderr.strip()[-200:]
    src = Image.open(raw)
    im = clean(cutout_gentle(src, []) if gentle else cutout(src), src, i)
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
    with ThreadPoolExecutor(int(os.environ.get("JOBS", 6))) as ex:
        for m in ex.map(run, ids):
            print(m, flush=True)
