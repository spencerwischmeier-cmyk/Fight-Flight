// The thinking behind the menus, in plain Node: what the main menu says under each way, what a sortie brought home, what an aircraft is best at.
// usage: node tools/menupagestest.node.mjs
globalThis.matchMedia ??= () => ({ matches: true });
const { standing, armFor, bestOf, brief, pictureOf, wanted } = await import('../src/menus.js'), { MISSIONS } = await import('../src/mission-data.js'), { haul, runUp } = await import('../src/menu-pages.js'), { AIRFRAMES, forSale, bars } = await import('../src/airframes.js');
let bad = 0; const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(extra)); };
const shop = AIRFRAMES.filter(forSale).filter(a => a.price > 0).sort((a, b) => a.price - b.price), say = o => standing({ shop, own: 3, all: 20, ...o });
{
  const c = { done: false, cleared: 6, missions: 10 };
  check('Campaign says how far he is', say({ campaign: c }).campaign.say === '6 of 10 cleared' && say({ campaign: c }).campaign.done === 6, say({ campaign: c }));
  check('and that today\u2019s sortie is open', /6 of 10 cleared .* sortie is open/.test(say({ campaign: c, daily: true }).campaign.say));
  const two = say({ campaign: { done: true, cleared: 10, missions: 10, two: { missions: 5, cleared: 1, next: 'Long Swell' } } }).campaign; check('after the first ten, the second act', two.say === 'Act two: Long Swell is next' && two.all === 5 && two.done === 1, two);
  const r = { all: 6, beaten: 1, list: [{ name: 'Magpie', cleared: true }, { name: 'Wren', cleared: false, unlocked: true }, { name: 'Tollgate', unlocked: false }] };
  check('Rivals names the one who waits', say({ rivals: r }).rivals.say === 'Wren is waiting \u00b7 1 of 6 beaten', say({ rivals: r }).rivals);
  check('Hangar: the dearest he can pay for', say({ credits: shop[1].price }).hangar.say === `The ${shop[1].short} is within your credits` && say({ credits: shop[1].price }).hangar.tag === 'Buy' && say({ credits: shop[1].price }).hangar.jet === shop[1].id, say({ credits: shop[1].price }).hangar);
  check('or how much is missing, once he has half of it', /^[\d,]+ credits more for the /.test(say({ credits: shop[0].price * 0.7 }).hangar.say), say({ credits: shop[0].price * 0.7 }).hangar);
  check('or how many he has', say({ credits: 10 }).hangar.say === '3 of 20 aircraft, paint, weapons', say({ credits: 10 }).hangar);
  check('one won and not yet seen comes before all that', say({ credits: 1e6, fresh: 1 }).hangar.tag === 'New');
  const long = Math.max(...shop.map(a => say({ credits: a.price }).hangar.say.length), say({ campaign: c, daily: true }).campaign.say.length); check('no line is longer than its slab (46 letters)', long <= 46, long);
}
{
  const was = { credits: 500, jets: ['sf26'], paints: ['factory'] }, list = haul(was, { credits: 1740, jets: ['sf26', 'dl9'], paints: ['factory'], medals: ['First light', 'Low and quick', 'Steady hands'] }, { landed: true, marks: { name: 'Smooth landing' } });
  check('a sortie\u2019s haul: credits, the aircraft, the landing, the medals', list.map(x => x.kind).join() === 'credits,jet,landing,medal' && list[0].n === 1240, list);
  { const many = haul(was, { credits: 500, jets: ['sf26', 'dl9', 'st44', 'cj3'], paints: ['factory'], medals: [] }); check('three aircraft at once are one card', many.length === 1 && many[0].id === 'cj3' && / and 2 more$/.test(many[0].name) && many[0].head === '3 new aircraft', many); }
  check('three medals: two named, one counted', /^First light, Low and quick and 1 more$/.test(list[3].name), list[3]);
  check('nothing brought, nothing said', !haul(was, { ...was, medals: [] }).length);
  check('credits spent meanwhile are not a haul', !haul(was, { ...was, credits: 100, medals: [] }).length);
}
check('the line by the list\u2019s name is short', brief('Complete · SF-26 Ashwing: 10 of 10 cleared') === 'Ashwing: 10 of 10 cleared' && brief('SF-26 Ashwing: 5 of 10 cleared') === 'Ashwing: 5 of 10 cleared' && brief('One against one · 0 of 6 beaten') === 'One against one · 0 of 6 beaten');
{
  const e = { textContent: '' }; runUp(e, 1234, { still: true }); check('a figure with no time to run is simply there', e.textContent === '1,234', e.textContent);
  check('every aircraft is best at something', AIRFRAMES.every(a => bestOf(bars(a)).length > 3)); check('a picture for a mission with none of its own', pictureOf({ id: 'none', sky: 'noon' }) === 'art/pic-sky-noon.webp');
  { const w = Object.fromEntries(MISSIONS.map(m => [m.id, armFor(m)])); check('the weapon that suits: bombs for ships and sites, the beam for aces, rockets for bombers, four at once for a crowd', w['salt-road'] === 'millstone' && w['cold-morning'] === 'millstone' && w['long-shadows'] === 'noonfire' && w['harrow-watch'] === 'cinder' && w['last-light'] === 'quartet' && armFor({ rival: {}, phases: [] }) === 'noonfire' && armFor(null) === null, w); }
  check('a test keeps the short way', wanted(new URLSearchParams(''), true) === false && wanted(new URLSearchParams('menus=1'), true) === true);
}
{
  const { figures, favourite } = await import('../src/menu-pilot.js'), record = { stats: { missileKills: 40, gunKills: 12, time: 3900, sorties: 31 }, medals: { a: 1 }, jets: { sf26: { sorties: 20, kills: 30, time: 2000 }, dl9: { sorties: 11, kills: 22, time: 1900 } }, kinds: {}, used: {} };
  const f = figures({ record }, { campaign: { cleared: 6, missions: 10 }, rivals: { beaten: 1, all: 6 } });
  check('the pilot\u2019s six figures', f.length === 6 && f[0][1] === 52 && f[1][2](f[1][1]) === '1h 5m' && f[3][3] === 10 && f[5][3] > 10, f.map(x => x.slice(0, 2)));
  check('and the aircraft he flies most', favourite({ record }).id === 'sf26' && /33 min, 30 shot down/.test(favourite({ record }).words), favourite({ record })); check('none for one who has flown nothing', favourite({ record: { jets: {} } }) === null);
}
{
  const { Track } = await import('../src/menu-path.js'), { WORLD } = await import('../src/island-shape.js'), t = new Track();
  for (let i = 0; i < 60 * 60; i++) t.step(1 / 60, WORLD - 3000 + i * 4 - (WORLD - 3000 + i * 4 > WORLD ? WORLD : 0), 500 + i, 1000, 240); t.mark('jet', 9000, 1000);
  check('a minute flown is forty points, and the line goes on over the edge of the world', t.n === 40 && Math.abs(t.x[39] - t.x[38] - 360) < 8 && Math.abs(t.far - 14400) < 1, [t.n, t.x[38], t.x[39], t.far]);
  check('an enemy down is marked beside the line, not a world away', Math.abs(t.marks[0].x - (WORLD + 9000)) < 1 && t.marks[0].at === 39, t.marks);
  const f = t.frame(300, 200); check('the chart holds all of it', [...t.x.slice(0, t.n)].every(x => x > f.x && x < f.x + f.size) && 1000 > f.z && 1000 < f.z + f.size * 200 / 300, f);
  for (let i = 0; i < 60 * 1500; i++) t.step(1 / 60, 100, 100, 100, 200); check('a very long flight is thinned, never cut', t.n <= 720 && t.every > 1.5, [t.n, t.every]);
}
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
