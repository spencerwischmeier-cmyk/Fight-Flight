// The ground and the sea on the hologram table (src/briefing-table.js): the world's own heights, taken once for a mission into one small picture (height, which way it
// leans, how deep in a hollow or how far from the shore), and drawn from that picture in light: hill shading, thin contours, the shore as a bright line, lines of depth
// round it. On it, in light, what people have built there: the runway, the streets, the houses' lamps.
import * as THREE from 'three';
import { game } from './game.js';
import { FIELD } from './base.js';
import { TOWNS, frameOf, spotOf } from './town.js';
import { streetsOf } from './town-plan.js';
import { VILLAGES } from './town-villages.js';
import { WORLD } from './island-shape.js';

const ASK = 256, SIDE = 512, STEP = 2, N = SIDE / STEP + 1, clamp = (v, a, b) => Math.min(b, Math.max(a, v));      // (heights asked for along a side; points of the picture made of them; one corner of the net for every other)
export const wrap = d => d - WORLD * Math.round(d / WORLD);

export const HEAD = 'precision highp float;\nvarying vec3 vW;varying vec3 vN;varying vec2 vU;uniform float uT;\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\nfloat thin(float v,float w){float d=abs(fract(v-.5)-.5),f=fwidth(v);return (1.-smoothstep(w*f,(w+1.)*f,d))*(1.-smoothstep(.10,.34,f));}\nfloat fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*ns(p);p=p*2.03+7.1;w*=.5;}return a;}\nfloat line(float v,float w){float d=abs(fract(v-.5)-.5),f=fwidth(v);return (1.-smoothstep(w*f,(w+1.)*f,d))*(1.-smoothstep(.25,.6,f));}\n';
const VERT = 'varying vec3 vW;varying vec3 vN;varying vec2 vU;void main(){vU=uv;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
export const mat = (frag, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + frag, uniforms: u, ...o });
export const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };      // (colour laid on, alpha how much of what is behind it goes)

// What the land and the sea share: a sheet of light that goes slowly across the table and draws the ground's own outline where it stands.
const SHEET = 'uniform float uScan;float sheet(vec2 p,out float s){float d=uScan-dot(p,vec2(.829,.559));s=d;return d>0.?exp(-d*7.):0.;}\n';
const SEA = SHEET + `uniform vec3 uSun,uDay,uAir,uWet,uRim;uniform sampler2D uSky;uniform vec2 uPix;uniform float uSkyK;uniform float uSpan,uGrow,uEdge,uRed,uMelt;uniform vec2 uFrom;uniform vec3 uGoal;uniform sampler2D uMap;void main(){float r=length(vW.xz);if(r>1.013)discard;vec2 m=vW.xz*uSpan*.5;
  vec4 k4=texture2D(uMap,vU);float ds=k4.a,d=max(-k4.r,0.),g=max(line(m.x/2000.,.12),line(m.y/2000.,.12)),G=max(line(m.x/10000.,.3),line(m.y/10000.,.3));
  vec2 c5=abs(fract(m/2000.+.5)-.5)*2000.;float near=uSpan*.0045,plus=step(max(c5.x,c5.y),near);
  float sw=ns(m*.0007+vec2(uT*.03,0.));vec3 c=mix(vec3(.0025,.0125,.020),vec3(.0045,.024,.035),sw);
  vec2 mw=m/uSpan;float wv=dot(mw,vec2(33.,18.))+sw*.5-uT*.10,al=dot(mw,vec2(-18.,33.));c+=vec3(.011,.054,.066)*line(wv,.0)*smoothstep(.42,.80,ns(vec2(al*.42+uT*.03,floor(wv+.5)*3.7)))*smoothstep(.02,.09,d/uSpan);
  c+=vec3(.008,.062,.078)*exp(-d/520.)+vec3(.02,.13,.15)*exp(-d/130.);
  float q=sqrt(d/90.);c+=vec3(.035,.21,.25)*line(q,.15)*exp(-d/1500.)*step(20.,d)*.8;
  c+=vec3(.010,.048,.060)*g*.8+vec3(.022,.10,.125)*G+vec3(.03,.13,.155)*plus*max(line(m.x/2000.,.35),line(m.y/2000.,.35));
  c+=vec3(.25,1.05,1.22)*(1.-smoothstep(.5,1.7,abs(ds)/max(fwidth(ds),2e-3)));
  float s,t=sheet(vW.xz,s);c+=vec3(.005,.030,.037)*t+vec3(.12,.55,.66)*(1.-smoothstep(.5,1.5,abs(s)/max(fwidth(s),1e-5)))*.28;
  vec2 sq=gl_FragCoord.xy*uPix;vec3 far=vec3(0.);if(uSkyK>0.)far=texture2D(uSky,vec2(sq.x,1.-sq.y)).rgb;
  c+=vec3(.03,.15,.19)*smoothstep(.94,1.,r)*.8;float o=length(vW.xz-uGoal.xy);c+=vec3(.20,.028,.016)*uRed*smoothstep(uGoal.z*1.5,uGoal.z*.5,o)*(.7+.3*sin(uT*3.));
  if(uMelt>0.){float k=smoothstep(0.,.42,uMelt*2.1-o*1.25);vec3 v=normalize(cameraPosition-vW),sn=normalize(vec3(ns(vW.xz*240.+uT*.6)-.5,3.4,ns(vW.zx*281.-uT*.5)-.5));float F=.02+.33*pow(1.-clamp(dot(v,sn),0.,1.),5.);vec3 real=uWet*(1.-F)*(.8+.4*ns(vW.xz*14.))+mix(uAir,uRim,1.-v.y)*F+uDay*.13*pow(max(dot(reflect(-v,sn),uSun),0.),60.);real=mix(real,far,uSkyK*smoothstep(.40,.98,r));c=mix(c,real,k)+vec3(.10,.42,.50)*k*(1.-k)*.7;}float qe=length(vW.xz-uFrom);if(qe>uEdge-.12){float w0=fract(uT*.55)*1.5;vec3 dim=vec3(.0016,.0045,.0065)*(1.6-r)+(vec3(.02,.085,.10)*exp(-abs(qe-w0)*12.)*(1.-w0*.55)+vec3(.026,.115,.138)*g*(exp(-qe*2.4)+exp(-abs(qe-w0)*7.)))*(1.-uGrow)+vec3(.015,.065,.078)*smoothstep(.93,1.013,r);c=mix(dim,c,uGrow>0.?smoothstep(uEdge,uEdge-.12,qe):0.);}c*=(1.-smoothstep(1.004,1.013,r));c=mix(c,far,uSkyK*smoothstep(.985,1.,r));gl_FragColor=vec4(c,1.);}`;
