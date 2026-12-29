/* Forest Friends: paint a parade. A finger draws a road of flowers, and the family trots along it.
   Any scribble works. A tap makes a loop. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const { sin, cos, PI, min, max } = Math, V = K.V, put = K.put, ball = K.ball, clamp = L.clamp, lerp = L.lerp, smooth = L.smooth, damp = L.damp, KD = UF.KIND, HAIR = L.PARTS.hair;
  const MOST = 48, GAP = 0.21, LEAD = 0.72, BABY = 0.84;

  // Every colour has its own flower, so that nobody has to tell colours apart: heart, star, bell, clover, sun, daisy.
  const SHAPE = ['heart', 'star', 'bell', 'clover', 'clover', 'sun', 'sun', 'daisy', 'daisy', 'heart', 'sun', 'star'];
  const HEAD = {
    heart: () => K.merge(Array.from({ length: 5 }, (_, i) => { const g = K.paint(K.solid(K.heartShape(0.062), 0.012, 0.012, true), 0xffffff); put(g, 0, 0.115, 0, 1, 0, 0, PI); return put(put(g, 0, 0, 0, 1, PI / 2 - 0.25), 0, 0, 0, 1, 0, i * PI * 0.4); })),
    star: () => put(put(K.paint(K.solid(K.starShape(0.125, 0.52), 0.03, 0.026), 0xffffff), 0, 0, 0, 1, -PI / 2), 0, -0.035, 0),
    bell: () => K.merge(Array.from({ length: 4 }, (_, i) => { const g = new T.LatheGeometry([[0.088, -0.03], [0.062, 0.02], [0.055, 0.07], [0.03, 0.115], [0, 0.12]].map(p => new T.Vector2(p[0], p[1])), 10); g.deleteAttribute('uv'); return put(put(K.paint(g, 0xffffff), 0, 0, 0.1, 1.05, 0.55), 0, 0.02, 0, 1, 0, i * PI / 2); })),
    clover: () => K.merge(Array.from({ length: 4 }, (_, i) => put(ball(0.082, 0xffffff, undefined, 10), cos(i * PI / 2 + 0.6) * 0.085, 0, sin(i * PI / 2 + 0.6) * 0.085, [1, 0.42, 1]))),
    sun: () => K.merge(Array.from({ length: 11 }, (_, i) => put(put(ball(0.05, 0xffffff, undefined, 8), 0, 0, 0.12, [0.62, 0.35, 1.3]), 0, 0, 0, 1, 0, i / 11 * PI * 2))),
    daisy: () => K.merge(Array.from({ length: 6 }, (_, i) => put(put(ball(0.062, 0xffffff, undefined, 9), 0, 0, 0.1, [0.95, 0.4, 1.15]), 0, 0, 0, 1, 0, i / 6 * PI * 2)))
  };
  const PETAL = { // the same shapes for the buttons
    heart: '<path d="M32 30C17 22 21 6 32 14 43 6 47 22 32 30z"/>', star: '<path d="m32 5 6 18-6 9-6-9z"/>', bell: '<path d="M32 31c-3-5-10-9-9-15 2-9 16-9 18 0 1 6-6 10-9 15z"/>', clover: '<circle cx="32" cy="18" r="11"/>', sun: '<ellipse cx="32" cy="15" rx="4.500" ry="11"/>'.replace('.500', '.5'), daisy: '<ellipse cx="32" cy="17" rx="8" ry="11"/>'
  }, COUNT = { heart: 5, star: 5, bell: 4, clover: 4, sun: 11, daisy: 6 };
  function picture(color) {
    const kind = SHAPE[color], n = COUNT[kind]; let petals = '';
    for (let i = 0; i < n; i++) petals += `<g transform="rotate(${(i * 360 / n).toFixed(1)} 32 32)" fill="#${K.mix(HAIR[color], n > 1 ? i / (n - 1) : 0).getHexString()}">${PETAL[kind]}</g>`;
    return `<svg viewBox="0 0 64 64" stroke="rgba(80,40,110,.28)" stroke-width="1.5" stroke-linejoin="round">${petals}<circle cx="32" cy="32" r="8" fill="#ffd23f" stroke="#e8a21a" stroke-width="2"/></svg>`;
  }

  /** stage: UF.Stage. See clay.js for the other toy with the same buttons. */
  UF.Parade = function ({ stage, sound, reduced }) {
    const { scene, fx } = stage, self = { choices: [], onCreate: null, onTreat: null }, glow = { value: 0 };
    const petalMat = K.lantern(glow), plain = new T.MeshLambertMaterial({ vertexColors: true }), root = new T.Group(); scene.add(root); root.visible = false;

    // ---------------------------------------------------------------- flowers
    const heads = {}, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), p0 = V(0, 0, 0), s0 = V(1, 1, 1), tint = new T.Color(), white = new T.Color(1, 1, 1);
    const many = (g, m) => { const o = new T.InstancedMesh(g, m, MOST); o.count = 0; o.frustumCulled = false; o.castShadow = true; for (let i = 0; i < MOST; i++) o.setColorAt(i, white); root.add(o); return o; };
    const hearts = many(ball(0.058, 0xffd23f, 0xfff0a0, 9), petalMat), stems = many(K.merge([put(K.paint(new T.CylinderGeometry(0.014, 0.02, 1, 5), 0x4fae48), 0, 0.5, 0), put(ball(0.06, 0x5cc152, undefined, 6), 0.05, 0.34, 0, [1.1, 0.4, 0.6], 0, 0, 0.5)]), plain);
    const flowers = Array.from({ length: MOST }, () => ({ x: 0, z: 0, tx: 0, tz: 0, s: 0, on: false, t: 9, a: 0 })); let live = 0, color = 8, lift = 0, lifted = false;
    const head = () => { const k = SHAPE[color]; if (!heads[k]) heads[k] = many(HEAD[k](), petalMat); for (const n in heads) heads[n].visible = n === k; return heads[k]; };
    function paintFlowers() { const h = head(); for (let i = 0; i < MOST; i++) h.setColorAt(i, tint.copy(K.mix(HAIR[color], live > 1 ? i / (live - 1) : 0))); h.instanceColor.needsUpdate = true; }
    // Many flowers can open in one moment. One note at a time is music, and kinder to a small tablet.
    let rung = -1; const ring = n => { if (clock - rung < 0.06 && clock >= rung) return; rung = clock; sound.play('petal', n); };
    const shade = k => '#' + K.mix(HAIR[color], k).getHexString(), pitch = z => Math.round(clamp((2.6 - z) / 5.2, 0, 1) * 10);
    function grow(x, z, quiet) { const f = flowers[live], i = live++; f.x = f.tx = x; f.z = f.tz = z; f.s = 0; f.on = true; f.t = 0; f.a = i * 2.4; if (!quiet) { ring(pitch(z)); fx.puff(KD.petal, x, 0.3, z, { n: 3, color: shade(i / 24 % 1), size: 0.13, spread: 0.8, up: 1.1, grav: 2, life: 0.7, spin: 5 }); } }
    function clear(show) { if (show) for (let i = 0; i < live; i += 2) fx.puff(KD.petal, flowers[i].x, 0.3, flowers[i].z, { n: 2, color: shade(i / MOST), size: 0.15, spread: 1.3, up: 1.6, grav: 2.4, life: 0.8, spin: 6 }); live = 0; flowers.forEach(f => { f.on = false; }); }
    /** Move every flower to its place on the finished road. */
    function settle(points) { while (live < points.length) grow(points[live][0], points[live][1], true); live = points.length; points.forEach((p, i) => { flowers[i].tx = p[0]; flowers[i].tz = p[1]; }); paintFlowers(); }
    const kick = i => { flowers[i].t = 0.0001; };
    function drawFlowers(dt, clock) {
      const h = head(); lift = damp(lift, lifted ? 1 : 0, 3, dt); h.count = hearts.count = stems.count = live;
      for (let i = 0; i < live; i++) {
        const f = flowers[i]; f.x = damp(f.x, f.tx, 9, dt); f.z = damp(f.z, f.tz, 9, dt); f.s = damp(f.s, 1, 9, dt); f.t += dt;
        // At night they let go of their stems and float like lanterns. For a flight they rise higher.
        const pop = f.s * (1 + sin(min(1, f.t * 2.2) * PI) * 0.45), sway = reduced ? 0 : 1, up = max(stage.night * 0.42, lift * 1.15), y = 0.24 * f.s + up + sin(clock * 1.7 + i * 0.7) * (0.015 + up * 0.1) * sway;
        M.compose(p0.set(f.x, y, f.z), Q.setFromEuler(E.set(0.5 + sin(clock * 2 + i) * 0.1 * sway, sin(f.a) * 0.4 + (up > 0.1 ? clock * 0.5 * sway : 0), 0)), s0.setScalar(pop * (i % 2 ? 0.92 : 1.32))); h.setMatrixAt(i, M); hearts.setMatrixAt(i, M);
        M.compose(p0.set(f.x, 0, f.z), Q.setFromEuler(E.set(0, f.a, 0)), s0.set(1, 0.24 * f.s * (1 - min(1, up * 2.6) * 0.7), 1)); stems.setMatrixAt(i, M);
      }
      h.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
    }

    // ---------------------------------------------------------------- the big flower at the end, the arch, the bunny, the butterfly
    const big = new T.Group(); { const l = []; for (let i = 0; i < 9; i++) l.push(put(put(ball(0.17, 0xffffff, undefined, 12), 0, 0, 0.36, [0.95, 0.32, 1.35]), 0, 0, 0, 1, 0, i / 9 * PI * 2)); const m = new T.Mesh(K.merge(l), K.lantern(glow)); const c = new T.Mesh(ball(0.24, 0xffc93a, 0xfff0a0, 18), petalMat); c.scale.y = 0.62; m.castShadow = true; big.add(m, c); big.position.y = 0.13; root.add(big); big.petals = m; }
    let bigS = 0, bigT = 9, bigWant = 0;
    const arch = (() => { const l = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI, x = cos(a) * 0.74, y = sin(a) * 1.42; l.push(put(ball(0.15, 0x3f9e4a, 0x8ad65c, 9), x, y, 0, [1, 1, 0.9])); if (i % 2 === 0) l.push(put(K.flower(0.1, L.RAINBOW[i / 2 % 7]), x * 1.06, y * 1.04, 0.13, 1, PI / 2)); } const m = new T.Mesh(K.merge(l), plain); m.castShadow = true; m.visible = false; root.add(m); return m; })(); let archS = 0, archOn = false;
    const bunny = new T.Mesh(UF.bunnyModel(0xffffff), plain); bunny.castShadow = true; root.add(bunny);
    const fly = UF.flutterModel([0xffe25a, 0xffffff], true); fly.scale.setScalar(1.15); root.add(fly); const fp = V(0, 2, -2), nose = V(0, 0, 0); let host = null;

    // --- bubbles and apples for the treats
    const bubbles = Array.from({ length: 10 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(0.24, 18, 12), new T.MeshStandardMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.38, roughness: 0.1, depthWrite: false })), q = new T.Mesh(ball(0.075, L.RAINBOW[i % 7], undefined, 8), plain); q.scale.set(1, 0.4, 0.7); m.add(q); m.visible = false; m.renderOrder = 3; root.add(m); return { m, on: false, t: 0, vx: 0 }; });
    const blow = (x, z) => { const b = bubbles.find(q => !q.on); if (!b) return; b.on = true; b.t = 0; b.vx = (Math.random() - 0.5) * 0.4; b.m.visible = true; b.m.position.set(x, 0.35, z); sound.play('bubble'); };
    const burstBubble = b => { b.on = b.m.visible = false; const p = b.m.position; sound.play('pop'); fx.puff(KD.bubble, p.x, p.y, p.z, { n: 6, color: 0xffffff, size: 0.16, spread: 1.4, life: 0.5 }); fx.puff(KD.petal, p.x, p.y, p.z, { n: 6, color: L.RAINBOW, size: 0.16, spread: 1.2, up: 0.4, grav: 1.6, life: 1.1, spin: 5 }); };
    const apples = [0, 1, 2].map(() => { const m = UF.food('apple'); m.visible = false; root.add(m); return { m, t: 0, on: false }; });

    // ---------------------------------------------------------------- who walks
    // Places at the back of the lawn, behind where the finger draws.
    const HOME = [[-2.55, -3.05, 0.35], [-1.15, -2.8, 0.2], [0.15, -3.15, 0], [1.4, -3.1, -0.15], [2.65, -3.0, -0.3], [-4.0, -2.75, 0.6], [3.85, -2.7, -0.5]];
    let family = [], team = [], creation = null, state = 'idle', clock = 0, stateT = 0, treat = null, gag = 'bounce', flying = false, wings = 0, ended = false;
    const enter = s => { state = s; stateT = 0; };
    const doOne = (w, name) => { if (w.actor) { w.actor.play(name, true); w.actor.smile(1.4); } else w.joy = 1; };

    // --- the road: a smooth line through the flowers, cut into short equal steps
    let road = [], length = 0, cross = -1, passed = 0; const STEP = 0.07;
    function pave(points) {
      const c = new T.CatmullRomCurve3(points.map(p => V(p[0], 0, p[1])), false, 'centripetal'); length = max(0.3, c.getLength()); c.arcLengthDivisions = 400; c.updateArcLengths(); const n = Math.ceil(length / STEP); road = c.getSpacedPoints(n).map(p => [p.x, p.z]); length = n * STEP; gag = L.flowerGag(points); cross = -1;
      if (gag === 'cross') { let best = 9; for (let i = 0; i < road.length; i += 2) for (let j = i + 14; j < road.length; j += 2) { const d = Math.hypot(road[i][0] - road[j][0], road[i][1] - road[j][1]); if (d < best) { best = d; cross = i; } } const a = road[cross], b = road[min(road.length - 1, cross + 2)]; arch.position.set(a[0], 0, a[1]); arch.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); }
    }
    const along = d => { const q = clamp(d / STEP, 0, road.length - 1), i = min(road.length - 2, Math.floor(q)), t = q - i; return [lerp(road[i][0], road[i + 1][0], t), lerp(road[i][1], road[i + 1][1], t)]; };

    // ---------------------------------------------------------------- the parade
    let D = 0, zip = 0;
    function run(inAir) {
      if (!creation) return; settle(creation.points); pave(creation.points); flying = !!inAir && !!team[0].actor; lifted = flying; passed = 0; zip = 0; ended = false; host = null; archOn = gag === 'cross'; bigWant = treat === 'cupcake' ? 2.1 : 1;
      const e = road[road.length - 1]; big.position.x = e[0]; big.position.z = e[1]; big.petals.material.color.set(shade(1)).lerp(white, 0.2); let far = 0;
      team.forEach(w => { w.mode = 'go'; w.from = [w.x, w.z]; w.lead = Math.hypot(road[0][0] - w.x, road[0][1] - w.z); w.spun = false; far = max(far, w.i === 0 ? w.lead : 0); }); D = -far; pace = max(2.2, length / 9);
      if (flying) { const a = team[0].actor; wings = a.wingKind; if (!wings) a.setWings(2); a.smile(2); }
      sound.play(flying ? 'magic' : 'jump'); enter('run');
    }
    let pace = 2.2;
    function land() { if (!flying) return; flying = lifted = false; const a = team[0].actor; if (!wings) a.setWings(0); }
    function step(dt) {
      const last = team[team.length - 1];
      if (state === 'run') {
        D += pace * dt; if (treat === 'carrot') zip = damp(zip, D > 0 && D < length * 0.75 ? 2.6 : 0, 2.5, dt);
        // each flower rings as the leader passes
        const front = min(length, D + zip), at = Math.floor(front / length * (live - 1)); while (front > 0 && passed <= at && passed < live) { kick(passed); if (passed % 2 === 0) { const f = flowers[passed]; sound.play('petal', pitch(f.z)); fx.puff(KD.petal, f.x, 0.3, f.z, { n: 3, color: shade(passed / live), size: 0.15, spread: 0.9, up: 1.5, grav: 2, life: 0.9, spin: 5 }); if (treat === 'melon' && passed % 6 === 0) blow(f.x, f.z); if (treat === 'apple' && passed % 12 === 4) { const a = apples.find(q => !q.on); if (a) { a.on = true; a.t = 0; a.m.position.set(f.x + 0.3, 0, f.z + 0.1); a.m.visible = true; } } } passed++; }
      }
      let home = 0;
      for (const w of team) {
        const x = w.x, z = w.z; let speed = 0, air = false, turn = 0; w.y = 0;
        if (w.mode === 'go') {
          const d = D + (w.i === 0 ? zip : 0) - w.gap; let p;
          if (d <= -w.lead) p = w.from; else if (d < 0) { const t = 1 + d / max(0.01, w.lead); p = [lerp(w.from[0], road[0][0], t), lerp(w.from[1], road[0][1], t)]; } else p = along(d);
          if (!w.actor && gag === 'zigzag' && d > 0) { const s = sin(d * 5) * 0.34, h = w.yaw + PI / 2; p = [p[0] + sin(h) * s, p[1] + cos(h) * s]; }
          w.x = p[0]; w.z = p[1]; const dx = w.x - x, dz = w.z - z, m = Math.hypot(dx, dz); speed = m / dt; if (m > 0.002) { const want = Math.atan2(dx, dz), off = L.wrap(want - w.yaw); turn = clamp(off * 2, -1, 1); w.yaw = L.dampAngle(w.yaw, want, 9, dt); }
          if (gag === 'loop' && !w.spun && d > length * (0.4 + (w.i % 3) * 0.06) && !(flying && w.i === 0)) { w.spun = true; doOne(w, 'twirl'); }
          if (flying && w.i === 0) { w.y = 1.35 * smooth(-w.lead, 0.4, d) + 0.2; if (Math.random() < 0.5) fx.puff(KD.glint, w.x, w.y + 0.3, w.z, { color: L.RAINBOW, size: 0.22, spread: 0.4, grav: 0.5, life: 0.8 }); }
          if (treat === 'lolly' && speed > 0.5) fx.puff(KD.dot, w.x, 0.16 + w.y, w.z, { color: L.RAINBOW[w.i % 7], size: 0.3, spread: 0.05, life: 1.7, drag: 0.4 });
          // The big flower throws everyone gently back home.
          if (d >= length) { w.mode = 'toss'; w.t = 0; w.from = [w.x, w.z]; w.y0 = w.y; bigT = 0; if (!(flying && w.i === 0)) { sound.play('boing'); doOne(w, 'twirl'); } fx.puff(KD.petal, w.x, 0.4, w.z, { n: 14, color: [shade(0), shade(0.5), shade(1), 0xffffff], size: 0.22, spread: 2, up: 2.6, grav: 2.6, life: 1.3, spin: 6 }); }
        }
        if (w.mode === 'toss') {
          w.t += dt / (flying && w.i === 0 ? 1.9 : 1.25); const t = min(1, w.t), e = smooth(0, 1, t), hop = reduced ? 0.35 : treat === 'cupcake' ? 2.3 : gag === 'bounce' ? 1.55 : 1.15; w.x = lerp(w.from[0], w.home[0], e); w.z = lerp(w.from[1], w.home[1], e); w.y = lerp(w.y0, 0, e) + 4 * hop * t * (1 - t) * (flying && w.i === 0 ? 0.25 : 1); air = true; w.yaw = L.dampAngle(w.yaw, w.home[2], 4, dt);
          if (t >= 1) { w.mode = 'home'; w.y = 0; if (flying && w.i === 0) land(); sound.play('pop'); fx.puff(KD.dot, w.x, 0.08, w.z, { n: 6, color: 0xf3ead2, size: 0.2, spread: 1, up: 0.4, life: 0.5 }); }
        }
        if (w.mode === 'home') { home++; w.x = damp(w.x, w.home[0], 5, dt); w.z = damp(w.z, w.home[1], 5, dt); w.yaw = L.dampAngle(w.yaw, w.home[2], 4, dt); }
        w.speed = damp(w.speed, speed, 12, dt); w.joy = max(0, w.joy - dt * 1.1);
        if (w.actor) {
          const s = w.i === 0 ? LEAD : BABY; stage.pose(w.slot, w.x, w.y, w.z, w.yaw, s);
          // While she draws, everyone watches her finger.
          let look = { x: 0.08, y: 0 }; if (state === 'draw' && finger) look = { x: 0.25, y: clamp(L.wrap(Math.atan2(finger.x - w.x, finger.z - w.z) - w.yaw), -1, 1) };
          w.actor.update(dt, { speed: air ? 0 : w.speed / s, turn, air: air && !(flying && w.i === 0), fly: flying && w.i === 0, look: w.mode === 'home' || w.speed < 0.2 ? look : null, rest: false });
        } else hopping(w, dt);
      }
      if (state === 'run' && home === team.length && last.mode === 'home') {
        enter('rest'); if (!ended) { ended = true; stage.wave(); sound.play('star'); team.forEach(w => doOne(w, 'nod')); const near = team[Math.floor(Math.random() * team.length)]; host = near; if (treat) { treat = null; if (self.onTreat) self.onTreat(); } }
      }
    }
    function hopping(w, dt) { // the bunny
      const fast = w.speed > 0.25, was = w.hop; w.hop = (w.hop + dt * (fast ? 2.5 : 0)) % 1; if (!fast) w.hop = damp(w.hop, was > 0.5 ? 1 : 0, 10, dt); const j = w.joy > 0 ? Math.abs(sin(w.joy * PI * 2)) * 0.35 : 0, h = fast ? sin(w.hop * PI) * (gag === 'zigzag' ? 0.42 : 0.26) : 0;
      bunny.position.set(w.x, w.y + (reduced ? h * 0.4 : h + j), w.z); bunny.rotation.set(fast ? (w.hop - 0.5) * 0.6 : 0, w.yaw + (w.joy > 0 && !reduced ? w.joy * PI * 2 : 0), 0); const q = 1 + (fast ? 0 : sin(clock * 5) * 0.02); bunny.scale.set(1 / q, q, 1 / q);
    }

    // ---------------------------------------------------------------- the finger
    let finger = null, raw = [], maybe = null, drawn = 0, crowded = false;
    const onLawn = g => Math.abs(g.x) < 4.7 && g.z > -2.62 && g.z < 3.5, pin = g => [clamp(g.x, -4, 4), clamp(g.z, -2.6, 2.6)];
    function begin(g) {
      if (state === 'run') { land(); team.forEach(w => { if (w.mode !== 'home') { w.mode = 'home'; w.y = 0; } }); }
      clear(true); lifted = false; bigWant = 0; archOn = false; host = null; for (const a of apples) { a.on = a.m.visible = false; } raw = [pin(g)]; drawn = 0; finger = g; enter('draw'); paintFlowers(); grow(raw[0][0], raw[0][1]); sound.play('pop');
    }
    self.down = (nx, ny) => {
      const g = stage.ground(nx, ny); idle = 0;
      for (const b of bubbles) if (b.on && stage.near(nx, ny, b.m.position.x, b.m.position.y, b.m.position.z, 0.34) < 1) { burstBubble(b); return; }
      if (state !== 'run' && bigS > 0.5 && stage.near(nx, ny, big.position.x, 0.2, big.position.z, 0.45) < 1) { bigT = 0; run(false); return; }
      if (onLawn(g)) { if (state === 'run' || state === 'bloom') { maybe = g; for (let i = 0; i < live; i++) if (Math.hypot(flowers[i].x - g.x, flowers[i].z - g.z) < 0.5) { kick(i); if (i % 2 === 0) sound.play('petal', pitch(flowers[i].z)); } fx.puff(KD.petal, g.x, 0.25, g.z, { n: 6, color: shade(0.5), size: 0.16, spread: 1.2, up: 1.4, grav: 2, life: 0.8, spin: 5 }); } else begin(g); return; }
      let best = null, bs = 1; for (const w of team) { const d = stage.near(nx, ny, w.x, w.y + (w.actor ? (w.i ? 0.55 : 0.85) : 0.4), w.z, w.i === 0 ? 0.95 : 0.6); if (d < bs) { bs = d; best = w; } }
      if (best) { doOne(best, ['hop', 'twirl', 'rear', 'nod'][Math.floor(Math.random() * 4)]); sound.play(best.actor ? (best.i ? 'foal' : 'whinny') : 'squeak'); fx.puff(KD.heart, best.x, best.y + (best.i ? 1.1 : 1.6), best.z, { n: 6, color: [0xff4f8f, 0xff9cc6], size: 0.2, up: 1.2, spread: 0.7, life: 1.2 }); return; }
      if (!stage.touchDecor(g.x, g.z)) { sound.play('petal', 5); fx.puff(KD.star, g.x, 0.2, g.z, { n: 6, color: L.RAINBOW, size: 0.16, spread: 1.1, up: 1.1, life: 0.8, spin: 5 }); }
    };
    self.move = (nx, ny) => {
      const g = stage.ground(nx, ny); if (maybe && Math.hypot(g.x - maybe.x, g.z - maybe.z) > 0.6) { const m = maybe; maybe = null; begin(m); }
      if (state !== 'draw' || !finger) return; finger = g; const p = pin(g), q = raw[raw.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 0.05) return;
      // A fast finger skips ahead. Fill the gap so the flowers open one after the other. A very long scribble keeps its shape.
      if (raw.length < 1500) raw.push(p); else raw[raw.length - 1] = p; let a = q; for (let left = d; left > 0;) { const need = GAP - drawn; if (left < need) { drawn += left; break; } a = [a[0] + (p[0] - a[0]) * need / left, a[1] + (p[1] - a[1]) * need / left]; left -= need; drawn = 0; if (live < MOST) grow(a[0], a[1]); else { crowded = true; ring(pitch(p[1])); break; } }
      paintFlowers();
    };
    self.up = cancelled => {
      maybe = null; if (state !== 'draw') return; finger = null;
      if (cancelled) { clear(false); if (creation) { color = creation.color; settle(creation.points); bigWant = 1; enter('rest'); } else enter('idle'); return; } // the last finished road comes back
      const points = L.flowerPath(raw); creation = { points, color }; settle(points); sound.play('magic'); if (self.onCreate) self.onCreate(creation); enter('bloom');
    };

    // ---------------------------------------------------------------- buttons
    let paints = [8, 0, 2], idle = 0;
    self.choose = i => { if (state === 'draw') return; color = paints[i]; idle = 0; sound.play('petal', 4 + i * 2); if (creation && live) { creation = { points: creation.points, color }; for (let k = 0; k < live; k++) { flowers[k].s = 0.2; flowers[k].t = -k * 0.012; } big.petals.material.color.set(shade(1)).lerp(white, 0.2); if (self.onCreate) self.onCreate(creation); } paintFlowers(); const a = team[0]; if (a) fx.puff(KD.star, a.x, 1.2, a.z, { n: 12, color: HAIR[color], size: 0.2, spread: 1.3, up: 0.6, life: 0.9, spin: 5 }); };
    self.selected = () => paints.indexOf(color);
    self.replay = () => { if (state !== 'draw' && creation) { land(); team.forEach(w => { w.y = 0; }); run(false); } };
    self.skyRide = () => { if (state !== 'draw' && creation) { land(); run(true); } };
    self.resting = () => state === 'rest';
    /** Until she has drawn something, a hand shows how: slowly along a wave. */
    self.hint = () => { if (creation || state !== 'idle' || idle < 1.6) return null; const t = (idle - 1.6) % 3.4 / 2.6; return t > 1 ? null : { x: lerp(-2.6, 2.6, smooth(0, 1, t)), y: 0, z: 0.5 + sin(t * PI * 2) * 0.9 }; };

    // ---------------------------------------------------------------- coming and going
    self.start = o => {
      family = o.family; treat = o.food; root.visible = true; clock = idle = 0; creation = o.creation ? { points: o.creation.points, color: o.creation.color } : null; const mane = o.design.hair; paints = [mane, ...[0, 2, 5, 8].filter(c => c !== mane)].slice(0, 3); if (creation && !paints.includes(creation.color)) paints[2] = creation.color; color = creation ? creation.color : mane; self.choices = paints.map((c, i) => ({ label: SHAPE[c] + ' flowers', svg: picture(c) }));
      const walker = (i, actor, slot, gap) => ({ i, actor, slot, gap, home: HOME[i], x: HOME[i][0], z: HOME[i][1], y: 0, yaw: HOME[i][2], speed: 0, hop: 0, joy: 0, mode: 'home', t: 0, y0: 0 });
      team = [walker(0, family[0], 0, 0), walker(1, null, -1, 1.25)].concat(family.slice(1, 6).map((a, i) => walker(i + 2, a, i + 1, 2.15 + i * 0.95))); clear(false); bigS = bigWant = archS = 0; archOn = lifted = flying = false; lift = 0; host = null; fp.set(0, 2, -2); finger = maybe = null; paintFlowers(); if (creation) { settle(creation.points); enter('bloom'); stateT = -0.5; } else enter('idle'); self.update(0.001);
    };
    self.leave = () => { land(); finger = maybe = null; clear(false); bubbles.forEach(b => { b.on = b.m.visible = false; }); apples.forEach(a => { a.on = a.m.visible = false; }); team = []; family = []; root.visible = false; enter('idle'); };
    self.update = dt => {
      clock += dt; stateT += dt; idle += dt; glow.value = stage.night * 0.85; if (state === 'bloom' && stateT > 0.45) run(false);
      // A very long scribble: the flowers move apart to cover it, once for each picture and not for each touch.
      if (crowded) { crowded = false; if (state === 'draw') L.flowerPath(raw).forEach((o, i) => { if (i < live) { flowers[i].tx = o[0]; flowers[i].tz = o[1]; } }); }
      step(dt); drawFlowers(dt, clock);
      bigT += dt; bigS = damp(bigS, bigWant, 5, dt); const e = Math.exp(-bigT * 5) * sin(bigT * 20) * 0.45, s = bigS * (1 + 0.03 * sin(clock * 2.4)); big.visible = bigS > 0.02; big.scale.set(s * (1 + e * 0.5), s * (1 - e), s * (1 + e * 0.5)); big.rotation.y = clock * 0.12;
      archS = damp(archS, archOn ? 1 : 0, 5, dt); arch.visible = archS > 0.02; arch.scale.setScalar(max(0.001, archS));
      for (const b of bubbles) if (b.on) { b.t += dt; const p = b.m.position; p.y += dt * 0.42; p.x += (b.vx + sin(b.t * 2 + p.z) * 0.14) * dt; b.m.scale.setScalar(smooth(0, 0.5, b.t) * (1 + sin(b.t * 6) * 0.04)); if (b.t > 6.5) burstBubble(b); }
      for (const a of apples) if (a.on) { a.t += dt; a.m.position.y = -0.2 + 0.42 * smooth(0, 0.3, a.t) + Math.abs(sin(a.t * 5)) * 0.08; a.m.rotation.y += dt * 2; if (a.t > 2.2) { a.on = a.m.visible = false; sound.play('munch'); fx.puff(KD.heart, a.m.position.x, 0.5, a.m.position.z, { n: 4, color: 0xff6f9f, size: 0.18, up: 1 }); } }
      // The butterfly leads the way, dances over the finger, and rests on a nose.
      let tx = sin(clock * 0.7) * 2.4, ty = 1.5 + sin(clock * 1.9) * 0.2, tz = -1.6 + cos(clock * 0.9) * 0.6, k = 2.2;
      if (state === 'draw' && finger) { tx = clamp(finger.x, -4, 4) + sin(clock * 5) * 0.25; ty = 0.85; tz = finger.z - 0.35; k = 6; } else if (state === 'run') { const p = along(max(0, D + zip) + 0.9); tx = p[0]; ty = (flying ? 2.6 : 1.2) + sin(clock * 6) * 0.1; tz = p[1]; k = 5; }
      else if (host) { if (host.actor) { host.actor.mouthAt(nose); tx = nose.x; ty = nose.y + 0.16; tz = nose.z - 0.02; } else { tx = host.x + sin(host.yaw) * 0.3; ty = 0.52; tz = host.z + cos(host.yaw) * 0.3; } k = 4; }
      const ox = fp.x, oz = fp.z; fp.x = damp(fp.x, tx, k, dt); fp.y = damp(fp.y, ty, k, dt); fp.z = damp(fp.z, tz, k, dt); fly.position.copy(fp); if (Math.hypot(fp.x - ox, fp.z - oz) > 0.004) fly.rotation.y = L.dampAngle(fly.rotation.y, Math.atan2(fp.x - ox, fp.z - oz), 7, dt);
      if (state === 'idle' && !creation) { const h = self.hint(); if (h && Math.random() < 0.6) fx.puff(KD.glint, h.x, 0.15, h.z, { color: [0xffffff, 0xffe98a], size: 0.24, spread: 0.2, up: 0.3, life: 0.9 }); }
    };
    /** For the tests. */
    self.state = () => ({ state, live, gag, color, creation, treat, flying, passed, home: team.filter(w => w.mode === 'home').length, places: team.map(w => [w.x, w.y, w.z]) });
    return self;
  };
  UF.paradeFlower = color => HEAD[SHAPE[color]]();
  UF.flowerPicture = picture;
})();
