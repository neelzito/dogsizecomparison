/*
 * Interactive Dog Body Language, Calming Signals, Canine Pain Checklist &
 * Bite-Safety Quiz Lab (/body-language/ & /de/koerpersprache/).
 */
const L = require("./lib");
const D = require("./de/lang");
const { esc, crumbs, page, faqBlock } = L;

const MOODS = [
  { id: "relaxed", color: "#15803d", en: "Relaxed / friendly", de: "Entspannt / freundlich" },
  { id: "alert",   color: "#2f6db5", en: "Alert / curious",    de: "Aufmerksam / neugierig" },
  { id: "stress",  color: "#c2621a", en: "Calming / stressed", de: "Beschwichtigung / Stress" },
  { id: "warning", color: "#b91c1c", en: "Warning / space!",   de: "Warnung / Abstand!" },
];

const POSTURES = [
  {
    id: "relaxed", mood: "relaxed", earDeg: 8, mouth: "open", eye: "soft",
    en: { name: "Soft & relaxed", summary: "Loose ears, soft eyes, slightly open mouth", detail: "Body weight is loose and wiggly, ears sit in their natural breed position, eyes are almond-shaped and soft, and the mouth may hang slightly open in a relaxed 'dog smile'. This is the baseline green light for gentle interaction if the dog approaches you willingly." },
    de: { name: "Weich & entspannt", summary: "Lockere Ohren, weicher Blick, leicht geöffnetes Maul", detail: "Der ganze Körper wirkt geschmeidig, die Ohren liegen in ihrer natürlichen Rassehaltung, die Augen blicken weich und das Maul ist leicht geöffnet. Das ist das grüne Licht für ruhigen Kontakt, wenn der Hund von selbst herankommt." },
  },
  {
    id: "alert", mood: "alert", earDeg: -16, mouth: "closed", eye: "wide",
    en: { name: "Alert & focused", summary: "Ears pitched forward, mouth closed, leaning in", detail: "The dog has noticed a squirrel, another dog or an unfamiliar person. Forward ears and a closed mouth mean high focus—not yet aggression, nor automatic friendliness. Pause and read whether the body softens or stiffens next." },
    de: { name: "Aufmerksam & fokussiert", summary: "Ohren nach vorn, geschlossenes Maul, gespannte Haltung", detail: "Der Hund hat einen Reiz (z. B. einen anderen Hund oder ein Geräusch) fixiert. Nach vorn gerichtete Ohren und geschlossenes Maul bedeuten volle Konzentration – noch keine Aggression, aber auch keine Einladung zum Streicheln." },
  },
  {
    id: "appease", mood: "stress", earDeg: 38, mouth: "lick", eye: "whale",
    en: { name: "Uncomfortable / appeasing", summary: "Ears pinned back, lip lick, whale eye", detail: "Ears pulled flat back against the skull, showing the whites of the eyes ('whale eye') and quick tongue flicks are polite canine requests for more space—commonly misread as 'guilt' or 'cute'. Back off immediately and give the dog room." },
    de: { name: "Unwohl / beschwichtigend", summary: "Angelegte Ohren, Züngeln, „Whale Eye“ (Augenweiß)", detail: "Flach angelegte Ohren, sichtbares Augenweiß („Whale Eye“) und kurzes Züngeln über die Nase sind höfliche Bitten um mehr Abstand – oft fälschlich als „schlechtes Gewissen“ gedeutet. Sofort Druck rausnehmen und Abstand geben." },
  },
  {
    id: "freeze", mood: "warning", earDeg: -6, mouth: "tight", eye: "hard",
    en: { name: "Hard stare & stiff freeze", summary: "Still body, fixed stare, tight lips", detail: "A sudden freeze with a closed, tense mouth and unblinking 'hard eye' is one of the highest-priority pre-bite warnings—often happening seconds before a snap if someone keeps leaning over the dog or reaching for a bowl/toy." },
    de: { name: "Einfrieren & Fixieren („Freeze“)", summary: "Starrer Körper, harter Blick, gepresste Lefzen", detail: "Plötzliches Erstarren mit angespanntem Maul und starrem Blick ist eines der wichtigsten Warnsignale kurz vor einem Schnappen – etwa wenn sich jemand weiter über den Hund beugt oder nach Napf/Spielzeug greift." },
  },
  {
    id: "snarl", mood: "warning", earDeg: 28, mouth: "snarl", eye: "hard",
    en: { name: "Lip lift, growl or snarl", summary: "Wrinkled muzzle, exposed teeth, deep warning", detail: "A growl or bared teeth is clear communication saying 'stop now'. Never punish a growl—suppressing warnings creates a dog that skips straight to biting without warning. Calmly increase distance and remove the trigger." },
    de: { name: "Zähnefletschen & Knurren", summary: "Gekräuselter Nasenrücken, gezeigte Zähne, klare Warnung", detail: "Knurren oder Lefzenhochziehen bedeutet unmissverständlich: „Stopp, geh weg!“ Knurren niemals bestrafen – wer Warnungen unterdrückt, riskiert einen Hund, der künftig ohne Vorwarnung schnappt. Ruhig Abstand vergrößern." },
  },
];

