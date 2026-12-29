# Forest Friends V2 — Two players, two worlds

## Opening choice · implemented on v2

Every launch begins with two large pictures drawn from the game models. Tap **Girl** for the original unicorn adventure or **Boy** for a rideable dragon and six friendly dinosaurs. The pictures show the child and their creatures so no reading is required. Home returns to the choice from the designer or the forest.

| | Girl | Boy |
| --- | --- | --- |
| First visit | Original girl and unicorn designer | Boy in blue with a mint dragon and golden wings |
| Forest | Existing animals, colour ponds and unicorn | Same forest and activities plus long-necks, stegosaurs and triceratops that respond to touch |
| Seven stars | Baby unicorn | Baby dragon |
| Local save | Existing `unicorn-forest` | Separate `dragon-forest` |

Each path remembers its own design, sound setting, babies, rainbow progress and round. A returning player goes straight to their forest after choosing. No names, ages, accounts or gender records are required. The choice selects a game world. The designer still lets children try different rider appearances.

## Progress and rewards · implemented on v2

- A seven-bit mask marks the stars collected in each seeded round. Existing saves without a mask start with no stars collected and keep their design, babies, mute setting and round. Invalid masks reset to zero.
- On the seventh star the game chooses one baby if the family has room, advances the seed and clears the mask in a single local save. The party reveals that baby after 3.2 seconds. Leaving before the reveal and coming back loads the same reward and next round.
- The family limit is five per world. A full family gets the party and a new round. A blocked storage write leaves the game playable for that visit.

## Next milestones · proposed

The aim is to give the child and their family a place to return to after filling five slots. Both worlds should have equivalent activities with their own creatures.

### Example in the unicorn world

She opens the game. Three stripes of her rainbow are still lit. A golden butterfly leads her to the fourth star. When she finishes the rainbow, the new foal follows a ribbon of flowers to a little clearing near the start. She can follow, ride away, or tap a flower to play there again. Finishing a rainbow with a full family opens a new bed of flowers in the clearing. There is no deadline or penalty for leaving.

### Build in order

| Milestone | Work | Ready when |
| --- | --- | --- |
| 3. Create the family clearing | Use a small tree-free patch near spawn, outside the first walking route. Reuse flowers, hearts and the five existing foal models. Tap a foal or hatchling to play a matching gesture. At the cap, open one of seven coloured flower beds per round, then replay their bloom together. | A first-time player can ignore the clearing. Returning players see the same foals or hatchlings and beds. The bell recalls the family. Walking, riding, flight and pond colours keep working. |
| 4. Give each visit a choice | Add one optional activity at the clearing. Tap a blossom and the foals copy a short hop, twirl or nuzzle. A second tap repeats it. Walking away ends it. | The activity works with one finger and no words, works muted and offline, and never blocks the butterfly or the ride button. Skip this milestone if performance or legibility suffers. |

## Engineering notes

- Put save validation and round completion in pure functions in `js/logic.js`. Keep drawing and the celebration clock in `js/play.js`. Save just the selected designs, IDs and progress. Generate the world from the seed. No account, server, tracking, or new runtime dependency.
- Test interrupted saves, bad masks, storage quota errors, reload during a party, the fifth foal and the first flower bed. Never erase a valid save on a parsing failure. Before shipping, test migration and rollback on copies.
- Keep `js/forest.js` responsible for placement and `js/fx.js` responsible for transient effects. Reuse geometry and cap particles. Keep a quiet visual cue when sound is off. Respect reduced motion for camera sweeps and celebrations.
- Keep the Pages subdirectory and offline start URLs. Increment `VERSION` in `sw.js` with each shell change. Test upgrade from an open v1 tab and a cold offline relaunch after all tabs close.

## Release checks

1. Run `node --test` and the [browser checks](checks/gameplay.js). Run both player routes. Reload after six stars and again before the party reveals the baby. Verify the other player’s save stays unchanged.
2. On a real Android tablet and iPad, play fresh and returning sessions in both orientations. Check installation, offline start, sleep and wake, rotation during design, and getting off in mid-flight. Verify that all actions can be reached without reading. Aim for 72 CSS px targets on tablets. Reflow the designer into pages if needed.
3. Profile the same route on the target tablet before and after each milestone. Aim for at least 30 fps during a five-foal ride, with no sustained slowdown after ten minutes or twenty designer changes. Reduce scenery first. Keep the stars, guide and controls legible at the lowest quality.
4. With a parent present, observe whether a child can find a star, return after a break, and rediscover a foal without verbal instructions. Record only the stumbling points. No recordings or analytics.

Leave multiplayer, currency, streaks, shops, loss conditions, text quests and extra worlds out of V2. The first decision after the playtest is whether the clearing helps the child find her friends.
