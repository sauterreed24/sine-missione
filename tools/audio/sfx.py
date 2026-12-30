"""Builds every sound effect from real recordings: each one is several layers (the snap, the body, the weight, the tail), several takes per sound.
   python3 -I sfx.py make <group> <work folder>     groups: steel body arms air voice men men2 beast props crowd beds
   python3 -I sfx.py pack <work folder> <assets/audio folder> <src/sounds.js>        (REC is the folder with the recordings; see README.md)"""
import sys, os, re, glob, json, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import SR, raw, db, hall, shift, np, sg, nd, subprocess, functools
REC = os.environ.get('REC', ''); ALL = sorted(f for f in glob.glob(REC+'/**/*', recursive=True) if re.search(r'\.(wav|ogg|flac|mp3)$', f)) if REC else []
rg = np.random.default_rng(4)
def cap(a, s, f=.35): return tail(a[:int(s*SR)], f) if len(a) > s*SR else a
def F(pat, n=99):
    """Recordings whose path matches; shuffled the same way every time."""
    L = sorted({re.sub(r'\.(wav|ogg|flac|mp3)$', '', f): f for f in ALL if re.search(pat, f)}.values()); assert L, pat; np.random.default_rng(zlib.crc32(pat.encode())).shuffle(L); return L[:n]
@functools.lru_cache(400)
def mono(f): a = np.nan_to_num(raw(f).astype('f8'), posinf=0, neginf=0).clip(-8, 8).mean(1); return a if len(a) > 400 else np.zeros(400)
def flt(a, lo=0, hi=0, o=2):
    if lo: a = sg.sosfilt(sg.butter(o, lo, 'high', fs=SR, output='sos'), a)
    if hi: a = sg.sosfilt(sg.butter(o, min(hi, 23000), 'low', fs=SR, output='sos'), a)
    return a
def env(a, ms=4): return np.sqrt(nd.uniform_filter1d(a**2, int(ms*SR/1000)).clip(0)+1e-14)
def trim(a, pre=.004, floor=-46, at=.12):
    a = a-a.mean() if len(a) else a; e = env(a); m = e.max(); i = max(0, int(np.argmax(e > m*at))-int(pre*SR)); j = np.nonzero(e > m*db(floor))[0][-1]+1; a = a[i:j].copy(); k = min(len(a), int(pre*SR*.7)); a[:k] *= np.linspace(0, 1, k); return tail(a, .02)
def tail(a, s): k = min(len(a), int(s*SR)); a = a.copy(); a[-k:] *= np.linspace(1, 0, k)**1.5; return a
def one(f, **k): return trim(mono(f), **k)
def hits(f, L=.9, gap=.16, least=-16):
    """Cuts a take with many hits into single hits, the loudest first."""
    a = flt(mono(f), 40); e = env(a, 6); m = e.max(); on = []; i = 0; r = np.concatenate([np.full(int(.03*SR), 1e-6), e[:-int(.03*SR)]])
    for i in np.nonzero((e > m*db(least)) & (e > r*3))[0]:
        if not on or i-on[-1] > gap*SR: on.append(i)
    out = []
    for q, i in enumerate(on):
        j = min(len(a), i+int(L*SR), (on[q+1]-int(.012*SR)) if q+1 < len(on) else len(a)); c = a[max(0, i-200):j]
        if len(c) > .05*SR: out.append(tail(trim(c), .05))
    return sorted(out, key=lambda c: -abs(c).max())
def lev(a, ms=60): return np.sqrt(nd.uniform_filter1d(a**2, int(ms*SR/1000)).clip(0)).max()+1e-9
def mix(*L):
    """Layers: (sound, dB, options r=speed o=delay lo hi d=length)."""
    P = []
    for a, g, *o in L:
        o = o[0] if o else {}; r = o.get('r', 1)
        if r != 1: a = np.interp(np.arange(0, len(a)-1, r), np.arange(len(a)), flt(a, 0, 20000/r) if r > 1.05 else a)
        a = flt(a, o.get('lo', 0), o.get('hi', 0)); a = tail(a[:int(o['d']*SR)], min(.12, o['d']*.6)) if 'd' in o else a; P.append((a/lev(a)*db(g), int(o.get('o', 0)*SR)))
    y = np.zeros(max(len(a)+i for a, i in P))
    for a, i in P: y[i:i+len(a)] += a
    return y
def thump(f0=120, f1=48, d=.3, k=.05): t = np.arange(int(d*SR))/SR; return np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t/k))/SR)*np.exp(-t/(d*.28))*np.clip(t/.0015, 0, 1)
IR = {}
def room(a, wet=-14, t60=.5, seed=3):
    if t60 not in IR: IR[t60] = hall(t60, seed, .008, 6500).mean(1)
    h = IR[t60]; w = sg.fftconvolve(a, h); w *= lev(a)/lev(w)*db(wet); w[:len(a)] += a; return trim(w, floor=-42)
def fin(a, soft=1.6, lo=30, peak=.92, floor=-46):
    """Pushed into a soft ceiling: louder and thicker, without clicks."""
    a = trim(flt(a, lo), floor=floor); a = a/abs(a).max(); a = np.tanh(a*soft)/np.tanh(soft); return tail(a/abs(a).max()*peak, .03)
OUT = {}
def put(name, L): OUT[name] = L
KP = 'kenney_impactsounds/Audio/'
def steel():
    M = 'medieval-sound-effects-weapon-impacts'; bl = [h for f in F(M+r'.*(Sabre|Seax|Dagger|Axe) (Norse Sword|Katana|Sabre|Dagger) Blade on Blade') for h in hits(f, .8)[:3]]; ck = [one(f) for f in F(r'sword-knife-clash-\d+')]; ck.sort(key=len); long = [c for c in ck if len(c) > 1.6*SR]; short = [c for c in ck if len(c) <= 1.6*SR]
    sc = [one(f) for f in F(r'20-sword-sound.*/sword_clash')]; pan = [one(f) for f in F(r'cast iron clangs - Marker')]; ph = F(KP+'impactPunch_heavy'); mt = [h for f in F(r'hit-sounds.*/(Metal Hit|Hard Metal|Harder Metal|Plain Metal)') for h in hits(f, .6)[:2]]; anv = [one(f) for f in F(r'blacksmithhammer')]; P = lambda L, i: L[i % len(L)]
    put('clash', [fin(room(mix((P(bl, i), 0, dict(r=.86)), (P(sc, i), -5, dict(r=.8, lo=300)), (P(pan, i*3), -5, dict(r=.8, d=1.0, lo=180)), (P(long, i), -6, dict(r=.7+.05*(i % 4), d=.9)), (one(P(ph, i)), -8, dict(d=.18)), (thump(130, 60, .2), -12)), -15, .6)) for i in range(9)])
    put('parry', [fin(room(mix((P(long, i), 0, dict(r=.84)), (P(sc, i+4), -3, dict(r=.9, lo=500)), (P(bl, i+5), -2), (P(pan, i*2+1), -11, dict(r=.6, d=1.1)), (one(P(ph, i+2)), -9, dict(d=.2))), -14, .8), 1.3) for i in range(6)])
    put('ring', [fin(mix((P(long, i), 0, dict(r=.62+.05*i)), (P(long, i+2), -4, dict(r=.93))), 1.1) for i in range(4)])
    put('clang', [fin(room(mix((P(mt, i*2), 0, dict(r=.85)), (P(pan, i*4+2), -3, dict(r=.9, d=.8)), (one(P(ph, i+1)), -5, dict(d=.2)), (P(short, i*3), -8, dict(r=.9, lo=900))), -17, .4)) for i in range(8)])
    put('crack', [fin(mix((P(hs, i), 0, dict(d=.11, lo=700, r=.9)), (P(bl, i*2), -2, dict(d=.05, lo=1500)), (thump(210, 80, .08, .01), -5)), 2.4) for hs in [[h for f in F(M+r'.*(Haft on Blade|Blade on [Hh]aft|Haft on Haft)') for h in hits(f, .3)[:2]]] for i in range(6)])
    scr = [one(f, floor=-34) for f in F(r'sword-(thermos|table-leg)-scrape')]; put('scrape', [fin(mix((P(scr, i), 0, dict(d=1.0, r=.9)), (P(scr, i+3), -6, dict(d=.9, r=.7, lo=300))), 1.2, 120) for i in range(6)])
    put('drop', [fin(room(mix((P(short, i*2+1), 0, dict(r=.75)), (P(short, i*2+4), -7, dict(r=.8, o=.16)), (P(short, i+7), -13, dict(r=.85, o=.27)), (one(P(F(KP+'impactPlate_medium'), i)), -5, dict(r=.9))), -16, .4), 1.3) for i in range(4)])
    put('hammer', [fin(room(mix((P(anv, i), 0), (P(pan, i+8), -6, dict(r=1.1, d=.9)), (P(long, i), -10, dict(r=.7, d=1.2))), -15, .5), 1.2) for i in range(3)])
