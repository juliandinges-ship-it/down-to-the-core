// Masterkatalog. `status`: 'aktiv' (in dieser Version spielbar) | 'geplant'.
// Werte sind vorläufig und werden im Balancing angepasst.

export const MATERIALS = {
  erde:        { name: { de: 'Erde', en: 'Soil' },          price: 0.25, hardness: 1, color: '#6b4a2f', status: 'aktiv' },
  lehm:        { name: { de: 'Lehm', en: 'Clay' },          price: 0.40, hardness: 2, color: '#a0623a', status: 'aktiv' },
  feldstein:   { name: { de: 'Feldstein', en: 'Fieldstone' }, price: 0.90, hardness: 3, color: '#8a8a86', status: 'aktiv' },
  grundgestein:{ name: { de: 'Grundgestein', en: 'Bedrock' }, price: 0,    hardness: 99, color: '#3d3d3d', status: 'aktiv' },
};

// kg = Abbaumenge pro Grabung, depth/radius = sichtbarer Abtrag, interval = Sekunden pro Grabung,
// hard = maximale Materialhärte, reach = Reichweite (m), stamina = Ausdauer pro Grabung.
export const TOOLS = [
  { id: 'haende',         name: { de: 'Bloße Hände', en: 'Bare hands' },        price: 0,   kg: 0.10, depth: 0.12,  radius: 0.53, interval: 0.55, hard: 1, reach: 2.6, stamina: 4 },
  { id: 'loeffel',        name: { de: 'Löffel', en: 'Spoon' },                  price: 1.5, kg: 0.22, depth: 0.15,  radius: 0.53, interval: 0.45, hard: 1, reach: 2.5, stamina: 3 },
  { id: 'kinderschaufel', name: { de: 'Kinderschaufel', en: 'Toy shovel' },      price: 6,   kg: 0.50, depth: 0.21,  radius: 0.60, interval: 0.55, hard: 1, reach: 2.7, stamina: 4 },
  { id: 'gartenschaufel', name: { de: 'Gartenschaufel', en: 'Garden trowel' },   price: 22,  kg: 1.20, depth: 0.27,  radius: 0.65, interval: 0.55, hard: 2, reach: 2.7, stamina: 5 },
  { id: 'schaufel',       name: { de: 'Große Schaufel', en: 'Shovel' },          price: 90,  kg: 3.00, depth: 0.39,  radius: 0.78, interval: 0.75, hard: 2, reach: 3.0, stamina: 7 },
  { id: 'spaten',         name: { de: 'Spaten', en: 'Spade' },                   price: 240, kg: 4.50, depth: 0.48,  radius: 0.83, interval: 0.80, hard: 2, reach: 3.0, stamina: 8 },
  { id: 'spitzhacke',     name: { de: 'Spitzhacke', en: 'Pickaxe' },            price: 420, kg: 2.20, depth: 0.33,  radius: 0.65, interval: 0.85, hard: 3, reach: 3.0, stamina: 9 },
];

export const CONTAINERS = [
  { id: 'haende',      name: { de: 'Hände', en: 'Hands' },               price: 0,  cap: 1.0 },
  { id: 'eimer_klein', name: { de: 'Kleiner Eimer', en: 'Small bucket' }, price: 4,  cap: 5 },
  { id: 'eimer_gross', name: { de: 'Großer Eimer', en: 'Large bucket' },  price: 18, cap: 12 },
  // wheelbarrows: barrow = model file; speed = walking speed factor while pushing; reach = drop distance in front
  { id: 'schubkarre',   name: { de: 'Garten-Schubkarre', en: 'Garden wheelbarrow' }, price: 140, cap: 50, barrow: 'klein', speed: 0.85 },
  { id: 'schubkarre_m', name: { de: 'Bau-Schubkarre', en: 'Builder wheelbarrow' },  price: 450, cap: 100, barrow: 'mittel', speed: 0.8 },
  { id: 'schubkarre_g', name: { de: 'Profi-Schubkarre (2 Räder)', en: 'Pro wheelbarrow (2 wheels)' }, price: 1400, cap: 180, barrow: 'gross', speed: 0.7 },
];

// One-time equipment
export const GEAR = [
  { id: 'taschenlampe', name: { de: 'Stirnlampe', en: 'Head lamp' }, desc: { de: 'Licht für Nacht und Tunnel – Taste F', en: 'Light for night and tunnels – key F' }, price: 3 },
];

// Placeable objects (bought into storage, placed in build mode, free to pick up again)
export const PLACEABLES = [
  { id: 'leiter',      name: { de: 'Holzleiter', en: 'Wooden ladder' },  desc: { de: '3 m – zum Hoch- und Runterklettern', en: '3 m – climb up and down' }, price: 12 },
  { id: 'stuetze',     name: { de: 'Holzstütze', en: 'Timber prop' },    desc: { de: 'Stützt Decken ab (Einsturz-System folgt)', en: 'Supports ceilings (cave-ins follow later)' }, price: 6 },
  { id: 'baustrahler', name: { de: 'Baustrahler', en: 'Work light' },     desc: { de: 'Leuchtet Gruben und Tunnel aus', en: 'Lights up pits and tunnels' }, price: 25 },
];

