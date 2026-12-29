// The weather over the hologram table, small and thick and standing in its own place (round 41): the great storm with its eye, the wall of sand, the smoke and flames of a fire, cells of rain with their veils.
// Each is one body in one drawing: many round heads heaped on one another, the outside of the heap laid down once as a net (`heap`), lit from the table's own side, light going on inside it, one skin of it for the eye and
// not five sheets one through another. What stands in it shines through (it writes no depth), so its triangles are drawn from the far side to the near one: four orders of them lie ready, `turnTo` takes the right one.
import * as THREE from 'three';
import { GLOW } from './briefing-ground.js';
import { LIGHT } from './briefing-skin.js';
const { sin, cos, min, max, sqrt, hypot, PI } = Math, dice = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// how each of them looks: dark side, lit side, how thick, how the light in it is coloured, how often it comes (0: never), how fast it turns
const LOOKS = {
  storm: { low: [0.006, 0.034, 0.052], high: [0.30, 0.68, 0.82], thick: 0.92, spark: [1.5, 2.2, 2.7], often: 0.46, turn: -0.055, fine: 1.0 },
  rain: { low: [0.018, 0.060, 0.078], high: [0.20, 0.34, 0.40], thick: 0.55, spark: [1.3, 1.9, 2.3], often: 0.10, turn: 0, fine: 1.5 },
  snow: { low: [0.060, 0.150, 0.185], high: [0.62, 0.82, 0.90], thick: 0.80, spark: [0, 0, 0], often: 0, turn: 0, fine: 1.5 },
  fog: { low: [0.075, 0.190, 0.230], high: [0.40, 0.64, 0.72], thick: 0.62, spark: [0, 0, 0], often: 0, turn: 0, fine: 1.1 },
  sand: { low: [0.105, 0.046, 0.024], high: [1.02, 0.63, 0.30], thick: 0.90, spark: [2.4, 1.7, 0.9], often: 0.34, turn: 0, fine: 1.3 },
  fire: { low: [0.040, 0.043, 0.048], high: [0.50, 0.485, 0.47], thick: 0.95, spark: [2.6, 0.80, 0.16], often: 1, turn: 0, fine: 1.9 },
};
const SPIRAL = 3.9;          // (how far round the storm's arms wind from its middle to its rim)
const VERT = 'attribute vec4 how;uniform float uT,uTurn,uOften;varying vec3 vW,vN,vP;varying vec2 vQ;varying vec4 vK;varying vec4 vF;float h1(float n){return fract(sin(n*12.9898)*43758.547);}void main(){float a=uT*uTurn,c=cos(a),s=sin(a);mat2 R=mat2(c,s,-s,c);vec3 p=position;vQ=p.xz;vK=how;p.y*=1.+.05*sin(uT*.45+p.x*31.)*sin(uT*.31+p.z*27.);p.xz=R*p.xz;vP=p;vN=vec3(normal.x,normal.y,normal.z);vN.xz=R*vN.xz;vN=mat3(modelMatrix)*vN;'
  // (the flash within: where, and how bright just now)
  + 'float t=uT*1.35,k=floor(t),f=fract(t);vF=vec4((h1(k)-.5)*1.1,.35+.4*h1(k+7.),(h1(k+3.)-.5)*1.1,step(1.-uOften,h1(k+11.))*exp(-f*4.5)*(.62+.38*sin(uT*83.)));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const FRAG = `precision highp float;varying vec3 vW,vN,vP;varying vec2 vQ;varying vec4 vK;varying vec4 vF;uniform sampler2D uGrit;uniform float uT,uOn,uDim,uThick,uFine,uSize,uHigh_,uFire,uRim_,uWind,uRough,uSoft;uniform vec3 uLow,uHigh,uSpark;uniform vec2 uNear,uEdge;
