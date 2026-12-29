// How long each step of the Ferryman's making takes, in plain Node (the page makes him behind the briefing, a step at a time): none over 8 ms once it is warm.   node tools/ferrysteps.node.mjs
import * as THREE from 'three';
const { FerrymanMeshes } = await import('../src/ferryman-look.js');
const many = (g, n) => new THREE.InstancedMesh(g, undefined, n);
for (let k = 0; k < 3; k++) { let t = performance.now(); const L = new FerrymanMeshes({}, many), c = performance.now() - t, S = []; t = performance.now(); let i = 0; for (const _ of L.ahead()) { const n = performance.now(); S.push([n - t, i++]); t = performance.now(); } S.push([performance.now() - t, i]); S.sort((a, b) => b[0] - a[0]); console.log('constructor', c.toFixed(1), 'steps', S.length, 'all', S.reduce((s, x) => s + x[0], 0).toFixed(0), 'ms; longest', S.slice(0, 8).map(x => `${x[0].toFixed(1)} (#${x[1]})`).join(', ')); }
