// 0.5.282: conditions for the next run, chosen at the restart with bonus. Each one makes it harder and brings more Kernsplitter at its end.
export const WORLDS = [
  { id: 'wasser', plus: 0.15, name: { de: 'Nasse Erde', en: 'Wet ground' }, desc: { de: 'Wasser dringt schon ab 100 m ein und steigt anderthalbmal so schnell', en: 'Water seeps in from 100 m and rises one and a half times as fast' } },
  { id: 'hitze', plus: 0.15, name: { de: 'Heißer Boden', en: 'Hot ground' }, desc: { de: 'Die Hitze nimmt mit der Tiefe anderthalbmal so schnell zu', en: 'Heat grows one and a half times as fast with depth' } },
  { id: 'gestein', plus: 0.25, name: { de: 'Zähes Gestein', en: 'Tough rock' }, desc: { de: 'Werkzeuge schaffen 20 % weniger, die Bohrmaschine bohrt 20 % langsamer', en: 'Tools dig 20 % less, the boring machine is 20 % slower' } },
  { id: 'markt', plus: 0.3, name: { de: 'Schwacher Markt', en: 'Weak market' }, desc: { de: 'Der Händler zahlt 20 % weniger', en: 'The buyer pays 20 % less' } },
];
export const worldPlus = (ids) => WORLDS.reduce((a, w) => a + ((ids || []).includes(w.id) ? w.plus : 0), 0);
