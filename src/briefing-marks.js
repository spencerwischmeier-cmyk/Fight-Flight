// What comes up on the hologram table (src/briefing-table.js) as it is spoken of: aircraft and ships folded out of light, the ways they come, how far a radar sees,
// what stands on the ground, a strike. Shapes and shaders only: where and when is the table's affair.
import * as THREE from 'three';
import { game } from './game.js';
import { OUTLINES } from './hangar-outlines.js';
import { GLOW, mat } from './briefing-ground.js';

// Shapes from above, nose along +x, one unit long; half of each, the other half is its mirror.
export const HALF = {
  heli: [[0.3, 0], [0.22, 0.09], [0.02, 0.11], [-0.04, 0.34], [-0.1, 0.34], [-0.13, 0.07], [-0.46, 0.02], [-0.5, 0.11], [-0.57, 0.11], [-0.57, 0]],
  fighter: [[0.5, 0], [0.2, 0.05], [0.08, 0.09], [-0.2, 0.37], [-0.31, 0.37], [-0.25, 0.1], [-0.38, 0.2], [-0.47, 0.2], [-0.42, 0.04]],
  ace: [[0.54, 0], [0.24, 0.04], [0.17, 0.15], [0.1, 0.15], [0.07, 0.07], [-0.05, 0.12], [-0.34, 0.42], [-0.44, 0.42], [-0.34, 0.13], [-0.46, 0.08]],
  drone: [[0.46, 0], [-0.3, 0.42], [-0.4, 0.38], [-0.18, 0]],
  bomber: [[0.5, 0], [0.45, 0.04], [0.17, 0.06], [-0.05, 0.64], [-0.15, 0.64], [-0.07, 0.06], [-0.36, 0.045], [-0.46, 0.22], [-0.54, 0.22], [-0.48, 0]],
  transport: [[0.5, 0], [0.46, 0.05], [0.14, 0.07], [0.08, 0.58], [-0.05, 0.58], [-0.07, 0.07], [-0.36, 0.05], [-0.4, 0.23], [-0.5, 0.23], [-0.48, 0]],
  gunship: [[0.48, 0], [0.4, 0.09], [0.1, 0.11], [0.07, 0.42], [-0.08, 0.42], [-0.1, 0.1], [-0.46, 0.04], [-0.5, 0.15], [-0.56, 0.15], [-0.54, 0]],
  fort: [[0.34, 0], [0.26, 0.1], [0.06, 0.2], [-0.12, 0.56], [-0.27, 0.56], [-0.2, 0.2], [-0.33, 0.13], [-0.38, 0]],
  warship: [[0.5, 0], [0.32, 0.05], [0.1, 0.07], [-0.44, 0.065], [-0.5, 0.05], [-0.5, 0]], cargo: [[0.5, 0], [0.42, 0.07], [0.3, 0.09], [-0.46, 0.09], [-0.5, 0.06], [-0.5, 0]],
  cruiser: [[0.5, 0], [0.34, 0.045], [0.12, 0.075], [-0.1, 0.085], [-0.42, 0.075], [-0.5, 0.05], [-0.5, 0]], sub: [[0.5, 0], [0.42, 0.045], [0.25, 0.06], [-0.2, 0.055], [-0.4, 0.03], [-0.43, 0.1], [-0.48, 0.1], [-0.5, 0]],
  skimmer: [[0.38, 0], [0.33, 0.035], [0.16, 0.04], [0.16, 0.15], [0.5, 0.18], [0.46, 0.21], [0.1, 0.225], [-0.03, 0.5], [-0.16, 0.5], [-0.17, 0.22], [-0.4, 0.21], [-0.42, 0.36], [-0.5, 0.36], [-0.48, 0.17], [-0.23, 0.15], [-0.24, 0]],
  winged: [[0.5, 0], [0.4, 0.05], [0.05, 0.06], [-0.05, 0.32], [-0.14, 0.32], [-0.12, 0.06], [-0.4, 0.05], [-0.46, 0.16], [-0.52, 0.16], [-0.5, 0]],
};
const SIZE = { bomber: 1.35, transport: 1.35, gunship: 1.05, skimmer: 1.4, fort: 2.5, cruiser: 2.1, warship: 1.5, cargo: 1.5, sub: 1.9, drone: 0.62, winged: 0.7, ace: 1.1 };      // (against a fighter's)
function around(h) { const up = h.filter(p => p[1] > 0), a = [...h]; for (let i = up.length - 1; i >= 0; i--) a.push([up[i][0], -up[i][1]]); return a; }
const mine = () => jet(game.progress?.selected?.jet);
function jet(id) {                             // one of the hangar's aircraft, from its outlines (50 by 38, nose to the right)
  const d = OUTLINES[id]; if (!d) return around(HALF.fighter);
  const n = d.match(/-?\d*\.?\d+/g).map(Number), out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([(n[i] - 25) / 48, (n[i + 1] - 19) / 48]);
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.02);
}

