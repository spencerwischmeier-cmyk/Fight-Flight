// Where WORKS' things stand in the Charterlands (act 8), on LAND's plan (charter-plan.js): Overtime's halls one by one, chimneys, gates; Carry; the viaduct's arches; mills, barns, the Mast, both fields. Plain numbers, metres from the country's middle
// (x east, z south); no page: it runs in Node. `works()` lays what is hit of it into SIGNET's one list (charter-solid.js), by itself, before the first question. The hall one flies through: charter-line-solid.js.
import { LEVEL as LEVELS, OVERTIME, CARRY, RAILS, VIADUCT, SLOT, HOPS, MAST, PARADE, ROAD_BRIDGE, VILLAGES, inVillage, landmark, onRail, rail, dice, BASE, ROADS, railD, roadD, shore } from './charter-plan.js';
import { stands, first } from './charter-solid.js';
import { height } from './charter-shape.js';
export { OVERTIME, CARRY, RAILS, VIADUCT, SLOT, HOPS, MAST, PARADE, ROAD_BRIDGE, onRail, rail, dice, BASE };
export const LEVEL = LEVELS.overtime;          // Overtime's ground, dead flat
export const ground = (x, z) => height(x, z);
/** u along a thing's own way, v to its right hand, in the country's metres */
export const spotAt = (o, u, v, out = []) => { const c = Math.cos(o.a ?? 0), s = Math.sin(o.a ?? 0); out[0] = o.x + u * c - v * s; out[1] = o.z + u * s + v * c; return out; };
const some = kind => OVERTIME.blocks.filter(b => b.kind === kind);

// ---- Overtime. A block of LAND's is a row of halls under saw-toothed roofs: `bays` of them side by side, each with its teeth, its gable and its clock
export const HALLS = some('saw').map((b, n) => { const r = dice(400 + n * 17), bays = Math.max(1, Math.round(b.w * 2 / 190)); return { ...b, n: n + 1, seed: r(), teeth: Math.max(5, Math.round(b.d * 2 / 15)), bays, tall: r() < 0.22 }; });
export const CHIMNEYS = some('stack').map((b, i) => ({ x: b.x, z: b.z, high: b.high, r0: b.r + 0.8, r1: b.r * 0.56, great: b.high > 170, i })), COOLERS = some('cooler'), HOLDERS = some('holder').map((b, i) => ({ ...b, full: [0.86, 0.5, 0.72][i % 3] })), HEAPS = some('slag'), TANKS = some('tank'), POWER = some('power')[0];
export const WALL = { ...OVERTIME.wall, thick: 1.4, gap: 76 };          // (open for 152 m where the strip runs through it)
// the four gates (72): a gatehouse, two iron doors with a lock on them, and which way the people run (dx, dz)
export const GATES = OVERTIME.gates.map(g => { const e = Math.abs(g.x - WALL.x0) < 5 ? [-1, 0] : Math.abs(g.x - WALL.x1) < 5 ? [1, 0] : Math.abs(g.z - WALL.z0) < 5 ? [0, -1] : [0, 1]; return { ...g, dx: e[0], dz: e[1], wide: 26, name: { '-10': 'West Gate', 10: 'East Gate', '0-1': 'North Gate', '01': 'South Gate' }[`${e[0]}${e[1]}`] }; });
export const LINE_OUT = { x: -3600, z: -7600, long: 1800, deep: 156, eaves: 78, high: 96 };
export const CONVEYORS = [{ from: [-3520, 40, -9190], to: [-3340, 24, -8640] }, { from: [-4080, 34, -9330], to: [-4180, 24, -8640] }, { from: [-4640, 44, -9120], to: [-4560, 26, -8640] }, { from: [-1180, 34, -8240], to: [-880, 30, -8140] }, { from: [-2065, 22, -8135], to: [-2065, 22, -8225] }, { from: [-3590, 20, -7015], to: [-3590, 20, -7100] }];
export const CRANES2 = [{ x: -3990, z: -9330, a: 0.35, high: 74, reach: 70 }, { x: -3300, z: -9120, a: 2.5, high: 82, reach: 78 }, { x: -4400, z: -9260, a: -0.7, high: 66, reach: 62 }];          // (over the heaps and the yards where steel lies)

// ---- Carry: forty tracks five metres apart, its hump, the roundhouse, water towers, lights on tall masts, rows of waggons
export const YARD = { ...CARRY.yard, gap: 5.6 }, HOUSE2 = { ...CARRY.roundhouse, r0: 32 }, WATER2 = CARRY.towers, COAL2 = { x: 1420, z: -7230 };
export const MASTS2 = [1300, 1950, 2600, 3250, 3850].flatMap(x => [[x, -6935], [x + 320, -6665]]).map(([x, z]) => ({ x, z, high: 42 }));

