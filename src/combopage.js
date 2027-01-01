// The combo lists as you read them, what you have landed and seen so far, and the practice panel that lights up the keys.
import { CLASSES } from './data.js';
import { CHAINS, DOORS, SHORT, listOf, pickOf, choose, FX, theirs, answer } from './combos.js';
import { idOf } from './fighters.js';
import { opt, save } from './save.js';
import { key } from './hud.js';
import { esc } from './util.js';
import { LABEL } from './input.js';
import { R } from './ui.js';
choose(cls => (opt.sets && typeof opt.sets === 'object' ? opt.sets : null)?.[cls]);
export function pick3(cls, slot, i) { if (!opt.sets || typeof opt.sets !== 'object') opt.sets = {}; const p = pickOf(cls); p[slot] = (i + 3) % 3; opt.sets[cls] = p; save(); return CHAINS[cls][slot][p[slot]]; }
const book = () => { const b = opt.cbs && typeof opt.cbs === 'object' ? opt.cbs : (opt.cbs = {}); b.m = b.m && typeof b.m === 'object' ? b.m : {}; b.h = b.h && typeof b.h === 'object' ? b.h : {}; return b; };
const word = w => `<i>${w}</i>`;
// the keys of one combo. n: how many of them are in already, for the practice panel
export function strokes(c, L = LABEL.key, n = -1) {
  const T = { J: key(L.light), K: key(L.heavy), I: key(L.skill), D: key(L.evade), R: word('running'), P: word('parry'), G: word('after a guard'), '.': word('short wait') };
  let k = 0; return `<span class="ks">${c.show.map((x, i) => x === '!' ? '' : `${c.show[i + 1] === '!' ? word('in rhythm') : ''}<span class="${k++ < n ? 'on' : ''}">${T[x]}</span>`).join('')}</span>`;
}
export const landed = (cls, c) => c.ms ? book().c?.[c.id] || 0 : book().m[cls]?.[c.o] || 0;
export function land(c, cls) { if (c.ms) { const b = book(); if (!b.c || typeof b.c !== 'object') b.c = {}; return b.c[c.id] = Math.min(9999, (b.c[c.id] || 0) + 1); } const m = book().m, i = c.o; if (!SHORT[cls].includes(c)) return 0; const a = Array.isArray(m[cls]) ? m[cls] : (m[cls] = []); a[i] = Math.min(9999, (a[i] || 0) + 1); return a[i]; }
export const met = (o, i) => !!((book().h[idOf(o)] || 0) >> i & 1);
export function meet(o, i) { const h = book().h, id = idOf(o), was = h[id] || 0; if (i < 0 || !id || was >> i & 1) return false; h[id] = was | 1 << i; return true; }
const count = n => n ? ` <em>Landed ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}.</em>` : '';
const RUNG = ['Quick to reach', 'The middle road', 'The long one', 'Heavy first'], DOOR = { P: 'After a parry', D: 'Out of a dodge', R: 'At a run' };
// the four long chains: one row for each string of keys, three to pick from in each
export const chooser = (cls, L) => { const p = pickOf(cls); return `<div class="sets">${CHAINS[cls].map((g, s) => { const c = g[p[s]]; return `<div class="set"><div class="sh"><span>${RUNG[s]}</span>${strokes(c, L)}</div><div class="so">${g.map((x, i) => `<button data-a="trio" data-v="${cls}|${s}|${i}" aria-pressed="${i === p[s]}"><b>${x.n}</b><small>${x.ms.length} blows. ${FX[x.fx]}</small></button>`).join('')}</div><p>${c.d}${count(landed(cls, c))}</p></div>`; }).join('')}</div>`; };
// your short ones. show: each one is a button that plays the move in the yard
export const mine = (cls, L, show) => `<h4>Long combos: pick one in each row</h4><p class="note">Every row has its own keys and three ways to spend them. <b>These keys belong to this class alone</b>: every other class has its own. After the first few, <b>each key is a blow of its own</b>, so keep pressing: one blow for one key, right to the last. Dodge or parry in the middle of one and you can go straight on where you stopped. The last blow runs straight into the first of your next combo, so <b>link them</b>: start short, finish long. If the combo ends on <b>Heavy</b>, you can also <b>hold that last key down</b>: he puts everything into it, the other man is thrown off his feet, and the run is paid out on the spot. Every combo you linked before it makes that blow heavier. Land <b>three different combos</b> without being hit and your class power is ready at once.</p>${chooser(cls, L)}<h4>Answers, always with you</h4><p class="note">Three keys, but only straight after a parry, a dodge or a run.</p><div class="cbs">${DOORS[cls].map(c => { const t = `${strokes(c, L)}<span class="tx"><b>${c.n}</b><small>${DOOR[c.door]}. ${c.d} ${FX[c.fx]}${count(landed(cls, c))}</small></span>`; return show ? `<button data-a="demo" data-v="${c.m}">${t}</button>` : `<div>${t}</div>`; }).join('')}</div><h4>Short ones, always with you</h4><div class="cbs">${SHORT[cls].map(c => { const t = `${strokes(c, L)}<span class="tx"><b>${c.n}</b><small>${c.d} ${FX[c.fx]}${count(landed(cls, c))}</small></span>`; return show ? `<button data-a="demo" data-v="${c.m}">${t}</button>` : `<div>${t}</div>`; }).join('')}</div>`;
// his. Only what you have already seen him do; practice shows them all
export function his(o, all) {
  const C = theirs(o); if (!C.length) return ''; const n = C.filter((c, i) => all || met(o, i)).length;
  return `<div class="cbs h">${C.map((c, i) => all || met(o, i) ? `<div><span class="tx"><b>${c.n}</b><small>${answer(c)}</small></span></div>` : '').join('')}</div>${n < C.length ? `<p class="note">${n ? `${C.length - n} more you have not seen yet.` : `He has ${C.length} combos of his own. They appear here once he has used them on you.`}</p>` : ''}`;
}
export const RULES = 'Press each key as the blow before it lands. <b>Short wait</b> means let your arm drop for a moment first. <b>In rhythm</b> means press the last key exactly as the blow before it bites, when the steel rings. <b>Do not stop at the last blow.</b> Press on as it lands and he stays on his feet for your next combo. Each one you link ends harder than the last. Stop, and he goes down. The same combo again and again does less each time, and he starts to see it coming.';
export function page(M, spar) {
  const p = M.p, f = M.f, o = f.o || {}, all = spar, H = f.beast ? '' : his(o, all);
  return `<div class="veil"></div><section class="sheet wide">${R('Combos')}<p class="note">${RULES}</p><h3>Yours: ${CLASSES[p.clsId].en.toLowerCase()}</h3>${mine(p.clsId, M.hudL)}${H ? `<h3>${esc(f.name)}</h3>${H}` : ''}<div class="acts"><button class="b" data-a="${spar ? 'sparmenu' : 'pausemenu'}" data-f>Back</button></div></section>`;
}
// practice: one combo at a time, its keys lit as they go in
export class Lead {
  constructor(M, el, k) { this.M = M; this.el = el; this.all = k === 'all'; this.i = this.all ? 0 : +k; this.n = 0; this.ok = 0; this.paint(-1); }
  get L() { return listOf(this.M.p.clsId); }
  get c() { return this.L[this.i]; }
  // how far the keys he has struck so far lead into this combo
  at() { const p = this.M.p, q = p.seq || '', P = this.c.p; if (this.c.ms) { const k = p.cbo?.chain === this.c && (p.state === 'attack' || p.sqT < .75) ? p.cbo.k : 0, s = p.sqT > .75 && p.state === 'free' ? '' : p.stk || ''; return k || (s && P.startsWith(s) ? s.length : 0); } if (p.ran && P[0] === 'R' && !q) return 1; for (let n = Math.min(P.length - 1, q.length); n > 0; n--) if (q.endsWith(P.slice(0, n))) return P[n] === '.' && p.state === 'free' && p.sqT > .15 && p.sqT < .55 ? n + 1 : n; return 0; }
  paint(n) { if (n === this.was) return; this.was = n; const c = this.c, d = this.ok > 0; this.el.innerHTML = `<div class="ld${d ? ' ok' : ''}"><b>${d ? 'Good!' : c.n}</b>${strokes(c, this.M.hudL, d ? 99 : n)}<p>${d ? FX[c.fx] : c.d}</p><p class="n">${this.n ? `Landed ${this.n} of 3. ` : ''}${this.all ? `Combo ${this.i + 1} of ${this.L.length}.` : ''}</p></div>`; }
  hit(c) { if (c !== this.c) return; this.n++; this.ok = 1.1; this.was = null; this.M.sfx('coin', this.M.p.pos, .6); this.paint(99); }
  update(dt) { if (this.c !== this.c0) { if (this.c0) this.n = this.ok = 0; this.c0 = this.c; this.was = null; } if (this.ok > 0) { if ((this.ok -= dt) > 0) return; this.ok = 0; this.was = null; if (this.n >= 3) { this.n = 0; if (this.all) this.i = (this.i + 1) % this.L.length; } } this.paint(this.at()); }
}
export const store = save;
