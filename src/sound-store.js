// What the sound keeps in memory (round 12). A clip on disc is small; ready to play it is ten times that, and an iPhone
// closes a page that holds too much. So: the bytes as they came down are kept for what may be wanted at any moment,
// and only what is in use, or was lately, is held ready to play. A ceiling on that; the one unused for longest goes first.
//   sfx     all their bytes are held (3 MB); the common ones stay ready (KEEP), the rest are made ready when something
//           says they are coming (Sound._foresee), or in the moment they are asked for (some ten thousandths of a second)
//   voice   bytes by pack (packOf): the fight's own from the start, a mission's from its briefing until the next one's
//   music   never here: it plays from audio elements, which read it as they go. Only the short stings are, one at a time.
// No page, no 3D: tools/soundweighttest.node.mjs runs it in plain Node, with the clips' real lengths.
import { SFX, VOICE, MUSIC } from './sounds.js';

export const CEILING = 44e6;          // bytes ready to play, all told (36 until round 37: a boss's fight in a country of its own uses more than was left beside the common ones, 20 MB, and made the same clips ready again and again)
const BASE = 'audio/';

// Always ready: what may be heard in any second of any flight, with no warning.
export const KEEP = ['ui-move', 'ui-back', 'burnerLoop', 'windLoop', 'buffetLoop', 'tearLoop', 'burner', 'burnerLight', 'burnerOff', 'gun', 'gunTail', 'launch', 'flare', 'hits', 'hit', 'boomA', 'boomB', 'debris',
  'switch', 'missilePass', 'flyby', 'graze', 'killTick', 'masterAlarm', 'breath', 'creak', 'sonicBoom', 'motorLight', 'brakeOut', 'rattle', 'ridge'];
// ...and what the cockpit shouts, with Sundial's "break": nothing may be late there
export const SHOUTS = ['bMissile', 'bPullUp', 'bStall', 'bTerrain', 'warn'];
// These have next to nothing above 8.5 kHz (measured: 28 dB and more under the whole). Made ready at half the rate they
// weigh half as much and sound the same. So do all voices: every radio here is cut at 3 kHz, the cockpit's own at 6.5.
export const DULL = new Set(['ui-move', 'ui-back', 'flybyHeavy', 'gateFlat', 'thunderFar', 'thunderNear', 'hullGroan', 'masterAlarm', 'fortressLoop', 'gorgeLoop', 'fuelBlast', 'boomFar', 'burnerLight', 'stormLoop', 'buffetLoop',
  'killTick', 'burner', 'burnerLoop', 'burnerOff', 'cabinLoop', 'boomB', 'bigBoom', 'gulls', 'hangarLoop', 'flyby', 'breathCalm', 'windLoop', 'engineLoop', 'engineOldLoop', 'creak', 'cloudLoop', 'breakUp', 'rockHit', 'medal', 'bombDrop',
  'yardLoop', 'valleySiren', 'tunnelLoop', 'trainLoop', 'ropewayLoop', 'ridgeLoop', 'railsSing', 'keeperTrain', 'quarryLoop', 'haltLoop', 'alpLoop', 'sandLoop', 'marketLoop', 'jungleLoop', 'jungleNightLoop', 'dunesLoop', 'flareLoop', 'harbourLoop', 'heliFar', 'airshipLoop',
  'bossDeath', 'bossHorn', 'bossGroan', 'keeperGun', 'keeperBrakes', 'keeperHorn', 'clocksStop', 'rockFall', 'damGroan', 'monkBell', 'steelBreaks', 'ropeCut', 'rockDoor', 'trainFar', 'trainWhistle', 'snowFall', 'glacierFall', 'coldWind', 'strikeNear', 'fortressFall', 'buoyBell', 'rotorLoop', 'squallHit', 'gustFront', 'rollOut', 'catapult', 'trap',
  'quadOutLoop', 'propfanLoop', 'propfanOutLoop', 'engineOutLoop', 'engineSmallLoop', 'brakeSqueal', 'bowSlam', 'shipBreak', 'gullsNear', 'deckCheer',      // (the second and third line: nothing to speak of above 10.5 kHz, measured: 24 dB and more under the whole)
  'fieldDay', 'fieldDusk', 'shedLoop', 'generatorLoop', 'pumpLoop', 'deckWind', 'islandLoop', 'bowWash', 'tugLoop', 'truckLoop', 'shipHorn', 'farJet', 'truckBy', 'domefall', 'tannoy', 'tannoyGo', 'tannoyHome', 'deckTannoy', 'deckShout', 'crewShout', 'hallNight', 'tableHum', 'tableWake', 'tableOff', 'uiStart', 'markFoe', 'markGoal'].flatMap(k => SFX[k]?.files ?? []));

