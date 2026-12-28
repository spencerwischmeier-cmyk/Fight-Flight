// Every radio line the missions speak that is theirs alone: its key, who says it, and the exact words.
//
// src/missions.js says a line with game.sound.say(key, { who, text }): a line with a recording plays (and shows its
// words); one without is shown as words on screen until it has been recorded. Recordings are made from the words
// here, so write a line the way it should be spoken: short, clear, nothing but the words.
//   who: 'awacs' is Sundial, the radar controller; 'enemy' is an enemy pilot; 'drover' is the captain of the lead
//   transport in Mission 8 (his name and his radio's sound are in src/audio.js); 'evensong' is the enemy's own
//   controller, from Mission 11 on.
// The missions also use lines that were recorded before these (mWin, mLose, mLeak, mHalf, eAce ...): their words
// are in src/sounds.js and their keys are listed in RECORDED below.

export const LINES = {
  // ---- recorded in round 2: the keys and the words must stay exactly as they are
  mScouts: { who: 'awacs', text: 'Two scouts ahead of the main flight. Take them first.' },
  mRaiders: { who: 'awacs', text: 'Four raiders inbound, in pairs. Do not let them through.' },
  mLeader: { who: 'awacs', text: 'Their leader is coming in with an escort. He is tougher than the rest.' },
  mHold: { who: 'awacs', text: 'Relief flight is three minutes out. Hold the sky until then.' },       // (Mission 5 opens with it)
  mRelief: { who: 'awacs', text: 'Relief flight is on station. Well held, Ember.' },
  mSweep: { who: 'awacs', text: 'Twelve kills before the light goes. The clock is running.' },
  mRearm: { who: 'awacs', text: 'You are re-armed. Stand by for the next group.' },
  // ---- recorded in rounds 1 and 3 and first used by Mission 6: the same rule
  mSites: { who: 'awacs', text: 'Guns and missile sites on the islands, Ember One. Stay low on the way in.' },
  mGround: { who: 'awacs', text: 'Ground fire ahead. Stay unpredictable.' },
  mTargets: { who: 'awacs', text: 'Targets on the island. Take them out.' },

  // ---- Mission 1, Last Light
  m1Brief1: { who: 'awacs', text: 'Ember One, Sundial. Raiders are crossing Sable Reach under the last of the light.' },
  m1Brief2: { who: 'awacs', text: 'Two scout drones lead. Four raiders follow in pairs, then their leader with an escort. Take them in that order.' },
  w1Home: { who: 'wing', text: 'Two and Three are out of fuel, Ember One. It is all yours. Pretty evening for it.' },
  a2Field: { who: 'awacs', text: 'Harrow is firing, Ember One. They can see them from the runway. It should not have to come to that.' },
  m1Second: { who: 'awacs', text: 'Second pair, coming in from your right.' },

  // ---- Mission 2, Harrow Watch
  m2Brief1: { who: 'awacs', text: 'Sundial to Ember One. Heavy bombers are heading for our base on Harrow, in three waves.' },
  m2Brief2: { who: 'awacs', text: 'They do not shoot back, but their escorts do. Every bomber that reaches the island is a hit on the base.' },
  m2Start: { who: 'awacs', text: 'Bombers ahead of you, heading for Harrow. Run them down.' },
  m2Armour: { who: 'awacs', text: 'Their armour is thick. Keep hitting until they come apart.' },
  m2Second: { who: 'awacs', text: 'Second wave, three bombers, on a new heading. Get between them and the island.' },
  m2Third: { who: 'awacs', text: 'Last wave. An ace is flying escort. Bombers first, Ember One.' },
  m2Last: { who: 'awacs', text: 'One more through and we lose the base. Stop them.' },

  // ---- Mission 3, Wasp Season
  m3Brief1: { who: 'awacs', text: 'Ember One, Sundial. A drone swarm is forming up over Lantern Atoll.' },
  m3Brief2: { who: 'awacs', text: 'They are small and weak, but there are a lot of them. Twenty-four kills in seven minutes. Their ace comes in with the last group.' },
  m3Start: { who: 'awacs', text: 'Twenty-four kills, seven minutes. Do not chase one for long.' },
  m3More: { who: 'awacs', text: 'More of them, with fighters mixed in. Keep counting.' },
  rvMagpieTwo: { who: 'magpie', text: 'One for sorrow, two for joy! Which of us is it, Ember One?' },
  rvMagpieTin: { who: 'magpie', text: 'Ha! That one was mostly tin. I had a lamp in it and everything.' },
  rvTollgateGate: { who: 'tollgate', text: 'Come along, then. Mind the gate. It bites.' },
  rvTollgateSunk: { who: 'tollgate', text: 'My gatehouse. There was a kettle on in there.' },
  a3Twelve: { who: 'awacs', text: 'Twelve left, Ember One. Somebody is coming to see what you have done with the others.' },
  a3Blind: { who: 'awacs', text: 'He was flying them, Ember One. All of them. They do not know where they are. Quickly, now.' },
  m3Ace: { who: 'awacs', text: 'Their ace is leading the last group in. Watch your tail.' },

  // ---- Mission 4, Salt Road (written in round 3: waiting for a recording)
  m4Brief1: { who: 'awacs', text: 'Ember One, Sundial. Two supply convoys are running for Kiln Head. Each has two cargo ships and a warship to guard them.' },
  m4Brief2: { who: 'awacs', text: 'Sink the cargo ships before they reach the island. The warships throw flak and missiles, so never fly straight at one.' },
  m4Brief3: { who: 'awacs', text: 'Cinder rockets are the weapon for ships. One full burst from close in sinks a cargo ship.' },
  m4Rockets: { who: 'awacs', text: 'Rockets sink ships fastest. Missiles will do it too, four to a cargo ship.' },
  a4Powder: { who: 'awacs', text: 'The middle one rides low, and the others keep their distance. That is ammunition. Do not be near it when it goes.' },
  a4Clear: { who: 'awacs', text: 'It is going! Get clear, get clear!' },
  a4Boom: { who: 'awacs', text: 'I felt that through the floor. I am four hundred kilometres away.' },
  m4Second: { who: 'awacs', text: 'Second convoy, further round the island, with fighters above it.' },
  m4Leak: { who: 'awacs', text: 'A cargo ship has reached the island.' },
  m4Last: { who: 'awacs', text: 'One more ship through and we have lost this one. Sink them.' },
  m4Win: { who: 'awacs', text: 'That is the last of the cargo ships. Good shooting, Ember One.' },

  // ---- Mission 5, Midnight Hold (written in round 3: waiting for a recording)
  m5Brief1: { who: 'awacs', text: 'Ember One, Sundial. They are coming for the base on Harrow tonight, from every side.' },
  m5Brief2: { who: 'awacs', text: 'The relief flight needs three minutes to reach you. Hold the sky over the base until it does. Their ace will come late.' },
  m5Waves: { who: 'awacs', text: 'Drones, coming in low from the sea. Stay over the base.' },
  d5Call: { who: 'drover', text: 'Harrow, this is Drover One. I have one engine on fire, and no wheels, and I would quite like to land. Are you busy?' },
  a5Drover: { who: 'awacs', text: 'Ember One, that light over the sea is ours. Two of theirs have seen it too. Keep them off him.' },
  d5Down: { who: 'drover', text: 'We are down. I would not call it a landing. But we are down. Thank you, Ember One.' },
  a5Lost: { who: 'awacs', text: 'Drover One is in the water. They are all out of it, I can see the raft. Keep holding, Ember One.' },
  m5Dark: { who: 'awacs', text: 'It is dark out there. Trust your display, not your eyes.' },

  // ---- Mission 6, Cold Morning (written in round 4: waiting for a recording)
  m6Brief1: { who: 'awacs', text: 'Ember One, Sundial. They have built a strike post on Stonewake: guns, missile sites and a fuel dump.' },
  m6Brief2: { who: 'awacs', text: 'Go in at first light. Knock out the radar on the summit first, then destroy everything else.' },
  m6Radar: { who: 'awacs', text: 'The radar is down. Their missile sites are slower without it.' },
  m6Fuel: { who: 'awacs', text: 'Hit the fuel tanks. They will take the gun beside them too.' },
  a6Rail: { who: 'awacs', text: 'Ember One, something is standing up on the south slope, and it is no tent pole. Burn it before it goes.' },
  a6Burnt: { who: 'awacs', text: 'I saw that from here. So did everybody, I should think.' },
  a6Away: { who: 'awacs', text: 'It is up! Low over the sea, for Harrow. Catch it if you can.' },
  a6Caught: { who: 'awacs', text: 'That was Harrow saying thank you. They were under the tables.' },
  a6Gone: { who: 'awacs', text: 'Harrow got it, at the third try. Leave it to them, and finish your own.' },
  m6Win: { who: 'awacs', text: 'Every target is burning. Stonewake is out of the fight.' },

  // ---- Mission 7, Long Shadows (written in round 4: waiting for a recording)
  m7Brief1: { who: 'awacs', text: 'Ember One, Sundial. Thorn flight is in the air. They are the best the enemy has, and they are asking for you.' },
  m7Brief2: { who: 'awacs', text: 'Three aces will come one at a time, then their leader with two wingmen. Beat them and this is over.' },
  m7Half: { who: 'awacs', text: 'Three aces down. You are re-armed. Their leader is next.' },
  m7Win: { who: 'awacs', text: 'Thorn flight is finished. It is over, Ember One. Come home.' },
  e7Leader: { who: 'enemy', text: 'Ember One. I have waited a long time for this.' },
  a7Cold: { who: 'awacs', text: 'That is their leader, on his own, and his guns are cold. I think he wants to look at you. Let him.' },
  a7Two: { who: 'awacs', text: 'And there are the other two, behind you. He did not come alone after all.' },
  e7Bow: { who: 'enemy', text: 'Good hands. Now, then. Shall we?' },
  e7Shot: { who: 'enemy', text: 'No manners, then. As you like.' },
  // ---- friends that are seen (written in round 6: waiting for a recording)
  m5Sight: { who: 'awacs', text: 'Relief flight is in sight, Ember One. Hold on a little longer.' },
  m7Alone: { who: 'awacs', text: 'Your wingmen are out of missiles and heading home. The rest are yours, Ember One.' },
  m4Pair: { who: 'awacs', text: 'Ember One, a friendly pair is going in on the convoy ahead of you. The warship is on them.' },
  m4PairHome: { who: 'awacs', text: 'The pair is out of missiles and heading home. The rest of the convoy is yours.' },

  // ---- Mission 8, Slow Freight (written in round 9: waiting for a recording)
  m8Brief3: { who: 'awacs', text: 'Their fighters keep coming, and no airfield of theirs is in reach. Now three unarmed transports have to cross to Harrow.' },
  m8Brief2: { who: 'awacs', text: 'Flights will come at them from every side. Read your radar, choose which to meet, and meet it early.' },
  m8Both: { who: 'awacs', text: 'Two flights at once, one from each side. Pick one and be quick.' },
  m8Lost: { who: 'awacs', text: 'We have lost a transport. Stay close to the others.' },
  m8Win: { who: 'awacs', text: 'The transports are over Harrow. Every crew aboard owes you one, Ember One.' },

  d8Hello: { who: 'drover', text: 'Ember One, Drover One. Three of us, loaded to the doors and not a gun between us. Good to see you.' },
  d8Engine: { who: 'drover', text: 'Two has lost an engine. He is dropping back, and I cannot wait for him. Ember One, he is yours.' },
  d8Load: { who: 'drover', text: 'There goes his load. Harrow, those were your tractors. We are sorry about the tractors.' },
  d8Back: { who: 'drover', text: 'Two is back in the line, and lighter for it. Thank you, Ember One. He says so too.' },
  d8Third: { who: 'drover', text: 'That is a third of the way. Keep them off us, Ember One.' },
  d8Fire: { who: 'drover', text: 'They are shooting at us, Ember One. We could use you over here.' },
  d8Hit: { who: 'drover', text: 'We are hit. Still flying, but I would not like another.' },
  d8See: { who: 'drover', text: 'I can see Harrow from here. Nearly there.' },
  e8Go: { who: 'enemy', text: 'There they are. Take the transports first.' },
  e8Ace: { who: 'enemy', text: 'Leave the transports to the others. Ember One is mine.' },

  // ---- Mission 9, Low Tide (written in round 9: waiting for a recording)
  m9Brief3: { who: 'awacs', text: 'There is fuel in a cove behind Kiln Head, Ember One, more than any airfield could burn. Something big drinks there. Burn it.' },
  m9Brief2: { who: 'awacs', text: 'Stay under one hundred and fifty metres and out of their beams, and they will never know you were there.' },
  m9Seen: { who: 'awacs', text: 'They have seen you. Get low and keep moving.' },
  m9Out: { who: 'awacs', text: 'The fuel is burning. Everything on that island is awake now. Get out, and stay low.' },
  m9Start: { who: 'awacs', text: 'You are off their screens. Keep it that way.' },
  m9Beam: { who: 'awacs', text: 'You are in a radar beam. Get clear before they are sure of you.' },
  m9High: { who: 'awacs', text: 'You are too high, Ember One. Get down.' },
  d9Lamp: { who: 'drover', text: 'That lamp on the water is my second pilot, Ember One. He drew the short straw. Fly right over him and you are through.' },
  d9Over: { who: 'drover', text: 'He says thank you for the spray. He says other things as well.' },
  m9Gap: { who: 'awacs', text: 'Two radar platforms ahead, one on each side. Fly between them.' },
  m9Cove: { who: 'awacs', text: 'Kiln Head is in front of you. The fuel is in the cove on the south side.' },
  e9Where: { who: 'enemy', text: 'Something just went by, low on the water. Did anyone see it?' },
  e9Fuel: { who: 'enemy', text: 'The fuel is gone! Where did he come from?' },
  e9After: { who: 'enemy', text: 'There he is, down on the water. Get after him!' },
  m9Ghost: { who: 'awacs', text: 'You are clear, and not one radar found you. Beautiful flying, Ember One.' },
  m9Win: { who: 'awacs', text: 'You are clear, Ember One. They will not be going anywhere for a while.' },

  // ---- Mission 10, Nightwharf (written in round 10: waiting for a recording). What is said of the ship itself, and by
  // its captain, is in src/fortress.js (FORTRESS_LINES, recorded).
  m10Brief1: { who: 'awacs', text: 'Now we know where their fighters come from. Not an airfield, Ember One. A ship. It flies, and it is inside that storm.' },
  m10Brief2: { who: 'awacs', text: 'Find it, take its guns, take its engines, and put it in the sea. Ember Two goes with you. After this one, we can all go home.' },
  m10Echo: { who: 'awacs', text: 'I have an echo in that cloud. It comes and goes. Fly to the mark, and watch the lightning.' },
  m10Flash: { who: 'awacs', text: 'There, in the lightning! Did you see the size of it?' },
  m10Guns: { who: 'awacs', text: 'Guns and launchers first, Ember One. Then we can live near it.' },
  m10Engines: { who: 'awacs', text: 'Now its engines. Three gone, and it cannot hold itself up.' },
  m10Sink: { who: 'awacs', text: 'It is going down into the storm. Stay with it, Ember One. Do not let it get away in there.' },
  e10Down: { who: 'enemy', text: 'Take us down into the weather. Let him follow, if he dares.' },
  a10Glow: { who: 'awacs', text: 'There is blue fire on its masts, Ember One. The storm has found it.' },          // (the strike: src/mission-struck.js)
  a10Dark: { who: 'awacs', text: 'It has been struck! Every lamp on it is out, and its guns are dead. Go in, now, go in!' },
  a10Back: { who: 'awacs', text: 'Its lamps are coming back. So are the guns. Watch yourself.' },
  d10Home: { who: 'drover', text: 'Morning, Ember One. A good many of us are only here because of you. We thought somebody should come and fetch you.' },
  m10Light: { who: 'awacs', text: 'Would you look at that. The storm is breaking up.' },
  m10Home: { who: 'awacs', text: 'Come home, Ember One. Fly toward the light. We have left the runway clear for you.' },
  m10Win: { who: 'awacs', text: 'Harrow has you in sight, Ember One. There are a lot of people standing on that runway.' },
  w10Two: { who: 'wing', text: 'Ember Two, on your wing. I would not miss this for anything.' },
  w10Dry: { who: 'wing', text: 'That is me out of missiles. Finish it for both of us, Ember One.' },
  w10Home: { who: 'wing', text: 'Nobody at home is going to believe a word of this.' },

  // ---- the jammer in Cold Morning and the gunship in Slow Freight (written in round 11: waiting for a recording)
  m6Jam: { who: 'awacs', text: 'There is a jammer with them. You will not get a lock near it, Ember One. Take the jammer first.' },
  m8Gunship: { who: 'awacs', text: 'Gunship, low, dead ahead of the transports. Get above it: straight above, its guns cannot reach you.' },

  // ---- the extra mission, Needle's Eye (written in round 11: waiting for a recording)
  m11Brief1: { who: 'awacs', text: 'There is one yard of theirs we never found, Ember One. Now we have. Cleftmoor: up the gorge, behind the waterfall.' },
  m11Brief2: { who: 'awacs', text: 'Go in below the rim, and under the arch. Wreck what you find at the falls, then leave by the south arm.' },
  m11In: { who: 'awacs', text: 'You are going in. Stay below the rim, and I will be talking to a mountain. Good luck.' },
  m11High: { who: 'awacs', text: 'I can see you, Ember One, so they can too. Get back down in the gorge.' },
  m11Falls: { who: 'awacs', text: 'Left at the fork. It is a dead end: hit them, and pull up hard.' },
  m11Out: { who: 'awacs', text: 'South arm, Ember One, and do not stop to look!' },
  e11After: { who: 'enemy', text: 'He is in the gorge! Get in behind him, he has nowhere to turn!' },
  m11Win: { who: 'awacs', text: 'Open water. Nobody has ever flown that, Ember One. I had my eyes shut for half of it.' },
  // ---- Long Arms (src/mission-longarms.js). Not recorded yet.
  m12Brief1: { who: 'awacs', text: 'A boat got out of that yard before you did, Ember One. The Hollowtide. She is a submarine, and her missiles have wings.' },
  m12Brief2: { who: 'awacs', text: 'She is off Harrow Quay. Catch the missiles from behind before they reach the town. Then the boat, when she comes up to fire.' },
  m12Leak: { who: 'awacs', text: 'One got through. There is smoke over the quay.' },
  m12Boat: { who: 'awacs', text: 'That is all of them. Now the boat herself. She has to come up to fire again.' },
  m12Win: { who: 'awacs', text: 'They are out on the quay, waving. I told them which way you would come in.' },
  // ---- Heavy Weather (src/mission-ironwake.js). Not recorded yet.
  m13Brief1: { who: 'awacs', text: 'One ship left, Ember One. The Ironwake. She has waited for a storm, and now she has one, and she is coming here.' },
  m13Brief2: { who: 'awacs', text: 'The storm is yours too: her radar cannot see through cloud. Come down on top of her, and choose what you break first.' },
  m13Storm: { who: 'awacs', text: 'The weather is turning. Get up in the cloud and let it cover you.' },
  w13Two: { who: 'wing', text: 'I see a gap in her guns. Ember Two, coming in.' },
  m13Stop: { who: 'awacs', text: 'Her escorts have stopped to pick up her people. Let them. Come home, Ember One.' },
  m13Light: { who: 'awacs', text: 'The rain is going. Look to your left when you can. You will want to remember that one.' },
  m13Win: { who: 'awacs', text: 'That was the last of them, Ember One. The sea is empty, and it is only weather now.' },

  // ---- Hard Frost (src/mission-hardfrost.js), written in round 13. Not recorded yet. Flint and Tinder are two new voices.
  m14Brief1: { who: 'awacs', text: 'Somebody always knew where we were, Ember One. Now I know who. Farwatch: two radar domes on a shelf over the ice, at Hoarfell.' },
  m14Brief2: { who: 'awacs', text: 'The Morrow has carried you as far north as she dares. Go in low, up the Long Sound, before it gets light. Put out both eyes.' },
  m14Go: { who: 'awacs', text: 'You are off the deck. It is dark, it is cold, and nobody knows you are here. Let us keep it that way.' },
  m14Helis: { who: 'awacs', text: 'Helicopters over the ice, Ember One. They are only looking out of the window. Be quick.' },
  m14Seen: { who: 'awacs', text: 'They have you. The whole shelf is awake!' },
  m14High: { who: 'awacs', text: 'You are too high, Ember One. Get back down between the walls.' },
  m14Station: { who: 'awacs', text: 'Farwatch is behind the next headland. Two white domes on a shelf. You cannot miss them, and please do not.' },
  m14Out: { who: 'awacs', text: 'Now go out over the glacier, Ember One. It is the short way home, and the pretty one.' },
  m14Pair: { who: 'awacs', text: 'Two contacts over the ice, very high, very still. They were not sent, Ember One. They have been waiting.' },
  e14Hello: { who: 'flint', text: 'There he is, Tinder. Right under the smoke, where I said he would be.' },
  e14Answer: { who: 'tinder', text: 'I see him. You dance, I will come in from the side.' },
  e14Left: { who: 'tinder', text: 'From his left, Flint. Keep his eyes on you.' },
  e14Right: { who: 'tinder', text: 'From his right, Flint. Keep his eyes on you.' },
  e14Turn: { who: 'flint', text: 'My turn. Hold him there, Tinder.' },
  e14Yours: { who: 'flint', text: 'He has turned on me. Take him, Tinder.' },
  e14Mine: { who: 'tinder', text: 'He is on me! Flint, now!' },
  e14Fury: { who: 'tinder', text: 'Flint? Flint! You do not get to leave this ice.' },
  e14Cold: { who: 'flint', text: 'So. Only the two of us, then. Take your time, Ember One. I shall.' },
  m14Quiet: { who: 'awacs', text: 'It has gone very quiet up there. Turn for home, Ember One, and look at that sky.' },
  m14Home: { who: 'awacs', text: 'The Morrow is turning into the wind for you. Bring it home.' },
  m14Win: { who: 'awacs', text: 'The Morrow has you in sight. They have left the deck lights on, and the kettle.' },

  // ---- the second act (written in round 20: waiting for a recording). Evensong is a new voice: the enemy's own controller, an old woman's: tired, dry and kind.
  // (their keys count from 21, so that each mission's lines are a pack of their own and not one with an extra's: packOf in src/sound-store.js)
  // ---- Mission 11, Long Swell (src/mission-swell.js)
  m15Brief1: { who: 'awacs', text: 'The yard under the falls built four more hulls, Ember One. We took them for ferries. They are not ferries.' },
  m15Brief2: { who: 'awacs', text: 'They ride on the air under their own wings, five metres up, at five hundred and seventy. And they are running for the Morrow.' },
  m15Brief3: { who: 'awacs', text: 'You cannot lock them from high up. Come down to the water, and meet them head on if you can. Their guns do not reach in front.' },
  m15Go: { who: 'awacs', text: 'There is the first, right in the sun. It looks like weather. It is not weather.' },
  m15Astern: { who: 'awacs', text: 'It is rolling charges off the stern! Do not sit behind it.' },
  m15One: { who: 'awacs', text: 'That is one. It went over like a door in the wind. The next two have split up.' },
  m15Two: { who: 'awacs', text: 'One to the left, one to the right, both for the ship. Pick one, and be quick about it.' },
  m15Through: { who: 'awacs', text: 'One is through. The Morrow is hit. She says nothing at all, which is worse.' },
  m15Last: { who: 'awacs', text: 'The last one is not running, Ember One. It is looking for you.' },
  m15Run: { who: 'awacs', text: 'It has had enough of you. It is going for the ship. Stop it!' },
  m15Done: { who: 'awacs', text: 'That is all four. Look at that. The sea is putting itself back.' },
  m15Home: { who: 'awacs', text: 'Come up out of the spray, Ember One, and come home. The Morrow says you will want a towel.' },
  m15Win: { who: 'awacs', text: 'Nothing left on that slip, and nothing left off it. I think that is the yard done. I have said that before.' },
  a21Fleet: { who: 'awacs', text: 'We all went home, Ember One. Nobody told the rest of their fleet. It went north into the ice, and now it is steering for the Morrow.' },
  a21Brief2: { who: 'awacs', text: 'Three tenders send up their aircraft, a flight at a time, for as long as they float. The Morrow can take a few hits. Not many.' },
  a21Brief3: { who: 'awacs', text: 'Stay and meet the flights, or go and sink the tenders. I cannot choose that for you.' },
  a21Go: { who: 'awacs', text: 'You are off the deck. Their first flight is half way here already. The tenders are sixteen kilometres behind it.' },
  w21Stay: { who: 'wing', text: 'Two and Three will stay over the ship. Go where you will do the most harm.' },
  v21All: { who: 'evensong', text: 'All flights, this is Evensong. The carrier is the only thing out there that matters. Please do not die for anything else.' },
  a21More: { who: 'awacs', text: 'Another flight is up from the tenders. Same road, same ship.' },
  a21Hit: { who: 'awacs', text: 'The Morrow is hit. She says it is only paint. She would say that.' },
  a21Hit2: { who: 'awacs', text: 'She is hit again, Ember One. She has stopped making jokes.' },
  a21Last: { who: 'awacs', text: 'The Morrow cannot take another one. Whatever you are doing, do it faster.' },
  a21All: { who: 'awacs', text: 'That is the last of the tenders. Nothing more is coming up off that water.' },
  v21Home: { who: 'evensong', text: 'All three decks are gone. Anybody who can still hear me, turn for home. I will find you one.' },
  a21Three: { who: 'awacs', text: 'They are going, Ember One. They are really going. All but three. Ember Two, behind you!' },
  w21Hit: { who: 'wing', text: 'That was the wing. That was most of the wing. Ember Two is getting out.' },
  a21Down: { who: 'awacs', text: 'I have a parachute, going down among the icebergs. Now the mist has it. Somebody write down the time.' },
  a21Quiet: { who: 'awacs', text: 'Sky clear. Three is going low to look, until the fuel runs out.' },
  a21Home: { who: 'awacs', text: 'Come back to the ship. You are no use to anybody in the water with empty tanks.' },
  a21Win: { who: 'awacs', text: 'The Morrow is still afloat, and so are you. Drink something hot, Ember One. We are going back out.' },

  // ---- Mission 12, Small Light (src/mission-light.js)
  a22Ice: { who: 'awacs', text: 'Ember Two is in the water among the icebergs, with a beacon, one small light, and no patience. The mist has come in on top.' },
  d22Brief2: { who: 'drover', text: 'Drover One here. They have put floats on the old lady. Find me the light, and I will set her down beside it.' },
  d22Brief3: { who: 'drover', text: 'I will sit there for a minute like a duck, Ember One. Keep everybody off me.' },
  a22Go: { who: 'awacs', text: 'The beacon is faint. It comes faster as you turn toward it. You will see nothing at all until you are nearly on top of it.' },
  a22Two: { who: 'awacs', text: 'Two helicopters, off one of their ships, listening to the same beacon. Be there first, Ember One.' },
  w22Near: { who: 'wing', text: 'I can hear an engine. Please be one of ours.' },
  w22Found: { who: 'wing', text: 'There! Left a bit. No, the other left. That is my flare, Ember One. That is me!' },
  d22Fire: { who: 'drover', text: 'Somebody is shooting at my floats, Ember One. I only have the two.' },
  d22Behind: { who: 'drover', text: 'They are behind us now, Ember One. This is as fast as she goes. This is all of it.' },
  d22In: { who: 'drover', text: 'I see your flare. Drover One is coming down. Nobody rock the water.' },
  v22Name: { who: 'evensong', text: 'Ember One, I am Evensong. I do for them what Sundial does for you. I told my flights to leave that raft. Not all of them listen.' },
  a22Voice: { who: 'awacs', text: 'I have listened to that voice for two years. It has never once talked back.' },
  d22Down: { who: 'drover', text: 'We are on the water. Hatch is open. Give us a minute.' },
  d22Boot: { who: 'drover', text: 'Somebody has hold of a boot.' },
  d22Aboard: { who: 'drover', text: 'Got you! Soaked through, and complaining. Hold on to something, we are going.' },
  d22Up: { who: 'drover', text: 'She is up. Oh, you lovely old thing. You lovely, heavy old thing.' },
  e22Ace: { who: 'enemy', text: 'Evensong does not give me orders. Nobody has given me orders since the Nightwharf.' },
  w22Tea: { who: 'wing', text: 'Ember Two, aboard and dry. I would like it noted that I never let go of the light.' },
  v22Courier: { who: 'evensong', text: 'Sundial. A courier leaves tomorrow, into the storm, with orders I want nobody to carry out. I can only tell you when.' },
  a22Think: { who: 'awacs', text: 'I heard that too, Ember One. Come home. I want to think about it.' },
  a22Win: { who: 'awacs', text: 'Everybody is back. I have counted twice. Good night, Ember One.' },

  // ---- Mission 13, Following Sea (src/mission-follow.js). 'courier' is another new voice: a pilot of nineteen, alone in the weather.
  a23Brief1: { who: 'awacs', text: "A courier leaves Kiln Head tonight with the Commodore's orders, and a storm to hide in. We want to know where it goes." },
  v23Brief2: { who: 'evensong', text: 'It flies alone, and it looks round. Keep well back. If it sees you it will turn for home, and I will have lied for nothing.' },
  a23Brief3: { who: 'awacs', text: 'So do not crowd it, do not lose it, and whatever you do, Ember One, do not shoot it.' },
  a23Off: { who: 'awacs', text: 'There it is, low on the water, going west. One small white light. Get in behind it, gently.' },
  a23Rules: { who: 'awacs', text: 'When its wings rock, it is looking round. Be in the cloud, or down on the water, or somewhere else.' },
  v23Boy: { who: 'evensong', text: 'The pilot is nineteen. There is only one thing he is good at, and you are watching it.' },
  a23Round: { who: 'awacs', text: 'It is going all the way round Hoarfell, close in under the cliffs. In this weather nobody would have looked.' },
  a23Two: { who: 'awacs', text: 'Two fighters are joining up with it. Stay well back, touch nothing, and let them get bored.' },
  c23Behind: { who: 'courier', text: 'Evensong, this is Courier. Is there somebody behind me?' },
  v23Nobody: { who: 'evensong', text: 'There is nobody behind you. Keep your eyes on the water.' },
  a23Lied: { who: 'awacs', text: 'Evensong. You just lied to one of your own.' },
  v23After: { who: 'evensong', text: 'I just looked after one of my own.' },
  a23Back: { who: 'awacs', text: 'It is turning round, Ember One. It is coming straight back at you. Down on the water, and let it go over.' },
  c23Look: { who: 'courier', text: 'I am only going back to look. I always go back to look.' },
  v23Fly: { who: 'evensong', text: 'You see? Only weather. Fly on.' },
  c23What: { who: 'courier', text: 'What was that? There was something there. There was!' },
  a23Again: { who: 'awacs', text: 'It saw you again. Any more of that and it will turn for home.' },
  a23Losing: { who: 'awacs', text: 'You are losing it. Catch up, Ember One, and then fall back again.' },
  a23There: { who: 'awacs', text: 'Lights. Ships at anchor, under that cliff, where every chart I have shows water and nothing else. I am drawing on the chart now.' },
  a23Polite: { who: 'awacs', text: 'They have seen you. All right, Ember One. You may stop being polite.' },
  a23Home: { who: 'awacs', text: 'Come home. The courier is down, and safe, and telling everybody what a quiet flight it was.' },
  a23Sound: { who: 'awacs', text: 'It is going up the Long Sound, right past the windows of Candle Bay. Mind the walls, Ember One.' },
  a23Found: { who: 'awacs', text: 'So that is where they live. Get some sleep, Ember One. We go there on the first black night, with the lights out.' },

  // ---- Mission 14, Lights Out (src/mission-raid.js). 'commodore' is one more new voice: old, quiet, used to being obeyed.
  a24Brief1: { who: 'awacs', text: 'That harbour again, Ember One, at night and from the sea. There are two new hulls on the slip. They must never float.' },
  v24Brief2: { who: 'evensong', text: 'There are six lamps, and gunners who can only hit what a lamp is on. The power house on the beach feeds four of them.' },
  a24Brief3: { who: 'awacs', text: 'Then Drover comes in for a passenger. Go in slow and dark. Your burner is a lamp too, Ember One.' },
  a24Go: { who: 'awacs', text: 'No lights, no burner, no talking. That last one is for me.' },
  v24Mind: { who: 'evensong', text: 'That is my harbour you are in, Ember One. Mind the cliff.' },
  a24Lit: { who: 'awacs', text: 'They have a light on you! Turn out of it!' },
  a24Dark: { who: 'awacs', text: 'There goes the power house. Four lamps out. Now the hulls, on the slip.' },
  a24Hulls: { who: 'awacs', text: 'Both hulls are burning. Whatever they were going to be, they are not.' },
  v24Found: { who: 'evensong', text: 'They have worked out who has been talking to you. I am on the mole, with a suitcase. And a cat.' },
  d24Fire: { who: 'drover', text: 'They are shooting at us, Ember One. The cat has noticed.' },
  d24In: { who: 'drover', text: 'Nobody said anything about a cat. Drover One, coming down.' },
  d24Down: { who: 'drover', text: 'On the water. I see one very small suitcase, and one very cross cat.' },
  d24Aboard: { who: 'drover', text: 'Both aboard. The cat has my seat. We are going.' },
  a24Hello: { who: 'awacs', text: 'Drover is up. Evensong, this is Sundial. Hello.' },
  v24Hello: { who: 'evensong', text: 'Hello, Sundial. I always thought you would sound older.' },
  c24Lost: { who: 'commodore', text: 'Evensong. You were the only one who ever answered me at night.' },
  a24Out: { who: 'awacs', text: 'You are clear of it, both of you. Now you may use the burner.' },
  a24Home: { who: 'awacs', text: 'The Morrow has put one light on for you. Only one. Do not be greedy.' },
  a24Win: { who: 'awacs', text: 'There is a cat in my operations room, Ember One. It is sitting on the chart. I am leaving it there.' },

  // ---- Mission 15, Evensong (src/mission-last.js). The rivals who come are those he has beaten, in their own voices.
  a25North: { who: 'awacs', text: 'This is all of it. The Commodore has put up everything that still flies, and it is coming for Candle Bay, because we are there.' },
  v25Brief2: { who: 'evensong', text: 'I know every one of those pilots by name. Give me a little time on the radio, and some of them will go home.' },
  a25Brief3: { who: 'awacs', text: 'So stop the bombers first. After that, nobody has to shoot at anybody who is leaving. Good luck.' },
  a25Go: { who: 'awacs', text: 'Four bombers, coming in off the sea. Everything else can wait.' },
  w25Two: { who: 'wing', text: 'Ember Two, on your wing. They lent me a dry one.' },
  v25Speak: { who: 'evensong', text: 'This is Evensong, for the last time. I said I would find you a home. It is wherever you came from. Go there.' },
  a25Look: { who: 'awacs', text: 'Look at your screen. Some of them are turning. Leave those alone, Ember One, and more will.' },
  v25Thanks: { who: 'evensong', text: 'Thank you, Tern Four. Thank you, Tern Five. Mind the wind on the way in.' },
  a25Scared: { who: 'awacs', text: 'They saw that. Nobody is turning now. Leave the ones who leave.' },
  v25Last: { who: 'evensong', text: 'That is the last of mine. What is left up there is his own guard, and they never did listen to me.' },
  r25Seven: { who: 'oldseven', text: 'That is a good aircraft you have there. I should know. On your left, Ember One.' },
  r25Magpie: { who: 'magpie', text: 'It seems my number is on your side of the sky today. Move over.' },
  r25Wren: { who: 'wren', text: 'I could hear the noise from Cleftmoor. Is there room for one more?' },
  r25Toll: { who: 'tollgate', text: 'The strait is closed today. I came to see who was making all that noise over it.' },
  a25All: { who: 'awacs', text: 'Every aircraft on the field is up there with you, Ember One. The cook asked for one too.' },
  c25In: { who: 'commodore', text: 'Ember One. You took my ship, my harbour, and the only voice I ever listened to. Come up here.' },
  a25Alone: { who: 'awacs', text: 'He wants you alone. Everybody else, stand back. That is an order.' },
  c25Half: { who: 'commodore', text: 'I had a harbour that could fly. Do you know what that was like, of a morning?' },
  v25Come: { who: 'evensong', text: 'It is over, old friend. Turn for home. I will find you one.' },
  c25Go: { who: 'commodore', text: 'Then read me the heading, Evensong. Slowly.' },
  a25His: { who: 'awacs', text: 'He is turning away. It is your shot, Ember One, if you want it.' },
  v25Gone: { who: 'evensong', text: 'He has gone off the edge of the screen. Thank you. I mean that.' },
  a25Shot: { who: 'awacs', text: 'He is down. That is the end of it, then.' },
  a25Empty: { who: 'awacs', text: 'Evensong says my screen is empty. I have told her that it is our screen. Come home, everybody.' },
  w25Home: { who: 'wing', text: 'Nobody is going to believe a word of this. Again.' },
  a25Deck: { who: 'awacs', text: 'The Morrow has all of you in sight. The kettle is on, and there is a cat on the deck. Mind the cat.' },

  // ---- Act two's five of round 33, all at Hoarfell (packs 26 to 30). Mission 13, White Silence
  a26Brief1: { who: 'awacs', text: 'Somebody up on the glacier hears every flight we make. Three listening posts, Ember One, under nets and a good deal of snow.' },
  v26Brief2: { who: 'evensong', text: 'They sit in the dark and listen, and they must not light a stove. They all light a stove. Look for the steam.' },
  a26Brief3: { who: 'awacs', text: 'Until those three are deaf, no one follows anyone anywhere. Go and find them. Fly quietly.' },
  a26Go: { who: 'awacs', text: 'There is nothing on my screen up there, and there never was. This one is for your eyes, Ember One.' },
  v26Breath: { who: 'evensong', text: 'Steam goes straight up. Snow goes with the wind. It took me a winter to see the difference.' },
  a26There: { who: 'awacs', text: 'The snow has come off it! There it is. Come round, and put it out.' },
  a26Heard: { who: 'awacs', text: 'They heard that, Ember One. So did I. A patrol is turning your way.' },
  a26One: { who: 'awacs', text: 'One of them has gone quiet. Two more.' },
  a26Two: { who: 'awacs', text: 'That is two. The last one knows it is the last one.' },
  a26Quiet: { who: 'awacs', text: 'Three. Nobody is listening now. You may make all the noise you like.' },
  e26Blind: { who: 'enemy', text: 'The posts do not answer. All patrols, to the glacier. All of you!' },
  v26Tern: { who: 'evensong', text: 'I have told the patrol that it was only a snow slide. They have looked out of the window.' },
  a26Home: { who: 'awacs', text: 'Come home while it still snows, Ember One. It covers you as well.' },
  a26Win: { who: 'awacs', text: 'Quiet, at last. I had forgotten what it sounds like. Well done, Ember One.' },

  // ---- Mission 15, Icebreaker
  a27Brief1: { who: 'awacs', text: 'Six ships, Ember One, bringing that harbour under the cliff everything it waits for. And the north coast is frozen shut.' },
  a27Brief2: { who: 'awacs', text: 'The first of them is an icebreaker, and the other five live in the water she opens. Stop her, and they stop.' },
  v27Brief3: { who: 'evensong', text: 'There are four hundred people on those ships. The ice will not hurt them. It will only keep them.' },
  a27Go: { who: 'awacs', text: 'Leave the five alone. I know they are shooting at you. Only the first one matters.' },
  a27Stern: { who: 'awacs', text: 'She is built to push, so all of her thickness is in front. Go in from behind.' },
  v27Crew: { who: 'evensong', text: 'Her captain has put his crew in the boats already. He is only being stubborn now.' },
  a27Late: { who: 'awacs', text: 'I can see open water in front of her. So can she. Hurry, Ember One.' },
  a27Stopped: { who: 'awacs', text: 'She is stopped. Now watch the ice, Ember One. It has been waiting all morning.' },
  e27Walk: { who: 'enemy', text: 'This is the second ship. We are stuck fast. The cook has gone for a walk.' },
  v27Tea: { who: 'evensong', text: 'All five, fast in the ice. They have put the kettles on. I can hear it from here.' },
  a27Home: { who: 'awacs', text: 'They will be there until the spring. Come home, Ember One. We have a stove as well.' },
  a27Win: { who: 'awacs', text: 'Five ships stopped, and you fired at one. I like that kind of arithmetic.' },

  // ---- Mission 16, Candle Bay
  a28Brief1: { who: 'awacs', text: 'The little town in the Long Sound has seven boats out tonight, Ember One, and somebody has told the Commodore whose fish we eat.' },
  d28Brief2: { who: 'drover', text: 'Drover One, tied up at the quay. They will not put the lamps out until the last boat is in. They never have.' },
  a28Brief3: { who: 'awacs', text: 'So the lamps stay lit, and everybody can see them. Everybody. Hold the sky, Ember One.' },
  a28Go: { who: 'awacs', text: 'There they are, a light each, coming up the Sound. They do not go any faster than that. I asked.' },
  d28Lamps: { who: 'drover', text: 'They steer by the lamps, Ember One. If the quay goes dark, the boats stop where they are.' },
  v28Why: { who: 'evensong', text: 'I have told my flights that it is a fishing town. Two of them asked me what kind of fish.' },
  d28Dark: { who: 'drover', text: 'The lamps are out! Give us a moment. There is a boy up a ladder with a lantern.' },
  d28Lost: { who: 'drover', text: 'One of the lights on the water has gone out. We are putting a boat off to look.' },
  d28Lost2: { who: 'drover', text: 'Another one. There are people on this quay counting, Ember One.' },
  d28One: { who: 'drover', text: 'That is six of them tied up. There is one light still out there. It is not moving very much.' },
  d28Engine: { who: 'drover', text: 'She has a bad engine, and he is hitting it with a hammer. Keep them off him.' },
  d28Runs: { who: 'drover', text: 'It runs! He says it was the hammer. Bring her in, Ember One.' },
  d28All: { who: 'drover', text: 'That is all of them. Now look down, Ember One. They are putting out the lamps for you.' },
  a28Home: { who: 'awacs', text: 'Every lamp in that town has gone out, one after another. I have never been so glad of the dark.' },
  a28Win: { who: 'awacs', text: 'There is a box of fish on the deck with your number on it. Do not ask me how.' },

  // ---- Mission 18, Under the Ice
  a29Brief1: { who: 'awacs', text: 'He has one boat left, Ember One, in a cave behind the ice at the head of the Long Sound. She leaves this morning.' },
  v29Brief2: { who: 'evensong', text: 'You cannot shoot into it. I have seen it. But the ice over the door is only leaning there.' },
  a29Brief3: { who: 'awacs', text: 'Three slabs. Hit them, and let the glacier shut the door. And then climb, because it will not wait for you.' },
  a29Go: { who: 'awacs', text: 'Up the Sound, and stay between the walls. The ice is at the far end. You cannot miss it.' },
  v29Boat: { who: 'evensong', text: 'They have cast off the first line. She is slow to turn in there. You have a little time.' },
  a29Front: { who: 'awacs', text: 'That is the front of the glacier. Sixty metres of it, and none of it in a good mood.' },
  a29One: { who: 'awacs', text: 'There goes the first! Look at that. No, do not look at that. Climb!' },
  v29Two: { who: 'evensong', text: 'Two. I can hear it cracking over their radio. They are running up the steps, all of them.' },
  v29Late: { who: 'evensong', text: 'Her bow is out of the cave, Ember One. Now, if you would.' },
  a29Shut: { who: 'awacs', text: 'The door is shut. It will open again in about four hundred years.' },
  c29Boat: { who: 'commodore', text: 'That was my last boat. She had a name, Ember One. You might have asked.' },
  v29Ask: { who: 'evensong', text: 'She was called Patience. He has none left now.' },
  a29Home: { who: 'awacs', text: 'Come home over the snow. The Sound is full of ice, and most of it is still moving.' },
  a29Win: { who: 'awacs', text: 'No ships, no boats, and no harbour. He has only his aircraft now. That is what worries me.' },

  // ---- Mission 19, The Cornice
  a30Brief1: { who: 'awacs', text: 'There is a village on the west side, Ember One, called Thole, and one road out of it. His last guns are dug in above the road.' },
  v30Brief2: { who: 'evensong', text: 'They are under the rock. Bombs, missiles, nothing gets in there. I was there when they tried it.' },
  a30Brief3: { who: 'awacs', text: 'But there is a winter of snow hanging over the edge above them. Not over all of it, mind. One piece hangs over the village.' },
  a30Go: { who: 'awacs', text: 'Climb, Ember One. What you want is at the top of the wall, not at the bottom.' },
  v30Rock: { who: 'evensong', text: 'North, middle, south: three batteries. The fourth piece of snow is over the church. They ring the bell very softly.' },
  d30Off: { who: 'drover', text: 'Drover One here. They have given me a lorry. We are going now, before the soup freezes.' },
  a30One: { who: 'awacs', text: 'That was a winter, all at once. One battery gone. Two more.' },
  v30Two: { who: 'evensong', text: 'Two. The third has stopped shooting to look up.' },
  d30Lorry: { who: 'drover', text: 'We have lost a lorry! The driver is on mine. Do something about those guns!' },
  a30Lost: { who: 'awacs', text: 'Another lorry. They cannot turn round on that road, Ember One. They can only go on.' },
  d30Open: { who: 'drover', text: 'The road is open! White, but open. Foot down, everybody.' },
  v30Told: { who: 'evensong', text: 'He has sent aircraft for the lorries. I told them it was soup. Some of them turned round.' },
  d30Through: { who: 'drover', text: 'All in. I have never been so slow or so frightened. Give me back my aircraft.' },
  a30Home: { who: 'awacs', text: 'Thole is ringing its bell, Ember One. Loudly. I think that is for you.' },
  a30Win: { who: 'awacs', text: 'That was the last thing he had on the ground. Tomorrow it will be the sky.' },

  // ---- the end of the second act: the closing screen's own words (CLOSING2)
  a25End1: { who: 'awacs', text: 'Ember One, Sundial. I have turned my screen off. I have not done that in two years.' },
  v25End2: { who: 'evensong', text: 'It was a pleasure to be on the other side of you, Ember One. It is a greater one not to be.' },

  // ---- the end of the campaign: Sundial's closing words (written in round 4: waiting for a recording)
  mEnd1: { who: 'awacs', text: 'Ember One, Sundial. That was the last of them. The sky over the islands is quiet again.' },
  mEnd2: { who: 'awacs', text: 'Seven missions, and you saw every one through. It has been an honour. Sundial, out.' },

  // ---- any mission taken up again from a checkpoint (written in round 9: waiting for a recording)
  mAgain: { who: 'awacs', text: 'Good to have you back, Ember One. We go again from here.' },
  // (round 9: there are more than seven missions now, and there will be more: this one takes the place of mEnd2, which is kept because it is recorded)
  mEnd3: { who: 'awacs', text: 'You saw every mission through, Ember One. It has been an honour. Sundial, out.' },

  // ---- proving flights: Sundial's word at the end of one (written in round 5: waiting for a recording)
  pGold: { who: 'awacs', text: 'That is a gold time, Ember One. Nothing wasted.' },
  pDone: { who: 'awacs', text: 'Course complete, Ember One. Your time is on the board.' },
  pLate: { who: 'awacs', text: 'Out of time, Ember One. Come round and fly it again.' },
};

// Lines the missions use that already had a recording before this file existed (src/sounds.js has the words).
export const RECORDED = ['mWin', 'mLose', 'mTime', 'mMinute', 'mLastLife', 'mHalf', 'mFlawless', 'mHeavy', 'mDrones', 'mLeak', 'eAce', 'eAceDown', 'mShips', 'mAces', 'mLand', 'mSiteDown', 'eAceBreak', 'wJoin'];
// Sundial's words on the closing screen, in order.
export const CLOSING = ['mEnd1', 'mEnd3'];
export const CLOSING2 = ['a25End1', 'v25End2'];          // and at the end of the second act, Evensong's too

// The lines still waiting for a recording, given the keys that have one: [key, who, words] each.
export function wanted(have = []) {
  return Object.entries(LINES).filter(([key]) => !have.includes(key)).map(([key, l]) => [key, l.who, l.text]);
}
