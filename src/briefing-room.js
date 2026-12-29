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
// For what mirrors it softly (floor, glass, metal): worked out at its corners, not at every point (round 41: half the sums and more). `rmSeen`: where in its picture a ray ends, going on without a seam on the side the eye looks to
const SEEN = SEE + `vec2 rmSeen(vec3 p,vec3 d){vec3 h=roomHit(p,d)-vec3(0.,${f3(EYE[1])},0.);vec2 e=rs(-cameraPosition).xz,f=normalize(e+vec2(1e-4,0.));float t=h.y/max(length(h.xz),1e-3);return vec2((atan(f.x*h.z-f.y*h.x,dot(f,h.xz))+atan(f.y,f.x))*.15915494+.5,.5+.5*t/(${f3(BEND)}+abs(t)));}\n`, PASS = 'precision highp float;varying vec3 vW;varying vec3 vN;varying vec2 vU;\n';
const FALL = 'uniform sampler2D uSky;uniform vec2 uPix;uniform float uSkyK;vec3 toSky(vec3 c,float k){if(uSkyK>0.){vec2 q=gl_FragCoord.xy*uPix;c=mix(c,texture2D(uSky,vec2(q.x,1.-q.y)).rgb,uSkyK*k);}return c;}\n';      // (the sky of the flight to come, over all of it at the end of the fall)

