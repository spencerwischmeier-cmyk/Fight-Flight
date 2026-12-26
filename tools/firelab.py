# The last step of tools/firelab.mjs: light to picture with the game's own glow, curve and grade (tools/gradelab.py; round 19: with a film's curve of its own the lab showed
# orange where the game's page had salmon) and all of them on one sheet. LAB_FILM=1: the plain film's curve, as before.
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
d, W, H, cols, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from gradelab import render, SETS
SKIES = SETS.get('new', {}).get('skies', {}); film = os.environ.get('LAB_FILM')
names = json.load(open(d + '/names.json')); rows = -(-len(names) // cols); sheet = Image.new('RGB', (cols * W, rows * H))
for i, (name, f, exp, hour) in enumerate(names):
    G = SKIES.get({'back': 'noon'}.get(hour, hour))
    if G and not film:
        p = np.nan_to_num(np.fromfile(f, np.float32).reshape(H, W, 4)[::-1, :, :3], nan=0., posinf=160., neginf=0.)
        im = Image.fromarray(render(p, dict(G))); ImageDraw.Draw(im).text((6, 4), name, fill=(255, 255, 255)); sheet.paste(im, (i % cols * W, i // cols * H)); continue
    p = np.fromfile(f, np.float32).reshape(H, W, 4)[::-1, :, :3] * exp
    if not np.isfinite(p).all(): print('nan in', name)
    glow = Image.fromarray((np.clip(p - 1.0, 0, 8) / 8 * 255).astype(np.uint8)).resize((W // 4, H // 4), Image.BOX).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BILINEAR)
    g = np.asarray(glow).astype(np.float32) / 255 * 8
    p = p + g * 0.12; p = p * (2.51 * p + 0.03) / (p * (2.43 * p + 0.59) + 0.14)
    im = Image.fromarray((np.clip(p, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)); ImageDraw.Draw(im).text((6, 4), name, fill=(255, 255, 255)); sheet.paste(im, (i % cols * W, i // cols * H))
sheet.save(out, quality=88); print(out, sheet.size)
