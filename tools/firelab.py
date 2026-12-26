# The last step of tools/firelab.mjs: light to picture (a little glow, a film's curve) and all of them on one sheet.
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
d, W, H, cols, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
names = json.load(open(d + '/names.json')); rows = -(-len(names) // cols); sheet = Image.new('RGB', (cols * W, rows * H))
for i, (name, f, exp) in enumerate(names):
    p = np.fromfile(f, np.float32).reshape(H, W, 4)[::-1, :, :3] * exp
    if not np.isfinite(p).all(): print('nan in', name)
    glow = Image.fromarray((np.clip(p - 1.0, 0, 8) / 8 * 255).astype(np.uint8)).resize((W // 4, H // 4), Image.BOX).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BILINEAR)
    g = np.asarray(glow).astype(np.float32) / 255 * 8
    p = p + g * 0.12; p = p * (2.51 * p + 0.03) / (p * (2.43 * p + 0.59) + 0.14)
    im = Image.fromarray((np.clip(p, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)); ImageDraw.Draw(im).text((6, 4), name, fill=(255, 255, 255)); sheet.paste(im, (i % cols * W, i // cols * H))
sheet.save(out, quality=88); print(out, sheet.size)
