// The pictures of round 22, as a list of steps, so that the browser (tools/missionact2test.chrome.mjs ... shots) and a dry run in plain Node (tools/missionshots.node.mjs,
// which draws nothing but finds every misspelt name) play the very same thing. A step: { begin: [mission, part to begin from or null, its class's keep, tally, ground targets still standing] },
// { until: [words of a test, seconds, what it is] }, { js }, { pass: seconds }, { pilot: true or false }, { cam: words, or null for the game's own }, { pic: name, k: frames drawn }, { size: [w, h] }.
export const ROUND = (o, a, u, s, fov = 40) => `(() => { const p = ${o}.pos, f = ${o}.fwd, h = Math.hypot(f.x, f.z) || 1, x = f.x / h, z = f.z / h; return [[p.x + x * ${a} - z * ${s}, Math.max(p.y + ${u}, 4), p.z + z * ${a} + x * ${s}], [p.x, p.y, p.z], ${fov}]; })()`;
export const LOOKS = { 'long-swell': 'dawn', 'following-sea': 'front', 'lights-out': 'night', 'midnight-hold': 'night', 'small-light': 'mist', 'white-water': 'dusk', 'wasp-season': 'noon', 'long-shadows': 'dusk', 'cold-morning': 'dawn', 'salt-road': 'noon', 'slow-freight': 'dawn', 'last-light': 'dusk' };
const at = (x, y, z, X, Y, Z, fov) => `[[${x}, ${y}, ${z}], [${X}, ${Y}, ${Z}], ${fov}]`;
export const SHOTS = [
  // the salute: from behind him, and past his wing at Ember One
  { begin: ['long-shadows', 1, null] }, { until: ['J?.state === "beside" && J.held > 0.45', 30, 'their leader comes up beside him'] }, { pic: '40-salute' }, { cam: ROUND('J.e', 13, 4, 27, 44) }, { pic: '41-beside' }, { cam: null },
  // the big missile, standing; and on its way
  { begin: ['cold-morning', 1, null, {}, [{ kind: 'missile', x: 300, z: 300 }, { kind: 'gun', x: -300, z: 400 }, { kind: 'missile', x: 900, z: -800 }]] }, { until: ['J?.state === "up" && J.t > 13', 40, 'the big missile stands on its rail'] }, { js: 'J.left = 7' }, { pass: 1.2 }, { cam: at('J.e.pos.x + 62', 'J.e.pos.y + 6', 'J.e.pos.z + 74', 'J.e.pos.x', 'J.e.pos.y + 3', 'J.e.pos.z', 38) }, { pic: '42-rail', k: 4 }, { js: 'window.__q = J.e.pos.clone()' },
  { until: ['J.state === "flown"', 12, 'it goes'] }, { pass: 1.5 }, { cam: at('__q.x + 260', '__q.y + 40', '__q.z + 300', 'J.e.pos.x * 0.6 + __q.x * 0.4', 'J.e.pos.y * 0.6 + __q.y * 0.4', 'J.e.pos.z * 0.6 + __q.z * 0.4', 46) }, { pic: '43-away', k: 4 }, { cam: null },
  // the ammunition ship: burning, going up, and after
  { begin: ['salt-road', 1, null] }, { until: ['J?.state === "sails" && J.t > 2', 20, 'the ammunition ship sails'] }, { js: 'C._hitEnemy(J.e, 1e5); window.__q = J.e' }, { cam: at('__q.pos.x + 900', 210, '__q.pos.z + 760', '__q.pos.x', 70, '__q.pos.z', 46) }, { until: ['J.state === "blown"', 12, 'it goes up'] }, { pass: 0.35 }, { pic: '44-blast' }, { pass: 2.1 }, { pic: '45-after' }, { cam: null },
  // the one who falls behind, smoking; and his load under its parachutes
  { begin: ['slow-freight', 1, null] }, { until: ['J?.state === "out" && J.t > 16', 60, 'one of them falls behind'] }, { cam: ROUND('J.f', -34, 9, 52) }, { pic: '46-straggler' }, { js: 'J.t = 33.5' }, { until: ['J.load === 3', 12, 'his load goes over the side'] }, { pass: 3 },
  { cam: '(() => { const L = C.chutes.items.filter(x => x.alive), c = L[1] ?? L[0]; return [[c.pos.x + 60, c.pos.y + 14, c.pos.z + 75], [c.pos.x, c.pos.y, c.pos.z], 40]; })()' }, { pic: '47-load' }, { cam: null },
  // White Water: one of them close, and as he meets it
  { begin: ['white-water', null] }, { until: ['!G.takeoff.on && G.missions.run?.phase === 0 && J?.list.length', 40, 'a skimmer comes'] }, { pass: 2 }, { cam: ROUND('J.list[0].e', 120, 16, 74) }, { pic: '48-skimmer' }, { cam: null }, { pilot: true }, { until: ['J.list[0].e.dist < 1500', 60, 'he meets it'] }, { pic: '49-white' },
  // Wasp Season's wedge
  { begin: ['wasp-season', 2, null] }, { until: ['J?.formT > 4', 60, 'the wedge comes'] }, { cam: ROUND('J.ace', 95, 34, 62) }, { pic: '50-wedge' }, { cam: null }, { pilot: true }, { until: ['J.ace.dist < 2500 || !J.formT', 20, 'and he meets it'] }, { pic: '51-wedge-hud' },
  // Drover on fire, from far off (made larger in round 21 and not looked at since), and on his belly
  { begin: ['midnight-hold', 0, { t: 70, state: 'in', s: -7000, hp: 1, two: true }] }, { until: ['J?.f', 8, 'Drover comes'] }, { pass: 3 }, { cam: ROUND('J.f', 1500, -40, 420) }, { pic: '52-light' }, { js: 'J.s = -250; J.v = 80' }, { until: ['J.state === "down"', 20, 'he is down'] }, { pass: 1.4 }, { cam: ROUND('J.f', 60, 5, 40, 44) }, { pic: '53-belly', k: 4 }, { cam: null },
  // the harbour of Lights Out, with its hulls (are they in their docks?)
  { begin: ['lights-out', null] }, { until: ['!G.takeoff.on && G.missions.run?.phase === 0 && J?.moored', 40, 'the raid begins'] }, { js: 'const h = J.hulls.filter(e => e.alive); window.__q = h[0]' }, { cam: at('__q.pos.x + 420', 150, '__q.pos.z + 330', '__q.pos.x + 60', 10, '__q.pos.z + 160', 46) }, { pic: '54-docks', k: 4 }, { cam: at('J.goal.x + 300', 120, 'J.goal.z + 900', 'J.goal.x - 1500', 70, 'J.goal.z + 100', 56) }, { pic: '55-harbour', k: 4 }, { cam: null },
  // Following Sea under the front: behind it, and as it turns back
  { begin: ['following-sea', 2, { leg: 5, kept: 100, all: 100, noticed: 0 }] }, { until: ['J?.courier', 8, 'the courier flies'] }, { pilot: true }, { pass: 5 }, { pic: '56-front' }, { begin: ['following-sea', 3, { leg: 7, kept: 100, all: 100, noticed: 0 }] }, { until: ['J?.courier', 8, 'the last leg'] }, { pilot: true }, { until: ['J.back === 2 && J.facing', 40, 'it turns back'] }, { pic: '57-turned' },
  // the words of a win, at two sizes
  { size: [844, 390] }, { begin: ['last-light', 1, null] }, { pass: 2 }, { js: 'C.toast("Destroyed", "good"); G.missions.run._end(true, "won")' }, { pass: 0.9 }, { pic: '58-won' }, { size: [667, 375] }, { pic: '59-won-small' },
];
