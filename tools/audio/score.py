"""The score. One theme, 'Sine Missione', runs through everything: first alone on a reed pipe, then on horns, then with the whole arena.
   python3 score.py <piece> <out folder>      (LIB, IDX, CHO and SHO say where the recordings are; see README.md)"""
import sys, os, glob
from kit import *
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '5': (0, 7), 's4': (0, 5, 7), 's2': (0, 2, 7), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10), 'M7': (0, 4, 7, 11), 'dim': (0, 3, 6)}
def ch(name):
    i = 2 if len(name) > 1 and name[1] in '#b' and name[1:2] != '' else 1; r = nn(name[:i]+'0')-12; return r % 12, QUAL[name[i:]]
def tones(name, lo, hi):
    r, q = ch(name); return [m for m in range(lo, hi+1) if (m-r) % 12 in [x % 12 for x in q]]
def root(name, lo): r, _ = ch(name); return lo+(r-lo) % 12
def voice(name, lo, hi, n):
    t = tones(name, lo, hi); return [t[round(i*(len(t)-1)/max(1, n-1))] for i in range(n)] if len(t) >= n else t
def pad(s, prog, st, beats, vel=.55, k=('vcs', 'va', 'vn'), swell=None, start=0, top=79):
    for i, c in enumerate(prog):
        b = start+i*beats
        if 'vcs' in k: r = root(c, 38); s.note('vcs', r, b, beats*1.03, vel, st, swell=swell); s.note('vcs', r+7 if (r+7) % 12 in [(ch(c)[0]+x) % 12 for x in ch(c)[1]] else r+12, b, beats*1.03, vel, st, swell=swell)
        if 'va' in k:
            for m in voice(c, 55, 67, 2): s.note('va', m, b, beats*1.03, vel, st, swell=swell)
        if 'vn' in k:
            for m in voice(c, 67, top, 2): s.note('vn', m, b, beats*1.03, vel, st, swell=swell)
def boom(s, beat, st, g=1., f=(82, 38), d=1.1):
    n = int(d*SR); t = np.arange(n)/SR; fr = f[1]+(f[0]-f[1])*np.exp(-t/.07); a = np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t/(d*.32))*np.clip(t/.002, 0, 1); a = np.tanh(a*1.6); s.add('sub', np.stack([a, a], 1), beat, st, .42*g)
SHO = sorted(glob.glob(os.environ.get('SHO', '')+'/*')) if os.environ.get('SHO') else []
def shout(s, beat, st, vel=1., n=7, rate=(.8, 1.0)):
    """A rank of men shouting on the beat."""
    if not SHO: return
    for i in range(n):
        a = raw(SHO[s.rg.integers(len(SHO))]); a = a.mean(1); m = abs(a); on = np.argmax(m > m.max()*.2); a = a[max(0, on-200):int(on+.6*SR)]; a = shift(np.stack([a, a], 1), s.rg.uniform(*rate)); a = a/(np.sqrt((a**2).mean())+1e-9)*.08*vel; a *= np.clip((len(a)-np.arange(len(a)))/(.15*SR), 0, 1)[:, None]; p = s.rg.uniform(-.8, .8); s.add('shout', a*np.array([np.sqrt(1-p), np.sqrt(1+p)]), beat+s.rg.uniform(-.02, .03)/s.bt, st)
TH = 'D4:2 A4:2 Bb4:1.5 A4:.5 G4:1 A4:1 F4:3 G4:1 A4:4 D5:3 C5:.5 Bb4:.5 A4:2 G4:1 F4:1 '
END1, END2 = 'G4:2 Eb4:1 F4:1 D4:4', 'G4:2 F4:1 E4:1 A4:4'
THC = ['Dm', 'Gm', 'F', 'Am', 'Bb', 'F', 'Eb', 'Dm']; THC2 = THC[:6]+['Gm', 'A']
def brass(s, mel, b0, st, vel=.85, tr=0, low=True, trump=False):
    s.line('hn', mel, b0, st, vel, tr=tr); s.line('hn', mel, b0, st, vel*.9, tr=tr, det=6)
    if low: s.line('otb', mel, b0, st, vel, tr=tr-12); s.line('tb', mel, b0, st, vel*.9, tr=tr-12, det=-5)
    if trump: s.line('tp', mel, b0, st, vel*.85, tr=tr)
def lowbrass(s, prog, st, beats, vel=.7, start=0, swell=None, short=False):
    for i, c in enumerate(prog):
        b = start+i*beats; r = root(c, 34)
        if short: s.note('tust', r, b, .5, vel, st); s.note('tbst', r+12, b, .5, vel, st); s.note('tbst', r+19, b, .5, vel, st)
        else: s.note('tu', r, b, beats, vel, st, swell=swell); s.note('tb', r+12, b, beats, vel, st, swell=swell); s.note('otb', min(65, r+19), b, beats, vel, st, swell=swell)
def chor(s, prog, st, beats, vel=.8, start=0, vow='ah', hi=False, hard=0., swell=None):
    for i, c in enumerate(prog):
        b = start+i*beats; v = [root(c, 45)]+voice(c, 52, 64, 2)+(voice(c, 67, 76, 2) if hi else [])
        for m in v: s.sing(m, b, beats*.98, vel, vow, st, hard, swell=swell)

# --- weight: what turns a tune into a threat
def troop(s, beat, st, v=1., rates=(.6, .74, .9), low=None):
    """Several men on several big drums, never quite together: one of them alone is only a drum."""
    s.kick.append((beat*s.bt, v))
    for j, r in enumerate(rates): s.hit('giant', beat+(.011*j)/s.bt, v*(1-.12*j), st, rate=r, g='slam', pan=(0, -.45, .45)[j % 3])
    s.hit('bd', beat, v, st, rate=.76, g='slam')
    if low: n = int(.34*SR); t = np.arange(n)/SR; f = 440*2**((low-69)/12); a = np.tanh(np.sin(2*np.pi*(f*t+(60/(2*np.pi))*.05*(1-np.exp(-t/.02))))*2.2)*np.exp(-t/.16)*np.clip(t/.002, 0, 1); s.add('sub', np.stack([a, a], 1), beat, st, .34*v)   # the drum's own note, tuned to the chord
def power(s, m, beat, dur, st, v=.95):
    """A bare fifth through the same torn speaker as the riff: it growls an octave below itself."""
    for k in (7, 12): s.note('vcspic' if m+k > 47 else 'cbspic', m+k, beat, dur, v*.85, st, g='grind', det=7 if k == 7 else -7)
def tune(mel):   # (note, beat, length) of a written line
    b = 0
    for w in mel.split():
        p, d = w.rstrip('!').split(':')
        if p != '-': yield nn(p.split('+')[0]), b, float(d)
        b += float(d)
