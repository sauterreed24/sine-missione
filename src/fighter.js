// A gladiator in the ring: input intent -> state machine -> strikes, guards, wounds and falls.
import * as THREE from 'three';
import { V, clamp, lerp, damp, dampAngle, wrapPi, rand, smooth, TAU } from './util.js';
import { Figure, pose, F, NF } from './figure.js';
import { STANCES, MOVES, BLOCK, REACT, EVADE, RUN, TAUNTS, POSES, Player } from './moves.js';
import { dress, setBlood, WEAPONS, SHIELDS } from './gear.js';
import { capsules, segSeg, Flap, Net, Ragdoll, PTS } from './physics.js';
import { Trail } from './fx.js';
import { engine } from './engine.js';
import { CLASSES } from './data.js';
const o1 = V(), o2 = V(), pa = V(), pb = V(), tmp = V(), UP = V(0, 1, 0);
const WEIGHT = [F.cPitch, F.cYaw, F.cRoll, F.hYaw, F.hPitch, F.hRoll, F.rx, F.ry, F.rz];
export const BASE = { hp: 118, st: 100 };
const PARTN = { head: 'head', torso: 'body', armL: 'arm', armR: 'arm', legL: 'leg', legR: 'leg' };
let netCoilGeo = null;
export class Fighter {
  constructor(world, o) { // o {name, cls, look, kit, stat:{vir,fir,cel,spi,ars}, tier:{weapon,helm,armour,shield}, skills:Set, hpMul, dmgMul, player}
    this.w = world; this.o = o; this.name = o.name; this.player = !!o.player; this.cls = CLASSES[o.cls]; this.clsId = o.cls; const c = this.cls, s = this.s = { vir: 0, fir: 0, cel: 0, spi: 0, ars: 0, ...o.stat }; this.tier = { weapon: 0, helm: 0, armour: 0, shield: 0, ...o.tier }; this.sk = o.skills || new Set();
    this.maxHp = BASE.hp * c.stat.hp * (1 + s.fir * .06) * (o.hpMul || 1); this.hp = this.maxHp; this.ghost = this.hp; this.maxSt = BASE.st * c.stat.st * (1 + s.spi * .06); this.st = this.maxSt; this.spd = c.stat.spd * (1 + s.cel * .022); this.dmg = 5.2 * c.stat.dmg * (1 + s.vir * .055) * (1 + this.tier.weapon * .09) * (o.dmgMul || 1); this.favor = 0; this.poise = 1;
    this.shieldHp = c.shield ? 210 * c.stat.guard * (1 + this.tier.shield * .25) : 0; this.bare = !!o.kit.bare; this.helmHp = c.helm !== 'none' && o.kit.helm !== 'none' ? 62 * (1 + this.tier.helm * .25) : 0; this.guard = c.stat.guard * (1 + this.tier.shield * .1);
    const f = this.fig = new Figure(o.look); this.gear = dress(f, o.kit); world.scene.add(f.group); this.style = c.style;
    const cl = { col: o.kit.cloth || '#8e2a1c', trim: METTRIM[o.kit.trim] || '#d39b2c', pattern: o.kit.clothPat }; this.flaps = [new Flap(f, cl), new Flap(f, { ...cl, back: 1, w: 1.0, len: .34 })];
    if (c.net) { this.net = new Net(world.scene); if (!netCoilGeo) netCoilGeo = new THREE.TorusGeometry(.085, .026, 7, 26); const g = this.coil = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#b9a274', roughness: .95, bumpScale: 3 }); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(netCoilGeo, m); t.rotation.set(Math.PI / 2 + rand(-.25, .25), rand(-.25, .25), 0); t.position.y = i * .026 - .04; t.scale.setScalar(rand(.85, 1.08)); g.add(t); } const e = f.shape.j.lowerarm_l, h = f.shape.j.hand_l; g.position.copy(e).lerp(h, .45); g.quaternion.setFromUnitVectors(UP, V().subVectors(h, e).normalize()); f.attach(g, 'lowerarm_l'); }
    this.trails = [new Trail(world.scene), new Trail(world.scene)]; this.P = new Player(); this.move = V(); this.vel = V(); this.state = 'free'; this.t = 0; this.ci = 0; this.ct = 9; this.cd = { skill: 0, special: 0 }; this.buf = null; this.foe = null; this.mem = []; this.combo = 0; this.comboT = 9; this.blockT = 9; this.blocking = false; this.inv = 0; this.stT = 0; this.wounds = { leg: 0, arm: 0 }; this.bleed = 0; this.newScars = []; this.stats = { hits: 0, taken: 0, parry: 0, evade: 0, best: 0, dealt: 0 }; this.targetPose = new Float32Array(NF); this.prev = {};
    f.onStep = (p, sp) => { world.fx.floor.stamp(p.x, p.z, .15, 'foot', -f.yaw, 1.7, clamp(.4 + sp * .15)); if (sp > 1.4) world.fx.dust(p, sp > 3.5 ? 4 : 1, sp > 3.5 ? .7 : .4); if (sp > .4) world.sfx('step', p, clamp(sp * .16, .05, .7)); };
    this.setStyle(this.style); f.pose.set(this.poses.stance); f.snap = true;
  }
  setStyle(s) { this.style = s; const st = STANCES[s]; this.poses = { stance: st, block: pose(st, BLOCK[s] || BLOCK.dual), run: pose(st, RUN), evade: pose(st, EVADE), tired: pose(st, REACT.tired) }; }
  place(x, z, yaw) { this.fig.place(V(x, 0, z), yaw); this.vel.set(0, 0, 0); this.flaps.forEach(q => q.reset()); this.fig.snap = true; }
  t0ref() { return this.state + ':' + Math.round((this.w.time - this.t) * 20); }
  get pos() { return this.fig.pos; } get yaw() { return this.fig.yaw; } get alive() { return this.hp > 0; } get busy() { return this.state !== 'free'; }
  get fwd() { return tmp.set(Math.sin(this.fig.yaw), 0, Math.cos(this.fig.yaw)); }
  dist() { return this.foe ? Math.hypot(this.foe.pos.x - this.pos.x, this.foe.pos.z - this.pos.z) : 99; }
  angTo(p) { return wrapPi(Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.fig.yaw); }
  cmd(a, d) { this.buf = { a, d: d && d.clone(), t: this.player ? .45 : .28 }; }
  // ---- starting things
  start(state, dur) { this.state = state; this.t = 0; this.dur = dur; this.mv = null; }
  attack(name, k = 1) {
    const m = MOVES[name]; if (!m) return false; if (m.cost && this.st < 4) { this.w.ev('winded', this); return false; } this.useSt(m.cost * (this.wounds.arm > .5 ? 1.15 : 1)); const f = this.fig; const sp = f.pose[F.spin] = wrapPi(f.pose[F.spin]);
    this.state = 'attack'; this.mv = m; this.wk = 0; for (const t of this.trails) t.mat.uniforms.c.value.set(m.red && !this.player ? '#ff3a1c' : this.riposteHot > 0 ? '#ffc24a' : '#fff1d8'); this.t = 0; this.hitN = -1; this.done = new Set(); this.near = 9; this.charge = 0; this.mul = k; this.evs = (m.ev || []).slice(); this.blocking = false; this.swung = new Set(); this.rate = lerp(1, this.spd, .75) * (this.wounds.arm > .5 ? .93 : 1); this.P.play(m.k, m.dur, f.pose, this.poses.stance, 1, m.spun || 0); this.multi = 0; this.windUp(m); this.rootBase = this.dist(); this.whiffed = false; if (m.sig) { this.favor = 0; this.w.ev('sig', this); } this.w.ev('attack', this, m); return true;
  }
  // Opponents hold their wind-up long enough to be read: up to the top of the swing, a held breath, then the blow at full speed.
  windUp(m) { const h0 = m.hit[0]?.[0] ?? m.ev?.[0]?.[0]; this.holdT = 0; if (!this.wind || h0 === undefined) return; const heavy = m.hit[0]?.[4]?.heavy || m.sig || m.cd || !m.hit.length || m.red; const W = this.wind * (this.ct < .5 && !heavy ? .58 : heavy ? 1.32 : 1) * rand(.92, 1.12); this.holdT = Math.max(0, W - h0 / this.rate); this.holdAt = Math.min(m.k[0][0], h0 - .05); }
  eta() { // seconds until the next blow of this attack arrives
    if (this.state !== 'attack' || !this.mv) return 9; const m = this.mv, t = this.P.t; for (const h of m.hit) if (t < h[0] + .02) return Math.max(0, (h[0] - t) / this.rate) + Math.max(0, this.holdT || 0); const e = m.ev?.[0]; return e && t < e[0] ? (e[0] - t) / this.rate + (this.holdT || 0) : 9; }
  useSt(n) { this.st = Math.max(0, this.st - n); this.stT = n > 0 ? .55 : this.stT; }
  react(kind, dur, dir, push = 0) { const f = this.fig, R = REACT[kind]; f.pose[F.spin] = wrapPi(f.pose[F.spin]); this.state = kind === 'stagger' ? 'stagger' : 'hit'; this.t = 0; this.dur = dur; this.mv = null; this.blocking = false; this.P.play([[.07, R], [dur * .55, { ...R, snarl: .5 }]], dur, f.pose, this.poses.stance); if (push) this.vel.addScaledVector(dir, push); this.buf = null; }
  doEvade(d) {
    const cost = this.sk.has('footwork') ? 12 : 18; if (this.st < 5) { this.w.ev('winded', this); return false; } this.useSt(cost); if (!d || d.lengthSq() < .05) d = V(-Math.sin(this.fig.yaw), 0, -Math.cos(this.fig.yaw)); this.start('evade', .44); this.ed = d.clone().normalize(); this.evs = null; this.perfect = false; const q = this.foe; if (this.player && q?.state === 'attack' && q.eta() < .34 && this.dist() < q.cls.range + 1.9) { this.clean = { tk: this.stats.taken, t: .3 }; } const a = wrapPi(Math.atan2(this.ed.x, this.ed.z) - this.fig.yaw), side = Math.sin(a), fr = Math.cos(a); this.P.play([[.12, { ...EVADE, cRoll: -side * .28, hRoll: -side * .20, cPitch: .1 + fr * .28 }], [.26, { ...EVADE, cRoll: -side * .2, cPitch: .12 + fr * .2, hy: -.18 }]], .44, this.fig.pose, this.poses.stance); this.w.sfx('whoosh', this.pos, .35); this.w.fx.dust(this.pos, 7, .9); this.blocking = false; return true;
  }
  knock(dir, power, at) { const f = this.fig; this.start('down', this.hp > 0 ? 1.25 : 1.7); this.blocking = false; const v = this.vel.clone().multiplyScalar(.4); const r = f.ragdoll = new Ragdoll(f, v, dir.clone().multiplyScalar(power).add(V(0, power * .42, 0)), at); r.curl = .85; r.onHit = (p, sp) => { this.w.fx.dust(p, 9, 1.1); this.w.fx.floor.stamp(p.x, p.z, .4, 'drag', 0, 1.2, .8); this.w.sfx('thud', p, clamp(sp * .3, .2, 1)); if (this.bleed || this.hp <= 0) this.w.fx.floor.stamp(p.x, p.z, .22, 'blood', 0, 1.2, .7); }; this.w.ev('down', this); }
  rise(kneel) { const f = this.fig, rd = f.ragdoll; if (!rd) return; const p = V(f.pos.x, 0, f.pos.z); f.saveBlend(kneel ? 1.0 : .75); f.ragdoll = null; f.vel.set(0, 0, 0); if (this.foe) f.yaw = Math.atan2(this.foe.pos.x - p.x, this.foe.pos.z - p.z); f.pose.set(pose(this.poses.stance, { ...POSES.kneel, look: 1, r: [.4, -.7, .3], l: [.2, -.4, .5] })); f.place(p, f.yaw); f.snap = true; f.fl.a.set(0, 0, 0); f.fl.v.set(0, 0, 0); f.fl.p.set(0, 0, 0); f.fl.pv.set(0, 0, 0); this.flaps.forEach(q => q.reset()); this.vel.set(0, 0, 0); if (kneel) return; this.start('getup', .95); this.P.play([[.45, { hy: -.38, cPitch: .3, hPitch: .1 }]], .95, f.pose, this.poses.stance); this.inv = 1.15; }
  // ---- being hit
  gain(n, tag) { if (tag) { const rep = this.mem.filter(x => x === tag).length; n *= [1, .72, .45, .25, .12][Math.min(4, rep)]; this.mem.push(tag); if (this.mem.length > 6) this.mem.shift(); } if (this.sk.has('show')) n *= 1.4; if (this.bare) n *= 1.25; const was = this.favor; this.favor = clamp(this.favor + n, 0, 100); if (was < 100 && this.favor >= 100) this.w.ev('full', this); this.w.ev('favor', this, n); }
  flyOff(what, dir) { const g = this.gear[what]; if (!g) return; const f = this.fig, m = g.matrix.clone(); f.detach(g); this.gear[what] = null; const spec = what === 'helm' ? null : what === 'shield' ? this.gear.shieldSpec : what === 'off' ? this.gear.offSpec : this.gear.weaponSpec; const pts = what === 'helm' ? PTS.helm() : what === 'shield' ? PTS.shield(spec.w, spec.h) : spec.low ? PTS.shaft(-spec.low, spec.len + .1) : PTS.blade(spec.len); this.w.props.add(g, m, V(dir.x * rand(1, 2.4), rand(1.6, 3.4) * (what === 'weapon' || what === 'off' ? .45 : 1), dir.z * rand(1, 2.4)), V(rand(-9, 9), rand(-6, 6), rand(-9, 9)).multiplyScalar(what === 'shield' ? .5 : 1), pts, (p, v) => { this.w.sfx(what === 'helm' ? 'clang' : what === 'shield' ? 'wood' : 'drop', p, clamp(v * .22, .1, .8)); this.w.fx.dust(p, 4, .6); });
    if (what === 'helm') { this.helmHp = 0; f.hideHair = false; f.hideBeard = false; } if (what === 'shield') { this.shieldHp = 0; this.setStyle(this.style === 'spear' ? 'spear' : 'dual'); this.guard *= .45; } this.w.ev('lost', this, what); }
  hurt(from, m, h, at, part, k) {
    const w = this.w, dir = V().subVectors(this.pos, from.pos).setY(0).normalize(), opt = h[4] || {}; const head = part === 'head', limb = part[0] === 'a' || part[0] === 'l'; let d = from.dmg * h[3] * k * from.mul * (1 + from.charge * .6);
    const G = this.gear, tr = this.tier, armoured = head ? this.helmHp > 0 : part === 'torso' ? !!(G.plate || this.cls.body === 'mail') : part[0] === 'l' ? !!this.cls.greaves[part[3].toLowerCase()] : (this.cls.manica || '').includes(part[3].toLowerCase());
    d *= head ? 1.35 : part === 'torso' ? 1 : part[0] === 'a' ? .82 : .78; if (armoured) d *= head ? .66 - tr.helm * .04 : .74 - tr.armour * .045; else d *= 1 - tr.armour * .02;
    let crit = false; if (!opt.blunt && Math.random() < .04 + from.s.ars * .018 + (this.state === 'stagger' ? .18 : 0)) { crit = true; d *= 1.45; } const counter = this.riposteT > 0; if (counter) d *= from.sk.has('riposte') ? 2.1 : 1.4; if (from.sk.has('blood') && this.hp < this.maxHp * .33) d *= 1.2; if (this.state === 'stagger' || this.state === 'netted') d *= 1.22; if (this.comboT < .9) d *= Math.max(.6, 1 - this.combo * .08); d *= rand(.93, 1.07);
    this.hp -= d; if (this.immortal) this.hp = Math.max(this.hp, this.maxHp * .25); this.stats.taken += d; from.stats.dealt += d; from.stats.hits++; this.combo = this.comboT < 1.1 ? this.combo + 1 : 1; this.comboT = 0; from.stats.best = Math.max(from.stats.best, this.combo); this.fig.pain = 1; const heavy = opt.heavy || opt.down || crit, pw = heavy ? 1 : .5;
    // where steel meets man
    const f = this.fig, away = V().copy(dir); f.impulse(dir, (heavy ? 19 : 11) * (head ? 1.15 : 1)); if (opt.push) this.vel.addScaledVector(dir, opt.push * 1.15); else this.vel.addScaledVector(dir, heavy ? 4.6 : 1.9);
    if (!opt.blunt && (!armoured || heavy)) { w.fx.blood(at, V(dir.x + rand(-.5, .5), .4, dir.z + rand(-.5, .5)), pw * (armoured ? .5 : 1)); const r = f.wound(at, w.opt.blood ? rand(.028, .045) * (heavy ? 1.6 : 1) : 0); if (this.player && heavy && this.hp < this.maxHp * .5 && this.newScars.length < 2) { const a = rand(TAU); this.newScars.push([r.x, r.y, r.z, Math.cos(a) * .8, Math.sin(a), .1, rand(.025, .05), rand(.003, .005)].map(x => +x.toFixed(4))); } from.gore = clamp((from.gore || 0) + .12 * pw); setBlood(from.fig, w.opt.blood ? from.gore : 0); }
    if (armoured) w.fx.sparks(at, away, heavy ? 16 : 8); w.fx.grit(V(this.pos.x, .05, this.pos.z), dir, heavy ? 14 : 5); w.sfx(opt.blunt || h[2] === 'shield' ? 'bash' : armoured ? 'clang' : opt.thrust ? 'stab' : 'slash', at, heavy ? 1 : .75); if (this.hp > 0 && (heavy || Math.random() < .35)) w.sfx(this.o.look.sex === 'f' ? 'gruntF' : 'grunt', at, heavy ? .9 : .5, this);
    if (opt.bleed && !armoured) this.bleed = Math.max(this.bleed, 5); if (part[0] === 'l') this.wounds.leg = clamp(this.wounds.leg + d / 45); if (part[0] === 'a') this.wounds.arm = clamp(this.wounds.arm + d / 45);
    if (head && this.helmHp > 0) { this.helmHp -= d * (opt.high ? 1.5 : 1); if (this.helmHp <= 0 && this.gear.helm) { this.flyOff('helm', dir); w.ev('helmoff', this); } }
    const last = this.hp <= 0; w.impact(heavy || last ? 1 : .45, at, dir, last); from.gain((heavy ? 9 : 4.5) + (opt.sig ? 4 : 0) + (head ? 1.5 : 0), m.name); this.favor = Math.max(0, this.favor - 1.5); w.ev('hit', this, { from, d, heavy, part, crit, at, armoured, m, counter });
    if (last) { this.hp = 0; w.ev('beaten', this, from); this.riposteT = 0; if (opt.down || heavy) this.knock(dir, 2.4, at); else { this.react('stagger', 1.1, dir, 1); this.state = 'beaten'; } return; }
    if (this.tutor && !counter && !opt.down) return;
    const armor = this.mv && (this.mv.armor || (this.sk.has('stance') && !h[4].heavy && this.mv.hit[0]?.[4]?.heavy)); if (armor && !opt.down) return; if (this.state === 'netted' && !opt.down) return;
    if (opt.down || (counter && opt.heavy)) { this.riposteT = 0; this.knock(dir, 3.1 + (opt.push || 0) * .15, at); return; }
    if (this.combo > 3 && !heavy && !opt.stagger) { this.comboEsc = .8; return; }
    if (heavy || opt.stagger) this.react('stagger', opt.stagger && !heavy ? .62 : .82, dir); else { const a = wrapPi(Math.atan2(from.pos.x - this.pos.x, from.pos.z - this.pos.z) - f.yaw); this.react(Math.random() < .4 ? 'hitF' : (h[2] === 'l' ? 'hitL' : 'hitR'), .40, dir); }
  }
  block(from, m, h, at, k) {
    const w = this.w, opt = h[4] || {}, dir = V().subVectors(this.pos, from.pos).setY(0).normalize(); const raw = from.dmg * h[3] * k * from.mul * (1 + from.charge * .6); let cost = (raw * (opt.heavy ? 1.7 : 1.15) + (opt.brk || 0)) / this.guard; const wood = !!this.gear.shield; this.fig.impulse(dir, opt.heavy ? 7 : 3.5); this.vel.addScaledVector(dir, opt.heavy ? 3.4 : 1.7); w.fx.sparks(at, dir, opt.heavy ? 26 : 13); w.sfx(wood ? 'block' : 'clash', at, opt.heavy ? 1 : .7); w.impact(opt.heavy ? .6 : .25, at, dir);
    if (opt.hook) { const d = raw * opt.hook * .55 * (this.gear.shield ? 1 : .6); this.hp = Math.max(1, this.hp - d); from.stats.dealt += d; this.fig.pain = .7; w.fx.blood(at, dir, .3); w.ev('hooked', this, from); } else this.hp = Math.max(1, this.hp - raw * (this.gear.shield ? .05 : .2));
    if (wood) { this.shieldHp -= raw * (opt.heavy ? 1.7 : 1); if (this.shieldHp <= 0) { this.flyOff('shield', dir); this.react('stagger', .9, dir, 1); w.ev('shieldoff', this); return; } }
    this.useSt(cost); this.gain(1.2, 'block'); from.gain(.8, m.name); this.stT = .7; w.ev('block', this, { from, m, heavy: opt.heavy });
    if (this.st <= 0 || opt.open || (opt.down && opt.heavy && this.st < 22)) { this.react('stagger', opt.open ? .95 : 1.15, dir, opt.pull ? -2.6 : 1.4); this.st = Math.max(this.st, 22); w.ev('broken', this, from); w.sfx('break', at, 1); from.gain(8, 'break'); } else if (!opt.heavy && from.state === 'attack' && !m.armor) from.recoil = .06;
  }
  parry(from, m, h, at, riposte) {
    const w = this.w, dir = V().subVectors(from.pos, this.pos).setY(0).normalize(); w.fx.sparks(at, dir, 34); w.sfx('parry', at, 1); w.impact(.5, at, dir); engine.slowmo(.22, this.player ? .7 : .3); this.stats.parry++; this.gain(14, 'parry' + (this.stats.parry % 2)); this.st = Math.min(this.maxSt, this.st + 18); if (!m.armor) { from.react('stagger', this.player ? 1.45 : 1.15, dir, 2.6); from.riposteT = this.player ? 1.7 : 1.3; } this.fig.impulse(dir, -3); w.ev('parry', this, from); this.parried = .8;
    if (riposte) { this.state = 'free'; this.attack(this.style === 'spear' ? 'spearH' : 'sword3', 1.7); this.P.t = .06; }
  }
  // ---- per-frame
  update(dt) {
    const f = this.fig, w = this.w; this.t += dt; this.ct += dt; if (this.clean && (this.clean.t -= dt) <= 0) { if (this.stats.taken === this.clean.tk && !this.perfect && this.foe) this.cleanDodge(this.foe); this.clean = null; } this.comboT += dt; this.blockT += dt; for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); this.inv = Math.max(0, this.inv - dt); this.riposteT = Math.max(0, (this.riposteT || 0) - dt); this.comboEsc = Math.max(0, (this.comboEsc || 0) - dt); this.parried = Math.max(0, (this.parried || 0) - dt); if (this.buf && (this.buf.t -= dt) <= 0) this.buf = null; this.stT -= dt; this.ghost = this.ghost > this.hp ? Math.max(this.hp, this.ghost - dt * 26 * (this.comboT > .6 ? 1 : 0)) : this.hp;
    if (this.stT <= 0 && this.state !== 'attack') this.st = Math.min(this.maxSt, this.st + dt * (this.player ? 34 : 27) * (1 + this.s.spi * .06) * (this.blocking ? .4 : 1)); this.wounds.leg = Math.max(0, this.wounds.leg - dt * .05); this.wounds.arm = Math.max(0, this.wounds.arm - dt * .05);
    if (this.bleed > 0 && this.hp > 1 && w.live) { this.bleed -= dt; this.hp = Math.max(1, this.hp - dt * 1.6); if (Math.random() < dt * 9) w.fx.floor.stamp(this.pos.x + rand(-.12, .12), this.pos.z + rand(-.12, .12), rand(.015, .05), 'blood'); }
    if (this.sk.has('wind') && !this.winded && this.hp > 0 && this.hp < this.maxHp * .25 && w.live) { this.winded = true; this.hp += this.maxHp * .25; w.ev('wind', this); w.sfx('roar', this.pos, .8, this); }
    f.fatigue = damp(f.fatigue, clamp(1 - this.st / this.maxSt * 1.1), 2, dt); if (this.net) { this.net.update(dt); this.netLogic(dt); }
    f.uSkin.uSweat.value = Math.min(1, (this.o.look.oil ?? .35) + w.time * .006);
    if (this.script) { this.script(dt); this.finish(dt); return; }
    const foe = this.foe; if (foe) f.lookAt = foe.fig.bone('head', f.lookAt || V());
    const wish = V(); let turn = 0, rate = 12;
    switch (this.state) {
      case 'free': this.free(dt, wish); break; case 'attack': this.strike(dt, wish); break;
      case 'evade': { this.P.t += dt; this.P.sample(this.poses.stance, f.pose); const u = this.t / this.dur, sp = (this.sk.has('footwork') ? 7.6 : 6.6) * this.spd * (u < .62 ? 1 - u * .55 : Math.max(0, .55 - (u - .62) * 1.4)); this.vel.lerp(V(this.ed.x * sp, 0, this.ed.z * sp), 1 - Math.exp(-28 * dt)); if (this.t > this.dur * .72 && this.buf && this.buf.a !== 'evade') { this.dashOK = .3; this.state = 'free'; } if (this.t >= this.dur) { this.state = 'free'; this.dashOK = .22; } this.turn(dt, 9); break; }
      case 'hit': case 'stagger': case 'getup': this.P.t += dt; this.P.sample(this.poses.stance, f.pose); if (this.t >= this.dur) this.state = 'free'; else if (this.state === 'hit' && this.t > .26 && this.buf && (this.buf.a === 'evade' || this.buf.a === 'block')) this.state = 'free'; break;
      case 'beaten': this.P.t = Math.min(this.P.t + dt, this.P.dur * .6); this.P.sample(this.poses.stance, f.pose); break;
      case 'down': f.ragdoll?.step(dt); if (this.hp > 0 && this.t > this.dur) this.rise(); break;
      case 'netted': { this.netT -= dt * (1 + (this.mash || 0) * 3.5); this.mash = Math.max(0, (this.mash || 0) - dt * 3); const n = Math.sin(this.t * 13) * .12; this.toward(pose(this.poses.stance, { ...REACT.netted, cYaw: n * 2, cRoll: Math.sin(this.t * 9) * .15, hYaw: -.3 + n }), 10, dt); if (this.netT <= 0) { this.state = 'free'; this.netOn?.fall(); this.netOn = null; w.sfx('whoosh', this.pos, .5); } break; }
      case 'taunt': this.P.t += dt; this.P.sample(this.poses.stance, f.pose); if (this.t > this.dur) { this.state = 'free'; if (!this.tdone) { this.tdone = true; } } else if (!this.tdone && this.t > this.dur * .6) { this.tdone = true; this.gain(13, 'taunt'); if (this.sk.has('show')) this.st = Math.min(this.maxSt, this.st + 40); w.ev('taunt', this); } if (this.buf && this.t > .35 && (this.buf.a === 'evade' || this.buf.a === 'block')) this.state = 'free'; break;
    }
    this.finish(dt);
  }
  toward(p, k, dt) { const q = this.fig.pose, a = 1 - Math.exp(-k * dt); for (let i = 0; i < NF; i++) q[i] += (p[i] - q[i]) * a; }
  turn(dt, k) { if (this.foe && this.foe.fig) { const f = this.fig; f.yaw = dampAngle(f.yaw, Math.atan2(this.foe.pos.x - f.pos.x, this.foe.pos.z - f.pos.z), k, dt); } }
  free(dt, wish) {
    const f = this.fig, b = this.buf; this.dashOK = Math.max(0, (this.dashOK || 0) - dt); const spr = this.sprint && this.move.lengthSq() > .1 && this.st > 2 && !this.blockHeld; const canBlock = this.blockHeld && this.parried <= .4;
    if (canBlock && !this.blocking) { this.blocking = true; if (this.blockT > .32 || !this.wasB) this.blockT = 0; this.wasB = true; this.w.sfx('guard', this.pos, .25); } else if (!this.blockHeld) this.blocking = false;
    if (b) { this.buf = null; let ok = false; const run = this.runT > .25;
      if (b.a === 'light') { const L = this.cls.lights; const D = this.dist(), far = this.player && D > this.cls.range + 1.0 && D < this.cls.range + 3.6; if (this.dashOK > 0 || run || far) ok = this.attack(this.gear.weapon ? this.cls.dash : 'kick'); else { if (this.ct > .55) this.ci = 0; ok = this.attack(L[this.ci % L.length]); if (ok) this.ci++; } }
      else if (b.a === 'heavy') { const fin = this.ci >= 2 && this.ct < .55 && this.sk.has('fourth' + this.clsId); ok = this.attack(fin ? this.cls.finisher : this.cls.heavy); this.ci = 0; }
      else if (b.a === 'skill' && this.cd.skill <= 0 && this.can(this.cls.skill)) { if (ok = this.attack(this.cls.skill)) this.cd.skill = this.cls.net ? 9 : 4.5; }
      else if (b.a === 'special' && this.cd.special <= 0 && this.sk.has('special' + this.clsId) && this.can(this.cls.special)) { if (ok = this.attack(this.cls.special)) this.cd.special = this.mv.cd || 8; }
      else if (b.a === 'sig' && this.favor >= 100 && this.sk.has('sig' + this.clsId)) { ok = this.attack(this.cls.sig); if (ok) engine.slowmo(.3, .5); }
      else if (b.a === 'evade') ok = this.doEvade(b.d); else if (b.a === 'taunt') { const T = TAUNTS[Math.floor(rand(this.gear.shield ? 3 : 1.99) + (this.gear.shield ? 0 : 0)) % 3]; this.start('taunt', T.dur); this.tdone = false; this.P.play(T.k, T.dur, f.pose, this.poses.stance); this.w.sfx('roar', this.pos, .6, this); if (T.beat) this.beat = 1; ok = true; }
      if (ok) return; if (['skill', 'special', 'sig'].includes(b.a)) this.w.ev('deny', this, b.a); }
    const mv = this.move, leg = 1 - this.wounds.leg * .22; let sp = 0; const m = mv.length(); if (m > .05) { const a = Math.abs(wrapPi(Math.atan2(mv.x, mv.z) - f.yaw)); sp = spr ? 5.6 : this.blocking ? 1.7 : lerp(3.1, 2.5, smooth(.6, 2.2, a)); sp *= this.spd * leg * Math.min(1, m); if (spr) { this.useSt(dt * 9); this.stT = .3; } }
    this.runT = spr ? (this.runT || 0) + dt : 0; wish.set(0, 0, 0); if (m > .05) wish.copy(mv).multiplyScalar(sp / m); this.vel.lerp(wish, 1 - Math.exp(-(m > .05 ? 11 : 13) * dt));
    if (spr) { f.yaw = dampAngle(f.yaw, Math.atan2(mv.x, mv.z), 9, dt); } else this.turn(dt, this.blocking ? 14 : 11);
    const T = this.targetPose, st = spr ? this.poses.run : this.blocking ? this.poses.block : this.poses.stance; T.set(st); if (!spr) { const tr = smooth(.5, 1, f.fatigue) * .55; if (tr > 0 && !this.blocking) for (let i = 0; i < NF; i++) T[i] = lerp(T[i], this.poses.tired[i], tr); const b2 = Math.sin(this.w.time * 2.1 + f.id * 2) * .02; T[F.hy] += b2 * .5; T[F.ry] += b2; T[F.ly] += b2 * .7; const W = this.w.time, sh = Math.sin(W * 1.25 + f.id * 3) * (m > .05 ? .25 : 1); T[F.hx] += sh * .028; T[F.hRoll] += sh * .035; T[F.cYaw] += Math.sin(W * .9 + f.id) * .05; T[F.cPitch] += Math.sin(W * 2.1 + f.id * 2) * .012; T[F.rx] += Math.sin(W * 1.7 + f.id) * .025; T[F.rz] += Math.sin(W * 2.3) * .03; { const st = Math.abs(Math.sin(f.phase * TAU)), go = clamp(this.vel.length() / 3); T[F.hy] -= (1 - st) * .035 * go; T[F.hYaw] += Math.sin(f.phase * TAU) * .05 * go; } const lv = V(this.vel.x, 0, this.vel.z).applyAxisAngle(UP, -f.yaw); const pv = this.lv0 || (this.lv0 = V()), ax = clamp((lv.x - pv.x) / Math.max(dt, .004), -22, 22), az = clamp((lv.z - pv.z) / Math.max(dt, .004), -22, 22); pv.copy(lv); const al = this.al || (this.al = V()); al.x = lerp(al.x, ax, 1 - Math.exp(-9 * dt)); al.z = lerp(al.z, az, 1 - Math.exp(-9 * dt)); T[F.cPitch] += lv.z * .030 + al.z * .010; T[F.hPitch] += al.z * .006; T[F.cRoll] -= lv.x * .032 + al.x * .010; T[F.hRoll] -= lv.x * .018 + al.x * .006; } else { const ph = Math.sin(f.phase * TAU); T[F.rz] += ph * .22; T[F.lz] -= ph * .10; T[F.cYaw] += ph * .16; }
    this.toward(T, this.blocking ? 22 : 12, dt);
  }
  can(n) { const h = MOVES[n].hit; if (h.some(x => x[2] === 'shield') && !this.gear.shield) return false; if (n === 'netThrow' && this.net.state !== 'idle') return false; return true; }
  strike(dt, wish) {
    const f = this.fig, m = this.mv, w = this.w; let r = this.rate; if (this.holdT > 0 && this.P.t >= this.holdAt) { this.holdT -= dt; r *= .05; f.impulse(V(rand(-1, 1), 0, rand(-1, 1)), .22); } if (this.recoil > 0) { this.recoil -= dt; r *= .15; }
    if (m.charge && this.heavyHeld && this.P.t >= m.charge && this.charge < 1) { this.charge = Math.min(1, this.charge + dt / .65); r *= .05; f.impulse(V(rand(-1, 1), 0, rand(-1, 1)), this.charge * .5); if (this.charge >= 1) w.ev('charged', this); }
    const t0 = this.P.t, t1 = t0 + dt * r; this.P.t = t1; this.P.sample(this.poses.stance, f.pose);
    { const h0 = m.hit[0], hv = h0?.[4]?.heavy || m.sig; if (h0) { const hold = this.holdT > 0 && t1 >= this.holdAt ? 1 : 0; this.wk = lerp(this.wk || 0, hold || this.charge > 0 && t1 < h0[0] ? 1 : 0, 1 - Math.exp(-(hold ? 7 : 26) * dt)); const post = t1 > h0[0] ? Math.max(0, 1 - (t1 - h0[0]) / .2) : 0, k = this.wk * (hv ? .34 : .24) + post * (hv ? .16 : .09); if (k > .01 && !m.spun) { const st = this.poses.stance, q = f.pose; for (const i of WEIGHT) q[i] = st[i] + (q[i] - st[i]) * (1 + k); q[F.hy] -= this.wk * (hv ? .055 : .03); } } }
    for (let i = this.evs.length - 1; i >= 0; i--) if (t1 >= this.evs[i][0]) { const e = this.evs.splice(i, 1)[0]; if (e[1] === 'net') this.throwNet(); }
    const early = m.hit.length ? t1 < m.hit[0][0] : t1 < .3; if (!m.spun) this.turn(dt, early ? 10 : this.player ? 3 : 1.6);
    // forward drive, pulled towards the foe's range
    let v = 0; for (const [a, b, d] of m.root) if (t1 > a && t0 < b) { const D = this.dist(), ideal = this.cls.range * .82; let need = d; if (this.foe && Math.abs(this.angTo(this.foe.pos)) < .9) { need = clamp(this.rootBase - ideal, d * .25, this.player ? Math.max(d * 1.7, d + .75) : d * 1.7); if (D < ideal * .88) need = 0; } v += need / (b - a) * r; } if (!m.root.some(x => x[1] > t0)) this.rootBase = this.dist(); const fw = V(Math.sin(f.yaw), 0, Math.cos(f.yaw)).multiplyScalar(v); this.vel.lerp(fw, 1 - Math.exp(-30 * dt)); f.rooted = !m.run;
    m.hit.forEach((h, i) => { if (t1 >= h[0] - .05 && !this.swung.has(i)) { this.swung.add(i); w.sfx(h[2] === 'r' || h[2] === 'l' || h[2] === 'both' ? (h[4]?.thrust ? 'thrust' : 'swing') : 'whoosh', this.pos, h[4]?.heavy ? .9 : .55); if (h[4]?.heavy) w.sfx(this.o.look.sex === 'f' ? 'yellF' : 'yell', this.pos, .5, this); this.near = 9; this.multi = 0; } });
    if (this.player && !m.sig && this.charge < .2 && t1 < (m.hit[0]?.[0] ?? .2) - .04 && this.buf && (this.buf.a === 'evade' || (this.buf.a === 'block' && this.blockHeld))) { this.st = Math.min(this.maxSt, this.st + m.cost * .7); if (this.buf.a === 'block') this.buf = null; this.over(); return; }
    const lh = m.hit[m.hit.length - 1], end = lh ? lh[1] : t1 > .4 ? 0 : 9, b = this.buf;
    if (b && t1 > end + .03) { if (t1 >= m.next || ((b.a === 'evade' || (b.a === 'block' && this.blockHeld)) && t1 > end + .05)) { this.over(); return; } } if (this.blockHeld && t1 > Math.max(end + .06, m.next * .85)) { this.over(); return; }
    if (t1 >= m.dur) this.over();
  }
  over() { this.state = 'free'; this.ct = 0; this.fig.rooted = false; this.fig.pose[F.spin] = wrapPi(this.fig.pose[F.spin]); if (Math.abs(this.fig.pose[F.spin]) < .02) this.fig.pose[F.spin] = 0; this.trails.forEach(t => t.on = 0); this.mv = null; }
  segs(src) { // world segment and radius of a striking part
    const f = this.fig, G = this.gear, out = []; const wp = (g, sp) => { if (!g) return; pa.set(0, sp.low ? .2 : .02, 0).applyMatrix4(g.matrix); pb.set(0, sp.reach, 0).applyMatrix4(g.matrix); out.push({ a: pa.clone(), b: pb.clone(), r: .06, k: g }); };
    if (src === 'r' || src === 'both') wp(G.weapon, G.weaponSpec); if (src === 'l' || src === 'both') wp(G.off, G.offSpec || {}); if (src === 'shield' && G.shield) { pa.set(-.18, .1, .12).applyMatrix4(G.shield.matrix); pb.set(.18, -.1, .12).applyMatrix4(G.shield.matrix); out.push({ a: pa.clone(), b: pb.clone(), r: .24 }); } if (src === 'foot') { f.bone('calf_r', pa); f.bone('ball_r', pb); out.push({ a: pa.clone(), b: pb.clone(), r: .14 }); } if (src === 'head') { f.bone('neck_01', pa); f.pointOn('head', V(0, .1, .12), pb); out.push({ a: pa.clone(), b: pb.clone(), r: .2 }); } return out;
  }
  sweep(dt) { // after the pose is solved: test every blade against every limb between last frame and this one
    const m = this.mv, foe = this.foe; if (this.state !== 'attack' || !foe) { this.last = null; this.trails[0].on = this.trails[1].on = 0; return; } const t = this.P.t;
    m.hit.forEach((h, i) => {
      if (t < h[0] || this.done.has(i)) return; const over = t > h[1]; const S = this.segs(h[2]); const L = this.last?.i === i ? this.last.S : S; this.multi -= dt;
      if (!over && S.length && this.multi <= 0) { const caps = capsules(foe.fig); let best = null, bd = 9; for (let s = 0; s < S.length; s++) for (let q = 1; q <= 4; q++) { const u = q / 4, A = pa.lerpVectors(L[s]?.a || S[s].a, S[s].a, u), B = pb.lerpVectors(L[s]?.b || S[s].b, S[s].b, u); for (const c of caps) { const d = segSeg(A, B, c.a, c.b, o1, o2) - c.r - S[s].r; if (d < bd) { bd = d; best = { part: c.part, at: o2.clone().lerp(o1, c.r / Math.max(.01, c.r + S[s].r)) }; } } if (bd < 0 && q < 4) break; }
        if (h[4]?.low && best) best.part = best.part[0] === 'l' ? best.part : 'legL'; if (h[4]?.high && best && bd < .12 && best.part !== 'head' && Math.random() < .5) best.part = 'head'; if (bd < this.near) { this.near = bd; this.nearH = best; } if (bd < .02) { this.contact(i, h, best); if (h[4]?.multi) { this.multi = h[4].multi; } else this.done.add(i); } this.last = { i, S }; }
      if (over) { if (!h[4]?.multi && this.near < .26 && this.nearH && Math.abs(this.angTo(foe.pos)) < .8) this.contact(i, h, this.nearH); this.done.add(i); this.last = null; this.near = 9; }
    });
    const on = m.hit.some(h => t > h[0] - .06 && t < h[1] + .03); this.trails[0].on = on && m.hit.some(h => (h[2] === 'r' || h[2] === 'both') && t > h[0] - .06 && t < h[1] + .03) ? .8 : 0; this.trails[1].on = on && m.hit.some(h => (h[2] === 'l' || h[2] === 'both') && t > h[0] - .06 && t < h[1] + .03) ? .8 : 0;
  }
  cleanDodge(from) { this.perfect = true; this.clean = null; this.stats.evade++; this.gain(8, 'evade'); if (this.player) { engine.slowmo(.32, .55); from.riposteT = .9; } this.st = Math.min(this.maxSt, this.st + 18); this.w.ev('perfect', this, from); }
  contact(i, h, c) {
    const foe = this.foe, w = this.w, m = this.mv, opt = h[4] || {}; if (!foe || foe.hp <= 0 || !w.live) return; if (foe.state === 'down') return;
    const ev = foe.state === 'evade' && foe.t > .01 && foe.t < (foe.player ? .38 : .33), ifr = foe.mv?.iframe && foe.P.t > foe.mv.iframe[0] && foe.P.t < foe.mv.iframe[1]; if (ev || ifr || foe.inv > 0) { if (ev && !foe.perfect) foe.cleanDodge(this); return; }
    const a = Math.abs(foe.angTo(this.pos)), front = a < 1.25;
    if (foe.mv?.counter && foe.P.t > foe.mv.counter[0] && foe.P.t < foe.mv.counter[1] && front) return foe.parry(this, m, h, c.at, true);
    if (m.red && foe.blocking && front) w.ev('smashed', foe, this); if (foe.state === 'free' && foe.blocking && front && !m.red) { const win = (foe.player ? w.parryWin || .22 : .13) + foe.s.ars * .008; const at = foe.gear.shield ? V(0, 0, .1).applyMatrix4(foe.gear.shield.matrix) : c.at; if (foe.blockT < win && (foe.player || foe.meant) && !m.sig) return foe.parry(this, m, h, at); return foe.block(this, m, h, at, 1); }
    foe.hurt(this, m, h, c.at, c.part, 1);
  }
  throwNet() { const f = this.fig, from = f.gripL.clone(), t = this.foe ? this.foe.fig.bone('spine_03').clone().addScaledVector(this.foe.vel, .16) : from.clone().add(this.fwd); const d = t.sub(from); const L = d.length(); d.normalize(); d.y += .10; this.net.throw(from, d.normalize(), 8.4 + L * .4); this.coil.visible = false; this.w.sfx('net', this.pos, .8); }
  netLogic(dt) {
    const n = this.net, foe = this.foe; if (n.state === 'fly') { const c = n.center(V()); if (foe && this.w.live && n.t > .05) { const d = Math.hypot(c.x - foe.pos.x, c.z - foe.pos.z); const ev = foe.state === 'evade' || foe.state === 'down' || foe.inv > 0; if (d < .62 && c.y > .3 && !ev) { n.drape(foe.fig); foe.start('netted', 9); foe.blocking = false; foe.P.on = false; foe.netOn = n; foe.netT = foe.clsId === 'secutor' ? 2.0 : 2.9; foe.fig.pose[F.spin] = wrapPi(foe.fig.pose[F.spin]); this.gain(16, 'net'); this.w.ev('netted', foe, this); this.w.sfx('netHit', foe.pos, .8); } else if (d < .7 && foe.state === 'evade' && !foe.perfect) { foe.perfect = true; foe.gain(8, 'evade'); this.w.ev('perfect', foe, this); } } if (n.t > 1.1 && n.state === 'fly') n.fall(); }
    if (n.state === 'drape') { n.drag = foe && foe.state === 'netted' ? null : null; if (!foe || (foe.state !== 'netted' && foe.state !== 'down')) { n.fall(); if (foe) foe.netOn = null; } }
    if (n.state === 'idle' && !this.coil.visible && this.cd.skill < 1) this.coil.visible = true; // hauled back on its cord
  }
  finish(dt) {
    const f = this.fig, w = this.w; if (this.state !== 'free' && this.state !== 'evade' && this.state !== 'attack' && this.state !== 'script') this.vel.multiplyScalar(Math.exp(-6 * dt));
    if (!f.ragdoll) { f.pos.addScaledVector(this.vel, dt); f.vel.copy(this.vel); const B = w.bounds; if (B && !this.free3) { const nx = f.pos.x / B[0], nz = f.pos.z / B[1], r = Math.hypot(nx, nz); if (r > 1) { f.pos.x /= r; f.pos.z /= r; if (this.vel.length() > 4.5 && this.state !== 'evade') w.sfx('wood', f.pos, .4); this.vel.multiplyScalar(.6); } } if (this.state !== 'attack') f.rooted = false; f.feet.forEach(q => 0); }
    f.update(dt); capsules(f); for (const q of this.flaps) q.update(dt);
    if (!this.script) this.sweep(dt); else this.trails.forEach(t => t.on = 0); const G = this.gear; for (const [g, sp, t] of [[G.weapon, G.weaponSpec, this.trails[0]], [G.off, G.offSpec, this.trails[1]]]) { if (!g) { t.mesh.visible = false; continue; } pa.set(0, sp.reach * .45, 0).applyMatrix4(g.matrix); pb.set(0, sp.reach, 0).applyMatrix4(g.matrix); t.push(pa, pb, dt); }
  }
  dropArms() { const d = V(rand(-.4, .4), 0, rand(-.4, .4)); for (const k of ['weapon', 'off', 'shield']) if (this.gear[k]) { const keep = this.poses; this.flyOff(k, d); this.poses = keep; } }
  dispose() { this.flaps.forEach(f => f.dispose()); this.trails.forEach(t => t.dispose()); if (this.net) { this.w.scene.remove(this.net.c.mesh); this.net.c.geo.dispose(); } this.fig.dispose(); }
}
const METTRIM = { bronze: '#c08a4a', brass: '#d6aa55', gold: '#e6b64c', silver: '#d9d6cc', iron: '#8a857e', steel: '#b9bdc0', black: '#2c2826' };
export function separate(a, b) { // bodies do not overlap
  if (a.fig.ragdoll || b.fig.ragdoll) return; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1e-4, close = m => m.state === 'attack' && m.mv?.close, min = close(a) || close(b) ? .74 : .98 + (a.gear.shield ? .05 : 0) + (b.gear.shield ? .05 : 0); if (d < min) { const k = (min - d) / d / 2; a.pos.x -= dx * k; a.pos.z -= dz * k; b.pos.x += dx * k; b.pos.z += dz * k; }
}
