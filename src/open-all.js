// A small box for a code, behind five taps on the game's name on the main menu (src/menus.js). The right one opens the whole game: every
// aircraft, paint, special weapon and upgrade, every mission and rival (Progress.openAll); typed again it puts all of it back as it was.
// Only the code's fingerprint stands here, not the code. Nothing done in the game is touched either way, and no medal is given for it.
import { game } from './game.js';

const PRINT = '3f5eeda8b0afd867879d0081dc8c6712a00d8867c03011f33f022b510d7b311f';
const plain = text => String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
export async function fits(text) {
  const code = plain(text); if (code.length < 4 || code.length > 24 || !globalThis.crypto?.subtle) return false;
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fight-flight:' + code)));
  return [...sum].map(b => b.toString(16).padStart(2, '0')).join('') === PRINT;
}

const STYLE = `#open-all{position:fixed;inset:0;z-index:60;display:grid;place-items:start center;background:rgba(10,15,22,.72);padding:calc(var(--gt) + 6vh) var(--gr) var(--gb) var(--gl)}
#open-all[hidden]{display:none}#open-all .sheet{display:flex;flex-direction:column;width:min(340px,100%);gap:10px;background:rgba(10,14,21,.95);border-top:2px solid var(--amber)}
#open-all input{width:100%;height:48px;box-sizing:border-box;padding:0 14px;border:1px solid var(--line);border-radius:0;background:rgba(255,255,255,.06);color:var(--ink);font:500 18px/1 var(--display);letter-spacing:.18em;text-transform:uppercase;text-align:center;outline:none;user-select:text;-webkit-user-select:text;touch-action:auto}
#open-all input:focus{border-color:var(--amber)}#open-all p{margin:0;font-size:13px;line-height:1.45;color:var(--ink-dim);min-height:1.45em}#open-all p.good{color:var(--ink)}
#open-all .no{animation:open-no .3s}@keyframes open-no{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
#open-all .btns{display:flex;gap:8px}#open-all .btns button{flex:1;height:46px;border:1px solid var(--line);background:rgba(255,255,255,.04);font-size:12px;letter-spacing:.14em;text-transform:uppercase}#open-all #open-go{border-color:var(--amber);background:rgba(255,180,94,.16)}`;

let box = null, busy = false;
function build() {
  const style = document.createElement('style'); style.textContent = STYLE; document.head.append(style);
  box = document.createElement('section'); box.id = 'open-all'; box.hidden = true;
  box.innerHTML = '<div class="sheet" role="dialog" aria-label="Enter a code"><h2>Enter code</h2><input id="open-code" type="text" maxlength="24" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Code"><p aria-live="polite"></p><div class="btns"><button id="open-back" data-back>Close</button><button id="open-go" data-first>Enter</button></div></div>';
  document.body.append(box);
  const input = box.querySelector('input'), say = box.querySelector('p'), go = box.querySelector('#open-go'), sheet = box.querySelector('.sheet');
  const tell = (words, good) => { say.textContent = words; say.classList.toggle('good', !!good); };
  const enter = async () => {
    if (busy || !plain(input.value)) return; busy = true;
    try {
      if (!await fits(input.value)) { sheet.classList.remove('no'); void sheet.offsetWidth; sheet.classList.add('no'); tell('That code does nothing.'); return; }
      const P = game.progress, on = P.openAll(!P.open, (game.arsenal?.weapons ?? []).map(w => w.id));
      input.value = ''; input.blur(); game.sound?.ui?.('uiStamp');
      tell(on ? 'Everything\'s open: every aircraft, paint, weapon, upgrade, mission and rival. Enter the code again to put it back.' : 'Everything\'s back the way it was.', true);
    } finally { busy = false; }
  };
  // (the letters are for this box alone: not for the menu's keys nor the flying's)
  for (const type of ['keydown', 'keyup', 'keypress']) input.addEventListener(type, e => { e.stopPropagation(); if (type === 'keydown' && e.key === 'Enter') { e.preventDefault(); enter(); } if (type === 'keydown' && e.key === 'Escape') shut(); });
  input.addEventListener('input', () => tell(''));
  go.addEventListener('click', enter); box.querySelector('#open-back').addEventListener('click', shut);
  // (a tap beside it does not shut it: whoever taps the name a sixth time would never see it)
  box.tell = tell; box.field = input;
}
function shut() { if (!box || box.hidden) return; box.field.blur(); box.hidden = true; game.sound?.click?.(); }
export function ask() { if (!box) build(); if (!box.hidden) return; box.field.value = ''; box.tell(''); box.hidden = false; box.field.focus(); }
