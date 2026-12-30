// How the Nightwharf is drawn: one material for both halves of the hull, and the few pieces that move (turrets, the
// radar's dish, the leaves over the core) as instanced meshes. Eight draw calls at most near by, two from far off.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { PAINT_NORMAL } from './foe-paint.js';
import { wornMaterial, wear, FITTINGS } from './foe-worn.js';
import { SCALE, PARTS, CORE, BREAK, buildFortressHull, buildFortressPiece } from './fortress-shape.js';
import { DECK as FLAT, MAST_DOWN, MAST_GLSL } from './carrier-shape.js';

export const PART_SLOTS = PARTS.length + 1;          // (slot 0 is the ship itself)

// The carrier's flight deck, worked out where it is looked at (metres of the ship's own; no picture): the landing run's
// lines and lamps, two catapults, the line nobody parks over, lifts, rubber, oil, and the eyes the aircraft are tied down to.
// (what is finer than a pixel is measured before the question whether this is deck at all: only the deck pays for the rest)
const g1 = x => x.toFixed(4);
export const FLIGHT_DECK = `
            float flat_ = step(0.9, vFace.y) * step(${g1(FLAT.y - 0.05)}, vShip.y) * step(vShip.y, ${g1(FLAT.y + 0.05)});
            vec2 rel = vShip.xz - vec2(${g1(FLAT.run.x0)}, ${g1(FLAT.run.z0)}), sc = vec2(${g1(Math.sin(FLAT.angle))}, ${g1(Math.cos(FLAT.angle))});
            float u = -dot(rel, sc), v = rel.x * sc.y - rel.y * sc.x, wu = fwidth(u) + 1e-3, wv = fwidth(v) + 1e-3, wx = fwidth(vShip.x) + 1e-3, wz = fwidth(vShip.z) + 1e-3, av = abs(v);
            if (flat_ > 0.5) {
            #define BAR(d, h, w) (clamp(((h) - abs(d)) / (w) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * (h) / (w)))
            float onRun = clamp((u + 4.0) / wu, 0.0, 1.0) * clamp((210.0 - u) / wu, 0.0, 1.0), n1 = fract(sin(dot(floor(vShip.xz / 6.1), vec2(12.99, 78.23))) * 43758.5);
            float soft1 = sin(vShip.x * 0.21 + 1.7 * sin(vShip.z * 0.05)) * sin(vShip.z * 0.083 + 1.3 * sin(vShip.x * 0.11)), soft2 = sin(vShip.x * 1.3 + 2.0 * sin(vShip.z * 0.31)) * sin(vShip.z * 0.57 + 2.0 * sin(vShip.x * 0.23));
            vec3 deck = diffuseColor.rgb * (0.94 + 0.12 * n1) * (1.0 + 0.16 * soft1 + 0.07 * soft2);
            // rubber, thickest where the wheels first touch, and soot drawn back along the catapult
            float tyre = exp(-pow((av - 1.7) / 1.25, 2.0)) + 0.5 * exp(-v * v / 26.0), streak = 0.72 + 0.28 * sin(v * 9.0 + sin(u * 0.07) * 1.5) * clamp(1.0 - wv * 3.0, 0.0, 1.0);
            deck *= 1.0 - 0.62 * clamp(tyre, 0.0, 1.0) * streak * exp(-pow((u - 66.0) / 34.0, 2.0)) - 0.25 * exp(-v * v / 9.0) * onRun;
            float cz = clamp((-40.0 - vShip.z) / wz, 0.0, 1.0) * clamp((vShip.z + 147.0) / wz, 0.0, 1.0), c1 = vShip.x - ${g1(FLAT.cat.x)}, c2 = vShip.x + 8.0;
            deck *= 1.0 - 0.3 * cz * (exp(-c1 * c1 / 7.0) + 0.6 * exp(-c2 * c2 / 7.0));
            // tie-down eyes, seen only from close by
            vec2 eye = fract(vShip.xz / 2.6) * 2.6 - 1.3; float nearBy = clamp(1.0 - max(wx, wz) * 7.0, 0.0, 1.0); deck *= 1.0 - 0.55 * nearBy * (1.0 - smoothstep(0.09, 0.13, length(eye)));
            // the island stands over its own foot
            vec2 isle = max(abs(vShip.xz - vec2(26.7, 27.0)) - vec2(5.0, 23.0), 0.0); deck *= 1.0 - 0.5 * exp(-dot(isle, isle) / 5.0);
            float worn = 0.72 + 0.28 * fract(sin(dot(floor(vShip.xz * 1.7), vec2(39.3, 11.1))) * 1753.5) * nearBy + 0.14 * soft2, white = 0.0, yellow = 0.0, red = 0.0;
            white = max(white, BAR(av - 12.6, 0.42, wv) * onRun);
            white = max(white, BAR(v, 0.42, wv) * onRun * step(0.42, fract(u / 15.0)));
            white = max(white, BAR(av - 4.6, 0.26, wv) * onRun);
            white = max(white, clamp((11.0 - abs(u - 9.0) - 4.0) / wu + 0.5, 0.0, 1.0) * step(av, 11.4) * step(1.0, av) * BAR(fract(v / 1.9) * 1.9 - 0.95, 0.52, wv));
            float foul = v - 16.2 - 0.09 * max(0.0, 40.0 - u); red = BAR(foul, 0.34, wv) * onRun * clamp((196.0 - u) / wu, 0.0, 1.0); white = max(white, red * step(0.5, fract(u / 6.0))); red *= 1.0 - step(0.5, fract(u / 6.0));
            yellow = max(yellow, BAR(vShip.x - 18.2, 0.16, wx) * step(vShip.z, 58.0) * step(-34.0, vShip.z));
            white = max(white, cz * (BAR(abs(c1) - 1.15, 0.14, wx) + BAR(abs(c2) - 1.15, 0.14, wx)));
            // lift edges: warning stripes round a rectangle
            for (int i = 0; i < 2; i++) { vec2 lp = abs(vShip.xz - (i == 0 ? vec2(27.4, -60.0 + 21.0) : vec2(-34.0, 58.0))) - (i == 0 ? vec2(6.0, 9.5) : vec2(5.0, 9.5)); float rim = max(lp.x, lp.y); yellow = max(yellow, BAR(rim, 0.3, max(wx, wz)) * step(0.5, fract((vShip.x + vShip.z) / 2.2))); }
            deck = mix(deck, vec3(0.62, 0.62, 0.57), clamp(white * worn, 0.0, 1.0)); deck = mix(deck, vec3(0.64, 0.4, 0.03), clamp(yellow * worn, 0.0, 1.0)); deck = mix(deck, vec3(0.42, 0.04, 0.025), clamp(red * worn, 0.0, 1.0));
            // the catapults' slots: a steel lip and the dark between
            deck = mix(deck, vec3(0.19), cz * max(BAR(c1, 0.34, wx), BAR(c2, 0.34, wx))); deck = mix(deck, vec3(0.012), cz * max(BAR(c1, 0.09, wx), BAR(c2, 0.09, wx)));
            // the shield's bed, let into the deck
            vec2 bed = abs(vShip.xz - vec2(${g1(FLAT.cat.x)}, ${g1(FLAT.shieldZ + 2.1)})) - vec2(5.6, 2.5); deck = mix(deck, vec3(0.1), step(max(bed.x, bed.y), 0.0) * 0.8); deck = mix(deck, vec3(0.02), BAR(max(bed.x, bed.y), 0.08, max(wx, wz)));
            diffuseColor.rgb = deck;
            // lamps let into the run, and after dark a pool of light from the island
            float bulbs = BAR(length(vec2(v, mod(u + 6.0, 12.0) - 6.0)), 0.2, max(wu, wv)) + BAR(length(vec2(av - 12.6, mod(u, 12.0) - 6.0)), 0.18, max(wu, wv));
            deckGlow = uLights * (vec3(3.4, 3.2, 2.6) * bulbs * onRun + vec3(1.0, 0.72, 0.42) * diffuseColor.rgb * 0.9 * exp(-max(0.0, 24.0 - vShip.x) / 9.0) * exp(-pow((vShip.z - 24.0) / 38.0, 2.0)));
            }`;

