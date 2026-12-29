// The radio of the fifth act, over the Highstair: key, who says it, the exact words, and how. Packs 51 to 60, one a mission, in their order (mission 41 is pack 51, mission 50 is pack 60: the number in the key is the pack its
// recordings are fetched in). The letter in front says who speaks:
//   a Sundial; v Evensong, who reads the Charter's radio for us; w Ember Two; x Ember Three; d Drover; i Whistler, free now, cheerful and out of practice; e one of theirs;
//   b Box Nine, the signalman at High Halt, 71, slow, exact, eleven winters alone up there, loves the timetable; t the Stationmaster, the Charter's head of the line, sixty, brisk, proud, announces everything as if it were a
//   departure; r Rime's leader, seldom, quietly, like somebody who does not want to start an avalanche.
// src/mission-act5.js puts them among the game's other lines. Write a line as it should be spoken: 4 to 18 words, short, dry, nothing but the words. Everybody writes in his own block below, and nowhere else.
const a = (text, how = 'calm, dry') => ({ who: 'awacs', text, how }), v = (text, how = 'tired, kind, dry') => ({ who: 'evensong', text, how }), w = (text, how = 'easy, a little breathless') => ({ who: 'wing', text, how }), x = (text, how = 'serious, careful') => ({ who: 'wing3', text, how }),
  d = (text, how = 'broad, unhurried, kind') => ({ who: 'drover', text, how }), i = (text, how = 'hoarse, wry, cheerful') => ({ who: 'whistler', text, how }), e = (text, how = 'a railwayman, frightened') => ({ who: 'enemy', text, how }),
  b = (text, how = 'old, slow, exact') => ({ who: 'boxnine', text, how }), t = (text, how = 'brisk, proud, announcing') => ({ who: 'stationmaster', text, how }), r = (text, how = 'very quiet, few words') => ({ who: 'rime', text, how });
export const LINES_FIVE = {};

// ======================================================================== 51: Above the Weather (CLIMB)
Object.assign(LINES_FIVE, {
  a51Brief1: a('This is the Highstair, Ember One. What you see is the top of it.'),
  a51Brief2: a('The rest lies under the cloud. There is one hole in it.'),
});

// ======================================================================== 52: The Timetable (CLIMB)
Object.assign(LINES_FIVE, {
  a52Brief1: a('Three trains of ammunition come down the line today.'),
  a52Brief2: a('Somebody has telephoned us the timetable.'),
});

// ======================================================================== 53: Thin Air (CLIMB)
Object.assign(LINES_FIVE, {
  a53Brief1: a('There are five of them, they are white, and they are above you.'),
  a53Brief2: a('Up there whoever is lower has lost.'),
});

// ======================================================================== 54: The Bore (BORE)
Object.assign(LINES_FIVE, {
  a54Brief1: a('There is a works inside that mountain.'),
  a54Brief2: a('The only way in is the railway.'),
});

// ======================================================================== 55: Three Steps (STEPS)
Object.assign(LINES_FIVE, {
  a55Brief1: a('Three dams, Ember One, and four villages below them.'),
  a55Brief2: a('Nothing of yours may hit the walls.'),
});

// ======================================================================== 56: The Flood (STEPS)
Object.assign(LINES_FIVE, {
  a56Brief1: a('The Third Step will not hold.'),
  a56Brief2: a('Be in front of the water, and stay there.'),
});

