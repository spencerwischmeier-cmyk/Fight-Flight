// Every radio line the missions speak that is theirs alone: its key, who says it, and the exact words.
//
// src/missions.js says a line with game.sound.say(key, { who, text }): a line with a recording plays (and shows its
// words); one without is shown as words on screen until it has been recorded. Recordings are made from the words
// here, so write a line the way it should be spoken: short, clear, nothing but the words.
//   who: 'awacs' is Sundial, the radar controller; 'enemy' is an enemy pilot.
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

  // ---- Mission 1, Last Light
  m1Brief1: { who: 'awacs', text: 'Ember One, Sundial. Raiders are crossing Sable Reach under the last of the light.' },
  m1Brief2: { who: 'awacs', text: 'Two scout drones lead. Four raiders follow in pairs, then their leader with an escort. Take them in that order.' },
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
  m3Ace: { who: 'awacs', text: 'Their ace is leading the last group in. Watch your tail.' },

  // ---- Mission 4, Salt Road (written in round 3: waiting for a recording)
  m4Brief1: { who: 'awacs', text: 'Ember One, Sundial. Two supply convoys are running for Kiln Head. Each has two cargo ships and a warship to guard them.' },
  m4Brief2: { who: 'awacs', text: 'Sink the cargo ships before they reach the island. The warships throw flak and missiles, so never fly straight at one.' },
  m4Brief3: { who: 'awacs', text: 'Cinder rockets are the weapon for ships. One full burst from close in sinks a cargo ship.' },
  m4Rockets: { who: 'awacs', text: 'Rockets sink ships fastest. Missiles will do it too, four to a cargo ship.' },
  m4Second: { who: 'awacs', text: 'Second convoy, further round the island, with fighters above it.' },
  m4Leak: { who: 'awacs', text: 'A cargo ship has reached the island.' },
  m4Last: { who: 'awacs', text: 'One more ship through and we have lost this one. Sink them.' },
  m4Win: { who: 'awacs', text: 'That is the last of the cargo ships. Good shooting, Ember One.' },

  // ---- Mission 5, Midnight Hold (written in round 3: waiting for a recording)
  m5Brief1: { who: 'awacs', text: 'Ember One, Sundial. They are coming for the base on Harrow tonight, from every side.' },
  m5Brief2: { who: 'awacs', text: 'The relief flight needs three minutes to reach you. Hold the sky over the base until it does. Their ace will come late.' },
  m5Waves: { who: 'awacs', text: 'Drones, coming in low from the sea. Stay over the base.' },
  m5Dark: { who: 'awacs', text: 'It is dark out there. Trust your display, not your eyes.' },
};

// Lines the missions use that already had a recording before this file existed (src/sounds.js has the words).
export const RECORDED = ['mWin', 'mLose', 'mTime', 'mMinute', 'mLastLife', 'mHalf', 'mFlawless', 'mHeavy', 'mDrones', 'mLeak', 'eAce', 'eAceDown', 'mShips', 'mAces', 'mLand'];

// The lines still waiting for a recording, given the keys that have one: [key, who, words] each.
export function wanted(have = []) {
  return Object.entries(LINES).filter(([key]) => !have.includes(key)).map(([key, l]) => [key, l.who, l.text]);
}
