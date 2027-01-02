// Masterkatalog. `status`: 'aktiv' (in dieser Version spielbar) | 'geplant'.
// Werte sind vorläufig und werden im Balancing angepasst.

import { worldPlus } from './welten.js';
import { worked } from '../game/betrieb.js';
// Materialien: price €/kg, hardness (Werkzeug-Härte nötig), color (Ladung/Haufen), region (Tiefe, s. REGIONS).
const mat = (de, en, price, hardness, color) => ({ name: { de, en }, price, hardness, color, status: 'aktiv' });
export const MATERIALS = {
  erde: mat('Erde', 'Soil', 0.25, 1, '#6b4a2f'),
  lehm: mat('Lehm', 'Clay', 0.40, 2, '#a0623a'),
  feldstein: mat('Feldstein', 'Fieldstone', 1, 3, '#8a8a86'),
  sand: mat('Sand', 'Sand', 0.55, 2, '#c9b27c'),
  kies: mat('Kies', 'Gravel', 0.75, 2, '#9a8f80'),
  sandstein: mat('Sandstein', 'Sandstone', 1.4, 4, '#b98d5a'),
  schiefer: mat('Schiefer', 'Slate', 1.8, 4, '#4b5058'),
  kohle: mat('Kohle', 'Coal', 3.5, 4, '#232323'),
  kalkstein: mat('Kalkstein', 'Limestone', 2.5, 5, '#d9d4c4'),
  kupfererz: mat('Kupfererz', 'Copper ore', 7, 5, '#b4633a'),
  erzgestein: mat('Erzgestein', 'Ore rock', 3, 6, '#6b5a4e'),
  eisenerz: mat('Eisenerz', 'Iron ore', 6, 6, '#8c4a33'),
  bleierz: mat('Bleierz', 'Lead ore', 8, 6, '#59606b'),
  zinnerz: mat('Zinnerz', 'Tin ore', 9, 6, '#a8a9ad'),
  zinkerz: mat('Zinkerz', 'Zinc ore', 10, 6, '#8fa3ad'),
  nickelerz: mat('Nickelerz', 'Nickel ore', 14, 6, '#8a8f6b'),
  quarzgestein: mat('Quarzgestein', 'Quartz rock', 6, 7, '#c8c6c2'),
  quarz: mat('Quarz', 'Quartz', 16, 7, '#eceef0'),
  silbererz: mat('Silbererz', 'Silver ore', 30, 7, '#c0c4c8'),
  amethyst: mat('Amethyst', 'Amethyst', 45, 7, '#8a5cc8'),
  topas: mat('Topas', 'Topaz', 70, 7, '#e8b04a'),
  granit: mat('Granit', 'Granite', 9, 8, '#8d8580'),
  golderz: mat('Golderz', 'Gold ore', 130, 8, '#d4af37'),
  smaragd: mat('Smaragd', 'Emerald', 160, 8, '#2e9e5b'),
  basalt: mat('Basalt', 'Basalt', 14, 9, '#3a3a3c'),
  schwefel: mat('Schwefel', 'Sulphur', 35, 9, '#e2d23c'),
  obsidian: mat('Obsidian', 'Obsidian', 50, 9, '#1b1622'),
  saphir: mat('Saphir', 'Sapphire', 260, 9, '#2a52be'),
  rubin: mat('Rubin', 'Ruby', 320, 9, '#c2183a'),
  mantelgestein: mat('Mantelgestein', 'Mantle rock', 25, 10, '#6e4b3a'),
  platin: mat('Platin', 'Platinum', 420, 10, '#dfe2e5'),
  diamant: mat('Diamant', 'Diamond', 900, 10, '#c9f1ff'),
  kernschlacke: mat('Kernschlacke', 'Core slag', 60, 11, '#7a2e12'),
  magmakristall: mat('Magma-Kristall', 'Magma crystal', 1600, 11, '#ff6a1a'),
  kernmetall: mat('Kernmetall', 'Core metal', 5000, 12, '#f3c14b'),
  schotter: mat('Schotter', 'Gravel', 0.8, 1, '#8b857c'),
  // Barren (0.5.110): aus dem Schmelzofen, pro kg doppelt so teuer wie das Erz (100 kg Erz → 80 kg Barren = +60 %)
  eisenbarren: mat('Eisenbarren', 'Iron bars', 12, 1, '#a8a8aa'),
  kupferbarren: mat('Kupferbarren', 'Copper bars', 14, 1, '#c9733f'),
  zinnbarren: mat('Zinnbarren', 'Tin bars', 18, 1, '#c9cacd'),
  bleibarren: mat('Bleibarren', 'Lead bars', 16, 1, '#6f7580'),
  zinkbarren: mat('Zinkbarren', 'Zinc bars', 20, 1, '#a9bcc6'),
  nickelbarren: mat('Nickelbarren', 'Nickel bars', 28, 1, '#b3b58c'),
  silberbarren: mat('Silberbarren', 'Silver bars', 60, 1, '#dfe3e8'),
  goldbarren: mat('Goldbarren', 'Gold bars', 260, 1, '#f0c93c'),
  platinbarren: mat('Platinbarren', 'Platinum bars', 840, 1, '#eef0f2'),
  grundgestein: mat('Erdkern (Boden)', 'Core floor', 0, 99, '#3d3d3d'),
  // poor ores near the surface (0.5.278), at the end because the order of this list drives the daily prices
  raseneisen: mat('Raseneisenerz', 'Bog iron ore', 1.5, 3, '#9c5228'),
  malachit: mat('Malachit (Kupfererz)', 'Malachite (copper ore)', 2.2, 3, '#2f9a72'),
};

// Regionen von oben nach unten (Tiefe in m unter der ursprünglichen Oberfläche).
export const REGIONS = [
  { id: 'oberboden', name: { de: 'Oberboden', en: 'Topsoil' }, to: 10 },
  { id: 'lehm', name: { de: 'Lehmregion', en: 'Clay region' }, to: 35 },
  { id: 'sandkies', name: { de: 'Sand- und Kiesregion', en: 'Sand & gravel region' }, to: 80 },
  { id: 'sediment', name: { de: 'Sedimentgestein', en: 'Sedimentary rock' }, to: 150 },
  { id: 'kalk', name: { de: 'Kalksteinregion', en: 'Limestone region' }, to: 250 },
  { id: 'erz', name: { de: 'Erzregion', en: 'Ore region' }, to: 450 },
  { id: 'kristall', name: { de: 'Kristallregion', en: 'Crystal region' }, to: 700 },
  { id: 'tiefe', name: { de: 'Tiefengestein', en: 'Deep rock' }, to: 1000 },
  { id: 'vulkan', name: { de: 'Vulkanregion', en: 'Volcanic region' }, to: 1400 },
  { id: 'mantel', name: { de: 'Erdmantel', en: 'Mantle' }, to: 2000 },
  { id: 'aussenkern', name: { de: 'Äußerer Kernbereich', en: 'Outer core' }, to: 2600 },
  { id: 'innenkern', name: { de: 'Innerer Erdkern', en: 'Inner core' }, to: 3000 },
];
export const regionAt = (depth) => REGIONS.find((r) => depth < r.to) || REGIONS[REGIONS.length - 1];

// kg = Abbaumenge pro Grabung, depth/radius = sichtbarer Abtrag, interval = Sekunden pro Grabung,
// hard = maximale Materialhärte, reach = Reichweite (m), stamina = Ausdauer pro Grabung (Elektrowerkzeuge: 0, ihre Grenze ist der Strom; 0.5.274).
export const TOOLS = [
  { id: 'haende',         name: { de: 'Bloße Hände', en: 'Bare hands' },        price: 0,   soft: 0.5, kg: 0.4, depth: 0.22,  radius: 0.64, interval: 0.55, hard: 1, reach: 2.6, stamina: 4 },
  { id: 'loeffel',        name: { de: 'Löffel', en: 'Spoon' },                  price: 1.5, soft: 1, kg: 0.88, depth: 0.27,  radius: 0.64, interval: 0.45, hard: 1, reach: 2.5, stamina: 3 },
  { id: 'kinderschaufel', name: { de: 'Kinderschaufel', en: 'Toy shovel' },      price: 6,   kg: 2, depth: 0.38,  radius: 0.72, interval: 0.55, hard: 1, reach: 2.7, stamina: 4 },
  { id: 'gartenschaufel', name: { de: 'Gartenschaufel', en: 'Garden trowel' },   price: 22,  kg: 4.8, depth: 0.49,  radius: 0.78, interval: 0.55, hard: 2, reach: 2.7, stamina: 5 },
  { id: 'schaufel',       name: { de: 'Große Schaufel', en: 'Shovel' },          price: 60,  kg: 10, depth: 0.7,  radius: 0.94, interval: 0.75, hard: 2, reach: 3.0, stamina: 7 },
  { id: 'spaten',         name: { de: 'Spaten', en: 'Spade' },                   price: 150, kg: 18, depth: 0.86,  radius: 1, interval: 0.80, hard: 2, reach: 3.0, stamina: 8 },
  { id: 'spitzhacke_plus', name: { de: 'Verbesserte Spitzhacke', en: 'Improved pickaxe' }, price: 1200, kg: 12.8, depth: 0.68, radius: 0.84, interval: 0.8, hard: 4, reach: 3.0, stamina: 9 },
  { id: 'spitzhacke',     name: { de: 'Spitzhacke', en: 'Pickaxe' },            price: 280, kg: 8.8, depth: 0.59,  radius: 0.78, interval: 0.85, hard: 3, reach: 3.0, stamina: 9 },
  // Elektrowerkzeuge: brauchen Strom (Generator mit Kohle, ggf. Stromverteiler); fuel = kg Kohle pro Grabung
  { id: 'presslufthammer', power: true, kw: 4, name: { de: 'Presslufthammer', en: 'Jackhammer' },        price: 6000,   kg: 24,  depth: 0.81, radius: 0.9, interval: 0.35, hard: 6,  reach: 2.6, stamina: 0 },
  // 0.5.209: vacuum tools – they only take up heaps (fast, electric); kg/pulse x scoopKg / (interval x scoopInterval) = 59 and 164 kg/s on paper, about 55 and 150 at 50 fps
  { id: 'sauger',          power: true, sucks: true, kw: 5,  name: { de: 'Sauger', en: 'Vacuum' },                          price: 15000,  kg: 5,  depth: 0.3, radius: 0.5, interval: 0.16, hard: 1, reach: 4.0, stamina: 0 },
  { id: 'sauger_industrie', power: true, sucks: true, kw: 12, name: { de: 'Industriesauger', en: 'Industrial vacuum' },    price: 200000, kg: 14, depth: 0.3, radius: 0.5, interval: 0.16, hard: 1, reach: 4.5, stamina: 0 },
  { id: 'bohrmaschine',    power: true, kw: 6, name: { de: 'Elektrische Bohrmaschine', en: 'Electric drill' }, price: 30000, kg: 36,  depth: 0.99, radius: 1.02, interval: 0.32, hard: 7,  reach: 2.8, stamina: 0 },
  { id: 'bohrer_profi',    power: true, kw: 8, name: { de: 'Professioneller Bohrer', en: 'Professional drill' }, price: 150000, kg: 60, depth: 1.17, radius: 1.14, interval: 0.3, hard: 8, reach: 3.0, stamina: 0 },
  { id: 'bohrer_industrie', power: true, kw: 12, name: { de: 'Industrieller Bohrer', en: 'Industrial drill' }, price: 600000, kg: 104, depth: 1.44, radius: 1.38, interval: 0.28, hard: 10, reach: 3.2, stamina: 0 },
  { id: 'thermobohrer', power: true, kw: 18, name: { de: 'Thermischer Kernbohrer', en: 'Thermal core drill' }, price: 2000000, kg: 152, depth: 1.62, radius: 1.5, interval: 0.28, hard: 12, reach: 3.3, stamina: 0 },
];

