// The player's own jet when it is hurt, and the feel of a hit (round 11): past half its armour the readouts flicker and a
// red lamp flashes on the panel; and every round of the player's gun that strikes is felt, not every round fired.
// (Its smoke is the aircraft's own: src/jet.js. An enemy's: src/hits.js.) Set going by arsenal.js.
import * as THREE from 'three';

// how bad it is: 0 fine, 1 over half its armour gone, 2 nearly all of it
export const badness = damage => (damage >= 78 ? 2 : damage >= 50 ? 1 : 0);
// The flicker: is the display cut out at this moment? Short stutters with long quiet spells between them, so it can
// always be read: about a tenth of a second in every five, or in every three when it is bad; and one straight after a hit.
export function cutOut(time, bad, sinceHit) {
  if (sinceHit < 0.5) return Math.sin(sinceHit * 64) > 0.35;
  if (!bad) return false;
  const every = bad > 1 ? 3.1 : 5.3, t = time % every, on = 0.4 + 0.3 * Math.sin(Math.floor(time / every) * 2.4);
  return t > on && t < on + 0.24 && Math.sin((t - on) * 58) > -0.1;
}

export function installHurt(game, on, emit = () => {}) {
  const { combat } = game, root = document.body, P = combat.player;
  let bad = -1, cut = null, hitAt = -9, lamps = null, seat = null;
  // the lamp: a small red glow laid over each warning key the cockpit has (seat.warn: src/aircraft/cockpits.js), so it moves
  // with the panel. One draw call, from the seat only, and only while there is something to warn of.
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uOn; void main() { float r = length(vUv), k = max(0.0, 1.0 - r);
      vec2 q = abs(vUv) / vec2(0.3, 0.215); float key = smoothstep(1.12, 0.9, max(q.x, q.y)); gl_FragColor = vec4((vec3(9.0, 0.7, 0.25) * key + vec3(2.6, 0.12, 0.05) * k * k * k) * uOn, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  function fitLamps() {
    const C = game.jet?.cockpit;
    seat = C?.seat ?? null;
    if (lamps) { lamps.removeFromParent(); lamps.geometry.dispose(); lamps = null; }
    if (!seat?.warn?.length || !C.group) return;
    const pos = [], uv = [], idx = [], h = 0.03;
    seat.warn.forEach(([x, y, z], i) => { pos.push(x - h, y - h, z, x + h, y - h, z, x + h, y + h, z, x - h, y + h, z); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    lamps = new THREE.Mesh(g, mat); lamps.renderOrder = 7; lamps.visible = false;
    C.group.add(lamps);
  }
  // (never while a missile is after the player: then everything on the display is needed)
  const chased = () => { if (combat.threat) return true; for (const m of combat.missiles) if (m.alive && m.target?.isPlayer) return true; return false; };
  const clear = () => { root.classList.toggle('snap-ready', false); ready = false; for (const c of ['hurt-1', 'hurt-2', 'cut-out']) root.classList.toggle(c, false); bad = 0; cut = false; hitAt = -9; mend = 0; if (lamps) lamps.visible = false; };
  on('hit', (d, why, graze) => { if (graze !== true) hitAt = game.time; if (d >= 60 && d < 100 && mendTold < 3 && !mend && game.mode === 'free' && combat.enabled) mend = 3.4; });
  // (and what to do about it, in free flight, where nobody else tells him: three times in all, once the notice of the hit has been read)
  let mend = 0, mendTold = +(game.store?.get?.('mend-told', '0') ?? 0) || 0;
  on('tick', dt => { if (!(mend > 0) || (mend -= dt) > 0) return; mend = 0; if (P.dead || P.damage < 60 || chased()) return; mendTold++; game.store?.set?.('mend-told', String(mendTold)); game.toast?.('Get away and stay alive: each new wave mends a third of your armour', 'info'); });
  on('end', clear); on('begin', clear); on('respawn', clear);
  on('ahead', () => { if (game.jet?.cockpit?.seat !== seat) fitLamps(); });      // (its shader behind the title, not in the first frame of a flight)
  on('tick', (dt, input, time) => {
    const b = P.dead ? 0 : badness(P.damage), c = !P.dead && !(game.photo?.on) && cutOut(time, b, time - hitAt) && !chased();
    if (b !== bad) { bad = b; root.classList.toggle('hurt-1', b === 1); root.classList.toggle('hurt-2', b === 2); }
    if (c !== cut) { cut = c; root.classList.toggle('cut-out', c); }
    if (game.jet?.cockpit?.seat !== seat) fitLamps();
    if (!lamps) return;
    // (it flashes twice a second when it first comes on or when things are bad, and burns steadily otherwise)
    const show = b > 0 && game.rig?.mode === 'cockpit';
    if (lamps.visible !== show) lamps.visible = show;
    if (show) mat.uniforms.uOn.value = b > 1 || time - hitAt < 5 ? (time * 2.2 % 1 < 0.6 ? 1 : 0.06) : 0.75;
  });
  // A kill of the player's own (round 20): the view draws in a touch and lets go, and two beats in the hands, a little more for each one after another.
  // (The blast's own knock is main.js', and only from near by: a kill three kilometres off was not felt at all.)
  let run = 1, beat = 0, locked = false, lowIn = 0, again = 0, cloudT = 0, cloudy = false, cloudAt = -9;
  const feel = (a, b, ms) => game.haptics?.pulse?.(a, b, ms);
  // The rest of what the hands are told (round 21; docs/FEEL.md has it all in one table): a hit that did not kill, however far off; the ride behind a
  // missile as it begins and as it strikes; a friend lost; and free flight's calls
  on('enemyHit', () => { if (!P.dead) feel(0.25, 0.45, 70); });
  on('ride', () => feel(0.35, 0.5, 120)); on('ride:end', came => { if (came !== 'MISSED') feel(1, 0.8, came === 'HIT' ? 260 : 420); });
  on('friend:down', () => feel(0.5, 0.15, 260));
  on('call', (kind, how) => { if (how === 'done') { feel(0.15, 0.35, 80); again = 0.17; } else if (how === 'lost') feel(0.4, 0.1, 280); else if (how === 'met' || how === 'low') feel(0.45, 0.5, 140); else if (how !== 'gone') feel(0.1, 0.3, 80); });
  on('chain', n => { run = n; });
  on('kill', (left, how, e) => {
    const n = run; run = 1;
    if (!e || how === 'friend' || P.dead) return;
    const k = Math.min(1, 0.6 + 0.13 * (n - 1) + (e.maxHp > 150 ? 0.2 : 0));
    game.rig?.punch?.(k); game.haptics?.pulse?.(0.55 * k, 0.9 * k, 90); beat = 0.17;
  });
  // A jet going by close and fast, head on or nearly (round 20): the view turns after it a little, once, and its wake thumps in the hands, as a missile's does
  // (`passing` in main.js). Its roar is the sound's own business.
  const goingBy = () => {
    const E = combat.enemies, R = game.flight?.right; if (!R) return;
    for (let i = 0; i < E.length; i++) {
      const e = E[i]; if (!e.alive || e.ship || !(e.dist < 900)) { e.feltD = 1e9; continue; }
      const d = e.dist, was = e.feltD; if (was < 0) continue;
      e.feltD = d; if (d <= was || was > 260) continue;
      const u = e.vel.x - P.vel.x, v = e.vel.y - P.vel.y, w = e.vel.z - P.vel.z; if (u * u + v * v + w * w < 260 * 260) continue;
      const side = ((e.pos.x - P.pos.x) * R.x + (e.pos.y - P.pos.y) * R.y + (e.pos.z - P.pos.z) * R.z) / (d || 1), near = 1 - was / 300;
      e.feltD = -1; game.rig?.pass?.(side < 0 ? Math.min(side, -0.4) : Math.max(side, 0.4), near * 0.9); game.rig?.knock?.(0.012 * near); game.haptics?.pulse?.(0.5 * near, 0.6 * near, 150); emit('goneby', e);
    }
  };
  // The snap turn (flight.js), as it begins: a jolt, a thump in the hands, the news 'snap'; 'snap:past' (e) if somebody was sitting behind the
  // player to be thrown past him, 'snap:seen' if a friend is near enough to have watched. And for a pilot who has never done one, a word when he is
  // slow with the brake on and somebody about: three times in all, and never again once he has.
  let snaps = -1, ready = false, told = +(game.store?.get?.('snap-told', '0') ?? 0) || 0, wordAt = 0;
  const hint = () => {
    const touch = !game.controls?.pad && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const way = game.flight?.assist === false ? 'pull right back' : 'stick hard over';          // (Expert: it is the pull that turns the jet)
    return touch ? `Snap turn: hold Brake, ${way}` : `Snap turn: ${game.controls?.pad ? 'L2 and R2' : 'Shift and Space'}, ${way}`;
  };
  on('tick', (dt, input, time) => {
    if (!P.dead) goingBy();
    if (combat.firing) game.rig?.knock?.(0.0017 * (combat.gunWeight ?? 1));          // (each round leaving, a heavy gun's harder: on top of main.js' tremble)
    const f = game.flight; if (f?.snaps === undefined) return;
    if (beat > 0 && (beat -= dt) <= 0) game.haptics?.pulse?.(0.3, 0.6, 60);
    // (his own lock, the moment he has it: the lightest tap there is; and the ground coming up is knocked on the door for as long as the display says so)
    const lock = !P.dead && combat.locked; if (lock && !locked) game.haptics?.pulse?.(0, 0.32, 45); locked = lock;
    const low = !P.dead && (game.hud?.word === 'PULL UP' || game.hud?.word === 'TERRAIN'); if (!low) lowIn = 0; else if ((lowIn -= dt) <= 0) { lowIn = 0.42; game.haptics?.pulse?.(0.6, 0.15, 120); }
    // (through the side of a cloud: a soft bump, the air going dull; and out again, a flick. Looked for ten times a second, and not again at once along a ragged edge)
    if ((cloudT -= dt) <= 0) {
      cloudT = 0.1; const W = game.world, p = f.pos, d = W?.cloudAt?.(p.x, p.y, p.z) ?? 0;
      if (!cloudy && d > 0.12) { cloudy = true; if (time - cloudAt > 2.5 && !P.dead) { const k = Math.min(1, (f.speed ?? 250) / 330); feel(0.3 * k, 0.45 * k, 170); game.rig?.knock?.(0.006 * k); emit('cloud:in', k); } cloudAt = time; }
      else if (cloudy && d < 0.02) { cloudy = false; if (time - cloudAt > 0.6 && !P.dead) { feel(0, 0.25, 70); emit('cloud:out'); } cloudAt = time; }
    }
    if (again > 0 && (again -= dt) <= 0) game.haptics?.pulse?.(0.3, 0.55, 110);
    // (the speed is written in amber while he is on the brake and slow enough)
    const can = !P.dead && f.snapReady && f.brake > 0.3; if (can !== ready) { ready = can; root.classList.toggle('snap-ready', can); }
    if (snaps < 0 || f.snaps < snaps) snaps = f.snaps;
    if (f.snaps > snaps) {
      snaps = f.snaps;
      game.rig?.knock?.(0.02); game.haptics?.pulse?.(1, 0.8, 340); emit('snap');
      if (told < 9) { told = 9; game.store?.set?.('snap-told', '9'); }
      for (const e of combat.enemies) {
        if (!e.alive || e.ship || !(e.dist < 1500)) continue;
        const x = e.pos.x - P.pos.x, y = e.pos.y - P.pos.y, z = e.pos.z - P.pos.z;
        if (x * f.path.x + y * f.path.y + z * f.path.z < -0.5 * e.dist && e.fwd.dot(f.path) > 0.5) { combat.overshot?.(e); emit('snap:past', e); break; }
      }
      for (const w of combat.friends ?? []) if (w.alive && !w.home && w.dist < 2500) { emit('snap:seen', w); break; }
    } else if (told < 3 && game.mode !== 'school' && !P.dead && f.snapReady && f.brake > 0.6 && time > wordAt && !chased()) {
      let near = false; for (const e of combat.enemies) if (e.alive && !e.ship && e.dist < 3500) near = true;
      if (near) { wordAt = time + 40; told++; game.store?.set?.('snap-told', String(told)); game.toast?.(hint(), 'info'); }
    }
  });
  // rounds striking home: a knock for each through the seat and the controller. (Firing itself is only a tremble: main.js.)
  on('gunhit', () => { game.rig?.knock?.(0.0042); game.haptics?.pulse?.(0.75, 0.9, 70); });
  return { get bad() { return bad; }, get lamps() { return lamps; } };
}