// (the land builds itself: it rises as lines alone, contours and a net laid over the slopes, and then its body fills up between them, from the shore to the summit, behind a bright level that climbs. Once all is up none of this is worked out)
const LAND = SHEET + `uniform vec3 uSoilA,uSoilB;uniform float uWide;uniform vec3 uSun,uDay,uAir,uRim;uniform sampler2D uSky;uniform vec2 uPix;uniform float uSkyK;uniform float uPeak,uGrow,uEdge,uRed,uMelt;uniform vec2 uFrom;uniform vec3 uGoal;uniform sampler2D uMap;void main(){float r=length(vW.xz),w=uEdge-length(vW.xz-uFrom);if(r>1.||w<0.)discard;vec4 k4=texture2D(uMap,vU);if(k4.a<-max(.02,1.9*fwidth(k4.a)))discard;float h=max(k4.r,0.);
  vec3 n=normalize(vec3(-k4.g,1.,-k4.b)),v=normalize(cameraPosition-vW);float lit=clamp(dot(n,normalize(vec3(-.62,.50,-.60))),0.,1.),fill=clamp(dot(n,normalize(vec3(.7,.45,.55))),0.,1.),open=clamp(vN.x,0.,1.),k=clamp(h/uPeak,0.,1.),fr=pow(1.-clamp(dot(n,v),0.,1.),3.);
  lit=mix(lit,max(lit-.20,0.)*1.36,uWide);          // (a country is land from rim to rim: its level ground lies darker, or the whole table would glow)
  vec3 c=vec3(.0035,.020,.027)+vec3(.075,.31,.355)*pow(lit,1.7)*(.45+.75*k)+vec3(.004,.045,.066)*fill;c*=.22+1.15*open*open;c+=vec3(.05,.21,.25)*fr*(.3+.7*open);
  float raw=0.;if(uGrow<.96){float full=smoothstep(0.,.10,clamp((uGrow-.26)/.68,0.,1.)*1.22-k-.06*ns(vW.xz*26.));raw=1.-full;c=c*full+raw*(vec3(.0016,.0065,.0085)+vec3(.034,.150,.175)*max(line(vW.x*52.,.35),line(vW.z*52.,.35))*(.25+.75*open))+vec3(.12,.52,.60)*exp(-pow((full-.5)*4.6,2.))*(.45+.9*step(.80,h21(floor(vW.xz*420.))));}
  float s5=uPeak>900.?50.:20.,dry=smoothstep(2.,5.,h),hl=h+uWide*6.,mi=dry*thin(hl/s5,.0),ma=dry*thin(hl/(s5*5.),.1);c+=vec3(.045,.20,.23)*mi*(.35+.65*lit+1.6*raw)+vec3(.11,.44,.50)*ma*(.45+.55*lit+1.1*raw);
  c+=vec3(.25,1.05,1.22)*(1.-smoothstep(.4,1.8,abs(k4.a)/max(fwidth(k4.a),1e-4)));
  vec2 cell=vW.xz*260.,ci=floor(cell);float gr=h21(ci),tw=step(.965,gr)*(1.-smoothstep(.12,.34,length(fract(cell)-.5)))*(.5+.5*sin(uT*(1.+gr*3.)+gr*900.));c+=vec3(.10,.42,.48)*tw*(.3+k);
  float s,t=sheet(vW.xz,s);c+=c*t*1.6+vec3(.01,.06,.07)*t+vec3(.35,1.35,1.55)*(1.-smoothstep(.5,2.,abs(s)/max(fwidth(s),1e-5)));
  float cut=1.-smoothstep(.0,.004,1.-r);c+=vec3(.2,.8,.95)*cut;c+=vec3(.5,1.7,1.95)*exp(-w*26.)*step(uGrow,.99);
  float o=length(vW.xz-uGoal.xy);c=mix(c,c*vec3(1.7,.55,.45)+vec3(.022,0.,0.),uRed*smoothstep(uGoal.z*1.5,uGoal.z*.6,o)*.7);if(uMelt>0.){float km=smoothstep(0.,.42,uMelt*2.1-o*1.25);float grain=.75+.5*ns(vW.xz*310.);vec3 alb=mix(uSoilA,uSoilB,clamp(smoothstep(.80,.42,n.y)+.35*k+.25*(grain-1.),0.,1.));alb=mix(vec3(.26,.23,.18),alb,smoothstep(1.,9.,h))*grain;vec3 real=alb*(uDay*max(dot(n,uSun),0.)+uAir*(.5+.5*n.y)*(.35+.65*open));real=mix(real,uRim,.10+.16*fr);if(uSkyK>0.){vec2 sq=gl_FragCoord.xy*uPix;real=mix(real,texture2D(uSky,vec2(sq.x,1.-sq.y)).rgb,uSkyK*smoothstep(.42,.98,r)*.92);}c=mix(c,real,km)+vec3(.12,.46,.54)*km*(1.-km)*.8;}gl_FragColor=vec4(c,1.);}`;
