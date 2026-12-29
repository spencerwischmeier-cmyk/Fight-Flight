// The second ten aircraft's rows for the shared tables (gear, cockpits, hook, tanks, hurt-spots), each in a file of its own,
// so that whoever works on one aircraft touches no other's lines. addFits(table, 'gear') puts them in.
import lb09 from './fit-lb09.js';
import nf12 from './fit-nf12.js';
import cd33 from './fit-cd33.js';
import gw34 from './fit-gw34.js';
import bx27 from './fit-bx27.js';
import pa60 from './fit-pa60.js';
import sj50 from './fit-sj50.js';
import sv21 from './fit-sv21.js';
import qm88 from './fit-qm88.js';
import hd90 from './fit-hd90.js';
import ts19 from './fit-ts19.js';
import cl29 from './fit-cl29.js';
import td28 from './fit-td28.js';
import hl12 from './fit-hl12.js';
import or66 from './fit-or66.js';
import lv94 from './fit-lv94.js';
import wr35 from './fit-wr35.js';
import ft83 from './fit-ft83.js';
import br83 from './fit-br83.js';
import eb70 from './fit-eb70.js';
import sk62 from './fit-sk62.js';
import th92 from './fit-th92.js';
import mw46 from './fit-mw46.js';
import ag83 from './fit-ag83.js';
import pr87 from './fit-pr87.js';
import lf66 from './fit-lf66.js';
import jk17 from './fit-jk17.js';
import el64 from './fit-el64.js';
import bk61 from './fit-bk61.js';
import cg66 from './fit-cg66.js';
import sq64 from './fit-sq64.js';
import hr61 from './fit-hr61.js';
import ms87 from './fit-ms87.js';
import qt90 from './fit-qt90.js';

export const FITS = { lb09, nf12, cd33, gw34, bx27, pa60, sj50, sv21, qm88, hd90, ts19, cl29, td28, hl12, or66, lv94, wr35, ft83, br83, eb70, sk62, th92, mw46, ag83, pr87, lf66, jk17, el64, bk61, cg66, sq64, hr61, ms87, qt90 };
export function addFits(table, what) { for (const id in FITS) if (FITS[id][what]) table[id] = FITS[id][what]; return table; }
