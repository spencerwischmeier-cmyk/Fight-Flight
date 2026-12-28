// A net under src/few-words.js and src/one-list.js. The two rewrite what three.js says to the chip, they went live without anybody having seen them on an iPhone, and the game is installed on his home screen, where there
// is no address line to write ?allwords=1 into. So the game finds out by itself whether the chip takes it, and if not it says everything in full again, on this phone, for as long as this version is played. (Round 32)
//
// What it looks at:
//   - `getError`, a few times: behind the title, once all has been drawn there, in the hangar, at the table, twice in the first seconds of the first flight, and as a flight is paused or over. The chip keeps an error until
//     it is asked, so nothing is missed in between. Each time makes the script wait for the chip: never in a fight, and once a version has come through whole on this phone, only at the title and after a flight.
//   - sums whose answer is known (`Proof`), once for each version: every sort of number and forty-eight little pictures through the layer, more than there are slots, and twelve points read back. That finds what is wrong
//     without an error.
//     (Wrong once is not believed: it is worked out again, and has to be wrong twice.)
//   - a start that breaks off, or a picture that cannot be drawn three times running, by something thrown: what Safari lacks and we lean on would end there.
//   - shaders the chip would not take in their new text. Each has been built again as it was by then (one-list.js) and the picture is right; if it is a good part of them the list is left out from the next start on.
// What it does: a mark is kept on the phone and the page begins again, once, behind the title. If the same error comes there too, with all said in full, the layer was not to blame and is given back at the start after.
// Never round in circles: with a mark there is no layer and so no fresh start; where a mark cannot be kept there is none either; and whatever the marks say, there is one in an hour at the most. Never in a flight.
// `say()` is the word for "How it ran" (how-it-ran.js), a refusal is also in the errors' line (error-book.js). `game.net` is it. Tried with faults put in on purpose: tools/wordnettest.node.mjs, tools/wordnet.chrome.mjs.
import * as THREE from 'three';

const KEY = 'words', LAST = 'words-again', HOUR = 3600e3, EARLY = [2, 5], LOST = 0x9242, NO_ROOM = 0x0505;      // (the picture taken away, and no memory left: neither is a matter of words)
const PLACE = { title: 'title', warm: 'title', hangar: 'hangar', table: 'table', flight: 'flight', after: 'flight', start: 'start' }, AFTER = { title: 0.7, warm: 1.2, hangar: 2.5, table: 2.5 };

