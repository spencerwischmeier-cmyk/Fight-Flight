// The game's sounds: which files there are, how loud each plays, and what each radio line says.
// Written by the audio build script from the raw recordings; the clips themselves are in audio/.

// one-shot effects, in audio/sfx/. Each name has a few takes so repeats do not sound identical.
export const SFX = {
  boomA: { gain: 1.0, files: ["booma-1", "booma-2", "booma-3"] },
  boomB: { gain: 1.0, files: ["boomb-1", "boomb-2", "boomb-3"] },
  launch: { gain: 0.85, files: ["launch-1", "launch-2", "launch-3"] },
  pass: { gain: 0.8, files: ["pass-1", "pass-2", "pass-3"] },
  gun: { gain: 0.6, files: ["gun-1"] },
  hits: { gain: 0.55, files: ["hits-1", "hits-2", "hits-3"] },
  flare: { gain: 0.6, files: ["flare-1", "flare-2"] },
  hit: { gain: 1.0, files: ["hit-1", "hit-2", "hit-3"] },
  burner: { gain: 0.6, files: ["burner-1", "burner-2"] },
  flyby: { gain: 0.9, files: ["flyby-1", "flyby-2", "flyby-3"] },
  rockets: { gain: 0.8, files: ["rockets-1", "rockets-2"] },
  launchBig: { gain: 0.9, files: ["launchbig-1", "launchbig-2"] },
  switch: { gain: 0.5, files: ["switch-1", "switch-2"] },
  medal: { gain: 0.5, files: ["medal-1", "medal-2"] },
  buy: { gain: 0.5, files: ["buy-1"] },
  "ui-move": { gain: 0.35, files: ["ui-move-1"] },
  "ui-back": { gain: 0.35, files: ["ui-back-1"] },
  shipGun: { gain: 0.7, files: ["shipgun-1"] },
  shipSink: { gain: 0.8, files: ["shipsink-1"] },
  card: { gain: 0.4, files: ["card-1"] },
  fuelBlast: { gain: 1.0, files: ["fuelblast-1"] },
  creak: { gain: 0.5, files: ["creak-1"] },
  brakeOut: { gain: 0.6, files: ["brakeout-1"] },
  rattle: { gain: 0.45, files: ["rattle-1", "rattle-2"] },
  breakUp: { gain: 0.95, files: ["breakup-1"] },
  motorLight: { gain: 0.7, files: ["motorlight-1"] },
  engineSmallLoop: { gain: 0.5, files: ["enginesmallloop-1"], loop: true },
  windLoop: { gain: 0.5, files: ["windloop-1"], loop: true },
  burnerLoop: { gain: 0.6, files: ["burnerloop-1"], loop: true },
  engineOutLoop: { gain: 0.6, files: ["engineoutloop-1"], loop: true },
  engineLoop: { gain: 0.5, files: ["engineloop-1"], loop: true },
  engineOldLoop: { gain: 0.5, files: ["engineoldloop-1"], loop: true },
  gate: { gain: 0.45, files: ["gate-1"] },
  gateFlat: { gain: 0.4, files: ["gateflat-1"] },
  gunHeavy: { gain: 0.6, files: ["gunheavy-1"] },
  engineSmallOutLoop: { gain: 0.6, files: ["enginesmalloutloop-1"], loop: true },
  engineOldOutLoop: { gain: 0.6, files: ["engineoldoutloop-1"], loop: true },
  gearUp: { gain: 0.5, files: ["gearup-1"] },
  thunderNear: { gain: 0.8, files: ["thundernear-1"] },
  thunderFar: { gain: 0.6, files: ["thunderfar-1", "thunderfar-2"] },
  bigBoom: { gain: 0.85, files: ["bigboom-1", "bigboom-2"] },
  hullGroan: { gain: 0.7, files: ["hullgroan-1"] },
  rainLoop: { gain: 0.5, files: ["rainloop-1"], loop: true },
  stormLoop: { gain: 0.5, files: ["stormloop-1"], loop: true },
  fortressLoop: { gain: 0.6, files: ["fortressloop-1"], loop: true },
  fortressFall: { gain: 0.9, files: ["fortressfall-1"] },
  beamStart: { gain: 0.75, files: ["beamstart-1"] },
  bombDrop: { gain: 0.7, files: ["bombdrop-1"] },
  waterfall: { gain: 0.8, files: ["waterfall-1"], loop: true },
  boomFar: { gain: 0.7, files: ["boomfar-1", "boomfar-2"] },
  debris: { gain: 0.55, files: ["debris-1", "debris-2"] },
  gunTail: { gain: 0.45, files: ["guntail-1", "guntail-2"] },
  ridge: { gain: 0.7, files: ["ridge-1", "ridge-2"] },
  breathCalm: { gain: 0.4, files: ["breathcalm-1", "breathcalm-2"] },
  flak: { gain: 0.9, files: ["flak-1", "flak-2", "flak-3"] },
  missilePass: { gain: 0.6, files: ["missilepass-1", "missilepass-2", "missilepass-3"] },
  scrape: { gain: 0.8, files: ["scrape-1", "scrape-2", "scrape-3"] },
  breath: { gain: 0.5, files: ["breath-1", "breath-2", "breath-3", "breath-4"] },
  burnerOff: { gain: 0.7, files: ["burneroff-1"] },
  flybyHeavy: { gain: 0.8, files: ["flybyheavy-1"] },
  burnerLight: { gain: 0.7, files: ["burnerlight-1", "burnerlight-2"] },
  graze: { gain: 0.8, files: ["graze-1", "graze-2"] },
  sonicBoom: { gain: 0.9, files: ["sonicboom-1", "sonicboom-2"] },
  skim: { gain: 0.9, files: ["skim-1", "skim-2"] },
  gulls: { gain: 0.4, files: ["gulls-1"] },
  killTick: { gain: 0.5, files: ["killtick-1"] },
  masterAlarm: { gain: 0.55, files: ["masteralarm-1"] },
  cabinLoop: { gain: 0.35, files: ["cabinloop-1"], loop: true },
  buffetLoop: { gain: 0.6, files: ["buffetloop-1"], loop: true },
  tearLoop: { gain: 0.5, files: ["tearloop-1"], loop: true },
  sprayLoop: { gain: 0.6, files: ["sprayloop-1"], loop: true },
  gorgeLoop: { gain: 0.6, files: ["gorgeloop-1"], loop: true },
  hangarLoop: { gain: 0.35, files: ["hangarloop-1"], loop: true },
  bayDoor: { gain: 0.6, files: ["baydoor-1"] },
  rockHit: { gain: 0.95, files: ["rockhit-1"] },
  cloudLoop: { gain: 0.5, files: ["cloudloop-1"], loop: true },
  gearDown: { gain: 0.7, files: ["geardown-1"] },
  gates: { gain: 0.9, files: ["gates-1"] },
  eject: { gain: 0.85, files: ["eject-1"] },
  gustFront: { gain: 0.8, files: ["gustfront-1"] },
  wells: { gain: 0.8, files: ["wells-1"] },
  splashBig: { gain: 0.9, files: ["splashbig-1"] },
  tankDrop: { gain: 0.5, files: ["tankdrop-1"] },
  rollOut: { gain: 0.5, files: ["rollout-1"], loop: true },
  rotorLoop: { gain: 0.6, files: ["rotorloop-1"], loop: true },
  coldWind: { gain: 0.4, files: ["coldwind-1"], loop: true },
  touchDown: { gain: 0.85, files: ["touchdown-1", "touchdown-2"] },
  catapult: { gain: 0.9, files: ["catapult-1"] },
  trap: { gain: 0.95, files: ["trap-1"] },
  deckClunk: { gain: 0.7, files: ["deckclunk-1"] },
  heliCrash: { gain: 0.9, files: ["helicrash-1"] },
  tannoyGo: { gain: 0.55, files: ["tannoygo-1"] },
  tannoyHome: { gain: 0.55, files: ["tannoyhome-1"] },
  tannoy: { gain: 0.5, files: ["tannoy-1", "tannoy-2", "tannoy-3", "tannoy-4"] },
  deckTannoy: { gain: 0.6, files: ["decktannoy-1", "decktannoy-2", "decktannoy-3"] },
  deckShout: { gain: 0.5, files: ["deckshout-1", "deckshout-2", "deckshout-3", "deckshout-4"] },
  crewShout: { gain: 0.45, files: ["crewshout-1", "crewshout-2", "crewshout-3", "crewshout-4"] },
  generatorLoop: { gain: 0.5, files: ["generatorloop-1"], loop: true },
  fieldDusk: { gain: 0.4, files: ["fielddusk-1"], loop: true },
  fieldDay: { gain: 0.4, files: ["fieldday-1"], loop: true },
  deckWind: { gain: 0.5, files: ["deckwind-1"], loop: true },
  islandLoop: { gain: 0.45, files: ["islandloop-1"], loop: true },
  bowWash: { gain: 0.5, files: ["bowwash-1"], loop: true },
  shedLoop: { gain: 0.4, files: ["shedloop-1"], loop: true },
  truckLoop: { gain: 0.5, files: ["truckloop-1"], loop: true },
  tugLoop: { gain: 0.5, files: ["tugloop-1"], loop: true },
  pumpLoop: { gain: 0.4, files: ["pumploop-1"], loop: true },
  wireBack: { gain: 0.65, files: ["wireback-1"] },
  shipHorn: { gain: 0.7, files: ["shiphorn-1"] },
  domefall: { gain: 0.9, files: ["domefall-1"] },
  crewCheer: { gain: 0.5, files: ["crewcheer-1", "crewcheer-2"] },
  deckCheer: { gain: 0.5, files: ["deckcheer-1"] },
  flagRope: { gain: 0.35, files: ["flagrope-1", "flagrope-2"] },
  gullsNear: { gain: 0.4, files: ["gullsnear-1", "gullsnear-2"] },
  toolDrop: { gain: 0.4, files: ["tooldrop-1", "tooldrop-2", "tooldrop-3", "tooldrop-4"] },
  chainDrag: { gain: 0.45, files: ["chaindrag-1", "chaindrag-2", "chaindrag-3"] },
  canopyMotor: { gain: 0.5, files: ["canopymotor-1"] },
  deckHorn: { gain: 0.6, files: ["deckhorn-1"] },
  truckBy: { gain: 0.5, files: ["truckby-1", "truckby-2"] },
  farJet: { gain: 0.5, files: ["farjet-1", "farjet-2"] },
  propfanLoop: { gain: 0.5, files: ["propfanloop-1"], loop: true },
  propfanOutLoop: { gain: 0.6, files: ["propfanoutloop-1"], loop: true },
  quadOutLoop: { gain: 0.6, files: ["quadoutloop-1"], loop: true },
  catTrack: { gain: 0.7, files: ["cattrack-1"] },
  brakeSqueal: { gain: 0.4, files: ["brakesqueal-1"] },
  hookScrape: { gain: 0.6, files: ["hookscrape-1"] },
  propfanStart: { gain: 0.6, files: ["propfanstart-1"] },
  catSteam: { gain: 0.7, files: ["catsteam-1", "catsteam-2"] },
  heliFar: { gain: 0.5, files: ["helifar-1"], loop: true },
  harbourLoop: { gain: 0.45, files: ["harbourloop-1"], loop: true },
  lampStrike: { gain: 0.6, files: ["lampstrike-1"] },
  wingFold: { gain: 0.6, files: ["wingfold-1"] },
  buoyBell: { gain: 0.5, files: ["buoybell-1"] },
  squallHit: { gain: 0.6, files: ["squallhit-1"] },
  shipBreak: { gain: 0.7, files: ["shipbreak-1"] },
  towerFall: { gain: 0.65, files: ["towerfall-1"] },
  bowSlam: { gain: 0.55, files: ["bowslam-1"] },
  uiOpen: { gain: 0.45, files: ["uiopen-1"] },
  uiNext: { gain: 0.4, files: ["uinext-1"] },
  uiLaunch: { gain: 0.65, files: ["uilaunch-1"] },
  uiStamp: { gain: 0.7, files: ["uistamp-1"] },
  tableWake: { gain: 0.6, files: ["tablewake-1"] },
  tableOff: { gain: 0.5, files: ["tableoff-1"] },
  markFriend: { gain: 0.4, files: ["markfriend-1"] },
  tableScan: { gain: 0.35, files: ["tablescan-1"] },
  tableHit: { gain: 0.45, files: ["tablehit-1"] },
  tableHum: { gain: 0.4, files: ["tablehum-1"], loop: true },
  hallNight: { gain: 0.45, files: ["hallnight-1"], loop: true },
  uiCount: { gain: 0.35, files: ["uicount-1"] },
  uiWon: { gain: 0.55, files: ["uiwon-1"] },
  snapTurn: { gain: 0.9, files: ["snapturn-1"] },
  cloudIn: { gain: 0.5, files: ["cloudin-1"] },
  uiStart: { gain: 0.6, files: ["uistart-b1"] },
  markFoe: { gain: 0.4, files: ["markfoe-b1"] },
  markGoal: { gain: 0.45, files: ["markgoal-b1"] },
  mineDrop: { gain: 0.8, files: ["minedrop-1"] },
  skimmerBy: { gain: 0.9, files: ["skimmerby-1"] },
  rideLoop: { gain: 0.6, files: ["rideloop-1"], loop: true },
  hallRain: { gain: 0.35, files: ["hallrain-1"], loop: true },
  nearMiss: { gain: 0.95, files: ["nearmiss-1"] },
  tableDive: { gain: 0.45, files: ["tabledive-1"] },
  strikeNear: { gain: 1.0, files: ["strikenear-1"] },
  bossHorn: { gain: 0.95, files: ["bosshorn-1", "bosshorn-2"] },
  bossGroan: { gain: 0.85, files: ["bossgroan-1", "bossgroan-2"] },
  bossCharge: { gain: 0.9, files: ["bosscharge-1", "bosscharge-2"] },
  bossBlast: { gain: 1.0, files: ["bossblast-1", "bossblast-2"] },
  bossTear: { gain: 0.95, files: ["bosstear-1", "bosstear-2"] },
  bossDeath: { gain: 1.0, files: ["bossdeath-1", "bossdeath-2"] },
  airshipLoop: { gain: 0.7, files: ["airshiploop-1"], loop: true },
  tracksLoop: { gain: 0.75, files: ["tracksloop-1"], loop: true },
  snowFall: { gain: 1.0, files: ["snowfall-1", "snowfall-2"] },
  jungleLoop: { gain: 0.6, files: ["jungleloop-1"], loop: true },
  jungleNightLoop: { gain: 0.6, files: ["junglenightloop-1"], loop: true },
  greatFallLoop: { gain: 0.9, files: ["greatfallloop-1"], loop: true },
  marketLoop: { gain: 0.55, files: ["marketloop-1"], loop: true },
  leafRainLoop: { gain: 0.7, files: ["leafrainloop-1"], loop: true },
  ridgeLoop: { gain: 0.55, files: ["ridgeloop-1"], loop: true },
  alpLoop: { gain: 0.55, files: ["alploop-1"], loop: true },
  yardLoop: { gain: 0.6, files: ["yardloop-1"], loop: true },
  stepLoop: { gain: 0.8, files: ["steploop-1"], loop: true },
  ropewayLoop: { gain: 0.6, files: ["ropewayloop-1"], loop: true },
  blizzardLoop: { gain: 0.7, files: ["blizzardloop-1"], loop: true },
  haltLoop: { gain: 0.5, files: ["haltloop-1"], loop: true },
  quarryLoop: { gain: 0.55, files: ["quarryloop-1"], loop: true },
  snowWalk: { gain: 0.6, files: ["snowwalk-1"], loop: true },
  trainLoop: { gain: 0.8, files: ["trainloop-1"], loop: true },
  tunnelLoop: { gain: 0.8, files: ["tunnelloop-1"], loop: true },
  floodLoop: { gain: 1.0, files: ["floodloop-1"], loop: true },
  valleySiren: { gain: 0.7, files: ["valleysiren-1"], loop: true },
  keeperTrain: { gain: 1.0, files: ["keepertrain-1"], loop: true },
  railsSing: { gain: 0.7, files: ["railssing-1"], loop: true },
  keeperClock: { gain: 0.7, files: ["keeperclock-1"], loop: true },
  gliderPass: { gain: 0.8, files: ["gliderpass-1"] },
  cloudBurst: { gain: 0.8, files: ["cloudburst-1"] },
  ropeCut: { gain: 0.9, files: ["ropecut-2"] },
  jackdaws: { gain: 0.5, files: ["jackdaws-1"] },
  eagleCry: { gain: 0.5, files: ["eaglecry-1"] },
  trainWhistle: { gain: 0.8, files: ["trainwhistle-1"] },
  trainCrash: { gain: 0.95, files: ["traincrash-1"] },
  steelBreaks: { gain: 0.95, files: ["steelbreaks-1"] },
  rockDoor: { gain: 0.95, files: ["rockdoor-1"] },
  oldPhone: { gain: 0.6, files: ["oldphone-1"] },
  trainFar: { gain: 0.6, files: ["trainfar-1"] },
  damGroan: { gain: 0.85, files: ["damgroan-2"] },
  weightFall: { gain: 0.9, files: ["weightfall-1"] },
  sluiceOpen: { gain: 0.85, files: ["sluiceopen-1"] },
  crestBlast: { gain: 0.95, files: ["crestblast-1"] },
  keeperVents: { gain: 0.85, files: ["keepervents-2"] },
  bucketDown: { gain: 0.95, files: ["bucketdown-1"] },
  clocksStop: { gain: 0.8, files: ["clocksstop-1"] },
  monkBell: { gain: 0.85, files: ["monkbell-1"] },
  rockFall: { gain: 0.9, files: ["rockfall-1"] },
  damBreak: { gain: 1.0, files: ["dambreak-2"] },
  keeperGun: { gain: 1.0, files: ["keepergun-2"] },
  keeperSlide: { gain: 1.0, files: ["keeperslide-1"] },
  keeperHorn: { gain: 1.0, files: ["keeperhorn-1"] },
  keeperBrakes: { gain: 0.95, files: ["keeperbrakes-1"] },
  bombClock: { gain: 0.7, files: ["bombclock-1"] },
  sandLoop: { gain: 0.7, files: ["sandloop-1"], loop: true },
  flareLoop: { gain: 0.6, files: ["flareloop-1"], loop: true },
  dunesLoop: { gain: 0.5, files: ["dunesloop-1"], loop: true },
  iceFall: { gain: 0.8, files: ["icefall-1"] },
  glacierFall: { gain: 1.0, files: ["glacierfall-1", "glacierfall-2"] },
};

// who is speaking, as shown beside the words on screen
export const WHO = { awacs: 'Sundial', enemy: 'Enemy pilot', jet: '' };

