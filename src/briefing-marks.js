// What comes up on the hologram table (src/briefing-table.js) as it is spoken of: aircraft and ships folded out of light, the ways they come, how far a radar sees,
// what stands on the ground, a strike. Shapes and shaders only: where and when is the table's affair.
import * as THREE from 'three';
import { game } from './game.js';
import { OUTLINES } from './hangar-outlines.js';
import { GLOW, mat } from './briefing-ground.js';
import { FIGURES } from './briefing-figure-files.js';
import { want, figure as figure_, looks, bodyOf, edgesOf, many, BENDS, lampFigure, edgesAt } from './briefing-figures.js';

// Shapes from above, nose along +x, one unit long; half of each, the other half is its mirror.
export const HALF = {
  heli: [[0.3, 0], [0.22, 0.09], [0.02, 0.11], [-0.04, 0.34], [-0.1, 0.34], [-0.13, 0.07], [-0.46, 0.02], [-0.5, 0.11], [-0.57, 0.11], [-0.57, 0]],
  fighter: [[0.5, 0], [0.2, 0.05], [0.08, 0.09], [-0.2, 0.37], [-0.31, 0.37], [-0.25, 0.1], [-0.38, 0.2], [-0.47, 0.2], [-0.42, 0.04]],
  ace: [[0.54, 0], [0.24, 0.04], [0.17, 0.15], [0.1, 0.15], [0.07, 0.07], [-0.05, 0.12], [-0.34, 0.42], [-0.44, 0.42], [-0.34, 0.13], [-0.46, 0.08]],
  drone: [[0.46, 0], [-0.3, 0.42], [-0.4, 0.38], [-0.18, 0]],
  bomber: [[0.5, 0], [0.45, 0.04], [0.17, 0.06], [-0.05, 0.64], [-0.15, 0.64], [-0.07, 0.06], [-0.36, 0.045], [-0.46, 0.22], [-0.54, 0.22], [-0.48, 0]],
  transport: [[0.5, 0], [0.46, 0.05], [0.14, 0.07], [0.08, 0.58], [-0.05, 0.58], [-0.07, 0.07], [-0.36, 0.05], [-0.4, 0.23], [-0.5, 0.23], [-0.48, 0]],
  gunship: [[0.48, 0], [0.4, 0.09], [0.1, 0.11], [0.07, 0.42], [-0.08, 0.42], [-0.1, 0.1], [-0.46, 0.04], [-0.5, 0.15], [-0.56, 0.15], [-0.54, 0]],
  fort: [[0.34, 0], [0.26, 0.1], [0.06, 0.2], [-0.12, 0.56], [-0.27, 0.56], [-0.2, 0.2], [-0.33, 0.13], [-0.38, 0]],
  warship: [[0.5, 0], [0.32, 0.05], [0.1, 0.07], [-0.44, 0.065], [-0.5, 0.05], [-0.5, 0]], cargo: [[0.5, 0], [0.42, 0.07], [0.3, 0.09], [-0.46, 0.09], [-0.5, 0.06], [-0.5, 0]],
  cruiser: [[0.5, 0], [0.34, 0.045], [0.12, 0.075], [-0.1, 0.085], [-0.42, 0.075], [-0.5, 0.05], [-0.5, 0]], sub: [[0.5, 0], [0.42, 0.045], [0.25, 0.06], [-0.2, 0.055], [-0.4, 0.03], [-0.43, 0.1], [-0.48, 0.1], [-0.5, 0]],
  skimmer: [[0.38, 0], [0.33, 0.035], [0.16, 0.04], [0.16, 0.15], [0.5, 0.18], [0.46, 0.21], [0.1, 0.225], [-0.03, 0.5], [-0.16, 0.5], [-0.17, 0.22], [-0.4, 0.21], [-0.42, 0.36], [-0.5, 0.36], [-0.48, 0.17], [-0.23, 0.15], [-0.24, 0]],
  winged: [[0.5, 0], [0.4, 0.05], [0.05, 0.06], [-0.05, 0.32], [-0.14, 0.32], [-0.12, 0.06], [-0.4, 0.05], [-0.46, 0.16], [-0.52, 0.16], [-0.5, 0]],
};
const SIZE = { bomber: 1.35, heavy: 1.35, transport: 1.35, gunship: 1.05, skimmer: 1.4, fort: 2.5, cruiser: 2.1, warship: 1.5, cargo: 1.5, sub: 1.9, drone: 0.78, winged: 0.7, ace: 1.1 };      // (against a fighter's)
function around(h) { const up = h.filter(p => p[1] > 0), a = [...h]; for (let i = up.length - 1; i >= 0; i--) a.push([up[i][0], -up[i][1]]); return a; }
const mine = () => jet(game.progress?.selected?.jet);
function jet(id) {                             // one of the hangar's aircraft, from its outlines (50 by 38, nose to the right)
  const d = OUTLINES[id]; if (!d) return around(HALF.fighter);
  const n = d.match(/-?\d*\.?\d+/g).map(Number), out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([(n[i] - 25) / 48, (n[i + 1] - 19) / 48]);
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.02);
}

