// What the table shows while a mission is briefed (src/briefing-table.js draws it): for each mission where the middle of the table is and how
// much of the sea lies on it, and, line by line of the briefing, what comes up and when. Places are metres from the mission's goal
// along the world's own x (east) and z (south), as in the mission's data; a mission with no goal gives a place in the world (`world`).
// Pure data and sums: no page, no drawing. tools/briefingtest.node.mjs reads it.
//
// A cue: { t: 0..1 of its line, side: 'foe' | 'friend' | 'me' | 'goal', ... } and one of
//   units: { shape, n, name, at, to, h, gap }   aircraft or ships at `at`, making for `to` (both [x, z]), h metres up
//   path: [[x, z], ...] with `h`                a dashed way drawn along those points; `units` ride its beginning
//   ring: { at, r, name }                       a circle on the sea round a place
//   dome: { at, r, name }                       as far as a radar or a gun can reach
//   sites: [[kind, x, z], ...], name            things that stand on the ground
//   strike: { from, h, at: [[x, z], ...] }      the blow, rehearsed: something goes from there to each place in turn
//   storm: { at, r, up }                        turning cloud over that place
//   note: 'words', at                           words by themselves
// `wave: 'a'` on several: they keep one clock and fly together; a dome with `on: 'a'` goes with that flight; one that `dies` goes out as the blow falls;
//   beacon: { at, r, name }                     a small light on the water, blinking
//   lamps: [{ at, to, r, dies }, ...], name     searchlights: which way each looks (radians round from east, northward), how far
// `units` may have: loop (seconds a turn), delay (the first one so much later), reach and stay (how far along its way it goes, and at what part of its turn it is there), lag (so far behind the first), round, still,
// `bang` (a burst where it arrives), `turns: 0.5` (there it changes sides and goes home). `draws: 9`: the way spools out in so many seconds. A ring with `on: 'a'` goes with that flight too. A cue with
// `until: 'x'` goes out as one with `tag: 'x'` comes. `look: { on: 'a' }`: the eye rides with that flight.
// and any cue may move the eye: look: { at, d: how far off (1 close, 3 all of it), yaw, pitch } in degrees.
const U = [-0.727, 0.686];                     // from a goal toward the pilot, where a mission says how far `out` he starts (missions.js)
export const out = d => [U[0] * d, U[1] * d];
// A place by its distance from the goal and degrees round from the pilot's way in: a group's `run` and `side`.
export const placed = (run, side = 0, u = U) => { const a = side * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [(u[0] * c - u[1] * s) * run, (u[0] * s + u[1] * c) * run]; };
export const toward = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], O = [0, 0];
export const foe = (shape, n, name, at, to, h = 2600, more = {}) => ({ side: 'foe', units: { shape, n, name, at, to, h, lead: more.lead, with: more.with }, path: [at, to], h, ...more });
export const me = (path, h = 2400, more = {}) => ({ side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: path[0], to: path[1], h }, path, h, ...more });
export const via = p => (p.via ?? []).map(q => [q.x, q.z]), pt = q => [q.x, q.z];
export const sitesOf = (m, kinds) => m.phases.flatMap(p => (p.groups ?? []).flatMap(g => g.sites ?? [])).filter(s => kinds.includes(s.kind)).map(s => [s.kind, s.x, s.z]);

