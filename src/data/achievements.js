// Erfolge (0.5.114): dauerhafte Abzeichen, bleiben auch nach einem Neustart (Prestige) erhalten (state.meta.ach).
// reward: kleiner Geldbetrag (money) und bei wenigen großen Erfolgen Kernsplitter (shards). hidden: Name/Text erst nach dem Erreichen sichtbar.
const found = (s, id) => !!(s.stats.found && s.stats.found[id]);
const baggerM = (s) => s.placed.reduce((a, p) => a + (p.t === 'bagger' ? (p.u || 0) : 0), 0);
// deepest pit of a bucket-wheel excavator, also of one that has been taken down again
const pitM = (s) => [...s.placed, ...(s.srPits || [])].reduce((a, p) => (SRAD[p.t] ? Math.max(a, pitDepth(p)) : a), 0);
import { SRAD, pitDepth } from '../game/srad.js';
import { worked } from '../game/betrieb.js';
import { FINDS } from './fundstuecke.js';
const nFinds = (s) => Object.values((s.meta && s.meta.finds) || {}).filter((e) => e && e.ever).length;
const D = (s) => s.stats.maxDepth || 0;

export const ACHIEVEMENTS = [
  // Graben und Tiefe
  { id: 'kg1t',      money: 25,   check: (s) => s.stats.dugKg >= 1000,   name: { de: 'Die erste Tonne', en: 'The first ton' },            desc: { de: 'Grabe insgesamt 1 Tonne Material.', en: 'Dig 1 ton of material in total.' } },
  { id: 'kg100t',    money: 250,  check: (s) => s.stats.dugKg >= 100000, name: { de: 'Erdbewegung', en: 'Earthmover' },                  desc: { de: 'Grabe insgesamt 100 Tonnen.', en: 'Dig 100 tons in total.' } },
  { id: 'tief50',    money: 40,   check: (s) => D(s) >= 50,   name: { de: 'Fünfzig Meter', en: 'Fifty metres' },        desc: { de: 'Erreiche 50 m Tiefe.', en: 'Reach 50 m depth.' } },
  { id: 'tief200',   money: 150,  check: (s) => D(s) >= 200,  name: { de: 'Maulwurf', en: 'Mole' },                     desc: { de: 'Erreiche 200 m Tiefe.', en: 'Reach 200 m depth.' } },
  { id: 'tief1000',  money: 800,  check: (s) => D(s) >= 1000, name: { de: 'Ein Kilometer unter Tage', en: 'A kilometre down' }, desc: { de: 'Erreiche 1.000 m Tiefe.', en: 'Reach 1,000 m depth.' } },
  { id: 'tief2500',  money: 3000, shards: 1, hidden: true, check: (s) => D(s) >= 2500, name: { de: 'Fast am Kern', en: 'Almost at the core' }, desc: { de: 'Erreiche 2.500 m Tiefe.', en: 'Reach 2,500 m depth.' } },
  // Geld und Verkauf
  { id: 'geld10k',   money: 50,   check: (s) => s.stats.earned >= 1e4, name: { de: 'Kleines Geschäft', en: 'Small business' },        desc: { de: 'Verdiene insgesamt 10.000 €.', en: 'Earn 10,000 € in total.' } },
  { id: 'geld1m',    money: 500,  check: (s) => s.stats.earned >= 1e6, name: { de: 'Millionär', en: 'Millionaire' },                 desc: { de: 'Verdiene insgesamt 1.000.000 €.', en: 'Earn 1,000,000 € in total.' } },
  { id: 'geld100m',  money: 5000, shards: 1, check: (s) => s.stats.earned >= 1e8, name: { de: 'Bergbaumagnat', en: 'Mining tycoon' },    desc: { de: 'Verdiene insgesamt 100.000.000 €.', en: 'Earn 100,000,000 € in total.' } },
  { id: 'verkauf10t', money: 50,  check: (s) => s.stats.soldKg >= 10000, name: { de: 'Guter Lieferant', en: 'Reliable supplier' },   desc: { de: 'Verkaufe insgesamt 10 Tonnen.', en: 'Sell 10 tons in total.' } },
  // Werkzeuge und Fähigkeiten
  { id: 'werkzeug5', money: 30,   check: (s) => Object.values(s.stats.toolKg || {}).filter((kg) => kg >= 10).length >= 5, name: { de: 'Werkzeugkasten', en: 'Toolbox' },                  desc: { de: 'Grabe mit 5 verschiedenen Werkzeugen je 10 kg.', en: 'Dig 10 kg with each of 5 different tools.' } },
  { id: 'upgrade3',  money: 100,  check: (s) => worked(s, 'up3') >= 1000, name: { de: 'Feinschliff', en: 'Fine tuning' }, desc: { de: 'Grabe 1 Tonne mit einem Werkzeug auf Stufe 3.', en: 'Dig 1 ton with a tool upgraded to level 3.' } },
  { id: 'skill20',   money: 120,  check: (s) => Object.values(s.skills || {}).reduce((a, v) => a + v, 0) >= 20, name: { de: 'Erfahrener Gräber', en: 'Seasoned digger' }, desc: { de: 'Habe insgesamt 20 Fähigkeitsstufen.', en: 'Have 20 skill levels in total.' } },
  // Förderung
  { id: 'band',      money: 20,   check: (s) => (s.stats.beltKg || 0) >= 100, name: { de: 'Es läuft', en: 'It runs' },                         desc: { de: 'Bring 100 kg über ein Förderband in die Annahme.', en: 'Bring 100 kg over a conveyor belt into the drop pit.' } },
  { id: 'band200',   money: 150,  check: (s) => (s.stats.beltKg || 0) >= 50000, name: { de: 'Fließbandarbeit', en: 'Assembly line' },            desc: { de: 'Bring 50 Tonnen über Förderbänder in die Annahme.', en: 'Bring 50 tons over conveyor belts into the drop pit.' } },
  { id: 'verteiler', money: 40,   check: (s) => worked(s, 'split') >= 1000, name: { de: 'Weichensteller', en: 'Switchman' },   desc: { de: 'Lass 1 Tonne durch Teiler oder Zusammenführer laufen.', en: 'Run 1 ton through splitters or mergers.' } },
  { id: 'aufzug',    money: 60,   check: (s) => worked(s, 'lift') >= 1000, name: { de: 'Höhenflug', en: 'Going up' },                   desc: { de: 'Hol 1 Tonne mit einem Aufzug auf ein Förderband.', en: 'Lift 1 ton onto a conveyor belt with a lift.' } },
  // Strom
  { id: 'strom',     money: 30,   check: (s) => worked(s, 'strom') >= 1, name: { de: 'Es werde Licht', en: 'Let there be light' }, desc: { de: 'Versorge eine Minute lang eine Maschine mit Strom.', en: 'Power a machine for one minute.' } },
  { id: 'solar',     money: 60,   check: (s) => worked(s, 'solar') >= 5, name: { de: 'Sonnenernte', en: 'Sun harvest' },               desc: { de: 'Versorge 5 Minuten lang Maschinen mit Solarstrom.', en: 'Power machines with solar for 5 minutes.' } },
  // Verarbeitung
  { id: 'barren',    money: 100,  check: (s) => ['eisenbarren', 'kupferbarren', 'zinnbarren', 'bleibarren', 'zinkbarren', 'nickelbarren', 'silberbarren', 'goldbarren', 'platinbarren'].some((m) => found(s, m)), name: { de: 'Erster Barren', en: 'First bar' }, desc: { de: 'Schmelze deinen ersten Barren.', en: 'Smelt your first bar.' } },
  { id: 'goldbarren', money: 400, check: (s) => found(s, 'goldbarren'), name: { de: 'Goldschmied', en: 'Goldsmith' },               desc: { de: 'Schmelze einen Goldbarren.', en: 'Smelt a gold bar.' } },
  { id: 'platin',    money: 1500, shards: 1, hidden: true, check: (s) => found(s, 'platinbarren'), name: { de: 'Edelmetall', en: 'Precious metal' }, desc: { de: 'Schmelze einen Platinbarren.', en: 'Smelt a platinum bar.' } },
  // Maschinen
  { id: 'bagger',    money: 200,  check: (s) => baggerM(s) >= 20, name: { de: 'Stollenbauer', en: 'Tunnel builder' },            desc: { de: 'Lass den Bagger 20 m Stollen graben.', en: 'Let the excavator dig 20 m of tunnel.' } },
  { id: 'bagger100', money: 1000, hidden: true, check: (s) => baggerM(s) >= 100, name: { de: 'Tunnelbauer', en: 'Tunnel boss' }, desc: { de: 'Lass den Bagger 100 m Stollen graben.', en: 'Let the excavator dig 100 m of tunnel.' } },
  { id: 'tbm',       money: 300,  check: (s) => worked(s, 'bore') >= 10, name: { de: 'Tiefbohrer', en: 'Deep driller' },                  desc: { de: 'Bohre 10 m mit einer Tunnelbohrmaschine.', en: 'Bore 10 m with a boring machine.' } },
  { id: 'srad',      money: 1000, check: (s) => pitM(s) >= 1.5, name: { de: 'Tagebau', en: 'Open-cast mine' }, desc: { de: 'Lass einen Schaufelradbagger eine ganze Scheibe abtragen.', en: 'Let a bucket-wheel excavator clear one whole slice.' } },
  { id: 'srad30',    money: 4000, hidden: true, check: (s) => pitM(s) >= 30, name: { de: 'Das große Loch', en: 'The big hole' }, desc: { de: 'Grabe mit einem Schaufelradbagger eine 30 m tiefe Grube.', en: 'Dig a pit 30 m deep with a bucket-wheel excavator.' } },
  // Neustart
  { id: 'neustart',  money: 500, shards: 1, check: (s, meta) => (meta.runs || 1) >= 2, name: { de: 'Neuer Anfang', en: 'A fresh start' }, desc: { de: 'Starte mit dem Neustart-Bonus eine neue Mine.', en: 'Start a new mine with the restart bonus.' } },
  // Fundstücke
  { id: 'fund1',     money: 40,   check: (s) => nFinds(s) >= 1,  name: { de: 'Etwas gefunden!', en: 'Found something!' },          desc: { de: 'Finde dein erstes Fundstück.', en: 'Find your first find.' } },
  { id: 'fund10',    money: 300,  check: (s) => nFinds(s) >= 10, name: { de: 'Hobbyarchäologe', en: 'Amateur archaeologist' },    desc: { de: 'Sammle 10 verschiedene Fundstücke.', en: 'Collect 10 different finds.' } },
  { id: 'fundAlle',  money: 3000, shards: 2, hidden: true, check: (s) => nFinds(s) >= FINDS.length, name: { de: 'Museumsreif', en: 'Museum quality' }, desc: { de: 'Sammle alle Fundstücke.', en: 'Collect every find.' } },
  // Sammler: alle anderen
  { id: 'sammler',   money: 2000, shards: 2, hidden: true, check: null, name: { de: 'Sammler', en: 'Collector' }, desc: { de: 'Erreiche alle anderen Erfolge.', en: 'Earn all the other achievements.' } },
];

