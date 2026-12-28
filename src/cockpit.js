// The view from the pilot's seat: the well the pilot sits in, an instrument panel with three working
// screens, the glare shield over it, head-up display glass, the seat, and the canopy's frame.
// An original layout, built from simple shapes. It only shows in the cockpit view.
import * as THREE from 'three';
import { topY, canopyAt, canopyPoint, WELL, wellHalf, CANOPY_Z, EYE } from './jet-shape.js';
import { game } from './game.js';
import { cockpitFor } from './aircraft/index.js';
import { renewed } from './textures.js';
import { seatLook, seatSurface, behindGlass, glassPlate, makeHood, placeScreens } from './cockpit-look.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Flat-sided shapes. Each corner carries its own shade: lower corners are darker, to fake the gloom of a deep tub.
class Tris {
  constructor() { this.p = []; this.c = []; this.u = []; }
  quad(a, b, c, d, shade = 1, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const s = typeof shade === 'number' ? [shade, shade, shade, shade] : shade, v = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...v[i]); this.c.push(s[i], s[i], s[i]); this.u.push(...uv[i]); }
  }
  box(x0, x1, y0, y1, z0, z1, top = 1, bottom = top) {
    const A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y1, z0], D = [x0, y1, z0], E = [x0, y0, z1], F = [x1, y0, z1], G = [x1, y1, z1], H = [x0, y1, z1];
    const s = [bottom, bottom, top, top];
    this.quad(B, A, D, C, s); this.quad(E, F, G, H, s); this.quad(A, E, H, D, s); this.quad(F, B, C, G, s);
    this.quad(D, H, G, C, top); this.quad(A, B, F, E, bottom);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals();
    return g;
  }
}

