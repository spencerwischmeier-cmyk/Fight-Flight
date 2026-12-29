// The first minute of somebody new, on the real page in plain Node (tools/wholepage.mjs) with nothing kept on the phone: the title, the main menu as he finds it, Campaign and back, and flight school from the big button. No browser; half a minute by itself.
// usage: node tools/firstminute.node.mjs
import { openPage, frame, root } from './wholepage.mjs';
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', {});
const eyes = []; globalThis.MutationObserver = globalThis.window.MutationObserver = class { constructor(f) { this.f = f; } observe(e, o = {}) { if (o.attributes) eyes.push({ f: this.f, e, was: e.hidden }); } disconnect() {} };
const look = () => { for (let k = 0; k < 4; k++) { const told = new Map(); for (const x of eyes) if (x.e.hidden !== x.was) { x.was = x.e.hidden; told.has(x.f) ? told.get(x.f).push({ target: x.e }) : told.set(x.f, [{ target: x.e }]); } if (!told.size) return; for (const [f, l] of told) f(l); } };
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); console.warn = (...a) => errors.push('(warning) ' + a.map(x => x?.message ?? String(x)).join(' ').slice(0, 200)); process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 400)));
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, ok ? '' : JSON.stringify(more)); };
const run = async (n, done) => { for (let i = 0; i < n; i++) { look(); await frame(); if (done?.()) return true; } return false; }, g = () => globalThis.__game, $ = id => doc.getElementById(id), text = id => $(id)?.textContent.trim(), say = id => $(id).dataset.say;
await import(root + '/src/main.js'); await run(3000, () => doc.body.classList.contains('ready')); await run(300);
check('the title stands, the menu under it out of sight', !$('front').hidden && doc.body.classList.contains('fronted'));
$('front-go').click(); await run(60); const first = $('go-first');
check('flight school is the big button', !$('start').hidden && !first.hidden && /^Flight school/.test(first.textContent) && /Two minutes/.test(first.textContent), first.textContent);
check('with a picture on it', first.dataset.pic === '', first.dataset.pic);          // (its own mark that the picture has been put there: src/menus.js, firstPicture)
const lines = ['campaign', 'rivals', 'fly', 'hangar-open'].map(say); console.log('     ', first.textContent, '|', lines.join(' | '), '|', text('fl-purse'));
check('the menu tells him what there is, not what he has not', /^\d\d missions/.test(lines[0]) && /^6 aces/.test(lines[1]) && /^\d\d aircraft/.test(lines[3]) && !lines.some(t => /\b0 of\b/.test(t)), lines);
check('nothing was won, so no page of it', $('honours').hidden);
// (the question "New here?" is not asked of a page that a test drives: tools/menulook.chrome.mjs has its picture)
$('campaign').click(); await run(10);
const A = g().menus.acts?.slices ?? []; check('Campaign shows the eight acts, the first one open, and leads to the first mission', !$('mission-acts').hidden && A.length === 8 && A[0].getAttribute('aria-pressed') === 'true' && $('ac-go').dataset.mission === 'last-light', [$('mission-acts').hidden, A.length, $('ac-go').dataset.mission]);
A[0].click(); await run(5); if ($('mission-list').hidden) { A[0].click(); await run(5); }
const row = id => doc.querySelector(`#mission-rows button[data-mission="${id}"]`); check('the act shows its missions, the first one open and no other', !$('mission').hidden && !$('mission-list').hidden && row('last-light') && !row('last-light').disabled && row('harrow-watch')?.disabled !== false, [$('mission').hidden, row('last-light')?.disabled, row('harrow-watch')?.disabled]);
$('mission-close').click(); await run(20); check('Back is the acts', !$('mission-acts').hidden && $('mission-list').hidden); $('ac-back').click(); await run(20); check('and Back again the main menu', !$('start').hidden && $('mission').hidden);
first.click(); await run(200, () => g().started); await run(60); check('one press and he is at school', g().started && g().mode === 'school', [g().started, g().mode]);
await run(200); check('with the first lesson on its card', !$('school')?.hidden && /of \d/.test(text('school') ?? ''), text('school'));
g().end(); await run(120); check('left half way, the menu offers to go on with it', !$('start').hidden && /flight school/i.test(first.textContent), first.textContent); console.log('     ', first.textContent);
// the next time he opens it
g().progress.record.stats.sorties = 3; g().menus.front.show(); g().menus.words?.(); await run(5); const foot = () => doc.querySelector('#front .foot')?.textContent; check('the title greets one who has flown', foot() === 'Welcome back, cadet' || /^Welcome back, \w/.test(foot()), foot());
const real = [...new Set(errors)]; if (real.length) { bad++; console.log('errors:', real.slice(0, 5).join('\n  ')); }
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