const V = THREE.Vector3;
export const COLOUR = { foe: [2.3, 0.30, 0.17], friend: [0.28, 1.05, 2.4], me: [0.5, 1.75, 2.9], goal: [2.5, 1.22, 0.32], '': [0.8, 1.45, 1.65] };
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, tint = c => new V(...c);

// A line drawn so many points wide on the screen, dashed or whole, that grows along its length; several at once are one drawing.
const RIB_V = 'attribute vec3 pa,pb;attribute vec2 e;uniform vec2 uRes;uniform float uW,uPx;varying float vA;varying float vS;void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(pa,1.),b=projectionMatrix*modelViewMatrix*vec4(position,1.),c=projectionMatrix*modelViewMatrix*vec4(pb,1.);vec2 d=(c.xy/c.w-a.xy/a.w)*uRes;d/=max(length(d),1e-4);vA=e.y;vS=e.x;b.xy+=vec2(-d.y,d.x)*e.x*max(uW,uPx)/uRes*b.w;gl_Position=b;}';
// (behind what flies along it the way is one bright unbroken line, a wake that goes over into the dashes; what is still to be flown is fainter)
const RIB_F = 'precision highp float;varying float vA;varying float vS;uniform vec3 uCol;uniform float uShow,uDash,uT,uLen,uOn,uRun;void main(){if(vA>uShow*uLen)discard;float f=fract(vA/max(uDash,1e-4)-uT*.55),d=uDash>0.?smoothstep(0.,.08,f)*smoothstep(.62,.54,f):1.;float head=uShow<1.?exp(-(uShow*uLen-vA)*30.):0.,back=uRun*uLen-vA,run=uRun>=0.?exp(-max(back,0.)*7.)*step(0.,back):0.,to=uRun>=0.&&back<0.?.62:1.;float a=(1.-smoothstep(.4,1.,abs(vS)))*(mix(d,1.,min(1.,run*1.25))*(.6+1.1*run*run+.2*run)*to+head)*uOn;gl_FragColor=vec4(uCol*a*(1.+1.6*head+.9*run),a*.45);}';
export function ribbons(lists, col, u, { w = 2.2, dash = 0, closed = false } = {}) {
  let n = 0; for (const p of lists) n += p.length + (closed ? 1 : 0); const P = new Float32Array(n * 6), A = new Float32Array(n * 6), B = new Float32Array(n * 6), E = new Float32Array(n * 4), I = []; let v = 0, most = 0;
  for (const pts of lists) { const p = closed ? [...pts, pts[0]] : pts, m = p.length; let len = 0;
    for (let i = 0; i < m; i++) { if (i) len += p[i].distanceTo(p[i - 1]); const a = i ? p[i - 1] : closed ? p[m - 2] : p[0], b = i < m - 1 ? p[i + 1] : closed ? p[1] : p[m - 1];
      for (let s = 0; s < 2; s++, v++) { p[i].toArray(P, v * 3); a.toArray(A, v * 3); b.toArray(B, v * 3); E[v * 2] = s ? 1 : -1; E[v * 2 + 1] = len; } if (i) I.push(v - 4, v - 3, v - 2, v - 2, v - 3, v - 1); }
    most = Math.max(most, len); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('pa', new THREE.BufferAttribute(A, 3)); g.setAttribute('pb', new THREE.BufferAttribute(B, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: RIB_V, fragmentShader: RIB_F, side: THREE.DoubleSide, uniforms: { uRes: u.uRes, uPx: u.uPx, uW: { value: w }, uCol: { value: tint(col) }, uShow: { value: 1 }, uDash: { value: dash }, uT: u.uT, uLen: { value: most || 1 }, uOn: { value: 1 }, uRun: { value: -1 } }, ...GLOW }));
  m.frustumCulled = false; m.renderOrder = 10; return m;
}
const flat = (frag, col, u, more = {}, o = {}) => mat(frag, { uT: u.uT, uCol: { value: tint(col) }, uOn: { value: 0 }, ...more }, { ...GLOW, side: THREE.DoubleSide, ...o });
// a body of folded light: each facet by the way it faces, its edge toward the eye brighter
const HULL = 'uniform vec3 uCol;uniform float uOn;void main(){vec3 n=cross(dFdx(vW)*99.,dFdy(vW)*99.);n/=max(length(n),1e-9);if(dot(n,cameraPosition-vW)<0.)n=-n;float l=clamp(dot(n,normalize(vec3(-.55,.62,-.5))),0.,1.);float scan=.86+.14*sin(vW.y*900.-uT*5.);gl_FragColor=vec4(uCol*(.055+.50*l*l)*scan*uOn,.84*uOn);}';
const DOME = 'uniform vec3 uCol;uniform float uOn,uBeam,uDim;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float f=pow(clamp(1.-abs(dot(n,v)),0.,1.),2.6),g=max(line(vU.x*24.,.0),line(vU.y*6.,.0));if(vU.y<1.-uOn)discard;float a=fract(vU.x+uT*.16),b=uBeam*(pow(a,14.)*.34+smoothstep(.988,1.,a)*.5);float foot=smoothstep(.10,0.,1.-vU.y);gl_FragColor=vec4(uCol*(f*.082+g*.034+.003+b*(.35+.65*vU.y)*.8+foot*.03)*uOn*uDim,(f*.05+.008+b*.08)*uOn*uDim);}';
const RING = 'uniform vec3 uCol;uniform float uOn,uPulse,uFill;void main(){float r=length(vU-.5)*2.;if(r>1.)discard;float w=fwidth(r);float a=1.-smoothstep(w*.7,w*1.9,abs(r-.95));float p=uPulse<0.?fract(uT*.32):min(uPulse,1.);float b=(1.-smoothstep(w*.6,w*2.2,abs(r-p*.95)))*(1.-p)*.45;float an=atan(vU.y-.5,vU.x-.5)/6.2831853;float c=(1.-smoothstep(w*1.2,w*2.4,abs(r-.89)))*step(.72,fract(an*4.+uT*.035)),t=line(an*72.,.3)*step(.91,r)*step(r,.94)*.7;float k=a+b+c+t+uFill*smoothstep(.3,.95,r);gl_FragColor=vec4(uCol*k*.78*uOn,.3*k*uOn);}';
const SITE = 'uniform vec3 uCol;uniform float uOn,uHurt;void main(){vec3 n=normalize(vN);float l=clamp(n.x*-.45+n.y*.62+n.z*-.4+.15,0.,1.),live=1.-uHurt*.82;gl_FragColor=vec4(uCol*(.16+.8*l)*(.88+.12*sin(uT*4.))*live*uOn,.92*uOn);}';
const BURST = 'uniform vec3 uCol;uniform float uOn,uAge;void main(){vec2 p=(vU-.5)*2.;float r=length(p);if(r>1.)discard;float a=uAge,e=1.-pow(1.-min(a,1.),3.),w=.05+.10*a;float g=(r-e*.86)/w,ring=exp(-g*g)*(1.-a);float an=atan(p.y,p.x);float ray=pow(max(.5+.5*sin(an*9.+sin(an*4.)*2.),0.),10.)*smoothstep(e,e*.35,r)*(1.-a);float core=exp(-r*r*(18.+90.*a))*max(0.,1.-a*1.6)*2.4;vec3 c=mix(uCol,vec3(2.6,2.2,1.6),core/(1.+core));gl_FragColor=vec4(c*(ring*.9+ray*.7+core)*uOn,(ring+core)*.4*uOn);}';

