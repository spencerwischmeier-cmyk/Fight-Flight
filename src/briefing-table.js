// The hologram table a campaign mission is briefed over: the island and the sea of the mission stand on it in light, and what Sundial
// speaks of comes up as he says it, while the eye moves from one place to the next (what, where and when: src/briefing-plan.js).
//
// It is drawn with the game's own renderer INSTEAD of the world behind the menus (main.js calls draw() while `on`), into the world's own
// picture, so the glow is the game's (post.js) and a phone has less to draw than the title gives it, not more.
import * as THREE from 'three';
import { game, on } from './game.js';
import { planOf } from './briefing-plan.js';
import { LINES as WORDS } from './mission-lines.js';
import { OUTLINES } from './hangar-outlines.js';
import { gradeFor } from './grade.js';
import { WORLD } from './island-shape.js';

const N = 208, V = THREE.Vector3, C = { foe: [2.6, 0.32, 0.2], friend: [0.3, 1.15, 2.6], me: [0.45, 1.7, 2.9], goal: [2.7, 1.35, 0.38], '': [0.9, 1.6, 1.8] };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = d => d - WORLD * Math.round(d / WORLD);

// Shapes from above, nose along +x, one unit long; half of each, the other half is its mirror.
const HALF = {
  fighter: [[0.5, 0], [0.2, 0.05], [0.08, 0.09], [-0.2, 0.37], [-0.31, 0.37], [-0.25, 0.1], [-0.38, 0.2], [-0.47, 0.2], [-0.42, 0.04]],
  ace: [[0.54, 0], [0.24, 0.04], [0.17, 0.15], [0.1, 0.15], [0.07, 0.07], [-0.05, 0.12], [-0.34, 0.42], [-0.44, 0.42], [-0.34, 0.13], [-0.46, 0.08]],
  drone: [[0.46, 0], [-0.3, 0.42], [-0.4, 0.38], [-0.18, 0]],
  bomber: [[0.5, 0], [0.45, 0.04], [0.17, 0.06], [-0.05, 0.64], [-0.15, 0.64], [-0.07, 0.06], [-0.36, 0.045], [-0.46, 0.22], [-0.54, 0.22], [-0.48, 0]],
  transport: [[0.5, 0], [0.46, 0.05], [0.14, 0.07], [0.08, 0.58], [-0.05, 0.58], [-0.07, 0.07], [-0.36, 0.05], [-0.4, 0.23], [-0.5, 0.23], [-0.48, 0]],
  gunship: [[0.48, 0], [0.4, 0.09], [0.1, 0.11], [0.07, 0.42], [-0.08, 0.42], [-0.1, 0.1], [-0.46, 0.04], [-0.5, 0.15], [-0.56, 0.15], [-0.54, 0]],
  fort: [[0.34, 0], [0.26, 0.1], [0.06, 0.2], [-0.12, 0.56], [-0.27, 0.56], [-0.2, 0.2], [-0.33, 0.13], [-0.38, 0]],
  warship: [[0.5, 0], [0.32, 0.05], [0.1, 0.07], [-0.44, 0.065], [-0.5, 0.05], [-0.5, 0]], cargo: [[0.5, 0], [0.42, 0.07], [0.3, 0.09], [-0.46, 0.09], [-0.5, 0.06], [-0.5, 0]],
  cruiser: [[0.5, 0], [0.34, 0.045], [0.12, 0.075], [-0.1, 0.085], [-0.42, 0.075], [-0.5, 0.05], [-0.5, 0]], sub: [[0.5, 0], [0.42, 0.045], [0.25, 0.06], [-0.2, 0.055], [-0.4, 0.03], [-0.43, 0.1], [-0.48, 0.1], [-0.5, 0]],
  winged: [[0.5, 0], [0.4, 0.05], [0.05, 0.06], [-0.05, 0.32], [-0.14, 0.32], [-0.12, 0.06], [-0.4, 0.05], [-0.46, 0.16], [-0.52, 0.16], [-0.5, 0]],
};
const SIZE = { bomber: 1.35, transport: 1.35, gunship: 1.05, fort: 2.5, cruiser: 2, warship: 1.05, cargo: 1.05, sub: 1.7, drone: 0.62, winged: 0.7, ace: 1.1 };      // (against a fighter's)
const whole = h => [...h, ...h.slice(0, -1).reverse().filter(p => p[1] > 0).map(p => [p[0], -p[1]]), ...(h[h.length - 1][1] > 0 ? [[h[h.length - 1][0], -h[h.length - 1][1]]] : [])].filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
function around(h) { const up = h.filter(p => p[1] > 0), a = [...h]; for (let i = up.length - 1; i >= 0; i--) a.push([up[i][0], -up[i][1]]); return a; }
function mine() {                              // his own aircraft, from the hangar's outlines (50 by 38, nose to the right)
  const d = OUTLINES[game.progress?.selected?.jet]; if (!d) return around(HALF.fighter);
  const n = d.match(/-?\d*\.?\d+/g).map(Number), out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([(n[i] - 25) / 48, (n[i + 1] - 19) / 48]);
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.02);
}