// A smooth sheet through rows of points.
function sheet(rows, shade = 1) {
  const R = rows.length, C = rows[0].length, pos = [], col = [], idx = [];
  for (const row of rows) for (const p of row) { pos.push(p[0], p[1], p[2]); const k = typeof shade === 'function' ? shade(p) : shade; col.push(k, k, k); }
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const a = r * C + c, b = a + C; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(R * C * 2).fill(0), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The glare shield: a low hood over the panel, highest in the middle, running forward to the windscreen.
export const HOOP_Z = -4.4;
const COWL = 0.598;                       // height of the hood's edge above the panel
const hoodY = (x, z) => {
  const base = topY(z, x) + 0.014, top = COWL - 0.24 * Math.pow(smooth(0.25, 0.46, Math.abs(x)), 1.6);
  return base + Math.max(0, top - base) * smooth(-6.45, -6.02, z);
};

// where things sit on the panel: [x0, x1, y0, y1]
const LEFT = [-0.335, -0.155, 0.33, 0.51], MID = [-0.085, 0.085, 0.355, 0.545], RIGHT = [0.155, 0.335, 0.33, 0.51];
// (round 5: a wide plate, 50 cm by 34, a little under a metre from the eye: 29 degrees across, a quarter of a
// phone's width, so the figures on it can be 14 px high. Its side bars stop half way up and the top is bare glass.)
const HUD = { x: 0.25, y0: 0.715, y1: 1.05, z0: -6.1, z1: -6.01 };

// The head-up glass's four corners (bottom left, bottom right, top right, top left) in the aircraft's own
// coordinates: the flat display (src/hud.js) draws the flight display on this plate when seen from the seat.
export const PANE = [[-HUD.x, HUD.y0, HUD.z0], [HUD.x, HUD.y0, HUD.z0], [HUD.x, HUD.y1, HUD.z1], [-HUD.x, HUD.y1, HUD.z1]].map(c => new THREE.Vector3(...c));

function buildShapes() {
  const { z0, z1, floor } = WELL, N = 8;
  const zs = Array.from({ length: N + 1 }, (_, i) => lerp(z0, z1, i / N));
  const liner = new Tris(), frame = new Tris();
  const deep = y => 0.3 + 0.62 * smooth(floor, 0.42, y);          // darker toward the floor

  // side walls of the well, and its floor
  for (let i = 0; i < N; i++) {
    const za = zs[i], zb = zs[i + 1], xa = wellHalf(za) + 0.012, xb = wellHalf(zb) + 0.012;
    const ya = topY(za, xa) + 0.018, yb = topY(zb, xb) + 0.018, ym = 0.2;
    for (const s of [1, -1]) {
      liner.quad([s * xa, ya, za], [s * xa, ym, za], [s * xb, ym, zb], [s * xb, yb, zb], [deep(ya), deep(ym), deep(ym), deep(yb)]);
      liner.quad([s * xa, ym, za], [s * xa, floor, za], [s * xb, floor, zb], [s * xb, ym, zb], [deep(ym), deep(floor), deep(floor), deep(ym)]);
    }
    liner.quad([-xa, floor, za], [xa, floor, za], [xb, floor, zb], [-xb, floor, zb], deep(floor));
  }
  // the wall behind the seat, and the instrument panel at the front, each rising to meet what is above it
  const across = (z, topAt, into) => {
    const hw = wellHalf(z) + 0.012, M = 12;
    for (let i = 0; i < M; i++) {
      const xa = lerp(-hw, hw, i / M), xb = lerp(-hw, hw, (i + 1) / M), ya = topAt(xa), yb = topAt(xb);
      into.quad([xa, floor, z], [xb, floor, z], [xb, yb, z], [xa, ya, z], [deep(floor), deep(floor), deep(yb) * 0.9, deep(ya) * 0.9]);
    }
  };
  across(z1, x => topY(z1, x) + 0.018, liner);
  across(z0, x => hoodY(x, z0) - 0.012, liner);

  // side consoles, seat, stick and throttle
  liner.box(-0.47, -0.27, floor, 0.2, -5.93, -4.62, 0.62, 0.3);
  liner.box(0.27, 0.47, floor, 0.2, -5.93, -4.62, 0.62, 0.3);
  const seat = new Tris();
  seat.box(-0.2, 0.2, floor, -0.13, -5.3, -4.5, 0.6, 0.4);                   // seat pan
  seat.box(-0.2, 0.2, -0.13, 0.56, -4.55, -4.44, 0.9, 0.5);                  // seat back
  seat.box(-0.085, 0.085, 0.62, 0.9, -4.6, -4.48, 1, 0.9);                   // head rest
  seat.box(-0.16, 0.16, 0.5, 0.63, -4.58, -4.46, 0.9, 0.8);                  // its shoulders
  for (const s of [1, -1]) seat.box(s * 0.125 - 0.012, s * 0.125 + 0.012, 0.6, 0.97, -4.5, -4.47, 1, 0.9);       // posts either side of it
  frame.box(-0.016, 0.016, floor, 0.25, -5.6, -5.57, 0.7, 0.3);              // stick
  frame.box(-0.03, 0.03, 0.24, 0.37, -5.62, -5.55, 0.9, 0.8);
  frame.box(-0.37, -0.31, 0.2, 0.3, -5.56, -5.47, 0.9, 0.7);                 // throttle
  // rows of switches along the consoles: just raised blocks that catch the light
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) frame.box(s * 0.33 - 0.045, s * 0.33 + 0.045, 0.2, 0.212, -5.86 + i * 0.2, -5.74 + i * 0.2, 0.75);

  // dark surrounds for the three screens, a row of round gauges, and the roll of the hood over the panel
  const zp = z0 + 0.004;
  for (const [x0, x1, y0, y1] of [LEFT, MID, RIGHT]) frame.quad([x0 - 0.014, y0 - 0.014, zp], [x1 + 0.014, y0 - 0.014, zp], [x1 + 0.014, y1 + 0.014, zp], [x0 - 0.014, y1 + 0.014, zp], 0.55);
  for (const x of [-0.3, -0.21, 0.21, 0.3]) frame.quad([x - 0.034, 0.215, zp], [x + 0.034, 0.215, zp], [x + 0.034, 0.283, zp], [x - 0.034, 0.283, zp], 0.6);
  const hood = [];
  { // the hood itself, from the windscreen back to its edge above the panel, then rolled over toward the pilot
    const rows = [], R = 9, C = 14;
    for (let r = 0; r <= R; r++) {
      const z = lerp(CANOPY_Z[0] + 0.03, z0, r / R), w = canopyAt(z).w - 0.008, row = [];
      for (let c = 0; c <= C; c++) { const x = lerp(-w, w, c / C); row.push([x, hoodY(x, z), z]); }
      rows.push(row);
    }
    const w = canopyAt(z0).w - 0.008, roll = [];
    for (let c = 0; c <= C; c++) { const x = lerp(-w, w, c / C); roll.push([x, hoodY(x, z0) - 0.014, z0 + 0.034]); }
    rows.push(roll);
    hood.push(sheet(rows, p => 0.55 + 0.45 * smooth(z0 - 0.5, z0, p[2])));
  }
  { // the deck behind the seat, and the two sills beside the pilot
    const rows = [], R = 10, C = 8;
    for (let r = 0; r <= R; r++) {
      const z = lerp(z1, CANOPY_Z[1] - 0.1, r / R), w = Math.max(0.02, canopyAt(z).w - 0.008), row = [];
      for (let c = 0; c <= C; c++) { const x = lerp(-w, w, c / C); row.push([x, topY(z, x) + 0.014, z]); }
      rows.push(row);
    }
    hood.push(sheet(rows, 0.7));
    for (const s of [1, -1]) {
      const sill = [];
      for (const z of zs) { const a = wellHalf(z) - 0.014, b = canopyAt(z).w - 0.008; sill.push([[s * a, topY(z, a) + 0.016, z], [s * b, topY(z, b) + 0.016, z]]); }
      hood.push(sheet(sill, 0.8));
    }
  }
  { // the canopy's one hoop, behind the pilot's head (it matches the band painted on the outside)
    const rows = [];
    for (const z of [HOOP_Z - 0.03, HOOP_Z + 0.03]) {
      const c = canopyAt(z), row = [];
      for (let i = 0; i <= 18; i++) { const p = canopyPoint(z, Math.PI * i / 18); row.push([p[0] * 0.972, c.base + (p[1] - c.base) * 0.972, z]); }
      rows.push(row);
    }
    hood.push(sheet(rows, 0.9));
  }
  // the head-up display: two slim side bars holding a tilted pane of glass
  const { x: hx, y0: hy0, y1: hy1, z0: hz0, z1: hz1 } = HUD;
  const edge = new Tris();
  for (const s of [1, -1]) {
    const x = s * (hx + 0.007), yb = hoodY(x, hz0) - 0.01, hym = hy0 + (hy1 - hy0) * 0.42, hzm = hz0 + (hz1 - hz0) * 0.42;      // (the bars hold the lower part of the glass only)
    frame.quad([x, yb, hz0 - 0.05], [x, yb, hz0 + 0.03], [x, hym, hzm + 0.012], [x, hym, hzm - 0.012], 0.8);                       // side plate, wide at the foot
    frame.quad([s * hx, yb, hz0 + 0.03], [s * (hx + 0.014), yb, hz0 + 0.03], [s * (hx + 0.014), hym, hzm + 0.012], [s * hx, hym, hzm + 0.012], 0.9);
    edge.quad([s * (hx - 0.004), hy0, hz0 + 0.001], [s * hx, hy0, hz0 + 0.001], [s * hx, hy1, hz1 + 0.001], [s * (hx - 0.004), hy1, hz1 + 0.001]);   // the glass's cut edges catch the light
  }
  edge.quad([-hx, hy1 - 0.004, hz1 + 0.001], [hx, hy1 - 0.004, hz1 + 0.001], [hx, hy1, hz1 + 0.001], [-hx, hy1, hz1 + 0.001]);
  const glass = new Tris();
  glass.quad([-hx, hy0, hz0], [hx, hy0, hz0], [hx, hy1, hz1], [-hx, hy1, hz1]);
  // small lamps: a few on the panel under the screens, a few along each console
  const lamps = { green: new Tris(), amber: new Tris() };
  const lamp = (t, x, y, z, w, h, flat) => (flat ? t.quad([x - w, y, z - h], [x + w, y, z - h], [x + w, y, z + h], [x - w, y, z + h]) : t.quad([x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z]));
  for (let i = 0; i < 7; i++) lamp(i % 3 === 1 ? lamps.amber : lamps.green, -0.105 + i * 0.035, 0.305, zp + 0.003, 0.009, 0.006, false);
  for (const x of [-0.3, -0.21, 0.21, 0.3]) lamp(lamps.green, x, 0.249, zp + 0.003, 0.022, 0.0025, false);
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) lamp((i + (s > 0 ? 1 : 0)) % 4 === 0 ? lamps.amber : lamps.green, s * 0.33, 0.2135, -5.8 + i * 0.2, 0.016, 0.004, true);
  const screen = ([x0, x1, y0, y1]) => { const t = new Tris(); t.quad([x0, y0, zp + 0.003], [x1, y0, zp + 0.003], [x1, y1, zp + 0.003], [x0, y1, zp + 0.003]); return t.build(); };
  return { liner: liner.build(), frame: frame.build(), seat: seat.build(), hood, glass: glass.build(), edge: edge.build(), lamps: [lamps.green.build(), lamps.amber.build()], screens: [screen(LEFT), screen(MID), screen(RIGHT)] };
}