// Loosening vs. scooping (0.5.206): material from hardness 3 up (field stone and harder) is only loosened by a strike –
// it falls to the ground as a heap that a scooping tool (hands, spoon, shovels, spade) takes up afterwards.
// Soft ground (soil, clay, sand, gravel) is dug and loaded in one go, as before.
export const LOOSE = {
  from: 3,        // material hardness from which a strike only loosens
  base: 1,        // kg factor of a strike whose tool is exactly as hard as the material (was 0.5 when it still had to load as well)
  per: 0.35,      // ... plus this much for every step of (tool hardness / material hardness) above 1
  cap: 2.2,       // ... at most
  hole: 1.4,      // the hole of a strike grows with sqrt(factor) up to this
  // taking up a heap is easier than digging: loose material, no resistance
  scoopKg: 1.5,       // kg per scoop, relative to the tool's kg
  scoopStamina: 0.5,  // stamina per scoop, relative to digging
  scoopInterval: 0.8, // time per scoop, relative to digging
};
export const toolScoops = (t) => !!t.sucks || (!t.power && t.hard <= 2);     // can take up a heap (shovels, hands, and the vacuum tools)
export const looseFactor = (toolHard, matHard) => Math.min(LOOSE.cap, LOOSE.base + LOOSE.per * Math.max(0, toolHard / matHard - 1));

export const CONTAINERS = [
  { id: 'haende',      name: { de: 'Hände', en: 'Hands' },               price: 0,  cap: 0 },
  { id: 'eimer_start', name: { de: 'Alte Blechdose', en: 'Old tin can' },  price: 0,  cap: 1.5 },   // what you begin with: not for sale, not replaced when it is lost
  { id: 'eimer_klein', name: { de: 'Kleiner Eimer', en: 'Small bucket' }, price: 4,  cap: 10 },
  { id: 'eimer_gross', name: { de: 'Großer Eimer', en: 'Large bucket' },  price: 18, cap: 20 },
  // a sack of coal from the shop (0.5.320): carried like a bucket without a place on the belt, only emptied, gone once it is empty
  { id: 'kohlesack',   name: { de: 'Sack Kohle', en: 'Sack of coal' },  price: 200, cap: 25, sack: true },
  // wheelbarrows: barrow = model file; speed = walking speed factor while pushing; reach = drop distance in front
  { id: 'schubkarre',   name: { de: 'Garten-Schubkarre', en: 'Garden wheelbarrow' }, price: 80, cap: 100, barrow: 'klein', speed: 0.85 },
  { id: 'schubkarre_m', name: { de: 'Bau-Schubkarre', en: 'Builder wheelbarrow' },  price: 450, cap: 175, barrow: 'mittel', speed: 0.8 },
  { id: 'schubkarre_g', name: { de: 'Profi-Schubkarre (2 Räder)', en: 'Pro wheelbarrow (2 wheels)' }, price: 1400, cap: 250, barrow: 'gross', speed: 0.7 },
];

// One-time equipment
export const GEAR = [
  { id: 'taschenlampe', name: { de: 'Stirnlampe', en: 'Head lamp' }, desc: { de: 'Licht für Nacht und Tunnel – Taste {k:lamp}', en: 'Light for night and tunnels – key {k:lamp}' }, price: 3 },
  // Grundstückserweiterungen (rundum, bis 48 × 48 m)
  { id: 'grund1', requires: null, property: 1, name: { de: 'Grundstück erweitern: 40 × 40 m', en: 'Expand property: 40 × 40 m' }, desc: { de: 'Mehr Platz für Anlagen und Abbau (bisher 32 × 32 m)', en: 'More room for machines and mining (was 32 × 32 m)' }, price: 2500 },
  { id: 'grund2', requires: 'grund1', property: 2, name: { de: 'Grundstück erweitern: 44 × 44 m', en: 'Expand property: 44 × 44 m' }, desc: { de: 'Noch mehr Fläche', en: 'Even more room' }, price: 10000 },
  { id: 'grund3', requires: 'grund2', property: 3, name: { de: 'Grundstück erweitern: 48 × 48 m', en: 'Expand property: 48 × 48 m' }, desc: { de: 'Größte Ausbaustufe', en: 'Largest stage' }, price: 40000 },
  // Hitzeschutz (ab ca. 850 m wird es heiß)
  { id: 'kuehl1', requires: null, name: { de: 'Kühlweste', en: 'Cooling vest' }, desc: { de: 'Schützt bis 75 °C (ca. 1.700 m)', en: 'Protects up to 75 °C (about 1,700 m)' }, price: 60000 },
  { id: 'kuehl2', requires: 'kuehl1', name: { de: 'Hitzeschutzanzug', en: 'Heat suit' }, desc: { de: 'Schützt bis zum Erdkern', en: 'Protects down to the core' }, price: 600000 },
  // Aufzug-Antriebe: gelten für alle Aufzüge; jede Stufe setzt die vorige voraus
  { id: 'band2', requires: null, belt: 1, name: { de: 'Förderband: Stärkerer Motor', en: 'Belts: stronger motor' }, desc: { de: 'Alle Bänder und Siebe doppelt so schnell (60 kg/s). Beladene Bänder brauchen dann 10 kW je 20 m', en: 'All belts and sieves twice as fast (60 kg/s). Loaded belts then need 10 kW per 20 m' }, price: 5000 },
  { id: 'band3', requires: 'band2', belt: 2, name: { de: 'Förderband: Schneller Gurt', en: 'Belts: fast belt' }, desc: { de: 'Alle Bänder und Siebe 120 kg/s. Beladene Bänder brauchen dann 20 kW je 20 m', en: 'All belts and sieves 120 kg/s. Loaded belts then need 20 kW per 20 m' }, price: 60000 },
  { id: 'band4', requires: 'band3', belt: 3, name: { de: 'Förderband: Hochleistung', en: 'Belts: heavy duty' }, desc: { de: 'Alle Bänder und Siebe 240 kg/s. Beladene Bänder brauchen dann 40 kW je 20 m', en: 'All belts and sieves 240 kg/s. Loaded belts then need 40 kW per 20 m' }, price: 400000 },
  { id: 'srx1', requires: 'grund1', srad: 1, name: { de: 'SR 100: Schneller Antrieb', en: 'SR 100: fast drive' }, desc: { de: 'Alle Bagger SR 100: rund 50 m Tiefe pro Stunde statt 23, 120 kg/s. Höhere Schichten (3,4 m) und breitere Schnitte. Das Tempo kostet Ertrag: Aus jedem Feld kommt nur noch etwa die Hälfte des Materials heraus', en: 'All SR 100 excavators: about 50 m of depth per hour instead of 23, 120 kg/s. Higher slices (3.4 m) and wider cuts. The speed costs yield: each field gives only about half of its material' }, price: 400000 },
  { id: 'srx2', requires: 'srx1', srad: 2, name: { de: 'SR 100: Turboantrieb', en: 'SR 100: turbo drive' }, desc: { de: 'Alle Bagger SR 100: rund 100 m Tiefe pro Stunde, 240 kg/s. Sie bekommen einen zweiten Ausgang am Grubenrand – für die volle Menge an beide ein Band anschließen (Upgrade „Schneller Gurt“). Die Ausbeute je Feld bleibt etwa halbiert', en: 'All SR 100 excavators: about 100 m of depth per hour, 240 kg/s. They get a second outlet at the rim – connect a belt to both for the full amount (“fast belt” upgrade). The yield per field stays at about half' }, price: 1200000 },
  // boring heads (0.5.253, Julian: variant C): the machine comes with a head for 450 m, each head goes deeper
  { id: 'tbm2', requires: null, bore: 1000, name: { de: 'Bohrmaschine: Erzbohrkopf', en: 'Boring machine: ore head' }, desc: { de: 'Alle Tunnelbohrmaschinen bohren bis 1.000 m statt 450 m. Damit erreichst du Silber und Gold', en: 'All tunnel boring machines go down to 1,000 m instead of 450 m. That gets you to silver and gold' }, price: 1500000 },
  { id: 'tbm3', requires: 'tbm2', bore: 2000, name: { de: 'Bohrmaschine: Diamantbohrkopf', en: 'Boring machine: diamond head' }, desc: { de: 'Alle Tunnelbohrmaschinen bohren bis 2.000 m. Damit erreichst du Rubin, Saphir und Diamant', en: 'All tunnel boring machines go down to 2,000 m. That gets you to ruby, sapphire and diamond' }, price: 5000000 },
  { id: 'tbm4', requires: 'tbm3', bore: 1e9, name: { de: 'Bohrmaschine: Kernbohrkopf', en: 'Boring machine: core head' }, desc: { de: 'Alle Tunnelbohrmaschinen bohren bis zum Erdkern (3.000 m)', en: 'All tunnel boring machines go down to the core (3,000 m)' }, price: 12000000 },
  { id: 'winde2', requires: null, lift: 1, name: { de: 'Aufzug: Elektrowinde', en: 'Lift: electric winch' }, desc: { de: 'Alle Aufzüge 3 m/s, 800 kg, Seil bis 400 m', en: 'All lifts 3 m/s, cable to 400 m' }, price: 2500 },
  { id: 'winde3', requires: 'winde2', lift: 2, name: { de: 'Aufzug: Fördermaschine', en: 'Lift: hoisting engine' }, desc: { de: 'Alle Aufzüge 6 m/s, 2.000 kg, Seil bis 1.200 m', en: 'All lifts 6 m/s, cable to 1,200 m' }, price: 25000 },
  { id: 'winde4', requires: 'winde3', lift: 3, name: { de: 'Aufzug: Schachtförderanlage', en: 'Lift: shaft hoisting plant' }, desc: { de: 'Alle Aufzüge 12 m/s, 5.000 kg, Seil bis zum Erdkern', en: 'All lifts 12 m/s, cable to the core' }, price: 250000 },
  { id: 'winde_e', requires: 'winde2', liftElectric: true, name: { de: 'Aufzug: Elektro-Dauerantrieb', en: 'Lift: electric continuous drive' }, desc: { de: 'Alle Aufzüge mit Strom (8 kW, nur beim Fahren oder Beladen): 50 % schneller, 50 % mehr Ladung pro Fahrt und sie starten schon nach 2 s Pause statt 6 s. Ohne Strom fahren sie wie vorher. Der Aufzug muss im Stromnetz stehen (Verteiler bis 30 m)', en: 'All lifts on power (8 kW, only while moving or loading): 50 % faster, 50 % more load per trip, and they start after a 2 s pause instead of 6 s. Without power they run as before. The lift must be in the power grid (junction within 30 m)' }, price: 40000 },
  { id: 'korb2', requires: null, liftDual: true, name: { de: 'Aufzug: Zweiter Förderkorb', en: 'Lift: second cage' }, desc: { de: 'Jeder Aufzug bekommt einen zweiten Korb: Während einer oben auf das Band entlädt, wird der andere unten beladen – sie fahren im Wechsel (Dauerbetrieb, kein Warten mehr). Nur im Automatikbetrieb, nicht wenn du mitfährst', en: 'Every lift gets a second cage: while one unloads onto the belt at the top, the other is loaded below – they run in turns (continuous, no more waiting). Only in automatic mode, not while you ride along' }, price: 4000 },
];

