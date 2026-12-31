// Every combo in the game: eight for each class, and a list of his own for every man you meet.
import { CLASSES } from './data.js';
import { MOVES } from './moves.js';
import { idOf } from './fighters.js';
import { CHAINS, DOORS, SIGS } from './chains.js';
// J quick, K heavy, I class skill, D dodge, R at a run, P just after a parry, G just after a blow taken on the guard, '.' a short wait, '!' the key before it goes in just as the blow before lands
// what the last blow does to him, in words
export const FX = { cut: 'He goes on bleeding.', wind: 'It knocks the breath out of him: he is slow and tired for a while.', turn: 'It spins him round, wide open for whatever comes next.', guard: 'No guard stops it.', push: 'It sends him flying. Mind what is behind him.', down: 'It puts him on his back.', up: 'It throws him off his feet, high.', rip: 'It tears the shield off his arm. If he has none, it cuts deep.', net: 'The net goes over him.', hard: 'It hits harder than either hand alone.' };
const L = (cls, s) => s.trim().split('\n').map((r, i) => { const [n, p, m, fx, d] = r.trim().split('|'); return { id: cls + i, o: i, n, p: p.split(' ').join('').replace(/!/g, ''), show: p.split(' '), beat: p.trim().endsWith('!'), m: m.replace('*', cls), fx, d, lv: i < 4 ? 0 : i < 6 ? 1 : 2 }; });
const ALL = {
  murmillo: L('murmillo', `
    Shield and steel|J J K|bashStab|hard|The shield knocks his arm away and the sword goes in behind it.
    Boot and blade|J K J|c2_*|cut|Your heel drives him back. You go after him.
    Turning shield|D K|slip_*|push|You spin out of the dodge and swat him across the sand.
    Flying shield|R K|run_*|down|You leave the ground and land on him shield first.
    Slam the gate|J J I|c5_*|guard|Shield, and shield again before he has his feet.
    Answer in iron|P J K|c6_*|up|You catch his blow and give it back under his chin.
    Rim and blade|J J J ! J !|flo_*|push|The rim under his jaw, then the sword on his head.
    The falling gate|J J K K !|c8_*|down|He is still reeling when you come down on him from above.`),
  thraex: L('thraex', `
    Hamstring|J J K|hamstring|cut|One low, behind the knee. One high, while he looks down.
    Round the shield|J K J|c2_*|cut|The kick moves the shield and the hook goes round it.
    Heel cutter|D K|slip_*|cut|You drop low and open the back of his leg.
    Knee and blade|R K|run_*|push|A flying knee, with the sword right behind it.
    Over his shoulder|J J D K|c5_*|turn|He swings at where you were. You are beside him.
    The reaping|K J K|c6_*|cut|Down, across, and down again like a man in a field.
    The hooking wheel|J J J ! J !|flo_*|cut|A full turn that hooks round his guard twice.
    The dog star|J J J ! . K|c8_*|down|Three cuts, a held breath, and you fall out of the sun.`),
  hoplomachus: L('hoplomachus', `
    Crack and run through|J J K|crackRun|push|The shaft across his ribs, then the point.
    Butt to the chin|J K J|c2_*|wind|Turn the spear round. The other end hurts too.
    Butt and point|D K|slip_*|push|The back end of the spear, then the front.
    The lance|R K|run_*|push|You run him down behind the point.
    Not one step closer|D J K|c5_*|push|Two thrusts that put him back where he belongs.
    Shield and shaft|J J I|c6_*|turn|The shield hides the spear. He finds it with his thigh.
    Needlework|J J J ! J !|flo_*|wind|High, low, high: three thrusts before he can move his shield.
    Lifted off the sand|J . J . K|c8_*|up|Slow, slower, and then the whole of your back behind it.`),
  secutor: L('secutor', `
    Helmet and gut|J J K|buttGut|hard|The smooth helmet in his face, the sword under his ribs.
    Brow to brow|J K J|c2_*|wind|You kick him off, then meet him with your head.
    Inside his guard|D K|slip_*|cut|Your shoulder moves his shield and the sword goes in under it.
    The tackle|R K|run_*|down|Head down, shield first. He goes over backwards.
    Twice with the helmet|J J I|c5_*|turn|Once to stop him. Once to turn him round.
    Run to ground|R J K|c6_*|down|A lunge, the helmet, the shield. He has nowhere left to run.
    Three knocks|J J J ! J !|flo_*|cut|Shield, helmet, sword, with nothing in between.
    Never let go|J J K K !|c8_*|cut|Four short stabs from so close that he cannot lift his arm.`),
  retiarius: L('retiarius', `
    Hook and stab|J J K|hookStab|hard|You pull his front leg away and stab where he falls.
    Butt and prongs|J K J|c2_*|wind|The wooden end of the trident, straight across his belly.
    Heel hook|D K|slip_*|down|A low sweep that takes his feet away.
    The vault|R K|run_*|down|You plant the trident and go over it, feet first.
    Cast on the third beat|J J I|c5_*|net|He guards against the trident. He should have watched the other hand.
    The undertow|D J K|c6_*|turn|Forward, and then his legs go sideways.
    Whirling trident|J J J ! J !|flo_*|push|The shaft goes round once, then the points go in.
    Out of the water|J J . K|c8_*|up|Wait until he thinks it is over, then lift.`),
  dimachaerus: L('dimachaerus', `
    Scissor cut|J J K|crossCut|cut|Both blades close on him, and open again.
    Cross step|J K J|c2_*|cut|Kick, step, and both swords cross where he stands.
    The spiral|D K|slip_*|cut|Two full turns straight out of the dodge.
    Falling blades|R K|run_*|down|Both swords come down with you behind them.
    Both sides of him|J J D J|c6_*|turn|Round him on one side and out on the other.
    The windmill|J J J ! J !|c5_*|push|Two blades going round, and then both of them stop in him.
    Scissors and wheel|J J J ! J ! J !|flo_*|push|Both blades cross, spin, and fall.
    The five gates|J K J K !|c8_*|down|Right, left, and then the sky.`),
  provocator: L('provocator', `
    Shield and turn|J J K|turnStrike|push|The shield stops him. You turn all the way round behind it.
    The drill|J K J|c2_*|wind|Boot, boss, point. They teach it in every fort on the Rhine.
    Turn the tables|D K|slip_*|turn|You spin round the blow and cut him from the side.
    Rising ram|R K|run_*|down|The shield comes up from the sand and lifts him off it.
    Hold, step, strike|G J K|c6_*|push|You take his blow, and he takes your next two.
    Paid twice|P J J K|c5_*|down|He gave you one opening. You use it three times.
    Rim, boss, point|J J J ! J !|flo_*|wind|Two blows of the shield and a thrust over the top.
    The long count|J J . K|c8_*|up|One. Two. Wait for his guard to drop. Now.`),
  scissor: L('scissor', `
    Stab and rip|J J K|gutRip|cut|In with the sword, out with the hook.
    Under the knee|J K J|c2_*|cut|The kick lifts his shield and the hook goes under it.
    The rip|D K|slip_*|cut|The hook goes in and comes back out.
    The reaper|R K|run_*|down|You slide in low and the hook takes his ankle.
    Reeled in|J J I|c5_*|turn|You hook him, pull, and let him run onto the point.
    Carved|K J K|c6_*|cut|Sword, hook, sword. He will need a great deal of thread.
    Threshing|J J J ! J !|flo_*|cut|Hook, sword, hook, sword.
    Takes the shield|J J K K !|c8_*|rip|The hook closes on the rim and does not come back empty.`),
};
// what a man without a list of his own borrows from his class
export const lentTo = cls => (ALL[cls] || []).filter(c => /^[JK]/.test(c.p) && !/[DI]/.test(c.p)).slice(0, 4);
// yours: four long chains, one from each set of three, three answers, and the short ones that never change. A short one whose keys now lead into an answer makes way for it
export const COMBOS = {}, SHORT = {}; for (const k in ALL) { SHORT[k] = [2, 3, 4, 5, 7].map(i => ALL[k][i]).filter(c => !/^[PDR]JK$/.test(c.p)); COMBOS[k] = [...CHAINS[k].map(g => g[0]), ...DOORS[k], ...SHORT[k]]; }
export { CHAINS, DOORS };
let picks = () => null; export const choose = f => { picks = f; };
export const pickOf = cls => { const p = picks(cls); return [0, 1, 2, 3].map(i => Math.min(2, Math.max(0, Math.floor(+p?.[i] || 0)))); };
export const equipped = cls => { const p = pickOf(cls); return CHAINS[cls] ? CHAINS[cls].map((g, i) => g[p[i]]) : []; };
export const strings = cls => [...equipped(cls), ...(DOORS[cls] || [])];
export const listOf = cls => [...strings(cls), ...(SHORT[cls] || [])];
export const combo = m => { for (const k in COMBOS) { const c = COMBOS[k].find(x => x.m === m); if (c) return c; } return null; };
// what he has just done, written as keys. Finds the longest combo that these keys finish.
export function match(cls, seq, beat, from) {
  if (!from?.p) from = null;
  let best = null; for (const c of SHORT[cls] || []) { if (c.beat && !beat) continue; if (from ? !(c.p.length > from.p.length && c.p.startsWith(from.p) && seq === c.p) : !seq.endsWith(c.p)) continue; if (c.p[0] === 'R' && seq !== c.p) continue; if (!best || c.p.length > best.p.length) best = c; } return best;
}
// ---- the other men. name | how it starts, in the letters of fighters.js | the blow it ends in
const M = s => s.trim().split('\n').map((r, i) => { const [n, s, m] = r.trim().split('|'); return { i, n, s, m }; });
export const THEIRS = {
  // Capua
  Sabinus: M(`The second exercise|LL|turnStrike
    The third exercise|L.L|c2_provocator`),
  Philoktetes: M(`Hop and hook|LB|c2_thraex
    Lemnos|JL|hamstring`),
  Atticus: M(`Last orders|LL|b_still
    Roll out the barrel|JL|c6_secutor
    On the house|LH|b_brow
    Round for everyone|HL|turnStrike`),
  Oceanus: M(`The undertow|LL|c6_secutor
    High water|LH|b_wave
    Ebb|LLB|bashStab
    The ninth wave|LLL|b_wall
    Drowned men|hL|c6_murmillo`),
  // Pompeii
  Crescens: M(`For the girl in blue|LL|c2_retiarius
    Lord of the dolls|LRL|hookStab
    Good night|L.L|c5_retiarius`),
  Hilarus: M(`An old one|L.L|bashStab
    An older one|FL|c5_murmillo`),
  'L. Raecius Felix': M(`Free man's choice|LLL|c5_murmillo
    Pays his own way|LH|bashStab
    Nobody's property|LL|b_five
    Two names and a sword|JL|c2_murmillo`),
  Celadus: M(`Sigh of the girls|LL|flo_thraex
    Look at me|LRL|b_sun
    Did you all see that|LL.L|c2_thraex
    From my good side|RL|b_rake
    Curtain|JLL|c8_thraex`),
  // Verona
  Pardus: M(`From the branch|JL|c5_secutor
    Teeth|LL|c8_secutor`),
  Aiax: M(`The big one|L|c8_hoplomachus
    The other big one|L.|b_tower`),
  Glaucus: M(`Count to seven|LLLL|c5_dimachaerus
    Count to eight|LLL|b_blur
    Lost count|LL.L|crossCut
    Off the beat|L.L|c6_dimachaerus`),
  Invictus: M(`Never beaten|LL|hookStab
    Stay there|LB|c2_retiarius
    The slow tide|L.L|c8_retiarius
    Come in|LBL|b_goad
    Closed door|HL|c6_retiarius`),
  // Lugdunum
  Vercatus: M(`Lift the latch|SL|bashStab
    Kick the door|LS|c2_murmillo`),
  Tigris: M(`Stripes|LLL|hamstring
    Out of the reeds|JL|b_rake`),
  Danaus: M(`Your own medicine|LL|turnStrike
    What you did|L|c6_provocator
    What you will do|LL.|c8_provocator
    The other you|HL|c2_provocator`),
  "Epona's Son": M(`Walk|L.L|crossCut
    Trot|LLL|c5_dimachaerus
    Canter|JL|c6_dimachaerus
    Gallop|LL|b_gallop
    Over the fence|JRL|run_dimachaerus`),
  // Londinium
  Cunobarrus: M(`Marsh handshake|LS|c5_scissor
    Dog's grip|LL|gutRip`),
  Verica: M(`Causeway|LLB|crackRun
    Palisade|L.L|c5_hoplomachus`),
  Lupus: M(`On your heels|LL|c6_secutor
    The pack|LLL|c5_secutor
    Hamstrung|JL|c2_secutor
    Long winter|LSL|buttGut`),
  Mordax: M(`First bite|LS|c5_scissor
    Second bite|LL|b_gut
    To the bone|LSL|c6_scissor
    What the river keeps|L.L|c8_scissor
    Swallowed|HL|run_scissor`),
  // Emerita
  Cassius: M(`By the numbers|LC|c2_provocator
    Tortoise|SL|c6_provocator`),
  Baeticus: M(`Horns down|JL|c6_murmillo
    The gate opens|LH|b_wave`),
  Mansuetus: M(`Tame|LL|c8_provocator
    House-trained|LS|turnStrike
    Off the leash|LLL|c6_secutor
    Sit|L.L|b_brow`),
  Ferox: M(`Mauled|LL|b_rake
    The throat|JL|c8_thraex
    The belly|LLL|hamstring
    Play with it|LRL|c5_thraex
    Leave nothing|JLL|b_sun`),
  // Leptis
  Barcas: M(`Net day|LL|c5_retiarius
    Gutting knife|LSL|c2_retiarius`),
  Garamas: M(`Sand devil|LRL|c6_hoplomachus
    Mirage|RL|crackRun`),
  Masinissa: M(`Loose rein|LL.L|c6_dimachaerus
    Dust in your eyes|L..L|crossCut
    Numidian rain|LL.|b_blur
    Riderless|L.LL|c8_dimachaerus`),
  Mavortius: M(`The wall walks|LL|b_wall
    The wall falls|LH|b_wave
    Stone by stone|SL|c8_secutor
    No way round|LC|buttGut
    Gate shut|HL|c5_secutor`),
  // Alexandria
  Serapion: M(`Open wide|SL|gutRip
    The surgeon's cut|LS|c6_scissor
    Keeps the shield|HL|c8_scissor`),
  Ammonius: M(`Half a truth|FL|hamstring
    The whole truth|FL|c6_thraex`),
  Urbicus: M(`No rest|LLL|buttGut
    None at all|LL|c8_secutor
    Rent day|JL|c5_secutor
    Fourth floor, no stairs|LLS|c6_secutor`),
  Ptolemaeus: M(`First light|LL|c6_hoplomachus
    Second light|L.L|c8_hoplomachus
    The long beam|LLB|c5_hoplomachus
    Wrecked on the rocks|LH|b_lance
    The lamp goes out|LL.|b_tower`),
  // Ephesus
  Palumbus: M(`Feathers|LBR|c2_retiarius
    Broken wing|RL|slip_retiarius
    Home to roost|LL|flo_retiarius`),
  Nikostratos: M(`Clean hands|LL|flo_provocator
    Second opinion|SL|c2_provocator`),
  Dexiphanes: M(`Not that one|F|b_still
    This one|Lh|bashStab
    Neither|LLF|c8_murmillo
    The one behind it|LL.|c5_murmillo`),
  Euxenius: M(`Lesson one|LL|crossCut
    Lesson four|L.L|c5_dimachaerus
    Lesson nine|LLF|c6_dimachaerus
    The lesson nobody passes|LLL|b_blur
    End of term|RLL|c8_dimachaerus`),
  // Rome
  Carpus: M(`Fourth floor back|JLL|hamstring
    The alley|LSL|c5_thraex
    Under the stairs|LRL|b_rake`),
  Triumphus: M(`Win number eleven|LL|c5_secutor
    Win number twenty|LSL|buttGut
    Win number thirty-one|JLL|c6_secutor
    Win number forty|LLL|b_wall
    Win number forty-one|LL.|c8_secutor`),
  Priscus: M(`One year in the quarry|LL|bashStab
    Two years in the quarry|LLC|c5_murmillo
    The block comes loose|L.h|b_still
    Undercut|SL|c6_murmillo
    The whole cliff|LH|c8_murmillo`),
  Verus: M(`All of it|LL.L|crossCut
    All of it, faster|LLL|b_blur
    Left hand|LFL|c6_dimachaerus
    Right hand|RLL|c5_dimachaerus
    Both hands|JLL|c8_dimachaerus
    For Priscus|LL|b_gallop`),
  // the legends
  attilius: M(`First fight|LL|bashStab
    Laid down his arms|LRL|c5_murmillo
    Fourteen crowns|LLL|b_five
    Took his helmet off|JLL|c8_murmillo
    Nobody told him|LL.|c6_murmillo`),
  ostorius: M(`Fifty-one|L.L|turnStrike
    Fight number one|LL|c2_provocator
    Fight number thirty|CLL|c6_provocator
    Fight number fifty|LF|c8_provocator
    Not dead yet|SL|c5_murmillo`),
  petraites: M(`The cup in my friend's hand|LL|flo_murmillo
    Second verse|LLL|b_five
    Third verse|LRL|c2_murmillo
    All together now|LLL|b_wave
    One for the glassblower|JL|c5_murmillo`),
  columbus: M(`Wine and vinegar|LL|c2_murmillo
    The green cup|Lh|b_still
    No time|LLL|b_five
    Gaius sends his love|HL|b_wall
    Still standing|JL|c6_secutor`),
  spiculus: M(`Golden house|LLC|bashStab
    The emperor's friend|H.L|c5_murmillo
    Nobody came|LhL|b_still
    Two palaces|SLL|c6_murmillo
    Last man at the door|LL|b_wall`),
  carpophorus: M(`The bear|LL|c8_hoplomachus
    The leopard|JL|b_lance
    The lion|RLL|c6_hoplomachus
    Twenty in a day|LL.|b_tower
    The one from the north|LB|c5_hoplomachus`),
  asteropaeus: M(`One hundred and five|LH|buttGut
    One hundred and six|hL|c5_secutor
    One hundred and seven|LLH|c6_secutor
    One hundred and eight|LL|c8_secutor
    One hundred and nine|LLL|b_wall`),
  hermes: M(`Hermes, delight of his age|LL|crackRun
    Hermes, taught in every weapon|LB|c5_hoplomachus
    Hermes, terror of the school|RL|c6_hoplomachus
    Hermes, who needs no second|LF|c8_hoplomachus
    Hermes, three times unique|LL.|b_tower`),
  pacideianus: M(`I will take the first one|HL|buttGut
    And give you this|LH|c8_secutor
    I hate the man|hL|b_brow
    In the lungs|LL|c5_secutor
    No more waiting|GH|c6_secutor`),
  verus: M(`Titus at the rail|LL.L|crossCut
    If one of us falls|LFL|c6_dimachaerus
    One wooden sword each|LLL|b_blur
    Finger up, both of us|RLL|c5_dimachaerus
    Hours of this|JLL|c8_dimachaerus`),
  priscus: M(`Shield to shield|LL|bashStab
    Neither man gives|LLC|c5_murmillo
    The oath we swore|L.h|b_still
    One palm each|LH|c8_murmillo`),
  crixus: M(`Through the wall|LLL|b_wall
    Capua, before dawn|JLL|c8_murmillo
    Kitchen knives|HL|b_five
    Thirty thousand|LLL|b_wave
    Garganus|LL.|c6_murmillo`),
  flamma: M(`Thirty-four fights|LL|buttGut
    Refused the sword|SLL|c5_secutor
    Refused it again|JL|c6_secutor
    And again|LL.|c8_secutor
    And again, and again|LLh|b_wave`),
  commodus: M(`Hercules|LH|b_still
    Six hundred and twenty|LL|b_five
    Hold still|H.H|c5_secutor
    Ostrich|SL|c6_murmillo
    One million a day|LLT|b_brow`),
  bato: M(`Third fight today|LL|hamstring
    Buried with honour|LLL|c6_thraex
    The emperor would not hear|JLL|b_sun
    One more|HL|b_rake
    And then one more|LL.|c8_thraex`),
  spartacus: M(`Vesuvius|JL|b_sun
    Vine ropes|LRL|c5_thraex
    The killed horse|RLL|b_rake
    Straight at Crassus|LLL|c8_thraex
    From one knee|LL|hamstring
    Rain|LBL|b_five`),
};
for (const id in SIGS) THEIRS[id] = [...(THEIRS[id] || []), ...SIGS[id]].map((c, i) => ({ ...c, i }));
export const theirs = o => THEIRS[idOf(o)] || [];
const N = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const W2 = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const starts = s => { const say = [];
  for (let i = 0; i < s.length;) { const x = s[i]; let n = 1; while (s[i + n] === x) n++; i += n; say.push({ L: n > 1 ? `${N[n].toLowerCase()} quick cuts` : 'a quick cut', H: 'a heavy swing', h: 'a heavy swing held back', S: 'a shove', J: 'a leap', R: 'a step to your side', B: 'a step back', C: 'he covers up', F: 'a swing he never finishes', T: 'a wave to the crowd', G: 'a grab', '.': 'a pause' }[x]); }
  return say.join(', ').replace(/^./, x => x.toUpperCase()); };
