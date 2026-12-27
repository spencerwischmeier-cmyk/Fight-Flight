// The flight just flown, as the hologram table draws it behind the debrief (src/briefing-review.js writes it down, src/briefing-table.js shows it): his way as one line of light that draws
// itself, whiter where he was fast, and a thin curtain from it down to the sea, so that one sees how high he was; where each of them fell, a cross on a stem, and the shot that did it; where he was
// hit himself. All of it is three drawings and, for a moment, a burst of light. Shapes and shaders only: when and where is the table's affair.
import * as THREE from 'three';
import { GLOW } from './briefing-ground.js';
import { COLOUR, burstOf } from './briefing-marks.js';
const V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), SLOW = [0.18, 0.72, 1.75], FAST = [2.1, 2.35, 2.6];

// lines so many points wide; each point knows when it comes (q.x, 0 to 1 of the telling) and what it is (q.y: 0 to -1 his way, and how much of it stays when he has gone by: 0 a faint thread, -1 all of it;
// 0.6 and a hundredth for each that fell: its mark; 2 a shot, which goes out again; 3 his best flight before this one; 4 his longest shot)
const LINE_V = 'attribute vec3 pa,pb,c;attribute vec4 q;uniform vec2 uRes;uniform float uPx;varying float vS;varying vec2 vQ;varying vec3 vC;void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(pa,1.),b=projectionMatrix*modelViewMatrix*vec4(position,1.),d4=projectionMatrix*modelViewMatrix*vec4(pb,1.);vec2 d=(d4.xy/d4.w-a.xy/a.w)*uRes;d/=max(length(d),1e-4);vS=q.z;vQ=q.xy;vC=c;b.xy+=vec2(-d.y,d.x)*q.z*max(q.w,uPx)/uRes*b.w;gl_Position=b;}';
const LINE_F = 'precision highp float;varying float vS;varying vec2 vQ;varying vec3 vC;uniform float uNow,uOn,uRun,uGone,uMany,uRoll,uLit,uFlare,uLong;void main(){float age=uNow-vQ.x;if(age<0.)discard;float s=abs(vS),k;if(vQ.y<.3){float run=uRun>=0.?exp(-max(uRun-vQ.x,0.)*20.)*step(vQ.x,uRun):0.,stay=max(clamp(-vQ.y,0.,1.),max(1.-smoothstep(.03,.17,age),run));s*=mix(1.9,1.,stay);float head=exp(-age*34.)*step(uNow,1.02);k=mix(.13,.62,stay)+1.7*head+1.3*run;}else if(vQ.y<1.5){float me=1.-smoothstep(.002,.004,abs(vQ.y-uLit));k=mix(.72,vQ.y<uLit+.002?.98:.26,uRoll)+1.9*exp(-age*uGone*1.6)+2.6*uFlare*me;}else if(vQ.y<2.5)k=max(0.,1.-age*uGone);else if(vQ.y<3.5)k=(.26+1.2*exp(-age*40.)*step(uNow,1.6))*(.55+.45*step(.4,fract(vQ.x*uMany*.5)));else{k=step(vQ.x*.999,uLong)*(.75+1.8*exp(-max(uLong-vQ.x,0.)*9.)*step(uLong,.999));}float a=1.-smoothstep(.4,1.,s);gl_FragColor=vec4(vC*a*k*uOn,a*min(k,1.)*.45*uOn);}';
// (q: when; how high up it, 0 to 1; the tens of seconds of the flight, a line for each; how much of it stays)
const WALL_V = 'attribute vec3 c;attribute vec4 q;varying vec4 vQ;varying vec3 vC;void main(){vQ=q;vC=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const WALL_F = 'precision highp float;varying vec4 vQ;varying vec3 vC;uniform float uNow,uOn,uRun;void main(){float age=uNow-vQ.x;if(age<0.)discard;float w=fwidth(vQ.z),l=(1.-smoothstep(w*.6,w*1.6,abs(fract(vQ.z-.5)-.5)))*(1.-smoothstep(.15,.5,w)),run=uRun>=0.?exp(-max(uRun-vQ.x,0.)*26.)*step(vQ.x,uRun):0.,head=exp(-age*26.)*step(uNow,1.02),stay=max(vQ.w,max(1.-smoothstep(.03,.17,age),run));gl_FragColor=vec4(vC*((vQ.y*vQ.y*(.030+.075*l+.16*head+.12*run)+.014*l)*uOn*mix(.10,1.,stay)),0.);}';

