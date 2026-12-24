// The gates of a proving flight, drawn in the world: one ring for each gate still to be flown, all in one instanced
// mesh (one draw call, about six hundred triangles a ring). They are not lit by anything: a ring is a plain bright
// colour, brighter than the sky's own range, so it reads the same at noon, at dusk and at night, and the bloom
// gives it a glow in the dark. The next gate is amber, the one after it pale, the rest dim blue; a gate flown is
// taken away. src/missions.js says when (show as a flight begins and as each gate is flown, hide at the end);
// nothing here runs once a frame.
import * as THREE from 'three';

const MAX = 16;                                   // more gates than any course has
const NEXT = [15, 8.2, 2.2], THEN = [3.4, 4.4, 5], LATER = [0.9, 1.5, 2.3];      // (the same bright range as the player's tracer rounds)
const UP = new THREE.Vector3(0, 1, 0);

// World metres are counted round a world that repeats: the nearest copy of `to` as seen from `from`.
const near = (to, from, world) => from + ((((to - from) % world) + world * 1.5) % world) - world / 2;

export class Gates {
  constructor(world = 65536) {
    this.world = world;
    const ring = new THREE.TorusGeometry(1, 0.032, 6, 48);        // a ring one metre across the middle of its rim, sized for each gate
    this.mesh = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }), MAX);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.count = 0;
    this.mesh.name = 'proving gates';
    this.course = null;
    this._m = new THREE.Matrix4(); this._p = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._c = new THREE.Color();
    for (let i = 0; i < MAX; i++) this.mesh.setColorAt(i, this._c.setRGB(0, 0, 0));
  }
  // How big a gate is drawn. Flying through the ring always counts: it is never wider than the gate itself, and it
  // is kept off the sea. A gate that has to be flown on a wing tip is drawn as a tall narrow slot.
  size(course, g) {
    const r = Math.min(course.radius * 0.94, 200, Math.max(60, g[1] - 30));
    return course.bank ? [r * 0.5, r] : [r, r];
  }
  // Stand the rings of a course up, the first `next` of them already flown; `from` is where the jet is.
  show(course, from, next = 0) {
    const n = Math.min(course.gates.length, MAX), g = course.gates, s = course.start;
    this.course = course;
    for (let i = 0; i < n; i++) {
      // each ring faces along the course: from the gate before it (or the start) toward the gate after it
      const a = i ? g[i - 1] : [s.x, s.y, s.z], b = g[i + 1] ?? g[i], dx = b[0] - a[0], dz = b[2] - a[2];
      const [w, h] = this.size(course, g[i]);
      this._p.set(near(g[i][0], from.x, this.world), g[i][1], near(g[i][2], from.z, this.world));
      this._q.setFromAxisAngle(UP, Math.atan2(dx, dz));
      this._s.set(i < next ? 0 : w, i < next ? 0 : h, h);
      this.mesh.setMatrixAt(i, this._m.compose(this._p, this._q, this._s));
    }
    this.mesh.count = n; this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mark(next);
  }
  // The colours: the next gate amber, the one after it pale, the rest dim. (show() is called again as each gate is
  // flown, and when the world wraps round the jet, so a gate flown is not drawn and the rest stay where they are.)
  mark(next) {
    for (let i = 0; i < this.mesh.count; i++) { const k = i === next ? NEXT : i === next + 1 ? THEN : LATER; this.mesh.setColorAt(i, this._c.setRGB(k[0], k[1], k[2])); }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  hide() { this.course = null; this.mesh.visible = false; this.mesh.count = 0; }
}
