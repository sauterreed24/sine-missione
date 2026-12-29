// How each champion comes on to the sand. No two do it the same way: the first seconds belong to him alone, then his music starts and the town sees his face.
import { V, rand } from './util.js';
import { POSES } from './moves.js';
import { audio } from './audio.js';
import { engine } from './engine.js';
const L = -Math.PI / 2; // facing the player's end
export const HOW = { Oceanus: 'seated', Celadus: 'darling', Invictus: 'silence', 'Epona\'s Son': 'thunder', Mordax: 'drag', Ferox: 'charge', Mavortius: 'storm', Ptolemaeus: 'javelin', Euxenius: 'plea', Priscus: 'sand', Verus: 'gates',
  attilius: 'charge', ostorius: 'count', petraites: 'darling', columbus: 'drag', spiculus: 'guards', carpophorus: 'beast', asteropaeus: 'count', hermes: 'javelin', pacideianus: 'charge', verus: 'gates', crixus: 'drag', flamma: 'fire', commodus: 'guards', bato: 'sand', spartacus: 'silence', priscus: 'sand' };
// what he says when you first really hurt him, and when he has almost nothing left
export const SAYS = {
  Oceanus: ['Good. I was getting cold.', 'Not in the water. Not again.'], Celadus: ['Mind the face.', 'Are they still watching?'], Invictus: ['Nobody has ever done that.', 'So that is what it feels like.'], 'Epona\'s Son': ['She saw that. She sees everything.', 'Do you hear the horses?'],
  Mordax: ['That one was free.', 'Dig it deep, then.'], Ferox: ['Faster than you look.', 'Do not stop. Not now.'], Mavortius: ['My brother hits harder.', 'Tell my brother I stood up.'], Ptolemaeus: ['I had a speech ready for this.', 'For once I have nothing to say.'],
  Euxenius: ['Good. Now they are awake.', 'I never rehearsed this part.'], Priscus: ['Is that what you brought me?', 'I have held longer than this.'], Verus: ['Priscus does that better.', 'He stood until noon. So can I.'],
  attilius: ['It is only my first year.', 'I signed for this. I signed.'], ostorius: ['I have had that one before.', 'Somebody write the number down.'], petraites: ['They put me on cups, you know.', 'Break the cup, then.'], columbus: ['A scratch. I know about scratches.', 'It was never the sword that killed me.'],
  spiculus: ['Nero gave me a palace. And you?', 'He sent for me at the end. I did not go.'], carpophorus: ['The bear was quicker.', 'Twenty in one day. And now you.'], asteropaeus: ['A hundred and seven said the same.', 'So that is the number.'], hermes: ['Martial wrote me a poem. Who wrote yours?', 'Put this one in the poem.'],
  pacideianus: ['I said I would take one in the face.', 'Now yours. Where I promised it.'], verus: ['Priscus does that better.', 'Not without him.'], priscus: ['Is that what you brought me?', 'Not without him.'], crixus: ['They had better men than you hold my chain.', 'Thirty thousand of us. Look behind me.'],
  flamma: ['Four times they offered me the door.', 'Let me stay.'], commodus: ['You bleed. I do not.', 'This is not in the programme.'], bato: ['You are the third today.', 'Good. I am so tired.'], spartacus: ['Chains make a man slow. Take yours off.', 'I am not kneeling. It is only the leg.'],
};
export const say = (B, i) => SAYS[B?.id]?.[i] || '';
const stomp = (M, v = .55) => { M.sfx('boom', M.f.pos, v); audio.crowd('stomp', .6 + v * .5); M.shake = Math.max(M.shake, v * .4); };
const feet = (M, f, dur = 1.5) => M.lens(v => f.fig.bone('foot_r', v).setY(.20), V(-.95, 0, -.45), 1.35, .04, { fov: 40, dur, r1: 1.05, dof: .6 });
const iron = (M, f, dur = 1.5) => M.lens(v => f.gear.weapon ? M.tip(f, .35) : v.copy(f.fig.gripR), V(-.8, 0, -.62), 1.15, .02, { fov: 36, dur, r1: .95 });
const near = (M, f, x) => { f.place(x, 0, L); M.walk(f, M.leadX, 0, 1.25); }; // on a cut nobody sees the ground he has covered
const far = (M, x0, x1, dur, o = {}) => M.cut(V(-6.5, 1.3, .5), V(x0, 1.15, 0), V(-5.4, 1.2, .35), V(x1, 1.2, 0), dur, { fov: 20, fov1: 17, dof: 1, ...o });
const come = (M, f, a, lead, sp = 1.25) => { M.arena.doors[0].want = 1; audio.sfx('gate', 1); f.place(a + 2.2, 0, L); M.walk(f, lead, 0, sp); };
export const ENTER = {
  // he was here first
  *seated(M, f, on, a, lead) {
    M.ref.fig.place(V(-.4, 0, -4.2), 0); f.place(lead, 0, L); M.pose(f, { ...POSES.kneel, nPitch: .52, cPitch: .34, shout: 0, snarl: 0 }, 40, L); M.cut(V(lead - 7, 3.4, 3.4), V(lead, .5, 0), V(lead - 4.2, .6, 1.5), V(lead, .75, 0), 2.8, { fov: 38, dof: .6 }); yield 1.5; for (let i = 0; i < 3 && on(); i++) { stomp(M, .4 + i * .15); yield .42; }
    if (on()) { M.lens(v => v.copy(f.fig.gripR).lerp(f.pos, .4).setY(.35), V(-1, 0, .5), 1.5, -.1, { fov: 38, dur: 1.4 }); M.pose(f, {}, 2.6, L); M.sfx('grunt', f.pos, .9, f); M.sfx('scrape', f.pos, .7); M.fx.dust(V(f.pos.x, .1, f.pos.z), 10, .8); yield 1.1; }
  },
  // the whole town is in love, and he has noticed
  *darling(M, f, on, a, lead) {
    come(M, f, a, lead, 1.2); M.hush = 0; M.arena.excite(1); audio.crowd('cheer', 1); M.pulse = () => { M.fx.petals(V(f.pos.x - .8, 0, f.pos.z), 34); audio.crowd('cheer', .5); }; M.pulseT = .1;
    M.cut(V(a - 6, 4.4, 4.6), V(a + .5, 1, 0), V(a - 6, 3.2, 3.6), V(a - 1, 1.1, 0), 2.4, { fov: 36, dof: .7 }); yield 2.3;
    if (on()) { f.place(lead + .6, 0, -.6); M.pose(f, POSES.hold1, 9, 0); M.lens(v => f.fig.pointOn('spine_03', V(0, .1, 0), v), V(.25, 0, 1), 2.7, -.35, { fov: 40, dur: 1.8, r1: 2.2 }); yield 1.7; } M.pulse = null; if (on()) { M.pose(f, {}, 6, L); yield .45; }
  },
  // nobody makes a sound
  *silence(M, f, on, a, lead) {
    audio.hold(true); M.arena.excite(0); M.arena.doors[0].want = 1; f.place(a + 1.6, 0, L); M.walk(f, lead, 0, 1.35); far(M, a, a - 3, 4.0, { fov: 11, fov1: 9 }); M.pulse = () => M.sfx('step', f.pos, 1.6); M.pulseT = .3; yield 3.2; if (on()) { M.pulse = () => M.sfx('heart', f.pos, .8); M.pulseT = 0; near(M, f, lead + 2.6); iron(M, f, 1.6); yield 1.5; } M.pulse = null; audio.hold(false);
  },
  // the sky opens the gate for him
  *thunder(M, f, on, a, lead) {
    M.inOmen = .95; M.cut(V(a - 7.6, .35, 1.1), V(a, 2.2, 0), V(a - 6.2, .42, .8), V(a, 1.7, 0), 3.4, { fov: 42, dof: .3 }); yield .8; if (on()) { M.show?.strike({ x: a - 2.2, z: 2.6, r: 0 }); come(M, f, a, lead, 1.3); yield 1.0; } if (on()) { M.show?.strike({ x: a - 3.2, z: -2.8, r: 0 }); yield 1.2; } if (on()) { near(M, f, lead + 2.4); iron(M, f, 1.4); M.sfx('grunt', f.pos, .6, f); yield 1.3; } M.inOmen = .35;
  },
  // first the noise: iron along a stone wall
  *drag(M, f, on, a, lead) {
    M.arena.doors[0].want = 1; audio.sfx('gate', 1); f.place(a + 4.2, 0, L); M.walk(f, lead, 0, 1.15); let n = 0; M.pulse = () => { const p = V(a + 1.2 - n * .5, 1.0 + rand(-.06, .06), -1.25); n++; M.sfx('scrape', p, 1.8); M.fx.sparks(p, V(-.6, .4, .6), 16); }; M.pulseT = .2;
    M.cut(V(a - 4.4, 1.0, .9), V(a + 1.4, 1.1, -.3), V(a - 3.7, .9, .6), V(a + .6, 1.1, -.2), 2.6, { fov: 32, dof: .8 }); yield 2.4; M.pulse = () => { M.sfx('scrape', f.pos, 1.2); M.sfx('boom', f.pos, .4); }; if (on()) { near(M, f, lead + 3.6); iron(M, f, 1.5); yield 1.4; } if (on()) { feet(M, f, 1.2); yield 1.1; } M.pulse = null;
  },
  // he does not walk
  *charge(M, f, on, a, lead) {
    const p = M.p, x = -lead, z = 1.2; p.place(x, z, -L); M.pose(p, {}, 30, -L); M.arena.doors[0].want = 1; audio.sfx('gate', 1); f.place(Math.min(a + .6, x + 12), z, L); M.cut(V(x - 1.7, 1.74, z + .75), V(a, 1.2, z), V(x - 1.4, 1.66, z + .62), V(x + 1.2, 1.5, z), 2.6, { fov: 46, fov1: 40, dof: .35, ease: 0 }); yield .5; M.sfx('roar', f.pos, 1, f); M.walk(f, x + .7, z, 7.5, L); M.pulse = () => { M.fx.dust(V(f.pos.x, .05, f.pos.z), 5, .8); M.sfx('step', f.pos, 2); M.shake = Math.max(M.shake, .14); }; M.pulseT = 0; for (let t = 0; t < 3.2 && on() && f.pos.x > x + 1.55; t += .05) yield .05;
    M.pulse = null; if (on()) { M.sfx('boom', f.pos, .9); M.shake = Math.max(M.shake, .5); audio.crowd('ooh', 1); f.place(x + 1.1, z, L); M.pose(f, {}, 9, L); M.cut(V(x + .55, 1.56, z + 1.7), V(x + .58, 1.55, z), V(x + .55, 1.56, z + 1.4), V(x + .58, 1.58, z), 1.8, { fov: 34, dof: .9 }); yield 1.7; } f.place(lead + .3, 0, L); M.walk(f, lead, 0, .8, L);
  },
  // the wind brings him
  *storm(M, f, on, a, lead) {
    M.veilIn = 1; M.pulse = () => { M.fx.dust(V(rand(-1, a), .2, rand(-2, 2)), 5, 1.6); audio.sfx('whoosh', .8, 0, .5); }; M.pulseT = 0; M.cut(V(lead - 5.5, .9, 1.2), V(lead + 1, 1.2, 0), V(lead - 4.6, .8, .9), V(lead, 1.2, 0), 4.4, { fov: 38, dof: .3 }); yield 2.2; f.place(lead, 0, L); M.pose(f, POSES.planted, 40, L); if (on()) { stomp(M, .6); yield .9; } M.veilIn = 0; M.pulse = null; if (on()) { M.sfx('grunt', f.pos, .8, f); yield 1.2; }
  },
  // the javelin comes first
  *javelin(M, f, on, a, lead) {
    const p = M.p, x = -lead + 1.0, z = 1.3, S = M.stage; p.place(-lead, 1.2, -L); M.pose(p, {}, 30, -L); M.arena.doors[0].want = 1; audio.sfx('gate', 1); f.place(a + 2.6, 0, L); M.cut(V(x - 1.5, .42, z + 1.5), V(x, .45, z), V(x - 1.2, .36, z + 1.25), V(x, .55, z), 2.1, { fov: 40, dof: .7 }); yield .9;
    if (on() && S) { const e = S.stick(S.spear(), V(x, 0, z), V(-.62, -.78, 0).normalize()); M.gift = e; M.sfx('thud', V(x, .3, z), 1.3); M.sfx('boom', V(x, .3, z), .6); M.fx.dust(V(x, .05, z), 12, 1); M.shake = Math.max(M.shake, .3); audio.crowd('ooh', 1); yield 1.1; }
    if (on()) { f.place(lead + 5.2, 0, L); M.walk(f, lead, 0, 1.6); M.cut(V(x - .9, .42, z + .30), V(lead + 5, 1.2, 0), V(x - .8, .6, z + .28), V(lead + 1.5, 1.3, 0), 2.6, { fov: 32, dof: .4 }); yield 2.5; }
  },
  // on his knees already, begging. Of course he is acting
  *plea(M, f, on, a, lead) {
    f.place(lead, 0, L); M.pose(f, { ...POSES.digit, snarl: 0 }, 40, L); audio.crowd('boo', .8); M.cut(V(lead - 4.6, 1.5, 2.0), V(lead, .8, 0), V(lead - 3.2, 1.0, 1.2), V(lead, .9, 0), 2.5, { fov: 36, dof: .7 }); yield 2.3; if (on()) { M.face(f, V(-1, 0, .3), 1.0, -.06, { fov: 32, dur: 1.4 }); yield 1.3; } if (on()) { M.pose(f, POSES.bowed, 6, L); audio.crowd('cheer', 1); M.fx.petals(V(lead - .4, 0, 0), 50); M.lens(v => f.fig.pointOn('spine_03', V(0, 0, 0), v), V(-1, 0, .3), 2.7, -.3, { fov: 40, dur: 1.5 }); yield 1.4; } if (on()) { M.pose(f, {}, 6, L); yield .4; }
  },
  // a fistful of the ground he means to keep
  *sand(M, f, on, a, lead) {
    come(M, f, a, lead + .4, 1.7); far(M, a, a - 3, 2.4, { fov: 12, fov1: 10 }); M.pulse = () => stomp(M, .3); M.pulseT = .3; yield 2.3; M.pulse = null; f.place(lead + .3, 0, L); if (on()) { M.pose(f, POSES.pick, 8, L); M.lens(v => v.copy(f.fig.gripR), V(-.8, 0, -.7), 1.45, .1, { fov: 36, dur: 2.0, r1: 1.1, k: 14 }); yield .9; }
    if (on()) { M.pose(f, { ...POSES.planted, r: [.12, -.10, .60], rd: [.7, .2, .4] }, 5, L); M.pulse = () => { const g = f.fig.gripR; for (let i = 0; i < 3; i++) M.fx.dust(V(g.x, g.y - .1 - i * .12, g.z), 3, .12); M.pulseT = .12; }; M.pulseT = 0; M.sfx('scrape', f.pos, .4); yield 1.3; } M.pulse = null;
  },
  // two gates open, as they always did for the two of them. One man comes in
  *gates(M, f, on, a, lead) {
    M.arena.doors[1].want = 1; M.arena.doors[0].want = 1; audio.sfx('gate', 1); f.place(a + 2.6, 0, L); M.cut(V(1.5, 2.2, 5.4), V(-a, 1.2, 0), V(1.0, 1.9, 4.6), V(-a, 1.2, 0), 2.0, { fov: 40, dof: .3 }); yield 1.9; if (on()) { M.sfx('boom', f.pos, .7); f.place(lead + 5, 0, L); M.walk(f, lead, 0, 1.2); M.cut(V(-1.5, 1.6, 2.6), V(lead + 5, 1.1, 0), V(-1.6, 1.3, 1.8), V(lead + 2, 1.2, 0), 2.8, { fov: 36, dof: .5 }); yield 2.6; }
  },
  // the soldiers on the wall salute him with their spears
  *guards(M, f, on, a, lead) {
    const S = M.stage, own = []; come(M, f, a, lead, 1.35); a = lead + 5.4; f.place(a + 1, 0, L); if (HOW[M.boss.id] && M.boss.love) { M.hush = 0; M.pulse = () => M.fx.petals(V(f.pos.x - .8, 0, 0), 26); M.pulseT = .1; }
    M.cut(V(lead - 3.0, .5, .35), V(a, 1.1, 0), V(lead - 2.2, .75, .25), V(lead + 1.4, 1.2, 0), 3.8, { fov: 40, dof: .4 }); const x0 = a - 1.4, st = (x0 - lead - .3) / 3; for (let i = 0; i < 4 && on(); i++) { for (const s of [-1, 1]) { const p = V(x0 - st * i, 0, s * 1.05), g = S?.spear(); if (g) { g.position.set(p.x, .82, p.z); g.rotation.set(Math.PI + s * .10, 0, rand(-.05, .05)); S.g.add(g); own.push(g); } M.fx.dust(p, 6, .7); M.sfx('thud', p, .9); } M.shake = Math.max(M.shake, .22); yield .62; } yield () => !on() || f.pos.x < lead + 1.0; M.pulse = null; if (on()) { iron(M, f, 1.2); yield 1.1; } for (const g of own) g.visible = false;
  },
  // something behind him wants to come out too
  *beast(M, f, on, a, lead) {
    M.arena.doors[0].want = 1; audio.sfx('gate', 1); M.cut(V(a - 4.6, .8, .5), V(a + 1, 1.2, 0), V(a - 3.8, .7, .3), V(a + 1, 1.2, 0), 2.6, { fov: 34, dof: .7 }); yield .5; if (on()) { M.sfx('roarL', V(a + 2, 1, 0), 1.2); M.shake = Math.max(M.shake, .5); audio.crowd('ooh', 1); yield 1.5; } f.place(a + 1.4, 0, L); M.walk(f, lead, 0, 1.4); if (on()) { near(M, f, lead + 3.6); feet(M, f, 1.4); yield 1.3; } if (on()) { M.sfx('growl', V(a + 2, 1, 0), 1.4); iron(M, f, 1.3); yield 1.2; }
  },
  // his number, stamped out by the whole house, faster and faster
  *count(M, f, on, a, lead) {
    come(M, f, a, lead, 1.15); M.cut(V(a - 7, 5.0, 5.4), V(a, .6, 0), V(a - 6, 3.6, 4.2), V(a - 1, .8, 0), 2.2, { fov: 44, dof: .2 }); let g = .62; for (let t = 0; t < 2.0 && on();) { stomp(M, .35); yield g; t += g; g *= .86; } if (on()) { near(M, f, lead + 3.2); feet(M, f, 1.4); for (let i = 0; i < 6 && on(); i++) { stomp(M, .5); yield .22; } } if (on()) { iron(M, f, .9); for (let i = 0; i < 6 && on(); i++) { stomp(M, .65); yield .14; } }
  },
  // he brings the light with him
  *fire(M, f, on, a, lead) {
    M.inOmen = .7; come(M, f, a, lead, 1.35); a = lead + 5.4; f.place(a + 1, 0, L); M.cut(V(lead - 3.4, .55, .5), V(a, 1.2, 0), V(lead - 2.4, .8, .35), V(lead + 1.2, 1.25, 0), 3.8, { fov: 40, dof: .4 }); const x0 = a - 1.4, st = (x0 - lead - .5) / 3; yield .5; for (let i = 0; i < 4 && on(); i++) { for (const s of [-1, 1]) M.stage?.blaze(x0 - st * i, s * 1.7, 3.2 - i * .3); yield .62; } if (on()) { iron(M, f, 1.3); yield 1.2; } M.inOmen = .3;
  },
};
