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
// How many of its edges are worth drawing when it is so many points long on the screen (they stand in the order of their lengths, and one of under four points is not seen)
export function edgesAt(f, points) { const k = f.k / 32767 * points, long = i => Math.hypot(f.A[i * 4] - f.B[i * 4], f.A[i * 4 + 1] - f.B[i * 4 + 1], f.A[i * 4 + 2] - f.B[i * 4 + 2]) * k; let a = 0, b = f.e; while (a < b) { const m = (a + b) >> 1; if (long(m) > 4) a = m + 1; else b = m; } return a; }
export function giveBack() { for (const h of held.values()) { h.fig?.body?.dispose(); h.fig?.edges?.dispose(); } held.clear(); order.length = 0; }

const BIT = 9000;
function* unpack(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), { v, i: I, e } = H; let at = 4 + n;
  const P = new Int16Array(v * 4), N = new Int8Array(v * 4), T = v > 65535 ? new Uint32Array(I) : new Uint16Array(I), A = new Int16Array(e * 4), B = new Int16Array(e * 4), two = function* (n, put) { let p = 0; for (let i = 0; i < n; i++) { const d = b[at + i] | b[at + n + i] << 8; p = (p + (d & 1 ? -((d + 1) >> 1) : d >> 1)) << 16 >> 16; put(i, p); if (i % BIT === BIT - 1) yield; } at += n * 2; }, one = function* (n, put) { let p = 0; for (let i = 0; i < n; i++) { p = (p + b[at + i]) << 24 >> 24; put(i, p); if (i % BIT === BIT - 1) yield; } at += n; };
  for (let k = 0; k < 3; k++) yield* two(v, (i, x) => { P[i * 4 + k] = x; }); for (let k = 0; k < 4; k++) yield* one(v, (i, x) => { N[i * 4 + k] = x; }); yield* one(v, (i, x) => { P[i * 4 + 3] = (x & 7) * 4096 + (x >> 3) * 256; });      // (its paint: 0 to 6 from dark to light, 7 a lamp; and in sixteenths of that which of the parts that move it belongs to, 0 none)
  { let top = 0; for (let i = 0; i < I; i++) { const d = b[at + i] | b[at + I + i] << 8; T[i] = top - d; if (!d) top++; if (i % BIT === BIT - 1) yield; } at += I * 2; }
  for (let k = 0; k < 3; k++) yield* two(e * 2, (i, x) => { (i & 1 ? B : A)[(i >> 1) * 4 + k] = x; }); yield* one(e * 2, (i, x) => { (i & 1 ? B : A)[(i >> 1) * 4 + 3] = (x >> 2) * 1024; }); if (H.moves) yield* one(e, (i, x) => { A[i * 4 + 3] += x * 64; B[i * 4 + 3] += x * 64; });      // (light in thirty-two steps, and which part)
  return { ...H, P, N, T, A, B, body: null, edges: null };
}
// The shapes for the chip, made at the first asking (kept with the figure: one that is taken off the table is there again at once). `name`s of the attributes are those of `many()` below.
const quad = g => { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
export function bodyOf(f) { if (!f.body) { const g = f.body = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f.P, 4, true)); g.setAttribute('pt', g.attributes.position); g.setAttribute('nl', new THREE.BufferAttribute(f.N, 4, true)); g.setIndex(new THREE.BufferAttribute(f.T, 1)); g.userData.kept = true; } return f.body; }
export function edgesOf(f) { if (!f.edges) { const g = f.edges = quad(new THREE.InstancedBufferGeometry()); g.setAttribute('ia', new THREE.InstancedBufferAttribute(f.A, 4, true)); g.setAttribute('ib', new THREE.InstancedBufferAttribute(f.B, 4, true)); g.instanceCount = f.e; g.userData.kept = true; } return f.edges; }
// Somebody on foot with a lantern held out before them: not out of a file. A coat, a head, an arm, the lamp.
let lamp = null; export function lampFigure() {
  if (lamp) return lamp; const V = [], N = [], T = [], put = (x, y, z, n, light, paint) => { V.push(x * 32000, y * 32000, z * 32000, paint * 4096); N.push(n[0] * 127, n[1] * 127, n[2] * 127, light * 127); return V.length / 4 - 1; };
  const ring = (y0, r0, y1, r1, n, x, z, paint, light) => { for (let i = 0; i < n; i++) { const p = [i, i + 1].map(k => k / n * Math.PI * 2), m = (p[0] + p[1]) / 2, q = [Math.cos(m), (r0 - r1) / Math.max(0.01, y1 - y0), Math.sin(m)], l = Math.hypot(...q), nn = q.map(v => v / l), o = [[p[0], r0, y0], [p[1], r0, y0], [p[0], r1, y1], [p[1], r1, y1]].map(([a, r, y]) => put(x + Math.cos(a) * r, y, z + Math.sin(a) * r, nn, light, paint)); T.push(o[0], o[2], o[1], o[1], o[2], o[3]); } };
  ring(0, 0.17, 0.62, 0.11, 6, 0, 0, 2, 0.75); ring(0.62, 0.11, 0.70, 0.03, 6, 0, 0, 3, 0.8); ring(0.68, 0.07, 0.79, 0.10, 6, 0, 0, 5, 1); ring(0.79, 0.10, 0.90, 0.01, 6, 0, 0, 4, 1); ring(0.50, 0.03, 0.57, 0.03, 3, 0.16, 0, 3, 0.8); ring(0.32, 0.06, 0.46, 0.17, 6, 0.32, 0, 7, 1); ring(0.46, 0.17, 0.62, 0.02, 6, 0.32, 0, 7, 1);
  return lamp = { v: V.length / 4, i: T.length, e: 1, k: 32767 / 32000, high: 0.9, wide: 0.4, foot: 0, weak: [], P: Int16Array.from(V), N: Int8Array.from(N), T: Uint16Array.from(T), A: new Int16Array([9600, 18600, 0, 9216]), B: new Int16Array([1600, 17600, 0, 9216]) };
}
// Several of them in one drawing: at: [[figure, x, y, z, how large, turned by], ...] in the group's own units, noses along +x; an eighth number, when it comes (uNow of `looks` says how late it is).
// each: every one of them is a part of its own (it flies: `moves` gives their middles); wake: a wake behind each, so long and wide (of its own length)
export function many(at, most = 1e9, { each = false, wake = null } = {}) {      // (most: so many edges of each at the most, the longest)
  const W = wake ? 8 : 0; let v = 0, I = 0, e = 0; for (const [f] of at) { v += f.v + W * 2; I += f.i + (W ? (W - 1) * 6 : 0); e += Math.min(f.e, most); } const P = new Float32Array(v * 4), N = new Int8Array(v * 4), T = v > 65535 ? new Uint32Array(I) : new Uint16Array(I), A = new Float32Array(e * 4), B = new Float32Array(e * 4), born = at[0].length > 6 ? new Float32Array(v) : null, bornE = born && new Float32Array(e), moves = []; let a = 0, b = 0, c = 0; const own = each && at.length <= 15;
  for (const [f, x, y, z, s, r = 0, t = 0] of at) { const E = Math.min(f.e, most), k = f.k * s / 32767, C = Math.cos(r), S = Math.sin(r), first = moves.length, spare = first + (f.moves?.length ?? 0) <= 15, put = (O, o, F, i) => { const X = F[i * 4] * k, Z = F[i * 4 + 2] * k; O[o] = X * C + Z * S + x; O[o + 1] = F[i * 4 + 1] * k + y; O[o + 2] = Z * C - X * S + z; }, whose = (w, one) => { const q = w % (one * 16) / one, m = own ? first + 1 : q && spare ? q + first : 0; return (w - q * one + m * one) / 32767; };
    if (own) moves.push([x, y + f.high * s * 0.5, z, 0, 1, 0, 3, 0, 0]); else if (f.moves && spare) for (const [X, Y, Z, p, q, w, kind, how, phase] of f.moves) moves.push([(X * C + Z * S) * s + x, Y * s + y, (Z * C - X * S) * s + z, p * C + w * S, q, w * C - p * S, kind, how, kind ? phase + first : phase - r]);
    for (let i = 0; i < f.v; i++) { put(P, (a + i) * 4, f.P, i); P[(a + i) * 4 + 3] = whose(f.P[i * 4 + 3], 256); } N.set(f.N, a * 4); if (r) for (let i = 0; i < f.v; i++) { const q = (a + i) * 4, X = f.N[i * 4], Z = f.N[i * 4 + 2]; N[q] = X * C + Z * S; N[q + 2] = Z * C - X * S; } for (let i = 0; i < f.i; i++) T[b + i] = f.T[i] + a;
    for (let i = 0; i < E; i++) { put(A, (c + i) * 4, f.A, i); put(B, (c + i) * 4, f.B, i); A[(c + i) * 4 + 3] = whose(f.A[i * 4 + 3], 64); B[(c + i) * 4 + 3] = whose(f.B[i * 4 + 3], 64); } born?.fill(t, a, a + f.v + W * 2); bornE?.fill(t, c, c + E); a += f.v; b += f.i; c += E;
    // (the wake: a strip on the water that opens out behind; its light of less than nothing says what it is, its normal where on it a corner lies)
    if (W) { for (let i = 0; i < W; i++) for (const q of [-1, 1]) { const l = i / (W - 1), X = (0.47 - l * wake[0]) * s, Z = q * (0.10 * f.wide + l * (1.3 * f.wide + wake[1])) * s, j = (a + i * 2 + (q + 1) / 2) * 4; P[j] = X * C + Z * S + x; P[j + 1] = 0.02 * s; P[j + 2] = Z * C - X * S + z; N[j] = l * 127; N[j + 1] = q * 127; N[j + 3] = -127; } for (let i = 1; i < W; i++) { const o = a + i * 2; T.set([o - 2, o - 1, o, o, o - 1, o + 1], b); b += 6; } a += W * 2; } }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.BufferAttribute(P, 4)); body.setAttribute('pt', body.attributes.position); body.setAttribute('nl', new THREE.BufferAttribute(N, 4, true)); body.setIndex(new THREE.BufferAttribute(T, 1));
  const edges = quad(new THREE.InstancedBufferGeometry()); edges.setAttribute('ia', new THREE.InstancedBufferAttribute(A, 4)); edges.setAttribute('ib', new THREE.InstancedBufferAttribute(B, 4)); edges.instanceCount = e; if (born) { body.setAttribute('born', new THREE.BufferAttribute(born, 1)); edges.setAttribute('born', new THREE.InstancedBufferAttribute(bornE, 1)); } return { body, edges, moves };
}

