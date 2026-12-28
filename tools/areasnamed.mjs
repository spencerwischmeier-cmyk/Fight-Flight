// (the countries, where src/areas/areas.js is there: tools/actstest.node.mjs)
export const AREAS = await import('../src/areas/areas.js').then(m => m.AREAS, () => null);
