// The best moments of a bout, seen again. While two men fight, the last seconds of every bone, buckle and blade are kept on a loop; when something
// big lands, that stretch is put aside. Played back, the same bodies move again: cloth, blood and sparks are made anew, slowly, from a new side.
import * as THREE from 'three';
import { clamp, lerp, smooth, damp } from './util.js';
import { engine } from './engine.js';
import { capsules } from './physics.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SLOTS = ['weapon', 'off', 'shield', 'helm'], KEEP = 4.2, GAP = 1 / 90, BEST = 3;
const WORTH = { brutal: [46, 'Brutal strike'], smash: [34, 'Into the arena itself'], disarm: [24, 'Weapon gone'], shieldoff: [22, 'Shield gone'], helmoff: [20, 'Helmet off'], lockwin: [18, 'Won the blade lock'], thrown: [18, 'Thrown'], wall: [16, 'Into the wall'], broken: [14, 'Guard broken'], perfect: [6, 'Dodged at the last moment'], parry: [6, 'Parried'] };
const copy = v => v?.isVector3 ? v.clone() : v, one = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s0 = V(), p0 = V(), p1 = V();
export class Tape {
  constructor(M) {
    this.M = M; this.men = [...M.men, M.ref]; this.t = 0; this.last = -1; this.ring = []; this.spare = []; this.evs = []; this.open = null; this.clips = []; this.on = true; let deep = 0;
    const tap = (o, k) => { const f = o[k]; if (!f) return; o[k] = (...a) => { if (this.on && this.ring.length && !deep) this.evs.push({ t: this.t, k, a: a.map(copy) }); deep++; try { return f.apply(o, a); } finally { deep--; } }; }; for (const k of ['blood', 'sparks', 'dust', 'grit', 'spurt']) tap(M.fx, k); tap(M, 'sfx');
  }
  where(m, k) { const g = m.gear?.[k]; if (g) return g; for (const r of this.M.props.list) if (r.key === k && r.man === m) return r; return null; }
  frame() {
    const F = this.spare.pop() || { men: this.men.map(m => ({ b: new Float32Array(m.fig.nb * 7), g: SLOTS.map(() => new Float32Array(16)), has: [0, 0, 0, 0], tr: [0, 0] })) }; F.t = this.t;
    this.men.forEach((m, i) => { const f = m.fig, R = F.men[i], b = R.b; R.vis = f.group.visible && !m.bench; if (!R.vis) return; for (let k = 0, o = 0; k < f.nb; k++) { const p = f.wp[k], q = f.wq[k]; b[o++] = p.x; b[o++] = p.y; b[o++] = p.z; b[o++] = q.x; b[o++] = q.y; b[o++] = q.z; b[o++] = q.w; }
      SLOTS.forEach((k, j) => { const w = this.where(m, k); R.has[j] = w && (w.o || w.visible) ? 1 : 0; if (w) (w.o ? one.compose(w.o.position, w.o.quaternion, w.o.scale) : w.matrix).toArray(R.g[j]); }); const t = m.trails; if (t) { R.tr[0] = t[0].on; R.tr[1] = t[1].on; } R.uh = f.uSkin?.uHelm?.value; R.hh = f.hideHair; R.hb = f.hideBeard; if (!this.atts || this.atts[i]?.src !== f.att || this.atts[i].n !== f.att.length) (this.atts ||= [])[i] = { src: f.att, n: f.att.length, set: new Set(f.att.filter(o => o.visible)) }; R.att = this.atts[i].set;
      const n = m.net; R.net = n && n.c.mesh.visible ? n.c.p.slice() : null; R.coil = m.coil?.visible; }); return F;
  }
  push(dt) {
    if (!this.on) return; this.t += dt; if (this.t - this.last >= GAP) { this.last = this.t; this.ring.push(this.frame()); }
    while (this.ring.length && this.ring[0].t < this.t - KEEP) { const F = this.ring.shift(); if (!F.kept) this.spare.push(F); } while (this.evs.length && this.evs[0].t < this.t - KEEP) this.evs.shift();
    const o = this.open; if (o && this.t > o.b) { this.close(); if (this.M.phase !== 'fight' && !this.open) { this.stop(); } }
    if (this.on && !this.open && this.M.phase !== 'fight') this.stop();
  }
  stop() { this.on = false; this.ring = []; this.spare = []; this.evs = []; this.had = new Set(this.M.props.list); }
  mark(t, a) {
    if (!this.on || !a[0]) return; let [s, n] = WORTH[t] || [0, ''], by = a[1]?.from || a[1], to = a[0]; const M = this.M, me = M.p;
    if (t === 'hit') { const h = a[1]; if (!h.from || !h.m) return; by = h.from; s = h.d / a[0].maxHp * 100 + (h.heavy ? 3 : 0) + (h.counter ? 4 : 0); n = h.m.sig ? 'The finisher' : h.m.ground ? 'No mercy on the ground' : h.counter ? 'The answer' : h.heavy ? 'A heavy blow' : 'A clean cut'; if (h.m.sig) s += 14; }
    else if (t === 'beaten') { const more = a[0] !== me && (M.foesOf(me).length || M.foes.some(x => x.bench && x !== a[0])); s = more ? 60 : 200; n = more ? 'One man less' : 'The last blow'; } else if (['parry', 'perfect', 'lockwin'].includes(t)) { by = a[0]; to = a[1]?.from || a[1] || by.foe; } else if (!s) return;
    if (!by?.fig || !to?.fig || by === to) by = to.foe || me; if (by !== me && t !== 'beaten') s *= .6; const T = this.t, o = this.open;
    if (o && T < o.b) { o.s += s * .5; o.b = Math.max(o.b, Math.min(T + 1.1, o.a + KEEP - .3)); if (s > o.top) { o.top = s; o.T = T; o.n = n; o.by = by; o.to = to; } } else { if (o) this.close(); if (s < 5) return; this.open = { a: T - 1.25, b: T + (t === 'brutal' ? 2.6 : 1.15), T: t === 'brutal' ? T + 1.2 : T, s, top: s, n, by, to }; }
  }
  close() {
    const o = this.open; this.open = null; o.a = Math.max(o.a, o.T - 1.5); o.b = Math.min(o.b, o.T + 2.2); o.F = this.ring.filter(F => F.t >= o.a && F.t <= o.b); if (o.F.length < 12) return; o.E = this.evs.filter(e => e.t >= o.F[0].t && e.t <= o.b); const C = this.clips; C.push(o); o.F.forEach(F => F.kept = 1);
    if (C.length > BEST + 1 || C.length > BEST && !C.some(c => c.top >= 200)) { let w = null; for (const c of C) if (c.top < 200 && (!w || c.s < w.s)) w = c; if (w) C.splice(C.indexOf(w), 1); }
  }
}
export class Replay {
  constructor(M, tape, on) { this.M = M; this.men = tape.men; this.clips = tape.clips; this.on = on; this.i = -1; this.off = { a: 0, r: 0, h: 0 }; this.keys = new Set(); tape.on = false; const had = tape.had;
    this.heads = this.men.filter(m => m.fig.cut?.hats).map(m => { const f = m.fig, w = { f, m, att: f.att.slice(), helm: m.gear.helm, moved: [] }; for (const h of f.hair) if (h.isSkinnedMesh && h.parent !== f.group) { w.moved.push([h, h.parent, h.skeleton]); f.group.add(h); h.bind(f.skeleton, new THREE.Matrix4()); } for (const o of f.cut.hats) { w.moved.push([o, o.parent, null]); f.group.add(o); o.matrixAutoUpdate = false; f.att.push(o); if (o.userData.cover !== undefined) m.gear.helm = o; } return w; });
    this.was = this.men.map(m => { const f = m.fig; return { p: f.wp.map(v => v.clone()), q: f.wq.map(v => v.clone()), vis: f.group.visible, cut: f.cut, lost: f.lost, bl: f.bl, clear: f.clear, uh: f.uSkin?.uHelm?.value, hh: f.hideHair, hb: f.hideBeard, att: f.att.map(o => o.visible), net: m.net && { p: m.net.c.p.slice(), v: m.net.c.mesh.visible }, coil: m.coil?.visible, uc: f.uSkin?.uCut?.value.clone(), ul: f.uSkin?.uLop?.value.clone() }; });
    this.props = M.props.list.map(r => ({ r, p: r.o.position.clone(), q: r.o.quaternion.clone(), v: r.o.visible, late: r.sk || had && !had.has(r) })); this.cam = { p: M.cp.clone(), l: M.cl.clone(), f: M.fov }; this.g = { dof: engine.grade.dof, hurt: engine.grade.hurt }; const X = M.fx; this.run = [X.jets, X.pools]; X.jets = []; X.pools = []; this.next(); } // wounds still running wait their turn
  dry() { const X = this.M.fx; for (const j of X.jets) if (j.st) { j.st.live = 0; j.st.t = 0; j.st.life = 1; } X.jets = []; X.pools = []; }
  next() { this.i++; const c = this.clips[this.i]; if (!c) { this.end(); return; } this.dry(); this.t = c.F[0].t; this.k = 0; this.e = 0; this.cold = true; this.pass = 0; this.angle(c, 0); this.on(c, this.i); }
  again() { const c = this.clips[this.i]; this.dry(); this.pass++; this.t = Math.max(c.F[0].t, c.T - .75); this.k = 0; this.e = c.E.findIndex(e => e.t >= this.t); if (this.e < 0) this.e = c.E.length; this.cold = true; this.angle(c, this.pass); }
  at(c, t) { const F = c.F; let k = 0; while (k < F.length - 2 && F[k + 1].t <= t) k++; return F[k]; }
  spot(F, m, out) { const i = this.men.indexOf(m), f = m.fig, o = f.D.bi.pelvis * 7, b = F.men[i].b; return out.set(b[o], b[o + 1], b[o + 2]); }
  angle(c, pass) { // the clearest side to see it from: inside the ring, nobody and no post in the way, his chest rather than his back
    const F = this.at(c, c.T), A = this.spot(F, c.by, V()), B = this.spot(F, c.to, V()), m = A.clone().lerp(B, .5), ax = Math.atan2(B.x - A.x, B.z - A.z), d = Math.hypot(B.x - A.x, B.z - A.z), r = (pass ? 2.05 : 2.55) + d * .55, [bx, bz] = this.M.bounds; let best = null;
    for (const o of [1.35, -1.35, .85, -.85, 1.95, -1.95, 2.5, -2.5]) { const an = ax + o, x = m.x + Math.sin(an) * r, z = m.z + Math.cos(an) * r, e = Math.hypot(x / (bx + .2), z / (bz + .2)); let s = 1 - Math.abs(Math.abs(o) - 1.35) * .5 - Math.max(0, e - 1) * 12 + (o > 0 ? .12 : 0); if (pass && this.side && Math.sign(o) === this.side) s -= .6; const block = (px, pz, w) => { const u = clamp(((px - x) * (m.x - x) + (pz - z) * (m.z - z)) / (r * r)), D = Math.hypot(x + (m.x - x) * u - px, z + (m.z - z) * u - pz); if (u < .9 && D < w) s -= 3 * (1 - D / w) + 1; }; for (const q of this.M.shell.posts || []) block(q.x, q.z, (q.r || .15) + .3); this.men.forEach((k, i) => { if (k !== c.by && k !== c.to && F.men[i].vis) { this.spot(F, k, p0); block(p0.x, p0.z, .55); } }); if (!best || s > best.s) best = { s, an, o }; }
    this.side = Math.sign(best.o); this.an = best.an; this.r = r; this.h = pass ? .55 : 1.0; this.turn = this.side * (pass ? -.30 : .42); this.cut = true;
  }
  show(F0, F1, u, dt) {
    this.men.forEach((m, i) => { const f = m.fig, R = F0.men[i], S = F1.men[i], a = R.b, b = S.vis && R.vis ? S.b : R.b; f.group.visible = R.vis; if (!R.vis) return; f.cut = f.lost = f.bl = null; f.clear = false; f.clearW = 0; if (this.was[i].cut && f.uSkin.uCut) f.uSkin.uCut.value.set(0, 0); if (this.was[i].lost && f.uSkin.uLop) f.uSkin.uLop.value.set(0, 0, 0, 0);
      for (let k = 0, o = 0; k < f.nb; k++, o += 7) { f.wp[k].set(lerp(a[o], b[o], u), lerp(a[o + 1], b[o + 1], u), lerp(a[o + 2], b[o + 2], u)); f.wq[k].set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]).slerp(q0.set(b[o + 3], b[o + 4], b[o + 5], b[o + 6]), u); }
      if (R.uh !== undefined) f.uSkin.uHelm.value = R.uh; f.hideHair = R.hh; f.hideBeard = R.hb; f.finish(dt); capsules(f); for (const o of f.att) o.visible = R.att.has(o);
      SLOTS.forEach((k, j) => { const g = m.gear?.[k], r = g ? null : this.props.find(q => q.r.key === k && q.r.man === m)?.r; if (!g && !r) return; const A = R.g[j], B = S.has[j] ? S.g[j] : A, M4 = one; for (let n = 0; n < 16; n++) M4.elements[n] = lerp(A[n], B[n], u); if (g) { g.visible = !!R.has[j]; g.matrix.copy(M4); g.matrixWorldNeedsUpdate = true; } else { r.o.visible = !!R.has[j]; M4.decompose(r.o.position, r.o.quaternion, s0); } });
      if (m.net) { const n = m.net.c; n.mesh.visible = !!R.net; if (R.net) { n.p.set(R.net); n.sync(); } } if (m.coil) m.coil.visible = !!R.coil;
      for (const q of m.flaps || []) { if (this.cold) q.reset?.(); q.update(dt); } if (m.trails) { const G = m.gear; for (const [g, sp, t, on] of [[G.weapon, G.weaponSpec, m.trails[0], R.tr[0]], [G.off, G.offSpec, m.trails[1], R.tr[1]]]) { if (!g || !sp || this.cold) { t.mesh.visible = false; if (this.cold) t.h.length = 0; continue; } t.on = on; t.push(p0.set(0, sp.reach * .45, 0).applyMatrix4(g.matrix), p1.set(0, sp.reach, 0).applyMatrix4(g.matrix), dt); } } });
    if (this.cold) for (const q of this.props) if (!q.r.key) q.r.o.visible = !q.late; this.cold = false;
  }
  update(rdt) {
    const M = this.M, c = this.clips[this.i], F = c.F, z = F[F.length - 1].t, near = smooth(c.T - .42, c.T - .10, this.t) * (1 - smooth(c.T + .22, c.T + .75, this.t)), sp = lerp(.85, this.pass ? .16 : .24, near), dt = rdt * sp; this.t += dt; this.sp = sp;
    if (this.t >= z || this.pass && this.t > c.T + .55) { if (c.top >= 200 && !this.pass) this.again(); else { this.next(); } if (this.over) return; return this.update(1e-4); }
    while (this.k < F.length - 2 && F[this.k + 1].t <= this.t) this.k++; const A = F[this.k], B = F[this.k + 1]; this.show(A, B, clamp((this.t - A.t) / Math.max(1e-4, B.t - A.t)), dt);
    while (this.e < c.E.length && c.E[this.e].t <= this.t) { const e = c.E[this.e++]; if (e.k === 'sfx') M.sfx(...e.a); else if (M.opt.blood || !['blood', 'spurt'].includes(e.k)) M.fx[e.k](...e.a.map(copy)); }
    const K = this.keys, d = (a, b) => (K.has(a) ? 1 : 0) - (K.has(b) ? 1 : 0), o = this.off; o.a += (d('KeyD', 'KeyA') + d('ArrowRight', 'ArrowLeft')) * rdt * 1.5; o.r = clamp(o.r + (d('KeyS', 'KeyW') + d('ArrowDown', 'ArrowUp')) * rdt * 1.6, -1.1, 3);
    this.spot(A, c.by, p0); this.spot(A, c.to, p1); const m = V().addVectors(p0, p1).multiplyScalar(.5), wide = Math.max(0, p0.distanceTo(p1) - 1.6), u = clamp((this.t - F[0].t) / (z - F[0].t)), an = this.an + this.turn * (u - .5) + o.a, r = this.r + wide * .7 - .35 * near + o.r, cp = V(m.x + Math.sin(an) * r, this.h + .15 * u, m.z + Math.cos(an) * r), cl = V(m.x, clamp(m.y + .12, .45, 1.25), m.z), [bx, bz] = M.bounds, e = Math.hypot(cp.x / (bx + .3), cp.z / (bz + .3)); if (e > 1) { cp.x /= e; cp.z /= e; }
    const k = this.cut ? 1 : 1 - Math.exp(-8 * rdt); this.cut = false; M.cp.lerp(cp, k); M.cl.lerp(cl, k); const C = M.cam; C.position.copy(M.cp); C.fov = damp(C.fov, this.pass ? 34 : 38, k === 1 ? 999 : 6, rdt); if (engine.w < engine.h) C.fov = Math.min(74, C.fov * 1.6); C.lookAt(M.cl); C.updateProjectionMatrix(); C.updateMatrixWorld();
    M.fx.update(dt); M.arena.update(rdt * .6, m); const g = engine.grade; g.hurt = 0; g.dof = damp(g.dof, .75, 6, rdt); g.focus = damp(g.focus, C.position.distanceTo(M.cl), 9, rdt); g.desat = damp(g.desat, .10, 4, rdt); return sp;
  }
  end() { if (this.over) return; this.over = true; const M = this.M; this.dry(); [M.fx.jets, M.fx.pools] = this.run; for (const w of this.heads) { for (const [o, p, sk] of w.moved) { p.add(o); if (sk) o.bind(sk, new THREE.Matrix4()); else o.matrixAutoUpdate = true; } w.f.att = w.att; w.m.gear.helm = w.helm; } this.men.forEach((m, i) => { const f = m.fig, w = this.was[i]; f.group.visible = w.vis; f.cut = w.cut; f.lost = w.lost; f.bl = w.bl; f.clear = w.clear; if (w.uh !== undefined) f.uSkin.uHelm.value = w.uh; f.hideHair = w.hh; f.hideBeard = w.hb; if (w.uc) f.uSkin.uCut.value.copy(w.uc); if (w.ul) f.uSkin.uLop.value.copy(w.ul); w.p.forEach((v, k) => f.wp[k].copy(v)); w.q.forEach((v, k) => f.wq[k].copy(v)); f.finish(0); f.att.forEach((o, k) => { o.visible = w.att[k] ?? true; }); if (w.net) { m.net.c.p.set(w.net.p); m.net.c.mesh.visible = w.net.v; m.net.c.sync(); } if (m.coil) m.coil.visible = w.coil; for (const t of m.trails || []) { t.on = 0; t.h.length = 0; t.mesh.visible = false; } for (const q of m.flaps || []) q.reset?.(); });
    for (const q of this.props) { q.r.o.position.copy(q.p); q.r.o.quaternion.copy(q.q); q.r.o.visible = q.v; } M.cp.copy(this.cam.p); M.cl.copy(this.cam.l); M.fov = this.cam.f; engine.grade.hurt = this.g.hurt; M.replay = null; this.on(null); }
}
// a frozen moment to walk around in, from the pause menu
export class Look {
  constructor(M) { this.M = M; const m = V().addVectors(M.p.pos, M.f.pos).multiplyScalar(.5); this.c = m.setY(1.0); const d = V().subVectors(M.cam.position, m); this.an = Math.atan2(d.x, d.z); this.r = clamp(Math.hypot(d.x, d.z), 1.7, 6); this.h = clamp(M.cam.position.y, .2, 4); this.was = [M.cam.position.clone(), M.cam.quaternion.clone(), M.cam.fov, engine.grade.dof, engine.grade.quiet]; this.keys = new Set(); this.s = [this.an, this.r, this.h]; }
  update(rdt) { const K = this.keys, d = (a, b, c, e) => ((K.has(a) || K.has(c)) ? 1 : 0) - ((K.has(b) || K.has(e)) ? 1 : 0), M = this.M, C = M.cam; this.an += d('KeyD', 'KeyA', 'ArrowRight', 'ArrowLeft') * rdt * 1.4; this.r = clamp(this.r + d('KeyS', 'KeyW', 'ArrowDown', 'ArrowUp') * rdt * 2.4, 1.7, 7); this.h = clamp(this.h + d('KeyE', 'KeyQ') * rdt * 1.4, .15, 4.2); const s = this.s, k = 1 - Math.exp(-7 * rdt); s[0] += (this.an - s[0]) * k; s[1] += (this.r - s[1]) * k; s[2] += (this.h - s[2]) * k;
    const x = this.c.x + Math.sin(s[0]) * s[1], z = this.c.z + Math.cos(s[0]) * s[1], [bx, bz] = M.bounds, e = Math.max(1, Math.hypot(x / (bx + .3), z / (bz + .3))); C.position.set(x / e, s[2], z / e); C.fov = 42; C.lookAt(this.c.x, lerp(1.15, .85, clamp(s[2] / 3)), this.c.z); C.updateProjectionMatrix(); C.updateMatrixWorld(); engine.grade.focus = C.position.distanceTo(this.c); engine.grade.dof = .55; engine.grade.quiet = 0; }
  end() { const C = this.M.cam, w = this.was; C.position.copy(w[0]); C.quaternion.copy(w[1]); C.fov = w[2]; engine.grade.dof = w[3]; engine.grade.quiet = w[4]; C.updateProjectionMatrix(); C.updateMatrixWorld(); }
}