// Her sides and her island, worked out in the same way: doors, louvres, hose boxes, pipes and cable runs on the island's walls,
// openings, gratings, ladders and draught marks on the hull, each with a lit edge and a shadow under it; nothing where they would
// be finer than a pixel. Only on what is painted as plate (windows, figures and lamps keep their own faces).
export const SHIP_SIDE = `
            if (flat_ < 0.5) {
              float isle = step(${g1(FLAT.y + 0.05)}, vShip.y), plain = (1.0 - step(vShip.x, 22.4) * step(vShip.y, 25.6) * isle * step(0.6, vFace.x)) * step(0.2, vColor.r) * step(vColor.r, 0.46) * step(vTag.y, 0.01) * step(vFace.y, isle > 0.5 ? 0.75 : 0.94);
              vec2 size = isle > 0.5 ? vec2(2.9, 2.5) : vec2(8.2, 3.6), g = vec2((vFace.x > vFace.z ? vShip.z : vShip.x) + 171.0, vShip.y - (isle > 0.5 ? 19.0 : 5.7)) / size, id = floor(g), p = (fract(g) - 0.5) * size;
              float r = fract(sin(dot(id + step(0.0, vShip.x) * 7.0 + step(vFace.x, vFace.z) * 13.0, vec2(12.99, 78.23))) * 43758.5), seen = clamp(1.35 - pxs * (isle > 0.5 ? 3.4 : 1.7), 0.0, 1.0) * plain, soft = pxs + 0.02;
              #define BOX(cx, cy, hw, hh) max(abs(p.x - (cx)) - (hw), abs(p.y - (cy)) - (hh))
              #define IN(d) clamp(0.5 - (d) / soft, 0.0, 1.0)
              vec3 c = diffuseColor.rgb; float put = 0.0, under = 0.0;
              if (isle > 0.5) {
                if (r < 0.26) { put = IN(BOX(0.2, -0.22, 0.4, 0.92)); under = IN(BOX(0.13, -0.3, 0.52, 1.02)); c *= mix(1.25, 0.62, IN(BOX(0.2, -0.22, 0.3, 0.8))); c *= 1.0 - 0.6 * IN(BOX(0.42, -0.25, 0.05, 0.16)); }          // a door, its handle
                else if (r < 0.42) { put = IN(BOX(-0.3, 0.3, 0.78, 0.5)); under = IN(BOX(-0.38, 0.18, 0.86, 0.6)); c *= mix(0.3, 1.2, smoothstep(0.35, 0.65, abs(fract(p.y / 0.2) * 2.0 - 1.0))); }          // louvres
                else if (r < 0.52) { put = IN(BOX(0.5, -0.55, 0.26, 0.34)); under = IN(BOX(0.43, -0.65, 0.32, 0.4)); c = vec3(0.4, 0.045, 0.03); }          // a hose box
                else if (r < 0.72) { float q = abs(abs(p.x + 0.4) - 0.16); put = IN(q - 0.055); under = IN(abs(p.x + 0.47) - 0.36); c *= 1.3; }          // two pipes, all the way up
                under = max(under, IN(abs(p.y - 1.14) - 0.05) * 0.8);          // each deck's seam
              } else if (vShip.y > 5.7 && vShip.y < 16.6) {
                if (r < 0.2) { put = IN(BOX(0.3, 0.0, 1.9, 0.86)); under = IN(BOX(0.22, -0.12, 2.1, 1.0)); c = mix(c * 0.12, c * 1.15, IN(abs(p.y + 0.25) - 0.045) + IN(abs(fract(p.x / 0.95) - 0.5) * 0.95 - 0.04) * step(p.y, -0.25)); }          // an opening in her side, a rail across it
                else if (r < 0.34) { put = IN(BOX(-1.0, 0.2, 1.2, 0.7)); under = IN(BOX(-1.1, 0.06, 1.3, 0.8)); c *= mix(0.28, 1.15, smoothstep(0.35, 0.65, abs(fract(p.y / 0.28) * 2.0 - 1.0))); }          // a grating
                else if (r < 0.46) { float up_ = max(abs(p.x - 2.0) - 0.26, -9.0); put = IN(up_) * max(step(0.5, fract(vShip.y / 0.42)), IN(abs(abs(p.x - 2.0) - 0.24) - 0.04)); under = IN(abs(p.x - 1.94) - 0.3) * 0.5; c *= 1.35; }          // a ladder
                else if (r < 0.56) { put = IN(length(p - vec2(-2.0, 0.3)) - 0.34); under = IN(length(p - vec2(-2.06, 0.2)) - 0.42); c *= 0.3; }          // a pipe's mouth, and what has run out of it
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.1, 0.05), seen * step(0.46, r) * step(r, 0.56) * IN(abs(p.x + 2.0) - 0.2) * step(p.y, 0.3) * 0.5);
              }
              // frames show through the plating of the flare
              float rib = fract(vShip.z / 2.4), flare = (1.0 - isle) * step(0.3, vFace.y) * step(9.0, vShip.y) * step(vFace.y, 0.94) * clamp(1.4 - pxs * 1.8, 0.0, 1.0); diffuseColor.rgb *= 1.0 + flare * (0.22 * smoothstep(0.06, 0.0, abs(rib - 0.44)) - 0.4 * smoothstep(0.07, 0.0, abs(rib - 0.5)));
              diffuseColor.rgb *= 1.0 - 0.5 * under * seen; diffuseColor.rgb = mix(diffuseColor.rgb, c, put * seen);
              // what stands over it keeps the light off: under the deck's edge, at the foot of the island, under each gallery
              float shade = 1.0 - 0.3 * exp(-abs(17.1 - vShip.y) * 1.6) * step(vShip.y, 17.1) - 0.35 * exp(-max(vShip.y - 19.0, 0.0) * 1.3) * isle;
              diffuseColor.rgb *= mix(1.0, shade, step(vFace.y, 0.9));
              // draught marks at stem and stern, salt dried where the spray reaches, and the anchor's rust
              float mark = step(vShip.y, 9.0) * step(2.7, vShip.y) * step(fract(vShip.y / 0.8), 0.45) * IN(abs(abs(vShip.z + 2.0) - 126.0) - 0.22) * step(0.4, vFace.x) * clamp(1.4 - pxs * 3.0, 0.0, 1.0);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6), mark);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.4, 0.42, 0.42), side * 0.3 * (1.0 - isle) * exp(-max(vShip.y - 2.6, 0.0) / 1.6) * (0.5 + 0.5 * sin(vShip.z * 0.7 + 3.0 * sin(vShip.z * 0.19))));
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.07, 0.03), 0.55 * step(vShip.y, 9.4) * exp(-pow((vShip.z + 126.0) / 0.9, 2.0)) * step(0.4, vFace.x) * (0.6 + 0.4 * sin(vShip.z * 9.0)));
            }`;

