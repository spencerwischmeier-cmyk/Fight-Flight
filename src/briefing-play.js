// The plan flies itself: when the last word of a briefing is said, and as long as nobody presses anything about every twenty seconds again, the hologram table plays the mission in six to nine
// seconds. His aircraft runs along its way in, what stands on the list is hit in its order, flashes and falls into light, and he goes home; round a great foe its weak places go one group after
// another and then it breaks. Then all of it comes up again and stands as before.
//
// What it does it reads off the cues (src/briefing-plan.js) and the list of objectives (`plan.aims`): no page of its own for any mission. `script()` lays out his path and when each blow falls;
// `step(dt)` flies it. The table (src/briefing-table.js) lends it the marks that stand there: `m.act` on a mark says where it is on its way and how far it has fallen, `m.hush` how much of it is to be seen.
// Six drawings while it plays: his aircraft (2), the light behind him, sparks, flashes, shots; each of the last three one drawing for all, moved by the chip alone.
import * as THREE from 'three';
import { GLOW } from './briefing-ground.js';
import { COLOUR, ribbons, flightOf } from './briefing-marks.js';
const V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---- sparks, flashes, shots
const SPARKS = 640, FLASHES = 28, SHOTS = 28, ARC = 14;
const SPARK_V = 'attribute vec4 o,v;uniform float uT,uPx;uniform vec2 uRes;varying float vK,vS,vA;vec3 at(float a){return o.xyz+v.xyz*(1.-exp(-a*3.2))/3.2-vec3(0.,.055,0.)*a*a;}void main(){float a=uT-o.w,l=abs(v.w);if(a<0.||a>l){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 p=projectionMatrix*viewMatrix*vec4(at(a),1.),q=projectionMatrix*viewMatrix*vec4(at(max(0.,a-.05)),1.);vec2 d=(p.xy/p.w-q.xy/q.w)*uRes;float n=length(d);d=n>.01?d/n:vec2(0.,1.);vK=1.-a/l;vS=position.x;vA=step(0.,v.w);vec4 e=mix(q,p,position.y);e.xy+=(vec2(-d.y,d.x)*position.x+d*(position.y*2.-1.))*max(1.35,uPx)*(.6+.8*vK)/uRes*e.w;gl_Position=e;}';
const SPARK_F = 'precision highp float;varying float vK,vS,vA;void main(){float a=(1.-smoothstep(.2,1.,abs(vS)))*min(1.,vK*2.2);vec3 c=mix(mix(vec3(2.1,.55,.12),vec3(3.4,2.5,1.4),vK*vK),mix(vec3(.25,.85,1.6),vec3(1.8,2.6,3.2),vK*vK),1.-vA);gl_FragColor=vec4(c*a,a*.2);}';
const FLASH_V = 'attribute vec4 o,v;uniform float uT;varying vec2 vQ;varying float vA,vS;void main(){float a=uT-o.w;vA=a/v.w;vS=o.x*91.+o.z*57.;vQ=position.xy;if(a<0.||vA>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 p=viewMatrix*vec4(o.xyz,1.);p.xy+=position.xy*v.x;gl_Position=projectionMatrix*p;}';
const FLASH_F = 'precision highp float;varying vec2 vQ;varying float vA,vS;void main(){float r=length(vQ);if(r>1.)discard;float a=vA,b=1.-a,e=1.-b*b*b,g=(r-e*.92)/(.018+.05*a),ring=exp(-g*g)*b*b*b,an=atan(vQ.y,vQ.x),ray=pow(max(.5+.5*sin(an*7.+vS+sin(an*3.+vS)*2.2),0.),8.)*exp(-r*(3.+5.*a))*b*b,core=exp(-r*r*(7.+46.*a))*max(0.,1.-a*1.5);vec3 c=vec3(3.,1.5,.5)*(ring*.42+ray*1.1)+mix(vec3(3.6,1.5,.4),vec3(4.6,3.9,2.9),core)*core;gl_FragColor=vec4(c,core*.6);}';
const SHOT_V = 'attribute vec4 o,v;uniform float uT,uPx;uniform vec2 uRes;varying float vF,vS,vH;vec3 at(float f){vec3 a=o.xyz,b=v.xyz;float l=distance(a,b);vec3 m=(a+b)*.5+vec3(0.,l*.13,0.);return mix(mix(a,m,f),mix(m,b,f),f);}void main(){float t=(uT-o.w)/abs(v.w);if(t<0.||t>1.7){gl_Position=vec4(2.,2.,2.,1.);return;}vF=position.y;vH=t*t*.35+t*.65;vS=position.x;vec4 p=projectionMatrix*viewMatrix*vec4(at(position.y),1.),q=projectionMatrix*viewMatrix*vec4(at(position.y+.03),1.);vec2 d=(q.xy/q.w-p.xy/p.w)*uRes;d/=max(length(d),1e-4);p.xy+=vec2(-d.y,d.x)*position.x*max(1.6,uPx)/uRes*p.w;gl_Position=p;}';
const SHOT_F = 'precision highp float;varying float vF,vS,vH;void main(){float b=vH-vF;if(b<0.||vF>1.)discard;float a=(1.-smoothstep(.25,1.,abs(vS)))*(exp(-b*5.)*.55+exp(-b*60.)*1.9)*(1.-smoothstep(1.05,1.5,vH));gl_FragColor=vec4(mix(vec3(.7,1.7,2.6),vec3(3.2,2.8,2.2),exp(-b*22.))*a,a*.25);}';
// (the light he leaves behind him: bright at his tail, a thread further back)
const TRAIL_F = 'precision highp float;varying float vA;varying float vS;uniform vec3 uCol;uniform float uShow,uDash,uT,uLen,uOn,uRun;void main(){float b=uRun*uLen-vA;if(b<0.)discard;float a=(1.-smoothstep(.3,1.,abs(vS)))*(1.7*exp(-b*13.)+.75*exp(-b*2.6)+.10)*uOn;gl_FragColor=vec4(uCol*a,a*.35);}';
function pool(n, V_, F_, u, quad, idx, order, more = {}) {
  const g = new THREE.InstancedBufferGeometry(), O = new Float32Array(n * 4).fill(-99), W = new Float32Array(n * 4).fill(0.01); g.setAttribute('position', new THREE.Float32BufferAttribute(quad, 3)); g.setIndex(idx); const o = new THREE.InstancedBufferAttribute(O, 4), v = new THREE.InstancedBufferAttribute(W, 4); o.setUsage(THREE.DynamicDrawUsage); v.setUsage(THREE.DynamicDrawUsage); g.setAttribute('o', o); g.setAttribute('v', v); g.instanceCount = n;
  for (let i = 3; i < O.length; i += 4) O[i] = -1e4; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: V_, fragmentShader: F_, uniforms: { uT: u.uT, uPx: u.uPx, uRes: u.uRes }, side: THREE.DoubleSide, ...GLOW, ...more })); m.frustumCulled = false; m.renderOrder = order; let at = 0;
  return { m, put(a, b) { O.set(a, at * 4); W.set(b, at * 4); at = (at + 1) % n; o.needsUpdate = v.needsUpdate = true; }, clear() { for (let i = 3; i < O.length; i += 4) O[i] = -1e4; o.needsUpdate = true; } };
}
const LINE = [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], arc = () => { const P = [], I = []; for (let i = 0; i <= ARC; i++) { P.push(-1, i / ARC, 0, 1, i / ARC, 0); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } return [P, I]; };
function lights(u) {
  const [P, I] = arc(), sparks = pool(SPARKS, SPARK_V, SPARK_F, u, LINE, [0, 1, 2, 2, 1, 3], 17), flash = pool(FLASHES, FLASH_V, FLASH_F, u, [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], [0, 1, 2, 2, 1, 3], 18, { depthTest: false }), shots = pool(SHOTS, SHOT_V, SHOT_F, u, P, I, 16), T = u.uT; let seed = 1; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  return { all: [sparks, flash, shots],
    burst(p, size, n, cold = false) { flash.put([p.x, p.y, p.z, T.value], [size, 0, 0, 0.85]); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = rnd() * 1.5 - 0.45, r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))), s = size * (0.8 + 3.2 * rnd() * rnd()); sparks.put([p.x, p.y, p.z, T.value + rnd() * 0.05], [Math.cos(a) * r * s, y * s + size * 0.5, Math.sin(a) * r * s, (0.6 + 1.1 * rnd()) * (cold ? -1 : 1)]); } },
    // (what is left of a thing as it goes: sparks that rise off it and sink)
    ash(p, size, n) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = rnd() * size; sparks.put([p.x + Math.cos(a) * r, p.y + (rnd() - 0.5) * size * 0.3, p.z + Math.sin(a) * r, T.value + rnd() * 0.7], [Math.cos(a) * size * 0.4, size * (0.1 + 0.5 * rnd()), Math.sin(a) * size * 0.4, 0.8 + 1.2 * rnd()]); } },
    shot(a, b, secs) { shots.put([a.x, a.y, a.z, T.value], [b.x, b.y, b.z, secs]); }, clear() { for (const p of [sparks, flash, shots]) p.clear(); } };
}
const trailOf = (pts, u) => { const r = ribbons([pts], COLOUR.me, u, { w: 2.6, frag: TRAIL_F }); r.renderOrder = 12; return r; };
// (each program once, out of sight: compiled with the rest of the table's)
export function playWarmers(u) { const L = lights(u); return [...L.all.map(p => p.m), trailOf([new V(), new V(0.01, 0, 0)], u)]; }

