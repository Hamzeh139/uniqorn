// Run in the console of a fresh, disposable localhost profile, like gameplay.js. Change 'girl' on the last line to 'boy' for the dragon.
// Rain, mud, bath, slide, snow and ice. Returns a list of failures, or [] on success.
(async player => {
  'use strict';
  const KEY = UF.logic.PLAYERS[player].key, L = UF.logic, errors = [], check = (ok, what) => { if (!ok) errors.push(what); };
  if (!['127.0.0.1', 'localhost'].includes(location.hostname) || UF.game || localStorage.getItem(KEY)) throw Error('Use a fresh localhost profile with an empty game save.');
  const look = { ...L.DEFAULT, shape: 1 }; localStorage.setItem(KEY, JSON.stringify({ design: L.PLAYERS[player].design, foals: [look, look] })); UF.hold = true;
  const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
  document.querySelector('[data-player="' + player + '"]').click(); await wait(450); await frame();
  const g = UF.game, { U, C, weather: W } = g, view = g.renderer.domElement, el = id => document.getElementById(id), run = s => { for (let i = 0; i < s * 60; i++) g.tick(1 / 60); };
  const press = async id => { el(id).click(); await wait(360); await frame(); }, place = (e, x, z) => Object.assign(e, { x, z, y: L.height(x, z), air: false, vy: 0, sp: 0, slope: 0 });
  const touch = (type, x, y) => view.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 5, bubbles: true }));
  run(0.5);
  try {
    // rain, mud
    el('weatherBtn').click(); run(5); check(W.kind === 1 && g.forest.rain > 0.9 && W.wet > 0.9, 'The first tap brings rain and puddles');
    const q = W.puddles[0]; place(C, q.x + 4, q.z - 3); place(U, q.x + 9, q.z - 6); run(1); touch('pointerdown', ...g.screen(q.x, q.y, q.z)); touch('pointerup', 0, 0); run(3.5); check(g.mud() > 0.3, 'Tapping a puddle ends in a muddy jump: ' + g.mud());
    run(0.2); check(!el('bathBtn').hidden, 'A muddy friend is offered a bath'); const before = localStorage.getItem(KEY);
    // bath
    await press('bathBtn'); run(0.5); const toy = g.clearing.toy(); check(g.state().mode === 'toy' && toy.bath && toy.state().mud > 0.3, 'The bath opens with the mud on'); check(el('toCastle').hidden, 'No castle in the bath');
    run(3); check(!!toy.hint(), 'A hand shows where to rub'); touch('pointerdown', innerWidth / 2, innerHeight * 0.48); const tools = new Set(); let i = 0;
    for (; i < 60 * 45 && !toy.resting(); i++) { touch('pointermove', innerWidth * (0.5 + 0.25 * Math.sin(i / 11)), innerHeight * (0.49 + 0.17 * Math.cos(i / 17))); g.tick(1 / 60); tools.add(toy.state().tool); } touch('pointerup', 0, 0);
    check(toy.resting() && tools.size === 3, 'Rubbing on is enough to get clean: ' + (i / 60).toFixed(0) + ' s'); check(toy.state().mud < 0.01 && toy.state().foam < 0.01, 'Nothing stays on the coat');
    run(0.1); check(!el('replayToy').hidden, 'Dirty again is possible'); await press('leaveToy'); run(0.2); check(g.state().mode === 'play' && g.mud() === 0 && el('bathBtn').hidden, 'Clean in the forest'); check(localStorage.getItem(KEY) === before, 'Weather and bath save nothing');
    // the slide: only after rain, on foot and riding
    check(!W.slide.on, 'No slide while it rains'); W.set(0); run(5); check(W.slide.on && W.slide.s > 0.98, 'Sunshine after rain brings the rainbow down');
    const { a, b } = L.SLIDE; for (const mounted of [false, true]) { if (mounted) { place(U, C.x + 1, C.z); g.getOn(); run(2); check(g.state().riding, 'On the back'); } const e = mounted ? U : C; place(e, a[0] - 3, a[1] - 3); run(3.2); g.go(a[0], a[1]); let top = 0, on = false; for (let k = 0; k < 60 * 14; k++) { g.tick(1 / 60); if (g.riding()) { on = true; for (const id of ['offBtn', 'flyBtn', 'jumpBtn', 'rideBtn', 'callBtn']) if (k % 40 === 0) el(id).click(); } top = Math.max(top, e.y); if (on && !g.riding() && !e.air) break; }
      check(on && top > 5, (mounted ? 'Riding' : 'Walking') + ' over the rainbow: ' + top.toFixed(1)); check(Math.hypot(e.x - b[0], e.z - b[1]) < 9 && !e.air && Math.abs(e.y - L.height(e.x, e.z)) < 0.05, 'It ends on the ground at the other foot: ' + [e.x.toFixed(1), e.y.toFixed(2), e.z.toFixed(1), e.air, L.height(e.x, e.z).toFixed(2)]); check(g.state().riding === mounted, 'Nobody falls off'); check(!g.riding(), 'Off means off'); let more = false; for (let k = 0; k < 60 * 6; k++) { g.tick(1 / 60); if (g.riding()) more = true; } check(!more, 'The rainbow lets go of her'); check(g.foals.every(f => !f.air || f.y - L.height(f.x, f.z) < 5), 'The babies come down too'); }
    g.getOff(); run(1.5);
    // snow, ice, friends
    W.set(1); run(2); W.set(2); run(7); check(g.forest.snow > 0.9 && W.wet < 0.05 && !W.slide.on, 'Snow covers the puddles'); const lake = L.PONDS[0]; place(C, lake.x, lake.z); run(0.2); check(Math.abs(C.y - lake.water) < 0.1, 'The ice carries her');
    const pond = L.PONDS[1], hair = g.state().design.hair; place(U, pond.x, pond.z); run(0.3); check(pond.hair === hair || g.state().design.hair === pond.hair, 'Colour ponds stay warm');
    const h = W.heaps[0]; place(C, h.x - 1, h.z - 6); place(U, h.x - 6, h.z - 8); run(2); for (let k = 0; k < 3; k++) { touch('pointerdown', ...g.screen(h.x, h.y + 0.6, h.z)); touch('pointerup', 0, 0); run(0.5); } check(h.stage === 3 && W.friends() === 1, 'Three taps make a snow friend: ' + h.stage); W.touchHeap(0); check(h.stage === 3 && h.joy > 0, 'It answers');
    W.set(0); run(6); check(W.friends() === 0 && h.bloom.visible, 'It leaves a flower'); check(!W.slide.on, 'No slide after snow');
    // round and round
    const m = g.renderer.info.memory; for (let k = 0; k < 6; k++) { el('weatherBtn').click(); run(2); for (const x of [0, 1, 2]) for (let j = 0; j < 3; j++) W.touchHeap(x); g.draw(); } const one = [m.geometries, m.textures]; for (let k = 0; k < 9; k++) { el('weatherBtn').click(); run(2); for (const x of [0, 1, 2]) for (let j = 0; j < 3; j++) W.touchHeap(x); g.draw(); } check(m.geometries <= one[0] + 8 && m.textures <= one[1] + 2, 'Weather does not pile up memory: ' + one + ' to ' + [m.geometries, m.textures]);
    return errors;
  } finally { UF.hold = false; }
})('girl');
