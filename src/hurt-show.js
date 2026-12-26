// The player's own jet when it is hurt, and the feel of a hit (round 11): past half its armour the readouts flicker and a
// red lamp flashes on the panel; and every round of the player's gun that strikes is felt, not every round fired.
// (Its smoke is the aircraft's own: src/jet.js. An enemy's: src/hits.js.) Set going by arsenal.js.
import * as THREE from 'three';

// how bad it is: 0 fine, 1 over half its armour gone, 2 nearly all of it
export const badness = damage => (damage >= 78 ? 2 : damage >= 50 ? 1 : 0);
// The flicker: is the display cut out at this moment? Short stutters with long quiet spells between them, so it can
// always be read: about a tenth of a second in every five, or in every three when it is bad; and one straight after a hit.
export function cutOut(time, bad, sinceHit) {
  if (sinceHit < 0.5) return Math.sin(sinceHit * 64) > 0.35;
  if (!bad) return false;
  const every = bad > 1 ? 3.1 : 5.3, t = time % every, on = 0.4 + 0.3 * Math.sin(Math.floor(time / every) * 2.4);
  return t > on && t < on + 0.24 && Math.sin((t - on) * 58) > -0.1;
}

export function installHurt(game, on) {
  const { combat } = game, root = document.body, P = combat.player;
  let bad = -1, cut = null, hitAt = -9, lamps = null, seat = null;
  // the lamp: a small red glow laid over each warning key the cockpit has (seat.warn: src/aircraft/cockpits.js), so it moves
  // with the panel. One draw call, from the seat only, and only while there is something to warn of.
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uOn; void main() { float r = length(vUv), k = max(0.0, 1.0 - r);
      vec2 q = abs(vUv) / vec2(0.3, 0.215); float key = smoothstep(1.12, 0.9, max(q.x, q.y)); gl_FragColor = vec4((vec3(9.0, 0.7, 0.25) * key + vec3(2.6, 0.12, 0.05) * k * k * k) * uOn, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  function fitLamps() {
    const C = game.jet?.cockpit;
    seat = C?.seat ?? null;
    if (lamps) { lamps.removeFromParent(); lamps.geometry.dispose(); lamps = null; }
    if (!seat?.warn?.length || !C.group) return;
    const pos = [], uv = [], idx = [], h = 0.03;
    seat.warn.forEach(([x, y, z], i) => { pos.push(x - h, y - h, z, x + h, y - h, z, x + h, y + h, z, x - h, y + h, z); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    lamps = new THREE.Mesh(g, mat); lamps.renderOrder = 7; lamps.visible = false;
    C.group.add(lamps);
  }
  // (never while a missile is after the player: then everything on the display is needed)
  const chased = () => { if (combat.threat) return true; for (const m of combat.missiles) if (m.alive && m.target?.isPlayer) return true; return false; };
  const clear = () => { for (const c of ['hurt-1', 'hurt-2', 'cut-out']) root.classList.toggle(c, false); bad = 0; cut = false; hitAt = -9; if (lamps) lamps.visible = false; };
  on('hit', (d, why, graze) => { if (graze !== true) hitAt = game.time; });
  on('end', clear); on('begin', clear); on('respawn', clear);
  on('ahead', () => { if (game.jet?.cockpit?.seat !== seat) fitLamps(); });      // (its shader behind the title, not in the first frame of a flight)
  on('tick', (dt, input, time) => {
    const b = P.dead ? 0 : badness(P.damage), c = !P.dead && !(game.photo?.on) && cutOut(time, b, time - hitAt) && !chased();
    if (b !== bad) { bad = b; root.classList.toggle('hurt-1', b === 1); root.classList.toggle('hurt-2', b === 2); }
    if (c !== cut) { cut = c; root.classList.toggle('cut-out', c); }
    if (game.jet?.cockpit?.seat !== seat) fitLamps();
    if (!lamps) return;
    // (it flashes twice a second when it first comes on or when things are bad, and burns steadily otherwise)
    const show = b > 0 && game.rig?.mode === 'cockpit';
    if (lamps.visible !== show) lamps.visible = show;
    if (show) mat.uniforms.uOn.value = b > 1 || time - hitAt < 5 ? (time * 2.2 % 1 < 0.6 ? 1 : 0.06) : 0.75;
  });
  // rounds striking home: a knock for each through the seat and the controller. (Firing itself is only a tremble: main.js.)
  on('gunhit', () => { game.rig?.knock?.(0.0042); game.haptics?.pulse?.(0.75, 0.9, 70); });
  return { get bad() { return bad; }, get lamps() { return lamps; } };
}
