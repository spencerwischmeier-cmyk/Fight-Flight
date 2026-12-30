// The page as an app: installing it to the Home Screen, running full screen, keeping the screen awake,
// and saving a copy of itself for when there is no signal.

import { WORN } from './areas/worn-files.js';
const framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

// Is the way in to be shown (the title, the main menu's pages, the briefing table: src/menus.js)? Not to a page that a test drives, unless its address asks for it. The same line as in menus.js, for main.js, which asks before that file is here.
export const wanted = (params, robot = globalThis.navigator?.webdriver) => { const m = params?.get?.('menus') ?? null; return m === '0' || params?.has?.('still') ? false : m != null || !robot; };

export class Shell {
  constructor({ onChange } = {}) {
    this.onChange = onChange ?? (() => {});
    this.prompt = null;          // Android and desktop Chrome hand over an "install" prompt to show later
    this.lock = null;            // the screen wake lock, while flying
    this.awake = false;
    const ua = navigator.userAgent;
    this.ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    this.safari = this.ios && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
    const root = document.documentElement;
    root.classList.toggle('ios', this.ios);
    root.classList.toggle('standalone', this.standalone);
    this.fillScreen();
    for (const [w, t] of [['resize', 0], ['orientationchange', 350], ['pageshow', 350], ['pageshow', 1500]]) addEventListener(w, () => { this.fillScreen(); if (t) setTimeout(() => { const was = this.tall; this.fillScreen(); if (was !== this.tall) dispatchEvent(new Event('resize')); }, t); });      // (the phone may say its new height late: the picture is then made anew)
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.prompt = e; this.onChange(); });
    addEventListener('appinstalled', () => { this.prompt = null; this.installed = true; this.onChange(); });
    for (const name of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(name, () => this.onChange());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.awake) this.keepAwake(true); });
  }

  // An iPhone's installed page held upright is laid out one status bar too short, though it is drawn from the very top of the glass: under every page a dead band was left at the foot (59 points
  // on Spencer's phone). The page is told its true height: `html.tall` in index.html makes the body as high as the glass and the box that everything fixed is measured from, and whoever asks for
  // `innerHeight` gets the same. Only where the band is just what the bar at the top takes; kept until the phone is turned (the page's own height may come right once it is taller).
  fillScreen(root = document.documentElement) {
    const real = this.realHeight ??= Object.getOwnPropertyDescriptor(window, 'innerHeight')?.get; if (!real || !this.ios || !this.standalone) return;
    const H = real.call(window), S = Math.max(screen.width, screen.height), upright = innerWidth < H, gap = S - H;
    if (!upright) this.tall = 0;
    else if (!this.tall && gap > 0 && gap <= 80) {
      const p = document.createElement('i'); p.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)'; root.appendChild(p); const bar = p.getBoundingClientRect().height; p.remove();
      if (bar >= gap - 4) this.tall = S;
      if (this.tall && !this.told) { this.told = true; Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => this.tall || real.call(window) }); }
    }
    root.classList.toggle('tall', !!this.tall); if (this.tall) root.style.setProperty('--tall', `${this.tall}px`);
  }

  // Opened from the Home Screen (or installed), rather than in a browser tab.
  get standalone() {
    if (navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches) return true;
    return matchMedia('(display-mode: fullscreen)').matches && !this.fullscreenElement;      // (a browser tab gone full screen matches that too)
  }

  // ---- installing
  // 'prompt': the browser will show its own install box. 'steps': an iPhone or iPad, where it is done by hand from Safari's Share menu.
  get installWay() {
    if (this.standalone || this.installed || framed) return null;
    if (this.prompt) return 'prompt';
    return this.ios ? 'steps' : null;
  }
  async install(showSteps) {
    if (this.prompt) {
      const p = this.prompt;
      this.prompt = null;
      p.prompt();
      try { await p.userChoice; } catch (e) { /* closed */ }
      this.onChange();
    } else if (this.ios) showSteps();
  }

  // ---- full screen
  get fullscreenElement() { return document.fullscreenElement ?? document.webkitFullscreenElement ?? null; }
  get canFullscreen() {
    const el = document.documentElement;
    return !this.standalone && !!(el.requestFullscreen || el.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? false);
  }
  async enterFullscreen() {
    const el = document.documentElement;
    if (!this.canFullscreen || this.fullscreenElement) return false;
    try {
      await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen());
      try { await screen.orientation?.lock?.('landscape'); } catch (e) { /* not on this device */ }
      return true;
    } catch (e) { return false; }
  }
  async toggleFullscreen() {
    if (!this.fullscreenElement) return this.enterFullscreen();
    try { await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch (e) { /* already out */ }
    return false;
  }
  // A phone or tablet in a browser tab: go full screen when the game starts, where the browser allows it.
  get wantsFullscreenOnStart() { return this.canFullscreen && matchMedia('(pointer: coarse)').matches; }

  // ---- keep the screen on while flying (a controller does not count as touching the phone)
  async keepAwake(on) {
    this.awake = on;
    try {
      if (on && !this.lock && navigator.wakeLock && !document.hidden) {
        this.lock = await navigator.wakeLock.request('screen');
        this.lock.addEventListener('release', () => { this.lock = null; });
      } else if (!on && this.lock) { const l = this.lock; this.lock = null; await l.release(); }
    } catch (e) { /* low battery mode, or not allowed */ }
  }

  // ---- a saved copy for offline play
  // files: everything the game may ask for later (sounds, icons). What the page has loaded so far is added to it.
  // More to keep, once the saved copy is under way: a list of files, two at a time, in the order given.
  async keepAlso(files) {
    try { const reg = framed ? null : await navigator.serviceWorker?.getRegistration(); if (!reg) return false; await navigator.serviceWorker.ready; (reg.active ?? navigator.serviceWorker.controller)?.postMessage({ type: 'keep', few: true, urls: files.map(f => new URL(f, location.href.split(/[?#]/)[0]).href) }); return true; } catch (e) { return false; }
  }
  async saveForOffline(files = []) {
    if (framed || !('serviceWorker' in navigator) || !isSecureContext) return false;
    try {
      await navigator.serviceWorker.register('sw.js');
      const reg = await navigator.serviceWorker.ready;
      try { await document.fonts.ready; } catch (e) { /* no matter */ }
      await new Promise(r => setTimeout(r, 2500));          // let the start screen's type and pictures arrive, so they are on the list
      const page = location.href.split(/[?#]/)[0];
      const loaded = performance.getEntriesByType('resource').map(e => e.name.split('#')[0]).filter(u => /^https?:/.test(u) && !/[?&](still|q)=/.test(u));
      const urls = [new URL('./', page).href, ...loaded, ...files.map(f => new URL(f, page).href)];
      // the typefaces come from another site's style sheet, and the browser does not list what that sheet fetched: read it for them
      for (const link of document.querySelectorAll('link[rel="stylesheet"][href^="http"]')) {
        try { const css = await (await fetch(link.href)).text(); for (const m of css.matchAll(/url\((https:[^)]+)\)/g)) urls.push(m[1]); } catch (e) { /* they are saved the next time they are used */ }
      }
      reg.active?.postMessage({ type: 'keep', urls });
      return true;
    } catch (e) { return false; }
  }
}

// The photographs (art/): most are fetched on the title and kept as they pass, but the deck's and the cliffs' only when somebody comes near them.
export const ART = ['jets-3', 'apron', 'boil', 'corrugated', 'crag', 'deck', 'desert-ground-2', 'desert-rills-2', 'delta-heads-2', 'delta-crowns', 'delta-roof-2', 'peaks-heads', 'peaks-rock', 'peaks-roof', 'foam-2', 'grass', 'gravel', 'plating', 'runway', 'smoke', 'soil-2', 'trees-4', 'wall', 'worn-hoarfell', 'brook-cleftmoor', 'brook-harrow', 'brook-kiln-head', 'brook-stonewake', 'pic-cold-morning', 'pic-long-swell-2', 'pic2-long-swell-2', 'pic-small-light-2', 'pic2-small-light-2', 'pic-white-silence', 'pic2-white-silence', 'pic-following-sea-2', 'pic2-following-sea-2', 'pic-icebreaker', 'pic2-icebreaker', 'pic-candle-bay', 'pic2-candle-bay', 'pic-lights-out-2', 'pic2-lights-out-2', 'pic-under-the-ice', 'pic2-under-the-ice', 'pic-the-cornice', 'pic2-the-cornice', 'pic-evensong-2', 'pic2-evensong-2', 'pic-hard-frost', 'pic-harrow-watch', 'pic-ironwake', 'pic-last-light', 'pic-long-arms', 'pic-long-shadows', 'pic-low-tide', 'pic-midnight-hold', 'pic-needles-eye', 'pic-nightwharf', 'pic-rival-daybreak', 'pic-rival-lamplighter', 'pic-rival-oldseven', 'pic-rival-tollgate', 'pic-salt-road', 'pic-slow-freight', 'pic-wasp-season', 'pic-sky-dawn', 'pic-sky-dusk', 'pic-sky-mist', 'pic-sky-night', 'pic-sky-noon', 'pic-sky-overcast', 'pic-sky-rainbow', 'pic-sky-storm', 'burst', 'burst-heat', 'hangar-light-2', 'pic-sky-front', 'pic2-cold-morning', 'pic2-hard-frost', 'pic2-harrow-watch', 'pic2-ironwake', 'pic2-last-light', 'pic2-long-arms', 'pic2-long-shadows', 'pic2-low-tide', 'pic2-midnight-hold', 'pic2-needles-eye', 'pic2-nightwharf', 'pic2-rival-daybreak', 'pic2-rival-lamplighter', 'pic2-rival-magpie', 'pic2-rival-oldseven', 'pic2-rival-tollgate', 'pic2-rival-wren', 'pic2-salt-road', 'pic2-sky-dawn', 'pic2-sky-dusk', 'pic2-sky-front', 'pic2-sky-mist', 'pic2-sky-night', 'pic2-sky-noon', 'pic2-sky-overcast', 'pic2-sky-rainbow', 'pic2-sky-storm', 'pic2-slow-freight', 'pic2-wasp-season', 'pic2-white-water'].map(f => `art/${f}.webp`);

// (and the pictures of the eight acts: photographed by tools/actfilm.chrome.mjs, painted by tools/actpaint.py for the countries still to come)
ART.push(...Object.values(WORN));      // (each country's worn land: src/areas/worn.js)
ART.push(...['home-2', 'north-2', 'desert-3', 'delta-3', 'peaks-3', 'fire-2', 'city-2', 'charter-2'].flatMap(k => [`art/pic-act-${k}.webp`, `art/pic2-act-${k}.webp`]));
// (and those of act three's ten missions: tools/desertpics.py)
ART.push(...['landfall-2', 'ninewells-2', 'dust-devil-2', 'red-stair-2', 'salt-and-glass-2', 'caravan-2', 'the-organ-2', 'tamar-by-night-2', 'the-quartermaster-2', 'old-patience-2'].flatMap(k => [`art/pic-${k}.webp`, `art/pic2-${k}.webp`]));
// (and those of act four's: tools/deltapics.py, the last by tools/deltaferry.mjs)
ART.push(...['brown-water-2', 'under-the-edge-2', 'cutgrass-2', 'the-teeth-2', 'sea-fire-2', 'stiltmarket-2', 'lantern-island-2', 'the-long-veil-2', 'firebreak-2', 'the-ferryman-2'].flatMap(k => [`art/pic-${k}.webp`, `art/pic2-${k}.webp`]));
// (and those of act five's: tools/peakspics.mjs, the last by tools/peakskeeper.mjs)
ART.push(...['above-the-weather-2', 'the-timetable-2', 'thin-air-2', 'the-bore-2', 'three-steps-2', 'the-flood-2', 'nine-bells-2', 'the-ropeway-2', 'last-train-down-2', 'the-stairkeeper-2'].flatMap(k => [`art/pic-${k}.webp`, `art/pic2-${k}.webp`]));
ART.push('art/fire-ground.webp', 'art/fire-crust.webp');      // (Smokeholm's ground and crust: tools of src/areas/fire-ground.js)
ART.push(...['black-sand-2', 'house-call-2', 'the-red-burn-2', 'follow-my-lights-2', 'born-at-noon-2', 'on-the-hour-2', 'the-curtain-2', 'dry-lightning-2', 'falling-weather-2', 'the-bellows-2'].flatMap(k => [`art/pic-${k}.webp`, `art/pic2-${k}.webp`]));
ART.push('art/city-fronts.webp', 'art/city-ground.webp', 'art/city-yards.webp');      // (Halcyon's fronts, streets and yards: src/areas/city-towers.js, city-ground.js)
// the ten of the seventh act (tools/act7pics.mjs)
ART.push(...['rush-hour-2', 'window-cleaners-2', 'founders-night-2', 'extension-cord-2', 'speed-limit-2', 'dont-wake-it-2', 'timber-2', 'candlepower-2', 'wide-load-2', 'the-crown-2'].flatMap(k => [`art/pic-${k}.webp`, `art/pic2-${k}.webp`]));
ART.push(...['front-door-2', 'overtime-2', 'junk-mail-2', 'tornado-watch-2', 'loose-change-2', 'class-reunion-2', 'hold-your-fire-2', 'wake-up-call-2', 'everybody-2', 'the-countinghouse-2'].flatMap(k => [`art/pic-${k}.webp`, `art/pic2-${k}.webp`]));          // (the eighth act's: tools/act8pics.mjs)
ART.push('art/charter-fronts.webp', 'art/charter-ground.webp', 'art/charter-ground-2.webp', 'art/charter-roof.webp', 'art/charter-trees.webp', 'art/charter-works.webp', 'art/plinth-8.webp');      // (the Charterlands' fields, woods, fronts and factory walls)
ART.push(...['home', 'north', 'desert', 'delta', 'peaks', 'fire', 'city', 'charter'].map(k => `art/night-${k}.webp`));      // (the eight evenings of the act's end: src/goodnight.js)

// (and the room the briefing table stands in, what one sees of it and what lights it: tools/bakeroom.mjs)
ART.push('art/brief-room.webp', 'art/brief-room-2.webp');

// The sounds kept for offline play, a lot at a time and never while somebody is flying: first what any flight needs, then the rest of the lines,
// and of the music only the tracks that have been heard (all of it is forty megabytes; sw.js plays another of its kind in place of one not kept).
// send(files) → a promise: was the saved copy asked? Its answer comes back through answered(). No page: tools/keepingtest.node.mjs runs it.
export class Keeping {
  constructor({ send, busy, clock = () => performance.now(), lot = 24 }) { this.send = send; this.flying = busy; this.clock = clock; this.lot = lot; this.list = []; this.known = new Set(); this.since = -1; this.rest = -1; }
  add(files) { for (const f of files) if (!this.known.has(f)) { this.known.add(f); this.list.push(f); } this.next(); }
  next() {
    if (!this.list.length || this.flying() || this.clock() < this.rest || (this.since >= 0 && this.clock() - this.since < 90000)) return;      // (no answer in a minute and a half: the worker was put to sleep; ask again)
    const lot = this.list.slice(0, this.lot); this.since = this.clock();
    this.send(lot).then(ok => { if (!ok) this._stop(); }, () => this._stop());
  }
  // The worker has finished a lot; `failed`: how many would not come. When most would not there is no connection: the same lot again, but not for a minute.
  answered({ kept = 0, failed = 0 } = {}) {
    if (this.since < 0) return;
    this.since = -1;
    if (failed > kept) { this.rest = this.clock() + 60000; return; }
    this.list.splice(0, this.lot); this.next();
  }
  _stop() { this.since = -1; this.list.length = 0; this.known.clear(); }
}
