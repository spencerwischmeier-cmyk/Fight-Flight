// Staged pictures of the arsenal's things for tools/shot.mjs: sites, a site fight, convoys and wakes, an escort
// firing, flak, a sinking, near and far jets, under dusk, noon and night. It prints the list of pictures as JSON:
//   flock -w 300 /tmp/chrome.lock node tools/shot.mjs 'x=1' "$(node tools/arsenalshots.mjs)" "window.__sites"
// The pictures land in shots/ (about fifteen seconds for all twelve). How it works: the first picture's `eval`
// wraps combat.setEnabled in the page, because the test hook clears the fight with it before each picture; the
// wrapper then puts in whatever window.__st asks for (ships, a ship firing, flak bursts, a ship sinking, the free
// flight sites, a site fight). Things left over from the picture before (tracer, smoke trails) can show: ignore them.
const patch = `(() => { if (window.__patched) return; window.__patched = true;
  const F = window.__flight, c = F.combat, f = F.flight, orig = c.setEnabled.bind(c);
  c.setEnabled = v => { orig(v);
    const S = window.__st || {};
    c.farAt = S.farAt == null ? 900 : S.farAt;
    // round 5: friends, each [aircraft, right, up, ahead, share of armour], held on that station by their own flying;
    // and the aircraft flown (frame: { id, gun, ... }) for the gun's pictures
    (S.friends || []).forEach(d => { const w = c.spawnFriends(1, { aircraft: d[0], hold: 999 })[0]; if (!w) return; w.wingX = d[1]; w.wingZ = -d[3]; w.pos.set(d[1], d[2], -d[3]).applyQuaternion(f.quat).add(f.pos); w.fwd.copy(f.forward); w.vel.copy(w.fwd).multiplyScalar(w.speed); if (d[4]) w.hp = w.maxHp * d[4]; });
    if (S.frame !== undefined) c.setUpgrades(null, S.frame);
    // round 7: friends making a run, each [aircraft, right, up, ahead, heading, after ('ships' unless said), seconds
    // before its first missile (0.3 unless said)], put down as the staged jets are (S.runs);
    // the ships' guns left to the friends, as when the player is out of reach (S.shield); an order given and the
    // touch button for it shown (S.order: 'attack' | 'cover')
    const UPV = window.THREE_UP || (window.THREE_UP = f.up.clone().set(0, 1, 0));
    (S.runs || []).forEach(d => { const w = c.spawnFriends(1, { aircraft: d[0], hold: 0, after: d[5] || 'ships' })[0]; if (!w) return; w.cooldown = d[6] ?? 0.3;
      w.pos.copy(f.pos).addScaledVector(f.right, d[1]).addScaledVector(f.up, d[2]).addScaledVector(f.forward, d[3] + (S.lead || 0) * f.speed);
      w.fwd.copy(f.forward).applyAxisAngle(UPV, (d[4] || 0) * Math.PI / 180); w.vel.copy(w.fwd).multiplyScalar(w.speed); });
    if (!c.__fight) { c.__fight = c._fight.bind(c); c._fight = (e, dt, dist, toP) => { const P = c.player, was = P.invuln; if ((window.__st || {}).shield) P.invuln = 1; c.__fight(e, dt, dist, toP); P.invuln = was; }; }
    (window.__wings = window.__wings || []).push((window.__last || {}).wing || null); window.__last = S;
    const ob = document.getElementById('order');
    if (ob) ob.hidden = !S.order;
    if (S.order) c.order(S.order);
    // round 8, after each step of the fight: an order given once the hook has chosen the target (S.late), the chosen
    // target shot down at step S.killAt, every friend's gun firing (S.gun: the flash at each step, a tracer every
    // sixth); a ruler down the display, in hundredths of its height, to find a line of words a clear place
    // (S.ruler); and window.__wings: for each picture, how far the first friend was from the player at the end, in
    // metres, and whether it was in formation. (The one order button cannot be pressed here: main.js keeps the
    // parts' controls quiet until the game has started, and under ?still it never starts.)
    if (!c.__r8) { c.__r8 = true; const up = c.update.bind(c); let v = null;
      c.update = (dt, inp, t) => { up(dt, inp, t); const S = window.__st || {}; S.n = (S.n || 0) + 1;
        if (S.n === 1 && S.late) c.order(S.late);
        const w0 = c.friends.find(w => w.alive); if (w0) S.wing = [Math.round(w0.pos.distanceTo(f.pos)), !!w0.formed];
        if (S.n === S.killAt && c.target) c._kill(c.target);
        if (S.gun) for (const w of c.friends) { if (!w.alive) continue; w.flashT = c.now + 0.045; w.gunN = (w.gunN || 0) + 1;
          if (S.n % 6 === 0) { v = v || f.up.clone(); c._friendMuzzle(w, v); const r = c.tracers.fire(v, w.fwd.clone().multiplyScalar(1100).add(w.vel)); if (r) { r.by = w; r.dim = false; } } }
      };
      import('./src/game.js').then(m => m.on('hud', hud => { const S = window.__st || {}; if (!S.ruler) return; const g = hud.g; g.save(); g.font = '600 9px sans-serif'; g.fillStyle = '#ff0'; g.textAlign = 'left';
        for (let k = 8; k <= 40; k += 2) { const y = Math.round(hud.h * k / 100); g.fillRect(hud.w / 2 + 150, y, k % 4 ? 6 : 14, 1); if (k % 4 === 0) g.fillText(String(k), hud.w / 2 + 168, y + 3); } g.restore(); })); }
    // jets of any kind, each [kind, right, up, ahead, heading, { hp: share of armour, burn, bank, pull, fall, spin, launch }]
    (S.jets || []).forEach(j => {
      const [e] = c.spawn(1, { kind: j[0], hold: 999 }), o = j[5] || {}, T = window.THREE_UP || (window.THREE_UP = f.up.clone().set(0, 1, 0));
      // (S.lead: seconds of frames skipped before the picture; the player flies on that long, so everything is put that much further ahead)
      e.pos.copy(f.pos).addScaledVector(f.right, j[1]).addScaledVector(f.up, j[2]).addScaledVector(f.forward, j[3] + (S.lead || 0) * f.speed);
      e.fwd.copy(f.forward).applyAxisAngle(T, (j[4] || 0) * Math.PI / 180); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.cx = e.fwd.x; e.cz = e.fwd.z;
      if (o.hp != null) e.hp = e.maxHp * o.hp;
      if (o.fall) { c._kill(e); e.fall = o.fall; if (o.spin != null) e.spin = o.spin; }
      if (o.launch) c._offRail(c._launch(e.pos.clone().addScaledVector(T, -0.9), e.fwd, e.speed + 40, null, false), o.launch);
      e.stage = o;
    });
    if (S.jets && !c.__staged) { c.__staged = true; const enemy = c._enemy.bind(c);
      // (a staged jet is flown by the fight as usual, then held to what the picture asks for: its bank, burner and pull)
      c._enemy = (e, dt) => { enemy(e, dt); const o = e.stage; if (!o || !e.alive) return; if (o.burn != null) e.burn = o.burn; if (o.pull != null) e.pull = o.pull; }; }
    const at = (r, a) => ({ x: f.pos.x + f.right.x * r + f.forward.x * a, z: f.pos.z + f.right.z * r + f.forward.z * a });
    const hd = Math.atan2(-f.forward.x, -f.forward.z) * 180 / Math.PI;
    const ships = c.spawnShips((S.ships || []).map(s => ({ kind: s[0], ...at(s[1], s[2] + (S.lead || 0) * f.speed), heading: hd + (s[3] || 0) })));
    if (S.fire && ships[0]) { ships[0].timer = S.fire === true ? 1.4 : S.fire; ships[0].flakT = 9; }
    (S.flak || []).forEach((b, i) => { const p = at(b[0], b[2]); c.flak[i].t = b[3]; c.flak[i].hit = 0; c.flak[i].near = 1; c.flak[i].pos.set(p.x, f.pos.y + b[1], p.z); });
    if (S.sink != null && ships[S.sink]) { c._kill(ships[S.sink]); ships[S.sink].sink = S.sinkLeft; }
    if (S.sites) {
      c.enabled = true; const made = F.game.arsenal.freeSites(); c.enabled = false;
      window.__sites = made.map(e => [e.kind, Math.round(e.pos.x), Math.round(e.base), Math.round(e.pos.z)]);
      for (const e of made) { if (S.sites > 1 && e.kind === 'gun') { e.timer = 1.4; e.flakT = 0.2; } if (S.sites > 1 && e.kind === 'missile') { e.hot = true; e.cooldown = 0.3; } }
      if (S.sites > 1) { const fuel = made.find(e => e.kind === 'fuel'); if (fuel) c._kill(fuel); }
    }
  }; })();`;
