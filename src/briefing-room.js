// The place the hologram table stands in, and the table as a thing: a bay beside the hangar at night, nobody in it (Spencer's wish, round 40).
// The room is not modelled here. Its light was worked out once, with real rays (tools/bakeroom.mjs), into two small pictures of what one sees all round from over the middle of the table, out of focus as
// the far end of a room is in a photograph; walls and floor are a plain box they are laid on from there, so that they shift rightly as the eye goes round. The same picture is what metal, floor and glass mirror.
// The second picture says how much of the table's own light comes to each place (it takes the colour of what comes up), how much a flash outside lights up, and where the glass of the doors is (rain runs there).
import * as THREE from 'three';
import { mat, GLOW } from './briefing-ground.js';

// (the measure: the glass of the table is 1 from the middle, the floor 1.15 under it; EYE: from where the picture was taken; BEND: how it is laid out, up and down; LIFT: its brightest light)
export const ROOM = { x: 6.2, z: 5.2, floor: -1.15, roof: 4.0 }, EYE = [0, 0.9, 0], BEND = 0.6, LIFT = 1.6;
const f3 = v => v.toFixed(3), BOX = `vec3(${f3(ROOM.x)},${f3((ROOM.roof - ROOM.floor) / 2)},${f3(ROOM.z)})`, MID = `vec3(0.,${f3((ROOM.roof + ROOM.floor) / 2)},0.)`;
// `roomAt(p, lod)`: the light at a place of its walls, softer with `lod`; `roomSee(p, d, lod)`: what is seen from p that way; `roomLit` the same without the table's own light on it (one look, not two). Both in the room's own bearings (`rs` turns into them)
export const SEE = `uniform sampler2D uRoom,uRoom2;uniform float uRoomK;uniform vec2 uTurn;uniform vec3 uHolo;uniform float uFlash;
vec3 rs(vec3 v){return vec3(uTurn.x*v.x-uTurn.y*v.z,v.y,uTurn.y*v.x+uTurn.x*v.z);}
vec2 rmUv(vec3 p){vec3 d=p-vec3(0.,${f3(EYE[1])},0.);float t=d.y/max(length(d.xz),1e-3);return vec2(atan(d.z,d.x+(d.x==0.?1e-5:0.))*.15915494+.5,.5+.5*t/(${f3(BEND)}+abs(t)));}
vec3 roomAt(vec3 p,float lod){vec2 q=rmUv(p);vec3 c=textureLod(uRoom,q,lod).rgb;c*=c*${f3(LIFT)};vec2 s=textureLod(uRoom2,q,max(lod-1.,0.)).rg;s*=s;return c*uRoomK+uHolo*s.r*.55+vec3(.75,.88,1.1)*s.g*uFlash;}
vec3 roomHit(vec3 p,vec3 d){vec3 e=d+vec3(equal(d,vec3(0.)))*1e-5,q=max((${BOX}+${MID}-p)/e,(${MID}-${BOX}-p)/e);return p+d*min(min(q.x,q.y),q.z);}
vec3 roomSee(vec3 p,vec3 d,float lod){return roomAt(roomHit(p,d),lod);}
vec3 roomLit(vec3 p,vec3 d,float lod){vec3 c=textureLod(uRoom,rmUv(roomHit(p,d)),lod).rgb;return c*c*(${f3(LIFT)}*uRoomK);}\n`;
const FALL = 'uniform sampler2D uSky;uniform vec2 uPix;uniform float uSkyK;vec3 toSky(vec3 c,float k){if(uSkyK>0.){vec2 q=gl_FragCoord.xy*uPix;c=mix(c,texture2D(uSky,vec2(q.x,1.-q.y)).rgb,uSkyK*k);}return c;}\n';      // (the sky of the flight to come, over all of it at the end of the fall)

