// Medals and the marks of the grades, drawn in lines and shades (no picture is fetched): for the page of what was won (menu-honours.js) and the hangar's record (hangar-record.js). Words of SVG only, no page in here.
import { insignia } from './progress-career.js';

// A medal, drawn: a ribbon in the colours of its group, a struck disc with its mark. `id`: a word of its own for the shades (several stand on one page).
const RIBBON = { campaign: ['#b4662a', '#f4c987'], rivals: ['#8e2f2b', '#e9ddc9'], weapons: ['#45525f', '#d8b27a'], flying: ['#2d5a80', '#dfe6ea'], daily: ['#3d6a50', '#ead9a8'] };
export function medalArt(m, id = m.id, size = 90) {
  const [a, b] = RIBBON[m.group] ?? RIBBON.weapons, mark = String(m.mark ?? ''), font = mark.length > 3 ? 13 : mark.length > 2 ? 16 : 21;
  return `<svg viewBox="0 0 80 116" width="${size}" height="${Math.round(size * 1.45)}" aria-hidden="true"><defs><radialGradient id="mg-${id}" cx=".34" cy=".26" r=".95"><stop offset="0" stop-color="#fff0cf"/><stop offset=".3" stop-color="#eebb70"/><stop offset=".68" stop-color="#b2763a"/><stop offset="1" stop-color="#63401f"/></radialGradient><linearGradient id="mr-${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".42"/></linearGradient></defs>`
    + `<path d="M19 0H61V33L40 47L19 33Z" fill="${a}"/><path d="M34 0H46V43L40 47L34 43Z" fill="${b}"/><path d="M23 0H26.5V38L23 35.7ZM53.5 0H57V35.7L53.5 38Z" fill="${b}" opacity=".75"/><path d="M19 0H61V33L40 47L19 33Z" fill="url(#mr-${id})"/>`
    + `<circle cx="40" cy="48" r="5" fill="none" stroke="#c98f4c" stroke-width="2.4"/><circle cx="40" cy="82" r="32" fill="url(#mg-${id})"/><circle cx="40" cy="82" r="31.2" fill="none" stroke="#ffe3b0" stroke-opacity=".55" stroke-width="1"/><circle cx="40" cy="82" r="27.6" fill="none" stroke="#4e3015" stroke-opacity=".7" stroke-width="2" stroke-dasharray=".1 3.51" stroke-linecap="round"/>`
    + `<circle cx="40" cy="82" r="23.6" fill="#7b4c22" fill-opacity=".3" stroke="#4e3015" stroke-opacity=".6" stroke-width="1"/><path d="M18.5 74A23 23 0 0 1 50 60.5" fill="none" stroke="#fff3d6" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>`
    + `<text x="40" y="${82 + font * 0.36 + 1}" text-anchor="middle" font-size="${font}" fill="#ffe9c2" fill-opacity=".5">${mark}</text><text x="40" y="${82 + font * 0.36}" text-anchor="middle" font-size="${font}" fill="#2e1a09">${mark}</text></svg>`;
}

// A grade's mark, struck in gold: the insignia (progress-career.js) three times over: its shadow, itself in the shades of the metal, and the light along its upper edge.
export function gradeArt(grade, size = 190) {
  const s = insignia(grade, size), body = s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>')), in_ = (attrs, paint) => `<g ${attrs}>${body.replaceAll('currentColor', paint)}</g>`;
  return `${s.slice(0, s.indexOf('>') + 1)}<defs><linearGradient id="hn-gold" gradientUnits="userSpaceOnUse" x1="8" y1="2" x2="36" y2="48"><stop offset="0" stop-color="#ffedc4"/><stop offset=".34" stop-color="#ffc474"/><stop offset=".72" stop-color="#c98540"/><stop offset="1" stop-color="#8a5526"/></linearGradient></defs>`
    + in_('transform="translate(0 1.1)" stroke="#2b190a" stroke-opacity=".9"', '#2b190a') + in_('stroke="url(#hn-gold)"', 'url(#hn-gold)') + in_('transform="translate(0 -.9)" stroke="#fff6de" stroke-width=".45" stroke-opacity=".75"', 'none') + '</svg>';
}
