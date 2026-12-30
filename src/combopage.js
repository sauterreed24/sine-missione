// The combo lists as you read them, what you have landed and seen so far, and the practice panel that lights up the keys.
import { CLASSES } from './data.js';
import { COMBOS, FX, theirs, answer } from './combos.js';
import { idOf } from './fighters.js';
import { opt, save } from './save.js';
import { key } from './hud.js';
import { esc } from './util.js';
import { LABEL } from './input.js';
const book = () => { const b = opt.cbs && typeof opt.cbs === 'object' ? opt.cbs : (opt.cbs = {}); b.m = b.m && typeof b.m === 'object' ? b.m : {}; b.h = b.h && typeof b.h === 'object' ? b.h : {}; return b; };
const word = w => `<i>${w}</i>`;
// the keys of one combo. n: how many of them are in already, for the practice panel
export function strokes(c, L = LABEL.key, n = -1) {
  const T = { J: key(L.light), K: key(L.heavy), I: key(L.skill), D: key(L.evade), R: word('running'), P: word('parry'), G: word('after a guard'), '.': word('short wait') };
  let k = 0; const last = c.show.at(-1) === '!' ? c.show.length - 2 : -1; return `<span class="ks">${c.show.map((x, i) => x === '!' ? '' : `${i === last ? word('in rhythm') : ''}<span class="${k++ < n ? 'on' : ''}">${T[x]}</span>`).join('')}</span>`;
}
export const landed = (cls, i) => book().m[cls]?.[i] || 0;
export function land(c, cls) { const m = book().m, i = COMBOS[cls].indexOf(c); if (i < 0) return 0; const a = Array.isArray(m[cls]) ? m[cls] : (m[cls] = []); a[i] = Math.min(9999, (a[i] || 0) + 1); return a[i]; }
export const met = (o, i) => !!((book().h[idOf(o)] || 0) >> i & 1);
export function meet(o, i) { const h = book().h, id = idOf(o), was = h[id] || 0; if (i < 0 || !id || was >> i & 1) return false; h[id] = was | 1 << i; return true; }
// your eight. show: each one is a button that plays the move in the yard
export const mine = (cls, L, show) => `<div class="cbs">${COMBOS[cls].map((c, i) => { const n = landed(cls, i), t = `${strokes(c, L)}<span class="tx"><b>${c.n}</b><small>${c.d} ${FX[c.fx]}${n ? ` <em>Landed ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}.</em>` : ''}</small></span>`; return show ? `<button data-a="demo" data-v="${c.m}">${t}</button>` : `<div>${t}</div>`; }).join('')}</div>`;
// his. Only what you have already seen him do; practice shows them all
export function his(o, all) {
  const C = theirs(o); if (!C.length) return ''; const n = C.filter((c, i) => all || met(o, i)).length;
  return `<div class="cbs h">${C.map((c, i) => all || met(o, i) ? `<div><span class="tx"><b>${c.n}</b><small>${answer(c)}</small></span></div>` : '').join('')}</div>${n < C.length ? `<p class="note">${n ? `${C.length - n} more you have not seen yet.` : `He has ${C.length} combos of his own. They appear here once he has used them on you.`}</p>` : ''}`;
}
export const RULES = 'Press each key as the blow before it lands. <b>Short wait</b> means let your arm drop for a moment first. <b>In rhythm</b> means press the last key exactly as the blow before it bites, when the steel rings. The same combo again and again does less each time, and he starts to see it coming.';
export function page(M) {
  const p = M.p, f = M.f, o = f.o || {}, all = M.spar, H = f.beast ? '' : his(o, all);
  return `<div class="veil"></div><section class="sheet wide"><h2>Combos</h2><p class="note">${RULES}</p><h3>Yours: ${CLASSES[p.clsId].en.toLowerCase()}</h3>${mine(p.clsId, M.hudL)}${H ? `<h3>${esc(f.name)}</h3>${H}` : ''}<div class="acts"><button class="b" data-a="${M.spar ? 'sparmenu' : 'pausemenu'}" data-f>Back</button></div></section>`;
}
// practice: one combo at a time, its keys lit as they go in
export class Lead {
  constructor(M, el, k) { this.M = M; this.el = el; this.all = k === 'all'; this.i = this.all ? 0 : +k; this.n = 0; this.ok = 0; this.paint(-1); }
  get c() { return COMBOS[this.M.p.clsId][this.i]; }
  // how far the keys he has struck so far lead into this combo
  at() { const p = this.M.p, q = p.seq || '', P = this.c.p; if (p.runT > .25 && P[0] === 'R' && !q) return 1; for (let n = Math.min(P.length - 1, q.length); n > 0; n--) if (q.endsWith(P.slice(0, n))) return P[n] === '.' && p.state === 'free' && p.sqT > .15 && p.sqT < .55 ? n + 1 : n; return 0; }
  paint(n) { if (n === this.was) return; this.was = n; const c = this.c, d = this.ok > 0; this.el.innerHTML = `<div class="ld${d ? ' ok' : ''}"><b>${d ? 'Good!' : c.n}</b>${strokes(c, this.M.hudL, d ? 99 : n)}<p>${d ? FX[c.fx] : c.d}</p><p class="n">${this.n ? `Landed ${this.n} of 3. ` : ''}${this.all ? `Combo ${this.i + 1} of 8.` : ''}</p></div>`; }
  hit(c) { if (c !== this.c) return; this.n++; this.ok = 1.1; this.was = null; this.M.sfx('coin', this.M.p.pos, .6); this.paint(99); }
  update(dt) { if (this.ok > 0) { if ((this.ok -= dt) > 0) return; this.ok = 0; this.was = null; if (this.n >= 3) { this.n = 0; if (this.all) this.i = (this.i + 1) % 8; } } this.paint(this.at()); }
}
export const store = save;
