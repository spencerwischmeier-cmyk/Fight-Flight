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
};

// music, in audio/music/: each track and the level that evens out its loudness
export const MUSIC = {"title": [["title-sundown", 0.61]], "fight": [["fight-afterburner", 0.55], ["fight-bandits", 0.65]]};