// A storm: five sheets of turning cloud one over another, lit from above and, now and then, from within.
const STORM = 'uniform vec3 uCol;uniform float uOn,uFlash;void main(){vec2 q=(vU-.5)*2.;float r=length(q);if(r>1.)discard;float k=vN.x,a=uT*.085+r*2.9+k*.35,c=cos(a),s=sin(a);vec2 p=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*2.7+k*1.9;float w=fbm(p+vec2(uT*.02,0.)),d=smoothstep(.27+.20*r*r+.07*k,.60,w+.10*(1.-r))*smoothstep(1.,.55,r)*smoothstep(.03,.13,r);float up=smoothstep(.36,.74,w);vec3 col=mix(vec3(.010,.036,.048),vec3(.13,.31,.37),up*(.25+.75*k*k));float n=ns(vec2(floor(uT*2.3),k*3.)),f=uFlash*exp(-dot(q-vec2(n-.5,.5-n*.8)*.8,q-vec2(n-.5,.5-n*.8)*.8)*7.);col+=vec3(.75,1.05,1.25)*f*(1.-.4*k);float al=d*.55*uOn;gl_FragColor=vec4(col*d*uOn*.9,al);}';
export function stormOf(r, u) {
  const P = [], N = [], U = [], I = [], L = 5; for (let i = 0; i < L; i++) { const w = r * (0.86 + 0.14 * Math.sin(i * 1.9 + 1)), y = i * 0.017; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(x * w, y, z * w); N.push(i / (L - 1), 0, 0); U.push(x * 0.5 + 0.5, z * 0.5 + 0.5); } I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, flat(STORM, [1, 1, 1], u, { uFlash: u.uFlash })); m.renderOrder = 8; return m;
}

