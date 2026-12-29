/* A dragon built from rounded shapes, with the same animation and riding interface as the unicorn. */
(function () {
  'use strict';
  const UF = window.UF, T = window.THREE, K = UF.kit, L = UF.logic, D = L.PARTS;
  if (!T) return;
  const V = K.V, { sin, cos, PI } = Math, { clamp, lerp, smooth, damp } = L;
  const SHAPES = [
    { H: 1.01, width: 0.41, length: 0.82, hs: 1.00, neck: 0.66 },
    { H: 0.73, width: 0.34, length: 0.60, hs: 0.90, neck: 0.54 },
    { H: 0.91, width: 0.49, length: 0.79, hs: 1.07, neck: 0.59 }
  ];
  const WALK_PHASE = [0.25, 0.75, 0.5, 0], GALLOP_PHASE = [0.62, 0.50, 0.12, 0];
  const torsoShapes = new Map();
  const DURATION = { rear: 1.35, twirl: 1.1, eat: 1.9, nod: 1.0, shake: 0.9, hop: 0.6, sneeze: 0.8 };
  const WHITE = 0xfffdf0, INK = 0x271e37, ROSE = 0xff947e;
  const egg = (x, y, z, sx, sy, sz, a, b) => K.put(K.ball(1, a, b, 16), x, y, z, [sx, sy, sz]);
  const curve = (points, radius, a, b = a, opts) => K.lock(
    points.map(p => V(...p)), typeof radius === 'number' ? () => radius : radius,
    t => new T.Color(a).lerp(new T.Color(b), t), opts
  );
  const spike = (points, r, a, b, flat = 0.9) => curve(
    points, t => Math.max(0.001, r * (1 - t * t) * (1 - t * 0.3)),
    a, b, { seg: 9, sides: 10, flat }
  );
  function group(parent, x = 0, y = 0, z = 0) {
    const o = new T.Group();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function mesh(parent, shapes, mat, shadow = true) {
    const geo = K.merge(shapes);
    shapes.forEach(g => g.dispose());
    const m = new T.Mesh(geo, mat);
    m.castShadow = shadow;
    parent.add(m);
    return m;
  }

  function torso(shape) {
    if (torsoShapes.has(shape)) return torsoShapes.get(shape);
    const { width, length } = SHAPES[shape];
    const forms = [
      K.egg([0, 0, 0], [width, width * 0.97, length], 0, 0.10),
      K.egg([0, -0.013, -length * 0.31], [width * 1.025, width * 0.90, length * 0.71], 0, 0.18),
      K.egg([0, width * 0.19, length * 0.49], [width * 0.90, width * 0.91, length * 0.51], 0, 0.18)
    ];
    const result = {
      surface: K.field(forms),
      geometry: K.skin(forms, [-width * 1.31, -width * 1.24, -length * 1.24], [width * 1.31, width * 1.36, length * 1.27], 0.045)
    };
    torsoShapes.set(shape, result);
    return result;
  }

  function wingParts(kind, scales, crest) {
    const wide = kind === 1 ? 0.77 : kind === 3 ? 1.27 : 1.13;
    const elbow = [wide * 0.48, -0.20], tip = [wide, -0.18], outer = [wide * 0.85, 0.45];
    const mid = [wide * 0.53, 0.80], inner = [wide * 0.20, 0.83], end = [0.03, 0.53];
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(wide * 0.21, -0.16, ...elbow);
    s.quadraticCurveTo(wide * 0.83, -0.36, ...tip);
    s.quadraticCurveTo(wide * 0.97, 0.03, ...outer);
    s.quadraticCurveTo(wide * 0.63, 0.43, ...mid);
    s.quadraticCurveTo(wide * 0.34, 0.57, ...inner);
    s.quadraticCurveTo(wide * 0.094, 0.65, ...end);
    s.quadraticCurveTo(-0.04, 0.32, 0, 0);
    const membrane = K.paint(K.solid(s, 0.022, 0.018), crest[0], crest[1]);
    membrane.rotateX(PI / 2);
    const bones = [spike([[0, 0, 0], [elbow[0], 0.04, elbow[1]], [tip[0], 0.02, tip[1]]], 0.081, scales, crest[1])];
    [outer, mid, inner, end].forEach(([x, z], i) => {
      const color = kind === 3 ? K.mix(D.hair[8], i / 3) : crest[1];
      bones.push(spike([[wide * 0.12, 0, -0.01], [x * 0.59, 0.044, z * 0.48], [x, 0.023, z]], 0.040, scales, color));
    });
    return [membrane, ...bones];
  }

  function dressHead(kind, trim) {
    const hat = [];
    if (kind === 1) {
      hat.push(egg(0, 0.36, -0.05, 0.33, 0.045, 0.28, 0x944b37, 0xe99a5c));
      hat.push(egg(0, 0.43, -0.05, 0.25, 0.17, 0.23, 0xc55e3b, 0xffb073));
      hat.push(egg(0, 0.45, 0.15, 0.25, 0.042, 0.24, 0xbe643e, 0xe79552));
    } else if (kind === 2) {
      hat.push(egg(0, 0.39, -0.05, 0.27, 0.07, 0.24, 0xffaa36, 0xffdf73));
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.095, z = 0.12 - x * x * 0.8;
        hat.push(spike([[x, 0.39, z], [x, 0.49, z], [x * 1.10, 0.61 - Math.abs(x) * 0.5, z + 0.012]], 0.053, 0xffb935, 0xffed84));
      }
      hat.push(egg(0, 0.455, 0.171, 0.046, 0.046, 0.038, 0x24aeb5, 0x8affec));
    } else if (kind === 3) {
      hat.push(egg(0, 0.405, -0.07, 0.27, 0.16, 0.24, 0x5962cb, 0x9a90ed));
      hat.push(egg(0, 0.38, -0.06, 0.28, 0.047, 0.25, 0x5e6cce, 0x99b9fa));
      hat.push(spike([[0, 0.46, -0.09], [0.04, 0.63, -0.09], [0.13, 0.70, -0.04]], 0.18, 0x7976e2, 0xb5abff));
      hat.push(egg(0.13, 0.70, -0.04, 0.062, 0.062, 0.062, trim, WHITE));
    } else if (kind === 4) {
      for (let i = -2; i <= 2; i++) {
        const flower = K.put(K.flower(0.082, L.RAINBOW[i + 2]), i * 0.11, 0.36 - Math.abs(i) * 0.018, 0.18, 1, 0.8);
        hat.push(flower);
      }
    }
    return hat;
  }

  UF.Dragon = function (design, opts = {}) {
    const self = { group: new T.Group(), design: null, size: 1 };
    const inner = group(self.group), body = group(inner), model = group(body);
    const scale = opts.scale || 1;
    const toy = K.toy({ roughness: 0.62 });
    const horns = K.toy({ roughness: 0.37, emissive: 0xffd27f, emissiveIntensity: 0 });
    function clear(o) {
      o.traverse(m => { if (m.geometry) m.geometry.dispose(); });
      o.clear();
    }

    let s, neck, head, jaw, tail, tailTip, legs, ears, openEyes, closedEyes, hornTip, wings, wingRoot;
    let base, light, dark, accent, tip;
    let clock = Math.random() * 5, phase = 0, flap = 0, blink = 2, wink = 0, happy = 0, act = null;
    const target = V(0, 0, 0), angles = V(0, 0, 0), bodyTilt = new T.Euler(), levelFeet = new T.Quaternion();
    let move = 0, gallop = 0, air = 0, fly = 0, rest = 0, graze = 0, pitchLook = 0, yawLook = 0, bank = 0;

    function buildBody(d) {
      const { H, width, length } = s;
      const hide = [];
      const rainbow = D.body[d.body] === 'rainbow';
      const { surface, geometry } = torso(opts.shape ?? d.shape);
      const trunk = geometry.clone();
      K.paint(trunk, dark, light);
      if (rainbow) {
        const colours = trunk.attributes.color, positions = trunk.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const c = K.mix(D.hair[8], clamp(0.5 + positions.getZ(i) / (length * 2.3), 0, 1));
          colours.setXYZ(i, c.r, c.g, c.b);
        }
      }
      hide.push(trunk, egg(0, -width * 0.20, length * 0.42, width * 0.74, width * 0.75, length * 0.60, 0xffcd86, 0xffecb3));
      for (let i = 0; i < 3; i++) {
        const z = -length * (0.46 + i * 0.20), y = width * (0.83 - i * 0.12);
        hide.push(crest([0, y, z], 0.16 - i * 0.025, d.style));
      }
      const spots = [[0.06, 0.12], [0.30, 0.16], [-0.20, 0.04], [-0.46, 0.07], [-0.53, -0.08]];
      if (d.pattern) {
        for (const side of [-1, 1]) spots.forEach(([z, y], i) => {
          z *= length / 0.82;
          let px = side * width * 1.25;
          for (let j = 0; j < 20; j++) {
            const dist = surface(px, y, z);
            if (dist < 0.007) break;
            px -= side * dist * 0.8;
          }
          const r = 0.046 + (i % 2) * 0.017, shade = K.mix(D.hair[d.hair], i / spots.length);
          let mark;
          if (d.pattern === 2 || d.pattern === 3) {
            const shape = d.pattern === 2 ? K.heartShape(r) : K.starShape(r, 0.52);
            mark = K.paint(K.solid(shape, 0.009, 0.006), shade);
            K.put(mark, px, y, z, 1, 0, side * PI / 2);
          } else {
            mark = egg(px, y, z, 0.019, d.pattern === 4 ? r * 1.8 : r, d.pattern === 4 ? r * 0.44 : r, shade);
          }
          hide.push(mark);
        });
      }
      if (opts.saddle !== false) {
        hide.push(egg(0, width * 0.94, -0.12, width * 0.76, 0.105, length * 0.49, 0x295d82, 0x4b98be));
        hide.push(egg(0, width + 0.035, -0.12, width * 0.64, 0.079, length * 0.42, 0x925330, 0xdd9c57));
        hide.push(egg(0, width + 0.084, -0.39, width * 0.49, 0.071, 0.082, 0xb2723d, 0xe9b26a));
        hide.push(egg(0, width + 0.092, 0.16, 0.064, 0.055, 0.067, 0xe9a12a, 0xffdc72));
      }
      mesh(model, hide, toy);

      legs = [];
      for (const rear of [false, true]) for (const side of [-1, 1]) {
        const height = H - width * 0.5, upper = height * 0.52, lower = height - upper;
        const hip = group(model, side * width * 0.73, height - H, length * (rear ? -0.58 : 0.52));
        const foot = group(hip, 0, -upper, 0), paw = group(foot, 0, -lower, 0);
        const r = rear ? 0.18 : 0.145;
        mesh(hip, [egg(0, -upper * 0.36, -0.015, r, upper * 0.80, r * 1.08, dark, light)], toy);
        mesh(foot, [egg(0, -lower * 0.38, 0, r * 0.68, lower * 0.64, r * 0.72, dark, base)], toy);
        const toes = [egg(0, 0.083, 0.058, r * 0.92, 0.097, 0.177, dark, light)];
        for (let i = -1; i < 2; i++) toes.push(egg(i * r * 0.49, 0.081, 0.177, 0.038, 0.038, 0.068, 0xffd999, WHITE));
        mesh(paw, toes, toy);
        legs.push({ hip, foot, paw, rear, upper, lower });
      }
    }

    function crest([x, y, z], height, style) {
      const spread = [0.076, 0.124, 0.045, 0.106][style];
      const rise = height * [1, 0.57, 1.27, 0.83][style];
      return spike([[x, y, z], [x, y + rise * 0.60, z - spread * 0.18], [x, y + rise, z - spread]], spread, accent, tip, style === 3 ? 0.47 : 0.75);
    }

    function buildHead(d) {
      const { width, length, hs } = s;
      neck = group(model, 0, width * 0.12, length * 0.54);
      mesh(neck, [
        curve([[0, -0.14, -0.09], [0, s.neck * 0.41, 0.09], [0, s.neck, 0.29]], t => width * (0.86 - 0.30 * t), base, light, { sides: 18 }),
        curve([[0, -0.10, 0.16], [0, s.neck * 0.44, 0.29], [0, s.neck * 0.89, 0.45]], t => width * (0.44 - 0.12 * t), 0xffd190, 0xffedb4),
        crest([0, s.neck * 0.68, -0.045], 0.21, d.style),
        crest([0, s.neck * 0.43, -0.15], 0.17, d.style)
      ], toy);
      head = group(neck, 0, s.neck, 0.29);
      head.scale.setScalar(hs);
      const shapes = [
        egg(0, 0.02, 0, 0.395, 0.375, 0.415, base, light),
        egg(0, -0.105, 0.309, 0.315, 0.194, 0.371, base, light),
        egg(0, -0.161, 0.464, 0.248, 0.138, 0.224, 0xffd995, 0xfff2c2),
        crest([0, 0.33, -0.20], 0.29, d.style),
        crest([0, 0.33, -0.02], 0.22, d.style)
      ];
      jaw = group(head, 0, -0.198, 0.23);
      mesh(jaw, [egg(0, -0.027, 0.19, 0.273, 0.115, 0.254, 0xfabf79, 0xffe8b2)], toy);
      const hornColors = D.horn[d.horn], hornPoints = [[0.255, 0.25, -0.12], [0.301, 0.425, -0.198], [0.32, 0.58, -0.25]];
      const pair = [];
      for (const side of [-1, 1]) {
        pair.push(spike(hornPoints.map(([x, y, z]) => [x * side, y, z]), 0.100, K.mix(hornColors, 0), K.mix(hornColors, 1)));
        shapes.push(egg(side * 0.117, -0.077, 0.642, 0.043, 0.034, 0.019, dark, base));
        shapes.push(egg(side * 0.274, -0.14, 0.475, 0.037, 0.058, 0.063, ROSE, 0xffbd9b));
        for (let i = 0; i < 3; i++) shapes.push(egg(side * (0.21 + i * 0.024), -0.086 - 0.003 * i, 0.574 - i * 0.054, 0.012, 0.012, 0.015, 0xffeba7));
      }
      shapes.push(curve([[-0.246, -0.175, 0.537], [-0.153, -0.224, 0.635], [0, -0.244, 0.666], [0.153, -0.224, 0.635], [0.246, -0.175, 0.537]], 0.012, 0x87543b, 0x87543b, { seg: 18 }));
      mesh(head, shapes, toy);
      mesh(head, pair, horns);
      hornTip = self.hornTip = group(head, ...hornPoints[2]);
      const hat = dressHead(d.hat, tip);
      if (hat.length) mesh(head, hat, toy);

      ears = [];
      openEyes = group(head);
      closedEyes = group(head);
      closedEyes.visible = false;
      const iris = K.mix(D.hair[d.hair], 0.04).lerp(new T.Color(0x4e624a), 0.48);
      for (const side of [-1, 1]) {
        const fin = group(head, side * 0.31, 0.12, -0.12);
        fin.scale.x = side;
        ears.push(fin);
        mesh(fin, [
          spike([[0, 0, 0], [0.14, 0.10, -0.11], [0.27, 0.17, -0.20]], 0.119, base, light, 0.57),
          spike([[0.026, 0.029, 0.064], [0.15, 0.112, -0.056], [0.25, 0.165, -0.173]], 0.064, 0xffa35f, tip, 0.55)
        ], toy);
        const eye = group(openEyes, side * 0.235, 0.112, 0.301);
        eye.rotation.y = side * 0.53;
        mesh(eye, [
          egg(0, 0, 0, 0.126, 0.151, 0.035, dark),
          egg(0, 0.002, 0.024, 0.109, 0.129, 0.048, 0xffefd9, WHITE),
          egg(-side * 0.012, -0.002, 0.064, 0.077, 0.103, 0.032, iris, 0xb96f3a),
          egg(-side * 0.017, 0.011, 0.087, 0.046, 0.073, 0.024, INK),
          egg(-0.036, 0.049, 0.103, 0.024, 0.029, 0.011, WHITE),
          egg(0.025, -0.038, 0.104, 0.012, 0.015, 0.008, WHITE)
        ], toy, false);
        const shut = group(closedEyes, side * 0.238, 0.11, 0.318);
        shut.rotation.y = eye.rotation.y;
        mesh(shut, [curve([[-0.090, -0.010, 0.005], [-0.045, 0.047, 0.036], [0.022, 0.052, 0.043], [0.085, 0.002, 0.005]], 0.014, INK)], toy, false);
      }
    }

    function buildTail(style) {
      const { width, length } = s;
      tail = group(model, 0, -0.046, -length * 0.77);
      mesh(tail, [
        curve([[0, 0, 0], [0, -0.10, -0.32], [0.06, -0.18, -0.66], [0.15, -0.16, -0.85]], t => width * (0.57 - t * 0.39), base, light, { sides: 14 }),
        crest([0, 0.11, -0.31], 0.15, style),
        crest([0.055, -0.055, -0.62], 0.11, style)
      ], toy);
      tailTip = group(tail, 0.15, -0.16, -0.83);
      mesh(tailTip, [
        spike([[0, 0, 0], [0.12, 0.03, -0.17], [0.17, 0.17, -0.37]], width * 0.20, base, light),
        spike([[0.08, 0.038, -0.16], [0.16, 0.115, -0.24], [0.235, 0.237, -0.41]], width * 0.19, accent, tip, 0.43)
      ], toy);
      tail.scale.setScalar(0.78 + length * 0.25);
    }

    self.setWings = kind => {
      if (wingRoot && self.wingKind === kind) return;
      if (wingRoot) clear(wingRoot);
      else wingRoot = group(model);
      self.wingKind = kind;
      wings = [];
      if (!kind) return;
      const c = kind === 3 ? [0xffa466, 0xe2a2fc] : [accent, tip];
      const parts = wingParts(kind, base, c);
      for (const side of [-1, 1]) {
        const wing = group(wingRoot, side * s.width * 0.76, s.width * 0.54, s.length * 0.25);
        const hinge = group(wing);
        hinge.scale.set(side * s.hs, s.hs, s.hs);
        mesh(hinge, parts.map(g => g.clone()), toy);
        wings.push({ wing, side });
      }
      parts.forEach(g => g.dispose());
    };
    self.setDesign = d => {
      d = L.fixDesign(d);
      if (self.design && Object.keys(d).every(k => self.design[k] === d[k])) return;
      self.design = d;
      s = self.spec = { ...SHAPES[opts.shape ?? d.shape], shape: d.shape };
      s.C = [0, s.H + s.width * 0.12 + s.neck, s.length * 0.54 + 0.29];
      s.tall = s.C[1] + 0.58 * s.hs;
      base = new T.Color(D.body[d.body] === 'rainbow' ? 0x85dcbd : D.body[d.body]);
      dark = base.clone().lerp(new T.Color(0x367153), 0.34);
      light = base.clone().lerp(new T.Color(WHITE), 0.27);
      accent = K.mix(D.hair[d.hair], 0);
      tip = K.mix(D.hair[d.hair], 1);
      clear(model);
      body.position.y = s.H;
      wingRoot = null;
      buildBody(d);
      buildHead(d);
      buildTail(d.style);
      self.setWings(d.wings);
      if (self.onRebuild) self.onRebuild();
    };
    self.seat = () => ({ bone: body, y: s.width + 0.08, z: -0.15 });
    /** Places where mud or foam can sit, as on the unicorn. */
    self.skin = () => {
      const { surface } = torso(opts.shape ?? s.shape), out = [], r = L.rng(77);
      for (let i = 0; i < 20; i++) { const side = i % 2 ? 1 : -1, z = lerp(-s.length * 0.78, s.length * 0.62, (i >> 1) / 9 * 0.92 + r() * 0.08), a = side * (0.65 + r() * 1.3), n = V(sin(a), cos(a), 0), o = n.clone().multiplyScalar(s.width * 1.7); o.z = z; for (let j = 0; j < 30; j++) { const q = surface(o.x, o.y, o.z); if (q < 0.005) break; o.addScaledVector(n, -q * 0.8); } out.push({ bone: body, p: o, n, s: s.width * (0.26 + r() * 0.2) }); }
      for (const q of [1, -1]) out.push({ bone: neck, p: V(q * s.width * 0.66, s.neck * 0.42, 0.09), n: V(q, 0, 0), s: 0.07 });
      legs.forEach(l => { const w = l.rear ? 0.18 : 0.145, q = Math.sign(l.hip.position.x); out.push({ bone: l.hip, p: V(q * w, -l.upper * 0.4, 0), n: V(q, 0, 0), s: 0.075 }); }); return out;
    };
    let shawl = null; self.scarf = on => {
      if (shawl) { shawl.parent && shawl.parent.remove(shawl); shawl.geometry.dispose(); shawl = null; } if (!on) return; const r = s.width * 0.7 + 0.04, c = new T.Color(0xff5c4d), w = new T.Color(0xffffff), g = K.paint(new T.TorusGeometry(r, 0.07, 10, 30), c), a = g.attributes.color, p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.floor((Math.atan2(p.getY(i), p.getX(i)) + PI) / (PI / 5)) % 2) a.setXYZ(i, w.r, w.g, w.b); K.put(g, 0, s.neck * 0.36, 0.06, 1, PI / 2 + 0.28);
      const tail = K.lock([V(r * 0.7, s.neck * 0.3, r * 0.85), V(r * 0.8, s.neck * 0.3 - 0.2, r + 0.1), V(r * 0.75, s.neck * 0.3 - 0.42, r + 0.02)], t => 0.065 * (0.8 + t * 0.35), t => (Math.floor(t * 6) % 2 ? w : c), { flat: 0.4, seg: 10 }); tail.deleteAttribute('aSway'); shawl = new T.Mesh(K.merge([g, tail]), toy); shawl.castShadow = true; neck.add(shawl);
    };
    self.mouthAt = o => head.localToWorld(o.set(0, -0.20, 0.69));
    self.headAt = o => head.localToWorld(o.set(0, 0, 0.13));
    self.hornAt = o => hornTip.localToWorld(o.set(0, 0, 0));
    self.glow = v => { horns.emissiveIntensity = v; };
    self.smile = t => { happy = Math.max(happy, t); };
    self.acting = () => act && act.name;
    self.play = (name, force) => {
      if (!DURATION[name] || (act && act.name !== 'eat' && !force)) return false;
      act = { name, t: 0 };
      return true;
    };
    self.gait = () => ({ phase, move, gallop });
    self.update = (dt, m) => {
      const sp = m.speed || 0, look = !act && m.look, size = self.size * scale;
      const pace = sp / (self.size * Math.max(scale, 0.75));
      clock += dt;
      move = damp(move, smooth(0.05, 1.1, pace), 9, dt);
      gallop = damp(gallop, smooth(4.2, 7.5, pace), 6, dt);
      air = damp(air, m.air || m.fly ? 1 : 0, 10, dt);
      fly = damp(fly, m.fly ? 1 : 0, 6, dt);
      rest = damp(rest, m.rest ? 1 : 0, 3, dt);
      graze = damp(graze, m.graze && !act ? 1 : 0, 3, dt);
      bank = damp(bank, clamp(m.turn || 0, -1, 1) * -0.17, 5, dt);
      pitchLook = damp(pitchLook, look ? clamp(look.x, -0.42, 0.47) : 0, 4, dt);
      yawLook = damp(yawLook, look ? clamp(look.y, -0.90, 0.90) : sin(clock * 0.48) * 0.25 * (1 - move), 4, dt);
      const length = s.H - s.width * 0.5;
      const stride = length * lerp(0.98, 2.75, gallop), stance = lerp(0.6, 0.28, gallop);
      phase = (phase + dt * Math.min(sp / (stride * size), scale < 1 ? 4.6 : 3.8)) % 1;
      const wave = phase * PI * 2, breath = sin(clock * 2.05), idle = 1 - move;
      const groundLift = move * length * lerp(-0.055 + 0.018 * sin(wave * 2), -0.09 + 0.05 * sin(wave), gallop) + breath * 0.012;
      const groundPitch = sin(wave) * gallop * 0.047 + graze * 0.06;
      levelFeet.setFromEuler(bodyTilt.set(groundPitch, 0, bank)).invert();
      let lift = groundLift + breath * fly * 0.04;
      let pitch = groundPitch - fly * 0.08;
      let neckPitch = 0.035 * breath * idle + 0.07 * sin(wave * 2) * move + 0.97 * graze + 0.68 * rest;
      let headPitch = pitchLook + 0.37 * graze + rest * 0.24, yaw = 0, roll = bank, turnHead = yawLook;
      let jawOpen = 0, showHappy = happy > 0.03, leap = 0, rear = 0;
      if (act) {
        act.t += dt;
        const t = clamp(act.t / DURATION[act.name], 0, 1);
        const pulse = sin(PI * t), hold = smooth(0, 0.24, t) * smooth(1, 0.74, t);
        switch (act.name) {
          case 'rear': rear = hold; pitch -= 0.64 * hold; neckPitch += 0.21 * hold; break;
          case 'twirl': yaw = smooth(0, 1, t) * PI * 2; leap = pulse; break;
          case 'hop': leap = pulse; pitch -= pulse * 0.09; break;
          case 'eat': neckPitch += 0.22 * hold; jawOpen = (0.12 + 0.12 * sin(act.t * 18)) * hold; break;
          case 'nod': headPitch += sin(act.t * 17) * 0.25 * hold; break;
          case 'shake': turnHead += sin(act.t * 25) * 0.41 * hold; roll += sin(act.t * 23) * 0.032 * hold; break;
          case 'sneeze': headPitch += sin(t * PI * 2 - 0.8) * 0.42 * pulse; jawOpen = 0.34 * pulse; break;
        }
        showHappy ||= (rear + leap > 0.4 || (act.name === 'eat' && t > 0.45));
        if (t === 1) act = null;
      }
      lift += leap * 0.39 + rear * 0.31 - rest * (s.H - s.width * 0.98);
      inner.scale.setScalar(self.size * scale);
      inner.rotation.y = yaw;
      body.position.y = s.H + lift;
      body.rotation.set(pitch, 0, roll);
      neck.rotation.set(neckPitch, turnHead * 0.34, 0);
      head.rotation.set(headPitch, turnHead * 0.66, turnHead * 0.08);
      jaw.rotation.x = jawOpen;
      const tuck = Math.max(air, leap);
      const groundPose = 1 - Math.max(tuck, rest, rear);
      legs.forEach(({ hip, foot, paw, rear: back, upper, lower }, i) => {
        K.groundStep(phase + lerp(WALK_PHASE[i], GALLOP_PHASE[i], gallop), stance, stride * move, length * lerp(0.17, 0.31, gallop) * move, target);
        target.x = hip.position.x; target.y += 0.015 - s.H - groundLift; target.z += hip.position.z;
        target.applyQuaternion(levelFeet).sub(hip.position);
        K.legAngles(target, upper, lower, back ? -1 : 1, angles);
        let swing = lerp(angles.x, back ? 0.66 : -0.80, tuck);
        let bend = lerp(angles.y, back ? 0.69 : 1.27, tuck);
        swing = lerp(swing, back ? -1.06 : -1.28, rest);
        bend = lerp(bend, 2.37, rest);
        hip.rotation.set(swing + (back ? 0.53 : -0.46 + sin(clock * 17 + i) * 0.15) * rear, 0, angles.z * groundPose, 'ZXY');
        foot.rotation.x = bend + (back ? 0.12 : 0.74) * rear;
        paw.rotation.set(-(swing + bend + groundPitch) * groundPose, 0, -(angles.z + bank) * groundPose);
      });
      for (let i = 0; i < ears.length; i++) ears[i].rotation.z = (i === 0 ? -1 : 1) * (sin(clock * 3 + i) * 0.10 - gallop * 0.15 - rest * 0.21);
      tail.rotation.set(0.04 + gallop * 0.19 + rest * 0.28, sin(clock * 2.4) * (0.24 + happy * 0.065), 0.06 * sin(clock * 2));
      tailTip.rotation.y = sin(clock * 2.4 - 0.8) * 0.34;
      flap += dt * lerp(2.1, 10.2, Math.max(fly, air * 0.6));
      wings.forEach(({ wing, side }) => {
        const deploy = Math.max(fly, air * 0.68, rear * 0.35);
        wing.rotation.set(lerp(-0.21, -0.02, deploy), side * lerp(0.58, 0.08, deploy), side * lerp(0.72 + sin(flap) * 0.08, 0.18 + sin(flap) * 0.77, deploy));
      });
      happy = Math.max(0, happy - dt);
      blink -= dt;
      if (blink <= 0) { blink = 1.9 + Math.random() * 3; wink = 0.16; }
      wink = Math.max(0, wink - dt);
      closedEyes.visible = rest > 0.53 || showHappy || wink > 0;
      openEyes.visible = !closedEyes.visible;
    };

    self.setDesign(design);
    self.dispose = () => { clear(model); toy.dispose(); horns.dispose(); };
    return self;
  };
})();
