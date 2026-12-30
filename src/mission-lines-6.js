// The radio of the sixth act, over Smokeholm: key, who says it, the exact words, and how. Packs 61 to 70, one a mission, in their order (mission 51 is pack 61, mission 60 is pack 70: the number in the key is the pack its
// recordings are fetched in). The letter in front says who speaks:
//   a Sundial; v Evensong, who reads the Charter's radio for us; w Ember Two; x Ember Three; d Drover; i Whistler; e one of theirs;
//   t Tremor, 26, watches the mountain from a hut on its shoulder, all alone with her drum and her thermos: talks fast, thrilled by what ought to scare her; f the Forgemaster, the Charter's master builder, sixty, big, warm,
//   jolly, loves the thing he's built like a daughter; c Clinker, three aces in soot black who finish each other's sentences, and laugh.
// src/mission-act6.js puts them among the game's other lines. Write a line as it should be spoken: 4 to 18 words, short, dry, casual (contractions, American), nothing but the words. Everybody writes in his own block below,
// and nowhere else. A key is letter + pack + a word: t62Hello.
const a = (text, how = 'calm, dry') => ({ who: 'awacs', text, how }), v = (text, how = 'tired, kind, dry') => ({ who: 'evensong', text, how }), w = (text, how = 'easy, a little breathless') => ({ who: 'wing', text, how }), x = (text, how = 'serious, careful') => ({ who: 'wing3', text, how }),
  d = (text, how = 'broad, unhurried, kind') => ({ who: 'drover', text, how }), i = (text, how = 'hoarse, wry, cheerful') => ({ who: 'whistler', text, how }), e = (text, how = 'a gunner, frightened') => ({ who: 'enemy', text, how }),
  t = (text, how = 'young, fast, thrilled') => ({ who: 'tremor', text, how }), f = (text, how = 'big, warm, jolly') => ({ who: 'forgemaster', text, how }), c = (text, how = 'amused, in the smoke') => ({ who: 'clinker', text, how });
export const LINES_SIX = {};

// ======================================================================== 61: Black Sand (STRAND)
Object.assign(LINES_SIX, {
  a61Brief1: a('This is Smokeholm. Everything the Charter\'s factories made got shipped out here, to a volcano.'),
  v61Brief2: v('There\'s a battery every mile along that beach. They lock on to anything over the water.'),
  a61Brief3: a('Our boats land on the black sand. Take out the batteries, then keep the boats dry.'),
  a61Go: a('Morning, Ember One. That\'s Smokeholm. Yeah, it\'s on fire. It\'s always on fire.', 'quiet, dry, impressed'),
  w61What: w('Hold on. What is that? In the smoke, behind the ridge.', 'slowing down, uneasy'),
  a61Chart: a('That\'s not on the chart.', 'a pause, very flat'),
  v61She: v('On their radio they call it "she." Nobody says what she is.', 'quiet, worried'),
  a61Lock: a('Batteries on the beach, and they\'ve got you. Get down low, over the lava.', 'quick, firm'),
  a61Low: a('Lower, Ember One. Right down over the red stuff. I know how that sounds.', 'dry, urging'),
  w61Blind: w('It just lost you! It went right for the lava!', 'astonished, laughing'),
  a61Why: a('They aim at heat. Low over the lava, you\'re just a little more heat.'),
  a61Cook: a('Off the lava, Ember One! Your wings are cooking. Go cool down somewhere.', 'sharp'),
  v61Back: v('Their concrete faces the sea. Nobody figured on company from the lava side.', 'dry, amused'),
  e61Where: e('Where\'d he go? He was right there! All I\'ve got is lava!', 'a gunner, shouting, confused'),
  w61Two: w('Two down, two to go. I can\'t believe that works.', 'grinning'),
  v61Up: v('Two fighters are up from the Works. They won\'t find you in there either.'),
  a61Boats: a('Quiet enough. The boats are going in, Ember One. Keep them dry.', 'calm, a little proud'),
  w61Six: w('Six boats. That\'s a hundred and eighty people sitting in soup cans.', 'low, serious'),
  v61Hide: v('Careful. Those two learned it from you. They\'re hiding over the lava.', 'quick, dry'),
  w61Gun: w('You can\'t lock him in there. Use the gun, or wait till he comes out.', 'quick, helpful'),
  a61Ends: a('The last two batteries just woke up, one at each end. They\'re shooting at the boats.', 'quick'),
  a61Hit: a('A boat\'s hit. They\'re still coming.', 'tense'),
  w61Lost: w('We lost one. Get the rest of them in.', 'quiet, hard'),
  a61Ashore: a('First boat\'s on the sand. They\'re out, and they\'re running.', 'relieved'),
  f61Hello: f('Visitors! Come in, come in! Mind the lava, would you? It\'s brand new.', 'big, warm, delighted, over a loudspeaker'),
  a61Win: a('Everybody\'s ashore. And that thing behind the ridge? It just moved.', 'relieved, then very flat'),
});

