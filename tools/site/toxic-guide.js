/*
 * Interactive Toxic Foods & Plants for Dogs Lookup (/toxic-foods-plants/ &
 * /de/giftige-lebensmittel-pflanzen/).
 * Compiled from ASPCA Animal Poison Control Center and CliniTox (University of Zurich).
 * Educational reference only — never veterinary advice.
 */
const L = require("./lib");
const D = require("./de/lang");
const { esc, crumbs, page, faqBlock } = L;

const RISKS = [
  { id: "emergency", color: "#b91c1c", en: "Emergency / Severe", de: "Notfall / Hochgiftig" },
  { id: "high",      color: "#c2621a", en: "High risk",          de: "Stark giftig" },
  { id: "moderate",  color: "#b0731a", en: "Moderate / Caution", de: "Mäßig giftig / Vorsicht" },
];

const ITEMS = [
  // ---------- FOODS (16) ----------
  {
    id: "xylitol", kind: "food", risk: "emergency",
    latin: "Birch sugar / E967",
    en: { name: "Xylitol (Birch Sugar)", other: "Xylit / Birkenzucker", toxin: "Xylitol (sugar alcohol)", where: "Sugar-free gum, mints, some peanut butters, baked goods, toothpaste", signs: "Rapid insulin surge causing life-threatening hypoglycaemia within 15–60 min (weakness, collapse, seizures) and acute liver failure.", note: "Even a single piece of gum can be dangerous for a small dog — immediate veterinary emergency." },
    de: { name: "Xylit (Birkenzucker)", other: "Xylitol / Birch sugar", toxin: "Xylit (Zuckeraustauschstoff E967)", where: "Zuckerfreie Kaugummis, Bonbons, manche Erdnussbutter, Backwaren, Zahnpasta", signs: "Starke Insulinausschüttung mit lebensbedrohlicher Unterzuckerung binnen 15–60 Min. (Zittern, Kollaps, Krämpfe) sowie akutem Leberversagen.", note: "Schon ein einzelnes Kaugummi kann für kleine Hunde lebensgefährlich sein – sofortiger Notfall!" },
  },
  {
    id: "grapes", kind: "food", risk: "emergency",
    latin: "Vitis vinifera",
    en: { name: "Grapes, Raisins, Sultanas & Currants", other: "Weintrauben & Rosinen", toxin: "Tartaric acid / potassium bitartrate", where: "Fresh grapes, raisins, sultanas, fruit cakes, trail mix, grape pomace", signs: "Vomiting, lethargy, abdominal pain and acute kidney failure within 24–72 hours. Sensitivity varies unpredictably between dogs.", note: "No safe dose is established — treat any ingestion as an immediate veterinary call." },
    de: { name: "Weintrauben, Rosinen & Korinthen", other: "Grapes & raisins", toxin: "Weinsäure (Tartrat)", where: "Frische Trauben, Rosinen, Sultaninen, Stollen, Studentenfutter, Trester", signs: "Erbrechen, Apathie, Bauchschmerzen und akutes Nierenversagen innerhalb von 24–72 Stunden. Individuelle Empfindlichkeit ist unvorhersehbar.", note: "Keine sichere Untergrenze bekannt – nach Aufnahme sofort tierärztlich anrufen!" },
  },
  {
    id: "chocolate", kind: "food", risk: "emergency",
    latin: "Theobroma cacao",
    en: { name: "Chocolate & Cocoa", other: "Schokolade & Kakao", toxin: "Theobromine & caffeine (methylxanthines)", where: "Dark chocolate, baking chocolate, cocoa powder (highest risk), milk chocolate", signs: "Restlessness, vomiting, diarrhoea, racing heart rate, tremors and seizures. Darker chocolate and smaller dogs carry much higher risk.", note: "Baking cocoa and 70–90% dark chocolate contain many times more theobromine than milk chocolate." },
    de: { name: "Schokolade & Kakao", other: "Chocolate & cocoa", toxin: "Theobromin & Koffein (Methylxanthine)", where: "Backkakao, Zartbitter-/Bitterschokolade (höchstes Risiko), Vollmilchschokolade", signs: "Unruhe, Erbrechen, Durchfall, Herzrasen, Muskelzittern und Krampfanfälle. Je dunkler die Schokolade und je kleiner der Hund, desto gefährlicher.", note: "Backkakao und dunkle Schokolade enthalten ein Vielfaches an Theobromin gegenüber Vollmilch." },
  },
  {
    id: "alliums", kind: "food", risk: "high",
    latin: "Allium spp.",
    en: { name: "Onions, Garlic, Leeks & Chives", other: "Zwiebeln, Knoblauch, Lauch & Schnittlauch", toxin: "N-propyl disulfide & organosulfoxides", where: "Raw, cooked, fried, dehydrated or powdered (onion/garlic powder is concentrated)", signs: "Gastrointestinal upset followed 1–5 days later by oxidative damage to red blood cells (haemolytic anaemia: pale gums, dark urine, weakness).", note: "Cooking does NOT destroy the toxin; powdered seasonings are especially concentrated." },
    de: { name: "Zwiebeln, Knoblauch, Lauch & Schnittlauch", other: "Onions, garlic & chives", toxin: "N-Propyldisulfid & Schwefelverbindungen", where: "Roh, gekocht, gebraten, getrocknet oder als Gewürzpulver (stark konzentriert)", signs: "Erst Magen-Darm-Reizung, 1–5 Tage später Zerstörung roter Blutkörperchen (hämolytische Anämie: blasse Schleimhäute, dunkler Urin, Schwäche).", note: "Kochen zerstört das Gift NICHT; Zwiebel- und Knoblauchpulver wirken besonders konzentriert." },
  },
  {
    id: "macadamia", kind: "food", risk: "high",
    latin: "Macadamia integrifolia",
    en: { name: "Macadamia Nuts", other: "Macadamianüsse", toxin: "Unknown mechanism (dog-specific)", where: "Raw or roasted nuts, cookies, nut mixes (often paired with chocolate)", signs: "Hind-leg weakness, inability to stand, tremors, vomiting and fever developing within 12 hours.", note: "Usually resolves within 24–48 hours with supportive veterinary care, but check for co-ingested chocolate." },
    de: { name: "Macadamianüsse", other: "Macadamia nuts", toxin: "Unbekannter Wirkmechanismus (hundespezifisch)", where: "Rohe/geröstete Nüsse, Kekse, Nussmischungen (oft zusammen mit Schokolade)", signs: "Schwäche der Hinterhand, Zittern, Erbrechen und Fieber innerhalb von 12 Stunden.", note: "Meist unter tierärztlicher Betreuung reversibel – unbedingt prüfen, ob Schokolade dabei war." },
  },
  {
    id: "alcohol", kind: "food", risk: "emergency",
    latin: "Ethanol",
    en: { name: "Alcohol & Fermenting Fruit", other: "Alkohol & gärendes Obst", toxin: "Ethanol", where: "Beer, wine, spirits, liqueur chocolates, rotting fallen apples/pears", signs: "Disorientation, vomiting, low blood sugar, hypothermia, slowed breathing and coma.", note: "Dogs are far more sensitive to ethanol per kg than humans — seek immediate vet care." },
    de: { name: "Alkohol & gärendes Fallobst", other: "Alcohol & fermented fruit", toxin: "Ethanol", where: "Bier, Wein, Spirituosen, Pralinen, vergorenes Fallobst", signs: "Taumeln, Erbrechen, Unterzuckerung, Unterkühlung, Atemdepression bis zum Koma.", note: "Hunde reagieren pro kg Körpergewicht deutlich empfindlicher als Menschen – sofort zum Tierarzt." },
  },
  {
    id: "yeast-dough", kind: "food", risk: "emergency",
    latin: "Saccharomyces cerevisiae",
    en: { name: "Raw Yeast Bread Dough", other: "Roher Hefeteig", toxin: "Expanding CO₂ gas & ethanol fermentation", where: "Unbaked bread, pizza or cinnamon-roll dough left to rise", signs: "Stomach expands dangerously (risk of bloat/GDV) while fermenting yeast produces alcohol directly in the bloodstream.", note: "Double emergency: mechanical bloat risk plus ethanol poisoning." },
    de: { name: "Roher Hefeteig", other: "Raw yeast dough", toxin: "Ausdehnung durch CO₂ & Alkoholgärung", where: "Ungebackener Brot-, Pizza- oder Kuchenteig", signs: "Teig geht im warmen Magen stark auf (Gefahr von Magenüberladung/-drehung) und bildet gleichzeitig Alkohol.", note: "Doppelter Notfall: Risiko für Magendrehung plus Alkoholvergiftung." },
  },
  {
    id: "caffeine", kind: "food", risk: "high",
    latin: "Coffea / Camellia sinensis",
    en: { name: "Coffee, Espresso, Tea & Energy Drinks", other: "Kaffee, Espresso, Tee & Energy Drinks", toxin: "Caffeine (methylxanthine)", where: "Used coffee grounds, espresso beans, black/green tea bags, energy drinks, diet pills", signs: "Hyperactivity, panting, rapid or irregular heartbeat, muscle tremors and seizures.", note: "Coffee grounds in the bin and caffeine pills are especially dangerous for small breeds." },
    de: { name: "Kaffee, Espresso, Tee & Energy Drinks", other: "Coffee, tea & caffeine", toxin: "Koffein (Methylxanthin)", where: "Kaffeesatz, Espressobohnen, Teebeutel, Energy Drinks, Koffeintabletten", signs: "Starke Unruhe, Hecheln, Herzrasen, Herzrhythmusstörungen, Muskelzittern und Krämpfe.", note: "Kaffeesatz im Müll und Koffeintabletten sind besonders für kleine Hunde hochgefährlich." },
  },
  {
    id: "moldy-food", kind: "food", risk: "emergency",
    latin: "Penicillium spp.",
    en: { name: "Mouldy Food, Compost & Blue Cheese", other: "Verschimmelte Lebensmittel, Kompost & Blauschimmel", toxin: "Tremorgenic mycotoxins (roquefortine C, penitrem A)", where: "Compost piles, mouldy bread/pasta/walnuts, spoiled dairy or trash", signs: "Rapid onset of severe whole-body tremors, agitation, fever and seizures within 30 min to a few hours.", note: "Keep compost heaps strictly fenced off from dogs." },
    de: { name: "Schimmelige Reste, Kompost & Blauschimmel", other: "Mouldy food & compost", toxin: "Tremorgene Mykotoxine (Penitrem A, Roquefortin C)", where: "Komposthaufen, verschimmeltes Brot, verdorbene Walnüsse, Müll", signs: "Rasch einsetzendes heftiges Ganzkörperzittern, Überhitzung, Unruhe und Krampfanfälle.", note: "Komposthaufen stets hundesicher einzäunen." },
  },
  {
    id: "cooked-bones", kind: "food", risk: "high",
    latin: "Mechanical hazard",
    en: { name: "Cooked Bones (Poultry, Pork, Beef)", other: "Gekochte Knochen", toxin: "Splintering & perforation hazard", where: "Roast chicken, rib bones, steak bones, ham bones", signs: "Choking, broken teeth, oesophageal or intestinal blockage and life-threatening gut perforation.", note: "Cooking makes bone brittle and prone to razor-sharp splinters — never feed cooked bones." },
    de: { name: "Gekochte oder gegrillte Knochen", other: "Cooked bones", toxin: "Splitter- & Verletzungsgefahr", where: "Brathähnchen, Rippchen, Schweine-/Rinderknochen nach dem Erhitzen", signs: "Ersticken, abgebrochene Zähne, Darmverschluss oder lebensgefährliche Darmperforation.", note: "Durch Erhitzen werden Knochen spröde und splittern scharfkantig – niemals füttern." },
  },
  {
    id: "avocado", kind: "food", risk: "moderate",
    latin: "Persea americana",
    en: { name: "Avocado (Pit, Skin & Leaves)", other: "Avocado (Kern, Schale & Blätter)", toxin: "Persin + high fat + large pit obstruction", where: "Whole avocados, guacamole (often contains onion/garlic), avocado trees", signs: "Vomiting, diarrhoea, pancreatitis from high fat, and severe choking or intestinal blockage if the large pit is swallowed.", note: "Pit obstruction and guacamole's onion/garlic are typically bigger hazards for dogs than trace persin in flesh." },
    de: { name: "Avocado (Kern, Schale & Frucht)", other: "Avocado", toxin: "Persin + hoher Fettgehalt + Verschluckungsgefahr Kern", where: "Ganze Avocados, Guacamole (oft mit Zwiebel/Knoblauch), Avocadopflanzen", signs: "Erbrechen, Durchfall, Bauchspeicheldrüsenreizung durch Fett sowie akuter Darmverschluss durch den Kern.", note: "Besonders der große Kern und Zwiebeln/Knoblauch in Guacamole sind gefährlich." },
  },
  {
    id: "salt-dough", kind: "food", risk: "high",
    latin: "Sodium chloride",
    en: { name: "Excess Salt, Seawater & Homemade Playdough", other: "Salzteig, Meerwasser & stark Gesalzenes", toxin: "Hypernatraemia (sodium ion poisoning)", where: "Salt-dough ornaments, DIY playdough, rock salt/de-icers, gulping ocean water", signs: "Extreme thirst, vomiting, diarrhoea, disorientation, tremors and cerebral oedema.", note: "Homemade salt-dough Christmas ornaments are a classic seasonal emergency." },
    de: { name: "Salzteig, Meerwasser & Streusalz", other: "Salt dough & excess salt", toxin: "Hypernatriämie (Kochsalzvergiftung)", where: "Salzteig-Figuren, selbstgemachte Knete, Streusalz, viel Meerwasser", signs: "Extremer Durst, Erbrechen, Durchfall, Taumeln, Zittern und Hirnödem.", note: "Salzteig-Anhänger (z. B. zu Weihnachten) sind ein häufiger Vergiftungsauslöser." },
  },
  {
    id: "stone-pits", kind: "food", risk: "high",
    latin: "Prunus spp.",
    en: { name: "Cherry, Apricot, Peach & Plum Pits", other: "Steinobst-Kerne (Kirsche, Aprikose, Pfirsich)", toxin: "Amygdalin (cyanogenic glycoside) + blockage", where: "Orchard windfalls, whole stone fruit, bitter almonds", signs: "Chewed pits release cyanide (bright red gums, laboured breathing, dilated pupils); whole pits cause intestinal obstruction.", note: "Pitted fruit flesh in small pieces is generally safe; pits, stems and leaves are not." },
    de: { name: "Steinobst-Kerne (Kirsche, Pflaume, Aprikose)", other: "Stone-fruit pits", toxin: "Amygdalin (Blausäure-Vorstufe) + Darmverschluss", where: "Fallobst im Garten, unentsteintes Obst, Bittermandeln", signs: "Zerbissene Kerne setzen Blausäure frei (Atemnot, Krämpfe); ganze Kerne können den Darm verschließen.", note: "Entsteintes Fruchtfleisch in kleinen Mengen ist meist unproblematisch – Kerne immer entfernen." },
  },
  {
    id: "nutmeg", kind: "food", risk: "moderate",
    latin: "Myristica fragrans",
    en: { name: "Nutmeg & Spiced Baked Goods", other: "Muskatnuss", toxin: "Myristicin", where: "Whole nutmeg, spice jars, spiced pumpkin pies and eggnog", signs: "Disorientation, elevated heart rate, dry mouth, abdominal pain and tremors/seizures in larger amounts.", note: "Small pinches in baked goods usually cause mild upset, while whole nuts or large spoons require vet care." },
    de: { name: "Muskatnuss", other: "Nutmeg", toxin: "Myristicin", where: "Ganze Muskatnüsse, Gewürzmischungen, gewürztes Gebäck", signs: "Desorientierung, erhöhter Puls, Bauchschmerzen, in größeren Mengen Zittern und Krämpfe.", note: "Besonders ganze zerkaute Muskatnüsse oder größere Mengen Gewürz sind gefährlich." },
  },
  {
    id: "nightshade-raw", kind: "food", risk: "moderate",
    latin: "Solanum tuberosum / lycopersicum",
    en: { name: "Raw Green Potatoes & Green Tomatoes / Stems", other: "Rohe grüne Kartoffeln & grüne Tomaten", toxin: "Solanine & tomatine (glycoalkaloids)", where: "Green potato skins/sprouts, potato plants, unripe green tomatoes and vines", signs: "Drooling, vomiting, diarrhoea, lethargy and slowed heart rate in larger ingestions.", note: "Fully cooked plain peeled potato and ripe red tomato flesh are safe; keep dogs away from vines and green skins." },
    de: { name: "Rohe/grüne Kartoffeln & unreife Tomaten", other: "Raw green potatoes & tomato vines", toxin: "Solanin & Tomatin (Glykoalkaloide)", where: "Grüne Kartoffelschalen, Keime, Kartoffelkraut, unreife grüne Tomaten und Stängel", signs: "Speicheln, Erbrechen, Durchfall, Apathie und bei größeren Mengen Herz-Kreislauf-Störungen.", note: "Gekochte geschälte Kartoffeln und reife rote Tomaten sind unbedenklich – Grünzeug fernhalten." },
  },
  {
    id: "fatty-scraps", kind: "food", risk: "moderate",
    latin: "Dietary pancreatitis trigger",
    en: { name: "Fatty Table Scraps & Bacon Grease", other: "Sehr fettige Speisereste & Bratfett", toxin: "Acute pancreatitis trigger", where: "Turkey skin, ham fat, gravy, butter sticks, deep-fried leftovers", signs: "Severe abdominal pain ('praying position'), repeated vomiting, hunched back and lethargy.", note: "Miniature Schnauzers, Yorkshire Terriers and overweight dogs are especially prone to pancreatitis." },
    de: { name: "Stark fettige Speisereste & Bratfett", other: "Fatty table scraps", toxin: "Auslöser akuter Bauchspeicheldrüsenentzündung", where: "Geflügelhaut, Schweinekruste, Bratensoße, Butter, Frittiertes", signs: "Starke Bauchschmerzen („Gebetsstellung“), heftiges Erbrechen, gekrümmter Rücken, Schwäche.", note: "Zwergschnauzer, Yorkshire Terrier und übergewichtige Hunde sind besonders anfällig für Pankreatitis." },
  },

  // ---------- PLANTS (16) ----------
  {
    id: "sago-palm", kind: "plant", risk: "emergency",
    latin: "Cycas revoluta",
    en: { name: "Sago Palm", other: "Sagopalme / Japanischer Palmfarn", toxin: "Cycasin (highest in seeds/nuts)", where: "Popular indoor palm-like houseplant and warm-climate garden ornamental", signs: "Vomiting, bloody diarrhoea, jaundice, seizures and severe acute liver failure — high fatality rate without aggressive treatment.", note: "Every part is toxic; chewing just 1–2 seeds can be fatal." },
    de: { name: "Sagopalme (Palmfarn)", other: "Sago palm", toxin: "Cycasin (besonders hoch in den Samen)", where: "Beliebte Zimmer- und Kübelpflanze", signs: "Erbrechen, blutiger Durchfall, Gelbsucht, Krämpfe und schweres akutes Leberversagen – sehr hohe Sterblichkeit.", note: "Alle Pflanzenteile sind hochgiftig; schon 1–2 Samen können tödlich sein." },
  },
  {
    id: "yew", kind: "plant", risk: "emergency",
    latin: "Taxus baccata",
    en: { name: "English & Japanese Yew", other: "Eibe", toxin: "Taxine alkaloids", where: "Garden hedges, parks, graveyards; dried clippings stay deadly", signs: "Sudden trembling, breathing difficulty, slowed heart rate and abrupt cardiac arrest.", note: "Do not let dogs chew yew sticks or fetch twigs under yew hedges." },
    de: { name: "Eibe", other: "Yew", toxin: "Taxin-Alkaloide", where: "Gartenhecken, Parks, Friedhöfe; auch abgeschnittene/getrocknete Zweige bleiben tödlich", signs: "Plötzliches Zittern, Atemnot, verlangsamter Herzschlag bis zum akuten Herzstillstand.", note: "Hunde niemals Stöckchen von Eibenhecken apportieren oder anknabbern lassen!" },
  },
  {
    id: "oleander", kind: "plant", risk: "emergency",
    latin: "Nerium oleander",
    en: { name: "Oleander", other: "Oleander", toxin: "Oleandrin (cardiac glycosides)", where: "Patio tubs, Mediterranean gardens, parks; even vase water is toxic", signs: "Drooling, vomiting, abdominal pain, dangerous heart arrhythmias and collapse.", note: "All parts (including dried leaves and water in the saucer) contain cardiac toxins." },
    de: { name: "Oleander", other: "Oleander", toxin: "Oleandrin (Herzglykoside)", where: "Terrassen-Kübelpflanze, Mittelmeergärten; auch Blumenwasser ist giftig", signs: "Speicheln, Erbrechen, Bauchschmerzen, lebensgefährliche Herzrhythmusstörungen und Kollaps.", note: "Alle Pflanzenteile sowie getrocknete Blätter und Gießwasser im Untersetzer sind hochgiftig." },
  },
  {
    id: "autumn-crocus", kind: "plant", risk: "emergency",
    latin: "Colchicum autumnale",
    en: { name: "Autumn Crocus (Meadow Saffron)", other: "Herbstzeitlose", toxin: "Colchicine", where: "European meadows, garden beds; blooms pink/purple in autumn without leaves", signs: "Severe bloody vomiting and diarrhoea, shock, multi-organ damage and bone-marrow suppression.", note: "Much more dangerous than spring crocuses (Crocus spp.) — immediate emergency." },
    de: { name: "Herbstzeitlose", other: "Autumn crocus", toxin: "Colchicin", where: "Wiesen, Weiden, Gärten (blüht im Herbst rosa-violett; Blätter im Frühjahr leicht mit Bärlauch zu verwechseln)", signs: "Schweres blutiges Erbrechen und Durchfall, Kreislaufkollaps, Multiorgan- und Knochenmarksschäden.", note: "Hochgiftiger Notfall – bereits kleine Mengen können tödlich wirken." },
  },
  {
    id: "castor-bean", kind: "plant", risk: "emergency",
    latin: "Ricinus communis",
    en: { name: "Castor Bean Plant", other: "Rizinus / Wunderbaum", toxin: "Ricin (concentrated in seeds)", where: "Ornamental gardens, parks, tropical borders", signs: "Delayed (12–48 hr) severe abdominal pain, bloody diarrhoea, violent vomiting, dehydration and organ failure.", note: "Chewed seeds release potent ricin — urgent veterinary care required." },
    de: { name: "Rizinus (Wunderbaum)", other: "Castor bean", toxin: "Rizin (konzentriert in den Samen)", where: "Zierpflanze in Gärten und Parks", signs: "Verzögert (12–48 Std.) heftige Bauchschmerzen, blutiger Durchfall, starkes Erbrechen und Organversagen.", note: "Zerkaute Samen setzen hochgiftiges Rizin frei – sofort zum Tierarzt!" },
  },
  {
    id: "foxglove", kind: "plant", risk: "emergency",
    latin: "Digitalis purpurea",
    en: { name: "Foxglove", other: "Roter Fingerhut", toxin: "Digitalis cardiac glycosides", where: "Woodland edges, cottage gardens, wild clearings", signs: "Vomiting, weakness, abnormal heart rhythm, heart block and cardiac failure.", note: "Both fresh and dried leaves/flowers are highly toxic." },
    de: { name: "Roter Fingerhut", other: "Foxglove", toxin: "Digitalis-Herzglykoside", where: "Waldränder, Lichtungen, Bauerngärten", signs: "Erbrechen, Schwäche, gefährliche Herzrhythmusstörungen bis zum Herzversagen.", note: "Frische wie getrocknete Blätter, Blüten und Samen sind hochgiftig." },
  },
  {
    id: "lily-of-valley", kind: "plant", risk: "emergency",
    latin: "Convallaria majalis",
    en: { name: "Lily of the Valley", other: "Maiglöckchen", toxin: "Convallatoxin (cardiac glycosides)", where: "Shady woodland floors, spring gardens, cut bouquets", signs: "Vomiting, irregular heartbeat, severe drop in heart rate, seizures and collapse.", note: "Even drinking water from a vase of Lily of the Valley can poison a dog." },
    de: { name: "Maiglöckchen", other: "Lily of the valley", toxin: "Convallatoxin (Herzglykoside)", where: "Schattige Wälder, Frühlingsgärten, Blumensträuße", signs: "Erbrechen, schwere Herzrhythmusstörungen, Blutdruckabfall, Krämpfe und Kollaps.", note: "Auch das Vasenwasser ist giftig – nicht mit Bärlauch verwechseln." },
  },
  {
    id: "azalea", kind: "plant", risk: "high",
    latin: "Rhododendron spp.",
    en: { name: "Azalea & Rhododendron", other: "Azalee & Rhododendron", toxin: "Grayanotoxins", where: "Garden shrubs, parks, indoor potted azaleas", signs: "Excessive drooling, vomiting, diarrhoea, weakness, low blood pressure and heart arrhythmias.", note: "Ingesting even a few leaves can cause serious toxicity in small dogs." },
    de: { name: "Azalee & Rhododendron", other: "Azalea & rhododendron", toxin: "Grayanotoxine", where: "Gartensträucher, Parks, Zimmerazaleen", signs: "Starkes Speicheln, Erbrechen, Durchfall, Schwäche, Blutdruckabfall und Herzrhythmusstörungen.", note: "Bereits wenige Blätter können bei kleinen Hunden schwere Vergiftungen auslösen." },
  },
  {
    id: "tulip-daffodil", kind: "plant", risk: "high",
    latin: "Tulipa / Narcissus spp.",
    en: { name: "Tulip, Daffodil & Hyacinth Bulbs", other: "Tulpen-, Narzissen- & Hyazinthenzwiebeln", toxin: "Tulipalin A/B, lycorine (highest in bulbs)", where: "Spring flower beds, freshly planted bulb bags (dogs love digging them up)", signs: "Profuse drooling, severe vomiting, diarrhoea, abdominal pain and tremors or cardiac signs with large bulb ingestion.", note: "Bulbs are far more concentrated than petals — keep diggers away when planting." },
    de: { name: "Tulpen-, Narzissen- & Hyazinthenzwiebeln", other: "Tulip & daffodil bulbs", toxin: "Tulipalin, Lycorin (konzentriert in den Zwiebeln)", where: "Frühlingsbeete, Zwiebeltüten beim Pflanzen (werden oft ausgegraben)", signs: "Starkes Speicheln, heftiges Erbrechen, Durchfall, Bauchschmerzen; bei größeren Mengen Zittern und Herzprobleme.", note: "Die Zwiebeln enthalten deutlich mehr Giftstoff als die Blüten." },
  },
  {
    id: "dieffenbachia", kind: "plant", risk: "moderate",
    latin: "Dieffenbachia spp.",
    en: { name: "Dieffenbachia (Dumb Cane)", other: "Dieffenbachie", toxin: "Insoluble calcium oxalate crystals", where: "Very common broad-leaved indoor houseplant", signs: "Immediate intense oral burning, pawing at mouth, excessive drooling, vomiting and possible throat swelling.", note: "Rarely fatal, but oral swelling can compromise breathing — rinse mouth gently and call a vet." },
    de: { name: "Dieffenbachie", other: "Dieffenbachia", toxin: "Unlösliche Calciumoxalat-Kristalle", where: "Sehr verbreitete Zimmerpflanze", signs: "Sofortiges schmerzhaftes Brennen im Maul, starkes Speicheln, Erbrechen und mögliche Schleimhautschwellung.", note: "Bei Schwellungen im Rachenbereich umgehend tierärztlich abklären." },
  },
  {
    id: "monstera-pothos", kind: "plant", risk: "moderate",
    latin: "Monstera deliciosa / Epipremnum aureum",
    en: { name: "Monstera, Pothos & Peace Lily", other: "Monstera, Efeutute & Einblatt", toxin: "Insoluble calcium oxalate crystals", where: "Ubiquitous indoor foliage houseplants", signs: "Mouth irritation, drooling, gagging, difficulty swallowing and vomiting.", note: "Keep trailing pothos vines and floor-level monsteras out of puppy chewing reach." },
    de: { name: "Monstera, Efeutute & Einblatt", other: "Monstera, pothos & peace lily", toxin: "Unlösliche Calciumoxalat-Kristalle", where: "Beliebte grüne Zimmerpflanzen", signs: "Schmerzhafte Maulreizung, Speicheln, Würgen, Schluckbeschwerden und Erbrechen.", note: "Rankende Efeututen und bodennahe Monstera außer Welpen-Reichweite stellen." },
  },
  {
    id: "lilies", kind: "plant", risk: "moderate",
    latin: "Lilium / Hemerocallis spp.",
    en: { name: "True Lilies & Daylilies", other: "Echte Lilien & Taglilien", toxin: "GI irritants in dogs (deadly to cats!)", where: "Cut bouquets, Easter bouquets, summer gardens", signs: "In dogs, typically mild-to-moderate vomiting and stomach upset (unlike cats, where true lilies cause fatal acute kidney failure).", note: "Keep out of multi-pet homes completely — even trace pollen is life-threatening to cats." },
    de: { name: "Echte Lilien & Taglilien", other: "True lilies & daylilies", toxin: "Magen-Darm-Reizstoffe bei Hunden (tödlich für Katzen!)", where: "Blumensträuße, Gartenbeete", signs: "Bei Hunden meist Magen-Darm-Reizung und Erbrechen (bei Katzen dagegen akut tödliches Nierenversagen!).", note: "In Haushalten mit Katzen komplett meiden – schon Pollen im Fell sind für Katzen lebensgefährlich." },
  },
  {
    id: "ivy", kind: "plant", risk: "moderate",
    latin: "Hedera helix",
    en: { name: "English Ivy", other: "Efeu", toxin: "Triterpenoid saponins (hederagenin)", where: "Garden walls, ground cover, hanging pots", signs: "Vomiting, abdominal pain, hypersalivation and diarrhoea; foliage is more toxic than berries.", note: "Discourage puppies from tearing up ground-cover ivy vines." },
    de: { name: "Efeu", other: "English ivy", toxin: "Triterpensaponine (Hederagenin)", where: "Hauswände, Bodendecker, Parks, Ampelpflanzen", signs: "Erbrechen, Bauchschmerzen, starkes Speicheln und Durchfall (Blätter giftiger als Beeren).", note: "Welpen daran hindern, Efeuranken anzuknabbern." },
  },
  {
    id: "hydrangea", kind: "plant", risk: "moderate",
    latin: "Hydrangea macrophylla",
    en: { name: "Hydrangea", other: "Hortensie", toxin: "Cyanogenic glycoside (hydrangin)", where: "Garden shrubs and patio pots", signs: "Vomiting, diarrhoea and lethargy; buds and young leaves hold the highest concentration.", note: "Usually causes gastrointestinal upset rather than severe cyanide toxicity, but still monitor closely." },
    de: { name: "Hortensie", other: "Hydrangea", toxin: "Cyanogene Glykoside (Hydrangin)", where: "Gartensträucher und Kübelpflanzen", signs: "Erbrechen, Durchfall und Mattigkeit; Knospen und junge Blätter enthalten am meisten Wirkstoff.", note: "Meist Magen-Darm-Beschwerden – bei größeren Mengen dennoch tierärztlich abklären." },
  },
  {
    id: "mistletoe", kind: "plant", risk: "high",
    latin: "Viscum album / Phoradendron spp.",
    en: { name: "Mistletoe", other: "Mistel", toxin: "Viscotoxins & lectins", where: "Holiday decorations and fallen winter branches", signs: "Drooling, vomiting, diarrhoea; larger ingestions can drop blood pressure and heart rate or cause ataxia.", note: "Hang festive mistletoe securely where dropped berries cannot be eaten." },
    de: { name: "Mistel", other: "Mistletoe", toxin: "Viscotoxine & Lektine", where: "Weihnachtsdekoration, heruntergefallene Zweige im Winter", signs: "Speicheln, Erbrechen, Durchfall; größere Mengen können Blutdruck und Puls senken.", note: "Dekorationszweige sicher befestigen, damit keine Beeren auf den Boden fallen." },
  },
  {
    id: "holly", kind: "plant", risk: "moderate",
    latin: "Ilex aquifolium",
    en: { name: "English Holly", other: "Stechpalme (Ilex)", toxin: "Saponins & mechanical leaf spines", where: "Garden hedges and winter wreaths", signs: "Lip smacking, head shaking, vomiting and diarrhoea from both saponins and spiny leaves.", note: "Berries and prickly leaves are both irritating to the mouth and stomach." },
    de: { name: "Stechpalme (Ilex)", other: "English holly", toxin: "Saponine + stachelige Blätter", where: "Gartenhecken, Weihnachtskränze", signs: "Schmatzen, Kopfschütteln, Erbrechen und Durchfall durch Saponine und stachelige Blätter.", note: "Sowohl die roten Beeren als auch die Blätter reizen Maul und Magen." },
  },
];

