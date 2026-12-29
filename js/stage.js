/* Forest Friends: the little open-air stage. The flower parade and the clay workshop both play here:
   one round hilltop above the clouds, a sky that turns to night, and a camera that always shows the whole lawn. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const { sin, cos, PI } = Math, V = K.V, put = K.put, ball = K.ball, lerp = L.lerp, damp = L.damp;

  /** The lawn: x from -4 to 4, z from -2.6 (far) to 2.6 (near). Everything playable happens on it. */
  UF.LAWN = { x: 4, z: 2.6 };

  /** reduced: the player asked the device for less motion. */
  UF.Stage = function ({ dragon, sound, reduced }) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 0.5, 300), night = { value: 0 }, self = { scene, camera, night: 0, dragon, reduced };
    let want = 0, clock = 0;

    // ---------------------------------------------------------------- light, the same kinds as in the forest so nothing has to be prepared twice
    const DAYF = new T.Color(0xd3f1e0), NIGHTF = new T.Color(0x2e2f6b); scene.fog = new T.Fog(0xd3f1e0, 60, 200);
    const hemi = new T.HemisphereLight(0xffffff, 0xb9dca0, 2.0), sun = new T.DirectionalLight(0xfff0d2, 2.1); sun.position.set(-7, 14, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; scene.add(hemi, sun);
    const day = { h: new T.Color(0xffffff), g: new T.Color(0xb9dca0), s: new T.Color(0xfff0d2) }, dark = { h: new T.Color(0x8f95ff), g: new T.Color(0x3b4a86), s: new T.Color(0xb9c4ff) };

    // ---------------------------------------------------------------- sky
    const dome = new T.Mesh(new T.SphereGeometry(140, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uNight: night, uT: K.time }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 vD; uniform float uNight,uT; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} vec3 sr(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}\nvoid main(){ vec3 d=normalize(vD); float h=d.y; vec3 a=mix(sr(.99,.92,.95),sr(.50,.81,1.),smoothstep(-.5,-.06,h)), n=mix(sr(.52,.37,.74),sr(.13,.13,.37),smoothstep(-.52,-.08,h)); vec2 s=vec2(atan(d.z,d.x)*34.,asin(d.y)*34.), id=floor(s); float r=hs(id); vec2 o=vec2(hs(id+7.),hs(id+13.))*.6+.2; float st=smoothstep(-.6,-.3,h)*step(.84,r)*smoothstep(.13,0.,length(fract(s)-o))*(.55+.45*sin(uT*2.+r*90.)); gl_FragColor=vec4(mix(a,n+st,uNight),1.);\n#include <colorspace_fragment>\n}' })); dome.renderOrder = -10; scene.add(dome);
    const face = moon => { const m = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshBasicMaterial({ map: UF.skyFace(moon), transparent: true, depthWrite: false, fog: false })); m.renderOrder = -8; scene.add(m); return m; }, sunM = face(false), moonM = face(true);
    const bow = []; L.RAINBOW.forEach((c, i) => bow.push(K.paint(new T.RingGeometry(8.4 - i * 0.33, 8.74 - i * 0.33, 60, 1, 0, PI), c))); const bowMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, fog: false, side: T.DoubleSide }), arc = new T.Mesh(K.merge(bow), bowMat); arc.renderOrder = -7; scene.add(arc);

    // ---------------------------------------------------------------- ground and what stands around it
    { const S = 1024, tex = K.canvas(S, S, g => { // 24 units wide, the lawn in the middle
        const at = v => (v / 24 + 0.5) * S, r = L.rng(12); g.fillStyle = '#74c455'; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 320; i++) { g.fillStyle = r() < 0.5 ? 'rgba(96,184,78,.35)' : 'rgba(150,218,104,.3)'; g.beginPath(); g.ellipse(r() * S, r() * S, 14 + r() * 40, 9 + r() * 20, r() * 3, 0, 7); g.fill(); }
        const q = g.createRadialGradient(0, 0, 0.55, 0, 0, 1); q.addColorStop(0, 'rgba(152,220,100,1)'); q.addColorStop(0.82, 'rgba(146,214,96,.95)'); q.addColorStop(1, 'rgba(146,214,96,0)'); g.save(); g.translate(at(0), at(0)); g.scale(5.4 / 24 * S, 3.6 / 24 * S); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
        g.lineCap = 'round'; g.lineWidth = 2.2; for (let i = 0; i < 1500; i++) { const x = r() * S, y = r() * S; g.strokeStyle = r() < 0.5 ? 'rgba(70,160,62,.4)' : 'rgba(205,245,150,.42)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 5 - r() * 7); g.stroke(); } });
      // A round hill whose sides fall away: grass on top, earth below.
      const g = new T.LatheGeometry([[0, -4.6], [2.4, -4.2], [5, -3.1], [7.4, -1.9], [8.5, -1.2], [8.95, -0.62], [8.72, -0.2], [8.2, -0.03], [7.4, 0], [0, 0]].map(p => new T.Vector2(p[0], p[1])), 64), p = g.attributes.position, uv = g.attributes.uv, C = [], c = new T.Color(), up = new T.Color(1, 1, 1), earth = new T.Color(0xb98a68), low = new T.Color(0x8d6a8f);
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); uv.setXY(i, p.getX(i) * 1.18 / 24 + 0.5, 0.5 - p.getZ(i) * 0.7 / 24); c.copy(up); if (y < -0.9) c.copy(earth).lerp(low, Math.min(1, (-0.9 - y) / 3)); C.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      const hill = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex, vertexColors: true, side: T.DoubleSide })); hill.scale.set(1.18, 1, 0.7); hill.receiveShadow = true; scene.add(hill); }
    const lamb = new T.MeshLambertMaterial({ vertexColors: true }), set = [], r = L.rng(dragon ? 71 : 31);
    const tree = (x, z, s, pink) => { set.push(put(K.paint(new T.CylinderGeometry(0.13, 0.2, 1.5, 8), 0x8a5a3c, 0xa8744e), x, 0.7 * s, z, s)); const a = pink ? 0xff8fc0 : 0x3f9e4a, b = pink ? 0xffd0e4 : 0x8ad65c; [[0, 2.15, 0, 0.86], [0.55, 1.75, 0.15, 0.58], [-0.52, 1.8, -0.1, 0.62], [0, 1.72, 0.5, 0.54]].forEach(([u, v, w, q]) => set.push(put(ball(q, a, b, 11), x + u * s, v * s, z + w * s, s))); };
    [[-8.1, -2.6, 1.0], [-6.7, -3.9, 1.05, 1], [-4.7, -4.9, 0.85], [8.0, -2.7, 1.0, 1], [6.6, -4.0, 1.05], [4.7, -4.95, 0.8]].forEach(t => tree(...t));
    for (let i = 0; i < 30; i++) { const a = r() * PI * 2, k = 0.9 + r() * 0.1, x = cos(a) * 9.6 * k, z = sin(a) * 5.7 * k, s = 0.26 + r() * 0.26; set.push(put(ball(1, 0x3f9e4a, 0x7fd05a, 10), x, s * 0.35, z, [s * 1.3, s, s])); }
    const cols = [0xff7fb5, 0xffffff, 0xffc94d, 0xb58cff, 0x7cc8ff, 0xff6a5c]; for (let i = 0; i < 190; i++) { const a = r() * PI * 2, k = 1 + r() * 0.52, x = cos(a) * 5.7 * k, z = sin(a) * 3.55 * k; set.push(put(K.flower(0.1 + r() * 0.06, cols[Math.floor(r() * 6)]), x, 0.12, z, 1, 0.25, r() * 6, 0)); }
    { const m = new T.Mesh(K.merge(set), lamb); m.castShadow = true; m.receiveShadow = false; scene.add(m); set.forEach(g => g.dispose()); }
    const cloudMat = new T.MeshBasicMaterial({ vertexColors: true, fog: false }), clouds = [[-13.5, -1.2, -25, 1.0], [5.4, -5.6, -21, 1.15], [-7.5, -7.4, -20, 0.95], [13, -7.6, -22, 1.3], [-10, -9, -4, 1.2], [9.5, -9.5, -2, 1.3], [0.5, -10, 3, 1.4]].map(([x, y, z, s]) => { const l = [-1, -0.4, 0.3, 0.95].map((u, i) => put(ball(1.25 - Math.abs(u) * 0.5, 0xf3e6f7, 0xffffff, 12), u * 2.2, i % 2 * 0.3, 0, [1.2, 0.85, 0.8])), m = new T.Mesh(K.merge(l), cloudMat); m.position.set(x, y, z); m.scale.setScalar(s); m.renderOrder = -6; scene.add(m); return m; });

    // ---------------------------------------------------------------- what a full family has earned: flower beds, or crystals, along the back of the lawn
    const decor = Array.from({ length: 7 }, (_, i) => {
      const a = PI * (1.12 + i * 0.127), x = cos(a) * 5.6, z = sin(a) * 3.5, l = [], c = L.RAINBOW[i];
      if (dragon) for (let j = 0; j < 5; j++) { const h = 0.42 + (j * 0.37 % 1) * 0.55, g = new T.CylinderGeometry(0.02, 0.13, h, 6); l.push(put(K.paint(g, c, new T.Color(c).lerp(new T.Color(0xffffff), 0.65)), sin(j * 2.5) * 0.24, h / 2, cos(j * 2.5) * 0.18, 1, cos(j * 2.5) * 0.3, 0, -sin(j * 2.5) * 0.3)); }
      else { l.push(put(ball(0.5, 0x4aa84e, 0x7fd05a, 14), 0, 0.02, 0, [1, 0.4, 0.75])); for (let j = 0; j < 9; j++) { const q = j * 2.4, d = 0.1 + (j % 3) * 0.13; l.push(put(K.flower(0.12, c, 0xffd84d), sin(q) * d * 1.2, 0.27 - d * 0.32, cos(q) * d * 0.9, 1, cos(q) * 0.4, 0, -sin(q) * 0.4)); } }
      const m = new T.Mesh(K.merge(l), lamb); m.position.set(x, 0, z); m.castShadow = true; m.visible = false; scene.add(m); return { m, x, z, t: 9, c, delay: 0 };
    });
    let owned = 0; self.decorate = n => { owned = n; decor.forEach((d, i) => { d.m.visible = i < n; }); };
    const chime = i => { const d = decor[i]; d.t = 0; sound.play('note', i); self.fx.puff(dragon ? UF.KIND.glint : UF.KIND.petal, d.x, 0.6, d.z, { n: 12, color: [d.c, 0xffffff], size: 0.24, spread: 1.4, up: 2.4, grav: 1.6, life: 1.4, spin: 4 }); };
    /** A finger on a bed or crystal. True if there was one. */
    self.touchDecor = (x, z) => { for (let i = 0; i < owned; i++) if (Math.hypot(decor[i].x - x, decor[i].z - z) < 0.75) { chime(i); return true; } return false; };
    /** All of them, one after the other. */
    self.wave = () => { for (let i = 0; i < owned; i++) decor[i].delay = 0.01 + i * 0.16; };

    self.fx = new UF.Fx(scene);

    // ---------------------------------------------------------------- camera
    // The bath is looked at from nearer than the lawn.
    const near = [[-2.5, 0, 1.5], [2.5, 0, 1.5], [-2.9, 0, -1.4], [2.9, 0, -1.4], [-1.5, 2.85, 0], [1.5, 2.85, 0]].map(p => V(...p)); self.close = false;
    const corners = [[-4.5, 0, 2.9], [4.5, 0, 2.9], [-5, 0, -3], [5, 0, -3], [-4.4, 1.7, -2.9], [4.4, 1.7, -2.9]].map(p => V(...p)), q = V(0, 0, 0), look = V(0, 0.2, 0), back = V(0, 0.56, 0.83).normalize(); const high = V(9, 0, -24); let W = 1, H = 1;
    /** w, h: the screen. top, bottom: pixels that belong to the buttons. The sky gets at least a quarter of the screen. */
    self.fit = (w, h, ratio, top, bottom) => {
      W = w; H = h; camera.aspect = w / h; camera.clearViewOffset(); const shown = self.close ? near : corners; top = Math.max(top, h * (self.close ? 0.1 : 0.27)); let lo = 0, hi = 0;
      for (let d = 7; d < 60; d += 0.25) {
        camera.position.copy(look).addScaledVector(back, d); camera.lookAt(look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); lo = 9; hi = -9; let wide = 0;
        for (const p of shown) { q.copy(p).project(camera); lo = Math.min(lo, q.y); hi = Math.max(hi, q.y); wide = Math.max(wide, Math.abs(q.x)); }
        if (wide < 0.97 && hi - lo < 2 - 2 * (top + bottom) / h) break;
      }
      // Put the lawn in the middle of what the buttons and the sky leave free.
      camera.setViewOffset(w, h, 0, Math.round(((bottom - top) / h - (lo + hi) / 2) * h / 2), w, h); camera.updateMatrixWorld(); self.fx.resize(h * ratio, camera.fov);
      // The rainbow and the sun find their place in the sky that is left.
      const edge = V(0, 0, -6.1).project(camera).y, foot = skyAt(-0.12, edge - 0.06), crown = skyAt(-0.12, 0.84), k = Math.min(1.12, (crown.y - foot.y + 1) / 8.74); arc.position.set(foot.x, foot.y - 1, -24); arc.scale.setScalar(k); high.copy(skyAt(W > H ? 0.4 : 0.66, W > H ? 0.7 : 0.66));
    };
    function skyAt(nx, ny) { const v = V(nx, ny, 0.5).unproject(camera).sub(camera.position), t = (-24 - camera.position.z) / v.z; return v.multiplyScalar(t).add(camera.position); }
    const ray = new T.Raycaster(), nd = new T.Vector2();
    /** Where a finger (-1..1 on both axes) meets the lawn, or a height above it. Not limited to the lawn. */
    self.ground = (nx, ny, y) => { nd.set(nx, ny); ray.setFromCamera(nd, camera); const o = ray.ray.origin, d = ray.ray.direction, t = ((y || 0) - o.y) / Math.min(d.y, -0.02); return { x: o.x + d.x * t, z: o.z + d.z * t }; };
    /** How far a finger is from a thing, in units of size r at that thing. Below 1: touched. Never smaller than a small fingertip. */
    self.near = (nx, ny, x, y, z, r) => { q.set(x, y, z).project(camera); const dist = camera.position.distanceTo(V(x, y, z)), px = Math.max(34, r / dist * H / (2 * Math.tan(camera.fov * PI / 360))); return Math.hypot((q.x - nx) * W / 2, (q.y - ny) * H / 2) / px; };

    // ---------------------------------------------------------------- the family comes over from the forest, and goes back exactly as it was
    let guests = [];
    self.borrow = family => { guests = family.map(actor => { const m = actor.group, parent = m.parent, p = m.position.clone(), o = m.quaternion.clone(), s = m.scale.clone(); scene.add(m); return { actor, m, parent, p, o, s }; }); };
    self.giveBack = () => { for (const { m, parent, p, o, s } of guests) { parent.add(m); m.position.copy(p); m.quaternion.copy(o); m.scale.copy(s); } guests = []; };
    /** Stand actor i somewhere. scale is its size on this stage. */
    self.pose = (i, x, y, z, yaw, scale, pitch) => { const g = guests[i]; if (!g) return; g.m.position.set(x, y, z); g.m.rotation.set(pitch || 0, yaw, 0); g.m.scale.setScalar(scale); };

    self.setNight = (n, now) => { want = n ? 1 : 0; if (now) night.value = want; };
    self.isNight = () => want > 0.5;
    const white = new T.Color(1, 1, 1), dim = new T.Color(0x6d64ad);
    self.update = dt => {
      clock += dt; const n = self.night = night.value = damp(night.value, want, 2.2, dt);
      scene.fog.color.copy(DAYF).lerp(NIGHTF, n); hemi.color.copy(day.h).lerp(dark.h, n); hemi.groundColor.copy(day.g).lerp(dark.g, n); hemi.intensity = lerp(2.0, 1.5, n); sun.color.copy(day.s).lerp(dark.s, n); sun.intensity = lerp(2.1, 1.15, n);
      sunM.position.set(high.x, high.y - 15 * n, -23.5); moonM.position.set(high.x, high.y - 15 * (1 - n), -23.5); sunM.quaternion.copy(camera.quaternion); moonM.quaternion.copy(camera.quaternion); cloudMat.color.copy(white).lerp(dim, n); bowMat.opacity = lerp(0.85, 0.5, n); clouds.forEach((c, i) => { if (!reduced) c.position.x += dt * 0.12 * (i % 2 ? 1 : -1); });
      for (let i = 0; i < owned; i++) { const d = decor[i]; if (d.delay > 0 && (d.delay -= dt) <= 0) chime(i); d.t += dt; const e = Math.exp(-d.t * 3.2) * sin(d.t * 15) * 0.35; d.m.scale.set(1 - e * 0.5, 1 + e, 1 - e * 0.5); }
      self.fx.update(dt);
    };
    return self;
  };
})();
