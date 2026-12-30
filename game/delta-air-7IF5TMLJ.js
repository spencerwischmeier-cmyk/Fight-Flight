import{bb as s}from"./chunk-CINYGFO2.js";import"./chunk-74MQBCV6.js";import{u as c}from"./chunk-HBU4BZQW.js";import"./chunk-ZZ75UW5U.js";import"./chunk-23QLJW7H.js";import"./chunk-C4WPHRQD.js";var i=820,r=13,d={dawn:.85,mist:.9,rain:1,storm:.7,deluge:.55,overcast:.45,dusk:.42,night:.35,moonless:.2,rainbow:1,noon:0},l=`
precision highp float; precision highp int;
uniform vec3 uEye; uniform float uTime, uHazeB, uSunK, uAmbK, uMany; uniform sampler2D uSkyLut, uOpen; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform vec2 uSunAz; uniform float uHalf;
${s}${c}
varying vec2 vUv; varying vec4 vCol; varying vec4 vHow;
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
uvec3 dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); int n = ${r}; ivec2 c = ivec2(floor(uEye.xz / ${i}.0)) + ivec2(gl_InstanceID % n, gl_InstanceID / n) - n / 2;
  vec3 a = vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), 71u)) & 65535u) / 65535.0, b = vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), 72u)) & 65535u) / 65535.0;

  float life = 70.0 + 60.0 * b.x, t = uTime / life + b.y, k = fract(t), here = step(fract(a.z + floor(t) * 0.618), uMany) * smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.65, k); if (here <= 0.002) return;
  vec2 pick = a.xy; { float best = -1.0; for (int i = 0; i < 4; i++) { vec2 q = fract(a.xy + vec2(0.37, 0.61) * float(i) + b.zx * float(i)), g = ((vec2(c) + 0.1 + 0.8 * q) * ${i}.0) / (2.0 * uHalf) + 0.5; float m = textureLod(uOpen, g, 1.0).b; if (m > best) { best = m; pick = q; } } }
  vec2 at = (vec2(c) + 0.1 + 0.8 * pick) * ${i}.0 + vec2(2.6, 1.1) * (k - 0.5) * life; if (max(abs(at.x), abs(at.y)) > uHalf - 900.0) return; float ground = landAt(at); if (ground < 2.0) return;
  vec3 from = vec3(at.x - uEye.x, ground - cameraPosition.y, at.y - uEye.z); float dist = length(from), wide = 300.0 + 620.0 * b.z * b.z, high = (70.0 + 75.0 * b.x) * (0.7 + 0.5 * k); if (dist > ${(i*(r/2-.6)).toFixed(1)}) return;

  float low = smoothstep(-6.0, 26.0, 0.25 * (landAt(at + vec2(420.0, 0.0)) + landAt(at - vec2(420.0, 0.0)) + landAt(at + vec2(0.0, 420.0)) + landAt(at - vec2(0.0, 420.0))) - ground);
  vec3 in1 = normalize(vec3(from.x, 0.0, from.z)), right = vec3(-in1.z, 0.0, in1.x), p = from + right * position.x * wide * 0.5 + vec3(0.0, (position.y + 0.62) * high * 0.62, 0.0) - in1 * wide * 0.14;
  float foot = landAt(at + right.xz * position.x * wide * 0.5 - in1.xz * wide * 0.14); vUv = position.xy; vHow = vec4(b.xz, a.x, (p.y + cameraPosition.y - foot) / 30.0);
  float toSun = max(dot(normalize(from), uSunDir), 0.0); vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), left = airLeft(uHazeB * dist * airShare(cameraPosition.y, max(ground, 0.0)), thinAir(dist, cameraPosition.y));
  vec3 sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.08, 1.0, 0.90), 0.5) * uSunK, lit = vec3(0.86, 0.89, 0.90) * (sunW * (0.055 + 0.17 * toSun * toSun * toSun) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.4) * min(uAmbK, 2.2) * 1.55);
  lit *= 1.0 + 0.30 * smoothstep(0.24, 0.06, uSunDir.y); vCol = vec4(mix(air, mix(lit, air, 0.35), left), here * (0.42 + 0.58 * low) * smoothstep(220.0, 700.0, dist) * smoothstep(${(i*(r/2-.6)).toFixed(1)}, ${(i*(r/2-.6)*.7).toFixed(1)}, dist));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`,m=`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol, vHow;
void main() {
  float r = length(vUv * vec2(1.0, vUv.y < 0.0 ? 0.7 : 1.0)), a = 1.0 - r; if (a <= 0.0) discard; a = a * a * (3.0 - 2.0 * a);
  float n = texture2D(uNoise, vUv * vec2(0.24, 0.09) + vHow.xy * vec2(7.3, 3.1) + 0.10 * vUv.yx * vec2(1.0, 0.0) + vec2(0.0, -0.0016 * uTime)).r, m = texture2D(uNoise, vUv * vec2(0.62, 0.21) + vHow.zx * 3.7 + vec2(0.0, -0.0036 * uTime)).g, f = texture2D(uNoise, vUv * vec2(1.7, 0.6) + vHow.yz * 9.0 + vec2(0.0, -0.007 * uTime)).r;

  a = smoothstep(0.0, 0.34, 0.50 * n + 0.34 * m + 0.26 * f - 0.36 - 0.34 * (1.0 - a)) * sqrt(a) * vCol.a * smoothstep(0.0, 1.0, vHow.w); if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb * (0.92 + 0.12 * vUv.y), min(a, 0.62));
}`;function*h(t){let e=t.THREE,n=new e.InstancedBufferGeometry;n.setAttribute("position",new e.BufferAttribute(Float32Array.of(-1,-1,0,1,-1,0,1,1,0,-1,1,0),3)),n.setIndex(new e.BufferAttribute(Uint16Array.of(0,1,2,0,2,3),1)),n.instanceCount=r*r;let a=t.land.u;if(!a)return;let v={value:0},o=new e.Mesh(n,t.use(new e.ShaderMaterial({name:"steam over the forest",uniforms:{...a,uMany:v},vertexShader:l,fragmentShader:m,transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.CustomBlending,blendSrc:e.SrcAlphaFactor,blendDst:e.OneMinusSrcAlphaFactor,blendSrcAlpha:e.ZeroFactor,blendDstAlpha:e.OneFactor})));o.name="steam over the forest",o.frustumCulled=!1,o.matrixAutoUpdate=!1,o.renderOrder=5.5,t.group.add(o),yield,t.each(f=>{let u=d[t.lend.sky?.()]??.3;v.value=u,o.visible=u>0&&f.position.y<4200})}var g=[["steam over the forest",l,m]];export{d as AIR_BY,m as RAG_FRAG,l as RAG_VERT,g as SHADERS,h as build};
/*whole*/
