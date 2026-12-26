// Writes counting into a shader: the same GLSL, with a line before every statement that adds up what that statement costs. Run it, and each point knows
// how many looks at a picture and how many sums (single numbers multiplied, added, compared...) it really took, branches and loops as they went.
// Used by tools/pixelcost.mjs. counted(text, { cost }) gives { text, most }: `cost(sums, looks, looks3d)` makes the line; `most` is every branch taken, loops of a known length in full.
// It reads the GLSL that three.js and this game write (no struct arrays, no switch), after the C preprocessor has been over it.
import { spawnSync } from 'node:child_process';

// what a step costs a phone's chip, in sums a number: a root, a division, a power of two are about four, the rest are made of those
const EACH = { abs: 0, sign: 1, floor: 1, ceil: 1, fract: 1, round: 1, trunc: 1, min: 1, max: 1, clamp: 2, mix: 2, step: 1, smoothstep: 7, mod: 6, sqrt: 4, inversesqrt: 4, exp2: 4, log2: 4, exp: 5, log: 5, pow: 9, sin: 5, cos: 5, tan: 14, asin: 9, acos: 9, atan: 12, sinh: 11, cosh: 11, tanh: 12, dFdx: 1, dFdy: 1, fwidth: 3, lessThan: 1, greaterThan: 1, lessThanEqual: 1, greaterThanEqual: 1, equal: 1, notEqual: 1, any: 1, all: 1, not: 1, isnan: 1, isinf: 1, radians: 1, degrees: 1, floatBitsToInt: 0, floatBitsToUint: 0, intBitsToFloat: 0, uintBitsToFloat: 0, matrixCompMult: 1 };
const LOOK = /^(texture|texture2D|textureCube|textureLod|textureGrad|textureOffset|textureProj|texelFetch|texture2DLodEXT|textureLodOffset)$/;
const TYPE = /^(void|bool|int|uint|float|[biu]?vec[234]|mat[234](x[234])?|[iu]?sampler(2D|3D|Cube|2DArray|2DShadow|CubeShadow|2DArrayShadow))$/;
const QUAL = new Set(['const', 'in', 'out', 'inout', 'uniform', 'varying', 'attribute', 'highp', 'mediump', 'lowp', 'flat', 'smooth', 'centroid', 'invariant']);
const wide = t => { const m = /^[biu]?vec([234])$/.exec(t); if (m) return +m[1]; const q = /^mat([234])(?:x([234]))?$/.exec(t); return q ? q[1] * (q[2] ?? q[1]) : 1; };
const isVec = t => /vec[234]$/.test(t), isMat = t => /^mat/.test(t);
const vec = (t, n) => { const k = /^[iub]/.exec(/^(int|uint|bool)$/.test(t) || /^[iub]vec/.test(t) ? t : '')?.[0] ?? ''; return n === 1 ? { i: 'int', u: 'uint', b: 'bool' }[k] ?? 'float' : `${k}vec${n}`; };

