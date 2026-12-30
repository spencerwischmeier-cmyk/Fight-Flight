// The radio of the seventh act, over Halcyon: key, who says it, the exact words, and how. Packs 71 to 80, one a mission, in their order (mission 61 is pack 71, mission 70 is pack 80: the number in the key is the pack its
// recordings are fetched in). The letter in front says who speaks:
//   a Sundial; v Evensong, who reads the Charter's radio for us; w Ember Two; x Ember Three; d Drover; e one of theirs;
//   t Dispatch, 55, has run Halcyon's traffic desk for twenty-nine years: nothing surprises her, to her this war is a bad commute, "hon"; b the Broker, the Charter's salesman, 35, velvet, first names, always smiling, everything's a
//   deal and nothing's ever a threat; j Jaybird, 24, she and her brother fly two mirror-bright jets for whoever pays: fast mouth, giggles, steals things, cheats, loses without sulking.
// src/mission-act7.js puts them among the game's other lines. Write a line as it should be spoken: 4 to 18 words, short, dry, casual (contractions, American), nothing but the words. Everybody writes in his own block below,
// and nowhere else. A key is letter + pack + a word: t71Hello.
const a = (text, how = 'calm, dry') => ({ who: 'awacs', text, how }), v = (text, how = 'tired, kind, dry') => ({ who: 'evensong', text, how }), w = (text, how = 'easy, a little breathless') => ({ who: 'wing', text, how }), x = (text, how = 'serious, careful') => ({ who: 'wing3', text, how }),
  d = (text, how = 'broad, unhurried, kind') => ({ who: 'drover', text, how }), e = (text, how = 'a pilot, rattled') => ({ who: 'enemy', text, how }),
  t = (text, how = 'unhurried, deadpan, warm') => ({ who: 'dispatch', text, how }), b = (text, how = 'velvet, smiling') => ({ who: 'broker', text, how }), j = (text, how = 'fast, giggling') => ({ who: 'jaybird', text, how });
export const LINES_SEVEN = {};

// ======================================================================== 71: Rush Hour (LAND)
Object.assign(LINES_SEVEN, {
  a71Brief1: a('Halcyon. Four million people, and not one of them ever signed up for this war.'),
  v71Brief2: v('The Charter put guns on four roofs last night. For everyone\'s safety, it says.'),
  t71Brief3: t('Traffic desk. If you\'re coming through my downtown, hon, you\'re doing it my way.'),
  a71Bridge: a('Straight on, Ember One. In under the bridge. And then look up.'),
  w71Wow: w('Oh, wow. And people just live here? Every day?', 'quiet, amazed'),
  b71Hello: b('Good morning, Ember One. Lovely wings. This airspace is under private care. Do turn around.'),
  a71Guns: a('Guns on the roofs! Four of them! Get down! Get down in the streets!', 'sharp, urgent'),
  t71Down: t('Ember One, this is Dispatch. Below the roofs they can\'t see you. Stay in my streets.'),
  t71Clock: t('Next corner\'s a right, onto Market. Brake first. Then turn.'),
  t71Ferry: t('Left on Third Avenue. Mind the train.'),
  t71Landing: t('Another left, on Cross Street. You drive like my sister.'),
  t71Rond: t('Go around the needle. Either side. Nobody ever does it right.'),
  t71Penny: t('Right on First Avenue. Great bakery there. No, you don\'t have time.'),
  t71Garden: t('Right on North Street. I\'m holding all the lights green for you.'),
  t71Court: t('Right on Founders\', and it\'s straight on down to the bay. No charge.'),
  t71High: t('You\'re up over the roofs, hon. That\'s where people get shot at.'),
  t71Speed: t('Ember One, you\'re doing five hundred in a thirty. I\'m gonna let it go.'),
  t71Brake: t('Brake before the corner. Works for cabs. It\'ll work for you.'),
  t71Lost: t('That\'s not the way I said. It\'s fine. We\'ll go around again.'),
  t71Roof1: t('That\'s one roof. The super says thank you, and who\'s paying for the pigeons.'),
  t71Roof3: t('Three roofs quiet. One to go, and traffic\'s moving again.'),
  t71Roofs: t('That\'s all four. Would you look at that. I\'ve got green lights everywhere.'),
  v71Eight: v('The Broker is sending eight aircraft. He\'s calling it customer service.'),
  t71Water: t('Not over the streets, hon. Take \'em out over the water, and do it there.'),
  w71Follow: w('They\'re right behind you, One. Just keep going. Out to the bay.'),
  t71Splash: t('Splash. That one\'s the harbor\'s problem now.'),
  t71Land: t('That came down on somebody\'s street! Over the water, I said!', 'sharp, then flat'),
  t71Land2: t('Another one on my streets. You\'re buying me new windows.'),
  a71Four: a('Four more, coming down the avenues. Same place, Ember One. Out over the bay.'),
  t71Horns: t('Hear that? Twenty-nine years, and it\'s the first time they\'ve honked to say thanks.', 'quiet, touched, hiding it'),
  b71Bye: b('Nicely done. No hard feelings. We\'ll talk again soon. We always do.'),
  a71Win: a('Good work, Ember One. The city\'s awake now, and it knows whose side you\'re on.'),
});

