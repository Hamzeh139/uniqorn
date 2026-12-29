/* Unicorn Forest: bunnies that hop up to you, ducks on the lake, butterflies, and the glowing one that shows the way. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const V = K.V, PI = Math.PI, sin = Math.sin, cos = Math.cos, put = K.put, ball = K.ball;

  function bunny(col) {
    const w = new T.Color(col).lerp(new T.Color(0xffffff), 0.6), l = [put(ball(0.2, col, w, 14), 0, 0.2, -0.04, [0.95, 0.95, 1.15]), put(ball(0.155, col, w, 14), 0, 0.4, 0.14), put(ball(0.08, 0xffffff, undefined, 10), 0, 0.23, -0.28), put(ball(0.075, w, undefined, 10), 0, 0.365, 0.255, [1.1, 0.75, 0.7]), put(ball(0.022, 0xff7f9f, undefined, 8), 0, 0.395, 0.305)];
    for (const s of [1, -1]) { l.push(put(ball(0.05, col, w, 10), s * 0.07, 0.62, 0.09, [0.9, 2.9, 0.6], -0.15, 0, s * -0.16), put(ball(0.03, 0xffa9c0, undefined, 8), s * 0.073, 0.62, 0.117, [0.9, 3.4, 0.4], -0.15, 0, s * -0.16), put(ball(0.03, 0x2a1c30, undefined, 10), s * 0.085, 0.435, 0.258, [0.85, 1.2, 0.6]), put(ball(0.01, 0xffffff, undefined, 6), s * 0.079, 0.45, 0.278), put(ball(0.065, w, undefined, 8), s * 0.1, 0.05, 0.1, [0.9, 0.7, 1.4])); }
    return K.merge(l);
  }
  function duck(col, col2) {
    const l = [put(ball(0.2, col, col2, 14), 0, 0.1, 0, [0.9, 0.72, 1.25]), put(ball(0.13, col, col2, 12), 0, 0.33, 0.17), put(ball(0.06, 0xff9a2e, undefined, 10), 0, 0.31, 0.3, [1, 0.45, 1.2]), put(ball(0.09, col, undefined, 8), 0, 0.18, -0.25, [0.8, 0.7, 1], -0.5)];
    for (const s of [1, -1]) l.push(put(ball(0.1, col, 0xffffff, 10), s * 0.15, 0.14, -0.03, [0.4, 0.75, 1.35]), put(ball(0.02, 0x2a1c30, undefined, 8), s * 0.07, 0.365, 0.275)); return K.merge(l);
  }
  function flutter(cols, glow) { // both wings in one shape, moved by the graphics card
    const l = []; for (const s of [1, -1]) { const h = new T.Shape(); h.moveTo(0, 0); h.bezierCurveTo(s * 0.05, 0.16, s * 0.24, 0.2, s * 0.22, 0.05); h.bezierCurveTo(s * 0.2, -0.01, s * 0.08, -0.02, 0, 0); const q = new T.Shape(); q.moveTo(0, 0); q.bezierCurveTo(s * 0.1, 0.01, s * 0.19, -0.04, s * 0.15, -0.12); q.bezierCurveTo(s * 0.1, -0.16, s * 0.03, -0.08, 0, 0); l.push(K.paint(new T.ShapeGeometry(h, 8), cols[0], cols[1]), K.paint(new T.ShapeGeometry(q, 8), cols[1], cols[0])); }
    const g = K.merge(l.concat([put(ball(0.018, 0x5a3a5a, undefined, 6), 0, 0, 0, [0.8, 4, 0.8])])); g.rotateX(-PI / 2 + PI); g.rotateY(PI);
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: glow ? 0xffc93a : 0x000000, emissiveIntensity: glow ? 0.9 : 0 }), ph = { value: Math.random() * 6 }; m.onBeforeCompile = s => { s.uniforms.uT = K.time; s.uniforms.uPh = ph; s.vertexShader = 'uniform float uT,uPh;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; float fa=sin(uT*13.+uPh)*.95+.25, ax=abs(position.x); transformed.x=sign(position.x)*ax*cos(fa); transformed.y+=ax*sin(fa);'); }; m.customProgramCacheKey = () => 'flutter';
    return new T.Mesh(g, m);
  }

  UF.bunnyModel = bunny;
  UF.flutterModel = flutter;

  /** api: scene, fx, sound */
  UF.Friends = function (scene, fx, sound) {
    const self = { list: [] }, mat = new T.MeshLambertMaterial({ vertexColors: true }), r = L.rng(33), KD = UF.KIND;
    // --- bunnies
    const homes = [[6, 9], [-9, 8], [-24, 1], [30, 8], [4, -20], [-8, 47], [46, 4], [-46, -10]], cols = [0xffffff, 0xd9b08c, 0xb9b3c4, 0xffd0dd];
    const bunnies = homes.map(([x, z], i) => { const m = new T.Mesh(bunny(cols[i % 4]), mat); m.castShadow = true; m.scale.setScalar(0.95 + r() * 0.35); scene.add(m); const b = { kind: 'bunny', x, z, hx: x, hz: z, y: 0, yaw: r() * 6, m, t: 1, hop: 1, from: [x, z], to: [x, z], joy: 0, r: 0.6 }; self.list.push(b); return b; });
    // --- ducks
    const lake = L.PONDS[0], ducks = [0, 1, 2, 3].map(i => { const m = new T.Mesh(i ? duck(0xffd83d, 0xfff0a0) : duck(0xffffff, 0xffffff), mat); m.castShadow = true; m.scale.setScalar(i ? 0.85 : 1.6); scene.add(m); const d = { kind: 'duck', i, m, x: 0, z: 0, y: 0, joy: 0, r: i ? 0.5 : 0.8 }; self.list.push(d); return d; });
    // --- butterflies
    const pal = [[0xff7fb5, 0xffd0e4], [0x6fb8ff, 0xd0ecff], [0xffc23a, 0xfff0a8], [0xb58cff, 0xe9dcff], [0xff8f5a, 0xffd9b0]], bf = Array.from({ length: 12 }, (_, i) => { const m = flutter(pal[i % 5]); m.scale.setScalar(1.1 + r() * 0.6); scene.add(m); return { m, a: r() * 20, x: 0, z: 0, ox: r() * 40, oz: r() * 40 }; });
    // --- the guide
    const guide = flutter([0xffe25a, 0xffffff], true); guide.scale.setScalar(2.3); scene.add(guide); const gp = V(2, 2, 6); let gt = 0; self.guide = gp;

    self.touch = f => { // she tapped one
      f.joy = 1; if (f.kind === 'bunny') { sound.play('squeak'); fx.puff(KD.heart, f.x, f.y + 0.9, f.z, { n: 5, color: [0xff5c9d, 0xff9cc6], size: 0.28, up: 1.3, spread: 0.7 }); } else { sound.play('quack'); fx.puff(KD.bubble, f.x, f.y + 0.4, f.z, { n: 6, color: 0xffffff, size: 0.25, up: 0.9, spread: 1 }); }
    };
    /** p: where she is. star: the nearest star or null. */
    self.update = (dt, p, star, night) => {
      const t = K.time.value;
      bunnies.forEach((b, i) => {
        const d = Math.hypot(p.x - b.x, p.z - b.z); b.joy = Math.max(0, b.joy - dt * 0.9);
        if (b.hop < 1) { b.hop = Math.min(1, b.hop + dt * 2.6); const u = b.hop; b.x = L.lerp(b.from[0], b.to[0], u); b.z = L.lerp(b.from[1], b.to[1], u); }
        else if ((b.t -= dt) < 0) { // curious when she is near, home when she is gone
          let tx, tz; const come = d < 13 && p.slow; if (come && d > 2.6) { tx = p.x; tz = p.z; b.t = 0.05 + r() * 0.25; } else if (d < 13 && d <= 2.6) { b.t = 0.6 + r(); b.yaw = Math.atan2(p.x - b.x, p.z - b.z); tx = null; } else { tx = b.hx + (r() - 0.5) * 9; tz = b.hz + (r() - 0.5) * 9; b.t = 0.5 + r() * 2.4; }
          if (tx !== null) { const a = Math.atan2(tx - b.x, tz - b.z) + (r() - 0.5) * 0.7, s = 0.9 + r() * 0.5, x = b.x + sin(a) * s, z = b.z + cos(a) * s; if (!L.pondAt(x, z) && Math.hypot(x, z) < L.EDGE) { b.from = [b.x, b.z]; b.to = [x, z]; b.hop = 0; b.yaw = a; } else b.yaw += 2; }
        }
        const j = b.joy > 0 ? Math.abs(sin(b.joy * PI * 3)) * 0.7 : 0, h = b.hop < 1 ? sin(b.hop * PI) * 0.42 : 0; b.y = L.height(b.x, b.z) + h + j; b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(b.hop < 1 ? (b.hop - 0.5) * 0.7 : 0, L.dampAngle(b.m.rotation.y, b.yaw + (b.joy > 0 ? b.joy * PI * 2 : 0), 12, dt), 0); const sq = b.hop < 1 ? 1 : 1 + sin(t * 5 + i) * 0.015, s = b.s || (b.s = b.m.scale.x); b.m.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
      });
      ducks.forEach((d, i) => { const a = t * 0.13 - i * 0.24, q = 4.6 + sin(a * 2) * 1.2; d.joy = Math.max(0, d.joy - dt * 0.8); d.x = lake.x + cos(a) * q; d.z = lake.z + sin(a) * q; const j = d.joy > 0 ? Math.abs(sin(d.joy * PI * 2)) * 0.5 : 0; d.y = lake.water + j; d.m.position.set(d.x, d.y + sin(t * 2.2 + i) * 0.02 - (i ? 0.02 : 0.06), d.z); d.m.rotation.set(0, -a + PI + PI * 0 + (d.joy > 0 ? d.joy * PI * 4 : 0), sin(t * 2.2 + i) * 0.05); });
      bf.forEach((b, i) => { b.a += dt; const x = b.ox + sin(b.a * 0.4 + i) * 3 + sin(b.a * 1.1) * 0.8, z = b.oz + cos(b.a * 0.33 + i * 2) * 3 + cos(b.a * 1.3) * 0.8, wx = ((x - p.x + 20) % 40 + 40) % 40 - 20 + p.x, wz = ((z - p.z + 20) % 40 + 40) % 40 - 20 + p.z, dx = wx - b.x, dz = wz - b.z; b.x = wx; b.z = wz; b.m.visible = night < 0.6; b.m.position.set(wx, L.height(wx, wz) + 1.1 + sin(b.a * 1.7 + i) * 0.45, wz); if (Math.hypot(dx, dz) < 1 && Math.hypot(dx, dz) > 1e-4) b.m.rotation.y = L.dampAngle(b.m.rotation.y, Math.atan2(dx, dz), 5, dt); });
      // The guide waits ahead of her, in the direction of the star, and circles the star once she is close.
      guide.visible = !!star; if (star) { const dx = star.x - p.x, dz = star.z - p.z, d = Math.hypot(dx, dz) || 1, q = Math.min(d, 5.2), a = t * 1.8, near = d < 7 ? 1 : 0, tx = p.x + dx / d * q + cos(a) * 0.9 * near + sin(t * 2.3) * 0.4, tz = p.z + dz / d * q + sin(a) * 0.9 * near + cos(t * 1.9) * 0.4, ty = Math.max(L.height(tx, tz) + 1.7, p.y + 1.5) + sin(t * 2.7) * 0.3; const ox = gp.x, oz = gp.z; gp.x = L.damp(gp.x, tx, 3.2, dt); gp.y = L.damp(gp.y, ty, 3, dt); gp.z = L.damp(gp.z, tz, 3.2, dt); guide.position.copy(gp); if (Math.hypot(gp.x - ox, gp.z - oz) > 0.003) guide.rotation.y = L.dampAngle(guide.rotation.y, Math.atan2(gp.x - ox, gp.z - oz), 6, dt); if ((gt -= dt) < 0) { gt = 0.09; fx.puff(KD.glint, gp.x, gp.y, gp.z, { color: [0xffe25a, 0xffffff, 0xffc4e4], size: 0.3, life: 0.9, spread: 0.25, grav: 0.25 }); } }
    };
    return self;
  };
})();
