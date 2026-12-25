// Nobody flies into the north: a pair with names and a friend over the Long Sound, fighters among the icebergs, hunters sent down the Sound,
// and wrecks that come down on its walls. (The long look, with more fights and who does it: tools/northwatch.node.mjs.)
import { fight, hunters, wrecks } from './northwatch.node.mjs';
let bad = 0;
const check = (what, ok, note = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${note === '' ? '' : ' ' + note}`); };
for (const [kind, words] of [['pair', 'a pair and a friend over the Long Sound'], ['icebergs', 'four fighters among the icebergs']]) {
  const T = fight(kind, 31, 60);
  check(`${words}: none in the rock`, T.inside === 0 && T.steps > 5000, `${T.steps} steps, the nearest ${T.low.toFixed(0)} m over it`);
  check(`${words}: nor thrown up over it`, T.worst < 20 && T.pops < T.steps * 0.02, `${T.pops} lifts, the worst ${T.worst.toFixed(0)} m`);
}
const H = hunters(5);
check('three hunters fly the Sound and keep off its walls', H.on === 3 && H.after > 60 && H.least > 12, `${H.after.toFixed(0)} jet-seconds, ${H.least.toFixed(0)} m at the least`);
const W = wrecks(5);
check('a jet shot down there stops on the rock, not in it', W.n > 0 && W.deep === 0, `${W.n} came down`);
console.log(bad ? `${bad} FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