// The ship's paint: the corners' own colours, plating drawn by sums (no picture, so no memory: seams every few metres and
// no two plates quite the same grey, faded out where they would be finer than a pixel), its own lights, and for each
// part one number, `life`: 1 as it is, over 1 a flash as it is hit, 0 burnt black, crumpled and dark.
// at sea: 1 for a ship of the sea (src/cruiser-look.js): planked decks and a red foot instead of the Nightwharf's stripes, and
// nothing drawn under the water; 2 for the carrier (src/carrier.js): that, and a flight deck with all that is painted on it.
// One shader for all of them.
// life.wounds: where it was hit (its own metres, how wide): burnt into the plating there (see `wound`).
export const WOUNDS = 6;
export const noWounds = () => ({ value: Array.from({ length: WOUNDS }, () => new THREE.Vector4()) });
// grow: { scale: how many times its shape's metres it is flown at (plates, seams, runs and windows are laid out in true metres), marks: the Nightwharf's own stripes, ports: [as far out as |x|, from y, to y,
// how many of them burn]: rows of small windows, each a metre wide, worked out here: no triangles; thin: how much of the haze and the cloud before it is let count (a boss is seen through half of both);
// skin: { value: Vector4 } for the airship's cloth (what glows 0.003): burnt away forward of x (metres), lit from inside y, torn open before her heart z, w: how strongly her seams breathe }
export function fortressMaterial(far, life, lights, atSea = 0, grow = null) {
  const wounds = atSea < 2 ? life.wounds ??= noWounds() : noWounds();          // (the carrier keeps none)
  const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.22 }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh);
    sh.uniforms.uMast = atSea === 2 ? MAST_DOWN : { value: 0 };          // (one shader for all of them, so all of them have the word)
    sh.uniforms.uLife = life; sh.uniforms.uLights = lights; sh.uniforms.uSea = { value: atSea }; sh.uniforms.uWound = wounds; sh.uniforms.uGrow = { value: new THREE.Vector4(grow?.scale ?? 1, grow ? +!!grow.marks : 1, grow?.thin ?? 1, grow?.shine ?? 0) }; sh.uniforms.uSkin = grow?.skin ?? { value: new THREE.Vector4(-1e6, 0, 0, 0) }; sh.uniforms.uPorts = { value: new THREE.Vector4(...(grow?.ports ?? [0, 0, 0, 0])) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 aTag; uniform float uLife[${PART_SLOTS}]; varying vec2 vTag; varying vec3 vShip; varying vec3 vFace;\n${MAST_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = mastDown(transformed);
        float life = uLife[int(aTag.x + 0.5)];
        vTag = vec2(life, aTag.y); vShip = position; vFace = abs(normal);
        if (life < 0.5) transformed += 0.75 * vec3(sin(position.z * 1.7 + position.y), sin(position.x * 2.3 + position.z * 0.9) - 0.5, sin(position.y * 3.1 + position.x));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vTag; varying vec3 vShip; varying vec3 vFace; uniform float uLights, uSea; uniform vec4 uGrow, uPorts, uSkin; uniform vec4 uWound[${WOUNDS}]; uniform sampler2D uGrit; float swells = 0.0, weather = 0.0; vec3 deckGlow = vec3(0.0);\n${FITTINGS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 on = (vFace.y > 0.6 ? vShip.xz : vFace.x > vFace.z ? vShip.zy : vShip.xy) * uGrow.x;
          // (each row of plates starts somewhere else and no two rows alike, or it reads as brickwork)
          float row = floor(on.y / 3.4);
          vec2 cell = vec2(on.x / 7.2 + fract(sin(row * 12.99) * 437.58), on.y / 3.4);
          float px = max(fwidth(cell.x) * 2.0, fwidth(cell.y)), show = clamp(1.0 - px * 3.5, 0.0, 1.0);
          vec2 edge = min(fract(cell), 1.0 - fract(cell)) * vec2(7.2, 3.4);
          float seam = 1.0 - smoothstep(0.012, 0.03 + px * 1.6, min(edge.x, edge.y));
          float plate = fract(sin(dot(floor(cell), vec2(12.99, 78.23))) * 43758.5), wide = fract(sin(dot(floor(on / vec2(23.0, 9.0)), vec2(39.3, 11.1))) * 1753.5);
          diffuseColor.rgb *= mix(1.0, (0.92 + 0.13 * plate) * (1.0 - 0.3 * seam), show) * (0.86 + 0.2 * wide);
          // dirt drawn back along the sides, and paint: a cream band round each wing, warning stripes about the core's pit
          float run = fract(sin(floor(vShip.y * 1.9) * 17.3 + floor(vShip.z / 17.0) * 5.1) * 913.7);
          if (vFace.x > 0.6) diffuseColor.rgb *= 1.0 - 0.16 * run * show;
          float ax = abs(vShip.x), wing = step(84.0, ax) * step(ax, 88.5) * step(0.5, vFace.y) * step(-6.0, vShip.y) * step(2.0, vShip.z) * (1.0 - uSea) * uGrow.y;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.55, 0.43), wing);
          float pit = length(vShip.xz - vec2(0.0, 12.0)), ring = step(7.7, pit) * step(pit, 9.7) * step(0.8, vFace.y) * step(7.0, vShip.y) * step(vShip.y, 9.6) * (1.0 - uSea) * uGrow.y;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.03), vec3(0.62, 0.36, 0.04), step(0.5, fract((vShip.x + vShip.z) * 0.42))), ring);
          if (uSea > 0.5) {
            // red below the load line, a black band over it, rust run down from the scuppers; planks on what is painted as wood
            float side = step(vFace.y, 0.6), foot = vShip.y + 0.35 * sin(vShip.z * 0.05);
            float weep = smoothstep(0.86, 1.0, fract(sin(floor(vShip.z / 1.9) * 91.7) * 437.5)) * smoothstep(-2.0, 13.0, vShip.y) * step(vShip.y, 14.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.085, 0.035), side * weep * 0.4 * show);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02), side * step(foot, 2.6));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.035, 0.022), side * step(foot, 1.3));
            float wood = step(0.6, vFace.y) * step(1.35, vColor.r / max(vColor.b, 0.001)) * step(vColor.r, 0.3), plank = vShip.x / 0.42, pw = max(fwidth(plank), 0.001), near = clamp(1.0 - pw * 1.6, 0.0, 1.0);
            diffuseColor.rgb *= mix(1.0, (0.8 + 0.36 * fract(sin(floor(plank) * 12.9 + floor(vShip.z / 6.5 + fract(sin(floor(plank) * 7.7) * 91.0)) * 3.3) * 437.5)) * (1.0 - 0.45 * smoothstep(0.34, 0.5, abs(fract(plank) - 0.5))), wood * near);
            if (uSea > 1.5) { float pxs = max(max(fwidth(vShip.x), fwidth(vShip.z)) * 0.7, fwidth(vShip.y));${FLIGHT_DECK}${SHIP_SIDE}
            }
          }
          if (uSea < 1.5) {
            // what years at sea and in the air have done (round 16; read from the game's own noise): plates faded each its own way, rust or oil run down
            // from every ledge, stained decks, the plating dished between its frames. (Not on the carrier: she has her own, above.)
            vec4 a = texture2D(uGrit, on * 0.019 + 0.3), b = texture2D(uGrit, on * 0.11 + 0.6), d = texture2D(uGrit, vec2(on.x * 0.052, on.y * 0.0055 + 0.1)), e = texture2D(uGrit, vec2(on.x * 0.23, on.y * 0.014));
            float wall = step(vFace.y, 0.6), pm = max(length(dFdx(vShip)), length(dFdy(vShip))) * uGrow.x, run2 = smoothstep(0.50, 0.70, d.g * 0.6 + e.r * 0.45); vec3 ran = mix(vec3(0.045, 0.036, 0.028), vec3(0.135, 0.058, 0.027), uSea);
            diffuseColor.rgb *= 0.72 + 0.50 * a.r; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.06, 0.94), smoothstep(0.45, 0.6, b.g));
            diffuseColor.rgb = mix(diffuseColor.rgb, ran * (0.7 + 0.6 * e.g), wall * run2 * mix(0.42, 0.62, uSea));
            float spill = smoothstep(0.54, 0.68, a.g * 0.5 + b.r * 0.5) * (1.0 - wall); diffuseColor.rgb = mix(diffuseColor.rgb, ran, 0.42 * spill); weather = wall * run2 * 0.2 - 0.25 * spill - 0.2 * (a.g - 0.5);
            if (vTag.y > 0.05) { diffuseColor.rgb *= mix(0.10, 1.0, smoothstep(0.2, 1.0, uLights)); weather -= 0.4; }          // (a window by day is dark glass, whatever burns behind it)
            if (uSea > 0.5 && vShip.y < 7.0) {          // (the foot of her side, where no line is ruled: old red faded in patches, weed and slime as high as the sea comes, wet and shining, salt dried in streaks over it: round 19)
              float low = vShip.y + (a.r - 0.5) * 2.4 + (e.g - 0.5) * 1.8, line = vShip.y + 0.35 * sin(vShip.z * 0.05) + (b.r - 0.5) * 0.7;
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.060, 0.030, 0.026), vec3(0.165, 0.050, 0.038), b.g * 0.6 + a.g * 0.4) * (0.7 + 0.6 * d.r), wall * (1.0 - smoothstep(1.1, 1.5 + pm, line)) * 0.85);
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.026, 0.034, 0.016), vec3(0.075, 0.058, 0.038), b.g), wall * (1.0 - smoothstep(0.1, 1.9, low)) * 0.7);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.275, 0.26), wall * smoothstep(1.5, 2.6, low) * (1.0 - smoothstep(2.8, 6.2, low)) * smoothstep(0.50, 0.66, e.r * 0.6 + b.r * 0.4) * 0.4);
              weather -= 0.4 * wall * (1.0 - smoothstep(0.6, 3.2, low));
            }
            if (uSea > 0.5 && vFarWorld.y < 2.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.44, 0.45), min(0.8, 0.15 + 1.4 * smoothstep(0.40, 0.62, a.g)) * (1.0 - smoothstep(0.1, 0.35 + 1.5 * b.r * e.r + pm, vFarWorld.y - 0.8 * b.g)));          // (the wash against her, wherever the sea meets her: afloat, heeling, going under)
            if (wall > 0.5 && pm < 0.45 && vShip.y > (uSea > 0.5 ? 14.8 : 9.6) && (uSea > 0.5 || (vShip.z < 40.0 && abs(vShip.x) < 14.0))) {          // (what hangs on the walls of a warship: runs of pipe, ladders, louvres, lockers, each with its bit of shade: round 19)
              vec2 fit = fittings(on, vFace.z * 5.0, 4.6, pm) * (1.0 - smoothstep(0.2, 0.45, pm)); diffuseColor.rgb *= 1.0 + 0.30 * fit.x - 0.62 * fit.y * (1.0 - fit.x); weather -= 0.1 * fit.x;
            }
            if (uPorts.w > 0.0 && wall > 0.5 && vTag.y < 0.01 && abs(vShip.x) < uPorts.x && vShip.y > uPorts.y && vShip.y < uPorts.z && !(uGrow.y > 0.5 && vShip.z > 40.0 && vShip.y > 8.6) && vTag.x > 0.5) {          // (its people's windows, a metre wide on decks 3.4 m apart: some decks, some rooms of them; further off the light of so many)
              float dk = on.y / 3.4, some = step(0.40, fract(sin(floor(dk) * 7.31 + floor(on.x / 47.0) * 3.71) * 437.58)); vec2 w2 = vec2(on.x / 2.7, dk), i2 = floor(w2), q2 = abs(fract(w2) - 0.5) * vec2(2.7, 3.4);
              float room = fract(sin(dot(i2, vec2(12.99, 78.23))) * 43758.5), burns = step(1.0 - uPorts.w, room), pane = clamp(0.5 - max(q2.x - 0.52, q2.y - 0.46) / (pm + 0.03), 0.0, 1.0), wide2 = smoothstep(0.5, 1.8, pm), on2 = mix(pane * burns, 0.17 * uPorts.w, wide2) * some;
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), pane * some * (1.0 - wide2)); deckGlow += mix(vec3(1.0, 0.60, 0.26), vec3(0.62, 0.84, 1.0), step(0.86, fract(room * 7.7))) * on2 * (0.7 + 1.5 * fract(room * 13.1)) * uLights * 1.5;
            }
            if (vTag.y > 0.001 && vTag.y < 0.005) {          // (the airship's skin: black cloth drawn over ribs 21.85 m apart; src/airship-shape.js)
              vec4 c1 = texture2D(uGrit, vShip.zy * vec2(0.0043, 0.011) + 0.2), c2 = texture2D(uGrit, vShip.zy * 0.031 + 0.7), c3 = texture2D(uGrit, vec2(vShip.z * 0.09, vShip.y * 0.006)); float rib = abs(fract((vShip.z + 296.0) / 21.852 + 0.5) - 0.5) * 21.852, near2 = clamp(1.2 - pm * 0.5, 0.0, 1.0);
              diffuseColor.rgb = vColor.rgb * (0.62 + 0.75 * c1.r) * (1.0 + 0.35 * (c3.r - 0.5)) * (1.0 - 0.45 * near2 * smoothstep(0.35, 0.05, abs(rib - 1.3))); weather = -0.16 + 0.3 * (c2.r - 0.5); swells = 0.0;
              float heart = length(vec2((vShip.z + 62.0) / 62.0, (vShip.y - 2.0) / 30.0)) + (c2.r - 0.5) * 0.9 + (c1.g - 0.5) * 0.5, hole = uSkin.z * 1.12, left = vShip.z + (c1.r - 0.5) * 70.0 + (c2.g - 0.5) * 34.0 - uSkin.x;
              if (left < 0.0 || (uSkin.z > 0.01 && heart < hole)) discard;
              float ember = exp(-left / 7.0) + (uSkin.z > 0.01 ? exp(-(heart - hole) * 9.0) : 0.0), beat = 0.6 + 0.4 * c2.b;
              // (from inside: the cloth lit between the ribs, the ribs themselves dark across it, gas burning blue along them)
              float lit3 = uSkin.y * smoothstep(1.0, 6.5, rib) * (0.25 + 0.9 * c1.g) * (0.35 + 0.65 * exp(-abs(vShip.z + 62.0) / 130.0));
              deckGlow += vec3(1.0, 0.34, 0.06) * (ember * 5.0 * beat + lit3 * 0.62) + vec3(0.10, 0.42, 1.0) * uSkin.y * exp(-rib * rib * 1.6) * (0.5 + 0.9 * c3.g) * 0.9 + vec3(0.022, 0.056, 0.066) * uSkin.w * exp(-rib * rib * 0.10) * uLights;
            }
            if (vTag.y > 0.005 && vTag.y < 0.01) {          // (her ribs: red-hot where the fire has just been, cooling behind it, breathing with what still burns)
              float gone = uSkin.x - vShip.z, h1 = texture2D(uGrit, vShip.zy * 0.017 + 0.4).g, hot = gone > 0.0 ? 0.16 + 1.3 * exp(-gone / 170.0) : 0.35 * uSkin.y * exp(-abs(vShip.z + 62.0) / 60.0);
              diffuseColor.rgb *= 0.35; deckGlow += vec3(1.0, 0.27, 0.045) * hot * (0.35 + 1.3 * h1) * 1.5;
            }
            // where it was hit: the plating holed and torn outward, black round that, the soot drawn up a ship's side or back along an aircraft's
            if (uWound[0].w > 0.0) { vec4 g = texture2D(uGrit, on * 0.27 + 0.4); for (int i = 0; i < ${WOUNDS}; i++) { float w = uWound[i].w; if (w <= 0.0) break;
              vec3 q = (vShip - uWound[i].xyz) / w; vec3 s = uSea > 0.5 ? vec3(q.x, q.y > 0.0 ? q.y * 0.45 : q.y, q.z) : vec3(q.xy, q.z > 0.0 ? q.z * 0.32 : q.z); float rag = (b.r - 0.5) * 1.5 + (g.g - 0.5) * 1.1, soot = 1.0 - smoothstep(0.7, 2.3, length(s) + rag * 0.7 + (e.g - 0.5) * 1.2), d = length(q) + rag, hole = 1.0 - smoothstep(0.62, 0.70 + pm, d), lip = (1.0 - smoothstep(0.75, 1.05 + pm, d)) * (1.0 - hole);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.016, 0.014, 0.013), soot * 0.92); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.165, 0.145), lip * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004), hole); weather = mix(weather, 0.3, soot); deckGlow += vec3(0.9, 0.19, 0.02) * hole * smoothstep(0.56, 0.72, g.r) * 0.5; } }
            swells = clamp(1.5 - pm * 1.6, 0.0, 1.0) * 0.035 * wall * cos(on.x * 2.3) * (0.5 + 0.5 * cos(on.y * 1.85)) * (0.4 + 0.6 * plate);
            if (vTag.y > 0.001 && vTag.y < 0.01) swells = 0.0;          // (cloth is not dished as plates are)
          }
          diffuseColor.rgb *= vTag.x < 0.999 ? mix(0.1, 1.0, vTag.x) : 1.0;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + weather, 0.25, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (uSea < 1.5) ' + PAINT_NORMAL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += vColor.rgb * vTag.y * (uSea > 1.5 ? uLights : uLights * uLights) * clamp(vTag.x, 0.0, 1.0) + vec3(0.5, 0.3, 0.14) * max(vTag.x - 1.0, 0.0) + deckGlow;\n        // (the airship under the lights of the north: green along her back and her edges, or from above she is a hole in a dark sea)\n        if (uSea < 0.5 && vTag.y > 0.001 && vTag.y < 0.005) { float back = max(dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.0), edge = 1.0 - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += vec3(0.020, 0.070, 0.060) * (0.45 * back * back + 1.6 * edge * edge * edge * (0.25 + back)) * uSkin.w; }\n        // (at sea what faces down is lit from the water: without it the flare under a deck is a black band)\n        if (uSea > 0.5) totalEmissiveRadiance += diffuseColor.rgb * uHaze * 0.3 * max(0.1 - dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.0);')
      .replace('airLeft(uHazeB * dist', 'airLeft(uHazeB * uGrow.z * dist').replace(', cloudInFront(dist));', ', cloudInFront(dist) * mix(1.0, uGrow.z, smoothstep(700.0, 2600.0, dist)));')
      .replace('#include <dithering_fragment>', 'if (vFarWorld.y < 0.0) discard;\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'far-fortress';
  return mat;
}