def body():
    M = 'medieval-sound-effects-weapon-impacts'; P = lambda L, i: L[i % len(L)]; ph, pm = [[one(f) for f in F(KP+'impactPunch_'+k)] for k in ('heavy', 'medium')]; wh, pk, so = [[one(f) for f in F(KP+k)] for k in ('impactWood_heavy', 'impactPlank_medium', 'impactSoft_heavy')]
    sh = [one(f, floor=-34) for f in F(r'10-impactshield')]; tb = [one(f, floor=-36) for f in F(r'wet_towel_on_body')]; tf = [one(f, floor=-36) for f in F(r'wet_towel_on_floor')]; wb = [one(f) for f in F(r'Wet Break')]; dbk = [one(f) for f in F(r'Deep Break')]; ic = [one(f) for f in F(r'impactcrunch')]; sp = [one(f, floor=-36) for f in F(r'impactsplat')]; sq = [one(f) for f in F(r'squish_0|creature_slime|slime_0[1-9]\.')]; kn = [one(f) for f in F(r'knife_slice')]
    wd = [one(f, floor=-34) for f in F(r'wood_crack_hit.*impactwood')]; wc = [one(f, floor=-34) for f in F(r'wood_crack_hit.*/crack')]; pan = [one(f) for f in F(r'cast iron clangs - Marker')]; hf = [h for f in F(M+r'.*(on [Hh]aft)') for h in hits(f, .3)[:3]]; sand = [one(f) for f in F(r'Fantozzi-Sand')]; cl = [one(f) for f in F(r'rpgaudio/Audio/(cloth|dropLeather|handleSmallLeather)')]
    put('block', [fin(room(mix((P(sh, i), 0, dict(r=.9, d=.5)), (P(wh, i), -2, dict(r=.8)), (P(wd, i*2), -5, dict(d=.35)), (P(pan, i*2), -13, dict(r=.75, d=.3)), (thump(150, 62, .22), -4)), -18, .35), 1.9) for i in range(9)])
    put('bash', [fin(mix((P(ph, i), 0, dict(r=.85)), (P(tb, i*3), -2, dict(r=.8, d=.3)), (P(sh, i+3), -5, dict(r=.7, d=.35)), (P(pan, i+5), -14, dict(r=.6, d=.35)), (thump(135, 46, .3), 0)), 2.1) for i in range(7)])
    put('thud', [fin(mix((P(tf, i), 0, dict(r=.72, d=.5)), (P(so, i), 0, dict(r=.8)), (P(sand, i), -11, dict(r=.6, o=.02)), (P(cl, i), -12, dict(o=.01)), (thump(95, 40, .34), 0)), 1.9) for i in range(8)])
    put('wood', [fin(room(mix((P(hf, i*2), 0, dict(r=.85)), (P(pk, i), -4, dict(r=.9)), (P(wd, i*2+1), -4, dict(d=.3))), -18, .3), 1.5) for i in range(6)])
    put('guard', [fin(mix((P(cl, i), 0), (P(hf, i+2), -4, dict(r=.7, hi=2500, d=.12)), (P(pan, i), -18, dict(r=1.2, d=.2))), 1.3) for i in range(5)])
    put('break', [tail(fin(room(mix((P(wc, i), 0, dict(r=.85, d=1.4)), (P(wd, i+3), -1, dict(r=.7)), (P(pan, i+9), -8, dict(r=.55, d=.9)), (P(ph, i), -2, dict(r=.8)), (thump(120, 40, .4), -1)), -15, .5), 1.8)[:int(1.7*SR)], .5) for i in range(4)])
    put('slash', [fin(mix((P(kn, i), -8, dict(r=.8+.07*(i % 4), lo=500, d=.2)), (P(sq, i*2), -2, dict(r=.85, d=.4)), (P(tb, i*2+1), -1, dict(r=1.05, d=.22)), (P(wb, i), -10, dict(r=1.1, d=.2, lo=600)), (thump(140, 60, .2), -6)), 1.8) for i in range(9)])
    put('stab', [fin(mix((P(tb, i*3+2), 0, dict(r=.75, d=.25)), (P(sq, i*2+1), 0, dict(r=.75, o=.018)), (P(sp, i), -7, dict(r=1.2, o=.03, d=.4)), (P(pm, i), -2, dict(r=.8)), (thump(120, 50, .24), -3)), 1.9) for i in range(9)])
    put('splat', [fin(mix((P(sp, i), 0, dict(r=.9, d=.8)), (P(sq, i*3+1), -3, dict(o=.05, r=.8)), (P(sq, i*3+2), -8, dict(o=.17, r=.95)), (P(tf, i+2), -4, dict(r=.9, d=.3))), 1.5) for i in range(7)])
    put('crunch', [fin(mix((P(wb, i), 0, dict(r=.8)), (P(dbk, i), 0, dict(r=.8)), (P(ic, i), -5, dict(r=.8, d=.6)), (P(tb, i+6), -7, dict(r=.8, d=.25)), (thump(130, 52, .22), -5)), 1.9) for i in range(8)])
    def gur(i):   # breath through blood: bubbles bursting in a wet throat, over real wet recordings
        r = np.random.default_rng(40+i); n = int(1.5*SR); y = np.zeros(n); t0 = .02
        while t0 < 1.35:
            f = r.uniform(260, 780); d = r.uniform(.018, .05); t = np.arange(int(d*3*SR))/SR; b = np.sin(2*np.pi*(f*t+f*r.uniform(1, 5)*t*t))*np.exp(-t/d)*np.clip(t/.002, 0, 1)*r.uniform(.3, 1); k = int(t0*SR); y[k:k+len(b)] += b[:n-k]; t0 += r.exponential(.028)+.008
        e = np.exp(-np.arange(n)/SR*1.5); br = flt(r.standard_normal(n), 300, 1500)*(.5+.5*np.sin(np.arange(n)/SR*2*np.pi*r.uniform(13, 19)+3*np.sin(np.arange(n)/SR*9)))
        return fin(mix((y*e, 0), (br*e, -9), (P(sp, i+3), -4, dict(r=.6)), (P(sq, i*4), -6, dict(r=.55, o=.3)), (P(sq, i*4+2), -8, dict(r=.6, o=.75))), 1.3)
    put('gurgle', [gur(i) for i in range(4)])
    st = [one(f) for f in F(r'Fantozzi-Sand')]; lt = [one(f) for f in F(r'boots-leather-step')]; gr = [one(f) for f in F(r'(gravel|Gravel)')][:4]
    put('step', [fin(mix((P(st, i), 0, dict(r=.62+.04*(i % 3), hi=3600)), (P(lt, i), -5, dict(r=.8, hi=1800, d=.12)), (P(gr, i), -13, dict(d=.2)), (thump(100, 52, .1, .02), -6)), 1.3) for i in range(10)])