export function preprocess(text, defines = {}) {
  const heads = []; text = text.replace(/^[ \t]*#[ \t]*(version|extension|pragma)[^\n]*$/gm, l => { if (/version/.test(l)) heads.unshift(l.trim()); else if (/extension/.test(l)) heads.push(l.trim()); return ''; });
  const r = spawnSync('cpp', ['-P', '-undef', '-nostdinc', '-w', '-DGL_ES=1', '-D__VERSION__=300', ...Object.entries(defines).map(([k, v]) => `-D${k}=${v}`)], { input: text, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status) throw new Error('the preprocessor: ' + r.stderr.slice(0, 300));
  return { heads, text: r.stdout };
}

export function counted(text, { cost }) {
  const T = text.match(/[A-Za-z_]\w*|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?[uUfF]?|<<=|>>=|<=|>=|==|!=|&&|\|\||\^\^|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\S/g) ?? [];
  let p = 0, scope = new Map(), deep = 1, most = [0, 0, 0], inFn = null;
  const fns = new Map(), structs = new Map(), out = [], left = [];
  const peek = (k = 0) => T[p + k], next = () => T[p++], eat = x => { if (T[p] !== x) throw new Error(`expected ${x}, found ${T.slice(Math.max(0, p - 12), p + 6).join(' ')}`); p++; };
  const isType = x => TYPE.test(x) || structs.has(x);
  let C = [0, 0, 0], calls = [];
  const add = n => { C[0] += n; };
  // ---- expressions: each gives { t: its type, k: true for a number written out }
  const PREC = [['||'], ['^^'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  const merge = (a, b) => (isMat(a) || isMat(b) ? (isVec(a) ? a : isVec(b) ? b : isMat(a) ? a : b) : wide(a) >= wide(b) ? a : b);
  function sum(op, a, b) {
    if (a.k && b.k) return { t: merge(a.t, b.t), k: true };
    if (op === '*' && isMat(a.t) && (isVec(b.t) || isMat(b.t))) { const n = Math.sqrt(wide(a.t)) | 0; add((isVec(b.t) ? n : n * n) * (2 * n - 1)); return { t: isVec(b.t) ? b.t : a.t }; }
    if (op === '*' && isVec(a.t) && isMat(b.t)) { const n = wide(a.t); add(n * (2 * n - 1)); return { t: a.t }; }
    const t = merge(a.t, b.t), n = wide(t);
    if (/^(==|!=|<|>|<=|>=|&&|\|\||\^\^)$/.test(op)) { add(n); return { t: 'bool' }; }
    add(op === '/' && !b.k ? 4 * wide(b.t) + (wide(b.t) < n ? n : 0) : n); return { t };
  }
  function binary(l) {
    if (l === PREC.length) return unary();
    let a = binary(l + 1);
    while (PREC[l].includes(peek())) { const op = next(); a = sum(op, a, binary(l + 1)); }
    return a;
  }
  function unary() {
    if (peek() === '-' || peek() === '+' || peek() === '!' || peek() === '~') { next(); return unary(); }
    if (peek() === '++' || peek() === '--') { next(); add(1); return unary(); }
    let a = primary();
    for (;;) {
      if (peek() === '.') {
        next(); const f = next();
        if (f === 'length') { eat('('); eat(')'); a = { t: 'int', k: true }; } else if (structs.has(a.t)) a = { t: structs.get(a.t).get(f) ?? 'float' }; else a = { t: vec(a.t, f.length) };
      } else if (peek() === '[') {
        next(); expr(); eat(']'); a = { t: a.t.endsWith('[]') ? a.t.slice(0, -2) : isMat(a.t) ? 'vec' + /\d/.exec(a.t)[0] : vec(a.t, 1) };
      } else if (peek() === '++' || peek() === '--') { next(); add(1); } else return a;
    }
  }
  function args() { const l = []; eat('('); if (peek() === 'void' && peek(1) === ')') next(); while (peek() !== ')') { l.push(assign()); if (peek() === ',') next(); } eat(')'); return l; }
  function primary() {
    const x = next();
    if (x === '(') { const a = expr(); eat(')'); return a; }
    if (/^[\d.]/.test(x)) return { t: /[.eE]/.test(x) && !/^0x/.test(x) ? 'float' : /u$/i.test(x) ? 'uint' : 'int', k: true };
    if (x === 'true' || x === 'false') return { t: 'bool', k: true };
    if (peek() === '[' && isType(x)) { next(); if (peek() !== ']') expr(); eat(']'); args(); return { t: x + '[]' }; }
    if (peek() === '(') {
      const a = args();
      if (isType(x)) return { t: x, k: a.every(q => q.k) };
      if (LOOK.test(x)) { C[/3D|Cube/.test(a[0]?.t) ? 2 : 1]++; return { t: /Shadow/.test(a[0]?.t) ? 'float' : 'vec4' }; }
      if (fns.has(x)) { calls.push(x); return { t: fns.get(x).ret }; }
      const t = a.reduce((m, q) => (wide(q.t) > wide(m) ? q.t : m), a[0]?.t ?? 'float'), n = wide(t);
      if (a.length && a.every(q => q.k)) return { t, k: true };
      if (x === 'dot') { add(2 * n - 1); return { t: 'float' }; } if (x === 'length') { add(2 * n + 3); return { t: 'float' }; } if (x === 'distance') { add(3 * n + 3); return { t: 'float' }; }
      if (x === 'normalize') { add(3 * n + 3); return { t }; } if (x === 'cross') { add(9); return { t }; } if (x === 'reflect') { add(4 * n); return { t }; } if (x === 'refract') { add(6 * n + 8); return { t }; }
      if (x === 'faceforward') { add(3 * n); return { t }; } if (x === 'transpose') return { t }; if (x === 'inverse') { add(40); return { t }; }
      if (x === 'textureSize') return { t: 'ivec2' };
      if (!(x in EACH)) left.push(x);
      add((x === 'atan' && a.length === 1 ? 9 : EACH[x] ?? 1) * n);
      return { t: /^(any|all|not|isnan|isinf|lessThan|greaterThan|equal|notEqual)/.test(x) ? 'bool' : t };
    }
    return { t: scope.get(x) ?? (/^gl_FragCoord$/.test(x) ? 'vec4' : 'float') };
  }
  function ternary() { const a = binary(0); if (peek() !== '?') return a; next(); const b = assign(); eat(':'); const c = assign(), t = merge(b.t, c.t); add(wide(t)); return { t }; }
  function assign() {
    const a = ternary();
    if (peek() === '=') { next(); assign(); return { t: a.t }; }
    if (/^([-+*\/%&|^]|<<|>>)=$/.test(peek() ?? '')) { const op = next().slice(0, -1); sum(op, { t: a.t }, assign()); return { t: a.t }; }
    return a;
  }
  function expr() { let a = assign(); while (peek() === ',') { next(); a = assign(); } return a; }
  // ---- statements: the text again, with what each costs written before it
  const take = f => { const from = p, C0 = C, K0 = calls; C = [0, 0, 0]; calls = []; f(); const r = { text: T.slice(from, p).join(' '), c: C, calls }; C = C0; calls = K0; return r; };
  const list = [];      // every statement with what it costs once, for whoever looks for the dear ones
  const line = r => { if (r.c.some(x => x)) list.push({ in: inFn, sums: r.c[0] * deep, looks: (r.c[1] + r.c[2]) * deep, text: r.text }); for (let i = 0; i < 3; i++) most[i] += r.c[i] * deep; for (const f of r.calls) { const m = fns.get(f).most; for (let i = 0; i < 3; i++) most[i] += m[i] * deep; } return r.c.some(x => x) ? cost(...r.c, list.length - 1) + ' ' : ''; };
  function declare() {      // after its qualifiers: `type a = x, b[3], c;`
    let t = next(); if (peek() === '[') { next(); if (peek() !== ']') expr(); eat(']'); t += '[]'; }
    for (;;) {
      const n = next(); let u = t; if (peek() === '[') { next(); if (peek() !== ']') expr(); eat(']'); u += '[]'; }
      scope.set(n, u); if (peek() === '=') { next(); if (peek() === '{') { while (next() !== '}'); } else assign(); }
      if (peek() !== ',') break; next();
    }
  }
  const simple = () => { let k = 0; while (QUAL.has(peek(k))) k++; if (isType(peek(k)) && /^[A-Za-z_]/.test(peek(k + 1) ?? '') || (isType(peek(k)) && peek(k + 1) === '[' && peek(k + 4) !== '(')) { p += k; declare(); } else if (peek() !== ';' && peek() !== ')') expr(); };
  const body = () => { const s = statement(); return s.startsWith('{') ? s : `{ ${s} }`; };
  function statement() {
    const x = peek();
    if (x === '{') { const was = scope; scope = new Map(scope); next(); let s = '{\n'; while (peek() !== '}') s += statement() + '\n'; next(); scope = was; return s + '}'; }
    if (x === ';') { next(); return ';'; }
    if (x === 'if') {
      next(); eat('('); const c = take(expr); eat(')'); let s = `{ ${line(c)}if (${c.text}) ${body()}`;
      if (peek() === 'else') { next(); s += ` else ${body()}`; } return s + ' }';
    }
    if (x === 'for') {
      const was = scope, d = deep; scope = new Map(scope); next(); eat('('); const a = take(simple); eat(';'); const b = take(() => { if (peek() !== ';') expr(); }); eat(';'); const c = take(() => { if (peek() !== ')') expr(); }); eat(')');
      const first = line(a), n = /(?:<|<=)\s*(\d+)/.exec(b.text), from = /=\s*(-?\s*\d+)/.exec(a.text); deep *= n ? Math.max(1, +n[1] - (from ? +from[1].replace(/\s/g, '') : 0)) : 1;
      const s = `{ ${first}for (${a.text}; ${b.text}; ${c.text}) { ${line(b)}${line(c)}${body()} } }`; deep = d; scope = was; return s;
    }
    if (x === 'while') { next(); eat('('); const c = take(expr); eat(')'); return `while (${c.text}) { ${line(c)}${body()} }`; }
    if (x === 'do') { next(); const s = body(); eat('while'); eat('('); const c = take(expr); eat(')'); eat(';'); return `do { ${line(c)}${s} } while (${c.text});`; }
    if (x === 'return') { next(); const r = take(() => { if (peek() !== ';') expr(); }); eat(';'); return `${line(r)}return ${r.text};`; }
    if (x === 'discard') { next(); eat(';'); return inFn === 'main' ? 'return;' : ';'; }      // (its work is done all the same: count it)
    if (x === 'break' || x === 'continue') { next(); eat(';'); return x + ';'; }
    const r = take(simple); eat(';'); return `${line(r)}${r.text};`;
  }
  while (p < T.length) {
    const from = p; if (peek() === ';') { next(); continue; }
    if (peek() === 'precision') { while (next() !== ';'); out.push(T.slice(from, p).join(' ')); continue; }
    if (peek() === 'layout') { while (next() !== ')'); }
    while (QUAL.has(peek())) next();
    if (peek() === 'struct') { next(); const n = next(), f = new Map(); eat('{'); while (peek() !== '}') { while (QUAL.has(peek())) next(); const t = next(); for (;;) { const k = next(); let u = t; if (peek() === '[') { while (next() !== ']'); u += '[]'; } f.set(k, u); if (next() === ';') break; } } eat('}'); structs.set(n, f); while (peek() !== ';') next(); eat(';'); out.push(T.slice(from, p).join(' ')); continue; }
    if (isType(peek()) && peek(2) === '(') {
      const ret = next(), name = next(), was = scope, m0 = most; scope = new Map(scope); eat('(');
      while (peek() !== ')') { while (QUAL.has(peek())) next(); if (peek() === 'void') { next(); continue; } let t = next(); if (/^[A-Za-z_]/.test(peek())) { const n = next(); if (peek() === '[') { while (next() !== ']'); t += '[]'; } scope.set(n, t); } if (peek() === ',') next(); } eat(')');
      const head = T.slice(from, p).join(' ');
      if (peek() === ';') { next(); if (!fns.has(name)) fns.set(name, { ret, most: [0, 0, 0] }); out.push(head + ';'); scope = was; continue; }
      most = [0, 0, 0]; deep = 1; inFn = name; if (!fns.has(name)) fns.set(name, { ret, most: [0, 0, 0] }); const s = statement(), old = fns.get(name); fns.set(name, { ret, most: old.most.map((x, i) => Math.max(x, most[i])) });
      out.push(`${head} ${s}`); if (name !== 'main') most = m0; scope = was; continue;
    }
    declare(); while (peek() !== ';') next(); eat(';'); out.push(T.slice(from, p).join(' '));
  }
  return { text: out.join('\n'), most: fns.get('main')?.most ?? most, list, unknown: [...new Set(left)] };
}