// ---- the table: turned out of one line, from the edge of its glass over the ring with the bearings to the foot. Each stretch: from [r, y] to [r, y], what it is of (`m` in BODY), how worn its two ends are
const TURN = [
  [[1.0085, -0.0015], [1.0165, -0.012], 0, 0, 0], [[1.0165, -0.012], [1.018, -0.030], 0, 0, 0], [[1.018, -0.030], [1.034, -0.030], 1, 0, 0], [[1.034, -0.030], [1.036, -0.004], 2, 0, 0.6], [[1.036, -0.004], [1.040, 0.0], 2, 1, 1],
  [[1.040, 0.0], [1.046, 0.0], 2, 1, 0], [[1.046, 0.0], [1.142, 0.0], 2, 0, 0], [[1.142, 0.0], [1.148, 0.0], 2, 0, 1], [[1.148, 0.0], [1.152, -0.004], 2, 1, 1], [[1.152, -0.004], [1.154, -0.016], 3, 0.4, 0], [[1.154, -0.016], [1.250, -0.016], 3, 0, 0], [[1.250, -0.016], [1.264, -0.0175], 3, 0, 1], [[1.264, -0.0175], [1.277, -0.030], 3, 1, 1], [[1.277, -0.030], [1.2775, -0.042], 4, 1, 0], [[1.2775, -0.042], [1.2795, -0.140], 4, 0, 0], [[1.2795, -0.140], [1.280, -0.150], 4, 0, 1],
  [[1.280, -0.150], [1.262, -0.166], 4, 1, 0.4], [[1.262, -0.166], [1.225, -0.170], 5, 0, 0], [[1.225, -0.170], [1.225, -0.222], 5, 0, 0], [[1.225, -0.222], [1.262, -0.226], 4, 0.2, 0.6], [[1.262, -0.226], [1.261, -0.240], 4, 0.9, 0], [[1.261, -0.240], [1.250, -0.390], 4, 0, 0.3], [[1.250, -0.390], [1.020, -0.560], 4, 0.3, 0], [[1.020, -0.560], [0.760, -0.600], 6, 0, 0], [[0.760, -0.600], [0.720, -1.02], 6, 0, 0], [[0.720, -1.02], [0.86, -1.10], 6, 0.8, 0.5], [[0.86, -1.10], [0.87, -1.15], 6, 0.5, 0.2],
];
export const EYES = 12, LENS = { r: 1.172, y: 0.040, up: 0.30 };      // (the ring of projectors: how many, where their glass is, how steeply they look in)
function bodyShape() {
  const P = [], N = [], U = [], I = [], A = 112, put = (p, n, u) => { P.push(...p); N.push(...n); U.push(...u); return P.length / 3 - 1; };
  for (const [a, b, m, w0, w1] of TURN) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nr = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, from = P.length / 3; for (let i = 0; i <= A; i++) { const t = i / A * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); put([a[0] * c, a[1], a[0] * s], [nr * c, ny, nr * s], [m, w0]); put([b[0] * c, b[1], b[0] * s], [nr * c, ny, nr * s], [m, w1]); } for (let i = 0; i < A; i++) { const q = from + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  // the projectors: a foot screwed to the ring, a short barrel that looks up and in, its glass
  for (let k = 0; k < EYES; k++) { const t = (k + 0.5) / EYES * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), at = (r, y, q) => [r * c - q * s, y, r * s + q * c], way = (r, y, q) => [r * c - q * s, y, r * s + q * c];      // (r outward, y up, q along the rim)
    const quad = (a, b, d, e, n, m, w) => { const q = [a, b, d, e].map(v => put(at(...v), way(...n), [m, w])); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
    { const r0 = 1.178, r1 = 1.246, y0 = -0.016, y1 = 0.004, w = 0.036, v = 0.028; quad([r0, y1, -v], [r0, y1, v], [r1, y1, v], [r1, y1, -v], [0, 1, 0], 7, 0.5); quad([r0 - 0.006, y0, -w], [r0 - 0.006, y0, w], [r0, y1, v], [r0, y1, -v], [-0.9, 0.42, 0], 7, 0.8); quad([r1 + 0.006, y0, -w], [r1 + 0.006, y0, w], [r1, y1, v], [r1, y1, -v], [0.9, 0.42, 0], 7, 0.8); for (const e of [-1, 1]) quad([r0 - 0.006, y0, e * w], [r1 + 0.006, y0, e * w], [r1, y1, e * v], [r0, y1, e * v], [0, 0.42, e * 0.9], 7, 0.8); }
    const S = 12, ca = Math.cos(LENS.up), sa = Math.sin(LENS.up), ring = (d, R) => Array.from({ length: S + 1 }, (_, i) => { const e = i / S * Math.PI * 2, x = Math.cos(e), y = Math.sin(e); return { p: [LENS.r + d * ca + y * R * sa, LENS.y - d * sa + y * R * ca, x * R], n: [y * sa, y * ca, x] }; }), band = (a, b, m, w, n) => { const f = P.length / 3; for (let i = 0; i <= S; i++) { put(at(...a[i].p), way(...(n ?? a[i].n)), [m, w]); put(at(...b[i].p), way(...(n ?? b[i].n)), [m, w]); } for (let i = 0; i < S; i++) I.push(f + i * 2, f + i * 2 + 1, f + i * 2 + 2, f + i * 2 + 1, f + i * 2 + 3, f + i * 2 + 2); };
    const inw = [-ca, sa, 0]; band(ring(0.058, 0.021), ring(0.012, 0.021), 7, 0.1); band(ring(0.012, 0.021), ring(0.012, 0.026), 7, 0.9, inw); band(ring(0.012, 0.026), ring(-0.008, 0.026), 7, 0.5); band(ring(-0.008, 0.026), ring(-0.008, 0.0185), 7, 1, inw); band(ring(-0.008, 0.0185), ring(0.002, 0.016), 7, 0); { const g = ring(0.002, 0.016), f = put(at(LENS.r + 0.002 * ca, LENS.y - 0.002 * sa, 0), way(...inw), [8, 1]); for (const q of g) put(at(...q.p), way(...inw), [8, 0]); for (let i = 0; i < S; i++) I.push(f, f + 1 + i, f + 2 + i); }
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); g.setIndex(I); return g;
}
// (the room's soft light on it is asked for at its corners: it changes slowly)
const BODY_V = 'precision highp float;varying vec3 vW;varying vec3 vN;varying vec2 vU;varying vec3 vSoft;\n' + SEE + `void main(){vU=uv;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec3 n=rs(normal);vSoft=roomLit(rs(vW),normalize(n+vec3(0.,.35,1e-3)),6.3)*2.3+vec3(.030,.036,.040)*(1.1+n.y);gl_Position=projectionMatrix*viewMatrix*w;}`;
const BODY = SEE + FALL + `varying vec3 vSoft;uniform sampler2D uMarks,uGrit;uniform vec4 uCall;uniform float uVoice,uGrow;void main(){float r=length(vW.xz),m=floor(vU.x+.5),w=vU.y;vec2 rd=vW.xz/r;vec3 v=normalize(cameraPosition-vW),n=normalize(vN),R3=vec3(rd.x,0.,rd.y);if(dot(n,v)<0.&&m<6.5)n=-n;
  float b=atan(vW.z*.79864-vW.x*.60182,vW.x*.79864+vW.z*.60182)/6.2831853,a=b+.102778;vec2 pol=vec2(a*6.2831853*r,abs(n.y)>.5?r:vW.y);
  vec4 ga=texture2D(uGrit,pol*vec2(1.1,3.1)),gb=texture2D(uGrit,pol*vec2(5.3,15.)+.37);float g1=ga.a,g2=gb.a,px=fwidth(pol.y)+fwidth(pol.x)*.3;vec3 al=vec3(.055,.060,.066),em=vec3(0.);float ro=.42,F0=.10,dk=1.,nv0=clamp(dot(n,v),0.,1.);
  if(m<.5){al=vec3(.004,.012,.014);ro=.08;F0=.05;em=uHolo*.62*(1.-smoothstep(0.,.010,abs(vW.y+.004)));}
  else if(m<1.5){al=vec3(.01);dk=.35;em=mix(uHolo*2.1,uCall.rgb*1.1,uCall.a)*(1.-smoothstep(.0028,.0062,abs(r-1.026)));}
  else if(m<2.5){al=vec3(.095,.102,.108);ro=.34;F0=.34;float f=1.-smoothstep(.0009,.0035,px);n=normalize(n+R3*(texture2D(uGrit,vec2(a*.6,r*31.)).a-.5)*.20*f);al*=.75+.5*g1;}
  else if(m<4.5){al=mix(vec3(.052,.058,.061),vec3(.082,.090,.094),g1);if(m>3.5)al*=1.5;ro=.46;F0=.075;n=normalize(n+vec3(gb.r-.502,0.,gb.g-.502)*.10);if(m>3.5){float s=abs(fract(a*24.)-.5);al*=1.-.75*smoothstep(.490,.4965,s);}}
  else if(m<5.5){al=vec3(.012);float s=abs(fract(a*180.)-.5);dk=.3;em=uHolo*.26*smoothstep(.17,.12,s)*step(vW.y,-.176);}
  else if(m<6.5){al=vec3(.022,.024,.026)*(.6+.8*g1);ro=.55;F0=.05;}
  else if(m<7.5){al=vec3(.028,.030,.033);ro=.36;F0=.09;}
  else{al=vec3(.004);ro=.05;F0=.08;em=mix(uHolo,uCall.rgb*.8,uCall.a*.7)*(1.6+5.*w*nv0*nv0);}
  if(m>1.5&&m<7.5){float e=smoothstep(.80,1.02,w+.34*(g1-.5)+.42*(g2-.5));e*=m<2.5?.45:.85;al=mix(al,vec3(.155,.162,.170),e*.8);ro=mix(ro,.34,e);F0=mix(F0,.42,e*.8);float gr=smoothstep(.55,.80,ga.b);al*=1.-.35*gr;ro+=.12*gr;}
  // screws round the outer ring, two between every two projectors, let into the metal
  if(m>2.5&&m<3.5&&n.y>.5){float k=a*24.+.25,ci=floor(k+.5);vec2 q=vec2((k-ci)/24.*6.2831853*r,r-1.222);float d=length(q),s=1.-smoothstep(.0118,.0132,d),h=max(abs(q.x)*.866+abs(q.y)*.5,abs(q.y));al=mix(al,vec3(.20,.20,.195),s*.85);F0=mix(F0,.42,s);ro=mix(ro,.28,s);float bev=smoothstep(.0078,.0112,d)*s;n=normalize(n+vec3(q.x*rd.y+q.y*rd.x,0.,-q.x*rd.x+q.y*rd.y)/max(d,1e-4)*bev*-.7);dk*=1.-.9*(1.-smoothstep(.0052,.0062,h));dk*=1.-.6*smoothstep(.0128,.0136,d)*(1.-smoothstep(.0136,.0165,d));}
  vec3 rp=rs(vW),rr=reflect(-v,n);float nv=clamp(dot(n,v),0.,1.),F=F0+(1.-F0)*pow(1.-nv,5.)*(1.-ro*.85);
  vec3 c=al*vSoft*dk;c+=roomLit(rp,rs(rr),ro*7.5)*F*mix(vec3(1.),al/max(max(al.r,al.g),max(al.b,.01)),step(.2,F0))*dk*1.25;
  // the hologram's own light: a low column over the glass; on the metal that is turned to it, and mirrored where the ray goes through it
  vec3 l=normalize(vec3(-rd.x*.42,.17,-rd.y*.42));float near=exp(-max(r-1.02,0.)*5.5);c+=uHolo*al*(max(dot(n,l),0.)*.9+.12)*near*(m<2.5?1.5:2.6)*dk*step(-.2,vW.y);{float q=max(dot(rr.xz,rr.xz),1e-3),s=-dot(vW.xz,rr.xz)/q,y=vW.y+rr.y*s,o=length(vW.xz+rr.xz*s);c+=uHolo*F*dk*step(0.,s)*step(0.,y)*exp(-max(y,0.)*(4.5+4.*(1.-ro)))*(1.-smoothstep(.75,1.05,o))*1.7;}
  if(m>1.5&&m<2.5&&n.y>.5){float t1=line(a*180.,.8)*step(1.046,r)*step(r,1.062)+line(a*36.,1.)*step(1.046,r)*step(r,1.078);vec2 mu=vec2(-(a+.25),(1.147-r)/.068);float ink=t1;if(mu.y>0.&&mu.y<1.)ink+=texture2D(uMarks,mu).r*step(abs(b),.498);c=mix(c,vec3(.33,.62,.68)*(.30+.7*uGrow),clamp(ink,0.,1.)*.62);}
  // whoever speaks: bars of warm light let into the outer ring
  if(m>2.5&&m<3.5&&vN.y>.9&&uVoice>.004){float x=b*180.,bw=fwidth(x)+1e-4,bi=floor(x+.5),bh=.007+uVoice*.040*smoothstep(.2,.8,ns(vec2(bi*.17,uT*4.)))*(.45+.55*ns(vec2(bi*1.7,uT*11.))),py=fwidth(r)+1e-5;em+=vec3(1.25,.60,.17)*mix(.45,(1.-smoothstep(.27,.27+bw,abs(x-bi))),1.-smoothstep(.3,.9,bw))*smoothstep(1.158-py,1.158,r)*(1.-smoothstep(1.158+bh,1.158+bh+py,r))*min(1.,uVoice*2.2)*.75;}
  c+=em;gl_FragColor=vec4(toSky(c,1.),1.);}`;