def arms():
    """What each weapon sounds like when it goes in, and what bronze and mail answer."""
    M = 'medieval-sound-effects-weapon-impacts'; P = lambda L, i: L[i % len(L)]; ph, pm = [[one(f) for f in F(KP+'impactPunch_'+k)] for k in ('heavy', 'medium')]; wh, pk = [[one(f) for f in F(KP+k)] for k in ('impactWood_heavy', 'impactPlank_medium')]; tb = [one(f, floor=-36) for f in F(r'wet_towel_on_body')]; wb = [one(f) for f in F(r'Wet Break')]; dbk = [one(f) for f in F(r'Deep Break')]; sp = [one(f, floor=-36) for f in F(r'impactsplat')]; sq = [one(f) for f in F(r'squish_0|creature_slime|slime_0[1-9]\.')]; kn = [one(f) for f in F(r'knife_slice')]; cl = [one(f) for f in F(r'rpgaudio/Audio/(cloth|dropLeather|handleSmallLeather)')]
    hf = [h for f in F(M+r'.*(on [Hh]aft)') for h in hits(f, .3)[:3]]; bl = [h for f in F(M+r'.*(Sabre|Seax|Dagger|Axe) (Norse Sword|Katana|Sabre|Dagger) Blade on Blade') for h in hits(f, .8)[:3]]; pan = [one(f) for f in F(r'cast iron clangs - Marker')]; mt = [h for f in F(r'hit-sounds.*/(Metal Hit|Hard Metal|Harder Metal|Plain Metal)') for h in hits(f, .6)[:2]]; bell = [one(f) for f in F(r'impactBell_heavy')]; pot = [one(f) for f in F(r'metalPot')]; ch = [one(f) for f in F(r'chainmail|chain_0')]; scr = [one(f, floor=-34) for f in F(r'sword-(thermos|table-leg)-scrape')]; sh = [one(f, floor=-34) for f in F(r'10-impactshield')]
    put('chop', [fin(mix((P(tb, i*2), 0, dict(r=.66, d=.3)), (P(ph, i), -1, dict(r=.78, d=.25)), (P(kn, i), -9, dict(r=.62, d=.25, lo=300)), (P(wb, i+1), -5, dict(r=.85, d=.3)), (P(dbk, i), -7, dict(r=.8, d=.25, o=.012)), (P(sq, i*2), -6, dict(r=.75, o=.03)), (P(bl, i*3), -15, dict(r=.62, lo=700)), (thump(150, 42, .3), -1)), 1.9) for i in range(8)])
    put('spear', [fin(mix((P(tb, i*3+1), 0, dict(r=.62, d=.22)), (P(sq, i*2+1), -2, dict(r=.68, o=.02)), (P(hf, i*2), -8, dict(r=.62, d=.16, hi=2600)), (P(sp, i), -9, dict(r=1.0, o=.05, d=.4)), (P(cl, i), -12, dict(r=.8)), (P(sq, i*3), -9, dict(r=.9, o=.17, d=.3)), (thump(110, 44, .26), -2)), 1.9) for i in range(7)])
    put('prongs', [fin(mix(*[(P(tb, i*3+k), -k*1.5, dict(r=.8+.09*k, d=.2, o=.013*k)) for k in range(3)], (P(sq, i*2), -2, dict(r=.72, o=.03)), (P(pan, i*2), -13, dict(r=.95, d=.5, lo=500)), (P(hf, i+3), -8, dict(r=.55, d=.16, hi=2400)), (P(sq, i*2+5), -8, dict(r=.95, o=.19, d=.3)), (thump(105, 42, .28), -2)), 1.9) for i in range(6)])
    put('hook', [fin(mix((P(kn, i), -4, dict(r=.6, d=.3, lo=300)), (P(cl, i+1), -5, dict(r=.62, d=.3)), (P(scr, i), -17, dict(r=.9, d=.22, lo=600)), (P(tb, i*2+1), -1, dict(r=.9, d=.24)), (P(wb, i+3), -7, dict(r=1.0, d=.25, o=.05)), (P(sq, i*2+3), -3, dict(r=.8, o=.06)), (thump(130, 55, .2), -5)), 1.8) for i in range(6)])
    put('nick', [fin(mix((P(kn, i), -5, dict(r=1.05+.05*(i % 3), d=.14, lo=600)), (P(tb, i*2), 0, dict(r=1.28, d=.13)), (P(sq, i*2+1), -4, dict(r=1.15, d=.22)), (P(pm, i), -6, dict(r=1.1, d=.12)), (thump(170, 80, .12, .02), -8)), 1.7) for i in range(7)])
    put('helm', [fin(room(mix((P(bell, i), -3, dict(r=.62+.05*(i % 4), d=.75, lo=140)), (P(pot, i), -4, dict(r=.8, d=.5)), (P(mt, i*2+1), -1, dict(r=.8, d=.3)), (P(ph, i), -4, dict(r=.9, d=.2)), (thump(140, 60, .18), -6)), -17, .4), 1.6) for i in range(7)])
    put('mail', [fin(mix((P(ch, i), -1, dict(r=.92, d=.5)), (P(ch, i+2), -7, dict(r=1.1, d=.4, o=.03)), (P(mt, i*2), -6, dict(r=.75, d=.25)), (P(tb, i*2), -3, dict(r=.8, d=.22)), (P(ph, i+2), -4, dict(r=.85, d=.2)), (thump(125, 50, .22), -4)), 1.7) for i in range(6)])
    put('boss', [fin(room(mix((P(mt, i*2), 0, dict(r=.62, d=.4)), (P(pan, i*3+1), -3, dict(r=.6, d=.8)), (P(bell, i+1), -9, dict(r=.5, d=.6)), (P(sh, i), -4, dict(r=.9, d=.35)), (P(ph, i+1), -5, dict(d=.18)), (thump(140, 56, .2), -5)), -16, .45), 1.7) for i in range(6)])
    put('tap', [fin(room(mix((P(wh, i), 0, dict(r=1.02)), (P(hf, i*2+1), -2, dict(r=.8, d=.2)), (P(pk, i), -4, dict(r=1.0)), (P(pan, i*2), -14, dict(r=1.1, d=.35)), (thump(165, 72, .16), -5)), -18, .3), 1.7) for i in range(6)])