// ---------------------------------------------------------------- the three screens
const INK = '#7dffb2', DIM = 'rgba(125,255,178,0.4)', AMBER = '#ffc46a', RED = '#ff6a55', BACK = '#040807', BLUE = '#7fc4ff';
// (`n`: the picture's size. Everything is drawn as if it were 128 across; the two screens with writing on them, which
// are drawn a few times a second only, are kept twice as fine, or a phone shows the figures as a blur)
function makeScreen(n = 128) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
  return { g: c.getContext('2d'), tex: t };
}
const frameOf = g => { const k = (g.canvas?.width || 128) / 128; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = BACK; g.fillRect(0, 0, 128, 128); g.strokeStyle = DIM; g.lineWidth = 1; g.strokeRect(3.5, 3.5, 121, 121); };

// middle screen: the horizon is worked out on the chip itself (seatHorizon in src/cockpit-look.js), so nothing is drawn or sent as it moves; all it
// needs painted are the figures of its ladder, once: 30, 60 and 90 side by side
function horizonFigures() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#fff'; g.font = '700 24px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  ['30', '60', '90'].forEach((t, i) => g.fillText(t, 16 + i * 32, 17));
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
  return { g, tex: t };
}

// left screen: who is where, nose at the top
const _ghost = { x: 0, z: 0 };          // foes: end foes
function drawScope(g, flight, combat) {
  frameOf(g);
  const cx = 64, cy = 70, R = 50, range = game.hud?.radar?.range ?? 9000;      // (as far as the flat display's radar reaches just now)
  g.strokeStyle = DIM; g.lineWidth = 1;
  for (const r of [R, R * 0.5]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.stroke();
  g.fillStyle = INK; g.font = '700 9px monospace'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('RDR 5', 8, 7);
  g.textAlign = 'right'; g.fillText(`${Math.round(range / 1000)} KM`, 120, 112); g.textAlign = 'left';
  const deg = (Math.round(-flight.heading / DEG) % 360 + 360) % 360; g.fillText(String(deg).padStart(3, '0') + '°', 8, 112);      // the heading, and where north is on the rim
  g.save(); g.translate(cx, cy); g.rotate(flight.heading); g.beginPath(); g.moveTo(0, -R - 5); g.lineTo(3, -R + 1); g.lineTo(-3, -R + 1); g.closePath(); g.fill(); g.restore();
  g.beginPath(); g.moveTo(cx, cy - 5); g.lineTo(cx + 4, cy + 4); g.lineTo(cx - 4, cy + 4); g.closePath(); g.fill();
  const fx = -Math.sin(flight.heading), fz = -Math.cos(flight.heading);
  const blip = (pos, col, size, ring) => {
    const dx = pos.x - flight.pos.x, dz = pos.z - flight.pos.z;
    let x = (dx * -fz + dz * fx) / range, y = -(dx * fx + dz * fz) / range;
    const l = Math.hypot(x, y); if (l > 0.96) { x *= 0.96 / l; y *= 0.96 / l; }
    g.fillStyle = col; g.fillRect(cx + x * R - size, cy + y * R - size, size * 2, size * 2);
    if (ring) { g.strokeStyle = col; g.strokeRect(cx + x * R - size - 3, cy + y * R - size - 3, size * 2 + 6, size * 2 + 6); }
  };
  // foes: with a jammer up, those it hides come and go and are never where they were, and its own bearing is a wedge of
  // noise out to the rim; and of a great ship's many parts only the chosen one and one more are shown
  const J = combat.jammer;
  if (J) {
    const dx = J.pos.x - flight.pos.x, dz = J.pos.z - flight.pos.z, a = Math.atan2(-(dx * fx + dz * fz), dx * -fz + dz * fx);
    g.strokeStyle = DIM;
    for (let i = 0; i < 9; i++) { const b = a + (Math.random() - 0.5) * 0.85, r0 = R * (0.12 + 0.4 * Math.random()), r1 = r0 + R * 0.45 * Math.random(); g.beginPath(); g.moveTo(cx + Math.cos(b) * r0, cy + Math.sin(b) * r0); g.lineTo(cx + Math.cos(b) * r1, cy + Math.sin(b) * r1); g.stroke(); }
    g.fillStyle = INK;
    for (let i = 0; i < 34; i++) { const wide = i < 22 ? 0.85 : 6.28, b = a + (Math.random() - 0.5) * wide, r = R * Math.sqrt(Math.random()), s = Math.random() < 0.2 ? 2 : 1; g.fillRect(cx + Math.cos(b) * r, cy + Math.sin(b) * r, s, s); }
    g.fillStyle = AMBER; g.textAlign = 'right'; g.fillText('JAM', 120, 7);
  }
  for (const e of combat.enemies) {
    if (!e.alive || (e.fort && e !== combat.target && e !== e.own?.mark)) continue;
    if (J && e.jammed && e !== combat.target) { if (Math.random() < 0.3) { _ghost.x = e.pos.x + (Math.random() - 0.5) * 2600; _ghost.z = e.pos.z + (Math.random() - 0.5) * 2600; blip(_ghost, INK, 1.5, false); } continue; }
    blip(e.pos, e === combat.target ? AMBER : INK, 2, e === combat.target);
  }
  // end foes
  // friends: a hollow blue square, never a filled blip
  const F = combat.friends;
  if (F) for (let i = 0; i < F.length; i++) if (F[i].alive) {
    const dx = F[i].pos.x - flight.pos.x, dz = F[i].pos.z - flight.pos.z;
    let x = (dx * -fz + dz * fx) / range, y = -(dx * fx + dz * fz) / range;
    const l = Math.hypot(x, y); if (l > 0.96) { x *= 0.96 / l; y *= 0.96 / l; }
    g.strokeStyle = BLUE; g.lineWidth = 1.5; g.strokeRect(cx + x * R - 3, cy + y * R - 3, 6, 6); g.lineWidth = 1;
  }
  for (const m of combat.missiles) if (m.alive && m.target && m.target.isPlayer) blip(m.pos, RED, 1.5, false);
}

// right screen: the jet's own numbers
function drawStatus(g, flight, combat, wide = 1) {
  frameOf(g);
  const P = combat.player, rows = [
    ['SPD', String(Math.round(flight.speed * 1.944)), INK], ['ALT', String(Math.round(flight.pos.y * 3.281 / 10) * 10), INK],
    ['MSL', String(P.ammo), INK], ['SPC', String(combat.specialAmmo ?? 0), INK], ['FLR', String(P.flares), INK], ['DMG', P.damage + '%', P.damage >= 60 ? RED : P.damage > 0 ? AMBER : INK],
  ];
  g.font = '700 12.5px monospace'; g.textBaseline = 'middle';
  if (wide > 1.5) {      // (on a low wide screen: two columns, in letters as large again, drawn as wide as the glass is, or they are squashed flat)
    const col = 64 * wide; g.save(); g.scale(1 / wide, 1); g.font = '700 25px monospace';
    rows.forEach(([name, value, ink], i) => { const x = i < 3 ? 0 : col, y = 24 + (i % 3) * 32; g.fillStyle = (combat.weapon === 'special' ? 3 : 2) === i ? INK : DIM; g.textAlign = 'left'; g.fillText(name, x + 10, y); g.fillStyle = ink; g.textAlign = 'right'; g.fillText(value, x + col - 10, y); });
    g.restore();
  } else {
  const armed = combat.weapon === 'special' ? 3 : 2;      // (a box round the weapon the button fires: the missile, or the special one)
  rows.forEach(([name, value, col], i) => {
    const y = 17 + i * 15.4;
    if (i === armed) { g.strokeStyle = INK; g.strokeRect(7.5, y - 7.5, 113, 14); }
    g.fillStyle = i === armed ? INK : DIM; g.textAlign = 'left'; g.fillText(name, 10, y);
    g.fillStyle = col; g.textAlign = 'right'; g.fillText(value, 118, y);
  });
  }
  // the engine, as a bar along the bottom
  g.strokeStyle = DIM; g.strokeRect(10.5, 108.5, 107, 8);
  g.fillStyle = flight.stalled ? RED : flight.boost > 0.5 ? AMBER : INK;
  g.fillRect(12, 110, 104 * Math.max(0.03, powerOf(flight) / 120), 5); g.fillStyle = INK; g.fillRect(12 + 104 * 100 / 120, 106.5, 1, 12);      // (how hard the engine is working; the mark is full power without the burner)
}

// ---------------------------------------------------------------- a cockpit of the aircraft's own (round 6)
// Round gauges for an aircraft of an earlier age. A face is painted once for each kind and shared by every cockpit;
// the needle is a sliver of geometry turned about the dial's middle, so a moving needle redraws nothing and sends
// nothing to the chip. (The attitude dial is the middle screen's horizon, cut round.)
const clamp01 = x => Math.min(1, Math.max(0, x));
const SWEEP = 300 * DEG;                    // a needle's travel: from seven o'clock round to five
export const DIALS = {
  speed: { label: 'KT x100', div: 100, lo: 0, hi: 800, marks: 8, read: f => f.speed * 1.944 },
  height: { label: 'ALT', turns: 1000, marks: 10, read: f => f.pos.y * 3.281 },          // long needle: once round every 1,000 ft; short: every 10,000
  g: { label: 'G', div: 1, lo: -2, hi: 10, marks: 6, read: f => f.g ?? 1 },
  power: { label: '% x10', div: 10, lo: 0, hi: 120, marks: 6, read: f => powerOf(f) },
  compass: { card: true, read: f => -(f.heading ?? 0) },                              // the card turns under a fixed line at the top
  attitude: { live: true },
};
// engine power in per cent: about 70 cruising, 100 and more with the afterburner in, less with the air brake out
export const powerOf = f => Math.min(120, Math.max(0, 70 + 45 * (f.spool ?? f.boost ?? 0) - 35 * (f.brake ?? 0)));
// How far round a dial's needle stands, in radians clockwise from straight up, for what the aircraft is doing.
// (For the height dial this is the long needle; `short` true gives the short one.)
export function needleAngle(kind, flight, short = false) {
  const D = DIALS[kind]; if (!D || !D.read) return 0;
  const v = D.read(flight);
  if (D.card) return v;
  if (D.turns) return ((v / (short ? D.turns * 10 : D.turns)) % 1) * Math.PI * 2;
  return -SWEEP / 2 + SWEEP * clamp01((v - D.lo) / (D.hi - D.lo));
}
const faces = new Map();
function dialFace(kind) {
  if (faces.has(kind)) return faces.get(kind);
  const D = DIALS[kind], c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), R = 60;
  g.fillStyle = '#0b0d0e'; g.fillRect(0, 0, 128, 128);
  g.translate(64, 64);
  g.fillStyle = '#15181a'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.strokeStyle = '#3b4146'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
  g.strokeStyle = g.fillStyle = '#e9e4d2'; g.font = '700 15px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const mark = (a, long, text) => {       // a: radians clockwise from the top
    const s = Math.sin(a), k = -Math.cos(a);
    g.lineWidth = long ? 3 : 1.5; g.beginPath(); g.moveTo(s * (long ? 44 : 49), k * (long ? 44 : 49)); g.lineTo(s * 55, k * 55); g.stroke();
    if (text !== undefined) g.fillText(text, s * 33, k * 33);
  };
  if (D.card) {
    for (let d = 0; d < 360; d += 30) mark(d * DEG, d % 90 === 0, d % 90 === 0 ? 'NESW'[d / 90] : d % 60 === 0 ? String(d / 10) : undefined);
  } else if (D.turns) {
    for (let i = 0; i < 50; i++) mark(i / 50 * Math.PI * 2, i % 5 === 0, i % 5 === 0 ? String(i / 5) : undefined);
  } else {
    const n = D.marks * 2;
    for (let i = 0; i <= n; i++) { const v = D.lo + (D.hi - D.lo) * i / n; mark(-SWEEP / 2 + SWEEP * i / n, i % 2 === 0, i % 2 === 0 ? String(Math.round(v / D.div)) : undefined); }
    if (kind === 'power') { g.strokeStyle = '#ff6a55'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 58, -Math.PI / 2 + SWEEP * (100 / 120 - 0.5), -Math.PI / 2 + SWEEP / 2); g.stroke(); }
  }
  if (D.label) { g.fillStyle = '#9aa39b'; g.font = '700 11px monospace'; g.fillText(D.label, 0, 44); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
  faces.set(kind, t);
  return t;
}
// which way is up on a dial's face, and which way is right, as the pilot reads it (the face looks along `normal`)
const _up = new THREE.Vector3(), _right = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4();
function faceTurn(normal, out) {
  _n.set(normal[0], normal[1], normal[2]).normalize();
  _up.set(0, 1, 0); if (Math.abs(_n.y) > 0.92) _up.set(0, 0, -1);        // a dial lying flat on a console: its top is toward the nose
  _up.addScaledVector(_n, -_up.dot(_n)).normalize();
  _right.crossVectors(_up, _n);
  return out.setFromRotationMatrix(_m.makeBasis(_right, _up, _n));
}

