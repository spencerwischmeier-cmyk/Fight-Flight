// Fewer words to the chip. In Safari every call of WebGL is written down and carried to another process, and three.js says a good many things over again. This stands between the two (put on once, as the renderer is
// made: main.js) and changes nothing of what is drawn. `tools/glwords.chrome.mjs` counts the calls. (Round 31)
//
// 1. Pictures. three.js gives a shader's pictures the slots 0, 1, 2 ... from the first, each shader anew, so the same shadow, noise and mirrored sky were put in again for every thing drawn: 300 calls a frame. There are 32
//    slots. Here each picture has one of its own and stays in it, and a shader is told once in which it finds what (`uniform1i`): nothing need be said until a picture is new, or has to give way (the one longest not asked for).
// 2. A shader's numbers go over in one list, not one by one: src/one-list.js.
// 3. Numbers three.js does not compare (whole lists) or compares more finely than the chip can tell (a camera's angle easing by a billionth).
import { oneList } from './one-list.js';

const KIND = { 0x8b5e: 0x0de1, 0x8b5f: 0x806f, 0x8b60: 0x8513, 0x8b62: 0x0de1, 0x8dc1: 0x8c1a, 0x8dc4: 0x8c1a, 0x8dca: 0x0de1, 0x8dcb: 0x806f, 0x8dcc: 0x8513, 0x8dcf: 0x8c1a, 0x8dd2: 0x0de1, 0x8dd3: 0x806f, 0x8dd4: 0x8513, 0x8dd7: 0x8c1a, 0x8dc5: 0x8513 };      // (what a shader can call a picture, and what sort it is)

