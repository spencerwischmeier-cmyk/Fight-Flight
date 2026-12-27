# Water thrown up out of the sea by a blast or a wreck: ten pictures of it, for the last ten places of art/burst-heat.webp (the burst is cold by then, and they stood empty). Called by
# tools/bakeburst.py. Half a million drops: jets of them, each jet with its own way and speed, drawn out from the sea to its tip because its tail is slower; the small drops are held back
# by the air and hang as mist, the large ones fall. The way up is to the right, as the burst's way is: the sea is the left edge.
import numpy as np
SHOTS, PX, LAST = 10, 146, 0.86          # (one unit of time: until most of it is down again; one unit of length: a little higher than the highest drop gets)
def splash(seed=5):
    R = np.random.default_rng(seed); J = 64; n = 700000; g = 9.0
    lean = np.abs(R.normal(0, 0.24, J)) + 0.015; round_ = R.uniform(0, 2 * np.pi, J); fast = np.sqrt(2 * g) * (1.0 - 0.95 * np.minimum(lean, 0.8)) * R.uniform(0.28, 1.0, J); weight = R.uniform(0.3, 1.4, J); weight /= weight.sum()
    j = R.choice(J, n, p=weight); s = R.uniform(0.10, 1, n) ** 0.8; thick = 0.030 * (1.1 - 0.8 * s) + 0.004
    th = lean[j] + R.normal(0, 1, n) * thick * 0.6; ph = round_[j] + R.normal(0, 1, n) * thick * 1.4 / np.maximum(lean[j], 0.12)
    v = fast[j] * s * (1 + 0.05 * R.normal(0, 1, n)); vy = v * np.cos(th); vx = v * np.sin(th) * np.cos(ph); x0 = R.normal(0, 0.035, n)
    small = R.uniform(0, 1, n) ** 2.8; k = 0.3 + 4.0 * small; mass = 1 - 0.55 * small          # (k: how the air holds it back)
    # (lumps in the jets: they come apart into strings of drops)
    mass = mass * (0.45 + 1.1 * (np.sin(s * 34 + round_[j] * 7) * np.sin(s * 13 + round_[j] * 3) > -0.15)); out = []
    for i in range(SHOTS):
        t = LAST * ((i + 0.55) / (SHOTS - 0.45)) ** 1.15; e = np.exp(-k * t); y = (vy + g / k) / k * (1 - e) - g * t / k; x = x0 + vx / k * (1 - e) + R.normal(0, 0.006 + 0.05 * t, n) * small; on = y > 0
        H, _, _ = np.histogram2d(x[on], y[on], bins=[PX * 2, PX * 2], range=[[-0.42, 0.42], [0, 1.0]], weights=mass[on]); H = H.reshape(PX, 2, PX, 2).sum((1, 3))
        # (a fine blur, and a wide thin one for the mist)
        def blur(a, r): w = np.exp(-np.arange(-3 * r, 3 * r + 1) ** 2 / (2.0 * r * r)); w /= w.sum(); return np.apply_along_axis(lambda q: np.convolve(q, w, 'same'), 0, np.apply_along_axis(lambda q: np.convolve(q, w, 'same'), 1, a))
        H = 0.8 * blur(H, 1) + 0.2 * blur(H, 6) * (0.6 + 1.6 * t); a = 1 - np.exp(-H * 0.036 * (0.8 + 2.6 * t))
        edge = np.minimum(1, np.minimum(np.arange(PX), np.arange(PX)[::-1]) / 9.0); a = a * edge[:, None]; a[:, -4:] *= np.linspace(1, 0, 4); a[:, :2] *= 0; X = (np.arange(PX) + 0.5) / PX * 0.84 - 0.42; foot = 0.035 + 0.9 * X * X + 0.012 * np.sin(X * 37 + 1) * np.sin(X * 17); a = a * np.clip((((np.arange(PX) + 0.5) / PX)[None, :] - foot[:, None]) / 0.085 + 0.5, 0, 1); out.append((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return out
if __name__ == '__main__':
    import sys
    from PIL import Image
    S = splash(); s = np.hstack([np.rot90(a) for a in S]); Image.fromarray(s).save(sys.argv[1])
