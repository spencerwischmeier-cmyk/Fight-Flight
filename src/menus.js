// The way in: the title ("Tap to start"), the main menu, free flight's own page, the picture beside the list of missions,
// and choosing an aircraft and its special weapon before a sortie. The missions (missions.js) and the hangar (hangar.js)
// keep their own pages; this stands between them. docs/MENUS.md, "The way in".
//
// A page that a test drives (navigator.webdriver) keeps the short way of before (Free flight flies at once, a mission's row
// opens its briefing) unless the address says ?menus=1.
import { game, on } from './game.js';
import { AIRFRAMES, airframeById, bars, forSale, prizesOf } from './airframes.js';
import { jetPic, SHEET } from './jet-pics.js';
import { areaOf } from './areas/areas.js';
import { WORLD } from './island-shape.js';
import { calm, installPages, runUp } from './menu-pages.js';
import { installActFilm } from './act-film.js';
import { hasPic, picOf, skyPic } from './menu-pics.js';
import { RIVALS, badgeOf } from './mission-rivals.js';
import { inWords } from './acts.js';
import { actPic, installActs, wordsOf } from './menu-acts.js';

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const wanted = (params, robot = globalThis.navigator?.webdriver) => { const m = params?.get?.('menus') ?? null; return m === '0' || params?.has?.('still') ? false : m != null || !robot; };
export const SKY = {
  dusk: ['Dusk', 'Low sun, long shadows, cloud on fire'], dawn: ['Dawn', 'Cold clear air and a yellow band in the east'], noon: ['Midday', 'White heaps of cloud over blue water'],
  mist: ['Morning mist', 'The sea is hidden; the hills stand out of it'], overcast: ['Overcast', 'A low gray lid. Good for hiding, bad for finding'], night: ['Night', 'Moon, stars and the lights of the town'],
  storm: ['Storm', 'Rain, gusts and lightning. Hold on to it'], rainbow: ['After the rain', 'Sun through the last of the shower'],
  front: ['The front', 'A wall of rain on one side, a clear evening on the other'],
};
const LIKE = { 'rival-magpie': 'wasp-season', 'rival-wren': 'needles-eye' };
// Which picture (art/pic-*.webp, src/menu-pics.js) stands for a mission: its own, one of the same place, or its sky. (`small`: for a button)
export const pictureOf = (m, small = false) => (!m ? null : hasPic(m.id) ? picOf(m.id, small) : LIKE[m.id] ? picOf(LIKE[m.id], small) : (m.area && m.area !== 'home' ? actPic(m.area, small) : null) ?? skyPic(m.sky, small));          // (over another country never the home islands' sea)

// What a mission leans on (its `suits.by`): the bar it is read from, what to say of an aircraft that has it and of one that has not.
const ASKS = { armour: ['Armor', 'Suits it: tough', 'It can take the hits this one gives.', 'Its armor is thin for this one.'], turn: ['Turn', 'Suits it: agile', 'It turns the way this one asks.', 'It turns too wide for this one.'],
  speed: ['Speed', 'Suits it: fast', 'It\'s fast enough for this one.', 'It\'s slow for this one.'], missiles: ['Load', 'Suits it: big load', 'It carries plenty for this one.', 'It carries few missiles for this one.'] };
