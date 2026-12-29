// The radio of the fourth act, over the Thousand Mouths: key, who says it, the exact words, and how. Packs 41 to 50, one a mission, in their order (mission 31 is pack 41, mission 40 is pack 50: the number
// in the key is the pack its recordings are fetched in). a: Sundial; v: Evensong, who reads the Charter's radio for us and says what they mean; s: Stilt, a market woman of the Stiltmarket, thirty, quick,
// sells everything, says nothing for free, on an old boat radio; h: the Harbourmaster, the Charter's man on the river: soft, tired, courteous, never raises his voice, afraid of what lies in the Sleeping Pool;
// l: Lacquer, their flight of four aces, who hunt low and speak little; i: Whistler, Ember Three's old flight leader, three years on Lantern Island; d: Drover; w: Ember Two; x: Ember Three; e: one of theirs.
// src/mission-act4.js puts them among the game's other lines. Write a line as it should be spoken: short, dry, nothing but the words.
// (41 to 45 are MOUTHS', 46 to 50 VEIL's: each writes in his own half.)
const a = (text, how = 'calm, dry') => ({ who: 'awacs', text, how }), v = (text, how = 'tired, kind, dry') => ({ who: 'evensong', text, how }), s = (text, how = 'quick, sly, selling something') => ({ who: 'stilt', text, how }), h = (text, how = 'soft, tired, courteous') => ({ who: 'harbourmaster', text, how }),
  l = (text, how = 'low, few words, sure of himself') => ({ who: 'lacquer', text, how }), i = (text, how = 'hoarse, wry, long out of patience') => ({ who: 'whistler', text, how }), d = (text, how = 'broad, unhurried, kind') => ({ who: 'drover', text, how }), w = (text, how = 'easy, a little breathless') => ({ who: 'wing', text, how }), x = (text, how = 'serious, careful') => ({ who: 'wing3', text, how }), e = (text, how = 'a boatman, frightened') => ({ who: 'enemy', text, how });