export const PLANS = {
  'last-light': () => ({ world: [25600, 32600], span: 26000, lines: [
    [{ t: 0, note: 'Sable Reach', at: [0, 1500], look: { at: O, d: 2.5, yaw: -26, pitch: 28 } }, { t: 0.3, until: 'named', ...foe('fighter', 4, 'Raiders', [2300, -11300], [400, -2200], 2900), look: { at: [900, -6000], d: 1.7, yaw: -8, pitch: 24 } }],
    [{ t: 0, tag: 'named', ...foe('drone', 2, 'Scout drones', [900, -1200], [0, 3500]), look: { at: [0, 1500], d: 1.9, yaw: 8 } }, { t: 0.28, ...foe('fighter', 2, 'First pair', [-4800, -3400], [-700, 2800]) }, { t: 0.36, ...foe('fighter', 2, 'Second pair', [5600, -2600], [900, 2900]) },
      { t: 0.55, ...foe('ace', 1, 'Their leader', [200, -7400], [100, -1800], 3000, { with: 2 }), look: { at: [0, -500], d: 2.5, yaw: 24 } }, { t: 0.8, ...me([[0, 9200], [0, 4200]]) }],
  ] }),
  'harrow-watch': () => ({ centre: placed(8600), span: 34000, lines: [
    [{ t: 0, side: 'goal', ring: { at: O, r: 2600, name: 'Harrow base' }, look: { at: O, d: 1.2, yaw: 40, pitch: 26 } }, { t: 0.36, wave: 'a', ...foe('bomber', 2, 'First wave', placed(16500), placed(3000), 3000), look: { at: placed(7500), d: 2.3, yaw: -62 } },
      { t: 0.6, wave: 'b', ...foe('bomber', 3, 'Second wave', placed(17500, 30), placed(3200, 30), 3000) }, { t: 0.78, wave: 'c', ...foe('bomber', 3, 'Last wave', placed(17500, -32), placed(3200, -32), 3000) }],
    [{ t: 0, side: 'foe', wave: 'a', units: { shape: 'fighter', n: 2, name: 'Escorts', at: placed(14900, 5), to: placed(1700), h: 4200 } }, { t: 0.1, side: 'foe', wave: 'b', units: { shape: 'fighter', n: 2, name: '', at: placed(16000, 25), to: placed(1900, 30), h: 4200 } }, { t: 0.2, side: 'foe', wave: 'c', units: { shape: 'ace', n: 1, name: 'An ace', at: placed(16000, -27), to: placed(1900, -32), h: 4200 } },
      { t: 0.5, side: 'foe', ring: { at: O, r: 3600 }, look: { at: O, d: 1.25, yaw: -20, pitch: 30 } }, { t: 0.8, ...me([out(23500), out(17800)], 3000), look: { at: placed(9000), d: 2.6, yaw: -50 } }],
  ] }),
  'wasp-season': () => ({ world: [21600, 33000], span: 22000, lines: [
    [{ t: 0, side: 'goal', ring: { at: [-900, -1700], r: 2300, name: 'Lantern Atoll' }, look: { at: [-900, -1700], d: 1.4, yaw: -30 } }, { t: 0.4, side: 'foe', units: { shape: 'drone', n: 14, name: 'The swarm', at: [-900, -1700], to: [2200, 2600], h: 1500, swarm: true } }],
    [{ t: 0.05, ...me([[4600, 8400], [1200, 1600]], 2000), look: { at: [600, 1000], d: 2, yaw: 10 } }, { t: 0.4, note: '24 kills in 7 minutes', at: [-900, -1700], h: 2600 }, { t: 0.7, ...foe('ace', 1, 'Their ace', [-6500, -7600], [-1500, -2400], 3000), look: { at: [-900, -900], d: 2.6, yaw: 40 } }],
  ] }),
  'salt-road': () => ({ centre: placed(5200), span: 24000, lines: [
    [{ t: 0, side: 'goal', ring: { at: O, r: 2300, name: 'Kiln Head' }, look: { at: O, d: 1.3, yaw: -20 } }, { t: 0.3, wave: 'a', ...foe('cargo', 2, 'First convoy', placed(9000, 24), placed(3200, 24), 0, { lead: 'warship' }), look: { at: placed(6200, 10), d: 2.1, yaw: -62 } }, { t: 0.55, wave: 'b', ...foe('cargo', 2, 'Second convoy', placed(9000, -40), placed(3200, -40), 0, { lead: 'warship' }) }],
    [{ t: 0.05, side: 'foe', ring: { at: O, r: 3200 } }, { t: 0.42, side: 'foe', dome: { at: placed(8200, 24), r: 1500, name: 'Flak and missiles', on: 'a', beam: false }, look: { at: placed(7600, 20), d: 1.3, yaw: -90, pitch: 24 } }, { t: 0.5, side: 'foe', dome: { at: placed(8200, -40), r: 1500, on: 'b', beam: false } }],
    [{ t: 0.05, ...me([out(15000), placed(9600, 14), placed(7700, 30)], 1500), look: { at: placed(7000), d: 2.6, yaw: -48 } }],
  ] }),
  'midnight-hold': () => ({ span: 26000, lines: [
    [{ t: 0, side: 'goal', ring: { at: O, r: 2600, name: 'Harrow base' }, look: { at: O, d: 1.5, yaw: -15 } }, ...[160, -70, 90, -130, 30, 180].map((s, i) => ({ t: 0.42 + i * 0.08, ...foe(i % 2 ? 'drone' : 'fighter', 2, i ? '' : 'From every side', placed(10500, s), placed(4200, s), 2700), ...(i ? {} : { look: { at: O, d: 3, yaw: -60 } }) }))],
    [{ t: 0.05, side: 'friend', units: { shape: 'fighter', n: 2, name: 'Relief: 3 minutes away', at: [9200, 8200], to: O, h: 3200 }, path: [[9200, 8200], [2400, 2200]], h: 3200 }, { t: 0.35, side: 'me', dome: { at: O, r: 4300 }, look: { at: O, d: 2.1, yaw: -80 } }, { t: 0.45, ...me([out(7000), out(3000)], 2800) }, { t: 0.78, ...foe('ace', 1, 'Their ace, late', placed(11500, -168), placed(4600, -168), 3400), look: { at: O, d: 2.9, yaw: -40 } }],
  ] }),
  'cold-morning': m => ({ span: 14000, centre: out(2600), lines: [
    [{ t: 0, note: 'Stonewake', at: [0, 0], h: 900, look: { at: O, d: 1.15, yaw: -20, pitch: 30 } }, { t: 0.4, side: 'foe', sites: sitesOf(m, ['gun']), name: 'Guns' }, { t: 0.56, side: 'foe', sites: sitesOf(m, ['missile']), name: 'Missile sites' }, { t: 0.74, side: 'foe', sites: sitesOf(m, ['fuel']), name: 'Fuel dump' }],
    [{ t: 0, ...me([out(8600), out(3000), [300, -300]], 1300), look: { at: out(2600), d: 2.6, yaw: -62 } }, { t: 0.3, side: 'goal', sites: sitesOf(m, ['radar']), name: 'Radar: first', look: { at: [200, -600], d: 0.9, yaw: -10, pitch: 24 } }, { t: 0.4, side: 'foe', dome: { at: [200, -700], r: 2600, dies: true } }, { t: 0.62, side: 'goal', strike: { from: out(3000), h: 1300, at: [...sitesOf(m, ['radar']), ...sitesOf(m, ['missile']), ...sitesOf(m, ['gun']), ...sitesOf(m, ['fuel'])].map(s => [s[1], s[2]]) }, look: { at: O, d: 1.5, yaw: -40 } }],
  ] }),
  'long-shadows': () => ({ world: [25600, 32000], span: 28000, lines: [
    [{ t: 0, note: 'Sable Reach', at: [0, 2500], look: { at: O, d: 3, yaw: 20 } }, { t: 0.2, side: 'foe', until: 'named', ring: { at: [600, -8600], r: 2300, name: 'Thorn flight' }, units: { shape: 'ace', n: 4, name: '', at: [2100, -8600], to: [600, -7100], h: 3300, round: 1 }, path: Array.from({ length: 16 }, (_, i) => [600 + Math.cos(i / 16 * 6.283) * 1500, -8600 + Math.sin(i / 16 * 6.283) * 1500]), h: 3300, look: { at: [600, -7200], d: 1.2, yaw: 0, pitch: 27 } }],
    [{ t: 0.02, tag: 'named', ...foe('ace', 1, 'First ace', [-3600, -5800], [-700, 1800], 3000), look: { at: [0, -2200], d: 2.2, yaw: -20 } }, { t: 0.17, ...foe('ace', 1, 'Second', [600, -6600], [100, 1000], 3000) }, { t: 0.3, ...foe('ace', 1, 'Third', [4600, -6000], [900, 1800], 3000) }, { t: 0.5, ...foe('ace', 1, 'Their leader', [600, -11200], [300, -7000], 3600, { with: 2 }), look: { at: [300, -3500], d: 2.6, yaw: 30 } }, { t: 0.8, ...me([[0, 9800], [0, 4200]], 3000) }],
  ] }),
  'slow-freight': m => { const a = pt(m.convoy.from), b = pt(m.convoy.to), on = k => toward(a, b, k), off = (k, x, z) => { const p = on(k); return [p[0] + x, p[1] + z]; };
    return { centre: [-15800, -6000], span: 45000, lines: [
      [{ t: 0, side: 'goal', ring: { at: O, r: 2600, name: 'Harrow' }, look: { at: O, d: 1.5, yaw: 30 } }, { t: 0.12, side: 'foe', units: { shape: 'fighter', n: 3, name: 'Their fighters', at: off(0.5, 5200, -8600), to: on(0.5), h: 3000 }, look: { at: on(0.5), d: 2.7, yaw: 0 } }, { t: 0.52, side: 'friend', units: { shape: 'transport', n: 3, name: 'Transports', at: a, to: b, h: 1500 }, path: [a, b], h: 1500 }],
      [{ t: 0.03, ...foe('fighter', 2, '', off(0.3, -900, -7600), off(0.33, 300, -900), 2600) }, { t: 0.12, ...foe('fighter', 2, '', off(0.4, -1200, 8200), off(0.43, 0, 1100), 2600) }, { t: 0.21, ...foe('gunship', 1, 'Gunship, low', off(0.66, 1600, 5200), on(0.68), 900) }, { t: 0.3, ...foe('drone', 3, '', off(0.04, -3600, 3600), off(0.04, -600, 700), 2000) },
        { t: 0.5, side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: off(0.02, -2200, -900), to: on(0.4), h: 2300 }, look: { at: on(0.18), d: 1.5, yaw: -40, pitch: 26 } }, { t: 0.8, side: 'me', path: [off(0.02, -2200, -900), off(0.2, -400, -1000), off(0.32, 0, -4200)], h: 2300, look: { at: on(0.45), d: 2.8, yaw: 20 } }],
    ] }; },
  'low-tide': m => { const way = [pt(m.start.at), ...via(m.phases[0]), [0, 740]], seen = sitesOf(m, ['radar']);
    return { centre: [1200, -11500], span: 36000, lines: [
      [{ t: 0, note: 'Kiln Head', at: [0, -600], look: { at: [0, 200], d: 0.55, yaw: 178, pitch: 28 } }, { t: 0.18, side: 'goal', sites: sitesOf(m, ['fuel']), name: 'Fuel in the cove' }, { t: 0.6, side: 'goal', strike: { from: [3600, 4300], h: 500, at: sitesOf(m, ['fuel']).slice(0, 1).map(s => [s[1], s[2]]) } }],
      [{ t: 0.02, ...me(way, 130), look: { at: [1000, -13500], d: 2.7, yaw: 172 } }, { t: 0.4, side: 'foe', sites: seen, name: 'Radars' }, ...seen.map((s, i) => ({ t: 0.44 + i * 0.05, side: 'foe', dome: { at: [s[1], s[2]], r: 2700 } })), { t: 0.75, side: 'friend', path: [[0, 740], [1800, 1500], pt(m.phases[2].to)], h: 130, note: 'Way out', at: pt(m.phases[2].to), look: { at: [500, -5500], d: 2.1, yaw: 150 } }],
    ] }; },
  nightwharf: m => { const F = [m.fort.x, m.fort.z], loop = [...m.fort.route.map(pt), pt(m.fort.route[0])];
    return { centre: [6500, -17500], span: 38000, lines: [
      [{ t: 0, note: 'The storm', at: [7000, -20500], h: 3600, storm: { at: [7000, -20000], r: 8200 }, look: { at: [7000, -19700], d: 2.4, yaw: 170 } }, { t: 0.53, side: 'foe', units: { shape: 'fort', n: 1, name: 'The Nightwharf', at: F, to: loop[0], h: 2250 }, path: [F, ...loop], h: 2250, look: { at: F, d: 1.2, yaw: 200, pitch: 24 } }],
      [{ t: 0.06, side: 'goal', note: 'Guns, then engines', at: F, h: 4200 }, { t: 0.42, ...me([pt(m.start.at), [F[0] + 1500, F[1] - 2600]], 2500), look: { at: [8600, -24000], d: 1.9, yaw: 165 } }, { t: 0.52, side: 'friend', units: { shape: 'fighter', n: 1, name: 'Ember Two', at: [m.start.at.x + 2300, m.start.at.z + 600], to: F, h: 2700 } }, { t: 0.78, side: 'friend', path: [[F[0] - 600, F[1] + 1500], [2500, -7000], O], h: 1500, ring: { at: O, r: 2600, name: 'Home' }, look: { at: [5000, -13500], d: 2.8, yaw: 185 } }],
    ] }; },
  'needles-eye': m => { const inn = [pt(m.start.at), ...via(m.phases[0]), ...via(m.phases[1] ?? {}), ...(m.phases[1]?.to ? [pt(m.phases[1].to)] : [])], last = m.phases.find(p => /get out|leave|south/i.test(`${p.goal} ${p.plan}`) && p.to) ?? m.phases[2], back = [inn[inn.length - 1], ...via(last ?? {}), ...(last?.to ? [pt(last.to)] : [])], yard = inn[inn.length - 1];
    return { centre: [-1500, 1200], span: 21000, lines: [
      [{ t: 0, note: 'Cleftmoor', at: [-1500, 2400], look: { at: O, d: 1.5, yaw: -100, pitch: 34 } }, { t: 0.6, side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: inn[0], to: inn[1], h: 130 }, path: inn, h: 90 }, { t: 0.82, side: 'goal', ring: { at: yard, r: 420, name: 'Behind the falls' }, strike: { from: inn[inn.length - 2], h: 160, at: [yard] }, look: { at: yard, d: 0.85, yaw: -70, pitch: 44 } }],
      [{ t: 0.05, side: 'foe', sites: sitesOf(m, ['radar', 'missile']), name: 'Posts on the rim', look: { at: [-1800, 0], d: 1.2, yaw: -60, pitch: 38 } }, { t: 0.7, side: 'friend', path: back, h: 90, note: 'Way out', at: back[back.length - 1], look: { at: [500, 2200], d: 2.2, yaw: -110, pitch: 38 } }],
    ] }; },
  'long-arms': m => { const B = pt(m.boat);
    return { centre: [0, 6500], span: 27000, lines: [
      [{ t: 0, note: 'The open sea', at: [-3000, 11000], look: { at: [0, 13000], d: 2.2, yaw: 170 } }, { t: 0.3, side: 'foe', units: { shape: 'sub', n: 1, name: 'The Hollowtide', at: B, to: O, h: 0 }, look: { at: B, d: 1.1, yaw: 150, pitch: 24 } }, { t: 0.62, side: 'foe', units: { shape: 'winged', n: 3, name: 'Winged missiles', at: [0, 12000], to: O, h: 500 } }],
      [{ t: 0, side: 'goal', ring: { at: O, r: 900, name: 'Harrow Quay' }, look: { at: [0, 5000], d: 2.6, yaw: 185 } }, { t: 0.18, side: 'foe', path: [B, [0, 900]], h: 420 }, { t: 0.32, ...me([[300, 2200], [900, 6000], [600, 9600], [0, 6800]], 900) }, { t: 0.78, side: 'goal', path: [[0, 6800], [-900, 10500], B], h: 900, strike: { from: [-900, 10500], h: 900, at: [B] }, look: { at: B, d: 1.5, yaw: 160 } }],
    ] }; },
  ironwake: m => { const C = pt(m.cruiser), route = [C, ...m.cruiser.route.map(pt)];
    return { centre: [6500, -14500], span: 41000, lines: [
      [{ t: 0.1, side: 'foe', units: { shape: 'cruiser', n: 1, name: 'The Ironwake', at: C, to: route[1], h: 0 }, look: { at: C, d: 1.2, yaw: 210, pitch: 24 } }, { t: 0.42, note: 'The storm', at: [C[0] + 2500, C[1] - 3500], h: 3600, storm: { at: [C[0] + 1200, C[1] - 1500], r: 8800, up: 0.055 }, look: { at: C, d: 2.2, yaw: 190 } }, { t: 0.76, side: 'goal', ring: { at: O, r: 2600, name: 'Harrow' }, path: [C, route[1], O], h: 0, look: { at: [6500, -10500], d: 2.7, yaw: 170 } }],
      [{ t: 0.05, side: 'foe', dome: { at: C, r: m.cruiser.sees * 0.62, name: 'Her radar' } }, { t: 0.42, ...me([pt(m.start.at), [6500, -25500], [C[0] - 700, C[1] - 900]], 3200), look: { at: [6500, -22000], d: 2.2, yaw: 205 } }, { t: 0.72, side: 'foe', note: 'Radar, turrets or launchers first', at: C, h: 2600, strike: { from: toward(C, [6500, -25500], 0.4), h: 3200, at: [C] }, look: { at: C, d: 1.3, yaw: 190, pitch: 28 } }],
    ] }; },
  'hard-frost': m => { const F = pt(m.phases[1].to), way = [pt(m.start.at), ...via(m.phases[0]), F], S = m.ship ? pt(m.ship) : [way[0][0] - 400, way[0][1] + 300];
    return { centre: [-1800, 1800], span: 19000, lines: [
      [{ t: 0, note: 'Hoarfell', at: [0, -1500], h: 1700, look: { at: O, d: 1.9, yaw: -60 } }, { t: 0.45, side: 'goal', sites: sitesOf(m, ['radar']), name: 'Farwatch', look: { at: F, d: 1.35, yaw: -20, pitch: 32 } }, { t: 0.62, side: 'foe', dome: { at: F, r: 2300, dies: true } }],
      [{ t: 0, side: 'friend', units: { shape: 'cargo', n: 1, name: 'The Morrow', at: S, to: way[0], h: 0 }, look: { at: S, d: 1.5, yaw: -75 } }, { t: 0.38, ...me(way, 190, { note: 'The Long Sound', at: way[Math.floor(way.length / 2)] }), look: { at: [-3200, 3200], d: 1.6, yaw: -45, pitch: 40 } }, { t: 0.74, side: 'goal', ring: { at: F, r: 700 }, strike: { from: [F[0] - 1500, F[1] + 1300], h: 260, at: sitesOf(m, ['radar']).map(s => [s[1], s[2]]) }, look: { at: F, d: 1.1, yaw: -30, pitch: 36 } }],
    ] }; },
  // ---- the second act (the lines and where things are: MISSIONS)
  // Three decks send up a flight at a time, and each of them makes for the one ship; then the two things he can do about it.
  'long-swell': m => { const T = m.battle.tenders.map(pt), W = m.battle.warships.map(pt), mid = T[1], up = q => [[...q, 60], [...toward(q, O, 0.12), 700], [...toward(q, O, 0.4), 1500], [...toward(q, O, 0.8), 1100], [...toward(q, O, 0.97), 500]];
    const fly = (i, k, name = '') => ({ t: 0.3 + k * 0.1, side: 'foe', units: { shape: i % 2 ? 'drone' : 'fighter', n: i % 2 ? 3 : 2, name, at: T[i], to: O, h: 1200, loop: 18, delay: k * 6, reach: 1, stay: 0.88, bang: 1 }, path: up(T[i]), h: 1200 });
    return { centre: [-7000, -1500], span: 30000, lines: [
      [{ t: 0, side: 'friend', units: { shape: 'cargo', n: 1, name: 'The Morrow', at: O, to: [-3000, 120], h: 0, still: 1 }, look: { at: O, d: 0.8, yaw: -20, pitch: 24 } }, { t: 0.45, side: 'foe', units: { shape: 'warship', n: 1, name: 'Their fleet', at: W[0], to: O, h: 0 }, path: [W[0], toward(W[0], O, 0.8)], h: 0, look: { at: [-8000, 400], d: 2.4, yaw: -25 } }, { t: 0.52, side: 'foe', units: { shape: 'warship', n: 1, name: '', at: W[1], to: O, h: 0 }, path: [W[1], toward(W[1], O, 0.8)], h: 0 }],
      [...T.map((q, i) => ({ t: 0.02 + i * 0.06, o: 0, side: 'goal', units: { shape: 'cargo', n: 1, name: i === 1 ? 'Tenders' : '', at: q, to: O, h: 0 }, ...(i ? {} : { look: { at: mid, d: 1.2, yaw: -112, pitch: 25 } }) })), fly(1, 0, 'A flight at a time'), { ...fly(0, 1), look: { at: [-8000, 400], d: 2.1, yaw: -62, pitch: 30 } }, fly(2, 2), { t: 0.78, side: 'friend', ring: { at: O, r: 1500, name: 'All of them make for her' }, look: { at: [-3500, 200], d: 1.8, yaw: -40 } }],
      [{ t: 0.02, side: 'me', units: { shape: 'me', n: 1, name: 'Stay with her', at: [-2600, 0], to: [0, 2600], h: 1500, round: 1 }, path: Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * 6.283) * -2700, Math.sin(i / 20 * 6.283) * 2700]), h: 1500, look: { at: [-1500, 300], d: 1.5, yaw: -20, pitch: 34 } }, { t: 0.2, side: 'friend', units: { shape: 'fighter', n: 2, name: 'Ember Two and Three', at: [900, -2600], to: [-2600, -2900], h: 1900 } },
        { t: 0.4, o: 0, side: 'me', path: [[-2700, 0], [-8000, 1900], [-12800, 1700]], h: 1200, note: 'Or go for the tenders', at: [-8000, 1900], look: { at: [-9500, 800], d: 2.2, yaw: 15, pitch: 34 } }, { t: 0.56, side: 'goal', strike: { from: [-12800, 1700], h: 1200, at: T } }],
    ] }; },
  // One small light in the mist, and an old aircraft that comes down on the water beside it and has to sit there.
  'small-light': m => { const [x, z] = m.rescue.run, back = d => [-x * d, -z * d], K = pt(m.rescue.helis), S = [m.ship.x, m.ship.z];
    return { centre: [-1500, 3200], span: 27000, lines: [
      [{ t: 0, note: 'Gull Rocks', at: [-4300, -2900], h: 700, look: { at: [-2600, -1600], d: 1.6, yaw: -30 } }, { t: 0.2, side: 'goal', beacon: { at: O, r: 1500, name: 'One small light' }, look: { at: O, d: 0.8, yaw: 10, pitch: 24 } }, { t: 0.66, side: 'goal', ring: { at: O, r: 3300, name: 'Somewhere here' }, look: { at: O, d: 1.35, yaw: 26, pitch: 38 } }],
      [{ t: 0.04, until: 'sits', side: 'friend', units: { shape: 'transport', n: 1, name: 'Drover One', at: back(9500), to: O, h: 900, loop: 19, reach: 1, stay: 0.62 }, path: [[...back(9500), 1100], [...back(5200), 700], [...back(2200), 260], [...back(700), 30], [...O, 6]], h: 500, look: { at: back(4000), d: 1.7, yaw: 58, pitch: 27 } }, { t: 0.5, side: 'friend', units: { shape: 'cargo', n: 1, name: 'The Morrow', at: S, to: toward(S, O, 0.3), h: 0 }, look: { at: [0, 5000], d: 2.6, yaw: 10 } }, { t: 0.56, ...me([[-575, 11600], [-300, 5200], [200, 900]], 700) }],
      [{ t: 0.02, tag: 'sits', side: 'friend', units: { shape: 'transport', n: 1, name: 'Drover One, on the water', at: [260, 120], to: [900, 400], h: 0, still: 1 }, ring: { at: O, r: 700 }, look: { at: O, d: 0.85, yaw: -20, pitch: 26 } }, { t: 0.3, ...foe('heli', 2, 'Helicopters', K, toward(K, O, 0.8), 300), look: { at: [-3500, -500], d: 2.2, yaw: -45 } }, { t: 0.45, ...foe('fighter', 2, 'Fighters', [2400, -8200], [500, -2000], 2000) }, { t: 0.6, side: 'me', units: { shape: 'me', n: 1, name: 'Keep them off', at: [2600, 0], to: [0, 2600], h: 1300, round: 1 }, path: Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * 6.283) * 2600, Math.sin(i / 20 * 6.283) * 2600]), h: 1300 }],
    ] }; },
  // One line through the storm, spooling out as the courier flies it, and him behind it as far back as he can bear.
  'following-sea': m => { const way = m.way.map(q => [q[0] - m.goal.town.x, q[1] - m.goal.town.z]), H = way[way.length - 1], thread = way.map((q, i) => [...q, [900, 520, 420, 420, 700, 950, 900, 420, 300][i] ?? 600]);
    return { centre: [3500, 5000], span: 58000, lines: [
      [{ t: 0, note: 'Kiln Head', at: [-17200, 19400], h: 700, look: { at: way[0], d: 1.3, yaw: 8, pitch: 28 } }, { t: 0.08, wave: 'c', side: 'foe', units: { shape: 'fighter', n: 1, name: 'The courier', at: way[0], to: way[1], h: 900, loop: 52, reach: 1, stay: 0.9 }, path: thread, h: 700, draws: 11 }, { t: 0.4, note: 'The storm', at: [7000, -9500], h: 3600, storm: { at: [5500, -4500], r: 14500, up: 0.075 }, look: { at: [2000, 1500], d: 2.7, yaw: -10, pitch: 33 } }],
      [{ t: 0.03, wave: 'c', side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: way[0], to: way[1], h: 900, loop: 52, reach: 1, stay: 0.9, lag: 0.035 }, path: thread.slice(0, 2), h: 700, look: { at: way[1], d: 1, yaw: 28, pitch: 30, on: 'c' } }, { t: 0.3, side: 'foe', ring: { at: way[1], r: 3400, name: 'As far as it can see', on: 'c' } }],
      [{ t: 0.08, side: 'goal', ring: { at: way[3], r: 1300, name: 'The Tines' }, look: { at: way[3], d: 1.2, yaw: -20 } }, { t: 0.3, note: 'Harrow', at: [0, 0], h: 900 }, { t: 0.5, side: 'goal', ring: { at: H, r: 2600, name: 'Where does it go?' }, look: { at: H, d: 1.6, yaw: -60 } }],
    ] }; },
  // Six lamps go to and fro over the water; the blow on the power house puts four of them out.
  'lights-out': m => { const R = m.raid, S = pt(m.ship), P = [-2200, 1920], M = R.mole, L = R.lamps.map(l => ({ at: l.ship != null ? pt(R.warships[l.ship]) : [l.x, l.z], to: Math.atan2(Math.cos(l.h * Math.PI / 180), -Math.sin(l.h * Math.PI / 180)), r: l.ship != null ? 1700 : 2100, dies: l.by === 'power' ? 1 : 0 })), far = [M[0] - R.run[0] * 7000, M[1] - R.run[1] * 7000], near = [M[0] - R.run[0] * 1500, M[1] - R.run[1] * 1500];
    return { centre: [-300, 4600], span: 24000, lines: [
      [{ t: 0, note: 'The harbour', at: [-1600, -200], h: 1300, look: { at: [-1500, 300], d: 1.1, yaw: 62, pitch: 30 } }, ...R.hulls.map((h, i) => ({ t: 0.45 + i * 0.08, o: 1, side: 'goal', units: { shape: 'cargo', n: 1, name: i ? '' : 'Two hulls', at: pt(h), to: [pt(h)[0] + Math.sin(h.heading * Math.PI / 180) * 900, pt(h)[1] - Math.cos(h.heading * Math.PI / 180) * 900], h: 0, still: 1 }, ...(i ? {} : { look: { at: pt(h), d: 0.8, yaw: 50, pitch: 28 } }) }))],
      [{ t: 0.03, o: [0, 3], side: 'foe', lamps: L, name: 'Six lamps', look: { at: [-700, 300], d: 1.15, yaw: 66, pitch: 33 } }, ...R.warships.map((w, i) => ({ t: 0.2 + i * 0.05, side: 'foe', units: { shape: 'warship', n: 1, name: '', at: pt(w), to: [pt(w)[0] + 900, pt(w)[1]], h: 0, still: 1 } })), { t: 0.62, side: 'goal', ring: { at: P, r: 420, name: 'The power house' }, sites: [['fuel', ...P]], strike: { from: [1400, 3400], h: 300, at: [P] } }],
      [{ t: 0.05, side: 'friend', units: { shape: 'transport', n: 1, name: 'Drover One', at: far, to: M, h: 700, loop: 17, reach: 1, stay: 0.7 }, path: [[...far, 800], [...toward(far, M, 0.5), 420], [...near, 120], [...M, 20]], h: 400, look: { at: toward(far, M, 0.6), d: 1.6, yaw: 20, pitch: 28 } }, { t: 0.45, side: 'friend', units: { shape: 'cargo', n: 1, name: 'The Morrow', at: S, to: toward(S, O, 0.2), h: 0 }, look: { at: [1500, 6000], d: 2.4, yaw: 24 } }, { t: 0.52, ...me([S, [2200, 5200], P], 300) }],
    ] }; },
  // Everything that still flies comes in; then somebody speaks to them, and they turn for home one after another.
  evensong: () => { const F = [-34, -15, 13, 32], inn = s => [placed(18500, s), placed(8500, s)], home = (s, i) => { const q = placed(8600 + i * 300, s); return [placed(15500, s), placed(11500, s), q, placed(8900 + i * 300, s + 13), placed(12200, s + 15), placed(18600, s + 10)]; };
    return { centre: placed(7600), span: 32000, lines: [
      [{ t: 0, side: 'goal', ring: { at: O, r: 2600, name: 'Harrow' }, look: { at: O, d: 1.3, yaw: 30 } }, { t: 0.3, ...foe('bomber', 4, 'Bombers first', placed(16500, -2), placed(5200, -2), 2700), look: { at: placed(9000), d: 2.4, yaw: -55 } }, ...F.map((s, i) => ({ t: 0.46 + i * 0.07, until: 'home', ...foe('fighter', 3, i === 2 ? 'All that still flies' : '', ...inn(s), 3300) }))],
      [...F.map((s, i) => ({ t: 0.03 + i * 0.13, o: [1, 4], ...(i ? {} : { tag: 'home', look: { at: placed(11500), d: 2, yaw: -30, pitch: 36 } }), side: 'foe', units: { shape: 'fighter', n: 3, name: i === 1 ? 'Some of them will go home' : '', at: placed(15500, s), to: placed(9000, s), h: 3000, loop: 22, delay: i * 1.7, reach: 1, stay: 0.93, turns: 0.42 }, path: home(s, i), h: 3000 }))],
      [{ t: 0.04, ...me([placed(4400), placed(11500, -6)], 2400), look: { at: placed(7000), d: 2.3, yaw: -70 } }, { t: 0.4, side: 'friend', units: { shape: 'fighter', n: 2, name: 'Ember Two and Three', at: placed(3400, 24), to: placed(10000, 8), h: 2500 } }],
    ] }; },
  // (MISSIONS, round 21)
  'white-water': m => { const T = pt(m.ship.toward), l = Math.hypot(...T), u = [T[0] / l, T[1] / l], w = (run, side = 0) => placed(run, side, u), skim = (t, n, name, run, side, more = {}) => ({ t, ...foe('skimmer', n, name, w(run, side), w(run * 0.45, side), 30, more) });
    return { centre: w(9500), span: 36000, lines: [
      [{ t: 0, side: 'friend', units: { shape: 'cargo', n: 1, name: 'The Morrow', at: O, to: w(3000), h: 0 }, look: { at: O, d: 1.3, yaw: -20 } }, skim(0.35, 1, 'The first', 15500, 0, { look: { at: w(9000), d: 1.7, yaw: -35 } })],
      [skim(0.02, 1, 'Then two', 17000, -38), skim(0.1, 1, '', 21500, 40, { look: { at: w(9500), d: 2.7, yaw: 10 } }), { t: 0.6, note: 'Five metres over the sea', at: w(9000, -30), h: 900 }],
      [{ t: 0.03, ...me([w(900), w(6500), w(10500, -20)], 260, { note: 'Low, and head on', at: w(6500) }), look: { at: w(6500), d: 1.4, yaw: -60, pitch: 26 } }],
    ] }; },
};