const figure = n => (n === 'lanterns' ? lampFigure() : figure_(n));
// ---- which real model a cue is shown as (src/briefing-figures.js): the pages of cues say `cargo` of everything that carries. By its name, then by its shape.
const NAMED = [[/Morrow/, 'morrow'], [/lanterns/, 'lanterns'], [/Drover/, 'transport'], [/last train/i, 'coaches'], [/train|Two at once/i, 'train'], [/truck|lorr|column|Without lamps|From behind the ridges/i, 'lorry'], [/^Gliders/, 'glider'], [/^Tugs/, 'tugs'], [/ropeway/i, 'bucket'], [/^A launch/, 'gunboat'], [/Boats full/, 'longboat'], [/^The boats/, 'fisher'], [/No flag|No lamps|barge/i, 'barge'], [/Gun boats/, 'gunboat'], [/Tamarisk/, 'tamarisk'], [/Icebreaker/, 'cargo']];
const SHAPE = { bomber: 'heavy', warship: 'escort', escort: 'gunboat', cruiser: 'ironwake', sub: 'hollowtide' };
export function kindOf(c, id) {
  const q = c.units; if (!q) return null; if (q.shape === 'me') return `jet-${game.progress?.selected?.jet ?? 'sf26'}`; if (q.jet) return `jet-${q.jet}`; const n = q.name || c.is || '', flies = /^(fighter|ace|drone|heavy|heli)$/.test(q.shape); for (const [r, k] of NAMED) if (r.test(n) && (!flies || k === 'tamarisk')) return k;      // (what flies for the train is no train)
  if (id === 'nine-bells' && q.shape === 'bomber') return q.h > 700 ? 'tugs' : 'glider';
 
  if (id === 'stiltmarket' && q.shape === 'cargo') return 'longboat'; if (q.shape === 'fort') return id === 'nightwharf' ? 'nightwharf' : id === 'the-bellows' ? 'bellows' : id === 'the-crown' ? 'crown' : id === 'the-countinghouse' ? 'count' : 'stairkeeper'; if (q.shape === 'warship' && id === 'old-patience') return 'patience'; if (q.shape === 'warship' && id === 'the-ferryman') return 'ferryman'; const k = SHAPE[q.shape] ?? q.shape; return k in FIGURES ? k : null;
}
// The one it is all about hangs over its place, large: the great foes, a rival's own aircraft, and else what is named first of theirs (smaller, and only while it is spoken of).
const GREAT = new Set(['nightwharf', 'stairkeeper', 'bellows', 'crown', 'count', 'patience', 'ferryman', 'ironwake', 'hollowtide', 'longnight']);
// (a place can be what it is all about: by the name of its cue)
const PLACES = { 'hard-frost': ['Farwatch', 'farwatch', 0.5], evensong: ['What has he kept?', 'longnight', 0.7, 1] };      // (1: nobody has seen it yet: it stands there in static, without its weak places)
// where a cue has it: { at, to, h }
export const spotOf_ = c => { if (c.units) return c.units; const at = c.sites ? [0, 1].map(k => c.sites.reduce((s, q) => s + q[k + 1], 0) / c.sites.length) : c.ring?.at ?? c.at; return { at, to: at, h: 0 }; };
export function greatOf(plan, id) {
  if (plan.great !== undefined) return plan.great; if (PLACES[id]) { const [n, name, size, veil = 0] = PLACES[id], c = plan.lines.flat().find(c => (c.name ?? c.ring?.name) === n); if (c) return plan.great = { name, size, veil, cues: [c], stays: true }; } const all = plan.lines.flat().filter(c => c.units); let c = all.find(c => GREAT.has(kindOf(c, id)) || c.units.shape === 'jet'); if (c) { const k = kindOf(c, id); return plan.great = { name: c.units.jet ? `rival-${c.units.jet}` : k, size: c.units.jet ? 0.44 : k === 'ironwake' || k === 'hollowtide' ? 0.56 : k === 'stairkeeper' ? 0.84 : k === 'nightwharf' ? 0.80 : k === 'bellows' ? 0.58 : 0.66, cues: all.filter(o => kindOf(o, id) === k), stays: true }; }
  const rolls = c => /^(train|coaches|lanterns|bucket)$/.test(kindOf(c, id) ?? '') || /^A launch/.test(c.units.name ?? '');      // (a train is large enough on its rails)
  c = all.find(c => c.side === 'foe' && c.units.name && !c.units.swarm && !rolls(c)) ?? all.find(c => c.side === 'foe' && c.units.name) ?? all.find(c => c.units.name && !/^Ember|Morrow/.test(c.units.name) && c.side !== 'me' && !rolls(c)); if (!c) { const L = plan.lines.flat().filter(c => c.name && c.sites?.[0][0] === 'radar'), o = L.find(c => c.side === 'goal') ?? L[0]; return plan.great = o ? { name: `site-${o.sites[0][0]}`, size: 0.2, cues: [o], stays: false } : null; } const k = { tugs: 'heavy', glider: 'glider' }[kindOf(c, id)] ?? kindOf(c, id), big = `big-${k}`; return plan.great = k && k !== 'morrow' ? { name: big in FIGURES ? big : k, size: 0.32, cues: [c], stays: false } : null;
}
// (as it lies on its own place a great one is a finger long: a thinner figure of it)
export const small = k => (k && `mini-${k}` in FIGURES ? `mini-${k}` : k);
export const figuresOf = (plan, id) => { const all = plan.lines.flat(), l = new Set(all.flatMap(c => { const k = kindOf(c, id); return k === 'tugs' ? ['heavy', 'glider'] : [small(k)]; }).filter(Boolean)), g = greatOf(plan, id); for (const c of all) { if (c.units?.lead) l.add(SHAPE[c.units.lead] ?? c.units.lead); if (c.units?.with) l.add('fighter'); } for (const c of all) for (const s of c.sites ?? []) l.add(`site-${s[0]}`); if (g) l.add(g.name); return [...l].filter(k => k in FIGURES); };
// (of these the words speak: each weak place is called out as its name falls)
const SAID = { Guns: /\bguns?\b(?! that)|turret/i, Turrets: /\bguns?\b|turret/i, Launchers: /launcher|missile/i, Radar: /radar|echo/i, 'Her radar': /radar/i, Engines: /engine/i, Cranes: /crane/i, Plates: /plate|armou?r/i, 'The furnace': /furnace|cooked/i, 'The great gun': /gun that|one gun|great gun|big gun|it can reach/i, 'Missile doors': /missiles have/i, 'Signal arms': /signal/i, Lungs: /breathe/i, Needles: /needle/i, Lenses: /blind/i, 'The counting room': /look inside/i, 'Its throat': /throat|on us/i };

const V = THREE.Vector3;
export const COLOUR = { foe: [2.3, 0.30, 0.17], friend: [0.62, 1.30, 2.35], me: [0.5, 1.75, 2.9], goal: [2.5, 1.22, 0.32], '': [0.8, 1.45, 1.65] };
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, tint = c => new V(...c);