function lines() {      // (points gathered, then one shape made of them)
  const P = [], A = [], B = [], C = [], Q = [], I = []; let v = 0;
  return { add(pts, birth, col, kind, wide) { const m = pts.length; for (let i = 0; i < m; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], k = typeof col === 'function' ? col(i) : col, t = typeof birth === 'function' ? birth(i) : birth; for (let s = -1; s < 2; s += 2, v++) { P.push(pts[i].x, pts[i].y, pts[i].z); A.push(a.x, a.y, a.z); B.push(b.x, b.y, b.z); C.push(k[0], k[1], k[2]); Q.push(t, typeof kind === 'function' ? kind(i) : kind, s, wide); } if (i) I.push(v - 4, v - 3, v - 2, v - 2, v - 3, v - 1); } },
    shape() { const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['pa', A, 3], ['pb', B, 3], ['c', C, 3], ['q', Q, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I); return g; } };
}
const looks = u => { const w = { uNow: { value: 0 }, uOn: { value: 0 }, uRun: { value: -1 }, uGone: { value: 8 }, uMany: { value: 60 }, uRoll: { value: 0 }, uLit: { value: 9 }, uFlare: { value: 0 }, uLong: { value: 0 }, uRes: u.uRes, uPx: u.uPx }; return { w, line: new THREE.ShaderMaterial({ vertexShader: LINE_V, fragmentShader: LINE_F, uniforms: w, side: THREE.DoubleSide, ...GLOW }), wall: new THREE.ShaderMaterial({ vertexShader: WALL_V, fragmentShader: WALL_F, uniforms: w, side: THREE.DoubleSide, ...GLOW }) }; };
const wallOf = (P, C, Q, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I); return g; };

// his two shaders once, out of sight: compiled with the rest of the table's
export function taleWarmers(u) { const l = lines(), o = new V(), p = new V(0.01, 0, 0), { line, wall } = looks(u); l.add([o, p], 0, SLOW, 0, 1); return [new THREE.Mesh(l.shape(), line), new THREE.Mesh(wallOf([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], new Array(12).fill(0), [0, 1, 2]), wall)]; }

