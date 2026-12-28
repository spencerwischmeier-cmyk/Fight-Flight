// Looks at the sky, the sea and the clouds without a browser: takes the shaders out of src/shaders.js, compiles them word
// for word into a small program (tools/skysoft.h knows the GLSL they use) and draws staged views, a few seconds each.
// No land, no aircraft, no bloom (tools/skyscene.mjs puts these clouds behind the land and the sprites of cloud and rain: `dump`, with `blend`, keeps the clouds' picture for it). Also counts texture reads a pixel, the fairest measure of a pass's cost there is here.
// usage: node tools/skysoft.mjs '<json array of views>' [another copy of shaders.js, to draw the same with]
//   a view: { out, sky, pos: [x, y, z], hdg, pitch (degrees), fov, w, h, frames (blended: 6; first: the number of the first, for another throw of the grain), q ('smooth', or a rung of the governor's ladder), t (seconds), still (0 to 1: how much the view holds still, World._still), blend (1: through the game's own blending pass, as after a cut and so many frames; move: [x, y, z] metres the camera goes, and spin: degrees it turns, each of those frames; keep: [3, 8, 15]: those frames too, as out-3.png and so on), inside (0 to 1: start in the nearest cloud at least so thick), rush (metres flown: the threads inside one), cloud (over the preset's), look (over the preset),
//     turn: { to, k (0 to 1), long (seconds: 40), way (degrees: where the player was heading when it began), start: [x, z] } one sky on its way to another (no rain drawn) }
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { World, QUALITY } from '../src/world.js';
import { gradeFor } from '../src/grade.js';
import { MOMENT } from '../src/moment.js';
import { AURORA_FRAG, MAP_W, MAP_H } from '../src/aurora.js';
import { SKIES, duskFrom } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
import { makeSkyChange } from '../src/sky-change.js';
import { gradeBetween } from '../src/sky-grade.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/soft');
fs.mkdirSync(dir, { recursive: true });
const S = await import(process.argv[3] ? path.resolve(process.argv[3]) : '../src/shaders.js');
const noiseSrc = fs.readFileSync(path.join(root, 'src/textures.js'), 'utf8').match(/NOISE3D_FRAG = \/\* glsl \*\/`([\s\S]*?)`;/)[1];

