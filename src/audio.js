// Real recordings, a recorded score and the mix. tools/audio says how the files were made; CREDITS.md says who recorded them.
import { clamp, rand, lerp } from './util.js';
import { SHEETS, BEDS } from './sounds.js';
export const vol = { master: .8, sfx: 1, crowd: .8, music: .6 };
const DIR = new URL('../assets/audio/', import.meta.url).href;
// the score: how long each loop is, its layers from calm to furious, and its beats a minute
const LOOPS = { harena: [54.85714, 3, 140], ferrum: [51.89189, 3, 148], imperator: [46.70270, 3, 185], bestiae: [46.15385, 3, 156], sine: [88.42106, 1], pompeii: [39.45205, 3, 146], verona: [42.98507, 3, 134], lugdunum: [36.92308, 3, 156], emerita: [40.75472, 3, 212], leptis: [41.73913, 3, 138], alexandria: [37.89474, 3, 152], ephesus: [38.40000, 3, 150], oceanus: [50.52632, 3, 152], murus: [31.47541, 3, 122], celadus: [27.82609, 3, 138], invictus: [41.86047, 3, 172], epona: [30.31579, 3, 190], mordax: [27.69231, 3, 104], ferox: [37.89474, 3, 152], mavortius: [33.10345, 3, 116], ptolemaeus: [27.42857, 3, 140], euxenius: [44.80000, 3, 150], priscus: [30.00000, 3, 128], verus: [35.12195, 3, 164], spartacus: [40, 3, 144], commodus: [29.09091, 3, 132], crixus: [24.30380, 3, 158], flamma: [31.47541, 3, 122], nemesis: [28.65672, 3, 134], rivalis: [27.04225, 3, 142], audax: [22.85714, 3, 168], minae: [26.66667, 1], caligo: [43.63636, 1, 66], ludus: [65.45454, 1], via: [48, 1], judicium: [24, 1] }, OWN = /^(harena|ferrum|imperator|bestiae)$/, BOSS = /^(oceanus|murus|celadus|invictus|epona|mordax|ferox|mavortius|ptolemaeus|euxenius|priscus|verus|spartacus|commodus|crixus|flamma|nemesis|rivalis|audax)$/;
// single pieces: how long the music waits for them, and how loud
const STINGS = { pompa: [7.2, 1], signum: [1.7, .9], victoria: [11.5, 1], clades: [14, 1], mors: [2.6, 1], libertas: [50, 1], surgit: [2.8, 1], ictus0: [0, .8], ictus1: [0, .85], ictus2: [0, .95] }, KEY = { rivalis: 2, audax: 3, ferrum: -2, bestiae: 2, pompeii: -2, verona: 5, lugdunum: 3, emerita: -5, alexandria: 5, ephesus: -3, celadus: -5, invictus: 2, mordax: -2, ferox: 2, mavortius: -2, euxenius: 5, commodus: -2, crixus: 2, flamma: 5, nemesis: -2 };
const LV = { chop: .82, spear: .78, prongs: .8, hook: .72, nick: .6, helm: .62, mail: .62, boss: .75, tap: .72, hah: .36, strain: .5, wind: .52, cry: .68, pant: .34, laugh: .55, crack: .5, ring: .3, splat: .6, growl: .55, growlB: .6, roarL: .95, roarB: 1, yelp: .55, boom: .75, heart: .8, crunch: .55, scrape: .3, step: .2, swing: .3, thrust: .28, whoosh: .34, clash: .72, block: .8, parry: .85, clang: .6, slash: .72, gurgle: .5, stab: .75, bash: .8, thud: .75, wood: .55, drop: .4, grunt: .45, hurt: .55, yell: .55, roar: .6, die: .75, vow: .7, net: .4, netHit: .5, guard: .32, break: .8, gate: .7, coin: .35, ui: .3, paper: .35, hammer: .45, drum: .85, draw: .35, cheer: .7, ooh: .6, boo: .6, iugula: .7, mitte: .7, chant: .6, stomp: .6 };
const VOICE = /^(grunt|hurt|yell|roar|cry|die|vow|hah|strain|wind|pant|laugh|growl|yelp)/, WEIGHT = { chop: .4, helm: .35, boss: .35, prongs: .35, spear: .3, clash: .3, parry: .45, block: .3, clang: .3, bash: .45, boom: .55, break: .6, crunch: .3, roarL: .5, roarB: .55 };
let C = null, master, sfxG, crowdG, crowdW, stG, musG, musF, duck, side, verb; const raw = {}, buf = {}, at = {}, last = {}, live = [], order = {};
// bytes can be fetched before the first key press; the browser only lets them be decoded and played after it
const bytes = n => raw[n] ||= (async () => { for (let i = 0; ; i++) try { const r = await fetch(DIR + n + '.mp3'); if (!r.ok) throw new Error(n + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (i > 2) { delete raw[n]; throw e; } await new Promise(r => setTimeout(r, 600 * (i + 1))); } })();
const load = n => buf[n] ||= bytes(n).then(b => { delete raw[n]; return new Promise((y, x) => C.decodeAudioData(b.slice(0), y, x)?.catch?.(x)); }).then(b => { if (buf[n]) buf[n].b = b; return b; }).catch(e => { delete buf[n]; throw e; });
const files = n => LOOPS[n][1] > 1 ? ['a', 'b', 'c'].slice(0, LOOPS[n][1]).map(s => n + '-' + s) : [n]; const quiet = () => { };
const G = (v, ...to) => { const g = C.createGain(); g.gain.value = v; to.forEach(t => g.connect(t)); return g; }; const F = (type, hz, db = 0, q = .7) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.gain.value = db; b.Q.value = q; return b; };
const comp = (th, ratio, knee, a, r) => { const c = C.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.knee.value = knee; c.attack.value = a; c.release.value = r; return c; };
const to = (p, v, tau, t = C.currentTime) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
// the arena: first the slap off the near wall, then a long dark tail of stone and open sky
function arena(sec = 2.1) {
  const sr = C.sampleRate, n = Math.floor(sec * sr), b = C.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l1 = 0, l2 = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = Math.random() * 2 - 1; l1 += (x - l1) * .42; l2 += (x - l2) * .06; d[i] = ((x - l1) * Math.exp(-t * 7.5) * .35 + (l1 - l2) * Math.exp(-t * 3.6) + l2 * 1.5 * Math.exp(-t * 3)) * Math.min(1, t / .05) * .5; } for (const [t, a] of [[.017, .5], [.029, .4], [.041, .45], [.058, .3], [.083, .34], [.117, .22]]) d[Math.floor((t + c * .0037 + Math.random() * .002) * sr)] += a * (c ? -1 : 1); } return b;
}
const UP = 2 ** (1 / 12);
export const audio = {
  ok: false, title: true, crowdL: 0, inten: 0, key: 0, slow: 1, want: 'off', cur: null, holdT: 0, log: null,
  init() {
    if (C) { if (C.state !== 'running' && !document.hidden) C.resume?.().catch(quiet); this.fill(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { C = new AC({ latencyHint: 'interactive' }); } catch { return; }
    // everything meets in a slow, gentle glue, then a fast ceiling; the last curve only touches what still pokes through
    const clip = C.createWaveShaper(), cv = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .78 ? a : .78 + .19 * Math.tanh((a - .78) / .19)); } clip.curve = cv; clip.oversample = '2x';
    master = G(vol.master, C.destination); const sum = G(1); [sum, F('highpass', 30), comp(-14, 2, 10, .018, .22), G(.72), comp(-4, 20, 2, .0015, .09), G(.5), clip, master].reduce((a, b) => (a.connect(b), b));
    duck = G(1, sum); side = G(1, duck); 
    // the stands keep their voices and lose their hiss; the band gets the bite a small speaker needs
    const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)).connect(side); return n[0]; }; { const half = F('peaking', 1300, 2, .7), q = F('highshelf', 4200, -3); crowdG = G(vol.crowd, half); half.connect(q); q.connect(G(.28, sum)); q.connect(G(.27, side)); } musF = F('lowpass', 20000, 0, .5); musF.connect(chain(F('lowshelf', 105, -2.5), F('peaking', 1900, 2, .7), F('highshelf', 3200, 3.5))); musG = G(0, musF); sfxG = G(vol.sfx, sum); verb = C.createConvolver(); verb.normalize = true; verb.buffer = arena(); verb.connect(G(.9, sum)); crowdW = G(vol.crowd, verb); stG = G(vol.music, side); this.beds(); this.apply();
    this.fill();
  },
  // whatever is still missing: runs on every key press, so a dropped connection only costs a moment
  got: {}, grab(n, f) { if (this.got[n]) return; this.got[n] = 1; load(n).then(f).catch(() => { this.got[n] = 0; }); },
  fill() {
    this.grab('hits', b => { at.hits = this.tick0(b); this.ok = true; for (const n in STINGS) if (n !== 'libertas') this.grab(n, quiet); }); this.grab('crowd', b => { at.crowd = this.tick0(b); }); for (const n of ['men', 'men2']) this.grab(n, b => { at[n] = this.tick0(b); });
    for (const n in BEDS) this.grab(n, b => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + BEDS[n]; s.connect(this[n].g); s.start(0, .25 + Math.random() * BEDS[n]); });
  },
  warm(n) { bytes(n).catch(quiet); },
  // a click sits a tenth of a second into each sheet: where it lands says how far this browser's decoder moved everything
  tick0(b) { const d = b.getChannelData(0), n = Math.floor(b.sampleRate * .25); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > .3) return i / b.sampleRate - .1; return 0; },
  // a big blow: the stands and the band drop out for a heartbeat
  dip(k = 1) { if (!C) return; const t = C.currentTime, g = duck.gain; to(g, 1 - .6 * k, .012); g.setTargetAtTime(1, t + .09 + k * .16, .2); },
  hush(v) { if (!C) return; (v ? C.suspend() : C.resume())?.catch?.(quiet); },
  apply() { if (!C) return; const t = C.currentTime; master.gain.setTargetAtTime(vol.master, t, .05); sfxG.gain.setTargetAtTime(vol.sfx, t, .05); crowdG.gain.setTargetAtTime(vol.crowd, t, .05); crowdW.gain.setTargetAtTime(vol.crowd, t, .05); stG.gain.setTargetAtTime(vol.music, t, .05); this.musV(); },
  musV(tau = .15) { if (C) to(musG.gain, vol.music * 1.62 * (this.holdT > C.currentTime ? .35 : 1) * (this.low ? .4 : 1), tau); },
  beds() { const mk = (f, wet) => { const q = F('lowpass', f), g = G(0, q); q.connect(crowdG); if (wet) q.connect(G(wet, crowdW)); return { g, q }; }; this.murmur = mk(6000, .1); this.roarbed = mk(5000, .12); this.wind = mk(2400, 0); },
  // one take out of a sheet, never the same twice running
  play(sheet, n, v, pan, rate, bus, wet, lo, take) {
    const L = SHEETS[sheet][n], b = buf[sheet]?.b; if (!L || !b || C.state !== 'running') return; const t = C.currentTime, l = last[n] ||= { i: -1, j: -1, t: -9, v: 0 }; if (t - l.t < .022 && v <= l.v) return; let i; do i = Math.floor(Math.random() * L.length); while (L.length > 1 && i === l.i || L.length > 3 && i === l.j); l.j = l.i; l.i = i; l.t = t; l.v = v; // take: this one and no other; below nothing, how bad it is: the worse the wound, the longer the cry
    if (take >= 0) i = take % L.length; else if (take < 0 && L.length > 3) { const o = order[n] ||= L.map((x, k) => k).sort((x, y) => L[x][1] - L[y][1]), h = Math.ceil(L.length * .6), s = Math.round(-take * (L.length - h)); if (!o.slice(s, s + h).includes(i)) i = o[s + Math.floor(Math.random() * h)]; l.i = i; }
    while (live.length > 44) { const o = live.shift(); try { o.stop(); } catch { } }
    const [a, d] = L[i], s = C.createBufferSource(), g = G(v * rand(.86, 1.08)); s.buffer = b; s.playbackRate.value = rate; let o = g; s.connect(g); if (lo) { const q = F('lowpass', lo); o.connect(q); o = q; } if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); o.connect(p); o = p; } if (bus) o.connect(bus); if (wet) o.connect(G(wet, verb)); s.start(t, Math.max(0, a + (at[sheet] || 0)), d + .01); live.push(s); s.onended = () => { const k = live.indexOf(s); if (k >= 0) live.splice(k, 1); }; this.log?.push([t, n, v]); return s;
  },
  // vo: which man's throat. The first bank lives with the other sounds, the rest have a sheet of their own
  sfx(n, v = 1, pan = 0, rate = 1, vo = 0, take) { if (!C || !this.ok || v < .02) return; const k = v * (LV[n] ?? .5), sh = vo > 5 && n !== 'vow' ? 'men2' : 'men', own = vo && buf[sh]?.b && SHEETS[sh]?.[n + vo], w = WEIGHT[n], still = n === 'ui' || n === 'coin' || n === 'paper' || n === 'hammer'; this.play(own ? sh : 'hits', own ? n + vo : n, k, pan, rate * (own ? rand(.99, 1.01) : rand(.975, 1.025)) * (still ? 1 : this.slow), sfxG, still ? .03 : (VOICE.test(n) ? .3 : .2) * vol.sfx, 0, own || !vo ? take : undefined); if (w && v > .5) { const t = C.currentTime, g = side.gain; if (t > (this.sideT || 0)) { to(g, 1 - w * Math.min(1, v), .008); g.setTargetAtTime(1, t + .07, .13); this.sideT = t + .05; } } },
  crowd(n, v = 1) { if (!C) return; const t = C.currentTime; if (n === 'cheer' || n === 'ooh') { const d = t - (this.chT ?? -9); if (d < .9 && n === 'ooh') return; if (d < 1.4) v *= .55; this.chT = t; } this.play('crowd', n, v * (LV[n] ?? .7), 0, rand(.95, 1.05), crowdG, .1 * vol.crowd); },
  // ---- the score
  ready(n) { this.next = n; if (n) this.cue(n)?.catch(quiet); },
  cue(n) { if (!C || !LOOPS[n]) return; const keep = new Set([...files(n), ...(this.cur ? files(this.cur.n) : []), ...(this.next ? files(this.next) : [])]); for (const k of Object.keys(LOOPS).flatMap(files)) if (buf[k] && !keep.has(k)) delete buf[k]; return Promise.all(files(n).map(load)); },
  music(n) {
    if (n !== 'off' && !LOOPS[n]) n = 'ludus'; // a name nobody has written music for must never stop a scene
    if (this.want === n && (this.cur || this.wait || n === 'off')) return; this.want = n; if (this.cur && this.cur.n !== n) { const c = this.cur, t = C.currentTime; this.cur = null; const T = n === 'judicium' || n === 'off' ? .35 : .7; to(c.g.gain, 0, T); c.s.forEach(s => s.stop(t + T * 6)); } if (n === 'off' || this.cur) return;
    const k = this.wait = {}; this.cue(n).then(B => { if (this.wait !== k) return; this.wait = null; if (this.want !== n) return; const t = Math.max(C.currentTime + .06, this.stingT || 0), g = G(n === 'bestiae' ? .85 : n === 'caligo' ? .8 : 1, musG), c = this.cur = { n, g, t, s: [], l: [], pos: 0, pt: t, base: 2 ** ((n === 'minae' || n === 'caligo' ? (KEY[this.next] || 0) + this.shift(this.next) : this.shift(n)) / 12), rate: 1 }; c.rate = c.base * (this.fury && LOOPS[n][2] ? UP : 1); this.inten = Math.min(this.inten, .5); B.forEach((b, i) => { const s = C.createBufferSource(), l = G(this.layer(i, B.length), g); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + LOOPS[n][0]; s.connect(l); s.playbackRate.value = c.rate; s.start(t, .25); c.s.push(s); c.l.push(l); }); }).catch(() => { if (this.wait === k) { this.wait = null; this.want = 'off'; } });
  },
  shift(n) { return n === 'rivalis' || n === 'audax' ? this.key : 0; }, // a contender's own key
  // the last stand: a drum fill swallows the band, then everything comes back a semitone higher, faster and with the third layer open
  surge(quick) {
    if (!C || this.fury) return; const c = this.cur, L = quick ? 1.45 : 2.85; if (!c || !buf.surgit?.b || c.t > C.currentTime) { this.fury = 1; if (c) this.tempo(UP, C.currentTime + .05); return; } const t = C.currentTime, at = t + L; this.fury = .5; const s = C.createBufferSource(), g = G(0, stG), k = this.sgk = {}; s.buffer = buf.surgit.b; s.playbackRate.value = 1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.5, t + .12); s.connect(g); s.start(t, 2.85 - L); c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(.32, t, .15); c.g.gain.setTargetAtTime(1.06, at - .01, .012); this.tempo(UP, at); setTimeout(() => { if (this.sgk === k && this.fury === .5) this.fury = 1; }, L * 1000 - 40);
  },
  calm() { this.sgk = null; if (!this.fury) return; this.fury = 0; if (this.cur && C) this.tempo(1, C.currentTime + .05); },
  tempo(r, at) { const c = this.cur; if (!c) return; r *= c.base; c.pos += Math.max(0, at - c.pt) * c.rate; c.pt = at; c.rate = r; for (const s of c.s) s.playbackRate.setValueAtTime(r, at); },
  // the whole orchestra hits with you: on the next half beat, in the key of whatever is playing
  stab(k = 1, v = 1) {
    const c = this.cur, n = 'ictus' + k; if (!c || !buf[n]?.b || C.state !== 'running' || !LOOPS[c.n][2]) return; const t = C.currentTime; if (t < c.t || t - (this.stT ?? -9) < 1.6 || this.fury === .5) return; this.stT = t; const h = 30 / LOOPS[c.n][2], p = c.pos + (t - c.pt) * c.rate; let w = (Math.ceil(p / h) * h - p) / c.rate; if (w > .24) w = 0; const s = C.createBufferSource(), ky = ((KEY[c.n] || 0) + 12) % 12, r = 2 ** ((ky > 6 ? ky - 12 : ky) / 12) * c.rate; s.buffer = buf[n].b; s.playbackRate.value = r; s.connect(G(STINGS[n][1] * 1.25 * v, stG)); s.start(t + w, Math.max(0, .05 + 30 / 140 - .012));
  },
  layer(i, n = 3) { const x = this.fury === 1 || this.show ? 1 : this.inten, s = (a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }; if (n === 3 && !OWN.test(this.cur ? this.cur.n : this.want)) return i === 0 ? 1.12 - .12 * s(.3, .75) : i === 1 ? BOSS.test(this.want) ? .8 + .24 * s(.2, .55) : .42 + .62 * s(.26, .62) : this.fury === 1 || this.show ? 1 : BOSS.test(this.want) ? 0 : .6 * s(.72, .95); if (n === 2) return i ? .42 + .66 * s(.3, .75) : 1.12 - .12 * s(.3, .75); return i === 0 ? 1.35 - .35 * s(.2, .6) : i === 1 ? s(.16, .4) : s(.5, .72); },
  // a horn call, a victory, a death: the loop underneath steps back until it is over
  sting(n) {
    if (!C) return; const [hold, v] = STINGS[n], t = C.currentTime, wait = n === 'pompa' || n === 'signum' ? hold : hold * .9, key = this.sg = {}; this.after(t + wait);
    return load(n).then(b => {
      if (this.sg !== key) return; const now = C.currentTime; if (now - t > (hold > 10 ? 15 : .8)) { this.after(0); return; } if (now - t > .1) this.after(now + wait);
      if (this.sn) { const o = this.sn; to(o.g.gain, 0, .12); o.s.stop(now + .9); } const s = C.createBufferSource(), g = G(v * 1.5, stG); s.buffer = b; s.playbackRate.value = n === 'signum' || n === 'mors' ? 2 ** (((KEY[this.want] || 0) + this.shift(this.want)) / 12) : 1; s.connect(g); s.start(); const me = this.sn = { s, g }; s.onended = () => { if (this.sn === me) this.sn = null; if (n === 'libertas') delete buf[n]; }; this.holdT = now + hold; this.musV(.08);
    }).catch(() => { if (this.sg === key) this.after(0); });
  },
  // the next loop starts when the sting is over; one already booked for later moves with it
  after(t) { this.stingT = t; const c = this.cur; if (c && c.t > Math.max(t, C.currentTime) + .1) { c.s.forEach(s => { try { s.stop(); } catch { } }); this.cur = null; this.want = 'off'; } },
  fanfare(k = 0) { this.sting(['pompa', 'victoria', 'signum'][k]); },
  hold(v) { this.low = v; if (C) { this.musV(.2); to(musF.frequency, v ? 600 : 20000, .15); if (v) { to(this.murmur.g.gain, .05, .3); to(this.roarbed.g.gain, 0, .3); } } },
  update(dt, o = {}) {
    let m = o.music || 'off'; if (m === 'ludus' && this.title) m = 'sine'; if (!C) { return; } if (this.low && !o.low) this.hold(false); if (this.low) { this.music(m); return; } const t = C.currentTime, k = o.crowd ?? 0; this.crowdL = lerp(this.crowdL, k, 1 - Math.exp(-(k > this.crowdL ? 6 : 1.1) * dt)); const c = this.crowdL, on = c > .01;
    to(this.murmur.g.gain, on ? .09 + c * .07 : 0, .2); to(this.roarbed.g.gain, Math.max(0, c - .22) * .3, .12); to(this.roarbed.q.frequency, 1800 + c * 9000, .12); to(this.wind.g.gain, (o.wind ?? 0) * .8, .4);
    const sc = o.scale ?? 1; this.slow = lerp(this.slow, clamp(.45 + sc * .55, .62, 1), 1 - Math.exp(-14 * dt)); const f = sc < .75 ? 650 : 20000; if (f !== this.mf) { this.mf = f; to(musF.frequency, f, f < 1e3 ? .05 : .18); }
    this.music(m); const x = o.intensity || 0; this.inten = lerp(this.inten, x, 1 - Math.exp(-dt / (x > this.inten ? .7 : 5))); if (this.cur) this.cur.l.forEach((l, i, L) => { if (L.length > 1) l.gain.setTargetAtTime(this.layer(i, L.length) * (L.length === 3 && !OWN.test(this.cur.n) ? 1.22 - .22 * this.layer(2, 3) : 1), t, this.fury === 1 ? .02 : .25); }); if (this.holdT && t > this.holdT) { this.holdT = 0; this.musV(.6); }
    if (!this.ok) return; const hb = o.heart || 0; if (hb > 0) { this.hb = (this.hb || 0) - dt; if (this.hb <= 0) { this.hb = lerp(1.05, .66, hb); this.sfx('heart', .35 + hb * .65); } }
    if (o.stomp) { this.sb = (this.sb || 0) - dt; if (this.sb <= 0) { this.sn3 = (this.sn3 || 0) + 1; this.sb = [.33, .33, .66][this.sn3 % 3]; this.crowd('stomp', o.stomp * (this.sn3 % 3 === 2 ? 1 : .7)); } }
    // somebody up in the stands always has an opinion
    if (c > .12 && (this.hk = (this.hk ?? 2) - dt * (.5 + c)) < 0) { this.hk = rand(1.2, 4); this.play('men', ['yell1', 'yell3', 'yell4', 'roar4'][Math.floor(Math.random() * 4)], .1 + c * .1, rand(-.8, .8), rand(1, 1.2), crowdG, .16 * vol.crowd, 5200); }
  },
};
// ---- spoken words: one file for each man, every line in it a small recording of its own that is opened when he says it
const SAYS = {}; 
Object.assign(audio, {
  keep(L) { for (const n in SAYS) if (!L.includes(n)) delete SAYS[n]; for (const n of L) this.learn(n); },
  learn(n) { return SAYS[n] ||= Promise.all([fetch(DIR + 'say/' + n + '.json').then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch(DIR + 'say/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))]).then(([t, b]) => SAYS[n] = { t, b, d: {} }).catch(() => { setTimeout(() => { if (SAYS[n]?.then) delete SAYS[n]; }, 4000); }); },
  line(n, key) { const f = SAYS[n], l = f?.t?.[key]; if (!l || !C || C.state !== 'running') return null; if (!f.d[key]) { const K = Object.keys(f.d); if (K.length > 23) delete f.d[K[0]]; } // two dozen open at a time
    if (!f.d[key]) { const q = f.d[key] = new Promise((y, x) => C.decodeAudioData(f.b.slice(l[0], l[0] + l[1]), y, x)?.catch?.(x)).then(b => q.b = b).catch(quiet); } return { d: l[2], m: l[3], p: f.d[key] }; }, // null: nothing recorded, or it has not arrived
  // {t0 when it starts, d how long, m how the mouth moves, stop()}
  say(n, key, o = {}) {
    const l = this.line(n, key); if (!l || !this.ok) return null; const S = { d: l.d / (o.rate || 1), m: l.m, rate: o.rate || 1, t0: 0, off: 0, stop(k = .05) { if (S.off) return; S.off = 1; if (S.s) { to(S.g.gain, 0, k); try { S.s.stop(C.currentTime + k * 6); } catch { } } } };
    const go = b => { if (S.off) return; if (!b || C.state !== 'running') { S.off = 1; return; } const s = S.s = C.createBufferSource(), g = S.g = G((o.v ?? 1) * 1.15), t = C.currentTime + .01; s.buffer = b; s.playbackRate.value = S.rate; let q = g; s.connect(g); if (o.pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = clamp(o.pan, -.7, .7); g.connect(p); q = p; } q.connect(sfxG); q.connect(G((o.close ? .10 : .30) * vol.sfx, verb)); s.start(t); S.t0 = t; s.onended = () => { S.off = 1; }; const D = side.gain; to(D, o.close ? .55 : .72, .03); D.setTargetAtTime(1, t + S.d, .25); this.sideT = t + S.d; };
    l.p.b ? go(l.p.b) : l.p.then(go); this.log?.push([C.currentTime, 'say:' + n, o.v ?? 1, key]); return S;
  },
  at(S) { return S.t0 && C ? C.currentTime - S.t0 : 0; },
});
export const audioReady = () => audio.ok; export const organ = () => audio.sting('libertas');
for (const n of ['hits', 'crowd', 'murmur', 'roarbed', 'sine']) bytes(n).catch(quiet);