// A made-up cockpit, for the checks and for a look in a browser while no aircraft brings its own: a tub of a few
// boxes round the eye, one screen, four dials, no head-up glass (so the gunsight ring is drawn), a stick and a throttle.
export function madeUpSeat(eye = EYE) {
  const t = new Tris(), [ex, ey, ez] = [eye.x, eye.y, eye.z];
  t.box(ex - 0.5, ex + 0.5, ey - 0.98, ey - 0.92, ez - 1.05, ez + 0.6, 0.3);            // floor
  t.box(ex - 0.5, ex - 0.44, ey - 0.95, ey - 0.3, ez - 1.05, ez + 0.6, 0.55, 0.3);      // left wall
  t.box(ex + 0.44, ex + 0.5, ey - 0.95, ey - 0.3, ez - 1.05, ez + 0.6, 0.55, 0.3);      // right wall
  t.box(ex - 0.46, ex + 0.46, ey - 0.95, ey - 0.27, ez - 0.98, ez - 0.9, 0.5, 0.3);     // panel (its top is 16 degrees below the eye's level)
  t.box(ex - 0.2, ex + 0.2, ey - 0.95, ey - 0.75, ez - 0.2, ez + 0.45, 0.45);           // seat pan
  t.box(ex - 0.2, ex + 0.2, ey - 0.95, ey - 0.1, ez + 0.3, ez + 0.42, 0.5, 0.35);       // seat back
  const tub = t.build();
  // (the Tris shades are greys in `color`: give a switch or two a colour of its own)
  const c = tub.attributes.color; for (let i = 0; i < 6; i++) c.setXYZ(c.count - 1 - i, 0.5, 0.42, 0.3);
  const z = ez - 0.898, n = [0, 0, 1];
  return {
    tub,
    screens: { radar: [[ex - 0.4, ey - 0.62, z], [ex - 0.2, ey - 0.62, z], [ex - 0.2, ey - 0.42, z], [ex - 0.4, ey - 0.42, z]] },
    dials: [
      { kind: 'speed', centre: [ex - 0.1, ey - 0.38, z], radius: 0.055, normal: n },
      { kind: 'attitude', centre: [ex + 0.03, ey - 0.38, z], radius: 0.055, normal: n },
      { kind: 'height', centre: [ex + 0.16, ey - 0.38, z], radius: 0.055, normal: n },
      { kind: 'power', centre: [ex + 0.29, ey - 0.38, z], radius: 0.055, normal: n },
    ],
    glass: null,
    stick: { base: [ex, ey - 0.93, ez - 0.5], top: [ex, ey - 0.55, ez - 0.48] },
    throttle: { base: [ex - 0.4, ey - 0.6, ez - 0.4], top: [ex - 0.4, ey - 0.48, ez - 0.42] },
  };
}