// ======================================================================== 62: House Call (STRAND)
Object.assign(LINES_SIX, {
  t62Brief1: t('Hi! I\'m Tremor. I watch the mountain. I\'ve got five thermometers and nobody to drop them.', 'fast, thrilled to have company'),
  a62Brief2: a('Five holes in the ground, Ember One. Fly in, let go, fly out. That\'s really all it is.', 'dry, as if he doesn\'t believe it either'),
  t62Brief3: t('The last one\'s Old Smoke. She hasn\'t coughed since Tuesday. She\'ll be fine. Probably.', 'cheerful, fast'),
  t62Go: t('Okay, okay, okay. Start with the Thumb. It\'s big, it\'s dead, you can\'t miss it.', 'bubbling'),
  t62Thumb: t('It\'s in! Eighty degrees. That\'s just a nice day at the beach.', 'delighted'),
  t62Slot: t('Now the Seam. It\'s a crack. Fly along it, and get down below the edge.', 'fast, pointing'),
  t62Slot2: t('Six hundred and forty! In a crack! That\'s so cool. It\'s not good, but it\'s so cool.', 'thrilled'),
  t62Kettle: t('That\'s the Kettle. Go low over the top when the steam stops. Not when it doesn\'t.', 'fast, wagging a finger'),
  t62Wait: t('Not now, not now! Let it blow off first!', 'squealing'),
  t62Spit: t('It spit it right back out! Rude. I\'ve got more. Try again.', 'indignant, laughing'),
  t62In3: t('It\'s in! Right in the spout! Who does that?', 'laughing out loud'),
  w62Watch: w('I\'m just gonna watch this one from up here.', 'easy, very sure'),
  t62Arch: t('Next one\'s under the arch, by the beach. Go straight through. It\'s wider than it looks.', 'encouraging, fast'),
  t62In4: t('Right down the drain! I love you. I mean, good job.', 'blurting it out, then professional'),
  v62Smoke: v('Three of theirs just came up out of the smoke. They live in there. Nobody lives in there.', 'quick, worried'),
  c62Who: c('Well, look who\'s in our smoke. Lost something down a hole, buddy?', 'amused, lazy, a grin'),
  c62Bye: c('Oh, he\'s good. He\'s good! Leave him. We\'ll see you in the dark.', 'laughing, breaking off'),
  t62Old: t('Okay, now her. Down over the rim, drop it in, and get out quick. Really quick.', 'suddenly careful'),
  t62In5: t('It\'s in! Wait. My needle\'s going nuts. Get out. Get out of there!', 'delighted, then alarmed'),
  t62Cough: t('She coughed! She coughed at you! Oh, that\'s bad. That\'s so cool, but it\'s bad.', 'shouting, thrilled'),
  t62Pull: t('You know what\'s weird? All five go up and down together. Every nine seconds. Mountains don\'t do that.', 'slowing down, puzzled'),
  v62Pumps: v('No. Mountains don\'t. Pumps do.', 'very quiet'),
  a62Win: a('Somebody\'s hooked up to that mountain, Ember One. Come on home.', 'grim, quiet'),
});