// A line drawn so many points wide on the screen, dashed or whole, that grows along its length; several at once are one drawing.
const RIB_V = 'attribute vec3 pa,pb;attribute vec2 e;uniform vec2 uRes;uniform float uW,uPx;varying float vA;varying float vS;void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(pa,1.),b=projectionMatrix*modelViewMatrix*vec4(position,1.),c=projectionMatrix*modelViewMatrix*vec4(pb,1.);vec2 d=(c.xy/c.w-a.xy/a.w)*uRes;d/=max(length(d),1e-4);vA=e.y;vS=e.x;b.xy+=vec2(-d.y,d.x)*e.x*max(uW,uPx)/uRes*b.w;gl_Position=b;}';
// (behind what flies along it the way is one bright unbroken line, a wake that goes over into the dashes; what is still to be flown is fainter)
const RIB_F = 'precision highp float;varying float vA;varying float vS;uniform vec3 uCol;uniform float uShow,uDash,uT,uLen,uOn,uRun;void main(){if(vA>uShow*uLen)discard;float f=fract(vA/max(uDash,1e-4)-uT*.55),d=uDash>0.?smoothstep(0.,.08,f)*smoothstep(.62,.54,f):1.;float head=uShow<1.?exp(-(uShow*uLen-vA)*30.):0.,back=uRun*uLen-vA,run=uRun>=0.?exp(-max(back,0.)*7.)*step(0.,back):0.,to=uRun>=0.&&back<0.?.62:1.;float a=(1.-smoothstep(.4,1.,abs(vS)))*(mix(d,1.,min(1.,run*1.25))*(.6+1.1*run*run+.2*run)*to+head)*uOn;gl_FragColor=vec4(uCol*a*(1.+1.6*head+.9*run),a*.45);}';
export function ribbons(lists, col, u, { w = 2.2, dash = 0, closed = false, frag = RIB_F } = {}) {
  let n = 0; for (const p of lists) n += p.length + (closed ? 1 : 0); const P = new Float32Array(n * 6), A = new Float32Array(n * 6), B = new Float32Array(n * 6), E = new Float32Array(n * 4), I = []; let v = 0, most = 0;
  for (const pts of lists) { const p = closed ? [...pts, pts[0]] : pts, m = p.length; let len = 0;
    for (let i = 0; i < m; i++) { if (i) len += p[i].distanceTo(p[i - 1]); const a = i ? p[i - 1] : closed ? p[m - 2] : p[0], b = i < m - 1 ? p[i + 1] : closed ? p[1] : p[m - 1];
      for (let s = 0; s < 2; s++, v++) { p[i].toArray(P, v * 3); a.toArray(A, v * 3); b.toArray(B, v * 3); E[v * 2] = s ? 1 : -1; E[v * 2 + 1] = len; } if (i) I.push(v - 4, v - 3, v - 2, v - 2, v - 3, v - 1); }
    most = Math.max(most, len); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('pa', new THREE.BufferAttribute(A, 3)); g.setAttribute('pb', new THREE.BufferAttribute(B, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: RIB_V, fragmentShader: frag, side: THREE.DoubleSide, uniforms: { uRes: u.uRes, uPx: u.uPx, uW: { value: w }, uCol: { value: tint(col) }, uShow: { value: 1 }, uDash: { value: dash }, uT: u.uT, uLen: { value: most || 1 }, uOn: { value: 1 }, uRun: { value: -1 } }, ...GLOW }));
  m.frustumCulled = false; m.renderOrder = 10; return m;
}
// His own way in: a broad band with arrows running along it the way he goes, bright behind him; under it a curtain down to the ground, so that one sees how high he is, and its trace on the ground; a post where he begins, a head where he gets to.
const WAY_F = 'precision highp float;varying float vA;varying float vS;uniform vec3 uCol;uniform float uShow,uDash,uT,uLen,uOn,uRun;void main(){if(vA>uShow*uLen)discard;float s=abs(vS),w=fwidth(vS),f=fract(vA/uDash-uT*.8+s*.5),c=smoothstep(0.,.10,f)*smoothstep(.60,.46,f)*(1.-smoothstep(.55,.66,s)),rim=smoothstep(.70-w,.74,s)*(1.-smoothstep(.90-w,.98,s)),back=uRun*uLen-vA,by=uRun>=0.?smoothstep(-.004,.004,back):0.,head=uShow<1.?exp(-(uShow*uLen-vA)*26.):0.,near=by*exp(-max(back,0.)*6.);float l=rim*(.72+.5*near)+mix(c*.95,.30+1.2*near,by)*(1.-smoothstep(.55,.70,s))+head*(1.-s);float in_=1.-smoothstep(.90,1.,s);gl_FragColor=vec4(uCol*l*uOn,(.42*in_+.3*l)*uOn);}';
const FALL = 'uniform vec3 uCol;uniform float uOn,uShow;void main(){if(vU.x>uShow)discard;float y=vU.y,w=fwidth(y),h=vN.x,foot=1.-smoothstep(w*1.2,w*2.4,y);float post=line(vN.y,.5)*.5;gl_FragColor=vec4(uCol*(.030+.17*y*y*y+post*(.06+.14*y)+foot*.42)*uOn*h,(.10*y+foot*.2)*uOn*h);}';
export function wayOf(pts, all, floor, u, col = COLOUR.me) {
  const g = new THREE.Group(), band = ribbons([pts], col, u, { w: 3.3, dash: 0.034, frag: WAY_F }), P = [], N = [], U = [], I = []; let len = 0, most = 0;
  pts.forEach((p, i) => { if (i) len += p.distanceTo(pts[i - 1]); const y = floor(p.x, p.z) + 0.002, high = p.y - y; most = Math.max(most, high); for (const k of [0, 1]) { P.push(p.x, k ? p.y : Math.min(y, p.y), p.z); N.push(high > 0.004 ? 1 : 0, len / 0.034, 0); U.push(len / all, k); } if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
  const f = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) f.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f.setIndex(I); const fall = new THREE.Mesh(f, flat(FALL, col, u, { uShow: { value: 1 } })); fall.frustumCulled = false; fall.renderOrder = 6; fall.visible = most > 0.006; band.renderOrder = 11;
  const a = pts[0], ring = ringOf(0.034, col, u, -1, 0.05); ring.position.set(a.x, floor(a.x, a.z) + 0.004, a.z);
  const e = pts.at(-1), b = pts.at(-2) ?? a, d = new V().subVectors(e, b).setY(0).normalize(), r = 0.030, tip = new THREE.BufferGeometry(), q = (f, s) => [e.x + d.x * f * r - d.z * s * r, e.y + 0.001, e.z + d.z * f * r + d.x * s * r]; tip.setAttribute('position', new THREE.Float32BufferAttribute([...q(1.1, 0), ...q(-0.7, 0.85), ...q(-0.25, 0), ...q(-0.7, -0.85)], 3)); tip.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); tip.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(8), 2)); tip.setIndex([0, 1, 2, 0, 2, 3]);
  const head = new THREE.Mesh(tip, flat('uniform vec3 uCol;uniform float uOn;void main(){gl_FragColor=vec4(uCol*uOn*.9,.8*uOn);}', col, u)); head.renderOrder = 11; g.add(fall, ring, band, head);
  g.userData = { run: band.material.uniforms.uRun, set(k, show) { band.material.uniforms.uShow.value = fall.material.uniforms.uShow.value = show; band.material.uniforms.uOn.value = fall.material.uniforms.uOn.value = k; ring.material.uniforms.uOn.value = k * 0.8; head.material.uniforms.uOn.value = k * ease((show - 0.93) / 0.07); } }; return g;
}
const flat = (frag, col, u, more = {}, o = {}) => mat(frag, { uT: u.uT, uCol: { value: tint(col) }, uOn: { value: 0 }, ...more }, { ...GLOW, side: THREE.DoubleSide, ...o });
// a body of folded light: each facet by the way it faces, its edge toward the eye brighter
const HULL = 'uniform vec3 uCol;uniform float uOn;void main(){vec3 n=cross(dFdx(vW)*99.,dFdy(vW)*99.);n/=max(length(n),1e-9);if(dot(n,cameraPosition-vW)<0.)n=-n;float l=clamp(dot(n,normalize(vec3(-.55,.62,-.5))),0.,1.);float scan=.86+.14*sin(vW.y*900.-uT*5.);gl_FragColor=vec4(uCol*(.055+.50*l*l)*scan*uOn,.84*uOn);}';
const DOME = 'uniform vec3 uCol;uniform float uOn,uBeam,uDim;void main(){if(vU.y<1.-uOn)discard;vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float f=max(1.-abs(dot(n,v)),0.);f*=f*sqrt(f);float g=max(line(vU.x*24.,.0),line(vU.y*6.,.0)),b=0.;if(uBeam>0.){float a=fract(vU.x+uT*.16),q=a*a,w=q*q;b=uBeam*(w*w*w*q*.34+smoothstep(.988,1.,a)*.5);}float foot=smoothstep(.10,0.,1.-vU.y);gl_FragColor=vec4(uCol*(f*.082+g*.034+.003+b*(.35+.65*vU.y)*.8+foot*.03)*uOn*uDim,(f*.05+.008+b*.08)*uOn*uDim);}';
const RING = 'uniform vec3 uCol;uniform float uOn,uPulse,uFill;void main(){float r=length(vU-.5)*2.;if(r>1.)discard;float w=fwidth(r);float a=1.-smoothstep(w*.7,w*1.9,abs(r-.95));float p=uPulse<0.?fract(uT*.32):min(uPulse,1.);float b=(1.-smoothstep(w*.6,w*2.2,abs(r-p*.95)))*(1.-p)*.45;float c=0.,t=0.,h=0.,z=fwidth(vW.x+vW.z);if(r>.8){float an=atan(vU.y-.5,vU.x-.5)*.15915494,q=abs(fract(an*72.-.5)-.5),e=w*13.;c=(1.-smoothstep(w*1.2,w*2.4,abs(r-.89)))*step(.72,fract(an*4.+uT*.035));t=step(.91,r)*step(r,.94)*.7*(1.-smoothstep(.3*e,1.3*e,q))*(1.-smoothstep(.25,.6,e));}if(uFill>.07&&r<.95){float q=abs(fract((vW.x+vW.z)*46.-.5)-.5),e=z*46.;h=(1.-smoothstep(.4*e,1.4*e,q))*(1.-smoothstep(.25,.6,e))*(.10+.30*r*r);}float k=a+b+c+t+uFill*smoothstep(.3,.95,r)+h;gl_FragColor=vec4(uCol*k*.78*uOn,.3*k*uOn);}';
const SITE = 'uniform vec3 uCol;uniform float uOn,uHurt;void main(){vec3 n=normalize(vN);float l=clamp(n.x*-.45+n.y*.62+n.z*-.4+.15,0.,1.),live=1.-uHurt*.82;gl_FragColor=vec4(uCol*(.16+.8*l)*(.88+.12*sin(uT*4.))*live*uOn,.92*uOn);}';
const BURST = 'uniform vec3 uCol;uniform float uOn,uAge;void main(){vec2 p=(vU-.5)*2.;float r=length(p);if(r>1.)discard;float a=uAge,e=1.-pow(1.-min(a,1.),3.),w=.05+.10*a;float g=(r-e*.86)/w,ring=exp(-g*g)*(1.-a);float an=atan(p.y,p.x);float ray=pow(max(.5+.5*sin(an*9.+sin(an*4.)*2.),0.),10.)*smoothstep(e,e*.35,r)*(1.-a);float core=exp(-r*r*(18.+90.*a))*max(0.,1.-a*1.6)*2.4;vec3 c=mix(uCol,vec3(2.6,2.2,1.6),core/(1.+core));gl_FragColor=vec4(c*(ring*.9+ray*.7+core)*uOn,(ring+core)*.4*uOn);}';

