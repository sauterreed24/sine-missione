// The trials: one minute, one class, one thing that class does better than anybody. Three laurels to win in each.
import { V, clamp, esc } from './util.js';
import { CLASSES, EDGE, TOUR } from './data.js';
import { opt } from './save.js';
import { audio } from './audio.js';
import { Practice, DEF } from './practice.js';
import { R, btn } from './ui.js';
export const SECS = 60;
// foe: whom you face. mode: what he does. gap: seconds between his blows. t: points for one, two and three laurels
export const TRIALS = {
  murmillo: { n: 'The wall', foe: 'thraex', mode: 'swing', gap: .95, d: 'He never stops swinging. Take it on the shield, then smash straight through him.', w: ['1 for each blow on your shield', '3 for each shield breaker that lands', '2 lost each time he hits you'], t: [18, 34, 50] },
  thraex: { n: 'Not a scratch', foe: 'murmillo', mode: 'fight', d: 'A real fight against a man who hits back. Cut him, and be gone before he answers.', w: ['1 for each cut', '3 for each deep cut', '2 lost each time he hits you'], t: [10, 20, 32] },
  hoplomachus: { n: 'Arm\'s length', foe: 'secutor', mode: 'swing', gap: 1.5, d: 'He wants to get inside the spear. Keep stepping back, and only the point counts.', w: ['1 for a hit from the far end of the spear', '4 for each skewer that lands'], t: [8, 18, 28] },
  secutor: { n: 'The chase', foe: 'retiarius', mode: 'flee', d: 'He has no wish to fight you. Run him down before your breath runs out.', w: ['1 for each hit', '4 for each hunter\'s blow'], t: [14, 28, 45] },
  retiarius: { n: 'The fisherman', foe: 'secutor', mode: 'swing', gap: 1.4, d: 'He was trained to catch you. Slip away at the last moment, net him, stab.', w: ['1 for each last-moment dodge', '2 for each catch in the net', '3 for each killing stab'], t: [15, 32, 52] },
  dimachaerus: { n: 'The storm', foe: 'provocator', mode: 'swing', gap: 1.8, d: 'Cut and keep cutting. A frenzy counts double, and it ends when he hits you.', w: ['1 for each cut', '2 for each cut in a frenzy'], t: [35, 65, 95] },
  provocator: { n: 'Payback', foe: 'dimachaerus', mode: 'swing', gap: 1.15, d: 'He swings, you parry, he regrets it. Nothing else counts.', w: ['1 for each parry', '3 for each payback that lands'], t: [8, 20, 32] },
  scissor: { n: 'Strip him', foe: 'murmillo', mode: 'guard', d: 'He hides behind his shield, and somebody keeps handing him a new one.', w: ['1 each time you hook him', '4 for each shield you tear off'], t: [16, 32, 50] },
};
// best scores belong to the player, not to one career
export const best = () => { const o = opt.tri; if (!o || typeof o !== 'object' || Array.isArray(o)) opt.tri = {}; return opt.tri; };
export const marks = (c, n = best()[c]) => TRIALS[c].t.filter(x => (+n || 0) >= x).length;
export const total = () => Object.keys(TRIALS).reduce((s, c) => s + marks(c), 0);
export const laurels = (n, c = '') => `<span class="lrl ${c}" role="img" aria-label="${n} of 3 laurels">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const PAY = [15, 25, 40];
export const prizes = (S, c) => { const had = +(S.tri ||= {})[c] || 0; return PAY.map((p, i) => ({ i, c: p, pt: i === 2, had: i < had })); };
export function list(cls, S) { const n = total(); return `<div class="veil"></div><section class="sheet cups"><header>${R('Trials')}${btn('Back', 'close', '', 'q')}</header><p class="lead">One minute and one thing to do: what your class does better than anybody else. ${n ? `You hold ${n} of 24 laurels.` : 'Three laurels to win in each.'}</p><div class="cl">${Object.entries(TRIALS).map(([c, q]) => { const b = +best()[c] || 0, m = marks(c); return `<button data-a="tgo" data-v="${c}" ${c === cls ? 'data-f' : ''}><b>${esc(q.n)}</b>${laurels(m)}<p><strong>${CLASSES[c].name}.</strong> ${esc(q.d)}</p><em>${b ? `Best: ${b}. ${m < 3 ? `${q.t[m]} for the ${['first', 'second', 'third'][m]} laurel` : 'All three laurels'}` : `${q.t[0]} points for the first laurel`}</em></button>`; }).join('')}</div>${S?.name && !S.dead && !S.draft ? '<p class="note">In your career, the first and second laurel in each trial pay coins. The third is worth a training point.</p>' : ''}</section>`; }
export const spec = c => ({ mode: 'trial', trial: c, city: TOUR[0], foe: { name: 'Volunteer', cls: TRIALS[c].foe, w: 0, l: 0, title: '' }, cls: c, diff: 1, lvl: 5, k: 0 });
export class Trial extends Practice {
  constructor(M, c, el, L) { super(M, { ...DEF, cls: c, foe: TRIALS[c].foe, lvl: TRIALS[c].mode === 'fight' ? 4 : TRIALS[c].mode === 'guard' ? 1 : 2, moves: 1, fhp: 2 }, el); this.c = c; this.q = TRIALS[c]; this.gap = this.q.gap || 1.7; if (this.q.mode === 'flee') this.mode = 'flee'; this.left = SECS; this.n = 0; this.got = 0; this.said = 0; this.top = 0; this.trial = 1; this.a = 0; this.ran = 1; this.f.wind = this.q.mode === 'swing' ? .8 : this.f.wind; M.parryWin = .28; M.assist = false; this.draw(); }
  paint() { } // the practice line is not wanted here
  add(n, why) { if (this.over || !n) return; this.got = Math.max(0, this.got + n); this.top = Math.max(this.top, this.got); const m = marks(this.c, this.got); if (m > this.said) { this.said = m; this.M.on('laurel', m); audio.crowd('cheer', .5 + m * .2); } this.why = why; this.whyT = 1.1; this.draw(); }
  ev(t, a) {
    if (this.over || this.M.phase !== 'fight') return; const { p, f, c } = this, me = a[0] === p, by = a[1]?.from === p, pow = by && p.edgeOn === c && !this.M.bru;
    if (t === 'hit') {
      if (me) { if (c === 'thraex' || c === 'murmillo') this.add(-2, 'He hit you'); else if (c === 'dimachaerus') p.frenzy = 0; return; } if (!by) return;
      if (c === 'thraex') this.add(pow ? 3 : 1, pow ? 'Deep cut' : ''); else if (c === 'murmillo') this.add(pow ? 3 : 0, 'Shield breaker'); else if (c === 'hoplomachus') this.add(pow ? 4 : p.dist() > p.cls.range * .86 ? 1 : 0, pow ? 'Skewer' : 'From the far end'); else if (c === 'secutor') this.add(pow ? 4 : 1, pow ? 'Hunter\'s blow' : ''); else if (c === 'retiarius') this.add(pow ? 3 : 0, 'Killing stab'); else if (c === 'dimachaerus') this.add(p.frenzy > 0 ? 2 : 1, p.frenzy > 0 ? 'Frenzy' : ''); else if (c === 'provocator') this.add(pow ? 3 : 0, 'Payback');
    } else if (t === 'block' && me && c === 'murmillo') this.add(1, ''); else if (t === 'parry' && me) this.add(c === 'provocator' || c === 'murmillo' ? 1 : 0, c === 'provocator' ? 'Parried' : ''); else if (t === 'perfect' && me && c === 'retiarius') this.add(1, 'Slipped'); else if (t === 'netted' && c === 'retiarius' && a[0] === f) this.add(2, 'Caught'); else if (t === 'hooked' && c === 'scissor' && a[0] === f) this.add(1, 'Hooked'); else if (t === 'shieldoff' && c === 'scissor' && a[0] === f) { this.add(4, 'Torn off'); for (const L of f.lostG) L.t = 1.3; }
  }
  draw() { if (!this.el) return; const m = this.said, nx = this.q.t[m], s = Math.ceil(this.left); this.el.innerHTML = `<b>${this.got}</b>${laurels(m)}<span class="${s <= 10 ? 'hot' : ''}">${s}</span><p>${this.whyT > 0 && this.why ? esc(this.why) : nx ? `${nx} for the ${['first', 'second', 'third'][m]} laurel` : 'All three laurels'}</p>`; this.s0 = s; }
  give(m, all) { super.give(m, all); if (this.c === 'scissor' && m === this.f && m.gear.shield && m.shieldHp < 40) m.shieldHp = 40; }
  rest() { for (const m of [this.p, this.f]) { m.move.set(0, 0, 0); m.blockHeld = m.sprint = m.heavyHeld = false; m.buf = null; m.inv = 1; } } // time is up: both men lower their hands and stay that way
  update(dt) {
    if (this.over) { this.over += dt; this.rest();  if (this.over > 1.5 && !this.out) { this.out = 1; this.M.done({ result: 'trial', got: this.got }); } return; }
    super.update(dt); if (this.M.phase !== 'fight') return; this.left -= dt; if (this.whyT > 0 && (this.whyT -= dt) <= 0 || Math.ceil(this.left) !== this.s0) { if (this.left <= 5 && this.left > 0 && Math.ceil(this.left) !== this.s0) this.M.sfx('wood', this.p.pos, .5); this.draw(); }
    if (this.left <= 0) { this.over = .001; this.left = 0; this.got = this.top; /* the highest count is the one that stands: a laurel, once called out, is his */  this.draw(); this.f.brain = null; this.rest(); this.M.on('say', 'Time!', 1.6); audio.crowd('cheer', .6); return; }
    if (this.mode === 'flee') this.flee(dt); if (this.mode === 'swing') { const k = 1 - this.left / SECS; this.gap = this.q.gap * (1 - .6 * k); this.f.wind = .82 - .24 * k; this.f.trade = this.f.state === 'attack' ? 1 : 0; } // he swings faster as the minute runs out, and a quick cut does not stop his arm
  }
  // he runs, along the wall when there is nowhere else to go, and now and then stops to catch his breath
  flee(dt) { const { p, f, M } = this; f.move.set(0, 0, 0); f.sprint = false; if (f.state !== 'free') return; const d = V(f.pos.x - p.pos.x, 0, f.pos.z - p.pos.z), D = d.length(); d.normalize(); this.a -= dt; if (this.a <= 0) { this.ran ^= 1; this.a = this.ran ? 2.6 : 1.1; this.sd = Math.random() < .5 ? 1 : -1; } const e = Math.hypot(f.pos.x / M.bounds[0], f.pos.z / M.bounds[1]), u = clamp((e - .45) * 2.4, 0, 1.5), s = V(d.z, 0, -d.x).multiplyScalar(this.sd || 1), c = V(-f.pos.x, 0, -f.pos.z).normalize(); if (s.dot(c) < 0) { s.negate(); this.sd = -(this.sd || 1); } if (!this.ran || D > 5.5) { if (D < 1.8 && Math.random() < dt * 1.1) f.cmd('evade', d.clone()); return; } f.move.copy(d).addScaledVector(s, .35 + u).addScaledVector(c, u * .7).normalize().multiplyScalar(D < 3.2 ? 1 : .7); f.sprint = D < 2.6; }
}
export function over(c, got, S) { // the sheet afterwards, and what it is worth
  const q = TRIALS[c], was = +best()[c] || 0, m = marks(c, got), rows = []; if (got > was) best()[c] = got; if (S?.name && !S.dead && !S.draft && m > 0) { const P = prizes(S, c).filter(x => x.i < m && !x.had), coin = P.reduce((s, x) => s + x.c, 0); if (coin) { S.coin += coin; rows.push(['Coins', `+${coin}`, P.length > 1 ? 'For the laurels you won' : 'For the laurel you won']); } if (P.some(x => x.pt)) { S.pts++; rows.push(['Training point', '+1', 'For the third laurel']); } S.tri[c] = Math.max(+S.tri[c] || 0, m); }
  const nx = q.t[m], ttl = ['No laurel yet', 'One laurel', 'Two laurels', 'Three laurels'][m]; return `<div class="veil"></div><section class="sheet">${R(ttl)}<div class="tov"><b>${got}</b>${laurels(m, 'big')}</div><p class="lead">${esc(q.n)}. ${got > was ? was ? `Your best so far. It was ${was}.` : 'That is the number to beat.' : was ? `Your best is ${was}.` : 'Nothing counted this time.'} ${nx ? `${nx - got} more and the ${['first', 'second', 'third'][m]} laurel is yours.` : 'There is nothing left to prove here.'}</p><p class="note">${q.w.map(esc).join('. ')}.</p>${rows.length ? `<div class="led">${rows.map(([a, b, y]) => `<span>${a}</span><b>${b}</b><em>${y}</em>`).join('')}</div>` : ''}<div class="acts">${btn('Again', 'again', '', '', 'data-f')}${btn('Another trial', 'trials', '', 'q')}${btn(S?.name && !S.dead && !S.draft ? 'School' : 'Main menu', S?.name && !S.dead && !S.draft ? 'ludus' : 'title', 'home', 'q')}</div></section>`;
}
export const cover = c => [TRIALS[c].n, TRIALS[c].d, `${CLASSES[c].name}. ${EDGE[c].n}: ${EDGE[c].how.replace(/^./, x => x.toLowerCase())}`];
