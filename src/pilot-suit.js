// The pilot you see through the glass: what the suit is made of, and a head that looks about (round 10, JETS).
//
// The shape is crew() in src/airframe-kit.js: helmet, visor, mask, hose, shoulders and straps in ONE piece, so all of
// it is one draw call. Its paint coordinates are not paint: u says what a corner is made of (KINDS below), v how much
// of the head's turning it takes (1 the helmet, 0 the shoulders, and between them the hose, which bends). `neck` is
// the point the head turns about. The material below reads both, and turns the head on the graphics card: turnHead()
// only sets two numbers a frame.
import * as THREE from 'three';

// what u means: a helmet of pale paint, a dark mirror of a visor, rubber, the olive suit, webbing and buckles,
// and what is simply dark (the struts of a windscreen, src/aircraft/panes.js). From 2 up: the seat (src/aircraft/seat-show.js), drawn with a second material of this same program
export const KINDS = { helmet: 0.1, visor: 0.3, rubber: 0.5, suit: 0.7, strap: 0.9, dark: 0.985 };

export function makeSuit(veil) {
  const turn = { value: new THREE.Vector2(0, 0) };        // to the right, and up, in radians
  const m = veil(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.5, emissive: 0x22382d, emissiveIntensity: 0 }));
  const veiled = m.onBeforeCompile;
  m.userData.turn = turn;
  m.onBeforeCompile = sh => {
    veiled(sh);
    sh.uniforms.uTurn = turn;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 neck; uniform vec2 uTurn; varying vec2 vMade; varying vec3 vMadeAt;
        vec3 headTurn(vec3 p, float k) {
          float a = uTurn.y * k, b = uTurn.x * k, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
          p = vec3(p.x, p.y * ca - p.z * sa, p.y * sa + p.z * ca);
          return vec3(p.x * cb - p.z * sb, p.y, p.x * sb + p.z * cb);
        }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = headTurn(objectNormal, uv.x > 1.5 ? 0.0 : uv.y);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = neck + headTurn(transformed - neck, uv.x > 1.5 ? 0.0 : uv.y); vMade = uv; vMadeAt = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMade; varying vec3 vMadeAt;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mRough = 0.88, mMetal = 0.0;
        if (vMade.x < 1.5) {
          diffuseColor.rgb = vMade.x < 0.2 ? vec3(0.62, 0.64, 0.61) : vMade.x < 0.4 ? vec3(0.2, 0.17, 0.13) : vMade.x < 0.6 ? vec3(0.035) : vMade.x < 0.8 ? vec3(0.15, 0.165, 0.105) : vMade.x < 0.95 ? vec3(0.42, 0.40, 0.33) : vec3(0.026, 0.028, 0.034);
          mRough = vMade.x < 0.2 ? 0.3 : vMade.x < 0.4 ? 0.07 : vMade.x < 0.6 ? 0.6 : 0.88; mMetal = vMade.x > 0.2 && vMade.x < 0.4 ? 0.95 : 0.0;      // (a smoked mirror: it takes the sky and the sun, so it glints as the head turns)
        } else {      // the seat (src/aircraft/seat-show.js: SEAT)
          float made = vMade.x, along = vMade.y, px = max(length(fwidth(vMadeAt)), 0.0004), near = clamp(1.6 - px * 110.0, 0.0, 1.0), worn = 0.5 + 0.25 * sin(vMadeAt.y * 47.0 + 3.0 * sin(vMadeAt.x * 31.0)) + 0.25 * sin(vMadeAt.x * 71.0 + 2.0 * sin(vMadeAt.z * 53.0));
          if (made < 2.2) { diffuseColor.rgb = vec3(0.0085, 0.0085, 0.009); mRough = 0.95; }                                       // the black cloth over the panel
          else if (made < 2.4) { diffuseColor.rgb = vec3(0.036, 0.039, 0.041) * (0.8 + 0.4 * worn); mRough = 0.55; }               // its painted shell
          else if (made < 2.6) { diffuseColor.rgb = vec3(0.030, 0.021, 0.015) * (0.75 + 0.5 * worn) * (1.0 - 0.6 * near * smoothstep(0.12, 0.0, 0.5 - abs(fract(along) - 0.5))); mRough = 0.5; }      // the leather pad
          else if (made < 2.8) { diffuseColor.rgb = vec3(0.070, 0.075, 0.047) * (0.8 + 0.35 * worn) * (1.0 - 0.62 * mix(0.25, 1.0, near) * smoothstep(0.16, 0.0, 0.5 - abs(fract(along) - 0.5))); mRough = 0.93; }      // the stitched cushion
          else if (made < 3.0) { diffuseColor.rgb = vec3(0.27, 0.255, 0.195) * (0.85 + 0.25 * worn); mRough = 0.9; }                // webbing
          else if (made < 3.2) { diffuseColor.rgb = along > 0.5 ? vec3(0.32, 0.05, 0.03) : vec3(0.17, 0.175, 0.18); mRough = 0.42; mMetal = along > 0.5 ? 0.0 : 0.6; }      // bare metal, a red cap
          else if (made < 3.4) { diffuseColor.rgb = mix(vec3(0.015), vec3(0.55, 0.36, 0.03), step(0.5, fract(along))); mRough = 0.6; }      // yellow and black
          else { float line = step(0.35, abs(fract(vMadeAt.y * 90.0) - 0.5) * 2.0) * step(0.2, fract(vMadeAt.z * 160.0 + 3.0 * floor(vMadeAt.y * 90.0))); diffuseColor.rgb = mix(vec3(0.19, 0.185, 0.155), vec3(0.03), 0.8 * near * line); mRough = 0.6; }      // a placard, with its small print
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mMetal;');
  };
  m.customProgramCacheKey = () => 'veil-suit';
  return m;
}