// ---- which of the things on the list are hit, and which he only goes to. By the words of the objective: what flies, swims or rolls and is theirs is hit unless the words say to follow it or let it be; a place is hit where they say so.
const W_ = { Guns: /gun|turret/i, Turrets: /open|gun|turret/i, Launchers: /launcher|gun/i, Radar: /radar|echo/i, 'Her radar': /radar|open/i, Arms: /crane/i, Cranes: /crane/i, Plates: /plate|engine/i, Engines: /engine/i, Wheels: /paddle/i, 'The furnace': /furnace/i, 'The great gun': /great gun|big gun/i, 'Signal arms': /roof|gun/i, 'Two radar domes': /dome/i };
const LETS = /follow|behind|time to turn|hold while|wait for/i, OWN = /^The books$/, HITS = /destroy|sink|stop|break|wreck|burn|bring down|blind|guns|cranes|silence|put out|shut|open the|drop|clear the (?!sky|town|gorge)|beat|shoot|knock|charges|launch|chain|\bhit\b|two more|shell/i, SPARES = /nothing may|nothing hits|not this one|lantern island/i;
export function stopsOf(plan, texts) {      // [{ i: which objective, hits: [cue, ...], goes: [cue, ...] }, ...]
  const done = new Set(), out = []; (plan.aims ?? []).forEach((L, i) => { const t = texts[i] ?? '', hits = [], goes = [];
    for (const c of L) { if (c.units && (c.side === 'foe' || c.side === 'goal') && !LETS.test(t) && !OWN.test(c.units.name ?? '') || c.sites && c.side !== 'friend' && HITS.test(t)) { if (!done.has(c)) hits.push(c); } }
    for (const c of L) { if (hits.includes(c)) continue; if (!hits.length && (c.ring || c.dome) && !c.units && HITS.test(t) && c.side !== 'friend' && c.side !== 'me' && !SPARES.test(c.ring?.name ?? '')) hits.push(c); else if (!hits.length) goes.push(c); }
    for (const c of hits) done.add(c); if (hits.length || goes.length) out.push({ i, hits, goes }); }); return out;
}

