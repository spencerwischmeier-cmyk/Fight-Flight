// The autumn forest of the Charterlands and whatever else stands in rows: heads of trees that stand out of the painted roof of the wood (charter-ground.js), firs that stand higher, the bushes and trees of the hedges, poplars along the roads (LAND, round 45).
// All of them are cards with photographs of trees (art/charter-trees.webp, tools/bakecharter.py: from the side, and from above for whoever looks down). The chip lays them itself (scatter.js); a hedge's bushes find the edge of their field by the same sum that
// paints it on the ground (FIELD_GLSL), so they stand on it. The words here are plain text: the file runs in Node and in the threads; `poplars` alone needs a page.
import { ROADS, taken, VILLAGES, shore, railD, outOf, OVERTIME, CARRY, SPOKES, SQUARES, PARADE, BASE } from './charter-plan.js';

/** which field a place lies in, to the metre, as fieldAt in charter-plan.js. Two pictures: uParish (28 x 28 parishes, two points each: x, z, cos, sin; strips' width, furlongs' length, its sort, 0), uNearPar (which parishes may be the nearest there), and uKinds (what lies on each strip) */
export const FIELD_GLSL = /* glsl */`
uniform highp sampler2D uParish; uniform sampler2D uNearPar, uKinds;
float dice8(int i, int j, int k) { uint h = uint(i) * 374761393u + uint(j) * 668265263u + uint(k) * 1274126177u; h = (h ^ (h >> 13u)) * 1274126177u; return float(h ^ (h >> 16u)) / 4294967296.0; }
float cut8(int n, int i, float size, int k) { return (float(i) + 0.6 * (dice8(n, i, k) - 0.5)) * size; }
struct Field8 { vec2 up; vec2 at; float side, end, border, sideWay, endWay; vec2 borderWay; float w, l, seed; int kind, i, j, n, sort; float wide; };      // (up: the way its strips run; at: metres along and across, from the parish's middle; side, end, border: metres to its edges; ...Way: which way from the edge into the field, +1 or -1 along at.y, at.x; borderWay on the ground)
Field8 field8(vec2 land) {
  Field8 F; vec2 t1 = clamp((land + 25600.0) / 200.0, vec2(0.0), vec2(255.0)); vec4 c1 = floor(texelFetch(uNearPar, ivec2(t1), 0) * 255.0 + 0.5); ivec2 cell1 = ivec2(floor((floor(t1) * 200.0 - 25500.0) / 1900.0)); float m1 = 1e12, m2 = 1e12; ivec2 p1 = ivec2(0); vec4 A1 = vec4(0.0); vec2 q1 = vec2(1e6);
  for (int k = 0; k < 4; k++) { int o = int(c1[k]); if (k > 0 && o == int(c1[k - 1])) break; ivec2 P = clamp(cell1 + ivec2(o % 5 - 2, o / 5 - 2) + 14, ivec2(0), ivec2(27)); vec4 a = texelFetch(uParish, ivec2(P.x * 2, P.y), 0); vec2 d = land - a.xy; float e = dot(d, d); if (e < m1) { m2 = m1; q1 = A1.xy; m1 = e; p1 = P; A1 = a; } else if (e < m2) { m2 = e; q1 = a.xy; } }
  vec4 B1 = texelFetch(uParish, ivec2(p1.x * 2 + 1, p1.y), 0); vec2 d1 = land - A1.xy, w1 = A1.xy - q1; F.border = m2 < 1e11 ? (m2 - m1) / (2.0 * length(w1)) : 900.0; F.borderWay = normalize(w1); F.up = A1.zw; F.sort = int(B1.z); F.wide = B1.x; float u = dot(d1, F.up), v = dot(d1, vec2(-F.up.y, F.up.x)); F.at = vec2(u, v);
  int n = p1.y * 28 + p1.x, j = int(floor(u / B1.y + 0.5)); float b0 = cut8(n, j, B1.y, 7); if (u < b0) { j--; b0 = cut8(n, j, B1.y, 7); } float b1 = cut8(n, j + 1, B1.y, 7);
  int row = n * 64 + j + 32, i = int(floor(v / B1.x + 0.5)); float c0 = cut8(row, i, B1.x, 8); if (v < c0) { i--; c0 = cut8(row, i, B1.x, 8); } float c2 = cut8(row, i + 1, B1.x, 8);
  F.w = c2 - c0; F.l = b1 - b0; F.sideWay = v - c0 < c2 - v ? 1.0 : -1.0; F.side = min(v - c0, c2 - v); F.endWay = u - b0 < b1 - u ? 1.0 : -1.0; F.end = min(u - b0, b1 - u); F.i = i; F.j = j; F.n = n; F.seed = dice8(row, i, 9);
  F.kind = int(texelFetch(uKinds, ivec2(p1.x * 64 + clamp(i + 32, 0, 63), p1.y * 8 + clamp(j + 4, 0, 7)), 0).r * 255.0 + 0.5); return F;
}
// is there a hedge on that edge of it? (each edge has its own dice, the same from both sides: the border's the least of its two parishes' numbers would need both, so all borders have one)
float hedgeEnd8(Field8 F) { int j = F.endWay > 0.0 ? F.j : F.j + 1; return F.sort == 1 ? 0.0 : step(dice8(F.n, j, 21), 0.62); }
float hedgeSide8(Field8 F) { int i = F.sideWay > 0.0 ? F.i : F.i + 1; return F.sort == 1 ? 0.0 : step(dice8(F.n * 64 + F.j + 32, i, 22), 0.15); }
float hedgeBorder8(Field8 F) { return F.sort == 1 ? 0.35 : 1.0; }
`;

