// The paint shop without a page: designs are saved and read back, kept for each aircraft, and every one of them can be
// painted on every aircraft; the quick way of painting (LivePaint) on a stand-in jet. usage: node tools/lookshoptest.node.mjs
const soft = base => new Proxy(base, { get(t, k) { if (k in t) return t[k]; if (/Gradient$/.test(String(k))) return () => ({ addColorStop() {} });
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
  if (k === 'drawImage') return c => { if (!c || !('width' in c)) throw new TypeError('drawImage was given no picture'); };
  return () => {}; }, set(t, k, v) { t[k] = v; if (/Style$/.test(String(k)) && typeof v === 'string' && !/^#[0-9a-f]{6}$|^rgba?\([\d., e-]+\)$/.test(v)) bad.add(v); return true; } });
const bad = new Set();
globalThis.document = { createElement: () => { const c = { width: 0, height: 0, style: {} }, g = soft({ canvas: c }); c.getContext = () => g; return c; } };
const warned = []; console.warn = (...a) => warned.push(a.join(' '));
const O = await import('../src/paint-own.js'), { PATTERNS, BADGES, EDGES, luma, asPaint } = await import('../src/paint-patterns.js'), { PAINTS } = await import('../src/paint.js');
const { paintJet } = await import('../src/jet-paint.js'), { LivePaint } = await import('../src/paint-shop.js'), { AIRFRAMES } = await import('../src/airframes.js'), { buildAircraft } = await import('../src/aircraft/index.js');
let pass = 0, fail = 0; const check = (n, ok, x = '') => { if (ok) pass++; else { fail++; console.log('FAIL', n, x); } };

const kept = {}, store = { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = v; } };
O.openBook(store);
const a = O.design(0, 'sf26'); check('a slot never touched has a design', a.number === 7 && O.schemeOf(a).number === '07');
O.keep(0, 'sf26', { ...a, main: 12, number: 42 }); O.keep(1, 'vg31', { ...O.design(1, 'vg31'), badge: 9 });
O.openBook(store);
check('a design comes back after a restart', O.design(0, 'sf26').number === 42 && O.design(0, 'sf26').main === 12);
check('an aircraft without one of its own wears the last made', O.design(0, 'bw52').number === 42);
O.keep(0, 'bw52', { ...a, number: 5 });
check('and keeps its own once it has one', O.design(0, 'bw52').number === 5 && O.design(0, 'sf26').number === 42);
for (const junk of ['{', '[]', '{"last":[1,"9.9"],"jets":{"__proto__":["1"],"sf26":"x","tb12":["99.99.99.99.99.999.99.99"]}}', 'null']) { kept.paintshop = junk; O.openBook(store); const d = O.design(0, 'tb12'); check('a damaged save gives a whole design', d.main < O.TINS.length && O.schemeOf(d).base.length === 7, junk); }
check('24 tins, none as black or as loud as a screen', O.TINS.length === 24 && O.TINS.every(t => luma(t.col) > 0.07 && luma(t.col) < 0.9) && luma(asPaint('#000000')) > 0.05 && asPaint('#00ff00') !== '#00ff00');
check('paintFor: an ordinary scheme is itself, an own one a whole scheme', O.paintFor('storm', 'sf26').id === 'storm' && O.paintFor('own2', 'sf26').pattern && O.paintFor('nonsense', 'sf26').id === 'grey');

const made = []; for (let i = 0; i < 42; i++) made.push(O.schemeOf({ main: i % 24, second: (i * 7 + 3) % 24, trim: (i * 5) % 24, pattern: i % PATTERNS.length, finish: i % 4, number: i, badge: i % BADGES.length, edge: i % EDGES.length }, i % 3));
check('every design is told apart by its code', new Set(made.map(s => s.code)).size === made.length);
const tail = AIRFRAMES.map(f => f.id);
for (const id of tail) { const P = buildAircraft(id).paint; for (const s of [...made.slice(0, id === tail[0] ? 42 : 14), ...(id === tail[0] ? PAINTS : [])]) { const c = document.createElement('canvas'), wear = document.createElement('canvas');
  paintJet({}, { ...s, layer: 'wear' }, wear, P); paintJet({}, { ...s, layer: 'coat', wear }, c, P); } }
check('all of them paint on all aircraft without a gap', !warned.length, warned.slice(0, 3).join(' | '));
check('every colour asked for is one', !bad.size, [...bad].slice(0, 4).join(' '));

{ // the live painter on a stand-in jet
  const later = []; globalThis.requestAnimationFrame = f => later.push(f);
  const model = buildAircraft('sf26'), gone = []; let asked = 0;
  const old = { dispose() { gone.push('old'); } }, jet = { renderer: {}, model: { id: 'sf26' }, outlines: model.paint, skin: { map: old }, coats: new Map([['sf26|x', old]]), paint: { map: { anisotropy: 4 } }, mats: {}, job: null, _dropJob() {}, _send(t) { t.userData.sent = true; t.image.width = 0; }, setPaint() { asked++; } };
  const L = new LivePaint(jet), s1 = made[8], s2 = { ...made[8], base: '#445566', code: 'z' };
  L.show(s1); const t = jet.skin.map;
  check('live: worn at once, and the old sheet makes room', t !== old && gone.join() === 'old' && jet.coats.size === 0 && jet.paintId === s1.id && jet.skin.roughness === s1.rough);
  let n = 0; while (later.length && n++ < 500) later.shift()();
  check('live: the wear is dry after some frames', !!L.wear && !L.job && n > 0 && n < 500, n);
  L.show(s2); check('live: another colour is the same sheet, and no new wear', jet.skin.map === t && !L.job);
  L.end(); check('live: shut, the sheet stays as the aircraft\'s own', jet.coats.get('sf26|z') === t && t.userData.sent && !L.wear && asked === 0);
  const M = new LivePaint(jet); M.show(s1); M.end(); check('live: shut before it was dry, it is painted the usual way', asked === 1);
}
console.log(`look shop: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
