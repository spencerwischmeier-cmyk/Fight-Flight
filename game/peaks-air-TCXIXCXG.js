import{bb as F}from"./chunk-CINYGFO2.js";import"./chunk-74MQBCV6.js";import{q as m,r as q,u as B}from"./chunk-HBU4BZQW.js";import"./chunk-ZZ75UW5U.js";import"./chunk-23QLJW7H.js";import"./chunk-C4WPHRQD.js";var R=(o,t,i)=>o<t?t:o>i?i:o,T=(o,t,i)=>{let a=R((i-o)/(t-o),0,1);return a*a*(3-2*a)},b=[.921,.39],N=28,X=14,e0=1.2,W=[2600,3600],w=class{constructor(t,{strong:i=()=>1,tell:a=null}={}){this.h=t,this.strong=i,this.tell=a,this.lift=0,this.thin=0,this.turn=1,this.k=0,this.look=0,this.want=0,this.held=0,this.told=new Set,this._o={lift:0,thin:0}}begin(){this.lift=this.want=this.held=this.look=0,this.told.clear()}at(t,i,a,r={}){let u=this.h,[l,c]=b,h=u(t,a),f=i-h;if(r.thin=T(W[0],W[1],i),r.lift=0,f<60||f>2400)return r;let x=(u(t+l*420,a+c*420)+u(t+l*150,a+c*150)-u(t-l*150,a-c*150)-u(t-l*420,a-c*420))/1140,s=R(x/.62,-1,1);if(Math.abs(s)<.04)return r;let L=Math.exp(-Math.max(0,f-180)/560);return r.lift=(s>0?N*s*T(60,130,f):X*s*T(160,330,f))*L*this.strong(),r}move(t,i){if((this.look-=i)<=0){this.look=.12;let r=t.pos,u=this.at(r.x,r.y,r.z,this._o),l=u.lift;if(l<0){let c=t.forward,h=t.speed*3;(this.h(r.x+c.x*h,r.z+c.z*h)>r.y-160||this.h(r.x+c.x*h*.5,r.z+c.z*h*.5)>r.y-160)&&(l=0)}(t.rocky||t.stalled&&l<0)&&(l=0),this.want=l,this.thin=u.thin}this.lift+=(this.want-this.lift)*(1-Math.exp(-1.5*i)),Math.abs(this.lift)<.05&&!this.want&&(this.lift=0),this.turn=1-(1-1/e0)*this.thin,this.k=Math.abs(this.lift)/N;let a=this.lift*i;t.pos.y+=a,this.tell&&(this.held=this.lift>13?this.held+i:0,this.held>.8?this._say("lift"):this.thin>.55&&this._say("thin"))}_say(t){!this.told.has(t)&&this.tell(t)!==!1&&this.told.add(t)}};var t0={firstlight:.7,clear:0,thin:0,sleet:.35,lakemist:1.8,cloudburst:0,lantern:.6,haze:0,blizzard:0,greymorning:.6,redsnow:.5},O={firstlight:.7,clear:.9,thin:1,sleet:.5,lakemist:.25,cloudburst:.8,lantern:.3,haze:.6,blizzard:1,greymorning:.9,redsnow:.8},o0={firstlight:.7,clear:.08,thin:0,sleet:.85,lakemist:1,cloudburst:.8,lantern:.45,haze:.12,blizzard:.35,greymorning:.7,redsnow:.35},i0={firstlight:.55,clear:.65,thin:1,sleet:0,lakemist:.15,cloudburst:0,lantern:.4,haze:0,blizzard:1,greymorning:.9,redsnow:1},p=[[-2300,15300,75,1500],[-1700,15900,60,1100],[-2250,780,60,620],[8900,-200,45,520],[-10700,3300,85,1e3],[3050,-12250,40,420]],z=[[3500,-12900,30,1500],[2300,-12300,60,1300],[4100,-13500,10,1700],[3100,-11600,20,1200]],n0=[[9250,-2300,1520,900],[9450,-3e3,1520,1100],[9700,-3900,1520,1e3],[9850,-4900,1520,900],[9650,4e3,1240,800],[9600,3300,1240,1e3],[9300,2400,1240,950],[9050,1600,1240,800],[8600,9500,1030,850],[8950,8700,1030,1e3],[9350,7800,1030,1e3],[9700,6800,1030,850]].flatMap(([o,t,i,a])=>[[o,t,i+13,a],[o+130,t+260,i+34,a*.7]]),k=[...p,...z,...n0],r0=[[-1500,-13500,3850,2300],[6800,-11500,3600,1900]],S=900,A=13,M=1e3,I=11,G=o=>o.toFixed(1),g=`vec2(${b[0].toFixed(3)}, ${b[1].toFixed(3)})`,V=`
precision highp float; precision highp int;
uniform vec3 uEye; uniform float uTime, uHazeB, uSunK, uAmbK, uMany, uBlow; uniform sampler2D uSkyLut, uOpen, uShade, uWeather; uniform vec3 uDrift; uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky; uniform vec2 uSunAz; uniform float uHalf; uniform vec4 uCloudSea;
${F}${B}
varying vec2 vUv; varying vec4 vCol; varying vec4 vHow;
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
uvec3 dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 rolled(ivec2 c, uint k) { return vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), k)) & 65535u) / 65535.0; }

vec3 lightAt(vec3 from, float y, float sunny, vec2 at) {
  float toSun = max(dot(normalize(from), uSunDir), 0.0), lit1 = clamp((textureLod(uShade, at / (2.0 * uHalf) + 0.5 + 0.5 / uGrid.w, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0) * sunny;
  vec3 sunW = mix(uSunLow, uSunHigh, clamp(y / 1400.0, 0.0, 1.0)) * uSunK; sunW = mix(sunW, vec3(dot(sunW, vec3(0.30, 0.60, 0.10))) * vec3(1.08, 1.0, 0.90), 0.35);
  return sunW * lit1 * (0.075 + 0.20 * toSun * toSun * toSun) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.4) * min(uAmbK, 2.4) * 1.45;
}
`,Y=V+`
uniform vec4 uLaid[${k.length}]; uniform float uLakes;
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); int n = ${A}, fixed1 = ${k.length}; vec2 at; vec3 a, b; float here, wide, high, over, brown = 0.0, reach = ${G(S*(A/2-.6))}, k = 0.5;
  if (gl_InstanceID < fixed1) {
    vec4 L = uLaid[gl_InstanceID]; a = rolled(ivec2(gl_InstanceID, 7), 5u); b = rolled(ivec2(gl_InstanceID, 9), 6u); at = L.xy; over = L.z; wide = L.w; brown = gl_InstanceID < ${p.length} ? 1.0 : 0.0; high = brown > 0.5 ? 46.0 : 170.0; here = brown > 0.5 ? 0.8 : min(uMany * 1.3, 1.0); reach = 11000.0;
    bool lake = gl_InstanceID >= ${p.length+z.length}; if (lake) { k = 0.5 + 0.5 * sin(uTime * 0.021 + a.x * 40.0); at += ${g} * 60.0 * sin(uTime * 0.013 + a.y * 30.0); over = L.z - landAt(at); high = 34.0 + 26.0 * b.x; wide = L.w * 1.4; here = uLakes * (0.65 + 0.35 * k); }
    else if (brown < 0.5) { k = fract(uTime / 90.0 + a.x); at += ${g} * (k - 0.5) * 1500.0; here *= smoothstep(0.0, 0.2, k) * smoothstep(1.0, 0.7, k); } else at += ${g} * 0.36 * wide;
  } else {
    int i = gl_InstanceID - fixed1; ivec2 c = ivec2(floor(uEye.xz / ${S}.0)) + ivec2(i % n, i / n) - n / 2; a = rolled(c, 71u); b = rolled(c, 72u);
    float life = 100.0 + 80.0 * b.x, t = uTime / life + b.y; k = fract(t); here = step(fract(a.z + floor(t) * 0.618), uMany) * smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.7, k); if (here <= 0.002) return;

    vec2 pick = a.xy; float best = -1e9; for (int j = 0; j < 4; j++) { vec2 q = fract(a.xy + vec2(0.37, 0.61) * float(j) + b.zx * float(j)), w = (vec2(c) + 0.1 + 0.8 * q) * ${S}.0; float m = 900.0 * textureLod(uOpen, w / (2.0 * uHalf) + 0.5, 1.0).b - landAt(w); if (m > best) { best = m; pick = q; } }
    at = (vec2(c) + 0.1 + 0.8 * pick) * ${S}.0 + ${g} * (k - 0.5) * life * 1.2; wide = 900.0 + 1300.0 * b.z; high = 38.0 + 46.0 * b.x; over = 14.0 + 90.0 * a.z * a.z;
  }
  if (max(abs(at.x), abs(at.y)) > uHalf - 900.0 || here < 0.003) return; float ground = landAt(at), y0 = ground + over;
  if (uCloudSea.w > 0.5 && ground < uCloudSea.y && (y0 > uCloudSea.x - 80.0 || cameraPosition.y > uCloudSea.x - 40.0) && textureLod(uWeather, (at + 32768.0 - uDrift.xy) / 65536.0, 0.0).r > 0.12) return;
  vec3 from = vec3(at.x - uEye.x, y0 - cameraPosition.y, at.y - uEye.z); float dist = length(from); if (dist > reach) return;

  vec3 in1 = normalize(vec3(from.x, 0.0, from.z) + 1e-4), right = vec3(-in1.z, 0.0, in1.x); float down = clamp(-from.y / dist, 0.0, 1.0); vec3 up = normalize(vec3(0.0, 1.0, 0.0) * (1.0 - 0.8 * down) - in1 * (-1.0) * down * 0.9), p;

  float reach1 = 1.0; for (int j = 1; j <= 5; j++) { float q = float(j) * 0.2; if (landAt(at + right.xz * position.x * q * wide * 0.5) > y0 + 0.35 * high) { reach1 = max(q - 0.12, 0.10); break; } }
  p = from + right * position.x * reach1 * wide * 0.5 + up * position.y * high * (1.0 + 1.6 * down);
  float foot = mix(ground, min(landAt(at + right.xz * position.x * reach1 * wide * 0.5), y0), 0.6); if (gl_InstanceID < fixed1 && gl_InstanceID >= ${p.length+z.length}) foot = uLaid[gl_InstanceID].z - 13.0 - 21.0 * float((gl_InstanceID - ${p.length+z.length}) & 1);
  vUv = position.xy; vHow = vec4(b.xz, a.x, (p.y + cameraPosition.y - foot) / 22.0);
  float under = uCloudSea.w > 0.5 ? 1.0 - uCloudSea.z * step(y0, uCloudSea.x) : 1.0; vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y) * under, left = airLeft(uHazeB * dist * airShare(cameraPosition.y, y0), thinAir(dist, cameraPosition.y));
  vec3 lit = lightAt(from, y0, step(0.99, under), at) * under * mix(vec3(0.70, 0.735, 0.77), vec3(0.46, 0.45, 0.45), brown);
  vCol = vec4(mix(air, mix(lit, air, 0.30), left), here * smoothstep(180.0, 620.0, dist) * smoothstep(reach, reach * 0.7, dist) * mix(1.0, 0.75, brown));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`,Z=`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol, vHow;
void main() {
  float e = 1.0 - dot(vUv, vUv); if (e <= 0.0) discard;

  float n = texture2D(uNoise, vUv * vec2(0.36, 0.030) + vHow.xy * vec2(7.3, 3.1) + vec2(-0.0011 * uTime, 0.0)).r, m = texture2D(uNoise, vUv * vec2(1.05, 0.11) + vHow.zx * 3.7 + vec2(-0.0024 * uTime, 0.0)).g, f = texture2D(uNoise, vUv * vec2(2.9, 0.42) + vHow.yz * 9.1 + vec2(-0.005 * uTime, 0.0)).r;
  float k = clamp((0.46 * n + 0.32 * m + 0.22 * f - 0.36) * 3.4, 0.0, 1.0), a = smoothstep(0.0, 0.95, e * 1.25 - (1.0 - k) * 0.95) * vCol.a * smoothstep(0.0, 1.1, vHow.w);
  if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb * (0.95 + 0.10 * vUv.y), 0.62 * (1.0 - exp(-1.9 * a)));
}`,J=V+`
uniform vec4 uTops[2];
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); int n = ${I}; vec2 at, w = ${g}; vec3 a, b; float long1, high, here, y0, slow = 1.0, reach = ${G(M*(I/2-.5))};
  if (gl_InstanceID < 2) { vec4 S = uTops[gl_InstanceID]; at = S.xy; y0 = max(landAt(at), S.z - 60.0) - 45.0; long1 = S.w; high = 330.0; a = vec3(0.3, 0.7, 0.2); b = a.zxy; here = 0.85; reach = 40000.0; slow = 0.22; }
  else {
    int i = gl_InstanceID - 2; ivec2 c = ivec2(floor(uEye.xz / ${M}.0)) + ivec2(i % n, i / n) - n / 2; a = rolled(c, 31u); b = rolled(c, 32u); float best = 9.0, top = 0.0;
    for (int j = 0; j < 7; j++) { vec2 q = (vec2(c) + fract(a.xy + vec2(0.7548777, 0.5698403) * float(j))) * ${M}.0; q = floor(q / 20.0) * 20.0; float h = landAt(q), d = h - max(landAt(q - w * 130.0), landAt(q + w * 130.0)); if (d * step(2150.0, h) > best) { best = d; at = q; top = h; } }
    if (best < 9.5) return; y0 = top - 4.0; long1 = 260.0 + 520.0 * b.x; high = (26.0 + 46.0 * b.y) * (0.7 + 0.3 * uBlow);
    float puff = 0.55 + 0.45 * sin(uTime * (0.30 + 0.30 * b.z) + a.z * 40.0); here = smoothstep(9.0, 45.0, best) * (0.35 + 0.65 * puff * uBlow);
  }
  here *= uMany; vec3 way = normalize(vec3(w.x, 0.05, w.y)), from = vec3(at.x - uEye.x, y0 - cameraPosition.y, at.y - uEye.z), mid1 = from + way * long1 * 0.35; float dist = length(mid1); if (dist > reach || here < 0.01) return;
  float u = position.x * 0.5 + 0.5; vec3 side = cross(normalize(mid1), way); float broad = length(side); vec3 up = side / max(broad, 1e-3); if (up.y < 0.0) up = -up; up = normalize(up + vec3(0.0, 0.35, 0.0));
  vec3 p = from + way * long1 * u + up * position.y * high * (0.22 + 0.95 * u) + vec3(0.0, high * (0.10 + 0.55 * u - 0.75 * u * u), 0.0);
  vUv = vec2(u, position.y); vHow = vec4(b.xz, slow, long1 / 420.0); vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), left = airLeft(uHazeB * dist * airShare(cameraPosition.y, y0), thinAir(dist, cameraPosition.y));
  vec3 lit = lightAt(mid1, y0, 1.0, at) * vec3(1.15, 1.17, 1.20); vCol = vec4(mix(air, lit, left), here * smoothstep(0.12, 0.45, broad) * smoothstep(60.0, 300.0, dist) * smoothstep(reach, reach * 0.75, dist));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`,Q=`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol, vHow;
void main() {
  float u = vUv.x, t = uTime * 0.16 * vHow.z / vHow.w, l = u * vHow.w;

  float w = textureLod(uNoise, vec2(l * 0.13 - t * 0.6, 0.31 + vHow.x), 5.0).r - textureLod(uNoise, vec2(l * 0.13 - t * 0.6 + 0.37, 0.63 + vHow.y), 5.0).g, v = vUv.y + 2.2 * w * smoothstep(0.02, 0.50, u), a = smoothstep(1.0, 0.12, abs(v)) * smoothstep(1.0, 0.55, abs(vUv.y)) * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.28, 0.98, u)); if (a <= 0.0) discard;
  float n = texture2D(uNoise, vec2(l * 0.055 - 0.30 * t, v * 0.17 + u * 0.05) + vHow.xy * vec2(5.1, 3.3)).r, m = texture2D(uNoise, vec2(l * 0.12 - 0.6 * t, v * 0.42 - u * 0.10) + vHow.yx * 7.7).g, f = texture2D(uNoise, vec2(l * 0.26 - t, v * 0.95) + vHow.xy * 2.3).r;
  a *= smoothstep(0.34, 0.74, 0.45 * n + 0.35 * m + 0.20 * f + 0.22 * (1.0 - u) - 0.06) * vCol.a; if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb, min(a * 1.3, 0.86));
}`,h0=[["mist in strips",Y,Z],["snow off the ridges",J,Q]];function*f0(o){let t=()=>o.lend.sky?.()??"clear",i=(e,n)=>e[n]??{noon:e.clear,dusk:e.redsnow,dawn:e.firstlight,night:e.lantern,overcast:e.sleet,mist:e.lakemist}[n]??.4,a={lift:"Wind off the ridge: it lifts you",thin:"Thin air: your turns are wider"},r=0,u=0,l=()=>performance.now(),c=()=>{let e=m.ui?.toast;return!!e&&typeof getComputedStyle=="function"&&+getComputedStyle(e).opacity>.03},h=e=>{let n=`air-${e}`,v=+(m.store?.get?.(n,"0")??0);return v>=3?!0:l()-u<500||(u=l(),l()-r<15e3||m.boss?.on||c())?!1:(m.store?.set?.(n,String(v+1)),m.toast?.(a[e],"info"),!0)},f=o.scenery.air=new w((e,n)=>o.heightAt(e-32768,n-32768),{strong:()=>i(O,t()),tell:h});o.later(q("begin",()=>{r=performance.now(),f.begin()})??(()=>{}));let x=o.land.u;if(!x)return;let s=o.THREE,L=(e,n)=>(e.setIndex(new s.BufferAttribute(Uint16Array.of(0,1,2,0,2,3),1)),e.instanceCount=n,e),$=(e,n,v,y)=>o.use(new s.ShaderMaterial({name:e,uniforms:{...x,uBlow:{value:1},...n},vertexShader:v,fragmentShader:y,transparent:!0,depthWrite:!1,side:s.DoubleSide,blending:s.CustomBlending,blendSrc:s.SrcAlphaFactor,blendDst:s.OneMinusSrcAlphaFactor,blendSrcAlpha:s.ZeroFactor,blendDstAlpha:s.OneFactor})),E=(e,n,v,y)=>{let C=L(new s.InstancedBufferGeometry,n);C.setAttribute("position",new s.BufferAttribute(Float32Array.of(-1,-1,0,1,-1,0,1,1,0,-1,1,0),3));let d=new s.Mesh(C,v);return d.name=e,d.frustumCulled=!1,d.matrixAutoUpdate=!1,d.renderOrder=y,o.group.add(d),o.later(()=>C.dispose()),d},D={value:0},H={value:0},_={value:0},P=(e,n,v,y)=>new s.Vector4(e,n,v,y),U=E("mist in strips",A*A+k.length,$("mist in strips",{uMany:D,uLakes:_,uLaid:{value:k.map(e=>P(...e))}},Y,Z),5.5);yield;let j=E("snow off the ridges",I*I+2,$("snow off the ridges",{uMany:H,uTops:{value:r0.map(e=>P(...e))}},J,Q),5.6);yield,o.each(e=>{let n=t(),v=i(O,n);D.value=i(o0,n),_.value=i(t0,n),H.value=i(i0,n),U.material.uniforms.uBlow.value=j.material.uniforms.uBlow.value=v,U.visible=D.value+_.value>0,j.visible=H.value>0&&e.position.y>900})}export{O as BLOWS,Q as PLUME_FRAG,J as PLUME_VERT,h0 as SHADERS,Z as STRIP_FRAG,Y as STRIP_VERT,f0 as build};
/*whole*/