// ======================================================================== 63: The Red Burn (LAND)
Object.assign(LINES_SIX, {
  a63Brief1: a('Three foundries, right beside a river of lava. They cast that thing\'s ribs in there.'),
  t63Brief2: t('It\'s only held back by gates! You open a gate, and lava does what lava does.', 'fast, delighted, a little shocked at herself'),
  a63Brief3: a('One warning. On the west bank there\'s huts. Six hundred people. The lava doesn\'t go there.', 'serious, slow'),
  a63Go: a('Dark night, Ember One. Just follow the lava up. You really can\'t miss it.', 'quiet, dry'),
  t63Low: t('It\'s so pretty from up here! Sorry. It\'s two thousand degrees. Stay up a little.', 'fast, awed'),
  w63Light: w('You could read a newspaper by this.', 'quiet, impressed'),
  a63Three: a('First fork on your right. See the big steel gate? Put something through it.', 'calm, pointing'),
  t63Goes: t('There it goes! Give it twenty seconds. Lava\'s never in a hurry. It\'s just never late.', 'thrilled'),
  e63Run: e('It\'s coming down the channel! Out! Everybody out!', 'a foreman, shouting, running'),
  f63Three: f('Oh, not Number Three! Forty years I\'ve been building things, and nobody\'s ever flooded one.', 'big, wounded, almost amused'),
  a63Two: a('Second fork. You want the gate on the right. The bank on the left goes to the huts.', 'firm, exact'),
  v63Lift: v('They\'re sending lifters with a block, to shut it again. Don\'t let them stop over it.', 'quick'),
  a63Hover: a('He\'s right over the gate. Get him off there!', 'sharp'),
  w63Shut: w('They dropped it. It\'s shut. Hit it again, One.', 'annoyed, quick'),
  a63Wrong: a('Wrong side, Ember One! That way\'s the huts!', 'loud, alarmed'),
  t63Rock2: t('There\'s a big loose rock over that channel. Knock it in! It\'ll plug it!', 'very fast, thinking out loud'),
  v63Blew: v('They blew the west bank themselves. It\'s running for the Rows. They know who lives there.', 'shocked, quiet, angry'),
  t63Rock: t('Okay, okay. The big rock, hanging over the channel. Drop it in! Now would be great!', 'very fast, scared for once'),
  a63Other: a('There goes the other one, at the second fork! Same trick, One. Find the rock.', 'quick, tense'),
  a63Hurry: a('It\'s almost at the huts, Ember One. The rock. Now.', 'hard, urgent'),
  t63Shut: t('It stopped! It stopped! Oh, look at them wave. I\'m not crying, it\'s ash.', 'laughing, close to tears'),
  a63Last: a('That leaves one gate, and a whole lot of lava behind it. Two winches hold it shut.', 'calm, grim satisfaction'),
  f63Hey: f('Now listen, my friend. That\'s my best foundry. Couldn\'t we talk about this?', 'big, warm, pleading'),
  w63One: w('One winch gone. It\'s hanging crooked.', 'grinning'),
  t63All: t('That\'s the whole river! It\'s got nowhere else to go!', 'shouting, thrilled'),
  f63Mold: f('The molds. All my beautiful molds. Well. She\'s already finished, you know.', 'sad, then quietly proud'),
  a63Win: a('Three for three, and nobody\'s hut got warm. Did he just say she\'s finished?', 'pleased, then worried'),
});

