// Opponents that read distance, stamina and habits. Difficulty changes how fast and how well they answer, never their damage alone.
import { V, clamp, lerp, rand, wrapPi, pick } from './util.js';
import { MOVES } from './moves.js';
// How a man likes to fight. ag: eagerness, far: how much room he keeps, gd: guarding, ev: dodging, hv: heavy blows, ch: length of his strings, tn: taunting, ft: feints.
export const ARCH = {
  steady: { n: 'All-rounder', t: 'No bad habits. Wait for his ring, then answer.', ag: .55, far: 1, gd: 1, ev: 1, hv: 1, ch: 1, tn: 1, ft: .6 },
  bull: { n: 'Charger', t: 'Comes straight at you with huge swings. Dodge sideways and hit his back.', ag: .95, far: .8, gd: .55, ev: .4, hv: 2.1, ch: .7, tn: .6, ft: .2 },
  wall: { n: 'Shield wall', t: 'Hides and waits. Break him with heavy attacks or your skill.', ag: .32, far: .95, gd: 1.9, ev: .3, hv: .9, ch: .7, tn: .5, ft: .5 },
  dancer: { n: 'Dancer', t: 'In and out, never still. Pin him against the wall.', ag: .6, far: 1.35, gd: .6, ev: 2, hv: .7, ch: 1, tn: 1.2, ft: 1 },
  flurry: { n: 'Flurry', t: 'Long strings of quick cuts. Guard them, then hit back when he stops.', ag: .8, far: .9, gd: .6, ev: 1, hv: .5, ch: 2.2, tn: .8, ft: .4 },
  fox: { n: 'Trickster', t: 'Fakes his swings. Do not guard too early: watch the ring close.', ag: .55, far: 1.1, gd: 1.1, ev: 1.3, hv: 1, ch: .9, tn: 1, ft: 3.2 },
  showman: { n: 'Showman', t: 'Plays to the crowd. Punish him when he poses.', ag: .5, far: 1.15, gd: .9, ev: 1.1, hv: 1.5, ch: 1, tn: 5, ft: 1 },
};
export class Brain {
  constructor(me, o = {}) { this.me = me; this.sk = clamp(o.skill ?? .3); const A = this.A = ARCH[o.arch] || ARCH.steady; this.ag = clamp((o.aggr ?? rand(.4, .75)) * .45 + A.ag * .6, .2, 1.1); this.t = 0; this.next = rand(.8, 1.6); this.side = pick([-1, 1]); this.sideT = 0; this.react = null; this.plan = null; this.seen = {}; this.cool = 0; this.rest = 0; this.was = ''; }
  update(dt) {
    const m = this.me, f = m.foe; let k = this.sk; this.t += dt; m.move.set(0, 0, 0); m.heavyHeld = false; if (!f || !f.alive || !m.alive) { m.blockHeld = false; m.sprint = false; return; }
    const D = m.dist(), to = V(f.pos.x - m.pos.x, 0, f.pos.z - m.pos.z).normalize(), sd = V(to.z, 0, -to.x), R = m.armed ? m.cls.range : .95, tired = m.st < 24, A = this.A, turn = m.w.mayStrike?.(m) ?? true; if (m.raged && !this.hot) { this.hot = true; this.ag = Math.min(1.2, this.ag + .35); this.sk = k = Math.min(1, k + .1); }
    if (m.trick?.drive(dt)) { this.react = null; this.guard = 0; this.was = m.state; return; }
    if (m.state === 'netted') { m.mash = Math.min(1, (m.mash || 0) + dt * (2 + k * 3)); return; }
    // ---- defence: notice an incoming strike once, after a human delay
    if (f.beast ? this.beastly(f, dt, D, k) : 0) { /* noticed */ }
    const inc = !f.beast && f.foe === m && f.state === 'attack' && f.mv.hit.length && f.P.t < f.mv.hit[0][0] + .05, key = f.mv; if (inc && this.swing !== f.P.keys && D < f.cls.range + 1.1 + (f.mv.root[0]?.[2] || 0) * .5) {
      this.swing = f.P.keys; const nm = f.mv.name; this.seen[nm] = (this.seen[nm] || 0) + 1; const habit = Math.min(.45, this.seen[nm] * .06), h = f.mv.hit[0], heavy = h[4]?.heavy, lead = (h[0] - f.P.t) / f.rate; let p = (lerp(.26, .80, k) + habit) * lerp(1, Math.max(A.gd, A.ev), .35); if (tired) p *= .55; if (m.state !== 'free') p *= .6; const delay = lerp(.24, .08, k) * rand(.7, 1.3); if (Math.random() < p) { const u = Math.random(); let a = 'block'; const noShield = !m.gear.shield; if (h[4]?.hook || heavy || noShield) a = u < (lerp(.35, .7, k) + (noShield ? .2 : 0)) * lerp(1, A.ev / Math.max(.5, A.gd), .4) ? 'evade' : 'block'; else if (Math.random() < .16 * (A.ev - 1)) a = 'evade'; if (u > 1 - k * .22 && lead > .12) a = 'parry'; this.react = { a, t: a === 'parry' ? Math.max(.02, lead - .05) : Math.min(delay, Math.max(.02, lead - (a === 'evade' ? .07 : .10))), hold: rand(.35, .75) }; } }
    if (f.net && f.net.state === 'fly' && !this.dodgedNet) { this.dodgedNet = true; if (Math.random() < lerp(.2, .72, k)) this.react = { a: 'evade', t: .06, side: 1 }; } if (f.net && f.net.state !== 'fly') this.dodgedNet = false;
    // after his own string, or after taking a couple of blows, he gives ground before coming again
    if (this.was !== m.state) { if (this.was === 'attack' && m.state === 'free') { this.rest = rand(.45, 1.0) * lerp(1.38, .5, k); this.next = Math.max(this.next, this.rest * rand(.8, 1.3)); } if ((this.was === 'hit' || this.was === 'stagger') && m.state === 'free' && m.combo >= 2) { this.rest = rand(.4, .8); const u = Math.random(); if (u < lerp(.25, .6, k) * A.gd) this.guard = rand(.4, .8); else if (u < lerp(.4, .85, k)) m.cmd('evade', V().addScaledVector(to, -1).addScaledVector(sd, this.side * .5).normalize()); if (Math.random() < (k - .35) * 1.3) { this.rest = 0; this.guard = Math.min(this.guard || 0, .3); this.next = rand(.12, .4); } } this.was = m.state; } this.rest = Math.max(0, this.rest - dt); // a good man answers a beating at once
    m.blockHeld = false; if (this.guard > 0) { this.guard -= dt; m.blockHeld = true; }
    if (this.react) { this.react.t -= dt; if (this.react.t <= 0) { const r = this.react; this.react = null; if (r.a === 'evade') { const back = Math.random() < .4 && !r.side; const dir = V().addScaledVector(sd, back ? this.side * .35 : this.side).addScaledVector(to, back ? -1 : -.15); m.cmd('evade', dir.normalize()); this.next = Math.min(this.next, rand(.1, .35)); } else { m.blockHeld = true; m.meant = r.a === 'parry'; if (m.meant) m.blockT = 0; this.guard = r.a === 'parry' ? .22 : r.hold; this.next = Math.min(Math.max(this.next, .25), .6 + rand(.4)); } } }
    if (m.state === 'attack') { // keep the string going while it is landing
      if (!m.buf && this.chain > 0 && m.P.t > m.mv.next - .12) { this.chain--; if (f.state !== 'evade' || Math.random() < .3) m.cmd(this.chain === 0 && Math.random() < .35 ? 'heavy' : 'light'); } m.heavyHeld = m.mv?.charge && this.hold > 0; this.hold -= dt; return; }
    if (m.state !== 'free') return;
    // ---- openings
    this.next -= dt; const open = f.state === 'stagger' || f.state === 'netted' || (f.state === 'attack' && f.P.t > (f.mv.hit.at(-1)?.[1] ?? .4)) || f.state === 'taunt' || (f.state === 'hit' && this.chain > 0); if (open && this.openRef !== f.t0ref(f)) { this.openRef = f.t0ref(f); if (Math.random() < lerp(.45, .97, k)) this.next = Math.min(this.next, rand(.02, .16)); }
    const down = f.state === 'down' || f.state === 'getup'; if (down) { this.next = Math.max(this.next, .5); if (f.state === 'down' && !f.struck && !f.beast && m.armed && turn && this.mean !== f.t0ref(f)) { this.mean = f.t0ref(f); this.stab = k > .42 && Math.random() < k * .5; } if (this.stab && f.state === 'down' && !f.struck) { if (D < 1.9) { this.stab = false; m.cmd('heavy'); } else { m.move.copy(to); m.sprint = D > 3; return; } } } else this.stab = false;
    if (m.dropped && m.dropped.age > .4) { const g = V(m.dropped.p.x - m.pos.x, 0, m.dropped.p.z - m.pos.z), gl = g.length(); if (!open || D > 2.4) { m.move.copy(g.normalize()); m.sprint = gl > 1.6 && D > 1.7; if (D < 1.5 && Math.random() < dt * 1.4) m.cmd(Math.random() < .5 ? 'light' : 'evade', m.move.clone()); return; } }
    // ---- footwork
    this.sideT -= dt; if (this.sideT <= 0) { this.sideT = rand(.9, 2.6); if (Math.random() < .5) this.side *= -1; this.want = R * rand(1.35, 1.9) * A.far + .25 + (tired ? 1.4 : 0) + (m.cls.net ? .7 : 0) + (down ? .6 : 0); this.push = Math.random() < this.ag; }
    if (!turn) this.next = Math.max(this.next, .3); const want = !turn ? R + 1.7 + (this.want || 1) * .25 : this.rest > 0 ? R * 1.7 + .6 : this.next < .45 ? R * .95 : (this.want || R * 1.4), e = D - want; let fw = clamp(e * 1.6, -1, 1), s = this.side * (Math.abs(e) < 1.2 ? (turn ? .75 : .5) * (A.far > 1.2 ? 1.25 : 1) : .25); const B = m.w.bounds; if (B && Math.hypot(m.pos.x / B[0], m.pos.z / B[1]) > .86) { const tc = V(-m.pos.x, 0, -m.pos.z).normalize(); s = Math.sign(tc.dot(sd)) || 1; if (e < 0) fw = -.15; }
    m.move.addScaledVector(to, fw).addScaledVector(sd, s); if (m.move.length() > 1) m.move.normalize(); m.sprint = D > 4.6 && m.st > 45;
    if (tired && D < R * 1.4 && Math.random() < dt * 1.2) this.guard = .5; else if (A.gd > 1.4 && turn && D < R * 1.7 && this.next > .5 && Math.random() < dt * .9) this.guard = rand(.5, 1.1);
    if (this.next <= 0) this.strike(D, R, open, f, k, down, to, sd);
  }
  beastly(f, dt, D, k) { // men beside you mind the animal's rush
    if (f.state === 'attack' && f.foe === this.me && this.swing !== f.t0ref()) { const e = f.eta(); if (e < .5) { this.swing = f.t0ref(); if (Math.random() < lerp(.4, .85, k)) this.react = { a: f.mv.red || Math.random() < .5 ? 'evade' : 'block', t: Math.max(.02, e - .1), hold: .5 }; } } return 0; }
  freed() { this.rest = 0; this.react = null; this.guard = 0; this.chain = 0; this.next = Math.random() < lerp(.45, .85, this.sk) ? .05 : .5; }
  strike(D, R, open, f, k, down, to, sd) {
    const m = this.me; if (!down && k > .22 && !f.beast && D < 1.75 && m.st > 22 && !(f.grabT > 0) && !(this.gcd > this.t) && ['free'].includes(f.state) && Math.random() < (f.blocking ? .42 : .07) * (.6 + k)) { this.gcd = this.t + rand(5, 9); this.next = rand(.6, 1.2); if (m.attack('grab')) return; } this.next = rand(.6, 1.7) * lerp(1.5, .52, k) / lerp(.8, 1.25, this.ag); if (down) return; if (m.st < 16) { this.next = .8; return; }
    if ((D > R + 3.2 && Math.random() < .12 * this.A.tn) || (this.A.tn > 2 && D > R + 1 && Math.random() < .16)) { m.cmd('taunt'); return; } if (D > R + 3.4) return; const u = Math.random(), guard = f.blocking;
    if (m.favor >= 100 && D < R + .7 && (open || u < .5) && m.sk.has('sig' + m.clsId)) return m.cmd('sig');
    if (!m.armed) { if (D < 1.9) m.cmd(u < .3 ? 'heavy' : 'light'); return; }
    if (m.cls.net && m.cd.skill <= 0 && D > 1.7 && D < 4.4 && f.state !== 'evade' && u < .6) return m.cmd('skill');
    if (m.cd.special <= 0 && m.sk.has('special' + m.clsId) && u < .18 + k * .22) { const r = MOVES[m.cls.special].root.reduce((a, x) => a + x[2], 0); if (D < R + r * .7 && (!MOVES[m.cls.special].run || D > 1.6)) return m.cmd('special'); }
    const hv = this.A.hv; if (D > R + .7 && D < R + 2.5 && u < (.10 + k * .16) * hv && !m.cd.leap) { m.cd.leap = rand(4, 7) / hv; return m.cmd('heavy', to); } if (D < R + .3 && !m.cd.leap && k > .25 && u > 1 - .10 * hv) { m.cd.leap = rand(4, 7); return m.cmd('heavy', Math.random() < .5 || guard ? sd.clone().multiplyScalar(this.side) : to.clone().negate()); }
    if (D > R + .95) { this.next = .12; if (D < R + 2.2 && u < .16 * this.ag) m.cmd('evade', to); return; }
    if (guard && m.cd.skill <= 0 && !m.cls.net && u < .55 && m.cls.skill !== 'counter') return m.cmd('skill'); if (m.cls.skill === 'counter' && m.cd.skill <= 0 && u < .22 && !open) return m.cmd('skill'); if (!guard && !m.cls.net && m.cls.skill !== 'counter' && m.cd.skill <= 0 && u > .9) return m.cmd('skill');
    if ((guard && u < .5) || (open && u < .35) || u < .13 * hv) { this.hold = rand(0, .5) * (open ? 0 : 1); if (!open && k > .3 && Math.random() < .10 * this.A.ft) { m.feintNext = true; this.next = rand(.12, .3); } return m.cmd('heavy'); } if (!open && k > .3 && Math.random() < .07 * this.A.ft) { m.feintNext = true; this.next = rand(.12, .3); }
    this.chain = Math.floor(rand(0, (1.6 + k * 1.6) * this.A.ch + (open ? 1 : 0))); m.cmd('light');
  }
}
