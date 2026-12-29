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
  s41Brief3: s('Go low past them, nice and close. Your wind takes the nets off, and then you see. Do not do it to me.'),
  a41Go: a('Boats ahead, coming down to the sea. Low past each of them, and look before you shoot.'),
  v41Deep: v('Look how they lie in the water. Fish is light. What the others carry is not.'),
  s41Awning: s('Hey! That was my awning! You, with the noise! That is forty, and I know your number!', 'furious, over an engine, on a bad old radio'),
  v41Guns: v('That one is not fishing. He is asking somebody whether he may shoot. He may.'),
  s41Who: s('Stilt, from the Stiltmarket. I sell things. Some of them are true. Who does not wave is not one of ours.'),
  v41Half: v('They are calling the Harbourmaster. He is having his tea. He will be told when he has finished.'),
  a41Arms: a('Two more arms, west of you, both at once. The ones nearest the sea first, Ember One.'),
  h41First: h('Good morning. This is the Harbourmaster. I am told I have lost some boats. I do wish you had asked.'),
  v41Heli: v('Two helicopters, coming down the river. He sent them with an apology.'),
  a41Leak: a('One of the gun runners is out at sea. The Morrow is looking for it.', 'flat'),
  a41Last: a('One more gets out, and this was for nothing.', 'low, serious'),
  s41Hurt: s('That was a fishing boat! His name is Oru, and now he is swimming!', 'shocked, no joke in it'),
  a41Hurt: a('Those are not theirs, Ember One. Look first.', 'sharp'),
  h41Tie: h('Tie the fishermen alongside, please. Gently. I do not think anybody will shoot at them.'),
  v41Tied: v('Two fishing boats, tied to a barge. The barge is ammunition. Take the tug. Then wait.'),
  s41Cut: s('They have their knives out. Give them a moment. My cousin was never quick with knots.', 'quick, tense, joking to hide it'),
  v41Clear: v('They are clear. Now it is only a barge. Be somewhere else when it goes.'),
  a41Boom: a('We felt that on the Morrow. Somebody has spilt the coffee.'),
  a41Win: a('That will do for a first morning. And there is a bill here, Ember One. It says one awning.'),
  // ---- 42: Under the Edge
  a42Brief1: a('There is a place up this river that is on no map of ours. We want a picture of it.'),
  s42Brief2: s('You want to go up the Amber? Go under the trees. Whoever goes over them is seen from here to the falls. That advice was free. The next is not.'),
  v42Brief3: v('They call it Lantern Island. They never say what it is. They only count the lamps.'),
  a42Go: a('Up the river, Ember One, and under the trees. If you can see over them, they can see you.'),
  s42Herons: s('White birds on the bank. Keep away from them. They tell everybody, and they do it for nothing.'),
  s42Rope: s('There are ropes over the river. Over or under, as you like. We hung the rags on. You are welcome.'),
  w42Under: w('Under it. You went under it. I am writing that down.'),
  a42Rope: a('That was a rope, Ember One.', 'flat'),
  s42Pool: s('The Sleeping Pool. Keep left, there is a gun boat. And one island more than when I was small.', 'quick, then lower, not joking'),
  v42Seen: v('They have seen something. They are arguing about what it was.'),
  h42Report: h('Somebody is on the river, I am told. Not one of ours? Then count the lamps again, please.'),
  v42Seen2: v('Now they are not arguing. Stay down.', 'quiet, urgent'),
  a42Camera: a('Lantern Island. Up, nose on it, hold it still, and the camera does the rest. Then down again.'),
  a42Up: a('You have to come up over the trees for this one. Six seconds. No more.'),
  a42One: a('Those are huts. There is somebody standing between them, looking up.', 'slowly, seeing it'),
  x42Two: x('Somebody down there is waving with both arms. That is our signal. That is one of ours.', 'very still, then quick'),
  a42Got: a('That is all three. Now be gone. Up the river. They will look for you down it.'),
  h42Close: h('Somebody has been to look at the island. Close the river, please. Quietly. People are asleep.'),
  v42Heli: v('Two helicopters, coming down the river to you. They fly as low as you do.'),
  a42Fall: a('That white wall is the Long Veil. Nobody will say what is behind it. Remember where it is.'),
  a42Win: a('Three pictures, and somebody who waved. We are going back there, Ember One.'),
  // ---- 43: Cutgrass
  a43Brief1: a('The Charter has an airstrip down there that nobody can find. We have flown over it eleven times.'),
  v43Brief2: v('It opens its nets when one of theirs comes home. So let one of theirs show you the way.'),
  s43Brief3: s('Everybody knows where it is. Nobody has seen it. That is what we call a good neighbour.'),
  a43Go: a('There is your guide. It has no idea that it is one. Stay behind it, and keep it like that.'),
  v43Look: v('Its pilot is careful. Every so often he leans over and looks back. When he does, be on the trees.'),
  v43Saw: v('He has seen something. He is telling himself it was a bird. Let him.', 'quiet'),
  v43Lost: v('You are losing him in the rain. I can still hear him. I have marked it.'),
  s43Rain: s('This is not rain. This is only the forest breathing. Rain comes on Thursday.'),
  v43Field: v('He has asked for the field. Somebody is waking up the men with the ropes.'),
  a43Open: a('The nets are opening! There it is, all of it! Forty seconds, Ember One!', 'quick, for once'),
  a43Soon: a('They are pulling them shut again.'),
  h43Close: h('Would somebody close the nets, please. It is raining in. And there is an aircraft.', 'soft, tired, a little pained'),
  v43Out: v('Now they want to come out after you. And for that they have to open.'),
  a43Again: a('Open again. Two coming out. Take what you like best.'),
  h43Dry: h('That was the only dry place on this river. I had my books in there.'),
  w43Burn: w('The nets are on fire. In this rain. What do they soak them in?'),
  a43Sky: a('Nothing left down there. Now whoever got off the ground.'),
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
  s46Brief2: s('They are coming to burn it. We are going out by the bridges. All of us, all ways at once.'),
  a46Win: a('The market is standing, most of it. They say they open tomorrow.'),
  // ---- 47: Lantern Island
  a47Brief1: a('Lantern Island. Towers, lamps and guns. And in the huts, our own people.'),
  x47Brief2: x('Whistler is in there. He taught me to fly. Nothing falls on those huts.'),
  a47Win: a('All of them are out. Every last one, and one aircraft we did not come with.'),
  // ---- 48: The Long Veil
  a48Brief1: a('What the barges carry is made somewhere. There is a warm wind out of the great fall.'),
  i48Brief2: i('There is a hall behind that water. I have carried crates into it. The way in is straight through.'),
  a48Win: a('That was a mountain, Ember One. You went in at the front and out at the side.'),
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