// Which lines go together: a mission's ('m7', with its enemies' and friends' own lines), a rival's ('rvWren'), the
// fortress ('fw'), the cruiser ('cr'), the hideout ('uq'), the submarine ('sb'), the flight school ('sc'), the small talk ('ch'), the bosses' stage ('bs'), the airship ('ln') and the Ferryman ('fy'), the Stairkeeper ('sk'), the Bellows ('bw'), the Crown ('cn'), the Countinghouse ('ct'), what is said on the ground ('ground'), and the fight's own ('any').
const GROUND = /^(mEnd|prize|promoted|newPaint|medal|newJet|tryJet|upgrade|newWeapon|campaignMedal|firstFlight|pGold|pDone|pLate)/;
export function packOf(key) {
  let m;
  if ((m = /^[a-z](\d+)[A-Z]/.exec(key))) return 'm' + m[1];
  if ((m = /^rv[A-Z][a-z]+/.exec(key))) return m[0];
  if ((m = /^(fw|cr|uq|ch|sb|sc|bs|ln|fy|sk|bw|cn|ct)[A-Z]/.exec(key))) return m[1];
  return GROUND.test(key) ? 'ground' : 'any';
}
const filesOf = g => g.lines.flatMap(l => l.slice(1));
export const PACKS = {};              // pack → the files of its lines
for (const [key, g] of Object.entries(VOICE)) (PACKS[packOf(key)] ??= []).push(...filesOf(g));

// Effects of one country only (a mission's `area`): their bytes come with its briefing and go when another country is flown, so that nobody
// fetches the trains of the Highstair for a flight over the islands. A loop that is wanted without a briefing comes by itself (warm).
export const OF_LAND = {
  desert: ['sandLoop', 'flareLoop', 'dunesLoop'],
  delta: ['jungleLoop', 'jungleNightLoop', 'greatFallLoop', 'marketLoop', 'leafRainLoop'],
  peaks: ['ridgeLoop', 'alpLoop', 'yardLoop', 'stepLoop', 'ropewayLoop', 'blizzardLoop', 'haltLoop', 'quarryLoop', 'snowWalk', 'trainLoop', 'tunnelLoop', 'floodLoop', 'valleySiren', 'keeperTrain', 'railsSing', 'keeperClock',
    'gliderPass', 'cloudBurst', 'ropeCut', 'jackdaws', 'eagleCry', 'trainWhistle', 'trainCrash', 'steelBreaks', 'rockDoor', 'oldPhone', 'trainFar', 'damGroan', 'weightFall', 'sluiceOpen', 'crestBlast', 'keeperVents', 'bucketDown',
    'clocksStop', 'monkBell', 'rockFall', 'damBreak', 'keeperGun', 'keeperSlide', 'keeperHorn', 'keeperBrakes', 'bombClock'],
  charter: ['flakFarLoop', 'tornadoLoop', 'lineLoop', 'autumnLoop', 'payrollLoop', 'countTick', 'countFast', 'countHall', 'oldCityLoop', 'paperLoop', 'bigFightLoop', 'overtimeLoop', 'countStands', 'countZero', 'bellsAll', 'ironHorse', 'gateBursts', 'barrelsTurn', 'tornadoTouches', 'shiftWhistle', 'pubRadio', 'countKneels', 'countLeaf', 'fenceDown', 'countBell', 'countStep', 'countDrawer', 'countWheels', 'countTape', 'countSalvo', 'soundBarrier', 'coinBurst', 'villageCheer', 'hammerDown', 'clockBreaks', 'paperBurst', 'tornadoThrows', 'barnFlies', 'flakBattery', 'flakNear', 'flakOff', 'countBeads', 'couplingShot', 'gateLock', 'cowPasses', 'geeseBy', 'penSigns', 'sealDown', 'radioOff', 'countDoor', 'bellSour', 'pigeonsUp', 'countDing', 'bell1', 'bell2', 'bell3', 'bell4', 'bell5', 'bell6', 'bell7'],
  city: ['cityDayLoop', 'cityNightLoop', 'downpourLoop', 'crowdLoop', 'highWindLoop', 'fogHarborLoop', 'needleLoop', 'crownLoop', 'cordLoop', 'crawlerLoop', 'dustWallLoop', 'powerLoop', 'towCableLoop', 'hushLoop', 'potsAndPans', 'cityHorns', 'finale', 'towerFalls', 'crownDescends', 'crownDrowns', 'lightSnow', 'drawbridge', 'cityCheers', 'lightsOut', 'lightsOn', 'hushWave', 'beamOn', 'spireFalls', 'needleOff', 'towerGroan', 'fireworkBig', 'crowdCheer', 'mastSnaps', 'carrierHorn', 'riverWave', 'wallScrape', 'glassBursts', 'crawlerFalls', 'plugIn', 'rocketUp', 'raceGate', 'raceStart', 'underBridge', 'columnBlown', 'jarBreaks', 'flashlights', 'cableSnaps'],
  fire: ['lavaLoop', 'lakeLoop', 'steamLoop', 'ashLoop', 'mountainLoop', 'curtainLoop', 'foundryLoop', 'quayLoop', 'holmLoop', 'bellowsLoop', 'tongueLoop', 'lumpLoop', 'eruption', 'eruptionFar', 'rumbleUp', 'bombFall', 'bombHit',
    'bankBreaks', 'ironGate', 'seaJet', 'islandRise', 'seamOpens', 'staticBuilds', 'dryBolt', 'engineCough', 'heatWarn', 'heatTick', 'probeDrop', 'drumScratch', 'freighterHorn', 'birdsLeave', 'bellowsIn', 'bellowsShot', 'bellowsRise',
    'bellowsVoice', 'scaffoldsFall', 'lungBursts', 'bellowsSwallow', 'whiteColumn', 'lumpBreaks', 'lumpSplash', 'shipGroan', 'chainSnap', 'ringRoll', 'ringSplash', 'flareUp', 'thunderClose', 'steamPuff', 'jawsOpen', 'gullsUp'],
};
const LANDS = new Set(Object.values(OF_LAND).flat());
export const everywhere = name => !LANDS.has(name);