def air():
    P = lambda L, i: L[i % len(L)]; cl = [one(f) for f in F(r'rpgaudio/Audio/cloth')]
    def pas(f):   # one pass of the blade out of a take: the loudest whoosh, faded in and out around its peak
        a = flt(mono(f), 120); e = env(a, 30); k = int(e.argmax()); i, j = max(0, k-int(.2*SR)), min(len(a), k+int(.3*SR)); a = a[i:j]; t = (np.arange(len(a))-(k-i))/SR; return a*np.exp(-(np.abs(t)/np.where(t < 0, .085, .12))**2)
    sw = [pas(f) for f in F(r'swoshes/swosh-|battle_sound_effects/swish_')]; dd = int(.5*SR)
    def cut(i, f0, f1, d, q=1.1):   # the hiss of an edge through air, sweeping up and away, to sit over the recorded swing
        r = np.random.default_rng(90+i); n = int(d*SR); t = np.arange(n)/n; y = np.zeros(n); z = r.standard_normal(n); c = f0+(f1-f0)*np.sin(np.pi*np.clip(t*1.15, 0, 1))
        for f in np.geomspace(500, 9000, 14): y += sg.sosfilt(sg.butter(1, [f*.84, f*1.19], 'band', fs=SR, output='sos'), z)*np.exp(-(np.log2(f/c)*q)**2)
        return y*np.exp(-((t-.42)/.2)**2)
    dr = [one(f, floor=-36) for f in F(r'(sword|knife|seax)-(unsheathe)')]
    W = lambda *L: (lambda a: a/abs(a).max()*.9)(np.tanh(1.2*(lambda m: m/abs(m).max())(flt(mix(*L), 90))))
    put('swing', [W((P(sw, i), 0, dict(r=1.1, lo=200)), (cut(i, 900+60*i, 3000+150*i, .34), 0), (P(sw, i+9), -7, dict(r=1.5, lo=600, o=.03))) for i in range(9)])
    put('thrust', [W((P(sw, i*2+1), -3, dict(r=1.5, lo=350)), (cut(20+i, 1500, 4600+200*i, .24, 1.3), 0)) for i in range(6)])
    put('whoosh', [W((P(sw, i*3+2), 0, dict(r=.7, lo=80)), (cut(40+i, 420, 1500+90*i, .55), -2), (P(cl, i), -12, dict(r=.8, o=.1))) for i in range(6)])
    rope = [one(f) for f in F(r'(quiver-leather-squeeze|arrow-return|sheath-squeeze)')]; put('net', [fin(mix((P(sw, 3+i), 0, dict(r=.6, lo=80)), (cut(60+i, 500, 1900, .7), -2), (P(rope, i*2), -7, dict(o=.05)), (P(rope, i*2+1), -9, dict(o=.2))), 1.2, 60)[:int(1.1*SR)] for i in range(2)]); put('netHit', [fin(mix((P(cl, i+1), 0, dict(r=.8)), (P(rope, i+5), -3), (P(rope, i+8), -6, dict(o=.12)), (thump(110, 55, .2), -5)), 1.3)[:int(.9*SR)] for i in range(2)])
    put('draw', [fin(mix((P(dr, i), 0, dict(r=.85)), (P(dr, i+3), -8, dict(r=.6))), 1.2, 90) for i in range(3)])
def man(i, r=1, **T):
    """One recorded man is one voice: whole takes, at the pitch he made them, with nothing layered, chopped or echoed. r may shift a man by a few hundredths, no more."""
    A = dict(A='RPG Male Adventurer/', Y='/yelling sounds/', T='vx-takes/e', Z='vx-0ad/actor_human_death_male_death_', L='vx-0ad/voice_latin_civ_civ_male_', S='vx-acted/', O='vx-oculus/VOX')
    for n, L in T.items():
        out = []
        for q in L.split():
            a = one(F(re.escape(A[q[0]]+q[1:])+r'\.')[0], pre=.015, floor=-42, at=.02); a = a if r == 1 else shift(np.stack([a, a], 1), r)[:, 0]
            a = cap(a, {'grunt': .75, 'hurt': 1.15, 'yell': 1.4, 'roar': 2.3, 'die': 2.9, 'vow': 1.6, 'hah': .42, 'strain': 1.7, 'wind': .85, 'cry': 2.7, 'laugh': 1.8}[n], .22); a = flt(a, 85, 12000, 1); a = tail(a, min(.09, len(a)/SR*.3)); a = a/lev(a)*.42   # evened by loudness, so no take jumps out
            m = abs(a).max(); out.append(a if m < .92 else np.tanh(a/m*1.35)/np.tanh(1.35)*.92)
        put(n+(str(i) if i else ''), out)
def voice():
    man(0, hah='Aattack0 Aattack2 Aattack4 Aattack8 Ajump0 Ajump1', grunt='Aattack0 Aattack4 Aattack8 Aattack2 Aattack1 Aattack5 Aattack7', hurt='Ahurt0 Ahurt3 Ahurt4 Ahurt5 Ahurt1 Ahurt2 Ahurt6', yell='Aattackbig2 Aattackbig3 Aattackbig4 Aattack3 Aattack6', roar='Aattackbig0 Aattackbig1 Aattackbig5', cry='Aattackbig0 Aattackbig1 Aattackbig5', die='Adeath1 Adeath0', strain='Ahurt9 Aattack5 Ahurt5', wind='Ahurt7 Ahurt8 Ahurt9')     # an actor who plays a fighter: quick and clear
    pant()
def pant():
    """A tired man's breath: whole breaths cut out of one long recording, in and out together."""
    L = []
    for f in F(r'HMNBrth_MaleBreathing')[:1]:
        a = flt(mono(f), 110, 9000); e = nd.uniform_filter1d(env(a, 60), int(.12*SR)); lo = [k for k in sg.argrelmin(e, order=int(.22*SR))[0] if e[k] < e.max()*.35]; lo = [0]+lo+[len(a)-1]; k = 0
        while k+2 < len(lo):
            q = a[lo[k]:lo[k+2]]; k += 2
            if .7*SR < len(q) < 3.4*SR: n = int(.05*SR); q = q.copy(); q[:n] *= np.linspace(0, 1, n); q = tail(q, .12); q = q/lev(q)*.42; m = abs(q).max(); L.append(q if m < .92 else np.tanh(q/m*1.35)/np.tanh(1.35)*.92)
    put('pant', L[:7])
