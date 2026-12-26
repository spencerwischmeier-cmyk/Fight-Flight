# Puts pictures on one sheet with their names, and prints how bright each is: the 1st, 50th and 99th hundredth of its light (0 to 255) and its mean colour.
# usage: python3 -I tools/lightsheet.py out.jpg columns width a.png b.png ...
import sys
from PIL import Image, ImageDraw
import numpy as np
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); names = sys.argv[4:]
ims = [Image.open(n).convert('RGB') for n in names]; h = max(round(i.height * w / i.width) for i in ims)
s = Image.new('RGB', (cols * w, -(-len(ims) // cols) * h))
for k, (n, i) in enumerate(zip(names, ims)):
    a = np.asarray(i, np.float32); l = a @ np.array([.2126, .7152, .0722], np.float32); n = n.split('/')[-1][:-4]
    print(f'{n:14} dark {np.percentile(l, 1):4.0f}  middle {np.percentile(l, 50):4.0f}  bright {np.percentile(l, 99):4.0f}  mean {a.mean((0, 1)).round().astype(int)}')
    i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); ImageDraw.Draw(i).text((6, 4), n, fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0)); s.paste(i, (k % cols * w, k // cols * h))
s.save(out, quality=88)