// ---- the cards. HOW 0: heads of the closed wood; 1: firs and great trees that stand over it; 2: hedges; 3: poplars, one by one (aTree)
const WIDE = [[1.0, 1.0, 1.02, 0.54], [0.54, 0.24, 1.0, 1.25]];      // (how wide each tree is for its height: its square in the picture is filled)
export const treeVert = HEAD => HEAD + FIELD_GLSL + /* glsl */`
varying vec3 vFrom, vLit, vAmb, vLeft, vAir, vSun, vTop; varying vec4 vPic; varying vec2 vUv; varying vec3 vTint; uniform sampler2D uWays8;
const float WIDE8[8] = float[8](${WIDE.flat().map(v => v.toFixed(2)).join(', ')});
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); vec2 at; float wide, high, sink = 0.0; vec3 own; int make1 = 0;
#if HOW == 3
  at = aTree.xy; high = aTree.w; bool lime8 = high > 100.0; if (lime8) high -= 100.0; own = fract(sin(vec3(dot(at, vec2(12.71, 31.17)), dot(at, vec2(26.95, 18.33)), dot(at, vec2(41.92, 37.19)))) * 4375.85); { vec2 d = at - uEye.xz; float far = length(d); if (far > uReachOut || dot(d, vec2(-viewMatrix[0][2], -viewMatrix[2][2])) < -30.0) return; high *= smoothstep(1.0, 0.86, far / uReachOut); } make1 = lime8 ? 2 : 5; sink = 0.03; float ground = aTree.z;
#else
  if (!stands(at, wide, own)) return; float pick1 = fract(own.x * 7.13 + own.y * 3.71), ground;
#if HOW == 2
  // (none on an airfield: a hedge across the apron)
  { vec2 e8 = at - vec2(${PARADE.x.toFixed(1)}, ${PARADE.z.toFixed(1)}), q8 = vec2(e8.x * 0.8660254 + e8.y * 0.5, e8.y * 0.8660254 - e8.x * 0.5); if (abs(q8.x) < 1575.0 && abs(q8.y) < 490.0 || abs(at.y - ${BASE.z.toFixed(1)}) < 70.0 && abs(at.x - ${BASE.x.toFixed(1)}) < 1530.0) return; }
  { Field8 F = field8(at); vec2 side = vec2(-F.up.y, F.up.x); float a = F.side + (1.0 - hedgeSide8(F)) * 1e3, b = F.end + (1.0 - hedgeEnd8(F)) * 1e3, c = F.border, m = min(a, min(b, c)); if (m > 0.62 * uCells.z) return;
    at -= m == a ? side * F.sideWay * a : m == b ? F.up * F.endWay * b : F.borderWay * c; at += (own.xy - 0.5) * 1.5; vec4 way8 = textureLod(uWays8, at / 40960.0 + 0.5 + 0.5 / 1024.0, 0.0); if (way8.a < 0.16 || way8.b > 0.55) return;      /* (ten metres of road or railway) */
    ground = landAt(at); bool tree = pick1 < 0.22; make1 = tree ? (pick1 < 0.06 ? 2 : pick1 < 0.11 ? 0 : pick1 < 0.15 ? 3 : pick1 < 0.185 ? 6 : 1) : 7; float k = smoothstep(1.0, 0.82, length(at - uEye.xz) / uReachOut); high = (tree ? mix(8.5, 15.0, own.z) : mix(3.4, 5.8, own.z)) * k; sink = tree ? 0.04 : 0.10; }
#else
  // (which tree: stands of beech, of maple, of birch, dark firs in families, as the painted roof has its colours)
  float n1 = textureLod(uNoise, at / 610.0 + 0.23, 0.0).g, n2 = textureLod(uNoise, at / 230.0 + 0.61, 0.0).r; ground = landAt(at);
#if HOW == 0
  float fir8 = 0.20 + 0.66 * smoothstep(0.52, 0.66, n1 + 0.20 * (n2 - 0.5)); make1 = pick1 < fir8 ? 4 : 0; if (make1 == 0) { float q = fract(own.z * 13.7 + 0.8 * (n2 - 0.5)); make1 = q < 0.36 ? 0 : q < 0.47 ? 1 : q < 0.76 ? 2 : q < 0.86 ? 6 : 3; } high = mix(13.0, 26.0, own.y * own.y) * (make1 == 4 ? 1.25 : 1.0) * smoothstep(1.0, 0.86, length(at - uEye.xz) / uReachOut); sink = 0.28 + 0.16 * own.x;
#else
  make1 = pick1 < 0.80 ? 4 : pick1 < 0.88 ? 2 : pick1 < 0.94 ? 0 : 3; high = mix(24.0, 36.0, own.y) * (make1 == 4 ? 1.0 : 0.84) * smoothstep(1.0, 0.90, length(at - uEye.xz) / uReachOut); sink = 0.34 + 0.10 * own.x;
#endif
#endif
#endif
  if (high < 0.4) return; vec3 foot = vec3(at.x - uEye.x, ground - cameraPosition.y, at.y - uEye.z), in1 = normalize(foot), right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), over = cross(right, in1); float down1 = smoothstep(0.46, 0.72, -in1.y + 0.10 * (own.z - 0.5)); vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), over, max(0.62 * smoothstep(0.10, 0.60, -in1.y), down1)));
  wide = high * mix(WIDE8[make1], make1 == 5 ? 0.24 : make1 == 4 ? 0.50 : make1 == 7 ? 1.2 : 0.95, down1); float tall = mix(high, wide, down1); vec3 mid1 = foot + vec3(0.0, high * mix(0.5 - sink, 0.72 - sink, down1), 0.0) - in1 * high * 0.10, from = mid1 + right * position.x * wide * 0.5 + up * position.y * tall * 0.5;
  vUv = position.xy; vPic = vec4(float(make1 % 4), down1, float(make1 / 4), own.y < 0.5 ? 1.0 : -1.0); vSun = vec3(dot(uSunDir, right), dot(uSunDir, up), dot(uSunDir, cross(right, up))); vTop = vec3(0.0, up.y, cross(right, up).y); vFrom = from;
  { float a = fract(own.z * 7.31), b = fract(own.x * 5.7); vTint = (a < 0.34 ? mix(vec3(0.66, 0.70, 0.72), vec3(0.80, 0.78, 0.74), a * 2.9) : a < 0.60 ? vec3(0.70, 0.98, 0.80) : mix(vec3(0.92, 0.90, 0.90), vec3(1.14, 1.04, 0.84), (a - 0.6) * 2.5)) * (0.72 + 0.50 * b); if (make1 == 4 || make1 == 5) vTint = vec3(0.80 + 0.4 * b);
#if HOW == 3
    if (make1 == 2) vTint = mix(vec3(1.62, 1.26, 0.62), vec3(1.30, 1.24, 0.66), fract(own.y * 9.7)) * (0.66 + 0.5 * b);
#endif
  } if (make1 == 1) vTint *= vec3(0.66, 0.68, 0.9); if (make1 == 6) vTint *= vec3(0.8, 0.8, 0.8); if (make1 == 7) vTint *= mix(vec3(0.72, 0.82, 0.62), vec3(1.05, 0.88, 0.74), fract(own.x * 11.3));
  vec3 w = cameraPosition + from; float dist = length(from); vec2 uv = at / (2.0 * uHalf) + 0.5 + 0.5 / uGrid.w; float open = textureLod(uOpen, uv + 0.5 / uGrid.w, 0.0).r, sun = clamp((textureLod(uShade, uv, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0); vec2 sea1 = seaOver(w, cloudSun(w.xz)); sun *= sea1.x; if (uBigAt.w > 0.0) sun *= bigShade(w, uSunDir).x;
  vec3 sunE = mix(uSunLow, uSunHigh, clamp(ground / 1400.0, 0.0, 1.0)) * uSunK; float late = uDayK.w; sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.55 * late); vLit = sunE * (sun * 0.3183); vAmb = (uAmbSky * 1.61 + vec3(0.8, 0.95, 1.15) * (uFill * 0.72)) * (uAmbK * mix(0.45, 1.0, open) * (1.0 + 1.5 * late)); vAmb = dayShade(vAmb, sunE, 0.75, open, sun) * 1.08;
  float haze = uHazeB * airShare(cameraPosition.y, ground); vLeft = airLeft(haze * dist, thinAir(dist, cameraPosition.y)); vAir = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); vAmb = seaLit(vAmb, sea1.y); vAir = seaLit(vAir, sea1.y);
#ifdef MISTY
  { float lies = textureLod(uOpen, uv + 0.5 / uGrid.w, 0.0).b, wisp = 0.55 * textureLod(uNoise, w.xz / 1300.0 + uTime * vec2(0.0011, 0.0004), 0.0).r + 0.45 * textureLod(uNoise, w.xz / 390.0 - uTime * vec2(0.0019, -0.0008), 1.0).g, clear8 = exp(-min(MISTHIGH / max(abs(from.y) / dist, 0.02), min(dist, 380.0)) * smoothstep(0.34, 0.80, lies * 0.62 + wisp * 0.72) * lies * uMistK * MISTY * mix(1.15, 0.45, position.y * 0.5 + 0.5)); vLeft *= clear8;
    float low8 = max(dot(from / dist, uSunDir), 0.0); vAir = mix(vAir, vAir * (0.92 + 0.42 * late) + sunE * (sun * (0.012 + 0.04 * low8 * low8 * low8)), 1.0 - clear8); }
#endif
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const treeFrag = VEILS => /* glsl */`
precision highp float; uniform sampler2D uCloudTex, uPics; uniform vec3 uSunDir; uniform vec2 uVeilRes; uniform float uCloudLow, uAmbK;${VEILS}
varying vec3 vFrom, vLit, vAmb, vLeft, vAir, vSun, vTop; varying vec4 vPic; varying vec2 vUv; varying vec3 vTint;
#if HOW < 2
#define HANG -0.50
#else
#define HANG -1.3
#endif
void main() {
  vec2 at1 = vec2((vPic.x + 0.5 + vUv.x * 0.494 * vPic.w) / 4.0, (vUv.y * 0.494 + 0.5 + floor(vPic.z + 0.5)) / 4.0); vec4 t = texture2D(uPics, at1, -0.4); if (vPic.y > 0.0) t = mix(t, texture2D(uPics, at1 + vec2(0.0, 0.5), -0.4), vPic.y); if (t.a < 0.42) discard;
  vec3 c = t.rgb * t.rgb; float l = dot(c, vec3(0.30, 0.60, 0.10)), hang = smoothstep(HANG, HANG + 0.95, vUv.y * vTop.y + 0.8 * vTop.z); hang *= hang; vec3 alb = mix(c, vec3(l), 0.10) * vTint * vec3(0.27, 0.31, 0.25);
  // (round, and every clump of leaves lit from its own top)
  vec3 n = normalize(vec3(vUv.x * vPic.w * vPic.w * 0.80, vUv.y * 0.55 + 0.35 * vTop.y, 0.70 + 0.35 * vTop.z)); float d1 = dot(n, vSun), into = max(-vSun.z, 0.0), sky1 = smoothstep(0.0, 0.42, l);
  vec3 col = alb * (vLit * (max(d1 * 0.86 + 0.14, 0.0) * 1.9 * (0.45 + 0.75 * sky1) * mix(0.14, 1.0, hang)) + vAmb * (0.62 + 0.62 * sky1) * mix(0.28, 1.0, hang) * 1.25) + alb * vec3(1.30, 1.15, 0.45) * vLit * (0.10 + 1.3 * into * into) * hang;
  col = mix(col, dot(col, vec3(0.30, 0.60, 0.10)) * vec3(0.62, 0.82, 1.10), 0.55 * smoothstep(6.5, 10.0, uAmbK)); col = mix(vAir, col, vLeft);
  if (uCloudSea.w > 0.5) col = throughSea(col, cameraPosition + vFrom, length(vFrom)); else if (cameraPosition.y > uCloudLow) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = col * cl.a + cl.rgb; }
  gl_FragColor = vec4(col, 1.0);
}`;
/** for scatter.js: a country's own cards, by the name of their kind. `defines`: more words for the shader */
export const LOOKS = Object.fromEntries([['wood8', 0], ['great8', 1], ['hedge8', 2]].map(([k, HOW]) => [k, { vert: treeVert, frag: treeFrag, defines: { HOW } }]));

// ---- the poplars: some ten thousand, on both sides of every country road, none in a village, on a railway, a bridge or in the yard. [x, z, foot (heightAt), how high], by squares of 1,280 m; what is near is sent when he comes into another square
export function* poplars(kit) {
  const { THREE, land } = kit, S = land.scatter, from = S?.kinds?.find(k => k.body.name === 'wood8')?.body.material; if (!from) return; const Q = 1280, tiles = new Map(), hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }; let n = 0;
  for (const r of ROADS) { if (!r.poplars) continue; const c = (r.x1 - r.x0) / r.long, s = (r.z1 - r.z0) / r.long; for (let d = 14; d < r.long - 10; d += 14) for (const side of [-1, 1]) { const x = r.x0 + c * d - s * side * 9.5, z = r.z0 + s * d + c * side * 9.5; if (hash(x, z) < 0.07) continue; if (VILLAGES.some(v => Math.hypot(v.x - x, v.z - z) < v.r * 0.92) || shore(x, z) > -14 || railD(x, z) < 20 || outOf(x, z) < 6050 || (x > OVERTIME.x0 && x < OVERTIME.x1 && z > OVERTIME.z0 && z < OVERTIME.z1)) continue;
      const k = Math.floor(z / Q) * 1000 + Math.floor(x / Q); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(x, z, kit.heightAt(x, z), 15 + 8 * hash(z, x)); if (++n % 60 === 0) yield; } }
  // in the capital: limes in yellow leaf along every avenue, and a ring of them round each square (over 100 in the last number: a lime, not a poplar)
  { const put = (x, z) => { const out = outOf(x, z); if (Math.abs(out - 2750) < 46 || Math.abs(out - 4200) < 46 || Math.abs(out - 3475) < 24 || shore(x, z) > -16 || railD(x, z) < 16 || hash(x, z) < 0.06) return; const k = Math.floor(z / Q) * 1000 + Math.floor(x / Q); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(x, z, kit.heightAt(x, z), 109 + 4 * hash(z, x)); };
    for (const s of SPOKES) { const c = Math.cos(s.a), q = Math.sin(s.a), L = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); for (let d = 12; d < L - 8; d += 15) for (const side of [-1, 1]) { put(s.x0 + c * d - q * side * 14.5, s.z0 + q * d + c * side * 14.5); if (++n % 60 === 0) yield; } }
    for (const { x, z, r } of SQUARES) for (let i = 0, m = Math.round(r / 4.4); i < m; i++) { const a = i / m * 6.28318; put(x + r * 0.80 * Math.cos(a), z + r * 0.80 * Math.sin(a)); } }
  const MOST = 2200, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTree', a); g.instanceCount = 0;
  const reach = { value: 2100 }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'small things', uniforms: { ...from.uniforms, uReachOut: reach }, vertexShader: from.vertexShader, fragmentShader: from.fragmentShader, defines: { ...from.defines, HOW: 3, LISTED: 1 }, blending: THREE.NoBlending, side: THREE.DoubleSide })); m.name = 'poplars'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 806; m.visible = false; land.group.add(m); kit.use(g); kit.use(m.material);
  let ax = 1e9, az = 1e9; kit.each(camera => { const x = camera.position.x - 32768, z = camera.position.z - 32768; if (Math.abs(x - ax) + Math.abs(z - az) > 300) { ax = x; az = z; let k = 0; const L = a.array; for (let j = Math.floor((z - 2300) / Q); j <= (z + 2300) / Q; j++) for (let i = Math.floor((x - 2300) / Q); i <= (x + 2300) / Q; i++) { const t = tiles.get(j * 1000 + i); if (t) for (let q = 0; q < t.length && k < MOST; q += 4) { const u = t[q] - x, v = t[q + 1] - z; if (u * u + v * v > 5.7e6) continue; L[k * 4] = t[q]; L[k * 4 + 1] = t[q + 1]; L[k * 4 + 2] = t[q + 2]; L[k * 4 + 3] = t[q + 3]; k++; } }
    g.instanceCount = k; a.clearUpdateRanges?.(); a.addUpdateRange?.(0, k * 4); a.needsUpdate = true; } m.visible = g.instanceCount > 0 && camera.position.y < 2600; });
}
