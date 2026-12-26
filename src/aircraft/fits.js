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

export const FITS = { lb09, nf12, cd33, gw34, bx27, pa60, sj50, sv21, qm88, hd90 };
export function addFits(table, what) { for (const id in FITS) if (FITS[id][what]) table[id] = FITS[id][what]; return table; }
