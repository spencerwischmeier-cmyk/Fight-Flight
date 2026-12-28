// A small card with everything on it that the painter asks of a canvas: slanted clips, strokes thin and broken, a gradient, figures, a small picture drawn larger, thin colours over each other. The thread beside the game draws it
// and so does the page, and only if the two are alike is an aircraft ever painted there (src/painter.js). Browsers differ here: Chrome's canvases in a thread cut a clip hard, dot by dot, where the page's have a soft edge,
// and that stood as a row of teeth along the VG-31's nose. (WebKit draws both with one code; whether that holds on the phone at hand is what the card says.)
export const CARD = 128;
export function card(c) {
  c.width = c.height = CARD; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#888d92'; g.fillRect(0, 0, CARD, CARD);
  const part = (pts, fn) => { g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); fn(); g.restore(); };
  part([[8, 4], [60, 9], [52, 58], [3, 50]], () => { g.fillStyle = '#23272c'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(200,190,170,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 20); g.lineTo(64, 33); g.stroke(); });
  part([[70, 5], [122, 14], [99, 60]], () => { const l = g.createLinearGradient(70, 5, 120, 60); l.addColorStop(0, 'rgba(230,220,200,0.9)'); l.addColorStop(1, 'rgba(20,30,40,0.2)'); g.fillStyle = l; g.fillRect(64, 0, 64, 64); });
  g.save(); g.setTransform(1.7, 0, 0, 0.9, 4, 66); g.strokeStyle = 'rgba(24,27,31,0.72)'; g.lineWidth = 0.7; g.setLineDash([3.1, 1.3, 0.8, 2.2]); g.beginPath(); g.moveTo(0, 3); g.lineTo(30, 14); g.lineTo(3, 27); g.stroke(); g.setLineDash([]); g.lineWidth = 2.2; g.lineJoin = 'round'; g.globalAlpha = 0.4; g.beginPath(); g.arc(18, 45, 9.3, 0, 5); g.stroke(); g.restore();
  g.save(); g.translate(94, 82); g.rotate(-0.21); g.scale(0.32, 0.3); g.font = '700 100px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(30,33,38,0.85)'; g.fillText('07', 0, 0); g.restore();
  g.globalAlpha = 0.7; g.drawImage(c, 6, 6, 21, 17, 66, 101, 57, 22); g.globalAlpha = 1; return g.getImageData(0, 0, CARD, CARD).data;
}
export function alike(a, b) { if (a?.length !== b?.length) return false; let sum = 0, far = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); sum += d; if (d > 12) far++; } return sum / a.length < 0.06 && far < 12; }
