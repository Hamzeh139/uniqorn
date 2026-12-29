/* Forest Friends: the family clearing. A place in the forest that remembers what the child made,
   and the door to the toys: the flower parade or the clay workshop, and from there the castle. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const { sin, cos, PI } = Math, V = K.V, put = K.put, ball = K.ball, $ = id => document.getElementById(id), P = L.CLEARING;
  const MOON = '<svg viewBox="0 0 64 64"><path class="moon" d="M40 8a25 25 0 1 0 17 34A21 21 0 0 1 40 8z" fill="#7a6bea"/><g class="sun"><g stroke="#ffb01f" stroke-width="5" stroke-linecap="round"><path d="M32 5v7M32 52v7M5 32h7M52 32h7M13 13l5 5M46 46l5 5M13 51l5-5M46 18l5-5"/></g><circle cx="32" cy="32" r="14" fill="#ffc93a"/></g></svg>';
  const WING = '<svg viewBox="0 0 64 64"><path d="M7 45C6 24 20 9 56 9c1 8-2 13-8 16 3 0 5 0 6 1-2 7-7 10-14 11 2 0 3 1 4 2-5 7-13 9-21 8-5-1-9 1-11 6-2 0-4-3-5-8z" fill="#fff" stroke="#46a8ff" stroke-width="4.5" stroke-linejoin="round"/><path d="M17 40c4-12 14-19 27-21M22 43c4-6 10-10 18-11" fill="none" stroke="#a9d8ff" stroke-width="4" stroke-linecap="round"/></svg>';
  const PRINT = '<svg viewBox="0 0 64 64"><path d="M32 60c-13 0-20-8-20-19 0-10 8-17 20-17s20 7 20 17c0 11-7 19-20 19z" fill="#e58a5c" stroke="#b85f38" stroke-width="3"/><g fill="#e58a5c" stroke="#b85f38" stroke-width="3"><ellipse cx="13" cy="18" rx="7" ry="10" transform="rotate(-22 13 18)"/><ellipse cx="32" cy="12" rx="7.5" ry="10.5"/><ellipse cx="51" cy="18" rx="7" ry="10" transform="rotate(22 51 18)"/></g><path d="M22 38c2-5 6-7 11-7" fill="none" stroke="#ffc7a3" stroke-width="4" stroke-linecap="round"/></svg>';
  const ROAD = '<svg viewBox="0 0 64 64"><path d="M8 54c14 2 18-7 12-14s0-15 12-12 20-2 17-10" fill="none" stroke="#8ad65c" stroke-width="8" stroke-linecap="round"/>' + [[9, 54, '#ff5c93'], [22, 45, '#ff9a3d'], [20, 32, '#ffc42e'], [34, 27, '#46a8ff'], [50, 14, '#a86bff']].map(([x, y, c], i) => [0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.sin(a * PI / 180) * (4 + i * 0.7)).toFixed(1)}" cy="${(y - Math.cos(a * PI / 180) * (4 + i * 0.7)).toFixed(1)}" r="${3.6 + i * 0.5}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${3 + i * 0.4}" fill="#fff3b0"/>`).join('') + '</svg>';

  /** api: scene, forest, fx, sound, dragon, reduced, save, keep(), family(), design(), setNight(on), isNight(), food(canvas, name), leave() */
  UF.Clearing = function (api) {
    const { dragon, sound, save } = api, self = { x: P.x, z: P.z }, glow = { value: 0 }, lit = K.lantern(glow), plain = new T.MeshLambertMaterial({ vertexColors: true });

    // ================================================================ in the forest
    const spot = new T.Group(), floor = L.height(P.x, P.z), at = (x, z) => L.height(P.x + x, P.z + z) - floor; spot.position.set(P.x, floor, P.z); spot.scale.setScalar(1.2); api.scene.add(spot);
    const add = (l, mat) => { const m = new T.Mesh(K.merge(l), mat || plain); m.castShadow = true; spot.add(m); l.forEach(g => g.dispose()); return m; };
    let star; // the thing that asks to be tapped
    if (dragon) {
      const l = [], r = L.rng(5); for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2, x = cos(a) * 2.3, z = sin(a) * 2.0, s = 0.3 + r() * 0.24; if (sin(a) < -0.75) continue; l.push(put(ball(1, 0xc9593f, 0xf2997a, 10), x, at(x, z) + s * 0.25, z, [s * 1.25, s * 0.8, s], 0, r() * 3, 0)); } add(l);
      add([put(ball(1, 0xb9633f, 0xd98a60, 28), 0, 0.02, 0, [1.9, 0.09, 1.6]), put(ball(1, 0xe08c5e, 0xf0aa7e, 28), 0, 0.06, 0, [1.65, 0.09, 1.36])]);
      // a giant footprint with a clay egg in it
      add([[0, 0.12, 0.62, 0.5], [-0.62, -0.5, 0.2, 0.28], [0, -0.68, 0.22, 0.3], [0.62, -0.5, 0.2, 0.28]].map(([x, z, w, d]) => put(ball(1, 0x9a4c2f, 0xb9633f, 16), x, 0.13, z, [w, 0.05, d])));
      star = add([put(ball(0.5, 0xe89468, 0xffd0ac, 22), 0, 0.55, 0, [0.86, 1.14, 0.86]), ...[[0.3, 0.7, 0.28], [-0.28, 0.45, 0.33], [0.05, 0.95, 0.27], [-0.1, 0.2, 0.36], [0.36, 0.35, -0.12]].map(([x, y, z]) => put(ball(0.085, 0xc9593f, undefined, 8), x, y, z, [1, 1, 0.6], 0, Math.atan2(x, z), 0))]); star.position.y = 0.12;
    } else {
      const l = [], cs = [0xffffff, 0xff8fc0, 0xffd84d, 0xb58cff, 0x7cc8ff]; for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + 0.15, x = cos(a) * 2.35, z = sin(a) * 2.05, h = 0.42 + (i * 0.37 % 1) * 0.35, y = at(x, z); if (sin(a) < -0.8) continue; l.push(put(K.paint(new T.CylinderGeometry(0.03, 0.045, h, 6), 0x4fae48), x, y + h / 2, z), put(ball(0.11, 0x5cc152, undefined, 8), x + 0.1, y + h * 0.4, z, [1.3, 0.4, 0.7], 0, 0, 0.5), put(K.flower(0.27, cs[i % 5]), x, y + h, z, 1, 0.55 - (i % 3) * 0.1, 0, 0.2 * cos(a))); } add(l);
      add([put(ball(1, 0x7fd05a, 0xa8e878, 28), 0, 0.0, 0, [2.0, 0.07, 1.75])]);
      const f = [put(K.paint(new T.CylinderGeometry(0.06, 0.1, 1.15, 10), 0x4fae48, 0x74cc5c), 0, 0.57, 0)]; for (const s of [1, -1]) f.push(put(ball(0.3, 0x4fae48, 0x8ade6a, 12), s * 0.3, 0.42, 0, [1.15, 0.22, 0.55], 0, 0, s * 0.55));
      const head = []; for (let i = 0; i < 10; i++) head.push(put(put(ball(0.24, 0xff5c9d, 0xffa9cf, 12), 0, 0.5, 0, [0.82, 1.35, 0.34]), 0, 0, 0, 1, 0, 0, i / 10 * PI * 2)); head.push(put(ball(0.33, 0xffc93a, 0xffec9a, 20), 0, 0, 0.05, [1, 1, 0.55])); for (const s of [1, -1]) head.push(put(ball(0.04, 0x4a2a4c, undefined, 8), s * 0.11, 0.06, 0.21, [0.8, 1.3, 0.6]), put(ball(0.05, 0xff8f9f, undefined, 8), s * 0.2, -0.05, 0.17, [1, 0.6, 0.4]));
      head.push(put(K.paint(new T.TorusGeometry(0.075, 0.016, 6, 14, PI), 0x9a4a5c), 0, -0.04, 0.225, 1, -0.1, 0, PI)); f.push(put(K.merge(head), 0, 1.35, 0.06, 1, -0.22)); star = add(f);
    }
    api.forest.solids.push({ x: P.x, z: P.z, r: dragon ? 0.7 : 0.4, top: 2 });

    // --- what she made last time, and the beds or crystals of a full family
    let keepsake = null; const makeDino = dragon && UF.makeDinoFactory(), decor = L.RAINBOW.map((c, i) => {
      const a = PI * (0.18 + i * 0.107) + PI, x = cos(a) * 3.0, z = sin(a) * -2.7, l = [];
      if (dragon) for (let j = 0; j < 4; j++) { const h = 0.4 + (j * 0.37 % 1) * 0.5; l.push(put(K.paint(new T.CylinderGeometry(0.02, 0.12, h, 6), c, new T.Color(c).lerp(new T.Color(0xffffff), 0.6)), sin(j * 2.5) * 0.2, h / 2, cos(j * 2.5) * 0.16, 1, cos(j * 2.5) * 0.3, 0, -sin(j * 2.5) * 0.3)); }
      else for (let j = 0; j < 7; j++) { const q = j * 2.4, d = 0.1 + (j % 3) * 0.12; l.push(put(K.flower(0.13, c), sin(q) * d, 0.2, cos(q) * d, 1, 0.35)); }
      const m = new T.Mesh(K.merge(l), lit); m.position.set(x, at(x, z), z); m.castShadow = true; m.visible = false; spot.add(m); return { m, s: 0 };
    });
    function forget() { if (!keepsake) return; spot.remove(keepsake); if (!dragon) keepsake.children.forEach(o => { o.geometry.dispose(); o.dispose(); }); keepsake = null; }
    /** Put the newest creation out where it can be seen from the path. */
    self.refresh = () => {
      forget(); const c = save.creation; if (!c) return; keepsake = new T.Group(); spot.add(keepsake);
      if (dragon) c.figures.forEach((type, i) => { const m = makeDino(type), x = (i - (c.figures.length - 1) / 2) * 1.05, z = -1.75; m.scale.setScalar(0.42); m.position.set(x, at(x, z) + 0.05, z); m.rotation.y = PI + (i - 1) * -0.35; keepsake.add(m); });
      else { // one flower and one heart of gold, drawn many times
        const n = c.points.length, petals = new T.InstancedMesh(UF.paradeFlower(c.color), lit, n), middle = new T.InstancedMesh(ball(0.045, 0xffe06a, undefined, 6), lit, n), m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(-0.25, 0, 0)), one = V(1, 1, 1), some = V(0.8, 0.8, 0.8), o = V(0, 0, 0);
        c.points.forEach((p, i) => { const x = -p[0] * 0.44, z = -p[1] * 0.4 - 1.35, y = at(x, z); petals.setMatrixAt(i, m.compose(o.set(x, y + 0.14, z), q, some)); petals.setColorAt(i, K.mix(L.PARTS.hair[c.color], n > 1 ? i / (n - 1) : 0)); middle.setMatrixAt(i, m.compose(o.set(x, y + 0.17, z), q, one)); });
        for (const f of [petals, middle]) { f.frustumCulled = false; keepsake.add(f); } petals.castShadow = true;
      }
    };
    self.refresh();
    /** For the finger in the forest: where to aim, and how big it is. */
    self.target = { x: P.x, y: floor + (dragon ? 0.9 : 1.4), z: P.z, r: 1.3 };
    let bounce = 9; self.poke = () => { bounce = 0; };
    self.roam = (dt, clock) => { // while the game is in the forest
      glow.value = api.forest.night * 0.8; bounce += dt; const e = Math.exp(-bounce * 4) * sin(bounce * 18) * 0.25, call = save.creation || api.reduced ? 0 : Math.max(0, sin(clock * 1.3) - 0.45) * 0.35;
      star.scale.set(1 - e * 0.5, 1 + e + call * 0.12 * sin(clock * 12), 1 - e * 0.5); star.rotation.z = sin(clock * (dragon ? 7 : 1.6)) * (dragon ? 0.03 + call * 0.4 : 0.05 + call * 0.12);
      decor.forEach((d, i) => { const w = i < save.decorations ? 1 : 0; d.m.visible = w > 0; d.s = L.damp(d.s, w, 2.4, dt); d.m.scale.setScalar(Math.max(0.001, d.s)); });
    };

    // ================================================================ the toy, and the castle behind it
    const box = $('activity'), btn = { leave: $('leaveToy'), replay: $('replayToy'), sky: $('toySky'), ride: $('skyRide'), castle: $('toCastle'), food: $('toyFood'), choices: $('choices') }, hand = document.createElement('div');
    hand.id = 'toyHand'; hand.setAttribute('aria-hidden', 'true'); hand.innerHTML = $('hand').innerHTML; box.append(hand); btn.sky.innerHTML = MOON; btn.ride.innerHTML = WING; $('clearingBtn').innerHTML = dragon ? PRINT : ROAD;
    let stage = null, toy = null, toys = {}, castle = null, court = false, size = [1, 1, 1], family = [], open = false; const p = V(0, 0, 0);
    let shown = -1; self.isOpen = () => open;
    function build(kind) {
      if (!stage) stage = new UF.Stage({ dragon, sound, reduced: api.reduced }); if (toys[kind]) { toy = toys[kind]; return; }
      toy = toys[kind] = new (kind === 'bath' ? UF.Bath : dragon ? UF.Clay : UF.Parade)({ stage, sound, reduced: api.reduced }); toy.onClean = () => { api.washed(); buttons(); }; toy.onCreate = c => { save.creation = c; api.keep(); buttons(); }; toy.onTreat = () => { api.treat(null); btn.food.hidden = true; }; }
    function buttons() {
      const made = toy.bath ? toy.resting() : !!save.creation; btn.castle.hidden = court || toy.bath || !made; btn.ride.hidden = court || !toy.skyRide || !made; btn.replay.hidden = !court && !made;
      [...btn.choices.children].forEach((b, i) => { b.setAttribute('aria-pressed', String(toy.selected() === i)); });
    }
    function fit() {
      if (!open) return; const [w, h, ratio] = size;
      if (stage) { const low = btn.leave.getBoundingClientRect(), high = btn.sky.getBoundingClientRect(); stage.fit(w, h, ratio, high.height ? high.bottom + 6 : 90, low.height ? h - low.top + 4 : 110); }
      if (castle) { const c = castle.camera, half = Math.max(3.55, 5.15 / (w / h)); const low = 3.55 + (2 * half - 7.1) * 0.24; c.bottom = -low; c.top = 2 * half - low; c.right = half * w / h; /* on a tall screen the extra room is sky */ c.left = -c.right; c.updateProjectionMatrix(); }
    }
    self.resize = (w, h, ratio) => { size = [w, h, ratio]; fit(); };
    function toToy() {
      court = false; box.classList.remove('court'); stage.borrow(family); stage.setNight(api.isNight(), true); stage.decorate(save.decorations); const treat = toy.bath ? null : api.treat();
      toy.start({ creation: save.creation, family, food: treat, design: api.design(), coat: api.coat });
      btn.choices.textContent = ''; toy.choices.forEach(({ label, svg }, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'round mid'; b.dataset.i = i; b.setAttribute('aria-label', label); b.innerHTML = svg; btn.choices.append(b); });
      btn.food.hidden = !treat; if (treat) api.food(btn.food, treat); buttons(); fit();
    }
    /** kind: 'make' for the parade or the clay, 'bath' for the tub. */
    self.enter = (kind = 'make') => { open = true; box.hidden = false; family = api.family(); build(kind); toToy(); };
    function stopToy() { toy.leave(); stage.giveBack(); }
    self.leave = () => { if (!open) return; if (court) castle.leave(); else stopToy(); open = court = false; box.classList.remove('court'); box.hidden = true; family = []; self.refresh(); };
    self.toCastle = () => { if (court || toy.bath || !save.creation) return; stopToy(); if (!castle) castle = UF.Castle({ dragon, sound, reduced: api.reduced }); court = true; box.classList.add('court'); castle.start(save.creation, family); buttons(); fit(); };
    self.fromCastle = () => { if (!court) return; castle.leave(); toToy(); };
    self.inCastle = () => court;

    // --- fingers and buttons
    const ndc = (x, y) => [x / size[0] * 2 - 1, 1 - y / size[1] * 2];
    self.down = (x, y) => { const [nx, ny] = ndc(x, y); if (court) { const c = castle.camera; p.set(nx, ny, 0).unproject(c); castle.touch(p.x, 2.8 + L.lerp(c.bottom, c.top, (ny + 1) / 2)); } else toy.down(nx, ny); };
    self.move = (x, y) => { if (!court) toy.move(...ndc(x, y)); };
    self.up = cancelled => { if (open && !court) { toy.up(cancelled); buttons(); } };
    self.choose = i => { if (!court) { toy.choose(i); buttons(); } };
    self.replay = () => { if (court) castle.replay(); else toy.replay(); };
    self.skyRide = () => { if (!court && toy.skyRide) toy.skyRide(); };
    self.sky = () => { api.setNight(!api.isNight()); if (stage) stage.setNight(api.isNight()); };

    // --- each moment
    self.update = dt => {
      if (court) { castle.update(dt); hand.classList.remove('on'); return; }
      stage.update(dt); toy.update(dt); btn.replay.classList.toggle('call-me', toy.resting()); if (toy.bath && toy.selected() !== shown) { shown = toy.selected(); buttons(); } const h = toy.hint(); hand.classList.toggle('on', !!h);
      if (h) { p.set(h.x, h.y, h.z).project(stage.camera); hand.style.transform = `translate(${((p.x + 1) / 2 * size[0]).toFixed(1)}px, ${((1 - p.y) / 2 * size[1]).toFixed(1)}px)`; }
    };
    self.draw = renderer => { if (court) renderer.render(castle.scene, castle.camera); else renderer.render(stage.scene, stage.camera); };
    self.night = () => court ? 1 : stage ? stage.night : 0;
    /** For the tests. */
    self.toy = () => toy; self.stage = () => stage;
    return self;
  };
})();
