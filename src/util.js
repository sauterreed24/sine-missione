// Small maths kit shared by every module.
import * as THREE from 'three';
export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const dampAngle = (a, b, k, dt) => a + wrapPi(b - a) * (1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); f.pick = a => a[Math.floor(f() * a.length)]; f.int = (a, b) => Math.floor(a + (b - a + 1) * f()); return f; }
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const fem = t => String(t).replace(/\b(he|him|his|himself|He|Him|His)\b/g, x => ({ he: 'she', him: 'her', his: 'her', himself: 'herself', He: 'She', Him: 'Her', His: 'Her' })[x]);
export const roman = n => { if (n <= 0) return 'nil'; let r = ''; for (const [v, s] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { r += s; n -= v; } return r; };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Rotation taking the bind frame (dir a, side b) to the world frame (dir c, side d).
const X = V(), Y = V(), Z = V(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
function frameQuat(dir, side, q) { Y.copy(dir).normalize(); X.copy(side).addScaledVector(Y, -side.dot(Y)); if (X.lengthSq() < 1e-8) { X.set(Math.abs(Y.x) > .9 ? 0 : 1, 0, Math.abs(Y.x) > .9 ? 1 : 0).addScaledVector(Y, -Y.x); } X.normalize(); Z.crossVectors(X, Y); M1.makeBasis(X, Y, Z); return q.setFromRotationMatrix(M1); }
export function aimQuat(a, b, c, d, out) { frameQuat(a, b, Q1); frameQuat(c, d, Q2); return out.copy(Q2).multiply(Q1.invert()); }
export function noiseTexture(size = 256, seed = 7, oct = 5) { // tileable fbm: R,G,B = three octaves mixes, A = white
  const r = rng(seed), d = new Uint8Array(size * size * 4), layers = [];
  const mk = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = r(); return (u, v) => { const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = g[(yi % n) * n + xi % n], b = g[(yi % n) * n + (xi + 1) % n], c = g[((yi + 1) % n) * n + xi % n], e = g[((yi + 1) % n) * n + (xi + 1) % n]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy; }; };
  for (let c = 0; c < 3; c++) { const L = []; for (let o = 0; o < oct; o++) L.push(mk(4 << (o + (c === 2 ? 2 : 0)))); layers.push(L); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; for (let c = 0; c < 3; c++) { let s = 0, a = .5; for (const f of layers[c]) { s += f(x / size, y / size) * a; a *= .5; } d[i + c] = clamp((s - .5) * 1.5 + .5) * 255; } d[i + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let _noise; export const noiseTex = () => _noise || (_noise = noiseTexture());
