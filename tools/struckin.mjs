// The Nightwharf struck by lightning (src/mission-struck.js), drawn without a browser: tools/shipsin.mjs with the mission's class at work.
//   node tools/sceneryview.mjs shots/struck.png "$(node tools/struckin.mjs)" 640 300 2
import { pathToFileURL } from 'node:url';
const S = { x: 30000, z: 22000, y: 2250 }, view = (n, at, look, fov = 46) => ({ with: './struckin.mjs', fight: 1, sky: 'storm', time: 30 + n, towns: 0, photos: 0, fov, at, look, struck: n, without: ['carrier wake'] });
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const eye = [S.x + 520, S.y + 60, S.z + 760], to = [S.x, S.y + 110, S.z]; console.log(JSON.stringify([view(2.9, eye, to), view(3.45, eye, to), view(3.75, eye, to), view(8, eye, to), view(3.45, [S.x + 1500, S.y + 90, S.z + 1900], [S.x, S.y + 420, S.z], 52), view(2.9, [S.x + 210, S.y + 40, S.z + 260], [S.x, S.y, S.z], 50)])); process.exit(0);
}
const { default: prepare } = await import('./shipsin.mjs'), { Struck } = await import('../src/mission-struck.js'); globalThis.__Struck = Struck;
export default function (o) {
  o.v.does = `const F = C.fortress, storm = G.scenery.storm; C.setLevel?.('normal'); C.player.pos.set(${S.x + 900}, ${S.y}, ${S.z + 1400}); C.flight.pos.copy(C.player.pos); C.player.vel.set(0, 0, -1); C.player.fwd.set(-0.5, 0, -0.85); C.player.invuln = 99; C.enabled = true;
    F.dark = 0; F.send({ x: ${S.x}, y: ${S.y}, z: ${S.z}, heading: 60, calm: true, opens: Infinity }); const c0 = { position: { x: ${o.cam.position.x}, y: ${o.cam.position.y}, z: ${o.cam.position.z} } }; storm.update(c0, 1); storm.next = 1e9;
    const J = new globalThis.__Struck(C, {}, { x: 0, z: 0 }, { wrap: x => x, toast() {}, say() {}, boom() {}, bolt: (x, y, z) => storm.strikeOn(x, y, z) }), run = { phase: 1, over: false }; J.t = 99; J.phase = 1; let t = 1; for (let i = 0; i < ${o.v.struck} * 60; i++) { t += 1 / 60; C.now = t; F.vel.set(0, 0, 0); F.pos.set(${S.x}, ${S.y}, ${S.z}); storm.update(c0, t); J.update(1 / 60, run); F.update(1 / 60); F.pos.set(${S.x}, ${S.y}, ${S.z}); F._place(); C._partsStep?.(1 / 60); for (const p of C.parts) if (p.alive && (p.age += 1 / 60) > p.life) p.alive = false; else if (p.alive) p.pos.addScaledVector(p.vel, 1 / 60); }
    G.world.shared.uSunDir ??= { value: new THREE.Vector3(0, 1, 0) }; console.log(${o.v.struck}, J.state, F.dark, storm.flash.toFixed(2), storm.bolt.visible, C.parts.filter(p => p.alive).length);`;
  o.v.then = 'G.scenery.storm.bolt.geometry.instanceCount = 46; C.jet.moment = null; C.prepare(cam); if (G.scenery.storm.bolt.visible) { const u = G.scenery.storm.bolt.material.uniforms; u.uVeilRes ??= { value: null }; }';
  prepare(o);
}