const FLOOR = SEE + FALL + `uniform vec4 uCall;uniform sampler2D uGrit;void main(){vec3 p=rs(vW);float r=length(p.xz),px=fwidth(p.x)+fwidth(p.z);vec3 c=roomAt(p,0.),v=normalize(cameraPosition-vW),rv=rs(-v);
  vec4 a=texture2D(uGrit,p.xz*.19+.13),b=texture2D(uGrit,p.xz*1.03),e=texture2D(uGrit,p.xz*5.1);float f=a.a,g=b.a,h=e.a;c*=.50+.66*f+.44*(g-.5)+.30*(h-.5);vec2 j=abs(fract(p.xz/2.6+.5)-.5)*2.6;float jo=min(1.3-j.x,1.3-j.y);c*=1.-.62*(1.-smoothstep(.006,.010+px,jo));
  float q=max(abs(p.x),abs(p.z)),pa=(1.-smoothstep(.040,.046+px,abs(q-2.35)))*(.25+.75*smoothstep(.36,.52,g+.7*(h-.5)));c=mix(c,c*vec3(3.1,2.05,.34),pa);
  vec3 n=normalize(vec3((a.r-.502)*.05+(b.r-.502)*.018,1.,(a.g-.502)*.05+(b.g-.502)*.018)),d=reflect(rv,n);float w=smoothstep(.40,.62,f)*(1.-.7*pa),F=(.030+.80*pow(1.-clamp(dot(n,-rv),0.,1.),4.))*(.5+1.0*w);
  float s=(1.15-.30)/max(d.y,.02),o=length(p.xz+d.xz*s);vec3 m=roomLit(p,d,3.6-2.4*w);m*=smoothstep(1.05,1.42,o);c+=m*F*1.5;
  c*=smoothstep(.55,1.0,r);gl_FragColor=vec4(toSky(c,1.),1.);}`;