// ======================================================================== 57: Nine Bells (BELLS)
Object.assign(LINES_FIVE, {
  a57Brief1: a('The flooded villages have been sleeping at Nine Bells. Tonight they walk out, over Lantern Saddle.'),
  v57Brief2: v('The Charter wants them back. It sends gliders: no engine, no heat, no sound. Nothing for a missile.'),
  b57Brief3: b('The monks have nine bells. Eight for the winds. The ninth I have never heard.'),
  a57Go: a('There they are, Ember One. Four hundred lanterns. Follow them up to the saddle, and go gently.', 'calm, quietly moved'),
  b57First: b('Nine Bells is on the telephone. That was the north bell. Something is coming from the north.'),
  v57Shadow: v('Look at the snow, not at the sky. The moon draws them for you.', 'low, kind'),
  w57Gun: w('I have no tone on that. Nothing at all. It will have to be the gun.'),
  b57Two: b('Two bells at once. The brother who rings them is seventy. He is running.'),
  v57Snow: v('They come down in deep snow. They will be cold, and alive. Carry on.'),
  v57Land: v('One is down beside the path. Forty lanterns have gone out.', 'flat, sorry'),
  b57Last: b('One more of those and they turn back. There is nothing to turn back to.', 'old, slow, worried'),
  w57People: w('Careful with the gun. Those are people down there.', 'sharp, worried'),
  b57Stop: b('They have stopped. The wind has covered the path, and the posts are dark.'),
  a57Light: a('Then show them, Ember One. Landing light on, low along the posts.'),
  b57Lit: b('They can see it. They are walking.', 'old, relieved'),
  v57Tugs: v('Here come the rest, still on their ropes. The ones in front have engines, Ember One.'),
  w57Rope: w('That is the tug gone, and everything it was pulling.'),
  b57Ninth: b('That is the ninth. They ring it when the sky is empty. I have waited eleven winters.', 'old, slow, very moved'),
  b57Win: b('The hut under the Harp has counted them. Four hundred and one. It is a girl.', 'old, exact, a smile in it'),
});

// ======================================================================== 58: The Ropeway (BORE)
Object.assign(LINES_FIVE, {
  a58Brief1: a('They send the shells over the mountain in buckets.'),
  a58Brief2: a('What hangs up there comes down when the rope is cut.'),
});

// ======================================================================== 59: The Last Train Down (BORE)
Object.assign(LINES_FIVE, {
  a59Brief1: a('One locomotive, six hundred people, and a storm on the pass.'),
  a59Brief2: a('Clear the line in front of it.'),
});

// ======================================================================== 60: The Stairkeeper (BELLS)
Object.assign(LINES_FIVE, {
  a60Brief1: a('It left the Charter at six. Thirteen carriages, all four rails, and a gun that moves mountains.'),
  b60Brief2: b('Thirteen past seven on the Harp. The Stationmaster is never late. I have hoped for thirty years.'),
  v60Brief3: v('From the Harp it can reach the dams, the towns, and everybody you have brought down.'),
  a60Go: a('Nothing on the line, Ember One. No train, no bird. I do not care for it.', 'calm, uneasy'),
  b60Rails: b('The rails are singing. I have heard them sing for trains. Never like this.', 'old, slow, very quiet'),
  i60Snow: i('Is it me, or is the snow coming off that mountain by itself?', 'hoarse, uneasy'),
  b60Red: b('Every lamp on the line has gone red. I did not do that.', 'old, slow, afraid'),
  w60Street: w('That is not a train. That is a street.', 'breathless, low'),
  i60With: i('Whistler and Ember Two, coming up the valley. Mind if we shoot at your train?'),
  b60Bore: b('It is in the Bore now. Follow it, or wait for it at the bottom.'),
  b60Out: b('Now. The lower mouth. Now.', 'old, urgent'),
  v60Harp: v('It has stopped on the Harp. It need not go any further. It can see everything from there.'),
  v60Shell: v('That one was for Stairfoot. It fell short. The next one will not.', 'tired, urgent'),
  a60Near: a('One more shell and the towns are gone, Ember One.', 'low, serious'),
  v60Leave: v('Her people are getting off the last carriage. She told them to. She is staying.'),
  b60Clocks: b('Her clocks have stopped. All of them. That has never happened.', 'old, slow, quiet'),
  b60Board: b('Box Nine to all stations. The six fifteen for Stairfoot runs today. It will be late. Nobody minds.', 'old, slow, happy'),
  a60Win: a('The Highstair is open, Ember One. In both directions. I am told that is how it is meant.'),
  b60End1: b('She walked down to Underledge by herself, along the line. She asked them what time it was.'),
  v60End2: v('There is a timetable in her cabin. The last page of it is for ships. They go to Smokeholm.'),
  a60End3: a('So that is where the shells were going. Get some sleep, Ember One. It is warmer there.'),
});

// The last page of the act, and the words over the debrief of its last mission (BELLS' to better)
Object.assign(LINES_FIVE, {
});
export const CLOSING_FIVE = ['b60End1', 'v60End2', 'a60End3'];
void v; void w; void x; void d; void i; void e; void b; void t; void r;