// Searchlights: all of a harbour's lamps in one drawing, each a cone of light that sweeps to and fro over the water, and the pool it makes there. l: [{ x, y, z (on the table), to: which way it looks (radians round), r: how far, dies }]
const LAMP_V = 'attribute vec4 lamp;attribute vec4 how;uniform float uT;varying vec2 vU;varying float vG;varying float vF;void main(){float a=how.x+sin(uT*how.y+how.x*3.)*.62,s=sin(a),c=cos(a);vec3 p=vec3(position.x*c+position.z*s,position.y,-position.x*s+position.z*c);vU=uv;vG=how.z;vF=how.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(lamp.xyz+p,1.);}';
const LAMP_F = 'precision highp float;varying vec2 vU;varying float vG;varying float vF;uniform vec3 uCol;uniform float uOn,uDark;void main(){float on=uOn*(1.-vG*uDark);float k;if(vF<.5){float e=1.-abs(vU.y*2.-1.);k=.34*pow(max(1.-vU.x,0.),1.4)*smoothstep(0.,.5,e)+.035*smoothstep(0.,.3,e);}else if(vF<1.5){float r=length(vU-.5)*2.;k=pow(max(1.-r,0.),1.3)*.95+(1.-smoothstep(.0,.05,abs(r-.86)))*.10*(1.-r*.5);}else{float r=length(vU-.5)*2.;k=exp(-r*r*9.)*2.6;}gl_FragColor=vec4(uCol*k*on,k*on*.12);}';
export function lampsOf(l, col, u) {
  const P = [], U = [], L = [], H = [], I = [], put = (q, x, y, z, a, b, kind, i) => { P.push(x, y, z); U.push(a, b); L.push(q.x, q.y, q.z, 0); H.push(q.to, 0.42 + (i * 0.37 % 1) * 0.22, q.dies ? 1 : 0, kind); return P.length / 3 - 1; };
  l.forEach((q, i) => { const w = q.r * 0.15, y0 = 0.0035 - q.y;      // (from the lamp to a pool on the water; +x is where it looks)
    for (const [a, b] of [[-w, w]]) { const v = [put(q, 0, 0, 0, 0, 0, 0, i), put(q, 0, 0, 0, 0, 1, 0, i), put(q, q.r, y0, a, 1, 0, 0, i), put(q, q.r, y0, b, 1, 1, 0, i)]; I.push(v[0], v[2], v[1], v[1], v[2], v[3]); }
    { const v = [put(q, 0, 0, 0, 0, 0, 0, i), put(q, 0, 0, 0, 0, 1, 0, i), put(q, q.r * 1.05, y0, 0, 1, 0, 0, i), put(q, q.r * 0.96, y0 + w * 0.9, 0, 1, 1, 0, i)]; I.push(v[0], v[2], v[1], v[1], v[2], v[3]); }
    const disc = (x, y, rx, rz, kind) => { const v = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => put(q, x + a * rx, y, b * rz, a * 0.5 + 0.5, b * 0.5 + 0.5, kind, i)); I.push(v[0], v[2], v[1], v[1], v[2], v[3]); }; disc(q.r, y0, w * 1.5, w * 1.1, 1); disc(0, 0.002, 0.016, 0.016, 2); });
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['uv', U, 2], ['lamp', L, 4], ['how', H, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: LAMP_V, fragmentShader: LAMP_F, uniforms: { uT: u.uT, uCol: { value: tint(col) }, uOn: { value: 0 }, uDark: { value: 0 } }, side: THREE.DoubleSide, ...GLOW })); m.frustumCulled = false; m.renderOrder = 8; return m;
}

