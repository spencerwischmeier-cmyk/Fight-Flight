// Where each aircraft's small photograph lies on the one sheet of them. Written by tools/jetpics.chrome.mjs: do not edit it, run that again when an aircraft looks different.
const COLS = 5, ROWS = 9, IDS = 'sf26 dl9 st44 cj3 tb12 aj8 vg31 fs17 bw52 vt70 lb09 nf12 cd33 gw34 bx27 pa60 sj50 sv21 qm88 hd90 ts19 cl29 td28 hl12 or66 lv94 wr35 ft83 br83 eb70 sk62 th92 mw46 ag83 pr87 lf66 jk17 el64 bk61 cg66 sq64 hr61 ms87 qt90'.split(' ');
export const SHEET = 'art/jets-3.webp';
// an element that shows it: its background, by two sizes in hundredths, whatever its own size is (as long as it is about 8 by 5)
export function jetPic(el, id) {
  const n = IDS.indexOf(id); if (!el?.style || n < 0) return false;
  el.style.setProperty('background-image', `url(${SHEET})`); el.style.setProperty('background-size', `${COLS * 100}% ${ROWS * 100}%`);
  el.style.setProperty('background-position', `${(n % COLS) * 100 / (COLS - 1)}% ${Math.floor(n / COLS) * 100 / (ROWS - 1)}%`); return true;
}
