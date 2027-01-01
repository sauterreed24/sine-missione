// Practice: one opponent, any class for either man, any level, for as long as you like. Nobody dies and nothing counts.
import { mend } from './plates.js';
import { Lead, chooser } from './combopage.js';
import { COMBOS, listOf } from './combos.js';
import { V, clamp, lerp, esc } from './util.js';
import { CLASSES, TOUR } from './data.js';
import { Brain } from './ai.js';
import { LABEL } from './input.js';
import { foeSpec, BODIES } from './roster.js';
import { opt, save } from './save.js';
import { LEG, PRISCUS, legFoe } from './legends.js';
import { R, btn } from './ui.js';
import { setBlood } from './gear.js';
// how he fights: the first three do one thing only, so that one thing can be practised
export const LEVELS = [
  ['still', 'Stands still', 'He takes whatever you throw. Good for learning combos.'],
  ['guard', 'Only guards', 'He hides behind his guard. Practise breaking it, or grabbing him.'],
  ['swing', 'Slow attacks', 'One clear blow at a time and he never guards. Practise parrying and dodging.'],
  [0, 'Easy', 'He fights, but slowly, and time slows just before a blow lands.'],
  [1, 'Normal', 'A fair fight with clear warnings.'],
  [2, 'Hard', 'He parries, punishes mistakes and hits harder.'],
  [3, 'Brutal', 'As good as any man in the game. Three mistakes and you are on the sand.'],
];
export const DEF = { cls: 'murmillo', foe: 'thraex', who: '', lvl: 3, city: 0, hp: 0, fhp: 0, moves: 0, st: 0, build: '', col: '', helm: 1, fbuild: '', fcol: '', fhelm: 1, cb: '' };
const COLS = [['', 'His own'], ['#8e1f16', 'Red'], ['#28527a', 'Blue'], ['#2f5a3c', 'Green'], ['#d39b2c', 'Gold'], ['#efe4cc', 'White'], ['#5a2f5c', 'Purple'], ['#1c1a19', 'Black']];
const BUILDS = { lean: { muscle: .74, mass: .12, definition: 1, height: .55, build: BODIES.wiry }, athlete: { muscle: .86, mass: .40, definition: .9, height: .65, build: BODIES.athlete }, tall: { muscle: .82, mass: .36, definition: .85, height: 1, build: BODIES.long }, heavy: { muscle: 1, mass: 1, definition: .5, height: .85, build: BODIES.bull } }, BL = [['', 'His own'], ['lean', 'Lean'], ['athlete', 'Athletic'], ['tall', 'Tall'], ['heavy', 'Heavy']];
const REBUILD = ['cls', 'foe', 'who', 'city', 'build', 'col', 'helm', 'fbuild', 'fcol', 'fhelm'];
const men = c => TOUR.flatMap(t => t.foes.filter(f => f.cls === c && f.sex !== 'f').map(f => ({ f, t }))).concat([...LEG, PRISCUS].filter(l => l.cls === c).map(l => ({ f: legFoe(l), t: null })));
const who = f => f.key ? '=' + f.key : f.name;
// what was chosen last time, made safe against an old or damaged save
export function prac(first) { const o = opt.prac, p = { ...DEF, ...(first && CLASSES[first] && !o ? { cls: first } : {}) }; if (o && typeof o === 'object') for (const k in DEF) if (typeof o[k] === typeof DEF[k]) p[k] = o[k]; if (!CLASSES[p.cls]) p.cls = DEF.cls; if (!CLASSES[p.foe]) p.foe = DEF.foe; if (!LEVELS[p.lvl]) p.lvl = DEF.lvl; if (!TOUR[p.city]) p.city = 0; if (!men(p.foe).some(m => who(m.f) === p.who)) p.who = ''; if (p.cb && p.cb !== 'all' && !(/^\d+$/.test(p.cb) && +p.cb < listOf(p.cls).length)) p.cb = ''; if (p.build && !BUILDS[p.build]) p.build = ''; if (p.fbuild && !BUILDS[p.fbuild]) p.fbuild = ''; for (const k of ['col', 'fcol']) if (!COLS.some(c => c[0] === p[k])) p[k] = ''; return opt.prac = p; }
export const key = p => REBUILD.map(k => p[k]).join('|');
export function choose(v) { const i = v.indexOf('|'), k = v.slice(0, i), x = v.slice(i + 1), p = opt.prac; if (!(k in DEF)) return; p[k] = typeof DEF[k] === 'number' ? +x : x; if (k === 'foe') p.who = ''; save(); }
const diffOf = p => { const d = LEVELS[p.lvl][0]; return typeof d === 'number' ? d : d === 'swing' ? 0 : 1; };
const manOf = p => p.who ? { ...men(p.foe).find(m => who(m.f) === p.who).f } : { name: 'Sparring partner', cls: p.foe, w: 0, l: 0, title: '' };
export const bout = p => ({ mode: 'spar', city: TOUR[p.city], foe: manOf(p), cls: p.cls, diff: diffOf(p), lvl: 5, k: 0 });
const paint = (look, kit, b, c, helm) => { if (BUILDS[b]) { Object.assign(look, BUILDS[b]); delete look.frame; } if (c) { kit.cloth = kit.s1 = kit.plume = c; if (kit.s2 === c) kit.s2 = '#d39b2c'; } if (!helm) { kit.helm = 'none'; } };
// put the chosen build, colours and helmet on both men, on copies: the career's own man is never touched
export function dressUp(p, me, foe) { me.look = { ...me.look }; me.kit = { ...me.kit }; foe.look = { ...foe.look }; foe.kit = { ...foe.kit }; if (p.helm && me.kit.helm === 'none') { me.kit.helm = CLASSES[p.cls].helm; me.kit.bare = false; } paint(me.look, me.kit, p.build, p.col, p.helm); paint(foe.look, foe.kit, p.fbuild, p.fcol, p.fhelm); foe.boss = foe.mini = false; }
export function sheet(p, paused) {
  const row = (k, list) => `<div class="ch">${list.map(([v, n]) => `<button data-a="px" data-v="${k}|${esc(String(v))}" aria-pressed="${String(p[k]) === String(v)}">${esc(n)}</button>`).join('')}</div>`, C = Object.entries(CLASSES).map(([k, c]) => [k, c.en]), mine = l => l.map(([v, n]) => [v, v ? n : 'Your own']);
  const how = c => `<p class="note">${CLASSES[c].name}. ${CLASSES[c].how}</p>`, L = LEVELS[p.lvl], M = men(p.foe), he = M.find(m => who(m.f) === p.who);
  return `<div class="veil"></div><section class="sheet wide">${R('Practice')}<p class="note">It goes on until you leave. A man who falls gets straight back up, and nothing here touches your career.</p><h3>How he fights</h3>${row('lvl', LEVELS.map((l, i) => [i, l[1]]))}<p class="note">${L[2]}</p><div class="duo"><div><h3>You fight as</h3>${row('cls', C)}${how(p.cls)}</div><div><h3>Your opponent</h3>${row('foe', C)}${how(p.foe)}</div></div>
<h3>Who he is</h3>${row('who', [['', 'Sparring partner'], ...M.map(m => [who(m.f), m.f.key ? m.f.name + ', legend' : m.f.name])])}<p class="note">${he ? `${esc(he.f.name)}${he.t ? ` of ${he.t.name}` : ', one of the legends'}. He looks and fights like himself.` : 'Or pick a man from the tour or one of the legends. He looks and fights like himself.'}</p>
<h3>Your long combos</h3>${chooser(p.cls, LABEL.key)}<h3>Try a combo</h3>${row('cb', [['', 'None'], ['all', 'All of them, one after another'], ...listOf(p.cls).map((c, i) => [String(i), c.n])])}<p class="note">${p.cb === '' ? 'Pick one and its keys light up on the screen as you strike them.' : 'The keys light up as you strike them. Land it three times and you have it.'} He keeps fighting the way you picked at the top. To learn one in peace, pick Stands still.</p>
<h3>Rules</h3><div class="duo"><div><h4>Your health</h4>${row('hp', [[0, 'Normal'], [1, 'Never falls']])}<h4>Your stamina</h4>${row('st', [[0, 'Normal'], [1, 'Endless']])}</div><div><h4>His health</h4>${row('fhp', [[0, 'Normal'], [1, 'Double'], [2, 'Never falls']])}<h4>Your special move and finisher</h4>${row('moves', [[0, 'Always ready'], [1, 'Normal waits']])}</div></div>
<h3>Looks</h3><div class="duo"><div><h4>Your build</h4>${row('build', mine(BL))}<h4>Your colours</h4>${row('col', mine(COLS))}<h4>Your helmet</h4>${row('helm', [[1, 'On'], [0, 'Off']])}</div><div><h4>His build</h4>${row('fbuild', BL)}<h4>His colours</h4>${row('fcol', COLS)}<h4>His helmet</h4>${row('fhelm', [[1, 'On'], [0, 'Off']])}</div></div>
<h3>Where</h3>${row('city', TOUR.map((c, i) => [i, c.name]))}<div class="acts">${paused ? btn('Leave practice', 'concede', '', 'q') + btn('Look around', 'look', '', 'q') + btn('Combos', 'combos', '', 'q') + btn('Controls and sound', 'pausemenu', '', 'q') + btn('Keep practising', 'close', '', '', 'data-f') : btn('Back', 'close', '', 'q') + btn('Start practice', 'pgo', '', '', 'data-f')}</div></section>`;
}
// runs the session: sets the level, picks men up when they fall, gives back what was knocked off them
export class Practice {
  constructor(M, p, el) {
    this.M = M; this.p = M.p; this.f = M.f; this.el = el; if (el) { this.el2 = document.createElement('div'); el.after(this.el2); } M.hudL ||= LABEL.key; this.t = 0; this.next = 1.4; this.n = 0; this.falls = 0; this.d0 = M.f.dmg / (M.f.o.dmgMul || 1); this.h0 = M.f.maxHp / (M.f.o.hpMul || 1); for (const m of [M.p, M.f]) { m.lostG = []; const off = m.flyOff; m.flyOff = (w, d) => { const g = m.gear[w]; if (!g) return; off.call(m, w, d); m.lostG.push({ w, g, pr: M.props.list.at(-1), t: 7 }); }; m.kit0 = { sh: m.shieldHp, he: m.helmHp, gd: m.guard, sty: m.style, hair: m.fig.hideHair, beard: m.fig.hideBeard, uh: m.fig.uSkin.uHelm.value }; }
    this.set(p);
  }
  // may be called at any moment: everything but the men themselves changes at once
  set(p) {
    this.o = p; const { M, f } = this, L = LEVELS[p.lvl][0], d = diffOf(p), was = this.mode; const ld = p.cb !== '' && listOf(M.p.clsId)[p.cb === 'all' ? 0 : +p.cb]; this.lead = ld ? this.lead?.k0 === p.cb && this.lead.cls0 === M.p.clsId ? this.lead : Object.assign(new Lead(M, this.el2, p.cb), { k0: p.cb, cls0: M.p.clsId }) : null; if (!ld && this.el2) this.el2.innerHTML = ''; this.mode = typeof L === 'number' ? 'fight' : L; // the combo guide only lights keys: how he fights is always what was picked
    const s = foeSpec(manOf(p), { ...TOUR[p.city], lvl: 5, even: 1 }, d), sk = s.skill, r = f.hp / f.maxHp; f.dmg = this.d0 * s.fighter.dmgMul; f.maxHp = this.h0 * s.fighter.hpMul * (p.fhp === 1 ? 2 : 1); f.hp = f.ghost = f.maxHp * r; f.skill = sk; f.wind = this.mode === 'swing' ? 1.15 : [.98, .72, .55, .43][d] * lerp(1.06, .84, sk); M.parryWin = [.36, .28, .21, .16][d]; M.assist = L === 0 || L === 'swing';
    this.p.immortal = p.hp === 1; f.immortal = p.fhp === 2; f.tutor = false; this.mind = () => { f.brain = new Brain(f, { skill: sk, aggr: .5 + sk * .4, arch: s.fighter.arch, habit: s.fighter.habit }); }; if (this.mode === 'fight') this.mind(); else f.brain = null; f.blockHeld = f.sprint = f.heavyHeld = false; f.wise = 0; if (was !== this.mode) { this.next = 1.4; if (f.trick?.on) { f.trick.q = []; f.trick.end(); } } this.paint();
  }
  paint() { const k = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`, L = []; if (this.n) L.push(`you floored him ${k(this.n)}`); if (this.falls) L.push(`he floored you ${k(this.falls)}`); const t = L.join(', '); if (this.el) this.el.innerHTML = `<b>${LEVELS[this.o.lvl][1]}${this.lead ? ', with a combo to try' : ''}.</b>${t ? `${t[0].toUpperCase()}${t.slice(1)}. ` : ''}<kbd class="w">Esc</kbd> to change anything`; }
  ev(t, a) { if (t === 'combo' && a[0] === this.p) this.lead?.hit(a[1]); }
  fell(m) { m.hp = 1; m.inv = 2.4; m.fellT = .001; m.bleed = 0; if (m === this.f) this.n++; else this.falls++; this.M.on('floored', m); this.paint(); }
  stand(m) { if (m.gear.weapon && (m.gear.shield || !m.cls.shield) && m.style !== m.kit0.sty) m.setStyle(m.kit0.sty); }
  give(m, all) { for (const L of [...m.lostG]) { if (!all && (L.t > 0 || m.state !== 'free')) continue; m.lostG.splice(m.lostG.indexOf(L), 1); const P = this.M.props, r = L.pr; if (m.gear[L.w] || !r) { this.stand(m); continue; } while (r.o.children.length) L.g.add(r.o.children[0]); L.g.traverse(x => { if (x.isMesh) x.frustumCulled = false; }); const j = P.list.indexOf(r); if (j >= 0) P.list.splice(j, 1); P.scene.remove(r.o); m.fig.group.add(L.g); m.fig.att.push(L.g); m.fig.grasp(); m.gear[L.w] = L.g; if (L.w === 'weapon') m.dropped = null; if (L.w === 'helm') { m.helmHp = m.kit0.he; m.fig.hideHair = m.kit0.hair; m.fig.hideBeard = m.kit0.beard; m.fig.uSkin.uHelm.value = m.kit0.uh; } if (L.w === 'shield') { m.shieldHp = m.kit0.sh; m.guard = m.kit0.gd; } this.stand(m); this.M.sfx('guard', m.pos, .5); } }
  fresh(m) { m.seenT = m.bluntT = m.venomT = m.shots = 0; if (m.trick) m.trick.shots = 0; this.give(m, true); mend(m.gear.irons); this.stand(m); if (m === this.f && this.mode === 'fight') this.mind(); m.hp = m.maxHp; m.st = m.maxSt; m.bal = m.maxBal; m.bleed = 0; m.dupes = 0; m.reelT = 0; m.wounds.leg = m.wounds.arm = 0; m.kb = 0; m.gore = 0; m.fig.clean(); for (const q of m.flaps) { const u = q.c.mesh.material.userData.u; if (u) { u.uBlood.value = 0; u.uSo?.value.forEach(z => z.set(0, 0, 0, 0)); } } setBlood(m.fig, 0); if (m.gear.shield) m.shieldHp = m.kit0.sh; if (m.gear.helm) m.helmHp = m.kit0.he; }
  update(dt) {
    const { p, f, M, o } = this; this.t += dt; M.demT = 99; M.liveT = Math.min(M.liveT, 60);
    for (const m of [p, f]) { for (const L of m.lostG) L.t -= dt; if (m.lostG.length && !m.fellT) this.give(m); if (m.fellT) { m.fellT += dt; m.hp = m.ghost = Math.min(m.maxHp, Math.max(1, m.maxHp * clamp(m.fellT / 1.5))); if (m.fellT > 1.2 && m.state !== 'down') { m.fellT = 0; this.fresh(m); m.inv = Math.max(m.inv, .5); } } else if (m.immortal) m.hp = Math.min(m.maxHp, m.hp + dt * m.maxHp * .10); }
    if (o.st) p.st = p.maxSt; if (!o.moves) { p.cd.special = 0; p.cd.skill = Math.min(p.cd.skill || 0, .6); if (p.state === 'free') p.favor = 100; }
    this.lead?.update(dt); this.sm = this.mode === 'still' && this.lead && /^[PG]/.test(this.lead.c.p) ? 'swing' : this.mode; if (this.mode === 'fight') return; f.move.set(0, 0, 0); f.blockHeld = f.heavyHeld = f.sprint = false; f.st = Math.max(f.st, 60); if (f.state === 'netted') { f.mash = Math.min(1, (f.mash || 0) + dt * 2.5); return; } if (f.state !== 'free') return;
    const D = f.dist(), to = V(p.pos.x - f.pos.x, 0, p.pos.z - f.pos.z).normalize(), far = D - f.cls.range * (this.sm === 'swing' ? 1.1 : 1.5); if (far > .3 && (this.sm === 'swing' || D > 3.2)) f.move.copy(to).multiplyScalar(clamp(far, .3, .8)); if (this.sm === 'guard') f.blockHeld = true;
    if (this.sm === 'swing' && !['down', 'getup', 'stagger'].includes(p.state) && !p.fellT && (this.next -= dt) <= 0 && D < f.cls.range * 1.1 + .9) { this.next = this.gap || 1.7; this.sw = ((this.sw ?? -1) + 1) % 4; f.ct = 9; f.ci = 0; f.cd.special = 0; f.sk.add('special' + f.clsId); f.cmd(['light', 'heavy', 'light', 'special'][this.sw]); }
  }
}