const WALL = SEE + FALL + `uniform float uRain;void main(){vec3 p=rs(vW);float lod=0.;float wet=0.;vec3 q=p;if(uRain>0.&&p.z<-${f3(ROOM.z - 0.02)}){float gl=textureLod(uRoom2,rmUv(p),0.).b;if(gl>.02){vec2 e=p.xy*vec2(7.,1.3);float ci=floor(e.x+.7*(ns(vec2(p.y*1.7,floor(e.x)))-.5)),h=h21(vec2(ci,3.));e.y+=uT*(.10+.34*h)+h*40.;float run=smoothstep(.55,.85,ns(vec2(ci*7.7,e.y)));vec2 dr=vec2(ns(p.xy*vec2(7.,4.)+vec2(0.,uT*.22))-.5,ns(p.xy*vec2(6.,5.)+7.+vec2(0.,uT*.19))-.5);q.xy+=(dr*.13+vec2(run*.10*(fract(e.x)-.5),run*.16))*uRain*gl;float fall=ns(vec2(p.x*34.+p.y*4.,p.y*1.7+uT*15.))*ns(vec2(p.x*57.+p.y*7.,p.y*2.3+uT*21.));wet=uRain*gl*(.06*run+.55*smoothstep(.34,.80,fall));lod=.6*uRain;}}
  vec3 c=roomAt(q,lod);if(wet>0.)c+=roomAt(p+vec3(0.,.25,0.),4.6)*wet*1.4+vec3(.004,.006,.008)*wet;gl_FragColor=vec4(toSky(c,1.),1.);}`;
