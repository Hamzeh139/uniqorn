/* Forest Friends: sunshine, rain and snow. Puddles and mud, footprints and snow friends, and the rainbow that comes down as a slide. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const { sin, cos, PI, min, max } = Math, V = K.V, put = K.put, ball = K.ball, damp = L.damp, KD = UF.KIND, UP = V(0, 1, 0), FRONT = V(0, 0, 1);

  // ---------------------------------------------------------------- what sticks to a coat: mud, or foam
  const BLOB = {
    // a splash: one flat middle and drops that ran away from it
    mud: () => K.merge([[0, 0, 0.72, 0.6], [0.62, 0.42, 0.3, 0.24], [-0.66, 0.3, 0.34, 0.25], [-0.3, -0.72, 0.27, 0.4], [0.5, -0.55, 0.32, 0.27], [0.08, 0.78, 0.2, 0.26], [-0.98, -0.18, 0.13, 0.13], [0.98, -0.02, 0.15, 0.13], [0.3, 1.08, 0.1, 0.1], [0.92, 0.75, 0.1, 0.1]].map(([x, y, w, h]) => put(ball(1, 0x6d4226, 0x85563a, 10), x, y, 0, [w, h, 0.13]))),
    foam: () => K.merge([[0, 0, 0.2, 0.75], [0.6, 0.25, 0.1, 0.55], [-0.55, 0.3, 0.12, 0.58], [-0.2, -0.6, 0.1, 0.52], [0.45, -0.5, 0.08, 0.45], [0.05, 0.65, 0.05, 0.42]].map(([x, y, z, s]) => put(ball(s, 0xe8f3ff, 0xffffff, 9), x, y, z)))
  };
  /** actor: a companion with skin(), a list of places { bone, p, n, s }. Every place has an amount from 0 to 1. */
  UF.Coat = function (actor, kind) {
    const self = { want: [], now: [], spots: [] }, mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'mud' ? 0.45 : 0.6 }), geo = BLOB[kind](), M = new T.Matrix4(), Q = new T.Quaternion(), S = V(0, 0, 0), o = V(0, 0, 0); let groups = [], still = false;
    /** Again after every change of body, because the bones are new. */
    self.attach = () => {
      groups.forEach(g => { if (g.m.parent) g.m.parent.remove(g.m); g.m.dispose(); }); groups = []; self.spots = actor.skin(); const n = self.spots.length;
      for (let i = 0; i < n; i++) { if (self.want[i] === undefined) { self.want[i] = 0; self.now[i] = 0; } } self.want.length = self.now.length = n;
      self.spots.forEach((s, i) => { let g = groups.find(q => q.bone === s.bone); if (!g) groups.push(g = { bone: s.bone, at: [] }); g.at.push(i); });
      groups.forEach(g => { g.m = new T.InstancedMesh(geo, mat, g.at.length); g.m.castShadow = false; g.m.frustumCulled = false; g.bone.add(g.m); }); still = false; draw();
    };
    function draw() { for (const g of groups) { let any = false; g.at.forEach((i, k) => { const s = self.spots[i], a = self.now[i]; if (a > 0.02) any = true; const q = max(0.0001, s.s * (kind === 'mud' ? 1 : 1.45) * a); g.m.setMatrixAt(k, M.compose(o.copy(s.p).addScaledVector(s.n, kind === 'mud' ? 0.004 : 0.02), Q.setFromUnitVectors(FRONT, s.n), S.setScalar(q))); }); g.m.visible = any; g.m.instanceMatrix.needsUpdate = true; } }
    /** v from 0 (clean) to 1 (covered). Spots come one after the other. */
    self.level = v => { const n = self.want.length; for (let i = 0; i < n; i++) self.want[i] = max(self.want[i], v * n > (i * 7 % n) ? 1 : 0); };
    self.clean = () => { self.want.fill(0); };
    self.total = () => { let t = 0; for (const w of self.want) t += w; return self.want.length ? t / self.want.length : 0; };
    self.at = (i, out) => { const s = self.spots[i]; return s.bone.localToWorld(out.copy(s.p)); };
    self.facing = (i, out) => { const s = self.spots[i]; return out.copy(s.n).transformDirection(s.bone.matrixWorld); };
    self.update = dt => { let move = false; for (let i = 0; i < self.now.length; i++) { const d = self.want[i] - self.now[i]; if (Math.abs(d) > 0.004) { self.now[i] = damp(self.now[i], self.want[i], 9, dt); move = true; } } if (move || !still) draw(); still = !move; };
    self.dispose = () => { groups.forEach(g => { if (g.m.parent) g.m.parent.remove(g.m); g.m.dispose(); }); groups = []; geo.dispose(); mat.dispose(); };
    self.attach(); return self;
  };

  // ---------------------------------------------------------------- snow friends
  const SNOW = 0xe6eefc, WHITE = 0xffffff, COAL = 0x33304a, snowball = (x, y, z, r, sq) => put(ball(r, SNOW, WHITE, 20), x, y, z, sq || 1);
  function face(y, z, s) { const l = []; for (const q of [1, -1]) l.push(put(ball(0.04 * s, COAL, undefined, 8), q * 0.1 * s, y + 0.05 * s, z - 0.02 * s, [1, 1.25, 0.7]), put(ball(0.045 * s, 0xffa9c0, undefined, 8), q * 0.17 * s, y - 0.05 * s, z - 0.05 * s, [1, 0.7, 0.4])); for (let i = 0; i < 5; i++) { const a = PI * (0.2 + i * 0.15); l.push(put(ball(0.016 * s, COAL, undefined, 6), -cos(a) * 0.1 * s, y - 0.03 * s - sin(a) * 0.075 * s, z + 0.0 * s)); } return l; }
  const carrot = (y, z) => K.lock([V(0, y, z), V(0, y - 0.01, z + 0.13), V(0, y - 0.03, z + 0.26)], t => 0.045 * (1 - t * 0.92), () => new T.Color(0xff8a1f), { seg: 5, sides: 8 });
  const scarf = (y, r, c) => [put(K.paint(new T.TorusGeometry(r, 0.062, 9, 24), c), 0, y, 0, [1, 1, 1.2], PI / 2), put(ball(0.07, c, undefined, 8), 0.12, y - 0.05, r + 0.02), put(ball(0.075, c, undefined, 8), 0.16, y - 0.2, r + 0.06, [0.9, 2.1, 0.5], -0.12)];
  const twig = q => K.lock([V(q * 0.3, 1.1, 0), V(q * 0.55, 1.27, 0.05), V(q * 0.72, 1.45, 0.05)], () => 0.028, () => new T.Color(0x8a5a3c), { seg: 5, sides: 6 });
  function friend(kind, dragon) {
    const l = [];
    if (dragon) { // a dinosaur made of snow: its own shape, almost white
      const type = L.SPECIES[kind], m = UF.makeDino(type), c = new T.Color(), w = new T.Color(0xeef4ff); m.updateMatrixWorld(true); m.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld), a = g.attributes.color; for (let i = 0; i < a.count; i++) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)); if (c.r + c.g + c.b > 0.35) c.lerp(w, 0.84); a.setXYZ(i, c.r, c.g, c.b); } l.push(g); });
      const neck = { longneck: [1.32, 0.33, 0.62], stegosaur: [0.86, 0.36, 0.92], triceratops: [0.9, 0.4, 0.8] }[type]; scarf(0, neck[1], [0x3fa9ff, 0xff5c5c, 0x4cc551][kind]).forEach(g => l.push(put(g, 0, neck[0], neck[2]))); l.forEach(g => { g.deleteAttribute('aSway'); put(g, 0, 0, 0, 0.8); }); return K.merge(l);
    }
    l.push(snowball(0, 0.44, 0, 0.55, [1, 0.9, 1]), snowball(0, 1.06, 0, 0.4), twig(1), twig(-1)); for (let i = 0; i < 3; i++) l.push(put(ball(0.04, [0xff5c9d, 0xffc42e, 0x46a8ff][i], undefined, 8), 0, 0.92 + i * 0.13, 0.385 - Math.abs(i - 1) * 0.02));
    l.push(snowball(0, 1.6, 0, 0.32), ...scarf(1.33, 0.25, [0xff5c9d, 0x8a63ff, 0x35c3b8][kind]), ...face(1.63, 0.3, 1));
    if (kind === 0) { l.push(carrot(1.58, 0.28)); l.push(put(K.paint(new T.CylinderGeometry(0.4, 0.42, 0.04, 22), 0x6b4fc4), 0, 1.84, -0.03, 1, -0.12), put(K.paint(new T.CylinderGeometry(0.24, 0.26, 0.34, 22), 0x6b4fc4, 0x8f73e6), 0, 2.02, -0.05, 1, -0.12), put(K.flower(0.11, 0xff8fc0), 0.14, 1.95, 0.2, 1, 1.2)); }
    if (kind === 1) { l.push(put(ball(0.2, SNOW, WHITE, 14), 0, 1.53, 0.22, [1, 0.8, 1])); l.push(put(K.paint(new T.ConeGeometry(0.075, 0.46, 12), 0xffc93a, 0xfff0a8), 0, 2.08, 0.1, 1, 0.3)); for (const q of [1, -1]) l.push(put(ball(0.09, SNOW, WHITE, 8), q * 0.2, 1.92, 0, [0.7, 1.8, 0.6], 0, 0, q * -0.3)); L.RAINBOW.forEach((c, i) => l.push(put(ball(0.13, c, undefined, 9), 0, 1.93 - i * 0.12, -0.2 - sin(i / 6 * PI) * 0.16))); }
    if (kind === 2) { for (const q of [1, -1]) l.push(put(ball(0.11, SNOW, WHITE, 10), q * 0.13, 2.1, 0, [0.85, 3, 0.6], 0, 0, q * -0.14), put(ball(0.07, 0xffb3cc, undefined, 8), q * 0.135, 2.1, 0.05, [0.7, 3.2, 0.4], 0, 0, q * -0.14)); l.push(put(ball(0.045, 0xff7f9f, undefined, 8), 0, 1.6, 0.32), snowball(0, 0.5, -0.55, 0.16)); }
    l.forEach(g => g.deleteAttribute('aSway')); return K.merge(l);
  }

  /** api: scene, forest, fx, sound, dragon, reduced */
  UF.Weather = function ({ scene, forest, fx, sound, dragon, reduced }) {
    const self = { kind: 0, wet: 0 }, M = new T.Matrix4(), Q = new T.Quaternion(), P = V(0, 0, 0), S = V(1, 1, 1), NONE = new T.Matrix4().makeScale(0, 0, 0), glow = { value: 0 }, shine = { value: 0.25 };

    // ---------------------------------------------------------------- what falls. The graphics card moves every drop.
    const U = { uT: K.time, uP: { value: V(0, 0, 0) }, uA: { value: 0 }, uH: { value: 800 }, uS: { value: 0 }, uNight: { value: 0 } }, rnd = L.rng(17), some = n => { const a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
    const drop = new T.InstancedBufferGeometry(); drop.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); drop.setAttribute('aR', new T.InstancedBufferAttribute(some(reduced ? 350 : 850), 3)); drop.instanceCount = reduced ? 350 : 850;
    const rain = new T.Mesh(drop, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U, vertexShader: 'attribute vec3 aR; uniform float uT; uniform vec3 uP; varying float vY; void main(){ vec2 q=mod(aR.xz*36.-uP.xz+18.,36.)-18.; float y=fract(aR.y-uT*(1.05+aR.x*.35))*15.; vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 w=vec3(q.x+uP.x,uP.y-3.+y,q.y+uP.z); /* nothing right in front of the lens */ float near=smoothstep(2.,5.,-(viewMatrix*vec4(w,1.)).z); w+=(right*position.x*.032+vec3(.06,.8,0.)*position.y)*near; vY=position.y; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: 'uniform float uA,uNight; varying float vY; void main(){ gl_FragColor=vec4(mix(vec3(.80,.90,1.),vec3(.62,.68,1.),uNight),uA*(.95-.75*vY)); }' })); rain.frustumCulled = false; rain.renderOrder = 4; rain.visible = false; scene.add(rain);
    const flakes = new T.BufferGeometry(); flakes.setAttribute('position', new T.BufferAttribute(some(reduced ? 300 : 900), 3));
    const snow = new T.Points(flakes, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'uniform float uT,uH,uS; uniform vec3 uP; varying float vA; void main(){ vec3 r=position; vec2 w=r.xz*40.+vec2(sin(uT*.7+r.y*40.),cos(uT*.6+r.x*40.))*.8; vec2 q=mod(w-uP.xz+20.,40.)-20.; float y=fract(r.y-uT*(.075+r.x*.05))*14.; vec4 m=viewMatrix*vec4(q.x+uP.x,uP.y-3.+y,q.y+uP.z,1.); gl_Position=projectionMatrix*m; vA=smoothstep(0.,1.5,y)*smoothstep(1.6,4.,-m.z); gl_PointSize=min((.07+r.z*.1)*uH/-m.z,40.); }', fragmentShader: 'uniform float uS; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,1.,1.,smoothstep(1.,.35,d)*vA*uS*.92); }' })); snow.frustumCulled = false; snow.renderOrder = 4; snow.visible = false; scene.add(snow);
    self.resize = (h, fov) => { U.uH.value = h / (2 * Math.tan(fov * PI / 360)); };

    // ---------------------------------------------------------------- puddles
    const wetMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    self.puddles = L.PUDDLES.map((p, k) => { const P3 = [0, 0.05, 0], C = [], I = [], n = 30, y0 = L.height(p.x, p.z), a = new T.Color(0x7a4a2c), b = new T.Color(0xa8744c); C.push(a.r, a.g, a.b); for (const ring of [0.8, 1]) for (let i = 0; i < n; i++) { const t = i / n * PI * 2, r = p.r * ring * (1 + 0.13 * sin(t * 3 + k) + 0.07 * sin(t * 5 + k * 2)), x = cos(t) * r, z = sin(t) * r, c = ring < 1 ? a : b; P3.push(x, L.height(p.x + x, p.z + z) - y0 + (ring < 1 ? 0.05 : 0.03), z); C.push(c.r, c.g, c.b); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + n + i, 1 + j, 1 + n + j, 1 + n + i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P3, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, wetMat); m.position.set(p.x, y0, p.z); m.receiveShadow = true; m.visible = false; scene.add(m); return { x: p.x, z: p.z, r: p.r, m, t: 9, y: y0 }; });
    self.puddleAt = (x, z) => self.wet < 0.45 ? -1 : self.puddles.findIndex(p => Math.hypot(p.x - x, p.z - z) < p.r * 0.92);
    self.splat = (i, big) => { const p = self.puddles[i]; p.t = 0; sound.play(big ? 'splat' : 'splash'); fx.puff(KD.dot, p.x, p.y + 0.15, p.z, { n: big ? 34 : 9, color: [0x7a4a2c, 0x9a6a44, 0xb98a60], size: 0.26, spread: big ? 3.4 : 1.6, up: big ? 5 : 2.4, grav: 11, wide: 0.4, life: 1 }); if (big) fx.puff(KD.dot, p.x, p.y + 0.2, p.z, { n: 14, color: 0xcfe6ff, size: 0.18, spread: 4, up: 4, grav: 11, life: 0.9 }); };

    // ---------------------------------------------------------------- footprints
    const PN = 170, prints = new T.InstancedMesh(put(new T.CircleGeometry(1, 12), 0, 0, 0, 1, -PI / 2), new T.MeshBasicMaterial({ color: 0x9fb8e6, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), PN), step = Array.from({ length: PN }, () => null); let pi = 0; for (let i = 0; i < PN; i++) prints.setMatrixAt(i, NONE); prints.frustumCulled = false; prints.renderOrder = 1; prints.visible = false; scene.add(prints);
    self.print = (x, z, yaw, r) => { step[pi] = { x, z, yaw, r, t: 0, y: L.height(x, z) + 0.045 }; pi = (pi + 1) % PN; };

    // ---------------------------------------------------------------- heaps that become friends
    const cold = K.lantern(glow), models = [];
    self.heaps = L.HEAPS.map((h, i) => { const g = new T.Group(), y = L.height(h.x, h.z), add = geo => { const m = new T.Mesh(geo, cold); m.castShadow = true; m.visible = false; g.add(m); return m; }; g.position.set(h.x, y, h.z); g.visible = false; scene.add(g); const parts = [add(K.merge([snowball(0, 0.02, 0, 0.85, [1, 0.42, 0.9]), snowball(0.5, 0, 0.35, 0.34, [1, 0.5, 1]), snowball(-0.55, 0, 0.25, 0.3, [1, 0.5, 1])])), add(K.merge([snowball(0, 0.44, 0, 0.55, [1, 0.9, 1])])), add(K.merge([snowball(0, 0.44, 0, 0.55, [1, 0.9, 1]), snowball(0, 1.06, 0, 0.4)]))], bloom = new T.Mesh(K.merge([put(K.paint(new T.CylinderGeometry(0.045, 0.07, 1.1, 8), 0x4fae48), 0, 0.55, 0), put(put(K.merge([K.flower(0.42, [0xffc42e, 0xff8fc0, 0x8f73e6][i], 0x8a5a3c)]), 0, 0, 0, 1, 1.15), 0, 1.15, 0.05), put(ball(0.2, 0x5cc152, undefined, 8), 0.2, 0.4, 0, [1.2, 0.25, 0.6], 0, 0, 0.5)]), new T.MeshLambertMaterial({ vertexColors: true })); bloom.castShadow = true; bloom.visible = false; bloom.position.copy(g.position); bloom.rotation.y = Math.atan2(-h.x, -h.z); scene.add(bloom); return { i, x: h.x, z: h.z, y, g, parts, bloom, stage: 0, size: 0, t: 9, joy: 0, flower: 0 }; });
    self.friends = () => self.heaps.filter(h => h.stage === 3).length;
    self.touchHeap = i => {
      const h = self.heaps[i]; if (forest.snow < 0.4) return; h.t = 0; fx.puff(KD.dot, h.x, h.y + 0.7, h.z, { n: 16, color: [WHITE, SNOW], size: 0.3, spread: 2, up: 1.8, grav: 4, wide: 0.4, life: 0.8 });
      if (h.stage === 3) { h.joy = 1; sound.play('note', 2 + i * 2); fx.puff(KD.heart, h.x, h.y + 2.2, h.z, { n: 6, color: [0xff5c9d, 0xff9cc6], size: 0.32, up: 1.3, spread: 0.8 }); return; }
      h.stage++; sound.play('snowpop', h.stage); if (h.stage < 3) return;
      if (!models[i]) models[i] = friend(i, dragon); if (!h.parts[3]) { const m = new T.Mesh(models[i], cold); m.castShadow = true; h.g.add(m); h.parts[3] = m; }
      h.joy = 1; sound.play('magic'); fx.puff(KD.star, h.x, h.y + 1.5, h.z, { n: 34, color: L.RAINBOW, size: 0.32, spread: 3, up: 1.8, life: 1.3, wide: 0.4, spin: 6 });
    };

    // ---------------------------------------------------------------- the rainbow comes down
    const SEG = 64, slide = new T.Group(); self.slide = { on: false, s: 0 }; let ribbon;
    { const P3 = [], C = [], I = [], { a, b } = L.SLIDE, d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d, W = 0.25, c = new T.Color(); for (let i = 0; i <= SEG; i++) { const p = L.slideAt(i / SEG); for (let k = 0; k < 7; k++) { c.set(L.RAINBOW[k]); const e = (k - 3.5) * W, up = Math.abs(k - 3) > 2.5 ? 0.2 : 0; for (const [q, y, l] of [[0, up, 1.08], [1, up, 1.08], [1, -0.3, 0.7], [0, -0.3, 0.7]]) { P3.push(p.x + nx * (e + q * W), p.y + y, p.z + nz * (e + q * W)); C.push(min(1, c.r * l), min(1, c.g * l), min(1, c.b * l)); } } }
      for (let i = 0; i < SEG; i++) for (let k = 0; k < 7; k++) for (let q = 0; q < 4; q++) { const u = (i * 7 + k) * 4, v = u + 28, r = (q + 1) % 4; I.push(u + q, v + q, u + r, u + r, v + q, v + r); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P3, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); const flat = g.toNonIndexed(); flat.computeVertexNormals(); const m = K.lantern(shine); m.side = T.DoubleSide; ribbon = new T.Mesh(flat, m); ribbon.castShadow = true; ribbon.frustumCulled = false; slide.add(ribbon);
      for (const [x, z] of [a, b]) { const l = [[0, 0, 1], [0.9, 0.3, 0.7], [-0.85, 0.25, 0.75], [0.35, -0.75, 0.65], [-0.4, 0.8, 0.6]].map(([u, w, r]) => put(ball(r, 0xe9effc, WHITE, 14), u, 0.1, w, [1, 0.55, 1])), f = new T.Mesh(K.merge(l), new T.MeshLambertMaterial({ vertexColors: true })); f.position.set(x, L.height(x, z), z); f.castShadow = true; slide.add(f); } slide.visible = false; scene.add(slide); }
    self.showSlide = on => { if (on === self.slide.on) return; self.slide.on = on; if (on) { sound.play('magic'); sound.play('star'); } };
    /** Which foot is close enough to climb on: 0, 1 or -1. */
    self.foot = (x, z, r) => { if (self.slide.s < 0.98) return -1; const { a, b } = L.SLIDE; return Math.hypot(x - a[0], z - a[1]) < r ? 0 : Math.hypot(x - b[0], z - b[1]) < r ? 1 : -1; };

    // ---------------------------------------------------------------- one button turns the weather
    self.set = k => {
      if (k === self.kind) return; const was = self.kind; self.kind = k; forest.setWeather(k); sound.weather(k); self.showSlide(was === 1 && k === 0);
      if (was === 2) for (const h of self.heaps) { if (h.stage === 3) { h.flower = 1; fx.puff(KD.petal, h.x, h.y + 1, h.z, { n: 20, color: [0xffc42e, 0xff8fc0, 0xffffff], size: 0.26, spread: 2, up: 2, grav: 2, life: 1.4, spin: 5 }); } h.stage = 0; }
      if (k === 2) for (const h of self.heaps) h.flower = 0;
    };
    self.next = () => (self.kind + 1) % 3;
    /** who: { x, y, z } */
    self.update = (dt, who, clock) => {
      const r = forest.rain, s = forest.snow; U.uP.value.set(who.x, who.y, who.z); U.uA.value = r * 0.8; U.uS.value = s; U.uNight.value = forest.night; rain.visible = r > 0.02; snow.visible = s > 0.02; glow.value = forest.night * 0.55 + 0.08; shine.value = 0.22 + forest.night * 0.6;
      self.wet = L.clamp(self.wet + dt * (self.kind === 1 ? 0.28 : self.kind === 2 ? -0.5 : -0.018), 0, 1); const w = L.smooth(0, 0.6, self.wet);
      for (const p of self.puddles) { p.t += dt; const e = Math.exp(-p.t * 4) * sin(p.t * 17) * 0.22, v = w * (1 + e); p.m.visible = w > 0.03; p.m.scale.set(v, 1, v); if (r > 0.5 && p.m.visible && Math.random() < dt * 1.6 && Math.hypot(p.x - who.x, p.z - who.z) < 18) fx.puff(KD.dot, p.x + (Math.random() - 0.5) * p.r, p.y + 0.08, p.z + (Math.random() - 0.5) * p.r, { n: 3, color: 0xe6f2ff, size: 0.1, spread: 0.7, up: 1.3, grav: 7, life: 0.35 }); }
      prints.visible = s > 0.3; let any = false; for (let i = 0; i < PN; i++) { const q = step[i]; if (!q) continue; any = true; q.t += dt; const v = q.r * min(1, q.t * 9) * L.smooth(34, 28, q.t) * L.smooth(0.3, 0.55, s); if (q.t > 34 || s < 0.3) { step[i] = null; prints.setMatrixAt(i, NONE); continue; } prints.setMatrixAt(i, M.compose(P.set(q.x, q.y, q.z), Q.setFromAxisAngle(UP, q.yaw), S.set(v * 0.85, 1, v * 1.2))); } if (any) prints.instanceMatrix.needsUpdate = true;
      for (const h of self.heaps) {
        h.size = damp(h.size, s > 0.45 ? 1 : 0, 2.4, dt); h.t += dt; h.joy = max(0, h.joy - dt * 0.9); h.g.visible = h.size > 0.02; h.bloom.visible = h.bloom.scale.x > 0.02 || h.flower > 0; h.bloom.scale.setScalar(max(0.001, damp(h.bloom.scale.x > 1 ? 0 : h.bloom.scale.x, h.flower * 0.98, 2, dt))); h.bloom.rotation.z = sin(clock * 1.4 + h.i) * 0.06; if (!h.g.visible) continue;
        const e = Math.exp(-h.t * 5) * sin(h.t * 19) * 0.3, call = h.stage < 3 && !reduced ? max(0, sin(clock * 1.6 + h.i * 2) - 0.7) * 0.25 : 0; h.parts.forEach((m, i) => { m.visible = i === h.stage; }); const jump = h.joy > 0 && !reduced ? Math.abs(sin(h.joy * PI * 3)) * 0.5 : 0;
        h.g.position.y = h.y + jump; h.g.scale.set(h.size * (1 - e * 0.5), h.size * (1 + e + call), h.size * (1 - e * 0.5)); if (h.stage === 3) { h.g.rotation.y = L.dampAngle(h.g.rotation.y, Math.atan2(who.x - h.x, who.z - h.z) + (h.joy > 0.3 && !reduced ? (h.joy - 0.3) * 9 : 0), 5, dt); h.g.rotation.z = sin(clock * 2 + h.i) * 0.04; } else h.g.rotation.set(0, 0, 0);
        if (h.stage < 3 && Math.random() < dt * 1.5) fx.puff(KD.glint, h.x + (Math.random() - 0.5) * 1.4, h.y + 0.5 + h.stage * 0.45, h.z + (Math.random() - 0.5), { color: [WHITE, 0xbfe0ff], size: 0.42, spread: 0.2, up: 0.4, life: 0.9 });
      }
      self.slide.s = damp(self.slide.s, self.slide.on ? 1.02 : -0.02, self.slide.on ? 1.3 : 3, dt); const g = L.clamp(self.slide.s, 0, 1); slide.visible = g > 0.01; ribbon.geometry.setDrawRange(0, Math.floor(g * SEG) * 7 * 24); slide.children.forEach((m, i) => { if (i) m.scale.setScalar(max(0.001, min(1, g * 1.4))); });
      if (slide.visible && self.slide.on && Math.random() < dt * 5) { const p = L.slideAt(Math.random() * g); fx.puff(KD.glint, p.x, p.y + 0.4, p.z, { color: [WHITE, 0xffe98a], size: 0.45, spread: 0.6, up: 0.3, life: 0.9 }); }
    };
    return self;
  };
})();