// The programs above, each once, out of sight: compiled while the menu stands there and not as Sundial speaks.
export function warmers(u) {
  const g = new THREE.Group(), one = new THREE.PlaneGeometry(0.01, 0.01); g.visible = false; const c = COLOUR.foe;
  g.add(new THREE.Mesh(one, flat(HULL, c, u, {}, { depthWrite: true })), new THREE.Mesh(one, flat(DOME, c, u, { uBeam: { value: 0 }, uDim: { value: 1 } })), new THREE.Mesh(one, flat(RING, c, u, { uPulse: { value: -1 }, uFill: { value: 0 } })), new THREE.Mesh(one, flat(SITE, c, u, { uHurt: { value: 0 } }, { depthWrite: true })), new THREE.Mesh(one, flat(BURST, c, u, { uAge: { value: 0 } })), new THREE.Mesh(one, flat(STORM, c, u, { uFlash: u.uFlash })), ribbons([[new V(), new V(1, 0, 0)]], c, u), lampsOf([{ x: 0, y: 0, z: 0, to: 0, r: 0.01 }], c, u));
  return g;
}

// Folded from its outline: a spine stands over the middle line, and every length of the edge runs up to it. [corners], for one of them at (x, y, z), so large.
function fold(out, edge, x, y, z, size, tall) {
  const top = q => { const t = Math.min(1, Math.max(0, (q + 0.5))); return [q * 0.86, tall * Math.sin(Math.PI * (0.12 + 0.8 * t))]; };
  const put = (a, h, b) => out.push(x + a * size, y + h * size, z + b * size);
  for (let i = 0; i < edge.length; i++) { const a = edge[i], b = edge[(i + 1) % edge.length], [ax, ah] = top(a[0]), [bx, bh] = top(b[0]); put(a[0], 0, a[1]); put(b[0], 0, b[1]); put(bx, bh, 0); put(a[0], 0, a[1]); put(bx, bh, 0); put(ax, ah, 0); }
}
// A ship: straight sides up to a deck, and on it what she is known by: houses, turrets, a mast ([from, to along her, half as wide, foot, top]).
const DECKS = {
  warship: [[-0.12, 0.10, 0.045, 0.045, 0.12], [-0.02, 0.05, 0.03, 0.12, 0.19], [0.0, 0.015, 0.008, 0.19, 0.30], [0.2, 0.27, 0.022, 0.045, 0.075], [-0.34, -0.2, 0.045, 0.045, 0.10]],
  cargo: [[-0.42, -0.28, 0.075, 0.06, 0.20], [-0.37, -0.33, 0.03, 0.20, 0.26], [-0.2, 0.0, 0.07, 0.06, 0.12], [0.04, 0.24, 0.07, 0.06, 0.10]],
  cruiser: [[-0.10, 0.12, 0.05, 0.04, 0.11], [0.0, 0.08, 0.035, 0.11, 0.2], [0.03, 0.045, 0.008, 0.2, 0.32], [0.18, 0.25, 0.028, 0.04, 0.075], [0.28, 0.34, 0.022, 0.04, 0.065], [-0.2, -0.13, 0.03, 0.04, 0.12], [-0.34, -0.26, 0.028, 0.04, 0.075]],
  sub: [[0.04, 0.2, 0.018, 0.03, 0.10]],
};
function hullOf(out, edge, x, y, z, size, kind) {
  const deck = kind === 'sub' ? 0.03 : kind === 'cargo' ? 0.06 : 0.045, put = (a, h, b) => out.push(x + a * size, y + h * size, z + b * size), quad = (a, b, c, d) => { put(...a); put(...b); put(...c); put(...a); put(...c); put(...d); };
  for (let i = 0; i < edge.length; i++) { const a = edge[i], b = edge[(i + 1) % edge.length]; quad([a[0] * 0.97, 0, a[1] * 0.8], [b[0] * 0.97, 0, b[1] * 0.8], [b[0], deck, b[1]], [a[0], deck, a[1]]); put(a[0], deck, a[1]); put(b[0], deck, b[1]); put(-0.02, deck, 0); }
  for (const [p, q, w, l, h] of DECKS[kind] ?? []) { const c = [[p, -w], [q, -w], [q, w], [p, w]]; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; quad([a[0], l, a[1]], [b[0], l, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]); } quad([p, h, -w], [q, h, -w], [q, h, w], [p, h, w]); }
}
const bare = tri => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(tri.length), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tri.length / 3 * 2), 2)); return g; };