export function fewWords(renderer, lists = true) {
  const gl = renderer.getContext(), S = renderer.state; if (!S?.bindTexture || !gl.getUniformLocation) return null;
  const N = Math.min(32, gl.getParameter?.(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) || 32), said = { renderer, slots: N, given: 0, moved: 0, spared: 0 };      // (32 or more by the standard)
  const FIRST = gl.TEXTURE0, CUT = gl.SCISSOR_TEST, CORNERS = gl.ARRAY_BUFFER;
  if (lists) { said.list = oneList(gl, S); if (renderer.debug) renderer.debug.checkShaderErrors = false; }      // (first: what follows lies over it)
  const own = f => gl[f].bind(gl), put = { active: own('activeTexture'), bind: own('bindTexture'), one: own('uniform1i'), many: own('uniform1iv') };

  // ---- which picture lies in which slot. A picture: { t, type, k: its slot or -1, home: the slot it had last, want: how many shaders look for it, last, frame: when it was asked for }
  const slots = new Array(N).fill(null), known = new Map(), asThree = [], blank = {}, turns = []; let tick = 0, live = -1, now = 0, since = 0, frame = 0;
  const to = k => { if (live !== k) { put.active(FIRST + k); live = k; } }, recent = p => frame - p.frame < 3;
  // A frame has some fifty pictures. Who gives way: one of a pair that take turns to the other (`turns`: the clouds' last two); else one not asked for in the last frames; else whoever has the slot this one had before, if no
  // more look for it than for this one (nothing need be said to the shader then); else the one the fewest look for, and of those the one asked for last of all: they come round in the same order every frame, so its turn is
  // the farthest off. (Giving way by age, as one would first do it, threw out every one just before it was asked for again.)
  const giveWay = p => {
    for (const g of turns) if (g.includes(p.t)) for (const o of g) { const q = known.get(o); if (q?.k >= 0 && q.last <= since) return q.k; }
    const h = p.home, at = h >= 0 ? slots[h] : null; if (h >= 0 && (!at || (at.last <= since && (!recent(at) || at.want <= Math.max(2, p.want))))) return h;
    let k = -1, w = null; for (let i = 0; i < N; i++) { const s = slots[i]; if (!s) return i; if (s.last > since) continue; const old = !recent(s), was = w && !recent(w); if (!w || (old && !was) || (old === !!was && (old ? s.last < w.last : s.want < w.want || (s.want === w.want && s.last > w.last)))) { w = s; k = i; } }
    return k < 0 ? 0 : k;
  };
  const lay = (type, t) => {                  // -> the picture, in a slot
    let p = t._few; if (!p) known.set(t, t._few = p = { t, type, k: -1, home: -1, want: 0, last: 0, frame: -9 });
    if (p.k < 0) { const k = giveWay(p), o = slots[k]; if (o) { o.k = -1; said.moved++; } slots[k] = p; p.k = p.home = k; to(k); put.bind(type, t); said.given++; }
    p.last = ++tick; p.frame = frame; return p;
  };
  const nothing = type => {                   // (for a picture that has not come yet: one black point, as three.js has it)
    let t = blank[type]; if (t) return t; t = blank[type] = gl.createTexture(); const p = new Uint8Array(4); to(lay(type, t).k); gl.texParameteri(type, 0x2801, 0x2600); gl.texParameteri(type, 0x2800, 0x2600);
    const at = type === 0x8513 ? [0, 1, 2, 3, 4, 5].map(i => 0x8515 + i) : [type]; for (const a of at) if (type === 0x0de1 || type === 0x8513) gl.texImage2D(a, 0, 0x1908, 1, 1, 0, 0x1908, 0x1401, p); else gl.texImage3D(a, 0, 0x1908, 1, 1, 1, 0, 0x1908, 0x1401, p);
    return t;
  };

  // (and for a shadow not drawn yet, one that hides nothing. three.js gives it a plain black point there, and the chip refuses such a draw: one of those made ahead at the start)
  let clear = null; const noShade = () => { if (clear) return clear; clear = gl.createTexture(); const T = gl.TEXTURE_2D; to(lay(T, clear).k); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(T, a, b); gl.texImage2D(T, 0, gl.DEPTH_COMPONENT16, 1, 1, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, new Uint16Array([65535])); return clear; };

  // ---- which shader looks for what, where. Its samplers are learnt as three.js asks for their names
  const shaders = new WeakMap(), look = new WeakMap(); let last = null, shader = null;
  const named = own('getActiveUniform'), place = own('getUniformLocation');
  gl.getActiveUniform = (p, i) => (last = named(p, i));
  gl.getUniformLocation = (p, name) => { const l = place(p, name); if (l && last && last.name === name && KIND[last.type]) { let s = shaders.get(p); if (!s) { shaders.set(p, s = []); s.told = new Array(32).fill(null); s.where = new Int32Array(32).fill(-1); } look.set(l, { s, l, k: null, at: [], of: [], list: false, shade: last.type === 0x8b62 }); } return l; };
  // (three.js says "slot v": which slot that is here follows with the picture. More than one may look in the same, as the standard has it, so a slot has a list)
  const seat = (q, i, v) => { const was = q.at[i], a = was === undefined ? null : q.s[was]; if (a) { const n = a.findIndex(w => w.q === q && w.i === i); if (n >= 0) a.splice(n, 1); q.s.told[was] = null; } q.at[i] = v; q.s.told[v] = null; (q.s[v] ??= []).push({ q, i }); };
  gl.uniform1i = (l, v) => { const q = l && look.get(l); if (q) { q.k ??= [-1]; seat(q, 0, v); } else put.one(l, v); };
  gl.uniform1iv = (l, v) => { const q = l && look.get(l); if (!q) { put.many(l, v); return; } if (!q.list) { q.list = true; q.k = new Int32Array(v.length).fill(-1); } for (let i = 0; i < v.length; i++) seat(q, i, v[i]); };
  const use = S.useProgram; S.useProgram = p => { since = tick; shader = p ? shaders.get(p) ?? null : null; const o = use(p); return o; };
  // (asked for some hundred and thirty times a frame, and nearly always all is as it was: that road first)
  S.bindTexture = (type, t, slot) => {
    const p = t ? t._few : undefined;
    if (p !== undefined && p.k >= 0 && slot !== undefined) {
      const i = slot - FIRST; p.last = ++tick; p.frame = frame; now = i; asThree[i] = p;
      if (shader === null || (shader.told[i] === p && shader.where[i] === p.k)) return;
    }
    tell(type, t, slot);
  };
  const tell = (type, t, slot) => {
    t = t || (slot !== undefined && shader?.[slot - FIRST]?.[0]?.q.shade ? noShade() : nothing(type)); const p = lay(type, t), k = p.k;
    if (slot === undefined) { asThree[now] = p; to(k); return; }      // (to be written into, in whichever is in hand)
    const i = slot - FIRST; now = i; asThree[i] = p;
    const w = shader?.[i]; if (w) for (let n = 0; n < w.length; n++) {
      const { q, i: j } = w[n]; if (q.of[j] !== p) { if (q.of[j]) q.of[j].want--; q.of[j] = p; p.want++; }
      if (q.k[j] !== k) { q.k[j] = k; if (q.list) put.many(q.l, q.k); else put.one(q.l, k); }
    }
    if (shader) { shader.told[i] = p; shader.where[i] = k; }      // (what the short road asks)
  };
  S.activeTexture = slot => { now = slot === undefined ? 15 : slot - FIRST; const p = asThree[now]; if (p) to(lay(p.type, p.t).k); };
  S.unbindTexture = () => {};                 // (what is not looked for by the shader in use may stay: only that would be a loop)
  const drop = own('deleteTexture'); gl.deleteTexture = t => { for (let i = turns.length; i-- > 0;) if (turns[i].includes(t)) turns.splice(i, 1); const p = known.get(t); if (p) { known.delete(t); t._few = undefined; if (p.k >= 0) slots[p.k] = null; p.k = -1; for (let i = 0; i < asThree.length; i++) if (asThree[i] === p) asThree[i] = undefined; } drop(t); };

  // ---- switches. After every pass three.js sets the depth's two back to on, and the next pass sets them off again. A switch counts only when something is drawn or wiped, so it is said then, if it is not as it was;
  // and the edges of a cut-out picture only while there is one
  const caps = new Map(), flick = (id, want) => { let c = caps.get(id); if (!c) caps.set(id, c = { id, said: null, want }); c.want = want; if (c.said !== want) moved = true; }, throwIt = own('enable'), putIt = own('disable'), mask = own('depthMask'), cut = own('scissor'); let moved = false, deep = null, deepNow = null, edges = null;
  const settle = () => { moved = false; for (const c of caps.values()) if (c.said !== c.want) { c.said = c.want; if (c.want) throwIt(c.id); else putIt(c.id); } if (deep !== deepNow) mask(deepNow = deep); if (edges && caps.get(CUT)?.want) { cut(...edges); edges = null; } };
  gl.enable = id => flick(id, true); gl.disable = id => flick(id, false); gl.depthMask = v => { deep = v; if (v !== deepNow) moved = true; }; gl.scissor = (...a) => { edges = a; moved = true; };
  const wear = S.setMaterial; S.setMaterial = (m, turned) => { wear(m, turned); if (moved) settle(); };
  const wipe = own('clear'); gl.clear = bits => { const cutting = caps.get(CUT); if (moved && (bits & gl.DEPTH_BUFFER_BIT || cutting?.want || cutting?.said)) settle(); wipe(bits); };
  for (const f of ['clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi', 'blitFramebuffer']) if (typeof gl[f] === 'function') { const g = own(f); gl[f] = (...a) => { if (moved) settle(); return g(...a); }; }

  // ---- lists of corners and places that are sent again as they were (a foe's colour, a missile that hangs still): what was sent of a short list is kept beside it, and held against what comes (one that is another every time is looked at once in sixty)
  const hold = own('bindBuffer'), send = own('bufferSubData'); let inHand = null, held = null;
  const grip = () => { if (held !== inHand) hold(CORNERS, held = inHand); };      // (taken in hand only when something is done with it)
  gl.bindBuffer = (w, b) => { if (w === CORNERS) inHand = b; else hold(w, b); };
  for (const f of ['bufferData', 'vertexAttribPointer', 'vertexAttribIPointer', 'getBufferSubData', 'getBufferParameter']) if (typeof gl[f] === 'function') { const g = own(f); gl[f] = (...a) => { grip(); if (f === 'bufferData' && a[0] === CORNERS && inHand) inHand._sent = undefined; return g(...a); }; }
  { const g = own('deleteBuffer'); gl.deleteBuffer = b => { if (inHand === b) inHand = null; if (held === b) held = null; g(b); }; }
  const same = (o, a, i, end) => { while (i < end && o[i] === a[i]) i++; return i === end; }, sameFloats = (o, a, i, end) => { while (i < end && o[i] === a[i]) i++; return i === end; };      // (twice the same: each sees one sort of list only, and is quicker for it)
  gl.bufferSubData = (w, to, a, from, n) => {
    if (w !== CORNERS) { if (from === undefined) send(w, to, a); else send(w, to, a, from, n); return; }
    if (a.length <= 4096 && a.BYTES_PER_ELEMENT && inHand) {
      from ??= 0; n = n || a.length - from; let k = inHand._sent; if (k !== undefined && k.rest > 0) { k.rest--; k.n = 0; grip(); if (n === a.length) send(w, to, a); else send(w, to, a, from, n); return; } if (!k || k.a.length !== a.length || k.a.constructor !== a.constructor) k = inHand._sent = { a: new a.constructor(a.length), n: 0, other: 0, rest: 0 };
      if (to === from * a.BYTES_PER_ELEMENT) { const o = k.a, end = from + n; if (end <= k.n && (a instanceof Float32Array ? sameFloats(o, a, from, end) : same(o, a, from, end))) { said.spared++; k.other = 0; return; } if (++k.other > 5) { k.other = 3; k.rest = 60; } if (from <= k.n) { for (let i = from; i < end; i++) o[i] = a[i]; if (end > k.n) k.n = end; } } else k.n = 0;
      grip(); if (n === a.length) send(w, to, a); else send(w, to, a, from, n); return;
    }
    grip(); if (from === undefined) send(w, to, a); else send(w, to, a, from, n);
  };

  // ---- the same numbers to the same place
  const round = Math.fround;
  const fresh = (l, v) => { if (l.at !== undefined) return true; const o = l._said; if (o !== undefined && o.length === v.length) { let i = 0; while (i < v.length && o[i] === round(v[i])) i++; if (i === v.length) return false; o.set(v); } else l._said = new Float32Array(v); return true; };
  for (const f of ['uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv']) { const g = own(f); gl[f] = (l, v) => { if (l && fresh(l, v)) g(l, v); }; }
  for (const f of ['uniformMatrix3fv', 'uniformMatrix4fv']) { const g = own(f); gl[f] = (l, t, v) => { if (l && fresh(l, v)) g(l, t, v); }; }
  said.turn = () => { frame++; if (frame % 64 === 1 || !turns.length) { turns.length = 0; for (const g of said.inTurns?.() ?? []) { const l = g.map(t => renderer.properties.get(t).__webglTexture); if (!l.every(Boolean)) continue; turns.push(l); let one = false; for (const t of l) { const p = known.get(t); if (p?.k >= 0) { if (one) { slots[p.k] = null; p.k = -1; } one = true; } } } } };      // (once a frame)
  said.held = () => [...known.values()].filter(recent).length;      // (how many pictures the last frames had: for the checks)
  return said;
}
