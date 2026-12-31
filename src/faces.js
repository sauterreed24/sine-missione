// What a man's face does. Every face can blink, snarl, shout, drop its jaw, fear, flinch, grin, grieve, set its teeth, round its lips and smirk.
// Three things add up on it: the man he is, how the fight is going for him, and what has just happened to him.
import { V, clamp, damp, smooth } from './util.js';
import { audio } from './audio.js';
import { temperOf } from './speech.js';
import { idOf } from './fighters.js';
export const FX = { blink: 0, snarl: 1, shout: 2, jaw: 3, fear: 4, pain: 5, grin: 6, sad: 7, press: 8, round: 9, smirk: 10 };
const N = 11, X = FX, w = new Float32Array(N), t1 = V(), t2 = V(), hq = { x: 0, y: 0, z: 0, w: 1 };
// at rest: rage, ice, pride, grim. lid: how far his eyes are narrowed
const REST = [{ snarl: .20, press: .34, lid: .06 }, { press: .30, lid: .20 }, { smirk: .36, press: .10, lid: .12 }, { sad: .20, press: .34, lid: .04 }];
export const MIENS = [['', 'By his voice'], [0, 'Furious'], [1, 'Cold'], [2, 'Proud'], [3, 'Grim']];
export const mienOf = (look, bank = 0) => typeof look?.mien === 'number' ? clamp(Math.round(look.mien), 0, 3) : temperOf('', bank); // the player picks how his man carries his face
// what comes over him for a moment: the look, and how long it stays
const FEEL = {
  hate: [{ snarl: .75, press: .4 }, 1.4], roar: [{ shout: .85, snarl: .6 }, 1.1], scorn: [{ smirk: 1, lid: .2 }, 1.8], joy: [{ grin: .95, jaw: .16 }, 2.4], glee: [{ grin: .75, snarl: .35 }, 1.4],
  shock: [{ fear: .95, jaw: .22 }, .9], dread: [{ fear: .85, sad: .3, jaw: .08 }, 2], wince: [{ pain: .9 }, .7], grief: [{ sad: 1, lid: .1 }, 3], cold: [{ press: .7, lid: .25 }, 2], proud: [{ smirk: .5, press: .25 }, 3], beg: [{ sad: .9, fear: .5, jaw: .12 }, 4] };
const ANSWER = { // the same thing takes four men four ways
  hit: ['hate', 'cold', 'shock', 'wince'], land: ['glee', 'cold', 'scorn', 'cold'], win: ['roar', 'cold', 'joy', 'grief'], lose: ['hate', 'cold', 'dread', 'grief'], dare: ['hate', 'scorn', 'scorn', 'cold'], slip: ['hate', 'cold', 'shock', 'cold'] };
