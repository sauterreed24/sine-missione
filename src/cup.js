// Tournament: a draw of eight or sixteen, one loss and you are out. The other bouts are fought too, and the harder men are kept for the later rounds.
import { rng, clamp } from './util.js';
import { TOUR, CLASSES, STATS } from './data.js';
import { LEG, legend, legFoe } from './legends.js';
import { opt, S, statOf } from './save.js';
import { BIO, FAM } from './bios.js';
import { FORK, NEED, GFORK, GNEED } from './tree.js';
import { foeSpec } from './roster.js';
const M = (...a) => a;
// lv: strength of the first round and of the last. need: the city the campaign must have reached, if the cup before it has not been won
export const CUPS = [
  { id: 'novice', n: 'The Novices\' Cup', city: 'capua', size: 8, lv: [1, 2.6], d: 'Eight men, three fights. Most of them are as new to it as you are.', hard: 1, need: 0, top: ['Oceanus', 'Celadus'], mid: ['Atticus', 'L. Raecius Felix'], low: ['Sabinus', 'Philoktetes', 'Crescens', 'Hilarus', 'Pardus'], win: { pts: 1, coin: 300 } },
  { id: 'rivers', n: 'The Cup of the Rivers', city: 'lugdunum', size: 8, lv: [3, 5], d: 'Eight men from the Alps to the Thames. No novices, and two champions in the draw.', hard: 2, need: 3, top: ['Epona\'s Son', 'Invictus', 'Mordax'], mid: ['Glaucus', 'Danaus', 'Lupus'], low: ['Pardus', 'Aiax', 'Vercatus', 'Tigris', 'Cunobarrus', 'Verica'], win: { pts: 1, coin: 700 } },
  { id: 'governor', n: 'The Governor\'s Cup', city: 'emerita', size: 16, lv: [4.2, 5.5], d: 'Sixteen men, four fights, four champions. They come from both sides of the sea.', hard: 3, need: 5, top: ['Ferox', 'Mavortius', 'Mordax', 'Ptolemaeus', 'Invictus'], mid: ['Mansuetus', 'Masinissa', 'Lupus', 'Urbicus'], low: ['Cassius', 'Baeticus', 'Barcas', 'Garamas', 'Verica', 'Serapion', 'Ammonius', 'Tigris', 'Cunobarrus'], win: { pts: 2, coin: 1400 } },
  { id: 'emperor', n: 'The Emperor\'s Cup', city: 'roma', size: 16, lv: [5.3, 7.1], d: 'Sixteen men, and among them the most famous who ever lived. Some of them had been dead for a century. It is that kind of cup.', hard: 4, need: 9, top: ['l:spartacus', 'l:flamma', 'l:commodus', 'l:crixus', 'l:bato', 'l:pacideianus', 'l:hermes', 'l:asteropaeus', 'l:carpophorus'], mid: ['Triumphus', 'Euxenius', 'Priscus', 'Dexiphanes', 'Verus', 'l:spiculus', 'l:petraites'], low: ['Carpus', 'Nikostratos', 'Palumbus', 'Urbicus', 'Masinissa', 'Garamas', 'Serapion', 'l:attilius', 'l:columbus', 'l:ostorius'], win: { pts: 3, coin: 3000 } },
  { id: 'open', n: 'The Open Draw', city: '', size: 16, lv: [2, 6], d: 'Any sixteen men in the empire, out of a jar. Never the same twice. It gets harder each time you win it.', hard: 0, need: 0, win: { pts: 0, coin: 500 } },
];
export const cup = id => CUPS.find(c => c.id === id);
const sound = c => !!cup(c.id) && !!CLASSES[c.cls] && Array.isArray(c.men) && [8, 16].includes(c.men.length) && c.men[0] === 'me' && c.men.every(x => x === 'me' || man(x) && bio(x)) && !!c.how && typeof c.how === 'object' && Array.isArray(c.res) && c.res.length <= Math.log2(c.men.length) && c.res.every((R, i) => Array.isArray(R) && R.length === c.men.length >> (i + 1) && R[0] === 'me' && R.every(x => c.men.includes(x))) && Array.isArray(c.lv) && c.lv.length === 2 && c.lv.every(Number.isFinite) && TOUR.some(t => t.id === c.city);
let live = null; // the bout being fought right now. Whoever leaves in the middle of one has lost it
export const start = c => { live = c; c.on = 1; };
export const store = () => { const o = opt.cup && typeof opt.cup === 'object' && !Array.isArray(opt.cup) ? opt.cup : (opt.cup = {}); if (!o.won || typeof o.won !== 'object') o.won = {}; const c = o.cur; if (c && !sound(c)) o.cur = null; else if (c?.on && live !== c) settle(c, false); return o; };
export const ready = c => { const i = CUPS.indexOf(c), w = store().won; return c.id === 'open' || !i || !!w[c.id] || !!w[CUPS[i - 1].id] || (S?.open || 0) >= c.need; };
// ---- the men
const ALL = {}; for (const c of TOUR) for (const f of c.foes) ALL[f.name] = { ...f, from: c.id, cityN: c.name }; for (const l of LEG) ALL['l:' + l.id] = { ...legFoe(l), from: l.city };
export const man = id => ALL[id] || null;
export const bio = id => id.startsWith('l:') ? FAM[id.slice(2)] : BIO[id];
export const NAMES = Object.keys(ALL).filter(k => bio(k)); // Verus is only in it once, as himself
const POWER = id => { const f = man(id); return (f.legend ? 9 : 0) + (f.boss ? 6 : f.mini ? 3 : 0) + Math.sqrt(f.w) * .9 - f.l * .12; };
// what each gift is when somebody else has it
const HIS = { 'vir3.0': 'His heavy blows do 12% more damage.', 'vir3.1': 'His quick cuts do 12% more damage.', 'vir6.0': 'He wears a guard down 45% faster than most.', 'vir6.1': 'One cut in five on bare skin leaves you bleeding.', 'vir9.0': 'His throws, and the walls he throws you at, do 70% more damage.', 'vir9.1': 'The heavy blow at the end of his combo does 25% more damage.', 'vir12.0': 'He does 25% more damage once you are below a third of your health.', 'vir12.1': 'He does 15% more damage while he is fresh, above 80% health.',
  'fir3.0': 'Quick hits hurt him 14% less.', 'fir3.1': 'Heavy hits hurt him 14% less.', 'fir6.0': 'He gets over a staggering blow 30% sooner.', 'fir6.1': 'Guarding costs him a quarter less stamina.', 'fir9.0': 'Leave him alone for 4 seconds and his health creeps back, up to half.', 'fir9.1': 'Every heavy blow he lands gives him some health back.', 'fir12.0': 'Once in a fight, a blow that should finish him does not.', 'fir12.1': 'Below 30% health he takes a quarter less damage, and quick hits will not stop him.',
  'cel3.0': 'Dodging costs him a quarter less stamina.', 'cel3.1': 'He covers more ground than you expect.', 'cel6.0': 'His first hit after a clean dodge does 40% more damage.', 'cel6.1': 'His attacks out of a run do 35% more damage.', 'cel9.0': 'His quick cuts come 8% faster.', 'cel9.1': 'His heavy blows come 11% faster.', 'cel12.0': 'His dodge protects him for longer.', 'cel12.1': 'Miss him by an inch and he strikes 14% faster for 4 seconds.',
  'spi3.0': 'His stamina comes back 20% faster.', 'spi3.1': 'His attacks cost him 15% less stamina.', 'spi6.0': 'He gets his breath back behind his guard.', 'spi6.1': 'Every hit he lands gives him stamina.', 'spi9.0': 'His skill and his special move are ready 20% sooner.', 'spi9.1': 'The crowd is on his side before he starts. His finisher comes early.', 'spi12.0': 'His finisher leaves him 40% of the way to the next.', 'spi12.1': 'He does 15% more damage while he has his breath.',
  'ars3.0': 'He parries more often than most.', 'ars3.1': 'His critical hits do 25% more damage.', 'ars6.0': 'He does 20% more damage to a man he has just opened up.', 'ars6.1': 'His heavy blow is charged sooner.', 'ars9.0': 'Every time he parries you he gets some health back.', 'ars9.1': 'A parry gives him all his stamina back.', 'ars12.0': 'If he parries you, you stay open for 40% longer.', 'ars12.1': 'He lands critical hits 8% more often.' };