const SIGNALS = [
  { mood: "relaxed", en: { part: "Posture", name: "Play bow", meaning: "Invitation to friendly play", detail: "Front elbows dropped to the ground, rump up, loose sweeping tail. A universal dog signal meaning 'everything that follows is play'." }, de: { part: "Körperhaltung", name: "Spielverbeugung (Play Bow)", meaning: "Einladung zum freundlichen Spiel", detail: "Vorderkörper tief, Hinterteil hoch, locker wedelnde Rute – das universelle Hundesignal für „alles, was jetzt folgt, ist Spiel“." } },
  { mood: "relaxed", en: { part: "Tail", name: "Loose helicopter / curved wag", meaning: "Genuine comfort and happy greeting", detail: "Whole hips sway with a relaxed mid-height wag. Contrast this with a stiff, high, fast-vibrating wag, which signals arousal rather than friendliness." }, de: { part: "Rute", name: "Lockeres Wedeln mit ganzer Hüfte", meaning: "Echte Freude und Entspannung", detail: "Die ganze Hinterhand schwingt locker mit. Wichtig: Nicht jedes Wedeln ist freundlich – eine steif hochgestellte, schnell zitternde Rute zeigt Erregung!" } },
  { mood: "relaxed", en: { part: "Body", name: "Curved 'C-shape' approach", meaning: "Polite, non-confrontational greeting", detail: "Well-socialised dogs approach people and other dogs in a gentle arc rather than charging straight head-on." }, de: { part: "Bewegung", name: "Bogenförmige Annäherung", meaning: "Höfliche, deeskalierende Begrüßung", detail: "Gut sozialisierte Hunde laufen andere Hunde und Menschen im leichten Bogen an statt frontal und geradlinig." } },
  { mood: "alert", en: { part: "Tail", name: "High, stiff, fast 'flag' wag", meaning: "High arousal — watch closely!", detail: "A common myth is that a wagging tail always means a happy dog. A stiff, upright tail ticking quickly at the tip signals tension or territorial arousal." }, de: { part: "Rute", name: "Hoch aufgestellte, steif wedelnde Rute", meaning: "Hohe Erregung – genau beobachten!", detail: "Ein häufiger Irrtum: Wedeln heißt nicht automatisch Freude. Eine steif hochgetragene, schnell zuckende Rute zeigt Anspannung oder Imponierverhalten." } },
  { mood: "alert", en: { part: "Coat", name: "Raised hackles (piloerection)", meaning: "Involuntary adrenaline spike", detail: "Hair standing along the shoulders or spine is an automatic nervous-system reflex (like human goosebumps) triggered by excitement, surprise, fear or alertness—not automatically aggression." }, de: { part: "Fell", name: "Aufgestellte Nackenhaare (Bürste)", meaning: "Unwillkürlicher Adrenalinschub", detail: "Aufgestelltes Fell am Rücken (Piloerektion) ist wie menschliche Gänsehaut ein Reflex auf Aufregung, Unsicherheit oder Überraschung – nicht automatisch Aggression." } },
  { mood: "stress", en: { part: "Eyes", name: "Whale eye (half-moon eye)", meaning: "Anxious discomfort — wants space", detail: "Head turned slightly away while eyes track you sideways, exposing a crescent of white sclera. Very common when a dog is hugged or cornered while chewing." }, de: { part: "Augen", name: "Whale Eye (sichtbares Augenweiß)", meaning: "Unbehagen – wünscht sich Abstand", detail: "Der Kopf dreht sich weg, die Augen behalten dich seitlich im Blick, sodass eine weiße Sichel sichtbar wird. Häufig beim Umarmen oder Bedrängen." } },
  { mood: "stress", en: { part: "Mouth", name: "Quick lip / nose licking", meaning: "Calming signal (stress relief)", detail: "Brief tongue flicks over the nose when no food is present signal mild stress or a polite request to slow down." }, de: { part: "Maul", name: "Kurzes Züngeln / Naselecken", meaning: "Beschwichtigungssignal bei Stress", detail: "Schnelles Über-die-Nase-Lecken ohne Futter in der Nähe zeigt Anspannung und die Bitte, den Druck herauszunehmen." } },
  { mood: "stress", en: { part: "Mouth", name: "Out-of-context yawning", meaning: "Self-soothing under tension", detail: "A wide yawn in a vet waiting room, during training frustration or when hugged is a classic calming signal rather than sleepiness." }, de: { part: "Maul", name: "Gähnen ohne Müdigkeit", meaning: "Stressabbau und Beschwichtigung", detail: "Ausgiebiges Gähnen im Wartezimmer, bei Überforderung oder engen Umarmungen baut Spannung ab – kein Zeichen von Langeweile." } },
  { mood: "stress", en: { part: "Body", name: "Shake-off (when dry)", meaning: "Resetting after stress", detail: "Shaking from head to tail after an intense greeting, vet exam or hug helps the dog literally 'shake off' residual tension." }, de: { part: "Körper", name: "Trockenes Abschütteln", meaning: "Anspannung abschütteln („Reset“)", detail: "Schüttelt sich ein trockener Hund nach einer engen Hundebegegnung oder Tierarztuntersuchung, baut er damit Stress ab." } },
  { mood: "stress", en: { part: "Posture", name: "Belly roll with tucked tail", meaning: "Appeasement — NOT always asking for belly rubs", detail: "A relaxed dog rolling onto their back with loose legs wants a rub; a tense dog with a tightly tucked tail, whale eye and stiff paws is saying 'please don't hurt me'." }, de: { part: "Körperhaltung", name: "Auf-den-Rücken-Rollen mit eingeklemmter Rute", meaning: "Unterwerfung – nicht immer Einladung zum Streicheln", detail: "Ein entspannter Hund räkelt sich locker; klemmt der Hund die Rute fest ein und zeigt Whale Eye, signalisiert er Unsicherheit und bittet um Ruhe." } },
  { mood: "stress", en: { part: "Posture", name: "Sudden ground sniffing / turning away", meaning: "Polite cut-off signal", detail: "Intentionally turning head or flank away and pretending to sniff the grass is a dog's way of saying 'I don't want conflict'." }, de: { part: "Verhalten", name: "Kopf abwenden & Demonstratives Schnüffeln", meaning: "Höfliches Deeskalationssignal", detail: "Bewusstes Wegdrehen oder plötzliches Bodenschnüffeln signalisiert Artgenossen und Menschen: „Ich will keinen Streit.“" } },
  { mood: "warning", en: { part: "Body", name: "Stiff freeze over food or toy", meaning: "Resource guarding warning", detail: "Hunching over a bone/bowl, freezing motionless and staring sideways means do not reach in with bare hands. Trade up with a higher-value treat tossed a metre away." }, de: { part: "Körper", name: "Erstarren über Napf oder Kauknochen", meaning: "Ressourcenverteidigung – nicht zugreifen!", detail: "Über Beute beugen, erstarren und seitlich fixieren warnt vor Wegnehmen. Niemals einfach zugreifen, sondern ruhiges Tauschgeschäft trainieren." } },
  { mood: "warning", en: { part: "Tail", name: "Tightly tucked tail under belly", meaning: "Fear — high defensive snap risk if cornered", detail: "A frightened dog backed into a corner or trapped on a tight leash may bite defensively simply to make the threat move away." }, de: { part: "Rute", name: "Fest unter den Bauch geklemmte Rute", meaning: "Angst – bei Bedrängnis droht Abwehrbiss", detail: "Ein verängstigter Hund, der in die Enge getrieben oder festgehalten wird, kann aus reiner Notwehr schnappen." } },
  { mood: "warning", en: { part: "Mouth", name: "Air snap (muzzle punch)", meaning: "Final warning before contact", detail: "A fast snap into the air without touching skin shows deliberate bite inhibition—the dog is trying NOT to hurt you, so stop whatever you're doing immediately." }, de: { part: "Maul", name: "Luftschnappen (Abschnappen)", meaning: "Letzte deutliche Warnung vor Biss", detail: "Schnelles Schnappen in die Luft ohne Hautkontakt zeigt bewusste Beißhemmung – der Hund will nicht verletzen, fordert aber sofortigen Rückzug." } },
];