// radio and cockpit lines, in audio/voice/. Each line: the words, then its takes.
export const VOICE = {
  start: { who: 'awacs', lines: [
    ["Ember One, this is Sundial. Bandits inbound. You are cleared to engage.", "start-1a", "start-1b"],
    ["Sundial to Ember One. Weapons free. Good hunting.", "start-2a", "start-2b"],
  ] },
  wave: { who: 'awacs', lines: [
    ["New contacts on scope. Bandits inbound, twelve o'clock.", "wave-1a", "wave-1b"],
    ["Heads up, Ember. Another wave, dead ahead.", "wave-2a", "wave-2b"],
    ["More bandits on radar, closing fast.", "wave-3a", "wave-3b"],
    ["New group inbound, Ember. Get your nose on them.", "wave-4a"],
    ["They are not finished yet. More of them, coming in fast.", "wave-5a"],
  ] },
  clear: { who: 'awacs', lines: [
    ["Scope is clear. Nice work, Ember.", "clear-1a", "clear-1b"],
    ["That's all of them. Stay sharp.", "clear-2a", "clear-2b"],
    ["Wave cleared. Catch your breath.", "clear-3a", "clear-3b"],
    ["Sky is yours, Ember. Take a breath.", "clear-4a"],
  ] },
  kill: { who: 'awacs', lines: [
    ["Splash one!", "kill-1a", "kill-1b"],
    ["Bandit down.", "kill-2a", "kill-2b"],
    ["Good kill, good kill.", "kill-3a", "kill-3b"],
    ["Target destroyed.", "kill-4a", "kill-4b"],
    ["That's a confirmed kill.", "kill-5a", "kill-5b"],
    ["That one is going down!", "kill-6a"],
    ["Clean hit. He is out of it.", "kill-7a"],
  ] },
  gunkill: { who: 'awacs', lines: [
    ["Guns kill. Nice shooting.", "gunkill-1a", "gunkill-1b"],
  ] },
  miss: { who: 'awacs', lines: [
    ["Missile missed.", "miss-1a", "miss-1b"],
    ["No hit. Line him up again.", "miss-2a", "miss-2b"],
  ] },
  warn: { who: 'awacs', lines: [
    ["Missile! Missile! Break, break!", "warn-1a", "warn-1b"],
    ["Ember, missile on you! Evade!", "warn-2a", "warn-2b"],
    ["Missile inbound! Flares, now!", "warn-3a", "warn-3b"],
    ["Break now, Ember! Hard turn!", "warn-4a"],
    ["It is on you! Turn across it!", "warn-5a"],
  ] },
  evade: { who: 'awacs', lines: [
    ["Missile evaded.", "evade-1a", "evade-1b"],
    ["You shook it. Nice flying.", "evade-2a", "evade-2b"],
    ["It went wide. Keep going.", "evade-3a"],
    ["Lost it. Good turn, Ember.", "evade-4a"],
  ] },
  hit: { who: 'awacs', lines: [
    ["Ember One, you're hit!", "hit-1a", "hit-1b"],
    ["You're taking damage. Get out of there!", "hit-2a", "hit-2b"],
    ["That was a hit. Can you still fly?", "hit-3a"],
  ] },
  critical: { who: 'awacs', lines: [
    ["Ember, one more hit and you're done.", "critical-1a", "critical-1b"],
  ] },
  down: { who: 'awacs', lines: [
    ["Ember One is down! Ember, respond!", "down-1a", "down-1b"],
    ["We just lost Ember One.", "down-2a", "down-2b"],
  ] },
  back: { who: 'awacs', lines: [
    ["Ember One, good to have you back.", "back-1a", "back-1b"],
    ["You're back in the fight. Make it count.", "back-2a", "back-2b"],
  ] },
  six: { who: 'awacs', lines: [
    ["Bandit on your six!", "six-1a", "six-1b"],
    ["Check six! He's right behind you.", "six-2a", "six-2b"],
    ["He is lining you up. Do not fly straight.", "six-3a"],
  ] },
  last: { who: 'awacs', lines: [
    ["One bandit left. Finish it.", "last-1a", "last-1b"],
  ] },
  cloud: { who: 'awacs', lines: [
    ["He's hiding in the clouds. No lock.", "cloud-1a", "cloud-1b"],
  ] },
  slow: { who: 'awacs', lines: [
    ["Watch your airspeed, Ember.", "slow-1a", "slow-1b"],
  ] },
  eEngage: { who: 'enemy', lines: [
    ["There he is. All units, engage!", "eengage-1a", "eengage-1b"],
    ["Target sighted. Take him down.", "eengage-2a", "eengage-2b"],
    ["That is Ember One. It has to be.", "eengage-3a"],
  ] },
  eLock: { who: 'enemy', lines: [
    ["He's locked onto me!", "elock-1a", "elock-1b"],
    ["I can't shake him!", "elock-2a", "elock-2b"],
    ["He is right behind me! Somebody help!", "elock-3a"],
    ["Break left! Break left!", "elock-4a"],
  ] },
  eHit: { who: 'enemy', lines: [
    ["I'm hit! I'm hit!", "ehit-1a", "ehit-1b"],
    ["Taking damage!", "ehit-2a", "ehit-2b"],
    ["We lost another one! Who is this?", "ehit-3a"],
  ] },
  eDown: { who: 'enemy', lines: [
    ["I'm going down! Ejecting!", "edown-1a", "edown-1b"],
    ["Mayday! Mayday!", "edown-2a", "edown-2b"],
    ["Engine is gone! I am losing it!", "edown-3a"],
  ] },
  eFox: { who: 'enemy', lines: [
    ["Fox two!", "efox-1a", "efox-1b"],
    ["Missile away!", "efox-2a", "efox-2b"],
    ["Missile gone. Run if you can.", "efox-3a"],
  ] },
  eKill: { who: 'enemy', lines: [
    ["Got him! Scratch one.", "ekill-1a", "ekill-1b"],
  ] },
  eTaunt: { who: 'enemy', lines: [
    ["He's only one plane. Stay on him!", "etaunt-1a", "etaunt-1b"],
    ["Forget the others. Get that one!", "etaunt-2a"],
  ] },
  eFast: { who: 'enemy', lines: [
    ["He's too fast!", "efast-1a", "efast-1b"],
    ["He turned inside me. How did he do that?", "efast-2a"],
  ] },
  bMissile: { who: 'jet', lines: [
    ["Missile. Missile.", "bmissile-1a"],
  ] },
  bPullUp: { who: 'jet', lines: [
    ["Pull up. Pull up.", "bpullup-1a"],
  ] },
  bStall: { who: 'jet', lines: [
    ["Stall. Stall.", "bstall-1a"],
  ] },
  bAltitude: { who: 'jet', lines: [
    ["Altitude. Altitude.", "baltitude-1a"],
  ] },
  bDamage: { who: 'jet', lines: [
    ["Warning. Damage critical.", "bdamage-1a"],
  ] },
  bFlares: { who: 'jet', lines: [
    ["Flares depleted.", "bflares-1a"],
  ] },
  bOverG: { who: 'jet', lines: [
    ["Over G. Over G.", "boverg-1a"],
  ] },
  mWin: { who: 'awacs', lines: [
    ["Mission accomplished. Outstanding flying, Ember One.", "mwin-1a"],
    ["That's the mission. Well done. Come on home.", "mwin-2a"],
  ] },
  mLose: { who: 'awacs', lines: [
    ["Mission failed. Break off and return to base.", "mlose-1a"],
    ["We've lost this one. Pull out, Ember One.", "mlose-2a"],
  ] },
  mObjective: { who: 'awacs', lines: [
    ["Objective complete.", "mobjective-1a"],
    ["That's one objective down. Keep going.", "mobjective-2a"],
    ["Good work. On to the next.", "mobjective-3a"],
  ] },
  mNext: { who: 'awacs', lines: [
    ["New orders coming through. Stand by.", "mnext-1a"],
    ["Stay on station. More contacts inbound.", "mnext-2a"],
  ] },
  mTime: { who: 'awacs', lines: [
    ["The clock is running, Ember One. Pick it up.", "mtime-1a"],
  ] },
  mMinute: { who: 'awacs', lines: [
    ["One minute left. Finish it.", "mminute-1a"],
  ] },
  mLastLife: { who: 'awacs', lines: [
    ["No more spare jets, Ember One. Do not get shot down again.", "mlastlife-1a"],
  ] },
  mHalf: { who: 'awacs', lines: [
    ["Halfway there. Keep it up.", "mhalf-1a"],
  ] },
  mFlawless: { who: 'awacs', lines: [
    ["Flawless, Ember One. Absolutely flawless.", "mflawless-1a"],
  ] },
  mAces: { who: 'awacs', lines: [
    ["Those are aces, Ember One. Don't let them get behind you.", "maces-1a"],
    ["Ace flight inbound. Watch yourself.", "maces-2a"],
  ] },
  mHeavy: { who: 'awacs', lines: [
    ["Heavy bombers on scope. Do not let them through.", "mheavy-1a"],
    ["Bombers inbound. Stop them before they reach the island.", "mheavy-2a"],
  ] },
  mDrones: { who: 'awacs', lines: [
    ["Drone swarm, dead ahead. There are a lot of them.", "mdrones-1a"],
    ["Unmanned contacts, closing fast.", "mdrones-2a"],
  ] },
  mShips: { who: 'awacs', lines: [
    ["Enemy ships on the surface. Watch for their guns.", "mships-1a"],
    ["Surface group ahead. Go in low and fast.", "mships-2a"],
  ] },
  mLeak: { who: 'awacs', lines: [
    ["One got through! Don't let another.", "mleak-1a"],
    ["A bomber is through the line!", "mleak-2a"],
  ] },
  mGround: { who: 'awacs', lines: [
    ["Ground fire ahead. Stay unpredictable.", "mground-1a"],
  ] },
  mTargets: { who: 'awacs', lines: [
    ["Targets on the island. Take them out.", "mtargets-1a"],
  ] },
  mProtect: { who: 'awacs', lines: [
    ["Friendlies are under attack. Cover them!", "mprotect-1a"],
    ["They're hitting our people. Get in there!", "mprotect-2a"],
  ] },
  eAce: { who: 'enemy', lines: [
    ["So you're the one they call Ember.", "eace-1a"],
    ["You fly well. It won't save you.", "eace-2a"],
    ["Let's see what you've really got.", "eace-3a"],
  ] },
  eAceDown: { who: 'enemy', lines: [
    ["Impossible. Not like this!", "eacedown-1a"],
    ["He's better than they said.", "eacedown-2a"],
  ] },
  bSpecial: { who: 'jet', lines: [
    ["Special weapon ready.", "bspecial-1a"],
  ] },
  bEmpty: { who: 'jet', lines: [
    ["Special weapon empty.", "bempty-1a"],
  ] },
  bTerrain: { who: 'jet', lines: [
    ["Terrain. Terrain. Pull up.", "bterrain-1a"],
  ] },
  bRange: { who: 'jet', lines: [
    ["Out of range.", "brange-1a"],
  ] },
  bMulti: { who: 'jet', lines: [
    ["Multiple lock.", "bmulti-1a"],
  ] },
  medal: { who: 'awacs', lines: [
    ["That one goes on your record, Ember One.", "medal-1a"],
  ] },
  newPaint: { who: 'awacs', lines: [
    ["New colours, Ember One. Looking sharp.", "newpaint-1a"],
  ] },
  mScouts: { who: 'awacs', lines: [
    ["Two scouts ahead of the main flight. Take them first.", "mscouts-1a"],
  ] },
  mRaiders: { who: 'awacs', lines: [
    ["Four raiders inbound, in pairs. Do not let them through.", "mraiders-1a"],
  ] },
  mLeader: { who: 'awacs', lines: [
    ["Their leader is coming in with an escort. He is tougher than the rest.", "mleader-1a"],
  ] },
  mHold: { who: 'awacs', lines: [
    ["Relief flight is three minutes out. Hold the sky until then.", "mhold-1a"],
  ] },
  mRelief: { who: 'awacs', lines: [
    ["Relief flight is on station. Well held, Ember.", "mrelief-1a"],
  ] },
  mSweep: { who: 'awacs', lines: [
    ["Twelve kills before the light goes. The clock is running.", "msweep-1a"],
  ] },
  mRearm: { who: 'awacs', lines: [
    ["You are re-armed. Stand by for the next group.", "mrearm-1a"],
  ] },
  mLand: { who: 'awacs', lines: [
    ["Ember One, high ground ahead. Watch your height.", "mland-1a"],
  ] },
  m1Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. Raiders are crossing Sable Reach under the last of the light.", "m1brief1-1a"],
  ] },
  m1Brief2: { who: 'awacs', lines: [
    ["Two scout drones lead. Four raiders follow in pairs, then their leader with an escort. Take them in that order.", "m1brief2-1a"],
  ] },
  m1Second: { who: 'awacs', lines: [
    ["Second pair, coming in from your right.", "m1second-1a"],
  ] },
  m2Brief1: { who: 'awacs', lines: [
    ["Sundial to Ember One. Heavy bombers are heading for our base on Harrow, in three waves.", "m2brief1-1a"],
  ] },
  m2Brief2: { who: 'awacs', lines: [
    ["They do not shoot back, but their escorts do. Every bomber that reaches the island is a hit on the base.", "m2brief2-1a"],
  ] },
  m2Start: { who: 'awacs', lines: [
    ["Bombers ahead of you, heading for Harrow. Run them down.", "m2start-1a"],
  ] },
  m2Armour: { who: 'awacs', lines: [
    ["Their armour is thick. Keep hitting until they come apart.", "m2armour-1a"],
  ] },
  m2Second: { who: 'awacs', lines: [
    ["Second wave, three bombers, on a new heading. Get between them and the island.", "m2second-1a"],
  ] },
  m2Third: { who: 'awacs', lines: [
    ["Last wave. An ace is flying escort. Bombers first, Ember One.", "m2third-1a"],
  ] },
  m2Last: { who: 'awacs', lines: [
    ["One more through and we lose the base. Stop them.", "m2last-1a"],
  ] },
  m3Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. A drone swarm is forming up over Lantern Atoll.", "m3brief1-1a"],
  ] },
  m3Brief2: { who: 'awacs', lines: [
    ["They are small and weak, but there are a lot of them. Twenty-four kills in seven minutes. Their ace comes in with the last group.", "m3brief2-1a"],
  ] },
  m3Start: { who: 'awacs', lines: [
    ["Twenty-four kills, seven minutes. Do not chase one for long.", "m3start-1a"],
  ] },
  m3More: { who: 'awacs', lines: [
    ["More of them, with fighters mixed in. Keep counting.", "m3more-1a"],
  ] },
  m3Ace: { who: 'awacs', lines: [
    ["Their ace is leading the last group in. Watch your tail.", "m3ace-1a"],
  ] },
  mConvoy: { who: 'awacs', lines: [
    ["Convoy on the water, Ember One. One escort, two freighters.", "mconvoy-1a"],
  ] },
  mSunk: { who: 'awacs', lines: [
    ["She is going down. Good shooting.", "msunk-1a"],
  ] },
  mFlak: { who: 'awacs', lines: [
    ["That escort has your range. Keep turning.", "mflak-1a"],
  ] },
  upgrade: { who: 'awacs', lines: [
    ["Fitted and signed off, Ember One.", "upgrade-1a"],
  ] },
  newWeapon: { who: 'awacs', lines: [
    ["New ordnance aboard, Ember One.", "newweapon-1a"],
  ] },
  bLockLost: { who: 'jet', lines: [
    ["Lock lost.", "blocklost-1a"],
  ] },
  bFire: { who: 'jet', lines: [
    ["Taking fire.", "bfire-1a"],
  ] },
  eAceBreak: { who: 'enemy', lines: [
    ["Not that easy.", "eacebreak-1a"],
  ] },
  m4Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. Two supply convoys are running for Kiln Head. Each has two cargo ships and a warship to guard them.", "m4brief1-1a"],
  ] },
  m4Brief2: { who: 'awacs', lines: [
    ["Sink the cargo ships before they reach the island. The warships throw flak and missiles, so never fly straight at one.", "m4brief2-1a"],
  ] },
  m4Brief3: { who: 'awacs', lines: [
    ["Cinder rockets are the weapon for ships. One full burst from close in sinks a cargo ship.", "m4brief3-1a"],
  ] },
  m4Rockets: { who: 'awacs', lines: [
    ["Rockets sink ships fastest. Missiles will do it too, four to a cargo ship.", "m4rockets-1a"],
  ] },
  m4Second: { who: 'awacs', lines: [
    ["Second convoy, further round the island, with fighters above it.", "m4second-1a"],
  ] },
  m4Leak: { who: 'awacs', lines: [
    ["A cargo ship has reached the island.", "m4leak-1a"],
  ] },
  m4Last: { who: 'awacs', lines: [
    ["One more ship through and we have lost this one. Sink them.", "m4last-1a"],
  ] },
  m4Win: { who: 'awacs', lines: [
    ["That is the last of the cargo ships. Good shooting, Ember One.", "m4win-1a"],
  ] },
  m5Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. They are coming for the base on Harrow tonight, from every side.", "m5brief1-1a"],
  ] },
  m5Brief2: { who: 'awacs', lines: [
    ["The relief flight needs three minutes to reach you. Hold the sky over the base until it does. Their ace will come late.", "m5brief2-1a"],
  ] },
  m5Waves: { who: 'awacs', lines: [
    ["Drones, coming in low from the sea. Stay over the base.", "m5waves-1a"],
  ] },
  m5Dark: { who: 'awacs', lines: [
    ["It is dark out there. Trust your display, not your eyes.", "m5dark-1a"],
  ] },
  mSites: { who: 'awacs', lines: [
    ["Guns and missile sites on the islands, Ember One. Stay low on the way in.", "msites-1a"],
  ] },
  mSiteDown: { who: 'awacs', lines: [
    ["Target destroyed. Nice work.", "msitedown-1a"],
  ] },
  m6Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. They have built a strike post on Stonewake: guns, missile sites and a fuel dump.", "m6brief1-1a"],
  ] },
  m6Brief2: { who: 'awacs', lines: [
    ["Go in at first light. Knock out the radar on the summit first, then destroy everything else.", "m6brief2-1a"],
  ] },
  m6Radar: { who: 'awacs', lines: [
    ["The radar is down. Their missile sites are slower without it.", "m6radar-1a"],
  ] },
  m6Fuel: { who: 'awacs', lines: [
    ["Hit the fuel tanks. They will take the gun beside them too.", "m6fuel-1a"],
  ] },
  m6Win: { who: 'awacs', lines: [
    ["Every target is burning. Stonewake is out of the fight.", "m6win-1a"],
  ] },
  m7Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. Thorn flight is in the air. They are the best the enemy has, and they are asking for you.", "m7brief1-1a"],
  ] },
  m7Brief2: { who: 'awacs', lines: [
    ["Three aces will come one at a time, then their leader with two wingmen. Beat them and this is over.", "m7brief2-1a"],
  ] },
  m7Half: { who: 'awacs', lines: [
    ["Three aces down. You are re-armed. Their leader is next.", "m7half-1a"],
  ] },
  m7Win: { who: 'awacs', lines: [
    ["Thorn flight is finished. It is over, Ember One. Come home.", "m7win-1a"],
  ] },
  e7Leader: { who: 'enemy', lines: [
    ["Ember One. I have waited a long time for this.", "e7leader-1a"],
  ] },
  mEnd1: { who: 'awacs', lines: [
    ["Ember One, Sundial. That was the last of them. The sky over the islands is quiet again.", "mend1-1a"],
  ] },
  mEnd2: { who: 'awacs', lines: [
    ["Seven missions, and you saw every one through. It has been an honour. Sundial, out.", "mend2-1a"],
  ] },
  newJet: { who: 'awacs', lines: [
    ["New jet on the line, Ember One.", "newjet-1a"],
  ] },
  tryJet: { who: 'awacs', lines: [
    ["Take her up and see what you think, Ember One.", "tryjet-1a"],
  ] },
  campaignMedal: { who: 'awacs', lines: [
    ["Every mission flown and won. That star is yours, Ember One.", "campaignmedal-1a"],
  ] },
  firstFlight: { who: 'awacs', lines: [
    ["New aircraft, Ember One. Take a minute to learn her.", "firstflight-1a"],
  ] },
  pGold: { who: 'awacs', lines: [
    ["That is a gold time, Ember One. Nothing wasted.", "pgold-1a"],
  ] },
  pDone: { who: 'awacs', lines: [
    ["Course complete, Ember One. Your time is on the board.", "pdone-1a"],
  ] },
  pLate: { who: 'awacs', lines: [
    ["Out of time, Ember One. Come round and fly it again.", "plate-1a"],
  ] },
  wJoin: { who: 'wing', lines: [
    ["On your wing, Ember One.", "wjoin-1a"],
    ["Ember Two, with you.", "wjoin-2a"],
  ] },
  wFox: { who: 'wing', lines: [
    ["Missile away.", "wfox-1a"],
    ["Fox two.", "wfox-2a"],
    ["Shooting.", "wfox-3a"],
  ] },
  wKill: { who: 'wing', lines: [
    ["Bandit down.", "wkill-1a"],
    ["Scratch one. That makes us even.", "wkill-2a"],
    ["Got him. Next.", "wkill-3a"],
  ] },
  wHit: { who: 'wing', lines: [
    ["I am hit. Heading home.", "whit-1a"],
  ] },
  wBack: { who: 'wing', lines: [
    ["Back with you, Ember One.", "wback-1a"],
    ["Two is back on your wing.", "wback-2a"],
  ] },
  wDown: { who: 'awacs', lines: [
    ["We have lost one of ours, Ember One.", "wdown-1a"],
  ] },
  m5Sight: { who: 'awacs', lines: [
    ["Relief flight is in sight, Ember One. Hold on a little longer.", "m5sight-1a"],
  ] },
  m7Alone: { who: 'awacs', lines: [
    ["Your wingmen are out of missiles and heading home. The rest are yours, Ember One.", "m7alone-1a"],
  ] },
  wAttack: { who: 'wing', lines: [
    ["On your target, Ember One.", "wattack-1a"],
  ] },
  wCover: { who: 'wing', lines: [
    ["Covering you.", "wcover-1a"],
  ] },
  toClear: { who: 'awacs', lines: [
    ["Ember One, runway is yours. Cleared for take-off.", "toclear-1a"],
  ] },
  m4Pair: { who: 'awacs', lines: [
    ["Ember One, a friendly pair is going in on the convoy ahead of you. The warship is on them.", "m4pair-1a"],
  ] },
  m4PairHome: { who: 'awacs', lines: [
    ["The pair is out of missiles and heading home. The rest of the convoy is yours.", "m4pairhome-1a"],
  ] },
  wBreak: { who: 'wing', lines: [
    ["Missile on me. Breaking.", "wbreak-1a"],
  ] },
  wFlak: { who: 'wing', lines: [
    ["Flak. Breaking off.", "wflak-1a"],
  ] },
  m8Brief2: { who: 'awacs', lines: [
    ["Flights will come at them from every side. Read your radar, choose which to meet, and meet it early.", "m8brief2-1a"],
  ] },
  m8Both: { who: 'awacs', lines: [
    ["Two flights at once, one from each side. Pick one and be quick.", "m8both-1a"],
  ] },
  m8Lost: { who: 'awacs', lines: [
    ["We have lost a transport. Stay close to the others.", "m8lost-1a"],
  ] },
  m8Win: { who: 'awacs', lines: [
    ["The transports are over Harrow. Every crew aboard owes you one, Ember One.", "m8win-1a"],
  ] },
  d8Hello: { who: 'drover', lines: [
    ["Ember One, Drover One. Three of us, loaded to the doors and not a gun between us. Good to see you.", "d8hello-1a"],
  ] },
  d8Third: { who: 'drover', lines: [
    ["That is a third of the way. Keep them off us, Ember One.", "d8third-1a"],
  ] },
  d8Fire: { who: 'drover', lines: [
    ["They are shooting at us, Ember One. We could use you over here.", "d8fire-1a"],
  ] },
  d8Hit: { who: 'drover', lines: [
    ["We are hit. Still flying, but I would not like another.", "d8hit-1a"],
  ] },
  d8See: { who: 'drover', lines: [
    ["I can see Harrow from here. Nearly there.", "d8see-1a"],
  ] },
  e8Go: { who: 'enemy', lines: [
    ["There they are. Take the transports first.", "e8go-1a"],
  ] },
  e8Ace: { who: 'enemy', lines: [
    ["Leave the transports to the others. Ember One is mine.", "e8ace-1a"],
  ] },
  m9Brief2: { who: 'awacs', lines: [
    ["Stay under one hundred and fifty metres and out of their beams, and they will never know you were there.", "m9brief2-1a"],
  ] },
  m9Seen: { who: 'awacs', lines: [
    ["They have seen you. Get low and keep moving.", "m9seen-1a"],
  ] },
  m9Out: { who: 'awacs', lines: [
    ["The fuel is burning. Everything on that island is awake now. Get out, and stay low.", "m9out-1a"],
  ] },
  m9Start: { who: 'awacs', lines: [
    ["You are off their screens. Keep it that way.", "m9start-1a"],
  ] },
  m9Beam: { who: 'awacs', lines: [
    ["You are in a radar beam. Get clear before they are sure of you.", "m9beam-1a"],
  ] },
  m9High: { who: 'awacs', lines: [
    ["You are too high, Ember One. Get down.", "m9high-1a"],
  ] },
  m9Gap: { who: 'awacs', lines: [
    ["Two radar platforms ahead, one on each side. Fly between them.", "m9gap-1a"],
  ] },
  m9Cove: { who: 'awacs', lines: [
    ["Kiln Head is in front of you. The fuel is in the cove on the south side.", "m9cove-1a"],
  ] },
  e9Where: { who: 'enemy', lines: [
    ["Something just went by, low on the water. Did anyone see it?", "e9where-1a"],
  ] },
  e9Fuel: { who: 'enemy', lines: [
    ["The fuel is gone! Where did he come from?", "e9fuel-1a"],
  ] },
  e9After: { who: 'enemy', lines: [
    ["There he is, down on the water. Get after him!", "e9after-1a"],
  ] },
  m9Ghost: { who: 'awacs', lines: [
    ["You are clear, and not one radar found you. Beautiful flying, Ember One.", "m9ghost-1a"],
  ] },
  m9Win: { who: 'awacs', lines: [
    ["You are clear, Ember One. They will not be going anywhere for a while.", "m9win-1a"],
  ] },
  mAgain: { who: 'awacs', lines: [
    ["Good to have you back, Ember One. We go again from here.", "magain-1a"],
  ] },
  mEnd3: { who: 'awacs', lines: [
    ["You saw every mission through, Ember One. It has been an honour. Sundial, out.", "mend3-1a"],
  ] },
  wNice: { who: 'wing', lines: [
    ["Nice shot, Ember One.", "wnice-1a"],
  ] },
  fwArrive: { who: 'awacs', lines: [
    ["Ember One, that is not an aircraft. That is a ship. Nightwharf, dead ahead.", "fwarrive-1a"],
  ] },
  fwHow: { who: 'awacs', lines: [
    ["It is armoured from end to end. Take it apart: guns, launchers, engines.", "fwhow-1a"],
  ] },
  fwUnder: { who: 'awacs', lines: [
    ["The deck guns cannot reach under its wings. Use that.", "fwunder-1a"],
  ] },
  fwRadar: { who: 'awacs', lines: [
    ["Its radar is gone. Those gunners are half blind.", "fwradar-1a"],
  ] },
  fwEngine: { who: 'awacs', lines: [
    ["Engine out. It is slowing down.", "fwengine-1a"],
  ] },
  fwHalf: { who: 'awacs', lines: [
    ["It is burning in five places. Keep at it.", "fwhalf-1a"],
  ] },
  fwOpen: { who: 'awacs', lines: [
    ["The deck is open. That glow is its core. Hit it from above.", "fwopen-1a"],
  ] },
  fwFall: { who: 'awacs', lines: [
    ["Its back is breaking. Get clear, Ember One.", "fwfall-1a"],
  ] },
  fwDown: { who: 'awacs', lines: [
    ["Nightwharf is down. I never thought I would say that.", "fwdown-1a"],
  ] },
  fwCapt1: { who: 'enemy', lines: [
    ["One fighter? Burn it out of my sky.", "fwcapt1-1a"],
  ] },
  fwCapt2: { who: 'enemy', lines: [
    ["Engine room, answer me. Engine room!", "fwcapt2-1a"],
  ] },
  fwCapt3: { who: 'enemy', lines: [
    ["All hands. Brace.", "fwcapt3-1a"],
  ] },
  fwWing: { who: 'wing', lines: [
    ["Nothing that big should fly.", "fwwing-1a"],
  ] },
  fwWing2: { who: 'wing', lines: [
    ["We did that. We actually did that.", "fwwing2-1a"],
  ] },
  bLocked: { who: 'jet', lines: [
    ["Locked on. Get ready to turn.", "blocked-1a"],
  ] },
  bNoFlares: { who: 'jet', lines: [
    ["Flares are out. Turn hard.", "bnoflares-1a"],
  ] },
  mJammer: { who: 'awacs', lines: [
    ["There is a jammer with them, Ember One. It hides the others. Take the jammer first.", "mjammer-1a"],
  ] },
  mJamDown: { who: 'awacs', lines: [
    ["Jammer is down. We can see them all again.", "mjamdown-1a"],
  ] },
  mGunship: { who: 'awacs', lines: [
    ["Gunship, down low. Its belly is armour. Hit it from above.", "mgunship-1a"],
  ] },
  m8Brief3: { who: 'awacs', lines: [
    ["Their fighters keep coming, and no airfield of theirs is in reach. Now three unarmed transports have to cross to Harrow.", "m8brief3-1a"],
  ] },
  m9Brief3: { who: 'awacs', lines: [
    ["There is fuel in a cove behind Kiln Head, Ember One, more than any airfield could burn. Something big drinks there. Burn it.", "m9brief3-1a"],
  ] },
  m10Brief1: { who: 'awacs', lines: [
    ["Now we know where their fighters come from. Not an airfield, Ember One. A ship. It flies, and it is inside that storm.", "m10brief1-1a"],
  ] },
  m10Brief2: { who: 'awacs', lines: [
    ["Find it, take its guns, take its engines, and put it in the sea. Ember Two goes with you. After this one, we can all go home.", "m10brief2-1a"],
  ] },
  m10Echo: { who: 'awacs', lines: [
    ["I have an echo in that cloud. It comes and goes. Fly to the mark, and watch the lightning.", "m10echo-1a"],
  ] },
  m10Flash: { who: 'awacs', lines: [
    ["There, in the lightning! Did you see the size of it?", "m10flash-1a"],
  ] },
  m10Guns: { who: 'awacs', lines: [
    ["Guns and launchers first, Ember One. Then we can live near it.", "m10guns-1a"],
  ] },
  m10Engines: { who: 'awacs', lines: [
    ["Now its engines. Three gone, and it cannot hold itself up.", "m10engines-1a"],
  ] },
  m10Sink: { who: 'awacs', lines: [
    ["It is going down into the storm. Stay with it, Ember One. Do not let it get away in there.", "m10sink-1a"],
  ] },
  m10Light: { who: 'awacs', lines: [
    ["Would you look at that. The storm is breaking up.", "m10light-1a"],
  ] },
  m10Home: { who: 'awacs', lines: [
    ["Come home, Ember One. Fly toward the light. We have left the runway clear for you.", "m10home-1a"],
  ] },
  m10Win: { who: 'awacs', lines: [
    ["Harrow has you in sight, Ember One. There are a lot of people standing on that runway.", "m10win-1a"],
  ] },
  w10Two: { who: 'wing', lines: [
    ["Ember Two, on your wing. I would not miss this for anything.", "w10two-1a"],
  ] },
  w10Dry: { who: 'wing', lines: [
    ["That is me out of missiles. Finish it for both of us, Ember One.", "w10dry-1a"],
  ] },
  w10Home: { who: 'wing', lines: [
    ["Nobody at home is going to believe a word of this.", "w10home-1a"],
  ] },
  e10Down: { who: 'enemy', lines: [
    ["Take us down into the weather. Let him follow, if he dares.", "e10down-1a"],
  ] },
  chFirst1: { who: 'awacs', lines: [
    ["First one is down. That got their attention.", "chfirst1-1a"],
  ] },
  chThree1: { who: 'awacs', lines: [
    ["That is three, Ember One. You are clearing my board faster than I can read it.", "chthree1-1a"],
  ] },
  chStreak1: { who: 'awacs', lines: [
    ["Five down and not a scratch on you. Keep it that way.", "chstreak1-1a"],
  ] },
  chLight1: { who: 'awacs', lines: [
    ["You are running light, Ember One. Make the last few count.", "chlight1-1a"],
  ] },
  chDry1: { who: 'awacs', lines: [
    ["That was your last missile. Guns only from here, so get in close.", "chdry1-1a"],
  ] },
  chChase1: { who: 'awacs', lines: [
    ["He is a stubborn one. Stay with him. He has to make a mistake.", "chchase1-1a"],
  ] },
  chNear2: { who: 'awacs', lines: [
    ["That was close enough to read the writing on it.", "chnear2-1a"],
  ] },
  chLow1: { who: 'awacs', lines: [
    ["Ember One, I can barely see you down there. How low are you?", "chlow1-1a"],
  ] },
  chGorge1: { who: 'awacs', lines: [
    ["You are in the gorge? Nobody told me we were doing that today.", "chgorge1-1a"],
  ] },
  chGorge3: { who: 'awacs', lines: [
    ["It is narrow, and it gets narrower. Mind your wings.", "chgorge3-1a"],
  ] },
  chStorm1: { who: 'awacs', lines: [
    ["The weather is closing in. I have more lightning than aircraft on this scope.", "chstorm1-1a"],
  ] },
  chHurt1: { who: 'awacs', lines: [
    ["You are trailing smoke, Ember One. Nobody would blame you for coming home.", "chhurt1-1a"],
  ] },
  chHome1: { who: 'awacs', lines: [
    ["She is in pieces, Ember One. Bring her home anyway.", "chhome1-1a"],
  ] },
  chQuiet1: { who: 'awacs', lines: [
    ["Scope is clean, Ember One. Take a breath.", "chquiet1-1a"],
  ] },
  chMach1: { who: 'awacs', lines: [
    ["There goes every window on the coast. Nicely done.", "chmach1-1a"],
  ] },
  chFirst2: { who: 'wing', lines: [
    ["One down already? Leave some for me.", "chfirst2-1a"],
  ] },
  chThree2: { who: 'wing', lines: [
    ["Three in a row. Now you are just showing off.", "chthree2-1a"],
  ] },
  chLight2: { who: 'wing', lines: [
    ["You are nearly out of missiles. The gun still works, you know.", "chlight2-1a"],
  ] },
  chChase2: { who: 'wing', lines: [
    ["That one can fly. I almost feel bad for him.", "chchase2-1a"],
  ] },
  chNear1: { who: 'wing', lines: [
    ["I saw that one go past your canopy. Breathe, Ember One.", "chnear1-1a"],
  ] },
  chLow2: { who: 'wing', lines: [
    ["You are leaving a wake, Ember One. That is meant for boats.", "chlow2-1a"],
  ] },
  chGorge2: { who: 'wing', lines: [
    ["I will wait up here, where there is room for two.", "chgorge2-1a"],
  ] },
  chStorm2: { who: 'wing', lines: [
    ["I cannot see a thing in this. Keep talking to me.", "chstorm2-1a"],
  ] },
  chHurt2: { who: 'wing', lines: [
    ["I can see daylight through that wing. Go easy on her.", "chhurt2-1a"],
  ] },
  chHome2: { who: 'wing', lines: [
    ["She is still flying. I have no idea how, but she is.", "chhome2-1a"],
  ] },
  chQuiet2: { who: 'wing', lines: [
    ["It is quiet. I always forget how quiet it gets.", "chquiet2-1a"],
  ] },
  chSkim1: { who: 'wing', lines: [
    ["Did you just touch that? You touched that.", "chskim1-1a"],
  ] },
  chShare1: { who: 'wing', lines: [
    ["That one was mine, by the way. Write it down.", "chshare1-1a"],
  ] },
  chFirst3: { who: 'enemy', lines: [
    ["We just lost one! Where did that come from?", "chfirst3-1a"],
  ] },
  chThree3: { who: 'enemy', lines: [
    ["Three of ours, just like that. Who is flying that thing?", "chthree3-1a"],
  ] },
  chStreak2: { who: 'enemy', lines: [
    ["Nobody can touch him. Nobody!", "chstreak2-1a"],
  ] },
  chChase3: { who: 'enemy', lines: [
    ["I cannot shake him! He is still there!", "chchase3-1a"],
  ] },
  chLow3: { who: 'enemy', lines: [
    ["Where did he go? He was right there, on the water!", "chlow3-1a"],
  ] },
  chBlood1: { who: 'enemy', lines: [
    ["He is smoking! Finish him while he is slow!", "chblood1-1a"],
  ] },
  chAlone1: { who: 'enemy', lines: [
    ["I am the only one left. I am getting out of here.", "chalone1-1a"],
  ] },
  chAlone2: { who: 'enemy', lines: [
    ["This is not worth it. I am going home.", "chalone2-1a"],
  ] },
  chEscort1: { who: 'drover', lines: [
    ["Drover One. It has gone very quiet in the back. Keep them off us.", "chescort1-1a"],
  ] },
  chEscort2: { who: 'drover', lines: [
    ["Whoever got that one, supper is on us.", "chescort2-1a"],
  ] },
  chEscort3: { who: 'drover', lines: [
    ["We are slow, we are fat, and we are not turning round. Pressing on.", "chescort3-1a"],
  ] },
  rvMagpieHit: { who: 'magpie', lines: [
    ["One more for the collection! Do get up again. I like a matching pair.", "rvmagpiehit-1a"],
  ] },
  rvMagpieDown: { who: 'magpie', lines: [
    ["Take mine, then. Magpie, getting out.", "rvmagpiedown-1a"],
  ] },
  rvMagpieLast: { who: 'magpie', lines: [
    ["All right. All right! Keep your number.", "rvmagpielast-1a"],
  ] },
  rvMagpieIn: { who: 'magpie', lines: [
    ["Zero seven. I have a gap beside the canopy, and that number would fit it nicely.", "rvmagpiein-1a"],
  ] },
  rvMagpieHalf: { who: 'magpie', lines: [
    ["You scratched the paint! Have you any idea how long that takes?", "rvmagpiehalf-1a"],
  ] },
  rvTollgateLast: { who: 'tollgate', lines: [
    ["She was going to retire this spring, you know. So was I.", "rvtollgatelast-1a"],
  ] },
  rvTollgateHalf: { who: 'tollgate', lines: [
    ["Hm. That one came through the plate.", "rvtollgatehalf-1a"],
  ] },
  rvTollgateDown: { who: 'tollgate', lines: [
    ["Go on through, then. The gate is open.", "rvtollgatedown-1a"],
  ] },
  rvTollgateHit: { who: 'tollgate', lines: [
    ["Paid in full. Next, please.", "rvtollgatehit-1a"],
  ] },
  rvTollgateIn: { who: 'tollgate', lines: [
    ["This strait has a toll, young one. Nobody has flown it free in nine years.", "rvtollgatein-1a"],
  ] },
  rvWrenLast: { who: 'wren', lines: [
    ["Careful, careful. I am losing hold of her.", "rvwrenlast-1a"],
  ] },
  rvWrenDown: { who: 'wren', lines: [
    ["You fly it well. Come back some day, when nobody is shooting.", "rvwrendown-1a"],
  ] },
  rvWrenHalf: { who: 'wren', lines: [
    ["You followed me through there? Nobody follows me through there.", "rvwrenhalf-1a"],
  ] },
  rvWrenHit: { who: 'wren', lines: [
    ["The rock got you, or I did. It comes to the same thing down here.", "rvwrenhit-1a"],
  ] },
  rvWrenIn: { who: 'wren', lines: [
    ["This is my valley, Ember One. Mind the walls. They do not move for visitors.", "rvwrenin-1a"],
  ] },
  rvLamplighterHit: { who: 'lamplighter', lines: [
    ["Lights out. One moment, and I will light you again.", "rvlamplighterhit-1a"],
  ] },
  rvLamplighterLast: { who: 'lamplighter', lines: [
    ["I can smell the fire from here. Not yet. Not yet.", "rvlamplighterlast-1a"],
  ] },
  rvLamplighterIn: { who: 'lamplighter', lines: [
    ["Look at all those windows, Ember One. Shall we give them something to watch?", "rvlamplighterin-1a"],
  ] },
  rvLamplighterHalf: { who: 'lamplighter', lines: [
    ["Half my lamps are gone. Good. I see better in the dark.", "rvlamplighterhalf-1a"],
  ] },
  rvLamplighterDown: { who: 'lamplighter', lines: [
    ["Put the lamp out when you leave, will you?", "rvlamplighterdown-1a"],
  ] },
  rvDaybreakIn: { who: 'daybreak', lines: [
    ["You are looking into the sun, Ember One. That is where I will be.", "rvdaybreakin-1a"],
  ] },
  rvDaybreakLast: { who: 'daybreak', lines: [
    ["The sun is up, and you are still here. Why are you still here?", "rvdaybreaklast-1a"],
  ] },
  rvDaybreakHalf: { who: 'daybreak', lines: [
    ["Twice, then. You are the first I have had to say that to.", "rvdaybreakhalf-1a"],
  ] },
  rvDaybreakDown: { who: 'daybreak', lines: [
    ["So this is how it looks from the other side.", "rvdaybreakdown-1a"],
  ] },
  rvDaybreakHit: { who: 'daybreak', lines: [
    ["Once. It is always once.", "rvdaybreakhit-1a"],
  ] },
  rvOldsevenDown: { who: 'oldseven', lines: [
    ["Keep the number, Ember One. It suits you better.", "rvoldsevendown-1a"],
  ] },
  rvOldsevenLast: { who: 'oldseven', lines: [
    ["Tell Sundial I kept the logbook. All of it.", "rvoldsevenlast-1a"],
  ] },
  rvOldsevenHalf: { who: 'oldseven', lines: [
    ["Good. Harder. They never let me fly like this, either.", "rvoldsevenhalf-1a"],
  ] },
  rvOldsevenIn: { who: 'oldseven', lines: [
    ["That number was mine before it was yours, Ember One. Show me what you have done with it.", "rvoldsevenin-1a"],
  ] },
  rvOldsevenHit: { who: 'oldseven', lines: [
    ["I know that turn. I invented that turn.", "rvoldsevenhit-1a"],
  ] },
  m11Brief2: { who: 'awacs', lines: [
    ["Go in below the rim, and under the arch. Wreck what you find at the falls, then leave by the south arm.", "m11brief2-1a"],
  ] },
  m11Falls: { who: 'awacs', lines: [
    ["Left at the fork. It is a dead end: hit them, and pull up hard.", "m11falls-1a"],
  ] },
  m11Win: { who: 'awacs', lines: [
    ["Open water. Nobody has ever flown that, Ember One. I had my eyes shut for half of it.", "m11win-1a"],
  ] },
  uqShut: { who: 'awacs', lines: [
    ["Gates are shut. Clear the ledges, then come in again.", "uqshut-1a"],
  ] },
  m8Gunship: { who: 'awacs', lines: [
    ["Gunship, low, dead ahead of the transports. Get above it: straight above, its guns cannot reach you.", "m8gunship-1a"],
  ] },
  m6Jam: { who: 'awacs', lines: [
    ["There is a jammer with them. You will not get a lock near it, Ember One. Take the jammer first.", "m6jam-1a"],
  ] },
  m11In: { who: 'awacs', lines: [
    ["You are going in. Stay below the rim, and I will be talking to a mountain. Good luck.", "m11in-1a"],
  ] },
  uqArrive: { who: 'awacs', lines: [
    ["Guns on the ledges, both walls. Stay low and keep moving.", "uqarrive-1a"],
  ] },
  m11Out: { who: 'awacs', lines: [
    ["South arm, Ember One, and do not stop to look!", "m11out-1a"],
  ] },
  m11High: { who: 'awacs', lines: [
    ["I can see you, Ember One, so they can too. Get back down in the gorge.", "m11high-1a"],
  ] },
  m11Brief1: { who: 'awacs', lines: [
    ["There is one yard of theirs we never found, Ember One. Now we have. Cleftmoor: up the gorge, behind the waterfall.", "m11brief1-1a"],
  ] },
  uqRim: { who: 'awacs', lines: [
    ["Launchers on the rim. Climb out of the gorge and they will see you.", "uqrim-1a"],
  ] },
  uqGates: { who: 'awacs', lines: [
    ["The gates are opening. Shoot through them, now.", "uqgates-1a"],
  ] },
  uqDown: { who: 'awacs', lines: [
    ["The yard is burning. That ship will never see the water.", "uqdown-1a"],
  ] },
  prizeJet: { who: 'awacs', lines: [
    ["Ember One, the prototype is yours. Bring it back in one piece.", "prizejet-1a"],
  ] },
  crHow: { who: 'awacs', lines: [
    ["Come at her from astern. Only one turret can look that way.", "crhow-1a"],
  ] },
  prizeWolfsbane: { who: 'awacs', lines: [
    ["The Wolfsbane is yours, Ember One. Slow it down, and it will turn on a coin.", "prizewolfsbane-1a"],
  ] },
  crDown: { who: 'awacs', lines: [
    ["The Ironwake is gone. Nothing left but foam.", "crdown-1a"],
  ] },
  crEngine: { who: 'awacs', lines: [
    ["Engine room hit. She is losing way.", "crengine-1a"],
  ] },
  crOpen: { who: 'awacs', lines: [
    ["Her magazine is open, between the tower and the funnels. Put one down it.", "cropen-1a"],
  ] },
  promoted: { who: 'awacs', lines: [
    ["Ember One, Sundial. Your promotion is through. Well earned.", "promoted-1a"],
  ] },
  crFall: { who: 'awacs', lines: [
    ["She is going over. Stay clear of her.", "crfall-1a"],
  ] },
  crArrive: { who: 'awacs', lines: [
    ["Big contact on the water. That is the Ironwake, and she has seen you.", "crarrive-1a"],
  ] },
  crRadar: { who: 'awacs', lines: [
    ["Her radar is gone. Her gunners are guessing now.", "crradar-1a"],
  ] },
  mChute: { who: 'awacs', lines: [
    ["Good chute. Rescue is on the way.", "mchute-1a"],
  ] },
  wEngage: { who: 'wing', lines: [
    ["I am on one of them.", "wengage-1a"],
  ] },
  crWing2: { who: 'wing', lines: [
    ["Three hundred metres of ship. Gone.", "crwing2-1a"],
  ] },
  chIdle1: { who: 'wing', lines: [
    ["Is anyone else hungry, or is it only me?", "chidle1-1a"],
  ] },
  wTail: { who: 'wing', lines: [
    ["One on your tail, Ember One. I have him.", "wtail-1a"],
  ] },
  uqEnemy: { who: 'enemy', lines: [
    ["Shut the gates! Shut the gates!", "uqenemy-1a"],
  ] },
  e11After: { who: 'enemy', lines: [
    ["He is in the gorge! Get in behind him, he has nowhere to turn!", "e11after-1a"],
  ] },
  crCapt1: { who: 'enemy', lines: [
    ["All guns, one target. Make the sea boil under it.", "crcapt1-1a"],
  ] },
  crCapt3: { who: 'enemy', lines: [
    ["Abandon ship. Everyone. Now.", "crcapt3-1a"],
  ] },
  m13Light: { who: 'awacs', lines: [
    ["The rain is going. Look to your left when you can. You will want to remember that one.", "m13light-1a"],
  ] },
  m13Storm: { who: 'awacs', lines: [
    ["The weather is turning. Get up in the cloud and let it cover you.", "m13storm-1a"],
  ] },
  m12Leak: { who: 'awacs', lines: [
    ["One got through. There is smoke over the quay.", "m12leak-1a"],
  ] },
  landClear: { who: 'awacs', lines: [
    ["Ember One, the runway is yours. Bring it in.", "landclear-1a"],
  ] },
  m12Brief1: { who: 'awacs', lines: [
    ["A boat got out of that yard before you did, Ember One. The Hollowtide. She is a submarine, and her missiles have wings.", "m12brief1-1a"],
  ] },
  m12Boat: { who: 'awacs', lines: [
    ["That is all of them. Now the boat herself. She has to come up to fire again.", "m12boat-1a"],
  ] },
  m12Win: { who: 'awacs', lines: [
    ["They are out on the quay, waving. I told them which way you would come in.", "m12win-1a"],
  ] },
  m13Win: { who: 'awacs', lines: [
    ["That was the last of them, Ember One. The sea is empty, and it is only weather now.", "m13win-1a"],
  ] },
  m13Brief1: { who: 'awacs', lines: [
    ["One ship left, Ember One. The Ironwake. She has waited for a storm, and now she has one, and she is coming here.", "m13brief1-1a"],
  ] },
  northArrive: { who: 'awacs', lines: [
    ["Ember One, that is Hoarfell below you. Mind the ice.", "northarrive-1a"],
  ] },
  m12Brief2: { who: 'awacs', lines: [
    ["She is off Harrow Quay. Catch the missiles from behind before they reach the town. Then the boat, when she comes up to fire.", "m12brief2-1a"],
  ] },
  m13Stop: { who: 'awacs', lines: [
    ["Her escorts have stopped to pick up her people. Let them. Come home, Ember One.", "m13stop-1a"],
  ] },
  driven: { who: 'awacs', lines: [
    ["He is running for home, Ember One. Let him go or finish him.", "driven-1a"],
  ] },
  m13Brief2: { who: 'awacs', lines: [
    ["The storm is yours too: her radar cannot see through cloud. Come down on top of her, and choose what you break first.", "m13brief2-1a"],
  ] },
  landDown: { who: 'awacs', lines: [
    ["You are down, Ember One. That will do.", "landdown-1a"],
  ] },
  landHome: { who: 'awacs', lines: [
    ["Welcome home, Ember One.", "landhome-1a"],
  ] },
  sbOut: { who: 'enemy', lines: [
    ["Surface. Open the wells. Send them all.", "sbout-1a"],
  ] },
  sbCapt3: { who: 'enemy', lines: [
    ["Flooding, all decks. All decks!", "sbcapt3-1a"],
  ] },
  w13Two: { who: 'wing', lines: [
    ["I see a gap in her guns. Ember Two, coming in.", "w13two-1a"],
  ] },
  scLoop: { who: 'awacs', lines: [
    ["Now a loop. Pull right back and keep pulling, all the way over.", "scloop-1a"],
  ] },
  scDone: { who: 'awacs', lines: [
    ["That is all of it, Ember One. The sky is yours.", "scdone-1a"],
  ] },
  scWarn: { who: 'awacs', lines: [
    ["This one shoots back, with a practice round. When it says missile, turn hard across it, or drop a flare.", "scwarn-1a"],
  ] },
  scBoost: { who: 'awacs', lines: [
    ["Afterburner. Hold it and feel the push.", "scboost-1a"],
  ] },
  scSpecial: { who: 'awacs', lines: [
    ["Two together. That is a job for your special weapon. Switch to it, then fire.", "scspecial-1a"],
  ] },
  scMap: { who: 'awacs', lines: [
    ["Your radar opens up into a big map. Try it.", "scmap-1a"],
  ] },
  scBrake: { who: 'awacs', lines: [
    ["Now the brake. Slow jets turn tighter.", "scbrake-1a"],
  ] },
  scLock: { who: 'awacs', lines: [
    ["Next one is further off. Keep it in front of you. When the box says lock, fire.", "sclock-1a"],
  ] },
  scAgain: { who: 'awacs', lines: [
    ["It is ahead of you again.", "scagain-1a"],
  ] },
  scHit: { who: 'awacs', lines: [
    ["That one got you. Practice only, no harm done. Here comes another.", "schit-1a"],
  ] },
  scLook: { who: 'awacs', lines: [
    ["Take a look round. Good pilots never stop looking.", "sclook-1a"],
  ] },
  scTurn: { who: 'awacs', lines: [
    ["Lean the jet over, then pull back. That is how you turn.", "scturn-1a"],
  ] },
  scGun: { who: 'awacs', lines: [
    ["Practice drone ahead. Get in close, nose on the ring. The gun fires by itself.", "scgun-1a"],
  ] },
  scEnough: { who: 'awacs', lines: [
    ["You have the idea. Turn sooner, and hold the turn.", "scenough-1a"],
  ] },
  scWing: { who: 'awacs', lines: [
    ["Ember Two is on your wing. Send it after that drone.", "scwing-1a"],
  ] },
  scShaken: { who: 'awacs', lines: [
    ["Shaken off. Well flown.", "scshaken-1a"],
  ] },
  scHello: { who: 'awacs', lines: [
    ["Ember One, Sundial. Flight school. One thing at a time.", "schello-1a"],
  ] },
  sbStern: { who: 'awacs', lines: [
    ["Stern hit. It can hardly steer.", "sbstern-1a"],
  ] },
  sbArrive: { who: 'awacs', lines: [
    ["Something very big is moving under the water. Watch for a dark shape.", "sbarrive-1a"],
  ] },
  sbHow: { who: 'awacs', lines: [
    ["Hit the wells on its back while they are open. That is where it hurts.", "sbhow-1a"],
  ] },
  sbDive: { who: 'awacs', lines: [
    ["It is diving. Follow the bubbles, it will be back.", "sbdive-1a"],
  ] },
  sbTower: { who: 'awacs', lines: [
    ["Its tower is gone. Those gunners are shooting blind.", "sbtower-1a"],
  ] },
  sbFire: { who: 'awacs', lines: [
    ["Winged missile away. It is slow and low. Run it down from behind.", "sbfire-1a"],
  ] },
  sbFall: { who: 'awacs', lines: [
    ["Its back is broken. It is going down for good.", "sbfall-1a"],
  ] },
  sbUp: { who: 'awacs', lines: [
    ["There! It is coming up. That is the Hollowtide.", "sbup-1a"],
  ] },
  sbDown: { who: 'awacs', lines: [
    ["The Hollowtide is gone. The sea can keep it.", "sbdown-1a"],
  ] },
  sbSpent: { who: 'awacs', lines: [
    ["It has nothing left to fire and it cannot dive. Finish it.", "sbspent-1a"],
  ] },
  sbNear: { who: 'awacs', lines: [
    ["That missile is nearly there. Stop it now.", "sbnear-1a"],
  ] },
  prFury: { who: 'enemy', lines: [
    ["You will answer for that.", "prfury-1a"],
  ] },
  prRight: { who: 'enemy', lines: [
    ["I am coming in on his right. Keep him looking at you.", "prright-1a"],
  ] },
  eSpite: { who: 'enemy', lines: [
    ["Then you are coming with me.", "espite-1a"],
  ] },
  prSwap: { who: 'enemy', lines: [
    ["He has turned on me. Your turn.", "prswap-1a"],
  ] },
  eHome: { who: 'enemy', lines: [
    ["I am hit. I am going home.", "ehome-1a"],
  ] },
  prCold: { who: 'enemy', lines: [
    ["Alone, then. I have all day.", "prcold-1a"],
  ] },
  prLeft: { who: 'enemy', lines: [
    ["I am coming in on his left. Keep him looking at you.", "prleft-1a"],
  ] },
  eCover: { who: 'enemy', lines: [
    ["Go, go. I will keep him busy.", "ecover-1a"],
  ] },
  m14Seen: { who: 'awacs', lines: [
    ["They have you. The whole shelf is awake!", "m14seen-1a"],
  ] },
  trapDown: { who: 'awacs', lines: [
    ["You are aboard, Ember One. That will do.", "trapdown-1a"],
  ] },
  m14Brief2: { who: 'awacs', lines: [
    ["The Morrow has carried you as far north as she dares. Go in low, up the Long Sound, before it gets light. Put out both eyes.", "m14brief2-1a"],
  ] },
  catClear: { who: 'awacs', lines: [
    ["Ember One, you are on the catapult. Clear ahead.", "catclear-1a"],
  ] },
  stArrive: { who: 'awacs', lines: [
    ["Farwatch ahead, on the shelf above the ice. Two domes. Bring them both down.", "starrive-1a"],
  ] },
  m14Go: { who: 'awacs', lines: [
    ["You are off the deck. It is dark, it is cold, and nobody knows you are here. Let us keep it that way.", "m14go-1a"],
  ] },
  stDark: { who: 'awacs', lines: [
    ["Power house hit. Every light in the place just went out.", "stdark-1a"],
  ] },
  trapMissed: { who: 'awacs', lines: [
    ["Missed the wires. Full power, and round again.", "trapmissed-1a"],
  ] },
  m14Home: { who: 'awacs', lines: [
    ["The Morrow is turning into the wind for you. Bring it home.", "m14home-1a"],
  ] },
  m14Pair: { who: 'awacs', lines: [
    ["Two contacts over the ice, very high, very still. They were not sent, Ember One. They have been waiting.", "m14pair-1a"],
  ] },
  stDome: { who: 'awacs', lines: [
    ["One dome is in. Go round for the other.", "stdome-1a"],
  ] },
  m14Helis: { who: 'awacs', lines: [
    ["Helicopters over the ice, Ember One. They are only looking out of the window. Be quick.", "m14helis-1a"],
  ] },
  m14Brief1: { who: 'awacs', lines: [
    ["Somebody always knew where we were, Ember One. Now I know who. Farwatch: two radar domes on a shelf over the ice, at Hoarfell.", "m14brief1-1a"],
  ] },
  m14Out: { who: 'awacs', lines: [
    ["Now go out over the glacier, Ember One. It is the short way home, and the pretty one.", "m14out-1a"],
  ] },
  m14High: { who: 'awacs', lines: [
    ["You are too high, Ember One. Get back down between the walls.", "m14high-1a"],
  ] },
  m14Station: { who: 'awacs', lines: [
    ["Farwatch is behind the next headland. Two white domes on a shelf. You cannot miss them, and please do not.", "m14station-1a"],
  ] },
  m14Win: { who: 'awacs', lines: [
    ["The Morrow has you in sight. They have left the deck lights on, and the kettle.", "m14win-1a"],
  ] },
  stGuns: { who: 'awacs', lines: [
    ["Guns under the nets, launchers behind them. Come in low, off the water.", "stguns-1a"],
  ] },
  stDown: { who: 'awacs', lines: [
    ["Both domes are down. Farwatch is blind.", "stdown-1a"],
  ] },
  engineout: { who: 'awacs', lines: [
    ["He's lost an engine. Finish him.", "engineout-1a"],
  ] },
  m14Quiet: { who: 'awacs', lines: [
    ["It has gone very quiet up there. Turn for home, Ember One, and look at that sky.", "m14quiet-1a"],
  ] },
  trapHome: { who: 'awacs', lines: [
    ["Good wire. Welcome aboard, Ember One.", "traphome-1a"],
  ] },
  wOver: { who: 'wing', lines: [
    ["Go on in, Ember One. I have the sky.", "wover-1a"],
  ] },
  wThanks: { who: 'wing', lines: [
    ["He is off me. I owe you one.", "wthanks-1a"],
  ] },
  wHelp: { who: 'wing', lines: [
    ["Ember One, he is right behind me. Get him off!", "whelp-1a"],
  ] },
  wHurt: { who: 'wing', lines: [
    ["I am hurt, but I am still with you.", "whurt-1a"],
  ] },
  bGuns: { who: 'jet', lines: [
    ["Guns. Break away.", "bguns-1a"],
  ] },
  e14Turn: { who: 'enemy', lines: [
    ["My turn. Hold him there, Tinder.", "e14turn-1a"],
  ] },
  e14Yours: { who: 'enemy', lines: [
    ["He has turned on me. Take him, Tinder.", "e14yours-1a"],
  ] },
  e14Hello: { who: 'enemy', lines: [
    ["There he is, Tinder. Right under the smoke, where I said he would be.", "e14hello-1a"],
  ] },
  e14Cold: { who: 'enemy', lines: [
    ["So. Only the two of us, then. Take your time, Ember One. I shall.", "e14cold-1a"],
  ] },
  e14Left: { who: 'enemy', lines: [
    ["From his left, Flint. Keep his eyes on you.", "e14left-1a"],
  ] },
  e14Fury: { who: 'enemy', lines: [
    ["Flint? Flint! You do not get to leave this ice.", "e14fury-1a"],
  ] },
  e14Answer: { who: 'enemy', lines: [
    ["I see him. You dance, I will come in from the side.", "e14answer-1a"],
  ] },
  e14Mine: { who: 'enemy', lines: [
    ["He is on me! Flint, now!", "e14mine-1a"],
  ] },
  e14Right: { who: 'enemy', lines: [
    ["From his right, Flint. Keep his eyes on you.", "e14right-1a"],
  ] },
  stEnemy: { who: 'enemy', lines: [
    ["The roof is coming in! Get out! Get out!", "stenemy-1a"],
  ] },
  flakOpen: { who: 'jet', lines: [
    ["Flak. Keep turning.", "flakopen-1a"],
  ] },
  wonQm88: { who: 'awacs', lines: [
    ["The Palisade is yours. Four engines, Ember One. Do try to be gentle.", "wonqm88-1a"],
  ] },
  wonSv21: { who: 'awacs', lines: [
    ["The Foxglove is yours. I lost it on my own screen twice this morning.", "wonsv21-1a"],
  ] },
  wonCd33: { who: 'awacs', lines: [
    ["The Larkspur is yours. Look at something, and it is already pointing there.", "woncd33-1a"],
  ] },
  wonGw34: { who: 'awacs', lines: [
    ["The Riptide is yours, Ember One. The deck crew asked for you by name.", "wongw34-1a"],
  ] },
  wonLb09: { who: 'awacs', lines: [
    ["The Sundew is yours, Ember One. Mind you do not lose it in the grass.", "wonlb09-1a"],
  ] },
  wonHd90: { who: 'awacs', lines: [
    ["The Stormglass is yours. Tell me where you are going, and you will already have been.", "wonhd90-1a"],
  ] },
  wonPa60: { who: 'awacs', lines: [
    ["The Nettle is yours. Slow, low, and nobody will enjoy it but you.", "wonpa60-1a"],
  ] },
  wonNf12: { who: 'awacs', lines: [
    ["The Lantern is yours. Older than both of us, and it sees in the dark.", "wonnf12-1a"],
  ] },
  wonSj50: { who: 'awacs', lines: [
    ["The Slipjib is yours. It was built to win, Ember One. Try to keep up.", "wonsj50-2a"],
  ] },
  wonBx27: { who: 'awacs', lines: [
    ["The Halyard is yours. Put it in a turn, and leave it there. It will not mind.", "wonbx27-2a"],
  ] },
  a21Brief1: { who: 'awacs', lines: [
    ["We all went home, Ember One. Nobody told their fleet. It came up at first light, and it is steering for the Morrow.", "a21brief1-1a"],
  ] },
  a21Brief2: { who: 'awacs', lines: [
    ["Three tenders send up their aircraft, a flight at a time, for as long as they float. The Morrow can take a few hits. Not many.", "a21brief2-1a"],
  ] },
  a21Brief3: { who: 'awacs', lines: [
    ["Stay and meet the flights, or go and sink the tenders. I cannot choose that for you.", "a21brief3-1a"],
  ] },
  a21Go: { who: 'awacs', lines: [
    ["You are off the deck. Their first flight is half way here already. The tenders are sixteen kilometres behind it.", "a21go-1a"],
  ] },
  a21More: { who: 'awacs', lines: [
    ["Another flight is up from the tenders. Same road, same ship.", "a21more-1a"],
  ] },
  a21Hit: { who: 'awacs', lines: [
    ["The Morrow is hit. She says it is only paint. She would say that.", "a21hit-1a"],
  ] },
  a21Hit2: { who: 'awacs', lines: [
    ["She is hit again, Ember One. She has stopped making jokes.", "a21hit2-1a"],
  ] },
  a21Last: { who: 'awacs', lines: [
    ["The Morrow cannot take another one. Whatever you are doing, do it faster.", "a21last-1a"],
  ] },
  a21All: { who: 'awacs', lines: [
    ["That is the last of the tenders. Nothing more is coming up off that water.", "a21all-1a"],
  ] },
  a21Three: { who: 'awacs', lines: [
    ["They are going, Ember One. They are really going. All but three. Ember Two, behind you!", "a21three-1a"],
  ] },
  a21Chute: { who: 'awacs', lines: [
    ["I have a parachute, going down into the mist off Gull Rocks. Now I have lost it. Somebody write down the time.", "a21chute-1a"],
  ] },
  a21Quiet: { who: 'awacs', lines: [
    ["Sky clear. Three is going low to look, until the fuel runs out.", "a21quiet-1a"],
  ] },
  a21Home: { who: 'awacs', lines: [
    ["Come back to the ship. You are no use to anybody in the water with empty tanks.", "a21home-1a"],
  ] },
  a21Win: { who: 'awacs', lines: [
    ["The Morrow is still afloat, and so are you. Drink something hot, Ember One. We are going back out.", "a21win-1a"],
  ] },
  a22Brief1: { who: 'awacs', lines: [
    ["Ember Two is in the water off Gull Rocks, with a beacon, one small light, and no patience. The mist has come in on top.", "a22brief1-1a"],
  ] },
  a22Go: { who: 'awacs', lines: [
    ["The beacon is faint. It comes faster as you turn toward it. Close your eyes if it helps. Do not close your eyes.", "a22go-1a"],
  ] },
  a22Helis: { who: 'awacs', lines: [
    ["Two helicopters out of Kiln Head, Ember One, listening to the same beacon. Be there first.", "a22helis-1a"],
  ] },
  a22Voice: { who: 'awacs', lines: [
    ["I have listened to that voice for two years. It has never once talked back.", "a22voice-1a"],
  ] },
  a22Think: { who: 'awacs', lines: [
    ["I heard that too, Ember One. Come home. I want to think about it.", "a22think-1a"],
  ] },
  a22Win: { who: 'awacs', lines: [
    ["Everybody is back. I have counted twice. Good night, Ember One.", "a22win-1a"],
  ] },
  a23Brief1: { who: 'awacs', lines: [
    ["A courier leaves Kiln Head tonight with the Commodore's orders, and a storm to hide in. We want to know where it goes.", "a23brief1-1a"],
  ] },
  a23Brief3: { who: 'awacs', lines: [
    ["So do not crowd it, do not lose it, and whatever you do, Ember One, do not shoot it.", "a23brief3-1a"],
  ] },
  a23Go: { who: 'awacs', lines: [
    ["There it is, low on the water, going north. One small white light. Get in behind it, gently.", "a23go-1a"],
  ] },
  a23Rules: { who: 'awacs', lines: [
    ["When its wings rock, it is looking round. Be in the cloud, or down on the water, or somewhere else.", "a23rules-1a"],
  ] },
  a23Door: { who: 'awacs', lines: [
    ["It is going round Harrow. Right past our own front door. In this weather, nobody would have looked.", "a23door-1a"],
  ] },
  a23Two: { who: 'awacs', lines: [
    ["Two fighters are joining up with it. Stay well back, touch nothing, and let them get bored.", "a23two-1a"],
  ] },
  a23Lied: { who: 'awacs', lines: [
    ["Evensong. You just lied to one of your own.", "a23lied-1a"],
  ] },
  a23Again: { who: 'awacs', lines: [
    ["It saw you again. Any more of that and it will turn for home.", "a23again-1a"],
  ] },
  a23Losing: { who: 'awacs', lines: [
    ["You are losing it. Catch up, Ember One, and then fall back again.", "a23losing-1a"],
  ] },
  a23There: { who: 'awacs', lines: [
    ["Lights. Ships at anchor, under that cliff, where every chart I have shows water and nothing else. I am drawing on the chart now.", "a23there-1a"],
  ] },
  a23Polite: { who: 'awacs', lines: [
    ["They have seen you. All right, Ember One. You may stop being polite.", "a23polite-1a"],
  ] },
  a23Home: { who: 'awacs', lines: [
    ["Come home. The courier is down, and safe, and telling everybody what a quiet flight it was.", "a23home-1a"],
  ] },
  a23Win: { who: 'awacs', lines: [
    ["So that is where they live. Get some sleep, Ember One. We go tomorrow, with the lights out.", "a23win-1a"],
  ] },
  a24Brief1: { who: 'awacs', lines: [
    ["That harbour again, Ember One, at night and from the sea. There are two new hulls on the slip. They must never float.", "a24brief1-1a"],
  ] },
  a24Brief3: { who: 'awacs', lines: [
    ["Then Drover comes in for a passenger. Go in slow and dark. Your burner is a lamp too, Ember One.", "a24brief3-1a"],
  ] },
  a24Go: { who: 'awacs', lines: [
    ["No lights, no burner, no talking. That last one is for me.", "a24go-1a"],
  ] },
  a24Lit: { who: 'awacs', lines: [
    ["They have a light on you! Turn out of it!", "a24lit-1a"],
  ] },
  a24Dark: { who: 'awacs', lines: [
    ["There goes the power house. Four lamps out. Now the hulls, on the slip.", "a24dark-1a"],
  ] },
  a24Hulls: { who: 'awacs', lines: [
    ["Both hulls are burning. Whatever they were going to be, they are not.", "a24hulls-1a"],
  ] },
  a24Hello: { who: 'awacs', lines: [
    ["Drover is up. Evensong, this is Sundial. Hello.", "a24hello-1a"],
  ] },
  a24Out: { who: 'awacs', lines: [
    ["You are clear of it, both of you. Now you may use the burner.", "a24out-1a"],
  ] },
  a24Home: { who: 'awacs', lines: [
    ["The Morrow has put one light on for you. Only one. Do not be greedy.", "a24home-1a"],
  ] },
  a24Win: { who: 'awacs', lines: [
    ["There is a cat in my operations room, Ember One. It is sitting on the chart. I am leaving it there.", "a24win-1a"],
  ] },
  a25Brief1: { who: 'awacs', lines: [
    ["This is all of it, Ember One. The Commodore has put up everything that still flies, and it is coming to Harrow.", "a25brief1-1a"],
  ] },
  a25Brief3: { who: 'awacs', lines: [
    ["So stop the bombers first. After that, nobody has to shoot at anybody who is leaving. Good luck.", "a25brief3-1a"],
  ] },
  a25Go: { who: 'awacs', lines: [
    ["Four bombers, coming in off the sea. Everything else can wait.", "a25go-1a"],
  ] },
  a25Look: { who: 'awacs', lines: [
    ["Look at your screen. Some of them are turning. Leave those alone, Ember One, and more will.", "a25look-1a"],
  ] },
  a25Scared: { who: 'awacs', lines: [
    ["They saw that. Nobody is turning now. Leave the ones who leave.", "a25scared-1a"],
  ] },
  a25All: { who: 'awacs', lines: [
    ["Every aircraft on the field is up there with you, Ember One. The cook asked for one too.", "a25all-1a"],
  ] },
  a25Alone: { who: 'awacs', lines: [
    ["He wants you alone. Everybody else, stand back. That is an order.", "a25alone-1a"],
  ] },
  a25His: { who: 'awacs', lines: [
    ["He is turning away. It is your shot, Ember One, if you want it.", "a25his-1a"],
  ] },
  a25Shot: { who: 'awacs', lines: [
    ["He is down. That is the end of it, then.", "a25shot-1a"],
  ] },
  a25Empty: { who: 'awacs', lines: [
    ["Evensong says my screen is empty. I have told her that it is our screen. Come home, everybody.", "a25empty-1a"],
  ] },
  a25Win: { who: 'awacs', lines: [
    ["Harrow has all of you in sight. The kettle is on, and there is a cat on the runway. Mind the cat.", "a25win-1a"],
  ] },
  a25End1: { who: 'awacs', lines: [
    ["Ember One, Sundial. I have turned my screen off. I have not done that in two years.", "a25end1-1a"],
  ] },
  w21Stay: { who: 'wing', lines: [
    ["Two and Three will stay over the ship. Go where you will do the most harm.", "w21stay-1a"],
  ] },
  w21Hit: { who: 'wing', lines: [
    ["That was the wing. That was most of the wing. Ember Two is getting out.", "w21hit-1a"],
  ] },
  w22Near: { who: 'wing', lines: [
    ["I can hear an engine. Please be one of ours.", "w22near-1a"],
  ] },
  w22Found: { who: 'wing', lines: [
    ["There! Left a bit. No, the other left. That is my flare, Ember One. That is me!", "w22found-1a"],
  ] },
  w22Tea: { who: 'wing', lines: [
    ["Ember Two, aboard and dry. I would like it noted that I never let go of the light.", "w22tea-1a"],
  ] },
  w25Two: { who: 'wing', lines: [
    ["Ember Two, on your wing. They lent me a dry one.", "w25two-1a"],
  ] },
  w25Home: { who: 'wing', lines: [
    ["Nobody is going to believe a word of this. Again.", "w25home-1a"],
  ] },
  v21All: { who: 'evensong', lines: [
    ["All flights, this is Evensong. The carrier is the only thing out there that matters. Please do not die for anything else.", "v21all-1a"],
  ] },
  v21Home: { who: 'evensong', lines: [
    ["All three decks are gone. Anybody who can still hear me, turn for home. I will find you one.", "v21home-1a"],
  ] },
  v22Name: { who: 'evensong', lines: [
    ["Ember One, I am Evensong. I do for them what Sundial does for you. I told my flights to leave that raft. Not all of them listen.", "v22name-1a"],
  ] },
  v22Courier: { who: 'evensong', lines: [
    ["Sundial. A courier leaves tomorrow, into the storm, with orders I want nobody to carry out. I can only tell you when.", "v22courier-1a"],
  ] },
  v23Brief2: { who: 'evensong', lines: [
    ["It flies alone, and it looks round. Keep well back. If it sees you it will turn for home, and I will have lied for nothing.", "v23brief2-1a"],
  ] },
  v23Boy: { who: 'evensong', lines: [
    ["The pilot is nineteen. There is only one thing he is good at, and you are watching it.", "v23boy-1a"],
  ] },
  v23Nobody: { who: 'evensong', lines: [
    ["There is nobody behind you. Keep your eyes on the water.", "v23nobody-1a"],
  ] },
  v23After: { who: 'evensong', lines: [
    ["I just looked after one of my own.", "v23after-1a"],
  ] },
  v24Brief2: { who: 'evensong', lines: [
    ["There are six lamps, and gunners who can only hit what a lamp is on. The power house on the beach feeds four of them.", "v24brief2-1a"],
  ] },
  v24Mind: { who: 'evensong', lines: [
    ["That is my harbour you are in, Ember One. Mind the cliff.", "v24mind-1a"],
  ] },
  v24Found: { who: 'evensong', lines: [
    ["They have worked out who has been talking to you. I am on the mole, with a suitcase. And a cat.", "v24found-1a"],
  ] },
  v24Hello: { who: 'evensong', lines: [
    ["Hello, Sundial. I always thought you would sound older.", "v24hello-1a"],
  ] },
  v25Brief2: { who: 'evensong', lines: [
    ["I know every one of those pilots by name. Give me a little time on the radio, and some of them will go home.", "v25brief2-1a"],
  ] },
  v25Speak: { who: 'evensong', lines: [
    ["This is Evensong, for the last time. I said I would find you a home. It is wherever you came from. Go there.", "v25speak-1a"],
  ] },
  v25Thanks: { who: 'evensong', lines: [
    ["Thank you, Tern Four. Thank you, Tern Five. Mind the wind on the way in.", "v25thanks-1a"],
  ] },
  v25Last: { who: 'evensong', lines: [
    ["That is the last of mine. What is left up there is his own guard, and they never did listen to me.", "v25last-1a"],
  ] },
  v25Come: { who: 'evensong', lines: [
    ["It is over, old friend. Turn for home. I will find you one.", "v25come-1a"],
  ] },
  v25Gone: { who: 'evensong', lines: [
    ["He has gone off the edge of the screen. Thank you. I mean that.", "v25gone-1a"],
  ] },
  v25End2: { who: 'evensong', lines: [
    ["It was a pleasure to be on the other side of you, Ember One. It is a greater one not to be.", "v25end2-1a"],
  ] },
  d22Brief2: { who: 'drover', lines: [
    ["Drover One here. They have put floats on the old lady. Find me the light, and I will set her down beside it.", "d22brief2-1a"],
  ] },
  d22Brief3: { who: 'drover', lines: [
    ["I will sit there for a minute like a duck, Ember One. Keep everybody off me.", "d22brief3-1a"],
  ] },
  d22Fire: { who: 'drover', lines: [
    ["Somebody is shooting at my floats, Ember One. I only have the two.", "d22fire-1a"],
  ] },
  d22In: { who: 'drover', lines: [
    ["I see your flare. Drover One is coming down. Nobody rock the water.", "d22in-1a"],
  ] },
  d22Down: { who: 'drover', lines: [
    ["We are on the water. Hatch is open. Give us a minute.", "d22down-1a"],
  ] },
  d22Boot: { who: 'drover', lines: [
    ["Somebody has hold of a boot.", "d22boot-1a"],
  ] },
  d22Aboard: { who: 'drover', lines: [
    ["Got you! Soaked through, and complaining. Hold on to something, we are going.", "d22aboard-1a"],
  ] },
  d22Up: { who: 'drover', lines: [
    ["She is up. Oh, you lovely old thing. You lovely, heavy old thing.", "d22up-1a"],
  ] },
  d24Fire: { who: 'drover', lines: [
    ["They are shooting at us, Ember One. The cat has noticed.", "d24fire-1a"],
  ] },
  d24In: { who: 'drover', lines: [
    ["Nobody said anything about a cat. Drover One, coming down.", "d24in-1a"],
  ] },
  d24Down: { who: 'drover', lines: [
    ["On the water. I see one very small suitcase, and one very cross cat.", "d24down-1a"],
  ] },
  d24Aboard: { who: 'drover', lines: [
    ["Both aboard. The cat has my seat. We are going.", "d24aboard-1a"],
  ] },
  e22Ace: { who: 'enemy', lines: [
    ["Evensong does not give me orders. Nobody has given me orders since the Nightwharf.", "e22ace-1a"],
  ] },
  c23Behind: { who: 'courier', lines: [
    ["Evensong, this is Courier. Is there somebody behind me?", "c23behind-1a"],
  ] },
  c23What: { who: 'courier', lines: [
    ["What was that? There was something there. There was!", "c23what-1a"],
  ] },
  c24Lost: { who: 'commodore', lines: [
    ["Evensong. You were the only one who ever answered me at night.", "c24lost-1a"],
  ] },
  c25In: { who: 'commodore', lines: [
    ["Ember One. You took my ship, my harbour, and the only voice I ever listened to. Come up here.", "c25in-1a"],
  ] },
  c25Half: { who: 'commodore', lines: [
    ["I had a harbour that could fly. Do you know what that was like, of a morning?", "c25half-1a"],
  ] },
  c25Go: { who: 'commodore', lines: [
    ["Then read me the heading, Evensong. Slowly.", "c25go-1a"],
  ] },
  r25Seven: { who: 'oldseven', lines: [
    ["That is a good aircraft you have there. I should know. On your left, Ember One.", "r25seven-1a"],
  ] },
  r25Magpie: { who: 'magpie', lines: [
    ["It seems my number is on your side of the sky today. Move over.", "r25magpie-1a"],
  ] },
  r25Wren: { who: 'wren', lines: [
    ["I could hear the noise from Cleftmoor. Is there room for one more?", "r25wren-1a"],
  ] },
  r25Toll: { who: 'tollgate', lines: [
    ["The strait is closed today. I came to see who was making all that noise over it.", "r25toll-1a"],
  ] },
  scSnap: { who: 'awacs', lines: [
    ["Slow, throttle and brake together, stick hard over. The nose snaps round. It costs you your speed.", "scsnap-1a"],
  ] },
  eRattled: { who: 'enemy', lines: [
    ["Tracer! He is right behind me!", "erattled-1a", "erattled-1b"],
  ] },
  eStopped: { who: 'enemy', lines: [
    ["He just stopped! Where did he go?", "estopped-1a", "estopped-1b"],
  ] },
  eLast: { who: 'enemy', lines: [
    ["Just you and me, then.", "elast-1a", "elast-1b"],
  ] },
  wRoll: { who: 'wing', lines: [
    ["That is all of them. Nice shooting, Ember One.", "wroll-1a", "wroll-1b"],
  ] },
  wSnap: { who: 'wing', lines: [
    ["How did you do that? Do that again.", "wsnap-1a", "wsnap-1b"],
  ] },
  a3Twelve: { who: 'awacs', lines: [
    ["Twelve left, Ember One. Somebody is coming to see what you have done with the others.", "a3twelve-1a"],
  ] },
  a3Blind: { who: 'awacs', lines: [
    ["He was flying them, Ember One. All of them. They do not know where they are. Quickly, now.", "a3blind-1a"],
  ] },
  d5Call: { who: 'drover', lines: [
    ["Harrow, this is Drover One. I have one engine on fire, and no wheels, and I would quite like to land. Are you busy?", "d5call-1a"],
  ] },
  a5Drover: { who: 'awacs', lines: [
    ["Ember One, that light over the sea is ours. Two of theirs have seen it too. Keep them off him.", "a5drover-1a"],
  ] },
  d5Down: { who: 'drover', lines: [
    ["We are down. I would not call it a landing. But we are down. Thank you, Ember One.", "d5down-1a"],
  ] },
  a5Lost: { who: 'awacs', lines: [
    ["Drover One is in the water. They are all out of it, I can see the raft. Keep holding, Ember One.", "a5lost-1a"],
  ] },
  m15Brief1: { who: 'awacs', lines: [
    ["The yard under the falls built four more hulls, Ember One. We took them for ferries. They are not ferries.", "m15brief1-1a"],
  ] },
  m15Brief2: { who: 'awacs', lines: [
    ["They ride on the air under their own wings, five metres up, at five hundred and seventy. And they are running for the Morrow.", "m15brief2-1a"],
  ] },
  m15Brief3: { who: 'awacs', lines: [
    ["You cannot lock them from high up. Come down to the water, and meet them head on if you can. Their guns do not reach in front.", "m15brief3-1a"],
  ] },
  m15Go: { who: 'awacs', lines: [
    ["There is the first, right in the sun. It looks like weather. It is not weather.", "m15go-1a"],
  ] },
  m15Astern: { who: 'awacs', lines: [
    ["It is rolling charges off the stern! Do not sit behind it.", "m15astern-1a"],
  ] },
  m15One: { who: 'awacs', lines: [
    ["That is one. It went over like a door in the wind. The next two have split up.", "m15one-1a"],
  ] },
  m15Two: { who: 'awacs', lines: [
    ["One to the left, one to the right, both for the ship. Pick one, and be quick about it.", "m15two-1a"],
  ] },
  m15Through: { who: 'awacs', lines: [
    ["One is through. The Morrow is hit. She says nothing at all, which is worse.", "m15through-1a"],
  ] },
  m15Last: { who: 'awacs', lines: [
    ["The last one is not running, Ember One. It is looking for you.", "m15last-1a"],
  ] },
  m15Run: { who: 'awacs', lines: [
    ["It has had enough of you. It is going for the ship. Stop it!", "m15run-1a"],
  ] },
  m15Done: { who: 'awacs', lines: [
    ["That is all four. Look at that. The sea is putting itself back.", "m15done-1a"],
  ] },
  m15Home: { who: 'awacs', lines: [
    ["Come up out of the spray, Ember One, and come home. The Morrow says you will want a towel.", "m15home-1a"],
  ] },
  m15Win: { who: 'awacs', lines: [
    ["Nothing left on that slip, and nothing left off it. I think that is the yard done. I have said that before.", "m15win-1a"],
  ] },
  d22Behind: { who: 'drover', lines: [
    ["They are behind us now, Ember One. This is as fast as she goes. This is all of it.", "d22behind-1a"],
  ] },
  a23Back: { who: 'awacs', lines: [
    ["It is turning round, Ember One. It is coming straight back at you. Down on the water, and let it go over.", "a23back-1a"],
  ] },
  c23Look: { who: 'courier', lines: [
    ["I am only going back to look. I always go back to look.", "c23look-1a"],
  ] },
  v23Fly: { who: 'evensong', lines: [
    ["You see? Only weather. Fly on.", "v23fly-1a"],
  ] },
  cPair: { who: 'awacs', lines: [
    ["Two of ours ahead of you with fighters on their tails. Get them off.", "cpair-1a"],
  ] },
  cPairOk: { who: 'awacs', lines: [
    ["They are clear. They will stay with you for a while.", "cpairok-1a"],
  ] },
  cRaider: { who: 'awacs', lines: [
    ["One bomber, heading for the airfield. Do not let it get there.", "craider-1a"],
  ] },
  cRaiderOff: { who: 'awacs', lines: [
    ["One bomber, turning for home. Do not let it get away.", "craideroff-1a"],
  ] },
  cRaiderOk: { who: 'awacs', lines: [
    ["The bomber is down. Good work.", "craiderok-1a"],
  ] },
  cRaiderNo: { who: 'awacs', lines: [
    ["It got through, Ember One. We will patch up what we can.", "craiderno-1a"],
  ] },
  cCourier: { who: 'awacs', lines: [
    ["One jet, low, running for home with pictures of our field. Catch him.", "ccourier-1a"],
  ] },
  cCourierNo: { who: 'awacs', lines: [
    ["He is gone. Let him go.", "ccourierno-1a"],
  ] },
  cDuel: { who: 'awacs', lines: [
    ["One ace ahead of you, all alone. He says he is waiting for you.", "cduel-1a"],
  ] },
  cDuelNo: { who: 'awacs', lines: [
    ["He is leaving. Another day, then.", "cduelno-1a"],
  ] },
  cShips: { who: 'awacs', lines: [
    ["A small convoy, and nobody flying over it. One cargo ship will do.", "cships-1a"],
  ] },
  cTwo: { who: 'awacs', lines: [
    ["I have two calls, Ember One. Take the one you want.", "ctwo-1a"],
  ] },
  mSkimmer: { who: 'awacs', lines: [
    ["Something big on the water, Ember One, and fast. Come down low to lock it. Stay out of its wake.", "mskimmer-1a"],
  ] },
  w1Home: { who: 'wing', lines: [
    ["Two and Three are out of fuel, Ember One. It is all yours. Pretty evening for it.", "w1home-1a"],
  ] },
  a2Field: { who: 'awacs', lines: [
    ["Harrow is firing, Ember One. They can see them from the runway. It should not have to come to that.", "a2field-1a"],
  ] },
  rvMagpieTwo: { who: 'magpie', lines: [
    ["One for sorrow, two for joy! Which of us is it, Ember One?", "rvmagpietwo-1a"],
  ] },
  rvMagpieTin: { who: 'magpie', lines: [
    ["Ha! That one was mostly tin. I had a lamp in it and everything.", "rvmagpietin-1a"],
  ] },
  rvTollgateGate: { who: 'tollgate', lines: [
    ["Come along, then. Mind the gate. It bites.", "rvtollgategate-1a"],
  ] },
  rvTollgateSunk: { who: 'tollgate', lines: [
    ["My gatehouse. There was a kettle on in there.", "rvtollgatesunk-1a"],
  ] },
  a4Powder: { who: 'awacs', lines: [
    ["The middle one rides low, and the others keep their distance. That is ammunition. Do not be near it when it goes.", "a4powder-1a"],
  ] },
  a4Clear: { who: 'awacs', lines: [
    ["It is going! Get clear, get clear!", "a4clear-1a"],
  ] },
  a4Boom: { who: 'awacs', lines: [
    ["I felt that through the floor. I am four hundred kilometres away.", "a4boom-1a"],
  ] },
  a6Rail: { who: 'awacs', lines: [
    ["Ember One, something is standing up on the south slope, and it is no tent pole. Burn it before it goes.", "a6rail-1a"],
  ] },
  a6Burnt: { who: 'awacs', lines: [
    ["I saw that from here. So did everybody, I should think.", "a6burnt-1a"],
  ] },
  a6Away: { who: 'awacs', lines: [
    ["It is up! Low over the sea, for Harrow. Catch it if you can.", "a6away-1a"],
  ] },
  a6Caught: { who: 'awacs', lines: [
    ["That was Harrow saying thank you. They were under the tables.", "a6caught-1a"],
  ] },
  a6Gone: { who: 'awacs', lines: [
    ["Harrow got it, at the third try. Leave it to them, and finish your own.", "a6gone-1a"],
  ] },
  a7Cold: { who: 'awacs', lines: [
    ["That is their leader, on his own, and his guns are cold. I think he wants to look at you. Let him.", "a7cold-1a"],
  ] },
  a7Two: { who: 'awacs', lines: [
    ["And there are the other two, behind you. He did not come alone after all.", "a7two-1a"],
  ] },
  e7Bow: { who: 'enemy', lines: [
    ["Good hands. Now, then. Shall we?", "e7bow-1a"],
  ] },
  e7Shot: { who: 'enemy', lines: [
    ["No manners, then. As you like.", "e7shot-1a"],
  ] },
  d8Engine: { who: 'drover', lines: [
    ["Two has lost an engine. He is dropping back, and I cannot wait for him. Ember One, he is yours.", "d8engine-1a"],
  ] },
  d8Load: { who: 'drover', lines: [
    ["There goes his load. Harrow, those were your tractors. We are sorry about the tractors.", "d8load-1a"],
  ] },
  d8Back: { who: 'drover', lines: [
    ["Two is back in the line, and lighter for it. Thank you, Ember One. He says so too.", "d8back-1a"],
  ] },
  d9Lamp: { who: 'drover', lines: [
    ["That lamp on the water is my second pilot, Ember One. He drew the short straw. Fly right over him and you are through.", "d9lamp-1a"],
  ] },
  d9Over: { who: 'drover', lines: [
    ["He says thank you for the spray. He says other things as well.", "d9over-1a"],
  ] },
  cLift: { who: 'awacs', lines: [
    ["One of our transports is coming in with fighters behind it. Stay with it.", "clift-1a"],
  ] },
  cLiftOk: { who: 'awacs', lines: [
    ["It is in. Every one of them got home because of you.", "cliftok-1a"],
  ] },
  cLiftNo: { who: 'awacs', lines: [
    ["We have lost the transport. Get the ones who did it.", "cliftno-1a"],
  ] },
  cSwarm: { who: 'awacs', lines: [
    ["A swarm of drones, all making for the town. Stop as many as you can.", "cswarm-1a"],
  ] },
  cSwarmOk: { who: 'awacs', lines: [
    ["That is all of them. The town will not even know.", "cswarmok-1a"],
  ] },
  cSwarmNo: { who: 'awacs', lines: [
    ["Too many got through. The harbour is burning.", "cswarmno-1a"],
  ] },
  cSkim: { who: 'awacs', lines: [
    ["A skimmer, running for home. Get down to the water and stop it.", "cskim-1a"],
  ] },
  cCross: { who: 'awacs', lines: [
    ["Nightwharf is crossing ahead of you. What you shoot off it now, it will not have later.", "ccross-1a"],
  ] },
  cCrossOff: { who: 'awacs', lines: [
    ["It is leaving. We will see it again.", "ccrossoff-1a"],
  ] },
  a10Glow: { who: 'awacs', lines: [
    ["There is blue fire on its masts, Ember One. The storm has found it.", "a10glow-1a", "a10glow-1b"],
  ] },
  a10Dark: { who: 'awacs', lines: [
    ["It has been struck! Every lamp on it is out, and its guns are dead. Go in, now, go in!", "a10dark-1a", "a10dark-1b"],
  ] },
  a10Back: { who: 'awacs', lines: [
    ["Its lamps are coming back. So are the guns. Watch yourself.", "a10back-1a", "a10back-1b"],
  ] },
  d10Home: { who: 'drover', lines: [
    ["Morning, Ember One. A good many of us are only here because of you. We thought somebody should come and fetch you.", "d10home-1a", "d10home-1b"],
  ] },
  a21Fleet: { who: 'awacs', lines: [
    ["We all went home. Nobody told the rest of their fleet. It went north into the ice, and now it is steering for the Morrow.", "a21fleet-1a"],
  ] },
  a21Down: { who: 'awacs', lines: [
    ["I have a parachute, going down among the icebergs. Now the mist has it. Somebody write down the time.", "a21down-1a"],
  ] },
  a22Ice: { who: 'awacs', lines: [
    ["Ember Two is in the water among the icebergs, with a beacon, one small light, and no patience. The mist has come in on top.", "a22ice-1a"],
  ] },
  a22Two: { who: 'awacs', lines: [
    ["Two helicopters, off one of their ships, listening to the same beacon. Be there first, Ember One.", "a22two-1a"],
  ] },
  a23Off: { who: 'awacs', lines: [
    ["There it is, low on the water, going west. One small white light. Get in behind it, gently.", "a23off-1a"],
  ] },
  a23Round: { who: 'awacs', lines: [
    ["Out of the storm, and all the way round Hoarfell, close in under the cliffs. Nobody would have looked for it there.", "a23round-1a"],
  ] },
  a23Sound: { who: 'awacs', lines: [
    ["It is going up the Long Sound, right past the windows of Candle Bay. Mind the walls, Ember One.", "a23sound-1a"],
  ] },
  a23Found: { who: 'awacs', lines: [
    ["So that is where they live. Get some sleep, Ember One. We go there on the first black night, with the lights out.", "a23found-1a"],
  ] },
  a25North: { who: 'awacs', lines: [
    ["This is all of it. The Commodore has put up everything that still flies, and it is coming for Candle Bay, because we are there.", "a25north-1a"],
  ] },
  w25Stars: { who: 'wing', lines: [
    ["The stars are going out, One. In a row.", "w25stars-1a"],
  ] },
  a25What: { who: 'awacs', lines: [
    ["Ember One, what am I looking at? It is behind the lights. It is... no. That cannot be one thing.", "a25what-1a"],
  ] },
  v25Night: { who: 'evensong', lines: [
    ["That is the Long Night. They told me she was never finished.", "v25night-1a"],
  ] },
  a25Decks: { who: 'awacs', lines: [
    ["A thousand metres of her. The guns hang along her keel. Begin there, and keep moving.", "a25decks-1a"],
  ] },
  a25Engines: { who: 'awacs', lines: [
    ["Her guns are burning, and she has not even turned her head. The engines, Ember One.", "a25engines-1a"],
  ] },
  c25No: { who: 'commodore', lines: [
    ["There is no home in that direction, Evensong. There never was. Hold your course.", "c25no-1a"],
  ] },
  a25Heart: { who: 'awacs', lines: [
    ["Her side is open. I can see her ribs, and a light behind them. That is her heart.", "a25heart-1a"],
  ] },
  a25Fall: { who: 'awacs', lines: [
    ["All her lamps are out. She is coming down. Get out from under her!", "a25fall-1a"],
  ] },
  v25Heading: { who: 'evensong', lines: [
    ["Two four zero, old friend. Deep water, and nobody under you. I will stay on the line.", "v25heading-1a"],
  ] },
  v25Sea: { who: 'evensong', lines: [
    ["He held her nose up until she was past the last boat. He did not have to do that.", "v25sea-1a"],
  ] },
  a25Papers: { who: 'awacs', lines: [
    ["The boats are out, picking up his people. One of them has brought in a chest of paper, and none of it is his.", "a25papers-1a"],
  ] },
  a25Deck: { who: 'awacs', lines: [
    ["The Morrow has all of you in sight. The kettle is on, and there is a cat on the deck. Mind the cat.", "a25deck-1a"],
  ] },
  a26Brief1: { who: 'awacs', lines: [
    ["Somebody up on the glacier hears every flight we make. Three listening posts, Ember One, under nets and a good deal of snow.", "a26brief1-1a"],
  ] },
  v26Brief2: { who: 'evensong', lines: [
    ["They sit in the dark and listen, and they must not light a stove. They all light a stove. Look for the smoke.", "v26brief2-1a"],
  ] },
  a26Brief3: { who: 'awacs', lines: [
    ["Until those three are deaf, no one follows anyone anywhere. Go and find them. Fly quietly.", "a26brief3-1a"],
  ] },
  a26Go: { who: 'awacs', lines: [
    ["There is nothing on my screen up there, and there never was. This one is for your eyes, Ember One.", "a26go-1a"],
  ] },
  v26Breath: { who: 'evensong', lines: [
    ["Smoke goes straight up. Snow goes with the wind. It took me a winter to see the difference.", "v26breath-1a"],
  ] },
  a26There: { who: 'awacs', lines: [
    ["The snow has come off it! There it is. Come round, and put it out.", "a26there-1a"],
  ] },
  a26Heard: { who: 'awacs', lines: [
    ["They heard that, Ember One. So did I. A patrol is turning your way.", "a26heard-1a"],
  ] },
  a26One: { who: 'awacs', lines: [
    ["One of them has gone quiet. Two more.", "a26one-1a"],
  ] },
  a26Two: { who: 'awacs', lines: [
    ["That is two. The last one knows it is the last one.", "a26two-1a"],
  ] },
  a26Quiet: { who: 'awacs', lines: [
    ["Three. Nobody is listening now. You may make all the noise you like.", "a26quiet-1a"],
  ] },
  e26Blind: { who: 'enemy', lines: [
    ["The posts do not answer. All patrols, to the glacier. All of you!", "e26blind-1a"],
  ] },
  v26Tern: { who: 'evensong', lines: [
    ["I have told the patrol that it was only a snow slide. They have looked out of the window.", "v26tern-1a"],
  ] },
  a26Home: { who: 'awacs', lines: [
    ["Come home while it still snows, Ember One. It covers you as well.", "a26home-1a"],
  ] },
  a26Win: { who: 'awacs', lines: [
    ["Quiet, at last. I had forgotten what it sounds like. Well done, Ember One.", "a26win-1a"],
  ] },
  a27Brief1: { who: 'awacs', lines: [
    ["Six ships, Ember One, bringing that harbour under the cliff everything it waits for. And the north coast is frozen shut.", "a27brief1-1a"],
  ] },
  a27Brief2: { who: 'awacs', lines: [
    ["The first of them is an icebreaker, and the other five live in the water she opens. Stop her, and they stop.", "a27brief2-1a"],
  ] },
  v27Brief3: { who: 'evensong', lines: [
    ["There are four hundred people on those ships. The ice will not hurt them. It will only keep them.", "v27brief3-1a"],
  ] },
  a27Go: { who: 'awacs', lines: [
    ["Leave the five alone. I know they are shooting at you. Only the first one matters.", "a27go-1a"],
  ] },
  a27Stern: { who: 'awacs', lines: [
    ["She is built to push, so all of her thickness is in front. Go in from behind.", "a27stern-1a"],
  ] },
  v27Crew: { who: 'evensong', lines: [
    ["Her captain has put his crew in the boats already. He is only being stubborn now.", "v27crew-1a"],
  ] },
  a27Late: { who: 'awacs', lines: [
    ["I can see open water in front of her. So can she. Hurry, Ember One.", "a27late-1a"],
  ] },
  a27Stopped: { who: 'awacs', lines: [
    ["She is stopped. Now watch the ice, Ember One. It has been waiting all morning.", "a27stopped-1a"],
  ] },
  e27Walk: { who: 'enemy', lines: [
    ["This is the second ship. We are stuck fast. The cook has gone for a walk.", "e27walk-1a"],
  ] },
  v27Tea: { who: 'evensong', lines: [
    ["All five, fast in the ice. They have put the kettles on. I can hear it from here.", "v27tea-1a"],
  ] },
  a27Home: { who: 'awacs', lines: [
    ["They will be there until the spring. Come home, Ember One. We have a stove as well.", "a27home-1a"],
  ] },
  a27Win: { who: 'awacs', lines: [
    ["Five ships stopped, and you fired at one. I like that kind of arithmetic.", "a27win-1a"],
  ] },
  a28Brief1: { who: 'awacs', lines: [
    ["The little town in the Long Sound has seven boats out tonight, Ember One, and somebody has told the Commodore whose fish we eat.", "a28brief1-1a"],
  ] },
  d28Brief2: { who: 'drover', lines: [
    ["Drover One, tied up at the quay. They will not put the lamps out until the last boat is in. They never have.", "d28brief2-1a"],
  ] },
  a28Brief3: { who: 'awacs', lines: [
    ["So the lamps stay lit, and everybody can see them. Everybody. Hold the sky, Ember One.", "a28brief3-1a"],
  ] },
  a28Go: { who: 'awacs', lines: [
    ["There they are, a light each, coming up the Sound. They do not go any faster than that. I asked.", "a28go-1a"],
  ] },
  d28Lamps: { who: 'drover', lines: [
    ["They steer by the lamps, Ember One. If the quay goes dark, the boats stop where they are.", "d28lamps-1a"],
  ] },
  v28Why: { who: 'evensong', lines: [
    ["I have told my flights that it is a fishing town. Two of them asked me what kind of fish.", "v28why-1a"],
  ] },
  d28Dark: { who: 'drover', lines: [
    ["The lamps are out! Give us a moment. There is a boy up a ladder with a lantern.", "d28dark-1a"],
  ] },
  d28Lost: { who: 'drover', lines: [
    ["One of the lights on the water has gone out. We are putting a boat off to look.", "d28lost-1a"],
  ] },
  d28Lost2: { who: 'drover', lines: [
    ["Another one. There are people on this quay counting, Ember One.", "d28lost2-1a"],
  ] },
  d28One: { who: 'drover', lines: [
    ["That is six of them tied up. There is one light still out there. It is not moving very much.", "d28one-1a"],
  ] },
  d28Engine: { who: 'drover', lines: [
    ["She has a bad engine, and he is hitting it with a hammer. Keep them off him.", "d28engine-1a"],
  ] },
  d28Runs: { who: 'drover', lines: [
    ["It runs! He says it was the hammer. Bring her in, Ember One.", "d28runs-1a"],
  ] },
  d28All: { who: 'drover', lines: [
    ["That is all of them. Now look down, Ember One. They are putting out the lamps for you.", "d28all-1a"],
  ] },
  a28Home: { who: 'awacs', lines: [
    ["Every lamp in that town has gone out, one after another. I have never been so glad of the dark.", "a28home-1a"],
  ] },
  a28Win: { who: 'awacs', lines: [
    ["There is a box of fish on the deck with your number on it. Do not ask me how.", "a28win-1a"],
  ] },
  a29Brief1: { who: 'awacs', lines: [
    ["He has one boat left, Ember One, in a cave behind the ice at the head of the Long Sound. She leaves this morning.", "a29brief1-1a"],
  ] },
  v29Brief2: { who: 'evensong', lines: [
    ["You cannot shoot into it. I have seen it. But the ice over the door is only leaning there.", "v29brief2-1a"],
  ] },
  a29Brief3: { who: 'awacs', lines: [
    ["Three slabs. Hit them, and let the glacier shut the door. And then climb, because it will not wait for you.", "a29brief3-1a"],
  ] },
  a29Go: { who: 'awacs', lines: [
    ["Up the Sound, and stay between the walls. The ice is at the far end. You cannot miss it.", "a29go-1a"],
  ] },
  v29Boat: { who: 'evensong', lines: [
    ["They have cast off the first line. She is slow to turn in there. You have a little time.", "v29boat-1a"],
  ] },
  a29Front: { who: 'awacs', lines: [
    ["That is the front of the glacier. Sixty metres of it, and none of it in a good mood.", "a29front-1a"],
  ] },
  a29One: { who: 'awacs', lines: [
    ["There goes the first! Look at that. No, do not look at that. Climb!", "a29one-1a"],
  ] },
  v29Two: { who: 'evensong', lines: [
    ["Two. I can hear it cracking over their radio. They are running up the steps, all of them.", "v29two-1a"],
  ] },
  v29Late: { who: 'evensong', lines: [
    ["Her bow is out of the cave, Ember One. Now, if you would.", "v29late-1a"],
  ] },
  a29Shut: { who: 'awacs', lines: [
    ["The door is shut. It will open again in about four hundred years.", "a29shut-1a"],
  ] },
  c29Boat: { who: 'commodore', lines: [
    ["That was my last boat. She had a name, Ember One. You might have asked.", "c29boat-1a"],
  ] },
  v29Ask: { who: 'evensong', lines: [
    ["She was called Patience. He has none left now.", "v29ask-1a"],
  ] },
  a29Home: { who: 'awacs', lines: [
    ["Come home over the snow. The Sound is full of ice, and most of it is still moving.", "a29home-1a"],
  ] },
  a29Win: { who: 'awacs', lines: [
    ["No ships, no boats, and no harbour. He has only his aircraft now. That is what worries me.", "a29win-1a"],
  ] },
  a30Brief1: { who: 'awacs', lines: [
    ["There is a village on the west side, Ember One, called Thole, and one road out of it. His last guns are dug in above the road.", "a30brief1-1a"],
  ] },
  v30Brief2: { who: 'evensong', lines: [
    ["They are under the rock. Bombs, missiles, nothing gets in there. I was there when they tried it.", "v30brief2-1a"],
  ] },
  a30Brief3: { who: 'awacs', lines: [
    ["But there is a winter of snow hanging over the edge above them. Not over all of it, mind. One piece hangs over the village.", "a30brief3-1a"],
  ] },
  a30Go: { who: 'awacs', lines: [
    ["Climb, Ember One. What you want is at the top of the wall, not at the bottom.", "a30go-1a"],
  ] },
  v30Rock: { who: 'evensong', lines: [
    ["North, middle, south: three batteries. The fourth piece of snow is over the church. They ring the bell very softly.", "v30rock-1a"],
  ] },
  d30Off: { who: 'drover', lines: [
    ["Drover One here. They have given me a lorry. We are going now, before the soup freezes.", "d30off-1a"],
  ] },
  a30One: { who: 'awacs', lines: [
    ["That was a winter, all at once. One battery gone. Two more.", "a30one-1a"],
  ] },
  v30Two: { who: 'evensong', lines: [
    ["Two. The third has stopped shooting to look up.", "v30two-1a"],
  ] },
  d30Lorry: { who: 'drover', lines: [
    ["We have lost a lorry! The driver is on mine. Do something about those guns!", "d30lorry-1a"],
  ] },
  a30Lost: { who: 'awacs', lines: [
    ["Another lorry. They cannot turn round on that road, Ember One. They can only go on.", "a30lost-1a"],
  ] },
  d30Open: { who: 'drover', lines: [
    ["The road is open! White, but open. Foot down, everybody.", "d30open-1a"],
  ] },
  v30Told: { who: 'evensong', lines: [
    ["He has sent aircraft for the lorries. I told them it was soup. Some of them turned round.", "v30told-1a"],
  ] },
  d30Through: { who: 'drover', lines: [
    ["All in. I have never been so slow or so frightened. Give me back my aircraft.", "d30through-1a"],
  ] },
  a30Home: { who: 'awacs', lines: [
    ["Thole is ringing its bell, Ember One. Loudly. I think that is for you.", "a30home-1a"],
  ] },
  a30Win: { who: 'awacs', lines: [
    ["That was the last thing he had on the ground. Tomorrow it will be the sky.", "a30win-1a"],
  ] },
  a31Brief1: { who: 'awacs', lines: [
    ["The Charter pays for its fleets with oil, Ember One, and the oil goes out at Kettle Point.", "a31brief1-1a"],
  ] },
  v31Brief2: { who: 'evensong', lines: [
    ["Nine guns round one harbour. They have never been shot at before. They will be keen.", "v31brief2-1a"],
  ] },
  a31Brief3: { who: 'awacs', lines: [
    ["Clear the sky, then the guns. There may be somebody else out there. Try not to hit them.", "a31brief3-1a"],
  ] },
  a31Go: { who: 'awacs', lines: [
    ["Good morning, Ember One. Desert ahead, drones over it. Go and knock.", "a31go-1a"],
  ] },
  v31Count: { who: 'evensong', lines: [
    ["They are counting you on the radio. So far they make it one.", "v31count-1a"],
  ] },
  q31One: { who: 'quartermaster', lines: [
    ["One aircraft. Enter it under breakages, please.", "q31one-1a"],
  ] },
  v31Two: { who: 'evensong', lines: [
    ["Two more, on your right. Somebody has signed for them.", "v31two-1a"],
  ] },
  a31Sky: { who: 'awacs', lines: [
    ["The sky is ours. Now the guns, from the outside in.", "a31sky-1a"],
  ] },
  a31Who: { who: 'awacs', lines: [
    ["Three aircraft, very low, very slow. Not ours. Not theirs either. Hold your fire.", "a31who-1a"],
  ] },
  t31Hello: { who: 'tamarisk', lines: [
    ["Good morning! Tamarisk, out of the inland. We heard a noise. Is this a private party?", "t31hello-1a"],
  ] },
  t31Lamps: { who: 'tamarisk', lines: [
    ["Lamps on, children. Let them see us. They have never hit anything they could see.", "t31lamps-1a"],
  ] },
  w31Mad: { who: 'wing', lines: [
    ["She has her landing lights on. Over nine guns. In that.", "w31mad-1a"],
  ] },
  a31Guns: { who: 'awacs', lines: [
    ["Kettle Point has gone quiet. Somebody down there is waving a shirt.", "a31guns-1a"],
  ] },
  v31Five: { who: 'evensong', lines: [
    ["Five from the Saltglass. The voice that sent them asked for receipts.", "v31five-1a"],
  ] },
  t31Stay: { who: 'tamarisk', lines: [
    ["We will stay and watch. My aircraft is older than you are, dear. She does not like to be hurried.", "t31stay-1a"],
  ] },
  q31Six: { who: 'quartermaster', lines: [
    ["That is eleven. I had allowed for four.", "q31six-1a"],
  ] },
  a31Shore: { who: 'awacs', lines: [
    ["That is the shore. Well flown, Ember One. And you, whoever you are.", "a31shore-1a"],
  ] },
  t31Name: { who: 'tamarisk', lines: [
    ["Tamarisk Lead. They are our wells they are selling, you see. We would like them back.", "t31name-1a"],
  ] },
  a31Home: { who: 'awacs', lines: [
    ["She says there is tea at Fort Tamar. I have put it in the log.", "a31home-1a"],
  ] },
  a31Win: { who: 'awacs', lines: [
    ["We have a harbour, and three friends with one good engine between them. Sleep, Ember One.", "a31win-1a"],
  ] },
  a32Brief1: { who: 'awacs', lines: [
    ["Ninewells. Nine derricks, and guns between them. We want the guns gone and the derricks not.", "a32brief1-1a"],
  ] },
  t32Brief2: { who: 'tamarisk', lines: [
    ["My grandmother dug the first one looking for water. She was very cross.", "t32brief2-1a"],
  ] },
  v32Brief3: { who: 'evensong', lines: [
    ["Their orders for losing the field are in a sealed envelope. I do not like the envelope.", "v32brief3-1a"],
  ] },
  a32Go: { who: 'awacs', lines: [
    ["Noon, and nowhere to hide. Mind the derricks, Ember One. They are not ours to break.", "a32go-1a"],
  ] },
  t32Mine: { who: 'tamarisk', lines: [
    ["The one on the left is Agnes. If you hit Agnes I shall be told about it.", "t32mine-1a"],
  ] },
  q32Loss: { who: 'quartermaster', lines: [
    ["Three positions lost. The wells remain an asset. For the present.", "q32loss-1a"],
  ] },
  v32Off: { who: 'evensong', lines: [
    ["He has opened the envelope. The field is to be written off. He means burnt.", "v32off-1a"],
  ] },
  q32Burn: { who: 'quartermaster', lines: [
    ["If they are not ours, they are nobody's. Send the lorries round. Two at a time, please.", "q32burn-1a"],
  ] },
  a32Lorries: { who: 'awacs', lines: [
    ["Lorries, making for the wells. Stop them on the way, not when they get there.", "a32lorries-1a"],
  ] },
  a32Fired: { who: 'awacs', lines: [
    ["That one was their own charge. One well gone.", "a32fired-1a"],
  ] },
  t32One: { who: 'tamarisk', lines: [
    ["Oh. That was Agnes.", "t32one-1a"],
  ] },
  t32Two: { who: 'tamarisk', lines: [
    ["Another one. We did ask, dear.", "t32two-1a"],
  ] },
  t32Three: { who: 'tamarisk', lines: [
    ["Please. There are not so many of them.", "t32three-1a"],
  ] },
  v32Count: { who: 'evensong', lines: [
    ["He is asking for a list of what is still standing. He is not going to enjoy it.", "v32count-1a"],
  ] },
  a32Stopped: { who: 'awacs', lines: [
    ["That was the last lorry. Leave the drivers. They are walking home, and it is a long way.", "a32stopped-1a"],
  ] },
  t32Count: { who: 'tamarisk', lines: [
    ["Tamarisk, overhead. We have come to count. Do not mind us.", "t32count-1a"],
  ] },
  v32Hunt: { who: 'evensong', lines: [
    ["Fighters for the three old ones. He wants something back for his money.", "v32hunt-1a"],
  ] },
  t32Hit: { who: 'tamarisk', lines: [
    ["Something fell off. No, it is all right. We have been meaning to take that off.", "t32hit-1a"],
  ] },
  t32Down: { who: 'tamarisk', lines: [
    ["One of mine is down. He is waving. He is telling me it was the engine.", "t32down-1a"],
  ] },
  t32Nine: { who: 'tamarisk', lines: [
    ["Nine. All nine! Nobody told me you were careful.", "t32nine-1a"],
  ] },
  t32Tally: { who: 'tamarisk', lines: [
    ["We have counted twice. It will do. A burnt well is only a well with a bad temper.", "t32tally-1a"],
  ] },
  a32Win: { who: 'awacs', lines: [
    ["Ninewells is under new management, Ember One. The old management.", "a32win-1a"],
  ] },
  a33Brief1: { who: 'awacs', lines: [
    ["There is a sandstorm crossing north of Cairn Ridge, Ember One. There is a column inside it.", "a33brief1-1a"],
  ] },
  v33Brief2: { who: 'evensong', lines: [
    ["They think nobody can see them. Nobody can. But they talk, and I can hear.", "v33brief2-1a"],
  ] },
  t33Brief3: { who: 'tamarisk', lines: [
    ["Do not stay in it long, dear. It gets into everything. I found some in my tea in the spring.", "t33brief3-1a"],
  ] },
  a33Go: { who: 'awacs', lines: [
    ["That brown wall is your road. Fort Tamar is at the other end of it. They must not get there.", "a33go-1a"],
  ] },
  v33Ear: { who: 'evensong', lines: [
    ["I have them. Eleven engines, one of them unhappy. I will tell you where, as often as I can.", "v33ear-1a"],
  ] },
  a33Lamps: { who: 'awacs', lines: [
    ["Lamps! Stop the lorries. The guns are only there to spoil your morning.", "a33lamps-1a"],
  ] },
  a33Choke: { who: 'awacs', lines: [
    ["Your engine is choking! Out of the dust, up, now!", "a33choke-1a"],
  ] },
  q33Storm: { who: 'quartermaster', lines: [
    ["Weather is not a cost I recognise. Drive on.", "q33storm-1a"],
  ] },
  t33One: { who: 'tamarisk', lines: [
    ["One! I heard that from here. So did the goats.", "t33one-1a"],
  ] },
  v33Half: { who: 'evensong', lines: [
    ["They have worked out that somebody can see them. They are driving faster, and further apart.", "v33half-1a"],
  ] },
  w33Gun: { who: 'wing', lines: [
    ["That one had a gun on it. Had.", "w33gun-1a"],
  ] },
  a33Through: { who: 'awacs', lines: [
    ["One is through. Tamar is hiding what it can.", "a33through-1a"],
  ] },
  a33Last: { who: 'awacs', lines: [
    ["One more through and the town burns, Ember One.", "a33last-1a"],
  ] },
  a33Stopped: { who: 'awacs', lines: [
    ["That is all of them. The storm can have the rest.", "a33stopped-1a"],
  ] },
  v33Wait: { who: 'evensong', lines: [
    ["Two fighters have been waiting where the dust ends. They were told it was too dangerous to go in.", "v33wait-1a"],
  ] },
  a33Win: { who: 'awacs', lines: [
    ["Tamar would like to thank you, Ember One. They are sending a goat. I have said no twice.", "a33win-1a"],
  ] },
  a34Brief1: { who: 'awacs', lines: [
    ["The radar on Cairn Ridge has watched every flight we have made. It cannot see into the Red Stair.", "a34brief1-1a"],
  ] },
  t34Brief2: { who: 'tamarisk', lines: [
    ["Nor could my husband. That is why we were married at the bottom of it. Follow me, and do what I do.", "t34brief2-1a"],
  ] },
  v34Brief3: { who: 'evensong', lines: [
    ["There are two more things in that canyon, with rotors. They fly it every hour, because he has it on a list.", "v34brief3-1a"],
  ] },
  a34Go: { who: 'awacs', lines: [
    ["Below the rim, Ember One, and stay there. She goes first.", "a34go-1a"],
  ] },
  t34Follow: { who: 'tamarisk', lines: [
    ["Tamarisk Lead. That is me in front, the slow one. Left, then right, then breathe.", "t34follow-1a"],
  ] },
  t34Bottle: { who: 'tamarisk', lines: [
    ["This bit is called the Bottle. You will see why. Everybody sees why.", "t34bottle-1a"],
  ] },
  t34Arch: { who: 'tamarisk', lines: [
    ["The arch, dear. Under it, not over. Over it they shoot.", "t34arch-1a"],
  ] },
  w34Arch: { who: 'wing', lines: [
    ["Under it. I would like it noted that I am watching this from a safe height.", "w34arch-1a"],
  ] },
  t34Alone: { who: 'tamarisk', lines: [
    ["This is as far as I go. My wings are wider than yours. Mind the last bend, it moves.", "t34alone-1a"],
  ] },
  v34Heli: { who: 'evensong', lines: [
    ["The two with rotors are ahead of you, round the next bend. They have not looked up yet.", "v34heli-1a"],
  ] },
  a34Seen: { who: 'awacs', lines: [
    ["They have seen you! Down below the rim!", "a34seen-1a"],
  ] },
  a34High: { who: 'awacs', lines: [
    ["Too high. Get down between the walls.", "a34high-1a"],
  ] },
  a34Head: { who: 'awacs', lines: [
    ["That is the head of it. Left, over the top, and there it is.", "a34head-1a"],
  ] },
  v34See: { who: 'evensong', lines: [
    ["They can see you now. I can hear them all say so at once.", "v34see-1a"],
  ] },
  a34Blind: { who: 'awacs', lines: [
    ["Cairn Ridge is dark. Every map he has just went blank.", "a34blind-1a"],
  ] },
  q34Blind: { who: 'quartermaster', lines: [
    ["I appear to have lost a mountain. Would somebody confirm the mountain?", "q34blind-1a"],
  ] },
  t34Tea: { who: 'tamarisk', lines: [
    ["That is Tamar, with the palms. Waggle something as you go over. They have been up since four.", "t34tea-1a"],
  ] },
  a34Win: { who: 'awacs', lines: [
    ["Nobody has flown that since she did, Ember One. She says you were late at the Bottle.", "a34win-1a"],
  ] },
  a35Brief1: { who: 'awacs', lines: [
    ["Four aces are flying from the Saltglass. They call themselves the Auditors. He is proud of them.", "a35brief1-1a"],
  ] },
  v35Brief2: { who: 'evensong', lines: [
    ["It is noon there. The salt makes two aircraft out of one. They know it, and they stay low.", "v35brief2-1a"],
  ] },
  t35Brief3: { who: 'tamarisk', lines: [
    ["I shot at myself out there once. I missed, thank goodness. Climb, if you are not sure.", "t35brief3-1a"],
  ] },
  a35Go: { who: 'awacs', lines: [
    ["I have four on the screen, Ember One. I do not believe two of them.", "a35go-1a"],
  ] },
  v35Tone: { who: 'evensong', lines: [
    ["A real one pulls dust. The other one is only weather with good manners.", "v35tone-1a"],
  ] },
  v35Heat: { who: 'evensong', lines: [
    ["There is nobody in that one. Try the one beside it.", "v35heat-1a"],
  ] },
  w35Miss: { who: 'wing', lines: [
    ["I saw that. You hit it beautifully. There was nothing there.", "w35miss-1a"],
  ] },
  a35High: { who: 'awacs', lines: [
    ["That is it. Up there they come one at a time.", "a35high-1a"],
  ] },
  v35One: { who: 'evensong', lines: [
    ["That one was real. He says so himself, from his parachute.", "v35one-1a"],
  ] },
  v35Two: { who: 'evensong', lines: [
    ["Two of the four. The other two have stopped being amused.", "v35two-1a"],
  ] },
  q35Two: { who: 'quartermaster', lines: [
    ["Auditors Three and Four. The account is open. Kindly close it.", "q35two-1a"],
  ] },
  t35Up: { who: 'tamarisk', lines: [
    ["Six of them now? Dear me. Do not count, dear. Look at the ground under them.", "t35up-1a"],
  ] },
  q35One: { who: 'quartermaster', lines: [
    ["Three. That was three. I had insured only two.", "q35one-1a"],
  ] },
  a35Win: { who: 'awacs', lines: [
    ["Four real ones. I have checked, Ember One. I checked twice.", "a35win-1a"],
  ] },
  a36Brief1: { who: 'awacs', lines: [
    ["Five lorries are going over the Long Dunes tonight, for water and spare parts. They would like company.", "a36brief1-1a"],
  ] },
  t36Brief2: { who: 'tamarisk', lines: [
    ["I am in the first one. My aircraft is in the second. She does not travel well as a passenger.", "t36brief2-1a"],
  ] },
  v36Brief3: { who: 'evensong', lines: [
    ["He knows. Whatever he sends will wait behind the ridges. Sand cannot hide its own dust.", "v36brief3-1a"],
  ] },
  a36Go: { who: 'awacs', lines: [
    ["Five lamps in a row, Ember One. Keep it at five.", "a36go-1a"],
  ] },
  t36Drive: { who: 'tamarisk', lines: [
    ["I have not driven one of these for years. Which one is the brake? No, do not tell me.", "t36drive-1a"],
  ] },
  t36Dust: { who: 'tamarisk', lines: [
    ["Dust! Behind the ridge! That is not ours, we are over here!", "t36dust-1a"],
  ] },
  w36Right: { who: 'wing', lines: [
    ["Something behind the dunes, right of the lorries.", "w36right-1a"],
  ] },
  v36Left: { who: 'evensong', lines: [
    ["Engines on the left of them. They have just been told to go.", "v36left-1a"],
  ] },
  v36Both: { who: 'evensong', lines: [
    ["From here on it is both sides. He has paid for both sides.", "v36both-1a"],
  ] },
  t36Kettle: { who: 'tamarisk', lines: [
    ["We are still here. The kitchen has lost a kettle. Feelings are running high.", "t36kettle-1a"],
  ] },
  t36Hit: { who: 'tamarisk', lines: [
    ["They are shooting holes in my door. I was fond of that door.", "t36hit-1a"],
  ] },
  t36Walk: { who: 'tamarisk', lines: [
    ["That was my lorry. I am all right. I am in the third one now, and they are letting me drive.", "t36walk-1a"],
  ] },
  t36Plane: { who: 'tamarisk', lines: [
    ["Not that one. Oh, not that one. Thirty years.", "t36plane-1a"],
  ] },
  a36Lost: { who: 'awacs', lines: [
    ["We have lost a lorry. The crew is on the next one.", "a36lost-1a"],
  ] },
  a36OneLeft: { who: 'awacs', lines: [
    ["One left, Ember One. One is still a caravan.", "a36oneleft-1a"],
  ] },
  q36Cars: { who: 'quartermaster', lines: [
    ["I sent those out with full tanks. Were they at least empty when they burned?", "q36cars-1a"],
  ] },
  q36Last: { who: 'quartermaster', lines: [
    ["Everything that still has wheels, please. And then we shall see.", "q36last-1a"],
  ] },
  v36Ace: { who: 'evensong', lines: [
    ["One of his good ones, out of the sun. He is paid by the lorry.", "v36ace-1a"],
  ] },
  t36Smell: { who: 'tamarisk', lines: [
    ["Do you smell that? No, of course you do not. Water. We are nearly there.", "t36smell-1a"],
  ] },
  a36Win: { who: 'awacs', lines: [
    ["They are at the wells, Ember One. Somebody is singing on an open radio. I have not the heart to stop it.", "a36win-1a"],
  ] },
  a37Brief1: { who: 'awacs', lines: [
    ["The Quartermaster sends his payroll by hand. One courier, one bag, through the Organ, every morning at five.", "a37brief1-1a"],
  ] },
  v37Brief2: { who: 'evensong', lines: [
    ["The bag says who is paid, and for what. I have wanted to read it for two years.", "v37brief2-1a"],
  ] },
  t37Brief3: { who: 'tamarisk', lines: [
    ["There are forty stones. I know all of them by name. He knows the way between them, which is less.", "t37brief3-1a"],
  ] },
  a37Go: { who: 'awacs', lines: [
    ["There he is, low, between the pillars. He goes round and round. You go across.", "a37go-1a"],
  ] },
  t37Left: { who: 'tamarisk', lines: [
    ["Left of the tall one, right of the fat one. No, dear. The other fat one.", "t37left-1a"],
  ] },
  q37Bill: { who: 'quartermaster', lines: [
    ["My courier reports holes. Tell him the bag is worth more than the aircraft.", "q37bill-1a"],
  ] },
  v37Soon: { who: 'evensong', lines: [
    ["He has been told to come home. He will leave the stones within the minute.", "v37soon-1a"],
  ] },
  c37Take: { who: 'courier', lines: [
    ["Enough! Take it! It is only paper! I only carry it!", "c37take-1a"],
  ] },
  v37Bag: { who: 'evensong', lines: [
    ["He has thrown it out. Let him go. He is twenty, and he has just lost his job.", "v37bag-1a"],
  ] },
  t37Down: { who: 'tamarisk', lines: [
    ["I see it. I am going to fetch it. Keep the noise down up there.", "t37down-1a"],
  ] },
  t37Sat: { who: 'tamarisk', lines: [
    ["Down. Forty seconds, if the engines start. They usually do.", "t37sat-1a"],
  ] },
  t37Hit: { who: 'tamarisk', lines: [
    ["Somebody is shooting at my grandchildren's inheritance!", "t37hit-1a"],
  ] },
  t37Knot: { who: 'tamarisk', lines: [
    ["Whoever tied this bag was a sailor. Do not rush me.", "t37knot-1a"],
  ] },
  t37Up: { who: 'tamarisk', lines: [
    ["Up, with the bag. It is heavy. That is a great deal of wages for so little work.", "t37up-1a"],
  ] },
  a37Win: { who: 'awacs', lines: [
    ["Evensong has the bag, Ember One. She has stopped talking. I have never known her stop.", "a37win-1a"],
  ] },
  a38Brief1: { who: 'awacs', lines: [
    ["Tonight he means to punish Fort Tamar, Ember One. For the wells, I think. Or for the goat.", "a38brief1-1a"],
  ] },
  t38Brief2: { who: 'tamarisk', lines: [
    ["We have put out every lamp. We have forty flares and a cousin who used to do weddings.", "t38brief2-1a"],
  ] },
  v38Brief3: { who: 'evensong', lines: [
    ["Bombers from one side, rotors from the other, at the same minute. He is proud of the minute.", "v38brief3-1a"],
  ] },
  a38Go: { who: 'awacs', lines: [
    ["You will not see them, and you cannot lock what you cannot see. Watch for the flares.", "a38go-1a"],
  ] },
  t38Flare: { who: 'tamarisk', lines: [
    ["That is my cousin, on the wall. Whatever is under his flares is not one of ours.", "t38flare-1a"],
  ] },
  w38Light: { who: 'wing', lines: [
    ["I can see that from here. It is like a wedding with something wrong with it.", "w38light-1a"],
  ] },
  a38Hit: { who: 'awacs', lines: [
    ["That was the town. They have hit the town.", "a38hit-1a"],
  ] },
  t38Hit: { who: 'tamarisk', lines: [
    ["That was the baker's. He is out. He is very angry.", "t38hit-1a"],
  ] },
  a38Hit2: { who: 'awacs', lines: [
    ["Another one down in the streets, Ember One.", "a38hit2-1a"],
  ] },
  t38Hit2: { who: 'tamarisk', lines: [
    ["We are putting it out with the good water. Keep going, dear.", "t38hit2-1a"],
  ] },
  a38Last: { who: 'awacs', lines: [
    ["Tamar cannot take another one. Not one.", "a38last-1a"],
  ] },
  v38First: { who: 'evensong', lines: [
    ["That was the first of them. He is moving his minute hand.", "v38first-1a"],
  ] },
  v38Two: { who: 'evensong', lines: [
    ["Both sides at once now. The near one is the one that matters.", "v38two-1a"],
  ] },
  q38List: { who: 'quartermaster', lines: [
    ["Is the market still standing? I have it down as gone. Please correct one or the other.", "q38list-1a"],
  ] },
  t38Bells: { who: 'tamarisk', lines: [
    ["Somebody is ringing the bell. We have not got a bell. I do not know what that is.", "t38bells-1a"],
  ] },
  a38Lasts: { who: 'awacs', lines: [
    ["This is the last of them, and it is most of them. Hold on, Tamar.", "a38lasts-1a"],
  ] },
  t38Roof: { who: 'tamarisk', lines: [
    ["The children are counting your engines from the cellar. They say you are the loud one.", "t38roof-1a"],
  ] },
  a38Win: { who: 'awacs', lines: [
    ["It is getting light. Tamar is still there, Ember One. I can hear a rooster, and an argument.", "a38win-1a"],
  ] },
  a39Brief1: { who: 'awacs', lines: [
    ["It is called Old Patience. It is as long as a street and it is walking to Fort Tamar. He set it going before he left.", "a39brief1-1a"],
  ] },
  t39Brief2: { who: 'tamarisk', lines: [
    ["My brother cooked on it for a year. It has sixteen tracks, two cranes, and one gun he would not talk about.", "t39brief2-1a"],
  ] },
  v39Brief3: { who: 'evensong', lines: [
    ["I have asked him how one stops it. He looked it up. There is no entry.", "v39brief3-1a"],
  ] },
  a39Go: { who: 'awacs', lines: [
    ["Ember One, that is not a hill. That is her. Guns and cranes first. The cranes mend what you break.", "a39go-1a"],
  ] },
  t39Kitchen: { who: 'tamarisk', lines: [
    ["The kitchen is on the left, behind the chimney. Leave them the kitchen if you can.", "t39kitchen-1a"],
  ] },
  q39Hour: { who: 'quartermaster', lines: [
    ["I am asked to say that I cannot call her back. I only ever paid for the starting.", "q39hour-1a"],
  ] },
  t39Again: { who: 'tamarisk', lines: [
    ["Look at that. They have hung it up again! That is my brother's crane.", "t39again-1a"],
  ] },
  e39Way: { who: 'enemy', lines: [
    ["This is Old Patience. You are in our way. We cannot turn, and we cannot stop. We are very sorry.", "e39way-1a"],
  ] },
  e39Stop: { who: 'enemy', lines: [
    ["Does anybody know how one stops her? Anybody? Please?", "e39stop-1a"],
  ] },
  t39Crane: { who: 'tamarisk', lines: [
    ["There goes the crane. He will be sorry. He was fond of that crane.", "t39crane-1a"],
  ] },
  v39Cranes: { who: 'evensong', lines: [
    ["Guns and cranes. What falls off her now stays off. Somebody aboard has just said so, with feeling.", "v39cranes-1a"],
  ] },
  a39Gun: { who: 'awacs', lines: [
    ["Her main gun! Get out of its line, Ember One! Get behind her!", "a39gun-1a"],
  ] },
  a39Gun2: { who: 'awacs', lines: [
    ["The gun again! Off that line!", "a39gun2-1a"],
  ] },
  a39Burn: { who: 'awacs', lines: [
    ["You are burning, Ember One. She has to cool now. Make it count.", "a39burn-1a"],
  ] },
  v39Cool: { who: 'evensong', lines: [
    ["It has to cool now. Everything on her is open. Now, Ember One, now.", "v39cool-1a"],
  ] },
  v39Tea: { who: 'evensong', lines: [
    ["He has put down his cup. He says that gun cost eleven thousand. He is very white.", "v39tea-1a"],
  ] },
  w39Plate: { who: 'wing', lines: [
    ["Something the size of a barn just fell off her.", "w39plate-1a"],
  ] },
  v39Bridge: { who: 'evensong', lines: [
    ["That was the bridge. They are steering with a rope and a boy.", "v39bridge-1a"],
  ] },
  v39Slow: { who: 'evensong', lines: [
    ["One engine. She is slowing down. They are telling him it is the wind.", "v39slow-1a"],
  ] },
  v39Near: { who: 'evensong', lines: [
    ["She is nearly over the salt. They are turning the great gun toward the town.", "v39near-1a"],
  ] },
  a39Open: { who: 'awacs', lines: [
    ["Both engines are out, and she is still walking. The furnace, Ember One, when its doors open.", "a39open-1a"],
  ] },
  q39Engines: { who: 'quartermaster', lines: [
    ["Stopped? She cannot be stopped. It says so on the drawing.", "q39engines-1a"],
  ] },
  t39Salt: { who: 'tamarisk', lines: [
    ["The salt is only a yard thick there. We never told them. Nobody asked.", "t39salt-1a"],
  ] },
  a39Win: { who: 'awacs', lines: [
    ["She has gone through, Ember One. They all got off. My notes say, one frying pan saved.", "a39win-1a"],
  ] },
  a40Brief1: { who: 'awacs', lines: [
    ["This is the field on the Saltglass, Ember One. Everything he still has is standing on it.", "a40brief1-1a"],
  ] },
  v40Brief2: { who: 'evensong', lines: [
    ["I have read the bag. Most of his pilots have not been paid since spring. They do not know that yet.", "v40brief2-1a"],
  ] },
  t40Shirts: { who: 'tamarisk', lines: [
    ["We are coming too. All three. We have put on clean shirts.", "t40shirts-1a"],
  ] },
  a40Brief4: { who: 'awacs', lines: [
    ["He will try to leave with the books. We want the books. So he may leave, but not far.", "a40brief4-1a"],
  ] },
  a40Go: { who: 'awacs', lines: [
    ["The guns first. Then let him spend.", "a40go-1a"],
  ] },
  w40Two: { who: 'wing', lines: [
    ["Two and Three, on your wing. It is flat out here. I keep looking for the catch.", "w40two-1a"],
  ] },
  q40Welcome: { who: 'quartermaster', lines: [
    ["Good evening, Ember One. You have cost me nine hundred and four thousand to date.", "q40welcome-1a"],
  ] },
  t40Late: { who: 'tamarisk', lines: [
    ["Tamarisk. We are a little behind you. There was a headwind, and a discussion.", "t40late-1a"],
  ] },
  q40Spend: { who: 'quartermaster', lines: [
    ["Very well. Then I shall spend what I have counted. All of it, please. Two at a time.", "q40spend-1a"],
  ] },
  q40Nine: { who: 'quartermaster', lines: [
    ["You are using them up faster than they were entered. Slow down.", "q40nine-1a"],
  ] },
  q40Pay: { who: 'quartermaster', lines: [
    ["Half the reserve is gone. Stop their pay as of this evening. It is only fair to the others.", "q40pay-1a"],
  ] },
  v40Speak: { who: 'evensong', lines: [
    ["This is Evensong. He has just stopped your pay. I have it here in writing. Go home, all of you.", "v40speak-1a"],
  ] },
  e40Go: { who: 'enemy', lines: [
    ["Did she say stopped? I am going home. Sorry about all this.", "e40go-1a"],
  ] },
  a40Quiet: { who: 'awacs', lines: [
    ["They are leaving, Ember One. Hold your fire on those. They have wives.", "a40quiet-1a"],
  ] },
  v40Empty: { who: 'evensong', lines: [
    ["That was all of it. He is standing in a hangar with a ledger. He is taking off his hat.", "v40empty-1a"],
  ] },
  q40Offer: { who: 'quartermaster', lines: [
    ["Ember One, a bargain. You have the wells, in writing. I have the sky as far as the coast.", "q40offer-1a"],
  ] },
  v40Books: { who: 'evensong', lines: [
    ["He means it. But he has not said what is in the hold. It is the books. All of them.", "v40books-1a"],
  ] },
  q40Two: { who: 'quartermaster', lines: [
    ["That is two of my four. Do you know what a guard costs?", "q40two-1a"],
  ] },
  q40Careful: { who: 'quartermaster', lines: [
    ["Mind the paper! You are putting holes in thirty years!", "q40careful-1a"],
  ] },
  v40Going: { who: 'evensong', lines: [
    ["He has finished talking. He is going east, and he will not come back for his hat.", "v40going-1a"],
  ] },
  t40Good: { who: 'tamarisk', lines: [
    ["Good evening. We are the three old ones. Follow the red tail, please. Mind the step.", "t40good-1a"],
  ] },
  q40Form: { who: 'quartermaster', lines: [
    ["I see. Is there a form?", "q40form-1a"],
  ] },
  t40Tea: { who: 'tamarisk', lines: [
    ["There is tea. You will sit down, and drink it, and then you will read to us. From the beginning.", "t40tea-1a"],
  ] },
  a40Win: { who: 'awacs', lines: [
    ["He is down at Tamar, books and all. Ember One? Something on the salt has just started walking.", "a40win-1a"],
  ] },
  a40End1: { who: 'awacs', lines: [
    ["That is the Cinnabar, Ember One. The wells are theirs, the salt is empty, and I have a great deal of paper.", "a40end1-1a"],
  ] },
  v40End2: { who: 'evensong', lines: [
    ["I have read to the end. There is a page for a place called the Thousand Mouths. Nothing on it is counted.", "v40end2-1a"],
  ] },
  a40End3: { who: 'awacs', lines: [
    ["Then that is where we look next. Get some sleep. Somebody has sent up a goat.", "a40end3-1a"],
  ] },
  t40Brief3: { who: 'tamarisk', lines: [
    ["We are coming too. All three. We have put on clean shirts.", "t40brief3-1a"],
  ] },
  bsLine: { who: 'awacs', lines: [
    ["That gun under its bow is charging. Get out of its line!", "bsline-1a"],
  ] },
  bsHit: { who: 'enemy', lines: [
    ["There. Did you feel that? That is what we built her for.", "bshit-1a"],
  ] },
  bsMiss: { who: 'enemy', lines: [
    ["Missed? Nothing misses with that gun. Load it again!", "bsmiss-1a"],
  ] },
  bsStep1: { who: 'enemy', lines: [
    ["My guns! He has taken my guns. Turn her round. Turn her round!", "bsstep1-1a"],
  ] },
  bsSide: { who: 'awacs', lines: [
    ["All her lamps are out. That is a broadside. Climb, or get right under her!", "bsside-1a"],
  ] },
  bsHit2: { who: 'commodore', lines: [
    ["So that is all you weigh.", "bshit2-1a"],
  ] },
  bsMiss2: { who: 'commodore', lines: [
    ["Quicker than they told me. Load the other side.", "bsmiss2-1a"],
  ] },
  lnArrive: { who: 'awacs', lines: [
    ["That is no cloud. Those are lamps. The whole of that is one ship.", "lnarrive-1a"],
  ] },
  lnHow: { who: 'awacs', lines: [
    ["Her guns hang under her keel. Take those first.", "lnhow-1a"],
  ] },
  lnUnder: { who: 'awacs', lines: [
    ["She is blind on top and close under the keel. Use it.", "lnunder-1a"],
  ] },
  lnRadar: { who: 'awacs', lines: [
    ["Her lookout is gone. She is feeling for you now.", "lnradar-1a"],
  ] },
  lnEngine: { who: 'awacs', lines: [
    ["An engine out. She is turning. She is lower.", "lnengine-1a"],
  ] },
  lnHalf: { who: 'awacs', lines: [
    ["Look at her burn. Keep on.", "lnhalf-1a"],
  ] },
  lnOpen: { who: 'awacs', lines: [
    ["Her skin is open. You can see right into her. Hit the fire!", "lnopen-1a"],
  ] },
  lnFall: { who: 'awacs', lines: [
    ["Get out from under her, Ember One!", "lnfall-1a"],
  ] },
  lnDown: { who: 'awacs', lines: [
    ["She is down. All of her. I did not think it could be done.", "lndown-1a"],
  ] },
  lnCapt1: { who: 'commodore', lines: [
    ["So small, and so late. Put out his light.", "lncapt1-1a"],
  ] },
  lnCapt2: { who: 'commodore', lines: [
    ["Hold her up. Hold her up!", "lncapt2-1a"],
  ] },
  lnCapt3: { who: 'commodore', lines: [
    ["Then let it be bright.", "lncapt3-1a"],
  ] },
  lnWing: { who: 'wing', lines: [
    ["It just keeps coming out of the sky.", "lnwing-1a"],
  ] },
  lnWing2: { who: 'wing', lines: [
    ["It is getting light. Look at that.", "lnwing2-1a"],
  ] },
  a31Go2: { who: 'awacs', lines: [
    ["Kettle Point again, Ember One. They have moved their guns about. Somebody had to sign for that.", "a31go2-1a"],
  ] },
  a31Go3: { who: 'awacs', lines: [
    ["Good evening, Ember One. The same harbour, the other end of the day. Go and knock.", "a31go3-1a"],
  ] },
  a32Go2: { who: 'awacs', lines: [
    ["The same nine derricks. The guns have changed places, Ember One. The derricks have not.", "a32go2-1a"],
  ] },
  a33Go2: { who: 'awacs', lines: [
    ["They have learned something. They drive with a gap in the middle now. Do not stop at the gap.", "a33go2-1a"],
  ] },
  a34Go2: { who: 'awacs', lines: [
    ["The Red Stair again, and less light in it. They have found a third helicopter.", "a34go2-1a"],
  ] },
  a35Go2: { who: 'awacs', lines: [
    ["They have learned as well, Ember One. Look behind you.", "a35go2-1a"],
  ] },
  t36Go2: { who: 'tamarisk', lines: [
    ["The same road, the same kitchen. I have a feeling about the other side this time.", "t36go2-1a"],
  ] },
  a37Go2: { who: 'awacs', lines: [
    ["He has changed his habits, Ember One. He goes round the other way now.", "a37go2-1a"],
  ] },
  a38Go2: { who: 'awacs', lines: [
    ["The helicopters come from the north this time. The flares are the same. So is the goat.", "a38go2-1a"],
  ] },
  a39Go2: { who: 'awacs', lines: [
    ["Ember One, those are not the lamps of a town. That is her. Guns and cranes first.", "a39go2-1a"],
  ] },
  t31Join: { who: 'tamarisk', lines: [
    ["That is enough watching. Children, see if those guns of ours still work.", "t31join-1a"],
  ] },
  v33Second: { who: 'evensong', lines: [
    ["There is a second column, Ember One. Somebody has told them to put their lamps out.", "v33second-1a"],
  ] },
  a33Flash: { who: 'awacs', lines: [
    ["Lightning in the dust. Look when it flashes!", "a33flash-1a"],
  ] },
  q35Chief: { who: 'quartermaster', lines: [
    ["Then I send the Auditor himself. There is only one of him. I have checked.", "q35chief-1a"],
  ] },
  v35Chief: { who: 'evensong', lines: [
    ["He is counting his own damage out loud. He makes it more than you do.", "v35chief-1a"],
  ] },
  a35Win2: { who: 'awacs', lines: [
    ["Four Auditors, and the man who audits them. I have checked, Ember One. I checked twice.", "a35win2-1a"],
  ] },
  t36Stuck: { who: 'tamarisk', lines: [
    ["The kitchen has sat down in the sand. Nobody eats tonight if we leave it.", "t36stuck-1a"],
  ] },
  t39Come: { who: 'tamarisk', lines: [
    ["Room for three old ones? Keep your head down, dear. We will make them look up.", "t39come-1a"],
  ] },
  t39Kettle: { who: 'tamarisk', lines: [
    ["That was my second best kettle. There was no tea in it.", "t39kettle-1a"],
  ] },
  a39Cranes: { who: 'awacs', lines: [
    ["That plate is back up. The cranes, Ember One. Take the cranes.", "a39cranes-1a"],
  ] },
  v26Mark: { who: 'evensong', lines: [
    ["I know that stove, Ember One. I have put a mark on it for you.", "v26mark-1a"],
  ] },
  a27Sprung: { who: 'awacs', lines: [
    ["Her plates are going, Ember One. Everything you put into her now goes deep.", "a27sprung-1a"],
  ] },
  w25Help: { who: 'wing', lines: [
    ["She is too big for one. Three and I are coming in with you.", "w25help-1a"],
  ] },
  d30Wait: { who: 'drover', lines: [
    ["The lorries have stopped. They will not come out until those guns are quiet.", "d30wait-1a"],
  ] },
  a29Home2: { who: 'awacs', lines: [
    ["They are turning round, Ember One. There is nothing left for them to guard.", "a29home2-1a"],
  ] },
  a41Brief1: { who: 'awacs', lines: [
    ["This is the Thousand Mouths, Ember One. Five arms of brown water, and forest up to the edge of it.", "a41brief1-1a"],
  ] },
  v41Brief2: { who: 'evensong', lines: [
    ["A dozen boats go down to the sea this morning. They carry no flag. Some of them carry fish.", "v41brief2-1a"],
  ] },
  s41Brief3: { who: 'stilt', lines: [
    ["Go low past them, nice and close. Your wind takes the nets off, and then you see. Do not do it to me.", "s41brief3-1a"],
  ] },
  a41Go: { who: 'awacs', lines: [
    ["Boats ahead, coming down to the sea. Low past each of them, and look before you shoot.", "a41go-1a"],
  ] },
  v41Deep: { who: 'evensong', lines: [
    ["Look how they lie in the water. Fish is light. What the others carry is not.", "v41deep-1a"],
  ] },
  s41Awning: { who: 'stilt', lines: [
    ["Hey! That was my awning! You, with the noise! That is forty, and I know your number!", "s41awning-1a"],
  ] },
  v41Guns: { who: 'evensong', lines: [
    ["That one is not fishing. He is asking somebody whether he may shoot. He may.", "v41guns-1a"],
  ] },
  s41Who: { who: 'stilt', lines: [
    ["Stilt, from the Stiltmarket. I sell things. Some of them are true. Who does not wave is not one of ours.", "s41who-1a"],
  ] },
  v41Half: { who: 'evensong', lines: [
    ["They are calling the Harbourmaster. He is having his tea. He will be told when he has finished.", "v41half-1a"],
  ] },
  a41Arms: { who: 'awacs', lines: [
    ["Two more arms, west of you, both at once. The ones nearest the sea first, Ember One.", "a41arms-1a"],
  ] },
  h41First: { who: 'harbourmaster', lines: [
    ["Good morning. This is the Harbourmaster. I am told I have lost some boats. I do wish you had asked.", "h41first-1a"],
  ] },
  v41Heli: { who: 'evensong', lines: [
    ["Two helicopters, coming down the river. He sent them with an apology.", "v41heli-1a"],
  ] },
  a41Leak: { who: 'awacs', lines: [
    ["One of the gun runners is out at sea. The Morrow is looking for it.", "a41leak-1a"],
  ] },
  a41Last: { who: 'awacs', lines: [
    ["One more gets out, and this was for nothing.", "a41last-1a"],
  ] },
  s41Hurt: { who: 'stilt', lines: [
    ["That was a fishing boat! His name is Oru, and now he is swimming!", "s41hurt-1a"],
  ] },
  a41Hurt: { who: 'awacs', lines: [
    ["Those are not theirs, Ember One. Look first.", "a41hurt-1a"],
  ] },
  h41Tie: { who: 'harbourmaster', lines: [
    ["Tie the fishermen alongside, please. Gently. I do not think anybody will shoot at them.", "h41tie-1a"],
  ] },
  v41Tied: { who: 'evensong', lines: [
    ["Two fishing boats, tied to a barge. The barge is ammunition. Take the tug. Then wait.", "v41tied-1a"],
  ] },
  s41Cut: { who: 'stilt', lines: [
    ["They have their knives out. Give them a moment. My cousin was never quick with knots.", "s41cut-1a"],
  ] },
  v41Clear: { who: 'evensong', lines: [
    ["They are clear. Now it is only a barge. Be somewhere else when it goes.", "v41clear-1a"],
  ] },
  a41Boom: { who: 'awacs', lines: [
    ["We felt that on the Morrow. Somebody has spilled the coffee.", "a41boom-1a"],
  ] },
  a41Win: { who: 'awacs', lines: [
    ["That will do for a first morning. And there is a bill here, Ember One. It says one awning.", "a41win-1a"],
  ] },
  a42Brief1: { who: 'awacs', lines: [
    ["There is a place up this river that is on no map of ours. We want a picture of it.", "a42brief1-1a"],
  ] },
  s42Brief2: { who: 'stilt', lines: [
    ["Up the Amber? Under the trees, then. Over them they see you from here to the falls. That was free. The next one is not.", "s42brief2-1a"],
  ] },
  v42Brief3: { who: 'evensong', lines: [
    ["They call it Lantern Island. They never say what it is. They only count the lamps.", "v42brief3-1a"],
  ] },
  a42Go: { who: 'awacs', lines: [
    ["Up the river, Ember One, and under the trees. If you can see over them, they can see you.", "a42go-1a"],
  ] },
  a42Over: { who: 'awacs', lines: [
    ["You are over the trees, and they can see you. Down, Ember One.", "a42over-1a"],
  ] },
  s42Herons: { who: 'stilt', lines: [
    ["White birds on the bank. Keep away from them. They tell everybody, and they do it for nothing.", "s42herons-1a"],
  ] },
  s42Rope: { who: 'stilt', lines: [
    ["There are ropes over the river. Over or under, as you like. We hung the rags on. You are welcome.", "s42rope-1a"],
  ] },
  w42Under: { who: 'wing', lines: [
    ["Under it. You went under it. I am writing that down.", "w42under-1a"],
  ] },
  a42Rope: { who: 'awacs', lines: [
    ["That was a rope, Ember One.", "a42rope-1a"],
  ] },
  s42Pool: { who: 'stilt', lines: [
    ["The Sleeping Pool. Keep left, there is a gunboat. And one island more than when I was small.", "s42pool-1a"],
  ] },
  v42Seen: { who: 'evensong', lines: [
    ["They have seen something. They are arguing about what it was.", "v42seen-1a"],
  ] },
  h42Report: { who: 'harbourmaster', lines: [
    ["Somebody is on the river, I am told. Not one of ours? Then count the lamps again, please.", "h42report-1a"],
  ] },
  v42Seen2: { who: 'evensong', lines: [
    ["Now they are not arguing. Stay down.", "v42seen2-1a"],
  ] },
  a42Camera: { who: 'awacs', lines: [
    ["Lantern Island. Up, nose on it, hold it still, and the camera does the rest. Then down again.", "a42camera-1a"],
  ] },
  a42Up: { who: 'awacs', lines: [
    ["You have to come up over the trees for this one. Six seconds. No more.", "a42up-1a"],
  ] },
  a42One: { who: 'awacs', lines: [
    ["Those are huts. There is somebody standing between them, looking up.", "a42one-1a"],
  ] },
  a42Side: { who: 'awacs', lines: [
    ["Got it. The next one from the other side. Go around the island, low.", "a42side-1a"],
  ] },
  x42Two: { who: 'wing3', lines: [
    ["Somebody down there is waving with both arms. That is our signal. That is one of ours.", "x42two-1a"],
  ] },
  a42Got: { who: 'awacs', lines: [
    ["That is all three. Now be gone. Up the river. They will look for you down it.", "a42got-1a"],
  ] },
  h42Close: { who: 'harbourmaster', lines: [
    ["Somebody has been to look at the island. Close the river, please. Quietly. People are asleep.", "h42close-1a"],
  ] },
  v42Heli: { who: 'evensong', lines: [
    ["Two helicopters, coming down the river to you. They fly as low as you do.", "v42heli-1a"],
  ] },
  a42Fall: { who: 'awacs', lines: [
    ["That white wall is the Long Veil. Nobody will say what is behind it. Remember where it is.", "a42fall-1a"],
  ] },
  a42Win: { who: 'awacs', lines: [
    ["Three pictures, and somebody who waved. We are going back there, Ember One.", "a42win-1a"],
  ] },
  a43Brief1: { who: 'awacs', lines: [
    ["The Charter has an airstrip down there that nobody can find. We have flown over it eleven times.", "a43brief1-1a"],
  ] },
  v43Brief2: { who: 'evensong', lines: [
    ["It opens its nets when one of theirs comes home. So let one of theirs show you the way.", "v43brief2-1a"],
  ] },
  s43Brief3: { who: 'stilt', lines: [
    ["Everybody knows where it is. Nobody has seen it. That is what we call a good neighbor.", "s43brief3-1a"],
  ] },
  a43Go: { who: 'awacs', lines: [
    ["There is your guide. It has no idea that it is one. Stay behind it, and keep it like that.", "a43go-1a"],
  ] },
  a43Near: { who: 'awacs', lines: [
    ["Too close. If you can read its number, somebody can read yours.", "a43near-1a"],
  ] },
  v43Look: { who: 'evensong', lines: [
    ["Its pilot is careful. Every so often he leans over and looks back. When he does, be down on the trees.", "v43look-1a"],
  ] },
  v43Saw: { who: 'evensong', lines: [
    ["He has seen something. He is telling himself it was a bird. Let him.", "v43saw-1a"],
  ] },
  v43Lost: { who: 'evensong', lines: [
    ["You are losing him in the rain. I can still hear him. I have marked it.", "v43lost-1a"],
  ] },
  s43Rain: { who: 'stilt', lines: [
    ["This is not rain. This is only the forest breathing. Rain comes on Thursday.", "s43rain-1a"],
  ] },
  v43Field: { who: 'evensong', lines: [
    ["He has asked for the field. Somebody is waking up the men with the ropes.", "v43field-1a"],
  ] },
  a43Open: { who: 'awacs', lines: [
    ["The nets are opening! There it is, all of it! Forty seconds, Ember One!", "a43open-1a"],
  ] },
  a43Soon: { who: 'awacs', lines: [
    ["They are pulling them shut again.", "a43soon-1a"],
  ] },
  h43Close: { who: 'harbourmaster', lines: [
    ["Would somebody close the nets, please. It is raining in. And there is an aircraft.", "h43close-1a"],
  ] },
  v43Out: { who: 'evensong', lines: [
    ["Now they want to come out after you. And for that they have to open.", "v43out-1a"],
  ] },
  a43Again: { who: 'awacs', lines: [
    ["Open again. Two coming out. Take what you like best.", "a43again-1a"],
  ] },
  h43Dry: { who: 'harbourmaster', lines: [
    ["That was the only dry place on this river. I had my books in there.", "h43dry-1a"],
  ] },
  w43Burn: { who: 'wing', lines: [
    ["The nets are on fire. In this rain. What do they soak them in?", "w43burn-1a"],
  ] },
  a43Sky: { who: 'awacs', lines: [
    ["Nothing left down there. Now whoever got off the ground.", "a43sky-1a"],
  ] },
  a43Win: { who: 'awacs', lines: [
    ["Cutgrass is on the map now, Ember One. In red.", "a43win-1a"],
  ] },
  a44Brief1: { who: 'awacs', lines: [
    ["Four aces, Ember One. They call themselves Lacquer, and they live among the stones they call the Teeth.", "a44brief1-1a"],
  ] },
  v44Brief2: { who: 'evensong', lines: [
    ["They wait behind a rock with a cold engine, and come out when you have gone by. It is not brave. It works.", "v44brief2-1a"],
  ] },
  a44Brief3: { who: 'awacs', lines: [
    ["So do not go by. Go down among them, wait, and let them be the ones who wonder.", "a44brief3-1a"],
  ] },
  a44Go: { who: 'awacs', lines: [
    ["Four of them in there, Ember One. On my screen there is nobody. That is what they are good at.", "a44go-1a"],
  ] },
  a44Low: { who: 'awacs', lines: [
    ["Over the stones they see you. Down between them you are as well hidden as they are.", "a44low-1a"],
  ] },
  v44Birds: { who: 'evensong', lines: [
    ["Look at the birds. Nothing else down there is afraid of anything.", "v44birds-1a"],
  ] },
  v44Smoke: { who: 'evensong', lines: [
    ["You have hurt one, and he is smoking. Behind a rock. He does not know that we can see it.", "v44smoke-1a"],
  ] },
  l44Guest: { who: 'lacquer', lines: [
    ["We have a guest.", "l44guest-1a"],
  ] },
  v44Search: { who: 'evensong', lines: [
    ["They have lost you. One of them is coming out to look. He is not looking behind him.", "v44search-1a"],
  ] },
  l44Seen: { who: 'lacquer', lines: [
    ["Here. He is here.", "l44seen-1a"],
  ] },
  l44Gone: { who: 'lacquer', lines: [
    ["Engines off.", "l44gone-1a"],
  ] },
  h44Rocks: { who: 'harbourmaster', lines: [
    ["I told them rocks are no way to defend a river. Nobody asks me about rocks.", "h44rocks-1a"],
  ] },
  l44One: { who: 'lacquer', lines: [
    ["One down. Quiet, now.", "l44one-1a"],
  ] },
  l44Quiet: { who: 'lacquer', lines: [
    ["Answer me. No. Leave it. He is down.", "l44quiet-1a"],
  ] },
  v44Two: { who: 'evensong', lines: [
    ["Two of them are on the radio who were never on the radio before. They are not saying anything.", "v44two-1a"],
  ] },
  l44Bait: { who: 'lacquer', lines: [
    ["Four. Show yourself.", "l44bait-1a"],
  ] },
  v44Bait: { who: 'evensong', lines: [
    ["One of them flies very badly, all at once. I do not believe it. Look at the stones he leads you past.", "v44bait-1a"],
  ] },
  l44Lead: { who: 'lacquer', lines: [
    ["Enough of this. No rocks. Come up here.", "l44lead-1a"],
  ] },
  v44Lead: { who: 'evensong', lines: [
    ["He means it. I have listened to liars for ten years. He means it.", "v44lead-1a"],
  ] },
  a44Win: { who: 'awacs', lines: [
    ["Four out of four. The Teeth are only rocks again.", "a44win-1a"],
  ] },
  a45Brief1: { who: 'awacs', lines: [
    ["No moon tonight, and no lamps on the water. Their barges go down to the sea like that.", "a45brief1-1a"],
  ] },
  s45Brief2: { who: 'stilt', lines: [
    ["But the water is warm, and warm water burns when you stir it. Every child here knows that. Now you do.", "s45brief2-1a"],
  ] },
  a45Brief3: { who: 'awacs', lines: [
    ["Stop them before they reach whoever is waiting out there. Mind what you hit.", "a45brief3-1a"],
  ] },
  a45Go: { who: 'awacs', lines: [
    ["Black water, Ember One. There is a row of barges in front of you. Look for light on the sea.", "a45go-1a"],
  ] },
  s45Burns: { who: 'stilt', lines: [
    ["You see it? That is not a lamp. That is the sea when you tickle it. The heavy ones burn the brightest.", "s45burns-1a"],
  ] },
  a45Flare: { who: 'awacs', lines: [
    ["It is too dark to lock. Your flares are the only lamps out here. Drop one over them.", "a45flare-1a"],
  ] },
  v45Lit: { who: 'evensong', lines: [
    ["There they are. You can see them now. And they can see you.", "v45lit-1a"],
  ] },
  h45Quiet: { who: 'harbourmaster', lines: [
    ["No lamps, please, and no talking. And would whoever is singing stop singing.", "h45quiet-1a"],
  ] },
  w45Boom: { who: 'wing', lines: [
    ["That was ammunition. I can read my own map by it.", "w45boom-1a"],
  ] },
  a45First: { who: 'awacs', lines: [
    ["That was the first row. Another one is coming out of the mouth.", "a45first-1a"],
  ] },
  a45Row: { who: 'awacs', lines: [
    ["Three barges behind one tug. Take a good look at them.", "a45row-1a"],
  ] },
  s45Thin: { who: 'stilt', lines: [
    ["The one in the middle. Look behind it. It hardly burns. That is not cargo. Cargo is heavy.", "s45thin-1a"],
  ] },
  v45People: { who: 'evensong', lines: [
    ["Forty people, under the deck. He had them put between the ammunition. He said please.", "v45people-1a"],
  ] },
  a45Not: { who: 'awacs', lines: [
    ["Not that one!", "a45not-1a"],
  ] },
  a45Hole: { who: 'awacs', lines: [
    ["You put a hole in the one with the people. Never again, Ember One.", "a45hole-1a"],
  ] },
  d45Line: { who: 'drover', lines: [
    ["Drover here. I can hear them singing, and I can see nothing at all. Draw me a line on the water, would you? Low and straight.", "d45line-1a"],
  ] },
  d45Pretty: { who: 'drover', lines: [
    ["Oh, that is pretty. That is a runway, that is. Coming in.", "d45pretty-1a"],
  ] },
  d45Again: { who: 'drover', lines: [
    ["It is going out, my line. Same again, please, same place.", "d45again-1a"],
  ] },
  d45Round: { who: 'drover', lines: [
    ["Lost it. Going round. No hurry. Well. Some hurry.", "d45round-1a"],
  ] },
  d45Down: { who: 'drover', lines: [
    ["Down. Wet, but down. Somebody is climbing in already.", "d45down-1a"],
  ] },
  v45Hunt: { who: 'evensong', lines: [
    ["Two gunboats, with their lamps on. They have not come to help.", "v45hunt-1a"],
  ] },
  v45Beat: { who: 'evensong', lines: [
    ["They are firing on the barge. They want nobody left to tell it.", "v45beat-1a"],
  ] },
  v45Sing: { who: 'evensong', lines: [
    ["They are still singing. I have never had anything like that on this radio.", "v45sing-1a"],
  ] },
  a45Win: { who: 'awacs', lines: [
    ["Go home, Ember One. There are forty people on the Morrow tonight who were cargo this morning.", "a45win-1a"],
  ] },
  a46Brief1: { who: 'awacs', lines: [
    ["The Stiltmarket has been talking to us, Ember One. The Charter found out.", "a46brief1-1a"],
  ] },
  s46Brief2: { who: 'stilt', lines: [
    ["They are coming to burn it. We are going out by the bridges. All of us, all ways at once.", "s46brief2-1a"],
  ] },
  v46Brief3: { who: 'evensong', lines: [
    ["Helicopters with drums of fire. They fly well. They were told it is only huts.", "v46brief3-1a"],
  ] },
  a46Go: { who: 'awacs', lines: [
    ["Fire carriers from the east. The fat ones. Go out and meet them.", "a46go-1a"],
  ] },
  s46Fall: { who: 'stilt', lines: [
    ["Listen. What you hit falls down. So not over my roofs. Over the trees, be my guest.", "s46fall-1a"],
  ] },
  s46Good: { who: 'stilt', lines: [
    ["That one fell in the forest. The forest is wet. I like you.", "s46good-1a"],
  ] },
  s46Roofs: { who: 'stilt', lines: [
    ["On the roofs! It fell on the roofs! I said not over the roofs!", "s46roofs-1a"],
  ] },
  w46Close: { who: 'wing', lines: [
    ["It does not like you that close. It is over the water now. Take it.", "w46close-1a"],
  ] },
  s46Row: { who: 'stilt', lines: [
    ["A whole row is gone. My cousin sold pots there.", "s46row-1a"],
  ] },
  a46Row: { who: 'awacs', lines: [
    ["They have lost another row, Ember One.", "a46row-1a"],
  ] },
  s46Row2: { who: 'stilt', lines: [
    ["It burns, it burns! Are you selling something up there or helping?", "s46row2-1a"],
  ] },
  s46Last: { who: 'stilt', lines: [
    ["One more and there is no market.", "s46last-1a"],
  ] },
  s46First: { who: 'stilt', lines: [
    ["The first ones are gone. Now watch, we go. Everybody, everybody!", "s46first-1a"],
  ] },
  s46Boats: { who: 'stilt', lines: [
    ["Ten boats, five ways out. They cannot follow all of us. You can.", "s46boats-1a"],
  ] },
  v46Gun: { who: 'evensong', lines: [
    ["They have put gun boats across the ways out. It was all in order, with a stamp on it.", "v46gun-1a"],
  ] },
  s46Clear: { who: 'stilt', lines: [
    ["That way is open. Go, go, go!", "s46clear-1a"],
  ] },
  s46Half: { who: 'stilt', lines: [
    ["Half of us are in the trees. The slow half is still here.", "s46half-1a"],
  ] },
  s46Lost: { who: 'stilt', lines: [
    ["They sank one. They sank a boat with people in it.", "s46lost-1a"],
  ] },
  a46Yours: { who: 'awacs', lines: [
    ["Check your fire! That boat was full of people!", "a46yours-1a"],
  ] },
  s46Away: { who: 'stilt', lines: [
    ["All away. I am staying. Somebody has to mind the store.", "s46away-1a"],
  ] },
  v46Wait: { who: 'evensong', lines: [
    ["Leave the fire to the rain. It needs half a minute, if nobody brings more.", "v46wait-1a"],
  ] },
  v46Rain: { who: 'evensong', lines: [
    ["The rain is stopping, Ember One. What burns now will burn.", "v46rain-1a"],
  ] },
  a46Win: { who: 'awacs', lines: [
    ["The market is standing. She says they open tomorrow.", "a46win-1a"],
  ] },
  a47Brief1: { who: 'awacs', lines: [
    ["Lantern Island. Towers, lamps and guns, and ninety people in twelve huts. Some of them are ours.", "a47brief1-1a"],
  ] },
  x47Brief2: { who: 'wing3', lines: [
    ["Whistler is in there. Three years now. He taught me to fly. Nothing falls on those huts.", "x47brief2-1a"],
  ] },
  d47Brief3: { who: 'drover', lines: [
    ["You put the lights out, I put down on the river, they climb in. It is not a complicated plan. I like that about it.", "d47brief3-1a"],
  ] },
  a47Go: { who: 'awacs', lines: [
    ["Up the river, Ember One. Below the trees nobody sees you.", "a47go-1a"],
  ] },
  a47Seen: { who: 'awacs', lines: [
    ["They have you. So much for quiet.", "a47seen-1a"],
  ] },
  i47First: { who: 'whistler', lines: [
    ["This is the camp kitchen calling, on the camp radio. If that is an engine I hear, I would like it to be yours.", "i47first-1a"],
  ] },
  x47Guns: { who: 'wing3', lines: [
    ["Guns outside the fence first. Anything you like for those.", "x47guns-1a"],
  ] },
  x47Gun: { who: 'wing3', lines: [
    ["Now the towers. Gun only. No missiles near those huts.", "x47gun-1a"],
  ] },
  v47Half: { who: 'evensong', lines: [
    ["Three lamps left. They are asking headquarters what to do. Headquarters is asleep.", "v47half-1a"],
  ] },
  x47Hut: { who: 'wing3', lines: [
    ["That was a hut! Those are ours in there!", "x47hut-1a"],
  ] },
  a47Hut: { who: 'awacs', lines: [
    ["You hit a hut, Ember One. Come at them along the fence.", "a47hut-1a"],
  ] },
  x47Last: { who: 'wing3', lines: [
    ["Not one more. Please.", "x47last-1a"],
  ] },
  d47Dark: { who: 'drover', lines: [
    ["Nice and dark. Coming in. Somebody hold the river still.", "d47dark-1a"],
  ] },
  v47Boats: { who: 'evensong', lines: [
    ["Gun boats, from down the river. They were told it was a fire.", "v47boats-1a"],
  ] },
  x47Boat: { who: 'wing3', lines: [
    ["One boat down. Thank you.", "x47boat-1a"],
  ] },
  d47Down: { who: 'drover', lines: [
    ["Drover is on the water. Watch your step, ladies and gentlemen.", "d47down-1a"],
  ] },
  d47Hit: { who: 'drover', lines: [
    ["They are shooting at my boat. I only have the one.", "d47hit-1a"],
  ] },
  x47Run: { who: 'wing3', lines: [
    ["They are on the landing. All of them. They are carrying each other.", "x47run-1a"],
  ] },
  i47Grass: { who: 'whistler', lines: [
    ["Leave my seat to somebody else. There is an aircraft on the grass, and nobody is looking at it.", "i47grass-1a"],
  ] },
  i47Gun: { who: 'whistler', lines: [
    ["There is a gun at the end of this strip. Would you mind?", "i47gun-1a"],
  ] },
  i47Roll: { who: 'whistler', lines: [
    ["Three years. Let us see if my feet remember.", "i47roll-1a"],
  ] },
  i47Air: { who: 'whistler', lines: [
    ["They remember. Whistler is in the air. Who am I following?", "i47air-1a"],
  ] },
  d47Load: { who: 'drover', lines: [
    ["That is everybody. Drover is moving.", "d47load-1a"],
  ] },
  d47Up: { who: 'drover', lines: [
    ["Off the water. Ninety passengers, and not one ticket.", "d47up-1a"],
  ] },
  v47Relief: { who: 'evensong', lines: [
    ["Their relief flight is coming. It is six minutes late. That will go on their record.", "v47relief-1a"],
  ] },
  i47Home: { who: 'whistler', lines: [
    ["Ember Three taught himself to land, you know. I only watched. Is he there?", "i47home-1a"],
  ] },
  a47Win: { who: 'awacs', lines: [
    ["All of them are out. And one aircraft we did not come with.", "a47win-1a"],
  ] },
  a48Brief1: { who: 'awacs', lines: [
    ["What the barges carry is made somewhere, Ember One. There is a warm wind out of the great fall.", "a48brief1-1a"],
  ] },
  i48Brief2: { who: 'whistler', lines: [
    ["I loaded there for three years. You go in through the water. It looks like a wall. It is only water.", "i48brief2-1a"],
  ] },
  v48Brief3: { who: 'evensong', lines: [
    ["Four stores of powder and one furnace. In by the water, out by the cliff. Nobody has ever left by air.", "v48brief3-1a"],
  ] },
  a48Go: { who: 'awacs', lines: [
    ["There is a barge ahead of you with her lamp lit. Stay behind her.", "a48go-1a"],
  ] },
  i48Watch: { who: 'whistler', lines: [
    ["Now watch her. She does not slow down.", "i48watch-1a"],
  ] },
  i48In: { who: 'whistler', lines: [
    ["And in she goes. I told you.", "i48in-1a"],
  ] },
  a48Guns: { who: 'awacs', lines: [
    ["They have seen you. The guns round the pool first.", "a48guns-1a"],
  ] },
  h48Hall: { who: 'harbourmaster', lines: [
    ["That hall took us eleven years, pilot. I would ask you to leave it as it is.", "h48hall-1a"],
  ] },
  i48Now: { who: 'whistler', lines: [
    ["Now you. Low, in the middle, and keep your eyes open. It is worth it.", "i48now-1a"],
  ] },
  i48Slow: { who: 'whistler', lines: [
    ["Slower. The water does not mind waiting.", "i48slow-1a"],
  ] },
  a48Inside: { who: 'awacs', lines: [
    ["Ember One, we have lost you. Ember One, where are you?", "a48inside-1a"],
  ] },
  v48Men: { who: 'evensong', lines: [
    ["He has sent his people out by the stairs. He counts everything, but he does count them.", "v48men-1a"],
  ] },
  i48Again: { who: 'whistler', lines: [
    ["Round to the right, and in again. She is still running.", "i48again-1a"],
  ] },
  i48One: { who: 'whistler', lines: [
    ["One left. I stacked that one myself. Badly, I hope.", "i48one-1a"],
  ] },
  i48Door: { who: 'whistler', lines: [
    ["The furnace door is open. Straight ahead as you come in. You cannot miss it.", "i48door-1a"],
  ] },
  h48Eleven: { who: 'harbourmaster', lines: [
    ["Eleven years. Well. Watch your wings in the bend.", "h48eleven-1a"],
  ] },
  i48Out: { who: 'whistler', lines: [
    ["That is the roof! Out! Keep right, and do not look back!", "i48out-1a"],
  ] },
  a48Out: { who: 'awacs', lines: [
    ["Burner, Ember One. All of it.", "a48out-1a"],
  ] },
  v48Behind: { who: 'evensong', lines: [
    ["It is right behind you.", "v48behind-1a"],
  ] },
  a48There: { who: 'awacs', lines: [
    ["There you are. We saw the whole mountain sit down.", "a48there-1a"],
  ] },
  i48Quiet: { who: 'whistler', lines: [
    ["Three years I listened to that water. It sounds better now.", "i48quiet-1a"],
  ] },
  a48Win: { who: 'awacs', lines: [
    ["The Long Veil is only a waterfall again.", "a48win-1a"],
  ] },
  a49Brief1: { who: 'awacs', lines: [
    ["They are burning the forest to burn what is in it. The wind is toward Hundred Steps, and there are eight hundred people on the stairs.", "a49brief1-1a"],
  ] },
  d49Brief2: { who: 'drover', lines: [
    ["Three boats with full bellies. But in that smoke I could not find my own nose. You fly the line, we drop where you have been.", "d49brief2-1a"],
  ] },
  i49Brief3: { who: 'whistler', lines: [
    ["Low along the slope, on this side of the fire. I would come along, but they have given me a desk for the day.", "i49brief3-1a"],
  ] },
  d49Go: { who: 'drover', lines: [
    ["Drovers One to Three, on our way. Come along behind us, Ember One.", "d49go-1a"],
  ] },
  v49Island: { who: 'evensong', lines: [
    ["I count one island too many in the Sleeping Pool. I have counted it twice.", "v49island-1a"],
  ] },
  a49Fire: { who: 'awacs', lines: [
    ["There it is. It will be over the ridge in two minutes.", "a49fire-1a"],
  ] },
  d49Mark: { who: 'drover', lines: [
    ["Fly low over the marks. Where you have been, I see a light. Where I see a light, it rains.", "d49mark-1a"],
  ] },
  d49See: { who: 'drover', lines: [
    ["I see your light. Water on its way.", "d49see-1a"],
  ] },
  d49Full: { who: 'drover', lines: [
    ["Tank is full and we are climbing. She flies like a bathtub, because she is one.", "d49full-1a"],
  ] },
  d49Blind: { who: 'drover', lines: [
    ["I cannot see a thing. Half of that was for the frogs. Mark it for me.", "d49blind-1a"],
  ] },
  v49Come: { who: 'evensong', lines: [
    ["Two of theirs. They have orders to let it burn.", "v49come-1a"],
  ] },
  d49Hit: { who: 'drover', lines: [
    ["Somebody is shooting at my bathtub!", "d49hit-1a"],
  ] },
  d49Lost: { who: 'drover', lines: [
    ["One of mine is down. Two parachutes. Keep going.", "d49lost-1a"],
  ] },
  v49Half: { who: 'evensong', lines: [
    ["Half of the line is laid. The people on the steps have started to sing. I do not know the song.", "v49half-1a"],
  ] },
  i49Near: { who: 'whistler', lines: [
    ["It is nearly at the line. That piece, now!", "i49near-1a"],
  ] },
  a49Through: { who: 'awacs', lines: [
    ["It is through the line. Get water on it before it is at the steps!", "a49through-1a"],
  ] },
  d49Holds: { who: 'drover', lines: [
    ["It came to the wet and lay down. Good dog.", "d49holds-1a"],
  ] },
  a49Steps: { who: 'awacs', lines: [
    ["Fire at the foot of the steps.", "a49steps-1a"],
  ] },
  d49Steps: { who: 'drover', lines: [
    ["Too late there. Next one, next one!", "d49steps-1a"],
  ] },
  a49Last: { who: 'awacs', lines: [
    ["One more, and there is nowhere left to stand.", "a49last-1a"],
  ] },
  a49Bomb: { who: 'awacs', lines: [
    ["That one was for the temple. It is still standing. It has stood through worse.", "a49bomb-1a"],
  ] },
  a49People: { who: 'awacs', lines: [
    ["They are passing up water by hand, on every stair. Eight hundred of them.", "a49people-1a"],
  ] },
  d49Closed: { who: 'drover', lines: [
    ["That is the line. All eight. Let it come and have a look.", "d49closed-1a"],
  ] },
  i49Lit: { who: 'whistler', lines: [
    ["That desk was boring. I am coming out. Leave me one of the men who lit this.", "i49lit-1a"],
  ] },
  a49Win: { who: 'awacs', lines: [
    ["The fire is out at the foot of the steps. Drover says he has been wetter, but not often.", "a49win-1a"],
  ] },
  a50Brief1: { who: 'awacs', lines: [
    ["One island in the Sleeping Pool was never on the map, Ember One. Yesterday we counted it twice.", "a50brief1-1a"],
  ] },
  h50Brief2: { who: 'harbourmaster', lines: [
    ["I asked them to let it lie. I want that written down somewhere. I did ask.", "h50brief2-1a"],
  ] },
  s50Brief3: { who: 'stilt', lines: [
    ["My grandmother told us about a stone man in the river, who carried people across for nothing. One night he was gone. Now you know what I know.", "s50brief3-1a"],
  ] },
  a50Go: { who: 'awacs', lines: [
    ["Down the river to the Pool. Have a look at it. Only a look.", "a50go-1a"],
  ] },
  v50Still: { who: 'evensong', lines: [
    ["There is nobody on their radio tonight. Nobody at all. I do not like it.", "v50still-1a"],
  ] },
  i50Frogs: { who: 'whistler', lines: [
    ["Listen. The frogs have stopped.", "i50frogs-1a"],
  ] },
  v50Crane: { who: 'evensong', lines: [
    ["One crane down. It has a limp now.", "v50crane-1a"],
  ] },
  i50Wheel: { who: 'whistler', lines: [
    ["That was a wheel! I greased that wheel for a year. Badly!", "i50wheel-1a"],
  ] },
  i50With: { who: 'whistler', lines: [
    ["Two more for you. I know this thing from the inside, and I hated every deck of it.", "i50with-1a"],
  ] },
  s50Near: { who: 'stilt', lines: [
    ["We see its lamps from the bridge! We see it from the bridge!", "s50near-1a"],
  ] },
  s50Bells: { who: 'stilt', lines: [
    ["We hear it now. Every bell in the market is ringing. Nobody is asleep, believe me.", "s50bells-1a"],
  ] },
  s50Him: { who: 'stilt', lines: [
    ["That is him. That is the old ferryman. They built it round him.", "s50him-1a"],
  ] },
  v50Leave: { who: 'evensong', lines: [
    ["They are leaving it, in every boat they have. Let them go, Ember One. They are only tired.", "v50leave-1a"],
  ] },
  s50Stands: { who: 'stilt', lines: [
    ["He is still standing. The river just goes around him. My grandmother would tell us all to go home and sleep.", "s50stands-1a"],
  ] },
  h50Wet: { who: 'harbourmaster', lines: [
    ["I am on the bank. I have wet feet, and nothing left to count. It is a curious feeling. Good night, pilot.", "h50wet-1a"],
  ] },
  a50Win: { who: 'awacs', lines: [
    ["It is over. The river is going around it. It will do that for a long time.", "a50win-1a"],
  ] },
  a50End1: { who: 'awacs', lines: [
    ["The Thousand Mouths are open, and nobody has to pay to go down them.", "a50end1-1a"],
  ] },
  a50End2: { who: 'awacs', lines: [
    ["Get some rest, Ember One. The next road goes up.", "a50end2-1a"],
  ] },
  fyArrive: { who: 'awacs', lines: [
    ["Ember One, that island is moving. That is not an island.", "fyarrive-1a"],
  ] },
  fyHow: { who: 'awacs', lines: [
    ["Guns under the trees, and four cranes that push it along. Start with those.", "fyhow-1a"],
  ] },
  fyUnder: { who: 'awacs', lines: [
    ["Its guns cannot look down its own sides. Stay low along the river.", "fyunder-1a"],
  ] },
  fyDoors: { who: 'awacs', lines: [
    ["It breathes through those doors, one side and then the other. Hit the wheels while they stand open!", "fydoors-1a"],
  ] },
  fyPut: { who: 'awacs', lines: [
    ["That lamp in his hand is what drives it. Put out the lamp, and leave the old man standing.", "fyput-1a"],
  ] },
  fyOpen: { who: 'awacs', lines: [
    ["The deck is opening. Something is standing up in there. Ember One, what is that?", "fyopen-1a"],
  ] },
  fyFall: { who: 'awacs', lines: [
    ["It is breaking up. Get away from the river!", "fyfall-1a"],
  ] },
  fyDown: { who: 'awacs', lines: [
    ["The works are gone. And he is still standing.", "fydown-1a"],
  ] },
  fyCapt1: { who: 'harbourmaster', lines: [
    ["I am sorry you had to see it. Nobody was to see it.", "fycapt1-1a"],
  ] },
  fyCapt2: { who: 'harbourmaster', lines: [
    ["Two of my wheels are gone. Please stop now.", "fycapt2-1a"],
  ] },
  fyCapt3: { who: 'harbourmaster', lines: [
    ["Let him go, then. He was never ours.", "fycapt3-1a"],
  ] },
  fyWing: { who: 'wing', lines: [
    ["The trees are falling off it. It just keeps coming up.", "fywing-1a"],
  ] },
  fyWing2: { who: 'wing', lines: [
    ["Look at him. He was there all the time.", "fywing2-1a"],
  ] },
  fySteps1: { who: 'harbourmaster', lines: [
    ["Shut the doors. Shut all of them, and keep her moving.", "fysteps1-1a"],
  ] },
  fyFlood: { who: 'awacs', lines: [
    ["It is lifting its bow. It is going to throw the river at you. Climb!", "fyflood-1a"],
  ] },
  fyHit1: { who: 'harbourmaster', lines: [
    ["The river takes what is low. I did warn them.", "fyhit1-1a"],
  ] },
  fyMiss1: { who: 'harbourmaster', lines: [
    ["Over it. Well flown. I mean that.", "fymiss1-1a"],
  ] },
  fySky: { who: 'awacs', lines: [
    ["Mortars, straight up! The sky is going to burn. Get down to the trees!", "fysky-1a"],
  ] },
  fyHit2: { who: 'harbourmaster', lines: [
    ["You should have stayed with the trees.", "fyhit2-1a"],
  ] },
  fyMiss2: { who: 'harbourmaster', lines: [
    ["Under it. You learn this country quickly.", "fymiss2-1a"],
  ] },
  fyLamp: { who: 'awacs', lines: [
    ["That lamp is turning to you. Get out of its light!", "fylamp-1a"],
  ] },
  fyHit3: { who: 'harbourmaster', lines: [
    ["They told me it was only a lamp.", "fyhit3-1a"],
  ] },
  fyMiss3: { who: 'harbourmaster', lines: [
    ["Again. Turn it on him again.", "fymiss3-1a"],
  ] },
  a51Brief1: { who: 'awacs', lines: [
    ["This is the Highstair, Ember One. What you see is the top. The rest is under the cloud.", "a51brief1-1a"],
  ] },
  v51Brief2: { who: 'evensong', lines: [
    ["Their interceptors wait in the cloud, and come up when somebody goes by. They call it fishing.", "v51brief2-1a"],
  ] },
  a51Brief3: { who: 'awacs', lines: [
    ["There is one hole in it, over the Door. Down there, and along the railway to Stairfoot.", "a51brief3-1a"],
  ] },
  a51Go: { who: 'awacs', lines: [
    ["Good morning, Ember One. Take a moment. We do not often send you anywhere like this.", "a51go-1a"],
  ] },
  w51View: { who: 'wing', lines: [
    ["And people live here. On purpose.", "w51view-1a"],
  ] },
  w51Jump: { who: 'wing', lines: [
    ["Straight out of the white! And there he goes, back in.", "w51jump-1a"],
  ] },
  v51Fish: { who: 'evensong', lines: [
    ["Look at the cloud, not at the sky. Where it swells, somebody is coming up.", "v51fish-1a"],
  ] },
  v51Three: { who: 'evensong', lines: [
    ["They come up together now. Alone it was not a success.", "v51three-1a"],
  ] },
  a51Under: { who: 'awacs', lines: [
    ["Not into the cloud, Ember One. It has mountains in it.", "a51under-1a"],
  ] },
  a51Hole: { who: 'awacs', lines: [
    ["That was all of them. Now the hole, Ember One. Straight down, and pull out early.", "a51hole-1a"],
  ] },
  v51Two: { who: 'evensong', lines: [
    ["Two more, on their way up through the hole. You will meet them in the middle.", "v51two-1a"],
  ] },
  w51Down: { who: 'wing', lines: [
    ["It is still night down here. They have the lamps lit.", "w51down-1a"],
  ] },
  a51Valley: { who: 'awacs', lines: [
    ["That is the Stair. Follow the railway south, and stay low. Their guns are looking up.", "a51valley-1a"],
  ] },
  e51Where: { who: 'enemy', lines: [
    ["He was to come from above! They said from above!", "e51where-1a"],
  ] },
  v51See: { who: 'evensong', lines: [
    ["They have seen you. All of them, and all at once.", "v51see-1a"],
  ] },
  a51Train: { who: 'awacs', lines: [
    ["The long train in the yard is ammunition. You need only hit it once.", "a51train-1a"],
  ] },
  w51Chain: { who: 'wing', lines: [
    ["One. Two. Three. I think that was a train.", "w51chain-1a"],
  ] },
  v51Phone: { who: 'evensong', lines: [
    ["A telephone is ringing down there, and nobody is left to pick it up. Let me.", "v51phone-1a"],
  ] },
  a51Win: { who: 'awacs', lines: [
    ["That was the bottom step, Ember One. There are a good many more.", "a51win-1a"],
  ] },
  a52Brief1: { who: 'awacs', lines: [
    ["Three ammunition trains today. They hide in the tunnels, and run from one to the next.", "a52brief1-1a"],
  ] },
  b52Brief2: { who: 'boxnine', lines: [
    ["Signal box nine, High Halt. I have the timetable in front of me. Do you have a pencil?", "b52brief2-1a"],
  ] },
  a52Brief3: { who: 'awacs', lines: [
    ["Seventy-one years old, eleven winters alone up there. He says he has never been a minute out.", "a52brief3-1a"],
  ] },
  b52Go: { who: 'boxnine', lines: [
    ["The first one leaves the fourth tunnel in half a minute. To the second, if you please.", "b52go-1a"],
  ] },
  b52Out: { who: 'boxnine', lines: [
    ["It is coming out of the tunnel. Now.", "b52out-1a"],
  ] },
  b52Missed: { who: 'boxnine', lines: [
    ["It is in the next tunnel. It stands there for a while. Go ahead and wait for it.", "b52missed-1a"],
  ] },
  t52First: { who: 'stationmaster', lines: [
    ["The ammunition train to the coast is cancelled. We apologise to the coast.", "t52first-1a"],
  ] },
  b52Two: { who: 'boxnine', lines: [
    ["Two at once now, in two places. I have written down which is first.", "b52two-1a"],
  ] },
  t52Fighters: { who: 'stationmaster', lines: [
    ["Two fighters are arriving from the north. Please stand back from the edge of the platform.", "t52fighters-1a"],
  ] },
  b52Noon: { who: 'boxnine', lines: [
    ["The twelve-four is a passenger train. Three coaches, a good many children, and my sister.", "b52noon-1a"],
  ] },
  b52Behind: { who: 'boxnine', lines: [
    ["And the last of theirs runs right behind it, under steel plates. That is not allowed.", "b52behind-1a"],
  ] },
  b52Rock: { who: 'boxnine', lines: [
    ["There is a loose rock over the next tunnel. I have written eleven letters about that rock.", "b52rock-1a"],
  ] },
  b52Now: { who: 'boxnine', lines: [
    ["The last coach is in. Now, please.", "b52now-1a"],
  ] },
  b52Early: { who: 'boxnine', lines: [
    ["Too early! The twelve-four is still outside. They are getting out, and walking.", "b52early-1a"],
  ] },
  b52Late: { who: 'boxnine', lines: [
    ["They are both through. There is another rock over the tunnel after that. Letter number twelve.", "b52late-1a"],
  ] },
  t52Last: { who: 'stationmaster', lines: [
    ["Who has closed my tunnel? I have given no permission to close a tunnel.", "t52last-1a"],
  ] },
  b52Arrive: { who: 'boxnine', lines: [
    ["The twelve-four, in Stairfoot, on time. I shall write that in the book.", "b52arrive-1a"],
  ] },
  a52Win: { who: 'awacs', lines: [
    ["He asks whether we fly on Tuesdays as well. There is another one on Tuesdays.", "a52win-1a"],
  ] },
  a53Brief1: { who: 'awacs', lines: [
    ["Over the pass, at three and a half thousand metres, the air is thin. Every turn is wide.", "a53brief1-1a"],
  ] },
  v53Brief2: { who: 'evensong', lines: [
    ["Rime. Five of them, in white. They wait with the sun behind them, and then they fall.", "v53brief2-1a"],
  ] },
  a53Brief3: { who: 'awacs', lines: [
    ["Whoever is lower has lost. But the wind goes up along the ridges, Ember One. So can you.", "a53brief3-1a"],
  ] },
  a53Go: { who: 'awacs', lines: [
    ["Look for their trails. Up here nobody can hide one.", "a53go-1a"],
  ] },
  r53Below: { who: 'rime', lines: [
    ["There is somebody below. Quietly, now. One after the other.", "r53below-1a"],
  ] },
  a53Fall: { who: 'awacs', lines: [
    ["One of them is falling. Turn in under him!", "a53fall-1a"],
  ] },
  v53Low: { who: 'evensong', lines: [
    ["Now he is below you, and slow. That is the moment. It is always the same moment.", "v53low-1a"],
  ] },
  w53Wind: { who: 'wing', lines: [
    ["See the snow going straight up over that ridge? That is wind. Use it like a stair.", "w53wind-1a"],
  ] },
  a53Uphill: { who: 'awacs', lines: [
    ["A missile does not climb well in this air. Shoot downhill.", "a53uphill-1a"],
  ] },
  r53One: { who: 'rime', lines: [
    ["One of us is gone. Nobody shouts, please.", "r53one-1a"],
  ] },
  v53Pair: { who: 'evensong', lines: [
    ["They will come two at a time now. One out of the sun, one from the other side.", "v53pair-1a"],
  ] },
  r53Lead: { who: 'rime', lines: [
    ["Stay where you are, all of you. I will go down myself.", "r53lead-1a"],
  ] },
  v53Hang: { who: 'evensong', lines: [
    ["He goes straight up again, and at the top he hangs. Only for a breath. Then.", "v53hang-1a"],
  ] },
  r53Enough: { who: 'rime', lines: [
    ["Enough. It was quiet up here before we came. Let us leave it quiet.", "r53enough-1a"],
  ] },
  a53Win: { who: 'awacs', lines: [
    ["He is going home. Let him. The pass is ours, Ember One. It is a long way down.", "a53win-1a"],
  ] },
  a55Brief1: { who: 'awacs', lines: [
    ["Three dams, and four villages below them. The Charter would sooner blow them up than lose them.", "a55brief1-1a"],
  ] },
  v55Brief2: { who: 'evensong', lines: [
    ["Charges along the crests, one after another. And somebody with a clock beside his telephone.", "v55brief2-1a"],
  ] },
  a55Brief3: { who: 'awacs', lines: [
    ["The gun, and only the gun. Over the water, level with the crest. Nothing may hit the walls.", "a55brief3-1a"],
  ] },
  a55Go: { who: 'awacs', lines: [
    ["First Step, Ember One. Over the wall, turn above the lake, and come back level.", "a55go-1a"],
  ] },
  v55Clock: { who: 'evensong', lines: [
    ["Do you hear it? That is an alarm clock. A cheap one. He has it beside the telephone.", "v55clock-1a"],
  ] },
  a55First: { who: 'awacs', lines: [
    ["One. The lake can have it.", "a55first-1a"],
  ] },
  w55Neat: { who: 'wing', lines: [
    ["I would clap, but I am holding my breath.", "w55neat-1a"],
  ] },
  w55Blast: { who: 'wing', lines: [
    ["That was a charge. The wall is still there. Tell me the wall is still there.", "w55blast-1a"],
  ] },
  a55Wall: { who: 'awacs', lines: [
    ["Not at the wall, Ember One. There are people under it.", "a55wall-1a"],
  ] },
  a55Last: { who: 'awacs', lines: [
    ["That wall will not stand another one.", "a55last-1a"],
  ] },
  a55One: { who: 'awacs', lines: [
    ["The First Step stands. The next is five kilometres up the valley.", "a55one-1a"],
  ] },
  v55Boat: { who: 'evensong', lines: [
    ["This one is not on land. He sits in a boat, on the lake, in the mist.", "v55boat-1a"],
  ] },
  v55Lamp: { who: 'evensong', lines: [
    ["He shows a lamp before each one, to warn his own people. Look for it on the water.", "v55lamp-1a"],
  ] },
  e55Boat: { who: 'enemy', lines: [
    ["He is over the lake! He has seen the lamp! Fire them, fire the next one!", "e55boat-1a"],
  ] },
  a55Boat: { who: 'awacs', lines: [
    ["Nobody is left at the telephone. The rest of them are only boxes now.", "a55boat-1a"],
  ] },
  w55Jets: { who: 'wing', lines: [
    ["Fighters. Of course. Just when somebody has to hold still.", "w55jets-1a"],
  ] },
  a55Two: { who: 'awacs', lines: [
    ["The Second Step stands. One more, the highest, with Overwater right at its foot.", "a55two-1a"],
  ] },
  v55Wasp: { who: 'evensong', lines: [
    ["The last one hangs before the wall, like a wasp at a window. Do not hit the window.", "v55wasp-1a"],
  ] },
  a55Along: { who: 'awacs', lines: [
    ["Along the wall, Ember One. Never at it.", "a55along-1a"],
  ] },
  e55Heli: { who: 'enemy', lines: [
    ["Stay close to the wall! Closer! He will not dare!", "e55heli-1a"],
  ] },
  w55Bee: { who: 'wing', lines: [
    ["No more wasp. And not a crack in the window.", "w55bee-1a"],
  ] },
  a55Three: { who: 'awacs', lines: [
    ["All three stand. You may breathe again, Ember One.", "a55three-1a"],
  ] },
  a55Free: { who: 'awacs', lines: [
    ["Now they send bombers for it, over the glacier. Missiles are free again.", "a55free-1a"],
  ] },
  v55Bombers: { who: 'evensong', lines: [
    ["They were told that nobody lives below the wall. I am telling them now. They do not answer.", "v55bombers-1a"],
  ] },
  a55Win: { who: 'awacs', lines: [
    ["Four villages are having breakfast, and do not know why the windows shook.", "a55win-1a"],
  ] },
  a56Brief1: { who: 'awacs', lines: [
    ["There was one more charge, deep in the Third Step. Nobody saw it. It is still counting.", "a56brief1-1a"],
  ] },
  v56Brief2: { who: 'evensong', lines: [
    ["Nobody can reach it in time. The man who laid it has told me himself. He was crying.", "v56brief2-1a"],
  ] },
  a56Brief3: { who: 'awacs', lines: [
    ["You fly before the water. Wake Overwater, open the sluices of the lower two, clear the road.", "a56brief3-1a"],
  ] },
  a56Go: { who: 'awacs', lines: [
    ["Overwater first, Ember One. Low over the roofs, with the burner lit. They have to hear you.", "a56go-1a"],
  ] },
  w56Weep: { who: 'wing', lines: [
    ["The wall is weeping. Is it supposed to do that?", "w56weep-1a"],
  ] },
  a56Lower: { who: 'awacs', lines: [
    ["Lower. And louder. Make them hate you.", "a56lower-1a"],
  ] },
  d56First: { who: 'drover', lines: [
    ["Lights, lights! Somebody is shouting at you from a window. Good. Go on.", "d56first-1a"],
  ] },
  d56Awake: { who: 'drover', lines: [
    ["They are up, and climbing the terraces in their nightshirts. That was horribly loud. Thank you.", "d56awake-1a"],
  ] },
  v56Stop: { who: 'evensong', lines: [
    ["He has stopped counting.", "v56stop-1a"],
  ] },
  a56Gone: { who: 'awacs', lines: [
    ["It is gone! The Third Step is gone! Turn round and fly, Ember One!", "a56gone-1a"],
  ] },
  w56Look: { who: 'wing', lines: [
    ["It touched you! I saw it touch you!", "w56look-1a"],
  ] },
  a56Second: { who: 'awacs', lines: [
    ["Second Step. Three red counterweights, on the valley side. Shoot them down, and the gates come up.", "a56second-1a"],
  ] },
  a56Room: { who: 'awacs', lines: [
    ["The lake is falling. That is room for the water. Every metre counts.", "a56room-1a"],
  ] },
  a56Hurry: { who: 'awacs', lines: [
    ["All three. Now let it come.", "a56hurry-1a"],
  ] },
  a56Over2: { who: 'awacs', lines: [
    ["It is over the Second Step. The wall holds. One more, Ember One!", "a56over2-1a"],
  ] },
  d56Lake: { who: 'drover', lines: [
    ["Drover, on the last lake, with sixty people and a piano. I would like to leave now.", "d56lake-1a"],
  ] },
  v56Tell: { who: 'evensong', lines: [
    ["I have told the gunners on the wall what is coming. They think it is a trick.", "v56tell-1a"],
  ] },
  a56Room2: { who: 'awacs', lines: [
    ["One gate. More. It has not become any smaller for you.", "a56room2-1a"],
  ] },
  v56Believe: { who: 'evensong', lines: [
    ["Now they believe me. They are running. Let them run.", "v56believe-1a"],
  ] },
  w56Hurry: { who: 'wing', lines: [
    ["Three rivers out of a wall. I will never take a bath again.", "w56hurry-1a"],
  ] },
  d56Hall: { who: 'drover', lines: [
    ["The night shift is out, and up the hill. They forgot the cat. No, they have it.", "d56hall-1a"],
  ] },
  a56Over1: { who: 'awacs', lines: [
    ["And over the First. Both walls hold. Nobody is left up there.", "a56over1-1a"],
  ] },
  d56Road: { who: 'drover', lines: [
    ["Five lorries in the gorge, and the Charter has barred the road. They cannot wait, Ember One.", "d56road-1a"],
  ] },
  e56Bar: { who: 'enemy', lines: [
    ["Nobody passes without a paper! What is that noise?", "e56bar-1a"],
  ] },
  a56Bar: { who: 'awacs', lines: [
    ["The barrier is down. Drive, drive, drive!", "a56bar-1a"],
  ] },
  w56Close: { who: 'wing', lines: [
    ["It is right behind the last one. I can see his lamps in the spray!", "w56close-1a"],
  ] },
  d56Lost: { who: 'drover', lines: [
    ["We have lost one. Do not look. Go on to the next.", "d56lost-1a"],
  ] },
  d56Safe: { who: 'drover', lines: [
    ["They are out, on the high bank. Count them again for me, will you? Slowly.", "d56safe-1a"],
  ] },
  a56Win: { who: 'awacs', lines: [
    ["The valley is wide here. Look, it lies down, like an old dog. Well flown, Ember One.", "a56win-1a"],
  ] },
  a54Brief1: { who: 'awacs', lines: [
    ["They are building a gun inside that mountain. We have never seen it. We hear the hammering.", "a54brief1-1a"],
  ] },
  b54Brief2: { who: 'boxnine', lines: [
    ["The noon goods is long and loud. Nobody looks at what comes behind it into the tunnel.", "b54brief2-1a"],
  ] },
  v54Brief3: { who: 'evensong', lines: [
    ["Three cranes in the roof hold the barrel. Without them it is only very heavy.", "v54brief3-1a"],
  ] },
  b54Go: { who: 'boxnine', lines: [
    ["Noon goods is on the wall now, eight wagons. Tuck in behind it, Ember One. Low.", "b54go-1a"],
  ] },
  b54Noon: { who: 'boxnine', lines: [
    ["It is four minutes late. It is always four minutes late. I have written letters.", "b54noon-1a"],
  ] },
  w54Slow: { who: 'wing', lines: [
    ["Stay behind it. As far as they know you are the last wagon.", "w54slow-1a"],
  ] },
  v54Seen: { who: 'evensong', lines: [
    ["Somebody has counted the wagons. He got to nine. There are guns at the mouth.", "v54seen-1a"],
  ] },
  w54In: { who: 'wing', lines: [
    ["It is in. Follow the red lamp. I shall meet you on the other side, I hope.", "w54in-1a"],
  ] },
  b54Middle: { who: 'boxnine', lines: [
    ["Look at the lamps, not at the walls. That is what I tell the drivers.", "b54middle-1a"],
  ] },
  a54Cranes: { who: 'awacs', lines: [
    ["Cranes, Ember One, in the roof, half way. Take them as they come.", "a54cranes-1a"],
  ] },
  w54What: { who: 'wing', lines: [
    ["What is that? Under the sheets, on the right. What is that?", "w54what-1a"],
  ] },
  v54Word: { who: 'evensong', lines: [
    ["They have a word for it. The Stairkeeper. They say it quietly.", "v54word-1a"],
  ] },
  t54Lamps: { who: 'stationmaster', lines: [
    ["The upper tunnel is closed for maintenance. All lamps will be extinguished. We apologise.", "t54lamps-1a"],
  ] },
  b54Back: { who: 'boxnine', lines: [
    ["One crane still holds it. Go back in from the top. I have nothing booked. They might.", "b54back-1a"],
  ] },
  w54Dark: { who: 'wing', lines: [
    ["They have put the lamps out!", "w54dark-1a"],
  ] },
  w54Light: { who: 'wing', lines: [
    ["There is a light in there. It is coming up. It is a train!", "w54light-1a"],
  ] },
  b54Again: { who: 'boxnine', lines: [
    ["It has let nothing go yet. Round, and once more. The tunnel is not going anywhere.", "b54again-1a"],
  ] },
  v54Chain: { who: 'evensong', lines: [
    ["It hangs by one chain. They are all running. Give them the time it takes you to turn.", "v54chain-1a"],
  ] },
  w54Red: { who: 'wing', lines: [
    ["Every lamp in there is red now. I think they mean you.", "w54red-1a"],
  ] },
  a54Out: { who: 'awacs', lines: [
    ["The barrel is down. The powder is burning. Out, Ember One, out!", "a54out-1a"],
  ] },
  b54Gate: { who: 'boxnine', lines: [
    ["They are letting the gate down. It sticks, that gate. Go under it.", "b54gate-1a"],
  ] },
  w54Behind: { who: 'wing', lines: [
    ["It is right behind you!", "w54behind-1a"],
  ] },
  w54There: { who: 'wing', lines: [
    ["There you are. You are smoking. It suits you.", "w54there-1a"],
  ] },
  b54Shook: { who: 'boxnine', lines: [
    ["My window has gone. Eleven winters it held.", "b54shook-1a"],
  ] },
  t54Delay: { who: 'stationmaster', lines: [
    ["The Stairkeeper will depart with a delay of six days. I do not accept delays.", "t54delay-1a"],
  ] },
  a54Win: { who: 'awacs', lines: [
    ["Six days, Ember One. That is what one crane is worth. Come home.", "a54win-1a"],
  ] },
  a58Brief1: { who: 'awacs', lines: [
    ["The great gun's shells come over this mountain, one to a bucket. There is no other way across.", "a58brief1-1a"],
  ] },
  b58Brief2: { who: 'boxnine', lines: [
    ["Nine kilometres of rope, and never late. I know the men who run it. They would rather not.", "b58brief2-1a"],
  ] },
  v58Brief3: { who: 'evensong', lines: [
    ["Their guns sit under concrete, under the rope. Nobody has asked them what happens if something falls.", "v58brief3-1a"],
  ] },
  a58Go: { who: 'awacs', lines: [
    ["Nothing of yours goes through that roof, Ember One. Look at what hangs over it.", "a58go-1a"],
  ] },
  a58Now: { who: 'awacs', lines: [
    ["Now. Take the bucket.", "a58now-1a"],
  ] },
  w58First: { who: 'wing', lines: [
    ["One bucket, one battery. I would like to be there when they fill in the form.", "w58first-1a"],
  ] },
  v58Roof: { who: 'evensong', lines: [
    ["They are asking the yard whether you are lost. The yard says you must be.", "v58roof-1a"],
  ] },
  b58Next: { who: 'boxnine', lines: [
    ["One every nineteen seconds. If you miss one, there is another. That is what a timetable is.", "b58next-1a"],
  ] },
  w58Miss: { who: 'wing', lines: [
    ["That made a fine hole. In nothing.", "w58miss-1a"],
  ] },
  b58Huts: { who: 'boxnine', lines: [
    ["Two more. Each has a hut beside it. My ropemen are in those. Please.", "b58huts-1a"],
  ] },
  b58Hut: { who: 'boxnine', lines: [
    ["That was a hut. Four men. Let the next one go by, if you are not sure.", "b58hut-1a"],
  ] },
  t58Trade: { who: 'stationmaster', lines: [
    ["Passengers are reminded that goods on the ropeway are not to be touched while in motion.", "t58trade-1a"],
  ] },
  v58Count: { who: 'evensong', lines: [
    ["One battery has stopped answering. The other has moved its lunch under the table.", "v58count-1a"],
  ] },
  w58Up: { who: 'wing', lines: [
    ["Two coming up from the yard. I would keep the ridge between you and them.", "w58up-1a"],
  ] },
  t58Long: { who: 'stationmaster', lines: [
    ["The through goods for the great gun is now departing. All other traffic will stand aside.", "t58long-1a"],
  ] },
  b58Grips: { who: 'boxnine', lines: [
    ["The long one hangs on two grips. Take the front one, and it hangs like a bell.", "b58grips-1a"],
  ] },
  w58Front: { who: 'wing', lines: [
    ["The front grip, Ember One. Do that early. Then stay with it.", "w58front-1a"],
  ] },
  w58Short: { who: 'wing', lines: [
    ["Short. There is a hill less, but there is still a yard.", "w58short-1a"],
  ] },
  t58Again: { who: 'stationmaster', lines: [
    ["A second long shell is departing. The first is regretted.", "t58again-1a"],
  ] },
  t58In: { who: 'stationmaster', lines: [
    ["The first long shell has arrived. On time. Thank you for travelling with us.", "t58in-1a"],
  ] },
  r58Back: { who: 'rime', lines: [
    ["There are not many of us left. It is enough snow for one more fall.", "r58back-1a"],
  ] },
  r58Out: { who: 'rime', lines: [
    ["That was the last of the white ones. Mind the cold.", "r58out-1a"],
  ] },
  a58Yard: { who: 'awacs', lines: [
    ["It is down in their yard. Get away from the rope, Ember One. All of it.", "a58yard-1a"],
  ] },
  b58Quiet: { who: 'boxnine', lines: [
    ["The rope has stopped. Eleven winters I have heard it. Listen to that.", "b58quiet-1a"],
  ] },
  t58Late: { who: 'stationmaster', lines: [
    ["The ropeway is closed until further notice. I shall remember this.", "t58late-1a"],
  ] },
  a58Win: { who: 'awacs', lines: [
    ["No more shells come over this mountain. The ropemen are walking home.", "a58win-1a"],
  ] },
  a59Brief1: { who: 'awacs', lines: [
    ["Six hundred people sit in one train on top of the pass. The railwaymen have stolen it.", "a59brief1-1a"],
  ] },
  b59Brief2: { who: 'boxnine', lines: [
    ["Borrowed. The Stationmaster has set every lamp to red. A train stops at a red lamp. Even ours.", "b59brief2-1a"],
  ] },
  v59Brief3: { who: 'evensong', lines: [
    ["They would like it back. They have not said what for. Bring it as far as the Harp.", "v59brief3-1a"],
  ] },
  b59Go: { who: 'boxnine', lines: [
    ["Last train, all doors closed. The lamp ahead is red, Ember One. Would you be so kind?", "b59go-1a"],
  ] },
  b59First: { who: 'boxnine', lines: [
    ["Line clear. I have wanted to do that to a lamp for eleven winters.", "b59first-1a"],
  ] },
  w59Heli: { who: 'wing', lines: [
    ["Rotors, coming for the train. They like it slow. So it must not be.", "w59heli-1a"],
  ] },
  w59People: { who: 'wing', lines: [
    ["You can see them at the windows. Somebody has hung a coat over the lamp.", "w59people-1a"],
  ] },
  b59Winters: { who: 'boxnine', lines: [
    ["No, I stay in the box. A line without a signalman is only iron.", "b59winters-1a"],
  ] },
  b59Stands: { who: 'boxnine', lines: [
    ["It stands. The driver keeps the rules, whoever wrote them. Put the lamp out, please.", "b59stands-1a"],
  ] },
  w59Stands: { who: 'wing', lines: [
    ["It stands, and the thing behind it does not. The lamp, Ember One!", "w59stands-1a"],
  ] },
  b59In: { who: 'boxnine', lines: [
    ["Into the Bore. One minute in the mountain. See that somebody is at the other end.", "b59in-1a"],
  ] },
  v59Block: { who: 'evensong', lines: [
    ["They have pushed two tank wagons on to the rails, at the lower mouth. Then they ran.", "v59block-1a"],
  ] },
  b59Bore: { who: 'boxnine', lines: [
    ["Three kilometres in the dark. They sing in there, I am told. It helps.", "b59bore-1a"],
  ] },
  b59Push: { who: 'boxnine', lines: [
    ["The box at the Bore rings. They are sending an engine up, with two more wagons.", "b59push-1a"],
  ] },
  w59Clear: { who: 'wing', lines: [
    ["The rails are clear. Here come its lamps.", "w59clear-1a"],
  ] },
  w59Out: { who: 'wing', lines: [
    ["It is out, and it is going like the wind. Get ahead of it.", "w59out-1a"],
  ] },
  t59Red: { who: 'stationmaster', lines: [
    ["Attention. All signals on the lower line are at red. All trains will stop where they are.", "t59red-1a"],
  ] },
  v59What: { who: 'evensong', lines: [
    ["Something has gone past High Halt. The snow comes off the walls. Do you see its lamps?", "v59what-1a"],
  ] },
  t59Behind: { who: 'stationmaster', lines: [
    ["The Stairkeeper is running. It stops at no signal. I regret the inconvenience.", "t59behind-1a"],
  ] },
  v59Jets: { who: 'evensong', lines: [
    ["Fighters, up the valley. They have been told it is full of soldiers.", "v59jets-1a"],
  ] },
  b59Hit: { who: 'boxnine', lines: [
    ["One coach is dark. They have moved up. There is room, if everybody is polite.", "b59hit-1a"],
  ] },
  w59Hit: { who: 'wing', lines: [
    ["They cannot take much more of that.", "w59hit-1a"],
  ] },
  w59Fire: { who: 'wing', lines: [
    ["They are shooting at the train!", "w59fire-1a"],
  ] },
  w59Close: { who: 'wing', lines: [
    ["It is right behind them. No more stops.", "w59close-1a"],
  ] },
  v59Lights: { who: 'evensong', lines: [
    ["Those lights on the walls are for the gun. What they hold, it hits.", "v59lights-1a"],
  ] },
  b59Shell: { who: 'boxnine', lines: [
    ["That was meant for the locomotive.", "b59shell-1a"],
  ] },
  v59Dark: { who: 'evensong', lines: [
    ["The lights are out. Now it shoots at the sound of a train.", "v59dark-1a"],
  ] },
  b59Eleven: { who: 'boxnine', lines: [
    ["Last coach clear at six fourteen and nine seconds. The mountain at six fourteen and twenty.", "b59eleven-1a"],
  ] },
  w59Hands: { who: 'wing', lines: [
    ["They are waving. All of them. There is a boy with a railway hat.", "w59hands-1a"],
  ] },
  b59Book: { who: 'boxnine', lines: [
    ["I write it in the book. Last train down, six hundred passengers. On time.", "b59book-1a"],
  ] },
  b59Win: { who: 'boxnine', lines: [
    ["Thank you, Ember One. A train is for people. I have always said so.", "b59win-1a"],
  ] },
  a57Brief1: { who: 'awacs', lines: [
    ["The flooded villages have been sleeping at Nine Bells. Tonight they walk out, over Lantern Saddle.", "a57brief1-1a"],
  ] },
  v57Brief2: { who: 'evensong', lines: [
    ["The Charter wants them back. It sends gliders: no engine, no heat, no sound. Nothing for a missile.", "v57brief2-1a"],
  ] },
  b57Brief3: { who: 'boxnine', lines: [
    ["The monks have nine bells. Eight for the winds. The ninth I have never heard.", "b57brief3-1a"],
  ] },
  a57Go: { who: 'awacs', lines: [
    ["There they are, Ember One. Four hundred lanterns. Follow them up to the saddle, and go gently.", "a57go-1a"],
  ] },
  b57First: { who: 'boxnine', lines: [
    ["Nine Bells is on the telephone. That was the north bell. Something is coming from the north.", "b57first-1a"],
  ] },
  v57Shadow: { who: 'evensong', lines: [
    ["Look at the snow, not at the sky. The moon draws them for you.", "v57shadow-1a"],
  ] },
  w57Gun: { who: 'wing', lines: [
    ["I have no tone on that. Nothing at all. It will have to be the gun.", "w57gun-1a"],
  ] },
  b57Two: { who: 'boxnine', lines: [
    ["Two bells at once. The brother who rings them is seventy. He is running.", "b57two-1a"],
  ] },
  v57Snow: { who: 'evensong', lines: [
    ["They come down in deep snow. They will be cold, and alive. Carry on.", "v57snow-1a"],
  ] },
  v57Land: { who: 'evensong', lines: [
    ["One is down beside the path. Forty lanterns have gone out.", "v57land-1a"],
  ] },
  b57Last: { who: 'boxnine', lines: [
    ["One more of those and they turn back. There is nothing to turn back to.", "b57last-1a"],
  ] },
  w57People: { who: 'wing', lines: [
    ["Careful with the gun. Those are people down there.", "w57people-1a"],
  ] },
  b57Stop: { who: 'boxnine', lines: [
    ["They have stopped. The wind has covered the path, and the posts are dark.", "b57stop-1a"],
  ] },
  a57Light: { who: 'awacs', lines: [
    ["Then show them, Ember One. Landing light on, low along the posts.", "a57light-1a"],
  ] },
  b57Lit: { who: 'boxnine', lines: [
    ["They can see it. They are walking.", "b57lit-1a"],
  ] },
  v57Tugs: { who: 'evensong', lines: [
    ["Here come the rest, still on their ropes. The ones in front have engines, Ember One.", "v57tugs-1a"],
  ] },
  w57Rope: { who: 'wing', lines: [
    ["That is the tug gone, and everything it was pulling.", "w57rope-1a"],
  ] },
  b57Ninth: { who: 'boxnine', lines: [
    ["That is the ninth. They ring it when the sky is empty. I have waited eleven winters.", "b57ninth-1a"],
  ] },
  b57Win: { who: 'boxnine', lines: [
    ["The hut under the Harp has counted them. Four hundred and one. It is a girl.", "b57win-1a"],
  ] },
  a60Brief1: { who: 'awacs', lines: [
    ["It left the Charter at six. Thirteen carriages, all four rails, and a gun that moves mountains.", "a60brief1-1a"],
  ] },
  b60Brief2: { who: 'boxnine', lines: [
    ["Thirteen past seven on the Harp. The Stationmaster is never late. I have hoped for thirty years.", "b60brief2-1a"],
  ] },
  v60Brief3: { who: 'evensong', lines: [
    ["From the Harp it can reach the dams, the towns, and everybody you have brought down.", "v60brief3-1a"],
  ] },
  a60Go: { who: 'awacs', lines: [
    ["Nothing on the line, Ember One. No train, no bird. I do not care for it.", "a60go-1a"],
  ] },
  b60Rails: { who: 'boxnine', lines: [
    ["The rails are singing. I have heard them sing for trains. Never like this.", "b60rails-1a"],
  ] },
  i60Snow: { who: 'whistler', lines: [
    ["Is it me, or is the snow coming off that mountain by itself?", "i60snow-1a"],
  ] },
  b60Red: { who: 'boxnine', lines: [
    ["Every lamp on the line has gone red. I did not do that.", "b60red-1a"],
  ] },
  w60Street: { who: 'wing', lines: [
    ["That is not a train. That is a street.", "w60street-1a"],
  ] },
  i60With: { who: 'whistler', lines: [
    ["Whistler and Ember Two, coming up the valley. Mind if we shoot at your train?", "i60with-1a"],
  ] },
  b60Bore: { who: 'boxnine', lines: [
    ["It is in the Bore now. Follow it, or wait for it at the bottom.", "b60bore-1a"],
  ] },
  b60Out: { who: 'boxnine', lines: [
    ["Now. The lower mouth. Now.", "b60out-1a"],
  ] },
  v60Harp: { who: 'evensong', lines: [
    ["It has stopped on the Harp. It need not go any further. It can see everything from there.", "v60harp-1a"],
  ] },
  v60Shell: { who: 'evensong', lines: [
    ["That one was for Stairfoot. It fell short. The next one will not.", "v60shell-1a"],
  ] },
  a60Near: { who: 'awacs', lines: [
    ["One more shell and the towns are gone, Ember One.", "a60near-1a"],
  ] },
  v60Leave: { who: 'evensong', lines: [
    ["Her people are getting off the last carriage. She told them to. She is staying.", "v60leave-1a"],
  ] },
  b60Clocks: { who: 'boxnine', lines: [
    ["Her clocks have stopped. All of them. That has never happened.", "b60clocks-1a"],
  ] },
  b60Board: { who: 'boxnine', lines: [
    ["Box Nine to all stations. The six fifteen runs from Underledge today. It will be late. Nobody minds.", "b60board-1a"],
  ] },
  a60Win: { who: 'awacs', lines: [
    ["Four towns are arguing over who builds the new bridge. I call that peace, Ember One.", "a60win-1a"],
  ] },
  b60End1: { who: 'boxnine', lines: [
    ["She walked down to Underledge by herself, along the line. She asked them what time it was.", "b60end1-1a"],
  ] },
  v60End2: { who: 'evensong', lines: [
    ["There is a timetable in her cabin. The last page of it is for ships. They go to Smokeholm.", "v60end2-1a"],
  ] },
  a60End3: { who: 'awacs', lines: [
    ["So that is where the shells were going. Get some sleep, Ember One. It is warmer there.", "a60end3-1a"],
  ] },
  skHow: { who: 'awacs', lines: [
    ["Batteries on the roofs, front and rear. Take those first, Ember One.", "skhow-1a"],
  ] },
  skUnder: { who: 'awacs', lines: [
    ["Its guns cannot look down. Stay below the rails when you cross it.", "skunder-1a"],
  ] },
  skShell: { who: 'awacs', lines: [
    ["The gun is going up. It wants the mountain over your head. Get out from under!", "skshell-1a"],
  ] },
  skSide: { who: 'awacs', lines: [
    ["Broadside, all along it! Climb, or drop below the rails!", "skside-1a"],
  ] },
  skPlough: { who: 'awacs', lines: [
    ["You are right in front of the plough. Get off the line!", "skplough-1a"],
  ] },
  skSky: { who: 'awacs', lines: [
    ["It is firing straight up. Get down into the valley, now!", "sksky-1a"],
  ] },
  skVents: { who: 'awacs', lines: [
    ["Its engines have to let off steam. When those wings open, hit them!", "skvents-1a"],
  ] },
  skRun: { who: 'awacs', lines: [
    ["All four engines are out. Nothing is holding it. It is running for the Harp!", "skrun-1a"],
  ] },
  skOpen: { who: 'awacs', lines: [
    ["The breech is opening. Ember One, is that a clock?", "skopen-1a"],
  ] },
  skClock: { who: 'evensong', lines: [
    ["Every clock on that train takes its time from this one. So does every fuse.", "skclock-1a"],
  ] },
  skFall: { who: 'awacs', lines: [
    ["The Harp is going! Get clear of it, get clear!", "skfall-1a"],
  ] },
  skWing: { who: 'wing', lines: [
    ["It just keeps coming out of that tunnel.", "skwing-1a"],
  ] },
  skWing2: { who: 'wing', lines: [
    ["Look at the gun. It is still standing.", "skwing2-1a"],
  ] },
  skCapt0: { who: 'stationmaster', lines: [
    ["The Stairkeeper, for all stations to the coast, is now arriving. Stand clear of the line.", "skcapt0-1a"],
  ] },
  skCapt1: { who: 'stationmaster', lines: [
    ["The front batteries are withdrawn from service. The train runs to time.", "skcapt1-1a"],
  ] },
  skTwo: { who: 'stationmaster', lines: [
    ["Two engines are cancelled. We apologise to nobody.", "sktwo-1a"],
  ] },
  skHarp: { who: 'stationmaster', lines: [
    ["This train terminates here. The gun does not.", "skharp-1a"],
  ] },
  skHands: { who: 'stationmaster', lines: [
    ["Take your hands off my clock!", "skhands-1a"],
  ] },
  skCapt3: { who: 'stationmaster', lines: [
    ["What time is it? Somebody tell me what time it is.", "skcapt3-1a"],
  ] },
  skHit1: { who: 'stationmaster', lines: [
    ["Falling rock on the line. It was announced.", "skhit1-1a"],
  ] },
  skMiss1: { who: 'stationmaster', lines: [
    ["You are early. Nobody is early on my line.", "skmiss1-1a"],
  ] },
  skHit2: { who: 'stationmaster', lines: [
    ["Passengers are asked not to stand beside the train.", "skhit2-1a"],
  ] },
  skMiss2: { who: 'stationmaster', lines: [
    ["Second battery, you are eleven seconds late.", "skmiss2-1a"],
  ] },
  skHit3: { who: 'stationmaster', lines: [
    ["The line is kept clear. It always is.", "skhit3-1a"],
  ] },
  skMiss3: { who: 'stationmaster', lines: [
    ["Off the rails again. As you like.", "skmiss3-1a"],
  ] },
  skTown: { who: 'stationmaster', lines: [
    ["The next shell is for Stairfoot, calling at Underledge.", "sktown-1a"],
  ] },
  w58Hangs: { who: 'wing', lines: [
    ["It hangs by one. Now wait. Not yet. Let it get to the yard.", "w58hangs-1a"],
  ] },
  wonTs19: { who: 'awacs', lines: [
    ["The Turnstone is yours, Ember One. Whatever they throw at you, throw it back.", "wonts19-1a"],
  ] },
  wonCl29: { who: 'awacs', lines: [
    ["The Celandine is yours. Take your time, Ember One. Nobody else will have any.", "woncl29-1a"],
  ] },
  wonTd28: { who: 'awacs', lines: [
    ["The Thistledown is yours. That makes three of you. Try to agree.", "wontd28-1a"],
  ] },
  wonHl12: { who: 'awacs', lines: [
    ["The Hemlock is yours. They will not see it. Neither did I, and I was told where to look.", "wonhl12-1a"],
  ] },
  wonOr66: { who: 'awacs', lines: [
    ["The Outrigger is yours, Ember One. Please be sure before you let go.", "wonor66-1a"],
  ] },
  wonLv94: { who: 'awacs', lines: [
    ["The Levanter is yours. Give the windows some warning.", "wonlv94-1a"],
  ] },
  wonWr35: { who: 'awacs', lines: [
    ["The Windrow is yours. One pass along the road, Ember One, and look back.", "wonwr35-1a"],
  ] },
  wonFt83: { who: 'awacs', lines: [
    ["The Fetch is yours. I have two of you on my screen. I trust one of them.", "wonft83-1a"],
  ] },
  wonBr83: { who: 'awacs', lines: [
    ["The Bradawl is yours. Line them up, Ember One. It only needs one hole.", "wonbr83-1a"],
  ] },
  wonEb70: { who: 'awacs', lines: [
    ["The Eyebright is yours. If it is out there, you will be the first to know.", "woneb70-1a"],
  ] },
  wonSk62: { who: 'awacs', lines: [
    ["The Spindrift is yours. You may get it wet, Ember One. That is the idea.", "wonsk62-1a"],
  ] },
  wonTh92: { who: 'awacs', lines: [
    ["The Thornback is yours. Stay close to whoever needs it.", "wonth92-1a"],
  ] },
  wonMw46: { who: 'awacs', lines: [
    ["The Moonwort is yours. Go up first, Ember One. The rest is falling.", "wonmw46-1a"],
  ] },
  wonAg83: { who: 'awacs', lines: [
    ["The Auger is yours. If they are under a mountain, that is the mountain’s bad luck.", "wonag83-1a"],
  ] },
  wonPr87: { who: 'awacs', lines: [
    ["The Parhelion is yours. From up there, Ember One, they are all below you.", "wonpr87-1a"],
  ] },
  wonLf66: { who: 'awacs', lines: [
    ["The Windlass is yours. Do not stand still for long, Ember One.", "wonlf66-1a"],
  ] },
  wonJk17: { who: 'awacs', lines: [
    ["The Jackknife is yours. Mind your fingers.", "wonjk17-1a"],
  ] },
  wonEl64: { who: 'awacs', lines: [
    ["The Corposant is yours. Keep it away from my aerials.", "wonel64-1a"],
  ] },
  wonBk61: { who: 'awacs', lines: [
    ["The Bodkin is yours. Small streets, Ember One. It fits.", "wonbk61-1a"],
  ] },
  wonCg66: { who: 'awacs', lines: [
    ["The Changeling is yours. I would not trust it either.", "woncg66-1a"],
  ] },
  wonSq64: { who: 'awacs', lines: [
    ["The Squall is yours. Twelve doors, Ember One. Count them shut.", "wonsq64-1a"],
  ] },
  wonHr61: { who: 'awacs', lines: [
    ["The Haar is yours. Wave, so that I know where you are.", "wonhr61-1a"],
  ] },
  wonMs87: { who: 'awacs', lines: [
    ["The Marlinspike is yours. You will want to be a long way off.", "wonms87-1a"],
  ] },
  wonQt90: { who: 'awacs', lines: [
    ["The Quoit is yours. Do not look into it, Ember One. I did.", "wonqt90-1a"],
  ] },
};