// groups of the app "Bauen" in the tablet
export const BUILD_GROUPS = [
  // seven groups (0.5.348, Julian): before, 18 of the 39 parts sat in one group
  { id: 'foerderung', items: ['band', 'steilband', 'becherwerk', 'trichter', 'teiler', 'zusammen', 'raeumer', 'lager'] },
  { id: 'verarbeitung', items: ['sieb', 'kiespresse', 'brecher', 'sortierer2', 'sortierer3', 'ofen1', 'ofen2', 'ofen3'] },
  { id: 'ausbau', items: ['leiter', 'eimerzug', 'elektrokran', 'aufzug'] },
  { id: 'bahn', items: ['gleis', 'lore', 'lok', 'lore_gross'] },
  { id: 'strom', items: ['generator', 'verteiler', 'strommast', 'windrad', 'solar', 'akku', 'bleispeicher', 'geothermie'] },
  { id: 'graben', items: ['bagger', 'srad_a', 'srad_b', 'tbm'] },
  { id: 'licht', items: ['baustrahler', 'grubenlampe', 'pumpe', 'luefter'] },
];

// Upgrades for belts/lifts are part of the build menu (0.5.190); the rest of the gear stays in the shop
// how deep a tunnel boring machine gets with the heads bought (0.5.253)
export const BORE0 = 450;
export const boreDepth = (gear) => GEAR.reduce((a, g) => (g.bore && gear.includes(g.id) ? Math.max(a, g.bore) : a), BORE0);
export const nextHead = (gear) => GEAR.find((g) => g.bore && !gear.includes(g.id)) || null;
// coal by the sack (0.5.253): always dearer than what the buyer pays for it
export const COAL_SACK = { id: 'kohlesack', kg: 25, price: 200, over: 1.3 };

export const isUpgradeGear = (g) => !!(g && (g.belt || g.srad || g.bore || g.lift || g.liftElectric || g.liftDual));

