// Opponents that read distance, stamina and habits. Difficulty changes how fast and how well they answer, never their damage alone.
import { V, clamp, lerp, rand, wrapPi, pick } from './util.js';
import { MOVES } from './moves.js';
export class Brain {
  constructor(me, o = {}) { this.me = me; this.sk = clamp(o.skill ?? .3); this.ag = o.aggr ?? rand(.4, .75); this.t = 0; this.next = rand(.8, 1.6); this.side = pick([-1, 1]); this.sideT = 0; this.react = null; this.plan = null; this.seen = {}; this.cool = 0; this.rest = 0; this.was = ''; }
  update(dt) {
    const m = this.me, f = m.foe, k = this.sk; this.t += dt; m.move.set(0, 0, 0); m.heavyHeld = false; if (!f || !f.alive || !m.alive) { m.blockHeld = false; m.sprint = false; return; }
    const D = m.dist(), to = V(f.pos.x - m.pos.x, 0, f.pos.z - m.pos.z).normalize(), sd = V(to.z, 0, -to.x), R = m.cls.range, tired = m.st < 24;
    if (m.state === 'netted') { m.mash = Math.min(1, (m.mash || 0) + dt * (2 + k * 3)); return; }
    // ---- defence: notice an incoming strike once, after a human delay
    const inc = f.state === 'attack' && f.mv.hit.length && f.P.t < f.mv.hit[0][0] + .05, key = f.mv; if (inc && this.swing !== f.P.keys && D < f.cls.range + 1.1 + (f.mv.root[0]?.[2] || 0) * .5) {
      this.swing = f.P.keys; const nm = f.mv.name; this.seen[nm] = (this.seen[nm] || 0) + 1; const habit = Math.min(.25, this.seen[nm] * .02), h = f.mv.hit[0], heavy = h[4]?.heavy, lead = (h[0] - f.P.t) / f.rate; let p = lerp(.26, .80, k) + habit; if (tired) p *= .55; if (m.state !== 'free') p *= .6; const delay = lerp(.24, .08, k) * rand(.7, 1.3); if (Math.random() < p) { const u = Math.random(); let a = 'block'; const noShield = !m.gear.shield; if (h[4]?.hook || heavy || noShield) a = u < lerp(.35, .7, k) + (noShield ? .2 : 0) ? 'evade' : 'block'; if (u > 1 - k * .22 && lead > .12) a = 'parry'; this.react = { a, t: a === 'parry' ? Math.max(.02, lead - .05) : Math.min(delay, Math.max(.02, lead - (a === 'evade' ? .07 : .10))), hold: rand(.35, .75) }; } }
    if (f.net && f.net.state === 'fly' && !this.dodgedNet) { this.dodgedNet = true; if (Math.random() < lerp(.2, .72, k)) this.react = { a: 'evade', t: .06, side: 1 }; } if (f.net && f.net.state !== 'fly') this.dodgedNet = false;
    // after his own string, or after taking a couple of blows, he gives ground before coming again
    if (this.was !== m.state) { if (this.was === 'attack' && m.state === 'free') { this.rest = rand(.45, 1.0) * lerp(1.35, .7, k); this.next = Math.max(this.next, this.rest * rand(.8, 1.3)); } if ((this.was === 'hit' || this.was === 'stagger') && m.state === 'free' && m.combo >= 2) { this.rest = rand(.4, .8); const u = Math.random(); if (u < lerp(.25, .6, k)) this.guard = rand(.4, .8); else if (u < lerp(.4, .85, k)) m.cmd('evade', V().addScaledVector(to, -1).addScaledVector(sd, this.side * .5).normalize()); } this.was = m.state; } this.rest = Math.max(0, this.rest - dt);
    m.blockHeld = false; if (this.guard > 0) { this.guard -= dt; m.blockHeld = true; }
    if (this.react) { this.react.t -= dt; if (this.react.t <= 0) { const r = this.react; this.react = null; if (r.a === 'evade') { const back = Math.random() < .4 && !r.side; const dir = V().addScaledVector(sd, back ? this.side * .35 : this.side).addScaledVector(to, back ? -1 : -.15); m.cmd('evade', dir.normalize()); this.next = Math.min(this.next, rand(.1, .35)); } else { m.blockHeld = true; m.meant = r.a === 'parry'; if (m.meant) m.blockT = 0; this.guard = r.a === 'parry' ? .22 : r.hold; this.next = Math.min(Math.max(this.next, .25), .6 + rand(.4)); } } }
    if (m.state === 'attack') { // keep the string going while it is landing
      if (!m.buf && this.chain > 0 && m.P.t > m.mv.next - .12) { this.chain--; if (f.state !== 'evade' || Math.random() < .3) m.cmd(this.chain === 0 && Math.random() < .35 ? 'heavy' : 'light'); } m.heavyHeld = m.mv?.charge && this.hold > 0; this.hold -= dt; return; }
    if (m.state !== 'free') return;
    // ---- openings
    this.next -= dt; const open = f.state === 'stagger' || f.state === 'netted' || (f.state === 'attack' && f.P.t > (f.mv.hit.at(-1)?.[1] ?? .4)) || f.state === 'taunt' || (f.state === 'hit' && this.chain > 0); if (open && this.openRef !== f.t0ref(f)) { this.openRef = f.t0ref(f); if (Math.random() < lerp(.45, .97, k)) this.next = Math.min(this.next, rand(.02, .16)); }
    const down = f.state === 'down' || f.state === 'getup'; if (down) this.next = Math.max(this.next, .5);
    // ---- footwork
    this.sideT -= dt; if (this.sideT <= 0) { this.sideT = rand(.9, 2.6); if (Math.random() < .5) this.side *= -1; this.want = R * rand(1.35, 1.9) + .25 + (tired ? 1.4 : 0) + (m.cls.net ? .7 : 0) + (down ? .6 : 0); this.push = Math.random() < this.ag; }
    const want = this.rest > 0 ? R * 1.7 + .6 : this.next < .45 ? R * .95 : (this.want || R * 1.4), e = D - want; let fw = clamp(e * 1.6, -1, 1), s = this.side * (Math.abs(e) < 1.2 ? .75 : .25); const B = m.w.bounds; if (B && Math.hypot(m.pos.x / B[0], m.pos.z / B[1]) > .86) { const tc = V(-m.pos.x, 0, -m.pos.z).normalize(); s = Math.sign(tc.dot(sd)) || 1; if (e < 0) fw = -.15; }
    m.move.addScaledVector(to, fw).addScaledVector(sd, s); if (m.move.length() > 1) m.move.normalize(); m.sprint = D > 4.6 && m.st > 45;
    if (tired && D < R * 1.4 && Math.random() < dt * 1.2) this.guard = .5;
    if (this.next <= 0) this.strike(D, R, open, f, k, down, to, sd);
  }
  strike(D, R, open, f, k, down, to, sd) {
    const m = this.me; this.next = rand(.6, 1.7) * lerp(1.5, .66, k) / lerp(.8, 1.25, this.ag); if (down) return; if (m.st < 16) { this.next = .8; return; }
    if (D > R + 3.2) { if (Math.random() < .12 + (m.sk.has('show') ? .1 : 0)) m.cmd('taunt'); return; } const u = Math.random(), guard = f.blocking;
    if (m.favor >= 100 && D < R + .7 && (open || u < .5) && m.sk.has('sig' + m.clsId)) return m.cmd('sig');
    if (m.cls.net && m.cd.skill <= 0 && D > 1.7 && D < 4.4 && f.state !== 'evade' && u < .6) return m.cmd('skill');
    if (m.cd.special <= 0 && m.sk.has('special' + m.clsId) && u < .18 + k * .22) { const r = MOVES[m.cls.special].root.reduce((a, x) => a + x[2], 0); if (D < R + r * .7 && (!MOVES[m.cls.special].run || D > 1.6)) return m.cmd('special'); }
    if (D > R + .95) { this.next = .12; if (D < R + 2.2 && u < .16 * this.ag) m.cmd('evade', to); return; }
    if (guard && m.cd.skill <= 0 && !m.cls.net && u < .55 && m.cls.skill !== 'counter') return m.cmd('skill'); if (m.cls.skill === 'counter' && m.cd.skill <= 0 && u < .22 && !open) return m.cmd('skill'); if (!guard && !m.cls.net && m.cls.skill !== 'counter' && m.cd.skill <= 0 && u > .9) return m.cmd('skill');
    if ((guard && u < .5) || (open && u < .35) || u < .13) { this.hold = rand(0, .5) * (open ? 0 : 1); return m.cmd('heavy'); }
    this.chain = Math.floor(rand(0, 1.6 + k * 1.6 + (open ? 1 : 0))); m.cmd('light');
  }
}
