// The hand on the trait's button of a stand-in pilot (tools/missionranks.node.mjs with TRAIT=<aircraft id>): when a middling player would press it. TRAIT=cl29:0 flies the same aircraft and never touches it.
import * as THREE from 'three';
import { installTraits, wantTrait } from '../src/traits.js';
import { ALL_THIRD } from '../src/airframes-third.js';
import { AIRFRAMES, fighting } from '../src/airframes.js';
import { PLAYER_TARGET } from '../src/combat.js';
const v = new THREE.Vector3();
// game: the test's own; skill(): { stick }: 1 for the best of them. Gives { slow, begin(), step() }
export async function traitHand(what, { game, on, emit, skill }) {
  const [id, use = '1'] = what.split(':'), a = [...ALL_THIRD, ...AIRFRAMES].find(x => x.id === id), C = game.combat, f = game.flight; if (!a) throw new Error('no aircraft ' + id);
  game.controls = { on: {}, pad: true, held() {} }; game.jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene(), airframeId: id, model: { anchors: { flames: [new THREE.Vector3(0, 0, 8)] }, size: { span: 12, length: 17 } } }; game.progress = { ...game.progress, flying: use === '1' ? a : { ...a, trait: null }, airframe: fighting(a) };
  if (a.trait) await wantTrait(id); const T = installTraits(game, on, emit), key = d => game.controls.on.trait(d); let answered = new Map(), held = 0; for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 0));
  const near = r => { let n = 0; for (const e of C.enemies) if (e.alive && !e.ship && e.pos.distanceTo(f.pos) < r) n++; return n; };
  const comes = () => { let m = null, d = 1e9; for (const x of C.missiles) if (x.alive && !x.mine && x.target === PLAYER_TARGET) { const q = x.pos.distanceTo(f.pos); if (q < d) { d = q; m = x; } } return m && { m, d }; };
  const sure = m => { if (!answered.has(m) || answered.get(m).age > m.age) answered.set(m, { age: m.age, yes: Math.random() < 0.3 + 0.6 * skill().stick }); answered.get(m).age = m.age; return answered.get(m).yes; };
  const press = () => { key(true); key(false); }, ahead = () => { const t = C.target; if (!t?.alive) return null; v.subVectors(t.pos, f.pos); const d = v.length(); return { t, d, off: Math.acos(Math.min(1, v.dot(f.forward) / Math.max(d, 1))) * 57.3 }; };
  const HAND = {
    ts19() { const c = comes(); if (c && T.state === 'ready' && sure(c.m)) { const eta = c.d / Math.max(80, c.m.speed + 150); if (eta < T.lasts * 0.55 || c.d < 160) press(); } },
    cl29() { const x = ahead(); if (x && T.state === 'ready' && x.d < 1500 && x.off < 45) press(); },
    td28() { if (T.state === 'ready' && near(2600)) press(); },
    or66() { const r = T.kit?.ring; if (T.state === 'ready' && r?.who && r.who.hp > 100) press(); },
    lv94() { const c = comes(); if (T.state === 'ready' && ((c && c.d < 380 && sure(c.m)) || near(230) > 1)) press(); },
    wr35() { let want = false; if (f.pos.y < 900) for (const e of C.enemies) if (e.alive && e.ship) { v.subVectors(e.pos, f.pos); const h = Math.max(20, -v.y), r = T.kit.range(h, f.forward.y), d = Math.hypot(v.x, v.z), side = Math.abs(v.x * f.forward.z - v.z * f.forward.x); if (v.x * f.forward.x + v.z * f.forward.z > 0 && d < r + 420 && d > r - 60 && side < 45) want = true; } if (want && !held && T.state === 'ready') { key(true); held = 1; } else if (!want && held) { key(false); held = 0; } },
    ft83() { const c = comes(); if (c && T.state === 'ready' && c.d < 1400 && sure(c.m)) press(); },
    br83() { if (!held && T.state === 'ready' && C.target?.alive && C.target.dist < 4500) { key(true); held = 1e-6; } else if (held) { held += 1 / 60; const x = ahead(); if (!T.on) { key(false); held = 0; } else if (held > 1.35 && x && x.d < 4000 && x.off < T.num('help', 1.5) * 0.9) { key(false); held = 0; } } },
    mw46() { const x = ahead(); if (!T.on && T.state === 'ready' && x && !x.t.ship && x.d > 900 && x.off < 12) press(); else if (T.on && x && (x.d < 420 || x.off > 40)) press(); },
    ag83() { const r = T.kit?.ring; if (T.state === 'ready' && r?.on && r.who && r.who.hp > 60) press(); },
    pr87() { if (T.state === 'ready' && f.pos.y < 5500 && !C.target?.ship && near(6000) > 1) press(); },
    lf66() { const x = ahead(); const c = comes(); if (!held && T.state === 'ready' && T.full > 0.6 && !c && x && x.d < 1500 && x.off > 25) { key(true); held = 1; } else if (held && (c || !x || x.off < 6 || !T.on)) { key(false); held = 0; } },
    jk17() { const c = comes(), x = ahead(); if (!held && T.state === 'ready' && T.full > 0.5 && ((c && c.m.dir.dot(f.forward) > 0.3 && sure(c.m)) || (x && x.d > 5000 && x.off < 10))) { key(true); held = 1e-6; } else if (held) { held += 1 / 60; if (!T.on || (held > 1.8 && !c && (!x || x.d < 3500))) { key(false); held = 0; } } },
    el64() { if (T.state === 'ready') { const x = ahead(); if (x && x.d < 1250 && x.off < 50 && (near(2200) > 1 || C.enemies.length < 3)) press(); } },
    bk61() { const c = comes(); if (c && T.state === 'ready' && sure(c.m) && c.d / Math.max(120, c.m.speed + 60) < 0.95) { f.stickX = Math.random() < 0.5 ? 1 : -1; press(); } },
    cg66() { const x = ahead(); if (T.state === 'ready' && x && !x.t.ship && !x.t.fort && !x.t.ace && x.d < 3200 && x.off < 20 && near(6000) > 1) press(); },
    sq64() { if (!held && T.state === 'ready' && ahead()?.off < 9) { key(true); held = 1e-6; } else if (held) { held += 1 / 60; if (!T.on || held > 3 || T.kit.marks.length > 4) { key(false); held = 0; } } },
    hr61() { const c = comes(); if (T.state === 'ready' && ((c && c.d < 1500 && sure(c.m)) || C.player.damage > 70)) press(); },
    ms87() { const x = ahead(); if (!held && T.state === 'ready' && x && x.d > 900 && x.d < 6000 && x.off < 4) { key(true); held = 1e-6; } else if (held) { held += 1 / 60; if (!T.on || (held > 0.7 && x && x.off < 0.5 + 0.5 * (1 - skill().stick)) || held > 3) { key(false); held = 0; } } },
    qt90() { if (!held && T.state === 'ready' && C.target?.alive && C.target.dist < 4500) { key(true); held = 1e-6; } else if (held) { held += 1 / 60; const x = ahead(); if (!T.on) { key(false); held = 0; } else if (held > 2.6 && x && x.d < 2900 && x.off < 2.5) { key(false); held = 0; } } },
  };
  let uses = 0; on('trait', (i, w) => { if (w === 'on') uses++; });
  return { T, a, get uses() { return uses; }, get slow() { return T.slow; }, begin() { uses = 0; held = 0; answered.clear(); f.setAirframe(a.fly); C.setUpgrades(null, fighting(a)); C._rearm?.(); }, step() { if (use === '1' && T.here && !C.player.dead) HAND[id]?.(); } };
}
