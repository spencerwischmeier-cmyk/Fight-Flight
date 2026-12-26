// The painter's words for the aircraft (`paint.finish`, `zones`, `wings`, `vents`, `radome`): every finish and every kind of piece is painted on
// every aircraft without a step being skipped, in colours a browser understands, and nonsense is passed over. usage: node tools/lookpainttest.node.mjs
const bad = new Set(), warned = []; let ops = 0, blits = 0;
const soft = c => new Proxy({ canvas: c }, { get(t, k) { if (k in t) return t[k]; if (/Gradient$/.test(String(k))) return (...a) => { if (!a.every(Number.isFinite)) throw Error('a gradient that is no number'); return { addColorStop(p, q) { if (!(p >= 0 && p <= 1) || !ok(q)) bad.add(q); } }; };
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4).fill(128) }; };
  if (k === 'drawImage') return (im, ...a) => { blits++; if (!im || !('width' in im) || !a.every(Number.isFinite)) throw Error('a picture put nowhere'); };
  return (...a) => { ops++; if (a.some(v => typeof v === 'number' && !Number.isFinite(v))) throw Error(String(k) + ' with no number'); }; }, set(t, k, v) { t[k] = v; if (/Style$/.test(String(k)) && typeof v === 'string' && !ok(v)) bad.add(v); return true; } });
const ok = v => /^#[0-9a-f]{3,8}$|^rgba?\((\d+, ?){2}\d+(, ?[\d.]+)?\)$/i.test(v);
globalThis.document = { createElement: () => { const c = { width: 0, height: 0, style: {} }, g = soft(c); c.getContext = () => g; return c; } };
console.warn = (...a) => warned.push(a.join(' '));
const { paintJet, FINISHED, normalFromHeight, runSteps } = await import('../src/jet-paint.js'), { AIRFRAMES } = await import('../src/airframes.js'), { buildAircraft } = await import('../src/aircraft/index.js');
let pass = 0, fail = 0; const check = (n, good, x = '') => { if (good) pass++; else { fail++; console.log('FAIL', n, x); } };
const mk = () => document.createElement('canvas'), KINDS = ['titanium', 'steel', 'carbon', 'radome', 'tiles', 'walk', 'armour', 'fill', 'soot'], box = [[0.2, 1], [1.4, 1], [1.4, 2.6], [0.2, 2.6]];
for (const { id } of AIRFRAMES) { const P = buildAircraft(id).paint; warned.length = 0; paintJet({}, {}, mk(), P, { o: mk(), n: mk() }); check(id + ' is painted as it says', !warned.length, warned.join('; ').slice(0, 300)); }
const P = buildAircraft('sf26').paint;
for (const finish of FINISHED) { warned.length = 0; paintJet({}, {}, mk(), { ...P, finish, radome: finish === 'hot' ? false : -7, radomeTone: 'pale', zones: KINDS.flatMap(kind => ['both', 'fin'].map(on => ({ kind, on, pts: on === 'fin' ? [[6, 0.3], [8, 0.3], [8, 1.5], [6, 1.5]] : box, from: kind === 'tiles' ? [0.8, 1.2] : undefined }))), wings: [{ pts: [[1, 3], [5, 1], [5, 2], [1, 4.4]] }], vents: [[0.5, 1, 'top', 0.2], [0, 2, 'both']] }, { o: mk(), n: mk() }); check(finish + ' with every kind of piece', !warned.length, warned.join('; ').slice(0, 300)); }
warned.length = 0; paintJet({}, {}, mk(), { ...P, finish: 'velvet', radome: 'no', zones: [null, {}, { kind: 'gold', pts: box }, { kind: 'steel' }, 7], wings: 'two', vents: [[NaN, 1], 'x'] }, { o: mk(), n: mk() }); check('nonsense is passed over', !warned.length, warned.join('; ').slice(0, 300));
check('every colour is one a browser takes', !bad.size, [...bad].slice(0, 5).join(' | '));
{ // spread over frames it is the same work
  const steps = []; ops = blits = 0; paintJet({}, {}, mk(), P, { o: mk(), n: mk() }); const once = [ops, blits]; ops = blits = 0; paintJet({}, {}, mk(), P, { o: mk(), n: mk() }, steps); check('nothing is drawn before its turn', ops + blits < 10, `${ops} ${blits}`); const job = { steps, i: 0 }; while (!runSteps(job, 1e9)); check('spread over frames it is the same work', Math.abs(ops - once[0]) < 20 && blits === once[1], JSON.stringify([once, ops, blits])); }
{ // a panel's lean comes out of the blue of the height sheet, a level one stays level
  const N = 32, px = new Uint8ClampedArray(N * N * 4).fill(128); for (let i = 0; i < N * N; i++) if (i % N > 15) px[i * 4 + 2] = 160; let out;
  normalFromHeight({ width: N, height: N, getContext: () => ({ getImageData: () => ({ data: px }) }) }, { width: N, height: N, getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: im => { out = im.data; } }) });
  const a = out[(8 * N + 8) * 4], b = out[(8 * N + 24) * 4]; check('a panel leans by a degree or so', Math.abs(b - a) >= 1 && Math.abs(b - 127.5) < 5, `${a} ${b}`); check('and its finish is still plain paint', out[(8 * N + 24) * 4 + 2] === 128); }
console.log(`look paint: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
