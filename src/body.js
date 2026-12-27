// Human figure: morphs the CC0 MakeHuman mesh into one person and cuts fitted garments, armour and hair from it.
import * as THREE from 'three';
import { clamp, smooth, noiseTex } from './util.js';
let D = null;
export const EXTRA = {};
export async function loadBody(base = 'assets/') {
  const [head, buf, a, b] = await Promise.all([fetch(base + 'body.json').then(r => r.json()), fetchBin(base), loadImg(base + 'skinA.webp'), loadImg(base + 'skinB.webp')]);
  const T = { uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, uint32: Uint32Array }, ch = {};
  for (const [k, c] of Object.entries(head.chunks)) ch[k] = { a: new T[c.t](buf, c.o, c.n), s: (c.s || 1) / 32767 };
  D = { ...head, ch, idx: ch.idx.a, src: ch.src.a, uv: Float32Array.from(ch.uv.a, x => x / 65535), si: ch.si.a, sw: ch.sw.a };
  D.bi = Object.fromEntries(D.bones.map((n, i) => [n, i]));
  const tex = im => { const t = new THREE.Texture(im); t.flipY = true; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  D.texA = tex(a); D.texB = tex(b);
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, 512, 512); const px = g.getImageData(0, 0, 512, 512).data;
  D.hairV = new Float32Array(D.nr); D.beardV = new Float32Array(D.nr);
  for (let i = 0; i < D.nr; i++) { const x = clamp(Math.floor(D.uv[i * 2] * 512), 0, 511), y = clamp(Math.floor((1 - D.uv[i * 2 + 1]) * 512), 0, 511); let h = 0, d = 0; for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const p = (clamp(y + oy, 0, 511) * 512 + clamp(x + ox, 0, 511)) * 4; h = Math.max(h, px[p]); d = Math.max(d, px[p + 1]); } D.hairV[i] = h / 255; D.beardV[i] = d / 255; }
  // reference body: masks and regions are decided on it, so they stay put whatever the figure looks like
  D.ref = new Float32Array(D.nb * 3); add(D.ref, 'male.base', 1); add(D.ref, 'male.muscle', 1);
  return D;
}
async function fetchBin(base) { const m = await import(new URL(base + 'body.data.js', document.baseURI)); const t = atob(m.default.replace(/\n/g, '')), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; } // the mesh ships as a script so that it loads on public links too
const loadImg = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image ' + u)); i.src = u; });
export const bodyData = () => D;
function add(P, k, w) { const c = D.ch[k]; if (!c || !w) return; const s = c.s * w, a = c.a; for (let i = 0; i < a.length; i++) P[i] += a[i] * s; }
function addSparse(P, k, w) { const c = D.ch[k]; if (!c || !w) return; const ix = D.ch[k + '.i'].a, s = c.s * w, a = c.a; for (let i = 0; i < ix.length; i++) { const j = ix[i] * 3; P[j] += a[i * 3] * s; P[j + 1] += a[i * 3 + 1] * s; P[j + 2] += a[i * 3 + 2] * s; } }
export function buildShape(look) {
  const s = look.sex === 'f' ? 'female' : 'male', P = new Float32Array(D.nb * 3), J = D.joints[s + '.base'].map(j => j.slice());
  const ap = (k, w) => { if (!w) return; const j = D.joints[k]; if (j) for (let i = 0; i < J.length; i++) for (let c = 0; c < 3; c++) J[i][c] += j[i][c] * w; };
  const m = (k, w) => { add(P, s + '.' + k, w); ap(s + '.' + k, w); };
  add(P, s + '.base', 1); const mus = .35 + (look.muscle ?? .7) * .75, mass = (look.mass ?? .3) * 2 - 1;
  m('muscle', mus); m('ripped', .25 + (look.definition ?? .6) * 1.0); mass > 0 ? m('heavy', mass * .75) : m('lean', -mass * .6);
  const an = look.ancestry || [1, 0, 0]; m('african', an[1]); m('asian', an[2]); m('old', (look.age ?? .15) * .55);
  for (const [k, v] of Object.entries(look.face || {})) { if (!v || !D.faceKeys.includes(k)) continue; const n = `face.${k}${v < 0 ? '-' : '+'}`; addSparse(P, n, Math.abs(v)); ap(n, Math.abs(v)); }
  const sc = (look.sex === 'f' ? .97 : 1.0) * (.94 + (look.height ?? .5) * .12) * 1.02;
  let gy = 1e9; for (let i = 1; i < P.length; i += 3) gy = Math.min(gy, P[i]);
  for (let i = 0; i < P.length; i += 3) { P[i] *= sc; P[i + 1] = (P[i + 1] - gy) * sc; P[i + 2] *= sc; }
  for (const j of J) { j[0] *= sc; j[1] = (j[1] - gy) * sc; j[2] *= sc; }
  const N = new Float32Array(D.nb * 3), ix = D.idx, sr = D.src;
  for (let t = 0; t < ix.length; t += 3) { const a = sr[ix[t]] * 3, b = sr[ix[t + 1]] * 3, c = sr[ix[t + 2]] * 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  const j = {}; D.bones.forEach((n, i) => j[n] = new THREE.Vector3(...J[i])); D.extra.forEach((n, i) => j[n] = new THREE.Vector3(...J[D.bones.length + i]));
  return { P, N, j, scale: sc, look };
}
function baseGeo(sh, verts) { // verts: list of render-vertex ids, returns geometry with skinning filled in
  const n = verts.length, p = new Float32Array(n * 3), no = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), rf = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const r = verts[i], b = D.src[r]; for (let c = 0; c < 3; c++) { p[i * 3 + c] = sh.P[b * 3 + c]; no[i * 3 + c] = sh.N[b * 3 + c]; rf[i * 3 + c] = D.ref[b * 3 + c]; } uv[i * 2] = D.uv[r * 2]; uv[i * 2 + 1] = D.uv[r * 2 + 1]; for (let c = 0; c < 4; c++) { si[i * 4 + c] = D.si[b * 4 + c]; sw[i * 4 + c] = D.sw[b * 4 + c] / 255; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('aRef', new THREE.BufferAttribute(rf, 3)); return g;
}
export function skinGeometry(sh) {
  const v = Array.from({ length: D.nr }, (_, i) => i), g = baseGeo(sh, v); g.setIndex(new THREE.BufferAttribute(new Uint16Array(D.idx), 1));
  const R = D.ranges; g.addGroup(R.body[0], R.body[1], 0); g.addGroup(R.eye[0], R.eye[1], 1); g.addGroup(R.teeth[0], R.teeth[1], 2);
  g.morphAttributes.position = D.exprKeys.map(k => { const a = new Float32Array(D.nr * 3), c = D.ch['expr.' + k], ix = D.ch[`expr.${k}.i`].a, m = new Map(); ix.forEach((b, i) => m.set(b, i)); for (let i = 0; i < D.nr; i++) { const q = m.get(D.src[i]); if (q !== undefined) for (let z = 0; z < 3; z++) a[i * 3 + z] = c.a[q * 3 + z] * c.s * sh.scale; } return new THREE.BufferAttribute(a, 3); }); g.morphTargetsRelative = true;
  const e = new Float32Array(D.nr * 3), l = sh.j.eye_l, r = sh.j.eye_r, done = new Set(); let rad = 0; for (let i = R.eye[0]; i < R.eye[0] + R.eye[1]; i++) done.add(D.idx[i]);
  for (const i of done) { const b = D.src[i] * 3, c = sh.P[b] > 0 ? l : r; e[i * 3] = sh.P[b] - c.x; e[i * 3 + 1] = sh.P[b + 1] - c.y; e[i * 3 + 2] = sh.P[b + 2] - c.z; rad = Math.max(rad, Math.hypot(e[i * 3], e[i * 3 + 1], e[i * 3 + 2])); }
  for (const i of done) for (let c = 0; c < 3; c++) e[i * 3 + c] /= rad; g.setAttribute('aEye', new THREE.BufferAttribute(e, 3)); return g;
}
// ---- garments cut from the body surface
const armUp = s => [D.bi['upperarm_' + s], D.bi['upperarm_tw_' + s]], armLo = s => [D.bi['lowerarm_' + s], D.bi['lowerarm_tw_' + s]], legUp = s => [D.bi['thigh_' + s], D.bi['thigh_tw_' + s]], legLo = s => [D.bi['calf_' + s]];
function limb(sh, v, a, b) { const p = sh.P, i = v * 3, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz), px = p[i] - a.x, py = p[i + 1] - a.y, pz = p[i + 2] - a.z; const t = (px * dx + py * dy + pz * dz) / (L * L); const rx = px - dx * t, rz = pz - dz * t, ry = py - dy * t; return { t, L, ang: Math.atan2(rx, rz), r: Math.hypot(rx, ry, rz) }; }
const wsum = (v, set) => { let s = 0; for (let c = 0; c < 4; c++) if (set.includes(D.si[v * 4 + c])) s += D.sw[v * 4 + c]; return s / 255; };
export const GARMENTS = {
  manica: (sh, s, o = {}) => { const j = sh.j, U = armUp(s), L = armLo(s), H = [D.bi['hand_' + s]], a = j['upperarm_' + s], b = j['lowerarm_' + s], c = j['hand_' + s]; return v => {
    const wu = wsum(v, U), wl = wsum(v, L), wh = wsum(v, H); if (wu + wl + wh < .35) return null; const q = limb(sh, v, a, b), r = limb(sh, v, b, c); const low = r.t > 0 && wl + wh > .3; const m = low ? q.L + r.t * r.L : q.t * q.L; const top = o.from ?? .02;
    return { e: Math.min(m - top * q.L, (q.L + r.L * (o.to ?? 1.02)) - m), t: m, a: low ? r.ang : q.ang, off: (o.off ?? .011) * (1 + .5 * smooth(.5, 0, q.t)) }; }; },
  shin: (sh, s, o = {}) => { const j = sh.j, C = legLo(s), F = [D.bi['foot_' + s]], U = legUp(s), a = j['calf_' + s], b = j['foot_' + s], h = j['thigh_' + s]; return v => {
    const wc = wsum(v, C), wf = wsum(v, F), wu = wsum(v, U); if (wc + wf + wu < .5) return null; const q = limb(sh, v, a, b), u = limb(sh, v, h, a); const up = q.t < 0; const m = up ? (u.t - 1) * u.L : q.t * q.L; const ang = Math.atan2(sh.P[v * 3] - (a.x + (b.x - a.x) * clamp(q.t)), sh.P[v * 3 + 2] - (a.z + (b.z - a.z) * clamp(q.t)));
    const t0 = o.from ?? .12, t1 = o.to ?? .95; let e = Math.min(m - t0 * q.L, t1 * q.L - m); if (o.arc) e = Math.min(e, (o.arc - Math.abs(ang)) * .055); if (o.dip) e = Math.min(e, t1 * q.L - m - Math.abs(ang) * .03);
    return { e, t: m, a: ang, off: (o.off ?? .008) * (1 + (o.flare ? .8 * smooth(.05, -.05, e - .02) : 0)) }; }; },
  waist: (sh, o = {}) => { const y0 = sh.j.pelvis.y + (o.y0 ?? .02), y1 = sh.j.pelvis.y + (o.y1 ?? .16), arms = [...armUp('l'), ...armLo('l'), ...armUp('r'), ...armLo('r'), D.bi.hand_l, D.bi.hand_r]; return v => { if (wsum(v, arms) > .05) return null; const p = sh.P, y = p[v * 3 + 1], x = p[v * 3], z = p[v * 3 + 2]; if (Math.abs(x) > .32 * sh.scale) return null; const tilt = o.tilt ? z * o.tilt : 0; return { e: Math.min(y - y0 - tilt, y1 + tilt - y), t: y - y0, a: Math.atan2(x, z), off: o.off ?? .012 }; }; },
  briefs: (sh, o = {}) => { const y1 = sh.j.pelvis.y + .1, h = sh.j.thigh_l; return v => { const w = wsum(v, [D.bi.pelvis, D.bi.spine_01, D.bi.spine_02, ...legUp('l'), ...legUp('r')]); if (w < .6) return null; const p = sh.P, y = p[v * 3 + 1], x = Math.abs(p[v * 3]), z = p[v * 3 + 2]; if (y < h.y - .3) return null; const leg = h.y - (o.leg ?? .165) + Math.max(0, x - .05) * .12; return { e: Math.min(y - leg, y1 - y), t: y - h.y, a: Math.atan2(p[v * 3], z), off: (o.off ?? .012) }; }; },
  chest: (sh, o = {}) => { const c = sh.j.spine_03.y, arms = [...armUp('l'), ...armUp('r'), ...armLo('l'), ...armLo('r')]; return v => { if (wsum(v, arms) > .45) return null; const p = sh.P, y = p[v * 3 + 1], x = p[v * 3], z = p[v * 3 + 2]; if (Math.abs(x) > .24) return null; return { e: Math.min(y - (c + (o.y0 ?? -.06)), c + (o.y1 ?? .125) - Math.max(0, -z) * .15 - y), t: y - c, a: Math.atan2(x, z), off: o.off ?? .009 }; }; },
};
export function garment(sh, fn) {
  const nb = D.nb, info = new Array(nb), ix = D.idx, sr = D.src, end = D.ranges.body[1], map = new Map(), verts = [], idx = [];
  for (let v = 0; v < nb; v++) info[v] = fn(v);
  for (let t = 0; t < end; t += 3) { const a = info[sr[ix[t]]], b = info[sr[ix[t + 1]]], c = info[sr[ix[t + 2]]]; if (!a || !b || !c || (a.e < -.0005 && b.e < -.0005 && c.e < -.0005)) continue; if (Math.max(a.a, b.a, c.a) - Math.min(a.a, b.a, c.a) > 4.5) { /* seam triangle, keep: shader patterns use t mostly */ } for (let k = 0; k < 3; k++) { const r = ix[t + k]; let m = map.get(r); if (m === undefined) { m = verts.length; map.set(r, m); verts.push(r); } idx.push(m); } }
  const g = baseGeo(sh, verts), p = g.attributes.position.array, n = g.attributes.normal.array, G = new Float32Array(verts.length * 3);
  verts.forEach((r, i) => { const o = info[sr[r]]; for (let c = 0; c < 3; c++) p[i * 3 + c] += n[i * 3 + c] * o.off; G[i * 3] = o.e; G[i * 3 + 1] = o.t; G[i * 3 + 2] = o.a; }); g.setAttribute('aG', new THREE.BufferAttribute(G, 3)); g.setIndex(idx); return g;
}
export function hairGeometry(sh, which, layers) {
  const M = which === 'beard' ? D.beardV : D.hairV, ix = D.idx, end = D.ranges.body[1], map = new Map(), verts = [], tri = [];
  for (let t = 0; t < end; t += 3) if (M[ix[t]] > .05 || M[ix[t + 1]] > .05 || M[ix[t + 2]] > .05) for (let k = 0; k < 3; k++) { const r = ix[t + k]; let m = map.get(r); if (m === undefined) { m = verts.length; map.set(r, m); verts.push(r); } tri.push(m); }
  const n = verts.length, all = []; for (let l = 0; l < layers; l++) all.push(...verts); const g = baseGeo(sh, all), L = new Float32Array(n * layers), idx = []; for (let l = 0; l < layers; l++) { L.fill((l + .6) / layers, l * n, (l + 1) * n); for (const i of tri) idx.push(i + l * n); }
  g.setAttribute('aL', new THREE.BufferAttribute(L, 1)); g.setIndex(idx); return g;
}
// ---- materials
export const sceneU = { uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 } };
export function skinMaterial(look) {
  const u = { tA: { value: D.texA }, tB: { value: D.texB }, tN: { value: noiseTex() }, uHair: { value: new THREE.Color(look.hairCol || '#2a1b10') }, uScalp: { value: 0 }, uBeard: { value: 0 }, uMus: { value: 0 }, uSweat: { value: .5 }, uDirt: { value: .2 }, uW: { value: Array.from({ length: 14 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uS: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uSd: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 1, 0, .001)) }, uTat: { value: 0 }, uTatC: { value: new THREE.Color('#1c2f3f') }, uG: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) }, uGd: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 1, 0, .001)) }, uCut: { value: new THREE.Vector2(0, 0) }, ...sceneU };
  const m = new THREE.MeshStandardMaterial({ color: look.skin || '#b98360', roughness: .55, metalness: 0 }); m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRef; varying vec3 vRef; varying vec2 vU; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRef=aRef; vU=uv;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvWN=inverseTransformDirection(transformedNormal,viewMatrix);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRef; varying vec2 vU; varying vec3 vWN; uniform sampler2D tA,tB,tN; uniform vec3 uHair,uTatC,uSunDir; uniform float uScalp,uBeard,uMus,uSweat,uDirt,uTat; uniform vec4 uW[14]; uniform vec4 uS[10]; uniform vec4 uSd[10]; uniform vec4 uG[6]; uniform vec4 uGd[6]; uniform vec2 uCut; float gWet,gCav,gAO;
      float tattoo(vec3 p,float k){ float o=0.; float ax=abs(p.x);
        if(k<1.5){ if(ax>.2&&p.y<.62&&p.y>.2){ float t=(ax-.2)*1.4+(.62-p.y); float a=atan(p.z+.02,p.y-.45+ax*.6); float z=abs(fract(t*16.)-.5); o=step(.33,z)*step(.18,t)*step(t,.29); o=max(o,step(.42+.2*sin(a*9.),abs(fract(t*16.)*2.-1.))*step(.30,t)*step(t,.42)); } }
        else if(k<2.5){ vec2 q=vec2(ax-.085,p.y-.50); float r=length(q),a=atan(q.y,q.x); if(p.z>.03&&r<.085) o=smoothstep(.12,.0,abs(fract(r*24.-a/6.283)-.5)-.24); if(ax>.17&&p.y>.3){ float t=(ax-.17)+(.55-p.y); o=max(o,step(.55,sin(t*70.+sin(p.z*60.)*1.6))*step(t,.33)); } }
        else { float d=abs(p.y-.44+.8*abs(ax-.05)); if(p.z>.03&&ax<.16) o=step(fract((p.y+ax*.7)*22.),.32)*step(.30,p.y)*step(p.y,.58); o=max(o,step(.835,p.y)*step(p.y,.852)*step(ax,.07)*step(.08,p.z)); }
        return o; }`)
      .replace('#include <map_fragment>', `
        vec3 mA=texture2D(tA,vU).rgb, mB=texture2D(tB,vU).rgb; vec3 n1=texture2D(tN,vU*9.).rgb, n2=texture2D(tN,vU*46.).rgb; gAO=mix(1.,mA.r,.9); gCav=mA.g; { float bk=smoothstep(.030,-.035,vRef.z)*step(vRef.y,.70)*step(-.12,vRef.y); float ce=smoothstep(.034,.006,abs(vRef.x)); gCav=mix(gCav,mix(.80,mix(gCav,.42,.75),smoothstep(.012,.002,abs(vRef.x))),bk*ce); gCav=mix(gCav,.82,bk*.35); }
        vec3 sk=diffuseColor.rgb; float lum=dot(sk,vec3(.3,.59,.11));
        sk*=mix(vec3(1.),vec3(1.08,.90,.85),(n1.r-.42)*1.1); { float sun=smoothstep(.38,.62,vRef.y)*.5+smoothstep(.16,.42,abs(vRef.x))*.5; sk*=mix(vec3(1.),vec3(.90,.80,.70),sun*.55); } sk=mix(sk,vec3(dot(sk,vec3(.33))),.16)*vec3(1.0,.90,.80); sk*=.9+.2*n2.g;
        float tn=texture2D(tN,vU*3.1).g; sk*=mix(vec3(.74,.62,.56),vec3(1.05,1.03,1.0),smoothstep(.05,.85,gCav)); sk*=mix(vec3(.90,.84,.78),vec3(1.06,1.04,1.02),smoothstep(.3,.7,tn));
        sk=mix(sk,sk*vec3(1.18,.62,.55),mA.b*.85);
        float ext=smoothstep(.62,.9,abs(vRef.x)*1.6)*.5; sk=mix(sk,sk*vec3(1.08,.86,.8),ext*n1.g);
        if(uTat>.5){ float t=tattoo(vRef,uTat); sk=mix(sk,uTatC*(.6+lum),t*(.62+.3*n1.b)); }
        float st=.55+.6*texture2D(tN,vU*150.).b; float mus=smoothstep(.7545,.7575,vRef.y);
        float hm=max(max(mB.r*uScalp,mB.b*.95),mB.g*max(uBeard,uMus*mus)); sk=mix(sk,uHair*vec3(.42,.38,.36),clamp(hm*st*1.25,0.,.93));
        for(int i=0;i<10;i++){ vec3 q=vRef-uS[i].xyz; vec3 d=uSd[i].xyz; float h=clamp(dot(q,d),-uS[i].w,uS[i].w); float r=length(q-d*h); float w=uSd[i].w*(1.-.6*abs(h)/max(uS[i].w,.001))*(.8+.6*n1.b); float k=smoothstep(w*1.5,w*.4,r); sk=mix(sk,sk*vec3(1.35,1.02,.98)+vec3(.05,.02,.02),k*.85); gCav=mix(gCav,1.,k); }
        float bl=0.; for(int i=0;i<14;i++){ if(uW[i].w<=0.) continue; vec3 q=vRef-uW[i].xyz; q.y*=q.y<0.?.42:1.25; float r=length(q)/uW[i].w; float nn=n1.r*.55+n2.r*.35; bl=max(bl,smoothstep(1.,.35,r+nn*1.15-.35)); float drip=smoothstep(.55,.62,texture2D(tN,vec2(vRef.x*9.+vRef.z*7.,vRef.y*.55+float(i)*.17)).r); vec3 z=vRef-uW[i].xyz; if(z.y<0.&&length(z.xz)<uW[i].w*.55) bl=max(bl,drip*smoothstep(uW[i].w*4.,0.,-z.y)); }
        float dirt=uDirt*smoothstep(.35,.75,n1.g+n2.r*.3+smoothstep(-.45,-.82,vRef.y)*.55-.18); sk=mix(sk,mix(vec3(.50,.38,.24),sk*1.25,.45)*(.6+.6*n2.g)*.75,clamp(dirt,0.,.62)*(1.-bl));
        sk=mix(sk,vec3(.17,.006,.004)*(.7+.7*n2.r),bl*.94); gWet=max(bl,uSweat*(1.-dirt)*(.55+.45*smoothstep(.35,.6,n1.b)));
        for(int i=0;i<6;i++){ if(uG[i].w<=0.) continue; vec3 q=vRef-uG[i].xyz; vec3 d=uGd[i].xyz; float h=clamp(dot(q,d),-uG[i].w,uG[i].w); float r=length(q-d*h)+(n2.r-.5)*uGd[i].w*.9; float w=uGd[i].w*(1.-.85*pow(abs(h)/uG[i].w,2.)); float lip=smoothstep(w*1.9,w*1.1,r), in_=smoothstep(w*1.05,w*.55,r); sk=mix(sk,vec3(.36,.045,.03)*(.7+.6*n2.g),lip*.9); sk=mix(sk,vec3(.055,.002,.002)+vec3(.10,.01,.008)*n2.b,in_); gCav=mix(gCav,0.,in_); gCav=mix(gCav,1.,lip*(1.-in_)*.7); gWet=max(gWet,lip); }
        if(uCut.x!=0.){ float e=(vRef.y-uCut.y)*sign(uCut.x)+(n2.r-.5)*.006; float in_=smoothstep(.0,.004,e); vec3 fl=mix(vec3(.30,.030,.022),vec3(.10,.004,.004),n2.g); fl=mix(fl,vec3(.62,.50,.40)*.6,smoothstep(.030,.036,e)*step(.0,-vRef.z+.0)*smoothstep(.45,.6,n1.g)); sk=mix(sk,fl,in_); sk=mix(sk,vec3(.17,.006,.004),smoothstep(-.05-.05*n1.r,.0,e)*(1.-in_)*.95); gWet=max(gWet,smoothstep(-.06,.0,e)); }
        diffuseColor.rgb=sk*mix(vec3(1.),vec3(.62,.42,.38),(1.-gAO)*.6);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.62,.30,clamp(gWet*(.75+.6*smoothstep(.55,.8,texture2D(tN,vU*28.).r)),0.,1.))+ (texture2D(tN,vU*70.).g-.5)*.22; roughnessFactor=clamp(roughnessFactor,.18,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float va=0.; { float lim=smoothstep(.20,.30,abs(vRef.x))+smoothstep(-.30,-.55,vRef.y)*.6; float w=texture2D(tN,vec2(vU.x*13.,vU.y*7.)).r; va=smoothstep(.035,.0,abs(w-.5))*min(lim,1.); } float hgt=(gCav*.0078)+va*.0007+texture2D(tN,vU*38.).g*.00042+texture2D(tN,vU*90.).g*.00030+texture2D(tN,vU*210.).r*.00016; vec3 dpx=dFdx(-vViewPosition), dpy=dFdy(-vViewPosition); float hx=dFdx(hgt),hy=dFdy(hgt); vec3 r1=cross(dpy,normal), r2=cross(normal,dpx); float det=dot(dpx,r1); det*=(float(gl_FrontFacing)*2.-1.); vec3 gr=sign(det)*(hx*r1+hy*r2); normal=normalize(abs(det)*normal-clamp(gr,-abs(det)*.7,abs(det)*.7)); }`)
      .replace('#include <opaque_fragment>', `{ float nl=dot(normalize(vWN),uSunDir); float band=smoothstep(-.35,.12,nl)*(1.-smoothstep(.05,.55,nl)); outgoingLight+=diffuseColor.rgb*vec3(.80,.17,.07)*band*.26; outgoingLight*=mix(vec3(1.),vec3(gAO),.55); vec3 vd=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,vd),0.,1.),3.5); outgoingLight+=fr*vec3(.10,.075,.055)*gAO; }
        #include <opaque_fragment>`);
  };
  return m;
}
export function eyeMaterial(col = '#4a2f18') {
  const u = { uIris: { value: new THREE.Color(col) }, uLook: { value: new THREE.Vector2() } }; const m = new THREE.MeshStandardMaterial({ roughness: .12, color: '#ffffff' }); m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aEye; varying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aEye;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE; uniform vec3 uIris; uniform vec2 uLook;').replace('#include <map_fragment>', `vec3 e=normalize(vE); float r=length(e.xy-uLook)+(e.z<0.?2.:0.); float a=atan(e.y-uLook.y,e.x-uLook.x); vec3 scl=mix(vec3(.80,.74,.68),vec3(.72,.42,.34),smoothstep(.55,1.,r)); vec3 iris=uIris*(1.1+.5*sin(a*23.)*sin(a*11.))*mix(1.5,.35,smoothstep(.18,.44,r)); vec3 c=mix(iris,scl,smoothstep(.42,.46,r)); c*=smoothstep(.15,.19,r); diffuseColor.rgb=c*(.55+.45*smoothstep(.55,.0,e.y));`); }; return m;
}
export function hairMaterial(o) { // o: {col,len,curl,comb,which,mus}
  const u = { tB: { value: D.texB }, tN: { value: noiseTex() }, uLen: { value: o.len }, uCurl: { value: o.curl || 0 }, uComb: { value: new THREE.Vector3(...(o.comb || [0, -.5, -.2])) }, uMus: { value: o.mus ? 1 : 0 }, uB: { value: o.which === 'beard' ? 1 : 0 }, uTip: { value: new THREE.Color(o.tip || o.col) }, uFreq: { value: o.freq || 420 } };
  const m = new THREE.MeshStandardMaterial({ color: o.col, roughness: .62, side: THREE.DoubleSide }); m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRef; attribute float aL; varying vec3 vRef; varying vec2 vU; varying float vL; uniform float uLen; uniform vec3 uComb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRef=aRef; vU=uv; vL=aL; transformed+=(objectNormal+uComb*aL*1.1)*uLen*aL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRef; varying vec2 vU; varying float vL; uniform sampler2D tB,tN; uniform float uCurl,uMus,uB,uFreq; uniform vec3 uTip;').replace('#include <map_fragment>', `
      vec3 mB=texture2D(tB,vU).rgb; float k=uB>.5?mB.g:mB.r; if(uMus>.5) k*=smoothstep(.7545,.7575,vRef.y);
      vec2 q=vU+(texture2D(tN,vU*22.).rg-.5)*uCurl*.02*(.3+vL); vec2 c=floor(q*uFreq); float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453); float h2=fract(h*57.31); vec2 f=fract(q*uFreq)-.5; float cl=texture2D(tN,vU*30.).r;
      float lim=mix(h,cl*1.35-.15,uCurl*.75)*.75+.3; if(vL>lim*smoothstep(.15,.7,k)*1.05||length(f)>.72-.45*vL||k<.12) discard;
      float cm=texture2D(tN,vU*13.+3.).g; diffuseColor.rgb=mix(diffuseColor.rgb*(.16+.26*h2),mix(diffuseColor.rgb,uTip,vL)*(.42+.52*h2),vL*vL)*mix(.45,1.0,vL)*(.55+.80*smoothstep(.30,.70,cm)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.18);`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=.22; reflectedLight.directSpecular*=.7;'); }; return m;
}
const GP = {
  linen: 'float w=sin(vG.y*900.)*sin(vG.z*180.); vec3 n0=texture2D(tN,vec2(vG.z*.6,vG.y*3.)).rgb; H=n0.r*.004+w*.0002; diffuseColor.rgb*=.72+.5*n0.r; rough=.95;',
  toga: 'float zf=smoothstep(-.03,.03,vRef.z),d=vRef.y*.95+vRef.x*mix(-.75,.95,zf); vec2 fq=vec2(vRef.x*1.3+vRef.z,d); float wa=texture2D(tN,fq*vec2(1.1,.9)).r; float s1=sin(d*46.+wa*9.),s2=sin(d*97.+wa*15.+1.); float fo=s1*.62+s2*.38; vec3 n0=texture2D(tN,fq*vec2(2.,3.)).rgb; H=fo*.0085+n0.r*.003; diffuseColor.rgb*=(.44+.56*smoothstep(-.95,.55,fo))*(.78+.36*n0.g); diffuseColor.rgb=mix(diffuseColor.rgb,uC2*(.6+.5*n0.r),smoothstep(.046,.042,vG.x)*smoothstep(.006,.010,vG.x)); rough=.95;',
  quilt: 'float b=abs(fract(vG.y*uF)-.5)*2.; float c=abs(fract(vG.z*3.2)-.5)*2.; H=(sqrt(max(0.,1.-b*b*b))*.006); vec3 n0=texture2D(tN,vec2(vG.z*.8,vG.y*5.)).rgb; float fr=texture2D(tN,vec2(vG.z*3.,vG.y*24.)).g; diffuseColor.rgb*=(.55+.5*(1.-b*b*b*b))*(.66+.55*n0.g); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.58,.42),smoothstep(.45,.8,n0.r+fr*.18)); H+=fr*.0008-smoothstep(.10,.0,c)*.002; rough=.92;',
  wrap: 'float s=vG.y*uF+vG.z*.16+sin(vG.z*2.)*.04; float b=fract(s); H=b*.004; vec3 n0=texture2D(tN,vec2(vG.z*.7,vG.y*4.)).rgb; float fr=texture2D(tN,vec2(vG.z*2.3,vG.y*22.)).g; diffuseColor.rgb*=mix(1.,.62+.42*smoothstep(0.,.22,b+(fr-.5)*.16),.8)*(.62+.62*n0.g); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.56,.40),smoothstep(.42,.78,n0.r+fr*.2)); H+=fr*.0009; rough=.95;',
  scale: 'float s=vG.y*uF; float b=fract(s); H=(1.-b)*.0035; vec3 n0=texture2D(tN,vec2(vG.z*.9,vG.y*2.)).rgb; diffuseColor.rgb*=(.45+.6*smoothstep(0.,.14,b)*smoothstep(1.,.86,b))*(.75+.45*n0.r); float rv=length(vec2((fract(vG.z*1.27)-.5)*.35,(b-.5)*.16)); H+=smoothstep(.022,.012,rv)*.0015; rough=mix(.26,.5,n0.b); metal=1.;',
  plate: 'vec3 n0=texture2D(tN,vec2(vG.z*.4,vG.y*2.)).rgb; H=smoothstep(.0,.006,vG.x)*-.0+smoothstep(.012,.006,vG.x)*.003+n0.b*.0006+orn(vG)*.0022; diffuseColor.rgb*=.85+.35*n0.r; diffuseColor.rgb*=mix(1.,.6,smoothstep(.6,.8,n0.g)*.5); { float rg=smoothstep(.16,.0,abs(vG.z)), rim=smoothstep(.004,.007,vG.x)*smoothstep(.016,.012,vG.x), gv=smoothstep(.016,.019,vG.x)*smoothstep(.025,.021,vG.x)+smoothstep(.20,.26,abs(vG.z))*smoothstep(.36,.30,abs(vG.z)); H+=rg*.004+rim*.003-gv*.0015; diffuseColor.rgb*=1.+rg*.30+rim*.45-gv*.42; } rough=mix(.22,.42,n0.b); metal=1.;',
  mail: 'vec2 g=vec2(vG.z*46.,vG.y*230.); g.x+=step(1.,mod(g.y,2.))*.5; vec2 f=fract(g)-.5; float r=length(f*vec2(1.,1.1)); float o=smoothstep(.12,.0,abs(r-.36)); vec3 n0=texture2D(tN,vRef.xy*5.).rgb; H=o*.0016; diffuseColor.rgb*=(.16+1.0*o)*(.7+.5*n0.r); rough=mix(.75,.34,o); metal=.25+.75*o;',
  belt: 'vec3 n0=texture2D(tN,vec2(vG.z*.6,vG.y*4.)).rgb; vec2 g=vec2(vG.z*4.2,vG.y*15.); vec2 f=fract(g)-.5; float st=smoothstep(.34,.24,length(f*vec2(1.,1.2))); H=st*.003+n0.r*.001+smoothstep(.01,.004,vG.x)*.002; float mt=max(st,step(vG.x,.008)); diffuseColor.rgb=mix(uC2*(.5+.6*n0.r),diffuseColor.rgb,mt); rough=mix(.75,.32,mt); metal=mt;',
};
export function garmentMaterial(kind, o = {}) {
  const u = { tN: { value: noiseTex() }, uF: { value: o.f || 40 }, uC2: { value: new THREE.Color(o.c2 || '#3a2213') }, uDirt: { value: kind === 'plate' || kind === 'scale' ? .16 : .5 }, uBlood: { value: 0 }, uOrn: { value: o.orn || 0 } };
  const m = new THREE.MeshStandardMaterial({ color: o.col || '#c8b48c', side: THREE.DoubleSide, roughness: .9 }); m.userData.u = u; m.envMapIntensity = kind === 'plate' || kind === 'scale' ? 1.7 : 1.15;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aG; varying vec3 vG; attribute vec3 aRef; varying vec3 vRef;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG; vRef=aRef;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG; varying vec3 vRef; uniform sampler2D tN; uniform float uF,uDirt,uBlood,uOrn; uniform vec3 uC2; float H,rough,metal;
      float orn(vec3 g){ if(uOrn<.5) return 0.; float x=g.z,y=g.y; if(uOrn<1.5){ return smoothstep(.10,.04,abs(sin(y*34.)*.35-x))+smoothstep(.10,.04,abs(-sin(y*34.)*.35-x)); } if(uOrn<2.5){ vec2 q=vec2(x*2.2,(y-.16)*11.); float r=length(q),a=atan(q.y,q.x); return smoothstep(1.,.92,r)*smoothstep(.72,.8,r)+smoothstep(.55+.12*sin(a*8.),.45,r); } float b=abs(fract(y*18.+abs(x)*1.2)-.5); return smoothstep(.12,.05,b)*step(abs(x),1.1); }`)
      .replace('#include <map_fragment>', `H=0.; rough=.9; metal=0.; if(vG.x+(texture2D(tN,vRef.xy*14.).r-.5)*.0025<0.) discard; ${GP[kind]} vec3 dn=texture2D(tN,vRef.xy*3.+vRef.z).rgb; float dd=uDirt*smoothstep(.5,.85,dn.g+smoothstep(-.5,-.85,vRef.y)*.35); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.25,.155)*(.7+.5*dn.r),dd*.75); rough=mix(rough,.95,dd); metal*=1.-dd*.8; float bb=smoothstep(.62,.7,dn.r+uBlood*.35)*step(.01,uBlood); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.006,.004),bb*.9); diffuseColor.rgb*=.55+.45*smoothstep(0.,.006,vG.x);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
      .replace('#include <normal_fragment_maps>', `{ vec3 dpx=dFdx(-vViewPosition), dpy=dFdy(-vViewPosition); float hx=dFdx(H),hy=dFdy(H); vec3 r1=cross(dpy,normal), r2=cross(normal,dpx); float det=dot(dpx,r1); det*=(float(gl_FrontFacing)*2.-1.); vec3 gr=sign(det)*(hx*r1+hy*r2); normal=normalize(abs(det)*normal-clamp(gr,-abs(det)*.8,abs(det)*.8)); }`); if (kind === 'plate' || kind === 'scale') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 vd=normalize(vViewPosition); float f=pow(1.-abs(dot(normal,vd)),2.5); vec3 r=inverseTransformDirection(reflect(-vd,normal),viewMatrix); vec3 g=diffuseColor.rgb; float mk=metal*(1.-bb*.8); outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.5,.2)))*g/max(.12,max(g.r,max(g.g,g.b))),.7*mk); outgoingLight+=g*(smoothstep(-.35,.65,r.y)*.75+f*.55+.10)*mk; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'g_' + kind; return m;
}
