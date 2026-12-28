# The counting half of tools/pixelcost.mjs: draws the views tools/sceneryview.mjs wrote out (its scene.json) once as they are, then each thing again with its
# counting shader, added up; prints one JSON line a view. Uses tools/sceneryview.py's own way of talking to the machine's software OpenGL.
import sys, json, re, ctypes as C, subprocess, os
import numpy as np
where, viewer, mine = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(viewer).read(); cut = src.index("pics = []"); S = json.load(open(where + 'scene.json')); sys.argv = [viewer, where]
exec(compile(src[:cut], viewer, 'exec'))
pairs, made = {}, {}
def key(d): return json.dumps([d['frag'], d['defines'], d['raw'], 'instanceMatrix' in d['attrs']])
for fr in S['frames']:
    for d in fr['draws']: pairs.setdefault(key(d), d)
def full(d, defs):
    ds = ''.join(f'#define {k} {v}\n' for k, v in defs.items())
    if d['raw']: return '#version 300 es\n' + ds + d['frag']
    return '#version 300 es\nprecision highp float; precision highp int; precision highp sampler3D;\n' + ds + '#define varying in\n#define texture2D texture\n#define texture2DLodEXT textureLod\nuniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;\nlayout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n' + d['frag']
ks = list(pairs); inst = lambda d: {**d['defines'], **({'USE_INSTANCING': ''} if 'instanceMatrix' in d['attrs'] else {})}
job = [full(pairs[k], inst(pairs[k])) for k in ks] + ['#version 300 es\n' + S['final']]
r = subprocess.run(['node', mine, '--write'], input=json.dumps(job), capture_output=True, text=True)
if r.returncode: print(r.stderr[:2000]); sys.exit(1)
ans = json.loads(r.stdout)
for k, a in zip(ks + ['final'], ans): made[k] = a
def cprog(vert, defs, raw, k, frag):      # (sceneryview.py's program(), with the counting fragment shader put in whole)
    kk = ('count', vert, k)
    if kk in progs: return progs[kk]
    old = shader
    def sw(kind, text): return old(kind, frag if kind == 0x8B30 else text)
    globals()['shader'] = sw
    try: got = program(vert, frag, defs, raw)
    finally: globals()['shader'] = old
    progs[kk] = got; return got
