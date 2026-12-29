// The twenty-four of round 42 on: three an act, each won by a mission of its act (`prize`), each with one thing it alone can do (`trait`, src/traits.js).
// One line an aircraft; everything else about it is in its own files. `soon`: not finished, or its act is not open: not in the live game. To see those too: ?soon=1 in the
// address, SOON=1 in Node.
import ts19 from './airframe-ts19.js';
import cl29 from './airframe-cl29.js';
import td28 from './airframe-td28.js';
import hl12 from './airframe-hl12.js';
import or66 from './airframe-or66.js';
import lv94 from './airframe-lv94.js';
import wr35 from './airframe-wr35.js';
import ft83 from './airframe-ft83.js';
import br83 from './airframe-br83.js';
import eb70 from './airframe-eb70.js';
import sk62 from './airframe-sk62.js';
import th92 from './airframe-th92.js';
import mw46 from './airframe-mw46.js';
import ag83 from './airframe-ag83.js';
import pr87 from './airframe-pr87.js';
import lf66 from './airframe-lf66.js';
import jk17 from './airframe-jk17.js';
import el64 from './airframe-el64.js';
import bk61 from './airframe-bk61.js';
import cg66 from './airframe-cg66.js';
import sq64 from './airframe-sq64.js';
import hr61 from './airframe-hr61.js';
import ms87 from './airframe-ms87.js';
import qt90 from './airframe-qt90.js';

export const ALL_THIRD = [ts19, cl29, td28, hl12, or66, lv94, wr35, ft83, br83, eb70, sk62, th92, mw46, ag83, pr87, lf66, jk17, el64, bk61, cg66, sq64, hr61, ms87, qt90];
const all = /[?&]soon=1/.test(globalThis.location?.search ?? '') || globalThis.process?.env?.SOON === '1';
export const THIRD = ALL_THIRD.filter(a => all || !a.soon);