// ---- the Long Division: its arches from the one bank to the other
export const ARCH2 = (() => { const m = rail('main'), a = { d: 1e9 }, b = { d: 1e9 }; m.line.forEach((p, i) => { const d0 = Math.hypot(p[0] - VIADUCT.from[0], p[1] - VIADUCT.from[1]), d1 = Math.hypot(p[0] - VIADUCT.to[0], p[1] - VIADUCT.to[1]); if (d0 < a.d) { a.d = d0; a.s = m.at[i]; } if (d1 < b.d) { b.d = d1; b.s = m.at[i]; } }); const n = Math.round((b.s - a.s) / 43); return { from: a.s, to: b.s, n, span: (b.s - a.s) / n, pier: 9, half: 6.4, m }; })();

/** what stands over the Payroll Line on its 25 straight kilometres besides LAND's bridges (HOPS): signals, and footbridges people wave from. s: metres along the line; top: metres over the rails */
export const GANTRIES = [[8950, 'signals'], [11250, 'foot'], [14550, 'signals'], [17450, 'foot'], [21300, 'signals'], [23700, 'foot'], [25500, 'signals']].map(([s, kind]) => ({ s, kind, top: kind === 'foot' ? 20 : 24.6 }));

// ---- the country round it
export const MILLS = [...VILLAGES.map(v => { const [x, z] = inVillage(v, v.mill); return { x, z, a: v.a + 0.8 }; }), { x: 1900, z: 7200, a: -0.8 }, { x: -4700, z: 9300, a: 0.9 }, { x: 2350, z: 3700, a: 0.3 }];
export const BARNS = [[-8420, 5300], [-5200, 4850], [-4400, 2100], [-1900, 4300], [700, 5900], [1300, 9200], [-2500, 9100], [-5900, 8000], [2900, 2600], [-900, 1700], [-1100, 6200], [3300, 8900], [-7900, 1200], [7600, 9700], [6900, 12600]].map(([x, z], i) => ({ x, z, a: (i * 0.7) % 3.1, w: 22 + (i * 5) % 9, d: 11 + i % 3, i })).filter(b => railD(b.x, b.z) > 40 && roadD(b.x, b.z) > 18 && shore(b.x, b.z) < -30);
/** Halfpenny Field, ours: a straight of country road, 3,000 m, and what stands beside it. Barley's barn, his tractor, the biscuit tin on the bench */
export const HALFPENNY = { x: BASE.x, z: BASE.z, barn: landmark("Barley's barn"), old: landmark("Barley's old barn"), tents: [[-10560, 7672], [-10510, 7672], [-10460, 7672], [-10600, 7712], [-10550, 7712]], trucks: [[-10370, 7655, 0.1], [-10340, 7657, 0.0], [-10300, 7654, -0.1], [-10410, 7700, 1.5], [-9720, 7770, 0.4]], tower: { x: -10220, z: 7668 } };
/** Parade Field, theirs: hangars in a row on its south-west side, a tower, twelve of theirs parked before them */
export const FIELD8 = { ...PARADE, hangars: [-560, -400, -240, -80, 80, 240], hangarAt: 330, tower: [420, 260], row: Array.from({ length: 14 }, (_, i) => [-590 + i * 62, 205]) };