export class WordNet {
  // store: get(key, otherwise), set(key, words); version: of the game; byHand: ?allwords=1; again(): the page from the beginning; note(words): into the errors' line
  constructor({ store, version = '', byHand = false, again = () => location.reload(), note = () => {}, clock = () => Date.now(), sums = r => new Proof(r) }) {
    this.store = store; this.version = version; this.byHand = byHand; this.again = again; this.note = note; this.clock = clock; this.sums = sums; this.asked = {}; this.asks = 0; this.found = ''; this.due = false; this.at = ''; this.t = 0; this.proof = null; this.good = this.bad = 0; this.idle = 0; this.words = null;
    let m = null; try { m = JSON.parse(store.get(KEY, 'null')); } catch (e) { /* unreadable: none */ } this.mark = m && m.v === version ? m : { v: version };
    this.pardon = this.mark.full && this.mark.same && !this.mark.last ? this.mark.why : '';      // (it came without the layer too)
    this.full = byHand || (!!this.mark.full && !this.pardon); this.lists = !this.mark.plain;
  }
  keep() { try { const s = JSON.stringify(this.mark); this.store.set(KEY, s); return this.store.get(KEY, '') === s; } catch (e) { return false; } }
  // (before the layer is put on: what three.js was refused as it looked round is not the layer's doing)
  before(gl) { for (let i = 0; i < 6 && gl.getError(); i++) ; }
  // the page from the beginning: true if so. (Once in an hour: if the marks were ever at odds, two versions in turn say, he would see a title that starts for ever)
  restart() { this.due = false; const t = this.clock(); try { if (Math.abs(t - +this.store.get(LAST, '0')) < HOUR) return false; this.store.set(LAST, String(t)); if (this.store.get(LAST, '') !== String(t)) return false; } catch (e) { return false; } this.again(); return true; }
  // something was thrown while the picture was made, `where` it was: true if the page begins again at once (only at the start, where there is nothing to be seen yet).
  // A file that did not come is the net's doing, not the chip's
  threw(e, where = this.at || 'title') { const m = String(e?.message ?? e); if (/import|fetch|\bload|network|abort/i.test(m)) return false; this.refused(`thrown: ${m.slice(0, 60)}`, PLACE[where] ?? where); return where === 'start' && this.due && this.restart(); }
  // the chip refused something: `what` an error's number, 'sums' or what was thrown, and where it was seen
  refused(what, where) {
    const why = `${what}, ${where}`; if (!this.found) this.found = why; if (this.byHand || why === this.pardon) return;
    const m = this.mark; if (this.full) { if (!m.same && why === m.why) { m.same = 1; this.keep(); } return; }
    if (m.full && !this.pardon) return;      // (already written down)
    const first = !m.full; m.full = 1; m.same = 0; m.why = why; if (!first) m.last = 1; this.pardon = ''; this.due = this.keep() && first;      // (what cannot be kept would come round again and again: then no fresh start)
    this.note(`the chip refused something (${why}): said in full from now on`);
  }
  ask(gl, where) { this.asks++; for (let i = 0; i < 6; i++) { const e = gl.getError(); if (!e || e === LOST) return; if (e !== NO_ROOM) this.refused(e, where); } }
  // once a frame, at its beginning. s: { flying, paused, calm: nobody near, table, hangar, warm: all has been drawn once } and, while a fresh start is due, { title: the menus are up, first: the title over them still, front: nothing else open or touched }
  step(dt, gl, s, renderer) {
    const at = s.flying ? 'flight' : s.table ? 'table' : s.hangar ? 'hangar' : s.warm ? 'warm' : 'title', was = this.at, A = this.asked, sure = this.mark.sure;
    if (at !== was) { this.at = at; this.t = 0; if (was === 'flight') { this.flown = true; A.after = false; } } else if (!s.paused) this.t += dt;
    if (at === 'flight') {
      if (s.paused) { if (!A.pause) { A.pause = true; this.ask(gl, PLACE.after); } } else { A.pause = false; if (!sure && !this.flown && s.calm) for (const k of EARLY) if (this.t > k && this.t < k + 1 && !A[k]) { A[k] = true; this.ask(gl, PLACE.flight); } }
      return;
    }
    if (this.flown && !A.after && this.t > 0.4) { A.after = true; this.ask(gl, PLACE.after); if (!this.found && !this.full && !sure && this.mark.ok) { this.mark.sure = 1; this.keep(); } }
    else if (!A[at] && this.t > AFTER[at] && !(sure && at !== 'warm')) { A[at] = true; this.ask(gl, PLACE[at]); if (at === 'warm') this.shaders(); }
    else if (at === 'warm' && this.t > 2 && this.proof !== false && !this.byHand && (this.full ? !this.mark.same && /^sums/.test(this.mark.why) : !this.mark.ok)) this.prove(renderer);      // (with all said in full only when it was the sums that were wrong: are they so without the layer too?)
    // the fresh start: at the title at once, on the menu's first page when nothing has been touched for a while
    if (this.due) { this.idle = s.front ? this.idle + dt : 0; if (s.title && (s.first ? this.idle > 0.3 : this.idle > 4)) this.restart(); }
  }
  shaders() { const l = this.words?.list; if (!l || !(l.back * 4 > l.shaders) || this.mark.plain) return; this.mark.plain = 1; this.keep(); this.note(`the chip refused ${l.back} of ${l.shaders} shaders in their short text: ${l.why}`); }
  prove(renderer) {
    try { const p = this.proof ??= this.sums(renderer); if (p.step()) return; const wrong = p.wrong; if (wrong === '') this.good++; else if (wrong) { this.bad++; console.warn('the proof of the words', wrong); }
      if (wrong !== null && this.good <= this.bad && this.bad < 2) { this.proof = null; return; }      // (wrong once: again, from the beginning. Two of three count)
      this.proof = false; this.proved = wrong === null ? 'no answer' : this.bad > 1 ? wrong || 'not every time' : 'right'; if (wrong === null) return; if (this.bad > 1) this.refused('sums', 'title'); else if (!this.full) { this.mark.ok = 1; this.keep(); } }      // (ok: right with the layer)
    catch (e) { console.warn('the proof of the words', e); this.proof = false; }
  }
  // the word for "How it ran"
  say() {
    if (this.byHand) return 'all words'; if (this.full) return `all words: ${this.mark.why}${this.mark.same ? ', both ways' : ''}`; const l = this.words?.list, more = [];
    if (this.mark.full && !this.pardon) more.push(`all from the next start, ${this.mark.why}`); if (!this.lists) more.push('numbers in full'); if (l?.back) more.push(`${l.back} of ${l.shaders} shaders as before`); if (this.pardon) more.push(`${this.pardon}, both ways`);
    return `short words${more.length ? `: ${more.join('; ')}` : ''}`;
  }
}

