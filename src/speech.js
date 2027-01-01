// Spoken words: whose voice says a line, what he throws at you in the middle of a fight, and where the recording of it is.
// The recordings are made by tools/audio/speech.py from the lists below, so a changed line has to be spoken again.
import { SAY, ARM, LINK, REPLY, AGAIN, GHOST, HEIR, HEIRS, CHANGED } from './words.js';
import { SAYS } from './entry.js';
import { BOSS } from './boss.js';
import { LEG } from './legends.js';
import { idOf } from './fighters.js';
export const keyOf = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
export const slug = id => (id[0] === id[0].toLowerCase() ? 'x-' : '') /* a legend is not the tour man of the same name */ + id.toLowerCase().replace(/[^a-z0-9]+/g, '');
export const fileOf = m => m.player ? 'v' + (m.vo?.[0] ?? 0) : SAY[idOf(m.o)] ? slug(idOf(m.o)) : 'g' + ((m.vo?.[0] ?? 0) & 3);
// four tempers. It colours what he shouts and how he holds his face: 0 rage, 1 ice, 2 pride, 3 grim
const T = { rage: 0, ice: 1, pride: 2, grim: 3 }, TEMPER = {
  rage: 'Atticus Crescens Invictus Mordax Ferox Verica Tigris Garamas Lupus Aiax Triumphus Crixus Spiculus Danaus Verus', ice: 'Oceanus Ptolemaeus Vercatus Serapion Urbicus Nikostratos Pacideianus Hermes Cunobarrus Ammonius Baeticus Columbus',
  pride: 'Celadus Glaucus Masinissa Dexiphanes Euxenius Commodus Petraites Pardus Palumbus Carpophorus Asteropaeus Flamma Mansuetus', grim: "Sabinus Philoktetes Hilarus Mavortius Epona's_Son Cassius Barcas Carpus Priscus Spartacus Bato" };
const TM = {}; for (const k in TEMPER) for (const n of TEMPER[k].split(' ')) TM[n.replace('_', ' ').toLowerCase()] = T[k];
export const temperOf = (id, bank = 0) => TM[(id || '').toLowerCase()] ?? [3, 0, 1, 1, 3, 0, 0, 2][bank];
/** which set of shouts was recorded for him */
export const shoutsOf = m => BARKS[m.player || !SAY[idOf(m.o)] ? temperOf('', (m.vo?.[0] ?? 0) & (m.player ? 7 : 3)) : temperOf(idOf(m.o))];
// hit: a big blow has landed. hurt: he has taken one. down: the other man is on his back. slip: you missed him. low: nearly finished. dare: a taunt
export const BARKS = [
  { hit: ['Bleed, you bastard!', 'Break! Break! Break!', 'I felt that one go in!'], hurt: ['Again! Hit me again!', 'You will pay for that!', 'Is that all you have?'], down: ['Get up! I am not finished!', 'Crawl! Go on, crawl!', 'Stay down there and die!'], slip: ['Come here! Come here!', 'Too slow! Too slow!'], low: ['I will take you with me!', 'Not yet! Not yet!'], dare: ['Come on! Come and die!', 'Fight me, you coward!', 'What are you waiting for?'] },
  { hit: ['That is one lung.', 'Now you will slow down.', 'You felt that one.'], hurt: ['Good. Do that again.', 'I have had worse than that.', 'You only get one of those.'], down: ['Get up. Take your time.', 'The sand suits you.', 'That is where you belong.'], slip: ['I saw that coming.', 'You are getting tired.'], low: ['It only takes one mistake.', 'I am still standing.'], dare: ['Come closer. I will wait.', 'I can hear you breathing.', 'You are already dead.'] },
  { hit: ['Did you all see that?', 'Remember who did that to you!', 'That is how it is done!'], hurt: ['You dare touch me?', 'A lucky hit. Your last one.', 'You will bleed for that.'], down: ['On your knees, where you belong!', 'Look at him! Look at him!', 'Get up, they paid to see this!'], slip: ['You will never touch me.', 'Is that your best?'], low: ['Not like this. Not to you.', 'I do not lose!'], dare: ['Come on, make me sweat!', 'They came here to see me!', 'Kneel, and I will be quick.'] },
  { hit: ['Go down. Just go down.', 'That is for the others.', 'It will not be long now.'], hurt: ['I am still here.', 'That will not be enough.', 'I have bled before.'], down: ['Stay down. It is over.', 'Do not get up again.', 'Give me your throat.'], slip: ['You will have to do better.', 'I know that one.'], low: ['Not today. Not today.', 'One more. Just one more.'], dare: ['Come here and end it.', 'One of us goes home.', 'Let us get this done.'] }];
