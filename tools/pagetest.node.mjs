// Checks the page and the scripts fit together, without a browser. These are the slips that happen when several
// people change the game at once: two things given the same id, a button main.js looks for that is gone, a script
// that imports a file nobody added, a zone comment lost in a merge, a sound that is listed but not in the folder.
// Plain Node: node tools/pagetest.node.mjs
import fs from 'fs';
import path from 'path';

const root = path.resolve(import.meta.dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };

const html = read('index.html');
const markup = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');

// ---- ids
const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const twice = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
check('every id in index.html is used once', twice.length === 0, 'more than once: ' + twice.join(', '));

// the ids main.js fetches at start-up must exist: one missing stops the whole game with "cannot read properties of null"
const main = read('src/main.js');
const wanted = [...new Set([...main.matchAll(/\$\('([\w-]+)'\)/g)].map(m => m[1]))];
const missing = wanted.filter(id => !ids.includes(id));
check(`the ${wanted.length} ids main.js looks up are all in index.html`, missing.length === 0, 'missing: ' + missing.join(', '));
const attrs = [...new Set([...main.matchAll(/querySelectorAll\(['`]\[data-(\w+)\]['`]\)/g)].map(m => m[1]))];
const noAttr = attrs.filter(a => !new RegExp(`\\sdata-${a}="`).test(markup));
check('the switches main.js wires up (data-quality and so on) are all in index.html', attrs.length > 0 && noAttr.length === 0, 'missing: ' + noAttr.map(a => 'data-' + a).join(', '));

// ---- the menus' own needs (src/padnav.js)
check('the title screen is marked data-quick, so Cross starts from it at once', /<section id="start"[^>]*\sdata-quick/.test(markup));
check('the install steps have a back button (data-back)', /id="howto-ok"[^>]*\sdata-back/.test(markup));

// ---- the four zones
const zones = ['scenery', 'arsenal', 'missions', 'hangar'];
let at = 0, zonesOk = true, why = '';
for (const z of zones) {
  const a = html.indexOf(`<!-- ==== zone: ${z} `, at), b = html.indexOf(`<!-- ==== end of zone: ${z} ==== -->`, a);
  if (a < 0 || b < 0) { zonesOk = false; why = `the ${z} zone's comments are missing or out of order`; break; }
  if (html.indexOf(`<!-- ==== zone: ${z} `, a + 1) >= 0) { zonesOk = false; why = `the ${z} zone starts twice`; break; }
  at = b;
}
check('the four zones in index.html are whole and in order', zonesOk, why);
check('the script and the status line come after the zones', html.indexOf('<script id="begin">') > at && html.indexOf('id="status"') > at);

// ---- imports
const lost = [];
for (const f of fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js'))) {
  const src = read('src/' + f);
  for (const m of src.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/gm)) {
    const spec = m[1] ?? m[2] ?? m[3];
    if (spec === 'three') continue;                                   // comes from the import map in index.html
    if (!spec.startsWith('.')) { lost.push(`${f} imports "${spec}", which is not a file here`); continue; }
    if (!fs.existsSync(path.join(root, 'src', spec))) lost.push(`${f} imports ${spec}, which does not exist`);
  }
}
check('every import in src/ points at a file that exists', lost.length === 0, lost.join('; '));
check('the sources\' own list maps "three" to a version', /"three"\s*:\s*"(https:\/\/[^"]+three@[\d.]+\/build|\.\/lib\/three-[\d.]+)\/three\.module\.js"/.test(fs.readFileSync(path.join(root, 'src/sources.js'), 'utf8')));      // (its own copy since round 10: tools/slimthree.mjs)

// ---- the four parts each have an install(game)
const noInstall = zones.map(z => (z === 'missions' ? 'missions' : z)).filter(z => !/export\s+(async\s+)?function\s+install\s*\(/.test(read(`src/${z}.js`)));
check('each part (scenery, arsenal, missions, hangar) exports install(game)', noInstall.length === 0, 'not in: ' + noInstall.join(', '));

// ---- sounds: every clip the game lists is in the folder
const { SFX, VOICE, MUSIC } = await import('../src/sounds.js');
const clips = Object.values(SFX).flatMap(x => x.files.map(f => `audio/sfx/${f}.mp3`))
  .concat(Object.values(VOICE).flatMap(g => g.lines.flatMap(l => l.slice(1).map(f => `audio/voice/${f}.mp3`))), Object.values(MUSIC).flatMap(v => Array.isArray(v) ? v : Object.values(v)).map(m => `audio/music/${m[0]}.mp3`));      // (every scene's music, and the stings)
const gone = clips.filter(f => !fs.existsSync(path.join(root, f)));
check(`all ${clips.length} sound clips listed in src/sounds.js are in audio/`, gone.length === 0, `${gone.length} missing: ` + gone.slice(0, 8).join(', '));

// ---- the title screen and How to fly
const go = /<div class="go">([\s\S]*?)<\/div>/.exec(markup)?.[1] ?? '';
const order = [...go.matchAll(/<button id="([\w-]+)"/g)].map(m => m[1]);
check('title buttons: Campaign, then Free flight straight after it (the amber style depends on the order), Hangar, How to fly',
  order.indexOf('campaign') === 0 && order.indexOf('fly') === 1 && order.includes('hangar-open') && /<div class="quiet"[^>]*><button id="help-open"/.test(markup) && />Free flight</.test(go), order.join(', '));
const lists = [...markup.matchAll(/<dl data-help-list="(\w+)"[^>]*>([\s\S]*?)<\/dl>/g)].map(m => ({ name: m[1], words: m[2].replace(/<[^>]+>/g, ' ') }));
const thin = lists.filter(l => !/special weapon/i.test(l.words) || !/missile/i.test(l.words) || !/flare/i.test(l.words) || !/target/i.test(l.words)).map(l => l.name);
check('How to fly has a list each for touch, controller and keys, and each covers missiles, flares, targets and the special weapon',
  lists.map(l => l.name).join() === 'touch,pad,keys' && thin.length === 0 && ['touch', 'pad', 'keys'].every(t => markup.includes(`data-help="${t}"`)), `lists: ${lists.map(l => l.name).join()}; thin: ${thin.join()}`);
const keysList = lists.find(l => l.name === 'keys')?.words ?? '', controlsJs = read('src/controls.js');
const named = { F: 'KeyF', G: 'KeyG', X: 'KeyX', T: 'KeyT', V: 'KeyV', R: 'KeyR', Z: 'KeyZ', C: 'KeyC', H: 'KeyH', P: 'KeyP', Q: 'KeyQ', E: 'KeyE' };
const stale = Object.entries(named).filter(([k, code]) => !new RegExp(`\\b${k}\\b`).test(keysList) || !controlsJs.includes(`'${code}'`)).map(([k]) => k);
check('every key the How to fly panel names is one the controls listen for', stale.length === 0, 'not in both: ' + stale.join(', '));

// ---- the web app's files
let man = null;
try { man = JSON.parse(read('manifest.json')); } catch (e) { /* reported below */ }
const icons = (man?.icons ?? []).map(i => i.src).filter(s => !fs.existsSync(path.join(root, s)));
check('manifest.json reads, and its icons exist', !!man && (man.icons ?? []).length > 0 && icons.length === 0, man ? 'missing: ' + icons.join(', ') : 'it is not valid JSON');

console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
