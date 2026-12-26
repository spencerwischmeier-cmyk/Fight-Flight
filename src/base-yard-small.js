// Written by tools/preload.mjs from base-yard-jets.js: the parked aircraft without their shapes' long numbers. Those are `data` here too, but only
// once behind('parked') is (scenery.js begins the airfield's crew no sooner); if they never come, an empty shape.
import { behind } from './behind.js';
export const MADE = ["skin","canopy","frame","dark","nozzles","bores","seat","gear","tyre"];
export const JETS = {"sf26":{"low":-1.894,"hinge":[[-0.5,0.34,-6.95],[0.5,1.16,-3.6]]},"vg31":{"low":-2.077,"hinge":[[-0.47,0.34,-7.2],[0.47,1.12,-3.95]]}};
for (const id in JETS) Object.defineProperty(JETS[id], 'data', { get: () => behind('parked')?.JETS[id].data ?? 'AAAAAA==' });
