// Blood that behaves: it wells out of a wound, runs down the body whichever way the body lies, drips off what sticks out, and dries.
import * as THREE from 'three';
import { V, clamp, rand } from './util.js';
import { engine } from './engine.js';
const NONE = new THREE.DataTexture(new Uint8Array(4), 1, 1); NONE.needsUpdate = true;
export const noBlood = () => ({ value: NONE });
const topo = new WeakMap(), a = V(), b = V(), c = V(), p = V(), n = V(), e1 = V(), e2 = V(), m = V(), G = V(0, -1, 0);
// which triangle lies across each edge; worked out once for a mesh
function topology(D) {
  let T = topo.get(D); if (T) return T; const [s, k] = D.ranges.body, ix = D.idx, sr = D.src, N = k / 3, nb = new Int32Array(k).fill(-1), seen = new Map(), vt = new Int32Array(D.nb).fill(-1), S = new Int32Array(k);
  for (let i = 0; i < k; i++) { S[i] = sr[ix[s + i]]; if (vt[S[i]] < 0) vt[S[i]] = i / 3 | 0; }
  for (let t = 0; t < N; t++) for (let e = 0; e < 3; e++) { const x = S[t * 3 + (e + 1) % 3], y = S[t * 3 + (e + 2) % 3], q = x < y ? x * 262144 + y : y * 262144 + x, o = seen.get(q); if (o === undefined) seen.set(q, t * 3 + e); else { nb[t * 3 + e] = o / 3 | 0; nb[o] = t; } }
  T = { S, nb, vt, N, s }; topo.set(D, T); return T;
}
export const warmBlood = D => topology(D);
let kit = null; const MAX = 420;
function tools() {
  if (kit) return kit; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('s', at);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'attribute vec4 s; varying vec2 u; varying float k; void main(){ u=position.xy; k=s.w; gl_Position=vec4((s.xy+position.xy*s.z)*2.-1.,0.,1.); }', fragmentShader: 'varying vec2 u; varying float k; void main(){ float r=length(u); float h=k*smoothstep(1.,.25,r); gl_FragColor=vec4(h,step(.02,h),0.,1.); }' });
  const dry = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.,.0118,0.,0.); }' });
  const mesh = new THREE.Mesh(g, mat), all = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dry); mesh.frustumCulled = all.frustumCulled = false; const sc = new THREE.Scene(), sd = new THREE.Scene(); sc.add(mesh); sd.add(all); return kit = { g, at, sc, sd, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
}
export class Stain {
  constructor(fig) {
    this.fig = fig; const r = engine.qname === 'high' ? 2048 : engine.qname === 'low' ? 512 : 1024; this.rt = new THREE.WebGLRenderTarget(r, r, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false }); this.res = r; this.w = []; this.q = []; this.dryT = 0; this.wipe();
    fig.uSkin.tBl.value = this.rt.texture; for (const g of fig.gear?.garments || []) { const u = g.material.userData?.u; if (u?.tBl) u.tBl.value = this.rt.texture; } this.T = topology(fig.shape.D);
  }
  pass(sc) { const r = engine.renderer, o = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(this.rt); r.render(sc, tools().cam); r.setRenderTarget(o); r.autoClear = ac; }
  wipe() { const r = engine.renderer, o = r.getRenderTarget(), k = new THREE.Color(); r.getClearColor(k); const al = r.getClearAlpha(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.setClearColor(k, al); r.setRenderTarget(o); this.w.length = this.q.length = 0; this.src = []; }
  // where a point of the skin is in the world right now
  at(v, out) { const f = this.fig, D = f.shape.D, P = f.shape.P, M = f.skeleton.boneMatrices, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let X = 0, Y = 0, Z = 0, W = 0; for (let i = 0; i < 4; i++) { const w = D.sw[v * 4 + i]; if (!w) continue; const o = D.si[v * 4 + i] * 16; X += w * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]); Y += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); Z += w * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); W += w; } return out.set(X / W, Y / W, Z / W); }
  // skin points within reach of a place in the world, nearest first when few are wanted
  near(at, R, max = 400) { const D = this.fig.shape.D, vt = this.T.vt, o = [], st = D.nb > 30000 ? 3 : 1, R2 = R * R; let best = 1e9, bv = -1; const cut = this.fig.cut ? D.bi.head : -1; for (let v = (Math.random() * st) | 0; v < D.nb; v += st) { if (vt[v] < 0 || D.si[v * 4] === cut) continue; const d = this.at(v, p).distanceToSquared(at); if (d < best) { best = d; bv = v; } if (d < R2) o.push(v); } if (!o.length && bv >= 0) o.push(bv); if (o.length > max) for (let i = 0; i < max; i++) { const j = i + (Math.random() * (o.length - i) | 0), t = o[i]; o[i] = o[j]; o[j] = t; } o.near = bv; if (o.length > max) o.length = max; return o; }
  uvScale(t) { const { S, s } = this.T, D = this.fig.shape.D, i = D.idx, U = D.uv, x = i[s + t * 3] * 2, y = i[s + t * 3 + 1] * 2, z = i[s + t * 3 + 2] * 2; this.at(S[t * 3], a); this.at(S[t * 3 + 1], b); this.at(S[t * 3 + 2], c); const A = e1.subVectors(b, a).cross(e2.subVectors(c, a)).length(), u = Math.abs((U[y] - U[x]) * (U[z + 1] - U[x + 1]) - (U[z] - U[x]) * (U[y + 1] - U[x + 1])); return Math.min(1.2, Math.sqrt(u / Math.max(A, 1e-9))); }
  stamp(t, w, r, k) { const D = this.fig.shape.D, i = D.idx, U = D.uv, s = this.T.s + t * 3, x = i[s] * 2, y = i[s + 1] * 2, z = i[s + 2] * 2; if (this.q.length < 4000) this.q.push(U[x] * w[0] + U[y] * w[1] + U[z] * w[2], U[x + 1] * w[0] + U[y + 1] * w[1] + U[z + 1] * w[2], Math.max(r * (w.s ||= this.uvScale(t)), .9 / this.res), k); }
  bary() { const u = Math.random(), v = Math.random(), q = u + v > 1; return q ? [1 - u, 1 - v, u + v - 1] : [u, v, 1 - u - v]; }
  // drops thrown onto him
  splash(at, R, num, size = .004) { const o = this.near(at, R, num); for (let i = 0; i < num && o.length; i++) { const v = o[Math.random() * o.length | 0], s = size * (Math.random() < .10 ? rand(1.8, 3.2) : rand(.35, 1.2)); this.stamp(this.T.vt[v], this.bary(), s, rand(.55, 1)); if (s > size * 2.2 && this.w.length < 60) this.w.push({ t: this.T.vt[v], b: this.bary(), l: rand(.02, .10), v: rand(.05, .16), r: s * .4, h: 0, x: rand(9), d: 0 }); } }
  // a wound: it soaks what is round it and sends streams down
  open(at, R, streams = 4, len = .3, flow = 1) { const o = this.near(at, R, 160); if (!o.length) return; const hub = this.at(o.near, V()); for (const v of o) { const d = this.at(v, p).distanceTo(hub) / R; if (d < 1 && Math.random() < 1.15 - d) this.stamp(this.T.vt[v], this.bary(), R * rand(.16, .34) * (1.2 - d * .8), rand(.8, 1)); } this.feed(at, R * .8, streams, len, flow); if (R > .014) { this.src.push({ v: o.near, o: o.slice(0, 40), t: 0, T: 1.2 + R * 90, a: 0, k: flow * clamp(R / .035, .4, 1.5), len }); if (this.src.length > 8) this.src.shift(); } }
  // the heart goes on pushing for a while
  pump(dt) { for (let i = this.src.length - 1; i >= 0; i--) { const s = this.src[i]; s.t += dt; const u = 1 - s.t / s.T; if (u <= 0) { this.src.splice(i, 1); continue; } s.a += dt * 9 * s.k * u * (.4 + 1.2 * Math.max(0, Math.sin(s.t * 8))); while (s.a > 1) { s.a--; if (this.w.length > 110) break; const v = s.o[Math.random() * s.o.length | 0]; this.w.push({ t: this.T.vt[v], b: this.bary(), l: s.len * rand(.5, 1.5) * (.5 + u * .7), v: rand(.12, .40), r: rand(.0020, .0058) * (.6 + s.k * .4), h: 0, x: rand(9), d: 0 }); } } }
  feed(at, R, streams, len, flow = 1) { const o = this.near(at, R, 60); for (let i = 0; i < streams && o.length; i++) { if (this.w.length > 90) this.w.shift(); this.w.push({ t: this.T.vt[o[Math.random() * o.length | 0]], b: this.bary(), l: len * rand(.45, 1.3), v: rand(.14, .42) * flow, r: rand(.0018, .0056) * (.6 + flow * .5), h: rand(0, .25), x: rand(9), d: 0 }); } }
  walk(w, dt) {
    if ((w.h -= dt) > 0) return true; const { S, nb } = this.T; let d = w.v * dt * clamp(.25 + w.l * 3, .2, 1); if (Math.sin(w.x * 5.1 + w.l * 60) > .86) d *= .15; // it hangs, gathers and runs on
    for (let g = 0; g < 7 && d > 1e-6; g++) {
      const t = w.t * 3; this.at(S[t], a); this.at(S[t + 1], b); this.at(S[t + 2], c); e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2); const A = n.length(); if (A < 1e-9) return false; n.multiplyScalar(1 / A); const ng = n.dot(G); m.copy(G).addScaledVector(n, -ng); const s = m.length();
      if (ng > .80 || s < .10 && ng > 0) { this.drip(w, d); return w.l > 0; } if (s < .12) m.set(Math.sin(w.x), 0, Math.cos(w.x)).addScaledVector(n, -n.dot(m)); m.normalize(); e2.crossVectors(n, m); m.addScaledVector(e2, Math.sin(w.x * 3 + w.l * 34) * .42 + Math.sin(w.l * 111 + w.x) * .25).normalize();
      if (!w.c && this.belt(S[t])) { w.c = 1; this.fig.onSoak?.(a, w.r / .004); } const st = Math.min(d, w.r * .7, .004); p.set(0, 0, 0).addScaledVector(a, w.b[0]).addScaledVector(b, w.b[1]).addScaledVector(c, w.b[2]).addScaledVector(m, st); d -= st; w.l -= st;
      const f = i => { const x = i ? i > 1 ? a : c : b, y = i ? i > 1 ? b : a : c; e1.subVectors(y, x); e2.subVectors(p, x); return e1.cross(e2).dot(n) / A; }; const B = [f(0), f(1), f(2)]; let k = B[0] < B[1] ? 0 : 1; if (B[2] < B[k]) k = 2;
      if (B[k] < 0) { const q = nb[t + k]; if (q < 0) return false; const o = S.subarray(t, t + 3), z = q * 3, B2 = [0, 0, 0]; B[k] = 0; let sum = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (S[z + i] === o[j]) { B2[i] = Math.max(0, B[j]); sum += B2[i]; } if (sum < 1e-4) return false; for (let i = 0; i < 3; i++) B2[i] /= sum; w.t = q; w.b = B2; w.s = 0; } else { B.s = w.b.s; w.b = B; }
      const th = clamp(.45 + w.l * 2.2, .45, 1); this.stamp(w.t, w.b, w.r * th * (1 + .35 * Math.sin(w.l * 190 + w.x)), .62 + .35 * th); if (w.l <= 0) return false;
    } return true;
  }
  belt(v) { const D = this.fig.shape.D, b = D.si[v * 4]; return b === D.bi.pelvis || b === D.bi.thigh_l || b === D.bi.thigh_r; }
  drip(w, d) { w.l -= d * .35; w.d -= d; if (w.d > 0) return; w.d = rand(.02, .07); w.l -= .02; const q = V().addScaledVector(a, w.b[0]).addScaledVector(b, w.b[1]).addScaledVector(c, w.b[2]); if (q.y > .06) this.fig.fx?.add({ x: q.x, y: q.y - .006, z: q.z, vx: rand(-.05, .05), vy: -.05, vz: rand(-.05, .05), s: rand(.0024, .0044), g: 9.8, life: 1.4, r: .11, gg: .004, b: .003, k: 1, splat: 1, a: .97 }); this.stamp(w.t, w.b, w.r * 1.5, 1); }
  update(dt) {
    if (dt <= 0) return; if (this.src.length) this.pump(dt); const W = this.w; if (W.length) { const h = Math.min(dt, .05); for (let i = W.length - 1; i >= 0; i--) if (!this.walk(W[i], h)) W.splice(i, 1); }
    if (this.q.length) { const k = tools(), A = k.at.array, N = this.q.length / 4; for (let i = 0; i < N; i += MAX) { const z = Math.min(MAX, N - i); A.set(this.q.slice(i * 4, (i + z) * 4)); k.at.clearUpdateRanges(); k.at.addUpdateRange(0, z * 4); k.at.needsUpdate = true; k.g.instanceCount = z; this.pass(k.sc); } this.q.length = 0; this.any = 1; }
    if (this.any && (this.dryT += dt) > .5) { this.dryT = 0; this.pass(tools().sd); }
  }
  dispose() { this.rt.dispose(); }
}
// ---- blood in the air: strands of liquid that stretch, thin and tear
const NS = 46, NP = 18;
export class Strands {
  constructor(scene, fx, uSun, uAmb) {
    this.fx = fx; this.s = []; const g = this.geo = new THREE.BufferGeometry(), nv = NS * NP * 2; this.P = new Float32Array(nv * 3); this.A = new Float32Array(nv * 3); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', new THREE.BufferAttribute(this.A, 3).setUsage(THREE.DynamicDrawUsage)); this.I = new Uint16Array(NS * (NP - 1) * 6); g.setIndex(new THREE.BufferAttribute(this.I, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, uniforms: { uSun, uAmb }, vertexShader: 'attribute vec3 a; varying vec3 A; void main(){ A=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 A; uniform vec3 uSun,uAmb; float h(float x){ return fract(sin(x*91.7)*4375.5); } float ns(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
      void main(){ float w=A.x,l=A.y,k=A.z; float e=abs(w)+(ns(l*2.3)-.5)*.55+(ns(l*6.1+7.)-.5)*.35; float tear=ns(l*1.7+3.)*.6+ns(l*4.3)*.4; if(e>.86||tear<k*1.02-.12) discard; float nz=sqrt(max(.02,1.-e*e)); vec3 n=normalize(vec3(w,.35+.4*(ns(l*5.)-.5),nz)); vec3 c=mix(vec3(.115,.0055,.004),vec3(.038,.0014,.0014),nz*.8); c*=uSun*(.30+.6*max(0.,n.y*.7+n.z*.4))+uAmb*.9; c+=uSun*.34*pow(max(0.,dot(n,normalize(vec3(.25,.62,.74)))),34.); gl_FragColor=vec4(c,1.); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 9; scene.add(this.mesh); this.scene = scene;
  }
  // a cut throws an arc: every point of it leaves at its own speed. sweep is the way the blade was going
  fling(at, dir, sweep, speed, num, wide, life = .75) { for (let j = 0; j < num; j++) { if (this.s.length >= NS) this.s.shift(); const L = 6 + (Math.random() * 6 | 0), k0 = rand(-.8, .5), k1 = k0 + rand(.14, .46), sp = speed * rand(.45, 1.1), up = rand(-.2, .75), pts = []; const jx = rand(-.35, .35), jz = rand(-.35, .35); for (let i = 0; i < L; i++) { const u = i / (L - 1), k = k0 + (k1 - k0) * u; pts.push({ p: at.clone(), v: V((dir.x + jx) * sp + sweep.x * k * speed * .8, dir.y * sp + up + sweep.y * k * speed * .8 + Math.sin(u * 5 + j) * .12, (dir.z + jz) * sp + sweep.z * k * speed * .8), w: wide * rand(.6, 1.2) * Math.sin((u * .92 + .04) * Math.PI) ** .6 }); } this.s.push({ pts, t: 0, life: life * rand(.7, 1.25), o: rand(90) }); } }
  jet() { if (this.s.length >= NS) this.s.shift(); const s = { pts: [], t: 0, life: 1e9, o: rand(90), live: 1 }; this.s.push(s); return s; }
  update(dt, cam) {
    const S = this.s; let v = 0, ii = 0; for (let j = S.length - 1; j >= 0; j--) { const s = S[j]; s.t += dt; for (let i = s.pts.length - 1; i >= 0; i--) { const q = s.pts[i]; q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); q.a = (q.a || 0) + dt; if (q.p.y < .012) { if (Math.random() < .75) this.fx.floor.stamp(q.p.x, q.p.z, q.w * rand(1.4, 4.5), 'blood', Math.atan2(q.v.x, q.v.z), 1 + Math.hypot(q.v.x, q.v.z) * rand(.3, .8), rand(.7, 1)); s.pts.splice(i, 1); } } if (s.t > s.life || !s.live && s.pts.length < 2) S.splice(j, 1); }
    if (dt >= 0) for (const s of S) { const P = s.pts, L = P.length; if (L < 2 || v + L * 2 > NS * NP * 2) continue; const v0 = v, f = s.live ? 0 : s.t / s.life; let run = s.o; for (let i = 0; i < L; i++) { const q = P[i], x = P[Math.max(0, i - 1)].p, y = P[Math.min(L - 1, i + 1)].p; e1.subVectors(y, x); if (i) run += q.p.distanceTo(P[i - 1].p) * 26; e2.subVectors(cam, q.p).cross(e1); const l = e2.length() || 1, st = clamp(.10 / Math.max(.02, e1.length()), .35, 1.1), w = q.w * st / l, o = v * 3; for (const g of [-1, 1]) { const z = v * 3; this.P[z] = q.p.x + e2.x * w * g; this.P[z + 1] = q.p.y + e2.y * w * g; this.P[z + 2] = q.p.z + e2.z * w * g; this.A[z] = g; this.A[z + 1] = q.l0 ?? run; this.A[z + 2] = s.live ? clamp((q.a || 0) * 1.5 - .05 + (q.gap || 0)) : clamp(f * 1.15); v++; } } for (let i = 0; i < L - 1; i++) { if (P[i + 1].brk) continue; const k = v0 + i * 2; this.I[ii++] = k; this.I[ii++] = k + 1; this.I[ii++] = k + 2; this.I[ii++] = k + 1; this.I[ii++] = k + 3; this.I[ii++] = k + 2; } }
    this.mesh.visible = ii > 0; if (ii) { this.geo.setDrawRange(0, ii); const g = this.geo; for (const [k, z] of [[g.attributes.position, v * 3], [g.attributes.a, v * 3], [g.index, ii]]) { k.clearUpdateRanges(); k.addUpdateRange(0, z); k.needsUpdate = true; } }
  }
  dispose() { this.scene.remove(this.mesh); this.geo.dispose(); this.mat.dispose(); }
}
export const stainPrep = () => { const k = tools(), s = new THREE.Scene(), a = k.sc.children[0], b = k.sd.children[0]; s.add(new THREE.Mesh(a.geometry, a.material), new THREE.Mesh(b.geometry, b.material)); return engine.prep(s, k.cam); };
