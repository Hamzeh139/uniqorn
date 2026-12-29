# Unicorn Forest V2 — A home for the foals

**Proposal, 29 December 2026.** Keep the forest, the designer and the existing one-finger controls. A child should be able to leave halfway through a rainbow, come back tomorrow, and find the same friends and stars. When five foals have joined, another rainbow should still change something she can see.

## Why start here

- Today the game saves the design, mute setting, foals and round number. Closing the tab after six stars loses all six. The seventh star grants a foal after 3.2 seconds but the round advances after 15 seconds. Closing during the celebration can leave a reward and its round out of sync.
- The first trip takes the child away from the starting meadow. In the original game the next butterfly can be behind the camera. Keep the edge cue and the ability to walk straight to a star in one tap.
- After five foals the party continues without a new keepsake. Add a shared home for the family instead of increasing the number of moving characters on a tablet.

## What a child sees

She opens the game. Three stripes of her rainbow are still lit. A golden butterfly leads her to the fourth star. When she finishes the rainbow, the new foal follows a ribbon of flowers to a little clearing near the start. She can follow, ride away, or tap a flower to play there again. Finishing a rainbow with a full family opens a new bed of flowers in the clearing. There is no deadline or penalty for leaving.

## Build in order

| Milestone | Work | Ready when |
| --- | --- | --- |
| 1. Finish a rainbow over several visits | Extend the local save with a schema version and a seven-bit star mask. Reuse the existing seed for that round. Restore stars, HUD, butterfly target and rainbow together. | Reload with 0, 1, 6 and 7 collected. Collected stars stay gone and the remaining ones are reachable. A v1 save preserves every existing foal and colour. A blocked save still allows play. |
| 2. Make the reward reliable | Decide the foal or flower reward once on star seven. Store its result, the next round and a cleared mask together in one local write. Play the party from that result. | Reload immediately, at 3.2 seconds and at 15 seconds. There is exactly one reward, no duplicate and no need to collect the same round again. Five foals remain the maximum. |
| 3. Create the family clearing | Use a small tree-free patch near spawn, outside the first walking route. Reuse flowers, hearts and the five existing foal models. Tap a foal to play a matching gesture. At the cap, open one of seven coloured flower beds per round, then replay their bloom together. | A first-time player can ignore the clearing. Returning players see the same foals and beds. The bell recalls the family. Walking, riding, flight and pond colours keep working. |
| 4. Give each visit a choice | Add one optional activity at the clearing. Tap a blossom and the foals copy a short hop, twirl or nuzzle. A second tap repeats it. Walking away ends it. | The activity works with one finger and no words, works muted and offline, and never blocks the butterfly or the ride button. Skip this milestone if performance or legibility suffers. |

**First release cut.** Ship milestones 1 and 2 together. They share the save transition. Prototype the clearing only after reload tests pass. Keep the v1 path available for testing with an untouched fixture.

## Engineering notes

- Put save validation and round completion in pure functions in `js/logic.js`. Keep drawing and the celebration clock in `js/play.js`. Save just the selected designs, IDs and progress. Generate the world from the seed. No account, server, tracking, or new runtime dependency.
- Test interrupted saves, bad masks, storage quota errors, reload during a party, the fifth foal and the first flower bed. Never erase a valid save on a parsing failure. Before shipping, test migration and rollback on copies.
- Keep `js/forest.js` responsible for placement and `js/fx.js` responsible for transient effects. Reuse geometry and cap particles. Keep a quiet visual cue when sound is off. Respect reduced motion for camera sweeps and celebrations.
- Keep the Pages subdirectory and offline start URLs. Increment `VERSION` in `sw.js` with each shell change. Test upgrade from an open v1 tab and a cold offline relaunch after all tabs close.

## Release checks

1. Run `node --test` and the [browser checks](checks/gameplay.js). Add the interrupted-round cases before changing the save format.
2. On a real Android tablet and iPad, play fresh and returning sessions in both orientations. Check installation, offline start, sleep and wake, rotation during design, and getting off in mid-flight. Verify that all actions can be reached without reading. Aim for 72 CSS px targets on tablets. Reflow the designer into pages if needed.
3. Profile the same route on the target tablet before and after each milestone. Aim for at least 30 fps during a five-foal ride, with no sustained slowdown after ten minutes or twenty designer changes. Reduce scenery first. Keep the stars, guide and controls legible at the lowest quality.
4. With a parent present, observe whether a child can find a star, return after a break, and rediscover a foal without verbal instructions. Record only the stumbling points. No recordings or analytics.

Leave multiplayer, currency, streaks, shops, loss conditions, text quests and extra worlds out of V2. The first decision after the playtest is whether the clearing helps the child find her friends.
