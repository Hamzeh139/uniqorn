/* Forest Friends: the tiny dinosaur workshop. Tap a footprint and a clay dinosaur pops up.
   Tap the clay dinosaur and it does its trick, then everyone copies what the child made up. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const { sin, cos, PI, max, min, abs } = Math, V = K.V, put = K.put, ball = K.ball, clamp = L.clamp, lerp = L.lerp, damp = L.damp, smooth = L.smooth, KD = UF.KIND;

  const CLAY = 0xd98058, PALE = 0xf6b184, DEEP = 0x9c4f3a, WHITE = new T.Color(0xffffff);
  const TINT = { longneck: 0x5fe3c4, stegosaur: 0xffb23e, triceratops: 0xc29bff };          // the prints
  const VOICE = { longneck: 'squeak', stegosaur: 'tick', triceratops: 'hoof' }, NOTE = { longneck: 5, stegosaur: 2, triceratops: 0 };
  const POOL = { x: 0, z: -0.22, rx: 2.45, rz: 1.14 }, SMALL = 0.6, BIG = 1.04, BIGX = 0.4, BIGZ = -2.25;
  const STAMPS = [{ x: -2.85, z: 1.72 }, { x: 0, z: 2.42 }, { x: 2.85, z: 1.72 }];
  const DRAGON = { x: -3.6, z: -0.85, yaw: 0.95, s: 0.78 };
  const NESTS = [[3.55, -0.75, -1.0], [-4.25, 0.95, 1.2], [2.75, -2.1, -0.5], [-2.65, -2.55, 0.45], [4.35, 0.7, -1.25]], CUB = 0.9;
  const HILL = { x: -1.35, z: -2.75 };
  // How high the next one stands on this one's back, and where a lump of clay sits on the head.
  const BACK = { triceratops: 1.36, stegosaur: 1.62, longneck: 1.36 }, HAT = { longneck: [0, 1.67, 0.13], stegosaur: [0, 0.4, -0.02], triceratops: [0, 0.42, 0.03] }, EYES = { longneck: 2.13, stegosaur: 1.04, triceratops: 1.18 };
  const ORDER = ['triceratops', 'stegosaur', 'longneck'];

  const PICTURES = {
    longneck: '<svg viewBox="0 0 64 64"><path d="M20 62c0-13 7-17 7-27h15c1 11-3 17-2 27z" fill="#2fb3ac"/><ellipse cx="33" cy="25" rx="20" ry="18" fill="#2fb3ac"/><path d="M17 17c5-9 24-12 33 0-9-4-24-4-33 0z" fill="#67e2be"/><ellipse cx="34" cy="33" rx="16" ry="10" fill="#ffe39d"/><ellipse cx="23" cy="21" rx="5.500" ry="7" fill="#fff"/><ellipse cx="45" cy="21" rx="5.500" ry="7" fill="#fff"/><ellipse cx="24.500" cy="22" rx="3.200" ry="4.600" fill="#352c48"/><ellipse cx="43.500" cy="22" rx="3.200" ry="4.600" fill="#352c48"/><path d="M26 35c4 5 12 5 16 0" fill="none" stroke="#352c48" stroke-width="2.600" stroke-linecap="round"/><circle cx="18.500" cy="31" r="3.200" fill="#ffa6a8"/><circle cx="49.500" cy="31" r="3.200" fill="#ffa6a8"/></svg>',
    stegosaur: '<svg viewBox="0 0 64 64"><g fill="#ef557d" stroke="#c93b63" stroke-width="2" stroke-linejoin="round"><path d="M9 27 11 9l13 11z"/><path d="m22 19 10-17 10 17z"/><path d="m40 20 13-11 2 18z"/></g><ellipse cx="32" cy="38" rx="23" ry="21" fill="#f0953a"/><path d="M13 29c7-11 31-11 38 0-11-5-27-5-38 0z" fill="#ffbd58"/><ellipse cx="32" cy="47" rx="17" ry="11" fill="#ffe6a2"/><ellipse cx="21" cy="34" rx="6" ry="7.500" fill="#fff"/><ellipse cx="43" cy="34" rx="6" ry="7.500" fill="#fff"/><ellipse cx="22.500" cy="35" rx="3.500" ry="5" fill="#352c48"/><ellipse cx="41.500" cy="35" rx="3.500" ry="5" fill="#352c48"/><path d="M24 49c4 5 12 5 16 0" fill="none" stroke="#352c48" stroke-width="2.600" stroke-linecap="round"/><circle cx="15" cy="45" r="3.400" fill="#ffa6a8"/><circle cx="49" cy="45" r="3.400" fill="#ffa6a8"/></svg>',
    triceratops: '<svg viewBox="0 0 64 64"><path d="M4 30C3 11 17 3 32 3s29 8 28 27c-5 9-12 12-28 12S9 39 4 30z" fill="#65d9d3" stroke="#3fb0ad" stroke-width="2"/><g fill="#c3a1fb"><circle cx="8" cy="21" r="4"/><circle cx="16" cy="10" r="4"/><circle cx="32" cy="6" r="4"/><circle cx="48" cy="10" r="4"/><circle cx="56" cy="21" r="4"/></g><ellipse cx="32" cy="38" rx="20" ry="20" fill="#9272d2"/><path d="m21 25-5-15 12 11zM43 25l5-15-12 11z" fill="#fff3d6" stroke="#d9c39a" stroke-width="1.600" stroke-linejoin="round"/><ellipse cx="32" cy="48" rx="15" ry="11" fill="#ead3fc"/><path d="m28 42 4-10 4 10z" fill="#fff3d6" stroke="#d9c39a" stroke-width="1.600" stroke-linejoin="round"/><ellipse cx="22" cy="35" rx="5" ry="6.500" fill="#fff"/><ellipse cx="42" cy="35" rx="5" ry="6.500" fill="#fff"/><ellipse cx="23.300" cy="36" rx="3" ry="4.400" fill="#352c48"/><ellipse cx="40.700" cy="36" rx="3" ry="4.400" fill="#352c48"/><path d="M25 50c4 5 10 5 14 0" fill="none" stroke="#352c48" stroke-width="2.600" stroke-linecap="round"/><circle cx="17" cy="45" r="3" fill="#ffa6a8"/><circle cx="47" cy="45" r="3" fill="#ffa6a8"/></svg>'
  };
  const NAMES = { longneck: 'Long-neck', stegosaur: 'Stegosaur', triceratops: 'Triceratops' };

  /** The mark of each foot: round with four toes, pointed like a plate, or three soft pads. Flat, about 1 wide. */
  function printShape(type) {
    const l = [], pad = (x, y, rx, ry, a) => { const g = new T.CircleGeometry(1, 18); g.scale(rx, ry, 1); g.rotateZ(a || 0); g.translate(x, y, 0); l.push(g); };
    if (type === 'longneck') { pad(0, -0.09, 0.33, 0.29); [-0.33, -0.12, 0.12, 0.33].forEach((x, i) => pad(x, 0.33 - abs(x) * 0.42, 0.085, 0.115, -x)); }
    else if (type === 'stegosaur') { const s = new T.Shape(); s.moveTo(0, -0.42); s.quadraticCurveTo(0.42, -0.2, 0.3, 0.1); s.quadraticCurveTo(0, 0.2, -0.3, 0.1); s.quadraticCurveTo(-0.42, -0.2, 0, -0.42); l.push(new T.ShapeGeometry(s, 8)); for (const x of [-0.28, 0, 0.28]) { const q = new T.Shape(), y = 0.17 + (x ? 0 : 0.06); q.moveTo(x - 0.1, y); q.quadraticCurveTo(x - 0.06, y + 0.2, x * 1.15, y + 0.29); q.quadraticCurveTo(x + 0.06, y + 0.2, x + 0.1, y); q.closePath(); l.push(new T.ShapeGeometry(q, 6)); } }
    else { pad(0, 0.19, 0.17, 0.26); pad(-0.24, -0.02, 0.15, 0.24, 0.62); pad(0.24, -0.02, 0.15, 0.24, -0.62); pad(0, -0.26, 0.2, 0.15); }
    l.forEach(g => K.paint(g, 0xffffff)); const g = K.merge(l); l.forEach(q => q.dispose()); g.rotateX(-PI / 2); return g;
  }

  UF.Clay = function ({ stage, sound, reduced }) {
    const self = { onCreate: null, onTreat: null }, fx = stage.fx, calm = reduced ? 0.45 : 1;
    self.choices = L.SPECIES.map(t => ({ label: NAMES[t], svg: PICTURES[t].replace(/(\.\d)00/g, '$1') }));
    const tmp = V(0, 0, 0), M = new T.Matrix4(), Q = new T.Quaternion(), P0 = V(0, 0, 0), S0 = V(1, 1, 1), UP = V(0, 1, 0), col = new T.Color(), NONE = new T.Matrix4().makeScale(0, 0, 0);

    // ---------------------------------------------------------------- the workshop, built once, on the first visit
    let world = null, make, skin, water, stones, stamps, marks, coins, domes, bubbles, hatGeo, apple; const free = {}, bigs = {}, all = [];
    const RIP = [new T.Vector4(0, 0, 9, 0), new T.Vector4(0, 0, 9, 0)]; let rip = 0;
    function build() {
      world = new T.Group(); make = UF.makeDinoFactory(); water = { night: { value: 0 } }; const lamb = new T.MeshLambertMaterial({ vertexColors: true });
      const add = (g, m, x, y, z, shadow) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = !!shadow; world.add(o); return o; };
      // The pool: wet clay that swirls slowly, shines, and sends out rings.
      const g = new T.CircleGeometry(1, 56); g.rotateX(-PI / 2); g.scale(POOL.rx, 1, POOL.rz); const wet = new T.MeshLambertMaterial();
      wet.onBeforeCompile = s => {
        s.uniforms.uT = K.time; s.uniforms.uR = { value: RIP }; s.uniforms.uN = water.night; s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position.xz;');
        s.fragmentShader = 'uniform float uT,uN; uniform vec4 uR[2]; varying vec2 vW; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>',
          `float e=length(vW/vec2(${POOL.rx.toFixed(2)},${POOL.rz.toFixed(2)})); vec2 q=vW*vec2(1.5,2.6); float w=ns(q+vec2(uT*.09,uT*.05)+1.6*ns(q*.7-uT*.06)); vec3 c=mix(vec3(.60,.19,.085),vec3(.80,.31,.15),smoothstep(.25,.8,w)); c=mix(c,vec3(.93,.52,.31),smoothstep(.5,.54,w)*smoothstep(.62,.56,w)*.4);
           float rg=0.; for(int i=0;i<2;i++){ float d=length((vW-uR[i].xy)*vec2(1.,1.35)), a=uR[i].z; rg+=uR[i].w*smoothstep(.13,0.,abs(d-a*1.5))*max(0.,1.-a*.75)+uR[i].w*.6*smoothstep(.1,0.,abs(d-a*1.5+.32))*max(0.,1.-a*.75); }
           c+=vec3(.95,.62,.42)*rg*.62; c+=vec3(1.,.86,.72)*.55*smoothstep(.09,.0,abs(e-.86+.02*sin(vW.x*5.)))*smoothstep(-.15,-.75,vW.y/${POOL.rz.toFixed(2)}); c*=1.-.35*smoothstep(.88,1.,e); diffuseColor.rgb=c;`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.9,.3,.1)*uN*(.16+.5*rg+.5*smoothstep(.5,.54,w)*smoothstep(.62,.56,w));');
      };
      add(g, wet, POOL.x, 0.035, POOL.z).receiveShadow = true;
      // Warm red stones around it, and a tiny hill that puffs.
      const l = [], r = L.rng(17); for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2 + r() * 0.08, s = 0.13 + r() * 0.1, k = 1 + s * 0.42; l.push(put(ball(1, i % 3 ? 0xb8472f : 0xd46a43, i % 2 ? 0xf0946a : 0xe57d58, 9), POOL.x + cos(a) * (POOL.rx + 0.1) * k, s * 0.3, POOL.z + sin(a) * (POOL.rz + 0.1) * k, [s * 1.25, s * 0.85, s], 0, r() * 3)); }
      const cone = new T.LatheGeometry([[0.2, 0.42], [0.13, 0.5], [0.2, 0.56], [0.29, 0.5], [0.43, 0.24], [0.68, 0]].map(p => new T.Vector2(p[0], p[1])).reverse(), 20); l.push(put(K.paint(cone, 0xc65a3a, 0xf6a676), HILL.x, 0, HILL.z), put(ball(0.19, 0xffd27a, undefined, 10), HILL.x, 0.43, HILL.z, [1, 0.3, 1])); [[0.62, 0.2], [-0.6, 0.25], [0.2, 0.62]].forEach(([x, z]) => l.push(put(ball(0.13, 0xb8472f, 0xe57d58, 8), HILL.x + x, 0.04, HILL.z + z, [1.2, 0.8, 1])));
      stones = add(K.merge(l), lamb, 0, 0, 0, true); l.forEach(q => q.dispose());

      skin = make('longneck').children[0].material; skin.onBeforeCompile = glowing; skin.customProgramCacheKey = () => 'clay';
      // Three footprints pressed into mounds of clay. Somebody lives in each of them.
      const shapes = {}; for (const t of L.SPECIES) shapes[t] = printShape(t);
      stamps = L.SPECIES.map((type, i) => {
        const p = STAMPS[i], grp = new T.Group(), m = [put(ball(1, CLAY, PALE, 22), 0, 0.02, 0, [0.76, 0.14, 0.58])], dent = K.paint(shapes[type].clone(), DEEP); m.push(put(dent, 0, 0.166, 0.02, [1.1, 1, 0.88])); const mound = new T.Mesh(K.merge(m), skin); m.forEach(q => q.dispose()); mound.receiveShadow = true;
        const doll = make(type), old = doll.getObjectByName('head'), head = new T.Mesh(old.geometry, skin); head.scale.setScalar(0.5); head.castShadow = true; grp.add(mound, head); grp.position.set(p.x, 0, p.z); world.add(grp);
        // The long neck reaches down through the ground; only the head should look out.
        return { type, i, x: p.x, z: p.z, grp, mound, head, low: (type === 'longneck' ? -1.28 : 0) * 0.5, t: 9, duck: 0 };
      });
      hatGeo = K.merge([put(ball(0.2, CLAY, PALE, 12), 0, 0, 0, [1.15, 0.72, 1]), put(ball(0.12, CLAY, PALE, 10), 0.03, 0.15, 0, [1, 0.8, 1]), put(ball(0.06, PALE, undefined, 8), 0.07, 0.26, 0)]);
      // Prints left by moves: six for the routine, twelve more for the lollipop.
      const flat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); marks = {}; for (const t of L.SPECIES) { const m = marks[t] = new T.InstancedMesh(shapes[t], flat, 18); for (let i = 0; i < 18; i++) { m.setMatrixAt(i, NONE); m.setColorAt(i, WHITE); } m.frustumCulled = false; m.renderOrder = 2; world.add(m); }
      // A pale disc under every print, so the routine reads like a row of buttons on the dark clay.
      { const d = new T.CircleGeometry(0.5, 24); d.rotateX(-PI / 2); K.paint(d, 0xffffff); coins = new T.InstancedMesh(d, flat, 18); for (let i = 0; i < 18; i++) { coins.setMatrixAt(i, NONE); coins.setColorAt(i, WHITE); } coins.frustumCulled = false; coins.renderOrder = 1; world.add(coins); }
      const cap = new T.SphereGeometry(0.52, 20, 10, 0, PI * 2, 0, PI / 2); K.paint(cap, CLAY, PALE); domes = [-1, 0, 1].map(i => { const o = add(cap, skin, POOL.x + i * 1.55, 0.02, POOL.z, true); o.visible = false; return { o, t: 9, up: 0 }; });
      const soap = K.toy({ transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.08 }), bg = ball(1, 0xbfeaff, 0xffd9f2, 20); bubbles = Array.from({ length: 6 }, () => { const o = add(bg, soap); o.visible = false; o.renderOrder = 3; return { o, s: 0, want: 0 }; });
      apple = UF.food('apple'); apple.visible = false; world.add(apple);
      for (const t of L.SPECIES) { free[t] = []; const b = bigs[t] = doll(t); b.g.visible = false; b.hat.visible = false; if (b.plates.length) b.plates.forEach(p => { p.material = p.material.clone(); p.material.onBeforeCompile = glowing; p.material.customProgramCacheKey = () => 'clay'; p.material.emissive.set(0xfff08a); p.material.emissiveIntensity = 0; }); }
    }
    /** After dark the clay is lit from inside, in its own colours, like a lantern. */
    function glowing(s) { s.uniforms.uN = water.night; s.fragmentShader = 'uniform float uN;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.62)*uN*.62;'); }
    /** One jointed dinosaur. g stands somewhere, root leans and stretches inside it. */
    function doll(type) {
      const root = make(type), g = new T.Group(), part = n => root.getObjectByName(n), plates = part('plates'), hat = new T.Mesh(hatGeo, skin); g.add(root); world.add(g); root.traverse(o => { if (o.isMesh) o.castShadow = o.name === 'body' || o.name === 'head'; }); hat.position.set(...HAT[type]); part('head').add(hat);
      const d = { type, g, root, hat, head: part('head'), tail: part('tail'), feet: ['front-left', 'front-right', 'rear-left', 'rear-right'].map(part), plates: plates ? plates.children : [], move: null, k: 0, pace: 1, amp: 1, seed: Math.random() * 9 }; all.push(d); return d;
    }
    function borrowDoll(type) { // never more than a handful of each, however fast she taps
      const d = free[type].pop() || (all.filter(q => q.type === type).length < 6 ? doll(type) : null); if (d) return d;
      const i = leaving.findIndex(q => q.type === type); return i < 0 ? doll(type) : leaving.splice(i, 1)[0].d;
    }

    // ---------------------------------------------------------------- the three moves. Every dinosaur can do every move, in its own body
    function begin(d, move, seconds) { d.move = move; d.k = 0; d.pace = 1 / seconds; }
    function pose(d, dt, y, clock) {
      const t = clock + d.seed, a = d.amp * calm; let up = 0, lean = 0, roll = 0, stretch = sin(t * 2.4) * 0.018, headX = sin(t * 1.7) * 0.06, headZ = sin(t * 1.3) * 0.05, tail = sin(t * 2.2) * 0.2, tailX = 0;
      for (const f of d.feet) { f.position.y = 0.44; f.rotation.x = 0; } for (const p of d.plates) { p.scale.setScalar(1); p.rotation.z = 0; }
      if (d.move) {
        d.k += dt * d.pace; const k = min(1, d.k), h = smooth(0, 0.2, k) * smooth(1, 0.8, k);
        if (d.move === 'longneck') { const nod = k > 0.38 ? max(0, sin((k - 0.38) * PI * 5.2)) : 0; stretch += 0.34 * a * h * (1 - nod * 0.4); headX += (-0.34 * h + 0.62 * nod) * a; tailX = -0.3 * h * a; }
        if (d.move === 'stegosaur') { roll = sin(k * PI * 5) * 0.17 * h * a; tail += sin(k * PI * 5) * 0.9 * h * a; headZ += sin(k * PI * 5 + 1) * 0.2 * h * a; up = abs(sin(k * PI * 5)) * 0.1 * a * h; d.plates.forEach((p, i) => { const q = sin(clamp(k * 2.1 - i * 0.24, 0, 1) * PI); p.scale.set(1 + q * 0.3, 1 + q * 0.95 * a, 1 + q * 0.5 * a); p.rotation.z = sin(k * PI * 5 + i) * 0.24 * a * h; }); }
        if (d.move === 'triceratops') { const s = sin(k * PI * 5), l = max(0, s) * h, r = max(0, -s) * h; d.feet[0].position.y += 0.34 * l * a; d.feet[1].position.y += 0.34 * r * a; d.feet[0].rotation.x = -0.75 * l * a; d.feet[1].rotation.x = -0.75 * r * a; lean = -0.17 * h * a; roll = (r - l) * 0.12 * a; headX += (0.12 - 0.42 * abs(s)) * h * a; stretch -= 0.1 * a * h * (1 - abs(s)); tailX = 0.25 * h * a; }
        if (d.k >= 1) d.move = null;
      }
      d.root.position.y = up; d.root.rotation.set(lean, 0, roll); const w = 1 / Math.sqrt(1 + stretch); d.root.scale.set(w, 1 + stretch, w); d.head.rotation.set(headX, 0, headZ); d.tail.rotation.set(tailX, tail, 0);
    }

    // ---------------------------------------------------------------- the state of play
    // state: idle, wait (she is still tapping), copy, finale, trick, rest
    let creation = null, saved = null, family = [], figs = [], state = 'idle', t = 0, step = -1, fresh = true, food = null, treat = null, giant = null, trick = null, lastMove = null, clock = 0, still = 0, settle = false, tapped = false, big = null, bigNext = null, bigIn = 0, bigLag = null, tailW = 0, tailT = 0, surf = 0, fountain = 0, look = null, lookT = 0, puffT = 3, appleT = 0, count = 0, floatT = 0;
    const leaving = [], jets = [], later = [], mark = Array.from({ length: 18 }, () => ({ type: null, x: 0, z: 0, a: 0, s: 0, want: 0, c: new T.Color(), glow: 0, i: 0 }));
    const after = (s, f) => { if (later.length < 40) later.push({ s, f }); }, copyOf = c => ({ figures: c.figures.slice(), moves: c.moves.slice() }), routine = () => creation.moves.length ? creation.moves : creation.figures;
    const tell = () => { saved = copyOf(creation); if (self.onCreate) self.onCreate(copyOf(creation)); };
    const ripple = (x, z, w) => { rip = 1 - rip; RIP[rip].set(x - POOL.x, z - POOL.z, 0, w || 1); };
    const glance = (x, y, z) => { look = look || V(0, 0, 0); look.set(x, y, z); lookT = 2.2; };
    const slotX = (i, n) => (i - (n - 1) / 2) * (n === 2 ? 1.75 : 1.55);
    const burst = (kind, x, y, z, o) => fx.puff(kind, x, y, z, o);

    // Where a clay dinosaur belongs right now: on the clay, in the tower, or in a bubble.
    function spot(f, out) {
      const n = figs.length, i = figs.indexOf(f);
      if (f.where === 'tower') { const lean = f.level * 0.05 * sin(clock * 3.1) + 0.05 * sin(clock * 2.3), a = (reduced ? 0.35 : 1) * lean * 1.9; f.tilt = -a; return out.set(POOL.x + sin(a) * f.high, 0.05 + cos(a) * f.high, POOL.z + 0.1); }
      f.tilt = 0; const x = POOL.x + slotX(max(0, i), n);
      if (f.where === 'bubble') return out.set(x * 1.12, 0.62 + 0.13 * sin(clock * 1.6 + i * 1.9) + (i % 2) * 0.12, POOL.z + 0.12);
      return out.set(x, 0.05, POOL.z + 0.02 + (n === 3 && i === 1 ? 0.2 : 0));
    }
    function send(f, where, seconds, high, spin) { f.where = where; f.fly = { t: 0, d: seconds, x: f.g.position.x, y: f.g.position.y, z: f.g.position.z, high: high * (reduced ? 0.6 : 1), spin: reduced ? 0 : spin || 0 }; }
    function splat(x, z, n) { sound.play('splash'); ripple(x, z, 1); burst(KD.dot, x, 0.12, z, { n: n || 12, color: [CLAY, PALE, 0xffd0ad], size: 0.17, spread: 1.7, up: 2.6, grav: 8, life: 0.65 }); }

    // ---------------------------------------------------------------- making one
    function stamp(i) {
      const s = stamps[i], type = s.type; still = 0; s.t = 0; s.duck = 1; tapped = true; calmDown(); sound.play('pop'); burst(KD.dot, s.x, 0.25, s.z, { n: 8, color: [CLAY, PALE], size: 0.16, spread: 1.3, up: 1.6, grav: 6, life: 0.5 }); glance(s.x, 0.3, s.z);
      const from = family[0] ? family[0].mouthAt(V(0, 0, 0)) : V(DRAGON.x, 1, DRAGON.z); if (jets.length < 6) jets.push({ from, x: s.x, z: s.z, t: 0, n: 0 }); if (family[0]) { family[0].play('sneeze', true); sound.play('snort'); }
      creation = L.stampClay(creation, type); tell(); // kept at once: the house or the lock button may be next
      fresh = true; state = 'idle'; showRoutine(); lastMove = type; callBig(type);
      const d = borrowDoll(type), f = { d, g: d.g, type, where: 'slot', fly: null, wait: 0.34, s: 0, grow: 1, tilt: 0, level: 0, high: 0, yaw: 0, landed: false }; d.move = null; d.amp = 1; d.hat.visible = true; d.g.visible = false; d.g.position.set(s.x, 0.1, s.z); figs.push(f);
      if (figs.length > 3) { const o = figs.shift(); o.out = 0; leaving.push(o); } settle = true;
    }
    /** It pops out of the print and leaps onto the clay. */
    function pop(f) { f.g.visible = true; send(f, 'slot', 0.72, 1.35, 1); sound.play('boing'); burst(KD.star, f.g.position.x, 0.4, f.g.position.z, { n: 9, color: [TINT[f.type], 0xffffff, 0xffe27a], size: 0.24, spread: 1.6, up: 1.8, life: 0.8, spin: 5 }); }
    function landed(f) { splat(f.g.position.x, f.g.position.z); f.squash = 0; if (!f.landed) { f.landed = true; begin(f.d, f.type, 1.05); if (big && state === 'idle') begin(big, f.type, 1.2); sound.play(VOICE[f.type]); if (family[0]) family[0].smile(1.6); } }

    // ---------------------------------------------------------------- the routine
    const rowX = (i, n) => (i - (n - 1) / 2) * 0.56;
    function showRoutine() { const m = creation ? creation.moves : [], n = m.length; for (let i = 0; i < 6; i++) { const q = mark[i], on = i < n; if (on) { if (q.type !== m[i] || !q.want) q.s = 0; q.type = m[i]; q.x = rowX(i, n); q.z = 0.56 - 0.07 * Math.abs(i - (n - 1) / 2); q.c.set(TINT[m[i]]); q.a = 0; } q.want = on ? 0.56 : 0; } }
    function touchFigure(f) {
      still = 0; tapped = true; glance(f.g.position.x, 0.4, f.g.position.z);
      if (f.where === 'bubble') { const b = f.g.position; burst(KD.bubble, b.x, b.y + 0.3, b.z, { n: 9, color: [0xffffff, 0xbfeaff, 0xffd0ea], size: 0.24, spread: 1.7, up: 0.6, life: 0.8 }); sound.play('bubble'); send(f, 'slot', 0.4, 0.12); return; }
      if (state === 'finale' || state === 'trick' || state === 'copy') calmDown();
      if (fresh) { creation = { figures: creation.figures.slice(), moves: [] }; fresh = false; }
      creation = L.moveClay(creation, f.type); tell(); lastMove = f.type; begin(f.d, f.type, 0.95); callBig(f.type); sound.play('note', NOTE[f.type]); sound.play(VOICE[f.type]); showRoutine(); const q = mark[creation.moves.length - 1]; q.glow = 1; q.s = 0;
      const p = f.g.position; burst(KD.glint, p.x, p.y + 0.9, p.z, { n: 6, color: [TINT[f.type], 0xffffff], size: 0.32, spread: 0.9, up: 1, life: 0.6 }); state = 'wait'; t = 0;
    }
    /** Whatever was going on ends softly, so that a new idea can start at once. */
    function calmDown() { figs.forEach(f => { if (f.where === 'tower') send(f, 'slot', 0.6, 0.35); }); fountain = 0; surf = 0; giant = null; trick = null; later.length = 0; tailW = 0; if (treat === 'melon') figs.forEach(f => { if (f.where === 'bubble') send(f, 'slot', 0.45, 0.15); }); if (treat) endTreat(); }
    function perform() {
      if (!creation) return; calmDown(); state = 'copy'; step = -1; t = 0; count++; tailT = 0; tailW = 1; still = 0; sound.play('magic'); lastMove = routine()[routine().length - 1]; callBig(lastMove); if (figs[0]) glance(0, 0.4, 0);
      if (food) { treat = food; food = null; if (treat === 'melon') { figs.forEach(f => send(f, 'bubble', 0.8, 0.5)); sound.play('bubble'); } if (treat === 'cupcake') { giant = figs.find(f => f.type === lastMove) || figs[0]; sound.play('grow'); } if (treat === 'apple') { appleT = 0; sound.play('jump'); } }
    }
    const beat = () => treat === 'carrot' ? 0.6 : 1.12;
    function doStep(i) {
      const move = routine()[i], q = mark[i]; if (creation.moves.length) { q.glow = 1; if (treat === 'lolly') q.c.set(L.RAINBOW[(i * 2 + count) % 7]); } sound.play('note', NOTE[move]); figs.forEach((f, j) => begin(f.d, move, beat() * 0.92));
      if (family[0] && i % 2 === 0) family[0].play('nod');
      // The big one is a little late, as big ones are. With a carrot it is very, very slow.
      if (big && (treat !== 'carrot' || i % 2 === 0)) bigLag = { s: 0.13, move, slow: treat === 'carrot' ? 2.3 : beat() * 0.98 }; after(beat() * 0.42, () => answer(move, i));
      if (treat === 'lolly') for (let k = 0; k < 2; k++) { const m = mark[6 + (i * 2 + k) % 12], a = (i * 2 + k) * 0.56 + 0.35; m.type = move; m.x = POOL.x + cos(PI - a) * (POOL.rx + 0.5); m.z = POOL.z + sin(PI - a) * (POOL.rz + 0.52); m.a = a; m.s = 0; m.want = 0.6; m.c.set(L.RAINBOW[(i * 2 + k) % 7]); m.glow = 1; }
      if (treat === 'apple' && figs[0]) { sound.play('munch'); }
    }
    /** What the big dinosaur's move does to the world. */
    function answer(move, i) {
      const n = reduced ? 0.5 : 1;
      if (move === 'longneck') { sound.play('flap'); burst(KD.petal, BIGX, 3.0, BIGZ + 1.1, { n: 26 * n, color: [0x6fce4f, 0x9be36b, 0x4fae48, 0xffd45a], size: 0.3, spread: 0.7, wide: 1.7, up: -0.3, grav: 1.1, drag: 0.9, life: 2.0, spin: 4 }); }
      if (move === 'stegosaur') { sound.play('star'); ripple(POOL.x, POOL.z - 0.2, 1.3); if (big) for (let k = 0; k < 4; k++) after(k * 0.09, () => { tmp.set(0, 1.7, 0.55 - k * 0.38); big.g.localToWorld(tmp); burst(KD.glint, tmp.x, tmp.y, tmp.z, { n: 5, color: [0xffe27a, 0xff8fb0, 0xffffff], size: 0.42, spread: 0.8, up: 0.8, life: 0.7 }); }); }
      if (move === 'triceratops') { domes.forEach((d, k) => after(k * 0.13, () => { const f = figs[k]; if (f) d.o.position.set(f.g.position.x, 0.02, f.g.position.z); else if (figs.length) return; d.t = 0; d.o.visible = true; sound.play('pop'); burst(KD.dot, d.o.position.x, 0.2, d.o.position.z, { n: 6 * n, color: [CLAY, PALE], size: 0.14, spread: 1.2, up: 2, grav: 7, life: 0.5 }); })); }
    }
    function completed() { fresh = true; state = 'finale'; t = 0; if (big) begin(big, 'triceratops', 0.8); after(0.45, () => { sound.play('hoof'); sound.play('splash'); ripple(POOL.x, POOL.z, 1.6); fountain = 1.7; surf = 1; if (big) burst(KD.dot, BIGX, 0.15, BIGZ + 0.6, { n: 14, color: [0xf3ead2, PALE], size: 0.32, spread: 2, up: 0.8, life: 0.7 }); }); }
    function cheer() { sound.play('star'); for (const a of family) { a.smile(2.2); const h = a.headAt(tmp); burst(KD.heart, h.x, h.y + 0.25, h.z, { n: 4, color: [0xff6fa8, 0xff9cc6], size: 0.26, up: 1.2, spread: 0.6, life: 1.2 }); } if (family[0]) family[0].play(reduced ? 'nod' : 'hop', true); family.slice(1).forEach((a, i) => a.play(['twirl', 'hop'][i % 2], true)); figs.forEach(f => begin(f.d, f.type, 1)); stage.wave(); }
    /** Three of a kind and the dragon tries it too. Three different ones and they climb on each other. */
    function secret() { const m = creation.moves.slice(-3); if (m.length < 3) return null; if (m.every(q => q === m[0])) return 'copycat'; return new Set(m).size === 3 && figs.length === 3 && !treat ? 'tower' : null; }
    function startTrick() {
      trick = secret(); if (!trick) { rest(); return; } state = 'trick'; t = 0;
      if (trick === 'tower') { sound.play('jump'); let high = 0; ORDER.forEach((type, k) => { const f = figs.find(q => q.type === type); f.level = k; f.high = high; high += BACK[type] * SMALL; after(0.1 + k * 0.42, () => { if (figs.includes(f) && trick === 'tower') { send(f, 'tower', 0.55, 0.9); sound.play('note', k * 2); } }); }); }
      else { sound.play('magic'); if (family[0]) { const m = creation.moves[creation.moves.length - 1]; family[0].play({ longneck: 'nod', stegosaur: 'shake', triceratops: 'rear' }[m], true); family[0].smile(2.6); } }
    }
    function rest() { state = 'rest'; t = 0; trick = null; cheer(); if (treat && treat !== 'melon') endTreat(); floatT = 0; }
    function endTreat() { if (treat === 'cupcake' && giant) sound.play('shrink'); for (let i = 6; i < 18; i++) mark[i].want = 0; treat = null; giant = null; if (self.onTreat) self.onTreat(); }
    function callBig(type) { if (big && big.type === type) { bigNext = null; return; } if (!big) { big = bigs[type]; big.g.visible = true; bigIn = 0; } else bigNext = type; }

    // ---------------------------------------------------------------- the owner's side
    self.start = o => {
      if (!world) build(); stage.scene.add(world); family = o.family; food = o.food || null; creation = o.creation ? copyOf(o.creation) : null; saved = creation && copyOf(creation); fresh = true; tapped = false; clock = 0; still = 0; look = null; step = -1; settle = false; surf = fountain = tailW = 0; treat = giant = trick = null; bigNext = bigLag = null; big = null; mark.forEach(q => { q.s = q.want = q.glow = 0; });
      if (creation) { creation.figures.forEach((type, i) => { const d = borrowDoll(type), f = { d, g: d.g, type, where: 'slot', fly: null, wait: 0, s: SMALL, grow: 1, tilt: 0, level: 0, high: 0, yaw: 0, landed: true }; d.move = null; d.g.visible = true; d.hat.visible = true; figs.push(f); }); figs.forEach(f => f.g.position.copy(spot(f, tmp))); showRoutine(); lastMove = routine()[routine().length - 1]; callBig(lastMove); bigIn = 1; state = 'rest'; t = 9; }
      else { state = 'idle'; callBig('longneck'); bigIn = 1; }
      family.forEach((a, i) => { homes(i); });
    };
    self.leave = () => {
      if (!world) return; for (const f of figs.concat(leaving)) { f.g.visible = false; f.d.move = null; if (!free[f.type].includes(f.d)) free[f.type].push(f.d); } figs = []; leaving.length = jets.length = later.length = 0; for (const k in bigs) bigs[k].g.visible = false; big = null; domes.forEach(d => { d.o.visible = false; d.t = 9; d.up = 0; }); bubbles.forEach(b => { b.o.visible = false; b.s = b.want = 0; }); apple.visible = false; mark.forEach(q => { q.s = q.want = 0; }); RIP.forEach(q => { q.w = 0; }); family = []; state = 'idle'; stage.scene.remove(world);
    };
    self.choose = i => { if (world && stamps[i]) stamp(i); };
    self.selected = () => -1;
    self.replay = () => { if (creation) perform(); else { stamps.forEach((s, i) => after(i * 0.15, () => { s.t = 0; sound.play('tick'); })); } };
    self.resting = () => state === 'rest';
    self.hint = () => { if (!world || state !== 'idle' || figs.some(f => f.fly || f.wait > 0)) return null; if (!creation) return still > 1.6 || !tapped ? { x: STAMPS[1].x, y: 0.25, z: STAMPS[1].z } : null; const f = figs[figs.length - 1]; return creation.moves.length || still < 1.8 || !f ? null : { x: f.g.position.x, y: 0.4, z: f.g.position.z }; };

    self.down = (nx, ny) => {
      if (!world) return; before = { creation, fresh, state }; let best = null, bs = 1; const test = (x, y, z, r, bias, f) => { const d = stage.near(nx, ny, x, y, z, r) * bias; if (d < bs) { bs = d; best = f; } };
      // The clay dinosaurs come first: they are the smallest, and the reason to be here.
      figs.forEach(f => { if (f.wait > 0) return; const p = f.g.position, h = EYES[f.type] * 0.5 * f.s * f.grow; test(p.x, p.y + h, p.z, 0.7 * max(1, f.grow * 0.8), 0.78, () => touchFigure(f)); });
      stamps.forEach((s, i) => test(s.x, 0.2, s.z, 0.8, 0.85, () => stamp(i)));
      if (big) test(BIGX, EYES[big.type] * 0.55 * BIG, BIGZ, 0.95, 1.15, () => { still = 0; begin(big, big.type, 1.1); sound.play(VOICE[big.type]); burst(KD.heart, BIGX, EYES[big.type] * BIG + 0.5, BIGZ + 0.4, { n: 6, color: [0xff6c9e, 0xffb0cc], size: 0.3, up: 1.4, spread: 0.7 }); });
      family.forEach((a, i) => { const p = a.group.position; test(p.x, p.y + (i ? 0.42 : 0.8), p.z, i ? 0.55 : 0.85, 1, () => { a.play(['hop', 'twirl', 'nod', 'shake'][Math.floor(Math.random() * 4)], true); a.smile(1.6); sound.play(i ? 'squeak' : 'snort'); const h = a.headAt(tmp); burst(KD.heart, h.x, h.y + 0.25, h.z, { n: 6, color: [0xff4f8f, 0xff8fc0], size: 0.27, up: 1.4, spread: 0.7, life: 1.2 }); }); });
      if (treat === 'apple') test(apple.position.x, 0.35, apple.position.z, 0.4, 0.9, () => { appleT = 0.6; sound.play('boing'); });
      test(HILL.x, 0.35, HILL.z, 0.5, 1, () => { puffT = 0; sound.play('snort'); });
      if (best) { best(); return; }
      const p = stage.ground(nx, ny); if (stage.touchDecor(p.x, p.z)) return;
      const e = Math.hypot((p.x - POOL.x) / POOL.rx, (p.z - POOL.z) / POOL.rz); if (e < 1.08) { splat(p.x, p.z, 8); glance(p.x, 0.2, p.z); return; }
      sound.play('tick'); glance(p.x, 0.2, p.z); if (abs(p.x) < 7 && abs(p.z) < 5) burst(KD.petal, p.x, 0.15, p.z, { n: 6, color: [0x9be36b, 0xffffff, 0xffd45a], size: 0.18, spread: 0.9, up: 1.5, grav: 3, life: 0.8, spin: 4 });
    };
    self.move = () => {};
    let before = null;
    self.up = cancelled => { // everything answers on touch; a touch taken back by the system (a palm, a call) undoes the move it taught, and nothing else
      const b = before; before = null; if (!cancelled || !b || !b.creation || creation === b.creation || creation.figures.join() !== b.creation.figures.join()) return;
      creation = b.creation; fresh = b.fresh; if (state === 'wait') { state = creation.moves.length && !fresh ? 'wait' : creation.moves.length ? 'rest' : 'idle'; t = 0; } showRoutine(); tell(); };

    // ---------------------------------------------------------------- every moment
    function homes(i) { if (i === 0) stage.pose(0, DRAGON.x, 0, DRAGON.z, DRAGON.yaw, DRAGON.s); else { const n = NESTS[(i - 1) % NESTS.length]; stage.pose(i, n[0], 0, n[1], n[2], CUB); } }
    const turnTo = (x, z, yaw, to) => clamp(L.wrap(Math.atan2(to.x - x, to.z - z) - yaw), -0.9, 0.9), gaze = { x: 0, y: 0 }, mood = { speed: 0, look: gaze, air: false };
    function relatives(dt) {
      lookT -= dt; if (!look || lookT < 0) { look = look || V(0, 0, 0); look.set(sin(clock * 0.5) * 1.2, 0.4, 0.3); }
      family.forEach((a, i) => {
        if (i === 0) { // the dragon: points with its tail before the troupe begins, and is a terrible, happy mimic
          tailT += dt; const turn = tailW * smooth(0, 0.22, tailT) * smooth(0.95, 0.6, tailT) * (reduced ? -0.6 : -2.5); let y = 0, tall = 1, yaw = DRAGON.yaw + turn, wide = 1;
          if (state === 'trick' && trick === 'copycat') { const m = creation.moves[creation.moves.length - 1], h = smooth(0, 0.3, t) * smooth(2.6, 2.2, t) * calm; if (m === 'longneck') { tall = 1 + h * (0.52 + 0.1 * sin(t * 9)); wide = 1 - h * 0.16; } if (m === 'stegosaur') yaw += sin(t * 11) * 0.42 * h; if (m === 'triceratops') y = abs(sin(t * 6.5)) * 0.3 * h; }
          stage.pose(0, DRAGON.x, y, DRAGON.z, yaw, DRAGON.s); if (tall !== 1) a.group.scale.set(DRAGON.s * wide, DRAGON.s * tall, DRAGON.s * wide);
          gaze.x = 0.12; gaze.y = turnTo(DRAGON.x, DRAGON.z, DRAGON.yaw, look); mood.air = false;
        } else { // the babies surf the fountain and slide back home
          const n = NESTS[(i - 1) % NESTS.length], q = a.ride = damp(a.ride || 0, surf, surf ? 3.2 : 2.4, dt), w = smooth(0, 1, q), g = clock * (reduced ? 0.8 : 1.9) + i * 1.257, bx = POOL.x + cos(g) * 1.6, bz = POOL.z + sin(g) * 0.8;
          const y = w * (reduced ? 0.55 : 1.25 + 0.28 * sin(clock * 3 + i * 2)); stage.pose(i, lerp(n[0], bx, w), y, lerp(n[1], bz, w), n[2] + w * L.wrap(-g - n[2]), CUB, 0); const b = bubbles[i]; if (b) { b.want = q > 0.12 && treat !== 'melon' ? 0.42 : 0; b.o.position.set(a.group.position.x, y - 0.2, a.group.position.z); }
          gaze.x = 0; gaze.y = w > 0.3 ? 0 : turnTo(n[0], n[1], n[2], look); mood.air = w > 0.35;
        }
        a.update(dt, mood);
      });
    }
    function clayDolls(dt) {
      for (let k = figs.length - 1; k >= 0; k--) {
        const f = figs[k], g = f.g; if (f.wait > 0) { if ((f.wait -= dt) <= 0) pop(f); continue; }
        if (f.lift) { g.position.y -= f.lift; f.lift = 0; } const goal = spot(f, tmp); f.s = damp(f.s, SMALL, 9, dt); f.grow = damp(f.grow, f === giant ? 2.2 : 1, f === giant ? 3 : 4, dt); let roll = f.tilt, spin = 0;
        if (f.fly) { const w = f.fly; w.t += dt / w.d; const u = min(1, w.t), e = u * u * (3 - 2 * u); g.position.set(lerp(w.x, goal.x, e), lerp(w.y, goal.y, e) + sin(u * PI) * w.high, lerp(w.z, goal.z, e)); spin = w.spin * e * PI * 2; if (u >= 1) { f.fly = null; if (f.where === 'slot') landed(f); else if (f.where === 'tower') { f.squash = 0; sound.play('pop'); } } }
        else { g.position.x = damp(g.position.x, goal.x, f.where === 'slot' ? 7 : 14, dt); g.position.y = damp(g.position.y, goal.y, 14, dt); g.position.z = damp(g.position.z, goal.z, 7, dt); }
        const lunge = treat === 'apple' && k === 0 && state === 'copy' ? max(0, sin(clock * 5)) : 0; f.yaw = damp(f.yaw, treat === 'apple' && k === 0 ? -0.9 : f.where === 'tower' ? 0.15 * sin(clock * 2 + f.level) : -g.position.x * 0.22, 6, dt); let sq = 0; if (f.squash !== undefined) { f.squash += dt; sq = Math.exp(-f.squash * 6) * cos(f.squash * 22) * 0.3; if (f.squash > 1) f.squash = undefined; }
        const lift = f.where === 'slot' && !f.fly ? domes[k].up : 0; g.position.y += lift; f.lift = lift; g.rotation.set(lunge * 0.3, f.yaw + spin, roll); const s = f.s * f.grow; g.scale.set(s * (1 + sq * 0.5), s * (1 - sq), s * (1 + sq * 0.5)); pose(f.d, dt, 0, clock); const b = bubbles[k]; if (f.where === 'bubble' || (surf && family.length < 2)) { b.want = 0.98; b.o.position.set(g.position.x, g.position.y + 0.56, g.position.z); if (family.length < 2 && f.where !== 'bubble') { b.want = 0.62; b.o.position.y = g.position.y - 0.05; } } else if (family.length < 2 || k + 1 > family.length - 1 || treat === 'melon') b.want = 0;
        // Nobody to surf yet? Then the clay dinosaurs ride the fountain.
        if (surf && family.length < 2 && f.where === 'slot' && !f.fly) g.position.y = 0.05 + (reduced ? 0.25 : 0.75) * smooth(0, 0.5, t - 0.5) * smooth(2.5, 2, t) * (1 + 0.2 * sin(clock * 5 + k * 2));
      }
      for (let k = leaving.length - 1; k >= 0; k--) { // the oldest rolls happily back into the clay
        const f = leaving[k]; f.out += dt * 1.5; const u = min(1, f.out); if (f.wait > 0) { f.g.visible = false; f.out = 1; } f.g.rotation.set(0, f.yaw, -u * PI * (reduced ? 0.4 : 1.6)); f.g.position.x -= dt * 0.5; f.g.position.y = 0.05 + sin(u * PI) * 0.3 - u * u * 0.7; f.g.scale.setScalar(max(0.001, SMALL * (1 - smooth(0.6, 1, u)))); if (f.out >= 1) { if (f.g.visible) splat(clamp(f.g.position.x, -1.7, 1.7), f.g.position.z, 9); f.g.visible = false; free[f.type].push(f.d); leaving.splice(k, 1); }
      }
      if (settle && figs.every(f => f.landed && !f.fly)) settle = false;
    }
    function giants(dt) {
      if (!big) return; if (bigNext) { bigIn -= dt * 4; if (bigIn <= 0) { big.g.visible = false; big = bigs[bigNext]; big.g.visible = true; bigNext = null; bigIn = 0; burst(KD.dot, BIGX, 0.4, BIGZ + 0.3, { n: 12, color: [0xf3ead2, 0xffffff], size: 0.4, spread: 1.6, up: 0.8, life: 0.6 }); } } else bigIn = min(1, bigIn + dt * 2.6);
      if (bigLag && (bigLag.s -= dt) <= 0) { begin(big, bigLag.move, bigLag.slow); bigLag = null; } const e = bigIn < 1 ? 1 + sin(bigIn * PI) * 0.14 : 1, s = BIG * smooth(0, 1, bigIn) * e; big.g.position.set(BIGX, 0, BIGZ); big.g.rotation.y = 0.32 * sin(clock * 0.4) - 0.12; big.g.scale.setScalar(max(0.001, s)); pose(big, dt, 0, clock);
      big.plates.forEach((p, i) => { p.material.emissiveIntensity = big.move === 'stegosaur' ? 1.1 * sin(clamp(big.k * 2.1 - i * 0.24, 0, 1) * PI) : damp(p.material.emissiveIntensity, stage.night * 0.25, 4, dt); });
    }
    function props(dt) {
      stamps.forEach((s, i) => { s.t += dt; const w = Math.exp(-s.t * 4) * sin(s.t * 26) * calm, idle = creation ? 0 : max(0, sin(clock * 1.5 - i * 1.4)) ** 6; s.duck = damp(s.duck, s.t < 0.75 ? 1 : 0, 9, dt); s.mound.rotation.z = w * 0.13; s.mound.scale.set(1 + w * 0.08, 1 - w * 0.4 + idle * 0.2, 1 + w * 0.08); s.head.position.set(0, s.low + 0.36 - s.duck * 0.78 + sin(clock * 1.8 + i * 2) * 0.025 + idle * 0.13 * calm, -0.06); s.head.rotation.set(sin(clock * 1.2 + i) * 0.07, sin(clock * 0.7 + i * 2.1) * 0.28 - s.x * 0.08, w * 0.2 + sin(clock * 1.1 + i) * 0.05); s.head.visible = s.duck < 0.97; });
      domes.forEach(d => { if (!d.o.visible) return; d.t += dt; const q = d.t < 0.16 ? d.t / 0.16 : 1, k = smooth(1.5, 0.95, d.t) * q * (1 + Math.exp(-d.t * 5) * sin(d.t * 20) * 0.5 * calm); d.up = max(0, k) * 0.44; d.o.scale.set(1 + (1 - k) * 0.2, max(0.001, k), 1 + (1 - k) * 0.2); if (d.t > 1.5) { d.o.visible = false; d.up = 0; } });
      bubbles.forEach((b, i) => { b.s = damp(b.s, b.want, 8, dt); b.o.visible = b.s > 0.03; if (b.o.visible) b.o.scale.set(b.s * (1 + sin(clock * 3 + i) * 0.035), b.s * (1 - sin(clock * 3 + i) * 0.035), b.s); });
      // prints: they pop in, flash when their turn comes, and glow after dark
      mark.forEach((q, i) => { q.s = damp(q.s, q.want, 10, dt); q.glow = max(0, q.glow - dt * 1.3); const s = q.s * 1.12 * (1 + sin(q.glow * PI) * 0.4); coins.setMatrixAt(i, q.s < 0.01 ? NONE : M.compose(P0.set(q.x, 0.042 + q.glow * 0.04, q.z), Q.identity(), S0.set(s, 1, s))); coins.setColorAt(i, col.set(0xfff1dc).lerp(q.c, min(1, q.glow * 1.6)).multiplyScalar(1 + stage.night * 0.25)); }); coins.instanceMatrix.needsUpdate = coins.instanceColor.needsUpdate = true; for (const type of L.SPECIES) { const m = marks[type]; mark.forEach((q, i) => { if (q.type !== type || q.s < 0.01) { m.setMatrixAt(i, NONE); return; } const s = q.s * (1 + sin(q.glow * PI) * 0.55); m.setMatrixAt(i, M.compose(P0.set(q.x, 0.052 + q.glow * 0.05, q.z), Q.setFromAxisAngle(UP, q.a), S0.set(s, 1, s))); col.copy(q.c).lerp(WHITE, min(1, q.glow * 1.6)).multiplyScalar(0.92 + stage.night * 0.35 + q.glow * 0.4); m.setColorAt(i, col); }); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
      RIP.forEach(r => { r.z += dt; }); water.night.value = stage.night;
      for (let i = jets.length - 1; i >= 0; i--) { const j = jets[i]; j.t += dt / 0.36; while (j.n < 9 && j.t > j.n / 9) { const u = j.n / 9; j.n++; burst(KD.dot, lerp(j.from.x, j.x, u), lerp(j.from.y, 0.25, u) + sin(u * PI) * 0.35, lerp(j.from.z, j.z, u), { color: [0xffb055, 0xffd98a, 0xff8f5a], size: 0.3 + u * 0.2, spread: 0.25, up: 0.25, life: 0.55 }); } if (j.t >= 1) jets.splice(i, 1); }
      if ((puffT -= dt) < 0) { puffT = 2.4 + Math.random() * 2; for (let i = 0; i < 3; i++) after(i * 0.18, () => burst(KD.dot, HILL.x, 0.62, HILL.z, { n: 2, color: [0xffffff, 0xffe3cf], size: 0.34, spread: 0.12, up: 1.0, life: 1.5, drag: 0.5 })); }
      if (treat === 'apple') { appleT += dt; const f = figs[0], u = min(1, appleT * 1.6), end = state === 'copy' ? 1 : smooth(1.4, 0.9, t); apple.visible = end > 0.02; if (f) apple.position.set(f.g.position.x - 1.02, 0.42 + (1 - u) * (1 - u) * 3 + abs(sin(clock * 5)) * 0.05 * (state === 'copy' ? 1 : 0), f.g.position.z + 0.34); apple.rotation.set(0.15 * sin(clock * 5), clock * 0.4, 0.2 * sin(clock * 5)); apple.scale.setScalar(3.4 * max(0.01, end)); } else apple.visible = false;
      if (fountain > 0) { fountain -= dt; surfT += dt; const each = reduced ? 0.12 : 0.05; while (surfT > each) { surfT -= each; burst(KD.bubble, POOL.x + (Math.random() - 0.5) * 1.6, 0.15, POOL.z + (Math.random() - 0.5) * 0.7, { n: 2, color: [0xffffff, 0xbfeaff, 0xffd0ea, 0xffe9a8], size: 0.42, up: reduced ? 1.4 : 3.1, spread: 0.6, life: 1.7, drag: 0.9 }); if (Math.random() < 0.22) sound.play('bubble'); } }
    }
    let surfT = 0;
    self.update = dt => {
      if (!world || !world.parent) return; clock += dt; still += dt; t += dt; for (let i = later.length - 1; i >= 0; i--) { const q = later[i]; if (q && (q.s -= dt) <= 0) { later.splice(i, 1); q.f(); } }
      if (state === 'wait' && t > 1.3) perform();
      else if (state === 'copy') { if (step < 0) { if (t > 0.95) { step = 0; t = 0; tailW = 0; doStep(0); } } else if (t > beat()) { step++; t = 0; if (step < routine().length) doStep(step); else completed(); } }
      else if (state === 'finale') { if (t > 2.6) surf = 0; if (treat === 'cupcake' && giant && t > 1.6 && !giant.sneezed) { giant.sneezed = true; const p = giant.g.position; sound.play('snort'); giant.squash = 0; burst(KD.dot, p.x, p.y + 1.6, p.z + 0.7, { n: 22, color: [0xffd0ea, 0xffffff, 0xbfeaff], size: 0.32, spread: 2.4, up: 0.6, life: 0.8 }); const f = giant; giant = null; f.sneezed = false; sound.play('shrink'); } if (t > 3.3) startTrick(); }
      else if (state === 'trick') { if (trick === 'tower') { if (t > 3.5 && figs.some(f => f.where === 'tower')) { sound.play('boing'); figs.forEach((f, i) => send(f, 'slot', 0.55 + i * 0.12, 0.6, f.level === 2 ? 1 : f.level === 1 ? -1 : 0)); } if (t > 4.5) rest(); } else if (t > 2.7) rest(); }
      else if (state === 'rest' && treat === 'melon') { floatT += dt; if (!figs.some(f => f.where === 'bubble')) endTreat(); else if (floatT > 6) figs.forEach(f => { if (f.where === 'bubble') touchFigure(f); }); }
      relatives(dt); clayDolls(dt); giants(dt); props(dt);
    };
    return self;
  };
})();
