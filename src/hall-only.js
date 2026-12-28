// From inside the hangar's hall nothing of the world outside is in the picture: its walls are shut, and what shows in the gate is the hall's own (hall-outside, hangar-room.js). Until round 30 the clouds were marched
// there all the same, the dearest pass of the game, and the islands, their boats and the cloud on their hills drawn first and then the walls over them. While the eye is inside only the hall and the aircraft are drawn.
// (From above, where the aircraft is looked down on, one sees in over the walls, and past them the sea: there all of it is drawn, as it was.)
// (main.js asks `shut()` before a frame, and hides and shows round the scene's own drawing. The sky's picture is begun afresh as he comes out, as after any cut. tools/hallsame.chrome.mjs lays both over each other.)
import { Matrix4, Vector3 } from 'three';
const IN = [30, 10.6, 34];      // the eye is inside: metres from the middle of the floor, under the eaves (HALL in hangar-room-shape.js: 31, 11, 35)
export class HallOnly {
  constructor(scene, jet, backdrop) { this.scene = scene; this.jet = jet; this.backdrop = backdrop; this.away = []; this.off = false; this.eye = new Vector3(); this._m = new Matrix4(); }
  // is the hall itself up, not the plain walls that stand in for it?
  shut(camera) {
    const j = this.jet, S = j.stage; if (this.off || !j.studio || !S || S.wall.visible) return false;
    S.group.updateWorldMatrix(true, false); const e = this.eye.copy(camera.position).applyMatrix4(this._m.copy(S.group.matrixWorld).invert());
    return Math.abs(e.x) < IN[0] && e.y < IN[1] && e.y > 0 && Math.abs(e.z) < IN[2];
  }
  // (a lamp is never hidden: every shader is built for a count of them)
  hide() { const G = this.jet.group, A = this.away; A.length = 0; for (const c of this.scene.children) if (c.visible && c !== G && c !== this.backdrop && !c.isLight) { c.visible = false; A.push(c); } }
  show() { const A = this.away; for (let i = 0; i < A.length; i++) A[i].visible = true; A.length = 0; }
}
