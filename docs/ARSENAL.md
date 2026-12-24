# The arsenal: special weapons, kinds of enemy, difficulty

Numbers and rules: `src/weapon-data.js` (no page, no 3D: plain Node can import it). The fighting: `src/combat.js`.
The buttons, readout and news: `src/arsenal.js`. Tests: `node tools/weapontest.node.mjs` (fast, flies whole fights
with no browser) and `flock /tmp/chrome.lock node tools/weapontest.chrome.mjs` (the real game, slow).

## Special weapons

The jet carries the standard missile and one special weapon. One fire control fires whichever is selected.

| Weapon | Locks | Range | Damage | Reload | Carried | For |
| --- | --- | --- | --- | --- | --- | --- |
| (standard missile) | the chosen target, 0.85 s | 4,800 m | 60 | 3.2 s a rail | 60 | everything |
| Quartet | up to four jets at once, 0.6 s each | 4,200 m | 50 each | 6 s | 16 | swarms |
| Sunlance | the chosen target, 1.5 s, narrow cone | 9,000 m | 120 | 5 s | 6 | one jet from far out; turns too wide up close |
| Cinder | none: six rockets straight ahead | about 2,200 m | 45 each | 3.5 s | 36 | up close, big targets; later ships and ground targets |

Controls: **switch** between missile and special: the button above Brake, D-pad right, or R. **Change** the special
carried: Swap, D-pad left, Z, or 1 to 3. Fire is the Missile button, Circle or F as before.
In code: `game.controls.on.weapon`, `.swap`, `.pick(n)`; `controls.bind(element, name)` wires a button to one.

## Kinds of enemy

`combat.spawn(n, { kind })` with `'fighter'` (the default, unchanged), `'ace'`, `'heavy'` or `'drone'`. Each enemy
object carries `kind`, `hp`, `maxHp`, `size` and `score`. A heavy does not shoot or dodge: it flies on along the line
it arrived on (`e.cx`, `e.cz`: set these to send it somewhere else). Free flight mixes kinds from wave 3
(`waveMix(wave)` in weapon-data.js). The pool holds 16 enemies.

| Kind | Armour | Notes | Score |
| --- | --- | --- | --- |
| fighter | 100 | as before | 100 |
| ace | 160 | quicker, turns harder, fires sooner and from further, more flares; dark red | 300 |
| heavy | 300 | twice the size, slow, no missiles, holds its course | 250 |
| drone | 30 | half size, no flares, has to get close to fire | 40 |

## Difficulty

`game.arsenal.setLevel('easy' | 'normal' | 'hard')`, the row in the pause menu, saved as `level`.

| | Enemy missile turn | Wait between enemy shots | Missiles after you at once | Damage a hit | Enemy armour |
| --- | --- | --- | --- | --- | --- |
| Easy | x0.75 | x1.5 | 1 | 22 | x0.6 |
| Normal | x1 | x1 | 2 | 34 | x1 |
| Hard | x1.3 | x0.7 | 3 | 51 | x1.2 |

## For the other parts

- `game.arsenal`: `weapons` (list; also `weapons.quartet` and so on), `current` (the special carried), `selected`
  (`'standard'` or `'special'`), `ammo`, `select(id)`, `use('standard' | 'special')`, `kinds` (list of names; also
  `kinds.ace` and so on for the numbers), `level`, `setLevel(id)`, `levels`, `lastKill`.
- News: `weapon:change` `{ id, name, ammo, selected }` (also sent when rounds are used); `level:change` (the level's
  name); `down` (the player was shot down; with the number of losses so far); `special` (a special weapon was fired:
  its id, how many rounds); `multilock` (how many jets the salvo now has locked).
- In a `'kill'` listener, `game.combat.lastKill` (or `game.arsenal.lastKill`) is `{ kind, score, how }` for the jet
  that just went down; `how` is `'missile'`, `'gun'` or `'rocket'`.
- `combat.player.score` adds up what the jets shot down were worth (see the table above); `combat.reset()` zeroes it.
- Rounds: `combat.rounds[id]` for each special weapon; `combat.reset()` refills them and goes back to the missile.
