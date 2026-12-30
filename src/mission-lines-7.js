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
  a75Brief1: a('Somebody\'s been buzzing the Long One all afternoon, and she\'s asking for you by name.'),
  a75Brief2: a('She wants a race. Two laps, no guns. Winner gets whatever\'s in her pocket.'),
  t75Brief3: t('For the record, the limit\'s thirty. I\'m not stopping you. I\'m just gonna write it all down.'),
  j75Hello: j('Ember One! Finally. I\'m Jaybird. I\'ve got something shiny, and you can\'t have it.'),
  j75Rules: j('Up Founders\', round the needle, down the river, round the Wheel. Twice. Don\'t scratch my paint.'),
  j75Three: j('Ready? Three, two...'),
  j75Go: j('One! Oops, I already went.', 'shouting, laughing'),
  t75Corner: t('Big right at the Spire, hon. The brake\'s there for a reason.'),
  j75Under: j('Ooh, close to the wall! It pushes, right? Free speed!'),
  t75Bridge: t('I put the First Bridge up for you. Go through the middle. Don\'t thank me.'),
  t75Ticket1: t('That\'s four hundred in a thirty. I\'m gonna need a bigger pad.'),
  t75Ticket2: t('Going around the wrong side of a bridge tower. That\'s a new one. Eighty bucks.'),
  w75Close: w('You\'re keeping up with her! Did she just wave?'),
  j75Wait: j('Fine, I\'ll wait. I\'m doing my nails. Take your time.', 'bored, teasing'),
  j75Passed: j('Hey! That\'s my spot! I was sitting there!', 'outraged, delighted'),
  j75Back: j('And I\'m back in front. Bye!'),
  j75Ahead: j('Are you coming, or did you stop for a hot dog?', 'teasing'),
  t75Route: t('You\'re off the route, hon. Follow the arrows.'),
  j75Lap: j('That\'s one! And now I\'m actually gonna try.'),
  j75Short: j('Shortcut! What? It\'s a street. I\'m on a street.', 'giggling'),
  w75Short: w('She skipped the whole Spire. Is she allowed to do that?', 'indignant'),
  t75Half: t('The bridge is coming down, I\'ve got a bus waiting. Stay low, and stay in the middle.'),
  t75Ticket3: t('No turn signal. Either one of you. Unbelievable.'),
  t75Ticket4: t('The bus driver says hi. He used other words.'),
  j75Last: j('Last stretch! Ooh, you\'re close. Nobody\'s ever close!', 'breathless, thrilled'),
  j75Lost: j('You beat me? Nobody beats me. Okay, do-over. Catch me!', 'stunned, then laughing'),
  j75Won: j('I win, I win! Okay, okay, double or nothing. Catch me!', 'gloating, laughing'),
  t75Fight: t('Not over the avenues, please. The Crescent\'s closed for paving. Use that.'),
  j75Cheat: j('So, funny thing. I never said no missiles.', 'sweet, guilty'),
  e75Brother: e('Her brother here. She does this every time. It\'s nothing personal.', 'deep, bored, polite'),
  j75Alone: j('He went home? He always goes home! Fine. Just us, then.', 'annoyed'),
  j75Hit: j('Ow! That was my good side!', 'yelping, laughing'),
  j75Give: j('Okay! Uncle! You\'re good, you know that? Here. A deal\'s a deal.', 'out of breath, happy'),
  j75Look: j('It\'s a call code. For something up there. You ever look up, Ember One?', 'suddenly quiet'),
  w75Look: w('That cloud over downtown. It hasn\'t moved all week, has it?', 'slow, uneasy'),
  v75Code: v('That isn\'t a code for an aircraft. It\'s for something much, much bigger.', 'tired, quiet'),
  a75Win: a('Nice driving, Ember One. Dispatch would like a word about the tickets.'),
});

// ======================================================================== 76: Don't Wake It (CROWN)
Object.assign(LINES_SEVEN, {
  a76Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a76Brief2: a('Look around, and come home.'),
  a76Win: a('That\'s it for today. Come on home.'),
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
  a79Brief1: a('Four million people in the dark, and we own a ship with a power plant in her.'),
  a79Brief2: a('So the Morrow\'s going up the river. Yeah, that river. You go ahead and clear the way.'),
  t79Brief3: t('That\'s an aircraft carrier. On my river. I\'m gonna need a different form for this.'),
  t79Barge: t('Somebody lit a barge and let it go. It\'s drifting right at her. Sink it way out there, hon.'),
  w79Fog: w('I can only see the top of her. Looks like a building going for a walk.'),
  a79Mines: a('Mines, dead ahead of her. Look for the red lights blinking.'),
  b79Hello: b('Friends, that berth is reserved. Turn her around, and we\'ll say no more about the parking.'),
  t79First: t('Small problem. The First Bridge won\'t open. Somebody jammed two pins in it.'),
  t79Pins: t('One on each pier, down by the water. Shoot \'em out. I\'ll bill the city.'),
  t79One: t('That\'s one! Other side, hon.'),
  t79Raiders: t('Two fast boats out of the docks. No lights, no permit, no manners.'),
  a79Wait: a('She\'s had to stop, and she can\'t sit there long. Get that bridge open.'),
  t79Open: t('And up she goes. Haven\'t done that since the parade.'),
  a79Second: a('Second Bridge next. Sixty-two meters of air, and she\'s sixty-four tall. Everybody duck.'),
  t79Mast: t('And there goes the mast. I told \'em. Didn\'t I tell \'em?'),
  a79Hit: a('She\'s hit! She can take it, but not all morning.', 'sharp'),
  a79Low: a('She\'s burning, Ember One. She won\'t take many more of those.', 'tense'),
  b79Chain: b('Last offer, then. Three barges and one long chain. I do hate waste.'),
  t79Chain: t('Three of \'em, coming under the Third. Break it up before it gets to her.'),
  a79Berth: a('That\'s the last of it. Bring her in, nice and slow.'),
  t79Plug: t('Okay. Big cable goes in the big hole. Everybody stand back.'),
  t79Lights: t('Oh. Oh, look at that. That\'s my office. That\'s my coffee machine.', 'voice breaking a little, then dry'),
  w79Cheer: w('They\'re leaning out of the windows. All the way up. Listen to that!', 'moved, laughing'),
  v79See: v('Somebody else saw those lights too, Ember One. Look up. It\'s coming down.'),
  a79Win: a('She\'s parked. Biggest parking job in the history of the city. Come on home.'),
});

// ======================================================================== 80: The Crown (CROWN)
Object.assign(LINES_SEVEN, {
  a80Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a80Brief2: a('Look around, and come home.'),
  a80Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== the page at the end of the act (LAMPS)
Object.assign(LINES_SEVEN, {
  a80End1: a('Halcyon\'s lit. All of it. You can see it from here.'),
});
export const CLOSING_SEVEN = ['a80End1'];
