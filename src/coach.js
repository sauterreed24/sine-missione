// The practice bout: one lesson at a time against a trainer who only does what the lesson needs.
import { V, clamp, lerp } from './util.js';
import { key } from './hud.js';
export const LESSONS = [
  { id: 'move', t: 'Move', d: L => `Walk around him with ${L.kind === 'key' ? ['W', 'A', 'S', 'D'].map(key).join('') : key(L.move)}. You always face your opponent.`, n: 3, mode: 'idle', tick: (c, dt) => (c.p.vel.length() > .8 ? dt * 1.6 : 0) },
  { id: 'light', t: 'Quick attack', d: L => `Tap ${key(L.light)} to strike. Hold it to keep a combo going.`, n: 5, mode: 'idle', ev: 'hit', ok: a => !a[0].player },
  { id: 'heavy', t: 'Heavy attack', d: L => `He is hiding behind his shield. ${key(L.heavy)} is slower but wears a guard down fast.`, n: 2, mode: 'guard', ev: ['block', 'broken', 'hit'], ok: a => !a[0].player && (a[1]?.heavy || a[1]?.player) },
  { id: 'aim', t: 'Aimed heavy attacks', d: L => `Add a direction to ${key(L.heavy)}. Toward him from a distance <b>leaps in</b>, away <b>steps back and stabs</b>, sideways <b>sweeps</b>. Try two.`, n: 2, mode: 'idle', ev: 'attack', ok: (a, p) => a[0].player && !!a[1].dir },
  { id: 'block', t: 'Guard', d: L => `A <b class="gold">gold ring</b> means a blow is coming. Hold ${key(L.block)} to take it on your guard.`, n: 2, mode: 'swing', ev: ['block', 'parry'], ok: a => a[0].player },
  { id: 'parry', t: 'Parry', d: L => `Now tap ${key(L.block)} just <b class="gold">as the ring closes</b> on the key. He will reel back.`, n: 2, mode: 'swing', ev: 'parry', ok: a => a[0].player, slow: 1 },
  { id: 'counter', t: 'Counter', d: L => `Parry him again, then hit ${key(L.heavy)} while he reels. It knocks him flat.`, n: 1, mode: 'swing', ev: 'hit', ok: a => !a[0].player && a[1].counter, slow: 1 },
  { id: 'dodge', t: 'Dodge', d: L => `A <b class="red">red ring</b> goes through any guard. Press ${key(L.evade)} to dodge, with a direction if you like.`, n: 2, mode: 'red', slow: 1 },
  { id: 'skill', t: 'Class skill', d: (L, p) => `${key(L.skill)} uses your class skill: <b>${p.cls.skillEn.toLowerCase()}</b>. ${p.cls.skillTip}`, n: 1, mode: 'idle', ev: 'attack', ok: (a, p) => a[0].player && a[1].name === p.cls.skill },
  { id: 'sig', t: 'Finisher', d: L => `Fighting well fills the <b>crowd bar</b>. It is full now: press ${key(L.sig)}.`, n: 1, mode: 'idle', ev: 'sig', ok: a => a[0].player, start: c => { c.p.favor = 100; c.p.sk.add('sig' + c.p.clsId); } },
];
export class Coach { // stands in for the opponent's brain
  constructor(M, hud, onDone) { this.M = M; this.p = M.p; this.f = M.f; this.hud = hud; this.i = -1; this.onDone = onDone; this.t = 0; this.wait = 1.0; this.next = 1.2; for (const m of [M.p, M.f]) m.immortal = true; M.f.wind = 1.15; M.parryWin = Math.max(M.parryWin, .32); this.L0 = null; }
  get L() { return { ...this.hud.L, kind: this.hud.o.inp.kind }; }
  begin(i) { this.i = i; this.c = 0; this.ok = false; const s = this.s = LESSONS[i]; this.next = 1.4; this.f.tutor = s && (s.mode === 'swing' || s.mode === 'red'); this.hud.openT = 0; const M = this.M; if (i && s && [this.p, this.f].some(m => Math.hypot(m.pos.x / M.bounds[0], m.pos.z / M.bounds[1]) > .55)) this.recentre = true; s?.start?.(this); this.paint(); }
  paint() { const s = this.s, e = this.hud.e.coach; if (!s) { e.hidden = true; return; } e.hidden = false; e.classList.toggle('ok', this.ok); e.innerHTML = `<div class="st">${LESSONS.map((x, j) => `<i class="${j < this.i || (j === this.i && this.ok) ? 'd' : j === this.i ? 'c' : ''}"></i>`).join('')}</div><h3>${this.ok ? 'Good!' : s.t}</h3><p>${s.d(this.L, this.p)}</p><div class="dots">${Array.from({ length: s.n }, (_, k) => `<i class="${k < Math.floor(this.c + .001) ? 'on' : ''}"></i>`).join('')}</div>`; this.pk = Math.floor(this.c); this.pkind = this.hud.o.inp.kind; }
  ev(t, a) { const s = this.s; if (!s || this.ok || !s.ev || ![].concat(s.ev).includes(t) || !s.ok(a, this.p)) return; if (t === 'attack' || this.lastT !== this.M.time) this.add(1); this.lastT = this.M.time; }
  add(n) { this.c = Math.min(this.s.n, this.c + n); if (this.c >= this.s.n - .001) { this.ok = true; this.wait = 1.15; this.M.sfx('coin', this.p.pos, .8); this.paint(); } else if (Math.floor(this.c) !== this.pk) this.paint(); }
  update(dt) {
    const { p, f, M } = this, s = this.s; this.t += dt; f.move.set(0, 0, 0); f.blockHeld = false; f.heavyHeld = false; f.sprint = false; for (const m of [p, f]) m.hp = Math.min(m.maxHp, m.hp + dt * m.maxHp * .08); f.st = Math.max(f.st, 60); p.st = Math.max(p.st, 25); if (f.gear.shield) f.shieldHp = 200; f.helmHp = Math.max(f.helmHp, 40); if (s?.id === 'sig' && !this.ok && p.state !== 'attack') p.favor = 100;
    if (s && this.pkind !== this.hud.o.inp.kind) this.paint();
    if (this.recentre && p.state === 'free' && f.state === 'free' && !p.fig.ragdoll && !f.fig.ragdoll) { this.recentre = false; p.place(-1.7, 0, Math.PI / 2); f.place(1.7, 0, -Math.PI / 2); M.camSnap = true; }
    if (this.i < 0 || this.ok) { if ((this.wait -= dt) <= 0) { if (this.i + 1 >= LESSONS.length) { if (!this.end) { this.end = true; this.s = null; this.paint(); this.onDone(); } return; } this.begin(this.i + 1); } if (this.i < 0) return; }
    if (s?.tick && !this.ok) { const k = s.tick(this, dt); if (k) this.add(k); }
    if (s?.mode === 'red') { if (f.state === 'attack' && f.mv?.red) { if (!this.rd) this.rd = { tk: p.stats.taken, ev: false }; if (p.state === 'evade' || p.inv > 0) this.rd.ev = true; } else if (this.rd) { const r = this.rd; this.rd = null; if (r.ev && p.stats.taken === r.tk && !this.ok) this.add(1); } }
    const D = f.dist(), to = V(p.pos.x - f.pos.x, 0, p.pos.z - f.pos.z).normalize(), R = f.cls.range; let want = s?.mode === 'idle' || s?.mode === 'guard' ? R * 1.25 : s?.mode === 'red' ? 2.4 : R * 1.15; const far = Math.hypot(f.pos.x / M.bounds[0], f.pos.z / M.bounds[1]) > .85; if (f.state === 'free') { const e = D - want; if (Math.abs(e) > .25 && !(e < 0 && (far || s?.mode === 'idle' || s?.mode === 'guard'))) f.move.copy(to).multiplyScalar(clamp(e * 1.2, -.8, .9)); }
    if (this.ok || !s) return; if (s.mode === 'guard' && f.state === 'free') f.blockHeld = true; if ((s.mode === 'swing' || s.mode === 'red') && f.state === 'free' && p.state !== 'down' && p.state !== 'getup' && p.state !== 'stagger') { this.next -= dt; if (this.next <= 0 && D < want + .9) { this.next = 1.5; f.ct = 9; f.cd.special = 0; f.sk.add('special' + f.clsId); f.cmd(s.mode === 'red' ? 'special' : 'light'); f.ci = 0; } }
  }
}