// What each objective in the list is about, in its order: the names of the cues above, several with a bar between them (line.cue by number for one that has no name). The eye goes there when the objective is
// chosen (src/briefing-table.js). A cue may say it itself instead: `o`, the number of its objective, or several.
const AIMS = {
  'last-light': ['Scout drones', 'First pair|Second pair', 'Their leader'], 'harrow-watch': ['First wave|Escorts', 'Second wave', 'Last wave|An ace'], 'wasp-season': ['The swarm', 'The swarm', 'Their ace'], 'salt-road': ['First convoy|Flak and missiles', 'Second convoy'], 'midnight-hold': ['Harrow base|From every side'],
  'cold-morning': ['Radar: first', 'Guns|Missile sites|Fuel dump'], 'long-shadows': ['First ace|Second|Third', 'Their leader'], 'slow-freight': ['1.0|1.1|1.3', 'Gunship, low', 'Transports'], 'low-tide': ['Ember One|Radars', 'Fuel in the cove', 'Way out'],
  nightwharf: ['The storm|The Nightwharf', 'Guns, then engines', 'Guns, then engines', 'The storm', 'The Nightwharf', 'Home'], 'needles-eye': ['Ember One', 'Behind the falls', 'Way out'], 'long-arms': ['Winged missiles|Harrow Quay', 'The Hollowtide', 'Harrow Quay'],
  ironwake: ['The storm|The Ironwake', 'Her radar', 'The Ironwake', 'Harrow'], 'hard-frost': ['Ember One', 'Farwatch', 'Hoarfell', 'The Morrow'],
  'white-water': ['The first', '1.0|1.1', 'Low, and head on', 'The Morrow'],
  'long-swell': ['Tenders', 'A flight at a time', 'The Morrow'], 'small-light': ['One small light|Somewhere here', 'Drover One, on the water|Helicopters|Fighters', 'Drover One', 'The Morrow'], 'following-sea': ['The courier|As far as it can see', 'The Tines', 'Harrow', 'Where does it go?', 'Where does it go?', 'Harrow'],
  'lights-out': ['The power house|Six lamps', 'Two hulls', 'Drover One', 'Six lamps', 'The Morrow'], evensong: ['Bombers first', 'Some of them will go home', 'Bombers first', 'Ember One', 'Harrow'],
};
export const shownOf = m => m.phases.filter(p => p.plan !== false);      // (the objectives the page lists: missions.js)
function aimsOf(m, lines, own) {
  const names = own ?? AIMS[m.id] ?? [], every = lines.flat(), called = c => [c.units?.name, c.ring?.name, c.dome?.name, c.sites && c.name, c.note];
  return shownOf(m).map((_, i) => { const W = (names[i] ?? '').split('|').filter(Boolean); return every.filter(c => [c.o].flat().includes(i) || W.some(w => (/^\d+\.\d+$/.test(w) ? lines[+w.split('.')[0]]?.[+w.split('.')[1]] === c : called(c).includes(w)))); });
}