// a needle: a sliver from a little behind the middle out toward the rim, in a dial one unit across (the short one for thousands of feet)
const sliver = (w, back, out) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, -back, 0, w, -back, 0, 0, out, 0], 3)); return g; };
const NEEDLE = sliver(0.05, 0.16, 0.84), NEEDLE_SHORT = sliver(0.075, 0.1, 0.5);
export const FLOOD_DAY = 0.55, FLOOD_DARK = 1.5;      // the instrument lighting's strength under a bright sky and under a dim one
const REST = { speed: 0, pos: { y: 0 }, g: 1, heading: 0, spool: 0, brake: 0, stickX: 0, stickY: 0 };

// A lever's grip, from the data (round 8): [half its width, its height] in metres. An aircraft may give `grip` (half
// the width) with its stick or throttle; with none the lever's own length decides, so a short side stick has a
// small grip and a long heavy stick a thick one (a hand is a hand: never under 2.4 cm across, never over 5.6).
export function gripSize(kind, len, given) {
  const half = Number.isFinite(given) && given > 0 ? given : kind === 'throttle' ? 0.026 : len * 0.055;
  const grip = Math.min(0.028, Math.max(0.012, half));
  return [grip, Math.min(len * 0.62, Math.max(0.075, len * 0.3))];
}