// Which packs a mission will want: those of the lines it names, a rival's own, and the great enemies it speaks of.
export function packsFor(mission) {
  const out = new Set(), seen = new Set();
  const look = (o, d) => {
    if (typeof o === 'string') { if (VOICE[o]) out.add(packOf(o)); }
    else if (o && typeof o === 'object' && !seen.has(o) && d < 9) {
      seen.add(o);
      for (const k in o) { if (k === 'fort' || k === 'fortress') out.add('fw').add('bs'); else if (k === 'cruiser') out.add('cr'); else if (k === 'hideout') out.add('uq'); else if (k === 'submarine' || k === 'boat') out.add('sb'); look(o[k], d + 1); }
    }
  };
  look(mission, 0);
  if (/^rival-/.test(mission?.id ?? '')) out.add('rv' + mission.id[6].toUpperCase() + mission.id.slice(7));
  if (mission?.id === 'evensong') out.add('ln').add('bs');
  if (/patience/.test(mission?.id ?? '')) out.add('bs');
  if (/ferryman/.test(mission?.id ?? '')) out.add('bs').add('fy');
  if (/stairkeeper|keeper/.test(mission?.id ?? '')) out.add('bs').add('sk');
  if (/the-bellows/.test(mission?.id ?? '')) out.add('bs').add('bw');
  if (/the-crown/.test(mission?.id ?? '')) out.add('bs').add('cn');
  if (/the-countinghouse/.test(mission?.id ?? '')) out.add('bs').add('ct');
  if (/the-countinghouse/.test(mission?.id ?? '')) out.add('bs').add('ct');
  out.delete('any'); out.delete('ground');
  return [...out].filter(p => PACKS[p]);
}

// For the copy kept on the device (sw.js; SMOOTH's): `now`, what a first flight with no signal needs; `later`, the rest of the
// effects and lines, one after another when nothing else is going on; `music`, by the kind of scene, a track when it has first been played.
export function offlineList() {
  const v = p => (PACKS[p] ?? []).map(f => `${BASE}voice/${f}.mp3`), m = k => (MUSIC[k] ? Object.values(MUSIC[k]) : []).map(t => `${BASE}music/${t[0]}.mp3`);
  const sfx = ok => Object.keys(SFX).filter(ok).flatMap(k => SFX[k].files.map(f => `${BASE}sfx/${f}.mp3`));      // (what sounds in one country only comes later: round 43)
  return { now: [...sfx(everywhere), ...v('any'), ...m('sting'), ...m('title'), ...m('fight').slice(0, 1)],
    later: [...Object.keys(PACKS).filter(p => p !== 'any').flatMap(v), ...sfx(k => !everywhere(k))], music: Object.fromEntries(Object.keys(MUSIC).map(k => [k, m(k)])) };
}