// 0.5.126: Ordnung für die Anzeige. Kategorie (Symbol) und Stufe aus der Belohnung: je schwerer, desto höher die Stufe.
export const CATS = {
  dig: { icon: '⛏️', de: 'Graben & Tiefe', en: 'Digging & depth' },
  money: { icon: '💰', de: 'Geld & Verkauf', en: 'Money & sales' },
  tools: { icon: '🔧', de: 'Werkzeuge', en: 'Tools' },
  belt: { icon: '🛤️', de: 'Förderung', en: 'Transport' },
  power: { icon: '⚡', de: 'Strom', en: 'Power' },
  smelt: { icon: '🔥', de: 'Verarbeitung', en: 'Processing' },
  machine: { icon: '🚜', de: 'Maschinen', en: 'Machines' },
  restart: { icon: '🔄', de: 'Neustart', en: 'Restart' },
  finds: { icon: '🏺', de: 'Fundstücke', en: 'Finds' },
};
const CAT_OF = {
  kg1t: 'dig', kg100t: 'dig', tief50: 'dig', tief200: 'dig', tief1000: 'dig', tief2500: 'dig',
  geld10k: 'money', geld1m: 'money', geld100m: 'money', verkauf10t: 'money',
  werkzeug5: 'tools', upgrade3: 'tools', skill20: 'tools',
  band: 'belt', band200: 'belt', verteiler: 'belt', aufzug: 'belt',
  strom: 'power', solar: 'power',
  barren: 'smelt', goldbarren: 'smelt', platin: 'smelt',
  bagger: 'machine', bagger100: 'machine', tbm: 'machine', srad: 'machine', srad30: 'machine',
  neustart: 'restart',
  fund1: 'finds', fund10: 'finds', fundAlle: 'finds',
};
export const TIERS = [
  { id: 0, icon: '🥉', de: 'Einsteiger', en: 'Beginner' },
  { id: 1, icon: '🥈', de: 'Fortgeschritten', en: 'Advanced' },
  { id: 2, icon: '🥇', de: 'Profi', en: 'Expert' },
  { id: 3, icon: '💎', de: 'Legende', en: 'Legend' },
];
export const achScore = (a) => (a.money || 0) + (a.shards || 0) * 1000;
export const achTier = (a) => { const v = achScore(a); return v < 100 ? 0 : v < 500 ? 1 : v < 2500 ? 2 : 3; };
for (const a of ACHIEVEMENTS) { a.cat = CAT_OF[a.id] || 'dig'; a.tier = achTier(a); }
// Anzeigereihenfolge: Stufe (leicht → schwer), darin nach Belohnung
export const ACH_SORTED = ACHIEVEMENTS.slice().sort((x, y) => x.tier - y.tier || achScore(x) - achScore(y));
