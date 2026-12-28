// The beasts' bodies: bones, sculpted muscle, hide, coat and mane. One build per species, then shared.
import * as THREE from 'three';
import { V, clamp, lerp, smooth, noiseTex, rng } from './util.js';
import { engine } from './engine.js';
export const BN = ['pelvis', 'spine', 'chest', 'neck', 'head', 'jaw', 'tail0', 'tail1', 'tail2', 'tail3']; for (const s of 'lr') BN.push('upF' + s, 'loF' + s, 'pwF' + s, 'upH' + s, 'loH' + s, 'mtH' + s, 'pwH' + s);
export const BI = Object.fromEntries(BN.map((n, i) => [n, i]));
const t1 = V(), t2 = V();
let FUR = null; export async function loadHide(base, img) { const im = await img(base + 'fur.webp'); FUR = new THREE.Texture(im); FUR.wrapS = FUR.wrapT = THREE.RepeatWrapping; FUR.anisotropy = 8; FUR.generateMipmaps = true; FUR.minFilter = THREE.LinearMipmapLinearFilter; FUR.needsUpdate = true; }

// ---- the sculpture: joints, and tapered shapes blended around them. Metres, facing +z.
export function sculpt(sp) {
  const { rb, rl, rh } = sp, bear = sp.kind === 'bear', J = {}, P = [];
  const p = (b, a, ra, c, rc, o = {}) => P.push({ b: BI[b], a, ra, c, rc, sx: o.sx || 1, sy: o.sy || 1, k: o.k ?? .055, jaw: b === 'jaw', cut: o.cut });
  const hipY = bear ? .86 : .93, chY = bear ? .84 : .88, HZ = .84 + (bear ? .02 : 0), HY = bear ? .98 : sp.mane ? 1.06 : 1.05;
  Object.assign(J, { pelvis: V(0, hipY, -.52), spine: V(0, hipY, -.18), chest: V(0, chY + .02, .16), neck: V(0, chY + .10, .50), head: V(0, HY - .03, .76), jaw: V(0, HY - .055, .84), tail0: V(0, hipY + .07, -.70), tail1: V(0, hipY - .04, -.87), tail2: V(0, .64, -1.02), tail3: V(0, .47, -1.13) });
  const h = (x, y, z) => V(x * rh, HY + y * rh, HZ + z * rh), hp = (b, a, ra, c, rc, o) => p(b, h(...a), ra * rh, h(...c), rc * rh, { ...o, k: (o?.k ?? .03) * rh }), both = f => { f(1); f(-1); };
  // trunk
  if (bear) {
    p('chest', V(0, chY - .02, .36), .30, V(0, chY, .02), .295, { sx: .84 }); p('spine', V(0, chY + .01, .02), .29, V(0, hipY - .05, -.36), .295, { sx: .88 }); p('pelvis', V(0, hipY - .04, -.40), .275, V(0, hipY - .09, -.58), .215, { sx: .94 });
    p('chest', V(0, chY + .215, .26), .165, V(0, chY + .150, .02), .15, { sx: .95, k: .09 }); p('chest', V(0, chY - .17, .40), .12, V(0, chY - .19, .04), .13, { sx: 1.1 }); p('spine', V(0, chY - .19, 0), .13, V(0, hipY - .24, -.32), .12, { sx: 1.2, k: .08 });
    p('neck', V(0, chY + .05, .40), .245, V(0, HY - .025, .76), .165, { sx: .92, k: .08 });
  } else {
    p('chest', V(0, chY - .045, .35), .222 * rb, V(0, chY - .02, .02), .205 * rb, { sx: .78 }); p('spine', V(0, chY, .02), .195 * rb, V(0, hipY - .006, -.36), .142 * rb, { sx: .82 }); p('pelvis', V(0, hipY - .02, -.42), .160 * rb, V(0, hipY - .055, -.60), .128 * rb, { sx: .92 });
    p('chest', V(0, chY + .165, .33), .070 * rb, V(0, chY + .150, .14), .058 * rb, { k: .06 }); p('chest', V(0, chY - .150, .42), .085 * rb, V(0, chY - .150, .06), .090 * rb, { sx: .85, k: .05 }); p('spine', V(0, chY - .10, -.02), .10 * rb, V(0, hipY - .09, -.36), .068 * rb, { sx: .9, k: .05 });
    p('neck', V(0, chY + .03, .40), .190 * rb, V(0, HY - .035, .75), .118 * rh, { sx: .84 });
  }
  if (bear) headBear(hp, both); else headCat(hp, both, sp);
  // tail
  if (sp.tail) { const T = ['tail0', 'tail1', 'tail2', 'tail3'], end = V(0, .33, -1.22), q = sp.mane ? .8 : 1.05; T.forEach((n, i) => { const b = i < 3 ? J[T[i + 1]] : end; p(n, J[n], (.036 - i * .005) * q, b, (.031 - i * .005) * q, { k: .02 }); }); if (sp.mane) p('tail3', V(0, .36, -1.17), .030, V(0, .29, -1.27), .022, { k: .02 }); } else p('tail0', V(0, hipY - .02, -.66), .07, V(0, hipY - .12, -.74), .045);
  // legs
  for (const s of [1, -1]) { const q = s > 0 ? 'l' : 'r', w = bear ? 1.22 : 1, X = x => x * s * w, U = bear ? 1.12 : 1, m = { k: .024 }, r = rl;
    const Sf = V(X(.125), chY - .01, .38), El = V(X(.145), .56, .29), Wr = V(X(.138), .185, .37), To = V(X(.138), .045, .47), Hi = V(X(.11), hipY - .02, -.50), Kn = V(X(.150), .56, -.33), Hk = V(X(.135), bear ? .20 : .33, bear ? -.60 : -.68), An = V(X(.135), .085, bear ? -.58 : -.62), Th = V(X(.135), .042, -.50);
    J['upF' + q] = Sf; J['loF' + q] = El; J['pwF' + q] = Wr; J['toF' + q] = To; J['upH' + q] = Hi; J['loH' + q] = Kn; J['mtH' + q] = Hk; J['pwH' + q] = An; J['toH' + q] = Th;
    p('upF' + q, V(X(.10), chY + .03, .40), .112 * r, El, .064 * r, { sx: .8 }); p('loF' + q, El, .060 * r, Wr, (bear ? .056 : .037) * r); p('pwF' + q, Wr, (bear ? .054 : .038) * r, V(To.x, .062, To.z - .04), .044 * r, { k: .03 });
    p('upH' + q, V(X(.10), hipY - .06, -.50), .135 * r, Kn, .076 * r, { sx: .75 }); p('loH' + q, Kn, .066 * r, Hk, (bear ? .050 : .030) * r, { k: .04 }); p('mtH' + q, Hk, (bear ? .050 : .030) * r, An, (bear ? .050 : .032) * r, { k: .03 }); p('pwH' + q, An, .038 * r, V(Th.x, .052, Th.z - .03), .040 * r, { k: .03 });
    // shoulder blade, point of the shoulder, triceps, forearm, wrist
    p('upF' + q, V(X(.098 * Math.min(1, rb)), chY + .165 * U * Math.min(1, rb), .27), .046 * r * Math.min(1, rb), V(X(.158), chY - .045, .425), .066 * r, { sx: .66, k: .026 }); p('upF' + q, V(X(.142), chY + .03, .22), .062 * r, V(X(.152), .600, .255), .044 * r, { sx: .66, ...m }); p('loF' + q, V(X(.146), .575, .232), .024 * r, V(X(.142), .505, .262), .030 * r, { k: .016 }); p('loF' + q, V(X(.158), .525, .315), .048 * r, V(X(.142), .335, .355), .030 * r, { sx: .8, ...m }); p('loF' + q, V(X(.128), .51, .27), .040 * r, V(X(.134), .36, .325), .024 * r, { sx: .8, ...m }); p('loF' + q, V(X(.138), .222, .352), .034 * r, V(X(.138), .180, .366), .036 * r, { k: .02 });
    // haunch, thigh, hamstring, calf, hock
    p('upH' + q, V(X(.100), hipY + .040, -.44), .062 * r, V(X(.130), hipY - .11, -.60), .084 * r, { sx: .66, k: .028 }); p('upH' + q, V(X(.148), hipY - .10, -.40), .078 * r, V(X(.162), .600, -.325), .054 * r, { sx: .60, ...m }); p('upH' + q, V(X(.140), hipY - .15, -.58), .072 * r, V(X(.152), .585, -.470), .040 * r, { sx: .62, ...m }); p('loH' + q, V(X(.152), .540, -.415), .048 * r, V(X(.140), .400, bear ? -.52 : -.585), .024 * r, { sx: .72, ...m }); p('mtH' + q, V(Hk.x, Hk.y + .020, Hk.z - .024), .021 * r, V(Hk.x, Hk.y - .035, Hk.z - .008), .023 * r, { k: .014 });
    // paws: a pad and four toes with knuckles (a bear has five and walks flat)
    const N = bear ? 5 : 4; for (const [T, b, f] of [[To, 'pwF', 1], [Th, 'pwH', .92]]) { const z = T.z, g = r * f; p(b + q, V(T.x, .048, z - .045), .046 * g, V(T.x, .044, z + .012), .050 * g, { sx: 1.25, k: .02 }); for (let i = 0; i < N; i++) { const u = (i - (N - 1) / 2) / ((N - 1) / 2), tx = T.x + u * .046 * g * (bear ? 1.1 : 1), tz = z + .030 - Math.abs(u) * .012; p(b + q, V(tx, .050, tz), .0205 * g * (bear ? .92 : 1), V(tx + u * .006, .028, tz + .040 * g), .0200 * g * (bear ? .9 : 1), { k: .007 }); } } }
  J.hz = HZ; J.hy = HY; J.rh = rh; J.h = h; J.eye = sp.eyeAt; J.fang = sp.fangAt; return { J, P };
}
function headCat(p, both, sp) { // a cat's skull: wide cheekbones, flat broad nose, square muzzle, heavy chin
  const L = sp.mane ? 1 : .90, W = sp.mane ? 1 : 1.0, m = z => .09 + (z - .09) * L; // L shortens the muzzle
  p('head', [0, .022, -.035], .092, [0, .030, .030], .076, { sx: 1.02, k: .035 }); p('head', [0, -.030, .02], .075, [0, -.040, m(.10)], .056, { sx: 1.2 });
  both(s => {
    p('head', [.026 * s, .044, .055], .042, [.0165 * s, .006, m(.172)], .0215, { k: .024 }); // the plank of the nose
    p('head', [.072 * s, -.010, .040], .038, [.054 * s, -.034, m(.098)], .029, { k: .026 }); // cheekbone
    p('head', [.062 * s, -.062, .000], .050, [.046 * s, -.074, .068], .036, { k: .028 }); // jaw muscle
    p('head', [.030 * s * W, -.040, m(.128)], .0390, [.0265 * s * W, -.043, m(.178)], .0290, { k: .022, sx: 1.12 }); // whisker pad
    p('head', [.050 * s, -.080, .062], .020, [.036 * s, -.074, m(.120)], .0215, { k: .014 }); p('head', [.036 * s, -.073, m(.118)], .0215, [.021 * s, -.066, m(.184)], .0175, { k: .010 }); // hanging lip
    p('head', [.020 * s, .0365, .1165], .0140, [.070 * s, .0500, .0850], .0135, { k: .026 }); // brow, low in the middle
    p('head', [.034 * s, .072, .010], .036, [.026 * s, .058, .070], .028, { k: .035 }); // forehead
    p('head', [.084 * s, .088, -.040], .036, [.100 * s, .122, -.046], .029, { k: .018 }); // ear
    p('head', [.104 * s, .122, -.008], .029, [.092 * s, .100, -.008], .021, { cut: 1, k: .010 });
    p('head', [.0530 * s, .0265, .124], .0170, [.0565 * s, .0265, .108], .0165, { cut: 1, k: .008 }); // socket
    p('head', [.034 * s, .0310, .1280], .0085, [.0740 * s, .0400, .1040], .0080, { k: .009 }); // lids
    p('head', [.034 * s, .0110, .1250], .0065, [.0710 * s, .0135, .1010], .0058, { k: .009 });
    p('head', [.0110 * s, -.0080, m(.1950)], .0090, [.0070 * s, -.0175, m(.2010)], .0075, { k: .008 }); // nose leather
    p('head', [.0130 * s, -.0160, m(.2115)], .0045, [.0215 * s, -.0140, m(.2010)], .0040, { cut: 1, k: .004 }); // nostril
    p('jaw', [.040 * s, -.092, .030], .026, [.018 * s, -.102, m(.140)], .025, { k: .02 });
  });
  p('head', [0, -.026, m(.2115)], .0024, [0, -.060, m(.2125)], .0028, { cut: 1, k: .009 }); // the split lip
  p('jaw', [0, -.082, .05], .024, [0, -.080, m(.150)], .015, { sx: 1.5, k: .008 }); p('jaw', [0, -.092, .02], .036, [0, -.095, m(.120)], .029, { sx: 1.2, k: .03 }); p('jaw', [0, -.096, m(.142)], .0275, [0, -.095, m(.166)], .0245, { sx: 1.22, k: .02 });
  sp.eyeAt = [.0545, .0245, .1040, .0160]; sp.fangAt = [[.0235, -.080, m(.168)], [.0195, -.074, m(.160)]]; sp.noseZ = m(.196); sp.lipZ = m(.10);
}
function headBear(p, both) { // a bear's: great round skull, small close eyes, a short dished snout
  p('head', [0, .020, -.045], .122, [0, .026, .015], .104, { sx: 1.04, k: .04 }); p('head', [0, -.035, .02], .090, [0, -.040, .10], .058, { sx: 1.12, k: .04 });
  p('head', [0, .012, .075], .052, [0, -.020, .185], .0330, { sx: 1.02, k: .026 }); // snout, set low under the brow
  p('head', [0, -.040, .10], .046, [0, -.046, .182], .0320, { sx: 1.08, k: .02 });
  both(s => {
    p('head', [.074 * s, -.014, .010], .060, [.052 * s, -.034, .070], .040, { k: .03 }); p('head', [.066 * s, -.070, -.02], .060, [.044 * s, -.076, .055], .036, { k: .03 });
    p('head', [.020 * s, .056, .082], .0180, [.066 * s, .060, .052], .0220, { k: .018 }); p('head', [.040 * s, .086, .01], .044, [.026 * s, .074, .058], .030, { k: .025 });
    p('head', [.022 * s, -.050, .130], .0290, [.015 * s, -.050, .186], .0225, { k: .014 });
    p('head', [.104 * s, .098, -.055], .036, [.120 * s, .130, -.060], .030, { k: .02 }); p('head', [.124 * s, .130, -.026], .027, [.114 * s, .110, -.024], .020, { cut: 1, k: .012 });
    p('head', [.0445 * s, .0325, .1045], .0125, [.0470 * s, .0325, .0920], .0125, { cut: 1, k: .008 }); p('head', [.030 * s, .0410, .1070], .0065, [.0620 * s, .0440, .0890], .0068, { k: .007 }); p('head', [.030 * s, .0225, .1050], .0052, [.0600 * s, .0220, .0870], .0055, { k: .006 });
    p('head', [.0110 * s, -.010, .206], .0155, [.0095 * s, -.0215, .209], .0125, { k: .008 }); p('head', [.0130 * s, -.0150, .2260], .0062, [.0250 * s, -.0130, .2120], .0050, { cut: 1, k: .004 });
    p('jaw', [.040 * s, -.094, .010], .028, [.014 * s, -.098, .130], .0200, { k: .02 });
  });
  p('jaw', [0, -.084, .04], .024, [0, -.082, .150], .013, { sx: 1.4, k: .008 }); p('jaw', [0, -.094, .01], .040, [0, -.096, .150], .0230, { sx: 1.25, k: .03 });
}
Object.assign(headBear, { eyeAt: [.0455, .0325, .0895, .0138], fangAt: [[.0200, -.084, .172], [.0165, -.074, .160]], noseZ: .200, lipZ: .09 });