// how to see it coming and what to do about it, read off the combo itself so that it is always true
export function answer(c) {
  if (c.ms) return `${starts(c.s)}, then ${W2[c.ms.length]} blows of his own, each with its ring. ${c.tip}`;
  const s = c.s, last = MOVES[c.m].hit, red = !!MOVES[c.m].red, net = !last.length, more = last.length;
  const tell = starts(s);
  const end = net ? 'and then the net comes. Dodge it.' : red ? `and the last blow is red. Dodge ${more > 1 ? 'before it lands' : 'it'}.` : more > 2 ? `then ${N[Math.min(6, more)].toLowerCase()} blows in a row. Hold your guard to the end, then hit back.` : more > 1 ? 'then two blows, the second one heavy. Guard both, or dodge out between them.' : 'then one heavy blow. Parry it, or guard and hit back.';
  return `${tell}, ${end}`;
}
// can this man do this at all? No shield blow without a shield, no left-hand cut with an empty left hand
export const fitsAll = (cls, c) => (c.ms || [c.m]).every(m => fits(cls, m));
export const fits = (cls, m) => { const c = CLASSES[cls]; return !!MOVES[m] && !MOVES[m].hit.some(h => (h[2] === 'shield' && !c.shield) || (h[2] === 'l' && !c.off)) && !(m.endsWith('_retiarius') && !c.net && m === 'c5_retiarius'); };
