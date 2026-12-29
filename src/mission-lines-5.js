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
  a58Brief1: a('The great gun\'s shells come over this mountain, one to a bucket. There is no other way across.'),
  b58Brief2: b('Nine kilometres of rope, and never late. I know the men who run it. They would rather not.'),
  v58Brief3: v('Their guns sit under concrete, under the rope. Nobody has asked them what happens if something falls.'),
  a58Go: a('Nothing of yours goes through that roof, Ember One. Look at what hangs over it.'),
  a58Now: a('Now. Take the bucket.', 'quick, sharp'),
  w58First: w('One bucket, one battery. I would like to be there when they fill in the form.'),
  v58Roof: v('They are asking the yard whether you are lost. The yard says you must be.'),
  b58Next: b('One every nineteen seconds. If you miss one, there is another. That is what a timetable is.'),
  w58Miss: w('That made a fine hole. In nothing.', 'amused'),
  b58Huts: b('Two more. Each has a hut beside it. My ropemen are in those. Please.', 'old, slow, asking'),
  b58Hut: b('That was a hut. Four men. Let the next one go by, if you are not sure.', 'quiet, shaken'),
  t58Trade: t('Passengers are reminded that goods on the ropeway are not to be touched while in motion.'),
  v58Count: v('One battery has stopped answering. The other has moved its lunch under the table.'),
  w58Up: w('Two coming up from the yard. I would keep the ridge between you and them.'),
  t58Long: t('The through goods for the great gun is now departing. All other traffic will stand aside.'),
  b58Grips: b('The long one hangs on two grips. Take the front one, and it will hang there like a bell.'),
  w58Front: w('The front grip, Ember One. Do that early. Then stay with it.'),
  w58Hangs: w('It hangs by one. Now wait. Not yet. Let it get to the yard.', 'breathless, holding himself back'),
  w58Short: w('Short. There is a hill less, but there is still a yard.'),
  t58Again: t('A second long shell is departing. The first is regretted.', 'brisk, stung'),
  t58In: t('The first long shell has arrived. On time. Thank you for travelling with us.', 'brisk, triumphant'),
  r58Back: r('There are not many of us left. It is enough snow for one more fall.'),
  r58Out: r('That was the last of the white ones. Mind the cold.'),
  a58Yard: a('It is down in their yard. Get away from the rope, Ember One. Get away from all of it.', 'fast, urgent'),
  b58Quiet: b('The rope has stopped. Eleven winters I have heard it. Listen to that.', 'old, slow, moved'),
  t58Late: t('The ropeway is closed until further notice. I shall remember this.', 'cold, exact'),
  a58Win: a('No more shells come over this mountain. The ropemen are walking home.'),
});

// ======================================================================== 59: The Last Train Down (BORE)
Object.assign(LINES_FIVE, {
  a59Brief1: a('Six hundred people sit in one train on top of the pass. The railwaymen have stolen it.'),
  b59Brief2: b('Borrowed. The Stationmaster has set every lamp to red. A train stops at a red lamp. Even that one.'),
  v59Brief3: v('They would like it back. They have not said what for. Bring it down as far as the Harp.'),
  b59Go: b('Last train, all doors closed. The lamp ahead is red, Ember One. Would you be so kind?'),
  b59First: b('Line clear. I have wanted to do that to a lamp for eleven winters.', 'old, slow, delighted'),
  w59Heli: w('Rotors, coming for the train. They like it slow. So it must not be.'),
  w59People: w('You can see them at the windows. Somebody has hung a coat over the lamp.', 'quiet'),
  b59Winters: b('No, I stay in the box. A line without a signalman is only iron.'),
  b59Stands: b('It stands. The driver keeps the rules, whoever wrote them. Put the lamp out, please.'),
  w59Stands: w('It stands, and the thing behind it does not. The lamp, Ember One!', 'urgent'),
  b59In: b('Into the Bore. One minute in the mountain. See that somebody is at the other end.'),
  v59Block: v('They have pushed two tank wagons on to the rails, at the lower mouth. Then they walked away quite quickly.'),
  b59Bore: b('Three kilometres in the dark. They sing in there, I am told. It helps.'),
  b59Push: b('The box at the Bore rings. They are sending an engine up, with two more in front of it.'),
  w59Clear: w('The rails are clear. Here come its lamps.'),
  w59Out: w('It is out, and it is going like the wind. Get ahead of it.'),
  t59Red: t('Attention. All signals on the lower line are at red. All trains will stop where they are.'),
  v59What: v('Something has gone past High Halt. The snow is coming off the walls behind it. Do you see its lamps?', 'low, uneasy'),
  t59Behind: t('The Stairkeeper is running. It stops at no signal. I regret the inconvenience.', 'brisk, proud, cold'),
  v59Jets: v('Fighters, up the valley. They have been told it is full of soldiers.'),
  b59Hit: b('One coach is dark. They have moved up. There is room, if everybody is polite.', 'shaken, holding steady'),
  w59Hit: w('They cannot take much more of that.', 'tight'),
  w59Fire: w('They are shooting at the train!', 'sharp'),
  w59Close: w('It is right behind them. No more stops.', 'urgent'),
  v59Lights: v('Those lights on the walls are for the gun. What they hold, it hits. Ten kilometres are nothing to it.'),
  b59Shell: b('That was meant for the locomotive.', 'quiet, very old'),
  v59Dark: v('The lights are out. It is shooting at the sound of a train. There is a lot of mountain in the way.'),
  b59Eleven: b('Last coach clear at six fourteen and nine seconds. The mountain at six fourteen and twenty.', 'old, exact, moved'),
  w59Hands: w('They are waving. All of them. There is a boy with a railway hat.', 'warm'),
  b59Book: b('I write it in the book. Last train down, six hundred passengers. On time.', 'slow, proud'),
  b59Win: b('Thank you, Ember One. A train is for people. I have always said so.', 'old, slow, moved'),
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