const FRESH = 6;          // seconds: what was asked for since then is wanted still
const WORDS = { sfx: new Map(), voice: new Map(), music: new Map() }, word = (kind, file) => { const id = kind + '/' + file; WORDS[kind].set(file, id); return id; };
const weight = b => (b.length ?? b.duration * 48000) * (b.numberOfChannels ?? 1) * 4;

export class SoundStore {
  // decode(bytes, dull) → a promise of an AudioBuffer (the bytes must be left as they are); onReady(kind, file, buffer)
  constructor({ decode, onReady, ceiling = CEILING, clock = () => performance.now() / 1000 }) {
    this.decode = decode; this.onReady = onReady; this.ceiling = ceiling; this.clock = clock;
    this.ready = { sfx: new Map(), voice: new Map(), music: new Map() };      // file → AudioBuffer
    this.bytes = new Map();            // 'kind/file' → as downloaded
    this.used = { sfx: new Map(), voice: new Map(), music: new Map() };      // file → when it was last asked for (a running number)
    this.kept = new Set();             // 'kind/file' that are never let go
    this.good = new Set();             // and of those the ones that never will be
    this.jobs = new Map(); this.coming = new Map();                 // being made ready; being fetched
    this.when = new Map(); this.heard = new Map(); this.size = new Map();                   // 'kind/file' → when it was last asked for, by the clock; when it was last played or needed; and what it weighs, once it has been made ready
    this.n = 0; this.total = 0; this.due = 0; this.most = 0; this.dropped = 0; this.waited = 0; this.made = 0;       // total: bytes ready to play now; due: wishes on their way; most: ever; waited: wishes there was no room for; made: bytes made ready so far, all told
  }

  // Ready to play this instant? Its buffer, else null.
  get(kind, file) {
    const b = this.ready[kind].get(file);
    if (b) { const id = WORDS[kind].get(file) ?? word(kind, file), t = this.clock(); this.used[kind].set(file, ++this.n); this.when.set(id, t); this.heard.set(id, t); }      // (twenty times a second for every loop that plays: no words are put together here)
    return b ?? null;
  }
  has(kind, file) { return this.ready[kind].has(file); }
  near(kind, file) { return this.bytes.has(kind + '/' + file); }      // here, if not ready: a moment's work

  // Its bytes, from memory or the network (`stay`: they are held from then on).
  async fetch(kind, file, stay = true) {
    const id = kind + '/' + file, have = this.bytes.get(id);
    if (have) return have;
    let job = this.coming.get(id);
    if (!job) {
      job = (async () => {
        const r = await fetch(`${BASE}${id}.mp3`);
        if (!r.ok) throw new Error('missing ' + id);
        return r.arrayBuffer();
      })();
      this.coming.set(id, job); job.catch(() => {}).then(() => this.coming.delete(id));
    }
    const b = await job;
    if (stay) this.bytes.set(id, b);
    return b;
  }

  // Made ready: a promise of its buffer.
  load(kind, file) {
    const have = this.get(kind, file), id = kind + '/' + file;
    if (have) return Promise.resolve(have);
    let job = this.jobs.get(id);
    if (!job) {
      job = (async () => {
        const b = await this.decode(await this.fetch(kind, file, kind !== 'music'), kind === 'voice' || (kind === 'sfx' && DULL.has(file)));
        const w = weight(b); this.size.set(id, w); this._room(w); this.made += w;
        this.ready[kind].set(file, b); this.used[kind].set(file, ++this.n); this.when.set(id, this.clock());
        this.total += w; this.most = Math.max(this.most, this.total);
        if (this.good.has(id)) this.bytes.delete(id);
        this.onReady?.(kind, file, b);
        return b;
      })();
      this.jobs.set(id, job); job.catch(() => {}).then(() => this.jobs.delete(id));
    }
    return job;
  }
  // Two ways to ask ahead. `need`: it is about to be heard (a line that waits its turn, a loop that should be sounding): room is made for it, whatever goes.
  // `warm`: a wish, it MAY be heard before long (asked again every second or two by whoever foresees it). A wish never pushes out what somebody else wished for a moment ago:
  // if there is no room without that, it waits. (It did, until round 37: where more was wished for than fits, over the desert, the delta and the Highstair, every clip pushed out the
  // next and was made ready again a second later, up to 36 MB of sound a second in the fight with the Stairkeeper, and an iPhone closed the page.) One that is ready goes to the end of the line of what may be let go.
  warm(kind, file) {
    const id = kind + '/' + file; if (this.ready[kind].has(file)) { this.used[kind].set(file, ++this.n); this.when.set(id, this.clock()); return true; }
    if (this.jobs.has(id)) return true; const w = this.size.get(id) ?? this._guess(id); if (!this._fits(w)) { this.waited++; return false; }
    this.due += w; const free = () => { this.due -= w; }; this.load(kind, file).then(free, free); return true;
  }
  need(kind, file) { const id = kind + '/' + file, t = this.clock(); this.when.set(id, t); this.heard.set(id, t); if (this.ready[kind].has(file)) this.used[kind].set(file, ++this.n); else if (!this.jobs.has(kind + '/' + file)) this.load(kind, file).catch(() => { /* it stays silent */ }); }
  // Is there room for so much, if only what nobody has asked for lately goes?
  _fits(w) { let free = this.ceiling - this.total - this.due - w; if (free >= 0) return true; const old = this.clock() - FRESH; for (const k in this.used) for (const f of this.used[k].keys()) { const id = k + '/' + f; if (this.kept.has(id) || (this.when.get(id) ?? -1e9) > old) continue; free += this.size.get(id) ?? 0; if (free >= 0) return true; } return false; }
  // What it will weigh, before it has been made ready once: these clips have some 12 to 16 KB a second
  _guess(id) { const b = this.bytes.get(id)?.byteLength; return b ? b / 14000 * 48000 * 4 : 8e5; }

