// Signs in the fields of the Charterlands (LAND, round 45): what the people down there can't say, they mow, lay out or hang up: an arrow four hundred metres long, white sheets in a row, a doormat. They lie in the ground itself (the land's shader paints them,
// charter-ground.js: SIGN_GLSL), three at a time, those that are nearest: no draw of their own, and no flicker from afar.
//   game.scenery.charter.sign(name, on = true)      one of SIGNS is there, or gone;    signs()  all that are there
//   game.scenery.charter.ring(x, z, r, k)           a ring on the ground wherever a mission wants one (73: where the paper will come down), k: 0 none, 1 there; over 1: green (right). x, z: metres from the middle
// kinds: 0 an arrow, mown; 1 three chevrons of white bed sheets; 2 a word in white sheets, with a frame round it; 3 a ring
export const SIGNS = [      // a: which way it points (a word: which way it reads), radians; l: HALF its length
  { name: 'arrow', x: -12300, z: 1500, a: Math.atan2(-260, 2550), l: 215, kind: 0 },
  { name: 'sheets', x: -9560, z: 1330, a: Math.atan2(290, 470), l: 120, kind: 1 },
  { name: 'welcome', x: -7950, z: 1750, a: Math.PI / 2, l: 230, kind: 2 },
  { name: 'arrow-2', x: -8700, z: -600, a: -Math.PI / 2, l: 190, kind: 0 },
];
export function* build(kit) {
  const C = kit.scenery.charter ??= {}, U = kit.land.u; if (!U?.uSign8) return; const on = new Set(), P = U.uSign8.value, Q = U.uSignIs8.value, ring = { x: 0, z: 0, r: 0, k: 0 }; let due = 0; const T = kit.THREE; yield;
  if (typeof document !== 'undefined') { // (the word on the mat: a small picture, one grey)
    const c = document.createElement('canvas'), W = 512, H = 176; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); if (g) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.strokeRect(9, 9, W - 18, H - 18); g.font = '900 96px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText('WELCOME').width || 1; g.save(); g.translate(W / 2, H / 2 + 6); g.scale(Math.min(1.4, (W - 74) / w), 1.12); g.fillText('WELCOME', 0, 0); g.restore();
      yield; const im = g.getImageData(0, 0, W, H).data, d = new Uint8Array(W * H); for (let i = 0; i < d.length; i++) d[i] = im[i * 4]; const t = new T.DataTexture(d, W, H, T.RedFormat); t.unpackAlignment = 1; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; kit.use(t); U.uSignWord.value = t; c.width = c.height = 1; } }
  C.sign = (name, yes = true) => { if (yes) on.add(name); else on.delete(name); due = 0; }; C.signs = () => [...on]; C.ring = (x, z, r, k) => { ring.x = x; ring.z = z; ring.r = r; ring.k = k; };
  const list = SIGNS.map(s => ({ s, d: 0 })); kit.each((camera, time) => {
    const r = ring.k > 0 ? 1 : 0; if (r) { P[0].set(ring.x, ring.z, 1, 0); Q[0].set(ring.r, 1, 3, ring.k); } if (time < due && time > due - 1 && (Q[0].z === 3) === !!r) return; due = time + 0.4; const x = camera.position.x - 32768, z = camera.position.z - 32768; let n = r;
    for (const q of list) q.d = on.has(q.s.name) ? Math.hypot(q.s.x - x, q.s.z - z) : 1e9; list.sort((a, b) => a.d - b.d); for (const q of list) { if (q.d > 1e8 || n > 2) break; const s = q.s; P[n].set(s.x, s.z, Math.cos(s.a), Math.sin(s.a)); Q[n].set(s.l, 1, s.kind, 1); n++; } for (; n < 3; n++) Q[n].set(0, 0, 0, 0);
  });
  kit.later(() => { for (const q of Q) q.set(0, 0, 0, 0); });
}