// ---- the table: turned out of one line, from the edge of its glass over the ring with the bearings to the foot. Each stretch: from [r, y] to [r, y], what it is of (`m` in BODY), how worn its two ends are
const TURN = [
  [[1.0085, -0.0015], [1.0165, -0.012], 0, 0, 0], [[1.0165, -0.012], [1.018, -0.030], 0, 0, 0], [[1.018, -0.030], [1.034, -0.030], 1, 0, 0], [[1.034, -0.030], [1.036, -0.004], 2, 0, 0.6], [[1.036, -0.004], [1.040, 0.0], 2, 1, 1],
  [[1.040, 0.0], [1.046, 0.0], 2, 1, 0], [[1.046, 0.0], [1.142, 0.0], 2, 0, 0], [[1.142, 0.0], [1.148, 0.0], 2, 0, 1], [[1.148, 0.0], [1.152, -0.004], 2, 1, 1], [[1.152, -0.004], [1.154, -0.016], 3, 0.4, 0], [[1.154, -0.016], [1.250, -0.016], 3, 0, 0], [[1.250, -0.016], [1.264, -0.0175], 3, 0, 1], [[1.264, -0.0175], [1.277, -0.030], 3, 1, 1], [[1.277, -0.030], [1.2775, -0.042], 4, 1, 0], [[1.2775, -0.042], [1.2795, -0.140], 4, 0, 0], [[1.2795, -0.140], [1.280, -0.150], 4, 0, 1],
  [[1.280, -0.150], [1.262, -0.166], 4, 1, 0.4], [[1.262, -0.166], [1.225, -0.170], 5, 0, 0], [[1.225, -0.170], [1.225, -0.222], 5, 0, 0], [[1.225, -0.222], [1.262, -0.226], 4, 0.2, 0.6], [[1.262, -0.226], [1.261, -0.240], 4, 0.9, 0], [[1.261, -0.240], [1.250, -0.390], 4, 0, 0.3], [[1.250, -0.390], [1.020, -0.560], 4, 0.3, 0], [[1.020, -0.560], [0.760, -0.600], 6, 0, 0], [[0.760, -0.600], [0.720, -1.02], 6, 0, 0], [[0.720, -1.02], [0.86, -1.10], 6, 0.8, 0.5], [[0.86, -1.10], [0.87, -1.15], 6, 0.5, 0.2],
];
export const EYES = 12, LENS = { r: 1.172, y: 0.040, up: 0.30 };      // (the ring of projectors: how many, where their glass is, how steeply they look in)
function bodyShape() {
  const P = [], N = [], U = [], I = [], W = [], A = 112; let on = 0; const put = (p, n, u) => { P.push(...p); N.push(...n); U.push(...u); W.push(on); return P.length / 3 - 1; };      // (W: how far round, 0 to 1)
  for (const [a, b, m, w0, w1] of TURN) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nr = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, from = P.length / 3; for (let i = 0; i <= A; i++) { const t = i / A * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); on = i / A; put([a[0] * c, a[1], a[0] * s], [nr * c, ny, nr * s], [m, w0]); put([b[0] * c, b[1], b[0] * s], [nr * c, ny, nr * s], [m, w1]); } for (let i = 0; i < A; i++) { const q = from + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  // the projectors: a foot screwed to the ring, a short barrel that looks up and in, its glass
  for (let k = 0; k < EYES; k++) { on = (k + 0.5) / EYES; const t = on * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), at = (r, y, q) => [r * c - q * s, y, r * s + q * c], way = (r, y, q) => [r * c - q * s, y, r * s + q * c];      // (r outward, y up, q along the rim)
    const quad = (a, b, d, e, n, m, w) => { const q = [a, b, d, e].map(v => put(at(...v), way(...n), [m, w])); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
    { const r0 = 1.178, r1 = 1.246, y0 = -0.016, y1 = 0.004, w = 0.036, v = 0.028; quad([r0, y1, -v], [r0, y1, v], [r1, y1, v], [r1, y1, -v], [0, 1, 0], 7, 0.5); quad([r0 - 0.006, y0, -w], [r0 - 0.006, y0, w], [r0, y1, v], [r0, y1, -v], [-0.9, 0.42, 0], 7, 0.8); quad([r1 + 0.006, y0, -w], [r1 + 0.006, y0, w], [r1, y1, v], [r1, y1, -v], [0.9, 0.42, 0], 7, 0.8); for (const e of [-1, 1]) quad([r0 - 0.006, y0, e * w], [r1 + 0.006, y0, e * w], [r1, y1, e * v], [r0, y1, e * v], [0, 0.42, e * 0.9], 7, 0.8); }
    const S = 12, ca = Math.cos(LENS.up), sa = Math.sin(LENS.up), ring = (d, R) => Array.from({ length: S + 1 }, (_, i) => { const e = i / S * Math.PI * 2, x = Math.cos(e), y = Math.sin(e); return { p: [LENS.r + d * ca + y * R * sa, LENS.y - d * sa + y * R * ca, x * R], n: [y * sa, y * ca, x] }; }), band = (a, b, m, w, n) => { const f = P.length / 3; for (let i = 0; i <= S; i++) { put(at(...a[i].p), way(...(n ?? a[i].n)), [m, w]); put(at(...b[i].p), way(...(n ?? b[i].n)), [m, w]); } for (let i = 0; i < S; i++) I.push(f + i * 2, f + i * 2 + 1, f + i * 2 + 2, f + i * 2 + 1, f + i * 2 + 3, f + i * 2 + 2); };
    const inw = [-ca, sa, 0]; band(ring(0.058, 0.021), ring(0.012, 0.021), 7, 0.1); band(ring(0.012, 0.021), ring(0.012, 0.026), 7, 0.9, inw); band(ring(0.012, 0.026), ring(-0.008, 0.026), 7, 0.5); band(ring(-0.008, 0.026), ring(-0.008, 0.0185), 7, 1, inw); band(ring(-0.008, 0.0185), ring(0.002, 0.016), 7, 0); { const g = ring(0.002, 0.016), f = put(at(LENS.r + 0.002 * ca, LENS.y - 0.002 * sa, 0), way(...inw), [8, 1]); for (const q of g) put(at(...q.p), way(...inw), [8, 0]); for (let i = 0; i < S; i++) I.push(f, f + 1 + i, f + 2 + i); }
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['turn', W, 1]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); g.setIndex(I); return g;
}
// (the room's soft light on it, what it mirrors of the room and how much of the hologram stands in it are asked for at its corners: all of it changes slowly. vR: where the mirrored ray ends, vH: the hologram in it, vA: how far round)
const BODY_V = PASS + 'attribute float turn;varying vec3 vSoft,vR;varying float vH,vA;\n' + SEE + `void main(){vU=uv;vN=normal;vA=turn;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec3 n=rs(normal);vSoft=roomLit(rs(vW),normalize(n+vec3(0.,.35,1e-3)),6.3)*2.3+vec3(.030,.036,.040)*(1.1+n.y);
  vec3 rr=reflect(normalize(vW-cameraPosition),normal);vR=roomHit(rs(vW),rs(rr))-vec3(0.,${f3(EYE[1])},0.);float q=max(dot(rr.xz,rr.xz),1e-3),s=-dot(vW.xz,rr.xz)/q,y=vW.y+rr.y*s,o=length(vW.xz+rr.xz*s);vH=step(0.,s)*step(0.,y)*exp(-max(y,0.)*6.9)*(1.-smoothstep(.75,1.05,o));gl_Position=projectionMatrix*viewMatrix*w;}`;