// A storm: five sheets of turning cloud one over another, lit from above and, now and then, from within.
const STORM = 'uniform sampler2D uGrit;uniform vec3 uCol;uniform float uOn,uFlash;void main(){vec2 q=(vU-.5)*2.;float r=length(q);if(r>1.)discard;float k=vN.x,a=uT*.085+r*2.9+k*.35,c=cos(a),s=sin(a);vec2 p=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*2.7+k*1.9;vec2 g=p+vec2(uT*.02,0.);float w=clamp(.47+(texture2D(uGrit,g*.055).a-.5)*.72+(texture2D(uGrit,g*.19+.3).a-.5)*.62,0.,1.),d=smoothstep(.27+.20*r*r+.07*k,.60,w+.10*(1.-r))*smoothstep(1.,.55,r)*smoothstep(.03,.13,r);float up=smoothstep(.36,.74,w);vec3 col=mix(vec3(.010,.036,.048),vec3(.13,.31,.37),up*(.25+.75*k*k));float n=ns(vec2(floor(uT*2.3),k*3.)),f=uFlash*exp(-dot(q-vec2(n-.5,.5-n*.8)*.8,q-vec2(n-.5,.5-n*.8)*.8)*7.);col+=vec3(.75,1.05,1.25)*f*(1.-.4*k);float al=d*.55*uOn;gl_FragColor=vec4(col*d*uOn*.9,al);}';
export function stormOf(r, u) {
  const P = [], N = [], U = [], I = [], L = 5; for (let i = 0; i < L; i++) { const w = r * (0.86 + 0.14 * Math.sin(i * 1.9 + 1)), y = i * 0.017; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(x * w, y, z * w); N.push(i / (L - 1), 0, 0); U.push(x * 0.5 + 0.5, z * 0.5 + 0.5); } I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, flat(STORM, [1, 1, 1], u, { uFlash: u.uFlash, uGrit: u.uGrit })); m.renderOrder = 8; return m;
}

// Searchlights: all of a harbour's lamps in one drawing, each a cone of light that sweeps to and fro over the water, and the pool it makes there. l: [{ x, y, z (on the table), to: which way it looks (radians round), r: how far, dies }]
const LAMP_V = 'attribute vec4 lamp;attribute vec4 how;uniform float uT;varying vec2 vU;varying float vG;varying float vF;void main(){float a=how.x+sin(uT*how.y+how.x*3.)*.62,s=sin(a),c=cos(a);vec3 p=vec3(position.x*c+position.z*s,position.y,-position.x*s+position.z*c);vU=uv;vG=how.z;vF=how.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(lamp.xyz+p,1.);}';
const LAMP_F = 'precision highp float;varying vec2 vU;varying float vG;varying float vF;uniform vec3 uCol;uniform float uOn,uDark;void main(){float on=uOn*(1.-vG*uDark);float k;if(vF<.5){float e=1.-abs(vU.y*2.-1.);k=.34*pow(max(1.-vU.x,0.),1.4)*smoothstep(0.,.5,e)+.035*smoothstep(0.,.3,e);}else if(vF<1.5){float r=length(vU-.5)*2.;k=pow(max(1.-r,0.),1.3)*.95+(1.-smoothstep(.0,.05,abs(r-.86)))*.10*(1.-r*.5);}else{float r=length(vU-.5)*2.;k=exp(-r*r*9.)*2.6;}gl_FragColor=vec4(uCol*k*on,k*on*.12);}';
export function lampsOf(l, col, u) {
  const P = [], U = [], L = [], H = [], I = [], put = (q, x, y, z, a, b, kind, i) => { P.push(x, y, z); U.push(a, b); L.push(q.x, q.y, q.z, 0); H.push(q.to, 0.42 + (i * 0.37 % 1) * 0.22, q.dies ? 1 : 0, kind); return P.length / 3 - 1; };
  l.forEach((q, i) => { const w = q.r * 0.15, y0 = 0.0035 - q.y;      // (from the lamp to a pool on the water; +x is where it looks)
    for (const [a, b] of [[-w, w]]) { const v = [put(q, 0, 0, 0, 0, 0, 0, i), put(q, 0, 0, 0, 0, 1, 0, i), put(q, q.r, y0, a, 1, 0, 0, i), put(q, q.r, y0, b, 1, 1, 0, i)]; I.push(v[0], v[2], v[1], v[1], v[2], v[3]); }
    { const v = [put(q, 0, 0, 0, 0, 0, 0, i), put(q, 0, 0, 0, 0, 1, 0, i), put(q, q.r * 1.05, y0, 0, 1, 0, 0, i), put(q, q.r * 0.96, y0 + w * 0.9, 0, 1, 1, 0, i)]; I.push(v[0], v[2], v[1], v[1], v[2], v[3]); }
    const disc = (x, y, rx, rz, kind) => { const v = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => put(q, x + a * rx, y, b * rz, a * 0.5 + 0.5, b * 0.5 + 0.5, kind, i)); I.push(v[0], v[2], v[1], v[1], v[2], v[3]); }; disc(q.r, y0, w * 1.5, w * 1.1, 1); disc(0, 0.002, 0.016, 0.016, 2); });
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['uv', U, 2], ['lamp', L, 4], ['how', H, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: LAMP_V, fragmentShader: LAMP_F, uniforms: { uT: u.uT, uCol: { value: tint(col) }, uOn: { value: 0 }, uDark: { value: 0 } }, side: THREE.DoubleSide, ...GLOW })); m.frustumCulled = false; m.renderOrder = 8; return m;
}