// Placeable objects (0.5.320: paid when you put them up in build mode, the full price comes back when you take them down; there is no storage any more)
export const PLACEABLES = [
  { id: 'leiter',      name: { de: 'Holzleiter', en: 'Wooden ladder' },  desc: { de: '3 m – zum Hoch- und Runterklettern. Findet im Loch selbst ihren Platz; auf eine stehende Leiter gezielt wird sie verlängert (bis 36 m)', en: '3 m – climb up and down. Finds its own spot in a hole; aimed at a standing ladder it makes that one longer (up to 36 m)' }, price: 12 },
  { id: 'baustrahler', name: { de: 'Baustrahler', en: 'Work light' },     desc: { de: 'Leuchtet Gruben und Tunnel aus', en: 'Lights up pits and tunnels' }, price: 25 },
  { id: 'grubenlampe', name: { de: 'Grubenlampe', en: 'Mine lamp' }, desc: { de: 'An Wand oder Decke – leuchtet Stollen im Umkreis von ca. 7 m aus', en: 'On wall or ceiling – lights tunnels within about 7 m' }, price: 8 },
  { id: 'trichter',    name: { de: 'Trichter', en: 'Hopper' }, desc: { de: 'Sammelpunkt, wird von oben befüllt: Förderbänder, Steilbänder und Becherwerke liefern von allen Seiten hinein (ein Band, das auf den Trichter zielt, endet von selbst darüber), du kannst auch direkt hineingraben oder einschütten. Puffer 400 kg, gibt vorne aufs Förderband ab. Er rastet beim Aufstellen an Bandanfängen, Bandenden und mitten an jedem Band ein (Gestell passt sich der Bandhöhe an, bis 8 m). Mit {k:move} jederzeit verschiebbar, Inhalt bleibt. Mehrere Zulieferer teilen sich den Platz gerecht', en: 'Collection point, filled from above: belts, steep belts and bucket elevators feed it from every side (a belt aimed at the hopper ends above it by itself), you can also dig or pour straight in. 400 kg buffer, feeds a belt at its front. When placed it snaps to belt starts, belt ends and any point along a belt (its stand adapts to the belt height, up to 8 m). Move it any time with {k:move}, the content stays. Several feeders share the room fairly' }, price: 250 },
  { id: 'gleis',       unit: 'm', pack: 10, name: { de: 'Gleis', en: 'Track' }, desc: { de: 'Preis pro Meter, fehlende Meter werden beim Bauen gekauft. Bauen: Klick auf den Start (rastet an Gleisenden ein), jeder weitere Klick baut bis dorthin. Kurven und Stützen entstehen von selbst, das Mausrad setzt das Ziel höher (bis 22 % Steigung). Beginnst oder endest du mitten auf einem Gleis, entsteht eine Weiche. Rechtsklick beendet', en: 'Price per metre, missing metres are bought while building. Build: click the start (snaps to track ends), every further click builds up to there. Curves and stands are made automatically, the mouse wheel raises the target (up to 22 % slope). Start or end in the middle of a track to get a switch. Right click ends' }, price: 25 },
  { id: 'gleis_kurve', hidden: true, name: { de: 'Gleiskurve (90°)', en: 'Track curve (90°)' }, desc: { de: 'Einzelne Kurve für Sonderfälle (Strecken bauen ihre Kurven selbst). Nur auf festem Boden, R wechselt links/rechts', en: 'Single curve for special cases (routes add their curves themselves). Solid ground only, R switches left/right' }, price: 30 },
  { id: 'lore',        name: { de: 'Lore', en: 'Mine cart' }, desc: { de: 'Fasst 500 kg. Aufs Gleis setzen, mit {k:rotate} schieben, direkt hineingraben; neben Trichter/Aufzug oder an der Annahme beim Rohstoffankauf mit {k:action2} auskippen oder an der Waage direkt verkaufen. Fährt sie an eine andere Lore oder Lok, wird angekuppelt ({k:sprint}+{k:action2} abkuppeln)', en: 'Holds 500 kg. Put on a track, push with {k:rotate}, dig straight into it; tip it next to a hopper/lift or at the drop pit at the buyer with {k:action2}. Bumping into another cart or loco couples them' }, price: 200 },
  { id: 'lore_gross',  after: 'lok', name: { de: 'Große Lore', en: 'Big mine cart' }, desc: { de: 'Fasst 2000 kg – so viel wie vier Loren. Zu schwer zum Schieben: Sie wird nur von der Grubenlok bewegt (Strom am Ladepunkt nötig). Kuppeln, hineingraben und Auskippen wie bei der kleinen Lore. Gibt es erst, wenn du eine Grubenlok hast', en: 'Holds 2000 kg – as much as four carts. Too heavy to push: only the mine locomotive moves it (needs power at the loading point). Coupling, digging into it and tipping work like the small cart. Available once you own a mine locomotive' }, price: 4500 },
  { id: 'lok',         name: { de: 'Grubenlok', en: 'Mine locomotive' }, desc: { de: 'Zieht angekuppelte Loren automatisch: wartet am Ladepunkt bis sie voll sind, fährt zum Gleisende, kippt dort in Trichter/Aufzug/Annahme und kommt zurück. Braucht Strom am Ladepunkt', en: 'Pulls coupled carts automatically: waits at the loading point until they are full, drives to the track end, tips into a hopper/lift/drop pit there and returns. Needs power at the loading point' }, price: 15000 },
  { id: 'band',        unit: 'm', pack: 10, name: { de: 'Förderband', en: 'Conveyor belt' }, desc: { de: 'Transportiert 30 kg/s. Braucht Strom, solange Material darauf liegt: 5 kW je 20 m. Ein Bodenverteiler höchstens 5 m daneben (unter Tage 30 m) versorgt die ganze Strecke, ohne Strom steht sie. Preis pro Meter, fehlende Meter werden beim Bauen gekauft. Bauen: Klick auf den Start (rastet an freien Bandenden und Ausgängen ein), jeder weitere Klick baut bis dorthin – auch bergauf bis 30°. Das Mausrad stellt dabei die Höhe ein (bis 8 m). Am Anfang eines Bandes angesetzt, baust du es nach hinten weiter. Endet es an einem Eingang, einem Aufzug oder der Annahme beim Rohstoffankauf, dockt es an. Ein Band, das oben neben einem Aufzug beginnt, nimmt seine Ladung ab. Rechtsklick beendet', en: 'Moves 30 kg/s. Needs power while material lies on it: 5 kW per 20 m. One ground junction within 5 m (underground 30 m) feeds the whole line, without power it stands still. Price per metre, missing metres are bought while building. Build: click the start (snaps to free belt ends and outputs), every further click builds up to there – also uphill up to 30°. The wheel sets the height meanwhile (up to 8 m). Started at the beginning of a belt you extend it backwards. Ending at an input, a lift or the drop pit at the buyer docks it. A belt starting next to a lift top takes its load. Right click ends' }, price: 40 },
  { id: 'steilband',   unit: 'm', pack: 5, name: { de: 'Steilband', en: 'Steep belt' }, desc: { de: 'Förderband mit Querstegen für steile Strecken (30° bis 80°) – bringt Erde auch durch Schächte nach oben. Braucht Strom wie das Förderband. Preis pro Meter, fehlende Meter werden beim Bauen gekauft. Bauen wie das Förderband: Klick auf den Start (rastet an freien Bandenden und Ausgängen ein), zweiter Klick auf das Ende – es kann überall enden, auch auf einer Zwischenebene (Schachtwand anvisieren). Dort beginnt das nächste Band, oder es dockt an einen Eingang an. Fördert 24 kg/s. Rechtsklick beendet', en: 'Cleated belt for steep runs (30° to 80°) – lifts earth through shafts. Needs power like the belt. Price per metre, missing metres are bought while building. Build like the belt: click the start (snaps to free belt ends and outputs), click the end – it may end anywhere, also on a middle level (aim at the shaft wall). The next belt starts there, or it docks onto an input. Moves 24 kg/s. Right click ends' }, price: 80 },
  { id: 'raeumer',     name: { de: 'Räumband', en: 'Clearing conveyor' }, desc: { de: 'Räumt für dich auf: zieht alle Haufen im Umkreis von etwa 4 m selbstständig herein (50 kg/s, mit Band-Upgrades mehr) und gibt sie vorne auf ein Band ab – ohne dass du schaufelst. Braucht Strom (6 kW). Hinstellen, wo du Fels löst; Ausgang zeigt in Baurichtung (Band anschließen)', en: 'Tidies up for you: pulls in every heap within about 4 m by itself (50 kg/s, more with belt upgrades) and puts it on a belt at its front – no shovelling. Needs power (6 kW). Put it where you loosen rock; the outlet points in build direction (connect a belt)' }, price: 12000 },
  { id: 'sieb',        name: { de: 'Sieb', en: 'Sieve' }, desc: { de: 'Am Band: wirft Massengestein aus, lässt Wertvolles (Kohle, Erze, Kristalle …) durch – spart Aufzug-Fahrten. Massengestein kommt rechts aus der Rutsche (z. B. in einen Steinbrecher), sonst bleibt es als Haufen daneben liegen (bis 500 kg, der Rest wird weggeworfen). Achtung: Im Gestein steckt der größte Teil des Geldes. Ein Sieb lohnt sich, wenn an der Rutsche etwas hängt oder der Weg nach oben zu langsam ist', en: 'On a belt: throws out bulk rock, lets valuables (coal, ores, crystals …) pass – saves lift trips. Bulk rock leaves through the right chute (e.g. into a crusher), otherwise it stays next to it as a heap (up to 500 kg, the rest is discarded). Careful: most of the money is in the rock. A sieve pays off when something is connected to its chute or when the way up is too slow' }, price: 2500 },
  { id: 'kiespresse',  name: { de: 'Kiespresse', en: 'Gravel press' }, desc: { de: 'Braucht Strom. Presst Feldstein, Sandstein, Schiefer, Kalkstein, Granit und Basalt Kilo für Kilo zu Kies. Achtung: Kies bringt weniger als jeder dieser Steine (0,75 €/kg). Erze, Kohle, Kristalle, erzhaltiges Gestein, Erde und Sand laufen unverändert durch. Schafft so viel wie ein Förderband', en: 'Needs power. Presses fieldstone, sandstone, slate, limestone, granite and basalt into the same weight of gravel. Careful: gravel sells for less than any of these stones (0.75 €/kg). Ores, coal, crystals, ore-bearing rock, soil and sand pass through unchanged. Keeps up with a belt' }, price: 3500 },
  { id: 'brecher',     name: { de: 'Steinbrecher', en: 'Stone crusher' }, desc: { de: 'Braucht Strom. Schafft so viel wie ein Förderband. Zerkleinert Gestein und holt Resterz heraus, das bringt je nach Gestein rund 10 bis 20 % mehr (Erzgestein → Eisen-/Zinnerz, Quarzgestein → Quarz/Silber, Granit → Gold …); Sand und Kies werden zu Schotter (0,80 €/kg), Erde und Lehm laufen unverändert durch', en: 'Needs power. Keeps up with a belt. Crushes rock and recovers leftover ore, worth about 10 to 20 % more depending on the rock (ore rock → iron/tin, quartz rock → quartz/silver, granite → gold …); sand and gravel become crushed stone (0.80 €/kg), soil and clay pass through unchanged' }, price: 12000 },
  { id: 'zusammen',    name: { de: 'Zusammenführer', en: 'Merger' }, desc: { de: 'Führt Förderbänder zu einem zusammen: Bänder enden von jeder Seite über dem runden Mund, vorne geht ein Band ab. Braucht keinen Strom, schafft bis 120 kg/s (kleiner Puffer von 100 kg)', en: 'Merges belts into one: belts end over the round mouth from any side, one belt leaves at the front. No power needed, handles up to 120 kg/s with a small 100 kg buffer' }, price: 150 },
  { id: 'teiler',       name: { de: 'Teiler (Splitter)', en: 'Splitter' }, desc: { de: 'Macht aus einem Band zwei: Eingang hinten, Ausgang geradeaus und rechts. Lässt sich direkt in ein laufendes Band einbauen: einfach darauf zielen. Mit {k:interact} stellst du ein: 50/50 abwechselnd (ist ein Ausgang voll oder leer, geht alles auf den anderen), nur geradeaus, nur zur Seite, nach Material (abgehakte Materialien gehen zur Seite) oder Überlauf (erst geradeaus, nur was dort nicht mehr passt, geht zur Seite). Braucht keinen Strom, schafft bis 120 kg/s', en: 'Turns one belt into two: input at the back, outlets straight on and to the right. Can be built right into a running belt: just aim at it. Set with {k:interact}: 50/50 alternating (if one outlet is full or missing everything goes to the other), straight only, side only, by material (ticked materials go to the side) or overflow (straight on first, only what no longer fits goes to the side). No power needed, up to 120 kg/s' }, price: 150 },
  { id: 'lager',       name: { de: 'Lager (Silo)', en: 'Storage silo' }, desc: { de: 'Hoher Speicher auf vier Stützen: wird von oben befüllt (Förderband bis über die Öffnung oder Becherwerk daneben) und schüttet unten in der Mitte aus – in Loren, die darunter stehen, oder auf ein Band. Rastet über Gleisen und Bändern ein. Mit {k:interact} schließt du den Schieber, dann sammelt er nur; über die Leiter kommst du hinauf und siehst hinein. Fasst 5.000 kg, braucht keinen Strom, schafft 120 kg/s. So staut sich nichts zurück, wenn unten etwas stockt, und Schwankungen am Band werden ausgeglichen', en: 'Tall store on four posts: filled from above (a belt up over its mouth or a bucket elevator beside it), unloads straight down in the middle – into carts standing below or onto a belt. Snaps over tracks and belts. {k:interact} closes its gate, then it only collects; climb the ladder to look inside. Holds 5,000 kg, no power, 120 kg/s. Nothing backs up when something downstream stalls, and swings in the belt are evened out' }, price: 800 },
  { id: 'ofen1',       name: { de: 'Schmelzofen (klein)', en: 'Smelting furnace (small)' }, desc: { de: 'Sammelt Erz (bis 1.000 kg) und schmilzt, sobald 100 kg von EINEM Erz da sind (oder ab 10 kg, wenn 45 Sekunden nichts dazukommt): 2 Minuten, dann 80 kg Barren, die 60 % mehr wert sind. Raseneisenerz und Malachit von weiter oben geben nur 25 bis 30 kg, bringen aber fast das Doppelte. Erz kommt hinten aufs Band-Ende oder von Hand hinein ({k:interact}), Barren gehen vorne aufs Band oder du nimmst sie mit ({k:action2}). Braucht 4 kW während des Schmelzens. Andere Materialien nimmt er nicht an: Ein Teiler (150 €) auf „nach Material“ leitet das Erz zu ihm', en: 'Collects ore (up to 1,000 kg) and melts when 100 kg of ONE ore is there (or from 10 kg if nothing arrives for 45 seconds): 2 minutes, then 80 kg of bars worth 60 % more. Bog iron and malachite from higher up give only 25 to 30 kg, but almost double their value. Ore arrives at the back or by hand ({k:interact}), bars leave at the front or you take them along ({k:action2}). Needs 4 kW while melting. Takes nothing but ore: a splitter (150 €) set to “by material” sends the ore to it' }, price: 3000 },
  { id: 'ofen2',       name: { de: 'Schmelzofen (mittel)', en: 'Smelting furnace (medium)' }, desc: { de: 'Wie der kleine, aber größer: Speicher 2.500 kg, Charge 250 kg Erz → 200 kg Barren in 2,5 Minuten, braucht 10 kW beim Schmelzen', en: 'Like the small one, bigger: 2,500 kg store, 250 kg charge → 200 kg bars in 2.5 minutes, 10 kW while melting' }, price: 20000 },
  { id: 'ofen3',       name: { de: 'Schmelzofen (groß)', en: 'Smelting furnace (large)' }, desc: { de: 'Der große Industrieofen: Speicher 6.000 kg, Charge 600 kg Erz → 480 kg Barren in 3 Minuten, braucht 25 kW beim Schmelzen', en: 'The big industrial furnace: 6,000 kg store, 600 kg charge → 480 kg bars in 3 minutes, 25 kW while melting' }, price: 120000 },
  { id: 'sortierer2',  name: { de: 'Sortieranlage (2 Ausgänge)', en: 'Sorter (2 outputs)' }, desc: { de: 'Braucht Strom. Mit {k:interact} Materialien abhaken, die rechts herausgehen – alles andere läuft geradeaus weiter. Kohle kann direkt in einen Generator laufen', en: 'Needs power. Tick materials with {k:interact} that leave to the right – everything else goes straight on. Coal can run straight into a generator' }, price: 25000 },
  { id: 'sortierer3',  name: { de: 'Sortieranlage (3 Ausgänge)', en: 'Sorter (3 outputs)' }, desc: { de: 'Braucht Strom. Mit {k:interact} für jedes Material links oder rechts abhaken – alles andere läuft geradeaus weiter', en: 'Needs power. Tick each material for left or right with {k:interact} – everything else goes straight on' }, price: 60000 },
  { id: 'pumpe',       name: { de: 'Wasserpumpe', en: 'Water pump' }, desc: { de: 'Ab ca. 250 m dringt Wasser ein – pumpt 0,8 m/min ab (braucht Strom)', en: 'From about 250 m water seeps in – pumps 0.8 m/min (needs power)' }, price: 3000 },
  { id: 'luefter',     name: { de: 'Grubenlüfter', en: 'Mine fan' }, desc: { de: 'Ab ca. 450 m sammelt sich Gas – frische Luft im Umkreis von 40 m (braucht Strom)', en: 'From about 450 m gas builds up – fresh air within 40 m (needs power)' }, price: 2000 },
  { id: 'bagger',      name: { de: 'Tunnelbagger', en: 'Tunnel excavator' }, desc: { de: 'Gräbt selbstständig einen waagerechten oder leicht geneigten Stollen: aufstellen, E drücken, Länge und Neigung einstellen. Auf Wunsch legt er dahinter das Förderband (40 €/m) – das kostet laufend Geld. Braucht 30 kW am Startpunkt (Generator/Netz bis 30 m). Die Ausbeute läuft auf sein Band bzw. bleibt im Puffer (600 kg); ist der voll, wartet er. Er stoppt bei fehlendem Strom, Geld oder Platz. Lohnt sich erst tief unten im Erz: Nahe der Oberfläche bringt die Erde kaum mehr als das Band kostet', en: 'Digs a level or gently sloping tunnel on its own: place it, press E, set length and slope. If you like it lays the belt behind it (40 €/m) – that costs money as it goes. Needs 30 kW at its start point (generator/grid within 30 m). The yield rides on its belt or stays in its buffer (600 kg); when full it waits. It stops without power, money or room. Pays off deep down in the ore: near the surface the soil is worth little more than the belt costs' }, price: 60000 },
  { id: 'srad_a',      name: { de: 'Schaufelradbagger SR 45', en: 'Bucket-wheel excavator SR 45' }, desc: { de: 'Trägt ein Feld von 14 × 18 m Scheibe für Scheibe ab und fährt dabei immer tiefer, bis der Fels zu hart wird (Kalkstein, ca. 150 m). 45 kg/s, braucht 35 kW. Sein Grubenband bringt alles an den Grubenrand (80 € je Meter Tiefe) – dort ein Förderband anschließen (für die volle Menge mit Upgrade „Stärkerer Motor“)', en: 'Strips a field of 14 × 18 m slice by slice and works its way down until the rock gets too hard (limestone, about 150 m). 45 kg/s, needs 35 kW. Its pit conveyor brings everything up to the rim (80 € per metre of depth) – connect a belt there (for the full amount with the “fast belt” upgrade)' }, price: 90000 },
  { id: 'srad_b',      requires: 'grund1', name: { de: 'Schaufelradbagger SR 100', en: 'Bucket-wheel excavator SR 100' }, desc: { de: 'Der große Bagger mit Seilmast: Feld 20 × 26 m, 100 kg/s, braucht 60 kW. Gräbt Scheibe für Scheibe bis zum Kalkstein (ca. 150 m), mit Upgrades bis 100 m Tiefe pro Stunde. Das Grubenband wächst mit (80 € je Meter Tiefe) und gibt am Grubenrand ab – dort ein Förderband anschließen (für die volle Menge mit Upgrade „Schneller Gurt“)', en: 'The big one with the cable mast: field 20 × 26 m, 100 kg/s, needs 60 kW. Digs slice by slice down to the limestone (about 150 m), up to 100 m of depth per hour with upgrades. Its pit conveyor grows along (80 € per metre of depth) and unloads at the rim – connect a belt there (for the full amount with the “heavy duty” upgrade)' }, price: 250000 },
  { id: 'tbm',         name: { de: 'Tunnelbohrmaschine', en: 'Tunnel boring machine' }, desc: { de: 'Baut einen begehbaren Schacht mit Aufzug und Lampen, bis 450 m (braucht 40 kW). An jeder neuen Schicht hält sie an, bis ihr Ausbau aus Barren eingebaut ist. Mit besseren Bohrköpfen aus den Upgrades geht es tiefer, bis zum Kern. Mit {k:interact} Sohlen wählen: Dort entsteht eine Kammer. Ein Förderkübel am Startgerüst bringt die Ausbeute zum Startpunkt hoch – dort ein Förderband zur Annahme anschließen (bis 63 kg/s, Bandmotoren helfen)', en: 'Builds a walkable shaft with a lift and lamps down to 450 m (needs 40 kW). At every new layer it stops until its extension made of bars is fitted. Better heads from the upgrades take it deeper, down to the core. Choose levels with {k:interact}: a chamber is cut there. A kibble on the start frame brings the yield up – connect a belt to the drop pit there (up to 63 kg/s, belt motors help)' }, price: 600000 },
  { id: 'generator',   name: { de: 'Generator', en: 'Generator' }, desc: { de: '15 kW aus Kohle (50 kg Tank, voll ausgelastet ca. 80 min) – Maschinen hängen per Bodenkabel daran (max. 5 m, unter Tage 30 m)', en: '15 kW from coal (50 kg tank, about 80 min at full load) – machines hang on it with ground cables (max. 5 m, underground 30 m)' }, price: 800 },
  { id: 'windrad',     name: { de: 'Windrad', en: 'Wind turbine' }, desc: { de: 'Bis 20 kW kostenlos, je nach Wind (manchmal Flaute). Nur an der Oberfläche', en: 'Up to 20 kW for free, depending on the wind (sometimes calm). Surface only' }, price: 8000 },
  { id: 'solar',       name: { de: 'Solarmodul', en: 'Solar module' }, desc: { de: 'Bis 8 kW kostenlos, aber nur bei Tageslicht (5–22 Uhr, mittags am meisten), nachts nichts. Nur an der Oberfläche. Gut mit einem Akku kombinierbar', en: 'Up to 8 kW for free, but only in daylight (5–22, most at noon), nothing at night. Surface only. Combines well with a battery' }, price: 3000 },
  { id: 'akku',        name: { de: 'Akku-Speicher', en: 'Battery' }, desc: { de: 'Speichert 1 kWh, gibt bis 25 kW ab. Lädt mit überschüssigem Wind-/Erdwärmestrom und überbrückt Flauten', en: 'Stores 1 kWh, delivers up to 25 kW. Charges from surplus wind/geothermal power and bridges calms' }, price: 3000 },
  { id: 'bleispeicher', needs: { bleibarren: 150 }, name: { de: 'Bleispeicher', en: 'Lead battery' }, desc: { de: 'Großer Stromspeicher aus Bleizellen: 10 kWh, gibt bis 60 kW ab. Voll geladen läuft der große Schaufelradbagger damit eine ganze Nacht. Lädt mit überschüssigem Strom aus Wind, Sonne und Erdwärme. Braucht 150 kg Bleibarren (Bleierz gibt es in 250–450 m): Sie werden aus deinem Behälter, von Paletten und aus Silos genommen', en: 'Big power store made of lead cells: 10 kWh, delivers up to 60 kW. Fully charged it runs the big bucket-wheel excavator for a whole night. Charges from surplus wind, solar and geothermal power. Needs 150 kg of lead bars (lead ore is found at 250–450 m), taken from your container, pallets and silos' }, price: 15000 },
  { id: 'geothermie',  name: { de: 'Erdwärme-Kraftwerk', en: 'Geothermal plant' }, desc: { de: '300 kW kostenlos und rund um die Uhr. Nur ab 1.000 m Tiefe, wo das Gestein heiß genug ist', en: '300 kW for free, around the clock. Only from 1,000 m depth where the rock is hot enough' }, price: 150000 },
  { id: 'verteiler',   name: { de: 'Bodenverteiler', en: 'Ground junction' }, desc: { de: 'Kleiner Verteiler am Boden oder an einem Strommast. Geräte und Maschinen hängen mit Bodenkabeln daran (max. 5 m, unter Tage 30 m)', en: 'Small junction on the ground or on a power pole. Devices and machines hang on it with ground cables (max. 5 m, underground 30 m)' }, price: 40 },
  { id: 'strommast',   name: { de: 'Strommast', en: 'Power pole' }, desc: { de: 'Holzmast mit Freileitung: verbindet sich bis 30 m mit anderen Masten. Für Maschinen einen Bodenverteiler anbauen; der Schaufelradbagger braucht einen Mast in 30 m', en: 'Wooden pole with overhead line: links up to 30 m to other poles. Bolt a ground junction on for machines; the bucket-wheel excavator needs a pole within 30 m' }, price: 120 },
  { id: 'eimerzug',    name: { de: 'Eimerzug', en: 'Bucket hoist' }, desc: { de: 'Günstige Handlösung: Schwenkmast mit Kurbel. Auf den Fuß zielen – der Arm ragt nach vorn, der 200-kg-Eimer hängt 1,7 m davor (bis 40 m tief). Eimer füllen mit {k:interact}, Kurbel halten = hochziehen, {k:action2} halten = ablassen. Oben mit {k:action2} in Trichter, Band, Lore, Annahme oder einen Behälter daneben kippen. Kein Strom, keine Automatik', en: 'Cheap hand solution: a slewing post with a crank. Aim at the foot – the arm reaches forward, the 200 kg bucket hangs 1.7 m ahead (up to 40 m deep). Fill with {k:interact}, hold to crank up, hold {k:action2} to lower. At the top, {k:action2} tips into a hopper, belt, cart, drop pit or container nearby. No power, no automation' }, price: 90 },
  { id: 'elektrokran', name: { de: 'Elektrokran', en: 'Electric crane' }, desc: { de: 'Großer Ausleger mit Motor für breite Gruben: der 400-kg-Eimer hängt 2,5 m vor dem Mast. Braucht Strom (4 kW, nur beim Fahren). Einmal {k:interact} = fährt selbst hoch, einmal {k:action2} = fährt selbst runter, ohne Ausdauer und fast doppelt so schnell wie die Handkurbel', en: 'Large motor-driven jib for wide pits: the 400 kg bucket hangs 2.5 m from the mast. Needs power (4 kW, only while moving). Press {k:interact} once to drive up, {k:action2} once to drive down – no stamina, almost twice as fast as the hand crank' }, price: 900 },
  { id: 'becherwerk',  unit: 'm', pack: 5, name: { de: 'Becherwerk', en: 'Bucket elevator' }, desc: { de: 'Senkrechter Dauerförderer: Zwei Klicks: erst den Fuß auf den Boden setzen, dann das obere Ende anvisieren – es kann auf jeder Ebene enden (Schachtwand, Seitengang) oder an der Oberfläche (3–60 m, Preis pro Meter, fehlende Meter werden beim Bauen gekauft; der Schacht muss ca. 1 × 1 m frei bis dorthin sein). Unten nimmt er Material von einem Band, aus Behältern ({k:interact}), direkt beim Graben und Haufen im Umkreis von 3 m selbstständig auf (200 kg Puffer), oben gibt er automatisch aufs nächste Band ab – dort beginnt es 1,15 m vor dem Schacht. Fördert 44 kg/s, braucht Strom (6 kW am Kopf)', en: 'Vertical continuous conveyor: two clicks: set the foot on the floor, then aim at the top end – it may end on any level (shaft wall, side tunnel) or at the surface (3–60 m, price per metre, missing metres are bought while building; the shaft must be about 1 × 1 m free up to there). At the bottom it takes material from a belt, from containers ({k:interact}), straight from digging and heaps within 3 m by itself (200 kg buffer), at the top it unloads onto the next belt automatically – that belt starts 1.15 m in front of the shaft. Moves 44 kg/s, needs power (6 kW at the head)' }, price: 40 },
  { id: 'aufzug',      name: { de: 'Seilwinden-Aufzug', en: 'Winch lift' }, desc: { de: 'Überall auf festen Boden setzen, auch in eine Grube – dann darunter den Schacht graben (auch von der Plattform aus), der Aufzug fährt so tief wie gegraben. Seilwinde 1,6 m/s bis 120 m; schneller/tiefer mit Antrieben vom Computer im Laden („Maschinen“)', en: 'Place it on any solid ground, also in a pit – then dig the shaft underneath (also from the platform); it goes as deep as you dig. Winch 1.6 m/s to 120 m; faster/deeper with drives from the shop’s computer (“Machines”)' }, price: 350 },
];

