// The great enemies and what stands in a mission of its own: the yard in the gorge, the Ironwake, the Hollowtide, the station at Farwatch, the icebreakers.
// Some 80 KB of script that no title and no first flight needs: src/behind.js fetches it once the title is up, and main.js hands it to combat.greatFoes()
// before the missions are set up. Until then Absent stands in each place (in Node, and for the picture rig, they are here from the start).
import { Hideout } from './hideout.js';
import { Cruiser, CRUISER_PARTS } from './cruiser.js';
import { Submarine, SUB_PARTS } from './submarine.js';
import { Station } from './hideout-station.js';
import { Breakers } from './hideout-breaker.js';
import { LongNight } from './airship.js';

export function bringGreat(C, far, many, cruiserSlots, subSlots) {
  if (cruiserSlots.length !== CRUISER_PARTS || subSlots.length !== SUB_PARTS) throw new Error(`places in the fight for ${CRUISER_PARTS} parts of the cruiser and ${SUB_PARTS} of the submarine (combat.js)`);
  C.hideout = new Hideout(C, far); C.cruiser = new Cruiser(C, far, many, cruiserSlots); C.submarine = new Submarine(C, far, many, subSlots);
  C.station = new Station(C, far, many); C.breakers = new Breakers(C);
  C.longnight = new LongNight(C, far, many); C.spawnLongNight = o => C.longnight.send(o);          // (the airship: she borrows the Nightwharf's place and its parts, and is built when she is first wanted)
  return [...C.hideout.meshes, ...C.cruiser.meshes, ...C.submarine.meshes, ...C.station.meshes, ...C.breakers.meshes, ...C.longnight.meshes];
}
