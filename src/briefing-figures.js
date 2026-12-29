// The great foes, the ships, the trains and the aircraft on the hologram table as they are: their real models, put into small files ahead of time (tools/holobake.node.mjs), fetched while the list
// still shows the mission, unpacked a little a frame, and given back as the flight begins. Two drawings each: its body, a solid thing of light lit by the table under it, and its sharp edges.
// Until a figure is here, and where it never comes, src/briefing-marks.js folds the plain outline as before.
import * as THREE from 'three';
import { GLOW } from './briefing-ground.js';
import { FIGURES } from './briefing-figure-files.js';

const held = new Map(), order = [];      // (by name: { all: the file's bytes, job, fig })
let read = null; export const readBy = f => { read = f; };      // (a tool with no page reads the files itself: file => its bytes, unpacked)
async function fetched(file) { const r = await fetch(new URL(file, document.baseURI)); if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
export const has = name => name in FIGURES;
// These are wanted soon, and no others: what another mission had is given back (leafing through the list is not to gather all of them). Nothing is asked for twice; one that did not come is asked for again with the next mission.
export function want(names) {
  for (const [n, h] of held) if (!names.includes(n)) { h.fig?.body?.dispose(); h.fig?.edges?.dispose(); held.delete(n); }
  for (const n of names) {
    if (!has(n) || held.has(n)) continue; const h = { all: null, job: null, fig: null }; held.set(n, h); order.push(n);
    if (read) { h.all = read(FIGURES[n]); continue; } if (typeof DecompressionStream !== 'function' || typeof document === 'undefined' || !document.baseURI) continue;
    fetched(FIGURES[n]).then(a => { h.all = a; }, () => { if (held.get(n) === h) held.delete(n); });
  }
}
// So many milliseconds of unpacking. True: nothing is waiting here.
export function work(ms) {
  const end = performance.now() + ms; for (let i = 0; i < order.length;) { const h = held.get(order[i]); if (!h || h.fig) { order.splice(i, 1); continue; } if (!h.all) { i++; continue; }
    try { h.job ??= unpack(h.all); let r; do { r = h.job.next(); if (r.done) { h.fig = r.value; h.all = h.job = null; order.splice(i, 1); break; } } while (performance.now() < end); } catch (e) { console.warn('A figure of the table cannot be read:', order[i], e); held.delete(order[i]); order.splice(i, 1); }
    if (performance.now() >= end) return false; }
  return !order.length;
}
export const figure = name => held.get(name)?.fig ?? null;
// How many of its edges are worth drawing when it is so many points long on the screen (they stand in the order of their lengths, and one of under two and a half points is not seen)
export function edgesAt(f, points) { const k = f.k / 32767 * points, long = i => Math.hypot(f.A[i * 4] - f.B[i * 4], f.A[i * 4 + 1] - f.B[i * 4 + 1], f.A[i * 4 + 2] - f.B[i * 4 + 2]) * k; let a = 0, b = f.e; while (a < b) { const m = (a + b) >> 1; if (long(m) > 2.6) a = m + 1; else b = m; } return a; }
export function giveBack() { for (const h of held.values()) { h.fig?.body?.dispose(); h.fig?.edges?.dispose(); } held.clear(); order.length = 0; }

const BIT = 9000;
function* unpack(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), { v, i: I, e } = H; let at = 4 + n;
  const P = new Int16Array(v * 4), N = new Int8Array(v * 4), T = v > 65535 ? new Uint32Array(I) : new Uint16Array(I), A = new Int16Array(e * 4), B = new Int16Array(e * 4), two = function* (n, put) { let p = 0; for (let i = 0; i < n; i++) { const d = b[at + i] | b[at + n + i] << 8; p = (p + (d & 1 ? -((d + 1) >> 1) : d >> 1)) << 16 >> 16; put(i, p); if (i % BIT === BIT - 1) yield; } at += n * 2; }, one = function* (n, put) { let p = 0; for (let i = 0; i < n; i++) { p = (p + b[at + i]) << 24 >> 24; put(i, p); if (i % BIT === BIT - 1) yield; } at += n; };
  for (let k = 0; k < 3; k++) yield* two(v, (i, x) => { P[i * 4 + k] = x; }); for (let k = 0; k < 4; k++) yield* one(v, (i, x) => { N[i * 4 + k] = x; }); yield* one(v, (i, x) => { P[i * 4 + 3] = x * 4096; });      // (its paint: 0 to 6 from dark to light, 7 a lamp)
  { let top = 0; for (let i = 0; i < I; i++) { const d = b[at + i] | b[at + I + i] << 8; T[i] = top - d; if (!d) top++; if (i % BIT === BIT - 1) yield; } at += I * 2; }
  for (let k = 0; k < 3; k++) yield* two(e * 2, (i, x) => { (i & 1 ? B : A)[(i >> 1) * 4 + k] = x; }); yield* one(e * 2, (i, x) => { (i & 1 ? B : A)[(i >> 1) * 4 + 3] = x * 258; });
  return { ...H, P, N, T, A, B, body: null, edges: null };
}
// The shapes for the chip, made at the first asking (kept with the figure: one that is taken off the table is there again at once). `name`s of the attributes are those of `many()` below.
const quad = g => { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
export function bodyOf(f) { if (!f.body) { const g = f.body = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f.P, 4, true)); g.setAttribute('pt', g.attributes.position); g.setAttribute('nl', new THREE.BufferAttribute(f.N, 4, true)); g.setIndex(new THREE.BufferAttribute(f.T, 1)); g.userData.kept = true; } return f.body; }
export function edgesOf(f) { if (!f.edges) { const g = f.edges = quad(new THREE.InstancedBufferGeometry()); g.setAttribute('ia', new THREE.InstancedBufferAttribute(f.A, 4, true)); g.setAttribute('ib', new THREE.InstancedBufferAttribute(f.B, 4, true)); g.instanceCount = f.e; g.userData.kept = true; } return f.edges; }
// A row of lamps carried by people: not out of a file
let lamp = null; export function lampFigure() { if (lamp) return lamp; const q = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]]; return lamp = { v: 6, i: 24, e: 1, k: 1, high: 1, wide: 1, foot: 0, weak: [], P: Int16Array.from(q.flatMap(p => [...p.map(v => v * 16000), 28672])), N: Int8Array.from(q.flatMap(p => [...p.map(v => v * 127), 127])), T: Uint16Array.from(f.flat()), A: new Int16Array([0, -30000, 0, 9000]), B: new Int16Array([0, 0, 0, 30000]) }; }
// Several of them in one drawing: at: [[figure, x, y, z, how large, turned by], ...] in the group's own units, noses along +x; an eighth number, when it comes (uNow of `looks` says how late it is).
export function many(at, most = 1e9) {      // (most: so many edges of each at the most, the longest)
  let v = 0, I = 0, e = 0; for (const [f] of at) { v += f.v; I += f.i; e += Math.min(f.e, most); } const P = new Float32Array(v * 4), N = new Int8Array(v * 4), T = v > 65535 ? new Uint32Array(I) : new Uint16Array(I), A = new Float32Array(e * 4), B = new Float32Array(e * 4), born = at[0].length > 6 ? new Float32Array(v) : null, bornE = born && new Float32Array(e); let a = 0, b = 0, c = 0;
  for (const [f, x, y, z, s, r = 0, t = 0] of at) { const E = Math.min(f.e, most), k = f.k * s / 32767, C = Math.cos(r), S = Math.sin(r), put = (O, o, F, i) => { const X = F[i * 4] * k, Z = F[i * 4 + 2] * k; O[o] = X * C + Z * S + x; O[o + 1] = F[i * 4 + 1] * k + y; O[o + 2] = Z * C - X * S + z; };
    for (let i = 0; i < f.v; i++) { put(P, (a + i) * 4, f.P, i); P[(a + i) * 4 + 3] = f.P[i * 4 + 3] / 32767; } N.set(f.N, a * 4); if (r) for (let i = 0; i < f.v; i++) { const q = (a + i) * 4, X = f.N[i * 4], Z = f.N[i * 4 + 2]; N[q] = X * C + Z * S; N[q + 2] = Z * C - X * S; } for (let i = 0; i < f.i; i++) T[b + i] = f.T[i] + a;
    for (let i = 0; i < E; i++) { put(A, (c + i) * 4, f.A, i); put(B, (c + i) * 4, f.B, i); A[(c + i) * 4 + 3] = f.A[i * 4 + 3] / 32767; B[(c + i) * 4 + 3] = f.B[i * 4 + 3] / 32767; } born?.fill(t, a, a + f.v); bornE?.fill(t, c, c + E); a += f.v; b += f.i; c += E; }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.BufferAttribute(P, 4)); body.setAttribute('pt', body.attributes.position); body.setAttribute('nl', new THREE.BufferAttribute(N, 4, true)); body.setIndex(new THREE.BufferAttribute(T, 1));
  const edges = quad(new THREE.InstancedBufferGeometry()); edges.setAttribute('ia', new THREE.InstancedBufferAttribute(A, 4)); edges.setAttribute('ib', new THREE.InstancedBufferAttribute(B, 4)); edges.instanceCount = e; if (born) { body.setAttribute('born', new THREE.BufferAttribute(born, 1)); edges.setAttribute('born', new THREE.InstancedBufferAttribute(bornE, 1)); } return { body, edges };
}

