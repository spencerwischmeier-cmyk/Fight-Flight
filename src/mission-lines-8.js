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
  a82Brief1: a('That\'s Overtime. Everything they\'ve ever shot at you was built in there.'),
  b82Brief2: b('My sister\'s girl works there. Thirty hours straight! Doors are locked. Locked!'),
  v82Brief3: v('The Line runs by itself. Somebody has to fly in and stop its clock.'),
  b82Go: b('Four gates, son. Big padlock on each. You ever shot a padlock?'),
  w82Smoke: w('Smells like my uncle\'s garage down here.'),
  a82First: a('New fighter just rolled off the Line. Still got plastic on the seat.'),
  c82Hello: c('Hi, Ember One. Quick note: you\'re blocking a loading zone.'),
  c82Lunch: c('Those gates are locked for safety. The form\'s very clear about that.'),
  b82Gate1: b('That\'s one open! Look at \'em run! Straight for the pub!'),
  w82Gate2: w('Two open. I\'ve never seen people leave work that fast.'),
  b82Gate3: b('Three! Tell \'em the first round\'s on Barley!'),
  v82Gate4: v('That\'s everyone. Nobody\'s left in there now. Just the machines.', 'relieved'),
  w82Another: w('Another one. They don\'t even wait for the paint to dry.'),
  v82Runs: v('Listen. It\'s still running. It only stops for the master clock.'),
  a82Frame: a('The green frame\'s your way through. Under the hammer, or over it.'),
  w82Crazy: w('You\'re really going in there. Okay. I\'ll watch the outside.'),
  b82In: b('He\'s inside! He flew into the building! I gotta sit down.', 'astonished, loud'),
  w82Got1: w('Clock\'s down! Keep going, get out the other end!', 'excited'),
  w82Ouch: w('That was a hammer! Slow down, use your brakes!', 'alarmed'),
  a82Again: a('It\'s still ticking. Come around and go through again.'),
  v82Spare: v('It hasn\'t stopped. There\'s a spare clock, back at the other end.'),
  c82Spare: c('We always keep a spare. That\'s just good planning.'),
  a82Dark: a('They\'ve lost the lights. Go by the green frame, and the beat.'),
  w82Got2: w('That\'s the last one. It\'s stopping. Everything\'s stopping.', 'relieved, amazed'),
  v82Quiet: v('Hear that? Nine years, and I\'ve never heard it quiet here.', 'very quiet, moved'),
  b82Radio: b('Somebody turned a radio on. Well, would you listen to that.', 'soft for once'),
  c82Out: c('I\'ll need a reason for the stoppage. There\'s a box for it.'),
  a82Win: a('Shift\'s over, Ember One. Clock out and come home.'),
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
  a85Brief1: a('The Payroll\'s leaving tonight. Thirty cars, and everything nine years took.'),
  v85Brief2: v('The great seal\'s in the car behind the engine. No seal, no signature.'),
  b85Brief3: b('Shoot the couplings, son! From the back! We\'ll bring buckets!'),
  a85Go: a('There it goes. Two hundred fifty miles an hour, dead straight.'),
  w85Low: w('Get in behind it, nice and low. It\'ll pull you right along.'),
  w85Glow: w('See the one that\'s glowing? That\'s the coupling. Guns.'),
  b85One: b('There\'s some loose! It\'s raining money, Edna!', 'shouting for joy'),
  w85Two: w('It\'s all over the field. I\'ve never shot money before.'),
  v85Nine: v('That\'s nine years of everybody\'s wages, lying in the grass.', 'quiet, warm'),
  a85Gun: a('Gun car on that one. It turns slowly, so switch sides.'),
  c85Hello: c('Ember One, that\'s company property you\'re dropping.'),
  c85Count: c('I\'m going to need every one of those coins back.'),
  b85Buckets: b('Little Debt\'s out with buckets! Upper Debt brought a wheelbarrow!'),
  a85Bridge: a('Bridge ahead. Hop it.'),
  a85Cut: a('Cutting ahead. There\'s no room beside it, so stay above.'),
  a85Jets: a('Two fighters down the line, coming right at you.'),
  a85Jets2: a('Two more. Don\'t let \'em pull you off the train.'),
  w85Half: w('Half of it\'s gone. Look behind you. That\'s a gold road.', 'amazed'),
  a85Slot: a('The Slot\'s five miles out. After that it\'s inside a hill.'),
  v85Seal: v('Only the seal\'s car left. Last coupling, Ember One.', 'quiet, urgent'),
  a85Hurry: a('Two miles to the Slot. Now would be good.', 'dry, a little tense'),
  a85Front: a('You\'re out in front of it. Brake, and let it come back.'),
  w85SealOff: w('That\'s it! It\'s off! It\'s rolling out!', 'thrilled'),
  b85Catch: b('I got it! I got it! Okay, it\'s got me. It\'s fine.', 'shouting, then sheepish'),
  c85Out: c('That seal\'s an antique. Please be careful with it.'),
  v85Look: v('I used to stamp things with that. It\'s heavier than it looks.'),
  a85Win: a('Train\'s empty. Come on home, and check your pockets.'),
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
