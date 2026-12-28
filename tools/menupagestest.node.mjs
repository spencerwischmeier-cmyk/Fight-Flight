// The thinking behind the menus, in plain Node: what the main menu says under each way, what a sortie brought home, what an aircraft is best at.
// usage: node tools/menupagestest.node.mjs
globalThis.matchMedia ??= () => ({ matches: true });
const { standing, armFor, bestOf, brief, pictureOf, wanted } = await import('../src/menus.js'), { MISSIONS } = await import('../src/mission-data.js'), { haul, runUp, rungs } = await import('../src/menu-pages.js'), { AIRFRAMES, forSale, bars } = await import('../src/airframes.js');
const { ranksAt } = await import('../src/mission-logic.js'); let bad = 0; const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(extra)); };
const shop = AIRFRAMES.filter(forSale).filter(a => a.price > 0).sort((a, b) => a.price - b.price), say = o => standing({ shop, own: 3, all: 20, ...o });
{
  const c = { done: false, cleared: 6, missions: 10 };
  check('Campaign says how far he is', say({ campaign: c }).campaign.say === '6 of 10 cleared' && say({ campaign: c }).campaign.done === 6, say({ campaign: c }));
  check('and that today\u2019s sortie is open', /6 of 10 cleared .* sortie is open/.test(say({ campaign: c, daily: true }).campaign.say));
  const two = say({ campaign: { done: true, cleared: 10, missions: 10, all: { missions: 20, cleared: 11 }, now: { act: 2, cleared: 1, missions: 10 } } }).campaign; check('it says which act he is in, and how far', two.say === 'Act two: 1 of 10 cleared' && two.all === 10 && two.done === 1, two); { const all = { cleared: 10, missions: 10, done: true, all: { missions: 20, cleared: 20 }, now: null }, none = say({ campaign: { cleared: 0, missions: 10, all: { missions: 20, cleared: 0 } }, daily: true, own: 1, rivals: { all: 6, beaten: 0, list: [{ name: 'Magpie' }] } }); check('all of it won is complete; one who has flown nothing is told what there is', /^Complete/.test(say({ campaign: all }).campaign.say) && none.campaign.say === '20 missions, one story' && none.rivals.say === '6 aces, one against one' && none.hangar.say === '20 aircraft, paint, weapons' && none.hangar.part === null, none); }
  const r = { all: 6, beaten: 1, list: [{ name: 'Magpie', cleared: true }, { name: 'Wren', cleared: false, unlocked: true }, { name: 'Tollgate', unlocked: false }] };
  check('Rivals names the one who waits', say({ rivals: r }).rivals.say === 'Wren is waiting \u00b7 1 of 6 beaten', say({ rivals: r }).rivals);
  check('Hangar: the dearest he can pay for', say({ credits: shop[1].price }).hangar.say === `You can buy the ${shop[1].short}` && say({ credits: shop[1].price }).hangar.tag === 'Buy' && say({ credits: shop[1].price }).hangar.jet === shop[1].id, say({ credits: shop[1].price }).hangar);
  check('or how much is missing', /^[\d,]+ credits more for the /.test(say({ credits: shop[0].price * 0.7 }).hangar.say), say({ credits: shop[0].price * 0.7 }).hangar);
  check('with a bar of how much of it he has together', Math.abs(say({ credits: shop[0].price * 0.7 }).hangar.part - 0.7) < 0.001 && say({ credits: shop[1].price }).hangar.part === null && say({ credits: 0, fresh: 1 }).hangar.part === null, say({ credits: 10 }).hangar); check('or how many he has, when nothing is left to buy', say({ credits: 10, shop: [] }).hangar.say === '3 of 20 aircraft, paint, weapons' && say({ credits: 10, shop: [] }).hangar.part === null, say({ credits: 10, shop: [] }).hangar);
  check('one won and not yet seen comes before all that', say({ credits: 1e6, fresh: 1 }).hangar.tag === 'New');
  const long = Math.max(...shop.map(a => say({ credits: a.price }).hangar.say.length), say({ campaign: { ...c, now: { act: 7, cleared: 10, missions: 10 } }, daily: true }).campaign.say.length); check('no line is longer than its slab (46 letters)', long <= 46, long);
}
{
  const was = { credits: 500, jets: ['sf26'], paints: ['factory'] }, list = haul(was, { credits: 1740, jets: ['sf26', 'dl9'], paints: ['factory'], medals: ['First light', 'Low and quick', 'Steady hands'] }, { landed: true, marks: { name: 'Smooth landing' } });
  check('a sortie\u2019s haul: credits, the aircraft, the landing, the medals', list.map(x => x.kind).join() === 'credits,jet,landing,medal' && list[0].n === 1240, list);
  { const many = haul(was, { credits: 500, jets: ['sf26', 'dl9', 'st44', 'cj3'], paints: ['factory'], medals: [] }); check('three aircraft at once are one card', many.length === 1 && many[0].id === 'cj3' && / and 2 more$/.test(many[0].name) && many[0].head === '3 new aircraft', many); }
  check('three medals: two named, one counted', /^First light, Low and quick and 1 more$/.test(list[3].name), list[3]);
  check('a rise is on the cards after the credits', haul(was, { ...was, credits: was.credits + 10, medals: ['A'], rose: { grade: 3, name: 'Senior pilot' } }).map(x => x.kind).join() === 'credits,grade,medal');
  check('nothing brought, nothing said', !haul(was, { ...was, medals: [] }).length);
  check('credits spent meanwhile are not a haul', !haul(was, { ...was, credits: 100, medals: [] }).length);
}
check('the line by the list\u2019s name is short', brief('Complete · SF-26 Ashwing: 10 of 10 cleared', [{ mine: true }, { mine: true }, {}]) === 'With the Ashwing: 2 of 3' && brief('SF-26 Ashwing: 5 of 10 cleared') === 'With the Ashwing: 5 of 10' && brief('One against one · 0 of 6 beaten') === 'One against one · 0 of 6 beaten');
{
  const e = { textContent: '' }; runUp(e, 1234, { still: true }); check('a figure with no time to run is simply there', e.textContent === '1,234', e.textContent);
  check('every aircraft is best at something', AIRFRAMES.every(a => bestOf(bars(a)).length > 3)); check('only the one with all six bars alike is called even-handed', AIRFRAMES.filter(a => bestOf(bars(a)) === 'Even-handed').map(a => a.id).join() === 'sf26'); check('a picture for a mission with none of its own', pictureOf({ id: 'none', sky: 'noon' }) === 'art/pic2-sky-noon.webp');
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
{
  const t = { S: 9100, A: 8700, B: 7600 }, a = rungs(8000, t), b = rungs(9200, t); check('the four steps of the ranks: how far on each, and what the next one takes', a.steps.map(x => x[1].toFixed(2)).join() === '1.00,0.36,0.00,0.00' && a.next === 'A' && a.more === 700 && b.steps.every(x => x[1] === 1) && b.next === null, [a, b]);
  check('every mission has its steps at every level', [...MISSIONS].every(m => ['easy', 'normal', 'hard'].every(l => rungs(5000, ranksAt(m, l)))), MISSIONS.filter(m => !rungs(5000, ranksAt(m, 'normal'))).map(m => m.id)); check('and one with none has none', rungs(5000, null) === null && rungs(5000, {}) === null);
}
{
  // the end of a free flight (src/menu-after.js)
  const { tally, better, near } = await import('../src/menu-after.js'), now = { kills: 9, run: 3, waves: 2, time: 252, far: 31.4, high: 9200, fast: 611 };
  const first = tally(now, {}); check('a first flight has four figures and nothing to be compared with', first.map(x => x[0]).join() === 'kills,run,waves,time' && first.every(x => x[4] === '' && !x[5]) && first[3][3](first[3][2]) === '4:12', first.map(x => x.slice(0, 5)));
  const best = better(now, {}), next = tally({ ...now, kills: 12, run: 3, waves: 1 }, best); check('the next says what is a new best, what is as good, and what the best was', next[0][5] && next[0][4] === 'Your best yet' && next[1][4] === 'Equals your best' && next[2][4] === 'Best 2' && next[3][4] === 'Equals your best', next.map(x => x[4]));
  check('the best of each is kept, whichever flight it was in', JSON.stringify(better({ kills: 3, time: 900.7 }, best)) === JSON.stringify({ ...best, time: 900 }), better({ kills: 3, time: 900.7 }, best));
  check('with nobody to fight: how long, how far, how high, how fast', tally(now, {}, false).map(x => x[0]).join() === 'time,far,high,fast');
  const record = { medals: {}, stats: { gunKills: 3, missileKills: 8, sorties: 4 }, owned: { jets: ['sf26'], weapons: [], paints: [] }, missions: {}, kinds: {}, used: {}, jets: {}, proving: {}, ranks: {}, when: {}, log: [] };
  let list = []; try { list = near({ record, credits: shop[0].price * 0.6, owns: id => id === 'sf26', standing: { next: { name: 'Wingman' }, togo: 12, part: 0.4 }, can: m => ['ten', 'kills', 'ace'].includes(m.group) || true }); } catch (e) { check('near', false, String(e?.stack ?? e).slice(0, 300)); }
  check('within reach: the cheapest aircraft he has not, and the next grade', list[0]?.kind === 'jet' && Math.abs(list[0].part - 0.6) < 0.01 && / credits to go$/.test(list[0].say) && list.at(-1).kind === 'grade' && list.at(-1).say === '12 points to go', list);
  check('an aircraft just tried out comes first, and says when it can be his', near({ record, credits: 1e6, owns: id => id === 'sf26', jet: shop[3] })[0].id === shop[3].id && /^Yours for/.test(near({ record, credits: 1e6, owns: id => id === 'sf26', jet: shop[3] })[0].say));
  check('three lines at the most, none of them long', list.length <= 3 && list.every(x => x.name.length + x.say.length < 52), list.map(x => `${x.name}: ${x.say}`));
}
{
  // what a flight won (src/menu-honours.js), its drawings (src/medal-art.js), the bonus over the credits, and the photographs
  const { honoursOf, done } = await import('../src/menu-honours.js'), { medalArt, gradeArt } = await import('../src/medal-art.js'), { MEDALS } = await import('../src/medals.js'), { payWords } = await import('../src/menu-after.js'), { picOf, skyPic, hasPic } = await import('../src/menu-pics.js');
  const up = (grade, pay) => ({ grade, name: `G${grade}`, pay }), won = AIRFRAMES.filter(a => a.prize), m = id => ({ id, name: id, pay: 0 });
  check('what a medal was for is said of one who has it', done('Shoot down 10 enemy jets.') === 'Shot down 10 enemy jets' && done('Clear every mission of the campaign. Pays 6,000 credits.') === 'Cleared every mission of the campaign' && MEDALS.every(m => !/^(Shoot|Clear|Sink|Finish|Win|Fly|Land|Buy|Own)\b/.test(done(m.how)) && done(m.how).length < 60), MEDALS.map(m => done(m.how)).filter(t => t.length > 59));
  check('nothing won, no page', honoursOf({}) === null && honoursOf({ news: [], medals: [] }) === null);
  const all = honoursOf({ news: [up(1, 150), { prize: won[0].id }, up(2, 250)], medals: [m('first-kill'), m(won[0].prize), m('first-kill')] });
  check('an aircraft, two rises and two medals are one page: the aircraft first, the rises one with the pay of both, its own medal not said again', all.hero === 'jet' && all.jets.join() === won[0].id && all.grade.grade === 2 && all.grade.pay === 400 && all.medals.map(x => x.id).join() === 'first-kill', all);
  check('a rise before medals, medals by themselves', honoursOf({ news: [up(3, 350)], medals: [m('ten-kills')] }).hero === 'grade' && honoursOf({ medals: [m('ten-kills')] }).hero === 'medal'); check('an aircraft nobody knows is not told of', honoursOf({ news: [{ prize: 'zz99' }] }) === null);
  check('every medal can be drawn, each with its own shades', MEDALS.every(x => { const s = medalArt(x); return s.startsWith('<svg') && s.endsWith('</svg>') && !/undefined|NaN/.test(s) && s.includes(`mg-${x.id}`); })); check('and every grade', Array.from({ length: 10 }, (_, i) => gradeArt(i)).every(s => s.startsWith('<svg') && s.endsWith('</svg>') && !/undefined|NaN/.test(s) && s.includes("hn-gold")));
  check('the bonus stands over the credits: paid, landed, lost', payWords({ pot: 640 }) === 'Credits, bonus 640' && payWords({ pot: 640, landed: true }) === 'Credits, bonus 960, landed' && payWords({ lost: 300 }) === 'Credits, bonus 300 lost' && payWords({ first: true }) === 'Credits, first flight bonus' && payWords() === 'Credits');
  const { existsSync } = await import('node:fs'), there = f => existsSync(new URL('../' + f, import.meta.url)), { SKY } = await import('../src/menus.js');
  check('every photograph asked for is there, large and small', [...MISSIONS.map(x => pictureOf(x)), ...MISSIONS.map(x => pictureOf(x, true)), ...Object.keys(SKY).flatMap(k => [skyPic(k), skyPic(k, true)]), skyPic(null)].every(there), MISSIONS.map(x => pictureOf(x)).filter(f => !there(f))); check('a name with no photograph is no name', !hasPic('nowhere') && skyPic('nowhere') === skyPic('dusk') && picOf('last-light', true) === 'art/pic-last-light.webp');
}
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
