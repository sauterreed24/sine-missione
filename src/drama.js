// Scenes between the fights: people in a real place who talk, move and are cut like a film. The words live in story.js.
import * as THREE from 'three';
import { V, clamp, lerp, damp, dampAngle, smooth, wrapPi, TAU, esc } from './util.js';
import { engine } from './engine.js';
import { SKIES, setLight, captureEnv, stoneMat, sandMat, Build, flames, rimU, Arena } from './arena.js';
import { FX, Floor } from './fx.js';
import { Flap, capsules } from './physics.js';
import { Figure, pose, F, NF } from './figure.js';
import { STANCES, POSES } from './moves.js';
import { dress } from './gear.js';
import { calm, strideOver } from './match.js';
import { Ludus } from './ludus.js';
import { Camp } from './camps.js';
import { Civic } from './people.js';
import { lookFor, kitFor } from './roster.js';
import { CLASSES, TOUR } from './data.js';
import { audio } from './audio.js';
import { keyOf, sceneFile, temperOf } from './speech.js';
import { feel, lips, mienOf } from './faces.js';
import { voiceOf } from './voices.js';
import { mood } from './banter.js';
const C = c => new THREE.Color(c), UP = V(0, 1, 0), t1 = V(), t2 = V(), t3 = V();
// ---- the people of the story
const scar = n => Array.from({ length: n }, (_, i) => { const a = i * 2.1 + .4; return [Math.sin(i * 7.3) * .15, .2 + (i * .117 % .36), .14, Math.cos(a), Math.sin(a), .1, .034 + (i % 3) * .012, .0046]; });
export const PEOPLE = {
  naso: { n: 'Naso', civic: { toga: '#e9dfc8', trim: '#6e2136', look: { skin: '#cf9d7e', hair: 'caesar', hairCol: '#5f5547', mass: 1, muscle: .12, age: .9, height: .34, build: { sh: -.022, ar: .92, wa: 1.06, ne: 1.05 }, face: { cheek: .7, jawW: .5, noseW: .3, lips: .2 } } } },
  ursio: { n: 'Ursio', look: { skin: '#a9714c', hair: 'cropped', hairCol: '#8b857b', beard: 'full', muscle: .86, mass: .74, definition: .42, height: .6, age: .95, oil: .2, eyeCol: '#5b6a70', scars: scar(9), face: { browD: .7, noseHump: .6, jawW: .5 }, build: { sh: .02, ch: 1.06, wa: 1.08, ne: 1.16, ar: 1.05, fo: 1.08 } }, kit: { weapon: 'rudis', cloth: '#5a4632', linen: '#b7a889', trim: 'iron', body: 'none' }, len: .52, patch: 1 },
  vitalis: { n: 'Vitalis', look: { skin: '#c1906c', hair: 'curled', hairCol: '#2a1b12', beard: 'none', muscle: .22, mass: .12, definition: .3, height: .28, age: .16, oil: .1, eyeCol: '#4a3018', face: { eyeS: .6, noseL: .5, jawW: -.5, chinH: -.2 }, build: { sh: -.012, ch: .92, ar: .84, th: .9, ne: .92, fo: .92, ca: .94 } }, kit: { body: 'tunic', linen: '#a89a7c', cloth: '#8c7f63', trim: 'iron' }, len: .4 },
  melitta: { n: 'Melitta', civic: { shawl: '#4b5a4a', tunic: '#bfae8c', trim: '#4b5a4a', len: .92, look: { sex: 'f', skin: '#b98058', hair: 'bun', hairCol: '#2b1c14', mass: .42, muscle: .3, age: .5, height: .34 } } },
  guard: { n: 'Guard', civic: { guard: 1, tunic: '#6b2b22', trim: '#c8a24a', look: { skin: '#b17a55', hair: 'cropped', hairCol: '#2a1b12', muscle: .7, mass: .6, age: .4 } } },
  titus: { n: 'Titus', civic: { toga: '#5a1f49', trim: '#c79a3a', wreath: 1, look: { skin: '#cf9d7e', hair: 'curled', hairCol: '#5a3a20', mass: .82, muscle: .5, age: .5, height: .42, face: { jawW: .6, cheek: .4 } } } },
  mute: { n: '', civic: { tunic: '#7d6f56', trim: '#4a3a2a', look: { hair: 'cropped', hairCol: '#2a1b12', mass: .5, age: .5 } } },
};
// right-hand gestures on top of whatever the body is doing; long ones are held until the line ends
const G = {
  open: [{ r: [.40, -.40, .50], rd: [.95, .15, .25], rk: [0, -.9, .3], rcurl: .15, cYaw: -.06 }, 1.5],
  both: [{ r: [.42, -.40, .46], rd: [.95, .15, .25], rk: [0, -.9, .3], rcurl: .15, l: [.42, -.42, .44], ld: [-.95, .15, .25], lk: [0, -.9, .3], lcurl: .15 }, 1.6],
  point: [{ r: [.10, -.10, .86], rd: [-.15, .95, .1], rk: [.2, .1, .95], rcurl: 1.1, point: 1, cYaw: .14, hz: .03 }, 1.3],
  self: [{ r: [-.24, -.30, .34], rd: [-.75, .55, .1], rk: [0, .1, 1], rcurl: .35 }, 1.4],
  fist: [{ r: [.24, -.18, .48], rd: [-.3, .95, .1], rk: [.1, .1, 1], rcurl: 1.4, snarl: .4 }, 1.0],
  up: [{ r: [.30, .40, .55], rd: [-.1, .9, .3], rk: [.4, .1, .9], rcurl: .3, nPitch: -.1 }, 1.5],
  away: [{ r: [.66, -.42, .24], rd: [.5, .1, .8], rk: [.5, -.6, .3], rcurl: .3, cYaw: -.16, nYaw: .22 }, 1.4],
  chin: [{ r: [-.10, .02, .36], rd: [-.45, .85, .1], rk: [0, 0, 1], rcurl: 1.0, nPitch: .08 }, 2.2],
  nod: [{ nPitch: .24 }, .5], shake: [{ nPitch: .10, nYaw: .3 }, .6], bow: [{ cPitch: .30, nPitch: .28 }, 1.3],
  cross: [{ r: [-.25, -.42, .38], rd: [.2, 1, .2], l: [-.22, -.46, .46], ld: [.2, 1, .2], rcurl: .5, lcurl: .5, cPitch: -.05 }, 99],
  raise: [{ r: [.30, .80, .50], rd: [0, .85, .5], rk: [0, -.3, .9], nPitch: -.12 }, 2.2],
  give: [{ r: [.08, -.22, .82], rd: [.9, .2, .1], rk: [0, -.95, .2], rcurl: .5, hz: .05, cPitch: .10 }, 2.4],
  lean: [{ cPitch: .16, hz: .08, nPitch: -.05 }, 99], hang: [{ cPitch: .22, nPitch: .42, look: 0 }, 99],
};
const BASE = {
  stand: f => pose(calm(f), f.gear?.weaponSpec ? POSES.idleA : { r: [.22, -.94, .10], rd: [.1, -.3, .9], rk: [.9, 0, .1], l: [.22, -.94, .10], ld: [-.1, -.3, .9], lk: [.9, 0, .1], rcurl: .55, lcurl: .55, lf: [.13, .06, .3], rf: [.13, -.04, .34], hYaw: -.10 }),
  cross: f => pose(calm(f), POSES.armsCrossed), kneel: f => pose(calm(f), { ...POSES.kneel, shout: 0, snarl: 0 }), bowed: f => pose(calm(f), POSES.bowed),
  sit: f => pose(calm(f), { hYaw: 0, hy: -.47, hz: -.04, cPitch: .20, nPitch: -.02, two: 0, lf: [.17, .42, .14], rf: [.17, .36, .18], r: [.14, -.70, .52], rd: [-.6, .2, .7], rk: [.2, .9, .3], l: [.14, -.70, .52], ld: [.6, .2, .7], lk: [.2, .9, .3], rcurl: .7, lcurl: .7 }),
  floor: f => pose(calm(f), { hYaw: 0, hy: -.80, hz: -.05, hPitch: -.10, cPitch: .30, nPitch: .04, two: 0, lf: [.18, .50, .14], rf: [.18, .44, .18], r: [.16, -.42, .62], rd: [-.6, .2, .7], rk: [.2, .9, .3], l: [.16, -.42, .62], ld: [.6, .2, .7], lk: [.2, .9, .3], rcurl: .8, lcurl: .8 }),
  judge: f => pose(calm(f), POSES.judge), planted: f => pose(calm(f), POSES.planted), salute: f => pose(calm(f), POSES.salute),
};
class Actor {
  constructor(D, id, o) { // o {at:[x,z], yaw, pose, helm, arms}
    const P = o.who || PEOPLE[id]; this.D = D; this.id = id; this.n = P?.n ?? ''; this.o = o; this.k = 0; this.talkT = 0; this.g = null; this.T = new Float32Array(NF); this.seed = id.charCodeAt(0) * 1.7 + id.length; const at = o.at || [0, 0];
    if (P?.civic) { this.c = new Civic(D.scene, { shadow: 1, ...P.civic, ...o.civic, look: { ...P.civic.look, ...o.civic?.look } }, [at[0], o.y || 0, at[1]], o.yaw || 0); this.f = this.c.fig; this.f.elev = o.y || 0; this.flaps = this.c.flap ? [this.c.flap] : []; this.rest = this.c.tg; }
    else { const f = this.f = new Figure({ sex: 'm', tattoo: 0, ancestry: [1, 0, 0], face: {}, scars: [], oil: .3, ...P.look }, { lo: 1 }), k = { helm: 'none', cloth: '#8a7a5a', trim: 'bronze', ...P.kit, ...o.kit }; dress(f, k); D.scene.add(f.group); const c = { col: k.body === 'tunic' ? k.linen : k.cloth, trim: k.trimCol || '#c9b07a', pattern: k.clothPat, cut: k.cut }; if (P.len) { c.len = P.len; c.flare = .22; c.pad = .03; c.dip = 0; } this.flaps = [new Flap(f, c)]; f.place(V(at[0], 0, at[1]), o.yaw || 0); f.elev = o.y || 0; if (P.patch) this.patch(f); }
    this.f.group.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); this.setBase(o.pose); this.f.pose.set(this.base); this.f.snap = true; this.f.lookAt = V(0, 1.6, 0); this.look = V(0, 1.6, 0);
  }
  // a leather patch over the eye he lost
  patch(f) { const j = f.shape.j, e = j.eye_l, g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#1d1410', roughness: .8 }); const p = new THREE.Mesh(new THREE.SphereGeometry(.0215, 14, 10), m); p.scale.set(1.05, .9, .42); p.position.set(e.x, e.y, e.z + .009); g.add(p); const b = new THREE.Mesh(new THREE.TorusGeometry(.089, .0028, 5, 44), m); b.scale.set(.90, 1.13, 1.5); b.rotation.set(Math.PI / 2 - .22, .30, 0); b.position.set(0, e.y + .018, e.z - .078); g.add(b); f.attach(g, 'head'); }
  setBase(p) { this.pn = p || 'stand'; this.base = this.c && !BASE[p]?.length ? this.rest : (this.c && !['sit', 'kneel', 'floor'].includes(this.pn)) ? this.rest : BASE[this.pn](this.f); }
  gesture(n) { const q = G[n]; if (!q) return; this.g = { o: this.arms(pose(this.base, q[0]), q[0]), d: q[1], t: 0, n }; }
  arms(p) { return p; }
  walk(x, z, yaw, sp = 1.25) { this.to = { x, z, yaw, sp }; }
  update(dt, foe) {
    const f = this.f, T = this.T, D = this.D, t = D.t + this.seed; T.set(this.base); f.walking = false;
    if (this.g) { const g = this.g; g.t += dt; const k = Math.min(smooth(0, .28, g.t), 1 - smooth(g.d, g.d + .4, g.t)); if (g.n === 'shake') { T[F.nYaw] += Math.sin(g.t * 11) * .2 * k; } else for (let i = 0; i < NF; i++) T[i] += (g.o[i] - T[i]) * k; if (g.t > g.d + .4) this.g = null; }
    T[F.cPitch] += Math.sin(t * 1.5) * .010; T[F.hx] += Math.sin(t * .43) * .013; T[F.hYaw] += Math.sin(t * .31) * .03; T[F.nPitch] += Math.sin(t * .37) * .025; T[F.nYaw] += Math.sin(t * .29) * .04;
    // the mouth works while the words appear
    if (this.talkT > 0) { this.talkT -= dt; const q = Math.abs(Math.sin(t * 9.2)) * .55 + Math.abs(Math.sin(t * 5.3 + 1)) * .45, w = .5 + .5 * Math.sin(t * 1.9); T[F.shout] = Math.max(T[F.shout], .06 + .30 * q * (.55 + .45 * w)); T[F.nPitch] += Math.sin(t * 3.1) * .030; T[F.ry] += Math.sin(t * 2.3) * .035; T[F.cYaw] += Math.sin(t * 1.3) * .03; }
    if (this.to) { const g = this.to, dx = g.x - f.pos.x, dz = g.z - f.pos.z, d = Math.hypot(dx, dz), v = Math.min(g.sp, d * 2.4); if (d > .05) { f.vel.lerp(t1.set(dx / d * v, 0, dz / d * v), 1 - Math.exp(-6 * dt)); if (d > .3) f.yaw = dampAngle(f.yaw, Math.atan2(dx, dz), 6, dt); f.pos.addScaledVector(f.vel, dt); strideOver(f, this.base, T, t); } else { f.vel.set(0, 0, 0); this.yaw = g.yaw ?? null; this.to = null; } }
    else { f.vel.multiplyScalar(Math.exp(-9 * dt)); const want = this.yaw ?? (foe && this.pn !== 'sit' && this.pn !== 'floor' && !this.o.fix ? Math.atan2(foe.f.pos.x - f.pos.x, foe.f.pos.z - f.pos.z) : null); if (want !== null && want !== undefined) { const d = Math.abs(wrapPi(want - f.yaw)); if (d > .55) this.turn = 1; else if (d < .12) this.turn = 0; if (this.turn) f.yaw = dampAngle(f.yaw, want, 3.2, dt); } }
    if (this.S) { if (this.S.off) { this.S = null; f.talk = null; } else if (f.talk) { lips(f.talk, this.S, audio.at(this.S)); T[F.nPitch] += f.talk.beat * .03; T[F.nYaw] += Math.sin(t * 2.1) * .02; } }
    const k = 1 - Math.exp(-7 * dt); for (let i = 0; i < NF; i++) f.pose[i] += (T[i] - f.pose[i]) * k;
    if (foe && foe !== this) { foe.head(t2); this.look.lerp(t2, 1 - Math.exp(-5 * dt)); } f.lookAt.copy(this.look); f.update(dt); capsules(f); this.flaps.forEach(x => x.update(dt));
  }
  head(out) { return this.f.bone('head', out); }
  dispose() { if (this.c) this.c.dispose(); else { this.flaps.forEach(x => x.dispose()); this.f.dispose(); } }
}
// ---- places
const NIGHT = { ...SKIES.night, az: 128, el: 40, I: 2.5, hemi: 1.25, exp: 1.5, torch: 0, fogD: .010 };
SKIES.ludusN = NIGHT; SKIES.cell = { ...SKIES.night, az: 152, el: 38, I: 7.0, sun: '#a9c2ee', hemi: .85, exp: 1.75, torch: 0, fogD: .001, stars: 1, bloom: .9, shafts: 0 }; SKIES.dawn = { ...SKIES.gold, az: 100, el: 11, I: 4.0, exp: 1.32, sun: '#ffb27a', hor: '#f3bd98', sky: '#5d79a8', cloud: .55, fogD: .012, fog: '#c9ab9a', shafts: .8 };
const lampMesh = (sc, p, sz = 1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.055, .035, .035, 14), new THREE.MeshStandardMaterial({ color: '#8a4e2c', roughness: .85 })); m.position.set(p[0], p[1], p[2]); m.castShadow = false; sc.add(m); const fl = flames([V(p[0] + .03, p[1] + .02, p[2])], .16 * sz); sc.add(fl); const L = new THREE.PointLight('#ff9a48', 3.2 * sz, 7, 1.7); L.position.set(p[0] + .03, p[1] + .16, p[2]); sc.add(L); return { fl, L, i: L.intensity }; };
class Yard { // the school itself, by day, at first light or by night
  constructor(D, sky) { const c = D.ctx; this.L = new Ludus(c.look, c.kit, c.cls, c.statue, c.way, sky); this.scene = this.L.scene; this.light = this.L.light; this.L.fig.group.visible = false; this.lamps = []; this.b = [-9, 9, -7, 9]; if (sky !== 'ludus') { this.L.hush(true); if (sky === 'ludusN') for (const p of [[-3.4, 2.05, -2.6], [3.9, 2.05, -3.4]]) this.lamps.push(lampMesh(this.scene, p, 2.6)); } this.c = V(0, 0, 0); }
  update(dt, t) { this.L.life(dt); for (const l of this.lamps) { l.fl.material.uniforms.time.value = t; l.L.intensity = l.i * (.86 + .14 * Math.sin(t * 11 + l.i) * Math.sin(t * 7.3)); } }
  dispose() { this.L.dispose(); }
}
class Cell { // a room for two under the portico: one grate, one lamp, two shelves of stone to sleep on
  constructor() {
    const S = this.S = SKIES.cell, sc = this.scene = new THREE.Scene(); rimU.uRim.value.set(900, 900, 0, 0); rimU.uOcu.value.w = 0; this.floor = new Floor(16, 512); this.light = setLight(sc, S, { r: 4, band: '#2a2c36' }); const st = new Build(), X = 1.75, Z = 1.9, H = 2.5, w = C('#8f8474'), d = C('#6f6657'), q = (a, b, c, e, col, u, v) => st.quad(a, b, c, e, col, 0, 0, u, v);
    q([-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z], C('#5e564a'), X * 2, Z * 2); q([-X, H, -Z], [X, H, -Z], [X, H, Z], [-X, H, Z], d, X * 2, Z * 2); q([-X, 0, Z], [-X, 0, -Z], [-X, H, -Z], [-X, H, Z], w, Z * 2, H); q([X, 0, -Z], [X, 0, Z], [X, H, Z], [X, H, -Z], w, Z * 2, H);
    // back wall with the opening the moon comes through
    const wx = .42, y0 = 1.62, y1 = 2.18; q([-X, 0, -Z], [X, 0, -Z], [X, y0, -Z], [-X, y0, -Z], w, X * 2, y0); q([-X, y1, -Z], [X, y1, -Z], [X, H, -Z], [-X, H, -Z], w, X * 2, H - y1); q([-X, y0, -Z], [-wx, y0, -Z], [-wx, y1, -Z], [-X, y1, -Z], w, X - wx, y1 - y0); q([wx, y0, -Z], [X, y0, -Z], [X, y1, -Z], [wx, y1, -Z], w, X - wx, y1 - y0); const o = -Z - .32; q([-wx, y0, -Z], [wx, y0, -Z], [wx, y0, o], [-wx, y0, o], d, wx * 2, .3); q([-wx, y1, o], [wx, y1, o], [wx, y1, -Z], [-wx, y1, -Z], d, wx * 2, .3); q([-wx, y0, o], [-wx, y0, -Z], [-wx, y1, -Z], [-wx, y1, o], d, .3, .5); q([wx, y0, -Z], [wx, y0, o], [wx, y1, o], [wx, y1, -Z], d, .3, .5);
    // front wall with the door
    q([X, 0, Z], [.45, 0, Z], [.45, H, Z], [X, H, Z], w, X - .45, H); q([-.45, 0, Z], [-X, 0, Z], [-X, H, Z], [-.45, H, Z], w, X - .45, H); q([.45, 2.0, Z], [-.45, 2.0, Z], [-.45, H, Z], [.45, H, Z], w, .9, .5); st.box(-X + .36, 0, -.45, .72, .46, 2.5, 0, C('#7d7363')); st.box(X - .36, 0, -.45, .72, .46, 2.5, 0, C('#7d7363'));
    const m = new THREE.Mesh(st.geo(), stoneMat({ course: .42 })); m.castShadow = m.receiveShadow = true; sc.add(m); const iron = new THREE.MeshStandardMaterial({ color: '#2b2724', roughness: .6, metalness: .7 }), wood = new THREE.MeshStandardMaterial({ color: '#4a3524', roughness: .85 }), add = (g, mt, x, y, z) => { const e = new THREE.Mesh(g, mt); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; sc.add(e); return e; };
    for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(.013, .013, y1 - y0, 6), iron, -wx + .14 + i * .14, (y0 + y1) / 2, -Z - .1); add(new THREE.BoxGeometry(.9, 2.0, .06), wood, 0, 1.0, Z + .02); for (const y of [.4, 1.55]) add(new THREE.BoxGeometry(.9, .07, .02), iron, 0, y, Z - .02);
    for (const s of [-1, 1]) { const b = add(new THREE.BoxGeometry(.66, .07, 2.3), new THREE.MeshStandardMaterial({ color: s < 0 ? '#6b5a3e' : '#5a4c3a', roughness: 1 }), s * (X - .36), .495, -.45); b.rotation.y = s * .015; } add(new THREE.LatheGeometry([[0, 0], [.07, .01], [.10, .12], [.07, .22], [.045, .26], [.06, .30]].map(p => new THREE.Vector2(...p)), 16), new THREE.MeshStandardMaterial({ color: '#8f5636', roughness: .9 }), .72, 0, 1.35);
    this.lamps = [lampMesh(sc, [-X + .1, 1.18, 1.05], 1.9)]; this.fx = new FX(sc); this.fx.floor.dispose(); this.fx.floor = this.floor; this.light.follow(V()); captureEnv(sc, this.light, S, 1.2); sc.environmentIntensity = .8; this.b = [-1.62, 1.62, -1.72, 1.76]; this.c = V();
  }
  update(dt, t) { this.fx.update(dt); this.light.sky.material.uniforms.time.value = t; for (const l of this.lamps) { l.fl.material.uniforms.time.value = t; l.L.intensity = l.i * (.84 + .16 * Math.sin(t * 12) * Math.sin(t * 7.7)); } }
  dispose() { this.fx.dispose(); this.scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); }); this.light.rt.dispose(); this.light.sun.shadow.map?.dispose(); }
}
class Ring { // any arena of the tour, empty or full
  constructor(D, id, o) { this.D = D; const c = TOUR.find(x => x.id === id); this.city = { ...c, sky: o.sky || c.sky, crowd: o.crowd ?? .02 }; this.fl = new Floor(c.a * 2 + 1); this.A = new Arena(this.city, this.fl); this.scene = this.A.scene; this.light = this.A.light; this.light.follow(V()); captureEnv(this.scene, this.light, this.A.S); this.fx = new FX(this.scene); this.fx.floor.dispose(); this.fx.floor = this.fl; this.b = [-c.a + 1.4, c.a - 1.4, -c.b + 1.4, c.b - 1.4]; this.c = V(); this.lamps = (o.lamps || []).map(p => lampMesh(this.scene, p, p[3] || 1.6)); }
  update(dt, t) { this.fx.update(dt); this.A.update(dt, this.D.cl); for (const l of this.lamps) { l.fl.material.uniforms.time.value = t; l.L.intensity = l.i * (.86 + .14 * Math.sin(t * 11) * Math.sin(t * 6.1)); } }
  dispose() { this.fx.dispose(); this.A.dispose(); }
}
// ---- the scene
export class Drama { // sc {set, sky, cast:{id:{at,yaw,pose}}, lines:[[who,text,{cam,g,do,sfx}]], music}; ctx {me, name, root, onend, S}
  constructor(sc, ctx) {
    this.sc = sc; this.ctx = ctx; this.t = 0; this.i = -1; this.cam = new THREE.PerspectiveCamera(34, 1, .06, 900); this.cp = V(); this.cl = V(); this.sh = { t: 0 }; const [k, id] = sc.set.split(':'); this.P = k === 'cell' ? new Cell() : k === 'ring' ? new Ring(this, id, sc) : k === 'camp' ? new Camp(this, id, sc) : new Yard(this, { yard: 'ludus', dawn: 'dawn', night: 'ludusN' }[k] || 'ludus'); this.scene = this.P.scene; this.light = this.P.light; this.A = {}; this.L = [];
    for (const [q, o] of Object.entries(sc.cast)) { if (o.if && !o.if(ctx.S)) continue; /* he did not live to be here */ const a = this.A[q] = this.make(q, o), nm = o.foe ? a.n : null; a.file = sceneFile(q, nm, q === 'me' ? voiceOf({ name: ctx.name, look: ctx.look })[0] : 0); a.f.temper = q === 'me' ? mienOf(ctx.look, voiceOf({ name: ctx.name, look: ctx.look })[0]) : nm ? temperOf(nm) : { naso: 2, vitalis: 1, titus: 1, guard: 0 }[q] ?? 3; } audio.keep([...new Set(Object.values(this.A).map(a => a.file).filter(f => f !== 't-guard'))]); /* the guard never says a word */ this.lines = this.open(sc.lines); engine.setView(this.scene, this.cam); for (let i = 0; i < 30; i++) for (const a of Object.values(this.A)) a.update(1 / 30, this.other(a)); this.cutTo(this.sc.from || 'wide'); this.P.update(.016, 0);
  }
  make(id, o) {
    if (id === 'me') { const c = this.ctx, a = new Actor(this, 'me', { ...o, who: { n: c.name, look: c.look, kit: { ...c.kit, helm: 'none', weapon: o.arms ? c.kit.weapon : undefined, shield: o.arms ? c.kit.shield : undefined, off: o.arms ? c.kit.off : undefined, wooden: o.arms === 'wood' ? 1 : 0, ...(o.arms ? {} : { manica: '', greaves: {}, galerus: 0, body: 'none', pads: 0 }) } } }); return a; }
    if (o.foe) { const [cid, k] = o.foe, c = TOUR.find(x => x.id === cid), f = c.foes[k]; const K = kitFor(f, c.lvl, cid); return new Actor(this, id, { ...o, who: { n: f.name, look: lookFor(f, cid), kit: { ...K, helm: o.helm ? K.helm : 'none', weapon: o.arms ? K.weapon : undefined, shield: o.arms ? K.shield : undefined, off: o.arms ? K.off : undefined, wooden: o.arms === 'wood' ? 1 : 0, ...o.kit } } }); }
    return new Actor(this, id, o);
  }
  open(L) { const S = this.ctx.S; return L.flatMap(l => typeof l === 'function' ? this.open(l(S)) : Array.isArray(l) ? [l] : l.if ? (l.if(S) ? this.open(l.then) : this.open(l.else || [])) : [l]); } // {if, then, else} picks its lines before the scene starts
  other(a) { const w = this.w; if (w && w !== a) return w; const L = Object.values(this.A).filter(x => x !== a && x.f.group.visible); if (a === w) return this.A[this.to] && this.to !== a.id ? this.A[this.to] : this.A.me && a.id !== 'me' ? this.A.me : L[0]; return this.A.me && a.id !== 'me' ? this.A.me : L[0]; }
  say(t) { const c = this.ctx; return t.replace(/\{name\}/g, c.name).replace(/\{class\}/g, CLASSES[c.cls].en.toLowerCase()).replace(/\{home\}/g, c.home || ''); }
  start() { this.next(); }
  next() { // first press finishes the sentence, the second goes on
    if (this.ended) return; const l = this.now; if (l && this.sn < this.txt.length) { this.sn = 1e9; this.type(); return; } if (l && l.ask) return; this.i++; const n = this.lines[this.i]; if (!n) { this.end(); return; } this.play(n);
  }
  set(o) { if (o.show) for (const q of [].concat(o.show)) this.vis(this.A[q], true); if (o.hide) for (const q of [].concat(o.hide)) this.vis(this.A[q], false); if (o.go) for (const [q, p] of Object.entries(o.go)) this.A[q]?.walk(...p); if (o.pose) for (const [q, p] of Object.entries(o.pose)) this.A[q]?.setBase(p); } // who is there, and where
  play(n) {
    this.vo?.stop(.04); this.vo = null; this.pace = 0;
    this.now = n; const root = this.ctx.root; if (n.ask) { this.txt = ''; this.sn = 0; this.w = this.A.me || this.w; this.to = this.last; if (n.cam !== 0) this.cutTo(n.cam || 'me'); root.innerHTML = `<section class="talk ask"><b class="who">${esc(this.ctx.name)}</b><div class="acts">${n.ask.map((q, i) => `<button class="b q" data-a="say" data-v="${i}" ${i ? '' : 'data-f'}>${esc(this.say(q.t))}${q.w ? `<small>${esc(q.w)}</small>` : ''}</button>`).join('')}</div></section>`; return; }
    const [who, raw, o = {}] = n; const a = this.A[who]; if (o.sfx) for (const s of [].concat(o.sfx)) audio.sfx(...[].concat(s)); this.set(o); if (o.act) for (const [q, g] of Object.entries(o.act)) this.A[q]?.gesture(g); if (o.drop !== undefined) engine.grade.fade = o.drop; if (o.music) this.music = o.music; if (o.do) o.do(this);
    if (a) { this.w = a; this.last = a.id; this.to = o.to; } if (o.g && a) a.gesture(o.g); const c = o.cam || (a ? this.auto(a) : null); if (c) this.cutTo(c, a); this.txt = this.say(raw || ''); this.sn = 0; if (!this.txt) { root.innerHTML = `<section class="talk none"><div class="acts">${this.nextBtn()}</div></section>`; this.hold = o.wait ?? 1.6; return; } this.hold = 0; const q = a && audio.say(a.file, keyOf(raw), { v: 1, close: 1 }); this.vo = q; for (const x of Object.values(this.A)) x.f.talk = null; if (a) { a.S = q; a.talkT = q ? 0 : this.txt.length / 42; a.f.talk = q ? { o: 0, w: .5, shut: 1, beat: 0, loud: mood(raw) === 'loud' } : null; const md = mood(raw); feel(a.f, md === 'loud' ? 'hate' : md === 'ask' ? 'scorn' : 'cold', .45, 2.4); } this.pace = q ? Math.max(20, this.txt.length / q.d) : 0;
    root.innerHTML = `<section class="talk${a ? '' : ' tell'}">${a ? `<b class="who">${esc(o.as || a.n)}</b>` : ''}<p class="tx"><span></span><i></i></p><div class="acts">${this.nextBtn()}</div></section>`; this.el = root.querySelector('.tx'); this.type();
  }
  nextBtn() { return `<button class="b s" data-a="say" data-v="next" data-f>Next</button><button class="b q s" data-a="say" data-v="skip">Skip scene</button>`; }
  type() { if (!this.el) return; const n = Math.min(this.txt.length, Math.floor(this.sn)); if (n === this.tn && this.el._o === this.now) return; this.tn = n; this.el._o = this.now; this.el.children[0].textContent = this.txt.slice(0, n); this.el.children[1].textContent = this.txt.slice(n); if (n >= this.txt.length && this.w) this.w.talkT = 0; }
  choose(i) { const q = this.now?.ask?.[i]; if (!q) return; this.ctx.pick?.(q); const L = this.open(q.go || []); this.lines.splice(this.i + 1, 0, ...L); this.now = null; if (q.say !== 0) { this.w = this.A.me; } this.next(); }
  skip() { const n = this.lines.findIndex((l, i) => l.ask && i > this.i); if (this.now?.ask) return; if (n < 0) { this.end(); return; } for (const l of this.lines.slice(this.i + 1, n)) this.set(l[2] || {}); this.i = n - 1; this.now = null; this.next(); } // a choice is never skipped
  end() { if (this.ended) return; this.ended = true; this.vo?.stop(.1); this.ctx.root.innerHTML = ''; this.ctx.onend?.(); }
  vis(a, v) { if (!a) return; a.f.group.visible = v; a.flaps.forEach(x => { if (x.c?.mesh) x.c.mesh.visible = v; if (x.mesh) x.mesh.visible = v; }); }
  // ---- the camera: over a shoulder, close, wide; always from the same side of the two people talking
  auto(a) { const p = this.lastShot; const n = this.sn2 = (this.sn2 || 0) + 1; if (p?.who === a.id && n % 2) return null; return n % 3 === 0 ? 'over' : n % 3 === 1 ? 'close' : 'mid'; }
  cutTo(c, a = this.w || Object.values(this.A)[0]) {
    if (Array.isArray(c)) { this.sh = { k: 'fix', a: c, t: 0 }; this.frame(0, 1); this.lastShot = { who: a?.id }; return; } if (c === 'me') { a = this.A.me || a; c = 'close'; } const [kind, id] = c.split(':'); if (id && this.A[id]) a = this.A[id]; this.sh = { k: kind, who: a, foe: this.other(a), t: 0 }; this.lastShot = { who: a?.id, k: kind }; this.frame(0, 1); }
  frame(dt, snap) {
    const s = this.sh; s.t += dt; const e = engine.calm ? 0 : Math.min(s.t, 9), asp = engine.w / engine.h, far = asp < .8 ? 1.5 : 1; if (s.k === 'fix') { const c = s.a; this.cp.set(c[0], c[1], c[2]); this.cl.set(c[3], c[4], c[5]); this.fov = c[6] || 34; if (c[7]) t1.copy(this.cl).sub(this.cp).normalize(), this.cp.addScaledVector(t1, e * c[7]); }
    else {
      const a = s.who, b = s.foe || a, h = a.head(t1).clone(), g = b.head(t2).clone(); if (snap || !s.h) { s.h = h.clone(); s.g = g.clone(); } s.h.lerp(h, 1 - Math.exp(-3 * dt)); s.g.lerp(g, 1 - Math.exp(-3 * dt)); const H = s.h, Q = s.g; let dx = Q.x - H.x, dz = Q.z - H.z, d = Math.hypot(dx, dz); if (d < .2) { dx = Math.sin(a.f.yaw); dz = Math.cos(a.f.yaw); d = 1; } dx /= d; dz /= d; let nx = -dz, nz = dx; const ax = this.sc.axis || [0, 1]; if (nx * ax[0] + nz * ax[1] < 0) { nx = -nx; nz = -nz; } // the side of the line the lens stays on
      if (s.k === 'over') { const back = .62, sd = .46; this.cp.set(Q.x + dx * back + nx * sd, Math.max(Q.y, H.y) + .06, Q.z + dz * back + nz * sd); this.cl.set(H.x + nx * .10, H.y - .10, H.z + nz * .10); this.fov = 33 - e * .25; }
      else if (s.k === 'close') { const r = (1.15 - e * .012) * far; this.cp.set(H.x + (dx * .86 + nx * .5) * r, H.y - .02, H.z + (dz * .86 + nz * .5) * r); this.cl.set(H.x + dx * .05, H.y - .075, H.z + dz * .05); this.fov = 30; }
      else if (s.k === 'mid') { const r = (1.95 - e * .02) * far; this.cp.set(H.x + (dx * .70 + nx * .72) * r, H.y - .16, H.z + (dz * .70 + nz * .72) * r); this.cl.set(H.x + dx * .22, H.y - .30, H.z + dz * .22); this.fov = 33; }
      else if (s.k === 'low') { const r = 1.7 * far; this.cp.set(H.x + (dx * .8 + nx * .6) * r, .42, H.z + (dz * .8 + nz * .6) * r); this.cl.set(H.x, H.y - .28, H.z); this.fov = 40; }
      else if (s.k === 'back') { this.cp.set(H.x - dx * 1.7 + nx * .5, H.y + .10, H.z - dz * 1.7 + nz * .5); this.cl.set(Q.x, Q.y - .2, Q.z); this.fov = 36; }
      else { const r = (Math.max(2.5, d * 1.35 + 1.1) + e * .03) * far, mx = (H.x + Q.x) / 2, mz = (H.z + Q.z) / 2; this.cp.set(mx + nx * r, 1.42, mz + nz * r); this.cl.set(mx, 1.12, mz); this.fov = 37; } }
    if (!engine.calm) { this.cp.x += Math.sin(this.t * .7) * .006; this.cp.y += Math.sin(this.t * .9 + 1) * .005; } const b = this.P.b; if (s.k !== 'fix') { this.cp.x = clamp(this.cp.x, b[0], b[1]); this.cp.z = clamp(this.cp.z, b[2], b[3]); }
  }
  update(dt, rdt) {
    this.t += dt; const L = Object.values(this.A); for (const a of L) if (a.f.group.visible) a.update(dt, this.other(a)); this.P.update(dt, this.t);
    if (this.now && !this.now.ask) { if (this.txt) { if (this.sn < this.txt.length) { this.sn += rdt * (this.pace || 46); this.type(); } } else if (this.hold > 0 && (this.hold -= rdt) <= 0) this.next(); }
    this.frame(rdt); const c = this.cam; c.position.copy(this.cp); c.fov = this.fov * (engine.w < engine.h ? 1.15 : 1); c.lookAt(this.cl); if (this.now) c.setViewOffset(engine.w, engine.h, 0, engine.h * .055, engine.w, engine.h); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); const at = this.sh.who ? this.sh.who.f.pos : t3.set(this.cl.x, 0, this.cl.z); this.light.follow(this.P.c); this.light.kick(c, at); if (this.dim !== undefined || this.P.S?.stars) { this.light.rimL.intensity = .8; this.light.keyL.intensity = .35; } this.light.sky.position.copy(c.position); const g = engine.grade; g.focus = this.cp.distanceTo(this.cl); g.dof = ['close', 'over', 'mid'].includes(this.sh.k) ? .85 : .4; audio.update(rdt, { crowd: this.sc.noise || 0, wind: this.sc.wind ?? .05, music: this.music ?? this.sc.music ?? 'ludus' });
  }
  dispose() { this.ended = true; this.vo?.stop(.1); for (const a of Object.values(this.A)) a.dispose(); this.P.dispose(); }
}