// what the glass mirrors of the room: laid over the sea, which is the glass; land hides it
const GLASS = SEE + `uniform float uGlass,uGrow,uMelt;void main(){float r=length(vW.xz);if(r>1.009)discard;vec3 v=normalize(cameraPosition-vW);float F=.035+.80*pow(1.-clamp(v.y,0.,1.),4.2);vec3 c=roomLit(rs(vW),rs(vec3(-v.x,v.y,-v.z)),.7);c/=1.+5.5*max(c.r,max(c.g,c.b));float k=F*uGlass*(1.-uMelt);gl_FragColor=vec4(c*k*1.5,k*.5);}`;
const RAYS = `uniform vec3 uHolo;uniform vec4 uCall;uniform sampler2D uGrit;uniform float uGrow,uSkyK;void main(){vec3 v=normalize(cameraPosition-vW);float s=clamp(vU.y,0.,1.),e=abs(dot(normalize(vN),v));float a=e*e*smoothstep(0.,.03,s)*pow(1.-s,1.6)/(.13+s*1.7);float d=.30+1.3*texture2D(uGrit,vec2(vW.x+vW.z*.6,vW.y*1.7-vW.z*.5)*.9+vec2(uT*.007,-uT*.004)).a;gl_FragColor=vec4(mix(uHolo,uCall.rgb*.55,uCall.a*.75)*a*d*(.105+.05*uCall.a)*max(0.,1.-2.*uSkyK)*(.35+.65*uGrow),0.);}`;
function raysShape() {      // from each projector's glass a cone of light over the table
  const P = [], N = [], U = [], I = [], S = 14, far = 0.95; for (let k = 0; k < EYES; k++) { const t = (k + 0.5) / EYES * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), up = 0.24, ca = Math.cos(up), sa = Math.sin(up), f = P.length / 3; for (let i = 0; i <= S; i++) { const e = i / S * Math.PI * 2, x = Math.cos(e), y = Math.sin(e); for (const [d, R, h] of [[0.006, 0.014, 0], [far, 0.20, 1]]) { const r = LENS.r - d * ca + y * R * sa, Y = LENS.y + d * sa + y * R * ca, q = x * R; P.push(r * c - q * s, Y, r * s + q * c); N.push(y * sa * c - x * s, y * ca, y * sa * s + x * c); U.push(i / S, h); } } for (let i = 0; i < S; i++) { const q = f + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); g.setIndex(I); return g;
}
// the cables out of the table's foot to the ramps on the floor
function cableShape() {
  const all = [], pts = [[1.0, 0.25, 0.05], [1.0, 0.25, -0.03], [0.9, -0.35, 0.03], [0.9, -0.35, -0.05], [-1, 0.1, 0.02]]; for (const [x, z, o] of pts) { const l = Math.hypot(x, z), c = x / l, s = z / l, at = (r, y, q = o) => new THREE.Vector3(r * c - q * s, y, r * s + q * c), k = new THREE.CatmullRomCurve3([at(0.9, -0.5), at(1.16, -0.66 - o), at(1.30, -0.95), at(1.52, -1.118), at(1.95, -1.122, o * 0.7)]); all.push(new THREE.TubeGeometry(k, 16, 0.019, 6)); }
  const P = [], N = [], U = [], I = []; for (const g of all) { const f = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) U.push(6, 0.3); for (const i of g.index.array) I.push(f + i); g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); g.setIndex(I); return g;
}