const LINE_V = 'attribute vec3 pa,pb;attribute vec2 e;uniform vec2 uRes;uniform float uW,uPx;varying float vS;void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(pa,1.),b=projectionMatrix*modelViewMatrix*vec4(position,1.),c=projectionMatrix*modelViewMatrix*vec4(pb,1.);vec2 d=(c.xy/c.w-a.xy/a.w)*uRes;d/=max(length(d),1e-4);vS=e.x;b.xy+=vec2(-d.y,d.x)*e.x*max(uW*e.y,uPx*.8)/uRes*b.w;b.z-=.0006*b.w;gl_Position=b;}';

export class TableGround {
  // u: the uniforms the table shares (uT, uGrow, uPeak, uSpan, uScan, uGoal, uRed, uRise); res: half the screen in points
  constructor(root, u, res) {
    this.u = u; this.res = res; this.root = root; this.ready = false; this.plan = null;
    this.h = new Float32Array(SIDE * SIDE); this.sum = new Float32Array(SIDE * SIDE); this.xs = new Float32Array(SIDE); this.zs = new Float32Array(SIDE);
    this.map = new THREE.DataTexture(new Uint16Array(SIDE * SIDE * 4), SIDE, SIDE, THREE.RGBAFormat, THREE.HalfFloatType); this.map.minFilter = this.map.magFilter = THREE.LinearFilter; u.uMap = { value: this.map }; u.uWide = { value: 0 }; u.uSoilA = { value: new THREE.Vector3() }; u.uSoilB = { value: new THREE.Vector3() };          // (land from rim to rim; what its ground is made of, as it comes up at the launch)
    this.pos = new Float32Array(N * N * 3); const uv = new Float32Array(N * N * 2);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (j * N + i) * 2; uv[q] = (Math.min(SIDE - 1, i * STEP) + 0.5) / SIDE; uv[q + 1] = (Math.min(SIDE - 1, j * STEP) + 0.5) / SIDE; }
    const at = this.at = new THREE.BufferAttribute(this.pos, 3), us = this.uvs = new THREE.BufferAttribute(uv, 2), nor = this.nor = new THREE.BufferAttribute(new Float32Array(N * N * 3), 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', at); g.setAttribute('uv', us); g.setAttribute('normal', nor); this.index = new THREE.BufferAttribute(new Uint32Array((N - 1) * (N - 1) * 6), 1); g.setIndex(this.index); g.setDrawRange(0, 0);
    this.land = new THREE.Mesh(g, mat(LAND, u, { side: THREE.DoubleSide })); this.land.frustumCulled = false; root.add(this.land);
    // the sea: a net of its own, wider set (it is flat: only where in the picture a point lies has to be right)
    const M = 57, sp = this.sp = new Float32Array(M * M * 3), su = new Float32Array(M * M * 2), si = []; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { su[(j * M + i) * 2] = i / (M - 1); su[(j * M + i) * 2 + 1] = j / (M - 1); if (i && j) { const a = j * M + i; si.push(a - M - 1, a - 1, a - M, a - M, a - 1, a); } }
    const s = new THREE.BufferGeometry(); this.sAt = new THREE.BufferAttribute(sp, 3); s.setAttribute('position', this.sAt); s.setAttribute('uv', new THREE.BufferAttribute(su, 2)); s.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(M * M * 3), 3)); s.setIndex(si); this.M = M;
    this.sea = new THREE.Mesh(s, mat(SEA, u, { side: THREE.DoubleSide })); this.sea.frustumCulled = false; this.sea.position.y = -0.0012; root.add(this.sea);
    // what is built there: lines of light, and a lamp for a house
    const stub = (...names) => { const g = new THREE.BufferGeometry(); for (const [n, k] of names) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(k * 3), k)); return g; };      // (a shader is made for the shape it is first asked for with: an empty one would have it made again at the first briefing)
    this.lines = new THREE.Mesh(stub(['position', 3], ['pa', 3], ['pb', 3], ['e', 2]), new THREE.ShaderMaterial({ vertexShader: LINE_V.replace('varying float vS;', 'varying float vS;varying float vR;').replace('vS=e.x;', 'vS=e.x;vR=max(length(position.xz)-.995,length(position.xz-uFrom)-uEdge);').replace('uniform vec2 uRes;', 'uniform vec2 uRes,uFrom;uniform float uEdge;'), fragmentShader: 'precision highp float;varying float vS;varying float vR;uniform float uMelt;void main(){if(vR>0.)discard;float a=(1.-smoothstep(.35,1.,abs(vS)))*(1.-.82*uMelt);gl_FragColor=vec4(vec3(.95,.80,.52)*a,a*.6);}', uniforms: { uRes: res, uPx: u.uPx ?? { value: 0 }, uW: { value: 1.25 }, uMelt: u.uMelt, uFrom: u.uFrom, uEdge: u.uEdge }, side: THREE.DoubleSide, ...GLOW }));
    this.lamps = new THREE.Points(stub(['position', 3]), new THREE.ShaderMaterial({ vertexShader: 'uniform vec2 uFrom;uniform float uEdge,uT,uDot;varying float vK;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);float r=max(length(position.xz)-.995,length(position.xz-uFrom)-uEdge),s=fract(position.x*917.3+position.z*431.7);vK=step(r,0.)*(.55+.45*sin(uT*(.6+s)+s*40.));p.z-=.001*p.w;gl_Position=p;gl_PointSize=uDot*(1.1+.9*s);}', fragmentShader: 'precision highp float;varying float vK;void main(){float a=(1.-smoothstep(.15,.5,length(gl_PointCoord-.5)))*vK;gl_FragColor=vec4(vec3(1.9,1.15,.42)*a,0.);}', uniforms: { uFrom: u.uFrom, uEdge: u.uEdge, uT: u.uT, uDot: { value: 2.2 } }, ...GLOW }));
    for (const m of [this.lines, this.lamps]) { m.frustumCulled = false; m.renderOrder = 5; root.add(m); }
    // grains of light that rise out of the table
    const G = 240, gp = new Float32Array(G * 3); for (let i = 0; i < G; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / G) * 0.99; gp[i * 3] = Math.cos(a) * r; gp[i * 3 + 1] = (i * 0.61803) % 1; gp[i * 3 + 2] = Math.sin(a) * r; }
    this.grains = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(gp, 3)), new THREE.ShaderMaterial({ vertexShader: 'uniform float uT,uGrow,uDot,uMelt;varying float vK;void main(){float s=fract(position.y*7.77),y=fract(position.y+uT*(.018+.03*s));vK=sin(y*3.1416)*uGrow*(1.-uMelt)*(.35+.65*s);vec3 q=vec3(position.x+.012*sin(uT*.4+s*50.),.01+y*.42,position.z+.012*cos(uT*.33+s*70.));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_PointSize=uDot*(.7+.7*s);}', fragmentShader: 'precision highp float;varying float vK;void main(){float a=(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)))*vK;gl_FragColor=vec4(vec3(.16,.62,.72)*a,0.);}', uniforms: { uGrow: u.uGrow, uMelt: u.uMelt, uT: u.uT, uDot: this.lamps.material.uniforms.uDot }, ...GLOW }));
    this.grains.frustumCulled = false; this.grains.renderOrder = 11; root.add(this.grains);
  }

  // A mission's place: { centre, span }; gx, gz: where on the table (-1 to 1) the points stand closest. Then work(ms) until `ready`.
  // (`lie`: whose ground it is, with its places and its airfield: the scenery, or a country asked before it is made, `areaOf` in src/areas/areas.js, which has `area` and land to every side)
  begin(plan, heightAt, lie, goal) {
    this.plan = plan; this.lie = lie; const G = lie?.area?.grounds; this.u.uWide.value = lie?.area ? 1 : 0; this.u.uSoilA.value.set(...(G?.[0]?.colour ?? [0.046, 0.066, 0.030])); this.u.uSoilB.value.set(...(G?.[1]?.colour ?? [0.170, 0.152, 0.130])); this.heightAt = heightAt; this.ready = false; this.k = 2 / plan.span; this.land.geometry.setDrawRange(0, 0); this.lines.visible = this.lamps.visible = false;
    const net = (k, g) => { const s = k < 0 ? -1 : 1, a = Math.abs(k), room = s < 0 ? 1 + g : 1 - g; return g + s * room * (0.42 * a + 0.58 * a * a * a); }, gx = clamp(goal[0], -0.8, 0.8), gz = clamp(goal[1], -0.8, 0.8);
    // (one point in the middle of the picture lies on the goal whatever its side: the net runs from -1 to 1 either way of it)
    const R = 1.014; for (let i = 0; i < SIDE; i++) { const t = i / (SIDE - 1) * 2 - 1; this.xs[i] = net(t, gx / R) * R; this.zs[i] = net(t, gz / R) * R; }
    // which stretches of the table have any land at all: most of it is open sea, and need not be asked about
    const S = plan.span / 2; this.isles = lie?.area ? [{ x: 0, z: 0, r: 9 }] : (lie?.islands ?? []).map(s => ({ x: wrap(s.x - plan.centre[0]) / S, z: wrap(s.z - plan.centre[1]) / S, r: (s.radius ?? 6000) / S })); this.job = this.steps();
  }
  bare() { this.plan = this.job = null; this.ready = false; this.land.geometry.setDrawRange(0, 0); this.lines.visible = this.lamps.visible = false; }          // (nothing lies there yet)
  height(x, z) { return this.heightAt(this.plan.centre[0] + x * this.plan.span / 2, this.plan.centre[1] + z * this.plan.span / 2); }

  // Works for about so many milliseconds; true when all of it is done.
  work(ms) {
    if (this.ready || !this.plan) return this.ready;
    const end = performance.now() + ms; do { const r = this.job.next(); if (r.done) return this.ready = true; if (r.value === 'frame') return false; } while (performance.now() < end); return false;      // (a 'frame': what is ready now goes to the chip with this picture, the rest with the next)
  }
  *steps() {
    const { h, xs, zs, sum: d } = this, S = SIDE, A = ASK, few = this.few ??= new Float32Array(A * A), wet = this.wet ??= new Float32Array(A * A), phi = this.phi ??= new Float32Array(S * S), m = this.plan.span / 2, at = (v, i) => { const t = i * (S - 1) / (A - 1), e = Math.min(S - 2, Math.floor(t)); return v[e] + (v[e + 1] - v[e]) * (t - e); };
    // the heights, as the world gives them
    const X = Float32Array.from({ length: A }, (_, i) => at(xs, i));
    for (let j = 0; j < A; j++) { const z = at(zs, j), near = this.isles.filter(s => Math.abs(z - s.z) < s.r); let c = 0; for (let i = 0; i < A; i++) { const x = X[i]; let v = 0; if (x * x + z * z < 1.1) for (const s of near) if (Math.abs(x - s.x) < s.r) { v = this.height(x, z); c++; break; } few[j * A + i] = v; wet[j * A + i] = v > 0.3 ? 1 : 0; } if (c > 40 || j % 16 === 15) yield; }
    // twice as many of them, by a smooth curve through four (no corners in the light on a hillside)
    const k = (S - 1) / (A - 1), w4 = t => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2], W = Array.from({ length: S }, (_, i) => { const f = Math.min(A - 1.001, i / k), e = Math.floor(f); return [Math.max(0, e - 1), e, Math.min(A - 1, e + 1), Math.min(A - 1, e + 2), ...w4(f - e), f - e]; }), wide = this.half ??= new Float32Array(S * S);
    for (let j = 0; j < A; j++) { const o = j * A, q = j * S; for (let i = 0; i < S; i++) { const w = W[i]; wide[q + i] = few[o + w[0]] * w[4] + few[o + w[1]] * w[5] + few[o + w[2]] * w[6] + few[o + w[3]] * w[7]; } if (j % 64 === 63) yield; }
    for (let j = 0; j < S; j++) { const w = W[j], a = w[0] * S, b = w[1] * S, c = w[2] * S, e = w[3] * S, q = j * S; for (let i = 0; i < S; i++) h[q + i] = Math.max(0, wide[a + i] * w[4] + wide[b + i] * w[5] + wide[c + i] * w[6] + wide[e + i] * w[7]); if (j % 64 === 63) yield; }
    // the shore, as a smooth line: how much of what lies round each point is land, by a softer curve through the same four; more than half, and the point is land
    { const b4 = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], Y = W.map(w => b4(w[8]));
      for (let j = 0; j < A; j++) { const o = j * A, q = j * S; for (let i = 0; i < S; i++) { const w = W[i], b = Y[i]; wide[q + i] = wet[o + w[0]] * b[0] + wet[o + w[1]] * b[1] + wet[o + w[2]] * b[2] + wet[o + w[3]] * b[3]; } if (j % 64 === 63) yield; }
      for (let j = 0; j < S; j++) { const w = W[j], y = Y[j], a = w[0] * S, b = w[1] * S, c = w[2] * S, e = w[3] * S, q = j * S; for (let i = 0; i < S; i++) { const v = phi[q + i] = wide[a + i] * y[0] + wide[b + i] * y[1] + wide[c + i] * y[2] + wide[e + i] * y[3]; h[q + i] = v > 0.5 ? Math.max(h[q + i], 0.5) : 0; } if (j % 64 === 63) yield; } }
    // ...and where it runs, the world is asked again at every point of the picture, twice as close: a small island is a few steps wide and was all corners
    { const f = wide, R2 = 1.06; let c = 0; for (let j = 0; j < S; j++) { const o = j * S, z = zs[j]; for (let i = 0; i < S; i++) { const q = o + i, v = phi[q]; if (v < 0.03 || v > 0.97 || xs[i] * xs[i] + z * z > R2) { f[q] = v > 0.5 ? 1 : 0; continue; } const y = this.height(xs[i], z); c++; f[q] = y > 0.3 ? 1 : 0; if (y > 0.3) h[q] = Math.max(y, 0.5); } if (c > 60) { c = 0; yield; } }
      for (let go = 0; go < 2; go++) for (let j = 0; j < S; j++) { if (go && !j) f.set(phi); const o = j * S, up = j ? o - S : o, dn = j < S - 1 ? o + S : o; for (let i = 0; i < S; i++) { const l = i ? i - 1 : 0, r = i < S - 1 ? i + 1 : i, v = phi[o + i] = (3 * (3 * f[o + i] + f[o + l] + f[o + r]) + 3 * f[up + i] + f[up + l] + f[up + r] + 3 * f[dn + i] + f[dn + l] + f[dn + r]) / 25; h[o + i] = v > 0.5 ? Math.max(h[o + i], 0.5) : 0; } if (j % 48 === 47) yield; } }
    // how far every point of the sea is from it, in metres (two sweeps, eight neighbours)
    for (let i = 0; i < S * S; i++) d[i] = h[i] > 0.4 ? 0 : 60000; yield;
    const sw = (dir) => { const s = this, first = dir > 0 ? 0 : S - 1; return function* () { for (let n = 0, j = first; n < S; n++, j += dir) { const o = j * S, up = o - dir * S, dz = n ? Math.abs(zs[j] - zs[j - dir]) * m : 1e9; for (let c = 0, i = first; c < S; c++, i += dir) { const q = o + i; let v = d[q]; if (v === 0) continue; const l = c ? Math.abs(xs[i] - xs[i - dir]) * m : 1e9, r = c < S - 1 ? Math.abs(xs[i + dir] - xs[i]) * m : 1e9; let t; if (c && (t = d[q - dir] + l) < v) v = t; if (n) { if ((t = d[up + i] + dz) < v) v = t; if (c && (t = d[up + i - dir] + Math.sqrt(l * l + dz * dz)) < v) v = t; if (c < S - 1 && (t = d[up + i + dir] + Math.sqrt(r * r + dz * dz)) < v) v = t; } d[q] = v; } if (n % 48 === 47) yield s; } }; };
    yield* sw(1)(); yield* sw(-1)();
    // the heights with their detail smoothed away (what lies below that is a hollow)
    const soft = this.soft ??= new Float32Array(S * S), blur = function* (from, to, r) { const R = 1 / (r * 2 + 1);
      for (let j = 0; j < S; j++) { let s = 0; const o = j * S; for (let i = -r; i < S; i++) { if (i + r < S) s += from[o + i + r]; if (i - r - 1 >= 0) s -= from[o + i - r - 1]; if (i >= 0) wide[o + i] = s * R; } if (j % 96 === 95) yield; }
      const s = new Float32Array(S); for (let j = -r; j < S; j++) { if (j + r < S) { const o = (j + r) * S; for (let i = 0; i < S; i++) s[i] += wide[o + i]; } if (j - r - 1 >= 0) { const o = (j - r - 1) * S; for (let i = 0; i < S; i++) s[i] -= wide[o + i]; } if (j >= 0) { const o = j * S; for (let i = 0; i < S; i++) to[o + i] = s[i] * R; } if (j % 96 === 95) yield; } };
    yield* blur(h, soft, 6); yield* blur(d, d, 5);
    // into the picture: its height (land) or how far it is from the shore (sea, less than nothing), its lean, and the smooth field whose middle is the shore line
    const D = this.map.image.data, F = THREE.DataUtils.toHalfFloat, rise = this.u.uRise.value;
    for (let j = 0; j < S; j++) {
      const c = j > 1 ? j - 2 : 0, e = j < S - 2 ? j + 2 : S - 1, fz = rise / ((zs[e] - zs[c]) * m);      // (its lean over two points each way: finer than the ground's own net, it would show that net)
      for (let i = 0; i < S; i++) {
        const q = j * S + i, o = q * 4, v = h[q], f = phi[q]; if (f <= 0) { D[o] = F(-Math.min(d[q], 60000)); D[o + 1] = D[o + 2] = 0; D[o + 3] = 47104; continue; }      // (47104: -0.5)
        const a = i > 1 ? i - 2 : 0, b = i < S - 2 ? i + 2 : S - 1;
        D[o] = F(v > 0 ? v : -d[q]); D[o + 1] = F((h[j * S + b] - h[j * S + a]) / ((xs[b] - xs[a]) * m) * rise); D[o + 2] = F((h[e * S + i] - h[c * S + i]) * fz); D[o + 3] = F(f - 0.5);
      }
      if (j % 24 === 23) yield;
    }
    this.map.needsUpdate = true; yield 'frame';
    yield* this.net(); this.built(); yield;
  }
  *net() {                                     // the corners, and of the cells between them only those with land in them
    const { h, phi, soft, xs, zs, pos } = this, k = this.k * this.u.uRise.value, I = this.index.array, hollow = this.nor.array, uv = this.uvs.array, S = SIDE, deep = 26 + this.u.uPeak.value * 0.10; let n = 0;
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const q = (j * N + i) * 3, a = Math.min(SIDE - 1, i * STEP), b = Math.min(SIDE - 1, j * STEP); const o = b * S + a, v = h[o]; let x = xs[a], z = zs[b], U = a + 0.5, Z = b + 0.5;
      // (a corner in the sea with land beside it comes in to the shore line itself: the land ends in a smooth line and not in steps)
      if (v <= 0 && phi[o] > 0.004 && a > 0 && b > 0 && a < S - 1 && b < S - 1) { const gx = (phi[o + 1] - phi[o - 1]) / 2, gz = (phi[o + S] - phi[o - S]) / 2, g2 = gx * gx + gz * gz, t = g2 > 1e-7 ? (0.5 - phi[o]) / g2 : 0, l = Math.hypot(gx, gz) * t, c = l > STEP * 1.15 ? STEP * 1.15 / l : 1, du = gx * t * c, dz = gz * t * c; U += du; Z += dz; x += du * (xs[a + 1] - xs[a]); z += dz * (zs[b + 1] - zs[b]); }
      pos[q] = x; pos[q + 1] = v * k; pos[q + 2] = z; hollow[q] = clamp(0.72 + (v - soft[o]) / deep * 0.6, 0.02, 1); uv[(j * N + i) * 2] = U / S; uv[(j * N + i) * 2 + 1] = Z / S; } if (j % 64 === 63) yield; }
    for (let j = 0; j < N - 1; j++) { for (let i = 0; i < N - 1; i++) {
      const a = j * N + i, x = pos[a * 3], z = pos[a * 3 + 2]; if (x * x + z * z > 1.06) continue; const p = pos[a * 3 + 1] > 0, q = pos[a * 3 + 4] > 0, r = pos[(a + N) * 3 + 1] > 0, t = pos[(a + N) * 3 + 4] > 0;
      if (p || q || r) { I[n++] = a; I[n++] = a + N; I[n++] = a + 1; } if (q || r || t) { I[n++] = a + 1; I[n++] = a + N; I[n++] = a + N + 1; }
    } if (j % 48 === 47) yield; }
    this.at.needsUpdate = this.index.needsUpdate = this.nor.needsUpdate = this.uvs.needsUpdate = true; this.index.clearUpdateRanges(); this.index.addUpdateRange(0, n); this.land.geometry.setDrawRange(0, n); this.land.visible = n > 0;
    const M = this.M; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const f = (v, A) => { const t = clamp(v * SIDE - 0.5, 0, SIDE - 1), e = Math.min(SIDE - 2, Math.floor(t)); return A[e] + (A[e + 1] - A[e]) * (t - e); }, q = (j * M + i) * 3; this.sp[q] = f(i / (M - 1), xs); this.sp[q + 1] = 0; this.sp[q + 2] = f(j / (M - 1), zs); }
    this.sAt.needsUpdate = true; yield 'frame';
  }
  built() {                                       // the runway and its taxiway, the streets and roads, a lamp where a house stands
    const c = this.plan.centre, k = this.k, up = this.u.uRise.value, L = [], lamp = [], put = (x, z, y) => { const X = wrap(x - c[0]) * k, Z = wrap(z - c[1]) * k; return X * X + Z * Z > 1 ? null : new THREE.Vector3(X, (y ?? this.heightAt(x, z)) * k * up + 0.0012, Z); };
    const way = (pts, w = 1) => { const p = pts.map(q => put(q[0], q[1], q[2])); if (p.every(Boolean)) L.push([p, w]); }, b = this.lie?.base, land = this.lie?.area ?? null;
    if (b) { const ax = Math.cos(b.heading), az = Math.sin(b.heading), at = (u, v) => [b.x + ax * u - az * v, b.z + az * u + ax * v, b.height + 2], F = FIELD;
      way([at(-F.runL, -F.runW * 1.3), at(F.runL, -F.runW * 1.3), at(F.runL, F.runW * 1.3), at(-F.runL, F.runW * 1.3), at(-F.runL, -F.runW * 1.3)], 1.25); way([at(-F.taxiL, F.taxiV), at(F.taxiL, F.taxiV)], 0.7); for (const u of F.links) way([at(u, F.taxiV), at(u, -F.runW)], 0.7);
      const [au, av, aw, ah] = F.apron; way([at(au - aw, av - ah), at(au + aw, av - ah), at(au + aw, av + ah), at(au - aw, av + ah), at(au - aw, av - ah)], 0.6); for (const p of b.parts ?? []) if (p.kind !== 'runway') { const q = put(p.x, p.z); if (q) { q.y += 0.002; lamp.push(q); } } for (let u = -F.runL; u <= F.runL; u += 125) for (const s of [-1, 1]) { const q = put(...at(u, s * F.runW * 1.3)); if (q) lamp.push(q); } }
    // (a country says itself what lines cross it, roads, a railway, a pipeline, and where people live)
    for (const w of land?.ways ?? []) { const fine = [], step = this.plan.span / 90; w.line.forEach((q, i) => { const a = w.line[i - 1]; if (a) { const n = Math.min(60, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / step)); for (let e = 1; e < n; e++) fine.push([a[0] + (q[0] - a[0]) * e / n, a[1] + (q[1] - a[1]) * e / n]); } fine.push(q); });          // (as fine as follows the ground)
      const p = fine.map(q => put(q[0] + WORLD / 2, q[1] + WORLD / 2)); for (let i = 0, from = 0; i <= p.length; i++) if (i === p.length || !p[i]) { if (i - from > 1) L.push([p.slice(from, i), w.kind === 'road' ? 0.45 : 0.62]); from = i + 1; } }
    if (land) for (const t of land.places ?? []) if (/town|village|port|harbour|field|camp|city/.test(t.kind ?? '')) for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.min(700, (t.radius ?? 900) * 0.4) * Math.sqrt((i + 1) / 46), q = put(t.x + WORLD / 2 + Math.cos(a) * r, t.z + WORLD / 2 + Math.sin(a) * r); if (q && this.heightAt(t.x + WORLD / 2 + Math.cos(a) * r, t.z + WORLD / 2 + Math.sin(a) * r) > 0.5) lamp.push(q); }
    if (!land) for (const t of TOWNS) { const m = put(t.x, t.z); if (!m) continue; const f = frameOf(t), h = 14, at = (u, v) => [t.x + f.ax * u - f.az * v, t.z + f.az * u + f.ax * v, null];
      for (const s of streetsOf(t)) { const p = s.pts.filter((q, i) => i % 3 === 0 || i === s.pts.length - 1).map(q => at(q[0], q[1])); for (const q of p) q[2] = undefined; way(p, s.rank < 2 || s.rank === 20 ? 0.8 : 0.45); if (s.rank !== 20) for (let i = 2; i < s.pts.length; i += 4) { const q = put(...at(s.pts[i][0] + (i % 8 ? 9 : -9), s.pts[i][1] + 5).slice(0, 2)); if (q) lamp.push(q); } }
      for (const r of [...t.roads, ...(t.lanes ?? [])]) { const p = []; for (let i = 1; i < r.length; i++) for (let e = 0; e < 4; e++) p.push([r[i - 1][0] + (r[i][0] - r[i - 1][0]) * e / 4, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * e / 4]); p.push(r[r.length - 1]); way(p, 0.7); } }
    if (!land) for (const v of VILLAGES) for (let i = 0; i < Math.max(3, v.houses * 2); i++) { const a = i * 2.4, r = 24 + 17 * Math.sqrt(i) * 1.6, q = put(v.x + Math.cos(a) * r, v.z + Math.sin(a) * r); if (q && this.heightAt(v.x + Math.cos(a) * r, v.z + Math.sin(a) * r) > 0.5) lamp.push(q); }
    for (const l of land ? [] : game.scenery?.lighthouses ?? []) { const q = put(l.x, l.z); if (q) { q.y += 0.006; lamp.push(q, q); } }
    let n = 0; for (const [p] of L) n += p.length; const P = new Float32Array(n * 6), A = new Float32Array(n * 6), B = new Float32Array(n * 6), E = new Float32Array(n * 4), I = []; let v = 0;
    for (const [p, w] of L) for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], e = p[Math.min(p.length - 1, i + 1)]; for (let s = 0; s < 2; s++, v++) { p[i].toArray(P, v * 3); a.toArray(A, v * 3); e.toArray(B, v * 3); E[v * 2] = s ? 1 : -1; E[v * 2 + 1] = w; } if (i) I.push(v - 4, v - 3, v - 2, v - 2, v - 3, v - 1); }
    this.lines.geometry.dispose(); const g = this.lines.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('pa', new THREE.BufferAttribute(A, 3)); g.setAttribute('pb', new THREE.BufferAttribute(B, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 2)); g.setIndex(I); this.lines.visible = n > 0;
    this.lamps.geometry.dispose(); this.lamps.geometry = new THREE.BufferGeometry().setFromPoints(lamp.length ? lamp : [new THREE.Vector3(9, 0, 9)]); this.lamps.visible = lamp.length > 0;
  }
}
