// The tone curve and the grade, looked up instead of worked out. They are some 260 sums a point of the final picture (logarithms, three rounds of powers, three
// matrices) and give the same answer for the same colour all over it: so every colour's answer is worked out once, in a little picture of 48 x 48 x 48 colours laid
// side by side, and again only when the grade changes (a new sky, the passing of time, coming down to the runway). A point then takes 40 sums and two looks at it, and
// what is done to the colours in src/shaders.js may be as rich as anybody likes: it costs a frame nothing.
//
// It is cut out of FINAL_FRAG's own words: everything from its tone curve down to the noise for its grain (FROM, TO) is what the table is made with, whatever
// stands there, with whatever uniforms it names. The line in main() must stay as it is: c = tonemap(<colour>); c = toDisplay(c); grains = grainOf(c); (round 23: the table's fourth number says how much grain a tone carries)
// Checked by tools/tonetabletest.node.mjs: colours of this world come out within a point or two of 255. If the words do not fit, the picture is made the old way.
import * as THREE from 'three';
import { Pass } from './textures.js';

const N = 48, FROM = 'vec3 agxContrast(', TO = 'float hash12(', CALL = /c = tonemap\(([^;]*)\);\s*c = toDisplay\(c\);\s*grains = grainOf\(c\);/;
// (the colours run along the table by their logarithms, from one part in 5,700 of white to eleven times it, as the curve takes them)
const LOW = 12.47393, WIDE = 16.5;

// { frag: the final shader with the table in it, bake: the one that makes the table, reads: the uniforms the table hangs on }, or null
export function cutTable(frag) {
  const a = frag.indexOf(FROM), b = frag.indexOf(TO);
  if (a < 0 || b < a || !CALL.test(frag)) return null;
  const words = frag.slice(a, b), n = N.toFixed(1), last = (N - 1).toFixed(1);
  const look = `uniform sampler2D uTable;
vec4 tabled(vec3 c) {
  vec3 x = min(log2(max(c, ${(2 ** -LOW).toExponential(7)})) * ${((N - 1) / WIDE).toFixed(7)} + ${(LOW * (N - 1) / WIDE).toFixed(6)}, ${last});
  float z = min(floor(x.b), ${(N - 2).toFixed(1)}); vec2 at = (vec2(z * ${n} + x.r, x.g) + 0.5) * vec2(${(1 / (N * N)).toFixed(10)}, ${(1 / N).toFixed(8)});
  return mix(textureLod(uTable, at, 0.0), textureLod(uTable, at + vec2(${(1 / N).toFixed(8)}, 0.0), 0.0), x.b - z);
}
`;
  const bake = `${frag.slice(0, a).replace(/^\s*in\s+[^;]*;/gm, '')}${words}
void main() {
  vec2 p = floor(gl_FragCoord.xy); vec3 x = vec3(mod(p.x, ${n}), p.y, floor(p.x / ${n})) / ${last};
  vec3 c = toDisplay(tonemap(exp2(x * ${WIDE.toFixed(1)} - ${LOW}))); fragColor = vec4(c, grainOf(c));
}
`;
  return { frag: frag.slice(0, a) + look + frag.slice(b).replace(CALL, '{ vec4 t = tabled($1); c = t.rgb; grains = t.a; }'), bake, reads: [...new Set(words.match(/\bu[A-Z]\w*/g) ?? [])] };
}

export class ToneTable {
  // `u`: the final pass's own uniforms (the table reads the same ones), into which uTable is put
  constructor(cut, u) {
    this.rt = new THREE.WebGLRenderTarget(N * N, N, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false });
    const t = this.rt.texture; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    this.pass = new Pass(cut.bake, Object.fromEntries(cut.reads.filter(k => u[k]).map(k => [k, u[k]])));
    this.reads = cut.reads.map(k => u[k]).filter(Boolean); this.was = new Float64Array(64).fill(NaN); this.made = 0;
    u.uTable = { value: t };
  }
  // before the final pass: made again if anything it hangs on has changed (true if it was)
  fresh(renderer) {
    let i = 0, same = true; const see = x => { if (this.was[i] !== x) { this.was[i] = x; same = false; } i++; };
    for (const { value: v } of this.reads) if (typeof v === 'number') see(v); else { see(v.x); see(v.y); if (v.z !== undefined) see(v.z); if (v.w !== undefined) see(v.w); }
    if (same) return false;
    this.pass.render(renderer, this.rt); this.made++;
    return true;
  }
}
