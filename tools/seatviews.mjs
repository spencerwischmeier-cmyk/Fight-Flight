// For the model viewer: prints the options for a look from every seat (src/aircraft/foes-show.js:seats).
// usage: node tools/seatviews.mjs [how far down to look, m at 1 m] [degrees to the right] [ids...]
//   flock -w 300 /tmp/chrome.lock node /home/claude/run/tools/modelshot.mjs <worktree> src/aircraft/foes-show.js:seats shots/seats.png "$(node tools/seatviews.mjs)"
import { buildAircraft } from '../src/aircraft/index.js';
import { SEAT_IDS, SEAT_GAP } from '../src/aircraft/foes-show.js';
const down = +(process.argv[2] ?? 0.22), turn = +(process.argv[3] ?? 0), ids = process.argv.slice(4);
const views = SEAT_IDS.map((id, i) => ({ id, i })).filter(v => !ids.length || ids.includes(v.id)).map(({ id, i }) => { const E = buildAircraft(id).anchors.eye; return { from: [i * SEAT_GAP + E.x, E.y, E.z], at: [i * SEAT_GAP + Math.sin(turn * Math.PI / 180), E.y - down, E.z - Math.cos(turn * Math.PI / 180)], fov: 77, name: id }; });
console.log(JSON.stringify({ args: [{}], views, doubleSided: true, look: 'clay', sky: 'noon', w: 640, h: 360, cols: 3, colours: { radar: '#2a8a55', attitude: '#3f7fb0', status: '#8a8a3a', dial: '#e8e2cc', hud: '#7dffb2', lever: '#555a60' } }));
