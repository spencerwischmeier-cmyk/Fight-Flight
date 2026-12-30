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
  a81Brief1: { who: 'awacs', text: 'This is it, Ember One. Their country. The address is at the far end of it.', how: 'calm, dry' },
  v81Brief2: { who: 'evensong', text: 'Three belts of flak around the capital. We called them the Fences. I sent people around.', how: 'tired, dry' },
  a81Brief3: { who: 'awacs', text: 'You\'re not going around. You\'re going in by the front door.', how: 'dry' },
  a81Address: { who: 'awacs', text: 'That\'s the address. The one with the sun on it.', how: 'quiet, impressed' },
  w81Wow: { who: 'wing', text: 'It\'s pretty. Nobody told me it\'d be pretty.', how: 'soft, surprised' },
  v81Geese: { who: 'evensong', text: 'Geese. Give them room. They were here first.', how: 'fond' },
  a81Open: { who: 'awacs', text: 'Flak! That\'s the First Fence waking up. Turn south, and don\'t fly level!', how: 'sharp' },
  v81Law: { who: 'evensong', text: 'They shoot at the height you had three seconds ago. So don\'t be there anymore.', how: 'calm, quick' },
  w81Flight: { who: 'wing', text: 'Up, down, up. My flight instructor would cry.', how: 'strained, joking' },
  v81Low: { who: 'evensong', text: 'Or get down on the treetops. Their barrels don\'t go that low.', how: 'calm' },
  a81Snow: { who: 'awacs', text: 'I\'m losing your display. They\'re jamming us. You\'ll have to use your eyes.', how: 'breaking up' },
  w81Arrow: { who: 'wing', text: 'Uh. There\'s an arrow down there. Somebody mowed that.', how: 'baffled' },
  a81Mowed: { who: 'awacs', text: 'Somebody mowed that? Okay. Do what the lawn says.', how: 'deadpan' },
  x81Night: { who: 'wing3', text: 'That\'s four hundred meters long. That took somebody all night.', how: 'quiet, moved' },
  v81Ride: { who: 'evensong', text: 'There\'s a road through the woods. Stay in it, and stay low.', how: 'calm' },
  w81Sheets: { who: 'wing', text: 'Bed sheets! Who does laundry in a war?', how: 'laughing' },
  a81Finder: { who: 'awacs', text: 'See the towers with the turning beam? Those are the Fence\'s eyes. Put them out.', how: 'crisp' },
  v81Eyes: { who: 'evensong', text: 'Two eyes to a stretch. Without them, forty guns are just furniture.', how: 'dry' },
  a81Blind: { who: 'awacs', text: 'That stretch is blind. Keep going, right down the line.', how: 'pleased' },
  e81Corn: { who: 'enemy', text: 'Fence One, we\'ve got nothing! Where is he? Is he in the corn?', how: 'rattled' },
  x81Jets: { who: 'wing3', text: 'Fighters from the east. I don\'t think they like your route.', how: 'serious' },
  a81Last: { who: 'awacs', text: 'One more stretch, and the whole First Fence is guessing.', how: 'calm' },
  v81Quiet: { who: 'evensong', text: 'Listen. I\'ve never heard it quiet here.', how: 'very soft' },
  a81In: { who: 'awacs', text: 'First Fence is down, end to end. So who\'s been doing the gardening?', how: 'dry' },
  b81Crops: { who: 'barley', text: 'Hey! You the fella about the crops?', how: 'loud, cheerful' },
  b81Mat: { who: 'barley', text: 'We put the mat out for you! That\'s every sheet in the village!', how: 'loud, proud' },
  b81Barley: { who: 'barley', text: 'Name\'s Barley. I\'ve got a tractor, a radio, and no patience. Wipe your feet!', how: 'loud, warm' },
  a81Win: { who: 'awacs', text: 'You\'re in, Ember One. There\'s a field for you at Halfpenny. Go land.', how: 'warm, dry' },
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
  v82Quiet: v('Hear that? That\'s nine years of overtime, stopping.', 'very quiet, moved'),
  b82Radio: b('Somebody turned a radio on. Well, would you listen to that.', 'soft for once'),
  c82Out: c('I\'ll need a reason for the stoppage. There\'s a box for it.'),
  a82Win: a('Shift\'s over, Ember One. Clock out and come home.'),
});

