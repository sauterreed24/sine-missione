// A posable human: numeric pose in, analytic IK, foot planting, additive springs, skin matrices out.
import * as THREE from 'three';
import { V, clamp, lerp, damp, smooth, aimQuat, wrapPi, TAU, DEG } from './util.js';
import { bodyData, buildShape, skinGeometry, skinMaterial, eyeMaterial, hairGeometry, hairMaterial } from './body.js';
import { engine } from './engine.js';
// ---- pose layout. Hands are given relative to their own shoulder, x outward, in arm lengths. d = where the blade points, k = where the knuckles (edge / shield face) point.
export const F = {}; let _n = 0;
for (const k of ['hx', 'hy', 'hz', 'hYaw', 'hPitch', 'hRoll', 'cYaw', 'cPitch', 'cRoll', 'nYaw', 'nPitch', 'nRoll', 'rx', 'ry', 'rz', 'rdx', 'rdy', 'rdz', 'rkx', 'rky', 'rkz', 'rel', 'rcurl', 'lx', 'ly', 'lz', 'ldx', 'ldy', 'ldz', 'lkx', 'lky', 'lkz', 'lel', 'lcurl', 'lfx', 'lfz', 'lfa', 'lfy', 'rfx', 'rfz', 'rfa', 'rfy', 'two', 'tw', 'look', 'snarl', 'shout', 'spin', 'toeL', 'toeR', 'point']) F[k] = _n++;
export const NF = _n;
export function pose(base, o) { const p = new Float32Array(NF); if (base) p.set(base); for (const k in o) { const v = o[k]; if (k === 'r') { p[F.rx] = v[0]; p[F.ry] = v[1]; p[F.rz] = v[2]; } else if (k === 'rd') { p[F.rdx] = v[0]; p[F.rdy] = v[1]; p[F.rdz] = v[2]; } else if (k === 'rk') { p[F.rkx] = v[0]; p[F.rky] = v[1]; p[F.rkz] = v[2]; } else if (k === 'l') { p[F.lx] = v[0]; p[F.ly] = v[1]; p[F.lz] = v[2]; } else if (k === 'ld') { p[F.ldx] = v[0]; p[F.ldy] = v[1]; p[F.ldz] = v[2]; } else if (k === 'lk') { p[F.lkx] = v[0]; p[F.lky] = v[1]; p[F.lkz] = v[2]; } else if (k === 'lf') { p[F.lfx] = v[0]; p[F.lfz] = v[1]; p[F.lfa] = v[2] || 0; } else if (k === 'rf') { p[F.rfx] = v[0]; p[F.rfz] = v[1]; p[F.rfa] = v[2] || 0; } else if (F[k] === undefined) throw new Error('pose field ' + k); else p[F[k]] = v; } return p; }
export const mixPose = (a, b, t, out) => { for (let i = 0; i < NF; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };
const UP = V(0, 1, 0), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), t6 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
const euler = (y, p, r, q) => q.setFromEuler(e1.set(p, y, r, 'YXZ'));
let uid = 0;
export class Figure {
  constructor(look, opt = {}) {
    const D = bodyData(); this.D = D; this.id = uid++; this.opt = opt; this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; const n = this.nb = D.bones.length;
    this.wp = Array.from({ length: n }, () => V()); this.wq = Array.from({ length: n }, () => new THREE.Quaternion());
    const bones = Array.from({ length: n }, () => new THREE.Bone()); const sk = this.skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); sk.update = () => { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; };
    this.pos = V(); this.yaw = 0; this.vel = V(); this.pose = new Float32Array(NF); this.feet = [0, 1].map(() => ({ p: V(), y: 0, from: V(), fy: 0, to: V(), ty: 0, t: 1, d: .2, lift: 0, h: .06, roll: 0 })); this.phase = 0; this.bob = 0; this.lookAt = null; this.headQ = new THREE.Quaternion(); this.fl = { a: V(), v: V(), p: V(), pv: V() }; this.breath = Math.random() * 9; this.fatigue = 0; this.expr = [0, 0, 0]; this.blink = 1 + Math.random() * 3; this.att = []; this.ragdoll = null; this.elev = 0;
    this.gripR = V(); this.gripL = V(); this.weaponDir = V(); this.handQ = [new THREE.Quaternion(), new THREE.Quaternion()];
    this.setLook(look);
  }
  setLook(look) {
    this.look = look; const D = this.D, sh = this.shape = buildShape(look), j = sh.j, first = !this.skin; if (this.skin) { this.skin.geometry.dispose(); }
    const geo = skinGeometry(sh); if (first) { this.skin = this.addSkinned(geo, [skinMaterial(look), eyeMaterial(look.eyeCol), new THREE.MeshStandardMaterial({ color: '#cbbd9c', roughness: .35 })]); this.skin.castShadow = this.skin.receiveShadow = true; } else { this.skin.geometry = geo; this.skin.updateMorphTargets(); }
    const M = this.skin.material, u = M[0].userData.u; M[0].color.set(look.skin); M[1].userData.u.uIris.value.set(look.eyeCol || '#4a2f18'); this.uSkin = u; u.uHair.value.set(look.hairCol); u.uTat.value = look.tattoo || 0; u.uTatC.value.set(look.tatCol || '#1c2f3f'); u.uSweat.value = look.oil ?? .35;
    (look.scars || []).slice(0, 10).forEach((s, i) => { u.uS.value[i].set(s[0], s[1], s[2], s[6]); u.uSd.value[i].set(s[3], s[4], s[5], s[7]); });
    this.setHair(look); this.bind();
  }
  addSkinned(geo, mat) { const m = new THREE.SkinnedMesh(geo, mat); m.bindMode = 'detached'; m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = true; m.receiveShadow = true; this.group.add(m); return m; }
  setHair(look) {
    for (const h of this.hair || []) { this.group.remove(h); h.geometry.dispose(); h.material.dispose(); } this.hair = []; const u = this.uSkin, L = engine.q?.shells || 9, st = HAIR[look.hair] || HAIR.cropped, bd = BEARD[look.beard] || BEARD.none;
    u.uScalp.value = st.paint; u.uBeard.value = bd.paint; u.uMus.value = bd.mus ? .9 : 0; if (this.opt.noHair) return;
    if (st.len) { const m = this.addSkinned(hairGeometry(this.shape, 'hair', Math.ceil(L * (st.lay || 1))), hairMaterial({ ...st, col: look.hairCol, which: 'hair' })); m.castShadow = false; m.isHair = true; this.hair.push(m); }
    if (bd.len) { const m = this.addSkinned(hairGeometry(this.shape, 'beard', Math.ceil(L * .8)), hairMaterial({ ...bd, col: look.hairCol, which: 'beard' })); m.castShadow = false; m.isBeard = true; this.hair.push(m); }
    if (st.knot) { const g = new THREE.TorusKnotGeometry(.017, .0095, 64, 8, 2, 3); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: look.hairCol, roughness: .7 })); const c = this.shape.j.crown; m.position.set(st.knot[0], st.knot[1], st.knot[2]).add(c); this.attach(m, 'head'); m.isHair = true; this.hair.push(m); }
  }
  attach(obj, bone) { obj.userData.bone = this.D.bi[bone]; obj.userData.local = null; obj.updateMatrix(); obj.userData.local = obj.matrix.clone(); obj.matrixAutoUpdate = false; this.group.add(obj); this.att.push(obj); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); return obj; }
  detach(obj) { this.group.remove(obj); this.att = this.att.filter(x => x !== obj); }
  bind() {
    const j = this.shape.j, J = this.J = this.D.bones.map(n => j[n]); this.B = {};
    for (const s of 'lr') { const S = j['upperarm_' + s], E = j['lowerarm_' + s], W = j['hand_' + s], a = E.clone().sub(S), b = W.clone().sub(E), ax = a.clone().cross(b).normalize();
      const g = j['index_01_' + s].clone().sub(j['pinky_01_' + s]).normalize(), f = j['middle_01_' + s].clone().sub(W); const fd = f.clone().addScaledVector(g, -f.dot(g)).normalize(); const tip = j['tip_middle_' + s].clone().sub(j['middle_01_' + s]); const pn = tip.addScaledVector(fd, -tip.dot(fd)); pn.addScaledVector(g, -pn.dot(g)).normalize();
      const G = j['index_01_' + s].clone().add(j['pinky_01_' + s]).multiplyScalar(.5).addScaledVector(pn, .030).addScaledVector(fd, -.004).sub(W);
      const H = j['thigh_' + s], K = j['calf_' + s], A = j['foot_' + s], T = j['ball_' + s], u = K.clone().sub(H), l = A.clone().sub(K); const kx = V(1, 0, 0);
      this.B[s] = { a, b, la: a.length(), lb: b.length(), ax, g, fd, pn, G, curlAx: fd.clone().cross(pn).normalize(), u, l, lu: u.length(), ll: l.length(), kx, ankle: A.y, foot: T.clone().sub(A) }; }
    this.armLen = this.B.l.la + this.B.l.lb; this.legLen = this.B.l.lu + this.B.l.ll; this.hipH = j.pelvis.y; this.fingers = {}; for (const s of 'lr') this.fingers[s] = ['thumb', 'index', 'middle', 'ring', 'pinky'].map(f => [1, 2, 3].map(i => this.D.bi[`${f}_0${i}_${s}`]));
    this.thumbAx = {}; for (const s of 'lr') { const b = this.B[s], a = j['thumb_01_' + s], t = j['thumb_03_' + s].clone().sub(a).normalize(); const goal = b.pn.clone().multiplyScalar(.9).addScaledVector(b.g, -.75).addScaledVector(b.fd, .25).normalize(), g2 = b.g.clone().multiplyScalar(-.6).addScaledVector(b.fd, .75).addScaledVector(b.pn, .2).normalize(); this.thumbAx[s] = [t.clone().cross(goal).normalize(), t.clone().cross(g2).normalize()]; }
    this.anchor = V().addVectors(j.thigh_l, j.thigh_r).multiplyScalar(.5);
  }
  place(p, yaw) { this.pos.copy(p); this.yaw = yaw; this.feet.forEach((f, i) => { f.t = 1; this.home(i, f.p); f.y = yaw; }); this.fresh = true; }
  home(i, out) { const p = this.pose, x = i ? -p[F.rfx] : p[F.lfx], z = (i ? p[F.rfz] : p[F.lfz]) * (this.zk ?? 1), c = Math.cos(this.yaw), s = Math.sin(this.yaw); return out.set(this.pos.x + x * c + z * s, 0, this.pos.z - x * s + z * c); }
  step(dt) { // foot planting: feet stay put in the world and step when the body leaves them behind
    const p = this.pose, sp = Math.hypot(this.vel.x, this.vel.z), h = V(), run = smooth(2.6, 4.6, sp); this.run = run; this.zk = this.rooted ? 1 : damp(this.zk ?? 1, 1 - Math.max(run * .9, Math.abs(this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw)) > .5 ? clamp(sp / 3) * .55 : 0), 9, dt);
    // one stride: phase 0 = the left foot leaves the ground. A relaxed walk takes long slow steps, a fighting shuffle short quick ones.
    const wt = this.gait = damp(this.gait || 0, this.walking ? 1 : 0, 6, dt), ahead = sp > .05 ? (this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw)) / sp : 0;
    if (sp > .35 && !this.rooted) { const f = lerp(lerp(.95 + .28 * sp, .95 + .11 * sp, run), .60 + .34 * sp, wt), sw = lerp(lerp(.46, .64, run), .40, wt), hs = clamp(ahead) * Math.max(wt, run * .8, .35); this.phase = (this.phase + f * dt) % 1;
      for (let i = 0; i < 2; i++) { const ft = this.feet[i], ph = (this.phase + i * .5) % 1; this.home(i, h);
        if (ph < sw) { if (!ft.sw) { ft.sw = true; ft.from.copy(ft.p); ft.fy = ft.y; ft.r0 = ft.roll; } const u = ph / sw, e = u * u * (3 - 2 * u), rem = (1 - u) * sw / f + (1 - sw) / f * lerp(.45, .36, run); ft.u = u; h.x += this.vel.x * rem; h.z += this.vel.z * rem; ft.p.lerpVectors(ft.from, h, e); ft.y = ft.fy + wrapPi(this.yaw + this.fa(i) - ft.fy) * e; ft.lift = Math.sin(Math.PI * Math.min(1, u * 1.06)) * lerp(lerp(.07, .035, wt), .22, run); const pk = lerp(.45, .95, hs) + run * .3; ft.roll = u < .22 ? lerp(ft.r0 || 0, pk, u / .22) : u < .7 ? lerp(pk, -.05, smooth(.22, .7, u)) : lerp(-.05, -.30 * hs * (1 - run * .7), smooth(.7, 1, u)); if (this.onStep && u > .9 && !ft.dn) { ft.dn = true; this.onStep(ft.p, sp); } }
        else { ft.sw = false; ft.dn = false; const u = (ph - sw) / (1 - sw); ft.lift = damp(ft.lift, 0, 40, dt); ft.roll = u < .35 ? damp(ft.roll, 0, 22, dt) : smooth(lerp(.62, .5, run), 1.02, u) * .85 * hs; ft.t = 1; if (ft.p.distanceTo(h) > .95) { ft.from.copy(ft.p); ft.p.lerp(h, .3); } } }
      const st = TAU * (this.phase - sw / 2); this.gL = -Math.cos(TAU * (this.phase + .5 - sw)); this.bob = damp(this.bob, run > .5 ? -Math.cos(st * 2) * .030 * run - .03 * run : Math.cos(st * 2) * lerp(.010, .016, wt) - .006, 24, dt); this.swayX = damp(this.swayX || 0, -Math.cos(st) * lerp(.018, .030, wt) * (1 - run * .6), 24, dt); this.swayYaw = damp(this.swayYaw || 0, -this.gL * ahead * lerp(.08, .13, Math.max(wt, run)) * smooth(0, 1.6, sp), 24, dt); this.swayR = damp(this.swayR || 0, Math.cos(st) * .045 * Math.max(wt, run * .6), 24, dt);
    } else { const b = this.feet; this.gL = damp(this.gL || 0, 0, 8, dt); this.swayR = damp(this.swayR || 0, 0, 8, dt); this.bob = damp(this.bob, 0, 8, dt); this.swayX = damp(this.swayX || 0, 0, 8, dt); this.swayYaw = damp(this.swayYaw || 0, 0, 8, dt); for (let i = 0; i < 2; i++) { const ft = b[i], o = b[1 - i]; ft.sw = false; this.home(i, h); const ta = this.yaw + this.fa(i); if (ft.t < 1) { ft.t = Math.min(1, ft.t + dt / ft.d); const e = smooth(0, 1, ft.t); ft.to.lerp(h, .35); ft.p.lerpVectors(ft.from, ft.to, e); ft.y = ft.fy + wrapPi(ta - ft.fy) * e; ft.lift = Math.sin(Math.PI * ft.t) * ft.h; ft.roll = Math.sin(Math.PI * ft.t) * .25; if (ft.t >= 1 && this.onStep) this.onStep(ft.p, ft.stomp || 0); } else { ft.lift = damp(ft.lift, 0, 25, dt); ft.roll = damp(ft.roll, 0, 16, dt); const er = Math.hypot(ft.p.x - h.x, ft.p.z - h.z), ea = Math.abs(wrapPi(ft.y - ta)); if ((er > .075 || ea > .4) && (o.t >= 1 || er > .45)) { const oe = this.home(1 - i, t6).distanceTo(o.p); if (er >= oe - .02 || o.t < 1) { ft.t = 0; ft.from.copy(ft.p); ft.fy = ft.y; ft.to.copy(h); ft.d = clamp(.28 - er * .36, .10, .25); ft.h = clamp(er * .28, .03, .13); ft.stomp = er * 3; } } } } }
  }
  fa(i) { const p = this.pose, a = i ? -p[F.rfa] : p[F.lfa]; return a; }
  impulse(dir, power) { const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), x = dir.x * c + dir.z * s, z = -dir.x * s + dir.z * c; this.fl.v.x += z * power; this.fl.v.z += -x * power; this.fl.v.y += (Math.random() - .5) * power * .9; this.fl.pv.addScaledVector(dir, power * .10); }
  update(dt) {
    if (this.ragdoll) { this.ragdoll.apply(this); this.finish(dt); return; }
    if (this.fresh) { this.fresh = false; } if (!this.airborne) this.step(dt);
    const p = this.pose, f = this.fl, B = this.B, j = this.shape.j, W = this.wp, Q = this.wq, bi = this.D.bi;
    for (const [a, v] of [[f.a, f.v], [f.p, f.pv]]) { v.addScaledVector(a, -190 * dt); v.multiplyScalar(Math.exp(-15 * dt)); a.addScaledVector(v, dt); }
    f.a.clampLength(0, .9); f.p.clampLength(0, .3); this.breath += dt * (1.6 + this.fatigue * 4.5); const br = Math.sin(this.breath) * (.012 + this.fatigue * .035);
    euler(this.yaw + p[F.spin], 0, 0, q1); const rq = this.rootQ || (this.rootQ = new THREE.Quaternion()); rq.copy(q1);
    const hq = Q[bi.pelvis]; euler(p[F.hYaw] + (this.swayYaw || 0), p[F.hPitch] + f.a.x * .35 + (this.lean?.z || 0), p[F.hRoll] + (this.swayR || 0) + f.a.z * .35 + (this.lean?.x || 0), q2); hq.copy(rq).multiply(q2);
    const hip = this.hip || (this.hip = V()); hip.set(p[F.hx] + this.swayX, 0, p[F.hz]).applyQuaternion(rq); let hy = this.anchor.y + p[F.hy] + this.bob + this.elev; hip.x += this.pos.x + f.p.x; hip.z += this.pos.z + f.p.z;
    // drop the hips until both feet can be reached
    for (let i = 0; i < 2; i++) { const s = i ? 'r' : 'l', ft = this.feet[i], b = B[s]; t1.subVectors(j['thigh_' + s], this.anchor).applyQuaternion(hq); const dx = hip.x + t1.x - ft.p.x, dz = hip.z + t1.z - ft.p.z, R = (b.lu + b.ll) * .985, dh = Math.sqrt(Math.max(.05, R * R - Math.min(R * R * .9, dx * dx + dz * dz))); const fy = this.footY(i, ft) + this.elev; const lim = hip.y0 = this.anchor.y + p[F.hy] - .11; if (!this.airborne && !ft.sw) { const need = lim - fy - b.ankle + t1.y, far = Math.sqrt(Math.max(.01, R * R - need * need)), cur = Math.hypot(dx, dz); if (cur > far) { const k = 1 - far / cur; ft.p.x += dx * k; ft.p.z += dz * k; ft.roll = Math.max(ft.roll, .3); } }
      if (!this.airborne) hy = Math.min(hy, fy + b.ankle + Math.max(0, Math.sin(ft.roll)) * b.foot.length() * .9 + dh - t1.y + (ft.sw ? .05 + (1 - smooth(.6, 1, ft.u)) * .4 : ft.lift > .02 ? .08 : 0)); }
    this.hipY = this.hipY === undefined || this.snap ? hy : damp(this.hipY, hy, 26, dt); hip.y = this.hipY;
    W[bi.pelvis].subVectors(j.pelvis, this.anchor).applyQuaternion(hq).add(hip);
    const cy = p[F.cYaw] - (this.swayYaw || 0) * 1.6 + f.a.y * .8, cp = p[F.cPitch] + f.a.x * .8 + br, cr = p[F.cRoll] - (this.swayR || 0) * 1.3 + f.a.z * .8; let pq = hq, pn = 'pelvis';
    ['spine_01', 'spine_02', 'spine_03'].forEach((n, i) => { const w = [.28, .36, .36][i]; euler(cy * w, cp * w, cr * w, q2); const i2 = bi[n]; W[i2].subVectors(j[n], j[pn]).applyQuaternion(pq).add(W[bi[pn]]); Q[i2].copy(pq).multiply(q2); pq = Q[i2]; pn = n; });
    // head: blend of pose and gaze
    const cq = Q[bi.spine_03]; W[bi.neck_01].subVectors(j.neck_01, j.spine_03).applyQuaternion(cq).add(W[bi.spine_03]);
    euler(p[F.nYaw], p[F.nPitch], p[F.nRoll], q2); q3.copy(rq).multiply(q2); if (this.lookAt && p[F.look] > .01) { t1.copy(this.lookAt).sub(W[bi.neck_01]); t1.y -= .1; let a = wrapPi(Math.atan2(t1.x, t1.z) - this.yaw - p[F.spin]), b = -Math.atan2(t1.y, Math.hypot(t1.x, t1.z)); a = clamp(a, -1.25, 1.25); b = clamp(b, -.7, .7); euler(a + p[F.nYaw], b + p[F.nPitch], p[F.nRoll], q2); q1.copy(rq).multiply(q2); q3.slerp(q1, p[F.look]); }
    euler(f.a.y * 1.3, f.a.x * 1.2, f.a.z * 1.2, q2); q3.multiply(q2); if (this.snap) this.headQ.copy(q3); else this.headQ.slerp(q3, 1 - Math.exp(-18 * dt)); Q[bi.neck_01].copy(cq).slerp(this.headQ, .42); W[bi.head].subVectors(j.head, j.neck_01).applyQuaternion(Q[bi.neck_01]).add(W[bi.neck_01]); Q[bi.head].copy(this.headQ);
    // arms
    euler(f.a.y * .5, f.a.x * .55, f.a.z * .55, q2); const sway = this.sway || (this.sway = new THREE.Quaternion()); sway.copy(rq).multiply(q2);
    this.arm('r', p[F.rx], p[F.ry], p[F.rz], p[F.rdx], p[F.rdy], p[F.rdz], p[F.rkx], p[F.rky], p[F.rkz], p[F.rel], p[F.rcurl], sway, null);
    let ov = null; if (p[F.two] > .01) { t6.copy(this.weaponDir).multiplyScalar(p[F.tw]).add(this.gripR); ov = t6; }
    this.arm('l', p[F.lx], p[F.ly], p[F.lz], p[F.ldx], p[F.ldy], p[F.ldz], p[F.lkx], p[F.lky], p[F.lkz], p[F.lel], p[F.lcurl], sway, ov, p[F.two], p[F.point]);
    for (let i = 0; i < 2; i++) this.leg(i ? 'r' : 'l', this.feet[i], i ? p[F.toeR] : p[F.toeL], i);
    this.snap = false; this.finish(dt);
  }
  footY(i, ft) { return ft.lift + Math.max(0, i ? this.pose[F.rfy] : this.pose[F.lfy]); }
  shoulder(s, reach) { // clavicle follows the reach a little
    const j = this.shape.j, bi = this.D.bi, W = this.wp, Q = this.wq, cl = 'clavicle_' + s, cq = Q[bi.spine_03], c = bi[cl]; W[c].subVectors(j[cl], j.spine_03).applyQuaternion(cq).add(W[bi.spine_03]); t1.subVectors(j['upperarm_' + s], j[cl]).applyQuaternion(cq); t2.copy(t1); const L = t1.length(); if (reach) { t3.copy(reach).sub(W[c]).normalize(); t2.normalize().addScaledVector(t3, .26).normalize().multiplyScalar(L); } q1.setFromUnitVectors(t3.copy(t1).normalize(), t4.copy(t2).normalize()); Q[c].copy(q1).multiply(cq); return W[bi['upperarm_' + s]].copy(t2).add(W[c]); }
  arm(s, x, y, z, dx, dy, dz, kx, ky, kz, el, curl, rq, override, ow = 1, point = 0) {
    const m = s === 'r' ? -1 : 1, b = this.B[s], bi = this.D.bi, W = this.wp, Q = this.wq, L = this.armLen; const sh0 = this.shoulder(s, null), tg = s === 'r' ? this.gripR : this.gripL;
    tg.set(x * m, y, z).multiplyScalar(L).applyQuaternion(rq).add(sh0); const d = V(dx * m, dy, dz); if (d.lengthSq() < .01) d.set(0, 1, 0); d.normalize().applyQuaternion(rq); const k = V(kx * m, ky, kz).applyQuaternion(rq); if (override) { tg.lerp(override, ow); const wd = t5.copy(this.weaponDir); if (ow > .5) { d.copy(wd); k.set(0, 0, 0); } }
    const S = this.shoulder(s, tg); const pole = V((.45 + el * .9) * m, -1 + el * 1.25, -.55 + el * .1).applyQuaternion(rq).normalize(); const wrist = V().copy(tg), hq = this.handQ[s === 'r' ? 0 : 1], E = V(), fore = V(), n = V();
    for (let it = 0; it < 3; it++) { n.subVectors(wrist, S); let D = n.length(); const mx = (b.la + b.lb) * .998; if (D > mx) { wrist.copy(S).addScaledVector(n, mx / D); D = mx; n.subVectors(wrist, S); } n.normalize(); const pa = (b.la * b.la - b.lb * b.lb + D * D) / (2 * D), h = Math.sqrt(Math.max(0, b.la * b.la - pa * pa)); t1.copy(pole).addScaledVector(n, -pole.dot(n)).normalize(); E.copy(S).addScaledVector(n, pa).addScaledVector(t1, h); fore.subVectors(wrist, E).normalize();
      t2.copy(fore).addScaledVector(UP, -.3 - .8 * smooth(.7, .95, Math.abs(fore.dot(d)))); t2.multiplyScalar(Math.max(.02, 1 - k.length())).add(k); aimQuat(b.g, b.fd, d, t2, hq); if (it < 2) wrist.copy(tg).sub(t3.copy(b.G).applyQuaternion(hq)); }
    if (s === 'r') this.weaponDir.copy(d); tg.copy(t3.copy(b.G).applyQuaternion(hq)).add(wrist);
    this.setArm(s, S, E, wrist, t4.crossVectors(t1, n).normalize(), hq, curl, point);
  }
  setArm(s, S, E, H, axis, hq, curl, point = 0) {
    const b = this.B[s], bi = this.D.bi, W = this.wp, Q = this.wq, ua = bi['upperarm_' + s], ut = bi['upperarm_tw_' + s], la = bi['lowerarm_' + s], lt = bi['lowerarm_tw_' + s], h = bi['hand_' + s], ax = V().copy(axis);
    W[ua].copy(S); const ud = V().subVectors(E, S), ld = V().subVectors(H, E); aimQuat(b.a, b.ax, ud, ax, Q[ua]); W[la].copy(E); aimQuat(b.b, b.ax, ld, ax, Q[la]);
    // shoulder end of the arm swings without rolling
    const cq = Q[bi['clavicle_' + s]]; W[ut].copy(S); t1.copy(b.a).normalize().applyQuaternion(cq); q1.setFromUnitVectors(t1, t2.copy(ud).normalize()); q1.multiply(cq); Q[ut].copy(q1).slerp(Q[ua], .35);
    // forearm twist follows the hand
    W[h].copy(H); Q[h].copy(hq); W[lt].copy(E); q1.copy(Q[la]).invert().multiply(hq); const a = t1.copy(b.b).normalize(), pr = q1.x * a.x + q1.y * a.y + q1.z * a.z; let tw = 2 * Math.atan2(pr, q1.w); tw = clamp(wrapPi(tw), -2.4, 2.4); q2.setFromAxisAngle(a, tw * .92); Q[lt].copy(Q[la]).multiply(q2);
    const j = this.shape.j; this.fingers[s].forEach((f, fi) => { let pq = hq, pp = H, pj = j['hand_' + s]; const c = fi ? (fi === 1 ? curl * (1 - point) : curl) : s === 'r' && this.thumb ? curl * (1 - 1.15 * this.thumb) : curl; f.forEach((i, k) => { const J = this.J[i]; W[i].subVectors(J, pj).applyQuaternion(pq).add(pp); const ang = fi ? c * [1.12, 1.45, .85][k] : c * [.25, .55, .75][k]; if (fi) q2.setFromAxisAngle(b.curlAx, ang); else { const T = this.thumbAx[s]; q2.setFromAxisAngle(T[k ? 1 : 0], c * [.62, .75, .8][k]); } Q[i].copy(pq).multiply(q2); pq = Q[i]; pp = W[i]; pj = J; }); });
  }
  leg(s, ft, toe, i) {
    const b = this.B[s], j = this.shape.j, bi = this.D.bi, W = this.wp, Q = this.wq, hq = Q[bi.pelvis]; const S = V().subVectors(j['thigh_' + s], j.pelvis).applyQuaternion(hq).add(W[bi.pelvis]);
    const pitch = ft.roll + toe, fq = q3.setFromEuler(e1.set(pitch, ft.y, 0, 'YXZ')); const heel = Math.max(0, pitch) * b.foot.length() * .9; const A = V(ft.p.x, this.footY(i, ft) + b.ankle + heel + this.elev, ft.p.z); if (this.airborne) { t1.set(ft.p.x - this.pos.x, 0, ft.p.z - this.pos.z); }
    if (pitch > .05) { t1.set(0, 0, 1).applyAxisAngle(UP, ft.y); A.addScaledVector(t1, (1 - Math.cos(pitch)) * b.foot.length() * .5); }
    const n = V().subVectors(A, S); let D = n.length(), mx = (b.lu + b.ll) * .9985; if (D > mx) { A.copy(S).addScaledVector(n, mx / D); D = mx; n.subVectors(A, S); } n.normalize(); const pole = V(Math.sin(ft.y) * .75 + Math.sin(this.yaw) * .35, .12, Math.cos(ft.y) * .75 + Math.cos(this.yaw) * .35); const pa = (b.lu * b.lu - b.ll * b.ll + D * D) / (2 * D), h = Math.sqrt(Math.max(0, b.lu * b.lu - pa * pa)); t1.copy(pole).addScaledVector(n, -pole.dot(n)).normalize(); const K = V().copy(S).addScaledVector(n, pa).addScaledVector(t1, h);
    this.setLeg(s, S, K, A, t2.crossVectors(n, t1).normalize().negate(), fq, -Math.max(0, pitch) * .95);
  }
  setLeg(s, S, K, A, axis, fq, toeBend) { const b = this.B[s], bi = this.D.bi, W = this.wp, Q = this.wq, th = bi['thigh_' + s], tt = bi['thigh_tw_' + s], c = bi['calf_' + s], f = bi['foot_' + s], bl = bi['ball_' + s], ax = V().copy(axis), u = V().subVectors(K, S), l = V().subVectors(A, K); W[th].copy(S); aimQuat(b.u, b.kx, u, ax, Q[th]); W[c].copy(K); aimQuat(b.l, b.kx, l, ax, Q[c]); W[tt].copy(S); t1.copy(b.u).normalize().applyQuaternion(Q[bi.pelvis]); q1.setFromUnitVectors(t1, t2.copy(u).normalize()).multiply(Q[bi.pelvis]); Q[tt].copy(q1).slerp(Q[th], .4); W[f].copy(A); Q[f].copy(fq); W[bl].copy(b.foot).applyQuaternion(fq).add(A); q2.setFromAxisAngle(t1.set(1, 0, 0), toeBend); Q[bl].copy(fq).multiply(q2); }
  saveBlend(d) { this.bl = { p: this.wp.map(v => v.clone()), q: this.wq.map(v => v.clone()), t: 0, d }; }
  finish(dt) {
    if (this.bl && !this.ragdoll) { const b = this.bl; b.t += dt; const k = smooth(0, 1, b.t / b.d); if (k >= 1) this.bl = null; else for (let i = 0; i < this.nb; i++) { this.wp[i].lerpVectors(b.p[i], this.wp[i], k); q1.copy(this.wq[i]); this.wq[i].copy(b.q[i]).slerp(q1, k); } }
    const a = this.skeleton.boneMatrices, W = this.wp, Q = this.wq, J = this.J;
    for (let i = 0; i < this.nb; i++) { const q = Q[i], x = q.x, y = q.y, z = q.z, w = q.w, p = W[i], b = J[i], o = i * 16; const m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y + z * w), m2 = 2 * (x * z - y * w), m4 = 2 * (x * y - z * w), m5 = 1 - 2 * (x * x + z * z), m6 = 2 * (y * z + x * w), m8 = 2 * (x * z + y * w), m9 = 2 * (y * z - x * w), m10 = 1 - 2 * (x * x + y * y); a[o] = m0; a[o + 1] = m1; a[o + 2] = m2; a[o + 3] = 0; a[o + 4] = m4; a[o + 5] = m5; a[o + 6] = m6; a[o + 7] = 0; a[o + 8] = m8; a[o + 9] = m9; a[o + 10] = m10; a[o + 11] = 0; a[o + 12] = p.x - (m0 * b.x + m4 * b.y + m8 * b.z); a[o + 13] = p.y - (m1 * b.x + m5 * b.y + m9 * b.z); a[o + 14] = p.z - (m2 * b.x + m6 * b.y + m10 * b.z); a[o + 15] = 1; }
    if (this.cut) { const h = this.D.bi.head, o = h * 16, c = this.pointOn('neck_01', t2.subVectors(J[h], J[this.D.bi.neck_01]).multiplyScalar(.18).clone(), t1), b = J[h]; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) a[o + i * 4 + k] *= .02; for (let k = 0; k < 3; k++) a[o + 12 + k] = (k ? k > 1 ? c.z : c.y : c.x) - (a[o + k] * b.x + a[o + 4 + k] * b.y + a[o + 8 + k] * b.z); }
    for (const o of this.att) { M.fromArray(a, o.userData.bone * 16); o.matrix.multiplyMatrices(M, o.userData.local); o.matrixWorldNeedsUpdate = true; }
    const p = this.pose, mi = this.skin.morphTargetInfluences; this.blink -= dt; if (this.blink < -.13) this.blink = 1.5 + Math.random() * 4; const bl = this.dead ? .85 : this.blink < 0 ? Math.sin(-this.blink / .13 * Math.PI) : 0; const pain = this.pain || 0; if (this.pain) this.pain = Math.max(0, this.pain - dt * 1.6);
    this.expr[1] = damp(this.expr[1], clamp(p[F.snarl] + pain), 14, dt); this.expr[2] = damp(this.expr[2], clamp(p[F.shout] + pain * .5), 16, dt); if (mi) { mi[0] = clamp(bl); mi[1] = this.expr[1]; mi[2] = this.expr[2]; }
    for (const h of this.hair) if (h.isBeard) h.visible = this.expr[2] < .55 && !this.hideBeard; else if (h.isHair) h.visible = !this.hideHair;
  }
  bone(n, out = V()) { return out.copy(this.wp[this.D.bi[n]]); }
  pointOn(n, off, out = V()) { const i = this.D.bi[n]; return out.copy(off).applyQuaternion(this.wq[i]).add(this.wp[i]); }
  // the head comes off: this body keeps a closed stump, and a loose head is handed back for the world to throw about
  sever() {
    if (this.cut) return null; const bi = this.D.bi, H = bi.head, N = bi.neck_01, J = this.J, at = J[N].clone().lerp(J[H], .55), c = this.shape.j.crown.clone().add(J[H]).multiplyScalar(.5), n = this.nb, bones = Array.from({ length: n }, () => new THREE.Bone()), sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); sk.update = () => { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; };
    const cut2 = J[N].clone().lerp(J[H], 1.02), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { if (i === H) m.makeTranslation(-c.x, -c.y, -c.z); else m.makeScale(.02, .02, .02).setPosition(cut2.x - c.x - J[i].x * .02, cut2.y - c.y - J[i].y * .02, cut2.z - c.z - J[i].z * .02); m.toArray(sk.boneMatrices, i * 16); }
    const g = new THREE.Group(), src = this.skin, mats = src.material.slice(), u0 = this.uSkin; mats[0] = skinMaterial(this.look); mats[0].color.copy(src.material[0].color); Object.assign(mats[0].userData.u, u0, { uCut: { value: new THREE.Vector2(-1, 0) } });
    const put = (ge, mt) => { const s = new THREE.SkinnedMesh(ge, mt); s.bindMode = 'detached'; s.bind(sk, new THREE.Matrix4()); s.castShadow = s.receiveShadow = true; g.add(s); return s; }; const s = put(src.geometry, mats); s.morphTargetInfluences = src.morphTargetInfluences.slice(); s.morphTargetInfluences[0] = .55; s.morphTargetInfluences[2] = .45;
    for (const h of this.hair) { if (h.isSkinnedMesh) { this.group.remove(h); h.bind(sk, new THREE.Matrix4()); g.add(h); } } const T = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z); for (const o of this.att.filter(x => x.userData.bone === H)) { this.detach(o); m.multiplyMatrices(T, o.userData.local); m.decompose(o.position, o.quaternion, o.scale); o.matrixAutoUpdate = true; g.add(o); } this.hair = [];
    const y0 = this.refOf(this.pointOn('neck_01', V().subVectors(at, J[N]))).y; u0.uCut.value.set(1, y0); mats[0].userData.u.uCut.value.set(-1, y0 + .008); this.cut = { at }; const M0 = new THREE.Matrix4().compose(this.pointOn('head', V().subVectors(c, J[H])), this.wq[H], V(1, 1, 1)); return { obj: g, matrix: M0, skeleton: sk };
  }
  stump(out = V()) { return this.pointOn('neck_01', out.subVectors(this.cut.at, this.J[this.D.bi.neck_01]).clone(), out); }
  gash(world, dir, len, wd) { const p = this.refOf(world), q = this.refOf(V().copy(world).addScaledVector(dir, .06)), d = q.sub(p); if (d.lengthSq() < 1e-6) d.set(1, 0, 0); d.normalize(); const u = this.uSkin, k = this.gi = ((this.gi ?? -1) + 1) % 6; u.uG.value[k].set(p.x, p.y, p.z, len * (.4 + .6 * (this.goreK ?? 1))); u.uGd.value[k].set(d.x, d.y, d.z, wd); }
  wound(world, size) { const r = this.refOf(world), u = this.uSkin.uW.value, k = this.wi = ((this.wi ?? -1) + 1) % u.length; u[k].set(r.x, r.y, r.z, size * (this.goreK ?? 1)); return r; }
  refOf(world) { // world position to reference-body space, so blood sticks to the skin
    let best = null, bd = 1e9; const P = V(); for (const n of ['head', 'spine_03', 'spine_01', 'pelvis', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r']) { const i = this.D.bi[n]; const d = P.copy(world).distanceTo(this.wp[i]) + (n === 'head' ? -.05 : 0); if (d < bd) { bd = d; best = i; } }
    const loc = P.copy(world).sub(this.wp[best]).applyQuaternion(q1.copy(this.wq[best]).invert()).add(this.J[best]); const S = this.shape, D = this.D; let bi = 0, b2 = 1e9; for (let v = 0; v < 13380; v += 2) { const d = (S.P[v * 3] - loc.x) ** 2 + (S.P[v * 3 + 1] - loc.y) ** 2 + (S.P[v * 3 + 2] - loc.z) ** 2; if (d < b2) { b2 = d; bi = v; } }
    return V(D.ref[bi * 3], D.ref[bi * 3 + 1], D.ref[bi * 3 + 2]); }
  clean() { this.uSkin.uW.value.forEach(w => w.set(0, -9, 0, 0)); this.uSkin.uG.value.forEach(w => w.set(0, -9, 0, 0)); this.uSkin.uDirt.value = .12; this.wi = -1; }
  dispose() { this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.skeleton.dispose(); this.group.removeFromParent(); }
}
const M = new THREE.Matrix4();
export const HAIR = {
  bald: { name: 'Shaved', paint: .28, len: 0 }, cropped: { name: 'Cropped', paint: 1, len: .009, freq: 620, comb: [0, -.2, .5] }, caesar: { name: 'Combed forward', paint: 1, len: .02, freq: 520, comb: [0, -.55, .75], curl: .25 }, curled: { name: 'Curled', paint: 1, len: .03, curl: 1, freq: 420, comb: [0, -.1, 0] },
  limed: { name: 'Limed mane', paint: 1, len: .05, curl: .3, freq: 300, comb: [0, -.55, -1.9], tip: '#e8dcc0', lay: 1.5 }, knot: { name: 'Suebian knot', paint: 1, len: .014, freq: 560, comb: [-.7, .15, -.2], knot: [-.062, -.045, .012] }, long: { name: 'Long, tied back', paint: 1, len: .05, curl: .35, freq: 380, comb: [0, -.95, -.7], lay: 1.3, knot: [0, -.10, -.105] }, wool: { name: 'Dense coils', paint: 1, len: .036, curl: 1, freq: 520, comb: [0, 0, 0] },
};
export const BEARD = { none: { name: 'Clean shaven', paint: .18 }, stubble: { name: 'Stubble', paint: .62 }, short: { name: 'Short beard', paint: 1, len: .009, freq: 620, comb: [0, -.5, .2] }, full: { name: 'Full beard', paint: 1, len: .028, curl: .8, freq: 480, comb: [0, -.9, .25] }, moustache: { name: 'Gallic moustache', paint: .3, mus: 1, len: .018, freq: 560, comb: [0, -1.1, .3] } };