// A flight or a convoy: all of it two drawings (its bodies, its edges), and a stem down to the sea. `way(k, out)` gives its place on its way, k 0 to 1.
export function flightOf(q, col, u, unitOf) {
  const g = new THREE.Group(), unit = unitOf * (SIZE[q.shape] ?? 1), me = q.shape === 'me', shape = me ? mine() : q.jet ? jet(q.jet) : around(HALF[q.shape] ?? HALF.fighter), ship = /ship|cargo|cruiser|sub/.test(q.shape), tri = [], edges = [];
  const ends = g.userData.ends = [], add = (edge, size, x, z, y = 0, kind = q.shape) => { ends.push(new V(x * unit, y * unit, z * unit)); if (ship) hullOf(tri, edge, x * unit, y * unit, z * unit, size, kind); else fold(tri, edge, x * unit, y * unit, z * unit, size, 0.075); const up = ship ? (kind === 'cargo' ? 0.06 : 0.045) * size : 0; edges.push(edge.map(p => new V(x * unit + p[0] * size, y * unit + up, z * unit + p[1] * size))); };
  for (let i = 0; i < q.n; i++) { if (q.swarm) add(shape, unit, Math.cos(i * 2.4) * (0.35 + 0.24 * Math.sqrt(i)) * 3, Math.sin(i * 2.4) * (0.35 + 0.24 * Math.sqrt(i)) * 3, Math.sin(i * 5.1) * 0.8); else if (ship) add(shape, unit, -i * 1.35, 0); else { const s = i - (q.n - 1) / 2; add(shape, unit, -Math.abs(s) * 0.85, s * 1.25); } }
  if (q.lead) add(around(HALF[q.lead]), unit, 1.5, 0, 0, q.lead); for (let i = 0; i < (q.with ?? 0); i++) add(around(HALF.fighter), unit * 0.85, -1, i ? 1.1 : -1.1);
  const body = new THREE.Mesh(bare(tri), flat(HULL, col, u, {}, { depthWrite: true })), edge = ribbons(edges, col, u, { w: me ? 1.5 : 1.25, closed: true }); body.renderOrder = 9; g.add(body, edge); g.userData.unit = unit;
  if (!ship && q.h > 60) { const stem = ribbons([[new V(0, 0, 0), new V(0, -1, 0)]], col, u, { w: 0.9 }); g.add(stem); g.userData.stem = stem; }
  g.userData.hue = (c, k) => { for (const m of [body, edge, g.userData.stem]) m?.material.uniforms.uCol.value.set(col[0] + (c[0] - col[0]) * k, col[1] + (c[1] - col[1]) * k, col[2] + (c[2] - col[2]) * k); };      // (some of them change sides)
  g.userData.show = k => { body.material.uniforms.uOn.value = k; edge.material.uniforms.uOn.value = k; if (g.userData.stem) g.userData.stem.material.uniforms.uOn.value = k * 0.34; };
  return g;
}
export function domeOf(r, col, u, beam) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 14, 0, Math.PI * 2, 0, Math.PI / 2), flat(DOME, col, u, { uBeam: { value: beam ? 1 : 0 }, uDim: { value: 1 } }, { side: THREE.DoubleSide })); m.scale.y = 0.6; m.renderOrder = 7; return m; }
export function ringOf(r, col, u, pulse = -1, fill = 0.03) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.1, r * 2.1).rotateX(-Math.PI / 2), flat(RING, col, u, { uPulse: { value: pulse }, uFill: { value: fill } }, { depthTest: false })); m.renderOrder = 7; return m; }
export function burstOf(r, col, u) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), flat(BURST, col, u, { uAge: { value: 1 } }, { depthTest: false })); m.renderOrder = 12; return m; }

