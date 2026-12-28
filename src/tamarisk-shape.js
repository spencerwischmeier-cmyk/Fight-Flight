// The shape of Tamarisk's aircraft: an old twin with propellers, straight wings, a long glass house over its back and one tall fin, kept in the air for thirty years with whatever
// there was: no two panels of one colour. Made for this game after nothing in particular. Its nose points to -z, in metres.
import * as THREE from 'three';
import { SandBuild } from './sand-build.js';

const SAND = [0.4, 0.32, 0.215], PALE = [0.5, 0.42, 0.3], OLIVE = [0.17, 0.18, 0.11], BLUE = [0.16, 0.24, 0.29], RED = [0.36, 0.07, 0.04], DARK = [0.05, 0.05, 0.052], GLASS = [0.03, 0.045, 0.06], BARE = [0.42, 0.43, 0.43], BELLY = [0.42, 0.45, 0.45];
export function buildTamarisk() {
  const B = new SandBuild();
  // the body: a blunt glazed nose, deep in front, drawn out long behind
  const R = [[-6.1, 0.12, 0.14, -0.1], [-5.8, 0.42, 0.44, -0.08], [-5.0, 0.68, 0.76, 0], [-3.6, 0.78, 0.96, 0.08], [-1.4, 0.8, 1.02, 0.12], [1, 0.76, 0.94, 0.14], [3.4, 0.56, 0.68, 0.22], [5.6, 0.34, 0.42, 0.34], [7.1, 0.12, 0.2, 0.42]];
  B.body(R, 12, (k, i) => (i < 2 && k > 0.03 && k < 0.47 ? GLASS : k > 0.55 && k < 0.95 ? BELLY : i === 3 ? (k < 0.25 ? PALE : SAND) : i === 5 ? OLIVE : i === 6 && k < 0.25 ? BLUE : SAND));
  // the long glass house, in frames
  for (let i = 0; i < 5; i++) { const z = -3.5 + i * 0.94, w = 0.5 - 0.02 * i, h = i === 0 ? 0.35 : 0.62; B.box(0, 0.86 + 0.02 * i, z, w * 2, h, 0.84, GLASS, [0.2, i === 0 ? 0.5 : 0.02, i === 4 ? 0.5 : 0.02], [0.05, 0.07, 0.09]); B.box(0, 0.88, z + 0.44, w * 2 + 0.06, h - 0.02, 0.07, PALE, [0.2, 0, 0]); }
  // the wings: a straight middle, and outer parts that rise a little and narrow; one of them came off another aircraft
  for (const s of [-1, 1]) {
    const root = { at: [s * 0.6, -0.42, -1.9], chord: 3.3, thick: 0.5 }, mid = { at: [s * 3.1, -0.36, -1.75], chord: 2.95, thick: 0.42 }, tip = { at: [s * 8.3, 0.28, -0.95], chord: 1.45, thick: 0.18 };
    B.wing(root, mid, s > 0 ? SAND : PALE, BELLY); B.wing(mid, { at: [s * 6.2, 0.02, -1.27], chord: 2.05, thick: 0.28 }, s > 0 ? BLUE : SAND, BELLY); B.wing({ at: [s * 6.2, 0.02, -1.27], chord: 2.05, thick: 0.28 }, tip, s > 0 ? SAND : OLIVE, BELLY);
    // the engines: fat round cowls, bare metal round the mouth, a long tail behind; a stub of a pipe black with soot
    B.at(s * 2.75, -0.3, 0); B.body([[-4.05, 0.42, 0.42, 0], [-3.95, 0.62, 0.62, 0], [-3.3, 0.7, 0.7, 0], [-2.3, 0.68, 0.68, 0], [-0.6, 0.5, 0.52, 0], [1.6, 0.12, 0.2, 0.05]], 10, (k, i) => (i < 1 ? BARE : i === 1 ? RED : i === 2 ? (s > 0 ? OLIVE : SAND) : SAND), 2);
    B.face(Array.from({ length: 10 }, (_, k) => [Math.cos(-k / 10 * 6.2832) * 0.4, Math.sin(-k / 10 * 6.2832) * 0.4, -4]), DARK); B.tube([0, 0, -4], [0, 0, -4.5], 0.2, 0.05, BARE, 7, 1);
    for (let b = 0; b < 3; b++) { const a = b / 3 * 6.2832 + s, c = Math.cos(a), q = Math.sin(a); B.face([[c * 0.12 - q * 0.1, q * 0.12 + c * 0.1, -4.25], [c * 1.62 - q * 0.09, q * 1.62 + c * 0.09, -4.22], [c * 1.62 + q * 0.09, q * 1.62 - c * 0.09, -4.3], [c * 0.12 + q * 0.1, q * 0.12 - c * 0.1, -4.32]], DARK); B.face([[c * 0.12 + q * 0.1, q * 0.12 - c * 0.1, -4.3], [c * 1.62 + q * 0.09, q * 1.62 - c * 0.09, -4.28], [c * 1.62 - q * 0.09, q * 1.62 + c * 0.09, -4.2], [c * 0.12 - q * 0.1, q * 0.12 + c * 0.1, -4.23]], DARK); }
    B.at(); B.tube([s * 3.35, -0.45, -2.6], [s * 3.42, -0.5, -1.7], 0.1, 0.12, DARK, 5, 1);
    B.wing({ at: [s * 0.18, 0.5, 5.3], chord: 1.5, thick: 0.16 }, { at: [s * 2.9, 0.6, 5.65], chord: 0.85, thick: 0.08 }, s > 0 ? PALE : SAND, BELLY);
  }
  // the fin, tall and round-shouldered, red so that they know each other
  B.wing({ at: [0, 0.6, 4.5], chord: 2.4, thick: 0.18 }, { at: [0, 2.1, 5.5], chord: 1.6, thick: 0.12 }, RED, RED, [1, 0, 0]); B.wing({ at: [0, 2.1, 5.5], chord: 1.6, thick: 0.12 }, { at: [0, 2.55, 6.1], chord: 0.7, thick: 0.06 }, RED, RED, [1, 0, 0]);
  B.tube([0, 1.5, -0.6], [0, 2.1, -0.5], 0.03, 0.02, DARK, 3); return B.geometry();
}
const V = (...a) => new THREE.Vector3(...a);
// (where the smoke of its pipes, its lamps and its guns are, as the fight wants them)
export const tamariskAnchors = () => ({ nozzles: [V(-2.75, -0.3, 1.2), V(2.75, -0.3, 1.2)], nozzleRadius: 0.12, wingtips: [V(-8.3, 0.28, -0.4), V(8.3, 0.28, -0.4)], finTop: V(0, 2.55, 6.4), gun: V(0, -0.5, -5.6), length: 13.2 });