// ---- a mission with no page of its own above: the daily sortie and the rivals. Its plan is drawn up from its own data.
const KIND = { fighter: ['fighter', 'Fighters'], ace: ['ace', 'An ace'], drone: ['drone', 'Drones'], heavy: ['bomber', 'Bombers'], gunship: ['gunship', 'Gunship'], skimmer: ['skimmer', 'Skimmer'], jammer: ['transport', 'Jammer'], heli: ['heli', 'Helicopters'], transport: ['transport', 'Transports'] };
const SITE = { radar: 'Radar', gun: 'Guns', missile: 'Missile sites', fuel: 'Fuel' };
// where they come from: at so far from the goal (`run`), or by so many degrees from the way he is flying himself
function comes(m, g) { const from = m.start?.out ?? 12000; if (g.run) return placed(g.run, g.side ?? 0); const a = (g.bearing ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), d = g.distance ?? 7000, x = -U[0], z = -U[1], o = out(from); return [o[0] + (x * c - z * s) * d, o[1] + (x * s + z * c) * d]; }
function day(m) {
  const shown = shownOf(m), groups = m.phases.flatMap(p => (p.groups ?? []).map(g => ({ ...g, o: Math.max(0, shown.indexOf(p)) }))), start = m.start?.out ?? 12000, first = [], told = new Set(), pts = [O, out(start)]; let i = 0;
  const say = w => { if (told.has(w)) return ''; told.add(w); return w; }, put = (c, ...p) => { first.push({ t: Math.min(0.9, 0.28 + 0.62 * i++ / Math.max(3, groups.length + 1)), ...c }); pts.push(...p); };
  for (const g of groups) {
    if (g.sites) { for (const k of Object.keys(SITE)) { const l = g.sites.filter(s => s.kind === k); if (l.length) put({ o: g.o, side: k === 'radar' ? 'goal' : 'foe', sites: l.map(s => [k, s.x, s.z]), name: say(SITE[k]) }); } continue; }
    const ships = Array.isArray(g.ships) ? g.ships.length : g.ships, n = Math.min(6, g.n ?? 1);
    if (ships) { const a = placed(g.run ?? 9000, g.side ?? 0), b = placed(3000, g.side ?? 0); put(foe('cargo', Math.max(1, Math.min(4, ships - 1)), say('Convoy'), a, b, 0, { lead: 'warship', o: g.o }), a, b); continue; }
    const [shape, name] = KIND[g.kind ?? 'fighter'] ?? KIND.fighter, a = comes(m, g), to = g.run ? placed(3000, g.side ?? 0) : toward(a, toward(out(start), O, 0.45), 0.7); put(foe(shape, n, say(name), a, to, shape === 'heli' ? 300 : shape === 'skimmer' ? 0 : shape === 'ace' ? 3400 : 2700, { o: g.o }), a, to);
  }
  const x = pts.map(p => p[0]), z = pts.map(p => p[1]), mid = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2], span = Math.max(15000, 2.3 * Math.max(...pts.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))));
  first.unshift({ t: 0, side: 'goal', ring: { at: O, r: Math.min(2600, m.goal?.reach ?? 2600), name: m.place }, look: { at: O, d: 1.4, yaw: -20 } }); if (first[1]) first[1].look = { at: mid, d: 1.8, yaw: -58 };
  return { centre: mid, span, lines: [first, [{ t: 0.05, ...me([out(start), out(Math.max(2500, start * 0.35))], 2600), look: { at: mid, d: 2.2, yaw: -40 } }]] };
}
function duel(m) {      // two of them, round one another over the place
  const R = 2500, C = [-300, 900], round = (k, r) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24 + k) * Math.PI * 2; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; }), his = round(0, R), own = [[-1500, 6600], [-500, 4300], [900, 2500]];      // (he flies at him: his own circle with its curtain stood there like a tank of glass, larger than the rival. Round 41)
  return { centre: O, span: 14000, lines: [
    [{ t: 0, note: m.place, at: [0, -400], look: { at: O, d: 1.5, yaw: -30, pitch: 28 } }, { t: 0.2, o: 0, side: 'foe', units: { shape: 'jet', jet: m.rival.aircraft, n: 1, name: m.name, at: his[0], to: his[6], h: 2500, round: 1 }, path: his, h: 2500, look: { at: C, d: 1.2, yaw: 30, pitch: 24 } }],
    [{ t: 0.1, side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: own[0], to: own[2], h: 2100 }, path: own, h: 2100, look: { at: C, d: 1.45, yaw: 60, pitch: 32 } }],
  ] };
}

