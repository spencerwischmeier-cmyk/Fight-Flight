# Runs what tools/glrecord.mjs wrote down of three.js's own calls on this machine's software graphics (Mesa), with no browser.
#   python3 -I tools/glreplay.py reflect <file>      what is in a program (its uniforms and attributes), as JSON
#   python3 -I tools/glreplay.py play <folder>       ops.json and blob.bin -> the pictures asked for (`save`)
import ctypes as C, json, os, sys, subprocess, io
os.environ['LIBGL_ALWAYS_SOFTWARE'] = '1'
E, G = C.CDLL('libEGL.so.1'), C.CDLL('libGLESv2.so.2')
E.eglGetPlatformDisplay.restype = E.eglCreateContext.restype = C.c_void_p
def begin():
    d = C.c_void_p(E.eglGetPlatformDisplay(0x31DD, None, None)); a, b, n = C.c_int(), C.c_int(), C.c_int()
    E.eglInitialize(d, C.byref(a), C.byref(b)); E.eglBindAPI(0x30A0)
    ca = (C.c_int * 3)(0x3040, 0x40, 0x3038); cfg = C.c_void_p(); E.eglChooseConfig(d, ca, C.byref(cfg), 1, C.byref(n))
    x = C.c_void_p(E.eglCreateContext(d, cfg if n.value else None, None, (C.c_int * 3)(0x3098, 3, 0x3038)))
    if not x.value or not E.eglMakeCurrent(d, None, None, x): sys.exit('no context')
def shader(kind, text):
    s = G.glCreateShader(kind); t = text.encode(); p = C.c_char_p(t); G.glShaderSource(s, 1, C.byref(p), None); G.glCompileShader(s)
    ok = C.c_int(); G.glGetShaderiv(s, 0x8B81, C.byref(ok))
    if not ok.value: log = C.create_string_buffer(4000); G.glGetShaderInfoLog(s, 4000, None, log); sys.stderr.write(log.value.decode()[:3000] + '\n')
    return s
def program(vert, frag, binds):
    p = G.glCreateProgram(); G.glAttachShader(p, shader(0x8B31, vert)); G.glAttachShader(p, shader(0x8B30, frag))
    for i, name in binds: G.glBindAttribLocation(p, i, name.encode())
    G.glLinkProgram(p); ok = C.c_int(); G.glGetProgramiv(p, 0x8B82, C.byref(ok))
    if not ok.value: log = C.create_string_buffer(4000); G.glGetProgramInfoLog(p, 4000, None, log); sys.stderr.write('LINK ' + log.value.decode()[:3000] + '\n')
    return p
def reflect(f):
    q = json.load(open(f)); begin(); p = program(q['vert'], q['frag'], q['binds']); out = {'uniforms': [], 'attribs': []}
    for key, count, get in (('uniforms', 0x8B86, G.glGetActiveUniform), ('attribs', 0x8B89, G.glGetActiveAttrib)):
        n = C.c_int(); G.glGetProgramiv(p, count, C.byref(n))
        for i in range(n.value):
            size, typ, name = C.c_int(), C.c_uint(), C.create_string_buffer(300); get(p, i, 300, None, C.byref(size), C.byref(typ), name); nm = name.value.decode()
            out[key].append({'name': nm, 'size': size.value, 'type': typ.value, 'at': G.glGetAttribLocation(p, name.value) if key == 'attribs' else 0})
    print(json.dumps(out))
