// The inner wall of a tall box intake on a body's side (the JETS bot, round 22): a flat upright ramp that stands off the body, reaches out ahead of the lip, follows the body as
// it widens and runs on into the dark as the duct's own white wall. The kit's `splitter` follows the body's round section: in a tall mouth it came through roof and cheek in rags.
// `box`: what `intake` was given (centre, half, lean, rakeFrom, rake); `lip`: the mouth's z; `gap`: how far off the body's widest line it stands; `z1`: where the dark wall ends.
import * as K from '../airframe-kit.js';
import { wallUV } from './duct-look.js';

export function boxRamp({ body, sign = 1, box, lip, uv, gap = 0.07, ahead = 0.3, back = 0.35, deep = 1.6, fit = 0.94, thick = 0.02, holes = true }) {
  const { centre: [cx, cy], half: [hx, hy], lean = 0, rakeFrom, rake } = box, lipAt = (x, y) => lip + (x - rakeFrom[0]) * rake[0] + (rakeFrom[1] - y) * rake[1];
  const y0 = cy - hy * fit, y1 = cy + hy * fit, vs = [0, 0.09, 0.5, 0.91, 1], round = [0.12, 0.02, 0, 0.02, 0.12], out = z => body.fus(z).w + gap;
  const row = (d, r, off = 0) => vs.map((v, k) => { const y = K.lerp(y0, y1, v); let z = lipAt(out(lip), y) + d + (r ? round[k] * r : 0); const x = out(z) + (y - cy) / hy * lean + off; return [sign * x, y, z]; });
  const paint = (x, y, z) => uv(x, z), face = K.surface([row(-ahead, 1), row(-ahead * 0.5, 0), row(0, 0), row(back, 0)], paint, [sign, 0, 0]);
  const inner = K.surface([row(-ahead, 1, -thick), row(0, 0, -thick), row(back, 0, -thick)], K.COAT_UV(0.45), [-sign, 0, 0]), edge = K.litAs(K.surface([row(-ahead, 1, -thick), row(-ahead, 1)], paint, [0, 0, -1]), face), dark = [inner];
  // (it goes on as the duct's wall: the coat ends, white enamel dies away inwards)
  dark.push(K.surface([0, 0.35, 0.7, 1].map(f => row(K.lerp(back, deep, f), 0)), wallUV(0.16, 0.95), [sign, 0, 0]));
  // the wedge between it and the body, dark from a hand's breadth behind the lip on; its floor and its roof are the cowl's own
  const shut = [0, 1].map(e => vs.map((v, k) => { const y = K.lerp(y0, y1, v), z = lipAt(out(lip), y) + 0.1; return [sign * ((e ? out(z) - thick * 1.6 : cx - hx * (k % 4 ? 0.96 : 0.78)) + (y - cy) / hy * lean), y, z]; }));
  dark.push(K.surface(shut, K.COAT_UV(0.3), [0, 0, -1]));      // (round 26: its back wall is painted, and in the shade: black, a cut-out stood beside every mouth in the hall)
  // (round 23: bare up close, it was the plainest thing beside the cockpit) where the slow air is drawn off: two staggered rows of slots just inside the lip, and the joint of the ramp's
  // moving half, all in ink, four millimetres proud. 38 triangles a side.
  if (holes) {
    const dot = (v, h, d, w) => K.surface([d, d + w].map(q => [v - h, v + h].map(u => { const y = K.lerp(y0, y1, u), z = lipAt(out(lip), y) + q; return [sign * (out(z) + (y - cy) / hy * lean + 0.004), y, z]; })), K.DARK_UV, [sign, 0, 0]);
    for (let i = 0; i < 9; i++) dark.push(dot(0.13 + i * 0.09, 0.027, 0.05, 0.017), dot(0.175 + i * 0.08, 0.024, 0.115, 0.017));
    dark.push(dot(0.5, 0.44, -ahead * 0.42, 0.009));
  }
  return { skin: [face, edge], dark };
}

// The floor of a mouth on a body's back: the back itself, going on down into the dark. (The kit's `splitter` left the coat bright to the end of the hollow, with black rags across it.)
// `roof`: how high the cowl's own inside lies, over which the floor may not come out; `deep`: metres it runs in
export function backFloor({ body, sign = 1, box, lip, deep = 1.3, roof, wide = 0.96, taper = 0.13, up = 0.03, from = 0.1, n = 8 }) {
  const { centre: [cx], half: [hx], rakeFrom, rake } = box, kx = cx === 0 ? 0 : rake[0];
  return K.surface([0, 0.2, 0.45, 0.7, 1].map(f => Array.from({ length: n + 1 }, (_, i) => {
    const d = from + (deep - from) * f, x = cx + (hx * wide - taper * d) * (i / n * 2 - 1), z0 = lip + (Math.abs(x) - rakeFrom[0]) * kx, z = z0 + (rakeFrom[1] - body.topY(z0, x)) * rake[1] + d;
    return [sign * x, Math.min(body.topY(z, x) + up, roof), z];
  })), wallUV(0.2, 0.9), [0, 1, 0]);
}