export const SKILLS = [
  { id: 'kraft',     name: { de: 'Kraft', en: 'Strength' },        desc: { de: '+12 % Abbaumenge, +3 % Tempo mit Schubkarre', en: '+12 % dig yield, +3 % wheelbarrow speed' },       max: 10, base: 5,  mult: 1.8 },
  { id: 'ausdauer',  name: { de: 'Ausdauer', en: 'Stamina' },      desc: { de: '+15 maximale Ausdauer', en: '+15 max stamina' },  max: 8,  base: 4,  mult: 1.7 },
  { id: 'tragkraft', name: { de: 'Tragfähigkeit', en: 'Carrying' }, desc: { de: '+12 % mit bloßen Händen, volle Behälter bremsen 10 % weniger', en: '+12 % bare-hand carrying, full containers slow you 10 % less' },    max: 10, base: 6,  mult: 1.8 },
  { id: 'laufen',    name: { de: 'Laufgeschwindigkeit', en: 'Move speed' }, desc: { de: '+5 % Tempo', en: '+5 % speed' },      max: 6,  base: 8,  mult: 1.9 },
  { id: 'handel',    name: { de: 'Handelsstufe', en: 'Trading' },  desc: { de: '+4 % Verkaufserlös', en: '+4 % sale price' },   max: 8,  base: 25, mult: 2.0 },
];
// ---- Ziele: immer genau eines ist aktiv; check(s) prüft den Spielstand, reward in €. (Plan: docs/SPIELPLAN.md)
const anyCont = (s, f) => s.conts.some(f);
export const GOALS = [
  { id: 'dig1',     reward: 0.5, check: (s) => s.stats.dugKg >= 1,
    text: { de: 'Grabe 1 kg Erde mit bloßen Händen (linke Maustaste auf deinem Grundstück halten).', en: 'Dig 1 kg of soil with your bare hands (hold left mouse on your property).' } },
  { id: 'sell1',    reward: 1, check: (s) => s.stats.soldKg > 0,
    text: { de: 'Verkaufe deinen Aushub beim Rohstoffankauf (Weg nach Osten, dort E).', en: 'Sell your dirt at the raw material buyer (path to the east, press E there).' } },
  { id: 'tool1',    reward: 1, check: (s) => s.tools.length > 1,
    text: { de: 'Kaufe im Minenbedarf dein erstes Werkzeug.', en: 'Buy your first tool at the mining supply.' } },
  { id: 'lamp',     reward: 2, check: (s) => s.gear.includes('taschenlampe'),
    text: { de: 'Kaufe die Stirnlampe – nachts und unter der Erde brauchst du Licht.', en: 'Buy the head lamp – you need light at night and underground.' } },
  { id: 'bucket',   reward: 3, check: (s) => anyCont(s, (c) => c.id.startsWith('eimer')),
    text: { de: 'Kaufe einen Eimer – damit trägst du deutlich mehr.', en: 'Buy a bucket – you can carry much more with it.' } },
  { id: 'earn50',   reward: 5, check: (s) => s.stats.earned >= 50,
    text: { de: 'Verdiene insgesamt 50 €.', en: 'Earn 50 € in total.' } },
  { id: 'depth5',   reward: 8, check: (s) => (s.stats.maxDepth || 0) >= 5,
    text: { de: 'Grabe 5 m tief. Tipp: Leitern helfen beim Hochkommen.', en: 'Dig 5 m deep. Tip: ladders help you climb out.' } },
  { id: 'barrow',   reward: 15, check: (s) => anyCont(s, (c) => c.id.startsWith('schubkarre')),
    text: { de: 'Kaufe eine Schubkarre.', en: 'Buy a wheelbarrow.' } },
  { id: 'skill',    reward: 10, check: (s) => Object.values(s.skills).some((v) => v > 0),
    text: { de: 'Verbessere eine Fähigkeit im Minenbedarf.', en: 'Improve a skill at the mining supply.' } },
  { id: 'depth12',  reward: 25, check: (s) => (s.stats.maxDepth || 0) >= 12,
    text: { de: 'Grabe 12 m tief – darunter wird es steinig.', en: 'Dig 12 m deep – it gets stony below.' } },
  { id: 'pick',     reward: 40, check: (s) => s.tools.includes('spitzhacke'),
    text: { de: 'Kaufe die Spitzhacke, um Feldsteine abzubauen.', en: 'Buy the pickaxe to mine fieldstone.' } },
  { id: 'earn1000', reward: 60, check: (s) => s.stats.earned >= 1000,
    text: { de: 'Verdiene insgesamt 1.000 €.', en: 'Earn 1,000 € in total.' } },
  { id: 'bedrock',  reward: 100, check: (s) => (s.stats.maxDepth || 0) >= 22,
    text: { de: 'Grabe bis hinunter zum Grundgestein.', en: 'Dig all the way down to the bedrock.' } },
  { id: 'shaft',    reward: 0, check: (s) => s.money >= 1500,
    text: { de: 'Spare 1.500 € für den Förderschacht zu Sohle 2 (Sand & Kies).', en: 'Save 1,500 € for the mine shaft to level 2 (sand & gravel).' } },
];