// The programs above, each once, out of sight: compiled while the menu stands there and not as Sundial speaks.
export function warmers(u) {
  const g = new THREE.Group(), one = new THREE.PlaneGeometry(0.01, 0.01); g.visible = false; const c = COLOUR.foe;
  g.add(new THREE.Mesh(one, flat(HULL, c, u, {}, { depthWrite: true })), new THREE.Mesh(one, flat(DOME, c, u, { uBeam: { value: 0 }, uDim: { value: 1 } })), new THREE.Mesh(one, flat(RING, c, u, { uPulse: { value: -1 }, uFill: { value: 0 } })), new THREE.Mesh(one, flat(SITE, c, u, { uHurt: { value: 0 } }, { depthWrite: true })), new THREE.Mesh(one, flat(BURST, c, u, { uAge: { value: 0 } })), new THREE.Mesh(one, flat(STORM, c, u, { uFlash: u.uFlash, uGrit: u.uGrit })), ribbons([[new V(), new V(1, 0, 0)]], c, u), new THREE.Mesh(one, flat(CONE, c, u)), ...warmFigures(u), ...wayOf([new V(), new V(0.5, 0, 0), new V(1, 0, 0)], 1, () => 0, u).children, lampsOf([{ x: 0, y: 0, z: 0, to: 0, r: 0.01 }], c, u));
  return g;
}

const warmFigures = u => { const f = { v: 3, i: 3, e: 1, k: 1, P: new Int16Array(12), N: new Int8Array(12), T: new Uint16Array([0, 1, 2]), A: new Int16Array(4), B: new Int16Array(4) }, L = looks(COLOUR.foe, u), M = many([[f, 0, 0, 0, 1, 0, 0]]), K = looks(COLOUR.foe, u, { lies: true }); return [L, K].flatMap(L => [new THREE.Mesh(M.body, L.body), new THREE.Mesh(M.edges, L.edge)]); };

// Folded from its outline: a spine stands over the middle line, and every length of the edge runs up to it. [corners], for one of them at (x, y, z), so large.
function fold(out, edge, x, y, z, size, tall) {
  const top = q => { const t = Math.min(1, Math.max(0, (q + 0.5))); return [q * 0.86, tall * Math.sin(Math.PI * (0.12 + 0.8 * t))]; };
  const put = (a, h, b) => out.push(x + a * size, y + h * size, z + b * size);
  for (let i = 0; i < edge.length; i++) { const a = edge[i], b = edge[(i + 1) % edge.length], [ax, ah] = top(a[0]), [bx, bh] = top(b[0]); put(a[0], 0, a[1]); put(b[0], 0, b[1]); put(bx, bh, 0); put(a[0], 0, a[1]); put(bx, bh, 0); put(ax, ah, 0); }
}
// A ship: straight sides up to a deck, and on it what she is known by: houses, turrets, a mast ([from, to along her, half as wide, foot, top]).
const DECKS = {
  warship: [[-0.12, 0.10, 0.045, 0.045, 0.12], [-0.02, 0.05, 0.03, 0.12, 0.19], [0.0, 0.015, 0.008, 0.19, 0.30], [0.2, 0.27, 0.022, 0.045, 0.075], [-0.34, -0.2, 0.045, 0.045, 0.10]],
  cargo: [[-0.42, -0.28, 0.075, 0.06, 0.20], [-0.37, -0.33, 0.03, 0.20, 0.26], [-0.2, 0.0, 0.07, 0.06, 0.12], [0.04, 0.24, 0.07, 0.06, 0.10]],
  cruiser: [[-0.10, 0.12, 0.05, 0.04, 0.11], [0.0, 0.08, 0.035, 0.11, 0.2], [0.03, 0.045, 0.008, 0.2, 0.32], [0.18, 0.25, 0.028, 0.04, 0.075], [0.28, 0.34, 0.022, 0.04, 0.065], [-0.2, -0.13, 0.03, 0.04, 0.12], [-0.34, -0.26, 0.028, 0.04, 0.075]],
  sub: [[0.04, 0.2, 0.018, 0.03, 0.10]],
};
function hullOf(out, edge, x, y, z, size, kind) {
  const deck = kind === 'sub' ? 0.03 : kind === 'cargo' ? 0.06 : 0.045, put = (a, h, b) => out.push(x + a * size, y + h * size, z + b * size), quad = (a, b, c, d) => { put(...a); put(...b); put(...c); put(...a); put(...c); put(...d); };
  for (let i = 0; i < edge.length; i++) { const a = edge[i], b = edge[(i + 1) % edge.length]; quad([a[0] * 0.97, 0, a[1] * 0.8], [b[0] * 0.97, 0, b[1] * 0.8], [b[0], deck, b[1]], [a[0], deck, a[1]]); put(a[0], deck, a[1]); put(b[0], deck, b[1]); put(-0.02, deck, 0); }
  for (const [p, q, w, l, h] of DECKS[kind] ?? []) { const c = [[p, -w], [q, -w], [q, w], [p, w]]; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; quad([a[0], l, a[1]], [b[0], l, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]); } quad([p, h, -w], [q, h, -w], [q, h, w], [p, h, w]); }
}
const bare = tri => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(tri.length), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tri.length / 3 * 2), 2)); return g; };

