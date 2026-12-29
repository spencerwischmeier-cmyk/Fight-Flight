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
  a52Brief1: a('Three trains of ammunition go down to the coast today. By day they hide in the tunnels, and run from one to the next.'),
  b52Brief2: b('Signal box nine, High Halt. I have the timetable in front of me. Do you have a pencil?', 'old, slow, exact, on a telephone'),
  a52Brief3: a('He is seventy-one, and has been alone up there for eleven winters. He says he has never been a minute out.'),
  b52Go: b('The first one leaves the fifth tunnel in half a minute. It is in the open for forty seconds. Not forty-one.'),
  b52Out: b('It is coming out of the tunnel. Now.', 'exact, a stopwatch in his hand'),
  b52Missed: b('It is in the next tunnel. It stands there for a while. Go ahead and wait for it.'),
  t52First: t('The ammunition train to the coast is cancelled. We apologise to the coast.', 'brisk, announcing, icy'),
  b52Two: b('Two at once now, in two places. I have written down which is first.'),
  t52Fighters: t('Two fighters are arriving from the north. Please stand back from the edge of the platform.'),
  b52Noon: b('The twelve-four is a passenger train. Three coaches, a good many children, and my sister.', 'slow, a little proud, worried'),
  b52Behind: b('And the last of theirs runs right behind it, under steel plates. Two in one section. That is not allowed.', 'offended'),
  b52Rock: b('There is a loose rock over the next tunnel. I have written eleven letters about that rock.'),
  b52Now: b('The last coach is in. Now, please.', 'quick for him, precise'),
  b52Early: b('Too early! The twelve-four is still outside. They are getting out, and walking.', 'shocked'),
  b52Late: b('They are both through. There is another rock over the tunnel after that. Letter number twelve.'),
  t52Last: t('Who has closed my tunnel? I have given no permission to close a tunnel.', 'very quiet, furious'),
  b52Arrive: b('The twelve-four, in Stairfoot, on time. I shall write that in the book.', 'moved, hiding it'),
  a52Win: a('He asks whether we fly on Tuesdays as well. There is another one on Tuesdays.'),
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
  a56Brief1: a('There was one more charge, deep in the Third Step, where nobody could see it. It is still counting.'),
  v56Brief2: v('Nobody can reach it in time. The man who laid it has told me himself. He was crying.'),
  a56Brief3: a('You fly before the water. Wake Overwater, open the sluices of the lower two, clear the road.'),
  a56Go: a('Overwater first, Ember One. Low over the roofs, with the burner lit. They have to hear you.', 'urgent, exact'),
  w56Weep: w('The wall is weeping. Is it supposed to do that?', 'uneasy, quiet'),
  a56Lower: a('Lower. And louder. Make them hate you.', 'urgent, dry'),
  d56First: d('Lights, lights! Somebody is shouting at you from a window. Good. Go on.'),
  d56Awake: d('They are up, and climbing the terraces in their nightshirts. That was horribly loud. Thank you.'),
  v56Stop: v('He has stopped counting.', 'almost a whisper'),
  a56Gone: a('It is gone! The Third Step is gone! Turn round and fly, Ember One!', 'shouting'),
  w56Look: w('It touched you! I saw it touch you!', 'shouting, frightened'),
  a56Second: a('Second Step. Three red counterweights, on the valley side. Shoot them down, and the gates come up.', 'quick, exact'),
  a56Room: a('The lake is falling. That is room for the water. Every metre counts.', 'quick'),
  a56Hurry: a('All three. Now let it come.', 'grim'),
  a56Over2: a('It is over the Second Step. The wall holds. One more, Ember One!', 'loud, relieved'),
  d56Lake: d('Drover, on the last lake, with sixty people and a piano. I would like to leave now.', 'broad, a little too calm'),
  v56Tell: v('I have told the gunners on the wall what is coming. They think it is a trick.', 'bitter'),
  a56Room2: a('One gate. More. It has not become any smaller for you.', 'quick'),
  v56Believe: v('Now they believe me. They are running. Let them run.', 'quiet, relieved'),
  w56Hurry: w('Three rivers out of a wall. I will never take a bath again.', 'breathless, laughing'),
  d56Hall: d('The night shift is out of the power house and up the hill. They forgot the cat. No, they have it.'),
  a56Over1: a('And over the First. Both walls hold. Nobody is left up there.', 'relieved'),
  d56Road: d('Five lorries in the gorge, and the Charter has barred the road. They cannot wait, Ember One.', 'urgent'),
  e56Bar: e('Nobody passes without a paper! What is that noise?', 'an official, then puzzled'),
  a56Bar: a('The barrier is down. Drive, drive, drive!', 'shouting'),
  w56Close: w('It is right behind the last one. I can see his lamps in the spray!', 'shouting'),
  d56Lost: d('We have lost one. Do not look. Go on to the next.', 'very quiet'),
  d56Safe: d('They are out, on the high bank. Count them again for me, will you? Slowly.', 'shaken, relieved'),
  a56Win: a('The valley is wide here. Look, it lies down, like an old dog. Well flown, Ember One.', 'quiet, warm'),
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