const BODY = SEE + FALL + `varying vec3 vSoft,vR;varying float vH,vA;uniform sampler2D uMarks,uGrit;uniform vec4 uCall;uniform float uVoice,uGrow;void main(){float r=length(vW.xz),m=floor(vU.x+.5),w=vU.y;vec2 rd=vW.xz/r;vec3 v=normalize(cameraPosition-vW),n=vN;if(dot(n,v)<0.&&m<6.5)n=-n;
  float a=vA,fa=fwidth(a),up_=abs(n.y)>.5?r:vW.y,px=fwidth(up_)+fa*1.9*r;vec2 wob=vec2(0.);      // (whole numbers of the grain round the ring: no seam)
  vec4 ga=texture2D(uGrit,vec2(a*8.,up_*3.1)),gb=texture2D(uGrit,vec2(a*37.,up_*15.)+.37);float g1=ga.a,g2=gb.a,br=0.;vec3 al=vec3(.055,.060,.066),em=vec3(0.);float ro=.42,F0=.10,dk=1.;
  if(m<.5){al=vec3(.004,.012,.014);ro=.08;F0=.05;em=uHolo*.62*(1.-smoothstep(0.,.010,abs(vW.y+.004)));}
  else if(m<1.5){al=vec3(.01);dk=.35;em=mix(uHolo*2.1,uCall.rgb*1.1,uCall.a)*(1.-smoothstep(.0028,.0062,abs(r-1.026)));}
  else if(m<2.5){al=vec3(.095,.102,.108);ro=.34;F0=.34;br=(texture2D(uGrit,vec2(a,r*31.)).a-.5)*(1.-smoothstep(.0009,.0035,px));n+=vec3(rd.x,0.,rd.y)*br*.20;wob.y=br*.10;al*=.75+.5*g1;}
  else if(m<4.5){al=mix(vec3(.052,.058,.061),vec3(.082,.090,.094),g1);if(m>3.5)al*=1.5;ro=.46;F0=.075;n+=vec3(gb.r-.502,0.,gb.g-.502)*.10;wob=(gb.rg-.502)*.03;if(m>3.5){float s=abs(fract(a*24.)-.5);al*=1.-.75*smoothstep(.490,.4965,s);}}
  else if(m<5.5){al=vec3(.012);float s=abs(fract(a*180.)-.5);dk=.3;em=uHolo*.26*smoothstep(.17,.12,s)*step(vW.y,-.176);}
  else if(m<6.5){al=vec3(.022,.024,.026)*(.6+.8*g1);ro=.55;F0=.05;}
  else if(m<7.5){al=vec3(.028,.030,.033);ro=.36;F0=.09;}
  else{al=vec3(.004);ro=.05;F0=.08;float nv0=clamp(dot(n,v),0.,1.);em=mix(uHolo,uCall.rgb*.8,uCall.a*.7)*(1.6+5.*w*nv0*nv0);}
  if(m>1.5&&m<7.5){float e=smoothstep(.80,1.02,w+.34*(g1-.5)+.42*(g2-.5));if(e>0.){e*=m<2.5?.45:.85;al=mix(al,vec3(.155,.162,.170),e*.8);ro=mix(ro,.34,e);F0=mix(F0,.42,e*.8);}float gr=smoothstep(.55,.80,ga.b);al*=1.-.35*gr;ro+=.12*gr;}
  // screws round the outer ring, two between every two projectors, let into the metal
  if(m>2.5&&m<3.5&&n.y>.5&&abs(r-1.222)<.0167){float k=a*24.+.25,ci=floor(k+.5);vec2 q=vec2((k-ci)/24.*6.2831853*r,r-1.222);float d=length(q);if(d<.0167){float s=1.-smoothstep(.0118,.0132,d),h=max(abs(q.x)*.866+abs(q.y)*.5,abs(q.y));al=mix(al,vec3(.20,.20,.195),s*.85);F0=mix(F0,.42,s);ro=mix(ro,.28,s);float bev=smoothstep(.0078,.0112,d)*s;vec3 t=vec3(q.x*rd.y+q.y*rd.x,0.,-q.x*rd.x+q.y*rd.y)/max(d,1e-4)*bev*-.7;n=normalize(n+t);wob+=t.xz*.3;dk*=1.-.9*(1.-smoothstep(.0052,.0062,h));dk*=1.-.6*smoothstep(.0128,.0136,d)*(1.-smoothstep(.0136,.0165,d));}}
  float nv=clamp(dot(n,v),0.,1.),f1=1.-nv,f2=f1*f1,F=F0+(1.-F0)*f2*f2*f1*(1.-ro*.85),rt=vR.y/max(length(vR.xz),1e-3);
  vec3 c=al*vSoft*dk,ro_=textureLod(uRoom,vec2(atan(vR.z,vR.x+(vR.x==0.?1e-5:0.))*.15915494+.5,.5+.5*rt/(${f3(BEND)}+abs(rt)))+wob,ro*7.5).rgb;ro_*=ro_*(${f3(LIFT * 1.25)}*uRoomK*F*dk);c+=F0>.2?ro_*al/max(max(al.r,al.g),max(al.b,.01)):ro_;
  // the hologram's own light: a low column over the glass; on the metal that is turned to it, and mirrored where the ray goes through it (vH)
  if(vW.y>-.2){float l=dot(n,vec3(-rd.x*.927,.3752,-rd.y*.927));c+=uHolo*al*((max(l,0.)*.9+.12)*exp(-max(r-1.02,0.)*5.5)*(m<2.5?1.5:2.6)*dk);}c+=uHolo*(F*dk*1.7*vH*(m>1.5&&m<2.5?exp2(br*3.4):1.));
  if(m>1.5&&m<2.5&&n.y>.5){float ink=0.;if(r<1.080){float t1=(1.-smoothstep(.8*fa*180.,1.8*fa*180.,abs(fract(a*180.-.5)-.5)))*(1.-smoothstep(.25,.6,fa*180.))*step(1.046,r)*step(r,1.062);ink=t1+(1.-smoothstep(fa*36.,2.*fa*36.,abs(fract(a*36.-.5)-.5)))*step(1.046,r)*step(r,1.078);}vec2 mu=vec2(-(a+.25),(1.147-r)/.068);if(mu.y>0.&&mu.y<1.)ink+=texture2D(uMarks,mu).r;c=mix(c,vec3(.33,.62,.68)*(.30+.7*uGrow),clamp(ink,0.,1.)*.62);}
  // whoever speaks: bars of warm light let into the outer ring
  if(uVoice>.004&&m>2.5&&m<3.5&&vN.y>.9&&r<1.215){float x=(fract(a-.102778+.5)-.5)*180.,bw=fa*180.+1e-4,bi=floor(x+.5),bh=.007+uVoice*.040*smoothstep(.2,.8,ns(vec2(bi*.17,uT*4.)))*(.45+.55*ns(vec2(bi*1.7,uT*11.))),py=px*.8+1e-5;em+=vec3(1.25,.60,.17)*mix(.45,(1.-smoothstep(.27,.27+bw,abs(x-bi))),1.-smoothstep(.3,.9,bw))*smoothstep(1.158-py,1.158,r)*(1.-smoothstep(1.158+bh,1.158+bh+py,r))*min(1.,uVoice*2.2)*.75;}
  c+=em;gl_FragColor=vec4(toSky(c,1.),1.);}`;
