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
  a76Brief1: a('This one isn\'t written yet, Ember One. Go and take a look.'),
  a76Brief2: a('Look around, and come home.'),
  a76Win: a('That\'s it for today. Come on home.'),
});

// ======================================================================== 77: Timber (TOWERS)
Object.assign(LINES_SEVEN, {
  a77Brief1: a('That black tower\'s holding the Crown\'s cable. The tower comes down today, Ember One.'),
  v77Brief2: v('It has to fall into the bay. Anywhere else and it lands on somebody\'s street.'),
  t77Brief3: t('It\'s empty. I had the night janitor walk all hundred and sixty floors. He wants overtime.'),
  a77Go: a('Guns on the ledges first. Then we play lumberjack.'),
  t77Empty: t('One more time, for the record: nobody\'s in there. Not even the goldfish. I checked.'),
  v77Empty: v('I\'ve listened to every phone in the building. It\'s empty. Go ahead.'),
  b77Hello: b('You do know what that building cost, right? I picked the marble myself.'),
  a77Jets: a('Jets coming in from the east. They\'d like to keep their lobby.'),
  a77Notch: a('Now the notch. Two corner columns, on the bay side. It falls where you cut first.'),
  a77Panel: a('Panels first, then the column behind them. Low over the water\'s the easy way in.'),
  w77Axe: w('My grandpa did this with an axe. Smaller tree, though.', 'amused'),
  t77One: t('Every coffee cup on the waterfront just rattled. Keep going, hon.'),
  a77Leans: a('It\'s leaning toward the bay. That\'s your notch.'),
  t77Back: t('Okay, back cut. The streets are clear for eight blocks. I\'d still like it to go the other way.'),
  v77Wind: v('Wind\'s picking up from the west. It\'s pushing the whole thing over toward the street.'),
  a77Plumb: a('Watch the plumb line. Cut the side it\'s leaning away from. That\'s the west one.'),
  b77Offer: b('Last chance, friend. Walk away, and the penthouse is yours. Great view of what\'s coming.'),
  t77Good: t('Oh, that\'s pretty. Straight out over the water. Now the last one.'),
  a77Twist: a('Wrong corner! It\'s twisting toward the street. Get the other one, quick!', 'urgent'),
  t77Twist: t('Not the street, not the street, not the street.', 'under her breath, tense'),
  t77Street: t('It\'s going the wrong way. Everybody off Harbor Street, now!', 'loud, shaken'),
  w77Timber: w('Timber!', 'yelling, thrilled'),
  t77Down: t('Twenty-nine years I\'ve been looking at that thing.', 'quiet, satisfied'),
  w77Behind: w('Behind you! Dust! Go, go, go!', 'shouting'),
  t77Dust: t('You\'re in it, hon. Step on it, straight up the river.', 'sharp'),
  t77Bridges: t('Bridges are closed, nobody\'s on them. Go under, go over, I don\'t care, just go.'),
  v77Cable: v('The Crown\'s cable is down. It\'s drinking from a dry glass now.'),
  a77Win: a('One Charter Place is one Charter reef. Nice cut, Ember One. Come on home.'),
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