cnt, cntT = target(W, H, False, 0x8814, 0x1406)
gl.glFramebufferRenderbuffer.argtypes = [U, U, U, U]
v = I(); gl.glBindFramebuffer(0x8D40, hdr); gl.glGetFramebufferAttachmentParameteriv(0x8D40, 0x8D00, 0x8CD1, C.byref(v)); depthRB = v.value
gl.glBindFramebuffer(0x8D40, cnt); gl.glFramebufferRenderbuffer(0x8D40, 0x8D00, 0x8D41, depthRB); assert gl.glCheckFramebufferStatus(0x8D40) == 0x8CD5
gl.glPolygonOffset.argtypes = [F, F]
def draw(d, p, us, V, Pm, fr):
    M = np.array(d['model']).reshape(4, 4).T; MV = V @ M; gl.glUseProgram(p)
    setu(us, {**d['uniforms'], 'modelMatrix': M.T.ravel(), 'viewMatrix': V.T.ravel(), 'modelViewMatrix': MV.T.ravel(), 'projectionMatrix': Pm, 'normalMatrix': np.linalg.inv(MV[:3, :3]).ravel(), 'cameraPosition': fr['cam']})
    vao = gen('glGenVertexArrays'); gl.glBindVertexArray(vao)
    for k, a in d['attrs'].items():
        loc = gl.glGetAttribLocation(p, k.encode())
        if loc < 0: continue
        buffer(0x8892, a['file']); rows = 4 if a['size'] == 16 else 1; sz = np.dtype(KIND[a['kind']][0]).itemsize
        for r in range(rows):
            gl.glEnableVertexAttribArray(loc + r); gl.glVertexAttribPointer(loc + r, a['size'] // rows, KIND[a['kind']][1], int(a['norm']), a['size'] * sz if rows > 1 else 0, r * 4 * sz); gl.glVertexAttribDivisor(loc + r, a['each'])
    if d['both']: gl.glDisable(0x0B44)
    else: gl.glEnable(0x0B44); gl.glCullFace(0x0404 if d['back'] else 0x0405)
    mode = 0 if d['points'] else 4
    if d['index']:
        buffer(0x8893, d['index']['file']); ty = KIND[d['index']['kind']][1]
        gl.glDrawElementsInstanced(mode, d['count'], ty, None, d['inst']) if d['inst'] else gl.glDrawElements(mode, d['count'], ty, None)
    elif d['inst']: gl.glDrawArraysInstanced(mode, 0, d['count'], d['inst'])
    else: gl.glDrawArrays(mode, 0, d['count'])
many = None
if os.environ.get('HOT'):          # (eight pictures at once, for the statements of one shader)
    many = gen('glGenFramebuffers'); gl.glBindFramebuffer(0x8D40, many); manyT = []
    for i in range(8):
        t = gen('glGenTextures'); gl.glBindTexture(0x0DE1, t); gl.glTexImage2D(0x0DE1, 0, 0x8814, W, H, 0, 0x1908, 0x1406, None); gl.glTexParameteri(0x0DE1, 0x2801, 0x2600); gl.glTexParameteri(0x0DE1, 0x2800, 0x2600); gl.glFramebufferTexture2D(0x8D40, 0x8CE0 + i, 0x0DE1, t, 0); manyT.append(t)
    gl.glFramebufferRenderbuffer(0x8D40, 0x8D00, 0x8D41, depthRB); gl.glDrawBuffers(8, (U * 8)(*[0x8CE0 + i for i in range(8)])); assert gl.glCheckFramebufferStatus(0x8D40) == 0x8CD5
def allMany():
    a = np.empty((H, W, 4), np.float32); r = []; gl.glBindFramebuffer(0x8D40, many)
    for i in range(8): gl.glReadBuffer(0x8CE0 + i); gl.glReadPixels(0, 0, W, H, 0x1908, 0x1406, a.ctypes.data); r += list(a.reshape(-1, 4).sum(0, dtype=np.float64))
    gl.glReadBuffer(0x8CE0); return r
def pixels(f):
    a = np.empty((H, W, 4), np.float32); gl.glBindFramebuffer(0x8D40, f); gl.glReadPixels(0, 0, W, H, 0x1908, 0x1406, a.ctypes.data); return a
for n, fr in enumerate(S['frames']):
    gl.glBindFramebuffer(0x8D40, hdr); gl.glViewport(0, 0, W, H); gl.glDepthMask(1); gl.glDisable(0x8037); gl.glDisable(0x0BE2); gl.glClearColor(0., 0., 0., 1.); gl.glClear(0x4100); gl.glEnable(0x0B71); gl.glDepthFunc(0x0203)
    V, Pm = np.array(fr['view']).reshape(4, 4).T, np.array(fr['proj'])
    for d in fr['draws']:                    # what a phone's chip knows before it colours a point: what is in front
        if d['see'] or not d['depthWrite']: continue
        p, us = program(d['vert'], d['frag'], inst(d), d['raw']); gl.glDepthMask(1); draw(d, p, us, V, Pm, fr)
    gl.glDepthMask(0); gl.glEnable(0x8037); gl.glPolygonOffset(-1., -2.); gl.glBlendFunc(1, 1)
    rows = {}
    for d in fr['draws']:
        a = made[key(d)]
        if a.get('error'): rows.setdefault(d['name'] or '?', {'error': a['error']}); continue
        p, us = cprog(d['vert'], inst(d), d['raw'], key(d), a['text']); gl.glBindFramebuffer(0x8D40, cnt); gl.glClearColor(0., 0., 0., 0.); gl.glClear(0x4000); gl.glEnable(0x0BE2)
        draw(d, p, us, V, Pm, fr); c = pixels(cnt).reshape(-1, 4).astype(np.float64)
        q = rows.setdefault(d['name'] or '?', {'points': 0, 'sums': 0, 'looks': 0, 'looks3': 0, 'worst': 0, 'draws': 0, 'most': a['most']}); on = c[:, 3] > 0; q['draws'] += 1
        if 'error' in q or not on.any(): continue
        q['points'] += c[:, 3].sum(); q['sums'] += c[:, 0].sum(); q['looks'] += c[:, 1].sum(); q['looks3'] += c[:, 2].sum(); q['worst'] = max(q['worst'], float(np.percentile(c[on, 0] / c[on, 3], 95)))
    if os.environ.get('HOT'):              # one shader's statements, each by itself
        like, by = os.environ['HOT'], {}
        for d in fr['draws']:
            if like in (d['name'] or ''): by.setdefault(key(d), []).append(d)
        for k, ds in sorted(by.items(), key=lambda q: -len(q[1]))[:int(os.environ.get('HOT_KINDS', 1))]:
            r = subprocess.run(['node', mine, '--hot'], input=full(ds[0], inst(ds[0])), capture_output=True, text=True); R = json.loads(r.stdout); got = {}
            for o in R['out']:
                for d in ds:
                    p, us = cprog(d['vert'], inst(d), d['raw'], (k, tuple(o['only'])), o['text']); gl.glBindFramebuffer(0x8D40, many); gl.glClearColor(0., 0., 0., 0.); gl.glClear(0x4000); gl.glEnable(0x0BE2); draw(d, p, us, V, Pm, fr)
                    c = allMany(); got[-1] = got.get(-1, 0) + c[31]
                    for j, i in enumerate(o['only']): got[i] = got.get(i, 0) + c[j]
            pts = got.pop(-1) / max(1, len(R['out']))
            print(f"HOT {ds[0]['name']} in view {n}: its dearest statements, a point it colours (a look counts as 30 sums)")
            top = sorted(got, key=lambda i: -got[i])
            for i in top[:int(os.environ.get('HOT_SHOW', 60))]: l = R['list'][i]; print(f"HOT {got[i] / max(1, pts):7.1f}  of {l['sums']:4.0f} sums {l['looks']} looks  {l['in']}: {l['text']}")
    gl.glDisable(0x8037)
    if gl.glGetError(): print('GL error')
    # (round 29: the finished picture first. Until then the sea, the sky and all that is seen through were missing in what the last pass was counted over: it took them for one black, with no edge and no speck in it)
    gl.glBindFramebuffer(0x8D40, hdr); gl.glDepthMask(1); gl.glDisable(0x0BE2); gl.glClearColor(0., 0., 0., 1.); gl.glClear(0x4100); gl.glEnable(0x0B71); gl.glDepthFunc(0x0203)
    for d in fr['draws']:
        p, us = program(d['vert'], d['frag'], inst(d), d['raw'])
        if d['blend']: gl.glEnable(0x0BE2); gl.glBlendFuncSeparate(FACT[d['blend'][0]], FACT[d['blend'][1]], 0, 1)
        else: gl.glDisable(0x0BE2)
        gl.glDepthMask(1 if d['depthWrite'] else 0); draw(d, p, us, V, Pm, fr)
    gl.glDepthMask(0); gl.glDisable(0x0BE2)
    a = made['final']
    if not a.get('error'):
        p, us = cprog(S['finalVert'], {}, True, 'final', a['text']); gl.glUseProgram(p); gl.glBindFramebuffer(0x8D40, cnt); gl.glClear(0x4000); gl.glDisable(0x0B71); gl.glDisable(0x0B44)
        setu(us, {'uHdr': hdrT, 'uBloom': {}, 'uProbe': {}, 'uNoise': {}, 'uExposure': [0.5], 'uTime': [fr['time']], 'uTone': [0], 'uBloomStrength': [0.1], 'uGrain': [0.02], 'uStrain': [0], 'uRes': [W, H], 'uHeat': [0, 0, 1, 0], **fr['grade']})
        vao = gen('glGenVertexArrays'); gl.glBindVertexArray(vao); gl.glBindBuffer(0x8892, triB); loc = gl.glGetAttribLocation(p, b'position'); gl.glEnableVertexAttribArray(loc); gl.glVertexAttribPointer(loc, 3, 0x1406, 0, 0, 0); gl.glDrawArrays(4, 0, 3)
        c = pixels(cnt).reshape(-1, 4).astype(np.float64)
        if 'last pass' in 'the ' + os.environ.get('HOT', '-'):
            R = json.loads(subprocess.run(['node', mine, '--hot'], input=job[-1], capture_output=True, text=True).stdout); got = {}
            for o in R['out']:
                p, us = cprog(S['finalVert'], {}, True, ('final', tuple(o['only'])), o['text']); gl.glUseProgram(p); gl.glBindFramebuffer(0x8D40, many); gl.glClearColor(0., 0., 0., 0.); gl.glClear(0x4000); gl.glDisable(0x0B71)
                setu(us, {'uHdr': hdrT, 'uBloom': {}, 'uProbe': {}, 'uNoise': {}, 'uExposure': [0.5], 'uTime': [fr['time']], 'uTone': [0], 'uBloomStrength': [0.1], 'uGrain': [0.02], 'uStrain': [0], 'uRes': [W, H], 'uHeat': [0, 0, 1, 0], **fr['grade']})
                loc = gl.glGetAttribLocation(p, b'position'); gl.glEnableVertexAttribArray(loc); gl.glVertexAttribPointer(loc, 3, 0x1406, 0, 0, 0); gl.glDrawArrays(4, 0, 3); g = allMany()
                for j, i in enumerate(o['only']): got[i] = g[j]
            print(f"HOT the last pass in view {n}: its dearest statements, a point (a look counts as 30 sums)")
            for i in sorted(got, key=lambda i: -got[i])[:int(os.environ.get('HOT_SHOW', 60))]: l = R['list'][i]; print(f"HOT {got[i] / W / H:7.1f}  of {l['sums']:4.0f} sums {l['looks']} looks  {l['in']}: {l['text']}")
        rows['the last pass'] = {'points': c[:, 3].sum(), 'sums': c[:, 0].sum(), 'looks': c[:, 1].sum(), 'looks3': c[:, 2].sum(), 'worst': float(np.percentile(c[:, 0], 95)), 'draws': 1, 'most': a['most']}
    print('PIXELS ' + json.dumps({'n': n, 'all': W * H, 'rows': rows}))