// Rising prices (0.5.254, Julian): every further machine of a kind costs 15 % more; selling one pays back its price and takes the step back.
// Only machines that bring power or money. Taking one down (0.5.320) does the selling.
export const RISE = { mul: 1.15, ids: ['generator', 'windrad', 'solar', 'akku', 'bleispeicher', 'geothermie', 'ofen1', 'ofen2', 'ofen3', 'bagger', 'srad_a', 'srad_b'] };
export const rises = (id) => RISE.ids.includes(id);
export const ownedCount = (s, id) => (s.items[id] || 0) + (s.placed || []).reduce((n, p) => n + (p.t === id && !p.fixed ? 1 : 0), 0);
const step = (it, n) => (n > 0 ? Math.round(it.price * RISE.mul ** n / 10) * 10 : it.price);
export const itemPrice = (s, it) => (rises(it.id) ? step(it, ownedCount(s, it.id)) : it.price);          // the next one
// what the next piece of a kind costs per unit is itemPrice; what `units` of it bring back when taken down: the full price (0.5.320, Julian)
export const refundOf = (s, it, units = 1) => Math.round((rises(it.id) ? step(it, Math.max(0, ownedCount(s, it.id) - 1)) : it.price * units) * 100 + metalWorth(it) * 100) / 100;
const metalWorth = (it) => Object.keys(it.needs || {}).reduce((a, m) => a + it.needs[m] * MATERIALS[m].price, 0); // bars that went into it are paid back as money (0.5.300)

