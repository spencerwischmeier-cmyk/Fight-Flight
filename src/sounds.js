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
  lavaLoop: { gain: 0.7, files: ["lavaloop-1"], loop: true },
  lakeLoop: { gain: 0.75, files: ["lakeloop-1"], loop: true },
  steamLoop: { gain: 0.7, files: ["steamloop-1"], loop: true },
  ashLoop: { gain: 0.55, files: ["ashloop-1"], loop: true },
  mountainLoop: { gain: 0.7, files: ["mountainloop-1"], loop: true },
  curtainLoop: { gain: 0.85, files: ["curtainloop-1"], loop: true },
  foundryLoop: { gain: 0.6, files: ["foundryloop-1"], loop: true },
  quayLoop: { gain: 0.5, files: ["quayloop-1"], loop: true },
  holmLoop: { gain: 0.55, files: ["holmloop-1"], loop: true },
  bellowsLoop: { gain: 0.9, files: ["bellowsloop-1"], loop: true },
  tongueLoop: { gain: 0.95, files: ["tongueloop-1"], loop: true },
  lumpLoop: { gain: 0.8, files: ["lumploop-1"], loop: true },
  eruption: { gain: 1.0, files: ["eruption-3"] },
  eruptionFar: { gain: 0.85, files: ["eruptionfar-1"] },
  rumbleUp: { gain: 0.85, files: ["rumbleup-2"] },
  bombFall: { gain: 0.7, files: ["bombfall-2"] },
  bombHit: { gain: 0.9, files: ["bombhit-1"] },
  bankBreaks: { gain: 0.9, files: ["bankbreaks-1"] },
  ironGate: { gain: 0.9, files: ["irongate-1"] },
  seaJet: { gain: 0.95, files: ["seajet-2"] },
  islandRise: { gain: 1.0, files: ["islandrise-1"] },
  seamOpens: { gain: 0.95, files: ["seamopens-3"] },
  staticBuilds: { gain: 0.7, files: ["staticbuilds-1"] },
  dryBolt: { gain: 0.95, files: ["drybolt-1"] },
  engineCough: { gain: 0.8, files: ["enginecough-1"] },
  heatWarn: { gain: 0.6, files: ["heatwarn-1"] },
  heatTick: { gain: 0.5, files: ["heattick-1"] },
  probeDrop: { gain: 0.7, files: ["probedrop-1"] },
  drumScratch: { gain: 0.5, files: ["drumscratch-1"] },
  freighterHorn: { gain: 0.8, files: ["freighterhorn-1"] },
  birdsLeave: { gain: 0.6, files: ["birdsleave-1"] },
  bellowsIn: { gain: 0.95, files: ["bellowsin-1"] },
  bellowsShot: { gain: 1.0, files: ["bellowsshot-1"] },
  bellowsRise: { gain: 1.0, files: ["bellowsrise-1"] },
  bellowsVoice: { gain: 1.0, files: ["bellowsvoice-1"] },
  scaffoldsFall: { gain: 0.95, files: ["scaffoldsfall-3"] },
  lungBursts: { gain: 1.0, files: ["lungbursts-1"] },
  bellowsSwallow: { gain: 1.0, files: ["bellowsswallow-1"] },
  whiteColumn: { gain: 1.0, files: ["whitecolumn-3"] },
  lumpBreaks: { gain: 0.9, files: ["lumpbreaks-1"] },
  lumpSplash: { gain: 0.9, files: ["lumpsplash-3"] },
  shipGroan: { gain: 0.95, files: ["shipgroan-1"] },
  chainSnap: { gain: 0.95, files: ["chainsnap-1"] },
  ringRoll: { gain: 0.95, files: ["ringroll-1"] },
  ringSplash: { gain: 0.95, files: ["ringsplash-1"] },
  flareUp: { gain: 0.6, files: ["flareup-1"] },
  thunderClose: { gain: 1.0, files: ["thunderclose-1"] },
  steamPuff: { gain: 0.8, files: ["steampuff-1"] },
  jawsOpen: { gain: 0.95, files: ["jawsopen-1"] },
  gullsUp: { gain: 0.7, files: ["gullsup-1"] },
  cityDayLoop: { gain: 0.55, files: ["citydayloop-1"], loop: true },
  cityNightLoop: { gain: 0.5, files: ["citynightloop-1"], loop: true },
  downpourLoop: { gain: 0.6, files: ["downpourloop-1"], loop: true },
  crowdLoop: { gain: 0.6, files: ["crowdloop-1"], loop: true },
  highWindLoop: { gain: 0.5, files: ["highwindloop-1"], loop: true },
  fogHarborLoop: { gain: 0.55, files: ["fogharborloop-1"], loop: true },
  needleLoop: { gain: 0.75, files: ["needleloop-1"], loop: true },
  crownLoop: { gain: 0.85, files: ["crownloop-1"], loop: true },
  cordLoop: { gain: 0.6, files: ["cordloop-1"], loop: true },
  crawlerLoop: { gain: 0.7, files: ["crawlerloop-1"], loop: true },
  dustWallLoop: { gain: 0.9, files: ["dustwallloop-1"], loop: true },
  powerLoop: { gain: 0.55, files: ["powerloop-1"], loop: true },
  cityHorns: { gain: 0.8, files: ["cityhorns-2"] },
  finale: { gain: 0.95, files: ["finale-2"] },
  towerFalls: { gain: 1.0, files: ["towerfalls-2"] },
  crownDescends: { gain: 1.0, files: ["crowndescends-1"] },
  crownDrowns: { gain: 1.0, files: ["crowndrowns-2"] },
  lightSnow: { gain: 0.75, files: ["lightsnow-2"] },
  drawbridge: { gain: 0.8, files: ["drawbridge-2"] },
  cityCheers: { gain: 0.8, files: ["citycheers-1"] },
  lightsOut: { gain: 0.9, files: ["lightsout-2"] },
  lightsOn: { gain: 0.85, files: ["lightson-3"] },
  hushWave: { gain: 1.0, files: ["hushwave-2"] },
  beamOn: { gain: 0.95, files: ["beamon-1"] },
  spireFalls: { gain: 1.0, files: ["spirefalls-1"] },
  needleOff: { gain: 0.95, files: ["needleoff-2"] },
  towerGroan: { gain: 0.95, files: ["towergroan-1"] },
  fireworkBig: { gain: 0.8, files: ["fireworkbig-2"] },
  crowdCheer: { gain: 0.65, files: ["crowdcheer-1"] },
  mastSnaps: { gain: 0.9, files: ["mastsnaps-1"] },
  carrierHorn: { gain: 0.9, files: ["carrierhorn-1"] },
  riverWave: { gain: 0.9, files: ["riverwave-2"] },
  wallScrape: { gain: 0.8, files: ["wallscrape-1"] },
  glassBursts: { gain: 0.75, files: ["glassbursts-1"] },
  crawlerFalls: { gain: 0.85, files: ["crawlerfalls-1"] },
  plugIn: { gain: 0.9, files: ["plugin-2"] },
  rocketUp: { gain: 0.45, files: ["rocketup-1"] },
  raceGate: { gain: 0.6, files: ["racegate-1"] },
  raceStart: { gain: 0.6, files: ["racestart-1"] },
  underBridge: { gain: 0.8, files: ["underbridge-1"] },
  columnBlown: { gain: 0.95, files: ["columnblown-1"] },
  jarBreaks: { gain: 0.9, files: ["jarbreaks-2"] },
  flashlights: { gain: 0.5, files: ["flashlights-2"] },
  cableSnaps: { gain: 0.85, files: ["cablesnaps-2"] },
  towCableLoop: { gain: 0.55, files: ["towcableloop-1"], loop: true },
  hushLoop: { gain: 0.4, files: ["hushloop-1"], loop: true },
  potsAndPans: { gain: 0.7, files: ["potsandpans-1"] },
  bell1: { gain: 0.8, files: ["bell1-1"] },
  bell2: { gain: 0.8, files: ["bell2-1"] },
  bell3: { gain: 0.8, files: ["bell3-1"] },
  bell4: { gain: 0.8, files: ["bell4-1"] },
  bell5: { gain: 0.8, files: ["bell5-1"] },
  bell6: { gain: 0.8, files: ["bell6-1"] },
  bell7: { gain: 0.95, files: ["bell7-1"] },
  flakFarLoop: { gain: 0.6, files: ["flakfarloop-1"], loop: true },
  tornadoLoop: { gain: 0.95, files: ["tornadoloop-1"], loop: true },
  lineLoop: { gain: 0.65, files: ["lineloop-1"], loop: true },
  autumnLoop: { gain: 0.45, files: ["autumnloop-1"], loop: true },
  payrollLoop: { gain: 0.8, files: ["payrollloop-1"], loop: true },
  countTick: { gain: 0.55, files: ["counttick-1"], loop: true },
  countFast: { gain: 0.75, files: ["countfast-1"], loop: true },
  countHall: { gain: 0.65, files: ["counthall-1"], loop: true },
  oldCityLoop: { gain: 0.45, files: ["oldcityloop-1"], loop: true },
  paperLoop: { gain: 0.55, files: ["paperloop-1"], loop: true },
  bigFightLoop: { gain: 0.6, files: ["bigfightloop-1"], loop: true },
  overtimeLoop: { gain: 0.5, files: ["overtimeloop-1"], loop: true },
  countStands: { gain: 1.0, files: ["countstands-1"] },
  countZero: { gain: 0.9, files: ["countzero-1"] },
  bellsAll: { gain: 0.85, files: ["bellsall-1"] },
  ironHorse: { gain: 0.95, files: ["ironhorse-1"] },
  gateBursts: { gain: 1.0, files: ["gatebursts-1"] },
  barrelsTurn: { gain: 0.8, files: ["barrelsturn-1"] },
  tornadoTouches: { gain: 1.0, files: ["tornadotouches-1"] },
  shiftWhistle: { gain: 0.8, files: ["shiftwhistle-1"] },
  pubRadio: { gain: 0.6, files: ["pubradio-1"] },
  countKneels: { gain: 0.95, files: ["countkneels-1"] },
  countLeaf: { gain: 0.7, files: ["countleaf-1"] },
  fenceDown: { gain: 0.85, files: ["fencedown-1"] },
  countBell: { gain: 0.95, files: ["countbell-1"] },
  countStep: { gain: 1.0, files: ["countstep-1"] },
  countDrawer: { gain: 1.0, files: ["countdrawer-1"] },
  countWheels: { gain: 0.8, files: ["countwheels-1"] },
  countTape: { gain: 0.7, files: ["counttape-1"] },
  countSalvo: { gain: 1.0, files: ["countsalvo-1"] },
  soundBarrier: { gain: 1.0, files: ["soundbarrier-1"] },
  coinBurst: { gain: 0.85, files: ["coinburst-1"] },
  villageCheer: { gain: 0.6, files: ["villagecheer-1"] },
  hammerDown: { gain: 0.95, files: ["hammerdown-1"] },
  clockBreaks: { gain: 0.85, files: ["clockbreaks-1"] },
  paperBurst: { gain: 0.7, files: ["paperburst-1"] },
  tornadoThrows: { gain: 0.95, files: ["tornadothrows-1"] },
  barnFlies: { gain: 0.85, files: ["barnflies-1"] },
  flakBattery: { gain: 0.8, files: ["flakbattery-1"] },
  flakNear: { gain: 0.85, files: ["flaknear-1"] },
  flakOff: { gain: 0.5, files: ["flakoff-1"] },
  countBeads: { gain: 0.9, files: ["countbeads-1"] },
  couplingShot: { gain: 0.85, files: ["couplingshot-1"] },
  gateLock: { gain: 0.8, files: ["gatelock-1"] },
  cowPasses: { gain: 0.75, files: ["cowpasses-1"] },
  geeseBy: { gain: 0.5, files: ["geeseby-1"] },
  penSigns: { gain: 0.6, files: ["pensigns-1"] },
  sealDown: { gain: 0.7, files: ["sealdown-1"] },
  radioOff: { gain: 0.5, files: ["radiooff-1"] },
  countDoor: { gain: 0.6, files: ["countdoor-1"] },
  bellSour: { gain: 0.6, files: ["bellsour-1"] },
  pigeonsUp: { gain: 0.5, files: ["pigeonsup-1"] },
  countDing: { gain: 0.6, files: ["countding-1"] },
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
    ["Ember One, this is Sundial. Bandits inbound. You're clear to engage.", "start-1n"],
    ["Sundial to Ember One. Weapons free. Good hunting.", "start-2a", "start-2b"],
  ] },
  wave: { who: 'awacs', lines: [
    ["New contacts on scope. Bandits inbound, twelve o'clock.", "wave-1a", "wave-1b"],
    ["Heads up, Ember. Another wave, dead ahead.", "wave-2a", "wave-2b"],
    ["More bandits on radar, closing fast.", "wave-3a", "wave-3b"],
    ["New group inbound, Ember. Get your nose on them.", "wave-4a"],
    ["They're not done yet. More of them, coming in fast.", "wave-5n"],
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
    ["Yep. That's a kill.", "kill-5n"],
    ["That one's going down!", "kill-6n"],
    ["Clean hit. He's out of it.", "kill-7n"],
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
    ["It's on you! Turn across it!", "warn-5n"],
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
    ["Ember One is down! Ember, talk to me!", "down-1n"],
    ["We just lost Ember One.", "down-2a", "down-2b"],
  ] },
  back: { who: 'awacs', lines: [
    ["Ember One, good to have you back.", "back-1a", "back-1b"],
    ["You're back in the fight. Make it count.", "back-2a", "back-2b"],
  ] },
  six: { who: 'awacs', lines: [
    ["Bandit on your six!", "six-1a", "six-1b"],
    ["Check six! He's right behind you.", "six-2a", "six-2b"],
    ["He's lining you up. Don't fly straight.", "six-3n"],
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
    ["There he is. Everybody, get him!", "eengage-1n"],
    ["Target sighted. Take him down.", "eengage-2a", "eengage-2b"],
    ["That's Ember One. It's got to be.", "eengage-3n"],
  ] },
  eLock: { who: 'enemy', lines: [
    ["He's locked onto me!", "elock-1a", "elock-1b"],
    ["I can't shake him!", "elock-2a", "elock-2b"],
    ["He's right behind me! Somebody help!", "elock-3n"],
    ["Break left! Break left!", "elock-4a"],
  ] },
  eHit: { who: 'enemy', lines: [
    ["I'm hit! I'm hit!", "ehit-1a", "ehit-1b"],
    ["Taking damage!", "ehit-2a", "ehit-2b"],
    ["We lost another one! Who is this guy?", "ehit-3n"],
  ] },
  eDown: { who: 'enemy', lines: [
    ["I'm going down! Ejecting!", "edown-1a", "edown-1b"],
    ["Mayday! Mayday!", "edown-2a", "edown-2b"],
    ["Engine's gone! I'm losing it!", "edown-3n"],
  ] },
  eFox: { who: 'enemy', lines: [
    ["Fox two!", "efox-1a", "efox-1b"],
    ["Missile away!", "efox-2a", "efox-2b"],
    ["Missile's gone. Run if you can.", "efox-3n"],
  ] },
  eKill: { who: 'enemy', lines: [
    ["Got him! Scratch one.", "ekill-1a", "ekill-1b"],
  ] },
  eTaunt: { who: 'enemy', lines: [
    ["He's just one plane. Stay on him!", "etaunt-1n"],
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
    ["That's it, mission's done. Great flying, Ember One.", "mwin-1n"],
    ["That's the mission. Nice work. Come on home.", "mwin-2n"],
  ] },
  mLose: { who: 'awacs', lines: [
    ["Mission's blown. Break it off and head back to base.", "mlose-1n"],
    ["We lost this one. Get out of there, Ember One.", "mlose-2n"],
  ] },
  mObjective: { who: 'awacs', lines: [
    ["That's done. Good.", "mobjective-1n"],
    ["That's one objective down. Keep going.", "mobjective-2a"],
    ["Good work. On to the next.", "mobjective-3a"],
  ] },
  mNext: { who: 'awacs', lines: [
    ["New orders coming in. Hang on.", "mnext-1n"],
    ["Stay put. There's more of them on the way.", "mnext-2n"],
  ] },
  mTime: { who: 'awacs', lines: [
    ["Clock's running, Ember One. Pick it up.", "mtime-1n"],
  ] },
  mMinute: { who: 'awacs', lines: [
    ["One minute left. Finish it.", "mminute-1a"],
  ] },
  mLastLife: { who: 'awacs', lines: [
    ["No more spare jets, Ember One. Don't get shot down again.", "mlastlife-1n"],
  ] },
  mHalf: { who: 'awacs', lines: [
    ["Halfway there. Keep it up.", "mhalf-1a"],
  ] },
  mFlawless: { who: 'awacs', lines: [
    ["Perfect, Ember One. Absolutely perfect.", "mflawless-1n"],
  ] },
  mAces: { who: 'awacs', lines: [
    ["Those are aces, Ember One. Don't let them get behind you.", "maces-1a"],
    ["Ace flight coming in. Watch yourself.", "maces-2n"],
  ] },
  mHeavy: { who: 'awacs', lines: [
    ["Heavy bombers on scope. Don't let them through.", "mheavy-1n"],
    ["Bombers coming in. Stop them before they get to the island.", "mheavy-2n"],
  ] },
  mDrones: { who: 'awacs', lines: [
    ["Drone swarm, dead ahead. There's a ton of them.", "mdrones-1n"],
    ["Drones, closing fast.", "mdrones-2n"],
  ] },
  mShips: { who: 'awacs', lines: [
    ["Enemy ships down there. Watch out for their guns.", "mships-1n"],
    ["Ships up ahead. Go in low and fast.", "mships-2n"],
  ] },
  mLeak: { who: 'awacs', lines: [
    ["One got through! Don't let another.", "mleak-1a"],
    ["A bomber is through the line!", "mleak-2a"],
  ] },
  mGround: { who: 'awacs', lines: [
    ["Ground fire ahead. Don't fly straight.", "mground-1n"],
  ] },
  mTargets: { who: 'awacs', lines: [
    ["Targets on the island. Take them out.", "mtargets-1a"],
  ] },
  mProtect: { who: 'awacs', lines: [
    ["Our guys are getting hit. Cover them!", "mprotect-1n"],
    ["They're hitting our people. Get in there!", "mprotect-2a"],
  ] },
  eAce: { who: 'enemy', lines: [
    ["So you're the one they call Ember.", "eace-1a"],
    ["You fly well. It won't save you.", "eace-2a"],
    ["Let's see what you've really got.", "eace-3a"],
  ] },
  eAceDown: { who: 'enemy', lines: [
    ["No way. Not like this!", "eacedown-1n"],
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
    ["That one's going on your record, Ember One.", "medal-1n"],
  ] },
  newPaint: { who: 'awacs', lines: [
    ["New colors, Ember One. Looking sharp.", "newpaint-1a"],
  ] },
  mScouts: { who: 'awacs', lines: [
    ["Two scouts out in front. Get those first.", "mscouts-1n"],
  ] },
  mRaiders: { who: 'awacs', lines: [
    ["Four raiders coming in, in pairs. Don't let them through.", "mraiders-1n"],
  ] },
  mLeader: { who: 'awacs', lines: [
    ["Here comes their leader with an escort. He's tougher than the rest.", "mleader-1n"],
  ] },
  mHold: { who: 'awacs', lines: [
    ["Backup's three minutes out. Hold on till then.", "mhold-1n"],
  ] },
  mRelief: { who: 'awacs', lines: [
    ["Backup's here. Nice job holding on, Ember.", "mrelief-1n"],
  ] },
  mSweep: { who: 'awacs', lines: [
    ["Twelve kills before it gets dark. Clock's running.", "msweep-1n"],
  ] },
  mRearm: { who: 'awacs', lines: [
    ["You're reloaded. Get ready for the next bunch.", "mrearm-1n"],
  ] },
  mLand: { who: 'awacs', lines: [
    ["Ember One, high ground ahead. Watch your altitude.", "mland-1n"],
  ] },
  m1Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. Raiders are crossing Sable Reach while there's still some light.", "m1brief1-1n"],
  ] },
  m1Brief2: { who: 'awacs', lines: [
    ["Two scout drones up front, then four raiders in pairs, then their leader with an escort. Take them in that order.", "m1brief2-1n"],
  ] },
  m1Second: { who: 'awacs', lines: [
    ["Second pair, coming in from your right.", "m1second-1a"],
  ] },
  m2Brief1: { who: 'awacs', lines: [
    ["Sundial to Ember One. Heavy bombers are headed for our base on Harrow, in three waves.", "m2brief1-1n"],
  ] },
  m2Brief2: { who: 'awacs', lines: [
    ["They don't shoot back, but their escorts sure do. Every bomber that makes it to the island hits the base.", "m2brief2-1n"],
  ] },
  m2Start: { who: 'awacs', lines: [
    ["Bombers ahead of you, headed for Harrow. Run them down.", "m2start-1n"],
  ] },
  m2Armour: { who: 'awacs', lines: [
    ["They've got thick armor. Keep hitting till they come apart.", "m2armour-1n"],
  ] },
  m2Second: { who: 'awacs', lines: [
    ["Second wave, three bombers, from a new direction. Get between them and the island.", "m2second-1n"],
  ] },
  m2Third: { who: 'awacs', lines: [
    ["Last wave. There's an ace flying escort. Bombers first, Ember One.", "m2third-1n"],
  ] },
  m2Last: { who: 'awacs', lines: [
    ["One more through and we lose the base. Stop them.", "m2last-1a"],
  ] },
  m3Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. There's a drone swarm forming up over Lantern Atoll.", "m3brief1-1n"],
  ] },
  m3Brief2: { who: 'awacs', lines: [
    ["They're small and weak, but there's a lot of them. Twenty-four kills in seven minutes. Their ace shows up with the last group.", "m3brief2-1n"],
  ] },
  m3Start: { who: 'awacs', lines: [
    ["Twenty-four kills, seven minutes. Don't chase one for long.", "m3start-1n"],
  ] },
  m3More: { who: 'awacs', lines: [
    ["More of them, with fighters mixed in. Keep counting.", "m3more-1a"],
  ] },
  m3Ace: { who: 'awacs', lines: [
    ["Their ace is bringing in the last group. Watch your tail.", "m3ace-1n"],
  ] },
  mConvoy: { who: 'awacs', lines: [
    ["Convoy on the water, Ember One. One escort, two freighters.", "mconvoy-1a"],
  ] },
  mSunk: { who: 'awacs', lines: [
    ["She's going down. Good shooting.", "msunk-1n"],
  ] },
  mFlak: { who: 'awacs', lines: [
    ["That escort's got your range. Keep turning.", "mflak-1n"],
  ] },
  upgrade: { who: 'awacs', lines: [
    ["All bolted on and good to go, Ember One.", "upgrade-1n"],
  ] },
  newWeapon: { who: 'awacs', lines: [
    ["New weapons on board, Ember One.", "newweapon-1n"],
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
    ["Ember One, Sundial. Two supply convoys are running for Kiln Head. Each one's got two cargo ships and a warship watching over them.", "m4brief1-1n"],
  ] },
  m4Brief2: { who: 'awacs', lines: [
    ["Sink the cargo ships before they get to the island. The warships throw flak and missiles, so never fly straight at one.", "m4brief2-1n"],
  ] },
  m4Brief3: { who: 'awacs', lines: [
    ["For ships, you want Cinder rockets. One full burst from close in sinks a cargo ship.", "m4brief3-1n"],
  ] },
  m4Rockets: { who: 'awacs', lines: [
    ["Rockets sink ships fastest. Missiles work too, but it takes four for a cargo ship.", "m4rockets-1n"],
  ] },
  m4Second: { who: 'awacs', lines: [
    ["Second convoy, farther around the island, with fighters on top.", "m4second-1n"],
  ] },
  m4Leak: { who: 'awacs', lines: [
    ["A cargo ship made it to the island.", "m4leak-1n"],
  ] },
  m4Last: { who: 'awacs', lines: [
    ["One more ship gets through and we've lost this one. Sink them.", "m4last-1n"],
  ] },
  m4Win: { who: 'awacs', lines: [
    ["That's the last of the cargo ships. Good shooting, Ember One.", "m4win-1n"],
  ] },
  m5Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. They're coming for the base on Harrow tonight, from every side.", "m5brief1-1n"],
  ] },
  m5Brief2: { who: 'awacs', lines: [
    ["Backup needs three minutes to get to you. Keep the sky clear over the base till then. Their ace'll show up late.", "m5brief2-1n"],
  ] },
  m5Waves: { who: 'awacs', lines: [
    ["Drones, coming in low from the sea. Stay over the base.", "m5waves-1a"],
  ] },
  m5Dark: { who: 'awacs', lines: [
    ["It's dark out there. Trust your screen, not your eyes.", "m5dark-1n"],
  ] },
  mSites: { who: 'awacs', lines: [
    ["Guns and missile sites on the islands, Ember One. Stay low on the way in.", "msites-1a"],
  ] },
  mSiteDown: { who: 'awacs', lines: [
    ["Target destroyed. Nice work.", "msitedown-1a"],
  ] },
  m6Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. They've set up a strike post on Stonewake: guns, missile sites and a fuel dump.", "m6brief1-1n"],
  ] },
  m6Brief2: { who: 'awacs', lines: [
    ["Go in at first light. Take out the radar up top first, then wreck everything else.", "m6brief2-1n"],
  ] },
  m6Radar: { who: 'awacs', lines: [
    ["The radar's down. Their missile sites are slower without it.", "m6radar-1n"],
  ] },
  m6Fuel: { who: 'awacs', lines: [
    ["Hit the fuel tanks. They'll take the gun next to them too.", "m6fuel-1n"],
  ] },
  m6Win: { who: 'awacs', lines: [
    ["Everything's burning. Stonewake's out of the fight.", "m6win-1n"],
  ] },
  m7Brief1: { who: 'awacs', lines: [
    ["Ember One, Sundial. Thorn flight's in the air. They're the best the enemy's got, and they're asking for you.", "m7brief1-1n"],
  ] },
  m7Brief2: { who: 'awacs', lines: [
    ["Three aces, one at a time, then their leader with two wingmen. Beat them and this is over.", "m7brief2-1n"],
  ] },
  m7Half: { who: 'awacs', lines: [
    ["Three aces down. You're reloaded. Their leader's next.", "m7half-1n"],
  ] },
  m7Win: { who: 'awacs', lines: [
    ["Thorn flight's done. It's over, Ember One. Come on home.", "m7win-1n"],
  ] },
  e7Leader: { who: 'enemy', lines: [
    ["Ember One. I've been waiting a long time for this.", "e7leader-1n"],
  ] },
  mEnd1: { who: 'awacs', lines: [
    ["Ember One, Sundial. That was the last of them. The sky over the islands is quiet again.", "mend1-1a"],
  ] },
  mEnd2: { who: 'awacs', lines: [
    ["Seven missions, and you flew every single one. It's been an honor. Sundial, out.", "mend2-1n"],
  ] },
  newJet: { who: 'awacs', lines: [
    ["Got a new jet for you, Ember One.", "newjet-1n"],
  ] },
  tryJet: { who: 'awacs', lines: [
    ["Take her up and see what you think, Ember One.", "tryjet-1a"],
  ] },
  campaignMedal: { who: 'awacs', lines: [
    ["Every mission flown and won. That star's yours, Ember One.", "campaignmedal-1n"],
  ] },
  firstFlight: { who: 'awacs', lines: [
    ["New jet, Ember One. Take a minute to get to know her.", "firstflight-1n"],
  ] },
  pGold: { who: 'awacs', lines: [
    ["That's a gold time, Ember One. Nothing wasted.", "pgold-1n"],
  ] },
  pDone: { who: 'awacs', lines: [
    ["Course done, Ember One. Your time's on the board.", "pdone-1n"],
  ] },
  pLate: { who: 'awacs', lines: [
    ["Out of time, Ember One. Come around and try it again.", "plate-1n"],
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
    ["I'm hit. Heading home.", "whit-1n"],
  ] },
  wBack: { who: 'wing', lines: [
    ["Back with you, Ember One.", "wback-1a"],
    ["Two is back on your wing.", "wback-2a"],
  ] },
  wDown: { who: 'awacs', lines: [
    ["We lost one of ours, Ember One.", "wdown-1n"],
  ] },
  m5Sight: { who: 'awacs', lines: [
    ["Backup's in sight, Ember One. Hang on a little longer.", "m5sight-1n"],
  ] },
  m7Alone: { who: 'awacs', lines: [
    ["Your wingmen are out of missiles and heading home. The rest are all yours, Ember One.", "m7alone-1n"],
  ] },
  wAttack: { who: 'wing', lines: [
    ["On your target, Ember One.", "wattack-1a"],
  ] },
  wCover: { who: 'wing', lines: [
    ["Covering you.", "wcover-1a"],
  ] },
  toClear: { who: 'awacs', lines: [
    ["Ember One, runway's yours. Cleared for takeoff.", "toclear-1n"],
  ] },
  m4Pair: { who: 'awacs', lines: [
    ["Ember One, two of our guys are hitting the convoy ahead of you. The warship's on them.", "m4pair-1n"],
  ] },
  m4PairHome: { who: 'awacs', lines: [
    ["They're out of missiles and heading home. The rest of the convoy's yours.", "m4pairhome-1n"],
  ] },
  wBreak: { who: 'wing', lines: [
    ["Missile on me. Breaking.", "wbreak-1a"],
  ] },
  wFlak: { who: 'wing', lines: [
    ["Flak. Breaking off.", "wflak-1a"],
  ] },
  m8Brief2: { who: 'awacs', lines: [
    ["They'll come at them from every side. Watch your radar, pick one, and get to it early.", "m8brief2-1n"],
  ] },
  m8Both: { who: 'awacs', lines: [
    ["Two flights at once, one from each side. Pick one and make it quick.", "m8both-1n"],
  ] },
  m8Lost: { who: 'awacs', lines: [
    ["We lost a transport. Stick close to the others.", "m8lost-1n"],
  ] },
  m8Win: { who: 'awacs', lines: [
    ["The transports made it to Harrow. Everybody on board owes you one, Ember One.", "m8win-1n"],
  ] },
  d8Hello: { who: 'drover', lines: [
    ["Ember One, Drover One. There's three of us, loaded to the doors and not a gun between us. Good to see you.", "d8hello-1n"],
  ] },
  d8Third: { who: 'drover', lines: [
    ["That's a third of the way. Keep them off us, Ember One.", "d8third-1n"],
  ] },
  d8Fire: { who: 'drover', lines: [
    ["They're shooting at us, Ember One. We could really use you over here.", "d8fire-1n"],
  ] },
  d8Hit: { who: 'drover', lines: [
    ["We're hit. Still flying, but I'd sure hate another.", "d8hit-1n"],
  ] },
  d8See: { who: 'drover', lines: [
    ["I can see Harrow from here. Nearly there.", "d8see-1a"],
  ] },
  e8Go: { who: 'enemy', lines: [
    ["There they are. Take the transports first.", "e8go-1a"],
  ] },
  e8Ace: { who: 'enemy', lines: [
    ["Leave the transports to the others. Ember One's mine.", "e8ace-1n"],
  ] },
  m9Brief2: { who: 'awacs', lines: [
    ["Stay under one hundred and fifty meters and out of their beams, and they'll never know you were there.", "m9brief2-1n"],
  ] },
  m9Seen: { who: 'awacs', lines: [
    ["They've seen you. Get low and keep moving.", "m9seen-1n"],
  ] },
  m9Out: { who: 'awacs', lines: [
    ["The fuel's burning. Everything on that island's awake now. Get out, and stay low.", "m9out-1n"],
  ] },
  m9Start: { who: 'awacs', lines: [
    ["You're off their screens. Keep it that way.", "m9start-1n"],
  ] },
  m9Beam: { who: 'awacs', lines: [
    ["You're in a radar beam. Get out of it before they're sure it's you.", "m9beam-1n"],
  ] },
  m9High: { who: 'awacs', lines: [
    ["You're too high, Ember One. Get down.", "m9high-1n"],
  ] },
  m9Gap: { who: 'awacs', lines: [
    ["Two radar platforms up ahead, one on each side. Fly between them.", "m9gap-1n"],
  ] },
  m9Cove: { who: 'awacs', lines: [
    ["Kiln Head's right in front of you. The fuel's in the cove on the south side.", "m9cove-1n"],
  ] },
  e9Where: { who: 'enemy', lines: [
    ["Something just went by, low on the water. Anybody see that?", "e9where-1n"],
  ] },
  e9Fuel: { who: 'enemy', lines: [
    ["The fuel's gone! Where'd he come from?", "e9fuel-1n"],
  ] },
  e9After: { who: 'enemy', lines: [
    ["There he is, down on the water. Get after him!", "e9after-1a"],
  ] },
  m9Ghost: { who: 'awacs', lines: [
    ["You're clear, and not one radar picked you up. Beautiful flying, Ember One.", "m9ghost-1n"],
  ] },
  m9Win: { who: 'awacs', lines: [
    ["You're clear, Ember One. They won't be going anywhere for a while.", "m9win-1n"],
  ] },
  mAgain: { who: 'awacs', lines: [
    ["Good to have you back, Ember One. We'll pick it up from here.", "magain-1n"],
  ] },
  mEnd3: { who: 'awacs', lines: [
    ["You flew every mission, Ember One. It's been an honor. Sundial, out.", "mend3-1n"],
  ] },
  wNice: { who: 'wing', lines: [
    ["Nice shot, Ember One.", "wnice-1a"],
  ] },
  fwArrive: { who: 'awacs', lines: [
    ["Ember One, that's not a plane. That's a ship. Nightwharf, dead ahead.", "fwarrive-1n"],
  ] },
  fwHow: { who: 'awacs', lines: [
    ["It's armored from end to end. Take it apart: guns, launchers, engines.", "fwhow-1n"],
  ] },
  fwUnder: { who: 'awacs', lines: [
    ["The deck guns can't reach under its wings. Use that.", "fwunder-1n"],
  ] },
  fwRadar: { who: 'awacs', lines: [
    ["Its radar's gone. Those gunners are half blind.", "fwradar-1n"],
  ] },
  fwEngine: { who: 'awacs', lines: [
    ["Engine's out. It's slowing down.", "fwengine-1n"],
  ] },
  fwHalf: { who: 'awacs', lines: [
    ["It's burning in five places. Keep at it.", "fwhalf-1n"],
  ] },
  fwOpen: { who: 'awacs', lines: [
    ["The deck's open. That glow's the core. Hit it from above.", "fwopen-1n"],
  ] },
  fwFall: { who: 'awacs', lines: [
    ["Its back is breaking. Get out of there, Ember One.", "fwfall-1n"],
  ] },
  fwDown: { who: 'awacs', lines: [
    ["Nightwharf's down. Never thought I'd say that.", "fwdown-1n"],
  ] },
  fwCapt1: { who: 'enemy', lines: [
    ["One fighter? Burn it out of my sky.", "fwcapt1-1a"],
  ] },
  fwCapt2: { who: 'enemy', lines: [
    ["Engine room, answer me. Engine room!", "fwcapt2-1a"],
  ] },
  fwCapt3: { who: 'enemy', lines: [
    ["Everybody. Brace.", "fwcapt3-1n"],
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
    ["There's a jammer with them, Ember One. It's hiding the others. Get the jammer first.", "mjammer-1n"],
  ] },
  mJamDown: { who: 'awacs', lines: [
    ["Jammer's down. We can see them all again.", "mjamdown-1n"],
  ] },
  mGunship: { who: 'awacs', lines: [
    ["Gunship, down low. Its belly is armor. Hit it from above.", "mgunship-1a"],
  ] },
  m8Brief3: { who: 'awacs', lines: [
    ["Their fighters just keep coming, and they don't have an airfield anywhere near here. And now three unarmed transports have to get across to Harrow.", "m8brief3-1n"],
  ] },
  m9Brief3: { who: 'awacs', lines: [
    ["There's fuel in a cove behind Kiln Head, Ember One, way more than any airfield could burn. Something big drinks there. Burn it.", "m9brief3-1n"],
  ] },
  m10Brief1: { who: 'awacs', lines: [
    ["So now we know where their fighters come from. It's not an airfield, Ember One. It's a ship. It flies, and it's inside that storm.", "m10brief1-1n"],
  ] },
  m10Brief2: { who: 'awacs', lines: [
    ["Find it, take out its guns, take out its engines, and put it in the sea. Ember Two's going with you. After this one, we can all go home.", "m10brief2-1n"],
  ] },
  m10Echo: { who: 'awacs', lines: [
    ["I've got something in that cloud. It comes and goes. Head for the mark, and watch the lightning.", "m10echo-1n"],
  ] },
  m10Flash: { who: 'awacs', lines: [
    ["There, in the lightning! Did you see the size of it?", "m10flash-1a"],
  ] },
  m10Guns: { who: 'awacs', lines: [
    ["Guns and launchers first, Ember One. Then we can get close to it.", "m10guns-1n"],
  ] },
  m10Engines: { who: 'awacs', lines: [
    ["Now the engines. Lose three, and it can't stay up.", "m10engines-1n"],
  ] },
  m10Sink: { who: 'awacs', lines: [
    ["It's going down into the storm. Stay with it, Ember One. Don't let it get away in there.", "m10sink-1n"],
  ] },
  m10Light: { who: 'awacs', lines: [
    ["Would you look at that. The storm's breaking up.", "m10light-1n"],
  ] },
  m10Home: { who: 'awacs', lines: [
    ["Come home, Ember One. Fly toward the light. We left the runway clear for you.", "m10home-1n"],
  ] },
  m10Win: { who: 'awacs', lines: [
    ["Harrow can see you, Ember One. There's a whole lot of people standing on that runway.", "m10win-1n"],
  ] },
  w10Two: { who: 'wing', lines: [
    ["Ember Two, on your wing. I wouldn't miss this for anything.", "w10two-1n"],
  ] },
  w10Dry: { who: 'wing', lines: [
    ["I'm out of missiles. Finish it for both of us, Ember One.", "w10dry-1n"],
  ] },
  w10Home: { who: 'wing', lines: [
    ["Nobody back home's going to believe a word of this.", "w10home-1n"],
  ] },
  e10Down: { who: 'enemy', lines: [
    ["Take us down into the weather. Let him follow, if he's got the guts.", "e10down-1n"],
  ] },
  chFirst1: { who: 'awacs', lines: [
    ["First one's down. That got their attention.", "chfirst1-1n"],
  ] },
  chThree1: { who: 'awacs', lines: [
    ["That's three, Ember One. You're clearing my board faster than I can read it.", "chthree1-1n"],
  ] },
  chStreak1: { who: 'awacs', lines: [
    ["Five down and not a scratch on you. Keep it that way.", "chstreak1-1a"],
  ] },
  chLight1: { who: 'awacs', lines: [
    ["You're running low, Ember One. Make the last few count.", "chlight1-1n"],
  ] },
  chDry1: { who: 'awacs', lines: [
    ["That was your last missile. It's just the gun now, so get in close.", "chdry1-1n"],
  ] },
  chChase1: { who: 'awacs', lines: [
    ["He's a stubborn one. Stay on him. He's got to slip up sometime.", "chchase1-1n"],
  ] },
  chNear2: { who: 'awacs', lines: [
    ["That was close enough to read the writing on it.", "chnear2-1a"],
  ] },
  chLow1: { who: 'awacs', lines: [
    ["Ember One, I can barely see you down there. How low are you?", "chlow1-1a"],
  ] },
  chGorge1: { who: 'awacs', lines: [
    ["You're in the gorge? Nobody told me we were doing that today.", "chgorge1-1n"],
  ] },
  chGorge3: { who: 'awacs', lines: [
    ["It's narrow, and it gets narrower. Mind your wings.", "chgorge3-1n"],
  ] },
  chStorm1: { who: 'awacs', lines: [
    ["The weather's closing in. I've got more lightning than aircraft on this scope.", "chstorm1-1n"],
  ] },
  chHurt1: { who: 'awacs', lines: [
    ["You're trailing smoke, Ember One. Nobody'd blame you for coming home.", "chhurt1-1n"],
  ] },
  chHome1: { who: 'awacs', lines: [
    ["She's in pieces, Ember One. Bring her home anyway.", "chhome1-1n"],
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
    ["Three in a row. Now you're just showing off.", "chthree2-1n"],
  ] },
  chLight2: { who: 'wing', lines: [
    ["You're nearly out of missiles. The gun still works, you know.", "chlight2-1n"],
  ] },
  chChase2: { who: 'wing', lines: [
    ["That one can fly. I almost feel bad for him.", "chchase2-1a"],
  ] },
  chNear1: { who: 'wing', lines: [
    ["I saw that one go past your canopy. Breathe, Ember One.", "chnear1-1a"],
  ] },
  chLow2: { who: 'wing', lines: [
    ["You're leaving a wake, Ember One. That's for boats.", "chlow2-1n"],
  ] },
  chGorge2: { who: 'wing', lines: [
    ["I'll wait up here, where there's room for two.", "chgorge2-1n"],
  ] },
  chStorm2: { who: 'wing', lines: [
    ["I can't see a thing in this. Keep talking to me.", "chstorm2-1n"],
  ] },
  chHurt2: { who: 'wing', lines: [
    ["I can see daylight through that wing. Go easy on her.", "chhurt2-1a"],
  ] },
  chHome2: { who: 'wing', lines: [
    ["She's still flying. I've got no idea how, but she is.", "chhome2-1n"],
  ] },
  chQuiet2: { who: 'wing', lines: [
    ["It's quiet. I always forget how quiet it gets.", "chquiet2-1n"],
  ] },
  chSkim1: { who: 'wing', lines: [
    ["Did you just touch that? You touched that.", "chskim1-1a"],
  ] },
  chShare1: { who: 'wing', lines: [
    ["That one was mine, by the way. Write it down.", "chshare1-1a"],
  ] },
  chFirst3: { who: 'enemy', lines: [
    ["We just lost one! Where'd that come from?", "chfirst3-1n"],
  ] },
  chThree3: { who: 'enemy', lines: [
    ["Three of ours, just like that. Who's flying that thing?", "chthree3-1n"],
  ] },
  chStreak2: { who: 'enemy', lines: [
    ["Nobody can touch him. Nobody!", "chstreak2-1a"],
  ] },
  chChase3: { who: 'enemy', lines: [
    ["I can't shake him! He's still there!", "chchase3-1n"],
  ] },
  chLow3: { who: 'enemy', lines: [
    ["Where'd he go? He was right there, on the water!", "chlow3-1n"],
  ] },
  chBlood1: { who: 'enemy', lines: [
    ["He's smoking! Finish him while he's slow!", "chblood1-1n"],
  ] },
  chAlone1: { who: 'enemy', lines: [
    ["I'm the only one left. I'm getting out of here.", "chalone1-1n"],
  ] },
  chAlone2: { who: 'enemy', lines: [
    ["This isn't worth it. I'm going home.", "chalone2-1n"],
  ] },
  chEscort1: { who: 'drover', lines: [
    ["Drover One. It's gotten real quiet in the back. Keep them off us.", "chescort1-1n"],
  ] },
  chEscort2: { who: 'drover', lines: [
    ["Whoever got that one, dinner's on us.", "chescort2-1n"],
  ] },
  chEscort3: { who: 'drover', lines: [
    ["We're slow, we're fat, and we're not turning around. Pushing on.", "chescort3-1n"],
  ] },
  rvMagpieHit: { who: 'magpie', lines: [
    ["One more for the collection! Go on, get back up. I like a matching pair.", "rvmagpiehit-1n"],
  ] },
  rvMagpieDown: { who: 'magpie', lines: [
    ["Take mine, then. Magpie, getting out.", "rvmagpiedown-1a"],
  ] },
  rvMagpieLast: { who: 'magpie', lines: [
    ["All right. All right! Keep your number.", "rvmagpielast-1a"],
  ] },
  rvMagpieIn: { who: 'magpie', lines: [
    ["Zero seven. I've got a gap next to the canopy, and that number would fit it just right.", "rvmagpiein-1n"],
  ] },
  rvMagpieHalf: { who: 'magpie', lines: [
    ["You scratched the paint! Do you have any idea how long that takes?", "rvmagpiehalf-1n"],
  ] },
  rvTollgateLast: { who: 'tollgate', lines: [
    ["She was going to retire this spring, you know. So was I.", "rvtollgatelast-1a"],
  ] },
  rvTollgateHalf: { who: 'tollgate', lines: [
    ["Hm. That one came through the plate.", "rvtollgatehalf-1a"],
  ] },
  rvTollgateDown: { who: 'tollgate', lines: [
    ["Go on through, then. The gate's open.", "rvtollgatedown-1n"],
  ] },
  rvTollgateHit: { who: 'tollgate', lines: [
    ["Paid in full. Next, please.", "rvtollgatehit-1a"],
  ] },
  rvTollgateIn: { who: 'tollgate', lines: [
    ["This strait's got a toll, kid. Nobody's flown it free in nine years.", "rvtollgatein-1n"],
  ] },
  rvWrenLast: { who: 'wren', lines: [
    ["Careful, careful. I'm losing her.", "rvwrenlast-1n"],
  ] },
  rvWrenDown: { who: 'wren', lines: [
    ["You fly it well. Come back sometime, when nobody's shooting.", "rvwrendown-1n"],
  ] },
  rvWrenHalf: { who: 'wren', lines: [
    ["You followed me through there? Nobody follows me through there.", "rvwrenhalf-1a"],
  ] },
  rvWrenHit: { who: 'wren', lines: [
    ["The rock got you, or I did. Down here it's the same thing.", "rvwrenhit-1n"],
  ] },
  rvWrenIn: { who: 'wren', lines: [
    ["This is my valley, Ember One. Mind the walls. They don't move for visitors.", "rvwrenin-1n"],
  ] },
  rvLamplighterHit: { who: 'lamplighter', lines: [
    ["Lights out. Give me a second, and I'll light you up again.", "rvlamplighterhit-1n"],
  ] },
  rvLamplighterLast: { who: 'lamplighter', lines: [
    ["I can smell the fire from here. Not yet. Not yet.", "rvlamplighterlast-1a"],
  ] },
  rvLamplighterIn: { who: 'lamplighter', lines: [
    ["Look at all those windows, Ember One. Want to give them something to watch?", "rvlamplighterin-1n"],
  ] },
  rvLamplighterHalf: { who: 'lamplighter', lines: [
    ["Half my lamps are gone. Good. I see better in the dark.", "rvlamplighterhalf-1a"],
  ] },
  rvLamplighterDown: { who: 'lamplighter', lines: [
    ["Put the lamp out when you leave, will you?", "rvlamplighterdown-1a"],
  ] },
  rvDaybreakIn: { who: 'daybreak', lines: [
    ["You're looking into the sun, Ember One. That's where I'll be.", "rvdaybreakin-1n"],
  ] },
  rvDaybreakLast: { who: 'daybreak', lines: [
    ["The sun is up, and you're still here. Why are you still here?", "rvdaybreaklast-1n"],
  ] },
  rvDaybreakHalf: { who: 'daybreak', lines: [
    ["Twice, then. You're the first one I've had to say that to.", "rvdaybreakhalf-1n"],
  ] },
  rvDaybreakDown: { who: 'daybreak', lines: [
    ["So this is how it looks from the other side.", "rvdaybreakdown-1a"],
  ] },
  rvDaybreakHit: { who: 'daybreak', lines: [
    ["Once. It's always once.", "rvdaybreakhit-1n"],
  ] },
  rvOldsevenDown: { who: 'oldseven', lines: [
    ["Keep the number, Ember One. It looks better on you.", "rvoldsevendown-1n"],
  ] },
  rvOldsevenLast: { who: 'oldseven', lines: [
    ["Tell Sundial I kept the logbook. All of it.", "rvoldsevenlast-1a"],
  ] },
  rvOldsevenHalf: { who: 'oldseven', lines: [
    ["Good. Harder. They never let me fly like this, either.", "rvoldsevenhalf-1a"],
  ] },
  rvOldsevenIn: { who: 'oldseven', lines: [
    ["That number was mine before it was yours, Ember One. Show me what you've done with it.", "rvoldsevenin-1n"],
  ] },
  rvOldsevenHit: { who: 'oldseven', lines: [
    ["I know that turn. I invented that turn.", "rvoldsevenhit-1a"],
  ] },
  m11Brief2: { who: 'awacs', lines: [
    ["Go in below the rim, and under the arch. Wreck whatever you find at the falls, then get out through the south arm.", "m11brief2-1n"],
  ] },
  m11Falls: { who: 'awacs', lines: [
    ["Left at the fork. It's a dead end, so hit them and pull up hard.", "m11falls-1n"],
  ] },
  m11Win: { who: 'awacs', lines: [
    ["Open water. Nobody's ever flown that, Ember One. I had my eyes shut for half of it.", "m11win-1n"],
  ] },
  uqShut: { who: 'awacs', lines: [
    ["The gates are shut. Clear the ledges, then come in again.", "uqshut-1n"],
  ] },
  m8Gunship: { who: 'awacs', lines: [
    ["Gunship, low, right in front of the transports. Get on top of it. Straight above, its guns can't reach you.", "m8gunship-1n"],
  ] },
  m6Jam: { who: 'awacs', lines: [
    ["There's a jammer with them. You won't get a lock near it, Ember One. Get the jammer first.", "m6jam-1n"],
  ] },
  m11In: { who: 'awacs', lines: [
    ["You're going in. Stay below the rim, and I'll be talking to a mountain. Good luck.", "m11in-1n"],
  ] },
  uqArrive: { who: 'awacs', lines: [
    ["Guns on the ledges, both walls. Stay low and keep moving.", "uqarrive-1a"],
  ] },
  m11Out: { who: 'awacs', lines: [
    ["South arm, Ember One, and don't stop to look!", "m11out-1n"],
  ] },
  m11High: { who: 'awacs', lines: [
    ["I can see you, Ember One, so they can too. Get back down in the gorge.", "m11high-1a"],
  ] },
  m11Brief1: { who: 'awacs', lines: [
    ["There's one yard of theirs we never found, Ember One. Well, now we have. Cleftmoor: up the gorge, behind the waterfall.", "m11brief1-1n"],
  ] },
  uqRim: { who: 'awacs', lines: [
    ["Launchers on the rim. Climb out of the gorge and they'll see you.", "uqrim-1n"],
  ] },
  uqGates: { who: 'awacs', lines: [
    ["The gates are opening. Shoot through them, now.", "uqgates-1a"],
  ] },
  uqDown: { who: 'awacs', lines: [
    ["The yard's burning. That ship's never going to see the water.", "uqdown-1n"],
  ] },
  prizeJet: { who: 'awacs', lines: [
    ["Ember One, the prototype's yours. Bring it back in one piece.", "prizejet-1n"],
  ] },
  crHow: { who: 'awacs', lines: [
    ["Come at her from behind. Only one turret can aim back there.", "crhow-1n"],
  ] },
  prizeWolfsbane: { who: 'awacs', lines: [
    ["The Wolfsbane's yours, Ember One. Slow it down, and it'll turn on a dime.", "prizewolfsbane-1n"],
  ] },
  crDown: { who: 'awacs', lines: [
    ["The Ironwake's gone. Nothing left but foam.", "crdown-1n"],
  ] },
  crEngine: { who: 'awacs', lines: [
    ["Engine room hit. She's losing way.", "crengine-1n"],
  ] },
  crOpen: { who: 'awacs', lines: [
    ["Her magazine's open, between the tower and the funnels. Put one right in it.", "cropen-1n"],
  ] },
  promoted: { who: 'awacs', lines: [
    ["Ember One, Sundial. Your promotion came through. You earned it.", "promoted-1n"],
  ] },
  crFall: { who: 'awacs', lines: [
    ["She's going over. Stay clear of her.", "crfall-1n"],
  ] },
  crArrive: { who: 'awacs', lines: [
    ["Big ship on the water. That's the Ironwake, and she's seen you.", "crarrive-1n"],
  ] },
  crRadar: { who: 'awacs', lines: [
    ["Her radar's gone. Her gunners are just guessing now.", "crradar-1n"],
  ] },
  mChute: { who: 'awacs', lines: [
    ["Good chute. Rescue's on the way.", "mchute-1n"],
  ] },
  wEngage: { who: 'wing', lines: [
    ["I'm on one of them.", "wengage-1n"],
  ] },
  crWing2: { who: 'wing', lines: [
    ["Three hundred meters of ship. Gone.", "crwing2-1a"],
  ] },
  chIdle1: { who: 'wing', lines: [
    ["Is anybody else hungry, or is it just me?", "chidle1-1n"],
  ] },
  wTail: { who: 'wing', lines: [
    ["One on your tail, Ember One. I've got him.", "wtail-1n"],
  ] },
  uqEnemy: { who: 'enemy', lines: [
    ["Shut the gates! Shut the gates!", "uqenemy-1a"],
  ] },
  e11After: { who: 'enemy', lines: [
    ["He's in the gorge! Get in behind him, he's got nowhere to turn!", "e11after-1n"],
  ] },
  crCapt1: { who: 'enemy', lines: [
    ["All guns, one target. Make the sea boil under it.", "crcapt1-1a"],
  ] },
  crCapt3: { who: 'enemy', lines: [
    ["Abandon ship. Everyone. Now.", "crcapt3-1a"],
  ] },
  m13Light: { who: 'awacs', lines: [
    ["The rain's letting up. Look left when you can. You'll want to remember this one.", "m13light-1n"],
  ] },
  m13Storm: { who: 'awacs', lines: [
    ["The weather's turning. Get up in the cloud and let it hide you.", "m13storm-1n"],
  ] },
  m12Leak: { who: 'awacs', lines: [
    ["One got through. There's smoke over the docks.", "m12leak-1n"],
  ] },
  landClear: { who: 'awacs', lines: [
    ["Ember One, runway's all yours. Bring it in.", "landclear-1n"],
  ] },
  m12Brief1: { who: 'awacs', lines: [
    ["A boat got out of that yard before you did, Ember One. The Hollowtide. She's a submarine, and her missiles have wings.", "m12brief1-1n"],
  ] },
  m12Boat: { who: 'awacs', lines: [
    ["That's all of them. Now the sub herself. She's got to come up to fire again.", "m12boat-1n"],
  ] },
  m12Win: { who: 'awacs', lines: [
    ["They're all out on the docks, waving. I told them which way you'd come in.", "m12win-1n"],
  ] },
  m13Win: { who: 'awacs', lines: [
    ["That was the last of them, Ember One. The sea is empty, and it's only weather now.", "m13win-1n"],
  ] },
  m13Brief1: { who: 'awacs', lines: [
    ["One ship left, Ember One. The Ironwake. She was waiting for a storm, and now she's got one, and she's coming here.", "m13brief1-1n"],
  ] },
  northArrive: { who: 'awacs', lines: [
    ["Ember One, that's Hoarfell below you. Mind the ice.", "northarrive-1n"],
  ] },
  m12Brief2: { who: 'awacs', lines: [
    ["She's off Harrow Quay. Run the missiles down from behind before they get to town. Then get the sub, when she comes up to fire.", "m12brief2-1n"],
  ] },
  m13Stop: { who: 'awacs', lines: [
    ["Her escorts stopped to pick up her people. Let them. Come home, Ember One.", "m13stop-1n"],
  ] },
  driven: { who: 'awacs', lines: [
    ["He's running for home, Ember One. Let him go or finish him.", "driven-1n"],
  ] },
  m13Brief2: { who: 'awacs', lines: [
    ["The storm's yours too. Her radar can't see through cloud. Come down right on top of her, and pick what you break first.", "m13brief2-1n"],
  ] },
  landDown: { who: 'awacs', lines: [
    ["You're down, Ember One. That'll do.", "landdown-1n"],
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
    ["Now a loop. Pull all the way back and keep pulling till you're over the top.", "scloop-1n"],
  ] },
  scDone: { who: 'awacs', lines: [
    ["That's all of it, Ember One. The sky's yours.", "scdone-1n"],
  ] },
  scWarn: { who: 'awacs', lines: [
    ["This one shoots back, with a practice round. When it says missile, turn hard across it, or drop a flare.", "scwarn-1a"],
  ] },
  scBoost: { who: 'awacs', lines: [
    ["Afterburner. Hold it and feel it push.", "scboost-1n"],
  ] },
  scSpecial: { who: 'awacs', lines: [
    ["Two together. That's a job for your special weapon. Switch to it, then fire.", "scspecial-1n"],
  ] },
  scMap: { who: 'awacs', lines: [
    ["Your radar opens up into a big map. Try it.", "scmap-1a"],
  ] },
  scBrake: { who: 'awacs', lines: [
    ["Now the brake. Slow jets turn tighter.", "scbrake-1a"],
  ] },
  scLock: { who: 'awacs', lines: [
    ["The next one's farther out. Keep it in front of you. When the box says lock, fire.", "sclock-1n"],
  ] },
  scAgain: { who: 'awacs', lines: [
    ["It's in front of you again.", "scagain-1n"],
  ] },
  scHit: { who: 'awacs', lines: [
    ["That one got you. It's just practice, no harm done. Here comes another.", "schit-1n"],
  ] },
  scLook: { who: 'awacs', lines: [
    ["Take a look around. Good pilots never stop looking.", "sclook-1n"],
  ] },
  scTurn: { who: 'awacs', lines: [
    ["Tip the jet over on its side, then pull back. That's how you turn.", "scturn-1n"],
  ] },
  scGun: { who: 'awacs', lines: [
    ["Practice drone ahead. Get in close and put your nose on the ring. The gun fires by itself.", "scgun-1n"],
  ] },
  scEnough: { who: 'awacs', lines: [
    ["You've got the idea. Turn sooner, and hold it.", "scenough-1n"],
  ] },
  scWing: { who: 'awacs', lines: [
    ["Ember Two's on your wing. Send it after that drone.", "scwing-1n"],
  ] },
  scShaken: { who: 'awacs', lines: [
    ["Shook it off. Nice.", "scshaken-1n"],
  ] },
  scHello: { who: 'awacs', lines: [
    ["Ember One, Sundial. Flight school. One thing at a time.", "schello-1a"],
  ] },
  sbStern: { who: 'awacs', lines: [
    ["That got it in the stern. It can barely steer.", "sbstern-1n"],
  ] },
  sbArrive: { who: 'awacs', lines: [
    ["There's something really big moving under the water. Look for a dark shape.", "sbarrive-1n"],
  ] },
  sbHow: { who: 'awacs', lines: [
    ["Hit the hatches on its back while they're open. That's where it hurts.", "sbhow-1n"],
  ] },
  sbDive: { who: 'awacs', lines: [
    ["It's diving. Follow the bubbles, it'll be back.", "sbdive-1n"],
  ] },
  sbTower: { who: 'awacs', lines: [
    ["Its tower's gone. Those gunners are shooting blind.", "sbtower-1n"],
  ] },
  sbFire: { who: 'awacs', lines: [
    ["Winged missile's away. It's slow and low. Chase it down from behind.", "sbfire-1n"],
  ] },
  sbFall: { who: 'awacs', lines: [
    ["Its back's broken. It's going down for good.", "sbfall-1n"],
  ] },
  sbUp: { who: 'awacs', lines: [
    ["There! It's coming up. That's the Hollowtide.", "sbup-1n"],
  ] },
  sbDown: { who: 'awacs', lines: [
    ["The Hollowtide's gone. The sea can keep it.", "sbdown-1n"],
  ] },
  sbSpent: { who: 'awacs', lines: [
    ["It's got nothing left to shoot and it can't dive. Finish it.", "sbspent-1n"],
  ] },
  sbNear: { who: 'awacs', lines: [
    ["That missile's almost there. Stop it now.", "sbnear-1n"],
  ] },
  prFury: { who: 'enemy', lines: [
    ["You'll pay for that.", "prfury-1n"],
  ] },
  prRight: { who: 'enemy', lines: [
    ["I'm coming in on his right. Keep him looking at you.", "prright-1n"],
  ] },
  eSpite: { who: 'enemy', lines: [
    ["Then you're coming with me.", "espite-1n"],
  ] },
  prSwap: { who: 'enemy', lines: [
    ["He's turned on me. Your turn.", "prswap-1n"],
  ] },
  eHome: { who: 'enemy', lines: [
    ["I'm hit. I'm going home.", "ehome-1n"],
  ] },
  prCold: { who: 'enemy', lines: [
    ["Alone, then. I've got all day.", "prcold-1n"],
  ] },
  prLeft: { who: 'enemy', lines: [
    ["I'm coming in on his left. Keep him looking at you.", "prleft-1n"],
  ] },
  eCover: { who: 'enemy', lines: [
    ["Go, go. I'll keep him busy.", "ecover-1n"],
  ] },
  m14Seen: { who: 'awacs', lines: [
    ["They've got you. The whole shelf's awake!", "m14seen-1n"],
  ] },
  trapDown: { who: 'awacs', lines: [
    ["You're on board, Ember One. That'll do.", "trapdown-1n"],
  ] },
  m14Brief2: { who: 'awacs', lines: [
    ["The Morrow took you as far north as she dares. Go in low, up the Long Sound, before it gets light. Put out both eyes.", "m14brief2-1n"],
  ] },
  catClear: { who: 'awacs', lines: [
    ["Ember One, you're on the catapult. All clear ahead.", "catclear-1n"],
  ] },
  stArrive: { who: 'awacs', lines: [
    ["Farwatch ahead, on the shelf above the ice. Two domes. Bring them both down.", "starrive-1a"],
  ] },
  m14Go: { who: 'awacs', lines: [
    ["You're off the deck. It's dark, it's cold, and nobody knows you're here. Let's keep it that way.", "m14go-1n"],
  ] },
  stDark: { who: 'awacs', lines: [
    ["Got the power house. Every light in the place just went out.", "stdark-1n"],
  ] },
  trapMissed: { who: 'awacs', lines: [
    ["Missed the wires. Full power, go around again.", "trapmissed-1n"],
  ] },
  m14Home: { who: 'awacs', lines: [
    ["The Morrow's turning into the wind for you. Bring it home.", "m14home-1n"],
  ] },
  m14Pair: { who: 'awacs', lines: [
    ["Two contacts over the ice, really high, not moving. Nobody sent them, Ember One. They've been waiting for you.", "m14pair-1n"],
  ] },
  stDome: { who: 'awacs', lines: [
    ["One dome down. Go around for the other.", "stdome-1n"],
  ] },
  m14Helis: { who: 'awacs', lines: [
    ["Helicopters over the ice, Ember One. They're just having a look outside. Be quick.", "m14helis-1n"],
  ] },
  m14Brief1: { who: 'awacs', lines: [
    ["Somebody always knew where we were, Ember One. Now I know who. Farwatch: two radar domes on a shelf over the ice, up at Hoarfell.", "m14brief1-1n"],
  ] },
  m14Out: { who: 'awacs', lines: [
    ["Now head out over the glacier, Ember One. It's the short way home, and the pretty one.", "m14out-1n"],
  ] },
  m14High: { who: 'awacs', lines: [
    ["You're too high, Ember One. Get back down between the walls.", "m14high-1n"],
  ] },
  m14Station: { who: 'awacs', lines: [
    ["Farwatch is behind the next headland. Two white domes on a shelf. You can't miss them, so please don't.", "m14station-1n"],
  ] },
  m14Win: { who: 'awacs', lines: [
    ["The Morrow can see you. They left the deck lights on, and the coffee.", "m14win-1n"],
  ] },
  stGuns: { who: 'awacs', lines: [
    ["Guns under the nets, launchers behind them. Come in low, off the water.", "stguns-1a"],
  ] },
  stDown: { who: 'awacs', lines: [
    ["Both domes are down. Farwatch can't see a thing.", "stdown-1n"],
  ] },
  engineout: { who: 'awacs', lines: [
    ["He's lost an engine. Finish him off.", "engineout-1n"],
  ] },
  m14Quiet: { who: 'awacs', lines: [
    ["It got real quiet up there. Turn for home, Ember One, and look at that sky.", "m14quiet-1n"],
  ] },
  trapHome: { who: 'awacs', lines: [
    ["Good wire. Welcome aboard, Ember One.", "traphome-1a"],
  ] },
  wOver: { who: 'wing', lines: [
    ["Go on in, Ember One. I've got the sky.", "wover-1n"],
  ] },
  wThanks: { who: 'wing', lines: [
    ["He's off me. I owe you one.", "wthanks-1n"],
  ] },
  wHelp: { who: 'wing', lines: [
    ["Ember One, he's right behind me. Get him off!", "whelp-1n"],
  ] },
  wHurt: { who: 'wing', lines: [
    ["I'm hurt, but I'm still with you.", "whurt-1n"],
  ] },
  bGuns: { who: 'jet', lines: [
    ["Guns. Break away.", "bguns-1a"],
  ] },
  e14Turn: { who: 'enemy', lines: [
    ["My turn. Hold him there, Tinder.", "e14turn-1a"],
  ] },
  e14Yours: { who: 'enemy', lines: [
    ["He's turned on me. Take him, Tinder.", "e14yours-1n"],
  ] },
  e14Hello: { who: 'enemy', lines: [
    ["There he is, Tinder. Right under the smoke, where I said he'd be.", "e14hello-1n"],
  ] },
  e14Cold: { who: 'enemy', lines: [
    ["So. Just the two of us, then. Take your time, Ember One. I will.", "e14cold-1n"],
  ] },
  e14Left: { who: 'enemy', lines: [
    ["From his left, Flint. Keep his eyes on you.", "e14left-1a"],
  ] },
  e14Fury: { who: 'enemy', lines: [
    ["Flint? Flint! You're not getting off this ice.", "e14fury-1n"],
  ] },
  e14Answer: { who: 'enemy', lines: [
    ["I see him. You dance, I'll come in from the side.", "e14answer-1n"],
  ] },
  e14Mine: { who: 'enemy', lines: [
    ["He's on me! Flint, now!", "e14mine-1n"],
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
    ["The Palisade's yours. Four engines, Ember One. Try to be gentle.", "wonqm88-1n"],
  ] },
  wonSv21: { who: 'awacs', lines: [
    ["The Foxglove's yours. I lost it on my own screen twice this morning.", "wonsv21-1n"],
  ] },
  wonCd33: { who: 'awacs', lines: [
    ["The Larkspur's yours. Look at something, and it's already pointing there.", "woncd33-1n"],
  ] },
  wonGw34: { who: 'awacs', lines: [
    ["The Riptide's yours, Ember One. The deck crew asked for you by name.", "wongw34-1n"],
  ] },
  wonLb09: { who: 'awacs', lines: [
    ["The Sundew's yours, Ember One. Don't lose it in the grass.", "wonlb09-1n"],
  ] },
  wonHd90: { who: 'awacs', lines: [
    ["The Stormglass is all yours. Tell me where you're going, and you're already there.", "wonhd90-1n"],
  ] },
  wonPa60: { who: 'awacs', lines: [
    ["The Nettle's yours. Slow, low, and nobody's going to enjoy it but you.", "wonpa60-1n"],
  ] },
  wonNf12: { who: 'awacs', lines: [
    ["The Lantern's yours. It's older than both of us, and it sees in the dark.", "wonnf12-1n"],
  ] },
  wonSj50: { who: 'awacs', lines: [
    ["The Slipjib's yours. It was built to win, Ember One. Try to keep up.", "wonsj50-2n"],
  ] },
  wonBx27: { who: 'awacs', lines: [
    ["The Halyard's yours. Put it in a turn, and leave it there. It doesn't mind.", "wonbx27-2n"],
  ] },
  a21Brief1: { who: 'awacs', lines: [
    ["We all went home, Ember One. Nobody told their fleet. It came up at first light, and it's headed for the Morrow.", "a21brief1-1n"],
  ] },
  a21Brief2: { who: 'awacs', lines: [
    ["Three tenders keep sending up planes, a flight at a time, for as long as they float. The Morrow can take a few hits. Not many.", "a21brief2-1n"],
  ] },
  a21Brief3: { who: 'awacs', lines: [
    ["Stay and meet the flights, or go sink the tenders. I can't pick that for you.", "a21brief3-1n"],
  ] },
  a21Go: { who: 'awacs', lines: [
    ["You're off the deck. Their first flight's already halfway here. The tenders are sixteen kilometers behind it.", "a21go-1n"],
  ] },
  a21More: { who: 'awacs', lines: [
    ["Another flight is up from the tenders. Same road, same ship.", "a21more-1a"],
  ] },
  a21Hit: { who: 'awacs', lines: [
    ["The Morrow's hit. She says it's only paint. She'd say that.", "a21hit-1n"],
  ] },
  a21Hit2: { who: 'awacs', lines: [
    ["She's hit again, Ember One. She's stopped making jokes.", "a21hit2-1n"],
  ] },
  a21Last: { who: 'awacs', lines: [
    ["The Morrow can't take another one. Whatever you're doing, do it faster.", "a21last-1n"],
  ] },
  a21All: { who: 'awacs', lines: [
    ["That's the last of the tenders. Nothing else is coming up off that water.", "a21all-1n"],
  ] },
  a21Three: { who: 'awacs', lines: [
    ["They're leaving, Ember One. They're really leaving. All but three. Ember Two, behind you!", "a21three-1n"],
  ] },
  a21Chute: { who: 'awacs', lines: [
    ["I've got a parachute, going down into the fog off Gull Rocks. And now I've lost it. Somebody write down the time.", "a21chute-1n"],
  ] },
  a21Quiet: { who: 'awacs', lines: [
    ["Sky's clear. Three's going down low to look, till the fuel runs out.", "a21quiet-1n"],
  ] },
  a21Home: { who: 'awacs', lines: [
    ["Come back to the ship. You're no good to anybody in the water with empty tanks.", "a21home-1n"],
  ] },
  a21Win: { who: 'awacs', lines: [
    ["The Morrow's still floating, and so are you. Drink something hot, Ember One. We're going back out.", "a21win-1n"],
  ] },
  a22Brief1: { who: 'awacs', lines: [
    ["Ember Two's in the water off Gull Rocks, with a beacon, one little light, and no patience. And the fog just rolled in.", "a22brief1-1n"],
  ] },
  a22Go: { who: 'awacs', lines: [
    ["The beacon's faint. It beeps faster as you turn toward it. Close your eyes if it helps. Actually, don't close your eyes.", "a22go-1n"],
  ] },
  a22Helis: { who: 'awacs', lines: [
    ["Two helicopters out of Kiln Head, Ember One, listening to the same beacon. Get there first.", "a22helis-1n"],
  ] },
  a22Voice: { who: 'awacs', lines: [
    ["I've been listening to that voice for two years. It's never once talked back.", "a22voice-1n"],
  ] },
  a22Think: { who: 'awacs', lines: [
    ["I heard that too, Ember One. Come home. I want to think about it.", "a22think-1a"],
  ] },
  a22Win: { who: 'awacs', lines: [
    ["Everybody's back. I counted twice. Good night, Ember One.", "a22win-1n"],
  ] },
  a23Brief1: { who: 'awacs', lines: [
    ["A courier's leaving Kiln Head tonight with the Commodore's orders, and a storm to hide in. We want to know where it's going.", "a23brief1-1n"],
  ] },
  a23Brief3: { who: 'awacs', lines: [
    ["So don't crowd it, don't lose it, and whatever you do, Ember One, don't shoot it.", "a23brief3-1n"],
  ] },
  a23Go: { who: 'awacs', lines: [
    ["There it is, down low on the water, going north. One little white light. Get in behind it, nice and easy.", "a23go-1n"],
  ] },
  a23Rules: { who: 'awacs', lines: [
    ["When its wings rock, it's looking around. Be in the cloud, or down on the water, or anywhere else.", "a23rules-1n"],
  ] },
  a23Door: { who: 'awacs', lines: [
    ["It's going around Harrow. Right past our own front door. In this weather, nobody would've looked.", "a23door-1n"],
  ] },
  a23Two: { who: 'awacs', lines: [
    ["Two fighters are joining up with it. Stay way back, don't touch anything, and let them get bored.", "a23two-1n"],
  ] },
  a23Lied: { who: 'awacs', lines: [
    ["Evensong. You just lied to one of your own.", "a23lied-1a"],
  ] },
  a23Again: { who: 'awacs', lines: [
    ["It saw you again. Any more of that and it's heading home.", "a23again-1n"],
  ] },
  a23Losing: { who: 'awacs', lines: [
    ["You're losing it. Catch up, Ember One, then drop back again.", "a23losing-1n"],
  ] },
  a23There: { who: 'awacs', lines: [
    ["Lights. Ships at anchor, under that cliff, where every chart I've got says there's water and nothing else. I'm drawing on the chart now.", "a23there-1n"],
  ] },
  a23Polite: { who: 'awacs', lines: [
    ["They've seen you. All right, Ember One. You can stop being polite.", "a23polite-1n"],
  ] },
  a23Home: { who: 'awacs', lines: [
    ["Come home. The courier's down, and safe, and telling everybody what a quiet flight it was.", "a23home-1n"],
  ] },
  a23Win: { who: 'awacs', lines: [
    ["So that's where they live. Get some sleep, Ember One. We go tomorrow, with the lights out.", "a23win-1n"],
  ] },
  a24Brief1: { who: 'awacs', lines: [
    ["That harbor again, Ember One, at night and from the sea. There are two new hulls on the slip. They can't ever float.", "a24brief1-1n"],
  ] },
  a24Brief3: { who: 'awacs', lines: [
    ["Then Drover comes in for a passenger. Go in slow and dark. Your burner's a light too, Ember One.", "a24brief3-1n"],
  ] },
  a24Go: { who: 'awacs', lines: [
    ["No lights, no burner, no talking. That last one's for me.", "a24go-1n"],
  ] },
  a24Lit: { who: 'awacs', lines: [
    ["They've got a light on you! Turn out of it!", "a24lit-1n"],
  ] },
  a24Dark: { who: 'awacs', lines: [
    ["There goes the power house. Four lamps out. Now the hulls, on the slip.", "a24dark-1a"],
  ] },
  a24Hulls: { who: 'awacs', lines: [
    ["Both hulls are burning. Whatever they were going to be, they're not.", "a24hulls-1n"],
  ] },
  a24Hello: { who: 'awacs', lines: [
    ["Drover's up. Evensong, this is Sundial. Hi.", "a24hello-1n"],
  ] },
  a24Out: { who: 'awacs', lines: [
    ["You're clear of it, both of you. Okay, now you can use the burner.", "a24out-1n"],
  ] },
  a24Home: { who: 'awacs', lines: [
    ["The Morrow put one light on for you. Just one. Don't be greedy.", "a24home-1n"],
  ] },
  a24Win: { who: 'awacs', lines: [
    ["There's a cat in my operations room, Ember One. It's sitting on the chart. I'm just going to leave it there.", "a24win-1n"],
  ] },
  a25Brief1: { who: 'awacs', lines: [
    ["This is all of it, Ember One. The Commodore's put up everything that still flies, and it's coming to Harrow.", "a25brief1-1n"],
  ] },
  a25Brief3: { who: 'awacs', lines: [
    ["So stop the bombers first. After that, nobody has to shoot at anybody who's leaving. Good luck.", "a25brief3-1n"],
  ] },
  a25Go: { who: 'awacs', lines: [
    ["Four bombers, coming in off the sea. Everything else can wait.", "a25go-1a"],
  ] },
  a25Look: { who: 'awacs', lines: [
    ["Look at your screen. Some of them are turning back. Leave those alone, Ember One, and more of them will.", "a25look-1n"],
  ] },
  a25Scared: { who: 'awacs', lines: [
    ["They saw that. Nobody's turning back now. Leave the ones who leave.", "a25scared-1n"],
  ] },
  a25All: { who: 'awacs', lines: [
    ["Every plane on the field's up there with you, Ember One. Even the cook asked for one.", "a25all-1n"],
  ] },
  a25Alone: { who: 'awacs', lines: [
    ["He wants you alone. Everybody else, back off. That's an order.", "a25alone-1n"],
  ] },
  a25His: { who: 'awacs', lines: [
    ["He's turning away. It's your shot, Ember One, if you want it.", "a25his-1n"],
  ] },
  a25Shot: { who: 'awacs', lines: [
    ["He's down. So that's it, then.", "a25shot-1n"],
  ] },
  a25Empty: { who: 'awacs', lines: [
    ["Evensong says my screen's empty. I told her it's our screen. Come home, everybody.", "a25empty-1n"],
  ] },
  a25Win: { who: 'awacs', lines: [
    ["Harrow can see all of you. The coffee's on, and there's a cat on the runway. Watch out for the cat.", "a25win-1n"],
  ] },
  a25End1: { who: 'awacs', lines: [
    ["Ember One, Sundial. I turned my screen off. I haven't done that in two years.", "a25end1-1n"],
  ] },
  w21Stay: { who: 'wing', lines: [
    ["Two and Three'll stay over the ship. Go where you'll do the most damage.", "w21stay-1n"],
  ] },
  w21Hit: { who: 'wing', lines: [
    ["That was the wing. That was most of the wing. Ember Two is getting out.", "w21hit-1a"],
  ] },
  w22Near: { who: 'wing', lines: [
    ["I can hear an engine. Please be one of ours.", "w22near-1a"],
  ] },
  w22Found: { who: 'wing', lines: [
    ["There! Left a bit. No, the other left. That's my flare, Ember One. That's me!", "w22found-1n"],
  ] },
  w22Tea: { who: 'wing', lines: [
    ["Ember Two, on board and dry. For the record, I never let go of the light.", "w22tea-1n"],
  ] },
  w25Two: { who: 'wing', lines: [
    ["Ember Two, on your wing. They lent me a dry one.", "w25two-1a"],
  ] },
  w25Home: { who: 'wing', lines: [
    ["Nobody's going to believe a word of this. Again.", "w25home-1n"],
  ] },
  v21All: { who: 'evensong', lines: [
    ["All flights, this is Evensong. The carrier's the only thing out there that matters. Please don't die for anything else.", "v21all-1n"],
  ] },
  v21Home: { who: 'evensong', lines: [
    ["All three decks are gone. If you can still hear me, turn for home. I'll find you one.", "v21home-1n"],
  ] },
  v22Name: { who: 'evensong', lines: [
    ["Ember One, I'm Evensong. I do for them what Sundial does for you. I told my guys to leave that raft alone. Not all of them listen.", "v22name-1n"],
  ] },
  v22Courier: { who: 'evensong', lines: [
    ["Sundial. A courier's leaving tomorrow, into the storm, with orders I don't want anybody carrying out. All I can tell you is when.", "v22courier-1n"],
  ] },
  v23Brief2: { who: 'evensong', lines: [
    ["It flies alone, and it looks around. Stay way back. If it sees you it'll turn for home, and I'll have lied for nothing.", "v23brief2-1n"],
  ] },
  v23Boy: { who: 'evensong', lines: [
    ["The pilot's nineteen. There's only one thing he's good at, and you're watching it.", "v23boy-1n"],
  ] },
  v23Nobody: { who: 'evensong', lines: [
    ["There's nobody behind you. Keep your eyes on the water.", "v23nobody-1n"],
  ] },
  v23After: { who: 'evensong', lines: [
    ["I was just looking out for one of my own.", "v23after-1n"],
  ] },
  v24Brief2: { who: 'evensong', lines: [
    ["There are six lamps, and gunners who can only hit what a lamp's on. The power house on the beach feeds four of them.", "v24brief2-1n"],
  ] },
  v24Mind: { who: 'evensong', lines: [
    ["That's my harbor you're in, Ember One. Watch out for the cliff.", "v24mind-1n"],
  ] },
  v24Found: { who: 'evensong', lines: [
    ["They figured out who's been talking to you. I'm on the pier, with a suitcase. And a cat.", "v24found-1n"],
  ] },
  v24Hello: { who: 'evensong', lines: [
    ["Hi, Sundial. I always thought you'd sound older.", "v24hello-1n"],
  ] },
  v25Brief2: { who: 'evensong', lines: [
    ["I know every one of those pilots by name. Give me a little time on the radio, and some of them'll go home.", "v25brief2-1n"],
  ] },
  v25Speak: { who: 'evensong', lines: [
    ["This is Evensong, for the last time. I said I'd find you a home. It's wherever you came from. Go there.", "v25speak-1n"],
  ] },
  v25Thanks: { who: 'evensong', lines: [
    ["Thanks, Tern Four. Thanks, Tern Five. Watch the wind on the way in.", "v25thanks-1n"],
  ] },
  v25Last: { who: 'evensong', lines: [
    ["That's the last of mine. What's left up there is his own guard, and they never did listen to me.", "v25last-1n"],
  ] },
  v25Come: { who: 'evensong', lines: [
    ["It's over, old friend. Turn for home. I'll find you one.", "v25come-1n"],
  ] },
  v25Gone: { who: 'evensong', lines: [
    ["He's off the edge of the screen. Thank you. I mean that.", "v25gone-1n"],
  ] },
  v25End2: { who: 'evensong', lines: [
    ["It was nice being on the other side of you, Ember One. It's nicer not to be.", "v25end2-1n"],
  ] },
  d22Brief2: { who: 'drover', lines: [
    ["Drover One here. They put floats on the old girl. Find me the light, and I'll set her down right next to it.", "d22brief2-1n"],
  ] },
  d22Brief3: { who: 'drover', lines: [
    ["I'll be sitting there for a minute like a duck, Ember One. Keep everybody off me.", "d22brief3-1n"],
  ] },
  d22Fire: { who: 'drover', lines: [
    ["Somebody's shooting at my floats, Ember One. I've only got the two.", "d22fire-1n"],
  ] },
  d22In: { who: 'drover', lines: [
    ["I see your flare. Drover One is coming down. Nobody rock the water.", "d22in-1a"],
  ] },
  d22Down: { who: 'drover', lines: [
    ["We're on the water. Hatch is open. Give us a minute.", "d22down-1n"],
  ] },
  d22Boot: { who: 'drover', lines: [
    ["Somebody's got hold of a boot.", "d22boot-1n"],
  ] },
  d22Aboard: { who: 'drover', lines: [
    ["Got you! Soaked through, and complaining. Hang on, we're going.", "d22aboard-1n"],
  ] },
  d22Up: { who: 'drover', lines: [
    ["She's up. Oh, you sweet old thing. You sweet, heavy old thing.", "d22up-1n"],
  ] },
  d24Fire: { who: 'drover', lines: [
    ["They're shooting at us, Ember One. The cat noticed.", "d24fire-1n"],
  ] },
  d24In: { who: 'drover', lines: [
    ["Nobody said anything about a cat. Drover One, coming down.", "d24in-1a"],
  ] },
  d24Down: { who: 'drover', lines: [
    ["On the water. I see one really small suitcase, and one really mad cat.", "d24down-1n"],
  ] },
  d24Aboard: { who: 'drover', lines: [
    ["Both on board. The cat's got my seat. We're going.", "d24aboard-1n"],
  ] },
  e22Ace: { who: 'enemy', lines: [
    ["I don't take orders from Evensong. Nobody's given me orders since the Nightwharf.", "e22ace-1n"],
  ] },
  c23Behind: { who: 'courier', lines: [
    ["Evensong, this is Courier. Is somebody behind me?", "c23behind-1n"],
  ] },
  c23What: { who: 'courier', lines: [
    ["What was that? There was something there. There was!", "c23what-1a"],
  ] },
  c24Lost: { who: 'commodore', lines: [
    ["Evensong. You were the only one who ever answered me at night.", "c24lost-1a"],
  ] },
  c25In: { who: 'commodore', lines: [
    ["Ember One. You took my ship, my harbor, and the only voice I ever listened to. Come up here.", "c25in-1a"],
  ] },
  c25Half: { who: 'commodore', lines: [
    ["I had a harbor that could fly. You know what that was like, in the morning?", "c25half-1n"],
  ] },
  c25Go: { who: 'commodore', lines: [
    ["Then give me the heading, Evensong. Slowly.", "c25go-1n"],
  ] },
  r25Seven: { who: 'oldseven', lines: [
    ["That's a good plane you've got there. I should know. On your left, Ember One.", "r25seven-1n"],
  ] },
  r25Magpie: { who: 'magpie', lines: [
    ["Looks like my number's on your side of the sky today. Move over.", "r25magpie-1n"],
  ] },
  r25Wren: { who: 'wren', lines: [
    ["I could hear the noise from Cleftmoor. Got room for one more?", "r25wren-1n"],
  ] },
  r25Toll: { who: 'tollgate', lines: [
    ["The strait's closed today. I came to see who's making all that noise.", "r25toll-1n"],
  ] },
  scSnap: { who: 'awacs', lines: [
    ["Go slow, throttle and brake together, stick hard over. The nose snaps around. It'll cost you your speed.", "scsnap-1n"],
  ] },
  eRattled: { who: 'enemy', lines: [
    ["Tracer! He's right behind me!", "erattled-1n"],
  ] },
  eStopped: { who: 'enemy', lines: [
    ["He just stopped! Where'd he go?", "estopped-1n"],
  ] },
  eLast: { who: 'enemy', lines: [
    ["Just you and me, then.", "elast-1a", "elast-1b"],
  ] },
  wRoll: { who: 'wing', lines: [
    ["That's all of them. Nice shooting, Ember One.", "wroll-1n"],
  ] },
  wSnap: { who: 'wing', lines: [
    ["How did you do that? Do that again.", "wsnap-1a", "wsnap-1b"],
  ] },
  a3Twelve: { who: 'awacs', lines: [
    ["Twelve left, Ember One. Somebody's coming to see what you did with the others.", "a3twelve-1n"],
  ] },
  a3Blind: { who: 'awacs', lines: [
    ["He was flying them, Ember One. All of them. They don't know where they are now. Quick, get them.", "a3blind-1n"],
  ] },
  d5Call: { who: 'drover', lines: [
    ["Harrow, this is Drover One. I've got one engine on fire, and no wheels, and I'd really like to land. You busy?", "d5call-1n"],
  ] },
  a5Drover: { who: 'awacs', lines: [
    ["Ember One, that light over the sea's one of ours. Two of theirs have seen it too. Keep them off him.", "a5drover-1n"],
  ] },
  d5Down: { who: 'drover', lines: [
    ["We're down. I wouldn't call it a landing. But we're down. Thank you, Ember One.", "d5down-1n"],
  ] },
  a5Lost: { who: 'awacs', lines: [
    ["Drover One's in the water. They're all out of it, I can see the raft. Keep holding, Ember One.", "a5lost-1n"],
  ] },
  m15Brief1: { who: 'awacs', lines: [
    ["The yard under the falls built four more hulls, Ember One. We thought they were ferries. They're not ferries.", "m15brief1-1n"],
  ] },
  m15Brief2: { who: 'awacs', lines: [
    ["They ride on the air under their own wings, five meters up, at five hundred and seventy. And they're headed for the Morrow.", "m15brief2-1n"],
  ] },
  m15Brief3: { who: 'awacs', lines: [
    ["You can't lock them from high up. Get down to the water, and meet them head-on if you can. Their guns can't shoot forward.", "m15brief3-1n"],
  ] },
  m15Go: { who: 'awacs', lines: [
    ["There's the first one, right in the sun. Looks like weather. It's not weather.", "m15go-1n"],
  ] },
  m15Astern: { who: 'awacs', lines: [
    ["It's rolling charges off the stern! Don't sit behind it.", "m15astern-1n"],
  ] },
  m15One: { who: 'awacs', lines: [
    ["That's one. It went over like a door in the wind. The next two split up.", "m15one-1n"],
  ] },
  m15Two: { who: 'awacs', lines: [
    ["One left, one right, both going for the ship. Pick one, and make it quick.", "m15two-1n"],
  ] },
  m15Through: { who: 'awacs', lines: [
    ["One got through. The Morrow's hit. She's not saying anything, which is worse.", "m15through-1n"],
  ] },
  m15Last: { who: 'awacs', lines: [
    ["The last one isn't running, Ember One. It's looking for you.", "m15last-1n"],
  ] },
  m15Run: { who: 'awacs', lines: [
    ["It's had enough of you. It's going for the ship. Stop it!", "m15run-1n"],
  ] },
  m15Done: { who: 'awacs', lines: [
    ["That's all four. Look at that. The sea is putting itself back.", "m15done-1n"],
  ] },
  m15Home: { who: 'awacs', lines: [
    ["Come up out of the spray, Ember One, and come home. The Morrow says you'll want a towel.", "m15home-1n"],
  ] },
  m15Win: { who: 'awacs', lines: [
    ["Nothing left on that slip, and nothing left off it. I think that yard's done. I've said that before.", "m15win-1n"],
  ] },
  d22Behind: { who: 'drover', lines: [
    ["They're behind us now, Ember One. This is as fast as she goes. This is all of it.", "d22behind-1n"],
  ] },
  a23Back: { who: 'awacs', lines: [
    ["It's turning around, Ember One. It's coming right for you! Get down on the water, and let it go over.", "a23back-1n"],
  ] },
  c23Look: { who: 'courier', lines: [
    ["I'm just going back to look. I always go back to look.", "c23look-1n"],
  ] },
  v23Fly: { who: 'evensong', lines: [
    ["See? It's just weather. Keep flying.", "v23fly-1n"],
  ] },
  cPair: { who: 'awacs', lines: [
    ["Two of ours ahead of you with fighters on their tails. Get them off.", "cpair-1a"],
  ] },
  cPairOk: { who: 'awacs', lines: [
    ["They're clear. They'll stick with you for a while.", "cpairok-1n"],
  ] },
  cRaider: { who: 'awacs', lines: [
    ["One bomber, headed for the airfield. Don't let it get there.", "craider-1n"],
  ] },
  cRaiderOff: { who: 'awacs', lines: [
    ["One bomber, heading home. Don't let it get away.", "craideroff-1n"],
  ] },
  cRaiderOk: { who: 'awacs', lines: [
    ["The bomber's down. Good work.", "craiderok-1n"],
  ] },
  cRaiderNo: { who: 'awacs', lines: [
    ["It got through, Ember One. We'll patch up what we can.", "craiderno-1n"],
  ] },
  cCourier: { who: 'awacs', lines: [
    ["One jet, low, running for home with pictures of our field. Catch him.", "ccourier-1a"],
  ] },
  cCourierNo: { who: 'awacs', lines: [
    ["He's gone. Let him go.", "ccourierno-1n"],
  ] },
  cDuel: { who: 'awacs', lines: [
    ["One ace up ahead, all alone. He says he's waiting for you.", "cduel-1n"],
  ] },
  cDuelNo: { who: 'awacs', lines: [
    ["He's leaving. Some other day, then.", "cduelno-1n"],
  ] },
  cShips: { who: 'awacs', lines: [
    ["A small convoy, and nobody flying over it. One cargo ship'll do.", "cships-1n"],
  ] },
  cTwo: { who: 'awacs', lines: [
    ["I've got two calls, Ember One. Take whichever one you want.", "ctwo-1n"],
  ] },
  mSkimmer: { who: 'awacs', lines: [
    ["Something big on the water, Ember One, and it's fast. Come down low to lock it. Stay out of its wake.", "mskimmer-1n"],
  ] },
  w1Home: { who: 'wing', lines: [
    ["Two and Three are out of gas, Ember One. It's all yours. Pretty evening for it.", "w1home-1n"],
  ] },
  a2Field: { who: 'awacs', lines: [
    ["Harrow's shooting, Ember One. They can see them from the runway. It shouldn't have come to that.", "a2field-1n"],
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
    ["The middle one's riding low, and the others are keeping their distance. That's ammo. Don't be near it when it goes.", "a4powder-1n"],
  ] },
  a4Clear: { who: 'awacs', lines: [
    ["It's going! Get clear, get clear!", "a4clear-1n"],
  ] },
  a4Boom: { who: 'awacs', lines: [
    ["I felt that through the floor. I'm four hundred kilometers away.", "a4boom-1n"],
  ] },
  a6Rail: { who: 'awacs', lines: [
    ["Ember One, something's standing up on the south slope, and it's not a tent pole. Burn it before it goes.", "a6rail-1n"],
  ] },
  a6Burnt: { who: 'awacs', lines: [
    ["I saw that from here. So did everybody else, I bet.", "a6burnt-1n"],
  ] },
  a6Away: { who: 'awacs', lines: [
    ["It's up! Low over the sea, headed for Harrow. Catch it if you can.", "a6away-1n"],
  ] },
  a6Caught: { who: 'awacs', lines: [
    ["That was Harrow saying thanks. They were under the tables.", "a6caught-1n"],
  ] },
  a6Gone: { who: 'awacs', lines: [
    ["Harrow got it, on the third try. Leave it to them, and finish yours.", "a6gone-1n"],
  ] },
  a7Cold: { who: 'awacs', lines: [
    ["That's their leader, on his own, and his guns are cold. I think he just wants to look at you. Let him.", "a7cold-1n"],
  ] },
  a7Two: { who: 'awacs', lines: [
    ["And there are the other two, behind you. So he didn't come alone after all.", "a7two-1n"],
  ] },
  e7Bow: { who: 'enemy', lines: [
    ["Good hands. Okay, then. Shall we?", "e7bow-1n"],
  ] },
  e7Shot: { who: 'enemy', lines: [
    ["No manners, huh. Fine by me.", "e7shot-1n"],
  ] },
  d8Engine: { who: 'drover', lines: [
    ["Two lost an engine. He's falling back, and I can't wait for him. Ember One, he's yours.", "d8engine-1n"],
  ] },
  d8Load: { who: 'drover', lines: [
    ["There goes his load. Harrow, those were your tractors. We're sorry about the tractors.", "d8load-1n"],
  ] },
  d8Back: { who: 'drover', lines: [
    ["Two is back in the line, and lighter for it. Thank you, Ember One. He says so too.", "d8back-1a"],
  ] },
  d9Lamp: { who: 'drover', lines: [
    ["That light on the water's my copilot, Ember One. He drew the short straw. Fly right over him and you're through.", "d9lamp-1n"],
  ] },
  d9Over: { who: 'drover', lines: [
    ["He says thanks for the spray. He says some other stuff too.", "d9over-1n"],
  ] },
  cLift: { who: 'awacs', lines: [
    ["One of our transports is coming in with fighters behind it. Stick with it.", "clift-1n"],
  ] },
  cLiftOk: { who: 'awacs', lines: [
    ["It's in. Every one of them got home because of you.", "cliftok-1n"],
  ] },
  cLiftNo: { who: 'awacs', lines: [
    ["We lost the transport. Get the ones who did it.", "cliftno-1n"],
  ] },
  cSwarm: { who: 'awacs', lines: [
    ["A swarm of drones, all headed for the town. Stop as many as you can.", "cswarm-1n"],
  ] },
  cSwarmOk: { who: 'awacs', lines: [
    ["That's all of them. The town'll never even know.", "cswarmok-1n"],
  ] },
  cSwarmNo: { who: 'awacs', lines: [
    ["Too many got through. The harbor's burning.", "cswarmno-1n"],
  ] },
  cSkim: { who: 'awacs', lines: [
    ["A skimmer, running for home. Get down on the water and stop it.", "cskim-1n"],
  ] },
  cCross: { who: 'awacs', lines: [
    ["Nightwharf's crossing right in front of you. Whatever you shoot off it now, it won't have later.", "ccross-1n"],
  ] },
  cCrossOff: { who: 'awacs', lines: [
    ["It's leaving. We'll see it again.", "ccrossoff-1n"],
  ] },
  a10Glow: { who: 'awacs', lines: [
    ["There's blue fire on its masts, Ember One. The storm's found it.", "a10glow-1n"],
  ] },
  a10Dark: { who: 'awacs', lines: [
    ["Lightning got it! Every light's out, and its guns are dead. Go in, now, go in!", "a10dark-1n"],
  ] },
  a10Back: { who: 'awacs', lines: [
    ["Its lights are coming back. So are the guns. Watch yourself.", "a10back-1n"],
  ] },
  d10Home: { who: 'drover', lines: [
    ["Morning, Ember One. A lot of us are only here because of you. We figured somebody should come get you.", "d10home-1n"],
  ] },
  a21Fleet: { who: 'awacs', lines: [
    ["We all went home. Nobody told the rest of their fleet. It went north into the ice, and now it's headed for the Morrow.", "a21fleet-1n"],
  ] },
  a21Down: { who: 'awacs', lines: [
    ["I've got a parachute, going down in the icebergs. And now the fog's got it. Somebody write down the time.", "a21down-1n"],
  ] },
  a22Ice: { who: 'awacs', lines: [
    ["Ember Two's in the water, in the icebergs, with a beacon, one little light, and no patience. And the fog just rolled in.", "a22ice-1n"],
  ] },
  a22Two: { who: 'awacs', lines: [
    ["Two helicopters, off one of their ships, listening to the same beacon. Get there first, Ember One.", "a22two-1n"],
  ] },
  a23Off: { who: 'awacs', lines: [
    ["There it is, down low on the water, going west. One little white light. Get in behind it, nice and easy.", "a23off-1n"],
  ] },
  a23Round: { who: 'awacs', lines: [
    ["Out of the storm, and all the way around Hoarfell, tight under the cliffs. Nobody would've looked for it there.", "a23round-1n"],
  ] },
  a23Sound: { who: 'awacs', lines: [
    ["It's going up the Long Sound, right past the windows of Candle Bay. Watch the walls, Ember One.", "a23sound-1n"],
  ] },
  a23Found: { who: 'awacs', lines: [
    ["So that's where they live. Get some sleep, Ember One. We're going in the first really dark night, with the lights out.", "a23found-1n"],
  ] },
  a25North: { who: 'awacs', lines: [
    ["This is all of it. The Commodore's put up everything that still flies, and it's coming for Candle Bay, because that's where we are.", "a25north-1n"],
  ] },
  w25Stars: { who: 'wing', lines: [
    ["The stars are going out, One. In a row.", "w25stars-1a"],
  ] },
  a25What: { who: 'awacs', lines: [
    ["Ember One, what am I looking at? It's behind the lights. It's... no. That can't all be one thing.", "a25what-1n"],
  ] },
  v25Night: { who: 'evensong', lines: [
    ["That's the Long Night. They told me she was never finished.", "v25night-1n"],
  ] },
  a25Decks: { who: 'awacs', lines: [
    ["She's a thousand meters long. The guns hang along her keel. Start there, and keep moving.", "a25decks-1n"],
  ] },
  a25Engines: { who: 'awacs', lines: [
    ["Her guns are burning, and she hasn't even turned her head. The engines, Ember One.", "a25engines-1n"],
  ] },
  c25No: { who: 'commodore', lines: [
    ["There's no home in that direction, Evensong. There never was. Hold your course.", "c25no-1n"],
  ] },
  a25Heart: { who: 'awacs', lines: [
    ["Her side's open. I can see her ribs, and a light behind them. That's her heart.", "a25heart-1n"],
  ] },
  a25Fall: { who: 'awacs', lines: [
    ["All her lights are out. She's coming down. Get out from under her!", "a25fall-1n"],
  ] },
  v25Heading: { who: 'evensong', lines: [
    ["Two four zero, old friend. Deep water, and nobody under you. I'll stay on the line.", "v25heading-1n"],
  ] },
  v25Sea: { who: 'evensong', lines: [
    ["He held her nose up until she was past the last boat. He didn't have to do that.", "v25sea-1n"],
  ] },
  a25Papers: { who: 'awacs', lines: [
    ["The boats are out, picking up his people. One of them brought in a whole chest of papers, and none of it's his.", "a25papers-1n"],
  ] },
  a25Deck: { who: 'awacs', lines: [
    ["The Morrow can see all of you. The coffee's on, and there's a cat on the deck. Watch out for the cat.", "a25deck-1n"],
  ] },
  a26Brief1: { who: 'awacs', lines: [
    ["Somebody up on the glacier hears every flight we make. Three listening posts, Ember One, under nets and a whole lot of snow.", "a26brief1-1n"],
  ] },
  v26Brief2: { who: 'evensong', lines: [
    ["They sit in the dark and listen, and they're not allowed to light a stove. They all light a stove. Look for the smoke.", "v26brief2-1n"],
  ] },
  a26Brief3: { who: 'awacs', lines: [
    ["Till those three are deaf, nobody follows anybody anywhere. Go find them. Fly quiet.", "a26brief3-1n"],
  ] },
  a26Go: { who: 'awacs', lines: [
    ["There's nothing on my screen up there, and there never was. This one's for your eyes, Ember One.", "a26go-1n"],
  ] },
  v26Breath: { who: 'evensong', lines: [
    ["Smoke goes straight up. Snow goes with the wind. It took me a winter to see the difference.", "v26breath-1a"],
  ] },
  a26There: { who: 'awacs', lines: [
    ["The snow came off it! There it is. Come around, and take it out.", "a26there-1n"],
  ] },
  a26Heard: { who: 'awacs', lines: [
    ["They heard that, Ember One. So did I. A patrol's turning your way.", "a26heard-1n"],
  ] },
  a26One: { who: 'awacs', lines: [
    ["One of them's gone quiet. Two more.", "a26one-1n"],
  ] },
  a26Two: { who: 'awacs', lines: [
    ["That's two. The last one knows it's the last one.", "a26two-1n"],
  ] },
  a26Quiet: { who: 'awacs', lines: [
    ["Three. Nobody's listening now. Make all the noise you want.", "a26quiet-1n"],
  ] },
  e26Blind: { who: 'enemy', lines: [
    ["The posts aren't answering. All patrols, get to the glacier. All of you!", "e26blind-1n"],
  ] },
  v26Tern: { who: 'evensong', lines: [
    ["I told the patrol it was just a snow slide. They looked out the window.", "v26tern-1n"],
  ] },
  a26Home: { who: 'awacs', lines: [
    ["Come home while it's still snowing, Ember One. It hides you too.", "a26home-1n"],
  ] },
  a26Win: { who: 'awacs', lines: [
    ["Quiet, finally. I forgot what that sounds like. Nice work, Ember One.", "a26win-1n"],
  ] },
  a27Brief1: { who: 'awacs', lines: [
    ["Six ships, Ember One, bringing that harbor under the cliff everything it's waiting for. And the north coast is frozen shut.", "a27brief1-1n"],
  ] },
  a27Brief2: { who: 'awacs', lines: [
    ["The first one's an icebreaker, and the other five live in the water she opens up. Stop her, and they all stop.", "a27brief2-1n"],
  ] },
  v27Brief3: { who: 'evensong', lines: [
    ["There are four hundred people on those ships. The ice won't hurt them. It'll just keep them.", "v27brief3-1n"],
  ] },
  a27Go: { who: 'awacs', lines: [
    ["Leave the five alone. I know, they're shooting at you. Only the first one matters.", "a27go-1n"],
  ] },
  a27Stern: { who: 'awacs', lines: [
    ["She's built to push, so all her armor's up front. Go in from behind.", "a27stern-1n"],
  ] },
  v27Crew: { who: 'evensong', lines: [
    ["Her captain's already put his crew in the boats. He's just being stubborn now.", "v27crew-1n"],
  ] },
  a27Late: { who: 'awacs', lines: [
    ["I can see open water in front of her. So can she. Hurry, Ember One.", "a27late-1a"],
  ] },
  a27Stopped: { who: 'awacs', lines: [
    ["She's stopped. Now watch the ice, Ember One. It's been waiting all morning.", "a27stopped-1n"],
  ] },
  e27Walk: { who: 'enemy', lines: [
    ["This is the second ship. We're stuck. The cook went for a walk.", "e27walk-1n"],
  ] },
  v27Tea: { who: 'evensong', lines: [
    ["All five, stuck fast in the ice. They're making coffee. I can hear it from here.", "v27tea-1n"],
  ] },
  a27Home: { who: 'awacs', lines: [
    ["They're stuck there till spring. Come home, Ember One. We've got a stove too.", "a27home-1n"],
  ] },
  a27Win: { who: 'awacs', lines: [
    ["Five ships stopped, and you only shot at one. That's my kind of math.", "a27win-1n"],
  ] },
  a28Brief1: { who: 'awacs', lines: [
    ["The little town in the Long Sound's got seven boats out tonight, Ember One, and somebody told the Commodore whose fish we're eating.", "a28brief1-1n"],
  ] },
  d28Brief2: { who: 'drover', lines: [
    ["Drover One, tied up at the dock. They won't put the lamps out till the last boat's in. They never have.", "d28brief2-1n"],
  ] },
  a28Brief3: { who: 'awacs', lines: [
    ["So the lamps stay lit, and everybody can see them. And I mean everybody. Hold the sky, Ember One.", "a28brief3-1n"],
  ] },
  a28Go: { who: 'awacs', lines: [
    ["There they are, one light each, coming up the Sound. They don't go any faster than that. I asked.", "a28go-1n"],
  ] },
  d28Lamps: { who: 'drover', lines: [
    ["They steer by the lamps, Ember One. If the dock goes dark, the boats stop where they are.", "d28lamps-1n"],
  ] },
  v28Why: { who: 'evensong', lines: [
    ["I told my flights it's just a fishing town. Two of them asked me what kind of fish.", "v28why-1n"],
  ] },
  d28Dark: { who: 'drover', lines: [
    ["The lamps are out! Give us a second. There's a kid up a ladder with a lantern.", "d28dark-1n"],
  ] },
  d28Lost: { who: 'drover', lines: [
    ["One of the lights on the water went out. We're sending a boat out to look.", "d28lost-1n"],
  ] },
  d28Lost2: { who: 'drover', lines: [
    ["Another one. There are people on this dock counting, Ember One.", "d28lost2-1n"],
  ] },
  d28One: { who: 'drover', lines: [
    ["That's six of them tied up. There's one light still out there. It's not moving much.", "d28one-1n"],
  ] },
  d28Engine: { who: 'drover', lines: [
    ["She's got a bad engine, and he's hitting it with a hammer. Keep them off him.", "d28engine-1n"],
  ] },
  d28Runs: { who: 'drover', lines: [
    ["It runs! He says it was the hammer. Bring her in, Ember One.", "d28runs-1a"],
  ] },
  d28All: { who: 'drover', lines: [
    ["That's all of them. Now look down, Ember One. They're putting out the lamps for you.", "d28all-1n"],
  ] },
  a28Home: { who: 'awacs', lines: [
    ["Every light in that town just went out, one after another. I've never been so glad to see the dark.", "a28home-1n"],
  ] },
  a28Win: { who: 'awacs', lines: [
    ["There's a box of fish on the deck with your number on it. Don't ask me how.", "a28win-1n"],
  ] },
  a29Brief1: { who: 'awacs', lines: [
    ["He's got one boat left, Ember One, in a cave behind the ice at the top of the Long Sound. She leaves this morning.", "a29brief1-1n"],
  ] },
  v29Brief2: { who: 'evensong', lines: [
    ["You can't shoot into it. I've seen it. But the ice over the door's just leaning there.", "v29brief2-1n"],
  ] },
  a29Brief3: { who: 'awacs', lines: [
    ["Three slabs. Hit them, and let the glacier shut the door. And then climb, because it's not going to wait for you.", "a29brief3-1n"],
  ] },
  a29Go: { who: 'awacs', lines: [
    ["Up the Sound, and stay between the walls. The ice is at the far end. You can't miss it.", "a29go-1n"],
  ] },
  v29Boat: { who: 'evensong', lines: [
    ["They cast off the first line. She's slow to turn in there. You've got a little time.", "v29boat-1n"],
  ] },
  a29Front: { who: 'awacs', lines: [
    ["That's the front of the glacier. Sixty meters of it, and none of it's in a good mood.", "a29front-1n"],
  ] },
  a29One: { who: 'awacs', lines: [
    ["There goes the first! Look at that. No, don't look at that. Climb!", "a29one-1n"],
  ] },
  v29Two: { who: 'evensong', lines: [
    ["Two. I can hear it cracking over their radio. They're running up the steps, all of them.", "v29two-1n"],
  ] },
  v29Late: { who: 'evensong', lines: [
    ["Her bow's out of the cave, Ember One. Now would be good.", "v29late-1n"],
  ] },
  a29Shut: { who: 'awacs', lines: [
    ["The door's shut. It'll open again in about four hundred years.", "a29shut-1n"],
  ] },
  c29Boat: { who: 'commodore', lines: [
    ["That was my last boat. She had a name, Ember One. You could've asked.", "c29boat-1n"],
  ] },
  v29Ask: { who: 'evensong', lines: [
    ["She was called Patience. He's got none left now.", "v29ask-1n"],
  ] },
  a29Home: { who: 'awacs', lines: [
    ["Come home over the snow. The Sound is full of ice, and most of it's still moving.", "a29home-1n"],
  ] },
  a29Win: { who: 'awacs', lines: [
    ["No ships, no boats, no harbor. All he's got left is his planes. That's what worries me.", "a29win-1n"],
  ] },
  a30Brief1: { who: 'awacs', lines: [
    ["There's a village on the west side, Ember One, called Thole, with one road out. His last guns are dug in above the road.", "a30brief1-1n"],
  ] },
  v30Brief2: { who: 'evensong', lines: [
    ["They're under the rock. Bombs, missiles, nothing gets in there. I was there when they tried.", "v30brief2-1n"],
  ] },
  a30Brief3: { who: 'awacs', lines: [
    ["But there's a whole winter of snow hanging over the edge above them. Not over all of it, though. One piece hangs over the village.", "a30brief3-1n"],
  ] },
  a30Go: { who: 'awacs', lines: [
    ["Climb, Ember One. What you want's at the top of the wall, not the bottom.", "a30go-1n"],
  ] },
  v30Rock: { who: 'evensong', lines: [
    ["North, middle, south: three batteries. The fourth piece of snow's over the church. They ring the bell really softly.", "v30rock-1n"],
  ] },
  d30Off: { who: 'drover', lines: [
    ["Drover One here. They gave me a truck. We're leaving now, before the soup freezes.", "d30off-1n"],
  ] },
  a30One: { who: 'awacs', lines: [
    ["That was a winter, all at once. One battery gone. Two more.", "a30one-1a"],
  ] },
  v30Two: { who: 'evensong', lines: [
    ["Two. The third one stopped shooting to look up.", "v30two-1n"],
  ] },
  d30Lorry: { who: 'drover', lines: [
    ["We lost a truck! The driver's on mine. Do something about those guns!", "d30lorry-1n"],
  ] },
  a30Lost: { who: 'awacs', lines: [
    ["Another truck. They can't turn around on that road, Ember One. They can only keep going.", "a30lost-1n"],
  ] },
  d30Open: { who: 'drover', lines: [
    ["The road's open! It's white, but it's open. Step on it, everybody.", "d30open-1n"],
  ] },
  v30Told: { who: 'evensong', lines: [
    ["He sent planes for the trucks. I told them it was soup. Some of them turned around.", "v30told-1n"],
  ] },
  d30Through: { who: 'drover', lines: [
    ["All in. I've never been that slow or that scared. Give me back my plane.", "d30through-1n"],
  ] },
  a30Home: { who: 'awacs', lines: [
    ["Thole's ringing its bell, Ember One. Loud. I think that's for you.", "a30home-1n"],
  ] },
  a30Win: { who: 'awacs', lines: [
    ["That was the last thing he had on the ground. Tomorrow it'll be the sky.", "a30win-1n"],
  ] },
  a31Brief1: { who: 'awacs', lines: [
    ["The Charter pays for its fleets with oil, Ember One, and the oil goes out at Kettle Point.", "a31brief1-1a"],
  ] },
  v31Brief2: { who: 'evensong', lines: [
    ["Nine guns around one harbor. They've never been shot at before. They'll be eager.", "v31brief2-1n"],
  ] },
  a31Brief3: { who: 'awacs', lines: [
    ["Clear the sky, then the guns. There might be somebody else out there. Try not to hit them.", "a31brief3-1n"],
  ] },
  a31Go: { who: 'awacs', lines: [
    ["Morning, Ember One. Desert ahead, drones over it. Go knock.", "a31go-1n"],
  ] },
  v31Count: { who: 'evensong', lines: [
    ["They're counting you on the radio. So far they're up to one.", "v31count-1n"],
  ] },
  q31One: { who: 'quartermaster', lines: [
    ["One plane. Put it under breakages, please.", "q31one-1n"],
  ] },
  v31Two: { who: 'evensong', lines: [
    ["Two more, on your right. Somebody signed for them.", "v31two-1n"],
  ] },
  a31Sky: { who: 'awacs', lines: [
    ["The sky's ours. Now the guns, from the outside in.", "a31sky-1n"],
  ] },
  a31Who: { who: 'awacs', lines: [
    ["Three planes, really low, really slow. They're not ours. They're not theirs either. Hold your fire.", "a31who-1n"],
  ] },
  t31Hello: { who: 'tamarisk', lines: [
    ["Morning! Tamarisk, from inland. We heard a noise. Is this a private party?", "t31hello-1n"],
  ] },
  t31Lamps: { who: 'tamarisk', lines: [
    ["Lights on, kids. Let them see us. They've never hit anything they could see.", "t31lamps-1n"],
  ] },
  w31Mad: { who: 'wing', lines: [
    ["She's got her landing lights on. Over nine guns. In that.", "w31mad-1n"],
  ] },
  a31Guns: { who: 'awacs', lines: [
    ["Kettle Point has gone quiet. Somebody down there's waving a shirt.", "a31guns-1n"],
  ] },
  v31Five: { who: 'evensong', lines: [
    ["Five from the Saltglass. The guy who sent them asked for receipts.", "v31five-1n"],
  ] },
  t31Stay: { who: 'tamarisk', lines: [
    ["We'll stay and watch. My plane's older than you are, dear. She doesn't like to be rushed.", "t31stay-1n"],
  ] },
  q31Six: { who: 'quartermaster', lines: [
    ["That's eleven. I'd budgeted for four.", "q31six-1n"],
  ] },
  a31Shore: { who: 'awacs', lines: [
    ["That's the shore. Nice flying, Ember One. You too, whoever you are.", "a31shore-1n"],
  ] },
  t31Name: { who: 'tamarisk', lines: [
    ["Tamarisk Lead. Those are our wells they're selling, see. We'd like them back.", "t31name-1n"],
  ] },
  a31Home: { who: 'awacs', lines: [
    ["She says there's tea at Fort Tamar. I've put it in the log.", "a31home-1n"],
  ] },
  a31Win: { who: 'awacs', lines: [
    ["We've got a harbor, and three friends with one good engine between them. Get some sleep, Ember One.", "a31win-1n"],
  ] },
  a32Brief1: { who: 'awacs', lines: [
    ["Ninewells. Nine derricks, and guns in between. We want the guns gone and the derricks not.", "a32brief1-1n"],
  ] },
  t32Brief2: { who: 'tamarisk', lines: [
    ["My grandmother dug the first one looking for water. She was so mad.", "t32brief2-1n"],
  ] },
  v32Brief3: { who: 'evensong', lines: [
    ["If they lose the field, their orders are in a sealed envelope. I don't like the envelope.", "v32brief3-1n"],
  ] },
  a32Go: { who: 'awacs', lines: [
    ["Noon, and nowhere to hide. Watch the derricks, Ember One. They're not ours to break.", "a32go-1n"],
  ] },
  t32Mine: { who: 'tamarisk', lines: [
    ["The one on the left's Agnes. If you hit Agnes I'm going to hear about it.", "t32mine-1n"],
  ] },
  q32Loss: { who: 'quartermaster', lines: [
    ["Three positions lost. The wells are still an asset. For now.", "q32loss-1n"],
  ] },
  v32Off: { who: 'evensong', lines: [
    ["He opened the envelope. The field's getting written off. He means burned.", "v32off-1n"],
  ] },
  q32Burn: { who: 'quartermaster', lines: [
    ["If they're not ours, they're nobody's. Send the trucks around. Two at a time, please.", "q32burn-1n"],
  ] },
  a32Lorries: { who: 'awacs', lines: [
    ["Trucks, headed for the wells. Stop them on the way, not when they get there.", "a32lorries-1n"],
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
    ["Please. There aren't that many of them.", "t32three-1n"],
  ] },
  v32Count: { who: 'evensong', lines: [
    ["He's asking for a list of what's still standing. He's not going to enjoy it.", "v32count-1n"],
  ] },
  a32Stopped: { who: 'awacs', lines: [
    ["That was the last truck. Leave the drivers. They're walking home, and it's a long way.", "a32stopped-1n"],
  ] },
  t32Count: { who: 'tamarisk', lines: [
    ["Tamarisk, overhead. We've come to count. Don't mind us.", "t32count-1n"],
  ] },
  v32Hunt: { who: 'evensong', lines: [
    ["Fighters, going for the three old ones. He wants something back for his money.", "v32hunt-1n"],
  ] },
  t32Hit: { who: 'tamarisk', lines: [
    ["Something fell off. No, it's fine. We've been meaning to take that off.", "t32hit-1n"],
  ] },
  t32Down: { who: 'tamarisk', lines: [
    ["One of mine is down. He's waving. He's telling me it was the engine.", "t32down-1n"],
  ] },
  t32Nine: { who: 'tamarisk', lines: [
    ["Nine. All nine! Nobody told me you were careful.", "t32nine-1a"],
  ] },
  t32Tally: { who: 'tamarisk', lines: [
    ["We counted twice. It'll do. A burned well's just a well with a bad temper.", "t32tally-1n"],
  ] },
  a32Win: { who: 'awacs', lines: [
    ["Ninewells is under new management, Ember One. The old management.", "a32win-1a"],
  ] },
  a33Brief1: { who: 'awacs', lines: [
    ["There's a sandstorm crossing north of Cairn Ridge, Ember One. And there's a column inside it.", "a33brief1-1n"],
  ] },
  v33Brief2: { who: 'evensong', lines: [
    ["They think nobody can see them. Nobody can. But they talk, and I can hear.", "v33brief2-1a"],
  ] },
  t33Brief3: { who: 'tamarisk', lines: [
    ["Don't stay in it long, dear. It gets into everything. I found some in my tea in the spring.", "t33brief3-1n"],
  ] },
  a33Go: { who: 'awacs', lines: [
    ["That brown wall's your road. Fort Tamar's at the other end of it. Don't let them get there.", "a33go-1n"],
  ] },
  v33Ear: { who: 'evensong', lines: [
    ["I've got them. Eleven engines, one of them unhappy. I'll tell you where, as often as I can.", "v33ear-1n"],
  ] },
  a33Lamps: { who: 'awacs', lines: [
    ["Lights! Stop the trucks. The guns are just there to ruin your morning.", "a33lamps-1n"],
  ] },
  a33Choke: { who: 'awacs', lines: [
    ["Your engine is choking! Out of the dust, up, now!", "a33choke-1a"],
  ] },
  q33Storm: { who: 'quartermaster', lines: [
    ["Weather isn't a cost I believe in. Keep driving.", "q33storm-1n"],
  ] },
  t33One: { who: 'tamarisk', lines: [
    ["One! I heard that from here. So did the goats.", "t33one-1a"],
  ] },
  v33Half: { who: 'evensong', lines: [
    ["They figured out somebody can see them. They're driving faster, and farther apart.", "v33half-1n"],
  ] },
  w33Gun: { who: 'wing', lines: [
    ["That one had a gun on it. Had.", "w33gun-1a"],
  ] },
  a33Through: { who: 'awacs', lines: [
    ["One's through. Tamar's hiding what it can.", "a33through-1n"],
  ] },
  a33Last: { who: 'awacs', lines: [
    ["One more gets through and the town burns, Ember One.", "a33last-1n"],
  ] },
  a33Stopped: { who: 'awacs', lines: [
    ["That's all of them. The storm can have the rest.", "a33stopped-1n"],
  ] },
  v33Wait: { who: 'evensong', lines: [
    ["Two fighters have been waiting where the dust ends. They were told it was too dangerous to go in.", "v33wait-1a"],
  ] },
  a33Win: { who: 'awacs', lines: [
    ["Tamar wants to thank you, Ember One. They're sending a goat. I've said no twice.", "a33win-1n"],
  ] },
  a34Brief1: { who: 'awacs', lines: [
    ["The radar on Cairn Ridge has watched every flight we've made. But it can't see into the Red Stair.", "a34brief1-1n"],
  ] },
  t34Brief2: { who: 'tamarisk', lines: [
    ["My husband couldn't either. That's why we got married at the bottom of it. Follow me, and do what I do.", "t34brief2-1n"],
  ] },
  v34Brief3: { who: 'evensong', lines: [
    ["There are two more things in that canyon, with rotors. They fly it every hour, because he's got it on a list.", "v34brief3-1n"],
  ] },
  a34Go: { who: 'awacs', lines: [
    ["Below the rim, Ember One, and stay there. She goes first.", "a34go-1a"],
  ] },
  t34Follow: { who: 'tamarisk', lines: [
    ["Tamarisk Lead. That's me in front, the slow one. Left, then right, then breathe.", "t34follow-1n"],
  ] },
  t34Bottle: { who: 'tamarisk', lines: [
    ["This bit is called the Bottle. You'll see why. Everybody sees why.", "t34bottle-1n"],
  ] },
  t34Arch: { who: 'tamarisk', lines: [
    ["The arch, dear. Under it, not over. Over it they shoot.", "t34arch-1a"],
  ] },
  w34Arch: { who: 'wing', lines: [
    ["Under it. For the record, I'm watching this from a safe height.", "w34arch-1n"],
  ] },
  t34Alone: { who: 'tamarisk', lines: [
    ["This is as far as I go. My wings are wider than yours. Watch the last bend, it moves.", "t34alone-1n"],
  ] },
  v34Heli: { who: 'evensong', lines: [
    ["The two with rotors are ahead of you, around the next bend. They haven't looked up yet.", "v34heli-1n"],
  ] },
  a34Seen: { who: 'awacs', lines: [
    ["They've seen you! Get down below the rim!", "a34seen-1n"],
  ] },
  a34High: { who: 'awacs', lines: [
    ["Too high. Get down between the walls.", "a34high-1a"],
  ] },
  a34Head: { who: 'awacs', lines: [
    ["That's the head of it. Left, over the top, and there it is.", "a34head-1n"],
  ] },
  v34See: { who: 'evensong', lines: [
    ["They can see you now. I can hear them all saying so at once.", "v34see-1n"],
  ] },
  a34Blind: { who: 'awacs', lines: [
    ["Cairn Ridge is dark. Every map he's got just went blank.", "a34blind-1n"],
  ] },
  q34Blind: { who: 'quartermaster', lines: [
    ["I seem to have lost a mountain. Could somebody check on the mountain?", "q34blind-1n"],
  ] },
  t34Tea: { who: 'tamarisk', lines: [
    ["That's Tamar, with the palm trees. Wiggle something when you go over. They've been up since four.", "t34tea-1n"],
  ] },
  a34Win: { who: 'awacs', lines: [
    ["Nobody's flown that since she did, Ember One. She says you were late at the Bottle.", "a34win-1n"],
  ] },
  a35Brief1: { who: 'awacs', lines: [
    ["Four aces are flying from the Saltglass. They call themselves the Auditors. He's proud of them.", "a35brief1-1n"],
  ] },
  v35Brief2: { who: 'evensong', lines: [
    ["It's noon there. The salt makes two planes out of one. They know it, and they stay low.", "v35brief2-1n"],
  ] },
  t35Brief3: { who: 'tamarisk', lines: [
    ["I shot at myself out there once. Missed, thank goodness. Climb, if you're not sure.", "t35brief3-1n"],
  ] },
  a35Go: { who: 'awacs', lines: [
    ["I've got four on the screen, Ember One. I don't believe two of them.", "a35go-1n"],
  ] },
  v35Tone: { who: 'evensong', lines: [
    ["A real one kicks up dust. The other one's just weather with good manners.", "v35tone-1n"],
  ] },
  v35Heat: { who: 'evensong', lines: [
    ["There's nobody in that one. Try the one next to it.", "v35heat-1n"],
  ] },
  w35Miss: { who: 'wing', lines: [
    ["I saw that. You hit it beautifully. There was nothing there.", "w35miss-1a"],
  ] },
  a35High: { who: 'awacs', lines: [
    ["That's it. Up there they come one at a time.", "a35high-1n"],
  ] },
  v35One: { who: 'evensong', lines: [
    ["That one was real. He says so himself, from his parachute.", "v35one-1a"],
  ] },
  v35Two: { who: 'evensong', lines: [
    ["Two of the four. The other two aren't having fun anymore.", "v35two-1n"],
  ] },
  q35Two: { who: 'quartermaster', lines: [
    ["Auditors Three and Four. The account's open. Go close it.", "q35two-1n"],
  ] },
  t35Up: { who: 'tamarisk', lines: [
    ["Six of them now? Oh, boy. Don't count, dear. Look at the ground under them.", "t35up-1n"],
  ] },
  q35One: { who: 'quartermaster', lines: [
    ["Three. That was three. I only insured two.", "q35one-1n"],
  ] },
  a35Win: { who: 'awacs', lines: [
    ["Four real ones. I checked, Ember One. I checked twice.", "a35win-1n"],
  ] },
  a36Brief1: { who: 'awacs', lines: [
    ["Five trucks are crossing the Long Dunes tonight, for water and spare parts. They'd like some company.", "a36brief1-1n"],
  ] },
  t36Brief2: { who: 'tamarisk', lines: [
    ["I'm in the first one. My aircraft is in the second. She doesn't travel well as a passenger.", "t36brief2-1n"],
  ] },
  v36Brief3: { who: 'evensong', lines: [
    ["He knows. Whatever he sends'll be waiting behind the ridges. Sand can't hide its own dust.", "v36brief3-1n"],
  ] },
  a36Go: { who: 'awacs', lines: [
    ["Five lights in a row, Ember One. Keep it at five.", "a36go-1n"],
  ] },
  t36Drive: { who: 'tamarisk', lines: [
    ["I haven't driven one of these in years. Which one's the brake? No, don't tell me.", "t36drive-1n"],
  ] },
  t36Dust: { who: 'tamarisk', lines: [
    ["Dust! Behind the ridge! That's not ours, we're over here!", "t36dust-1n"],
  ] },
  w36Right: { who: 'wing', lines: [
    ["Something behind the dunes, right of the trucks.", "w36right-1n"],
  ] },
  v36Left: { who: 'evensong', lines: [
    ["Engines on the left of them. They've just been told to go.", "v36left-1n"],
  ] },
  v36Both: { who: 'evensong', lines: [
    ["From here on it's both sides. He paid for both sides.", "v36both-1n"],
  ] },
  t36Kettle: { who: 'tamarisk', lines: [
    ["We're still here. The kitchen lost a kettle. People are upset.", "t36kettle-1n"],
  ] },
  t36Hit: { who: 'tamarisk', lines: [
    ["They're shooting holes in my door. I liked that door.", "t36hit-1n"],
  ] },
  t36Walk: { who: 'tamarisk', lines: [
    ["That was my truck. I'm all right. I'm in the third one now, and they're letting me drive.", "t36walk-1n"],
  ] },
  t36Plane: { who: 'tamarisk', lines: [
    ["Not that one. Oh, not that one. Thirty years.", "t36plane-1a"],
  ] },
  a36Lost: { who: 'awacs', lines: [
    ["We lost a truck. The crew's on the next one.", "a36lost-1n"],
  ] },
  a36OneLeft: { who: 'awacs', lines: [
    ["One left, Ember One. One's still a caravan.", "a36oneleft-1n"],
  ] },
  q36Cars: { who: 'quartermaster', lines: [
    ["I sent those out with full tanks. Were they at least empty when they burned?", "q36cars-1a"],
  ] },
  q36Last: { who: 'quartermaster', lines: [
    ["Everything that's still got wheels, please. And then we'll see.", "q36last-1n"],
  ] },
  v36Ace: { who: 'evensong', lines: [
    ["One of his good ones, out of the sun. He gets paid by the truck.", "v36ace-1n"],
  ] },
  t36Smell: { who: 'tamarisk', lines: [
    ["Do you smell that? No, of course you don't. Water. We're nearly there.", "t36smell-1n"],
  ] },
  a36Win: { who: 'awacs', lines: [
    ["They're at the wells, Ember One. Somebody's singing on an open radio. I don't have the heart to stop it.", "a36win-1n"],
  ] },
  a37Brief1: { who: 'awacs', lines: [
    ["The Quartermaster sends his payroll by hand. One courier, one bag, through the Organ, every morning at five.", "a37brief1-1a"],
  ] },
  v37Brief2: { who: 'evensong', lines: [
    ["The bag says who got paid, and for what. I've wanted to read it for two years.", "v37brief2-1n"],
  ] },
  t37Brief3: { who: 'tamarisk', lines: [
    ["There are forty rocks. I know all of them by name. He just knows the way between them.", "t37brief3-1n"],
  ] },
  a37Go: { who: 'awacs', lines: [
    ["There he is, low, between the pillars. He goes around and around. You cut across.", "a37go-1n"],
  ] },
  t37Left: { who: 'tamarisk', lines: [
    ["Left of the tall one, right of the fat one. No, dear. The other fat one.", "t37left-1a"],
  ] },
  q37Bill: { who: 'quartermaster', lines: [
    ["My courier says he's got holes. Tell him the bag's worth more than the plane.", "q37bill-1n"],
  ] },
  v37Soon: { who: 'evensong', lines: [
    ["He's been told to come home. He'll leave the rocks any minute.", "v37soon-1n"],
  ] },
  c37Take: { who: 'courier', lines: [
    ["Enough! Take it! It's only paper! I just carry it!", "c37take-1n"],
  ] },
  v37Bag: { who: 'evensong', lines: [
    ["He threw it out. Let him go. He's twenty, and he just lost his job.", "v37bag-1n"],
  ] },
  t37Down: { who: 'tamarisk', lines: [
    ["I see it. I'm going to go get it. Keep the noise down up there.", "t37down-1n"],
  ] },
  t37Sat: { who: 'tamarisk', lines: [
    ["Down. Forty seconds, if the engines start. They usually do.", "t37sat-1a"],
  ] },
  t37Hit: { who: 'tamarisk', lines: [
    ["Somebody's shooting at my grandchildren's inheritance!", "t37hit-1n"],
  ] },
  t37Knot: { who: 'tamarisk', lines: [
    ["Whoever tied this bag was a sailor. Don't rush me.", "t37knot-1n"],
  ] },
  t37Up: { who: 'tamarisk', lines: [
    ["Up, with the bag. It's heavy. That's a lot of pay for so little work.", "t37up-1n"],
  ] },
  a37Win: { who: 'awacs', lines: [
    ["Evensong's got the bag, Ember One. She stopped talking. I've never known her to stop.", "a37win-1n"],
  ] },
  a38Brief1: { who: 'awacs', lines: [
    ["Tonight he wants to punish Fort Tamar, Ember One. For the wells, I think. Or for the goat.", "a38brief1-1n"],
  ] },
  t38Brief2: { who: 'tamarisk', lines: [
    ["We put out every lamp. We've got forty flares and a cousin who used to do weddings.", "t38brief2-1n"],
  ] },
  v38Brief3: { who: 'evensong', lines: [
    ["Bombers from one side, choppers from the other, at the exact same minute. He's proud of that minute.", "v38brief3-1n"],
  ] },
  a38Go: { who: 'awacs', lines: [
    ["You won't see them, and you can't lock what you can't see. Watch for the flares.", "a38go-1n"],
  ] },
  t38Flare: { who: 'tamarisk', lines: [
    ["That's my cousin, on the wall. Whatever's under his flares isn't one of ours.", "t38flare-1n"],
  ] },
  w38Light: { who: 'wing', lines: [
    ["I can see that from here. It's like a wedding that went wrong.", "w38light-1n"],
  ] },
  a38Hit: { who: 'awacs', lines: [
    ["That was the town. They hit the town.", "a38hit-1n"],
  ] },
  t38Hit: { who: 'tamarisk', lines: [
    ["That was the baker's. He's out. He's really mad.", "t38hit-1n"],
  ] },
  a38Hit2: { who: 'awacs', lines: [
    ["Another one down in the streets, Ember One.", "a38hit2-1a"],
  ] },
  t38Hit2: { who: 'tamarisk', lines: [
    ["We're putting it out with the good water. Keep going, dear.", "t38hit2-1n"],
  ] },
  a38Last: { who: 'awacs', lines: [
    ["Tamar can't take another one. Not one.", "a38last-1n"],
  ] },
  v38First: { who: 'evensong', lines: [
    ["That was the first of them. He's moving his minute hand.", "v38first-1n"],
  ] },
  v38Two: { who: 'evensong', lines: [
    ["Both sides at once now. The close one's the one that matters.", "v38two-1n"],
  ] },
  q38List: { who: 'quartermaster', lines: [
    ["Is the market still standing? I've got it down as gone. Fix one or the other, please.", "q38list-1n"],
  ] },
  t38Bells: { who: 'tamarisk', lines: [
    ["Somebody's ringing the bell. We don't have a bell. I don't know what that is.", "t38bells-1n"],
  ] },
  a38Lasts: { who: 'awacs', lines: [
    ["This is the last of them, and it's most of them. Hold on, Tamar.", "a38lasts-1n"],
  ] },
  t38Roof: { who: 'tamarisk', lines: [
    ["The kids are counting your engines from the cellar. They say you're the loud one.", "t38roof-1n"],
  ] },
  a38Win: { who: 'awacs', lines: [
    ["It's getting light. Tamar's still there, Ember One. I can hear a rooster, and an argument.", "a38win-1n"],
  ] },
  a39Brief1: { who: 'awacs', lines: [
    ["It's called Old Patience. It's as long as a street and it's walking to Fort Tamar. He started it up before he left.", "a39brief1-1n"],
  ] },
  t39Brief2: { who: 'tamarisk', lines: [
    ["My brother cooked on it for a year. It's got sixteen tracks, two cranes, and one gun he wouldn't talk about.", "t39brief2-1n"],
  ] },
  v39Brief3: { who: 'evensong', lines: [
    ["I asked him how you stop it. He looked it up. There's no entry.", "v39brief3-1n"],
  ] },
  a39Go: { who: 'awacs', lines: [
    ["Ember One, that's not a hill. That's her. Guns and cranes first. The cranes fix what you break.", "a39go-1n"],
  ] },
  t39Kitchen: { who: 'tamarisk', lines: [
    ["The kitchen is on the left, behind the chimney. Leave them the kitchen if you can.", "t39kitchen-1a"],
  ] },
  q39Hour: { who: 'quartermaster', lines: [
    ["They want me to say I can't call her back. I only ever paid for the starting.", "q39hour-1n"],
  ] },
  t39Again: { who: 'tamarisk', lines: [
    ["Look at that. They hung it back up! That's my brother's crane.", "t39again-1n"],
  ] },
  e39Way: { who: 'enemy', lines: [
    ["This is Old Patience. You're in our way. We can't turn, and we can't stop. We're really sorry.", "e39way-1n"],
  ] },
  e39Stop: { who: 'enemy', lines: [
    ["Does anybody know how to stop her? Anybody? Please?", "e39stop-1n"],
  ] },
  t39Crane: { who: 'tamarisk', lines: [
    ["There goes the crane. He'll be sad. He loved that crane.", "t39crane-1n"],
  ] },
  v39Cranes: { who: 'evensong', lines: [
    ["Guns and cranes. Whatever falls off her now stays off. Somebody on board just said so, with feeling.", "v39cranes-1n"],
  ] },
  a39Gun: { who: 'awacs', lines: [
    ["Her main gun! Get out of its line, Ember One! Get behind her!", "a39gun-1a"],
  ] },
  a39Gun2: { who: 'awacs', lines: [
    ["The gun again! Off that line!", "a39gun2-1a"],
  ] },
  a39Burn: { who: 'awacs', lines: [
    ["You're on fire, Ember One. She's got to cool down now. Make it count.", "a39burn-1n"],
  ] },
  v39Cool: { who: 'evensong', lines: [
    ["It's got to cool down now. Everything on her's open. Now, Ember One, now.", "v39cool-1n"],
  ] },
  v39Tea: { who: 'evensong', lines: [
    ["He put down his cup. He says that gun cost eleven thousand. He's really pale.", "v39tea-1n"],
  ] },
  w39Plate: { who: 'wing', lines: [
    ["Something the size of a barn just fell off her.", "w39plate-1a"],
  ] },
  v39Bridge: { who: 'evensong', lines: [
    ["That was the bridge. They're steering with a rope and a kid.", "v39bridge-1n"],
  ] },
  v39Slow: { who: 'evensong', lines: [
    ["One engine. She's slowing down. They're telling him it's the wind.", "v39slow-1n"],
  ] },
  v39Near: { who: 'evensong', lines: [
    ["She's almost over the salt. They're turning the big gun toward the town.", "v39near-1n"],
  ] },
  a39Open: { who: 'awacs', lines: [
    ["Both engines are out, and she's still walking. The furnace, Ember One, when its doors open.", "a39open-1n"],
  ] },
  q39Engines: { who: 'quartermaster', lines: [
    ["Stopped? She can't be stopped. It says so on the drawing.", "q39engines-1n"],
  ] },
  t39Salt: { who: 'tamarisk', lines: [
    ["The salt is only a yard thick there. We never told them. Nobody asked.", "t39salt-1a"],
  ] },
  a39Win: { who: 'awacs', lines: [
    ["She went through, Ember One. They all got off. My notes say, one frying pan saved.", "a39win-1n"],
  ] },
  a40Brief1: { who: 'awacs', lines: [
    ["This is the field on the Saltglass, Ember One. Everything he's got left is sitting on it.", "a40brief1-1n"],
  ] },
  v40Brief2: { who: 'evensong', lines: [
    ["I read the bag. Most of his pilots haven't been paid since spring. They don't know that yet.", "v40brief2-1n"],
  ] },
  t40Shirts: { who: 'tamarisk', lines: [
    ["We're coming too. All three. We put on clean shirts.", "t40shirts-1n"],
  ] },
  a40Brief4: { who: 'awacs', lines: [
    ["He'll try to leave with the books. We want the books. So he can leave, just not far.", "a40brief4-1n"],
  ] },
  a40Go: { who: 'awacs', lines: [
    ["The guns first. Then let him spend.", "a40go-1a"],
  ] },
  w40Two: { who: 'wing', lines: [
    ["Two and Three, on your wing. It's flat out here. I keep looking for the catch.", "w40two-1n"],
  ] },
  q40Welcome: { who: 'quartermaster', lines: [
    ["Evening, Ember One. You've cost me nine hundred and four thousand so far.", "q40welcome-1n"],
  ] },
  t40Late: { who: 'tamarisk', lines: [
    ["Tamarisk. We're running a little behind. There was a headwind, and a discussion.", "t40late-1n"],
  ] },
  q40Spend: { who: 'quartermaster', lines: [
    ["Fine. Then I'll spend what I've counted. All of it, please. Two at a time.", "q40spend-1n"],
  ] },
  q40Nine: { who: 'quartermaster', lines: [
    ["You're using them up faster than I can write them down. Slow down.", "q40nine-1n"],
  ] },
  q40Pay: { who: 'quartermaster', lines: [
    ["Half the reserve's gone. Stop their pay as of tonight. It's only fair to the others.", "q40pay-1n"],
  ] },
  v40Speak: { who: 'evensong', lines: [
    ["This is Evensong. He just stopped your pay. I've got it right here in writing. Go home, all of you.", "v40speak-1n"],
  ] },
  e40Go: { who: 'enemy', lines: [
    ["Did she say stopped? I'm going home. Sorry about all this.", "e40go-1n"],
  ] },
  a40Quiet: { who: 'awacs', lines: [
    ["They're leaving, Ember One. Don't shoot those. They've got wives.", "a40quiet-1n"],
  ] },
  v40Empty: { who: 'evensong', lines: [
    ["That was all of it. He's standing in a hangar with a ledger. He's taking off his hat.", "v40empty-1n"],
  ] },
  q40Offer: { who: 'quartermaster', lines: [
    ["Ember One, let's make a deal. You get the wells, in writing. I get the sky as far as the coast.", "q40offer-1n"],
  ] },
  v40Books: { who: 'evensong', lines: [
    ["He means it. But he's not saying what's in the hold. It's the books. All of them.", "v40books-1n"],
  ] },
  q40Two: { who: 'quartermaster', lines: [
    ["That's two of my four. You know what a guard costs?", "q40two-1n"],
  ] },
  q40Careful: { who: 'quartermaster', lines: [
    ["Watch the paper! You're putting holes in thirty years!", "q40careful-1n"],
  ] },
  v40Going: { who: 'evensong', lines: [
    ["He's done talking. He's going east, and he's not coming back for his hat.", "v40going-1n"],
  ] },
  t40Good: { who: 'tamarisk', lines: [
    ["Evening. We're the three old ones. Follow the red tail, please. Watch your step.", "t40good-1n"],
  ] },
  q40Form: { who: 'quartermaster', lines: [
    ["I see. Is there a form?", "q40form-1a"],
  ] },
  t40Tea: { who: 'tamarisk', lines: [
    ["There's tea. You'll sit down, and drink it, and then you're going to read to us. From the beginning.", "t40tea-1n"],
  ] },
  a40Win: { who: 'awacs', lines: [
    ["He's down at Tamar, books and all. Ember One? Something on the salt just started walking.", "a40win-1n"],
  ] },
  a40End1: { who: 'awacs', lines: [
    ["That's the Cinnabar, Ember One. The wells are theirs, the salt's empty, and I've got a whole lot of paper.", "a40end1-1n"],
  ] },
  v40End2: { who: 'evensong', lines: [
    ["I read to the end. There's a page for a place called the Thousand Mouths. Nobody's counted any of it.", "v40end2-1n"],
  ] },
  a40End3: { who: 'awacs', lines: [
    ["Then that's where we look next. Get some sleep. Somebody sent up a goat.", "a40end3-1n"],
  ] },
  t40Brief3: { who: 'tamarisk', lines: [
    ["We are coming too. All three. We have put on clean shirts.", "t40brief3-1a"],
  ] },
  bsLine: { who: 'awacs', lines: [
    ["That gun under its bow's charging. Get out of its line!", "bsline-1n"],
  ] },
  bsHit: { who: 'enemy', lines: [
    ["There. Did you feel that? That's what we built her for.", "bshit-1n"],
  ] },
  bsMiss: { who: 'enemy', lines: [
    ["Missed? Nothing misses with that gun. Load it again!", "bsmiss-1a"],
  ] },
  bsStep1: { who: 'enemy', lines: [
    ["My guns! He got my guns. Turn her around. Turn her around!", "bsstep1-1n"],
  ] },
  bsSide: { who: 'awacs', lines: [
    ["All her lights are out. That's a broadside. Climb, or get right under her!", "bsside-1n"],
  ] },
  bsHit2: { who: 'commodore', lines: [
    ["So that's all you weigh.", "bshit2-1n"],
  ] },
  bsMiss2: { who: 'commodore', lines: [
    ["Faster than they told me. Load the other side.", "bsmiss2-1n"],
  ] },
  lnArrive: { who: 'awacs', lines: [
    ["That's no cloud. Those are lights. That whole thing's one ship.", "lnarrive-1n"],
  ] },
  lnHow: { who: 'awacs', lines: [
    ["Her guns hang under her keel. Take those first.", "lnhow-1a"],
  ] },
  lnUnder: { who: 'awacs', lines: [
    ["She's blind on top and right under the keel. Use it.", "lnunder-1n"],
  ] },
  lnRadar: { who: 'awacs', lines: [
    ["Her lookout's gone. She's feeling around for you now.", "lnradar-1n"],
  ] },
  lnEngine: { who: 'awacs', lines: [
    ["Lost an engine. She's turning. She's getting lower.", "lnengine-1n"],
  ] },
  lnHalf: { who: 'awacs', lines: [
    ["Look at her burn. Keep going.", "lnhalf-1n"],
  ] },
  lnOpen: { who: 'awacs', lines: [
    ["Her skin's open. You can see right into her. Hit the fire!", "lnopen-1n"],
  ] },
  lnFall: { who: 'awacs', lines: [
    ["Get out from under her, Ember One!", "lnfall-1a"],
  ] },
  lnDown: { who: 'awacs', lines: [
    ["She's down. All of her. I didn't think you could do it.", "lndown-1n"],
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
    ["It's getting light. Look at that.", "lnwing2-1n"],
  ] },
  a31Go2: { who: 'awacs', lines: [
    ["Kettle Point again, Ember One. They moved their guns around. Somebody had to sign for that.", "a31go2-1n"],
  ] },
  a31Go3: { who: 'awacs', lines: [
    ["Evening, Ember One. Same harbor, other end of the day. Go knock.", "a31go3-1n"],
  ] },
  a32Go2: { who: 'awacs', lines: [
    ["Same nine derricks. The guns moved, Ember One. The derricks didn't.", "a32go2-1n"],
  ] },
  a33Go2: { who: 'awacs', lines: [
    ["They learned something. They drive with a gap in the middle now. Don't stop at the gap.", "a33go2-1n"],
  ] },
  a34Go2: { who: 'awacs', lines: [
    ["The Red Stair again, and less light in it. They found a third helicopter.", "a34go2-1n"],
  ] },
  a35Go2: { who: 'awacs', lines: [
    ["They learned something too, Ember One. Look behind you.", "a35go2-1n"],
  ] },
  t36Go2: { who: 'tamarisk', lines: [
    ["Same road, same kitchen. I've got a feeling about the other side this time.", "t36go2-1n"],
  ] },
  a37Go2: { who: 'awacs', lines: [
    ["He's changed his habits, Ember One. He goes around the other way now.", "a37go2-1n"],
  ] },
  a38Go2: { who: 'awacs', lines: [
    ["The helicopters are coming from the north this time. Same flares. Same goat.", "a38go2-1n"],
  ] },
  a39Go2: { who: 'awacs', lines: [
    ["Ember One, those aren't town lights. That's her. Guns and cranes first.", "a39go2-1n"],
  ] },
  t31Join: { who: 'tamarisk', lines: [
    ["That's enough watching. Kids, see if those guns of ours still work.", "t31join-1n"],
  ] },
  v33Second: { who: 'evensong', lines: [
    ["There's a second column, Ember One. Somebody told them to put their lights out.", "v33second-1n"],
  ] },
  a33Flash: { who: 'awacs', lines: [
    ["Lightning in the dust. Look when it flashes!", "a33flash-1a"],
  ] },
  q35Chief: { who: 'quartermaster', lines: [
    ["Then I'm sending the Auditor himself. There's only one of him. I checked.", "q35chief-1n"],
  ] },
  v35Chief: { who: 'evensong', lines: [
    ["He's adding up his own damage out loud. He gets more than you do.", "v35chief-1n"],
  ] },
  a35Win2: { who: 'awacs', lines: [
    ["Four Auditors, and the guy who audits them. I checked, Ember One. I checked twice.", "a35win2-1n"],
  ] },
  t36Stuck: { who: 'tamarisk', lines: [
    ["The kitchen's stuck in the sand. Nobody eats tonight if we leave it.", "t36stuck-1n"],
  ] },
  t39Come: { who: 'tamarisk', lines: [
    ["Room for three old ones? Keep your head down, dear. We'll make them look up.", "t39come-1n"],
  ] },
  t39Kettle: { who: 'tamarisk', lines: [
    ["That was my second-best kettle. There wasn't even tea in it.", "t39kettle-1n"],
  ] },
  a39Cranes: { who: 'awacs', lines: [
    ["That plate is back up. The cranes, Ember One. Take the cranes.", "a39cranes-1a"],
  ] },
  v26Mark: { who: 'evensong', lines: [
    ["I know that stove, Ember One. I put a mark on it for you.", "v26mark-1n"],
  ] },
  a27Sprung: { who: 'awacs', lines: [
    ["Her plates are coming off, Ember One. Everything you put into her now goes deep.", "a27sprung-1n"],
  ] },
  w25Help: { who: 'wing', lines: [
    ["She's too big for one. Three and I are coming in with you.", "w25help-1n"],
  ] },
  d30Wait: { who: 'drover', lines: [
    ["The trucks have stopped. They won't come out till those guns are quiet.", "d30wait-1n"],
  ] },
  a29Home2: { who: 'awacs', lines: [
    ["They're turning around, Ember One. There's nothing left for them to guard.", "a29home2-1n"],
  ] },
  a41Brief1: { who: 'awacs', lines: [
    ["This is the Thousand Mouths, Ember One. Five arms of brown water, and forest up to the edge of it.", "a41brief1-1a"],
  ] },
  v41Brief2: { who: 'evensong', lines: [
    ["A dozen boats go down to the sea this morning. They're not flying a flag. Some of them are carrying fish.", "v41brief2-1n"],
  ] },
  s41Brief3: { who: 'stilt', lines: [
    ["Go low past them, nice and close. Your wind takes the nets off, and then you see. Don't do it to me.", "s41brief3-1n"],
  ] },
  a41Go: { who: 'awacs', lines: [
    ["Boats ahead, coming down to the sea. Go low past each one, and look before you shoot.", "a41go-1n"],
  ] },
  v41Deep: { who: 'evensong', lines: [
    ["Look how they sit in the water. Fish is light. What the others are carrying isn't.", "v41deep-1n"],
  ] },
  s41Awning: { who: 'stilt', lines: [
    ["Hey! That was my awning! You, with the noise! That's forty, and I know your number!", "s41awning-1n"],
  ] },
  v41Guns: { who: 'evensong', lines: [
    ["That one isn't fishing. He's asking somebody if he can shoot. He can.", "v41guns-1n"],
  ] },
  s41Who: { who: 'stilt', lines: [
    ["Stilt, from the Stiltmarket. I sell things. Some of them are true. If they don't wave, they're not ours.", "s41who-1n"],
  ] },
  v41Half: { who: 'evensong', lines: [
    ["They're calling the Harbormaster. He's having his tea. They'll tell him when he's finished.", "v41half-1n"],
  ] },
  a41Arms: { who: 'awacs', lines: [
    ["Two more arms, west of you, both at once. The ones nearest the sea first, Ember One.", "a41arms-1a"],
  ] },
  h41First: { who: 'harbourmaster', lines: [
    ["Good morning. This is the Harbormaster. I hear I've lost some boats. I wish you'd asked.", "h41first-1n"],
  ] },
  v41Heli: { who: 'evensong', lines: [
    ["Two helicopters, coming down the river. He sent them with an apology.", "v41heli-1a"],
  ] },
  a41Leak: { who: 'awacs', lines: [
    ["One of the gun runners made it out to sea. The Morrow's looking for it.", "a41leak-1n"],
  ] },
  a41Last: { who: 'awacs', lines: [
    ["One more gets out, and this was all for nothing.", "a41last-1n"],
  ] },
  s41Hurt: { who: 'stilt', lines: [
    ["That was a fishing boat! His name is Oru, and now he's swimming!", "s41hurt-1n"],
  ] },
  a41Hurt: { who: 'awacs', lines: [
    ["Those aren't theirs, Ember One. Look first.", "a41hurt-1n"],
  ] },
  h41Tie: { who: 'harbourmaster', lines: [
    ["Tie the fishermen alongside, please. Gently. I don't think anybody'll shoot at them.", "h41tie-1n"],
  ] },
  v41Tied: { who: 'evensong', lines: [
    ["Two fishing boats, tied to a barge. The barge is ammo. Get the tug. Then wait.", "v41tied-1n"],
  ] },
  s41Cut: { who: 'stilt', lines: [
    ["They've got their knives out. Give them a second. My cousin was never quick with knots.", "s41cut-1n"],
  ] },
  v41Clear: { who: 'evensong', lines: [
    ["They're clear. Now it's only a barge. Be somewhere else when it goes.", "v41clear-1n"],
  ] },
  a41Boom: { who: 'awacs', lines: [
    ["We felt that on the Morrow. Somebody spilled the coffee.", "a41boom-1n"],
  ] },
  a41Win: { who: 'awacs', lines: [
    ["That'll do for a first morning. And there's a bill here, Ember One. It says one awning.", "a41win-1n"],
  ] },
  a42Brief1: { who: 'awacs', lines: [
    ["There's a place up this river that's not on any map of ours. We want a picture of it.", "a42brief1-1n"],
  ] },
  s42Brief2: { who: 'stilt', lines: [
    ["Up the Amber? Stay under the trees, then. Above them, they see you from here to the falls. That one was free. The next one isn't.", "s42brief2-1n"],
  ] },
  v42Brief3: { who: 'evensong', lines: [
    ["They call it Lantern Island. They never say what it is. They just count the lamps.", "v42brief3-1n"],
  ] },
  a42Go: { who: 'awacs', lines: [
    ["Up the river, Ember One, and under the trees. If you can see over them, they can see you.", "a42go-1a"],
  ] },
  a42Over: { who: 'awacs', lines: [
    ["You're over the trees, and they can see you. Down, Ember One.", "a42over-1n"],
  ] },
  s42Herons: { who: 'stilt', lines: [
    ["White birds on the bank. Stay away from them. They tell everybody, and they do it for free.", "s42herons-1n"],
  ] },
  s42Rope: { who: 'stilt', lines: [
    ["There are ropes over the river. Over or under, as you like. We hung the rags on. You're welcome.", "s42rope-1n"],
  ] },
  w42Under: { who: 'wing', lines: [
    ["Under it. You went under it. I'm writing that down.", "w42under-1n"],
  ] },
  a42Rope: { who: 'awacs', lines: [
    ["That was a rope, Ember One.", "a42rope-1a"],
  ] },
  s42Pool: { who: 'stilt', lines: [
    ["The Sleeping Pool. Keep left, there's a gunboat. And one more island than when I was little.", "s42pool-1n"],
  ] },
  v42Seen: { who: 'evensong', lines: [
    ["They've seen something. They're arguing about what it was.", "v42seen-1n"],
  ] },
  h42Report: { who: 'harbourmaster', lines: [
    ["Somebody's on the river, I hear. Not one of ours? Then count the lamps again, please.", "h42report-1n"],
  ] },
  v42Seen2: { who: 'evensong', lines: [
    ["Now they're not arguing. Stay down.", "v42seen2-1n"],
  ] },
  a42Camera: { who: 'awacs', lines: [
    ["Lantern Island. Pull up, nose on it, hold it still, and the camera does the rest. Then back down.", "a42camera-1n"],
  ] },
  a42Up: { who: 'awacs', lines: [
    ["You'll have to pop up over the trees for this one. Six seconds. That's it.", "a42up-1n"],
  ] },
  a42One: { who: 'awacs', lines: [
    ["Those are huts. There's somebody standing between them, looking up.", "a42one-1n"],
  ] },
  a42Side: { who: 'awacs', lines: [
    ["Got it. Get the next one from the other side. Go around the island, low.", "a42side-1n"],
  ] },
  x42Two: { who: 'wing3', lines: [
    ["Somebody down there's waving with both arms. That's our signal. That's one of ours.", "x42two-1n"],
  ] },
  a42Got: { who: 'awacs', lines: [
    ["That's all three. Now get out of there. Up the river. They'll look for you down it.", "a42got-1n"],
  ] },
  h42Close: { who: 'harbourmaster', lines: [
    ["Somebody's been out to look at the island. Close the river, please. Quietly. People are asleep.", "h42close-1n"],
  ] },
  v42Heli: { who: 'evensong', lines: [
    ["Two helicopters, coming down the river at you. They fly as low as you do.", "v42heli-1n"],
  ] },
  a42Fall: { who: 'awacs', lines: [
    ["That white wall's the Long Veil. Nobody'll say what's behind it. Remember where it is.", "a42fall-1n"],
  ] },
  a42Win: { who: 'awacs', lines: [
    ["Three pictures, and somebody who waved. We're going back there, Ember One.", "a42win-1n"],
  ] },
  a43Brief1: { who: 'awacs', lines: [
    ["The Charter's got an airstrip down there that nobody can find. We've flown over it eleven times.", "a43brief1-1n"],
  ] },
  v43Brief2: { who: 'evensong', lines: [
    ["It opens its nets when one of theirs comes home. So let one of theirs show you the way.", "v43brief2-1a"],
  ] },
  s43Brief3: { who: 'stilt', lines: [
    ["Everybody knows where it is. Nobody's seen it. That's what we call a good neighbor.", "s43brief3-1n"],
  ] },
  a43Go: { who: 'awacs', lines: [
    ["There's your guide. He's got no idea he's your guide. Stay behind him, and keep it that way.", "a43go-1n"],
  ] },
  a43Near: { who: 'awacs', lines: [
    ["Too close. If you can read his number, somebody can read yours.", "a43near-1n"],
  ] },
  v43Look: { who: 'evensong', lines: [
    ["Its pilot's careful. Every so often he leans over and looks back. When he does, get down in the trees.", "v43look-1n"],
  ] },
  v43Saw: { who: 'evensong', lines: [
    ["He saw something. He's telling himself it was a bird. Let him.", "v43saw-1n"],
  ] },
  v43Lost: { who: 'evensong', lines: [
    ["You're losing him in the rain. I can still hear him. I marked it for you.", "v43lost-1n"],
  ] },
  s43Rain: { who: 'stilt', lines: [
    ["This isn't rain. This is just the forest breathing. Rain comes on Thursday.", "s43rain-1n"],
  ] },
  v43Field: { who: 'evensong', lines: [
    ["He asked for the field. Somebody's waking up the guys with the ropes.", "v43field-1n"],
  ] },
  a43Open: { who: 'awacs', lines: [
    ["The nets are opening! There it is, all of it! Forty seconds, Ember One!", "a43open-1a"],
  ] },
  a43Soon: { who: 'awacs', lines: [
    ["They're pulling them shut again.", "a43soon-1n"],
  ] },
  h43Close: { who: 'harbourmaster', lines: [
    ["Could somebody close the nets, please? It's raining in. And there's a plane.", "h43close-1n"],
  ] },
  v43Out: { who: 'evensong', lines: [
    ["Now they want to come out after you. And to do that they've got to open up.", "v43out-1n"],
  ] },
  a43Again: { who: 'awacs', lines: [
    ["It's open again. Two coming out. Take your pick.", "a43again-1n"],
  ] },
  h43Dry: { who: 'harbourmaster', lines: [
    ["That was the only dry place on this river. I had my books in there.", "h43dry-1a"],
  ] },
  w43Burn: { who: 'wing', lines: [
    ["The nets are on fire. In this rain. What do they soak them in?", "w43burn-1a"],
  ] },
  a43Sky: { who: 'awacs', lines: [
    ["Nothing left down there. Now get whoever made it off the ground.", "a43sky-1n"],
  ] },
  a43Win: { who: 'awacs', lines: [
    ["Cutgrass is on the map now, Ember One. In red.", "a43win-1a"],
  ] },
  a44Brief1: { who: 'awacs', lines: [
    ["Four aces, Ember One. They call themselves Lacquer, and they live in the rocks they call the Teeth.", "a44brief1-1n"],
  ] },
  v44Brief2: { who: 'evensong', lines: [
    ["They wait behind a rock with a cold engine, and come out once you've gone by. It's not brave. It works.", "v44brief2-1n"],
  ] },
  a44Brief3: { who: 'awacs', lines: [
    ["So don't fly past. Get down in there, wait, and let them do the wondering.", "a44brief3-1n"],
  ] },
  a44Go: { who: 'awacs', lines: [
    ["Four of them in there, Ember One. My screen says nobody. That's what they're good at.", "a44go-1n"],
  ] },
  a44Low: { who: 'awacs', lines: [
    ["Over the rocks they can see you. Down between them you're hidden as well as they are.", "a44low-1n"],
  ] },
  v44Birds: { who: 'evensong', lines: [
    ["Look at the birds. Nothing else down there is scared of anything.", "v44birds-1n"],
  ] },
  v44Smoke: { who: 'evensong', lines: [
    ["You hurt one, and he's smoking. Behind a rock. He doesn't know we can see it.", "v44smoke-1n"],
  ] },
  l44Guest: { who: 'lacquer', lines: [
    ["We've got company.", "l44guest-1n"],
  ] },
  v44Search: { who: 'evensong', lines: [
    ["They lost you. One of them's coming out to look. He's not looking behind him.", "v44search-1n"],
  ] },
  l44Seen: { who: 'lacquer', lines: [
    ["Here. He's here.", "l44seen-1n"],
  ] },
  l44Gone: { who: 'lacquer', lines: [
    ["Engines off.", "l44gone-1a"],
  ] },
  h44Rocks: { who: 'harbourmaster', lines: [
    ["I told them rocks are no way to defend a river. Nobody ever asks me about rocks.", "h44rocks-1n"],
  ] },
  l44One: { who: 'lacquer', lines: [
    ["One down. Quiet, now.", "l44one-1a"],
  ] },
  l44Quiet: { who: 'lacquer', lines: [
    ["Answer me. No. Leave it. He's down.", "l44quiet-1n"],
  ] },
  v44Two: { who: 'evensong', lines: [
    ["Two of them just got on the radio who've never been on the radio before. They're not saying anything.", "v44two-1n"],
  ] },
  l44Bait: { who: 'lacquer', lines: [
    ["Four. Show yourself.", "l44bait-1a"],
  ] },
  v44Bait: { who: 'evensong', lines: [
    ["One of them's flying really badly, all of a sudden. I don't buy it. Look at the rocks he's leading you past.", "v44bait-1n"],
  ] },
  l44Lead: { who: 'lacquer', lines: [
    ["Enough of this. No rocks. Come up here.", "l44lead-1a"],
  ] },
  v44Lead: { who: 'evensong', lines: [
    ["He means it. I've listened to liars for ten years. He means it.", "v44lead-1n"],
  ] },
  a44Win: { who: 'awacs', lines: [
    ["Four out of four. The Teeth are just rocks again.", "a44win-1n"],
  ] },
  a45Brief1: { who: 'awacs', lines: [
    ["No moon tonight, and no lights on the water. That's how their barges go down to the sea.", "a45brief1-1n"],
  ] },
  s45Brief2: { who: 'stilt', lines: [
    ["But the water is warm, and warm water burns when you stir it. Every child here knows that. Now you do.", "s45brief2-1a"],
  ] },
  a45Brief3: { who: 'awacs', lines: [
    ["Stop them before they get to whoever's waiting out there. Watch what you hit.", "a45brief3-1n"],
  ] },
  a45Go: { who: 'awacs', lines: [
    ["Black water, Ember One. There's a row of barges in front of you. Look for light on the sea.", "a45go-1n"],
  ] },
  s45Burns: { who: 'stilt', lines: [
    ["You see it? That's not a lamp. That's the sea when you tickle it. The heavy ones burn the brightest.", "s45burns-1n"],
  ] },
  a45Flare: { who: 'awacs', lines: [
    ["It's too dark to lock. Your flares are the only lights out here. Drop one over them.", "a45flare-1n"],
  ] },
  v45Lit: { who: 'evensong', lines: [
    ["There they are. You can see them now. And they can see you.", "v45lit-1a"],
  ] },
  h45Quiet: { who: 'harbourmaster', lines: [
    ["No lamps, please, and no talking. And whoever's singing, stop singing.", "h45quiet-1n"],
  ] },
  w45Boom: { who: 'wing', lines: [
    ["That was ammo. I can read my map by it.", "w45boom-1n"],
  ] },
  a45First: { who: 'awacs', lines: [
    ["That was the first row. There's another one coming out of the mouth.", "a45first-1n"],
  ] },
  a45Row: { who: 'awacs', lines: [
    ["Three barges behind one tug. Take a good look at them.", "a45row-1a"],
  ] },
  s45Thin: { who: 'stilt', lines: [
    ["The one in the middle. Look behind it. It hardly burns. That's not cargo. Cargo is heavy.", "s45thin-1n"],
  ] },
  v45People: { who: 'evensong', lines: [
    ["Forty people, under the deck. He had them put in with the ammo. He said please.", "v45people-1n"],
  ] },
  a45Not: { who: 'awacs', lines: [
    ["Not that one!", "a45not-1a"],
  ] },
  a45Hole: { who: 'awacs', lines: [
    ["You put a hole in the one with the people. Don't ever do that again, Ember One.", "a45hole-1n"],
  ] },
  d45Line: { who: 'drover', lines: [
    ["Drover here. I can hear them singing, and I can't see a thing. Draw me a line on the water, would you? Low and straight.", "d45line-1n"],
  ] },
  d45Pretty: { who: 'drover', lines: [
    ["Oh, that's pretty. That's a runway, that is. Coming in.", "d45pretty-1n"],
  ] },
  d45Again: { who: 'drover', lines: [
    ["It's going out, my line. Same again, please, same spot.", "d45again-1n"],
  ] },
  d45Round: { who: 'drover', lines: [
    ["Lost it. Going around. No rush. Well. Some rush.", "d45round-1n"],
  ] },
  d45Down: { who: 'drover', lines: [
    ["Down. Wet, but down. Somebody's climbing in already.", "d45down-1n"],
  ] },
  v45Hunt: { who: 'evensong', lines: [
    ["Two gunboats, with their lights on. They're not here to help.", "v45hunt-1n"],
  ] },
  v45Beat: { who: 'evensong', lines: [
    ["They're shooting at the barge. They don't want anybody left to tell it.", "v45beat-1n"],
  ] },
  v45Sing: { who: 'evensong', lines: [
    ["They're still singing. I've never had anything like that on this radio.", "v45sing-1n"],
  ] },
  a45Win: { who: 'awacs', lines: [
    ["Go home, Ember One. There are forty people on the Morrow tonight who were cargo this morning.", "a45win-1a"],
  ] },
  a46Brief1: { who: 'awacs', lines: [
    ["The Stiltmarket has been talking to us, Ember One. The Charter found out.", "a46brief1-1a"],
  ] },
  s46Brief2: { who: 'stilt', lines: [
    ["They're coming to burn it. We're going out by the bridges. All of us, all ways at once.", "s46brief2-1n"],
  ] },
  v46Brief3: { who: 'evensong', lines: [
    ["Helicopters with drums of fire. They fly well. They were told it's just huts.", "v46brief3-1n"],
  ] },
  a46Go: { who: 'awacs', lines: [
    ["Firebombers from the east. The fat ones. Go out and meet them.", "a46go-1n"],
  ] },
  s46Fall: { who: 'stilt', lines: [
    ["Listen. What you hit falls down. So not over my roofs. Over the trees, go nuts.", "s46fall-1n"],
  ] },
  s46Good: { who: 'stilt', lines: [
    ["That one fell in the forest. The forest is wet. I like you.", "s46good-1a"],
  ] },
  s46Roofs: { who: 'stilt', lines: [
    ["On the roofs! It fell on the roofs! I said not over the roofs!", "s46roofs-1a"],
  ] },
  w46Close: { who: 'wing', lines: [
    ["It doesn't like you that close. It's over the water now. Take it.", "w46close-1n"],
  ] },
  s46Row: { who: 'stilt', lines: [
    ["A whole row's gone. My cousin sold pots there.", "s46row-1n"],
  ] },
  a46Row: { who: 'awacs', lines: [
    ["They lost another row, Ember One.", "a46row-1n"],
  ] },
  s46Row2: { who: 'stilt', lines: [
    ["It's burning, it's burning! Are you selling something up there or helping?", "s46row2-1n"],
  ] },
  s46Last: { who: 'stilt', lines: [
    ["One more and there's no market.", "s46last-1n"],
  ] },
  s46First: { who: 'stilt', lines: [
    ["The first ones are gone. Now watch, we go. Everybody, everybody!", "s46first-1a"],
  ] },
  s46Boats: { who: 'stilt', lines: [
    ["Ten boats, five ways out. They can't follow all of us. You can.", "s46boats-1n"],
  ] },
  v46Gun: { who: 'evensong', lines: [
    ["They put gunboats across the ways out. It was all official, with a stamp on it.", "v46gun-1n"],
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
    ["All gone. I'm staying. Somebody's got to mind the store.", "s46away-1n"],
  ] },
  v46Wait: { who: 'evensong', lines: [
    ["Leave the fire to the rain. It needs half a minute, if nobody brings more.", "v46wait-1a"],
  ] },
  v46Rain: { who: 'evensong', lines: [
    ["The rain's stopping, Ember One. Whatever burns now keeps burning.", "v46rain-1n"],
  ] },
  a46Win: { who: 'awacs', lines: [
    ["The market's still standing. She says they open tomorrow.", "a46win-1n"],
  ] },
  a47Brief1: { who: 'awacs', lines: [
    ["Lantern Island. Towers, lamps and guns, and ninety people in twelve huts. Some of them are ours.", "a47brief1-1a"],
  ] },
  x47Brief2: { who: 'wing3', lines: [
    ["Whistler's in there. Three years now. He taught me to fly. Nothing falls on those huts.", "x47brief2-1n"],
  ] },
  d47Brief3: { who: 'drover', lines: [
    ["You put the lights out, I put down on the river, they climb in. It's not a complicated plan. That's what I like about it.", "d47brief3-1n"],
  ] },
  a47Go: { who: 'awacs', lines: [
    ["Up the river, Ember One. Below the trees nobody can see you.", "a47go-1n"],
  ] },
  a47Seen: { who: 'awacs', lines: [
    ["They've got you. So much for quiet.", "a47seen-1n"],
  ] },
  i47First: { who: 'whistler', lines: [
    ["This is the camp kitchen calling, on the camp radio. If that's an engine I hear, please let it be yours.", "i47first-1n"],
  ] },
  x47Guns: { who: 'wing3', lines: [
    ["Guns outside the fence first. Use anything you like on those.", "x47guns-1n"],
  ] },
  x47Gun: { who: 'wing3', lines: [
    ["Now the towers. Gun only. No missiles near those huts.", "x47gun-1a"],
  ] },
  v47Half: { who: 'evensong', lines: [
    ["Three lamps left. They're asking headquarters what to do. Headquarters is asleep.", "v47half-1n"],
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
    ["Gunboats, from down the river. They were told it was a fire.", "v47boats-1n"],
  ] },
  x47Boat: { who: 'wing3', lines: [
    ["One boat down. Thanks.", "x47boat-1n"],
  ] },
  d47Down: { who: 'drover', lines: [
    ["Drover's on the water. Watch your step, folks.", "d47down-1n"],
  ] },
  d47Hit: { who: 'drover', lines: [
    ["They're shooting at my boat. I've only got the one.", "d47hit-1n"],
  ] },
  x47Run: { who: 'wing3', lines: [
    ["They're on the landing. All of them. They're carrying each other.", "x47run-1n"],
  ] },
  i47Grass: { who: 'whistler', lines: [
    ["Give my seat to somebody else. There's a plane on the grass, and nobody's looking at it.", "i47grass-1n"],
  ] },
  i47Gun: { who: 'whistler', lines: [
    ["There's a gun at the end of this strip. Do you mind?", "i47gun-1n"],
  ] },
  i47Roll: { who: 'whistler', lines: [
    ["Three years. Let's see if my feet remember.", "i47roll-1n"],
  ] },
  i47Air: { who: 'whistler', lines: [
    ["They remember. Whistler is in the air. Who am I following?", "i47air-1a"],
  ] },
  d47Load: { who: 'drover', lines: [
    ["That's everybody. Drover's moving.", "d47load-1n"],
  ] },
  d47Up: { who: 'drover', lines: [
    ["Off the water. Ninety passengers, and not one ticket.", "d47up-1a"],
  ] },
  v47Relief: { who: 'evensong', lines: [
    ["Their backup's coming. It's six minutes late. That'll go on their record.", "v47relief-1n"],
  ] },
  i47Home: { who: 'whistler', lines: [
    ["Ember Three taught himself to land, you know. I only watched. Is he there?", "i47home-1a"],
  ] },
  a47Win: { who: 'awacs', lines: [
    ["They're all out. And one plane we didn't come with.", "a47win-1n"],
  ] },
  a48Brief1: { who: 'awacs', lines: [
    ["Whatever those barges carry gets made somewhere, Ember One. There's a warm wind coming out of the big falls.", "a48brief1-1n"],
  ] },
  i48Brief2: { who: 'whistler', lines: [
    ["I loaded stuff there for three years. You go in through the water. It looks like a wall. It's just water.", "i48brief2-1n"],
  ] },
  v48Brief3: { who: 'evensong', lines: [
    ["Four rooms full of powder and one furnace. In by the water, out by the cliff. Nobody's ever left by air.", "v48brief3-1n"],
  ] },
  a48Go: { who: 'awacs', lines: [
    ["There's a barge ahead of you with her light on. Stay behind her.", "a48go-1n"],
  ] },
  i48Watch: { who: 'whistler', lines: [
    ["Now watch her. She doesn't slow down.", "i48watch-1n"],
  ] },
  i48In: { who: 'whistler', lines: [
    ["And in she goes. Told you.", "i48in-1n"],
  ] },
  a48Guns: { who: 'awacs', lines: [
    ["They've seen you. Guns around the pool first.", "a48guns-1n"],
  ] },
  h48Hall: { who: 'harbourmaster', lines: [
    ["That hall took us eleven years, pilot. I'd really like you to leave it alone.", "h48hall-1n"],
  ] },
  i48Now: { who: 'whistler', lines: [
    ["Now you. Low, in the middle, and keep your eyes open. It's worth it.", "i48now-1n"],
  ] },
  i48Slow: { who: 'whistler', lines: [
    ["Slower. The water doesn't mind waiting.", "i48slow-1n"],
  ] },
  a48Inside: { who: 'awacs', lines: [
    ["Ember One, we've lost you. Ember One, where are you?", "a48inside-1n"],
  ] },
  v48Men: { who: 'evensong', lines: [
    ["He sent his people out by the stairs. He counts everything, but he does count them.", "v48men-1n"],
  ] },
  i48Again: { who: 'whistler', lines: [
    ["Round to the right, and in again. She's still running.", "i48again-1n"],
  ] },
  i48One: { who: 'whistler', lines: [
    ["One left. I stacked that one myself. Badly, I hope.", "i48one-1a"],
  ] },
  i48Door: { who: 'whistler', lines: [
    ["The furnace door's open. Straight ahead as you come in. You can't miss it.", "i48door-1n"],
  ] },
  h48Eleven: { who: 'harbourmaster', lines: [
    ["Eleven years. Well. Watch your wings in the bend.", "h48eleven-1a"],
  ] },
  i48Out: { who: 'whistler', lines: [
    ["That's the roof! Out! Keep right, and don't look back!", "i48out-1n"],
  ] },
  a48Out: { who: 'awacs', lines: [
    ["Burner, Ember One. All of it.", "a48out-1a"],
  ] },
  v48Behind: { who: 'evensong', lines: [
    ["It's right behind you.", "v48behind-1n"],
  ] },
  a48There: { who: 'awacs', lines: [
    ["There you are. We watched the whole mountain sit down.", "a48there-1n"],
  ] },
  i48Quiet: { who: 'whistler', lines: [
    ["Three years I listened to that water. It sounds better now.", "i48quiet-1a"],
  ] },
  a48Win: { who: 'awacs', lines: [
    ["The Long Veil's just a waterfall again.", "a48win-1n"],
  ] },
  a49Brief1: { who: 'awacs', lines: [
    ["They're burning the forest to burn what's in it. The wind's blowing toward Hundred Steps, and there are eight hundred people on the stairs.", "a49brief1-1n"],
  ] },
  d49Brief2: { who: 'drover', lines: [
    ["Three boats with full bellies. But in that smoke I couldn't find my own nose. You fly the line, we'll drop where you've been.", "d49brief2-1n"],
  ] },
  i49Brief3: { who: 'whistler', lines: [
    ["Low along the slope, on this side of the fire. I'd come along, but they gave me a desk for the day.", "i49brief3-1n"],
  ] },
  d49Go: { who: 'drover', lines: [
    ["Drovers One to Three, on our way. We'll follow you in, Ember One.", "d49go-1n"],
  ] },
  v49Island: { who: 'evensong', lines: [
    ["I count one island too many in the Sleeping Pool. I counted twice.", "v49island-1n"],
  ] },
  a49Fire: { who: 'awacs', lines: [
    ["There it is. It'll be over the ridge in two minutes.", "a49fire-1n"],
  ] },
  d49Mark: { who: 'drover', lines: [
    ["Fly low over the marks. Where you've been, I see a light. Where I see a light, it rains.", "d49mark-1n"],
  ] },
  d49See: { who: 'drover', lines: [
    ["I see your light. Water's on the way.", "d49see-1n"],
  ] },
  d49Full: { who: 'drover', lines: [
    ["Tank's full and we're climbing. She flies like a bathtub, because she is one.", "d49full-1n"],
  ] },
  d49Blind: { who: 'drover', lines: [
    ["I can't see a thing. Half of that was for the frogs. Mark it for me.", "d49blind-1n"],
  ] },
  v49Come: { who: 'evensong', lines: [
    ["Two of theirs. They've got orders to let it burn.", "v49come-1n"],
  ] },
  d49Hit: { who: 'drover', lines: [
    ["Somebody's shooting at my bathtub!", "d49hit-1n"],
  ] },
  d49Lost: { who: 'drover', lines: [
    ["One of mine's down. Two parachutes. Keep going.", "d49lost-1n"],
  ] },
  v49Half: { who: 'evensong', lines: [
    ["Half the line's down. The people on the steps started singing. I don't know the song.", "v49half-1n"],
  ] },
  i49Near: { who: 'whistler', lines: [
    ["It's almost at the line. That piece, now!", "i49near-1n"],
  ] },
  a49Through: { who: 'awacs', lines: [
    ["It's through the line. Get water on it before it gets to the steps!", "a49through-1n"],
  ] },
  d49Holds: { who: 'drover', lines: [
    ["It hit the wet and lay down. Good dog.", "d49holds-1n"],
  ] },
  a49Steps: { who: 'awacs', lines: [
    ["Fire at the foot of the steps.", "a49steps-1a"],
  ] },
  d49Steps: { who: 'drover', lines: [
    ["Too late for that one. Next one, next one!", "d49steps-1n"],
  ] },
  a49Last: { who: 'awacs', lines: [
    ["One more, and there's nowhere left to stand.", "a49last-1n"],
  ] },
  a49Bomb: { who: 'awacs', lines: [
    ["That one was for the temple. It's still standing. It's been through worse.", "a49bomb-1n"],
  ] },
  a49People: { who: 'awacs', lines: [
    ["They're passing water up by hand, on every stair. Eight hundred of them.", "a49people-1n"],
  ] },
  d49Closed: { who: 'drover', lines: [
    ["That's the line. All eight. Let it come and have a look.", "d49closed-1n"],
  ] },
  i49Lit: { who: 'whistler', lines: [
    ["That desk was boring. I'm coming out. Leave me one of the guys who lit this.", "i49lit-1n"],
  ] },
  a49Win: { who: 'awacs', lines: [
    ["The fire's out at the bottom of the steps. Drover says he's been wetter, but not often.", "a49win-1n"],
  ] },
  a50Brief1: { who: 'awacs', lines: [
    ["There's an island in the Sleeping Pool that was never on the map, Ember One. We counted twice yesterday.", "a50brief1-1n"],
  ] },
  h50Brief2: { who: 'harbourmaster', lines: [
    ["I asked them to leave it alone. I want that written down somewhere. I did ask.", "h50brief2-1n"],
  ] },
  s50Brief3: { who: 'stilt', lines: [
    ["My grandma told us about a stone man in the river, who carried people across for free. One night he was gone. Now you know what I know.", "s50brief3-1n"],
  ] },
  a50Go: { who: 'awacs', lines: [
    ["Down the river to the Pool. Go take a look. Just a look.", "a50go-1n"],
  ] },
  v50Still: { who: 'evensong', lines: [
    ["There's nobody on their radio tonight. Nobody at all. I don't like it.", "v50still-1n"],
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
    ["We hear it now. Every bell in the market is ringing. Nobody's asleep, believe me.", "s50bells-1n"],
  ] },
  s50Him: { who: 'stilt', lines: [
    ["That's him. That's the old ferryman. They built it round him.", "s50him-1n"],
  ] },
  v50Leave: { who: 'evensong', lines: [
    ["They're leaving it, in every boat they've got. Let them go, Ember One. They're just tired.", "v50leave-1n"],
  ] },
  s50Stands: { who: 'stilt', lines: [
    ["He's still standing. The river just goes around him. My grandma would tell us all to go home and sleep.", "s50stands-1n"],
  ] },
  h50Wet: { who: 'harbourmaster', lines: [
    ["I'm on the bank. My feet are wet, and there's nothing left to count. It's a funny feeling. Good night, pilot.", "h50wet-1n"],
  ] },
  a50Win: { who: 'awacs', lines: [
    ["It's over. The river's going around it. It'll be doing that for a long time.", "a50win-1n"],
  ] },
  a50End1: { who: 'awacs', lines: [
    ["The Thousand Mouths are open, and nobody has to pay to go down them.", "a50end1-1a"],
  ] },
  a50End2: { who: 'awacs', lines: [
    ["Get some rest, Ember One. The next road goes up.", "a50end2-1a"],
  ] },
  fyArrive: { who: 'awacs', lines: [
    ["Ember One, that island is moving. That's not an island.", "fyarrive-1n"],
  ] },
  fyHow: { who: 'awacs', lines: [
    ["Guns under the trees, and four cranes pushing it along. Start with those.", "fyhow-1n"],
  ] },
  fyUnder: { who: 'awacs', lines: [
    ["Its guns can't look down its own sides. Stay low along the river.", "fyunder-1n"],
  ] },
  fyDoors: { who: 'awacs', lines: [
    ["It breathes through those doors, one side and then the other. Hit the wheels while they're open!", "fydoors-1n"],
  ] },
  fyPut: { who: 'awacs', lines: [
    ["That lamp in his hand's what drives it. Put out the lamp, and leave the old man standing.", "fyput-1n"],
  ] },
  fyOpen: { who: 'awacs', lines: [
    ["The deck's opening. Something's standing up in there. Ember One, what is that?", "fyopen-1n"],
  ] },
  fyFall: { who: 'awacs', lines: [
    ["It's breaking up. Get away from the river!", "fyfall-1n"],
  ] },
  fyDown: { who: 'awacs', lines: [
    ["The works are gone. And he's still standing.", "fydown-1n"],
  ] },
  fyCapt1: { who: 'harbourmaster', lines: [
    ["I'm sorry you had to see it. Nobody was supposed to see it.", "fycapt1-1n"],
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
    ["It's lifting its bow. It's going to throw the river at you. Climb!", "fyflood-1n"],
  ] },
  fyHit1: { who: 'harbourmaster', lines: [
    ["The river takes what's low. I did warn them.", "fyhit1-1n"],
  ] },
  fyMiss1: { who: 'harbourmaster', lines: [
    ["Over it. Nice flying. I mean that.", "fymiss1-1n"],
  ] },
  fySky: { who: 'awacs', lines: [
    ["Mortars, straight up! The sky's about to burn. Get down to the trees!", "fysky-1n"],
  ] },
  fyHit2: { who: 'harbourmaster', lines: [
    ["You should've stayed with the trees.", "fyhit2-1n"],
  ] },
  fyMiss2: { who: 'harbourmaster', lines: [
    ["Under it. You pick this country up fast.", "fymiss2-1n"],
  ] },
  fyLamp: { who: 'awacs', lines: [
    ["That lamp's turning toward you. Get out of its light!", "fylamp-1n"],
  ] },
  fyHit3: { who: 'harbourmaster', lines: [
    ["They told me it was only a lamp.", "fyhit3-1a"],
  ] },
  fyMiss3: { who: 'harbourmaster', lines: [
    ["Again. Turn it on him again.", "fymiss3-1a"],
  ] },
  a51Brief1: { who: 'awacs', lines: [
    ["This is the Highstair, Ember One. What you're looking at is the top. The rest's under the cloud.", "a51brief1-1n"],
  ] },
  v51Brief2: { who: 'evensong', lines: [
    ["Their interceptors wait in the cloud, and pop up when somebody goes by. They call it fishing.", "v51brief2-1n"],
  ] },
  a51Brief3: { who: 'awacs', lines: [
    ["There's one hole in it, over the Door. Down there, and along the railway to Stairfoot.", "a51brief3-1n"],
  ] },
  a51Go: { who: 'awacs', lines: [
    ["Morning, Ember One. Take a second. We don't get to send you places like this very often.", "a51go-1n"],
  ] },
  w51View: { who: 'wing', lines: [
    ["And people live here. On purpose.", "w51view-1a"],
  ] },
  w51Jump: { who: 'wing', lines: [
    ["Straight out of the white! And there he goes, back in.", "w51jump-1a"],
  ] },
  v51Fish: { who: 'evensong', lines: [
    ["Look at the cloud, not the sky. Where it bulges, somebody's coming up.", "v51fish-1n"],
  ] },
  v51Three: { who: 'evensong', lines: [
    ["They're coming up together now. Doing it alone didn't go so well.", "v51three-1n"],
  ] },
  a51Under: { who: 'awacs', lines: [
    ["Not into the cloud, Ember One. There's mountains in it.", "a51under-1n"],
  ] },
  a51Hole: { who: 'awacs', lines: [
    ["That was all of them. Now the hole, Ember One. Straight down, and pull out early.", "a51hole-1a"],
  ] },
  v51Two: { who: 'evensong', lines: [
    ["Two more, on their way up through the hole. You'll meet them in the middle.", "v51two-1n"],
  ] },
  w51Down: { who: 'wing', lines: [
    ["It's still night down here. They've got the lights on.", "w51down-1n"],
  ] },
  a51Valley: { who: 'awacs', lines: [
    ["That's the Stair. Follow the railway south, and stay low. Their guns are looking up.", "a51valley-1n"],
  ] },
  e51Where: { who: 'enemy', lines: [
    ["He was supposed to come from above! They said from above!", "e51where-1n"],
  ] },
  v51See: { who: 'evensong', lines: [
    ["They've seen you. All of them, all at once.", "v51see-1n"],
  ] },
  a51Train: { who: 'awacs', lines: [
    ["The long train in the yard's full of ammo. You only need to hit it once.", "a51train-1n"],
  ] },
  w51Chain: { who: 'wing', lines: [
    ["One. Two. Three. I think that was a train.", "w51chain-1a"],
  ] },
  v51Phone: { who: 'evensong', lines: [
    ["There's a phone ringing down there, and nobody left to pick it up. Let me.", "v51phone-1n"],
  ] },
  a51Win: { who: 'awacs', lines: [
    ["That was the bottom step, Ember One. There's plenty more.", "a51win-1n"],
  ] },
  a52Brief1: { who: 'awacs', lines: [
    ["Three ammunition trains today. They hide in the tunnels, and run from one to the next.", "a52brief1-1a"],
  ] },
  b52Brief2: { who: 'boxnine', lines: [
    ["Signal box nine, High Halt. I've got the timetable right here. You got a pencil?", "b52brief2-1n"],
  ] },
  a52Brief3: { who: 'awacs', lines: [
    ["Seventy-one years old, eleven winters alone up there. He says he's never been a minute off.", "a52brief3-1n"],
  ] },
  b52Go: { who: 'boxnine', lines: [
    ["The first one leaves the fourth tunnel in half a minute. Head for the second, please.", "b52go-1n"],
  ] },
  b52Out: { who: 'boxnine', lines: [
    ["It's coming out of the tunnel. Now.", "b52out-1n"],
  ] },
  b52Missed: { who: 'boxnine', lines: [
    ["It's in the next tunnel. It'll sit there a while. Go ahead and wait for it.", "b52missed-1n"],
  ] },
  t52First: { who: 'stationmaster', lines: [
    ["The ammo train to the coast is canceled. Sorry about that, coast.", "t52first-1n"],
  ] },
  b52Two: { who: 'boxnine', lines: [
    ["Two at once now, in two places. I wrote down which one's first.", "b52two-1n"],
  ] },
  t52Fighters: { who: 'stationmaster', lines: [
    ["Two fighters are coming in from the north. Please stand back from the edge of the platform.", "t52fighters-1n"],
  ] },
  b52Noon: { who: 'boxnine', lines: [
    ["The twelve-four's a passenger train. Three cars, a lot of kids, and my sister.", "b52noon-1n"],
  ] },
  b52Behind: { who: 'boxnine', lines: [
    ["And the last of theirs runs right behind it, under steel plates. That's not allowed.", "b52behind-1n"],
  ] },
  b52Rock: { who: 'boxnine', lines: [
    ["There's a loose rock over the next tunnel. I've written eleven letters about that rock.", "b52rock-1n"],
  ] },
  b52Now: { who: 'boxnine', lines: [
    ["The last car's in. Now, please.", "b52now-1n"],
  ] },
  b52Early: { who: 'boxnine', lines: [
    ["Too early! The twelve-four's still outside. They're getting out, and walking.", "b52early-1n"],
  ] },
  b52Late: { who: 'boxnine', lines: [
    ["They're both through. There's another rock over the tunnel after that. Letter number twelve.", "b52late-1n"],
  ] },
  t52Last: { who: 'stationmaster', lines: [
    ["Who closed my tunnel? I didn't say anybody could close a tunnel.", "t52last-1n"],
  ] },
  b52Arrive: { who: 'boxnine', lines: [
    ["The twelve-four, in Stairfoot, on time. I'm writing that in the book.", "b52arrive-1n"],
  ] },
  a52Win: { who: 'awacs', lines: [
    ["He wants to know if we fly on Tuesdays too. There's another one on Tuesdays.", "a52win-1n"],
  ] },
  a53Brief1: { who: 'awacs', lines: [
    ["Over the pass, at thirty-five hundred meters, the air's thin. Every turn goes wide.", "a53brief1-1n"],
  ] },
  v53Brief2: { who: 'evensong', lines: [
    ["Rime. Five of them, in white. They wait with the sun behind them, and then they drop.", "v53brief2-1n"],
  ] },
  a53Brief3: { who: 'awacs', lines: [
    ["Whoever's lower loses. But the wind blows up along the ridges, Ember One. So can you.", "a53brief3-1n"],
  ] },
  a53Go: { who: 'awacs', lines: [
    ["Look for their trails. Up here nobody can hide one.", "a53go-1a"],
  ] },
  r53Below: { who: 'rime', lines: [
    ["There's somebody below us. Quiet, now. One after the other.", "r53below-1n"],
  ] },
  a53Fall: { who: 'awacs', lines: [
    ["One of them's falling. Turn in under him!", "a53fall-1n"],
  ] },
  v53Low: { who: 'evensong', lines: [
    ["Now he's below you, and slow. That's the moment. It's always the same moment.", "v53low-1n"],
  ] },
  w53Wind: { who: 'wing', lines: [
    ["See the snow going straight up over that ridge? That's wind. Ride it like an elevator.", "w53wind-1n"],
  ] },
  a53Uphill: { who: 'awacs', lines: [
    ["A missile doesn't climb well in this air. Shoot downhill.", "a53uphill-1n"],
  ] },
  r53One: { who: 'rime', lines: [
    ["One of us is gone. Nobody yell, please.", "r53one-1n"],
  ] },
  v53Pair: { who: 'evensong', lines: [
    ["They'll come two at a time now. One out of the sun, one from the other side.", "v53pair-1n"],
  ] },
  r53Lead: { who: 'rime', lines: [
    ["Stay where you are, all of you. I'll go down myself.", "r53lead-1n"],
  ] },
  v53Hang: { who: 'evensong', lines: [
    ["He goes straight up again, and at the top he just hangs there. Only for a second. Then.", "v53hang-1n"],
  ] },
  r53Enough: { who: 'rime', lines: [
    ["Enough. It was quiet up here before we came. Let's leave it quiet.", "r53enough-1n"],
  ] },
  a53Win: { who: 'awacs', lines: [
    ["He's going home. Let him. The pass is ours, Ember One. It's a long way down.", "a53win-1n"],
  ] },
  a55Brief1: { who: 'awacs', lines: [
    ["Three dams, and four villages below them. The Charter would rather blow them up than lose them.", "a55brief1-1n"],
  ] },
  v55Brief2: { who: 'evensong', lines: [
    ["Charges along the top, one after another. And somebody with a clock next to his phone.", "v55brief2-1n"],
  ] },
  a55Brief3: { who: 'awacs', lines: [
    ["The gun, and only the gun. Over the water, level with the top. Nothing hits the walls.", "a55brief3-1n"],
  ] },
  a55Go: { who: 'awacs', lines: [
    ["First Step, Ember One. Over the wall, turn above the lake, and come back level.", "a55go-1a"],
  ] },
  v55Clock: { who: 'evensong', lines: [
    ["Hear that? That's an alarm clock. A cheap one. He's got it next to the phone.", "v55clock-1n"],
  ] },
  a55First: { who: 'awacs', lines: [
    ["One. The lake can have it.", "a55first-1a"],
  ] },
  w55Neat: { who: 'wing', lines: [
    ["I'd clap, but I'm holding my breath.", "w55neat-1n"],
  ] },
  w55Blast: { who: 'wing', lines: [
    ["That was a charge. The wall is still there. Tell me the wall is still there.", "w55blast-1a"],
  ] },
  a55Wall: { who: 'awacs', lines: [
    ["Not at the wall, Ember One. There are people under it.", "a55wall-1a"],
  ] },
  a55Last: { who: 'awacs', lines: [
    ["That wall can't take another one.", "a55last-1n"],
  ] },
  a55One: { who: 'awacs', lines: [
    ["First Step's still standing. The next one's five kilometers up the valley.", "a55one-1n"],
  ] },
  v55Boat: { who: 'evensong', lines: [
    ["This one's not on land. He's sitting in a boat, on the lake, in the mist.", "v55boat-1n"],
  ] },
  v55Lamp: { who: 'evensong', lines: [
    ["He shows a light before each one, to warn his own people. Look for it on the water.", "v55lamp-1n"],
  ] },
  e55Boat: { who: 'enemy', lines: [
    ["He's over the lake! He's seen the lamp! Fire them, fire the next one!", "e55boat-1n"],
  ] },
  a55Boat: { who: 'awacs', lines: [
    ["Nobody's left at the phone. The rest of them are just boxes now.", "a55boat-1n"],
  ] },
  w55Jets: { who: 'wing', lines: [
    ["Fighters. Of course. Just when somebody has to hold still.", "w55jets-1a"],
  ] },
  a55Two: { who: 'awacs', lines: [
    ["Second Step's still standing. One more, the highest, with Overwater right at the bottom of it.", "a55two-1n"],
  ] },
  v55Wasp: { who: 'evensong', lines: [
    ["The last one hangs before the wall, like a wasp at a window. Don't hit the window.", "v55wasp-1n"],
  ] },
  a55Along: { who: 'awacs', lines: [
    ["Along the wall, Ember One. Never at it.", "a55along-1a"],
  ] },
  e55Heli: { who: 'enemy', lines: [
    ["Stay close to the wall! Closer! He won't dare!", "e55heli-1n"],
  ] },
  w55Bee: { who: 'wing', lines: [
    ["No more wasp. And not a crack in the window.", "w55bee-1a"],
  ] },
  a55Three: { who: 'awacs', lines: [
    ["All three are standing. You can breathe again, Ember One.", "a55three-1n"],
  ] },
  a55Free: { who: 'awacs', lines: [
    ["Now they're sending bombers for it, over the glacier. You can use missiles again.", "a55free-1n"],
  ] },
  v55Bombers: { who: 'evensong', lines: [
    ["They were told nobody lives below the wall. I'm telling them now. They're not answering.", "v55bombers-1n"],
  ] },
  a55Win: { who: 'awacs', lines: [
    ["Four villages are having breakfast, and they've got no idea why the windows shook.", "a55win-1n"],
  ] },
  a56Brief1: { who: 'awacs', lines: [
    ["There was one more charge, deep in the Third Step. Nobody saw it. It's still counting.", "a56brief1-1n"],
  ] },
  v56Brief2: { who: 'evensong', lines: [
    ["Nobody can get to it in time. The guy who planted it told me himself. He was crying.", "v56brief2-1n"],
  ] },
  a56Brief3: { who: 'awacs', lines: [
    ["You fly ahead of the water. Wake up Overwater, open the gates on the lower two, clear the road.", "a56brief3-1n"],
  ] },
  a56Go: { who: 'awacs', lines: [
    ["Overwater first, Ember One. Low over the roofs, with the burner on. They have to hear you.", "a56go-1n"],
  ] },
  w56Weep: { who: 'wing', lines: [
    ["The wall is weeping. Is it supposed to do that?", "w56weep-1a"],
  ] },
  a56Lower: { who: 'awacs', lines: [
    ["Lower. And louder. Make them hate you.", "a56lower-1a"],
  ] },
  d56First: { who: 'drover', lines: [
    ["Lights, lights! Somebody's yelling at you from a window. Good. Keep going.", "d56first-1n"],
  ] },
  d56Awake: { who: 'drover', lines: [
    ["They're up, and climbing the terraces in their pajamas. That was horribly loud. Thanks.", "d56awake-1n"],
  ] },
  v56Stop: { who: 'evensong', lines: [
    ["He's stopped counting.", "v56stop-1n"],
  ] },
  a56Gone: { who: 'awacs', lines: [
    ["It's gone! The Third Step's gone! Turn around and fly, Ember One!", "a56gone-1n"],
  ] },
  w56Look: { who: 'wing', lines: [
    ["It touched you! I saw it touch you!", "w56look-1a"],
  ] },
  a56Second: { who: 'awacs', lines: [
    ["Second Step. Three red counterweights, on the valley side. Shoot them off, and the gates come up.", "a56second-1n"],
  ] },
  a56Room: { who: 'awacs', lines: [
    ["The lake's dropping. That's room for the water. Every meter counts.", "a56room-1n"],
  ] },
  a56Hurry: { who: 'awacs', lines: [
    ["All three. Now let it come.", "a56hurry-1a"],
  ] },
  a56Over2: { who: 'awacs', lines: [
    ["It's over the Second Step. The wall's holding. One more, Ember One!", "a56over2-1n"],
  ] },
  d56Lake: { who: 'drover', lines: [
    ["Drover, on the last lake, with sixty people and a piano. I'd like to leave now.", "d56lake-1n"],
  ] },
  v56Tell: { who: 'evensong', lines: [
    ["I've told the gunners on the wall what's coming. They think it's a trick.", "v56tell-1n"],
  ] },
  a56Room2: { who: 'awacs', lines: [
    ["That's one gate. Keep going. It's not getting any smaller for you.", "a56room2-1n"],
  ] },
  v56Believe: { who: 'evensong', lines: [
    ["Now they believe me. They're running. Let them run.", "v56believe-1n"],
  ] },
  w56Hurry: { who: 'wing', lines: [
    ["Three rivers out of a wall. I'll never take a bath again.", "w56hurry-1n"],
  ] },
  d56Hall: { who: 'drover', lines: [
    ["The night shift's out, and up the hill. They forgot the cat. No, wait, they've got it.", "d56hall-1n"],
  ] },
  a56Over1: { who: 'awacs', lines: [
    ["And over the First. Both walls held. Nobody's left up there.", "a56over1-1n"],
  ] },
  d56Road: { who: 'drover', lines: [
    ["Five trucks in the gorge, and the Charter's blocked the road. They can't wait, Ember One.", "d56road-1n"],
  ] },
  e56Bar: { who: 'enemy', lines: [
    ["Nobody gets through without papers! What's that noise?", "e56bar-1n"],
  ] },
  a56Bar: { who: 'awacs', lines: [
    ["The barrier is down. Drive, drive, drive!", "a56bar-1a"],
  ] },
  w56Close: { who: 'wing', lines: [
    ["It's right behind the last one. I can see his lamps in the spray!", "w56close-1n"],
  ] },
  d56Lost: { who: 'drover', lines: [
    ["We lost one. Don't look. Go on to the next.", "d56lost-1n"],
  ] },
  d56Safe: { who: 'drover', lines: [
    ["They're out, on the high bank. Count them again for me, will you? Slow.", "d56safe-1n"],
  ] },
  a56Win: { who: 'awacs', lines: [
    ["The valley's wide here. Look, it's lying down, like an old dog. Nice flying, Ember One.", "a56win-1n"],
  ] },
  a54Brief1: { who: 'awacs', lines: [
    ["They're building a gun inside that mountain. We've never seen it. But we can hear the hammering.", "a54brief1-1n"],
  ] },
  b54Brief2: { who: 'boxnine', lines: [
    ["The noon freight's long and loud. Nobody looks at what comes into the tunnel behind it.", "b54brief2-1n"],
  ] },
  v54Brief3: { who: 'evensong', lines: [
    ["Three cranes in the roof are holding the barrel. Without them it's just really heavy.", "v54brief3-1n"],
  ] },
  b54Go: { who: 'boxnine', lines: [
    ["Noon freight's on the wall now, eight cars. Tuck in behind it, Ember One. Low.", "b54go-1n"],
  ] },
  b54Noon: { who: 'boxnine', lines: [
    ["It's four minutes late. It's always four minutes late. I've written letters.", "b54noon-1n"],
  ] },
  w54Slow: { who: 'wing', lines: [
    ["Stay behind it. As far as they know you're the last car.", "w54slow-1n"],
  ] },
  v54Seen: { who: 'evensong', lines: [
    ["Somebody counted the cars. He got to nine. There are guns at the mouth.", "v54seen-1n"],
  ] },
  w54In: { who: 'wing', lines: [
    ["It's in. Follow the red light. I'll meet you on the other side, I hope.", "w54in-1n"],
  ] },
  b54Middle: { who: 'boxnine', lines: [
    ["Look at the lights, not the walls. That's what I tell the drivers.", "b54middle-1n"],
  ] },
  a54Cranes: { who: 'awacs', lines: [
    ["Cranes, Ember One, in the roof, halfway in. Take them as they come.", "a54cranes-1n"],
  ] },
  w54What: { who: 'wing', lines: [
    ["What's that? Under the tarps, on the right. What is that?", "w54what-1n"],
  ] },
  v54Word: { who: 'evensong', lines: [
    ["They've got a word for it. The Stairkeeper. They say it quietly.", "v54word-1n"],
  ] },
  t54Lamps: { who: 'stationmaster', lines: [
    ["The upper tunnel's closed for maintenance. We're turning off the lights. Sorry.", "t54lamps-1n"],
  ] },
  b54Back: { who: 'boxnine', lines: [
    ["One crane's still holding it. Go back in from the top. I've got nothing scheduled. They might.", "b54back-1n"],
  ] },
  w54Dark: { who: 'wing', lines: [
    ["They turned the lights out!", "w54dark-1n"],
  ] },
  w54Light: { who: 'wing', lines: [
    ["There's a light in there. It's coming up. It's a train!", "w54light-1n"],
  ] },
  b54Again: { who: 'boxnine', lines: [
    ["It hasn't let go yet. Go around, one more time. The tunnel isn't going anywhere.", "b54again-1n"],
  ] },
  v54Chain: { who: 'evensong', lines: [
    ["It's hanging by one chain. They're all running. Give them the time it takes you to turn.", "v54chain-1n"],
  ] },
  w54Red: { who: 'wing', lines: [
    ["Every light in there's red now. I think they mean you.", "w54red-1n"],
  ] },
  a54Out: { who: 'awacs', lines: [
    ["The barrel's down. The powder's burning. Get out, Ember One, get out!", "a54out-1n"],
  ] },
  b54Gate: { who: 'boxnine', lines: [
    ["They're dropping the gate. It sticks, that gate. Go under it.", "b54gate-1n"],
  ] },
  w54Behind: { who: 'wing', lines: [
    ["It's right behind you!", "w54behind-1n"],
  ] },
  w54There: { who: 'wing', lines: [
    ["There you are. You're smoking. Looks good on you.", "w54there-1n"],
  ] },
  b54Shook: { who: 'boxnine', lines: [
    ["There goes my window. Eleven winters it held.", "b54shook-1n"],
  ] },
  t54Delay: { who: 'stationmaster', lines: [
    ["The Stairkeeper's running six days late. I don't do late.", "t54delay-1n"],
  ] },
  a54Win: { who: 'awacs', lines: [
    ["Six days, Ember One. That's what one crane is worth. Come home.", "a54win-1n"],
  ] },
  a58Brief1: { who: 'awacs', lines: [
    ["The big gun's shells come over this mountain, one to a bucket. There's no other way across.", "a58brief1-1n"],
  ] },
  b58Brief2: { who: 'boxnine', lines: [
    ["Nine kilometers of cable, and never late. I know the guys who run it. They'd rather not.", "b58brief2-1n"],
  ] },
  v58Brief3: { who: 'evensong', lines: [
    ["Their guns sit under concrete, under the cable. Nobody asked them what happens if something falls.", "v58brief3-1n"],
  ] },
  a58Go: { who: 'awacs', lines: [
    ["Nothing you've got goes through that roof, Ember One. Look at what's hanging over it.", "a58go-1n"],
  ] },
  a58Now: { who: 'awacs', lines: [
    ["Now. Shoot the bucket.", "a58now-1n"],
  ] },
  w58First: { who: 'wing', lines: [
    ["One bucket, one battery. I'd love to see them fill out that form.", "w58first-1n"],
  ] },
  v58Roof: { who: 'evensong', lines: [
    ["They're asking the yard if you're lost. The yard says you've got to be.", "v58roof-1n"],
  ] },
  b58Next: { who: 'boxnine', lines: [
    ["One every nineteen seconds. If you miss one, there's another. That's what a timetable is.", "b58next-1n"],
  ] },
  w58Miss: { who: 'wing', lines: [
    ["That made a nice hole. In nothing.", "w58miss-1n"],
  ] },
  b58Huts: { who: 'boxnine', lines: [
    ["Two more. Each one's got a hut next to it. My cable crew's in those. Please.", "b58huts-1n"],
  ] },
  b58Hut: { who: 'boxnine', lines: [
    ["That was a hut. Four men. If you're not sure, let the next one go by.", "b58hut-1n"],
  ] },
  t58Trade: { who: 'stationmaster', lines: [
    ["Passengers, please don't touch the freight on the ropeway while it's moving.", "t58trade-1n"],
  ] },
  v58Count: { who: 'evensong', lines: [
    ["One battery's stopped answering. The other one moved its lunch under the table.", "v58count-1n"],
  ] },
  w58Up: { who: 'wing', lines: [
    ["Two coming up from the yard. I'd keep the ridge between you and them.", "w58up-1n"],
  ] },
  t58Long: { who: 'stationmaster', lines: [
    ["The express for the big gun's leaving now. Everybody else, out of the way.", "t58long-1n"],
  ] },
  b58Grips: { who: 'boxnine', lines: [
    ["The long one hangs on two grips. Take the front one, and it hangs like a bell.", "b58grips-1a"],
  ] },
  w58Front: { who: 'wing', lines: [
    ["The front grip, Ember One. Get that early. Then stick with it.", "w58front-1n"],
  ] },
  w58Short: { who: 'wing', lines: [
    ["Short. There's one less hill, but there's still a yard.", "w58short-1n"],
  ] },
  t58Again: { who: 'stationmaster', lines: [
    ["A second long shell's leaving now. Sorry about the first one.", "t58again-1n"],
  ] },
  t58In: { who: 'stationmaster', lines: [
    ["The first long shell has arrived. On time. Thanks for riding with us.", "t58in-1n"],
  ] },
  r58Back: { who: 'rime', lines: [
    ["There aren't many of us left. There's enough snow for one more slide.", "r58back-1n"],
  ] },
  r58Out: { who: 'rime', lines: [
    ["That was the last of the white ones. Mind the cold.", "r58out-1a"],
  ] },
  a58Yard: { who: 'awacs', lines: [
    ["It's down in their yard. Get away from the cable, Ember One. All of it.", "a58yard-1n"],
  ] },
  b58Quiet: { who: 'boxnine', lines: [
    ["The cable's stopped. Eleven winters I've been hearing it. Listen to that.", "b58quiet-1n"],
  ] },
  t58Late: { who: 'stationmaster', lines: [
    ["The ropeway's closed until further notice. I'm going to remember this.", "t58late-1n"],
  ] },
  a58Win: { who: 'awacs', lines: [
    ["No more shells coming over this mountain. The cable crew's walking home.", "a58win-1n"],
  ] },
  a59Brief1: { who: 'awacs', lines: [
    ["There are six hundred people on one train at the top of the pass. The railroad guys stole it.", "a59brief1-1n"],
  ] },
  b59Brief2: { who: 'boxnine', lines: [
    ["Borrowed. The Stationmaster set every signal to red. A train stops at a red light. Even ours.", "b59brief2-1n"],
  ] },
  v59Brief3: { who: 'evensong', lines: [
    ["They want it back. They didn't say what for. Get it as far as the Harp.", "v59brief3-1n"],
  ] },
  b59Go: { who: 'boxnine', lines: [
    ["Last train, all doors closed. The light ahead is red, Ember One. Would you mind?", "b59go-1n"],
  ] },
  b59First: { who: 'boxnine', lines: [
    ["Line's clear. I've wanted to do that to a light for eleven winters.", "b59first-1n"],
  ] },
  w59Heli: { who: 'wing', lines: [
    ["Choppers, coming for the train. They like it slow. So don't let it go slow.", "w59heli-1n"],
  ] },
  w59People: { who: 'wing', lines: [
    ["You can see them in the windows. Somebody hung a coat over the lamp.", "w59people-1n"],
  ] },
  b59Winters: { who: 'boxnine', lines: [
    ["No, I'm staying in the box. A line without a signalman's just iron.", "b59winters-1n"],
  ] },
  b59Stands: { who: 'boxnine', lines: [
    ["It's stopped. The driver follows the rules, no matter who wrote them. Take the light out, please.", "b59stands-1n"],
  ] },
  w59Stands: { who: 'wing', lines: [
    ["It stopped, and the thing behind it didn't. The lamp, Ember One!", "w59stands-1n"],
  ] },
  b59In: { who: 'boxnine', lines: [
    ["Into the Bore. One minute in the mountain. Make sure somebody's at the other end.", "b59in-1n"],
  ] },
  v59Block: { who: 'evensong', lines: [
    ["They pushed two tank cars onto the rails, at the lower mouth. Then they ran.", "v59block-1n"],
  ] },
  b59Bore: { who: 'boxnine', lines: [
    ["Three kilometers in the dark. They sing in there, I hear. It helps.", "b59bore-1n"],
  ] },
  b59Push: { who: 'boxnine', lines: [
    ["The box at the Bore's ringing. They're sending an engine up, with two more cars.", "b59push-1n"],
  ] },
  w59Clear: { who: 'wing', lines: [
    ["The rails are clear. Here come its lights.", "w59clear-1n"],
  ] },
  w59Out: { who: 'wing', lines: [
    ["It's out, and it's going like the wind. Get ahead of it.", "w59out-1n"],
  ] },
  t59Red: { who: 'stationmaster', lines: [
    ["Attention. Every signal on the lower line's red. All trains, stop where you are.", "t59red-1n"],
  ] },
  v59What: { who: 'evensong', lines: [
    ["Something just went past High Halt. The snow's coming off the walls. See its lights?", "v59what-1n"],
  ] },
  t59Behind: { who: 'stationmaster', lines: [
    ["The Stairkeeper's rolling. It doesn't stop for signals. Sorry for the trouble.", "t59behind-1n"],
  ] },
  v59Jets: { who: 'evensong', lines: [
    ["Fighters, up the valley. They were told it's full of soldiers.", "v59jets-1n"],
  ] },
  b59Hit: { who: 'boxnine', lines: [
    ["One car's dark. They scooted over. There's room, if everybody's polite.", "b59hit-1n"],
  ] },
  w59Hit: { who: 'wing', lines: [
    ["They can't take much more of that.", "w59hit-1n"],
  ] },
  w59Fire: { who: 'wing', lines: [
    ["They're shooting at the train!", "w59fire-1n"],
  ] },
  w59Close: { who: 'wing', lines: [
    ["It's right behind them. No more stops.", "w59close-1n"],
  ] },
  v59Lights: { who: 'evensong', lines: [
    ["Those lights on the walls are for the gun. What they hold, it hits.", "v59lights-1a"],
  ] },
  b59Shell: { who: 'boxnine', lines: [
    ["That was meant for the locomotive.", "b59shell-1a"],
  ] },
  v59Dark: { who: 'evensong', lines: [
    ["The lights are out. Now it's shooting at the sound of a train.", "v59dark-1n"],
  ] },
  b59Eleven: { who: 'boxnine', lines: [
    ["Last car clear at six fourteen and nine seconds. The mountain, at six fourteen and twenty.", "b59eleven-1n"],
  ] },
  w59Hands: { who: 'wing', lines: [
    ["They're waving. All of them. There's a kid with a railroad hat.", "w59hands-1n"],
  ] },
  b59Book: { who: 'boxnine', lines: [
    ["I'm writing it in the book. Last train down, six hundred passengers. On time.", "b59book-1n"],
  ] },
  b59Win: { who: 'boxnine', lines: [
    ["Thanks, Ember One. A train's for people. I've always said so.", "b59win-1n"],
  ] },
  a57Brief1: { who: 'awacs', lines: [
    ["The people from the flooded villages have been sleeping at Nine Bells. Tonight they're walking out, over Lantern Saddle.", "a57brief1-1n"],
  ] },
  v57Brief2: { who: 'evensong', lines: [
    ["The Charter wants them back. It's sending gliders: no engine, no heat, no sound. Nothing for a missile to find.", "v57brief2-1n"],
  ] },
  b57Brief3: { who: 'boxnine', lines: [
    ["The monks have nine bells. Eight are for the winds. The ninth one I've never heard.", "b57brief3-1n"],
  ] },
  a57Go: { who: 'awacs', lines: [
    ["There they are, Ember One. Four hundred lanterns. Follow them up to the saddle, and go easy.", "a57go-1n"],
  ] },
  b57First: { who: 'boxnine', lines: [
    ["Nine Bells is on the phone. That was the north bell. Something's coming from the north.", "b57first-1n"],
  ] },
  v57Shadow: { who: 'evensong', lines: [
    ["Look at the snow, not the sky. The moon draws them for you.", "v57shadow-1n"],
  ] },
  w57Gun: { who: 'wing', lines: [
    ["I've got no tone on that. Nothing at all. It'll have to be the gun.", "w57gun-1n"],
  ] },
  b57Two: { who: 'boxnine', lines: [
    ["Two bells at once. The brother who rings them is seventy. He's running.", "b57two-1n"],
  ] },
  v57Snow: { who: 'evensong', lines: [
    ["They come down in deep snow. They'll be cold, but alive. Keep going.", "v57snow-1n"],
  ] },
  v57Land: { who: 'evensong', lines: [
    ["One's down next to the path. Forty lanterns just went out.", "v57land-1n"],
  ] },
  b57Last: { who: 'boxnine', lines: [
    ["One more of those and they turn back. There's nothing to turn back to.", "b57last-1n"],
  ] },
  w57People: { who: 'wing', lines: [
    ["Careful with the gun. Those are people down there.", "w57people-1a"],
  ] },
  b57Stop: { who: 'boxnine', lines: [
    ["They stopped. The wind covered the path, and the posts are dark.", "b57stop-1n"],
  ] },
  a57Light: { who: 'awacs', lines: [
    ["Then show them, Ember One. Landing light on, low along the posts.", "a57light-1a"],
  ] },
  b57Lit: { who: 'boxnine', lines: [
    ["They can see it. They're walking.", "b57lit-1n"],
  ] },
  v57Tugs: { who: 'evensong', lines: [
    ["Here come the rest, still on their ropes. The ones in front have engines, Ember One.", "v57tugs-1a"],
  ] },
  w57Rope: { who: 'wing', lines: [
    ["That's the tug gone, and everything it was pulling.", "w57rope-1n"],
  ] },
  b57Ninth: { who: 'boxnine', lines: [
    ["That's the ninth. They ring it when the sky is empty. I've waited eleven winters.", "b57ninth-1n"],
  ] },
  b57Win: { who: 'boxnine', lines: [
    ["The hut under the Harp counted them. Four hundred and one. It's a girl.", "b57win-1n"],
  ] },
  a60Brief1: { who: 'awacs', lines: [
    ["It left the Charter at six. Thirteen cars, all four rails, and a gun that moves mountains.", "a60brief1-1n"],
  ] },
  b60Brief2: { who: 'boxnine', lines: [
    ["Thirteen past seven on the Harp. The Stationmaster's never late. I've been hoping for thirty years.", "b60brief2-1n"],
  ] },
  v60Brief3: { who: 'evensong', lines: [
    ["From the Harp it can reach the dams, the towns, and everybody you've brought down.", "v60brief3-1n"],
  ] },
  a60Go: { who: 'awacs', lines: [
    ["Nothing on the line, Ember One. No train, no birds. I don't like it.", "a60go-1n"],
  ] },
  b60Rails: { who: 'boxnine', lines: [
    ["The rails are singing. I've heard them sing for trains. Never like this.", "b60rails-1n"],
  ] },
  i60Snow: { who: 'whistler', lines: [
    ["Is it me, or is the snow coming off that mountain by itself?", "i60snow-1a"],
  ] },
  b60Red: { who: 'boxnine', lines: [
    ["Every lamp on the line has gone red. I didn't do that.", "b60red-1n"],
  ] },
  w60Street: { who: 'wing', lines: [
    ["That's not a train. That's a street.", "w60street-1n"],
  ] },
  i60With: { who: 'whistler', lines: [
    ["Whistler and Ember Two, coming up the valley. Mind if we shoot at your train?", "i60with-1a"],
  ] },
  b60Bore: { who: 'boxnine', lines: [
    ["It's in the Bore now. Follow it, or wait for it at the bottom.", "b60bore-1n"],
  ] },
  b60Out: { who: 'boxnine', lines: [
    ["Now. The lower mouth. Now.", "b60out-1a"],
  ] },
  v60Harp: { who: 'evensong', lines: [
    ["It stopped on the Harp. It doesn't need to go any farther. It can see everything from there.", "v60harp-1n"],
  ] },
  v60Shell: { who: 'evensong', lines: [
    ["That one was for Stairfoot. It fell short. The next one won't.", "v60shell-1n"],
  ] },
  a60Near: { who: 'awacs', lines: [
    ["One more shell and the towns are gone, Ember One.", "a60near-1a"],
  ] },
  v60Leave: { who: 'evensong', lines: [
    ["Her people are getting off the last car. She told them to. She's staying.", "v60leave-1n"],
  ] },
  b60Clocks: { who: 'boxnine', lines: [
    ["Her clocks stopped. All of them. That's never happened.", "b60clocks-1n"],
  ] },
  b60Board: { who: 'boxnine', lines: [
    ["Box Nine to all stations. The six fifteen's running from Underledge today. It'll be late. Nobody cares.", "b60board-1n"],
  ] },
  a60Win: { who: 'awacs', lines: [
    ["Four towns are fighting over who gets to build the new bridge. I call that peace, Ember One.", "a60win-1n"],
  ] },
  b60End1: { who: 'boxnine', lines: [
    ["She walked down to Underledge all by herself, along the tracks. She asked them what time it was.", "b60end1-1n"],
  ] },
  v60End2: { who: 'evensong', lines: [
    ["There's a timetable in her cabin. The last page is for ships. They go to Smokeholm.", "v60end2-1n"],
  ] },
  a60End3: { who: 'awacs', lines: [
    ["So that's where the shells were going. Get some sleep, Ember One. It's warmer there.", "a60end3-1n"],
  ] },
  skHow: { who: 'awacs', lines: [
    ["Batteries on the roofs, front and rear. Take those first, Ember One.", "skhow-1a"],
  ] },
  skUnder: { who: 'awacs', lines: [
    ["Its guns can't look down. Stay below the rails when you cross it.", "skunder-1n"],
  ] },
  skShell: { who: 'awacs', lines: [
    ["The gun's going up. It wants the mountain over your head. Get out from under!", "skshell-1n"],
  ] },
  skSide: { who: 'awacs', lines: [
    ["Broadside, all along it! Climb, or drop below the rails!", "skside-1a"],
  ] },
  skPlough: { who: 'awacs', lines: [
    ["You're right in front of the plow. Get off the line!", "skplough-1n"],
  ] },
  skSky: { who: 'awacs', lines: [
    ["It's firing straight up. Get down into the valley, now!", "sksky-1n"],
  ] },
  skVents: { who: 'awacs', lines: [
    ["Its engines have to blow off steam. When those flaps open, hit them!", "skvents-1n"],
  ] },
  skRun: { who: 'awacs', lines: [
    ["All four engines are out. Nothing's holding it. It's running for the Harp!", "skrun-1n"],
  ] },
  skOpen: { who: 'awacs', lines: [
    ["The breech is opening. Ember One, is that a clock?", "skopen-1a"],
  ] },
  skClock: { who: 'evensong', lines: [
    ["Every clock on that train takes its time from this one. So does every fuse.", "skclock-1a"],
  ] },
  skFall: { who: 'awacs', lines: [
    ["The Harp's going! Get away from it, get away!", "skfall-1n"],
  ] },
  skWing: { who: 'wing', lines: [
    ["It just keeps coming out of that tunnel.", "skwing-1a"],
  ] },
  skWing2: { who: 'wing', lines: [
    ["Look at the gun. It's still standing.", "skwing2-1n"],
  ] },
  skCapt0: { who: 'stationmaster', lines: [
    ["The Stairkeeper, for all stations to the coast, is now arriving. Stay off the tracks.", "skcapt0-1n"],
  ] },
  skCapt1: { who: 'stationmaster', lines: [
    ["The front batteries are out of service. The train's still on time.", "skcapt1-1n"],
  ] },
  skTwo: { who: 'stationmaster', lines: [
    ["Two engines are canceled. And we're not sorry.", "sktwo-1n"],
  ] },
  skHarp: { who: 'stationmaster', lines: [
    ["This train ends here. The gun doesn't.", "skharp-1n"],
  ] },
  skHands: { who: 'stationmaster', lines: [
    ["Take your hands off my clock!", "skhands-1a"],
  ] },
  skCapt3: { who: 'stationmaster', lines: [
    ["What time is it? Somebody tell me what time it is.", "skcapt3-1a"],
  ] },
  skHit1: { who: 'stationmaster', lines: [
    ["Falling rock on the line. We did announce it.", "skhit1-1n"],
  ] },
  skMiss1: { who: 'stationmaster', lines: [
    ["You're early. Nobody's early on my line.", "skmiss1-1n"],
  ] },
  skHit2: { who: 'stationmaster', lines: [
    ["Passengers, please don't stand next to the train.", "skhit2-1n"],
  ] },
  skMiss2: { who: 'stationmaster', lines: [
    ["Second battery, you're eleven seconds late.", "skmiss2-1n"],
  ] },
  skHit3: { who: 'stationmaster', lines: [
    ["We keep the line clear. We always do.", "skhit3-1n"],
  ] },
  skMiss3: { who: 'stationmaster', lines: [
    ["Off the rails again. Suit yourself.", "skmiss3-1n"],
  ] },
  skTown: { who: 'stationmaster', lines: [
    ["The next shell is for Stairfoot, calling at Underledge.", "sktown-1a"],
  ] },
  w58Hangs: { who: 'wing', lines: [
    ["It hangs by one. Now wait. Not yet. Let it get to the yard.", "w58hangs-1a"],
  ] },
  wonTs19: { who: 'awacs', lines: [
    ["The Turnstone's yours, Ember One. Whatever they throw at you, throw it right back.", "wonts19-1n"],
  ] },
  wonCl29: { who: 'awacs', lines: [
    ["The Celandine's yours. Take your time, Ember One. Nobody else is going to have any.", "woncl29-1n"],
  ] },
  wonTd28: { who: 'awacs', lines: [
    ["The Thistledown's yours. That makes three of you. Try to get along.", "wontd28-1n"],
  ] },
  wonHl12: { who: 'awacs', lines: [
    ["The Hemlock's yours. They won't see it. I didn't either, and I was told where to look.", "wonhl12-1n"],
  ] },
  wonOr66: { who: 'awacs', lines: [
    ["The Outrigger's yours, Ember One. Please be sure before you let go.", "wonor66-1n"],
  ] },
  wonLv94: { who: 'awacs', lines: [
    ["The Levanter's yours. Give the windows some warning.", "wonlv94-1n"],
  ] },
  wonWr35: { who: 'awacs', lines: [
    ["The Windrow's yours. One pass along the road, Ember One, and look back.", "wonwr35-1n"],
  ] },
  wonFt83: { who: 'awacs', lines: [
    ["The Fetch is all yours. I've got two of you on my screen. I trust one of them.", "wonft83-1n"],
  ] },
  wonBr83: { who: 'awacs', lines: [
    ["The Bradawl's yours. Line them up, Ember One. It only needs one hole.", "wonbr83-1n"],
  ] },
  wonEb70: { who: 'awacs', lines: [
    ["The Eyebright's yours. If it's out there, you'll be the first to know.", "woneb70-1n"],
  ] },
  wonSk62: { who: 'awacs', lines: [
    ["The Spindrift's yours. You can get it wet, Ember One. That's the idea.", "wonsk62-1n"],
  ] },
  wonTh92: { who: 'awacs', lines: [
    ["The Thornback's yours. Stick close to whoever needs it.", "wonth92-1n"],
  ] },
  wonMw46: { who: 'awacs', lines: [
    ["The Moonwort's yours. Go up first, Ember One. The rest is falling.", "wonmw46-1n"],
  ] },
  wonAg83: { who: 'awacs', lines: [
    ["The Auger's yours. If they're under a mountain, that's the mountain's bad luck.", "wonag83-1n"],
  ] },
  wonPr87: { who: 'awacs', lines: [
    ["The Parhelion's yours. From up there, Ember One, they're all below you.", "wonpr87-1n"],
  ] },
  wonLf66: { who: 'awacs', lines: [
    ["The Windlass is all yours. Don't stand still for long, Ember One.", "wonlf66-1n"],
  ] },
  wonJk17: { who: 'awacs', lines: [
    ["The Jackknife's yours. Watch your fingers.", "wonjk17-1n"],
  ] },
  wonEl64: { who: 'awacs', lines: [
    ["The Corposant's yours. Keep it away from my antennas.", "wonel64-1n"],
  ] },
  wonBk61: { who: 'awacs', lines: [
    ["The Bodkin's yours. Tight streets, Ember One. It fits.", "wonbk61-1n"],
  ] },
  wonCg66: { who: 'awacs', lines: [
    ["The Changeling's yours. I wouldn't trust it either.", "woncg66-1n"],
  ] },
  wonSq64: { who: 'awacs', lines: [
    ["The Squall's yours. Twelve doors, Ember One. Count them shut.", "wonsq64-1n"],
  ] },
  wonHr61: { who: 'awacs', lines: [
    ["The Haar's yours. Wave, so I know where you are.", "wonhr61-1n"],
  ] },
  wonMs87: { who: 'awacs', lines: [
    ["The Marlinspike's yours. You'll want to be a long way off.", "wonms87-1n"],
  ] },
  wonQt90: { who: 'awacs', lines: [
    ["The Quoit's yours. Don't look into it, Ember One. I did.", "wonqt90-1n"],
  ] },
  a61Brief1: { who: 'awacs', lines: [
    ["This is Smokeholm. Everything the Charter's factories made got shipped out here, to a volcano.", "a61brief1-1a"],
  ] },
  v61Brief2: { who: 'evensong', lines: [
    ["There's a battery every mile along that beach. They lock on to anything over the water.", "v61brief2-1a"],
  ] },
  a61Brief3: { who: 'awacs', lines: [
    ["Our boats land on the black sand. Take out the batteries, then keep the boats dry.", "a61brief3-1a"],
  ] },
  a61Go: { who: 'awacs', lines: [
    ["Morning, Ember One. That's Smokeholm. Yeah, it's on fire. It's always on fire.", "a61go-1a"],
  ] },
  w61What: { who: 'wing', lines: [
    ["Hold on. What is that? In the smoke, behind the ridge.", "w61what-1a"],
  ] },
  a61Chart: { who: 'awacs', lines: [
    ["That's not on the chart.", "a61chart-1a"],
  ] },
  v61She: { who: 'evensong', lines: [
    ["On their radio they call it \"she.\" Nobody says what she is.", "v61she-1a"],
  ] },
  a61Lock: { who: 'awacs', lines: [
    ["Batteries on the beach, and they've got you. Get down low, over the lava.", "a61lock-1a"],
  ] },
  a61Low: { who: 'awacs', lines: [
    ["Lower, Ember One. Right down over the red stuff. I know how that sounds.", "a61low-1a"],
  ] },
  w61Blind: { who: 'wing', lines: [
    ["It just lost you! It went right for the lava!", "w61blind-1a"],
  ] },
  a61Why: { who: 'awacs', lines: [
    ["They aim at heat. Low over the lava, you're just a little more heat.", "a61why-1a"],
  ] },
  a61Cook: { who: 'awacs', lines: [
    ["Off the lava, Ember One! Your wings are cooking. Go cool down somewhere.", "a61cook-1a"],
  ] },
  v61Back: { who: 'evensong', lines: [
    ["Their concrete faces the sea. Nobody figured on company from the lava side.", "v61back-1a"],
  ] },
  e61Where: { who: 'enemy', lines: [
    ["Where'd he go? He was right there! All I've got is lava!", "e61where-1a"],
  ] },
  w61Two: { who: 'wing', lines: [
    ["Two down, two to go. I can't believe that works.", "w61two-1a"],
  ] },
  v61Up: { who: 'evensong', lines: [
    ["Two fighters are up from the Works. They won't find you in there either.", "v61up-1a"],
  ] },
  a61Boats: { who: 'awacs', lines: [
    ["Quiet enough. The boats are going in, Ember One. Keep them dry.", "a61boats-1a"],
  ] },
  w61Six: { who: 'wing', lines: [
    ["Six boats. That's a hundred and eighty people sitting in soup cans.", "w61six-1a"],
  ] },
  v61Hide: { who: 'evensong', lines: [
    ["Careful. Those two learned it from you. They're hiding over the lava.", "v61hide-1a"],
  ] },
  w61Gun: { who: 'wing', lines: [
    ["You can't lock him in there. Use the gun, or wait till he comes out.", "w61gun-1a"],
  ] },
  a61Ends: { who: 'awacs', lines: [
    ["The last two batteries just woke up, one at each end. They're shooting at the boats.", "a61ends-1a"],
  ] },
  w61Got: { who: 'wing', lines: [
    ["Got him! Right as he came out of the oven!", "w61got-1a"],
  ] },
  x61Half: { who: 'wing3', lines: [
    ["Halfway in. Somebody in the second boat is singing. Badly.", "x61half-1a"],
  ] },
  f61Boats: { who: 'forgemaster', lines: [
    ["Boats, too? You should've called ahead! I would've put coffee on.", "f61boats-1a"],
  ] },
  a61Hit: { who: 'awacs', lines: [
    ["A boat's hit. They're still coming.", "a61hit-1a"],
  ] },
  w61Lost: { who: 'wing', lines: [
    ["We lost one. Get the rest of them in.", "w61lost-1a"],
  ] },
  a61Ashore: { who: 'awacs', lines: [
    ["First boat's on the sand. They're out, and they're running.", "a61ashore-1a"],
  ] },
  f61Hello: { who: 'forgemaster', lines: [
    ["Visitors! Come in, come in! Mind the lava, would you? It's brand new.", "f61hello-1a"],
  ] },
  a61Win: { who: 'awacs', lines: [
    ["Everybody's ashore. And that thing behind the ridge? It just moved.", "a61win-1a"],
  ] },
  t62Brief1: { who: 'tremor', lines: [
    ["Hi! I'm Tremor. I watch the mountain. I've got five thermometers and nobody to drop them.", "t62brief1-1a"],
  ] },
  a62Brief2: { who: 'awacs', lines: [
    ["Five holes in the ground, Ember One. Fly in, let go, fly out. That's really all it is.", "a62brief2-1a"],
  ] },
  t62Brief3: { who: 'tremor', lines: [
    ["The last one's Old Smoke. She hasn't coughed since Tuesday. She'll be fine. Probably.", "t62brief3-1a"],
  ] },
  t62Go: { who: 'tremor', lines: [
    ["Okay, okay, okay. Start with the Thumb. It's big, it's dead, you can't miss it.", "t62go-1a"],
  ] },
  t62Hut: { who: 'tremor', lines: [
    ["That's my hut, up on the rim! I'm waving! Rock your wings if you see me!", "t62hut-1a"],
  ] },
  t62Waved: { who: 'tremor', lines: [
    ["You waved! Nobody ever waves! Okay. Okay. Science.", "t62waved-1a"],
  ] },
  t62Thumb: { who: 'tremor', lines: [
    ["It's in! Eighty degrees. That's just a nice day at the beach.", "t62thumb-1a"],
  ] },
  t62Slot: { who: 'tremor', lines: [
    ["Now the Seam. It's a crack. Fly along it, and get down below the edge.", "t62slot-1a"],
  ] },
  t62Slot2: { who: 'tremor', lines: [
    ["Six hundred and forty! In a crack! That's so cool. It's not good, but it's so cool.", "t62slot2-1a"],
  ] },
  t62Kettle: { who: 'tremor', lines: [
    ["That's the Kettle. Go low over the top when the steam stops. Not when it doesn't.", "t62kettle-1a"],
  ] },
  t62Wait: { who: 'tremor', lines: [
    ["Not now, not now! Let it blow off first!", "t62wait-1a"],
  ] },
  t62Spit: { who: 'tremor', lines: [
    ["It spit it right back out! Rude. I've got more. Try again.", "t62spit-1a"],
  ] },
  t62In3: { who: 'tremor', lines: [
    ["It's in! Right in the spout! Who does that?", "t62in3-1a"],
  ] },
  w62Watch: { who: 'wing', lines: [
    ["I'm just gonna watch this one from up here.", "w62watch-1a"],
  ] },
  t62Arch: { who: 'tremor', lines: [
    ["Next one's under the arch, by the beach. Go straight through. It's wider than it looks.", "t62arch-1a"],
  ] },
  t62In4: { who: 'tremor', lines: [
    ["Right down the drain! I love you. I mean, good job.", "t62in4-1a"],
  ] },
  v62Smoke: { who: 'evensong', lines: [
    ["Three of theirs just came up out of the smoke. They live in there. Nobody lives in there.", "v62smoke-1a"],
  ] },
  c62Who: { who: 'clinker', lines: [
    ["Well, look who's in our smoke. Lost something down a hole, buddy?", "c62who-1a"],
  ] },
  c62Bye: { who: 'clinker', lines: [
    ["Oh, he's good. He's good! Leave him. We'll see you in the dark.", "c62bye-1a"],
  ] },
  t62Old: { who: 'tremor', lines: [
    ["Okay, now her. Down over the rim, drop it in, and get out quick. Really quick.", "t62old-1a"],
  ] },
  w62Know: { who: 'wing', lines: [
    ["That's a volcano. You know that, right? Just checking.", "w62know-1a"],
  ] },
  t62In5: { who: 'tremor', lines: [
    ["It's in! Wait. My needle's going nuts. Get out. Get out of there!", "t62in5-1a"],
  ] },
  t62Cough: { who: 'tremor', lines: [
    ["She coughed! She coughed at you! Oh, that's bad. That's so cool, but it's bad.", "t62cough-1a"],
  ] },
  t62Pull: { who: 'tremor', lines: [
    ["You know what's weird? All five go up and down together. Every nine seconds. Mountains don't do that.", "t62pull-1a"],
  ] },
  v62Pumps: { who: 'evensong', lines: [
    ["No. Mountains don't. Pumps do.", "v62pumps-1a"],
  ] },
  a62Win: { who: 'awacs', lines: [
    ["Somebody's hooked up to that mountain, Ember One. Come on home.", "a62win-1a"],
  ] },
  a63Brief1: { who: 'awacs', lines: [
    ["Three foundries, right beside a river of lava. They cast that thing's ribs in there.", "a63brief1-1a"],
  ] },
  t63Brief2: { who: 'tremor', lines: [
    ["It's only held back by gates! You open a gate, and lava does what lava does.", "t63brief2-1a"],
  ] },
  a63Brief3: { who: 'awacs', lines: [
    ["One warning. On the west bank there's huts. Six hundred people. The lava doesn't go there.", "a63brief3-1a"],
  ] },
  a63Go: { who: 'awacs', lines: [
    ["Dark night, Ember One. Just follow the lava up. You really can't miss it.", "a63go-1a"],
  ] },
  t63Low: { who: 'tremor', lines: [
    ["It's so pretty from up here! Sorry. It's two thousand degrees. Stay up a little.", "t63low-1a"],
  ] },
  w63Light: { who: 'wing', lines: [
    ["You could read a newspaper by this.", "w63light-1a"],
  ] },
  a63Three: { who: 'awacs', lines: [
    ["There's a fork coming up. See the big steel gate, on the right? Put something through it.", "a63three-1a"],
  ] },
  t63Goes: { who: 'tremor', lines: [
    ["There it goes! Give it twenty seconds. Lava's never in a hurry. It's just never late.", "t63goes-1a"],
  ] },
  e63Run: { who: 'enemy', lines: [
    ["It's coming down the channel! Out! Everybody out!", "e63run-1a"],
  ] },
  f63Three: { who: 'forgemaster', lines: [
    ["Oh, not Number Three! Forty years I've been building things, and nobody's ever flooded one.", "f63three-1a"],
  ] },
  a63Two: { who: 'awacs', lines: [
    ["Second fork. You want the gate on the right. The bank on the left goes to the huts.", "a63two-1a"],
  ] },
  v63Lift: { who: 'evensong', lines: [
    ["They're sending lifters with a block, to shut it again. Don't let them stop over it.", "v63lift-1a"],
  ] },
  a63Hover: { who: 'awacs', lines: [
    ["He's right over the gate. Get him off there!", "a63hover-1a"],
  ] },
  w63Shut: { who: 'wing', lines: [
    ["They dropped it. It's shut. Hit it again, One.", "w63shut-1a"],
  ] },
  a63Wrong: { who: 'awacs', lines: [
    ["Wrong side, Ember One! That way's the huts!", "a63wrong-1a"],
  ] },
  t63Rock2: { who: 'tremor', lines: [
    ["There's a big loose rock over that channel. Knock it in! It'll plug it!", "t63rock2-1a"],
  ] },
  v63Blew: { who: 'evensong', lines: [
    ["They blew the west bank themselves. It's running for the Rows. They know who lives there.", "v63blew-1a"],
  ] },
  t63Rock: { who: 'tremor', lines: [
    ["Okay, okay. The big rock, hanging over the channel. Drop it in! Now would be great!", "t63rock-1a"],
  ] },
  a63Other: { who: 'awacs', lines: [
    ["There goes the other one, at the second fork! Same trick, One. Find the rock.", "a63other-1a"],
  ] },
  a63Hurry: { who: 'awacs', lines: [
    ["It's almost at the huts, Ember One. The rock. Now.", "a63hurry-1a"],
  ] },
  t63Shut: { who: 'tremor', lines: [
    ["It stopped! It stopped! Oh, look at them wave. I'm not crying, it's ash.", "t63shut-1a"],
  ] },
  a63Last: { who: 'awacs', lines: [
    ["That leaves one gate, and a whole lot of lava behind it. Two winches hold it shut.", "a63last-1a"],
  ] },
  f63Hey: { who: 'forgemaster', lines: [
    ["Now listen, my friend. That's my best foundry. Couldn't we talk about this?", "f63hey-1a"],
  ] },
  w63One: { who: 'wing', lines: [
    ["One winch gone. It's hanging crooked.", "w63one-1a"],
  ] },
  t63All: { who: 'tremor', lines: [
    ["That's the whole river! It's got nowhere else to go!", "t63all-1a"],
  ] },
  f63Mold: { who: 'forgemaster', lines: [
    ["The molds. All my beautiful molds. Well. She's already finished, you know.", "f63mold-1a"],
  ] },
  a63Win: { who: 'awacs', lines: [
    ["Three for three, and nobody's hut got warm. Did he just say she's finished?", "a63win-1a"],
  ] },
  a64Brief1: { who: 'awacs', lines: [
    ["It's noon over Greyling, and it's pitch dark. The whole sky's full of ash.", "a64brief1-1a"],
  ] },
  d64Brief2: { who: 'drover', lines: [
    ["Nine hundred folks, three flying boats, and I can't see my own nose. I could use a lamp.", "d64brief2-1a"],
  ] },
  a64Brief3: { who: 'awacs', lines: [
    ["You're the lamp, Ember One. Fly ahead of them, nice and slow. They'll follow you anywhere.", "a64brief3-1a"],
  ] },
  a64Go: { who: 'awacs', lines: [
    ["Greyling's right below you. Get out in front of the boats with your lights on.", "a64go-1a"],
  ] },
  d64Up: { who: 'drover', lines: [
    ["Drover One, rolling. Two and Three are right behind me. I sure hope you're out there.", "d64up-1a"],
  ] },
  a64Front: { who: 'awacs', lines: [
    ["In front of them, Ember One. They can only see what's ahead.", "a64front-1a"],
  ] },
  d64See: { who: 'drover', lines: [
    ["There you are! Two white, one red. We're right behind you, wherever you're going.", "d64see-1a"],
  ] },
  d64Kid: { who: 'drover', lines: [
    ["There's a little girl up here with me. She says you blink too much.", "d64kid-1a"],
  ] },
  a64Lantern: { who: 'awacs', lines: [
    ["Greyling's fishermen went out ahead. There's a lantern in every gap. Just go from one to the next.", "a64lantern-1a"],
  ] },
  d64Slow: { who: 'drover', lines: [
    ["Easy, easy! This old tub's got two speeds, and you're not one of them.", "d64slow-1a"],
  ] },
  d64Lost: { who: 'drover', lines: [
    ["We lost you. I'm holding this heading, but I don't love it.", "d64lost-1a"],
  ] },
  d64Hold: { who: 'drover', lines: [
    ["Go get them! I can hold it straight for ten seconds or so.", "d64hold-1a"],
  ] },
  d64Blind: { who: 'drover', lines: [
    ["Where are you? I've got nothing but ash up here!", "d64blind-1a"],
  ] },
  d64Again: { who: 'drover', lines: [
    ["Got you again. Don't do that.", "d64again-1a"],
  ] },
  d64There: { who: 'drover', lines: [
    ["There he is! Okay. Okay. We're back on you.", "d64there-1a"],
  ] },
  d64Ash: { who: 'drover', lines: [
    ["We're in the thick of it! The engines are choking!", "d64ash-1a"],
  ] },
  d64Wide: { who: 'drover', lines: [
    ["Drover Three's swinging wide. Not so sharp in the turns, please.", "d64wide-1a"],
  ] },
  a64High: { who: 'awacs', lines: [
    ["Too high. There's nothing but ash up there. Come back down.", "a64high-1a"],
  ] },
  a64Bolt: { who: 'awacs', lines: [
    ["See the air crackling up ahead? That's where it's going to hit. Go around it.", "a64bolt-1a"],
  ] },
  v64Lights: { who: 'evensong', lines: [
    ["Two of theirs are up. They can't see either. They're looking for your lights.", "v64lights-1a"],
  ] },
  w64Clear: { who: 'wing', lines: [
    ["That's all of them. Go get your ducklings.", "w64clear-1a"],
  ] },
  d64Third: { who: 'drover', lines: [
    ["Drover Three just went dark! Lightning. She's lost everything, and she's drifting off into the ash!", "d64third-1a"],
  ] },
  a64Flare: { who: 'awacs', lines: [
    ["She's shooting flares. Go where the last one was. We'll circle here.", "a64flare-1a"],
  ] },
  d64Found: { who: 'drover', lines: [
    ["She sees you! She says she'll never complain about blinking again.", "d64found-1a"],
  ] },
  d64Three: { who: 'drover', lines: [
    ["One, two, three. That's everybody. Can we please get out of here?", "d64three-1a"],
  ] },
  d64Down: { who: 'drover', lines: [
    ["We've got a boat down on the water. The fishermen are pulling them out. Keep going.", "d64down-1a"],
  ] },
  t64Quiet: { who: 'tremor', lines: [
    ["It's Tremor! She's gone quiet. I don't like it when she's quiet. Go faster. But slowly.", "t64quiet-1a"],
  ] },
  d64Sun: { who: 'drover', lines: [
    ["Would you look at that. I'd forgotten what color it was.", "d64sun-1a"],
  ] },
  a64Morrow: { who: 'awacs', lines: [
    ["The Morrow's right ahead. She's got soup on for nine hundred.", "a64morrow-1a"],
  ] },
  d64Win: { who: 'drover', lines: [
    ["Nine hundred and four, Ember One. One of them wants to know if you do birthdays.", "d64win-1a"],
  ] },
  a65Brief1: { who: 'awacs', lines: [
    ["The last piece of that gun is on its way. A steel ring, three hundred feet across.", "a65brief1-1a"],
  ] },
  v65Brief2: { who: 'evensong', lines: [
    ["It's on the biggest ship they've got. Four escorts, and more flak than I've ever counted.", "v65brief2-1a"],
  ] },
  t65Brief3: { who: 'tremor', lines: [
    ["Also, the sea's been weird out there since breakfast. Just so you know.", "t65brief3-1a"],
  ] },
  a65Go: { who: 'awacs', lines: [
    ["There she is. Four escorts, and that thing on her deck is the ring. Break them up first.", "a65go-1a"],
  ] },
  w65Flak: { who: 'wing', lines: [
    ["That's not flak. That's weather.", "w65flak-1a"],
  ] },
  f65Hello: { who: 'forgemaster', lines: [
    ["Easy with my ring, friend! Eleven months in the casting. Eleven months!", "f65hello-1a"],
  ] },
  a65Ships: { who: 'awacs', lines: [
    ["Keep turning. They shoot at where you're going, so go somewhere else.", "a65ships-1a"],
  ] },
  t65White: { who: 'tremor', lines: [
    ["Whoa! See where the water's white? Don't be there!", "t65white-1a"],
  ] },
  w65Mine: { who: 'wing', lines: [
    ["What was that? Is that ours? Is that theirs?", "w65mine-1a"],
  ] },
  t65Out: { who: 'tremor', lines: [
    ["White water, white water! Get out of there!", "t65out-1a"],
  ] },
  w65Sea: { who: 'wing', lines: [
    ["The sea just ate an escort. That one wasn't us.", "w65sea-1a"],
  ] },
  v65Run: { who: 'evensong', lines: [
    ["The escorts are leaving. The captain's asking them to stay. They're not answering.", "v65run-1a"],
  ] },
  t65Boil: { who: 'tremor', lines: [
    ["It's boiling. The actual sea is actually boiling. Oh, this is the best day of my life.", "t65boil-1a"],
  ] },
  t65Soon: { who: 'tremor', lines: [
    ["My drum's going nuts. Something's coming up. Something big. Right under her!", "t65soon-1a"],
  ] },
  t65Up: { who: 'tremor', lines: [
    ["It's an island! She's having an island!", "t65up-1a"],
  ] },
  w65Ship: { who: 'wing', lines: [
    ["There's a ship on top of a mountain. And it's still shooting at me.", "w65ship-1a"],
  ] },
  a65Chains: { who: 'awacs', lines: [
    ["The ring's hanging on four chains. Cut them, and let the hill do the rest.", "a65chains-1a"],
  ] },
  v65Jets: { who: 'evensong', lines: [
    ["Fighters are coming over from the quay. They keep asking each other if they see it too.", "v65jets-1a"],
  ] },
  f65No: { who: 'forgemaster', lines: [
    ["No, no, no. Not the ring. Please. Anything but the ring!", "f65no-1a"],
  ] },
  w65Rolls: { who: 'wing', lines: [
    ["It's rolling! It's rolling! Everybody get out of the way!", "w65rolls-1a"],
  ] },
  f65Ring: { who: 'forgemaster', lines: [
    ["All that work. Eleven months...", "f65ring-1a"],
  ] },
  w65Hoop: { who: 'wing', lines: [
    ["Did you just fly through it?", "w65hoop-1a"],
  ] },
  a65Win: { who: 'awacs', lines: [
    ["No ring, no gun. And we're going to need a new chart.", "a65win-1a"],
  ] },
  a66Brief1: { who: 'awacs', lines: [
    ["Heavy bombers in armor are on their way to our boats on the beach. Missiles just bounce off.", "a66brief1-1a"],
  ] },
  t66Brief2: { who: 'tremor', lines: [
    ["Old Smoke goes off like a clock now. To the second. It's awful. I love it.", "t66brief2-1a"],
  ] },
  a66Brief3: { who: 'awacs', lines: [
    ["So you're the bait. Bring them over the mountain on time, and don't be there yourself.", "a66brief3-1a"],
  ] },
  a66Go: { who: 'awacs', lines: [
    ["Bombers from the north, headed for the beach. Get in front of them and let them see you.", "a66go-1a"],
  ] },
  a66Nose: { who: 'awacs', lines: [
    ["Missiles won't do it, Ember One. Fly right across their noses.", "a66nose-1a"],
  ] },
  t66Bait: { who: 'tremor', lines: [
    ["He's on you! Okay, bring him to me. I mean, to the mountain. Not to me.", "t66bait-1a"],
  ] },
  t66Thirty: { who: 'tremor', lines: [
    ["Thirty seconds!", "t66thirty-1a"],
  ] },
  t66Ten: { who: 'tremor', lines: [
    ["Ten seconds! Get out of there!", "t66ten-1a"],
  ] },
  t66Now: { who: 'tremor', lines: [
    ["Three, two, one!", "t66now-1a"],
  ] },
  t66Got: { who: 'tremor', lines: [
    ["Oh, that's bad. That's so cool, but it's bad.", "t66got-1a"],
  ] },
  t66More: { who: 'tremor', lines: [
    ["Three in one go! I spilled my whole thermos!", "t66more-1a"],
  ] },
  t66Missed: { who: 'tremor', lines: [
    ["Nobody home that time. It's fine, she'll go again in a minute.", "t66missed-1a"],
  ] },
  w66Scratch: { who: 'wing', lines: [
    ["Did you see that? Your missile just bounced right off him.", "w66scratch-1a"],
  ] },
  w66All: { who: 'wing', lines: [
    ["They're all chasing you now. Hope you know where you're going.", "w66all-1a"],
  ] },
  v66Three: { who: 'evensong', lines: [
    ["Three more, from both sides. They've been told it was bad luck.", "v66three-1a"],
  ] },
  w66Fighters: { who: 'wing', lines: [
    ["They brought fighters this time. Watch your back.", "w66fighters-1a"],
  ] },
  v66Four: { who: 'evensong', lines: [
    ["Four now, in one line. Somebody over there is getting angry.", "v66four-1a"],
  ] },
  t66Early: { who: 'tremor', lines: [
    ["Wait, no, no, scratch that, she's early! Go, go, go!", "t66early-1a"],
  ] },
  a66Boats: { who: 'awacs', lines: [
    ["They're hitting the boats. We can't take much of that.", "a66boats-1a"],
  ] },
  w66Look: { who: 'wing', lines: [
    ["All that armor, and a mountain sat on them.", "w66look-1a"],
  ] },
  a66Win: { who: 'awacs', lines: [
    ["Sky's clear and the boats are fine. Tell Tremor she's hired.", "a66win-1a"],
  ] },
  a67Brief1: { who: 'awacs', lines: [
    ["There's a crack in the plain, three miles long. Rocket trucks sit behind it and pound our beach.", "a67brief1-1a"],
  ] },
  t67Brief2: { who: 'tremor', lines: [
    ["And it's about to blow! Like a curtain. Made of fire. With holes in it! The holes move.", "t67brief2-1a"],
  ] },
  a67Brief3: { who: 'awacs', lines: [
    ["Nobody can shoot through it, them or you. So go through a hole, and come back through another.", "a67brief3-1a"],
  ] },
  a67Go: { who: 'awacs', lines: [
    ["Quiet evening. Tremor says that won't last.", "a67go-1a"],
  ] },
  t67Opens: { who: 'tremor', lines: [
    ["Here it comes, here it comes! Oh, wow. Oh, that's all of it. All of it at once!", "t67opens-1a"],
  ] },
  t67How: { who: 'tremor', lines: [
    ["Watch the fire. Where it sinks and flickers, a gap's coming. Then you've got about eight seconds.", "t67how-1a"],
  ] },
  w67You: { who: 'wing', lines: [
    ["After you. No, really.", "w67you-1a"],
  ] },
  t67Wow: { who: 'tremor', lines: [
    ["You went through it! You actually went through it! I'm writing that down.", "t67wow-1a"],
  ] },
  w67Hot: { who: 'wing', lines: [
    ["You're smoking, One. Try the part with no fire in it.", "w67hot-1a"],
  ] },
  w67Three: { who: 'wing', lines: [
    ["I can't believe we're getting good at this.", "w67three-1a"],
  ] },
  a67Trucks: { who: 'awacs', lines: [
    ["Two rocket trucks, right ahead. They can't see you coming out of that.", "a67trucks-1a"],
  ] },
  a67High: { who: 'awacs', lines: [
    ["Not over the top! The guns on the mountain see everything up there.", "a67high-1a"],
  ] },
  a67Back: { who: 'awacs', lines: [
    ["Two more, back on the beach side. You know the way.", "a67back-1a"],
  ] },
  e67Back: { who: 'enemy', lines: [
    ["He came out of the fire! What do you mean, out of the fire?", "e67back-1a"],
  ] },
  t67Restless: { who: 'tremor', lines: [
    ["It's getting restless. They'll wander more now. Aim for where it's going, not where it is.", "t67restless-1a"],
  ] },
  v67Smoke: { who: 'evensong', lines: [
    ["Clinker's listening. They're laughing. I don't like it when they laugh.", "v67smoke-1a"],
  ] },
  c67Hi: { who: 'clinker', lines: [
    ["You're pretty good with our curtain. Wanna see how it's really done?", "c67hi-1a"],
  ] },
  w67They: { who: 'wing', lines: [
    ["They fly right at the fire, and it just opens for them!", "w67they-1a"],
  ] },
  c67Knock: { who: 'clinker', lines: [
    ["You don't wait for a gap, buddy. You knock.", "c67knock-1a"],
  ] },
  c67One: { who: 'clinker', lines: [
    ["Okay, he followed me through. He followed me through! I like this guy.", "c67one-1a"],
  ] },
  c67Bye: { who: 'clinker', lines: [
    ["Fine. Next time, no light at all. See you in the dark.", "c67bye-1a"],
  ] },
  a67Win: { who: 'awacs', lines: [
    ["No more rockets on the beach. Tremor, how long's that thing gonna burn?", "a67win-1a"],
  ] },
  a68Brief1: { who: 'awacs', lines: [
    ["Clinker's in the ash cloud, right where our boats have to go through. No moon, no radar.", "a68brief1-1a"],
  ] },
  t68Brief2: { who: 'tremor', lines: [
    ["But there's lightning in there, tons of it. When it flashes you see everything. For half a second.", "t68brief2-1a"],
  ] },
  v68Brief3: { who: 'evensong', lines: [
    ["They live in that smoke. They'll laugh at you. Let them, it tells me where they are.", "v68brief3-1a"],
  ] },
  a68Go: { who: 'awacs', lines: [
    ["You're in it. Keep flying, wait for a flash, and remember where they were.", "a68go-1a"],
  ] },
  c68Hello: { who: 'clinker', lines: [
    ["Look who came in. He can't see a thing. Not a thing.", "c68hello-1a"],
  ] },
  t68Fire: { who: 'tremor', lines: [
    ["Shoot a missile at nothing! The trail pulls the lightning down. I read that in a book!", "t68fire-1a"],
  ] },
  a68Seen: { who: 'awacs', lines: [
    ["There he is. Lock him before he's gone again.", "a68seen-1a"],
  ] },
  c68Close: { who: 'clinker', lines: [
    ["Behind you. No, behind you. No, really.", "c68close-1a"],
  ] },
  c68First: { who: 'clinker', lines: [
    ["Hey. Where'd Three go? Three? That's not funny.", "c68first-1a"],
  ] },
  t68High: { who: 'tremor', lines: [
    ["Lightning always goes for whoever's highest. So, you know, don't be highest!", "t68high-1a"],
  ] },
  t68Static: { who: 'tremor', lines: [
    ["Your needle's jumping! Get down, get down!", "t68static-1a"],
  ] },
  w68Struck: { who: 'wing', lines: [
    ["That was you! You okay in there?", "w68struck-1a"],
  ] },
  t68Him: { who: 'tremor', lines: [
    ["It hit him! It hit him and not you! Science!", "t68him-1a"],
  ] },
  c68Burn: { who: 'clinker', lines: [
    ["I'm lit up. He can see me. Everybody can see me.", "c68burn-1a"],
  ] },
  c68Last: { who: 'clinker', lines: [
    ["Fine. Just me, then. Let's see you do this over the fire.", "c68last-1a"],
  ] },
  v68Lava: { who: 'evensong', lines: [
    ["He's gone low over the lava. Look for something black against it.", "v68lava-1a"],
  ] },
  c68Enough: { who: 'clinker', lines: [
    ["Okay. Okay! That's enough. I'm out of jokes.", "c68enough-1a"],
  ] },
  a68Win: { who: 'awacs', lines: [
    ["That was the last of them. Come on out of there, there's a whole sky out here.", "a68win-1a"],
  ] },
  a69Brief1: { who: 'awacs', lines: [
    ["They tried the big gun out this morning, Ember One. On us.", "a69brief1-1a"],
  ] },
  v69Brief2: { who: 'evensong', lines: [
    ["Every shot's a rock the size of a house, still melted. They're aiming at the Morrow.", "v69brief2-1a"],
  ] },
  a69Brief3: { who: 'awacs', lines: [
    ["Break them up out there. Then get the piece that's still coming. Let the rest fall.", "a69brief3-1a"],
  ] },
  a69Go: { who: 'awacs', lines: [
    ["First one's in the air. Big, slow, and on fire. Go meet it halfway.", "a69go-1a"],
  ] },
  w69Look: { who: 'wing', lines: [
    ["That's a rock. Somebody threw a rock at us.", "w69look-1a"],
  ] },
  a69Piece: { who: 'awacs', lines: [
    ["It broke! One piece is still coming. The marked one. Forget the others.", "a69piece-1a"],
  ] },
  w69Splash: { who: 'wing', lines: [
    ["Did you see that splash? It was taller than the ship!", "w69splash-1a"],
  ] },
  v69Notes: { who: 'evensong', lines: [
    ["They're writing it all down. \"A little to the left,\" he said. He sounds happy.", "v69notes-1a"],
  ] },
  a69Rim: { who: 'awacs', lines: [
    ["It takes them a minute to load. Go look over that rim, Ember One. Quick.", "a69rim-1a"],
  ] },
  w69Breathe: { who: 'wing', lines: [
    ["That's not a gun. Guns don't breathe.", "w69breathe-1a"],
  ] },
  f69Hello: { who: 'forgemaster', lines: [
    ["There you are! Come closer! Isn't she something? Wave to the man, sweetheart!", "f69hello-1a"],
  ] },
  v69Draw: { who: 'evensong', lines: [
    ["Get away from there. It's breathing in.", "v69draw-1a"],
  ] },
  a69Chase: { who: 'awacs', lines: [
    ["That one went right over your head! Go get it, Ember One. Run it down!", "a69chase-1a"],
  ] },
  a69Guns: { who: 'awacs', lines: [
    ["We're turning, and our guns are warm. We'll help you with the close ones.", "a69guns-1a"],
  ] },
  a69Hit: { who: 'awacs', lines: [
    ["We're hit. Still floating. Let's not make it a habit.", "a69hit-1a"],
  ] },
  a69Hit2: { who: 'awacs', lines: [
    ["Hit again! She can't take many more of those.", "a69hit2-1a"],
  ] },
  f69Big: { who: 'forgemaster', lines: [
    ["This next one's my favorite. Took us all night to pour!", "f69big-1a"],
  ] },
  w69Hill: { who: 'wing', lines: [
    ["That's not a rock. That's a hill.", "w69hill-1a"],
  ] },
  a69Cracks: { who: 'awacs', lines: [
    ["It's got cracks in it. See them glow? Hit those, all the way around.", "a69cracks-1a"],
  ] },
  a69Half: { who: 'awacs', lines: [
    ["It's coming apart! Keep hitting it!", "a69half-1a"],
  ] },
  a69Win: { who: 'awacs', lines: [
    ["It's raining gravel on my flight deck, and I've never been happier.", "a69win-1a"],
  ] },
  f69End: { who: 'forgemaster', lines: [
    ["She was only clearing her throat, friends. Tomorrow we do it for real.", "f69end-1a"],
  ] },
  a70Brief1: { who: 'awacs', lines: [
    ["It's finished, Ember One. One shot, two hundred and fifty miles, so that a city signs a contract.", "a70brief1-1a"],
  ] },
  v70Brief2: { who: 'evensong', lines: [
    ["The city's called Halcyon. Four million people. Nobody there knows this thing exists.", "v70brief2-1a"],
  ] },
  t70Brief3: { who: 'tremor', lines: [
    ["It breathes! I've got it on my drum. In, hold, out. In, hold, out. All night long.", "t70brief3-1a"],
  ] },
  a70Go: { who: 'awacs', lines: [
    ["In through the gap in the south wall, nice and slow. Let's see what we've got.", "a70go-1a"],
  ] },
  t70Birds: { who: 'tremor', lines: [
    ["Um. The birds left. All of them. Like an hour ago.", "t70birds-1a"],
  ] },
  v70Aim: { who: 'evensong', lines: [
    ["They're reading out where it's aimed. Two hundred and fifty miles, zero four four. That's Halcyon.", "v70aim-1a"],
  ] },
  t70Lean: { who: 'tremor', lines: [
    ["The smoke's leaning. The whole crater. It's all leaning in.", "t70lean-1a"],
  ] },
  w70Chimney: { who: 'wing', lines: [
    ["That chimney in the middle. Did it just move?", "w70chimney-1a"],
  ] },
  t70Now: { who: 'tremor', lines: [
    ["In! It's breathing in! Now, now, now!", "t70now-1a"],
  ] },
  i70With: { who: 'whistler', lines: [
    ["Whistler and Ember Two, coming over the rim. What in the... okay. Okay. We're with you.", "i70with-1a"],
  ] },
  v70City: { who: 'evensong', lines: [
    ["They're skipping the countdown. They want it loaded for Halcyon right now.", "v70city-1a"],
  ] },
  f70Where: { who: 'forgemaster', lines: [
    ["Where does it point? I... nobody ever asked me that. I just build things.", "f70where-1a"],
  ] },
  v70Map: { who: 'evensong', lines: [
    ["He means it. He's never once looked at the map.", "v70map-1a"],
  ] },
  t70Snow: { who: 'tremor', lines: [
    ["It's snowing. I know it's ash. It's just so quiet. I never heard it quiet before.", "t70snow-1a"],
  ] },
  v70Over: { who: 'evensong', lines: [
    ["Halcyon's still there. But something's hanging over it, Ember One. It's been there for days.", "v70over-1a"],
  ] },
  a70Win: { who: 'awacs', lines: [
    ["You put out a volcano, Ember One. Come on home. We'll worry about the rest tomorrow.", "a70win-1a"],
  ] },
  t70End1: { who: 'tremor', lines: [
    ["It's snowing ash up here. Really quiet. My needle isn't moving at all. I kind of miss it.", "t70end1-1a"],
  ] },
  v70End2: { who: 'evensong', lines: [
    ["I read the last page of their orders, Ember One. The gun was only the loud half.", "v70end2-1a"],
  ] },
  a70End3: { who: 'awacs', lines: [
    ["There's something hanging over Halcyon. It's been there a week. Nobody down there looked up.", "a70end3-1a"],
  ] },
  bwHow: { who: 'awacs', lines: [
    ["Guns on the cranes, all the way around. Take those first, Ember One.", "bwhow-1a"],
  ] },
  bwThrow: { who: 'awacs', lines: [
    ["It's aiming at you! Break across, break across!", "bwthrow-1a"],
  ] },
  bwHeat: { who: 'awacs', lines: [
    ["It's breathing out! Heat all over the floor. Climb!", "bwheat-1a"],
  ] },
  bwRain: { who: 'awacs', lines: [
    ["It fired straight up. That's all coming back down. Watch the rings!", "bwrain-1a"],
  ] },
  bwTongue: { who: 'awacs', lines: [
    ["Fire, and it's coming around! Get over it, or get under it!", "bwtongue-1a"],
  ] },
  bwLungs: { who: 'tremor', lines: [
    ["It's breathing! When the plates stand up, that's the soft part. Hit it then!", "bwlungs-1a"],
  ] },
  bwOne: { who: 'tremor', lines: [
    ["You popped a lung! It's breathing faster now. Is that good? I don't know if that's good!", "bwone-1a"],
  ] },
  bwTwo: { who: 'awacs', lines: [
    ["Two lungs left. It's wheezing, and it's mad.", "bwtwo-1a"],
  ] },
  bwLooks: { who: 'wing', lines: [
    ["It's looking at you. Tell me it's not looking at you.", "bwlooks-1a"],
  ] },
  bwThroat: { who: 'evensong', lines: [
    ["There's something in its throat. Shoot when it breathes in, Ember One. Right down the throat.", "bwthroat-1a"],
  ] },
  bwCapt0: { who: 'forgemaster', lines: [
    ["Good morning, sweetheart.", "bwcapt0-1a"],
  ] },
  bwCapt1: { who: 'forgemaster', lines: [
    ["Those were just cranes! She doesn't need cranes. Watch this!", "bwcapt1-1a"],
  ] },
  bwCapt2: { who: 'forgemaster', lines: [
    ["Easy, girl. Easy. Breathe through your mouth, like I showed you.", "bwcapt2-1a"],
  ] },
  bwPilot: { who: 'forgemaster', lines: [
    ["That's her pilot light! It was burning before there were islands. I just built the rest.", "bwpilot-1a"],
  ] },
  bwHands: { who: 'forgemaster', lines: [
    ["No, no, not the light! She'll go out!", "bwhands-1a"],
  ] },
  bwHit1: { who: 'forgemaster', lines: [
    ["Ha! Did you feel that? That's my girl!", "bwhit1-1a"],
  ] },
  bwMiss1: { who: 'forgemaster', lines: [
    ["Oh, that one moved. They always move. Again, sweetheart!", "bwmiss1-1a"],
  ] },
  bwHit2: { who: 'forgemaster', lines: [
    ["Warm enough for you?", "bwhit2-1a"],
  ] },
  bwMiss2: { who: 'forgemaster', lines: [
    ["She's only warming up, kid.", "bwmiss2-1a"],
  ] },
  bwFall: { who: 'awacs', lines: [
    ["It can't let go. It can't let go! Get out of there, Ember One!", "bwfall-1a"],
  ] },
  bwDown: { who: 'forgemaster', lines: [
    ["...She was beautiful, though.", "bwdown-1a"],
  ] },
  bwWing: { who: 'wing', lines: [
    ["That's not a chimney. That was never a chimney.", "bwwing-1a"],
  ] },
  a71Brief1: { who: 'awacs', lines: [
    ["Halcyon. Four million people, and not one of them ever signed up for this war.", "a71brief1-1a"],
  ] },
  v71Brief2: { who: 'evensong', lines: [
    ["The Charter put guns on four roofs last night. For everyone's safety, it says.", "v71brief2-1a"],
  ] },
  t71Brief3: { who: 'dispatch', lines: [
    ["Traffic desk. If you're coming through my downtown, hon, you're doing it my way.", "t71brief3-1a"],
  ] },
  a71Bridge: { who: 'awacs', lines: [
    ["Straight on, Ember One. In under the bridge. And then look up.", "a71bridge-1a"],
  ] },
  w71Wow: { who: 'wing', lines: [
    ["Oh, wow. And people just live here? Every day?", "w71wow-1a"],
  ] },
  b71Hello: { who: 'broker', lines: [
    ["Good morning, Ember One. Lovely wings. This airspace is under private care. Do turn around.", "b71hello-1a"],
  ] },
  a71Guns: { who: 'awacs', lines: [
    ["Guns, on four roofs! Get down! Get down in the streets!", "a71guns-1a"],
  ] },
  t71Down: { who: 'dispatch', lines: [
    ["Dispatch here. Below the roofs they can't see you, hon. Stay in my streets.", "t71down-1a"],
  ] },
  t71Clock: { who: 'dispatch', lines: [
    ["Next corner's a right, onto Market. Brake first, then turn.", "t71clock-1a"],
  ] },
  t71Ferry: { who: 'dispatch', lines: [
    ["Left on Third Avenue. Mind the train.", "t71ferry-1a"],
  ] },
  t71Landing: { who: 'dispatch', lines: [
    ["Another left, on Cross Street. You drive like my sister.", "t71landing-1a"],
  ] },
  t71Rond: { who: 'dispatch', lines: [
    ["Go around the needle. Either side. Nobody ever does it right.", "t71rond-1a"],
  ] },
  t71Penny: { who: 'dispatch', lines: [
    ["Right on First Avenue. Great bakery there. No, you don't have time.", "t71penny-1a"],
  ] },
  t71Garden: { who: 'dispatch', lines: [
    ["Right on North Street. I'm holding all the lights green for you.", "t71garden-1a"],
  ] },
  t71Court: { who: 'dispatch', lines: [
    ["Right on Founders', and it's straight on down to the bay. No charge.", "t71court-1a"],
  ] },
  t71High: { who: 'dispatch', lines: [
    ["You're up over the roofs, hon. That's where people get shot at.", "t71high-1a"],
  ] },
  t71Speed: { who: 'dispatch', lines: [
    ["Ember One, you're doing five hundred in a thirty. I'm gonna let it go.", "t71speed-1a"],
  ] },
  t71Brake: { who: 'dispatch', lines: [
    ["Brake before the corner. Works for cabs. It'll work for you.", "t71brake-1a"],
  ] },
  t71Lost: { who: 'dispatch', lines: [
    ["That's not the way I said. It's fine. We'll go around again.", "t71lost-1a"],
  ] },
  t71Roof1: { who: 'dispatch', lines: [
    ["That's one roof. The super says thank you.", "t71roof1-1a"],
  ] },
  t71Roof3: { who: 'dispatch', lines: [
    ["Three quiet. One to go.", "t71roof3-1a"],
  ] },
  t71Roofs: { who: 'dispatch', lines: [
    ["That's all four. Would you look at that. Green lights everywhere.", "t71roofs-1a"],
  ] },
  v71Eight: { who: 'evensong', lines: [
    ["The Broker's sending eight aircraft. He calls it customer service.", "v71eight-1a"],
  ] },
  t71Water: { who: 'dispatch', lines: [
    ["Not over the streets, hon. Take 'em out over the water.", "t71water-1a"],
  ] },
  w71Follow: { who: 'wing', lines: [
    ["They're right behind you, One. Just keep going. Out to the bay.", "w71follow-1a"],
  ] },
  t71Splash: { who: 'dispatch', lines: [
    ["Splash. That one's the harbor's problem now.", "t71splash-1a"],
  ] },
  t71Land: { who: 'dispatch', lines: [
    ["That came down on somebody's street! Over the water, I said!", "t71land-1a"],
  ] },
  t71Land2: { who: 'dispatch', lines: [
    ["Another one on my streets. You're buying me new windows.", "t71land2-1a"],
  ] },
  a71Four: { who: 'awacs', lines: [
    ["Four more, coming down the avenues. Same place. Out over the bay.", "a71four-1a"],
  ] },
  t71Horns: { who: 'dispatch', lines: [
    ["Hear that? Twenty-nine years, and that's the first time they've honked to say thanks.", "t71horns-1a"],
  ] },
  b71Bye: { who: 'broker', lines: [
    ["Nicely done. No hard feelings. We'll talk again soon. We always do.", "b71bye-1a"],
  ] },
  a71Win: { who: 'awacs', lines: [
    ["Good work, Ember One. The city's awake now, and it knows whose side you're on.", "a71win-1a"],
  ] },
  a74Brief1: { who: 'awacs', lines: [
    ["The Broker just turned off Mercy Hill. It's a hospital. Four hundred beds.", "a74brief1-1a"],
  ] },
  t74Brief2: { who: 'dispatch', lines: [
    ["They've got batteries for five minutes. I've got a power barge and a lot of cable.", "t74brief2-1a"],
  ] },
  a74Brief3: { who: 'awacs', lines: [
    ["So we need somebody to pull it across town. Low, and gently. Yes, really.", "a74brief3-1a"],
  ] },
  a74Barge: { who: 'awacs', lines: [
    ["There's the barge, Ember One. The hook's on the reel. Low over it, and you've got it.", "a74barge-1a"],
  ] },
  w74Kidding: { who: 'wing', lines: [
    ["You're kidding. An extension cord?", "w74kidding-1a"],
  ] },
  t74Low: { who: 'dispatch', lines: [
    ["Lower, hon. It's a hook, not a magnet.", "t74low-1a"],
  ] },
  t74Hook: { who: 'dispatch', lines: [
    ["You're hooked. No boost, or it slips right off. Follow the masts.", "t74hook-1a"],
  ] },
  t74Fast: { who: 'dispatch', lines: [
    ["Easy, easy! You're pulling it off the hook!", "t74fast-1a"],
  ] },
  t74Snag: { who: 'dispatch', lines: [
    ["It's dragging on the roofs. Somebody just lost a chimney. Come up a little.", "t74snag-1a"],
  ] },
  t74Slipped: { who: 'dispatch', lines: [
    ["It's loose. Go back to the last mast. The end's hanging right there.", "t74slipped-1a"],
  ] },
  t74Lights: { who: 'dispatch', lines: [
    ["Look at that. Oldwater. Row by row. You can hear them cheering from here.", "t74lights-1a"],
  ] },
  t74Second: { who: 'dispatch', lines: [
    ["Next reel's up on the cathedral. Hook it there. North, to the water tower.", "t74second-1a"],
  ] },
  b74Hello: { who: 'broker', lines: [
    ["It's only a quiet evening, Ember One. People pay good money for that.", "b74hello-1a"],
  ] },
  t74Hook2: { who: 'dispatch', lines: [
    ["Got it. Four masts. And don't hang it on my tram wires.", "t74hook2-1a"],
  ] },
  w74Saws: { who: 'wing', lines: [
    ["Little drones, dead ahead. Are those... saws? They brought saws!", "w74saws-1a"],
  ] },
  t74Sawing: { who: 'dispatch', lines: [
    ["One's sitting on the cable. I can hear it sawing. Get it off there.", "t74sawing-1a"],
  ] },
  t74Switch: { who: 'dispatch', lines: [
    ["It's in. But I'm not throwing the switch with saws on my cable. Shoot 'em off.", "t74switch-1a"],
  ] },
  t74Sawn: { who: 'dispatch', lines: [
    ["And that's one less handyman.", "t74sawn-1a"],
  ] },
  w74Mine: { who: 'wing', lines: [
    ["That one's mine. You just keep pulling.", "w74mine-1a"],
  ] },
  t74Lights2: { who: 'dispatch', lines: [
    ["The whole north side's back on. Porch lights, everything. One more to go.", "t74lights2-1a"],
  ] },
  a74Third: { who: 'awacs', lines: [
    ["Last one, Ember One. Up around the hill, and onto the hospital roof.", "a74third-1a"],
  ] },
  t74Hook3: { who: 'dispatch', lines: [
    ["That's the last reel. It's uphill from here. Keep it off the roofs.", "t74hook3-1a"],
  ] },
  v74Beds: { who: 'evensong', lines: [
    ["The hospital is counting out loud on an open channel. They're down to one floor.", "v74beds-1a"],
  ] },
  t74Half: { who: 'dispatch', lines: [
    ["Half the battery's gone. No rush. Well. A little rush.", "t74half-1a"],
  ] },
  t74Last: { who: 'dispatch', lines: [
    ["Less than a minute left up there. Come on, hon. Come on.", "t74last-1a"],
  ] },
  t74Lights3: { who: 'dispatch', lines: [
    ["Mercy General's lit. Top to bottom. Four hundred beds, and nobody even noticed.", "t74lights3-1a"],
  ] },
  a74Dark: { who: 'awacs', lines: [
    ["The batteries are out. We're too late, Ember One. Break off.", "a74dark-1a"],
  ] },
  a74Win: { who: 'awacs', lines: [
    ["Lights are on at Mercy. Best thing anybody's towed all year. Come on home.", "a74win-1a"],
  ] },
  a72Brief1: { who: 'awacs', lines: [
    ["Twelve towers have something crawling up the glass. Big as a bus, eight legs each.", "a72brief1-1a"],
  ] },
  v72Brief2: { who: 'evensong', lines: [
    ["Each one carries a needle for the roof. I don't know what for, and I don't like it.", "v72brief2-1a"],
  ] },
  t72Brief3: { who: 'dispatch', lines: [
    ["They told the front desk they're window cleaners. I've got the work order right here. It's laminated.", "t72brief3-1a"],
  ] },
  t72Go: { who: 'dispatch', lines: [
    ["Three on the Crescent, hon. Streets are empty, everybody's down in the subway. Mind the glass.", "t72go-1a"],
  ] },
  a72Lock: { who: 'awacs', lines: [
    ["Your missiles can't tell them from the building. It's gonna have to be the gun.", "a72lock-1a"],
  ] },
  a72Under: { who: 'awacs', lines: [
    ["Their backs are armored. Get underneath, and shoot straight up the wall.", "a72under-1a"],
  ] },
  b72Hello: { who: 'broker', lines: [
    ["Ember One, isn't it? We're doing the city a favor here. Those windows were filthy.", "b72hello-1a"],
  ] },
  t72First: { who: 'dispatch', lines: [
    ["That's one. It's not even falling. It's just kinda hanging there.", "t72first-1a"],
  ] },
  a72Leave: { who: 'awacs', lines: [
    ["Leave it. Somebody'll bring a crane Monday.", "a72leave-1a"],
  ] },
  a72Four: { who: 'awacs', lines: [
    ["Four more, and these have guns on their backs. They can't shoot you from under there.", "a72four-1a"],
  ] },
  t72Order: { who: 'dispatch', lines: [
    ["Work order says two coats of polish and a rinse. Nothing in here about machine guns.", "t72order-1a"],
  ] },
  v72Needle: { who: 'evensong', lines: [
    ["I've read their manual now. Once a needle's in, the building stops belonging to the people in it.", "v72needle-1a"],
  ] },
  w72Up: { who: 'wing', lines: [
    ["Straight up a wall, over the top, down the next one. You're enjoying this.", "w72up-1a"],
  ] },
  w72Mine: { who: 'wing', lines: [
    ["Got one on my side. Don't ask how many passes that took.", "w72mine-1a"],
  ] },
  a72Top: { who: 'awacs', lines: [
    ["One's on the roof! You've got ten seconds before it plants that thing.", "a72top-1a"],
  ] },
  v72In: { who: 'evensong', lines: [
    ["That one's in. We'll have to live with it. Don't let them have many more.", "v72in-1a"],
  ] },
  t72Desk: { who: 'dispatch', lines: [
    ["Front desk on Sable Tower wants to know who's paying for the window. I said the Charter.", "t72desk-1a"],
  ] },
  e72Run: { who: 'enemy', lines: [
    ["It's coming straight up underneath me! How's it even doing that?", "e72run-1a"],
  ] },
  t72Five: { who: 'dispatch', lines: [
    ["Five more over in the Stacks. Cross the river, hon, and stay off Third, there's a train.", "t72five-1a"],
  ] },
  w72Dizzy: { who: 'wing', lines: [
    ["Up, over, down. I'm gonna need a minute after this. Maybe a bucket.", "w72dizzy-1a"],
  ] },
  a72Drones: { who: 'awacs', lines: [
    ["Drones over the roofs, coming in from the bay. Stay between the towers and they can't touch you.", "a72drones-1a"],
  ] },
  t72Big: { who: 'dispatch', lines: [
    ["Okay. That one's not a bus. That's about nine buses. And it's on the Spire.", "t72big-1a"],
  ] },
  a72Joints: { who: 'awacs', lines: [
    ["Four joints, two on each side. Shoot those out and it's got nothing to hold on with.", "a72joints-1a"],
  ] },
  b72Offer: { who: 'broker', lines: [
    ["That's our best machine, friend. Tell you what, let it finish, and I'll name the lobby after you.", "b72offer-1a"],
  ] },
  t72Glass: { who: 'dispatch', lines: [
    ["Glass! Glass coming down! Get out from under there!", "t72glass-1a"],
  ] },
  w72Slip: { who: 'wing', lines: [
    ["It's slipping! One more like that!", "w72slip-1a"],
  ] },
  e72Grip: { who: 'enemy', lines: [
    ["We're losing grip! Everybody hang on to something!", "e72grip-1a"],
  ] },
  t72One: { who: 'dispatch', lines: [
    ["It's holding on by one leg. I've had mornings like that.", "t72one-1a"],
  ] },
  t72Tourists: { who: 'dispatch', lines: [
    ["Two hundred people in the ring up top, and they're all taking pictures of you.", "t72tourists-1a"],
  ] },
  v72Half: { who: 'evensong', lines: [
    ["It's halfway up. If that needle goes into the Spire, they won't need the other eleven.", "v72half-1a"],
  ] },
  a72Near: { who: 'awacs', lines: [
    ["It's nearly at the ring, Ember One. Finish it, now!", "a72near-1a"],
  ] },
  w72Look: { who: 'wing', lines: [
    ["Oh, look at it go!", "w72look-1a"],
  ] },
  t72Ten: { who: 'dispatch', lines: [
    ["Stopped ten feet over the fountain. Leave it there. Tourists are gonna love it.", "t72ten-1a"],
  ] },
  a72Win: { who: 'awacs', lines: [
    ["Walls are clean, Ember One. Come on home, and maybe stay level for a while.", "a72win-1a"],
  ] },
  a77Brief1: { who: 'awacs', lines: [
    ["That black tower's holding the Crown's cable. The tower comes down today, Ember One.", "a77brief1-1a"],
  ] },
  v77Brief2: { who: 'evensong', lines: [
    ["It has to fall into the bay. Anywhere else and it lands on somebody's street.", "v77brief2-1a"],
  ] },
  t77Brief3: { who: 'dispatch', lines: [
    ["It's empty. I had the night janitor walk all hundred and sixty floors. He wants overtime.", "t77brief3-1a"],
  ] },
  a77Go: { who: 'awacs', lines: [
    ["Guns on the ledges first. Then we play lumberjack.", "a77go-1a"],
  ] },
  t77Empty: { who: 'dispatch', lines: [
    ["One more time, for the record: nobody's in there. Not even the goldfish. I checked.", "t77empty-1a"],
  ] },
  v77Empty: { who: 'evensong', lines: [
    ["I've listened to every phone in the building. It's empty. Go ahead.", "v77empty-1a"],
  ] },
  b77Hello: { who: 'broker', lines: [
    ["You do know what that building cost, right? I picked the marble myself.", "b77hello-1a"],
  ] },
  a77Jets: { who: 'awacs', lines: [
    ["Jets coming in from the east. They'd like to keep their lobby.", "a77jets-1a"],
  ] },
  a77Notch: { who: 'awacs', lines: [
    ["Now the notch. Two corner columns, on the bay side. It falls where you cut first.", "a77notch-1a"],
  ] },
  a77Panel: { who: 'awacs', lines: [
    ["Panels first, then the column behind them. Low over the water's the easy way in.", "a77panel-1a"],
  ] },
  w77Axe: { who: 'wing', lines: [
    ["My grandpa did this with an axe. Smaller tree, though.", "w77axe-1a"],
  ] },
  t77One: { who: 'dispatch', lines: [
    ["Every coffee cup on the waterfront just rattled. Keep going, hon.", "t77one-1a"],
  ] },
  a77Leans: { who: 'awacs', lines: [
    ["It's leaning toward the bay. That's your notch.", "a77leans-1a"],
  ] },
  t77Back: { who: 'dispatch', lines: [
    ["Okay, back cut. The streets are clear for eight blocks. I'd still like it to go the other way.", "t77back-1a"],
  ] },
  v77Wind: { who: 'evensong', lines: [
    ["Wind's picking up from the west. It's pushing the whole thing over toward the street.", "v77wind-1a"],
  ] },
  a77Plumb: { who: 'awacs', lines: [
    ["Watch the plumb line. Cut the side it's leaning away from. That's the west one.", "a77plumb-1a"],
  ] },
  b77Offer: { who: 'broker', lines: [
    ["Last chance, friend. Walk away, and the penthouse is yours. Great view of what's coming.", "b77offer-1a"],
  ] },
  t77Good: { who: 'dispatch', lines: [
    ["Oh, that's pretty. Straight out over the water. Now the last one.", "t77good-1a"],
  ] },
  a77Twist: { who: 'awacs', lines: [
    ["Wrong corner! It's twisting toward the street. Get the other one, quick!", "a77twist-1a"],
  ] },
  t77Twist: { who: 'dispatch', lines: [
    ["Not the street, not the street, not the street.", "t77twist-1a"],
  ] },
  t77Street: { who: 'dispatch', lines: [
    ["It's going the wrong way. Everybody off Harbor Street, now!", "t77street-1a"],
  ] },
  w77Timber: { who: 'wing', lines: [
    ["Timber! Oh, I've always wanted to say that!", "w77timber-1a"],
  ] },
  t77Down: { who: 'dispatch', lines: [
    ["Twenty-nine years I've been looking at that thing.", "t77down-1a"],
  ] },
  w77Behind: { who: 'wing', lines: [
    ["Behind you! A wave! A big one! Go, go, go!", "w77behind-1a"],
  ] },
  t77Dust: { who: 'dispatch', lines: [
    ["It's right on your tail, hon. Step on it, straight up the river.", "t77dust-1a"],
  ] },
  t77Bridges: { who: 'dispatch', lines: [
    ["Bridges are closed, nobody's on them. Go under, go over, I don't care, just go.", "t77bridges-1a"],
  ] },
  v77Cable: { who: 'evensong', lines: [
    ["The Crown's cable is down. It's drinking from a dry glass now.", "v77cable-1a"],
  ] },
  a77Win: { who: 'awacs', lines: [
    ["One Charter Place is one Charter reef. Nice cut, Ember One. Come on home.", "a77win-1a"],
  ] },
  a75Brief1: { who: 'awacs', lines: [
    ["Somebody's been buzzing the Long One all afternoon, and she's asking for you by name.", "a75brief1-1a"],
  ] },
  a75Brief2: { who: 'awacs', lines: [
    ["She wants a race. Two laps, no guns. Winner gets whatever's in her pocket.", "a75brief2-1a"],
  ] },
  t75Brief3: { who: 'dispatch', lines: [
    ["For the record, the limit's thirty. I'm not stopping you. I'm just gonna write it all down.", "t75brief3-1a"],
  ] },
  j75Hello: { who: 'jaybird', lines: [
    ["Ember One! Finally. I'm Jaybird. I've got something shiny, and you can't have it.", "j75hello-1a"],
  ] },
  j75Rules: { who: 'jaybird', lines: [
    ["Up Founders', round the needle, down the river, round the Wheel. Twice. Don't scratch my paint.", "j75rules-1a"],
  ] },
  j75Three: { who: 'jaybird', lines: [
    ["Ready? Okay. Three, two...", "j75three-1a"],
  ] },
  j75Go: { who: 'jaybird', lines: [
    ["One! Oops, I already went.", "j75go-1a"],
  ] },
  t75Corner: { who: 'dispatch', lines: [
    ["Big right at the Spire, hon. The brake's there for a reason.", "t75corner-1a"],
  ] },
  j75Under: { who: 'jaybird', lines: [
    ["Ooh, close to the wall! It pushes, right? Free speed!", "j75under-1a"],
  ] },
  t75Bridge: { who: 'dispatch', lines: [
    ["I put the First Bridge up for you. Go through the middle. Don't thank me.", "t75bridge-1a"],
  ] },
  t75Ticket1: { who: 'dispatch', lines: [
    ["That's four hundred in a thirty. I'm gonna need a bigger pad.", "t75ticket1-1a"],
  ] },
  t75Ticket2: { who: 'dispatch', lines: [
    ["Going around the wrong side of a bridge tower. That's a new one. Eighty bucks.", "t75ticket2-1a"],
  ] },
  w75Close: { who: 'wing', lines: [
    ["You're keeping up with her! Did she just wave?", "w75close-1a"],
  ] },
  j75Wait: { who: 'jaybird', lines: [
    ["Fine, I'll wait. I'm doing my nails. Take your time.", "j75wait-1a"],
  ] },
  j75Passed: { who: 'jaybird', lines: [
    ["Hey! That's my spot! I was sitting there!", "j75passed-1a"],
  ] },
  j75Back: { who: 'jaybird', lines: [
    ["And I'm back in front. Bye!", "j75back-1a"],
  ] },
  j75Ahead: { who: 'jaybird', lines: [
    ["Are you coming, or did you stop for a hot dog?", "j75ahead-1a"],
  ] },
  t75Route: { who: 'dispatch', lines: [
    ["You're off the route, hon. Follow the arrows.", "t75route-1a"],
  ] },
  j75Lap: { who: 'jaybird', lines: [
    ["That's one! And now I'm actually gonna try.", "j75lap-1a"],
  ] },
  j75Short: { who: 'jaybird', lines: [
    ["Shortcut! What? It's a street. I'm on a street.", "j75short-1a"],
  ] },
  w75Short: { who: 'wing', lines: [
    ["She skipped the whole Spire. Is she allowed to do that?", "w75short-1a"],
  ] },
  t75Half: { who: 'dispatch', lines: [
    ["The bridge is coming down, I've got a bus waiting. Stay low, and stay in the middle.", "t75half-1a"],
  ] },
  t75Ticket3: { who: 'dispatch', lines: [
    ["No turn signal. Either one of you. Unbelievable.", "t75ticket3-1a"],
  ] },
  t75Ticket4: { who: 'dispatch', lines: [
    ["The bus driver says hi. He used other words.", "t75ticket4-1a"],
  ] },
  j75Last: { who: 'jaybird', lines: [
    ["Last stretch! Ooh, you're close. Nobody's ever close!", "j75last-1a"],
  ] },
  j75Lost: { who: 'jaybird', lines: [
    ["You beat me? Nobody beats me. Okay, do-over. Catch me!", "j75lost-1a"],
  ] },
  j75Won: { who: 'jaybird', lines: [
    ["I win, I win! Okay, okay, double or nothing. Catch me!", "j75won-1a"],
  ] },
  t75Fight: { who: 'dispatch', lines: [
    ["Not over the avenues, please. The Crescent's closed for paving. Use that.", "t75fight-1a"],
  ] },
  j75Cheat: { who: 'jaybird', lines: [
    ["So, funny thing. I never said no missiles.", "j75cheat-1a"],
  ] },
  e75Brother: { who: 'enemy', lines: [
    ["Her brother here. She does this every time. It's nothing personal.", "e75brother-1a"],
  ] },
  j75Alone: { who: 'jaybird', lines: [
    ["He went home? He always goes home! Fine. Just us, then.", "j75alone-1a"],
  ] },
  j75Hit: { who: 'jaybird', lines: [
    ["Ow! That was my good side!", "j75hit-1a"],
  ] },
  j75Give: { who: 'jaybird', lines: [
    ["Okay! Uncle! You're good, you know that? Here. A deal's a deal.", "j75give-1a"],
  ] },
  j75Look: { who: 'jaybird', lines: [
    ["It's a call code. For something up there. You ever look up, Ember One?", "j75look-1a"],
  ] },
  w75Look: { who: 'wing', lines: [
    ["That cloud over downtown. It hasn't moved all week, has it?", "w75look-1a"],
  ] },
  v75Code: { who: 'evensong', lines: [
    ["That isn't a code for an aircraft. It's for something much, much bigger.", "v75code-1a"],
  ] },
  a75Win: { who: 'awacs', lines: [
    ["Nice driving, Ember One. Dispatch would like a word about the tickets.", "a75win-1a"],
  ] },
  a79Brief1: { who: 'awacs', lines: [
    ["Four million people in the dark, and we own a ship with a power plant in her.", "a79brief1-1a"],
  ] },
  a79Brief2: { who: 'awacs', lines: [
    ["So the Morrow's going up the river. Yeah, that river. You go ahead and clear the way.", "a79brief2-1a"],
  ] },
  t79Brief3: { who: 'dispatch', lines: [
    ["That's an aircraft carrier. On my river. I'm gonna need a different form for this.", "t79brief3-1a"],
  ] },
  t79Barge: { who: 'dispatch', lines: [
    ["Somebody lit a barge and let it go. It's drifting right at her. Sink it way out, hon.", "t79barge-1a"],
  ] },
  w79Fog: { who: 'wing', lines: [
    ["I can only see the top of her. Looks like a building going for a walk.", "w79fog-1a"],
  ] },
  a79Mines: { who: 'awacs', lines: [
    ["Mines, dead ahead of her. Look for the red lights blinking.", "a79mines-1a"],
  ] },
  b79Hello: { who: 'broker', lines: [
    ["Friends, that berth is reserved. Turn her around, and we'll say no more about the parking.", "b79hello-1a"],
  ] },
  t79First: { who: 'dispatch', lines: [
    ["Small problem. The First Bridge won't open. Somebody jammed two pins in it.", "t79first-1a"],
  ] },
  t79Pins: { who: 'dispatch', lines: [
    ["One on each pier, down by the water. Shoot 'em out. I'll bill the city.", "t79pins-1a"],
  ] },
  t79One: { who: 'dispatch', lines: [
    ["That's one! Other side, hon.", "t79one-1a"],
  ] },
  t79Raiders: { who: 'dispatch', lines: [
    ["Two fast boats out of the docks. No lights, no permit, no manners.", "t79raiders-1a"],
  ] },
  a79Wait: { who: 'awacs', lines: [
    ["She's had to stop, and she can't sit there long. Get that bridge open.", "a79wait-1a"],
  ] },
  t79Open: { who: 'dispatch', lines: [
    ["And up she goes. Haven't done that since the parade.", "t79open-1a"],
  ] },
  a79Second: { who: 'awacs', lines: [
    ["Second Bridge next. Sixty-two meters of air, and she's sixty-four tall. Everybody duck.", "a79second-1a"],
  ] },
  t79Mast: { who: 'dispatch', lines: [
    ["And there goes the mast. I told 'em. Didn't I tell 'em?", "t79mast-1a"],
  ] },
  a79Hit: { who: 'awacs', lines: [
    ["She's hit! She can take it, but not all morning.", "a79hit-1a"],
  ] },
  a79Low: { who: 'awacs', lines: [
    ["She's burning, Ember One. She won't take many more of those.", "a79low-1a"],
  ] },
  b79Chain: { who: 'broker', lines: [
    ["Last offer, then. Three barges and one long chain. I do hate waste.", "b79chain-1a"],
  ] },
  t79Chain: { who: 'dispatch', lines: [
    ["Three of 'em, coming under the Third. Break it up before it gets to her.", "t79chain-1a"],
  ] },
  a79Berth: { who: 'awacs', lines: [
    ["That's the last of it. Bring her in, nice and slow.", "a79berth-1a"],
  ] },
  t79Plug: { who: 'dispatch', lines: [
    ["Okay. Big cable goes in the big hole. Everybody stand back.", "t79plug-1a"],
  ] },
  t79Lights: { who: 'dispatch', lines: [
    ["Oh. Oh, look at that. That's my office. That's my coffee machine.", "t79lights-1a"],
  ] },
  w79Cheer: { who: 'wing', lines: [
    ["They're leaning out of the windows. All the way up. Listen to that!", "w79cheer-1a"],
  ] },
  v79See: { who: 'evensong', lines: [
    ["Somebody else saw those lights too, Ember One. Look up. It's coming down.", "v79see-1a"],
  ] },
  a79Win: { who: 'awacs', lines: [
    ["She's parked. Biggest parking job in the history of the city. Come on home.", "a79win-1a"],
  ] },
  v76Brief1: { who: 'evensong', lines: [
    ["There's one cloud over Halcyon that hasn't moved in nine days. Jaybird's code came out of it.", "v76brief1-1a"],
  ] },
  a76Brief2: { who: 'awacs', lines: [
    ["Go in with your engine at idle. Whatever's in there is asleep, and noise wakes it up.", "a76brief2-1a"],
  ] },
  t76Brief3: { who: 'dispatch', lines: [
    ["I've been looking at that cloud for a week, hon. I figured it was just stubborn.", "t76brief3-1a"],
  ] },
  a76Go: { who: 'awacs', lines: [
    ["Engine's at idle. You're a glider now, Ember One. Height is all the money you've got.", "a76go-1a"],
  ] },
  w76Pretty: { who: 'wing', lines: [
    ["First sun we've had to ourselves in weeks. Wish I could enjoy it.", "w76pretty-1a"],
  ] },
  v76Dive: { who: 'evensong', lines: [
    ["Nose down for speed, nose up for height. Easy on the throttle. It can hear you.", "v76dive-1a"],
  ] },
  v76Hello: { who: 'evensong', lines: [
    ["I'm sending Jaybird's code. ...It thinks you're a delivery. Go on in.", "v76hello-1a"],
  ] },
  w76Spire: { who: 'wing', lines: [
    ["That's a spire. That's a church. Why's there a church in a cloud?", "w76spire-1a"],
  ] },
  v76One: { who: 'evensong', lines: [
    ["That's a gallery, with lamps in it. Nobody's home. Keep going around.", "v76one-1a"],
  ] },
  v76Two: { who: 'evensong', lines: [
    ["Spires, two dozen of them, on a ring. It's a mile across. Don't breathe on it.", "v76two-1a"],
  ] },
  v76Three: { who: 'evensong', lines: [
    ["That's a needle, folded up. It's made to come down on a cable.", "v76three-1a"],
  ] },
  v76Four: { who: 'evensong', lines: [
    ["And that's an eye. It's shut. Please let it stay shut.", "v76four-1a"],
  ] },
  v76Five: { who: 'evensong', lines: [
    ["It has a mouth, too. It points straight down at the Stacks.", "v76five-1a"],
  ] },
  v76Six: { who: 'evensong', lines: [
    ["One more. That thing in the middle, on the strings. Get close, and look inside.", "v76six-1a"],
  ] },
  w76Lamps: { who: 'wing', lines: [
    ["Lamps are going around. Stay out of the light.", "w76lamps-1a"],
  ] },
  a76Loud: { who: 'awacs', lines: [
    ["Too loud! Let go of the throttle and let it settle.", "a76loud-1a"],
  ] },
  a76Stirs: { who: 'awacs', lines: [
    ["It heard that. Nobody move. ...Okay. It rolled over.", "a76stirs-1a"],
  ] },
  a76Again: { who: 'awacs', lines: [
    ["That's twice, Ember One. It won't sleep through a third.", "a76again-1a"],
  ] },
  v76Eleven: { who: 'evensong', lines: [
    ["Little lights, in a row. Eleven of them. ...I know that one. That's Port Amity. That's a city.", "v76eleven-1a"],
  ] },
  w76Cities: { who: 'wing', lines: [
    ["They've got cities in there?", "w76cities-1a"],
  ] },
  e76Dock: { who: 'enemy', lines: [
    ["Tower, morning delivery, coming in to dock. ...Oops. Whoa. Sorry! Sorry!", "e76dock-1a"],
  ] },
  a76Wakes: { who: 'awacs', lines: [
    ["That wasn't us. That was not us! It's waking up!", "a76wakes-1a"],
  ] },
  a76Down: { who: 'awacs', lines: [
    ["Straight down through the middle! Burner! Doesn't matter who hears you now!", "a76down-1a"],
  ] },
  a76Out: { who: 'awacs', lines: [
    ["It's coming down after you! Get out from under it!", "a76out-1a"],
  ] },
  t76Streets: { who: 'dispatch', lines: [
    ["Down in the streets, hon! Founders' Avenue, all the way out to the water!", "t76streets-1a"],
  ] },
  w76Lights: { who: 'wing', lines: [
    ["Its lamps are sweeping the roofs. Stay down, stay down!", "w76lights-1a"],
  ] },
  t76Look: { who: 'dispatch', lines: [
    ["Uh, Sundial? Four million people just stopped walking. Everybody's looking up.", "t76look-1a"],
  ] },
  b76Hello: { who: 'broker', lines: [
    ["Good morning, Halcyon. I was hoping to do this over dinner. We should talk about your lights.", "b76hello-1a"],
  ] },
  t76No: { who: 'dispatch', lines: [
    ["Buddy, I run traffic in this town. You're double-parked.", "t76no-1a"],
  ] },
  a76Win: { who: 'awacs', lines: [
    ["You counted eleven, and you got out. That's plenty for one morning. Come on home.", "a76win-1a"],
  ] },
  a80Brief1: { who: 'awacs', lines: [
    ["Nobody signed. Not one out of four million. So tonight it's coming down to take everything.", "a80brief1-1a"],
  ] },
  v80Brief2: { who: 'evensong', lines: [
    ["It lets six needles down into the streets. Cut those loose, blind it, and then look inside.", "v80brief2-1a"],
  ] },
  t80Brief3: { who: 'dispatch', lines: [
    ["I told everybody to switch everything on. Porch lights, fridges, Christmas trees. Let it choke on it.", "t80brief3-1a"],
  ] },
  t80Go: { who: 'dispatch', lines: [
    ["Evening, Ember One. That's the whole town down there. That's every bulb we've got.", "t80go-1a"],
  ] },
  b80Last: { who: 'broker', lines: [
    ["Last chance, Halcyon. One signature, and it's a quiet night. ...No? Well, I did ask.", "b80last-1a"],
  ] },
  w80Still: { who: 'wing', lines: [
    ["You feel that? The wind just quit.", "w80still-1a"],
  ] },
  t80Dogs: { who: 'dispatch', lines: [
    ["Every dog in town just started barking. Hon, look up.", "t80dogs-1a"],
  ] },
  a80Down: { who: 'awacs', lines: [
    ["It's moving. It's coming down on them!", "a80down-1a"],
  ] },
  t80Court: { who: 'dispatch', lines: [
    ["That one's in Court Square. Founders' Avenue, all the way up to the top.", "t80court-1a"],
  ] },
  t80Crescent: { who: 'dispatch', lines: [
    ["That's the Crescent, across the river. Big round street. You can't miss it.", "t80crescent-1a"],
  ] },
  t80Landing: { who: 'dispatch', lines: [
    ["Founders' Landing, right on the river. Come in low over the water, hon.", "t80landing-1a"],
  ] },
  t80Clock: { who: 'dispatch', lines: [
    ["Clock Square. First big corner on Founders', coming up from the bay.", "t80clock-1a"],
  ] },
  t80Old: { who: 'dispatch', lines: [
    ["Oldwater. Follow the canal, and mind the chimneys. My sister lives there.", "t80old-1a"],
  ] },
  t80Penny: { who: 'dispatch', lines: [
    ["Penny Square. Take Cross Street west till it's right in your face.", "t80penny-1a"],
  ] },
  a80Jets: { who: 'awacs', lines: [
    ["Charter fighters over the roofs. Stay down in the streets and they can't lock you up.", "a80jets-1a"],
  ] },
  w80Two: { who: 'wing', lines: [
    ["I've got the ones up top, One. You do the plumbing.", "w80two-1a"],
  ] },
  t80Speed: { who: 'dispatch', lines: [
    ["Four hundred knots on Founders' Avenue. I'm not even writing these up anymore.", "t80speed-1a"],
  ] },
  v80Hungry: { who: 'evensong', lines: [
    ["Every one you cut loose, it goes hungry. I can hear them yelling at each other up there.", "v80hungry-1a"],
  ] },
  x80Inside: { who: 'wing3', lines: [
    ["Stay inside the ring and keep turning. It can't look everywhere at once.", "x80inside-1a"],
  ] },
  v80Labels: { who: 'evensong', lines: [
    ["The jars have labels. Those towns went dark one by one. I figured it was the war.", "v80labels-1a"],
  ] },
  v80Twelfth: { who: 'evensong', lines: [
    ["There's a twelfth jar. It's empty. It's got Halcyon on it already.", "v80twelfth-1a"],
  ] },
  j80Hi: { who: 'jaybird', lines: [
    ["Hiii! Wow. It's so much uglier up close.", "j80hi-1a"],
  ] },
  w80Ask: { who: 'wing', lines: [
    ["Jaybird? You here to help?", "w80ask-1a"],
  ] },
  j80Free: { who: 'jaybird', lines: [
    ["We don't work for free.", "j80free-1a"],
  ] },
  j80Once: { who: 'jaybird', lines: [
    ["...Okay. Once.", "j80once-1a"],
  ] },
  j80Pop: { who: 'jaybird', lines: [
    ["Got one! Pop! It's like bottle caps!", "j80pop-1a"],
  ] },
  t80Roofs: { who: 'dispatch', lines: [
    ["It's sitting on the top of the Stacks now. My desk is in the Stacks, Ember One.", "t80roofs-1a"],
  ] },
  t80Street: { who: 'dispatch', lines: [
    ["They're all out in the street. In their pajamas. Just looking up.", "t80street-1a"],
  ] },
  b80Dark: { who: 'broker', lines: [
    ["...Is anybody there? Could somebody... turn on a light?", "b80dark-1a"],
  ] },
  t80Ferry: { who: 'dispatch', lines: [
    ["Somebody send a ferry out for him. And a blanket.", "t80ferry-1a"],
  ] },
  v80Wall: { who: 'evensong', lines: [
    ["There's an address on that wall. All those jars were going to the same front door.", "v80wall-1a"],
  ] },
  a80Whose: { who: 'awacs', lines: [
    ["Whose front door, Evensong?", "a80whose-1a"],
  ] },
  v80Theirs: { who: 'evensong', lines: [
    ["The Charter's own. ...We know where they live now.", "v80theirs-1a"],
  ] },
  j80Bill: { who: 'jaybird', lines: [
    ["So who do I send the bill to? ...Kidding! Kidding. Mostly.", "j80bill-1a"],
  ] },
  t80Tickets: { who: 'dispatch', lines: [
    ["Ember One, about all those speeding tickets. I seem to have lost the paperwork.", "t80tickets-1a"],
  ] },
  a80Win: { who: 'awacs', lines: [
    ["The sun's up and the city's still there. Come on home, Ember One.", "a80win-1a"],
  ] },
  a80End1: { who: 'awacs', lines: [
    ["Halcyon's lit. All of it. You can see it from here.", "a80end1-1a"],
  ] },
  cnHow: { who: 'dispatch', lines: [
    ["Six needles in my streets, hon. Go down the avenue and shoot 'em in the claws.", "cnhow-1a"],
  ] },
  cnGuns: { who: 'awacs', lines: [
    ["No lock down there, it's all dark. Use your gun, Ember One.", "cnguns-1a"],
  ] },
  cnHush: { who: 'awacs', lines: [
    ["Something dark's coming across the roofs! Get a building between you and it!", "cnhush-1a"],
  ] },
  cnBeam: { who: 'awacs', lines: [
    ["It's shining straight down! Keep moving, get around a corner!", "cnbeam-1a"],
  ] },
  cnFall: { who: 'dispatch', lines: [
    ["It's dropping spires! Stay out of those rings, hon!", "cnfall-1a"],
  ] },
  cnCaught: { who: 'wing', lines: [
    ["One? One, you're dark. Say something!", "cncaught-1a"],
  ] },
  cnBack: { who: 'wing', lines: [
    ["There you are. Don't do that.", "cnback-1a"],
  ] },
  cnFirst: { who: 'dispatch', lines: [
    ["There go the lights. No, wait. They're coming back! Look at that!", "cnfirst-1a"],
  ] },
  cnHalf: { who: 'dispatch', lines: [
    ["Three down. I got people leaning out of windows, cheering.", "cnhalf-1a"],
  ] },
  cnLast: { who: 'dispatch', lines: [
    ["That's all six. Town's lit. Now it looks mad.", "cnlast-1a"],
  ] },
  cnTurn: { who: 'evensong', lines: [
    ["It's opening its hand. Those lenses are looking for you. Hit one while it shines, Ember One.", "cnturn-1a"],
  ] },
  cnLens: { who: 'wing', lines: [
    ["You blinded one! It didn't like that.", "cnlens-1a"],
  ] },
  cnFour: { who: 'awacs', lines: [
    ["Four lenses out. It's half blind.", "cnfour-1a"],
  ] },
  cnRoom: { who: 'evensong', lines: [
    ["Eleven jars. Those are cities, Ember One. Shoot the lids. Not the lights.", "cnroom-1a"],
  ] },
  cnSits: { who: 'dispatch', lines: [
    ["It's coming down on my roofs. Whatever you're gonna do, do it quicker.", "cnsits-1a"],
  ] },
  cnCapt0: { who: 'broker', lines: [
    ["Good evening, Halcyon. Nobody signed. That's fine. We'll just take it, then.", "cncapt0-1a"],
  ] },
  cnCapt1: { who: 'broker', lines: [
    ["Those were only the straws, friend. Let's have a look at you.", "cncapt1-1a"],
  ] },
  cnCapt2: { who: 'broker', lines: [
    ["Now, that's private. That's other people's property. Let's talk!", "cncapt2-1a"],
  ] },
  cnHit1: { who: 'broker', lines: [
    ["See? It's so much quieter with the lights off.", "cnhit1-1a"],
  ] },
  cnMiss1: { who: 'broker', lines: [
    ["You're a hard man to do something nice for.", "cnmiss1-1a"],
  ] },
  cnHit2: { who: 'broker', lines: [
    ["We can stop anytime you like. Just say the number.", "cnhit2-1a"],
  ] },
  cnMiss2: { who: 'broker', lines: [
    ["You know, everybody signs in the end.", "cnmiss2-1a"],
  ] },
  cnHands: { who: 'broker', lines: [
    ["Don't. Don't! Do you know what those are worth?", "cnhands-1a"],
  ] },
  cnFalls: { who: 'awacs', lines: [
    ["Everything just went out. Everything. Ember One?", "cnfalls-1a"],
  ] },
  cnSnow: { who: 'dispatch', lines: [
    ["...Oh. Oh, look at that.", "cnsnow-1a"],
  ] },
  a73Brief1: { who: 'awacs', lines: [
    ["Founders' Night, Ember One. Eight barges of fireworks, and a million people down on the waterfront.", "a73brief1-1a"],
  ] },
  v73Brief2: { who: 'evensong', lines: [
    ["The Broker sent drones, painted black. Radar can't tell them from the rockets. Nobody can.", "v73brief2-1a"],
  ] },
  t73Brief3: { who: 'dispatch', lines: [
    ["We've done this every year since my grandma was a kid. Nobody's canceling it now.", "t73brief3-1a"],
  ] },
  a73Go: { who: 'awacs', lines: [
    ["Radar's nothing but sparks tonight. Use your eyes, Ember One.", "a73go-1a"],
  ] },
  t73Hello: { who: 'dispatch', lines: [
    ["Evening, hon. Dispatch here. You've got the best seat in town.", "t73hello-1a"],
  ] },
  a73Big: { who: 'awacs', lines: [
    ["Wait for the big ones. For two seconds they show you everything up there.", "a73big-1a"],
  ] },
  w73There: { who: 'wing', lines: [
    ["There! Black, right in front of the red one! Did you see that?", "w73there-1a"],
  ] },
  t73Beat: { who: 'dispatch', lines: [
    ["There's a beat to it. Little one, little one, big one. You'll feel it.", "t73beat-1a"],
  ] },
  t73Cheer: { who: 'dispatch', lines: [
    ["You hear that? They think you're part of the show.", "t73cheer-1a"],
  ] },
  w73Clap: { who: 'wing', lines: [
    ["A million people just clapped for us. Nobody tell them.", "w73clap-1a"],
  ] },
  b73Hello: { who: 'broker', lines: [
    ["Good evening, Ember One. I love a party. I'd just love it a little quieter.", "b73hello-1a"],
  ] },
  t73Him: { who: 'dispatch', lines: [
    ["Is that him? He sounds like my second husband.", "t73him-1a"],
  ] },
  a73Dive: { who: 'awacs', lines: [
    ["One's going down on a barge! Get on him!", "a73dive-1a"],
  ] },
  t73Barge: { who: 'dispatch', lines: [
    ["That barge is out. Crew's in the water. All fine, all wet, all mad.", "t73barge-1a"],
  ] },
  t73Save: { who: 'dispatch', lines: [
    ["Barge crew says thanks. They also say duck.", "t73save-1a"],
  ] },
  x73Flown: { who: 'wing3', lines: [
    ["Two of those aren't drones, Ember One. Somebody's flying them.", "x73flown-1a"],
  ] },
  t73Half: { who: 'dispatch', lines: [
    ["Half my barges are dark, hon. Folks are starting to notice.", "t73half-1a"],
  ] },
  w73Hotdog: { who: 'wing', lines: [
    ["There's a guy on a roof down there saluting you with a hot dog.", "w73hotdog-1a"],
  ] },
  t73Finale: { who: 'dispatch', lines: [
    ["Here it comes. The finale. Twenty-nine years, and I still get goose bumps.", "t73finale-1a"],
  ] },
  v73Bomber: { who: 'evensong', lines: [
    ["Ember One, there's a bomber in it. A big one. He's waiting for the noise.", "v73bomber-1a"],
  ] },
  a73Foil: { who: 'awacs', lines: [
    ["He's full of metal foil. One pass over the power lines, and the whole waterfront goes dark.", "a73foil-1a"],
  ] },
  w73Wing: { who: 'wing', lines: [
    ["Behind the gold one! That's not smoke. That's a wing!", "w73wing-1a"],
  ] },
  b73Offer: { who: 'broker', lines: [
    ["Let him by, and the city goes to bed early. Nobody's hurt. Where's the harm?", "b73offer-1a"],
  ] },
  a73Half: { who: 'awacs', lines: [
    ["He's burning! Stay on him!", "a73half-1a"],
  ] },
  a73Close: { who: 'awacs', lines: [
    ["He's almost at the waterfront! Now, Ember One!", "a73close-1a"],
  ] },
  t73Down: { who: 'dispatch', lines: [
    ["Oh, look at that. Right in the bay. They're gonna want that every year.", "t73down-1a"],
  ] },
  a73Win: { who: 'awacs', lines: [
    ["Come on home, Ember One. Take the long way. You earned the view.", "a73win-1a"],
  ] },
  a78Brief1: { who: 'awacs', lines: [
    ["Halcyon's dark, Ember One. All of it. Four million people, and not one lamp.", "a78brief1-1a"],
  ] },
  v78Brief2: { who: 'evensong', lines: [
    ["One voice is still on the air. Dispatch carried a battery up the Spire, by the stairs. They're going there.", "v78brief2-1a"],
  ] },
  a78Brief3: { who: 'awacs', lines: [
    ["You'll have no radar, no lock, and no lights. Just the gun and your eyes.", "a78brief3-1a"],
  ] },
  a78Go: { who: 'awacs', lines: [
    ["No radar. No lock. From here on you're on your own, Ember One.", "a78go-1a"],
  ] },
  t78Hello: { who: 'dispatch', lines: [
    ["Evening, hon. Dispatch. Two thousand steps, one battery, one thermos, and a great view of nothing.", "t78hello-1a"],
  ] },
  w78Dark: { who: 'wing', lines: [
    ["I can see stars. I've never seen stars over a city.", "w78dark-1a"],
  ] },
  t78Shot: { who: 'dispatch', lines: [
    ["That's my window. Somebody's shooting at my window.", "t78shot-1a"],
  ] },
  w78Roof: { who: 'wing', lines: [
    ["There's a light. Somebody's on a roof with a flashlight. They're pointing it at him!", "w78roof-1a"],
  ] },
  t78Light: { who: 'dispatch', lines: [
    ["That's Mrs. Okafor's building. That's... okay, now it's the whole block.", "t78light-1a"],
  ] },
  a78Lock: { who: 'awacs', lines: [
    ["He's in the light, and I've got a lock! Take him!", "a78lock-1a"],
  ] },
  w78Got: { who: 'wing', lines: [
    ["They got him! I mean, you got him. I mean, we all got him!", "w78got-1a"],
  ] },
  t78More: { who: 'dispatch', lines: [
    ["More roofs, hon. Folks are going through their kitchen drawers.", "t78more-1a"],
  ] },
  t78Hot: { who: 'dispatch', lines: [
    ["Cab drivers are out on Market Street with their high beams pointed up. I trained half of them.", "t78hot-1a"],
  ] },
  b78Cute: { who: 'broker', lines: [
    ["Flashlights. That's adorable. Really, I mean that.", "b78cute-1a"],
  ] },
  t78Roofs: { who: 'dispatch', lines: [
    ["Hear that? That's people banging pots, all the way down to the water.", "t78roofs-1a"],
  ] },
  a78Weak: { who: 'awacs', lines: [
    ["Dispatch is breaking up. Keep them off the Spire!", "a78weak-1a"],
  ] },
  t78Low: { who: 'dispatch', lines: [
    ["I'm losing the... hon, if I drop out, it's been a pleasure.", "t78low-1a"],
  ] },
  b78Offer: { who: 'broker', lines: [
    ["Friends, a one-time offer. Turn your light off tonight, have power back tomorrow. Hot showers. Coffee.", "b78offer-1a"],
  ] },
  w78Going: { who: 'wing', lines: [
    ["They're... they're going out.", "w78going-1a"],
  ] },
  t78Figured: { who: 'dispatch', lines: [
    ["Yeah. ... I don't blame them. It's cold out there.", "t78figured-1a"],
  ] },
  t78Who: { who: 'dispatch', lines: [
    ["Wait. ... Who's that? Who's still up?", "t78who-1a"],
  ] },
  t78All: { who: 'dispatch', lines: [
    ["Oh. ... Oh, you beautiful, stubborn people.", "t78all-1a"],
  ] },
  v78Blind: { who: 'evensong', lines: [
    ["They can't see a thing, Ember One. There's a city shining in their eyes.", "v78blind-1a"],
  ] },
  b78Hm: { who: 'broker', lines: [
    ["Well. That's... not in the projections.", "b78hm-1a"],
  ] },
  e78Blind: { who: 'enemy', lines: [
    ["I'm blind! I can't see anything! I'm going home!", "e78blind-1a"],
  ] },
  t78End: { who: 'dispatch', lines: [
    ["That's all of them. Now they're pointing at you, hon. Say hi.", "t78end-1a"],
  ] },
  a78Win: { who: 'awacs', lines: [
    ["Ember One, I've never seen anything like it. Come on home. Follow the lights.", "a78win-1a"],
  ] },
  t80End1: { who: 'dispatch', lines: [
    ["Morning, hon. Power's back, coffee's on, and the Loop's backed up for miles. It's beautiful.", "t80end1-1a"],
  ] },
  v80End2: { who: 'evensong', lines: [
    ["There was an address on the wall up there, Ember One. The same one that's on every bill I ever read.", "v80end2-1a"],
  ] },
  a80End3: { who: 'awacs', lines: [
    ["It's their front door. Get some sleep. Then we're gonna go knock.", "a80end3-1a"],
  ] },
  a81Brief1: { who: 'awacs', lines: [
    ["This is it, Ember One. Their country. The address is at the far end of it.", "a81brief1-1a"],
  ] },
  v81Brief2: { who: 'evensong', lines: [
    ["Three belts of flak around the capital. We called them the Fences. I sent people around.", "v81brief2-1a"],
  ] },
  a81Brief3: { who: 'awacs', lines: [
    ["You're not going around. You're going in by the front door.", "a81brief3-1a"],
  ] },
  a81Address: { who: 'awacs', lines: [
    ["That's the address. The one with the sun on it.", "a81address-1a"],
  ] },
  w81Wow: { who: 'wing', lines: [
    ["It's pretty. Nobody told me it'd be pretty.", "w81wow-1a"],
  ] },
  v81Geese: { who: 'evensong', lines: [
    ["Geese. Give them room. They were here first.", "v81geese-1a"],
  ] },
  a81Open: { who: 'awacs', lines: [
    ["Flak! That's the First Fence waking up. Turn south, and don't fly level!", "a81open-1a"],
  ] },
  v81Law: { who: 'evensong', lines: [
    ["They shoot at the height you had three seconds ago. So don't be there anymore.", "v81law-1a"],
  ] },
  w81Flight: { who: 'wing', lines: [
    ["Up, down, up. My flight instructor would cry.", "w81flight-1a"],
  ] },
  v81Low: { who: 'evensong', lines: [
    ["Or get down on the treetops. Their barrels don't go that low.", "v81low-1a"],
  ] },
  a81Snow: { who: 'awacs', lines: [
    ["I'm losing your display. They're jamming us. You'll have to use your eyes.", "a81snow-1a"],
  ] },
  w81Arrow: { who: 'wing', lines: [
    ["Uh. There's an arrow down there. Somebody mowed that.", "w81arrow-1a"],
  ] },
  a81Mowed: { who: 'awacs', lines: [
    ["Somebody mowed that? Okay. Do what the lawn says.", "a81mowed-1a"],
  ] },
  x81Night: { who: 'wing3', lines: [
    ["That's four hundred meters long. That took somebody all night.", "x81night-1a"],
  ] },
  v81Ride: { who: 'evensong', lines: [
    ["There's a road through the woods. Stay in it, and stay low.", "v81ride-1a"],
  ] },
  w81Sheets: { who: 'wing', lines: [
    ["Bed sheets! Who does laundry in a war?", "w81sheets-1a"],
  ] },
  a81Finder: { who: 'awacs', lines: [
    ["See the towers with the turning beam? Those are the Fence's eyes. Put them out.", "a81finder-1a"],
  ] },
  v81Eyes: { who: 'evensong', lines: [
    ["Two eyes to a stretch. Without them, forty guns are just furniture.", "v81eyes-1a"],
  ] },
  a81Blind: { who: 'awacs', lines: [
    ["That stretch is blind. Keep going, right down the line.", "a81blind-1a"],
  ] },
  e81Corn: { who: 'enemy', lines: [
    ["Fence One, we've got nothing! Where is he? Is he in the corn?", "e81corn-1a"],
  ] },
  x81Jets: { who: 'wing3', lines: [
    ["Fighters from the east. I don't think they like your route.", "x81jets-1a"],
  ] },
  a81Last: { who: 'awacs', lines: [
    ["One more stretch, and the whole First Fence is guessing.", "a81last-1a"],
  ] },
  v81Quiet: { who: 'evensong', lines: [
    ["Listen. I've never heard it quiet here.", "v81quiet-1a"],
  ] },
  a81In: { who: 'awacs', lines: [
    ["First Fence is down, end to end. So who's been doing the gardening?", "a81in-1a"],
  ] },
  b81Crops: { who: 'barley', lines: [
    ["Hey! You the fella about the crops?", "b81crops-1a"],
  ] },
  b81Mat: { who: 'barley', lines: [
    ["We put the mat out for you! That's every sheet in the village!", "b81mat-1a"],
  ] },
  b81Barley: { who: 'barley', lines: [
    ["Name's Barley. I've got a tractor, a radio, and no patience. Wipe your feet!", "b81barley-1a"],
  ] },
  a81Win: { who: 'awacs', lines: [
    ["You're in, Ember One. There's a field for you at Halfpenny. Go land.", "a81win-1a"],
  ] },
  a83Brief1: { who: 'awacs', lines: [
    ["No bombs today, Ember One. You're delivering the mail.", "a83brief1-1a"],
  ] },
  v83Brief2: { who: 'evensong', lines: [
    ["It's one page. I wrote it. Where the money went, and who signed for it.", "v83brief2-1a"],
  ] },
  a83Brief3: { who: 'awacs', lines: [
    ["Four towns and an air base. The wind does half the flying, so watch the ring.", "a83brief3-1a"],
  ] },
  b83Hello: { who: 'barley', lines: [
    ["That's Little Debt! My sister lives there! Don't hit the pond!", "b83hello-1a"],
  ] },
  a83Ring: { who: 'awacs', lines: [
    ["See the ring on the ground? That's where your paper lands. Put it on the town.", "a83ring-1a"],
  ] },
  w83Upwind: { who: 'wing', lines: [
    ["So I let go way over here, and it lands way over there. Got it.", "w83upwind-1a"],
  ] },
  v83First: { who: 'evensong', lines: [
    ["There it goes. Nine years of news, all at once.", "v83first-1a"],
  ] },
  b83Read: { who: 'barley', lines: [
    ["They're running out! They've got their arms up! Martha's reading it out loud!", "b83read-1a"],
  ] },
  b83Pond: { who: 'barley', lines: [
    ["That's the pond! Well, now the ducks know everything!", "b83pond-1a"],
  ] },
  a83Again: { who: 'awacs', lines: [
    ["Missed. You've got spare cans. Go around and try it again.", "a83again-1a"],
  ] },
  b83Upper: { who: 'barley', lines: [
    ["Upper Debt's next! Bigger roofs, smaller brains! I've got cousins there!", "b83upper-1a"],
  ] },
  v83Bells: { who: 'evensong', lines: [
    ["They're ringing the church bell. I haven't heard that one in nine years.", "v83bells-1a"],
  ] },
  x83Jets: { who: 'wing3', lines: [
    ["Two fighters, coming down on you. They'll go for the cans.", "x83jets-1a"],
  ] },
  w83Cans: { who: 'wing', lines: [
    ["They're shooting at paper. It must be really good paper.", "w83cans-1a"],
  ] },
  a83Clear: { who: 'awacs', lines: [
    ["Sky's clear. Back to the mail.", "a83clear-1a"],
  ] },
  a83Gust: { who: 'awacs', lines: [
    ["Wind's turning. All of it. Now everything lands on the other side.", "a83gust-1a"],
  ] },
  b83Hat: { who: 'barley', lines: [
    ["There goes my hat! Wind's gone right around!", "b83hat-1a"],
  ] },
  b83Lower: { who: 'barley', lines: [
    ["Lower Debt! They still owe me a wheelbarrow!", "b83lower-1a"],
  ] },
  b83Tuppence: { who: 'barley', lines: [
    ["That's Tuppence! Three hundred houses and one good bakery! On the square, please!", "b83tuppence-1a"],
  ] },
  v83Quiet: { who: 'evensong', lines: [
    ["It's gone quiet down there. They're all reading.", "v83quiet-1a"],
  ] },
  a83Parade: { who: 'awacs', lines: [
    ["Last can. Parade Field. Let's see if their mechanics can read.", "a83parade-1a"],
  ] },
  w83Nuts: { who: 'wing', lines: [
    ["We're throwing mail at an air base. With flak. Okay.", "w83nuts-1a"],
  ] },
  a83Flak: { who: 'awacs', lines: [
    ["Third Fence is awake. Go up and down, or stay under the barrels.", "a83flak-1a"],
  ] },
  e83Pay: { who: 'enemy', lines: [
    ["Chief? It says here where our pay went. All of it.", "e83pay-1a"],
  ] },
  a83Start: { who: 'awacs', lines: [
    ["They're scrambling. Six jets on the line, and four of them won't start.", "a83start-1a"],
  ] },
  v83Mechanics: { who: 'evensong', lines: [
    ["Mechanics read faster than anybody.", "v83mechanics-1a"],
  ] },
  b83Bye: { who: 'barley', lines: [
    ["Best mail we've had in years! Same time tomorrow?", "b83bye-1a"],
  ] },
  a83Win: { who: 'awacs', lines: [
    ["Four towns and an air base. Nicely delivered, Ember One.", "a83win-1a"],
  ] },
  a88Brief1: { who: 'awacs', lines: [
    ["There's a fight over that city tomorrow. Four hundred thousand people need to be in their cellars.", "a88brief1-1a"],
  ] },
  v88Brief2: { who: 'evensong', lines: [
    ["The Charter locked the bells nine years ago. But you don't need a rope to ring a bell.", "v88brief2-1a"],
  ] },
  a88Brief3: { who: 'awacs', lines: [
    ["Go past each tower close, and faster than sound. The noise does the rest.", "a88brief3-1a"],
  ] },
  v88Home: { who: 'evensong', lines: [
    ["That's my city. I haven't been home in nine years.", "v88home-1a"],
  ] },
  a88How: { who: 'awacs', lines: [
    ["First tower, dead ahead. A hundred yards off the wall, burner all the way in.", "a88how-1a"],
  ] },
  v88One: { who: 'evensong', lines: [
    ["That's the First. My mother set her clock by that one.", "v88one-1a"],
  ] },
  a88Turn: { who: 'awacs', lines: [
    ["Now ease off and turn. They don't go in a row. Follow the mark.", "a88turn-1a"],
  ] },
  w88Windows: { who: 'wing', lines: [
    ["Look at the windows. They're waking up!", "w88windows-1a"],
  ] },
  v88Light: { who: 'evensong', lines: [
    ["Searchlights on the Middle Wall. Stay down by the roofs and they can't see you.", "v88light-1a"],
  ] },
  a88Lit: { who: 'awacs', lines: [
    ["They've got you in the light. Get down, right over the slates.", "a88lit-1a"],
  ] },
  e88Who: { who: 'enemy', lines: [
    ["Who's ringing? Who's got the keys? Nobody's got the keys!", "e88who-1a"],
  ] },
  c88Noise: { who: 'comptroller', lines: [
    ["Hi, Ember One. We're getting noise complaints. We haven't had one in nine years.", "c88noise-1a"],
  ] },
  v88Three: { who: 'evensong', lines: [
    ["Do you hear it? It isn't just bells. It's a tune.", "v88three-1a"],
  ] },
  w88Tune: { who: 'wing', lines: [
    ["Do you know the words, Evensong?", "w88tune-1a"],
  ] },
  v88Words: { who: 'evensong', lines: [
    ["Every one of them. Not today, though.", "v88words-1a"],
  ] },
  v88Street: { who: 'evensong', lines: [
    ["That one's at the end of my street. The house with the crooked chimney.", "v88street-1a"],
  ] },
  v88Two: { who: 'evensong', lines: [
    ["Two left. The Sixth, over the river, and then Big Margaret.", "v88two-1a"],
  ] },
  x88Cellar: { who: 'wing3', lines: [
    ["I can see lamps going down the stairs. Whole streets of them.", "x88cellar-1a"],
  ] },
  v88Marg: { who: 'evensong', lines: [
    ["Big Margaret. Eleven tons. She never got up for the first knock.", "v88marg-1a"],
  ] },
  a88Twice: { who: 'awacs', lines: [
    ["She's swinging! Turn around and go past her again, before she stops.", "a88twice-1a"],
  ] },
  a88Stop: { who: 'awacs', lines: [
    ["She's gone back to sleep. Once more, then turn right around.", "a88stop-1a"],
  ] },
  a88Slow: { who: 'awacs', lines: [
    ["That was close enough. You were too slow. She's only humming.", "a88slow-1a"],
  ] },
  a88Wide: { who: 'awacs', lines: [
    ["Fast enough, but too far out. Shave it closer.", "a88wide-1a"],
  ] },
  a88Wrong: { who: 'awacs', lines: [
    ["Wrong one. That's a sour note. Look for the mark.", "a88wrong-1a"],
  ] },
  w88All: { who: 'wing', lines: [
    ["Who's ringing those? Nobody's ringing those!", "w88all-1a"],
  ] },
  v88AllAnswer: { who: 'evensong', lines: [
    ["All of them. They're doing it by themselves.", "v88allanswer-1a"],
  ] },
  v88Win: { who: 'evensong', lines: [
    ["Look. Empty streets. Good morning, everybody. Now stay down there.", "v88win-1a"],
  ] },
  a88Late: { who: 'awacs', lines: [
    ["Sun's up, and half of them are still in bed. We'll do it again.", "a88late-1a"],
  ] },
  a89Brief1: { who: 'awacs', lines: [
    ["This is it, Ember One. The whole Charter air force, over that city, this afternoon.", "a89brief1-1a"],
  ] },
  v89Brief2: { who: 'evensong', lines: [
    ["Nobody's upstairs down there. You saw to that. So nobody gets hurt today.", "v89brief2-1a"],
  ] },
  a89Brief3: { who: 'awacs', lines: [
    ["It's you and two wingmen. I did make a few calls, though.", "a89brief3-1a"],
  ] },
  w89Go: { who: 'wing', lines: [
    ["There's no end to them. It's wall to wall up here!", "w89go-1a"],
  ] },
  a89Many: { who: 'awacs', lines: [
    ["Don't count them. Take whoever's in front of you, and keep moving.", "a89many-1a"],
  ] },
  c89Hello: { who: 'comptroller', lines: [
    ["Hi, Ember One. Everybody's in the office today. I mean everybody.", "c89hello-1a"],
  ] },
  m89Here: { who: 'tamarisk', lines: [
    ["Tamarisk's here. Sorry we're late. You wouldn't believe the traffic.", "m89here-1a"],
  ] },
  a89Past: { who: 'awacs', lines: [
    ["Fly past them! Whoever you fly past sticks with you and does their thing.", "a89past-1a"],
  ] },
  m89With: { who: 'tamarisk', lines: [
    ["Right behind you, kid. Whoever gets on your tail is ours.", "m89with-1a"],
  ] },
  t89Hub: { who: 'dispatch', lines: [
    ["Dispatch here. I'm running traffic today, hon. Call in one at a time.", "t89hub-1a"],
  ] },
  d89Here: { who: 'drover', lines: [
    ["Drover and Stilt, down on the lake. Come by if something's falling off.", "d89here-1a"],
  ] },
  s89Boats: { who: 'stilt', lines: [
    ["We brought the boats. All of 'em. They wouldn't stay home.", "s89boats-1a"],
  ] },
  q89Wow: { who: 'tremor', lines: [
    ["It's Tremor! I can see all of it! On six instruments!", "q89wow-1a"],
  ] },
  b89Crops: { who: 'barley', lines: [
    ["That's four hundred airplanes over my cabbages, fella!", "b89crops-1a"],
  ] },
  h89Ship: { who: 'whistler', lines: [
    ["Whistler here! There's something in that cloud, and it's big. Here it comes!", "h89ship-1a"],
  ] },
  a89Ship1: { who: 'awacs', lines: [
    ["Gunship. She's nothing but missiles. I know somebody who likes missiles.", "a89ship1-1a"],
  ] },
  j89Here: { who: 'jaybird', lines: [
    ["Did somebody say missiles? Hi, Ember One! Come get me!", "j89here-1a"],
  ] },
  j89With: { who: 'jaybird', lines: [
    ["Okay. Now fly at her and let her shoot. Watch this.", "j89with-1a"],
  ] },
  j89Once: { who: 'jaybird', lines: [
    ["One! Look at them go!", "j89once-1a"],
  ] },
  j89Twice: { who: 'jaybird', lines: [
    ["Twice. That's it. That's all I do.", "j89twice-1a"],
  ] },
  w89Own: { who: 'wing', lines: [
    ["She just got hit by her own missiles. Every one of them.", "w89own-1a"],
  ] },
  a89Ship2: { who: 'awacs', lines: [
    ["Here's the second one. Armor from end to end. Nothing we've got goes in.", "a89ship2-1a"],
  ] },
  f89Here: { who: 'fence', lines: [
    ["Fence Three. I've got four hundred guns and no supper. Show me where she is.", "f89here-1a"],
  ] },
  f89How: { who: 'fence', lines: [
    ["You know the rule. I shoot where you just were. Fly level, right at her height.", "f89how-1a"],
  ] },
  f89Fire: { who: 'fence', lines: [
    ["There she is. Hold that height. Hold it.", "f89fire-1a"],
  ] },
  f89Done: { who: 'fence', lines: [
    ["That's one gunship. Put it on my back pay.", "f89done-1a"],
  ] },
  a89Ship3: { who: 'awacs', lines: [
    ["Last one, and she's all guns. Don't go in there by yourself.", "a89ship3-1a"],
  ] },
  r89Here: { who: 'rime', lines: [
    ["Rime. Clinker's with me. We used to fly for her.", "r89here-1a"],
  ] },
  k89Here: { who: 'clinker', lines: [
    ["Six engines, and she turns like a cow. Come pick us up.", "k89here-1a"],
  ] },
  r89With: { who: 'rime', lines: [
    ["Her guns are on us now. Go.", "r89with-1a"],
  ] },
  a89Done3: { who: 'awacs', lines: [
    ["That's all three! Look at that, half of them are going home!", "a89done3-1a"],
  ] },
  c89Door: { who: 'comptroller', lines: [
    ["That's disappointing. We'll just keep the gate closed, then.", "c89door-1a"],
  ] },
  n89Time: { who: 'boxnine', lines: [
    ["Box Nine here. Ember One, what time is it?", "n89time-1a"],
  ] },
  a89Time: { who: 'awacs', lines: [
    ["Ten past four, Box Nine.", "a89time-1a"],
  ] },
  n89OnTime: { who: 'boxnine', lines: [
    ["Then I'm on time. Keep them off my track, please. There's nobody aboard.", "n89ontime-1a"],
  ] },
  e89Train: { who: 'enemy', lines: [
    ["There's a train! There's a train coming at the gate!", "e89train-1a"],
  ] },
  v89Open: { who: 'evensong', lines: [
    ["It's open. Nine years, and all it took was a train.", "v89open-1a"],
  ] },
  a89Win: { who: 'awacs', lines: [
    ["Look around, Ember One. That's everybody. Get some sleep. One more tomorrow.", "a89win-1a"],
  ] },
  a82Brief1: { who: 'awacs', lines: [
    ["That's Overtime. Everything they've ever shot at you was built in there.", "a82brief1-1a"],
  ] },
  b82Brief2: { who: 'barley', lines: [
    ["My sister's girl works there. Thirty hours straight! Doors are locked. Locked!", "b82brief2-1a"],
  ] },
  v82Brief3: { who: 'evensong', lines: [
    ["The Line runs by itself. Somebody has to fly in and stop its clock.", "v82brief3-1a"],
  ] },
  b82Go: { who: 'barley', lines: [
    ["Four gates, son. Big padlock on each. You ever shot a padlock?", "b82go-1a"],
  ] },
  w82Smoke: { who: 'wing', lines: [
    ["Smells like my uncle's garage down here.", "w82smoke-1a"],
  ] },
  a82First: { who: 'awacs', lines: [
    ["New fighter just rolled off the Line. Still got plastic on the seat.", "a82first-1a"],
  ] },
  c82Hello: { who: 'comptroller', lines: [
    ["Hi, Ember One. Quick note: you're blocking a loading zone.", "c82hello-1a"],
  ] },
  c82Lunch: { who: 'comptroller', lines: [
    ["Those gates are locked for safety. The form's very clear about that.", "c82lunch-1a"],
  ] },
  b82Gate1: { who: 'barley', lines: [
    ["That's one open! Look at 'em run! Straight for the pub!", "b82gate1-1a"],
  ] },
  w82Gate2: { who: 'wing', lines: [
    ["Two open. I've never seen people leave work that fast.", "w82gate2-1a"],
  ] },
  b82Gate3: { who: 'barley', lines: [
    ["Three! Tell 'em the first round's on Barley!", "b82gate3-1a"],
  ] },
  v82Gate4: { who: 'evensong', lines: [
    ["That's everyone. Nobody's left in there now. Just the machines.", "v82gate4-1a"],
  ] },
  w82Another: { who: 'wing', lines: [
    ["Another one. They don't even wait for the paint to dry.", "w82another-1a"],
  ] },
  v82Runs: { who: 'evensong', lines: [
    ["Listen. It's still running. It only stops for the master clock.", "v82runs-1a"],
  ] },
  a82Frame: { who: 'awacs', lines: [
    ["The green frame's your way through. Under the hammer, or over it.", "a82frame-1a"],
  ] },
  w82Crazy: { who: 'wing', lines: [
    ["You're really going in there. Okay. I'll watch the outside.", "w82crazy-1a"],
  ] },
  b82In: { who: 'barley', lines: [
    ["He's inside! He flew into the building! I gotta sit down.", "b82in-1a"],
  ] },
  w82Got1: { who: 'wing', lines: [
    ["Clock's down! Keep going, get out the other end!", "w82got1-1a"],
  ] },
  w82Ouch: { who: 'wing', lines: [
    ["That was a hammer! Slow down, use your brakes!", "w82ouch-1a"],
  ] },
  a82Again: { who: 'awacs', lines: [
    ["It's still ticking. Come around and go through again.", "a82again-1a"],
  ] },
  v82Spare: { who: 'evensong', lines: [
    ["It hasn't stopped. There's a spare clock, back at the other end.", "v82spare-1a"],
  ] },
  c82Spare: { who: 'comptroller', lines: [
    ["We always keep a spare. That's just good planning.", "c82spare-1a"],
  ] },
  a82Dark: { who: 'awacs', lines: [
    ["They've lost the lights. Go by the green frame, and the beat.", "a82dark-1a"],
  ] },
  w82Got2: { who: 'wing', lines: [
    ["That's the last one. It's stopping. Everything's stopping.", "w82got2-1a"],
  ] },
  v82Quiet: { who: 'evensong', lines: [
    ["Hear that? That's nine years of overtime, stopping.", "v82quiet-1a"],
  ] },
  b82Radio: { who: 'barley', lines: [
    ["Somebody turned a radio on. Well, would you listen to that.", "b82radio-1a"],
  ] },
  c82Out: { who: 'comptroller', lines: [
    ["I'll need a reason for the stoppage. There's a box for it.", "c82out-1a"],
  ] },
  a82Win: { who: 'awacs', lines: [
    ["Shift's over, Ember One. Clock out and come home.", "a82win-1a"],
  ] },
  a85Brief1: { who: 'awacs', lines: [
    ["The Payroll's leaving tonight. Thirty cars, and everything nine years took.", "a85brief1-1a"],
  ] },
  v85Brief2: { who: 'evensong', lines: [
    ["The great seal's in the car behind the engine. No seal, no signature.", "v85brief2-1a"],
  ] },
  b85Brief3: { who: 'barley', lines: [
    ["Shoot the couplings, son! From the back! We'll bring buckets!", "b85brief3-1a"],
  ] },
  a85Go: { who: 'awacs', lines: [
    ["There it goes. Two hundred fifty miles an hour, dead straight.", "a85go-1a"],
  ] },
  w85Low: { who: 'wing', lines: [
    ["Get in behind it, nice and low. It'll pull you right along.", "w85low-1a"],
  ] },
  w85Glow: { who: 'wing', lines: [
    ["See the one that's glowing? That's the coupling. Guns.", "w85glow-1a"],
  ] },
  b85One: { who: 'barley', lines: [
    ["There's some loose! It's raining money, Edna!", "b85one-1a"],
  ] },
  w85Two: { who: 'wing', lines: [
    ["It's all over the field. I've never shot money before.", "w85two-1a"],
  ] },
  v85Nine: { who: 'evensong', lines: [
    ["That's nine years of everybody's wages, lying in the grass.", "v85nine-1a"],
  ] },
  a85Gun: { who: 'awacs', lines: [
    ["Gun car on that one. It turns slowly, so switch sides.", "a85gun-1a"],
  ] },
  c85Hello: { who: 'comptroller', lines: [
    ["Ember One, that's company property you're dropping.", "c85hello-1a"],
  ] },
  c85Count: { who: 'comptroller', lines: [
    ["I'm going to need every one of those coins back.", "c85count-1a"],
  ] },
  b85Buckets: { who: 'barley', lines: [
    ["Little Debt's out with buckets! Upper Debt brought a wheelbarrow!", "b85buckets-1a"],
  ] },
  a85Bridge: { who: 'awacs', lines: [
    ["Bridge ahead. Hop it.", "a85bridge-1a"],
  ] },
  a85Cut: { who: 'awacs', lines: [
    ["Cutting ahead. There's no room beside it, so stay above.", "a85cut-1a"],
  ] },
  a85Jets: { who: 'awacs', lines: [
    ["Two fighters down the line, coming right at you.", "a85jets-1a"],
  ] },
  a85Jets2: { who: 'awacs', lines: [
    ["Two more. Don't let 'em pull you off the train.", "a85jets2-1a"],
  ] },
  w85Half: { who: 'wing', lines: [
    ["Half of it's gone. Look behind you. That's a gold road.", "w85half-1a"],
  ] },
  a85Slot: { who: 'awacs', lines: [
    ["The Slot's five miles out. After that it's inside a hill.", "a85slot-1a"],
  ] },
  v85Seal: { who: 'evensong', lines: [
    ["Only the seal's car left. Last coupling, Ember One.", "v85seal-1a"],
  ] },
  a85Hurry: { who: 'awacs', lines: [
    ["Two miles to the Slot. Now would be good.", "a85hurry-1a"],
  ] },
  a85Front: { who: 'awacs', lines: [
    ["You're out in front of it. Brake, and let it come back.", "a85front-1a"],
  ] },
  w85SealOff: { who: 'wing', lines: [
    ["That's it! It's off! It's rolling out!", "w85sealoff-1a"],
  ] },
  b85Catch: { who: 'barley', lines: [
    ["I got it! I got it! Okay, it's got me. It's fine.", "b85catch-1a"],
  ] },
  c85Out: { who: 'comptroller', lines: [
    ["That seal's an antique. Please be careful with it.", "c85out-1a"],
  ] },
  v85Look: { who: 'evensong', lines: [
    ["I used to stamp things with that. It's heavier than it looks.", "v85look-1a"],
  ] },
  a85Win: { who: 'awacs', lines: [
    ["Train's empty. Come on home, and check your pockets.", "a85win-1a"],
  ] },
  a86Brief1: { who: 'awacs', lines: [
    ["The Comptroller went through her files. Five old friends want a word with you.", "a86brief1-1a"],
  ] },
  v86Brief2: { who: 'evensong', lines: [
    ["She's paying them double. I don't think any of them came for the money.", "v86brief2-1a"],
  ] },
  b86Brief3: { who: 'barley', lines: [
    ["Moon's up, mist's down. Prettiest night all year. Try not to break it.", "b86brief3-1a"],
  ] },
  a86Go: { who: 'awacs', lines: [
    ["Five of them, one at a time. They're being very polite about it.", "a86go-1a"],
  ] },
  c86File: { who: 'comptroller', lines: [
    ["I looked you up, Ember One. You leave a lot of loose ends. Here they are.", "c86file-1a"],
  ] },
  g86In: { who: 'magpie', lines: [
    ["Zero seven! Still flying? I've still got that gap next to my canopy.", "g86in-1a"],
  ] },
  g86Run: { who: 'magpie', lines: [
    ["Ha! Had to try. Bye!", "g86run-1a"],
  ] },
  a86Magpie: { who: 'awacs', lines: [
    ["He always shoots early, then he runs. When he runs, go get him.", "a86magpie-1a"],
  ] },
  g86Down: { who: 'magpie', lines: [
    ["That's two jets you owe me! Getting out!", "g86down-1a"],
  ] },
  y86In: { who: 'wren', lines: [
    ["No walls tonight, Ember One. That's all right. I brought mist.", "y86in-1a"],
  ] },
  a86Wren: { who: 'awacs', lines: [
    ["Nothing locks in that mist. Wait till she comes up, or go down with the gun.", "a86wren-1a"],
  ] },
  y86Hide: { who: 'wren', lines: [
    ["You can't lock what you can't see.", "y86hide-1a"],
  ] },
  y86Down: { who: 'wren', lines: [
    ["Nicely flown. I think I'll go sit in a field for a while.", "y86down-1a"],
  ] },
  l86In: { who: 'lamplighter', lines: [
    ["I left the lamp on for you. Take your time. I always do.", "l86in-1a"],
  ] },
  a86Lamp: { who: 'awacs', lines: [
    ["He's slow, and he turns inside everybody. Don't turn with him. Go past, come back.", "a86lamp-1a"],
  ] },
  l86Down: { who: 'lamplighter', lines: [
    ["Well. That was worth staying up for. Good night, Ember One.", "l86down-1a"],
  ] },
  w86Easy: { who: 'wing', lines: [
    ["Three down. You okay, One? You went real quiet.", "w86easy-1a"],
  ] },
  r86In: { who: 'rime', lines: [
    ["You remember me. White jet. I was the quiet one.", "r86in-1a"],
  ] },
  k86In: { who: 'clinker', lines: [
    ["And I was the loud one! There used to be three of us. They got jobs.", "k86in-1a"],
  ] },
  a86Two: { who: 'awacs', lines: [
    ["Rime climbs and drops on you. Clinker never quits turning left. Both at once.", "a86two-1a"],
  ] },
  r86Up: { who: 'rime', lines: [
    ["Up here the moon's behind me. Try it.", "r86up-1a"],
  ] },
  k86Turn: { who: 'clinker', lines: [
    ["Round and round! I never get dizzy. Do you get dizzy?", "k86turn-1a"],
  ] },
  r86Stop: { who: 'rime', lines: [
    ["That's enough. I'm done.", "r86stop-1a"],
  ] },
  k86Stop: { who: 'clinker', lines: [
    ["Okay, okay! I give. Whew.", "k86stop-1a"],
  ] },
  a86Stop: { who: 'awacs', lines: [
    ["They've both stopped. Leave your guns alone and look left and right.", "a86stop-1a"],
  ] },
  k86Why: { who: 'clinker', lines: [
    ["Hey, Ember One. What are they paying you?", "k86why-1a"],
  ] },
  w86Same: { who: 'wing', lines: [
    ["Same as you, buddy. Nothing.", "w86same-1a"],
  ] },
  k86Nothing: { who: 'clinker', lines: [
    ["...Huh. Nine years. I never did the math.", "k86nothing-1a"],
  ] },
  r86City: { who: 'rime', lines: [
    ["You can see the whole city from up here. There are people in it.", "r86city-1a"],
  ] },
  k86Later: { who: 'clinker', lines: [
    ["Save us a spot up there. We'll be late. We're always late.", "k86later-1a"],
  ] },
  v86Count: { who: 'evensong', lines: [
    ["She sent five of them to collect. I don't think that's in her column.", "v86count-1a"],
  ] },
  a86Win: { who: 'awacs', lines: [
    ["That's the whole class, Ember One. Come on home.", "a86win-1a"],
  ] },
  a90Brief1: { who: 'awacs', lines: [
    ["That's the Plinth. Four gun towers, one front door, and she's home.", "a90brief1-1a"],
  ] },
  v90Brief2: { who: 'evensong', lines: [
    ["I worked under that square for nine years. I never saw the plans.", "v90brief2-1a"],
  ] },
  b90Brief3: { who: 'barley', lines: [
    ["City's empty. Everybody's down in the cellars. So go on, knock.", "b90brief3-1a"],
  ] },
  a90Go: { who: 'awacs', lines: [
    ["Every light in that place is on. Go say hello, Ember One.", "a90go-1a"],
  ] },
  c90Hi: { who: 'comptroller', lines: [
    ["Good evening, Ember One. You're just in time. We close at six.", "c90hi-1a"],
  ] },
  b90Lamps: { who: 'barley', lines: [
    ["See all them lamps out there? That's us. We ain't going anywhere.", "b90lamps-1a"],
  ] },
  f90Empty: { who: 'fence', lines: [
    ["Fence Three. Nobody's left in those streets. I checked twice.", "f90empty-1a"],
  ] },
  w90Two: { who: 'wing', lines: [
    ["Two's here. I brought missiles and some very bad feelings.", "w90two-1a"],
  ] },
  c90Cost: { who: 'comptroller', lines: [
    ["Do you know what one jet costs? I do. To the penny.", "c90cost-1a"],
  ] },
  a90Jets: { who: 'awacs', lines: [
    ["Her last two pilots, coming in from the southwest.", "a90jets-1a"],
  ] },
  v90Pipes: { who: 'evensong', lines: [
    ["I used to hear it at night, under the floor. I thought it was the pipes.", "v90pipes-1a"],
  ] },
  d90Hill: { who: 'drover', lines: [
    ["I've lived beside hills all my life. They mostly stay put.", "d90hill-1a"],
  ] },
  c90Penny: { who: 'comptroller', lines: [
    ["Eleven cities, and I'm still off by one. It's always one.", "c90penny-1a"],
  ] },
  a90Gun: { who: 'awacs', lines: [
    ["One gun's still on you. Don't shoot. Just... don't.", "a90gun-1a"],
  ] },
  a90Had: { who: 'awacs', lines: [
    ["You didn't have to do that.", "a90had-1a"],
  ] },
  c90Never: { who: 'comptroller', lines: [
    ["I never got to the end of it. ...The counting, I mean.", "c90never-1a"],
  ] },
  v90Knew: { who: 'evensong', lines: [
    ["She's just sitting there. She looks like my aunt.", "v90knew-1a"],
  ] },
  f90Paid: { who: 'fence', lines: [
    ["Fence Three, all guns down. Did anybody hear anything about August?", "f90paid-1a"],
  ] },
  b90Quiet: { who: 'barley', lines: [
    ["Listen to that. Nine years, and it's quit ticking.", "b90quiet-1a"],
  ] },
  a90Win: { who: 'awacs', lines: [
    ["That was the last one, Ember One. Come on home.", "a90win-1a"],
  ] },
  v90End1: { who: 'evensong', lines: [
    ["Nine years. I went by my old house this morning. Somebody's painted the door.", "v90end1-1a"],
  ] },
  b90End2: { who: 'barley', lines: [
    ["You left tire marks in my field, fella! I'm keeping 'em!", "b90end2-1a"],
  ] },
  a90End3: { who: 'awacs', lines: [
    ["No more fronts, Ember One. Nothing on the board at all. Go outside.", "a90end3-1a"],
  ] },
  ctSalvo: { who: 'awacs', lines: [
    ["All four towers are coming around on you! Get out of that line!", "ctsalvo-1a"],
  ] },
  ctTotal: { who: 'awacs', lines: [
    ["It stopped. That's a countdown! Climb, or get behind a leg!", "cttotal-1a"],
  ] },
  ctHit1: { who: 'comptroller', lines: [
    ["There. That one goes under losses.", "cthit1-1a"],
  ] },
  ctMiss1: { who: 'comptroller', lines: [
    ["Hm. I had that down as a hit.", "ctmiss1-1a"],
  ] },
  ctHit2: { who: 'comptroller', lines: [
    ["And that's the subtotal.", "cthit2-1a"],
  ] },
  ctMiss2: { who: 'comptroller', lines: [
    ["You never do add up, Ember One.", "ctmiss2-1a"],
  ] },
  ctTower1: { who: 'wing', lines: [
    ["One tower down! Three to go!", "cttower1-1a"],
  ] },
  ctTower3: { who: 'awacs', lines: [
    ["One gun tower left. Finish it.", "cttower3-1a"],
  ] },
  ctStands0: { who: 'wing', lines: [
    ["Its windows are going out. Left to right. Like somebody's reading it.", "ctstands0-1a"],
  ] },
  ctStands1: { who: 'awacs', lines: [
    ["Ember One... it's getting up. The whole thing's getting up.", "ctstands1-1a"],
  ] },
  ctFile: { who: 'comptroller', lines: [
    ["I've kept your file since day one, Ember One. Every flight. Every crash.", "ctfile-1a"],
  ] },
  ctCareful: { who: 'comptroller', lines: [
    ["Careful, please. Those houses are assets.", "ctcareful-1a"],
  ] },
  ctKnee1: { who: 'awacs', lines: [
    ["That knee's gone! It's limping. Keep going!", "ctknee1-1a"],
  ] },
  ctKnee3: { who: 'wing', lines: [
    ["That's three! How is it still walking?", "ctknee3-1a"],
  ] },
  ctKnee5: { who: 'awacs', lines: [
    ["One good knee left. Hit it while that leg's up.", "ctknee5-1a"],
  ] },
  ctLimps: { who: 'awacs', lines: [
    ["It's done for. Let it get out of town first.", "ctlimps-1a"],
  ] },
  ctKneels: { who: 'awacs', lines: [
    ["It's going down! Get clear of it!", "ctkneels-1a"],
  ] },
  ctBooks: { who: 'comptroller', lines: [
    ["Fine. Come on in. Check my books. You'll find they balance.", "ctbooks-1a"],
  ] },
  ctInside: { who: 'evensong', lines: [
    ["You're inside. Straight on, Ember One. Watch the beads, they keep time.", "ctinside-1a"],
  ] },
  ctPin1: { who: 'evensong', lines: [
    ["That's one pin. Come around again. Take your time.", "ctpin1-1a"],
  ] },
  ctPin2: { who: 'evensong', lines: [
    ["One left. That's all that's holding any of this up.", "ctpin2-1a"],
  ] },
  ctFalls: { who: 'comptroller', lines: [
    ["No, wait. Wait, I'm not finished.", "ctfalls-1a"],
  ] },
  a84Brief1: { who: 'awacs', lines: [
    ["We need a look at the Flats. Nobody lives there. There's nothing to hide behind, either.", "a84brief1-1a"],
  ] },
  v84Brief2: { who: 'evensong', lines: [
    ["The Comptroller counted your aircraft this morning. One. She's sending twelve. She likes to be sure.", "v84brief2-1a"],
  ] },
  b84Brief3: { who: 'barley', lines: [
    ["Son, the sky's the wrong color out there! Cows won't go out! Well, one did!", "b84brief3-1a"],
  ] },
  a84Twelve: { who: 'awacs', lines: [
    ["Twelve of them, dead ahead. That's too many. Do not stop and fight.", "a84twelve-1a"],
  ] },
  w84What: { who: 'wing', lines: [
    ["Uh. What is that? What's the sky doing?", "w84what-1a"],
  ] },
  b84Weather: { who: 'barley', lines: [
    ["That's not weather, son! That's a TORNADO! Get over there!", "b84weather-1a"],
  ] },
  x84Close: { who: 'wing3', lines: [
    ["He's right. Nobody sane follows you in there. A few hundred meters off, no closer.", "x84close-1a"],
  ] },
  b84Left: { who: 'barley', lines: [
    ["Keep it on your LEFT! It turns that way! It'll sling you like a rock!", "b84left-1a"],
  ] },
  x84Sling: { who: 'wing3', lines: [
    ["Look at your speed! It's slinging you! Stay with it!", "x84sling-1a"],
  ] },
  v84Missile: { who: 'evensong', lines: [
    ["Their missiles are losing you. They don't know which way is up near that thing.", "v84missile-1a"],
  ] },
  e84Taken: { who: 'enemy', lines: [
    ["It's got me! It's got my wing! It's got my...", "e84taken-1a"],
  ] },
  w84Gone: { who: 'wing', lines: [
    ["It just ate his airplane! ...There's his chute. He's okay. Wow.", "w84gone-1a"],
  ] },
  b84Cow: { who: 'barley', lines: [
    ["You see a cow in there? Black spots? That's Doris!", "b84cow-1a"],
  ] },
  b84Bill: { who: 'barley', lines: [
    ["Ha! I oughta send that thing a thank-you card!", "b84bill-1a"],
  ] },
  w84Thrown: { who: 'wing', lines: [
    ["You okay? One! It spat you out!", "w84thrown-1a"],
  ] },
  b84Two: { who: 'barley', lines: [
    ["Aw, no. It's two of them now! And that one's headed for my barn!", "b84two-1a"],
  ] },
  v84Stove: { who: 'evensong', lines: [
    ["It lives on heat. That's the Charter's five burners, flaring leftover fuel day and night.", "v84stove-1a"],
  ] },
  b84Barn: { who: 'barley', lines: [
    ["Barn's empty! But I just PAINTED it! Go put that stove out!", "b84barn-1a"],
  ] },
  b84One: { who: 'barley', lines: [
    ["That's one! It felt that! Keep going!", "b84one-1a"],
  ] },
  v84Thin: { who: 'evensong', lines: [
    ["It's getting thinner. Two more.", "v84thin-1a"],
  ] },
  b84Hurry: { who: 'barley', lines: [
    ["Any time now, son! It's crossing my fence!", "b84hurry-1a"],
  ] },
  b84Barn2: { who: 'barley', lines: [
    ["...There goes the barn. That was forty gallons of red.", "b84barn2-1a"],
  ] },
  b84Starve: { who: 'barley', lines: [
    ["Look at that. It's starving. Skinny as my brother-in-law.", "b84starve-1a"],
  ] },
  b84Fine: { who: 'barley', lines: [
    ["Hey! The cow's in the pond! She's fine! She's FINE!", "b84fine-1a"],
  ] },
  a84Win: { who: 'awacs', lines: [
    ["Hardly anybody left up there. The cow is fine. I repeat: the cow is fine.", "a84win-1a"],
  ] },
  a87Brief1: { who: 'awacs', lines: [
    ["Third Fence. Four hundred guns, and the lady who runs them wants one good reason.", "a87brief1-1a"],
  ] },
  v87Brief2: { who: 'evensong', lines: [
    ["I read her mail. Nobody's paid her since August. She's done with them. Can't say it.", "v87brief2-1a"],
  ] },
  f87Brief3: { who: 'fence', lines: [
    ["Slow, level, wheels down, lights on. Right through the middle. Touch that trigger, I'll know.", "f87brief3-1a"],
  ] },
  f87Slow: { who: 'fence', lines: [
    ["That's him? Huh. Okay. Nice and slow, pal. Keep it coming.", "f87slow-1a"],
  ] },
  a87Hands: { who: 'awacs', lines: [
    ["Hands off that trigger, Ember One. Don't even look at it.", "a87hands-1a"],
  ] },
  f87One: { who: 'fence', lines: [
    ["That's one mile. Everybody's looking at you. Don't make it weird.", "f87one-1a"],
  ] },
  f87Walter: { who: 'fence', lines: [
    ["WHO WAS THAT?! ...That was Walter. Walter's sorry.", "f87walter-1a"],
  ] },
  f87Two: { who: 'fence', lines: [
    ["Two miles. Still here. Huh.", "f87two-1a"],
  ] },
  w87Shot: { who: 'wing', lines: [
    ["They're shooting at you! One! Those aren't hers, they're the Comptroller's!", "w87shot-1a"],
  ] },
  c87Hi: { who: 'comptroller', lines: [
    ["Hi, Ember One. Feel free to shoot back. Nobody would blame you.", "c87hi-1a"],
  ] },
  f87Three: { who: 'fence', lines: [
    ["Three. Don't you do it. Don't you do it.", "f87three-1a"],
  ] },
  e87Come: { who: 'enemy', lines: [
    ["Come on, hero. I'm right here. Take the shot!", "e87come-1a"],
  ] },
  f87Four: { who: 'fence', lines: [
    ["Four. Okay. Okay, okay, okay.", "f87four-1a"],
  ] },
  c87Order: { who: 'comptroller', lines: [
    ["Fence Three, please shoot him now. Per my last message.", "c87order-1a"],
  ] },
  f87August: { who: 'fence', lines: [
    ["Yeah? Per MY last message: where's my money for September?", "f87august-1a"],
  ] },
  f87Five: { who: 'fence', lines: [
    ["Five. ...He did it. Son of a gun, he really did it.", "f87five-1a"],
  ] },
  f87Fast: { who: 'fence', lines: [
    ["Too fast! Slow it down, or I swear.", "f87fast-1a"],
  ] },
  f87High: { who: 'fence', lines: [
    ["Keep it level. Like you're carrying soup.", "f87high-1a"],
  ] },
  f87Away: { who: 'fence', lines: [
    ["Hey. Hey! Where are you going? Straight on!", "f87away-1a"],
  ] },
  f87Trig: { who: 'fence', lines: [
    ["He fired! HOLD it! Everybody hold it. ...Last chance, pal.", "f87trig-1a"],
  ] },
  f87Lost: { who: 'fence', lines: [
    ["That's it. I tried. Open up.", "f87lost-1a"],
  ] },
  f87Up: { who: 'fence', lines: [
    ["All guns: barrels up. Now turn around. No, Walter. The OTHER way around.", "f87up-1a"],
  ] },
  f87Bomb: { who: 'fence', lines: [
    ["Bombers, coming for my guns! Get level with them. We shoot at whatever height you fly.", "f87bomb-1a"],
  ] },
  a87Same: { who: 'awacs', lines: [
    ["You're the rangefinder now, Ember One. Match their height, right over the guns.", "a87same-1a"],
  ] },
  f87Black: { who: 'fence', lines: [
    ["Ha! Look at that! Three seconds late and right on time!", "f87black-1a"],
  ] },
  f87Other: { who: 'fence', lines: [
    ["Next bunch is at a different height. Take my guns with you.", "f87other-1a"],
  ] },
  f87Coffee: { who: 'fence', lines: [
    ["That was my coffee machine! Oh, now it's personal.", "f87coffee-1a"],
  ] },
  v87Guard: { who: 'evensong', lines: [
    ["That's her own guard. They'll follow you anywhere. So go somewhere bad.", "v87guard-1a"],
  ] },
  f87Follow: { who: 'fence', lines: [
    ["Drag them up and down through my flak! Just don't park in it!", "f87follow-1a"],
  ] },
  f87Mine: { who: 'fence', lines: [
    ["That's MY flak you're sitting in! Move!", "f87mine-1a"],
  ] },
  w87Flak: { who: 'wing', lines: [
    ["They're flying right into it! They think it's on their side!", "w87flak-1a"],
  ] },
  c87File: { who: 'comptroller', lines: [
    ["Fence Three, I'm going to have to put this in your file.", "c87file-1a"],
  ] },
  f87File: { who: 'fence', lines: [
    ["Put it next to August.", "f87file-1a"],
  ] },
  e87Ours: { who: 'enemy', lines: [
    ["That's our own flak! Why is that our own flak?!", "e87ours-1a"],
  ] },
  a87Win: { who: 'awacs', lines: [
    ["Four hundred guns, and not one of them's looking at you anymore. Nice breathing, Ember One.", "a87win-1a"],
  ] },
  a91Witness: { who: 'awacs', lines: [
    ["They've all signed. There's one line left. It says witness. That's you.", "a91witness-1a"],
  ] },
  b91Handwriting: { who: 'barley', lines: [
    ["Use your good handwriting!", "b91handwriting-1a"],
  ] },
  v91Night1: { who: 'evensong', lines: [
    ["This is Evensong, on every frequency. Theirs, ours, and the farmers'.", "v91night1-1a"],
  ] },
  v91Night2: { who: 'evensong', lines: [
    ["It's over. Whatever you're holding, you can put it down now.", "v91night2-1a"],
  ] },
  v91Night3: { who: 'evensong', lines: [
    ["For nine years I told every one of you: turn for home, I'll find you one.", "v91night3-1a"],
  ] },
  v91Night4: { who: 'evensong', lines: [
    ["I never had one. I said it because you needed somewhere to turn.", "v91night4-1a"],
  ] },
  v91Night5: { who: 'evensong', lines: [
    ["Tonight there is one. There's one for everybody. I checked the list twice.", "v91night5-1a"],
  ] },
  v91Night6: { who: 'evensong', lines: [
    ["The lamps are on, the runways are open, and nobody's asking whose side you were on.", "v91night6-1a"],
  ] },
  v91Night7: { who: 'evensong', lines: [
    ["So turn for home. Fly slow. Mind the geese.", "v91night7-1a"],
  ] },
  v91Night8: { who: 'evensong', lines: [
    ["I'll stay up until the last of you is down.", "v91night8-1a"],
  ] },
  v91Night9: { who: 'evensong', lines: [
    ["Good night, Ember One. Good night, everybody. Evensong, signing off.", "v91night9-1a"],
  ] },
};

// music, in audio/music/: each track and the level that evens out its loudness. title and fight are the title
// screen and the flying; hangar is the hangar and the briefing; debrief follows a mission; sting holds the two
// short pieces played once when a mission is won or lost.
export const MUSIC = {"charter": [["charter-autumnroad", 0.58]], "count": [["count-balancedue", 0.55]], "payroll": [["payroll-loosechange", 0.7]], "everybody": [["everybody-allhands", 0.59]], "goodnight": [["goodnight-bothsides", 0.75]], "city": [["halcyon-rushhour", 0.52]], "crown": [["crown-elevenlights", 0.56]], "race": [["race-speedlimit", 0.7]], "candles": [["candles-onelight", 0.86]], "fire": [["smokeholm-blacksand", 0.5]], "bellows": [["bellows-breath", 0.65]], "ashes": [["ashes-followmylights", 0.81]], "peaks": [["peaks-abovetheweather", 0.65]], "stairkeeper": [["stairkeeper-ontime", 0.61]], "lanterns": [["lanterns-ninebells", 0.78]], "ferryman": [["ferryman-drownedbell", 0.55]], "delta": [["delta-undergreen", 0.79]], "title": [["title-sundown", 0.61]], "fight": [["fight-afterburner", 0.55], ["fight-bandits", 0.65], ["fight-crosswind", 0.6], ["fight-ironwing", 0.56], ["fight-redline", 0.56], ["fight-vanguard", 0.52]], "boss": [["boss-leviathan", 0.53]], "brief": [["brief-coldlight", 1.1]], "dawn": [["dawn-longswell", 0.63]], "debrief": [["debrief-afterglow", 1.12]], "desert": [["desert-cinnabar", 0.6]], "duel": [["duel-crossfire", 0.55]], "hangar": [["hangar-standby", 0.68]], "home": [["home-firstlight", 0.9], ["home-landfall", 0.63]], "last": [["last-evensong", 0.58]], "longnight": [["longnight-vesperbell", 0.64]], "low": [["low-undertow", 1.07]], "menu": [["menu-harrow", 0.65]], "mist": [["mist-smalllight", 0.69]], "north": [["north-longsound", 0.55]], "patience": [["patience-saltgrinder", 0.55]], "storm": [["storm-thunderhead", 0.58]], "sting": {"act": ["sting-act", 1.22], "lose": ["sting-lose", 0.92], "takeoff": ["sting-takeoff", 0.79], "win": ["sting-win", 0.98]}};
