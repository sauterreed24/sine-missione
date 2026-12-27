// Real recordings, a recorded score and the mix. tools/audio says how the files were made; CREDITS.md says who recorded them.
import { clamp, rand, lerp } from './util.js';
import { SHEETS, BEDS } from './sounds.js';
export const vol = { master: .8, sfx: 1, crowd: .8, music: .6 };
const DIR = new URL('../assets/audio/', import.meta.url).href;
// the score: how long each loop is, and its layers from calm to furious
const LOOPS = { harena: [61.93548, 3], ferrum: [58.18181, 3], imperator: [51.42857, 3], bestiae: [50, 3], sine: [88.42106, 1], ludus: [65.45454, 1], via: [48, 1], judicium: [24, 1] };
// single pieces: how long the music waits for them, and how loud
const STINGS = { pompa: [7.2, 1], signum: [1.7, .9], victoria: [11.5, 1], clades: [14, 1], mors: [2.6, 1], libertas: [50, 1] }, KEY = { ferrum: -2, bestiae: 2 };
const LV = { crack: .5, ring: .3, splat: .6, growl: .55, growlB: .6, roarL: .95, roarB: 1, yelp: .55, boom: .75, heart: .8, crunch: .55, scrape: .3, step: .2, swing: .3, thrust: .28, whoosh: .34, clash: .72, block: .8, parry: .85, clang: .6, slash: .72, gurgle: .5, stab: .75, bash: .8, thud: .75, wood: .55, drop: .4, grunt: .45, hurt: .55, yell: .55, roar: .6, die: .75, gruntF: .42, hurtF: .5, yellF: .5, roarF: .55, dieF: .65, net: .4, netHit: .5, guard: .32, break: .8, gate: .7, coin: .35, ui: .3, paper: .35, hammer: .45, drum: .85, draw: .35, cheer: .7, ooh: .6, boo: .6, iugula: .7, mitte: .7, chant: .6, stomp: .6 };
const VOICE = /^(grunt|hurt|yell|roar|die|growl|yelp)/, WEIGHT = { clash: .3, parry: .45, block: .3, clang: .3, bash: .45, boom: .55, break: .6, crunch: .3, roarL: .5, roarB: .55 };
let C = null, master, sfxG, crowdG, musG, musF, duck, side, verb; const raw = {}, buf = {}, at = {}, last = {}, live = [];
// bytes can be fetched before the first key press; the browser only lets them be decoded and played after it
const bytes = n => raw[n] ||= (async () => { for (let i = 0; ; i++) try { const r = await fetch(DIR + n + '.mp3'); if (!r.ok) throw new Error(n + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (i > 2) { delete raw[n]; throw e; } await new Promise(r => setTimeout(r, 600 * (i + 1))); } })();
const load = n => buf[n] ||= bytes(n).then(b => { delete raw[n]; return new Promise((y, x) => C.decodeAudioData(b, y, x)); }).then(b => (buf[n].b = b)).catch(e => { delete buf[n]; throw e; });
const files = n => LOOPS[n][1] > 1 ? ['a', 'b', 'c'].map(s => n + '-' + s) : [n]; const quiet = () => { };
const G = (v, ...to) => { const g = C.createGain(); g.gain.value = v; to.forEach(t => g.connect(t)); return g; }; const F = (type, hz, db = 0, q = .7) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.gain.value = db; b.Q.value = q; return b; };
const comp = (th, ratio, knee, a, r) => { const c = C.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.knee.value = knee; c.attack.value = a; c.release.value = r; return c; };
const to = (p, v, tau, t = C.currentTime) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
// the arena: first the slap off the near wall, then a long dark tail of stone and open sky
function arena(sec = 2.1) {
  const sr = C.sampleRate, n = Math.floor(sec * sr), b = C.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l1 = 0, l2 = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = Math.random() * 2 - 1; l1 += (x - l1) * .42; l2 += (x - l2) * .06; d[i] = ((x - l1) * Math.exp(-t * 7.5) * .35 + (l1 - l2) * Math.exp(-t * 3.6) + l2 * 1.5 * Math.exp(-t * 3)) * Math.min(1, t / .05) * .5; } for (const [t, a] of [[.017, .5], [.029, .4], [.041, .45], [.058, .3], [.083, .34], [.117, .22]]) d[Math.floor((t + c * .0037 + Math.random() * .002) * sr)] += a * (c ? -1 : 1); } return b;
}
export const audio = {
  ok: false, title: true, crowdL: 0, inten: 0, slow: 1, want: 'off', cur: null, holdT: 0, log: null,
  init() {
    if (C) { if (C.state !== 'running' && !document.hidden) C.resume?.().catch(quiet); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { C = new AC({ latencyHint: 'interactive' }); } catch { return; }
    // everything meets in a slow, gentle glue, then a fast ceiling; the last curve only touches what still pokes through
    const clip = C.createWaveShaper(), cv = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .78 ? a : .78 + .19 * Math.tanh((a - .78) / .19)); } clip.curve = cv; clip.oversample = '2x';
    master = G(vol.master, C.destination); const sum = G(1); [sum, F('highpass', 30), comp(-14, 2, 10, .018, .22), G(.72), comp(-4, 20, 2, .0015, .09), G(.42), clip, master].reduce((a, b) => (a.connect(b), b));
    duck = G(1, sum); side = G(1, duck); 
    // the stands are carved out around the melody, and the band gets the bite a small speaker needs
    const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)).connect(side); return n[0]; }; crowdG = G(vol.crowd, chain(F('peaking', 720, -6, .6), F('highshelf', 3800, 4))); musF = F('lowpass', 20000, 0, .5); musF.connect(chain(F('lowshelf', 105, -2.5), F('peaking', 1900, 2, .7), F('highshelf', 3200, 3.5))); musG = G(0, musF); sfxG = G(vol.sfx, sum); verb = C.createConvolver(); verb.normalize = true; verb.buffer = arena(); verb.connect(G(.9, sum)); this.apply();
    load('hits').then(b => { at.hits = this.tick0(b); this.ok = true; }).catch(quiet); load('crowd').then(b => { at.crowd = this.tick0(b); }).catch(quiet); this.beds(); this.cue(this.want);
  },
  // a click sits a tenth of a second into each sheet: where it lands says how far this browser's decoder moved everything
  tick0(b) { const d = b.getChannelData(0), n = Math.floor(b.sampleRate * .25); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > .3) return i / b.sampleRate - .1; return 0; },
  // a big blow: the stands and the band drop out for a heartbeat
  dip(k = 1) { if (!C) return; const t = C.currentTime, g = duck.gain; to(g, 1 - .6 * k, .012); g.setTargetAtTime(1, t + .09 + k * .16, .2); },
  hush(v) { if (!C) return; (v ? C.suspend() : C.resume())?.catch?.(quiet); },
  apply() { if (!C) return; const t = C.currentTime; master.gain.setTargetAtTime(vol.master, t, .05); sfxG.gain.setTargetAtTime(vol.sfx, t, .05); crowdG.gain.setTargetAtTime(vol.crowd, t, .05); this.musV(); },
  musV(tau = .15) { if (C) to(musG.gain, vol.music * 1.62 * (this.holdT > C.currentTime ? .35 : 1) * (this.low ? .4 : 1), tau); },
  beds() { const mk = (n, f, wet) => { const q = F('lowpass', f), g = G(0, q); q.connect(crowdG); q.connect(G(wet, verb)); const o = { g, q }; load(n).then(b => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + BEDS[n]; s.connect(g); s.start(0, .25 + Math.random() * BEDS[n]); }).catch(quiet); return o; }; this.mur = mk('murmur', 6000, .1); this.roarG = mk('roarbed', 5000, .12); this.windG = mk('wind', 2400, 0); },
  // one take out of a sheet, never the same twice running
  play(sheet, n, v, pan, rate, bus, wet, lo) {
    const L = SHEETS[sheet][n], b = buf[sheet]?.b; if (!L || !b || C.state !== 'running') return; const t = C.currentTime, l = last[n] ||= { i: -1, j: -1, t: -9, v: 0 }; if (t - l.t < .022 && v <= l.v) return; let i; do i = Math.floor(Math.random() * L.length); while (L.length > 1 && i === l.i || L.length > 3 && i === l.j); l.j = l.i; l.i = i; l.t = t; l.v = v;
    while (live.length > 44) { const o = live.shift(); try { o.stop(); } catch { } }
    const [a, d] = L[i], s = C.createBufferSource(), g = G(v * rand(.86, 1.08)); s.buffer = b; s.playbackRate.value = rate; let o = g; s.connect(g); if (lo) { const q = F('lowpass', lo); o.connect(q); o = q; } if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); o.connect(p); o = p; } if (bus) o.connect(bus); if (wet) o.connect(G(wet, verb)); s.start(t, Math.max(0, a + (at[sheet] || 0)), d + .01); live.push(s); s.onended = () => { const k = live.indexOf(s); if (k >= 0) live.splice(k, 1); }; this.log?.push([t, n, v]); return s;
  },
  sfx(n, v = 1, pan = 0, rate = 1) { if (!C || !this.ok || v < .02) return; const k = v * (LV[n] ?? .5), w = WEIGHT[n], still = n === 'ui' || n === 'coin' || n === 'paper' || n === 'hammer'; this.play('hits', n, k, pan, rate * rand(.95, 1.05) * (still ? 1 : this.slow), sfxG, still ? .03 : (VOICE.test(n) ? .3 : .2) * vol.sfx); if (w && v > .5) { const t = C.currentTime, g = side.gain; if (t > (this.sideT || 0)) { to(g, 1 - w * Math.min(1, v), .008); g.setTargetAtTime(1, t + .07, .13); this.sideT = t + .05; } } },
  crowd(n, v = 1) { if (!C) return; const t = C.currentTime; if (n === 'cheer') { if (t - (this.chT || -9) < 1.1) v *= .5; this.chT = t; } this.play('crowd', n, v * (LV[n] ?? .7), 0, rand(.95, 1.05), crowdG, .1 * vol.crowd); },
  // ---- the score
  cue(n) { if (!C || !LOOPS[n]) return; const keep = new Set([...files(n), ...(this.cur ? files(this.cur.n) : [])]); for (const k of Object.keys(LOOPS).flatMap(files)) if (buf[k] && !keep.has(k)) delete buf[k]; return Promise.all(files(n).map(load)); },
  music(n) {
    if (this.want === n && (this.cur || this.wait || n === 'off')) return; this.want = n; if (this.cur && this.cur.n !== n) { const c = this.cur, t = C.currentTime; this.cur = null; const T = n === 'judicium' || n === 'off' ? .35 : .7; to(c.g.gain, 0, T); c.s.forEach(s => s.stop(t + T * 6)); } if (n === 'off' || this.cur) return;
    const k = this.wait = {}; this.cue(n).then(B => { if (this.wait !== k) return; this.wait = null; if (this.want !== n) return; const t = Math.max(C.currentTime + .06, this.stingT || 0), g = G(1, musG), c = this.cur = { n, g, t, s: [], l: [] }; this.inten = Math.min(this.inten, .5); B.forEach((b, i) => { const s = C.createBufferSource(), l = G(this.layer(i), g); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + LOOPS[n][0]; s.connect(l); s.start(t, .25); c.s.push(s); c.l.push(l); }); }).catch(() => { if (this.wait === k) { this.wait = null; this.want = 'off'; } });
  },
  layer(i) { const x = this.inten, s = (a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }; return i === 0 ? 1.35 - .35 * s(.2, .6) : i === 1 ? s(.16, .4) : s(.5, .72); },
  // a horn call, a victory, a death: the loop underneath steps back until it is over
  sting(n) { if (!C) return; const [hold, v] = STINGS[n], t = C.currentTime; this.stingT = t + (n === 'pompa' || n === 'signum' ? hold : hold * .9); const key = this.sg = {}; return load(n).then(b => { if (this.sg !== key || C.currentTime - t > 2.5) return; if (this.sn) { const o = this.sn; to(o.g.gain, 0, .12); o.s.stop(C.currentTime + .9); } const s = C.createBufferSource(), g = G(v * vol.music * 1.5, side); s.buffer = b; s.playbackRate.value = n === 'signum' || n === 'mors' ? 2 ** ((KEY[this.want] || 0) / 12) : 1; s.connect(g); s.start(); const me = this.sn = { s, g }; s.onended = () => { if (this.sn === me) this.sn = null; }; this.holdT = C.currentTime + hold; this.musV(.08); }).catch(quiet); },
  fanfare(k = 0) { this.sting(['pompa', 'victoria', 'signum'][k]); },
  hold(v) { this.low = v; if (C) { this.musV(.2); to(musF.frequency, v ? 600 : 20000, .15); if (v) { to(this.mur.g.gain, .05, .3); to(this.roarG.g.gain, 0, .3); } } },
  update(dt, o = {}) {
    let m = o.music || 'off'; if (m === 'ludus' && this.title) m = 'sine'; if (!C) { return; } if (this.low) this.hold(false); const t = C.currentTime, k = o.crowd ?? 0; this.crowdL = lerp(this.crowdL, k, 1 - Math.exp(-(k > this.crowdL ? 6 : 1.1) * dt)); const c = this.crowdL, on = c > .01;
    to(this.mur.g.gain, on ? .11 + c * .09 : 0, .2); to(this.roarG.g.gain, Math.max(0, c - .22) * .4, .12); to(this.roarG.q.frequency, 1800 + c * 9000, .12); to(this.windG.g.gain, (o.wind ?? 0) * .8, .4);
    const sc = o.scale ?? 1; this.slow = lerp(this.slow, clamp(.45 + sc * .55, .62, 1), 1 - Math.exp(-14 * dt)); const f = sc < .75 ? 650 : 20000; if (f !== this.mf) { this.mf = f; to(musF.frequency, f, f < 1e3 ? .05 : .18); }
    this.music(m); const x = o.intensity || 0; this.inten = lerp(this.inten, x, 1 - Math.exp(-dt / (x > this.inten ? .7 : 5))); if (this.cur) this.cur.l.forEach((l, i, L) => { if (L.length > 1) l.gain.setTargetAtTime(this.layer(i), t, .25); }); if (this.holdT && t > this.holdT) { this.holdT = 0; this.musV(.6); }
    if (!this.ok) return; const hb = o.heart || 0; if (hb > 0) { this.hb = (this.hb || 0) - dt; if (this.hb <= 0) { this.hb = lerp(1.05, .66, hb); this.sfx('heart', .35 + hb * .65); } }
    if (o.stomp) { this.sb = (this.sb || 0) - dt; if (this.sb <= 0) { this.sn3 = (this.sn3 || 0) + 1; this.sb = [.33, .33, .66][this.sn3 % 3]; this.crowd('stomp', o.stomp * (this.sn3 % 3 === 2 ? 1 : .7)); } }
    // somebody up in the stands always has an opinion
    if (c > .12 && (this.hk = (this.hk ?? 2) - dt * (.5 + c)) < 0) { this.hk = rand(1.2, 4); this.play('hits', ['roar', 'yell', 'yellF', 'grunt', 'roarF'][Math.floor(Math.random() * 5)], .12 + c * .1, rand(-.8, .8), rand(.92, 1.25), crowdG, .22 * vol.crowd, 2600); }
  },
};
export const audioReady = () => audio.ok; export const organ = () => audio.sting('libertas');
for (const n of ['hits', 'crowd', 'murmur', 'roarbed', 'sine']) bytes(n).catch(quiet);
