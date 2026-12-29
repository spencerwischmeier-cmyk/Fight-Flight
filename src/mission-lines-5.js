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
  a54Brief1: a('They are fitting a gun together inside that mountain. We have never seen it. We hear it being hammered.'),
  b54Brief2: b('The noon goods goes in at the lower mouth. It is long and loud. Nobody looks at what comes behind it.'),
  v54Brief3: v('Three cranes in the roof hold the barrel. Without them it is only very heavy.'),
  b54Go: b('Noon goods is on the wall now, eight wagons. Tuck in behind it, Ember One. Low.'),
  b54Noon: b('It is four minutes late. It is always four minutes late. I have written letters.', 'old, slow, a little hurt'),
  w54Slow: w('Stay behind it. As far as they know you are the last wagon.'),
  v54Seen: v('Somebody has counted the wagons. He got to nine. There are guns at the mouth.'),
  w54In: w('It is in. Follow the red lamp. I shall meet you on the other side, I hope.'),
  b54Middle: b('Keep to the middle, and look at the lamps, not at the walls. That is what I tell the drivers.'),
  a54Cranes: a('Cranes, Ember One, in the roof, half way. Take them as they come.'),
  w54What: w('What is that? Under the sheets, on the right. What is that?', 'whispering, shaken'),
  v54Word: v('They have a word for it. The Stairkeeper. They say it quietly.'),
  t54Lamps: t('The upper tunnel is closed for maintenance. All lamps will be extinguished. We apologise.'),
  b54Back: b('One crane still holds it. Go back in from the top. I have nothing booked. They might.'),
  w54Dark: w('They have put the lamps out!', 'sharp'),
  w54Light: w('There is a light in there. It is coming up. It is a train!', 'fast, alarmed'),
  b54Again: b('It has let nothing go yet. Round, and once more. The tunnel is not going anywhere.'),
  v54Chain: v('It hangs by one chain, and they are all standing under it. Give them the time it takes you to turn.'),
  w54Red: w('Every lamp in there is red now. I think they mean you.'),
  a54Out: a('The barrel is down. The powder is burning. Out, Ember One, out!', 'urgent'),
  b54Gate: b('They are letting the gate down. It sticks, that gate. Go under it.', 'old, quick for once'),
  w54Behind: w('It is right behind you!', 'shouting'),
  w54There: w('There you are. You are smoking. It suits you.', 'relieved, dry'),
  b54Shook: b('My window has gone. Eleven winters it held.', 'old, slow, impressed'),
  t54Delay: t('The Stairkeeper will depart with a delay of six days. I do not accept delays.', 'ice cold, exact'),
  a54Win: a('Six days, Ember One. That is what one crane is worth. Come home.'),
});

// ======================================================================== 55: Three Steps (STEPS)
Object.assign(LINES_FIVE, {
  a55Brief1: a('Three dams, and four villages below them. The Charter would sooner blow them up than lose them.'),
  v55Brief2: v('There are charges along the crests. They go off one after another. Somebody has a clock beside his telephone.'),
  a55Brief3: a('The gun, and only the gun. In over the water, level with the crest. Nothing may hit the walls.'),
  a55Go: a('First Step, Ember One. Over the wall, turn above the lake, and come back level.', 'quiet, exact'),
  v55Clock: v('Do you hear it? That is an alarm clock. A cheap one. He has it beside the telephone.', 'very quiet'),
  a55First: a('One. The lake can have it.', 'quiet, satisfied'),
  w55Neat: w('I would clap, but I am holding my breath.', 'whispering, cheerful'),
  w55Blast: w('That was a charge. The wall is still there. Tell me the wall is still there.', 'shaken'),
  a55Wall: a('Not at the wall, Ember One. There are people under it.', 'quick, quiet'),
  a55Last: a('That wall will not stand another one.', 'very serious'),
  a55One: a('The First Step stands. The next is five kilometres up the valley.'),
  v55Boat: v('This one is not on land. I hear water, and a small engine. He sits on the lake, in the mist.', 'listening'),
  v55Lamp: v('He shows a lamp before each one, to warn his own people. Look for it on the water.', 'soft'),
  e55Boat: e('He is over the lake! He has seen the lamp! Fire them, fire the next one!', 'a man in a boat, panicking'),
  a55Boat: a('Nobody is left at the telephone. The rest of them are only boxes now.', 'relieved, dry'),
  w55Jets: w('Fighters. Of course. Just when somebody has to hold still.', 'annoyed'),
  a55Two: a('The Second Step stands. One more, the highest, with Overwater right at its foot.'),
  v55Wasp: v('The last one hangs before the wall like a wasp before a window. Whoever misses him hits the window.'),
  a55Along: a('Along the wall, Ember One. Never at it.', 'exact'),
  e55Heli: e('Stay close to the wall! Closer! He will not dare!', 'a man in a helicopter, frightened'),
  w55Bee: w('No more wasp. And not a crack in the window.', 'relieved, laughing'),
  a55Three: a('All three stand. You may breathe again, Ember One.'),
  a55Free: a('Now they send bombers for it, over the glacier. Missiles are free again.', 'brisk'),
  v55Bombers: v('They were told that nobody lives below the wall. I am telling them now. They do not answer.', 'sad, quiet'),
  a55Win: a('Four villages are having breakfast, and do not know why the windows shook.', 'warm, dry'),
});

// ======================================================================== 56: The Flood (STEPS)
Object.assign(LINES_FIVE, {
  a56Brief1: a('There was one more charge, Ember One. Deep in the Third Step, where nobody could see it.'),
  a56Brief2: a('Two dams stand below it, and both their lakes are full.'),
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
