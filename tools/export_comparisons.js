#!/usr/bin/env node
// Read-only export using the same slugs, localized names and measurements as the website.
"use strict";
const { BREEDS, WILD } = require("./site/lib");
const { n, breedUrl } = require("./site/de/lang");
const speeds = require("../content/speed.json");
const { breeds, ...speedSource } = speeds;
const dogs = [...BREEDS, ...WILD].map(b => ({
  id: b.id,
  kind: b.wild ? "wildCanid" : "breed",
  names: { en: b.name, de: n(b) },
  urls: { en: b.url, de: breedUrl(b) },
  aliases: b.aliases,
  group: b.group,
  origin: b.origin,
  latin: b.latin,
  measurements: {
    shoulderHeightCm: { m: b.m.h, f: b.f.h },
    weightKg: { m: b.m.w, f: b.f.w }
  },
  lifespanYears: b.life,
  traits: b.traits,
  standard: b.source,
  fastCat: breeds[b.id] && {
    participants: breeds[b.id].n,
    fastestMph: breeds[b.id].top,
    topTenMeanMph: breeds[b.id].top10
  },
  image: b.img.split("?")[0].slice(1),
  anchors: window.DOG_IMAGES[b.id]
}));
process.stdout.write(JSON.stringify({ dogs, speedSource }));