const TURRETS = PARTS.filter(p => p.kind === 'turret'), RADAR = PARTS.find(p => p.kind === 'radar');
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _flat = new THREE.Vector3(1, 0.45, 1);
const FLIP = new THREE.Quaternion(0, 0, 1, 0);          // (a turret under the belly hangs upside down)

export class FortressMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 };
    const mat = fortressMaterial(far, this.life, this.lights, 0, { scale: SCALE, marks: true, thin: 0.5, ports: [15.6, -15.2, 26, 0.5] });
    const one = (half, simple) => { const m = new THREE.Mesh(buildFortressHull(half, simple), mat); m.frustumCulled = true; m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; return m; };
    this.near = [one(0, false), one(1, false)]; this.simple = [one(0, true), one(1, true)];
    this.house = many(buildFortressPiece('house'), TURRETS.length); this.barrels = many(buildFortressPiece('barrels'), TURRETS.length);
    this.dish = many(buildFortressPiece('dish'), 1); this.leaf = many(buildFortressPiece('leaf'), 2);
    this.pieces = [this.house, this.barrels, this.dish, this.leaf]; const worn = wornMaterial(far, far?.uGrit?.value, 1); for (const m of this.pieces) wear(m, worn);          // (their steel as worn as the hull's: src/foe-worn.js)
    this.all = [...this.near, ...this.simple, ...this.pieces];
  }
  // warm: left in the picture, empty of anything to see, for the first frames, so its shader is built on the title screen
  hide(warm = false) {
    for (const m of this.pieces) { m.count = 0; m.visible = warm; }
    // (the hull too, shrunk to nothing: the graphics card has its corners before the ship is ever met)
    for (const m of this.near) { m.visible = warm; m.frustumCulled = !warm; if (warm) m.matrixWorld.makeScale(1e-6, 1e-6, 1e-6); }
    for (const m of this.simple) { m.visible = warm; m.frustumCulled = !warm; if (warm) m.matrixWorld.makeScale(1e-6, 1e-6, 1e-6); }
  }
  _put(mesh, half, at, quat, scale, shade) {
    const i = mesh.count++, c = mesh.instanceColor.array;
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade;
    _m.compose(at, quat, scale).premultiply(half); mesh.setMatrixAt(i, _m);
  }
  // halves: the two halves' places (Matrix4). state: { near, aim: [[turn, raise], ...] in the ship's own frame for each
  // turret, dish (angle), open (0 to 1) }. `life` is written by the caller.
  draw(halves, state) {
    const L = this.life.value;
    for (let h = 0; h < 2; h++) {
      const a = this.near[h], b = this.simple[h];
      a.visible = state.near; b.visible = !state.near;
      (state.near ? a : b).matrixWorld.copy(halves[h]);
    }
    for (const m of this.pieces) m.count = 0;
    if (state.near) {
      for (let i = 0; i < TURRETS.length; i++) {
        const p = TURRETS[i];
        const life = L[p.tag], live = life > 0.5, H = halves[p.half], s = live ? 1 + (life - 1) * 1.6 : 0.12;
        _q.setFromEuler(_e.set(0, state.aim[i][0], live ? 0 : 0.14)); if (p.up < 0) _q.premultiply(FLIP);
        _p.fromArray(p.at); this._put(this.house, H, _p, _q, live ? _one : _flat, s);
        // (its barrels ride the house at the height of its mantlet; a dead one's hang down)
        _p.y += p.up * (live ? 0.9 : 0.2);
        _q2.setFromEuler(_e.set(live ? state.aim[i][1] : -0.3, state.aim[i][0], 0)); if (p.up < 0) _q2.premultiply(FLIP);
        this._put(this.barrels, H, _p, _q2, _one, s);
      }
      const r = RADAR, dead = L[r.tag] < 0.5;
      _q.setFromEuler(_e.set(dead ? 0.9 : 0, state.dish, dead ? 0.5 : 0)); _p.fromArray(r.at); if (dead) _p.y -= 2.4;
      this._put(this.dish, halves[0], _p, _q, _one, dead ? 0.12 : 1 + (L[r.tag] - 1) * 1.6);
      const c = PARTS[CORE], open = state.open;
      for (let s = 0; s < 2; s++) {          // the two leaves, swung up and out
        _q.setFromEuler(_e.set(0, s * Math.PI, 0)); _q2.setFromEuler(_e.set(0, 0, open * 1.95)); _q.multiply(_q2);
        _p.set(s ? 6.2 : -6.2, c.at[1] + 0.45, c.at[2]); this._put(this.leaf, halves[0], _p, _q, _one, L[c.tag] < 0.5 ? 0.12 : 1);
      }
    }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}