const PAIN_UNITS = [
  { id: "posture", en: { name: "Posture & movement", s0: "Moves freely, stretches comfortably, lies down and rises smoothly.", s1: "Mild stiffness after rest, slower on stairs or reluctant to jump into the car.", s2: "Hunched back, 'praying position' (abdomen pain), limping or refusing to move." }, de: { name: "Haltung & Bewegung", s0: "Bewegt sich frei, streckt sich locker, steht flüssig auf.", s1: "Leichte Steifheit nach dem Liegen, zögert bei Treppen oder Sprüngen.", s2: "Aufgekrümmter Rücken, „Gebetsstellung“ (Bauchschmerz), deutliches Lahmen oder Bewegungsunlust." } },
  { id: "face", en: { name: "Facial tension & eyes", s0: "Soft eyes, relaxed brow and jaw.", s1: "Slightly furrowed brow, squinting or intermittently withdrawn gaze.", s2: "Glazed or wide anxious eyes, squinted lids, tightly drawn-back lips or panting at rest." }, de: { name: "Mimik & Augen", s0: "Weicher Blick, entspannte Stirn und Kiefer.", s1: "Leicht gerunzelte Stirn, gelegentliches Zukneifen oder matter Blick.", s2: "Schmerzverzerrter/starrer Blick, zugekniffene Augen, straffe Lefzen oder starkes Hecheln in Ruhe." } },
  { id: "touch", en: { name: "Response to gentle touch", s0: "Welcomes normal petting over back, ears, paws and belly.", s1: "Tenses up, moves away or licks lips when a specific area is touched.", s2: "Flinches, yelps, snaps defensively or guards a body part when approached." }, de: { name: "Reaktion auf Berührung", s0: "Lässt sich an Rücken, Ohren, Pfoten und Bauch entspannt anfassen.", s1: "Spannt sich an, weicht aus oder züngelt beim Berühren einer bestimmten Stelle.", s2: "Zuckt zurück, jault auf oder schnappt abwehrend bei Annäherung an die schmerzende Region." } },
  { id: "behaviour", en: { name: "Social mood & restlessness", s0: "Normal interest in walks, family, play and food.", s1: "Unusually quiet, hiding, clinging closely or pacing at night.", s2: "Complete withdrawal, sudden irritability/aggression, whining or refusing food." }, de: { name: "Verhalten & Unruhe", s0: "Normales Interesse an Spaziergängen, Spiel, Familie und Futter.", s1: "Ungewöhnlich ruhig, zieht sich zurück, sucht ständig Nähe oder wandert nachts umher.", s2: "Starker Rückzug, plötzliche Reizbarkeit, Wimmern oder Futterverweigerung." } },
  { id: "licking", en: { name: "Focused licking or guarding", s0: "Normal brief grooming only.", s1: "Repeatedly licking one joint, paw or flank.", s2: "Obsessive licking/chewing of one spot (creating red sores) or holding a paw off the ground." }, de: { name: "Lecken & Schonhaltung", s0: "Nur normale, kurze Fellpflege.", s1: "Wiederholtes Belecken eines einzelnen Gelenks, einer Pfote oder der Flanke.", s2: "Zwanghaftes Belecken/Beknabbern einer Stelle oder dauerhaftes Entlasten einer Gliedmaße." } },
];