export { SKILLS } from './skills.js';
// ---- Ziele: check(s) prüft den Spielstand, reward in €. (Plan: docs/SPIELPLAN.md)
const anyCont = (s, f) => s.conts.some(f);
export const beltMetres = (s) => s.placed.filter((p) => p.t === 'band').reduce((a, p) => a + (p.len || 2), 0);
export const trackMetres = (s) => s.placed.reduce((a, p) => a + (p.t === 'gleis' ? p.len || 2 : p.t === 'gleis_kurve' ? (p.r || 2) * (p.a === undefined ? Math.PI / 2 : Math.abs(p.a)) : 0), 0);
// how far a goal is (0.5.315): [have, need, unit]; the display rounds down, so it never says “done” too early
const kgOf = (key, need) => (s) => [s.stats[key] || 0, need, 'kg'], toDepth = (need) => (s) => [s.stats.maxDepth || 0, need, 'm'], saving = (need) => (s) => [Math.max(0, s.money), need, '€'];
const hasPower = (s) => s.placed.some((p) => ['generator', 'windrad', 'solar', 'geothermie'].includes(p.t));
// 0.5.358 (Julian): after the first steps a reward is only paid for what a thing does, never for buying or placing it (that could be undone for the full price). did = counted in game/betrieb.js, sold = kg in s.stats
const did = (key, need, unit) => ({ prog: (s) => [worked(s, key), need, unit], check: (s) => worked(s, key) >= need }), sold = (key, need) => ({ prog: kgOf(key, need), check: (s) => (s.stats[key] || 0) >= need });
// The first steps. The first five are open at the same time (0.5.352, Julian); once they are done the list opens with all the others, in any order.
export const START = [
  { id: 'dig2', n: { de: 'Zweimal graben', en: 'Dig twice' }, reward: 2, check: (s) => (s.stats.hits || 0) >= 2 || s.stats.dugKg >= 1,
    text: { de: 'Dreh dich um und grabe zweimal auf deinem Grundstück (linke Maustaste halten).', en: 'Turn around and dig twice on your property (hold the left mouse button).' } },
  { id: 'sell1', n: { de: 'Erste Erde verkaufen', en: 'Sell your first soil' }, reward: 3, check: (s) => s.stats.soldKg > 0,
    text: { de: 'Verkaufe deine Erde beim Rohstoffankauf im Osten: auf die Waage und {k:interact}.', en: 'Sell your soil at the raw material buyer in the east: onto the scale, then {k:interact}.' } },
  { id: 'upgrade1', n: { de: 'Eimer kaufen', en: 'Buy a bucket' }, reward: 4, check: (s) => anyCont(s, (c) => !['haende', 'kohlesack', 'eimer_start'].includes(c.id)),
    text: { de: 'Kauf im Minenbedarf einen Eimer (4 €): ansehen, {k:interact}, Enter.', en: 'Buy a bucket (4 €) in the mining supply: look at it, {k:interact}, Enter.' } },
  { id: 'stones', n: { de: '2 kg Steine sammeln', en: 'Collect 2 kg of stones' }, reward: 5, prog: kgOf('stoneKg', 2), check: (s) => (s.stats.stoneKg || 0) >= 2,
    text: { de: 'Beim Graben bleiben Steine liegen. Sammle mit {k:interact} 2 kg ein, sie bringen 1 €/kg.', en: 'Digging leaves stones behind. Collect 2 kg with {k:interact}, they are worth 1 €/kg.' } },
  { id: 'shovel1', n: { de: 'Kinderschaufel kaufen', en: 'Buy the toy shovel' }, reward: 5, prog: saving(6), check: (s) => s.tools.some((id) => !(TOOLS.find((x) => x.id === id) || { soft: 1 }).soft),
    text: { de: 'Ab 0,5 m ist die Erde zu fest für die Hände: Kaufe die Kinderschaufel (6 €).', en: 'Below 0.5 m the soil is too firm for your hands: buy the toy shovel (6 €).' } },
  { id: 'skill1', n: { de: 'Erster Skill', en: 'First skill' }, reward: 5, check: (s) => Object.values(s.skills || {}).some((v) => v > 0),
    text: { de: 'Lerne im Tablet ({k:inventory}) unter „Skills“ etwas, zum Beispiel Kraft (1 Punkt).', en: 'Learn a skill in the tablet ({k:inventory}) under “Skills”, for example Strength (1 point).' } },
  { id: 'bucket2', n: { de: 'Großer Eimer', en: 'Large bucket' }, reward: 6, prog: saving(18), check: (s) => anyCont(s, (c) => c.id === 'eimer_gross' || c.id.startsWith('schubkarre')) || !!s.stats.beltPit,
    text: { de: 'Kaufe den großen Eimer (18 €): Er trägt 20 kg statt 10.', en: 'Buy the large bucket (18 €): it carries 20 kg instead of 10.' } },
  { id: 'trowel', n: { de: 'Gartenschaufel', en: 'Garden trowel' }, reward: 10, prog: saving(22), check: (s) => s.tools.some((id) => ((TOOLS.find((x) => x.id === id) || {}).kg || 0) >= 4.8),
    text: { de: 'Kaufe die Gartenschaufel (22 €) oder gleich etwas Größeres.', en: 'Buy the garden trowel (22 €) or something bigger right away.' } },
  { id: 'sold200', n: { de: '200 kg verkaufen', en: 'Sell 200 kg' }, reward: 15, prog: kgOf('soldKg', 200), check: (s) => s.stats.soldKg >= 200,
    text: { de: 'Verkaufe insgesamt 200 kg. Jede volle Ladung zählt.', en: 'Sell 200 kg in total. Every full load counts.' } },
  { id: 'sold500', n: { de: '500 kg verkaufen', en: 'Sell 500 kg' }, reward: 20, prog: kgOf('soldKg', 500), check: (s) => s.stats.soldKg >= 500,
    text: { de: 'Verkaufe insgesamt 500 kg. Die große Schaufel (60 €) hilft dabei.', en: 'Sell 500 kg in total. The shovel (60 €) helps.' } },
  { id: 'barrow', n: { de: 'Schubkarre', en: 'Wheelbarrow' }, reward: 25, prog: saving(80), check: (s) => anyCont(s, (c) => c.id.startsWith('schubkarre')) || !!s.stats.beltPit,
    text: { de: 'Spare auf die Garten-Schubkarre (80 €): 100 kg auf einmal statt 20.', en: 'Save up for the garden wheelbarrow (80 €): 100 kg at once instead of 20.' } },
];
export const WAYS = [
  { id: 'schiene', name: { de: 'Schiene', en: 'Rails' }, goals: [
  { id: 'cart', n: { de: 'Erste Fuhren', en: 'First loads' }, reward: 200, ...sold('cartKg', 300),
    text: { de: 'Bau 8 m Gleis und eine Lore (im Tablet: {k:inventory}, 400 €) und verkaufe damit 300 kg.', en: 'Build 8 m of track and a cart (in the tablet: {k:inventory}, 400 €) and sell 300 kg with it.' } },
  { id: 'cart1000', n: { de: '1.000 kg mit der Lore', en: '1,000 kg by cart' }, reward: 150, prog: kgOf('cartKg', 1000), check: (s) => (s.stats.cartKg || 0) >= 1000,
    text: { de: 'Verkaufe 1.000 kg mit der Lore. Sie fasst 500 kg auf einmal.', en: 'Sell 1,000 kg with the mine cart. It holds 500 kg at once.' } },
  { id: 'track25', n: { de: 'Lange Strecke', en: 'Long track' }, reward: 200, ...did('cart25', 2000, 'kg'),
    text: { de: 'Verkaufe 2.000 kg mit Loren, während dein Gleis mindestens 25 m lang ist.', en: 'Sell 2,000 kg by cart while your track is at least 25 m long.' } },
  { id: 'cart2', n: { de: 'Zwei Loren', en: 'Two carts' }, reward: 150, ...did('cart2', 3000, 'kg'),
    text: { de: 'Verkaufe 3.000 kg mit zwei Loren: Eine füllst du, die andere kippst du aus.', en: 'Sell 3,000 kg with two carts: fill one while the other is emptied.' } },
  { id: 'cart10t', n: { de: '10.000 kg', en: '10,000 kg' }, reward: 1000, prog: kgOf('cartKg', 10000), check: (s) => (s.stats.cartKg || 0) >= 10000,
    text: { de: 'Verkaufe insgesamt 10.000 kg mit deinen Loren.', en: 'Sell 10,000 kg in total with your mine carts.' } },
  { id: 'loco', n: { de: 'Grubenlok im Einsatz', en: 'Locomotive at work' }, reward: 5000, ...did('loco', 20000, 'kg'),
    text: { de: 'Lass eine Grubenlok (15.000 €) 20.000 kg fahren und von allein auskippen.', en: 'Let a mine locomotive (15,000 €) haul and tip 20,000 kg by itself.' } },
  { id: 'cartbig', n: { de: 'Große Ladung', en: 'Big loads' }, reward: 2000, ...did('big', 30000, 'kg'),
    text: { de: 'Kippe 30.000 kg aus großen Loren aus (4.500 € je Stück, 2.000 kg Ladung).', en: 'Tip 30,000 kg out of big carts (4,500 € each, they hold 2,000 kg).' } },
  ] },
  { id: 'band', name: { de: 'Förderband', en: 'Belts' }, goals: [
  { id: 'belt', n: { de: 'Förderband', en: 'Belt' }, reward: 200, needs: (s) => (hasPower(s) ? null : { de: 'Braucht zuerst Strom (Weg „Strom“).', en: 'Needs power first (way “Power”).' }), ...sold('beltKg', 200),
    text: { de: 'Bring 200 kg über ein Förderband bis in die Annahme. Ein Bodenverteiler gibt ihm Strom.', en: 'Bring 200 kg over a belt into the drop pit. A ground junction gives it power.' } },
  { id: 'belt1000', n: { de: '1.000 kg übers Band', en: '1,000 kg by belt' }, reward: 300, prog: kgOf('beltKg', 1000), check: (s) => (s.stats.beltKg || 0) >= 1000,
    text: { de: 'Grab direkt neben dem Band 1.000 kg. Wird der Platz knapp, verlängere das Band.', en: 'Dig 1,000 kg right next to the belt. If you run out of room, make the belt longer.' } },
  { id: 'hopper', n: { de: 'Trichter im Einsatz', en: 'Hopper at work' }, reward: 400, ...did('hopper', 3000, 'kg'),
    text: { de: 'Lass 3.000 kg durch einen Trichter (250 €) laufen.', en: 'Run 3,000 kg through a hopper (250 €).' } },
  { id: 'climb', n: { de: 'Steil nach oben', en: 'Straight up' }, reward: 400, ...did('up', 3000, 'kg'),
    text: { de: 'Hol 3.000 kg nach oben: Steilband (80 €/m), Becherwerk (40 €/m), Aufzug oder Kran.', en: 'Bring up 3,000 kg: steep belt (80 €/m), bucket elevator (40 €/m), lift or crane.' } },
  { id: 'furnace', n: { de: '50 kg Barren', en: '50 kg of bars' }, reward: 2000, ...did('bars', 50, 'kg'),
    text: { de: 'Schmilz 50 kg Barren im Schmelzofen (ab 3.000 €). Raseneisenerz gibt es ab 5 m.', en: 'Smelt 50 kg of bars in a furnace (from 3,000 €). Bog iron ore lies from 5 m down.' } },
  { id: 'silo', n: { de: 'Volles Lager', en: 'Busy storage' }, reward: 300, p: 2, ...did('silo', 5000, 'kg'),
    text: { de: 'Lass 5.000 kg durch ein Lager (Silo, 800 €) laufen. Es puffert, wenn es sich staut.', en: 'Run 5,000 kg through a storage silo (800 €). It is a buffer when things back up.' } },
  { id: 'sift', n: { de: 'Sauber gesiebt', en: 'Sieved clean' }, reward: 1000, p: 4, ...did('sift', 5000, 'kg'),
    text: { de: 'Schick 5.000 kg durch ein Sieb (2.500 €) in deinem Förderband.', en: 'Send 5,000 kg through a sieve (2,500 €) in your conveyor belt.' } },
  { id: 'motor', n: { de: 'Starker Bandmotor', en: 'Strong belt motor' }, reward: 4000, ...did('motor', 20000, 'kg'),
    text: { de: 'Verkaufe 20.000 kg über Bänder mit stärkerem Motor (5.000 €, Computer im Laden).', en: 'Sell 20,000 kg over belts with the stronger motor (5,000 €, shop computer).' } },
  { id: 'crusher', n: { de: 'Steine brechen', en: 'Crushing rock' }, reward: 10000, ...did('crush', 20000, 'kg'),
    text: { de: 'Zerkleinere 20.000 kg Gestein, Sand oder Kies im Steinbrecher (12.000 €).', en: 'Crush 20,000 kg of rock, sand or gravel in a stone crusher (12,000 €).' } },
  { id: 'clear', n: { de: 'Räumband im Einsatz', en: 'Clearing belt at work' }, reward: 4000, p: 4, ...did('clear', 5000, 'kg'),
    text: { de: 'Lass ein Räumband (12.000 €) 5.000 kg aus Haufen einsammeln.', en: 'Let a clearing conveyor (12,000 €) collect 5,000 kg from heaps.' } },
  { id: 'sort', n: { de: 'Gut sortiert', en: 'Well sorted' }, reward: 8000, p: 5, ...did('sort', 20000, 'kg'),
    text: { de: 'Schick 20.000 kg durch eine Sortieranlage (ab 25.000 €).', en: 'Send 20,000 kg through a sorting machine (from 25,000 €).' } },
  ] },
  { id: 'strom', name: { de: 'Strom', en: 'Power' }, goals: [
  { id: 'power', n: { de: 'Erster Strom', en: 'First power' }, reward: 250, ...did('strom', 3, 'min'),
    text: { de: 'Versorge 3 Minuten lang eine Maschine mit Strom, etwa ein Band per Generator (800 €).', en: 'Power a machine for 3 minutes, for example a belt with a generator (800 €).' } },
  { id: 'mast', n: { de: 'Strom über Masten', en: 'Power over poles' }, reward: 150, ...did('mast', 5, 'min'),
    text: { de: 'Versorge 5 Minuten lang Maschinen über zwei Strommasten (je 120 €, bis 30 m).', en: 'Power machines over two power poles for 5 minutes (120 € each, up to 30 m).' } },
  { id: 'solar', n: { de: 'Sonnenstrom', en: 'Solar power' }, reward: 1000, ...did('solar', 10, 'min'),
    text: { de: 'Versorge 10 Minuten lang Maschinen mit Solarstrom (3.000 €), solange es hell ist.', en: 'Power machines with solar for 10 minutes (3,000 €), while it is light.' } },
  { id: 'battery', n: { de: 'Strom aus dem Akku', en: 'Power from a battery' }, reward: 1000, ...did('batt', 5, 'min'),
    text: { de: 'Lass Maschinen 5 Minuten aus einem Akku (3.000 €) laufen. Sonne oder Wind laden ihn.', en: 'Run machines from a battery (3,000 €) for 5 minutes. Sun or wind charge it.' } },
  { id: 'wind', n: { de: 'Windstrom', en: 'Wind power' }, reward: 2500, ...did('wind', 20, 'min'),
    text: { de: 'Versorge 20 Minuten lang Maschinen mit Windstrom (Windrad 8.000 €).', en: 'Power machines with wind for 20 minutes (wind turbine 8,000 €).' } },
  { id: 'geo', n: { de: 'Strom aus Erdwärme', en: 'Geothermal power' }, reward: 40000, ...did('geo', 30, 'min'),
    text: { de: 'Versorge 30 Minuten Maschinen mit Erdwärme (150.000 €, ab 1.000 m Tiefe).', en: 'Power machines with geothermal heat for 30 minutes (150,000 €, below 1,000 m).' } },
  ] },
  { id: 'tiefe', name: { de: 'Tiefe', en: 'Depth' }, goals: [
  { id: 'pick', n: { de: 'Steine lösen', en: 'Loosening stone' }, reward: 150, ...did('loose', 60, 'kg'),
    text: { de: 'Löse 60 kg Feldstein oder Erz aus dem Boden. Dafür brauchst du die Spitzhacke (280 €).', en: 'Loosen 60 kg of fieldstone or ore. You need the pickaxe for it (280 €).' } },
  { id: 'lift', n: { de: '500 kg nach oben', en: '500 kg to the top' }, reward: 200, ...did('up', 500, 'kg'),
    text: { de: 'Hol 500 kg hoch: mit Eimerzug (90 €), Aufzug auf ein Band, Steilband oder Becherwerk.', en: 'Bring up 500 kg: bucket hoist (90 €), lift onto a belt, steep belt or elevator.' } },
  { id: 'depth35', n: { de: '35 m', en: '35 m' }, reward: 400, prog: toDepth(35), check: (s) => (s.stats.maxDepth || 0) >= 35,
    text: { de: 'Grabe 35 m tief bis in die Sand- und Kiesregion.', en: 'Dig 35 m deep into the sand & gravel region.' } },
  { id: 'depth80', n: { de: '80 m', en: '80 m' }, reward: 4000, prog: toDepth(80), check: (s) => (s.stats.maxDepth || 0) >= 80,
    text: { de: 'Grabe 80 m tief. Dort findest du die erste Kohle.', en: 'Dig 80 m deep. That is where you find the first coal.' } },
  { id: 'pickplus', n: { de: 'Harter Fels', en: 'Hard rock' }, reward: 1000, ...did('rock', 500, 'kg'),
    text: { de: 'Löse 500 kg Sandstein, Schiefer oder Härteres (bessere Spitzhacke, 1.200 €).', en: 'Loosen 500 kg of sandstone, slate or harder (improved pickaxe, 1,200 €).' } },
  { id: 'hammer', n: { de: 'Elektrisch graben', en: 'Digging electrically' }, reward: 5000, ...did('etool', 10000, 'kg'),
    text: { de: 'Grabe 10.000 kg mit einem Elektrowerkzeug, zum Beispiel Presslufthammer (6.000 €).', en: 'Dig 10,000 kg with an electric tool, for example the jackhammer (6,000 €).' } },
  { id: 'vacuum', n: { de: 'Haufen wegsaugen', en: 'Vacuuming heaps' }, reward: 4000, p: 4, ...did('vacuum', 5000, 'kg'),
    text: { de: 'Nimm 5.000 kg aus Haufen mit einem Sauger auf (15.000 €, braucht Strom).', en: 'Take up 5,000 kg from heaps with a vacuum (15,000 €, needs power).' } },
  { id: 'depth150', n: { de: '150 m', en: '150 m' }, reward: 8000, prog: toDepth(150), check: (s) => (s.stats.maxDepth || 0) >= 150,
    text: { de: 'Erreiche 150 m Tiefe, die Kalksteinregion.', en: 'Reach a depth of 150 m, the limestone region.' } },
  { id: 'tunnel', n: { de: 'Erster Stollen', en: 'First gallery' }, reward: 15000, p: 5, ...did('tunnel', 30, 'm'),
    text: { de: 'Grabe 30 m Stollen mit einem Tunnelbagger (60.000 €).', en: 'Dig 30 m of gallery with a tunnel excavator (60,000 €).' } },
  { id: 'srad', n: { de: '50 t im Tagebau', en: '50 t open-cast' }, reward: 20000, ...did('srad', 50000, 'kg'),
    text: { de: 'Lass einen Schaufelradbagger (ab 90.000 €) 50.000 kg abbauen.', en: 'Let a bucket-wheel excavator (from 90,000 €) dig 50,000 kg.' } },
  { id: 'winch', n: { de: '20 t aus dem Schacht', en: '20 t up the shaft' }, reward: 12000, ...did('winch', 20000, 'kg'),
    text: { de: 'Hol 20.000 kg mit der Fördermaschine (25.000 €) oder dem Becherband im Schacht hoch.', en: 'Bring up 20,000 kg with the hoisting engine (25,000 €) or the shaft’s bucket belt.' } },
  { id: 'pump', n: { de: 'Wasser abpumpen', en: 'Pumping water' }, reward: 2500, ...did('pump', 10, 'min'),
    text: { de: 'Ab 250 m dringt Wasser ein: Lass dort 10 Minuten lang eine Pumpe (3.000 €) laufen.', en: 'From 250 m water seeps in: run a pump (3,000 €) for 10 minutes.' } },
  { id: 'depth250', n: { de: '250 m', en: '250 m' }, reward: 25000, prog: toDepth(250), check: (s) => (s.stats.maxDepth || 0) >= 250,
    text: { de: 'Erreiche 250 m, die Erzregion. Ein Kilo bringt dort im Schnitt 3,70 €.', en: 'Reach 250 m, the ore region. A kilo is worth 3.70 € there on average.' } },
  { id: 'tbm', n: { de: '50 m Bohrschacht', en: '50 m of bored shaft' }, reward: 60000, ...did('bore', 50, 'm'),
    text: { de: 'Bohre 50 m mit einer Tunnelbohrmaschine (600.000 €). Je Schicht braucht sie Barren.', en: 'Bore 50 m with a tunnel boring machine (600,000 €). It needs bars at every layer.' } },
  { id: 'sole', n: { de: 'Erste Sohle', en: 'First level' }, reward: 40000, check: (s) => (s.shafts || []).some((sh) => (sh.soles || []).length > 0),
    text: { de: 'Lass die Bohrmaschine deine erste Sohle anlegen: im Menü eine Tiefe anhaken.', en: 'Let the boring machine build your first level: tick a depth in its menu.' } },
  { id: 'depth450', n: { de: '450 m', en: '450 m' }, reward: 50000, prog: toDepth(450), check: (s) => (s.stats.maxDepth || 0) >= 450,
    text: { de: 'Erreiche 450 m, die Kristallregion. Dort brauchst du einen Grubenlüfter.', en: 'Reach 450 m, the crystal region. You need a mine fan there.' } },
  { id: 'fan', n: { de: 'Frische Luft', en: 'Fresh air' }, reward: 1500, p: 4, ...did('fan', 10, 'min'),
    text: { de: 'Lass 10 Minuten lang einen Grubenlüfter (2.000 €) in mindestens 450 m Tiefe laufen.', en: 'Run a mine fan (2,000 €) for 10 minutes at a depth of at least 450 m.' } },
  { id: 'head2', n: { de: '700 m', en: '700 m' }, reward: 200000, prog: toDepth(700), check: (s) => (s.stats.maxDepth || 0) >= 700,
    text: { de: 'Erreiche 700 m, das Tiefengestein. Der Erzbohrkopf (1,5 Mio. €) bohrt bis 1.000 m.', en: 'Reach 700 m, the deep rock. The ore head (1.5 million €) bores down to 1,000 m.' } },
  { id: 'depth1000', n: { de: '1.000 m', en: '1,000 m' }, reward: 250000, prog: toDepth(995), check: (s) => (s.stats.maxDepth || 0) >= 995,
    text: { de: 'Erreiche 1.000 m, die Vulkanregion. Ab etwa 850 m brauchst du eine Kühlweste.', en: 'Reach 1,000 m, the volcanic region. From about 850 m you need a cooling vest.' } },
  { id: 'head3', n: { de: '1.400 m', en: '1,400 m' }, reward: 500000, prog: toDepth(1395), check: (s) => (s.stats.maxDepth || 0) >= 1395,
    text: { de: 'Erreiche 1.400 m, den Erdmantel. Der Diamantbohrkopf (5 Mio. €) bohrt bis 2.000 m.', en: 'Reach 1,400 m, the mantle. The diamond head (5 million €) bores down to 2,000 m.' } },
  { id: 'depth2000', n: { de: '2.000 m', en: '2,000 m' }, reward: 750000, prog: toDepth(1995), check: (s) => (s.stats.maxDepth || 0) >= 1995,
    text: { de: 'Erreiche 2.000 m, den Rand des äußeren Kerns.', en: 'Reach 2,000 m, the edge of the outer core.' } },
  { id: 'head4', n: { de: '2.600 m', en: '2,600 m' }, reward: 1000000, prog: toDepth(2595), check: (s) => (s.stats.maxDepth || 0) >= 2595,
    text: { de: 'Erreiche 2.600 m, den inneren Erdkern. Dafür brauchst du den Kernbohrkopf (12 Mio. €).', en: 'Reach 2,600 m, the inner core. You need the core head for it (12 million €).' } },
  { id: 'core', n: { de: 'Kernmetall', en: 'Core metal' }, reward: 0, prog: kgOf('coreSold', 100), check: (s) => (s.stats.coreSold || 0) >= 100,
    text: { de: 'Fördere und verkaufe 100 kg Kernmetall aus dem inneren Erdkern.', en: 'Mine and sell 100 kg of core metal from the inner core.' } },
  ] },
];
// Master tasks (0.5.353): very hard, only points. The best day or the longest row counts, see dayBook in game.js
const best = (key, need, unit) => ({ prog: (s) => [Math.max((s.best || {})[key] || 0, unit === '€' || unit === 't' ? ((s.today || {})[key] || 0) : 0), need, unit], check: (s) => ((s.best || {})[key] || 0) >= need || ((unit === '€' || unit === 't') && ((s.today || {})[key] || 0) >= need) });
// 0.5.354: a day on which you sell some of every gem / of every metal bar; `hint` names what is still missing today
export const GEMS = ['topas', 'amethyst', 'smaragd', 'saphir', 'rubin', 'diamant'], ALL_BARS = Object.keys(MATERIALS).filter((m) => m.endsWith('barren'));
export const DAY_SETS = [{ key: 'gems', mats: GEMS, kg: 20 }, { key: 'sorts', mats: ALL_BARS, kg: 50 }];
export const setCount = (s, q) => q.mats.filter((m) => ((s.matNow || {})[m] || 0) >= q.kg - 0.001).length;
const daySet = (key) => { const q = DAY_SETS.find((x) => x.key === key), ok = (s) => ((s.best || {})[key] || 0) >= q.mats.length, left = (s) => q.mats.filter((m) => ((s.matNow || {})[m] || 0) < q.kg - 0.001);
  return { prog: (s) => [ok(s) ? q.mats.length : setCount(s, q), q.mats.length, ''], check: ok, hint: (s) => { const L = left(s); return L.length && L.length < q.mats.length ? { de: 'Heute fehlt noch: ' + L.map((m) => MATERIALS[m].name.de).join(', '), en: 'Still missing today: ' + L.map((m) => MATERIALS[m].name.en).join(', ') } : null; } }; };
