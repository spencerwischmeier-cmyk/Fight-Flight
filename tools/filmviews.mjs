// The take-off film's own cameras as views for tools/sceneryview.mjs (no browser, no queue; the aircraft there is a plain grey one):
//   node tools/sceneryview.mjs shots/x.png "$(node tools/filmviews.mjs <take 0, 1 or 2> <sky[,sky]> <second,second,...> [aircraft] [1: the sun on the hangars' side])" 844 390 2
globalThis.document ??= { addEventListener() {}, hidden: false };
const THREE = await import('three'), { Flight } = await import('../src/flight.js'), { AIRFRAMES } = await import('../src/airframes.js'), { buildAircraft } = await import('../src/aircraft/index.js'), { Takeoff } = await import('../src/takeoff.js');
const [take = '1', skies = 'noon', times = '1,3,5,7,9', id = 'sf26', lit = ''] = process.argv.slice(2), m = buildAircraft(id), fl = new Flight({}), film = new Takeoff(), cam = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000);
const base = { x: 0, y: 0, z: 0, height: 0, heading: 0, length: 1000 }, out = [], d = new THREE.Vector3(); fl.setAirframe(AIRFRAMES.find(a => a.id === id).fly);
for (const sky of skies.split(',')) for (const t of times.split(',')) {
  film.on = false; film.take = +take + 2; film.start({ flight: fl, base, heightAt: x => (x < -560 ? -5 : 0), wheels: m.anchors.gear, size: m.size, sun: { x: 0, z: lit ? -1 : 0 } });
  film.step(0); film.t = Math.max(0, +t - 1 / 60); film.step(1 / 60); film.look(cam, 844 / 390); cam.getWorldDirection(d); const c = cam.position, n = film.now, r = x => +x.toFixed(3);
  out.push({ sky, jet: [r(n.x), r(n.up), 0], how: { pitch: r(n.pitch * 57.3), boost: r(n.boost), gear: n.gear > 0.5 ? 1 : 0 }, field: [r(c.x), r(c.y), r(c.z)], to: [r(c.x + d.x * 50), r(c.y + d.y * 50), r(c.z + d.z * 50)], fov: r(cam.fov), ...(out.length ? {} : { run: 240 }) });
}
console.log(JSON.stringify(out)); process.exit(0);
