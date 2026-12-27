// What an iPhone's Safari does otherwise than the browsers this game is made in, each with what we do about it. (What is known of it is written from what is known of WebKit; no iPhone was at hand:
// docs/SPEED.md, "An iPhone's Safari", has the whole list, also of what needed nothing.)
import { on } from './game.js';

// A shader's `flat` values are taken from a triangle's LAST corner in WebGL and from its FIRST in Metal, so for every draw with one (smoke, engine flames, enemies' and friends' coats, ships' wounds, the
// ground of a post) WebKit's way to Metal turns every triangle's numbers round on the chip first, in every frame anew. Ours are the same at all three corners, so which corner is asked is all the same:
// with Metal's own way nothing need be turned round. Asked of any chip that offers it, so that a picture made here is made the same way.
export function firstCorner(gl) {
  try { const x = gl?.getExtension?.('WEBGL_provoking_vertex'); if (!x?.provokingVertexWEBGL) return false; x.provokingVertexWEBGL(x.FIRST_VERTEX_CONVENTION_WEBGL ?? 0x8E4D); return true; } catch (e) { return false; }
}

export function installPhone({ game, sound, surface, pads }) {
  // ---- a finger that comes down twice on the same spot and stays (the gun's button, all the time) brings up Safari's magnifying glass, and one that comes in from the picture's edge turns the page back.
  // Neither happens where the touch itself is said to be dealt with. (Everything here listens for `pointerdown`, which comes all the same; only the click after it does not.)
  for (const el of [surface, ...(pads?.querySelectorAll?.('button') ?? [])]) el?.addEventListener('touchstart', e => { if (e.cancelable && game.started && !game.paused) e.preventDefault(); }, { passive: false });

  // ---- a call comes in, over the picture: the flight waits
  sound.onInterrupted = () => { if (game.started && !game.paused) game.setPaused(true); };

  // ---- a button of a controller is no touch to Safari, so somebody who has come this far with a controller alone hears nothing at all: say so until the screen has been touched once
  let words = null, n = 0, since = 0;
  const silent = () => sound.state !== 'none' && sound.locked && (sound.level.effects || sound.level.voices || sound.level.music > 0) && (document.body.classList.contains('pad') || sound.ran) && !document.body.classList.contains('fronted') && matchMedia('(pointer:coarse)').matches;
  on('frame', () => {
    if (++n % 15) return;
    since = silent() ? since + 1 : 0; const show = since > 3;          // (a second of it: a sound that is just beginning says nothing)
    if (show && !words) {
      words = document.createElement('p'); words.id = 'tap-sound'; words.textContent = 'Tap the screen once for sound';
      words.style.cssText = 'position:fixed;left:50%;bottom:calc(var(--gb) + 2px);transform:translateX(-50%);z-index:70;margin:0;padding:5px 12px;border-radius:6px;background:rgba(10,15,22,.82);border:1px solid var(--line);color:var(--ink);font:400 12px/1.3 var(--body);white-space:nowrap;pointer-events:none';
      document.body.append(words);
    }
    if (words && words.hidden === show) words.hidden = !show;
  });

  // ---- Safari throws away what a page has kept after seven days without a visit, unless it is installed or has asked to keep it: ask, once there is something to lose. (It is granted or not without
  // a word to the player. Firefox would put up a question, so it is not asked there.)
  let asked = /Firefox\//.test(navigator.userAgent ?? '');
  const keep = async () => { if (asked) return; asked = true; try { const s = navigator.storage; if (s?.persist && !(await s.persisted?.())) game.kept = await s.persist(); } catch (e) { /* not here */ } };
  on('end', keep); if (game.store?.get?.('flown', '0') === '1') setTimeout(keep, 4000);
}
