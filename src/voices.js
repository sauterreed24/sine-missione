// Whose throat it is, and what his weapon sounds like when it lands. Every voice is one real man, near the pitch he spoke at.
import { clamp } from './util.js';
import { MEN } from './fighters.js';
export const VOICES = [['', 'By his build'], [0, 'Quick'], [1, 'Raw'], [2, 'Big chest'], [3, 'Through the teeth'], [4, 'Young'], [5, 'Loud'], [6, 'Rough'], [7, 'Hard and cheerful']];
// the great ones: which man speaks for him, and the battle cry that nobody else has while he is in the ring
const OWN = { Oceanus: [1, 0], Celadus: [0, 0], Invictus: [2, 0], "Epona's Son": [4, 0], Mordax: [7, 0], Ferox: [1, 1], Mavortius: [2, 1], Ptolemaeus: [3, 0], Euxenius: [3, 1], Priscus: [2, 2], Verus: [5, 0],
  Atticus: [5, 1], 'L. Raecius Felix': [0, 1], Glaucus: [4, 1], Danaus: [3, 2], Lupus: [1, 2], Mansuetus: [6, 0], Masinissa: [4, 2], Urbicus: [2, 3], Dexiphanes: [3, 3], Triumphus: [5, 2],
  'Marcus Attilius': [4, 3], 'Publius Ostorius': [3, 4], Petraites: [0, 2], Columbus: [6, 1], Spiculus: [5, 3], Carpophorus: [1, 3], Asteropaeus: [7, 1], Hermes: [0, 0], Pacideianus: [1, 4], Crixus: [2, 0], Flamma: [3, 2], Commodus: [5, 0], Bato: [6, 0], Spartacus: [1, 1] };
const sum = s => { let h = 7; for (const c of s || '') h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// [which man, his pitch, the take of his battle cry if he has one]
export function voiceOf(o) {
  const L = o.look || {}, m = L.mass ?? .5, a = L.age ?? .2, own = OWN[o.name], n = MEN[o.key || o.name]?.v, h = sum(o.name), B = m > .72 ? [2, 5, 1] : a > .42 ? [3, 1, 6] : m < .5 ? [4, 0, 7] : [0, 1, 5, 7, 6];
  const v = typeof L.voice === 'number' ? clamp(Math.round(L.voice), 0, 7) : own ? own[0] : n === undefined ? B[h % B.length] : [[0, 7], [4, 1], [2, 5], [3, 6], [3, 5]][n][h % 2];
  return [v, 1.012 - m * .03 + ((h >> 4) % 5 - 2) * .006, typeof L.voice === 'number' ? undefined : own?.[1]];
}
// how high each weapon sings through the air
const PITCH = { Gladius: 1, Sica: 1.07, 'Curved sword': .9, Pugio: 1.22, Hasta: .92, Trident: .8, 'Scissor blade': 1.13, Rudis: .94 };
export const pitchOf = sp => PITCH[sp?.name] || 1;
// what it sounds like when this weapon finds a man. src: the part that struck him
export function woundOf(g, src, opt, bare, head, mail) {
  if (opt.blunt || src === 'shield' || src === 'foot' || src === 'head' || src?.startsWith?.('fist')) return 'bash'; if (!bare) return head ? 'helm' : mail ? 'mail' : 'clang';
  const w = (src === 'l' && g.offSpec || g.weaponSpec)?.name; if (w === 'Hasta') return opt.thrust ? 'spear' : 'slash'; if (w === 'Trident') return opt.thrust ? 'prongs' : 'chop'; if (w === 'Scissor blade') return 'hook'; if (w === 'Pugio') return opt.heavy ? 'stab' : 'nick';
  return opt.thrust ? 'stab' : opt.heavy || w === 'Curved sword' ? 'chop' : 'slash';
}
// and when a guard stops it
export const guardOf = (me, from) => { const s = me.gear.shieldSpec?.name; return !me.gear.shield ? 'clash' : s === 'Round bronze shield' ? 'boss' : /Hasta|Trident/.test(from.gear.weaponSpec?.name) ? 'tap' : 'block'; };
