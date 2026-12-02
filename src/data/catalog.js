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
  { id: 'tragkraft', name: { de: 'Tragfähigkeit', en: 'Carrying' }, desc: { de: '+12 % Tragen mit bloßen Händen (Behälter haben feste Größe)', en: '+12 % bare-hand carrying (containers have a fixed size)' },    max: 10, base: 6,  mult: 1.8 },
  { id: 'laufen',    name: { de: 'Laufgeschwindigkeit', en: 'Move speed' }, desc: { de: '+5 % Tempo', en: '+5 % speed' },      max: 6,  base: 8,  mult: 1.9 },
  { id: 'handel',    name: { de: 'Handelsstufe', en: 'Trading' },  desc: { de: '+4 % Verkaufserlös', en: '+4 % sale price' },   max: 8,  base: 25, mult: 2.0 },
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
