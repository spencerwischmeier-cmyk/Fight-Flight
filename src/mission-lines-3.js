// The radio of the third act, over the desert: key, who says it, the exact words, and how. Packs 31 to 40, one a mission, in their order (the number in the key is the pack its
// recordings are fetched in). a: Sundial; v: Evensong, who has come over to us and reads the Charter's radio, and says what they mean and not what they say; t: Tamarisk Lead, a
// woman of sixty who has flown the same aircraft for thirty years; q: the Quartermaster, the Charter's man here: polite, exact, counts everything; w: Ember Two; x: Ember Three.
// src/mission-act3.js puts them among the game's other lines (LINES in src/mission-lines.js). Write a line as it should be spoken: short, dry, nothing but the words.
const a = (text, how = 'calm, dry') => ({ who: 'awacs', text, how }), v = (text, how = 'tired, kind, dry') => ({ who: 'evensong', text, how }), t = (text, how = 'old, amused, unhurried') => ({ who: 'tamarisk', text, how }), q = (text, how = 'polite, exact, cold') => ({ who: 'quartermaster', text, how }), w = (text, how = 'easy, a little breathless') => ({ who: 'wing', text, how });
export const LINES_THREE = {
  // ---- 31: Landfall
  a31Brief1: a('The Charter pays for its fleets with oil, Ember One, and the oil goes out at Kettle Point.'),
  v31Brief2: v('Nine guns round one harbour. They have never been shot at before. They will be keen.'),
  a31Brief3: a('Clear the sky, then the guns. There may be somebody else out there. Try not to hit them.'),
  a31Go: a('Good morning, Ember One. Desert ahead, drones over it. Go and knock.'),
  v31Count: v('They are counting you on the radio. So far they make it one.'),
  q31One: q('One aircraft. Enter it under breakages, please.'),
  v31Two: v('Two more, on your right. Somebody has signed for them.'),
  a31Sky: a('The sky is ours. Now the guns, from the outside in.'),
  a31Who: a('Three aircraft, very low, very slow. Not ours. Not theirs either. Hold your fire.', 'puzzled'),
  t31Hello: t('Good morning! Tamarisk, out of the inland. We heard a noise. Is this a private party?'),
  t31Lamps: t('Lamps on, children. Let them see us. They have never hit anything they could see.', 'cheerful, calling to her own'),
  w31Mad: w('She has her landing lights on. Over nine guns. In that.', 'disbelieving'),
  a31Guns: a('Kettle Point has gone quiet. Somebody down there is waving a shirt.'),
  v31Five: v('Five from the Saltglass. The voice that sent them asked for receipts.'),
  t31Stay: t('We will stay and watch. My aircraft is older than you are, dear. She does not like to be hurried.'),
  q31Six: q('That is eleven. I had allowed for four.', 'displeased, very polite'),
  a31Shore: a('That is the shore. Well flown, Ember One. And you, whoever you are.'),
  t31Name: t('Tamarisk Lead. They are our wells they are selling, you see. We would like them back.', 'plain, no joke in it'),
  a31Home: a('She says there is tea at Fort Tamar. I have put it in the log.'),
  a31Win: a('We have a harbour, and three friends with one good engine between them. Sleep, Ember One.'),
  // ---- 32: Ninewells
  a32Brief1: a('Ninewells. Nine derricks, and guns between them. We want the guns gone and the derricks not.'),
  t32Brief2: t('My grandmother dug the first one looking for water. She was very cross.'),
  v32Brief3: v('Their orders for losing the field are in a sealed envelope. I do not like the envelope.'),
  a32Go: a('Noon, and nowhere to hide. Mind the derricks, Ember One. They are not ours to break.'),
  t32Mine: t('The one on the left is Agnes. If you hit Agnes I shall be told about it.'),
  q32Loss: q('Three positions lost. The wells remain an asset. For the present.'),
  v32Off: v('He has opened the envelope. The field is to be written off. He means burnt.', 'quiet, urgent'),
  q32Burn: q('If they are not ours, they are nobody\'s. Send the lorries round. Two at a time, please.'),
  a32Lorries: a('Lorries, making for the wells. Stop them on the way, not when they get there.'),
  a32Fired: a('That one was their own charge. One well gone.', 'flat'),
  t32One: t('Oh. That was Agnes.', 'small, after a pause'),
  t32Two: t('Another one. We did ask, dear.', 'quiet'),
  t32Three: t('Please. There are not so many of them.', 'no joke left'),
  v32Count: v('He is asking for a list of what is still standing. He is not going to enjoy it.'),
  a32Stopped: a('That was the last lorry. Leave the drivers. They are walking home, and it is a long way.'),
  t32Count: t('Tamarisk, overhead. We have come to count. Do not mind us.'),
  v32Hunt: v('Fighters for the three old ones. He wants something back for his money.'),
  t32Hit: t('Something fell off. No, it is all right. We have been meaning to take that off.', 'unbothered'),
  t32Down: t('One of mine is down. He is waving. He is telling me it was the engine.', 'dry relief'),
  t32Nine: t('Nine. All nine! Nobody told me you were careful.', 'delighted'),
  t32Tally: t('We have counted twice. It will do. A burnt well is only a well with a bad temper.', 'warm'),
  a32Win: a('Ninewells is under new management, Ember One. The old management.'),
};
export const CLOSING_THREE = [];