// ---- how they look. The body: a solid thing, dark in its own colour where the light does not reach, lit by the table under it, brighter where it turns away from the eye; a level of light runs up it, and it comes up out of the table behind one.
const MOST = 8;      // (weak places that can be lit at once: uCall how much; or, uCall less than nothing, places within so much of which it has gone dark, w: how dark)
// (what runs on a way of its own, a train, a column, a row of boats, lies along it: uBend: BENDS points of its way over all its length, uLie: where its tail is along x, one over how long it is, how large it is drawn. A shader of its own: LIES)
export const BENDS = 14;
const BEND = `uniform vec3 uBend[${BENDS}];uniform vec4 uLie;vec3 lieD;vec3 lie(vec3 p){float t=clamp((p.x-uLie.x)*uLie.y,0.,.9999)*float(${BENDS - 1});int i=int(t);vec3 a=uBend[i],b=uBend[i+1],d=b-a;d/=max(length(d),1e-6);vec3 s=vec3(-d.z,0.,d.x);s/=max(length(s),1e-6);lieD=d;return mix(a,b,t-float(i))+cross(s,d)*p.y*uLie.z+s*p.z*uLie.z;}vec3 lieN(vec3 n){vec3 s=vec3(-lieD.z,0.,lieD.x);s/=max(length(s),1e-6);return lieD*n.x+cross(s,lieD)*n.y+s*n.z;}`;
// (it breaks and falls into light: uBreak: how far that has gone, how many pieces a unit, how far they fall, how far they fly. Each piece turns about its own middle; a face that would lie across two of them is left out)
const BREAK = 'uniform vec4 uBreak;float hash3(vec3 c){return fract(sin(dot(c,vec3(12.9898,78.233,37.719)))*43758.5453);}vec3 broken(vec3 w,vec3 cw,float h,out float t){float a=fract(h*61.7),b=fract(h*137.3);t=max(0.,uBreak.x-h*.32);float q=(a-.5)*6.*t,s=sin(q),k=cos(q);vec3 x=normalize(vec3(a-.5,b-.5,h-.5)+.001),d=w-cw;d=d*k+cross(x,d)*s+x*dot(x,d)*(1.-k);return cw+d+vec3(a-.5,.10+.45*b,h-.5)*uBreak.w*(1.-exp(-t*3.))-vec3(0.,uBreak.z*t*t,0.);}';
const BODY_V = `
#ifdef LIES
${BEND}
#endif
${BREAK}
attribute vec4 nl,pt;attribute float born;uniform float uNow,uVeil,uT;uniform vec4 uWeak[${MOST}],uDead[${MOST}];uniform float uCall,uGone;varying vec3 vW;varying vec3 vN;varying float vA,vC,vH,vP;varying vec2 vB;void main(){vP=pt.w*8.;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*nl.xyz;
#ifdef LIES
w.xyz=lie(position);vN=lieN(nl.xyz);
#endif
if(uVeil>0.){float q=floor(w.y*70.)+floor(uT*8.)*17.,z=fract(sin(q*12.9898)*43758.5453);w.x+=(z-.5)*.05*uVeil*step(.62,fract(z*7.3));}vB=vec2(0.);if(uBreak.x>0.){vec3 c=floor(position*uBreak.y);float t;vB.y=hash3(c);
#ifdef LIES
vec3 cw=lie((c+.5)/uBreak.y);
#else
vec3 cw=(modelMatrix*vec4((c+.5)/uBreak.y,1.)).xyz;
#endif
w.xyz=broken(w.xyz,cw,vB.y,t);vB.x=t;}vW=w.xyz;vA=nl.w;vH=position.y;float c=0.;if(uCall>0.)for(int i=0;i<${MOST};i++){float d=distance(position,uWeak[i].xyz);c=max(c,1.-smoothstep(uWeak[i].w*.55,uWeak[i].w,d));}vC=c*uCall;if(uCall<0.){for(int i=0;i<${MOST};i++)if(distance(position,uWeak[i].xyz)<-uCall)vC=-uWeak[i].w;}if(uGone>0.)for(int i=0;i<${MOST};i++)if(distance(position,uDead[i].xyz)<uDead[i].w)vC=-.96;gl_Position=born>uNow?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}`;
const BODY_F = `precision highp float;varying vec3 vW;varying vec3 vN;varying float vA,vC,vH,vP;varying vec2 vB;uniform vec3 uCol,uHot;uniform float uT,uOn,uShow,uHigh,uSolid,uVeil;
void main(){if(fwidth(vB.y)>.002||vB.x>1.)discard;float edge=uShow*1.08-vH/max(uHigh,1e-4);if(edge<0.)discard;vec3 v=normalize(cameraPosition-vW),n=vN/max(length(vN),1e-6);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.),rim=1.-nv;rim*=rim*rim;
float key=clamp(dot(n,vec3(-.46,.66,-.59)),0.,1.),up=clamp(.5-.62*n.y,0.,1.),side=clamp(dot(n,vec3(.78,.1,.62)),0.,1.),a=vA*vA*.75+vA*.25;
vec3 c=uCol*(.010+a*(.035+.21*key*key+.03*side))+uHot*(a*key*key*key*key*key*.17+rim*(.07+.30*vA));float lamp=smoothstep(6.4,6.9,vP);c*=mix(.42+.27*vP,1.,lamp);c+=lamp*vec3(2.6,1.75,.85)*(.35+.65*a);c+=vec3(.03,.34,.42)*up*up*a*.34;
float w=fwidth(vW.y),l=.5+.5*sin(vW.y*1650.),f=1.-smoothstep(.0008,.0022,w);c*=1.-.20*l*f;
float s=fract(uT*.13)*1.7-.35,d=(vH/max(uHigh,1e-4)-s);c+=uHot*(exp(-abs(d)*46.)*.55+smoothstep(-.42,0.,d)*step(d,0.)*.07)*(.25+.75*a)*step(uHigh,8.);
c+=uHot*exp(-edge*26.)*1.5*step(uShow,.999);c*=1.+.9*min(vC,0.);c=mix(c,vec3(3.1,1.42,.34)*(.16+.62*a*(.35+.65*key)+.6*rim),max(vC,0.)*(.72+.20*sin(uT*7.)));
float o=uSolid*uOn;if(vC<0.)c+=vec3(1.5,.36,.06)*-vC*a*(.045+.045*sin(uT*7.+vW.x*310.+vW.z*270.+vW.y*190.));if(vB.x>0.){float k=1.-smoothstep(.35,1.,vB.x);c=(c*(1.+1.1*exp(-vB.x*9.))+vec3(1.9,.62,.14)*(rim*.7+.16*a*(1.-key))*smoothstep(0.,.15,vB.x)+vec3(2.4,1.,.3)*smoothstep(.35,.75,vB.x)*.35)*k;o*=k;}if(uVeil>0.){float q=floor(vW.y*150.)+floor(uT*11.)*7.,z=fract(sin(q*78.233)*43758.5453),f=.55+.45*fract(sin(floor(uT*13.)*3.7)*917.3);if(z<.30*uVeil)discard;c=c*(.30+.55*z)*f+uCol*rim*.5*f;o*=.55;}gl_FragColor=vec4(c*uOn,o);}`;
const EDGE_V = '\n#ifdef LIES\n' + BEND + '\n#endif\n' + BREAK + '\nattribute vec4 ia,ib;attribute float born;uniform float uNow;uniform vec2 uRes;uniform float uW,uPx;varying float vS,vK,vH;\n#ifdef LIES\n#define AT(q) vec4(lie(q),1.)\n#else\n#define AT(q) (modelMatrix*vec4(q,1.))\n#endif\nvoid main(){vec4 a=AT(ia.xyz),b=AT(ib.xyz);float t=0.;if(uBreak.x>0.){vec3 c=(floor((ia.xyz+ib.xyz)*.5*uBreak.y)+.5)/uBreak.y,cw=AT(c).xyz;float h=hash3(floor((ia.xyz+ib.xyz)*.5*uBreak.y));a.xyz=broken(a.xyz,cw,h,t);b.xyz=broken(b.xyz,cw,h,t);}mat4 M=projectionMatrix*viewMatrix;a=M*a;b=M*b;vec4 p=mix(a,b,position.y);vec2 d=(b.xy/b.w-a.xy/a.w)*uRes;float l=length(d);d/=max(l,1e-4);vS=position.x;vK=mix(ia.w,ib.w,position.y)*smoothstep(1.5,11.,l)*(1.-smoothstep(.3,.8,t));vH=mix(ia.y,ib.y,position.y);p.xy+=vec2(-d.y,d.x)*position.x*max(uW,uPx)/uRes*p.w;p.z-=.0012*p.w;gl_Position=born>uNow?vec4(2.,2.,2.,1.):p;}';
const EDGE_F = 'precision highp float;varying float vS,vK,vH;uniform vec3 uHot;uniform float uOn,uShow,uHigh,uBright;void main(){float e=uShow*1.08-vH/max(uHigh,1e-4);if(e<0.)discard;float a=(1.-smoothstep(.3,1.,abs(vS)))*vK*uOn;gl_FragColor=vec4(uHot*a*(uBright+2.*exp(-e*20.)*step(uShow,.999)),a*.25);}';
const HOT = c => { const m = Math.max(...c), w = c[0] === m ? [0.34, 0.19, 0.075] : [0.16, 0.24, 0.30]; return c.map((x, i) => x * 0.6 + m * w[i]); }, V3 = c => new THREE.Vector3(...c);
export function looks(col, u, o = {}) {
  const uCol = { value: V3(col) }, uHot = { value: V3(HOT(col)) }, uOn = { value: 0 }, uShow = { value: 1 }, uHigh = { value: o.high ?? 1 }, uWeak = { value: Array.from({ length: MOST }, () => new THREE.Vector4(9, 9, 9, 0.01)) }, uCall = { value: 0 }, uBend = { value: Array.from({ length: BENDS }, () => new THREE.Vector3()) }, uLie = { value: new THREE.Vector4(0, 0, 0, 0) }, uNow = { value: 1e9 }, uVeil = { value: o.veil ?? 0 }, uBreak = { value: new THREE.Vector4(0, 60, 0.1, 0.1) }, uGone = { value: 0 }, uDead = { value: Array.from({ length: MOST }, () => new THREE.Vector4(9, 9, 9, 0)) };
  const body = new THREE.ShaderMaterial({ vertexShader: BODY_V, fragmentShader: BODY_F, uniforms: { uT: u.uT, uCol, uHot, uOn, uShow, uHigh, uWeak, uCall, uBend, uLie, uNow, uVeil, uBreak, uGone, uDead, uSolid: { value: o.solid ?? 0.93 } }, side: THREE.DoubleSide, defines: o.lies ? { LIES: 1 } : {}, ...GLOW, depthWrite: true });
  const edge = new THREE.ShaderMaterial({ vertexShader: EDGE_V, fragmentShader: EDGE_F, uniforms: { uRes: u.uRes, uPx: u.uPx, uW: { value: o.w ?? 0.6 }, uBright: { value: o.bright ?? 0.5 }, uHot, uOn, uShow, uHigh, uBend, uLie, uNow, uBreak }, side: THREE.DoubleSide, defines: o.lies ? { LIES: 1 } : {}, ...GLOW });
  return { body, edge, uCol, uHot, uOn, uShow, uHigh, uWeak, uCall, uBend, uLie, uNow, uBreak, uGone, uDead, hue(c) { uCol.value.set(...c); uHot.value.set(...HOT(c)); } };
}
