"""Bakes assets/fur.webp: a tileable patch of short animal hair lying along +v.
R = strand tone and tip light, G = depth between strands, B = sideways slope (0.5 flat)."""
import sys, numpy as np
from PIL import Image
N = 1024; rs = np.random.RandomState(4)
H = np.zeros((N, N), np.float32); T = np.full((N, N), .30, np.float32); S = np.full((N, N), .5, np.float32)
def fbm(cells):
    o = np.zeros((N, N), np.float32); a = 1.
    for c in cells:
        g = rs.rand(c, c).astype(np.float32); u = np.arange(N) * c / N; i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f)
        r = g[i] * (1 - f[:, None]) + g[(i + 1) % c] * f[:, None]; o += a * (r[:, i] * (1 - f) + r[:, (i + 1) % c] * f); a *= .55
    return (o - o.min()) / (o.max() - o.min())
bend, clump = fbm([5, 11, 23]), fbm([14, 31, 60])
n = 52000
for k in range(n):
    z = k / n; x, y = rs.rand(2) * N; L = rs.uniform(52, 120); w = rs.uniform(1.0, 2.3); tone = rs.uniform(.45, 1.) * (.8 + .4 * clump[int(y) % N, int(x) % N]); a = (bend[int(y) % N, int(x) % N] - .5) * 1.5 + rs.normal(0, .10); cv = rs.normal(0, .0022)
    st = np.arange(0, L, .7, np.float32); f = st / L; cx = x + np.sin(a) * st + cv * st * st; cy = y + np.cos(a) * st; r = w * (1 - .75 * f * f)
    for d in (-2, -1, 0, 1, 2):
        ix = np.floor(cx).astype(int) + d; e = (ix + .5 - cx) / np.maximum(r, .35); m = np.abs(e) < 1
        if not m.any(): continue
        X = ix[m] % N; Y = np.floor(cy[m]).astype(int) % N; h = (z * .55 + .45 * f[m]) * (1 - .35 * e[m] ** 2); q = h > H[Y, X]; X, Y = X[q], Y[q]
        H[Y, X] = h[q]; T[Y, X] = np.clip(tone * (.55 + .55 * f[m][q]) * (1 - .3 * e[m][q] ** 2), 0, 1); S[Y, X] = .5 + .42 * e[m][q]
lo = H.copy()
for ax in (0, 1): lo = sum(np.roll(lo, d, ax) for d in range(-7, 8)) / 15
D = np.clip(.62 + (H - lo) * 1.5, 0, 1)
im = Image.fromarray((np.stack([T, D, S], 2) * 255).astype(np.uint8)); im.save(sys.argv[1], quality=86, method=6); print(T.mean(), D.mean())
