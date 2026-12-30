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
  a73Brief1: a('Founders\' Night, Ember One. Eight barges of fireworks, and a million people down on the waterfront.'),
  v73Brief2: v('The Broker sent drones, painted black. Radar can\'t tell them from the rockets. Nobody can.'),
  t73Brief3: t('We\'ve done this every year since my grandma was a kid. Nobody\'s canceling it now.'),
  a73Go: a('Radar\'s nothing but sparks tonight. Use your eyes, Ember One.'),
  t73Hello: t('Evening, hon. Dispatch here. You\'ve got the best seat in town.'),
  a73Big: a('Wait for the big ones. For two seconds they show you everything up there.'),
  w73There: w('There! Black, right in front of the red one! Did you see that?', 'excited'),
  t73Beat: t('There\'s a beat to it. Little one, little one, big one. You\'ll feel it.'),
  t73Cheer: t('You hear that? They think you\'re part of the show.', 'amused'),
  w73Clap: w('A million people just clapped for us. Nobody tell them.'),
  b73Hello: b('Good evening, Ember One. I love a party. I\'d just love it a little quieter.'),
  t73Him: t('Is that him? He sounds like my second husband.', 'deadpan'),
  a73Dive: a('One\'s going down on a barge! Get on him!', 'sharp'),
  t73Barge: t('That barge is out. Crew\'s in the water. All fine, all wet, all mad.'),
  t73Save: t('Barge crew says thanks. They also say duck.', 'dry'),
  x73Flown: x('Two of those aren\'t drones, Ember One. Somebody\'s flying them.'),
  t73Half: t('Half my barges are dark, hon. Folks are starting to notice.', 'a little worried'),
  w73Hotdog: w('There\'s a guy on a roof down there saluting you with a hot dog.'),
  t73Finale: t('Here it comes. The finale. Twenty-nine years, and I still get goose bumps.', 'warm'),
  v73Bomber: v('Ember One, there\'s a bomber in it. A big one. He\'s waiting for the noise.', 'low, urgent'),
  a73Foil: a('He\'s full of metal foil. One pass over the power lines, and the whole waterfront goes dark.'),
  w73Wing: w('Behind the gold one! That\'s not smoke. That\'s a wing!', 'startled'),
  b73Offer: b('Let him by, and the city goes to bed early. Nobody\'s hurt. Where\'s the harm?'),
  a73Half: a('He\'s burning! Stay on him!', 'sharp'),
  a73Close: a('He\'s almost at the waterfront! Now, Ember One!', 'urgent'),
  t73Down: t('Oh, look at that. Right in the bay. They\'re gonna want that every year.', 'delighted, dry'),
  a73Win: a('Come on home, Ember One. Take the long way. You earned the view.', 'warm'),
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
  a78Brief1: a('Halcyon\'s dark, Ember One. All of it. Four million people, and not one lamp.', 'quiet'),
  v78Brief2: v('One voice is still on the air: Dispatch, on a battery, up in the Spire. So that\'s where they\'re going.'),
  a78Brief3: a('You\'ll have no radar, no lock, and no lights. Just the gun and your eyes.'),
  a78Go: a('No radar. No lock. From here on you\'re on your own, Ember One.', 'low'),
  t78Hello: t('Evening, hon. Dispatch. I\'ve got a battery, a thermos, and a really good view of nothing.'),
  w78Dark: w('I can see stars. I\'ve never seen stars over a city.', 'hushed'),
  t78Shot: t('That\'s my window. Somebody\'s shooting at my window.', 'indignant, a little scared'),
  w78Roof: w('There\'s a light. Somebody\'s on a roof with a flashlight. They\'re pointing it at him!', 'disbelieving'),
  t78Light: t('That\'s Mrs. Okafor\'s building. That\'s... okay, now it\'s the whole block.', 'surprised, warm'),
  a78Lock: a('He\'s in the light, and I\'ve got a lock! Take him!', 'sharp'),
  w78Got: w('They got him! I mean, you got him. I mean, we all got him!', 'laughing'),
  t78More: t('More roofs, hon. Folks are going through their kitchen drawers.', 'amused'),
  t78Hot: t('Cab drivers are out on Market Street with their high beams pointed up. I trained half of them.', 'proud'),
  b78Cute: b('Flashlights. That\'s adorable. Really, I mean that.'),
  t78Roofs: t('Hear that? That\'s people banging pots, all the way down to the water.'),
  a78Weak: a('Dispatch is breaking up. Keep them off the Spire!', 'sharp'),
  t78Low: t('I\'m losing the... hon, if I drop out, it\'s been a pleasure.', 'breaking up, brave'),
  b78Offer: b('Friends, this is a one-time offer. Whoever turns their light off tonight has power back tomorrow. Hot showers. Coffee.', 'velvet, patient'),
  w78Going: w('They\'re... they\'re going out.', 'small'),
  t78Figured: t('Yeah. ... I don\'t blame them. It\'s cold out there.', 'very quiet, after a pause'),
  t78Who: t('Wait. ... Who\'s that? Who\'s still up?', 'barely a whisper'),
  t78All: t('Oh. ... Oh, you beautiful, stubborn people.', 'choked up'),
  v78Blind: v('They can\'t see a thing, Ember One. There\'s a city shining in their eyes.', 'something like joy'),
  b78Hm: b('Well. That\'s... not in the projections.', 'smile slipping'),
  e78Blind: e('I\'m blind! I can\'t see anything! I\'m going home!', 'rattled'),
  t78End: t('That\'s all of them. Now they\'re pointing at you, hon. Say hi.', 'warm, laughing a little'),
  a78Win: a('Ember One, I\'ve never seen anything like it. Come on home. Follow the lights.', 'moved, quiet'),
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
