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
  a61Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a61Brief2: a('Look around, and come home.'),
  a61Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 62: House Call (STRAND)
Object.assign(LINES_SIX, {
  a62Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a62Brief2: a('Look around, and come home.'),
  a62Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 63: The Red Burn (LAND)
Object.assign(LINES_SIX, {
  a63Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a63Brief2: a('Look around, and come home.'),
  a63Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 64: Follow My Lights (WORKS)
Object.assign(LINES_SIX, {
  a64Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a64Brief2: a('Look around, and come home.'),
  a64Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 65: Born at Noon (WORKS)
Object.assign(LINES_SIX, {
  a65Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a65Brief2: a('Look around, and come home.'),
  a65Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 66: On the Hour (SMOKE)
Object.assign(LINES_SIX, {
  a66Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a66Brief2: a('Look around, and come home.'),
  a66Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 67: The Curtain (LAND)
Object.assign(LINES_SIX, {
  a67Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a67Brief2: a('Look around, and come home.'),
  a67Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 68: Dry Lightning (SMOKE)
Object.assign(LINES_SIX, {
  a68Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a68Brief2: a('Look around, and come home.'),
  a68Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 69: Falling Weather (FORGE)
Object.assign(LINES_SIX, {
  a69Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a69Brief2: a('Look around, and come home.'),
  a69Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 70: The Bellows (FORGE)
Object.assign(LINES_SIX, {
  a70Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a70Brief2: a('Look around, and come home.'),
  a70Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== shared by the ten (STRAND): the heat, and what they may all say
Object.assign(LINES_SIX, {
});

// ======================================================================== the page at the end of the act (STRAND)
export const CLOSING_SIX = [];
void [a, v, w, x, d, i, e, t, f, c];
