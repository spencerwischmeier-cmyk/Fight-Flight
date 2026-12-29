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
  a51Brief1: a('This is the Highstair, Ember One. What you see is the top of it. The rest is under the cloud.'),
  v51Brief2: v('Their interceptors wait in the cloud, and come up when somebody goes by. They call it fishing.'),
  a51Brief3: a('There is one hole in it, over a place called the Door. Down there, and along the railway to Stairfoot.'),
  a51Go: a('Good morning, Ember One. Take a moment. We do not often send you anywhere like this.', 'quiet, almost gentle'),
  w51View: w('And people live here. On purpose.', 'awed, quiet'),
  w51Jump: w('Straight out of the white! And there he goes, back in.', 'startled, delighted'),
  v51Fish: v('Look at the cloud, not at the sky. Where it swells, somebody is coming up.'),
  v51Three: v('They come up together now. Alone it was not a success.'),
  a51Under: a('Not into the cloud, Ember One. It has mountains in it.', 'quick, dry'),
  a51Hole: a('That was all of them. Now the hole, Ember One. Straight down, and pull out early.'),
  v51Two: v('Two more, on their way up through the hole. You will meet them in the middle.'),
  w51Down: w('It is still night down here. They have the lamps lit.', 'hushed'),
  a51Valley: a('That is the Stair. Follow the railway south, and stay low. Their guns are looking up.'),
  e51Where: e('He was to come from above! They said from above!', 'a gunner, shouting, frightened'),
  v51See: v('They have seen you. All of them, and all at once.'),
  a51Train: a('The long train in the yard is ammunition. You need only hit it once.'),
  w51Chain: w('One. Two. Three. I think that was a train.', 'counting, impressed'),
  v51Phone: v('A telephone is ringing down there, and nobody is left to pick it up. Let me.', 'curious, soft'),
  a51Win: a('That was the bottom step, Ember One. There are a good many more.'),
});

// ======================================================================== 52: The Timetable (CLIMB)
Object.assign(LINES_FIVE, {
  a52Brief1: a('Three trains of ammunition come down the line today.'),
  a52Brief2: a('Somebody has telephoned us the timetable.'),
});

// ======================================================================== 53: Thin Air (CLIMB)
Object.assign(LINES_FIVE, {
  a53Brief1: a('Over the pass we are at three and a half thousand metres. The air is thin, and every turn is wide.'),
  v53Brief2: v('Rime. Five of them, in white. They wait with the sun behind them, and then they fall.'),
  a53Brief3: a('Whoever is lower has lost. But the wind goes up along the ridges, Ember One. So can you.'),
  a53Go: a('Look for their trails. Up here nobody can hide one.'),
  r53Below: r('There is somebody below. Quietly, now. One after the other.'),
  a53Fall: a('One of them is falling. Turn in under him!', 'quick, sharp'),
  v53Low: v('Now he is below you, and slow. That is the moment. It is always the same moment.', 'quiet, quick'),
  w53Wind: w('See the snow going straight up over that ridge? That is wind. Use it like a stair.', 'easy, helpful'),
  a53Uphill: a('A missile does not climb well in this air. Shoot downhill.'),
  r53One: r('One of us is gone. Nobody shouts, please.'),
  v53Pair: v('They will come two at a time now. One out of the sun, and one from the other side.'),
  r53Lead: r('Stay where you are, all of you. I will go down myself.'),
  v53Hang: v('He goes straight up again, and at the top he hangs. Only for a breath. Then.', 'quiet, exact'),
  r53Enough: r('Enough. It was quiet up here before we came. Let us leave it quiet.', 'very quiet, tired, no anger'),
  a53Win: a('He is going home. Let him. The pass is ours, Ember One, and it is a long way down.'),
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
  b60Board: b('Box Nine to all stations. The six fifteen runs from Underledge today. It will be late. Nobody minds.', 'old, slow, happy'),
  a60Win: a('Four towns are arguing over who builds the new bridge. I call that peace, Ember One.'),
  b60End1: b('She walked down to Underledge by herself, along the line. She asked them what time it was.'),
  v60End2: v('There is a timetable in her cabin. The last page of it is for ships. They go to Smokeholm.'),
  a60End3: a('So that is where the shells were going. Get some sleep, Ember One. It is warmer there.'),
});

// The last page of the act, and the words over the debrief of its last mission (BELLS' to better)
Object.assign(LINES_FIVE, {
});
export const CLOSING_FIVE = ['b60End1', 'v60End2', 'a60End3'];
void v; void w; void x; void d; void i; void e; void b; void t; void r;
