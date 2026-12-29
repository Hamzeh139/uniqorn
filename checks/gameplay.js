// Run in the console of a fresh, disposable localhost profile. Exercises the actual game loop.
// Run once per world from the chooser. Change 'girl' on the final line to 'boy' for dragons.
// Uses that world's local save slot. Returns a list of failures, or [] on success.
(async player => {
  'use strict';
  if (!['127.0.0.1', 'localhost'].includes(location.hostname) || UF.game || localStorage.getItem(UF.logic.PLAYERS[player].key)) {
    throw Error('Use a fresh localhost profile with an empty game save.');
  }
  UF.hold = true;
  document.querySelector('[data-player="' + player + '"]').click();
  await new Promise(resolve => setTimeout(resolve, 400));
  await new Promise(resolve => requestAnimationFrame(resolve));
  const g = UF.game, { U, C } = g, L = UF.logic, errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  const advance = (frames, hz = 60) => { for (let i = 0; i < frames; i++) g.tick(1 / hz); };
  const place = (p, x, z, yaw = 0) => Object.assign(p, { x, z, yaw, y: L.height(x, z), air: false, vy: 0, sp: 0 });
  const click = async id => {
    document.getElementById(id).click();
    await new Promise(resolve => setTimeout(resolve, 350));
    await new Promise(resolve => requestAnimationFrame(resolve));
  };
  const pointer = type => g.renderer.domElement.dispatchEvent(new PointerEvent(type, {
    clientX: innerWidth * 0.2, clientY: innerHeight * 0.85, pointerId: 11, bubbles: true
  }));
  const play = g.sound.play;
  let bells = 0;
  g.sound.play = name => { if (name === 'bell') bells++; };
  try {
    check(g.player === player && g.state().design.kid === L.PLAYERS[player].design.kid, 'Chosen player');
    check(!!g.dinosaurs === (player === 'boy'), 'Dinosaurs only in the dragon world');
    check(g.state().mode === 'studio', 'First play opens designer');
    await click('okBtn');
    check(g.state().mode === 'play', 'Designer enters forest');
    advance(3);
    g.draw();
    if (g.dinosaurs) {
      const d = g.dinosaurs.list[0], [clientX, clientY] = g.screen(d.x, d.y + d.pickY, d.z);
      check(clientX > 0 && clientX < innerWidth && clientY > 0 && clientY < innerHeight, 'Dinosaur on screen');
      for (const type of ['pointerdown', 'pointerup']) g.renderer.domElement.dispatchEvent(
        new PointerEvent(type, { clientX, clientY, pointerId: 12, bubbles: true }));
      check(d.joy > 0, 'Tapping the dinosaur makes it hop');
    }
    pointer('pointerdown');
    advance(18, 120);
    pointer('pointerup');
    check(g.state().goal, 'A 150 ms tap still walks at 120 Hz');
    pointer('pointerdown');
    advance(6, 20);
    pointer('pointerup');
    check(!g.state().goal, 'A 300 ms hold stops on release at 20 Hz');
    pointer('pointerdown');
    advance(20);
    window.dispatchEvent(new Event('blur'));
    advance(1);
    check(!g.state().goal, 'Losing focus releases steering');
    pointer('pointerup');

    // Walk the first round in normal play, using the edge button when the guide is off screen.
    const guide = document.getElementById('guideBtn');
    let used = 0;
    for (let i = 0; i < 7; i++) {
      const distance = s => Math.hypot(s.x - C.x, s.z - C.z);
      const next = g.stars().filter(s => !s.got).sort((a, b) => distance(a) - distance(b))[0];
      if (!next) break;
      if (guide && !guide.hidden) { guide.click(); used++; }
      else g.go(next.x, next.z);
      for (let frame = 0; !next.got && frame < 800; frame++) g.tick(0.05);
      check(next.got, 'Reached star ' + next.i);
      if (!next.got) break;
      advance(120);
      if (i === 0) {
        const a = g.state().camYaw;
        const side = (U.x - C.x) * Math.cos(a) - (U.z - C.z) * Math.sin(a);
        check(Math.abs(side) > 1.2, 'Following unicorn leaves the child visible');
      }
    }
    check(used > 0 && guide.hidden, 'Offscreen butterfly guides the walk and hides during the party');
    check(g.state().got === 7 && g.state().party, 'Seven stars trigger the party');
    advance(100);
    check(g.state().foals === 1, 'One foal joins');
    advance(720);
    check(g.state().foals === 1 && g.state().got === 0, 'The next round starts once');

    place(C, -23, 7);
    place(U, -31, 7, Math.PI / 2);
    g.go(-27, 7);
    advance(150);
    check(!g.state().goal, 'A tap inside a trunk stops at the trunk');
    place(C, -23, 7);
    place(U, -31, 7, Math.PI / 2);
    g.getOn();
    advance(360);
    check(g.state().riding, 'Ride routes around the apple tree');
    if (g.state().riding) g.getOff();
    place(U, 0, 0);
    place(C, 1.5, 0);
    U.air = true;
    U.vy = 5;
    bells = 0;
    g.getOn();
    advance(120);
    check(bells === 1 && g.state().riding, 'One bell, then mount after landing');

    g.fly(true);
    advance(150);
    g.getOff();
    g.feed('carrot');
    advance(180);
    check(!g.state().riding && !U.air && g.power.carrot > 0, 'Feeding while landing preserves dismount');
    if (g.state().riding) g.getOff();
    place(U, 0, 0);
    place(C, 1.5, 0);
    g.getOn();
    advance(45);
    g.fly(true);
    advance(100);
    g.getOff();
    g.fly(true);
    check(!g.state().wish, 'Taking off again cancels pending dismount');
    g.fly(false);
    advance(180);
    check(g.state().riding && !U.air && g.uni.wingKind === g.state().design.wings, 'Landing restores the designed wings and keeps the rider');

    const mushroom = g.forest.mushrooms[0];
    place(g.state().riding ? U : C, mushroom.x, mushroom.z);
    advance(1);
    check((g.state().riding ? U : C).air, 'Mushroom launches the player');
    advance(170);
    check(!(g.state().riding ? U : C).air, 'Mushroom lets the player land');
    return errors;
  } finally {
    g.sound.play = play;
    UF.hold = false;
  }
})('girl');
