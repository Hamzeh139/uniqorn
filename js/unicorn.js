/* Unicorn Forest: the unicorn. One smooth skin over bones, chunky hair, horn, hats, wings, and everything it can do. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const V = K.V, PI = Math.PI, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = L.clamp, lerp = L.lerp, smooth = L.smooth, D = L.PARTS;

  // ---------------------------------------------------------------- the three bodies
  const BODY = 0, NECK = 1, HEAD = 2, LEG = 3, EAR = 11, BONES = 13;
  const WALK_PHASE = [0.75, 0.25, 0, 0.5], GALLOP_PHASE = [0.50, 0.62, 0, 0.12];
  const SHAPES = [
    { H: 1.0, B: 0.335, L: 0.36, hs: 1.0, nl: 0.5, leg: 1 },      // classic
    { H: 0.72, B: 0.29, L: 0.23, hs: 1.12, nl: 0.3, leg: 0.95 },  // little
    { H: 0.86, B: 0.43, L: 0.33, hs: 1.08, nl: 0.38, leg: 1.2 }   // round
  ];
  const made = [];
  function model(i) {
    if (made[i]) return made[i];
    const s = Object.assign({}, SHAPES[i]), { H, B, hs, nl } = s, Z = s.L, p = [];
    const N = s.N = [0, H + B * 0.42, Z + 0.02], J = s.J = [0, N[1] + nl * 0.86, N[2] + nl * 0.5], C = s.C = [0, J[1] + 0.12 * hs, J[2] + 0.09 * hs];
    const c = (x, y, z) => [C[0] + x * hs, C[1] + y * hs, C[2] + z * hs];
    p.push(K.cone([0, H, -Z], [0, H + 0.02, Z], B, B * 0.97, BODY), K.egg([0, H + 0.03, -Z - 0.04], [B * 1.08, B * 1.08, B * 1.05], BODY), K.egg([0, H - 0.02, Z + 0.05], [B * 0.98, B, B * 0.95], BODY));
    p.push(K.cone([0, N[1] - 0.1, N[2] - 0.05], [0, J[1] + 0.02, J[2]], B * 0.66, 0.165 * hs, NECK, 0.2));
    p.push(K.egg(C, [0.265 * hs, 0.265 * hs, 0.285 * hs], HEAD, 0.14), K.cone(c(0, -0.07, 0.14), c(0, -0.13, 0.36), 0.175 * hs, 0.145 * hs, HEAD, 0.14), K.egg(c(0.12, -0.08, 0.06), [0.17 * hs, 0.16 * hs, 0.18 * hs], HEAD), K.egg(c(-0.12, -0.08, 0.06), [0.17 * hs, 0.16 * hs, 0.18 * hs], HEAD));
    s.legs = [];
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], q) => {
      const x = sx * B * 0.6, z = sz > 0 ? Z + 0.02 : -Z - 0.05, hip = H - B * 0.42, knee = hip * 0.52, w = s.leg;
      s.legs.push({ x, z, hip, knee });
      p.push(K.cone([x, hip, z], [x, knee, z], 0.145 * w, 0.108 * w, LEG + q * 2, 0.09), K.cone([x, knee, z], [x, 0.08, z], 0.108 * w, 0.138 * w, LEG + q * 2 + 1, 0.05));
    });
    s.ears = [];
    [1, -1].forEach((sx, q) => { const a = c(sx * 0.15, 0.17, -0.05), b = c(sx * 0.215, 0.43, -0.07); s.ears.push(a); p.push(K.cone(a, b, 0.075 * hs, 0.016, EAR + q, 0.05)); });
    s.F = K.field(p);
    const top = c(0, 0.5, 0)[1], front = c(0, 0, 0.56)[2];
    const g = s.skin = K.skin(p, [-B * 1.3 - 0.12, -0.08, -Z - B * 1.2 - 0.12], [B * 1.3 + 0.12, top, front], 0.034, BONES), a = g.attributes.position;
    for (let k = 0; k < a.count; k++) if (a.getY(k) < 0.004) a.setY(k, 0.004);
    g.userData.keep = true; s.c = c;
    // stickers on the face
    const eye = [0.8, 0.12, 0.62];
    s.eyes = [1, -1].map(q => { const e = K.sticker(s.F, c(q * 0.1, 0.015, 0.06), [q * eye[0], eye[1], eye[2]], 0.235 * hs, 0.27 * hs, 12); if (q < 0) { const u = e.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, 1 - u.getX(k)); } e.userData.keep = true; return e; });
    s.cheeks = K.merge([1, -1].map(q => { const e = K.sticker(s.F, c(q * 0.1, -0.13, 0.12), [q * 0.86, -0.05, 0.5], 0.13 * hs, 0.1 * hs, 6, 0.006); return e; })); s.cheeks.userData.keep = true;
    s.cheeks.setAttribute('uv', new T.Float32BufferAttribute([].concat(...[0, 1].map(() => Array.from(new T.PlaneGeometry(1, 1, 6, 6).attributes.uv.array))), 2));
    s.mouth = K.sticker(s.F, c(0, -0.1, 0.36), [0, 0.02, 1], 0.26 * hs, 0.2 * hs, 12, 0.006); s.mouth.userData.keep = true;
    // the blanket lies on the back
    const P = [], I = [], S = 18, R = 10;
    for (let r = 0; r <= R; r++) for (let k = 0; k <= S; k++) {
      const th = (k / S - 0.5) * 2.5, z = lerp(-Z * 0.62 - 0.03, Z * 0.62, r / R) , o = V(sin(th), cos(th), 0).add(V(0, H, z)), d = V(-sin(th), -cos(th), 0);
      for (let q = 0; q < 40; q++) { const f = s.F(o.x, o.y, o.z); if (f < 0.002) break; o.addScaledVector(d, f * 0.85); }
      const edge = r === 0 || r === R || k === 0 || k === S; o.addScaledVector(d, edge ? 0.0 : -0.024); P.push(o.x, o.y, o.z);
      if (r < R && k < S) { const q = r * (S + 1) + k; I.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); }
    }
    const b = s.blanket = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); b.userData.keep = true; b.userData.S = S; b.userData.R = R;
    s.back = H + B * 1.03; s.tall = top;
    return made[i] = s;
  }

  // ---------------------------------------------------------------- pictures: eyes, mouth, patterns
  function eyePicture(kind, tint) {
    return K.canvas(256, 256, g => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (kind === 0) {
        g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(124, 136, 80, 100, 0, 0, 7); g.fill();
        g.fillStyle = '#2a1c40'; g.beginPath(); g.ellipse(126, 136, 73, 95, 0, 0, 7); g.fill();
        const c = new T.Color(tint), q = c.clone().lerp(new T.Color(0x2a1c40), 0.25), r = g.createLinearGradient(0, 90, 0, 230); r.addColorStop(0, '#2a1c40'); r.addColorStop(0.45, '#' + q.getHexString()); r.addColorStop(1, '#' + c.clone().lerp(new T.Color(0xffffff), 0.45).getHexString());
        g.fillStyle = r; g.beginPath(); g.ellipse(126, 146, 60, 80, 0, 0, 7); g.fill();
        g.fillStyle = '#2a1c40'; g.beginPath(); g.ellipse(126, 136, 33, 46, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(100, 92, 25, 31, 0.2, 0, 7); g.fill(); g.beginPath(); g.arc(156, 176, 13, 0, 7); g.fill(); g.beginPath(); g.arc(148, 104, 8, 0, 7); g.fill();
        g.strokeStyle = '#2a1c40'; g.lineWidth = 15; g.beginPath(); g.ellipse(126, 138, 78, 100, 0, PI * 1.12, PI * 1.93); g.stroke();
        g.lineWidth = 11; [[194, 78, 226, 52], [206, 104, 242, 88], [174, 56, 196, 26]].forEach(l => { g.beginPath(); g.moveTo(l[0], l[1]); g.quadraticCurveTo((l[0] + l[2]) / 2 + 6, (l[1] + l[3]) / 2 + 8, l[2], l[3]); g.stroke(); });
      } else { // 1: happy, like an upturned bow. 2: asleep, or in the middle of a blink
        g.strokeStyle = '#2a1c40'; g.lineWidth = 17; g.beginPath(); if (kind === 1) g.arc(126, 176, 66, PI * 1.12, PI * 1.88); else g.arc(126, 96, 68, PI * 0.12, PI * 0.88); g.stroke();
        g.lineWidth = 11; (kind === 1 ? [[186, 148, 220, 128], [176, 128, 204, 100]] : [[188, 126, 224, 142], [168, 150, 196, 176], [140, 162, 152, 194]]).forEach(l => { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); });
      }
    });
  }
  let shared = null;
  function pictures() {
    return shared || (shared = {
      happy: eyePicture(1), closed: eyePicture(2),
      cheek: K.canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 31); r.addColorStop(0, 'rgba(255,96,140,.62)'); r.addColorStop(0.55, 'rgba(255,96,140,.42)'); r.addColorStop(1, 'rgba(255,96,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
      mouth: K.canvas(256, 200, g => { g.strokeStyle = g.fillStyle = '#7a4668'; g.lineCap = 'round'; g.lineWidth = 9; [[82, 62, 0.35], [174, 62, -0.35]].forEach(n => { g.beginPath(); g.ellipse(n[0], n[1], 9, 13, n[2], 0, 7); g.fill(); }); g.beginPath(); g.arc(128, 88, 58, PI * 0.2, PI * 0.8); g.stroke(); })
    });
  }
  /** One tile of the pattern, in the colours of the hair. It joins itself on every side. */
  function patternPicture(kind, hair) {
    return K.canvas(256, 256, g => {
      if (kind === 4) { const n = 6; for (let i = 0; i < n; i++) { g.strokeStyle = '#' + K.mix(hair, i / (n - 1)).getHexString(); g.lineWidth = 19; g.beginPath(); for (let y = -10; y <= 266; y += 6) g.lineTo((i + 0.5) * 256 / n + sin(y / 256 * PI * 2) * 13, y); g.stroke(); } return; }
      const heart = (x, y, s) => { g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.2, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.6, y - s * 0.1, x, y + s); g.fill(); };
      const star = (x, y, s) => { g.lineJoin = 'round'; g.lineWidth = s * 0.35; g.strokeStyle = g.fillStyle; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, d = i % 2 ? s * 0.5 : s; g.lineTo(x + cos(a) * d, y + sin(a) * d); } g.closePath(); g.fill(); g.stroke(); };
      const dot = (x, y, s) => { g.beginPath(); g.arc(x, y, s * 0.9, 0, 7); g.fill(); };
      [[56, 60, 32], [186, 40, 21], [128, 142, 25], [226, 168, 30], [42, 196, 20], [150, 230, 18]].forEach(([x, y, s], i) => { g.fillStyle = '#' + K.mix(hair, (i * 0.37) % 1).getHexString(); for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) (kind === 1 ? dot : kind === 2 ? heart : star)(x + a, y + b, s); });
    });
  }

  function bodyMaterial() {
    const m = new T.MeshStandardMaterial({ roughness: 0.52 }), white = new T.DataTexture(new Uint8Array(4), 1, 1); white.needsUpdate = true;
    const u = m.userData.u = { uA: { value: new T.Color() }, uSoft: { value: new T.Color() }, uHoof: { value: new T.Color() }, uTile: { value: white }, uPat: { value: 0 }, uC: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uGlow: { value: 0 }, uRain: { value: 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'varying vec3 vR,vRN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vR=position; vRN=normal;');
      s.fragmentShader = 'varying vec3 vR,vRN; uniform vec3 uA,uSoft,uHoof; uniform sampler2D uTile; uniform float uPat,uGlow,uRain; uniform vec4 uC,uB; vec3 rainb(float h){ h=fract(h)*6.; vec3 q=clamp(vec3(abs(h-3.)-1.,2.-abs(h-2.),2.-abs(h-4.)),0.,1.); return pow(q*.52+.48,vec3(1.7)); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' +
        'vec3 rn=normalize(vRN), hd=(vR-uC.xyz)/uC.w; float H=uB.x,Bd=uB.y,Ln=uB.z; vec3 cc=uA, sf=uSoft; if(uRain>.5){ cc=rainb(.98-vR.z*.42-vR.y*.13+.02*sin(vR.y*9.)); sf=mix(cc,vec3(1.),.55); }\n' +
        'float trunk=smoothstep(Ln+Bd*.95,Ln+Bd*.6,vR.z)*smoothstep(H-Bd*1.15,H-Bd*.8,vR.y);\n' +
        'cc=mix(cc,sf,smoothstep(-.35,-.85,rn.y)*smoothstep(H-Bd*1.5,H-Bd*.9,vR.y)*.8);\n' +
        'cc=mix(cc,sf,smoothstep(.2,.34,dot(hd,vec3(0.,-.34,.94)))*.85);\n' +
        'cc=mix(cc,sf,smoothstep(H*.55,H*.22,vR.y)*.45);\n' +
        'if(uPat>.5){ vec4 tl=texture2D(uTile,vec2(vR.z,vR.y)*2.1); cc=mix(cc,tl.rgb,tl.a*trunk*smoothstep(.3,.5,abs(rn.x))*.92); }\n' +
        'cc=mix(cc,vec3(1.,.42,.6),smoothstep(.3,.55,rn.z)*smoothstep(.2,.27,hd.y)*smoothstep(.1,.15,abs(hd.x))*.8);\n' +
        'float hoof=1.-smoothstep(.150,.158,vR.y); cc=mix(cc,uHoof,hoof);\n diffuseColor.rgb=cc;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*uGlow;');
      K.rim(s);
    };
    return m;
  }

  // ---------------------------------------------------------------- hair
  const r01 = L.rng(5), NOISE = Array.from({ length: 256 }, r01), nz = i => NOISE[i & 255] - 0.5;
  const body = t => 0.62 + 0.55 * sin(PI * clamp(t * 0.95 + 0.1, 0, 1)); // full in the middle
  const fat = (r, tip) => t => r * body(t) * Math.pow(max(0, 1 - Math.pow(t, tip || 3.2)), 0.6);
  /** Points of a curl wound around a path. */
  function wind(pts, r, turns, phase) { const c = new T.CatmullRomCurve3(pts), n = Math.round(turns * 7), o = [], f = c.computeFrenetFrames(n, false); for (let i = 0; i <= n; i++) { const t = i / n, a = phase + t * turns * PI * 2, q = r * smooth(0, 0.2, t); o.push(c.getPointAt(t).addScaledVector(f.normals[i], cos(a) * q).addScaledVector(f.binormals[i], sin(a) * q)); } return o; }
  function blob(p, s, col, sway, phase) { const g = K.put(K.ball(1, col, col.clone().lerp(new T.Color(0xffffff), 0.18), 9), p.x, p.y, p.z, s), n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = sway; a[i * 2 + 1] = phase; } g.setAttribute('aSway', new T.BufferAttribute(a, 2)); return g; }
  function plait(list, pts, r, n, color, sway, phase) {
    const c = new T.CatmullRomCurve3(pts), f = c.computeFrenetFrames(n, false);
    for (let i = 0; i <= n; i++) { const t = i / n, q = r * (1.05 - t * 0.5), p = c.getPointAt(t); for (const s of [1, -1]) { const o = p.clone().addScaledVector(f.binormals[i], s * q * 0.5); o.y += s * q * 0.28; list.push(blob(o, [q * 0.85, q, q * 0.85], color(t), t * t * sway, phase)); } }
    const e = c.getPointAt(1), d = c.getTangentAt(1); list.push(blob(e.clone().addScaledVector(d, r * 0.75), [r * 0.42, r * 0.36, r * 0.42], new T.Color(0xff5c9d), sway, phase));
    list.push(K.lock([0, 1, 2].map(k => e.clone().addScaledVector(d, r * (0.8 + k * 0.85))), t => r * 0.75 * sin(PI * clamp(t * 0.8 + 0.18, 0, 1)), () => color(1), { sway, phase, seg: 6 }));
  }
  /** The hair in three pieces, because three things carry it: head, neck, tail. */
  function hair(s, style, cols) {
    const out = { head: [], neck: [], tail: [] }, hs = s.hs, crest = t => V(0, lerp(s.C[1] + 0.2 * hs, s.N[1] + s.B * 0.28, t), lerp(s.C[2] - 0.17 * hs, s.N[2] - s.B * 0.62, t) - sin(t * PI) * 0.035);
    const many = cols.length > 2, white = new T.Color(0xffffff), shade = (u, i) => t => { const c = many ? K.mix(cols, clamp(u + t * 0.12, 0, 1)) : K.mix(cols, clamp(t * 0.75 + nz(i) * 0.5 + 0.1, 0, 1)); return c.lerp(white, max(0, nz(i * 7)) * 0.16); };
    const local = (pts, o) => pts.map(p => p.clone().sub(V(...o)));
    const add = (where, pts, r, col, o) => out[where].push(K.lock(local(pts, where === 'head' ? s.J : where === 'neck' ? s.N : [0, 0, 0]), typeof r === 'number' ? fat(r) : r, col, o));

    // --- mane
    const n = style === 2 ? 6 : style === 3 ? 13 : 13;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), a = crest(u), q = i % 2 ? 1 : -1, w = u < 0.2 ? 'head' : 'neck', len = (style === 1 ? 0.4 : 0.52) * hs * (0.85 + nz(i) * 0.3), col = shade(u, i), ph = i * 1.3;
      if (style === 3) { for (const k of [-1, 0, 1]) add(w, [a, V(k * 0.05, a.y + 0.1, a.z - 0.06), V(k * 0.1, a.y + 0.19 + nz(i + k) * 0.05, a.z - 0.09), V(k * 0.12 + nz(i) * 0.04, a.y + 0.25, a.z - 0.03)], 0.066, col, { sway: 0.35, phase: ph, seg: 7 }); continue; }
      const x = q * (0.17 + nz(i + 9) * 0.05) * hs, pts = [a, V(x * 0.75, a.y + 0.07, a.z - 0.08), V(x * 1.45, a.y - len * 0.3, a.z - 0.1 + nz(i) * 0.05), V(x * 1.6, a.y - len * 0.7, a.z - 0.03 + nz(i + 3) * 0.08), V(x * 1.45, a.y - len, a.z - 0.12)];
      if (style === 0) add(w, pts, 0.088, col, { flat: 0.72, phase: ph });
      else if (style === 1) add(w, wind(pts, 0.052, 2.6, i), t => 0.05 * Math.pow(max(0, 1 - Math.pow(t, 6)), 0.5), col, { phase: ph, seg: 34, sides: 7 });
      else { plait(out[w], local(pts, w === 'head' ? s.J : s.N), 0.085, 6, col, 1, ph); }
    }
    // full hair along the crest, so that no gap shows
    if (style !== 3) for (let i = 0; i < 7; i++) { const u = i / 6, a = crest(u), w = u < 0.2 ? 'head' : 'neck', o = w === 'head' ? s.J : s.N; out[w].push(blob(a.clone().add(V(0, 0.02, 0)).sub(V(...o)), [0.1, 0.095, 0.1], shade(u, i + 20)(0.1), 0, 0)); }

    // --- the lock on the forehead
    const c = s.c, front = style === 3 ? 5 : 4;
    for (let i = 0; i < front; i++) {
      const u = i / (front - 1), x = lerp(-0.13, 0.07, u), col = shade(u, i + 40);
      const pts = style === 3 ? [c(x * 0.6, 0.22, -0.04), c(x, 0.36, 0), c(x * 1.4, 0.42, 0.1)] : [c(x * 0.4, 0.2, -0.1), c(x * 0.8, 0.34, 0.0), c(x * 1.5 - 0.02, 0.3, 0.17), c(x * 1.9 - 0.03, 0.17, 0.27)];
      out.head.push(K.lock(local(pts.map(p => V(...p)), s.J), fat(style === 3 ? 0.06 : 0.062), col, { flat: 0.8, sway: 0.25, phase: i, seg: 9 }));
    }

    // --- tail, hanging from its own bone
    if (style === 2) plait(out.tail, [V(0, 0, 0), V(0, 0.13, -0.17), V(0, 0.0, -0.36), V(0, -0.3, -0.44), V(0, -0.58, -0.42)], 0.16, 7, shade(0.3, 60), 0.8, 2);
    else if (style === 3) for (let i = 0; i < 18; i++) { const y = 1 - i / 17 * 2, r = Math.sqrt(1 - y * y), a = i * 2.4, d = V(cos(a) * r, y, sin(a) * r), m = V(0, 0.06, -0.2); out.tail.push(K.lock([m, m.clone().addScaledVector(d, 0.13), m.clone().addScaledVector(d, 0.24).add(V(0, 0.03, 0))], fat(0.1), shade(i / 17, i + 60), { sway: 0.2, phase: i, seg: 6 })); }
    else for (let i = 0; i < 9; i++) {
      const u = i / 8, x = (u - 0.5) * 0.44, k = 0.85 + nz(i + 70) * 0.3, drop = min(0.66, s.H * 0.72) * k, back = 0.36 + (i % 2) * 0.1;
      const pts = [V(x * 0.1, 0, 0.04), V(x * 0.5, 0.13, -0.15), V(x, 0.05, -back), V(x * 1.35, -drop * 0.5, -back - 0.1), V(x * 1.2, -drop, -back + 0.02), V(x * 1.5, -drop - 0.05, -back - 0.16)];
      out.tail.push(style === 0 ? K.lock(pts, fat(0.105, 4), shade(u, i + 60), { flat: 0.8, phase: i, seg: 18 }) : K.lock(wind(pts, 0.06, 3.4, i), t => 0.056 * Math.pow(max(0, 1 - Math.pow(t, 6)), 0.5), shade(u, i + 60), { phase: i, seg: 44, sides: 7 }));
    }
    const o = {}; for (const w in out) o[w] = K.merge(out[w]); return o;
  }

  // ---------------------------------------------------------------- horn, hats, wings, saddle
  function horn(cols, hs) {
    const S = 20, R = 44, P = [], C = [], I = [], len = 0.46 * hs, c = new T.Color(), hi = new T.Color(0xffffff);
    for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) {
      const t = i / R, a = j / S * PI * 2, w = (a / (PI * 2) + t * 4.2 * (1 + t * 0.35)) % 1, groove = Math.pow(Math.abs(sin(w * PI)), 0.45), r = 0.066 * hs * (1 - t * 0.97) * (0.8 + 0.24 * groove);
      P.push(cos(a) * r, t * len, sin(a) * r); c.copy(K.mix(cols, cols.length > 2 ? t : t * 0.6)).lerp(hi, groove * 0.12).multiplyScalar(0.8 + groove * 0.2); C.push(c.r, c.g, c.b);
      if (i < R && j < S) { const q = i * (S + 1) + j; I.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function bow(col, r) { const l = []; for (const s of [1, -1]) { l.push(K.put(K.ball(r, col, new T.Color(col).lerp(new T.Color(0xffffff), 0.35), 12), s * r * 0.95, 0, 0, [1.05, 0.8, 0.5], 0, 0, s * 0.35)); l.push(K.put(K.ball(r * 0.6, col, undefined, 10), s * r * 0.5, -r * 0.8, 0, [0.55, 1.1, 0.35], 0, 0, s * 0.45)); } l.push(K.ball(r * 0.42, new T.Color(col).lerp(new T.Color(0xffffff), 0.5), undefined, 10)); return K.merge(l); }
  function hat(kind, s) { // around the middle of the head
    const h = s.hs, l = [];
    if (kind === 1) { const cs = [0xff7fb5, 0xffffff, 0xffc94d, 0xb58cff, 0x7cc8ff]; for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2, x = sin(a) * 0.24 * h, z = cos(a) * 0.25 * h; l.push(K.put(K.flower(0.1 * h, cs[i % 5]), x, 0.2 * h + (cos(a) < 0 ? 0.03 : 0.045) * h, z - 0.03 * h, 1, cos(a) * 0.75, 0, -sin(a) * 0.75)); l.push(K.put(K.ball(0.05 * h, 0x5fbf5a, undefined, 6), sin(a + 0.28) * 0.225 * h, 0.195 * h, cos(a + 0.28) * 0.235 * h - 0.03 * h, [1, 0.4, 0.7], 0, a, 0)); } }
    if (kind === 2) l.push(K.put(bow(0xff4f8f, 0.135 * h), 0.19 * h, 0.27 * h, 0.05 * h, 1, -0.15, 0.55, -0.45));
    if (kind === 3) { const R = 0.155 * h; l.push(K.put(K.paint(new T.TorusGeometry(R, 0.022 * h, 8, 28), 0xffc93a), 0, 0, 0, 1, PI / 2)); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; l.push(K.put(K.paint(new T.ConeGeometry(0.055 * h, 0.17 * h, 8), 0xffc93a, 0xffe98f), sin(a) * R, 0.08 * h, cos(a) * R)); l.push(K.put(K.ball(0.032 * h, L.RAINBOW[i], undefined, 8), sin(a) * R, 0.175 * h, cos(a) * R)); } l.forEach(g => K.put(g, 0, 0.285 * h, -0.075 * h, 1, -0.22)); }
    if (kind === 4) { // heart glasses
      for (const q of [1, -1]) { const g = K.paint(K.solid(K.heartShape(0.105 * h), 0.02, 0.018), 0xff4f8f, 0xff9cc6), m = new T.Object3D(); m.position.set(q * 0.262 * h, 0.03 * h, 0.222 * h); m.lookAt(q * 1.1, 0.1, 0.9); m.updateMatrix(); g.applyMatrix4(m.matrix); l.push(g); }
      l.push(K.lock([V(-0.17 * h, 0.06 * h, 0.3 * h), V(0, 0.09 * h, 0.35 * h), V(0.17 * h, 0.06 * h, 0.3 * h)], () => 0.016, () => new T.Color(0xff4f8f), { seg: 8 }));
      for (const q of [1, -1]) l.push(K.lock([V(q * 0.32 * h, 0.06 * h, 0.14 * h), V(q * 0.3 * h, 0.08 * h, 0), V(q * 0.25 * h, 0.1 * h, -0.1 * h)], () => 0.014, () => new T.Color(0xff4f8f), { seg: 6 }));
    }
    l.forEach(g => g.deleteAttribute('aSway')); return l.length ? K.merge(l) : null;
  }
  /** One wing, stretched out along +x, trailing toward -z. */
  function wing(kind, cols) {
    const l = [];
    if (kind === 2) {
      const lobe = (pts, sc, col, z) => { const h = new T.Shape(); h.moveTo(0, 0); h.bezierCurveTo(...pts[0]); h.bezierCurveTo(...pts[1]); const g = K.solid(h, 0.012, 0.012); K.paint(g, col, new T.Color(col).lerp(new T.Color(0xffffff), 0.25)); K.put(g, 0, 0, 0, sc, -PI / 2); return K.put(g, 0, z, 0); };
      const A = [[0.1, 0.55, 0.75, 0.75, 0.86, 0.42], [0.9, 0.08, 0.35, -0.02, 0, 0]], B = [[0.3, 0.05, 0.66, -0.12, 0.6, -0.4], [0.5, -0.66, 0.12, -0.42, 0, 0]], a = K.mix(cols, 0), b = K.mix(cols, 1), w = new T.Color(0xffffff);
      l.push(lobe(A, 1, a, 0), lobe(B, 1, b, -0.004)); const inner = lobe(A, 0.68, a.clone().lerp(w, 0.55), 0.004), in2 = lobe(B, 0.62, b.clone().lerp(w, 0.55), 0.002); K.put(inner, 0.07, 0.0, -0.03, [1, 1.7, 1]); K.put(in2, 0.05, 0, 0.03, [1, 1.8, 1]); l.push(inner, in2);
      [[0.68, 0.45], [0.55, 0.52], [0.5, -0.36]].forEach(([x, z]) => l.push(K.put(K.ball(0.05, 0xffffff, undefined, 8), x, 0, -z, [1, 0.6, 1])));
      const g = K.merge(l); return K.put(g, 0, 0, -0.03, 1.12);
    }
    const white = new T.Color(0xffffff), rows = [[8, 0.62, 0.066, 0], [6, 0.42, 0.062, 0.028], [4, 0.26, 0.055, 0.05]];
    rows.forEach(([n, len, r, y], k) => { for (let i = 0; i < n; i++) {
      const u = i / (n - 1), a = lerp(1.65, 0.12, u), x0 = 0.05 + u * (0.4 - k * 0.09), z0 = 0.05 - u * 0.02, q = len * (0.62 + 0.5 * sin(u * PI * 0.62 + 0.25)), d = V(cos(a), 0, -sin(a)), o = V(x0, y, z0);
      const c = kind === 3 ? K.mix(D.hair[8], u).lerp(white, 0.12 + k * 0.2) : white.clone().lerp(K.mix(cols, u), k === 0 ? 0.34 : k === 1 ? 0.14 : 0);
      l.push(K.lock([o, o.clone().addScaledVector(d, q * 0.5).add(V(0, 0.03, 0)), o.clone().addScaledVector(d, q).add(V(0, -0.02, -0.03))], t => r * (0.55 + 0.6 * sin(PI * min(1, t * 0.62 + 0.2))) * Math.pow(max(0, 1 - Math.pow(t, 5)), 0.5), () => c, { flat: 0.32, seg: 8 }));
    } });
    l.push(K.lock([V(-0.02, 0.03, 0.06), V(0.25, 0.07, 0.1), V(0.5, 0.04, 0.05)], t => 0.06 * (1 - t * 0.6), () => (kind === 3 ? new T.Color(0xffe3f0) : white), { seg: 8 }));
    return K.merge(l);
  }

  // ---------------------------------------------------------------- the living thing
  /** opts: scale, saddle */
  UF.Unicorn = function (design, opts) {
    opts = opts || {};
    const self = { group: new T.Group(), design: null, size: 1 }, inner = new T.Group(), pic = pictures(), scale = opts.scale || 1;
    self.group.add(inner);
    const matBody = bodyMaterial(), matHair = K.hairMaterial(), matToy = K.toy(), matHorn = K.toy({ roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0 }), matWing = K.toy({ side: T.DoubleSide });
    matHorn.emissive.set(0xffe9b0);
    const sticker = map => new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -2 });
    const matEye = sticker(pic.happy), matCheek = sticker(pic.cheek), matMouth = sticker(pic.mouth);
    let s, mesh, bones, extras = [], wings = [], tail, eyes = [], eyeOpen = null, tile = null, blanket;

    function skeleton() {
      if (mesh) { inner.remove(mesh); mesh.skeleton.dispose(); }
      bones = []; const abs = [], B = (i, p, up) => { const b = bones[i] = new T.Bone(); abs[i] = p; const q = up === undefined ? [0, 0, 0] : abs[up]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.rotation.order = 'YXZ'; if (up !== undefined) bones[up].add(b); };
      B(BODY, [0, s.H, 0]); B(NECK, s.N, BODY); B(HEAD, s.J, NECK);
      s.legs.forEach((l, q) => { B(LEG + q * 2, [l.x, l.hip, l.z], BODY); B(LEG + q * 2 + 1, [l.x, l.knee, l.z], LEG + q * 2); });
      s.ears.forEach((e, q) => B(EAR + q, e, HEAD));
      mesh = new T.SkinnedMesh(s.skin, matBody); mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false; mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); inner.add(mesh);
    }
    function hang(g, mat, bone, p, shadow) { const m = new T.Mesh(g, mat); if (p) m.position.set(...p); m.castShadow = shadow !== false; m.frustumCulled = false; bones[bone].add(m); extras.push(m); return m; }

    self.setDesign = d => {
      const first = !self.design, shape = first || d.shape !== self.design.shape; self.design = Object.assign({}, d);
      extras.forEach(m => { m.parent.remove(m); if (!m.geometry.userData.keep) m.geometry.dispose(); }); extras = []; eyes = [];
      s = self.spec = model(opts.shape === undefined ? d.shape : opts.shape); if (shape) skeleton();
      const cols = D.hair[d.hair], J = s.J, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], neg = p => [-p[0], -p[1], -p[2]];
      // colours
      const u = matBody.userData.u, rain = D.body[d.body] === 'rainbow', base = new T.Color(rain ? '#ffffff' : D.body[d.body]); u.uRain.value = rain ? 1 : 0; u.uA.value.copy(base); u.uSoft.value.copy(base).lerp(new T.Color(0xffffff), 0.62); if (d.body === 0) u.uSoft.value.set(0xffdcea);
      u.uHoof.value.set(D.horn[d.horn][0]).lerp(new T.Color(0xffffff), 0.1); u.uC.value.set(s.C[0], s.C[1], s.C[2], s.hs); u.uB.value.set(s.H, s.B, s.L, 0); u.uPat.value = d.pattern ? 1 : 0;
      if (tile) tile.dispose(); tile = null; if (d.pattern) { tile = patternPicture(d.pattern, cols); tile.wrapS = tile.wrapT = T.RepeatWrapping; u.uTile.value = tile; }
      if (eyeOpen) eyeOpen.dispose(); eyeOpen = eyePicture(0, cols.length > 2 ? '#7a5cff' : cols[0] === '#ffffff' ? '#5aa9ff' : cols[0]);
      // face: made in the space of the whole body, so it is moved back by where the head bone stands
      s.eyes.forEach(g => eyes.push(hang(g, matEye, HEAD, neg(J), false))); hang(s.cheeks, matCheek, HEAD, neg(J), false); hang(s.mouth, matMouth, HEAD, neg(J), false); face = -1;
      // hair
      const h = hair(s, d.style, cols); hang(h.head, matHair, HEAD); hang(h.neck, matHair, NECK);
      tail = new T.Group(); tail.position.set(0, s.B * 0.62, -s.L - s.B * 0.92); bones[BODY].add(tail); const tm = new T.Mesh(h.tail, matHair); tm.castShadow = true; tm.frustumCulled = false; tail.add(tm); extras.push(tm); tm.parent = tail; tails.push(tail); while (tails.length > 1) { const o = tails.shift(); if (o.parent) o.parent.remove(o); }
      // horn
      const hm = hang(horn(D.horn[d.horn], s.hs), matHorn, HEAD, sub(s.c(0, 0.235, 0.13), J)); hm.rotation.x = 0.42; self.hornTip = hm;
      const cap = hat(d.hat, s); if (cap) hang(cap, matToy, HEAD, sub(s.C, J));
      self.setWings(d.wings);
      // blanket and seat
      blanket = null;
      if (opts.saddle !== false) {
        const b = s.blanket.clone(), C = [], S = s.blanket.userData.S, R = s.blanket.userData.R, a = K.mix(cols, 0.15), gold = new T.Color(D.horn[d.horn][0]); b.userData = {};
        for (let r = 0; r <= R; r++) for (let k = 0; k <= S; k++) { const e = r < 2 || r > R - 2 || k < 2 || k > S - 2, c = e ? gold : a; C.push(c.r, c.g, c.b); }
        b.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const seat = K.merge([K.put(b, 0, 0, 0), K.put(K.ball(0.2, 0xff8fbd, 0xffc2dc, 16), 0, s.back + 0.0, -0.05, [0.95, 0.24, 1.0]), K.put(K.ball(0.1, 0xff8fbd, 0xffc2dc, 12), 0, s.back + 0.06, -0.21, [1.5, 0.8, 0.5]), K.put(K.ball(0.05, gold, undefined, 10), 0, s.back + 0.09, 0.14)]);
        blanket = hang(seat, matSeat, BODY, [0, -s.H, 0]);
      }
      if (self.onRebuild) self.onRebuild();
    };
    const tails = [], matSeat = K.toy({ side: T.DoubleSide });
    self.setWings = kind => {
      wings.forEach(w => { w.parent.remove(w); w.children[0].geometry.dispose(); }); wings = []; self.wingKind = kind; if (!kind) return;
      const g = wing(kind, D.hair[self.design.hair]); g.deleteAttribute('aSway');
      for (const q of [1, -1]) { const w = new T.Group(), m = new T.Mesh(g.clone(), matWing); w.position.set(q * s.B * 0.5, s.B * 0.78, s.L * 0.72); m.castShadow = true; m.frustumCulled = false; if (q < 0) m.scale.x = -1; w.scale.setScalar(s.B / 0.335 * (s === made[1] ? 1.02 : 1)); w.add(m); w.userData.side = q; bones[BODY].add(w); wings.push(w); }
      g.dispose();
    };
    /** Places on the coat where mud or foam can sit: what carries it, where, which way is out, how big. */
    self.skin = () => {
      const out = [], r = L.rng(77), at = (bone, joint, from, dir, size) => { const o = V(...from).addScaledVector(dir, 0.9); for (let j = 0; j < 40; j++) { const q = s.F(o.x, o.y, o.z); if (q < 0.004) break; o.addScaledVector(dir, -q * 0.85); } out.push({ bone, p: o.sub(V(...joint)), n: dir.clone(), s: size }); };
      for (let i = 0; i < 20; i++) { const side = i % 2 ? 1 : -1, z = lerp(-s.L - s.B * 0.55, s.L + s.B * 0.35, (i >> 1) / 9 * 0.92 + r() * 0.08), a = side * (0.62 + r() * 1.35); at(bones[BODY], [0, s.H, 0], [0, s.H, z], V(sin(a), cos(a), 0), s.B * (0.3 + r() * 0.24)); }
      for (const q of [1, -1]) { at(bones[HEAD], s.J, s.C, V(q * 0.8, 0.62, 0.05).normalize(), 0.062 * s.hs); at(bones[HEAD], s.J, s.c(0, -0.08, 0.2), V(q * 0.75, 0.3, 0.5).normalize(), 0.05 * s.hs); }
      s.legs.forEach((l, q) => at(bones[LEG + q * 2], [l.x, l.hip, l.z], [l.x, lerp(l.hip, l.knee, 0.55), l.z], V(Math.sign(l.x), 0, 0.25 * (q < 2 ? 1 : -1)).normalize(), 0.075)); return out;
    };
    let shawl = null; self.scarf = on => {
      if (shawl) { shawl.parent && shawl.parent.remove(shawl); shawl.geometry.dispose(); shawl = null; } if (!on) return; const d = V(s.J[0] - s.N[0], s.J[1] - s.N[1], s.J[2] - s.N[2]), r = lerp(s.B * 0.66, 0.165 * s.hs, 0.4) + 0.045, c = new T.Color(0xff4f6d), w = new T.Color(0xffffff);
      const ring = K.paint(new T.TorusGeometry(r, 0.062, 10, 30), c), col = ring.attributes.color, p = ring.attributes.position; for (let i = 0; i < p.count; i++) if (Math.floor((Math.atan2(p.getY(i), p.getX(i)) + PI) / (PI / 5)) % 2) col.setXYZ(i, w.r, w.g, w.b); ring.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().normalize())); ring.translate(d.x * 0.4, d.y * 0.4, d.z * 0.4);
      const x = r * 0.72, y = d.y * 0.32, z = d.z * 0.4 + r * 0.8, tails = [0.1, -0.03].map((q, i) => K.lock([V(x + q, y, z), V(x + q + 0.05, y - 0.16, z + 0.07), V(x + q + 0.04, y - 0.33 - i * 0.06, z + 0.03)], t => 0.055 * (0.8 + t * 0.35), t => (Math.floor(t * 6) % 2 ? w : c), { flat: 0.4, seg: 10, sway: 0.5 })); shawl = new T.Mesh(K.merge([ring, ...tails]), matHair); shawl.castShadow = true; shawl.frustumCulled = false; bones[NECK].add(shawl);
    };
    /** Where the child sits. */
    self.seat = () => ({ bone: bones[BODY], y: s.back - s.H + 0.03, z: -0.05 });
    self.mouthAt = o => { o.set(...s.c(0, -0.16, 0.52)).sub(V(...s.J)); return bones[HEAD].localToWorld(o); };
    self.headAt = o => { o.set(...s.C).sub(V(...s.J)); return bones[HEAD].localToWorld(o); };
    self.hornAt = o => self.hornTip.localToWorld(o.set(0, 0.46 * s.hs, 0));

    // ---- movement
    let face = -1, phase = 0, blink = 2, blinkT = 0, happy = 0, act = null, move = 0, gallop = 0, bank = 0, flyW = 0, airW = 0, restW = 0, grazeW = 0, flap = 0, lookY = 0, lookX = 0, earT = 1, ear = 0, clock = Math.random() * 9;
    const target = V(0, 0, 0), angles = V(0, 0, 0), bodyTilt = new T.Euler(), levelFeet = new T.Quaternion();
    const legs = new Float32Array(8), legRoll = new Float32Array(4);
    const LEN = { rear: 1.7, twirl: 1.1, eat: 1.9, nod: 1.0, shake: 0.9, hop: 0.6, sneeze: 0.8 };
    self.play = (name, force) => { if (act && !force && act.name !== 'eat') return false; act = { name, t: 0 }; return true; };
    self.acting = () => act && act.name;
    self.smile = t => { happy = max(happy, t); };
    self.glow = v => { matHorn.emissiveIntensity = v; };
    /** m: speed, fly, air, rest, graze, turn (how sharply), look: { x, y } in its own directions */
    self.update = (dt, m) => {
      clock += dt; const sp = m.speed || 0, A = L.damp, size = self.size * scale, pace = sp / (self.size * max(scale, 0.75));
      move = A(move, smooth(0.05, 1.1, pace), 9, dt); gallop = A(gallop, smooth(4.2, 7.5, pace), 6, dt); bank = A(bank, clamp(m.turn || 0, -1, 1) * (0.06 + gallop * 0.14), 5, dt); flyW = A(flyW, m.fly ? 1 : 0, 4, dt); airW = A(airW, m.air ? 1 : 0, 12, dt); restW = A(restW, m.rest ? 1 : 0, 2.6, dt); grazeW = A(grazeW, m.graze && !act ? 1 : 0, 3, dt);
      const hoofY = 0.035, length = s.legs[0].hip - hoofY;
      // The body only sinks as far as the longest step needs, so the legs stay long and straight.
      const stride = length * lerp(0.98, 2.9, gallop), stance = lerp(0.6, 0.27, gallop);
      phase = (phase + dt * min(sp / (stride * size), scale < 1 ? 4.6 : 3.8)) % 1;
      matHair.userData.wind.value = A(matHair.userData.wind.value, clamp(sp / 11, 0, 1) + flyW * 0.25, 4, dt);
      const w = phase * PI * 2, still = 1 - move, breathe = sin(clock * 1.9);
      let y = move * length * lerp(-0.052 + 0.014 * sin(w * 2), -0.085 + 0.055 * sin(w + 0.7), gallop);
      let pitch = move * gallop * 0.055 * sin(w + 2.2);
      let yaw = 0, neck = breathe * 0.02 * still, head = 0, headY = 0, roll = -bank;
      levelFeet.setFromEuler(bodyTilt.set(pitch, 0, roll)).invert();
      for (let q = 0; q < 4; q++) {
        const l = s.legs[q];
        K.groundStep(phase + lerp(WALK_PHASE[q], GALLOP_PHASE[q], gallop), stance, stride * move, length * lerp(0.15, 0.32, gallop) * move, target);
        target.x = l.x; target.y += hoofY - s.H - y; target.z += l.z;
        target.applyQuaternion(levelFeet);
        target.x -= l.x; target.y -= l.hip - s.H; target.z -= l.z;
        K.legAngles(target, l.hip - l.knee, l.knee - hoofY, q < 2 ? 1 : -1, angles);
        legs[q * 2] = angles.x; legs[q * 2 + 1] = angles.y; legRoll[q] = angles.z;
      }
      neck += move * lerp(0.05 * sin(w * 2 + 1), 0.13 * sin(w + 2.6), gallop) + gallop * 0.2; head -= gallop * 0.12;
      // look at whoever is there
      const lk = m.look && !act ? m.look : null; lookY = A(lookY, lk ? clamp(lk.y, -1.1, 1.1) : sin(clock * 0.37) * 0.3 * still, 4, dt); lookX = A(lookX, lk ? clamp(lk.x, -0.4, 0.5) : 0, 4, dt); headY += lookY; head += lookX;
      // in the air
      const a = max(flyW, airW), gl = sin(clock * 2.1);
      if (a > 0.001) { const T4 = [[-0.95, 1.5], [-0.7, 1.7], [0.75, 0.5], [0.55, 0.7]]; for (let q = 0; q < 4; q++) { legs[q * 2] = lerp(legs[q * 2], T4[q][0] + gl * 0.1 * flyW, a); legs[q * 2 + 1] = lerp(legs[q * 2 + 1], T4[q][1], a); } y += flyW * gl * 0.06; pitch -= flyW * 0.05; }
      // asleep on the grass
      if (restW > 0.001) { const R4 = [[-1.45, 2.65], [-1.3, 2.6], [-1.25, 2.5], [-1.4, 2.45]]; for (let q = 0; q < 4; q++) { legs[q * 2] = lerp(legs[q * 2], R4[q][0], restW); legs[q * 2 + 1] = lerp(legs[q * 2 + 1], R4[q][1], restW); } y -= (s.H - s.B * 1.02) * restW - breathe * 0.012 * restW; neck += 0.62 * restW; head += 0.3 * restW; headY += (0.75 - headY) * restW; }
      if (grazeW > 0.001) { neck += 1.42 * grazeW; head += (0.35 + 0.07 * sin(clock * 9)) * grazeW; headY *= 1 - grazeW; pitch += 0.06 * grazeW; }
      let pivot = 0, gesture = 0;
      if (act) {
        act.t += dt; const n = act.name, t = act.t / LEN[n], e = sin(PI * clamp(t, 0, 1)), h = smooth(0, 0.25, t) * smooth(1, 0.75, t);
        if (n === 'rear') { gesture = h; pivot = -0.82 * h; legs[0] = lerp(legs[0], -0.9 + sin(act.t * 13) * 0.35, h); legs[1] = lerp(legs[1], 1.4, h); legs[2] = lerp(legs[2], -0.9 - sin(act.t * 13) * 0.35, h); legs[3] = lerp(legs[3], 1.4, h); legs[4] += 0.82 * h; legs[6] += 0.82 * h; neck += 0.3 * h; head += 0.35 * h; happy = max(happy, 0.1); }
        if (n === 'twirl') { gesture = e; yaw = smooth(0, 1, t) * PI * 2; y += e * 0.35; for (let q = 0; q < 4; q++) { legs[q * 2] = lerp(legs[q * 2], q < 2 ? -0.7 : 0.6, e); legs[q * 2 + 1] = lerp(legs[q * 2 + 1], 1.0, e); } happy = max(happy, 0.1); }
        if (n === 'hop') { gesture = e; y += e * 0.42; for (let q = 0; q < 4; q++) { legs[q * 2] = lerp(legs[q * 2], q < 2 ? -0.6 : 0.5, e); legs[q * 2 + 1] = lerp(legs[q * 2 + 1], 0.9, e); } happy = max(happy, 0.1); }
        if (n === 'eat') { neck += 0.42 * h; head += (0.1 + 0.13 * sin(act.t * 17)) * h; if (t > 0.5) happy = max(happy, 0.1); }
        if (n === 'nod') head += sin(act.t * 15) * 0.25 * h;
        if (n === 'shake') { roll += sin(act.t * 30) * 0.05 * h; headY += sin(act.t * 26) * 0.4 * h; }
        if (n === 'sneeze') { neck += (t < 0.45 ? -0.35 * smooth(0, 0.45, t) : 0.55 * (1 - smooth(0.45, 1, t))); }
        if (t >= 1) act = null;
      }
      // put it on the bones
      const R = -s.L - 0.05, pv = pivot; inner.scale.setScalar(self.size * scale); inner.rotation.set(pv, yaw, 0); const hip = s.legs[2].hip * (1 - cos(pv)); inner.position.set(0, (y + R * sin(pv) + hip) * self.size * scale, (R - R * cos(pv) - s.legs[2].hip * sin(pv)) * self.size * scale);
      bones[BODY].rotation.set(pitch, 0, roll); bones[NECK].rotation.set(neck, headY * 0.4, 0); bones[HEAD].rotation.set(head, headY * 0.6, headY * 0.1);
      const groundPose = 1 - max(a, restW, gesture);
      for (let q = 0; q < 4; q++) {
        bones[LEG + q * 2].rotation.set(legs[q * 2], 0, legRoll[q] * groundPose, 'ZXY');
        bones[LEG + q * 2 + 1].rotation.x = legs[q * 2 + 1];
      }
      earT -= dt; if (earT < 0) { ear = 0.3; earT = 1.5 + Math.random() * 4; } ear = max(0, ear - dt); const ef = sin(ear / 0.3 * PI * 3) * 0.35; bones[EAR].rotation.set(gallop * -0.5, 0, ef); bones[EAR + 1].rotation.set(gallop * -0.5, 0, -ef * 0.4);
      tail.rotation.set(0.12 - gallop * 0.75 - flyW * 0.4 + move * 0.08 * sin(w * 2), sin(clock * 2.3) * (0.22 - gallop * 0.12), 0);
      flap += dt * lerp(1.6, 8.5, max(flyW, airW)); for (const o of wings) { const q = o.userData.side, up = lerp(0.95 + 0.07 * sin(flap), 0.42 + 0.78 * sin(flap), max(flyW, airW * 0.8)); o.rotation.set(0, q * lerp(0.55, 0.12, flyW), q * up); }
      // eyes
      happy = max(0, happy - dt); blink -= dt; if (blink < 0) { blink = 1.8 + Math.random() * 3.5; blinkT = 0.13; } blinkT = max(0, blinkT - dt);
      const f = restW > 0.5 ? 2 : happy > 0 ? 1 : blinkT > 0 ? 2 : 0; if (f !== face) { face = f; matEye.map = f === 0 ? eyeOpen : f === 1 ? pic.happy : pic.closed; matEye.needsUpdate = true; }
    };
    self.gait = () => ({ phase, gallop, move });
    self.setDesign(L.fixDesign(design));
    self.dispose = () => { self.setWings(0); extras.forEach(m => { if (!m.geometry.userData.keep) m.geometry.dispose(); }); [matBody, matHair, matToy, matHorn, matWing, matEye, matCheek, matMouth, matSeat].forEach(m => m.dispose()); if (tile) tile.dispose(); if (eyeOpen) eyeOpen.dispose(); };
    return self;
  };
  UF.bow = bow;
})();