// ======================================================================== 64: Follow My Lights (WORKS)
Object.assign(LINES_SIX, {
  a64Brief1: a('It\'s noon over Greyling, and it\'s pitch dark. The whole sky\'s full of ash.', 'low, calm'),
  d64Brief2: d('Nine hundred folks, three flying boats, and I can\'t see my own nose. I could use a lamp, son.', 'broad, kind, a little worried'),
  a64Brief3: a('You\'re the lamp, Ember One. Fly ahead of them, nice and slow. They\'ll follow you anywhere.', 'dry, warm'),
  a64Go: a('Greyling\'s right below you. Get out in front of the boats with your lights on.', 'quiet'),
  d64Up: d('Drover One, rolling. Two and Three are right behind me. I sure hope you\'re out there.', 'unhurried, tense underneath'),
  a64Front: a('In front of them, Ember One. They can only see what\'s ahead.', 'patient'),
  d64See: d('There you are! Two white, one red. We\'re right behind you, wherever you\'re going.', 'relieved, warm'),
  d64Kid: d('There\'s a little girl up here with me. She says you blink too much.', 'amused, warm'),
  a64Lantern: a('Greyling\'s fishermen went out ahead. There\'s a lantern in every gap. Just go from one to the next.', 'quietly impressed'),
  d64Slow: d('Easy, easy! This old tub\'s got two speeds, and you\'re not one of them.', 'calling after him'),
  d64Lost: d('We lost you. I\'m holding this heading, but I don\'t love it.', 'tense, polite'),
  d64Hold: d('Go get them! I can hold it straight for ten seconds or so.', 'quick, brave'),
  d64Blind: d('Where are you? I\'ve got nothing but ash up here!', 'frightened, holding it together'),
  d64Again: d('Got you again. Don\'t do that.', 'breathing out'),
  d64There: d('There he is! Okay. Okay. We\'re back on you.', 'relieved'),
  d64Ash: d('We\'re in the thick of it! The engines are choking!', 'shouting, coughing'),
  d64Wide: d('Drover Three\'s swinging wide. Not so sharp in the turns, please.', 'worried'),
  a64High: a('Too high. There\'s nothing but ash up there. Come back down.', 'sharp'),
  a64Bolt: a('See the air crackling up ahead? That\'s where it\'s going to hit. Go around it.', 'quick, clear'),
  v64Lights: v('Two of theirs are up. They can\'t see either. They\'re looking for your lights.', 'low, worried'),
  w64Clear: w('That\'s all of them. Go get your ducklings.', 'grinning'),
  d64Third: d('Drover Three just went dark! Lightning. She\'s lost everything, and she\'s drifting off into the ash!', 'alarmed'),
  a64Flare: a('She\'s shooting flares. Go where the last one was. We\'ll circle here.', 'firm, calm'),
  d64Found: d('She sees you! She says she\'ll never complain about blinking again.', 'laughing with relief'),
  d64Three: d('One, two, three. That\'s everybody. Can we please get out of here?', 'counting, tired'),
  d64Down: d('We\'ve got a boat down on the water. The fishermen are pulling them out. Keep going.', 'shaken, steady'),
  t64Quiet: t('It\'s Tremor! She\'s gone quiet. I don\'t like it when she\'s quiet. Go faster. But slowly.', 'fast, whispering'),
  d64Sun: d('Would you look at that. I\'d forgotten what color it was.', 'very quiet, moved'),
  a64Morrow: a('The Morrow\'s right ahead. She\'s got soup on for nine hundred.', 'warm, dry'),
  d64Win: d('Nine hundred and four, Ember One. One of them wants to know if you do birthdays.', 'broad, happy'),
});