// For the model viewer: the ship standing still. o: { far, dead: [part numbers], open, broken }
//   modelshot.mjs <worktree> src/fortress-look.js:buildFortressPreview shots/x.png '{"args":[{"open":1}]}'
export function buildFortressPreview(o = {}) {
  const group = new THREE.Group(), stand = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
  const many = (g, n) => { const m = new THREE.InstancedMesh(g, stand, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.frustumCulled = false; return m; };
  const plain = { uCloudTex: { value: null }, uVeilRes: { value: new THREE.Vector2(1, 1) }, uHaze: { value: new THREE.Color() } };
  const M = new FortressMeshes(plain, many), halves = [new THREE.Matrix4(), new THREE.Matrix4()];
  if (o.broken) { halves[0].makeRotationX(-0.3); halves[1].makeRotationX(0.35).setPosition(0, -10, 30); }
  for (const i of o.dead ?? []) M.life.value[PARTS[i].tag] = 0;
  M.draw(halves, { near: !o.far, aim: PARTS.filter(p => p.kind === 'turret').map((_, i) => [i * 0.8, 0.35]), dish: 0.5, open: o.open ?? 0 });
  // (a material of its own without the sky's haze, which the viewer does not have)
  const mat = fortressPlain(M.life, M.lights);
  for (const m of M.all) if (m.visible) { if (!m.isInstancedMesh) { m.material = mat; m.matrix.copy(m.matrixWorld); m.matrixWorldAutoUpdate = true; } m.name = m.isInstancedMesh ? 'piece' : 'hull'; group.add(m); }
  return group;
}
function fortressPlain(life, lights) {
  const real = fortressMaterial({}, life, lights), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.22 });
  mat.onBeforeCompile = sh => {
    real.onBeforeCompile(sh);
    sh.fragmentShader = sh.fragmentShader.replace(/\{\s*float dist = length\(vFarWorld[\s\S]*?cloudInFront\(dist\)\);\s*\}/, '');
  };
  mat.customProgramCacheKey = () => 'fortress-viewer';
  return mat;
}
