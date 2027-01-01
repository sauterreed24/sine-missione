// Everything between and around the title fights: special shows, side bets, life at the school, men who remember you, and mastery of a class.
import { rng, clamp } from './util.js';
import { CLASSES, TOUR, LEARN, TRAITS } from './data.js';
import { S, opt } from './save.js';
import { foeSpec } from './roster.js';
import { SPECIES } from './beast.js';
import { masteryOf } from './fighter.js';
import { treeFx } from './tree.js';
import { LEG, legFoe, legend, PRISCUS, WAYS, cutsFor } from './legends.js';
// ---- the legends: one ladder beside the tour. They come as your name travels
export const legWon = id => !!S.leg[id], legCount = () => LEG.filter(l => S.leg[l.id]).length, legOpen = l => S.open >= l.need && (!l.after || legCount() >= l.after);
export const legCity = (l, lvl) => { const c = TOUR.find(t => t.id === l.city), k = lvl || Math.min(10, 1 + l.need); return { ...c, sky: l.sky || c.sky, lvl: k, purse: TOUR[Math.min(TOUR.length - 1, l.need)].purse }; };
export const legShow = l => l.pair && { name: l.show, kind: 'team', pair: 1, theme: l.boss.theme, foes: [legFoe(l), legFoe(PRISCUS)], tip: 'Pick one and stay on him. When he falls, the other loses his mind.' };
export const legNext = () => LEG.find(l => legOpen(l) && !legWon(l.id));
// what is his own by now, and what he has chosen, made safe
export const wayOwn = (k, v, s = S) => { const w = WAYS[k].find(x => x[0] === v); return !!w && (!w[3] || !!s.leg?.[w[3]]); };
export const mixed = (s = S) => !!s.leg?.flamma;
export const comboOf = (cls, s = S) => { const L = CLASSES[cls].lights, P = cutsFor(cls, mixed(s)), c = s.way?.co?.[cls]; return Array.isArray(c) && c.length === L.length && c.every(x => P.includes(x)) ? c : L; };
export const wayOf = (cls, s = S) => { const w = s.way || {}, o = {}; for (const k of ['st', 'wk', 'ch']) o[k] = w[k] && wayOwn(k, w[k], s) ? w[k] : ''; const c = comboOf(cls, s); if (c !== CLASSES[cls].lights) o.co = c; return o; };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const r5 = x => Math.round(x / 5) * 5;
// ---- special shows, one to a city, open after two wins there
export const SHOWS = {
  capua: { name: 'Two against two', kind: 'team', foes: [['Murranus', 'thraex'], ['Astacius', 'murmillo']], tip: 'Your partner keeps one man busy. Beat yours, then help him.', text: 'The school puts on a team bout. You and a partner against a pair from Puteoli.', hist: 'Mosaics and programmes mostly show single pairs, but group bouts, gregatim, are well attested.', trophy: ['Team colours', 'hp', .04] },
  pompeii: { name: 'The leopard hunt', kind: 'hunt', beasts: ['leopard'], tip: SPECIES.leopard.tip, text: 'The morning show is a hunt. The regular huntsman broke his arm, and the crowd would like to see you try.', hist: 'Hunts filled the morning, before the gladiators. Trained venatores normally did this work, so a gladiator taking the job is the game\'s invention.', trophy: ['Leopard tooth', 'spd', .03] },
  verona: { name: 'Two at once', kind: 'duo', foes: [['Cycnus', 'provocator'], ['Habilis', 'thraex']], tip: 'Keep both in front of you. Hold A or D with a heavy attack to sweep them both.', text: 'Two men have been insulting you all week. Domitian thinks it would be funny to let them do it together.', hist: 'Uneven bouts were unusual enough to be announced. A net-fighter on a raised platform sometimes faced two men at once.', trophy: ['Rose marble charm', 'dmg', .03] },
  lugdunum: { name: 'The bear hunt', kind: 'hunt', beasts: ['bear'], tip: SPECIES.bear.tip, text: 'Something large has been roaring under the stands since Tuesday.', hist: 'Bears came from Gaul, Germany, Caledonia and North Africa. Symmachus later complained in letters about how hard they were to buy.', trophy: ['Bear claw', 'dmg', .04] },
  londinium: { name: 'Three in a row', kind: 'waves', foes: [['Senecianus', 'provocator'], ['Tammonius', 'scissor'], ['Lucco', 'hoplomachus']], tip: 'You get a little health back between men. Save your finisher for the last.', text: 'Win, and the next man walks out before you have your breath back.', hist: 'A fresh man sent in against the winner was called suppositicius, or tertiarius. Caracalla is said to have made one fighter face three in a day.', trophy: ['River pearl', 'hp', .04] },
  emerita: { name: 'Veterans\' battle', kind: 'team', foes: [['Reburrus', 'secutor'], ['Tritonius', 'retiarius']], tip: 'Watch for the net while you fight the other man.', text: 'Old legionaries in the front rows want to see men fight in a line, the way they did.', hist: 'Augustus founded the town for veterans of the Fifth and Tenth legions.', trophy: ['Soldier\'s buckle', 'hp', .04] },
  leptis: { name: 'The lion hunt', kind: 'hunt', beasts: ['lion'], scale: 1.4, tip: SPECIES.lion.tip, text: 'They caught it eighty miles south. It has not eaten since, and it has decided that this is your fault.', hist: 'Tripolitania shipped animals to Rome for centuries. The Zliten mosaic, found near Leptis, shows hunts and gladiators in one programme.', trophy: ['Lion\'s mane tassel', 'fav', .10] },
  alexandria: { name: 'Three by torchlight', kind: 'mob', foes: [['Heron', 'thraex'], ['Sarapammon', 'provocator'], ['Kastor', 'dimachaerus']], tip: 'Only one or two will strike at a time. Move, sweep, and never let them behind you.', text: 'Night, torches, and three men who have agreed on a plan.', hist: 'The emperors kept a gladiator school in Alexandria. This bout is invented.', trophy: ['Lamp of Serapis', 'dmg', .04] },
  ephesus: { name: 'Two lions', kind: 'hunt', beasts: ['lion', 'lion'], scale: .72, tip: 'Keep moving sideways. When one leaps, the other waits.', text: 'The ship from Syria was late, so they are using both.', hist: 'Ephesus staged costly hunts paid for by the high priests of Asia. Reliefs from the city show men facing lions.', trophy: ['Artemis pendant', 'spd', .03] },
  roma: { name: 'The beasts of Carpophorus', kind: 'hunt', waves: 1, beasts: ['leopard', 'bear', 'lion'], tip: 'One after another. Learn each animal, and do not be greedy.', text: 'Titus has a new amphitheatre and a great many animals. Carpophorus killed a bear, a lion and a leopard here. Now you.', hist: 'Martial, On the Spectacles 15, praises the huntsman Carpophorus for killing a bear, a great lion and a leopard at these very games.', trophy: ['Spear of Carpophorus', 'dmg', .05] } };
