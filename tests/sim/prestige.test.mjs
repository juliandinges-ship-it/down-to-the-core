import { check, done } from './_helpers.mjs';
import { newState, normalizeState, prestigeDraft, buyPerk, prestigeState, Game } from '../../src/game/game.js';
import { shardsFor } from '../../src/data/catalog.js';
for (const [d,e,c] of [[800,4e5,0],[1000,1e6,0],[1500,3e6,0],[3000,2e7,100],[3000,6e7,800]]) { const s=newState(1); s.stats.maxDepth=d; s.stats.earned=e; s.stats.coreSold=c; console.log(`${d} m, ${e/1e6} Mio verdient, ${c} kg Kern → ${shardsFor(s)} Kernsplitter`); }
const s=normalizeState(newState(1,'Test')); s.stats.maxDepth=3000; s.stats.earned=2e7; s.stats.coreSold=100;
const D=prestigeDraft(s); console.log('Entwurf', D.shards);
for (const id of ['ausruestung','ausruestung','kapital','kapital','grundstueck','vorraete','bergmann','kontakte']) console.log(' kaufe', id, buyPerk(D,id), 'Rest', D.shards);
const n=normalizeState(prestigeState(s,D));
console.log('Neuer Durchgang', n.meta.runs, 'Seed neu', n.seed!==s.seed, 'Geld', n.money, 'Werkzeuge', n.tools.join(','), 'Behälter', n.containers.join(','), n.conts.length,'Gear', n.gear.join(','), 'Items', JSON.stringify(n.items), 'Ziel', n.goal);
const g=new Game(n,{insideProperty:()=>true}); console.log('Kupfer-Preis mit Kontakte 1:', g.sellPrice('kupfererz'), 'Basis 7');

// ---- checks ----

check(n.meta.runs === 2 && n.seed !== s.seed, 'Neustart: Durchgang 2 in neuer Welt');
check(n.money === 2000 && n.conts.filter((c) => c.id === 'kohlesack').length === 5 && !n.stockOut && n.tools.includes('spitzhacke_plus') && n.gear.includes('grund1'), 'Startboni werden angewendet');
check(shardsFor(Object.assign(newState(1), { stats: { maxDepth: 900, earned: 1e6 } })) === 0, 'vor 1.000 m keine Kernsplitter');

done();