void main(){float on=uOn*uDim,near=smoothstep(uNear.x,uNear.y,distance(cameraPosition,vW));
  if(vK.y>5.5){float a=abs(vK.x-.5)*2.,x=fract(uT*.075)*1.35-vK.z+.02*(1.-a*a),g=texture2D(uGrit,vec2(vK.w*.7-uT*.10,vK.x*.6)).a,g2=texture2D(uGrit,vec2(vK.w*2.1-uT*.21,vK.x*1.1+.4)).a;if(x<0.)discard;float hd=exp(-x*30.),q=smoothstep(1.,.55,a)*smoothstep(0.,.006,x)*(hd+.62*exp(-x*2.6)*smoothstep(.25,.75,g*.6+g2*.5));gl_FragColor=vec4(mix(vec3(.16,.72,.86),vec3(1.5,1.95,2.05),clamp(hd+g2*g2*.7,0.,1.))*q*on,q*.75*on);return;}
  if(vK.y>4.5){float t=vK.z,a=abs(vK.x-.5)*2.,g=texture2D(uGrit,vec2(vK.w*.9,vK.x*.7)+uT*.004).a,g2=texture2D(uGrit,vec2(vK.w*3.7-uT*.03,vK.x*1.9)).a,e=smoothstep(1.,.62,a),q=e*(.30+.70*smoothstep(.45,.85,a))*smoothstep(.30,.72,g*.5+g2*.6)*smoothstep(0.,.35,t)*smoothstep(1.,.93,t)*(.45+.55*t);gl_FragColor=vec4((vec3(.05,.95,1.75)*q*1.5+vec3(.9,1.7,2.)*smoothstep(.80,.92,g2)*q*1.2)*on,q*.35*on);return;}
  if(vK.y>3.5){vec2 k=vK.xz;float r=length(k),a=-uWind*r;if(r>1.1)discard;vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*k;float w=texture2D(uGrit,p*.16+vec2(uT*.001,0.)).a*.62+texture2D(uGrit,p*.52+.3).a*.46,d=smoothstep(.34+.22*r*r,.72,w+.16*(1.-r))*smoothstep(1.06,.55,r)*smoothstep(.10,.24,r);gl_FragColor=vec4((mix(uLow*1.6,uHigh*.62,smoothstep(.45,.85,w))+uSpark*vF.w*.25*exp(-dot(k-vF.xz,k-vF.xz)*7.))*d*on,d*.72*on);return;}
  if(vK.y>2.5){float d=dot(vK.xz,vK.xz),q=max(1.-d,0.);gl_FragColor=vec4(vec3(1.05,.30,.045)*q*q*(.75+.25*sin(uT*7.+vK.x*5.))*on,.25*q*q*on);return;}
  if(vK.y>1.5){float t=vK.z,g=texture2D(uGrit,vec2(vK.w*.62+.05*sin(t*5.+uT*2.1+vK.w*9.),t*.30-uT*.46)).a*.66+texture2D(uGrit,vec2(vK.w*1.7,t*.55-uT*.80)).a*.44,q=smoothstep(t*.92-.10,t*.92+.42,g*1.12-.10)*smoothstep(1.,.50,t)*smoothstep(-.02,.10,t);gl_FragColor=vec4(mix(vec3(1.5,.24,.03),vec3(2.3,1.05,.24),q*q*(1.-t*.8))*q*on*vK.x,q*.5*on*vK.x);return;}
  if(vK.y>.5){float t=vK.z,g=texture2D(uGrit,vec2(vK.w*3.1,t*.16+uT*.10)).a,g2=texture2D(uGrit,vec2(vK.w*9.7,t*.33+uT*.21)).a,q=smoothstep(.34,.78,g*.62+g2*.42)*vK.x*smoothstep(0.,.45,t)*(.25+.75*t)*smoothstep(.12,.85,abs(dot(normalize(vN.xz+1e-4),normalize(cameraPosition.xz-vW.xz))));q*=on*near;gl_FragColor=vec4((uHigh*.40+uSpark*vF.w*.10)*q,q*.46);return;}
  vec3 v=normalize(cameraPosition-vW),n0=normalize(vN);vec2 q=vQ/uSize;if(uWind>0.){float a=-uWind*length(q),c=cos(a),s=sin(a);q=mat2(c,s,-s,c)*q;q*=1.25;}q=(q+vP.yy/uSize*vec2(.9,1.3)-vec2(uT*.035*uSoft,0.))*uFine;vec4 g=texture2D(uGrit,q*.34+vec2(uT*.0035,-uT*.0022)),g2=texture2D(uGrit,q*.93+vec2(-uT*.006,uT*.0045));
  vec3 n=normalize(n0+vec3(g.r+g2.r-1.004,0.,g.g+g2.g-1.004)*uRough);float h=clamp(vP.y/uHigh_,0.,1.),s=clamp(dot(n,vec3(${LIGHT.map(q => q.toFixed(4))}))*mix(.80,.62,uSoft)+mix(.22,.34,uSoft),0.,1.),lt=clamp(s*(mix(.55+.75*g.b+.60*g2.b,.34+.50*g.a+.34*g2.a+.42*g.b+.26*g2.b,uSoft))*(.50+.62*h),0.,1.);
  vec3 c=mix(uLow,uHigh,lt*(.35+.65*lt))+uHigh*uRim_*pow(1.-clamp(dot(n,v),0.,1.),3.)*(.3+.7*h);vec3 d=vP/uSize-vec3(vF.x,vF.y*uHigh_/uSize,vF.z);c+=uSpark*(vF.w*exp(-dot(d,d)*9.)*(1.15-.65*lt)*(.5+g2.a));
  if(uFire>0.){float e=max(vQ.x/uSize+.02+(g.a-.5)*.16,0.);c+=vec3(2.5,.70,.10)*exp(-e*4.6)*(.25+1.2*g2.a)*(1.15-.85*h)*.8*(.85+.15*sin(uT*9.+vQ.y*300.));}
  float fc=dot(n0,v),al=smoothstep(.0,.9,vK.x)*uThick;if(uSoft>.5){float thin=1.-smoothstep(.10,.85,fc);c+=uHigh*(thin*thin*.50*(.35+.65*g.a));al*=smoothstep(uEdge.x,uEdge.y,fc*1.05+(g2.a-.5)*.95+(g.a-.5)*.75)*smoothstep(-.04,.24,h+(g2.a-.45)*.40)*(1.-uFire*.62*smoothstep(.35,1.55,vQ.x/uSize+(g.a-.5)*.7));}else al*=mix(smoothstep(-.05,.55,fc),1.,.35);al*=on*near;gl_FragColor=vec4(c*al,al);}`;
const material = (kind, u, size, high) => { const L = LOOKS[kind]; return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uT: u.uT, uGrit: u.uGrit, uOn: { value: 0 }, uDim: { value: 1 }, uNear: { value: new THREE.Vector2(...(kind === 'rain' || kind === 'snow' ? [0.62, 0.95] : [0.16, 0.42])) }, uTurn: { value: L.turn }, uOften: { value: L.often }, uThick: { value: L.thick }, uFine: { value: L.fine }, uSize: { value: size }, uHigh_: { value: high }, uEdge: { value: new THREE.Vector2(...(kind === 'fire' ? [-0.16, 0.66] : [-0.12, 0.62])) }, uSoft: { value: kind === 'sand' || kind === 'fire' ? 1 : 0 }, uRough: { value: { sand: 0.7, fog: 0.7 }[kind] ?? 1.5 }, uWind: { value: kind === 'storm' ? SPIRAL : 0 }, uRim_: { value: kind === 'fog' ? 0.02 : 0.16 }, uFire: { value: kind === 'fire' ? 1 : 0 }, uLow: { value: new THREE.Vector3(...L.low) }, uHigh: { value: new THREE.Vector3(...L.high) }, uSpark: { value: new THREE.Vector3(...L.spark) } }, ...GLOW }); };

// The outside of a heap of round heads as a net. heads: [x, y, z, r, flat] (middle, how round, how flat); X, Z: half its length each way; M: corners along a side. Adds to out { P, N, H }, gives the cells there are
function* heap(heads, X, Z, M, out, tall, low = 0.62, soft = 2.6, even = 0) {
  const top = new Float32Array(M * M), cov = new Float32Array(M * M), sx = 2 * X / (M - 1), sz = 2 * Z / (M - 1), first = out.P.length / 3; let met = 0;
  for (const [x, y, z, r, flat = 1] of heads) { const i0 = max(0, Math.ceil((x - r + X) / sx)), i1 = min(M - 1, Math.floor((x + r + X) / sx)), j0 = max(0, Math.ceil((z - r + Z) / sz)), j1 = min(M - 1, Math.floor((z + r + Z) / sz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i * sx - X - x, dz = j * sz - Z - z, d = (dx * dx + dz * dz) / (r * r); if (d >= 1) continue; const o = j * M + i, h = y + sqrt(1 - d) * r * flat; if (h > top[o]) top[o] = h; cov[o] = 1; } if (++met % 130 === 0) yield; }
  // (thick all through, thin only at its own edge: how much of what lies round a corner is cloud)
  const mask = cov.slice(), R = max(1, Math.round(M / 40)); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const o = j * M + i; if (!mask[o]) continue; let n = 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const J = j + b, I = i + a; if (I >= 0 && J >= 0 && I < M && J < M) n += mask[J * M + I]; } cov[o] = min(1, max(0.03, (n / (2 * R + 1) ** 2 - 0.42) * soft)); } yield;
  for (let go = 0; go < even; go++) { const t = top.slice(); for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) { const o = j * M + i; if (mask[o]) top[o] = (4 * t[o] + 2 * (t[o - 1] + t[o + 1] + t[o - M] + t[o + M]) + t[o - M - 1] + t[o - M + 1] + t[o + M - 1] + t[o + M + 1]) / 16; } }            // (dust and smoke have no hard folds)
  yield;
  const foot = new Float32Array(M * M); for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) { const o = j * M + i; if (cov[o]) continue; let n = 0, y = 0; for (const e of [o - 1, o + 1, o - M, o + M, o - M - 1, o - M + 1, o + M - 1, o + M + 1]) if (cov[e]) { n++; y += top[e]; } if (n) foot[o] = y / n * low; } for (let o = 0; o < M * M; o++) if (foot[o]) top[o] = foot[o];      // (its flank goes in under it and not down to the ground like a wall)
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const o = j * M + i, l = i ? o - 1 : o, r = i < M - 1 ? o + 1 : o, a = j ? o - M : o, b = j < M - 1 ? o + M : o, nx = (top[l] - top[r]) / (2 * sx), nz = (top[a] - top[b]) / (2 * sz), q = 1 / hypot(nx, 1, nz); out.P.push(i * sx - X, top[o], j * sz - Z); out.N.push(nx * q, q, nz * q, 0); out.H.push(i && j && i < M - 1 && j < M - 1 ? cov[o] : 0, 0, 0, 0); tall.y = max(tall.y, top[o]); }
  const cells = new Uint8Array(M * M); for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) { const o = j * M + i; if (cov[o] || cov[o + 1] || cov[o + M] || cov[o + M + 1]) cells[o] = 1; } return { M, first, cells };
}
// upright cloths: k 1 a veil of rain, 2 flames. pts: [x, z, how much]; from y0 up to y1
function cloth(pts, y0, y1, k, out, seam = 0) { const f = out.P.length / 3; let s = seam; pts.forEach(([x, z, a = 1, up = 0], i) => { if (i) s += hypot(x - pts[i - 1][0], z - pts[i - 1][1]) / (k > 1 ? 0.12 : 0.30); const p = pts[max(0, i - 1)], e = pts[min(pts.length - 1, i + 1)], l = hypot(e[0] - p[0], e[1] - p[1]) || 1; for (const t of [0, 1]) { out.P.push(x, up + (t ? y1 : y0), z); out.N.push((e[1] - p[1]) / l, 0, (p[0] - e[0]) / l, 0); out.H.push(a, k, t, s); } if (i) out[k > 1 ? 'after' : 'before'].push(f + i * 2 - 2, f + i * 2, f + i * 2 - 1, f + i * 2 - 1, f + i * 2, f + i * 2 + 1); }); }
// a thin sheet of it low over the ground: a, b: how far it goes, x and z
function sheet(out, r, a, b, y) { const f = out.P.length / 3; for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { out.P.push(p * r * a, y, q * r * b); out.N.push(0, 1, 0, 0); out.H.push(p * 1.1, 4, q * 1.1, 0); } out.before.push(f, f + 2, f + 1, f + 1, f + 2, f + 3); }
function* bodied(kind, out, net, size, high, u) {
  const { M, first, cells } = net, g = new THREE.BufferGeometry(), I = [], n1 = M - 1;
  // (four orders: from the far side to the near one, as seen along +x, -x, +z, -z)
  for (const w of [0, 1, 2, 3]) { for (const v of out.before) I.push(v); for (let a = 0; a < n1; a++) for (let b = 0; b < n1; b++) { const q = w & 1 ? a : n1 - 1 - a, i = w < 2 ? q : b, j = w < 2 ? b : q, o = first + j * M + i; if (cells[j * M + i]) I.push(o, o + M, o + 1, o + 1, o + M, o + M + 1); } for (const v of out.after) I.push(v); yield; }
  yield; g.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(out.N, v => v * 127), 4, true)); g.setAttribute('how', new THREE.Float32BufferAttribute(out.H, 4)); yield; g.setIndex(I); const n = I.length / 4; g.setDrawRange(0, n);
  const m = new THREE.Mesh(g, material(kind, u, size, high)); m.renderOrder = 8; m.frustumCulled = false; const at = new THREE.Vector3();
  m.onBeforeRender = (r, s, cam) => { at.setFromMatrixPosition(cam.matrixWorld); m.worldToLocal(at); const a = -u.uT.value * LOOKS[kind].turn, x = at.x * cos(a) - at.z * sin(a), z = at.x * sin(a) + at.z * cos(a); g.setDrawRange((Math.abs(x) > Math.abs(z) ? (x > 0 ? 1 : 0) : z > 0 ? 3 : 2) * n, n); };      // (nearest last)
  return m;
}
const fresh = () => ({ P: [], N: [], H: [], before: [], after: [] });
// smaller heads upon a head, all over its upper side
const crown = (L, x, y, z, r, flat, die, n = 5) => { L.push([x, y, z, r, flat]); for (let i = 0; i < n; i++) { const a = die() * 6.283, d = r * (0.35 + 0.5 * die()), q = r * (0.26 + 0.24 * die()); L.push([x + cos(a) * d, y + sqrt(max(0, 1 - d * d / r / r)) * r * flat * 0.86, z + sin(a) * d, q, 0.9]); } };

// r: how far it reaches, on the table's own measure; o: { dir: which way it goes (radians, from +x to +z), up }
const MAKE = {
  // (seen from high up: an open eye with its wall about it, highest there, arms that wind out from it and grow thin; veils of rain under them)
  *storm(r, u) {
    const L = [], die = dice(77), out = fresh(), tall = { y: 0 }, H = r * 0.17;
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI + die() * 0.2, d = r * (0.205 + 0.05 * die()), q = r * (0.065 + 0.04 * die()); crown(L, cos(a) * d, H * (0.42 + 0.40 * die()), sin(a) * d, q, 0.95, die, 5); }
    for (let i = 0; i < 300; i++) { const t = (i + die()) / 300, d = 0.25 + 0.70 * t, a = (i % 3) * 2.0944 + SPIRAL * d + (die() + die() - 1) * (0.62 - 0.36 * t), q = r * (0.074 - 0.042 * t) * (0.7 + 0.6 * die()); crown(L, cos(a) * d * r, H * (0.52 * (1 - t) ** 1.15 + 0.02 + 0.10 * die() * (1 - 0.6 * t)), sin(a) * d * r, q, 0.72 - 0.25 * t, die, t < 0.65 ? 4 : 2); }
    // (and under all of it one thin sheet that winds with them, so that it is one storm and not a heap of clouds)
    sheet(out, r, 1.1, 1.1, 0.004);
    for (const [R, a0, b0] of [[0.34, 0, 6.283]]) { const p = [], n = 26; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (b0 - a0) * t; p.push([cos(a) * R * r, sin(a) * R * r, b0 - a0 > 6 ? 1 : sin(t * PI) ** 0.6]); } cloth(p, -0.03, H * 0.30, 1, out, R * 7); }
    return yield* bodied('storm', out, yield* heap(L, r * 1.06, r * 1.06, 92, out, tall), r, tall.y, u);
  },
  // (a wall of sand that rolls on: steep and full of heads before and on its sides, falling off behind; it lies on the ground)
  *sand(r, u, { dir = 0 }) {
    const L = [], die = dice(23), out = fresh(), tall = { y: 0 }, X = r * 0.98, Z = r * 0.56, H = r * 0.27;
    for (let i = 0; i < 150; i++) { const x = 1 - 1.9 * die() ** 1.25, side = 2 * die() - 1, wide = sqrt(max(0, 1 - ((x - 0.1) / 1.12) ** 2)), z = Math.sign(side) * Math.abs(side) ** 0.7 * wide, edge = Math.abs(side), up = (x > 0.55 ? 1 : 0.42 + 0.58 * (x + 0.9) / 1.45) * (1 - 0.35 * edge); crown(L, x * X * 0.86, H * up * (0.30 + 0.34 * die()), z * Z * 0.80, r * (0.085 + 0.055 * die()), 1.15, die, 4); }
    for (let i = 0; i < 40; i++) { const a = die() * 6.283; L.push([cos(a) * X * 0.88, 0, sin(a) * Z * 0.9, r * (0.09 + 0.05 * die()), 0.8]); }
    // (and dust that runs out before it over the ground)
    sheet(out, r, 1.22, 0.86, 0.02); const m = yield* bodied('sand', out, yield* heap(L, X * 1.08, Z * 1.12, 88, out, tall, 0.3, 1.5, 2), r, tall.y, u), D = [];
    // (what the wind tears off it, all round its edge and over its back: it has no outline)
    for (let i = 0; i < 27; i++) { const a = i / 27 * 2 * PI * 1.618, q = i < 17 ? 0.80 + 0.16 * die() : 0.55 * sqrt(die()), x = cos(a) * X * q, z = sin(a) * Z * q; D.push({ x: x * cos(dir) - z * sin(dir), y: H * (i < 17 ? 0.02 + 0.10 * die() : 0.42), z: x * sin(dir) + z * cos(dir), s: r * (i < 17 ? 0.40 + 0.26 * die() : 0.36 + 0.2 * die()), t: -1 - i * 0.137 }); }
    const S = smokeOf(D, u, [-cos(dir) * 0.7, 0, -sin(dir) * 0.7], 2.1); { const U = S.material.uniforms; U.uHeat.value = 0; U.uThick.value = 0.50; U.uDark.value.set(0.20, 0.100, 0.050); U.uPale.value.set(1.35, 0.86, 0.44); } return hang(m, S, dir, 8.05);
  },
  // (a front of flames across its way, and the smoke that goes up from it and leans over before the wind. +x: with the wind)
  *fire(r, u, { floor, dir = 0 }) {
    const die = dice(41), out = fresh();
    const y0 = floor?.(0, 0) ?? 0, on = (x, z) => (floor ? floor(x * cos(dir) - z * sin(dir), x * sin(dir) + z * cos(dir)) - y0 : 0);
    for (const [x, y, s] of [[-0.085, 0.21, 0], [-0.03, 0.30, 3.3], [0.03, 0.27, 11.9], [0.08, 0.18, 7.7]]) { const p = []; for (let i = 0; i <= 44; i++) { const t = i / 44 * 2 - 1, X = r * (x + 0.045 * sin(i * 0.31 + s) + 0.012 * sin(i * 0.83 + s * 2)), Z = r * 0.95 * t; p.push([X, Z, sqrt(max(0, 1 - t ** 6)) * (0.80 + 0.20 * sin(i * 0.47 + s)), on(X, Z)]); } cloth(p, -0.002, r * y, 2, out, s); }
    { const f = out.P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { out.P.push(r * a * 0.55, r * 0.05, r * b * 1.25); out.N.push(0, 1, 0, 0); out.H.push(a, 3, b, 0); } out.before.push(f, f + 2, f + 1, f + 1, f + 2, f + 3); }          // (what it lights on the ground)
    // (its smoke: threads of it side by side, each as those that stand over what has fallen (`tracesOf`), going up, and over before the wind toward what it threatens)
    const m = yield* bodied('fire', out, { M: 1, first: 0, cells: [] }, r, r * 0.4, u), L = []; for (let i = 0; i < 16; i++) { const Z = r * 0.88 * ((i % 8 + die()) / 8 * 2 - 1), X = r * (0.04 + 0.10 * die() - (i > 7 ? 0.10 : 0)); L.push({ x: X * cos(dir) - Z * sin(dir), y: on(X, Z) + 0.004, z: X * sin(dir) + Z * cos(dir), s: r * (0.85 + 0.60 * die()), t: -1 - i * 0.137 }); }
    const S = smokeOf(L, u, [cos(dir) * 1.15, 0, sin(dir) * 1.15]); return hang(m, S, dir, 7.9);
  },
  // (a sea that glows where something has gone through it: a band along the way they came, [x, z] from its middle, widest and faintest where they were first)
  *glow(r, u, { along, k }) {
    const out = fresh(), P = along.map(q => [q[0] * k, q[1] * k]), n = P.length; let s = 0; const all = []; for (let i = 0; i + 1 < n; i++) for (let e = 0; e < 8; e++) all.push([P[i][0] + (P[i + 1][0] - P[i][0]) * e / 8, P[i][1] + (P[i + 1][1] - P[i][1]) * e / 8]); all.push(P[n - 1]);
    all.forEach((q, i) => { const a = all[max(0, i - 1)], b = all[min(all.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (all.length - 1), w = 0.016 + 0.040 * (1 - t); if (i) s += hypot(q[0] - a[0], q[1] - a[1]) / 0.2; for (const e of [0, 1]) { out.P.push(q[0] - (b[1] - a[1]) / l * w * (e * 2 - 1), 0.003, q[1] + (b[0] - a[0]) / l * w * (e * 2 - 1)); out.N.push(0, 1, 0, 0); out.H.push(e, 5, t, s); } if (i) { const o = i * 2; out.before.push(o - 2, o, o - 1, o - 1, o, o + 1); } });
    return yield* bodied('storm', out, { M: 1, first: 0, cells: [] }, r, 0.01, u);
  },
  // (the water that will come: a white front that runs down a valley, foam behind it, again and again. along: from where it breaks loose; floor(x, z): the ground there, all from its middle)
  *surge(r, u, { along, k, floor }) {
    const out = fresh(), all = [], n = along.length; let s = 0; for (let i = 0; i + 1 < n; i++) for (let e = 0; e < 5; e++) all.push([(along[i][0] + (along[i + 1][0] - along[i][0]) * e / 5) * k, (along[i][1] + (along[i + 1][1] - along[i][1]) * e / 5) * k]); all.push(along[n - 1].map(v => v * k));
    all.forEach((q, i) => { const a = all[max(0, i - 1)], b = all[min(all.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 0.021; if (i) s += hypot(q[0] - a[0], q[1] - a[1]) / 0.12; const y = floor(q[0], q[1]); for (const e of [0, 1]) { const x = q[0] - (b[1] - a[1]) / l * w * (e * 2 - 1), z = q[1] + (b[0] - a[0]) / l * w * (e * 2 - 1); out.P.push(x, min(y + 0.022, max(y, floor(x, z))) + 0.005, z); out.N.push(0, 1, 0, 0); out.H.push(e, 6, i / (all.length - 1), s); } if (i) { const o = i * 2; out.before.push(o - 2, o, o - 1, o - 1, o, o + 1); } });
    return yield* bodied('storm', out, { M: 1, first: 0, cells: [] }, r, 0.01, u);
  },
  // (one cell of rain or snow: a heap of heads with a flat foot high over the land, its veil down to it. deep: how far down)
  *cell(r, u, { deep = 0.1, kind = 'rain', seed = 5 }) {
    const L = [], die = dice(seed * 131), out = fresh(), tall = { y: 0 }; for (let i = 0; i < 26; i++) { const a = die() * 6.283, d = sqrt(die()) * 0.62; crown(L, cos(a) * d * r * 1.1, r * 0.10 + r * 0.42 * (1 - d * 1.2) * die(), sin(a) * d * r * 0.8, r * (0.24 + 0.12 * die()), 0.85, die, 4); }
    for (const [R, s] of [[0.62, 0], [0.36, 2.2]]) { const p = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 2 * PI + s; p.push([cos(a) * R * r * 1.1, sin(a) * R * r * 0.8, 1]); } cloth(p, -deep, r * 0.16, 1, out, s); }
    return yield* bodied(kind, out, yield* heap(L, r * 1.12, r * 0.98, 44, out, tall), r, tall.y, u);
  },
  // (fog that lies on water: flat heaps along a line of places [x, z, how wide])
  *bank(u, line, seed = 9) {
    const L = [], die = dice(seed * 77), out = fresh(), tall = { y: 0 }; let X = 0, Z = 0, w = 0, cx = 0, cz = 0; for (const q of line) { cx += q[0] / line.length; cz += q[1] / line.length; w = max(w, q[2]); } for (const q of line) { X = max(X, Math.abs(q[0] - cx) + q[2] * 1.9); Z = max(Z, Math.abs(q[1] - cz) + q[2] * 1.9); }
    line.forEach((q, i) => { const e = line[i + 1] ?? q, n = i < line.length - 1 ? 16 : 6; for (let k = 0; k < n; k++) { const t = k / n; crown(L, q[0] + (e[0] - q[0]) * t - cx + (die() + die() - 1) * q[2] * 1.15, 0, q[1] + (e[1] - q[1]) * t - cz + (die() + die() - 1) * q[2] * 1.15, q[2] * (0.22 + 0.34 * die()), 0.34 + 0.22 * die(), die, 4); } });
    const m = yield* bodied('fog', out, yield* heap(L, X, Z, 52, out, tall, 0.3, 1.7), w * 2.4, tall.y, u); m.position.set(cx, 0, cz); return m;
  },
};

// What the page calls a storm (a cue's `storm`): { r, up, kind, dir } as a body of its own
const whole = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
// (worked out ahead with the mission's ground, a little at a time: thirty milliseconds at once was a stumble just as the voice names it. `stormOf`: all of it now)
export function* stormSteps(s, r, u) { const m = yield* MAKE[s.kind ?? 'storm'](r, u, { along: s.along, k: r / s.r, floor: s.floor, dir: s.dir }); if (s.along) m.material.uniforms.uTurn.value = 0; m.rotation.y = -(s.dir ?? 0); return m; }
export const stormOf = (s, r, u) => whole(stormSteps(s, r, u));
export const isSky = c => !!c.storm && !c.storm.along;          // (one that lies on the water or in a valley is no weather over the table)
export const kindOfStorm = (mission, cue) => cue.storm.kind ?? (/fire/i.test(cue.note ?? '') ? 'fire' : mission?.area === 'desert' ? 'sand' : 'storm');

// ---- the weather of a mission's sky: some cells of rain (or snow) that stand where nothing is told, over the outer half of the table. spots: the places [x, z] that are spoken of; high(x, z): the ground there (all on the table's measure)
const CELLS = { rain: ['rain', 3], deluge: ['rain', 4], cloudburst: ['rain', 4], storm: ['rain', 3], sleet: ['rain', 3], front: ['rain', 3], blizzard: ['snow', 4], redsnow: ['snow', 3], mist: ['fog', 4] };
export const snows = sky => CELLS[sky]?.[0] === 'snow';
export function* fogOver(line, y, u, seed) { const m = yield* MAKE.bank(u, line, seed); m.position.y = y; m.userData.at = [m.position.x, m.position.z]; return m; };
export function* cellsOf(sky, spots, high, u) {
  const [kind, n] = CELLS[sky] ?? [], g = new THREE.Group(); if (!n) return null; const free = []; for (let i = 0; i < 26; i++) { const a = i * 2.39996, d = 0.60 + 0.20 * ((i * 0.618) % 1), x = cos(a) * d, z = sin(a) * d; free.push([x, z]); }
  const taken = [...spots]; for (let k = 0; k < n; k++) { let best = null, far = 0.27; for (const q of free) { let d = 9; for (const p of taken) d = min(d, hypot(p[0] - q[0], p[1] - q[1])); if (d > far) { far = d; best = q; } } if (!best) break; taken.push(best); const r = 0.105 + 0.03 * ((k * 0.618) % 1); let lo = 9, hi = 0; for (let i = 0; i < 9; i++) { const y = high(best[0] + cos(i * 0.785) * r * 0.7 * (i < 8), best[1] + sin(i * 0.785) * r * 0.7 * (i < 8)); lo = min(lo, y); hi = max(hi, y); }
    const y = max(hi + 0.035, 0.115), m = kind === 'fog' ? yield* MAKE.bank(u, [[best[0] - r, best[1] - r * 0.3, r * 0.7], [best[0], best[1], r], [best[0] + r, best[1] + r * 0.4, r * 0.6]], k + 3) : yield* MAKE.cell(r, u, { deep: y - lo * 0.9, kind, seed: k + 3 }); m.position.set(best[0], kind === 'fog' ? hi + 0.004 : y, best[1]); m.userData.at = best; g.add(m); }
  return g.children.length ? g : null;
}
// (its one shader, out of sight: made with the menu)
export const weatherWarmer = u => { const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['how', 4]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(k * 3), k)); return new THREE.Mesh(g, material('storm', u, 1, 1)); };

// ---- what a flight has left behind, when it is told again: where something came down on land it burns, and a thread of smoke stands over it and leans with the wind; where it went into the sea rings run out over the
// water, and what burned on it goes on burning (a ship). All of it one drawing. list: [{ x, y, z (the ground there), t: when (0 to 1 of the telling), wet, big }]
const TRACE_V = 'attribute vec4 how;attribute vec2 when;uniform vec3 uBlow;uniform float uT,uNow,uWide;varying vec4 vK;varying float vA,vS;void main(){vec3 p=position;float age=max(uNow-when.x,0.),s=when.y;vA=step(when.x,uNow)*smoothstep(0.,.035,age);vS=s*7.31+when.x*31.;vK=how;if(how.z<.5){float v=how.y,h=s*(.30+.70*smoothstep(0.,.09,age));vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+1e-5);p+=r*((how.x-.5)*s*uWide*(.16+.46*v))+uBlow*(v*v*h)+r*(sin(uT*.7+v*5.+vS)*.05*v*s);p.y+=v*h;}else p+=vec3(how.x-.5,0.,how.y-.5)*s*(.55+.45*smoothstep(0.,.14,age))*1.25;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}';
const TRACE_F = 'precision highp float;uniform sampler2D uGrit;uniform float uT,uOn,uDim,uFoot,uHeat,uThick;uniform vec3 uDark,uPale;varying vec4 vK;varying float vA,vS;void main(){float k=vA*uOn*uDim;if(k<.004)discard;vec2 q=vK.xy-.5;if(vK.z<.5){float v=vK.y,e=1.-abs(q.x)*2.,g=texture2D(uGrit,vec2(vK.x*.30+vS,v*.36-uT*.045)).a*.75+texture2D(uGrit,vec2(vK.x*.62-vS,v*1.05-uT*.075)).a*.42+.02+.07*(1.-uFoot),a=smoothstep(.0,.55,e)*smoothstep(.22,.66,g+.32*(1.-v))*smoothstep(1.,.55,v)*k*uThick*mix(1.,smoothstep(.03,.24,v),uFoot);vec3 c=uDark+uPale*g*g*g*(.25+.75*vK.x)+vec3(2.6,.78,.13)*uHeat*exp(-v*13.)*(.75+.25*sin(uT*11.+vS))*(1.+uFoot*.4);gl_FragColor=vec4(c*a,a);}'
  + 'else{float r=length(q)*2.;if(r>1.)discard;if(vK.z<1.5){float w=fract(r*2.6-uT*.16+vS),l=smoothstep(.80,.93,w)*smoothstep(1.,.95,w)*smoothstep(1.,.35,r);float f=smoothstep(.42,.0,r)*(.35+.65*texture2D(uGrit,q*1.7+vS).a);gl_FragColor=vec4((vec3(.30,.95,1.10)*l*.75+vec3(.16,.40,.46)*f)*k,f*.45*k);}else{float b=smoothstep(1.,.2,r+.45*(texture2D(uGrit,q*1.3+vS).a-.5)),h=smoothstep(.40,.0,r)*(.7+.3*sin(uT*8.+vS));gl_FragColor=vec4(vec3(1.7,.50,.08)*h*k,b*.72*k);}}}';
const traceLook = (u, blow = [0.34, 0, 0.15]) => new THREE.ShaderMaterial({ vertexShader: TRACE_V, fragmentShader: TRACE_F, side: THREE.DoubleSide, uniforms: { uT: u.uT, uGrit: u.uGrit, uBlow: { value: new THREE.Vector3(...blow) }, uDim: { value: 1 }, uFoot: { value: 0 }, uThick: { value: 0.95 }, uWide: { value: 1 }, uHeat: { value: 1 }, uDark: { value: new THREE.Vector3(0.040, 0.048, 0.055) }, uPale: { value: new THREE.Vector3(0.40, 0.45, 0.48) }, uNow: { value: 0 }, uOn: { value: 0 } }, ...GLOW });
const smokeOf = (list, u, blow, wide = 1) => { const t = tracesOf(list.map(q => ({ ...q, only: true })), u, blow); t.set(0, 9); t.g.material.uniforms.uFoot.value = 1; t.g.material.uniforms.uWide.value = wide; return t.g; };
// (threads of it hung on a body: as bright as that is, and in the world's own directions however it is turned)
const hang = (m, S, dir, order) => { S.material.uniforms.uOn = m.material.uniforms.uOn; S.material.uniforms.uDim = m.material.uniforms.uDim; S.rotation.y = dir; S.renderOrder = order; m.add(S); return m; };
export function tracesOf(list, u, blow) {
  const P = [], H = [], W = [], I = [], put = (q, kind, s, y) => { const o = P.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { P.push(q.x, q.y + y, q.z); H.push(a, b, kind, 0); W.push(q.t, s); } I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); };
  // (a thread of smoke is bent: four pieces one over the other)
  const smoke = (q, s) => { const o = P.length / 3; for (let i = 0; i <= 5; i++) for (const a of [0, 1]) { P.push(q.x, q.y + 0.001, q.z); H.push(a, i / 5, 0, 0); W.push(q.t, s); if (i && a) { const k = o + i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } } };
  for (const q of list) { if (q.only) { smoke(q, q.s); continue; } put(q, q.wet ? 1 : 2, q.wet ? (q.big ? 0.15 : 0.10) : q.big ? 0.060 : 0.042, 0.0022); if (!q.wet || q.big) smoke(q, q.big ? 0.25 : 0.18); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.length ? P : [0, 0, 0], 3)); g.setAttribute('how', new THREE.Float32BufferAttribute(H.length ? H : [0, 0, 0, 0], 4)); g.setAttribute('when', new THREE.Float32BufferAttribute(W.length ? W : [9, 0], 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, traceLook(u, blow)); m.frustumCulled = false; m.renderOrder = 7; m.visible = list.length > 0; return { g: m, set(k, now) { m.material.uniforms.uOn.value = k; m.material.uniforms.uNow.value = now; } };
}
export const traceWarmer = u => tracesOf([{ x: 0, y: 0, z: 0, t: 0 }], u).g;
