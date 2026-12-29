# The light that tools/bakeroom.mjs worked out (shots/room-0.f32, room-1.f32) into the two pictures the game loads; and shots/room.png to look at.
import sys, numpy as np
from PIL import Image
from scipy.ndimage import median_filter, gaussian_filter
root, W, H, LIFT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4])
def take(k):
    d = np.fromfile(f'{root}/shots/room-{k}.f32', np.float32).reshape(H, W, 4); return (d[..., :3] / np.maximum(d[..., 3:], 1))[::-1]
def calm(a, over):      # (a point far brighter than all round it is the dice, not a lamp)
    m = median_filter(a, size=(3, 3, 1), mode='wrap'); return np.where(a > m * over + 0.004, m, a)
a, b = calm(take(0), 1.9), take(1)
n = np.random.default_rng(1).random(a.shape) - 0.5
q = np.clip(np.sqrt(np.clip(a / LIFT, 0, 1)) * 255 + n * 0.9, 0, 255).round().astype(np.uint8)
Image.fromarray(q).save(f'{root}/art/brief-room.webp', quality=86, method=6)
b[..., :2] = calm(b[..., :2], 1.6)
for i in range(2): b[..., i] = gaussian_filter(b[..., i], 1.2, mode=('nearest', 'wrap'))
print('table light: most', np.percentile(b[..., 0], 99.5), 'sky light: most', np.percentile(b[..., 1], 99.5), 'room: mean', a.mean(axis=(0, 1)), '99%', np.percentile(a, 99))
s = np.stack([np.sqrt(np.clip(b[..., 0] / 0.02, 0, 1)), np.sqrt(np.clip(b[..., 1] / 1.0, 0, 1)), np.clip(b[..., 2], 0, 1)], -1)
Image.fromarray((s * 255).round().astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS).save(f'{root}/art/brief-room-2.webp', quality=88, method=6)
v = np.clip(a * 3.2, 0, None); v = (v / (1 + v)) ** (1 / 2.2); Image.fromarray((v * 255).astype(np.uint8)).save(f'{root}/shots/room.png')
import os
print([os.path.getsize(f'{root}/art/{f}') for f in ('brief-room.webp', 'brief-room-2.webp')])
