// How long a flight waits for the airfield it takes off from (`hold` in src/main.js, `fieldSoon` in src/scenery.js): the real game in plain Node behind a stand-in page, by the page's own clock.
// (From the ship only the wait is judged. The shaders are counted: put to sea in the very moment Fly is pressed, she brings some of her own, with or without a wait.)
// One game, flight after flight: Fly pressed as the title comes up; then an airfield that comes late and brings a shader of its own; one that is never ready; one that throws; everything made; from the ship.
//   [GAME=<another copy>] [BUILD=40: milliseconds a shader takes] node tools/fieldwaittest.node.mjs
process.env.BUILD ??= '40';
const { openPage, startGame, frame, asked, root } = await import('./wholepage.mjs');
const { doc } = openPage('http://localhost/index.html?nosw=1&takeoff=1'), errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {};
process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
let bad = 0, watch = false, late = 0, after = 0, seen = 0; const g = () => globalThis.__game, holding = () => doc.body.classList.contains('holding'); asked.log = kind => { if (kind === 'shader' && watch && !holding()) { late++; if (seen > 1) after++; } };
const run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await startGame(); await run(3000, () => doc.body.classList.contains('ready')); await run(3);
const S = g().scenery, make = S.fieldSoon, T = await import('three').catch(() => import(root + '/node_modules/three/build/three.module.js'));
const flight = async (name, most, { field = null, short = null, ship = false } = {}) => {
  let goes = 0, asks = 0, threw = 0; S.fieldSoon = ms => { asks++; const r = field ? field(asks) : make?.(ms); if (r) goes++; return r; };
  const own = Object.getOwnPropertyDescriptor(S, 'fieldShort'), was = S.fieldShort; if (short !== null) Object.defineProperty(S, 'fieldShort', { get: () => short, configurable: true });
  g().takeoff.ship = ship; g().held = null; late = after = seen = 0; watch = true; g().begin({ mode: 'free' }); const waited = holding(); let n = 0;
  for (; holding() && n < 900; n++) try { await frame(); } catch { threw++; }
  const ms = waited ? g().held?.ms ?? Infinity : 0; for (let k = 0; k < 60; k++) { seen = k + 1; try { await frame(); } catch { threw++; } }
  const F = g().takeoff, ok = !holding() && ms <= most && F.t > 0.5 && (ship || !late) && !!F.plan?.ship === ship; if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', `${name}: waited ${ms} ms, ${n} frames (${most} ms at most); the airfield ${short ?? was ? 'unmade' : 'made'} before, ${goes} goes at it${threw ? `, ${threw} threw` : ''}; the film is at ${F.t?.toFixed(2)} s${F.plan?.ship ? ' on the ship' : ''}; ${late} shaders met in flight, ${after} of them after its first frame`);
  watch = false; if (own && short !== null) Object.defineProperty(S, 'fieldShort', own); g().end(); await run(150);
};
await flight('Fly as the title comes up', 8100);
await run(3000, () => g().warm && g().skiesAsked && !g().ahead?.jobs?.length && !S.fieldShort); await run(200);
await flight('everything made', 60);
const come = new T.Mesh(new T.BoxGeometry(), new T.ShaderMaterial({ fragmentShader: 'uniform float uLate; void main() { gl_FragColor = vec4(uLate); }', uniforms: { uLate: { value: 1 } } }));
await flight('an airfield that takes forty goes and brings a shader', 1700, { short: true, field: n => { if (n === 40) g().jet.scene.add(come); return n <= 40; } });
await flight('an airfield that is never ready', 5100, { short: true, field: () => true });
await flight('an airfield that throws every time', 5100, { short: true, field: () => { throw new Error('no airfield'); } });
await flight('from the ship, everything made', 60, { ship: true });
await flight('from the ship, the airfield unmade', 60, { short: true, ship: true });
errors.length && (bad++, console.log('FAIL', errors.slice(0, 3).join(' | '))); console.log(bad ? `${bad} FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
