# Forest Friends · V4

Choose a picture on every launch. **Girl** opens the original Unicorn Forest. **Boy** opens the dragon adventure with six friendly dinosaurs. Each player has a separate local save. Use the house button to choose again.

<img src="img/girl.webp" alt="Girl with a rainbow unicorn" width="240"> <img src="img/boy.webp" alt="Boy with a dragon and dinosaur" width="240">

[Play Forest Friends](https://hamzeh139.github.io/uniqorn/). GitHub Pages publishes the root of `main`. Preview changes locally with the instructions below.

## How to play

- **Tap** the ground to go there, or **hold** and your companion follows the finger. Far away means gallop.
- **Bell**: calls your companion. **Creature picture**: ride. **Child picture**: get off.
- **Apple**: opens the food. The carrot makes it fast, the cupcake makes it huge, the watermelon makes bubbles, the lollipop makes a rainbow.
- **Arrow**: jump. **Wing**: fly, and tap it again to land.
- **Paint palette**: colours (rainbow too), hair, horn, pattern, hats, wings, and the child.
- **Moon**: night. Wait a little and your companion falls asleep.
- Walk through a **colour pond** and the mane or crest changes colour.
- Follow the **golden butterfly** to the stars. If it flies out of sight, tap its picture at the edge of the screen. Seven stars paint a second rainbow and bring a **baby unicorn or dragon** until five babies have joined that player.
- **Weather button** (top right, the picture shows what comes next):
  - **Rain**: puddles grow. Tap one to jump in. A muddy friend gets a **bathtub button**: rub with sponge, shower and brush, just keep rubbing.
  - **Sunshine after rain**: the rainbow comes down into the meadow. Tap it and slide over.
  - **Snow**: footprints, a frozen lake to twirl on, and heaps of snow. Three taps make a snow friend.
- **Big flower** or **clay footprint** near the start, or its picture on the left: opens a toy of your own.
  - Girl: **draw on the grass**. Flowers grow under the finger and the whole family parades along the road, even through the air with the wing.
  - Boy: **shape clay dinosaurs** with the three pictures, then tap them to teach them moves. Everybody copies.
  - **Castle**: puts on a night show with what the child made. The moon there makes everyone bow.
- Tap everything: your companion, dinosaurs, bunnies, ducks, mushrooms, the apple tree.

On a computer: click, or arrow keys, `Space` jump, `E` on and off, `F` fly, `C` call.

## For parents

- To make it look like an app, open the link on the tablet and choose **Add to Home Screen** in the browser menu.
- After the first complete online installation both worlds can be played offline.
- Designs, stars and babies stay on this device. Switching players keeps both worlds. Existing unicorn saves remain under Girl.

## For developers

Plain HTML, CSS and JavaScript with Three.js r159, no build step, built the same way as
[OUTRUN LIGHT](https://github.com/Hamzeh139/OUTRUN-LIGHT). Every model and sound is made in code. The original design is in [PLAN.md](PLAN.md). [V2](PLAN_V2.md) added the second world. [V3 · The Moonlight Parade](PLAN_V3.md) added flower parades, a clay dinosaur workshop and the castle show. [V4 · Sunshine, Rain and Snow](PLAN_V4.md) is the current release.

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # the rules: land, ponds, trees, stars, designs
```

For gameplay checks, use a fresh browser profile with an empty localhost save. Open the game at 800 × 600, wait for the title screen, then run [checks/gameplay.js](checks/gameplay.js) in the console. It returns an empty array on success. Tap Home and change the last line from `('girl')` to `('boy')` for the second route. Use a disposable profile because the tests write local progress.

The offline worker caches a complete release. During local development use the browser's service worker bypass to see changes immediately. Bump `VERSION` in `sw.js` for each release. After the update downloads, close all game tabs and reopen to use the new cache.
