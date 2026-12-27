// The first tenth of a second: from the finger to the jet. The real controls (src/controls.js) and the real flight (src/flight.js), sixty pictures a second, moved as a hand moves (it gathers way and slows
// down again; a thumb on glass needs longer for its 66 points than a thumb on a stick for its centimetre, a key is down at once). Counted from the moment the hand begins to move. No screen, no
// picture: what the phone itself takes to report a finger and to show a frame comes on top, and is the same for all.
// usage: node tools/firsttenth.node.mjs [table: every step of the first quarter second]
import { Flight } from '../src/flight.js';
import { Controls } from '../src/controls.js';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const heard = {}, DEG = Math.PI / 180, W = 844, H = 390; let clock = 0;
globalThis.HTMLElement = class {}; globalThis.addEventListener = (t, f) => (heard[t] ??= []).push(f);
const pad = { id: 'pad', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) }; let padIn = false;
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => (padIn ? [pad] : []) }, configurable: true });
const el = () => { const L = {}; return { hidden: true, style: {}, classList: { add() {}, remove() {}, toggle() {} }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }), addEventListener(t, f) { (L[t] ??= []).push(f); },
  fire(type, x, y) { for (const f of L[type] ?? []) f({ type, pointerType: 'touch', button: 0, pointerId: 1, clientX: x, clientY: y, timeStamp: clock * 1000, preventDefault() {} }); } }; };
