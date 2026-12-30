// The radio of the eighth act, over the Charterlands: key, who says it, the exact words, and how. Packs 81 to 90, one a mission, in their order (mission 71 is pack 81, mission 80 is pack 90: the number in the key is the pack its
// recordings are fetched in). The letter in front says who speaks:
//   a Sundial; v Evensong, who hasn't been home in nine years, and this is home; w Ember Two; x Ember Three; e one of theirs;
//   b Barley, 74, a farmer, deaf in one ear and so he's loud, talks to Ember One as if he'd hired him to dust a field; a tractor, a radio in a biscuit tin, every village's phone number;
//   f Fence Three, 45, runs the third belt's four hundred guns: dead tired, sarcastic, hasn't been paid since August;
//   c the Comptroller, 66, the head of it all: accounts, pleasant, flat, a little hurt, never raises her voice. She isn't cruel. She's just never looked up from the page;
//   and the friends: m Tamarisk, s Stilt, h Whistler, n Box Nine, q Tremor, t Dispatch, j Jaybird, d Drover, r Rime, k Clinker.
// src/mission-act8.js puts them among the game's other lines. Write a line as it should be spoken: 4 to 16 words, short, dry, casual (contractions, American), nothing but the words. Everybody writes in his own block below,
// and nowhere else. A key is letter + pack + a word: b81Hello.
const say = (who, usual) => (text, how = usual) => ({ who, text, how });
const a = say('awacs', 'calm, dry'), v = say('evensong', 'tired, kind, dry'), w = say('wing', 'easy, a little breathless'), x = say('wing3', 'serious, careful'), e = say('enemy', 'a pilot, rattled'),
  b = say('barley', 'loud, old, cheerful'), f = say('fence', 'dead tired, sarcastic'), c = say('comptroller', 'pleasant, flat, a little hurt'),
  m = say('tamarisk', 'warm, amused'), s = say('stilt', 'slow, dry'), h = say('whistler', 'quick, bright'), n = say('boxnine', 'unhurried, exact'), q = say('tremor', 'very excited'), t = say('dispatch', 'unhurried, deadpan, warm'), j = say('jaybird', 'fast, giggling'),
  d = say('drover', 'broad, unhurried, kind'), r = say('rime', 'cool, few words'), k = say('clinker', 'gruff');
export const LINES_EIGHT = {};
void [v, w, x, e, b, f, c, m, s, h, n, q, t, j, d, r, k];

// ======================================================================== 81: Front Door (LAND)
Object.assign(LINES_EIGHT, {
  a81Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a81Brief2: a('Look around, and come home.'),
  a81Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 82: Overtime (WORKS)
Object.assign(LINES_EIGHT, {
  a82Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a82Brief2: a('Look around, and come home.'),
  a82Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 83: Junk Mail (LAND)
Object.assign(LINES_EIGHT, {
  a83Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a83Brief2: a('Look around, and come home.'),
  a83Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 84: Tornado Watch (SKIES)
Object.assign(LINES_EIGHT, {
  a84Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a84Brief2: a('Look around, and come home.'),
  a84Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 85: Loose Change (WORKS)
Object.assign(LINES_EIGHT, {
  a85Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a85Brief2: a('Look around, and come home.'),
  a85Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 86: Class Reunion (COUNT)
Object.assign(LINES_EIGHT, {
  a86Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a86Brief2: a('Look around, and come home.'),
  a86Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 87: Hold Your Fire (SKIES)
Object.assign(LINES_EIGHT, {
  a87Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a87Brief2: a('Look around, and come home.'),
  a87Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 88: Wake-Up Call (SIGNET)
Object.assign(LINES_EIGHT, {
  a88Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a88Brief2: a('Look around, and come home.'),
  a88Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 89: Everybody (SIGNET)
Object.assign(LINES_EIGHT, {
  a89Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a89Brief2: a('Look around, and come home.'),
  a89Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 90: The Countinghouse (COUNT)
// (what the thing itself is answered with, and the Comptroller's words in the fight, are in src/count-says.js: keys ct...)
Object.assign(LINES_EIGHT, {
  a90Brief1: a('That\'s the Plinth. Four gun towers, one front door, and she\'s home.'),
  v90Brief2: v('I worked under that square for nine years. I never saw the plans.', 'quiet, uneasy'),
  b90Brief3: b('City\'s empty. Everybody\'s down in the cellars. So go on, knock.', 'loud, but gentle'),
  a90Go: a('Every light in that place is on. Go say hello, Ember One.'),
  c90Hi: c('Good evening, Ember One. You\'re just in time. We close at six.'),
  b90Lamps: b('See all them lamps out there? That\'s us. We ain\'t going anywhere.', 'loud, warm'),
  f90Empty: f('Fence Three. Nobody\'s left in those streets. I checked twice.', 'tired, serious for once'),
  w90Two: w('Two\'s here. I brought missiles and some very bad feelings.'),
  c90Cost: c('Do you know what one jet costs? I do. To the penny.'),
  a90Jets: a('Her last two pilots, coming in from the southwest.', 'quick, level'),
  v90Pipes: v('I used to hear it at night, under the floor. I thought it was the pipes.', 'very quiet'),
  d90Hill: d('I\'ve lived beside hills all my life. They mostly stay put.', 'slow, awed'),
  c90Penny: c('Eleven cities, and I\'m still off by one. It\'s always one.', 'flat, to herself'),
  a90Gun: a('One gun\'s still on you. Don\'t shoot. Just... don\'t.', 'very quiet'),
  a90Had: a('You didn\'t have to do that.', 'quiet, not angry'),
  c90Never: c('I never got to the end of it. ...The counting, I mean.', 'small, tired, human'),
  v90Knew: v('She\'s just sitting there. She looks like my aunt.', 'quiet, surprised'),
  f90Paid: f('Fence Three, all guns down. Did anybody hear anything about August?', 'tired, almost smiling'),
  b90Quiet: b('Listen to that. Nine years, and it\'s quit ticking.', 'quiet, for him'),
  a90Win: a('That was the last one, Ember One. Come on home.', 'warm, tired'),
});

// ======================================================================== the page at the end of the act, the last there is (SKIES; LAND has the signature and the good night)
Object.assign(LINES_EIGHT, {
  v90End1: v('Nine years. I went by my old house this morning. Somebody\'s painted the door.', 'quiet, happy'),
  b90End2: b('You left tire marks in my field, fella! I\'m keeping \'em!', 'loud, fond'),
  a90End3: a('No more fronts, Ember One. Nothing on the board at all. Go outside.', 'warm, quiet'),
});
export const CLOSING_EIGHT = ['v90End1', 'b90End2', 'a90End3'];
