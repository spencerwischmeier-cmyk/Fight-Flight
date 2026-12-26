# The drawing half of tools/tonetabletest.node.mjs, on tools/sceneryview.py's own way of talking to the software OpenGL.
import sys, json
import numpy as np
where, viewer = sys.argv[1], sys.argv[2]; src = open(viewer).read(); sys.argv = [viewer, where]
try: exec(compile(src[:src.index('pics = []')], viewer, 'exec'))
except (OSError, AssertionError) as e: print(e); sys.exit(3)
T = S['tone']; rng = np.random.default_rng(7); N = 32
lum = 2.0 ** rng.uniform(-13, 3.4, (H, W, 1)); hue = rng.dirichlet((1, 1, 1), (H, W)) * 3; pure = rng.uniform(0, 1, (H, W, 1)) ** 1.5; mild = np.arange(W)[None, :, None] < W // 2      # (the left half: greys to colours as the world has them; the right: up to pure ones)
col = lum * (1 + (hue - 1) * pure * np.where(mild, 0.35, 1.0)); a = np.ones((H, W, 4), np.float32); a[..., :3] = np.clip(col, 0, 12)
def full(p, u, f, w, h):
    gl.glBindFramebuffer(0x8D40, f); gl.glViewport(0, 0, w, h); gl.glDisable(0x0B71); gl.glDisable(0x0BE2); gl.glDisable(0x0B44); gl.glUseProgram(p[0]); setu(p[1], u)
    vao = gen('glGenVertexArrays'); gl.glBindVertexArray(vao); gl.glBindBuffer(0x8892, triB); loc = gl.glGetAttribLocation(p[0], b'position'); gl.glEnableVertexAttribArray(loc); gl.glVertexAttribPointer(loc, 3, 0x1406, 0, 0, 0); gl.glDrawArrays(4, 0, 3)
ct = gen('glGenTextures'); gl.glBindTexture(0x0DE1, ct); gl.glTexImage2D(0x0DE1, 0, 0x8814, W, H, 0, 0x1908, 0x1406, a.ctypes.data); gl.glTexParameteri(0x0DE1, 0x2801, 0x2600); gl.glTexParameteri(0x0DE1, 0x2800, 0x2600)
tf, tt = target(N * N, N, False, 0x881A, 0x140B); of, ot = target(W, H, False, 0x8814, 0x1406)
bake, sums, table = (program(T['vert'], T[k], {}, True) for k in ('bake', 'sums', 'table'))
def got(p, u):
    full(p, u, of, W, H); o = np.empty((H, W, 4), np.float32); gl.glReadPixels(0, 0, W, H, 0x1908, 0x1406, o.ctypes.data); return o[..., :3] * 255
for g in T['grades']:
    full(bake, g['u'], tf, N * N, N); A = got(sums, {**g['u'], 'uColours': ct}); B = got(table, {**g['u'], 'uColours': ct, 'uTable': tt}); d = np.abs(A - B).max(-1); w = np.unravel_index(d.argmax(), d.shape)
    print(json.dumps({'sky': g['sky'], 'mean': float(d.mean()), 'most99': float(np.percentile(d, 99)), 'most999': float(np.percentile(d, 99.9)), 'most': float(d.max()), 'at': [float(x) for x in a[w][:3]], 'world': float(np.percentile(d[:, :W // 2], 99.9))}))
if gl.glGetError(): print('GL error'); sys.exit(1)