// Sums whose answer is known. Twelve points, a draw each, three a frame: each reads four little pictures nobody has read before and every sort of number, of which only some have changed since the last. `wrong`: '' when all twelve
// came out right, what was amiss, or null when nothing was drawn at all (then the chip has said why, or there is none).
const N = 12, NAMES = ['uPicA', 'uPicB', 'uPicC', 'uPicD'], rnd = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
export class Proof {
  constructor(renderer) {
    this.r = renderer; this.i = 0; this.wrong = null; this.want = []; this.pics = []; const U = this.U = { uOne: { value: 0 }, uTwo: { value: new THREE.Vector2() }, uThree: { value: new THREE.Vector3() }, uFour: { value: new THREE.Vector4() }, uNine: { value: new THREE.Matrix3() }, uSixteen: { value: new THREE.Matrix4() } }; for (const n of NAMES) U[n] = { value: null };
    const m = this.m = new THREE.ShaderMaterial({ name: 'proof', uniforms: U, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      vertexShader: 'uniform vec4 uFour; uniform float uOne; varying vec4 vFour; void main() { vFour = vec4(uFour.xyz, uFour.w * 0.5 + uOne * 0.5); gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform float uOne; uniform vec2 uTwo; uniform vec3 uThree; uniform vec4 uFour; uniform mat3 uNine; uniform mat4 uSixteen; uniform sampler2D ${NAMES.join(', ')}; varying vec4 vFour;
        void main() { vec2 m = vec2(0.5); float a = uOne + dot(uTwo, vec2(0.7, 0.3)) + dot(uThree, vec3(0.2, 0.5, 0.3)), b = dot(vFour + uFour, vec4(0.05, 0.1, 0.15, 0.2)) + dot(uNine * vec3(0.5, 0.3, 0.2), vec3(0.2, 0.3, 0.5)) + dot(uSixteen * vec4(0.4, 0.3, 0.2, 0.1), vec4(0.1, 0.2, 0.3, 0.4));
          gl_FragColor = vec4(0.3 * texture2D(uPicA, m).r + 0.7 * texture2D(uPicB, m).g, 0.3 * texture2D(uPicC, m).b + 0.7 * texture2D(uPicD, m).r, a / 6.0 + b / 6.0, 1.0); }` });
    this.scene = new THREE.Scene(); const q = this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; this.scene.add(q); this.cam = new THREE.Camera(); this.rt = new THREE.WebGLRenderTarget(N, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    this.into(() => renderer.compile(this.scene, this.cam)); this.wait = 0;
  }
  into(f) { const r = this.r, was = r.getRenderTarget(), wiped = r.autoClear; r.autoClear = false; r.setRenderTarget(this.rt); try { f(); } finally { r.setRenderTarget(was); r.autoClear = wiped; } }
  // true while there is more to do
  step() {
    const p = this.r.properties.get(this.m).currentProgram; if (p?.isReady && !p.isReady() && ++this.wait < 240) return true;
    if (this.i < N) { for (let n = 0; n < 3; n++) this.draw(this.i++); return true; }
    const out = new Uint8Array(N * 4); this.r.readRenderTargetPixels(this.rt, 0, 0, N, 1, out); this.end();
    if (out.every(x => x === out[0])) return false; const off = []; for (let i = 0; i < N * 4; i++) if (Math.abs(out[i] - this.want[i]) > 2) off.push(`${i >> 2}${'rgba'[i & 3]} ${out[i]} for ${Math.round(this.want[i])}`); this.wrong = off.length ? off.slice(0, 6).join(', ') : ''; return false;
  }
  draw(i) {
    const U = this.U, k = i * 40, v = NAMES.map((n, j) => { const b = [0, 1, 2, 3].map(c => (c === 3 ? 255 : Math.floor(rnd(k + j * 4 + c) * 256))), t = new THREE.DataTexture(new Uint8Array(b), 1, 1); t.needsUpdate = true; this.pics.push(t); U[n].value = t; return b; });
    // (some of the numbers only: the list goes over as far as something in it has changed)
    if (i % 2 === 0) U.uOne.value = rnd(k + 20); if (i % 3 === 0) U.uTwo.value.set(rnd(k + 21), rnd(k + 22)); if (i % 3 === 1) U.uThree.value.set(rnd(k + 23), rnd(k + 24), rnd(k + 25)); if (i % 4 < 2) U.uFour.value.set(rnd(k + 26), rnd(k + 27), rnd(k + 28), rnd(k + 29));
    if (i % 5 === 0) for (let j = 0; j < 9; j++) U.uNine.value.elements[j] = rnd(k + 60 + j); if (i % 4 === 0) for (let j = 0; j < 16; j++) U.uSixteen.value.elements[j] = rnd(k + 80 + j);
    this.rt.viewport.set(i, 0, 1, 1); this.into(() => this.r.render(this.scene, this.cam));
    const a = U.uOne.value, t = U.uTwo.value, h = U.uThree.value, f = U.uFour.value, M = U.uNine.value.elements, Q = U.uSixteen.value.elements, sum = (n, E, from, to) => { let s = 0; for (let c = 0; c < n; c++) for (let r = 0; r < n; r++) s += E[c * n + r] * from[c] * to[r]; return s; };
    const A = a + t.x * 0.7 + t.y * 0.3 + h.x * 0.2 + h.y * 0.5 + h.z * 0.3, B = 2 * f.x * 0.05 + 2 * f.y * 0.1 + 2 * f.z * 0.15 + (f.w * 1.5 + a * 0.5) * 0.2 + sum(3, M, [0.5, 0.3, 0.2], [0.2, 0.3, 0.5]) + sum(4, Q, [0.4, 0.3, 0.2, 0.1], [0.1, 0.2, 0.3, 0.4]);
    this.want.push(0.3 * v[0][0] + 0.7 * v[1][1], 0.3 * v[2][2] + 0.7 * v[3][0], (A + B) / 6 * 255, 255);
  }
  end() { for (const t of this.pics) t.dispose(); this.rt.dispose(); this.m.dispose(); this.q.geometry.dispose(); }
}