const QUIZ = [
  {
    en: { q: "A child hugs a family dog around the neck. The dog turns its head away, shows the whites of its eyes (whale eye) and licks its lips. What is the dog saying?", opts: ["It loves the hug and feels affectionate", "It is uncomfortable and politely asking for space — stop the hug now", "It is feeling guilty about something earlier"], ans: 1, exp: "Head-turning, whale eye and lip-licking are classic canine calming/stress signals. Most dogs dislike tight hugs around the neck; giving space prevents escalation to a bite." },
    de: { q: "Ein Kind umarmt den Familienhund fest um den Hals. Der Hund dreht den Kopf weg, zeigt Augenweiß („Whale Eye“) und leckt sich kurz über die Nase. Was bedeutet das?", opts: ["Er genießt die Umarmung sehr", "Er fühlt sich unwohl und bittet höflich um Abstand – Umarmung sofort lösen", "Er hat ein schlechtes Gewissen"], ans: 1, exp: "Kopfwegdrehen, Whale Eye und Züngeln sind klassische Beschwichtigungssignale. Viele Hunde empfinden feste Umarmungen als bedrohlich – sofort Abstand geben beugt Beißunfällen vor." },
  },
  {
    en: { q: "An unfamiliar dog on a leash stands very upright with a stiff, high tail wagging rapidly only at the tip and a closed mouth staring straight ahead. Is it safe to walk up and pet it?", opts: ["Yes — a wagging tail always means a friendly dog", "No — a high, stiff, fast wag signals high arousal or tension, not relaxation", "Yes, as long as you reach over its head quickly"], ans: 1, exp: "Tail wagging signals arousal, not automatically friendliness. Always look for a loose, wiggly body and ask the owner first before greeting any dog." },
    de: { q: "Ein fremder Hund an der Leine steht hoch aufgerichtet, hat ein geschlossenes Maul, fixiert starr und seine steif hochgestellte Rute zittert schnell an der Spitze. Darf man ihn einfach streicheln?", opts: ["Ja – Wedeln bedeutet immer Freude", "Nein – eine steife, hohe, schnell wedelnde Rute zeigt hohe Erregung/Anspannung", "Ja, am besten direkt von oben über den Kopf streicheln"], ans: 1, exp: "Wedeln zeigt Erregung, nicht automatisch Freundlichkeit. Immer auf einen lockeren Gesamtkörper achten und zuerst die Halterin oder den Halter fragen." },
  },
  {
    en: { q: "A dog suddenly growls when someone reaches toward its chew bone. What is the safest response?", opts: ["Scold or punish the dog firmly so it never growls again", "Pause, step back to give space, and later work on safe trade-up training", "Grab the bone quickly to show who is boss"], ans: 1, exp: "Punishing a growl removes the dog's warning system without fixing its fear of losing the item—leading to bites without warning. Respect the warning and work with positive trade-up exercises." },
    de: { q: "Ein Hund knurrt plötzlich, als jemand nach seinem Kauknochen greift. Was ist die sicherste Reaktion?", opts: ["Den Hund streng für das Knurren bestrafen", "Sofort innehalten, Abstand geben und später ruhiges Tauschtraining aufbauen", "Den Knochen blitzschnell wegreißen, um Dominanz zu zeigen"], ans: 1, exp: "Wer Knurren bestraft, schaltet das Warnsystem ab – der Hund schnappt dann künftig ohne Vorwarnung. Warnung respektieren und mit positiven Tauschgeschäften trainieren." },
  },
  {
    en: { q: "You want to greet a friendly-looking dog whose owner just said 'yes, you can say hello'. Where is the best place to pet the dog first?", opts: ["Pat the top of its head from directly above", "Stand slightly sideways, let the dog approach you, and pet its chest or shoulder", "Kneel face-to-face inches from its nose"], ans: 1, exp: "Reaching over the top of a dog's head or looming face-to-face feels intimidating to many dogs. Offering a sideways stance and petting the chest or shoulder lets the dog stay comfortable and opt out." },
    de: { q: "Die Halterin erlaubt dir, ihren entspannten Hund zu begrüßen. Wie begrüßt du ihn am hundegerechtesten?", opts: ["Direkt von oben auf den Kopf klopfen", "Leicht seitlich bleiben, den Hund herankommen lassen und sanft an Brust oder Schulter kraulen", "Gesicht ganz nah an seine Schnauze halten"], ans: 1, exp: "Von oben über den Kopf greifen oder direktes Frontal-Anstarren verunsichert viele Hunde. Seitlich stehen und an Brust/Schulter streicheln lässt dem Hund die Wahl." },
  },
  {
    en: { q: "A previously gentle senior dog suddenly snaps when its lower back is brushed. What should you check first?", opts: ["Assume it has become stubborn and train harder", "Schedule a veterinary exam to rule out arthritis, spine pain or injury", "Ignore it — all senior dogs get grumpy"], ans: 1, exp: "Sudden touch sensitivity or uncharacteristic snapping is one of the strongest signs of hidden musculoskeletal or dental pain in dogs." },
    de: { q: "Ein bisher sehr sanfter älterer Hund schnappt plötzlich, als sein unterer Rücken gebürstet wird. Was solltest du zuerst tun?", opts: ["Von Sturheit ausgehen und strenger trainieren", "Tierärztlich auf Schmerzen (z. B. Arthrose, Rücken, Spondylose) untersuchen lassen", "Ignorieren – alte Hunde sind eben mürrisch"], ans: 1, exp: "Plötzliche Berührungsempfindlichkeit oder untypisches Schnappen gehören zu den häufigsten Anzeichen für versteckte Schmerzen." },
  },
  {
    en: { q: "A dog rolls onto its back with a tightly tucked tail, stiff paws and whale eye as a larger dog approaches. What does this posture mean?", opts: ["It is begging for a vigorous belly rub", "It is offering appeasement and asking the approaching dog to stay gentle and back off", "It is preparing to chase the other dog"], ans: 1, exp: "A tense belly-roll with tucked tail is an appeasement gesture ('I'm no threat, please give me space'), unlike a loose, wiggly roll-over on the sofa." },
    de: { q: "Ein Hund legt sich vor einem großen fremden Hund auf den Rücken, klemmt die Rute fest ein und zeigt Whale Eye. Was bedeutet das?", opts: ["Er bettelt um intensives Bauchkraulen", "Er beschwichtigt und bittet um Zurückhaltung und Abstand", "Er fordert zum wilden Jagdspiel auf"], ans: 1, exp: "Ein angespanntes Auf-den-Rücken-Rollen mit eingeklemmter Rute ist eine deutliche Beschwichtigungsgeste – kein Zeichen von Entspannung." },
  },
];

