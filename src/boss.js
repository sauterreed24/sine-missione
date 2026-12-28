// Every champion has a trick of his own: announced, readable, and with one right answer.
import { V, clamp, lerp, rand, pick } from './util.js';
import { MOVES } from './moves.js';
import { audio } from './audio.js';
// n: its name, t: shown before the fight, how: what to do about it (keys filled in by the HUD)
export const TRICKS = {
  rush: { n: 'Bull rush', t: 'He puts his head down and charges right across the sand. Dodge aside and he runs on into whatever is behind you.', how: ['Dodge aside. Let him run into something', 'evade'] },
  sand: { n: 'Sand in your eyes', t: 'He kicks sand up into your face. Raise your guard or dodge, or you fight half blind for a while.', how: ['Cover your eyes', 'block'] },
  barrage: { n: 'Four stabs', t: 'Four thrusts, one after another. Tap guard as each one lands: parry three and he falls apart.', how: ['Parry each stab in turn', 'block'] },
  whirl: { n: 'Whirlwind', t: 'He spins with both blades out and nothing stops him. Get away from him, then hit him while he is dizzy.', how: ['Get clear, then hit him while he is dizzy', 'evade'] },
  haul: { n: 'Hook and haul', t: 'He lunges from a long way off to get his hook behind you. Dodge it, or hammer quick attack to tear loose.', how: ['Dodge the hook', 'evade'] },
  leaps: { n: 'Three leaps', t: 'He jumps at you three times running. You can guard the first two. The third puts you on your back, so dodge it.', how: ['Guard twice, then dodge the third', 'block'] },
  iron: { n: 'The wall', t: 'He locks himself behind his shield and quick cuts bounce off. Break it with a heavy attack, or grab and throw him.', how: ['Quick cuts bounce off. Go heavy, or grab', 'heavy'] },
  volley: { n: 'Three javelins', t: 'He backs away and throws three javelins. Dodge or guard each one, or run at him and stop him.', how: ['Dodge each javelin, or run him down', 'evade'] },
  cry: { n: 'War cry', t: 'He throws back his head and roars, and for a while he hits harder and faster. Hit him before he finishes and it dies in his throat.', how: ['Hit him while he roars', 'light'] },
  breath: { n: 'Gets his wind back', t: 'He backs off and gets some of his health back. Go after him: one hit ends it.', how: ['He is healing. Go and hit him', 'light'] },
  sweep: { n: 'Leg sweep', t: 'He drops low and takes your legs away. A guard does nothing against it, so dodge.', how: ['Dodge. A guard will not stop this', 'evade'] },
  flurry: { n: 'Storm of cuts', t: 'Five blows without a pause. Hold your guard, count them, then hit back while he gasps.', how: ['Hold your guard for five blows, then hit back', 'block'] },
  hammer: { n: 'Three hammers', t: 'Three huge blows in a row, with nothing left after them. Dodge or parry each one.', how: ['Dodge or parry all three', 'evade'] },
  dart: { n: 'A hidden javelin', t: 'He steps back and throws a javelin. Dodge it or guard it.', how: ['Dodge the javelin', 'evade'] },
  pounce: { n: 'The pounce', t: 'One great leap to put you on your back. Dodge as he comes down.', how: ['Dodge as he comes down', 'evade'] },
  bait: { n: 'The trap', t: 'He stands wide open and waits. Hit him then and he cuts you down. Wait it out, or grab him.', how: ['It is a trap. Do not swing. Wait, or grab', 'none'] },
};
// every other man on the tour brings one trick, used now and then
export const HAS = { Philoktetes: 'sweep', Atticus: 'cry', Crescens: 'dart', Hilarus: 'iron', 'M. Attilius': 'flurry', Pardus: 'pounce', Aiax: 'hammer', Glaucus: 'flurry', Vercatus: 'rush', Tigris: 'cry', Danaus: 'bait', Cunobarrus: 'haul', Verica: 'dart', Lupus: 'cry', Cassius: 'iron', Baeticus: 'rush', Mansuetus: 'sweep', Barcas: 'sweep', Garamas: 'pounce', Masinissa: 'whirl', Serapion: 'haul', Ammonius: 'sand', Urbicus: 'flurry', Palumbus: 'breath', Hermes: 'bait', Asteropaeus: 'hammer', Carpus: 'pounce', Triumphus: 'cry' };
export const OWN = { Oceanus: ['rush'], Celadus: ['sand'], Invictus: ['barrage'], 'Epona\'s Son': ['whirl'], Mordax: ['haul'], Ferox: ['leaps'], Mavortius: ['iron'], Ptolemaeus: ['volley'], Euxenius: ['bait', 'whirl'], Priscus: ['rush', 'iron'], Verus: ['whirl', 'sand', 'bait'] };
// how each of them comes in: his own music, his own throat [bank, pitch], what he does when the town looks at him, and the words he says, if any
const WIDE = { hYaw: 0, hy: -.03, cPitch: -.16, nPitch: -.22, look: 0, lf: [.18, .08, .3], rf: [.18, -.06, .35], two: 0, r: [.92, .10, .22], rd: [.6, .7, .3], l: [.92, .10, .22], ld: [-.6, .7, .3], snarl: .8, shout: .8 };
export const BOSS = {
  Oceanus: { theme: 'oceanus', v: [2, .90], act: 'beat', line: ['laugh', '', .92] }, Celadus: { theme: 'celadus', v: [1, 1.0], act: 'hold1', love: 1 }, Invictus: { theme: 'invictus', v: [4, .92], act: 'victory' }, 'Epona\'s Son': { theme: 'epona', v: [0, 1.0], act: WIDE },
  Mordax: { theme: 'mordax', v: [3, .90], act: 'roar', line: ['mercy', 'Mercy is for the weak.', .94] }, Ferox: { theme: 'ferox', v: [4, 1.06], act: 'roar' }, Mavortius: { theme: 'mavortius', v: [3, 1.0], act: 'beat', line: ['all', 'Is that all you have?', .90] }, Ptolemaeus: { theme: 'ptolemaeus', v: [1, .88], act: 'victory' },
  Euxenius: { theme: 'euxenius', v: [0, .92], act: WIDE }, Priscus: { theme: 'priscus', v: [2, .96], act: 'salute' }, Verus: { theme: 'verus', v: [2, .84], act: WIDE },
};
export const bossOf = f => f?.boss && BOSS[f.name] || null;
export const tricksOf = f => f?.boss ? OWN[f.name] || [] : HAS[f?.name] ? [HAS[f.name]] : [];
export class Trick {
  constructor(me, list) { this.me = me; this.L = list; this.i = 0; this.calm = !me.boss; this.next = this.calm ? rand(8, 12) : rand(6, 8); this.on = null; this.t = 0; me.trick = this; if (list.length > 1) me.dmg *= .88; /* more tricks, lighter blows */ }
  can(k) { const m = this.me, w = m.w, D = m.dist(); if (w.gentle || !m.armed) return false; switch (k) {
    case 'rush': return !!m.gear.shield && D > 2.4 && D < 8; case 'iron': return !!m.gear.shield; case 'whirl': return D < 4.6; case 'haul': return D > 1.5 && D < 4 && !w.hold; case 'barrage': return D < 2.3; case 'leaps': return D > 1.6 && D < 4.6; case 'sand': return D < 3.4; case 'volley': return !!w.stage; case 'bait': return D < 3.4; case 'sweep': case 'hammer': case 'flurry': return D < 3; case 'pounce': return D > 1.4 && D < 4.8; case 'cry': return D > 1.3 && !(this.cryT > 0); case 'breath': return D > 1.5 && m.hp < m.maxHp * .8; case 'dart': return !!w.stage; } return true; }
  // called while he is thinking; true while the trick is in charge of him
  drive(dt) {
    const m = this.me, f = m.foe, w = m.w; if (!f || !w.live || w.lock || w.hold) return !!this.on && !['iron'].includes(this.on); this.t += dt; if (this.cryT > 0 && (this.cryT -= dt) <= 0) { m.dmg /= 1.18; m.spd /= 1.06; }
    if (this.on) { if (['stagger', 'down', 'getup', 'held', 'netted', 'rage', 'lock', 'beaten', 'hit'].includes(m.state) && !(this.on === 'iron' && m.state === 'hit')) { const q = (this.on === 'cry' && !this.done) || this.on === 'breath'; this.end(); if (q && m.state === 'hit') { m.react('stagger', 1.1, V(-Math.sin(m.yaw), 0, -Math.cos(m.yaw)), .8, 'headB'); m.riposteT = Math.max(m.riposteT || 0, 1); } if (q) w.ev('hushed', m); return false; } return this['do_' + this.on](dt, m, f, w); }
    if (m.raged && !this.hot) { this.hot = true; this.next = .4; } this.next -= dt; if (this.next > 0 || m.state !== 'free' || !m.armed) return false;
    if (!m.gear.shield && this.L.some(k => k === 'rush' || k === 'iron')) { this.L = this.L.filter(k => k !== 'rush' && k !== 'iron'); if (!this.L.length) this.L = ['leaps']; } // no shield left to hide behind: he comes over the top instead
    const k = this.L[this.i % this.L.length]; if (!f.player || ['down', 'getup', 'beaten', 'held'].includes(f.state) || !this.can(k)) { this.wait = (this.wait || 0) + dt; if (this.wait > 4) { if (this.L.length > 1) this.i++; this.wait = 0; this.next = 1.5; return false; } if (k === 'rush' && this.wait < 1.6 && m.dist() < 2.6 && !['down', 'getup', 'beaten', 'held'].includes(f.state)) { if (this.wait <= dt * 1.5 && m.dist() < 1.9) m.cmd('evade', V().subVectors(m.pos, f.pos).setY(0).normalize()); return this.back(m, dt); } return false; }
    this.wait = 0; this.i++; this.on = k; this.done = false; m.baited = 0; this.t = 0; this.n = 0; this.ok = 0; this.st = 0; m.blockHeld = false; m.st = Math.max(m.st, 60); w.ev('trick', m, TRICKS[k]); audio.sfx('drum', .8); w.sfx('roar', m.pos, .7, m); return true;
  }
  back(m) { m.blockHeld = false; const d = V().subVectors(m.pos, m.foe.pos).setY(0).normalize(), B = m.w.bounds; if (Math.hypot(m.pos.x / B[0], m.pos.z / B[1]) > .84) d.copy(m.pos).setY(0).normalize().negate(); m.move.copy(d); return true; }
  end(rest) { const m = this.me; if (m.iron) m.iron = 0; if ((this.on === 'volley' || this.on === 'dart') && m.jav) this.toss(m); this.last = this.on; this.on = null; this.next = rest ?? (this.hot ? rand(9, 12) + (this.L.length > 2 ? 2 : 0) : this.calm ? rand(12, 17) : rand(11, 15)); }
  cried() { const m = this.me; this.done = true; if (!(this.cryT > 0)) { m.dmg *= 1.18; m.spd *= 1.06; } this.cryT = 8; }
  close(m, f, d) { if (m.dist() <= d) return false; m.move.subVectors(f.pos, m.pos).setY(0).normalize(); m.sprint = m.dist() > 3; return this.t < 3.5; }
  toss(m) { const S = m.w.stage, o = m.jav; if (!o || !S) return; if (m.javH) { m.fig.detach(m.javH); m.javH.remove(o); m.javH = null; } else m.fig.detach(o); m.jav = null; if (m.gear.weapon) m.gear.weapon.visible = true; S.stick(o, V(m.pos.x + .4, 0, m.pos.z + .3), V(.3, -.8, .2).normalize()); }
  spent(m, d = 1.35) { m.react('stagger', d, V(-Math.sin(m.yaw), 0, -Math.cos(m.yaw)), .4, 'tired'); m.riposteT = Math.max(m.riposteT || 0, d); m.w.ev('spent', m); this.end(); return true; }
  // one committed move, then whatever follows
  one(m, name, after) { if (!this.st) { m.ct = 9; if (m.attack(name)) { this.st = 1; return true; } if (this.t > 1) { this.end(3); return false; } return true; } if (m.state === 'attack') return true; return after(); }
  do_rush(dt, m, f) { if (m.state === 'attack') { m.thrown = m.P.t > .32 && m.P.t < 1.2 ? .12 : 0; m.pushed = f; } return this.one(m, 'rush', () => { m.thrown = 0; if (this.hot && !this.n++ && m.dist() > 1.8 && f.state !== 'down') { this.st = 0; this.t = 0; return true; } return f.state === 'down' ? (this.end(), false) : this.spent(m, 1.0); }); }
  do_whirl(dt, m, f) { if (m.state === 'attack' && m.P.t > .2 && m.P.t < 1.45) { const a = m.angTo(f.pos); m.fig.yaw += clamp(a, -1, 1) * dt * 2.1; } return this.one(m, 'whirl', () => this.spent(m, 1.8)); }
  do_haul(dt, m) { return this.one(m, 'haul', () => { this.end(); return false; }); }
  do_sand(dt, m) { return this.one(m, 'sand', () => { this.end(); m.brain.next = .15; return false; }); }
  do_bait(dt, m) { return this.one(m, 'bait', () => { if (m.baited) { m.baited = 0; this.end(); return false; } return this.spent(m, 1.6); }); }
  do_barrage(dt, m) { return this.one(m, 'barrage', () => this.ok >= 3 ? this.spent(m, 1.7) : (this.end(), false)); }
  do_leaps(dt, m, f) { if (m.state === 'attack') return true; if (this.n >= 3) return f.state === 'down' ? (this.end(), false) : this.spent(m, .9); if (this.t > 9 || f.state === 'down') { this.end(); return false; } if (m.dist() > 4.4) { m.move.subVectors(f.pos, m.pos).setY(0).normalize(); m.sprint = true; return true; } m.ct = this.n ? 0 : 9; m.st = Math.max(m.st, 50); const fam = m.fam; if (m.attack(this.n === 2 ? 'crash' : 'leap_' + fam, .78)) this.n++; return true; }
  do_iron(dt, m, f) { if (!m.gear.shield) { this.end(); return false; } if (!this.st) { this.st = 1; m.iron = 1; this.hitAt = rand(1.2, 1.8); } if (this.t > 7) { this.end(); m.blockHeld = false; return false; } if (m.state !== 'free') return true; m.blockHeld = true; m.meant = false; m.st = Math.max(m.st, 40); const D = m.dist(); if (D > 1.35) m.move.subVectors(f.pos, m.pos).setY(0).normalize(); this.hitAt -= dt; if (this.hitAt <= 0 && D < 1.8 && f.state !== 'down') { this.hitAt = rand(1.5, 2.3); m.ct = 9; m.attack('bash'); } return true; }
  do_volley(dt, m, f, w) { const S = w.stage, D = m.dist(); if (m.state === 'attack') return true; if (this.n >= (this.on === 'dart' ? 1 : 3) || this.t > 13) { this.end(); return false; } if (!this.st) { if (D < 5 && this.t < 2.4) { if (m.state === 'free' && D < 2.6 && !(this.hop > w.time)) { this.hop = w.time + .7; m.cmd('evade', V().subVectors(m.pos, f.pos).setY(0).normalize()); } else this.back(m); m.sprint = false; return true; } this.st = 1; } if (m.state !== 'free') return true; if (D < 2.1) { this.end(); return false; } if (!m.jav) { m.jav = S.spear(); S.carry(m); } m.ct = this.n ? 0 : 9; m.st = Math.max(m.st, 60); if (m.attack('javelin')) { S.ready(m); this.n++; } return true; }
  do_dart(dt, m, f, w) { return this.do_volley(dt, m, f, w); }
  do_cry(dt, m) { this.done = this.st ? this.done : false; return this.one(m, 'cry', () => { this.end(); m.brain.next = .2; return false; }); }
  do_breath(dt, m) { if (this.t < .7 && !this.st) return this.back(m); if (m.state === 'attack' && m.mv?.name === 'breathe' && m.P.t > .5) m.hp = Math.min(m.maxHp * .85, m.hp + m.maxHp * .045 * dt); return this.one(m, 'breathe', () => { this.end(); return false; }); }
  do_sweep(dt, m, f) { if (!this.st && m.state === 'free' && this.close(m, f, 1.55)) return true; return this.one(m, 'trip', () => { this.end(); m.brain.next = .3; return false; }); }
  do_flurry(dt, m, f) { if (!this.st && m.state === 'free' && this.close(m, f, m.cls.range + .1)) return true; return this.one(m, 'storm5_' + m.fam, () => f.state === 'down' ? (this.end(), false) : this.spent(m, 1.25)); }
  do_hammer(dt, m, f) { if (m.state === 'attack') return true; if (f.state === 'down') { this.end(); return false; } if (this.n >= 3) return this.spent(m, 1.5); if (this.close(m, f, m.cls.range + .3)) return true; m.ct = 9; m.st = Math.max(m.st, 50); if (m.attack(m.cls.heavy, 1.05)) this.n++; return this.t < 12 || (this.end(), false); }
  do_pounce(dt, m, f) { return this.one(m, 'crash', () => f.state === 'down' ? (this.end(), false) : this.spent(m, 1.1)); }
  parried() { if (this.on === 'barrage') this.ok++; }
}
// a handful of the arena in the face
export function flingSand(m) { const w = m.w, f = m.foe, d = V(Math.sin(m.yaw), 0, Math.cos(m.yaw)), p = m.fig.bone('ball_r', V()); for (let i = 0; i < 70; i++) { const s = rand(2.4, 5.6); w.fx.add({ x: p.x, y: p.y, z: p.z, vx: d.x * s + rand(-.9, .9), vy: rand(1.6, 4.4), vz: d.z * s + rand(-.9, .9), s: i % 5 ? rand(.004, .010) : rand(.05, .13), gs: i % 5 ? 0 : .5, g: i % 5 ? 9.8 : 1.2, drag: i % 5 ? .4 : 2.6, life: rand(.5, 1), r: w.fx.dc?.r ?? .72, gg: w.fx.dc?.g ?? .56, b: w.fx.dc?.b ?? .38, a: i % 5 ? 1 : .34, k: i % 5 ? 1 : 0, floor: 1 }); } w.sfx('whoosh', p, 1); w.sfx('thud', p, .4);
  if (!f || f.hp <= 0 || m.dist() > 3.9 || Math.abs(m.angTo(f.pos)) > .7) return; if (f.state === 'evade') { if (!f.perfect && f.cleanDodge) f.cleanDodge(m); return; } if (f.blocking && Math.abs(f.angTo(m.pos)) < 1.3 || f.state === 'down') { w.ev('shielded', f, m); return; } f.blind = f.player ? 3.2 : 4; if (f.trick && f.trick.next < 4) f.trick.next = 4; if (!['stagger', 'netted', 'getup', 'held', 'lock'].includes(f.state)) f.react('hit', .45, d, 1.5, 'hitF'); w.sfx('hurt', f.pos, .6, f); w.ev('blinded', f, m); }