// A flight or a convoy: all of it two drawings (its bodies, its edges), and a stem down to the sea. `way(k, out)` gives its place on its way, k 0 to 1.
const OWN = { lorry: 0.47, train: 1.7, coaches: 1.7, lanterns: 0.17, bucket: 0.13, glider: 0.62, morrow: 1.5, longboat: 0.72, fisher: 0.62, tamarisk: 0.9, patience: 0.7, ferryman: 0.7, nightwharf: 0.5, stairkeeper: 0.5, bellows: 0.42, ironwake: 0.8, hollowtide: 0.8 };      // (against what its plain outline was)
const WAKES = /^(mini-)?(cargo|escort|barge|fisher|gunboat|longboat|morrow|ironwake|hollowtide)$/, clamp1 = v => Math.min(1, Math.max(-1, v));
export function flightOf(q, col, u, unitOf, kind_ = null) {
  const g = new THREE.Group(), unit = unitOf * (SIZE[q.shape] ?? 1) * (OWN[kind_] ?? 1), me = q.shape === 'me', shape = me ? mine() : q.jet ? jet(q.jet) : around(HALF[q.shape] ?? HALF.fighter), ship = /ship|cargo|cruiser|sub|escort/.test(q.shape), tri = [], edges = [], set = [];
  const ends = g.userData.ends = [], add = (edge, size, x, z, y = 0, kind = q.shape, own = kind_) => { ends.push(new V(x * unit, y * unit, z * unit)); set.push([small(own), x * unit, y * unit, z * unit, size]); if (ship) hullOf(tri, edge, x * unit, y * unit, z * unit, size, kind); else fold(tri, edge, x * unit, y * unit, z * unit, size, 0.075); const up = ship ? (kind === 'cargo' ? 0.06 : 0.045) * size : 0; edges.push(edge.map(p => new V(x * unit + p[0] * size, y * unit + up, z * unit + p[1] * size))); };
  for (let i = 0; i < q.n; i++) { if (q.swarm) add(shape, unit, Math.cos(i * 2.4) * (0.35 + 0.24 * Math.sqrt(i)) * 3, Math.sin(i * 2.4) * (0.35 + 0.24 * Math.sqrt(i)) * 3, Math.sin(i * 5.1) * 0.8); else if (kind_ === 'lanterns') break; else if (kind_ === 'tugs') { add(shape, unit, i * -2.4, 0, 0, q.shape, 'heavy'); add(shape, unit * 0.62, i * -2.4 - 1.55, 0, -0.10, q.shape, 'glider'); } else if (ship) add(shape, unit, -i * (kind_ === 'bucket' ? 3.6 : 1.35), 0); else { const s = i - (q.n - 1) / 2; add(shape, unit, -Math.abs(s) * 0.85, s * 1.25); } }
  if (kind_ === 'lanterns') for (let i = 0; i < 44; i++) add(shape, unit * (0.7 + 0.5 * (i * 0.618 % 1)), -i * 0.40 - 0.2 * (i * 0.37 % 1), 0.34 * Math.sin(i * 2.4), 0);
  if (q.lead) add(around(HALF[q.lead]), unit, 1.5, 0, 0, q.lead, SHAPE[q.lead] ?? q.lead); for (let i = 0; i < (q.with ?? 0); i++) add(around(HALF.fighter), unit * 0.85, -1, i ? 1.1 : -1.1, 0, 'fighter', 'fighter');
  g.userData.unit = unit; let body, edge, L = null, last = 0, hue_ = null;
  // (the real ones, as soon as they are here; the folded outline till then)
  const dress = () => { const F = set.map(([n]) => n && figure(n)); if (!F.every(Boolean)) return false; const M = many(set.map(([, x, y, z, s], i) => [F[i], x, kind_ === 'bucket' ? -F[i].high * s : ship ? -(F[i].foot ?? 0) * s : y - F[i].high * s * 0.5, z, s]), set.length > 4 ? 120 : 1e9, { each: (!ship || /lorry|bucket/.test(kind_)) && !q.still && kind_ !== 'lanterns', wake: WAKES.test(kind_ ?? '') && !q.still ? [2.2, 0.10] : null }); if (body) { g.remove(body, edge); for (const m of [body, edge]) { m.geometry.dispose(); m.material.dispose(); } } L = looks(col, u, { w: 0.55, bright: me ? 0.9 : 0.6, solid: 0.95, high: 9, lies: g.userData.bends, lamp: kind_ === 'lanterns' ? 3.2 : 1 }); L.moving(M.moves); if (hue_) L.hue(hue_); if (kind_ === 'lanterns') L.hue([1.5, 1.2, 0.95]); body = new THREE.Mesh(M.body, L.body); edge = new THREE.Mesh(M.edges, L.edge); edge.frustumCulled = body.frustumCulled = false; body.renderOrder = 9; edge.renderOrder = 10; g.add(body, edge); return true; };
  // (what runs on a way lies along it, round every bend: lies(at) with at(metres of its own along it, from its middle, on the table) giving the place there)
  const xs = set.map(q => q[1]), tail = Math.min(...xs) - (WAKES.test(kind_ ?? '') ? 2 : 0.55) * unit, nose = Math.max(...xs) + 0.55 * unit; g.userData.bends = ship && (set.length > 1 || /train|coaches/.test(kind_ ?? ''));
  // (before its way begins and behind its end a lorry is not there: each comes up out of the ground where the way begins)
  const comes = (from, all, size) => L.moves.forEach(([x, y, z, , , , kind], i) => { if (kind !== 3) return; const a = from + x * size, k = Math.min(1, Math.max(0, Math.min(a, all - a) / (0.7 * unit * size))); L.uMvC.value[i + 1].set(x, y - (k > 0 ? (1 - k) * (1 - k) * 0.7 : 40) * unit, z); });
  g.userData.lies = (at, size, from = 0, all = 0) => { if (!L) return; if (all) comes(from, all, size); L.uLie.value.set(tail, 1 / (nose - tail), size, 1); for (let i = 0; i < BENDS; i++) at((tail + (nose - tail) * i / (BENDS - 1)) * size, L.uBend.value[i]); };
  if (!dress()) { body = new THREE.Mesh(bare(tri), flat(HULL, col, u, {}, { depthWrite: true })); edge = ribbons(edges, col, u, { w: me ? 1.5 : 1.25, closed: true }); body.renderOrder = 9; g.add(body, edge); }
  if (!ship && q.h > 60) { const stem = ribbons([[new V(0, 0, 0), new V(0, -1, 0)]], col, u, { w: 0.9 }); g.add(stem); g.userData.stem = stem; }
  g.userData.hue = (c, k) => { const h = col.map((v, i) => v + (c[i] - v) * k); hue_ = h; if (L) L.hue(h); for (const m of L ? [g.userData.stem] : [body, edge, g.userData.stem]) m?.material.uniforms.uCol.value.set(...h); };      // (some of them change sides)
  // (each of them flies for itself: in a formation it rides up and down a little and leans into the turn, in a swarm it goes round its own small ring, now this way, now that)
  const qa = new THREE.Quaternion(), qe = new THREE.Euler(0, 0, 0, 'YXZ'); g.userData.fly = (t, bank) => { if (!L) return; L.moves.forEach(([x, y, z, , , , kind], i) => { if (kind !== 3) return; const p = i * 2.4 + 0.7; let X = 0, Y, Z = 0, yaw = 0, roll; if (q.swarm) { const w = (i & 1 ? -1 : 1) * (0.9 + 0.5 * (i * 0.618 % 1)), a = t * w + p, r = unit * (0.55 + 0.5 * (i * 0.37 % 1)); X = Math.cos(a) * r; Z = Math.sin(a) * r; Y = Math.sin(t * 0.8 + p * 1.7) * unit * 0.35; yaw = Math.atan2(-Math.cos(a) * w, -Math.sin(a) * w); roll = w > 0 ? 0.55 : -0.55; } else { const s = set.length > 1 ? 1 : 0.4; X = Math.sin(t * 0.55 + p) * unit * 0.10 * s; Y = Math.sin(t * 0.83 + p * 1.3) * unit * 0.07 * s; Z = Math.sin(t * 0.47 + p * 2.1) * unit * 0.06 * s; roll = bank + Math.sin(t * 0.9 + p) * 0.13; }
    qe.set(roll, yaw, 0); qa.setFromEuler(qe); const s = Math.sqrt(Math.max(0, 1 - qa.w * qa.w)); L.uMvA.value[i + 1].w = 2 * Math.acos(clamp1(qa.w)); if (s > 1e-4) L.uMvB.value[i + 1].set(qa.x / s, qa.y / s, qa.z / s); L.uMvC.value[i + 1].set(x + X, y + Y, z + Z); if (q.swarm) ends[i]?.set(x + X, y + Y, z + Z); }); };
  g.userData.falls = f => { if (L) L.uBreak.value.set(f, 3.4 / unit, 0.10, unit * 0.9); return !!L; };      // (it falls into light: how far that has gone, 0 whole to 1.3 nothing left)
  g.userData.show = k => { if (!L && kind_ && ++last % 20 === 0) dress(); if (L) L.uOn.value = k; else { body.material.uniforms.uOn.value = k; edge.material.uniforms.uOn.value = k; } body.visible = edge.visible = k > 0.004; if (g.userData.stem) g.userData.stem.material.uniforms.uOn.value = k * 0.34; };
  return g;
}
// The great one: hangs over its place in a sheaf of light out of the table, swings slowly to and fro so that all of it is seen and never only its end, comes up out of the light from its foot to its head, and its weak places are called out.
//   at: where its foot stands on the table (x, y, z), low: the ground under it, size: how long, face: the eye's bearing in radians. `set(k, age, said, only)`: said: { line, f, text } what is being read out and how far it is; only: names to be shown now, or null; gives back which weak place is called (or -1)
const CONE = 'uniform vec3 uCol;uniform float uOn;void main(){float y=vU.y,q=max(1.-y,0.),r=.72+.28*sin(vU.x*251.3+uT*.31)*sin(vU.x*94.25-uT*.43),e=q*(.45+.55*q)*.75;float s=fract(uT*.22-y*.8),f=abs(dot(normalize(vN.xz),normalize(cameraPosition.xz-vW.xz)));gl_FragColor=vec4(uCol*(e*(.25+.75*r*r)+.35*exp(-s*9.)*min(q*3.,1.))*f*f*.13*uOn,0.);}';
export const facing = face => Math.atan2(-(0.84 * Math.sin(face) + 0.54 * Math.cos(face)), -0.84 * Math.cos(face) + 0.54 * Math.sin(face));      // (its bow to the left and a little toward the eye)
export function hangs(name, col, u, { at, low = 0, size = 0.6, face = 0, veil = 0 }) {
  const f = figure(name); if (!f) return null; const g = new THREE.Group(), turn = new THREE.Group(), L = looks(col, u, { w: 0.5, bright: 0.42 * Math.min(1, Math.sqrt(4200 / f.e)), high: f.high, solid: 0.94, veil }), body = new THREE.Mesh(bodyOf(f), L.body), edge = new THREE.Mesh(edgesOf(f), L.edge), wide = Math.min(0.5, 0.18 + 0.3 * f.wide) * size;
  body.scale.setScalar(f.k); edge.scale.setScalar(f.k); L.uHigh.value = f.high / f.k; body.renderOrder = 14; edge.renderOrder = 15; body.frustumCulled = edge.frustumCulled = false; turn.add(body, edge); turn.scale.setScalar(size); g.position.set(at.x, 0, at.z); turn.position.y = at.y; g.add(turn);
  const tall = Math.max(0.03, at.y - low), cone = new THREE.Mesh(new THREE.CylinderGeometry(wide, 0.012, tall, 40, 1, true), flat(CONE, col, u)); cone.position.y = low + tall / 2; cone.renderOrder = 13; g.add(cone);
  const weak = (veil ? [] : f.weak).map(([n, P]) => ({ name: n, said: SAID[n], anchors: P.slice(0, 8).map(p => { const o = new THREE.Object3D(); o.position.set(...p); turn.add(o); return o; }), P: P.slice(0, 8), r: 0.05 }));
  L.moving(f.moves, 1 / f.k); const gun = weak.find(w => w.name === 'The great gun'), lift = gun && f.moves?.[0], g0 = gun && new V(...gun.P[0]), ax = lift && new V(lift[3], lift[4], lift[5]), piv = lift && new V(lift[0], lift[1], lift[2]);
  const lines = edgesOf(f); let fine = 1; const seen = new Map(); let now = -1, since = 0, last = 0, k_ = 0;      // (seen: at what time each was called)
  const call = i => { now = i; since = last; if (i >= 0) { const w = weak[i]; seen.set(i, last); const near = w.P.length > 1 ? Math.min(...w.P.slice(1).map(p => Math.hypot(p[0] - w.P[0][0], p[1] - w.P[0][1], p[2] - w.P[0][2]))) : 1, r = Math.min(0.062, Math.max(0.03, near * 0.62)); L.uWeak.value.forEach((v, j) => { const p = w.P[j]; if (p) v.set(p[0] / f.k, p[1] / f.k, p[2] / f.k, r / f.k); else v.set(9, 9, 9, 0.001); }); } };
  let theta = facing(face);
  const spine = []; for (let i = -4; i <= 4; i++) for (const [y, z] of [[0, 0.5], [0, -0.5], [0.72, 0], [0.3, 0.3], [0.3, -0.3]]) spine.push(new V(i * 0.118, f.high * y, z * f.wide * (f.wide > 0.5 ? (Math.abs(i) < 2 ? 1 : 0.3) : 1)));      // (nine cuts through it, five points each: what stands between two of them on the screen is it)
  const top = new V(); { let best = -1e9; for (let i = 0; i < f.v; i += 2) { const x = f.P[i * 4], y = f.P[i * 4 + 1], h = y + x * 0.14; if (h > best) { best = h; top.set(x, y, f.P[i * 4 + 2]); } } top.multiplyScalar(f.k / 32767); }
  const crown = new THREE.Object3D(); crown.position.copy(top); turn.add(crown); const tips = lift && top.distanceTo(g0) < 0.35;      // (its name hangs on what is highest: on the great gun, and goes up and down with it)      // (where its name hangs: high on it, toward the bow)
  const spots = [[0.12, 0.6], [-0.3, 0.55]].map(([x, y]) => { const o = new THREE.Object3D(); o.position.set(x, f.high * y, 0); turn.add(o); return o; }); let rose = 0, gone = 0;
  g.userData = { high: f.high * size, turn, weak, spots, spine, top, crown, get now() { return now; }, ends: [], unit: size, act: null, again() { rose = last; call(-1); }, set(k, age, said = null, only = null, eye = null, points = 0) {      // (act: the plan plays: { now: which group is called, gone: those that are out, broke }; again: it comes up once more)
    if (points && Math.abs(points - fine) > fine * 0.12) { fine = points; lines.instanceCount = edgesAt(f, points); }
    const dt = Math.max(0, age - last); last = age; if (eye != null) { const d = facing(eye) - theta; theta += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 0.45); } L.uShow.value = Math.min(1, (age - rose) / 1.9); L.uOn.value = k; L.turn(u.uT.value); if (lift) gun.anchors[0].position.copy(g0).sub(piv).applyAxisAngle(ax, L.uMvA.value[1].w).add(piv); if (tips) crown.position.copy(top).sub(piv).applyAxisAngle(ax, L.uMvA.value[1].w).add(piv); const act = g.userData.act; L.uBreak.value.set(act?.broke ?? 0, 6.5 * f.k, 0.12 + at.y - low, size * 0.55); if ((act?.gone.length ?? 0) !== gone) { gone = act?.gone.length ?? 0; let n = 0; for (const j of act?.gone ?? []) for (const p of weak[j].P.slice(0, 3)) if (n < 8) L.uDead.value[n++].set(p[0] / f.k, p[1] / f.k, p[2] / f.k, 0.052 / f.k); while (n < 8) L.uDead.value[n++].w = 0; L.uGone.value = gone ? 1 : 0; } cone.material.uniforms.uOn.value = k * Math.min(1, age * 1.5); turn.rotation.y = theta + 0.62 * Math.sin(age * 0.21 - 0.25); turn.position.y = at.y + 0.004 * Math.sin(age * 0.8); body.visible = cone.visible = k > 0.004; edge.visible = body.visible && !veil && !g.userData.plain;      // (plain: a phone that cannot keep up does without its edges)
   
    if (act) { if (now !== act.now) call(act.now); }
    else if (weak.length && age - rose > 1.6) { let want = -2; if (only) want = weak.findIndex((w, i) => only.test(w.name) && (!seen.has(i) || age - seen.get(i) < 2.2 || i === now)); if (want < 0 && only) want = weak.findIndex(w => only.test(w.name));
      if (want < 0 && said) { let best = -1; weak.forEach((w, i) => { const at = w.said ? said.text.search(w.said) : -1; if (at >= 0 && at / said.text.length <= said.f + 0.02 && at > best) { best = at; if (said.f - at / said.text.length < 0.4) want = i; } }); }
      if (want >= 0) { if (want !== now) call(want); } else if (age - since > 2.6 || now < 0) { let i = weak.findIndex((_, i) => !seen.has(i)); if (i < 0) i = (now + 1) % weak.length; call(i); } }
    k_ += ((now >= 0 ? 1 : 0) - k_) * Math.min(1, dt * 4); L.uCall.value = k_ * Math.min(1, 0.3 + (age - since) * 3); return now; } };
  return g;
}
export function domeOf(r, col, u, beam) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 14, 0, Math.PI * 2, 0, Math.PI / 2), flat(DOME, col, u, { uBeam: { value: beam ? 1 : 0 }, uDim: { value: 1 } }, { side: THREE.DoubleSide })); m.scale.y = 0.6; m.renderOrder = 7; return m; }
export function ringOf(r, col, u, pulse = -1, fill = 0.03) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.1, r * 2.1).rotateX(-Math.PI / 2), flat(RING, col, u, { uPulse: { value: pulse }, uFill: { value: fill } }, { depthTest: false })); m.renderOrder = 7; return m; }
export function burstOf(r, col, u) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), flat(BURST, col, u, { uAge: { value: 1 } }, { depthTest: false })); m.renderOrder = 12; return m; }

