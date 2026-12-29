/* Unicorn Forest: friendly dinosaurs with round shapes, curious looks and happy hops. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;

  const { ball, put, merge, lock, paint, solid, V } = K;
  const { sin, cos, PI } = Math;
  const ink = 0x352c48, cream = 0xffefd1;
  const homes = [
    { type: 'longneck', x: -1.1, z: 10.2, yaw: 2.9, scale: 1.12 },
    { type: 'stegosaur', x: 5, z: 8, yaw: -2.4, scale: 1.16 },
    { type: 'triceratops', x: -20, z: 12, yaw: 1.8, scale: 1.19 },
    { type: 'stegosaur', x: -29, z: -12, yaw: 0.9, scale: 0.95 },
    { type: 'triceratops', x: 5, z: 34, yaw: 2.8, scale: 1 },
    { type: 'longneck', x: 12, z: -14, yaw: -0.7, scale: 0.96 }
  ];
  const looks = {
    longneck: { skin: 0x1d9d9e, light: 0x67e2be, belly: 0xffe39d, accent: 0x358ab7, headY: 2.13, r: 1.45, pickY: 1.22, call: 'squeak' },
    stegosaur: { skin: 0xe38329, light: 0xffbd58, belly: 0xffe6a2, accent: 0xef557d, headY: 1.04, r: 1.35, pickY: 0.85, call: 'boing' },
    triceratops: { skin: 0x8163c1, light: 0xc3a1fb, belly: 0xead3fc, accent: 0x65d9d3, headY: 1.18, r: 1.3, pickY: 0.9, call: 'snort' }
  };

  function egg(color, x, y, z, scale, top, tilt = 0, detail = 12) {
    return put(ball(1, color, top, detail), x, y, z, scale, tilt);
  }

  function curve(points, radius, from, to, seg = 11) {
    const colors = [from, to];
    return lock(points.map(p => V(...p)), radius, t => K.mix(colors, t), { seg, sides: 10 });
  }

  function face(p) {
    const noseZ = 0.37, noseY = -0.1;
    const parts = [
      egg(p.skin, 0, 0, 0, [0.46, 0.43, 0.48], p.light),
      egg(p.belly, 0, noseY, noseZ, [0.39, 0.25, 0.36], p.light)
    ];
    // Trace a smile across the surface of the rounded muzzle.
    const smile = [];
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.083, y = -0.22 + i * i * 0.012;
      const z = noseZ + 0.36 * Math.sqrt(1 - (x / 0.39) ** 2 - ((y - noseY) / 0.25) ** 2);
      smile.push([x, y, z]);
    }
    parts.push(curve(smile, t => 0.008 + sin(t * PI) * 0.01, ink, ink));
    for (const side of [-1, 1]) {
      const x = side * 0.337, yaw = side * 0.74;
      parts.push(
        put(ball(1, cream, 0xffffff, 12), x, 0.145, 0.275, [0.143, 0.168, 0.085], 0, yaw),
        put(ball(1, ink, 0x574866, 12), x + side * 0.041, 0.142, 0.343, [0.081, 0.107, 0.038], 0, yaw),
        egg(0xffffff, x + side * 0.038 - 0.027, 0.184, 0.371, [0.032, 0.034, 0.028], undefined, 0, 8),
        egg(0xffa6a8, side * 0.397, -0.074, 0.318, [0.062, 0.044, 0.087]),
        egg(p.accent, side * 0.15, 0.007, 0.669, [0.03, 0.02, 0.025], undefined, 0, 8)
      );
    }
    return parts;
  }

  function plate(color, x, y, z, size, lean) {
    const s = new T.Shape();
    s.moveTo(-0.29, -0.17);
    s.quadraticCurveTo(-0.34, 0.03, -0.19, 0.3);
    s.quadraticCurveTo(-0.06, 0.52, 0.04, 0.46);
    s.quadraticCurveTo(0.27, 0.28, 0.31, -0.14);
    s.quadraticCurveTo(0, -0.24, -0.29, -0.17);
    s.closePath();
    const g = paint(solid(s, 0.12, 0.045), color, 0xffb375);
    return put(g, x, y, z, size, lean, PI / 2);
  }

  function geometry(type, p, articulated = false) {
    const long = type === 'longneck', plated = type === 'stegosaur';
    const body = [
      egg(p.skin, 0, 0.79, -0.07, [0.59, 0.59, 0.93], p.light, 0, 16),
      egg(p.belly, 0, 0.59, 0.36, [0.48, 0.36, 0.56], p.light)
    ];
    const feet = [], plates = [];
    for (const side of [-1, 1]) {
      for (const z of [-0.55, 0.49]) {
        const x = side * 0.375;
        const parts = [egg(p.skin, x, 0.32, z, [0.225, 0.32, 0.247], p.light)];
        for (const toe of [-1, 0, 1]) {
          parts.push(egg(cream, x + toe * 0.105, 0.1, z + 0.186, [0.065, 0.073, 0.089], undefined, 0, 8));
        }
        if (articulated) {
          feet.push({ x, z, name: (z > 0 ? 'front-' : 'rear-') + (side < 0 ? 'left' : 'right'), geo: combine(parts).translate(-x, -0.44, -z) });
        } else {
          body.push(...parts);
        }
      }
      for (const [y, z, size] of [[0.84, -0.52, 1], [0.99, -0.34, 0.77], [0.78, -0.26, 0.54]]) {
        const x = side * 0.565 * Math.sqrt(1 - ((y - 0.79) / 0.59) ** 2 - ((z + 0.07) / 0.93) ** 2);
        body.push(egg(p.accent, x, y, z, [0.052 * size, 0.08 * size, 0.09 * size], undefined, 0, 8));
      }
    }

    const headZ = long ? 0.68 : 0.8;
    const head = face(p);
    if (long) {
      head.push(curve([[0, -1.37, -0.19], [0, -0.98, -0.13], [0, -0.45, -0.1], [0, -0.06, -0.08]],
        t => 0.34 - t * 0.15, p.skin, p.light));
    } else if (plated) {
      for (const [z, y, size] of [[0.55, 1.21, 0.55], [0.2, 1.34, 0.9], [-0.2, 1.37, 1], [-0.58, 1.24, 0.82]]) {
        const pair = [-1, 1].map(side => plate(p.accent, side * 0.18, y, z + side * 0.05, size, side * 0.24));
        if (articulated) {
          plates.push({ y, z, geo: combine(pair).translate(0, -y, -z) });
        } else {
          body.push(...pair);
        }
      }
    } else {
      head.push(egg(p.accent, 0, 0.18, -0.235, [0.67, 0.53, 0.15], p.belly, -0.22, 16));
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.4;
        head.push(egg(p.light, sin(a) * 0.58, 0.17 + cos(a) * 0.5, -0.32, [0.16, 0.143, 0.125]));
      }
      for (const side of [-1, 1]) {
        head.push(curve([[side * 0.28, 0.28, 0.21], [side * 0.32, 0.43, 0.32], [side * 0.33, 0.52, 0.44]],
          t => 0.103 * (1 - t) + 0.011, p.belly, cream, 8));
      }
      head.push(curve([[0, 0.066, 0.55], [0, 0.16, 0.62], [0, 0.235, 0.68]], t => 0.107 * (1 - t) + 0.009, p.belly, cream, 8));
    }

    const tail = [curve([[0, 0, 0.24], [0.03, -0.02, -0.24], [0.15, -0.035, -0.68], [0.34, 0.12, -1.06]],
      t => 0.29 * (1 - t) ** 1.2 + 0.009, p.skin, p.light)];
    if (plated) {
      tail.push(plate(p.accent, 0.03, 0.16, -0.27, 0.52, -0.34));
      for (const side of [-1, 1]) {
        tail.push(curve([[0.14 + side * 0.035, 0.02, -0.72], [0.18 + side * 0.15, 0.095, -0.8], [0.21 + side * 0.21, 0.175, -0.88]],
          t => 0.085 * (1 - t) + 0.009, p.accent, cream, 7));
      }
    }

    // Put the long neck's pivot where it joins the body so a nod doesn't pull it loose.
    const headPivotY = long ? 0.85 : p.headY;
    const headPivotZ = long ? 0.49 : headZ;
    const headGeo = combine(head);
    headGeo.translate(0, p.headY - headPivotY, headZ - headPivotZ);
    return { body: combine(body), head: headGeo, tail: combine(tail), headPivotY, headPivotZ, feet, plates };
  }

  function combine(parts) {
    const geometry = merge(parts);
    parts.forEach(part => part.dispose());
    return geometry;
  }

  // Workshop copies can share geometry for the lifetime of a single scene.
  UF.makeDinoFactory = function () {
    const models = new Map();
    const material = new T.MeshLambertMaterial({ vertexColors: true });
    return function makeDino(type) {
      if (!models.has(type)) models.set(type, geometry(type, looks[type], true));
      const model = models.get(type);
      const root = new T.Group();
      const add = (parent, name, geo, x = 0, y = 0, z = 0) => {
        const part = new T.Mesh(geo, material);
        part.name = name;
        part.castShadow = true;
        part.position.set(x, y, z);
        parent.add(part);
        return part;
      };
      add(root, 'body', model.body);
      add(root, 'head', model.head, 0, model.headPivotY, model.headPivotZ);
      add(root, 'tail', model.tail, 0, 0.74, -0.72);
      for (const foot of model.feet) add(root, foot.name, foot.geo, foot.x, 0.44, foot.z);
      if (model.plates.length) {
        const plates = new T.Group();
        plates.name = 'plates';
        root.add(plates);
        model.plates.forEach((plate, i) => add(plates, 'plate-' + i, plate.geo, 0, plate.y, plate.z));
      }
      return root;
    };
  };

  UF.makeDino = type => UF.makeDinoFactory()(type);

  UF.Dinosaurs = function (scene, fx, sound) {
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    const models = {};
    const list = homes.map(({ type, x, z, yaw, scale }, i) => {
      const p = looks[type];
      const g = models[type] || (models[type] = geometry(type, p));
      const m = new T.Group();
      const body = new T.Mesh(g.body, mat), head = new T.Mesh(g.head, mat), tail = new T.Mesh(g.tail, mat);
      body.castShadow = head.castShadow = tail.castShadow = true;
      head.position.set(0, g.headPivotY, g.headPivotZ);
      tail.position.set(0, 0.74, -0.72);
      const ground = L.height(x, z);
      m.add(body, head, tail);
      m.position.set(x, ground, z);
      m.rotation.y = yaw;
      m.scale.setScalar(scale);
      scene.add(m);
      return { kind: 'dinosaur', type, x, z, y: ground, ground, yaw, scale, phase: i * 1.87, joy: 0, m, head, tail, r: p.r * scale, pickY: p.pickY * scale };
    });

    function touch(f) {
      f.joy = 1;
      const p = looks[f.type];
      sound.play(p.call);
      fx.puff(UF.KIND.heart, f.x, f.y + p.headY * f.scale, f.z, { n: 7, color: [0xff6c9e, p.belly], size: 0.31, up: 1.55, spread: 0.8 });
    }

    function update(dt, p) {
      for (const f of list) {
        f.joy = Math.max(0, f.joy - dt / 0.86);
        const t = K.time.value + f.phase;
        const hop = f.joy > 0 ? Math.abs(sin(f.joy * 2 * PI)) * (0.35 + f.joy * 0.29) : 0;
        const dx = p.x - f.x, dz = p.z - f.z;
        const nearby = Math.hypot(dx, dz);
        const yaw = nearby > 0.75 && nearby < 8 ? Math.atan2(dx, dz) : f.yaw;
        f.y = f.ground + hop;
        f.m.position.y = f.y;
        f.m.rotation.y = L.dampAngle(f.m.rotation.y, yaw, 2.2, dt);
        const stretch = 1 + sin(t * 2.65) * 0.018 + hop * 0.1;
        f.m.scale.set(f.scale / Math.sqrt(stretch), f.scale * stretch, f.scale / Math.sqrt(stretch));
        f.head.rotation.x = sin(t * 1.9) * 0.055 - hop * 0.33;
        f.head.rotation.z = cos(t * 1.55) * (0.035 + hop * 0.1);
        f.tail.rotation.y = sin(t * 2.35 + (1 - f.joy) * 8) * (0.18 + f.joy * 0.24);
        f.tail.rotation.x = cos(t * 1.8) * 0.05 + hop * 0.14;
      }
    }

    return { list, update, touch };
  };
})();
