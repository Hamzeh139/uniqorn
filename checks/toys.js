// Run in the console of a fresh, disposable localhost profile, like gameplay.js. Change 'girl' on the last line to 'boy' for clay.
// Plays the clearing, the toy, the castle and the way back. Returns a list of failures, or [] on success.
(async player => {
  'use strict';
  const KEY = UF.logic.PLAYERS[player].key, L = UF.logic, errors = [], check = (ok, what) => { if (!ok) errors.push(what); };
  if (!['127.0.0.1', 'localhost'].includes(location.hostname) || UF.game || localStorage.getItem(KEY)) throw Error('Use a fresh localhost profile with an empty game save.');
  const look = { ...L.DEFAULT, shape: 1 };
  localStorage.setItem(KEY, JSON.stringify({ design: L.PLAYERS[player].design, foals: [look, look, look, look, look], stars: 63, round: 2 }));
  UF.hold = true;
  const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
  document.querySelector('[data-player="' + player + '"]').click();
  await wait(450); await frame();
  const g = UF.game, C = g.clearing, view = g.renderer.domElement, el = id => document.getElementById(id);
  const run = s => { for (let i = 0; i < s * 60; i++) g.tick(1 / 60); };
  const press = async id => { el(id).click(); await wait(360); await frame(); };
  const touch = (type, x, y, id = 5) => view.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, bubbles: true }));
  const at = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(C.stage().camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  const saved = () => L.readSave(localStorage.getItem(KEY), player);
  const enter = () => press('clearingBtn');
  run(0.5);
  try {
    check(!el('clearingBtn').hidden, 'The clearing button shows in the forest');
    const before = [g.uni.group.position.clone(), g.foals.map(f => f.b.group.position.clone())];
    await enter();
    check(g.state().mode === 'toy' && C.isOpen(), 'The button opens the toy');
    check(el('toCastle').hidden && el('replayToy').hidden, 'No castle and no replay before something is made');
    run(3); check(!!C.toy().hint(), 'A hand shows a new player what to do');

    if (player === 'girl') {
      touch('pointerdown', ...at(-2, 0, 1)); for (let i = 1; i <= 20; i++) touch('pointermove', ...at(-2 + i * 0.2, 0, 1 - Math.sin(i / 3)));
      window.dispatchEvent(new Event('blur')); check(!saved().creation, 'An interrupted first drawing is not kept');
      touch('pointerdown', ...at(0, 0, 0.5)); touch('pointerup', ...at(0, 0, 0.5)); check(saved().creation?.points.length > 8, 'One tap makes a whole loop');
      const loop = JSON.stringify(saved().creation); run(1);
      touch('pointerdown', ...at(-3, 0, 1)); for (let i = 1; i <= 30; i++) touch('pointermove', ...at(-3 + i * 0.2, 0, Math.cos(i / 3)));
      touch('pointercancel', 0, 0); check(JSON.stringify(saved().creation) === loop, 'A cancelled drawing leaves the last one alone');
      // A palm rests on the grass while a finger draws. The finger wins, and the palm changes nothing when it leaves.
      touch('pointerdown', ...at(3, 0, 2)); run(0.3); touch('pointerdown', ...at(-3, 0, -1), 6); for (let i = 1; i <= 30; i++) { touch('pointermove', ...at(-3 + i * 0.2, 0, -1 + i * 0.05), 6); touch('pointermove', ...at(3.01, 0, 2)); }
      touch('pointerup', ...at(3, 0, 0.5), 6); const line = saved().creation.points; check(Math.abs(line[0][0] + 3) < 0.3 && Math.abs(line[line.length - 1][0] - 3) < 0.3, 'A finger draws although a palm rests on the glass');
      touch('pointerup', ...at(3, 0, 2)); check(JSON.stringify(saved().creation.points) === JSON.stringify(line), 'Lifting the palm keeps the drawing');
      let notes = 0; const play = g.sound.play; g.sound.play = n => { if (n === 'petal') notes++; }; touch('pointerdown', ...at(0, 0, 0)); for (let i = 0; i < 240; i++) { touch('pointermove', ...at(3.8 * Math.sin(i / 3), 0, 2.4 * Math.cos(i / 4))); if (i % 2) g.tick(1 / 60); } touch('pointerup', ...at(0, 0, 0)); g.sound.play = play; check(notes < 40, 'A wild scribble stays music: ' + notes + ' notes in two seconds');
      run(30); check(C.toy().state().home === 7, 'The whole family comes home'); check(C.toy().resting(), 'The parade ends');
      C.skyRide(); run(1); check(C.toy().state().flying, 'The unicorn flies along the drawing'); run(25); check(!C.toy().state().flying && g.uni.wingKind === g.state().design.wings, 'It lands with its own wings');
    } else {
      C.choose(0); run(3); check(saved().creation?.figures.length === 1, 'One tap makes one figure');
      for (const i of [1, 2, 0]) { C.choose(i); run(3); } check(saved().creation?.figures.join() === 'stegosaur,triceratops,longneck', 'The three newest figures stay');
      // Each move is safe the moment it is taught, and a touch the system takes back undoes only itself.
      const tapToy = () => { const n = saved().creation.moves.length; for (let x = -1.8; x <= 1.8; x += 0.3) for (const y of [0.5, 0.8]) { touch('pointerdown', ...at(x, y, -0.5)); if (saved().creation.moves.length > n) return true; touch('pointerup', ...at(x, y, -0.5)); } return false; };
      run(1); for (let i = 1; i <= 3; i++) { check(tapToy() && saved().creation.moves.length === i, 'Move ' + i + ' is saved at once'); touch('pointerup', 0, 0); run(0.2); }
      if (tapToy()) { touch('pointercancel', 0, 0); check(saved().creation.moves.length === 3, 'A cancelled touch takes back only its own move'); }
      run(14); check(saved().creation.moves.length === 3, 'The routine is still there after the show');
    }
    const kept = JSON.stringify(saved().creation);
    check(!el('toCastle').hidden, 'The castle opens once something is made');
    await press('toCastle'); check(C.inCastle(), 'The castle opens'); run(4); touch('pointerdown', innerWidth / 2, innerHeight / 2); touch('pointerup', 0, 0); run(14);
    await press('replayToy'); run(1); await press('leaveToy'); check(!C.inCastle() && C.isOpen(), 'Back leads from the castle to the toy');
    await press('leaveToy'); check(g.state().mode === 'play' && !C.isOpen(), 'Back leads from the toy to the forest');
    g.draw(); run(0.02);
    check(g.foals.every(f => f.b.group.parent === g.uni.group.parent && Math.abs(f.b.group.scale.x - 1) < 1e-6), 'The family is itself again');
    check(g.uni.group.position.distanceTo(before[0]) < 1, 'The companion waits where it was'); check(JSON.stringify(saved().creation) === kept, 'The creation is still saved');

    // Things seen for the first time still arrive for a dozen visits, then the count stands still.
    { const a = performance.now(); C.refresh(); check(performance.now() - a < 60, 'The forest shows the creation without a pause: ' + Math.round(performance.now() - a) + ' ms'); }
    const m = g.renderer.info.memory; for (let i = 0; i < 3; i++) { await enter(); run(1); g.draw(); await press('leaveToy'); g.draw(); }
    const one = [m.geometries, m.textures]; for (let i = 0; i < 6; i++) { await enter(); run(1); g.draw(); await press('leaveToy'); g.draw(); } check(m.geometries <= one[0] + 8 && m.textures <= one[1] + 2, 'Going in and out does not pile up memory: ' + one + ' to ' + [m.geometries, m.textures]);

    // The last star of a full family earns a bed or a crystal, once.
    const star = g.stars().find(s => !s.got); g.C.x = star.x - 1; g.C.z = star.z; run(2);
    check(saved().decorations === 1 && saved().foals.length === 5 && saved().round === 3 && saved().stars === 0, 'A full family earns the first decoration');
    await enter(); check(g.state().mode === 'play', 'No visits during the party'); run(16); check(saved().decorations === 1, 'Only once');
    return errors;
  } finally { UF.hold = false; }
})('girl');