// ======================================================================== 65: Born at Noon (WORKS)
Object.assign(LINES_SIX, {
  a65Brief1: a('The last piece of that gun is on its way. A steel ring, three hundred feet across.', 'calm, dry'),
  v65Brief2: v('It\'s on the biggest ship they\'ve got. Four escorts, and more flak than I\'ve ever counted.', 'tired, worried'),
  t65Brief3: t('Also, the sea\'s been weird out there since breakfast. Just so you know.', 'fast, chipper'),
  a65Go: a('There she is. Four escorts, and that thing on her deck is the ring. Break them up first.', 'calm, quick'),
  w65Flak: w('That\'s not flak. That\'s weather.', 'breathless, dry'),
  f65Hello: f('Easy with my ring, friend! Eleven months in the casting. Eleven months!', 'big, warm, a little hurt'),
  a65Ships: a('Keep turning. They shoot at where you\'re going, so go somewhere else.', 'patient, dry'),
  t65White: t('Whoa! See where the water\'s white? Don\'t be there!', 'fast, thrilled'),
  w65Mine: w('What was that? Is that ours? Is that theirs?', 'shaken'),
  t65Out: t('White water, white water! Get out of there!', 'squealing'),
  w65Sea: w('The sea just ate an escort. That one wasn\'t us.', 'stunned'),
  v65Run: v('The escorts are leaving. The captain\'s asking them to stay. They\'re not answering.', 'quiet, sorry for them'),
  t65Boil: t('It\'s boiling. The actual sea is actually boiling. Oh, this is the best day of my life.', 'breathless, overjoyed'),
  t65Soon: t('My drum\'s going nuts. Something\'s coming up. Something big. Right under her!', 'fast, voice climbing'),
  t65Up: t('It\'s an island! She\'s having an island!', 'screaming with joy'),
  w65Ship: w('There\'s a ship on top of a mountain. And it\'s still shooting at me.', 'flat, disbelieving'),
  a65Chains: a('The ring\'s hanging on four chains. Cut them, and let the hill do the rest.', 'quick, clear'),
  v65Jets: v('Fighters are coming over from the quay. They keep asking each other if they see it too.', 'dry, tired'),
  f65No: f('No, no, no. Not the ring. Please. Anything but the ring!', 'pleading, no longer jolly'),
  w65Rolls: w('It\'s rolling! It\'s rolling! Everybody get out of the way!', 'yelling, delighted'),
  f65Ring: f('Eleven months...', 'very small'),
  w65Hoop: w('Did you just fly through it?', 'a pause, astonished'),
  a65Win: a('No ring, no gun. And we\'re going to need a new chart.', 'dry, satisfied'),
});

// ======================================================================== 66: On the Hour (SMOKE)
Object.assign(LINES_SIX, {
  a66Brief1: a('Heavy bombers in armor are on their way to our boats on the beach. Missiles just bounce off.'),
  t66Brief2: t('Old Smoke\'s going off like a clock now, down to the second. I\'ve never seen that. It\'s awful. I love it.'),
  a66Brief3: a('So you\'re the bait. Bring them over the mountain on time, and don\'t be there yourself.'),
  a66Go: a('Bombers from the north, headed for the beach. Get in front of them and let them see you.'),
  a66Nose: a('Missiles won\'t do it, Ember One. Fly right across their noses.', 'calm, urging'),
  t66Bait: t('He\'s on you! Okay, bring him to me. I mean, to the mountain. Not to me.', 'fast, thrilled'),
  t66Thirty: t('Thirty seconds!', 'fast, clear'),
  t66Ten: t('Ten seconds! Get out of there!', 'fast, louder'),
  t66Now: t('Three, two, one!', 'counting, thrilled'),
  t66Got: t('Oh, that\'s bad. That\'s so cool, but it\'s bad.', 'awed, laughing'),
  t66More: t('Three in one go! I spilled my whole thermos!', 'laughing, breathless'),
  t66Missed: t('Nobody home that time. It\'s fine, she\'ll go again in a minute.', 'quick, cheerful'),
  w66Scratch: w('Did you see that? Your missile just bounced right off him.', 'surprised'),
  w66All: w('They\'re all chasing you now. Hope you know where you\'re going.', 'dry, a little worried'),
  v66Three: v('Three more, from both sides. They\'ve been told it was bad luck.'),
  w66Fighters: w('They brought fighters this time. Watch your back.', 'quick'),
  v66Four: v('Four now, in one line. Somebody over there is getting angry.'),
  t66Early: t('Wait, no, no, scratch that, she\'s early! Go, go, go!', 'alarmed, very fast'),
  a66Boats: a('They\'re hitting the boats. We can\'t take much of that.', 'tight'),
  w66Look: w('All that armor, and a mountain sat on them.', 'awed, dry'),
  a66Win: a('Sky\'s clear and the boats are fine. Tell Tremor she\'s hired.', 'dry, pleased'),
});

