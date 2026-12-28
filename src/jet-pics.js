// Where each aircraft's small photograph lies on the one sheet of them. Written by tools/jetpics.chrome.mjs: do not edit it, run that again when an aircraft looks different.
const COLS = 5, ROWS = 4, IDS = 'sf26 dl9 st44 cj3 tb12 aj8 vg31 fs17 bw52 vt70 lb09 nf12 cd33 gw34 bx27 pa60 sj50 sv21 qm88 hd90'.split(' ');
export const SHEET = 'art/jets-2.webp';
// an element that shows it: its background, by two sizes in hundredths, whatever its own size is (as long as it is about 8 by 5)
export function jetPic(el, id) {
  const n = IDS.indexOf(id); if (!el?.style || n < 0) return false;
  el.style.setProperty('background-image', `url(${SHEET})`); el.style.setProperty('background-size', `${COLS * 100}% ${ROWS * 100}%`);
  el.style.setProperty('background-position', `${(n % COLS) * 100 / (COLS - 1)}% ${Math.floor(n / COLS) * 100 / (ROWS - 1)}%`); return true;
}
