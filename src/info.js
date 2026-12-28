// Numbers behind the fighters, worked out once and always explained in the same plain words.
import { CLASSES, ORIGINS, TOUR, FORGE, SKILLS } from './data.js';
import { S, opt, statOf, DIFFS } from './save.js';
import { BASE } from './fighter.js';
import { foeSpec } from './roster.js';
import { fear } from './career.js';
export const clsName = k => `${CLASSES[k].en} <em>${CLASSES[k].name}</em>`;
export const PW = [.36, .28, .21, .16];
// what a fighter's stats and gear come to in the ring
export const derive = (cls, st, tier, hm = 1, dm = 1) => { const c = CLASSES[cls]; return { hp: Math.round(BASE.hp * c.stat.hp * (1 + st.fir * .06) * hm), dmg: Math.round(5.2 * c.stat.dmg * (1 + st.vir * .055) * (1 + tier.weapon * .09) * dm * 10) / 10, st: Math.round(BASE.st * c.stat.st * (1 + st.spi * .06)), spd: Math.round(c.stat.spd * (1 + st.cel * .022) * 100), crit: Math.round((4 + st.ars * 1.8) * 10) / 10, parry: Math.round((PW[opt.diff] + st.ars * .008) * 1000) }; };
export const mine = (s = S) => derive(s.cls, statOf(s), s.tier);
export const foeStats = (foe, city) => { const f = foeSpec(foe, city, opt.diff).fighter; return derive(f.cls, f.stat, f.tier, f.hpMul * (1 - fear()), f.dmgMul); };
export function compare(foe, city) { const a = mine(), b = foeStats(foe, city), first = !S.V && !S.M; const k = (a.hp * a.dmg * (first ? 1.5 : 1.0)) / (b.hp * b.dmg); const [w, c] = k > 1.7 ? ['Easy win', 'e'] : k > 1.0 ? ['Fair fight', 'f'] : k > .62 ? ['Tough fight', 't'] : ['Dangerous', 'd']; return { a, b, k, word: w, c }; }
// what one more training point does
export const GAIN = { vir: ['Quick hit damage', 'dmg', ''], fir: ['Health', 'hp', ''], cel: ['Speed', 'spd', '%'], spi: ['Stamina', 'st', ''], ars: ['Critical hit chance', 'crit', '%'] };
export const statGain = k => { const o = statOf(), n = { ...o, [k]: o[k] + 1 }, [l, f, u] = GAIN[k]; return { l, now: derive(S.cls, o, S.tier)[f] + u, next: derive(S.cls, n, S.tier)[f] + u }; };
export const FORGED = { weapon: t => [`+${Math.round(t * 9)}% damage`, `+${Math.round((t + 1) * 9)}% damage`], helm: t => [`Head hits cut by ${Math.round(34 + t * 4)}%`, `cut by ${Math.round(34 + (t + 1) * 4)}%`], armour: t => [`Body armour cuts ${Math.round(26 + t * 4.5)}% of damage`, `cuts ${Math.round(26 + (t + 1) * 4.5)}%`], shield: t => [`+${t * 25}% shield strength`, `+${(t + 1) * 25}% shield strength`] };
export function unspent() { const c = CLASSES[S.cls], a = []; for (const k in FORGE) { const f = FORGE[k], cost = f.cost[S.tier[k]]; if (cost && S.coin >= cost && !(k === 'shield' && !c.shield) && !(k === 'helm' && c.helm === 'none')) a.push({ k, t: 'forge', cost }); } for (const k in SKILLS) { const s = SKILLS[k], id = s.cls ? k + S.cls : k; if (!S.skills.includes(id) && S.coin >= s.cost) a.push({ k, t: 'learn', cost: s.cost }); } return a; }
export const nextBout = () => { // here first, then the first open city that still has somebody to beat
  const left = i => (S.beat[TOUR[i].id] || 0) < TOUR[i].foes.length, at = i => ({ i, k: S.beat[TOUR[i].id] || 0, foe: TOUR[i].foes[S.beat[TOUR[i].id] || 0], city: TOUR[i] }); if (left(S.at)) return at(S.at);
  for (let i = 0; i <= Math.min(TOUR.length - 1, S.open); i++) if (left(i)) return { ...at(i), travel: true }; return null;
};