def under(s, mel, at, prog, bpb, st, vel=.8, ks=('hn', 'tp')):
    """A second voice below the tune, always a note of the chord: two horns arguing are bigger than four agreeing."""
    for m, b, d in tune(mel):
        if d < .9: continue
        c = [x for x in tones(prog[int((at*bpb+b)//bpb) % len(prog)], m-9, m-3)]
        if c: [s.note(k, c[-1], at*bpb+b, d*1.01, vel, st) for k in ks]
def ranks(s, mel, at, bpb, st, vel=.9, tr=0, vow='ah', hard=.5):
    """The men take up the tune."""
    for m, b, d in tune(mel):
        for o in (0, -12):
            q = m+tr+o
            while q > 74: q -= 12
            s.sing(q, at*bpb+b, max(.35, d*.98), vel, vow, st, hard)
def climb(s, prog, bpb, grid, frm, st, vel=.62):
    """Violas and second violins that never stop running."""
    for b in range(frm, len(prog)):
        t = tones(prog[b], 57, 76); n = bpb*grid
        for i in range(n): s.note('vaspic', t[(0, 2, 1, 3, 2, 4, 3, 1, 0, 3, 2, 4, 1, 3, 2, 5)[i % 16] % len(t)], b*bpb+i/grid, .9/grid, vel+(.25 if i % grid == 0 else -.12)+.1*(b % 4)/3, st)
def braam(s, c, beat, dur, st, v=1.):
    r = root(c, 29)
    for k, m in (('tu', r), ('tb', r+12), ('otb', r+12), ('otb', r+19), ('cbtrem', r)): s.note(k, m, beat, dur, v, st, swell=(1, .8, .35))
def halt(s, c, beat, bpb, st, v=1.):
    """The last half bar before a new section: everybody stops dead, then the whole battery falls downstairs."""
    h = bpb/2; troop(s, beat+h-.5, st, v, low=root(c, 33)); n = max(4, int(round(h*4)))
    for i in range(n):
        f = i/(n-1); t = beat+h+i*h/n; s.hit('tenl', t, .45+.5*f, st, pan=.3); s.hit('tomh', t, .5+.45*f, st, pan=-.6+1.2*f)
        if i % 2 == 0 or f > .6: s.hit('giant', t, .5+.5*f, st, rate=.8+.25*f)
    shout(s, beat+bpb-1, st, 1.1, 12, (.72, .95)); s.hit('swell2', beat+bpb, 1, st)
def rise(s, bars, bpb):
    """Eight bars at a time: come in low, climb, and let the last eight stand tallest."""
    s.arc = []; n = bars//8
    for k in range(n): a = .74+.16*k/max(1, n-1)*(1 if n > 1 else 0)+(.12 if k == n-1 else 0); s.arc += [(k*8*bpb, a), ((k*8+3.9)*bpb, a+.03), ((k*8+4)*bpb, a+.14), ((k*8+7.98)*bpb, a+.22)]

def harena():
    """The provinces. 4/4, driving: galloping cellos and tresillo drums, then anvil and war drums, then the theme."""
    s = Song(140, 4, 32, ('a', 'b', 'c'), 11)
    P = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Eb', 'A']+THC+['Dm', 'Eb', 'Dm', 'Eb', 'Gm', 'Bb', 'Eb', 'A']+THC2
    acc = (0, 3, 6, 8, 11, 14)
    for b, c in enumerate(P):
        B = b*4; sec = b//8; r = root(c, 38); f = r+7; m3 = [x for x in tones(c, r+1, r+5)][:1] or [r+3]; cm = c.endswith('m')
        pat = [r, None, r, r, f, None, r, r, r+12, None, r, r, f, m3[0], r, r] if b % 2 == 0 else [r, None, r, r, f, None, r, r, m3[0], None, r, r, f, m3[0], r+(1 if cm and r % 12 == 2 else 2), r]
        for i, m in enumerate(pat):
            if m: s.note('vcspic', m, B+i/4, .22, .92 if i in acc else .5, 'a'); (b % 8 == 7 and i > 7) or (s.note('vcspic', m-12 if m > 45 else m, B+i/4, .34 if i in acc else .2, .95 if i in acc else .55, 'b', g='grind'), i in acc and power(s, m-12 if m > 45 else m, B+i/4, .34, 'b'))
        for i, v in ((0, 1.), (6, .8), (8, .85))+(((13, .7), (14, .8)) if b % 4 == 3 else ()): troop(s, B+i/4, 'b', v, low=root(c, 33) if v > .84 else None)
        for i in acc: s.note('cbspic', root(c, 28 if root(c, 28) > 27 else 40), B+i/4, .3, .85 if i in (0, 8) else .62, 'a')
        s.note('cb', root(c, 33), B, 4, .45, 'a')
        for i in range(16):                                   # hand drums: the pulse that never stops
            v = {0: .95, 3: .8, 6: .85, 8: .7, 11: .8, 14: .75}.get(i, .3 if i % 2 == 0 else .18); s.hit('frame' if i in acc else 'framem', B+i/4, v, 'a', pan=.15)
            if i in (2, 5, 10, 13) or (b % 4 == 3 and i > 10): s.hit('darb', B+i/4, .5+.03*i, 'a', pan=-.4)
        s.hit('bd', B, .7, 'a')
        # b: war drums, anvil, violas, horns' answer
        for i, v in ((0, 1), (3, .6), (6, .8), (10, .75), (12, .9 if b % 2 else .55), (14, .7 if b % 2 else 0)):
            if v: s.hit('giant', B+i/4, v, 'b')
        if sec != 2:
            for i in range(16): s.hit('tenl', B+i/4, .8 if i in acc else .28, 'b', pan=.3)
        else:
            for i in (4, 5, 6, 7, 12, 13, 14, 15): s.hit('gstick', B+i/4, .45+.08*(i % 4), 'b', pan=-.3)
        for i in (1, 3): s.hit('anvil', B+i, .75 if i == 3 else .55, 'b')
        for i in range(8): s.hit('tamb', B+i/2, .5 if i % 2 else .25, 'b', pan=-.3)
        if b % 8 == 7:
            halt(s, c, B, 4, 'b')
        t = voice(c, 55, 70, 4); ar = [0, 1, 2, 1, 3, 1, 2, 1]*2
        for i in range(16): s.note('vaspic', t[ar[i]], B+i/4, .2, .8 if i in acc else .42, 'b')
        s.timp(root(c, 40), B, .9, 'b'); s.timp(root(c, 40), B+2.75, .6, 'b')
        if sec in (0, 2): lowbrass(s, [c], 'b', 4, .85, B, short=True); s.note('tust', root(c, 34), B+1.5, .4, .7, 'b'); s.note('tbst', root(c, 46), B+1.5, .4, .7, 'b')
        else: lowbrass(s, [c], 'b', 4, .55, B, swell=(1, .55, .75))
        if b % 8 == 0: s.hit('crash', B, .8, 'b'); boom(s, B, 'b', .8); braam(s, c, B, 6, 'b')
    climb(s, P, 4, 4, 8, 'b'); rise(s, 32, 4); under(s, TH+END1, 8, P, 4, 'c', .8, ('hn',)); under(s, TH+END2, 24, P, 4, 'c', .85); ranks(s, TH+END2, 24, 4, 'c', 1); s.line('vn', TH+END2, 96, 'c', .9, tr=12)
    s.line('hnst', 'D4:.75! D4:.75 A4:.5! -:2 D4:.75! D4:.75 A4:.5! C5:1! -:1 Bb4:.75! Bb4:.75 F4:.5 -:2 C5:.75! C5:.75 G4:.5 E4:1 -:1', 0, 'b', .75)
    # c: the theme, the choir, the cymbals
    chor(s, P[:8], 'c', 4, .7, 0, 'oh', swell=(.5, 1, .8)); s.line('tb', 'D4:3 C4:1 D4:4 F4:3 D4:1 E4:4 D4:3 C4:1 A3:4 Bb3:3 G3:1 C#4:4', 0, 'c', .8); s.line('hn', 'D4:3 C4:1 D4:4 F4:3 D4:1 E4:4 D4:3 C4:1 A4:4 G4:3 Eb4:1 E4:4', 0, 'c', .85)
    brass(s, TH+END1, 32, 'c', .92); chor(s, THC, 'c', 4, .85, 32, 'ah'); pad(s, THC, 'c', 4, .7, ('va', 'vn'), start=32)
    for i in range(8):                                        # call and answer: men against brass
        B = 64+i*4; c = P[16+i]
        for o in (0, 1.5): lowbrass(s, [c], 'c', 1.4, .95, B+o)
        for m in voice(c, 50, 69, 4): s.sing(m, B+(0 if i % 2 else 0), 1.3, 1, 'eh', 'c', .7); s.sing(m, B+1.5, 1.3, 1, 'ah', 'c', .7)
        shout(s, B+3, 'c', .9, 8)
        for j in range(16): s.note('vnspic', tones(c, 67, 84)[(j*2) % len(tones(c, 67, 84))], B+j/4, .2, .45+.03*j, 'c')
    brass(s, TH+END2, 96, 'c', 1, trump=True); chor(s, THC2, 'c', 4, 1, 96, 'ah', True, .3); pad(s, THC2, 'c', 4, .85, ('va', 'vn'), start=96, top=82)
    for b in (0, 32, 48, 64, 96, 112): s.hit('crash', b, .95, 'c')
    for b in (32, 64, 96, 128): s.hit('swell2', b, .9, 'c'); s.timp(45, b-2, .8, 'c', roll=2)
    s.hit('gong', 96, .8, 'c')
    return s, dict(lufs=-14.6, trim=dict(slam=2, low=1, sub=2.5, grind=1.5, va=1, timp=1))

def ferrum():
    """The cities. 12/8 in C minor: a triplet war-gallop with the theme swung across it."""
    s = Song(148, 4, 32, ('a', 'b', 'c'), 21); T = 1/3
    A = ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Eb', 'Db', 'G']; TC = ['Cm', 'Fm', 'Eb', 'Gm', 'Ab', 'Eb', 'Db', 'Cm']; TC2 = TC[:6]+['Fm', 'G']; P = A+TC+['Cm', 'Db', 'Cm', 'Db', 'Fm', 'Ab', 'Db', 'G']+TC2
    for b, c in enumerate(P):
        B = b*4; sec = b//8; r = root(c, 36); f = r+7
        for q in range(4):
            seq = [(r, r, r), (f, r, r), (r+12, f, r), (f, r+3 if c.endswith('m') else r+4, r)][q]
            for i, m in enumerate(seq): s.note('vcspic', m, B+q+i*T, .28, (.92, .4, .6)[i], 'a'); (b % 8 == 7 and q > 1) or (s.note('vcspic', m-12 if m > 43 else m, B+q+i*T, (.4, .22, .3)[i], (.95, .5, .65)[i], 'b', g='grind'), i == 0 and power(s, m-12 if m > 43 else m, B+q, .42, 'b'))
            if q % 2 == 0: troop(s, B+q, 'b', .95-.05*q, low=root(c, 33)); q and troop(s, B+q+2*T, 'b', .7)
            s.note('cbspic', root(c, 28), B+q, .4, .85 if q in (0, 2) else .6, 'a'); s.note('cbspic', root(c, 28), B+q+2*T, .25, .5, 'a')
            for i in range(3): s.hit('frame' if i == 0 else 'framem', B+q+i*T, ((.95, .7, .85, .7)[q], .2, .55)[i], 'a', pan=.15)
            if q % 2: s.hit('darb', B+q+T, .5, 'a', pan=-.4); s.hit('darb2', B+q+2*T, .6, 'a', pan=-.4)
        s.note('cb', root(c, 31), B, 4, .45, 'a'); s.hit('bd', B, .7, 'a'); s.hit('log', B+2+2*T, .5, 'a', pan=.4)
        for q, i, v in ((0, 0, 1), (0, 2, .6), (1, 0, .7), (2, 0, .9), (2, 2, .6), (3, 0, .75), (3, 1, .5), (3, 2, .65)): s.hit('giant', B+q+i*T, v*(1 if b % 2 or q < 3 else .8), 'b')
        for i in range(12): s.hit('tenl', B+i*T, (.75, .25, .45)[i % 3], 'b', pan=.3)
        s.hit('anvil', B+1, .6, 'b'); s.hit('anvil', B+3, .8, 'b'); s.timp(root(c, 41), B, .9, 'b'); s.timp(root(c, 41), B+1+2*T, .6, 'b')
        t = voice(c, 55, 70, 4)
        for i in range(12): s.note('vaspic', t[(0, 1, 2, 3, 2, 1)[i % 6]], B+i*T, .26, (.8, .4, .5)[i % 3], 'b')
        if sec in (0, 2):
            for o in (0, 2*T, 2): lowbrass(s, [c], 'b', .5, .85 if o == 0 else .7, B+o, short=True)
        else: lowbrass(s, [c], 'b', 4, .55, B, swell=(1, .55, .75))
        if b % 8 == 7:
            halt(s, c, B, 4, 'b')
        if b % 8 == 0: s.hit('crash', B, .8, 'b'); boom(s, B, 'b', .8); braam(s, c, B, 6, 'b')
        if sec == 2: shout(s, B+1, 'b', .8, 7); shout(s, B+3, 'b', .9, 7)
    M = 'C4:2 G4:2 Ab4:1.667 G4:.333 F4:1 G4:1 Eb4:3 F4:1 G4:4 C5:3 Bb4:.667 Ab4:.333 G4:2 F4:1 Eb4:1 '
    climb(s, P, 4, 3, 8, 'b'); rise(s, 32, 4); Z = M+'F4:2 Eb4:1 D4:1 G4:4'; under(s, M+'F4:2 Db4:1 Eb4:1 C4:4', 8, P, 4, 'c', .8, ('hn',)); under(s, Z, 24, P, 4, 'c', .85); ranks(s, Z, 24, 4, 'c', 1); s.line('vn', Z, 96, 'c', .9, tr=12)
    s.line('hn', 'C4:1.667! G4:.333 C5:2 -:4 C4:1.667! Eb4:.333 Ab4:2 Bb4:4 C4:1.667! G4:.333 C5:2 Bb4:4 Ab4:3 F4:1 G4:4', 0, 'c', .85); s.line('otb', 'C3:1.667! G3:.333 C4:2 -:4 C3:1.667! Eb3:.333 Ab3:2 Bb3:4 C3:1.667! G3:.333 C4:2 Bb3:4 Ab3:3 F3:1 G3:4', 0, 'c', .85)
    chor(s, A, 'c', 4, .65, 0, 'oh', swell=(.5, 1, .8)); brass(s, M+'F4:2 Db4:1 Eb4:1 C4:4', 32, 'c', .92); chor(s, TC, 'c', 4, .85, 32); pad(s, TC, 'c', 4, .7, ('va', 'vn'), start=32)
    for i in range(8):
        B = 64+i*4; c = P[16+i]
        for m in voice(c, 48, 67, 4): s.sing(m, B, .6, 1, 'ah', 'c', .8); s.sing(m, B+2*T, .9, 1, 'ah', 'c', .8); s.sing(m, B+2, 1.7, 1, 'oh', 'c', .7)
        s.line('hn', f'{"C5" if i%2==0 else "Db5"}:.667! {"G4" if i%2==0 else "Ab4"}:1.333', B, 'c', .95)
        tt = tones(c, 67, 86)
        for j in range(12): s.note('vnspic', tt[(j*2) % len(tt)], B+j*T, .26, .45+.04*j, 'c')
    brass(s, M+'F4:2 Eb4:1 D4:1 G4:4', 96, 'c', 1, trump=True); chor(s, TC2, 'c', 4, 1, 96, 'ah', True, .3); pad(s, TC2, 'c', 4, .85, ('va', 'vn'), start=96, top=82)
    for b in (0, 32, 48, 64, 96, 112): s.hit('crash', b, .95, 'c')
    for b in (32, 64, 96, 128): s.hit('swell2', b, .9, 'c'); s.timp(43, b-2, .8, 'c', roll=2)
    s.hit('gong', 96, .8, 'c')
    return s, dict(lufs=-14.6, trim=dict(slam=2, low=1, sub=2.5, grind=1.5, va=1, timp=1))

def imperator():
    """Champions, Rome and the emperor. A colossal 3/4 with the water organ that really played at the games, and full choir."""
    s = Song(185, 3, 48, ('a', 'b', 'c'), 31)
    A = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A']; Bp = ['Dm', 'C', 'Bb', 'F', 'Gm', 'Dm', 'Eb', 'A']; F_ = ['Fm', 'Fm', 'Db', 'Eb', 'Fm', 'Ab', 'Gb', 'C']; P = A+Bp+F_+F_+Bp[:6]+['Eb', 'Eb']+['Dm', 'Bb', 'Gm', 'Eb', 'Dm', 'Gm', 'A', 'A']
    for b, c in enumerate(P):
        B = b*3; r = root(c, 36); f = r+7; e = 1/2; sec = b//8; cm = 3 if c.endswith('m') else 4
        for i, m in enumerate((r, r+12, f, r+12, r+cm+12 if r < 41 else f, r+12) if b % 2 == 0 else (r, f, r+12, f, r+cm, f)): s.note('vcspic', m, B+i*e, .4, .92 if i in ((0, 3) if b % 2 else (0, 2, 4)) else .5, 'a')
        s.note('cbspic', root(c, 28), B, .5, .9, 'a'); s.note('cbspic', root(c, 28), B+(1.5 if b % 2 else 2), .4, .65, 'a'); s.note('cb', root(c, 31), B, 3, .5, 'a')
        for i in range(6): s.hit('frame' if i in ((0, 3) if b % 2 else (0, 2, 4)) else 'framem', B+i*e, (.95, .3, .6, .7, .6, .35)[i], 'a', pan=.15)
        for i in range(6): (b % 8 == 7 and i > 2) or (s.note('vcspic', r, B+i*e, .45, .95 if i in ((0, 3) if b % 2 else (0, 2, 4)) else .5, 'b', g='grind'), i in ((0, 3) if b % 2 else (0, 2, 4)) and power(s, r, B+i*e, .5, 'b'))
        troop(s, B, 'b', 1, low=root(c, 33)); troop(s, B+(1.5 if b % 2 else 2), 'b', .75)
        s.hit('bd', B, .8, 'a')
        if b % 4 == 3: s.hit('darb', B+2, .6, 'a', pan=-.4); s.hit('darb', B+2.5, .7, 'a', pan=-.4)
        for i, v in (((0, 1), (3, .75), (5, .6)) if b % 2 else ((0, 1), (2, .65), (4, .8))): s.hit('giant', B+i*e, v, 'b')
        for i in range(6): s.hit('tenl', B+i*e, (.8, .25, .5, .6, .5, .35)[i], 'b', pan=.3); s.hit('tenl', B+i*e+.25, .18, 'b', pan=.3)
        s.hit('anvil', B+(1.5 if b % 2 else 2), .7, 'b'); s.timp(root(c, 40), B, .95, 'b'); s.timp(root(c, 40), B+2, .6, 'b')
        t = voice(c, 57, 74, 4)
        for i in range(12): s.note('vaspic', t[(0, 1, 2, 3, 2, 1)[i % 6]], B+i*.25, .22, .75 if i % 4 == 0 else .4, 'b')
        lowbrass(s, [c], 'b', 3, .7, B, swell=(1, .6, .7)) if b % 2 == 0 else lowbrass(s, [c], 'b', 1, .85, B, short=True)
        if b % 8 == 7:
            halt(s, c, B, 3, 'b')
        if b % 8 == 0: s.hit('crash', B, .85, 'b'); boom(s, B, 'b', .9); braam(s, c, B, 5.5, 'b')
        for m in voice(c, 48, 72, 5): s.note('org', m, B, 3.02, .7, 'c')                                                    # hydraulis
        s.note('pped', root(c, 26), B, 3.02, .7, 'c', g='org')
    chor(s, A, 'c', 3, .8, 0, 'oh', swell=(.6, 1, .85)); s.line('hn', 'D4:3 E4:2 F4:1 F4:3 D4:3 Bb4:3 A4:2 G4:1 A4:6', 0, 'c', .9); s.line('otb', 'D3:3 E3:2 F3:1 F3:3 D3:3 Bb3:3 A3:2 G3:1 A3:6', 0, 'c', .9)
    M = 'D4:2 A4:1 C5:2 G4:1 Bb4:2 A4:1 A4:3 G4:2 Bb4:1 A4:2 F4:1 G4:2 Eb4:1 E4:3'
    climb(s, P, 3, 4, 8, 'b'); rise(s, 48, 3); under(s, M, 8, P, 3, 'c', .8, ('hn',)); W = 'D4:2 A4:1 C5:2 G4:1 Bb4:2 A4:1 C5:3 D5:3 A4:3 Bb4:6'; under(s, W, 32, P, 3, 'c', .9); ranks(s, W, 32, 3, 'c', 1); s.line('vn', W, 96, 'c', .9, tr=12)
    brass(s, M, 24, 'c', .95); chor(s, Bp, 'c', 3, .9, 24, 'ah')
    M2 = 'F4:2 C5:1 Eb5:2 C5:1 Db5:2 Ab4:1 Bb4:3 Ab4:2 C5:1 Eb5:2 C5:1 Bb4:2 Gb4:1 G4:3 '
    s.line('vn', M2, 48, 'c', .85, tr=12); s.line('vn', M2, 48, 'c', .85); s.line('hn', M2, 48, 'c', .85); chor(s, F_, 'c', 3, .85, 48, 'ah')
    brass(s, M2, 72, 'c', 1, trump=True, low=True); chor(s, F_, 'c', 3, 1, 72, 'ah', True, .4); pad(s, F_, 'c', 3, .85, ('va', 'vn'), start=72, top=84)
    brass(s, 'D4:2 A4:1 C5:2 G4:1 Bb4:2 A4:1 C5:3 D5:3 A4:3 Bb4:6', 96, 'c', 1, trump=True); chor(s, P[32:40], 'c', 3, 1, 96, 'ah', True, .4); pad(s, P[32:40], 'c', 3, .85, ('va', 'vn'), start=96, top=82)
    for i in range(8):
        B = 120+i*3
        for m in voice(P[40+i], 50, 72, 5): s.sing(m, B, 1.4, 1, 'ah', 'c', .8); s.sing(m, B+(1.5 if i % 2 else 2), .9, .9, 'ah', 'c', .8)
        lowbrass(s, [P[40+i]], 'c', 1.4, 1, B); shout(s, B+2, 'c', .7, 7)
    for b in range(0, 144, 12): s.hit('crash', b, .9 if b % 24 == 0 else .6, 'c')
    for b in (24, 48, 72, 96, 120, 144): s.hit('swell2', b, .9, 'c'); s.timp(45 if b != 48 and b != 72 else 48, b-3, .8, 'c', roll=3)
    s.hit('gong', 0, .8, 'c'); s.hit('gong', 72, .8, 'c')
    return s, dict(lufs=-14.3, trim=dict(slam=2, low=1, sub=2.5, grind=1.5, va=1, timp=1))

def bestiae():
    """Beast hunts. Lopsided 5/4, almost all drums and breath, horns like hunting calls, no comfort anywhere."""
    s = Song(156, 5, 24, ('a', 'b', 'c'), 41); e = .5
    P = ['Em', 'Em', 'F', 'Em', 'Em', 'Em', 'Bb', 'F']*3
    dg = raw('vcsl/Aerophones/Lip Aerophones/Didgeridoo/Didgeridoo1_Sus2_Main.wav')
    for b, c in enumerate(P):
        B = b*5; r = root(c, 28); sec = b//8
        for i in (0, 3, 6, 8): s.hit('giant', B+i*e, .85 if i == 0 else .55, 'a'); s.note('cbspic', r, B+i*e, .4, .85 if i in (0, 6) else .6, 'a')
        for i in range(10): s.hit('frame' if i in (0, 3, 6, 8) else 'framem', B+i*e, .8 if i in (0, 3, 6, 8) else .3, 'a', pan=.2); s.hit('darb' if i % 3 else 'darb2', B+i*e+.25, .2+.25*(i in (2, 5, 9)), 'a', pan=-.4)
        s.hit('log', B+2, .55, 'a', pan=-.3); s.hit('logh', B+4.5, .5, 'a', pan=.4)
        if b % 4 == 0: a = xloop(dg, int(20*s.bt*SR), int(1*SR), int(min(len(dg)/SR-.3, 5)*SR), int(.5*SR)); t = np.arange(len(a))/len(a); s.add('drone', shift(a, 1)*(np.clip(t*12, 0, 1)*np.clip((1-t)*12, 0, 1))[:, None], B, 'a', .5); s.note('cb', 28, B, 20, .5, 'a', g='drone')
        for i in range(10):
            s.note('vcspic', (40, 40, 41, 40, 40, 43, 40, 41, 40, 46)[i]+(1 if c == 'F' else 0), B+i*e, .3, .9 if i in (0, 3, 6, 8) else .5, 'b')
            s.hit('tenl', B+i*e, .8 if i in (0, 3, 6, 8) else .35, 'b', pan=.3); s.hit('gstick', B+i*e+.25, .3, 'b', pan=-.3)
        for i, v in ((0, 1), (3, .8), (6, .9)): troop(s, B+i*e, 'b', v, low=root(c, 33) if i == 0 else None); s.note('vcspic', 40, B+i*e, .5, .95, 'b', g='grind'); power(s, 40, B+i*e, .5, 'b', .85)
        for i in (0, 3, 6): s.note('tust', r+12, B+i*e, .4, .85, 'b'); s.note('tbst', r+13 if i == 3 else r+12, B+i*e, .4, .85, 'b')
        s.hit('brake', B+3, .6, 'b'); s.timp(40, B, .9, 'b'); s.timp(41 if b % 2 else 46, B+3, .7, 'b')
        for m in (64, 65): s.note('vatrem', m if b % 2 == 0 else m+1, B, 5, .5, 'b', swell=(.3, 1))
        if b % 4 == 3:
            for i in range(8): s.hit('giant', B+3+i*.25, .45+.07*i, 'b'); s.hit('tomh', B+3+i*.25, .5+.06*i, 'b', pan=.4-i*.1)
            s.hit('swell2', B+5, .7, 'b')
        if b % 8 == 0: boom(s, B, 'b', 1); s.hit('crash', B, .7, 'b')
        if b % 2 == 0: s.line('hn', 'E4:1! B4:3 -:1' if b % 4 == 0 else 'E4:1! Bb4:3 -:1', B, 'c', .95); s.line('otb', 'E3:1! B3:3 -:1' if b % 4 == 0 else 'E3:1! Bb3:3 -:1', B, 'c', .9)
        else:
            for m in (40, 47, 52, 53): s.sing(m, B, 2.6, 1, 'oh', 'c', .7)
            shout(s, B+3, 'c', 1, 9); lowbrass(s, ['E5' if c == 'Em' else 'F5'], 'c', 2, 1, B+3)
        for m in (76, 77, 82): s.note('vntrem', m, B, 5, .7, 'c', swell=(.35, 1, .5) if b % 2 == 0 else (.6, .3, 1))
    for b in (0, 40, 80): s.hit('crash', b, .95, 'c'); s.hit('gong', b, .7, 'c'); s.hit('swell4', b, .8, 'c')
    rise(s, 24, 5); return s, dict(lufs=-14.8, trim=dict(slam=2, low=1, sub=2.5, grind=1.5, va=1, timp=1))

def sine():
    """The title. A reed pipe over a drone and a lyre; then horns; then everyone."""
    s = Song(76, 4, 28, ('a',), 51)
    P = ['Dm', 'Dm', 'Dm', 'Dm']+THC+THC2+THC
    for b, c in enumerate(P):
        B = b*4; r = root(c, 50); t = [r, r+7, r+12, r+(15 if c.endswith('m') else 16), r+19, r+12, r+7, r+12]
        for i, m in enumerate(t): s.note('lute', min(80, m), B+i*.5, .9, .7 if i == 0 else .45); s.note('harp', min(84, m), B+i*.5, 1.2, .5 if i in (0, 4) else .3)
        s.note('cb', root(c, 31), B, 4.05, .5, g='drone'); s.note('vcs', root(c, 38), B, 4.05, .45, swell=(.7, 1, .8))
        big = b >= 12; huge = b >= 20
        s.hit('frame', B, .7); s.hit('framem', B+1.5, .4); s.hit('framem', B+2, .5); s.hit('framem', B+3.5, .35)
        if b >= 4: s.hit('bd', B, .6)
        if big:
            s.hit('giant', B, .85); s.hit('giant', B+2.5, .5); s.hit('giant', B+3, .6); s.timp(root(c, 40), B, .7)
            for i in range(8): s.note('vcspic', root(c, 38)+(0, 0, 7, 0, 12, 0, 7, 0)[i], B+i*.5, .4, .7 if i % 2 == 0 else .45)
        if huge:
            for i in range(16): s.hit('tenl', B+i/4, .7 if i in (0, 3, 6, 8, 11, 14) else .22, pan=.3); s.note('vaspic', voice(c, 55, 70, 4)[(0, 1, 2, 1, 3, 1, 2, 1)[i % 8]], B+i/4, .2, .6 if i % 4 == 0 else .35)
            s.hit('anvil', B+3, .5); lowbrass(s, [c], 'a', 4, .7, B, swell=(1, .6, .8))
    s.line('ob', TH+END1, 16, vel=.75, leg=1.04, hum=.014); s.line('bn', 'D3:4 D3:4 C3:4 C3:4 D3:4 C3:4 Bb2:4 D3:4', 16, vel=.5)
    brass(s, TH+END2, 48, 'a', .7, low=False); pad(s, THC2, 'a', 4, .6, ('vcs', 'va', 'vn'), start=48, swell=(.7, 1, .85)); chor(s, THC2, 'a', 4, .6, 48, 'oh'); s.line('vcs', 'A3:4 Bb3:4 C4:4 E4:4 F4:4 F4:2 E4:2 D4:4 C#4:4', 48, vel=.65)
    brass(s, TH+END1, 80, 'a', 1, trump=True); pad(s, THC, 'a', 4, .85, ('va', 'vn'), start=80, top=82); chor(s, THC, 'a', 4, 1, 80, 'ah', True, .2)
    for b in (48, 80): s.hit('swell4', b, .8); s.hit('crash', b, .8); s.timp(45, b-2, .7, roll=2); boom(s, b, 'a', .8)
    s.hit('gong', 80, .7); s.hit('crash', 96, .8)
    return s, dict(lufs=-17, t60=2.9, trim=dict(ob=3.5, lute=1.5))

def ludus():
    """The school, between fights. Two pipes and a lyre over hand drums and warm strings: training, dust, evening light."""
    s = Song(88, 4, 24, ('a',), 61)
    P = ['Dm', 'C', 'Dm', 'Am', 'Bb', 'C', 'Gm', 'Dm']+['F', 'C', 'Gm', 'Dm', 'Bb', 'F', 'Eb', 'A']+['Dm', 'Gm', 'F', 'Am', 'Bb', 'F', 'Gm', 'Dm']
    for b, c in enumerate(P):
        B = b*4; r = root(c, 50); th = r+(15 if c.endswith('m') else 16)
        for o, m, v in ((0, r, .75), (.75, r+7, .5), (1.5, r+12, .6), (2, th, .5), (2.5, r+7, .45), (3, r+12, .6), (3.5, r+7, .45)): s.note('lute', min(81, m), B+o, .9, v); (b % 2 and s.note('harp', min(88, m+12), B+o, 1.4, v*.6))
        s.note('cbpiz', root(c, 31), B, 1, .7); s.note('cbpiz', root(c, 31), B+1.5, .5, .5); s.note('cbpiz', root(c, 31)+7, B+2.5, .8, .55); s.note('vcs', root(c, 38), B, 4.05, .4)
        for o, v, k in ((0, .85, 'frame'), (.75, .4, 'framem'), (1.5, .6, 'frame'), (2, .45, 'framem'), (2.5, .7, 'frame'), (3, .4, 'framem'), (3.5, .5, 'framem')): s.hit(k, B+o, v, pan=.15)
        for o in (.5, 1.25, 2.25, 3.25, 3.75): s.hit('darb', B+o, .3, pan=-.35)
        s.hit('tamb', B+1, .13, pan=-.2); s.hit('tamb', B+3, .2, pan=-.2)
        if b >= 8: s.hit('bd', B, .55); s.hit('bd', B+2.5, .4)
        if b % 8 == 7: s.hit('fcym', B+3, .4)
    A = 'A4:1.5 G4:.5 F4:1 E4:1 G4:1.5 E4:.5 C4:2 D4:1.5 F4:.5 A4:1 D5:1 C5:3 A4:1 Bb4:1.5 A4:.5 G4:1 F4:1 G4:1.5 A4:.5 E4:2 G4:1 F4:.5 E4:.5 Bb3:1 C4:1 D4:4'
    s.line('ob', A, 0, vel=.7, leg=1.03, hum=.014); s.line('bn', 'D3:4 C3:4 D3:4 A2:4 Bb2:4 C3:4 G2:4 D3:4', 0, vel=.45)
    s.line('fl', 'C5:2 A4:2 G4:3 E4:1 D4:1 G4:1 Bb4:2 A4:4 D5:2 Bb4:2 C5:2 A4:2 G4:2 Bb4:2 A4:4', 32, vel=.7, leg=1.03); s.line('vcs', 'C4:2 A3:2 G3:4 G3:2 Bb3:2 A3:4 D4:2 Bb3:2 C4:2 A3:2 G3:2 Bb3:2 A3:4', 32, vel=.6); pad(s, P[8:16], 'a', 4, .42, ('va', 'vn'), start=32, swell=(.6, 1, .7), top=74)
    s.line('ob', TH+'G4:2 E4:1 C4:1 D4:4', 64, vel=.7, leg=1.03, hum=.014); s.line('hn', TH+'G4:2 E4:1 C4:1 D4:4', 64, vel=.4, tr=-12); pad(s, P[16:], 'a', 4, .42, ('va', 'vn'), start=64, swell=(.6, 1, .7), top=74)
    return s, dict(lufs=-19, t60=2.0, trim=dict(metal=-8, ob=1.5))

def via():
    """The road. The theme turned to the open air in 6/8, rolling strings and distant horns."""
    s = Song(100, 2, 40, ('a',), 71); T = 1/3
    P = ['D', 'D', 'C', 'G', 'D', 'D', 'C', 'A5']+['D', 'G', 'D', 'A', 'G', 'D', 'C', 'D']*2+['Bm', 'G', 'D', 'A', 'Bm', 'G', 'C', 'C']+['D', 'G', 'D', 'A', 'G', 'D', 'C', 'D']
    for b, c in enumerate(P):
        B = b*2; r = root(c, 45); th = 3 if c.endswith('m') else 4 if not c.endswith('5') else 7
        for i, m in enumerate((r, r+7, r+12, r+12+th, r+12, r+7)): s.note('vaspic' if m > 54 else 'vcspic', m, B+i*T, .3, .75 if i in (0, 3) else .42); s.note('harp', m+12, B+i*T, 1, .6 if i == 0 else .35)
        s.note('cb', root(c, 31), B, 2.02, .5); s.note('cbpiz', root(c, 31), B, .8, .8); s.note('cbpiz', root(c, 31), B+1+2*T, .4, .5); s.note('vcs', root(c, 43), B, 2.02, .4)
        for i, v in ((0, .85), (2, .4), (3, .6), (5, .5)): s.hit('frame' if i in (0, 3) else 'framem', B+i*T, v, pan=.15)
        for i in range(6): s.hit('tambs' if i % 3 else 'tamb', B+i*T, .3 if i % 3 == 0 else .15, pan=-.25)
        if 8 <= b: s.hit('bd', B, .6); s.hit('bd', B+1+2*T, .35)
        if b >= 24: s.hit('giant', B, .55); (b % 2 and s.hit('giant', B+1, .4))
        if b % 8 == 7: s.hit('swell2', B+2, .55)
    M = 'D4:1 A4:1 B4:.667 A4:.333 G4:.5 A4:.5 F#4:1.667 G4:.333 A4:2 D5:1.333 C5:.333 B4:.333 A4:1 F#4:1 G4:1 E4:1 D4:2 '
    s.line('hn', 'D4:.667 A4:.333 D5:1 -:2 G4:.667 E4:.333 C4:1 D4:2 D4:.667 A4:.333 D5:1 -:2 E4:1 G4:1 A4:2', 0, vel=.6)
    s.line('hn', M, 16, vel=.65); pad(s, P[8:16], 'a', 2, .4, ('va',), start=16)
    s.line('ob', M, 32, vel=.65, tr=0); s.line('vn', M, 32, vel=.6, tr=12); pad(s, P[16:24], 'a', 2, .5, ('va', 'vn'), start=32)
    s.line('vn', 'F#5:2 G5:1 D5:1 F#5:1 D5:1 E5:2 F#5:2 G5:1 B4:1 C5:4', 48, vel=.7); s.line('vcs', 'B3:2 B3:2 A3:2 C#4:2 D4:2 B3:2 C4:4', 48, vel=.6); chor(s, P[24:32], 'a', 2, .55, 48, 'oh')
    brass(s, M, 64, 'a', .85, trump=True); pad(s, P[32:40], 'a', 2, .7, ('va', 'vn'), start=64, top=82); chor(s, P[32:40], 'a', 2, .7, 64, 'ah')
    s.hit('crash', 64, .7); s.timp(38, 64, .8); s.timp(45, 63, .7, roll=1)
    return s, dict(lufs=-18, t60=2.4, trim=dict(metal=-7))

def judicium():
    """Mercy or death: the arena holds its breath. A heartbeat, a held roll, men humming."""
    s = Song(60, 4, 6, ('a',), 81)
    for b in range(6):
        B = b*4; c = ('Dm', 'Dm', 'Eb', 'Eb', 'Dm', 'A')[b]
        for o in range(4): s.hit('giant', B+o, .75, hum=.002); s.hit('giant', B+o+.3, .45, hum=.002)
        s.note('cb', root(c, 28 if c != 'A' else 33), B, 4.05, .6, g='drone'); s.note('cbtrem', 38 if c != 'Eb' else 39, B, 4.1, .5, swell=(.6, 1, .7))
        for m in voice(c, 62, 76, 3): s.note('vatrem' if m < 70 else 'vntrem', m, B, 4.1, .45, swell=(.4, 1, .5))
        for m in voice(c, 45, 58, 3): s.sing(m, B, 3.9, .7, 'mm', swell=(.5, 1, .6))
        s.timp(38, B, .5, roll=4, swell=(.35, .55, .35))
        if b % 2 == 0: s.hit('bow', B+1, .35)
    s.line('hn', '-:8 D4:3 Eb4:5 -:4 A3:4', 0, vel=.35)
    return s, dict(lufs=-19, t60=3.0)

# --- one-shot pieces
def pompa():
    """The gates open: war horns in open fifths, the way a cornu sounds, and drums."""
    s = Song(100, 4, 3, ('a',), 91, tail=3.2)
    for k, tr in (('hn', 0), ('otb', -12), ('tp', 0)): s.line(k, 'D4:.75! D4:.25 A4:1! D4:.75! D4:.25 A4:1! D5:3! C5:.5 A4:.5 D5:4!', 0, vel=.95 if k != 'tp' else .7, tr=tr)
    s.line('hn', 'A3:.75! A3:.25 D4:1! A3:.75! A3:.25 D4:1! A4:3! G4:.5 E4:.5 A4:4!', 0, vel=.9); lowbrass(s, ['D5', 'D5', 'D5'], 'a', 4, .85)
    for b, v in ((0, 1), (.75, .6), (1, .9), (2, 1), (2.75, .6), (3, .9), (4, 1), (5, .6), (5.5, .7), (6, .8), (6.5, .8), (7, .85), (7.25, .8), (7.5, .9), (7.75, .95), (8, 1)): s.hit('giant', b, v); s.hit('gstick', b, v*.7); (v == 1 and s.timp(38, b, 1))
    for m in (50, 57, 62, 69): s.sing(m, 4, 4, .9, 'ah', hard=.4); s.sing(m, 8, 4, 1, 'ah', hard=.5)
    s.timp(38, 5, .8, roll=3); s.hit('swell2', 8, .9); s.hit('crash', 8, 1); s.hit('gong', 8, .8); boom(s, 8, 'a', 1.2); boom(s, 0, 'a', .8); shout(s, 8, 'a', 1, 10)
    return s, dict(lufs=-14)
def signum():
    """A short horn call for an announcement."""
    s = Song(104, 4, 1, ('a',), 92, tail=2.4)
    s.line('hn', 'D4:.75! A4:.25 D5:2!', 0, vel=.95); s.line('hn', 'A3:.75! D4:.25 A4:2!', 0, vel=.9); s.line('otb', 'D3:.75! A3:.25 D4:2!', 0, vel=.9); s.timp(38, 0, .9); s.timp(45, .75, .6); s.timp(38, 1, 1); s.hit('giant', 0, .9); s.hit('giant', 1, 1); s.hit('crash', 1, .5); s.note('tu', 38, 1, 2, .7)
    return s, dict(lufs=-15)
def victoria():
    """You won. The theme's first phrase, in the major at last."""
    s = Song(96, 4, 4, ('a',), 93, tail=3.5)
    M = 'D4:1.5! A4:.5 D5:2! B4:1.5 A4:.5 G4:1 A4:1 F#4:1 G4:1 A4:1 C5:1 D5:4!'; C_ = ['D', 'G', 'D', 'D']
    brass(s, M, 0, 'a', 1, trump=True); s.line('vn', M, 0, vel=.85, tr=12); s.line('hn', 'A3:1.5 D4:.5 F#4:2 G4:1.5 E4:.5 D4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:4', 0, vel=.9)
    lowbrass(s, ['D', 'G'], 'a', 4, .85); lowbrass(s, ['Bb', 'C'], 'a', 2, .9, 8); lowbrass(s, ['D'], 'a', 4, 1, 12); pad(s, C_[:2], 'a', 4, .8, ('va', 'vn')); pad(s, ['Bb', 'C'], 'a', 2, .85, ('va', 'vn'), start=8); pad(s, ['D'], 'a', 4, .95, ('vcs', 'va', 'vn'), start=12, top=86)
    chor(s, C_[:2], 'a', 4, .9, 0, 'ah', True, .3); chor(s, ['Bb', 'C'], 'a', 2, .95, 8, 'ah', True, .3); chor(s, ['D'], 'a', 4, 1, 12, 'ah', True, .4)
    for b in (0, 4, 8, 10, 12): s.hit('giant', b, 1); s.timp({8: 46, 10: 48}.get(b, 38), b, .95); s.hit('crash', b, .9 if b in (0, 12) else .6)
    for i in range(16): s.hit('tenl', i, .7); s.hit('tenl', i+.5, .4); s.hit('tenl', i+.75, .45); s.hit('tamb', i+.5, .5)
    s.timp(45, 11, .9, roll=1); s.hit('swell2', 12, .9); boom(s, 0, 'a'); boom(s, 12, 'a', 1.2); s.hit('gong', 12, .8); s.timp(38, 12.3, .8, roll=3, swell=(1, .4))
    return s, dict(lufs=-14)
def clades():
    """You fell. One cello remembers the theme."""
    s = Song(63, 4, 3, ('a',), 94, tail=4)
    s.line('vcs', 'D3:1.5 A3:1.5 Bb3:.75 A3:.25 F3:1.5 E3:.5 D3:5', .5, vel=.8, leg=1.05); s.line('cb', 'D2:4 Bb1:3 D2:5', .5, vel=.6)
    for i, c in enumerate(['Dm', 'Gm', 'Dm']):
        for m in voice(c, 45, 62, 4): s.sing(m, .5+i*4*.9, 3.7, .6, 'oh' if i < 2 else 'mm', swell=(.4, 1, .5))
    s.hit('gong', 0, .75); s.hit('giant', 0, .9); boom(s, 0, 'a', 1.1, d=2.4); s.hit('giant', 7, .5); s.hit('giant', 7.4, .3); s.hit('giant', 10, .4); s.timp(38, 0, .8)
    return s, dict(lufs=-17.5, t60=3.2)
def mors():
    """The killing blow."""
    s = Song(60, 4, 1, ('a',), 95, tail=2.5)
    for m in (38, 45, 50, 51, 57, 62): s.sing(m, 0, 1.6, 1, 'ah', hard=1., nv=12)
    for m in (38, 50): s.note('tb' if m > 40 else 'tu', m, 0, 2, 1, hum=0); s.note('otb', 57, 0, 2, 1, hum=0); s.note('hn', 51, 0, 2, 1, hum=0); s.note('hn', 62, 0, 2, 1, hum=0)
    s.hit('giant', 0, 1, hum=0); s.hit('bd', 0, 1, hum=0); s.hit('gong', 0, .9, hum=0); s.hit('crash', 0, .8, hum=0); s.hit('anvil', 0, .8, hum=0); s.timp(38, 0, 1); boom(s, 0, 'a', 1.8, (95, 30), 2.8)
    return s, dict(lufs=-13.5, t60=3)
def libertas():
    """The wooden sword: freedom. The whole theme in the major."""
    s = Song(84, 4, 17, ('a',), 96, tail=4)
    M = 'D4:2 A4:2 B4:1.5 A4:.5 G4:1 A4:1 F#4:3 G4:1 A4:4 D5:3 C#5:.5 B4:.5 A4:2 G4:1 F#4:1 '; C1 = ['D', 'G', 'D', 'A', 'G', 'D', 'Em', 'A']; C2 = ['D', 'G', 'D', 'A', 'Bb', 'F', 'C', 'D', 'D']
    for b, c in enumerate(C1+C2):
        B = b*4; r = root(c, 50); th = 3 if c.endswith('m') else 4
        for i, m in enumerate((r, r+7, r+12, r+12+th, r+19, r+12+th, r+12, r+7)): s.note('harp', min(88, m), B+i*.5, 1.5, .6 if i == 0 else .4)
        s.note('cb', root(c, 31), B, 4.05, .55); s.hit('bd', B, .6)
        if b >= 8: s.hit('giant', B, .9); s.hit('giant', B+2.5, .5); s.hit('giant', B+3, .65); s.timp(root(c, 40), B, .85); [s.hit('tenl', B+i/4, .6 if i in (0, 3, 6, 8, 11, 14) else .2, pan=.3) for i in range(16)]; lowbrass(s, [c], 'a', 4, .8, B, swell=(1, .7, .9))
    s.line('ob', M+'G4:2 E4:1 F#4:1 E4:4', 0, vel=.7, leg=1.04); pad(s, C1, 'a', 4, .5, start=0, swell=(.6, 1, .8)); s.line('hn', 'D4:4 D4:4 A3:4 C#4:4 B3:4 A3:4 B3:4 C#4:4', 0, vel=.45)
    E_ = 'D4:2 A4:2 B4:1.5 A4:.5 G4:1 A4:1 F#4:3 G4:1 A4:4 D5:3 C5:.5 Bb4:.5 A4:2 G4:1 F4:1 G4:2 E4:1 C5:1 D5:8'
    brass(s, E_, 32, 'a', 1, trump=True); s.line('vn', E_, 32, vel=.85, tr=12); pad(s, C2, 'a', 4, .8, ('va', 'vn'), start=32, top=84); chor(s, C2, 'a', 4, 1, 32, 'ah', True, .2)
    for b in (32, 48, 60): s.hit('swell4' if b == 32 else 'swell2', b, .9); s.hit('crash', b, .95); boom(s, b, 'a')
    s.timp(45, 30, .8, roll=2); s.timp(38, 60, .9, roll=6, swell=(.6, 1, .3)); s.hit('gong', 60, .8)
    return s, dict(lufs=-15.5, t60=2.9)
# --- the champions: every one of them walks out to music of his own
def duel(name, bpm, bpb, grid, prog, riffs, drums, lines=(), chant=(), seed=100, ring='', more=None, blow=0, lo=36, lufs=-14.2, holds='ah', wild='gallop'):
    """A fight theme in three layers: the pulse, the war drums and tune, and the fury that only the last stand and a champion's second wind let loose. riffs: one bar each, steps above the chord root ('.' rests, ! leans in); drums: name -> bars of 0-9."""
    s = Song(bpm, bpb, len(prog), ('a', 'b'), seed); st = 1/grid; last = len(prog)-8
    for b, c in enumerate(prog):
        B = b*bpb; r = root(c, lo); q = riffs[b % len(riffs)].split(); assert len(q) == bpb*grid, (name, b, len(q)); low = root(c, 28); stop = b % 8 == 7
        for i, w in enumerate(q):
            if w == '.': continue
            acc = w[-1] == '!'; m = r+int(w.rstrip('!')); t = B+i*st; v = .97 if acc else .6
            s.note('vcspic', m, t, st*.95, v, 'a'); s.note('cbspic', m-12 if m-12 >= 28 else m, t, st*.95, v*.9, 'a')
            if stop and i >= len(q)//2: continue                # the halt: only the pulse underneath keeps walking
            s.note('vcspic', m, t, st*(1.6 if acc else .8), v, 'b', g='grind'); s.note('otbst', m, t, st*(1.5 if acc else .7), v, 'b', g='grind'); s.note('cbspic', m-12 if m-12 >= 28 else m, t, st, v, 'b', g='grind')
            if acc: power(s, m, t, st*1.5, 'b')
            if acc: s.note('tbst', m+12, t, st*1.3, .9, 'b'); s.note('tust', m, t, st*1.3, .95, 'b'); s.note('vaspic', m+24, t, st*.9, .8, 'b')
        s.note('cb', low, B, bpb, .5, 'a')
        for k, L in drums.items():
            stem = 'b' if k[0] == '+' else 'a'; kk = k.lstrip('+'); L = [L] if isinstance(L, str) else L; pt = L[b % len(L)].replace(' ', ''); assert len(pt) == bpb*grid, (name, k, pt)
            for i, w in enumerate(pt):
                if w == '.': continue
                v = (int(w)+1)/10; t = B+i*st
                if stop and stem == 'b' and i >= len(pt)//2: continue
                if kk == 'slam': troop(s, t, stem, v, low=root(c, 33) if v > .85 else None)
                elif kk == 'timp': s.timp(root(c, 40), t, v, stem)
                elif kk == 'shout': shout(s, t, stem, v, 11, (.72, .92))
                else: s.hit(kk, t, v, stem, pan=dict(tenl=.3, darb=-.4, darb2=-.35, anvil=.35, brake=-.3, tamb=.4, logh=-.5, log=.5, tomh=-.2).get(kk))
        if b % 8 == 0: s.hit('crash', B, .95, 'b'); boom(s, B, 'b', 1.1, (90, 32), 1.6); s.hit('gong', B, .75, 'b') if b % 16 == 0 else None
        if b % 8 == 0: braam(s, c, B, bpb*1.5, 'b')
        if stop: halt(s, c, B, bpb, 'b')
        elif b % 4 == 3: s.timp(root(c, 40), B+bpb-1, .85, 'b', roll=1); [s.hit('tomh', B+bpb-1+i/4, .6+.1*i, 'b', pan=-.4+i*.25) for i in range(4)]
    climb(s, prog, bpb, grid, 4, 'b'); rise(s, len(prog), bpb)
    for ins, tr, at, mel, vel, stem in lines:
        L = sum(float(w.rstrip('!').split(':')[1]) for w in mel.split()); assert abs(L/bpb-round(L/bpb)) < 1e-6, (name, at, L/bpb)
        for k in ins.split('+'): s.line(k, mel, at*bpb, stem, vel, tr=tr+(-12 if k in ('otb', 'tb') else 0), det=6 if k == 'hn' else 0)
        if stem == 'b' and 'hn' in ins:                       # the second time round he is not alone; in the fury the whole house has his tune
            s.line('hn', mel, at*bpb, 'b', vel*.95, tr=tr, det=-7); hi = 12 if max(m for m, _, _ in tune(mel)) < 76 else 0
            if at >= last: under(s, mel, at, prog, bpb, 'b', vel*.85); ranks(s, mel, at, bpb, 'b', .85, tr)
            ranks(s, mel, at, bpb, 'c', 1, tr, 'ah', .8); s.line('vn', mel, at*bpb, 'c', .95, tr=tr+hi); s.line('vn', mel, at*bpb, 'c', .9, tr=tr+hi, det=8); s.line('tp', mel, at*bpb, 'c', .95, tr=tr); s.line('tb', mel, at*bpb, 'c', .9, tr=tr-12); under(s, mel, at, prog, bpb, 'c', .9, ('hn',))
    for at, n, rhy, vow, hi in chant:   # men barking the harmony in time
        for b in range(at, at+n):
            c = prog[b % len(prog)]
            for w in rhy.split():
                t, d = map(float, w.split(':'))
                for m in [root(c, 45)]+voice(c, 50, 64, 3)+(voice(c, 66, 76, 2) if hi else []): s.sing(m, b*bpb+t, d, 1, vow, 'b', .9)
    if blow: horns(s, prog, bpb, grid, riffs, blow)
    if more: more(s, prog)
    fury(s, prog, bpb, grid, riffs, lo, wild)
    return s, dict(lufs=lufs, t60=1.9, glue=2.6, trim=dict(slam=2.5, low=1, sub=3, grind=1.5, vn=1.5, va=1, timp=1))
def horns(s, prog, bpb, grid, riffs, v=1.):
    """The whole brass section behind the tune: long chords that swell out of the floor, and every fourth bar the riff itself, stood on end as chords."""
    st = 1/grid
    for b, c in enumerate(prog):
        B = b*bpb; t = voice(c, 50, 64, 3)
        if b % 8 == 7: continue
        if b % 4 == 3 or b % 8 == 5:
            for i, w in enumerate(riffs[b % len(riffs)].split()):
                if w[-1] == '!': [s.note(k, m, B+i*st, st*1.3, .95*v, 'b') for k, m in [('otbst', t[0]), ('tbst', t[1]), ('hnst', t[2]), ('hnst', t[1]+12 if t[1]+12 < 74 else t[1])]+[('tpst', m) for m in voice(c, 67, 77, 2)]]
        else:
            s.note('tu', root(c, 29), B, bpb*.96, .8*v, 'b', swell=(.45, .8, 1)); [s.note(k, m, B, bpb*.96, .72*v, 'b', swell=(.4, .75, 1)) for k, m in zip(('otb', 'tb', 'hn'), t)]
def fury(s, prog, bpb, grid, riffs, lo, wild):
    """The third layer. It rides on the riff's own accents, so it doubles the weight without blurring the beat."""
    n = bpb*grid; st = 1/grid
    for b, c in enumerate(prog):
        B = b*bpb; q = riffs[b % len(riffs)].split(); A = [i for i, w in enumerate(q) if w[-1] == '!']; hi = tones(c, 67, 84); r = root(c, 45); lift = b % 4 == 3
        for i in range(n):                                    # a rolling wall of tenor drums, and strings climbing over it
            v = .95 if i in A else (.3+.35*(i/n) if lift else .3); s.hit('tenl', B+i*st, v, 'c', pan=-.35)
            if wild != 'stomp' or i % 2 == 0: s.note('vnspic', hi[(0, 2, 1, 3, 2, 4, 3, 1)[i % 8] % len(hi)], B+i*st, st*.9, .9 if i in A else .5, 'c')
            if wild == 'gallop' and i % 4 != 1: s.hit('gstick', B+i*st, .75 if i in A else .38, 'c', pan=.4)
        for i in A:                                           # everything low lands together
            troop(s, B+i*st, 'c', 1, (.55, .68, .82), root(c, 33)); s.note('tpst', voice(c, 65, 77, 2)[-1], B+i*st, st*1.2, .85, 'c'); s.note('hnst', voice(c, 57, 69, 2)[0], B+i*st, st*1.2, .9, 'c')
        for i in range(1, bpb, 2): s.hit('anvil', B+i, .9, 'c', pan=.3); s.hit('brake', B+i, .8, 'c', pan=-.3)
        for m in voice(c, 50, 65, 3): s.sing(m, B, bpb*.97, .8, 'ah', 'c', .7, swell=(1, .75, 1) if not lift else (.6, 1, 1.2))
        braam(s, c, B, bpb*.95, 'c', .95) if b % 2 == 0 else None
        if wild == 'stomp': s.note('vntrem', hi[-1], B, bpb, .8, 'c'); s.note('vatrem', hi[0], B, bpb, .8, 'c')
        if b % 2: shout(s, B+bpb-1, 'c', 1, 12, (.72, .95))
        if b % 4 == 0: s.hit('crash', B, 1, 'c'); boom(s, B, 'c', 1.2, (95, 30), 1.7)
        if lift: [s.hit('tomh', B+bpb-2+i/4, .6+.05*i, 'c', pan=-.6+i*.17) for i in range(8)]; [s.hit('giant', B+bpb-1+i/4, .7+.08*i, 'c') for i in range(4)]
# --- the arenas: each city has a fight music nobody could mistake for the next one's
def pompeii():   # under the mountain: 3+3+2 with the ground dropping away on the flat second
    return duel('pompeii', 146, 4, 4, ['Cm', 'Cm', 'Db', 'Cm', 'Ab', 'Fm', 'Db', 'G']*3,
        ['0! 0 0 0! 0 0 0! . 0! 0 0 0! . 0 1! .', '0! 0 0 0! 0 0 0! . 0! 0 0 8! . 7 6! 5'],
        {'slam': ['9..7..8.........', '9..7..8.9..8..9.'], 'frame': '9369369393693969', 'timp': '9.....7.9.......', '+tenl': '9339339396339377', '+giant': '9..8..9.9..8..98', '+anvil': '....8.......9...', '+shout': ['................']*3+['........9..9..9.']},
        [('vcs+bn', 0, 0, 'C3:1.5! Eb3:1.5 G3:1 Ab3:2 G3:2 F3:3 Ab3:1 G3:4 C4:1.5! Ab3:1.5 Eb3:1 F3:2 C3:2 Db3:3 F3:1 B2:4', .9, 'a'),
         ('hn+otb', 0, 8, 'C4:1.5! Eb4:1.5 G4:1 Ab4:2 G4:2 F4:3 Ab4:1 G4:4 C5:1.5! Ab4:1.5 Eb4:1 F4:2 C4:2 Db4:3 F4:1 G4:4', .98, 'b'),
         ('hn+otb+tp', 0, 16, 'G4:1.5! C5:1.5 Eb5:1 D5:2 C5:2 Db5:1.5! F5:1.5 Ab5:1 G5:4 Eb5:1.5! C5:1.5 Ab4:1 C5:2 F5:2 F5:3 Db5:1 D5:4', 1, 'b')],
        [(4, 4, '0:.6 .75:.6 1.5:2.3', 'oh', 0), (8, 8, '0:.6 .75:.6 1.5:.4 2:1.8', 'ah', 0), (16, 8, '0:1.4 1.5:.4 2:1.8', 'ah', 1)], 201)
def verona():   # horns over a gallop: twelve quick steps, three to a hoofbeat
    return duel('verona', 134, 3, 4, ['Gm', 'Gm', 'Eb', 'F', 'Gm', 'Bb', 'Cm', 'D']*4,
        ['0! 0 0 0! 0 0 0! 0 0 7! 5 3', '0! 0 0 0! 0 0 7! 7 5 3! 2 0'],
        {'slam': ['9.....8.....', '9.....8..8..'], 'frame': '945845945845', 'log': '..6..6..6..7', '+tenl': '936936936977', '+giant': '9..7..9..788', '+anvil': '...8.....9..', '+shout': ['............']*7+['9.....9..9..']},
        [('ob+fl', 12, 0, 'G4:.75! A4:.75 Bb4:1.5 D5:1.5 C5:.75 Bb4:.75 G4:1.5 Eb5:1.5 C5:1.5 A4:1.5 D5:.75! C5:.75 Bb4:1.5 F4:1.5 D5:1.5 Eb5:1.5 C5:1.5 A4:3', .8, 'a'),
         ('hn+otb', 0, 8, 'G4:.75! G4:.75 D5:1.5 Bb4:1.5 A4:.75 G4:.75 Eb4:1.5 Bb4:1.5 A4:1.5 F4:1.5 G4:.75! G4:.75 D5:1.5 D5:1.5 F5:1.5 Eb5:1.5 C5:1.5 D5:3', .98, 'b'),
         ('hn+otb+tp', 0, 16, 'D5:1.5! Bb4:.75 A4:.75 G4:3 G4:1.5! Bb4:1.5 C5:1.5 A4:1.5 Bb4:1.5! D5:1.5 F5:3 Eb5:1.5 G5:1.5 F#5:3 D5:1.5! Bb4:.75 A4:.75 G4:3 Eb5:1.5! D5:1.5 C5:1.5 F5:1.5 D5:1.5! G5:1.5 F5:3 Eb5:1.5 C5:1.5 D5:3', 1, 'b')],
        [(8, 8, '0:1.4 1.5:1.4', 'oh', 0), (16, 16, '0:.6 .75:.6 1.5:1.4', 'ah', 1)], 202, lo=43)
def lugdunum():   # the altar of the Gauls: a storm march, war horns in fifths, sticks like hail
    def more(s, P):
        for b, c in enumerate(P):
            if b % 2 == 0: s.note('otb', 41, b*4, 7.8, .85, 'b', swell=(.3, 1, .5)); s.note('hn', 48, b*4, 7.8, .85, 'b', swell=(.3, 1, .5))
            for i in range(16): s.hit('gstick', b*4+i/4, .6 if i in (0, 3, 6, 10, 12) else .22, 'a', pan=-.3+.04*i)
    return duel('lugdunum', 156, 4, 4, ['Fm', 'Fm', 'Eb', 'Fm', 'Db', 'Eb', 'Bbm', 'C']*3,
        ['0! . 0 0 0! . 0 0 0! . 0 0 3! 5 7 3', '0! . 0 0 0! . 0 0 7! . 5 5 3! 2 0 0'],
        {'slam': ['9...8...9...8...', '9...8...9.8.8.88'], 'frame': '9.469.469.469.47', '+tenl': '9.669.669.669788', '+anvil': '....9.......9...', '+giant': ['9.......8..8....', '9..8..8.9.8.8.8.'], '+shout': ['................', '............9.9.']},
        [('hn+otb', 0, 0, 'F4:2! C5:2 Bb4:1 Ab4:1 C5:2 Eb4:3 G4:1 F4:4 Ab4:2! Db5:2 C5:1 Bb4:1 G4:2 Bb4:2 Db5:2 C5:4', .95, 'b'), ('hn+otb+tp', 0, 8, 'F4:2! C5:2 F5:2 Eb5:2 Eb5:3! Db5:1 C5:4 Ab4:1 Bb4:1 Db5:2 Eb5:3 Db5:1 F5:2 Db5:2 E5:4', 1, 'b'), ('pipe+ob', 12, 0, 'F4:.5! Ab4:.5 C5:1 Bb4:.5 Ab4:.5 G4:1 F4:.5 Ab4:.5 C5:2 -:1 Eb4:.5! G4:.5 Bb4:1 Ab4:.5 G4:.5 Eb4:1 F4:3 -:1 Db5:.5! C5:.5 Ab4:1 F4:1 Ab4:1 G4:.5 Bb4:.5 Eb5:2 -:1 Db5:1 Bb4:1 F4:1 Bb4:1 C5:4', .8, 'a'),
         ('hn+otb+tp', 0, 16, 'C5:1! F5:3 Eb5:1 Db5:1 C5:2 Bb4:1! Eb5:3 F5:4 F5:1! Ab5:1 F5:2 Eb5:2 Bb4:2 Db5:2 F5:2 G5:2 E5:2', 1, 'b')],
        [(4, 4, '0:.9 1:.9 2:1.8', 'oh', 0), (8, 8, '0:.9 1:.9 2:.9 3:.9', 'eh', 0), (16, 8, '0:1.9 2:1.9', 'ah', 1)], 203, more=more)
def emerita():   # Lusitania: twelve beats counted the southern way, leaning on 3, 6, 8, 10 and 12
    def more(s, P):
        for b, c in enumerate(P):
            t = voice(c, 57, 76, 5)
            for i in range(12):
                if i in (0, 3, 6, 8, 10): s.note('lute', t[4], b*6+i/2, .5, .95, 'a'); s.note('lute', t[2], b*6+i/2+.03, .5, .9, 'a')
                else: s.note('lute', t[(i*2) % 5], b*6+i/2, .4, .6, 'a'); s.note('charp', t[(i*2+1) % 5], b*6+i/2+.25, .3, .5, 'a')
    return duel('emerita', 212, 6, 2, ['Am', 'Am', 'G', 'F', 'E', 'F', 'E', 'E']*3,
        ['0! 0 0 0! 0 0 0! 0 0! 0 0! 0', '0! 0 0 0! 0 0 7! 5 3! 2 0! 0'],
        {'slam': ['9.....8.....', '9..8..8.9.9.'], 'darb': '936936839383', 'tamb': '...8..8.8.8.', 'frame': '9..6..8.7.7.', '+tenl': '933933839393', '+giant': '9..8..9.8.9.', '+anvil': '......9...8.', '+shout': ['............']*3+['...9..9.9.9.']},
        [('hn+tp', 0, 8, 'A4:1.5! B4:1.5 C5:3 E5:3 D5:1 C5:1 B4:1 G4:1.5! B4:1.5 D5:3 C5:2 A4:2 F4:2 E4:1.5! F4:1.5 G#4:1 B4:2 C5:3 A4:3 B4:6 G#4:3 B4:3', .98, 'b'), ('hn+otb+tp', 0, 16, 'E5:1.5! E5:1.5 A5:3 G5:3 E5:3 D5:1.5! D5:1.5 G5:3 F5:3 C5:3 B4:1.5! C5:1.5 D5:1 E5:2 F5:3 C5:3 E5:6 G#4:3 E5:3', 1, 'b'), ('ob+psal', 0, 0, 'E5:3! F5:1 E5:1 D5:1 C5:6 B4:3 D5:3 C5:3 A4:3 B4:1.5 C5:.5 B4:.5 A4:.5 G#4:3 A4:3 C5:3 B4:6 E5:6', .8, 'a')],
        [(4, 4, '0:1.4 1.5:1.4 3:.9 4:.9 5:.9', 'eh', 0), (8, 16, '0:1.4 1.5:1.4 3:2.8', 'ah', 1)], 204, lo=40, more=more)
def leptis():   # Africa: log drums talking across the beat, a leader and four hundred men answering
    def more(s, P):
        for b, c in enumerate(P):
            for i, (k, v) in enumerate(zip('hlhhlhlhhlhhlhlh', '9486947864869476')): s.hit('logh' if k == 'h' else 'log', b*4+i/4, int(v)/10, 'a')
            if b % 2 == 0 and b < 16: s.sing(root(c, 50)+(7 if b % 4 else 12), b*4, 1.4, 1, 'eh', 'a', .8, nv=3); s.sing(root(c, 50)+5, b*4+1.5, .9, 1, 'ah', 'a', .8, nv=3); s.sing(root(c, 50)+7, b*4+2.5, 1.4, 1, 'ah', 'a', .8, nv=3)
    return duel('leptis', 138, 4, 4, ['Dm', 'Dm', 'C', 'Dm', 'F', 'G', 'Bb', 'A']*3,
        ['0! . . 0 0 . 0! . . 0 0! . 3 . 5! 3', '0! . . 0 0 . 0! . . 7 7! . 5 . 3! 0'],
        {'slam': ['9.....8...7.....', '9.....8...9..88.'], 'darb': '9.67.69.67.69.67', 'darb2': '..5..5..56..5.56', '+tenl': '9336339336933977', '+giant': '9..7..9...8..79.', '+tamb': '5.8.5.8.5.8.5.8.', '+anvil': '............9...', '+shout': ['......9...9...9.', '................']},
        [('hn+otb', 0, 8, 'D4:.75! F4:.75 G4:1 A4:1.5 D4:.75! F4:.75 G4:1 A4:1.5 G4:1.5 E4:1.5 C4:1 D4:4 F4:.75! A4:.75 C5:1 C5:1.5 B4:1.5 G4:1.5 D5:1 D5:2 Bb4:2 C#5:4', .98, 'b'), ('hn+otb+tp', 0, 16, 'D5:1.5! C5:1.5 A4:1 G4:1.5 A4:2.5 C5:1.5! E5:1.5 G5:1 F5:1.5 D5:2.5 C5:1.5! F5:1.5 A5:1 G5:1.5 D5:2.5 F5:1.5 D5:1.5 Bb4:1 A4:1.5 E5:2.5', 1, 'b')],
        [(1, 1, '0:.6 .75:.6 1.5:2', 'ah', 0), (3, 1, '0:.6 .75:.6 1.5:2', 'ah', 0), (5, 1, '0:.6 .75:.6 1.5:2', 'ah', 0), (7, 1, '0:.6 .75:.6 1.5:2', 'ah', 1), (8, 8, '0:.6 .75:.6 1.5:.9 2.5:1.3', 'ah', 0), (16, 8, '0:.6 .75:.6 1.5:.9 2.5:1.3', 'ah', 1)], 205, more=more)
def alexandria():   # the harbour: reeds and small bells over a hard city drum
    return duel('alexandria', 152, 4, 4, ['G', 'G', 'Ab', 'G', 'Cm', 'Ab', 'Fm', 'G']*3,
        ['0! 0 . 0 1! . 0 0 0! 0 . 4 5! 4 1 0', '0! 0 . 0 1! . 0 0 7! 7 . 8 7! 5 4 1'],
        {'darb': '9.88.69.96.86.68', 'darb2': '..4.4..4..4.4.45', 'frame': '9.....7.9...7...', 'fcym': '9.5.8.5.9.5.8.5.', 'slam': '9.......9.......', '+slam': '....7.8.....8.8.', '+tenl': '9366936693669377', '+giant': '9...8.8.9...8.98', '+anvil': '....8.......8...', '+tambs': '8.......8.......', '+shout': ['................']*3+['....9.......9.9.']},
        [('ob+psal', 0, 0, 'G4:.5! Ab4:.5 B4:.5 C5:.5 D5:1 Eb5:.5 D5:.5 C5:.5 B4:.5 Ab4:.5 B4:.5 G4:2 Ab4:1! C5:.5 Eb5:.5 D5:.5 C5:.5 B4:.5 Ab4:.5 G4:4 C5:.5! D5:.5 Eb5:1 G5:1 F5:.5 Eb5:.5 D5:.5 C5:.5 Ab4:1 C5:2 F5:1! Eb5:.5 D5:.5 C5:1 Ab4:1 B4:1.5 Ab4:.5 G4:2', .9, 'a'),
         ('hn+otb', 0, 8, 'G4:1.5! Ab4:.5 B4:2 D5:1.5 C5:.5 B4:2 C5:1.5! Ab4:.5 Eb4:2 G4:4 G4:1.5! C5:.5 Eb5:2 D5:1 C5:1 Ab4:2 F4:1.5 Ab4:.5 C5:2 B4:4', .98, 'b'), ('hn+otb+tp', 0, 16, 'D5:1.5! Eb5:.5 D5:2 B4:1 C5:1 D5:2 Eb5:1.5! F5:.5 Eb5:1 C5:1 D5:4 G5:1.5! F5:.5 Eb5:2 Eb5:1 D5:1 C5:2 Ab4:1.5 C5:.5 F5:2 D5:2 B4:2', 1, 'b')],
        [(8, 8, '0:.9 1:.9 2:.4 2.5:1.4', 'eh', 0), (16, 8, '0:.9 1:.9 2:1.9', 'ah', 1)], 206, lo=43)
def ephesus():   # the great goddess: the water organ, a temple choir, and the city stamping
    def more(s, P):
        for b, c in enumerate(P):
            v = voice(c, 54, 76, 5)
            for i, d in ((0, 1.4), (1.5, 1.4), (3, .9)):
                for m in v: s.note('org', m, b*4+i, d, .75, 'b')
            for i in range(16): s.note('org', v[(0, 2, 4, 2, 1, 3, 4, 3)[i % 8]]+12, b*4+i/4, .22, .7 if i % 4 == 0 else .5, 'a')
            s.note('pped', root(c, 26), b*4, 4, .8, 'b', g='org')
    return duel('ephesus', 150, 4, 4, ['Bm', 'Bm', 'G', 'F#', 'Bm', 'D', 'Em', 'F#']*3,
        ['0! 0 0 . 0! 0 0 . 0! 0 7 0! . 0 5! 3', '0! 0 0 . 0! 0 0 . 0! 0 8 7! . 5 3! 2'],
        {'slam': ['9...8...9..8....', '9...8...9..8..88'], 'frame': '96.696.696.69.69', '+tenl': '966.966.96696977', '+giant': '9...8...9..8..9.', '+anvil': '....8.......9...', '+tamb': '..7...7...7...7.', '+shout': ['................']*3+['....9.......9...']},
        [('hn+otb', 0, 0, 'B3:2! F#4:2 D4:3 E4:1 G4:2 B4:2 A#4:4 B4:2! F#4:2 A4:3 D5:1 B4:2 G4:2 F#4:4', .95, 'b'), ('hn+otb+tp', 0, 8, 'B4:2! F#5:2 D5:1.5 C#5:.5 B4:2 D5:2 G5:2 F#5:4 D5:1.5! E5:.5 F#5:2 A5:2 F#5:2 G5:2 E5:2 C#5:2 A#4:2', 1, 'b'), ('hn+otb+tp', 0, 16, 'F#5:3! G5:1 F#5:2 D5:2 B4:2 D5:2 C#5:4 F#5:3! D5:1 A4:2 D5:2 E5:1 F#5:1 G5:2 F#5:4', 1, 'b')],
        [(0, 8, '0:3.9', 'oh', 0), (8, 8, '0:1.4 1.5:1.4 3:.9', 'ah', 0), (16, 8, '0:1.4 1.5:1.4 3:.9', 'ah', 1)], 207, lo=40, more=more)
# --- short ones: the drum fill into a last stand, and three full-orchestra hits that land on the beat
def surgit():
    s = Song(150, 4, 2, ('a',), 301, tail=2.2)
    for i in range(28): v = .25+.75*(i/27)**1.4; s.hit('tenl', i/4, v, pan=-.4+.03*i); s.hit('gstick' if i % 2 else 'giant', i/4, v*.9); (i % 2 == 0) and s.hit('tomh', i/4, v, pan=.4)
    s.hit('swell4', 7, 1); s.timp(38, 3, .9, roll=4, swell=(.2, 1)); [s.note('vntrem', 62+i, i, 1.02, .4+.08*i) for i in range(7)]; [s.note('vatrem', 57+i, i, 1.02, .4+.08*i) for i in range(7)]
    for b, v in ((0, .7), (2, .75), (4, .85), (5, .9), (6, .95), (6.5, 1), (7, 1)): troop(s, b, 'a', v, low=38)
    for m in (50, 57, 62, 69): s.sing(m, 3, 4, 1, 'ah', hard=.8, swell=(.25, 1))
    braam(s, 'D5', 7, 2, 'a'); shout(s, 6, 'a', 1, 14, (.75, 1)); shout(s, 7, 'a', 1.1, 14, (.7, .95)); s.hit('crash', 7, 1); s.hit('gong', 7, .9); boom(s, 7, 'a', 1.3, (100, 30), 1.8); s.kick = [k for k in s.kick if k[1] > .94]
    return s, dict(lufs=-13.5, t60=2.2, tilt=False)
def ictus(k):
    def f():
        s = Song(140, 4, 1, ('a',), 310+k, tail=1.8); C_ = [('D5', 0), ('Dm', 0), ('Eb', 0)][k][0]; b = .5
        for m in voice(C_, 38, 74, 6):
            s.note('tbst' if m < 65 else 'tpst', m, b, .6, 1); (m > 40) and s.note('hnst', m, b, .6, .95)
        s.note('tust', root(C_, 30), b, .8, 1); s.note('cbspic', root(C_, 30), b, .5, 1); s.note('vcspic', root(C_, 38), b, .5, 1, g='grind'); s.note('vaspic', root(C_, 50), b, .5, 1); s.note('vnspic', root(C_, 74), b, .5, 1)
        troop(s, b, 'a', 1, (.62, .74, .86), root(C_, 33)); power(s, root(C_, 38), b, .5, 'a'); s.kick = []; shout(s, b, 'a', .8+.2*k, 8+3*k, (.72, .95))
        s.hit('crash', b, .8 if k else .5); s.hit('anvil', b, .8); boom(s, b, 'a', 1.1, (90, 32), 1.2); (k == 2) and s.hit('gong', b, .9)
        return s, dict(lufs=-14.5, t60=1.6, tilt=False)
    return f
def oceanus():   # the man who walked across a river bed: a bass that never lets go, and brass coming up out of deep water
    P = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Eb', 'A', 'Gm', 'Bb', 'F', 'C', 'Gm', 'Eb', 'A', 'A', 'Dm', 'Eb', 'Dm', 'Eb', 'Bb', 'C', 'Dm', 'A', 'Bb', 'C', 'Dm', 'F', 'Gm', 'Bb', 'Eb', 'A']
    def more(s, P):
        for b, c in enumerate(P):
            B = b*4; hi = voice(c, 65, 77, 3); mid = voice(c, 53, 65, 3); stop = b % 8 == 7
            hits = (1.5, 3.5) if b < 8 else () if b < 16 else (0, .75, 1.5, 2.5, 3.25) if b < 24 and b % 2 else (2, 2.75, 3.5) if b < 24 else (1.5, 3)
            for h in hits:                                      # trumpets and horns punch the holes in the tune
                if stop and h >= 2: continue
                for m in hi: s.note('tpst', m, B+h, .3, .92, 'b')
                for m in mid: s.note('hnst', m, B+h, .32, .95, 'b'); s.note('tbst', m-12 if m-12 > 40 else m, B+h, .32, .9, 'b')
                s.note('tust', root(c, 29), B+h, .4, .95, 'b')
            if 8 <= b < 16 or b >= 24:                           # where the tune opens out, the low brass holds the floor under it
                s.note('tu', root(c, 29), B, 3.9, .85, 'b', swell=(.6, .85, 1)); [s.note(k, m, B, 3.9, .75, 'b', swell=(.5, .8, 1)) for k, m in zip(('otb', 'tb', 'tb'), voice(c, 46, 60, 3))]
            if 16 <= b < 24 and not stop:                        # nothing but drums and brass, taking turns
                for h, v in ((0, 1), (.75, .8), (1.5, .95), (2.25, .7), (2.5, .8), (3, 1), (3.5, .85)): troop(s, B+h, 'b', v, (.5, .62, .8), root(c, 33) if h in (0, 3) else None)
            for h in (0, 1.5, 3): s.timp(root(c, 40), B+h, .9 if h == 0 else .7, 'a')
        s.timp(45, 30, .9, 'b', roll=2, swell=(.2, 1)); s.timp(45, 62, .9, 'b', roll=2, swell=(.2, 1)); s.timp(45, 126, 1, 'b', roll=2, swell=(.2, 1))
    return duel('oceanus', 152, 4, 4, P,
        ['0! . 0 0! . 0 0! . 12! . 0 . 10 . 7 .', '0! . 0 0! . 0 0! . 1! . 0 . 3! . 1 .', '0! . 0 0! . 0 0! . 12! . 7 . 0 . 7 .', '0! . 0 0! . 0 0! . 7! . 8! . 7 . 1 .'],
        {'slam': ['9.....9.....7...', '9.....9.....7.8.'], 'frame': '7.3.5.7.3.5.7.35', '+anvil': '....8.......9...', '+tenl': ['9..7..7.9...7.66', '9..7..7.9..79.77'], '+gstick': '5.335.335.335.55', '+shout': ['................']*3+['........9...9...']},
        [('otb+tb', 0, 0, 'D4:1.5! F4:.5 E4:.5 D4:.5 A4:1! G#4:1.5! A4:.5 F4:1 D4:1 Bb4:1.5! A4:.5 F4:1 D4:1 E4:1.5 G4:.5 C5:2! D5:1.5! C5:.5 A4:1 F4:1 G#4:1! A4:1 D5:2 Eb5:1.5! D5:.5 Bb4:1 G4:1 A4:1 C#5:1 E5:2!', .8, 'a'),
         ('hn+otb+tb', 0, 0, 'D4:1.5! F4:.5 E4:.5 D4:.5 A4:1! G#4:1.5! A4:.5 F4:1 D4:1 Bb4:1.5! A4:.5 F4:1 D4:1 E4:1.5 G4:.5 C5:2! D5:1.5! C5:.5 A4:1 F4:1 G#4:1! A4:1 D5:2 Eb5:1.5! D5:.5 Bb4:1 G4:1 A4:1 C#5:1 E5:2!', .98, 'b'),
         ('hn+tp', 0, 8, 'D5:3! Eb5:.5 D5:.5 Bb4:2 F5:2 C5:3! A4:1 G4:1.5 C5:.5 E5:2 D5:1.5! G5:1.5 F5:1 Eb5:2 G5:2! E5:1.5! C#5:.5 A4:2 C#5:1 E5:1 A4:2', 1, 'b'), ('otb', 0, 8, 'D4:3! Eb4:.5 D4:.5 Bb3:2 F4:2 C4:3! A3:1 G3:1.5 C4:.5 E4:2 D4:1.5! G4:1.5 F4:1 Eb4:2 G4:2! E4:1.5! C#4:.5 A3:2 C#4:1 E4:1 A3:2', .75, 'a'),
         ('hn+otb+tb', 0, 16, 'D4:.75! D4:.75! F4:.5 G#4:1 A4:1 -:4 D4:.75! D4:.75! F4:.5 A4:1 D5:1 -:4 Bb4:.75! Bb4:.75! A4:.5 F4:1 D4:1 E4:.75! E4:.75! G4:.5 C5:2 D5:1.5! A4:.5 F4:1 D4:1 E4:1 G4:1 A4:2', 1, 'b'),
         ('hn+otb+tp', 0, 24, 'D5:1.5! F5:.5 F5:2 E5:1.5! G5:.5 G5:2 F5:1! E5:1 D5:2 A4:1 C5:1 F5:2 G5:1.5! F5:.5 D5:1 Bb4:1 D5:2 F5:2 Eb5:1! F5:1 G5:2 E5:2! C#5:1 A4:1', 1, 'b'), ('otb', 0, 24, 'D4:1.5! F4:.5 F4:2 E4:1.5! G4:.5 G4:2 F4:1! E4:1 D4:2 A3:1 C4:1 F4:2 G4:1.5! F4:.5 D4:1 Bb3:1 D4:2 F4:2 Eb4:1! F4:1 G4:2 E4:2! C#4:1 A3:1', .8, 'a')],
        [(8, 8, '0:1.4 1.5:2.3', 'oh', 0), (16, 8, '0:.5 .75:.5 1.5:.9', 'ah', 0), (24, 8, '0:1.4 1.5:2.3', 'ah', 1)], 161, lo=38, more=more)
def caligo():
    """Fog. You hear him before you see him: big drums a long way off, low brass breathing, then the whole section stands up behind him."""
    s = Song(66, 4, 12, ('a',), 162); P = ['Dm', 'Dm', 'Bb', 'Eb', 'Dm', 'F', 'Eb', 'A', 'Bb', 'C', 'Gm', 'A']
    for b, c in enumerate(P):
        B = b*4; g = (b % 4)/3*.35+(.25, .5, .65)[b//4]; r = root(c, 29)
        troop(s, B, 'a', .75+.25*g, (.48, .6, .74), root(c, 33)); troop(s, B+.34, 'a', .5+.2*g, (.5, .64)); troop(s, B+2, 'a', .65+.25*g, (.5, .62, .78))
        if b >= 4: troop(s, B+2.67, 'a', .5+.3*g, (.55, .7)); troop(s, B+3.33, 'a', .55+.35*g, (.55, .7, .85))
        for i in range(12): s.hit('gstick', B+i/3, (.16 if i % 3 else .3)+.35*g*(i >= 9), pan=.35); (b >= 4) and s.hit('tenl', B+i/3, .16+.3*g*(.5+.5*(i % 3 == 0)), pan=-.35)
        for i in range(12): s.note('cbspic', r if i % 12 != 11 else r+1, B+i/3, .28, (.5 if i % 3 == 0 else .3)+.35*g); s.note('vcspic', r+12 if r+12 >= 36 else r+24, B+i/3, .28, (.42 if i % 3 == 0 else .24)+.35*g)
        sw = (.25, .6, 1) if b % 2 else (.6, 1, .5); s.note('tu', r, B, 4, .7+.3*g, swell=sw); s.note('tb', r+12, B, 4, .66+.3*g, swell=sw); s.note('otb', r+19 if b % 12 else r+12, B, 4, .62+.3*g, swell=sw); s.note('bn', r+12 if r+12 >= 34 else r+24, B, 4, .6)
        s.note('cb', r, B, 4.05, .6, g='drone'); s.note('vatrem', voice(c, 57, 66, 2)[0], B, 4.1, .35+.4*g, swell=(.3, 1, .5)); [s.note('vntrem', m, B, 4.1, .28+.45*g, swell=(.3, .7, 1)) for m in voice(c, 67, 77, 2)]
        for m in [root(c, 41)]+voice(c, 48, 60, 2): s.sing(m, B, 3.95, .55+.4*g, 'oh' if b < 8 else 'ah', hard=.1+.4*(b >= 8), swell=(.4, 1, .7))
        if b % 4 == 0: s.hit('gong', B, .6+.3*g); boom(s, B, 'a', 1.2, (78, 28), 2.4); braam(s, c, B, 3.4, 'a', .8+.2*g)
        if b % 2: s.hit('bow', B+1, .45)
        if b % 4 == 3: s.timp(root(c, 40), B+2, .9, roll=2, swell=(.15, 1)); s.hit('swell4', B+4, .8); [s.hit('giant', B+3+i/6, .45+.09*i, rate=.7) for i in range(6)]
        if b >= 8:                                              # and now he is close enough to touch
            for h in (1, 1.67, 3): [s.note(k, m, B+h, .5, .95) for k, m in [('tust', r)]+[('otbst', x) for x in voice(c, 46, 58, 2)]+[('hnst', x) for x in voice(c, 55, 67, 2)]+[('tpst', x) for x in voice(c, 65, 76, 2)]]
    T = '-:1 D4:1.5! Eb4:.5 D4:1 A3:4 -:1 D4:1.5! F4:.5 E4:1 Eb4:3! G4:1 A4:3! G#4:.5 A4:.5 C5:2 A4:2 Bb4:2! G4:1 Eb4:1 E4:2 C#4:2 D5:3! C5:.5 Bb4:.5 E4:1 G4:1 C5:2 Bb4:1.5! A4:.5 G4:1 D4:1 A4:2! C#5:2'
    brass(s, T, 0, 'a', .9); s.line('hn', T, 0, vel=.85, det=-8); s.line('tp', 'D5:3! C5:.5 Bb4:.5 E4:1 G4:1 C5:2 Bb4:1.5! A4:.5 G4:1 D4:1 A4:2! C#5:2', 32, vel=.9); under(s, 'D5:3! C5:.5 Bb4:.5 E4:1 G4:1 C5:2 Bb4:1.5! A4:.5 G4:1 D4:1 A4:2! C#5:2', 8, P, 4, 'a', .85)
    return s, dict(lufs=-16, t60=3.2, glue=2.4, trim=dict(slam=2, low=1, sub=3, tu=1.5, tb=1.5, hn=1))
def murus():   # a wall of shields: head down, one weight after another
    return duel('murus', 122, 4, 4, ['Dm', 'Dm', 'Dm', 'Eb', 'Dm', 'Dm', 'Bb', 'A']*2,
        ['0! . . 0 0 . 1! . 0! . . 0 0 3 1 .', '0! . . 0 0 . 1! . 0! . 7! . 5! . 3 1'],
        {'slam': ['9.....7.8.......', '9.....7.8...7.8.'], 'frame': '7.3.5.3.7.3.5.35', '+anvil': '....8.......9...', '+tenl': '9.336.337.336.66', '+shout': ['................', '............9...'], 'timp': '9.......7.......'},
        [('hn+otb', 0, 0, 'D3:3! Eb3:1 D3:2 A3:2 F3:3 E3:1 Eb3:4 D3:3! F3:1 A3:2 C4:2 Bb3:4 A3:4', .9, 'b'), ('hn+tb+tp', 12, 8, 'D3:3! Eb3:1 D3:2 A3:2 F3:3 A3:1 Bb3:4 D4:3! C4:1 A3:2 F3:2 Bb3:2 D4:2 C#4:4', 1, 'b'), ('tu', 0, 0, 'D2:8 D2:4 Eb2:4 D2:8 Bb1:4 A1:4', .8, 'a')],
        [(0, 8, '0:.5 1.5:.5', 'oh', 0), (8, 8, '0:.9 1.5:.4 2:1.8', 'ah', 1)], 101, wild='stomp', blow=1)
def celadus():   # the crowd's darling: a strut on plucked strings, then teeth
    return duel('celadus', 138, 4, 4, ['Am', 'Am', 'F', 'E', 'Am', 'Dm', 'Bb', 'E']*2,
        ['0! . 0 12 . 0 0! . 0 . 7! . 0 0 3 .', '0! . 0 12 . 0 0! . 0 . 8! . 7! . 0 0'],
        {'frame': '9..6..8.9..6..8.', 'darb': '9.4583498.458369', 'tamb': '....7.......7...', 'slam': '9.....8.........', '+slam': '......8.9.....7.', '+anvil': '....7.......8...', '+tenl': '7336733673367377', '+shout': ['................']*3+['........9...9...']},
        [('lute+charp', 0, 0, 'A4:.5! C5:.5 B4:.5 A4:.5 E5:1! D5:.5 C5:.5 B4:.5 C5:.5 A4:1 -:1 E4:.5 G#4:.5 A4:1! C5:1 F5:1 E5:1 G#4:1.5 B4:.5 D5:1 B4:1 A4:.5! C5:.5 B4:.5 A4:.5 E5:1! G5:1 F5:1 A5:.5 G5:.5 F5:1 D5:1 D5:1 F5:1 Bb4:2 E5:1 D5:1 B4:1 G#4:1', .9, 'a'),
         ('hn+tp', 0, 8, 'A4:1.5! C5:.5 E5:2 D5:1 C5:1 A4:2 F4:1.5 A4:.5 C5:2 B4:2 G#4:2 A4:1.5! C5:.5 E5:2 F5:2 D5:2 D5:1.5 C5:.5 Bb4:2 B4:2 E5:2', .95, 'b'), ('otb', 0, 0, 'A3:1.5! A3:.5 -:2 A3:1.5! C4:.5 -:2 F3:4 E3:4 A3:1.5! A3:.5 -:2 D3:4 Bb3:4 E3:4', .9, 'b')],
        [(4, 4, '0:.4 .75:.4 1.5:.9', 'ah', 0), (8, 8, '0:1.4 2:.4 2.75:.4', 'ah', 1)], 102, lo=38, blow=0.8)
def invictus():   # four stabs and a step: a limping five
    return duel('invictus', 172, 5, 2, ['Em', 'Em', 'F', 'Em', 'Em', 'G', 'Am', 'B']*3,
        ['0! 0! 0! 0! . 0 7 . 1! 0', '0! 0! 0! 0! . 0 7 . 8! 7'],
        {'slam': '9999..7...', 'frame': '86867.6.76', 'logh': '....7..86.', '+tenl': '9999365377', '+anvil': '....9.....', '+timp': '9.9...7...', '+shout': ['..........']*3+['......9.9.']},
        [('hn+otb', 0, 8, 'E4:4! G4:1 F#4:3 E4:2 F4:4! A4:1 G4:3 B3:2 E4:4! B4:1 D5:3 B4:2 C5:3 A4:2 B4:5', .95, 'b'), ('hn+otb+tp', 0, 16, 'E5:4! D5:1 B4:3 G4:2 A4:3 C5:2 B4:5 E5:4! F#5:1 G5:3 D5:2 E5:3 C5:2 D#5:5', 1, 'b'), ('ob', 12, 0, 'E4:3 F4:2 E4:5 F4:3 A4:2 G4:3 E4:2 B4:3 A4:2 G4:3 D4:2 C4:3 E4:2 D#4:5', .7, 'a')],
        [(0, 8, '0:.4 .5:.4 1:.4 1.5:.8', 'eh', 0), (8, 8, '0:1.9 3:1.8', 'oh', 0), (16, 8, '0:.4 .5:.4 1:.4 1.5:3', 'ah', 1)], 103, lo=40, blow=0.9)
def epona():   # a Gaulish reel gone to war: drone, pipe, galloping horns
    def more(s, P):
        for b in range(0, 32, 2): s.note('vcs', 38, b*3, 6.1, .6, 'a', g='drone'); s.note('vcs', 45, b*3, 6.1, .6, 'a', g='drone')
    return duel('epona', 190, 3, 2, ['Dm', 'Dm', 'C', 'C', 'Dm', 'F', 'Gm', 'A']*4,
        ['0! 0 0 0! 0 7', '0! 0 12 0! 7 5'],
        {'slam': ['9..7..', '9..7.8'], 'frame': '945735', 'log': '..6..6', '+giant': '9.68.6', '+tenl': '935746', '+anvil': ['......', '...8..'], '+shout': ['......']*7+['9..9..']},
        [('pipe+fl', 0, 0, 'D5:1! E5:.5 F5:1 A5:.5 G5:1 F5:.5 E5:.5 D5:.5 F5:.5 E5:1! C5:.5 G5:1 E5:.5 C5:1 E5:.5 G5:1.5 D5:1! F5:.5 A5:1.5 C6:1 A5:.5 F5:1.5 Bb5:1 A5:.5 G5:1.5 A5:1 G5:.5 E5:1.5', .95, 'a'), ('pipe+fl', 0, 16, 'D5:1! E5:.5 F5:1 A5:.5 G5:1 F5:.5 E5:.5 D5:.5 F5:.5 E5:1! C5:.5 G5:1 E5:.5 C5:1 E5:.5 G5:1.5 D5:1! F5:.5 A5:1.5 C6:1 A5:.5 F5:1.5 Bb5:1 A5:.5 G5:1.5 A5:1 G5:.5 E5:1.5', .95, 'a'),
         ('hn+otb', 0, 8, 'D4:3! F4:1.5 A4:1.5 G4:3 E4:1.5 C4:1.5 D4:3! A4:1.5 C5:1.5 Bb4:3 A4:3', .95, 'b'), ('hn+otb+tp', 0, 16, 'A4:3! D5:1.5 C5:1.5 G4:3 C5:1.5 E5:1.5 F5:3! C5:1.5 A4:1.5 Bb4:1.5 D5:1.5 C#5:3', 1, 'b'), ('hn+otb+tp', 0, 24, 'D5:3! F5:1.5 D5:1.5 C5:3 G4:1.5 E4:1.5 F4:3! A4:1.5 C5:1.5 D5:3 E5:3', 1, 'b')],
        [(8, 8, '0:1.4 1.5:1.4', 'eh', 0), (16, 16, '0:.4 .5:.4 1:.4 1.5:1.4', 'ah', 1)], 104, more=more, blow=0.7)
def mordax():   # butcher's work in the rain: a slow hook dragged over iron
    def more(s, P):
        for b, c in enumerate(P):
            for m in voice(c, 48, 66, 4): s.note('org', m, b*4, 4.02, .6, 'b')
            s.note('pped', root(c, 26), b*4, 4.02, .8, 'b', g='org')
            if b % 2: s.hit('bow', b*4+2, .7, 'a', dur=2.5)
    return duel('mordax', 104, 4, 4, ['Cm', 'Cm', 'Db', 'Cm', 'Ab', 'Fm', 'Gb', 'G', 'Cm', 'Cm', 'Db', 'Cm'],
        ['0! . . . . . 1! 0 . . . . 6! . 5 .', '0! . . . . . 1! 0 . . 0 0 3! . 1 0'],
        {'slam': ['9.....8.....7...', '9.....8...7.7.88'], 'anvil': '....9.......9..4', '+brake': '....9..6....9.66', '+tenl': '8...3.66..337.66', 'timp': '9.....7.........', '+shout': ['................', '....9.......9...']},
        [('bn+obn', 0, 0, 'C3:3 Db3:1 C3:4 F3:3 Db3:1 G3:2 C3:2 Eb3:3 C3:1 Ab3:4 Gb3:3 Bb3:1 B2:4 C3:3 Db3:1 C3:4 F3:3 Db3:1 C3:4', .85, 'a'), ('hn+otb', 0, 0, 'C4:3! Db4:1 C4:2 G3:2 Ab3:3! F4:1 Eb4:4 C4:3! Eb4:1 F4:2 C4:2 Bb3:3 Db4:1 D4:2 G4:2 C5:3! Bb4:1 G4:2 Eb4:2 F4:3! Ab4:1 G4:4', .98, 'b')],
        [(0, 8, '0:1.8 2.5:.5 3:.9', 'oh', 0), (8, 4, '0:1.4 1.5:2.3', 'ah', 1)], 105, wild='stomp', blow=1)
def ferox():   # three leaps: 3+3+2, heels and strings
    return duel('ferox', 152, 4, 4, ['Em', 'Em', 'F', 'F', 'G', 'F', 'Em', 'E']*3,
        ['0! 0 0 0! 0 0 0! 0 0! 0 0 0! 0 0 1! 0', '0! 0 0 0! 0 0 0! 0 7! 0 0 5! 0 0 3! 1'],
        {'slam': ['9..8..8.........', '9..8..8.9..8..8.'], 'darb': '9359359395835969', 'tamb': '7..7..7.7..7..7.', '+slam': '........9..8..8.', '+tenl': '9339339393393397', '+anvil': '......9.......9.', '+shout': ['................']*3+['9..9..9.........']},
        [('lute+charp', 0, 0, 'E4:.75! E4:.75 F4:.5 G#4:.75 F4:.75 E4:.5 B4:.75! A4:.75 G#4:.5 F4:1 E4:1 F4:.75! A4:.75 C5:.5 B4:.75 A4:.75 F4:.5 A4:2 C5:2 D5:.75! B4:.75 G4:.5 D5:2 C5:.75! A4:.75 F4:.5 C5:2 B4:.75! A4:.75 G4:.5 F4:.75 E4:.75 F4:.5 E4:2 G#4:2', .95, 'a'),
         ('hn+tp', 0, 8, 'E4:.75! G4:.75 B4:2.5 A4:2 G4:2 F4:.75! A4:.75 C5:2.5 B4:2 A4:2 B4:.75! D5:.75 G5:2.5 F5:2 C5:2 E5:3 D5:1 B4:2 G#4:2', .98, 'b'), ('hn+otb+tp', 0, 16, 'B4:.75! B4:.75 E5:2.5 D5:2 B4:2 C5:.75! C5:.75 F5:2.5 E5:2 C5:2 D5:.75! D5:.75 G5:2.5 A5:2 F5:2 E5:3! F5:1 E5:4', 1, 'b')],
        [(8, 8, '0:.6 .75:.6 1.5:.4', 'eh', 0), (16, 8, '0:.6 .75:.6 1.5:2.3', 'ah', 1)], 106, lo=40, blow=0.9)
def mavortius():   # the wall: everybody on the same step
    return duel('mavortius', 116, 4, 4, ['Cm', 'Cm', 'Ab', 'Cm', 'Cm', 'Db', 'Bb', 'G']*2,
        ['0! . 0! . 0! . . 0 0! . 0! . 3! . 1! .', '0! . 0! . 0! . . 0 0! . 7! . 5! . 3! .'],
        {'slam': ['9...9...9...9...', '9...9...9.8.9.88'], 'frame': '8.4.8.4.8.4.8.44', '+anvil': '..8...8...8...8.', '+tenl': '9.339.339.339.99', '+shout': '....8.......9...', 'timp': '9.......9.......'},
        [('tb+tu', 0, 0, 'C3:4! G3:4 Eb3:4 D3:2 C3:2 C3:4! Ab3:3 F3:1 Bb3:4 G3:4', .9, 'a'), ('hn+otb', 0, 0, 'C4:2! C4:2! G4:3 F4:1 Eb4:2 C4:2 D4:2 Eb4:2 C4:2! C4:2! Ab4:3 F4:1 D4:2 F4:2 G4:4', .98, 'b'), ('hn+otb+tp', 0, 8, 'C5:2! C5:2! G4:3 Ab4:1 C5:2 Eb5:2 D5:2 C5:2 Eb5:2! Eb5:2! F5:3 Db5:1 D5:2 F5:2 D5:4', 1, 'b')],
        [(0, 8, '0:.8 1:.8 2:.8 3:.8', 'oh', 0), (8, 8, '0:.8 1:.8 2:1.8', 'ah', 1)], 107, wild='stomp', blow=1)
def ptolemaeus():   # the Pharos at night: reeds, hand drums, a spear out of the dark
    return duel('ptolemaeus', 140, 4, 4, ['Dm', 'Dm', 'Eb', 'Dm', 'Gm', 'Eb', 'A', 'Dm']*2,
        ['0! . 0 1 . 0 0! . 0 . 0! . 1 0 . 0', '0! . 0 1 . 0 0! . 7 . 8! . 7 . 4! 1'],
        {'frame': '9.....7.8...6...', 'darb': '9.67.6978.67.697', 'darb2': '..5..5..5..5..56', 'fcym': '8...8...8...8...', 'slam': '9.....7.........', '+slam': '........9.....8.', '+tenl': '9.66366379663677', '+anvil': '......8.......8.', '+shout': ['................']*3+['......9...9.....']},
        [('ob+psal', 0, 0, 'D5:1.5! Eb5:.5 F#5:1 Eb5:1 D5:2 A4:1 Bb4:1 G5:1.5! F#5:.5 Eb5:1 D5:1 D5:3 C#5:1 Bb4:1.5! D5:.5 G5:1 F#5:1 Eb5:2 Bb4:2 C#5:1.5 Eb5:.5 E5:1 C#5:1 D5:4', .85, 'a'), ('hn+otb', 0, 8, 'D4:1.5! Eb4:.5 F4:2 A4:3 Bb4:1 G4:1.5! F4:.5 Eb4:2 D4:4 G4:1.5! A4:.5 Bb4:2 G4:3 Eb4:1 C#4:2 E4:2 D4:4', .98, 'b'), ('tp', 0, 8, 'A4:4 D5:4 Bb4:4 A4:4 D5:4 Eb5:4 E5:4 D5:4', .85, 'b')],
        [(4, 4, '0:.4 .75:.4 1.5:2.3', 'oh', 0), (8, 8, '0:1.4 1.5:.4 2:.9 3:.9', 'ah', 1)], 108, blow=0.8)
def euxenius():   # the trap: seven beats, and the last one is missing
    def more(s, P):
        for b, c in enumerate(P):
            t = voice(c, 60, 77, 4)
            for i in (0, 1, 2, 4, 5): s.note('vcpiz', t[i % 4]-12, b*7+i/2, .5, .7, 'a'); s.note('harp', t[(i+1) % 4], b*7+i/2, .5, .6, 'a'); s.note('vcpiz', t[(i+2) % 4]-12, b*7+3.5+i/2, .5, .55, 'a')
    s = duel('euxenius', 150, 7, 2, ['Gm', 'Gm', 'Ab', 'Gm', 'Cm', 'Ab', 'D', 'D']*2, ['0! . 0 0! . 0 0! 0 0 1! 0 . . .', '0! . 0 0! . 0 0! 0 7 6! 5 3! 1 .'],
        {'slam': '9..8..8..9....', 'frame': '9.68.6879.6...', 'darb': '..7..5.67.8...', '+tenl': '93383383793676', '+anvil': '......9....8..', '+giant': '9..8..8..9.888', '+shout': ['..............', '.........9.9..']},
        [('hn+otb', 0, 0, 'G4:1.5! A4:1.5 Bb4:4 D5:1.5! C5:1.5 Bb4:2 A4:2 Ab4:1.5! C5:1.5 Eb5:4 D5:1.5! Bb4:1.5 G4:4 C5:1.5! Eb5:1.5 G5:4 Eb5:1.5! C5:1.5 Ab4:4 F#4:1.5! A4:1.5 D5:4 F#5:3 D5:4', .98, 'b'), ('hn+otb+tp', 0, 8, 'G5:1.5! D5:1.5 Bb4:4 D5:1.5! C5:1.5 Bb4:2 A4:2 Ab4:1.5! C5:1.5 Eb5:4 D5:1.5! Bb4:1.5 G4:4 C5:1.5! Eb5:1.5 G5:4 Eb5:1.5! C5:1.5 Ab4:4 F#4:1.5! A4:1.5 D5:4 F#5:3 D5:4', 1, 'b'), ('ob+psal', 0, 0, 'G5:3 F#5:1 G5:3 Bb5:3 A5:4 Ab5:3 G5:4 G5:7 Eb5:3 G5:4 C6:3 Ab5:4 F#5:3 A5:4 D5:7', .7, 'a')],
        [(0, 4, '0:1.3 1.5:1.3 3:.4', 'oh', 0), (4, 4, '0:1.3 1.5:1.3 3:3', 'ah', 0), (8, 8, '0:1.3 1.5:1.3 3:.4 3.5:3', 'ah', 1)], 109, lo=36, blow=0.9)
    return s
def priscus():   # the equal: the game's own theme, in armour
    return duel('priscus', 128, 4, 4, THC+THC2,
        ['0! . 0 0 0! . 0 . 0! . 0 0 7! . 5 .', '0! . 0 0 0! . 0 . 0! 0 0 0 7! . 12! .'],
        {'slam': ['9.....8.9.......', '9.....8.9...8.8.'], 'frame': '9.4.7.4.8.4.7.46', '+tenl': '9.669.669.669677', '+anvil': '....9.......9...', 'timp': '9.......7.....6.', '+shout': ['................']*3+['........9...9...'], '+giant': '9..7..8.9..7.877'},
        [('hn+otb', 0, 0, TH+END1, .95, 'b'), ('hn+otb+tb+tp', 0, 8, TH+END2, 1, 'b'), ('vcs', -12, 0, TH+END1, .8, 'a'), ('va', 0, 8, TH+END2, .8, 'a')],
        [(0, 8, '0:1.8 2:.4 2.75:.4', 'oh', 0), (8, 8, '0:1.4 1.5:.4 2:1.8', 'ah', 1)], 110, blow=1)
def verus():   # the last man: everything at once
    def more(s, P):
        for b, c in enumerate(P):
            if b >= 8:
                for m in voice(c, 48, 72, 5): s.note('org', m, b*4, 4.02, .7, 'b')
                s.note('pped', root(c, 26), b*4, 4.02, .8, 'b', g='org')
            tt = tones(c, 67, 86)
            for j in range(16): s.note('vnspic', tt[(0, 2, 1, 3, 2, 4, 3, 5)[j % 8] % len(tt)], b*4+j/4, .22, .8 if j % 4 == 0 else .45, 'b')
    F_ = ['Fm', 'Db', 'Eb', 'Cm', 'Db', 'Ab', 'Gb', 'C']
    return duel('verus', 164, 4, 4, ['Dm', 'Dm', 'Eb', 'Dm', 'Bb', 'Gm', 'Eb', 'A']+THC2+F_,
        ['0! 0 0 0! 0 0 0! 0 0! 0 0 0! 0 1! 0 1!', '0! 0 0 0! 0 0 0! 0 7! 0 0 8! 0 7! 5! 3!'],
        {'slam': ['9..7..8.9.....7.', '9..7..8.9..8.888'], 'frame': '9369369396936966', '+tenl': '9336933693369377', '+giant': '9..8..8.9..8..8.', '+anvil': '....9.......9...', '+timp': '9.....7.9.......', '+shout': ['................', '....8.......9...']},
        [('hn+otb', 0, 0, 'D4:1.5! D4:.5 D4:2 A4:3 F4:1 G4:1.5! G4:.5 Bb4:2 A4:4 Bb4:1.5! A4:.5 F4:2 G4:3 Bb4:1 G4:2 Eb4:2 E4:2 C#4:2', .98, 'b'), ('hn+otb+tp', 0, 8, TH+END2, 1, 'b'), ('hn+otb+tp', 0, 16, 'F4:2! C5:2 Db5:1.5 C5:.5 Ab4:2 Bb4:2 G4:1 Bb4:1 C5:4 F5:3! Eb5:.5 Db5:.5 C5:2 Ab4:2 Bb4:2 Gb4:2 G4:2 E4:2', 1, 'b'), ('vcs', 0, 0, 'D3:4 A3:4 Bb3:4 A3:4 F3:4 D3:4 Eb3:4 E3:4', .8, 'a')],
        [(0, 8, '0:.4 .75:.4 1.5:.4 2:1.8', 'eh', 0), (8, 8, '0:1.8 2:1.8', 'ah', 1), (16, 8, '0:.4 .75:.4 1.5:2.3', 'ah', 1)], 111, lufs=-13.8, more=more, blow=0.9)
# --- the legends: men from before and after the story, met at night
def organ_(lo=48, hi=68, frm=0):
    def more(s, P):
        for b, c in enumerate(P):
            if b < frm: continue
            for m in voice(c, lo, hi, 4): s.note('org', m, b*4, 4.02, .62, 'b')
            s.note('pped', root(c, 26), b*4, 4.02, .8, 'b', g='org')
    return more
def spartacus():   # men who will not go back: a march that keeps getting to its feet
    A = 'A3:1! D4:3 F4:2 E4:1 D4:1 D4:3! F4:1 E4:2 C4:2 D4:1! A4:3 C5:2 A4:2 Bb4:2 G4:1 D4:1 E4:2 C#4:2'; B = 'D5:3! C5:1 A4:2 F4:2 F5:3! D5:1 E5:2 C5:2 D5:1! F5:2 E5:1 C5:2 A4:2 Bb4:1.5 D5:.5 G5:2 E5:2 C#5:2'
    return duel('spartacus', 144, 4, 4, ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Gm', 'A']*3,
        ['0! . 0 0 . 0 0! . 0 0 0! . 7! . 5! .', '0! . 0 0 . 0 0! . 0 0 0! . 3! . 1! 0'],
        {'slam': ['9.....8...9.....', '9.....8...9.7.88'], 'frame': '9.4.7.4.8.4.7.46', '+tenl': '9366936693669377', '+giant': '9..7..8.9...8.88', '+anvil': '....9.......9...', '+shout': ['................', '........9...9...'], 'timp': '9.........8.....'},
        [('vcs', 0, 0, A, .85, 'a'), ('hn+otb', 0, 8, A, .98, 'b'), ('hn+otb+tp', 0, 16, B, 1, 'b'), ('va', 0, 16, A, .8, 'a')],
        [(4, 4, '0:1.8 2:1.8', 'oh', 0), (8, 8, '0:.9 1:.9 2:1.8', 'ah', 0), (16, 8, '0:.4 .75:.4 1.5:2.3', 'ah', 1)], 121, blow=0.9)
def commodus():   # an emperor who has hired his own applause
    M = 'C4:1.5! C4:.5 G4:2 Eb4:1 D4:1 C4:2 Ab4:1.5! G4:.5 C5:2 Bb4:2 G4:2 F4:1.5! G4:.5 Ab4:2 G4:2 Eb4:2 F4:1.5! Ab4:.5 Db5:2 B4:2 G4:2'
    return duel('commodus', 132, 4, 4, ['Cm', 'Cm', 'Ab', 'Eb', 'Fm', 'Cm', 'Db', 'G']*2,
        ['0! . . 0 0 . 0! . 0! 0 0 . 8! . 7! .', '0! . . 0 0 . 0! . 0! 0 0 . 3! 1 0 .'],
        {'slam': ['9..8....9.......', '9..8....9...8.88'], 'frame': '8.3.7.3.8.3.7.35', '+tenl': '9.666.669.666.99', '+anvil': '....9.......9..9', '+shout': ['............9...', '....9.......9.9.'], 'timp': '9.......9.......'},
        [('hn+otb', 0, 0, M, .95, 'b'), ('hn+otb+tb+tp', 0, 8, M, 1, 'b'), ('tu+tb', -12, 0, M, .8, 'a')],
        [(0, 8, '0:1.4 1.5:.4 2:1.8', 'ah', 0), (8, 8, '0:1.4 1.5:.4 2:.9 3:.9', 'ah', 1)], 122, wild='stomp', more=organ_(), blow=0.9)
def crixus():   # the Gaul: downhill, all the way
    M = 'E4:1! B4:2 A4:1 G4:2 E4:2 F#4:1! A4:2 D5:1 C5:2 G4:2 E5:1! B4:2 G4:1 D5:2 B4:2 C5:1.5! B4:.5 A4:2 F#4:2 D#4:2'
    return duel('crixus', 158, 4, 4, ['Em', 'Em', 'D', 'C', 'Em', 'G', 'Am', 'B']*2,
        ['0! 0 0 0! 0 0 0! 0 0! 0 0 0! 0 0 7! 5', '0! 0 0 0! 0 0 0! 0 3! 0 0 1! 0 0 0! 0'],
        {'slam': ['9..8..8.9.......', '9..8..8.9..8..88'], 'frame': '9.6.8.6.9.6.8.66', 'log': '....7.......7...', '+tenl': '9339339393393399', '+giant': '9..8..8.9..8..88', '+anvil': '....8.......8..8', '+shout': ['................', '....9.......9...', '................', '9..9..9.........']},
        [('pipe+fl', 0, 0, M.replace('5:', '6:').replace('4:', '5:'), .85, 'a'), ('hn+otb', 0, 0, M, .95, 'b'), ('hn+otb+tp', 0, 8, M, 1, 'b')],
        [(0, 8, '0:.4 .75:.4 1.5:.8', 'eh', 0), (8, 8, '0:.4 .75:.4 1.5:2.3', 'ah', 1)], 123, lo=40, blow=0.9)
def flamma():   # the Syrian: put down, gets up, put down, gets up
    M = 'G4:1! Bb4:1 D5:2 C5:1 Bb4:1 G4:2 Eb5:2! D5:1 Bb4:1 C5:2 G4:2 D5:1! D5:1 G5:2 F5:1 D5:1 Bb4:2 Eb5:1.5! C5:.5 G4:2 A4:2 F#4:2'
    return duel('flamma', 122, 4, 3, ['Gm', 'Gm', 'Eb', 'Cm', 'Gm', 'Bb', 'Cm', 'D']*2,
        ['0! . 0 0! 0 0 0! . 0 3! 1 0', '0! . 0 0! 0 0 0! . 0 8! 7 5'],
        {'slam': ['9.....8..9..', '9.....8..9.8'], 'darb': '9.67.69.67.8', 'darb2': '..5.6...5.6.', 'fcym': '8.....8.....', '+tenl': '936936936979', '+giant': '9..8..9..8.8', '+anvil': '...8.....8..', '+shout': ['............']*3+['...9..9.....']},
        [('ob+psal', 0, 0, M, .85, 'a'), ('hn+otb', 0, 0, M, .92, 'b'), ('hn+otb+tp', 0, 8, M, 1, 'b')],
        [(0, 8, '0:1.8 2:1.8', 'oh', 0), (8, 8, '0:.9 1:.9 2:1.8', 'ah', 1)], 124, blow=0.9)
def nemesis():   # the night gate: she keeps the accounts
    M = 'C4:3! Db4:1 G4:2 Eb4:2 Gb4:3! Db5:1 C5:2 G4:2 Ab4:3! C5:1 F5:2 Db5:2 C5:1.5! Ab4:.5 F4:2 G4:2 B4:2'
    return duel('nemesis', 134, 4, 4, ['Cm', 'Cm', 'Gb', 'Cm', 'Ab', 'Db', 'Fm', 'G']*2,
        ['0! . 0 0 . 0 1! . 0! . 0 0 . 0 6! .', '0! . 0 0 . 0 1! . 0! 0 0 0 7! . 6! 1'],
        {'slam': ['9.....8.9.......', '9.....8.9...8.88'], 'frame': '8..6..7.8..6..75', '+tenl': '9366936693669366', '+giant': '9.....8.9..8..88', '+anvil': '....9.......9...', '+brake': '......7.......7.', '+shout': ['................']*3+['....9.......9...'], 'timp': '9.......8.......'},
        [('bn+obn', -12, 0, M, .8, 'a'), ('hn+otb', 0, 0, M, .95, 'b'), ('hn+otb+tp', 0, 8, M, 1, 'b')],
        [(0, 8, '0:3.7', 'oh', 0), (8, 8, '0:1.4 1.5:.4 2:1.8', 'ah', 1)], 125, more=organ_(48, 70), blow=0.8)
# --- the contenders, and the walk up to any man worth walking up to
def rivalis():   # the strong man of the city, on foot and in no hurry: a low riff that keeps turning back on you
    M = 'E4:1.5! G4:.5 B4:2 A4:1 G4:1 F#4:2 E4:2! C5:2 D5:1.5 A4:.5 F#4:2 E4:3! G4:1 D5:2 B4:2 C5:1.5! B4:.5 A4:2 B4:2 D#4:2'; Z = 'B4:1.5! B4:.5 E5:2 D5:1 B4:1 G4:2 E5:2! G5:2 F#5:2 D5:2 B4:3! G4:1 D5:2 G5:2 E5:1.5! D5:.5 C5:2 B4:2 F#5:2'
    return duel('rivalis', 142, 4, 4, ['Em', 'Em', 'C', 'D', 'Em', 'G', 'Am', 'B']*2,
        ['0! . 0 0 . 0! 0 . 3! . 5! . 6! 5 3 .', '0! . 0 0 . 0! 0 . 10! . 7! . 6! 5 3 1'],
        {'slam': ['9....8..9...7...', '9....8..9...8.88'], 'frame': '9.4.79.48.4.7.46', '+tenl': '9336393693369377', '+giant': '9..7.8..9..8..78', '+anvil': '....9.......9...', '+brake': '..........7.....', '+shout': ['................', '........9.9.9...'], 'timp': '9....7..8.......'},
        [('bn+obn', -12, 0, M, .8, 'a'), ('hn+otb', 0, 0, M, .95, 'b'), ('hn+otb+tp', 0, 8, Z, 1, 'b')],
        [(0, 8, '0:.4 1.25:.8 2:.4', 'oh', 0), (8, 8, '0:.4 1.25:.6 2:1.8', 'ah', 1)], 131, wild='gallop')
def audax():   # the quick one: knives on a skin drum, never the same foot twice
    M = 'F4:.75! Ab4:.75 C5:1.5 Bb4:1 Ab4:2 G4:.5! Ab4:.5 F4:3 Db5:.75! C5:.75 Bb4:1.5 Ab4:1 Bb4:2 G4:2 F4:.75! Ab4:.75 C5:1.5 Eb5:1 C5:2 Db5:.75! Bb4:.75 F4:1.5 Ab4:1 G4:2 E4:2'; Z = 'C5:.75! C5:.75 F5:1.5 Eb5:1 C5:2 Db5:1 Bb4:1 G4:2! F5:.75! Eb5:.75 Db5:1.5 C5:1 Db5:2 E5:2 F5:.75! Eb5:.75 C5:1.5 Ab5:1 G5:2 F5:.75! Db5:.75 Bb4:1.5 Db5:1 C5:4'
    return duel('audax', 168, 4, 4, ['Fm', 'Eb', 'Db', 'C', 'Fm', 'Ab', 'Bbm', 'C']*2,
        ['0! 0 0 0! . 0 0! 0 . 0! 0 0 0! . 3! 1', '0! 0 0 0! . 0 0! 0 . 7! 7 5 3! . 1! 0'],
        {'slam': ['9..8..8.....8...', '9..8..8..8..8.88'], 'darb': '9.59.59.59.59.59', 'darb2': '..5..5.6..5.5.6.', 'frame': '9..7..7..7..7.6.', '+tenl': '9339339339339377', '+giant': '9..8..8..8..8.78', '+anvil': '......8.....9...', '+tamb': '6.6.6.6.6.6.6.6.', '+shout': ['................']*3+['9..9..9.........']},
        [('psal+ob', 0, 0, M, .85, 'a'), ('hn+otb', 0, 0, M, .95, 'b'), ('hn+otb+tp', 0, 8, Z, 1, 'b')],
        [(4, 4, '0:.4 .75:.4 1.5:.4', 'eh', 0), (8, 8, '0:.4 .75:.4 1.5:2.3', 'ah', 1)], 132, lo=41)
def minae():
    """Two men, one step apart, talking. A drum like a pulse, strings that will not settle, a horn that knows how this ends."""
    s = Song(72, 4, 8, ('a',), 141)
    P = ['Dm', 'Dm', 'Eb', 'Dm', 'Dm', 'Bb', 'Eb', 'A']
    for b, c in enumerate(P):
        B = b*4; r = root(c, 28 if c != 'A' else 33); g = b/7
        for o, v in ((0, .8), (.42, .4), (2, .7), (2.42, .35)): s.hit('giant', B+o, v+.15*g, rate=.7, hum=.002); (v > .6) and s.hit('bd', B+o, v*.8, rate=.75)
        for i in range(8): s.note('cbspic', r if i % 8 != 7 else r+1, B+i*.5, .3, .42+.25*g+(.12 if i in (0, 3, 6) else 0)); s.note('vcspic', r+12 if r+12 >= 36 else r+24, B+i*.5, .3, .34+.3*g)
        for i in range(16): s.hit('gstick', B+i*.25, (.14 if i % 4 else .28)+.16*g, pan=.35); (i % 3 == 0) and s.hit('framem', B+i*.25, .3+.2*g, pan=-.3)
        s.note('cb', r, B, 4.05, .5, g='drone'); s.note('vatrem', 62 if c != 'Eb' else 63, B, 4.1, .4+.2*g, swell=(.4, 1, .6)); s.note('vntrem', 69 if c in ('Dm', 'A') else 70, B, 4.1, .34+.25*g, swell=(.5, .7, 1)); s.note('vntrem', 74+(c == 'Eb'), B, 4.1, .3+.25*g, swell=(.2, .6, 1))
        for m in voice(c, 45, 57, 3): s.sing(m, B, 3.95, .55+.2*g, 'mm' if b < 5 else 'oh', swell=(.5, 1, .6))
        if b % 2: s.hit('bow', B+1, .4)
        if b % 4 == 3: s.timp(root(c, 40), B+2, .7, roll=2, swell=(.2, .9))
        if b in (0, 4): s.hit('gong', B, .5); boom(s, B, 'a', .9, (70, 32), 2)
    s.line('hn', '-:2 D4:1.5! A3:.5 D4:4 -:2 Eb4:1.5! Bb3:.5 D4:4 -:2 D4:1! F4:1 F4:3 D4:1 Eb4:3! G4:1 A4:4', 0, vel=.6); s.line('otb', '-:18 D3:1! F3:1 F3:3 D3:1 Eb3:3! G3:1 A3:4', 0, vel=.55); s.line('bn', 'D3:4 D3:2 C3:2 Eb3:4 D3:4 D3:4 Bb2:4 Eb3:4 A2:4', 0, vel=.5)
    [s.hit('giant', 30+i/4, .45+.07*i) for i in range(8)]; s.hit('swell4', 32, .7)
    return s, dict(lufs=-17.5, t60=2.8)
PIECES = dict(rivalis=rivalis, audax=audax, minae=minae, caligo=caligo, murus=murus, spartacus=spartacus, commodus=commodus, crixus=crixus, flamma=flamma, nemesis=nemesis, pompeii=pompeii, verona=verona, lugdunum=lugdunum, emerita=emerita, leptis=leptis, alexandria=alexandria, ephesus=ephesus, surgit=surgit, ictus0=ictus(0), ictus1=ictus(1), ictus2=ictus(2), oceanus=oceanus, celadus=celadus, invictus=invictus, epona=epona, mordax=mordax, ferox=ferox, mavortius=mavortius, ptolemaeus=ptolemaeus, euxenius=euxenius, priscus=priscus, verus=verus, harena=harena, ferrum=ferrum, imperator=imperator, bestiae=bestiae, sine=sine, ludus=ludus, via=via, judicium=judicium, pompa=pompa, signum=signum, victoria=victoria, clades=clades, mors=mors, libertas=libertas)
if __name__ == '__main__':
    import time; n, out = sys.argv[1], sys.argv[2]; t0 = time.time(); s, o = PIECES[n](); t1 = time.time(); r = s.render(report=n, **o); full = sum(r.values())
    if not s.loop: f = np.abs(full).max(1); e = np.nonzero(nd.maximum_filter1d(f, 4800) > .0012)[0][-1]; r = {q: z[:e]*np.clip((e-np.arange(e))/(.4*SR), 0, 1)[:, None] for q, z in r.items()}
    for q, z in r.items(): k = save(f'{out}/{n}{"-"+q if len(r) > 1 else ""}.mp3', z, s.loop, 3 if q in ('a', 'b') and len(r) > 1 else 2); print(f'  {n}-{q} {k/1e6:.2f} MB')
    if os.environ.get('FULL'): save(f'{os.environ["FULL"]}/{n}.mp3', full, False, 2)
    print(f'{n}: written in {t1-t0:.0f}s, mixed in {time.time()-t1:.0f}s; loop {s.n} samples')