module.exports = function buildBodyLanguage({ emit, emitDe }) {
  for (const lang of ["en", "de"]) {
    const de = lang === "de";
    const url = de ? "/de/koerpersprache/" : "/body-language/";
    const cr = crumbs(de ? [["/de/", "Start"], [url, "Körpersprache & Sicherheit"]] : [["/", "Home"], [url, "Body language & safety"]]);

    const payload = {
      moods: MOODS.map((m) => ({ id: m.id, color: m.color, label: de ? m.de : m.en })),
      postures: POSTURES.map((p) => ({ id: p.id, mood: p.mood, earDeg: p.earDeg, mouth: p.mouth, eye: p.eye, ...(de ? p.de : p.en) })),
      signals: SIGNALS.map((s) => ({ mood: s.mood, ...(de ? s.de : s.en) })),
      pain: PAIN_UNITS.map((u) => ({ id: u.id, ...(de ? u.de : u.en) })),
      quiz: QUIZ.map((q) => (de ? q.de : q.en)),
    };

    const faq = de ? [
      ["Bedeutet Schwanzwedeln immer, dass ein Hund freundlich ist?", "Nein. Wedeln zeigt zunächst nur Erregung an. Erst im Zusammenspiel mit weichem Körper, lockerer Rutenhaltung auf mittlerer Höhe und entspanntem Gesicht bedeutet es echte Freundlichkeit."],
      ["Was sind Beschwichtigungssignale (Calming Signals) beim Hund?", "Feine Signale wie kurzes Züngeln über die Nase, Gähnen ohne Müdigkeit, Kopfwegdrehen, Blinzeln, langsames Bogenlaufen oder Whale Eye. Hunde nutzen sie, um Konflikte zu vermeiden und um mehr Abstand zu bitten."],
      ["Warum darf man Knurren nicht bestrafen?", "Knurren ist ein wichtiges Sicherheitsventil. Wird es bestraft, verschwindet nicht die Angst oder Überforderung des Hundes, sondern nur die Vorwarnung."],
    ] : [
      ["Does a wagging tail always mean a friendly dog?", "No. Tail wagging indicates emotional arousal, not automatically friendliness. Look for a loose, wiggly body and soft face rather than a stiff, high, rapidly vibrating tail."],
      ["What are canine calming signals?", "Subtle behaviours—such as quick lip licks, out-of-context yawning, whale eye, turning the head away, sniffing the ground or curving an approach—used by dogs to defuse tension and politely request more space."],
      ["Why shouldn't you punish a dog for growling?", "A growl is a dog's safety alarm. Punishing it doesn't remove the underlying fear or pain—it only teaches the dog to skip the warning next time."],
    ];
    const fq = faqBlock(faq, de ? "Hundeverhalten & Körpersprache: häufige Fragen" : "Dog body language & bite safety: common questions");

    const body = `${cr.html}
<header class="page-head">
  <h1>${de ? "Körpersprache des Hundes, Beschwichtigungssignale & Beißprävention" : "Dog Body Language, Calming Signals & Bite-Safety Lab"}</h1>
  <p class="lede">${de
    ? "Lerne die 5 wichtigsten Gesichts- und Ohrenstellungen, 14 Körpersprache-Signale, frühe Schmerzzeichen und teste dein Wissen im interaktiven Sicherheits-Quiz für Familien."
    : "Explore 5 core facial & ear postures, 14 calming and warning signals, early canine pain cues, and test your eye with our interactive family bite-safety quiz."}</p>
</header>

<div id="body-language-studio"></div>

${fq.html}
<script>window.BODY_LANG_DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};</script>`;

    const title = de
      ? "Körpersprache des Hundes verstehen: Beschwichtigungssignale, Schmerzzeichen & Quiz"
      : "Dog Body Language Decoder: Calming Signals, Pain Cues & Bite-Safety Quiz";
    const description = de
      ? "Interaktiver Ratgeber zur Körpersprache beim Hund: Whale Eye, Züngeln, Rutenhaltung, Schmerzzeichen erkennen und Familien-Quiz zur sicheren Hundebegegnung."
      : "Interactive guide to reading dog body language: whale eye, lip licking, tail carriage, early canine pain signs and a practical bite-safety quiz.";

    const opts = {
      url, current: de ? "/de/ratgeber/" : "/articles/", title, description, body,
      ld: [cr.ld, fq.ld],
      scripts: ["/js/body-language-lab.js"],
    };
    if (de) emitDe(url, D.page(opts), 0.85, "/body-language/");
    else emit(url, page(opts), 0.85);
  }
};
