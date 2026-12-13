// Country slugs in the English and German editions of the Explain my World atlas.
const places = [
  ["australia", "australien", "oceania/australia", "ozeanien/australien", "Australia", "Australien"],
  ["china", "china", "asia/china", "asien/china", "China", "China"],
  ["france", "frankreich", "europe/france", "europa/frankreich", "France", "Frankreich"],
  ["germany", "deutschland", "europe/germany", "europa/deutschland", "Germany", "Deutschland"],
  ["italy", "italien", "europe/italy", "europa/italien", "Italy", "Italien"],
  ["japan", "japan", "asia/japan", "asien/japan", "Japan", "Japan"],
  ["spain", "spanien", "europe/spain", "europa/spanien", "Spain", "Spanien"],
  ["switzerland", "schweiz", "europe/switzerland", "europa/schweiz", "Switzerland", "Schweiz"],
  ["united-states", "usa", "north-america/united-states", "nordamerika/vereinigte-staaten-usa", "the United States", "die USA"],
  ...[["england", "england"], ["scotland", "schottland"], ["wales", "wales"]].map(pair =>
    [...pair, "europe/united-kingdom", "europa/vereinigtes-koenigreich", "the United Kingdom", "das Vereinigte Königreich"])
];

const localBreeds = {
  australia: "australian-cattle-dog", china: "chow-chow", england: "beagle",
  france: "barbet", germany: "great-dane", italy: "italian-greyhound",
  japan: "akita-inu-japanese", scotland: "bearded-collie", spain: "ibizan-hound",
  switzerland: "bernese-mountain-dog", "united-states": "boston-terrier", wales: "cardigan-welsh-corgi"
};

function discover(url, de = false, breed, originUrl) {
  const world = "https://www.explainmyworld.com/" + (de ? "de/" : "en/");
  const animal = de ? "Animal Size · Englisch" : "Animal Size";
  const wolf = ["great-dane", animal, "https://animalsize.com/?a=great-dane,northwestern-wolf",
    de ? "Ist eine Deutsche Dogge größer als ein Wolf?" : "Is a Great Dane taller than a wolf?"];
  const race = ["greyhound", animal, "https://animalsize.com/speed/?a=greyhound,cheetah",
    de ? "Ist ein Greyhound schneller als ein Gepard?" : "Can a Greyhound outrun a cheetah?"];
  const story = ["northwestern-wolf", "Explain my World", world + (de ? "wissen/wie-aus-woelfen-hunde-wurden/" : "knowledge/how-wolves-became-dogs/"),
    de ? "Wie wurden aus Wölfen Hunde?" : "How did wolves become dogs?"];
  const links = [];
  if (url === "/" || url === "/de/") links.push(wolf, race, story);
  if (url === "/speed/" || url === "/de/hunde-wettrennen/" || breed === "greyhound") links.push(race);
  if (url.startsWith("/wolves/") || url.startsWith("/de/woelfe/") || breed === "great-dane") links.push(wolf, story);
  const place = places.find(([en, german]) => (originUrl || url) === (de ? `/de/herkunft/${german}/` : `/origins/${en}/`));
  if (place) {
    const atlas = de ? "entdecken/atlas/" + place[3] : "explore/atlas/" + place[2];
    links.push([breed || localBreeds[place[0]], "Explain my World · Atlas", world + atlas + "/",
      de ? `Entdecke ${place[5]} auf der Karte` : `Explore ${place[4]} on the map`]);
  }
  if (["/", "/de/"].includes(url) || ["chihuahua", "beagle", "great-dane"].includes(breed)) {
    links.push(["beagle", de ? "Zum Ausdrucken" : "Print and play",
      world + (de ? "eltern-lehrkraefte/" : "parents-teachers/") + "#sheet-dogs",
      de ? "Vergleiche die Schulterhöhe von drei Hunden" : "Measure three dogs at the shoulder"]);
  }
  if (!links.length) return "";
  return `<section class="discover"><h2>${de ? "Weiter entdecken" : "Keep exploring"}</h2><div>
    ${links.map(([image, site, href, title]) => `<a href="${href}">
      <img src="/img/dogs/thumb/${image}.webp" width="90" height="72" loading="lazy" alt="">
      <span><small>${site}</small>${title} →</span></a>`).join("\n    ")}
  </div></section>`;
}
module.exports = discover;