const HEAD = 'precision highp float;\nvarying vec3 vW;varying vec3 vN;varying vec2 vU;uniform float uT;\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\nfloat fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*ns(p);p=p*2.03+7.1;w*=.5;}return a;}\nfloat line(float v,float w){float d=abs(fract(v-.5)-.5),f=fwidth(v);return (1.-smoothstep(w*f,(w+1.)*f,d))*(1.-smoothstep(.25,.6,f));}\n';
const VERT = 'varying vec3 vW;varying vec3 vN;varying vec2 vU;void main(){vU=uv;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const mat = (frag, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + frag, uniforms: u, ...o });
const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };      // (colour laid on, alpha how much of what is behind it goes)

export function installTable({ renderer, world, post }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 2, 0.05, 30), T = { value: 0 }, RES = { value: new THREE.Vector2(844, 390) };
  const grade = { ...gradeFor('studio'), exposure: 1, bloom: 0.17, black: 0.004, sat: 1.04, shade: [1, 1, 1], light: [1, 1, 1], corner: 0.72, from: [0.55, 2.2] };
  let plan = null, id = null, cues = [], marks = [], clock = 0, line = -1, at = 0, dur = 1, waited = 0, spoken = false, over = false, held = 0, built = 0, last = 0, warm = false;
  const hand = { yaw: 0, pitch: 0, zoom: 0, id: null, x: 0, y: 0, two: 0, still: 9 }, eye = { at: new V(), d: 3, yaw: 0, pitch: 30 }, want = { at: new V(), d: 3, yaw: 0, pitch: 30 }, tmp = new V(), tmp2 = new V();
  const root = new THREE.Group(); scene.add(root);
  const u = { uT: T, uGrow: { value: 0 }, uPeak: { value: 400 }, uSpan: { value: 20000 }, uScan: { value: 0 }, uGoal: { value: new THREE.Vector3(9, 9, 0) }, uRed: { value: 0 }, uRise: { value: 1 }, uSky: { value: 0 }, uFlash: { value: 0 }, uCloud: { value: 0 } };

  // ---- the room, and the table in it
  const room = new THREE.Group(); scene.add(room);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 6, 48, 1, true), mat(`void main(){vec2 p=vec2(vU.x*42.,vU.y*6.);vec2 c=floor(p),f=fract(p);float seam=smoothstep(.0,.05,f.x)*smoothstep(1.,.95,f.x);
    float h=h21(c+3.),row=step(1.5,c.y)*step(c.y,3.5),scr=row*step(.62,h);vec2 q=abs(f-.5);float box=1.-smoothstep(.3,.46,max(q.x*.95,q.y*1.15));
    vec3 k=mix(vec3(.02,.075,.1),vec3(.1,.055,.02),step(.93,h));float lines=.6+.4*sin(f.y*40.+h*9.+uT*(.4+h));vec3 col=vec3(.004,.007,.010)*(.4+seam*.6)*(1.+2.*vU.y);
    col+=scr*box*k*(.35+.65*h)*lines;col+=vec3(.02,.05,.06)*exp(-abs(vU.y-.86)*90.);col+=vec3(.012,.02,.024)*exp(-abs(vU.y-.17)*40.);gl_FragColor=vec4(col,1.);}`, { uT: T }, { side: THREE.BackSide }));
  wall.position.y = 1.3; room.add(wall);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64).rotateX(-Math.PI / 2), mat('void main(){float r=length(vW.xz);vec2 g=vW.xz*1.6;float t=max(line(g.x,.4),line(g.y,.4));vec3 c=vec3(.0045,.007,.009)*(1.+.5*fbm(vW.xz*9.));c+=vec3(.02,.075,.09)*exp(-max(0.,r-1.3)*1.5);c*=1.-.5*t;gl_FragColor=vec4(c*smoothstep(7.4,3.,r),1.);}', { uT: T }));
  floor.position.y = -1.15; room.add(floor);
  const rim = new THREE.Mesh(new THREE.RingGeometry(1.012, 1.24, 128, 1).rotateX(-Math.PI / 2), mat(`void main(){float r=length(vW.xz),a=atan(vW.z,vW.x)/6.2831853;float seg=line(a*24.,1.2);vec3 c=vec3(.018,.022,.026)*(.7+.6*fbm(vec2(a*240.,r*40.)));
    c+=vec3(.05,.17,.2)*pow(clamp((1.10-r)/.09,0.,1.),2.);c*=1.-.6*seg;c+=vec3(.35,1.15,1.35)*(1.-smoothstep(.0035,.0065,abs(r-1.022)));
    float tick=line(a*180.,.8)*step(1.05,r)*step(r,1.068)+line(a*36.,1.)*step(1.05,r)*step(r,1.085);c+=vec3(.16,.42,.5)*tick;c+=vec3(1.5,.72,.2)*(1.-smoothstep(.002,.005,abs(r-1.225)))*(.35+.2*sin(uT*.8));gl_FragColor=vec4(c,1.);}`, { uT: T }));
  rim.position.y = -0.035; room.add(rim);
  const side = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.02, 0.5, 96, 1, true), mat('void main(){float s=line(vU.x*24.,1.);vec3 c=vec3(.012,.015,.018)*(.4+vU.y)*(1.-.6*s);c+=vec3(.12,.4,.48)*(1.-smoothstep(.006,.02,abs(vU.y-.72)))*(1.-s);gl_FragColor=vec4(c,1.);}', { uT: T }));
  side.position.y = -0.285; room.add(side);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.8, 0.65, 48, 1, true), mat('void main(){gl_FragColor=vec4(vec3(.006,.008,.01)*(.3+vU.y),1.);}', { uT: T })); foot.position.y = -0.83; room.add(foot);

  // ---- the sea, and the light standing over the table's edge
  const sea = new THREE.Mesh(new THREE.CircleGeometry(1.012, 128).rotateX(-Math.PI / 2), mat(`uniform float uSpan,uScan,uGrow,uRed;uniform vec3 uGoal;void main(){float r=length(vW.xz);vec2 m=vW.xz*uSpan*.5;float g=max(line(m.x/2000.,.35),line(m.y/2000.,.35)),G=max(line(m.x/10000.,.7),line(m.y/10000.,.7));
    float n=fbm(m*.0012+vec2(uT*.05,uT*.03));vec3 c=mix(vec3(.003,.017,.026),vec3(.007,.038,.052),n);c+=vec3(.012,.055,.068)*g+vec3(.03,.13,.16)*G*.7;
    c+=vec3(.04,.2,.25)*exp(-pow((r-uScan)*16.,2.))*.7;c+=vec3(.05,.22,.27)*smoothstep(.93,1.,r)*.8;float o=length(vW.xz-uGoal.xy);c+=vec3(.35,.05,.03)*uRed*smoothstep(uGoal.z*1.5,uGoal.z*.6,o)*(.6+.4*sin(uT*4.));
    c*=.94+.06*sin(gl_FragCoord.y*1.7);c*=smoothstep(0.,.25,uGrow);gl_FragColor=vec4(c,1.);}`, u));
  sea.position.y = -0.0015; root.add(sea);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.018, 0.62, 96, 1, true), mat('uniform float uGrow;void main(){float a=pow(1.-vU.y,3.)*(.55+.45*ns(vec2(vU.x*160.,uT*.35)));gl_FragColor=vec4(vec3(.03,.13,.16)*a*uGrow,0.);}', u, { ...GLOW, side: THREE.DoubleSide }));
  beam.position.y = 0.29; beam.renderOrder = 8; root.add(beam);

  // ---- the ground: a net of points, closer together about the place the mission is about; its heights are the world's own
  const land = new THREE.BufferGeometry(), pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), high = new Float32Array(N * N * 2), idx = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let j = 0, q = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx[q++] = a; idx[q++] = a + N; idx[q++] = a + 1; idx[q++] = a + 1; idx[q++] = a + N; idx[q++] = a + N + 1; }
  land.setAttribute('position', new THREE.BufferAttribute(pos, 3)); land.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); land.setAttribute('uv', new THREE.BufferAttribute(high, 2)); land.setIndex(new THREE.BufferAttribute(idx, 1));
  const ground = new THREE.Mesh(land, mat(`uniform float uPeak,uScan,uGrow,uRed;uniform vec3 uGoal;void main(){float r=length(vW.xz),h=vU.x;if(h<3.||r>1.||r>uGrow*1.15)discard;vec3 n=normalize(vN),v=normalize(cameraPosition-vW);
    float lit=clamp(dot(n,normalize(vec3(-.5,.62,-.42))),0.,1.),k=clamp(h/uPeak,0.,1.),rimmed=pow(1.-clamp(dot(n,v),0.,1.),3.);vec3 c=mix(vec3(.007,.05,.062),vec3(.035,.17,.2),k)*(.25+1.7*lit);
    float s=uPeak>900.?50.:25.;c+=vec3(.05,.23,.27)*line(h/s,.25)*.55+vec3(.16,.62,.7)*line(h/(s*5.),.5)*.75;c+=vec3(.06,.26,.31)*rimmed;c+=vec3(.3,1.05,1.2)*(1.-smoothstep(4.,16.,h))*.8;
    c+=vec3(.12,.55,.65)*exp(-pow((r-uScan)*16.,2.))*.8;c+=vec3(.4,1.5,1.7)*smoothstep(uGrow*1.15-.05,uGrow*1.15,r)*step(uGrow,.98);
    float o=length(vW.xz-uGoal.xy);c=mix(c,c*vec3(1.9,.5,.4)+vec3(.05,0.,0.),uRed*smoothstep(uGoal.z*1.5,uGoal.z*.7,o)*.8);c*=.95+.05*sin(gl_FragCoord.y*1.7+uT*3.);gl_FragColor=vec4(c,1.);}`, u, { side: THREE.DoubleSide }));
  ground.frustumCulled = false; root.add(ground);
  const cloud = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), mat('uniform float uCloud,uFlash,uGrow;void main(){float r=length(vW.xz);vec2 p=vW.xz*3.4+vec2(uT*.02,uT*.008);float d=smoothstep(.46,.82,fbm(p+fbm(p*1.7)))*smoothstep(1.,.72,r);float f=uFlash*smoothstep(.32,0.,length(vW.xz-vec2(.1,-.12)));gl_FragColor=vec4((vec3(.05,.12,.15)*(.6+.6*d)+vec3(.9,1.3,1.5)*f)*d*uCloud*uGrow,d*.34*uCloud*uGrow);}', u, { ...GLOW, side: THREE.DoubleSide }));
  cloud.renderOrder = 6; root.add(cloud);

  // Ribbons: a line drawn so many points wide on the screen, dashed or whole, that grows along its length.
  const RIB_V = 'attribute vec3 pa,pb;attribute vec2 e;uniform vec2 uRes;uniform float uW;varying float vA;varying float vS;void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(pa,1.),b=projectionMatrix*modelViewMatrix*vec4(position,1.),c=projectionMatrix*modelViewMatrix*vec4(pb,1.);vec2 d=(c.xy/c.w-a.xy/a.w)*uRes;d/=max(length(d),1e-4);vA=e.y;vS=e.x;b.xy+=vec2(-d.y,d.x)*e.x*uW/uRes*b.w;gl_Position=b;}';
  const RIB_F = 'precision highp float;varying float vA;varying float vS;uniform vec3 uCol;uniform float uShow,uDash,uT,uLen,uOn;void main(){if(vA>uShow*uLen)discard;float d=uDash>0.?smoothstep(.0,.06,.62-fract(vA/uDash-uT*.55)):1.;float head=uShow<1.?exp(-(uShow*uLen-vA)*30.):0.;float a=(1.-smoothstep(.45,1.,abs(vS)))*(d+head)*uOn;gl_FragColor=vec4(uCol*a*(1.+2.*head),a*.5);}';
  function ribbon(pts, col, { w = 2.2, dash = 0, closed = false } = {}) {
    const p = closed ? [...pts, pts[0]] : pts, n = p.length, P = new Float32Array(n * 6), A = new Float32Array(n * 6), B = new Float32Array(n * 6), E = new Float32Array(n * 4), I = []; let len = 0;
    for (let i = 0; i < n; i++) {
      if (i) len += p[i].distanceTo(p[i - 1]);
      const a = i ? p[i - 1] : closed ? p[n - 2] : p[0], b = i < n - 1 ? p[i + 1] : closed ? p[1] : p[n - 1];
      for (let s = 0; s < 2; s++) { const k = i * 2 + s; p[i].toArray(P, k * 3); a.toArray(A, k * 3); b.toArray(B, k * 3); E[k * 2] = s ? 1 : -1; E[k * 2 + 1] = len; }
      if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('pa', new THREE.BufferAttribute(A, 3)); g.setAttribute('pb', new THREE.BufferAttribute(B, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: RIB_V, fragmentShader: RIB_F, side: THREE.DoubleSide, uniforms: { uRes: RES, uW: { value: w }, uCol: { value: new V(...col) }, uShow: { value: 0 }, uDash: { value: dash }, uT: T, uLen: { value: len }, uOn: { value: 1 } }, ...GLOW }));
    m.frustumCulled = false; m.renderOrder = 10; return m;
  }
  const flat = (frag, col, more = {}) => mat(frag, { uT: T, uCol: { value: new V(...col) }, uOn: { value: 0 }, ...more }, { ...GLOW, side: THREE.DoubleSide });
  const SOLID = 'uniform vec3 uCol;uniform float uOn;void main(){gl_FragColor=vec4(uCol*(.34+.1*sin(uT*3.))*uOn,.75*uOn);}';
  const DOME = 'uniform vec3 uCol;uniform float uOn;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(n,v)),2.2),g=max(line(vU.x*24.,.5),line(vU.y*8.,.5));if(vU.y<uOn*-0.+1.-uOn)discard;gl_FragColor=vec4(uCol*(f*.24+g*.075+.01)*uOn,(f*.16+.02)*uOn);}';
  const RING = 'uniform vec3 uCol;uniform float uOn;void main(){float r=length(vU-.5)*2.,p=fract(uT*.45);float w=fwidth(r);float a=1.-smoothstep(w*1.2,w*2.6,abs(r-.94));float b=(1.-smoothstep(w,w*3.,abs(r-p*.94)))*(1.-p)*.8;float an=atan(vU.y-.5,vU.x-.5);float c=(1.-smoothstep(.03,.05,abs(r-.86)))*step(.5,fract(an/6.2831853*4.+uT*.05));if(r>1.)discard;float k=a+b+c*.35+.05*smoothstep(.2,.94,r);gl_FragColor=vec4(uCol*k*uOn,.4*k*uOn);}';

  // ---- places on the table
  const K = () => 2 / plan.span, place = (x, z, h = 0, o = new V()) => o.set(wrap(x - plan.centre[0]) * K(), h * K() * u.uRise.value, wrap(z - plan.centre[1]) * K());
  const sky = (x, z, h, o) => { const v = place(x, z, h, o); v.y = 0.2 * (1 - Math.exp(-v.y / 0.2)); return v; };      // (what flies: the high ones drawn in, or they would stand over everything)
  const heightAt = (x, z) => game.scenery?.heightAt?.(((x % WORLD) + WORLD) % WORLD, ((z % WORLD) + WORLD) % WORLD) ?? 0;
  const net = (k, g) => { const s = k < 0 ? -1 : 1, a = Math.abs(k), room = s < 0 ? 1 + g : 1 - g; return g + s * room * (0.3 * a + 0.7 * a * a * a); };      // -1..1 to the table's edges, close-set about g
  let gx = 0, gz = 0;
  function rows(n) {                           // so many rows of the ground a frame: the first press shows the table at once
    const k = K(), S = plan.span / 2;
    for (let e = Math.min(N, built + n); built < e; built++) {
      const z = net(built / (N - 1) * 2 - 1, gz);
      for (let i = 0; i < N; i++) { const x = net(i / (N - 1) * 2 - 1, gx), q = built * N + i, h = x * x + z * z > 1.05 ? 0 : heightAt(plan.centre[0] + x * S, plan.centre[1] + z * S); pos[q * 3] = x; pos[q * 3 + 1] = h * k * u.uRise.value; pos[q * 3 + 2] = z; high[q * 2] = h; }
    }
    if (built < N) return;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {      // (which way each point faces, by its neighbours)
      const a = (j * N + Math.max(0, i - 1)) * 3, b = (j * N + Math.min(N - 1, i + 1)) * 3, c = (Math.max(0, j - 1) * N + i) * 3, d = (Math.min(N - 1, j + 1) * N + i) * 3, q = (j * N + i) * 3;
      const x = -(pos[b + 1] - pos[a + 1]) / (pos[b] - pos[a]), z = -(pos[d + 1] - pos[c + 1]) / (pos[d + 2] - pos[c + 2]), l = 1 / Math.hypot(x, 1, z); nor[q] = x * l; nor[q + 1] = l; nor[q + 2] = z * l;
    }
    for (const a of ['position', 'normal', 'uv']) land.attributes[a].needsUpdate = true;
  }

  // ---- the page's part of it: the words over the table
  const D = document, page = D.getElementById('mission-brief'), tags = D.getElementById('holo-tags'), cap = D.getElementById('br-cap'), skip = D.getElementById('br-skip'), steps = D.getElementById('br-plan');
  function tag(text, side) { const b = D.createElement('b'); b.className = side || 'word'; b.textContent = text; b.style.opacity = 0; tags?.append(b); return b; }

  // ---- a cue comes up
  function units(q, side, seed) {
    const g = new THREE.Group(), col = C[side] ?? C[''], unit = 0.074 * (SIZE[q.shape] ?? 1), me = q.shape === 'me', shape = me ? mine() : around(HALF[q.shape] ?? HALF.fighter), fills = [];
    const s = new THREE.Shape(shape.map(p => new THREE.Vector2(p[0], -p[1]))), geo = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), body = flat(SOLID, col), edge = shape.map(p => new V(p[0], 0, p[1]));
    const a = sky(...q.at, q.h), b = sky(...q.to, q.h), dir = Math.atan2(-(b.z - a.z), b.x - a.x), ship = /ship|cargo|cruiser|sub/.test(q.shape);
    const spots = []; for (let i = 0; i < q.n; i++) spots.push(q.swarm ? [Math.cos(i * 2.4) * (0.35 + 0.24 * Math.sqrt(i)) * 3, Math.sin(i * 2.4) * (0.35 + 0.24 * Math.sqrt(i)) * 3, Math.sin(i * 5.1) * 0.5] : ship ? [-i * 1.35, 0, 0] : [-Math.abs(i - (q.n - 1) / 2) * 0.85, (i - (q.n - 1) / 2) * 1.25, 0]);
    const add = (geometry, line, size, x, z, y) => { const h = new THREE.Group(); h.position.set(x * unit, y * unit, z * unit); h.scale.setScalar(size); const f = new THREE.Mesh(geometry, body), o = ribbon(line, col, { w: 1.5, closed: true }); f.renderOrder = 9; o.material.uniforms.uShow.value = 1; h.add(f, o); fills.push(o.material); g.add(h); return h; };
    const each = spots.map(p => add(geo, edge, unit, p[0], p[1], p[2]));
    if (q.lead) { const L = around(HALF[q.lead]), G2 = new THREE.ShapeGeometry(new THREE.Shape(L.map(p => new THREE.Vector2(p[0], -p[1])))).rotateX(-Math.PI / 2); each.push(add(G2, L.map(p => new V(p[0], 0, p[1])), unit, 1.5, 0, 0)); }
    if (q.with) for (let i = 0; i < q.with; i++) { const L = around(HALF.fighter), G2 = new THREE.ShapeGeometry(new THREE.Shape(L.map(p => new THREE.Vector2(p[0], -p[1])))).rotateX(-Math.PI / 2); each.push(add(G2, L.map(p => new V(p[0], 0, p[1])), unit * 0.85, -1, i ? 1.1 : -1.1, 0)); }
    g.position.copy(a); g.rotation.y = dir;
    let stem = null; if (q.h > 60) { stem = ribbon([new V(0, 0, 0), new V(0, -a.y, 0)], col, { w: 1.1 }); stem.material.uniforms.uShow.value = 1; g.add(stem); }
    return { g, set(k, age) { body.uniforms.uOn.value = k; for (const f of fills) f.uniforms.uOn.value = k; if (stem) stem.material.uniforms.uOn.value = k * 0.45;
      const go = q.swarm ? 0 : 0.1 * (1 - Math.exp(-age * 0.05)) + (me ? 0.015 : 0); g.position.lerpVectors(a, b, go * 2.2); if (q.swarm) { g.rotation.y = age * 0.12; } else if (!ship) g.position.y = a.y + Math.sin(age * 0.9 + seed) * 0.0025; const pop = 1 + 0.5 * Math.pow(1 - k, 2); g.scale.setScalar(pop); }, top: g, lift: unit * 0.45 };
  }
  function bring(c, i) {
    const m = { c, age: 0, parts: [], tags: [], side: c.side ?? '' }, col = C[m.side] ?? C[''];
    if (c.path) { const h = c.h ?? 0, P = c.path.map(q => (h > 400 ? sky : place)(q[0], q[1], h ? Math.max(h, heightAt(q[0], q[1]) * (h < 400 ? 0 : 1) + (h < 400 ? 0 : 150)) : 8)), smooth = P.length > 2 ? new THREE.CatmullRomCurve3(P, false, 'centripetal').getPoints(Math.min(160, P.length * 14)) : P; const r = ribbon(smooth, col, { w: 1.9, dash: 0.045 }); root.add(r); m.parts.push({ set: (k, age) => { r.material.uniforms.uShow.value = ease(age / 1.5); r.material.uniforms.uOn.value = k * 0.9; }, g: r }); }
    if (c.units) { const p = units(c.units, m.side, i); root.add(p.g); m.parts.push(p); if (c.units.name) m.tags.push({ el: tag(c.units.name, m.side), on: p.g, up: p.lift }); }
    if (c.ring) { const r = c.ring.r * K(), g = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.12, r * 2.12).rotateX(-Math.PI / 2), flat(RING, col)); place(c.ring.at[0], c.ring.at[1], 0, g.position); g.position.y = 0.004; g.renderOrder = 7; g.material.depthTest = false; root.add(g);
      m.parts.push({ g, set: k => { g.material.uniforms.uOn.value = k; g.scale.setScalar(0.6 + 0.4 * k); if (m.side === 'foe') { u.uRed.value = Math.max(u.uRed.value, k); u.uGoal.value.set(g.position.x, g.position.z, r); } } });
      if (c.ring.name) { const y = place(c.ring.at[0], c.ring.at[1], heightAt(c.ring.at[0], c.ring.at[1])); y.y = Math.max(y.y, 0.05) + 0.05; m.tags.push({ el: tag(c.ring.name, m.side), at: y }); } }
    if (c.dome) { const r = c.dome.r * K(), g = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), flat(DOME, col)); place(c.dome.at[0], c.dome.at[1], heightAt(c.dome.at[0], c.dome.at[1]) * 0.6, g.position); g.scale.y = 0.62; g.renderOrder = 7; root.add(g); m.parts.push({ g, set: k => { g.material.uniforms.uOn.value = k; } }); if (c.dome.name) m.tags.push({ el: tag(c.dome.name, m.side), at: g.position.clone().setY(g.position.y + r * 0.66) }); }
    if (c.sites) { const mid = new V(); for (const [kind, x, z] of c.sites) {
      const s = kind === 'fuel' ? 0.011 : 0.013, geo = kind === 'fuel' ? new THREE.CylinderGeometry(s, s, s * 1.6, 10) : kind === 'radar' ? new THREE.ConeGeometry(s, s * 3.4, 4) : new THREE.ConeGeometry(s * 1.1, s * 2, kind === 'gun' ? 3 : 6), g = new THREE.Mesh(geo, flat('uniform vec3 uCol;uniform float uOn;void main(){vec3 n=normalize(vN);gl_FragColor=vec4(uCol*(.25+.75*clamp(n.x*.5+n.y*.6+.2,0.,1.))*(.8+.2*sin(uT*5.))*uOn,.9*uOn);}', col));
      place(x, z, heightAt(x, z), g.position); g.position.y += s * 1.4; mid.add(g.position); g.renderOrder = 9; root.add(g); m.parts.push({ g, set: (k, age) => { g.material.uniforms.uOn.value = k; g.scale.y = ease(age * 2.2); } }); }
      if (c.name) { mid.divideScalar(c.sites.length || 1); mid.y += 0.055; m.tags.push({ el: tag(c.name, m.side), at: mid }); } }
    if (c.note) { const p = sky(c.at[0], c.at[1], c.h ?? 0); p.y += 0.05; m.tags.push({ el: tag(c.note, m.side), at: p }); }
    if (c.look) { place(c.look.at[0], c.look.at[1], 0, want.at); want.d = c.look.d; want.yaw = c.look.yaw ?? want.yaw; want.pitch = c.look.pitch ?? 31; }
    marks.push(m);
    if (i > 0 && (c.units || c.ring || c.sites || c.dome)) game.sound?.ui?.('ui-move');
  }
  function clear() { for (const m of marks) for (const p of m.parts) { root.remove(p.g); p.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); } marks = []; if (tags) tags.textContent = ''; u.uRed.value = 0; u.uGoal.value.set(9, 9, 1); }

  // ---- opening it for a mission, and following the words
  function open(m) {
    const isle = m.goal && (game.scenery?.islands?.find?.(i => i.name === m.goal.island)), base = game.scenery?.base, spot = m.goal?.town ?? (base && (base.island ?? 'Harrow') === m.goal?.island ? base : isle);
    plan = planOf(m, spot ? { x: spot.x, z: spot.z } : null); id = m.id; if (!plan) return false;
    clear(); u.uSpan.value = plan.span; const g = plan.goal ?? plan.centre; gx = clamp(wrap(g[0] - plan.centre[0]) * K(), -0.8, 0.8); gz = clamp(wrap(g[1] - plan.centre[1]) * K(), -0.8, 0.8);
    let peak = 60; const S = plan.span / 2; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) { const x = i / 19.5 - 1, z = j / 19.5 - 1; if (x * x + z * z < 1) peak = Math.max(peak, heightAt(plan.centre[0] + x * S, plan.centre[1] + z * S)); }
    u.uPeak.value = peak; u.uRise.value = clamp(0.23 / (peak * K()), 1.3, 3.2);
    u.uCloud.value = { overcast: 0.75, storm: 1.15, mist: 0.5, night: 0.3, dawn: 0.25, dusk: 0.3 }[m.sky] ?? 0.2; cloud.position.y = clamp((m.sky === 'mist' ? 260 : 3300) * K() * u.uRise.value, 0.03, 0.36); u.uSky.value = m.sky === 'storm' || m.place === 'The open sea' ? 1 : 0;
    built = 0; u.uGrow.value = 0; begin(m); if (seen) { seen = false; next(0); end(); } eye.at.set(0, 0, 0); eye.d = 4.4; eye.yaw = want.yaw - 34; eye.pitch = 42;
    return true;
  }
  let words = [], lens = [];
  function begin(m) {
    clear(); words = m.brief.map(k => [k, WORDS[k]?.text ?? '']); lens = words.map(w => 1.2 + w[1].length / 14.5); line = -1; at = 0; dur = 1; waited = 0; spoken = false; over = false; clock = 0; want.at.set(0, 0, 0); want.d = 3; want.yaw = plan.lines[0]?.[0]?.look?.yaw ?? 0; want.pitch = 31;
    hand.yaw = hand.pitch = hand.zoom = 0; said(''); if (skip) skip.textContent = 'Skip'; show(0);
  }
  const said = t => { if (cap && cap.textContent !== t) cap.textContent = t; };
  function show(k) { const L = steps?.children ?? []; for (let i = 0; i < L.length; i++) L[i].classList.toggle('wait', k < 0.12 + 0.72 * (i + 1) / L.length); }
  function next(i) { line = i; at = 0; cues = [...(plan.lines[i] ?? [])]; dur = lens[i] ?? 3; }
  function end() { while (line < plan.lines.length) { for (const c of cues) bring(c, 0); cues = []; if (line >= plan.lines.length - 1) break; next(line + 1); } over = true; said(words[words.length - 1]?.[1] ?? ''); show(1); if (skip) skip.textContent = 'Replay'; }
  function follow(dt) {
    if (over) { if (words.length) said(words[words.length - 1][1]); return; }
    // the voice leads where there is one; where there is none (no sound, or the radio off) the lines run by themselves
    const cur = game.sound?.radio?.cur, i = cur?.key ? words.findIndex(w => w[0] === cur.key) : -1, wait = game.sound?.radio?.queue?.some?.(q => words.some(w => w[0] === q.key));
    waited += dt; at += dt;
    if (i >= 0 && i !== line) { while (line >= 0 && cues.length) bring(cues.shift(), 1); next(i); spoken = true; }
    if (i >= 0 && i === line) dur = Math.max(2, cur.end - cur.from);
    else if (line < 0) { if (waited > (wait ? 6 : 1.3)) next(0); }
    else if (at > dur + 0.5 && !(wait && at < dur + 6)) { if (line < plan.lines.length - 1) next(line + 1); else { over = true; show(1); if (skip) skip.textContent = 'Replay'; } }
    if (line >= 0) {
      const f = at / dur; while (cues.length && cues[0].t <= f) bring(cues.shift(), marks.length + 1);
      const t = words[line]?.[1] ?? ''; said(t.slice(0, Math.ceil(t.length * clamp(f * 1.12, 0, 1)))); show((line + clamp(f, 0, 1)) / plan.lines.length);
    }
  }
  skip?.addEventListener('click', () => { game.sound?.click?.(); const m = game.missions?.briefed; if (!plan || !m) return; const s = game.sound; if (over) { begin(m); m.brief.forEach((k, i) => s?.say?.(k, { pri: 5, wait: 0.4 + i * 0.1, ttl: 40, every: 0 })); } else { if (Array.isArray(s?.radio?.queue)) s.radio.queue.length = 0; if (s?.radio?.cur) s._cut?.(s.radio); if (line < 0) next(0); end(); } });

  // ---- a finger turns it, two bring it nearer
  const pts = new Map(), spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  page?.addEventListener('pointerdown', e => { if (!on_ || e.target.closest('button')) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); page.setPointerCapture?.(e.pointerId); if (pts.size === 2) hand.two = spread(); });
  page?.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; hand.still = 0; if (pts.size === 2) { const d = spread(); hand.zoom = clamp(hand.zoom + Math.log(hand.two / Math.max(d, 20)), -1.1, 0.7); hand.two = d; } else { hand.yaw -= dx * 0.32; hand.pitch = clamp(hand.pitch + dy * 0.2, -22, 48); } });
  for (const t of ['pointerup', 'pointercancel']) page?.addEventListener(t, e => pts.delete(e.pointerId));
  page?.addEventListener('wheel', e => { hand.zoom = clamp(hand.zoom + e.deltaY * 0.001, -1.1, 0.7); }, { passive: true });

  let on_ = false, seen = false;               // (`seen`: come back to from choosing the aircraft, it is all there at once and not read out again)
  // Is there a table to show now? (asked every frame by main.js; the first yes for a mission sets it up)
  function ready() {
    const m = !game.started ? game.missions?.briefed : null, yes = !!m && !!game.scenery?.heightAt && D.body.classList.contains('wayin') && !!planOf(m, { x: 0, z: 0 });
    if (yes && (!on_ || id !== m.id)) { try { on_ = open(m); } catch (e) { console.error('The table would not open:', e); on_ = false; id = m.id; plan = null; } D.body.classList.toggle('holo', on_); }
    else if (!yes && on_) { on_ = false; id = null; pts.clear(); clear(); D.body.classList.remove('holo'); }
    return on_;
  }
  // so much time goes by on the table; and the picture of it
  function step(dt) {
    clock += dt; T.value += dt; if (!plan) return;
    if (built < N) rows(26); else u.uGrow.value = Math.min(1, u.uGrow.value + dt * 0.75);
    u.uScan.value = (T.value * 0.22 % 1.5); u.uFlash.value = u.uSky.value && Math.sin(T.value * 1.7) + Math.sin(T.value * 5.3) > 1.72 ? 0.5 + 0.5 * Math.sin(T.value * 60) : u.uFlash.value * 0.8;
    if (clock > 0.5) follow(dt);
    // the eye: to the place spoken of, slowly round it, and wherever the hand has turned it
    try { const p = [...(navigator.getGamepads?.() ?? [])].find(g => g?.connected); if (p) { const x = p.axes[2] ?? 0, y = p.axes[3] ?? 0; if (Math.abs(x) > 0.15) hand.yaw += x * dt * 80; if (Math.abs(y) > 0.15) hand.pitch = clamp(hand.pitch - y * dt * 45, -22, 48); } } catch { /* none */ }
    const e = 1 - Math.exp(-dt * 1.35); want.yaw += dt * (over ? 3.2 : 1.6);
    eye.at.lerp(want.at, e); eye.d += (want.d - eye.d) * e; eye.yaw += (want.yaw - eye.yaw) * e; eye.pitch += (want.pitch - eye.pitch) * e;
    u.uRed.value *= Math.exp(-dt * 3);
    for (const m of marks) { m.age += dt; const k = ease(m.age * 1.9); for (const p of m.parts) p.set(k, m.age); }
  }
  function draw(dt) {
    step(dt); if (!plan) return; const wide = innerWidth > innerHeight;
    const yaw = (eye.yaw + hand.yaw) * Math.PI / 180, pitch = clamp(eye.pitch + hand.pitch, 9, 84) * Math.PI / 180, dist = eye.d * Math.exp(hand.zoom) * (wide ? 1.06 : 1.75);
    const W = world.width, H = world.height; cam.aspect = W / H; cam.setViewOffset(W, H, wide ? -W * 0.15 : 0, wide ? H * 0.035 : H * 0.19, W, H); tmp.copy(eye.at); tmp.y += 0.05;
    cam.position.set(tmp.x + Math.sin(yaw) * Math.cos(pitch) * dist, tmp.y + Math.sin(pitch) * dist, tmp.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(tmp); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    RES.value.set(W, H).multiplyScalar(0.5 * innerWidth / W);
    const was = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(world.hdr); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.autoClear = was;
    post.look(grade); const f = post.final.u; f.uSunGlare.value.set(0, 0, 0, 0); f.uHeat.value.w = 0; f.uStrain.value = 0; post.render(world.hdr, T.value);
    label();
  }
  // The names stand by what they name; one that would lie over another moves up, and none goes under the words at the left.
  const taken = [];
  function label() {
    taken.length = 0; const W = innerWidth, H = innerHeight, wide = W > H, left = wide ? W * 0.36 : 8, right = W - 10, low = wide ? H - 104 : H * 0.5, all = marks.flatMap(m => m.tags.map(t => ({ t, m })));
    for (const { t, m } of all) {
      if (t.on) { t.on.getWorldPosition(tmp2); tmp2.y += t.up; } else tmp2.copy(t.at); tmp2.project(cam);
      let x = (tmp2.x * 0.5 + 0.5) * W, y = (0.5 - tmp2.y * 0.5) * H - 13; t.w ??= t.el.offsetWidth || 60; const w = t.w, hid = tmp2.z > 1 || x < left - 30 || x > right + 40 || y < 4 || y > low + 30;
      x = clamp(x, left + w / 2, right - w / 2); y = Math.min(y, low);
      for (let i = 0; i < 5; i++) { const o = taken.find(b => Math.abs(b.x - x) < (b.w + w) / 2 + 4 && Math.abs(b.y - y) < 17); if (!o) break; y = o.y - 17.5; }
      if (!hid) taken.push({ x, y, w }); t.el.style.opacity = hid ? 0 : ease(m.age * 1.6 - 0.3); t.el.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - 8).toFixed(1)}px)`;
    }
  }
  on('begin', () => { ready(); clear(); });
  try { renderer.setRenderTarget(world.hdr); renderer.compile(scene, cam); renderer.setRenderTarget(null); } catch (e) { console.warn('The table is made ready when it is first asked for:', e?.message ?? e); }
  return { ready, draw, step, scene, cam, again() { seen = true; }, get on() { return on_; }, get line() { return line; }, get over() { return over; }, get marks() { return marks.length; }, finish: end, eye, want, hand };
}
