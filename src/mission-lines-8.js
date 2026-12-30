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
  a88Brief1: a('There\'s a fight over that city tomorrow. Four hundred thousand people need to be in their cellars.'),
  v88Brief2: v('The Charter locked the bells nine years ago. But you don\'t need a rope to ring a bell.'),
  a88Brief3: a('Go past each tower close, and faster than sound. The noise does the rest.'),
  v88Home: v('That\'s my city. I haven\'t been home in nine years.', 'quiet, moved'),
  a88How: a('First tower, dead ahead. A hundred yards off the wall, burner all the way in.'),
  v88One: v('That\'s the First. My mother set her clock by that one.', 'warm, surprised'),
  a88Turn: a('Now ease off and turn. They don\'t go in a row. Follow the mark.'),
  w88Windows: w('Look at the windows. They\'re waking up!', 'delighted, low'),
  v88Light: v('Searchlights on the Middle Wall. Stay down by the roofs and they can\'t see you.'),
  a88Lit: a('They\'ve got you in the light. Get down, right over the slates.', 'quick, level'),
  e88Who: e('Who\'s ringing? Who\'s got the keys? Nobody\'s got the keys!', 'a guard, rattled'),
  c88Noise: c('Hi, Ember One. We\'re getting noise complaints. We haven\'t had one in nine years.'),
  v88Three: v('Do you hear it? It isn\'t just bells. It\'s a tune.', 'quiet, happy'),
  w88Tune: w('Do you know the words, Evensong?', 'gentle'),
  v88Words: v('Every one of them. Not today, though.', 'soft, short'),
  v88Street: v('That one\'s at the end of my street. The house with the crooked chimney.', 'quiet'),
  v88Two: v('Two left. The Sixth, over the river, and then Big Margaret.'),
  x88Cellar: x('I can see lamps going down the stairs. Whole streets of them.', 'careful, moved'),
  v88Marg: v('Big Margaret. Eleven tons. She never got up for the first knock.', 'fond'),
  a88Twice: a('She\'s swinging! Turn around and go past her again, before she stops.', 'quick, glad'),
  a88Stop: a('She\'s gone back to sleep. Once more, then turn right around.'),
  a88Slow: a('That was close enough. You were too slow. She\'s only humming.'),
  a88Wide: a('Fast enough, but too far out. Shave it closer.'),
  a88Wrong: a('Wrong one. That\'s a sour note. Look for the mark.', 'dry'),
  w88All: w('Who\'s ringing those? Nobody\'s ringing those!', 'breathless'),
  v88AllAnswer: v('All of them. They\'re doing it by themselves.', 'near tears, smiling'),
  v88Win: v('Look. Empty streets. Good morning, everybody. Now stay down there.', 'warm, tired'),
  a88Late: a('Sun\'s up, and half of them are still in bed. We\'ll do it again.', 'tired'),
});

// ======================================================================== 89: Everybody (SIGNET)
Object.assign(LINES_EIGHT, {
  a89Brief1: a('This is it, Ember One. The whole Charter air force, over that city, this afternoon.'),
  v89Brief2: v('Nobody\'s upstairs down there. You saw to that. So nobody gets hurt today.'),
  a89Brief3: a('It\'s you and two wingmen. I did make a few calls, though.'),
  w89Go: w('There\'s no end to them. It\'s wall to wall up here!'),
  a89Many: a('Don\'t count them. Take whoever\'s in front of you, and keep moving.'),
  c89Hello: c('Hi, Ember One. Everybody\'s in the office today. I mean everybody.'),
  m89Here: m('Tamarisk\'s here. Sorry we\'re late. You wouldn\'t believe the traffic.'),
  a89Past: a('Fly past them! Whoever you fly past sticks with you and does their thing.', 'glad'),
  m89With: m('Right behind you, kid. Whoever gets on your tail is ours.'),
  t89Hub: t('Dispatch here. I\'m running traffic today, hon. Call in one at a time.'),
  d89Here: d('Drover and Stilt, down on the lake. Come by if something\'s falling off.'),
  s89Boats: s('We brought the boats. All of \'em. They wouldn\'t stay home.'),
  q89Wow: q('It\'s Tremor! I can see all of it! On six instruments!'),
  b89Crops: b('That\'s four hundred airplanes over my cabbages, fella!'),
  h89Ship: h('Whistler here! There\'s something in that cloud, and it\'s big. Here it comes!'),
  a89Ship1: a('Gunship. She\'s nothing but missiles. I know somebody who likes missiles.'),
  j89Here: j('Did somebody say missiles? Hi, Ember One! Come get me!'),
  j89With: j('Okay. Now fly at her and let her shoot. Watch this.'),
  j89Once: j('One! Look at them go!', 'delighted'),
  j89Twice: j('Twice. That\'s it. That\'s all I do.', 'smug, giggling'),
  w89Own: w('She just got hit by her own missiles. Every one of them.', 'laughing'),
  a89Ship2: a('Here\'s the second one. Armor from end to end. Nothing we\'ve got goes in.'),
  f89Here: f('Fence Three. I\'ve got four hundred guns and no supper. Show me where she is.'),
  f89How: f('You know the rule. I shoot where you just were. Fly level, right at her height.'),
  f89Fire: f('There she is. Hold that height. Hold it.', 'awake for once'),
  f89Done: f('That\'s one gunship. Put it on my back pay.'),
  a89Ship3: a('Last one, and she\'s all guns. Don\'t go in there by yourself.'),
  r89Here: r('Rime. Clinker\'s with me. We used to fly for her.'),
  k89Here: k('Six engines, and she turns like a cow. Come pick us up.'),
  r89With: r('Her guns are on us now. Go.'),
  a89Done3: a('That\'s all three! Look at that, half of them are going home!', 'amazed'),
  c89Door: c('That\'s disappointing. We\'ll just keep the gate closed, then.'),
  n89Time: n('Box Nine here. Ember One, what time is it?'),
  a89Time: a('Ten past four, Box Nine.', 'dry'),
  n89OnTime: n('Then I\'m on time. Keep them off my track, please. There\'s nobody aboard.'),
  e89Train: e('There\'s a train! There\'s a train coming at the gate!', 'a guard, rattled'),
  v89Open: v('It\'s open. Nine years, and all it took was a train.', 'quiet, amazed'),
  a89Win: a('Look around, Ember One. That\'s everybody. Get some sleep. One more tomorrow.', 'warm'),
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
