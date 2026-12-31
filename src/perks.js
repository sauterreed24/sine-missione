// What the upgrades do in a fight, for the ones that are more than a number. Only the player has these; the keys are the fx in tree.js.
import { V, clamp, rand } from './util.js';
import { engine } from './engine.js';
import { EDGE } from './data.js';
const say = (m, k) => m.w.ev('perk', m, k), alive = m => m.w.live && !m.w.gentle;
// gifts that are a rule and not an amount: having one twice does not add up
export const RULE = new Set(['save', 'wrath', 'dead', 'gash', 'shrug', 'berserk', 'lung', 'nth', 'drag', 'reap', 'stand', 'bowl', 'gasp', 'step2', 'parCd', 'parCrit', 'snatch', 'blurC', 'specSk', 'specSt', 'specEdge', 'roarSt', 'cdHit']);
// how much harder this blow is. Asked once for every touch of it, so what is used up by a blow lasts for the whole of that blow
export function worth(me, foe, m, opt) {
  const T = me.tp, n = me.run?.hits || 0; let k = 0; if (!me.player) return 0;
  if (T.mist) k += Math.min(.4, T.mist * n);
  if (T.raw && foe.bleed > 0) k += T.raw;
  if (T.roar && me.favor >= 100) k += T.roar;
  if (me.bersT > 0) k += .25;
  if (me.wrathT > 0) k += T.wrath || 0;
  if (T.dashD && me.hotT > 0) { k += T.dashD; me.hotA = me.atkN; me.hotT = 0; } else if (T.dashD && me.hotA === me.atkN) k += T.dashD;
  if (T.edgeLow && me.edgeOn && foe.hp < foe.maxHp / 2) k += T.edgeLow;
  if (T.spit) { if (me.spitT > 0) { me.spitT = 0; me.spitA = me.atkN; } if (me.spitA === me.atkN) k += T.spit; }
  if (opt.heavy && T.third) { if (me.hvA !== me.atkN) { me.hvA = me.atkN; me.hvN = (me.hvN || 0) + 1; if (me.hvN % 3 === 0) say(me, 'third'); } if (me.hvN % 3 === 0) k += T.third; }
  if (opt.heavy && T.store) { if (me.stored > 0) { me.storeK = me.stored; me.storeA = me.atkN; me.stored = 0; say(me, 'store'); } if (me.storeA === me.atkN) k += T.store * me.storeK; }
  return k;
}
export const sure = me => { const T = me.tp; if (!me.player || !T) return false; const n = (me.run?.hits || 0) + 1; return !!(T.nth && n % T.nth === 0) || !!(T.parCrit && me.critT > 0 && (me.critT = 0, true)) || !!(T.blurC && me.blurT > 0 && Math.random() < T.blurC); };
// his time has come: the next heavy blow is the last
export const reaped = (me, foe, opt) => !!(me.player && me.tp?.reap && opt.heavy && alive(me) && !foe.immortal && !me.w.bout && !me.w.spar && foe.hp < foe.maxHp * me.tp.reap && !(foe.least?.() > 0));
// a blow of his has landed
export function hit(me, foe, m, opt, crit) {
  const T = me.tp, n = (me.run?.hits || 0) + 1; if (!me.player || !alive(me)) return;
  if (T.fifth && n % 5 === 0) me.st = Math.min(me.maxSt, me.st + T.fifth);
  if (T.critFav && crit) me.gain(T.critFav);
  if (T.slipB && me.sureT > 0) foe.bleed = Math.max(foe.bleed || 0, T.slipB);
  if (T.berserk && n === T.berserk && !(me.bersT > 0)) { me.bersT = 6; me.st = me.maxSt; me.w.sfx('roar', me.pos, 1, me); say(me, 'berserk'); }
  if (m.name === me.special && me.spA !== me.atkN) { me.spA = me.atkN; if (T.specEdge) me.charge_(9); if (T.specSk) me.cd.skill = 0; if (T.specSt) me.st = me.maxSt; if (T.specHeal) heal(me, T.specHeal); if (T.specB) foe.bleed = Math.max(foe.bleed || 0, T.specB); }
}
const heal = (me, k) => { me.hp = Math.min(me.maxHp, me.hp + me.maxHp * k); };
// the last blow of a combo of his has landed, and it was not a stale one
export function ended(me, foe) {
  const T = me.tp; if (!me.player || !alive(me) || me.cboN > 1) return; const again = (me.run?.links || 0) > 1;
  if (T.gash) foe.bleed = Math.max(foe.bleed || 0, T.gash);
  if (T.drink) heal(me, T.drink * (again ? 2 : 1));
  if (T.endSt) me.st = Math.min(me.maxSt, me.st + T.endSt);
  if (T.cdHit) for (const k of ['skill', 'special']) me.cd[k] = Math.max(0, me.cd[k] - T.cdHit);
  if (T.favL && again) me.gain(T.favL);
}
// a quick cut that simply does not take
export function shrug(me, from, opt, at) { const T = me.tp; if (!me.player || !T?.shrug || me.shrugT > 0 || opt.heavy || opt.down || opt.sig || !alive(me)) return false; me.shrugT = T.shrug; me.w.fx.sparks(at, V().subVectors(from.pos, me.pos).setY(0).normalize(), 18); me.w.sfx('bash', at, .7); say(me, 'shrug'); return true; }
export function saved(me, from) { const T = me.tp; if (!me.player || !T?.wrath) return; me.wrathT = 8; const d = V().subVectors(from.pos, me.pos).setY(0).normalize(); if (from.beast) from.react?.('stagger', 1.4, d, 3, 'stagger'); else if (from.hp > 0) from.knock(d, 3, from.fig.bone('spine_03', V())); me.w.sfx('roar', me.pos, 1, me); me.w.sfx('boom', me.pos, 1); }
export function parried(me, from) { const T = me.tp; if (!me.player || !alive(me)) return; if (T.parCd) me.cd.skill = 0; if (T.parCrit) me.critT = 2.4; if (T.snatch && !from.beast && Math.random() < T.snatch) from.disarm?.(V().subVectors(from.pos, me.pos).setY(0).normalize()); }
export function dodged(me, from) { const T = me.tp; if (me.player && T.drag && from && alive(me)) { from.dragT = T.drag; say(me, 'drag'); } }
// his guard has just been broken
export function broke(me, foe) { if (me?.player && me.tp?.dead && alive(me) && !foe.beast) { foe.deadT = me.tp.dead; say(me, 'dead'); } }
export function tick(me, dt) {
  for (const k of ['bersT', 'wrathT', 'hotT', 'spitT', 'critT', 'shrugT', 'lungT', 'deadT', 'dragT']) if (me[k] > 0) me[k] -= dt;
  const T = me.tp; if (T.lung && me.st < 6 && !(me.lungT > 0) && me.hp > 0 && alive(me)) { me.lungT = T.lung; me.st = me.maxSt * .5; say(me, 'lung'); }
}
// how much quicker he strikes
export const quick = (me, sig) => { const T = me.tp; if (!me.player || sig) return 0; return (T.flurry ? Math.min(.16, T.flurry * (me.run?.hits || 0)) : 0) + (T.lastR && me.hp < me.maxHp * .3 ? T.lastR : 0) + (me.bersT > 0 ? .08 : 0); };
export const SAYS = { third: ['The third one!', 'good big'], store: ['All of it, back at him!', 'good big'], berserk: ['Blood frenzy!', 'good cb big'], shrug: ['It bounces off you', 'good'], drag: ['Time crawls!', 'good'], dead: ['His guard arm is dead!', 'good'], lung: ['Second lung', 'good'], reap: ['Reaped!', 'good big'] };
