// A shader's numbers in one list. Every number a shader is told (where the eye is, the time, the wind, the sun, where the thing stands) was a call of its own, some four hundred a frame, and in Safari every call is
// carried to another process. Here a shader keeps them in ONE list of fours: as its text goes to the chip, `uniform vec3 uWind;` becomes `#define uWind uList[7].xyz`, and three.js, which knows nothing of it, goes on
// saying each number by its name: it is written into our copy of the list, and the list goes over in one call before the draw, if anything in it changed. The chip works out the very same sums. (Round 31; count: tools/glwords.chrome.mjs)
//
// Two things this does not look for, as no shader of ours does them and looking costs a start 20 ms (tools/wordnettest.node.mjs looks at them all): `#ifdef uWind`, which would be there of a sudden, and a name `uList` of one's own.
// Left as they are: whole numbers, yes and no, pictures, lists that are looked up by a counted place (they would be laid out afresh at every look), and any name that means something else as well in the same text.
// If a chip will not take the text so written, the shader is built again as it was (`list.back` counts them): nothing is lost but the calls.
const LONG = { float: 1, vec2: 2, vec3: 3, vec4: 4, mat3: 12, mat4: 16 }, SORT = { float: 0x1406, vec2: 0x8b50, vec3: 0x8b51, vec4: 0x8b52, mat3: 0x8b5b, mat4: 0x8b5c }, SWIZZLE = ['x', 'xy', 'xyz', 'xyzw'];
const THING = ['modelViewMatrix', 'modelMatrix', 'normalMatrix'], EYE = ['viewMatrix', 'projectionMatrix', 'cameraPosition'], LAMPS = ['directionalLights', 'pointLights'], SHADE = 'directionalShadowMatrix';      // (three.js's own names; ours begin with a small u and a capital)
const NAMES = `u[A-Z]\\w*|${[...THING, ...EYE, ...LAMPS, SHADE].join('|')}`;
const SAID = /\buniform\s+(?:(highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g, WORD = new RegExp(`\\b(?:${NAMES})\\b`, 'g'), OTHER = /(?:\.\s*|\b(?:float|vec[234]|mat[234]|int|bool|ivec[234]|uint|sampler\w+)\s+|#\s*define\s+)$/, OURS = new RegExp(`^(?:${NAMES})$`);
const bare = t => t.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' '), WIDE = { mat2: 2, mat3: 3, mat4: 4 };

// a function may call what it is handed by the same name (three.js: `in mat4 viewMatrix`): there it gets another
function rename(t, name) {
  const word = `mat4 ${name}`; let at = 0;
  while ((at = t.indexOf(word, at)) >= 0) {
    const from = at, before = t.slice(Math.max(0, at - 24), at); at += word.length; if (/\w/.test(t[at] ?? ' ') || !/[(,]\s*(?:const\s+)?(?:in\s+)?(?:highp\s+)?$/.test(before)) continue;      // (only what stands among what a function is handed)
    let i = t.indexOf(')', at), n = 0; while (/\s/.test(t[++i])) ; if (t[i] !== '{') return t; do { if (t[i] === '{') n++; else if (t[i] === '}') n--; i++; } while (n && i < t.length);
    const was = t.slice(from, i), now = was.replace(new RegExp(`(^|[^.\\w])${name}\\b`, 'g'), `$1${name}_`); t = t.slice(0, from) + now + t.slice(i); at = from + now.length;
  }
  return t;
}

// how many fours of the chip's a text asks for beside the list, at the most (`all`: [name, sort, how many] of each, also of what one of its #ifs leaves out)
function left(t, all, how) {
  let n = 0; for (const [name, type, many] of all) {
    if (how.has(name) || many === '0' || /sampler/i.test(type)) continue; const body = LONG[type] || /^[iub]/.test(type) ? null : new RegExp(`\\bstruct\\s+${type}\\s*\\{([^}]*)\\}`).exec(t)?.[1];
    n += (body ? body.split(';').reduce((a, x) => a + (x.trim() ? WIDE[x.trim().split(/\s+/)[0]] ?? 1 : 0), 0) : WIDE[type] ?? 1) * (many === undefined ? 1 : +many || +(new RegExp(`\\b${many}\\b\\s*=?\\s*(\\d+)`).exec(t)?.[1] ?? 0));      // (a count that is said nowhere: that part is left out)
  } return n;
}

// two texts (corners, points) -> { v, f, spots: [{ name, type, at, long }], fours } with their numbers in one list, or null when there is nothing to gain or something here we do not know
// `most`: how many fours a chip takes in the corners' half and in the points' (iPhones say 1,024; the standard promises only 256 and 224): what would not fit stays as it was
export function inOneList(v, f, most = null) {
  if (!/^\s*#version 300 es/.test(v) || !/^\s*#version 300 es/.test(f)) return null; const text = [bare(v), bare(f)];
  for (const t of text) if (/\bprecision\s+(mediump|lowp)\s+float\b/.test(t)) return null;
  for (let i = 0; i < 2; i++) for (const n of ['viewMatrix', 'modelMatrix']) text[i] = rename(text[i], n);
  // what is said in the two, by name
  const all = new Map(), no = new Set();
  const asks = [[], []]; for (let i = 0; i < 2; i++) for (const [, fine, type, list] of text[i].matchAll(SAID)) for (const one of list.split(',')) {
    const m = /^\s*(\w+)\s*(?:\[\s*(\w+)\s*\])?\s*$/.exec(one); if (!m) { for (const w of one.matchAll(/\w+/g)) no.add(w[0]); continue; } const [, name, n] = m; asks[i].push([name, type, n]); if (!OURS.test(name)) continue;
    const lamp = LAMPS.includes(name); if (fine === 'mediump' || fine === 'lowp' || (lamp ? !/^\d+$/.test(n ?? '') || +n > 4 : !LONG[type] || (n !== undefined && !(name === SHADE && n === '1')))) { no.add(name); continue; }
    const was = all.get(name); if (was && (was.type !== type || was.n !== n)) no.add(name); else all.set(name, { name, type, n, uses: 0 });
  }
  for (const t of text) { const rest = t.replace(SAID, ' '); for (const m of rest.matchAll(WORD)) { const u = all.get(m[0]); if (!u) continue; u.uses++; if (OTHER.test(rest.slice(Math.max(0, m.index - 16), m.index))) no.add(m[0]); } }
  const names = [...all.values()].filter(u => u.uses && !no.has(u.name)); if (names.length < 2) return null;
  // where each lies: what the thing drawn brings first (only that far goes over when nothing else changed), then the eye, then the rest; single numbers fill the holes behind the threes
  const spots = [], holes = []; let fours = 0; const rows = n => { const at = fours * 4; fours += n; return at; };
  const place = (name, type) => { const long = LONG[type]; let at; if (long === 1) { at = holes.pop() ?? (holes.push(fours * 4 + 3, fours * 4 + 2, fours * 4 + 1), rows(1)); } else if (long === 2) { const k = holes.findIndex(h => h % 4 === 2 && holes.includes(h + 1)); if (k >= 0) { at = holes[k]; holes.splice(k, 1); holes.splice(holes.indexOf(at + 1), 1); } else { at = rows(1); holes.push(at + 3, at + 2); } } else { at = rows(Math.ceil(long / 4)); if (long === 3) holes.push(at + 3); } const s = { name, type, at, long }; spots.push(s); return s; };
  const read = ({ at, type }) => { const row = at >> 2; return type === 'mat4' ? `mat4(uList[${row}],uList[${row + 1}],uList[${row + 2}],uList[${row + 3}])` : type === 'mat3' ? `mat3(uList[${row}].xyz,uList[${row + 1}].xyz,uList[${row + 2}].xyz)` : type === 'vec4' ? `uList[${row}]` : `uList[${row}].${SWIZZLE[3].slice(at % 4, at % 4 + LONG[type])}`; };
  const order = u => { const i = THING.indexOf(u.name), k = EYE.indexOf(u.name); return i >= 0 ? i : k >= 0 ? 4 + k : LAMPS.includes(u.name) ? 8 : u.name === SHADE ? 9 : 10 + 4 - Math.min(4, Math.ceil(LONG[u.type] / 4) + (LONG[u.type] > 2)); }, how = new Map();
  for (const u of names.sort((a, b) => order(a) - order(b))) {
    if (LAMPS.includes(u.name)) {
      const body = new RegExp(`\\bstruct\\s+${u.type}\\s*\\{([^}]*)\\}`), has = (text[1].match(body) ?? text[0].match(body))?.[1].trim().split(/\s*;\s*/).filter(Boolean).map(s => s.split(/\s+/)); if (!has?.every(p => p.length === 2 && LONG[p[0]] <= 4)) { no.add(u.name); continue; }
      how.set(u.name, `${u.type}[${u.n}](${Array.from({ length: +u.n }, (_, i) => `${u.type}(${has.map(([type, part]) => read(place(`${u.name}[${i}].${part}`, type))).join(',')})`).join(',')})`);
    } else how.set(u.name, u.n ? `${u.type}[1](${read(place(u.name + '[0]', u.type))})` : read(place(u.name, u.type)));
  }
  if (most) for (let i = 0; i < 2; i++) if (fours + left(text[i], asks[i], how) > most[i]) return null;
  const out = text.map(t => {
    let any = false; const s = t.replace(SAID, (whole, fine, type, list) => { const left = [], gone = []; for (const one of list.split(',')) { const w = how.get(/\w+/.exec(one)?.[0]); if (w) gone.push(`#define ${/\w+/.exec(one)[0]} ${w}`); else left.push(one.trim()); } if (!gone.length) return whole; any = true; return `${left.length ? `uniform ${fine ? fine + ' ' : ''}${type} ${left.join(',')};` : ''}\n${gone.join('\n')}\n`; });
    if (!any) return s; const list = `\nuniform highp vec4 uList[${fours}];\n`, k = /\bprecision\s+highp\s+float\s*;/.exec(s); if (k) return s.slice(0, k.index + k[0].length) + list + s.slice(k.index + k[0].length); return s.replace(/^\s*#version[^\n]*\n(?:\s*#extension[^\n]*\n)*/, m => m + list);      // (a text of corners need not say how fine it reckons)
  });
  return { v: out[0], f: out[1], spots, fours };
}

// put between three.js and the chip: `gl` is the context, `state` the renderer's own record of it, `one` the plain calls
export function oneList(gl, state) {
  const own = f => gl[f].bind(gl), list = { shaders: 0, back: 0, lost: 0, sent: 0, why: '' }, texts = new WeakMap(), parts = new WeakMap(), boxes = new WeakMap(), round = Math.fround, most = [[0x8dfb, 256], [0x8dfd, 224]].map(([w, least]) => Math.max(least, gl.getParameter?.(w) || 0)); let box = null;
  const say = own('shaderSource'), make = own('compileShader'), join = own('attachShader'), link = own('linkProgram'), ask = own('getProgramParameter'), named = own('getActiveUniform'), place = own('getUniformLocation'), put = own('uniform4fv');
  // (a text waits until both are known: which numbers share the list is settled for the two together)
  gl.shaderSource = (s, t) => { texts.set(s, { t, made: false }); };
  gl.compileShader = s => { const w = texts.get(s); if (w) w.asked = true; else make(s); };
  gl.attachShader = (p, s) => { let l = parts.get(p); if (!l) parts.set(p, l = []); l.push(s); join(p, s); };
  const build = (l, v, f) => { l.forEach((s, i) => { say(s, i ? f : v); make(s); }); };
  gl.linkProgram = p => {
    const l = parts.get(p), t = l?.map(s => texts.get(s)); if (l?.length !== 2 || !t.every(w => w?.asked)) { l?.forEach((s, i) => { const w = t[i]; if (w && !w.made) { say(s, w.t); make(s); w.made = true; } }); link(p); return; }
    let q = null; try { q = inOneList(t[0].t, t[1].t, most); } catch (e) { console.warn('one list', e); }
    if (q) { build(l, q.v, q.f); const b = { data: new Float32Array(q.fours * 4), hi: -1, l: null, spots: q.spots, by: new Map(q.spots.map(s => [s.name, s])), n: -1, was: [t[0].t, t[1].t] }; boxes.set(p, b); list.shaders++; } else build(l, t[0].t, t[1].t);
    t.forEach(w => { w.made = true; w.t = null; }); parts.delete(p); link(p);      // (the text is let go of: a hundred shaders' are six megabytes)
  };
  // three.js asks what the finished shader looks for: the list's names are given beside the chip's own. It asks once, before anything is drawn with it, so this is where it is seen whether the chip took the text.
  // (Its own look at that is turned off in few-words.js: three reports and an answer for every shader, each of which makes the script wait for the chip, a hundred and ten times at a start)
  const refused = p => ask(p, gl.LINK_STATUS) === false && !gl.isContextLost?.(), report = p => String(gl.getProgramInfoLog?.(p) ?? '').trim().slice(0, 300);
  gl.getProgramParameter = (p, w) => {
    if (w !== gl.ACTIVE_UNIFORMS) return ask(p, w); const b = boxes.get(p); if (b && b.n >= 0) return b.n + b.spots.length;
    if (refused(p)) {
      const why = report(p) || (gl.getAttachedShaders?.(p) ?? []).map(s => gl.getShaderInfoLog(s) ?? '').join(' ').trim().slice(0, 300);
      if (b) {         // (this chip will not have it so)
        console.warn('one list: a shader is built as it was', list.why = why); boxes.delete(p); list.back++; const l = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map(k => gl.createShader(k)); for (const s of gl.getAttachedShaders?.(p) ?? []) gl.detachShader(p, s); build(l, ...b.was); l.forEach(s => join(p, s)); link(p); l.forEach(s => gl.deleteShader(s));
      }
      if (!b || refused(p)) { list.lost++; console.error('THREE.WebGLProgram: Shader Error', b ? report(p) : why); }
    } else if (b) { b.n = ask(p, w); b.l = place(p, 'uList[0]'); b.was = null; return b.n + b.spots.length; }
    return ask(p, w);
  };
  gl.getActiveUniform = (p, i) => { const b = boxes.get(p); if (!b || i < b.n) return named(p, i); const s = b.spots[i - b.n]; return { name: s.name, type: SORT[s.type], size: 1 }; };
  gl.getUniformLocation = (p, name) => { const b = boxes.get(p), s = b?.by.get(name); return s ? new Spot(b, s.at, s.type === 'mat3') : place(p, name); };
  class Spot { constructor(b, at, three) { this.b = b; this.at = at; this.three = three; } }
  const set = (b, k, x) => { const d = b.data; x = round(x); if (d[k] !== x) { d[k] = x; if (k > b.hi) b.hi = k; } };
  for (const n of [1, 2, 3, 4]) {
    const f = own(`uniform${n}f`), fv = own(`uniform${n}fv`);
    gl[`uniform${n}f`] = n === 1 ? (l, x) => { if (l !== null && l.b !== undefined) set(l.b, l.at, x); else f(l, x); } : n === 2 ? (l, x, y) => { if (l !== null && l.b !== undefined) { set(l.b, l.at, x); set(l.b, l.at + 1, y); } else f(l, x, y); }
      : n === 3 ? (l, x, y, z) => { if (l !== null && l.b !== undefined) { const b = l.b, k = l.at; set(b, k, x); set(b, k + 1, y); set(b, k + 2, z); } else f(l, x, y, z); } : (l, x, y, z, w) => { if (l !== null && l.b !== undefined) { const b = l.b, k = l.at; set(b, k, x); set(b, k + 1, y); set(b, k + 2, z); set(b, k + 3, w); } else f(l, x, y, z, w); };
    gl[`uniform${n}fv`] = (l, v) => { if (l !== null && l.b !== undefined) for (let i = 0; i < v.length; i++) set(l.b, l.at + i, v[i]); else fv(l, v); };
  }
  for (const n of [3, 4]) { const f = own(`uniformMatrix${n}fv`); gl[`uniformMatrix${n}fv`] = (l, t, v) => { if (l !== null && l.b !== undefined) { const b = l.b, k = l.at; if (l.three) for (let i = 0; i < 9; i++) set(b, k + i + ((i / 3) | 0), v[i]); else { const d = b.data; let last = -1; for (let i = 0; i < 16; i++) { const x = round(v[i]); if (d[k + i] !== x) { d[k + i] = x; last = i; } } if (last >= 0 && k + last > b.hi) b.hi = k + last; } } else f(l, t, v); }; }
  const use = state.useProgram, wear = state.setMaterial;
  state.useProgram = p => { box = p ? boxes.get(p) ?? null : null; return use(p); };
  state.setMaterial = (m, turned) => { if (box && box.hi >= 0) { put(box.l, box.data, 0, ((box.hi >> 2) + 1) * 4); box.hi = -1; list.sent++; } wear(m, turned); };      // (three.js comes by here just before every draw, when all is said)
  return list;
}
