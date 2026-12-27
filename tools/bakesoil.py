#!/usr/bin/env python3
"""art/soil-2.webp out of art/soil.webp (git show 5a84cc58:art/soil.webp): the same four photographs side by side, without what they have in them that is broader than a stride or two.
A photograph 12 m wide laid end to end over a hillside is known by its big light and dark places: seen from 150 m up they made a weave with a thread every 12 m (rounds 24 and 25). What is
broader than about a metre comes from the noise in the shader, which does not repeat there.          python3 tools/bakesoil.py <the old picture> [art/soil-2.webp]"""
import sys
import numpy as np
from PIL import Image
old, out = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'art/soil-2.webp'
im = np.asarray(Image.open(old).convert('L')).astype(np.float32) / 255; new = im.copy(); f = np.fft.fftfreq(512) * 512; R = np.hypot(*np.meshgrid(f, f))
for name, s, low in (('grass', (slice(0, 512), slice(512, 1024)), 0.16), ('broken stone', (slice(512, 1024), slice(0, 512)), 0.35), ('beach stones', (slice(512, 1024), slice(512, 1024)), 0.25)):
    v = im[s]; t = np.clip((R - 3) / 13, 0, 1); keep = low + (1 - low) * t * t * (3 - 2 * t); w = np.real(np.fft.ifft2(np.fft.fft2(v - v.mean()) * keep)); w *= min(v.std() / w.std(), 1.22); new[s] = np.clip(v.mean() + w, 0, 1); print(name, 'was', v.std().round(3), 'is', new[s].std().round(3))
Image.fromarray((new * 255 + 0.5).astype(np.uint8)).save(out, quality=82, method=6)