// ---- his path: as an aircraft flies it, with so tight a turn and no tighter, from one place to the next. way: points he follows exactly (his own way in); to: [{ at, r }, ...] places he then makes for, in turn
const STEP = 0.012, HARD = 0.13;
export function flown(way, to, floor) {
  const P = [], at = []; let a, y; const p = way[0].clone(); let left = 0; for (let i = 1; i < way.length; i++) { const l = way[i].distanceTo(way[i - 1]); for (let s = left; s < l; s += STEP) P.push(new V().lerpVectors(way[i - 1], way[i], s / l)); left = (left + Math.ceil((l - left) / STEP) * STEP - l) % STEP; } if (P.length < 2) P.push(p, way.at(-1).clone());
  const e = P.at(-1), d = P[Math.max(0, P.length - 6)]; a = Math.atan2(e.z - d.z, e.x - d.x); p.copy(e); y = p.y; const wayIn = P.length;
  const all = []; { let q = e, b = a; for (const t of to) { const l = Math.hypot(t.at.x - q.x, t.at.z - q.z), c = Math.atan2(t.at.z - q.z, t.at.x - q.x), d = Math.atan2(Math.sin(c - b), Math.cos(c - b)); if (l < 0.30 && (l < 0.05 || Math.abs(d) > 0.9)) { const w = b + (d < 0 ? -0.35 : 0.35), o = new V(q.x + Math.cos(w) * 0.30, Math.max(q.y, t.at.y) + 0.05, q.z + Math.sin(w) * 0.30), r = Math.hypot(o.x, o.z); if (r > 0.95) o.multiplyScalar(0.95 / r); all.push({ at: o, own: true }); b = Math.atan2(t.at.z - o.z, t.at.x - o.x); } else b = c; all.push(t); q = t.at; } }
  for (const t of all) { let near = 1e9, n = 0; while (n++ < 260) { const dx = t.at.x - p.x, dz = t.at.z - p.z, l = Math.hypot(dx, dz); if (l < 0.035 || l > near + 0.004 && near < 0.11 || l > near + 0.05 && n > 150) break; near = Math.min(near, l); let b = Math.atan2(dz, dx) - a; b = Math.atan2(Math.sin(b), Math.cos(b)); const most = STEP / (t.hard ?? HARD) * Math.min(1, 0.25 + n * 0.12); a += clamp(b * 0.35, -most, most); p.x += Math.cos(a) * STEP; p.z += Math.sin(a) * STEP; const f = floor(p.x, p.z) + 0.028; y += clamp((Math.max(t.at.y, f) - y) * 0.07, -0.006, 0.006); p.y = y = Math.max(y, f); P.push(p.clone()); } if (!t.own) at.push(P.length - 1); }
  // (its heights evened out, its heading and how far it leans in each turn)
  const G = Float32Array.from(P, p => floor(p.x, p.z) + 0.02); for (let i = 0; i < P.length; i++) P[i].y = Math.max(P[i].y, G[i]); for (let i = 1; i < P.length; i++) P[i].y = Math.max(P[i].y, P[i - 1].y - STEP * 0.7); for (let i = P.length - 2; i >= 0; i--) P[i].y = Math.max(P[i].y, P[i + 1].y - STEP * 0.7);      // (over a ridge he climbs in time, and comes down behind it no steeper)
  for (let k = 0; k < 10; k++) for (let i = 1; i < P.length - 1; i++) P[i].y = Math.max((P[i - 1].y + P[i].y * 2 + P[i + 1].y) / 4, G[i]);
  const n = P.length, H = new Float32Array(n), B = new Float32Array(n), U = new Float32Array(n); for (let i = 0; i < n; i++) { const q = P[Math.min(n - 1, i + 1)], o = P[Math.max(0, i - 1)]; H[i] = Math.atan2(q.z - o.z, q.x - o.x); U[i] = Math.atan2(q.y - o.y, Math.hypot(q.x - o.x, q.z - o.z)); } for (let i = 3; i < n - 3; i++) { const t = H[i + 3] - H[i - 3]; B[i] = clamp(Math.atan2(Math.sin(t), Math.cos(t)) * 1.7, -1.25, 1.25); } for (let k = 0; k < 5; k++) for (let i = 1; i < n - 1; i++) B[i] = (B[i - 1] + B[i] * 2 + B[i + 1]) / 4;
  return { P, H, B, U, at, wayIn };
}

