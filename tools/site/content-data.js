/*
 * Hand-picked content for the generator: popular comparison pairs, group blurbs
 * and country adjectives. Add pairs here to get a /compare/a-vs-b/ page.
 */

// [breedA, breedB]: the order is the one people usually search ("X vs Y").
const PAIRS_CURATED = [
  ["labrador-retriever", "golden-retriever"],
  ["german-shepherd-dog", "belgian-malinois"],
  ["siberian-husky", "alaskan-malamute"],
  ["pembroke-welsh-corgi", "cardigan-welsh-corgi"],
  ["french-bulldog", "boston-terrier"],
  ["french-bulldog", "pug"],
  ["french-bulldog", "bulldog-english"],
  ["yorkshire-terrier", "maltese"],
  ["chihuahua", "pomeranian"],
  ["chihuahua", "yorkshire-terrier"],
  ["shih-tzu", "lhasa-apso"],
  ["shih-tzu", "maltese"],
  ["beagle", "basset-hound"],
  ["beagle", "harrier"],
  ["great-dane", "irish-wolfhound"],
  ["great-dane", "mastiff-english"],
  ["mastiff-english", "saint-bernard"],
  ["newfoundland", "saint-bernard"],
  ["bernese-mountain-dog", "greater-swiss-mountain-dog"],
  ["bernese-mountain-dog", "saint-bernard"],
  ["rottweiler", "doberman-pinscher"],
  ["rottweiler", "german-shepherd-dog"],
  ["cane-corso", "rottweiler"],
  ["cane-corso", "dogo-argentino"],
  ["cane-corso", "mastiff-english"],
  ["boxer", "labrador-retriever"],
  ["american-pit-bull-terrier", "american-staffordshire-terrier"],
  ["american-pit-bull-terrier", "staffordshire-bull-terrier"],
  ["border-collie", "australian-shepherd"],
  ["australian-shepherd", "miniature-american-shepherd"],
  ["shetland-sheepdog", "rough-collie"],
  ["rough-collie", "border-collie"],
  ["standard-poodle", "labradoodle-standard"],
  ["standard-poodle", "goldendoodle-standard"],
  ["goldendoodle-standard", "labradoodle-standard"],
  ["golden-retriever", "goldendoodle-standard"],
  ["labrador-retriever", "labradoodle-standard"],
  ["bernese-mountain-dog", "bernedoodle-standard"],
  ["toy-poodle", "miniature-poodle"],
  ["miniature-poodle", "standard-poodle"],
  ["toy-poodle", "medium-poodle"],
  ["miniature-poodle", "medium-poodle"],
  ["medium-poodle", "standard-poodle"],
  ["cockapoo", "cavapoo"],
  ["cavapoo", "maltipoo"],
  ["miniature-schnauzer", "standard-schnauzer"],
  ["standard-schnauzer", "giant-schnauzer"],
  ["dachshund-miniature", "dachshund-standard"],
  ["shiba-inu", "akita-inu-japanese"],
  ["akita-inu-japanese", "akita-american"],
  ["samoyed", "siberian-husky"],
  ["alaskan-klee-kai", "siberian-husky"],
  ["pomsky", "pomeranian"],
  ["pomsky", "siberian-husky"],
  ["greyhound", "whippet"],
  ["whippet", "italian-greyhound"],
  ["irish-wolfhound", "scottish-deerhound"],
  ["weimaraner", "vizsla"],
  ["vizsla", "rhodesian-ridgeback"],
  ["german-shorthaired-pointer", "vizsla"],
  ["english-springer-spaniel", "english-cocker-spaniel"],
  ["english-cocker-spaniel", "american-cocker-spaniel"],
  ["cavalier-king-charles-spaniel", "cavapoo"],
  ["west-highland-white-terrier", "cairn-terrier"],
  ["west-highland-white-terrier", "scottish-terrier"],
  ["jack-russell-terrier", "parson-russell-terrier"],
  ["havanese", "bichon-frise"],
  ["bichon-frise", "maltese"],
  ["papillon", "chihuahua"],
  ["pug", "boston-terrier"],
  ["great-pyrenees", "anatolian-shepherd-dog"],
  ["kangal-shepherd-dog", "anatolian-shepherd-dog"],
  ["tibetan-mastiff", "caucasian-shepherd-dog"],
  ["leonberger", "newfoundland"],
  ["dalmatian", "labrador-retriever"],
  ["doberman-pinscher", "german-shepherd-dog"],
  ["belgian-malinois", "dutch-shepherd"],
  ["labrador-retriever", "german-shepherd-dog"],
  ["golden-retriever", "german-shepherd-dog"],
  ["siberian-husky", "german-shepherd-dog"],
  ["chihuahua", "great-dane"],
  ["vizsla", "wirehaired-vizsla"],
  ["podenco-andaluz-large", "ibizan-hound"],
  ["podenco-canario", "pharaoh-hound"],
  ["podenco-canario", "ibizan-hound"],
  ["podenco-andaluz-medium", "podenco-andaluz-large"],
  ["maneto", "dachshund-standard"],
  ["portuguese-podengo-medium", "basenji"],
  ["portuguese-podengo-pequeno", "chihuahua"],
  ["podenco-valenciano", "podenco-andaluz-large"],
  // kept so URLs already in the sitemap stay live
  ["bavarian-mountain-scent-hound", "grand-basset-griffon-vendeen"],
  ["beagle", "dachshund-standard"],
  ["beagle", "norwegian-lundehund"],
  ["cirneco-dell-etna", "whippet"],
  ["saluki", "sloughi"],
  ["belgian-sheepdog-groenendael", "belgian-tervuren"],
  ["jack-russell-terrier", "russell-terrier"],
  ["border-terrier", "parson-russell-terrier"],
  ["german-shepherd-dog", "white-swiss-shepherd-dog"],
  ["golden-retriever", "flat-coated-retriever"],
  ["american-pit-bull-terrier", "cane-corso"],
];

