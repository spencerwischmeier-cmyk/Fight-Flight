# (The milliseconds it prints are processor time, both cores together, so another busy program does not count; the first of a kind includes building its shaders.)
# Draws what tools/sceneryview.mjs has written out, with the machine's software OpenGL ES and no browser.
import os, sys, json, time, ctypes as C
import numpy as np
from PIL import Image
os.environ['EGL_PLATFORM'] = 'surfaceless'; os.environ['LIBGL_ALWAYS_SOFTWARE'] = '1'
egl, gl = C.CDLL('libEGL.so.1'), C.CDLL('libGLESv2.so.2')
P, I, U, F, B = C.c_void_p, C.c_int, C.c_uint, C.c_float, C.c_char_p
egl.eglGetProcAddress.restype = P
dpy = C.CFUNCTYPE(P, U, P, P)(egl.eglGetProcAddress(b'eglGetPlatformDisplayEXT'))(0x31DD, None, None)
egl.eglInitialize.argtypes = [P] * 3; egl.eglInitialize(dpy, None, None); egl.eglBindAPI(0x30A0)
egl.eglCreateContext.restype = P; egl.eglCreateContext.argtypes = [P] * 4
ctx = egl.eglCreateContext(dpy, None, None, (I * 3)(0x3098, 3, 0x3038))
egl.eglMakeCurrent.argtypes = [P] * 4; assert egl.eglMakeCurrent(dpy, None, None, ctx)
gl.glVertexAttribPointer.argtypes = [U, I, U, C.c_ubyte, I, P]
gl.glTexImage2D.argtypes = [U, I, I, I, I, I, U, U, P]
gl.glBufferData.argtypes = [U, C.c_ssize_t, P, U]
gl.glDrawElements.argtypes = [U, I, U, P]; gl.glDrawElementsInstanced.argtypes = [U, I, U, P, I]
gl.glReadPixels.argtypes = [I, I, I, I, U, U, P]
gl.glClearColor.argtypes = [F] * 4; gl.glClearDepthf.argtypes = [F]
gl.glGetUniformLocation.argtypes = [U, B]; gl.glGetAttribLocation.argtypes = [U, B]
for n in ('1', '2', '3', '4'): getattr(gl, f'glUniform{n}fv').argtypes = [I, I, P]
for n in ('3', '4'): getattr(gl, f'glUniformMatrix{n}fv').argtypes = [I, I, C.c_ubyte, P]
def gen(fn): v = U(); getattr(gl, fn)(1, C.byref(v)); return v.value

where = sys.argv[1]; S = json.load(open(where + 'scene.json')); W, H = S['w'], S['h']
KIND = {'Uint8Array': (np.uint8, 0x1401), 'Uint8ClampedArray': (np.uint8, 0x1401), 'Float32Array': (np.float32, 0x1406), 'Uint16Array': (np.uint16, 0x1403), 'Uint32Array': (np.uint32, 0x1405), 'Int16Array': (np.int16, 0x1402), 'Int8Array': (np.int8, 0x1400)}
read = lambda f: open(where + f, 'rb').read()

def shader(kind, text):
    s = gl.glCreateShader(kind); t = text.encode(); gl.glShaderSource(s, 1, (B * 1)(t), None); gl.glCompileShader(s)
    ok = I(); gl.glGetShaderiv(s, 0x8B81, C.byref(ok))
    if not ok.value:
        log = C.create_string_buffer(4000); gl.glGetShaderInfoLog(s, 4000, None, log); print(log.value.decode()[:1500])
        import re
        for m in sorted({int(x) for x in re.findall(r'0:(\d+)\(', log.value.decode())})[:4]: print(m, text.split('\n')[m - 1])
        sys.exit(1)
    return s