// T: what the table lends: { u, root, UNIT, floor(x, z), along(way, k, out), plan, texts, marks, great, kindMe, chime(name, gain), list(i): lights an objective, eye }
export function installPlay(u, root) {
  let T = null, S = null, L = null, g = null, times = 0, job = null; const dead = [];
  const spotOf = (T, c) => { const q = c.ring?.at ?? c.dome?.at ?? c.beacon?.at ?? c.lamps?.[0]?.at ?? c.at ?? null; return q ? T.on(q[0], q[1], c.h ?? 0) : null; };
  // what is hit in one pass: where it is when the blow falls, and what is to happen to it
  function blow(T, c, secs) {
    const m = T.marks.find(m => m.c === c); if (!m) return null;
    if (c.units && m.fly) { const F = m.fly, now = F.f ?? 0, q = c.units, rate = q.still || q.swarm ? 0 : F.rate; let f0 = now, k0 = F.show ?? 0; if (!q.round && !q.swarm && !q.still && (k0 < 0.5 || now + rate * secs > 0.82 || now < 0.04)) { f0 = Math.max(0.05, Math.min(0.5, 0.62 - rate * secs)); k0 = 0; } const f1 = q.round ? f0 + rate * secs : Math.min(0.9, f0 + rate * secs), at = q.swarm ? T.along(F.way, 0.5, new V()) : T.along(F.way, f1 % 1, new V()); return { m, c, at, f0, f1, k0, flies: true }; }
    if (c.sites) { const P = (m.sites ?? []).map(s => s.position.clone()); if (!P.length) return null; const at = P.reduce((s, p) => s.add(p), new V()).multiplyScalar(1 / P.length); return { m, c, at, sites: P }; }
    const at = spotOf(T, c); return at && { m, c, at, spot: true };
  }
  function* script(T_) {      // (in three pieces, one a frame)
    const T = T_, plan = T.plan, G = T.great, boss = G?.g && G.G.stays && !G.G.veil ? G.g.userData : null, mine = plan.lines.flat().filter(c => c.side === 'me' && c.path && c.path.length > 1), first = mine.find(c => c.units && !c.units.round) ?? mine.find(c => c.units) ?? mine[0]; let way = null;
    { const m = first && T.marks.find(m => m.c === first); if (m?.way) { way = m.way.c.map(p => p.clone()); if (first.units?.round) way = way.slice(0, Math.max(4, way.length >> 1)); } } if (!way) way = [new V(-0.72, 0.09, 0.62), new V(-0.4, 0.08, 0.34)];
    const start = way[0].clone(), stops = [], blows = []; let long = 0, begin = null; for (let i = 1; i < way.length; i++) long += way[i].distanceTo(way[i - 1]);
    if (boss) {
      // round it once, a group of its weak places at each side of the way round, and then straight at it
      const C = new V(G.G.at.x, G.G.at.y, G.G.at.z), size = boss.unit, r = clamp(size * 0.60, 0.22, 0.46), W = boss.weak.length ? boss.weak.slice(0, 5).map((w, i) => ({ i, w, P: w.anchors.slice(0, 3) })) : [0, 1].map(i => ({ i: -1, P: [boss.spots[i]] })), n = W.length, cut = way.findIndex(p => Math.hypot(p.x - C.x, p.z - C.z) < r * 1.25); if (cut > 1) way = way.slice(0, cut); const e = way.at(-1), b = way[Math.max(0, way.length - 5)], a0 = Math.atan2(e.z - C.z, e.x - C.x), turn = (e.x - b.x) * (C.z - e.z) - (e.z - b.z) * (C.x - e.x) > 0 ? -1 : 1, by = Math.min(1.35, 4.6 / n);
      for (let j = 0; j < n; j++) { const a = a0 + turn * by * (j + 0.7), h = C.y + boss.high * (j & 1 ? 0.95 : 0.55) + 0.02; stops.push({ at: new V(C.x + Math.cos(a) * r, h, C.z + Math.sin(a) * r) }); blows.push({ boss: j, i: W[j].i, P: W[j].P, stop: stops.length - 1, early: 0.55 }); }
      stops.push({ at: new V(C.x, C.y + boss.high * 1.15 + 0.03, C.z) }); blows.push({ last: true, stop: stops.length - 1, early: 0.42, at: new V(C.x, C.y + boss.high * 0.5, C.z) });
    } else {
      let n = 0, prev = null; begin = (plan.aims ?? []).findIndex(L => L.includes(first)); if (begin < 0) begin = null; const list = stopsOf(plan, T.texts); let secs = 1.6 + Math.min(1.6, long * 0.8);
      for (const s of list) { let any = false; for (const c of s.hits) { if (n >= 7) break; const b = blow(T, c, secs); if (!b || Math.hypot(b.at.x, b.at.z) > 1.05) continue; b.i = s.i; const near = any && prev && Math.hypot(b.at.x - prev.x, b.at.z - prev.z) < 0.14; if (!near) { stops.push({ at: b.at.clone().setY(b.at.y + (b.flies ? 0.03 : 0.07)) }); secs += 1.05; } b.stop = stops.length - 1; b.also = near ? 0.22 : 0; b.early = 0.15; blows.push(b); prev = b.at; any = true; n++; }
        if (!any) for (const c of s.goes.slice(0, 1)) { if (c === first || stops.length > 8) continue; const m = T.marks.find(m => m.c === c), F = m?.fly; let at = c.side === 'me' && m?.way ? null : F ? F.g.position.clone() : c.path && m?.way ? null : spotOf(T, c); if (m?.way && !at) { const w = m.way, k = c.units?.round ? [0.3] : [0.35, 0.95]; for (const q of k) { const p = T.along(w, q, new V()); if (Math.hypot(p.x, p.z) < 1) stops.push({ at: p, i: s.i, goes: m }); } secs += 0.9; continue; } if (at && way.some(p => Math.hypot(p.x - at.x, p.z - at.z) < 0.09)) { begin ??= s.i; continue; }      // (his way in leads by it already)
          if (!at || Math.hypot(at.x, at.z) > 1 || prev && Math.hypot(at.x - prev.x, at.z - prev.z) < 0.05) continue; at.y += 0.05; stops.push({ at, i: s.i, goes: m }); prev = at; secs += 0.9; } }
      if (!blows.length && !stops.length) return null;
    }
    // home: his own way out where the plan has one, else back the way he came, over the rim
    { const back = plan.lines.flat().find(c => c.path && c.side === 'friend' && !c.units && /way out|home/i.test(c.note ?? c.ring?.name ?? '')), m = back && T.marks.find(m => m.c === back); if (m?.way) for (const k of [0.4, 1]) stops.push({ at: T.along(m.way, k, new V()), home: true }); else { const l = Math.hypot(start.x, start.z) || 1; stops.push({ at: new V(start.x / l * 0.97, 0.12, start.z / l * 0.97), home: true }); } }
    yield; const F = flown(way, stops, T.floor); yield; const n = F.P.length, t = new Float32Array(n), slow = new Float32Array(n).fill(1); for (let i = 0; i < F.wayIn; i++) slow[i] = clamp(1.5 / Math.max(0.8, long), 0.35, 0.8); const homes = stops.findIndex(s => s.home); for (let i = F.at[homes - 1] ?? F.wayIn; i < n; i++) slow[i] = 0.72;      // (his way in quickly, and home)
    for (const b of blows) { const i = F.at[b.stop]; for (let k = -30; k < 14; k++) if (slow[i + k]) slow[i + k] = Math.max(slow[i + k], 1.25 - 0.3 * Math.abs(k) / 30); } for (let k = 0; k < 60; k++) { for (let i = 1; i < n - 1; i++) slow[i] = (slow[i - 1] + slow[i] * 2 + slow[i + 1]) / 4; slow[0] = slow[1]; slow[n - 1] = slow[n - 2]; }
    for (let i = 1; i < n; i++) t[i] = t[i - 1] + slow[i]; const whole = clamp(boss ? 5.6 + 0.65 * blows.length : 4.4 + 0.75 * stops.length, 6, 9), k = whole / t[n - 1]; for (let i = 0; i < n; i++) t[i] *= k;
    for (const b of blows) { b.t = Math.max(0.7, t[Math.max(0, F.at[b.stop] - Math.round((b.boss != null ? 0 : b.early) / STEP))] + (b.also ? b.also : 0)); b.shot = Math.max(0.15, b.t - 0.5); } for (let i = 1; i < blows.length; i++) { const gap = blows[i].last ? 0.85 : 0.12; if (blows[i].t < blows[i - 1].t + gap) { blows[i].t = blows[i - 1].t + gap; blows[i].shot = Math.max(blows[i].shot, blows[i].t - 0.5); } }
    // (a great foe's weak places have their own lines in the list: found by their names; what has none belongs to the one before, or the last)
    if (boss) { const end = Math.max(0, T.texts.findLastIndex(t => /core|furnace|lamp|sink|great gun|big gun|shoot down|domes|bring down/i.test(t))); let o = -1; for (const b of blows) { const k = b.last ? end : T.texts.findIndex(t => W_[boss.weak[b.i]?.name]?.test(t)); b.o = o = k >= 0 ? k : o < 0 ? end : o; } }
    return { T, F, t, n, whole, begin, blows, stops, boss, G, first, leave: Math.max(whole - 1.25, (blows.at(-1)?.t ?? 0) + (boss ? 2.1 : 1.45)), end: whole + 0.9 };
  }
  // (what he hit comes up again and the names with it, while he is still on his last stretch home; then he is gone, and his own mark flies its way again)
  function back() { play.on = false; dead.length = 0; for (const m of T.marks) { const own = m.act?.me && !m.act.great; if (m.act && !own) { T.back(m); m.act = null; } } if (S.boss) S.boss.act = null; T.list(-1); }
  function gone() { for (const m of T.marks) if (m.act) { m.act = null; if (m.fly) m.fly.back = u.uT.value; } root.remove(g, S.trail); g.traverse(o => { if (!o.geometry?.userData.kept) o.geometry?.dispose(); o.material?.dispose?.(); }); S.trail.geometry.dispose(); S.trail.material.dispose(); g = null; for (const p of L.all) p.m.visible = false; S = null; }
  const play = {
    on: false, hush: 1, get age() { return S?.now ?? 0; }, get whole() { return S?.whole ?? 0; }, get names() { return S?.names ?? null; }, get script() { return S; }, get dark() { return !!S?.blows.some(b => b.hit && !b.flies && b.boss == null); },      // (dark: something on the ground has been hit: what hangs on it goes out too)
    get times() { return times; },
    // (called again every frame until it says yes or no: null: not yet)
    start(T_) {
      if (play.on) return false; if (S) gone(); job ??= script(T_); const r = job.next(); if (!r.done) return null; job = null; const s = r.value; if (!s) return false; S = s; T = s.T; times++; L ??= lights(u); for (const p of L.all) { root.add(p.m); p.m.visible = true; } L.clear();
      g = flightOf({ shape: 'me', n: 1, h: 0 }, COLOUR.me, u, T.UNIT * 1.3, T.kindMe); g.rotation.order = 'YZX'; root.add(g); S.trail = trailOf(S.F.P, u); root.add(S.trail); S.now = 0; S.i = 0; S.names = new Set(); S.loud = times === 1 ? 1 : 0.28; S.pts = []; for (const b of S.blows) if (b.flies) b.m.act = { f: b.f0, k: b.k0, fell: 0 };
      for (const m of T.marks) if (m.c.side === 'me' && m.fly) m.act = { f: null, k: 1, me: true }; if (S.boss && S.G.m.fly) S.G.m.act = { f: null, k: 1, fell: 0, me: true, great: true };
      play.on = true; return true;
    },
    // (all of it goes back to what it was: at once when he presses something, or as it has been told)
    stop() { job = null; if (play.on) back(); if (S) gone(); },
    fresh() { play.stop(); times = 0; },
    drop() { play.stop(); times = 0; if (L) for (const p of L.all) { root.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); } L = null; },
    // the points the eye is to hold: where he is and goes, and what he makes for
    points() { const { F, blows, boss, G } = S, out = S.pts; out.length = 0; const at = s => F.P[index(clamp(S.now + s, 0, S.whole))]; out.push(at(0), at(0.7), at(1.5)); if (boss && S.now < blows.at(-1).t + 1.4) { const s = boss.unit * 0.5, c = G.G.at; for (const [x, z] of [[s, 0], [-s, 0], [0, s], [0, -s]]) out.push(new V(c.x + x, c.y, c.z + z)); out.push(new V(c.x, c.y + boss.high, c.z)); return out; } for (const b of blows) if (S.now > b.t - 1.7 && S.now < b.t + 0.9) out.push(b.at); return out; },
    step(dt) {
      if (!S) return; S.now += dt; const { F, t, n, blows, stops, boss, whole } = S, now = S.now, i = index(now), a = Math.max(0, i - 1), f = clamp((now - t[a]) / Math.max(1e-5, t[i] - t[a]), 0, 1), p = g.position.lerpVectors(F.P[a], F.P[i], f), mix = (A, k = 1) => { let d = A[i] - A[a]; if (k > 1) d = Math.atan2(Math.sin(d), Math.cos(d)); return A[a] + d * f; };
      const seen = ease(now / 0.35) * (1 - ease((now - whole + 0.45) / 0.45)); g.rotation.set(mix(F.B), -mix(F.H, 2), mix(F.U)); g.scale.setScalar(clamp(0.55 + T.eye.d * 0.45, 0.9, 2) * 1.2); g.userData.show(seen); S.trail.material.uniforms.uRun.value = (a + f) / (n - 1); S.trail.material.uniforms.uOn.value = Math.min(1, now * 4) * (1 - ease((now - whole) / 0.9));
      if (!play.on) { if (now > S.end) gone(); return; } if (now >= S.leave) { const B = boss; back(); if (B) B.again(); T.done?.(); return; }
      S.names.clear(); let obj = -1;
      for (const b of blows) {
        const near = b.boss != null ? 1.0 : 1.5; if (now > b.shot - near && now < b.t + 0.45 && b.m) S.names.add(b.m); if (now > b.shot - near && (obj < 0 || now > b.shot - 0.5)) obj = b.o ?? b.i;
        if (b.flies) { const A = b.m.act; if (now < b.t) { A.f = b.f0 + (b.f1 - b.f0) * now / b.t; A.k = Math.min(1, A.k + dt * 2.2); } else { A.fell = (now - b.t) / 1.25; A.f = b.f1; } }
        // (the shots go off half a second before, from where he is then to where it will be)
        if (!b.shots && now >= b.shot) { b.shots = targets(b); b.shots.forEach((q, k) => L.shot(p.clone().add(new V((k % 2 - 0.5) * 0.012, -0.004, 0)), q, Math.max(0.2, b.t - now + k * 0.07))); }
        if (now >= b.t && !b.hit) strike(b, p);
        if (b.last && b.hit && !b.ash && now > b.t + 0.55) { b.ash = true; L.ash(b.at, boss.unit * 0.42, 150); }
        if (b.hit && b.m) { if (b.sites) b.m.act = { f: null, k: 1, fell: Math.max(0, (now - b.t - 0.12) / 1.1) }; if (b.spot && !b.c.ring) b.m.hush = Math.max(0, 1 - (now - b.t) * 1.6); }
      }
      if (now < t[F.wayIn - 1] && obj < 0 && S.begin != null) obj = S.begin;
      if (obj < 0) for (let k = 0; k < stops.length; k++) if (stops[k].i != null && now > t[Math.max(0, F.at[k] - 60)] - 0.2) obj = stops[k].i; for (let k = 0; k < stops.length; k++) if (stops[k].goes && Math.abs(now - t[F.at[k]]) < 0.9) S.names.add(stops[k].goes); if (stops.some((s, k) => s.home && now > t[F.at[k - 1] ?? 0] + 0.5) && !blows.some(b => now < b.t + 0.4)) obj = T.home; if (obj !== S.obj) T.list(S.obj = obj);
      // (what looks out of a dome goes blind with what stands under it)
      for (const m of dead) m.hush = Math.max(0, (m.hush ?? 1) - dt * 1.8);
      if (boss) { const A = boss.act ??= { now: -1, gone: [], broke: 0, show: 1 }, b = blows.find(b => b.boss != null && now < b.t + 0.32); A.now = b && b.i >= 0 && now > b.shot - 0.85 ? b.i : -1; const l = blows.at(-1); A.broke = l.hit ? (now - l.t) / 1.9 : 0; if (S.G.m.act) S.G.m.act.fell = l.hit ? (now - l.t) / 1.2 : 0; }
      for (const m of T.marks) { if (m.act?.me && !m.act.great) m.act.k = Math.max(0, m.act.k - dt * 4); if (m.c.side === 'me' && m.way) m.hush = Math.max(0.16, (m.hush ?? 1) - dt * 1.4); else if (m.gate) m.hush = Math.max(0, (m.hush ?? 1) - dt * 3); }
    },
  };
  function index(s) { const { t, n } = S; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (t[m] < s) a = m + 1; else b = m; } return Math.max(1, a); }
  // (each of a flight's aircraft, each gun, each of a group's weak places)
  function targets(b) {
    if (b.P) { S.T.root.updateMatrixWorld(true); return b.P.map(o => o.getWorldPosition(new V())); } if (b.last) return [0, 1, 2].map(k => b.at.clone().add(new V((k - 1) * S.boss.unit * 0.12, 0, 0))); if (b.sites) return b.sites.slice(0, 6).map(p => p.clone().setY(p.y + 0.012));
    if (b.flies) { const E = b.m.fly.g.userData.ends, g = b.m.fly.g, many = Math.min(E.length, b.c.units.swarm ? 8 : 5); return Array.from({ length: many }, (_, i) => E[Math.floor(i * E.length / many)].clone().multiplyScalar(g.scale.x).applyAxisAngle(UP, g.rotation.y).add(b.at)); } return [b.at.clone()];
  }
  const UP = new V(0, 1, 0);
  function strike(b) {
    b.hit = true; const P = b.P ? targets(b) : b.shots ?? targets(b), big = b.last ? S.boss.unit * 0.52 : b.P ? clamp(S.boss.unit * 0.16, 0.06, 0.13) : b.flies ? 0.075 : b.sites ? 0.07 : 0.15; if (b.last) { L.burst(b.at, big, 130); for (const p of P) L.burst(p, big * 0.4, 24); } else P.forEach(p => L.burst(p, big, Math.max(10, Math.round((b.P ? 110 : 84) / P.length))));
    if (b.i >= 0 && b.P && S.boss.act) S.boss.act.gone.push(b.i); S.T.chime('tableHit', (b.last ? 0.9 : 0.5) * S.loud); u.uCall.value.set(2.4, 1.1, 0.34, b.last ? 1.4 : 0.6);
    if (b.c?.wave) for (const m of S.T.marks) if ((m.c.dome?.on ?? m.c.ring?.on) === b.c.wave && m !== b.m) dead.push(m);      // (what went with a flight goes out with it)
    if (b.sites || b.spot) for (const m of S.T.marks) { const d = m.c.dome; if (!d || m.c.side === 'me') continue; const q = S.T.on(d.at[0], d.at[1], 0); if (Math.hypot(q.x - b.at.x, q.z - b.at.z) < d.r * S.T.K() * 0.45 || (b.sites ?? []).some(p => Math.hypot(q.x - p.x, q.z - p.z) < 0.03)) dead.push(m); }
  }
  return play;
}
