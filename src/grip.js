// A fist that closes on what it holds. Every finger bends joint by joint until it touches the handle, and the thumb comes round and lies over them.
// Worked out once for each hand, for a handle lying more and more slantwise across the palm; the pictures in between are blended.
import * as THREE from 'three';
import { V, clamp } from './util.js';
const SL = [-.35, -.1, .15, .4, .65, .9], MAX = [1.60, 1.85, 1.35], q = new THREE.Quaternion();
const line = (p, o, a) => { const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, d = x * a.x + y * a.y + z * a.z; return Math.sqrt(Math.max(0, x * x + y * y + z * z - d * d)); };
// J: where the joints are at rest. F: the three bones of each finger. b: the frame of the hand (figure.js). TA: the two ways a thumb bends. R: how thick the handle is, k: how big the man is
export function wrap(J, hand, F, b, TA, R, k = 1) {
  const N = F.map(f => { const t = J[f[2]].clone().sub(J[f[1]]); return [...f.map(i => J[i]), J[f[2]].clone().addScaledVector(t, .85)]; }); // the last point is the tip
  const run = (P, Q) => { const o = [], r = new THREE.Quaternion(); let p = P[0].clone().sub(hand); o.push(p); for (let i = 0; i < 3; i++) { r.multiply(Q[i]); p = P[i + 1].clone().sub(P[i]).applyQuaternion(r).add(p); o.push(p); } return o; };
  return SL.map(sl => {
    const axis = b.g.clone().applyQuaternion(q.setFromAxisAngle(b.pn, -sl * b.sg)).normalize(), O = b.G, A = [];
    for (let fi = 4; fi > 0; fi--) { const ax = b.curlAx.clone().applyQuaternion(q.setFromAxisAngle(b.pn, -sl * b.sg * .5)), an = [0, 0, 0], Q = [0, 1, 2].map(() => new THREE.Quaternion()), th = [.0105, .0095, .0088].map(x => x * k * (fi === 4 ? .86 : 1)); let miss = 0;
      for (let j = 0; j < 3; j++) { let hit = 0; for (let a = j ? .15 : .35; a <= MAX[j]; a += .03) { Q[j].setFromAxisAngle(ax, a); an[j] = a; const P = run(N[fi], Q), u = P[j], v = P[j + 1]; let d = 9; for (const t of j ? [.5, .8, 1] : [.55, .8, 1]) d = Math.min(d, line(u.clone().lerp(v, t), O, axis)); if (d < R * .9 + th[j] * .55) { hit = 1; break; } } if (!hit) miss++; }
      A[fi] = miss > 1 || miss && an[0] >= MAX[0] - .05 ? null : an; }
    // a finger the handle runs past closes like the one beside it
    for (const fi of [3, 2, 1]) A[fi] ||= A[fi + 1]; for (const fi of [2, 3, 4]) A[fi] ||= A[fi - 1]; for (const fi of [1, 2, 3, 4]) A[fi] = (A[fi] || [1.2, 1.4, .8]).slice();
    // the thumb
    const up = axis, tip = O.clone().addScaledVector(b.pn, R + .021 * k).addScaledVector(b.fd, .006 * k).addScaledVector(up, .020 * k), mid = O.clone().addScaledVector(b.pn, R + .014 * k).addScaledVector(b.fd, -.022 * k).addScaledVector(up, .024 * k);
    const T = [.3, .3, .4, .4], qt = T => [new THREE.Quaternion().setFromAxisAngle(TA[1], T[0]).multiply(q.setFromAxisAngle(TA[0], T[1])), new THREE.Quaternion().setFromAxisAngle(TA[0], T[2]), new THREE.Quaternion().setFromAxisAngle(TA[0], T[3])], lo = [-.5, -.3, -.1, -.1], hi = [1.2, 1.3, 1.1, 1.2];
    const cost = T => { const P = run(N[0], qt(T)); let c = P[3].distanceToSquared(tip) + .6 * P[2].distanceToSquared(mid); for (const t of [P[2], P[3], P[2].clone().lerp(P[3], .5)]) { const d = line(t, O, axis) - R - .010 * k; if (d < 0) c += 4 * d * d; } return c * 1e4 + .02 * (T[0] * T[0] + T[1] * T[1]) + .01 * (T[2] * T[2] + T[3] * T[3]); };
    let c = cost(T); for (let s = .4; s > .02; s *= .6) for (let n = 0; n < 3; n++) for (let i = 0; i < 4; i++) for (const g of [-s, s]) { const o = T[i]; T[i] = clamp(o + g, lo[i], hi[i]); const d = cost(T); if (d < c) c = d; else T[i] = o; }
    A[0] = T; return A; });
}
const out = [[0, 0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
export function closed(W, sl) { const u = clamp((sl - SL[0]) / .25, 0, SL.length - 1.001), i = Math.floor(u), f = u - i; for (let a = 0; a < 5; a++) for (let j = 0; j < out[a].length; j++) out[a][j] = W[i][a][j] * (1 - f) + W[i + 1][a][j] * f; return out; }
// how thick the thing is where the fist goes round it
export function girth(obj) { const v = V(); let r = 0, n = 0; const L = []; obj.updateMatrixWorld(true); obj.traverse(o => { const p = o.isMesh && o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (Math.abs(v.y) < .04) L.push(Math.hypot(v.x, v.z)); } }); L.sort((a, b) => a - b); return L.length ? clamp(L[Math.floor(L.length * .7)], .011, .019) : .015; }
