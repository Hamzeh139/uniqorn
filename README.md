# Unicorn Forest

**Play: https://hamzeh139.github.io/uniqorn/**

![Unicorn Forest](img/share.jpg)

A 3D game for small children, made for a 4 year old and her tablet. She makes her own unicorn, then rides it, feeds it, calls it
and flies with it through a green forest full of flowers. No reading, no ads, no timer, and no way to lose.

## How to play

- **Tap** the ground to go there, or **hold** and the unicorn follows the finger. Far away means gallop.
- **Bell**: calls the unicorn. **Unicorn picture**: ride. **Child picture**: get off.
- **Apple**: opens the food. The carrot makes it fast, the cupcake makes it huge, the watermelon makes bubbles, the lollipop makes a rainbow.
- **Arrow**: jump. **Wing**: fly, and tap it again to land.
- **Paint palette**: colours (rainbow too), hair, horn, pattern, hats, wings, and the child.
- **Moon**: night. Wait a little and the unicorn falls asleep.
- Walk through a **colour pond** and the hair changes colour.
- Follow the **golden butterfly** to the stars. Seven stars paint a second rainbow and bring a **baby unicorn**.
- Tap everything: the unicorn, bunnies, ducks, mushrooms, the apple tree.

On a computer: click, or arrow keys, `Space` jump, `E` on and off, `F` fly, `C` call.

## For parents

- To make it look like an app, open the link on the tablet and choose **Add to Home Screen** in the browser menu.
- After the first visit it also works without internet.
- The unicorn and the babies are saved only on that tablet. Nothing is sent anywhere.

## For developers

Plain HTML, CSS and JavaScript with Three.js r159, no build step, built the same way as
[OUTRUN LIGHT](https://github.com/Hamzeh139/OUTRUN-LIGHT). Every model and sound is made in code. The design is in [PLAN.md](PLAN.md).

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # the rules: land, ponds, trees, stars, designs
```

The page is served from the `gh-pages` branch. To publish a change: `git push origin main main:gh-pages`.