// ---- the shapes as one distance field
const seg = (g, x, y, z) => { const a = g.a, c = g.c, dx = (c.x - a.x), dy = c.y - a.y, dz = c.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z, t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1)); const qx = (px - dx * t) / g.sx, qy = (py - dy * t) / g.sy, qz = pz - dz * t; return (Math.sqrt(qx * qx + qy * qy + qz * qz) - (g.ra + (g.rc - g.ra) * t)) * Math.min(1, g.sx); };
function field(P) { // only the shapes near a point are asked
  const C = .10, M = .17, box = new Map(), at = (i, j, k) => (i + 40) + 80 * ((j + 40) + 80 * (k + 40)), near = P.map((g, i) => { const r = Math.max(g.ra, g.rc) * Math.max(1, g.sx) + (g.cut ? .03 : M); return [Math.min(g.a.x, g.c.x) - r, Math.min(g.a.y, g.c.y) - r, Math.min(g.a.z, g.c.z) - r, Math.max(g.a.x, g.c.x) + r, Math.max(g.a.y, g.c.y) + r, Math.max(g.a.z, g.c.z) + r]; });
  const list = (i, j, k) => { const key = at(i, j, k); let l = box.get(key); if (!l) { l = P.filter((g, n) => { const b = near[n]; return b[0] < (i + 1) * C && b[3] > i * C && b[1] < (j + 1) * C && b[4] > j * C && b[2] < (k + 1) * C && b[5] > k * C; }); box.set(key, l); } return l; };
  return (x, y, z) => { let d = .4; const l = list(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C)); for (let n = 0; n < l.length; n++) { const g = l[n], e = seg(g, x, y, z), k = g.k; if (g.cut) { if (d + e > k) continue; const h = clamp(.5 - .5 * (d + e) / k); d = d + (-e - d) * h + k * h * (1 - h); continue; } if (e > d + k) continue; const h = clamp(.5 + .5 * (d - e) / k); d = d + (e - d) * h - k * h * (1 - h); } return d; };
}
function nets(f, lo, hi, h, keep) { // naive surface nets: one vertex per crossed cell
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, g = new Float32Array(nx * ny * nz), I = (x, y, z) => x + nx * (y + ny * z); for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) g[I(x, y, z)] = f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = []; for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { let sx = 0, sy = 0, sz = 0, n = 0; const c = i => g[I(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; let mask = 0; for (let i = 0; i < 8; i++) if (c(i) < 0) mask |= 1 << i; if (!mask || mask === 255) continue; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) { if (i & b) continue; const a = c(i), e = c(i | b); if ((a < 0) === (e < 0)) continue; const t = a / (a - e); sx += (i & 1) + (b === 1 ? t : 0); sy += (i >> 1 & 1) + (b === 2 ? t : 0); sz += (i >> 2) + (b === 4 ? t : 0); n++; } const wx = lo[0] + (x + sx / n) * h, wy = lo[1] + (y + sy / n) * h, wz = lo[2] + (z + sz / n) * h; if (keep && !keep(wx, wy, wz)) continue; id[I(x, y, z)] = pos.length / 3; pos.push(wx, wy, wz); }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); }; for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const a = g[I(x, y, z)] < 0; if (a !== g[I(x + 1, y, z)] < 0) quad(id[I(x, y - 1, z - 1)], id[I(x, y, z - 1)], id[I(x, y, z)], id[I(x, y - 1, z)], a); if (a !== g[I(x, y + 1, z)] < 0) quad(id[I(x - 1, y, z - 1)], id[I(x - 1, y, z)], id[I(x, y, z)], id[I(x, y, z - 1)], a); if (a !== g[I(x, y, z + 1)] < 0) quad(id[I(x - 1, y - 1, z)], id[I(x, y - 1, z)], id[I(x, y, z)], id[I(x - 1, y, z)], a); }
  return { pos, idx };
}
// ---- colour of the hide at a point
const C0 = new THREE.Color(), cc = h => new THREE.Color(h);
function painter(sp, J) {
  const tongue = cc('#8e4a42'), base = cc(sp.col[0]), belly = cc(sp.col[1]), dark = cc(sp.col[2]), nose = cc(sp.nose), gum = cc('#38100e'), white = cc(sp.pale), mane = cc(sp.col[3]), bear = sp.kind === 'bear', E = sp.eyeAt;
  return (c, x, y, z, gx, gy, gz, jaw) => { const hx = Math.abs(x) / J.rh, hy = (y - J.hy) / J.rh, hz = (z - J.hz) / J.rh, head = hz > -.03 && hy > -.17; let F = sp.fur;
    c.copy(base).lerp(belly, clamp(smooth(.05, -.8, gy) * smooth(.95, .5, y))); if (y < .34) { F *= .6; c.lerp(bear ? dark : belly, bear ? .45 : .22); }
    if (head) { F *= .34; if (bear) { c.lerp(belly, .45 * smooth(.07, .15, hz)); c.lerp(dark, .4 * smooth(.035, .015, Math.hypot(hx - .046, hy - .034, hz - .09))); }
      else { c.lerp(white, .88 * smooth(-.052, -.074, hy) * smooth(.03, .10, hz)); // chin and lips
        c.lerp(white, .60 * smooth(.030, .016, Math.hypot((hx - .032) * .8, hy + .042)) * smooth(.11, .15, hz)); // whisker pads
        c.lerp(white, .75 * smooth(.012, .006, Math.hypot((hx - .046) * .5, hy - .0065)) * smooth(.07, .10, hz)); // under the eye
        c.lerp(white, .22 * smooth(.013, .005, Math.hypot((hx - .044) * .5, hy - .068)) * smooth(.04, .08, hz)); // over it
        if (hz > .125) { const row = Math.abs(((hy + .030) / .0095) % 1 + (hy + .030 < 0 ? 1 : 0) - .5); if (hy < -.026 && hy > -.062 && hx > .014 && hx < .058) c.lerp(dark, .75 * smooth(.36, .5, row) * smooth(.2, .7, Math.sin(hz * 560 + Math.floor((hy + .030) / .0095) * 2))); }
        const lx = .034 - .10 * (hz - .112), ly = .018 - .42 * (hz - .112); if (hz > .102 && hz < .165) c.lerp(dark, .72 * smooth(.0075, .003, Math.hypot(hx - lx, (hy - ly) * .7))); // tear line
        c.lerp(dark, .22 * smooth(.022, .0, hx) * smooth(.045, .085, hy)); }
      const e = Math.hypot(hx - E[0], hy - E[1], hz - E[2]); if (e < E[3] * (bear ? 2.3 : 1.62)) { c.lerp(dark, .96 * smooth(E[3] * (bear ? 2.3 : 1.62), E[3] * 1.22, e)); if (e < E[3] * 1.5) F = 0; }
      if (hz > sp.noseZ - .006 && hy < (bear ? .02 : .0035) && hy > -.030 && hx < .030 && gz > .05 && !jaw) { const w = (bear ? .027 : .0225) - Math.max(0, -.010 - hy) * 1.05, k = smooth(w + .002, w - .002, hx) * smooth(bear ? .02 : .0045, bear ? .015 : .001, hy); c.lerp(nose, k); if (k > .5) F = 0; }
      if (!jaw && hy < -.030 && hx < .0035 && hz > sp.noseZ) { c.lerp(dark, .85); F = 0; }
      if (!jaw && gy < -.45 && hy < -.066 && hz > .035) { c.copy(gum); F = 0; }
      if (hx > .075 && hy > .085) c.lerp(gz > .1 ? white : dark, gz > .1 ? .25 : .5); }
    if (jaw) { F = .005; c.copy(bear ? belly : white); if (bear) c.lerp(base, .4); if (gy > .35) { c.copy(gum).lerp(tongue, smooth(.026, .018, hx) * smooth(.02, .06, hz)); F = 0; } else if (gy > -.1 && hz > .05) c.lerp(dark, .75); }
    // where long hair grows
    let m = 0; if (sp.mane) { const rim = Math.hypot(hx, (hy - .005) * (hy > 0 ? .95 : .86)) + .9 * Math.max(0, .055 - hz) - .25 * Math.max(0, hz - .055), nk = smooth(.10, .34, z) * smooth(.52, .68, y); m = head || hz > -.05 ? smooth(.086, .106, rim) * smooth(.105, .075, hz) * (jaw ? 0 : 1) : nk; if (hx > .066 && hy > .092 && hx < .14 && hz > -.075) m = 0; if (!head && y > .5 && y < .72 && gy < -.35 && z < .36) m = Math.max(m, .7 * smooth(-.10, .10, z)); if (z < -1.15) m = 1; c.lerp(mane, m * .9); F = lerp(F, z < -1.1 ? .02 : .030, m); }
    else if (sp.shag) m = jaw ? (gy < -.2 && hz < .10 ? .5 : 0) : head ? smooth(.135, .075, hz) * smooth(.018, .034, Math.hypot(hx - E[0], hy - E[1], hz - E[2])) * (hx > (bear ? .092 : .076) && hy > (bear ? .102 : .080) && (!bear || hz < -.010) ? 0 : 1) : smooth(.05, .17, y); if (sp.shag && !jaw) c.lerp(dark, .30 * m); if (hx > (sp.mane ? .066 : .086) && hy > (sp.mane ? .085 : .098) && hz > -.13 && hz < (sp.mane ? .02 : -.012) && hx < .16) { m = 0; F = sp.fur * .5; }
    return [F, m]; };
}
const cache = {};
export function build(kind, sp) {
  const L = engine.q?.shells || 9, key = kind + L + (engine.q?.fine ? 'f' : ''); if (cache[key]) return cache[key]; sp.kind = kind; if (kind === 'bear') Object.assign(sp, headBear); const { J, P } = sculpt(sp), main = P.filter(g => !g.jaw), jaw = P.filter(g => g.jaw), fm = field(main), fj = field(jaw), hz = J.hz - .07, hy = J.hy - .20; const inHead = (x, y, z) => z > hz && y > hy, fine = engine.q?.fine, hb = fine ? .0195 : .0245, hh = fine ? .0066 : .0092;
  const A = nets(fm, [-.46, -.02, -1.34], [.46, 1.40, J.hz + .06], hb, (x, y, z) => !(z > hz + .014 && y > hy + .014)), B = nets(fm, [-.24 * J.rh, hy - .02, hz - .02], [.24 * J.rh, J.hy + .21 * J.rh, J.hz + .25 * J.rh], hh, inHead), C = nets(fj, [-.12 * J.rh, J.hy - .16 * J.rh, J.hz - .08], [.12 * J.rh, J.hy - .02, J.hz + .23 * J.rh], hh);
  const pos = [], idx = [], tag = []; for (const [m, t] of [[A, 0], [B, 1], [C, 2]]) { const o = pos.length / 3; for (const v of m.pos) pos.push(v); for (const i of m.idx) idx.push(i + o); for (let i = 0; i < m.pos.length / 3; i++) tag.push(t); }
  const n = pos.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), fl = new Float32Array(n), mm = new Float32Array(n), cb = new Float32Array(n * 3), c = C0, dark = cc(sp.col[2]), byB = new Float32Array(BN.length), paint = painter(sp, J), ribs = !sp.shag;
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], f = tag[i] === 2 ? fj : fm, e = tag[i] ? .0025 : .004; let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    if (ribs && !tag[i]) { const w = smooth(-.32, -.18, z) * smooth(.24, .10, z) * smooth(.62, .72, y) * smooth(.98, .86, y) * smooth(.3, .7, Math.abs(gx)); if (w > 0) { gz += w * .20 * Math.cos((z + (y - .8) * .35) * 118); const k = Math.hypot(gx, gy, gz); gx /= k; gy /= k; gz /= k; } } // ribs under the skin
    nor.set([gx, gy, gz], i * 3); byB.fill(9); let dm = 9; for (const g of tag[i] === 2 ? jaw : main) { if (g.cut) continue; const d = Math.max(-.02, seg(g, x, y, z)); if (d < byB[g.b]) byB[g.b] = d; if (d < dm) dm = d; } const o = [...byB.keys()].sort((a, b) => byB[a] - byB[b]).slice(0, 4), ws = o.map(b => Math.exp(-(byB[b] - dm) / (tag[i] ? .012 : .030))), tot = ws.reduce((a, b) => a + b); o.forEach((b, k) => { si[i * 4 + k] = b; sw[i * 4 + k] = ws[k] / tot; });
    const [F, m] = paint(c, x, y, z, gx, gy, gz, tag[i] === 2); fl[i] = F; mm[i] = m; const hd = tag[i] > 0 && (z - J.hz) / J.rh > -.03;
    { let o = 0; for (const d of hd ? [.012, .035, .09] : [.03, .075, .16]) o += clamp(Math.min(f(x + gx * d, y + gy * d, z + gz * d), tag[i] === 2 ? fm(x + gx * d, y + gy * d, z + gz * d) : 9) / d); c.multiplyScalar(lerp(.22, 1.05, clamp(o / 3 * 1.3 - .27))); if (!hd) c.lerp(dark, .22 * smooth(.35, .98, gy) * (sp.pat ? .3 : 1)); }
    const hx = x / J.rh, hyy = (y - J.hy) / J.rh, cd = m > .3 && sp.mane ? (hd ? t1.set(hx * 5, hyy * 5 - .15, -.35) : t1.set(x * 1.2, -.85, -.35)) : hd ? t1.set(gx * .3, .1, -1) : y < .55 ? t1.set(0, -1, -.1) : t1.set(0, -.35, -1); cd.addScaledVector(t2.set(gx, gy, gz), -cd.dot(t2) * .9); if (sp.shag && !hd) cd.y -= .35; cb.set([cd.x, cd.y, cd.z], i * 3); c.toArray(col, i * 3); }
  const mk = (list, tri, layers, l0) => { const k = list.length, N = k * layers, a = (src, w, T = Float32Array) => { const o = new T(N * w); for (let l = 0; l < layers; l++) for (let j = 0; j < k; j++) for (let q = 0; q < w; q++) o[(l * k + j) * w + q] = src[list[j] * w + q]; return new THREE.BufferAttribute(o, w); }; const g = new THREE.BufferGeometry(); g.setAttribute('position', a(pos, 3)); g.setAttribute('normal', a(nor, 3)); g.setAttribute('color', a(col, 3)); g.setAttribute('skinIndex', a(si, 4, Uint16Array)); g.setAttribute('skinWeight', a(sw, 4)); g.setAttribute('aF', a(fl, 1)); g.setAttribute('aC', a(cb, 3)); const s = new Float32Array(N); for (let l = 0; l < layers; l++) s.fill(l0 ? (l + 1) / layers : 0, l * k, (l + 1) * k); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); const ix = new Uint32Array(tri.length * layers); for (let l = 0; l < layers; l++) for (let j = 0; j < tri.length; j++) ix[l * tri.length + j] = tri[j] + l * k; g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; };
  const sub = (test) => { const map = new Map(), list = [], tri = []; for (let t = 0; t < idx.length; t += 3) if (test(idx[t]) && test(idx[t + 1]) && test(idx[t + 2])) for (let k = 0; k < 3; k++) { const r = idx[t + k]; let m = map.get(r); if (m === undefined) { m = list.length; map.set(r, m); list.push(r); } tri.push(m); } return [list, tri]; };
  const all = Array.from({ length: n }, (_, i) => i), D = { pos, nor, cb, si, sw, idx, mm, f: fm, J }; return cache[key] = { J, sp, base: mk(all, idx, 1, 0), fur: mk(...sub(i => fl[i] > .002 && fl[i] <= .06), Math.max(3, Math.round(L * .36)), 1), mane: sp.mcol ? locks(sp, D) : null };
}
// ---- a mane, a tail tuft or a shaggy coat: ribbons of painted strands rooted in the hide. Neighbours lean the same way, so they fall in clumps.
const wob = (x, y, z, k) => Math.sin(x * 31 + k * 1.7 + Math.sin(z * 23 + k)) * .5 + Math.sin(y * 37 - z * 19 + k * 2.3) * .5;
function locks(sp, D) {
  const { pos: P, nor: N, cb, idx, mm, f, J } = D, bear = !sp.mane, R = rng(9), tri = [], cum = []; let A = 0; const a = V(), b = V(), c = V(); for (let t = 0; t < idx.length; t += 3) { const w = (mm[idx[t]] + mm[idx[t + 1]] + mm[idx[t + 2]]) / 3; if (w < (bear ? .4 : .25)) continue; a.fromArray(P, idx[t] * 3); b.fromArray(P, idx[t + 1] * 3).sub(a); c.fromArray(P, idx[t + 2] * 3).sub(a); A += b.cross(c).length() * w * (a.z < -1.1 ? 9 : 1) * (a.z > .72 ? 2.6 : 1); tri.push(t); cum.push(A); }
  const fine = engine.q?.fine, n = Math.round((bear ? 21000 : 9500) * (fine ? 1 : .42)), fat = fine ? 1 : 1.55, seg = bear ? 2 : 5, o = { p: [], n: [], u: [], t: [], r: [], i: [], w: [], c: [], x: [] }, q = V(), g = V(), d = V(), e = V(), sd = V(), nn = V();
  for (let k = 0; k < n; k++) { const x = (k + R()) / n * A; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < x ? lo = m + 1 : hi = m; } const t = tri[lo], v0 = idx[t], v = idx[t + Math.floor(R() * 3)]; let u = R(), w = R(); if (u + w > 1) { u = 1 - u; w = 1 - w; } a.fromArray(P, v0 * 3); b.fromArray(P, idx[t + 1] * 3).sub(a); c.fromArray(P, idx[t + 2] * 3).sub(a); q.copy(a).addScaledVector(b, u).addScaledVector(c, w); nn.fromArray(N, v * 3); g.fromArray(cb, v * 3);
    const tail = q.z < -1.1, face = bear ? smooth(.74, .98, q.z) : tail ? 0 : smooth(.62, .82, q.z), leg = bear ? smooth(.62, .42, q.y) : 0, hyy = (q.y - J.hy) / J.rh, low = bear ? 0 : smooth(1.02, .72, q.y) * (1 - face), k1 = wob(q.x, q.y, q.z, 1), k2 = wob(q.y, q.z, q.x, 4), mw = mm[v];
    const len = (bear ? lerp(lerp(.085, .058, leg), .024, face) : tail ? .10 : lerp(.17 + .09 * low, hyy > .06 ? .075 : .125, face)) * (.72 + .5 * R()) * lerp(bear ? .3 : .55, 1, clamp(mw * 1.3)), wd = (bear ? lerp(.0095, .0055, face) : tail ? .012 : lerp(.0165, .0125, face)) * (.75 + .5 * R()) * fat, card = Math.floor(R() * 4), rnd = R(), lay = R(), lift = bear ? lerp(.34, .22, face) : tail ? .25 : lerp(.42, .62, face) * (.4 + lay * .9);
    if (!bear && !tail) d.set(q.x * 2.6 + Math.sign(q.x) * .15 * face, lerp(-1.0, hyy * 5.5 - .05, face), lerp(-.42, -.55, face)); else d.copy(g).normalize(); const J1 = bear ? .30 : .26; d.x += k1 * J1 + (R() - .5) * .22; d.y += k2 * J1 * .8 + (R() - .5) * .22; d.z += (k1 - k2) * .12 + (R() - .5) * .22; d.normalize(); q.addScaledVector(nn, bear ? .004 * (1 - face) : -.003); const base = o.p.length / 3;
    const sh = bear ? (.80 + .45 * R() + .16 * k1) * lerp(1, 1.12, face) * lerp(1, .62, leg) * (1 + .30 * smooth(.9, 1.12, q.y)) : tail ? .30 : (.72 + .4 * R() + .14 * k1) * lerp(lerp(.62, .34, low), 1.35, face * smooth(-.09, .0, hyy + .05));
    for (let s = 0; s <= seg; s++) { const h = s / seg; e.copy(d).addScaledVector(nn, -d.dot(nn)).normalize().addScaledVector(nn, lerp(lift * 1.5, lift * .1, h)); e.y -= (bear ? .35 : .70) * h; e.x += k2 * .10 * h; e.normalize(); if (s) { q.addScaledVector(e, len / seg); const F = f(q.x, q.y, q.z), off = bear ? (.008 + .022 * lay * h) * (1 - .75 * face) : .004 + .022 * lay * h; if (F < off) q.addScaledVector(nn, off - F); }
      sd.crossVectors(e, nn).normalize().applyAxisAngle(e, (rnd - .5) * .9); const W = wd * .5 * (1 - .72 * h * h); for (const z of [-1, 1]) { o.p.push(q.x + sd.x * W * z, q.y + sd.y * W * z, q.z + sd.z * W * z); o.n.push(nn.x + sd.x * z * .35, nn.y + sd.y * z * .35 + .1, nn.z + sd.z * z * .35); o.u.push((card + (z < 0 ? .02 : .98)) / 4, .004 + h * .99); o.t.push(e.x, e.y, e.z); o.r.push(h, rnd, lay); o.c.push(sh, sh * (1 - .03 * lay), sh * (1 - .06 * lay)); for (let j = 0; j < 4; j++) { o.i.push(D.si[v * 4 + j]); o.w.push(D.sw[v * 4 + j]); } } if (s < seg) { const B = base + s * 2; o.x.push(B, B + 1, B + 3, B, B + 3, B + 2); } } }
  const G = new THREE.BufferGeometry(), F = (x, k) => new THREE.Float32BufferAttribute(x, k); G.setAttribute('position', F(o.p, 3)); G.setAttribute('normal', F(o.n, 3)); G.setAttribute('uv', F(o.u, 2)); G.setAttribute('aT', F(o.t, 3)); G.setAttribute('aP', F(o.r, 3)); G.setAttribute('color', F(o.c, 3)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.i, 4)); G.setAttribute('skinWeight', F(o.w, 4)); G.setIndex(o.x); return G;
}
// ---- the coat: combed short hair with relief, thin shells of it to soften the outline, and rosettes for a leopard
export function furMaterial(sp, shell) {
  const u = { tN: { value: noiseTex() }, tF: { value: FUR }, uWet: { value: 0 }, uPat: { value: sp.pat }, uRep: { value: sp.shag ? 4.2 : 7.2 }, uDark: { value: cc(sp.col[2]) } }, a2c = !!shell && engine.q.msaa > 1, m = new THREE.MeshStandardMaterial({ vertexColors: true, alphaToCoverage: a2c, roughness: .82, metalness: 0, side: shell ? THREE.DoubleSide : THREE.FrontSide }); m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aF,aS; attribute vec3 aC; varying vec3 vR,vRN; varying float vS,vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position; vRN=normal; vS=aS; vF=aF; transformed+=(normal*(1.-.35*aS)+aC*(.35+.65*aS))*aF*aS;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR,vRN; varying float vS,vF; uniform sampler2D tN,tF; uniform float uWet,uPat,uRep; uniform vec3 uDark; float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } vec3 fT; float fN;
      vec3 coat(vec3 p){ vec3 w=pow(abs(vRN),vec3(5.)); w/=w.x+w.y+w.z; float lg=1.-smoothstep(.50,.66,vR.y); p*=uRep; vec3 sd=mix(texture2D(tF,vec2(p.y,-p.z)).rgb,texture2D(tF,vec2(p.z,p.y)).rgb,lg); return sd*w.x+texture2D(tF,vec2(p.x,-p.z)).rgb*w.y+texture2D(tF,vec2(p.x,p.y)).rgb*w.z; }`).replace('#include <color_fragment>', `#include <color_fragment>
      vec3 an=abs(vRN); vec2 q=an.x>max(an.y,an.z)?vR.zy:an.y>an.z?vR.xz:vR.xy; vec3 n1=texture2D(tN,q*1.7).rgb,n2=texture2D(tN,q*6.3).rgb; fT=coat(vR); vec3 cl=coat(vR*.21+.37); cl.r=clamp((cl.r-.45)*2.2+.5,0.,1.)*.6+cl.g*.45; float hair=smoothstep(0.,.004,vF); fN=hair*smoothstep(8.,2.5,length(vViewPosition));
      if(vS>0.){ float k=fT.g*.62+fT.r*.42; float a=smoothstep(vS*.92+.04,vS*.92+.16,k); a*=smoothstep(.72,.30,abs(dot(normalize(vNormal),normalize(vViewPosition)))); if(a<FCUT) discard; diffuseColor.a=a; }
      if(uPat>.5&&vR.y>.12){ float hd=smoothstep(.74,.86,vR.z)*step(.9,vR.y), sm=max(hd,1.-smoothstep(.40,.56,vR.y)); vec2 p=q*mix(15.,mix(24.,38.,hd),step(.5,sm)); vec2 ip=floor(p),cc=vec2(0.); float best=9.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ vec2 o=ip+vec2(float(i),float(j)); vec2 w=o+.5+.32*vec2(sin(h21(o)*6.28),cos(h21(o+7.)*6.28)); vec2 e=p-w+(n1.rg-.5)*.5; float d=length(e*mix(vec2(1.),vec2(.8,1.15),h21(o+3.))); if(d<best){ best=d; cc=e; } }
        float an2=atan(cc.y,cc.x); best+=(n2.r-.5)*.10; float gap=smoothstep(.25,.5,sin(an2*3.+h21(floor(p)*0.+ip)*0.+n1.b*9.)*.5+.62); float ring=smoothstep(.42,.36,best)*smoothstep(.20,.26,best)*gap; float dt=smoothstep(.27,.20,best); float k=mix(ring,dt,step(.5,sm)); float core=smoothstep(.25,.18,best)*(1.-step(.5,sm)); diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.80,.62,.44),core),uDark,k*.94*smoothstep(-.95,-.3,vRN.y)*hair); }
      diffuseColor.rgb*=mix(1.,(.34+1.02*fT.r)*(.42+.90*fT.g),fN)*mix(1.,.58+.66*cl.r,hair)*mix(1.,mix(.90,1.09,n2.r*.4+n1.g*.6),hair); if(vS>0.) diffuseColor.rgb*=.74;
      float wb=uWet*smoothstep(.55,.75,texture2D(tN,q*2.3+.37).g+uWet*.25); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.008,.006),wb*.9);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(fN>0.&&vS<=0.){ float hh=fT.g*.0030,hx=coat(vR+dFdx(vR)).g*.0030-hh,hy=coat(vR+dFdy(vR)).g*.0030-hh; vec3 vp=-vViewPosition, sx=dFdx(vp),sy=dFdy(vp); vec3 r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(hx*r1+hy*r2); normal=normalize(abs(dt)*normal-gr*fN*clamp(abs(dt)/(abs(dt)+1e-9),0.,1.)); }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.38,.92,smoothstep(0.,.004,vF)),.35,uWet*.4);').replace('#include <opaque_fragment>', `{ vec3 vd=normalize(vViewPosition); float fr=pow(1.-clamp(abs(dot(normal,vd)),0.,1.),3.); outgoingLight+=fr*diffuseColor.rgb*.16; }
      #include <opaque_fragment>`); }; m.defines = { ...m.defines, FCUT: a2c ? '.10' : '.5' }; m.customProgramCacheKey = () => 'fur2' + (a2c ? 1 : 0); return m;
}
// ---- eyes, teeth, claws and whiskers, each hung on a bone
export function eyeMaterial(col, slit) { const m = new THREE.MeshStandardMaterial({ color: col, roughness: .06, metalness: 0 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=normalize(position);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <color_fragment>', `#include <color_fragment>
  float er=acos(clamp(normalize(vE).z,-1.,1.)), ea=atan(vE.y,vE.x); float fib=.78+.30*sin(ea*23.+sin(ea*7.)*2.)*sin(ea*41.); diffuseColor.rgb*=mix(1.55,.62,smoothstep(.22,.80,er))*fib; diffuseColor.rgb=mix(vec3(.004,.003,.002),diffuseColor.rgb,smoothstep(.235,.275,er)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.008,.006),smoothstep(.74,.90,er));`); }; m.customProgramCacheKey = () => 'beasteye'; return m; }