export const MASTER = [
  { id: 'm_gross', n: { de: '5 Großaufträge', en: '5 big orders' }, ...best('bigs', 5, ''), text: { de: 'Erfülle fünf Großaufträge hintereinander, ohne einen abzugeben oder zu verpassen.', en: 'Fulfil five big orders in a row without giving one up or missing it.' } },
  { id: 'm_euro', n: { de: '5 Mio. € am Tag', en: '5 million € a day' }, ...best('eur', 5000000, '€'), text: { de: 'Verdiene an einem Spieltag fünf Millionen Euro.', en: 'Earn five million euros on one day of the game.' } },
  { id: 'm_tonnen', n: { de: '300 t am Tag', en: '300 t a day' }, ...best('t', 300, 't'), text: { de: 'Verkaufe an einem Spieltag 300 Tonnen.', en: 'Sell 300 tonnes on one day of the game.' } },
  { id: 'm_barren', n: { de: '10 t Barren am Tag', en: '10 t of bars a day' }, ...best('bars', 10, 't'), text: { de: 'Schmilz an einem Spieltag 10 Tonnen Barren.', en: 'Smelt 10 tonnes of bars on one day of the game.' } },
  { id: 'm_gruen', n: { de: 'Ein Tag ohne Kohle', en: 'A day without coal' }, ...best('green', 1, ''), text: { de: 'Betreibe einen ganzen Tag lang mindestens 100 kW nur mit Wind, Sonne und Erdwärme.', en: 'Run at least 100 kW for a whole day on wind, sun and geothermal power alone.' } },
  { id: 'm_edel', n: { de: 'Edelsteinsammlung', en: 'Gem collection' }, ...daySet('gems'), text: { de: 'Verkaufe an einem Tag je 20 kg Topas, Amethyst, Smaragd, Saphir, Rubin und Diamant.', en: 'Sell 20 kg each of topaz, amethyst, emerald, sapphire, ruby and diamond on one day.' } },
  { id: 'm_sorten', n: { de: 'Alle neun Barren', en: 'All nine bars' }, ...daySet('sorts'), text: { de: 'Verkaufe an einem Spieltag von jeder der neun Barrensorten mindestens 50 kg.', en: 'Sell at least 50 kg of each of the nine kinds of metal bars on one day of the game.' } },
  { id: 'm_nacht', n: { de: 'Große Nacht: 100 t', en: 'Big night: 100 t' }, ...best('nightT', 100, 't'), text: { de: 'Verkaufe in einer Nacht zwischen 22 und 6 Uhr 100 Tonnen.', en: 'Sell 100 tonnes in one night, between 22 and 6.' } },
].map((g) => ({ ...g, reward: 0, p: 10 }));
// trade (0.5.359): in the list under “Beginning”, but not one of the first steps
export const TRADE = [
  { id: 'order1', n: { de: 'Erster Auftrag', en: 'First order' }, reward: 100, p: 2, check: (s) => (s.stats.orders || 0) >= 1,
    text: { de: 'Erfülle einen Händlerauftrag (Tablet, „Aufträge“). Ab Tag 2 kommen laufend neue.', en: 'Fill a trader order (tablet, “Orders”). New ones keep coming from day 2.' } },
];
export const GOALS = [...START, ...WAYS.flatMap((w) => w.goals), ...MASTER, ...TRADE];
// points: 1 for each of the first steps, then 2, 4 and 5, the later the more (0.5.353). [how many bring 2, how many 4]
for (const g of START) g.p = 1;
for (const [id, a, b] of [['schiene', 3, 2], ['band', 3, 2], ['strom', 2, 2], ['tiefe', 6, 8]]) WAYS.find((w) => w.id === id).goals.filter((g) => !g.p).forEach((g, i) => { g.p = i < a ? 2 : i < a + b ? 4 : 5; });   // (the eight of 0.5.359 bring their own)
export const FIRST = 5, MAX_PINS = 5;
// the groups of the task list in the tablet
export const TASKS = [{ id: 'anfang', name: { de: 'Anfang', en: 'Beginning' }, goals: [...START.slice(FIRST), ...TRADE] }, ...WAYS, { id: 'meister', name: { de: 'Meister', en: 'Master' }, goals: MASTER }];


