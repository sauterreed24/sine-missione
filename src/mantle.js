// The toga and the woman's palla: one great sheet that hangs from the left shoulder, goes under the right arm and swings back up in folds.
import * as THREE from 'three';
import { smooth, clamp, lerp } from './util.js';
const TAU = Math.PI * 2, LEFT = Math.PI / 2;
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
// a soft-bottomed, sharp-crested fold, the way heavy wool gathers
const crest = p => { const s = .5 + .5 * Math.sin(p); return s * s * (3 - 2 * s) * .6 + (1 - Math.abs(Math.sin(p * .5 + .6))) * .4; };
export function mantle(sh, o = {}) { // o {hem: height of the lower edge above the ground, off, fine}
  const D = sh.D, k = sh.scale, j = sh.j, NA = 72, NY = 60, y0 = (o.hem ?? .13) * k, yT = j.neck_01.y, W = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', 'thigh_tw_l', 'thigh_tw_r', 'calf_l', 'calf_r', 'calf_tw_l', 'calf_tw_r'].map(n => D.bi[n]);
  const R = new Float32Array(NA * NY), at = (a, y) => R[((a % NA) + NA) % NA + clamp(y, 0, NY - 1) * NA], Y = y => y0 + (yT - y0) * y / (NY - 1);
  for (let v = 0; v < D.nb; v++) { let w = 0; for (let c = 0; c < 4; c++) if (W.includes(D.si[v * 4 + c])) w += D.sw[v * 4 + c]; if (w < 200) continue; const x = sh.P[v * 3], y = sh.P[v * 3 + 1], z = sh.P[v * 3 + 2], yi = Math.round((y - y0) / (yT - y0) * (NY - 1)); if (yi < 0 || yi >= NY) continue; const a = ((Math.round(Math.atan2(x, z) / TAU * NA) % NA) + NA) % NA; const i = a + yi * NA; R[i] = Math.max(R[i], Math.hypot(x, z)); }
  // close the gaps, then let the cloth fall straight from whatever sticks out furthest above it
  const blur = (f, n) => { for (let q = 0; q < n; q++) { const S = R.slice(), g = (a, y) => S[((a % NA) + NA) % NA + clamp(y, 0, NY - 1) * NA]; for (let y = 0; y < NY; y++) for (let a = 0; a < NA; a++) R[a + y * NA] = f(g, a, y); } };
  blur((g, a, y) => Math.max(g(a, y), g(a - 1, y), g(a + 1, y), g(a, y - 1), g(a, y + 1)), 2);
  blur((g, a, y) => Math.max(g(a, y), .5 * (g(a - 5, y) + g(a + 5, y)) * .985), 3);
  for (let y = NY - 2; y >= 0; y--) for (let a = 0; a < NA; a++) R[a + y * NA] = Math.max(R[a + y * NA], R[a + (y + 1) * NA] * (Y(y) > j.pelvis.y ? .985 : .994));
  blur((g, a, y) => (g(a, y) * 2 + g(a - 1, y) + g(a + 1, y) + g(a, y - 1) + g(a, y + 1)) / 6, 5);
  const rad = (a, y) => { const q = a / TAU * NA, i = Math.floor(q), f = q - i, h = clamp((y - y0) / (yT - y0) * (NY - 1), 0, NY - 1), n = Math.floor(h), e = h - n; return lerp(lerp(at(i, n), at(i + 1, n), f), lerp(at(i, n + 1), at(i + 1, n + 1), f), e); };
  // where the sheet begins: high by the left shoulder, low under the right arm, and down out of the way of the left arm
  const top = a => { const r = .5 + .5 * Math.cos(wrap(a + LEFT)), l = Math.max(0, Math.cos(wrap(a - LEFT) * (a > LEFT || a < 0 ? .62 : 1))); return yT - k * (.085 + .235 * smooth(.12, .92, r) + .185 * l ** 6); };
  const hem = a => y0 + k * (.055 * (.5 + .5 * Math.cos(wrap(a + .9))) + (o.rise || 0) * (.5 + .5 * Math.cos(wrap(a + 1.2))));
  const NX = o.fine ? 132 : 84, NV = o.fine ? 72 : 46, n = (NX + 1) * (NV + 1), P = new Float32Array(n * 3), G = new Float32Array(n * 3), F = new Float32Array(n * 3), S = new Float32Array(n * 4), I = new Uint16Array(n * 4), uv = new Float32Array(n * 2), ix = [];
  const yL = yT - .06 * k, B = D.bi, sp = [[j.pelvis.y, B.pelvis], [j.spine_01.y, B.spine_01], [j.spine_02.y, B.spine_02], [j.spine_03.y, B.spine_03]], rk = .17 * k;
  for (let v = 0; v <= NV; v++) for (let u = 0; u <= NX; u++) { const i = v * (NX + 1) + u, a = -Math.PI + u / NX * TAU, t = v / NV, yt = top(a), yh = hem(a), y = lerp(yt, yh, t), low = (yT - y) / (yT - y0);
    const back = Math.abs(a) > LEFT, da = wrap(a - (back ? 2.3 : .85)), s = da * rk * 1.25, dn = yL - y, d = Math.hypot(s * 1.02, dn * .80) / k; // how far along the sheet from the shoulder it hangs from
    const we = smooth(.02, .22, Math.abs(Math.abs(a) - LEFT)), dr = lerp(d, dn / k * .55 + .1, 1 - we); // front and back swags meet quietly at the sides
    const down = smooth(.45, 1, low) * (back ? .85 : .7), wob = Math.sin(a * 3 + 1.3) * .5 + Math.sin(a * 5.1 + y * 4) * .35;
    const ph = dr * 47 + wob * 1.5, pv = a * 19 + Math.sin(a * 2 + 1) * 2 + Math.sin(y * 3) * .5; const f = lerp(crest(ph), crest(pv), down), big = lerp(Math.sin(dr * 21 + 1), Math.sin(a * 7 + .8), down);
    const ed = .79 + .03 * Math.sin(a * 3) - Math.hypot(wrap(a - .85) * rk * 1.275, dn * .8) / k - 1.1 * smooth(LEFT - .5, LEFT + .35, Math.abs(a)), over = smooth(-.012, .008, ed); // the fold that hangs over the front, and its edge
    const roll = Math.exp(-(((yt - y) / k - .024) ** 2) / .00042); let r = rad(a, y) + (o.off ?? .036) * k * (.9 + .5 * low) + (o.kick || 0) * k * smooth(.3, 1, t) + k * (.024 * f + .012 * big) * (.55 + .6 * smooth(.02, .16, (yt - y) / k)) + over * .013 * k + roll * .013 * k; r -= smooth(.012, 0, (yt - y) / k) * .034 * k; // tucked in at the top
    P[i * 3] = Math.sin(a) * r; P[i * 3 + 1] = y - Math.abs(Math.sin(pv)) * .004 * t; P[i * 3 + 2] = Math.cos(a) * r; G[i * 3] = Math.min((yt - y) / k, (y - yh) / k) + .002; G[i * 3 + 1] = ed; G[i * 3 + 2] = lerp(ph, pv, down) * .1; for (let c = 0; c < 3; c++) F[i * 3 + c] = P[i * 3 + c] / k; uv[i * 2] = u / NX; uv[i * 2 + 1] = t;
    if (y >= j.pelvis.y) { let q = 0; while (q < 2 && y > sp[q + 1][0]) q++; const e = clamp((y - sp[q][0]) / (sp[q + 1][0] - sp[q][0])); I[i * 4] = sp[q][1]; I[i * 4 + 1] = sp[q + 1][1]; S[i * 4] = 1 - e; S[i * 4 + 1] = e; }
    else { const g = smooth(j.pelvis.y - .02, j.calf_l.y, y) * .62, lf = smooth(-.13, .13, P[i * 3] * Math.sign(j.thigh_l.x)); I[i * 4] = B.pelvis; I[i * 4 + 1] = B.thigh_l; I[i * 4 + 2] = B.thigh_r; S[i * 4] = 1 - g; S[i * 4 + 1] = g * lf; S[i * 4 + 2] = g * (1 - lf); }
    if (v < NV && u < NX) ix.push(i, i + NX + 1, i + 1, i + 1, i + NX + 1, i + NX + 2); }
  const g = new THREE.BufferGeometry(), A = (m, x, c) => g.setAttribute(m, new THREE.BufferAttribute(x, c)); A('position', P, 3); A('aG', G, 3); A('aRef', F, 3); A('uv', uv, 2); A('skinWeight', S, 4); A('skinIndex', I, 4); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let v = 0; v <= NV; v++) { const p = v * (NX + 1), q = p + NX, m = new THREE.Vector3(N.getX(p) + N.getX(q), N.getY(p) + N.getY(q), N.getZ(p) + N.getZ(q)).normalize(); N.setXYZ(p, m.x, m.y, m.z); N.setXYZ(q, m.x, m.y, m.z); } return g;
}