const BEST = { Speed: 'Fast', Power: 'Strong engines', Turn: 'Turns well', Roll: 'Rolls fast', Armor: 'Tough', Load: 'Big load' };
// The special weapon that suits a mission, by who is in it (what each is best for is said in weapon-data.js), or null. Advice only.
export function armFor(m) {
  const n = {}; let all = 0; for (const p of m?.phases ?? []) for (const g of p.groups ?? []) { const k = g.ships ? 'ships' : g.sites ? 'sites' : g.kind ?? 'fighter', c = g.ships?.length ?? g.sites?.length ?? g.n ?? 1; n[k] = (n[k] ?? 0) + c; all += c; }
  if (!all && !m?.rival || m?.boat) return null;
  return n.ships || n.sites || m.cruiser ? 'millstone' : m.rival || (n.ace ?? 0) * 2 >= all ? 'noonfire' : m.fortress || (n.heavy ?? 0) + (n.gunship ?? 0) * 2 >= 4 ? 'cinder' : 'quartet';
}
// "Complete · SF-26 Ashwing: 10 of 10 cleared", as an act's list of missions has it, said for a stranger: each aircraft has ranks of its own. (`list`: of all of those instead)
export const brief = (t, list = null) => t.replace(/^(?:Complete · )?(?:[A-Z]+-\d+ )?(.+): (\d+) of (\d+) cleared$/, (_, who, n, all) => `With the ${who}: ${list?.length ? list.filter(m => m.mine).length : n} of ${list?.length || all}`);
// (all six the same, as the first aircraft of all has them: nothing stands out, and it said "Fast", the first of the six)
export const bestOf = list => { const best = list.reduce((a, b) => (b[1] > a[1] ? b : a)), least = Math.min(...list.map(b => b[1])); return best[1] - least < 0.02 * Math.max(1e-6, best[1]) ? 'Even-handed' : BEST[best[0]] ?? ''; };
// The one line under each way of the main menu, the marks at its right (`done` of `all`) or the word there (`tag`): what is new there, before how he stands. Pure.
//   campaign, rivals: game.missions'; daily: is today's sortie still to be won; credits; shop: what is for sale and not his, cheapest first; own of all; fresh: aircraft won and not yet seen
export function standing({ campaign = null, rivals = null, daily = false, credits = 0, shop = [], own = 0, all = 0, fresh = 0 } = {}) {
  const c = campaign, n = (c?.all ?? c)?.cleared ?? 0, of = (c?.all ?? c)?.missions ?? 0, near = [...shop].reverse().find(a => a.price <= credits), next = shop[0], act = c?.now ?? null, foe = rivals?.list?.find(x => x.unlocked !== false && !x.cleared), over = of > 0 && n === of;
  return {
    // (every act there is, is one count. One who has flown none is told what there is, not that he has none of it)
    campaign: { say: !c ? 'The missions' : !n ? `${of} missions, one story` : `${over ? 'Complete' : act ? `Act ${inWords(act.act)}: ${act.cleared} of ${act.missions}${daily ? '' : ' cleared'}` : `${n} of ${of} cleared`}${daily ? ' \u00b7 today\u2019s sortie is open' : over ? '. Fly it again for rank' : ''}`, done: act ? act.cleared : over ? 10 : n, all: act ? act.missions : over ? 10 : Math.min(of, 20) },          // (the dashes are the act's he is in: eighty would be a hedge)
    rivals: { say: !rivals ? 'One against one' : rivals.beaten === rivals.all ? 'All of them beaten' : !rivals.beaten && !n ? `${rivals.all} aces, one against one` : `${foe ? `${foe.name} is waiting \u00b7 ` : ''}${rivals.beaten} of ${rivals.all} beaten`, done: rivals?.beaten ?? 0, all: rivals?.all ?? 0 },
    hangar: { say: fresh ? (fresh > 1 ? `${fresh} new aircraft are waiting` : 'A new aircraft is waiting') : near ? `You can buy the ${near.short}` : next && (credits || n) ? `${num(next.price - credits)} credits more for the ${next.short}` : own > 1 ? `${own} of ${all} aircraft, paint, weapons` : `${all} aircraft, paint, weapons`, tag: fresh ? 'New' : near ? 'Buy' : '', jet: !fresh && near ? near.id : null, part: !fresh && !near && next?.price > 0 && (credits || n) ? Math.max(0, credits) / next.price : null },
  };
}