export const sampleOf = bank => { const B = BARKS[temperOf('', bank)]; return [B.dare[0], B.hit[0], B.dare[2], B.hurt[1], B.down[0]]; };
// ---- everything there is to say, by file. Only the maker of the recordings asks for this
// how a shout in the fight is delivered: hot men roar it, cold men throw it at you hard and flat. speech.py knows what each word means
const HOW = [{ hit: 'shout', hurt: 'bark', down: 'shout', slip: 'bark', low: 'bark', dare: 'roar' }, { hit: 'bark', hurt: 'bark', down: 'bark', slip: 'bark', low: 'bark', dare: 'shout' }];
export function script() {
  const out = {}, put = (f, t, tm, how = 'threat') => { if (t && !/\{/.test(t)) { const o = out[f] ||= { tm, L: {}, K: {} }, k = keyOf(t); if (!o.L[k]) o.K[k] = how; o.L[k] = t; } }, mine = new Set(), bark = (f, tm) => { for (const k in BARKS[tm]) for (const t of BARKS[tm][k]) put(f, t, tm, HOW[tm & 1][k]); }, twin = id => ({ Priscus: 'Verus', Verus: 'Priscus', priscus: 'verus', verus: 'priscus' })[id];
  for (const l of [...AGAIN.back, ...GHOST.map(g => g[1]), ...HEIR.flatMap(h => h.split('|'))].map(x => x.trim())) if (l[0] === '>') mine.add(l.slice(1).trim()); for (const l of [...REPLY.k, ...REPLY.s]) mine.add(l);
  for (const id in SAY) { const f = slug(id), tm = temperOf(id); for (const k in SAY[id]) for (const l of SAY[id][k]) if (l.me === 1) mine.add(l.t); else put(l.me === 2 ? slug(twin(id)) : f, l.t, l.me === 2 ? temperOf(twin(id)) : tm, 'csk'.includes(k) ? 'pain' : k === 'l' ? 'win' : 'threat');
    const fury = (LEG.find(l => l.id === id)?.boss || BOSS[id])?.fury; put(f, fury, tm, 'roar'); for (const t of SAYS[id] || []) put(f, t, tm, 'shout'); bark(f, tm);
    for (const t of [...(LINK[id] || []).map(l => l.t), ...GHOST.map(g => g[0]), ...AGAIN.won, ...AGAIN.lost, ...CHANGED, BOSS[id]?.line?.[1]]) put(f, t, tm); }
  for (let b = 0; b < 8; b++) { const tm = temperOf('', b); bark('v' + b, tm); for (const t of mine) put('v' + b, t, tm); if (b < 4) { bark('g' + b, tm); for (const k in HEIRS) for (const t of HEIRS[k]) put('g' + b, t, tm, k === 's' || k === 'k' ? 'pain' : 'win'); for (const t of [...Object.values(ARM), ...AGAIN.won, ...AGAIN.lost, ...HEIR.flatMap(h => h.split('|').map(x => x.trim()).filter(x => x[0] !== '>'))]) put('g' + b, t, tm); } }
  return out;
}
export const plain = t => t.replace(/,? ?\{name\}/g, ''); // a name nobody could record beforehand is left out of the spoken line
/** The story scenes: who says what. Your own lines go to all eight voices. */
export function scenes(SCENES, NAMES) {
  const out = {}, tm = { naso: 2, ursio: 3, vitalis: 1, melitta: 3, guard: 0, titus: 1 }, put = (f, t, m) => { if (t && !/\{(?!name)/.test(t) && /\p{L}/u.test(plain(t)) /* only a name: nothing to record */) { const o = out[f] ||= { tm: m, L: {}, K: {} }; o.L[keyOf(t)] = plain(t); o.K[keyOf(t)] = 'talk'; } };
  const S = new Proxy({}, { get: (o, k) => k === Symbol.toPrimitive ? () => 1 : k === 'cls' ? 'murmillo' : k === 'name' ? 'Aulus' : k in o ? o[k] : S0 }), S0 = {};
  for (const id in SCENES) { const sc = SCENES[id], cast = sc.cast || {}, go = l => { if (typeof l === 'function') { try { go(l(S)); } catch { } } else if (Array.isArray(l)) { if (typeof l[0] === 'string' && typeof l[1] === 'string') { const w = l[0], c = cast[w]; if (!w) return; if (w === 'me') { for (let b = 0; b < 8; b++) put('v' + b, l[1], temperOf('', b)); } else { const n = c?.foe ? NAMES(c.foe) : null; put(n ? slug(n) : 't-' + w, l[1], n ? temperOf(n) : tm[w] ?? 3); } } else l.forEach(go); } else if (l && typeof l === 'object') { go(l.then || []); go(l.else || []); for (const q of l.ask || []) go(q.go || []); } }; go(sc.lines || []); }
  return out;
}
export const sceneFile = (id, foe, vo) => id === 'me' ? 'v' + vo : foe ? slug(foe) : 't-' + id;