export function feel(fig, what, k = 1, dur) { if (!fig) return; const f = FEEL[ANSWER[what]?.[fig.temper ?? 3] || what]; if (f) fig.felt = { w: f[0], t: 0, d: dur || f[1], k }; }
/** Once a frame for each man in a fight: how he is doing. */
export function mind(m, foe) {
  const f = m.fig; if (!f || m.beast) return; f.temper ??= m.player ? mienOf(m.o?.look, m.vo?.[0] ?? 0) : temperOf(m.o && idOf(m.o), m.vo?.[0] ?? 0); const h = f.mind || (f.mind = {}); h.hp = clamp(m.hp / m.maxHp, 0, 1); h.wind = clamp(1 - m.st / m.maxSt, 0, 1); h.edge = foe && foe.maxHp ? h.hp - clamp(foe.hp / foe.maxHp, 0, 1) : 0;
  h.act = m.state === 'attack' ? 1 : m.blocking || m.state === 'block' ? .55 : 0; h.dazed = m.state === 'stagger' || m.state === 'down' ? 1 : 0;
}
/** Called by the figure when it has been posed. Returns nothing; writes the weights into mi. */
export function face(f, mi, dt, snarl, shout, lids) {
  const T = f.temper ?? 3, R = REST[T], h = f.mind; w.fill(0); let lid = R.lid, q = f.faceK ?? 1; const put = (o, k) => { for (const n in o) if (n === 'lid') lid += o[n] * k; else w[X[n]] += o[n] * k; };
  if (f.dead) { // the muscles let go, one after another
    f.deadT = (f.deadT || 0) + dt; const g = smooth(0, 1.6, f.deadT); w[X.pain] = .8 * (1 - g); w[X.shout] = .5 * (1 - g); w[X.jaw] = .34 * g; w[X.sad] = .30 * g; lids = lerp2(.15, .62, g); lid = 0;
  } else {
    f.deadT = 0; put(R, q);
    if (h) {
      const low = smooth(.45, .10, h.hp), tired = smooth(.45, .9, h.wind) + (f.fatigue || 0) * .5, b = Math.max(0, Math.sin((f.breath || 0) * 1.0));
      w[X.jaw] += clamp(tired, 0, 1) * (.10 + .16 * b); w[X.sad] += tired * .18; w[X.press] *= 1 - clamp(tired, 0, 1) * .8; w[X.press] += h.act * .35;
      if (low) put([{ snarl: .55, fear: .12 }, { press: .35, fear: .22, pain: .15 }, { fear: .62, sad: .2, smirk: -.36 }, { pain: .30, press: .25 }][T], low);
      if (h.edge > .3 && !low) put([{ glee: 0, snarl: .1, grin: .22 }, { lid: .06 }, { smirk: .35 }, {}][T], smooth(.3, .6, h.edge)); if (h.dazed) { w[X.pain] += .35; w[X.jaw] += .14; lid += .12; }
    }
    const e = f.felt; if (e) { e.t += dt; const k = e.k * smooth(0, .10, e.t) * smooth(e.d, e.d * .55, e.t); if (e.t >= e.d) f.felt = null; for (const i of [X.smirk, X.sad, X.press, X.grin]) w[i] *= 1 - k * .7; put(e.w, k); }
    const p = f.pain || 0; if (p) { w[X.pain] += p; w[X.shout] += p * (T === 1 ? .15 : .42); w[X.snarl] += p * (T ? .15 : .4); for (const i of [X.smirk, X.grin, X.fear]) w[i] *= 1 - Math.min(1, p); }
    w[X.snarl] += snarl; w[X.shout] += shout;
    const s = f.talk; if (s) { // the lips follow the recording: how far open, and how wide
      const o = s.o, loud = s.loud; for (const i of [X.press, X.jaw]) w[i] *= .15; for (const i of [X.shout, X.snarl, X.smirk, X.grin, X.sad]) w[i] *= .55; w[X.jaw] += o * (loud ? .62 : .46); w[X.round] += clamp(.55 - s.w, 0, .5) * (.35 + o) * 1.3; w[X.grin] += clamp(s.w - .55, 0, .5) * (.3 + o) * .8; w[X.press] += s.shut * .35; w[X.fear] += (loud ? 0 : .16) * s.beat; w[X.snarl] += (loud ? .45 : .10) * s.beat; }
  }
  const open = w[X.shout] + w[X.jaw] * .9 + w[X.round] * .4, over = Math.max(1, open / 1.05); w[X.shout] /= over; w[X.jaw] /= over; for (const i of [X.press, X.smirk, X.grin, X.sad]) w[i] *= clamp(1.15 - open * .75, .25, 1); // one mouth cannot do two things
  const mouth = w[X.snarl] + w[X.pain] + w[X.grin] + w[X.smirk] + w[X.sad] + w[X.press], m2 = Math.max(1, mouth / 1.35); if (m2 > 1) for (const i of [X.snarl, X.pain, X.grin, X.smirk, X.sad, X.press]) w[i] /= m2;
  const E = f.expr; w[X.blink] = Math.max(clamp(lids), clamp(lid * (1 - w[X.fear]) - w[X.snarl] * .1, 0, .34)); mi[0] = w[0] === clamp(lids) ? w[0] : damp(E[0] || 0, w[0], 12, dt); E[0] = mi[0];
  for (let i = 1; i < N && i < mi.length; i++) mi[i] = E[i] = damp(E[i] || 0, clamp(w[i], 0, 1.15), f.talk && (i === X.jaw || i === X.round) ? 30 : f.dead ? 5 : f.pain > .5 ? 22 : 11, dt);
}
const lerp2 = (a, b, k) => a + (b - a) * k;
/** The skin creases where the face folds: between the brows, across the forehead, beside the mouth, at the corners of the eyes. */
export function crease(u, mi, age = .2) { const k = .75 + age * .6; u.set(k * clamp(mi[1] * .8 + mi[8] * .5 + mi[5] * .8 + mi[2] * .3), k * clamp(mi[4] * .95 + mi[7] * .6 + mi[10] * .35), k * clamp(mi[1] * .7 + mi[5] * .7 + mi[6] * .9 + mi[10] * .5 + mi[2] * .4), k * clamp(mi[6] * .7 + mi[5] + mi[1] * .35)); }
/** The eyes go to what he is looking at before the head does, and are never quite still. */
export function gaze(f, u, dt) {
  const H = f.D.bi.head, at = f.lookAt || f.watch, g = f.gz || (f.gz = { x: 0, y: 0, jx: 0, jy: 0, t: 0 }); let x = 0, y = 0; if (f.dead) { x = g.x * .98; y = damp(g.y, .16, 2, dt); } else {
    if ((g.t -= dt) < 0) { g.t = .25 + Math.random() * 1.6; g.jx = (Math.random() - .5) * .09; g.jy = (Math.random() - .5) * .05; if (f.pain < .3 && f.blink > .4 && Math.random() < .12) f.blink = 0; }
    if (at) { const q = f.wq[H]; hq.x = -q.x; hq.y = -q.y; hq.z = -q.z; hq.w = q.w; t1.copy(at).sub(t2.copy(f.wp[H])).applyQuaternion(hq); t1.y -= .09; if (t1.z > .05) { x = clamp(t1.x / t1.z, -.42, .42); y = clamp(t1.y / t1.z, -.26, .24); } } x += g.jx; y += g.jy; }
  g.x = damp(g.x, x, 26, dt); g.y = damp(g.y, y, 26, dt); u.set(g.x, g.y);
}
// ---- the mouth while a recording plays. S comes from audio.say: {t0, d, m, rate}
export function lips(talk, S, t) {
  const x = S ? t * S.rate * 25 : t * 25, i = Math.floor(x), M = S?.m, at = (k, c) => M ? +(M[k * 2 + c] ?? 0) / 9 : c ? .5 + .4 * Math.sin(k * 1.3) : Math.max(0, Math.sin(k * .9) * .5 + Math.sin(k * .37) * .4), fr = x - i; const o = at(i, 0) * (1 - fr) + at(i + 1, 0) * fr; talk.o = o; talk.w = at(i, 1) * (1 - fr) + at(i + 1, 1) * fr; talk.shut = o < .10 ? 1 : 0; talk.beat = Math.max((talk.beat || 0) * .94, o > .6 ? o : 0);
}
