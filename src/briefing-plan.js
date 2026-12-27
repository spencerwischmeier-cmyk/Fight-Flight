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
// and any cue may move the eye: look: { at, d: how far off (1 close, 3 all of it), yaw, pitch } in degrees.
const U = [-0.727, 0.686];                     // from a goal toward the pilot, where a mission says how far `out` he starts (missions.js)
const out = d => [U[0] * d, U[1] * d];
// A place by its distance from the goal and degrees round from the pilot's way in: a group's `run` and `side`.
export const placed = (run, side = 0, u = U) => { const a = side * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [(u[0] * c - u[1] * s) * run, (u[0] * s + u[1] * c) * run]; };
const toward = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], O = [0, 0];
const foe = (shape, n, name, at, to, h = 2600, more = {}) => ({ side: 'foe', units: { shape, n, name, at, to, h, lead: more.lead, with: more.with }, path: [at, to], h, ...more });
const me = (path, h = 2400, more = {}) => ({ side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: path[0], to: path[1], h }, path, h, ...more });
const via = p => (p.via ?? []).map(q => [q.x, q.z]), pt = q => [q.x, q.z];
const sitesOf = (m, kinds) => m.phases.flatMap(p => (p.groups ?? []).flatMap(g => g.sites ?? [])).filter(s => kinds.includes(s.kind)).map(s => [s.kind, s.x, s.z]);

