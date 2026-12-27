// For pieces that are open where nobody can see (the seat and the pilot since round 25: what lies under the skin's opening is left out): the share of what is seen of a shape, from ahead,
// both sides and above, that shows its front. A sheet the wrong way round is a hole.
import * as THREE from 'three';
export function frontShare(geo, n = 11) {
  geo.computeBoundingBox(); const B = geo.boundingBox, mid = B.getCenter(new THREE.Vector3()), size = B.getSize(new THREE.Vector3()), mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(); let seen = 0, front = 0;
  for (const [x, y, z] of [[0.15, 0.35, -1], [1, 0.45, -0.4], [-1, 0.45, -0.4], [0.2, 1, -0.3]]) {
    const d = new THREE.Vector3(x, y, z).normalize(), u = new THREE.Vector3(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const o = mid.clone().addScaledVector(u, ((i + 0.5) / n - 0.5) * Math.max(size.x, size.z)).addScaledVector(v, ((j + 0.5) / n - 0.5) * size.y).addScaledVector(d, 6); ray.set(o, d.clone().negate());
      const h = ray.intersectObject(mesh)[0]; if (!h || h.point.y < B.max.y - 0.45) continue; seen++; if (h.face.normal.dot(d) > 0) front++;
    }
  }
  return seen ? front / seen : 0;
}