// ---- GLSL to C++: float literals, uniforms, in/out/inout
const names = {};
function convert(src, ns) {
  const reg = [];
  src = src.replace(/\/\/[^\n]*/g, '').replace(/;[ \t]*uniform /g, ';\nuniform ').replace(/^\s*precision[^\n]*$/gm, '').replace(/highp /g, '').replace(/layout\([^)]*\)\s*/g, '')
    .replace(/(?<![\w.])(\d+\.\d*(?:e[-+]?\d+)?|\.\d+|\d+e[-+]?\d+)(?![\w.])/g, '$1f')
    .replace(/^\s*(?:in|out)\s+(vec\d|float)\s+(\w+(?:\s*,\s*\w+)*)\s*;/gm, 'static $1 $2;')
    .replace(/\binout\s+(\w+)\s+/g, '$1 &').replace(/^\s*uniform\s+(\w+)\s+([^;]+);/gm, (_, t, list) => { for (const n of list.split(',')) reg.push([t, n.trim()]); return `static ${t} ${list};`; });
  names[ns] = reg;
  return `namespace ${ns} {\nstatic vec4 gl_FragCoord;\n${src}\nstatic void set(const std::string &n, const float *v, Tex *t) {\n${reg.map(([t, n]) => t.startsWith('sampler') ? `if (n == "${n}") ${n} = t;` : t === 'float' ? `if (n == "${n}") ${n} = v[0];` : t === 'int' ? `if (n == "${n}") ${n} = (int)v[0];` : `if (n == "${n}") for (int i = 0; i < ${t.slice(3)}; i++) ${n}[i] = v[i];`).join('\n')}\n}\n}\n#undef saturate\n#undef STEPS\n#undef LIGHT_STEPS\n#undef LIGHT_HOLD\n#undef STEP_K\n#undef STEP_MIN\n#undef STEP_MAX\n`;
}
const defs = '#define STEPS int(uMarch.w)\n#define LIGHT_STEPS int(uLightN.x)\n#define LIGHT_HOLD uLightN.y\n#define STEP_K uMarch.x\n#define STEP_MIN uMarch.y\n#define STEP_MAX uMarch.z\n';
const main = `
static std::map<std::string, Tex *> TX;
static Tex *load(const char *f) { std::string k = f; if (TX.count(k)) return TX[k]; FILE *p = fopen(f, "rb"); int hd[5]; fread(hd, 4, 5, p); Tex *t = new Tex; t->w = hd[0]; t->h = hd[1]; t->d = hd[2]; t->clampEdge = hd[4] == 1; size_t n = (size_t)t->w * t->h * t->d; std::vector<vec4> m(n);
  if (hd[3] == 0) { std::vector<unsigned char> b(n * 4); fread(b.data(), 1, n * 4, p); for (size_t i = 0; i < n; i++) m[i] = V4(b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]) / 255.f; }
  else { std::vector<float> b(n * 4); fread(b.data(), 4, n * 4, p); for (size_t i = 0; i < n; i++) m[i] = V4(b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]); }
  fclose(p); t->mip.push_back(m); if (hd[4] == 2) mips(t); return TX[k] = t; }
static void noise(int size, int kind, const char *f) { FILE *p = fopen(f, "wb"); int hd[5] = { size, size, size, 0, 2 }; fwrite(hd, 4, 5, p); noise3::uKind = kind; for (int z = 0; z < size; z++) for (int y = 0; y < size; y++) for (int x = 0; x < size; x++) { noise3::uZ = (z + .5f) / size; noise3::vUv = V2((x + .5f) / size, (y + .5f) / size); noise3::main(); vec4 o = noise3::o; unsigned char b[4]; for (int i = 0; i < 4; i++) b[i] = (unsigned char)(gclamp(o[i], 0.f, 1.f) * 255.f + .5f); fwrite(b, 1, 4, p); } fclose(p); }
static float halton(int i, int b) { float k = 1, r = 0; for (; i; i /= b) { k /= b; r += k * (i % b); } return r; }
int main(int argc, char **argv) {
  if (!strcmp(argv[1], "noise")) { noise(128, 0, argv[2]); noise(32, 1, argv[3]); return 0; }
  FILE *p = fopen(argv[1], "r"); char ns[32], n[64], ty[8], str[512]; int w = 0, h = 0; float cs = 3, rs1 = 0, even1 = -1, fresh1 = -1; bool keep[999] = {}; int frames = 6, first = 0; float still = 0; bool blend = false; vec3 move = V3(0); float spin = 0; std::string out, dump; float expo = .5f, shafts = 0;
  while (fscanf(p, "%31s %63s %7s", ns, n, ty) == 3) {
    float v[4] = { 0, 0, 0, 0 }; Tex *t = nullptr; std::string N = n;
    if (ty[0] == 't') { fscanf(p, "%511s", str); t = load(str); } else if (ty[0] == 's') fscanf(p, "%511s", str); else { int k = ty[0] - '0'; for (int i = 0; i < k; i++) fscanf(p, "%f", v + i); }
    if (!strcmp(ns, "cloud")) cloud::set(N, v, t); else if (!strcmp(ns, "back")) back::set(N, v, t); else if (!strcmp(ns, "fin")) fin::set(N, v, t); else if (!strcmp(ns, "north")) north::set(N, v, t);
    else { if (N == "w") w = v[0]; if (N == "h") h = v[0]; if (N == "scale") cs = v[0]; if (N == "rays") rs1 = v[0]; if (N == "crisp") back::set("uCrisp", v, nullptr); if (N == "even") even1 = v[0]; if (N == "fresh") fresh1 = v[0]; if (N == "frames") frames = v[0]; if (N == "first") first = v[0]; if (N == "still") still = v[0]; if (N == "blend") blend = v[0] > 0; if (N == "move") move = V3(v[0], v[1], v[2]); if (N == "keep") keep[(int)v[0]] = true; if (N == "spin") spin = v[0] * .01745329f; if (N == "dump") dump = str; if (N == "expo") expo = v[0]; if (N == "shafts") shafts = v[0]; if (N == "out") out = str; }
  }
  int cw = w / cs, ch = h / cs; const bool up = rs1 > 0 && rs1 != cs; const int rw = up ? (int)(w / rs1 + .5f) : cw, rh = up ? (int)(h / rs1 + .5f) : ch; Tex ct; ct.w = cw; ct.h = ch; ct.clampEdge = true; ct.mip.push_back(std::vector<vec4>((size_t)cw * ch, V4(0)));
  auto shoot = [&](std::vector<unsigned char> &img) { back::uClouds = &ct; img.resize((size_t)w * h * 3);
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { back::gl_FragCoord = V4(x + .5f, y + .5f, 0, 1); back::vUv = V2((x + .5f) / w, (y + .5f) / h); ${/in vec3 vRay/.test(S.BACKGROUND_FRAG) ? 'back::vRay = back::uCamFwd + (back::vUv.x * 2.f - 1.f) * back::uCamRight + (back::vUv.y * 2.f - 1.f) * back::uCamUp;' : ''} back::main(); vec3 c = back::fragColor.rgb; vec2 q = (back::vUv - .5f) * V2((float)w / h, 1.f) / ((float)w / h); c *= gmix(1.f, .62f, gsmoothstep(.25f, .78f, length(q))); c = fin::toDisplay(fin::tonemap(c * expo)); for (int i = 0; i < 3; i++) img[((size_t)(h - 1 - y) * w + x) * 3 + i] = (unsigned char)(gclamp(c[i], 0.f, 1.f) * 255.f + .5f); } };
  auto put = [&](const std::string &name, std::vector<unsigned char> &img) { FILE *o = fopen(name.c_str(), "wb"); fprintf(o, "P6 %d %d 255\\n", w, h); fwrite(img.data(), 1, img.size(), o); fclose(o); };
  auto t0 = std::clock(); READS = 0;
  if (!blend) for (int f = 0; f < frames; f++) { cloud::uFrame = f + first; if (still > 0) cloud::uShake = V3((halton((f + first) % 16 + 1, 2) - .5f) / cw, (halton((f + first) % 16 + 1, 3) - .5f) / ch, .9f) * still; for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) { cloud::gl_FragCoord = V4(x + .5f, y + .5f, 0, 1); cloud::vUv = V2((x + .5f) / cw, (y + .5f) / ch); cloud::main(); ct.mip[0][(size_t)y * cw + x] += cloud::fragColor / (float)frames; } }
  // (blend: the game's own blending pass instead of a plain average, a view that does not move; the first frame is a cut)
  if (blend) { Tex cur = ct, far = ct, old = ct; if (up) { cur.w = far.w = rw; cur.h = far.h = rh; cur.mip[0].assign((size_t)rw * rh, V4(0)); far.mip[0] = cur.mip[0]; } acc::uCurr = &cur; acc::uDist = &far; acc::uHist = &old; acc::uTexel = V2(1.f / cw, 1.f / ch); acc::uCamPos = acc::uPrevPos = cloud::uCamPos; acc::uCamRight = acc::uPrevRight = cloud::uCamRight; acc::uCamUp = acc::uPrevUp = cloud::uCamUp; acc::uCamFwd = acc::uPrevFwd = cloud::uCamFwd; acc::uEven = .5f - .25f * still;
    const vec3 home = cloud::uCamPos, R0 = cloud::uCamRight, U0 = cloud::uCamUp, F0 = cloud::uCamFwd; auto turned = [](vec3 a, float k) { return V3(a.x * cosf(k) - a.z * sinf(k), a.y, a.x * sinf(k) + a.z * cosf(k)); };
    ${S.CLOUDS_FRAG.includes('uShaft') ? 'cloud::uLast = &old;' : ''} 
    for (int f = 0; f < frames; f++) { ${S.CLOUDS_FRAG.includes('uShaft') ? 'cloud::uShaft = f ? shafts : 0; ' : ''}cloud::uFrame = f + first; if (f) cloud::uRush += length(move); ${/\buIn\b/.test(S.CLOUDS_FRAG) ? '{ const vec3 c = home + move * (float)(f - frames + 1); const float in = fminf(1.f, 3.f * cloud::cloudDensity(c, cloud::weatherAt(cloud::leant(c)), 0.f, false)); cloud::uIn = f ? cloud::uIn + (in - cloud::uIn) * (1.f - expf(-length(move) / 45.f - .02f)) : in; }' : ''} acc::uPrevPos = cloud::uCamPos; cloud::uCamPos = acc::uCamPos = home + move * (float)(f - frames + 1);
      const float turnBy = spin * (f - frames + 1); acc::uPrevRight = cloud::uCamRight; acc::uPrevUp = cloud::uCamUp; acc::uPrevFwd = cloud::uCamFwd; cloud::uCamRight = acc::uCamRight = turned(R0, turnBy); cloud::uCamUp = acc::uCamUp = turned(U0, turnBy); cloud::uCamFwd = acc::uCamFwd = turned(F0, turnBy); if (still > 0) cloud::uShake = V3((halton((f + first) % 16 + 1, 2) - .5f) / cw, (halton((f + first) % 16 + 1, 3) - .5f) / ch, .9f) * still;
      if (up) { cloud::uShake = V3((halton((f + first) % 16 + 1, 2) - .5f) / rw, (halton((f + first) % 16 + 1, 3) - .5f) / rh, .9f * still); acc::uRays = V4(1.f / rw, 1.f / rh, cloud::uShake.x, cloud::uShake.y); }
      for (int y = 0; y < rh; y++) for (int x = 0; x < rw; x++) { size_t i = (size_t)y * rw + x; cloud::gl_FragCoord = V4(x + .5f, y + .5f, 0, 1); cloud::vUv = V2((x + .5f) / rw, (y + .5f) / rh); cloud::main(); cur.mip[0][i] = cloud::fragColor; far.mip[0][i] = cloud::fragDist; }
      acc::uReset = f == 0; acc::uEven = fmaxf(.5f - .25f * still, 1.f / (f + 1)); acc::uFresh = fmaxf(1.f / (f + 1), .08f - .025f * still); if (up && even1 >= 0) acc::uEven = fmaxf(even1, 1.f / (f + 1)); if (up && fresh1 >= 0) acc::uFresh = fmaxf(1.f / (f + 1), fresh1);
      for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) { acc::vUv = V2((x + .5f) / cw, (y + .5f) / ch); acc::main(); ct.mip[0][(size_t)y * cw + x] = acc::fragColor; } old.mip[0] = ct.mip[0];
      if (!dump.empty() && f == frames - 1) { FILE *o = fopen(dump.c_str(), "wb"); int hd[2] = { cw, ch }; fwrite(hd, 4, 2, o); fwrite(ct.mip[0].data(), 16, (size_t)cw * ch, o); fwrite(far.mip[0].data(), 16, (size_t)cw * ch, o); fclose(o); }
      if (keep[f + 1]) { long r = READS; back::uCamPos = cloud::uCamPos; back::uCamRight = cloud::uCamRight; back::uCamUp = cloud::uCamUp; back::uCamFwd = cloud::uCamFwd; std::vector<unsigned char> img; shoot(img); put(out + "." + std::to_string(f + 1) + ".ppm", img); READS = r; } } }
  auto t1 = std::clock(); double rc = (double)READS / ((double)cw * ch * frames), px = (double)cw * ch * frames, rm = cloud::uWeather->n / px, rs = cloud::uShape->n / px, rd = cloud::uDetail->n / px; READS = 0;
  // (what the blending pass does to a pixel's grain once a few dozen frames are in it, near enough: a light 3 x 3 blur)
  if (!blend) { auto m = ct.mip[0]; for (int y = 1; y < ch - 1; y++) for (int x = 1; x < cw - 1; x++) { vec4 s = V4(0); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s += m[(size_t)(y + j) * cw + x + i] * (float)((2 - abs((float)i)) * (2 - abs((float)j))); ct.mip[0][(size_t)y * cw + x] = m[(size_t)y * cw + x] * (.5f + .25f * still) + s / 16.f * (.5f - .25f * still); } }
  Tex nt; if (back::uNorthK > 0.f) {
    nt.w = ${MAP_W}; nt.h = ${MAP_H}; nt.mip.push_back(std::vector<vec4>((size_t)nt.w * nt.h, V4(0))); auto t0 = std::clock(); READS = 0;
    for (int y = 0; y < nt.h; y++) for (int x = 0; x < nt.w; x++) { north::vUv = V2((x + .5f) / nt.w, (y + .5f) / nt.h); north::main(); nt.mip[0][(size_t)y * nt.w + x] = north::fragColor; }
    printf("  northern lights: %.1f reads a point of their picture, %.0f ns\\n", (double)READS / (nt.w * nt.h), (double)(std::clock() - t0) / CLOCKS_PER_SEC * 1e9 / (nt.w * nt.h)); READS = 0; mips(&nt); back::uNorth = &nt; }
  back::uCamPos = cloud::uCamPos; back::uCamRight = cloud::uCamRight; back::uCamUp = cloud::uCamUp; back::uCamFwd = cloud::uCamFwd; std::vector<unsigned char> img; shoot(img);
  auto t2 = std::clock(); put(out, img);
  printf("%s: clouds %.1f reads a cloud pixel (map %.1f, shape %.1f, detail %.1f), %.0f ns; sky and sea %.1f reads a pixel (and %.1f more looks along slanting patches), %.0f ns\\n", out.c_str(), rc, rm, rs, rd, ((double)(t1 - t0) / CLOCKS_PER_SEC) * 1e9 / ((double)cw * ch * frames), (double)READS / ((double)w * h), (double)(TAPS - SLANT) / ((double)w * h), ((double)(t2 - t1) / CLOCKS_PER_SEC) * 1e9 / ((double)w * h));
}
`;
const code = '#include "' + path.join(root, 'tools/skysoft.h') + '"\n' + convert(noiseSrc, 'noise3') + defs + convert('uniform vec4 uMarch; \nuniform vec2 uLightN;\n' + S.CLOUDS_FRAG, 'cloud') + convert(S.CLOUD_ACCUM_FRAG.replace(/#define (HIT_[KWDA]) ([\d.]+)/g, 'static const float $1 = getenv("$1") ? (float)atof(getenv("$1")) : $2;'), 'acc') + convert(S.BACKGROUND_FRAG, 'back') + convert(AURORA_FRAG, 'north') + convert(S.FINAL_FRAG.replace(/(?:vec4 squash\(|vec3 glare\(|void main\(\))[\s\S]*$/, ''), 'fin') + main;
const id = crypto.createHash('md5').update(code + fs.readFileSync(path.join(root, 'tools/skysoft.h'))).digest('hex').slice(0, 10), exe = path.join(dir, 'soft-' + id);
if (!fs.existsSync(exe)) {
  fs.writeFileSync(exe + '.cc', code);
  const r = spawnSync('clang++', ['-std=c++17', '-O3', '-march=native', '-ffast-math', '-w', '-o', exe, exe + '.cc'], { encoding: 'utf8' });
  if (r.status) { console.log(r.stderr.split('\n').filter(l => /error/.test(l)).slice(0, 20).join('\n')); process.exit(1); }
}
const f3 = path.join(dir, 'shape.bin'), f1 = path.join(dir, 'detail.bin');
if (!fs.existsSync(f1)) spawnSync(exe, ['noise', f3, f1]);

// ---- the game's own world, with a stand-in for the graphics chip: it sets every number the shaders read
const nothing = new Proxy({}, { get: (_, k) => k === 'readRenderTargetPixels' ? () => {} : () => null });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 });
const world = new World(nothing, atmo, {}), dusk = { cov: world.weather.cov, top: world.weather.top, N: world.weather.N, data: world.weather.texture.image.data };
world.shapeData = new Uint8Array(fs.readFileSync(f3).buffer.slice(20)); world.shapeN = 128;
const presets = { dusk: duskFrom(atmo), ...SKIES }; atmo.keep('dusk');
const texFile = new Map();
const save = (name, w, h, data, kind, edge) => { const f = path.join(dir, name + '.bin'); fs.writeFileSync(f, Buffer.concat([Buffer.from(new Int32Array([w, h, 1, kind, edge]).buffer), Buffer.from(data.buffer, data.byteOffset, data.byteLength)])); return f; };
const cam = new THREE.PerspectiveCamera(), wrapU = (ns, u, names2) => names2.map(([t, n]) => {
  const v = u[n]?.value; if (v == null || n === 'uClouds' || n === 'uNorth' || n === 'uLast') return '';
  if (t.startsWith('sampler')) {      // (one it does not know, such as another part's small map: as it is if it is four bytes or floats a point, else blank)
    if (!texFile.has(n)) { const i = v.image, whole = i?.data?.length === i?.width * i?.height * 4; texFile.set(n, whole ? save(n, i.width, i.height, i.data, i.data instanceof Uint8Array ? 0 : 1, 2) : i?.data?.length === i?.width * i?.height ? save(n, i.width, i.height, Uint8Array.from({ length: i.data.length * 4 }, (_, k) => i.data[k >> 2]), 0, 2) : save(n, 1, 1, new Uint8Array(4), 0, 2)); }
    return `${ns} ${n} t ${texFile.get(n)}`;
  }
  const a = typeof v === 'number' ? [v] : v.toArray(); return `${ns} ${n} ${a.length} ${a.join(' ')}`;
}).join('\n');
// (the sky's grade, as src/post.js hands it to the last pass)
const gradeU = sky => { const g = gradeFor(sky), v = value => ({ value }); return { uCurve: v(new THREE.Vector4(g.black, g.power, g.s[0], g.s[1])), uShade: v(new THREE.Vector3(...g.shade)), uLight: v(new THREE.Vector3(...g.light)), uSat: v(g.sat), uDull: v(new THREE.Vector2(g.dull, g.foot)) }; };
const views = JSON.parse(process.argv[2] ?? '[]');
texFile.set('uShape', f3); texFile.set('uDetail', f1);
{ const wv = world.bgPass.u.uWave.value.image, nz = world.noise.image; texFile.set('uWave', save('wave', wv.width, wv.height, wv.data, wv.data instanceof Uint8Array ? 0 : 1, 2)); texFile.set('uNoise', save('noise', nz.width, nz.height, nz.data, 0, 2)); }
texFile.set('uStand', save('stand', 1, 1, new Uint8Array(4), 0, 0));      // (no land in these pictures: nothing stands in the sea)
{ const { putFoam, FOAM } = await import('../src/foam.js'), p = spawnSync('python3', ['-c', 'import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("L").tobytes())', path.join(root, 'art/foam-2.webp')], { maxBuffer: 1 << 23 }); if (p.stdout?.length === 1 << 20) putFoam(p.stdout); const f = FOAM.value.image; texFile.set('uFoam', save('foam', f.width, f.height, f.data, 0, 2)); }
{ const g = world.cloudPass.u.uGrain?.value.image; if (g) texFile.set('uGrain', save('grain', g.width, g.height, Uint8Array.from({ length: g.data.length * 4 }, (_, i) => g.data[i >> 2]), 0, 2)); }
for (const v of views) {
  const name = v.sky ?? 'noon', p = { ...presets[name], ...v.look, cloud: { ...presets[name].cloud, ...v.cloud } };
  atmo.use(v.look ? name + JSON.stringify(v.look) : name, p); world.applyAtmosphere(p);
  world.setClouds(makeSkyClouds(p.cloud, dusk, { data: world.noise.image.data, N: world.noise.image.width }), p.cloud);
  let grade = gradeFor(name);
  if (v.turn) {
    const T = v.turn, noise = { data: world.noise.image.data, N: world.noise.image.width }, w = (T.way ?? v.hdg ?? 0) * Math.PI / 180, at = T.start ?? [(v.pos ?? [25600])[0], (v.pos ?? [0, 0, 38400])[2]];
    const C = makeSkyChange({ atmo, world, skies: presets, now: () => name, prepareSky: n => atmo.prepare(n, presets[n]), clouds: n => makeSkyClouds(presets[n].cloud, dusk, noise), setSky: () => {}, light: () => {} });
    C.start(T.to, T.long ?? 40, { x: at[0], z: at[1], fx: Math.sin(w), fz: -Math.cos(w) });
    for (let t = 0; C.k < T.k;) C.step(t += 0.1);
    grade = gradeBetween({ from: name, to: T.to, k: C.light });
    if (world.meet) { world.meet.map.rows(512, 0, 0); console.log(`${name} to ${T.to}, ${T.k}: the line is ${Math.round(world.meet.front.line)} m along`); }
  }
  const lut = atmo.lutData; texFile.set('uSkyLut', save('lut-' + process.pid, 128, 64, lut, 1, 1)); 
  const bytes = world.weather.texture.image.data, fine = process.env.FINE ? new Float32Array(bytes.length) : null;
  if (fine) for (let i = 0; i < 512 * 512; i++) { fine[i * 4] = world.weather.cov[i]; fine[i * 4 + 1] = world.weather.top[i]; fine[i * 4 + 2] = bytes[i * 4 + 2] / 255; fine[i * 4 + 3] = bytes[i * 4 + 3] / 255; }
  texFile.set('uWeather', save('map-' + process.pid, 512, 512, fine ?? bytes, fine ? 1 : 0, 0));
  const w = v.w ?? 844, h = v.h ?? 390, D = Math.PI / 180;
  cam.fov = v.fov ?? 55; cam.aspect = w / h; cam.position.set(...(v.pos ?? [25600, 3000, 38400])); if (v.inside) {                                         // into the nearest cloud that is thick there
    const c = cam.position; let r = 0, a = 0;
    while (r < 30000 && world.cloudAt(c.x, c.y, c.z) < v.inside) { r += 20; a += 0.4; c.x = v.pos[0] + Math.cos(a) * r; c.z = v.pos[2] + Math.sin(a) * r; }
  }
  cam.rotation.set((v.pitch ?? 0) * D, -(v.hdg ?? 0) * D, 0, 'YXZ'); cam.updateProjectionMatrix();
  world.cloudPass.u.uRush.value = v.rush ?? 0;      // (metres flown, for the threads inside a cloud)
  world.height = h; world.width = 0; world.old = null; world.cloudsOn = false; world.accum = [{}, {}]; world.backdrop = { parent: 1 };
  if (v.q) world.setCost(typeof v.q === 'string' ? QUALITY[v.q] : v.q);
  for (const k in v.moment ?? {}) { MOMENT[k].value.fromArray(v.moment[k]); if (v.near && /uMo[AB]$/.test(k)) for (const c of 'xyz') MOMENT[k].value[c] += cam.position[c]; }      // (`moment`: fires and lightning, src/moment.js: { uMoA: [x, y, z, size], uMoAc: [r, g, b], ... }; `near: 1` counts the places from the camera)
  world.still = v.still ?? 0; world.reset = true; world.aurora.built = true; world.aurora.pass.render = () => {};
  world.setAir?.(v.air ?? grade.air ?? world.air);
  world.render(cam, v.t ?? 10, 0);
  const out = path.resolve(v.out ?? 'shots/soft/view.png'), ppm = out.replace(/\.\w+$/, '.ppm'), job = path.join(dir, 'job-' + process.pid);
  if (world.bgPass.u.uGrid) { const c = v.scale ?? (v.q ? world.q.cloudScale : 3), cw = Math.trunc(w / c), ch = Math.trunc(h / c); world.bgPass.u.uGrid.value.set(cw, ch, 1 / cw, 1 / ch); }      // (the world's own small pictures are not made here: it cannot know their size)
  fs.writeFileSync(job, [`run w 1 ${w}`, `run h 1 ${h}`, `run scale 1 ${v.scale ?? (v.q ? world.q.cloudScale : 3)}`, `run rays 1 ${v.rays ?? 0}`,  `run even 1 ${v.even ?? -1}`, `run fresh 1 ${v.fresh ?? -1}`, `run frames 1 ${v.frames ?? 6}`, `run first 1 ${v.first ?? 0}`, `run still 1 ${v.still ?? 0}`, `run blend 1 ${v.blend ? 1 : 0}`, `run shafts 1 ${world.shafts ?? 0}`, `run move 3 ${(v.move ?? [0, 0, 0]).join(' ')}`, `run spin 1 ${v.spin ?? 0}`, ...(v.keep ?? []).map(k => `run keep 1 ${k}`), ...(v.dump ? [`run dump s ${path.resolve(v.dump)}`] : []), `run out s ${ppm}`, wrapU('cloud', world.cloudPass.u, names.cloud), wrapU('back', world.bgPass.u, names.back), `run crisp 1 ${v.crisp ?? 0}`, wrapU('north', world.aurora.pass.u, names.north),
    `run expo 1 ${grade.exposure * (1 - (grade.facing ?? 0) * (p.disc > 100 ? THREE.MathUtils.smoothstep(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).dot(atmo.sunDir), 0.45, 0.95) : 0))}`, `fin uCurve 4 ${grade.black} ${grade.power} ${grade.s.join(' ')}`, `fin uSat 1 ${grade.sat}`, `fin uDull 2 ${grade.dull} ${grade.foot}`, `fin uShade 3 ${grade.shade.join(' ')}`, `fin uLight 3 ${grade.light.join(' ')}`].join('\n') + '\n');
  const r = spawnSync(exe, [job], { encoding: 'utf8' }); process.stdout.write(r.stdout + r.stderr); if (r.status || r.signal) console.log('stopped', r.status, r.signal);
  const png = (from, to) => spawnSync('python3', ['-c', 'import sys;from PIL import Image;import os;Image.open(sys.argv[1]).save(sys.argv[2]);os.remove(sys.argv[1])', from, to]);
  png(ppm, out); for (const k of v.keep ?? []) if (fs.existsSync(`${ppm}.${k}.ppm`)) png(`${ppm}.${k}.ppm`, out.replace(/\.\w+$/, `-${k}$&`));
}
for (const f of ['job-' + process.pid, 'lut-' + process.pid + '.bin', 'map-' + process.pid + '.bin']) fs.rmSync(path.join(dir, f), { force: true });