// ---- how they look. The body: a solid thing, dark in its own colour where the light does not reach, lit by the table under it, brighter where it turns away from the eye; a level of light runs up it, and it comes up out of the table behind one.
const MOST = 8;      // (weak places that can be lit at once: uCall how much; or, uCall less than nothing, places within so much of which it has gone dark, w: how dark)
// (what runs on a way of its own, a train, a column, a row of boats, lies along it: uBend: BENDS points of its way over all its length, uLie: where its tail is along x, one over how long it is, how large it is drawn. A shader of its own: LIES)
export const BENDS = 14;
const BEND = `uniform vec3 uBend[${BENDS}];uniform vec4 uLie;vec3 lieD;vec3 lie(vec3 p){float t=clamp((p.x-uLie.x)*uLie.y,0.,.9999)*float(${BENDS - 1});int i=int(t);vec3 a=uBend[i],b=uBend[i+1],d=b-a;d/=max(length(d),1e-6);vec3 s=vec3(-d.z,0.,d.x);s/=max(length(s),1e-6);lieD=d;return mix(a,b,t-float(i))+cross(s,d)*p.y*uLie.z+s*p.z*uLie.z;}vec3 lieN(vec3 n){vec3 s=vec3(-lieD.z,0.,lieD.x);s/=max(length(s),1e-6);return lieD*n.x+cross(s,lieD)*n.y+s*n.z;}`;
// (it breaks and falls into light: uBreak: how far that has gone, how many pieces a unit, how far they fall, how far they fly. Each piece turns about its own middle; a face that would lie across two of them is left out: vI, the same all over a face, is then not what vB.y says)
const BREAK = 'uniform vec4 uBreak;float hash3(vec3 c){return fract(sin(dot(c,vec3(12.9898,78.233,37.719)))*43758.5453);}vec3 broken(vec3 w,vec3 cw,float h,out float t){float a=fract(h*61.7),b=fract(h*137.3);t=max(0.,uBreak.x-h*.32);float q=(a-.5)*6.*t,s=sin(q),k=cos(q);vec3 x=normalize(vec3(a-.5,b-.5,h-.5)+.001),d=w-cw;d=d*k+cross(x,d)*s+x*dot(x,d)*(1.-k);return cw+d+vec3(a-.5,.10+.45*b,h-.5)*uBreak.w*(1.-exp(-t*3.))-vec3(0.,uBreak.z*t*t,0.);}';
// (what moves by itself: up to fifteen parts of it, each about a point and an axis of its own: uMvA: the point and how far round, uMvB: the axis, uMvC: where that point is now)
const MOVE = 'uniform vec4 uMvA[16];uniform vec3 uMvB[16],uMvC[16];vec3 round_(vec3 p,vec3 x,float a){float s=sin(a),c=cos(a);return p*c+cross(x,p)*s+x*dot(x,p)*(1.-c);}vec3 moved(vec3 p,float q){if(q<.5)return p;int i=int(q);return round_(p-uMvA[i].xyz,uMvB[i],uMvA[i].w)+uMvC[i];}';
const BODY_V = `
#ifdef LIES
${BEND}
#endif
${BREAK}${MOVE}
attribute vec4 nl,pt;attribute float born;uniform float uNow,uVeil,uT;uniform vec4 uWeak[${MOST}],uDead[${MOST}];uniform float uCall,uGone,uShow,uHigh;varying vec3 vW,vV;varying vec3 vN;varying float vA,vC,vH,vP;varying vec2 vB;flat varying float vI;void main(){float code=floor(pt.w*127.99609+.5),part=mod(code,16.);vP=floor(code/16.+.001);vec3 at=moved(position,part),nn=nl.xyz;if(part>.5){int i=int(part);nn=round_(nn,uMvB[i],uMvA[i].w);}vec4 w=modelMatrix*vec4(at,1.);vN=mat3(modelMatrix)*nn;
#ifdef LIES
w.xyz=lie(at);vN=lieN(nn);
#endif
if(uVeil>0.){float q=floor(w.y*70.)+floor(uT*8.)*17.,z=fract(sin(q*12.9898)*43758.5453);w.x+=(z-.5)*.05*uVeil*step(.62,fract(z*7.3));}vB=vec2(0.);vI=0.;if(uBreak.x>0.){vec3 c=floor(position*uBreak.y);float t;vB.y=hash3(c);
#ifdef LIES
vec3 cw=lie((c+.5)/uBreak.y);
#else
vec3 cw=(modelMatrix*vec4((c+.5)/uBreak.y,1.)).xyz;
#endif
w.xyz=broken(w.xyz,cw,vB.y,t);vB.x=t;vI=vB.y;}vW=w.xyz;vA=nl.w;if(nl.w<-.5)vN=nl.xyz;vH=uShow*1.08-position.y/max(uHigh,1e-4);vV=cameraPosition-vW;float c=0.;if(uCall>0.)for(int i=0;i<${MOST};i++){float d=distance(position,uWeak[i].xyz);c=max(c,1.-smoothstep(uWeak[i].w*.55,uWeak[i].w,d));}vC=c*uCall;if(uCall<0.){for(int i=0;i<${MOST};i++)if(distance(position,uWeak[i].xyz)<-uCall)vC=-uWeak[i].w;}if(uGone>0.)for(int i=0;i<${MOST};i++)if(distance(position,uDead[i].xyz)<uDead[i].w)vC=-.96;gl_Position=born>uNow?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}`;
const BODY_F = `precision highp float;varying vec3 vW;varying vec3 vN;varying float vA,vC,vH,vP;varying vec2 vB;flat varying float vI;varying vec3 vV;uniform vec3 uCol,uHot;uniform float uT,uOn,uShow,uHigh,uSolid,uVeil,uLamp,uScan,uBeat;
void main(){if(vA<-.5){float x=vN.x,y=abs(vN.y),z=max(x-.36,0.),k=(smoothstep(.62,.88,y)*(1.-smoothstep(.91,1.,y))*(.62+.38*sin(x*60.+uT*5.))*smoothstep(0.,.08,x)*.62+(1.-smoothstep(.05,.42,y))*exp(-z*6.)*step(.0001,z)*(.42+.2*sin(y*40.+x*70.+uT*6.)))*(1.-x)*(1.-x)*step(vB.x,.01);gl_FragColor=vec4(vec3(.42,1.0,1.18)*k*uOn,k*.25*uOn);return;}if(vB.x+vB.y>0.&&(abs(vI-vB.y)>.0004||vB.x>1.))discard;if(vH<0.)discard;vec3 n=normalize(vN),v=normalize(vV);float nv=dot(n,v);if(nv<0.){n=-n;nv=-nv;}float rim=1.-min(nv,1.);rim*=rim*rim;
float key=max(dot(n,vec3(-.46,.66,-.59)),0.),k2=key*key,a=vA*(vA*.75+.25),B=a*k2*k2*key*.17+rim*(.07+.30*vA),up=max(.5-.62*n.y,0.);
if(uHigh<8.){float d=1.08*uShow-vH-uScan;B+=(exp(-abs(d)*46.)*.55+max(1.+d*2.38,0.)*step(d,0.)*.05)*(.25+.75*a);if(uShow<1.)B+=exp(-vH*26.)*1.5;}
vec3 c=(uCol*(.010+a*(.045+.21*k2))+uHot*B)*(vP<6.5?.42+.27*vP:1.)+vec3(.0102,.1156,.1428)*(up*up*a);if(vP>6.5)c+=vec3(2.6,1.75,.85)*((.35+.65*a)*uLamp);
float w=fwidth(vW.y);if(w<.0022)c*=1.-(.10+.10*sin(vW.y*1650.))*min((.0022-w)*714.,1.);
if(vC>0.)c=mix(c,vec3(3.1,1.42,.34)*(.16+.62*a*(.35+.65*key)+.6*rim),vC*uBeat);else c*=1.+.9*vC;
float o=uSolid*uOn;if(vC<0.)c+=vec3(1.5,.36,.06)*-vC*a*(.045+.045*sin(uT*7.+vW.x*310.+vW.z*270.+vW.y*190.));if(vB.x>0.){float k=1.-smoothstep(.35,1.,vB.x);c=(c*(1.+1.1*exp(-vB.x*9.))+vec3(1.9,.62,.14)*(rim*.7+.16*a*(1.-key))*smoothstep(0.,.15,vB.x)+vec3(2.4,1.,.3)*smoothstep(.35,.75,vB.x)*.35)*k;o*=k;}if(uVeil>0.){float q=floor(vW.y*150.)+floor(uT*11.)*7.,z=fract(sin(q*78.233)*43758.5453),f=.55+.45*fract(sin(floor(uT*13.)*3.7)*917.3);if(z<.30*uVeil)discard;c=c*(.30+.55*z)*f+uCol*rim*.5*f;o*=.55;}gl_FragColor=vec4(c*uOn,o);}`;
const EDGE_V = '\n#ifdef LIES\n' + BEND + '\n#endif\n' + BREAK + MOVE + '\nattribute vec4 ia,ib;attribute float born;uniform float uNow;uniform vec2 uRes;uniform float uW,uPx;varying float vS,vK,vH;\n#ifdef LIES\n#define AT(q) vec4(lie(q),1.)\n#else\n#define AT(q) (modelMatrix*vec4(q,1.))\n#endif\nvoid main(){float code=floor(ia.w*511.98437+.5),part=mod(code,16.),la=floor(code/16.+.001)/31.,lb=floor(floor(ib.w*511.98437+.5)/16.+.001)/31.;vec3 A=moved(ia.xyz,part),B=moved(ib.xyz,part);vec4 a=AT(A),b=AT(B);float t=0.;if(uBreak.x>0.){vec3 c=(floor((ia.xyz+ib.xyz)*.5*uBreak.y)+.5)/uBreak.y,cw=AT(c).xyz;float h=hash3(floor((ia.xyz+ib.xyz)*.5*uBreak.y));a.xyz=broken(a.xyz,cw,h,t);b.xyz=broken(b.xyz,cw,h,t);}mat4 M=projectionMatrix*viewMatrix;a=M*a;b=M*b;vec4 p=mix(a,b,position.y);vec2 d=(b.xy/b.w-a.xy/a.w)*uRes;float l=length(d);d/=max(l,1e-4);vS=position.x;vK=mix(la,lb,position.y)*smoothstep(1.5,11.,l)*(1.-smoothstep(.3,.8,t));vH=mix(ia.y,ib.y,position.y);p.xy+=vec2(-d.y,d.x)*position.x*max(uW,uPx)/uRes*p.w;p.z-=.0012*p.w;gl_Position=born>uNow?vec4(2.,2.,2.,1.):p;}';
const EDGE_F = 'precision highp float;varying float vS,vK,vH;uniform vec3 uHot;uniform float uOn,uShow,uHigh,uBright;void main(){float e=uShow*1.08-vH/max(uHigh,1e-4);if(e<0.)discard;float a=(1.-smoothstep(.3,1.,abs(vS)))*vK*uOn;gl_FragColor=vec4(uHot*a*(uBright+2.*exp(-e*20.)*step(uShow,.999)),a*.25);}';
const HOT = c => { const m = Math.max(...c), w = c[0] === m ? [0.34, 0.19, 0.075] : [0.16, 0.24, 0.30]; return c.map((x, i) => x * 0.6 + m * w[i]); }, V3 = c => new THREE.Vector3(...c);
export function looks(col, u, o = {}) {
  const uCol = { value: V3(col) }, uHot = { value: V3(HOT(col)) }, uOn = { value: 0 }, uShow = { value: 1 }, uHigh = { value: o.high ?? 1 }, uWeak = { value: Array.from({ length: MOST }, () => new THREE.Vector4(9, 9, 9, 0.01)) }, uCall = { value: 0 }, uBend = { value: Array.from({ length: BENDS }, () => new THREE.Vector3()) }, uLie = { value: new THREE.Vector4(0, 0, 0, 0) }, uNow = { value: 1e9 }, uVeil = { value: o.veil ?? 0 }, uBreak = { value: new THREE.Vector4(0, 60, 0.1, 0.1) }, uGone = { value: 0 }, uDead = { value: Array.from({ length: MOST }, () => new THREE.Vector4(9, 9, 9, 0)) };
  const uMvA = { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uMvB = { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, 1, 0)) }, uMvC = { value: Array.from({ length: 16 }, () => new THREE.Vector3()) }, uScan = { value: 0 }, uBeat = { value: 0.72 }; let mv = [];
  const body = new THREE.ShaderMaterial({ vertexShader: BODY_V, fragmentShader: BODY_F, uniforms: { uT: u.uT, uCol, uHot, uOn, uShow, uHigh, uWeak, uCall, uBend, uLie, uNow, uVeil, uBreak, uGone, uDead, uMvA, uMvB, uMvC, uScan, uBeat, uLamp: { value: o.lamp ?? 1 }, uSolid: { value: o.solid ?? 0.93 } }, side: THREE.DoubleSide, defines: o.lies ? { LIES: 1 } : {}, ...GLOW, depthWrite: true });
  const edge = new THREE.ShaderMaterial({ vertexShader: EDGE_V, fragmentShader: EDGE_F, uniforms: { uRes: u.uRes, uPx: u.uPx, uW: { value: o.w ?? 0.6 }, uBright: { value: o.bright ?? 0.5 }, uHot, uOn, uShow, uHigh, uBend, uLie, uNow, uBreak, uMvA, uMvB, uMvC }, side: THREE.DoubleSide, defines: o.lies ? { LIES: 1 } : {}, ...GLOW });
  return { body, edge, uCol, uHot, uOn, uShow, uHigh, uWeak, uCall, uBend, uLie, uNow, uBreak, uGone, uDead, uMvA, uMvB, uMvC, get moves() { return mv; },
    // (what moves: list: [[the point, x, y, z, its axis, x, y, z, 0 spins 1 lifts 2 swings 3 flies, how, phase], ...], k: its units; turn(t): so far on)
    moving(list, k = 1) { mv = list ?? []; mv.forEach(([x, y, z, a, b, c], i) => { uMvA.value[i + 1].set(x * k, y * k, z * k, 0); uMvB.value[i + 1].set(a, b, c); uMvC.value[i + 1].set(x * k, y * k, z * k); }); },
    turn(t) { uScan.value = (t * 0.13 % 1) * 1.7 - 0.35; uBeat.value = 0.72 + 0.20 * Math.sin(t * 7); for (let i = 0; i < mv.length; i++) { const [, , , , , , kind, how, phase] = mv[i]; if (kind < 3) uMvA.value[i + 1].w = kind === 0 ? (t * how + phase) % 6.283185 : kind === 1 ? how * Math.sin(t * 0.62 + phase) : how * Math.sin(t * 1.35 + phase); } },
    hue(c) { uCol.value.set(...c); uHot.value.set(...HOT(c)); } };
}
