// Staged pictures of fire, smoke and trails, for tools/shot.mjs (the stage hands are weaponendshots.mjs's).

const boot = `if (!window.__r12) { window.__r12 = 1; const c = window.__flight.game.combat, up = c.update.bind(c), V = c.player.vel.constructor; window.__at = (x, y, z) => new V(x, y, -z).applyQuaternion(window.__flight.flight.quat).add(window.__flight.flight.pos); c.update = (dt, i, t) => { window.__s12?.(c, window.__flight.flight, window.__at, window.__n12++); up(dt, i, t); }; }`;
// (first of all the smoke's two pictures must have come: until then soft blots stand in for them, and before round 19 balls with rims did)
const here = `const U = window.__flight.game.combat.sprites.material.uniforms; for (let i = 0; i < 400 && !(U.uPuffs.value.image.width > 1000 && U.uBoil.value.image.width > 500); i++) await new Promise(r => setTimeout(r, 25)); window.__came = U.uPuffs.value.image.width;`;
const act = (sky, body) => `(async () => { ${here} ${act1(sky, body)} })()`;
const act1 = (sky, body) => `${boot} window.__flight.game.scenery.setSky('${sky}'); window.__n12 = 0; document.querySelectorAll('[id*=toast],[class*=toast],[id*=medal],[class*=medal]').forEach(x => { x.style.display = 'none'; }); { const c = window.__flight.game.combat; for (const m of c.missiles) m.alive = false; for (const e of c.enemies) { c._clear(e); e.sink = 0; } c._sweep(); for (const p of c.parts) p.alive = false; for (const x of c.scars.columns.items) x.told = 0; for (const R of [c.ribbons, c.trails]) for (const r of R.items) { r.used = r.open = false; r.dirty = true; } c.gunHeat = 9; } window.__k12 = {}; window.__s12 = (c, f, at, n) => { ${body} };`;
const pic = { w: 700, h: 330, advance: true }, out = n => `shots/end-${n}.png`;
// one of a kind shot down at a height on the first step, and followed: back metres behind it and below it by low
const fall = (end, kind, high, back, low, after = '', aside = 0) => `const K = window.__k12; if (!n) { f.pos.y = ${high}; K.e = c.spawn(1, { kind: '${kind}', hold: 99 })[0]; K.e.pos.copy(at(0, 0, 200)); K.e.fwd.copy(f.forward).applyAxisAngle(f.up, -0.9); K.e.vel.copy(K.e.fwd).multiplyScalar(230); K.e.hp = 1; } if (n === 2) { c.ends.force = '${end}'; c._hitEnemy(K.e, 999, 'missile'); }
  if (n > 2) { let p = K.e.pos; if (!(K.e.fall > 0)) for (const h of c.ends.hulks) if (h.on && !h.of) { const q = h.pieces.find(x => x.alive && x.loose); if (q) p = K.last = q.pos; } if (K.last && p === K.e.pos) p = K.last; f.pos.copy(p).addScaledVector(f.forward, -${back}); f.pos.x += ${aside}; f.pos.y = Math.max(48, p.y - ${low}); } ${after}`;
const mark = (land, secs) => `const K = window.__k12; if (n < 2) return; if (n === 2) { let x = f.pos.x, z = f.pos.z; if (${land}) { let best = 1e9; for (let i = -60; i < 60; i++) for (let j = -60; j < 60; j++) { const a = x + i * 400, b = z + j * 400, h = c.ground(a, b); if (h > 60 && h < 260) { const s = Math.abs(c.ground(a + 40, b) - h) + Math.abs(c.ground(a, b + 40) - h) + Math.hypot(i, j) * 0.5; if (s < best) { best = s; K.x = a; K.z = b; } } } } else { K.x = x; K.z = z; } K.y = Math.max(0, c.ground(K.x, K.z)); c.groundBlast({ x: K.x, y: K.y + 5, z: K.z, distanceToSquared: () => 0 }, 1.1, !${land}); c.scars.add({ x: K.x, y: K.y, z: K.z }, K.y, ${land ? 17 : 34}, 1); }
  f.pos.set(K.x, K.y + 95, K.z).addScaledVector(f.forward, -190); f.pos.y = K.y + 95;`;