CH = {0x1908: 4, 0x1907: 3, 0x8227: 2, 0x1903: 1, 0x8D94: 1, 0x8D99: 4, 0x1902: 1, 0x84F9: 1}; BY = {0x1401: 1, 0x1406: 4, 0x140B: 2, 0x1405: 4, 0x1403: 2, 0x84FA: 4}
def why(p):
    log = C.create_string_buffer(3000); G.glValidateProgram(p); G.glGetProgramInfoLog(p, 3000, None, log); out = [log.value.decode()[:300], 'frame buffer %#x' % G.glCheckFramebufferStatus(0x8D40)]; n = C.c_int(); G.glGetProgramiv(p, 0x8B86, C.byref(n))
    for i in range(n.value):
        size, typ, name = C.c_int(), C.c_uint(), C.create_string_buffer(300); G.glGetActiveUniform(p, i, 300, None, C.byref(size), C.byref(typ), name)
        if typ.value in (0x8B5E, 0x8B62, 0x8B60, 0x8B5F, 0x8DC1): v = C.c_int(); G.glGetUniformiv(p, G.glGetUniformLocation(p, name.value), C.byref(v)); out.append(f'{name.value.decode()}={v.value}({typ.value:#x})')
    return ' '.join(out)
def play(folder):
    import numpy as np
    from PIL import Image
    ops = json.load(open(folder + '/ops.json')); blob = open(folder + '/blob.bin', 'rb').read(); base = C.create_string_buffer(blob, len(blob)); addr = C.addressof(base); begin(); real = {None: 0, 0: 0}; flip = False; where = {}; prog = 0; made = {}
    F = C.c_float; fail = 0
    def pixels(a, w, h, fmt, typ):
        if a is None: return None
        if 'svg' in a:
            png = subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h)], input=a['svg'].encode(), capture_output=True).stdout; m = np.asarray(Image.open(io.BytesIO(png)).convert('RGBA'))
            m = m[::-1] if flip else m; return np.ascontiguousarray(m[..., :CH[fmt]])
        m = np.frombuffer(blob, np.uint8, a['n'], a['b'])
        if flip and h > 1: m = np.ascontiguousarray(m.reshape(h, -1)[::-1])
        return np.ascontiguousarray(m)
    ptr = lambda m: None if m is None else m.ctypes.data_as(C.c_void_p)
    G.glPixelStorei(0x0CF5, 1)
    import time; spent = {}; timing = os.environ.get('TIMES')
    for op in ops:
        k, a = op[0], op[1:]
        if timing and k.startswith('draw') and k != 'drawBuffers': G.glFinish(); t0 = time.time()
        if k == 'save':
            n, w, h = a; buf = np.zeros((h, w, 4), np.float32); G.glPixelStorei(0x0D05, 1); G.glReadPixels(0, 0, w, h, 0x1908, 0x1406, ptr(buf)); buf.astype(np.float16).tofile(f'{n}.hdr'); json.dump({'w': w, 'h': h}, open(f'{n}.json', 'w')); continue
        if k == 'program': real[a[0]] = program(a[1], a[2], a[3]); continue
        if k.startswith('create'):
            i = C.c_uint(); {'createTexture': G.glGenTextures, 'createBuffer': G.glGenBuffers, 'createFramebuffer': G.glGenFramebuffers, 'createRenderbuffer': G.glGenRenderbuffers, 'createVertexArray': G.glGenVertexArrays}[k](1, C.byref(i)); real[a[0]] = i.value; continue
        if k == 'useProgram': prog = real[a[0]]; G.glUseProgram(prog); continue
        if k.startswith('uniform'):
            name = a[0]; key = (prog, name)
            if key not in where: where[key] = G.glGetUniformLocation(prog, name.encode())
            at = where[key]
            if 'Matrix' in k: n = {'2': 4, '3': 9, '4': 16}[k[13]]; v = [float('nan') if x is None else x for x in a[1]]; getattr(G, 'gl' + k[0].upper() + k[1:])(at, len(v) // n, 0, (F * len(v))(*v)); continue
            n, t = int(k[7]), k[8:]
            v = a[1] if t.endswith('v') else a[1:]
            if None in v: sys.stderr.write(f'not a number: {name}\n') if name not in made else None; made[name] = 1; v = [float('nan') if x is None else x for x in v]
            ty = F if t[0] == 'f' else C.c_uint if t.startswith('ui') else C.c_int
            getattr(G, f'glUniform{n}{"f" if t[0] == "f" else "ui" if t.startswith("ui") else "i"}v')(at, len(v) // n, (ty * len(v))(*v)); continue
        if k == 'pixelStorei':
            if a[0] == 0x9240: flip = bool(a[1])
            elif a[0] < 0x9000: G.glPixelStorei(a[0], int(a[1]))
            continue
        if k in ('texImage2D', 'texSubImage2D'):
            if k == 'texImage2D': m = pixels(a[8], a[3], a[4], a[6], a[7]); G.glTexImage2D(*a[:8], ptr(m))
            else: m = pixels(a[8], a[4], a[5], a[6], a[7]); G.glTexSubImage2D(*a[:8], ptr(m))
        elif k in ('texImage3D', 'texSubImage3D'): m = a[-1]; getattr(G, 'gl' + k[0].upper() + k[1:])(*a[:-1], C.c_void_p(addr + m['b']) if m else None)
        elif k == 'bufferData': G.glBufferData(a[0], C.c_long(a[1]['n'] if isinstance(a[1], dict) else a[1]), C.c_void_p(addr + a[1]['b']) if isinstance(a[1], dict) else None, a[2])
        elif k == 'bufferSubData': G.glBufferSubData(a[0], C.c_long(a[1]), C.c_long(a[2]['n']), C.c_void_p(addr + a[2]['b']))
        elif k == 'vertexAttribPointer': G.glVertexAttribPointer(a[0], a[1], a[2], int(a[3]), a[4], C.c_void_p(a[5]))
        elif k == 'drawElements': G.glDrawElements(a[0], a[1], a[2], C.c_void_p(a[3]))
        elif k == 'drawElementsInstanced': G.glDrawElementsInstanced(a[0], a[1], a[2], C.c_void_p(a[3]), a[4])
        elif k in ('drawBuffers', 'invalidateFramebuffer'):
            v = a[-1]; arr = (C.c_uint * len(v))(*v); (G.glDrawBuffers(len(v), arr) if k == 'drawBuffers' else None)
        elif k in ('clearColor', 'blendColor'): getattr(G, 'gl' + k[0].upper() + k[1:])(*[F(x) for x in a])
        elif k == 'clearDepth': G.glClearDepthf(F(a[0]))
        elif k in ('polygonOffset', 'depthRange'): getattr(G, 'glPolygonOffset' if k == 'polygonOffset' else 'glDepthRangef')(F(a[0]), F(a[1]))
        elif k in ('texParameterf',): G.glTexParameterf(a[0], a[1], F(a[2]))
        elif k in ('bindTexture', 'bindBuffer', 'bindFramebuffer', 'bindRenderbuffer'): getattr(G, 'gl' + k[0].upper() + k[1:])(a[0], real[a[1]])
        elif k == 'bindVertexArray': G.glBindVertexArray(real[a[0]])
        elif k == 'framebufferTexture2D': G.glFramebufferTexture2D(a[0], a[1], a[2], real[a[3]], a[4])
        elif k == 'framebufferRenderbuffer': G.glFramebufferRenderbuffer(a[0], a[1], a[2], real[a[3]])
        else:
            f = getattr(G, 'gl' + k[0].upper() + k[1:], None)
            if f is None or any(isinstance(x, (dict, list, str)) for x in a): sys.stderr.write(f'left out: {k} {str(a)[:80]}\n'); continue
            f(*[int(x) for x in a])
        if timing and k.startswith('draw') and k != 'drawBuffers': G.glFinish(); spent[prog] = spent.get(prog, 0) + time.time() - t0
        e = G.glGetError()
        if e and fail < 12: fail += 1; sys.stderr.write(f'GL error {e:#x} after {k} {str(a)[:140]} {why(prog) if k.startswith("draw") and fail < 3 else ""}\n')
    if timing: names = {real[o[1]]: (__import__('re').findall(r'SHADER_NAME (\S*)', o[3]) + ['?'])[0] for o in ops if o[0] == 'program'}; print(sorted(((round(t, 2), names.get(p, p)) for p, t in spent.items()), reverse=True)[:12])
(reflect if sys.argv[1] == 'reflect' else play)(sys.argv[2])
