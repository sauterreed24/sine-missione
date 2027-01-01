// How each champion comes on to the sand. No two do it the same way: the first seconds belong to him alone, then the low brass comes up and the town sees his face. His own music waits for the fight.
import { V, rand } from './util.js';
import { POSES } from './moves.js';
import { audio } from './audio.js';
import { engine } from './engine.js';
const L = -Math.PI / 2; // facing the player's end
export const HOW = { Oceanus: 'seated', Celadus: 'darling', Invictus: 'silence', 'Epona\'s Son': 'thunder', Mordax: 'drag', Ferox: 'stalk', Mavortius: 'storm', Ptolemaeus: 'javelin', Euxenius: 'plea', Priscus: 'sand', Verus: 'gates',
  attilius: 'novice', ostorius: 'count', petraites: 'darling', columbus: 'drag', spiculus: 'guards', carpophorus: 'beast', asteropaeus: 'count', hermes: 'javelin', pacideianus: 'stalk', verus: 'gates', crixus: 'drag', flamma: 'fire', commodus: 'guards', bato: 'sand', spartacus: 'silence', priscus: 'sand' };
// what he says when you first really hurt him, and when he has almost nothing left
export const SAYS = {
  Oceanus: ['Good. Now I know what you weigh.', 'You will have to drown me, boy.'], Celadus: ['You cut my face. You are going to die slowly for that.', 'Do not look away. None of you look away!'], Invictus: ['Nobody has ever made me bleed.', 'One loss. It will not be to you.'], 'Epona\'s Son': ['Cut deeper. My gods are watching.', 'I will ride you down on one leg.'],
  Mordax: ['That is one hole. I owe you two.', 'I have buried better men with worse wounds.'], Ferox: ['I can smell it on you. You are afraid.', 'Bleeding dogs bite hardest.'], Mavortius: ['My brother hit me harder when I was six.', 'I am still standing. Look at me. Still standing!'], Ptolemaeus: ['Enough talk, then. Bleed.', 'You will not get my throat. I will take yours first.'],
  Euxenius: ['That was real. Good. So is this.', 'I die here every day. Today you come with me.'], Priscus: ['Is that all your arm has in it?', 'I stood here until sunset once. I can do it again.'], Verus: ['Hit me again. Go on. Again.', 'I do not fall down. Ask anyone.'],
  attilius: ['I sold my life for this. You cannot have it cheap.', 'I beat a man with twelve wins on my first day. I can beat you on my last.'], ostorius: ['Fifty-one men cut me there. All dead.', 'I know how this ends. I have seen it fifty-one times.'], petraites: ['You will be the crack in my cup.', 'They came to see me kill. Not this!'], columbus: ['Small cut. Small cuts are what kill you.', 'It is burning. It is burning all the way up.'],
  spiculus: ['An emperor begged me to kill him. You will beg too.', 'I have opened better throats than yours in the dark.'], carpophorus: ['The bear got closer than that.', 'Twenty animals in one day. You are the twenty-first.'], asteropaeus: ['A hundred and seven men started well.', 'Take it, then. Come and take it off me!'], hermes: ['I taught men to do that. I taught them better.', 'I need no net to put you in the ground.'],
  pacideianus: ['There it is, in the face. Now the sword goes in your gut.', 'I hate you. I hate you enough to stand up again.'], verus: ['Hit me again. Go on. Again.', 'He is still up. So am I.'], priscus: ['Is that all your arm has in it?', 'Not before him.'], crixus: ['Romans whipped me harder than that.', 'Kill me and there are thirty thousand behind me.'],
  flamma: ['Four times they set me free. Four times I came back for this.', 'Finish it properly or I will finish you.'], commodus: ['You hit me. You hit ME!', 'Kneel! I order you to kneel!'], bato: ['I killed two men this morning. I have one more in me.', 'I am so tired. Do it, or die.'], spartacus: ['You hit like a man who wants to go home.', 'I will fight you on my knees. I am not staying on them.'],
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
  // he does not stop at his mark. He keeps walking until you can smell him
  *stalk(M, f, on, a, lead) {
    const p = M.p, x = -lead, z = 1.2; come(M, f, a, lead + 2, 1.5); far(M, a, a - 2.6, 2.3, { fov: 13, fov1: 11 }); M.pulse = () => M.sfx('step', f.pos, 1.5); M.pulseT = .2; yield 2.2;
    if (on()) { p.place(x, z, -L); M.pose(p, {}, 30, -L); f.place(x + 5.6, z, L); M.walk(f, x + .98, z, 1.7, L); M.cut(V(x - 1.7, 1.74, z + .75), V(x + 4, 1.35, z), V(x - 1.35, 1.66, z + .60), V(x + 1.1, 1.5, z), 3.1, { fov: 42, fov1: 36, dof: .5, ease: 0 }); let n = 0; M.pulse = () => { n++; M.sfx('step', f.pos, 2); M.sfx('boom', f.pos, .2 + n * .05); M.shake = Math.max(M.shake, .05 + n * .015); M.pulseT = .5; }; M.pulseT = 0; for (let t = 0; t < 3.6 && on() && f.pos.x > x + 1.12; t += .1) yield .1; }
    M.pulse = null; if (on()) { M.pose(f, {}, 6, L); audio.crowd('ooh', 1); M.sfx('grunt', f.pos, .8, f); M.cut(V(x + .52, 1.56, z + 1.7), V(x + .54, 1.55, z), V(x + .52, 1.56, z + 1.35), V(x + .54, 1.58, z), 2.0, { fov: 34, dof: .9 }); yield 1.9; } f.place(lead + .3, 0, L); M.walk(f, lead, 0, .8, L);
  },
  // two fights to his name. They laugh when they see him, and he lets them finish
  *novice(M, f, on, a, lead) {
    come(M, f, a, lead + 1.2, 1.35); audio.crowd('boo', .8); M.cut(V(a - 8, 5.2, 5.6), V(a, .7, 0), V(a - 7, 4.2, 4.6), V(a - 2, .9, 0), 2.5, { fov: 34, fov1: 30, dof: .4 }); yield 2.4;
    if (on()) { near(M, f, lead + 3.4); feet(M, f, 1.5); yield 1.4; }
    if (on()) { audio.hold(true); M.arena.excite(0); f.place(lead + .9, 0, L); M.pose(f, { ...POSES.idleA, look: 1, hPitch: -.24, shout: 0, snarl: 0 }, 5, L); M.face(f, V(-1, 0, .5), 1.25, -.10, { fov: 34, dur: 2.0, r1: 1.05 }); M.sfx('heart', f.pos, .7); yield .9; M.sfx('heart', f.pos, .9); yield 1.0; audio.hold(false); }
    if (on()) { iron(M, f, 1.3); M.pose(f, POSES.planted, 9, L); M.sfx('clang', f.pos, .5); M.sfx('grunt', f.pos, .9, f); audio.crowd('ooh', .9); M.arena.excite(.8); yield 1.2; } M.walk(f, lead, 0, 1.0, L);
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
