# Unicorn Forest: the plan

A 3D unicorn game for a 4 year old, on a tablet. She makes her own unicorn, then plays with it in a green forest.

## Rules that come from her age

- **No reading.** Every button is a picture. The pictures of hair, hats and wings are her own unicorn wearing them.
- **One finger.** Tap where you want to go, or hold and the unicorn follows the finger. The camera takes care of itself.
- **She cannot lose.** No timer, no enemies, no hunger that runs out, no "game over", nothing to buy, no links out.
- **Every tap does something.** Tap the unicorn, a bunny, a duck, a mushroom, the apple tree: all of them answer.
- **She cannot get lost.** The forest closes softly around her, and calling always brings the unicorn.
- **Big targets.** Buttons are at least 72 px, and a tap that lands near something counts.

## What she can do

| | |
|---|---|
| **Design** | Body colour (rainbow too) and shape, hair colour and hairstyle, horn, pattern, hat, wings, and the child who rides. A dice makes a surprise. |
| **Call** | A bell rings. The unicorn gallops over from anywhere and is happy to see her. |
| **Ride** | The child hops on. Near finger: walk. Far finger: gallop. |
| **Jump and fly** | Jump over things. Fly above the trees. No wings chosen? Magic ones grow for the flight. |
| **Feed** | Five foods, each with its own magic (below). |
| **Change hair** | In the designer, or by walking through a colour pond in the forest. |
| **Pet** | Tap the unicorn: hearts, a nuzzle, a twirl, or standing on its hind legs. |
| **Day and night** | One button. At night there are fireflies, the horn glows, and a resting unicorn falls asleep. |

### Magic food

| Food | What happens |
|---|---|
| Apple | Hearts and a happy jump |
| Carrot | Super speed |
| Cupcake | The unicorn grows huge for a while |
| Watermelon | Bubbles come out |
| Rainbow lollipop | A rainbow streams behind it |

### A forest full of flowers

Thousands of flowers grow in drifts of pink, white, violet, blue, gold and red, and new ones open under the unicorn's hooves.

### The one gentle goal

Seven stars, one for each colour of the rainbow, wait in the forest. A glowing butterfly shows the way to the nearest one.
A rainbow is always in the sky. Each star paints one stripe of a second, bigger rainbow above it. When that one is whole there is a party, and a **baby unicorn** joins her
and follows along. Then new stars appear. Her unicorn and her babies are remembered for next time.

## How it is built

The same way as [OUTRUN LIGHT](https://hamzeh139.github.io/OUTRUN-LIGHT/): plain HTML, CSS and JavaScript, Three.js r159 from a
script tag, no build step, every model and every sound made in code, hosted on GitHub Pages.

| File | Holds |
|---|---|
| `js/logic.js` | Pure rules: the land's shape, designs, where things stand. Tested with Node. |
| `js/kit.js` | Modelling tools. Bodies are smooth blended shapes turned into one skin. |
| `js/unicorn.js` | The unicorn: body, hair, horn, hats, wings, and how it moves |
| `js/kid.js` | The child, and the foods |
| `js/forest.js` | Ground, grass, trees, ponds, sky, rainbow, day and night |
| `js/friends.js` | Bunnies, ducks, butterflies, fireflies |
| `js/fx.js` | Hearts, sparkles, bubbles, flowers under the hooves, rainbow trail |
| `js/audio.js` | Music box and all sounds |
| `js/studio.js` | The designer |
| `js/play.js` | The game: touch, camera, riding, feeding, calling, stars |
