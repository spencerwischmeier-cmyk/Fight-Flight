// What the pilots say between the things that matter (src/chatter.js decides when). A line is heard only once it has
// been recorded: its key is then in VOICE (src/sounds.js). Until then it stays unsaid.
//   topic: { less: true when it is also said with the radio set to "Less", lines: [[key, who, the exact words, tone]] }
// who: 'awacs' Sundial, 'wing' Ember Two (said only while he flies with you), 'enemy' an enemy pilot, 'drover' Drover One.
export const CHATTER = {
  first: { lines: [
    ['chFirst1', 'awacs', 'First one\'s down. That got their attention.', 'level, a little pleased'],
    ['chFirst2', 'wing', 'One down already? Leave some for me.', 'dry, smiling'],
    ['chFirst3', 'enemy', 'We just lost one! Where\'d that come from?', 'startled, quick'],
  ] },
  three: { less: true, lines: [
    ['chThree1', 'awacs', 'That\'s three, Ember One. You\'re clearing my board faster than I can read it.', 'impressed, trying not to show it'],
    ['chThree2', 'wing', 'Three in a row. Now you\'re just showing off.', 'teasing'],
    ['chThree3', 'enemy', 'Three of ours, just like that. Who\'s flying that thing?', 'fear held down'],
  ] },
  streak: { lines: [
    ['chStreak1', 'awacs', 'Five down and not a scratch on you. Keep it that way.', 'warm, quiet'],
    ['chStreak2', 'enemy', 'Nobody can touch him. Nobody!', 'close to panic'],
  ] },
  light: { less: true, lines: [
    ['chLight1', 'awacs', 'You\'re running low, Ember One. Make the last few count.', 'calm warning'],
    ['chLight2', 'wing', 'You\'re nearly out of missiles. The gun still works, you know.', 'dry'],
  ] },
  dry: { less: true, lines: [
    ['chDry1', 'awacs', 'That was your last missile. It\'s just the gun now, so get in close.', 'brisk'],
  ] },
  chase: { lines: [
    ['chChase1', 'awacs', 'He\'s a stubborn one. Stay on him. He\'s got to slip up sometime.', 'patient, low'],
    ['chChase2', 'wing', 'That one can fly. I almost feel bad for him.', 'admiring'],
    ['chChase3', 'enemy', 'I can\'t shake him! He\'s still there!', 'out of breath, turning hard'],
  ] },
  near: { lines: [
    ['chNear1', 'wing', 'I saw that one go past your canopy. Breathe, Ember One.', 'shaken, then kind'],
    ['chNear2', 'awacs', 'That was close enough to read the writing on it.', 'letting out a breath'],
  ] },
  low: { lines: [
    ['chLow1', 'awacs', 'Ember One, I can barely see you down there. How low are you?', 'uneasy'],
    ['chLow2', 'wing', 'You\'re leaving a wake, Ember One. That\'s for boats.', 'amused'],
    ['chLow3', 'enemy', 'Where\'d he go? He was right there, on the water!', 'searching, sharp'],
  ] },
  gorge: { lines: [
    ['chGorge1', 'awacs', 'You\'re in the gorge? Nobody told me we were doing that today.', 'flat disbelief'],
    ['chGorge2', 'wing', 'I\'ll wait up here, where there\'s room for two.', 'cheerful, not moving'],
    ['chGorge3', 'awacs', 'It\'s narrow, and it gets narrower. Mind your wings.', 'quiet, careful'],
  ] },
  storm: { lines: [
    ['chStorm1', 'awacs', 'The weather\'s closing in. I\'ve got more lightning than aircraft on this scope.', 'raised a little over static'],
    ['chStorm2', 'wing', 'I can\'t see a thing in this. Keep talking to me.', 'tense'],
  ] },
  hurt: { less: true, lines: [
    ['chHurt1', 'awacs', 'You\'re trailing smoke, Ember One. Nobody\'d blame you for coming home.', 'gentle, serious'],
    ['chHurt2', 'wing', 'I can see daylight through that wing. Go easy on her.', 'worried'],
  ] },
  blood: { lines: [
    ['chBlood1', 'enemy', 'He\'s smoking! Finish him while he\'s slow!', 'eager, shouting'],
  ] },
  home: { less: true, lines: [
    ['chHome1', 'awacs', 'She\'s in pieces, Ember One. Bring her home anyway.', 'relieved, tired'],
    ['chHome2', 'wing', 'She\'s still flying. I\'ve got no idea how, but she is.', 'laughing with relief'],
  ] },
  quiet: { lines: [
    ['chQuiet1', 'awacs', 'Scope is clean, Ember One. Take a breath.', 'soft'],
    ['chQuiet2', 'wing', 'It\'s quiet. I always forget how quiet it gets.', 'thoughtful'],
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
    ['chAlone1', 'enemy', 'I\'m the only one left. I\'m getting out of here.', 'breaking'],
    ['chAlone2', 'enemy', 'This isn\'t worth it. I\'m going home.', 'flat, giving up'],
  ] },
  escort: { less: true, lines: [
    ['chEscort1', 'drover', 'Drover One. It\'s gotten real quiet in the back. Keep them off us.', 'steady, middle-aged'],
    ['chEscort2', 'drover', 'Whoever got that one, dinner\'s on us.', 'delighted'],
    ['chEscort3', 'drover', 'We\'re slow, we\'re fat, and we\'re not turning around. Pushing on.', 'stubborn, fond of it'],
  ] },
  idle: { lines: [
    ['chIdle1', 'wing', 'Is anybody else hungry, or is it just me?', 'idle, honest'],
  ] },
};