// ======================================================================== 72: Window Cleaners (TOWERS)
Object.assign(LINES_SEVEN, {
  a72Brief1: a('Twelve towers have something crawling up the glass. Big as a bus, eight legs each.'),
  v72Brief2: v('Every one of them carries a needle for the roof. I don\'t know what it\'s for yet, and I don\'t like that.'),
  t72Brief3: t('They told the front desk they\'re window cleaners. I\'ve got the work order right here. It\'s laminated.'),
  t72Go: t('Three on the Crescent, hon. Streets are empty, everybody\'s down in the subway. Mind the glass.'),
  a72Lock: a('Your missiles can\'t tell them from the building. It\'s gonna have to be the gun.'),
  a72Under: a('Their backs are armored. Get underneath, and shoot straight up the wall.'),
  b72Hello: b('Ember One, isn\'t it? We\'re doing the city a favor here. Those windows were filthy.'),
  t72First: t('That\'s one. It\'s not even falling. It\'s just kinda hanging there.'),
  a72Leave: a('Leave it. Somebody\'ll bring a crane Monday.'),
  a72Four: a('Four more, and these have guns on their backs. They can\'t shoot you from under there.'),
  t72Order: t('Work order says two coats of polish and a rinse. Nothing in here about machine guns.'),
  v72Needle: v('I\'ve read their manual now. Once a needle\'s in, the building stops belonging to the people in it.'),
  w72Up: w('Straight up a wall, over the top, down the next one. You\'re enjoying this.', 'laughing, out of breath'),
  w72Mine: w('Got one on my side. Don\'t ask how many passes that took.', 'pleased, out of breath'),
  a72Top: a('One\'s on the roof! You\'ve got ten seconds before it plants that thing.', 'quick, urgent'),
  v72In: v('That one\'s in. We\'ll have to live with it. Don\'t let them have many more.'),
  t72Desk: t('Front desk on Sable Tower wants to know who\'s paying for the window. I said the Charter.'),
  e72Run: e('It\'s coming straight up underneath me! How\'s it even doing that?', 'panicking'),
  t72Five: t('Five more over in the Stacks. Cross the river, hon, and stay off Third, there\'s a train.'),
  w72Dizzy: w('Up, over, down. I\'m gonna need a minute after this. Maybe a bucket.', 'queasy, joking'),
  a72Drones: a('Drones over the roofs, coming in from the bay. Stay between the towers and they can\'t touch you.'),
  t72Big: t('Okay. That one\'s not a bus. That\'s about nine buses. And it\'s on the Spire.'),
  a72Joints: a('Four joints, two on each side. Shoot those out and it\'s got nothing to hold on with.'),
  b72Offer: b('That\'s our best machine, friend. Tell you what, let it finish, and I\'ll name the lobby after you.'),
  t72Glass: t('Glass! Glass coming down! Get out from under there!', 'sharp, for once'),
  w72Slip: w('It\'s slipping! One more like that!', 'excited'),
  e72Grip: e('We\'re losing grip! Everybody hang on to something!', 'shouting'),
  t72One: t('It\'s holding on by one leg. I\'ve had mornings like that.'),
  t72Tourists: t('Two hundred people in the ring up top, and they\'re all taking pictures of you.'),
  v72Half: v('It\'s halfway up. If that needle goes into the Spire, they won\'t need the other eleven.'),
  a72Near: a('It\'s nearly at the ring, Ember One. Finish it, now!', 'urgent'),
  w72Look: w('Oh, look at it go!', 'delighted, awed'),
  t72Ten: t('Stopped ten feet over the fountain. Leave it there. Tourists are gonna love it.'),
  a72Win: a('Walls are clean, Ember One. Come on home, and maybe stay level for a while.'),
});