export const PLANS = {
  'last-light': () => ({ world: [25600, 32600], span: 26000, lines: [
    [{ t: 0, note: 'Sable Reach', at: [0, 1500], look: { at: O, d: 3, yaw: -20 } }, { t: 0.45, side: 'foe', path: [[2500, -11500], [500, -3000]], h: 2600, note: 'Raiders', at: [2500, -11500] }],
    [{ t: 0, ...foe('drone', 2, 'Scout drones', [900, -1200], [0, 3500]), look: { at: [0, 1500], d: 1.9, yaw: 8 } }, { t: 0.28, ...foe('fighter', 2, 'First pair', [-4800, -3400], [-700, 2800]) }, { t: 0.36, ...foe('fighter', 2, 'Second pair', [5600, -2600], [900, 2900]) },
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
    [{ t: 0, note: 'Sable Reach', at: [0, 2500], look: { at: O, d: 3, yaw: 20 } }, { t: 0.2, side: 'foe', ring: { at: [600, -8600], r: 2300, name: 'Thorn flight' }, look: { at: [600, -7200], d: 1.7, yaw: 0 } }],
    [{ t: 0.02, ...foe('ace', 1, 'First ace', [-3600, -5800], [-700, 1800], 3000), look: { at: [0, -2200], d: 2.2, yaw: -20 } }, { t: 0.17, ...foe('ace', 1, 'Second', [600, -6600], [100, 1000], 3000) }, { t: 0.3, ...foe('ace', 1, 'Third', [4600, -6000], [900, 1800], 3000) }, { t: 0.5, ...foe('ace', 1, 'Their leader', [600, -11200], [300, -7000], 3600, { with: 2 }), look: { at: [300, -3500], d: 2.6, yaw: 30 } }, { t: 0.8, ...me([[0, 9800], [0, 4200]], 3000) }],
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
      [{ t: 0, note: 'The storm', at: [7000, -20500], h: 3600, storm: { at: [7000, -20000], r: 8200 }, look: { at: [7000, -19700], d: 2.4, yaw: 170 } }, { t: 0.42, side: 'foe', units: { shape: 'fort', n: 1, name: 'The Nightwharf', at: F, to: loop[0], h: 2250 }, path: [F, ...loop], h: 2250, look: { at: F, d: 1.2, yaw: 200, pitch: 24 } }],
      [{ t: 0.03, ...me([pt(m.start.at), [F[0] + 1500, F[1] - 2600]], 2500), look: { at: [8600, -24000], d: 1.9, yaw: 165 } }, { t: 0.2, side: 'goal', note: 'Guns, then engines', at: F, h: 4200 }, { t: 0.5, side: 'friend', units: { shape: 'fighter', n: 1, name: 'Ember Two', at: [m.start.at.x + 2300, m.start.at.z + 600], to: F, h: 2700 } }, { t: 0.78, side: 'friend', path: [[F[0] - 600, F[1] + 1500], [2500, -7000], O], h: 1500, ring: { at: O, r: 2600, name: 'Home' }, look: { at: [5000, -13500], d: 2.8, yaw: 185 } }],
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
  // ---- the second act (MISSIONS wrote these pages)
  'long-swell': m => { const T = m.battle.tenders.map(pt), W = m.battle.warships.map(pt), mid = T[1], fly = (i, t, k, name = '') => ({ t, ...foe(i % 2 ? 'drone' : 'fighter', 3, name, toward(T[i], O, k), toward(T[i], O, k + 0.24), 1400) });
    return { centre: [-7000, -4300], span: 34000, lines: [
      [{ t: 0, side: 'friend', units: { shape: 'cargo', n: 1, name: 'The Morrow', at: O, to: [-3000, 120], h: 0 }, look: { at: O, d: 1.3, yaw: -20 } }, { t: 0.2, note: 'Gull Rocks', at: [-2800, -13900], h: 700 }, { t: 0.5, side: 'foe', units: { shape: 'warship', n: 2, name: 'Their fleet', at: W[0], to: O, h: 0 }, path: [mid, toward(mid, O, 0.7)], h: 0, look: { at: [-8000, 400], d: 2.7, yaw: -25 } }],
      [...T.map((q, i) => ({ t: 0.02 + i * 0.06, side: 'goal', units: { shape: 'cargo', n: 1, name: i === 1 ? 'Tenders' : '', at: q, to: O, h: 0 }, ...(i ? {} : { look: { at: mid, d: 1.5, yaw: -100, pitch: 28 } }) })), fly(1, 0.34, 0.1, 'A flight at a time'), fly(0, 0.46, 0.32), fly(2, 0.56, 0.52), { t: 0.76, side: 'friend', ring: { at: O, r: 1500, name: 'All of them make for her' }, look: { at: [-2500, 200], d: 1.8, yaw: -40 } }],
      [{ t: 0.03, ...me([[-900, 40], [-5200, 300]], 1500), look: { at: [-3500, 300], d: 1.7, yaw: -20 } }, { t: 0.2, side: 'friend', units: { shape: 'fighter', n: 2, name: 'Ember Two and Three', at: [500, -2200], to: [-1500, -2400], h: 1800 } }, { t: 0.42, side: 'me', path: [[-5200, 300], [-11500, 2600], T[2]], h: 1200, look: { at: [-8000, 800], d: 2.7, yaw: 15 } }],
    ] }; },
  'small-light': m => { const [x, z] = m.rescue.run, back = d => [-x * d, -z * d], K = pt(m.rescue.helis);
    return { centre: [-1500, 3200], span: 27000, lines: [
      [{ t: 0, note: 'Gull Rocks', at: [-4300, -2900], h: 700, look: { at: [-2600, -1600], d: 1.6, yaw: -30 } }, { t: 0.32, side: 'goal', ring: { at: O, r: 3300, name: 'Somewhere here' }, look: { at: O, d: 1.25, yaw: 20, pitch: 36 } }],
      [{ t: 0.1, side: 'friend', units: { shape: 'transport', n: 1, name: 'Drover One', at: back(9500), to: O, h: 900 }, path: [back(9500), back(2600), O], h: 500, look: { at: back(4000), d: 2, yaw: 60 } }, { t: 0.52, ...me([[-575, 11600], [-300, 5200], O], 700), look: { at: [0, 5000], d: 2.6, yaw: 10 } }],
      [{ t: 0.05, side: 'friend', ring: { at: O, r: 700, name: 'A minute on the water' }, look: { at: O, d: 1.1, yaw: -20, pitch: 30 } }, { t: 0.3, ...foe('gunship', 2, 'Helicopters', K, toward(K, O, 0.7), 400), look: { at: [-3500, -500], d: 2.4, yaw: -45 } }, { t: 0.5, ...foe('fighter', 2, 'Fighters', [2400, -8200], [700, -2400], 2000) }, { t: 0.7, side: 'me', dome: { at: O, r: 3600 } }],
    ] }; },
  'following-sea': m => { const way = m.way.map(q => [q[0] - m.goal.town.x, q[1] - m.goal.town.z]), H = way[way.length - 1];
    return { centre: [3500, 5000], span: 58000, lines: [
      [{ t: 0, note: 'Kiln Head', at: [-17200, 19400], h: 700, look: { at: way[0], d: 1.6, yaw: 10 } }, { t: 0.1, side: 'foe', units: { shape: 'fighter', n: 1, name: 'The courier', at: way[0], to: way[1], h: 900 } }, { t: 0.45, side: 'foe', path: way.slice(0, 5), h: 700, look: { at: way[3], d: 2.6, yaw: 20 } }, { t: 0.7, side: 'foe', path: way.slice(4), h: 900, look: { at: [6000, 2000], d: 3, yaw: -20 } }],
      [{ t: 0.1, ...me([[way[0][0] - 600, way[0][1] + 5200], way[0]], 900), look: { at: way[0], d: 1.5, yaw: 25 } }, { t: 0.35, side: 'foe', ring: { at: way[1], r: 3400, name: 'As far as it can see' }, look: { at: way[1], d: 1.3, yaw: 40, pitch: 34 } }],
      [{ t: 0.1, side: 'goal', ring: { at: way[3], r: 1300, name: 'The Tines' }, look: { at: way[3], d: 1.2, yaw: -30 } }, { t: 0.45, side: 'goal', ring: { at: H, r: 2600, name: 'Where does it go?' }, look: { at: H, d: 1.6, yaw: -60 } }],
    ] }; },
  'lights-out': m => { const R = m.raid, S = pt(m.ship), P = [-2200, 1920], M = R.mole, L = R.lamps.map(l => (l.ship != null ? pt(R.warships[l.ship]) : [l.x, l.z]));
    return { centre: [-300, 4600], span: 24000, lines: [
      [{ t: 0, note: 'The harbour', at: [-1600, -200], h: 1300, look: { at: [-1500, 300], d: 1.1, yaw: -60, pitch: 34 } }, { t: 0.45, side: 'goal', units: { shape: 'cargo', n: 1, name: 'Two hulls', at: pt(R.hulls[0]), to: O, h: 0 } }, { t: 0.55, side: 'goal', units: { shape: 'cargo', n: 1, name: '', at: pt(R.hulls[1]), to: O, h: 0 } }],
      [...L.map((q, i) => ({ t: 0.04 + i * 0.05, side: 'foe', dome: { at: q, r: 1150, name: i === 4 ? 'Six lamps' : '' }, ...(i ? {} : { look: { at: [-1000, 300], d: 1.25, yaw: -35, pitch: 40 } }) })), { t: 0.66, side: 'goal', ring: { at: P, r: 420, name: 'The power house' }, look: { at: P, d: 0.9, yaw: -50, pitch: 34 } }],
      [{ t: 0.05, side: 'friend', units: { shape: 'transport', n: 1, name: 'Drover One', at: [M[0] - R.run[0] * 7000, M[1] - R.run[1] * 7000], to: M, h: 700 }, path: [[M[0] - R.run[0] * 7000, M[1] - R.run[1] * 7000], M], h: 400, look: { at: [-500, 5000], d: 1.9, yaw: -30 } }, { t: 0.5, ...me([S, [2200, 5200], P], 300), look: { at: [1500, 6000], d: 2.4, yaw: -20 } }],
    ] }; },
  evensong: () => ({ centre: placed(7600), span: 32000, lines: [
    [{ t: 0, side: 'goal', ring: { at: O, r: 2600, name: 'Harrow' }, look: { at: O, d: 1.3, yaw: 30 } }, { t: 0.35, ...foe('bomber', 4, 'Bombers first', placed(16500, -8), placed(5200, -6), 2700), look: { at: placed(9000), d: 2.6, yaw: -55 } }, ...[-28, -14, 18, 32].map((s, i) => ({ t: 0.5 + i * 0.07, ...foe('fighter', 3, i ? '' : 'All that still flies', placed(18500, s), placed(8500, s), 3300) }))],
    [...[-30, -10, 14, 34].map((s, i) => ({ t: 0.25 + i * 0.14, side: 'friend', path: [placed(9500, s), placed(13500, s + 6), placed(18000, s + 12)], h: 2600, ...(i ? {} : { note: 'Some of them will go home', at: placed(15000, 2), look: { at: placed(12000), d: 2.2, yaw: -30 } }) }))],
    [{ t: 0.04, ...me([placed(4400), placed(11500, -6)], 2400), look: { at: placed(7000), d: 2.3, yaw: -70 } }, { t: 0.4, side: 'friend', units: { shape: 'fighter', n: 2, name: 'Ember Two and Three', at: placed(3400, 24), to: placed(10000, 8), h: 2500 } }],
  ] }),
};

// What each objective in the list is about, in its order: the names of the cues above, several with a bar between them (line.cue by number for one that has no name). The eye goes there when the objective is
// chosen (src/briefing-table.js). A cue may say it itself instead: `o`, the number of its objective, or several.
const AIMS = {
  'last-light': ['Scout drones', 'First pair|Second pair', 'Their leader'], 'harrow-watch': ['First wave|Escorts', 'Second wave', 'Last wave|An ace'], 'wasp-season': ['The swarm', 'The swarm', 'Their ace'], 'salt-road': ['First convoy|Flak and missiles', 'Second convoy'], 'midnight-hold': ['Harrow base|From every side'],
  'cold-morning': ['Radar: first', 'Guns|Missile sites|Fuel dump'], 'long-shadows': ['First ace|Second|Third', 'Their leader'], 'slow-freight': ['1.0|1.1|1.3', 'Gunship, low', 'Transports'], 'low-tide': ['Ember One|Radars', 'Fuel in the cove', 'Way out'],
  nightwharf: ['The storm|The Nightwharf', 'Guns, then engines', 'Guns, then engines', 'The storm', 'The Nightwharf', 'Home'], 'needles-eye': ['Ember One', 'Behind the falls', 'Way out'], 'long-arms': ['Winged missiles|Harrow Quay', 'The Hollowtide', 'Harrow Quay'],
  ironwake: ['The storm|The Ironwake', 'Her radar', 'The Ironwake', 'Harrow'], 'hard-frost': ['Ember One', 'Farwatch', 'Hoarfell', 'The Morrow'],
};
export const shownOf = m => m.phases.filter(p => p.plan !== false);      // (the objectives the page lists: missions.js)
function aimsOf(m, lines) {
  const names = AIMS[m.id] ?? [], every = lines.flat(), called = c => [c.units?.name, c.ring?.name, c.dome?.name, c.sites && c.name, c.note];
  return shownOf(m).map((_, i) => { const W = (names[i] ?? '').split('|').filter(Boolean); return every.filter(c => [c.o].flat().includes(i) || W.some(w => (/^\d+\.\d+$/.test(w) ? lines[+w.split('.')[0]]?.[+w.split('.')[1]] === c : called(c).includes(w)))); });
}

// ---- a mission with no page of its own above: the daily sortie and the rivals. Its plan is drawn up from its own data.
const KIND = { fighter: ['fighter', 'Fighters'], ace: ['ace', 'An ace'], drone: ['drone', 'Drones'], heavy: ['bomber', 'Bombers'], gunship: ['gunship', 'Gunship'], jammer: ['transport', 'Jammer'], heli: ['heli', 'Helicopters'], transport: ['transport', 'Transports'] };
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
    const [shape, name] = KIND[g.kind ?? 'fighter'] ?? KIND.fighter, a = comes(m, g), to = g.run ? placed(3000, g.side ?? 0) : toward(a, toward(out(start), O, 0.45), 0.7); put(foe(shape, n, say(name), a, to, shape === 'heli' ? 300 : shape === 'ace' ? 3400 : 2700, { o: g.o }), a, to);
  }
  const x = pts.map(p => p[0]), z = pts.map(p => p[1]), mid = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2], span = Math.max(15000, 2.3 * Math.max(...pts.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))));
  first.unshift({ t: 0, side: 'goal', ring: { at: O, r: Math.min(2600, m.goal?.reach ?? 2600), name: m.place }, look: { at: O, d: 1.4, yaw: -20 } }); if (first[1]) first[1].look = { at: mid, d: 1.8, yaw: -58 };
  return { centre: mid, span, lines: [first, [{ t: 0.05, ...me([out(start), out(Math.max(2500, start * 0.35))], 2600), look: { at: mid, d: 2.2, yaw: -40 } }]] };
}
function duel(m) {      // two of them, round one another over the place
  const R = 2500, C = [-300, 900], round = (k, r) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24 + k) * Math.PI * 2; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; }), his = round(0, R), own = round(0.5, R * 0.86);
  return { centre: O, span: 14000, lines: [
    [{ t: 0, note: m.place, at: [0, -400], look: { at: O, d: 1.5, yaw: -30, pitch: 28 } }, { t: 0.4, o: 0, side: 'foe', units: { shape: 'jet', jet: m.rival.aircraft, n: 1, name: m.name, at: his[0], to: his[6], h: 2500, round: 1 }, path: his, h: 2500, look: { at: C, d: 1.2, yaw: 30, pitch: 24 } }],
    [{ t: 0.1, side: 'me', units: { shape: 'me', n: 1, name: 'Ember One', at: own[0], to: own[6], h: 2100, round: 1 }, path: own, h: 2100, look: { at: C, d: 1.45, yaw: 60, pitch: 32 } }],
  ] };
}

