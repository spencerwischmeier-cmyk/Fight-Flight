// Every way through the menus with a controller alone, on the real page in plain Node (tools/wholepage.mjs): Cross on the button the ring starts on, Circle back, for a stranger, for one part way through
// the campaign, and after ten and after fifteen missions. At each step: which page is up (one, never two), where the ring stands, which button is amber. No browser; half a minute by itself.
// usage: node tools/menuwalk.node.mjs [new | five | ten | all] [say]          (say: print every step)
import { openPage, frame, root } from './wholepage.mjs';
const who = process.argv[2] ?? 'five', loud = process.argv.includes('say'), { MISSIONS } = await import(root + '/src/mission-data.js'), { ACT_TWO } = await import(root + '/src/mission-act2.js'), ALL = [...MISSIONS, ...ACT_TWO];
const N = { new: 0, five: 5, ten: 10, all: 15 }[who], won = Object.fromEntries(ALL.slice(0, N).map(m => [m.id, { cleared: true, rank: 'A', score: 6000, time: 190 }]));
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', N ? { 'sft-flown': '1', 'sft-school': 'done', 'sft-missions': JSON.stringify(won) } : {});
const eyes = []; globalThis.MutationObserver = globalThis.window.MutationObserver = class { constructor(f) { this.f = f; } observe(e, o = {}) { if (o.attributes) eyes.push({ f: this.f, e, was: e.hidden }); } disconnect() {} };
const look = () => { for (let k = 0; k < 4; k++) { const told = new Map(); for (const x of eyes) if (x.e.hidden !== x.was) { x.was = x.e.hidden; told.has(x.f) ? told.get(x.f).push({ target: x.e }) : told.set(x.f, [{ target: x.e }]); } if (!told.size) return; for (const [f, l] of told) f(l); } };
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); console.warn = (...a) => errors.push('(warning) ' + a.map(x => x?.message ?? String(x)).join(' ').slice(0, 200)); process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 400)));
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, ok ? '' : JSON.stringify(more)); };
const run = async (n, done) => { for (let i = 0; i < n; i++) { look(); await frame(); if (done?.()) return true; } return false; }, g = () => globalThis.__game, $ = id => doc.getElementById(id);
// (the stand-in page gives everything the whole screen: what is hidden, or in something hidden, has no box here either, as in a browser)
const gone = e => { for (let p = e; p && p !== doc.body; p = p.parentElement) if (p.hidden) return true; return false; }, El = Object.getPrototypeOf(doc.createElement('div')).constructor; El.prototype.getClientRects = function () { return gone(this) ? [] : [this.getBoundingClientRect()]; };
// (nor does it know which listeners come first: those that catch an event on its way down go before the others here, and one that stops it at once stops it)
let H = El.prototype; while (!Object.hasOwn(H, 'addEventListener')) H = Object.getPrototypeOf(H);
H.addEventListener = function (k, f, o) { if (!f) return; const l = this._on.get(k) ?? this._on.set(k, []).get(k), x = [f, o?.once]; if (o === true || o?.capture) l.unshift(x); else l.push(x); };
H.dispatchEvent = function (e) { e.target ??= this; e.preventDefault ??= () => {}; e.stopPropagation ??= () => { e.stopped = true; }; e.stopImmediatePropagation ??= () => { e.stopped = e.dead = true; }; e.composedPath ??= () => []; for (let n = this; n && !e.stopped; n = n.parentNode ?? (n === doc ? window : n === window ? null : doc)) { e.currentTarget = n; for (const x of [...n._on?.get(e.type) ?? []]) { if (e.dead) break; (x[0].handleEvent ?? x[0]).call(n, e); if (x[1]) n.removeEventListener(e.type, x[0]); } if (!e.dead) n['on' + e.type]?.(e); if (n === window) break; } return true; };
// a controller with nothing pressed but what is asked for
const pad = { connected: true, mapping: 'standard', id: 'walk', index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), timestamp: 1 }; navigator.getGamepads = () => [pad];
const push = async (i, wait = 45) => { pad.buttons[i] = { pressed: true, touched: true, value: 1 }; pad.timestamp++; await run(6); pad.buttons[i] = { pressed: false, touched: false, value: 0 }; pad.timestamp++; await run(wait); };
const text = e => (e?.textContent ?? '').trim().replace(/\s+/g, ' '), SHEETS = ['mission-list', 'mission-brief', 'mission-debrief', 'mission-end', 'mission-prove'];
const up = () => [...doc.body.children].filter(e => e.tagName === 'SECTION' && !e.hidden && !(e.id === 'start' && doc.body.classList.contains('fronted'))).map(e => (e.id === 'mission' ? SHEETS.filter(s => $(s) && !$(s).hidden).join('+') || 'mission?' : e.id)).join(' ');
const ring = () => g().nav.focus, amber = () => { const p = g().nav.panel; return p ? [...p.querySelectorAll('button')].filter(b => !gone(b) && b.classList.contains('main')).map(text) : []; };
const at = what => { if (loud) console.log('     ', what.padEnd(34), '|', up(), '| ring:', ring() ? `${ring().id || ring().dataset.mission || ''} "${text(ring()).slice(0, 40)}"` : 'none', '| amber:', amber().join(', ')); return up(); };
const CROSS = 0, CIRCLE = 1, L1 = 4, R1 = 5, OPTIONS = 9;
await import(root + '/src/main.js'); await run(3000, () => doc.body.classList.contains('ready')); await run(900, () => g().menus?.after && g().menus?.pages.path && g().menus?.pilot !== undefined); await run(300);
const is = (what, page, more = true, say = '') => { const now = at(what); check(`${what}: ${page}`, now === page && !!more, [now, text(ring()), say]); };
export { g, $, run, push, up, ring, amber, text, check, is, at, gone, errors, ALL, MISSIONS, ACT_TWO, N, who, doc };

// ---- the title: any button; then the main menu, the ring on its first button
is('the title', 'front'); await push(CROSS, 90); const menu = 'start';
if (/honours/.test(at('Cross on the title'))) { await push(CIRCLE, 60); check('what an old record brings has its page once', !/honours/.test(up()), up()); }
is('the main menu', menu); if (!ring()) await push(12, 5); const first = text($('go-first'));
check('the first button is the next thing to do', who === 'new' ? /^Flight school/.test(first) : who === 'all' ? /^(Daily|Duel)/.test(first) : first.startsWith(`Next: ${ALL[N].name}`), first); check('the ring stands on it', ring() === $('go-first'), text(ring()));
// ---- each page of the main menu and back: Circle leads to where he came from, the ring to the button he pressed
for (const [id, page] of [['campaign', 'mission-list'], ['rivals', 'mission-list'], ['fly', 'free'], ['hangar-open', 'hangar'], ['pilot-open', 'pilot'], ['help-open', 'help'], ['settings-open', 'menu']]) {
  const b = $(id); if (!b || gone(b)) { check(`${id} is on the menu`, id === 'rivals', id); continue; }
  g().nav._ring(b); await push(CROSS); const now = at(id); check(`${id}: its page, alone`, now.split(' ').filter(x => x !== 'start').join(' ') === page || (page === 'help' && /help/.test(now)), now); check('   the ring is out on it, on a button to go on with', !!ring() && !gone(ring()) && !ring().hasAttribute('data-back') || page === 'help' || page === 'menu', text(ring()));
  await push(CIRCLE); is('   Circle', menu, ring() === b || ring() === $('go-first'), text(ring()));
}
const end = () => { const real = [...new Set(errors)]; if (real.length) { bad++; console.log('errors:', real.slice(0, 5).join('\n  ')); } console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0); };
end();
