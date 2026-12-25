// The pilot you see through the glass: what the suit is made of, and a head that looks about (round 10, JETS).
//
// The shape is crew() in src/airframe-kit.js: helmet, visor, mask, hose, shoulders and straps in ONE piece, so all of
// it is one draw call. Its paint coordinates are not paint: u says what a corner is made of (KINDS below), v how much
// of the head's turning it takes (1 the helmet, 0 the shoulders, and between them the hose, which bends). `neck` is
// the point the head turns about. The material below reads both, and turns the head on the graphics card: turnHead()
// only sets two numbers a frame.
import * as THREE from 'three';

// what u means: a helmet of pale paint, a dark mirror of a visor, rubber, the olive suit, webbing and buckles,
// and the yellow handles of the seat
export const KINDS = { helmet: 0.1, visor: 0.3, rubber: 0.5, suit: 0.7, strap: 0.9, handle: 0.98 };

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
        attribute vec3 neck; uniform vec2 uTurn; varying float vMade;
        vec3 headTurn(vec3 p, float k) {
          float a = uTurn.y * k, b = uTurn.x * k, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
          p = vec3(p.x, p.y * ca - p.z * sa, p.y * sa + p.z * ca);
          return vec3(p.x * cb - p.z * sb, p.y, p.x * sb + p.z * cb);
        }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = headTurn(objectNormal, uv.y);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = neck + headTurn(transformed - neck, uv.y); vMade = uv.x;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vMade;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = vMade < 0.2 ? vec3(0.62, 0.64, 0.61) : vMade < 0.4 ? vec3(0.2, 0.17, 0.13) : vMade < 0.6 ? vec3(0.035) : vMade < 0.8 ? vec3(0.15, 0.165, 0.105) : vMade < 0.95 ? vec3(0.42, 0.40, 0.33) : vec3(0.62, 0.40, 0.03);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = vMade < 0.2 ? 0.3 : vMade < 0.4 ? 0.07 : vMade < 0.6 ? 0.6 : 0.88;`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMade > 0.2 && vMade < 0.4 ? 0.95 : 0.0;      // (a smoked mirror: it takes the sky and the sun, so it glints as the head turns)');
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
