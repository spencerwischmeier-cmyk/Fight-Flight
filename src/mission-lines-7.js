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
  a71Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a71Brief2: a('Look around, and come home.'),
  a71Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 72: Window Cleaners (TOWERS)
Object.assign(LINES_SEVEN, {
  a72Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a72Brief2: a('Look around, and come home.'),
  a72Win: a('That\'s it for today. Come on home.'),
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