// ---- Neustart-Bonus: dauerhafte Freischaltungen für Kernsplitter (bleiben über alle Durchgänge) ----
export const PRESTIGE_DEPTH = 1000;
// Progress towards the earth's core (0.5.202): the core starts where the last region ends (3,000 m)
export const CORE_DEPTH = REGIONS[REGIONS.length - 1].to;
export function coreProgress(maxDepth) {
  const d = Math.max(0, maxDepth || 0), reg = REGIONS.find((r) => d < r.to) || null, i = reg ? REGIONS.indexOf(reg) : REGIONS.length;
  return { depth: d, pct: Math.min(100, d / CORE_DEPTH * 100), left: Math.max(0, CORE_DEPTH - d), region: reg, next: reg ? { name: reg.name, to: reg.to, left: reg.to - d } : null, index: i, reached: d >= CORE_DEPTH };
}
export const PERKS = [
  { id: 'kapital',     name: { de: 'Startkapital', en: 'Starting capital' }, desc: { de: '+1.000 € zu Beginn jedes Durchgangs', en: '+1,000 € at the start of every run' }, max: 10, cost: (l) => 3 * (l + 1) },
  { id: 'ausruestung', name: { de: 'Startausrüstung', en: 'Starting gear' }, desc: { de: 'Stufe 1: Spitzhacke + Schubkarre · 2: Verbesserte Spitzhacke · 3: Presslufthammer + 800 €', en: 'Level 1: pickaxe + wheelbarrow · 2: improved pickaxe · 3: jackhammer + 800 €' }, max: 3, cost: (l) => [5, 15, 40][l] },
  { id: 'bergmann',    name: { de: 'Erfahrener Bergmann', en: 'Seasoned miner' }, desc: { de: '+5 % Grabmenge (wirkt sofort)', en: '+5 % dig yield (applies at once)' }, max: 10, cost: (l) => 4 * (l + 1) },
  { id: 'kontakte',    name: { de: 'Gute Kontakte', en: 'Good contacts' }, desc: { de: '+5 % Verkaufserlös (wirkt sofort)', en: '+5 % sale price (applies at once)' }, max: 10, cost: (l) => 4 * (l + 1) },
  { id: 'grundstueck', name: { de: 'Großes Grundstück', en: 'Large property' }, desc: { de: 'Start mit der ersten Grundstückserweiterung', en: 'Start with the first property expansion' }, max: 1, cost: () => 20 },
  { id: 'vorraete',    name: { de: 'Vorräte', en: 'Supplies' }, desc: { de: 'Pro Stufe zum Start: 5 Säcke Kohle vor dem Laden', en: 'Per level at the start: 5 sacks of coal in front of the shop' }, max: 3, cost: (l) => 3 * (l + 1) },
];
// Kernsplitter for a run: money earned, depth below 1,000 m and core metal sold
export function shardsFor(s) {
  const st = s.stats || {};
  if ((st.maxDepth || 0) < PRESTIGE_DEPTH) return 0;
  return Math.floor((Math.floor(10 * Math.sqrt((st.earned || 0) / 1e6) + ((st.maxDepth || 0) - PRESTIGE_DEPTH) / 100 + (st.coreSold || 0) / 10) + 5 + (st.bigShards || 0)) * (1 + worldPlus(s.meta && s.meta.cond)));   // big orders and hard worlds bring more (0.5.282)
}
// Werkzeug-Upgrades (0.5.109): je Stufe +10 % Abbaumenge und −5 % Pause; Preis 40 % des Werkzeugs, je Stufe ×1,6
export const TOOL_UP = { max: 3, kgPer: 0.10, speedPer: 0.05, baseFrac: 0.4, mult: 1.6 };
export const toolUpPrice = (t, lvl) => Math.round(Math.max(1, t.price * TOOL_UP.baseFrac) * Math.pow(TOOL_UP.mult, lvl) * 100) / 100;
// 0.5.290: tools and containers can be sold back at the shop for half of what they cost (upgrades of the tool included)
export const RESALE = 0.5;
const half = (v) => Math.round(v * RESALE * 100) / 100;
// upgrades belong to the kind of tool: they are paid back with the last copy only
export function resaleTool(s, t) { let v = t.price; const n = s.tools.filter((id) => id === t.id).length > 1 ? 0 : (s.toolUp && s.toolUp[t.id]) || 0; for (let i = 0; i < n; i++) v += toolUpPrice(t, i); return half(v); }
export const resaleCont = (c) => half(c.price);
// 0.5.208: some parts only appear in the shop once another part has been bought / placed (it.after = part id)
export const afterOk = (it, s) => !it.after || (s.items && s.items[it.after] > 0) || !!(s.known && s.known[it.after]) || (s.placed || []).some((p) => p.t === it.after);
