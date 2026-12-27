// The flight just flown, as the hologram table draws it behind the debrief (src/briefing-review.js writes it down, src/briefing-table.js shows it): his way as one line of light that draws
// itself, whiter where he was fast, and a thin curtain from it down to the sea, so that one sees how high he was; where each of them fell, a cross on a stem, and the shot that did it; where he was
// hit himself. All of it is three drawings and, for a moment, a burst of light. Shapes and shaders only: when and where is the table's affair.
import * as THREE from 'three';
import { GLOW } from './briefing-ground.js';
import { COLOUR, burstOf } from './briefing-marks.js';
const V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), SLOW = [0.18, 0.72, 1.75], FAST = [2.1, 2.35, 2.6];

// lines so many points wide; each point knows when it comes (q.x, 0 to 1 of the telling) and what it is (q.y: 0 his way, 1 a mark that stays, 2 a shot, which goes out again, 3 his best flight before this one)
const LINE_V = 'attribute vec3 pa,pb,c;attribute vec4 q;uniform vec2 uRes;uniform float uPx;varying float vS;varying vec2 vQ;varying vec3 vC;void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(pa,1.),b=projectionMatrix*modelViewMatrix*vec4(position,1.),d4=projectionMatrix*modelViewMatrix*vec4(pb,1.);vec2 d=(d4.xy/d4.w-a.xy/a.w)*uRes;d/=max(length(d),1e-4);vS=q.z;vQ=q.xy;vC=c;b.xy+=vec2(-d.y,d.x)*q.z*max(q.w,uPx)/uRes*b.w;gl_Position=b;}';
const LINE_F = 'precision highp float;varying float vS;varying vec2 vQ;varying vec3 vC;uniform float uNow,uOn,uRun,uGone,uMany;void main(){float age=uNow-vQ.x;if(age<0.)discard;float a=1.-smoothstep(.4,1.,abs(vS)),k;if(vQ.y<.5){float head=exp(-age*34.)*step(uNow,1.02);float run=uRun>=0.?exp(-max(uRun-vQ.x,0.)*20.)*step(vQ.x,uRun):0.;k=.58+1.7*head+1.3*run;}else if(vQ.y<1.5)k=.72+1.9*exp(-age*uGone*1.6);else if(vQ.y<2.5)k=max(0.,1.-age*uGone);else k=(.30+1.2*exp(-age*40.)*step(uNow,1.6))*(.55+.45*step(.4,fract(vQ.x*uMany*.5)));gl_FragColor=vec4(vC*a*k*uOn,a*min(k,1.)*.45*uOn);}';
const WALL_V = 'attribute vec3 c;attribute vec2 q;varying vec2 vQ;varying vec3 vC;void main(){vQ=q;vC=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const WALL_F = 'precision highp float;varying vec2 vQ;varying vec3 vC;uniform float uNow,uOn,uRun,uMany;void main(){float age=uNow-vQ.x;if(age<0.)discard;float s=vQ.x*uMany,w=fwidth(s),l=(1.-smoothstep(w*.6,w*1.6,abs(fract(s-.5)-.5)))*(1.-smoothstep(.15,.5,w));float run=uRun>=0.?exp(-max(uRun-vQ.x,0.)*26.)*step(vQ.x,uRun):0.;float head=exp(-age*26.)*step(uNow,1.02);float k=vQ.y*vQ.y*(.030+.075*l+.16*head+.12*run)+.014*l;gl_FragColor=vec4(vC*k*uOn,0.);}';

function lines() {      // (points gathered, then one shape made of them)
  const P = [], A = [], B = [], C = [], Q = [], I = []; let v = 0;
  return { add(pts, birth, col, kind, wide) { const m = pts.length; for (let i = 0; i < m; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], k = typeof col === 'function' ? col(i) : col, t = typeof birth === 'function' ? birth(i) : birth; for (let s = -1; s < 2; s += 2, v++) { P.push(pts[i].x, pts[i].y, pts[i].z); A.push(a.x, a.y, a.z); B.push(b.x, b.y, b.z); C.push(k[0], k[1], k[2]); Q.push(t, kind, s, wide); } if (i) I.push(v - 4, v - 3, v - 2, v - 2, v - 3, v - 1); } },
    shape() { const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['pa', A, 3], ['pb', B, 3], ['c', C, 3], ['q', Q, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I); return g; } };
}
const looks = u => { const w = { uNow: { value: 0 }, uOn: { value: 0 }, uRun: { value: -1 }, uGone: { value: 8 }, uMany: { value: 60 }, uRes: u.uRes, uPx: u.uPx }; return { w, line: new THREE.ShaderMaterial({ vertexShader: LINE_V, fragmentShader: LINE_F, uniforms: w, side: THREE.DoubleSide, ...GLOW }), wall: new THREE.ShaderMaterial({ vertexShader: WALL_V, fragmentShader: WALL_F, uniforms: w, side: THREE.DoubleSide, ...GLOW }) }; };
const wallOf = (P, C, Q, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); return g; };

// his two shaders once, out of sight: compiled with the rest of the table's
export function taleWarmers(u) { const l = lines(), o = new V(), p = new V(0.01, 0, 0), { line, wall } = looks(u); l.add([o, p], 0, SLOW, 0, 1); return [new THREE.Mesh(l.shape(), line), new THREE.Mesh(wallOf([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 1, 2]), wall)]; }

