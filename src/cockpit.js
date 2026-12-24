// The view from the pilot's seat: the well the pilot sits in, an instrument panel with three working
// screens, the glare shield over it, head-up display glass, the seat, and the canopy's frame.
// An original layout, built from simple shapes. It only shows in the cockpit view.
import * as THREE from 'three';
import { topY, canopyAt, canopyPoint, WELL, wellHalf, CANOPY_Z, EYE } from './jet-shape.js';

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
const INK = '#7dffb2', DIM = 'rgba(125,255,178,0.4)', AMBER = '#ffc46a', RED = '#ff6a55', BACK = '#040807';
function makeScreen() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
  return { g: c.getContext('2d'), tex: t };
}
const frameOf = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = BACK; g.fillRect(0, 0, 128, 128); g.strokeStyle = DIM; g.lineWidth = 1; g.strokeRect(3.5, 3.5, 121, 121); };

// middle screen: the horizon as the jet sees it, with a pitch ladder
function drawAttitude(g, flight) {
  frameOf(g);
  g.save(); g.beginPath(); g.rect(5, 5, 118, 118); g.clip();
  g.translate(64, 64); g.rotate(-flight.bank);
  const k = 1.7, y = flight.pitch / DEG * k;
  g.fillStyle = '#17506e'; g.fillRect(-200, y - 400, 400, 400);
  g.fillStyle = '#5a3d22'; g.fillRect(-200, y, 400, 400);
  g.strokeStyle = '#e8f6ee'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-200, y); g.lineTo(200, y); g.stroke();
  g.lineWidth = 1; g.fillStyle = '#e8f6ee'; g.font = '700 9px monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (let d = -90; d <= 90; d += 10) {
    if (!d) continue;
    const yy = y - d * k, half = d % 30 ? 9 : 16;
    if (Math.abs(yy) > 90) continue;
    g.beginPath(); g.moveTo(-half, yy); g.lineTo(half, yy); g.stroke();
    if (d % 30 === 0) g.fillText(String(Math.abs(d)), half + 3, yy);
  }
  g.restore();
  // the little fixed aeroplane in the middle
  g.strokeStyle = AMBER; g.lineWidth = 2.5; g.beginPath();
  g.moveTo(34, 64); g.lineTo(52, 64); g.lineTo(58, 70); g.moveTo(94, 64); g.lineTo(76, 64); g.lineTo(70, 70); g.stroke();
  g.fillStyle = AMBER; g.fillRect(62.5, 62.5, 3, 3);
}

