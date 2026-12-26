// Pictures of the aircraft without a browser: a small software renderer in plain Node (no waiting for Chrome's one
// slot). Clay with true normals, near-black ducts and gaps, dark glass you can switch off, the pilot in colours.
//   node tools/softview.mjs <out.png> <view> [id,id,...] ['{"pitch":1,...}'] [cols] [w] [h]
//   views: front rear rearlow side join under intake glass canopy (glass: the hood from ahead; canopy leaves the glass off), or "x,y,z;x,y,z;fov" (from; at)
//   "hurt":1 to 3 in the input shows the damage of that stage; with "spot":n the camera looks at place n of HURT_SPOTS ("off": metres away)
//   "stripes":1 turns the glass into a mirror under long lamps (white bands running fore and aft, black between): a warp in it shows at once
//   add ":friend" to an id to draw the thinned shape a wingman has (src/friend-shape.js), in its own colours
//   add ":old" to an id to draw it from shots/old/src (a copy of src/ kept there from before a change)
import fs from 'fs';
import zlib from 'zlib';
import * as THREE from 'three';

const VIEWS = {
  front: [[-13, 6, -19], [0, -0.2, -0.6], 34], rear: [[-12, 7, 19], [0, 0, 1.2], 34], rearlow: [[-9, 2.5, 19], [0, 0, 2.5], 26], side: [[-24, 1, 0], [0, 0, 0], 44], join: [[-9, 5, -8], [-1.2, 0, 0], 30],
  under: [[-11, -8, -16], [0, 0, 0], 36], intake: [[-6, -1.6, -14], [-0.6, -0.2, -2], 17], canopy: null,
};
const LONG = { sf26: 20, vg31: 20, bw52: 14, tb12: 12, dl9: 17, st44: 21, fs17: 19, aj8: 18, cj3: 17, vt70: 20 };
const [, , out, view = 'front', list = '', inp = '{}', COLS = '3', WW = '520', HH = '340'] = process.argv;
const ids = list && list !== 'all' ? list.split(',') : Object.keys(LONG), cols = +COLS, W = +WW, H = +HH, S = 2, input = { gear: 0, ...JSON.parse(inp) };
const { wearHurt, HURT_SPOTS } = await import('../src/aircraft/hurt.js');
const { buildTank, tankPlace } = await import('../src/aircraft/tanks.js');
const { buildStore } = await import('../src/aircraft/stores.js');
const mods = { now: await import('../src/aircraft/index.js') };
if (ids.some(i => i.endsWith(':old'))) mods.old = await import('../shots/old/src/aircraft/index.js');