// (vP: its place in the room; vM: what it mirrors there, vO: where that ray passes the table's height, vC: how flatly the eye looks at it. All three run evenly over it: asked for at the corners of its net)
const FLOOR_V = PASS + 'varying vec3 vP;varying vec2 vM,vO;varying float vC;\n' + SEEN + `void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=rs(vW);vec3 d=normalize(vW-cameraPosition);vC=1.+d.y;vec3 e=rs(vec3(d.x,-d.y,d.z));vM=rmSeen(vP,e);vO=vP.xz+(vP.xz-rs(cameraPosition).xz)*.85/max(cameraPosition.y-vW.y,.05);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FLOOR = SEE + FALL + `varying vec3 vP;varying vec2 vM,vO;varying float vC;uniform sampler2D uGrit;void main(){vec3 p=vP;float r=length(p.xz),px=fwidth(p.x)+fwidth(p.z);vec2 at=vec2(atan(p.z,p.x+(p.x==0.?1e-5:0.))*.15915494+.5,.5-${f3((EYE[1] - ROOM.floor) / 2)}/(${f3(BEND)}*r+${f3(EYE[1] - ROOM.floor)}));vec3 c=textureLod(uRoom,at,0.).rgb;c*=c*(${f3(LIFT)}*uRoomK);vec2 s=textureLod(uRoom2,at,0.).rg;s*=s;c+=uHolo*(s.r*.55)+vec3(.75,.88,1.1)*(s.g*uFlash);
  vec4 a=texture2D(uGrit,p.xz*.19+.13),b=texture2D(uGrit,p.xz*1.03);float f=a.a,g=b.a,h=texture2D(uGrit,p.xz*5.1).a;c*=.50+.66*f+.44*(g-.5)+.30*(h-.5);vec2 j=abs(fract(p.xz/2.6+.5)-.5)*2.6;float jo=min(1.3-j.x,1.3-j.y);if(jo<.010+px)c*=1.-.62*(1.-smoothstep(.006,.010+px,jo));
  float pa=abs(max(abs(p.x),abs(p.z))-2.35);if(pa<.046+px){pa=(1.-smoothstep(.040,.046+px,pa))*(.25+.75*smoothstep(.36,.52,g+.7*(h-.5)));c*=1.+vec3(2.1,1.05,-.66)*pa;}else pa=0.;
  float w=smoothstep(.40,.62,f)*(1.-.7*pa),t=clamp(vC,0.,1.);t*=t;vec3 m=textureLod(uRoom,vM+((a.rg-.502)*.05+(b.rg-.502)*.018)*.32,3.6-2.4*w).rgb;c+=m*m*(${f3(LIFT * 1.5)}*uRoomK*smoothstep(1.05,1.42,length(vO))*(.030+.80*t*t)*(.5+w));
  c*=smoothstep(.55,1.0,r);gl_FragColor=vec4(toSky(c,1.),1.);}`;
// (vU: where in the picture each corner of its net stands, worked out once; the roof, right over the eye of the picture, at every point)
const WALL = SEE + FALL + `uniform float uRain;void main(){vec2 at=vU.x<-5.?rmUv(rs(vW)):vU;float lod=0.,wet=0.;vec3 p=vec3(0.);if(uRain>0.){p=rs(vW);if(p.z<-${f3(ROOM.z - 0.02)}){vec3 q=p;float gl=textureLod(uRoom2,at,0.).b;if(gl>.02){vec2 e=p.xy*vec2(7.,1.3);float ci=floor(e.x+.7*(ns(vec2(p.y*1.7,floor(e.x)))-.5)),h=h21(vec2(ci,3.));e.y+=uT*(.10+.34*h)+h*40.;float run=smoothstep(.55,.85,ns(vec2(ci*7.7,e.y)));vec2 dr=vec2(ns(p.xy*vec2(7.,4.)+vec2(0.,uT*.22))-.5,ns(p.xy*vec2(6.,5.)+7.+vec2(0.,uT*.19))-.5);q.xy+=(dr*.13+vec2(run*.10*(fract(e.x)-.5),run*.16))*uRain*gl;float fall=ns(vec2(p.x*34.+p.y*4.,p.y*1.7+uT*15.))*ns(vec2(p.x*57.+p.y*7.,p.y*2.3+uT*21.));wet=uRain*gl*(.06*run+.55*smoothstep(.34,.80,fall));lod=.6*uRain;at=rmUv(q);}}}
  vec3 c=textureLod(uRoom,at,lod).rgb;c*=c*(${f3(LIFT)}*uRoomK);vec2 s=textureLod(uRoom2,at,max(lod-1.,0.)).rg;s*=s;c+=uHolo*(s.r*.55)+vec3(.75,.88,1.1)*(s.g*uFlash);if(wet>0.)c+=roomAt(p+vec3(0.,.25,0.),4.6)*wet*1.4+vec3(.004,.006,.008)*wet;gl_FragColor=vec4(toSky(c,1.),1.);}`;
function wallShape() {
  const w = ROOM.roof - ROOM.floor, y0 = ROOM.floor + w / 2, g = new THREE.BoxGeometry(ROOM.x * 2, w, ROOM.z * 2, 24, 14, 20), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = [...g.index.array];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + y0 - EYE[1], z = P.getZ(i), t = y / Math.hypot(x, z); let a = Math.atan2(z, x) / (Math.PI * 2) + 0.5; if (N.getX(i) < -0.5 && z < 0) a += 1; if (Math.abs(N.getY(i)) > 0.5) a = -9; U.setXY(i, a, 0.5 + 0.5 * t / (BEND + Math.abs(t))); }      // (one side of it lies across the picture's seam)
  g.setIndex(g.groups.filter(q => q.materialIndex !== 3).flatMap(q => I.slice(q.start, q.start + q.count))); g.clearGroups(); return g;      // (its floor is a thing of its own)
}
// what the glass mirrors of the room: laid over the sea, which is the glass; land hides it. All but the look itself at the corners of its net
const GLASS_V = PASS + 'uniform float uGlass,uMelt;varying vec2 vM;varying float vC;\n' + SEEN + 'void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec3 v=normalize(cameraPosition-vW);vM=rmSeen(rs(vW),rs(vec3(-v.x,v.y,-v.z)));vC=(.035+.80*pow(1.-clamp(v.y,0.,1.),4.2))*uGlass*(1.-uMelt);gl_Position=projectionMatrix*viewMatrix*w;}';
const GLASS = `uniform sampler2D uRoom;uniform float uRoomK;varying vec2 vM;varying float vC;void main(){vec3 c=textureLod(uRoom,vM,.7).rgb;c*=c*(${f3(LIFT)}*uRoomK);c*=vC*1.5/(1.+5.5*max(c.r,max(c.g,c.b)));gl_FragColor=vec4(c,vC*.5);}`;
// (a cone's own softness toward its edges, its colour and where its dust lies at its corners; along it at every point)
const RAYS_V = PASS + 'uniform vec3 uHolo;uniform vec4 uCall;uniform float uT,uGrow,uSkyK,uBeam;varying float vE;varying vec3 vL;varying vec2 vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uv;vE=dot(normal,normalize(cameraPosition-vW));vL=mix(uHolo,uCall.rgb*.55,uCall.a*.75)*((.105+.05*uCall.a)*max(0.,1.-2.*uSkyK)*(.35+.65*uGrow)*uBeam);vD=vec2(vW.x+vW.z*.6,vW.y*1.7-vW.z*.5)*.9+vec2(uT*.007,-uT*.004);gl_Position=projectionMatrix*viewMatrix*w;}';
const RAYS = 'varying float vE;varying vec3 vL;varying vec2 vD;uniform sampler2D uGrit;void main(){float s=vU.y,t=1.-s;gl_FragColor=vec4(vL*(vE*vE*min(1.,s*36.)*t*(.22+t-.22*t*t)/(.13+s*1.7)*(.30+1.3*texture2D(uGrit,vD).a)),0.);}';
function raysShape() {      // from each projector's glass a cone of light over the table
  const P = [], N = [], U = [], I = [], S = 14, far = 0.95; for (let k = 0; k < EYES; k++) { const t = (k + 0.5) / EYES * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), up = 0.24, ca = Math.cos(up), sa = Math.sin(up), f = P.length / 3; for (let i = 0; i <= S; i++) { const e = i / S * Math.PI * 2, x = Math.cos(e), y = Math.sin(e); for (const [d, R, h] of [[0.006, 0.014, 0], [far, 0.20, 1]]) { const r = LENS.r - d * ca + y * R * sa, Y = LENS.y + d * sa + y * R * ca, q = x * R; P.push(r * c - q * s, Y, r * s + q * c); N.push(y * sa * c - x * s, y * ca, y * sa * s + x * c); U.push(i / S, h); } } for (let i = 0; i < S; i++) { const q = f + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); g.setIndex(I); return g;
}
// the cables out of the table's foot to the ramps on the floor
function cableShape() {
  const all = [], pts = [[1.0, 0.25, 0.05], [1.0, 0.25, -0.03], [0.9, -0.35, 0.03], [0.9, -0.35, -0.05], [-1, 0.1, 0.02]]; for (const [x, z, o] of pts) { const l = Math.hypot(x, z), c = x / l, s = z / l, at = (r, y, q = o) => new THREE.Vector3(r * c - q * s, y, r * s + q * c), k = new THREE.CatmullRomCurve3([at(0.9, -0.5), at(1.16, -0.66 - o), at(1.30, -0.95), at(1.52, -1.118), at(1.95, -1.122, o * 0.7)]); all.push(new THREE.TubeGeometry(k, 16, 0.019, 6)); }
  const P = [], N = [], U = [], I = [], W = []; for (const g of all) { const f = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { U.push(6, 0.3); W.push(g.attributes.uv.getY(i) * 0.1); } for (const i of g.index.array) I.push(f + i); g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['turn', W, 1]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); g.setIndex(I); return g;
}

export class BriefingRoom {
  // u: the table's own uniforms; out: the sky at the end of the fall (uSky, uPix, uSkyK); marks: the strip of bearings
  constructor(u, out, marks, renderer) {
    const dot = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; }; this.none = [dot(18, 20, 22), dot(20, 10, 0)]; this.renderer = renderer; this.u = u; this.asked = null;
    const s = this.s = { uT: u.uT, uRoom: { value: this.none[0] }, uRoom2: { value: this.none[1] }, uRoomK: { value: 0 }, uTurn: { value: new THREE.Vector2(1, 0) }, uHolo: { value: new THREE.Vector3(0.1, 0.42, 0.5) }, uFlash: { value: 0 }, uCall: u.uCall, uGrow: u.uGrow, uMelt: u.uMelt, uVoice: u.uVoice, uMarks: marks, uRain: { value: 0 }, uGlass: { value: 1 }, uBeam: { value: 1 }, ...out };
    this.group = new THREE.Group(); const w = ROOM.roof - ROOM.floor, add = (g, m) => { const o = new THREE.Mesh(g, m); this.group.add(o); return o; };
    this.wall = add(wallShape(), mat(WALL, s, { side: THREE.BackSide })); this.wall.position.y = ROOM.floor + w / 2;
    this.floor = add(new THREE.PlaneGeometry(ROOM.x * 2, ROOM.z * 2, 28, 24).rotateX(-Math.PI / 2), mat(FLOOR, s, { vertexShader: FLOOR_V })); this.floor.position.y = ROOM.floor;
    this.body = add(bodyShape(), mat(BODY, s, { side: THREE.DoubleSide, vertexShader: BODY_V })); this.cables = add(cableShape(), this.body.material);
    this.glass = add(new THREE.RingGeometry(1e-4, 1.009, 72, 9).rotateX(-Math.PI / 2), mat(GLASS, s, { ...GLOW, vertexShader: GLASS_V })); this.glass.position.y = -0.0005; this.glass.renderOrder = 2;
    this.rays = add(raysShape(), mat(RAYS, s, { ...GLOW, vertexShader: RAYS_V })); this.rays.renderOrder = 8; this.turn(0);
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