// What stands on the ground, as itself: a gun on its mount, a launcher with its tubes up, a dish on a mast, tanks in a row. (one shape a kind, made once)
const kept = new Map();
export function siteShape(kind) {
  if (kept.has(kind)) return kept.get(kind);
  const parts = [], box = (w, h, d, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); parts.push(g); }, tube = (r, h, x, y, z, rz = 0, top = r, n = 8) => { const g = new THREE.CylinderGeometry(top, r, h, n); if (rz) g.rotateZ(rz); g.translate(x, y, z); parts.push(g); };
  if (kind === 'fuel') { for (const [x, z] of [[-0.55, -0.3], [0.55, -0.3], [0, 0.55]]) tube(0.42, 0.7, x, 0.35, z, 0, 0.42, 12); }
  else if (kind === 'radar') { box(0.7, 0.3, 0.7, 0, 0.15, 0); tube(0.10, 1.1, 0, 0.8, 0, 0, 0.06, 6); const d = new THREE.SphereGeometry(0.62, 12, 4, 0, Math.PI * 2, 0, 0.95); d.scale(1, 0.55, 1); d.rotateZ(1.25); d.translate(0.34, 1.45, 0); parts.push(d); }
  else if (kind === 'gun') { tube(0.55, 0.3, 0, 0.15, 0, 0, 0.45, 8); box(0.5, 0.35, 0.5, 0, 0.45, 0); for (const z of [-0.13, 0.13]) tube(0.05, 1.2, -0.5, 0.95, z, 0.85, 0.05, 5); }
  else { box(1.2, 0.26, 0.6, 0, 0.13, 0); for (const z of [-0.2, 0.2]) for (const y of [0, 0.3]) tube(0.12, 1.3, -0.05 - y * 0.6, 0.62 + y * 0.8, z, -0.9, 0.10, 6); }
  const n = parts.map(g => (g.index ? g.toNonIndexed() : g)), all = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of n) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } all.setAttribute(k, new THREE.BufferAttribute(a, w)); }
  all.userData.kept = true; kept.set(kind, all); return all;
}
// ...and the real ones (src/sites.js), once they are here, all of a cue in one body and one set of edges: list: [[kind, place, turned by], ...]. Null while one is missing. set(k, [how dark each is])
export function sitesOf(list, size, col, u) {
  const F = list.map(([k]) => figure(`site-${k}`)); if (!F.every(Boolean)) return null; const g = new THREE.Group(), L = looks(col, u, { w: 0.5, bright: 0.55, high: 9, solid: 0.96 }), M = many(list.map(([, p, r], i) => [F[i], p.x, p.y - F[i].foot * size, p.z, size, r])), body = new THREE.Mesh(M.body, L.body), edge = new THREE.Mesh(M.edges, L.edge); body.frustumCulled = edge.frustumCulled = false; body.renderOrder = 4; edge.renderOrder = 5; g.add(body, edge);
  L.moving(M.moves); L.uCall.value = -size * 0.95; list.forEach(([, p], i) => { if (i < 8) L.uWeak.value[i].set(p.x, p.y, p.z, 0); }); g.userData = { tops: F.map(f => (f.high - f.foot) * size), set(k, dark, fell = 0) { L.uBreak.value.set(fell, 3.2 / size, size * 0.8, size * 1.5); L.turn(u.uT.value); L.uOn.value = k; for (let i = 0; i < dark.length && i < 8; i++) L.uWeak.value[i].w = dark[i]; } }; return g;
}
// What he brought down, each where it fell, as itself (the flight told again): list: [{ kind, at (on the table), t: when, 0 to 1 of the telling }]. One body and one set of edges for all; set(k, now)
export const fallKind = k => { const n = k in FIGURES ? k : `site-${k}` in FIGURES ? `site-${k}` : SHAPE[k]; return n in FIGURES ? n : null; };
export function fallenOf(list, u) {
  const g = new THREE.Group(), own = list.map((q, i) => ({ ...q, name: fallKind(q.kind), i })).filter(q => q.name); let L = null, n = 0; if (!own.length) return { g, set() {} };
  return { g, set(k, now) { if (!L) { if (n++ % 12) return; const F = own.map(q => figure(q.name)); if (!F.every(Boolean)) return; const M = many(own.map((q, i) => { const ground = /^site|escort|cargo|gunboat|barge/.test(q.name), s = /^site/.test(q.name) ? 0.058 : 0.125 * (SIZE[q.kind] ?? 1); return [F[i], q.at.x, q.at.y - (ground ? F[i].foot : F[i].high * 0.5) * s, q.at.z, s, q.i * 2.4, q.t]; })); L = looks(COLOUR.foe, u, { w: 0.45, bright: 0.4, high: 9, solid: 0.9 }); for (const [m, a, o] of [[M.body, L.body, 9], [M.edges, L.edge, 10]]) { const q = new THREE.Mesh(m, a); q.frustumCulled = false; q.renderOrder = o; g.add(q); } } L.uOn.value = k * 0.9; L.uNow.value = now; } };
}
export const siteLook = (col, u) => flat(SITE, col, u, { uHurt: { value: 0 } }, { depthWrite: true });
export { ease, want };
