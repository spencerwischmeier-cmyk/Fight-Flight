// The ground and the sea on the hologram table (src/briefing-table.js): the world's own heights, taken once for a mission into one small picture (height, which way it
// leans, how deep in a hollow or how far from the shore), and drawn from that picture in light: hill shading, thin contours, the shore as a bright line, lines of depth
// round it. On it, in light, what people have built there: the runway, the streets, the houses' lamps.
import * as THREE from 'three';
import { TOWNS, frameOf } from './town.js';
import { streetsOf } from './town-plan.js';
import { Solid, built } from './briefing-built.js';
import { WORLD } from './island-shape.js';
import { GRIT, LIGHT, gritSteps, gritOf, blur, sunSteps, coverAt, snowOf } from './briefing-skin.js';

const SIDE = 512, STEP = 2, N = SIDE / STEP + 1, RING = 384, MID = WORLD / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));      // (points of the picture along a side; one corner of the net for every other)
export const wrap = d => d - WORLD * Math.round(d / WORLD);

export const HEAD = 'precision highp float;\nvarying vec3 vW;varying vec3 vN;varying vec2 vU;uniform float uT;\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\nfloat thin(float v,float w){float d=abs(fract(v-.5)-.5),f=fwidth(v);return (1.-smoothstep(w*f,(w+1.)*f,d))*(1.-smoothstep(.10,.34,f));}\nfloat fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*ns(p);p=p*2.03+7.1;w*=.5;}return a;}\nfloat line(float v,float w){float d=abs(fract(v-.5)-.5),f=fwidth(v);return (1.-smoothstep(w*f,(w+1.)*f,d))*(1.-smoothstep(.25,.6,f));}\n';
const VERT = 'varying vec3 vW;varying vec3 vN;varying vec2 vU;void main(){vU=uv;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
export const mat = (frag, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + frag, uniforms: u, ...o });
export const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };      // (colour laid on, alpha how much of what is behind it goes)

// What the land and the sea share: the grit (briefing-skin.js), and the sky of the flight to come.
const BOTH = 'uniform sampler2D uSky,uMap,uSkin,uGrit;uniform vec2 uPix,uFrom;uniform float uSkyK,uSpan,uGrow,uEdge,uRed,uMelt;uniform vec3 uSun,uDay,uAir,uRim,uWet,uGoal;\n#define far_ texture2D(uSky,vec2(gl_FragCoord.x*uPix.x,1.-gl_FragCoord.y*uPix.y)).rgb\n';
// (water, on the table: a dark mirror. Two looks at the grit, going slowly past one another, are its swell; it holds the light that lies on the hills, as a road across it, and is paler the flatter one looks at it)
const WATER = `vec3 mirror(vec3 v,vec2 q,float d,out vec3 n){vec4 a=texture2D(uGrit,q*mat2(4.3,2.1,-2.1,4.3)+vec2(uT*.012,uT*.004)),b=texture2D(uGrit,q*mat2(9.1,-9.7,9.7,9.1)+vec2(-uT*.022,uT*.017));n=normalize(vec3(a.r+b.r-1.004,3.3,a.g+b.g-1.004));float f=pow(1.-clamp(dot(n,v),0.,1.),4.);vec3 hf=normalize(v+vec3(${LIGHT.map(q => q.toFixed(4))}));float s=max(dot(n,hf),0.);return vec3(.0016,.0105,.0185)+vec3(.030,.120,.160)*f+vec3(.10,.42,.52)*(pow(s,26.)*.13+pow(s,220.)*.8)+vec3(.005,.030,.040)*(a.a+b.a-.8)*d;}\n`;
const SEA = BOTH + WATER + `void main(){float r=length(vW.xz);if(r>1.013)discard;vec2 m=vW.xz*uSpan*.5;
  vec4 k4=texture2D(uMap,vU);float ds=k4.a,d=max(-k4.r,0.)/uSpan;vec3 v=normalize(cameraPosition-vW),wn;vec3 c=mirror(v,vW.xz,1.,wn);
  vec2 c5=abs(fract(m/5000.+.5)-.5)*5000.;float near=uSpan*.0045,plus=step(max(c5.x,c5.y),near),g=max(line(m.x/5000.,.0),line(m.y/5000.,.0));
  float sur=texture2D(uGrit,vW.xz*3.1).a;c+=vec3(.012,.105,.120)*exp(-d*105.)*(.55+.9*sur)+vec3(.035,.20,.225)*exp(-d*420.);
  float q=d*210.-uT*.10+sur*.7;c+=vec3(.04,.19,.22)*smoothstep(.80,.98,sin(q*6.2832)*.5+.5)*exp(-d*170.)*step(1e-5,d)*.55;
  c+=vec3(.006,.028,.035)*g*.55+vec3(.03,.13,.155)*plus*max(line(m.x/5000.,.35),line(m.y/5000.,.35))*.8;
  c+=vec3(.20,.74,.86)*(1.-smoothstep(.3,2.,abs(ds)/max(fwidth(ds),2e-3)));
  c+=vec3(.03,.15,.19)*smoothstep(.94,1.,r)*.8;float o=length(vW.xz-uGoal.xy);c+=vec3(.20,.028,.016)*uRed*smoothstep(uGoal.z*1.5,uGoal.z*.5,o)*(.7+.3*sin(uT*3.));vec3 far=uSkyK>0.?far_:vec3(0.);
  if(uMelt>0.){float k=smoothstep(0.,.42,uMelt*2.1-o*1.25);vec3 sn=normalize(vec3(ns(vW.xz*240.+uT*.6)-.5,3.4,ns(vW.zx*281.-uT*.5)-.5));float F=.02+.33*pow(1.-clamp(dot(v,sn),0.,1.),5.);vec3 real=uWet*(1.-F)*(.8+.4*ns(vW.xz*14.))+mix(uAir,uRim,1.-v.y)*F+uDay*.13*pow(max(dot(reflect(-v,sn),uSun),0.),60.);real=mix(real,far,uSkyK*smoothstep(.40,.98,r));c=mix(c,real,k)+vec3(.10,.42,.50)*k*(1.-k)*.7;}float qe=length(vW.xz-uFrom);if(qe>uEdge-.12){float w0=fract(uT*.55)*1.5;vec3 dim=vec3(.0016,.0045,.0065)*(1.6-r)+(vec3(.02,.085,.10)*exp(-abs(qe-w0)*12.)*(1.-w0*.55)+vec3(.026,.115,.138)*g*(exp(-qe*2.4)+exp(-abs(qe-w0)*7.)))*(1.-uGrow)+vec3(.015,.065,.078)*smoothstep(.93,1.013,r);c=mix(dim,c,uGrow>0.?smoothstep(uEdge,uEdge-.12,qe):0.);}c*=(1.-smoothstep(1.004,1.013,r));c=mix(c,far,uSkyK*smoothstep(.985,1.,r));gl_FragColor=vec4(c,1.);}`;