export class Cockpit {
  // `wrap` adds the jet's own handling of cloud and sunlight to a material; `grain` is the game's soft noise and
  // `probe` the sun's strength past the clouds (what the materials in src/cockpit-look.js are made of)
  constructor(wrap, canopy, grain = null, probe = null, day = null) {
    this.look = seatLook(grain, probe, day);
    this.canopy = canopy;       // the glass over whoever is sitting in it (jet.js changes it with the aircraft)
    const shapes = buildShapes();
    this.group = new THREE.Group();
    this.group.visible = false;
    const solid = (color, roughness, metalness) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.75 }); m.userData.near = true; return seatSurface(wrap(m), this.look); };
    this.first = [];            // the first jet's own inside: hidden while an aircraft's own cockpit is up
    const add = (g, m, shadow = true) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = shadow; this.group.add(mesh); this.first.push(mesh); return mesh; };
    add(shapes.liner, solid(0x555a61, 0.85, 0.05));
    add(shapes.seat, solid(0x1d1e22, 0.95, 0));
    add(shapes.frame, solid(0x43474d, 0.5, 0.5));
    const cloth = solid(0x17181c, 1, 0);
    for (const g of shapes.hood) add(g, cloth);
    const pane = add(shapes.glass, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.42, 0.26), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), false);      // (one flat pane: drawn once. Twice, back and front, three.js looks its shader up afresh both times, in every frame)
    pane.renderOrder = 9;
    this.paneMat = glassPlate(pane.material);
    const lit = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setRGB(r, g, b); return m; };
    add(shapes.edge, lit(0.5, 1.5, 0.95), false);
    add(shapes.lamps[0], lit(0.35, 1.7, 0.8), false);
    add(shapes.lamps[1], lit(2.0, 1.15, 0.3), false);
    this.screens = [makeScreen(256), horizonFigures(), makeScreen(256)];
    shapes.screens.forEach((g, i) => {
      const m = behindGlass(new THREE.MeshBasicMaterial({ map: this.screens[i].tex }), this.look, false, i === 1);
      m.color.setScalar(1.7);                 // lit from behind: brighter than anything the sun does in here
      add(g, m, false);
    });
    // a small floodlight under the hood, as cockpits have at dusk: without it the tub is a black hole
    // (it sits below the sills and does not fade with distance inside its short reach, so nothing close to it glares)
    this.flood = new THREE.PointLight(new THREE.Color(0.72, 1, 0.86), 0, 1.15, 0);
    this.flood.position.set(0, 0.38, -5.5);
    this.flood.matrixAutoUpdate = false;      // (its place is told in the cockpit's own metres, but it hangs in the scene: `hang`)
    // the canopy seen from inside: clear when looked straight through, a sheen where the glass curves away, and the rest
    // of what glass does to the light (src/cockpit-look.js)
    this.glass = makeHood(this.look);
    add(canopy, this.glass, false).renderOrder = 8;
    this.tick = 0;
    this.wide = 1;
    this.fresh = true;          // a cockpit has just gone up: every screen is drawn on the next look, whatever its turn
    this.pane = PANE;           // where the head-up glass is, for the flat display (with group.position, when carried to another eye)
    // an aircraft's own cockpit (setSeat): its pieces hang here, in the aircraft's own coordinates
    this.own = new THREE.Group(); this.group.add(this.own);
    this.seat = null;           // what cockpitFor() gave for the aircraft on screen, or null: the first jet's inside
    this.sight = false;         // true when this cockpit has no head-up glass: the flat display draws a gunsight ring
    this.needles = [];          // [{ mesh, kind, short }]
    this.stick = null; this.throttle = null;
    this.live = [true, true, true];      // which of the three screens (scope, attitude, status) anything shows
    this._eye = new THREE.Vector3().copy(EYE);
    this.mats = {
      tub: solid(0xffffff, 0.92, 0.02), metal: solid(0x2a2d31, 0.55, 0.4),
      pane: pane.material, needle: Object.assign(lit(1.25, 1.2, 1.0), { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
      // (screens, faces and needles are drawn a hair proud of the panel they lie on, so they never fight it for the same depth)
      screens: this.screens.map((sc, i) => { const m = behindGlass(new THREE.MeshBasicMaterial({ map: sc.tex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.look, false, i === 1); m.color.setScalar(1.7); return m; }),
    };
    // (the attitude dial: the same horizon under a round glass)
    this.mats.ball = behindGlass(new THREE.MeshBasicMaterial({ map: this.screens[1].tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.look, true, true); this.mats.ball.color.setScalar(1.5);
    this._screensAt(null);
  }

  // The news 'airframe': this aircraft's own cockpit if it has one (src/aircraft/cockpits.js), else the first jet's
  // inside carried to this pilot's eye. main.js calls it with game.jet.airframe and game.jet.eye.
  fit(id, eye) {
    let seat = null;
    try { seat = id ? cockpitFor(id) : null; } catch (e) { seat = null; }
    // (main.js asks again whenever the pilot's record changes: the same aircraft's cockpit is left standing as it is)
    if (seat && seat === this.seat) return;
    try { this.setSeat(seat, eye); } catch (e) { console.warn('cockpit', id, e); this.setSeat(null, eye); }
  }

  // Put up a cockpit of the kind docs/AIRCRAFT.md describes ("The view from the seat"), or null for the first jet's.
  setSeat(seat, eye) {
    // take down the last one (the tub and the dial faces are kept by whoever made them; the rest was made here)
    for (const m of [...this.own.children]) { this.own.remove(m); m.traverse?.(o => { const g = o.geometry; if (g && !o.userData.kept && g !== this.seat?.tub && g !== NEEDLE && g !== NEEDLE_SHORT) g.dispose(); }); }
    if (this.seat?.tub && this.seat.tub !== seat?.tub) this.seat.tub.dispose?.();      // (its numbers stay with whoever made it; the chip's copy, some 700 KB an aircraft, goes: sat in again it is sent again)
    this.needles.length = 0; this.stick = this.throttle = null;
    this.seat = seat ?? null;
    this.fresh = true;
    for (const m of this.first) m.visible = !seat;
    this._eye.copy(eye ?? EYE);
    if (!seat) { this.wide = 1; this.pane = PANE; this.sight = false; this.live = [true, true, true]; this.flood.position.set(0, 0.38, -5.5); this._screensAt(null); this.setEye(eye); return; }
    this.group.position.set(0, 0, 0);
    this.flood.position.set(0, 0.38, -5.5).sub(EYE).add(this._eye);
    const put = (g, m, shadow = false) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = shadow; this.own.add(mesh); return mesh; };
    const quad = (q, lift = 0) => {         // four corners: bottom left, bottom right, top right, top left
      const g = new THREE.BufferGeometry(), p = [];
      for (const i of [0, 1, 2, 0, 2, 3]) p.push(q[i][0], q[i][1], q[i][2] + lift);
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      g.computeVertexNormals();
      return g;
    };
    // the tub: matt, in its own vertex colours, lit by the sun through the glass and shadowed by its own frame
    if (seat.tub?.isBufferGeometry) {
      const T = seat.tub;
      if (!T.attributes.uv) T.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(T.attributes.position.count * 2), 2));
      if (!T.attributes.normal) T.computeVertexNormals();
      put(T, T.attributes.color ? this.mats.tub : this.mats.metal, true);
    }
    // the glass overhead: the aircraft's own canopy, from inside
    if (this.canopy?.isBufferGeometry) { const h = put(this.canopy, this.glass); h.renderOrder = 8; h.userData.kept = true; }
    this._screensAt(seat); this.look.uSeatWorn.value = seat.worn ?? 0.3;
    // the three live screens, each on the quad it was given
    const S = seat.screens ?? {}, dials = seat.dials ?? [];
    [S.radar, S.attitude, S.status].forEach((q, i) => { if (q) put(quad(q), this.mats.screens[i]); });
    { const q = S.status; this.wide = q ? Math.hypot(q[1][0] - q[0][0], q[1][2] - q[0][2]) / Math.max(1e-3, Math.hypot(q[3][1] - q[0][1], q[3][2] - q[0][2])) : 1; }      // (how wide the status screen is for its height)
    this.live = [!!S.radar, !!S.attitude || dials.some(d => d.kind === 'attitude'), !!S.status];
    // round gauges, each facing along its own normal
    for (const d of dials) {
      const D = DIALS[d.kind]; if (!D) continue;
      const holder = new THREE.Group();
      holder.position.set(d.centre[0], d.centre[1], d.centre[2]); faceTurn(d.normal ?? [0, 0, 1], holder.quaternion);
      holder.scale.setScalar(d.radius);
      this.own.add(holder);
      const face = new THREE.Mesh(new THREE.CircleGeometry(1, 28), D.live ? this.mats.ball : this._faceMat(d.kind));
      face.position.z = 0.01; holder.add(face);
      if (D.card) { this.needles.push({ mesh: face, kind: d.kind, short: false, card: true }); continue; }
      if (D.live) continue;
      for (const short of D.turns ? [true, false] : [false]) {
        const n = new THREE.Mesh(short ? NEEDLE_SHORT : NEEDLE, this.mats.needle);
        n.position.z = short ? 0.03 : 0.05; holder.add(n);
        this.needles.push({ mesh: n, kind: d.kind, short, card: false });
      }
    }
    // the head-up glass, when this aircraft has one: the flat display draws on it. With none, a gunsight ring.
    const G = seat.glass?.corners;
    if (G && G.length === 4) { put(quad(G), this.mats.pane).renderOrder = 9; this.pane = G.map(c => new THREE.Vector3(c[0], c[1], c[2])); this.sight = false; }
    else { this.pane = null; this.sight = true; }
    // the stick and the throttle: each a lever on its own pivot, moved with the pilot's hands (update)
    const lever = (L, kind) => {
      if (!L?.base || !L?.top) return null;
      const base = new THREE.Vector3(...L.base), dir = new THREE.Vector3(...L.top).sub(base), len = dir.length();
      if (!(len > 0.02)) return null;
      // foes: a lever that brings its own shape (the grip and the pilot's hand on it, in the aircraft's coordinates)
      if (L.geometry) {
        if (!L.geometry.attributes.uv) L.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(L.geometry.attributes.position.count * 2), 2));
        const own = new THREE.Group(), m = put(L.geometry, this.mats.tub, true); own.position.copy(base); m.position.copy(base).negate(); own.add(m); this.own.add(own); return own;
      }
      // end foes
      const [grip, tall] = gripSize(kind, len, L.grip), rod = Math.min(0.011, grip * 0.7);
      const t = new Tris();
      t.box(-rod, rod, 0, len - tall * 0.9, -rod, rod, 0.8, 0.45);
      t.box(-grip, grip, len - tall, len, -grip * 1.15, grip * 1.15, 1, 0.85);
      const pivot = new THREE.Group(), mesh = new THREE.Mesh(t.build(), this.mats.metal);
      mesh.quaternion.setFromUnitVectors(_up.set(0, 1, 0), dir.normalize());
      pivot.position.copy(base); pivot.add(mesh); this.own.add(pivot);
      return pivot;
    };
    this.stick = lever(seat.stick, 'stick'); this.throttle = lever(seat.throttle, 'throttle');
    this._hands(null);
  }
  // tell the materials where the screens stand: they light the cockpit and are mirrored in the glass
  _screensAt(seat) {
    if (seat) { const S = seat.screens ?? {}; placeScreens(this.look, [S.radar, S.attitude, S.status], this._eye, seat.dials); this.flood.color.setRGB(...(S.radar || S.attitude || S.status ? [0.72, 1, 0.86] : [1, 0.8, 0.56])); return; }      // (old cockpits have warm lamps)
    const z = WELL.z0 + 0.007; this.flood?.color.setRGB(0.72, 1, 0.86);
    placeScreens(this.look, [LEFT, MID, RIGHT].map(([x0, x1, y0, y1]) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]), EYE);
  }
  _faceMat(kind) {
    this.faceMats ??= new Map();
    if (!this.faceMats.has(kind)) { const m = behindGlass(new THREE.MeshBasicMaterial({ map: dialFace(kind), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.look, true); m.color.setScalar(1.15); this.faceMats.set(kind, m); }
    return this.faceMats.get(kind);
  }
  // needles, and the pilot's hands on the stick and throttle
  _hands(flight) {
    const f = flight ?? REST;
    // (a needle has weight: it runs after its number, goes a little past it and comes back; the card of the compass swims behind the turn; and all of them tremble when the airframe does)
    const rough = f.buffet ?? 0; this.shiver = (this.shiver ?? 0) + 1 / 60; if (this.settle) for (const n of this.needles) n.at = undefined; this.settle = false;
    for (let i = 0; i < this.needles.length; i++) {
      const n = this.needles[i], to = n.card ? needleAngle(n.kind, f) : -needleAngle(n.kind, f, n.short);
      if (n.at === undefined) { n.at = to; n.v = 0; }
      let d = to - n.at; if (n.card || n.kind === 'height') d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;      // (round and round: the short way)
      const w = n.card ? 7 : n.short ? 20 : 13; n.v += (d * w * w - (n.card ? 1.3 : 1.05) * w * n.v) / 60; n.at += n.v / 60;
      if (Math.abs(d) > 2.5) { n.at = to; n.v = 0; }      // (another flight begun)
      n.mesh.rotation.z = n.at + (rough > 0.05 && !n.card ? rough * 0.03 * Math.sin(this.shiver * 71 + i * 1.9) * Math.sin(this.shiver * 13 + i) : 0);
    }
    if (this.stick) { this.stick.rotation.x = (f.stickY ?? 0) * 0.17; this.stick.rotation.z = -(f.stickX ?? 0) * 0.17; }      // back to pull, over to roll
    if (this.throttle) this.throttle.rotation.x = 0.3 - 0.6 * powerOf(f) / 120;                                               // forward for more
  }

  // Another aircraft on screen: its pilot's eye is somewhere else along the fuselage. The frame, the panel and the
  // seat are still the first jet's, so the whole cockpit is carried to sit round the new eye just as it sat round
  // the first jet's. (`eye` is game.jet.eye, in the aircraft's own coordinates; nothing, or the first jet's, puts it back.)
  setEye(eye) {
    if (eye) this.group.position.copy(eye).sub(EYE); else this.group.position.set(0, 0, 0);
  }

  // The floodlight hangs in the scene itself, not in the cockpit, which is hidden from outside: a hidden lamp is not counted, and every shader is built for a count of
  // lamps. (Until round 16 it was in the cockpit: the warm-up, which shows everything, built them all for one lamp more than flying from behind has, and the right ones
  // were built in the middle of a fight, as each thing was first seen.) Called every frame.
  hang(scene, on) {
    const F = this.flood; if (F.parent !== scene) scene.add(F);
    if (!on) return;
    this.group.updateWorldMatrix(true, false); F.matrix.makeTranslation(F.position.x, F.position.y, F.position.z).premultiply(this.group.matrixWorld); F.matrixWorldNeedsUpdate = true;
  }
  // Called every frame: the floodlight is only lit in the cockpit view (it stays in the scene either way,
  // so switching views never changes how many lights the shaders are built for), and the
  // rest of the light in here is worked out by lightSeat in src/cockpit-look.js (jet.js calls it from the seat).
  // The instrument lighting is turned up as the sky dims (round 8): by day the sun does the work and it is as faint as
  // it always was; at dusk, dawn and night the tubs' dark paint was a black hole under it, and now dials, switches
  // and placards can be read. It reaches 1.15 m and no further: nothing outside the cockpit is lit by it.
  light(on, horizon, sun) {
    const sky = 0.2126 * horizon[0] + 0.7152 * horizon[1] + 0.0722 * horizon[2];      // (noon 0.54, overcast 0.66; dusk 0.25, dawn 0.28, night 0.11)
    this.lamp = FLOOD_DAY + (FLOOD_DARK - FLOOD_DAY) * (1 - smooth(0.3, 0.5, sky));
    this.flood.intensity = on ? this.lamp : 0;
    // (the head-up plate is a tint, not a lamp: against a dark sky it stood in front of the pilot as a green board)
    this.paneMat.color.setRGB(0.1, 0.42, 0.26).multiplyScalar(Math.min(1, 0.12 + sky * 1.7));
  }

  // Redraw the screens. The horizon moves every frame and costs nothing to move; the other two only need a few looks a second.
  update(flight, combat) {
    const [scope, , status] = this.screens, live = this.live;      // (a screen this cockpit has no place for is not drawn)
    // (and all three on the first look after a cockpit goes up: a screen was blank until its turn came round, which
    // a single staged frame never reached, and another aircraft's last picture stood on it until then)
    const first = this.fresh; this.fresh = false; if (first) this.settle = true;
    this.look.uTilt.value.set(Math.cos(flight.bank), Math.sin(flight.bank), flight.pitch / DEG);
    if (live[0] && (first || this.tick % 6 === 0)) { drawScope(scope.g, flight, combat); renewed(scope.tex); }
    if (live[2] && (first || this.tick % 12 === 3)) { drawStatus(status.g, flight, combat, this.wide); renewed(status.tex); }
    if (this.seat) this._hands(flight);
    this.tick++;
  }
}
