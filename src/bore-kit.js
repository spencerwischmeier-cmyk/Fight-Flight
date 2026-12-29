// What BORE's three missions share beside BELLS' kit (src/peak-kit.js).  No page in it: it runs in Node.
import { High } from './peak-kit.js';
export * from './peak-kit.js';

export class Deep extends High {
  // A target that is hidden has lent its place in the fight back, and the next to be put down would be given it: so those are held while others are laid
  stand(list) { const H = this.own.filter(r => r.hid && !r.dead); for (const r of H) r.e.alive = true; const out = super.stand(list); for (const r of H) r.e.alive = false; return out; }
}
