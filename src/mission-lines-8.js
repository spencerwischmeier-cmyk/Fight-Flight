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
  a84Brief1: a('We need a look at the Flats. Nobody lives out there, so there\'s nothing to hide behind, either.'),
  v84Brief2: v('The Comptroller counted your aircraft this morning. One. She\'s sending twelve. She likes to be sure.'),
  b84Brief3: b('Son, the sky\'s the wrong color out there! Cows won\'t go out! Well, one did!'),
  a84Twelve: a('Twelve of them, dead ahead. That\'s too many. Do not stop and fight.', 'level, quick'),
  w84What: w('Uh. What is that? What\'s the sky doing?', 'uneasy'),
  b84Weather: b('That\'s not weather, son! That\'s a TORNADO! Get over there!', 'shouting, thrilled'),
  x84Close: x('He\'s right. Nobody sane follows you in there. A few hundred meters off, no closer.', 'serious, steady'),
  b84Left: b('Keep it on your LEFT! It turns that way! It\'ll throw you around like a rock on a string!', 'shouting over wind'),
  x84Sling: x('Look at your speed! It\'s slinging you! Stay with it!', 'amazed, trying to be serious'),
  v84Missile: v('Their missiles are losing you. They don\'t know which way is up near that thing.', 'surprised, pleased'),
  e84Taken: e('It\'s got me! It\'s got my wing! It\'s got my...', 'a pilot, screaming, cut off'),
  w84Gone: w('Did it just eat him? It just ate him!', 'horrified, laughing'),
  b84Cow: b('You see a cow in there? Brown spots? That\'s Doris!', 'shouting, worried'),
  b84Bill: b('Ha! I oughta send that thing a thank-you card!', 'delighted'),
  w84Thrown: w('You okay? One! It spat you out!', 'alarmed'),
  b84Two: b('Aw, no. It\'s two of them now! And that one\'s headed for my barn!', 'loud, dismayed'),
  v84Stove: v('It lives on heat. The Charter flares its leftover fuel right under it, five burners, day and night.', 'quick, clear'),
  b84Barn: b('Barn\'s empty! But I just PAINTED it! Go put that stove out!', 'shouting'),
  b84One: b('That\'s one! It felt that! Keep going!', 'excited'),
  v84Thin: v('It\'s getting thinner. Two more.', 'quiet, hopeful'),
  b84Hurry: b('Any time now, son! It\'s crossing my fence!', 'shouting, urgent'),
  b84Barn2: b('...There goes the barn. That was forty gallons of red.', 'crushed, dry'),
  b84Starve: b('Look at that. It\'s starving. Skinny as my brother-in-law.', 'awed, then dry'),
  b84Fine: b('Hey! The cow\'s in the pond! She\'s fine! She\'s FINE!', 'shouting, overjoyed'),
  a84Win: a('Twelve went in, and hardly anybody came out. The cow is fine. I repeat, the cow is fine.', 'deadpan'),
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
  a87Brief1: a('Third Fence. Four hundred guns, and the lady who runs them wants one good reason.'),
  v87Brief2: v('I\'ve been reading her mail. Nobody\'s paid her since August. She\'s done with them, she just can\'t say it.'),
  f87Brief3: f('Slow, level, wheels down, lights on. Right through the middle. You touch that trigger, I\'ll know.'),
  f87Slow: f('That\'s him? Huh. Okay. Nice and slow, pal. Keep it coming.'),
  a87Hands: a('Hands off that trigger, Ember One. Don\'t even look at it.', 'nearly whispering'),
  f87One: f('That\'s one mile. Everybody\'s looking at you. Don\'t make it weird.', 'low, tense, dry'),
  f87Walter: f('WHO WAS THAT?! ...That was Walter. Walter\'s sorry.', 'shouts, then flat'),
  f87Two: f('Two miles. Still here. Huh.', 'low, tense'),
  w87Shot: w('They\'re shooting at you! One! Those aren\'t hers, they\'re the Comptroller\'s!', 'alarmed'),
  c87Hi: c('Hi, Ember One. Feel free to shoot back. Nobody would blame you.', 'pleasant, helpful'),
  f87Three: f('Three. Don\'t you do it. Don\'t you do it.', 'under her breath'),
  e87Come: e('Come on, hero. I\'m right here. Take the shot!', 'a pilot, taunting'),
  f87Four: f('Four. Okay. Okay, okay, okay.', 'holding her breath'),
  c87Order: c('Fence Three, please shoot him now. Per my last message.', 'pleasant, flat'),
  f87August: f('Yeah? Per MY last message: where\'s my money for September?', 'slow, dangerous, dry'),
  f87Five: f('Five. ...He did it. Son of a gun, he really did it.', 'breathes out, moved'),
  f87Fast: f('Too fast! Slow it down, or I swear.', 'sharp'),
  f87High: f('Keep it level. Like you\'re carrying soup.', 'tense, dry'),
  f87Away: f('Hey. Hey! Where are you going? Straight on!', 'sharp'),
  f87Trig: f('He fired! HOLD it! Everybody hold it. ...Last chance, pal.', 'shouting, then low'),
  f87Lost: f('That\'s it. I tried. Open up.', 'tired, final'),
  f87Up: f('All guns: barrels up. Now turn around. No, Walter. The OTHER way around.', 'loud, grinning'),
  f87Bomb: f('She\'s sending bombers for my guns. Get level with them. We\'ll shoot at whatever height you fly.', 'quick, awake now'),
  a87Same: a('You\'re the rangefinder now, Ember One. Match their height, right over the guns.'),
  f87Black: f('Ha! Look at that! Three seconds late and right on time!', 'delighted'),
  f87Other: f('Next bunch is at a different height. Take my guns with you.', 'quick'),
  f87Coffee: f('That was my coffee machine! Oh, now it\'s personal.', 'outraged'),
  v87Guard: v('That\'s her own guard. They\'ll follow you anywhere. So go somewhere bad.', 'dry, pleased'),
  f87Follow: f('Drag them up and down through my flak! Just don\'t park in it!', 'loud, enjoying it'),
  f87Mine: f('That\'s MY flak you\'re sitting in! Move!', 'shouts'),
  w87Flak: w('They\'re flying right into it! They think it\'s on their side!', 'laughing'),
  c87File: c('Fence Three, I\'m going to have to put this in your file.', 'a little hurt'),
  f87File: f('Put it next to August.', 'dry'),
  e87Ours: e('That\'s our own flak! Why is that our own flak?!', 'a pilot, lost'),
  a87Win: a('Four hundred guns, and not one of them\'s looking at you anymore. Nice breathing, Ember One.', 'warm, dry'),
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
Object.assign(LINES_EIGHT, {
  a90Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a90Brief2: a('Look around, and come home.'),
  a90Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== the page at the end of the act, the last there is (SKIES; LAND has the signature and the good night)
Object.assign(LINES_EIGHT, {
  v90End1: v('Nine years. I went by my old house this morning. Somebody\'s painted the door.', 'quiet, happy'),
  b90End2: b('You left tire marks in my field, fella! I\'m keeping \'em!', 'loud, fond'),
  a90End3: a('No more fronts, Ember One. Nothing on the board at all. Go outside.', 'warm, quiet'),
});
export const CLOSING_EIGHT = ['v90End1', 'b90End2', 'a90End3'];
