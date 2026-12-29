// How many triangles and draws src/bore-look.js costs: node tools/boretri.node.mjs
globalThis.document = undefined; const { game } = await import('../src/game.js'); const THREE = await import('three'); const S = new THREE.Scene(); game.jet = { scene: S, far: {} };
const L = await import('../src/bore-look.js'), { Ropeway } = await import('../src/peaks-ropeway.js'); const R = new Ropeway(() => 1000); L.ropeLook({ R }); L.tunnelLook({});
let n = 0; S.traverse(m => { if (m.geometry) { const t = m.geometry.attributes.position?.count / 3; n++; console.log(m.name, t, m.instanceMatrix ? `x up to ${m.instanceMatrix.count} = ${t * m.instanceMatrix.count}` : ''); } }); console.log(n, 'draws at the most');
