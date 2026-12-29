// The third act, "The Cinnabar": ten missions over the desert (21 to 30), in the order of their story, and who flies each of them (docs/MISSIONS.md, "Act three").
// The same form as src/mission-act2.js. Its radio is src/mission-lines-3.js, and is put among the other lines here, so that whoever asks LINES finds it.
import { LINES } from './mission-lines.js';
import { LINES_THREE, CLOSING_THREE } from './mission-lines-3.js';
import { LANDFALL, Landfall } from './mission-landfall.js';
import { NINEWELLS, Wells } from './mission-wells.js';
import { DUSTDEVIL, Devil } from './mission-devil.js';
import { REDSTAIR, Stair } from './mission-stair.js';
import { SALTGLASS, Glass } from './mission-glass.js';
import { CARAVAN, Caravan } from './mission-caravan.js';
import { THEORGAN, Organ } from './mission-organ.js';
import { TAMARNIGHT, Tamar } from './mission-tamar.js';
import { OLDPATIENCE, Patience } from './mission-patience.js';
import { QUARTERMASTER, Books } from './mission-books.js';

Object.assign(LINES, LINES_THREE);
export { vary } from './sand-again.js';          // (what is different when one is flown again)
export const ACT_THREE = [LANDFALL, NINEWELLS, DUSTDEVIL, REDSTAIR, SALTGLASS, CARAVAN, THEORGAN, TAMARNIGHT, QUARTERMASTER, OLDPATIENCE]          // (the act's boss last: docs/BOSSES.md. The packs of their radio kept their numbers: 39 is Old Patience's, 40 the Quartermaster's);
export const JOBS_THREE = { landfall: Landfall, ninewells: Wells, 'dust-devil': Devil, 'red-stair': Stair, 'salt-and-glass': Glass, caravan: Caravan, 'the-organ': Organ, 'tamar-by-night': Tamar, 'old-patience': Patience, 'the-quartermaster': Books };
export const CLOSING3 = CLOSING_THREE;          // what is said on the page at the end of the act
