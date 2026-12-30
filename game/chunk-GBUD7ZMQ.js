import{u as c}from"./chunk-53T5P4FZ.js";var p=`
precision highp float; precision highp int;
uniform vec3 uEye, uSunDir, uSunLow, uAmbSky; uniform float uTime, uHazeB, uSunK, uAmbK; uniform sampler2D uSkyLut, uNoise; uniform vec2 uSunAz; uniform vec4 uWind;
${c}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }

vec3 fromEye(vec3 at) { return vec3(mod(at.x - uEye.x + 32768.0, 65536.0) - 32768.0, at.y - cameraPosition.y, mod(at.z - uEye.z + 32768.0, 65536.0) - 32768.0); }
vec3 airBefore(vec3 from) { return airColor(skyLow(from.xz, 0.004), uAmbSky, length(from), uSunDir.y); }
vec3 keeps(vec3 from) { float dist = length(from); return airLeft(uHazeB * dist * airShare(cameraPosition.y, max(from.y + cameraPosition.y, 0.0)), thinAir(dist, cameraPosition.y)); }
vec3 sunWhite() { return mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.15, 1.0, 0.82), 0.45) * uSunK * smoothstep(-0.02, 0.10, uSunDir.y); }
vec3 skyWhite() { return mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.6) * uAmbK * 2.6; }
`;function x({T:e,u:m,name:o,vert:f,frag:l,count:d,attrs:u={},order:S=6,add:y=!1,corners:i=null}){let t=new e.InstancedBufferGeometry,a={};t.setAttribute("position",new e.BufferAttribute(i?.pos??Float32Array.of(-1,-1,0,1,-1,0,1,1,0,-1,1,0),3)),t.setIndex(new e.BufferAttribute(i?.idx??Uint16Array.of(0,1,2,0,2,3),1));for(let n in u){let[v,A,h]=u[n],s=a[n]=new e.InstancedBufferAttribute(v,A);h&&s.setUsage(e.DynamicDrawUsage),t.setAttribute(n,s)}t.instanceCount=d;let r=new e.Mesh(t,new e.ShaderMaterial({name:o,uniforms:m,vertexShader:f,fragmentShader:l,transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.CustomBlending,blendSrc:e.OneFactor,blendDst:y?e.OneFactor:e.OneMinusSrcAlphaFactor,blendSrcAlpha:e.ZeroFactor,blendDstAlpha:e.OneFactor}));return r.name=o,r.frustumCulled=!1,r.matrixAutoUpdate=!1,r.renderOrder=S,r.visible=!1,{mesh:r,geo:t,at:a}}export{p as a,x as b};
/*whole*/
