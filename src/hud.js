// The parts of the display that track things in the world: target boxes, lock ring, missile warnings, radar.
import * as THREE from 'three';
import { MSL, GUN, PLAYER_TARGET } from './combat.js';

const INK = '#f6ecda', DIM = 'rgba(246,236,218,0.6)', AMBER = '#ffb45e', RED = '#ff5c4d', EDGE = 'rgba(8,12,18,0.5)';
const NM = 1852, CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

export class Hud {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.w = 1; this.h = 1; this.dpr = 1;
    this._v = new THREE.Vector3(); this._f = new THREE.Vector3(); this._r = new THREE.Vector3();
    this._p = { x: 0, y: 0, on: false, front: false, cx: 0, cy: 0 };
  }

  resize() {
    const w = this.c.clientWidth || innerWidth, h = this.c.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (w === this.w && h === this.h && dpr === this.dpr) return;          // nothing changed: keep the canvas as it is
    this.dpr = dpr; this.w = w; this.h = h;
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
  }

  // Where a point in the world falls on the screen, and which way it lies if it is off it.
  _project(pos, camera) {
    const v = this._v.copy(pos).applyMatrix4(camera.matrixWorldInverse), P = camera.projectionMatrix.elements, p = this._p;
    p.cx = v.x; p.cy = v.y; p.front = v.z < -1;
    const k = 1 / Math.max(-v.z, 1e-3), nx = v.x * P[0] * k, ny = v.y * P[5] * k;
    p.x = (nx * 0.5 + 0.5) * this.w; p.y = (0.5 - ny * 0.5) * this.h;
    p.on = p.front && Math.abs(nx) < 1 && Math.abs(ny) < 1;
    return p;
  }

  clear() { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height); }

  // Lines and words get a thin dark edge so they stay readable over bright sky and glitter.
  // (A blurred canvas shadow would do the same, but it is slow on phones.)
  _stroke() {
    const g = this.g, c = g.strokeStyle, w = g.lineWidth;
    if (this.edge) { g.strokeStyle = EDGE; g.lineWidth = w + 2; g.stroke(); g.strokeStyle = c; g.lineWidth = w; }
    g.stroke();
  }
  _rect(x, y, w, h) { const g = this.g; g.beginPath(); g.rect(x, y, w, h); this._stroke(); }
  _text(t, x, y) {
    const g = this.g, c = g.strokeStyle, w = g.lineWidth;
    g.strokeStyle = EDGE; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(t, x, y);
    g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'miter';
    g.fillText(t, x, y);
  }

  draw(game, camera, flight, now, seat = false) {
    const g = this.g, W = this.w, H = this.h, P = game.player;
    this.clear();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.lineWidth = 1.5; g.lineJoin = 'miter'; g.textAlign = 'center'; g.textBaseline = 'middle'; this.edge = true;
    g.font = '600 11px "Saira", system-ui, sans-serif';

    // where the nose is pointing
    if (!P.dead) {
      const b = this._project(this._f.copy(flight.pos).addScaledVector(flight.forward, 1500), camera);
      if (b.on) {
        g.strokeStyle = DIM; g.beginPath(); g.arc(b.x, b.y, 6, 0, 7);
        g.moveTo(b.x - 13, b.y); g.lineTo(b.x - 6, b.y); g.moveTo(b.x + 6, b.y); g.lineTo(b.x + 13, b.y); g.moveTo(b.x, b.y - 6); g.lineTo(b.x, b.y - 11); this._stroke();
      }
    }

    // a box on every enemy jet; the chosen one gets the lock ring
    for (const e of game.enemies) {
      e.on = false;
      if (!e.alive) continue;
      const p = this._project(e.pos, camera), isT = e === game.target, locked = isT && game.locked;
      const dist = e.pos.distanceTo(flight.pos);
      e.sx = p.x; e.sy = p.y; e.on = p.on;
      const col = locked ? RED : isT ? AMBER : INK, veiled = isT && game.targetHidden;
      if (p.on) {
        const s = isT ? 15 : 10, t = s * 0.45;
        g.strokeStyle = col; g.fillStyle = col; g.beginPath();
        for (const [sx, sy] of CORNERS) {
          g.moveTo(p.x + sx * s, p.y + sy * (s - t)); g.lineTo(p.x + sx * s, p.y + sy * s); g.lineTo(p.x + sx * (s - t), p.y + sy * s);
        }
        this._stroke();
        this._text((dist / NM).toFixed(1), p.x, p.y + s + 9);
        if (veiled) { g.globalAlpha = 0.75; this._text('CLOUD', p.x, p.y - s - 9); g.globalAlpha = 1; }      // no lock through cloud
        else if (isT) {
          if (locked) {
            this._rect(p.x - s + 4, p.y - s + 4, s * 2 - 8, s * 2 - 8);
            this._text('LOCK', p.x, p.y - s - 9);
          } else if (game.lock > 0) {
            g.beginPath(); g.arc(p.x, p.y, s + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.lock); this._stroke();
          } else if (dist < MSL.range) {
            g.globalAlpha = 0.5; g.beginPath(); g.arc(p.x, p.y, s + 8, 0, 7); this._stroke(); g.globalAlpha = 1;
          }
        }
      } else if (isT) {
        // off screen: an arrow on a ring round the middle, pointing the way to turn
        const a = Math.atan2(-p.cy, p.cx), k = Math.min(W, H) * 0.29;
        const x = W / 2 + Math.cos(a) * k, y = H / 2 + Math.sin(a) * k;
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = col; g.beginPath(); g.moveTo(13, 0); g.lineTo(-7, -8); g.lineTo(-2, 0); g.lineTo(-7, 8); g.closePath(); g.fill();
        g.restore();
        g.fillStyle = col; this._text((dist / NM).toFixed(1), x - Math.cos(a) * 24, y - Math.sin(a) * 24);
      }
    }

    // inside gun range: a ring to put the nose marker on, set ahead of the target so the rounds meet it
    const tg = game.target;
    if (tg && tg.alive && !P.dead) {
      const d = tg.pos.distanceTo(flight.pos);
      if (d < GUN.range) {
        const tof = d / GUN.speed;
        const p = this._project(this._f.copy(tg.vel).sub(P.vel).multiplyScalar(tof).add(tg.pos), camera);
        if (p.on) {
          g.strokeStyle = g.fillStyle = game.firing ? INK : AMBER;
          g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); this._stroke();
          g.beginPath(); g.arc(p.x, p.y, 1.6, 0, 7); g.fill();
          this._text('GUN', p.x + 26, p.y);
        }
      }
    }

    // missiles coming for the player: a marker on each, or a chevron round the middle of the screen
    let near = 1e9;
    for (const m of game.missiles) {
      if (!m.alive || m.target !== PLAYER_TARGET) continue;
      const d = m.pos.distanceTo(flight.pos), p = this._project(m.pos, camera);
      near = Math.min(near, d);
      g.strokeStyle = RED; g.fillStyle = RED;
      if (p.on) {
        g.beginPath(); g.moveTo(p.x, p.y - 9); g.lineTo(p.x + 9, p.y); g.lineTo(p.x, p.y + 9); g.lineTo(p.x - 9, p.y); g.closePath(); this._stroke();
      } else {
        const a = Math.atan2(-p.cy, p.cx), R = Math.min(W, H) * 0.4;
        g.save(); g.translate(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R); g.rotate(a);
        g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -11); g.lineTo(6, 0); g.lineTo(-6, 11); this._stroke(); g.lineWidth = 1.5;
        g.restore();
      }
    }
    if (near < 1e9 && Math.sin(now * (near < 900 ? 34 : 17)) > -0.2) {
      g.fillStyle = RED; g.font = '600 15px "Saira", system-ui, sans-serif';
      this._text('MISSILE', W / 2, H > W ? H * 0.3 : Math.max(H * 0.335, 128));
      g.font = '600 11px "Saira", system-ui, sans-serif';
    }

    // flying warnings: stalled, about to meet the sea, or (not a warning) pulling a high-G turn
    if (!P.dead) {
      const sink = -flight.forward.y * flight.speed, y = H > W ? H * 0.42 : H * 0.5 - 2;
      const word = flight.stalled ? 'STALL' : sink > 25 && (flight.pos.y - 40) / sink < 2.8 ? 'PULL UP' : null;
      if (word) {
        if (Math.sin(now * 14) > -0.6) { g.fillStyle = RED; g.font = '600 15px "Saira", system-ui, sans-serif'; this._text(word, W / 2, y); g.font = '600 11px "Saira", system-ui, sans-serif'; }
      } else if (flight.highG > 0.5) { g.fillStyle = AMBER; this._text('HIGH-G', W / 2, y); }
    }

    if (seat) return;              // from the pilot's seat, the left-hand screen is the radar

    // radar: nose up, 5 nautical miles to the rim
    const rr = Math.min(42, H * 0.11), portrait = H > W;
    const rx = portrait ? W - rr - 18 : W / 2, ry = portrait ? 92 + rr : H - rr - 16, range = 9000;
    this.edge = false;
    g.fillStyle = 'rgba(12,17,24,0.42)'; g.strokeStyle = 'rgba(246,236,218,0.4)';
    g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.fill(); this._stroke();
    g.globalAlpha = 0.3; g.beginPath(); g.arc(rx, ry, rr * 0.5, 0, 7); this._stroke(); g.globalAlpha = 1;
    g.fillStyle = INK; g.beginPath(); g.moveTo(rx, ry - 5); g.lineTo(rx + 4, ry + 4); g.lineTo(rx - 4, ry + 4); g.closePath(); g.fill();
    const f = this._f.set(-Math.sin(flight.heading), 0, -Math.cos(flight.heading)), r = this._r.set(-f.z, 0, f.x);
    const blip = (pos, col, size, ring) => {
      const dx = pos.x - flight.pos.x, dz = pos.z - flight.pos.z;
      let x = (dx * r.x + dz * r.z) / range, y = -(dx * f.x + dz * f.z) / range;
      const l = Math.hypot(x, y);
      if (l > 0.94) { x *= 0.94 / l; y *= 0.94 / l; g.globalAlpha = 0.55; }
      g.fillStyle = col; g.beginPath(); g.arc(rx + x * rr, ry + y * rr, size, 0, 7); g.fill();
      if (ring) { g.strokeStyle = col; g.beginPath(); g.arc(rx + x * rr, ry + y * rr, size + 3, 0, 7); this._stroke(); }
      g.globalAlpha = 1;
    };
    for (const e of game.enemies) if (e.alive) blip(e.pos, e === game.target ? (game.locked ? RED : AMBER) : INK, 2.4, e === game.target);
    for (const m of game.missiles) if (m.alive && m.target === PLAYER_TARGET && Math.sin(now * 20) > 0) blip(m.pos, RED, 1.6, false);
  }
}
