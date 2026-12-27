// The end of a free flight on the real page in plain Node (tools/wholepage.mjs): a flight with two waves, its own page, again, a quiet flight, back to the main menu and to the hangar. No browser, no queue: half a minute.
// usage: node tools/menuafterwhole.node.mjs
import { openPage, frame, root } from './wholepage.mjs';
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-flown': '1', 'sft-school': 'done' });
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); console.warn = (...a) => errors.push('(warning) ' + a.map(x => x?.message ?? String(x)).join(' ').slice(0, 200)); process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 400)));
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, ok ? '' : more); };
const run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; }, g = () => globalThis.__game, $ = id => doc.getElementById(id), text = id => $(id).textContent.trim(), figs = () => [...$('af-figs').children].map(d => [...d.children].map(x => x.textContent));
await import(root + '/src/main.js'); const { emit } = await import(root + '/src/game.js');
await run(3000, () => doc.body.classList.contains('ready')); await run(900, () => g().menus?.after && g().menus?.pages.path); check('the page has come behind the title', !!g().menus.after);
$('front-go').click(); await run(60);
const fly = async (secs, fight) => {
  await run(Math.round(secs * 60), () => !g().started);
  if (fight) { emit('wave', 1, 2); for (let i = 0; i < 3; i++) { if (i) emit('chain', i + 1, null); emit('kill', 2 - i, 'missile', { kind: 'fighter', pos: { ...g().flight.pos } }); } emit('clear'); }
  await run(30); g().end(); await run(120);
};
g().menus.free(); await run(10); $('fr-go').click(); await run(60); check('he is flying', g().started); await fly(16, true);
check('a flight ends on its own page, not on the main menu', !$('after').hidden && $('start').hidden && $('sortie').hidden, [$('after').hidden, $('start').hidden, $('sortie').hidden]);
check('what it came to', figs()[0]?.[0] === '3' && figs()[1]?.[0] === '3' && figs()[2]?.[0] === '1' && /^0:1\d$/.test(figs()[3]?.[0]) && figs().every(f => !f[2]), JSON.stringify(figs()));
check('which flight it was', /^Free flight · .+ · .+/.test(text('af-sub')) && text('af-title') === 'Flight over', text('af-sub')); check('what is within reach', $('af-near').children.length >= 1 && $('af-near').children.length <= 3, $('af-near').children.length);
check('where he flew', !$('af-path').hidden && /nautical miles flown/.test(text('af-flown')), text('af-flown')); check('its music is the debrief\u2019s', g().sound.scene === 'debrief', g().sound.scene);
console.log('     ', text('af-sub'), '|', figs().map(f => f.join(' ')).join(' | '), '|', [...$('af-near').children].map(p => p.children[0].textContent + ', ' + p.children[1].textContent).join(' | '), '|', $('af-won').hidden ? 'nothing brought' : [...$('af-won').children].map(c => c.textContent).join(' | '));
$('af-again').click(); await run(60); check('Fly again flies again', g().started && $('after').hidden); await fly(14, false);
check('the second is set against the first', figs()[0]?.[2]?.startsWith('Best') || figs()[0]?.[1] === 'In the air', JSON.stringify(figs())); check('kept', /"kills":3/.test(g().store.get('freeBest', '')), g().store.get('freeBest', ''));
$('af-menu').click(); await run(30); check('Main menu leads to the main menu', $('after').hidden && !$('start').hidden && g().sound.scene === 'title', g().sound.scene);
g().menus.free(); await run(10); $('fr-go').click(); await run(60); await fly(14, true); $('af-hangar').click(); await run(60); check('and Hangar to the hangar', $('after').hidden && g().hangar.isOpen); g().hangar.close(); await run(30);
check('from there to the main menu', !$('start').hidden && $('after').hidden);
const real = [...new Set(errors)]; if (real.length) { bad++; console.log('errors:', real.slice(0, 5).join('\n  ')); }
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
