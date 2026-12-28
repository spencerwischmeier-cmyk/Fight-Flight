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
  iceFall: { gain: 0.8, files: ["icefall-1"] },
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
};

// music, in audio/music/: each track and the level that evens out its loudness. title and fight are the title
// screen and the flying; hangar is the hangar and the briefing; debrief follows a mission; sting holds the two
// short pieces played once when a mission is won or lost.
export const MUSIC = {"title": [["title-sundown", 0.61]], "fight": [["fight-afterburner", 0.55], ["fight-bandits", 0.65], ["fight-crosswind", 0.6], ["fight-ironwing", 0.56], ["fight-redline", 0.56], ["fight-vanguard", 0.52]], "boss": [["boss-leviathan", 0.53]], "brief": [["brief-coldlight", 1.1]], "dawn": [["dawn-longswell", 0.63]], "debrief": [["debrief-afterglow", 1.12]], "desert": [["desert-cinnabar", 0.6]], "duel": [["duel-crossfire", 0.55]], "hangar": [["hangar-standby", 0.68]], "home": [["home-firstlight", 0.9], ["home-landfall", 0.63]], "last": [["last-evensong", 0.58]], "longnight": [["longnight-vesperbell", 0.64]], "low": [["low-undertow", 1.07]], "menu": [["menu-harrow", 0.65]], "mist": [["mist-smalllight", 0.69]], "north": [["north-longsound", 0.55]], "patience": [["patience-saltgrinder", 0.55]], "storm": [["storm-thunderhead", 0.58]], "sting": {"lose": ["sting-lose", 0.92], "takeoff": ["sting-takeoff", 0.79], "win": ["sting-win", 0.98]}};