// (the land: lit from one side, the hills' own shadows on it, ridges with a bright edge and hollows deep; rock broken, a roof of trees with its heads, snow where it lies, rivers and lakes as dark as the sea with their banks lit.
//  It builds itself: it rises as lines alone, a net laid over the slopes, and then its body fills up between them, from the shore to the summit, behind a bright level that climbs. Once all is up none of this is worked out)
const LAND_V = 'attribute vec4 tint;varying vec3 vW;varying vec2 vU;varying vec4 vC;void main(){vU=uv;vC=tint;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const LAND = 'varying vec4 vC;' + BOTH + WATER + `uniform vec3 uSoilA,uSoilB;uniform vec4 uSnow;uniform float uPeak,uLevels;void main(){float r=length(vW.xz),w=uEdge-length(vW.xz-uFrom);if(r>1.||w<0.)discard;vec4 k4=texture2D(uMap,vU);if(k4.a<-max(.02,1.9*fwidth(k4.a)))discard;
  float h=max(k4.r,0.),k=clamp(h/uPeak,0.,1.),st=length(k4.gb);vec4 sk=texture2D(uSkin,vU),g1=texture2D(uGrit,vW.xz*2.7),g2=texture2D(uGrit,vW.xz*7.3+vW.y*vec2(4.1,3.3)+.3);vec4 g3=texture2D(uGrit,vW.xz*21.7+vW.y*vec2(9.1,7.7));vec3 v=normalize(cameraPosition-vW);
  float edge=sk.g*2.-1.,bed=texture2D(uGrit,vec2(dot(vW.xz,vec2(1.9,1.3)),vW.y*8.5)).a-.5,wood=smoothstep(.30,.62,sk.a+(g1.a-.5)*.5),steep=smoothstep(.35,1.1,st),rough=mix(.17,1.+1.5*st,steep)*(1.-.75*wood);vec2 br=(g1.rg-.502)*.9+(g2.rg-.502)*1.15+bed*steep*.45+(g3.rg-.502)*.8;vec3 n=normalize(vec3(-k4.g+br.x*rough,1.,-k4.b+br.y*rough));
  float snow=smoothstep(uSnow.x,uSnow.y,h+(g1.a-.5)*uSnow.z-edge*180.)*(1.-smoothstep(.62,1.05,st*uSnow.w+(g2.a-.5)*.5+edge*.25));
  vec3 alb=vC.rgb*(.80+.40*g1.a+.36*(g2.a-.5)+.30*(g3.a-.5));alb*=1.+steep*bed*1.5;alb=mix(alb,vec3(.050,.250,.200)*(.10+1.55*g2.b+.42*g3.b)*(.72+.56*g1.a),wood*.94);alb=mix(alb,vec3(.66,.86,.97),snow*.93);
  float sun=clamp(dot(n,vec3(${LIGHT.map(q => q.toFixed(4))})),0.,1.),open=clamp(vC.a+edge*.45,0.,1.),fr=pow(1.-clamp(dot(n,v),0.,1.),3.),up=.72+.46*k;sun=max(sun-.17,0.)*1.2;sun*=sqrt(sun)*sk.r;
  float warm=clamp((alb.r-alb.b)*3.4,0.,1.);vec3 c=alb*(mix(vec3(1.62,1.95,2.05),vec3(2.20,1.78,1.22),warm)*sun+mix(vec3(.10,.31,.38),vec3(.10,.26,.36),warm)*(.18+.95*open*open)*(.45+.55*n.y))*up+vec3(.0015,.012,.017);c+=mix(vec3(.055,.21,.25),vec3(.07,.15,.17),warm)*fr*(.25+.75*open);
  c+=mix(vec3(.13,.46,.54),vec3(.52,.33,.15),warm)*smoothstep(.22,.95,edge)*(.35+.65*k)*(.30+.90*sk.r)*(1.-.5*wood);
  float bw=max(fwidth(sk.b)*.95,.055),wb=(sk.b-.5)/bw,wet=smoothstep(-.7,.7,wb)*step(.004,sk.b);if(wet>0.){vec3 wn;c=mix(c,mirror(v,vW.xz,.6,wn)+vec3(.010,.070,.085),wet);}c+=vec3(.10,.42,.50)*(1.-smoothstep(.1,1.9,abs(wb)))*(1.-smoothstep(.055,.16,bw)*.8)*step(.02,sk.b)*step(sk.b,.98);
  float raw=0.;if(uGrow<.96){float full=smoothstep(0.,.10,clamp((uGrow-.26)/.68,0.,1.)*1.22-k-.06*ns(vW.xz*26.));raw=1.-full;c=c*full+raw*(vec3(.0016,.0065,.0085)+vec3(.034,.150,.175)*max(line(vW.x*52.,.35),line(vW.z*52.,.35))*(.25+.75*open))+vec3(.12,.52,.60)*exp(-pow((full-.5)*4.6,2.))*(.45+.9*step(.80,h21(floor(vW.xz*420.))));}
  float ma=uLevels>0.?smoothstep(6.,14.,h)*thin((h+uLevels*.13)/uLevels,.0):0.;c+=vec3(.05,.21,.24)*ma*(.22+.35*sk.r+1.6*raw)*(1.-wet);
  c+=vec3(.20,.74,.86)*(1.-smoothstep(.3,2.,abs(k4.a)/max(fwidth(k4.a),1e-4)));
  float cut=1.-smoothstep(.0,.004,1.-r);c+=vec3(.2,.8,.95)*cut;c+=vec3(.5,1.7,1.95)*exp(-w*26.)*step(uGrow,.99);
  float o=length(vW.xz-uGoal.xy);c=mix(c,c*vec3(1.7,.55,.45)+vec3(.022,0.,0.),uRed*smoothstep(uGoal.z*1.5,uGoal.z*.6,o)*.7);if(uMelt>0.){float km=smoothstep(0.,.42,uMelt*2.1-o*1.25);float grain=.75+.5*ns(vW.xz*310.);vec3 alb=mix(uSoilA,uSoilB,clamp(smoothstep(.80,.42,n.y)+.35*k+.25*(grain-1.),0.,1.));alb=mix(vec3(.26,.23,.18),alb,smoothstep(1.,9.,h))*grain;alb=mix(alb,vec3(.55,.58,.62),snow);vec3 real=alb*(uDay*max(dot(n,uSun),0.)+uAir*(.5+.5*n.y)*(.35+.65*open));real=mix(real,uWet+uAir*.10,wet);real=mix(real,uRim,.10+.16*fr);if(uSkyK>0.)real=mix(real,far_,uSkyK*smoothstep(.42,.98,r)*.92);c=mix(c,real,km)+vec3(.12,.46,.54)*km*(1.-km)*.8;}gl_FragColor=vec4(c,1.);}`;
// (where the country is cut at the rim one sees into it: beds of stone, bright at the top and going down into the dark)
const SLAB_V = 'attribute float top;varying float vT;varying vec3 vW;void main(){vT=top-position.y;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const SLAB = BOTH + `varying float vT;void main(){if(length(vW.xz-uFrom)>uEdge)discard;float a=atan(vW.z,vW.x);vec4 g=texture2D(uGrit,vec2(a*1.1,vW.y*1.6));float b=vW.y*46.+(g.a-.5)*5.,s=texture2D(uGrit,vec2(.37,b*.031)).a;vec3 c=vec3(.004,.022,.030)+vec3(.030,.120,.145)*smoothstep(.30,.75,s)*(.5+.9*g.a)*exp(-vT*4.);c+=vec3(.035,.15,.18)*exp(-vT*26.)+vec3(.22,.85,1.)*(1.-smoothstep(.6,2.2,vT/max(fwidth(vT),1e-5)))*.8+vec3(.05,.20,.24)*exp(-max(vW.y,0.)*60.)*.7;
  c*=1.-.75*uMelt;if(uSkyK>0.)c=mix(c,far_,uSkyK);gl_FragColor=vec4(c,1.);}`;
// (what people have built: blocks of light with their windows lit, their roofs brighter than their walls)
const MADE_V = 'attribute vec4 tint;varying vec3 vW;varying vec3 vN;varying vec2 vU;varying vec4 vC;varying vec2 vE;void main(){int i=gl_VertexID&3;vE=vec2(i==1||i==2?1.:0.,i>1?1.:0.);vU=uv;vC=tint;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const MADE = 'varying vec4 vC;varying vec2 vE;' + BOTH + `void main(){float r=length(vW.xz);if(r>1.||length(vW.xz-uFrom)>uEdge)discard;vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;float s=max(dot(n,vec3(${LIGHT.map(q => q.toFixed(4))})),0.);
  float warm=clamp((vC.r-vC.b)*2.6,0.,1.);vec3 c=vC.rgb*(mix(vec3(.95,1.15,1.25),vec3(1.7,1.32,.90),warm)*s+mix(vec3(.10,.25,.31),vec3(.34,.27,.22),warm)*(.55+.45*n.y))+vC.rgb*.14*smoothstep(.5,.9,n.y);
  if(vC.a>.02&&n.y<.5){vec2 q=vU/vec2(7.5,7.);float f=max(fwidth(q.x),fwidth(q.y));vec2 i=abs(fract(q)-.5);float on=step(.45,h21(floor(q)+.5))*step(max(i.x*1.25,i.y),.33);c=mix(c,c*.6+vec3(2.6,1.32,.42)*mix(on,.26,smoothstep(.35,1.1,f)),vC.a*.97);}
  vec2 fe=max(fwidth(vE),1e-4),e2=min(vE,1.-vE)/fe;c+=(vC.rgb*.42+mix(vec3(.05,.26,.31),vec3(.34,.22,.10),warm))*max(1.-smoothstep(.4,1.5,min(e2.x,e2.y)),.0)*(1.-.62*smoothstep(.12,.5,max(fe.x,fe.y)));if(vC.a>.98)c=vC.rgb*vec3(3.4,2.3,1.5);
  if(uMelt>0.){float km=smoothstep(0.,.42,uMelt*2.1-length(vW.xz-uGoal.xy)*1.25);vec3 real=vC.rgb*.42*(uDay*max(dot(n,uSun),0.)+uAir*.8);if(uSkyK>0.)real=mix(real,far_,uSkyK*smoothstep(.42,.98,r)*.92);c=mix(c,real,km);}gl_FragColor=vec4(c,1.);}`;
const LINE_V = 'attribute vec3 pa,pb,e;uniform vec2 uRes;uniform float uW,uPx;varying float vS;void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(pa,1.),b=projectionMatrix*modelViewMatrix*vec4(position,1.),c=projectionMatrix*modelViewMatrix*vec4(pb,1.);vec2 d=(c.xy/c.w-a.xy/a.w)*uRes;d/=max(length(d),1e-4);vS=e.x;b.xy+=vec2(-d.y,d.x)*e.x*max(uW*e.y,uPx*.8)/uRes*b.w;b.z-=.0006*b.w;gl_Position=b;}';

export class TableGround {
  // u: the uniforms the table shares (uT, uGrow, uPeak, uSpan, uScan, uGoal, uRed, uRise); res: half the screen in points
  constructor(root, u, res) {
    this.u = u; this.res = res; this.root = root; this.ready = false; this.plan = null;
    this.xs = new Float32Array(SIDE); this.zs = new Float32Array(SIDE);
    this.map = new THREE.DataTexture(new Uint16Array(SIDE * SIDE * 4), SIDE, SIDE, THREE.RGBAFormat, THREE.HalfFloatType); this.map.minFilter = this.map.magFilter = THREE.LinearFilter; u.uMap = { value: this.map };
    const pic = (w, o = {}) => Object.assign(new THREE.DataTexture(new Uint8Array(w * w * 4), w, w), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, o); this.skin = pic(SIDE); this.grit = pic(GRIT, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 }); u.uSkin = { value: this.skin }; u.uGrit = { value: this.grit }; u.uSnow = { value: new THREE.Vector4() }; u.uLevels = { value: 0 }; u.uSoilA = { value: new THREE.Vector3() }; u.uSoilB = { value: new THREE.Vector3() };          // (what its ground is made of, as it comes up at the launch)
    this.pos = new Float32Array(N * N * 3); const uv = new Float32Array(N * N * 2);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (j * N + i) * 2; uv[q] = (Math.min(SIDE - 1, i * STEP) + 0.5) / SIDE; uv[q + 1] = (Math.min(SIDE - 1, j * STEP) + 0.5) / SIDE; }
    const at = this.at = new THREE.BufferAttribute(this.pos, 3), us = this.uvs = new THREE.BufferAttribute(uv, 2), tint = this.tint = new THREE.BufferAttribute(new Uint8Array(N * N * 4), 4, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', at); g.setAttribute('uv', us); g.setAttribute('tint', tint); this.index = new THREE.BufferAttribute(new Uint32Array((N - 1) * (N - 1) * 6), 1); g.setIndex(this.index); g.setDrawRange(0, 0);
    this.land = new THREE.Mesh(g, mat(LAND, u, { side: THREE.DoubleSide, vertexShader: LAND_V })); this.land.frustumCulled = false; root.add(this.land);
    { const g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < RING; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RING + 1) * 6), 3)); g.setAttribute('top', new THREE.BufferAttribute(new Float32Array((RING + 1) * 2), 1)); g.setIndex(I); this.slab = new THREE.Mesh(g, mat(SLAB, u, { side: THREE.DoubleSide, vertexShader: SLAB_V })); this.slab.frustumCulled = false; this.slab.renderOrder = -8.5; this.land.add(this.slab); }          // (it goes with the land, and grows with it)
    // the sea: a net of its own, wider set (it is flat: only where in the picture a point lies has to be right)
    const M = 57, sp = this.sp = new Float32Array(M * M * 3), su = new Float32Array(M * M * 2), si = []; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { su[(j * M + i) * 2] = i / (M - 1); su[(j * M + i) * 2 + 1] = j / (M - 1); if (i && j) { const a = j * M + i; si.push(a - M - 1, a - 1, a - M, a - M, a - 1, a); } }
    const s = new THREE.BufferGeometry(); this.sAt = new THREE.BufferAttribute(sp, 3); s.setAttribute('position', this.sAt); s.setAttribute('uv', new THREE.BufferAttribute(su, 2)); s.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(M * M * 3), 3)); s.setIndex(si); this.M = M;
    this.sea = new THREE.Mesh(s, mat(SEA, u, { side: THREE.DoubleSide })); this.sea.frustumCulled = false; this.sea.position.y = -0.0012; root.add(this.sea);
    // what is built there: lines of light, and a lamp for a house
    const stub = (...names) => { const g = new THREE.BufferGeometry(); for (const [n, k] of names) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(k * 3), k)); return g; };      // (a shader is made for the shape it is first asked for with: an empty one would have it made again at the first briefing)
    this.made = new THREE.Mesh(stub(['position', 3], ['normal', 3], ['uv', 2], ['tint', 4]), mat(MADE, u, { side: THREE.DoubleSide, vertexShader: MADE_V })); this.made.frustumCulled = false; this.made.renderOrder = -8.7; this.land.add(this.made);
    this.lines = new THREE.Mesh(stub(['position', 3], ['pa', 3], ['pb', 3], ['e', 3]), new THREE.ShaderMaterial({ vertexShader: LINE_V.replace('varying float vS;', 'varying float vS;varying vec2 vR;').replace('vS=e.x;', 'vS=e.x;vR.y=e.z;vR.x=max(length(position.xz)-.995,length(position.xz-uFrom)-uEdge);').replace('uniform vec2 uRes;', 'uniform vec2 uRes,uFrom;uniform float uEdge;'), fragmentShader: 'precision highp float;varying float vS;varying vec2 vR;uniform float uMelt;void main(){if(vR.x>0.)discard;float a=(1.-smoothstep(.35,1.,abs(vS)))*(1.-.82*uMelt);gl_FragColor=vec4(mix(vec3(1.15,.80,.42),vec3(.42,1.0,1.12),vR.y)*a,a*.6);}', uniforms: { uRes: res, uPx: u.uPx ?? { value: 0 }, uW: { value: 1.25 }, uMelt: u.uMelt, uFrom: u.uFrom, uEdge: u.uEdge }, side: THREE.DoubleSide, ...GLOW }));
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
    this.plan = plan; this.lie = lie; const G = lie?.area?.grounds; this.u.uSnow.value.set(...snowOf(lie?.area?.id, this.north = this.northern(plan, lie)), 1 / this.u.uRise.value); this.u.uLevels.value = { peaks: 500, desert: 0, delta: 0 }[lie?.area?.id] ?? (this.u.uPeak.value > 500 ? 200 : 100); this.u.uSoilA.value.set(...(G?.[0]?.colour ?? [0.046, 0.066, 0.030])); this.u.uSoilB.value.set(...(G?.[1]?.colour ?? [0.170, 0.152, 0.130])); this.heightAt = heightAt; this.ready = false; this.k = 2 / plan.span; this.land.geometry.setDrawRange(0, 0); this.lines.visible = this.lamps.visible = this.made.visible = false;
    const net = (k, g) => { const s = k < 0 ? -1 : 1, a = Math.abs(k), room = s < 0 ? 1 + g : 1 - g; return g + s * room * (0.42 * a + 0.58 * a * a * a); }, gx = clamp(goal[0], -0.8, 0.8), gz = clamp(goal[1], -0.8, 0.8);
    // (one point in the middle of the picture lies on the goal whatever its side: the net runs from -1 to 1 either way of it)
    const R = 1.014; for (let i = 0; i < SIDE; i++) { const t = i / (SIDE - 1) * 2 - 1; this.xs[i] = net(t, gx / R) * R; this.zs[i] = net(t, gz / R) * R; }
    // which stretches of the table have any land at all: most of it is open sea, and need not be asked about
    const S = plan.span / 2; this.isles = lie?.area ? [{ x: 0, z: 0, r: 9 }] : (lie?.islands ?? []).map(s => ({ x: wrap(s.x - plan.centre[0]) / S, z: wrap(s.z - plan.centre[1]) / S, r: (s.radius ?? 6000) / S })); this.job = this.steps();
  }
  bare() { this.plan = this.job = null; this.ready = false; this.land.geometry.setDrawRange(0, 0); this.lines.visible = this.lamps.visible = this.made.visible = false; }          // (nothing lies there yet)
  height(x, z) { return this.heightAt(this.plan.centre[0] + x * this.plan.span / 2, this.plan.centre[1] + z * this.plan.span / 2); }

  // Works for about so many milliseconds; true when all of it is done.
  work(ms) {
    if (this.ready || !this.plan) return this.ready;
    const end = performance.now() + ms; do { const r = this.job.next(); if (r.done) return this.ready = true; if (r.value === 'frame') return false; } while (performance.now() < end); return false;      // (a 'frame': what is ready now goes to the chip with this picture, the rest with the next)
  }
  // Is it Hoarfell that lies here, snow from the shore up?
  northern(plan, lie) { return !lie?.area && (lie?.islands ?? []).some(s => s.kind === 'north' && Math.hypot(wrap(s.x - plan.centre[0]), wrap(s.z - plan.centre[1])) < plan.span * 0.5 + (s.radius ?? 6000) * 0.4); }
  // Who is asked for the heights: a country's own sum at every point (the squares it keeps for the flying are 20 m wide, and to fill sixteen of them for each point here took fifteen times as long)
  asker() {
    const L = this.lie, A = L?.area, c = this.plan.centre, m = this.plan.span / 2; if (!A?.height || !L.heights) return (x, z) => this.heightAt(c[0] + x * m, c[1] + z * m);
    const H = A.size / 2 - 640, G = L.heights; return (x, z) => { const X = wrap(c[0] + x * m - MID), Z = wrap(c[1] + z * m - MID); return X > -H && X < H && Z > -H && Z < H && !G.whole ? A.height(X, Z) : G.at(X, Z); };
  }
  *steps() {
    yield* gritSteps(); if (!this.grit.sent) { this.grit.image.data.set(gritOf()); this.grit.needsUpdate = this.grit.sent = true; }
    const { xs, zs, lie } = this, S = SIDE, Q = S * S, area = lie?.area, m = this.plan.span / 2, rise = this.u.uRise.value, c0 = this.plan.centre, ask = this.asker(), h = new Float32Array(Q), a = new Float32Array(Q), b = new Float32Array(Q), wide = new Float32Array(Q);
    // the heights, as the world gives them, at every point; and where there is land at all
    let any = 0; for (let j = 0; j < S; j++) { const z = zs[j], near = this.isles.filter(s => Math.abs(z - s.z) < s.r), o = j * S; let c = 0; for (let i = 0; i < S; i++) { const x = xs[i]; let v = 0; if (x * x + z * z < 1.06) for (const s of near) if (Math.abs(x - s.x) < s.r) { v = ask(x, z); c++; break; } h[o + i] = v; } any += c; if (c > 40 || j % 32 === 31) yield; }
    // lakes that stand over the land have its bed under them: s, how far in the water a point is (metres; under nothing: on land)
    const wet = area?.water || area?.levels ? new Float32Array(Q).fill(-999) : null, W = {};
    if (area?.water) { const get = (i, j) => { const x = xs[i], z = zs[j]; return x * x + z * z > 1.06 ? -999 : area.water(wrap(c0[0] + x * m - MID), wrap(c0[1] + z * m - MID), W); };      // (every other point is asked, how far it is to a bank is a smooth thing; and near one all of them)
      for (let j = 0; j < S; j += 2) { const o = j * S; for (let i = 0; i < S; i += 2) wet[o + i] = get(i, j); for (let i = 1; i < S; i += 2) wet[o + i] = i < S - 1 ? (wet[o + i - 1] + wet[o + i + 1]) / 2 : wet[o + i - 1]; if (j) for (let i = 0; i < S; i++) wet[o - S + i] = (wet[o + i] + wet[o - 2 * S + i]) / 2; if (j % 8 === 6) yield; } for (let i = 0; i < S; i++) wet[(S - 1) * S + i] = wet[(S - 2) * S + i];
      for (let j = 0, n = 0; j < S; j++) { const o = j * S; for (let i = j & 1 ? 0 : 1; i < S; i += j & 1 ? 1 : 2) { const v = wet[o + i], y = (xs[Math.min(S - 1, i + 1)] - xs[Math.max(0, i - 1)]) * m; if (v < y * 1.5 && v > -y * 2 - 40) { wet[o + i] = get(i, j); n++; } } if (n > 1200 || j % 32 === 31) { n = 0; yield; } } }
    for (const l of area?.levels ?? []) { const B = l.box; for (let j = 0; j < S; j++) { const Z = wrap(c0[1] + zs[j] * m - MID); if (B && (Z < B[1] || Z > B[3])) continue; for (let i = 0; i < S; i++) { const X = wrap(c0[0] + xs[i] * m - MID); if (B && (X < B[0] || X > B[2]) || !l.inside(X, Z)) continue; const q = j * S + i, d = l.y - h[q]; wet[q] = Math.max(wet[q], Math.min(200, d * 1.2)); if (d > 0) h[q] = l.y; } } yield; }
    // the shore, as a smooth line: how much of what lies round each point is land; more than half, and the point is land
    const phi = new Float32Array(Q); for (let q = 0; q < Q; q++) { a[q] = h[q] > 0.3 ? 1 : 0; if (h[q] < 0) h[q] = 0; } yield;
    for (let go = 0; go < 3; go++) for (let j = 0, f = go ? b : a; j < S; j++) { if (go && !j) b.set(phi); const o = j * S, up = j ? o - S : o, dn = j < S - 1 ? o + S : o; for (let i = 0; i < S; i++) { const l = i ? i - 1 : 0, r = i < S - 1 ? i + 1 : i, v = phi[o + i] = (3 * (3 * f[o + i] + f[o + l] + f[o + r]) + 3 * f[up + i] + f[up + l] + f[up + r] + 3 * f[dn + i] + f[dn + l] + f[dn + r]) / 25; if (go === 2) h[o + i] = v > 0.5 ? Math.max(h[o + i], 0.5) : 0; } if (j % 48 === 47) yield; }
    // how far every point of the sea is from it, in metres (two sweeps, eight neighbours)
    const d = a; let sea = 0; for (let i = 0; i < Q; i++) sea += (d[i] = h[i] > 0.4 ? 0 : 60000) ? 1 : 0; yield;
    if (sea) { const sw = dir => { const first = dir > 0 ? 0 : S - 1; return function* () { for (let n = 0, j = first; n < S; n++, j += dir) { const o = j * S, up = o - dir * S, dz = n ? Math.abs(zs[j] - zs[j - dir]) * m : 1e9; for (let c = 0, i = first; c < S; c++, i += dir) { const q = o + i; let v = d[q]; if (v === 0) continue; const l = c ? Math.abs(xs[i] - xs[i - dir]) * m : 1e9, r = c < S - 1 ? Math.abs(xs[i + dir] - xs[i]) * m : 1e9; let t; if (c && (t = d[q - dir] + l) < v) v = t; if (n) { if ((t = d[up + i] + dz) < v) v = t; if (c && (t = d[up + i - dir] + Math.sqrt(l * l + dz * dz)) < v) v = t; if (c < S - 1 && (t = d[up + i + dir] + Math.sqrt(r * r + dz * dz)) < v) v = t; } d[q] = v; } if (n % 48 === 47) yield; } }; };
      yield* sw(1)(); yield* sw(-1)(); yield* blur(d, d, S, 5, wide); }
    // into the picture: its height (land) or how far it is from the shore (sea, less than nothing), its lean, and the smooth field whose middle is the shore line
    const D = this.map.image.data, F = THREE.DataUtils.toHalfFloat;
    for (let j = 0; j < S; j++) {
      const c = j ? j - 1 : 0, e = j < S - 1 ? j + 1 : j, fz = rise / ((zs[e] - zs[c]) * m);
      for (let i = 0; i < S; i++) {
        const q = j * S + i, o = q * 4, v = h[q], f = phi[q]; if (f <= 0) { D[o] = F(-Math.min(d[q], 60000)); D[o + 1] = D[o + 2] = 0; D[o + 3] = 47104; continue; }      // (47104: -0.5)
        const l = i ? i - 1 : 0, r = i < S - 1 ? i + 1 : i;
        D[o] = F(v > 0 ? v : -d[q]); D[o + 1] = F((h[j * S + r] - h[j * S + l]) / ((xs[r] - xs[l]) * m) * rise); D[o + 2] = F((h[e * S + i] - h[c * S + i]) * fz); D[o + 3] = F(f - 0.5);
      }
      if (j % 24 === 23) yield;
    }
    this.map.needsUpdate = true; yield 'frame';
    // its skin: the sun and the shadows, ridge and hollow by what lies round a point near by and further off, the water, the trees
    const K = this.skin.image.data, one = this.k * rise, near = a, far = b; yield* blur(h, near, S, 2, wide); yield* sunSteps(near, S, xs, zs, one, K, 0); yield* blur(h, far, S, 10, wide);
    if (wet) { for (let j = 0; j < S; j++) { const o = j * S, cz = (zs[Math.min(S - 1, j + 1)] - zs[Math.max(0, j - 1)]) / 2; for (let i = 0; i < S; i++) wet[o + i] = clamp(wet[o + i] / ((cz + (xs[Math.min(S - 1, i + 1)] - xs[Math.max(0, i - 1)]) / 2) / 2 * m) + 0.55, -3, 3); if (j % 96 === 95) yield; } yield* blur(wet, wet, S, 1, wide); yield* blur(wet, wet, S, 1, wide); }      // (in points of the picture now; a stream narrower than a point is a point wide)
    for (let j = 0; j < S; j++) { const o = j * S, cz = (zs[Math.min(S - 1, j + 1)] - zs[Math.max(0, j - 1)]) / 2; for (let i = 0; i < S; i++) { const q = o + i, v = h[q]; if (v <= 0) { K[q * 4 + 1] = 128; K[q * 4 + 2] = 0; continue; } const cell = (cz + (xs[Math.min(S - 1, i + 1)] - xs[Math.max(0, i - 1)]) / 2) / 2, e = (v - near[q]) * one / cell * 0.62 + (v - far[q]) * one / cell * 0.17;
      K[q * 4 + 1] = 127.5 + 127 * e / (1 + Math.abs(e)); K[q * 4 + 2] = wet ? 127.5 + wet[q] * 42 : 0; } if (j % 32 === 31) yield; }
    // what lies there: asked for each corner of the net, the trees spread between them
    const T = this.tint.array, C4 = [0, 0, 0, 0], tree = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) { const y = Math.min(S - 1, j * STEP), z = zs[y]; for (let i = 0; i < N; i++) { const x = Math.min(S - 1, i * STEP), q = y * S + x, t = (j * N + i) * 4, X = xs[x]; let v = h[q]; if (v <= 0) v = 0.5; if (X * X + z * z > 1.06) continue; const g = q * 4, st = Math.hypot(THREE.DataUtils.fromHalfFloat(D[g + 1]), THREE.DataUtils.fromHalfFloat(D[g + 2])) / rise; coverAt(lie, wrap(c0[0] + X * m), wrap(c0[1] + z * m), v, st, C4, this.north); for (let e = 0; e < 3; e++) T[t + e] = clamp(C4[e] * 255, 0, 255); tree[j * N + i] = clamp(C4[3] * 255, 0, 255);
      const cell = (xs[Math.min(S - 1, x + 2)] - xs[Math.max(0, x - 2)]) / 4; T[t + 3] = clamp(0.62 + (v - far[q]) * one / cell * 0.055, 0.04, 1) * 255; } if (j % 8 === 7) yield; }
    for (let j = 0; j < S; j++) { const v = Math.min(N - 1.001, j / STEP), J = Math.floor(v), f = v - J; for (let i = 0; i < S; i++) { const u = Math.min(N - 1.001, i / STEP), I = Math.floor(u), g = u - I, t = J * N + I; K[(j * S + i) * 4 + 3] = (tree[t] * (1 - g) + tree[t + 1] * g) * (1 - f) + (tree[t + N] * (1 - g) + tree[t + N + 1] * g) * f; } if (j % 64 === 63) yield; }
    this.skin.needsUpdate = true; yield 'frame';
    yield* this.net(h, phi, near); yield* this.built();
  }
  *net(h, phi, even) {                         // the corners, and of the cells between them only those with land in them
    const { xs, zs, pos } = this, k = this.k * this.u.uRise.value, I = this.index.array, uv = this.uvs.array, S = SIDE; let n = 0;
    // (a corner stands as high as what lies round it does: the net is half as fine as the picture, and a wall across it was a saw)
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const q = (j * N + i) * 3, a = Math.min(SIDE - 1, i * STEP), b = Math.min(SIDE - 1, j * STEP); const o = b * S + a, v = h[o]; let x = xs[a], z = zs[b], U = a + 0.5, Z = b + 0.5, y = v;
      if (a > 0 && b > 0 && a < S - 1 && b < S - 1 && v > 0) y = phi[o] > 0.97 ? (4 * v + 2 * (h[o - 1] + h[o + 1] + h[o - S] + h[o + S]) + h[o - S - 1] + h[o - S + 1] + h[o + S - 1] + h[o + S + 1]) / 16 : v;
      // (a corner in the sea with land beside it comes in to the shore line itself: the land ends in a smooth line and not in steps)
      if (v <= 0 && phi[o] > 0.004 && a > 0 && b > 0 && a < S - 1 && b < S - 1) { const gx = (phi[o + 1] - phi[o - 1]) / 2, gz = (phi[o + S] - phi[o - S]) / 2, g2 = gx * gx + gz * gz, t = g2 > 1e-7 ? (0.5 - phi[o]) / g2 : 0, l = Math.hypot(gx, gz) * t, c = l > STEP * 1.15 ? STEP * 1.15 / l : 1, du = gx * t * c, dz = gz * t * c; U += du; Z += dz; x += du * (xs[a + 1] - xs[a]); z += dz * (zs[b + 1] - zs[b]); }
      pos[q] = x; pos[q + 1] = y * k; pos[q + 2] = z; uv[(j * N + i) * 2] = U / S; uv[(j * N + i) * 2 + 1] = Z / S; } if (j % 64 === 63) yield; }
    { const g = this.slab.geometry, P = g.attributes.position, T = g.attributes.top, at = (A, v) => { let i = 0, e = N - 2; while (i < e) { const c = (i + e + 1) >> 1; if (A[Math.min(S - 1, c * STEP)] <= v) i = c; else e = c - 1; } const p = A[i * STEP], q = A[Math.min(S - 1, i * STEP + STEP)]; return i + (v - p) / (q - p || 1); }; let most = 0;
      for (let i = 0; i <= RING; i++) { const t = i / RING * Math.PI * 2, x = Math.cos(t), z = Math.sin(t), u = at(xs, x), v = at(zs, z), a = Math.floor(u), b = Math.floor(v), f = u - a, e = v - b, y = (p, q) => pos[(q * N + p) * 3 + 1], h1 = (y(a, b) * (1 - f) + y(a + 1, b) * f) * (1 - e) + (y(a, b + 1) * (1 - f) + y(a + 1, b + 1) * f) * e, up = h1 > 0.001 ? h1 + 0.0008 : -0.003; most = Math.max(most, h1); for (let s = 0; s < 2; s++) { P.setXYZ(i * 2 + s, x * 0.9995, s ? -0.003 : up, z * 0.9995); T.setX(i * 2 + s, up); } } P.needsUpdate = T.needsUpdate = true; this.slab.visible = most > 0.004; } yield;
    // (each cell is cut along the line on which its two ends stand more nearly level: along a ridge, not across it)
    for (let j = 0; j < N - 1; j++) { for (let i = 0; i < N - 1; i++) {
      const a = j * N + i, x = pos[a * 3], z = pos[a * 3 + 2]; if (x * x + z * z > 1.06) continue; const yp = pos[a * 3 + 1], yq = pos[a * 3 + 4], yr = pos[(a + N) * 3 + 1], yt = pos[(a + N) * 3 + 4], p = yp > 0, q = yq > 0, r = yr > 0, t = yt > 0;
      if (p && q && r && t && Math.abs(yp - yt) < Math.abs(yq - yr)) { I[n++] = a; I[n++] = a + N; I[n++] = a + N + 1; I[n++] = a; I[n++] = a + N + 1; I[n++] = a + 1; continue; }
      if (p || q || r) { I[n++] = a; I[n++] = a + N; I[n++] = a + 1; } if (q || r || t) { I[n++] = a + 1; I[n++] = a + N; I[n++] = a + N + 1; }
    } if (j % 48 === 47) yield; }
    this.at.needsUpdate = this.index.needsUpdate = this.tint.needsUpdate = this.uvs.needsUpdate = true; this.index.clearUpdateRanges(); this.index.addUpdateRange(0, n); this.land.geometry.setDrawRange(0, n); this.land.visible = n > 0;
    const M = this.M; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const f = (v, A) => { const t = clamp(v * SIDE - 0.5, 0, SIDE - 1), e = Math.min(SIDE - 2, Math.floor(t)); return A[e] + (A[e + 1] - A[e]) * (t - e); }, q = (j * M + i) * 3; this.sp[q] = f(i / (M - 1), xs); this.sp[q + 1] = 0; this.sp[q + 2] = f(j / (M - 1), zs); }
    this.sAt.needsUpdate = true; yield 'frame';
  }
  *built() {                                      // what people have built (briefing-built.js), the streets and roads, lamps
    const c = this.plan.centre, k = this.k, up = this.u.uRise.value, land = this.lie?.area ?? null, L = [], lamp = [], put = (x, z, y) => { const X = wrap(x - c[0]) * k, Z = wrap(z - c[1]) * k; return X * X + Z * Z > 1 ? null : new THREE.Vector3(X, (y ?? this.heightAt(x, z)) * k * up + 0.0012, Z); };
    const way = (pts, w = 1) => { const p = pts.map(q => put(q[0], q[1], q[2])); if (p.every(Boolean)) L.push([p, w, 0]); }, o = land ? MID : 0, S = new Solid([c[0] - o, c[1] - o], k, up, (x, z) => this.heightAt(x + o, z + o)); yield* built(S, land?.id ?? null, this.lie);
    for (const [pts, w, hue] of S.L) { const p = pts.map(q => put(q[0] + o, q[2] + o, q[1])); if (p.every(Boolean)) L.push([p, w, hue]); } for (const q of S.lamps) { const p = put(q[0] + o, q[2] + o, q[1]); if (p) lamp.push(p); }
    { const g = new THREE.BufferGeometry(), n = S.P.length / 3, I = n > 65535 ? new Uint32Array(n * 1.5) : new Uint16Array(n * 1.5); for (let i = 0, q = 0; i < n; i += 4) { I[q++] = i; I[q++] = i + 1; I[q++] = i + 2; I[q++] = i; I[q++] = i + 2; I[q++] = i + 3; }
      if (n) { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(S.N), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(Uint8Array.from(S.C, v => Math.min(255, v)), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(S.U), 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.made.geometry.dispose(); this.made.geometry = g; } this.made.visible = n > 0; } yield;
    // (a country says itself what roads and pipelines cross it)
    for (const w of land?.ways ?? []) { if (w.kind === 'river' && land.water) continue; const fine = [], step = this.plan.span / 90; w.line.forEach((q, i) => { const a = w.line[i - 1]; if (a) { const n = Math.min(60, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / step)); for (let e = 1; e < n; e++) fine.push([a[0] + (q[0] - a[0]) * e / n, a[1] + (q[1] - a[1]) * e / n]); } fine.push(q); });          // (as fine as follows the ground)
      const p = fine.map(q => put(q[0] + MID, q[1] + MID)); for (let i = 0, from = 0; i <= p.length; i++) if (i === p.length || !p[i]) { if (i - from > 1) L.push([p.slice(from, i), w.kind === 'road' ? 0.55 : w.kind === 'rail' ? 1.0 : 0.7, w.kind === 'pipe' ? 1 : 0]); from = i + 1; } yield; }
    if (!land) for (const t of TOWNS) { const m = put(t.x, t.z); if (!m) continue; const f = frameOf(t), at = (u, v) => [t.x + f.ax * u - f.az * v, t.z + f.az * u + f.ax * v];
      for (const s of streetsOf(t)) { way(s.pts.filter((q, i) => i % 3 === 0 || i === s.pts.length - 1).map(q => at(q[0], q[1])), s.rank < 2 || s.rank === 20 ? 0.8 : 0.45); if (s.rank !== 20) for (let i = 2; i < s.pts.length; i += 6) { const q = put(...at(s.pts[i][0], s.pts[i][1])); if (q) { q.y += 0.001; lamp.push(q); } } } yield;
      for (const r of [...t.roads, ...(t.lanes ?? [])]) { const p = []; for (let i = 1; i < r.length; i++) for (let e = 0; e < 4; e++) p.push([r[i - 1][0] + (r[i][0] - r[i - 1][0]) * e / 4, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * e / 4]); p.push(r[r.length - 1]); way(p, 0.7); } }
    let n = 0; for (const [p] of L) n += p.length; const P = new Float32Array(n * 6), A = new Float32Array(n * 6), B = new Float32Array(n * 6), E = new Float32Array(n * 6), I = []; let v = 0;
    for (const [p, w, hue] of L) for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], e = p[Math.min(p.length - 1, i + 1)]; for (let s = 0; s < 2; s++, v++) { p[i].toArray(P, v * 3); a.toArray(A, v * 3); e.toArray(B, v * 3); E[v * 3] = s ? 1 : -1; E[v * 3 + 1] = w; E[v * 3 + 2] = hue; } if (i) I.push(v - 4, v - 3, v - 2, v - 2, v - 3, v - 1); }
    this.lines.geometry.dispose(); const g = this.lines.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('pa', new THREE.BufferAttribute(A, 3)); g.setAttribute('pb', new THREE.BufferAttribute(B, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 3)); g.setIndex(I); this.lines.visible = n > 0;
    this.lamps.geometry.dispose(); this.lamps.geometry = new THREE.BufferGeometry().setFromPoints(lamp.length ? lamp : [new THREE.Vector3(9, 0, 9)]); this.lamps.visible = lamp.length > 0; yield;
  }
}
