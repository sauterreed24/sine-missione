// The campaign: where he is in the story, what comes next, and what has been seen. The words are in story.js.
import { TOUR } from './data.js';
import { S } from './save.js';
import { CHAPTERS, SCENES, NAMES12 } from './story.js';
export { CHAPTERS, SCENES, NAMES12 };
export const KINDS = { scene: 'Scene', lesson: 'Training', wood: 'Wooden swords', foe: 'Fight', show: 'Special show', mate: 'With a partner' };
export const steps = id => CHAPTERS[id].steps;
const beat = id => S.beat[id] || 0;
// a save from before the story begins at the fight it had reached; a new man starts at the gate
export function camp(s = S) { const c = s.camp && typeof s.camp === 'object' ? s.camp : (s.camp = {}); for (const k of ['n', 'f', 'seen']) if (!c[k] || typeof c[k] !== 'object') c[k] = {}; if (!c.on) { c.on = 1; for (const t of TOUR) { const b = s.beat[t.id] || 0, L = steps(t.id); if (b || t.id === 'capua') { const k = L.findIndex(x => x.k === 'foe' && x.i >= b); c.n[t.id] = k < 0 ? L.length : k; } } } return c; }
// how many steps of a chapter are behind him: a man already beaten counts, whenever that was
export function at(id) { const c = camp(), L = steps(id); let n = Math.max(0, Math.min(L.length, c.n[id] | 0)); while (L[n]?.k === 'foe' && L[n].i < beat(id) || L[n]?.k === 'show' && S.shows[id]) n++; return c.n[id] = n; }
export const cur = id => steps(id)[at(id)];
export const tail = id => { const L = steps(id), n = at(id); return beat(id) >= 4 && n < L.length && L.slice(n).every(x => x.k === 'scene'); }; // only talk is left here
export function next() { const i0 = S.at, c0 = TOUR[i0]; const mk = i => ({ i, city: TOUR[i], n: at(TOUR[i].id), step: cur(TOUR[i].id) }); if (cur(c0.id)) return mk(i0); for (let i = 0; i <= Math.min(TOUR.length - 1, S.open); i++) if (cur(TOUR[i].id) && !tail(TOUR[i].id)) return { ...mk(i), travel: true }; return null; }
export function done(id, n) { const c = camp(); if (n === at(id)) c.n[id] = n + 1; }
export const kindOf = (x, id) => { const f = x.k === 'foe' && TOUR.find(t => t.id === id).foes[x.i]; return f ? f.boss ? 'Champion' : f.mini ? 'Contender' : 'Fight' : KINDS[x.k]; };
export const chap = id => TOUR.findIndex(t => t.id === id) + 1;
// ---- Otho's bronze: which strips he holds
export const strips = () => { const own = { roma: S.beat.roma || 0 }, got = []; TOUR.slice(0, 9).forEach((t, i) => { if (beat(t.id) >= 4 && !(!i && camp().f.oce === 'sold' && !camp().seen.ale1)) got.push(i); }); if (own.roma >= 3) got.push(9); if (own.roma >= 4) got.push(10); if (camp().seen.rom1 || at('roma') > 0) got.push(11); return got; };