export class BriefingRoom {
  // u: the table's own uniforms; out: the sky at the end of the fall (uSky, uPix, uSkyK); marks: the strip of bearings
  constructor(u, out, marks, renderer) {
    const dot = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; }; this.none = [dot(18, 20, 22), dot(20, 10, 0)]; this.renderer = renderer; this.u = u; this.asked = null;
    const s = this.s = { uT: u.uT, uRoom: { value: this.none[0] }, uRoom2: { value: this.none[1] }, uRoomK: { value: 0 }, uTurn: { value: new THREE.Vector2(1, 0) }, uHolo: { value: new THREE.Vector3(0.1, 0.42, 0.5) }, uFlash: { value: 0 }, uCall: u.uCall, uGrow: u.uGrow, uMelt: u.uMelt, uVoice: u.uVoice, uMarks: marks, uRain: { value: 0 }, uGlass: { value: 1 }, ...out };
    this.group = new THREE.Group(); const w = ROOM.roof - ROOM.floor, add = (g, m) => { const o = new THREE.Mesh(g, m); this.group.add(o); return o; };
    this.wall = add(new THREE.BoxGeometry(ROOM.x * 2, w, ROOM.z * 2), mat(WALL, s, { side: THREE.BackSide })); this.wall.position.y = ROOM.floor + w / 2;
    { const g = this.wall.geometry, I = [...g.index.array], keep = g.groups.filter(q => q.materialIndex !== 3).flatMap(q => I.slice(q.start, q.start + q.count)); g.setIndex(keep); g.clearGroups(); }      // (its floor is a thing of its own)
    this.floor = add(new THREE.PlaneGeometry(ROOM.x * 2, ROOM.z * 2).rotateX(-Math.PI / 2), mat(FLOOR, s)); this.floor.position.y = ROOM.floor;
    this.body = add(bodyShape(), mat(BODY, s, { side: THREE.DoubleSide, vertexShader: BODY_V })); this.cables = add(cableShape(), this.body.material);
    this.glass = add(new THREE.CircleGeometry(1.009, 72).rotateX(-Math.PI / 2), mat(GLASS, s, GLOW)); this.glass.position.y = -0.0005; this.glass.renderOrder = 2;
    this.rays = add(raysShape(), mat(RAYS, s, GLOW)); this.rays.renderOrder = 8; this.turn(0);
  }
  // which side of the room lies behind the table, in degrees: the room turns about the table, never the table
  turn(a) { const r = a * Math.PI / 180; this.s.uTurn.value.set(Math.cos(r), Math.sin(r)); for (const o of [this.wall, this.floor, this.cables]) o.rotation.y = r; }
  // its two pictures: asked for when a mission stands in the list, not before; given back when a flight begins
  load() {
    return this.asked ??= (async () => {
      const own = this.key = {}, get = f => new Promise((ok, no) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im)); im.onerror = no; im.src = new URL(`../art/${f}.webp`, import.meta.url).href; });
      const P = await Promise.all(['brief-room', 'brief-room-2'].map(get)); if (this.key !== own) return; const T = P.map(im => { const t = new THREE.Texture(im); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; });
      this.pics = T; this.send = [...T];
    })().catch(() => { this.asked = null; });
  }
  drop() { this.key = null; this.asked = null; this.send = null; this.s.uRoom.value = this.none[0]; this.s.uRoom2.value = this.none[1]; for (const t of this.pics ?? []) { t.dispose(); t.image = null; } this.pics = null; this.s.uRoomK.value = 0; }
  // one of them to the chip a call
  hand() { if (!this.send?.length) return false; const t = this.send.shift(); try { this.renderer.initTexture?.(t); } catch { /* it goes with the first picture */ } if (!this.send.length) { this.s.uRoom.value = this.pics[0]; this.s.uRoom2.value = this.pics[1]; } return true; }
  step(dt, T) { this.hand(); const s = this.s, F = s.uFlash; F.value += (this.u.uFlash.value * 0.45 - F.value) * Math.min(1, dt * (this.u.uFlash.value * 0.45 > F.value ? 16 : 5));      // (lightning outside: up quickly, down slowly; it never flickers in the windows)
    const c = this.u.uCall.value, k = Math.min(1, c.w) * 0.55, g = 0.45 + 0.55 * this.u.uGrow.value, f = g * (0.97 + 0.03 * Math.sin(T * 1.3)); s.uHolo.value.set((0.10 * (1 - k) + c.x * 0.34 * k) * f, (0.40 * (1 - k) + c.y * 0.34 * k) * f, (0.48 * (1 - k) + c.z * 0.34 * k) * f); const to = this.pics && !this.send?.length ? 2.1 : 0; s.uRoomK.value += (to - s.uRoomK.value) * Math.min(1, dt * 3); }
}