// The plan for a mission, worked out: { centre: [x, z] in the world, span, goal: [x, z] or null, lines: [[cue, ...], ...] } with every place in
// the world's metres; null for a mission that has none (its briefing is then the plain sheet).
// What is read out for it, line by line, is `linesOf`: a daily sortie's one line, and then the rule of the day.
export function planOf(mission, goal = null) {
  // (a mission may bring its own, `plan`: a page of cues, or a function of the mission that gives one, with `aims` in it if its objectives are to be looked at: the acts after the first do)
  const own = mission?.plan, make = typeof own === 'function' ? own : own?.lines ? () => own : PLANS[mission?.id] ?? (mission?.rival ? duel : mission?.daily || mission?.phases?.length ? day : null); if (!make) return null;
  const p = make(mission), at = p.world ?? (goal ? [goal.x, goal.z] : null); if (!at) return null;
  const w = q => [at[0] + q[0], at[1] + q[1]], moved = c => ({ ...c, ...(c.at && { at: w(c.at) }), ...(c.path && { path: c.path.map(q => [...w(q), ...q.slice(2)]) }), ...(c.units && { units: { ...c.units, at: w(c.units.at), to: w(c.units.to) } }),
    ...(c.ring && { ring: { ...c.ring, at: w(c.ring.at) } }), ...(c.dome && { dome: { ...c.dome, at: w(c.dome.at) } }), ...(c.sites && { sites: c.sites.map(s => [s[0], at[0] + s[1], at[1] + s[2]]) }), ...(c.storm && { storm: { ...c.storm, at: w(c.storm.at) } }), ...(c.beacon && { beacon: { ...c.beacon, at: w(c.beacon.at) } }), ...(c.lamps && { lamps: c.lamps.map(l => ({ ...l, at: w(l.at) })) }), ...(c.strike && { strike: { ...c.strike, from: w(c.strike.from), at: c.strike.at.map(w) } }), ...(c.look && { look: { ...c.look, at: w(c.look.at) } }) });
  const lines = p.lines.map(l => l.map(moved).sort((a, b) => a.t - b.t)); return { centre: w(p.centre ?? O), span: p.span, goal: goal ? at : null, lines, aims: aimsOf(mission, lines, p.aims) };
}
export const linesOf = m => (m.daily ? [...m.brief, m.expect].filter(Boolean) : m.brief);