// ---- what is hit
let done = false;
export function works() {
  if (done) return; done = true; const Y = LEVEL, L = [], put = (x, z, w, d, h, more = {}) => L.push({ x, z, y: Y - 3, h: h + 3, w, d, ...more });
  for (const h of HALLS) put(h.x, h.z, h.w * 2, h.d * 2, h.high + 5); for (const c of CHIMNEYS) L.push({ x: c.x, z: c.z, y: Y - 3, h: c.high + 3, r: c.r0 * 0.86 }); for (const c of COOLERS) { L.push({ x: c.x, z: c.z, y: Y - 3, h: 44, r: 47 }, { x: c.x, z: c.z, y: Y + 40, h: c.high - 40, r: 35 }); }
  for (const h of HOLDERS) L.push({ x: h.x, z: h.z, y: Y - 3, h: h.high * h.full + 6, r: h.r }); for (const h of HEAPS) { L.push({ x: h.x, z: h.z, y: Y - 3, h: h.high * 0.42 + 3, r: h.r * 0.62 }, { x: h.x, z: h.z, y: Y - 3, h: h.high * 0.86 + 3, r: h.r * 0.26 }); } for (const t of TANKS) L.push({ x: t.x, z: t.z, y: Y - 3, h: t.high + 3, r: t.r });
  put(POWER.x, POWER.z, POWER.w * 2, POWER.d * 2, POWER.high); for (const c of CONVEYORS) { const [p, q] = [c.from, c.to], x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2; L.push({ x, z, y: Y + Math.min(p[1], q[1]), h: Math.abs(p[1] - q[1]) + 7, w: Math.hypot(q[0] - p[0], q[2] - p[2]), d: 7, a: Math.atan2(q[2] - p[2], q[0] - p[0]) }); }
  for (const c of CRANES2) L.push({ x: c.x, z: c.z, y: Y - 3, h: c.high + 6, r: 5 }); { const w = WALL, W = w.x1 - w.x0, D = w.z1 - w.z0; for (const g of GATES) L.push({ x: g.x, z: g.z, y: Y - 3, h: 24, w: g.dx ? 12 : 44, d: g.dx ? 44 : 12 }); void W; void D; }
  // the Line from outside: two walls, a roof, and the strip over each end (inside it the air is free: charter-line-solid.js holds him there)
  const o = LINE_OUT; for (const e of [-1, 1]) L.push({ x: o.x, z: o.z + e * (o.deep / 2 - 1.5), y: Y - 3, h: o.high + 3, w: o.long, d: 3 }); L.push({ x: o.x, z: o.z, y: Y + 84, h: o.high - 84, w: o.long, d: o.deep });
  stands('overtime', L);
  const C = [], y = LEVELS.carry; C.push({ x: HOUSE2.x, z: HOUSE2.z, y: y - 2, h: 15, r: HOUSE2.r * 0.96 }, { x: COAL2.x, z: COAL2.z, y: y - 2, h: 34, w: 16, d: 14 }); for (const [x, z] of WATER2) C.push({ x, z, y: y - 2, h: 30, r: 6 }); for (const m of MASTS2) C.push({ x: m.x, z: m.z, y: y - 2, h: m.high + 3, r: 1.6 }); stands('carry', C);
  // the viaduct: piers, and the deck over them with the arches' crowns as its underside
  { const V = [], A = ARCH2, p = {}; for (let i = 0; i <= A.n; i++) { onRail(A.m, A.from + i * A.span, p); const g = Math.min(ground(p.x, p.z), LEVELS.water + 2) - 6, a = Math.atan2(p.dz, p.dx); V.push({ x: p.x, z: p.z, y: g, h: p.y - g, w: A.pier, d: A.half * 2 + 2, a }); if (i < A.n) { onRail(A.m, A.from + (i + 0.5) * A.span, p); V.push({ x: p.x, z: p.z, y: p.y - 5.5, h: 7.2, w: A.span + 1, d: A.half * 2, a: Math.atan2(p.dz, p.dx) }); } } stands('the long division', V); }
  { const V = [], p = {}; for (const h of HOPS) if (h.kind === 'bridge') { onRail(rail('payroll'), h.s, p); V.push({ x: h.x, z: h.z, y: p.y + 12.4, h: 4.2, w: 46, d: 9, a: h.a }); for (const e of [-1, 1]) { const [x, z] = spotAt(h, e * 13, 0); V.push({ x, z, y: p.y - 7, h: 22, w: 3, d: 8, a: h.a }); } } for (const g of GANTRIES) { onRail(rail('payroll'), g.s, p); const a = Math.atan2(p.dz, p.dx) + Math.PI / 2; V.push({ x: p.x, z: p.z, y: p.y + 16, h: g.top - 16, w: 50, d: 4, a }); for (const e of [-1, 1]) { const [x, z] = spotAt({ x: p.x, z: p.z, a }, e * 23, 0); V.push({ x, z, y: p.y - 8, h: 26, w: 5, d: 5, a }); } } const R = ROAD_BRIDGE; V.push({ x: R.x, z: R.z, y: R.y - 3, h: 4.4, w: R.long, d: R.wide + 1, a: R.a }); for (let i = -2; i <= 2; i++) { const [x, z] = spotAt(R, i * 62, 0); V.push({ x, z, y: 0, h: R.y, w: 7, d: R.wide + 2, a: R.a }); } stands('bridges over the lines', V); }
  { const M = []; for (const m of MILLS) M.push({ x: m.x, z: m.z, y: ground(m.x, m.z) - 2, h: 19, r: 4.6 }); for (const b of [...BARNS, { ...HALFPENNY.barn, w: 30, d: 14 }, { ...HALFPENNY.old, w: 28, d: 13 }]) M.push({ x: b.x, z: b.z, y: ground(b.x, b.z) - 2, h: 12, w: b.w, d: b.d, a: b.a }); const g = ground(MAST.x, MAST.z); M.push({ x: MAST.x, z: MAST.z, y: g - 5, h: MAST.high + 5, r: 5 }); stands('mills and barns', M); }
  { const F = [], P = FIELD8, g = LEVELS.parade; for (const u of P.hangars) { const [x, z] = spotAt(P, u, P.hangarAt); F.push({ x, z, y: g - 2, h: 22, w: 120, d: 74, a: P.a }); } const [x, z] = spotAt(P, ...P.tower); F.push({ x, z, y: g - 2, h: 34, r: 7 }); stands('parade field', F); }
}
first(works);
