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
  flak: { gain: 0.9, files: ["flak-1"] },
  shipGun: { gain: 0.7, files: ["shipgun-1"] },
  shipSink: { gain: 0.8, files: ["shipsink-1"] },
  graze: { gain: 0.8, files: ["graze-1"] },
  skim: { gain: 0.9, files: ["skim-1"] },
  card: { gain: 0.4, files: ["card-1"] },
  fuelBlast: { gain: 1.0, files: ["fuelblast-1"] },
  burnerLight: { gain: 0.7, files: ["burnerlight-1"] },
  sonicBoom: { gain: 0.9, files: ["sonicboom-1"] },
  creak: { gain: 0.5, files: ["creak-1"] },
  breath: { gain: 0.5, files: ["breath-1", "breath-2"] },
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
  missilePass: { gain: 0.6, files: ["missilepass-1"] },
  hullGroan: { gain: 0.7, files: ["hullgroan-1"] },
  fortressFall: { gain: 0.9, files: ["fortressfall-1"] },
  rainLoop: { gain: 0.5, files: ["rainloop-1"], loop: true },
  stormLoop: { gain: 0.5, files: ["stormloop-1"], loop: true },
  fortressLoop: { gain: 0.6, files: ["fortressloop-1"], loop: true },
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
  ] },
  clear: { who: 'awacs', lines: [
    ["Scope is clear. Nice work, Ember.", "clear-1a", "clear-1b"],
    ["That's all of them. Stay sharp.", "clear-2a", "clear-2b"],
    ["Wave cleared. Catch your breath.", "clear-3a", "clear-3b"],
  ] },
  kill: { who: 'awacs', lines: [
    ["Splash one!", "kill-1a", "kill-1b"],
    ["Bandit down.", "kill-2a", "kill-2b"],
    ["Good kill, good kill.", "kill-3a", "kill-3b"],
    ["Target destroyed.", "kill-4a", "kill-4b"],
    ["That's a confirmed kill.", "kill-5a", "kill-5b"],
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
  ] },
  evade: { who: 'awacs', lines: [
    ["Missile evaded.", "evade-1a", "evade-1b"],
    ["You shook it. Nice flying.", "evade-2a", "evade-2b"],
  ] },
  hit: { who: 'awacs', lines: [
    ["Ember One, you're hit!", "hit-1a", "hit-1b"],
    ["You're taking damage. Get out of there!", "hit-2a", "hit-2b"],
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
  ] },
  eLock: { who: 'enemy', lines: [
    ["He's locked onto me!", "elock-1a", "elock-1b"],
    ["I can't shake him!", "elock-2a", "elock-2b"],
  ] },
  eHit: { who: 'enemy', lines: [
    ["I'm hit! I'm hit!", "ehit-1a", "ehit-1b"],
    ["Taking damage!", "ehit-2a", "ehit-2b"],
  ] },
  eDown: { who: 'enemy', lines: [
    ["I'm going down! Ejecting!", "edown-1a", "edown-1b"],
    ["Mayday! Mayday!", "edown-2a", "edown-2b"],
  ] },
  eFox: { who: 'enemy', lines: [
    ["Fox two!", "efox-1a", "efox-1b"],
    ["Missile away!", "efox-2a", "efox-2b"],
  ] },
  eKill: { who: 'enemy', lines: [
    ["Got him! Scratch one.", "ekill-1a", "ekill-1b"],
  ] },
  eTaunt: { who: 'enemy', lines: [
    ["He's only one plane. Stay on him!", "etaunt-1a", "etaunt-1b"],
  ] },
  eFast: { who: 'enemy', lines: [
    ["He's too fast!", "efast-1a", "efast-1b"],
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
  ] },
  wFox: { who: 'wing', lines: [
    ["Missile away.", "wfox-1a"],
  ] },
  wKill: { who: 'wing', lines: [
    ["Bandit down.", "wkill-1a"],
  ] },
  wHit: { who: 'wing', lines: [
    ["I am hit. Heading home.", "whit-1a"],
  ] },
  wBack: { who: 'wing', lines: [
    ["Back with you, Ember One.", "wback-1a"],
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
};

// music, in audio/music/: each track and the level that evens out its loudness. title and fight are the title
// screen and the flying; hangar is the hangar and the briefing; debrief follows a mission; sting holds the two
// short pieces played once when a mission is won or lost.
export const MUSIC = {"title": [["title-sundown", 0.61]], "fight": [["fight-afterburner", 0.55], ["fight-bandits", 0.65], ["fight-ironwing", 0.56], ["fight-vanguard", 0.52]], "boss": [["boss-leviathan", 0.53]], "brief": [["brief-coldlight", 1.1]], "debrief": [["debrief-afterglow", 1.12]], "hangar": [["hangar-standby", 0.68]], "low": [["low-undertow", 1.07]], "storm": [["storm-thunderhead", 0.58]], "sting": {"lose": ["sting-lose", 0.92], "takeoff": ["sting-takeoff", 0.79], "win": ["sting-win", 0.98]}};
