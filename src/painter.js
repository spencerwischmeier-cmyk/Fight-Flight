// An aircraft's sheets painted beside the game (src/painter-worker.js) and handed to the graphics chip in strips.
//
// The painter took a second of the game's own thread for every aircraft looked at in the hangar: in pieces of 7 ms, but some of them cannot be cut (reading a sheet of four million points back, sending one: 50 to 220 ms),
// so the picture stood still two or three times on the way. Now a frame has a few strips of a finished sheet to send and nothing else, and the aircraft stands there painted sooner, for the other thread need not wait for frames.
// It is trusted only where it draws as the page does, dot for dot: both draw a card first (src/painter-card.js).
// Where there is no such thread (an old browser, the sources on this machine, Node) or it does not answer, everything is as it was: `Painter.ask` gives back null and jet.js paints here.
import * as THREE from 'three';
import { told } from './painter-words.js';
import { alike, card } from './painter-card.js';
const ROWS = 128, STRIPS = 4, PATIENCE = 6000;
let worker = null, dead = false, id = 0, now = null, sure = false;      // (sure: it has shown that it draws as the page does)
const file = () => { const J = globalThis.__joined, f = J?.at?.['painter-worker.js']; return f ? 'game/' + f : J ? null : globalThis.__painter ?? null; };      // (`__painter`: for a test that starts the sources)
function start() {
  if (worker || dead) return worker; const f = file(); if (!f || typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') return null;
  try { worker = new Worker(new URL(f, document.baseURI)); } catch (e) { dead = true; return null; }
  worker.onmessage = ({ data }) => { if (data.card) { sure = globalThis.__trust || alike(data.card, card(document.createElement('canvas'))); Painter.sure = sure; if (!sure) { dead = true; stop(); } return; } if (data.wrong) return broken(data.wrong); if (now?.id === data.id) now.got = data; };
  worker.onerror = e => { e.preventDefault?.(); broken(e.message); }; return worker;
}
function broken(why) { console.warn('the painter beside the game:', why); dead = true; if (now) now.failed = true; stop(); }
function stop() { worker?.terminate(); worker = null; }
export const Painter = {
  // ask for the sheets of one aircraft (`look`: roughness and normal too); null if they must be painted here
  ask(scheme, outlines, look) {
    const w = start(); if (!w || !sure) return null; const q = { id: ++id, asked: performance.now(), got: null, failed: false };
    try { w.postMessage({ id: q.id, scheme, outlines: told(outlines), look }); } catch (e) { broken(e.message); return null; }
    return now = q;
  },
  // as the hangar opens: it has the card drawn by the time another aircraft is wanted. (`sure`: null until it is known)
  sure: null, wake() { start(); },
  drop(q) { if (now !== q) return; now = null; if (!q.got) worker?.postMessage({ id: ++id }); },
  // nobody changes aircraft in the air: the thread and what it holds are given back
  rest() { if (worker && !now) { stop(); sure = false; } },
  // has it come? 'wait', 'failed' or 'here'
  look(q) { if (q.got) { if (now === q) now = null; return 'here'; } if (!q.failed && performance.now() - q.asked < PATIENCE) return 'wait'; if (!dead) broken('no answer'); return 'failed'; },
  // an empty sheet on the chip, as three.js would make it from a canvas
  sheet(n, srgb, anisotropy) {
    const t = new THREE.DataTexture(null, n, n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.unpackAlignment = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  // the steps that fill it, one a frame ('wait': that is enough for this one)
  fill(renderer, t, bytes) {
    const gl = renderer.getContext(), S = renderer.state, n = t.image.width; let y = -1, data = null;
    const bind = f => { S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); try { f(); } finally { S.unbindTexture(); } };
    return () => {
      if (y < 0) { data = new Uint8Array(bytes()); t.source.dataReady = false; t.userData.sent = true; t.needsUpdate = true; renderer.initTexture(t); y = 0; return 'wait'; }
      if (y >= n) { data = null; bind(() => gl.generateMipmap(gl.TEXTURE_2D)); return; }
      bind(() => {
        S.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); S.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); S.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); S.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        for (let k = 0; k < STRIPS && y < n; k++, y += ROWS) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, n, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, data.subarray(y * n * 4, (y + ROWS) * n * 4));
      }); return 'wait';
    };
  },
};