// What stands on the ground, as itself: a gun on its mount, a launcher with its tubes up, a dish on a mast, tanks in a row. (one shape a kind, made once)
const kept = new Map();
export function siteShape(kind) {
  if (kept.has(kind)) return kept.get(kind);
  const parts = [], box = (w, h, d, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); parts.push(g); }, tube = (r, h, x, y, z, rz = 0, top = r, n = 8) => { const g = new THREE.CylinderGeometry(top, r, h, n); if (rz) g.rotateZ(rz); g.translate(x, y, z); parts.push(g); };
  if (kind === 'fuel') { for (const [x, z] of [[-0.55, -0.3], [0.55, -0.3], [0, 0.55]]) tube(0.42, 0.7, x, 0.35, z, 0, 0.42, 12); }
  else if (kind === 'radar') { box(0.7, 0.3, 0.7, 0, 0.15, 0); tube(0.10, 1.1, 0, 0.8, 0, 0, 0.06, 6); const d = new THREE.SphereGeometry(0.62, 12, 4, 0, Math.PI * 2, 0, 0.95); d.scale(1, 0.55, 1); d.rotateZ(1.25); d.translate(0.34, 1.45, 0); parts.push(d); }
  else if (kind === 'gun') { tube(0.55, 0.3, 0, 0.15, 0, 0, 0.45, 8); box(0.5, 0.35, 0.5, 0, 0.45, 0); for (const z of [-0.13, 0.13]) tube(0.05, 1.2, -0.5, 0.95, z, 0.85, 0.05, 5); }
  else { box(1.2, 0.26, 0.6, 0, 0.13, 0); for (const z of [-0.2, 0.2]) for (const y of [0, 0.3]) tube(0.12, 1.3, -0.05 - y * 0.6, 0.62 + y * 0.8, z, -0.9, 0.10, 6); }
  const n = parts.map(g => (g.index ? g.toNonIndexed() : g)), all = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of n) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } all.setAttribute(k, new THREE.BufferAttribute(a, w)); }
  all.userData.kept = true; kept.set(kind, all); return all;
}
export const siteLook = (col, u) => flat(SITE, col, u, { uHurt: { value: 0 } }, { depthWrite: true });
export { ease };
