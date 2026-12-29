/* Unicorn Forest: the child who plays, and the food. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const V = K.V, PI = Math.PI, sin = Math.sin, max = Math.max, lerp = L.lerp, clamp = L.clamp, smooth = L.smooth, put = K.put, ball = K.ball;

  const UPPER = 0.155, LOWER = 0.17, SHOE_Y = 0.045;
  // hair: 0 pigtails, 1 long, 2 curls, 3 short, 4 bob with a bow, 5 buns
  const KIDS = [
    { skin: 0xffd9bd, hair: 0x7a4a2b, style: 0, top: 0xff6fae, low: 0xffb3d4, eye: '#6b4a2a' },
    { skin: 0xf2c199, hair: 0x33221c, style: 1, top: 0x8f6bff, low: 0xc9b3ff, eye: '#3d2a1c' },
    { skin: 0x9a6440, hair: 0x2a1a16, style: 2, top: 0xffc22e, low: 0xffe48a, eye: '#3a2414' },
    { skin: 0xffdcc2, hair: 0xf0c25a, style: 4, top: 0x35c3b8, low: 0xa4f0e2, eye: '#3d7fc4' },
    { skin: 0xd79b6c, hair: 0x4a2c1d, style: 5, top: 0xff7a4d, low: 0xffc59a, eye: '#4a2f1a' },
    { skin: 0xf7cba6, hair: 0x5a3622, style: 3, top: 0x3f93ff, low: 0xffffff, eye: '#4a6a3a' }
  ];
  function facePicture(eye, shut) {
    return K.canvas(256, 256, g => {
      g.lineCap = 'round';
      for (const s of [-1, 1]) {
        const x = 128 + s * 52, y = 118;
        if (shut) { g.strokeStyle = '#2d1c2c'; g.lineWidth = 9; g.beginPath(); g.arc(x, y + 12, 21, PI * 1.12, PI * 1.88); g.stroke(); }
        else {
          g.fillStyle = '#2d1c2c'; g.beginPath(); g.ellipse(x, y, 21, 28, 0, 0, 7); g.fill(); g.fillStyle = eye; g.beginPath(); g.ellipse(x, y + 8, 14, 17, 0, 0, 7); g.fill(); g.fillStyle = '#2d1c2c'; g.beginPath(); g.ellipse(x, y + 2, 9, 12, 0, 0, 7); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 6, y - 10, 8, 0, 7); g.fill(); g.beginPath(); g.arc(x + 8, y + 12, 4, 0, 7); g.fill();
          g.strokeStyle = '#2d1c2c'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + s * 17, y - 17); g.lineTo(x + s * 28, y - 25); g.stroke();
        }
        const r = g.createRadialGradient(x + s * 16, 164, 0, x + s * 16, 164, 22); r.addColorStop(0, 'rgba(255,90,120,.5)'); r.addColorStop(1, 'rgba(255,90,120,0)'); g.fillStyle = r; g.fillRect(x + s * 16 - 24, 140, 48, 48);
      }
      g.strokeStyle = '#8a3a4a'; g.lineWidth = 7; g.beginPath(); g.arc(128, 156, 22, PI * 0.15, PI * 0.85); g.stroke();
    });
  }

  UF.Kid = function (look) {
    const self = { group: new T.Group() }, root = new T.Group(), mat = K.toy(), matHair = K.hairMaterial(), matFace = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.6 });
    self.group.add(root);
    let hips, torso, head, legs, arms, open, shut, made = [], face = 0;
    const mesh = (g, m, at) => { const o = new T.Mesh(g, m); o.castShadow = true; o.frustumCulled = false; at.add(o); made.push(o); return o; };
    self.setLook = i => {
      root.clear(); made.forEach(m => m.geometry.dispose()); made = []; if (open) { open.dispose(); shut.dispose(); }
      const k = KIDS[i] || KIDS[0], col = c => () => new T.Color(c), lockOf = (pts, r, c, o) => K.lock(pts.map(p => V(...p)), t => r * (0.7 + 0.5 * sin(PI * clamp(t * 0.8 + 0.15, 0, 1))) * Math.pow(max(0, 1 - Math.pow(t, 3.4)), 0.55), col(c), o), hairTop = new T.Color(k.hair).lerp(new T.Color(0xffffff), 0.05);
      hips = new T.Group(); hips.position.y = 0.37; root.add(hips); torso = new T.Group(); hips.add(torso);
      // a dress, or a shirt and shorts
      const pts = k.style === 3 ? [[0.14, -0.06], [0.145, 0.05], [0.13, 0.2], [0.09, 0.29], [0, 0.31]] : [[0.0, -0.085], [0.225, -0.09], [0.235, -0.07], [0.17, 0.06], [0.125, 0.17], [0.115, 0.24], [0.075, 0.3], [0, 0.315]];
      const dress = K.paint(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 22), k.style === 3 ? k.top : k.low, k.top), parts = [dress];
      if (k.style !== 3) { parts.push(put(K.paint(new T.TorusGeometry(0.128, 0.02, 8, 24), 0xffffff), 0, 0.16, 0, 1, PI / 2)); parts.push(put(ball(0.03, 0xffe06a, undefined, 8), 0, 0.17, 0.135)); }
      else parts.push(put(ball(0.15, 0x3a4a7a, undefined, 14), 0, -0.05, 0, [1, 0.55, 0.95]));
      mesh(K.merge(parts), mat, torso);
      // head
      head = new T.Group(); head.position.y = 0.33; torso.add(head); const R = 0.225, c = [0, 0.19, 0], F = K.field([K.egg(c, [R, R * 0.96, R * 0.95], 0), K.egg([0, 0.11, 0.05], [0.17, 0.11, 0.14], 0)]);
      mesh(K.merge([put(ball(1, k.skin, undefined, 24), 0, 0.19, 0, [R, R * 0.96, R * 0.95]), put(ball(1, k.skin, undefined, 18), 0, 0.115, 0.045, [0.165, 0.11, 0.145]), put(ball(0.045, k.skin, undefined, 8), 0.22, 0.17, 0), put(ball(0.045, k.skin, undefined, 8), -0.22, 0.17, 0), put(ball(0.02, new T.Color(k.skin).lerp(new T.Color(0xff8f8f), 0.35), undefined, 8), 0, 0.15, 0.215), put(ball(0.06, k.skin, undefined, 8), 0, -0.02, 0)]), mat, head);
      open = facePicture(k.eye, false); shut = facePicture(k.eye, true); matFace.map = open; face = 0;
      const st = K.sticker(F, [0, 0.165, 0], [0, 0, 1], 0.36, 0.36, 14, 0.006); mesh(st, matFace, head).castShadow = false;
      // hair: a cap, a fringe, and what makes her herself
      const h = [], cap = new T.SphereGeometry(1, 24, 14, 0, PI * 2, 0, PI * 0.56); K.paint(cap, k.hair, hairTop); h.push(put(cap, 0, 0.205, -0.022, [R * 1.09, R * 1.07, R * 1.07], -0.42));
      h.push(put(ball(1, k.hair, hairTop, 16), 0, 0.17, -0.07, [R * 1.03, R * 0.95, R * 0.86]));
      for (let j = 0; j < 6; j++) { const u = j / 5 * 2 - 1; h.push(lockOf([[u * 0.05, 0.42, 0.03], [u * 0.13, 0.405, 0.13], [u * 0.185, 0.345 - Math.abs(u) * 0.03, 0.2 - Math.abs(u) * 0.055], [u * 0.215, 0.29 - Math.abs(u) * 0.07, 0.205 - Math.abs(u) * 0.09]], 0.052, k.hair, { sway: 0, seg: 7, sides: 7 })); }
      for (let j = 0; j < 7; j++) { const u = j / 6 * 2 - 1, w = Math.sqrt(1 - u * u * 0.75); h.push(lockOf([[u * 0.04, 0.425, -0.05], [u * 0.16, 0.36, -0.06 - w * 0.13], [u * 0.215, 0.2, -0.06 - w * 0.165], [u * 0.18, k.style === 3 ? 0.06 : 0.0, -0.045 - w * 0.11]], 0.064, k.hair, { sway: 0, seg: 9, sides: 7 })); }
      // over the temples and across the crown, so that no side of the head looks bare
      for (const s of [1, -1]) for (let j = 0; j < 4; j++) h.push(lockOf([[s * 0.03, 0.425, 0.05 - j * 0.045], [s * 0.15, 0.4 - j * 0.004, 0.075 - j * 0.055], [s * 0.225, 0.29, 0.085 - j * 0.06], [s * 0.232, 0.17 + (j ? 0 : 0.03), 0.055 - j * 0.055]], 0.056, k.hair, { sway: 0, seg: 8, sides: 7 }));
      for (const s of [1, -1]) {
        if (k.style === 0) { h.push(lockOf([[s * 0.2, 0.27, -0.05], [s * 0.31, 0.29, -0.06], [s * 0.36, 0.18, -0.06], [s * 0.35, 0.05, -0.05], [s * 0.39, -0.03, -0.04]], 0.075, k.hair, { phase: s, seg: 12 })); h.push(put(UF.bow(0xffffff, 0.045), s * 0.235, 0.285, -0.04, 1, 0, s * 1.2)); }
        if (k.style === 2) for (let j = 0; j < 5; j++) h.push(put(ball(0.095, k.hair, hairTop, 10), s * (0.13 + (j % 2) * 0.08), 0.38 - j * 0.075, -0.05 - (j % 3) * 0.05));
        if (k.style === 4) for (let j = 0; j < 3; j++) h.push(lockOf([[s * 0.17, 0.33, -0.04 - j * 0.07], [s * 0.255, 0.22, -0.02 - j * 0.08], [s * 0.25, 0.08, -0.01 - j * 0.09], [s * 0.2, 0.0, 0.0 - j * 0.07]], 0.075, k.hair, { sway: 0.3, phase: j, seg: 9 }));
        if (k.style === 5) h.push(put(ball(0.1, k.hair, hairTop, 14), s * 0.165, 0.42, -0.04), put(K.paint(new T.TorusGeometry(0.062, 0.018, 8, 16), 0xffd23f), s * 0.135, 0.36, -0.035, 1, PI / 2, s * -0.5));
      }
      if (k.style === 1) for (let j = 0; j < 7; j++) { const u = j / 6 * 2 - 1; h.push(lockOf([[u * 0.12, 0.36, -0.12], [u * 0.24, 0.2, -0.17 + Math.abs(u) * 0.1], [u * 0.25, -0.02, -0.19 + Math.abs(u) * 0.1], [u * 0.22, -0.22, -0.17 + Math.abs(u) * 0.06]], 0.082, k.hair, { phase: j, seg: 12 })); }
      if (k.style === 2) for (let j = 0; j < 6; j++) h.push(put(ball(0.1, k.hair, hairTop, 10), sin(j * 1.05) * 0.1, 0.4 - (j % 3) * 0.02, Math.cos(j * 1.05) * 0.08 - 0.05));
      if (k.style === 2) h.push(put(K.flower(0.07, 0xff6fae), 0.16, 0.38, 0.09, 1, 0.7, 0, -0.6));
      if (k.style === 4) h.push(put(UF.bow(0xff5c9d, 0.065), 0.1, 0.425, 0.03, 1, -0.3, 0, -0.3));
      if (k.style === 1) h.push(put(K.paint(new T.TorusGeometry(0.236, 0.016, 8, 30, PI), 0xff7fb5), 0, 0.2, -0.01, 1, -0.12));
      mesh(K.merge(h), matHair, head);
      // arms and legs hang from their joints
      arms = [1, -1].map(s => { const a = new T.Group(); a.position.set(s * 0.115, 0.245, 0); torso.add(a); const g = K.merge([K.lock([V(0, 0, 0), V(s * 0.02, -0.1, 0), V(s * 0.025, -0.2, 0.01)], () => 0.036, col(k.skin), { seg: 6, sides: 9 }), put(ball(0.045, k.skin, undefined, 10), s * 0.026, -0.225, 0.012), put(ball(0.058, k.top, undefined, 10), 0, -0.012, 0, [1, 1.05, 1])]); g.deleteAttribute('aSway'); mesh(g, mat, a); return a; });
      legs = [1, -1].map(s => {
        const hip = new T.Group(), knee = new T.Group(), shoe = new T.Group();
        hip.position.x = s * 0.075; knee.position.y = -UPPER; shoe.position.y = -LOWER;
        hip.add(knee); knee.add(shoe); hips.add(hip);
        const thigh = K.lock([V(0, 0.02, 0), V(0, -0.07, 0), V(0, -UPPER - 0.025, 0)], () => 0.049, col(k.skin), { seg: 6, sides: 9 });
        const shin = K.lock([V(0, 0.021, 0), V(0, -0.065, 0), V(0, -LOWER + 0.005, 0)], () => 0.047, t => new T.Color(t > 0.22 ? 0xffffff : k.skin), { seg: 6, sides: 9 });
        thigh.deleteAttribute('aSway'); shin.deleteAttribute('aSway');
        mesh(thigh, mat, hip); mesh(shin, mat, knee);
        mesh(put(ball(0.065, k.style === 3 ? 0xff5c5c : 0xff5c9d, undefined, 12), 0, 0, 0.025, [0.92, 0.72, 1.35]), mat, shoe);
        return { hip, knee, shoe };
      });
      dressFor(); smear(true);
      self.hand = new T.Group(); self.hand.position.set(0.026, -0.27, 0.03); arms[0].add(self.hand);
    };
    // --- things for the weather: 'rain' an umbrella, 'snow' a hat and a scarf
    let worn = null, shown = true, things = [], mud = 0, specks = []; const gear = {};
    function make(kind) {
      const l = [], C = c => new T.Color(c);
      if (kind === 'rain') { for (let i = 0; i < 8; i++) l.push(K.paint(new T.SphereGeometry(0.62, 5, 6, i * PI / 4, PI / 4, 0, PI * 0.4), [0xff5c7a, 0xff9a3d, 0xffd23f, 0x5fd365, 0x3fb2ff, 0x7a6bff, 0xc06bff, 0xff7fc0][i])); l.forEach(g => put(g, 0, 0.42, 0, [1, 0.85, 1])); l.push(put(K.paint(new T.CylinderGeometry(0.014, 0.014, 1.08, 8), 0xffffff), 0, 0.42, 0), put(ball(0.035, 0xffd23f, undefined, 8), 0, 0.965, 0), put(K.paint(new T.TorusGeometry(0.045, 0.014, 6, 12, PI), 0xffffff), 0.045, -0.12, 0, 1, 0, 0, PI)); return K.merge(l); }
      if (kind === 'hat') { l.push(put(K.paint(new T.SphereGeometry(0.31, 22, 10, 0, PI * 2, 0, PI * 0.42), 0xff5c7a, 0xff8fa6), 0, 0.195, -0.03, [1, 1.1, 1.02], -0.24), put(K.paint(new T.TorusGeometry(0.292, 0.046, 9, 30), 0xffffff), 0, 0.29, -0.01, 1, PI / 2 - 0.24), put(ball(0.085, 0xffffff, 0xf0f4ff, 12), 0, 0.565, -0.11)); return K.merge(l); }
      l.push(put(K.paint(new T.TorusGeometry(0.112, 0.045, 9, 22), 0xffd23f), 0, 0.285, 0.005, [1, 1, 0.9], PI / 2), put(ball(0.05, 0xffd23f, 0xffb92e, 8), 0.07, 0.17, 0.135, [0.8, 2.1, 0.45], -0.2)); return K.merge(l);
    }
    const part = k => gear[k] || (gear[k] = make(k)), both = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    function dressFor() { things.forEach(o => o.parent && o.parent.remove(o)); things = []; const add = (k, at, x, y, z) => { const m = new T.Mesh(part(k), both); m.position.set(x, y, z); m.castShadow = true; m.frustumCulled = false; at.add(m); things.push(m); return m; }; if (worn === 'rain') { const u = add('rain', torso, -0.16, 0.3, 0.13); u.rotation.set(-0.05, 0, 0.06); u.visible = shown; } if (worn === 'snow') { add('hat', head, 0, 0, 0); add('scarf', torso, 0, 0, 0); } }
    self.wear = k => { if (k === worn) return; worn = k; dressFor(); };
    /** The umbrella is folded away while flying or sliding. */
    self.fold = f => { if (shown === !f) return; shown = !f; if (worn === 'rain' && things[0]) things[0].visible = shown; };
    function smear(fresh) { if (fresh) { const g = ball(1, 0x7a4a2c, 0x8f5f3c, 8); specks = [[torso, 0.07, 0.03, 0.19, 0.05], [torso, -0.12, -0.03, 0.17, 0.042], [head, 0.13, 0.13, 0.175, 0.032], [torso, 0.05, 0.1, -0.16, 0.05], [torso, -0.14, 0.0, -0.13, 0.045], [head, -0.09, 0.31, 0.2, 0.028]].map(([at, x, y, z, r]) => { const m = new T.Mesh(g, both); m.position.set(x, y, z); m.scale.setScalar(r); at.add(m); return m; }); } specks.forEach((m, i) => { m.visible = mud > i / 6 + 0.02; }); }
    self.mud = v => { if (v === mud) return; mud = v; smear(false); };
    let phase = 0, move = 0, rideW = 0, clock = 0, blink = 2, smile = 0, waveT = 0, cheerT = 0, giveT = 0, air = 0;
    const A = L.damp, target = V(0, 0, 0), angles = V(0, 0, 0), armSwing = [0, 0];
    self.wave = t => { waveT = t || 1.6; smile = max(smile, 1.6); }; self.cheer = t => { cheerT = t || 1.6; smile = max(smile, 2); }; self.give = t => { giveT = t || 1.5; };
    /** m: speed, ride, gallop (0..1), phase (companion stride), air, fly */
    self.update = (dt, m) => {
      const speed = m.speed || 0, run = smooth(1.8, 3.7, speed);
      const stride = lerp(0.56, 1.07, run), stance = lerp(0.61, 0.34, run);
      clock += dt;
      move = A(move, smooth(0.1, 1, speed), 10, dt); rideW = A(rideW, m.ride ? 1 : 0, 14, dt); air = A(air, m.air ? 1 : 0, 10, dt);
      if (!m.ride && !m.air) phase = (phase + dt * Math.min(speed / stride, 3.8)) % 1;
      waveT = max(0, waveT - dt); cheerT = max(0, cheerT - dt); giveT = max(0, giveT - dt); smile = max(0, smile - dt);
      matHair.userData.wind.value = A(matHair.userData.wind.value, clamp(speed / 11, 0, 1), 4, dt);
      const walk = move * (1 - air) * (1 - rideW), w = sin(phase * PI * 2), breathe = sin(clock * 2) * 0.012;
      const bounce = (0.5 + 0.5 * sin((m.phase ?? 0) * PI * 2 + 0.7)) * 0.05 * (m.gallop || 0);
      const pelvis = 0.37 - walk * (lerp(0.066, 0.097, run) + 0.01 * Math.cos(phase * PI * 4));
      hips.position.y = lerp(pelvis, 0.04 + bounce, rideW);
      torso.rotation.set(lerp((0.04 + 0.12 * run) * walk, 0.12 + 0.22 * (m.gallop || 0), rideW), 0, w * 0.035 * walk);
      torso.scale.y = 1 + breathe; head.rotation.set(-0.08 * walk - 0.16 * rideW * (m.gallop || 0), sin(clock * 0.6) * 0.18 * (1 - walk), w * -0.04 * walk);
      legs.forEach(({ hip, knee, shoe }, i) => {
        const s = i ? -1 : 1;
        K.groundStep(phase + i * 0.5, stance, stride * walk, lerp(0.065, 0.13, run) * walk, target);
        armSwing[i] = clamp(target.z / 0.18, -1, 1) * lerp(0.43, 0.73, run);
        target.y += SHOE_Y - pelvis;
        K.legAngles(target, UPPER, LOWER, 1, angles);
        hip.rotation.set(lerp(angles.x + air * (i ? 0.5 : -0.5), -0.55, rideW), 0, s * 0.92 * rideW);
        knee.rotation.x = lerp(angles.y + air * 0.44, 0.14, rideW);
        shoe.rotation.x = -(hip.rotation.x + knee.rotation.x) * (1 - Math.max(air, rideW));
      });
      arms.forEach((a, i) => {
        const s = i ? -1 : 1; let x = lerp(armSwing[i], -1.0, rideW), z = lerp(s * (0.22 + 0.7 * air), -s * 0.1, rideW);
        if (m.fly) { x = 0; z = s * (1.5 + sin(clock * 3) * 0.12); }
        if (giveT > 0 && i === 0) { const q = smooth(0, 0.3, giveT); x = lerp(x, -1.5, q); z = lerp(z, 0, q); }
        if (worn === 'rain' && shown && i === 1) { x = -0.95; z = 0.12; }
        if (waveT > 0 && i === 1) { const q = smooth(0, 0.25, waveT); x = lerp(x, 0, q); z = lerp(z, -2.55 + sin(clock * 13) * 0.35, q); }
        if (cheerT > 0) { const q = smooth(0, 0.3, cheerT); x = lerp(x, 0, q); z = lerp(z, s * (2.6 + sin(clock * 14) * 0.2), q); }
        a.rotation.set(x, 0, z);
      });
      blink -= dt; if (blink < -0.12) blink = 2 + Math.random() * 3; const f = smile > 0 || blink < 0 ? 1 : 0; if (f !== face) { face = f; matFace.map = f ? shut : open; matFace.needsUpdate = true; }
    };
    self.setLook(look || 0); return self;
  };

  // ---------------------------------------------------------------- food
  const foods = {};
  UF.food = name => {
    if (!foods[name]) {
      const l = []; const col = c => () => new T.Color(c);
      if (name === 'apple') { l.push(put(ball(0.13, 0xe8283f, 0xff5a5a, 18), 0, 0, 0, [1, 0.92, 1]), put(ball(0.05, 0xb81f33, undefined, 8), 0, 0.112, 0, [1, 0.3, 1]), K.lock([V(0, 0.09, 0), V(0.01, 0.15, 0), V(0.03, 0.19, 0)], () => 0.013, col(0x7a4a2b), { seg: 4 }), put(ball(0.05, 0x5fcf4f, undefined, 8), 0.07, 0.17, 0, [1.2, 0.35, 0.6], 0, 0, 0.4), put(ball(0.03, 0xffffff, undefined, 8), -0.06, 0.05, 0.095, [1, 1.3, 0.4], 0, -0.5)); }
      if (name === 'carrot') { l.push(K.lock([V(0, 0.13, 0), V(0, 0, 0), V(0, -0.2, 0)], t => 0.072 * Math.pow(max(0, 1 - Math.pow(t, 2.4)), 0.62) + 0.002, t => new T.Color(0xff8a1f).lerp(new T.Color(0xffa84a), t), { seg: 14, sides: 12 }), put(ball(0.07, 0xff8a1f, undefined, 12), 0, 0.12, 0, [1, 0.55, 1])); for (let i = 0; i < 5; i++) { const a = i * 1.257; l.push(K.lock([V(0, 0.14, 0), V(sin(a) * 0.04, 0.22, Math.cos(a) * 0.04), V(sin(a) * 0.09, 0.29, Math.cos(a) * 0.09)], t => 0.026 * sin(PI * clamp(t * 0.8 + 0.2, 0, 1)), col(0x4fc24a), { seg: 5, sides: 6 })); } }
      if (name === 'cupcake') { const cup = new T.CylinderGeometry(0.12, 0.085, 0.13, 20, 1), p = cup.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); if (Math.hypot(p.getX(i), p.getZ(i)) > 0.05) { const q = 1 + 0.06 * Math.cos(a * 10); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } } cup.computeVertexNormals(); l.push(put(K.paint(cup, 0x6fc8ff, 0xa8e2ff), 0, -0.09, 0)); [[0.125, 0.0, 0xff8fc4], [0.098, 0.055, 0xff9fce], [0.064, 0.105, 0xffb5da]].forEach(([r, y, c]) => l.push(put(ball(r, c, undefined, 14), 0, y, 0, [1, 0.6, 1]))); l.push(put(ball(0.034, 0xe8283f, 0xff5a5a, 10), 0, 0.16, 0)); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = i % 3; l.push(put(ball(0.012, L.RAINBOW[i % 7], undefined, 6), sin(a) * (0.115 - q * 0.027), 0.03 + q * 0.05, Math.cos(a) * (0.115 - q * 0.027), [1, 1.8, 1], a, 0, a)); } }
      if (name === 'melon') { const half = (r, d, c) => { const h = new T.Shape(); h.absarc(0, 0, r, PI, PI * 2, false); h.closePath(); return K.paint(K.solid(h, d, 0.008), c); }; l.push(half(0.2, 0.05, 0x3fae49), half(0.18, 0.056, 0xd9f7c4), half(0.165, 0.062, 0xff4f62)); for (const z of [0.041, -0.041]) [[-0.09, -0.05], [0, -0.05], [0.09, -0.05], [-0.045, -0.1], [0.045, -0.1]].forEach(([x, y]) => l.push(put(ball(0.013, 0x3a2030, undefined, 6), x, y, z, [0.8, 1.4, 0.5]))); l.forEach(g => put(g, 0, 0.08, 0)); }
      if (name === 'lolly') { const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * PI * 2 * 3.1, r = 0.012 + t * 0.135; pts.push(V(Math.cos(a) * r, sin(a) * r + 0.09, 0)); } l.push(K.lock(pts, () => 0.026, t => K.mix(L.PARTS.hair[8], (t * 1.0)), { seg: 90, sides: 8 }), put(K.paint(new T.CylinderGeometry(0.012, 0.012, 0.26, 8), 0xffffff), 0, -0.17, 0), put(UF.bow(0xff5c9d, 0.03), 0, -0.07, 0.02)); }
      l.forEach(g => g.deleteAttribute('aSway')); foods[name] = K.merge(l);
    }
    if (!UF.foodMat) UF.foodMat = K.toy({ roughness: 0.35 });
    const m = new T.Mesh(foods[name], UF.foodMat); m.castShadow = true; return m;
  };
})();