// left screen: who is where, nose at the top
function drawScope(g, flight, combat) {
  frameOf(g);
  const cx = 64, cy = 70, R = 50, range = 9000;
  g.strokeStyle = DIM; g.lineWidth = 1;
  for (const r of [R, R * 0.5]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.stroke();
  g.fillStyle = INK; g.font = '700 9px monospace'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('RDR 5', 8, 7);
  g.beginPath(); g.moveTo(cx, cy - 5); g.lineTo(cx + 4, cy + 4); g.lineTo(cx - 4, cy + 4); g.closePath(); g.fill();
  const fx = -Math.sin(flight.heading), fz = -Math.cos(flight.heading);
  const blip = (pos, col, size, ring) => {
    const dx = pos.x - flight.pos.x, dz = pos.z - flight.pos.z;
    let x = (dx * -fz + dz * fx) / range, y = -(dx * fx + dz * fz) / range;
    const l = Math.hypot(x, y); if (l > 0.96) { x *= 0.96 / l; y *= 0.96 / l; }
    g.fillStyle = col; g.fillRect(cx + x * R - size, cy + y * R - size, size * 2, size * 2);
    if (ring) { g.strokeStyle = col; g.strokeRect(cx + x * R - size - 3, cy + y * R - size - 3, size * 2 + 6, size * 2 + 6); }
  };
  for (const e of combat.enemies) if (e.alive) blip(e.pos, e === combat.target ? AMBER : INK, 2, e === combat.target);
  for (const m of combat.missiles) if (m.alive && m.target && m.target.isPlayer) blip(m.pos, RED, 1.5, false);
}

// right screen: the jet's own numbers
function drawStatus(g, flight, combat) {
  frameOf(g);
  const P = combat.player, rows = [
    ['SPD', String(Math.round(flight.speed * 1.944)), INK], ['ALT', String(Math.round(flight.pos.y * 3.281 / 10) * 10), INK],
    ['MSL', String(P.ammo), INK], ['FLR', String(P.flares), INK], ['DMG', P.damage + '%', P.damage >= 60 ? RED : P.damage > 0 ? AMBER : INK],
  ];
  g.font = '700 13px monospace'; g.textBaseline = 'middle';
  rows.forEach(([name, value, col], i) => {
    const y = 20 + i * 18;
    g.fillStyle = DIM; g.textAlign = 'left'; g.fillText(name, 10, y);
    g.fillStyle = col; g.textAlign = 'right'; g.fillText(value, 118, y);
  });
  // throttle, as a bar along the bottom
  g.strokeStyle = DIM; g.strokeRect(10.5, 108.5, 107, 8);
  g.fillStyle = flight.stalled ? RED : flight.boost > 0.5 ? AMBER : INK;
  g.fillRect(12, 110, 104 * Math.min(1, Math.max(0.03, (flight.speed - 90) / 410)), 5);
}

export class Cockpit {
  // `wrap` adds the jet's own handling of cloud and sunlight to a material
  constructor(wrap, canopy) {
    const shapes = buildShapes();
    this.group = new THREE.Group();
    this.group.visible = false;
    const solid = (color, roughness, metalness) => wrap(new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.75 }));
    const add = (g, m, shadow = true) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = shadow; this.group.add(mesh); return mesh; };
    add(shapes.liner, solid(0x555a61, 0.85, 0.05));
    add(shapes.seat, solid(0x1d1e22, 0.95, 0));
    add(shapes.frame, solid(0x43474d, 0.5, 0.5));
    const cloth = solid(0x17181c, 1, 0);
    for (const g of shapes.hood) add(g, cloth);
    const pane = add(shapes.glass, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.42, 0.26), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), false);
    pane.renderOrder = 9;
    const lit = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setRGB(r, g, b); return m; };
    add(shapes.edge, lit(0.5, 1.5, 0.95), false);
    add(shapes.lamps[0], lit(0.35, 1.7, 0.8), false);
    add(shapes.lamps[1], lit(2.0, 1.15, 0.3), false);
    this.screens = [makeScreen(), makeScreen(), makeScreen()];
    shapes.screens.forEach((g, i) => {
      const m = new THREE.MeshBasicMaterial({ map: this.screens[i].tex });
      m.color.setScalar(1.7);                 // lit from behind: brighter than anything the sun does in here
      add(g, m, false);
    });
    // a small floodlight under the hood, as cockpits have at dusk: without it the tub is a black hole
    // (it sits below the sills and does not fade with distance inside its short reach, so nothing close to it glares)
    this.flood = new THREE.PointLight(new THREE.Color(0.72, 1, 0.86), 0, 1.15, 0);
    this.flood.position.set(0, 0.38, -5.5);
    this.group.add(this.flood);
    // the canopy seen from inside: clear when looked straight through, a warm sheen where the glass curves away
    this.glass = new THREE.ShaderMaterial({
      uniforms: { uSheen: { value: new THREE.Vector3(1, 0.8, 0.5) } },
      vertexShader: 'varying vec3 vN, vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uSheen; varying vec3 vN, vV; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 4.0); gl_FragColor = vec4(uSheen * (0.3 + 0.9 * f), 0.012 + 0.22 * f); }',
      transparent: true, depthWrite: false, side: THREE.BackSide,
    });
    add(canopy, this.glass, false).renderOrder = 8;
    this.tick = 0;
    this.pane = PANE;           // where the head-up glass is, for the flat display (with group.position, when carried to another eye)
  }

  // Another aircraft on screen: its pilot's eye is somewhere else along the fuselage. The frame, the panel and the
  // seat are still the first jet's, so the whole cockpit is carried to sit round the new eye just as it sat round
  // the first jet's. (`eye` is game.jet.eye, in the aircraft's own coordinates; nothing, or the first jet's, puts it back.)
  setEye(eye) {
    if (eye) this.group.position.copy(eye).sub(EYE); else this.group.position.set(0, 0, 0);
  }

  // Called every frame: the floodlight is only lit in the cockpit view (it stays in the scene either way,
  // so switching views never changes how many lights the shaders are built for), and the glass takes its sheen from the sky.
  light(on, horizon, sun) {
    this.flood.intensity = on ? 0.55 : 0;
    this.glass.uniforms.uSheen.value.set(horizon[0] * 1.5 + sun[0] * 0.02, horizon[1] * 1.5 + sun[1] * 0.02, horizon[2] * 1.5 + sun[2] * 0.02);
  }

  // Redraw the screens. The horizon moves every frame; the other two only need a few looks a second.
  update(flight, combat) {
    const [scope, attitude, status] = this.screens;
    drawAttitude(attitude.g, flight); attitude.tex.needsUpdate = true;
    if (this.tick % 6 === 0) { drawScope(scope.g, flight, combat); scope.tex.needsUpdate = true; }
    if (this.tick % 12 === 3) { drawStatus(status.g, flight, combat); status.tex.needsUpdate = true; }
    this.tick++;
  }
}