const move = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u));          // a hand's own movement (least jerk)
const HANDS = { touch: { to: 60, time: 0.17 }, pad: { to: 1, time: 0.09 }, keys: { to: 1, time: 0 } };
// how: 'touch', 'pad', 'keys'. where(t): where the hand means to be, -1 to 1 (it takes its time to get there). -> each frame { t, hand, x (the stick), bank, rate (degrees a second the way it goes) }
export function hand(how, plan, secs = 2, o = {}) {
  const surface = el(), C = new Controls({ surface, stick: el(), knob: el(), boost: el(), brake: el(), missile: el(), flare: el(), target: el() }), f = new Flight({ pitch: 0 }), key = (t, c) => { for (const g of heard[t] ?? []) g({ code: c, repeat: false, target: null, preventDefault() {} }); };
  f.assist = o.assist ?? true; f.pos.set(30000, 3000, 30000); f.speed = 260; f._sync?.(); f.path.copy(f.forward); padIn = how === 'pad'; clock = 0;
  const { to, time } = HANDS[how], out = []; let from = 0, goal = 0, at = -9, step = 0, was = 0, down = false, held = null, way = Math.atan2(f.path.x, -f.path.z);
  for (let i = 0; i < secs * 60; i++) {
    const t = i / 60; clock = t;
    while (step < plan.length && plan[step][0] <= t + 1e-6) { from = was; goal = plan[step][1]; at = plan[step][0]; step++; }
    const span = time * Math.sqrt(Math.min(2, Math.abs((goal ?? 0) - from)) || 1); let v = goal === null ? 0 : from + (goal - from) * (time ? move((t - at) / span) : 1); v += (o.shake ?? 0) * Math.sin(t * 40) * (Math.abs(v) > 0.05 ? 1 : 0); was = v;
    if (o.snap && goal === 0 && from) v = from * Math.exp(-(t - at) / 0.02) * Math.cos((t - at) * 90);          // (a stick let go springs back, and a little past its middle)
    if (how === 'touch') { if (goal === null || (!goal && !from)) { if (down) { surface.fire('pointerup', 150 + v * to, 250); down = false; } } else { if (!down) { surface.fire('pointerdown', 150, 250); down = true; } surface.fire('pointermove', 150 + v * to, 250); } }
    else if (how === 'pad') pad.axes[0] = v;
    else { const k = v > 0.5 ? 'ArrowRight' : v < -0.5 ? 'ArrowLeft' : null; if (k !== held) { if (held) key('keyup', held); if (k) key('keydown', k); held = k; } }
    const s = C.poll(1 / 60), b0 = f.bank; f.update(1 / 60, { x: s.x, y: s.y, yaw: 0, boost: 0, brake: 0, level: false, highG: false });
    const now = Math.atan2(f.path.x, -f.path.z), turned = Math.atan2(Math.sin(now - way), Math.cos(now - way)); way = now; const nose = Math.atan2(f.forward.x, -f.forward.z);
    out.push({ t: t + 1 / 60, hand: v, x: s.x, bank: f.bank / DEG, roll: (f.bank - b0) * 60 / DEG, rate: turned * 60 / DEG, nose: nose / DEG });
  }
  return out;
}
const when = (list, from, fn) => { const q = list.find(e => e.t > from && fn(e)); return q ? Math.round((q.t - from) * 1000) : 9999; };
export function numbers(how) {
  const a = hand(how, [[0.2, 1]], 2), full = a.at(-1), b = hand(how, [[0.2, 1], [1.4, how === 'touch' ? null : 0]], 3), c = hand(how, [[0.2, -1], [1.4, 1]], 3), h = hand(how, [[0.2, 0.5]], 2), half = h.at(-1), sign = Math.sign(full.bank);
  const over = Math.max(...a.map(e => e.bank * sign)) - full.bank * sign;
  return { heard: when(a, 0.2, e => e.x > 0.02), seen: when(a, 0.2, e => e.bank * sign > 3), tenth: Math.round(a.find(e => e.t >= 0.3 - 1e-6).bank * sign * 10) / 10, over90: when(a, 0.2, e => e.bank / full.bank > 0.9), turns: when(a, 0.2, e => e.rate / full.rate > 0.5),
    back: when(b, 1.4, e => e.bank / full.bank < 0.1), stops: when(b, 1.4, e => e.rate / full.rate < 0.1), level: when(c, 1.4, e => e.bank * sign > 0), other: when(c, 1.4, e => e.bank / full.bank > 0.9), reply: when(c, 1.4, e => Math.abs(e.bank) < Math.abs(full.bank) - 4), half: Math.round(half.x * 100) / 100, spill: Math.round(over * 10) / 10 };
}
if (process.argv[1]?.endsWith('firsttenth.node.mjs')) {
  const N = {}; for (const how of ['touch', 'pad', 'keys']) { N[how] = numbers(how); console.log(how.padEnd(6), Object.entries(N[how]).map(([k, v]) => `${k} ${v}`).join(', ')); }
  const sprung = hand('pad', [[0.2, 1], [1.4, 0]], 3, { snap: true }), most = Math.max(...sprung.map(e => e.bank)), side = Math.sign(sprung.find(e => e.t > 1.3).bank), past = Math.max(0, ...sprung.filter(e => e.t > 1.4).map(e => -e.bank * side));
  const calm = hand('touch', [[0.2, 0.5]], 3, { shake: 0.02 }).filter(e => e.t > 1.5).map(e => e.x), wide = Math.max(...calm) - Math.min(...calm);
  check('by touch the wings are seen to go within an eighth of a second of the thumb beginning to move, by the controller within a tenth', N.touch.seen <= 125 && N.pad.seen <= 100, `${N.touch.seen} and ${N.pad.seen} ms`);
  check('a tenth of a second on: two and a half degrees by touch, seven by the controller', N.touch.tenth >= 2.5 && N.pad.tenth >= 7, `${N.touch.tenth} and ${N.pad.tenth}`);
  check('let go, the turn is over in under a third of a second, and the wings run past level by nothing to speak of, a stick that springs past its middle too', Math.max(N.touch.stops, N.pad.stops) < 330 && past < 1, `${N.touch.stops} and ${N.pad.stops} ms, ${past.toFixed(2)} degrees`);
  check('from one side hard over to the other in three quarters of a second and a bit', Math.max(N.touch.other, N.pad.other) < 780, `${N.touch.other} and ${N.pad.other} ms`);
  check('a thumb that trembles on the glass (a point and a half) moves the stick by no more than it did', wide < 0.07, wide.toFixed(3));
  console.log(fails ? `${fails} FAILED` : 'all passed');
  if (process.argv[2] === 'table') for (const how of ['touch', 'pad', 'keys']) console.log(how, hand(how, [[0, 1]], 0.4).map(e => `${Math.round(e.t * 1000)}: hand ${e.hand.toFixed(2)} stick ${e.x.toFixed(2)} bank ${e.bank.toFixed(1)}`).join(' | '));
  process.exit(fails ? 1 : 0);
}
