// Who says what, and when. The words are in words.js; this file remembers what has passed between two men and picks from it.
import { SAY, ARM, LINK, AGAIN, GHOST, HEIR, HEIRS, CHANGED } from './words.js';
import { CLASSES } from './data.js';
import { idOf } from './fighters.js';
const nth = (l, n) => l[((n % l.length) + l.length) % l.length], sum = s => { let h = 7; for (const c of s || '') h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
const his = t => ({ me: 0, t }), mine = t => ({ me: 1, t }), line = t => t[0] === '>' ? mine(t.slice(1).trim()) : his(t), low = c => (CLASSES[c]?.en || 'man').toLowerCase();
// what has happened between you: n meetings, last s spared, k killed, l lost, d drawn, and how often each
export function past(S, o) { const id = idOf(o), t = S?.talk?.[id]; if (t) return t; const r = S?.riv?.[id]; if (r && (r.sp || r.wn)) return { n: r.sp + r.wn, s: r.sp, l: r.wn, last: r.wn > r.sp ? 'l' : 's' }; return S?.leg?.[id] ? { n: 1, s: 1, l: 0, last: 's' } : null; }
// the words before the fight, at most four
export function before(S, o, cls, two) {
  const id = idOf(o), W = SAY[id], P = past(S, o), n = P?.n || 0, arms = ARM[`${o.cls} ${cls}`];
  if (!W) { if (o.was) return nth(HEIR, sum(o.was) + n).split('|').map(x => line(x.trim().replace('{n}', o.was))); if (!n || P.last === 'd' && !P.s && !P.l) return [his(arms), mine(nth(AGAIN.back, sum(id) + 2).slice(1).trim())]; return [his(nth(P.last === 'l' || P.last === 'd' && !P.s ? AGAIN.lost : AGAIN.won, sum(id) + n)), line(nth(AGAIN.back, n)), his(arms)]; }
  const lost = P && (P.last === 'l' || P.last === 'd' && !P.s); const pr = two && SAY[two] && W.p; if (!P || P.last === 'd' && !P.s && !P.l) { // a friend of his, if you have met one; else what he makes of your arms
    if (pr) return W.p; const sad = W.x && gone(S, 'Priscus'); if (sad) return W.x; const l = (LINK[id] || []).filter(l => fate(S, l.b) === l.k).at(-1); return [his(l ? l.t : arms), ...W.o].slice(0, 4); }
  if (P.last === 'k') return [his(nth(GHOST, n - 1 + sum(id))), ...(W.o.length > 2 ? W.o.slice(-3) : W.o)].slice(0, 4);
  const k = lost ? 'b' : 'r', other = P.cls && P.cls !== cls && nth(CHANGED, sum(id) + n).replace('{o}', low(P.cls)).replace('{n}', low(cls)); if ((P[k + 'x'] || 0) < 1) return other && W[k].length < 4 && W[k].at(-1).me ? [...W[k], his(other)] : W[k];
  return [his(other || nth(lost ? AGAIN.lost : AGAIN.won, sum(id) + n)), line(nth(AGAIN.back, sum(id) + n)), his(other ? nth(lost ? AGAIN.lost : AGAIN.won, sum(id) + n) : arms)];
}
export const gone = (S, name) => fate(S, name) === 'k';
export function fate(S, id) { const t = S?.talk?.[id]; if (t) return t.k ? 'k' : t.s ? 's' : ''; const r = S?.riv?.[id]; return r?.dead ? 'k' : r?.sp || S?.leg?.[id] ? 's' : ''; }
// k: s spared, k killed, c he sees that you have nothing left, l he has won
export function after(o, k, n = 0) { const W = SAY[idOf(o)]; if (W) return W[k]?.[0]?.t || ''; if (o.was) return nth(HEIRS[k], sum(o.was) + n).replace('{n}', o.was); return ''; }
// and remember it
export function note(S, o, r, cls) { if (!S || !o || o.beast) return; const id = idOf(o), T = S.talk ||= {}, was = past(S, o), t = T[id] ||= { n: 0, s: 0, k: 0, l: 0, ...was }; if (was) { if (was.last === 'l') t.bx = (t.bx || 0) + 1; else if (was.last === 's') t.rx = (t.rx || 0) + 1; } t.n++; t.cls = cls; const k = r.result === 'win' ? r.kill ? 'k' : 's' : r.result === 'loss' ? 'l' : 'd'; t.last = k; if (k !== 'd') t[k] = (t[k] || 0) + 1; }
// how long a line stays up, and how the man holds himself while he says it
export const hold = t => Math.min(4.4, 1.15 + t.length * .042);
export const mood = t => /[A-Z]{4}|!$/.test(t) ? 'loud' : /\?$/.test(t) ? 'ask' : 'calm';
