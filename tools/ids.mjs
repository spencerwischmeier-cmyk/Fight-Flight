// The aircraft a check goes through: those named on the command line or in ID=cd33,bx27, else every one that has a shape of its own.
import { JET_IDS } from '../src/airframes.js';
import { isBuilt } from '../src/aircraft/index.js';
const asked = [...new Set([...(process.env.ID ?? '').split(','), ...process.argv.slice(2)])].filter(a => JET_IDS.includes(a));
export const IDS = asked.length ? asked : JET_IDS.filter(isBuilt);