// ======================================================================== 83: Junk Mail (LAND)
Object.assign(LINES_EIGHT, {
  a83Brief1: { who: 'awacs', text: 'No bombs today, Ember One. You\'re delivering the mail.', how: 'dry' },
  v83Brief2: { who: 'evensong', text: 'It\'s one page. I wrote it. Where the money went, and who signed for it.', how: 'quiet, firm' },
  a83Brief3: { who: 'awacs', text: 'Four towns and an air base. The wind does half the flying, so watch the ring.', how: 'calm' },
  b83Hello: { who: 'barley', text: 'That\'s Little Debt! My sister lives there! Don\'t hit the pond!', how: 'loud, cheerful' },
  a83Ring: { who: 'awacs', text: 'See the ring on the ground? That\'s where your paper lands. Put it on the town.', how: 'calm' },
  w83Upwind: { who: 'wing', text: 'So I let go way over here, and it lands way over there. Got it.', how: 'working it out' },
  v83First: { who: 'evensong', text: 'There it goes. Nine years of news, all at once.', how: 'soft' },
  b83Read: { who: 'barley', text: 'They\'re running out! They\'ve got their arms up! Martha\'s reading it out loud!', how: 'overjoyed, loud' },
  b83Pond: { who: 'barley', text: 'That\'s the pond! Well, now the ducks know everything!', how: 'loud, laughing' },
  a83Again: { who: 'awacs', text: 'Missed. You\'ve got spare cans. Go around and try it again.', how: 'patient' },
  b83Upper: { who: 'barley', text: 'Upper Debt\'s next! Bigger roofs, smaller brains! I\'ve got cousins there!', how: 'loud' },
  v83Bells: { who: 'evensong', text: 'They\'re ringing the church bell. I haven\'t heard that one in nine years.', how: 'moved, quiet' },
  x83Jets: { who: 'wing3', text: 'Two fighters, coming down on you. They\'ll go for the cans.', how: 'serious' },
  w83Cans: { who: 'wing', text: 'They\'re shooting at paper. It must be really good paper.', how: 'amused' },
  a83Clear: { who: 'awacs', text: 'Sky\'s clear. Back to the mail.', how: 'calm' },
  a83Gust: { who: 'awacs', text: 'Wind\'s turning. All of it. Now everything lands on the other side.', how: 'alert' },
  b83Hat: { who: 'barley', text: 'There goes my hat! Wind\'s gone right around!', how: 'loud, startled' },
  b83Lower: { who: 'barley', text: 'Lower Debt! They still owe me a wheelbarrow!', how: 'loud' },
  b83Tuppence: { who: 'barley', text: 'That\'s Tuppence! Three hundred houses and one good bakery! On the square, please!', how: 'loud, happy' },
  v83Quiet: { who: 'evensong', text: 'It\'s gone quiet down there. They\'re all reading.', how: 'very soft' },
  a83Parade: { who: 'awacs', text: 'Last can. Parade Field. Let\'s see if their mechanics can read.', how: 'dry' },
  w83Nuts: { who: 'wing', text: 'We\'re throwing mail at an air base. With flak. Okay.', how: 'resigned' },
  a83Flak: { who: 'awacs', text: 'Third Fence is awake. Go up and down, or stay under the barrels.', how: 'sharp' },
  e83Pay: { who: 'enemy', text: 'Chief? It says here where our pay went. All of it.', how: 'slow, stunned' },
  a83Start: { who: 'awacs', text: 'They\'re scrambling. Six jets on the line, and four of them won\'t start.', how: 'amused, dry' },
  v83Mechanics: { who: 'evensong', text: 'Mechanics read faster than anybody.', how: 'dry, pleased' },
  b83Bye: { who: 'barley', text: 'Best mail we\'ve had in years! Same time tomorrow?', how: 'loud, happy' },
  a83Win: { who: 'awacs', text: 'Four towns and an air base. Nicely delivered, Ember One.', how: 'warm' },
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