progs = {}
def program(vert, frag, defines, raw):
    key = (vert, frag, json.dumps(defines))
    if key in progs: return progs[key]
    d = ''.join(f'#define {k} {v}\n' for k, v in defines.items())
    if raw: v, f = '#version 300 es\n' + d + vert, '#version 300 es\n' + d + frag
    else:
        top = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler3D;\n' + d
        both = '#define varying {}\n#define texture2D texture\n#define texture2DLodEXT textureLod\nuniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;\n'
        v = top + '#define attribute in\n' + both.format('out') + 'uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix; uniform mat3 normalMatrix;\nin vec3 position, normal; in vec2 uv;\n#ifdef USE_INSTANCING\nin mat4 instanceMatrix;\n#endif\n' + vert
        f = top + both.format('in') + 'layout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n' + frag
    p = gl.glCreateProgram(); gl.glAttachShader(p, shader(0x8B31, v)); gl.glAttachShader(p, shader(0x8B30, f)); gl.glLinkProgram(p)
    ok = I(); gl.glGetProgramiv(p, 0x8B82, C.byref(ok)); 
    if not ok.value:
        log = C.create_string_buffer(4000); gl.glGetProgramInfoLog(p, 4000, None, log); print('LINK', log.value.decode()[:1500]); sys.exit(1)
    n = I(); gl.glGetProgramiv(p, 0x8B86, C.byref(n)); us = {}
    for i in range(n.value):
        name = C.create_string_buffer(200); size, typ = I(), U(); gl.glGetActiveUniform(p, i, 200, None, C.byref(size), C.byref(typ), name)
        nm = name.value.decode(); us[nm.replace('[0]', '')] = (gl.glGetUniformLocation(p, name.value), typ.value, size.value)
    if os.environ.get('SAMPLERS'): print('samplers', sum(1 for v in us.values() if v[1] in (0x8B5E, 0x8B5F, 0x8B60, 0x8B62)), ' '.join(k for k, v in us.items() if v[1] in (0x8B5E, 0x8B5F, 0x8B60, 0x8B62)))
    progs[key] = (p, us); return progs[key]

texs, bufs = {}, {}
def texture(t):
    key = t.get('file', 'none')
    if key in texs: return texs[key]
    id = gen('glGenTextures'); texs[key] = id; gl.glBindTexture(0x0DE1, id)
    if 'file' not in t:
        gl.glTexImage2D(0x0DE1, 0, 0x881A, 1, 1, 0, 0x1908, 0x1406, np.array([0, 0, 0, 1], np.float32).ctypes.data)
        gl.glTexParameteri(0x0DE1, 0x2801, 0x2601); return id
    a = np.frombuffer(read(t['file']), KIND[t['kind']][0]); chan = a.size // (t['w'] * t['h'])
    fmt = {1: 0x1903, 2: 0x8227, 4: 0x1908}[chan]; half = t['kind'] == 'Uint16Array'
    inner = {(1, 0): 0x8229, (2, 0): 0x822B, (4, 0): 0x8058, (1, 1): 0x822E, (2, 1): 0x8230, (4, 1): 0x8814, (1, 2): 0x822D, (2, 2): 0x822F, (4, 2): 0x881A}[(chan, 2 if half else int(t['kind'] == 'Float32Array'))]
    gl.glPixelStorei(0x0CF5, 1)
    gl.glTexImage2D(0x0DE1, 0, inner, t['w'], t['h'], 0, fmt, 0x140B if half else KIND[t['kind']][1], a.ctypes.data)
    if t['mips']: gl.glGenerateMipmap(0x0DE1)
    gl.glTexParameteri(0x0DE1, 0x2801, 0x2703 if t['mips'] else 0x2601 if t['linear'] else 0x2600); gl.glTexParameteri(0x0DE1, 0x2800, 0x2601 if t['linear'] else 0x2600)
    if t.get('aniso', 1) > 1: gl.glTexParameterf(0x0DE1, 0x84FE, C.c_float(t['aniso']))
    gl.glTexParameteri(0x0DE1, 0x2802, 0x2901 if t['repeatS'] else 0x812F); gl.glTexParameteri(0x0DE1, 0x2803, 0x2901 if t['repeatT'] else 0x812F)
    return id
def buffer(target, f):
    if (target, f) not in bufs:
        b = bufs[(target, f)] = gen('glGenBuffers'); d = read(f); gl.glBindBuffer(target, b); gl.glBufferData(target, len(d), d, 0x88E4)
    gl.glBindBuffer(target, bufs[(target, f)])
