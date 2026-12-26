// The shade where parts of an aircraft meet: at the root of a fin and of a wing, between two engines, under the stores, round a leg in the
// belly's lee. The sun's shadow map knows nothing of it (it is the SKY that cannot get in there), and without it fins stand on a body as if
// glued on afterwards. Worked out from the aircraft's own shapes, whichever it is: a small block of dots (some 17 cm apart) round the aircraft,
// and in each dot how much of the sky can be seen from there, and from which side (`a` how much, `rgb` which way). The aircraft's shader takes one
// look at it a third of a metre out from the skin (NOOK, in withVeil, jet.js) and has the sky's light and its mirror picture dimmed by it.
//   A look at one small texture for each pixel of the aircraft (not of the picture), about a megabyte; worked out in slices of a few thousandths
//   of a second a frame when an aircraft is put on (50 to 90 ms in all), and until it is ready nothing is shaded. Moving pieces count where they
//   rest; wheels and what they hang on, the glass, the pilot and the missiles throw none, but take it.
//
//   const n = new Nooks(); n.fit(model); n.work(ms) each frame; n.follow(group) before drawing; n.uniforms goes into the shader
import * as THREE from 'three';

const RIM = 11, KEEP = 3;                  // dots left free round the aircraft while it is worked out, and in the texture
const SKIP = new Set(['canopy', 'pilot', 'seat', 'lights', 'gear', 'tyre', 'blade', 'blur']);
// thirty-two ways to look, evenly spread, and how far each look goes: three single steps, then four double ones through a coarser copy
const WAYS = Array.from({ length: 32 }, (_, i) => { const y = 1 - (i + 0.5) / 16, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });
const NEAR = [1, 2, 3], FAR = [4.5, 6.5, 8.5, 10], FADE = [1, 0.95, 0.85, 0.7];
export const OUT = 1.8;                    // how far from the skin the shader looks, in dots

const byte = v => Math.min(255, Math.max(0, 128 + v * 255 / 16));
const none = () => { const t = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); t.needsUpdate = true; return t; };

export class Nooks {
  constructor() {
    this.empty = none(); this.known = []; this.job = null; this.at = null;      // (known: the last two aircraft's, newest last)
    this.uniforms = { uNook: { value: this.empty }, uNookAt: { value: new THREE.Matrix4() }, uNookTurn: { value: new THREE.Matrix3() }, uNookStep: { value: new THREE.Vector3() } };
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion();
  }

  // Another aircraft: its block of dots if it was worked out before, else begin on it.
  fit(model) {
    if (this.model === model) return;
    this.model = model; const had = this.known.find(b => b.model === model); this.job = null;
    this._show(had ?? null); if (!had) this.job = this._make(model);
  }

  // some milliseconds of what there is to do; `Infinity`: all of it now. True while there is more
  work(ms = 4) {
    if (!this.job) return false;
    const t = performance.now();
    do { const r = this.job.next(); if (r.done) { this.job = null; if (r.value) { r.value.model = this.model; this.known.push(r.value); if (this.known.length > 2) this.known.shift(); this._show(r.value); } return false; } } while (performance.now() - t < ms);
    return true;
  }

  _show(b) {
    if (this.at && this.at !== b) { this.at.texture.dispose(); this.at.ground?.texture.dispose(); }      // (off the graphics card; the numbers stay for when this aircraft comes back)
    this.at = b; const U = this.uniforms; U.uNook.value = b?.texture ?? this.empty;
    if (b) { U.uNookStep.value.set(OUT / b.n[0], OUT / b.n[1], OUT / b.n[2]); b.texture.needsUpdate = true; if (b.ground) b.ground.texture.needsUpdate = true; } else U.uNookStep.value.set(0, 0, 0);
  }

  // where the aircraft is now (its group's place in the world)
  follow(group) {
    const U = this.uniforms, b = this.at; if (!b) return;
    group.updateWorldMatrix(true, false);
    this._m.copy(group.matrixWorld).invert(); U.uNookTurn.value.setFromMatrix4(this._m); U.uNookAt.value.multiplyMatrices(b.into, this._m);
  }