// Where the head wants to look, in radians to the right and up: at a locked or chosen enemy if it is within reach of a
// neck, else into the turn (the bank and the pull say which way the aircraft is about to go). `out` is a Vector2.
export const REACH = { side: 1.0, up: 0.6, down: 0.25 };
const _d = new THREE.Vector3(), _q = new THREE.Quaternion(), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function lookWhere(flight, target, out) {
  if (target && target.alive !== false && target.pos && flight.pos && flight.quat) {
    _d.copy(target.pos).sub(flight.pos).applyQuaternion(_q.copy(flight.quat).invert());
    const flatly = Math.hypot(_d.x, _d.z), side = Math.atan2(_d.x, -_d.z), up = Math.atan2(_d.y, flatly);
    // (behind the shoulder the neck gives up and the pilot looks ahead again)
    if (flatly > 1 && Math.abs(side) < 1.9) return out.set(clamp(side, -REACH.side, REACH.side), clamp(up, -REACH.down, REACH.up));
  }
  const roll = flight.stickX ?? 0, pull = flight.stickY ?? 0, yaw = flight.yawIn ?? 0;
  return out.set(clamp(roll * 0.4 + yaw * 0.25, -0.5, 0.5), clamp(pull * 0.24, -0.1, 0.24));
}

// Every frame: `turn` is the material's userData.turn. The head follows on a spring with no bounce (about a third of a
// second to get there). `flight` null: nobody is flying (the showroom), the pilot looks ahead.
const _want = new THREE.Vector2();
export function turnHead(material, dt, flight, target) {
  const turn = material?.userData?.turn?.value;
  if (!turn) return;
  if (flight) lookWhere(flight, target, _want); else _want.set(0, 0);
  if (!(dt > 0)) return;
  const k = dt > 0.25 ? 1 : 1 - Math.exp(-5.5 * dt);
  turn.x += (_want.x - turn.x) * k; turn.y += (_want.y - turn.y) * k;
}
