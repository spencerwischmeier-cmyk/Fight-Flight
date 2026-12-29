// What hurts the stand-in, by part and kind: node --import ./tools/veilhurt.mjs tools/mouthstest.node.mjs ...
import { Combat } from '../src/combat.js'; import { game } from '../src/game.js';
const h = Combat.prototype._hurt, T = new Map(); Combat.prototype._hurt = function (n, why = 'hit') { const a = this.player.damage, r = h.call(this, n, why), d = Math.round(this.player.damage - a), k = `p${(game.missions?.run?.phase ?? -1) + 1} ${why}${this.player.dead ? ' DEAD' : ''}`; const q = T.get(k) ?? [0, 0]; q[0]++; q[1] += d; T.set(k, q); return r; };
process.on('exit', () => console.log([...T].sort((a, b) => b[1][1] - a[1][1]).map(([k, q]) => `${k}: ${q[0]}x ${q[1]}`).join(' | ')));
