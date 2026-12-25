// The badges in large and as small as the shop's buttons, without a browser: a stand-in canvas that writes an SVG picture.
// usage: node tools/badgesheet.mjs shots/badges.png     (needs rsvg-convert)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { BADGES, drawBadge } from '../src/paint-patterns.js';
class Pen {
  constructor() { this.out = []; this.t = [1, 0, 0, 1, 0, 0]; this.kept = []; this.d = ''; }
  save() { this.kept.push(this.t); } restore() { this.t = this.kept.pop(); }
  translate(x, y) { const [a, b, c, d, e, f] = this.t; this.t = [a, b, c, d, e + a * x + c * y, f + b * x + d * y]; }
  scale(x, y) { const [a, b, c, d, e, f] = this.t; this.t = [a * x, b * x, c * y, d * y, e, f]; }
  beginPath() { this.d = ''; } moveTo(...p) { this.d += 'M' + p; } lineTo(...p) { this.d += 'L' + p; } closePath() { this.d += 'Z'; }
  bezierCurveTo(...p) { this.d += 'C' + p; } quadraticCurveTo(...p) { this.d += 'Q' + p; }
  arc(x, y, r) { this.d += `M${x + r},${y}A${r},${r} 0 1 1 ${x - r},${y}A${r},${r} 0 1 1 ${x + r},${y}Z`; }
  fill(rule = 'nonzero') { this.out.push(`<path d="${this.d}" transform="matrix(${this.t})" fill="${this.fillStyle}" fill-rule="${rule}"/>`); }
  stroke() { this.out.push(`<path d="${this.d}" transform="matrix(${this.t})" fill="none" stroke="${this.strokeStyle}" stroke-width="${this.lineWidth}"/>`); }
}
const out = path.resolve(process.argv[2] ?? 'shots/badges.png'), g = new Pen(), n = 7, all = BADGES.slice(1);
fs.mkdirSync(path.dirname(out), { recursive: true });
all.forEach((id, i) => { const x = i % n * 150 + 75, y = Math.floor(i / n) * 190 + 75; drawBadge(g, id, x, y, 62, '#f6ecda'); drawBadge(g, id, x, y + 92, 17, '#f6ecda'); });
const W = n * 150, H = Math.ceil(all.length / n) * 190;
fs.writeFileSync(out + '.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#3b4650"/>${g.out.join('')}</svg>`);
console.log(spawnSync('rsvg-convert', [out + '.svg', '-o', out], { encoding: 'utf8' }).stderr || out);