def men():
    man(1, hah='T10 T02 T15', grunt='T10 T14 T15 T02', hurt='T03 T09 T17 T15 T11', yell='T09 T03 T11 T00', roar='T05 T08 T07', cry='T05 T13 T01 T07 T18', die='T00 T18 T04 T12', strain='T16 T12 T06', wind='T14 T17 T04')                                                      # raw, from the belly
    man(2, .97, hah='Y3grunt4 Y3grunt3 Y3grunt5 Y3yell3', grunt='Y3grunt3 Y3grunt5 Y3yell3 Y3grunt1', hurt='Y3yell12 Y3yell11 Y3yell15 Y3grunt6 Y3grunt2', yell='Y3yell12 Y3yell2 Y3yell15 Y3yell11', roar='Y3yell13 Y3yell10 Y3yell2', cry='Y3yell1 Y3yell10 Y3yell14 Y3yell2', die='Y3yell16 Y3yell10 Y3yell11', strain='Y3grunt6 Y3yell13 Y3grunt2', wind='Y3grunt2 Y3grunt6 Y3grunt4')      # a big chest
    man(3, .98, hah='Z44 Z54 Z53', grunt='Z44 Z45 Z48 Z54 Z56 Z53', hurt='Z47 Z57 Z60 Z61 Z45', yell='Z48 Z47 Z46 Z57', roar='Z49 Z55 Z46', cry='Z49 Z51 Z52 Z55 Z46', die='Z50 Z55 Z46', strain='Z58 Z56 Z59', wind='Z59 Z62 Z60')                                              # through his teeth
    man(4, 1.02, hah='Y1yell15 Y1yell9 Y1yell7 Y1yell16', grunt='Y1yell15 Y1yell16 Y1yell13 Y1yell8 Y1yell9 Y1yell7', hurt='Y1yell6 Y1yell10 Y1yell12 Y1yell4 Y1yell2', yell='Y1yell14 Y1yell12 Y1yell10 Y1yell13', roar='Y1yell11 Y1yell5 Y1yell3', cry='Y1yell3 Y1yell11 Y1yell5 Y1yell4', die='Y1yell5 Y1yell4 Y1yell11', strain='Y1yell8 Y1yell2 Y1yell13', wind='Y1yell1 Y1yell16 Y1yell2')            # young and light
    man(5, .97, hah='SGuard_See_001 SPaladin_Kill_001 SMinion_DiePaladin_001 SHero_Attack_003', grunt='SMinion_Sword_002 SGuard_See_001 SPaladin_Kill_001 SHero_Attack_003', hurt='SMinion_DieSword_001 SMinion_DieImpact_001 SKnight_Kill_001 SMinion_DieSpike_001 SMinion_Bombed_001', yell='SHero_Attack_002 SMinion_Sword_001 SMinion_Attack_002 SKnight_Attack_002', roar='SMinion_Attack_001 SPaladin_Attack_001 SMinion_Attack_002', cry='SPaladin_Attack_001 SMinion_Attack_001 SMinion_Feared_001 SMinion_OnFire_002', die='SGuard_Die_001 SPikeman_Die_001 SKnight_Kill_001', strain='SMinion_DieCrushing_001 SKnight_Die_001 SHero_Die_001', wind='SMinion_DieCrushing_001 SMinion_DiePaladin_001 SMinion_Bombed_001')   # an actor again: big and loud
    man(6, vow='Lfight_1 Lattack_1 Lmarch_1')    # Latin, spoken: I will fight! I attack! I am coming!
def men2():
    man(6, .99, hah='OEfrt_Male01Effort_OS_01 OMale_Male01Hurt_OS_03', grunt='OEfrt_Male01Effort_OS_01 OMale_Male01Hurt_OS_03 OMale_Male01Hurt_OS_01', hurt='OMale_Male01Hurt_OS_01 OMale_Male01Hurt_OS_02 OMale_Male01Hurt_OS_03', yell='OMale_Male01Hurt_OS_02 OMale_Male01Death_OS_01 OMale_Male01Hurt_OS_01', roar='OMale_Male01DeathScream_OS_01 OMale_Male01Death_OS_03', cry='OMale_Male01DeathScream_OS_01 OMale_Male01Death_OS_03', die='OMale_Male01Death_OS_02 OMale_Male01Death_OS_03 OMale_Male01Death_OS_01', strain='OMale_Male01Death_OS_03 OMale_Male01Hurt_OS_02', wind='OMale_Male01Hurt_OS_02 OMale_Male01Hurt_OS_03', laugh='OLaff_Male01Laugh_OS_01 OLaff_Male01Laugh_OS_02')      # rough, from the back of the throat
    man(7, 1.01, hah='OEfrt_Male02Effort_OS_01 OMale_Male02Hurt_OS_02', grunt='OEfrt_Male02Effort_OS_01 OMale_Male02Hurt_OS_01 OMale_Male02Hurt_OS_02', hurt='OMale_Male02Hurt_OS_01 OMale_Male02Hurt_OS_02 OMale_Male02Hurt_OS_03', yell='OMale_Male02Death_OS_01 OMale_Male02Hurt_OS_03 OMale_Male02Death_OS_02', roar='OMale_Male02DeathScream_OS_01 OMale_Male02Death_OS_02', cry='OMale_Male02DeathScream_OS_01 OMale_Male02Death_OS_02', die='OMale_Male02Death_OS_01 OMale_Male02Death_OS_02 OMale_Male02Death_OS_03', strain='OMale_Male02Death_OS_03 OMale_Male02Hurt_OS_03', wind='OMale_Male02Death_OS_03 OMale_Male02Hurt_OS_02', laugh='OLaff_Male02Laugh_OS_01 OLaff_Male02Laugh_OS_02 OLaff_Male02Laugh_OS_03')      # hard and cheerful
def beast():
    P = lambda L, i: L[i % len(L)]; o = lambda pat: [one(f, floor=-34) for f in F(pat)]; cat = o(r'silent_beast_growl|creature_roar_03|grunt_09|rpg_sound_pack.*/burp\.'); bear = o(r'bear_0[12]'); gr = o(r'(Beast or Animal/Growl (1|2)\.|monster_06|growl_0\.)'); org = o(r'ORC (GROWL 2|GRUNT 3)'); mn = o(r'mnstr(7|13|3)\.')
    R = lambda *L: cap(fin(room(mix(*L), -12, .9), 1.8, 34, floor=-38), 2.4, .9)
    put('roarL', [R((P(cat, i), 0, dict(r=1.0)), (P(cat, i+1), -3, dict(r=.72)), (P(org, i), -7, dict(r=.85)), (thump(90, 42, .9, .3), -10)) for i in range(4)]); put('roarB', [R((P(bear, i), 0, dict(r=.62+.05*(i > 1))), (P(org, i), -2, dict(r=.55)), (P(cat, i+2), -5, dict(r=.48)), (thump(80, 36, 1., .3), -8)) for i in range(4)])
    G = lambda *L: cap(fin(mix(*L), 1.6, 34, floor=-36), 1.5, .6); put('growl', [G((P(gr, i), 0, dict(r=.9)), (P(cat, i), -5, dict(r=.55, hi=900, d=1.2))) for i in range(4)]); put('growlB', [G((P(gr, i+1), 0, dict(r=.6)), (P(bear, i), -4, dict(r=.5, hi=800, d=1.3))) for i in range(4)])
    put('yelp', [G((P(mn, i), 0, dict(r=1.15)), (P(cat, i), -4, dict(r=1.35, d=.5))) for i in range(4)])