const sky = n => `window.__flight.game.scenery.setSky('${n}');`;
const st = o => `window.__st = ${JSON.stringify(o)};`;
const B = [38000, 31280], dir = [0.53, 0.848], hdg = 32;
const from = (d, alt) => [B[0] + dir[0] * d, alt, B[1] + dir[1] * d];
const convoy = { ships: [['cargo', 900, 2500, 100], ['escort', 1150, 2050, 100], ['cargo', 1500, 2440, 100]] };
const fire = { ships: [['escort', 260, 1300, 80]], fire: true, flak: [[60, 10, 420, 0.75], [-90, 30, 560, 0.97], [150, -20, 700, 0.5]] };
const sunk = { ships: [['escort', -260, 1500, 90], ['cargo', 130, 1250, 90]], sink: 1, sinkLeft: 9 };
const base = { w: 844, h: 390 };
const jets = [[-30, 6, 150, 60], [25, 10, 300, 60], [-60, 14, 460, 60], [90, 25, 650, 60]], close = [[-16, 3, 70, 70], [15, 6, 105, 115]];
const shots = [
  { ...base, out: 'shots/r2-a-sites-dusk.png', pos: from(430, 120), hdg, pitch: -9, eval: patch + st({ sites: 1 }) },
  { ...base, out: 'shots/r2-b-sitefight-dusk.png', pos: from(1500, 230), hdg, pitch: -5, advance: true, skip: 120, ui: true, eval: st({ sites: 2 }) },
  { ...base, out: 'shots/r2-c-convoy-dusk.png', pos: [25600, 700, 38400], pitch: -12, eval: st(convoy) },
  { ...base, out: 'shots/r2-d-fire-dusk.png', pos: [25600, 260, 38400], advance: true, skip: 60, eval: st(fire) },
  { ...base, out: 'shots/r2-e-convoy-noon.png', pos: [25600, 700, 38400], pitch: -12, eval: sky('noon') + st(convoy) },
  { ...base, out: 'shots/r2-f-jets-noon.png', pos: [25600, 2000, 38400], advance: true, skip: 2, enemies: jets, eval: st({}) },
  { ...base, out: 'shots/r2-g-farjets-noon.png', pos: [25600, 2000, 38400], advance: true, skip: 2, enemies: close, eval: st({ farAt: 0 }) },
  { ...base, out: 'shots/r2-h-fulljets-noon.png', pos: [25600, 2000, 38400], advance: true, skip: 2, enemies: close, eval: st({}) },
  { ...base, out: 'shots/r2-i-sites-noon.png', pos: from(430, 120), hdg, pitch: -9, eval: st({ sites: 1 }) },
  { ...base, out: 'shots/r2-j-sunk-noon.png', pos: [25600, 120, 38400], advance: true, skip: 150, eval: st(sunk) },
  { ...base, out: 'shots/r2-k-fire-night.png', pos: [25600, 260, 38400], advance: true, skip: 60, eval: sky('night') + st(fire) },
  { ...base, out: 'shots/r2-l-sitefight-night.png', pos: from(1500, 230), hdg, pitch: -5, advance: true, skip: 120, eval: st({ sites: 2 }) },
];
// Round 4: the enemy aircraft in their own shapes: each kind close, far off, beside the player's jet, burner lit,
// hit and smoking, shot down and falling, breaking up, and a missile dropping from its rail.
//   node tools/arsenalshots.mjs foes
const J = (kind, r, u, a, h, o) => [kind, r, u, a, h ?? 0, o ?? {}];
const sky0 = [25600, 2600, 38400], shot = (out, o) => ({ ...base, out: 'shots/' + out, pos: sky0, advance: true, skip: 2, ...o });
const foes = [
  shot('r4-a-fighter-close.png', { eval: patch + sky('noon') + st({ jets: [J('fighter', 9, 1, 34, 25), J('ace', -14, 3, 44, -20)] }) }),
  shot('r4-b-heavy-drone.png', { eval: st({ jets: [J('heavy', 26, 6, 95, 20), J('drone', -9, 0, 30, -25), J('drone', -15, 3, 38, -25)] }) }),
  shot('r4-c-beside.png', { dist: 34, eval: st({ jets: [J('fighter', 17, 0, 0), J('ace', -18, 0, 0), J('drone', 9, 5, 12), J('heavy', -52, 10, 40)] }) }),
  shot('r4-d-far.png', { eval: st({ jets: [J('fighter', 60, 10, 950, 30), J('ace', -80, 30, 1100, -30), J('heavy', 200, 80, 2100, 40), J('drone', -30, -20, 560, 20), J('fighter', 0, 0, 3200), J('fighter', 150, 60, 5200)] }) }),
  shot('r4-e-burner-dusk.png', { skip: 30, eval: sky('dusk') + st({ jets: [J('fighter', 7, 1, 40, 6, { burn: 1 }), J('ace', -11, 2, 55, -5, { burn: 1 }), J('fighter', 30, 8, 90, 0, { burn: 0 })] }) }),
  shot('r4-f-hit.png', { skip: 70, eval: sky('noon') + st({ jets: [J('fighter', 10, 0, 60, 8, { hp: 0.6 }), J('fighter', -16, 4, 75, -6, { hp: 0.3 }), J('heavy', 50, 12, 150, 10, { hp: 0.3 })] }) }),
  shot('r4-g-falling.png', { skip: 50, eval: st({ jets: [J('fighter', 12, 6, 80, 12, { fall: 3, spin: 2.5 }), J('ace', -24, 10, 110, -8, { fall: 3, spin: -2 }), J('heavy', 70, 20, 220, 10, { fall: 4, spin: 0.8 })] }) }),
  shot('r4-h-breakup.png', { skip: 44, eval: st({ jets: [J('fighter', 8, 2, 70, 10, { fall: 0.5 }), J('heavy', 60, 16, 190, 10, { fall: 0.45 })] }) }),
  shot('r4-i-missile.png', { skip: 9, fire: true, fireAt: 0, dist: 16, enemies: [[0, 0, 1500, 0]], lock: 1, eval: st({}) }),
  shot('r4-j-smoke.png', { skip: 150, fire: true, fireAt: 0, enemies: [[60, 20, 2600, 0]], lock: 1, eval: st({ jets: [J('fighter', 30, 5, 60, 0, { launch: 0.2 })] }) }),
  shot('r4-k-turn-night.png', { skip: 40, eval: sky('night') + st({ jets: [J('fighter', 9, 1, 45, 60, { burn: 1, pull: 0.45 }), J('ace', -15, 3, 60, -70, { burn: 1, pull: 0.45 })] }) }),
];
// A second look: sites with guns that point, the burner from behind and from the side, missile smoke from the
// side, the drop from the rail, a heavy falling, a break-up from further off, and the display over a staged fight.
//   node tools/arsenalshots.mjs more
const more = [
  { ...base, out: 'shots/r4-l-sites.png', pos: from(430, 120), hdg, pitch: -9, eval: patch + sky('noon') + st({ sites: 1 }) },
  { ...base, out: 'shots/r4-m-sitefight.png', pos: from(900, 190), hdg, pitch: -8, advance: true, skip: 150, eval: st({ sites: 2 }) },
  shot('r4-n-burner.png', { skip: 20, dist: 14, eval: st({ jets: [J('fighter', 5, 2, 20, 4, { burn: 1 }), J('ace', -30, 4, 46, -90, { burn: 1 }), J('fighter', 26, 6, 60, 0, { burn: 0 })] }) }),
  shot('r4-o-smoke.png', { skip: 90, eval: st({ lead: 1.5, jets: [J('fighter', -500, 20, 350, -90, { launch: 0.2 })] }) }),
  shot('r4-p-drop.png', { skip: 10, fire: true, fireAt: 0, cam: 'orbit', orbit: 1.57, dist: 14, enemies: [[0, 0, 1500, 0]], lock: 1, eval: st({}) }),
  shot('r4-p2-drop.png', { skip: 12, fire: true, fireAt: 0, cam: 'orbit', orbit: 4.3, dist: 12, enemies: [[0, 0, 1500, 0]], lock: 1, eval: st({}) }),
  shot('r4-q-falling.png', { skip: 80, eval: st({ lead: 1.3, jets: [J('heavy', -160, 40, 300, -80, { fall: 5, spin: 0.9 }), J('fighter', 60, 10, 160, -60, { fall: 5, spin: 2.5 })] }) }),
  shot('r4-r-breakup.png', { skip: 62, eval: st({ lead: 1, jets: [J('fighter', -40, 20, 300, -40, { fall: 0.4 }), J('heavy', 120, 40, 420, 30, { fall: 0.4 })] }) }),
  shot('r4-s-display.png', { ui: true, skip: 30, eval: st({ jets: [J('fighter', 40, 10, 500, 20, { hp: 0.5 }), J('ace', -120, 40, 900, -30), J('heavy', 200, 60, 1500, 60), J('drone', -40, -10, 300, 10)] }) }),
  shot('r4-t-burner-dusk.png', { skip: 20, dist: 14, eval: sky('dusk') + st({ jets: [J('fighter', 6, 2, 24, 5, { burn: 1 }), J('ace', -24, 4, 40, -80, { burn: 1 })] }) }),
  shot('r4-u-vapour.png', { skip: 45, eval: sky('noon') + st({ jets: [J('fighter', -30, 0, 120, 150, { pull: 0.45 }), J('ace', 40, 10, 150, -150, { pull: 0.45 })] }) }),
  shot('r4-v-lights-night.png', { skip: 6, eval: sky('night') + st({ jets: [J('fighter', 8, 2, 30), J('ace', -14, 4, 45), J('heavy', 40, 12, 120), J('fighter', -60, 20, 400, 30)] }) }),
  shot('r4-w-lights-night2.png', { skip: 24, dist: 14, eval: st({ jets: [J('fighter', 6, 2, 22), J('ace', -10, 3, 30), J('drone', 3, -2, 14)] }) }),
];
// round 5 (`r5`): friends close by and hit, the gun from the side, from the seat, striking a heavy, and a bigger gun
const r5 = [
  shot('r5-a-friends.png', { skip: 20, ui: true, eval: patch + sky('noon') + st({ friends: [['sf26', 14, 2, 46], ['aj8', -18, 5, 70], ['vg31', 44, 10, 150]] }) }),
  shot('r5-b-friend-hit.png', { skip: 90, dist: 30, eval: st({ friends: [['fs17', 13, 1, 34, 0.55], ['bw52', -17, 3, 52, 0.35]] }) }),
  shot('r5-c-gun-side.png', { skip: 40, gun: true, cam: 'orbit', orbit: 1.57, dist: 14, eval: st({}) }),
  shot('r5-d-gun-seat.png', { skip: 40, gun: true, cam: 'cockpit', eval: st({}) }),
  shot('r5-e-strike.png', { skip: 50, gun: true, eval: st({ jets: [J('heavy', 0, 0, 240, 0)] }) }),
  shot('r5-f-biggun-side.png', { skip: 150, gun: true, cam: 'orbit', orbit: 1.57, dist: 14, eval: st({ frame: { id: 'aj8', gun: 1.6 } }) }),
];
// round 7 (`r7`): the order button and the order on the display, upright and on a small phone; a friend making its
// run on an escort that fires back; a friend's gun firing (three frames: the flash is lit for half of each tenth
// of a second); an escort's mounts turned to a friend, seen close from the side
const low = [25600, 260, 38400], wing = { friends: [['sf26', 30, 4, 90]] }, big = { w: 1266, h: 585 };
const r7 = [
  { w: 390, h: 844, out: 'shots/r7-a-order-upright.png', pos: sky0, advance: true, skip: 20, ui: true, eval: patch + sky('noon') + st({ ...wing, order: 'cover' }) },
  { w: 667, h: 375, out: 'shots/r7-b-order-small.png', pos: sky0, advance: true, skip: 20, ui: true, eval: st({ ...wing, order: 'cover' }) },
];
// (`r7b`: the second look. The friend comes in from ahead and to the right, fires from 1,400 m and is still in the
// picture; the friend that fires its gun crosses the nose, so its muzzle is seen from the side; the escort lies
// clear of the jet, low on the horizon, its mounts turned to a friend coming in from behind the camera's left.)
const r7b = [
  { ...big, out: 'shots/r7-c-run.png', pos: low, advance: true, skip: 130, eval: patch + sky('noon') + st({ lead: 130 / 60, shield: true, fire: 2.6, ships: [['escort', 250, 800, 100]], runs: [['sf26', 851, 250, 2178, 156.5]] }) },
  ...[30, 32, 34].map((skip, i) => shot(`r7-d-flash-${i + 1}.png`, { skip, eval: st({ lead: 0.53, runs: [['sf26', 164, 3, 17, 70, 'jets', 99]], jets: [J('fighter', -118, 3, 120, 70)] }) })),
  { ...big, out: 'shots/r7-e-mounts.png', pos: [25600, 40, 38400], advance: true, skip: 130, eval: st({ lead: 130 / 60, shield: true, fire: 2.6, ships: [['escort', 150, 420, 100]], runs: [['sf26', -904, 250, -1161, -33.7, 'ships', 99]] }) },
];
// round 8 (`r8`): what round 7 left unseen. The wingman on the wing through a hard turn (full stick, as the Node
// check flies it) and round a loop; its gun's flash, forced at every step, seen from the side with the camera off
// the player's own wing; and "ON YOUR TARGET" on a small phone, a wide one and upright, with the line as an order
// ends. (`r8-j-last` is there so window.__wings has the picture before it: give "window.__wings" as the last word.)
const onWing = { friends: [['sf26', 42, 0, 64]] }, small = { w: 667, h: 375, pos: sky0, advance: true, ui: true }, bandit = { enemies: [[60, 20, 900, 0]], lock: 1 };
// (the camera stands 110 m back for the turn and the loop: with the nose well down or the jet on its back, the
// wingman's place is out of the chase camera's picture, as the first run showed)
const far = { ...big, pos: sky0, advance: true, dist: 110, ui: true };
const r8 = [
  { ...far, out: 'shots/r8-a-turn-1.png', skip: 150, x: 1, y: -0.55, eval: patch + sky('noon') + st(onWing) },
  { ...far, out: 'shots/r8-b-turn-2.png', skip: 480, x: 1, y: -0.55, eval: st(onWing) },
  { ...far, out: 'shots/r8-c-loop-1.png', skip: 240, y: -1, boostIn: 1, eval: st(onWing) },
  { ...far, out: 'shots/r8-d-loop-2.png', skip: 540, y: -1, boostIn: 1, eval: st(onWing) },
  { ...big, out: 'shots/r8-e-flash.png', pos: sky0, advance: true, skip: 12, cam: 'orbit', orbit: 1.57, dist: 14, eval: st({ gun: true, friends: [['sf26', -26, -3, -6]] }) },
  { ...small, out: 'shots/r8-f-attack.png', skip: 20, ...bandit, eval: st({ ...onWing, late: 'attack' }) },
  { ...small, out: 'shots/r8-g-ends.png', skip: 80, ...bandit, eval: st({ ...onWing, late: 'attack', killAt: 30 }) },
  { ...small, w: 844, h: 390, out: 'shots/r8-h-attack-wide.png', skip: 20, ...bandit, eval: st({ ...onWing, late: 'attack' }) },
  { ...small, w: 390, h: 844, out: 'shots/r8-i-attack-upright.png', skip: 20, ...bandit, eval: st({ ...onWing, late: 'attack' }) },
  { ...small, out: 'shots/r8-j-last.png', skip: 2, eval: st(onWing) },
];
const pick = process.argv[2];
// (`again`: the ones worth a second look: smoke from the side, the drop, a fall, a break-up, lights at night)
const again = more.filter(s => /-(o|p|p2|q|r|n|v|w)-/.test(s.out));
if (again[0]) again[0].eval = patch + sky('noon') + again[0].eval;
console.log(JSON.stringify(pick === 'r8' ? r8 : pick === 'r7' ? r7 : pick === 'r7b' ? r7b : pick === 'r5' ? r5 : pick === 'foes' ? foes : pick === 'more' ? more : pick === 'again' ? again : shots));