def setu(us, vals):
    unit = 0
    for k, v in vals.items():
        if k not in us: continue
        loc, typ, size = us[k]
        if typ in (0x8B5E, 0x8B5F):
            gl.glActiveTexture(0x84C0 + unit); gl.glBindTexture(0x0DE1, v if isinstance(v, int) else texture(v)); gl.glUniform1i(loc, unit); unit += 1; continue
        if isinstance(v, dict): continue
        a = np.array(v, np.float32); p = a.ctypes.data
        if typ == 0x1406: gl.glUniform1fv(loc, a.size, p)
        elif typ == 0x8B50: gl.glUniform2fv(loc, a.size // 2, p)
        elif typ == 0x8B51: gl.glUniform3fv(loc, a.size // 3, p)
        elif typ == 0x8B52: gl.glUniform4fv(loc, a.size // 4, p)
        elif typ == 0x8B5B: gl.glUniformMatrix3fv(loc, 1, 0, p)
        elif typ == 0x8B5C: gl.glUniformMatrix4fv(loc, 1, 0, p)
        else: gl.glUniform1i(loc, int(v[0]))

def target(w, h, depth, inner, typ):
    f, t = gen('glGenFramebuffers'), gen('glGenTextures'); gl.glBindFramebuffer(0x8D40, f); gl.glBindTexture(0x0DE1, t)
    gl.glTexImage2D(0x0DE1, 0, inner, w, h, 0, 0x1908, typ, None); gl.glTexParameteri(0x0DE1, 0x2801, 0x2601); gl.glTexParameteri(0x0DE1, 0x2800, 0x2601)
    gl.glTexParameteri(0x0DE1, 0x2802, 0x812F); gl.glTexParameteri(0x0DE1, 0x2803, 0x812F)
    gl.glFramebufferTexture2D(0x8D40, 0x8CE0, 0x0DE1, t, 0)
    if depth: r = gen('glGenRenderbuffers'); gl.glBindRenderbuffer(0x8D41, r); gl.glRenderbufferStorage(0x8D41, 0x8CAC, w, h); gl.glFramebufferRenderbuffer(0x8D40, 0x8D00, 0x8D41, r)
    assert gl.glCheckFramebufferStatus(0x8D40) == 0x8CD5, 'no picture to draw into'
    return f, t
hdr, hdrT = target(W, H, True, 0x881A, 0x140B); OW, OH = map(int, os.environ['LAST'].split('x')) if os.environ.get('LAST') else (W, H); out, outT = target(OW, OH, False, 0x8058, 0x1401)      # (LAST=1688x780: the last pass at a size of its own, as on a phone that has gone down a step)
FACT = {208: 0x0306, 200: 0, 201: 1, 204: 0x0302, 205: 0x0303}
gl.glEnable(0x8642) if False else None
tri = np.array([-1, -1, 0, 3, -1, 0, -1, 3, 0], np.float32); triB = gen('glGenBuffers'); gl.glBindBuffer(0x8892, triB); gl.glBufferData(0x8892, tri.nbytes, tri.ctypes.data, 0x88E4)
# the glow, as Post.render makes it (src/post.js): six pictures down, four up again
OVER = '#version 300 es\nprecision highp float; in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }'
sizes, w, h = [], W, H
for i in range(6): w, h = max(2, int(w / 2 + .5)), max(2, int(h / 2 + .5)); sizes.append((w, h))
downs, ups = [target(*z, False, 0x881A, 0x140B) for z in sizes], [target(*z, False, 0x881A, 0x140B) for z in sizes[:5]]
def over(to, size, frag, vals, vert=None):
    gl.glBindFramebuffer(0x8D40, to); gl.glViewport(0, 0, *size); p, us = program(vert or OVER[16:], frag, {}, True); gl.glUseProgram(p); setu(us, vals)
    vao = gen('glGenVertexArrays'); gl.glBindVertexArray(vao); gl.glBindBuffer(0x8892, triB); loc = gl.glGetAttribLocation(p, b'position'); gl.glEnableVertexAttribArray(loc); gl.glVertexAttribPointer(loc, 3, 0x1406, 0, 0, 0); gl.glDrawArrays(4, 0, 3)
def glow(lo_hi, g):
    src, (sw, sh) = hdrT, (W, H)
    for i in range(6): over(downs[i][0], sizes[i], S['down'], {'uTex': src, 'uTexel': [1 / sw, 1 / sh], 'uFrom': lo_hi, 'uFirst': [int(i == 0)]}); src, (sw, sh) = downs[i][1], sizes[i]
    for i in range(4, 0, -1): over(ups[i][0], sizes[i], S['up'], {'uTex': src, 'uAdd': downs[i][1], 'uTexel': [1 / sw, 1 / sh], **({'uVeilK': [1 / max(g['uBloomStrength'][0], 1e-3) if i == 1 else 0], 'uHdr': hdrT, 'uRes': [W, H], 'uSun': g['uSun'], 'uSunGlare': g['uSunGlare']} if S.get('upVert') else {})}, S.get('upVert')); src, (sw, sh) = ups[i][1], sizes[i]      # (round 31: the last of them has the sun's wide veil)
    return src
pics = []
for fr in S['frames']:
    t0 = time.process_time(); gl.glBindFramebuffer(0x8D40, hdr); gl.glViewport(0, 0, W, H); gl.glDepthMask(1); gl.glClearColor(0., 0., 0., 1.); gl.glClear(0x4100); gl.glEnable(0x0B71); gl.glDepthFunc(0x0203)
    V, Pm = np.array(fr['view']).reshape(4, 4).T, np.array(fr['proj'])
    for d in fr['draws']:
        p, us = program(d['vert'], d['frag'], {**d['defines'], **({'USE_INSTANCING': ''} if 'instanceMatrix' in d['attrs'] else {})}, d['raw']); gl.glUseProgram(p)
        M = np.array(d['model']).reshape(4, 4).T; MV = V @ M
        setu(us, {**d['uniforms'], 'modelMatrix': M.T.ravel(), 'viewMatrix': V.T.ravel(), 'modelViewMatrix': MV.T.ravel(), 'projectionMatrix': Pm, 'normalMatrix': np.linalg.inv(MV[:3, :3]).ravel(), 'cameraPosition': fr['cam']})
        vao = gen('glGenVertexArrays'); gl.glBindVertexArray(vao)
        for k, a in d['attrs'].items():
            loc = gl.glGetAttribLocation(p, k.encode())
            if loc < 0: continue
            buffer(0x8892, a['file']); rows = 4 if a['size'] == 16 else 1; sz = np.dtype(KIND[a['kind']][0]).itemsize
            for r in range(rows):
                gl.glEnableVertexAttribArray(loc + r); gl.glVertexAttribPointer(loc + r, a['size'] // rows, KIND[a['kind']][1], int(a['norm']), a['size'] * sz if rows > 1 else 0, r * 4 * sz); gl.glVertexAttribDivisor(loc + r, a['each'])
        if d['blend']: gl.glEnable(0x0BE2); gl.glBlendFuncSeparate(FACT[d['blend'][0]], FACT[d['blend'][1]], 0, 1)
        else: gl.glDisable(0x0BE2)
        if d['both']: gl.glDisable(0x0B44)
        else: gl.glEnable(0x0B44); gl.glCullFace(0x0404 if d['back'] else 0x0405)
        gl.glDepthMask(1 if d['depthWrite'] else 0); mode = 0 if d['points'] else 4
        if d['index']:
            buffer(0x8893, d['index']['file']); ty = KIND[d['index']['kind']][1]
            gl.glDrawElementsInstanced(mode, d['count'], ty, None, d['inst']) if d['inst'] else gl.glDrawElements(mode, d['count'], ty, None)
        elif d['inst']: gl.glDrawArraysInstanced(mode, 0, d['count'], d['inst'])
        else: gl.glDrawArrays(mode, 0, d['count'])
    gl.glFinish(); ms = (time.process_time() - t0) * 1000
    gl.glBindFramebuffer(0x8D40, out); gl.glDisable(0x0B71); gl.glDisable(0x0BE2); gl.glDisable(0x0B44)
    bloomT = glow(fr['from'], {'uBloomStrength': [0], 'uSun': [0, 0, 1, 0], 'uSunGlare': [0, 0, 0, 0], **fr['grade']})
    if fr.get('dump'):
        os.makedirs(os.path.dirname(fr['dump']), exist_ok=True); a = np.empty((H, W, 4), np.float16); gl.glBindFramebuffer(0x8D40, hdr); gl.glReadPixels(0, 0, W, H, 0x1908, 0x140B, a.ctypes.data); a.tofile(fr['dump'] + '.hdr'); json.dump({'w': W, 'h': H, 'sky': fr['sky'], 'grade': {k: x for k, x in fr['grade'].items() if k != 'uNoise'}}, open(fr['dump'] + '.json', 'w'))
    gl.glBindFramebuffer(0x8D40, out); gl.glViewport(0, 0, OW, OH)
    p, us = program(S['finalVert'], S['final'], {}, True); gl.glUseProgram(p)
    setu(us, {'uHdr': hdrT, 'uBloom': bloomT, 'uProbe': {}, 'uNoise': {}, 'uExposure': [0.5], 'uTime': [fr['time']], 'uTone': [0], 'uBloomStrength': [0], 'uGrain': [0], 'uStrain': [0], 'uRes': [W, H], 'uHeat': [0, 0, 1, 0], **fr['grade']})
    vao = gen('glGenVertexArrays'); gl.glBindVertexArray(vao); gl.glBindBuffer(0x8892, triB); loc = gl.glGetAttribLocation(p, b'position'); gl.glEnableVertexAttribArray(loc); gl.glVertexAttribPointer(loc, 3, 0x1406, 0, 0, 0); gl.glDrawArrays(4, 0, 3)
    a = np.empty((OH, OW, 4), np.uint8); gl.glReadPixels(0, 0, OW, OH, 0x1908, 0x1401, a.ctypes.data); pics.append(a[::-1, :, :3].copy()); print(f'{ms:.0f} ms', 'GL error' if gl.glGetError() else '', end='  ', flush=True)
print()
W, H = OW, OH; cols = min(S['cols'], len(pics)); rows = -(-len(pics) // cols); sheet = np.zeros((rows * (H + 4) - 4, cols * (W + 4) - 4, 3), np.uint8)
for i, a in enumerate(pics): y, x = i // cols * (H + 4), i % cols * (W + 4); sheet[y:y + H, x:x + W] = a
Image.fromarray(sheet).save(S['out'])
