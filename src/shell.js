// The page as an app: installing it to the Home Screen, running full screen, keeping the screen awake,
// and saving a copy of itself for when there is no signal.

const framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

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
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.prompt = e; this.onChange(); });
    addEventListener('appinstalled', () => { this.prompt = null; this.installed = true; this.onChange(); });
    for (const name of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(name, () => this.onChange());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.awake) this.keepAwake(true); });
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