def props():
    P = lambda L, i: L[i % len(L)]; w = [one(f, floor=-40) for f in F(r'winch - (Marker|Region)')]; cn = [one(f) for f in F(r'coin_drop|handleCoins|item_coins')]; dr = [one(f) for f in F(r'(door_close|doorClose|wood_slam|doorOpen)')]; bk = [one(f) for f in F(r'rpgaudio/Audio/(bookFlip|bookOpen|bookPlace)')]; ph = [one(f) for f in F(KP+'impactPunch_heavy')]; wd = [one(f) for f in F(r'wood_crack_hit.*impactwood')]; st = [one(f) for f in F(r'stones_0')]; hb = [one(f, floor=-30) for f in F(r'heartbeat_(slow|fast)')]; lo = [one(f) for f in F(r'low_frequency_explosion')]
    lib = lambda p: trim(raw(p).mean(1).astype('f8'), floor=-34); kits = os.environ['LIB']
    from kit import DR; loud = [lib(f) for L in DR['giant'] for f in L][::-1][:3]
    put('drum', [fin(room(mix((P(loud, i), 0, dict(r=.8)), (P(ph, i), -8), (thump(100, 44, .5), -4)), -10, 1.1), 1.7, floor=-40) for i in range(3)])
    put('boom', [fin(mix((P(lo, i), 0, dict(hi=1500, d=1.0)), (P(ph, i), -4, dict(r=.6)), (thump(110, 36, .8, .09), 0)), 1.8, 26, floor=-38) for i in range(3)])
    put('heart', [fin(mix((thump(75, 44, .26, .04), 0), (thump(68, 40, .28, .04), -3, dict(o=.24)), (P(ph, 0), -12, dict(r=.5, hi=300)), (P(ph, 1), -15, dict(r=.5, hi=300, o=.24))), 1.4, 26)])
    put('gate', [fin(room(mix((P(w, i), 0, dict(r=.75)), (P(w, i+2), -4, dict(r=.6, o=.5)), (P(st, i), -9, dict(r=.5, o=.1)), (P(dr, i), -1, dict(r=.42, o=1.35, d=.9)), (P(wd, i), -4, dict(r=.6, o=1.37)), (thump(85, 38, .5), -3, dict(o=1.36))), -10, 1.0), 1.6, floor=-38) for i in range(2)])
    put('coin', [fin(mix((P(cn, i), 0, dict(d=.9)), (P(cn, i+1), -5, dict(o=.07, d=.7))), 1.2, 300) for i in range(4)]); put('ui', [fin(mix((P(bk, i), 0, dict(r=1.2, d=.09)), (P(wd, i*2), -4, dict(r=1.5, d=.07, hi=3500))), 1.2, 120) for i in range(3)]); put('paper', [fin(mix((P(bk, i), 0, dict(d=.7)),), 1.1, 120) for i in range(3)])
# --- the stands
FM = {'a': [(760, 90, 1), (1200, 110, .6), (2600, 160, .3)], 'o': [(480, 80, 1), (850, 90, .5), (2500, 160, .14)], 'u': [(340, 70, 1), (760, 90, .3), (2350, 170, .07)], 'e': [(500, 80, 1), (1850, 120, .5), (2550, 160, .3)], 'i': [(310, 60, 1), (2200, 130, .4), (2950, 170, .25)]}
def throat(r, f, pts, dur, rough=.3, breath=.25):
    """One person shouting: pts = [(time, vowel, loudness, pitch factor)...]"""
    n = int(dur*SR); t = np.arange(n)/SR; T = [p[0] for p in pts]; ff = f*np.interp(t, T, [p[3] for p in pts])*(1+.012*np.interp(t, np.arange(0, dur+.06, .05), r.standard_normal(len(np.arange(0, dur+.06, .05))))); ph = np.cumsum(ff/SR)+r.uniform(); x = ph % 1; g = np.where(x < .6, np.sin(x/.6*np.pi)**1.0, 0); g = np.diff(g, prepend=0)*6; g *= 1-rough*(np.sin(np.pi*ph)**2); g = g+r.standard_normal(n)*breath*.12*(.4+g.clip(0))
    A = np.interp(t, T, [p[2] for p in pts]); y = np.zeros(n); vs = [p[1] for p in pts]; sc = r.uniform(.92, 1.1)*(1.13 if f > 230 else 1)
    for v in set(vs):
        w = np.interp(t, T, [1. if q == v else 0. for q in vs]); z = np.zeros(n)
        for F0, B, G in FM[v]: b, a = sg.iirpeak(F0*sc, F0*sc/(B*1.5), fs=SR); z += sg.lfilter(b, a, g)*G
        y += z*w
    y *= A; return y/(np.sqrt((y**2).mean())+1e-9)
def stands(name, dur, fn, n, extra=(), t60=1.9, wet=-3, seed=1, loop=False):
    """n people placed around the arena, near ones dry, far ones all echo."""
    r = np.random.default_rng(seed); N = int((dur+(0 if loop else 2.2))*SR); D, W = np.zeros((N, 2)), np.zeros((N, 2))
    for i in range(n):
        a, t0 = fn(r, i); d = r.uniform(.15, 1); p = r.uniform(-1, 1); a = flt(a, 160, 13000-7000*d); a = a/(np.sqrt((a**2).mean())+1e-9)*(1.25-d); s = a[:, None]*np.array([np.sqrt(.5-.5*p*.9), np.sqrt(.5+.5*p*.9)]); k = int(max(0, t0)*SR)
        for B, g in ((D, 1-d*.6), (W, .4+d)):
            if loop: ix = (np.arange(len(s))+k) % N; np.add.at(B, ix, s*g)
            else: m = min(len(s), N-k); (m > 0) and B.__setitem__(slice(k, k+m), B[k:k+m]+s[:m]*g)
    ir = hall(t60, 17, .03, 7500); w = np.stack([sg.fftconvolve(W[:, c], ir[:, c]) for c in (0, 1)], 1)
    if loop: q = np.zeros((N, 2)); [np.add.at(q, np.arange(i, min(len(w), i+N))-i, w[i:i+N]) for i in range(0, len(w), N)]; w = q
    else: w = w[:N]
    y = D/lev(D.mean(1), 300)+w/lev(w.mean(1), 300)*db(wet)
    for e, g in extra: e = e[:N]; z = np.zeros((N, 2)); z[:len(e)] = e; y += z/lev(z.mean(1), 300)*db(g)
    return y
def yells():
    L = F(r'(/(1yell|2yell|3yell|3grunt)\d+\.|attackbig|victory\d|/yes\d|vx-takes/e\d+\.|slightscream-\d+\.|Painsounds|cheers_1)'); Y = [one(f, floor=-30)[:int(1.8*SR)] for f in L]; return [y for y in Y if len(y) > .18*SR]
