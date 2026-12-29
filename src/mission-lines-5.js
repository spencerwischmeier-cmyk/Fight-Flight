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
  a57Brief1: a('Four hundred people walk over Lantern Saddle tonight.'),
  a57Brief2: a('What comes for them makes no sound.'),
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
  a60Brief1: a('Something is coming down the line on all four rails.'),
  a60Brief2: a('Stop it before the towns.'),
});

// The last page of the act, and the words over the debrief of its last mission (BELLS' to better)
Object.assign(LINES_FIVE, {
  a60End1: a('The Highstair is open, and the trains have people in them.'),
  a60End2: a('Get some rest, Ember One. The next road goes over water, and it smokes.'),
});
export const CLOSING_FIVE = ['a60End1', 'a60End2'];
void v; void w; void x; void d; void i; void e; void b; void t; void r;
