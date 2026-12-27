// The thinking behind the menus, in plain Node: what the main menu says under each way, what a sortie brought home, what an aircraft is best at.
// usage: node tools/menupagestest.node.mjs
globalThis.matchMedia ??= () => ({ matches: true });
const { standing, bestOf, pictureOf, wanted } = await import('../src/menus.js'), { haul, runUp } = await import('../src/menu-pages.js'), { AIRFRAMES, forSale, bars } = await import('../src/airframes.js');
let bad = 0; const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(extra)); };
const shop = AIRFRAMES.filter(forSale).filter(a => a.price > 0).sort((a, b) => a.price - b.price), say = o => standing({ shop, own: 3, all: 20, ...o });
{
  const c = { done: false, cleared: 6, missions: 10 };
  check('Campaign says how far he is', say({ campaign: c }).campaign.say === '6 of 10 cleared' && !say({ campaign: c }).campaign.tag, say({ campaign: c }));
  check('and that today\u2019s sortie is open', /6 of 10 cleared .* sortie is open/.test(say({ campaign: c, daily: true }).campaign.say) && say({ campaign: c, daily: true }).campaign.tag === 'Daily');
  check('a beginner is not told of it with a mark', !say({ campaign: { ...c, cleared: 0 }, daily: true }).campaign.tag);
  const r = { all: 6, beaten: 1, list: [{ name: 'Magpie', cleared: true }, { name: 'Wren', cleared: false, unlocked: true }, { name: 'Tollgate', unlocked: false }] };
  check('Rivals names the one who waits', say({ rivals: r }).rivals.say === 'Wren is waiting \u00b7 1 of 6 beaten', say({ rivals: r }).rivals);
  check('Hangar: the dearest he can pay for', say({ credits: shop[1].price }).hangar.say === `The ${shop[1].short} is within your credits` && say({ credits: shop[1].price }).hangar.tag === 'Buy', say({ credits: shop[1].price }).hangar);
  check('or how much is missing, once he has half of it', /^[\d,]+ credits more for the /.test(say({ credits: shop[0].price * 0.7 }).hangar.say), say({ credits: shop[0].price * 0.7 }).hangar);
  check('or how many he has', say({ credits: 10 }).hangar.say === '3 of 20 aircraft, paint, weapons', say({ credits: 10 }).hangar);
  check('one won and not yet seen comes before all that', say({ credits: 1e6, fresh: 1 }).hangar.tag === 'New');
  const long = Math.max(...shop.map(a => say({ credits: a.price }).hangar.say.length), say({ campaign: c, daily: true }).campaign.say.length); check('no line is longer than its slab (46 letters)', long <= 46, long);
}
{
  const was = { credits: 500, jets: ['sf26'], paints: ['factory'] }, list = haul(was, { credits: 1740, jets: ['sf26', 'dl9'], paints: ['factory'], medals: ['First light', 'Low and quick', 'Steady hands'] }, { landed: true, marks: { name: 'Smooth landing' } });
  check('a sortie\u2019s haul: credits, the aircraft, the landing, the medals', list.map(x => x.kind).join() === 'credits,jet,landing,medal' && list[0].n === 1240, list);
  check('three medals: two named, one counted', /^First light, Low and quick and 1 more$/.test(list[3].name), list[3]);
  check('nothing brought, nothing said', !haul(was, { ...was, medals: [] }).length);
  check('credits spent meanwhile are not a haul', !haul(was, { ...was, credits: 100, medals: [] }).length);
}
{
  const e = { textContent: '' }; runUp(e, 1234, { still: true }); check('a figure with no time to run is simply there', e.textContent === '1,234', e.textContent);
  check('every aircraft is best at something', AIRFRAMES.every(a => bestOf(bars(a)).length > 3)); check('a picture for a mission with none of its own', pictureOf({ id: 'none', sky: 'noon' }) === 'art/pic-sky-noon.webp');
  check('a test keeps the short way', wanted(new URLSearchParams(''), true) === false && wanted(new URLSearchParams('menus=1'), true) === true);
}
{
  const { figures, favourite } = await import('../src/menu-pilot.js'), record = { stats: { missileKills: 40, gunKills: 12, time: 3900, sorties: 31 }, medals: { a: 1 }, jets: { sf26: { sorties: 20, kills: 30, time: 2000 }, dl9: { sorties: 11, kills: 22, time: 1900 } }, kinds: {}, used: {} };
  const f = figures({ record }, { campaign: { cleared: 6, missions: 10 }, rivals: { beaten: 1, all: 6 } });
  check('the pilot\u2019s six figures', f.length === 6 && f[0][1] === 52 && f[1][2](f[1][1]) === '1 h 5 min' && f[3][3] === 10 && f[5][3] > 10, f.map(x => x.slice(0, 2)));
  check('and the aircraft he flies most', favourite({ record }).id === 'sf26' && /33 min, 30 shot down/.test(favourite({ record }).words), favourite({ record })); check('none for one who has flown nothing', favourite({ record: { jets: {} } }) === null);
}
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