// and what it is worth to him: plainer than what the player can learn, and what every man in the draw was matched with
const GIFT = { 'vir3.0': ['Follow through', { heavy: .12 }], 'vir3.1': ['Quick blade', { light: .12 }], 'vir6.0': ['Shield splitter', { brk: .45 }], 'vir6.1': ['Open wounds', { bleed: .2 }], 'vir9.0': ['Wrestler', { throw: .7 }], 'vir9.1': ['Third man down', { ender: .25 }], 'vir12.0': ['Executioner', { kill: .25 }], 'vir12.1': ['Fresh fury', { fresh: .15 }], 'fir3.0': ['Thick skin', { lessQ: .14 }], 'fir3.1': ['Set your feet', { lessH: .14 }], 'fir6.0': ['Hard to rock', { stag: .3 }], 'fir6.1': ['Shield arm', { block: .25 }], 'fir9.0': ['Clean clotting', { regen: 1 }], 'fir9.1': ['Blood for blood', { leech: .03 }], 'fir12.0': ['Not today', { save: .15 }], 'fir12.1': ['Last stand', { last: .25 }], 'cel3.0': ['Light feet', { dodge: .25 }], 'cel3.1': ['Long stride', { spd: .02, stride: .16 }], 'cel6.0': ['Slip and cut', { slip: .4 }], 'cel6.1': ['Running start', { run: .35 }], 'cel9.0': ['Quick hands', { rate: .08 }], 'cel9.1': ['Short back-swing', { rateH: .11 }], 'cel12.0': ['Smoke', { iframe: .06 }], 'cel12.1': ['Blur', { blur: .14 }], 'spi3.0': ['Deep breath', { reg: .2 }], 'spi3.1': ['Easy swing', { cost: .15 }], 'spi6.0': ['Breathe behind it', { greg: 2 }], 'spi6.1': ['Rhythm', { hitSt: 5 }], 'spi9.0': ['Short rest', { cd: .2 }], 'spi9.1': ['Known face', { fav: 30 }], 'spi12.0': ['Encore', { keep: 40 }], 'spi12.1': ['Fresh legs', { full: .15 }], 'ars3.0': ['Keen eye', { parry: .03 }], 'ars3.1': ['Sharp edge', { crit: .25 }], 'ars6.0': ['Punish him', { counter: .2 }], 'ars6.1': ['Quick study', { edge: 1 }], 'ars9.0': ['Second heart', { parHeal: .04 }], 'ars9.1': ['Show-off', { parSt: 1 }], 'ars12.0': ['Read him like a wall', { open: .4 }], 'ars12.1': ['Where the armour stops', { critP: .08 }] };
const perk = k => GIFT[k] && { n: GIFT[k][0], fx: GIFT[k][1] };
export const gifts = id => (bio(id)?.p || []).map(k => ({ k, n: perk(k)?.n, d: HIS[k] })).filter(g => g.n);
const tpOf = id => { const o = {}; for (const k of bio(id)?.p || []) { const fx = perk(k)?.fx || {}; for (const q in fx) o[q] = (o[q] || 0) + fx[q]; } return o; };
// ---- the draw
export const rounds = c => Math.log2(c.men.length);
export const NAMED = { 16: ['First round', 'Quarter-final', 'Semi-final', 'Final'], 8: ['Quarter-final', 'Semi-final', 'Final'] };
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function draw(id, cls, seed = Math.random() * 1e9 | 0) {
  const c = cup(id), r = rng(seed), N = c.size, wins = store().won.open || 0; let top, mid, low;
  if (id === 'open') { const L = shuffle(NAMES, r), t = L.filter(x => man(x).boss), m = L.filter(x => man(x).mini), l = L.filter(x => !man(x).boss && !man(x).mini); top = t; mid = m; low = l; } else [top, mid, low] = [c.top, c.mid, c.low].map(x => shuffle(x, r));
  // his own half: ordinary men first, then the strong ones. A champion waits in every other quarter
  const men = Array(N).fill(null), take = L => L.shift(), names = new Set(), pull = (...Ls) => { for (const L of Ls) while (L.length) { const x = take(L), n = man(x).name; if (!names.has(n)) { names.add(n); return x; } } return null; };
  men[0] = 'me'; if (N === 8) { men[1] = pull(low, mid); men[2] = pull(mid, low); men[3] = pull(low, mid); men[4] = pull(top); men[5] = pull(low, mid); men[6] = pull(top, mid); men[7] = pull(low, mid); }
  else { men[1] = pull(low, mid); men[2] = pull(mid, low); men[3] = pull(low, mid); men[4] = pull(top); men[5] = pull(low, mid); men[6] = pull(mid, low); men[7] = pull(low, mid); men[8] = pull(top); men[9] = pull(low, mid); men[10] = pull(mid, low); men[11] = pull(low, mid); men[12] = pull(top); men[13] = pull(low, mid); men[14] = pull(mid, low); men[15] = pull(low, mid); }
  for (let i = 0; i < N; i++) if (!men[i]) men[i] = pull(shuffle(NAMES, r)); // the lists are long enough, but never leave an empty seat
  const city = c.city || TOUR[Math.floor(r() * TOUR.length)].id, lift = id === 'open' ? Math.min(6, wins * .8) : 0;
  const o = store(); o.cur = { id, seed, cls, men, res: [], how: {}, hp: 1, again: 1, help: '', city, lv: [c.lv[0] + lift, c.lv[1] + lift] }; return o.cur;
}
// who stands where: seat(c, round, place) is the man who has got that far, or null
export const seat = (c, rd, i) => rd ? c.res[rd - 1]?.[i] ?? null : c.men[i];
export const round = c => c.res.length;
export const foeId = c => { const rd = round(c), a = seat(c, rd, 0); return a === 'me' ? seat(c, rd, 1) : null; };
export const alive = c => !c.out && !c.won;
export const lastOf = (c, id) => { let n = 0; c.res.forEach((R, i) => { if (R.includes(id)) n = i + 1; }); return n; }; // how many rounds he has come through
export const beatBy = (c, id) => { const n = lastOf(c, id); if (!c.res[n]) return null; let i = c.men.indexOf(id) >> n; const a = seat(c, n, i ^ 1); return a && a !== id ? { by: a, how: c.how[n + ':' + (i >> 1)] } : null; };
const TALE = [['{w} opened him up with the first real blow.', 0], ['{l} led for most of it, and then he did not.', 0], ['{w} let him swing until there was nothing left in him.', 0], ['It lasted less time than it took to announce it.', 0], ['Both of them were on the ground. {w} got up.', 0], ['{l} threw down his shield and raised a finger. They let him go.', 0], ['{l} walked off by himself, which people respected.', 0], ['Three times the referee pulled them apart.', 0], ['{w} said afterwards that he had been lucky. He had not.', 0], ['{l} slipped. Nobody will ever know.', 0], ['The crowd shouted for {l} to be let go, and he was.', 0], ['{l} raised a finger. The crowd looked at the governor, and the governor looked at his lunch.', 1], ['{l} did not ask to be spared.', 1], ['It was a clean blow, and {w} stood by him until they came with the stretcher.', 1], ['{l} got up twice. He should have stayed down the second time.', 1]];
// the rest of a round is fought while he fights his own
function bout(c, rd, k, a, b) { const r = rng((c.seed ^ (rd * 7919 + k * 104729 + 13)) >>> 0); r(); const pa = POWER(a), pb = POWER(b), A = man(a), B = man(b); let p = 1 / (1 + Math.exp((pb - pa) * .42)); if (A.boss && !B.boss) p = 1; else if (B.boss && !A.boss) p = 0; const w = r() < p ? a : b, l = w === a ? b : a, dead = r() < .22, T = TALE.filter(t => !!t[1] === dead), t = T[Math.floor(r() * T.length)][0]; return { w, h: { d: dead ? 1 : 0, t: t.replace('{w}', man(w).name).replace('{l}', man(l).name), s: Math.round(35 + r() * 170) } }; }
export function settle(c, won, info = {}) { // his bout is over: write it down, and everybody else's with it
  c.on = 0; if (!won) { c.out = foeId(c); c.outR = round(c); return; }
  const rd = round(c), n = c.men.length >> rd, R = ['me']; c.how[rd + ':0'] = { d: info.kill ? 1 : 0, s: info.t || 0, t: info.kill ? 'You finished it.' : 'You let him walk.' };
  for (let k = 1; k < n / 2; k++) { const q = bout(c, rd, k, seat(c, rd, k * 2), seat(c, rd, k * 2 + 1)); R.push(q.w); c.how[rd + ':' + k] = q.h; } c.res.push(R); c.help = ''; c.hp = clamp((info.hp ?? 1) + .4, .6, 1); if (R.length === 1) c.won = 1; else c.night = 1;
}
export const back = c => { c.again = 0; c.out = null; c.hp = 1; }; // the crowd asks for him: one more try at the bout he lost
export const HELP = [['heal', 'See the healer', 'You start the next fight with all your health.'], ['edge', 'See the smith', 'You do 12% more damage in the next fight.'], ['watch', 'Watch him train', 'You know what is coming: longer to parry, and 20% more damage when you hit back.']];
// ---- into the ring
export const level = (c, rd = round(c)) => c.lv[0] + (c.lv[1] - c.lv[0]) * rd / (rounds(c) - 1);
export const place = c => TOUR.find(t => t.id === c.city) || TOUR[0];
export function entry(c, id, rd = round(c)) { const f = man(id), last = rd === rounds(c) - 1, semi = rd === rounds(c) - 2; return { ...f, boss: last ? 1 : 0, mini: semi ? 1 : 0, final: false }; }
export function strength(c, id, rd = round(c)) { const lv = level(c, rd), fs = foeSpec(entry(c, id, rd), { ...place(c), lvl: lv }, opt.diff); fs.fighter.tp = tpOf(id); const [H, D] = [c.id === 'novice' ? [.72, .8] : [.57, .61], [.74, .8]][rounds(c) - 1 - rd] || [.9, 1]; fs.fighter.hpMul *= H; fs.fighter.dmgMul *= D; /* tired men: they have all fought today */ fs.skill = clamp(fs.skill + rd * .01, 0, .95); return fs; }
// nobody goes in too weak for the cup: the hosts train and arm him up to the level of the others. If he is better than that already, good for him
// no man goes in with nothing: any gift your level gives you and you have not chosen yet, you have for the day
const LOAN = { vir: [0, 1, 1, 0], fir: [1, 1, 0, 0], cel: [0, 0, 0, 0], spi: [1, 1, 0, 1], ars: [0, 0, 0, 0] };
export function mine(c, s) { const lv = level(c), st = statOf(s), t = { ...s.tier }, n = Math.round(1 + lv * 1.02), m = Math.min(4, Math.round(lv * .42)); let up = 0; for (const k in STATS) if ((st[k] || 0) < n) { st[k] = n; up++; } for (const k in t) if (t[k] < m) { t[k] = m; up++; } const tree = { ...s.tree }; for (const k in FORK) NEED.forEach((q, i) => { if (st[k] >= q) tree[k + q] ??= LOAN[k][i]; }); for (const k in GFORK) if (t[k] >= GNEED) tree[k] ??= 0; return { stat: st, tier: t, up, n, m, man: { ...s, stat: st, tier: t, tree } }; }
export const helpFx = c => c.help === 'edge' ? { dmg: .12 } : c.help === 'watch' ? { tp: { parry: .04, counter: .2 } } : {};
export const spec = c => ({ mode: 'cup', cup: c, city: { ...place(c), lvl: level(c) }, foe: entry(c, foeId(c)), id: foeId(c), cls: c.cls, k: round(c), hp: c.help === 'heal' ? 1 : c.hp });