const toSea = (kind, hurt, after) => `const K = window.__k12; if (n < 2) return; if (n === 2) { f.pos.y = 220; const p = at(0, 0, 420); K.s = c.spawnShips([{ kind: '${kind}', x: p.x, z: p.z, heading: f.heading * 57.3 + 65, calm: true }])[0]; if (${hurt}) K.s.hp *= ${1 - hurt}; } if (K.s && !K.p) K.p = K.s.pos.clone(); f.pos.copy(K.s.pos).addScaledVector(f.forward, -390); f.pos.y = 150; ${after}`;
const toLand = (kind, after) => `const K = window.__k12; if (n < 2) return; if (n === 2) { const x = f.pos.x, z = f.pos.z; let best = 1e9; for (let i = -60; i < 60; i++) for (let j = -60; j < 60; j++) { const a = x + i * 400, b = z + j * 400, h = c.ground(a, b); if (h > 40 && h < 260) { const s = Math.abs(c.ground(a + 40, b) - h) + Math.abs(c.ground(a, b + 40) - h) + Math.hypot(i, j) * 0.5; if (s < best) { best = s; K.x = a; K.z = b; } } } K.s = c.spawnSites([{ kind: '${kind}', x: K.x, z: K.z }])[0]; } f.pos.copy(K.s.pos).addScaledVector(f.forward, -210); f.pos.y = K.s.pos.y + 75; ${after}`;
// FIRE's sheet (round 16): node tools/fireshots.mjs <folder under shots> [names]
const dir = process.argv[2] ?? 'fire', P = { w: +(process.env.W ?? 520), h: +(process.env.H ?? 292), advance: true }, S = {};
const add = (n, skip, sky, body, more = {}) => { S[n] = { ...P, out: `shots/${dir}/${n}.jpg`, skip, eval: act(sky, body), ...more }; };
const burst = (k, high = 1500) => `const K = window.__k12; if (!n) { f.pos.y = ${high}; K.p = at(0, 0, 300); } f.pos.copy(K.p).addScaledVector(f.forward, -185); f.pos.y = K.p.y - 8; if (n === 1) c.explode(K.p, ${k});`;
for (const t of [5, 16, 40, 90, 210]) add('burst' + t, t, 'noon', burst(1.3, 420));
for (const t of [16, 60]) add('burstdusk' + t, t, 'dusk', burst(1.3));
add('burstnight', 28, 'night', burst(1.3));
add('dive', 260, 'noon', fall('dive', 'fighter', 1600, 110, 10));
add('divedusk', 200, 'dusk', fall('dive', 'fighter', 1600, 130, 10, '', 40));
add('parts', 105, 'noon', fall('parts', 'fighter', 1500, 75, 8));
add('sea1', 45, 'noon', mark(false)); add('sea9', 480, 'noon', mark(false));
add('land1', 60, 'noon', mark(true)); add('land9', 500, 'noon', mark(true));
add('ship', 420, 'noon', toSea('escort', 0.6, `if (n === 10) c._hitEnemy(K.s, 9999, 'missile');`));
add('depot', 190, 'dusk', toLand('fuel', `if (n === 10) c._hitEnemy(K.s, 9999, 'missile');`));
// a missile's trail: away from the wing, and from the side seconds later
add('launch', 34, 'noon', `if (n === 6) c._launch(at(3, -1.5, 2), f.forward.clone(), 320, null, true);`, { pos: [25600, 1800, 38400] });
const trail = `const K = window.__k12; if (!n) { f.pos.y = 1500; K.p = at(0, 0, 300); K.r = f.right.clone(); } f.pos.copy(K.p).addScaledVector(f.forward, -300); f.pos.y = K.p.y - 30; if (n === 1) { const q = K.p.clone().addScaledVector(K.r, -520); K.m = c._launch(q, K.r.clone().add({ x: 0, y: 0.03, z: 0 }), 380, null, true); }`;
add('trail2', 95, 'noon', trail); add('trail6', 380, 'noon', trail); add('traildusk', 200, 'dusk', trail);
add('flares', 70, 'dusk', `if (n === 20) c.flare();`);
add('guns', 30, 'dusk', '', { gun: true });
// the burner
add('burnnoon', 30, 'noon', '', { boost: 1, boostIn: 1 }); add('burndusk', 30, 'dusk', '', { boost: 1, boostIn: 1 });
add('burnside', 30, 'dusk', '', { boost: 1, boostIn: 1, lookYaw: 70, lookPitch: 8 }); add('burnsidenoon', 30, 'noon', '', { boost: 1, boostIn: 1, lookYaw: 70, lookPitch: 8 });
add('contrail', 240, 'noon', '', { pos: [25600, 9200, 38400], boost: 1, boostIn: 1, lookPitch: 10 });
add('pull', 60, 'noon', '', { y: 1, highG: true, boost: 1, boostIn: 1 });
add('low', 90, 'noon', 'f.pos.y = 42;', { pos: [25600, 42, 38400], speed: 300, boost: 1, boostIn: 1 }); add('hurtjet', 70, 'noon', 'c.player.damage = 90;', { damage: 90 }); add('hurtaside', 70, 'noon', 'c.player.damage = 90;', { damage: 90, lookYaw: 60 }); add('lowaside', 90, 'dusk', 'f.pos.y = 42;', { pos: [25600, 42, 38400], speed: 300, lookYaw: 50 });
// (round 17: light from fires, columns that stand, the burner by day)
const hitSoon = `if (n === 10) c._hitEnemy(K.s, 9999, 'missile');`, away = (back, up) => `if (K.s) { f.pos.copy(K.s.pos).addScaledVector(f.forward, -${back}); f.pos.y = K.s.pos.y + ${up}; }`;
const old = `for (const x of c.scars.columns.items) if (x.on && !x.told) { x.told = 1; x.born -= 100; x.burns += 100; }`;
add('depotnight', 150, 'night', toLand('fuel', hitSoon)); add('depotdusk', 230, 'dusk', toLand('fuel', hitSoon));
add('shipnight', 260, 'night', toSea('escort', 0.6, hitSoon + away(900, 170)));
add('columnnoon', 120, 'noon', toLand('fuel', hitSoon + old + away(1700, 260))); add('columndusk', 120, 'dusk', toLand('fuel', hitSoon + old + away(1700, 260))); add('columnfar', 120, 'noon', toLand('fuel', hitSoon + old + away(9000, 700)));
add('twonight', 196, 'night', burst(1.3) + ` if (n === 185) c.explode(K.p.clone().addScaledVector(f.right, 70), 1.3);`);
add('launchnight', 34, 'night', `if (n === 6) c._launch(at(3, -1.5, 2), f.forward.clone(), 320, null, true);`); add('flaresnight', 60, 'night', `if (n === 20) c.flare();`);
add('burnbacknight', 30, 'night', '', { boost: 1, boostIn: 1 }); add('burnsidenight', 30, 'night', '', { boost: 1, boostIn: 1, lookYaw: 70, lookPitch: 8 });
add('overwreck', 60, 'night', mark(true) + ` f.pos.set(K.x, K.y + 34, K.z + 14);`, { lookYaw: 40, lookPitch: 14 });
add('pullsea', 60, 'noon', 'f.pos.y = 300;', { pos: [25600, 300, 38400], y: 1, highG: true, g: 7, boost: 1, boostIn: 1 });
// (the light a fire lays on sea and land, and a site's column, come up over the drawn frames: with one frame drawn there is none of either)
for (const n of ['depotnight', 'depotdusk', 'shipnight', 'columnnoon', 'columndusk', 'columnfar', 'overwreck']) { S[n].skip -= 40; S[n].frames = 40; }
// (round 18: the blasts on land and sea early on, a ship on fire at noon with its shadow; FRAMES: how many of the last steps are drawn)
add('land05', 24, 'noon', mark(true)); add('land12', 74, 'noon', mark(true)); add('sea05', 22, 'noon', mark(false)); add('shipnoon', 220, 'noon', toSea('escort', 0.6, hitSoon + `for (const x of c.scars.columns.items) if (x.on && !x.told) { x.told = 1; x.born -= 60; x.burns += 60; } ` + away(1000, 420)));
for (const n of ['depotnight', 'depotdusk', 'shipnight', 'overwreck', 'columnnoon', 'columndusk', 'columnfar', 'shipnoon']) { const a = S[n].frames ?? 0, b = /night|over/.test(n) ? 10 : 6; S[n].skip += a - b; S[n].frames = b; }
// (round 19: the ring over the sea, a column twelve kilometres off beside the aircraft, the fortress on fire, a depot's ball at noon from close by)
add('ring', 20, 'noon', `const K = window.__k12; if (n < 2) return; if (n === 2) { const p = at(0, 0, 420); K.x = p.x; K.z = p.z; } f.pos.set(K.x, 230, K.z).addScaledVector(f.forward, -950); if (n === 3) c.groundBlast({ x: K.x, y: 4, z: K.z, distanceToSquared: () => 0 }, 1.5, true);`, { lookPitch: -14 });
add('columnaside', 120, 'noon', toLand('fuel', hitSoon + old + away(9000, 700) + ` f.pos.addScaledVector(f.right, -2300);`));
add('ball', 110, 'noon', toLand('fuel', hitSoon + old + away(700, 170))); add('ballnight', 110, 'night', toLand('fuel', hitSoon + old + away(700, 170)));
add('fort', 40, 'dusk', `const K = window.__k12, H = c.fortress; if (!n) { f.pos.y = 1300; const p = at(0, 0, 900); H.send({ x: p.x, y: 1400, z: p.z, heading: f.heading * 57.3 + 70, radio: false, calm: true }); for (const i of [2, 5, 9, 12]) if (H.slots[i]) H.burning.push({ at: H.slots[i].fort.at, half: H.slots[i].fort.half, since: -10 - i }); K.p = f.pos.clone(); } f.pos.copy(H.pos).addScaledVector(f.forward, -760); f.pos.y = 1330; if (n === 39) K.done = 1;`);
for (const n of ['ball', 'ballnight', 'columnaside']) { S[n].skip -= 6; S[n].frames = 6; }
const want = process.argv.slice(3);
// (in the order they are asked for: a run that is cut off has the first of them)
const named = want.length ? want.flatMap(w => Object.keys(S).filter(k => k === w || (w.endsWith('*') && k.startsWith(w.slice(0, -1))))) : Object.keys(S); console.log(JSON.stringify([...new Set(named)].map(k => S[k])));
