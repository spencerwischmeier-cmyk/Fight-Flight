// Medals and the marks of the grades, drawn in lines and shades (no picture is fetched): for the page of what was won (menu-honours.js) and the hangar's record (hangar-record.js). Words of SVG only, no page in here.
import { insignia } from './progress-career.js';

// A medal, drawn: a ribbon in the colours of its group, a struck disc with its mark. `id`: a word of its own for the shades (several stand on one page).
const RIBBON = { campaign: ['#b4662a', '#f4c987'], rivals: ['#8e2f2b', '#e9ddc9'], weapons: ['#45525f', '#d8b27a'], flying: ['#2d5a80', '#dfe6ea'], daily: ['#3d6a50', '#ead9a8'] };
// ...and how they lie on it: five ways, one of them each medal's own for good, so that the ribbon on the medal and the bar on the pilot's page are the same. As parts of the width, from and to.
const LIES = [[[.4, .6]], [[.17, .27], [.73, .83]], [[0, .12], [.44, .56], [.88, 1]], [[.1, .16], [.38, .62], [.84, .9]], [[.3, .46], [.54, .7]]];
const lie = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; return LIES[h % LIES.length]; };
const bands = (id, x, w, h, y = 0) => lie(id).map(([a, b]) => `<rect x="${+(x + a * w).toFixed(2)}" y="${y}" width="${+((b - a) * w).toFixed(2)}" height="${h}"/>`).join('');

// The bars of all the medals held, as they are worn over a breast pocket: small ribbons side by side, `row` to a line. '' for none.
export function rackArt(medals, row = 16, id = 'mb') {
  if (!medals.length) return ''; const W = 18, H = 8, step = [W + 2, H + 2], rows = Math.ceil(medals.length / row), w = row * step[0] - 2, h = rows * step[1] - 2;
  const one = (m, i) => { const x = (i % row) * step[0], y = Math.floor(i / row) * step[1], [a, b] = RIBBON[m.group] ?? RIBBON.weapons; return `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${a}"/><g fill="${b}">${bands(m.id, x, W, H, y)}</g><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="url(#${id})"/>`; };
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${medals.length} ${medals.length === 1 ? 'medal' : 'medals'}"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".45"/></linearGradient></defs>${medals.map(one).join('')}</svg>`;
}

// (an anchor is drawn: a phone has a small blue picture for that letter)
const ANCHOR = 'M37.6 73.4a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M40 76V92M35.4 80H44.6M30.8 84.6C31.4 89.4 35.6 92 40 92C44.4 92 48.6 89.4 49.2 84.6M29.4 87.8L30.8 84.4L34 86.4M50.6 87.8L49.2 84.4L46 86.4';
export function medalArt(m, id = m.id, size = 90) {
  const [a, b] = RIBBON[m.group] ?? RIBBON.weapons, mark = String(m.mark ?? ''), font = mark.length > 3 ? 13 : mark.length > 2 ? 16 : 21;
  return `<svg viewBox="0 0 80 116" width="${size}" height="${Math.round(size * 1.45)}" aria-hidden="true"><defs><radialGradient id="mg-${id}" cx=".34" cy=".26" r=".95"><stop offset="0" stop-color="#fff0cf"/><stop offset=".3" stop-color="#eebb70"/><stop offset=".68" stop-color="#b2763a"/><stop offset="1" stop-color="#63401f"/></radialGradient><linearGradient id="mr-${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".42"/></linearGradient></defs>`
    + `<clipPath id="mc-${id}"><path d="M19 0H61V33L40 47L19 33Z"/></clipPath><path d="M19 0H61V33L40 47L19 33Z" fill="${a}"/><g fill="${b}" clip-path="url(#mc-${id})">${bands(m.id, 19, 42, 48)}</g><path d="M19 0H61V33L40 47L19 33Z" fill="url(#mr-${id})"/>`
    + `<circle cx="40" cy="48" r="5" fill="none" stroke="#c98f4c" stroke-width="2.4"/><circle cx="40" cy="82" r="32" fill="url(#mg-${id})"/><circle cx="40" cy="82" r="31.2" fill="none" stroke="#ffe3b0" stroke-opacity=".55" stroke-width="1"/><circle cx="40" cy="82" r="27.6" fill="none" stroke="#4e3015" stroke-opacity=".7" stroke-width="2" stroke-dasharray=".1 3.51" stroke-linecap="round"/>`
    + `<circle cx="40" cy="82" r="23.6" fill="#7b4c22" fill-opacity=".3" stroke="#4e3015" stroke-opacity=".6" stroke-width="1"/><path d="M18.5 74A23 23 0 0 1 50 60.5" fill="none" stroke="#fff3d6" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>`
    + (mark === '\u2693' ? [['#ffe9c2', 0.5, 1], ['#2e1a09', 1, 0]].map(([c, o, y]) => `<path d="${ANCHOR}" transform="translate(0 ${y})" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
      : `<text x="40" y="${82 + font * 0.36 + 1}" text-anchor="middle" font-size="${font}" fill="#ffe9c2" fill-opacity=".5">${mark}</text><text x="40" y="${82 + font * 0.36}" text-anchor="middle" font-size="${font}" fill="#2e1a09">${mark}</text>`) + '</svg>';
}

// A grade's mark, struck in gold: the insignia (progress-career.js) three times over (`id`: a word of its own for its shades: a browser does not lend them from a page that is hidden): its shadow, itself in the shades of the metal, and the light along its upper edge.
export function gradeArt(grade, size = 190, id = 'hn-gold') {
  const s = insignia(grade, size), body = s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>')), in_ = (attrs, paint) => `<g ${attrs}>${body.replaceAll('currentColor', paint)}</g>`;
  return `${s.slice(0, s.indexOf('>') + 1)}<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="8" y1="2" x2="36" y2="48"><stop offset="0" stop-color="#ffedc4"/><stop offset=".34" stop-color="#ffc474"/><stop offset=".72" stop-color="#c98540"/><stop offset="1" stop-color="#8a5526"/></linearGradient></defs>`
    + in_('transform="translate(0 1.1)" stroke="#2b190a" stroke-opacity=".9"', '#2b190a') + in_(`stroke="url(#${id})"`, `url(#${id})`) + in_('transform="translate(0 -.9)" stroke="#fff6de" stroke-width=".45" stroke-opacity=".75"', 'none') + '</svg>';
}