def shp(a, c, pts): t = np.arange(len(a))/SR; return a*np.interp(t, [p[0] for p in pts], [p[1] for p in pts])[:, None]*c
def air_eq(a, g=7.): return np.stack([flt(a[:, c], 150, o=1)+(db(g)-1)*flt(a[:, c], 1500, 9000, 1) for c in (0, 1)], 1)
def finc(a, peak=.9, soft=1.5): a = air_eq(a); a = a/np.percentile(abs(a), 99.95); a = np.tanh(a*soft)/np.tanh(soft); k = int(.35*SR); a[-k:] *= np.linspace(1, 0, k)[:, None]; return a/abs(a).max()*peak
def real(pat, t0, dur, r=1.): a = raw(F(pat)[0]).astype('f8'); a = shift(a, r) if r != 1 else a; return a[int(t0*SR):int((t0+dur)*SR)]
def mob(rs, dur, o=0, lo=220):
    """A few hundred people become thousands: the one real crowd, laid over itself from different moments, at different speeds, mirrored."""
    N = int(dur*SR); y = np.zeros((N, 2))
    for i, r in enumerate(rs):
        t = (o+3.1*i) % max(.5, 26.5-dur*r); a = shift(raw(F(CS)[0]).astype('f8')[int(t*SR):int((t+dur*r+.3)*SR)], r)[:N]; a = np.stack([flt(a[:, c], lo) for c in (0, 1)], 1); y[:len(a)] += a[:, ::(-1)**i]/lev(a.mean(1), 300)
    return y/lev(y.mean(1), 300)
CS, AP, FW = 'crowd_shouting_0', 'applause-clapping-church', 'applause_fireworks'
def vowel(a, vs):   # real crowd noise heard through a mouth: turns a mob into one long 'ohhh'
    y = np.zeros_like(a)
    for F0, B, G in FM[vs]:
        b, c = sg.iirpeak(F0, F0/(B*2.2), fs=SR); y += sg.lfilter(b, c, a, axis=0)*G
    return y
def crowd():
    Y = yells(); print('yells', len(Y)); fr = lambda r: r.uniform(120, 250) if r.random() < .82 else r.uniform(240, 380)
    def whis(r, i): d = r.uniform(.3, .8); n = int(d*SR); t = np.arange(n)/n; f = r.uniform(1900, 3100)*(1+.25*np.sin(np.pi*t*r.choice([1, 2]))*r.choice([-1, 1])); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t)**.5, r.uniform(.2, 2.6)
    def ch(r, i):
        if r.random() < .8: a = Y[r.integers(len(Y))]; return shift(np.stack([a, a], 1), r.uniform(1.0, 1.6))[:, 0], abs(r.normal(.05, .7))
        d = r.uniform(.7, 2.2); w = r.random() < .3; return throat(r, fr(r)*r.uniform(1.4, 2.1), [(0, 'u' if w else 'e', 0, .7 if w else .9), (.12, 'u' if w else 'a', 1, 1.0), (d*.6, 'u' if w else r.choice(['a', 'e']), .9, 1.35 if w else 1.06), (d, 'u' if w else 'a', 0, 1.5 if w else .8)], d, .35, .5), abs(r.normal(.05, .35))
    put('cheer', [finc(shp(stands('cheer', 3.4, ch, 170, ((mob((1.0, 1.13), 5.6, 1+4.7*i), 7), (real(AP, 3+7*i, 5.2), 4), (stands('w', 3, whis, 7, (), 1.6, -4, 80+i), -7)), seed=10+i), 1, [(0, .0), (.10, .85), (.45, 1), (2.2, .75), (4.2, .3), (5.6, 0)])) for i in range(4)])
    def oo(r, i): d = r.uniform(.7, 1.5); f = fr(r); return throat(r, f, [(0, 'u', 0, 1.0), (.10, 'o', 1, 1.22), (d*.5, 'o', .9, 1.05), (d, 'u', 0, .72)], d, .25, .5), abs(r.normal(.04, .09))
    put('ooh', [finc(shp(stands('ooh', 1.7, oo, 150, ((vowel(mob((1.0, 1.12), 3.9, 2+5*i), 'o'), 1), (mob((1.0, 1.1), 3.9, 9+4*i), 2)), seed=30+i), 1, [(0, 0), (.07, 1), (.8, .9), (1.7, .45), (3.9, 0)]), soft=1.3) for i in range(4)])
    def bo(r, i): d = r.uniform(1.1, 2.1); f = fr(r)*.95; return throat(r, f, [(0, 'u', 0, .95), (.09, 'u', 1, 1.05), (d*.7, 'u', .9, .97), (d, 'u', 0, .8)], d, .35, .35), abs(r.normal(.1, .35))
    put('boo', [finc(shp(stands('boo', 2.6, bo, 150, ((vowel(mob((.95, 1.05), 4.8, 4+6*i), 'u'), 1), (mob((1.0, 1.08), 4.8, 11+3*i), 3)), seed=40+i), 1, [(0, 0), (.15, 1), (1.8, .9), (3, .4), (4.8, 0)]), soft=1.3) for i in range(2)])
    def said(syl):   # everyone shouts the word together, syllable by syllable
        def fn(r, i):
            f = fr(r); j = r.normal(.05, .034); pts = [(0, syl[0][1], 0, 1)]; end = 0; ks = []
            for t, v, l, p, c in syl: pts += [(t+.012, v, .15, p), (t+.05, v, 1, p*1.04), (t+l*.8, v, .85, p*.98), (t+l, v, .05, p*.94)]; end = t+l; ks.append((t, c))
            y = throat(r, f*1.12, pts+[(end+.05, syl[-1][1], 0, .8)], end+.06, .4, .4); lv = np.sqrt((y**2).mean())
            for t, c in ks:
                if c: m = int(.045*SR); k = int(t*SR); z = flt(r.standard_normal(m), *{'t': (2500, 9000), 'g': (900, 2600), 'k': (1200, 4000), 'm': (0, 400), 'l': (0, 500)}[c])*np.hanning(m); y[k:k+m] += (z/lev(z, 10)*lv*.9)[:len(y[k:k+m])]
            return y, j
        return fn
    W = {'iugula': [(0, 'i', .10, 1.05, ''), (.10, 'u', .20, 1.08, ''), (.33, 'u', .20, 1.0, 'g'), (.56, 'a', .46, .92, 'l')], 'mitte': [(0, 'i', .26, 1.08, 'm'), (.36, 'e', .52, .94, 't')]}
    for k, w in W.items(): put(k, [finc(stands(k, 1.1, said(w), 160, ((mob((1.0, 1.15, 1.3), 2.2, 4+5*i), -7),), 1.5, -5, 50+i), soft=1.4) for i in range(2)])
    L4 = [(o+t, v, l, p, c) for o in (0, 1.25) for t, v, l, p, c in ((0, 'e', .24, 1.05, 'l'), (.28, 'a', .2, 1.0, ''), (.52, 'e', .44, .94, 'g'))]; put('chant', [finc(stands('chant', 2.6, said(L4), 160, ((mob((1.0, 1.15, 1.3), 3.4, 8+5*i), -7),), 1.6, -5, 60+i), soft=1.4) for i in range(2)])
    ph = [one(f) for f in F(KP+'impactPunch_heavy|impactWood_heavy|impactPlank_medium')]
    def sm(r, i): a = ph[r.integers(len(ph))]; return shift(np.stack([a, a], 1), r.uniform(.5, .95))[:, 0], abs(r.normal(.03, .03))
    put('stomp', [finc(stands('stomp', .5, sm, 150, (), 1.3, -5, 70+i), soft=1.8) for i in range(3)])