export const showOpen = id => (S.beat[id] || 0) >= 2;
export const KIND = { team: 'You and a partner against two', hunt: 'Animal hunt', duo: 'One against two', waves: 'One after another', mob: 'One against three' };
// who stands beside you: a man you spared, if there is one
export const friend = () => { const l = Object.values(S.riv).filter(r => r.sp > 0 && !r.dead); return l.length ? l[l.length - 1] : null; };
const HALF = { team: [1.05, .95], duo: [.90, .90], waves: [.78, .95], mob: [.64, .80] };
export function cast(show, city, diff, lvl) { // fighters for a special show
  const c = { ...city, lvl: lvl || city.lvl }, sk = clamp([.05, .2, .38, .55][diff] + c.lvl * .05, .05, .95); const L = 1 + (c.lvl - 1) * .19, D = 1 + (c.lvl - 1) * .105, EASE = { bear: [.66, .72] }; /* a bear alone is worth more than its numbers */ if (show.kind === 'hunt') { const n = show.beasts.length, w = show.waves ? .62 : show.scale || (n > 1 ? .6 : 1); return { foes: show.beasts.map(b => ({ beast: b, name: SPECIES[b].name, skill: sk, hpMul: [1.3, 1.9, 2.2, 2.5][diff] * L * w * (EASE[b]?.[0] || 1), dmgMul: [.62, .92, 1.15, 1.35][diff] * D * (w < 1 ? .85 : 1) * (EASE[b]?.[1] || 1) })), allies: [], waves: !!show.waves }; }
  const [h, d] = HALF[show.kind], mk = (x, i) => { const f = foeSpec(Array.isArray(x) ? { name: x[0], cls: x[1], w: 6 + c.lvl * 2, l: 3 } : x, c, diff); if (show.pair) { f.fighter.hpMul *= .72; f.fighter.dmgMul *= .78; } const n3 = show.kind === 'mob' && show.foes.length > 2 ? .62 : show.kind === 'waves' ? .92 : 1; f.fighter.hpMul *= h * n3 * .84; f.fighter.dmgMul *= d * n3; return { ...f.fighter, skill: f.skill }; }; const allies = []; if (show.kind === 'team') { const fr = friend(), f = foeSpec({ name: fr?.n || 'Felix', cls: fr?.c || 'provocator', w: 8, l: 3 }, c, 1); allies.push({ ...f.fighter, skill: clamp(f.skill + .1), dmgMul: f.fighter.dmgMul * .9 }); } return { foes: show.foes.map(mk), allies, waves: show.kind === 'waves' };
}
// what each city's champion leaves behind: wear one weapon, one piece of armour and one charm at a time
export const PRIZES = {
  capua: { n: 'Oceanus\'s sword', by: 'Oceanus', slot: 'weapon', d: 'Heavy attacks hit 15% harder.', fx: { heavy: .15 } },
  pompeii: { n: 'Celadus\'s garland', by: 'Celadus', slot: 'charm', d: 'The crowd bar fills 20% faster.', fx: { fav: .20 } },
  verona: { n: 'Invictus\'s net cord', by: 'Invictus', slot: 'charm', d: 'Once per fight, a hit that would beat you leaves you standing.', fx: { save: .18 } },
  lugdunum: { n: 'Blade of the Three Gauls', by: 'Epona\'s Son', slot: 'weapon', d: 'One hit in three on bare skin leaves him bleeding.', fx: { bleed: .34 } },
  londinium: { n: 'Mordax\'s scales', by: 'Mordax', slot: 'armour', d: 'You lose 8% less health from every hit.', fx: { less: .08 } },
  emerita: { n: 'Ferox\'s helmet', by: 'Ferox', slot: 'armour', d: 'Head hits hurt 25% less and your helmet lasts twice as long.', fx: { head: .25 } },
  leptis: { n: 'Mavortius\'s shield rim', by: 'Mavortius', slot: 'armour', d: 'Guarding costs 25% less stamina.', fx: { block: .25 } },
  alexandria: { n: 'Steel of the Pharos', by: 'Ptolemaeus', slot: 'weapon', d: 'Hits after a parry or a clean dodge are 20% stronger.', fx: { counter: .20 } },
  ephesus: { n: 'Euxenius\'s ankle bells', by: 'Euxenius', slot: 'charm', d: 'Dodging costs 40% less stamina.', fx: { dodge: .40 } },
  roma: { n: 'The golden sword of Verus', by: 'Verus', slot: 'weapon', d: 'Every hit is 8% harder.', fx: { dmg: .08 } },
};
export const SLOTS = { weapon: 'Weapon', armour: 'Armour', charm: 'Charm' };
export const prizeWon = id => { const c = TOUR.find(t => t.id === id); return !!c && (S.beat[id] || 0) >= c.foes.length; };
export const learnWon = id => LEARN[id]?.leg ? legWon(id) : id === 'roma' ? (S.beat.roma || 0) >= 3 : prizeWon(id); // Priscus teaches his before Verus walks in
export const learnt = (s = S) => LEARN[s.move] && learnWon(s.move) ? LEARN[s.move].k : ''; // the champion's move you carry
export const traitOwn = k => (S.deeds?.[TRAITS[k]?.deed] || 0) >= TRAITS[k]?.need; export const traitOn = (s = S) => TRAITS[s.trait] && traitOwn(s.trait) ? s.trait : '';
export const prizeFx = (s = S) => { const o = {}; for (const k in SLOTS) { const p = PRIZES[s.prize?.[k]]; if (p && p.slot === k) Object.assign(o, p.fx); } return o; };
export const trophies = (s = S) => TOUR.map(c => c.id).filter(id => s?.shows?.[id]).map(id => SHOWS[id].trophy);
export const perk = (k, s = S) => trophies(s).reduce((a, t) => a + (t[1] === k ? t[2] : 0), 0) + Object.entries(SCHOOL).reduce((a, [id, x]) => a + (s?.school?.[id] && x.k === k ? x.v : 0), 0);
// what late prize money is for: a better school, and a man in bronze in the middle of it
export const SCHOOL = {
  medic: { n: 'A house surgeon', cost: 2200, d: '+5% health for good.', k: 'hp', v: .05 },
  painter: { n: 'A wall painter', cost: 2800, d: 'Your name all over town. The crowd bar fills 8% faster for good.', k: 'fav', v: .08 },
  bath: { n: 'A bath house', cost: 4200, d: 'Loose legs. +3% speed for good.', k: 'spd', v: .03 },
  doctor: { n: 'A master at arms', cost: 6000, d: '+5% damage for good.', k: 'dmg', v: .05 },
  statue: { n: 'Your statue in bronze', cost: 14000, d: 'It stands in the yard, dressed the way you are dressed now, for as long as the school does.' },
};
export const canBuild = () => S.open >= 3 || Object.keys(S.school || {}).length > 0;
// everything a career adds on top of training and gear: mastery, trophies, the school, prizes and what happened this week
export const boonOf = (s = S, cls = s.cls, week = true) => { const b = week && s.buff || {}, m = mastery(cls, s).pc / 100, z = prizeFx(s); return { hp: m + perk('hp', s) + (b.hp || 0), dmg: m + perk('dmg', s) + (b.dmg || 0) + (z.dmg || 0), spd: perk('spd', s), favk: perk('fav', s) + (z.fav || 0), st: b.st || 0, fav: b.fav || 0, pz: z, tp: treeFx(s, cls) }; };
export const PERK = { hp: 'health', dmg: 'damage', spd: 'speed', fav: 'crowd bar speed' };
// ---- side bets on the next title fight
const BETS = { quick: ['Win within 85 seconds', (r, M) => r.time <= 85], half: ['Win with three quarters of your health left', (r, M) => M.p.hp >= M.p.maxHp * .75], parry: ['Parry 3 blows', (r, M) => M.p.stats.parry >= 3], crowd: ['Give the crowd what it shouts for', (r, M) => M.demWon >= 1], combo: ['Land 4 hits in a row', (r, M) => M.p.stats.best >= 4], wall: ['Drive him into the wall', (r, M) => M.walls > 0], dodge: ['Dodge 3 blows at the last moment', (r, M) => M.p.stats.evade >= 3] };
export const bets = (city, k) => { const r = rng(hash(city.id + k + ':' + S.V + S.M)), a = Object.keys(BETS).filter(b => !['combo', 'crowd'].includes(b) || !city.foes[k]?.boss), o = []; /* a champion never stands still for four, and nobody gives orders while he fights */ while (o.length < 3) { const b = a[Math.floor(r() * a.length)]; if (!o.includes(b)) o.push(b); } if (S.bet?.id === city.id + k && a.includes(S.bet.b) && !o.includes(S.bet.b)) o[0] = S.bet.b; const st = Math.max(20, r5(city.purse * .4)); return o.map(b => ({ b, t: BETS[b][0], st })); };
export const betText = b => BETS[b]?.[0] || ''; export const betWon = (b, r, M) => r.result === 'win' && !!BETS[b]?.[1](r, M);
// ---- mastery: win with a class and it becomes yours
export const MAST = ['New to it', 'Practised', 'Skilled', 'Expert', 'Master', 'Legend']; const STEP = [1, 3, 6, 10, 16];
export const mastery = (k, s = S) => { const n = s.byCls[k] || 0, l = masteryOf(n); return { l, n, name: MAST[l], next: STEP[l] ? STEP[l] - n : 0, pc: l * 2 }; };
// ---- life at the school. e: effects of a choice. hp, dmg, st and fav last for one fight.
const E = (id, t, d, h, a, b, when) => ({ id, t, d, h, o: [a, b], when });
export const EVENTS = [
  E('barley', 'The barley pot', 'The cook has made too much, as he does when he is worried about you.', 'Pliny says fighters were teased as hordearii, barley men. The bones from Ephesus agree.', ['Eat a double share', { hp: .10 }], ['Sell it to the guards', { coin: 45 }]),
  E('wall', 'A name on a wall', 'Somebody has painted your name near the baths, slightly misspelt.', 'Painted notices and scratched fan messages are how we know most gladiators\' names.', ['Pay a painter to fix it', { coin: -40, fama: 30 }], ['Leave it as it is', { fama: 10 }]),
  E('dice', 'Dice in the yard', 'Two of the older men want your money and are being very polite about it.', 'Dice, some of them loaded, turn up in most Roman towns. Gambling was officially illegal.', ['Play for 60 coins', { bet: 60 }], ['Watch and learn', { dmg: .04 }]),
  E('fix', 'A quiet offer', 'A man with clean hands would like your next fight to look a little closer than it is.', 'Romans did bet on bouts. This particular offer is our invention.', ['Take the money', { coin: 120, fama: -25 }], ['Tell the owner', { fama: 25 }]),
  E('tiro', 'The new boy', 'He holds the wooden sword like a broom and asks if you have a moment.', 'Recruits trained with weighted wooden swords and wicker shields against a post.', ['Teach him', { fama: 22 }], ['Train alone', { dmg: .08 }]),
  E('cena', 'The public dinner', 'The night before the games they feed you in front of the town. People come to look at the condemned and the brave.', 'The cena libera, the free dinner, was open to spectators.', ['Shake every hand', { fama: 35, hp: -.05 }], ['Eat little, sleep early', { hp: .10 }]),
  E('medic', 'The surgeon', 'The new Greek surgeon has clean linen, wine for the wounds and a price.', 'Galen began as doctor to the gladiators of Pergamum and boasted that hardly any of them died.', ['Pay for proper care', { coin: -60, hp: .16 }], ['Sew it yourself', { fama: 12, scar: 1 }]),
  E('gift', 'A parcel', 'A ring, some figs, and a letter you will not be reading aloud.', 'Graffiti call Celadus the girls\' sigh. Juvenal is much ruder about a senator\'s wife and a gladiator.', ['Keep the ring', { coin: 85 }], ['Share the figs with the men', { fama: 18, st: .06 }]),
  E('club', 'The burial club', 'The men are collecting for a tombstone. The mason charges by the letter.', 'Gladiators formed burial clubs and paid for each other\'s stones. Many of those stones survive.', ['Give generously', { coin: -60, fama: 40 }], ['Give what you can', { coin: -15, fama: 10 }]),
  E('palus', 'The post at dawn', 'Your trainer has moved the post into the sun and is smiling.', 'The training post, the palus, gave its name to the ranks of the school.', ['Drill until noon', { dmg: .12, hp: -.05 }], ['Keep to the shade', { hp: .06 }]),
  E('nemesis', 'The shrine by the gate', 'Nemesis has a small altar beside the arena door. Everyone touches it, including the ones who say they do not.', 'Shrines to Nemesis stood in amphitheatres from Britain to Syria.', ['Leave an offering', { coin: -35, fav: 45 }], ['Touch it and walk on', { fav: 12 }]),
  E('smith', 'The travelling smith', 'He says he can put an edge on anything. He is looking at your blade with real sadness.', 'Relief carvings show attendants handing sharpened weapons to fighters, a check called probatio armorum.', ['Pay him', { coin: -70, dmg: .14 }], ['Do it yourself', { dmg: .05 }]),
  E('masseur', 'Oil and thumbs', 'The masseur has hands like a stonemason and no small talk.', 'Schools kept unctores, masseurs, on the staff beside the doctors and trainers.', ['Lie down', { st: .15 }], ['Go for a run', { st: .06, hp: .04 }]),
  E('quake', 'The ground moves', 'Cups fall off the shelf. Nobody looks up. It does this, they say.', 'Pliny the Younger wrote that small earthquakes were nothing new in Campania. The great one was in AD 62.', ['Help clear the tiles', { fama: 28 }], ['Keep training', { dmg: .07 }], () => S.at === 1),
];
export const EFF = { hp: v => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}% health next fight`, dmg: v => `+${Math.round(v * 100)}% damage next fight`, st: v => `+${Math.round(v * 100)}% stamina next fight`, fav: v => `crowd bar starts ${v}% full`, coin: v => `${v > 0 ? '+' : '−'}${Math.abs(v)} coins`, fama: v => `${v > 0 ? '+' : '−'}${Math.abs(v)} fame`, bet: v => `even chance to win or lose ${v} coins`, scar: () => 'a new scar', rival: () => 'a fight for extra coins' };
export const effText = e => Object.entries(e).map(([k, v]) => EFF[k](v)).join(', ');
export const event = () => { if (!S.ev) return null; if (S.ev.riv) { const r = S.riv[S.ev.riv]; if (!r || r.dead) return null; return { id: 'rival', t: `${r.n} is back`, d: r.sp > r.wn ? 'You let him walk away once. He has thought about it every day since, and he would like another try.' : 'He beat you once, and has told everyone twice.', h: 'Men from the same few schools could easily meet more than once.', o: [['Fight him', { rival: 1 }], ['Buy him a drink instead', { coin: -15, fama: 14 }]] }; } return EVENTS.find(e => e.id === S.ev.id) || null; };
export function roll() { // after a title fight: maybe something happens at the school
  if (S.ev && !event()) S.ev = null; if (S.ev || S.V + S.M < 1) return; if (Math.random() > .72) return; const rv = Object.values(S.riv).filter(r => !r.dead && !r.used && S.V - r.at >= 3 && r.city !== TOUR[S.at].id); if (rv.length && Math.random() < .4) { S.ev = { riv: rv[0].n }; return; } const seen = S.evs || (S.evs = []), l = EVENTS.filter(e => !seen.includes(e.id) && (!e.when || e.when())); if (!l.length) { S.evs = []; return; } S.ev = { id: l[Math.floor(Math.random() * l.length)].id };
}
export function choose(i) { // returns what to tell the player
  const e = event(); if (!e) return null; const [, f] = e.o[i]; if ((f.coin || 0) < 0 && S.coin < -f.coin) return { poor: 1 }; if (f.bet && S.coin < f.bet) return { poor: 1 }; const out = []; if (S.ev.riv) S.riv[S.ev.riv].used = true; else (S.evs || (S.evs = [])).push(e.id); S.ev = null; if (f.rival) return { rival: e.t && Object.values(S.riv).find(r => e.t.startsWith(r.n)) }; const b = S.buff || (S.buff = {}); for (const [k, v] of Object.entries(f)) { if (k === 'coin') { S.coin = Math.max(0, S.coin + v); out.push(EFF.coin(v)); } else if (k === 'fama') { S.fama = Math.max(0, S.fama + v); out.push(EFF.fama(v)); } else if (k === 'bet') { const w = Math.random() < .5; S.coin += w ? v : -v; out.push(w ? `You won ${v} coins` : `You lost ${v} coins`); } else if (k === 'scar') { S.look.scars = [...S.look.scars, [.05 - Math.random() * .1, 1.12 + Math.random() * .2, .14, .6, .8, .1, .04, .004]].slice(-14); out.push('a new scar'); } else { b[k] = clamp((b[k] || 0) + v, k === 'fav' ? 0 : -.1, k === 'fav' ? 80 : .25); out.push(EFF[k](v)); } } if (!Object.keys(b).length) S.buff = null; return { text: out.join(', ') };
}
export const buffText = () => S.buff ? Object.entries(S.buff).filter(([, v]) => v).map(([k, v]) => EFF[k](v).replace(' next fight', '')).join(', ') : '';
// ---- men who remember, and men who are afraid
export const FEAR = .07; export const fear = () => FEAR * Math.min(3, S.dread || 0);
const SUBS = ['Felix', 'Iuvenis', 'Sergius', 'Kalendio', 'Pugnax', 'Severus', 'Rapidus', 'Ursus', 'Fortis', 'Nereus', 'Maximus', 'Aptus'];
export const standIn = f => S.riv[f.name]?.dead ? { ...f, name: SUBS[hash(f.name) % SUBS.length], was: f.name, real: null, title: null, boss: 0, mini: 0, sex: 'm' } : f; // someone has to take a dead man's place on the bill
export function remember(foe, city, won, kill) { if (!foe || (foe.final && !(won && kill))) return; const r = S.riv[foe.name] || (S.riv[foe.name] = { n: foe.name, c: foe.cls, city: city.id, sp: 0, wn: 0 }); r.at = S.V; if (won) { if (kill) r.dead = true; else r.sp++; } else r.wn++; }
export const cardFor = id => SHOWS[id];
export const vsBeast = f => f?.beast ? SPECIES[f.beast] : null;
