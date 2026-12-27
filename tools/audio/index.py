"""Index the public-domain orchestra samples: note, tuning, onset and level of every file.
   python3 index.py <folder holding vsco-2-ce and vcsl> <index.json>"""
import os, re, sys, json, subprocess, numpy as np
from concurrent.futures import ProcessPoolExecutor
R = sys.argv[1]; SR = 48000
V, C = 'vsco-2-ce/', 'vcsl/'
PITCHED = {  # name: (folder, octave to add to the file name's octave so that C4 = 60)
 'vcs': V+'Strings/Cello Section/susvib', 'vcspic': V+'Strings/Cello Section/spic', 'vctrem': V+'Strings/Cello Section/trem', 'vcpiz': V+'Strings/Cello Section/pizzT',
 'cb': V+'Strings/Solo Contrabass/SusVib', 'cbspic': V+'Strings/Solo Contrabass/Spic', 'cbtrem': V+'Strings/Solo Contrabass/Trem', 'cbpiz': V+'Strings/Solo Contrabass/Pizz',
 'va': V+'Strings/Viola Section/susvib', 'vaspic': V+'Strings/Viola Section/spic', 'vatrem': V+'Strings/Viola Section/trem',
 'vn': V+'Strings/Violin Section/susVib', 'vnspic': V+'Strings/Violin Section/Spic', 'vntrem': V+'Strings/Violin Section/Trem',
 'hn': V+'Brass/F Horn/sus', 'hnst': V+'Brass/F Horn/stac', 'tb': V+'Brass/Tenor Trombone/sus', 'tbst': V+'Brass/Tenor Trombone/stac', 'otb': V+'Brass/OldTrombone/Sustain', 'otbst': V+'Brass/OldTrombone/Short',
 'tu': V+'Brass/Tuba/sus', 'tust': V+'Brass/Tuba/stac', 'tp': V+'Brass/Trumpet/sus', 'tpst': V+'Brass/Trumpet/stac',
 'bn': V+'Woodwinds/Bassoon/sus', 'ob': V+'Woodwinds/Oboe/Vib', 'obn': V+'Woodwinds/Oboe/Sus', 'fl': V+'Woodwinds/Flute/susvib',
 'harp': C+'Chordophones/Composite Chordophones/Folk Harp', 'charp': C+'Chordophones/Composite Chordophones/Concert Harp', 'lute': C+'Chordophones/Composite Chordophones/Strumstick/Finger',
 'psal': C+'Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow', 'psalp': C+'Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck',
 'org': C+'Aerophones/Edge-blown Aerophones/Renaissance Organ/Full', 'pipe': C+'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud', 'pped': C+'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud Pedal',
}
NOTE = re.compile(r'(?:^|_)([A-G])(#|b)?(-?\d)(?=_|\.|$)')
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def load(f, ch=1):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(r.stdout, 'f4')
def onset(x):
    e = np.sqrt(np.convolve(x*x, np.ones(240)/240, 'same')); i = np.argmax(e > e.max()*.18); return max(0, i-120)/SR
def f0(x, guess):
    """Pitch near one of the guess's octaves: harmonic sum on a long window."""
    n = 1 << 17; s = x[:n]*np.hanning(min(len(x), n)); X = np.abs(np.fft.rfft(s, n*2)); X = X/(X.max()+1e-9); df = SR/(n*2)
    best = (0, 0)
    for o in (-2, -1, 0, 1, 2):
        g = guess*2.0**o
        if not 22 < g < 5000: continue
        for c in np.arange(-70, 71, 2):
            f = g*2**(c/1200); h = np.arange(1, 13)*f; k = (h/df).astype(int); k = k[k < len(X)-2]
            v = np.maximum(np.maximum(X[k], X[k+1]), X[k-1])**.5; w = .86**np.arange(len(k))
            odd = v[::2].sum(); s_ = (v*w).sum() + .6*odd*(.7) - (.8*max(0, v[1::2].sum()-v[::2].sum()*1.15))
            if s_ > best[0]: best = (s_, f, o)
    return best[1], best[2]
def one(a):
    k, p = a; x = load(R+'/'+p)
    if len(x) < 2000: return None
    m = NOTE.search(os.path.basename(p)); o = onset(x); body = x[int((o+.06)*SR):]
    d = dict(k=k, p=p, on=round(o, 4), len=round(len(x)/SR, 3), pk=round(float(abs(x).max()), 4), rms=round(float(np.sqrt((body[:SR]**2).mean()+1e-12)), 5))
    if m:
        n = PC[m[1]]+(1 if m[2] == '#' else -1 if m[2] == 'b' else 0)+12*(int(m[3])+1); d['nm'] = n
        if len(body) > 6000:
            f, oc = f0(body, 440*2**((n-69)/12)); d['oc'] = oc; d['ct'] = round(1200*np.log2(f/(440*2**((n+12*oc-69)/12))), 1)
    v = re.search(r'_v(?:l)?(\d+)|_(ppp|pp|p|mp|mf|f|ff|fff)(?=_|\.|$)', os.path.basename(p))
    d['v'] = (int(v[1]) if v[1] else 1+['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'].index(v[2])) if v else 1
    return d
if __name__ == '__main__':
    J = []
    for k, d in PITCHED.items(): J += [(k, d+'/'+f) for f in sorted(os.listdir(R+'/'+d)) if f.endswith(('.wav', '.flac'))]
    with ProcessPoolExecutor(4) as ex: L = [x for x in ex.map(one, J, chunksize=16) if x]
    # one octave offset per instrument, by vote: file names do not agree on where octave 4 lies
    from collections import Counter
    for k in PITCHED:
        q = [x for x in L if x['k'] == k]; c = Counter(x['oc'] for x in q if 'oc' in x); o = c.most_common(1)[0][0] if c else 0
        cts = sorted(x['ct'] for x in q if x.get('oc') == o); med = cts[len(cts)//2] if cts else 0
        for x in q:
            if 'nm' in x: x['m'] = x['nm']+12*o; x['ct'] = x['ct'] if x.get('oc') == o and abs(x['ct']) < 60 else med
        ms = [x['m'] for x in q if 'm' in x]; print(f'{k:7} {len(q):4} files, octave {o:+d} {dict(c)}, notes {min(ms, default=0)}-{max(ms, default=0)}, tuning median {med:+.0f} (spread {np.std(cts):.0f}), length {np.median([x["len"] for x in q]):.1f}s, layers {sorted({x["v"] for x in q})}')
    json.dump(L, open(sys.argv[2], 'w'))