export const LINES_FOUR = {
  // ======================================================================== MOUTHS
  // ---- 41: Brown Water
  a41Brief1: a('This is the Thousand Mouths, Ember One. Five arms of brown water, and forest up to the edge of it.'),
  v41Brief2: v('Thirteen boats go down to the sea this morning. They carry no flag. Some of them carry fish.'),
  a41Win: a('That will do for a first morning. We have made some enemies, and a great many fishermen.'),
  // ---- 42: Under the Edge
  a42Brief1: a('There is a place up this river that is on no map of ours. We want a picture of it.'),
  s42Brief2: s('You want to go up the Amber? Go under the trees. Whoever goes over them is seen from here to the falls. That advice was free. The next is not.'),
  a42Win: a('Three pictures, and nobody knows you were there. That is how it is done.'),
  // ---- 43: Cutgrass
  a43Brief1: a('The Charter has an airstrip down there that nobody can find. We have flown over it eleven times.'),
  v43Brief2: v('It opens its nets when one of theirs comes home. So let one of theirs show you the way.'),
  a43Win: a('Cutgrass is on the map now, Ember One. In red.'),
  // ---- 44: The Teeth
  a44Brief1: a('Four aces, Ember One. They call themselves Lacquer, and they live among the stones they call the Teeth.'),
  v44Brief2: v('They wait behind a rock with a cold engine, and come out when you have gone by. It is not brave. It works.'),
  a44Win: a('Four out of four. The Teeth are only rocks again.'),
  // ---- 45: Sea Fire
  a45Brief1: a('No moon tonight, and no lamps on the water. Their barges go down to the sea like that.'),
  s45Brief2: s('But the water is warm, and warm water burns when you stir it. Every child here knows that. Now you do.'),
  a45Win: a('Go home, Ember One. There are forty people on the Morrow tonight who were cargo this morning.'),
  // ======================================================================== VEIL (first words for the stubs: yours to change)
  // ---- 46: Stiltmarket
  a46Brief1: a('The Stiltmarket has talked to us, Ember One. The Charter has heard that it has.'),
  s46Brief2: s('They are coming to burn it. We are going out by the bridges. All of us, all ways at once.', 'quick, no selling now'),
  v46Brief3: v('Helicopters with drums of fire. They fly well. They were told it is only huts.'),
  a46Go: a('Fire carriers from the east. The fat ones. Go out and meet them.'),
  s46Fall: s('Listen. What you hit falls down. So not over my roofs. Over the trees is free.', 'quick, sharp'),
  s46Good: s('That one fell in the forest. The forest is wet. I like you.'),
  s46Roofs: s('On the roofs! On the roofs it fell! I said not over the roofs!', 'shouting'),
  w46Close: w('It does not like you close. Now it is over the water.'),
  s46Row: s('A whole row is gone. My cousin sold pots there.', 'bitter'),
  a46Row: a('They have lost another row, Ember One.', 'low'),
  s46Row2: s('It burns, it burns! Are you selling something up there or helping?', 'angry'),
  s46Last: s('One more and there is no market.', 'flat'),
  s46First: s('The first ones are gone. Now watch, we go. Everybody, everybody!', 'calling out over water'),
  s46Boats: s('Ten boats, five ways. They cannot follow all of us. You can.'),
  v46Gun: v('They have put gun boats into the ways out. It was all in order, with a stamp.'),
  s46Clear: s('That way is open. Go, go, go!', 'calling'),
  s46Half: s('Half of us are in the trees. The slow half is still here.'),
  s46Lost: s('They sank one. They sank a boat with people in it.', 'cold'),
  a46Yours: a('Check your fire! That boat was full of people!', 'sharp'),
  s46Away: s('All away. I stay. Somebody has to mind the shop.', 'dry again'),
  v46Wait: v('Leave it to the rain. It needs half a minute, if nobody brings more.'),
  v46Rain: v('The rain is stopping, Ember One. What burns now will burn.'),
  a46Win: a('The market is standing. She says they open tomorrow.'),
  // ---- 47: Lantern Island
  a47Brief1: a('Lantern Island. Towers, lamps and guns, and ninety people in twelve huts. Some of them are ours.'),
  x47Brief2: x('Whistler is in there. Three years now. He taught me to fly. Nothing falls on those huts.'),
  d47Brief3: d('You put the lights out, I put down on the river, they climb in. It is not a complicated plan. I like that about it.'),
  a47Go: a('Up the river, Ember One. Below the trees nobody sees you.'),
  a47Seen: a('They have you. So much for quiet.'),
  i47First: i('This is the camp kitchen calling, on the camp radio. If that is an engine I hear, I would like it to be yours.', 'hoarse whisper, wry'),
  x47Guns: x('Guns outside the fence first. Anything you like for those.'),
  x47Gun: x('Now the towers. Gun only. No missiles near those huts.', 'firm'),
  v47Half: v('Three lamps left. They are asking the mainland what to do. The mainland is asleep.'),
  x47Hut: x('That was a hut! Those are ours in there!', 'sharp'),
  a47Hut: a('You hit a hut, Ember One. Come at them along the fence.', 'stern'),
  x47Last: x('Not one more. Please.', 'quiet'),
  d47Dark: d('Lovely and dark. Coming in. Somebody hold the river still.'),
  v47Boats: v('Gun boats, from down the river. They were told it was a fire.'),
  x47Boat: x('One boat down. Thank you.'),
  d47Down: d('Drover is on the water. Mind your step, ladies and gentlemen.'),
  d47Hit: d('They are shooting at my boat. I only have the one.', 'offended'),
  x47Run: x('They are on the landing. All of them. They are carrying each other.', 'moved, holding it back'),
  i47Grass: i('Leave my seat to somebody else. There is an aircraft on the grass, and nobody is looking at it.'),
  i47Gun: i('There is a gun at the end of this strip. Would you mind?'),
  i47Roll: i('Three years. Let us see if my feet remember.', 'under his breath'),
  i47Air: i('They remember. Whistler is in the air. Who am I following?', 'laughing, hoarse'),
  d47Load: d('That is everybody. Drover is moving.'),
  d47Up: d('Off the water. Ninety passengers, and not one ticket.'),
  v47Relief: v('Their relief flight is coming. It is six minutes late. It will be noted against them.'),
  i47Home: i('Ember Three taught himself to land, you know. I only watched. Is he there?'),
  a47Win: a('All of them are out. And one aircraft we did not come with.'),
  // ---- 48: The Long Veil
  a48Brief1: a('What the barges carry is made somewhere, Ember One. There is a warm wind out of the great fall.'),
  i48Brief2: i('I loaded there for three years. You go in through the water. It looks like a wall. It is only water.'),
  v48Brief3: v('Four stores of powder and one furnace. In by the water, out by the cliff. Nobody has ever left by air.'),
  a48Go: a('There is a barge ahead of you with her lamp lit. Stay behind her.'),
  i48Watch: i('Now watch her. She does not slow down.'),
  i48In: i('And in she goes. I told you.', 'dry, pleased'),
  a48Guns: a('They have seen you. The guns round the pool first.', 'quick, level'),
  h48Hall: h('That hall took us eleven years, pilot. I would ask you to leave it as it is.'),
  i48Now: i('Now you. Low, in the middle, and keep your eyes open. It is worth it.'),
  i48Slow: i('Slower. The water does not mind waiting.'),
  a48Inside: a('Ember One, we have lost you. Ember One, where are you?', 'worried, through noise'),
  v48Men: v('He has sent his people out by the stairs. He counts everything, but he does count them.'),
  i48Again: i('Round to the right, and in again. She is still running.'),
  i48One: i('One left. I stacked that one myself. Badly, I hope.'),
  i48Door: i('The furnace door is open. Straight ahead as you come in. You cannot miss it.'),
  h48Eleven: h('Eleven years. Well. Mind your wings in the bend.', 'soft, resigned'),
  i48Out: i('That is the roof! Out! Keep right, and do not look back!', 'shouting'),
  a48Out: a('Burner, Ember One. All of it.', 'urgent'),
  v48Behind: v('It is right behind you.', 'quiet, quick'),
  a48There: a('There you are. We saw the mountain sit down.', 'relieved, dry'),
  i48Quiet: i('Three years I listened to that water. It sounds better now.', 'quiet'),
  a48Win: a('The Long Veil is only a waterfall again.'),
  // ---- 49: Firebreak
  a49Brief1: a('They are burning the forest to burn what is in it. The wind is toward Hundred Steps.'),
  d49Brief2: d('Eight hundred people on those stairs, and three flying boats with buckets. Keep them off us, would you?'),
  a49Win: a('The fire is out at the foot of the steps. Drover says he has been wetter, but not often.'),
  // ---- 50: The Ferryman
  a50Brief1: a('One island in the Sleeping Pool was never on the map, Ember One.'),
  h50Brief2: h('I asked them to let it lie. I want that written down somewhere. I did ask.'),
  a50Win: a('It is over. The river is going round it. It will do that for a long time.'),
};
// The last page of the act, and the words over the debrief of its last mission (VEIL's to better)
Object.assign(LINES_FOUR, {
  a50End1: a('The Thousand Mouths are open, and nobody has to pay to go down them.'),
  a50End2: a('Rest a while, Ember One. The next road goes up.'),
});
export const CLOSING_FOUR = ['a50End1', 'a50End2'];
void w; void e; void l;
