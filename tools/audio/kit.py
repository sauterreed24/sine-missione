"""A small orchestral sampler and mixer: plays the indexed recordings, places them in a hall and balances them."""
import os, json, subprocess, functools, numpy as np
from scipy import signal as sg, ndimage as nd
SR = 48000
LIB = os.environ.get('LIB', '/home/user/sgossner'); IDX = os.environ.get('IDX', 'index.json'); CHO = os.environ.get('CHO', '')
def db(x): return 10**(x/20)
@functools.lru_cache(400)
def raw(p):
    f = p if p.startswith('/') else LIB+'/'+p
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(r.stdout, 'f4').reshape(-1, 2)
INST = {}
if os.path.exists(IDX):
    for x in json.load(open(IDX)):
        if 'm' in x and x['len'] > .15 and x['pk'] > .003: INST.setdefault(x['k'], []).append(x)
for k, L in INST.items():           # velocity layers as 0..1
    vs = sorted({x['v'] for x in L})
    for x in L: x['l'] = (vs.index(x['v'])+.5)/len(vs)
def take(k, m, vel, n):
    """The best recording for a note: nearest pitch, then nearest loudness layer, then the next take in turn."""
    L = INST[k]; best = min(abs(x['m']-m)+.0 for x in L); c = [x for x in L if abs(x['m']-m) <= best+.01]
    b = min(abs(x['l']-vel) for x in c); c = [x for x in c if abs(x['l']-vel) <= b+.01]; return c[n % len(c)]
def shift(a, r):
    if abs(r-1) < 1e-5: return a
    n = int((len(a)-4)/r)
    if r > 1.02: a = sg.sosfiltfilt(sg.butter(4, .46/r*2, output='sos'), a, axis=0)
    t = np.arange(n)*r; return np.stack([nd.map_coordinates(a[:, c], [t], order=3, mode='nearest') for c in (0, 1)], 1)
def xloop(a, n, i0, i1, x):
    """Hold a sustained recording longer than it was played, by crossfading its steady middle."""
    if len(a) >= n: return a[:n]
    out = np.zeros((n, 2)); seg = a[i0:i1]; pos = i1; out[:i1] = a[:i1]
    w = np.linspace(0, 1, x)[:, None]; up, dn = np.sin(w*np.pi/2), np.cos(w*np.pi/2)
    while pos < n:
        s = pos-x; e = min(n, s+len(seg)); out[s:pos] *= dn; q = seg[:e-s].copy(); q[:x] *= up[:len(q[:x])]; out[s:e] += q; pos = e
        if e == n: break
    return out
