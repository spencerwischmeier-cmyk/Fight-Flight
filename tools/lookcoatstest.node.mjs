// The factory coats (src/paint-coats.js): each aircraft but the first has one of its own, painted without a step skipped, none like another; the
// first jet's is the old grey; whatever factory scheme the jet is handed, it puts on its own. usage: node tools/lookcoatstest.node.mjs
const warned = [], bad = new Set(), ok = v => /^#[0-9a-f]{3,8}$|^rgba?\((\d+, ?){2}\d+(, ?[\d.]+)?\)$/i.test(v);
const soft = c => new Proxy({ canvas: c }, { get(t, k) { if (k in t) return t[k]; if (/Gradient$/.test(String(k))) return () => ({ addColorStop() {} });
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
  return (...a) => { if (a.some(v => typeof v === 'number' && !Number.isFinite(v))) throw Error(String(k) + ' with no number'); }; }, set(t, k, v) { t[k] = v; if (/Style$/.test(String(k)) && typeof v === 'string' && !ok(v)) bad.add(v); return true; } });
globalThis.document = { createElement: () => { const c = { width: 0, height: 0, style: {} }, g = soft(c); c.getContext = () => g; return c; } };
console.warn = (...a) => warned.push(a.join(' '));
const { COATS: TABLE, coatFor, coatLayers, friendCoat, cloudAt } = await import('../src/paint-coats.js'), { PAINTS } = await import('../src/paint.js'), { paintFor } = await import('../src/paint-own.js'), { luma } = await import('../src/paint-patterns.js');
const { AIRFRAMES } = await import('../src/airframes.js'), { buildAircraft } = await import('../src/aircraft/index.js'), { paintJet } = await import('../src/jet-paint.js'), { glassPlan } = await import('../src/jet-mount.js');
let pass = 0, fail = 0; const check = (n, good, x = '') => { if (good) pass++; else { fail++; console.log('FAIL', n, x); } }, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const ids = AIRFRAMES.map(a => a.id), first = ids[0], { FITS } = await import('../src/aircraft/fits.js'), COATS = { ...TABLE, ...Object.fromEntries(ids.filter(id => FITS[id]?.coat).map(id => [id, coatFor(id, PAINTS.find(p => p.id === 'grey') ?? {})])) };          // (the third lot's stand in their own files)
check('every aircraft but the first has a coat, and no coat is without an aircraft', ids.every(id => id === first || COATS[id]) && Object.keys(COATS).every(id => ids.includes(id) && id !== first), ids.filter(id => id !== first && !COATS[id]).join());
check('the first jet keeps the old grey', paintFor('grey', first).plain === true && !paintFor('grey', first).layers && !paintFor('grey', first).base);
check('plain grey is the old grey on any of them', ids.every(id => paintFor('plain', id).plain && !paintFor('plain', id).layers));
// (round 19) the paints from the shop carry the second finish too, and leave no eraser in the painter's hand
for (const s of PAINTS.filter(p => p.layers)) {
  const model = buildAircraft(first), P = { ...model.paint, glass: glassPlan(model) }, g = document.createElement('canvas').getContext(); g.globalAlpha = 1; let left = '';
  for (const where of ['top', 'fin', 'bottom']) { for (const _ of coatLayers(g, where, s, P)); if (g.globalCompositeOperation !== 'source-over') left += ' ' + where; }
  check('the paint ' + s.id + ' has a second finish of its own, and no hole too deep', !left && s.other?.length === 2 && s.layers.some(l => l.m > 0) && s.layers.every(l => !(l.m > 1)), left);
  warned.length = 0; paintJet({}, s, document.createElement('canvas'), P, { o: document.createElement('canvas'), n: document.createElement('canvas') }); check('the paint ' + s.id + ' is painted, nothing skipped', !warned.length, warned.join('; ').slice(0, 200));
}
const KNOWN = new Set(['patches', 'back', 'belly', 'fade', 'dust', 'lead', 'edges', 'tips', 'nose', 'glare', 'canards', 'panels', 'sheets', 'hoop', 'burn', 'pattern', 'walkway']); let slow = [0, ''];
for (const id of ids) {
  if (id === first) continue; const s = paintFor('grey', id), model = buildAircraft(id), P = { ...model.paint, glass: glassPlan(model) }, mk = () => document.createElement('canvas');
  check(id + ': words, colours and a finish', s.id === 'grey' && s.code === 'coat-' + id && s.about.length > 12 && s.about.length <= 72 && s.swatch.length === 3 && s.swatch.every(c => /^#[0-9a-f]{6}$/.test(c)) && s.rough > 0 && s.metal > 0 && s.shine > 0, s.about.length);
  check(id + ': layers the painter knows', s.layers.length > 1 && s.layers.every(l => KNOWN.has(l.kind)), s.layers.map(l => l.kind).join());
  // (two finishes: the second lies in the sheet's alpha as holes; from the pilot's seat what is under a half is cut out, so no two may make so deep a one)
  { const g = mk().getContext(), was = []; let deep = 1; for (const k of ['fill', 'fillRect', 'stroke', 'drawImage']) g[k] = () => { if (g.globalCompositeOperation === 'destination-out') { const a = k === 'drawImage' ? 0 : +(/([\d.]+)\)$/.exec(k === 'stroke' ? g.strokeStyle : g.fillStyle)?.[1] ?? 1) * (g.globalAlpha ?? 1); deep = Math.min(deep, 1 - a); was.push(k); } }; g.globalAlpha = 1;
    let left = ''; for (const where of ['top', 'fin', 'bottom']) { for (const _ of coatLayers(g, where, s, P)); if (g.globalCompositeOperation !== 'source-over') left += ' ' + where; } check(id + ': no eraser left in the painter\'s hand', !left, left); check(id + ': a second finish, laid, no hole too deep', s.other?.length === 2 && was.length > 0 && deep >= 0.59 && s.layers.every(l => !(l.m > (l.kind === 'edges' ? 0.45 : 1))) && g.globalCompositeOperation === 'source-over', deep); }
  warned.length = 0; paintJet({}, s, mk(), P, { o: mk(), n: mk() }); check(id + ' is painted, nothing skipped', !warned.length, warned.join('; ').slice(0, 200));
  for (const where of ['top', 'fin', 'bottom']) { const it = coatLayers(mk().getContext(), where, s, P); for (let i = 0; ; i++) { const t = performance.now(), d = it.next().done, ms = performance.now() - t; if (ms > slow[0]) slow = [ms, `${id} ${where} ${i}`]; if (d) break; } }
  const ink = rgb('#' + s.marks.top.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('')), l = (ink[0] * 0.3 + ink[1] * 0.59 + ink[2] * 0.11) / 255; check(id + ': the number can be read on it', Math.abs(l - luma(s.base)) > 0.12, `${l.toFixed(2)} on ${luma(s.base).toFixed(2)}`);
  // (sprayed patches: some of each tone on either wing, or one side of it is a plain aeroplane)
  const L = s.layers[0]; if (L.kind === 'patches' && !(L.a < 0.8)) { const W = P.WING, share = [1, -1].map(k => { let n = 0, on = 0; for (let x = Math.abs(W[0][0]) * 0.6; x < Math.abs(W[1][0]); x += 0.3) { const f = Math.max(0, (x - W[0][0]) / (W[1][0] - W[0][0])), z0 = W[0][1] + (W[1][1] - W[0][1]) * f, z1 = W[4][1] + (W[2][1] - W[4][1]) * f; for (let z = z0; z < z1; z += 0.3) { n++; on += cloudAt(L, x * k, z); } } return on / n; }); check(id + ': patches on both wings', share.every(v => v > 0.2 && v < 0.8), share.map(v => v.toFixed(2)).join()); }
  const near = ids.filter(o => o !== id && o !== first && Math.max(...s.swatch.map((c, i) => apart(c, COATS[o].swatch[i]))) < 26); check(id + ': like no other', !near.length, near.join()); check(id + ': a colour for its friends', (() => { const F = friendCoat(id), o = [0, 0, 0]; F.at(1, 0, 2, 1, o); return F.gain.every(Number.isFinite) && o.every(v => v > 0.005 && v < 0.75); })());
}
check('every colour is one a browser takes', !bad.size, [...bad].slice(0, 5).join(' | '));
console.log(`look coats: ${pass} passed, ${fail} failed; the slowest layer took ${slow[0].toFixed(0)} ms (${slow[1]})`); process.exit(fail ? 1 : 0);
