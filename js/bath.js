/* Forest Friends: bath time. Rub with the sponge and mud turns to foam, hold the shower over it and the foam runs off,
   then brush until the coat shines. The next tool comes into her hand by itself, so rubbing on always works. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const { sin, cos, PI, min, max } = Math, V = K.V, put = K.put, ball = K.ball, damp = L.damp, clamp = L.clamp, KD = UF.KIND, SPONGE = 0, SHOWER = 1, BRUSH = 2;
  const SVG = [
    '<svg viewBox="0 0 64 64"><rect x="8" y="17" width="48" height="33" rx="11" fill="#ffd23f" stroke="#e8a21a" stroke-width="3"/><g fill="#eeb21f"><circle cx="20" cy="28" r="3.5"/><circle cx="33" cy="25" r="2.5"/><circle cx="45" cy="30" r="3.5"/><circle cx="26" cy="39" r="3"/><circle cx="40" cy="41" r="2.5"/></g><g fill="#fff" stroke="#9fd4ff" stroke-width="2"><circle cx="50" cy="14" r="7"/><circle cx="39" cy="9" r="4"/></g></svg>',
    '<svg viewBox="0 0 64 64"><path d="M50 58V22c0-9-6-14-14-14s-13 5-13 12" fill="none" stroke="#9aa7c4" stroke-width="6" stroke-linecap="round"/><path d="M10 31c0-8 6-12 13-12s13 4 13 12z" fill="#c4cfe6" stroke="#8593b5" stroke-width="3" stroke-linejoin="round"/><g stroke="#46a8ff" stroke-width="4.5" stroke-linecap="round"><path d="M14 38v5M23 38v8M32 38v5M14 51v6M32 51v6M23 54v5"/></g></svg>',
    '<svg viewBox="0 0 64 64"><path d="M12 24h40a4 4 0 0 1 4 4v7H8v-7a4 4 0 0 1 4-4z" fill="#ff7fb5" stroke="#d84d8d" stroke-width="3"/><path d="M13 36v11M21 36v11M29 36v11M37 36v11M45 36v11M52 36v11" stroke="#b58a5c" stroke-width="4.5" stroke-linecap="round"/><path d="m32 4 2.500 6 6.500 1-5 4.500 1.500 6.500-5.500-3.500-5.500 3.500 1.500-6.500-5-4.500 6.500-1z" fill="#ffd23f"/></svg>'.replace(/\.500/g, '.5')];

  /** The same buttons and the same promises as parade.js and clay.js. */
  UF.Bath = function ({ stage, sound, reduced }) {
    const { scene, fx } = stage, self = { choices: ['sponge', 'shower', 'brush'].map((label, i) => ({ label, svg: SVG[i] })), onClean: null, bath: true }, root = new T.Group(), lamb = new T.MeshLambertMaterial({ vertexColors: true }); scene.add(root); root.visible = false;
    const add = l => { const m = new T.Mesh(K.merge(l), lamb); m.castShadow = m.receiveShadow = true; root.add(m); return m; }, RX = 1.95, RZ = 1.2;
    { const l = []; for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, g = K.paint(new T.CylinderGeometry(0.25, 0.225, 0.86, 8), i % 2 ? 0xc98a56 : 0xd99a64, i % 2 ? 0xe0a873 : 0xecb883); l.push(put(g, cos(a) * RX, 0.45, sin(a) * RZ, [0.95, 1, 0.42], 0, PI / 2 - Math.atan2(sin(a) * RX, cos(a) * RZ), 0)); } for (const y of [0.2, 0.72]) { const g = K.paint(new T.TorusGeometry(1, 0.045, 8, 48), 0xffc93a, 0xffe58a); put(g, 0, 0, 0, 1, PI / 2); l.push(put(g, 0, y, 0, [RX + 0.12, 1, RZ + 0.12])); } add(l); }
    const water = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshLambertMaterial({ color: 0x8fdcff })); water.rotation.x = -PI / 2; water.scale.set(RX - 0.05, RZ - 0.05, 1); water.position.y = 0.66; root.add(water);
    const suds = (() => { const l = []; for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.72 + (i % 4) * 0.085; l.push(put(ball(0.13 + (i % 3) * 0.05, 0xe8f3ff, 0xffffff, 9), cos(a) * RX * r, 0.68, sin(a) * RZ * r, [1, 0.7, 1])); } return add(l); })();
    const duckling = new T.Mesh(K.merge([put(ball(0.2, 0xffd83d, 0xfff0a0, 14), 0, 0.08, 0, [0.9, 0.72, 1.25]), put(ball(0.135, 0xffd83d, 0xfff0a0, 12), 0, 0.31, 0.15), put(ball(0.06, 0xff8a2e, undefined, 10), 0, 0.29, 0.285, [1, 0.45, 1.2]), ...[1, -1].map(q => put(ball(0.022, 0x2a1c30, undefined, 8), q * 0.07, 0.345, 0.25))]), lamb); duckling.castShadow = true; root.add(duckling); let quack = 0;
    // the tools
    const tools = [
      K.merge([put(ball(0.26, 0xffd23f, 0xffe27a, 16), 0, 0, 0, [1.15, 0.8, 0.6]), ...[[0.12, 0.06], [-0.1, 0.1], [0.02, -0.08], [-0.16, -0.05], [0.18, -0.06]].map(([x, y]) => put(ball(0.035, 0xe0a51a, undefined, 7), x, y, 0.14, [1, 1, 0.5])), put(ball(0.09, 0xffffff, undefined, 9), 0.2, 0.16, 0.05), put(ball(0.06, 0xffffff, undefined, 9), 0.08, 0.22, 0.06)]),
      K.merge([put(K.paint(new T.CylinderGeometry(0.1, 0.3, 0.2, 20), 0xaab8d6, 0xe2e9f7), 0, 0.42, 0), put(K.paint(new T.CylinderGeometry(0.29, 0.29, 0.03, 20), 0x7f8fb3), 0, 0.31, 0), K.lock([V(0, 0.5, 0), V(0.1, 0.85, 0), V(0.45, 1.05, -0.05), V(0.95, 0.95, -0.15)], () => 0.05, () => new T.Color(0xb7c3dd), { seg: 14 })]),
      K.merge([put(K.paint(new T.BoxGeometry(0.62, 0.15, 0.24, 1, 1, 1), 0xff5c9d, 0xff9cc6), 0, 0.12, 0), ...Array.from({ length: 14 }, (_, i) => put(K.paint(new T.CylinderGeometry(0.018, 0.014, 0.17, 5), 0xf6e3b8), -0.26 + (i % 7) * 0.087, -0.03, i < 7 ? 0.05 : -0.05)), put(ball(0.075, 0xffd23f, undefined, 10), 0, 0.2, 0.06, [1, 0.5, 1])])
    ].map(g => { g.deleteAttribute('aSway'); const m = new T.Mesh(g, lamb); m.castShadow = true; m.visible = false; root.add(m); return m; });

    let look = 0, turning = false, family = [], coat = null, foam = null, tool = SPONGE, clock = 0, yaw = 1.2, want = 1.2, finger = null, last = null, moved = 0, still = 0, state = 'wash', t = 0, noise = 0, spun = 0, shine = 0; const REST = V(2.35, 1.0, 1.35), hand = V(0, 0, 0), p = V(0, 0, 0), n = V(0, 0, 0), cam = V(0, 0, 0);
    const NESTS = [[-2.75, 0.5, 0.9], [2.8, -0.35, -1.2], [-2.45, -1.35, 0.6], [2.2, 1.7, -2.4], [-1.9, 2.0, 2.5]], TUB = 0.98;
    const take = i => { if (tool === i) return; tool = i; still = 0; sound.play('tick'); };
    /** Turn so that the dirtiest side is in front. */
    function turn() { let best = -1, at = want; const list = tool === SHOWER ? foam.want : coat.want; for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; let s = 0; for (let i = 0; i < list.length; i++) if (list[i] > 0.05) { coat.facing(i, n); const x = n.x * cos(a - yaw) + n.z * sin(a - yaw), z = -n.x * sin(a - yaw) + n.z * cos(a - yaw); s += list[i] * max(0, z * 0.85 + 0.1 - Math.abs(x) * 0.05); } s -= Math.abs(L.wrap(a - yaw)) * 0.12; if (s > best) { best = s; at = a; } } if (list.some(v => v > 0.05)) want = at; }
    /** How much is left on the side she can see. */
    const front = list => { let s = 0; for (let i = 0; i < list.length; i++) if (list[i] > 0.05) { coat.facing(i, n); if (n.z > 0.05) s += list[i]; } return s; };
    function rub(dt) {
      if (!finger) return; const power = (0.55 + min(1.6, moved * 9)) * dt * 3.4; moved = 0; let hit = 0; cam.copy(stage.camera.position);
      for (let i = 0; i < coat.want.length; i++) {
        coat.at(i, p); coat.facing(i, n); if (n.dot(V(cam.x - p.x, cam.y - p.y, cam.z - p.z).normalize()) < -0.12) continue; const d = stage.near(finger[0], finger[1], p.x, p.y, p.z, 0.52); if (d > 1) continue; hit++;
        if (tool === SPONGE) { const m = coat.want[i]; if (m > 0) { coat.want[i] = max(0, m - power); foam.want[i] = min(1, foam.want[i] + power * 0.9); if (coat.want[i] === 0 && m > 0) { sound.play('pop'); foam.want[i] = 1; fx.puff(KD.bubble, p.x, p.y, p.z, { n: 4, color: [0xffffff, 0xbfeaff, 0xffd0ea], size: 0.24, spread: 0.7, up: 1, life: 1.6 }); } } else foam.want[i] = min(1, foam.want[i] + power * 0.35); }
        if (tool === SHOWER) { foam.want[i] = max(0, foam.want[i] - power * 1.2); coat.want[i] = max(0, coat.want[i] - power * 0.4); }
        if (tool === BRUSH) { foam.want[i] = max(0, foam.want[i] - power * 0.4); if (Math.random() < 0.3) fx.puff(KD.glint, p.x + n.x * 0.1, p.y + n.y * 0.1, p.z + n.z * 0.1, { color: [0xffffff, 0xffe98a, 0xffc4e4], size: 0.3, spread: 0.3, life: 0.7 }); }
      }
      if (tool === SHOWER) { fx.puff(KD.dot, hand.x + (Math.random() - 0.5) * 0.45, hand.y + 0.25, hand.z, { n: 3, color: [0x8fd4ff, 0xd8f1ff], size: 0.13, spread: 0.25, up: -1.6, grav: 7, drag: 0.1, life: 0.55 }); }
      if (hit) { still = 0; if (tool === BRUSH && state === 'wash') shine += dt; if (family[0] && Math.random() < dt * 1.2) family[0].smile(1.2); if ((noise -= dt) < 0) { noise = tool === SHOWER ? 0.11 : 0.15; sound.play(tool === SHOWER ? 'shower' : 'scrub'); } } else if (tool === SHOWER && (noise -= dt) < 0) { noise = 0.13; sound.play('shower'); }
      if (state !== 'wash') return; const mud = coat.total(), soap = foam.total();
      // This side is done: turn the other one to her while she rubs on.
      if (tool !== BRUSH && (look -= dt) < 0) { look = 0.35; const list = tool === SHOWER ? foam.want : coat.want; turning = front(list) < 0.3; if (turning) turn(); }
      // Clean enough is clean: no hunting for the last speck.
      if (tool === SPONGE && mud < 0.08 && soap > 0.05) { coat.clean(); take(SHOWER); } else if (tool === SHOWER && soap < 0.07) { foam.clean(); take(mud > 0.08 ? SPONGE : BRUSH); } else if (tool === BRUSH && mud < 0.08 && soap < 0.07 && shine > 1.1) finish();
    }
    function finish() { state = 'shake'; t = 0; coat.clean(); foam.clean(); sound.play('snort'); if (family[0]) { family[0].play('shake', true); family[0].smile(4); } }
    function spray() { for (let i = 0; i < 3; i++) { const a = Math.random() * PI * 2; fx.puff(KD.dot, cos(a) * 0.5, 1.6, sin(a) * 0.4, { n: 4, color: [0x9adcff, 0xe2f5ff], size: 0.2, spread: 5, up: 2.2, grav: 9, drag: 0.5, life: 0.9 }); } }
    function party() { state = 'rest'; t = 0; sound.play('star'); sound.play('magic'); stage.wave(); fx.puff(KD.star, 0, 2, 0.6, { n: 44, color: L.RAINBOW, size: 0.34, spread: 3.4, up: 2, life: 1.5, wide: 0.6, spin: 6 }); fx.puff(KD.heart, 0, 2.5, 0.6, { n: 9, color: [0xff5c9d, 0xff9cc6], size: 0.34, spread: 1.4, up: 1.4, life: 1.6 }); family.forEach((a, i) => { a.smile(3); a.play(i ? ['hop', 'twirl'][i % 2] : 'nod', true); }); if (self.onClean) self.onClean(); }
    const dirty = v => { coat.level(v); state = 'wash'; tool = SPONGE; shine = 0; still = 0; turn(); };

    self.down = (nx, ny) => { const g = stage.ground(nx, ny); if (stage.near(nx, ny, duckling.position.x, duckling.position.y + 0.15, duckling.position.z, 0.3) < 1) { quack = 1; sound.play('quack'); return; }
      for (let i = 1; i < family.length; i++) { const o = family[i].group.position; if (stage.near(nx, ny, o.x, o.y + 0.5, o.z, 0.5) < 0.9) { family[i].play(['hop', 'twirl', 'nod'][i % 3], true); family[i].smile(1.5); sound.play(stage.dragon ? 'squeak' : 'foal'); fx.puff(KD.heart, o.x, o.y + 1.1, o.z, { n: 5, color: 0xff7fb0, size: 0.24, up: 1.2, spread: 0.6 }); return; } }
      if (ny > -0.2 || Math.hypot(g.x / 4, g.z / 3) < 1) { finger = [nx, ny]; last = [nx, ny]; moved = 0.03; } else stage.touchDecor(g.x, g.z); };
    self.move = (nx, ny) => { if (!finger) return; moved += Math.hypot(nx - last[0], ny - last[1]); last = [nx, ny]; finger = [nx, ny]; };
    self.up = () => { finger = null; };
    self.choose = i => { still = 0; tool = i; sound.play(i === SHOWER ? 'shower' : i === SPONGE ? 'scrub' : 'star'); if (state === 'rest' && i !== BRUSH) { state = 'wash'; shine = 0; } };
    self.selected = () => tool;
    /** Getting dirty again is the best part. */
    self.replay = () => { sound.play('splat'); fx.puff(KD.dot, 0, 2.6, 0.2, { n: 40, color: [0x7a4a2c, 0x9a6a44], size: 0.3, spread: 2.4, up: -1, grav: 8, wide: 0.9, life: 0.8 }); if (family[0]) family[0].play('hop', true); dirty(1); };
    self.resting = () => state === 'rest';
    self.hint = () => { if (finger || state !== 'wash' || still < 2 || !coat) return null; const list = tool === SHOWER ? foam.want : tool === SPONGE ? coat.want : null; let best = -1, z = -9; for (let i = 0; i < 20 && i < coat.want.length; i++) if (!list || list[i] > 0.2) { coat.facing(i, n); if (n.z > z) { z = n.z; best = i; } } if (best < 0) return null; coat.at(best, p); return { x: p.x + sin(clock * 5) * 0.3, y: p.y + cos(clock * 5) * 0.08, z: p.z + 0.1 }; };

    /** o.coat: the mud the friend already wears. */
    self.start = o => { family = o.family; coat = o.coat; foam = new UF.Coat(family[0], 'foam'); root.visible = true; stage.close = true; clock = 0; yaw = 1.2; finger = null; spun = 0; quack = 0; hand.copy(REST); pose(0.001); family[0].group.updateMatrixWorld(true); dirty(max(0.45, coat.total())); };
    self.leave = () => { finger = null; stage.close = false; root.visible = false; if (foam) foam.dispose(); foam = null; family = []; state = 'wash'; };
    function pose(dt) {
      const sway = sin(clock * 1.3) * 0.02; stage.pose(0, 0, 0.14 + sway, 0, yaw, TUB); family[0].update(dt, { speed: 0, look: finger ? { x: 0.05, y: 0.25 } : { x: 0, y: clamp(L.wrap(-yaw), -0.8, 0.8) } });
      for (let i = 1; i < family.length; i++) { const q = NESTS[(i - 1) % NESTS.length]; stage.pose(i, q[0], 0, q[1], q[2], 0.92); family[i].update(dt, { speed: 0, look: { x: -0.1, y: 0 } }); }
    }
    self.update = dt => {
      if (!foam) return; clock += dt; t += dt; still += finger ? 0 : dt; if (!finger && (spun -= dt) < 0) { spun = 0.7; if (state === 'wash') turn(); } if (state === 'rest' && !finger) want = 1.2 + sin(clock * 0.5) * 0.9; yaw = L.dampAngle(yaw, want, finger && !turning ? 0.4 : 2.4, dt); pose(dt); family[0].group.updateMatrixWorld(true);
      // the tool follows the finger just in front of the coat
      if (finger) { const c = stage.camera.position, f = V(finger[0], finger[1], 0.5).unproject(stage.camera).sub(c).normalize(), k = (0.95 - c.z) / f.z; p.copy(c).addScaledVector(f, k); if (tool === SHOWER) p.y += 0.25; } else p.copy(REST).setY(REST.y + sin(clock * 2) * 0.06); hand.x = damp(hand.x, p.x, 16, dt); hand.y = damp(hand.y, p.y, 16, dt); hand.z = damp(hand.z, p.z, 16, dt);
      tools.forEach((m, i) => { m.visible = i === tool && state !== 'shake'; m.position.copy(hand); m.rotation.set(0.2, 0, finger ? sin(clock * 22) * 0.12 : sin(clock * 2) * 0.08); }); rub(dt);
      if (state === 'shake') { spray(); if (t > (reduced ? 0.5 : 1.0)) party(); }
      if (state === 'rest' && Math.random() < dt * 9) { const i = Math.floor(Math.random() * coat.want.length); coat.at(i, p); fx.puff(KD.glint, p.x, p.y, p.z, { color: [0xffffff, 0xffe98a], size: 0.34, spread: 0.25, life: 0.8 }); }
      if (Math.random() < dt * 2.2) fx.puff(KD.bubble, (Math.random() - 0.5) * 3, 0.8, (Math.random() - 0.5) * 1.6, { color: [0xffffff, 0xbfeaff, 0xffd0ea], size: 0.26, up: 0.9, spread: 0.3, life: 2.4, drag: 0.6 });
      coat.update(dt); foam.update(dt); quack = max(0, quack - dt); const a = clock * 0.35 + 0.4; duckling.position.set(cos(a) * (RX - 0.42), 0.7 + sin(clock * 2.2) * 0.02 + (quack > 0 ? Math.abs(sin(quack * PI * 2)) * 0.4 : 0), sin(a) * (RZ - 0.3)); duckling.rotation.y = -a + (quack > 0 ? quack * 9 : 0); suds.position.y = sin(clock * 1.7) * 0.02;
    };
    /** For the tests. */
    self.state = () => ({ state, tool, mud: coat ? coat.total() : 0, foam: foam ? foam.total() : 0, places: family.map(a => a.group.position.toArray()) });
    return self;
  };
})();
