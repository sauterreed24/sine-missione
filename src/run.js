// The Long Day: one man after another for as long as he can stand. Everyone starts equal, and after every win he takes one thing with him.
import { rng, clamp, esc } from './util.js';
import { CLASSES, TOUR, LEARN, TRAITS } from './data.js';
import { opt, DIFFS, S } from './save.js';
import { foeSpec } from './roster.js';
import { NAMES, man } from './cup.js';
import { FORK, NEED, CFORK, glyph } from './tree.js';
import { R, btn, foeTip } from './ui.js';
import { clsName } from './info.js';
export const BLOCK = 5; // every fifth man is a champion, and the four before him fight in his city
const MARKS = [5, 10, 15, 20];
const SUP = {
  heal: { n: 'The healer', g: 'heart', d: 'You get half of your health back now.' },
  whet: { n: 'Whetstone', g: 'sword', d: 'You do 7% more damage.', b: { dmg: .07 } },
  plate: { n: 'Double bread', g: 'chest', d: 'You have 10% more health.', b: { hp: .10 } },
  lungs: { n: 'A night\'s sleep', g: 'wind', d: 'You have 12% more stamina.', b: { st: .12 } },
  name: { n: 'They know your name', g: 'laurel', d: 'The crowd bar fills 20% faster.', b: { favk: .2 } },
};
const TG = { stone: 'shield', ghost: 'wing', brawler: 'fist', finisher: 'ender', wrecker: 'rock', killer: 'skull', survivor: 'flame', darling: 'laurel' };
// what a gift is, by its short name: s.heal, f.vir3.0, c.0.1, t.stone, m.capua
export function gift(id, cls) {
  const [k, a = '', j] = id.split('.'); if (k === 's') return SUP[a]; if (k === 'f') { const p = FORK[a.slice(0, 3)]?.[NEED.indexOf(+a.slice(3))]?.[+j]; return p; } if (k === 'c') return CFORK[cls]?.[+a]?.[+j];
  if (k === 't' && TRAITS[a]) return { n: TRAITS[a].n, g: TG[a], d: TRAITS[a].d, u: 1 }; if (k === 'm' && LEARN[a]) return { n: LEARN[a].n, g: 'bolt', d: `${LEARN[a].d} It takes the place of ${CLASSES[cls].specialEn.toLowerCase()}.`, by: LEARN[a].by }; return null;
}
const FIGHT = ['vir', 'cel', 'ars'], BODY = ['fir', 'spi'], ids = L => L.flatMap(k => NEED.flatMap(n => [0, 1].map(j => `f.${k + n}.${j}`))), SKIP = ['f.fir9.0']; // a health that creeps back would make every fight a waiting game
// ---- the store: best counts per difficulty and class, and the day that is still going on
let live = null;
const sound = c => !!c && !!CLASSES[c.cls] && Number.isInteger(c.n) && c.n >= 0 && c.n < 999 && Number.isFinite(c.hp) && c.hp > 0 && Array.isArray(c.g) && c.g.every(x => typeof x === 'string' && gift(x, c.cls)) && Array.isArray(c.men) && c.men.length > c.n && c.men.every(x => man(x)) && Array.isArray(c.ct) && c.ct.every(x => TOUR.some(t => t.id === x)) && c.ct.length * BLOCK > c.n && [0, 1, 2, 3].includes(c.diff) && Number.isFinite(c.seed);
export function store() { const o = opt.run && typeof opt.run === 'object' && !Array.isArray(opt.run) ? opt.run : (opt.run = {}); if (!o.best || typeof o.best !== 'object' || Array.isArray(o.best)) o.best = {}; if (o.cur && !sound(o.cur)) o.cur = null; if (o.cur?.on && live !== o.cur) { end(o.cur); } return o; }
export const best = (cls, d = opt.diff) => +store().best[d + cls] || 0;
export const top = (d = opt.diff) => Math.max(0, ...Object.keys(CLASSES).map(c => best(c, d)));
export const champs = c => Math.floor(c.n / BLOCK);
export function end(c) { // however the day ends, he is paid for the men he beat, once
  const o = opt.run, k = c.diff + c.cls, was = Math.max(0, +c.was || 0), rows = [], n = c.n, q = champs(c); if (n > (+o.best[k] || 0)) o.best[k] = n; o.cur = null; live = null;
  if (S?.name && !S.dead && !S.draft && n) { const coin = n * 10 + q * 40; S.coin += coin; rows.push(['Coins', `+${coin}`, `For ${n} ${n === 1 ? 'man' : 'men'} beaten`]); const had = Math.max(0, +S.run || 0), pts = MARKS.filter(x => x <= n && x > had).length; if (pts) { S.pts += pts; rows.push([pts > 1 ? 'Training points' : 'Training point', `+${pts}`, 'The first time you get this far']); } S.run = Math.max(had, n); } return { was, rows };
}
// who comes next: four men and then the champion of that city. After the ten cities, the great names
function block(c) {
  const b = c.ct.length, r = rng((c.seed ^ (b * 7919 + 17)) >>> 0); r(); const used = new Set(c.men), near = c.men.slice(-12), one = L => { let F = L.filter(x => !used.has(x)); if (!F.length) F = L.filter(x => !near.includes(x)); if (!F.length) F = L; const x = F[Math.floor(r() * F.length)]; near.push(x); used.add(x); return x; };
  const left = TOUR.filter(t => !c.ct.includes(t.id)), t = b === 0 ? TOUR[Math.floor(r() * 3)] : left.length ? left[Math.floor(r() * left.length)] : TOUR[Math.floor(r() * TOUR.length)]; const plain = NAMES.filter(x => !man(x).boss && !x.startsWith('l:')), loc = plain.filter(x => man(x).from === t.id), chief = NAMES.find(x => man(x).boss && man(x).from === t.id), great = NAMES.filter(x => x.startsWith('l:'));
  c.ct.push(t.id); for (let i = 0; i < BLOCK - 1; i++) c.men.push(one(r() < .5 && loc.some(x => !used.has(x)) ? loc : plain)); c.men.push(left.length && chief ? chief : one(great));
}
export function begin(cls) { const o = store(); if (o.cur) end(o.cur); const c = { cls, diff: opt.diff, was: best(cls), n: 0, hp: 1, g: [], men: [], ct: [], seed: Math.random() * 1e9 | 0, t: 0 }; block(c); o.cur = c; return c; }
export const start = c => { live = c; c.on = 1; };
export const isChief = (c, n = c.n) => n % BLOCK === BLOCK - 1;
export const place = c => TOUR.find(t => t.id === c.ct[Math.floor(c.n / BLOCK)]);
// ---- strength
export const level = c => 1 + c.n * .5;
export function strength(c) { const id = c.men[c.n], b = isChief(c), fs = foeSpec({ ...man(id), boss: b ? 1 : 0, mini: 0, final: false }, { ...place(c), lvl: level(c), even: 1 }, c.diff); fs.fighter.hpMul *= b ? .74 : .60; fs.fighter.dmgMul *= b ? .80 : .74; return fs; }
export function mine(c) { const k = champs(c), n = 3 + k, t = Math.min(4, 1 + k); return { stat: { vir: n, fir: n, cel: Math.min(6, n), spi: n, ars: n }, tier: { weapon: t, helm: t, armour: t, shield: t } }; }
export function boon(c) { const b = { hp: 0, dmg: 0, spd: 0, favk: 0, st: 0, fav: 0, pz: {}, tp: {} }; for (const id of c.g) { const g = gift(id, c.cls); if (!g) continue; for (const k in g.b || {}) b[k] += g.b[k]; for (const k in g.fx || {}) b.tp[k] = k === 'save' ? Math.max(b.tp[k] || 0, g.fx[k]) : (b.tp[k] || 0) + g.fx[k]; } return b; }
export const last = (c, k) => c.g.filter(x => x.startsWith(k + '.')).at(-1)?.split('.')[1] || '';
export const learn = c => LEARN[last(c, 'm')]?.k || '';
export const trait = c => last(c, 't');
export const spec = c => { const m = man(c.men[c.n]); return { mode: 'run', run: c, diff: c.diff, city: { ...place(c), lvl: level(c) }, foe: { ...m, boss: isChief(c) ? 1 : 0, mini: 0, final: false }, cls: c.cls, k: c.n, hp: clamp(c.hp, .05, 1) }; };
// ---- after a fight
const DEAD = ['pompeii', 'londinium', 'leptis']; // moves that do no damage of their own: a stronger special would be worth nothing
export const REST = .2;
export function won(c, hp, t) { c.on = 0; live = null; const chief = isChief(c), from = c.ct[champs(c)]; c.n++; c.t += t || 0; c.hp = chief ? 1 : clamp(hp + REST, .05, 1); c.from = chief && !c.men[c.n - 1].startsWith('l:') && man(c.men[c.n - 1]).from === from && LEARN[from] ? from : ''; if (c.men.length <= c.n) block(c); c.ask = 1; const o = store(), k = c.diff + c.cls; if (c.n > (+o.best[k] || 0)) o.best[k] = c.n; return chief; }
export function offers(c) { // the same three until he has chosen, however often he looks away
  const r = rng((c.seed ^ (c.n * 104729 + 31)) >>> 0); r(); const has = new Set(c.g), out = [], mv = last(c, 'm'), fits = x => { const g = gift(x, c.cls); return !!g && !(g.fx?.specDmg && DEAD.includes(mv)) && !(x === 'f.spi9.1' && trait(c) === 'darling') && !(x === 't.darling' && has.has('f.spi9.1')); }, one = L => { const F = L.filter(x => !has.has(x) && !out.includes(x) && !SKIP.includes(x) && fits(x)); if (F.length) out.push(F[Math.floor(r() * F.length)]); };
  const cl = [0, 1].flatMap(i => [0, 1].map(j => `c.${i}.${j}`)), tr = trait(c) ? [] : Object.keys(TRAITS).map(k => 't.' + k), noSh = x => CLASSES[c.cls].shield || x !== 'f.fir6.1'; if (c.from && !has.has('m.' + c.from) && !(DEAD.includes(c.from) && c.g.some(x => gift(x, c.cls)?.fx?.specDmg))) out.push('m.' + c.from);
  one(r() < .42 ? cl : ids(FIGHT)); if (out.length < 2) one(r() < .3 && tr.length ? tr : ids(r() < .5 ? BODY : FIGHT).filter(noSh)); if (out.length < 2) one(ids(BODY).filter(noSh)); while (out.length < 2) out.push(out.includes('s.lungs') ? 's.name' : 's.lungs'); // he has everything there is to teach
  const need = c.hp < .55 || c.hp < .85 && r() < .4; out.push(need ? 's.heal' : (L => L[Math.floor(r() * L.length)])(['s.whet', 's.plate', 's.whet', 's.plate', 's.lungs', 's.name'].filter(x => !out.includes(x)))); return out;
}
export function take(c, i) { const id = offers(c)[i]; if (!c.ask || !id) return null; if (id === 's.heal') c.hp = clamp(c.hp + .5, 0, 1); else if (id[0] === 's') c.g.push(id); else if (id[0] === 'm') c.g = [...c.g.filter(x => x[0] !== 'm'), id]; else c.g.push(id); c.ask = 0; return gift(id, c.cls); }
// ---- the sheets
const W1 = 'none one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), W10 = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const words = n => { const t = n < 20 ? W1[n] : n < 100 ? W10[Math.floor(n / 10)] + (n % 10 ? ' ' + W1[n % 10] : '') : 'A hundred or more'; return t[0].toUpperCase() + t.slice(1); }; // the headline letters have no figures
const men = n => `${n} ${n === 1 ? 'man' : 'men'}`;
const chips = c => { const m = new Map(); for (const x of c.g) m.set(x, (m.get(x) || 0) + 1); return m.size ? `<div class="gifts">${[...m].map(([x, n]) => { const g = gift(x, c.cls); return `<span title="${esc(g.d)}">${glyph(g.g)}${esc(g.n)}${n > 1 ? ` ×${n}` : ''}</span>`; }).join('')}</div>` : ''; };
const next = c => { const f = man(c.men[c.n]), b = isChief(c); return `<p class="nxt"><b>${b ? 'Next, the champion' : 'Next'}: ${esc(f.name)}.</b> ${CLASSES[f.cls].en}. ${foeTip(f)}</p>`; };
export function list(cls) {
  const c = store().cur, t = top(); return `<div class="veil"></div><section class="sheet cups"><header>${R('The Long Day')}${btn('Back', 'close', '', 'q')}</header><p class="lead">One man after another, until you fall. You start with what the school lends you, and after every win you choose one of three gifts. Every fifth man is a champion, and his move can be yours. Walk out in the middle of a fight and the day is over. ${t ? `Your best on ${DIFFS[opt.diff][1]} is <b>${men(t)}</b>.` : ''}</p>${c ? `<div class="evc"><h4>You are still standing</h4><p>${CLASSES[c.cls].en}. ${men(c.n)} beaten, ${Math.round(c.hp * 100)}% of your health. ${DIFFS[c.diff][1]}.</p>${chips(c)}<div class="acts">${btn('Go on', 'rgo', '', '', 'data-f')}</div></div><p class="note">Choosing a class below ends that day and starts a new one. In your career you are paid for the men you beat.</p>` : ''}<div class="cls two2">${Object.entries(CLASSES).map(([k, q]) => `<button data-a="rnew" data-v="${k}" ${!c && k === cls ? 'data-f' : ''}><b>${clsName(k)}</b><em>${best(k) ? `Best: ${men(best(k))}` : q.ease}</em></button>`).join('')}</div></section>`;
}
export function choose(c, chief, draw) {
  const O = offers(c); return `<div class="veil"></div><section class="sheet">${R(chief ? 'The champion is down' : draw ? 'He is counted out' : `${words(c.n)} down`)}<p class="lead">${draw ? 'The horn sounds, and you are the fresher man. ' : ''}${chief ? `You sleep, eat and wake up whole${champs(c) < 4 ? ', and the school gives you better iron' : ''}. ` : `You get your breath back and stand at ${Math.round(c.hp * 100)}% of your health. `}Take one thing with you.</p><div class="evo help g3">${O.map((x, i) => { const g = gift(x, c.cls); return `<button data-a="rtake" data-v="${i}" ${!i ? 'data-f' : ''}>${glyph(g.g)}<b>${esc(g.n)}</b><span>${esc(g.d)}</span></button>`; }).join('')}</div>${chips(c)}${next(c)}</section>`;
}
export function ready(c, g) { return `<div class="veil"></div><section class="sheet">${R(g ? g.n : 'The gate')}<p class="lead">${men(c.n)} beaten. You stand at ${Math.round(c.hp * 100)}% of your health in ${esc(place(c).name)}.</p>${chips(c)}${next(c)}<div class="acts">${btn('Fight', 'rgo', '', '', 'data-f')}${btn('Rest here', 'rstop', '', 'q')}</div></section>`; }
export function over(c, res, name, les) { const rec = c.n > res.was; return `<div class="veil"></div><section class="sheet">${R('The day is over')}<div class="tov"><b>${c.n}</b></div><p class="lead">${c.n ? `${men(c.n)} beaten${champs(c) ? `, ${champs(c) === 1 ? 'one of them a champion' : `${champs(c)} of them champions`}` : ''}, and then ${esc(name)}.` : `${esc(name)} was the first, and the last.`} ${rec ? res.was ? `Further than ever: your best was ${res.was}.` : 'That is the number to beat.' : res.was ? `Your best is ${res.was}.` : ''}</p>${chips(c)}<p class="les">${les}</p>${res.rows.length ? `<div class="led">${res.rows.map(([a, b, y]) => `<span>${a}</span><b>${b}</b><em>${y}</em>`).join('')}</div>` : ''}<div class="acts">${btn('A new day', 'rnew', c.cls, '', 'data-f')}${btn('Another class', 'run', '', 'q')}${btn('Leave', 'rstop', '', 'q')}</div></section>`; }
export const cover = c => [man(c.men[c.n]).name, foeTip(man(c.men[c.n])), `${esc(place(c).name)}. ${isChief(c) ? `The champion, man ${c.n + 1}` : `Man ${c.n + 1}`}`];
