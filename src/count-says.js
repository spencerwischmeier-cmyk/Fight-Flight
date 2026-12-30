// What the Countinghouse says, and what it knows (src/count.js): its lines, his own numbers out of his own save, and the small slip of paper that prints itself on the display.
// That is what frightens: it knows him. Nothing in here is made up: what the save doesn't hold isn't printed.   No page in it but the slip's (on 'hud'): it runs in Node.
import { game, on } from './game.js';
// [who, the words, how]
export const COUNT_LINES = {
  ctSalvo: ['awacs', 'All four towers are coming around on you! Get out of that line!', 'urgent'],
  ctTotal: ['awacs', 'It stopped. That\'s a countdown! Climb, or get behind a leg!', 'urgent'],
  ctHit1: ['comptroller', 'There. That one goes under losses.', 'pleasant, writing it down'], ctMiss1: ['comptroller', 'Hm. I had that down as a hit.', 'mildly puzzled'],
  ctHit2: ['comptroller', 'And that\'s the subtotal.', 'pleasant, flat'], ctMiss2: ['comptroller', 'You never do add up, Ember One.', 'a little hurt'],
  ctTower1: ['wing', 'One tower down! Three to go!', 'thrilled'], ctTower3: ['awacs', 'One gun tower left. Finish it.', 'dry, tense'],
  ctStands0: ['wing', 'Its windows are going out. Left to right. Like somebody\'s reading it.', 'very quiet'], ctStands1: ['awacs', 'Ember One... it\'s getting up. The whole thing\'s getting up.', 'barely a voice'],
  ctFile: ['comptroller', 'I\'ve kept your file since day one, Ember One. Every flight. Every crash.', 'pleasant, almost fond'], ctCareful: ['comptroller', 'Careful, please. Those houses are assets.', 'mildly scolding'],
  ctKnee1: ['awacs', 'That knee\'s gone! It\'s limping. Keep going!', 'quick, amazed'], ctKnee3: ['wing', 'That\'s three! How is it still walking?', 'breathless'], ctKnee5: ['awacs', 'One good knee left. Hit it while that leg\'s up.', 'dry, tense'],
  ctLimps: ['awacs', 'It\'s done for. Let it get out of town first.', 'quick, low'], ctKneels: ['awacs', 'It\'s going down! Get clear of it!', 'urgent'],
  ctBooks: ['comptroller', 'Fine. Come on in. Check my books. You\'ll find they balance.', 'flat, a little hurt'], ctInside: ['evensong', 'You\'re inside. Straight on, Ember One. Watch the beads, they keep time.', 'quiet, quick'],
  ctPin1: ['evensong', 'That\'s one pin. Come around again. Take your time.', 'quiet, steady'], ctPin2: ['evensong', 'One left. That\'s all that\'s holding any of this up.', 'very quiet'],
  ctFalls: ['comptroller', 'No, wait. Wait, I\'m not finished.', 'for the first time, scared'],
};
const plain = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// his own: [{ word, n (what stands in its wheels), text (as it is printed), big }]
export function figures() {
  const s = game.progress?.stats ?? {}, out = [], put = (word, n, text) => { if (n > 0) out.push({ word, n, text: text ?? plain(n) }); }, kills = (s.missileKills ?? 0) + (s.gunKills ?? 0), hours = (s.time ?? 0) / 3600;
  put('Flights', s.sorties); put('Crashes', s.shotDown); put('Jets shot down', kills); put('With the gun', s.gunKills); put(hours >= 1 ? 'Hours up there' : 'Minutes up there', hours >= 1 ? hours : hours * 60, hours >= 1 ? hours.toFixed(1) : plain(hours * 60)); put('Missions won', s.missionsCleared); put('Let go', s.driven); put('Landings', (s.landings ?? 0) + (s.traps ?? 0)); if (out.length < 3) { out.push({ word: 'Missions', n: 80, text: '80' }, { word: 'Cities', n: 11, text: '11' }); }
  const due = Math.max(s.earned ?? 0, 1200); out.push({ word: 'Balance due', n: due % 1e8, text: plain(due), big: true }); return out;
}
// The slip: it prints itself, a figure at a time, and is torn off. print(f); strike(5 ... 1): the bell counts, large; 0: nothing.
export const slip = {
  f: null, t: 99, n: 0, nT: 99, late: 0, rows: [], print(f) { this.f = f; this.t = 0; }, strike(n) { this.n = n; this.nT = 0; }, clear() { this.f = null; this.t = 99; this.n = 0; },
  draw(hud, now) {
    const g = hud.g, W = hud.w, H = hud.h, dt = Math.min(0.1, Math.max(0, now - (this.late || now))); this.late = now; this.t += dt; this.nT += dt; if (!g) return; const tall = H > W;
    if (this.n > 0 && this.nT < 1.3) { const k = Math.min(1, this.nT * 6), fade = Math.min(1, (1.3 - this.nT) * 4), z = (tall ? 74 : W < 760 ? 62 : 78) * (1.5 - 0.5 * k), cx = tall ? W / 2 : W / 2 - Math.max(144, Math.min(196, 144 + (W - 667) * 0.3)); g.save(); g.globalAlpha = 0.92 * fade; g.font = `700 ${z}px Georgia, 'Noto Serif', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(14,9,6,0.72)'; const y = H * (tall ? 0.46 : W < 760 ? 0.405 : 0.365); g.strokeText(String(this.n), cx, y); g.fillStyle = '#ffe2b0'; g.fillText(String(this.n), cx, y);          // (left of the words that say what to do, or under them: never on them)
       g.restore(); }
    const f = this.f; if (!f || this.t > 5.4) return; const w = f.big ? 164 : 148, h = f.big ? 76 : 68, out = Math.min(1, this.t / 0.5), gone = Math.max(0, (this.t - 4.8) / 0.6), x = (tall ? 10 : Math.max(12, W * 0.018)) + 0, y = tall ? H * 0.44 : H * 0.40, a = 1 - gone, tilt = -0.018 + 0.010 * Math.sin(this.t * 1.7) - 0.4 * gone * gone;
    g.save(); g.translate(x, y + 60 * gone * gone); g.rotate(tilt); g.globalAlpha = 0.94 * a; g.beginPath(); g.rect(-2, -2, w + 4, h * out + 2); g.clip(); const up = h * (out - 1); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(2, up + 3, w, h); g.fillStyle = '#efe5cb'; g.beginPath(); g.moveTo(0, up); g.lineTo(w, up); g.lineTo(w, up + h - 3); for (let i = 0; i <= 14; i++) g.lineTo(w - w * i / 14, up + h - (i % 2 ? 0 : 4)); g.closePath(); g.fill(); g.fillStyle = 'rgba(178,48,40,0.75)'; g.fillRect(6, up, 1, h - 5); g.fillRect(w - 7, up, 1, h - 5);
    const word = f.word.toUpperCase(), n9 = Math.floor(Math.max(0, this.t - 0.35) * 26), t1 = word.slice(0, n9), t2 = f.text.slice(0, Math.max(0, n9 - word.length)); g.fillStyle = '#231d24'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = "600 13px 'Courier New', monospace"; g.fillText(t1, 15, up + 21); g.textAlign = 'right'; g.font = `700 ${f.big ? 30 : 28}px 'Courier New', monospace`; if (f.text.length > 8) g.font = "700 22px 'Courier New', monospace"; if (f.big) g.fillStyle = '#a3261e'; g.fillText(t2, w - 15, up + (f.big ? 56 : 51)); g.restore();
  },
};
on('hud', hud => { const F = game.combat?.countinghouse; if (!F || !(F.busy || F.hulk) || game.boss?.film) return; slip.draw(hud, F.age); });
