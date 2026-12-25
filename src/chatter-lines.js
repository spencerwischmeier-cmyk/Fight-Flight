// What the pilots say between the things that matter (src/chatter.js decides when). A line is heard only once it has
// been recorded: its key is then in VOICE (src/sounds.js). Until then it stays unsaid.
//   topic: { less: true when it is also said with the radio set to "Less", lines: [[key, who, the exact words, tone]] }
// who: 'awacs' Sundial, 'wing' Ember Two (said only while he flies with you), 'enemy' an enemy pilot, 'drover' Drover One.
export const CHATTER = {
  first: { lines: [
    ['chFirst1', 'awacs', 'First one is down. That got their attention.', 'level, a little pleased'],
    ['chFirst2', 'wing', 'One down already? Leave some for me.', 'dry, smiling'],
    ['chFirst3', 'enemy', 'We just lost one! Where did that come from?', 'startled, quick'],
  ] },
  three: { less: true, lines: [
    ['chThree1', 'awacs', 'That is three, Ember One. You are clearing my board faster than I can read it.', 'impressed, trying not to show it'],
    ['chThree2', 'wing', 'Three in a row. Now you are just showing off.', 'teasing'],
    ['chThree3', 'enemy', 'Three of ours, just like that. Who is flying that thing?', 'fear held down'],
  ] },
  streak: { lines: [
    ['chStreak1', 'awacs', 'Five down and not a scratch on you. Keep it that way.', 'warm, quiet'],
    ['chStreak2', 'enemy', 'Nobody can touch him. Nobody!', 'close to panic'],
  ] },
  light: { less: true, lines: [
    ['chLight1', 'awacs', 'You are running light, Ember One. Make the last few count.', 'calm warning'],
    ['chLight2', 'wing', 'You are nearly out of missiles. The gun still works, you know.', 'dry'],
  ] },
  dry: { less: true, lines: [
    ['chDry1', 'awacs', 'That was your last missile. Guns only from here, so get in close.', 'brisk'],
  ] },
  chase: { lines: [
    ['chChase1', 'awacs', 'He is a stubborn one. Stay with him. He has to make a mistake.', 'patient, low'],
    ['chChase2', 'wing', 'That one can fly. I almost feel bad for him.', 'admiring'],
    ['chChase3', 'enemy', 'I cannot shake him! He is still there!', 'out of breath, turning hard'],
  ] },
  near: { lines: [
    ['chNear1', 'wing', 'I saw that one go past your canopy. Breathe, Ember One.', 'shaken, then kind'],
    ['chNear2', 'awacs', 'That was close enough to read the writing on it.', 'letting out a breath'],
  ] },
  low: { lines: [
    ['chLow1', 'awacs', 'Ember One, I can barely see you down there. How low are you?', 'uneasy'],
    ['chLow2', 'wing', 'You are leaving a wake, Ember One. That is meant for boats.', 'amused'],
    ['chLow3', 'enemy', 'Where did he go? He was right there, on the water!', 'searching, sharp'],
  ] },
  gorge: { lines: [
    ['chGorge1', 'awacs', 'You are in the gorge? Nobody told me we were doing that today.', 'flat disbelief'],
    ['chGorge2', 'wing', 'I will wait up here, where there is room for two.', 'cheerful, not moving'],
    ['chGorge3', 'awacs', 'It is narrow, and it gets narrower. Mind your wings.', 'quiet, careful'],
  ] },
  storm: { lines: [
    ['chStorm1', 'awacs', 'The weather is closing in. I have more lightning than aircraft on this scope.', 'raised a little over static'],
    ['chStorm2', 'wing', 'I cannot see a thing in this. Keep talking to me.', 'tense'],
  ] },
  hurt: { less: true, lines: [
    ['chHurt1', 'awacs', 'You are trailing smoke, Ember One. Nobody would blame you for coming home.', 'gentle, serious'],
    ['chHurt2', 'wing', 'I can see daylight through that wing. Go easy on her.', 'worried'],
  ] },
  blood: { lines: [
    ['chBlood1', 'enemy', 'He is smoking! Finish him while he is slow!', 'eager, shouting'],
  ] },
  home: { less: true, lines: [
    ['chHome1', 'awacs', 'She is in pieces, Ember One. Bring her home anyway.', 'relieved, tired'],
    ['chHome2', 'wing', 'She is still flying. I have no idea how, but she is.', 'laughing with relief'],
  ] },
  quiet: { lines: [
    ['chQuiet1', 'awacs', 'Scope is clean, Ember One. Take a breath.', 'soft'],
    ['chQuiet2', 'wing', 'It is quiet. I always forget how quiet it gets.', 'thoughtful'],
  ] },
  mach: { lines: [
    ['chMach1', 'awacs', 'There goes every window on the coast. Nicely done.', 'deadpan'],
  ] },
  skim: { lines: [
    ['chSkim1', 'wing', 'Did you just touch that? You touched that.', 'not believing it'],
  ] },
  share: { lines: [
    ['chShare1', 'wing', 'That one was mine, by the way. Write it down.', 'proud'],
  ] },
  alone: { lines: [
    ['chAlone1', 'enemy', 'I am the only one left. I am getting out of here.', 'breaking'],
    ['chAlone2', 'enemy', 'This is not worth it. I am going home.', 'flat, giving up'],
  ] },
  escort: { less: true, lines: [
    ['chEscort1', 'drover', 'Drover One. It has gone very quiet in the back. Keep them off us.', 'steady, middle-aged'],
    ['chEscort2', 'drover', 'Whoever got that one, supper is on us.', 'delighted'],
    ['chEscort3', 'drover', 'We are slow, we are fat, and we are not turning round. Pressing on.', 'stubborn, fond of it'],
  ] },
  idle: { lines: [
    ['chIdle1', 'wing', 'Is anyone else hungry, or is it only me?', 'idle, honest'],
  ] },
};
