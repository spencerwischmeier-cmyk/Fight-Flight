// The aircraft's shadow on the cloud and its rings (src/glory.js) laid on a picture of the clouds by tools/skysoft.mjs: no browser. Near enough to judge size and strength
// (the cloud's own edge does not cut it off here).   node tools/gloryview.mjs shots/x.png '[["noon",[17400,2100,39500]], ...]'      (where the aircraft is; the camera is 24 m behind it)
import * as THREE from 'three';
import { spawnSync } from 'child_process';
import { Atmosphere } from '../src/atmosphere.js';
import { Glory } from '../src/glory.js';
import { SKIES, duskFrom } from '../src/sky.js';
const [out, list] = process.argv.slice(2), views = [], jobs = [];
for (const [i, [sky, at, far, turn = 0]] of JSON.parse(list).entries()) {
  const a = new Atmosphere(), p = { dusk: duskFrom(a), ...SKIES }[sky]; a.use(sky, p); const S = a.sunDir, D = 180 / Math.PI, down = Math.asin(S.y) * D, hdg = Math.atan2(-S.x, S.z) * D + turn, pitch = -Math.max(0, down - 8);
  const group = new THREE.Group(); group.position.set(...at); group.rotation.set(pitch / D, -hdg / D, 0, 'YXZ'); group.updateMatrixWorld();
  const cam = new THREE.PerspectiveCamera(55, 640 / 300, 0.5, 45000); cam.rotation.set(pitch / D, -hdg / D, 0, 'YXZ'); cam.position.set(0, 4.5, 24).applyQuaternion(group.quaternion).add(group.position); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const G = new Glory({ group, model: null, shared: { uCloudTex: {}, uVeilRes: {} }, scene: new THREE.Scene() }), world = { cloudLift: p.cloud.lift ?? 0, cloudAt: (x, y, z) => ((at[0] - x) * S.x + (at[1] - y) * S.y + (at[2] - z) * S.z > far ? 1 : 0), bgPass: { u: { uSunDisc: { value: 380 } } } };
  for (let k = 0; k < 200; k++) G.update(cam, world, S, true);
  const U = G.u, M = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(G.mesh.matrix).invert(), f = `shots/soft/gl${i}.png`;
  jobs.push({ out: f, sky, pos: cam.position.toArray(), hdg, pitch, w: 640, h: 300, fov: 55, frames: 3 });
  views.push({ f, seen: G.mesh.visible, inv: M.toArray(), half: U.uHalf.value, eye: U.uEye.value.toArray(), body: U.uBody.value.toArray(), wing: U.uWing.value.toArray(), how: U.uHow.value.toArray() });
}
const r = spawnSync('node', ['tools/skysoft.mjs', JSON.stringify(jobs)], { encoding: 'utf8' }); if (r.status) console.log(r.stderr);
const py = `
import sys, json, numpy as np
from PIL import Image
views = json.loads(sys.argv[1]); pics = []
for v in views:
    a = np.asarray(Image.open(v['f']).convert('RGB')).astype(np.float32) / 255; h, w = a.shape[:2]; lin = a ** 2.2
    if v['seen']:
        M = np.array(v['inv']).reshape(4, 4).T; X, Y = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, 1 - (np.arange(h) + .5) / h * 2)
        p0 = np.stack([X, Y, -np.ones_like(X), np.ones_like(X)], -1) @ M.T; p1 = np.stack([X, Y, 0.5 * np.ones_like(X), np.ones_like(X)], -1) @ M.T; p0 = p0[..., :3] / p0[..., 3:]; p1 = p1[..., :3] / p1[..., 3:]
        t = -p0[..., 2] / (p1[..., 2] - p0[..., 2]); q = (p0 + (p1 - p0) * t[..., None])[..., :2] * v['half']
        def bar(p, A, wd, b):
            A = np.array(A); t = np.clip((p @ A) / max(A @ A, 1e-3), -1, 1); d = np.maximum(np.linalg.norm(p - A * t[..., None], axis=-1) - .5 * wd, 0) / (.5 * wd + b); return wd / (wd + .55 * b) * np.exp(-1.6 * d * d)
        H = v['how']; b = np.array(v['body']); rim = 1 - np.clip((np.linalg.norm(q, axis=-1) / v['half'] - .72) / .28, 0, 1); shade = 1 - (1 - bar(q, b, 1.5, H[1])) * (1 - bar(q + b * .12, v['wing'], 2.2, H[1]))
        r = np.linalg.norm(q - np.array(v['eye']), axis=-1) / H[0]; g = lambda c, s: np.exp(-((r[..., None] - np.array(c)) / s) ** 2)
        ring = g([.0530, .0465, .0405], .0085) + .35 * g([.0950, .0830, .0720], .0120) + .55 * np.exp(-r * r / .00045)[..., None]; k = rim[..., None]
        lin = lin * (ring * H[3] * k) + lin * (1 - shade[..., None] * H[2] * k)
    pics.append((np.clip(lin, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
Image.fromarray(np.concatenate(pics)).save(sys.argv[2])`;
const q = spawnSync('python3', ['-c', py, JSON.stringify(views), out], { encoding: 'utf8' }); if (q.status) console.log(q.stderr); console.log(views.map(v => `${v.f} ${v.seen ? 'seen' : 'NOT seen'} how ${v.how.map(x => +x.toFixed(2))}`).join('\n'));
