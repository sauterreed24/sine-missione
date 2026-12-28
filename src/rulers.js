// Who really sat in the box. Each city's games in this story are given by the man who governed it, or paid for its shows, in AD 79 and 80.
// n: name on screen, full: the whole of it, t: office, who: what is known, sure: how firmly he can be placed here, love/hate: what moves him, gift: what he sends down.
const F = (o) => ({ sex: 'm', eyeCol: '#4a3018', beard: 'none', ancestry: [1, 0, 0], tattoo: 0, oil: 0, scars: [], muscle: .4, height: .5, ...o });
export const RULERS = {
  capua: { n: 'Vespasian', full: 'Emperor Vespasian', t: 'Emperor of Rome', imp: 1, leg: 'IMP CAES VESPASIANVS AVG',
    who: 'A tax collector\'s son who once traded in mules, then took the throne by war in AD 69 and began the Colosseum. He is 69, in Campania for his health, and has three months to live.', sure: 'He really was in Campania that spring, where he fell ill (Suetonius). That he watched games at Capua is our invention.',
    love: ['heavy', 'broken'], likes: 'heavy, honest blows', hate: 'taunt', hates: 'showing off', spare: ['He counts the cost of a trained man. Let him live', 'mitte'], kill: 'The old soldier does not blink', cloth: ['#5e1f49', '#c79a3a'],
    look: F({ skin: '#c08a66', hairCol: '#b9b2a6', hair: 'bald', mass: .92, age: 1, face: { headSq: .9, headW: .5, jawW: .7, jawB: .5, neckW: .9, brow: .5, browD: .4, noseV: .5, noseHump: .5, mouthW: .4, lips: -.7, cheekV: -.3, chinP: .5 } }) },
  pompeii: { n: 'Nigidius Maius', full: 'Gnaeus Alleius Nigidius Maius', t: 'Priest of the emperor, giver of games', leg: 'CN ALLEIVS NIGIDIVS MAIVS',
    who: 'An adopted son who grew into the great showman of Pompeii. Painted walls call him first among the givers of games.', sure: 'Real, and named on Pompeii\'s own walls. Italy had no governors, so the town\'s great men paid for the games.',
    love: ['taunt', 'skill'], likes: 'a showman: taunts and skills', hate: 'dull', hates: 'standing about', spare: ['He knows what a good fighter costs. Let him live', 'mitte'], kill: 'He gives the crowd its money\'s worth', cloth: ['#efe6d0', '#8e2a3c'],
    look: F({ skin: '#b98058', hairCol: '#6d655a', hair: 'curled', mass: .85, age: .7, face: { headW: .3, cheek: .4, noseW: .3, noseV: .3, lips: .3, jawW: .2, chinH: -.2, mouthW: .3 } }) },
  verona: { n: 'Domitian', full: 'Caesar Domitian', t: 'The new emperor\'s brother', imp: 1, leg: 'CAESAR DOMITIANVS',
    who: 'He is 27. His father Vespasian died in June, his brother Titus has the throne, and he has very little to do. Later he will be emperor, and feared.', sure: 'Real. He backed murmillones, and once had a man thrown to the dogs for favouring a Thracian (Suetonius). His visit to Verona is invented; no local giver of games is known by name.',
    love: ['hits', 'counter'], likes: 'cruelty: long combos and counters', hate: 'missed', hates: 'swinging at air', fav: 'murmillo', spite: 'thraex', spare: ['He looks bored. Let him live', 'mitte'], kill: 'Domitian smiles for the first time today', cloth: ['#7a2f52', '#c79a3a'],
    look: F({ skin: '#cf9d7e', hairCol: '#4a2a16', hair: 'caesar', mass: .62, age: .2, height: .62, face: { headW: -.1, eyeS: .6, lips: .3, mouthW: -.2, chinP: -.4, noseHump: .3, noseV: .3, cheek: .2, jawW: -.2 } }) },
  lugdunum: { n: 'Tettienus Serenus', full: 'Titus Tettienus Serenus', t: 'Governor of Gallia Lugdunensis', leg: 'T TETTIENVS SERENVS',
    who: 'The emperor\'s legate for the middle of Gaul, a third of the country, from AD 78 to 80.', sure: 'Real, and in office that August. Nothing is recorded of his character, so his tastes are ours.',
    love: ['parry', 'wall'], likes: 'parries, and men thrown about', hate: 'missed', hates: 'swinging at air', spare: ['Sixty tribes are watching. Let him live', 'mitte'], kill: 'He gives the Gauls their blood', cloth: ['#efe6d0', '#7a1f4c'],
    look: F({ skin: '#c3926e', hairCol: '#4a3524', hair: 'cropped', mass: .5, age: .55, face: { headW: -.4, noseL: .5, noseHump: .6, noseV: .4, jawW: -.3, cheek: -.4, chinH: .4 } }) },
  londinium: { n: 'Agricola', full: 'Gnaeus Julius Agricola', t: 'Governor of Britain', leg: 'CN IVLIVS AGRICOLA', mil: 1,
    who: 'Conqueror of Wales and the North, busy marching on Caledonia. His son-in-law, the historian Tacitus, wrote his life.', sure: 'Real. He governed Britain from AD 77 or 78 to 84. September should find him with the army; we have given him a day off.',
    love: ['parry', 'safe'], likes: 'discipline: parries, and not getting hit', hate: 'taunt', hates: 'showing off', spare: ['A brave man is worth more alive. Let him live', 'mitte'], kill: 'The general nods once', cloth: ['#8e1f16', '#c79a3a'],
    look: F({ skin: '#c08a62', hairCol: '#5a4632', hair: 'cropped', mass: .5, muscle: .7, age: .45, face: { jawW: .4, chinH: .3, chinP: .4, brow: .3, cheek: -.2, noseV: .3 } }) },
  emerita: { n: 'Catellius Celer', full: 'Gaius Catellius Celer', t: 'Governor of Lusitania', leg: 'C CATELLIVS CELER',
    who: 'He governed what is now Portugal and western Spain in the later 70s, and rose to the consulship.', sure: 'Real, but his term may have ended a year or two before. He is the last governor whose name we know; who sat here in November 79 is lost.',
    love: ['heavy', 'ground'], likes: 'clean, soldierly kills', hate: 'dull', hates: 'standing about', spare: ['The veterans want him spared. Let him live', 'mitte'], kill: 'The veterans approve of the thrust', cloth: ['#efe6d0', '#6a1f3c'],
    look: F({ skin: '#b07c56', hairCol: '#2b2018', hair: 'caesar', beard: 'none', mass: .68, age: .5, face: { headSq: .5, noseW: .4, browD: .5, brow: .4, jawB: .4, mouthW: .3 } }) },
  leptis: { n: 'Pinarius Cicatricula', full: 'Gnaeus Pinarius Aemilius Cicatricula', t: 'The emperor\'s man in Africa', leg: 'CN PINARIVS CICATRICVLA',
    who: 'Sent out by the emperor to order the affairs of Africa. His last name means the little scar.', sure: 'Real, and in Africa in AD 79 or 80 by an inscription. Whether he was governor or a special envoy is still argued.',
    love: ['blood', 'hits'], likes: 'blood and long combos', hate: 'hurt', hates: 'watching you get hit', spare: ['He has seen enough scars. Let him live', 'mitte'], kill: 'He touches the scar on his cheek', cloth: ['#efe6d0', '#8e2a1c'],
    look: F({ skin: '#a87048', hairCol: '#241a12', hair: 'cropped', mass: .45, age: .5, scars: [[.045, .70, .10, .3, 1, .1, .03, .004]], face: { headW: -.3, cheek: -.5, jawW: .1, noseHump: .5, browD: .6, eyeS: -.3 } }) },
  alexandria: { n: 'Tettius Priscus', full: 'Gaius Tettius Cassianus Priscus', t: 'Prefect of Egypt', leg: 'C TETTIVS CASSIANVS PRISCVS',
    who: 'He ran the night watch of Rome, then its grain supply, and now Egypt, which feeds it. The post was the greatest a man below the Senate could hold.', sure: 'Real. He was prefect of Egypt from AD 80 to 82; the month he arrived is not known.',
    love: ['dodge', 'counter'], likes: 'quick feet: clean dodges and counters', hate: 'hurt', hates: 'watching you get hit', spare: ['He runs the arithmetic. Let him live', 'mitte'], kill: 'He signs it like a grain receipt', cloth: ['#efe6d0', '#4a2f6a'],
    look: F({ skin: '#b98058', hairCol: '#8a8276', hair: 'cropped', mass: .7, age: .75, face: { headW: .2, noseL: .4, cheekV: -.3, mouthW: -.3, lips: -.5, chinH: .2, neckW: .3 } }) },
  ephesus: { n: 'Trajan the Elder', full: 'Marcus Ulpius Traianus', t: 'Governor of Asia', leg: 'M VLPIVS TRAIANVS',
    who: 'He led the Tenth Legion in the Jewish War under Vespasian. His son, a young officer of about 26, will one day be the emperor Trajan.', sure: 'Real, and proconsul of Asia in AD 79 and 80. His head later appeared on his son\'s coins.',
    love: ['wall', 'heavy'], likes: 'force: heavy blows, and men thrown about', hate: 'dull', hates: 'standing about', spare: ['The old legate has buried enough men. Let him live', 'mitte'], kill: 'He has given this order before', cloth: ['#efe6d0', '#7a1f4c'],
    look: F({ skin: '#bb8560', hairCol: '#a8a094', hair: 'caesar', mass: .55, muscle: .6, age: .8, face: { headW: -.2, brow: .5, browD: .3, noseV: .5, noseL: .3, jawW: .3, chinP: .5, lips: -.4 } }) },
  roma: { n: 'Titus', full: 'Emperor Titus', t: 'Emperor of Rome', imp: 1, leg: 'IMP TITVS CAES VESPASIAN AVG', beside: 'verona',
    who: 'He took Jerusalem, buried his father, sent help to Vesuvius, and is opening the Colosseum with a hundred days of games. His brother Domitian sits beside him.', sure: 'Real, and really there. He openly cheered for Thracians, and set two men free after one bout (Suetonius, Martial). The famous sign with the thumb is not described clearly by anyone.',
    love: ['parry', 'sig'], likes: 'greatness: parries and finishers', hate: 'dull', hates: 'standing about', fav: 'thraex', spare: ['Titus will not lose a day. Let him live', 'mitte'], kill: 'Titus turns to the crowd, and gives them their way', cloth: ['#6a1f58', '#e0b04a'],
    look: F({ skin: '#c89472', hairCol: '#3a2415', hair: 'curled', mass: .82, age: .35, face: { headW: .5, headSq: .3, cheek: .5, jawW: .4, neckW: .6, noseV: .2, lips: .1, chinP: .3, mouthW: -.1 } }) },
};
export const rulerOf = c => RULERS[c.id || c];
// Orders he may call down in the middle of a fight. What he likes comes up more often.
export const ORDERS = {
  parry: 'Parry him', heavy: 'Hit him with a heavy attack', broken: 'Break his guard', hits: 'Land 4 hits without being hit', skill: 'Use your skill on him', counter: 'Land a counter hit', dodge: 'Dodge at the last moment', wall: 'Throw him into something', taunt: 'Taunt him', safe: 'Do not get hit', blood: 'Draw blood', ground: 'Strike him while he is down', sig: 'Land a finisher', leap: 'Leap in from a distance', throw: 'Grab and throw him' };
