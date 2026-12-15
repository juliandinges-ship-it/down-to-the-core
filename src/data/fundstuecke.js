// Fundstücke (0.5.119): beim Graben liegt manchmal etwas Besonderes im Boden. Die Chance hängt an der abgebauten MASSE (nicht am einzelnen Spatenstich):
// Löffel (wenige kg pro Stich) finden selten, Bohrer/Bagger/TBM viel öfter. Jedes Stück hat eine Tiefe (from..to in m), eine Seltenheit und einen Verkaufswert.
export const FIND_RATE = 1 / 2000; // erwartete Funde pro kg abgebautem Material (im passenden Tiefenbereich)
export const RARITY = {
  common: { w: 60, color: '#b8c0c8', name: { de: 'gewöhnlich', en: 'common' } },
  uncommon: { w: 28, color: '#6fcf7a', name: { de: 'ungewöhnlich', en: 'uncommon' } },
  rare: { w: 10, color: '#5aa9ff', name: { de: 'selten', en: 'rare' } },
  legend: { w: 2, color: '#ffb02e', name: { de: 'legendär', en: 'legendary' } },
};
// egg: schmaler Tiefenbereich, deshalb höheres Gewicht; once: gibt es nur ein einziges Mal
export const FINDS = [
  // Oberboden / Lehm
  { id: 'tonscherbe', from: 0, to: 15, r: 'common', v: 8, ic: '🏺', name: { de: 'Tonscherbe', en: 'Clay shard' }, text: { de: 'Ein Stück eines Kruges. Jemand hat hier vor langer Zeit Wasser geholt.', en: 'Part of a jug. Someone fetched water here long ago.' } },
  { id: 'rostmuenze', from: 0, to: 20, r: 'common', v: 15, ic: '🪙', name: { de: 'Rostige Münze', en: 'Rusty coin' }, text: { de: 'Das Gesicht darauf ist abgewetzt. Gekauft hat man damit sicher Brot.', en: 'The face is worn away. It surely once bought bread.' } },
  { id: 'hufeisen', from: 5, to: 30, r: 'uncommon', v: 25, ic: '🧲', name: { de: 'Hufeisen', en: 'Horseshoe' }, text: { de: 'Soll Glück bringen – mit der Öffnung nach oben.', en: 'Said to bring luck – open end up.' } },
  { id: 'lederball', from: 8, to: 14, r: 'rare', v: 90, ic: '⚽', egg: true, name: { de: 'Alter Lederfußball', en: 'Old leather football' }, text: { de: 'Hart wie ein Stein und doppelt so schwer. Der Torwart hat ihn damals nie gehalten.', en: 'Hard as a rock and twice as heavy. The keeper never saved this one.' } },
  { id: 'flaschenpost', from: 10, to: 35, r: 'rare', v: 120, ic: '🍾', name: { de: 'Flaschenpost', en: 'Message in a bottle' }, text: { de: 'Der Zettel ist unleserlich. Vielleicht stand dort nur „Hallo“.', en: 'The note is unreadable. Maybe it just said "hello".' } },
  // Sand / Kies / Sediment
  { id: 'muschel', from: 35, to: 100, r: 'common', v: 20, ic: '🐚', name: { de: 'Fossile Muschel', en: 'Fossil shell' }, text: { de: 'Hier war einmal Meer. Kaum zu glauben, so weit weg von jeder Küste.', en: 'This used to be sea. Hard to believe, so far from any coast.' } },
  { id: 'ammonit', from: 60, to: 150, r: 'uncommon', v: 90, ic: '🐌', name: { de: 'Ammonit', en: 'Ammonite' }, text: { de: 'Ein spiralförmiger Meeresbewohner, älter als jeder Dinosaurier-Film.', en: 'A spiral sea creature, older than any dinosaur movie.' } },
  { id: 'haizahn', from: 80, to: 150, r: 'rare', v: 260, ic: '🦈', name: { de: 'Fossiler Haizahn', en: 'Fossil shark tooth' }, text: { de: 'Handgroß und noch immer scharf. Gut, dass du ihn nur ausgegraben hast.', en: 'Hand-sized and still sharp. Good thing you only dug it up.' } },
  { id: 'ente', from: 100, to: 150, r: 'legend', v: 500, ic: '🦆', egg: true, once: true, name: { de: 'Quietsche-Ente', en: 'Rubber duck' }, text: { de: 'Wie kommt die hierher? Besser nicht darüber nachdenken. Quietsch.', en: 'How did this get here? Better not to think about it. Squeak.' } },
  // Kalkstein
  { id: 'seelilie', from: 150, to: 250, r: 'common', v: 60, ic: '🌿', name: { de: 'Seelilien-Stiel', en: 'Crinoid stem' }, text: { de: 'Sieht aus wie ein Stapel kleiner Räder – ein Tier, das wie eine Pflanze aussah.', en: 'Looks like a stack of tiny wheels – an animal that looked like a plant.' } },
  { id: 'trilobit', from: 150, to: 250, r: 'uncommon', v: 220, ic: '🪲', name: { de: 'Trilobit', en: 'Trilobite' }, text: { de: 'Ein Krebstier aus der Urzeit, in Stein gebannt, mit all seinen Segmenten.', en: 'A prehistoric crustacean frozen in stone, every segment intact.' } },
  { id: 'tropfstein', from: 170, to: 250, r: 'rare', v: 420, ic: '💧', name: { de: 'Tropfsteinbruchstück', en: 'Stalactite fragment' }, text: { de: 'Er braucht hundert Jahre für einen Zentimeter. Du hast ihn in einer Sekunde gefunden.', en: 'It takes a century to grow a centimetre. You found it in a second.' } },
  // Erz
  { id: 'grubenlampe', from: 250, to: 450, r: 'uncommon', v: 300, ic: '🔦', name: { de: 'Alte Grubenlampe', en: 'Old miner’s lamp' }, text: { de: 'Der Docht ist längst verbrannt. Wer sie getragen hat, kam nicht mehr zurück, um sie zu holen.', en: 'The wick burned out long ago. Whoever carried it never came back for it.' } },
  { id: 'helm', from: 250, to: 450, r: 'rare', v: 600, ic: '⛑️', name: { de: 'Verlorener Bergmannshelm', en: 'Lost miner’s helmet' }, text: { de: 'Eine Delle an der Seite. Hoffentlich nur vom Herumwerfen.', en: 'A dent on the side. Let’s hope it’s from throwing it around.' } },
  { id: 'nugget', from: 300, to: 450, r: 'rare', v: 900, ic: '🟡', name: { de: 'Nugget in Sonderform', en: 'Odd-shaped nugget' }, text: { de: 'Ein Klumpen Edelmetall, der aussieht wie ein kleines Tier. Du erkennst eine Maus.', en: 'A lump of precious metal shaped like a small animal. You see a mouse.' } },
  // Kristall
  { id: 'druse', from: 450, to: 700, r: 'uncommon', v: 700, ic: '💎', name: { de: 'Kristalldruse', en: 'Crystal geode' }, text: { de: 'Außen grau und unscheinbar, innen ein Funkeln wie ein Sternenhimmel.', en: 'Grey and plain outside, inside it sparkles like a starry sky.' } },
  { id: 'bergkristall', from: 450, to: 700, r: 'rare', v: 1400, ic: '🔮', name: { de: 'Riesiger Bergkristall', en: 'Giant rock crystal' }, text: { de: 'Klar wie Eis und glatt wie Glas. Das Licht bricht sich in allen Farben.', en: 'Clear as ice and smooth as glass. The light splits into every colour.' } },
  { id: 'stein42', from: 41, to: 43, r: 'legend', v: 420, ic: '🔢', egg: true, once: true, name: { de: 'Der Stein mit der 42', en: 'The stone with 42' }, text: { de: 'Die Antwort auf die Frage nach dem Leben, dem Universum und dem Rest. Jemand hat sie eingeritzt.', en: 'The answer to life, the universe and everything. Someone carved it.' } },
  // Tiefengestein / Vulkan
  { id: 'obsidian', from: 700, to: 1400, r: 'uncommon', v: 1500, ic: '🔺', name: { de: 'Obsidian-Pfeilspitze', en: 'Obsidian arrowhead' }, text: { de: 'Scharf wie Glas, von Hand geschlagen. Das hier muss jemand mal sehr vermisst haben.', en: 'Sharp as glass, knapped by hand. Someone must have missed this a lot.' } },
  { id: 'fulgurit', from: 700, to: 1000, r: 'rare', v: 2800, ic: '⚡', name: { de: 'Fulgurit (Blitzglas)', en: 'Fulgurite (lightning glass)' }, text: { de: 'Entstanden, als ein Blitz in den Sand fuhr. Eine Röhre aus Glas, in Sekunden geformt.', en: 'Formed when lightning struck sand. A tube of glass, shaped in seconds.' } },
  { id: 'lavabombe', from: 1000, to: 1400, r: 'rare', v: 3500, ic: '🌋', name: { de: 'Lavabombe mit Einschluss', en: 'Lava bomb with inclusion' }, text: { de: 'Beim Ausbruch in die Luft geschleudert, noch im Flug erstarrt. Innen glitzert etwas.', en: 'Thrown into the air by an eruption, frozen mid-flight. Something glitters inside.' } },
  // Mantel / Kern
  { id: 'meteorit', from: 1400, to: 2600, r: 'rare', v: 8000, ic: '☄️', name: { de: 'Meteoritenstück', en: 'Meteorite fragment' }, text: { de: 'Aus dem All, tief in der Erde. Wie es hierher kam, weiß niemand.', en: 'From space, deep in the Earth. Nobody knows how it got here.' } },
  { id: 'metall', from: 2000, to: 3000, r: 'legend', v: 25000, ic: '🧪', once: true, name: { de: 'Unbekanntes Metall', en: 'Unknown metal' }, text: { de: 'Es steht in keiner Tabelle. Es ist warm, obwohl es keiner erwärmt.', en: 'It is in no table. It is warm although nothing heats it.' } },
  { id: 'leuchtprobe', from: 2600, to: 3000, r: 'legend', v: 60000, ic: '🌟', once: true, name: { de: 'Leuchtende Probe', en: 'Glowing sample' }, text: { de: 'Sie leuchtet leise von selbst. Es gibt sie nicht – und trotzdem liegt sie in deiner Hand.', en: 'It glows softly on its own. It cannot exist – and yet it lies in your hand.' } },
  // Kleiner Knochen zum Schmunzeln
  { id: 'knochen', from: 3, to: 20, r: 'uncommon', v: 12, ic: '🦴', egg: true, name: { de: 'Vergrabener Knochen', en: 'Buried bone' }, text: { de: 'Ein Kauknochen. Hier hat jemand wohl etwas für schlechte Zeiten versteckt – und es vergessen.', en: 'A chew bone. Somebody hid it for hard times – and forgot.' } },
];
export const findById = (id) => FINDS.find((f) => f.id === id);

