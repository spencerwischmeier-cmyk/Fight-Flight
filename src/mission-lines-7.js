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
  a79Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a79Brief2: a('Look around, and come home.'),
  a79Win: a('That\'s it for today. Come on home.'),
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