export function installMenus({ enemies = () => true, takeoff = () => '1' } = {}) {
  const live = wanted(game.params), start = game.ui.start, tick = () => game.sound?.click?.(), opens = () => (game.sound?.ui ? game.sound.ui('uiOpen') : tick());
  const S = () => game.scenery, P = () => game.progress, M = () => game.missions, H = () => game.hangar;
  let front = null; if (live) document.body.classList.add('wayin');
  const foeOf = id => { const r = RIVALS.find(x => x.id === id || x.name === id), jet = P()?.selected?.jet; return r ? { name: r.name, jet: airframeById(r.aircraft) ? r.aircraft : jet, badge: badgeOf(r, 44) } : null; };          // (a duel's launch card shows the two of them)
  const pages = installPages({ live, picture, pictureOf, foeOf });
  if (live) for (const [k, name] of [['end', 'last-light'], ['prove', 'sky-noon']]) document.body.style.setProperty(`--pic-${k}`, `url(${picOf(name)})`);          // (behind the campaign's end and the proving flights: the styles name them)

  // ---- the title. It lies over the main menu (which is there, unseen) until the first tap, key or button.
  const F = $('front');
  if (F && live) {
    let padWas = 1, gone = false;
    front = { get up() { return !F.hidden && !gone; } };
    const leave = () => {
      if (!front.up || !document.body.classList.contains('ready')) return;
      // (it goes in a quarter of a second, the menu coming in under it)
      // (its two words go to where they stand on the main menu, and are the main menu's from there on: they used to fade over its rows. Round 27)
      gone = true; F.classList.add('leaving'); document.body.classList.remove('fronted'); start.classList.add('arrive'); const h = start.querySelector('h1'), box = n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); }; let flew = false;
      const over = () => { F.hidden = true; F.classList.remove('leaving'); if (h) h.style.visibility = ''; };
      if (!calm() && h?.animate && document.createRange) try {
        const to = [h.firstChild, h.querySelector('em')], from = F.querySelectorAll('.mark b,.mark em'), k = parseFloat(getComputedStyle(h).fontSize) / parseFloat(getComputedStyle(from[0]).fontSize);
        const way = [...from].map((w, i) => { const a = box(w), b = box(to[i]); return [w, b.left - a.left, b.top - a.top]; }); h.style.visibility = 'hidden';
        for (const [w, x, y] of way) { w.style.transformOrigin = '0 0'; const run = w.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y}px) scale(${k})` }], { duration: 400, easing: 'cubic-bezier(.45,0,.12,1)', fill: 'forwards' }); run.onfinish = () => { over(); run.cancel(); w.style.transformOrigin = ''; }; } flew = true;
      } catch { over(); }
      setTimeout(over, flew ? 480 : 240);
      if (game.sound?.ui) game.sound.ui('uiStart'); else tick(); game.sound?.entered?.(); setTimeout(() => start.classList.remove('arrive'), 1100);
      (start.querySelector('#go-first:not([hidden])') ?? $('campaign'))?.focus?.({ preventScroll: true }); honours?.look?.();
    };
    $('front-go').addEventListener('click', leave);
    addEventListener('keydown', e => { if (!front.up || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); leave(); }, true);
    // (any button of a controller, not only Cross: the ring's own keys come in through padnav.js, which looks at two)
    const look = () => {
      if (!front.up) return;
      let down = 0; try { for (const p of navigator.getGamepads?.() ?? []) if (p?.connected && p.buttons.some(b => b.pressed)) down = 1; } catch { /* none to be read */ }
      if (down && !padWas) leave(); padWas = down;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    front.leave = leave; front.show = () => { gone = false; F.hidden = false; document.body.classList.add('fronted'); padWas = 1; requestAnimationFrame(look); };
  } else if (F) { F.hidden = true; document.body.classList.remove('fronted'); }

  // ---- the main menu: a line under each of the four ways, saying how he stands there; Rivals among them; his credits by his name
  const row = start.querySelector('.go'), camp = $('campaign'), fly = $('fly'), hang = $('hangar-open');
  const duel = el('button', '', 'Rivals'); duel.id = 'rivals'; duel.hidden = true; fly.before(duel);
  const purse = el('u'); purse.id = 'fl-purse'; $('flown')?.append(purse);
  const put = (b, t) => { if (b && b.dataset.say !== t) b.dataset.say = t; };
  const tag = (b, t) => { if (b && (b.dataset.tag ?? '') !== t) { if (t) b.dataset.tag = t; else delete b.dataset.tag; } };
  let within = null, sky = null;          // (the aircraft he can pay for; the sky chosen on free flight's page)
  // (a small dash for each mission or rival, amber once it is done)
  const marks = (b, { done, all }) => { if (!b || !all) return; let t = b.querySelector('.ticks'); if (!t) b.append(t = el('i', 'ticks')); if (t.dataset.n !== `${done}/${all}`) { t.dataset.n = `${done}/${all}`; t.style.setProperty('--n', all); if (all > 10) t.style.setProperty('--t', '7.4px'); t.style.setProperty('--d', done); } };
  // (and how much of the price of the next aircraft he has together, as a bar in the same place)
  const gauge = (b, part) => { if (!b) return; let t = b.querySelector('.gauge'); if (!t) { if (part == null) return; b.append(t = el('i', 'gauge')); } t.hidden = part == null; const v = (part ?? 0).toFixed(3); if (t.dataset.v !== v) { t.dataset.v = v; t.style.setProperty('--v', v); } };
  // (the first button shows the picture of what it leads to: hangar-title.js says in data-to what that is)
  let warm = null, warming = 0, small = null;          // (the large photograph of the same place is fetched a little later: the list, the briefing and the launch then have it at once, and nothing goes from dark to light)
  function firstPicture() {
    const b = $('go-first'), id = b?.dataset.to; if (!b || id == null || b.dataset.pic === id) return; b.dataset.pic = id; const m = id ? M()?.about?.(id) : null;
    b.style.setProperty('--pic', m || id === '' ? `url(${m ? pictureOf(m, true) : skyPic('dawn', true)})` : 'none');          // (flight school has a clear morning)
    if (live && !small) setTimeout(() => { small = new Image(); small.src = SHEET; }, 2500);          // (and the small photographs of the aircraft, for the hangar's list and the page of choosing)
    clearTimeout(warming); if (live && m) warming = setTimeout(() => { if (game.started) return; warm = new Image(); warm.src = pictureOf(m); }, 4000);
  }
  function words() {
    if (start.hidden) return; firstPicture();
    try {
      const m = M(), p = P(), r = m?.rivals, d = m?.daily, left = AIRFRAMES.filter(a => !p?.owns?.('jet', a.id));
      const at = standing({ campaign: m?.campaign, rivals: r, daily: !!d && !d.today?.won, credits: p?.credits ?? 0, shop: left.filter(forSale).sort((x, y) => x.price - y.price), own: AIRFRAMES.length - left.length, all: AIRFRAMES.length, fresh: p?.fresh?.length ?? 0 });
      put(camp, at.campaign.say); marks(camp, at.campaign); put(duel, at.rivals.say); marks(duel, at.rivals); duel.hidden = !r; put(fly, 'Any sky, as long as you like'); put(hang, at.hangar.say); tag(hang, at.hangar.tag); gauge(hang, at.hangar.part); within = at.hangar.jet; views(m, r);
      const t = p ? `${num(p.credits)} credits` : ''; if (purse.textContent !== t) purse.textContent = t;
      if (front?.up && p?.record?.stats?.sorties > 0) { const f = F.querySelector('.foot'), hi = `Welcome back, ${p.standing.name.toLowerCase()}`; if (f && f.textContent !== hi) f.textContent = hi; }          // (the advice about sound is for the first time)
    } catch (e) { console.warn('The main menu does not know how he stands:', e?.message ?? e); }
  }
  // (each way on shows what it leads to, going out to the left under the words: the last mission cleared, the rival who waits, the sky chosen, the aircraft he would find)
  function views(m, r) {
    if (!live) return; const shot = (b, url, jet) => { if (!b) return; const k = url ?? jet ?? ''; if (b.dataset.shot === k) return; b.dataset.shot = k; let i = b.querySelector('.shot'); if (!i) b.prepend(i = el('i', 'shot')); if (jet) jetPic(i, jet); else i.style.backgroundImage = k ? `url(${k})` : 'none'; };
    const c = (m?.list ?? []).filter(x => x.cleared).at(-1), f = (r?.list ?? []).find(x => x.unlocked !== false && !x.cleared) ?? r?.list?.at(-1);
    shot(camp, c ? pictureOf(m.about?.(c.id) ?? c, true) : skyPic('dawn', true)); shot(duel, f ? pictureOf(m.about?.(f.id) ?? f, true) : null); shot(fly, skyPic(sky ?? S()?.homeSky, true)); shot(hang, null, within ?? P()?.selected?.jet);
  }
  // (the pilot's page reads the record's own words, which come with the hangar: it is fetched behind the title, not before it)
  let pilot = null; setTimeout(() => import('./menu-pilot.js').then(m => { pilot = m.installPilot({ start, live, runUp, picture, pictureOf }); }).catch(e => console.warn('No pilot\u2019s page:', e?.message ?? e)), live ? 1500 : 4000);
  if (live) setTimeout(() => import('./menu-path.js').then(m => { pages.path = m.installPath({ still: calm }); pages.path.whole(); if (charted?.[0].offsetParent) chart(...charted); }).catch(e => console.warn('No flight path on the debrief:', e?.message ?? e)), 1500);
  // (one he can pay for: the hangar opens on it)
  if (live) hang?.addEventListener('click', e => { if (!within || !H()?.open || H().isOpen) return; e.stopImmediatePropagation(); opens(); H().open({ tab: 'jets', jet: within }); }, true);
  let after = null; if (live) setTimeout(() => import('./menu-after.js').then(m => { after = m.installAfter({ pages, start, runUp, picture, sky: () => sky ?? S()?.homeSky, skyName: k => SKY[k]?.[0] ?? '' }); }).catch(e => console.warn('No page for the end of a free flight:', e?.message ?? e)), 1500);
  // (what a flight won him stands on a page of its own before the main menu comes back. `false`: there is none, and hangar-career.js puts up its small card)
  let honours = live ? null : false; if (live) setTimeout(() => import('./menu-honours.js').then(m => {
    honours = m.installHonours({ start, picture, still: calm, behind: () => { const l = P()?.record?.log?.[0]; return l?.mode === 'mission' && l.id ? pictureOf(M()?.about?.(l.id)) ?? skyPic('dusk') : skyPic(sky ?? S()?.homeSky); },
      launch: (id, go) => pages.launch({ name: 'Free flight', say: airframeById(id)?.name ?? '', pic: skyPic(sky ?? S()?.homeSky) }, go) }); honours?.look?.();
  }).catch(e => { honours = false; console.warn('No page for what was won:', e?.message ?? e); }), 1500);
  duel.addEventListener('click', () => { opens(); M()?.open?.('rivals'); });
  new MutationObserver(words).observe(start, { attributes: true, attributeFilter: ['hidden'] }); on('progress:change', words); words(); setTimeout(words, 0);

  // ---- free flight's page: the sky, who else is up, and where from
  const free = $('free');
  if (free) {
    const strip = $('fr-skies'), all = (S()?.skies ?? []).filter(k => SKY[k]);
    const cards = all.map(k => {
      const b = el('button', 'fr-card'); b.dataset.sky = k; b.append(el('b', '', SKY[k][0])); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { tick(); choose(k); }); b.addEventListener('focus', () => { if (game.nav?.show) choose(k); });
      strip.append(b); return b;
    });
    const choose = k => {
      sky = k; for (const b of cards) b.setAttribute('aria-pressed', String(b.dataset.sky === k));
      $('fr-name').textContent = SKY[k][0]; $('fr-say').textContent = SKY[k][1]; picture($('fr-pic'), skyPic(k));
      cards.find(b => b.dataset.sky === k)?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      try { S()?.prepareSky?.(k); } catch { /* worked out as the flight begins, then */ }
    };
    const marks = () => { $('fr-stake').hidden = !enemies(); for (const b of free.querySelectorAll('[data-fr-foes]')) b.setAttribute('aria-pressed', String(b.dataset.frFoes === (enemies() ? document.querySelector('#menu [data-level][aria-pressed="true"]')?.dataset.level ?? 'normal' : '0'))); for (const b of free.querySelectorAll('[data-fr-from]')) b.setAttribute('aria-pressed', String(b.dataset.frFrom === String(takeoff()))); };
    free.addEventListener('click', e => {
      const b = e.target.closest?.('button'); if (!b) return;
      const foes = b.dataset.frFoes, press = q => { const x = document.querySelector(`#menu ${q}`); if (x && x.getAttribute('aria-pressed') !== 'true') x.click(); };
      if (foes) { press(`[data-enemies="${foes === '0' ? 0 : 1}"]`); if (foes !== '0') press(`[data-level="${foes}"]`); } else if (b.dataset.frFrom) document.querySelector(`#menu [data-takeoff="${b.dataset.frFrom}"]`)?.click(); else return;
      marks();
    });
    const set = () => { try { if (sky && S()?.homeSky !== sky) S()?.setHomeSky?.(sky); } catch (e) { console.warn('That sky could not be set:', e?.message ?? e); } };
    const openFree = () => {
      if (game.started) return;
      if (!cards.some(b => b.style.backgroundImage)) for (const b of cards) b.style.backgroundImage = `url(${skyPic(b.dataset.sky, true)})`;
      $('fr-best').textContent = after?.toBeat() ?? ''; start.hidden = true; free.hidden = false; marks(); choose(sky ?? (SKY[S()?.homeSky] ? S().homeSky : all[0]));
      $('fr-next').focus({ preventScroll: true });
    };
    $('fr-back').addEventListener('click', () => { tick(); free.hidden = true; start.hidden = false; fly.focus({ preventScroll: true }); });
    $('fr-go').addEventListener('click', () => { set(); pages.launch({ name: 'Free flight', say: SKY[sky]?.[0], pic: skyPic(sky) }, () => { free.hidden = true; game.begin?.(); }); });
    $('fr-next').addEventListener('click', () => { opens(); set(); free.hidden = true; pick({ name: 'Free flight', say: SKY[sky]?.[0], launch: 'Take off', go: () => game.begin?.(), back: openFree }); });
    // (the title's own button leads here; main.js hears the same press and would fly: this comes first and keeps it)
    if (live) fly.addEventListener('click', e => { if (free.hidden && !start.hidden) { e.stopImmediatePropagation(); opens(); openFree(); } }, true);
    free.openFree = openFree;
  }
  function picture(box, url) {      // (the new one comes up over the old, once it has come)
    if (!box || box.dataset.url === url) return; box.dataset.url = url;
    const i = new Image(), put = () => { if (box.dataset.url !== url) return; const d = el('i'); d.style.backgroundImage = `url(${url})`; box.append(d); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => { if (box.contains?.(d)) while (box.firstChild && box.firstChild !== d) box.firstChild.remove(); }, 800); };          // (the old one goes once the new one covers it: each is a sheet the size of the screen for the chip to hold)
    i.src = url; if (i.decode) i.decode().then(put, put); else i.onload = put;          // (unpacked beside the page's own work, not in the frame that shows it: a large one takes a phone 20 ms)
  }

  // ---- beside the list of missions: the one in the ring, or under the finger: its picture, where it is, what is asked, what it wins
  const show = $('ml-show'); let at = null, finger = false;
  const idOf = b => b?.dataset.mission ?? b?.dataset.extra ?? (b?.dataset.daily ? 'daily' : b?.dataset.prove ? 'prove' : null);
  // (an act that is not open yet has no mission to show: what it is about, and what opens it)
  function tellAct(a) {
    at = null; for (const x of $('mission-rows').children) x.classList.remove('on'); $('ml-sub').textContent = a.act ? `Act ${inWords(a.act)}${a.country !== a.name ? ` \u00b7 ${a.country}` : ''}` : 'Beside the story'; $('ml-name').textContent = a.name; $('ml-say').textContent = a.line; $('ml-best').textContent = a.act ? wordsOf(a).line : `Win ${a.last} to open them`; $('ml-win').textContent = '';
    show.classList.add('shut'); picture($('ml-pic'), actPic(a.id, false) ?? skyPic('dusk'));
  }
  function tell(b) {
    const id = idOf(b); if (!show || !id || !b) return; show.classList.remove('shut');
    at = b; for (const x of $('mission-rows').children) x.classList.toggle('on', x === b);
    const m = M()?.about?.(id), win = m ? prizesOf(`clear-${id}`).filter(a => !P()?.owns?.('jet', a.id)) : [];
    $('ml-sub').textContent = m ? [m.place, m.hour ?? SKY[m.sky]?.[0], m.kind].filter(Boolean).join(' · ') : 'Against the clock';
    $('ml-name').textContent = m?.name ?? 'Proving flights'; const foe = foeOf(id); if (foe) $('ml-name').insertAdjacentHTML('afterbegin', foe.badge);          // (his badge before his name: his aircraft is in the photograph)
    $('ml-say').textContent = m?.blurb?.replace(/\b([A-Z]{2}-)(\d)/g, '$1\u2060$2') ?? 'Four short courses against the clock, each with its medal times. Every aircraft keeps its own best.';          // ("CJ-3" stays on one line)
    $('ml-best').textContent = m ? (m.rank ? `Best rank ${m.rank}${m.time ? `, ${m.time}` : ''}` : m.beaten ? `Beaten in ${m.beaten}` : 'Not flown yet') : '';
    $('ml-win').textContent = win.length ? `Wins the ${win.length > 1 ? win.map(a => a.short).join(' and the ') : win[0].name}` : '';
    $('ml-open').textContent = id === 'prove' ? 'Open' : 'Briefing'; picture($('ml-pic'), m ? pictureOf(m) : skyPic('noon')); chart($('ml-chart'), m?.at, m?.area);
  }
  // (the line by its name is one line: "Ashwing: 10 of 10 cleared", the campaign's being complete is said by the button of its report)
  const under = $('list-sub'); if (under && live && typeof MutationObserver === 'function') new MutationObserver(() => { const long = ($('list-name')?.textContent.length ?? 0) > 14, t = long ? brief(under.textContent).replace(/^With the .+: /, '') : brief(under.textContent); under.parentElement?.classList?.toggle('long', long); if (t !== under.textContent) under.textContent = t; }).observe(under, { childList: true, characterData: true, subtree: true });
  // (the list of missions keeps the menu's music: the briefing's begins with the briefing)
  const lists = $('mission-list'), panel = $('mission');
  if (lists && live && typeof MutationObserver === 'function') { const o = new MutationObserver(() => { if ((!lists.hidden || $('mission-acts')?.hidden === false) && !panel.hidden && !game.started) game.sound?.setScene?.('title'); }); for (const p of [lists, panel, $('mission-acts')].filter(Boolean)) o.observe(p, { attributes: true, attributeFilter: ['hidden'] }); }
  if (show) {
    const rows = $('mission-rows'), above = () => rows.classList.toggle('less', rows.scrollTop > 6); rows.addEventListener('scroll', above, { passive: true });
    rows.addEventListener('focusin', e => { const b = e.target.closest?.('.m-row'); if (b) tell(b); });
    rows.addEventListener('pointerdown', () => { finger = true; }, true); addEventListener('keydown', () => { finger = false; }, true);
    // a finger's first tap on a row shows it, a second (or "Briefing") opens it; Cross and Enter open it at once
    rows.addEventListener('click', e => { const b = e.target.closest?.('.m-row'), was = at; if (!b || b.disabled) return; if (live && finger && !game.nav?.show && b !== was) { e.stopImmediatePropagation(); tick(); tell(b); } finger = false; }, true);
    // (a press gives the row the focus before its click comes: what was shown is noted ahead of that)
    rows.addEventListener('mousedown', e => { if (live && !game.nav?.show) e.preventDefault(); });
    $('ml-open').addEventListener('click', () => { finger = false; at?.click(); });
    // (how hard it is, and one press for the next: the same three as in Settings)
    const hard = $('ml-level'), of = () => [...document.querySelectorAll('#menu [data-level]')], put3 = () => { const b = of().find(x => x.getAttribute('aria-pressed') === 'true'); hard.hidden = !b; if (b) hard.lastChild.textContent = b.textContent; };
    if (hard) { hard.addEventListener('click', () => { const l = of(), i = l.findIndex(x => x.getAttribute('aria-pressed') === 'true'); l[(i + 1) % l.length]?.click(); put3(); }); on('level:change', put3); put3(); setTimeout(put3, 0); }
  }
  // The islands from above, small, with a mark where this one is flown.
  let charted = null;
  function chart(cv, spot, area = null) {          // (a mission in a country of its own: that country, from edge to edge)
    if (!cv?.getContext || !S()?.heightAt) return; charted = [cv, spot, area]; const land = areaOf(area)?.area ?? null;
    const n = cv.width = cv.height = 256, c = cv.getContext('2d'), map = pages.path?.whole?.(() => { if (charted?.[0].offsetParent) chart(...charted); }, land ? area : null);
    c.clearRect(0, 0, n, n); c.strokeStyle = 'rgba(246,236,218,.13)'; c.lineWidth = 2;
    if (map) c.drawImage(map, 0, 0); for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, n); c.moveTo(0, i * 64); c.lineTo(n, i * 64); c.stroke(); }
    if (spot) { const at = v => (land ? (v - WORLD / 2) / land.size + 0.5 : ((v % WORLD) + WORLD) % WORLD / WORLD) * n, x = at(spot.x), y = at(spot.z); c.strokeStyle = c.fillStyle = '#ffb45e'; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, 19, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 4.4, 0, 7); c.fill(); }
  }

  // ---- which aircraft, and what under its wings: his own aircraft, one on the hangar floor, the rest a strip along the foot.
  //   o: { name, say, mission (or none), launch: the last button's word, go(), back() }
  const page = $('pick'); let job = null, tiles = [], arms = [], came = null;
  const whole = b => b.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });          // (a tile cut off at the edge comes in whole when it is taken, with a piece of the next)
  const NAMES = ['Speed', 'Power', 'Turn', 'Roll', 'Armor', 'Load'];
  function pick(o) {
    if (!page || !H()?.open) { o.go(); return; }
    came = o.came ??= P().selected.jet;          // (the aircraft he came in with, for the marks on the bars; kept while he goes to buy another and back)
    job = o; start.hidden = true;
    H().open({ tab: 'jets', pick: true }); game.sound?.setScene?.(o.mission ? 'brief' : 'title');          // (the briefing's music goes on until the launch, the menu's until the take-off: no piece is cut for a choice)
    page.hidden = false; $('pk-for').textContent = o.name; $('pk-say').textContent = o.say ? `· ${o.say}` : ''; $('pk-go').textContent = o.launch ?? 'Launch';
    build(); refresh(); $('pk-go').focus({ preventScroll: true });
    tiles.find(b => b.getAttribute('aria-pressed') === 'true')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }
  function build() {
    const own = AIRFRAMES.filter(a => P().owns('jet', a.id)), jets = $('pk-jets'), wps = $('pk-arms'), first = P().flying.id, asks = ASKS[job?.mission?.suits?.by];
    jets.textContent = ''; wps.textContent = '';
    tiles = own.map(a => {
      const b = el('button', 'pk-jet'), good = job?.mission && M()?.fits?.(job.mission.id, a) === 'good';
      b.dataset.jet = a.id; { const i = el('i'); jetPic(i, a.id); b.append(i); } b.append(el('b', '', a.short), el('span', '', good ? asks?.[1] ?? 'Suits it' : bestOf(H().bars?.(a) ?? bars(a)))); if (good) b.dataset.good = '';
      const take = () => { if (P().selected.jet !== a.id) { P().select('jet', a.id); H().showJet(a.id); refresh(); } };
      b.addEventListener('click', () => { tick(); take(); whole(b); }); b.addEventListener('focus', () => { if (game.nav?.show) take(); });
      jets.append(b); return b;
    });
    const left = AIRFRAMES.length - own.length;
    if (left) { const b = el('button', 'pk-jet more'); b.append(el('b', '', `${left} more`), el('span', '', 'Buy or win them')); b.addEventListener('click', () => { tick(); const o = job; shutPick(); H().open({ tab: 'jets', then: () => pick(o) }); }); jets.append(b); }
    const suits = armFor(job?.mission);
    arms = (H().weapons ?? []).map(w => {
      const have = P().owns('weapon', w.id), b = el('button', 'pk-arm'); b.dataset.wp = w.id; b.disabled = !have; if (w.id === suits) b.dataset.good = ''; b.append(el('b', '', w.name ?? w.id), el('span', have ? 'n' : '', have ? String(w.carried ?? '?') : 'In the hangar')); if (have) b.setAttribute('aria-label', `${w.name ?? w.id}, ${w.carried ?? '?'} carried`);
      b.addEventListener('click', () => { tick(); H().carry(w.id); refresh(); }); b.addEventListener('focus', () => { if (game.nav?.show && !b.disabled) { H().carry(w.id); refresh(); } });
      wps.append(b); return b;
    });
    $('pk-side').hidden = !arms.length; if (first) H().showJet(first);
  }
  function refresh() {
    const p = P(), a = airframeById(p.selected.jet) ?? AIRFRAMES[0], w = (H().weapons ?? []).find(x => x.id === p.selected.weapon);
    for (const b of tiles) b.setAttribute('aria-pressed', String(b.dataset.jet === a.id)); for (const b of arms) b.setAttribute('aria-pressed', String(b.dataset.wp === p.selected.weapon));
    $('pk-name').textContent = a.name; $('pk-kind').textContent = a.kind; $('pk-about').textContent = a.about;
    // (beside another aircraft a thin line on each bar is the one he came in with)
    const was = came && came !== a.id ? airframeById(came) : null, old = was ? H().bars?.(was) ?? bars(was) : null; if (was) $('pk-kind').append(el('span', 'mk', `your ${was.short}`));
    const box = $('pk-bars'), list = H().bars?.(a) ?? bars(a);
    if (box.children.length !== list.length) { box.textContent = ''; for (const [k] of list) { const d = el('div'); d.append(el('span', '', k), el('i'), el('em')); d.children[1].append(el('u'), el('s')); box.append(d); } }
    const asks = ASKS[job?.mission?.suits?.by];
    list.forEach(([k, v], i) => { const d = box.children[i], n = d.lastChild; d.firstChild.textContent = k; d.children[1].firstChild.style.transform = `scaleX(${v / 100})`; runUp(n, v, { from: +n.textContent || 0, ms: 320, still: !live }); d.toggleAttribute('data-ask', !!asks && asks[0] === k); const line = d.children[1].lastChild; line.hidden = !old; if (old) line.style.left = `${old[i][1]}%`; });
    $('pk-arm-say').textContent = /Best [^.]*\./.exec(w?.about ?? '')?.[0] ?? /^[^.]*\./.exec(w?.about ?? '')?.[0] ?? '';          // (what it is best for: two short lines)
    const fit = job?.mission ? M()?.fits?.(job.mission.id, a) : null;
    $('pk-fit').textContent = !job?.mission ? '' : fit && asks ? (fit === 'good' ? asks[2] : `${asks[3]} ${job.mission.suits.text}`) : job.mission.suits?.text ?? ''; $('pk-fit').dataset.fit = fit ?? '';
  }
  function shutPick() { if (page) page.hidden = true; job = null; H()?.close?.(true); }
  if (page) {
    $('pk-back').addEventListener('click', () => { tick(); const o = job; shutPick(); o?.back?.(); });
    $('pk-go').addEventListener('click', () => { const o = job; if (o) pages.launch({ name: o.name, say: [o.say, airframeById(P().selected.jet)?.name].filter(Boolean).join(' \u00b7 '), pic: o.mission ? pictureOf(o.mission) : skyPic(sky) }, () => { page.hidden = true; job = null; o.go?.(); if (!game.started) H()?.close?.(true); }); });
  }
  on('begin', () => { if (page) page.hidden = true; if (free) free.hidden = true; job = null; });

  // L1 and R1: the next aircraft, the next sky, the other side of the list (menu-pages.js reads them)
  const along = (list, by) => { const on = list.filter(b => !b.disabled && !b.hidden), i = on.findIndex(b => b.getAttribute('aria-pressed') === 'true'), b = on[(i + by + on.length) % on.length]; b?.click(); b?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' }); };
  pages.turns.set('pick', by => along(tiles, by)); if (free) pages.turns.set('free', by => along([...$('fr-skies').children], by));
  pages.turns.set('honours', by => { if (!$('hn-jets')?.hidden) along([...$('hn-jets').children], by); });
  pages.turns.set('mission', by => { if (acts && !$('mission-acts').hidden) acts.turn(by); else if (!$('mission-list').hidden) { const n = M()?.part, on = (M()?.acts ?? []).filter(a => a.made).map(a => a.act); if (typeof n === 'number' && on.length) M().showAct(on[(on.indexOf(n) + by + on.length) % on.length]); else if (!$('list-flip').hidden) $('list-flip').click(); } else if (!$('mission-debrief').hidden) pages.turnSide(); else if (!sheet.hidden && document.body.classList.contains('holo')) along([...tabs.children], by); });

  // over the table a briefing's facts are in two parts: what is to be done, and what is known
  const tabs = $('br-tabs'), sheet = $('mission-brief');
  // (each briefing opens on what is to be done: Intel, left open on the one before, hid the next one's objectives. Back from the aircraft it is as he left it)
  const half = b => { if (!b) return; sheet.dataset.tab = b.dataset.br; for (const x of tabs.children) x.setAttribute('aria-pressed', String(x === b)); };
  // (the table is asked at once, so that the plain page is not seen for a moment before it; with no table the mission's picture stands behind the words)
  if (sheet && live && typeof MutationObserver === 'function') new MutationObserver(() => { const m = sheet.hidden ? null : M()?.briefed; if (!m) return; half(tabs?.children[0]); try { game.table?.ready(); } catch { /* the next frame asks it again */ } if (!document.body.classList.contains('holo')) $('mission').style.setProperty('--pic', `url(${pictureOf(m)})`); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  tabs?.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; tick(); half(b); });

  // from a briefing: "Select aircraft"
  const next = $('br-next');
  if (next && live && H()?.showJet) next.hidden = false;
  if (next) next.addEventListener('click', () => { const m = M()?.briefed; if (!m) return; opens(); M().leave(); pick({ name: m.name, say: [m.place, m.hour ?? SKY[m.sky]?.[0]].filter(Boolean).join(' · '), mission: m, go: () => M().start(m.id), back: () => { game.table?.again(); M().brief(m.id, true); } }); });

  // five taps on the game's name within six seconds: a box for a code (src/open-all.js)
  { let taps = []; const h1 = start.querySelector('h1'); if (h1) h1.style.pointerEvents = 'auto'; h1?.addEventListener('pointerdown', e => { taps = [...taps.filter(t => e.timeStamp - t < 6000), e.timeStamp]; if (taps.length === 4) import('./open-all.js'); if (taps.length >= 5) { taps = []; import('./open-all.js').then(m => setTimeout(m.ask, 60)); } }); }

  if (game.store?.get?.('left-off', '')) import('./left-off.js').then(m => { game.leftOff = m.installLeftOff(); }).catch(e => console.warn('What was left in the middle is not asked about:', e?.message ?? e));          // (a mission the page went away in the middle of: asked about once, on the main menu)
  installActFilm({ wanted: () => !globalThis.navigator?.webdriver || game.params?.get?.('act') === '1' });          // (the name of an act over its country, as its first mission begins)
  const acts = installActs({ live });          // (the campaign's page of eight acts: missions.js asks for it as Campaign is pressed)
  return { live, front, pick, words, pages, acts, tellAct, actPic: id => actPic(id, false), get pilot() { return pilot; }, get after() { return after; }, get honours() { return honours; }, get picking() { return job?.mission ?? !!job; }, get sky() { return sky; }, tell, free: free?.openFree };
}