// ======================================================================== 73: Founders' Night (LAMPS)
Object.assign(LINES_SEVEN, {
  a73Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a73Brief2: a('Look around, and come home.'),
  a73Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 74: The Extension Cord (LAND)
Object.assign(LINES_SEVEN, {
  a74Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a74Brief2: a('Look around, and come home.'),
  a74Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 75: Speed Limit (WORKS)
Object.assign(LINES_SEVEN, {
  a75Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a75Brief2: a('Look around, and come home.'),
  a75Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 76: Don't Wake It (CROWN)
Object.assign(LINES_SEVEN, {
  // the briefing
  v76Brief1: v('There\'s one cloud over Halcyon that hasn\'t moved in nine days. Jaybird\'s code came out of it.', 'quiet, curious'),
  a76Brief2: a('Go in with your engine at idle. Whatever\'s in there is asleep, and noise wakes it up.'),
  t76Brief3: t('I\'ve been looking at that cloud for a week, hon. I figured it was just stubborn.'),
  // out in the open, and in
  a76Go: a('Engine\'s at idle. You\'re a glider now, Ember One. Height is all the money you\'ve got.', 'low, even'),
  w76Pretty: w('First sun we\'ve had to ourselves in weeks. Wish I could enjoy it.', 'low, wistful'),
  v76Dive: v('Nose down for speed, nose up for height. Easy on the throttle. It can hear you.', 'almost whispering'),
  v76Hello: v('I\'m sending Jaybird\'s code. ...It thinks you\'re a delivery. Go on in.', 'almost whispering'),
  w76Spire: w('That\'s a spire. That\'s a church. Why\'s there a church in a cloud?', 'whispering, spooked'),
  // the six places
  v76One: v('That\'s a gallery, with lamps in it. Nobody\'s home. Keep going around.', 'whispering, taking notes'),
  v76Two: v('Spires, two dozen of them, on a ring. It\'s a mile across. Don\'t breathe on it.', 'whispering, awed'),
  v76Three: v('That\'s a needle, folded up. It\'s made to come down on a cable.', 'whispering, worried'),
  v76Four: v('And that\'s an eye. It\'s shut. Please let it stay shut.', 'whispering, tense'),
  v76Five: v('It has a mouth, too. It points straight down at the Stacks.', 'whispering, cold'),
  v76Six: v('One more. That thing in the middle, on the strings. Get close, and look inside.', 'whispering'),
  w76Lamps: w('Lamps are going around. Stay out of the light.', 'whispering, quick'),
  a76Loud: a('Too loud! Let go of the throttle and let it settle.', 'whispering, sharp'),
  a76Stirs: a('It heard that. Nobody move. ...Okay. It rolled over.', 'whispering, tense'),
  a76Again: a('That\'s twice, Ember One. It won\'t sleep through a third.', 'whispering, stern'),
  // what is in there, and what wakes it
  v76Eleven: v('Little lights, in a row. Eleven of them. ...I know that one. That\'s Port Amity. That\'s a city.', 'very quiet, shaken'),
  w76Cities: w('They\'ve got cities in there?', 'whispering, horrified'),
  e76Dock: e('Tower, morning delivery, coming in to dock. ...Oops. Whoa. Sorry! Sorry!', 'cheerful, then clumsy and mortified'),
  a76Wakes: a('That wasn\'t us. That was not us! It\'s waking up!', 'shouting'),
  a76Down: a('Straight down through the middle! Burner! Doesn\'t matter who hears you now!', 'shouting'),
  a76Out: a('It\'s coming down after you! Get out from under it!', 'shouting'),
  // over the city, in the open
  t76Look: t('Uh, Sundial? Four million people just stopped walking. Everybody\'s looking up.', 'slow, very quiet'),
  b76Hello: b('Good morning, Halcyon. I was hoping to do this over dinner. We should talk about your lights.', 'velvet, smiling, not in the least put out'),
  t76No: t('Buddy, I run traffic in this town. You\'re double-parked.', 'deadpan'),
  a76Win: a('You counted eleven, and you got out. That\'s plenty for one morning. Come on home.'),
});

// ======================================================================== 77: Timber (TOWERS)
Object.assign(LINES_SEVEN, {
  a77Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a77Brief2: a('Look around, and come home.'),
  a77Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 78: Candlepower (LAMPS)
Object.assign(LINES_SEVEN, {
  a78Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a78Brief2: a('Look around, and come home.'),
  a78Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 79: Wide Load (WORKS)
Object.assign(LINES_SEVEN, {
  a79Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a79Brief2: a('Look around, and come home.'),
  a79Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 80: The Crown (CROWN)
Object.assign(LINES_SEVEN, {
  // the briefing
  a80Brief1: a('Nobody signed. Not one out of four million. So tonight it\'s coming down to take everything.', 'calm, grave'),
  v80Brief2: v('It lets six needles down into the streets. Cut those loose, blind it, and then look inside.'),
  t80Brief3: t('I told everybody to switch everything on. Porch lights, fridges, Christmas trees. Let it choke on it.', 'deadpan, proud'),
  // before it comes
  t80Go: t('Evening, Ember One. That\'s the whole town down there. That\'s every bulb we\'ve got.', 'warm, proud'),
  b80Last: b('Last chance, Halcyon. One signature, and it\'s a quiet night. ...No? Well, I did ask.', 'velvet, regretful, smiling'),
  w80Still: w('You feel that? The wind just quit.', 'low, uneasy'),
  t80Dogs: t('Every dog in town just started barking. Hon, look up.', 'low, slow'),
  a80Down: a('It\'s moving. It\'s coming down on them!', 'tense'),
  // where each of the Needles is
  t80Court: t('That one\'s in Court Square. Founders\' Avenue, all the way up to the top.', 'quick, like giving directions'),
  t80Crescent: t('That\'s the Crescent, across the river. Big round street. You can\'t miss it.', 'quick, like giving directions'),
  t80Landing: t('Founders\' Landing, right on the river. Come in low over the water, hon.', 'quick, like giving directions'),
  t80Clock: t('Clock Square. First big corner on Founders\', coming up from the bay.', 'quick, like giving directions'),
  t80Old: t('Oldwater. Follow the canal, and mind the chimneys. My sister lives there.', 'quick, like giving directions'),
  t80Penny: t('Penny Square. Take Cross Street west till it\'s right in your face.', 'quick, like giving directions'),
  a80Jets: a('Charter fighters over the roofs. Stay down in the streets and they can\'t lock you up.', 'quick, level'),
  w80Two: w('I\'ve got the ones up top, One. You do the plumbing.', 'breathless, cheerful'),
  t80Speed: t('Four hundred knots on Founders\' Avenue. I\'m not even writing these up anymore.', 'deadpan'),
  v80Hungry: v('Every one you cut loose, it goes hungry. I can hear them yelling at each other up there.', 'pleased, dry'),
  // in its hand, and in its counting room
  x80Inside: x('Stay inside the ring and keep turning. It can\'t look everywhere at once.', 'serious, steady'),
  v80Labels: v('The jars have labels. Those towns went dark one by one. I figured it was the war.', 'very quiet, angry'),
  v80Twelfth: v('There\'s a twelfth jar. It\'s empty. It\'s got Halcyon on it already.', 'very quiet'),
  j80Hi: j('Hiii! Wow. It\'s so much uglier up close.', 'fast, bright, out of nowhere'),
  w80Ask: w('Jaybird? You here to help?', 'astonished'),
  j80Free: j('We don\'t work for free.', 'fast, prim'),
  j80Once: j('...Okay. Once.', 'small, sincere'),
  j80Pop: j('Got one! Pop! It\'s like bottle caps!', 'giggling, thrilled'),
  t80Roofs: t('It\'s sitting on the top of the Stacks now. My desk is in the Stacks, Ember One.', 'tight, dry'),
  // after
  t80Street: t('They\'re all out in the street. In their pajamas. Just looking up.', 'moved, barely steady'),
  b80Dark: b('...Is anybody there? Could somebody... turn on a light?', 'small, frightened, no smile left'),
  t80Ferry: t('Somebody send a ferry out for him. And a blanket.', 'tired, kind'),
  v80Wall: v('There\'s an address on that wall. All those jars were going to the same front door.', 'quiet, hard'),
  a80Whose: a('Whose front door, Evensong?', 'quiet'),
  v80Theirs: v('The Charter\'s own. ...We know where they live now.', 'quiet, certain'),
  j80Bill: j('So who do I send the bill to? ...Kidding! Kidding. Mostly.', 'giggling'),
  t80Tickets: t('Ember One, about all those speeding tickets. I seem to have lost the paperwork.', 'deadpan, very warm'),
  a80Win: a('The sun\'s up and the city\'s still there. Come on home, Ember One.', 'warm, tired'),
});

// ======================================================================== the page at the end of the act (LAMPS)
Object.assign(LINES_SEVEN, {
  a80End1: a('Halcyon\'s lit. All of it. You can see it from here.'),
});
export const CLOSING_SEVEN = ['a80End1'];