// The plan for a mission, worked out: { centre: [x, z] in the world, span, goal: [x, z] or null, lines: [[cue, ...], ...] } with every place in
// the world's metres; null for a mission that has none (its briefing is then the plain sheet).
// What is read out for it, line by line, is `linesOf`: a daily sortie's one line, and then the rule of the day.
export function planOf(mission, goal = null) {
  const make = PLANS[mission?.id] ?? (mission?.rival ? duel : mission?.daily ? day : null); if (!make) return null;
  const p = make(mission), at = p.world ?? (goal ? [goal.x, goal.z] : null); if (!at) return null;
  const w = q => [at[0] + q[0], at[1] + q[1]], moved = c => ({ ...c, ...(c.at && { at: w(c.at) }), ...(c.path && { path: c.path.map(w) }), ...(c.units && { units: { ...c.units, at: w(c.units.at), to: w(c.units.to) } }),
    ...(c.ring && { ring: { ...c.ring, at: w(c.ring.at) } }), ...(c.dome && { dome: { ...c.dome, at: w(c.dome.at) } }), ...(c.sites && { sites: c.sites.map(s => [s[0], at[0] + s[1], at[1] + s[2]]) }), ...(c.storm && { storm: { ...c.storm, at: w(c.storm.at) } }), ...(c.strike && { strike: { ...c.strike, from: w(c.strike.from), at: c.strike.at.map(w) } }), ...(c.look && { look: { ...c.look, at: w(c.look.at) } }) });
  const lines = p.lines.map(l => l.map(moved).sort((a, b) => a.t - b.t)); return { centre: w(p.centre ?? O), span: p.span, goal: goal ? at : null, lines, aims: aimsOf(mission, lines) };
}
export const linesOf = m => (m.daily ? [...m.brief, m.expect].filter(Boolean) : m.brief);
