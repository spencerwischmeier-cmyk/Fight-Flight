import{ab as i,cd as h,db as a,dd as B,kd as W}from"./chunk-UFNRFIHY.js";import{m as w,s as L}from"./chunk-ESGRK5GJ.js";var k=`
precision highp float;
varying vec3 vWorld, vNormal1; varying vec2 vLand;
void main() { vec2 c = position.xz + 32768.0; c += floor((cameraPosition.xz - c) / 65536.0 + 0.5) * 65536.0; vWorld = vec3(c.x, position.y, c.y); vNormal1 = normal; vLand = position.xz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0); }`,P=`
precision highp float;
uniform sampler2D uNoise, uCliff, uBeds, uSkyLut; uniform vec4 uBedAt; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform float uSunK, uAmbK, uHazeB, uFill, uEase, uPlain;
varying vec3 vWorld, vNormal1; varying vec2 vLand;
const float uBare = 0.0; float lodM;
${L}${w}${W}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  vec3 to = vWorld - cameraPosition, goX = dFdx(vWorld), goY = dFdy(vWorld); float dist = length(to), metres = max(length(fwidth(vWorld)) * 0.7, 0.02); vec3 rd = to / dist, Ng = normalize(vNormal1); vec2 p = vWorld.xz; lodM = log2(metres);
  float mid = texture2D(uNoise, (p + vWorld.y * vec2(0.3, 0.2)) / 330.0).r, big = textureLod(uNoise, p / 2900.0, 1.0).r, fine = textureLod(uNoise, (p + vWorld.y) / 41.0, lodM + 2.63).g;
  float bed = (vWorld.y + 30.0 * (big - 0.5) + 8.0 * (mid - 0.5) + dot(vLand, uBedAt.yz) + 13.0 * (big - 0.5) + 5.0 * (mid - 0.5) + 1.6 * (fine - 0.5)) * uBedAt.x; vec4 beds = textureGrad(uBeds, vec2(bed, 0.5), vec2(max(fwidth(vWorld.y), 0.3 * metres) * uBedAt.x, 0.0), vec2(0.0)); vec3 stone = beds.rgb * beds.rgb;
  float turn1 = floor(atan(Ng.z, Ng.x) * 1.2732395 + 0.5 + 0.4 * (mid - 0.5)); vec2 run = vec2(-sin(turn1 * 0.7853982), cos(turn1 * 0.7853982)); bool level = abs(Ng.y) > 0.74, seam = fwidth(turn1 + (level ? 31.0 : 0.0)) > 0.0; vec4 t; vec3 cut; float far = log2(metres);
  if (level) { t = rockAt(p, seam ? vec2(metres, 0.0) : goX.xz, seam ? vec2(0.0, metres) : goY.xz, far, 0.0); cut = vec3(t.x, 0.0, t.y); }
  else { t = rockAt(vec2(dot(p, run), vWorld.y), seam ? vec2(metres, 0.0) : vec2(dot(goX.xz, run), goX.y), seam ? vec2(0.0, metres) : vec2(dot(goY.xz, run), goY.y), far, turn1 * 0.13); cut = vec3(run.x * t.x, t.y, run.y * t.x); }
  float streak = textureLod(uNoise, vec2(dot(p, run) / 71.0, vWorld.y / 610.0), max(0.0, log2(metres * 3.6))).r;
  stone *= clamp(1.0 + 1.5 * t.b, 0.35, 1.7) * (0.86 + 0.28 * mid) * (1.0 + 0.5 * (beds.a - 0.5)) * (1.0 - 0.45 * smoothstep(0.50, 0.70, streak + 0.12 * (fine - 0.5)) * smoothstep(0.9, 0.4, abs(Ng.y)));
  vec3 N = normalize(Ng + cut * 4.0); float up = max(N.y, 0.0), down = max(-Ng.y, 0.0), face = smoothstep(-0.12, 0.24, dot(Ng, uSunDir));
  vec3 sunE = uSunLow * uSunK, facing = min(skyLow(N.xz + 1e-4, 0.0997), vec3(0.4)), amb = (uAmbSky * (0.78 + 1.82 * up) + facing * 0.55 * (1.0 - up) + vec3(0.8, 0.95, 1.15) * (uFill * (0.45 + 0.55 * up))) * (uAmbK * mix(0.92, 0.42, down));
  amb += vec3(0.42, 0.19, 0.08) * sunE * max(uSunDir.y, 0.0) * 0.16 * (0.35 + down);
  vec3 col = stone * (sunE * max(dot(N, uSunDir), 0.0) * face * 0.3183 + amb); if (uMoAc.x + uMoBc.x > 0.0) col += stone * momentLand(vWorld, N) * 0.3183;
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, vWorld.y) * dist, dist); gl_FragColor = vec4(mix(airColor(skyLow(to.xz, 0.004), uAmbSky, dist, uSunDir.y), col, left), 1.0);
}`;function*G(v){let n=v.THREE,D=-a.dz,E=a.dx,s=100,t=34,u={top:0,low:0,wide:0},f=new Float32Array((s+1)*t*3),b=[];for(let e=0;e<=s;e++){e%12===11&&(yield);let o=(e/s*2-1)*h;B(o,u);let r=(u.top+u.low)/2,d=(u.top-u.low)/2,M=.6+.9*Math.abs(o)/h;for(let g=0;g<t;g++){let N=g/t*6.28319,y=Math.cos(N),z=Math.sin(N),R=Math.sign(z)*Math.pow(Math.abs(z),.58)*d,c=r+R,m=Math.sign(y)*Math.pow(Math.abs(y),.5)*u.wide;m+=Math.sign(y)*Math.min(1,Math.abs(y)*2.5)*M*(4.2*Math.sin(c/5.3+2*i(o/70,3))+13*i(o/48+9,c/34)+6*i(o/17,c/11)),c+=M*(7*i(o/30,m/26+5)+3*i(o/11,m/9));let p=(e*t+g)*3;f[p]=a.x+D*o+a.dx*m,f[p+1]=c,f[p+2]=a.z+E*o+a.dz*m}}yield;for(let e=0;e<s;e++)for(let o=0;o<t;o++){let r=e*t+o,d=e*t+(o+1)%t;b.push(r,d,r+t,d,d+t,r+t)}let l=new n.BufferGeometry;l.setAttribute("position",new n.BufferAttribute(f,3)),l.setIndex(b),yield,l.computeVertexNormals(),yield;{let e=l.attributes.normal,o=(s>>1)*t+(t>>2);if(e.getY(o)<0)for(let r=0;r<e.array.length;r++)e.array[r]=-e.array[r]}let S=v.land.u,A={};for(let e of["uNoise","uCliff","uBeds","uSkyLut","uBedAt","uSunAz","uSunDir","uSunLow","uAmbSky","uSunK","uAmbK","uHazeB","uFill","uEase","uPlain","uMoA","uMoB","uMoAc","uMoBc"])S[e]&&(A[e]=S[e]);let x=new n.Mesh(l,v.use(new n.ShaderMaterial({vertexShader:k,fragmentShader:P,side:n.DoubleSide,uniforms:A})));return x.name="the arch",x.frustumCulled=!1,v.add(x,{see:7500,x:a.x,z:a.z,r:320}),x}var T=[["the arch",k,P]];export{G as a,T as b};
/*whole*/
