// The long chains. Each class has four of them, each on keys of its own, and three ways to finish every one: twelve to choose from, four in your hands. And three short answers, one each for a parry, a dodge and a run.
// Every key past the first two or three is a blow made for that chain, set down here as short codes and put together from the cuts in moves.js.
import { MOVES, PARTS as B, FORGE as Q } from './moves.js';
const { low, mir, sh, cut, lng, fly, T, armOut, cutRL, cutLR, stab, spearT, triT, triSweep, shieldOut, wheel, chopL, E } = Q;
const up = (k, y) => k.map(([t, o]) => [t, { ...o, r: [o.r[0], Math.min(.85, o.r[1] + y), o.r[2]], rel: .7 }]), deep = k => k.map(([t, o], i) => [t, i === 1 || i === 2 ? { ...o, hy: -.36, hz: .26, hPitch: .16, lf: [.13, .66, .05], rf: [.15, -.56, 1.0], shout: 1 } : o]);
// ---- more things a body can do: [frames, first touch, last touch, what hits, how, turns made]
const rise = [[.13, { hYaw: -.8, cYaw: -.5, cPitch: .26, hy: -.24, r: [.66, -.62, -.12], rd: [.5, -.55, -.5], rk: [0, -.2, 1], snarl: 1 }], [.21, { hYaw: -.35, cYaw: .1, cPitch: .05, hy: -.12, hz: .10, r: [.42, -.26, .70], rd: [.30, -.25, .9], rk: [-.5, .6, .3], shout: .8 }], [.28, { hYaw: 0, cYaw: .45, cPitch: -.12, hy: 0, hz: .10, r: [-.10, .24, .80], rd: [-.45, .50, .72], rk: [-.6, .7, 0], shout: 1 }], [.39, { hYaw: .12, cYaw: .6, cPitch: -.16, r: [-.45, .60, .38], rd: [-.65, .75, .05], rk: [-.5, .4, -.6] }]];
const riseB = [[.13, { hYaw: .15, cYaw: .62, cPitch: .22, hy: -.22, r: [-.50, -.52, .34], rd: [-.75, -.55, .15], rk: [.3, -.2, .9], snarl: 1 }], [.21, { hYaw: -.15, cYaw: .1, hy: -.10, hz: .08, r: [-.02, -.14, .84], rd: [-.25, -.05, 1], rk: [.7, .6, .3], shout: .8 }], [.28, { hYaw: -.5, cYaw: -.25, cPitch: -.10, hy: 0, hz: .08, r: [.42, .32, .74], rd: [.45, .55, .70], rk: [.7, .7, 0], shout: 1 }], [.39, { hYaw: -.75, cYaw: -.45, cPitch: -.12, r: [.78, .66, .10], rd: [.65, .75, -.15], rk: [.5, .3, -.7] }]];
const pommel = [[.12, { hYaw: -.75, cYaw: -.45, hy: -.10, r: [.46, .34, -.12], rd: [.10, .85, -.55], rk: [0, .5, .8], rel: .7, snarl: 1 }], [.20, { hYaw: -.05, cYaw: .42, hz: .18, hy: -.12, cPitch: .16, r: [.02, .20, .90], rd: [.15, .80, -.60], rk: [0, .6, .8], rel: .6, shout: 1 }], [.27, { hYaw: 0, cYaw: .46, hz: .18, hy: -.12, r: [-.06, .16, .84], rd: [.05, .80, -.60], rk: [0, .6, .8] }]];
const elbow = [[.12, { hYaw: -.85, cYaw: -.55, hy: -.16, r: [.42, .16, .10], rd: [-.5, .5, .7], rel: 1, snarl: 1 }], [.20, { hYaw: .10, cYaw: .50, hz: .26, hy: -.14, cPitch: .10, r: [-.18, .22, .44], rd: [-.95, .15, -.20], rk: [0, .4, .9], rel: 1.1, shout: 1 }], [.28, { hYaw: .20, cYaw: .62, hz: .24, hy: -.14, r: [-.28, .20, .36], rd: [-.95, .10, -.35], rel: 1.1 }]];
const knee = [[.12, { hYaw: -.7, cYaw: -.1, cPitch: .10, hy: -.12, rfy: .20, rf: [.12, -.20, .3], l: [.25, .15, .62], ld: [-.3, .5, .8], snarl: 1 }], [.20, { hYaw: -.05, cYaw: .15, cPitch: .22, hPitch: -.14, hz: .24, hy: .02, rfy: .66, rf: [.05, .40, 0], toeR: .4, l: [.12, -.10, .40], ld: [-.8, .2, .4], shout: 1 }], [.28, { hYaw: 0, cPitch: .20, hPitch: -.14, hz: .24, hy: .02, rfy: .64, rf: [.05, .42, 0], toeR: .4, l: [.12, -.14, .38] }]];
const heel = [[.10, { spin: 1.0, hYaw: 0, cYaw: .4, hy: -.16, look: .5, r: [.35, -.1, .35], rd: [-.3, .8, .4], l: [.3, -.1, .35], snarl: 1 }], [.21, { spin: 2.75, hYaw: 0, cYaw: .5, hPitch: .42, cPitch: .15, hy: -.02, hz: .12, look: .5, rfy: .86, rf: [.02, -.86, 0], toeR: .3, r: [.4, -.2, .3], rd: [.2, .8, .4], shout: 1 }], [.29, { spin: 3.15, hYaw: 0, cYaw: .5, hPitch: .44, cPitch: .15, hy: -.02, hz: .12, look: .3, rfy: .86, rf: [.02, -.92, 0], toeR: .3, r: [.4, -.2, .3], rd: [.2, .8, .4] }], [.44, { spin: T, hYaw: -.3, cYaw: .1, hy: -.14, look: .6, rfy: .1 }]];
const flyKick = [[.10, { hYaw: -.7, hy: -.28, hPitch: .16, cPitch: .1, l: [.3, -.5, -.1], r: [.4, -.3, -.1], snarl: 1 }], [.22, { hYaw: -.15, hy: .22, hPitch: -.34, cPitch: .12, hz: .12, rfy: 1.02, rf: [.03, .74, 0], lfy: .46, lf: [.10, .02, .2], toeR: -.5, r: [.55, .2, .1], rd: [.4, .8, -.2], shout: 1 }], [.32, { hYaw: -.1, hy: .18, hPitch: -.38, cPitch: .12, hz: .14, rfy: 1.0, rf: [.03, .92, 0], lfy: .40, lf: [.10, 0, .2], toeR: -.5, r: [.55, .2, .1], rd: [.4, .8, -.2], shout: 1 }], [.46, { hy: -.24, hPitch: .1, rfy: .02, lfy: .02 }]];
const blind = [[.10, { spin: .9, hYaw: 0, cYaw: .5, hy: -.18, look: .4, r: [-.10, -.10, .55], rd: [-.8, -.1, -.4], rk: [0, -1, 0], snarl: 1 }], [.21, { spin: 2.7, hYaw: 0, cYaw: .1, hy: -.22, cPitch: .20, hz: -.05, look: .5, r: [.30, -.34, -.34], rd: [-.05, .05, -1], rk: [0, -1, 0], l: [.2, -.1, .4], shout: 1 }], [.30, { spin: 3.15, hYaw: 0, cYaw: -.1, hy: -.22, cPitch: .22, hz: -.12, look: .4, r: [.30, -.32, -.50], rd: [-.05, .05, -1], rk: [0, -1, 0], l: [.2, -.1, .4], shout: 1 }], [.46, { spin: T, hYaw: -.3, cYaw: .1, hy: -.14, look: .6, r: [.6, -.1, .4], rd: [.8, .2, .3] }]];
const wheelLow = wheel(.08, .34, { hy: -.44, hPitch: .34, cPitch: .16, r: [.84, -.56, .30], rd: [.95, -.20, .22], l: [.6, -.2, .2] });
const wheelUp = [[.09, { hYaw: -.4, cYaw: -.45, spin: -.4, hy: -.34, cPitch: .3, r: [.85, -.6, .2], rd: [.9, -.35, .2], rk: [.3, -.1, .95], snarl: 1 }], [.22, { spin: T * .40, hYaw: 0, hy: -.22, look: .2, r: [.92, -.30, .24], rd: [.95, -.05, .25], rk: [.3, .3, .9], shout: .7 }], [.34, { spin: T * .80, hYaw: 0, cPitch: -.15, hy: .06, lfy: .12, rfy: .16, look: 0, r: [.82, .30, .40], rd: [.75, .55, .35], rk: [0, .7, .7], shout: 1 }], [.45, { spin: T, hYaw: -.2, cYaw: .3, cPitch: -.18, hy: -.04, look: .6, r: [.35, .82, .30], rd: [.2, .95, .1] }]];
const sky = (w = {}) => [[.10, { hYaw: -.5, cYaw: -.5, spin: -.5, hy: -.30, hPitch: .12, r: [.7, -.2, .1], rd: [.9, .2, .1], snarl: 1, ...w }], [.24, { spin: T * .42, hYaw: 0, hy: .20, lfy: .30, rfy: .46, look: .1, r: [.88, .20, .24], rd: [.92, .25, .2], rk: [.3, -.1, .95], shout: 1, ...w }], [.37, { spin: T * .90, hYaw: -.2, cYaw: -.1, cPitch: -.22, hy: .24, lfy: .34, rfy: .44, look: .4, r: [.32, .92, .10], rd: [.05, .7, -.7], rel: .4, shout: 1, ...w }], [.48, { spin: T, hYaw: .02, cYaw: .32, cPitch: .44, hPitch: .26, hy: -.26, hz: .20, lf: [.14, .50, .1], rf: [.15, -.42, .9], r: [0, -.02, .92], rd: [-.05, .02, 1], rk: [0, -1, 0], shout: 1, ...w }], [.62, { spin: T, hYaw: .08, cYaw: .36, cPitch: .52, hPitch: .3, hy: -.26, hz: .18, r: [-.1, -.58, .6], rd: [-.15, -.55, .7], rk: [0, -.7, -.5], ...w }]];
const edgeDown = [[.13, { hYaw: -.4, cYaw: .15, cPitch: -.16, hy: .02, l: [.05, .62, .34], ld: [-1, 0, 0], lk: [0, -.35, 1], r: [.5, -.4, -.1], snarl: 1 }], [.22, { hYaw: -.65, cYaw: -.25, cPitch: .34, hPitch: .18, hz: .16, hy: -.20, l: [-.02, .02, .86], ld: [-1, 0, 0], lk: [0, .55, .85], r: [.5, -.4, -.1], shout: 1 }], [.30, { hYaw: -.65, cYaw: -.25, cPitch: .42, hPitch: .20, hz: .16, hy: -.24, l: [-.02, -.32, .78], ld: [-1, 0, 0], lk: [0, .75, .65], r: [.5, -.4, -.1] }]];
const swat = [[.13, { hYaw: -.95, cYaw: -.55, hy: -.14, l: [-.46, -.02, .46], ld: [-.8, 0, -.5], lk: [-.5, 0, .85], r: [.5, -.45, -.2], snarl: 1 }], [.22, { hYaw: -.35, cYaw: .15, hz: .12, hy: -.14, l: [.02, .04, .92], ld: [-1, 0, .2], lk: [.2, 0, 1], r: [.5, -.4, -.1], shout: 1 }], [.30, { hYaw: .15, cYaw: .60, hz: .10, hy: -.14, l: [.60, .06, .62], ld: [-.6, 0, .8], lk: [.8, 0, .6], r: [.5, -.4, -.1] }], [.40, { hYaw: .1, cYaw: .5, l: [.75, 0, .2], ld: [-.1, 0, 1], lk: [1, 0, 0] }]];
const palm = [[.12, { hYaw: .1, cYaw: .55, hy: -.12, l: [.36, -.12, .02], ld: [0, .6, .7], lcurl: .2, snarl: 1 }], [.20, { hYaw: -.65, cYaw: -.45, hz: .20, hy: -.14, l: [-.02, .12, .95], ld: [0, .9, .4], lcurl: .1, shout: 1 }], [.28, { hYaw: -.7, cYaw: -.5, hz: .20, hy: -.14, l: [-.04, .10, .95], ld: [0, .9, .4], lcurl: .1 }]];
const stampK = [[.11, { hYaw: -.3, hy: .02, rfy: .55, rf: [.08, .30, .1], cPitch: .1, snarl: 1 }], [.19, { hYaw: -.15, hz: .20, hy: -.22, cPitch: .30, rfy: .04, rf: [.06, .72, 0], shout: 1 }], [.26, { hYaw: -.15, hz: .20, hy: -.24, cPitch: .32, rfy: 0, rf: [.06, .74, 0] }]];
const xUp = [[.13, { hYaw: 0, cYaw: 0, cPitch: .26, hy: -.28, r: [.62, -.62, .10], rd: [.6, -.5, .3], l: [.62, -.62, .10], ld: [.6, -.5, .3], snarl: 1 }], [.22, { hz: .16, hy: -.10, cPitch: 0, r: [.10, -.12, .86], rd: [-.4, .3, .9], l: [.10, -.06, .86], ld: [-.4, .3, .9], shout: 1 }], [.30, { hz: .14, hy: .02, cPitch: -.18, r: [-.25, .46, .62], rd: [-.6, .75, .2], l: [-.25, .52, .60], ld: [-.6, .75, .2], shout: 1 }], [.42, { hy: 0, cPitch: -.14, r: [.55, .60, .3], rd: [.4, .9, -.1], l: [.55, .60, .3], ld: [.4, .9, -.1] }]];
const open2 = [[.12, { hYaw: 0, cYaw: 0, hy: -.14, r: [-.34, .10, .50], rd: [-.85, .35, .1], l: [-.34, .02, .52], ld: [-.85, .35, .1], snarl: 1 }], [.20, { hz: .16, hy: -.16, cPitch: .1, r: [.15, .05, .90], rd: [-.05, .1, 1], l: [.15, 0, .90], ld: [-.05, .1, 1], shout: 1 }], [.28, { hz: .14, hy: -.12, cPitch: -.05, r: [.80, .05, .48], rd: [.92, .1, .3], l: [.80, .05, .48], ld: [.92, .1, .3], shout: 1 }], [.38, { r: [.95, .10, .1], rd: [.9, .3, -.1], l: [.95, .10, .1], ld: [.9, .3, -.1] }]];
const twin = [[.12, { hYaw: -.2, cYaw: 0, hy: -.18, r: [.36, -.38, -.24], rd: [0, .1, 1], rk: [0, -.8, .1], l: [.36, -.38, -.24], ld: [0, .1, 1], lk: [0, -.8, .1], snarl: 1 }], [.21, { hy: -.36, hz: .26, hPitch: .16, cPitch: .1, lf: [.13, .66, .05], rf: [.15, -.56, 1.0], r: [.10, -.02, .96], rd: [-.06, .10, 1], rk: [0, -.8, 0], l: [.10, -.02, .96], ld: [-.06, .10, 1], lk: [0, -.8, 0], shout: 1 }], [.30, { hy: -.36, hz: .26, hPitch: .16, cPitch: .1, lf: [.13, .66, .05], rf: [.15, -.56, 1.0], r: [.10, -.02, .96], rd: [-.06, .10, 1], rk: [0, -.8, 0], l: [.10, -.02, .96], ld: [-.06, .10, 1], lk: [0, -.8, 0] }], [.44, { hy: -.16, r: [.4, -.3, .2], l: [.4, -.3, .2] }]];
const hookDown = [[.14, { hYaw: .15, cYaw: .5, cPitch: -.14, hy: .02, l: [.42, .80, .05], ld: [.2, .7, -.6], lel: .5, r: [.5, -.4, .1], snarl: 1 }], [.24, { hYaw: -.45, cYaw: -.1, cPitch: .25, hz: .14, hy: -.16, l: [.05, .20, .88], ld: [-.3, .1, .95], lk: [0, -1, .1], r: [.5, -.4, .1], shout: 1 }], [.33, { hYaw: -.2, cYaw: .2, cPitch: .42, hPitch: .2, hz: .06, hy: -.26, l: [.15, -.52, .48], ld: [-.3, -.4, .85], lk: [0, -.8, -.4], r: [.5, -.4, .1] }], [.44, { hy: -.2, l: [.4, -.5, .1] }]];
const shaft = { two: 0, tw: .34 }, spinS = (y, lo) => [[.08, { hYaw: -.2, cYaw: -.2, hy: lo, r: [.30, y, .25], rd: [.9, .1, -.4], rk: [0, 1, 0], ...shaft, snarl: 1 }], [.15, { hYaw: 0, hy: lo, r: [.22, y, .30], rd: [.15, .05, 1], rk: [0, 1, 0], ...shaft }], [.22, { cYaw: .2, hy: lo, r: [.16, y, .30], rd: [-.95, .05, .2], rk: [0, 1, 0], ...shaft, shout: .6 }], [.29, { cYaw: 0, hy: lo, r: [.22, y, .26], rd: [-.1, .1, -1], rk: [0, 1, 0], ...shaft }], [.36, { hYaw: -.4, cYaw: -.4, hy: lo, r: [.55, y * .6, .25], rd: [.95, .05, .1], rk: [0, .6, .8], ...shaft, shout: 1 }], [.45, { hYaw: .05, cYaw: .5, hy: lo - .06, hz: .12, r: [-.05, -.10, .72], rd: [-.45, -.05, .9], rk: [-.8, -.4, .1], ...shaft, shout: 1 }], [.55, { hYaw: .1, cYaw: .55, hy: lo, r: [-.4, -.2, .45], rd: [-.95, .1, .2], ...shaft }]];
const triWheel = [[.10, { hYaw: -.6, cYaw: -.3, spin: -.4, hy: -.18, r: [.45, -.1, .1], rd: [.7, .2, .5], tw: .30, snarl: 1 }], [.24, { spin: 2.4, hYaw: 0, look: .2, r: [.55, .05, .45], rd: [.9, .05, .3], rk: [-.2, -.9, .3], tw: .24, hy: -.18, shout: .8 }], [.38, { spin: T, hYaw: -.3, cYaw: .3, look: .6, r: [.1, -.1, .7], rd: [-.1, .1, 1], tw: .30, hy: -.18, shout: 1 }]];
const vault = [[.12, { hYaw: -.7, hy: -.22, hPitch: .2, r: [.25, .25, .55], rd: [-.05, -.75, .65], rk: [0, 0, 1], tw: .40, snarl: 1 }], [.25, { hYaw: -.3, hy: .18, hPitch: -.50, cPitch: .1, r: [.30, -.30, .50], rd: [0, -.97, .25], rk: [0, 0, 1], tw: .40, lfy: .95, rfy: 1.02, lf: [.12, .50, 0], rf: [.10, .56, 0], toeL: -.4, toeR: -.4, shout: 1 }], [.37, { hYaw: -.3, hy: .18, hPitch: -.62, cPitch: .1, r: [.32, -.42, .35], rd: [.1, -.97, .0], rk: [0, 0, 1], tw: .40, lfy: 1.0, rfy: 1.05, lf: [.12, .90, 0], rf: [.10, .92, 0], toeL: -.5, toeR: -.5, shout: 1 }], [.54, { hy: -.24, hPitch: .1, lfy: .1, rfy: .02 }]];
const slide = [[.10, { hy: -.28, hPitch: .3, l: [.6, -.5, 0], ld: [.7, -.1, .5], snarl: 1 }], [.22, { hy: -.52, hPitch: -.10, cPitch: .35, hYaw: .3, lf: [.14, .70, .1], rf: [.15, -.30, .7], l: [.3, -.72, .7], ld: [.1, -.35, .9], lk: [-.9, 0, .3], shout: 1 }], [.34, { hy: -.52, hPitch: -.10, cPitch: .30, hYaw: -.2, lf: [.14, .74, .1], rf: [.15, -.30, .7], l: [-.35, -.70, .55], ld: [-.8, -.3, .5], lk: [-.4, 0, -.9] }], [.50, { hy: -.24, l: [-.3, -.4, .3] }]];
const S = { stagger: 1 }, U = { stagger: 1, blunt: 1 }, both = k => k.map(([t, o]) => [t, { ...o, l: o.r, ld: o.rd, lk: o.rk || [0, -1, 0] }]);
const P = { ...B,
  ru: [rise, .17, .31, 'r', {}], lu: [riseB, .17, .31, 'r', {}], hl: [up(cutRL, .30), .23, .38, 'r', { high: 1 }], hr: [up(cutLR, .30), .21, .36, 'r', { high: 1 }], ll: [low(cutRL), .23, .38, 'r', { low: 1 }], lb: [low(cutLR), .21, .36, 'r', { low: 1 }],
  pm: [pommel, .16, .28, 'fistR', { ...U, high: 1 }], el: [elbow, .15, .28, 'fistR', { ...U, high: 1 }], kn: [knee, .16, .28, 'foot', U], sk: [heel, .17, .31, 'foot', U, T], jk: [flyKick, .18, .34, 'foot', U], gp: [palm, .15, .28, 'fistL', U], fs: [stampK, .14, .27, 'foot', { ...U, low: 1 }],
  bs: [blind, .19, .32, 'r', { thrust: 1 }, T], wl: [wheelLow, .12, .38, 'r', { low: 1, wide: 1, stagger: 1 }, T], wu: [wheelUp, .14, .40, 'r', { wide: 1, stagger: 1 }, T], jw: [sky(), .40, .56, 'r', { heavy: 1 }, T], jv: [sky().map(([t, o]) => [t, { ...o, l: o.r, ld: o.rd }]), .22, .56, 'both', { heavy: 1 }, T],
  sd: [edgeDown, .17, .30, 'shield', S], sw: [swat, .17, .31, 'shield', S], dl: [deep(stab), .16, .29, 'r', { thrust: 1 }], ds: [deep(spearT), .18, .32, 'r', { thrust: 1 }], dt: [deep(triT), .19, .33, 'r', { thrust: 1 }],
  xu: [xUp, .17, .32, 'both', {}], xo: [open2, .16, .30, 'both', {}], xt: [twin, .16, .31, 'both', { thrust: 1 }], wx: [wheel(.08, .34, { hy: -.42, hPitch: .32, r: [.84, -.52, .3], rd: [.95, -.18, .2], l: [.84, -.40, .3], ld: [.95, -.12, .2] }), .12, .38, 'both', { low: 1, wide: 1, stagger: 1 }, T], wz: [both(wheelUp), .14, .40, 'both', { wide: 1, stagger: 1 }, T],
  hd: [hookDown, .20, .34, 'l', { hook: .8 }], lw: [wheel(.08, .34), .12, .38, 'l', { wide: 1, stagger: 1, hook: .5 }, T], sl2: [slide, .18, .36, 'l', { low: 1, hook: .5 }],
  hq: [mir(cutRL), .22, .38, 'l', { hook: .4 }], hw: [spinS(.70, -.14), .10, .52, 'r', { wide: 1, stagger: 1, multi: .2 }], hx: [spinS(.10, -.34), .10, .52, 'r', { wide: 1, low: 1, stagger: 1, multi: .2 }], tr: [triWheel, .13, .38, 'r', { wide: 1, stagger: 1 }, T], vk: [vault, .24, .42, 'foot', U],
};
// one blow of a chain, or several struck on one key. 'so+su:u' = shield, then shield under the chin and up he goes
// h heavy, d on his back, u off his feet, b bleeding, t spun round, w winded, p and P thrown back, r shield torn off, g guard broken, f from further away, o and O you circle him as you strike, m pulled in, 1 lighter, 2 harder
const FXK = { d: 'down', u: 'up', b: 'cut', t: 'turn', w: 'wind', P: 'push', r: 'rip' };
export function forge(name, code, o = {}) {
  let k = [], hit = [], root = [], sp = 0, end = 0, fl = ''; const orb = [], L = code.split('+'), last = !!o.last, foe = !!o.foe;
  L.forEach((x, i) => {
    const [id, f = ''] = x.split(':'), [q, h0, h1, src, base, spin = 0] = P[id] || (() => { throw Error('no such cut: ' + id); })(), has = c => f.includes(c), fin = i === L.length - 1; fl += f;
    const at = i ? end + (spin ? .13 : .17) - h0 : foe ? .02 : -Math.min(.05, h0 * .3), z = h0 + at + .02, a = Math.max(at + .03, end + .01, .02);
    const fr = (fin ? q : q.slice(0, 3)).map(([t, p]) => [+Math.max(.03, t + at).toFixed(3), sp ? { ...p, spin: sp + (p.spin || 0) } : p]); k = k.filter(p => p[0] < fr[0][0] - .02).concat(fr); if (spin) sp += spin;
    const big = last && fin || has('h'), m = (last ? fin ? 2.15 : .55 : fin ? (big ? 1.1 : .72) : .45) * (src === 'both' && !base.multi ? .62 : 1) * (base.multi ? .5 : 1) * (has('1') ? .75 : 1) * (has('2') ? 1.25 : 1);
    const op = { stagger: 1, ...base }; delete op.heavy; if (big) { op.heavy = 1; if (last) delete op.stagger; } if (has('d') || has('u')) op.down = 1; if (has('u')) op.up = 1; if (has('b')) op.bleed = 1; if (has('t')) op.turn = 1; if (has('w')) op.wind = 1; if (has('p')) op.push = 3; if (has('P')) op.push = 6.5; if (has('r')) op.rip = 1; if (has('g')) op.brk = 45; if (has('m')) op.pull = 1; if (last && fin) op.brk = Math.max(op.brk || 0, 25);
    hit.push([+(h0 + at).toFixed(3), +(h1 + at).toFixed(3), src, +m.toFixed(3), op]); root.push([+Math.min(a, z - .05).toFixed(3), +z.toFixed(3), has('f') ? 1.4 : .55]); if (has('o') || has('O')) orb.push([Math.min(a, z - .1), z, has('o') ? 1.7 : -1.7]); end = h1 + at;
  });
  MOVES[name] = { name, k, hit, root, dur: +(Math.max(end + (last ? .40 : .26), k.at(-1)[0] + .14)).toFixed(3), next: +(end + (last ? .26 : .07)).toFixed(3), cost: last ? 14 : 7, chain: 1, fl, ...(sp ? { spun: sp } : {}), ...(orb.length ? { orb } : {}), ...(o.x || {}) }; return MOVES[name];
}
// ---- yours. Four chains on four sets of keys, and no two classes share one: the shield men put the skill key in, the quick men hammer the light one, the spear counts its thrusts.
// name | the blows after the first ones | what it is
export const KEYS = {
  murmillo: ['JJIJIK', 'JKIIJKK', 'JJJKIJIK', 'KJIKIK'], thraex: ['JJKKJK', 'JKJKJJK', 'JJJJKJKK', 'KJJJKK'], hoplomachus: ['JJKJJK', 'JKKJIJK', 'JJJIJKKK', 'KJKIJK'], secutor: ['JJJKJK', 'JKJIKJK', 'JJKJKKJK', 'KKJJKK'],
  retiarius: ['JJJKIK', 'JKIJJKK', 'JJKJIJKK', 'KJJKIK'], dimachaerus: ['JJKJKJ', 'JKJJJKK', 'JJJKJJJK', 'KJKJJK'], provocator: ['JJIKIK', 'JKJKIJK', 'JJJKKIJK', 'KJIJKK'], scissor: ['JJKIKK', 'JKKJKIK', 'JJJIJIKK', 'KJJKKK'],
}, FROM = [2, 2, 3, 2];
// the last keys of his three answers
const TAIL = ['JKK', 'JIK', 'JJK', 'JKI', 'JJI', 'JKJ', 'JIJ', 'JJJ'], ORDER = Object.keys(KEYS), TURN = [[0, 2, 1, 5, 4, 7, 6, 3], [6, 5, 0, 2, 3, 1, 4, 7], [1, 7, 2, 0, 6, 5, 3, 4]], tail = (cls, b) => TAIL[TURN[b][ORDER.indexOf(cls)]];
const D = {
  murmillo: `
    The falling gate|so+st sw su js:dg|Shield, shield, shield. Then you drop on him.
    Butcher's block|hl+lr pm ll+ru jw:db|Short, ugly cuts from close in, and one last turn through the air.
    Nobody leaves|kn el wr:o bk:P|Knee, elbow, and you walk round him before you throw him away.
    =
    The long wall|sw lu so+up hb js:dg|He never sees your sword arm until it is too late.
    Five years in the yard|rl+lr sd ru lb+hl bk+ch:d|Everything they beat into you, one after another.
    The wreck|st+hi wr:o el sd su:u|You circle him, crush him down, and lift him off his feet.
    =
    Eight bells|so+st sw rl+lr wr js:dg|Eight strokes. Nobody has ever counted them all.
    Drowning him|kn pm sk wu jw:db|Knee, hilt, heel. He goes under and you keep him there.
    The whole shield wall|su up+pm bs:o sd bk+so:P|You fight like twenty men, and hit like them too.
    =
    The gravedigger|gp+st fs so+ru js:dg|Palm, heel, rim. Then you bury him.
    Iron tide|so lu+hl kn+pm bk:P|You lean on him until the wall stops you both.
    Last man in the line|st+st sw:o ru+lr jw:db|Everyone beside you is dead. You are still swinging.`,
  thraex: `
    The dog's tooth|ll+hk lu wl:o jh:db|Low, high, round behind him, and down.
    Scythe dance|wr ru wl jw:db|Four turns of the blade, each one lower or higher than he guessed.
    Mountain manners|kn pm bs hh:tb|You were not taught this in a school.
    =
    Wolf at the door|lr+hk rl wr:o ll jh:db|Round the shield until there is no shield left between you.
    Red harvest|ru+lr sk wl hl+lr hh:tb|Up, round, and across. The sand does the counting.
    Strangler's walk|el hk:o lu wu jw:db|You stay so close that he cannot swing.
    =
    The last free man|wr hk+lr wl:o sk jh:db|All of the hills you came from, in eight strokes.
    Rain of hooks|hk+hk ll+lu wr hr+hl hh:ub|The curved blade comes from every side at once.
    Blood on snow|kn el+pm bs:o wu jw:db|The dirtiest eight strokes in Thrace.
    =
    Goat path|hk fs+ll lu+hr jh:db|Up one side of him and down the other.
    The widow's sickle|rl+hk wr:o el wu:P|You go round him like wheat and leave him cut.
    Cold mountain|ll+lr sk hk+hk hh:tb|High, low, and a hook where he forgot to look.`,
  hoplomachus: `
    The bronze door|sb+sp sh ds jp:dP|Shaft, point, point, and all your weight behind the last.
    Whirling ash|hw sl li hx:t|The spear goes round your head once. It is the last thing he sees clearly.
    Push of pikes|so+sp kn sp+sh ds:P|One step forward for every blow. He runs out of sand.
    =
    Needle and thread|sp+sh sl hw sp+sl jp:d|In and out, high and low, too quick to follow.
    The temple falls|so sb li sk ds:P|Shield, shaft, and your heel in the middle of him.
    Circle of ash|wr:o sb hx sh+sp li:u|You walk round him and the spear goes round you.
    =
    Three hundred|sp+sl so sh+sp hw jp:dP|One man standing where a whole line should be.
    Storm on the pass|hw sk sp+sh wl li:u|Wood and iron from every side, then the sky.
    The long road down|jk sb+sl ds:o hw jp:d|You kick him down the mountain and follow him all the way.
    =
    Hold the gate|sp sb+sl so+sh jp:dP|Nobody comes through. Least of all him.
    The mill wheel|hw kn sl+sh hx:t|Wood, knee, point, and round again.
    Skewer|sh+sp+sl sk ds jp:d|Three quick holes, a heel, and one that goes right through.`,
  secutor: `
    No way out|hb+up so el so+st:P|Helmet, shield, elbow, sword. He cannot get an arm free.
    The hammer room|kn hb pm sd+ch:d|Everything on you is a weapon, and he meets all of it.
    Close work|st+st el:o up hb+su:u|You are behind him, under him, and then he is in the air.
    =
    Shut the door|so hb st+st sw ch:dg|There was one way out, and you are standing in it.
    Kicked to pieces|sk kn hb+st jk bk:P|Heel, knee, helmet. Then both feet off the ground.
    Under the ribs|up+st el dl bs:o up+hi:b|Five places a man is soft, and you know all of them.
    =
    The hunt is over|so+hb st+up sw el jw:d|You ran him down. Now he pays for making you run.
    One breath|st+hi+st hb rl+lr sd su+up:u|Eleven blows and you never breathe out.
    Buried standing|kn+el pm bs:o sd+sd ch:dg|You drive him into the sand like a fence post.
    =
    Hammer and nail|up fs+hb st+up ch:dg|He is the nail.
    The long corridor|hb so+el st+st bk:P|He walks backwards the whole way. You do not stop.
    Teeth on the sand|el+pm hb:o up hb+su:u|Elbow, hilt, helmet. He will be eating soup.`,
  retiarius: `
    Dragged under|tl+tt tw tr vk:P|You hook his legs, turn, and go over your own trident into him.
    Low tide, high tide|tt+tl lt tl jt:d|Down, up, down, and then all the way up.
    Barbs|kn tt+tt tr:o dt:Pb|Three points at a time. He bleeds in threes.
    =
    Spinning current|tr tt sk tl+tt lt:u|He turns to face you and you are not there.
    Gutted and hung|tt+tt tw lt kn jt:db|The way you were taught on the boats.
    Never where you were|tl:o tr tt+tw vk dt:P|You go round him like water round a post.
    =
    Neptune's anger|tl+tt tr tt+tt vk jt:d|Eight strokes, and the sea comes in with the last.
    Shoal|tt+tt+tt sk tr:o tl lt:u|Too many points to count, all of them wet.
    Fisherman's debt|kn tl+tw tr lt+tt jt:db|You were poor, he is rich, and this is how you even it out.
    =
    Riptide|tt tw+tl tr jt:d|It pulls one way, then it takes you the other.
    The gaff|kn+tl tt:o lt+tl dt:Pb|Hook him, lift him, run him through.
    Storm surge|tt+tt sk tw+tt vk:P|It keeps coming after you think it is over.`,
  dimachaerus: `
    Two storms|x wz xo jd:db|Closed, round, open, and both blades out of the sky.
    Red ribbons|rl+db ru+xo wx:o xu:u|He opens up in long thin lines.
    Quick hands|rl+db+rl d4 xo:o jv:d|There is no gap between one sword and the other.
    =
    The butterfly|xo wh xu wx jv:db|You never stop turning and he never stops bleeding.
    Dance of knives|rl+db xt:o xo rl+db xt:P|Round him, through him, and out the other side.
    No shield, no fear|d4 sk x+xo wz jd:d|You gave up a shield for this.
    =
    A thousand cuts|rl+db+rl+db x wh:o xu+xo jd:db|It only feels like a thousand.
    Heaven and earth|wx xu wz xt jv:d|Low as grass, high as birds, eight strokes long.
    Both hands red|kn rl+db+x xt:o wh xu:u|Nobody walks away from this one with his own blood in him.
    =
    The loom|rl+db x+xo wx xt:P|Left thread, right thread, and he comes apart.
    Hornets|d4 wz:o rl+db+rl jd:db|You hear them before you feel them.
    Crossed out|x xu+xo sk jv:d|One line, another line, finished.`,
  provocator: `
    The drill field|su+st sw hi+rl bk:P|Shield up, shield across, sword, and get out of my way.
    Legion's answer|so+so ch jw sd+st:d|Two for the shield, two for the sword, one for Rome.
    Turned inside out|wr bk:o el+pm su:u|Everything you do is the opposite of what he expected.
    =
    Breaking the line|sw so+st lu wr ch:dg|A line of men breaks in one place first. He is that place.
    Ten years' service|su+hi rl+lr bk dl+st jw:d|Ten years of mornings, all at once.
    Dishonourable|el kn bs:o sd su:u|They threw you out for less than this.
    =
    The whole cohort|so+st sw+rl bk hi+st js:dg|Six hundred men taught you this, one bruise at a time.
    Siege|sd+sd su wr so+so bk+ch:P|A wall comes down the same way every time.
    Champion's challenge|sk el+st wr:o su+up jw:d|You called him out by name. This is why.
    =
    Order of march|hi+st so su+lr bk:P|Left, right, shield, and he is out of the way.
    The centurion's stick|ch el+pm wr:o jw:d|It broke on your back once. Now you hold it.
    Under the standard|sw+st sd rl+hi su:u|You fight as if the eagle were watching.`,
  scissor: `
    Skinned|hq+hd hq lw:o rl+hq:b|You take him apart from the outside in.
    Meat hook|hp:m el hd+st hd:r|Hook him, drag him, and keep what comes off.
    The machine|rl+hq rl+hq wr jw:db|It opens. It shuts. It does not get tired.
    =
    Out by the roots|hd rl+hq sl2 hp:m st+hd:r|The hook goes in five times and comes out with something each time.
    Two ways to cut|hq+rl sk lw rl+hd jw:db|One blade cuts and the other one tears.
    Come here|hp:m kn hp:m el ch:dg|Every time he gets away you pull him back.
    =
    Slaughter day|hd+rl lw:o hq+rl+hq hp:m jw:db|Eight strokes, one for each cut the butcher sells.
    Unpicking the seams|hq+st hd+hq bs:o lw hd:r|You find every strap he is wearing.
    Nothing left|hp:m el+kn rl+hq+rl sl2 ch:db|They sweep the sand twice after this.
    =
    Loose thread|hq hp:m rl+hd jw:db|Pull one end and he comes undone.
    Butcher's hour|hd+hq kn lw:o st+hd:r|Hook, knee, hook. The shield goes with the last.
    Red scissors|rl+hq sl2 hq+st ch:db|It closes on his arm, his leg, and his neck.`,
};
// ---- the answers. Three keys each, and only straight after a parry (P), out of a dodge (D) or at a run (R)
export const DOORS = {}, GATES = ['P', 'D', 'R']; const A3 = {
  murmillo: `
    Answer in iron|so+st su:u|You catch his blow and give it back under his chin.
    Round the wall|sw+lr js:dg|You step past his sword and drop the shield on him.
    Through the line|kn+so bk:P|You hit him at a run and keep running.`,
  thraex: `
    Blood price|hk+ll hh:tb|He swung. This is what it costs.
    Side door|lr+hk wu:P|He looks where you were. The hook comes from where you are.
    Wolf's leap|sk+hk jh:db|You land with the blade already turning.`,
  hoplomachus: `
    Thank you, my turn|sb+sh jp:dP|His sword goes wide. Your spear goes in.
    Two steps left|sl+sh hx:t|One step for him to miss, one for you to swing.
    Cavalry|sp+sk ds:P|You have no horse. He will not notice.`,
  secutor: `
    Shut up|hb+el ch:dg|You take his blow and close his mouth with your helmet.
    Behind you|up+up bk:P|He turns round. Too late.
    Bull at the gate|so+hb jw:d|Head down. You find out what he is made of.`,
  retiarius: `
    The hook sets|tw+tt lt:u|He took the bait. Now you lift.
    Slack water|tl+tt vk:P|You drift aside and come back over the top.
    Flying fish|tt+tl jt:d|You are in the air before he has made up his mind.`,
  dimachaerus: `
    Paid with interest|x+xo xu:u|One blow caught. Four given back.
    Shadow of two|rl+db wz:P|You slide past and both of your swords stay behind.
    Out of the sun|xo+x jd:db|A run, a cross, and you come down with both.`,
  provocator: `
    Lesson one|so+hi ch:dg|Never lead with the sword. You show him why.
    Lesson two|el+st bk:P|Never lose sight of your man.
    Lesson three|sd+st jw:d|Never stand still.`,
  scissor: `
    Snip|hd+rl hp:mb|You catch his arm between two blades.
    Hem and cut|hq+st lw:t|You go under his swing and open the side of him.
    The shearing|hp:m st+hd:r|You run him down and take what he hides behind.`,
};
export const CHAINS = {};
for (const cls in D) CHAINS[cls] = D[cls].split('=').map((g, a) => g.trim().split('\n').map((r, b) => {
  const [n, w, d] = r.trim().split('|'), W = w.split(' '), id = `${cls}_${a}${b}`, ms = W.map((x, i) => { const nm = `x_${id}_${i}`; forge(nm, x, { last: i === W.length - 1 }); return nm; }), end = MOVES[ms.at(-1)];
  const p = KEYS[cls][a]; if (W.length !== p.length - FROM[a]) throw Error('chain length ' + n);
  return { id, cls, slot: a, opt: b, n, p, show: [...p], from: FROM[a], ms, m: ms.at(-1), codes: W, fx: FXK[[...end.fl].reverse().find(c => FXK[c])] || 'push', d, lv: a };
})); for (const k in CHAINS) for (const g of CHAINS[k]) for (const c of g) c.steps = c.ms.map((m, i) => ({ chain: c, n: c.n, p: c.p, m, i, k: c.from + i + 1, of: c.p.length, mid: i < c.ms.length - 1 }));
for (const cls in A3) DOORS[cls] = A3[cls].trim().split('\n').map((r, b) => {
  const [n, w, d] = r.trim().split('|'), W = w.split(' '), id = `${cls}_a${b}`, p = GATES[b] + tail(cls, b), ms = W.map((x, i) => { const nm = `x_${id}_${i}`; forge(nm, x, { last: i === W.length - 1 }); return nm; }), end = MOVES[ms.at(-1)];
  const c = { id, cls, door: GATES[b], slot: 4, opt: b, n, p, show: [...p], from: 2, ms, m: ms.at(-1), codes: W, fx: FXK[[...end.fl].reverse().find(c => FXK[c])] || 'push', d, lv: 1 }; c.steps = ms.map((m, i) => ({ chain: c, n, p, m, i, k: 3 + i, of: 4, mid: i < ms.length - 1 })); return c;
});
// ---- theirs. Every mini boss, champion and legend has cuts of his own, a heavy blow of his own, and long chains nobody else has.
// first line: his three quick blows | his heavy one. After that: name | how it starts | the blows
const M = {
  // the mini bosses
  Atticus: `sd rl gp|ch
    Closing time|HL|sd gp fs ch:d
    Nobody drinks for free|LL|kn el sd+gp hl js:dg`,
  'L. Raecius Felix': `hl st hr|js
    Bought with my own blood|LL|st+hi sw hr wr ch:d
    Signed and sealed|LRL|su rl+lr hl+hr js:d`,
  Glaucus: `xo db rl|jd
    Lost count again|LLL|rl+db xo wh xu jv:d
    Eleven, twelve, drink|L.L|xu wx rl+db+rl xt:P`,
  Danaus: `el st sw|bk
    Your left hand|SL|sw bs su:1 bk+st:P
    Everything twice|LL|so+so hi+hi wr:o sd+sd:d`,
  Lupus: `kn st ll|jw
    Winter hunger|JL|ll ll kn bs jw:d
    Nine wolves|LLL|st+st sk hb ll+up jk:P`,
  Mansuetus: `pm lr sd|hh
    House rules|LS|sw pm sd fs ch:d
    Bad dog|LL|hb lb el wl:o hh:d`,
  Masinissa: `xo rl lr|jd
    Forty horses|LL.L|xo:o rl+db xo:O wx jd:d
    Wind off the desert|JL|wh wz wx xt:P`,
  Urbicus: `hb so up|bk
    Roof comes down|LLL|sd so+so hb sd js:dg
    Knock, knock|SL|hb hb kn el+up bk:P`,
  Dexiphanes: `lu st hl|wr
    Which hand|FL|lu lb hr el wr:t
    You were looking there|LF|rl bs ll sw jw:d`,
  Triumphus: `sw hr so|js
    Forty-one crowns|LL.|sw hl+hr wu sd js:d
    The palm is mine|LLL|st+hi+st bk ru jk wr:P`,
  // the champions
  Oceanus: `sd ru sw|ch
    The tide goes out|LL|sw lb sw ll su:u
    Ten fathoms|HL|su sd wr sd+so js:dg`,
  Celadus: `hl wu lr|jw
    Every eye on me|LRL|wu hl sk wu jw:d
    Encore|LL.L|rl+lr sk wr:o wl jw:t`,
  Invictus: `tl tt tr|jt
    The net was a kindness|LL|tl tr tt+tt vk lt:u
    Nine years unbeaten|L.L|tw tr:o tl tr:O jt:dg`,
  "Epona's Son": `xo rl xu|jd
    The white mare|LRL|wh xo:o wz wh jv:d
    Trampled|JL|kn rl+db xu wx+jd:dg`,
  Mordax: `hd rl hq|ch
    Under the mud|LS|hp:m hd hq+rl lw hd:b
    The river takes an arm|LL|sl2 hd hd rl+hq hp:m ch:d`,
  Ferox: `ll hk hr|jh
    Fed on Sundays|LL|ll+lb kn hk+hk wl jh:db
    He plays with them|LRL|sk ll:o ru wl:O hr jw:d`,
  Mavortius: `so sd hb|bk
    The ninth wall|SL|so so+so bk sd bk:P
    Buried in the sand|LL|hb sd sd kn sd+ch:dg`,
  Ptolemaeus: `sh sb hw|jp
    Light over the harbour|L.L|hw sh sb hx sp+sh jp:d
    The third wonder|LL|sp+sl sb:o hw wr li:u`,
  Euxenius: `xt db rl|jd
    The last lesson|LLL|xt rl+db sk xt:o wz jv:d
    Forget everything|L.L|x xu wx xo d4 jd:P`,
  Priscus: `sd rl so|js
    The mountain walks|LLC|sd so sd bk ch:dg
    Cut from one block|L.h|su lb sd+sd wr js:d`,
  Verus: `rl db xu|jd
    Both of us or neither|LLL|rl+db+rl xo wh xt wz jd:d
    What the emperor saw|LL.L|sk xu x:o rl+db wx jv:P`,
  // the legends
  attilius: `lr hi ru|jw
    Beat the veteran|LL|lr+hi sw ru wr jw:d
    First of his name|JL|jk rl+lr st bs su:u`,
  ostorius: `hi so pm|ch
    Fifty-one ways|CL|so hi pm lb el ch:dg
    The old answer|LF|sw bk st+st sd su:u`,
  petraites: `hl ru wu|js
    Raise your cups|LLL|hl ru wu lu wr js:d
    One more verse|LRL|wr:o hl+hr sd wr:O jw:d`,
  columbus: `ll st lu|ch
    Poison in the cut|LL|st ll+lb st+st el up:b
    The emperor's jealousy|HL|sd lu kn sd ll js:db`,
  spiculus: `st hl so|js
    Nero's own man|LLC|so+st hl bk hl+hr js:dg
    The last to stay|SLL|su st+hi wr sd bk:P`,
  carpophorus: `sp sb sl|jp
    Three animals|JL|jk sp+sp sb jk ds:P
    Spear for a lion|LL|sl sb hx sh+sp jp:dg`,
  asteropaeus: `hb st el|jw
    A hundred and ten|LLL|hb st+st el sw up+hi jw:d
    No name left to beat|LH|sk hb sd kn+up ch:dg`,
  hermes: `sh sl hw|jp
    Everything, all at once|LL|hw sp+sl sk hx sh:o jp:d
    Terror of the school|LB|sb+sp wr sl+sh kn li:u`,
  pacideianus: `st up hb|bk
    In the face, in the lungs|GL|hb up st+st hb up:b
    I hate the man|HL|kn el pm sd+sd hb ch:dg`,
  verus: `db rl xo|jd
    Hours in the sun|LL.L|rl+db xo rl+db wh xu jv:d
    My brother's keeper|LFL|xt xo:o wx x wz xt:P`,
  priscus: `so ch rl|js
    The oath|LLC|so rl sd so+so bk js:dg
    Both wooden swords|L.h|sd kn su lb+hl bk:P`,
  crixus: `ch lb gp|js
    Seventy men in a kitchen|LLL|gp el lb+hl pm wr ch:dg
    Down the mountain|JL|jk sd rl+lr jk su:u`,
  flamma: `ll st kn|bk
    The fifth wooden sword|LL|ll kn st+up sk bs:o js:dg
    Burn|SLL|rl+lr wu hb wl wr jw:d`,
  commodus: `pm hl fs|ch
    The living Hercules|LH|pm fs hl+hr pm ch:dg
    An ostrich's neck|LL|hl hr wu fs jw:d`,
  bato: `hk lb kn|jh
    Three in one day|LL|hk lb kn wl hr jh:d
    The emperor refused|LLL|ru+lr bs hk+hk sk hh:ub`,
  spartacus: `ru hk lu|jw
    Down the vines|JL|jk hk+lr wl:o kn wu jh:dg
    Kill the horse|LRL|ll+lb ru sk rl+lr+hk wu jw:d
    They never found his body|LLL|wr:o kn+pm bs:o hl+hr wl wr jh:ub`,
};
const TIPS = ['Parry any one of them and the rest never comes.', 'Dodge round him between two of them and hit his back.', 'A kick or a throw breaks it. So does a parry.', 'Hold your guard, keep your nerve, and parry the last one.'];
export const SIGS = {}, SETS = {};
Object.keys(M).forEach((id, j) => {
  const [a, ...L] = M[id].split('\n').map(x => x.trim()), [q, h] = a.split('|'), nm = 'y' + j + '_', one = (n, c, heavy) => { const [p, , , src] = P[c], m = forge(n, c, { foe: 1 }), t = m.hit[0]; t[3] = +((heavy ? 2.1 : 1) * (src === 'both' ? .62 : 1) * (t[4].multi ? .55 : 1)).toFixed(3); delete t[4].stagger; delete m.chain; t[4].heavy = heavy ? 1 : 0; if (!heavy) delete t[4].heavy; else m.charge = +(Math.max(.10, m.k[0][0])).toFixed(3); m.cost = heavy ? 24 : 11; m.next = +(t[1] + (heavy ? .16 : .06)).toFixed(3); return n; };
  SETS[id] = { lights: q.split(' ').map((c, i) => one(nm + 'l' + i, c)), heavy: one(nm + 'h', h, 1) };
  SIGS[id] = L.map((r, b) => { const [n, s, w] = r.split('|'), W = w.split(' '), ms = W.map((x, i) => { const v = `${nm}${b}_${i}`; forge(v, x, { last: i === W.length - 1, foe: 1 }); return v; }), c = { n, s, ms, m: ms.at(-1), tip: TIPS[(j + b) % 4] }; c.steps = ms.map((m, i) => ({ chain: c, n, s, m, i, mid: i < ms.length - 1 })); return c; });
});
