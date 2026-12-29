// What is built of the towns' shapes and moves (act 5): the ropeway's buckets, lorries, the cable lift, nine bells. One draw for each lot of them: every corner says which of the lot it belongs to, and the chip sets it down, turned and tipped.
//   const M = new Movers(kit, 'lorries', 12, { see: 5000, around: { x, z, r } })      at most 40
//   M.shape(k, T => ...)          number k, drawn about its own middle: u is forward, up is up;   yield* M.done()
//   M.put(k, x, y, z, turn, tip = 0, roll = 0, light)      metres from the country's middle; `turn` a builder's turn (its u lies along (cos, sin)), tip: nose up, roll; M.hide(k)
//   what a face is painted as: the shapes' own kinds, as far as these go: steel (19, girders too), boards (9), cloth (11), glass (14: lit after dark), else plain; kind 7 is a load, there only while `bare` is false (the eighth number of put)
import { shapes } from './areas/peaks-kit.js';
import { MID, clamp01 } from './delta-air.js';
export const MOST = 40;
const SORT = { 19: 21.1, 9: 21.5, 11: 21.6, 14: 21.8, 7: 21.9 };
export function movingLook(look) {
  const was = [['  } else if (aHouse.w > 17.0 && aHouse.w < 18.0) wp.xyz', `  } else if (aHouse.w > 21.0 && aHouse.w < 22.0) {
    int one1 = int(floor(aHouse.z / 1000.0)); vec4 at1 = uAt[one1], tip1 = uTip[one1]; float bare1 = step(50.0, tip1.y); tip1.y -= 100.0 * bare1; vec3 o1 = position - vec3(32768.0, 0.0, 32768.0), n1 = normal; float ct = cos(tip1.x), st = sin(tip1.x), cr = cos(tip1.y), sr = sin(tip1.y), cy = cos(at1.w), sy = sin(at1.w);
    o1.yz = vec2(o1.y * cr - o1.z * sr, o1.y * sr + o1.z * cr); n1.yz = vec2(n1.y * cr - n1.z * sr, n1.y * sr + n1.z * cr); o1.xy = vec2(o1.x * ct - o1.y * st, o1.x * st + o1.y * ct); n1.xy = vec2(n1.x * ct - n1.y * st, n1.x * st + n1.y * ct);
    facing = vec3(n1.x * cy - n1.z * sy, n1.y, n1.x * sy + n1.z * cy); vec2 to1 = at1.xz + vec2(o1.x * cy - o1.z * sy, o1.x * sy + o1.z * cy); wp = vec4(to1.x, at1.y + o1.y, to1.y, 1.0); wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; lit1 = tip1.zw;
    float sort1 = fract(aHouse.w); vHouse.zw = sort1 < 0.2 ? vec2(mod(aHouse.z, 1000.0), 19.4) : sort1 < 0.4 ? vec2(0.0, 1.0) : sort1 < 0.55 ? vec2(0.0, 9.4) : sort1 < 0.7 ? vec2(0.0, 11.3) : sort1 < 0.85 ? vec2(1.0, 14.5) : vec2(0.0, 1.0); if (sort1 > 0.85 && bare1 > 0.5) wp.y = -9000.0;
  } else if (aHouse.w > 17.0 && aHouse.w < 18.0) wp.xyz`], ['void main() {', `uniform vec4 uAt[${MOST}], uTip[${MOST}];\nvoid main() {\n  vec2 lit1 = vec2(-1.0);`], [/vShade = vec3\(aShade[^;]*;/, m => `${m} if (lit1.x > -0.5) vShade.xy = lit1;`]];
  for (const [a, b] of was) { if (typeof a === 'string' ? !look.vertexShader.includes(a) : !a.test(look.vertexShader)) { console.warn('What moves in the Highstair stands still: the land\'s shader has changed.', String(a).slice(0, 40)); continue; } look.vertexShader = look.vertexShader.replace(a, b); } return look;
}
export class Movers {
  constructor(kit, name, n, { see = 5000, around = null } = {}) { this.kit = kit; this.name = name; this.n = Math.min(MOST, n); this.see = see; this.around = around; this.T = shapes(kit); const V = () => Array.from({ length: MOST }, () => new kit.THREE.Vector4(0, -9000, 0, 0)); this.at = V(); this.tip = V(); this.next = 0; this.lit = kit.land.litAt ? (x, z) => kit.land.litAt(x, z) : () => 1; this.open = kit.land.openAt ? (x, z) => kit.land.openAt(x, z) : () => 1; }
  shape(k, draw) { const T = this.T; T.pad(); const o = T.own.length; T.put(0, 0, 0, 0, 0); draw(T); T.pad(); const W = T.own; for (let v = o; v < W.length; v += 4) { const kind = Math.floor(W[v + 3]); W[v + 2] = k * 1000 + (kind === 19 ? Math.max(0, Math.min(999, W[v + 2])) : 0); W[v + 3] = SORT[kind] ?? 21.3; } return this; }
  *done() {
    const kit = this.kit, mat = kit.use(new kit.THREE.ShaderMaterial(movingLook(kit.lend.builtLook()))); mat.uniforms.uAt = { value: this.at }; mat.uniforms.uTip = { value: this.tip }; yield* this.T.doneSoft(this.name, this.see, mat); this.T = null; const q = this.q = kit.list.at(-1); if (q && this.around) { q.x = this.around.x; q.z = this.around.z; q.r = this.around.r; } this.mesh = q?.o; yield;
  }
  put(k, x, y, z, turn, tip = 0, roll = 0, bare = false) { const a = this.at[k], t = this.tip[k]; if (!a) return; a.set(x + MID, y, z + MID, turn); t.x = tip; t.y = roll + (bare ? 100 : 0); if (!(t.w > 0) || (this.next = (this.next + 1) % 97) % 24 === 0) { t.z = clamp01(this.lit(x, z)); t.w = Math.max(0.2, clamp01(this.open(x, z))); } }
  hide(k) { const a = this.at[k]; if (a) { a.y = -9000; this.tip[k].w = 0; } }
}