// music, in audio/music/: each track and the level that evens out its loudness. title and fight are the title
// screen and the flying; hangar is the hangar and the briefing; debrief follows a mission; sting holds the two
// short pieces played once when a mission is won or lost.
export const MUSIC = {"peaks": [["peaks-abovetheweather", 0.65]], "stairkeeper": [["stairkeeper-ontime", 0.61]], "lanterns": [["lanterns-ninebells", 0.78]], "ferryman": [["ferryman-drownedbell", 0.55]], "delta": [["delta-undergreen", 0.79]], "title": [["title-sundown", 0.61]], "fight": [["fight-afterburner", 0.55], ["fight-bandits", 0.65], ["fight-crosswind", 0.6], ["fight-ironwing", 0.56], ["fight-redline", 0.56], ["fight-vanguard", 0.52]], "boss": [["boss-leviathan", 0.53]], "brief": [["brief-coldlight", 1.1]], "dawn": [["dawn-longswell", 0.63]], "debrief": [["debrief-afterglow", 1.12]], "desert": [["desert-cinnabar", 0.6]], "duel": [["duel-crossfire", 0.55]], "hangar": [["hangar-standby", 0.68]], "home": [["home-firstlight", 0.9], ["home-landfall", 0.63]], "last": [["last-evensong", 0.58]], "longnight": [["longnight-vesperbell", 0.64]], "low": [["low-undertow", 1.07]], "menu": [["menu-harrow", 0.65]], "mist": [["mist-smalllight", 0.69]], "north": [["north-longsound", 0.55]], "patience": [["patience-saltgrinder", 0.55]], "storm": [["storm-thunderhead", 0.58]], "sting": {"act": ["sting-act", 1.22], "lose": ["sting-lose", 0.92], "takeoff": ["sting-takeoff", 0.79], "win": ["sting-win", 0.98]}};