  // ---- the work itself, a slice at a time
  *_make(model) {
    const pieces = [], box = new THREE.Box3(), v = new THREE.Vector3();
    const take = (geo, kind, at) => {
      const p = geo?.isBufferGeometry && !SKIP.has(kind) ? geo.attributes.position : null; if (!p) return;
      if (!geo.boundingBox) geo.computeBoundingBox();
      pieces.push({ p, i: geo.index, at: at ?? v.set(0, 0, 0).clone() }); const b = geo.boundingBox; if (at) box.expandByPoint(v.copy(b.min).add(at)).expandByPoint(v.copy(b.max).add(at)); else box.union(b);
    };
    for (const [name, geo] of Object.entries(model.parts ?? {})) take(geo, model.materials?.[name] ?? name);
    for (const m of model.movers ?? []) { const by = Object.keys(m?.by ?? {}); if (!m?.geo || (by.length && by.every(k => k === 'gear' || k === 'squat')) || m.name === 'hook' || m.name === 'launchBar') continue; take(m.geo, m.material ?? 'skin', m.rest ?? m.origin); }
    if (!pieces.length || box.isEmpty()) return null;
    const size = box.getSize(new THREE.Vector3()), s = Math.max(0.17, Math.max(size.x, size.y, size.z) / 116), n = [size.x, size.y, size.z].map(d => Math.ceil(d / s) + 1), g = n.map(k => k + 2 * RIM), sx = g[0], sy = g[0] * g[1], all = sy * g[2];
    const ox = box.min.x - RIM * s, oy = box.min.y - RIM * s, oz = box.min.z - RIM * s, skin = new Float32Array(all); yield;
    // how much skin each dot has near it: every triangle is strewn with points, each shared by the eight dots round it
    let since = 0;
    for (const { p, i: I, at } of pieces) {
      const count = I ? I.count : p.count, X = k => (p.getX(k) + at.x - ox) / s, Y = k => (p.getY(k) + at.y - oy) / s, Z = k => (p.getZ(k) + at.z - oz) / s;
      for (let k = 0; k + 2 < count; k += 3) {
        const a = I ? I.getX(k) : k, b = I ? I.getX(k + 1) : k + 1, c = I ? I.getX(k + 2) : k + 2;
        const ax = X(a), ay = Y(a), az = Z(a), ux = X(b) - ax, uy = Y(b) - ay, uz = Z(b) - az, wx = X(c) - ax, wy = Y(c) - ay, wz = Z(c) - az;
        const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx, area = 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz); if (!(area > 1e-7) || area > 1e6) continue;
        const m = Math.ceil(area * 2.5), each = area / m;
        for (let q = 0; q < m; q++) {
          let e = (0.5 + q * 0.7548776662) % 1, f = (0.5 + q * 0.5698402910) % 1; if (m === 1) e = f = 1 / 3; else if (e + f > 1) { e = 1 - e; f = 1 - f; }
          const x = ax + ux * e + wx * f, y = ay + uy * e + wy * f, z = az + uz * e + wz * f, i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), fx = x - i, fy = y - j, fz = z - l;
          if (i < 0 || j < 0 || l < 0 || i + 1 >= g[0] || j + 1 >= g[1] || l + 1 >= g[2]) continue;
          const o = i + j * sx + l * sy, gx = 1 - fx, a0 = each * (1 - fy) * (1 - fz), a1 = each * fy * (1 - fz), a2 = each * (1 - fy) * fz, a3 = each * fy * fz;
          skin[o] += gx * a0; skin[o + 1] += fx * a0; skin[o + sx] += gx * a1; skin[o + sx + 1] += fx * a1;
          skin[o + sy] += gx * a2; skin[o + sy + 1] += fx * a2; skin[o + sy + sx] += gx * a3; skin[o + sy + sx + 1] += fx * a3;
        }
        if ((since += m) > 6000) { since = 0; yield; }
      }
    }
    // what stops a look that comes through a dot, by steps of one and (from the eight dots round it) of two
    const shut = new Float32Array(all); yield; const wide = new Float32Array(all); yield; const near = new Uint8Array(all);
    for (let l = 1; l < g[2] - 1; l++) {
      for (let j = 1; j < g[1] - 1; j++) for (let o = 1 + j * sx + l * sy, i = 1; i < g[0] - 1; i++, o++) {
        const w = skin[o]; if (w > 0) shut[o] = 1 - Math.exp(-2.6 * w);
        const e = w + skin[o + 1] + skin[o + sx] + skin[o + sx + 1] + skin[o + sy] + skin[o + sy + 1] + skin[o + sy + sx] + skin[o + sy + sx + 1]; if (e > 0) wide[o] = 1 - Math.exp(-0.65 * e);
      }
      if (l % 12 === 0) yield;
    }
    // (only the dots within three of any skin are ever asked: mark them, one direction after another)
    for (let o = 0; o < all; o++) if (shut[o] > 0.02) near[o] = 1;
    yield;
    for (const step of [1, sx, sy]) { const was = near.slice(); for (let o = 3 * step; o < all - 3 * step; o++) if (was[o]) { near[o - step] = near[o + step] = near[o - 2 * step] = near[o + 2 * step] = near[o - 3 * step] = near[o + 3 * step] = 1; } yield; }
    // the looking: from every such dot thirty-two ways, what is left of the light at the end of each
    const steps = WAYS.map(([x, y, z]) => ({ x, y, z, near: NEAR.map(t => Math.round(x * t) + Math.round(y * t) * sx + Math.round(z * t) * sy), far: FAR.map(t => Math.floor(x * t) + Math.floor(y * t) * sx + Math.floor(z * t) * sy) }));
    const T = n.map(k => k + 2 * KEEP), data = new Uint8Array(4 * T[0] * T[1] * T[2]), inset = RIM - KEEP;
    for (let i = 0; i < data.length; i += 4) { data[i] = data[i + 1] = data[i + 2] = 128; data[i + 3] = 255; }
    let done = 0;
    for (let l = 0; l < T[2]; l++) for (let j = 0; j < T[1]; j++) {
      let o = inset + (j + inset) * sx + (l + inset) * sy, to = 4 * (j * T[0] + l * T[0] * T[1]);
      for (let i = 0; i < T[0]; i++, o++, to += 4) {
        if (!near[o]) continue;
        let a = 0, x = 0, y = 0, z = 0; done++;
        for (const w of steps) {
          const N = w.near, F = w.far; let left = (1 - shut[o + N[0]]) * (1 - shut[o + N[1]]) * (1 - shut[o + N[2]]);
          if (left > 0.02) left *= (1 - FADE[0] * wide[o + F[0]]) * (1 - FADE[1] * wide[o + F[1]]) * (1 - FADE[2] * wide[o + F[2]]) * (1 - FADE[3] * wide[o + F[3]]);
          a += left; x += left * w.x; y += left * w.y; z += left * w.z;
        }
        // (the mean of the ways that are open, doubled and round a half: a wide flat plate gives 1 along its normal, and half of everything is open)
        data[to] = byte(x); data[to + 1] = byte(y); data[to + 2] = byte(z); data[to + 3] = Math.min(255, a * 255 / 32 + 0.5);
      }
      if (done > 700) { done = 0; yield; }
    }
    const texture = new THREE.Data3DTexture(data, T[0], T[1], T[2]); texture.minFilter = texture.magFilter = THREE.LinearFilter; texture.unpackAlignment = 1; texture.needsUpdate = true;
    // The ground under it as it stands on its wheels: how much of the sky each spot there can see past the aircraft, a picture of some 40 by 60 dots laid out
    // under it (src/ground-shade.js). Half of it is worked out, the other half is the same.
    let ground = null; const G = model.anchors?.gear ?? [];
    if (G.length >= 3) {
      yield;
      const d = 0.36, front = G.reduce((a, q) => (q.z < a.z ? q : a)), rear = G.filter(q => Math.abs(q.z - front.z) > 0.6), rz = rear.reduce((a, q) => a + q.z, 0) / (rear.length || 1), ry = rear.reduce((a, q) => a + q.y, 0) / (rear.length || 1), lean = rear.length ? (ry - front.y) / (rz - front.z) : 0;
      const X = Math.max(-box.min.x, box.max.x) + 3, z0 = box.min.z - 3, z1 = box.max.z + 3, gx = 2 * Math.ceil(X / d), gz = Math.ceil((z1 - z0) / d), px = new Uint8Array(gx * gz).fill(255), up = Array.from({ length: 44 }, (_, i) => { const u = (i + 0.5) / 44, r = Math.sqrt(u), a = i * 2.399963; return [r * Math.cos(a), Math.sqrt(1 - u), r * Math.sin(a)]; }), high = box.max.y;
      for (let k = 1; k < gz - 1; k++) {
        const z = z0 + (k + 0.5) / gz * (z1 - z0), y = front.y + lean * (z - front.z);
        for (let i = 1; i < gx / 2; i++) {
          const x = ((i + 0.5) / gx * 2 - 1) * X; let sum = 0;
          for (const [a, b, c] of up) {
            let left = 1; const step = 1.7 * s, t1 = Math.min(26 * step, (high - y) / b);
            for (let t = Math.max(0.3, (box.min.y - y) / b); t < t1 && left > 0.03; t += step) {
              const o1 = Math.floor((x + a * t - ox) / s), o2 = Math.floor((y + b * t - oy) / s), o3 = Math.floor((z + c * t - oz) / s);
              if (o1 < 0 || o3 < 0 || o1 >= g[0] || o3 >= g[2]) break; if (o2 < 0 || o2 >= g[1]) continue;
              left *= 1 - wide[o1 + o2 * sx + o3 * sy];
            }
            sum += left;
          }
          px[k * gx + i] = px[k * gx + gx - 1 - i] = Math.round(255 * sum / up.length);
        }
        yield;
      }
      // (a little blur takes the marks of the single ways out of it, and it is never quite black: light comes back up from the ground beside it)
      for (let r = 0; r < 2; r++) { const was = px.slice(); for (let k = 1; k < gz - 1; k++) for (let i = 1; i < gx - 1; i++) { const o = k * gx + i; px[o] = (4 * was[o] + 2 * (was[o - 1] + was[o + 1] + was[o - gx] + was[o + gx]) + was[o - gx - 1] + was[o - gx + 1] + was[o + gx - 1] + was[o + gx + 1]) / 16; } }
      for (let o = 0; o < px.length; o++) px[o] = 18 + px[o] * 0.93;
      const t = new THREE.DataTexture(px, gx, gz, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
      ground = { texture: t, X, z0, long: z1 - z0, foot: Math.min(...G.map(q => q.y)), px, gx, gz };
    }
    // from the aircraft's own metres to the block: a dot's own place is the middle of its little cube
    const k = T.map(t => 1 / (t * s)), low = [ox, oy, oz].map(v0 => v0 + inset * s - 0.5 * s);
    const into = new THREE.Matrix4().set(k[0], 0, 0, -low[0] * k[0], 0, k[1], 0, -low[1] * k[1], 0, 0, k[2], -low[2] * k[2], 0, 0, 0, 1);
    return { texture, n: T, s, into, data, ground };
  }

  // the same look in plain numbers, for tests: how much of the sky's light reaches a spot p that faces n (the aircraft's metres), 0 to 1
  ask(p, n) {
    const b = this.at; if (!b) return 1;
    const q = new THREE.Vector3(p.x + n.x * OUT * b.s, p.y + n.y * OUT * b.s, p.z + n.z * OUT * b.s).applyMatrix4(b.into), at = [q.x * b.n[0] - 0.5, q.y * b.n[1] - 0.5, q.z * b.n[2] - 0.5], o = at.map(Math.floor), f = at.map((v, i) => v - o[i]), sum = [0, 0, 0, 0];
    for (let c = 0; c < 8; c++) { const d = [c & 1, (c >> 1) & 1, c >> 2], i = d.map((e, k) => Math.min(b.n[k] - 1, Math.max(0, o[k] + e))), w = d.reduce((m, e, k) => m * (e ? f[k] : 1 - f[k]), 1), to = 4 * (i[0] + b.n[0] * (i[1] + b.n[1] * i[2])); for (let k = 0; k < 4; k++) sum[k] += w * b.data[to + k] / 255; }
    return Math.min(1, Math.max(0, sum[3] + (sum[0] - 0.502) * n.x + (sum[1] - 0.502) * n.y + (sum[2] - 0.502) * n.z));
  }
}