// t: { way: [[x, z, h, how fast 0..1, when 0..1, how much of it stays 0..1, second of the flight], ...] evenly in the flight's time, falls: [{ t, at, h, side, mine, shot, far }], seconds }; P(x, z, h) puts a
// place on the table, floor(x, z) the ground or the sea there.
export function taleOf(t, u, P, floor) {
  const g = new THREE.Group(), n = t.way.length, raw = t.way.map(q => P(q[0], q[1], q[2])), many = Math.min(720, Math.max(n, n < 260 ? n * 3 : n * 2)), curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal'), pts = Array.from({ length: many }, (_, i) => curve.getPoint(i / (many - 1)));
  const of = (i, c) => { const k = i / (many - 1) * (n - 1), a = Math.floor(k), b = Math.min(n - 1, a + 1); return t.way[a][c] + (t.way[b][c] - t.way[a][c]) * (k - a); }, B = Float32Array.from(pts, (_, i) => of(i, 4)), born = i => B[i];
  // (which of the points he is at when so much is told; between two of them, too)
  const where = k => { let a = 0, b = many - 1; while (b - a > 1) { const m = (a + b) >> 1; if (B[m] <= k) a = m; else b = m; } return a + clamp((k - B[a]) / Math.max(1e-6, B[b] - B[a]), 0, 1); }, at = k => pts[clamp(Math.round(where(k)), 0, many - 1)];
  const hue = i => { const k = clamp(of(i, 3), 0, 1); return SLOW.map((v, c) => v + (FAST[c] - v) * k * k); };
  const L = lines(); L.add(pts, born, hue, i => -of(i, 5), 1.9);
  const wp = [], wc = [], wq = [], wi = []; for (let i = 0; i < many; i++) { const p = pts[i], y = Math.min(p.y - 0.001, floor(p.x, p.z)), k = hue(i), tens = of(i, 6) / 10, stay = of(i, 5); wp.push(p.x, y, p.z, p.x, p.y, p.z); for (let s = 0; s < 2; s++) { wc.push(k[0], k[1], k[2]); wq.push(B[i], s, tens, stay); } if (i) wi.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  let long = null; const spots = t.falls.map((f, i) => { const c = COLOUR[f.mine ? 'goal' : f.side] ?? COLOUR.foe, p = f.mine === 'hit' ? at(f.t).clone() : P(f.at[0], f.at[1], f.h), a = f.mine === 'hit' ? 0.009 : 0.0115, y = Math.min(p.y - 0.001, floor(p.x, p.z)), id = 0.6 + i * 0.01;
    if (f.mine === 'hit') L.add([[a, 0], [0, a], [-a, 0], [0, -a], [a, 0]].map(q => new V(p.x + q[0], p.y, p.z + q[1])), f.t, c, id, 1.5);
    else { L.add([new V(p.x - a, p.y, p.z - a), new V(p.x + a, p.y, p.z + a)], f.t, c, id, 1.7); L.add([new V(p.x - a, p.y, p.z + a), new V(p.x + a, p.y, p.z - a)], f.t, c, id, 1.7); L.add([p, new V(p.x, y, p.z)], f.t, c.map(v => v * 0.45), id, 1); }
    // the shot: from where he let it go to where it fell; and the longest of them, which is drawn again when all is told, and stays
    if (!f.mine && f.side !== 'friend') { const from = at(f.shot ?? f.t - 0.03), far = from.distanceTo(p); if (far > 0.004 && far < 1.2) { const mid = from.clone().lerp(p, 0.5); mid.y += far * 0.12; const arc = m => new THREE.QuadraticBezierCurve3(from.clone(), mid, p).getPoints(m), s = 0.03; L.add(arc(12), i => Math.max(0, f.t - s * (1 - i / 12)), [2.2, 1.9, 1.3], 2, 1.1); if (f.far) { const q = arc(24); L.add(q, i => i / 24, [2.3, 1.25, 0.5], 4, 1.7); long = { i, at: q[13] }; } } }
    return p; });
  // his best before this one, beside it: thin, amber, broken, each on its own clock, so that one sees who was where first
  let old = null; if (t.best) { const O = t.best.way.map(q => P(q[0], q[1], q[2])), l = O.length, c = new THREE.CatmullRomCurve3(O, false, 'centripetal'), m = l * 4, q = Array.from({ length: m }, (_, i) => c.getPoint(i / (m - 1))), W = Float32Array.from(q, (_, i) => { const k = i / (m - 1) * (l - 1), a = Math.floor(k), b = Math.min(l - 1, a + 1); return Math.min(1.9, t.best.way[a][3] + (t.best.way[b][3] - t.best.way[a][3]) * (k - a)); }); L.add(q, i => W[i], [1.5, 0.82, 0.26], 3, 1.2); old = { pts: q, at: k => { let a = 0, b = m - 1; while (b - a > 1) { const h = (a + b) >> 1; if (W[h] <= k) a = h; else b = h; } return q[b]; } }; }
  // the other one, in a duel: a line of his own in his colour, on the same clock
  let foe = null; if (t.foe) { const O = t.foe.way.map(q => P(q[0], q[1], q[2])), l = O.length, c = new THREE.CatmullRomCurve3(O, false, 'centripetal'), m = Math.min(600, l * 3), of_ = (i, k) => { const v = i / (m - 1) * (l - 1), a = Math.floor(v), b = Math.min(l - 1, a + 1); return t.foe.way[a][k] + (t.foe.way[b][k] - t.foe.way[a][k]) * (v - a); }, q = Array.from({ length: m }, (_, i) => c.getPoint(i / (m - 1))), W = Float32Array.from(q, (_, i) => of_(i, 3)); L.add(q, i => W[i], COLOUR.foe, i => -of_(i, 4), 1.7); foe = { way: { c: q, long: W, all: 1 }, from: W[0], to: W[m - 1], name: t.foe.name, jet: t.foe.jet }; }
  const { w, line, wall } = looks(u), way = new THREE.Mesh(L.shape(), line), curtain = new THREE.Mesh(wallOf(wp, wc, wq, wi), wall); w.uGone.value = t.seconds / 1.5; w.uMany.value = Math.max(12, Math.round(t.whole / 10)); way.renderOrder = 10; curtain.renderOrder = 6; g.add(curtain, way);
  for (const m of [way, curtain]) m.frustumCulled = false;
  const bursts = Array.from({ length: 4 }, () => { const b = burstOf(0.085, COLOUR.foe, u); b.visible = false; b.userData.age = 9; g.add(b); return b; }); let turn = 0;
  // what counts: the parts of his way that stay, and what fell (the eye keeps these in sight when all is told)
  const heart = pts.filter((_, i) => i % 5 === 0 && of(i, 5) > 0.3);
  // when all is told, what he brought down lights up once more, one after another; then his longest shot
  const mine = t.falls.map((f, i) => i).filter(i => !t.falls[i].mine && t.falls[i].side === 'foe'), each = clamp(3.4 / Math.max(1, mine.length), 0.14, 0.42); let roll = -1, lit = 0;
  return { g, pts, spots, at, w, old, foe, long, heart: heart.length > 8 ? heart : pts, way: { c: pts, long: B, all: 1 }, secondOf: k => of(where(k), 6), rolls: () => mine.length * each + 0.6,
    blow(p, side, size = 1) { const b = bursts[turn++ % 4], c = COLOUR[side] ?? COLOUR.foe; b.position.copy(p); b.scale.setScalar(size); b.material.uniforms.uCol.value.set(c[0], c[1], c[2]); b.userData.age = 0; },
    // all is told: `heard(i, n)` as each of them lights up, and with n = -1 as the longest shot is drawn
    call(heard) { if (roll < 0) { roll = 0; lit = 0; w.uLit.value = 0; this.heard = heard; } },
    // k: how much of it is there (it comes, it goes out); now: how far it is told (over 1: all of it, and the last shots go out); run: where on it he is again, or -1
    set(k, now, run, dt) { w.uOn.value = k; w.uNow.value = now; w.uRun.value = run; for (const b of bursts) { const a = b.userData.age += dt; b.visible = a < 1.3; b.material.uniforms.uAge.value = Math.min(1, a / 1.3); b.material.uniforms.uOn.value = a < 1.3 ? k * Math.min(1, b.scale.x) : 0; }
      if (roll < 0) return; roll += dt; w.uRoll.value = Math.min(1, roll * 2.5); w.uFlare.value *= Math.exp(-dt * 5);
      if (lit < mine.length && roll > 0.5 + lit * each) { const i = mine[lit++]; w.uLit.value = 0.6 + i * 0.01; w.uFlare.value = 1; this.blow(spots[i], t.falls[i].side, 0.6); this.heard?.(i, lit); if (lit === mine.length) this.last = roll; }
      if (lit === mine.length && w.uLong.value < 1 && roll > (this.last ?? 0.5) + 0.7) { if (long && !w.uLong.value) this.heard?.(long.i, -1); w.uLit.value = 9; w.uLong.value = Math.min(1, w.uLong.value + dt / 0.8); } },
    // what the eye keeps in sight while it is told: where he has just been, where he is going next, and what fell there
    window(now, out) { out.length = 0; const a = Math.floor(where(now - 0.26)), b = Math.ceil(where(now + 0.12)), s = Math.max(1, Math.floor((b - a) / 24)); for (let i = a; i <= b; i += s) out.push(pts[i]); for (let i = 0; i < spots.length; i++) { const f = t.falls[i]; if (f.t > now - 0.2 && f.t < now + 0.06) out.push(spots[i]); }
      if (foe) for (const k of [now - 0.12, now, now + 0.05]) if (k >= foe.from && k <= foe.to) { const W = foe.way.long; let a = 0, b = W.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (W[m] <= k) a = m; else b = m; } out.push(foe.way.c[a]); } return out; } };      // (and in a duel the other one with him)
}