module.exports = function buildToxicGuide({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/giftige-lebensmittel-pflanzen/" : "/toxic-foods-plants/";
    const cr = crumbs(de
      ? [["/de/", "Start"], [url, "Giftige Lebensmittel & Pflanzen"]]
      : [["/", "Home"], [url, "Toxic foods & plants"]]);

    const payload = {
      risks: RISKS.map((r) => ({ id: r.id, color: r.color, label: de ? r.de : r.en })),
      items: ITEMS.map((x) => ({
        id: x.id,
        kind: x.kind,
        risk: x.risk,
        latin: x.latin,
        ...(de ? x.de : x.en),
      })),
    };

    const faq = de ? [
      ["Was soll ich tun, wenn mein Hund etwas Giftiges gefressen hat?", "Ruhe bewahren, Reste oder Verpackung sichern, ungefähr Gewicht des Hundes, Menge und Zeitpunkt notieren und sofort deine Tierarztpraxis, eine 24-Stunden-Tierklinik oder den Giftnotruf anrufen. Löse niemals auf eigene Faust Erbrechen aus (z. B. mit Salzwasser!), ohne tierärztliche Anweisung."],
      ["Warum sind kleine Hunde bei Schokolade oder Xylit besonders gefährdet?", "Die toxische Dosis hängt vom Körpergewicht ab. Eine Menge Zartbitterschokolade oder ein einzelnes Xylit-Kaugummi, die bei einem 35-kg-Labrador vielleicht mild verlaufen, kann bei einem 3-kg-Chihuahua akut lebensbedrohlich sein."],
      ["Sind alle Nüsse für Hunde giftig?", "Besonders Macadamianüsse sind spezifisch giftig für Hunde, und verschimmelte Walnüsse können schwere Krämpfe auslösen. Ungesalzene Erdnüsse (ohne Xylit!) oder kleine Mengen Cashews sind in der Regel unbedenklich, aber sehr fettreich."],
    ] : [
      ["What should I do if my dog ate something toxic?", "Stay calm, grab the packaging or plant sample, note your dog's weight, the approximate amount and when it happened, and call your veterinarian, an emergency clinic or a pet poison helpline immediately. Never induce vomiting at home unless a vet explicitly instructs you to."],
      ["Why are toy and small breeds at higher risk from chocolate or xylitol?", "Toxicity scales with body weight. An amount of dark chocolate or a single xylitol gum that might cause mild symptoms in a 35 kg Labrador can be life-threatening to a 3 kg Chihuahua."],
      ["Are all nuts toxic to dogs?", "Macadamia nuts are specifically toxic to dogs, and mouldy walnuts can cause severe tremors. Plain unsalted peanuts (check labels for xylitol!) are generally non-toxic in small amounts, though high fat can upset sensitive stomachs."],
    ];
    const fq = faqBlock(faq, de ? "Giftige Lebensmittel & Pflanzen: häufige Fragen" : "Toxic foods & plants for dogs: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Giftige Lebensmittel & Pflanzen für Hunde (32 wichtige Gefahren)" : "Toxic Foods & Plants for Dogs: Searchable Lookup (32 Hazards)"}</h1>
  <p class="lede">${de
    ? "Schnelle Übersicht der wichtigsten giftigen Lebensmittel und Zimmer-/Gartenpflanzen für Hunde – durchsuchbar auf Deutsch, Englisch und botanisch, geordnet nach Dringlichkeit."
    : "Quickly search the 32 most important foods and household/garden plants toxic to dogs—filterable by foods vs. plants and severity level."}</p>
</header>

<section class="cons-banner">
  <strong>${de ? "Notfall-Hinweis: Im Verdachtsfall sofort tierärztlich anrufen" : "Emergency rule: Call a vet immediately if you suspect ingestion"}</strong>
  <p>${de
    ? "Diese Datenbank dient der Vorbeugung und schnellen Orientierung (Quellen: ASPCA Animal Poison Control & CliniTox Universität Zürich) und ersetzt niemals tierärztlichen Notfallrat. Löse niemals eigenständig Erbrechen aus (kein Salzwasser!)."
    : "This reference is for prevention and quick orientation (compiled from ASPCA Animal Poison Control & CliniTox Zurich) and is never a substitute for emergency veterinary care. Never induce vomiting at home unless a veterinarian instructs you to."}</p>
</section>

<div id="toxic-studio"></div>

${fq.html}
<script>window.TOXIC_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? "Giftige Lebensmittel & Pflanzen für Hunde: Interaktive Datenbank (32 Gefahren)"
      : "Toxic Foods & Plants for Dogs: Searchable Safety Lookup (32 Hazards)";
    const description = de
      ? "Was dürfen Hunde nicht fressen? Durchsuchbare Liste von 32 giftigen Lebensmitteln (Schokolade, Trauben, Xylit, Zwiebeln) und Pflanzen für Hunde nach Gefahrenstufe."
      : "What can't dogs eat? Search 32 major foods (chocolate, grapes, xylitol, onions) and house/garden plants toxic to dogs, sorted by emergency severity.";

    const opts = {
      url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/toxic-lab.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.9, "/toxic-foods-plants/");
    else emit(url, page(opts), 0.9);
  }
};