// t: { way: [[x, z, h, how fast 0..1], ...] evenly in time, falls: [{ t, at, h, side, mine }], seconds }; P(x, z, h) puts a place on the table, floor(x, z) the ground or the sea there.
export function taleOf(t, u, P, floor) {
  const g = new THREE.Group(), n = t.way.length, raw = t.way.map(q => P(q[0], q[1], q[2])), many = Math.min(720, Math.max(n, n < 260 ? n * 3 : n * 2)), curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal'), pts = Array.from({ length: many }, (_, i) => curve.getPoint(i / (many - 1))), born = i => i / (many - 1);
  const quick = i => { const k = i / (many - 1) * (n - 1), a = Math.floor(k), b = Math.min(n - 1, a + 1); return t.way[a][3] + (t.way[b][3] - t.way[a][3]) * (k - a); }, hue = i => { const k = clamp(quick(i), 0, 1); return SLOW.map((v, c) => v + (FAST[c] - v) * k * k); }, at = k => pts[clamp(Math.round(k * (many - 1)), 0, many - 1)];
  const L = lines(); L.add(pts, born, hue, 0, 1.9);
  const wp = [], wc = [], wq = [], wi = []; for (let i = 0; i < many; i++) { const p = pts[i], y = Math.min(p.y - 0.001, floor(p.x, p.z)), k = hue(i); wp.push(p.x, y, p.z, p.x, p.y, p.z); for (let s = 0; s < 2; s++) wc.push(k[0], k[1], k[2]); wq.push(born(i), 0, born(i), 1); if (i) wi.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  const spots = t.falls.map(f => { const c = COLOUR[f.mine ? 'goal' : f.side] ?? COLOUR.foe, p = f.mine === 'hit' ? at(f.t).clone() : P(f.at[0], f.at[1], f.h), a = f.mine === 'hit' ? 0.009 : 0.0115, y = Math.min(p.y - 0.001, floor(p.x, p.z));
    if (f.mine === 'hit') L.add([[a, 0], [0, a], [-a, 0], [0, -a], [a, 0]].map(q => new V(p.x + q[0], p.y, p.z + q[1])), f.t, c, 1, 1.5);
    else { L.add([new V(p.x - a, p.y, p.z - a), new V(p.x + a, p.y, p.z + a)], f.t, c, 1, 1.7); L.add([new V(p.x - a, p.y, p.z + a), new V(p.x + a, p.y, p.z - a)], f.t, c, 1, 1.7); L.add([p, new V(p.x, y, p.z)], f.t, c.map(v => v * 0.45), 1, 1); }
    // the shot: from where he was three seconds before to where it fell
    if (!f.mine && f.side !== 'friend') { const from = at(f.t - 3 / t.whole), far = from.distanceTo(p); if (far > 0.004 && far < 0.8) { const mid = from.clone().lerp(p, 0.5); mid.y += far * 0.12; const arc = new THREE.QuadraticBezierCurve3(from.clone(), mid, p).getPoints(12), s = 0.03; L.add(arc, i => Math.max(0, f.t - s * (1 - i / 12)), [2.2, 1.9, 1.3], 2, 1.1); } }
    return p; });
  // his best before this one, beside it: thin, amber, broken, each on its own clock, so that one sees who was where first
  let old = null; if (t.best) { const O = t.best.way.map(q => P(q[0], q[1], q[2])), pace = Math.min(1.9, t.best.whole / t.whole), c = new THREE.CatmullRomCurve3(O, false, 'centripetal'), m = O.length * 4, q = Array.from({ length: m }, (_, i) => c.getPoint(i / (m - 1))); L.add(q, i => i / (m - 1) * pace, [1.5, 0.82, 0.26], 3, 1.2); old = { pts: q, pace, at: k => q[clamp(Math.round(k / pace * (m - 1)), 0, m - 1)] }; }
  const { w, line, wall } = looks(u), way = new THREE.Mesh(L.shape(), line), curtain = new THREE.Mesh(wallOf(wp, wc, wq, wi), wall); w.uGone.value = t.seconds / 1.5; w.uMany.value = Math.max(12, Math.round(t.whole / 10)); way.renderOrder = 10; curtain.renderOrder = 6; g.add(curtain, way);      // (a line in the curtain every ten seconds)
  for (const m of [way, curtain]) m.frustumCulled = false;
  const bursts = Array.from({ length: 4 }, () => { const b = burstOf(0.085, COLOUR.foe, u); b.visible = false; b.userData.age = 9; g.add(b); return b; }); let turn = 0;
  return { g, pts, spots, at, w, old,
    blow(p, side) { const b = bursts[turn++ % 4], c = COLOUR[side] ?? COLOUR.foe; b.position.copy(p); b.material.uniforms.uCol.value.set(c[0], c[1], c[2]); b.userData.age = 0; },
    // k: how much of it is there (it comes, it goes out); now: how far it is told (over 1: all of it, and the last shots go out); run: where on it he is again, or -1
    set(k, now, run, dt) { w.uOn.value = k; w.uNow.value = now; w.uRun.value = run; for (const b of bursts) { const a = b.userData.age += dt; b.visible = a < 1.3; b.material.uniforms.uAge.value = Math.min(1, a / 1.3); b.material.uniforms.uOn.value = a < 1.3 ? k : 0; } },
    // what the eye keeps in sight while it is told: where he has just been, where he is going next, and what fell there
    window(now, out) { out.length = 0; const a = Math.max(0, Math.floor((now - 0.3) * (many - 1))), b = Math.min(many - 1, Math.ceil((now + 0.13) * (many - 1))), s = Math.max(1, Math.floor((b - a) / 24)); for (let i = a; i <= b; i += s) out.push(pts[i]); for (let i = 0; i < spots.length; i++) { const f = t.falls[i]; if (f.t > now - 0.22 && f.t < now + 0.06) out.push(spots[i]); } return out; } };
}
