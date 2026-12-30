// Training bouts with wooden weapons in the school's own little ring: a clean touch counts one, a heavy one or a throw counts two. Nobody bleeds.
import { V } from './util.js';
import { engine } from './engine.js';
import { audio } from './audio.js';
import { TOUR } from './data.js';
import { SKIES } from './arena.js';
export const RING = { ...TOUR[0], id: 'ludus', name: 'The school', a: 10.5, b: 8.6, rows: 3, mat: 'timber', wall: 'paint', sky: 'ludus', crowd: .16, lvl: 1, foes: [] };
const SOUND = { slash: 'wood', stab: 'wood', clang: 'wood', ring: 'wood', scrape: 'wood', parry: 'wood', crunch: 'bash', splat: '', squelch: '', gurgle: '', draw: 'wood', chop: 'wood', spear: 'wood', prongs: 'wood', hook: 'wood', nick: 'wood', helm: 'wood', mail: 'wood', boss: 'wood', tap: 'wood' };
export const soundOf = n => n in SOUND ? SOUND[n] : n;
export class Bout { // stands where a fight's brain would: keeps the count, calls it out, ends it
  constructor(M, to, on) { this.M = M; this.to = to; this.on = on; this.t = 0; this.me = this.he = 0; this.end = 0; M.opt = { ...M.opt, blood: 0 }; M.fx.blood_ = 0; M.fx.sparks = () => { }; M.f.wind = Math.max(M.f.wind || .7, .8); for (const m of [M.p, M.f]) m.immortal = false; }
  worth(m, opt, counter) { return m.maxHp / this.to * (opt.heavy || opt.down || opt.sig || counter ? 2 : 1); }
  ev(t, a) { if (this.end) return; const M = this.M; if (t === 'thrown') this.touch(a[1], 2); else if (t === 'hit') { const B = M.bru; if (B?.sc) return; if (B) B.sc = 1; this.touch(a[1].from, B || a[1].d > a[0].maxHp / this.to * 1.5 ? 2 : 1); a[0].inv = Math.max(a[0].inv || 0, .85); } }
  touch(by, n) { const M = this.M; if (!by) return; if (by === M.p) this.me = Math.min(this.to, this.me + n); else this.he = Math.min(this.to, this.he + n); audio.crowd('ooh', .25); this.on('count', by === M.p, n, this.me, this.he); }
  fell(m) { if (this.end) return; this.end = 1; const M = this.M; m.hp = 1; m.fellT = 0; this.win = m !== M.p; if (this.win) this.me = this.to; else this.he = this.to; M.f.brain = null; M.on('say', 'Enough!', 1.8); audio.crowd('cheer', .5); }
  update(dt) { const { p, f } = this.M; this.t += dt; this.M.demT = 99; this.M.liveT = Math.min(this.M.liveT, 60); p.bleed = f.bleed = 0; p.wounds.leg = f.wounds.leg = p.wounds.arm = f.wounds.arm = 0;
    if (!this.end) { p.hp = p.ghost = Math.max(1, p.maxHp * (1 - this.he / this.to)); f.hp = f.ghost = Math.max(1, f.maxHp * (1 - this.me / this.to)); if (this.me >= this.to) { f.hp = 0; this.M.ev('beaten', f, p); } else if (this.he >= this.to) { p.hp = 0; this.M.ev('beaten', p, f); } return; }
    for (const m of [p, f]) { m.hp = Math.max(1, m.hp); m.move.set(0, 0, 0); m.blockHeld = m.sprint = false; m.inv = 1; } this.end += dt; if (this.end > 2.6 && !this.out) { this.out = 1; this.M.done({ result: this.win ? 'win' : 'loss' }); } }
}