const sun = new THREE.Vector3(-0.35, 0.8, -0.45).normalize(), KIT = [[0.62, 0.64, 0.61], [0.03, 0.035, 0.05], [0.06, 0.06, 0.06], [0.2, 0.22, 0.13], [0.5, 0.47, 0.38], [0.7, 0.5, 0.05]];
function draw(model, pose, from, at, fov, glass) {
  const w = W * S, h = H * S, img = new Float32Array(w * h * 3), zb = new Float32Array(w * h).fill(Infinity);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h, i = (y * w + x) * 3; img[i] = 0.42 + 0.2 * t; img[i + 1] = 0.55 + 0.12 * t; img[i + 2] = 0.72 + 0.04 * t; }
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 500); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld();
  const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), made = {};
  const parts = Object.entries(model.parts).filter(([name]) => model.materials?.[name] !== 'blur').map(([name, geo]) => ({ name, geo, kind: name, m: new THREE.Matrix4() }));
  for (const v of model.movers) {
    if (Object.keys(v.by).every(k => ['gear', 'squat', 'press', 'dip', 'spin', 'spinN'].includes(k)) && !input.gear) continue;
    if ((v.name === 'hook' && !input.hook) || (v.name === 'launchBar' && !input.bar)) continue;
    if (Object.keys(v.by).join() === 'bay' && !input.gear && !input.bay) continue;
    const m = new THREE.Matrix4().compose(v.origin, new THREE.Quaternion().setFromAxisAngle(v.axis, pose[v.name]), new THREE.Vector3(1, 1, 1));
    if (v.parent && made[v.parent]) m.premultiply(made[v.parent]); made[v.name] = m; parts.push({ name: v.name, geo: v.geo, kind: v.material, m });
  }
  if (input.stores) {          // (`"stores":1` hangs the missiles on their rails as jet.js does: outermost pair short, the rest long)
    const far = Math.max(...model.anchors.rails.map(r => Math.abs(r.x)));
    for (const r of model.anchors.rails) parts.push({ name: 'store', kind: 'store', geo: buildStore(Math.abs(r.x) > far - 0.05 ? 'short' : 'long').geo, m: new THREE.Matrix4().makeTranslation(r.x, r.y, r.z) });
  }
  if (input.tanks) { const T = tankPlace(model); if (T) for (const s of [1, -1]) parts.push({ name: 'tank', kind: 'store', geo: buildTank(), m: new THREE.Matrix4().makeScale(1, 1, T.k).setPosition(s * T.x, T.y, T.z) }); }          // (`"tanks":1`)
  const p = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  for (const { name, geo, kind, m } of parts) {
    if (kind === 'canopy' && !glass) continue;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, open = geo.userData.open, I = open && (input.gear || input.bay) ? geo.index.array.subarray(0, input.gear ? open.gear : open.bay) : geo.index.array, X = new Float32Array(P.count * 3), C = new Float32Array(P.count * 3);
    const base = kind === 'canopy' ? [0.05, 0.07, 0.12] : /dark|bores|seat|frame/.test(kind) ? [0.06, 0.06, 0.07] : kind === 'nozzles' ? [0.42, 0.4, 0.38] : [0.62, 0.63, 0.65], shine = kind === 'canopy' ? 0.7 : 0.16;
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(m); e.copy(from).sub(p).normalize();
      const b = kind === 'store' ? [geo.attributes.color.getX(i), geo.attributes.color.getY(i), geo.attributes.color.getZ(i)] : kind === 'pilot' ? KIT[U.getX(i) > 0.95 ? 5 : Math.min(4, Math.floor(U.getX(i) * 5))] : U.getX(i) > 0.98 && U.getY(i) > 0.98 && kind !== 'canopy' ? [0.05, 0.05, 0.06] : kind !== 'canopy' && U.getX(i) > 0.83 && U.getY(i) > 0.95 ? [0.3, 0.27, 0.25] : base, flip = kind === 'nozzles' && n.dot(e) < 0 ? -1 : 1, l = Math.max(0, n.dot(sun) * flip), sky = 0.5 + 0.5 * n.y, half = e.add(sun).normalize(), sp = Math.pow(Math.max(0, n.dot(half) * flip), 50) * shine;
      for (let k = 0; k < 3; k++) C[i * 3 + k] = b[k] * (l * [1.05, 1.0, 0.92][k] + 0.16 + sky * [0.26, 0.31, 0.38][k]) + sp;
      const deep = p.distanceTo(from) && -e.copy(p).applyMatrix4(cam.matrixWorldInverse).z; p.applyMatrix4(vp); if (deep < 0.12) p.z = NaN; X[i * 3] = (p.x * 0.5 + 0.5) * w; X[i * 3 + 1] = (0.5 - p.y * 0.5) * h; X[i * 3 + 2] = p.z;
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], cx = X[c], cy = X[c + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (!(X[a + 2] + X[b + 2] + X[c + 2] < 9) || area === 0 ||          // (nothing behind the eye)
          (area > 0 && kind !== 'nozzles')) continue;          // (faces that look away are not drawn, as in the game)
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area, q = 1 - u - v;
        if (u < 0 || v < 0 || q < 0) continue;
        const z = u * X[a + 2] + v * X[b + 2] + q * X[c + 2], i = y * w + x; if (z >= zb[i]) continue; zb[i] = z;
        if (kind === 'canopy' && input.stripes) { p.set(0, 0, 0); n.set(0, 0, 0); for (const [f, g] of [[u, a], [v, b], [q, c]]) { p.x += f * P.array[g]; p.y += f * P.array[g + 1]; p.z += f * P.array[g + 2]; n.x += f * N.array[g]; n.y += f * N.array[g + 1]; n.z += f * N.array[g + 2]; } p.sub(from).normalize(); p.reflect(n.normalize()); const l = p.y < 0.02 ? 0.12 : 0.05 + 0.85 * (Math.sin(p.x / p.y * 5.5) > 0.35) + 0.25 * (Math.abs(p.z / p.y * 0.9 - Math.round(p.z / p.y * 0.9)) < 0.05); img[i * 3] = l * 0.95; img[i * 3 + 1] = l; img[i * 3 + 2] = l * 1.08; continue; }
        for (let k = 0; k < 3; k++) img[i * 3 + k] = u * C[a + k] + v * C[b + k] + q * C[c + k];
      }
    }
  }
  return img;
}
const { buildFriendMid } = await import('../src/friend-shape.js');
function friend(id) { const m = mods.now.buildAircraft(id, { plain: true }), g = buildFriendMid(id); g.setIndex([...Array(g.attributes.position.count).keys()]); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return { ...m, parts: { store: g }, movers: [] }; }
const rows = Math.ceil(ids.length / cols), TW = W * cols, TH = H * rows, png = Buffer.alloc((TW * 3 + 1) * TH);
ids.forEach((key, i) => {
  const [id, old] = key.split(':'), M = mods[old === 'old' ? 'old' : 'now'], model = old === 'friend' ? friend(id) : M.buildAircraft(id), pose = M.poseOf(model, input), k = (LONG[id] ?? Math.max(model.size.length, model.size.span)) / 18, c = model.size.box.getCenter(new THREE.Vector3()), hd = model.anchors.head;
  if (input.hurt) wearHurt({ hurtSide: input.side ?? 1, model, mesh: Object.fromEntries(Object.entries(model.parts).map(([n, geometry]) => [n, { geometry }])), movers: model.movers.map(m => ({ name: m.name, mesh: { geometry: m.geo } })) }, input.hurt);
  let V = VIEWS[view], free = !V && view !== 'canopy' && view !== 'glass';
  if (input.spot !== undefined) { const s = HURT_SPOTS[id][input.spot], o = input.off ?? 3; free = true; V = [[s.at[0] + s.n[0] * o * 0.8 + Math.sign(s.at[0]) * 0.3 * o, s.at[1] + s.n[1] * o * 0.8 + 0.1 * o, s.at[2] + o * 0.6], s.at, 30]; }
  if (free && input.spot === undefined) { const [a, b, f] = view.split(';'); V = [a.split(',').map(Number), b.split(',').map(Number), +f]; }
  if (view === 'canopy') V = [[hd.x - 1.9, hd.y + 0.55, hd.z - 2.3], [hd.x, hd.y - 0.12, hd.z], 24];
  if (view === 'glass') V = [[hd.x - 3.6, hd.y + 1.9, hd.z - 5.2], [hd.x, hd.y - 0.3, hd.z - 0.25], input.near ? 13 : 23]; if (view === 'glass' && input.near) V[1][2] -= 0.8;
  const put = a => (free || view === 'canopy' || view === 'glass' ? new THREE.Vector3(...a) : new THREE.Vector3(...a).multiplyScalar(k).setY(a[1] * k + (hd.y * 0.2)).add(new THREE.Vector3(0, 0, c.z)));
  const img = draw(model, pose, put(V[0]), put(V[1]), V[2], view !== 'canopy' || input.stripes);
  const ox = (i % cols) * W, oy = Math.floor(i / cols) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let q = 0; q < 3; q++) {
    let s = 0; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) s += img[((y * S + a) * W * S + x * S + b) * 3 + q];
    png[(oy + y) * (TW * 3 + 1) + 1 + (ox + x) * 3 + q] = Math.min(255, Math.max(0, 255 * Math.pow(s / (S * S), 1 / 1.25)));
  }
});
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(type, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const head = Buffer.alloc(13); head.writeUInt32BE(TW, 0); head.writeUInt32BE(TH, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(png, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
console.log(`saved ${out} ${TW}x${TH}`);