// ======================================================================== 67: The Curtain (LAND)
Object.assign(LINES_SIX, {
  a67Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a67Brief2: a('Look around, and come home.'),
  a67Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 68: Dry Lightning (SMOKE)
Object.assign(LINES_SIX, {
  a68Brief1: a('Clinker\'s in the ash cloud, right where our boats have to go through. No moon, no radar.'),
  t68Brief2: t('But there\'s lightning in there, tons of it. When it flashes you see everything. For like half a second.'),
  v68Brief3: v('They live in that smoke. They\'ll laugh at you. Let them, it tells me where they are.'),
  a68Go: a('You\'re in it. Keep flying, wait for a flash, and remember where they were.'),
  c68Hello: c('Look who came in. He can\'t see a thing. Not a thing.', 'three voices in one, amused'),
  t68Fire: t('Shoot a missile at nothing! The trail pulls the lightning down. I read that in a book!', 'fast, thrilled'),
  a68Seen: a('There he is. Lock him before he\'s gone again.', 'quick, quiet'),
  c68Close: c('Behind you. No, behind you. No, really.', 'whispering, laughing'),
  c68First: c('Hey. Where\'d Three go? Three? That\'s not funny.', 'laugh dying away'),
  t68High: t('Lightning always goes for whoever\'s highest. So, you know, don\'t be highest!', 'fast, urgent'),
  t68Static: t('Your needle\'s jumping! Get down, get down!', 'alarmed'),
  w68Struck: w('That was you! You okay in there?', 'alarmed'),
  t68Him: t('It hit him! It hit him and not you! Science!', 'overjoyed'),
  c68Burn: c('I\'m lit up. He can see me. Everybody can see me.', 'suddenly serious'),
  c68Last: c('Fine. Just me, then. Let\'s see you do this over the fire.', 'quiet, no laugh left'),
  v68Lava: v('He\'s gone low over the lava. Look for something black against it.'),
  c68Enough: c('Okay. Okay! That\'s enough. I\'m out of jokes.', 'tired, almost friendly'),
  a68Win: a('That was the last of them. Come on out of there, there\'s a whole sky out here.', 'relieved'),
});

// ======================================================================== 69: Falling Weather (FORGE)
Object.assign(LINES_SIX, {
  a69Brief1: a('They tried the big gun out this morning, Ember One. On us.', 'very dry'),
  v69Brief2: v('Every shot\'s a rock the size of a house, still melted. They\'re aiming at the Morrow.', 'quiet, reading it off'),
  a69Brief3: a('Break them up out there. Then get the piece that\'s still coming. Let the rest fall.', 'plain, brisk'),
  a69Go: a('First one\'s in the air. Big, slow, and on fire. Go meet it halfway.', 'dry, quick'),
  w69Look: w('That\'s a rock. Somebody threw a rock at us.', 'astonished, almost offended'),
  a69Piece: a('It broke! One piece is still coming. The marked one. Forget the others.', 'quick'),
  w69Splash: w('Did you see that splash? It was taller than the ship!', 'half laughing, shaken'),
  v69Notes: v('They\'re writing it all down. "A little to the left," he said. He sounds happy.', 'dry, uneasy'),
  a69Rim: a('It takes them a minute to load. Go look over that rim, Ember One. Quick.', 'low, urging'),
  w69Breathe: w('That\'s not a gun. Guns don\'t breathe.', 'whispering, scared'),
  f69Hello: f('There you are! Come closer! Isn\'t she something? Wave to the man, sweetheart!', 'overjoyed, over a loudspeaker'),
  v69Draw: v('Get away from there. It\'s breathing in.', 'quick, alarmed'),
  a69Chase: a('That one went right over your head! Go get it, Ember One. Run it down!', 'shouting'),
  a69Guns: a('We\'re turning, and our guns are warm. We\'ll help you with the close ones.', 'steady'),
  a69Hit: a('We\'re hit. Still floating. Let\'s not make it a habit.', 'gritted teeth, dry'),
  a69Hit2: a('Hit again! She can\'t take many more of those.', 'tense'),
  f69Big: f('This next one\'s my favorite. Took us all night to pour!', 'proud, jolly'),
  w69Hill: w('That\'s not a rock. That\'s a hill.', 'very flat, awed'),
  a69Cracks: a('It\'s got cracks in it. See them glow? Hit those, all the way around.', 'quick, thinking aloud'),
  a69Half: a('It\'s coming apart! Keep hitting it!', 'shouting'),
  a69Win: a('It\'s raining gravel on my flight deck, and I\'ve never been happier.', 'relieved, dry'),
  f69End: f('She was only clearing her throat, friends. Tomorrow we do it for real.', 'warm, cheerful, chilling'),
});

// ======================================================================== 70: The Bellows (FORGE). (What the boss says himself, and what is said about it in the fight: keys bw..., BELLOWS_LINES in src/bellows.js)
Object.assign(LINES_SIX, {
  a70Brief1: a('It\'s finished, Ember One. One shot, two hundred and fifty miles, so that a city signs a contract.', 'flat, angry underneath'),
  v70Brief2: v('The city\'s called Halcyon. Four million people. Nobody there knows this thing exists.', 'quiet'),
  t70Brief3: t('It breathes! I\'ve got it on my drum. In, hold, out. In, hold, out. All night long.', 'fast, thrilled and frightened'),
  a70Go: a('In through the gap in the south wall, nice and slow. Let\'s see what we\'ve got.', 'low, calm'),
  t70Birds: t('Um. The birds left. All of them. Like an hour ago.', 'small, for once not thrilled'),
  v70Aim: v('They\'re reading out where it\'s aimed. Two hundred and fifty miles, zero four four. That\'s Halcyon.', 'reading, then very quiet'),
  t70Lean: t('The smoke\'s leaning. The whole crater. It\'s all leaning in.', 'whispering, fast'),
  w70Chimney: w('That chimney in the middle. Did it just move?', 'slowly, not wanting to know'),
  t70Now: t('In! It\'s breathing in! Now, now, now!', 'squealing'),
  i70With: i('Whistler and Ember Two, coming over the rim. What in the... okay. Okay. We\'re with you.', 'breezy, then not at all'),
  v70City: v('They\'re skipping the countdown. They want it loaded for Halcyon right now.', 'quick, tense'),
  f70Where: f('Where does it point? I... nobody ever asked me that. I just build things.', 'thrown, for the first time unsure'),
  v70Map: v('He means it. He\'s never once looked at the map.', 'sad, tired'),
  t70Snow: t('It\'s snowing. I know it\'s ash. It\'s just so quiet. I never heard it quiet before.', 'soft, amazed'),
  v70Over: v('Halcyon\'s still there. But something\'s hanging over it, Ember One. It\'s been there for days.', 'very quiet, worried'),
  a70Win: a('You put out a volcano, Ember One. Come on home. We\'ll worry about the rest tomorrow.', 'tired, proud, dry'),
});

// ======================================================================== shared by the ten (STRAND): the heat, and what they may all say
Object.assign(LINES_SIX, {
});

// ======================================================================== the page at the end of the act (STRAND)
Object.assign(LINES_SIX, {
  t70End1: t('It\'s snowing ash up here. Really quiet. My needle isn\'t moving at all. I kind of miss it.', 'for once quiet, a little lost'),
  v70End2: v('I read the last page of their orders, Ember One. The gun was only the loud half.', 'tired, uneasy'),
  a70End3: a('There\'s something hanging over Halcyon. It\'s been there a week. Nobody down there looked up.', 'very quiet'),
});
export const CLOSING_SIX = ['t70End1', 'v70End2', 'a70End3'];
void [a, v, w, x, d, i, e, t, f, c];
