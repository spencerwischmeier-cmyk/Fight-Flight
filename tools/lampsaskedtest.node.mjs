// The words with which three.js sums its lamps, as src/textures.js (onlyWhatFalls) changes them: still there to be changed, and changed once. What it saves is counted by tools/realshaders.node.mjs and pixelcost.
import * as THREE from 'three';
const plain = THREE.ShaderChunk.lights_fragment_begin, round0 = THREE.ShaderChunk.envmap_physical_pars_fragment; let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const { onlyWhatFalls, anyLength } = await import('../src/textures.js'), now = THREE.ShaderChunk.lights_fragment_begin, count = (s, w) => s.split(w).length - 1;
check('it has been changed', now !== plain && now === onlyWhatFalls(plain));
check('every lamp is asked whether it falls there', count(now, 'if ( LIGHT_FALLS ) { RE_Direct(') === count(plain, '\tRE_Direct(') && count(plain, '\tRE_Direct(') >= 4, `${count(plain, '\tRE_Direct(')}`);
check('a point lamp that is out is not measured', /if \( pointLight\.color\.r[^{]*\{ getPointLightInfo/.test(now));
check('what is turned from the sun does not look for its shadow', /getDirectionalLightInfo\( directionalLight, directLight \);\s*#if[^\n]*\n\s*if \( receiveShadow && dot/.test(now));
check('the loops still end where three.js looks for their ends', [...now.matchAll(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\w+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g)].length === count(plain, '#pragma unroll_loop_start'));
{ const e = THREE.ShaderChunk.envmap_physical_pars_fragment; check('the surroundings are asked for a way of any length', e !== round0 && e === anyLength(e) && e.includes('worldNormal = normal * mat3( viewMatrix )') && e.includes('reflectVec = mix( reflectVec, normal, pow4( roughness ) ) * mat3( viewMatrix )')); }
check('in other words it is left alone', onlyWhatFalls('something else') === 'something else');
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
