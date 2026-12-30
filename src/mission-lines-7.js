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
