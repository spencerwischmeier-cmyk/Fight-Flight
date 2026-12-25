// The pilot's record joined to the game: the saved record is read, and the news from the fight and the missions is written
// into it. Nothing here needs the hangar's screen, the missions or the drawing code, so the record can be there with the
// title and the rest can come after: hangar.js asks for it too, and gets the one there is.
// The thinking is in progress.js, which knows nothing of the game at all.
import { game, on, emit } from './game.js';
import { Progress, KEY } from './progress.js';

// What a kill was made with, as the logbook names it. The gun, the rockets and the beam say so themselves; a missile is
// told by its numbers, looked for beside what it has just hit (a ship or a post on the ground says only that it was one).
export function madeWith(how, enemy, combat, weapons) {
  if (how === 'gun') return 'gun';
  if (how === 'rocket') return 'cinder';
  if (how === 'beam') return 'noonfire';
  let shot = null, best = 260 * 260;
  if (enemy?.pos) for (const m of combat?.missiles ?? []) {
    if (!m.alive || !m.mine || m.by) continue;
    const d = m.pos.distanceToSquared(enemy.pos);
    if (d < best || (m.target === enemy && d < 700 * 700)) { best = m.target === enemy ? 0 : d; shot = m; }
  }
  if (!shot) return how === 'missile' ? 'missile' : combat?.weapon === 'special' && combat.special?.id === 'noonfire' ? 'noonfire' : 'gun';
  if (shot.bomb) return shot.bomb.id ?? 'millstone';
  if (shot.shape === 'rocket') return 'cinder';
  return weapons?.find?.(w => w.speed === shot.max && w.turn === shot.turn && w.damage === shot.dmg)?.id ?? 'missile';
}

const FAST = 110, NEAR_BASE = 2600;            // a low pass is flown at this speed or more (m/s), and not on the way in to or out of the airfield (m)
let kept = null;

// Read the record and start keeping it. Asked again, it gives the one there is.
export function keepRecord() {
  if (kept && kept === game.progress) return kept;
  const progress = kept = game.progress ??= new Progress({
    load: () => game.store.get(KEY, null), save: text => game.store.set(KEY, text),
    clock: () => game.time, announce: emit,
  });

  on('begin', opts => {
    const mode = opts?.mode ?? 'free';
    if (progress.trial && mode !== 'free') progress.tryOut(null);      // a mission is flown in an aircraft of the pilot's own
    progress.begin(mode, opts?.mission ?? opts?.course?.id ?? opts?.course ?? null);
    up = false; low = 0; landing = false;
  });
  on('end', () => {
    // (the daily sortie's longest run of days is the missions part's to count: read before the flight is closed)
    try { progress.daily(JSON.parse(game.store?.get?.('daily', null) || 'null')?.longest); } catch (e) { /* none flown, or a record that cannot be read */ }
    try { if (game.store?.get?.('school', '') === 'done') progress.schooled(); } catch (e) { /* no store */ }
    progress.end();
  });
  // (what went down: the enemy itself comes as the third detail; without it, the fight's note of its last kill)
  // (a friendly aircraft's kill is sent with 'friend' as how: it is the friend's, so it pays nothing and is not on the record)
  // (flight school's practice jets are nobody's kill: they pay nothing and are not counted)
  const lesson = () => game.mode === 'school';
  on('kill', (left, how, enemy) => {
    if (how === 'friend' || lesson()) return;
    const me = game.flight?.pos, more = { with: madeWith(how, enemy, game.combat, game.arsenal?.weapons), far: me && enemy?.pos ? me.distanceTo(enemy.pos) : 0 };
    progress.kill(left, how, enemy?.kind ?? game.combat?.lastKill?.kind, more);
  });
  on('driven', e => { if (!lesson()) progress.drove(e?.kind); });      // (hurt, and let go)
  on('sub:down', () => { if (!lesson()) progress.sank(); });
  on('hit', damage => progress.hit(damage));
  on('respawn', () => { up = false; low = 0; progress.respawn(); });
  on('wave', () => progress.wave());
  on('clear', () => { if (!lesson()) progress.clear(); });
  on('mission:end', result => progress.missionEnd(result));
  // a proving flight's medal goes into the record (the missions part keeps the times; the medals for gold are the record's)
  on('proving:end', d => { if (d?.won) progress.proved(typeof d.course === 'string' ? d.course : d.course?.id, d.medal ?? null); });
  // a landing flown down to a stop (the landing's own news; it pays for itself). What is flown on the way in is no low pass.
  let landing = false;
  on('landing:begin', () => { landing = true; });
  on('landing:end', () => { landing = false; });
  on('landing:touch', r => { if (r?.landed !== false) progress.landed(r?.at === 'carrier' || r?.place === 'carrier' || r?.wire > 0 ? 'carrier' : 'field'); });
  // the phone is put away mid-flight: keep the time flown so far
  document.addEventListener('visibilitychange', () => { if (document.hidden) progress.keep(); });

  // ---- how high and how low, four times a second. A low pass counts once the jet has come out of it: `low` waits until
  // it is twice as high again, or a second and a half has gone by, with the jet still flying.
  let tick = 0, up = false, low = 0, held = 0;
  on('frame', dt => {
    if (!game.started || (tick += dt) < 0.25) return;
    const t = tick, f = game.flight, p = f?.pos; tick = 0;
    if (!p || game.combat?.player?.dead || landing || game.replay?.on || game.photo?.on) { low = 0; return; }
    const land = p.y < 2500 ? Math.max(0, game.scenery?.heightAt?.(p.x, p.z, p.y) ?? 0) : 0, over = p.y - land;
    if (over > 60) up = true;                  // (off the ground: a take-off is not a low pass)
    if (!up) return;
    progress.passed(p.y, 0);
    if (low && (held += t) > 1.5) { progress.passed(0, low); low = 0; }
    if (over < 1 || over > 150 || (f.speed ?? 0) < FAST) return;
    const b = game.scenery?.base, bx = b?.pos?.x ?? b?.x, bz = b?.pos?.z ?? b?.z;
    if (Number.isFinite(bx) && Math.hypot(p.x - bx, p.z - bz) < NEAR_BASE) return;
    if (!low || over < low) { low = over; held = 0; }
  });
  try { if (game.store?.get?.('school', '') === 'done') progress.schooled(); } catch (e) { /* no store */ }      // (done before the record knew of it)
  if (game.started) progress.begin(game.mode ?? 'free');      // (asked for in the middle of a flight: it is on the record from here)
  return progress;
}
