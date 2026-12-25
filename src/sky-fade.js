// A change of sky that melts into place instead of jumping: the picture as it stood is laid over the new one, at half its
// size, and fades out in 0.8 s. It is the page that fades it, so it costs the game one extra frame at the moment of the
// change and nothing after. It also hides the first few grainy frames of the new clouds. Only for the title screen, the pause
// menu and photo mode, where a sky is chosen by hand: in flight a standing picture of the aircraft would be seen beside it.
import { game } from './game.js';

let el = null, timer = 0;
export function skyFade() {
  const view = globalThis.document?.getElementById?.('view');
  if (!view || typeof game.draw !== 'function' || (game.started && !game.paused)) return false;
  try {
    if (!el) {
      el = document.createElement('canvas'); el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none';
      view.after(el);
    }
    game.draw();                                                        // (the canvas only holds its picture until the browser has shown it)
    el.width = Math.max(1, view.width >> 1); el.height = Math.max(1, view.height >> 1);
    el.getContext('2d').drawImage(view, 0, 0, el.width, el.height);
    el.style.transition = 'none'; el.style.opacity = '1'; el.style.display = 'block';
    void el.offsetWidth;
    el.style.transition = 'opacity .8s ease-in-out'; el.style.opacity = '0';
    clearTimeout(timer);
    timer = setTimeout(() => { el.style.display = 'none'; el.width = el.height = 1; }, 900);      // (and its memory goes back)
    return true;
  } catch (e) { if (el) el.style.display = 'none'; return false; }
}
