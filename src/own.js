// The brutal strike each class has to itself. Every step waits for its moment (go), and nothing bleeds until steel or iron has touched it.
import { V } from './util.js';
import { audio } from './audio.js';
import { engine } from './engine.js';
import { POSES, REACT } from './moves.js';
const OFF = { l: [.10, -.55, -.75], ld: [.6, -.6, -.5], lk: [.2, .3, -.9], r: [.74, -.52, -.12], rd: [.7, -.45, -.3], rk: [0, -.4, .8] }; // both his arms flung wide: his own sword must not end up in the man who is killing him
export const OWN = { // where he starts, how close he stands, how long the camera stays, and what it is called
  murmillo: { name: 'Under the chin!', tip: 'The rim of the shield goes up under his jaw, then the sword goes in.', R: 1.0, from: { hYaw: .20, cYaw: .30, cPitch: .34, hy: -.30, lf: [.14, .38, .1], rf: [.15, -.34, .9], look: .6, l: [.06, -.52, .50], ld: [-.95, .1, .1], lk: [.1, -.2, 1], lel: .5, r: [.58, -.46, -.12], rd: [.3, .5, .6], snarl: 1, two: 0 }, dur: 2.5, shield: 1 },
  thraex: { name: 'Hamstrung!', tip: 'The curved blade takes his knee, then hooks in behind the collarbone.', R: 1.02, from: { hYaw: -.70, cYaw: -.40, cPitch: .30, hy: -.30, lf: [.15, .36, .1], rf: [.16, -.34, .8], look: .6, r: [.78, -.62, .05], rd: [.75, -.25, .4], rk: [0, -.4, .6], l: [.2, -.35, .5], ld: [-.9, 0, .1], snarl: 1, two: 0 }, dur: 2.6 },
  hoplomachus: { name: 'Leg, then heart!', tip: 'The spear goes into his thigh, and then into his chest.', R: 1.78, from: POSES.poleUp, dur: 2.6, pole: 1 },
  secutor: { name: 'Beaten down!', tip: 'The shield in his face, twice. Then the sword from below.', R: .98, from: { hYaw: .35, cYaw: .30, hy: -.14, hz: -.06, lf: [.14, .34, .1], rf: [.15, -.32, .8], look: .7, l: [.20, -.20, .28], ld: [-.95, .1, .1], lk: [.1, .1, 1], lel: .5, r: [.52, -.46, -.10], rd: [.2, .4, .8], snarl: 1, two: 0 }, dur: 2.8, shield: 1 },
  retiarius: { name: 'On the trident!', tip: 'Three points in the belly, and you walk him backwards on them.', R: 1.72, from: POSES.poleUp, dur: 2.8, pole: 1 },
  dimachaerus: { name: 'Both blades!', tip: 'One blade behind each collarbone, then out to both sides.', R: .94, from: { cPitch: -.26, hYaw: -.15, hy: -.06, look: .7, lf: [.14, .30, .1], rf: [.15, -.30, .8], r: [.40, .72, -.05], rd: [.1, .6, -.8], l: [.40, .72, -.05], ld: [.1, .6, -.8], rel: .5, lel: .5, snarl: 1, two: 0 }, dur: 2.4 },
  provocator: { name: 'Under the arm!', tip: 'You lift his sword arm away and stab where no armour is.', R: .98, from: { hYaw: .25, cYaw: .25, hy: -.18, lf: [.14, .36, .1], rf: [.15, -.32, .8], look: .7, l: [.12, -.28, .46], ld: [-.95, .1, .1], lk: [.1, .1, 1], lel: .4, r: [.44, -.40, -.26], rd: [-.05, .05, 1], rk: [0, -.8, .1], snarl: 1, two: 0 }, dur: 2.4 },
  scissor: { name: 'Hooked and opened!', tip: 'The hook pulls him on to your sword, and the sword goes up.', R: 1.12, from: { hYaw: .05, cYaw: .5, hy: -.12, look: .7, lf: [.14, .32, .1], rf: [.15, -.30, .8], l: [.68, .28, .20], ld: [.2, .4, .9], lk: [.6, .2, .6], r: [.42, -.42, -.24], rd: [-.05, .1, 1], rk: [0, -.8, .1], snarl: 1, two: 0 }, dur: 2.6 }
};
const HANDS = { // the arm positions these strikes need and nothing else has
  rimUp: { hYaw: -.05, cYaw: .10, cPitch: -.16, hy: -.02, hz: .16, lf: [.14, .44, .1], rf: [.15, -.36, 1], look: .5, l: [.02, .20, .60], ld: [-.95, .1, .1], lk: [.1, .35, 1], lel: .5, r: [.55, -.50, -.05], rd: [.3, .5, .6], shout: 1, snarl: 1, two: 0 },
  punch: { hYaw: -.35, cYaw: -.10, cPitch: .20, hy: -.14, hz: .18, lf: [.14, .46, .1], rf: [.15, -.38, .9], look: .6, l: [.00, .06, .74], ld: [-.95, .1, .1], lk: [.05, .1, 1], lel: .4, r: [.55, -.50, -.05], rd: [.3, .5, .6], shout: 1, snarl: 1, two: 0 },
  sweep: { hYaw: .20, cYaw: .55, cPitch: .52, hy: -.36, hz: .12, lf: [.15, .42, .1], rf: [.16, -.34, .9], look: .5, r: [-.06, -.72, .66], rd: [-.92, -.10, .35], rk: [-.3, -.3, -.8], l: [.5, -.5, .1], ld: [-.8, 0, .4], shout: 1, snarl: 1, two: 0 },
  high: { hYaw: -.45, cYaw: -.25, cPitch: -.12, hy: -.08, lf: [.15, .34, .1], rf: [.16, -.30, .8], look: .8, r: [.46, .66, .05], rd: [.1, .9, -.2], rk: [0, 0, 1], rel: .6, l: [.2, -.4, .5], ld: [-.9, 0, .1], snarl: 1, two: 0 },
  hookIn: { hYaw: .0, cYaw: .30, cPitch: .36, hy: -.18, hz: .14, lf: [.15, .40, .1], rf: [.16, -.34, .9], look: .8, r: [.02, .06, .72], rd: [-.20, -.45, .85], rk: [-.3, -.8, -.2], l: [.5, -.5, .1], ld: [-.8, 0, .4], shout: 1, snarl: 1, two: 0 },
  hookOut: { hYaw: -.35, cYaw: -.15, cPitch: .20, hy: -.24, hz: -.06, lf: [.15, .34, .1], rf: [.16, -.40, .9], look: .6, r: [.42, -.44, .18], rd: [.10, .25, .95], rk: [0, -.8, .3], l: [.4, -.5, .3], ld: [-.8, 0, .4], shout: 1, snarl: 1, two: 0 },
  down2: { cPitch: .34, hPitch: .14, hYaw: -.05, hy: -.12, hz: .12, lf: [.14, .40, .1], rf: [.15, -.34, .9], look: .7, r: [.17, .12, .62], rd: [-.12, -.50, .85], rk: [0, -.9, -.4], l: [.17, .12, .62], ld: [-.12, -.50, .85], lk: [0, -.9, -.4], shout: 1, snarl: 1, two: 0 },
  apart: { cPitch: -.10, hYaw: -.05, hy: -.16, hz: .0, lf: [.16, .34, .1], rf: [.17, -.34, .9], look: .5, r: [.86, -.06, .30], rd: [.90, .10, .30], rk: [.4, 0, -.8], l: [.86, -.06, .30], ld: [.90, .10, .30], lk: [.4, 0, -.8], shout: 1, snarl: 1, two: 0 },
  lift: { hYaw: -.10, cYaw: .05, cPitch: -.06, hy: -.08, hz: .12, lf: [.14, .42, .1], rf: [.15, -.34, .9], look: .7, l: [.26, .42, .50], ld: [-.85, .3, .2], lk: [.2, .5, .8], lel: .6, r: [.42, -.42, -.26], rd: [-.05, .12, 1], rk: [0, -.8, .1], shout: .8, snarl: 1, two: 0 },
  under: { hYaw: -.15, cYaw: .36, cPitch: .06, hy: -.18, hz: .18, lf: [.14, .48, .1], rf: [.15, -.42, .9], look: .8, l: [.30, .36, .42], ld: [-.85, .3, .2], lk: [.2, .5, .8], lel: .6, r: [-.02, -.20, .78], rd: [-.05, .22, 1], rk: [0, -.8, .1], shout: 1, snarl: 1, two: 0 },
  hookL: { hYaw: -.70, cYaw: -.30, cPitch: .10, hy: -.14, hz: .12, lf: [.14, .40, .1], rf: [.15, -.34, .9], look: .8, l: [-.10, .10, .80], ld: [-.95, .10, .20], lk: [-.3, -.1, 1], r: [.42, -.42, -.28], rd: [-.05, .1, 1], rk: [0, -.8, .1], snarl: 1, two: 0 },
  reel: { hYaw: -.35, cYaw: .12, cPitch: .10, hy: -.20, hz: -.06, lf: [.15, .36, .1], rf: [.16, -.42, .9], look: .8, l: [.22, -.14, .44], ld: [-.8, .3, .5], lk: [.6, -.3, .6], r: [.42, -.46, -.28], rd: [-.05, .05, 1], rk: [0, -.8, .1], shout: .7, snarl: 1, two: 0 },
  low: { hYaw: -.10, cYaw: .36, cPitch: .24, hy: -.26, hz: .16, lf: [.14, .46, .1], rf: [.15, -.42, .9], look: .7, l: [.24, -.10, .46], ld: [-.8, .3, .5], lk: [.6, -.3, .6], r: [.02, -.58, .70], rd: [-.05, .10, 1], rk: [0, -.8, .1], shout: 1, snarl: 1, two: 0 },
  gutUp: { hYaw: -.05, cYaw: .26, cPitch: -.10, hy: -.04, hz: .16, lf: [.14, .44, .1], rf: [.15, -.36, 1], look: .7, l: [.30, -.10, .46], ld: [-.8, .3, .5], lk: [.6, -.3, .6], r: [.02, .02, .66], rd: [-.05, .80, .60], rk: [0, -.6, .8], shout: 1, snarl: 1, two: 0 },
  // and what it does to him
  armUp: { hYaw: -.15, hy: -.06, cPitch: -.14, cRoll: .10, nPitch: .1, look: .4, r: [.62, .66, .12], rd: [.5, .7, -.4], l: [.10, -.55, -.75], ld: [.6, -.6, -.5], lk: [.2, .3, -.9], two: 0, shout: .8, snarl: 1 },
  hooked: { hYaw: -.05, hPitch: .16, cPitch: .52, hy: -.18, hz: .16, nPitch: .15, look: .2, r: [.76, -.40, -.05], rd: [.8, -.2, -.3], l: [.10, -.55, -.75], ld: [.6, -.6, -.5], lk: [.2, .3, -.9], two: 0, shout: 1, snarl: 1 },
  impaled: { hYaw: -.08, hPitch: .10, cPitch: .44, hy: -.12, hz: -.14, nPitch: -.10, look: .2, r: [.72, -.40, .10], rd: [.7, -.1, -.3], l: [.10, -.55, -.75], ld: [.6, -.6, -.5], lk: [.2, .3, -.9], two: 0, shout: 1, snarl: 1 }
};
export function ownStep(M, B, dt, go, h) { // h: hit (the blow that goes through the books), end, the two side directions
  const { a, b, d } = B, { sd, fr, full, bone, chest } = h, y = B.y, back = y + Math.PI, face = (x = 0, v = -.02, z = .11) => bone('head', x, v, z);
  const bleed = (at, v, k) => { if (full) M.fx.blood(at, v, k); }, cut = (at, dir, l, w = .010) => { if (full) { b.fig.gash(at, dir, l, w); b.fig.wound(at, .05); } }, spurt = (name, p, dir, t, k) => { if (!full) return; const o = V(); M.fx.spurt(() => b.fig.pointOn(name, p, o), () => dir.clone().applyQuaternion(b.fig.wq[b.fig.D.bi[name]]), t, k); };
  const smash = (at, k, spray) => { M.sfx('bash', at, 1); M.sfx('crack', at, 1); M.sfx('crunch', at, .9); M.impact(k, at, d); b.fig.pain = 1; if (b.gear.helm) M.fx.sparks(at, d, 22); else if (full) { M.fx.blood(at, spray, .6); b.fig.wound(face(0, .02), .03); b.fig.splash(at, .08, 14, .006); } };
  const helmOff = v => { if (b.gear.helm && b.helmHp < 40 && !b.boss) { b.helmHp = 0; b.flyOff('helm', v); M.ev('helmoff', b); } };
  if (B.cls === 'murmillo') { // the rim of the big shield comes up under his jaw, and the short sword goes in where his guard was
    if (go(0, .22)) { B.R = .74; M.pose(a, HANDS.rimUp, 30, y); M.sfx('swing', a.pos, .9); M.sfx('yell', a.pos, .9, a); }
    if (go(1, .30)) { const at = face(0, -.08); smash(at, .8, V(d.x * .2, 1.1, d.z * .2)); M.sfx('wood', at, 1); M.pose(b, { ...REACT.headB, ...OFF, hy: -.02, cPitch: -.42, nPitch: -.6 }, 22, back); helmOff(V(d.x * .4, 1, d.z * .4)); audio.crowd('ooh', .9); }
    if (go(2, .52)) { B.R = .96; M.pose(a, POSES.thrustUp, 15, y); }
    if (go(3, .84)) { engine.slowmo(.26, .6); B.R = .90; M.pose(a, POSES.thrustIn, 24, y); M.sfx('thrust', a.pos, 1); }
    if (go(4, .94)) { const at = chest(0, -.10); M.sfx('stab', at, 1); cut(at, V(0, 1, 0), .034); if (full) M.sfx('splat', at, 1); B.last = h.hit(at, V(fr.x * .6 + sd.x * .3, .4, fr.z * .6 + sd.z * .3), .18, true); M.pose(b, { ...REACT.gut, ...OFF }, 18, back); spurt('spine_03', V(0, -.10, .14), V(0, .2, 1), 2.0, .5); }
    if (go(5, 1.24)) { M.pose(a, HANDS.punch, 26, y); M.sfx('wood', a.pos, .9); }
    if (go(6, 1.32)) h.end(d, 4.0);
  } else if (B.cls === 'thraex') { // the curved blade goes behind the knee, and then over the collarbone and back out
    if (go(0, .20)) { M.pose(a, HANDS.sweep, 26, y); M.sfx('swing', a.pos, 1); }
    if (go(1, .29)) { const k = bone('calf_l', 0, .02, -.05); M.sfx('slash', k, 1); M.sfx('crunch', k, .8); cut(k, V(1, 0, 0), .05, .012); M.impact(.65, k, sd); bleed(k, V(-sd.x * .8, .25, -sd.z * .8), .7); b.wounds.leg = 1; b.fig.pain = 1; M.sfx('hurt', k, 1, b); M.pose(b, { ...POSES.kneel, ...OFF, cPitch: .20, hPitch: .06 }, 14, back); M.fx.dust(b.pos, 10, 1); }
    if (go(2, .50)) M.pose(a, HANDS.high, 13, y);
    if (go(3, .86)) { engine.slowmo(.26, .75); B.R = .86; M.pose(a, HANDS.hookIn, 24, y); M.sfx('swing', a.pos, 1); M.sfx('yell', a.pos, 1, a); }
    if (go(4, .95)) { const at = chest(.09, .21, .05); M.sfx('stab', at, 1); cut(at, V(.5, .8, 0), .045, .012); M.impact(.6, at, d); bleed(at, V(sd.x * .3, .9, sd.z * .3), .6); b.fig.pain = 1; }
    if (go(5, 1.20)) { M.pose(a, HANDS.hookOut, 24, y); const at = chest(.07, .08); M.sfx('slash', at, 1); if (full) M.sfx('splat', at, 1); cut(at, V(.4, -.9, 0), .07, .013); B.last = h.hit(at, V(fr.x * .8 + sd.x * .3, .7, fr.z * .8 + sd.z * .3), .19, true); spurt('spine_03', V(.08, .13, .06), V(.3, 1, .5), 2.4, .55); }
    if (go(6, 1.48)) h.end(V(fr.x * .8 + sd.x * .4, 0, fr.z * .8 + sd.z * .4), 1.6);
  } else if (B.cls === 'hoplomachus') { // low, so that he looks down; then high
    if (go(0, .22)) { const c = V(); M.aim(a, { ...POSES.poleIn, r: [.14, -.70, .44], rd: [-.08, -.42, .92] }, 20, y, () => b.fig.pointOn('thigh_l', V(0, -.20, .02), c), 16); M.sfx('thrust', a.pos, 1); }
    if (go(1, .36)) { const at = bone('thigh_l', 0, -.20, .08); M.sfx('stab', at, 1); cut(at, V(0, 1, 0), .034); M.impact(.6, at, d); bleed(at, V(fr.x * .6 + sd.x * .3, .3, fr.z * .6 + sd.z * .3), .8); b.wounds.leg = 1; b.fig.pain = 1; M.sfx('hurt', at, 1, b); M.pose(b, { ...REACT.legL, ...OFF }, 16, back); }
    if (go(2, .60)) { M.pose(a, POSES.poleUp, 15, y); const at = bone('thigh_l', 0, -.20, .08); bleed(at, V(fr.x * .9, .4, fr.z * .9), .7); if (full) M.sfx('squelch', at, .8); }
    if (go(3, .94)) { engine.slowmo(.26, .7); const c = V(); M.aim(a, { ...POSES.poleIn, r: [.14, -.30, .46], rd: [-.08, -.02, 1] }, 21, y, () => b.fig.pointOn('spine_03', V(.02, .04, .02), c), 16); M.sfx('thrust', a.pos, 1); M.sfx('yell', a.pos, 1, a); }
    if (go(4, 1.08)) { const at = chest(.02, .04); M.sfx('stab', at, 1); if (full) M.sfx('splat', at, 1); cut(at, V(0, 1, 0), .036, .011); B.last = h.hit(at, V(fr.x * .5 + sd.x * .4, .5, fr.z * .5 + sd.z * .4), .19, true); M.pose(b, { ...REACT.gut, ...OFF }, 16, back); spurt('spine_03', V(.02, .04, .14), V(0, .2, 1), 2.2, .5); }
    if (go(5, 1.40)) h.end(d, 2.6);
  } else if (B.cls === 'secutor') { // iron and wood in the face, twice, and when he folds the sword is waiting underneath
    const hitOne = n => { const at = face(); smash(at, n ? .85 : .6, V(d.x * .5 + sd.x * (n ? -.6 : .6), .5, d.z * .5 + sd.z * (n ? -.6 : .6))); M.sfx('wood', at, .9); M.pose(b, n ? { ...REACT.gut, ...OFF, cPitch: .5 } : { ...REACT.headB, ...OFF }, 20, back); if (n) helmOff(d); b.fig.impulse?.(d, 14); audio.crowd('ooh', .8); };
    if (go(0, .16)) { M.pose(a, HANDS.punch, 30, y); M.sfx('grunt', a.pos, .9, a); }
    if (go(1, .24)) hitOne(0);
    if (go(2, .40)) M.pose(a, OWN.secutor.from, 18, y);
    if (go(3, .60)) { M.pose(a, HANDS.punch, 32, y); M.sfx('yell', a.pos, .9, a); }
    if (go(4, .68)) hitOne(1);
    if (go(5, .86)) M.pose(a, POSES.thrustUp, 17, y);
    if (go(6, 1.12)) { engine.slowmo(.26, .6); B.R = .90; M.pose(a, HANDS.low, 24, y); M.sfx('thrust', a.pos, 1); }
    if (go(7, 1.21)) { const at = bone('spine_02', 0, -.02, .12); M.sfx('stab', at, 1); if (full) M.sfx('splat', at, 1); cut(at, V(0, 1, 0), .036, .011); B.last = h.hit(at, V(fr.x * .6 - sd.x * .3, .3, fr.z * .6 - sd.z * .3), .17, true); spurt('spine_02', V(0, -.02, .13), V(0, .1, 1), 2.0, .5); }
    if (go(8, 1.50)) h.end(V(d.x * .8 + sd.x * .5, 0, d.z * .8 + sd.z * .5), 2.6);
  } else if (B.cls === 'retiarius') { // three points in the belly, and he is walked backwards on them
    if (go(0, .22)) { engine.slowmo(.35, .4); const c = V(); M.aim(a, POSES.poleIn, 20, y, () => b.fig.pointOn('spine_02', V(0, 0, .04), c), 16); M.sfx('thrust', a.pos, 1); }
    if (go(1, .36)) { const at = bone('spine_02', 0, 0, .12); M.sfx('stab', at, 1); for (const x of [-.06, 0, .06]) cut(bone('spine_02', x, 0, .12), V(0, 1, 0), .024, .009); h.hit(at, V(fr.x * .5, .35, fr.z * .5), .10); M.pose(b, HANDS.impaled, 16, back); B.push = 1; M.sfx('yell', a.pos, 1, a); }
    if (B.push && t2(B) < 1.0) { const v = 2.5 * dt, x = b.pos.x + d.x * v, z = b.pos.z + d.z * v, A = M.arena; const near = q => Math.hypot(q.x - x - d.x * .5, q.z - z - d.z * .5) < .8; if (Math.hypot(x / (A.a - .8), z / (A.b - .8)) < 1 && !M.men.some(m => m !== a && m !== b && m.hp > 0 && near(m.pos)) && !(M.stage?.embers || []).some(e => e.t > 0 && near(e))) { b.pos.x = x; b.pos.z = z; a.pos.x += d.x * v; a.pos.z += d.z * v; } if ((B.drip = (B.drip || 0) + dt) > .11) { B.drip = 0; M.fx.dust(V(b.pos.x, .05, b.pos.z), 4, .6); bleed(bone('spine_02', 0, 0, .13), V(fr.x * .4, .1, fr.z * .4), .25); } }
    if (go(2, 1.02)) { B.push = 0; engine.slowmo(.3, .5); M.pose(a, { ...POSES.poleIn, cYaw: -.10, hYaw: -.62, hy: -.16, r: [.34, -.40, .46], rd: [-.42, -.02, .92] }, 20, y); M.sfx('grunt', a.pos, 1, a); }
    if (go(3, 1.12)) { const at = bone('spine_02', 0, .02, .12); if (full) { M.sfx('squelch', at, 1); M.sfx('splat', at, 1); } cut(at, V(.9, .4, 0), .07, .012); B.last = h.hit(at, V(fr.x * .6 + sd.x * .6, .5, fr.z * .6 + sd.z * .6), .11, true); spurt('spine_02', V(0, .02, .13), V(0, .15, 1), 2.4, .55); }
    if (go(4, 1.32)) h.end(V(d.x * .6 + sd.x * .8, 0, d.z * .6 + sd.z * .8), 3.0);
  } else if (B.cls === 'dimachaerus') { // one blade behind each collarbone, a breath, and out to both sides
    if (go(0, .24)) { engine.slowmo(.3, .5); M.pose(a, HANDS.down2, 24, y); M.sfx('swing', a.pos, 1); M.sfx('yell', a.pos, 1, a); }
    if (go(1, .33)) { for (const s of [1, -1]) { const at = chest(.10 * s, .21, .05); cut(at, V(.4 * s, .9, 0), .040, .012); bleed(at, V(-sd.x * s * .4, .9, -sd.z * s * .4), .5); } const at = chest(0, .18, .06); M.sfx('stab', at, 1); M.sfx('crunch', at, 1); h.hit(at, V(fr.x * .3, .9, fr.z * .3), .09); M.pose(b, { ...REACT.gut, ...OFF, cPitch: .12, hy: -.32, nPitch: .25 }, 14, back); }
    if (go(2, .74)) { engine.slowmo(.26, .55); M.pose(a, HANDS.apart, 24, y); M.sfx('grunt', a.pos, 1, a); }
    if (go(3, .82)) { const at = chest(0, .08); M.sfx('slash', at, 1); if (full) M.sfx('splat', at, 1); for (const s of [1, -1]) { cut(chest(.08 * s, .15), V(.95 * s, .3, 0), .07, .012); bleed(chest(.08 * s, .14), V(-sd.x * s * 1.1, .5, -sd.z * s * 1.1), .8); spurt('spine_03', V(.10 * s, .20, .05), V(.7 * s, .8, .2), 2.2, .45); } B.last = h.hit(at, V(fr.x * .3, .8, fr.z * .3), .11, true); M.pose(b, { ...REACT.wall, ...OFF, hy: -.24 }, 16, back); }
    if (go(4, 1.12)) h.end(d, 2.4);
  } else if (B.cls === 'provocator') { // he lifts the sword arm out of the way and goes in where no armour is
    if (go(0, .18)) { M.pose(a, HANDS.lift, 26, y); M.sfx('grunt', a.pos, .9, a); }
    if (go(1, .27)) { const at = b.fig.bone('hand_r', V()); M.sfx('clang', at, 1); M.fx.sparks(at, UPV, 18); M.impact(.5, at, d); M.pose(b, HANDS.armUp, 20, back); }
    if (go(2, .56)) { engine.slowmo(.24, .8); B.R = .84; M.pose(a, HANDS.under, 24, y); M.sfx('thrust', a.pos, 1); }
    if (go(3, .66)) { const at = chest(-.13, .10, .06); M.sfx('stab', at, 1); if (full) M.sfx('splat', at, 1); cut(at, V(0, 1, 0), .036, .011); h.hit(at, V(fr.x * .5 + sd.x * .5, .35, fr.z * .5 + sd.z * .5), .10); }
    if (go(4, .96)) { M.pose(a, { ...HANDS.under, cYaw: .12, r: [.02, -.12, .74], rd: [-.05, .42, .9], hy: -.10 }, 22, y); const at = chest(-.12, .13, .06); if (full) M.sfx('squelch', at, 1); M.sfx('grunt', a.pos, 1, a); cut(at, V(.3, .9, 0), .05, .012); B.last = h.hit(at, V(fr.x * .6 + sd.x * .6, .6, fr.z * .6 + sd.z * .6), .11, true); spurt('spine_03', V(-.13, .11, .07), V(-.6, .3, .7), 2.4, .55); }
    if (go(5, 1.24)) h.end(V(d.x * .8 - sd.x * .6, 0, d.z * .8 - sd.z * .6), 2.6);
  } else { // scissor: the hook goes in behind the shoulder, he is pulled onto the sword, and the sword goes up
    if (go(0, .18)) { M.pose(a, HANDS.hookL, 26, y); M.sfx('swing', a.pos, .9); }
    if (go(1, .27)) { const at = chest(-.15, .08, .02); M.sfx('stab', at, 1); cut(at, V(.8, .5, 0), .04, .011); M.impact(.55, at, fr); bleed(at, V(sd.x * .5, .5, sd.z * .5), .6); b.fig.pain = 1; M.sfx('hurt', at, 1, b); }
    if (go(2, .36)) { B.R = .84; M.pose(a, HANDS.reel, 20, y); M.pose(b, HANDS.hooked, 16, back); M.sfx('grunt', a.pos, 1, a); }
    if (go(3, .62)) { M.pose(a, HANDS.low, 26, y); M.sfx('thrust', a.pos, 1); }
    if (go(4, .70)) { const at = bone('spine_01', 0, 0, .12); M.sfx('stab', at, 1); if (full) M.sfx('splat', at, 1); cut(at, V(0, 1, 0), .036, .011); h.hit(at, V(fr.x * .5, .2, fr.z * .5), .09); M.pose(b, { ...HANDS.hooked, cPitch: .34, hz: -.06 }, 18, back); }
    if (go(5, .98)) { engine.slowmo(.24, .65); M.pose(a, HANDS.gutUp, 17, y); M.sfx('yell', a.pos, 1, a); }
    if (go(6, 1.08)) { const at = bone('spine_02', 0, 0, .12); M.sfx('slash', at, 1); if (full) { M.sfx('squelch', at, 1); M.sfx('splat', at, 1); } for (const [n, v] of [['spine_01', .02], ['spine_02', -.02], ['spine_02', .06], ['spine_03', -.06]]) cut(bone(n, 0, v, .12), V(0, 1, 0), .05, .012); B.last = h.hit(at, V(fr.x * .7 + sd.x * .2, .7, fr.z * .7 + sd.z * .2), .12, true); spurt('spine_02', V(0, 0, .13), V(0, .2, 1), 2.6, .6); M.pose(b, { ...REACT.gut, ...OFF }, 14, back); }
    if (go(7, 1.40)) h.end(d, 2.8);
  }
}
const t2 = B => B.t, UPV = V(0, 1, 0);
