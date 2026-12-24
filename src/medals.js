// Medals: each is a plain test on the pilot's saved record (see progress.js). No page in here.
//
// `mark` is the few characters shown on the medal's badge in the hangar; `how` is what the player has to do.

import { JET_IDS } from './airframes.js';

const kills = r => r.stats.missileKills + r.stats.gunKills;
const anyRank = (r, rank) => Object.values(r.missions).some(m => m.rank === rank);
const cleared = (r, id) => (r.missions[id]?.cleared ?? 0) >= 1;        // (the ids are the missions part's, in src/mission-data.js)
const upgraded = r => Object.values(r.upgrades ?? {}).some(v => v >= 1);
const JETS = JET_IDS;                                                   // every jet there is

export const MEDALS = [
  { id: 'first-kill', name: 'First kill', mark: '1', how: 'Shoot down an enemy jet.', test: r => kills(r) >= 1 },
  { id: 'ten-kills', name: 'Ten down', mark: '10', how: 'Shoot down 10 enemy jets.', test: r => kills(r) >= 10 },
  { id: 'fifty-kills', name: 'Sky sweeper', mark: '50', how: 'Shoot down 50 enemy jets.', test: r => kills(r) >= 50 },
  { id: 'gun-kill', name: 'Close work', mark: 'G', how: 'Shoot one down with the gun.', test: r => r.stats.gunKills >= 1 },
  { id: 'streak', name: 'On a roll', mark: '×5', how: 'Shoot down 5 jets without being shot down.', test: r => r.stats.bestStreak >= 5 },
  { id: 'clean-wave', name: 'Untouched', mark: '0', how: 'Clear a wave without taking a hit.', test: r => r.stats.cleanWaves >= 1 },
  { id: 'mission-one', name: 'Mission one', mark: 'M', how: 'Clear your first mission.', test: r => r.stats.missionsCleared >= 1 },
  { id: 's-rank', name: 'Top marks', mark: 'S', how: 'Finish a mission with an S rank.', test: r => anyRank(r, 'S') },
  { id: 'regular', name: 'Regular', mark: '10×', how: 'Fly 10 sorties.', test: r => r.stats.sorties >= 10 },
  { id: 'new-colours', name: 'New colours', mark: 'P', how: 'Buy a paint scheme.', test: r => r.stats.bought >= 1 },
  { id: 'first-upgrade', name: 'Tuned up', mark: 'U', how: 'Buy your first upgrade.', test: upgraded },
  { id: 'all-jets', name: 'Full hangar', mark: 'J', how: 'Own every jet.', test: r => JETS.every(id => r.owned.jets.includes(id)) },
  { id: 'clear-last-light', name: 'Last Light', mark: 'I', how: 'Clear the mission Last Light.', test: r => cleared(r, 'last-light') },
  { id: 'clear-harrow-watch', name: 'Harrow Watch', mark: 'II', how: 'Clear the mission Harrow Watch.', test: r => cleared(r, 'harrow-watch') },
  { id: 'clear-wasp-season', name: 'Wasp Season', mark: 'III', how: 'Clear the mission Wasp Season.', test: r => cleared(r, 'wasp-season') },
  { id: 'clear-salt-road', name: 'Salt Road', mark: 'IV', how: 'Clear the mission Salt Road.', test: r => cleared(r, 'salt-road') },
  { id: 'clear-midnight-hold', name: 'Midnight Hold', mark: 'V', how: 'Clear the mission Midnight Hold.', test: r => cleared(r, 'midnight-hold') },
  { id: 'clear-cold-morning', name: 'Cold Morning', mark: 'VI', how: 'Clear the mission Cold Morning.', test: r => cleared(r, 'cold-morning') },
  { id: 'clear-long-shadows', name: 'Long Shadows', mark: 'VII', how: 'Clear the mission Long Shadows.', test: r => cleared(r, 'long-shadows') },
];

export const medalById = id => MEDALS.find(m => m.id === id) ?? null;