def beds():
    """Endless crowd: a low murmur of thousands, and the full roar over it."""
    def loop(a, n, x): a = a[:n+x].copy(); k = np.linspace(0, 1, x)[:, None]; y = a[:n].copy(); y[:x] = a[:x]*np.sqrt(k)+a[n:n+x]*np.sqrt(1-k); return y
    Y = yells(); D = 17; N = D*SR; X = 2*SR; src = raw(F(CS)[0]).astype('f8'); fw = real(FW, 5, 40); ap = real(AP, 2, 34); r0 = np.random.default_rng(3)
    def cut(a, t, r): b = shift(a, r); k = int(t*SR); b = np.concatenate([b]*4)[k:k+N+X]; return loop(b, N, X)
    def flat(a, s=1.5): e = np.sqrt(nd.uniform_filter1d((a**2).mean(1), int(s*SR), mode='wrap').clip(0))[:, None]; return a/(e+1e-6)
    def talk(r, i): d = r.uniform(.4, 1.6); f = r.uniform(95, 190) if r.random() < .75 else r.uniform(190, 260); k = max(2, int(d/.17)); return throat(r, f, [(0, 'o', 0, 1)]+[(d*(q+.5)/k, r.choice(list('aeoiu')), r.uniform(.2, 1), r.uniform(.88, 1.16)) for q in range(k)]+[(d, 'e', 0, .85)], d, .25, .4), r.uniform(0, D)
    def yl(r, i): a = Y[r.integers(len(Y))]; return shift(np.stack([a, a], 1), r.uniform(.95, 1.4))[:, 0], r.uniform(0, D)
    far = lambda a, hi: np.stack([flt(a[:, c], 90, hi) for c in (0, 1)], 1)
    def bed(rs, o): a, b = mob(rs, 11, o), mob(rs[::-1], 11, o+6); k = np.sqrt(np.linspace(0, 1, X))[:, None]; m = np.concatenate([a[:-X], a[-X:]*k[::-1]+b[:X]*k, b[X:]]); return loop(m, N, X) if len(m) >= N+X else (_ for _ in ()).throw(ValueError('bed too short'))
    mur = far(flat(bed((1.0, 1.07), 0)), 9000); m2 = stands('talk', D, talk, 320, (), 1.7, 0, 5, True); mur = mur/lev(mur.mean(1), 400)+m2/lev(m2.mean(1), 400)*db(-15)
    ro = flat(bed((1.0, 1.12), 2)); r2 = stands('yl', D, yl, 260, (), 2.0, 1, 6, True); ro = ro/lev(ro.mean(1), 400)+r2/lev(r2.mean(1), 400)*db(-3)+flat(cut(ap, 0, 1.))/lev(flat(cut(ap, 0, 1.)).mean(1), 400)*db(-7)
    w = raw(F('wind background noise 2')[0]).astype('f8'); w = far(loop(w[:14*SR+X], 14*SR, X), 3500); w = np.stack([flt(w[:, c], 60) for c in (0, 1)], 1)
    for k, a in (('murmur', mur), ('roarbed', ro), ('wind', w)): a = a if k == 'wind' else air_eq(np.concatenate([a[-SR:], a]), 5. if k == 'murmur' else 8.)[SR:]; a = a/np.percentile(abs(a), 99.9)*.8; put(k, [np.tanh(a*1.2)/np.tanh(1.2)])
GROUPS = dict(steel=steel, body=body, arms=arms, air=air, voice=voice, men=men, men2=men2, beast=beast, props=props, crowd=crowd, beds=beds)
def mp3(x, name, *a): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1] if x.ndim > 1 else 1), '-i', '-', '-c:a', 'libmp3lame', *a, '-map_metadata', '-1', name], input=x.astype('f4').tobytes(), check=True); return os.path.getsize(name)
MEN = re.compile(r'((grunt|hurt|yell|roar|die|hah|strain|wind|cry)[1-5]|vow6)\.'); MEN2 = re.compile(r'(grunt|hurt|yell|roar|die|hah|strain|wind|cry|laugh)[67]\.')
def pack(work, out, js):
    """One file per kind, one after another, with a click at .1 s so the game can tell where the codec moved everything."""
    T = {}; Z = {}
    for f in sorted(glob.glob(work+'/*.npz')): z = np.load(f); Z.update({k: z[k] for k in z.files})
    for sheet, want in (('hits', lambda k, a: a.ndim == 1 and not MEN.match(k) and not MEN2.match(k)), ('men', lambda k, a: a.ndim == 1 and bool(MEN.match(k))), ('men2', lambda k, a: a.ndim == 1 and bool(MEN2.match(k))), ('crowd', lambda k, a: a.ndim == 2 and len(a) < 9*SR)):
        ks = sorted((k for k, a in Z.items() if want(k, a)), key=lambda k: (k.split('.')[0], int(k.split('.')[1]))); st = 1 if sheet != 'crowd' else 2; S = [np.zeros((int(.3*SR), st))]; S[0][int(.1*SR)] = .9; p = len(S[0]); t = {}
        for k in ks: a = Z[k].reshape(-1, st); t.setdefault(k.split('.')[0], []).append([round(p/SR, 4), round(len(a)/SR, 3)]); S += [a, np.zeros((int(.06*SR), st))]; p += len(a)+int(.06*SR)
        n = mp3(np.concatenate(S), f'{out}/{sheet}.mp3', *(('-b:a', '128k') if st == 1 else ('-q:a', '3'))); T[sheet] = t; print(sheet, f'{p/SR:.0f}s {n/1e6:.2f} MB', {k: len(v) for k, v in t.items()})
    from kit import save
    L = {}
    for k, a in Z.items():
        if a.ndim == 2 and len(a) >= 9*SR: k = k.split('.')[0]; n = save(f'{out}/{k}.mp3', a, True, 4); L[k] = round(len(a)/SR, 5); print(k, f'{n/1e6:.2f} MB')
    open(js, 'w').write('// Made by tools/audio/sfx.py: where each take starts and how long it lasts, in seconds.\nexport const SHEETS = '+json.dumps(T, separators=(',', ':'))+';\nexport const BEDS = '+json.dumps(L)+';\n')
if __name__ == '__main__':
    if sys.argv[1] == 'pack': pack(*sys.argv[2:5])
    else:
        GROUPS[sys.argv[2]](); d = {f'{k}.{i}': a.astype('f4') for k, L in OUT.items() for i, a in enumerate(L)}; os.makedirs(sys.argv[3], exist_ok=True); np.savez(f'{sys.argv[3]}/{sys.argv[2]}.npz', **d)
        for k, L in OUT.items(): print(f'{k:8s}', len(L), 'takes, seconds', ' '.join(f'{len(a)/SR:.2f}' for a in L))
