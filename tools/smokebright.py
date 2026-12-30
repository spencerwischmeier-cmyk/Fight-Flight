# How bright a phone's picture is: the mean of the lower half (0 to 255), sky left out by hand (the lower half), of each picture given. python3 tools/smokebright.py a.jpg ...
import sys
import numpy as np
from PIL import Image
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('RGB')).astype(float); l = a @ [0.2126, 0.7152, 0.0722]; h = l.shape[0]
    print(f"{f.split('/')[-1]:34s} lower half {l[h // 2:].mean():5.1f}  upper {l[:h // 2].mean():5.1f}  darkest tenth {np.percentile(l[h // 2:], 10):5.1f}  brightest {np.percentile(l, 99):5.1f}  color {a[h//2:].mean((0,1)).round()}")