# --- the choir: additive glottal voices through sung formants, a crowd of slightly different men
FORM = {'ah': [(650, 85, 1), (1080, 95, .5), (2650, 130, .42), (2900, 140, .38), (3300, 160, .12)], 'oh': [(430, 70, 1), (800, 85, .42), (2500, 130, .2), (2800, 140, .18), (3300, 160, .05)], 'eh': [(530, 75, 1), (1700, 110, .4), (2500, 130, .36), (2950, 140, .3), (3400, 170, .1)], 'mm': [(260, 60, 1), (900, 120, .05), (2200, 160, .02)]}
@functools.lru_cache(600)
def choir(m, dur, vow='ah', nv=9, seed=1, hard=0.):
    rg = np.random.default_rng(seed*977+m*13+int(dur*100)); n = int((dur+.35)*SR); t = np.arange(n)/SR; out = np.zeros((n, 2)); f = 440*2**((m-69)/12)
    cr = 100; tc = np.arange(n//cr+2)*cr/SR
    for v in range(nv):
        sc = rg.uniform(.92, 1.08)*(1.12 if m > 62 else 1); w = nd.gaussian_filter1d(rg.standard_normal(len(tc)), 60)*sum((1,)); w = w/(w.std()+1e-9)
        vib = np.sin(2*np.pi*rg.uniform(4.9, 5.9)*tc+rg.uniform(0, 6.3))*np.clip((tc-.25)/.6, 0, 1)*rg.uniform(10, 26); scoop = -rg.uniform(20, 90)*np.exp(-tc/.07)
        cents = rg.normal(0, 7)+w*6+vib+scoop; ff = f*2**(cents/1200); ph = np.interp(t, tc, np.cumsum(ff)*cr/SR*2*np.pi)+rg.uniform(0, 6.3)
        hs = np.arange(1, int(min(70, 9000/f))+1); hf = hs*f; A = np.zeros(len(hs))
        for F, B, G in FORM[vow]: A += G/np.sqrt(1+((hf-F*sc)/(B*sc*1.6))**2)
        A *= hs**(-(.55-.25*hard)); A /= np.sqrt((A**2).sum()); y = np.zeros(n)
        c, s = np.cos(ph), np.sin(ph); a0, b0 = np.ones(n), np.zeros(n); a1, b1 = c, s   # harmonics by rotation: cheap
        for h, a in enumerate(A):
            y += a*b1; a1, b1 = a1*c-b1*s, b1*c+a1*s
        br = sg.lfilter(*sg.butter(2, [1500/24000, 6000/24000], 'band'), rg.standard_normal(n))*.05; d = rg.uniform(0, .035); env = np.clip((t-d)/rg.uniform(.05, .12)*(1+hard*2), 0, 1)**1.3*np.clip((dur+rg.uniform(0, .1)-t)/.22, 0, 1)
        y = (y+br)*env; p = rg.uniform(-.85, .85); out[:, 0] += y*np.sqrt(.5-.5*p); out[:, 1] += y*np.sqrt(.5+.5*p)
    return out/np.sqrt(nv)
CN = dict(C=0, Eb=3, Gb=6, A=9)
@functools.lru_cache(300)
def aahs(m, dur):   # FluidR3 choir (Frank Wen, CC BY 3.0) under the synthesised one, for real breath and air
    c = [(12*(o+1)+p, f'{CHO}/{q}{o}.mp3') for q, p in CN.items() for o in range(2, 6)]; r, f = min(c, key=lambda z: abs(z[0]-m)); a = shift(raw(f), 2**((m-r)/12)); n = int((dur+.35)*SR); a = xloop(a, n, int(.7*SR), int(min(len(a)/SR-.35, 2.3)*SR), int(.35*SR)); t = np.arange(len(a))/SR
    return a*(np.clip(t/.05, 0, 1)*np.clip((dur+.25-t)/.25, 0, 1))[:, None]
# --- drums and metal, by file
P = 'vsco-2-ce/VSCO 1 Percussion/'; Q = 'vsco-2-ce/Percussion/'; M = 'vcsl/Membranophones/Struck Membranophones/'; I = 'vcsl/Idiophones/Struck Idiophones/'
def fs(d, *names): return [d+n+'.wav' for n in names]
DR = {  # name: list of layers soft -> hard, each a list of takes
 'giant': [fs(P+'drums/other/ethnic/giant/mallet/', 'EthnicLargeMallet_hit_mf_1'), fs(P+'drums/other/ethnic/giant/mallet/', 'EthnicLargeMallet_hit_f_1'), fs(P+'drums/other/ethnic/giant/mallet/', 'EthnicLargeMallet_hit_ff_1', 'EthnicLargeMallet_hit_ff_2')],
 'gstick': [fs(P+'drums/other/ethnic/giant/sticks/', 'EthnicLargeSticks_hit_p_1', 'EthnicLargeSticks_hit_mp_1'), fs(P+'drums/other/ethnic/giant/sticks/', 'EthnicLargeSticks_hit_mf_1', 'EthnicLargeSticks_hit_mf_2'), fs(P+'drums/other/ethnic/giant/sticks/', 'EthnicLargeSticks_hit_f_1', 'EthnicLargeSticks_hit_f_2', 'EthnicLargeSticks_hit_fff_1')],
 'bd': [fs(M+'Bass Drum 1/', 'BDrumNew_hit_v3_rr1_Sum', 'BDrumNew_hit_v3_rr2_Sum'), fs(M+'Bass Drum 1/', 'BDrumNew_hit_v5_rr1_Sum', 'BDrumNew_hit_v5_rr2_Sum'), fs(M+'Bass Drum 1/', 'BDrumNew_hit_v7_rr1_Sum', 'BDrumNew_hit_v7_rr2_Sum')],
 'frame': [fs(M+'Frame Drum/', 'HDrumL_Hit_v2_rr1_Sum', 'HDrumL_Hit_v2_rr2_Sum'), fs(M+'Frame Drum/', 'HDrumL_Hit_v3_rr1_Sum', 'HDrumL_Hit_v3_rr2_Sum')],
 'framem': [fs(M+'Frame Drum/', 'HDrumL_HitMuted_v2_rr1_Sum', 'HDrumL_HitMuted_v2_rr2_Sum'), fs(M+'Frame Drum/', 'HDrumL_HitMuted_v3_rr1_Sum', 'HDrumL_HitMuted_v3_rr2_Sum')],
 'tenl': [fs(P+'drums/tenor/tenor_lower/', 'tenor_f_1', 'tenor_f_2'), fs(P+'drums/tenor/tenor_lower/', 'tenor_ff_1', 'tenor_ff_2', 'tenor_ff_3'), fs(P+'drums/tenor/tenor_lower/', 'tenor_fff_1', 'tenor_fff_2')],
 'tomh': [fs(M+'Tom 1/Mallet/', 'TomH_HitM_v2_rr1_Mid', 'TomH_HitM_v2_rr2_Mid'), fs(M+'Tom 1/Mallet/', 'TomH_HitM_v3_rr1_Mid', 'TomH_HitM_v3_rr2_Mid'), fs(M+'Tom 1/Mallet/', 'TomH_HitM_v4_rr1_Mid', 'TomH_HitM_v4_rr2_Mid')],
 'darb': [fs(M+'Darbuka/', 'Darbuka_1_hit_vl1_rr1', 'Darbuka_1_hit_vl1_rr2'), fs(M+'Darbuka/', 'Darbuka_1_hit_vl2_rr1', 'Darbuka_1_hit_vl2_rr2')],
 'darb2': [fs(M+'Darbuka/', 'Darbuka_2_hit_vl1_rr1', 'Darbuka_2_hit_vl1_rr2'), fs(M+'Darbuka/', 'Darbuka_2_hit_vl2_rr1', 'Darbuka_2_hit_vl2_rr2')],
 'anvil': [fs(I+'Anvil/', 'Anvil_Hit1_v1_rr1_Mid', 'Anvil_Hit2_v1_rr1_Mid'), fs(I+'Anvil/', 'Anvil_Hit1_v2_rr1_Mid', 'Anvil_Hit2_v2_rr1_Mid'), fs(I+'Anvil/', 'Anvil_Hit1_v3_rr1_Mid', 'Anvil_Hit3_v3_rr1_Mid')],
 'brake': [fs(I+'Brake Drum/', 'BrakeDrum1_Hammer_v1_rr1_Mid'), fs(I+'Brake Drum/', 'BrakeDrum1_Hammer_v2_rr1_Mid'), fs(I+'Brake Drum/', 'BrakeDrum1_Hammer_v3_rr1_Mid')],
 'tamb': [fs(I+'Tambourine 1/', 'Tamb1_Hit_v1_rr1_Mid'), fs(I+'Tambourine 1/', 'Tamb1_Hit_v2_rr1_Mid')], 'tambs': [fs(I+'Tambourine 1/', 'Tamb1_Shake_rr1_Mid', 'Tamb1_Shake_rr2_Mid')],
 'crash': [fs(P+'varMetal/Cymbals/clash/', 'crash_hit_mp_loose'), fs(P+'varMetal/Cymbals/clash/', 'crash_hit_ff_loose'), fs(P+'varMetal/Cymbals/clash/', 'crash_hit_fff_loose', 'crash_hit_fff_loose_2')],
 'gong': [fs(I+'Gong 1/', 'gong_mf'), fs(I+'Gong 1/', 'gong_f'), fs(I+'Gong 1/', 'gong_fff')], 'fcym': [fs(I+'Finger Cymbals/', 'Fing_Cymb')],
 'swell2': [fs(I+'Suspended Cymbal 1/', 'susCymb1_cresc_2s')], 'swell4': [fs(I+'Suspended Cymbal 1/', 'susCymb1_cresc_4s')], 'bow': [fs(I+'Suspended Cymbal 1/', 'susCymb1_bow_13', 'susCymb1_bow_17')],
 'log': [fs(Q, 'LogDrumLo_MedM_v1_rr1_Sum', 'LogDrumLo_MedM_v1_rr2_Sum'), fs(Q, 'LogDrumLo_MedM_v2_rr1_Sum', 'LogDrumLo_MedM_v2_rr2_Sum'), fs(Q, 'LogDrumLo_MedM_v3_rr1_Sum', 'LogDrumLo_MedM_v3_rr2_Sum')],
 'logh': [fs(Q, 'LogDrumHi_MedM_v1_rr1_Sum', 'LogDrumHi_MedM_v1_rr2_Sum'), fs(Q, 'LogDrumHi_MedM_v2_rr1_Sum', 'LogDrumHi_MedM_v2_rr2_Sum'), fs(Q, 'LogDrumHi_MedM_v3_rr1_Sum', 'LogDrumHi_MedM_v3_rr2_Sum')],
}
def _timp():   # timpani hits, tuned by measurement
    import re; d = 'vcsl/Membranophones/Struck Membranophones/Timpani 2/Hit/'; D = {}
    for f in sorted(os.listdir(LIB+'/'+d)):
        g = re.match(r'(Timpani\w+?)_hit_v(\d)_rr\d_main', f)
        if g: D.setdefault(g[1], {}).setdefault(int(g[2]), []).append(d+f)
    out = []
    for k, v in D.items():
        a = raw(v[max(v)][0]).mean(1); a = a[int(.12*SR):int(1.4*SR)]; X = abs(np.fft.rfft(a*np.hanning(len(a)), 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1/SR); s = (fr > 58) & (fr < 230); f = fr[s][X[s].argmax()]; out.append((69+12*np.log2(f/440), [v[q] for q in sorted(v)]))
    return sorted(out, key=lambda z: z[0])
TIMP = None
# --- the hall
def hall(t60=2.4, seed=5, pre=.022, bright=5200, n=None):
    rg = np.random.default_rng(seed); n = int((t60*1.25+pre)*SR); t = np.arange(n)/SR; out = np.zeros((n, 2))
    for c in (0, 1):
        z = rg.standard_normal(n); y = np.zeros(n)
        for lo, hi, k, g in ((20, 180, 1.15, .9), (180, 700, 1.1, 1), (700, 2400, .95, .85), (2400, 6500, .62, .62), (6500, 15000, .34, .35)):
            y += g*sg.sosfilt(sg.butter(2, [lo, hi], 'band', fs=SR, output='sos'), z)*10**(-3*t/(t60*k))
        y *= np.clip(t/.05, 0, 1)**.6; y /= np.sqrt((y**2).sum())
        e = np.zeros(n)
        for i in range(16):
            d = pre*.35+rg.uniform(.004, .085); e[int(d*SR)] += rg.choice([-1, 1])*.32*np.exp(-d*14)
        e = sg.sosfilt(sg.butter(1, 6500, fs=SR, output='sos'), e); p = int(pre*SR); out[p:, c] = y[:n-p]*.8; out[:, c] += e
    return out/np.sqrt((out**2).sum(0).mean())
def eq(x, bands):
    """RBJ filters: ('hp'|'lp'|'pk'|'ls'|'hs', hz, dB, q)"""
    for b in bands:
        ty, f, g, q = tuple(b) if len(b) == 4 else (*b, .707); A = 10**(g/40); w = 2*np.pi*f/SR; al = np.sin(w)/(2*q); c = np.cos(w)
        if ty == 'hp': B, D = [(1+c)/2, -(1+c), (1+c)/2], [1+al, -2*c, 1-al]
        elif ty == 'lp': B, D = [(1-c)/2, 1-c, (1-c)/2], [1+al, -2*c, 1-al]
        elif ty == 'pk': B, D = [1+al*A, -2*c, 1-al*A], [1+al/A, -2*c, 1-al/A]
        else:
            s = 2*np.sqrt(A)*al; k = 1 if ty == 'ls' else -1
            B = [A*((A+1)-k*(A-1)*c+s), 2*k*A*((A-1)-k*(A+1)*c), A*((A+1)-k*(A-1)*c-s)]; D = [(A+1)+k*(A-1)*c+s, -2*k*((A-1)+k*(A+1)*c), (A+1)+k*(A-1)*c-s]
        x = sg.lfilter(np.array(B)/D[0], np.array(D)/D[0], x, axis=0)
    return x
KW = [('hs', 1681, 4.0, .707), ('hp', 38, 0, .5)]
def loud(x, gate=True):
    y = eq(x, KW); n = int(.4*SR); h = n//4; e = np.array([(y[i:i+n]**2).mean(0).sum() for i in range(0, max(1, len(y)-n), h)])+1e-14
    if gate: e = e[e > 1e-7]; e = e if len(e) else np.array([1e-14]); e = e[e > e.mean()*.1]
    return -.691+10*np.log10(e.mean())
#             pan  width  hall  target  eq
MIX = {
 'vc': (.32, .7, .30, -21, [('hp', 60, 0), ('pk', 320, -2, 1), ('hs', 5000, 2, .7)]), 'cb': (.45, .4, .22, -22, [('hp', 32, 0), ('pk', 220, -2, 1)]), 'va': (.12, .8, .34, -23, [('hp', 120, 0), ('hs', 5000, 2, .7)]), 'vn': (-.35, .9, .38, -23, [('hp', 180, 0), ('hs', 7000, 1.5, .7)]),
 'hn': (-.22, .8, .42, -20, [('hp', 80, 0), ('pk', 1300, 1.5, .8)]), 'tb': (.25, .7, .34, -20, [('hp', 60, 0), ('pk', 2200, 2, .8)]), 'tu': (.18, .4, .28, -22, [('hp', 35, 0)]), 'tp': (.1, .6, .38, -23, [('hp', 180, 0)]),
 'ob': (-.1, .4, .42, -22, [('hp', 180, 0), ('pk', 1400, -1, 1)]), 'bn': (.1, .4, .36, -24, [('hp', 80, 0)]), 'fl': (-.15, .4, .45, -24, [('hp', 200, 0)]), 'harp': (-.3, .7, .34, -23, [('hp', 70, 0)]), 'lute': (.22, .6, .26, -23, [('hp', 90, 0), ('hs', 6000, -1, .7)]),
 'org': (0, 1, .4, -23, [('hp', 60, 0), ('lp', 7000, 0)]), 'ch': (0, 1.1, .5, -20, [('hp', 110, 0), ('pk', 400, -1.5, 1), ('hs', 6000, 2, .7)]), 'psal': (-.2, .8, .5, -26, [('hp', 200, 0)]),
 'grind': (0, .5, .14, -20, [('hp', 48, 0), ('pk', 260, -3, .9), ('pk', 1500, 3, .8), ('lp', 6500, 0)]), 'slam': (0, .7, .26, -16, [('hp', 28, 0), ('ls', 80, 3, .7), ('pk', 350, -4, .9), ('pk', 2600, 3, .8)]),
 'low': (0, .5, .22, -17, [('hp', 26, 0), ('ls', 70, 2.5, .7), ('pk', 320, -3, .9), ('pk', 3000, 2.5, .8)]), 'drum': (0, .8, .24, -19, [('hp', 60, 0), ('pk', 400, -2, 1), ('hs', 5000, 3, .7)]), 'hand': (.1, .8, .2, -22, [('hp', 60, 0), ('hs', 6000, 2, .7)]), 'timp': (-.1, .5, .3, -21, [('hp', 40, 0)]),
 'metal': (.35, .8, .32, -25, [('hp', 300, 0)]), 'cym': (0, 1, .3, -25, [('hp', 250, 0), ('hs', 9000, -1.5, .7)]), 'shout': (0, 1, .4, -22, [('hp', 140, 0), ('pk', 1800, 2, .8)]), 'drone': (0, .9, .4, -25, [('hp', 34, 0)]), 'fx': (0, 1, .4, -22, []), 'sub': (0, 0, .06, -27, [('hp', 28, 0)]),
}
DRIVE = dict(grind=9., slam=2.6)   # sections that are pushed until they tear
GRP = dict(vcs='vc', vcspic='vc', vctrem='vc', vcpiz='vc', cb='cb', cbspic='cb', cbtrem='cb', cbpiz='cb', va='va', vaspic='va', vatrem='va', vn='vn', vnspic='vn', vntrem='vn', hn='hn', hnst='hn', tb='tb', tbst='tb', otb='tb', otbst='tb', tu='tu', tust='tu', tp='tp', tpst='tp', ob='ob', obn='ob', bn='bn', fl='fl', harp='harp', charp='harp', lute='lute', org='org', pipe='org', pped='org', psal='psal', psalp='psal',
 giant='low', bd='low', gstick='drum', tenl='drum', tomh='drum', log='drum', logh='drum', frame='hand', framem='hand', darb='hand', darb2='hand', tamb='metal', tambs='metal', anvil='metal', brake='metal', crash='cym', gong='cym', swell2='cym', swell4='cym', bow='cym', fcym='metal')
SHORT = {'vcspic', 'cbspic', 'vaspic', 'vnspic', 'vcpiz', 'cbpiz', 'hnst', 'tbst', 'otbst', 'tust', 'tpst', 'harp', 'charp', 'lute', 'psalp'}
class Song:
    def __init__(s, bpm, bpb, bars, stems=('a',), seed=7, tail=0):
        s.bt = 60/bpm; s.bpb = bpb; s.n = int(round(bars*bpb*s.bt*SR)); s.tail = int(tail*SR); s.rg = np.random.default_rng(seed); s.b = {}; s.rr = {}; s.stems = stems; s.lv = {}; s.N = s.n+s.tail+(int(.05*SR) if tail else 0); s.loop = not tail; s.fade = {}; s.kick = []; s.arc = None
    def buf(s, st, g): return s.b.setdefault((st, g), np.zeros((s.N, 2)))
    def put(s, st, g, a, t):
        b = s.buf(st, g); i = int(round((t+(0 if s.loop else .05))*SR))
        if s.loop:
            i %= s.N
            while len(a):
                k = min(len(a), s.N-i); b[i:i+k] += a[:k]; a = a[k:]; i = 0
        else:
            if i < 0: a = a[-i:]; i = 0
            k = min(len(a), s.N-i)
            if k > 0: b[i:i+k] += a[:k]
    def note(s, k, m, beat, dur, vel=.7, st='a', hum=.008, swell=None, rel=None, det=0, oct2=False, g=None):
        """One written note. beat and dur in beats; swell=(from, to) shapes loudness and brightness together."""
        r = s.rr[k] = s.rr.get(k, s.rg.integers(9))+1; v = float(np.clip(vel+s.rg.normal(0, .035), .05, 1)); x = take(k, m, v, r); a = raw(x['p']); pre = .005 if k in SHORT else .04; cut = max(0, x['on']-pre); pre = x['on']-cut; a = a[int(cut*SR):]; rt = 2**((m-x['m'])/12); need = int(((dur*s.bt)+1)*SR*rt)
        if k in SHORT or len(a) > need*1.5: a = a[:need]
        a = shift(a, 2**((m-x['m'])/12-(x['ct']-det+s.rg.normal(0, 2.5))/1200)); d = dur*s.bt; sh = k in SHORT; ref = x['pk']*.32 if sh else x['rms']; gn = .1/max(ref, 1e-4)*(.18+.82*v**1.6)
        rel = rel if rel is not None else (.18 if sh else .28); n = int((d+rel)*SR); L = len(a)
        if not sh and n > L*.8: a = xloop(a, n, int(min(1.2, L/SR*.25)*SR), int(L*.72), int(min(.6, L/SR*.2)*SR))
        a = a[:n]*gn; n = len(a); t = np.arange(n)/SR; e = np.clip((d+rel-t)/rel, 0, 1)**1.5*np.clip(t/(.0015 if sh else .014), 0, 1)
        if swell:
            q = np.interp(t/d, np.linspace(0, 1, len(swell)), swell); e = e*q
            if min(swell) < .6: lo = sg.sosfilt(sg.butter(2, 900, fs=SR, output='sos'), a, axis=0); w = np.clip(q, 0, 1)[:, None]; a = lo*(1-w)+a*w
        s.put(st, g or GRP[k], a*e[:, None], beat*s.bt-pre+(s.rg.normal(0, hum) if hum else 0))
    def line(s, k, notes, beat=0, st='a', vel=.7, leg=1.02, **kw):
        """notes: 'D4:2 A4:1.5 -:1' written pitches and lengths in beats, ! for an accent"""
        for w in notes.split():
            acc = w.endswith('!'); p, d = w.rstrip('!').split(':'); d = float(d)
            if p != '-':
                for q in p.split('+'): s.note(k, nn(q)+kw.get('tr', 0), beat, d*leg, min(1, vel+(.18 if acc else 0)), st, **{a: b for a, b in kw.items() if a != 'tr'})
            beat += d
        return beat
    def hit(s, k, beat, vel=.8, st='a', hum=.006, pan=None, rate=1., dur=None, g=None):
        L = DR[k]; l = L[min(len(L)-1, int(vel*len(L)*.999))]; r = s.rr[k] = s.rr.get(k, 0)+1; a = raw(l[r % len(l)]); m = np.abs(a).max(1); on = np.argmax(m > m.max()*.12) if 'swell' not in k and k != 'bow' else 0; a = a[max(0, on-60):]
        a = shift(a, rate*2**(s.rg.normal(0, 18)/1200)); a = a/(np.abs(a).max()+1e-9)*(.12+.88*vel**1.7)*.5
        if dur: n = int(dur*SR); a = a[:n]*np.clip((n-np.arange(min(n, len(a))))/(.3*n), 0, 1)[:, None]
        if 'swell' in k: on = np.abs(a).max(1); on = np.argmax(nd.maximum_filter1d(on, 480) >= on.max()*.98); beat -= on/SR/s.bt
        if pan is not None: a = a*np.array([np.sqrt(1-pan), np.sqrt(1+pan)])
        s.put(st, g or GRP[k], a, beat*s.bt+s.rg.normal(0, hum))
    def timp(s, m, beat, vel=.8, st='a', roll=0, swell=(.3, 1)):
        global TIMP
        TIMP = TIMP or _timp(); q = min(TIMP, key=lambda z: abs(z[0]-m)); n = max(1, int(roll*s.bt*13)) if roll else 1
        for i in range(n):
            f = i/max(1, n-1); v = vel*(np.interp(f, np.linspace(0, 1, len(swell)), swell) if roll else 1); L = q[1]; l = L[min(len(L)-1, int(v*len(L)*.999))]; r = s.rr['timp'] = s.rr.get('timp', 0)+1; a = shift(raw(l[r % len(l)]), 2**((m-q[0])/12)); mm = np.abs(a).max(1); a = a[max(0, np.argmax(mm > mm.max()*.15)-60):]
            s.put(st, 'timp', a/(np.abs(a).max()+1e-9)*(.1+.9*v**1.6)*.45, (beat+(roll*f if roll else 0))*s.bt+s.rg.normal(0, .005))
    def sing(s, m, beat, dur, vel=.8, vow='ah', st='a', hard=0., nv=9, swell=None):
        d = dur*s.bt; a = choir(m, round(d, 2), vow, nv, 1+(s.rg.integers(3)), hard)*.8*(.2+.8*vel)
        if CHO and vow != 'mm': b = aahs(min(81, max(36, m)), round(d, 2))[:len(a)]; b = b/(np.sqrt((b**2).mean())+1e-9)*np.sqrt((a**2).mean())*.75; a = a.copy(); a[:len(b)] += b
        if swell: a = a*np.interp(np.arange(len(a))/SR/d, np.linspace(0, 1, len(swell)), swell)[:, None]
        s.put(st, 'ch', a, beat*s.bt+s.rg.normal(0, .006))
    def add(s, g, a, beat, st='a', gain=1.): s.put(st, g, a*gain, beat*s.bt)
    # --- mixdown
    def render(s, lufs=-16, ceil=-1.2, t60=2.3, tilt=True, trim={}, glue=2.2, report=''):
        H = hall(t60); st = {}; nn_ = s.N
        def conv(x):
            y = sg.fftconvolve(np.concatenate([x, np.zeros((len(H), 2))]), H, axes=0)[:nn_+len(H)]
            if s.loop:
                o = y[:nn_].copy(); r = y[nn_:]
                while len(r): k = min(len(r), nn_); o[:k] += r[:k]; r = r[k:]
                return o
            return y[:nn_]
        wrap = (lambda x, f: f(np.concatenate([x[-SR:], x]))[SR:]) if s.loop else (lambda x, f: f(x)); gr = sorted({g for _, g in s.b}); rep = {}
        lv = {g: loud(sum(b for (q, h), b in s.b.items() if h == g)) for g in gr}   # one level per section, whole piece, so stems keep their balance
        pump = np.ones(nn_)                                      # the big drums push everything else down for a moment, so each one lands in a space of its own
        if s.kick:
            k = np.zeros(nn_); shape = np.exp(-np.arange(int(.3*SR))/(.085*SR))
            for t, v in s.kick: i = int(t*SR) % nn_; j = min(nn_, i+len(shape)); k[i:j] = np.maximum(k[i:j], v*shape[:j-i])
            pump = 1-.42*nd.uniform_filter1d(k, int(.004*SR))
        for (q, g), b in s.b.items():
            pan, wid, hl, tg, e = MIX[g]
            if s.kick and g not in ('slam', 'low', 'drum', 'hand', 'metal', 'cym', 'sub', 'timp', 'shout'): b = b*pump[:, None]
            if g in DRIVE: k = DRIVE[g]; b = b/(np.percentile(np.abs(b), 99.8)+1e-9); b = b*.35+np.tanh(b*k+.12*k*b*b)*.65; b = b-b.mean(0); b = b*db(lv[g]-loud(b))
            x = b*db(np.clip(tg+trim.get(g, 0)-lv[g], -30, 30)); mid, sd = x.mean(1), (x[:, 0]-x[:, 1])/2*wid; x = np.stack([(mid+sd)*np.sqrt(1-pan)*1.0, (mid-sd)*np.sqrt(1+pan)], 1); x = wrap(x, lambda z: eq(z, e)); w = conv(x)
            st[q] = st.get(q, 0)+x*(1-hl*.35)+w*hl*1.05
        if s.arc and 'b' in st:                                  # the middle layer leaves room at the start and stands up at the end
            t, g = zip(*s.arc); st['b'] = st['b']*nd.uniform_filter1d(np.interp(np.arange(nn_)/SR/s.bt, t, g), int(.05*SR), mode='wrap')[:, None]
        full = sum(st.values())
        if tilt:   # nudge the long-term spectrum towards that of big film music, gently
            F, X = sg.welch(full.mean(1), SR, nperseg=16384); fc = np.array([45, 65, 95, 140, 200, 300, 450, 700, 1000, 1500, 2200, 3300, 5000, 7500, 11000]); tgt = np.array([-4.5, -.8, 0, -.6, -1.5, -3, -4, -5.2, -6, -6.8, -8.2, -10.2, -13, -16.5, -21.5]) if s.kick else np.array([-7, -2.5, -1, -1, -1.5, -2.5, -3.5, -5, -6, -7, -8.5, -10.5, -13.5, -17, -22.])
            lv_ = np.array([10*np.log10(X[(F > f/1.2) & (F < f*1.2)].mean()*f+1e-20) for f in fc]); d = tgt-lv_; d -= d[4:11].mean(); gq = np.clip(nd.gaussian_filter1d(d, 1.1)*.95, -8, 7); taps = sg.firwin2(4097, [0, 20/24000]+list(fc/24000)+[1], db(np.r_[gq[0], gq[0], gq, gq[-1]]))
            app = lambda z: sg.fftconvolve(np.concatenate([z[-8192:] if s.loop else np.zeros((8192, 2)), z, z[:8192] if s.loop else np.zeros((8192, 2))]), taps[:, None], axes=0)[8192+2048:8192+2048+len(z)]
            st = {q: app(z) for q, z in st.items()}; full = sum(st.values()); rep['eq'] = dict(zip(fc.tolist(), gq.round(1).tolist()))
        g0 = db(lufs-loud(full)); y = eq(full*g0, [('hp', 90, 0)]); e = nd.uniform_filter1d((y**2).mean(1), int(.05*SR), mode='wrap' if s.loop else 'nearest'); L = 10*np.log10(e+1e-9); th = lufs+2; gr_ = -np.clip(L-th, 0, 30)*(1-1/glue); gr_ = nd.gaussian_filter1d(gr_, int(.03*SR), mode='wrap' if s.loop else 'nearest'); g = db(gr_)*g0; full2 = full*g[:, None]
        g = g*db(lufs-loud(full2)); up = np.abs(full*g[:, None]).max(1); pk = nd.maximum_filter1d(up, int(.004*SR), mode='wrap' if s.loop else 'nearest'); lim = np.minimum(1, db(ceil)/(pk+1e-9)); lim = nd.minimum_filter1d(lim, int(.012*SR), mode='wrap' if s.loop else 'nearest'); lim = nd.uniform_filter1d(lim, int(.012*SR), mode='wrap' if s.loop else 'nearest'); g = g*lim
        st = {q: z*g[:, None] for q, z in st.items()}; full = sum(st.values())
        if report and os.environ.get('LV'): print('   sections', {g: round(float(lv[g]), 1) for g in gr})
        if report: print(f'{report}: {nn_/SR:.2f}s loud {loud(full):.1f} peak {20*np.log10(np.abs(full).max()):.1f} limiter max {20*np.log10(lim.min()):.1f} | '+' '.join(f'{q}:{loud(z):.1f}' for q, z in st.items())+f' | eq {rep.get("eq")}')
        return st
def nn(p):
    o = int(p[-1]) if p[-2] != '-' else -int(p[-1]); q = p[:-1]; return dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[q[0]]+q.count('#')-q[1:].count('b')+12*(o+1)
def save(name, x, loop=True, q=2):
    """Loops carry a quarter of a second of themselves on each side, so the codec's own padding never reaches the seam."""
    if loop: k = SR//4; x = np.concatenate([x[-k:], x, x[:k]])
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-q:a', str(q), '-map_metadata', '-1', name], input=np.clip(x, -1, 1).astype('f4').tobytes()); return os.path.getsize(name)
