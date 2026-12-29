// What tools/ferryview.mjs draws: { list: [[geometry, matrix or matrices, { two: both sides }], ...], views: [[from, at, fov], ...] }
import * as THREE from 'three'; import * as F from '../src/ferryman-shape.js';
const M = (x = 0, y = 0, z = 0, h = 0, p = 0, r = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(p, h, r, 'YXZ')), new THREE.Vector3(...s));
const piece = {}, get = n => piece[n] ??= F.buildFerryPiece(n); let hull = {}, man = null;
export const whole = ({ far = false, doors = 0, lids = 0, up = 0, pipes = 1 } = {}) => {
  const L = [[hull[far] ??= F.buildFerryman(far), M()]], P = F.PARTS, FR = F.FRONT;
  L.push([get('leaf'), F.HOUSES.flatMap(([z, s]) => [1, -1].map(q => M(s * (FR.x - 6), 0, z - q * FR.door, (q > 0 ? 0 : Math.PI) + q * doors * 1.9 * s)))], [get('wheel'), F.HOUSES.map(([z, s]) => M(s * 50, FR.axle, z, 0, 0.4))]);
  if (pipes) L.push([get('pipe'), F.PIPES.map(([x, z, h, r]) => M(x, 38, z, 0, (1 - pipes) * 1.4, 0, [r, h, r]))]);
  L.push([get('lid'), [M(-F.PIT.half - 0.6, 39.4, 130.5, 0, 0, lids * 2.1), M(F.PIT.half + 0.6, 39.4, 130.5, Math.PI, 0, lids * 2.1)]]);
  L.push([get('house'), P.filter(p => p.kind === 'turret').map(p => M(...p.at, p.at[2] > 100 ? Math.PI : 0))], [get('barrels'), P.filter(p => p.kind === 'turret').map(p => M(p.at[0], p.at[1] + 1, p.at[2], p.at[2] > 100 ? Math.PI : 0.2, 0.15))]);
  const arms = [], shins = []; for (const p of P.filter(p => p.kind === 'radar')) { const s = Math.sign(p.at[0]), a = new THREE.Matrix4().multiplyMatrices(M(...p.at), M(0, 0, 0, -s * Math.PI / 2 + (p.at[2] < -50 ? 0.5 : -0.2) * s, 0.75)); arms.push(a); shins.push(new THREE.Matrix4().multiplyMatrices(a, M(0, 0, -40, 0, -1.95))); } L.push([get('arm'), arms], [get('shin'), shins]);
  if (up) { const m = M(F.STAND[0], F.STAND[1], F.STAND[2], 0, (1 - up) * Math.PI / 2, 0, [F.MAN, F.MAN, F.MAN]); L.push([man ??= F.buildStoneMan(), m], [get('lamp'), new THREE.Matrix4().multiplyMatrices(m, M((F.LAMP[0] - F.STAND[0]) / F.MAN, (F.LAMP[1] - F.STAND[1]) / F.MAN + F.CHAIN, (F.LAMP[2] - F.STAND[2]) / F.MAN))]); } return L;
};
const V = { bow: [[-260, 70, -420], [0, 30, -20], 40], side: [[560, 60, -20], [0, 40, 0], 44], stern: [[-240, 130, 330], [0, 40, 40], 46], door: [[170, 26, -110], [60, 26, -72], 50], top: [[-190, 210, -120], [0, 30, 20], 50], man: [[-150, 60, -90], [0, 90, 80], 50], low: [[-120, 8, -330], [0, 50, -40], 56] };
export const sets = {
  stone: () => ({ list: [[F.buildStoneMan(), M()], [get('lamp'), M(F.LAMP[0], F.LAMP[1] - F.STAND[1] + F.CHAIN, F.LAMP[2] - F.STAND[2])]], views: [[[-70, 60, -190], [0, 50, -5], 32], [[90, 40, -150], [0, 50, -5], 36], [[20, 20, 190], [0, 50, 0], 34], [[-8, 74, -75], [0, 72, -8], 40]] }),
  one: () => ({ list: whole({}), views: [V.bow, V.side, V.stern, V.door] }), two: () => ({ list: whole({ doors: 1 }), views: [V.low, V.top, V.door] }), three: () => ({ list: whole({ lids: 1, up: 1, doors: 1 }), views: [V.low, V.side, V.stern, V.man] }), far: () => ({ list: whole({ far: true, up: 1, lids: 1 }), views: [V.bow, V.side] }),
  pieces: () => ({ list: [[get('leaf'), M(-60, 0, 0)], [get('wheel'), M(-20, 0, 0)], [get('arm'), M(20, 0, 20)], [get('shin'), M(34, 0, 20)], [get('house'), M(60, 0, 0)], [get('barrels'), M(60, 1, 0)], [get('lid'), M(80, 0, 0)]], views: [[[60, 60, -160], [15, 0, 0], 50], [[-90, 40, -90], [0, 0, 0], 60]] }),
};
