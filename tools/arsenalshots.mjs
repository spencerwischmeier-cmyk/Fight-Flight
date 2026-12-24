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
    c.farAt = S.farAt == null ? 380 : S.farAt;
    const at = (r, a) => ({ x: f.pos.x + f.right.x * r + f.forward.x * a, z: f.pos.z + f.right.z * r + f.forward.z * a });
    const hd = Math.atan2(-f.forward.x, -f.forward.z) * 180 / Math.PI;
    const ships = c.spawnShips((S.ships || []).map(s => ({ kind: s[0], ...at(s[1], s[2]), heading: hd + (s[3] || 0) })));
    if (S.fire && ships[0]) { ships[0].timer = 1.4; ships[0].flakT = 9; }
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
console.log(JSON.stringify(shots));