// Wertfunde (0.5.128): Münzen, Nuggets, Edelsteine. Selten, aber sofort Geld – sie landen nicht in der Sammlung, nur in einem Zähler.
// Eigener Wurf je abgebautem kg (WERT_RATE), unabhängig von den Fundstücken; gleiche Tiefen-/Seltenheitslogik.
export const WERT_RATE = 1 / 7000;
export const WERT = [
  { id: 'silbermuenze', from: 3, to: 120, r: 'common', v: 80, ic: '🪙', name: { de: 'Silbermünze', en: 'Silver coin' } },
  { id: 'goldmuenze', from: 8, to: 250, r: 'uncommon', v: 350, ic: '🥇', name: { de: 'Goldmünze', en: 'Gold coin' } },
  { id: 'silbernugget', from: 80, to: 700, r: 'common', v: 220, ic: '⚪', name: { de: 'Silbernugget', en: 'Silver nugget' } },
  { id: 'goldnugget', from: 120, to: 1000, r: 'uncommon', v: 700, ic: '🟡', name: { de: 'Goldnugget', en: 'Gold nugget' } },
  { id: 'goldnuggetgross', from: 300, to: 1500, r: 'rare', v: 2500, ic: '🌕', name: { de: 'Großes Goldnugget', en: 'Large gold nugget' } },
  { id: 'platinnugget', from: 600, to: 2000, r: 'rare', v: 6000, ic: '⬜', name: { de: 'Platinnugget', en: 'Platinum nugget' } },
  { id: 'rohdiamant', from: 800, to: 2600, r: 'legend', v: 15000, ic: '💠', name: { de: 'Rohdiamant', en: 'Rough diamond' } },
];