  // The common ones: never let go (or, with `on` false, like any other again).
  // (`good`: for good. What such a one was made from is not wanted again: its bytes go)
  keep(kind, files, on = true, good = false) { for (const f of files) if (on) { this.kept.add(kind + '/' + f); if (good) { this.good.add(kind + '/' + f); if (this.has(kind, f)) this.bytes.delete(kind + '/' + f); } } else if (!this.good.has(kind + '/' + f)) this.kept.delete(kind + '/' + f); }

  // A pack's bytes, `at` a time; and let go of (what is playing goes on).
  async pack(name, at = 3) {
    const list = PACKS[name] ?? []; let i = 0;
    const go = async () => { while (i < list.length) { const f = list[i++]; if (this.good.has('voice/' + f) && this.has('voice', f)) continue; try { await this.fetch('voice', f); } catch (e) { /* asked for again when it is wanted */ } } };
    await Promise.all(Array.from({ length: at }, go));
  }
  unpack(name) { for (const f of PACKS[name] ?? []) { this.bytes.delete('voice/' + f); this._drop('voice', f); } }

  // The country that is flown next: its own effects' bytes, and no other country's.
  async land(id) {
    if (id === this.country) return; this.country = id;
    for (const [k, names] of Object.entries(OF_LAND)) if (k !== id) for (const n of names) for (const f of SFX[n]?.files ?? []) this.bytes.delete('sfx/' + f);
    const list = (OF_LAND[id] ?? []).flatMap(n => SFX[n]?.files ?? []); let i = 0;
    const go = async () => { while (i < list.length && this.country === id) { try { await this.fetch('sfx', list[i++]); } catch (e) { /* asked for again when it is wanted */ } } };
    await Promise.all([go(), go(), go()]);
  }

  _drop(kind, file) {
    const b = this.ready[kind].get(file);
    if (!b || this.kept.has(kind + '/' + file)) return;
    this.ready[kind].delete(file); this.used[kind].delete(file); this.total -= weight(b); this.dropped++;
  }
  // (the one that was heard, or needed, longest ago goes first; to have been wished for a moment ago counts as heard twelve seconds ago)
  _room(need) {
    while (this.total + need > this.ceiling) {
      let kind = null, old = null, at = Infinity, m = Infinity;
      for (const k in this.used) for (const [f, n] of this.used[k]) { const id = k + '/' + f; if (this.kept.has(id)) continue; const t = Math.max(this.heard.get(id) ?? -1e9, (this.when.get(id) ?? -1e9) - 12); if (t < at || t === at && n < m) { at = t; m = n; kind = k; old = f; } }
      if (!old) return;
      this._drop(kind, old);
    }
  }
  // Let go of all that is not kept (the hangar is open: its showroom wants the memory more).
  trim() { for (const k in this.ready) for (const f of [...this.ready[k].keys()]) this._drop(k, f); }
  // for the checks, in megabytes: { ready, most, bytes, dropped }
  weigh() { let b = 0; for (const x of this.bytes.values()) b += x.byteLength; return { ready: +(this.total / 1e6).toFixed(1), most: +(this.most / 1e6).toFixed(1), bytes: +(b / 1e6).toFixed(1), dropped: this.dropped, waited: this.waited, made: +(this.made / 1e6).toFixed(1) }; }
}
