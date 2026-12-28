// The skies of the Thousand Mouths, laid over the ones there are (src/sky.js says what each number does): wet air, so that every hill behind the next is paler and bluer; great heaps of cloud at noon, and a low lid that rains.
// Rough (LAND, round 34): whoever builds the country finds its own light.
export const SKY = {
  noon: { el: 52, az: 72, mie: 1.25, sat: 0.98, tint: [0.98, 1.02, 0.98], sunTint: [1.02, 1, 0.94], air: 1.7, dust: 0.15, veilK: 0.30, caps: [0, 0] },
  dawn: { mie: 1.6, air: 2.6, sat: 0.95, caps: [0, 0] }, dusk: { mie: 1.5, air: 2.4, caps: [0, 0] },
  overcast: { sat: 0.45, tint: [0.97, 1.0, 0.95], air: 2.4, damp: 0.9, caps: [0, 0] },
  // (the warm rain: grey and green, never black under the trees)
  storm: { landAmb: 2.6, sat: 0.6, tint: [0.94, 1.04, 0.98], caps: [0, 0] },
  night: { landAmb: 2.6, caps: [0, 0], air: 1.2 },
};