// Sohlen (Regionen) – Planungsdaten, aktiv ab Meilenstein 2. Tiefe in m, Schacht-Preis in €.
export const LEVELS = [
  { n: 1, name: { de: 'Oberboden & Lehm', en: 'Topsoil & clay' }, from: 0, to: 26, shaft: 0 },
  { n: 2, name: { de: 'Sand & Kies', en: 'Sand & gravel' }, from: 35, to: 80, shaft: 1500 },
  { n: 3, name: { de: 'Sedimentgestein', en: 'Sedimentary rock' }, from: 80, to: 150, shaft: 8000 },
  { n: 4, name: { de: 'Kalkstein', en: 'Limestone' }, from: 150, to: 250, shaft: 35000 },
  { n: 5, name: { de: 'Erzregion', en: 'Ore region' }, from: 250, to: 450, shaft: 140000 },
  { n: 6, name: { de: 'Kristallregion', en: 'Crystal region' }, from: 450, to: 700, shaft: 500000 },
  { n: 7, name: { de: 'Tiefengestein', en: 'Deep rock' }, from: 700, to: 1000, shaft: 1.8e6 },
  { n: 8, name: { de: 'Vulkanregion', en: 'Volcanic region' }, from: 1000, to: 1400, shaft: 6e6 },
  { n: 9, name: { de: 'Erdmantel', en: 'Mantle' }, from: 1400, to: 2000, shaft: 2e7 },
  { n: 10, name: { de: 'Äußerer Kernbereich', en: 'Outer core' }, from: 2000, to: 2600, shaft: 7e7 },
  { n: 11, name: { de: 'Innerer Erdkern', en: 'Inner core' }, from: 2600, to: 3000, shaft: 2.5e8 },
];

export const skillPrice = (s, lvl) => Math.round(s.base * Math.pow(s.mult, lvl) * 100) / 100;

// ---------- Langfristige Planung (noch nicht spielbar) ----------
export const PLAN = {
  regionen: [
    ['Oberboden', 0, 10], ['Lehmregion', 10, 35], ['Sand- und Kiesregion', 35, 80], ['Sedimentgestein', 80, 150],
    ['Kalksteinregion', 150, 250], ['Erzregion', 250, 450], ['Kristallregion', 450, 700], ['Tiefengestein', 700, 1000],
    ['Vulkanregion', 1000, 1400], ['Erdmantel', 1400, 2000], ['Äußerer Kernbereich', 2000, 2600], ['Innerer Erdkern', 2600, 3000],
  ],
  rohstoffe: ['Erde', 'Lehm', 'Sand', 'Kies', 'Feldstein', 'Kalkstein', 'Sandstein', 'Schiefer', 'Granit', 'Basalt', 'Kohle',
    'Kupfer', 'Eisen', 'Zinn', 'Zink', 'Blei', 'Nickel', 'Silber', 'Gold', 'Platin', 'Quarz', 'Amethyst', 'Topas', 'Smaragd',
    'Saphir', 'Rubin', 'Diamant', 'Obsidian', 'Schwefel', 'Magma-Kristall', 'Mantelgestein', 'Kernmetall'],
  werkzeuge: ['Bloße Hände', 'Löffel', 'Kinderschaufel', 'Gartenschaufel', 'Große Schaufel', 'Spaten', 'Spitzhacke',
    'Verbesserte Spitzhacke', 'Presslufthammer', 'Elektrische Bohrmaschine', 'Professioneller Bohrer', 'Industrieller Bohrer',
    'Dynamit', 'Minibagger', 'Bagger', 'Tunnelbohrmaschine'],
  transport: ['Hände', 'Kleiner Eimer', 'Großer Eimer', 'Schubkarre', 'Größere Schubkarre', 'Elektrische Schubkarre',
    'Motorisierter Dumper', 'Kleiner Radlader', 'Transport-LKW', 'Lore', 'Förderband', 'Lastenaufzug', 'Rohrtransport'],
  faehigkeiten: ['Kraft', 'Handabbau', 'Ausdauer', 'Ausdauerregeneration', 'Laufgeschwindigkeit', 'Sprintgeschwindigkeit',
    'Tragfähigkeit', 'Grabungsgeschwindigkeit', 'Werkzeughandhabung', 'Sprungfähigkeit', 'Widerstandsfähigkeit',
    'Handelsstufe', 'Reparaturgeschwindigkeit', 'Baugeschwindigkeit', 'Effizienz'],
  maschinen: ['Einfaches Sieb', 'Rüttelsieb', 'Sortiermaschine', 'Steinbrecher', 'Materialfilter', 'Schmelzofen',
    'Förderband (offen/geschlossen/schräg)', 'Verteiler', 'Zusammenführung', 'Übergabestation', 'Lastenaufzug', 'Personenaufzug',
    'Wasserpumpe', 'Belüftung', 'Solarmodul', 'Windkraftanlage', 'Kohlegenerator', 'Geothermiekraftwerk', 'Batterie', 'Akku'],
};