// Automatic pairs (closest same-group neighbour) that a later breed addition displaced.
// Kept so their /compare/ URLs stay live.
const PAIRS_KEEP = [
  ["biewer-terrier", "toy-poodle"],
  ["boston-terrier", "shiba-inu"],
  ["shiba-inu", "tibetan-terrier"],
  ["affenpinscher", "japanese-chin"],
  ["alaskan-klee-kai", "kai-ken"],
  ["belgian-malinois", "belgian-sheepdog-groenendael"],
  ["belgian-malinois", "berger-picard"],
  ["bolognese", "miniature-pinscher"],
  ["irish-red-and-white-setter", "wirehaired-pointing-griffon"],
  ["kai-ken", "standard-schnauzer"],
  ["miniature-bull-terrier", "sealyham-terrier"],
  ["small-munsterlander", "wirehaired-pointing-griffon"],
  ["vizsla", "wirehaired-pointing-griffon"],
];

const GROUP_TEXT = {
  Herding: "Bred to gather, drive and guard livestock, herding dogs are agile, quick to learn and often very energetic. The group runs from compact corgis and heelers to big shepherds.",
  Hound: "Bred to hunt by scent or by sight. Scent hounds like the Beagle and Bloodhound follow a trail with their nose; sighthounds like the Greyhound and Irish Wolfhound chase by sight and are built for speed.",
  "Non-Sporting": "A mixed group of breeds that no longer fit their original job, from the Dalmatian and Poodle to the Bulldog and Chow Chow. Sizes vary more here than in any other group.",
  Sporting: "Bred to find and retrieve game with hunters: retrievers, spaniels, pointers and setters. Most are medium to large, athletic and friendly.",
  Terrier: "Bred to hunt vermin and dig after foxes and badgers. Most terriers are small and short-legged, but the group also includes the Airedale and the Bull Terrier.",
  Toy: "Bred as companions, toy breeds are the smallest dogs: most weigh under 5 kg (11 lb). Many fit in an airline cabin carrier.",
  Working: "Bred to guard property, pull sleds and carts, and rescue people. The group includes most of the biggest and heaviest breeds, from the Siberian Husky to the Mastiff.",
  "Designer / Mixed": "Popular crosses, mostly between the Poodle and another breed. They have no breed standard, so sizes here are typical ranges, and the size depends heavily on which Poodle (toy, miniature or standard) was used.",
};

const COUNTRY_ADJ = {
  Australia: "Australian", Belgium: "Belgian", China: "Chinese", England: "English", France: "French",
  Germany: "German", Hungary: "Hungarian", Ireland: "Irish", Italy: "Italian", Japan: "Japanese",
  Netherlands: "Dutch", Russia: "Russian", Scotland: "Scottish", Spain: "Spanish", Switzerland: "Swiss",
  "United States": "American", Wales: "Welsh", Canada: "Canadian", Portugal: "Portuguese", Norway: "Norwegian",
};

// Hand-tuned <title> and meta description for single pages, keyed by URL. Use it for
// Search Console "striking distance" fixes (a query ranks 8–25 but gets no clicks).
// Every figure must match the page. Log: Governance research/seo/Striking-Distance-Edits_dogsize_2026-12-17.md
const SEO_OVERRIDES = {
  "/breeds/great-dane/": {
    title: "Great Dane Height & Size vs a Human (To-Scale Chart)",
    description: "Great Danes stand 28–32 in (71–82 cm) at the shoulder, about hip height on an adult. See one to scale next to a person, plus weight and growth chart.",
  },
  "/de/rassen/rhodesian-ridgeback/": {
    title: "Rhodesian Ridgeback: Steckbrief & Größe des Ridgeback-Hundes",
    description: "Der afrikanische „Löwenhund“: Rüden 64–69 cm und 39 kg, Hündinnen 61–66 cm. Steckbrief mit Herkunft, Ridge, Größenvergleich zum Menschen und Wachstum.",
  },
  "/compare/newfoundland-vs-wolf/": {
    description: "Wolves stand 6.5–12.5 cm (2.6–4.9 in) taller, but a male Newfoundland is heavier: 64 kg vs 47–55 kg. See both drawn to scale next to a person.",
  },
};

// Extra FAQ entries for German breed pages, shown first, keyed by breed id.
const EXTRA_FAQ_DE = {
  "rhodesian-ridgeback": [
    ["Welche Ridgeback-Hunde gibt es?", "Zwei von der FCI anerkannte Rassen tragen einen Ridge, den Haarkamm auf dem Rücken: den Rhodesian Ridgeback aus dem südlichen Afrika (Rüden 64–69 cm, 39 kg) und den kleineren Thai Ridgeback aus Thailand (51–61 cm, 16–34 kg). Meist ist mit „Ridgeback“ der Rhodesian Ridgeback gemeint."],
  ],
};

module.exports = { PAIRS_CURATED, PAIRS_KEEP, GROUP_TEXT, COUNTRY_ADJ, SEO_OVERRIDES, EXTRA_FAQ_DE };
