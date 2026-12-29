/* Unicorn Forest: hearts, sparkles, bubbles, flowers under the hooves, the rainbow trail. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  UF.KIND = { heart: 0, star: 1, dot: 2, bubble: 3, note: 4, sleep: 5, petal: 6, glint: 7 };

  function sheet() { // eight pictures side by side, white, tinted later
    return K.canvas(512, 256, g => {
      const at = (i, f) => { g.save(); g.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; f(); g.restore(); }, glow = (r, a) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); };
      at(0, () => { g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(-76, -6, -36, -58, 0, -20); g.bezierCurveTo(36, -58, 76, -6, 0, 44); g.fill(); });
      at(1, () => { g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? 23 : 46; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); g.stroke(); });
      at(2, () => glow(56, 1));
      at(3, () => { g.lineWidth = 5; g.globalAlpha = 0.9; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); g.globalAlpha = 0.16; g.fill(); g.globalAlpha = 1; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 32, 3.5, 4.5); g.stroke(); });
      at(4, () => { g.lineWidth = 9; g.beginPath(); g.ellipse(-22, 34, 17, 13, -0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(30, 24, 17, 13, -0.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(-9, 32); g.lineTo(-9, -32); g.lineTo(43, -42); g.lineTo(43, 22); g.stroke(); });
      at(5, () => { g.lineWidth = 14; g.beginPath(); g.moveTo(-26, -30); g.lineTo(26, -30); g.lineTo(-26, 30); g.lineTo(26, 30); g.stroke(); });
      at(6, () => { g.beginPath(); g.ellipse(0, 0, 22, 44, 0.6, 0, 7); g.fill(); });
      at(7, () => { glow(26, 0.9); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? 9 : 56; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); });
    });
  }

  UF.Fx = function (scene) {
    const N = 700, self = {}, P = new Float32Array(N * 3), C = new Float32Array(N * 4), S = new Float32Array(N * 3), live = [], idle = [], col = new T.Color();
    for (let i = N - 1; i >= 0; i--) idle.push(i);
    const g = new T.BufferGeometry(), at = (n, a, k) => { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }, aP = at('position', P, 3), aC = at('aCol', C, 4), aS = at('aSize', S, 3);
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: sheet() }, uH: { value: 800 } },
      vertexShader: 'attribute vec4 aCol; attribute vec3 aSize; uniform float uH; varying vec4 vC; varying vec2 vK; void main(){ vC=aCol; vK=aSize.yz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(aSize.x*uH/-m.z,300.); }',
      fragmentShader: 'uniform sampler2D uMap; varying vec4 vC; varying vec2 vK; void main(){ vec2 q=gl_PointCoord-.5; float s=sin(vK.y),c=cos(vK.y); q=clamp(mat2(c,-s,s,c)*q+.5,.01,.99); float k=floor(vK.x+.5); vec4 t=texture2D(uMap,vec2((mod(k,4.)+q.x)/4.,1.-(floor(k/4.)+q.y)/2.)); gl_FragColor=vec4(vC.rgb,vC.a*t.a); if(gl_FragColor.a<.01) discard;\n#include <colorspace_fragment>\n}' });
    const pts = new T.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    self.resize = (h, fov) => { mat.uniforms.uH.value = h / (2 * Math.tan(fov * Math.PI / 360)); };

    /** o: n, color (one or a list), size, life, spread, up, grav, drag, wide (how far around the point), spin */
    self.puff = (kind, x, y, z, o) => {
      const n = o.n || 1, wide = o.wide || 0, sp = o.spread === undefined ? 1 : o.spread;
      for (let i = 0; i < n; i++) {
        if (!idle.length) return; const id = idle.pop(), a = Math.random() * 6.283, b = Math.random() * 2 - 1, r = Math.sqrt(1 - b * b), c = Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : o.color === undefined ? 0xffffff : o.color; col.set(c);
        const life = (o.life || 1.2) * (0.7 + Math.random() * 0.6);
        live.push({ id, kind, x: x + Math.cos(a) * r * wide, y: y + b * wide, z: z + Math.sin(a) * r * wide, vx: Math.cos(a) * r * sp, vy: (o.up || 0) * (0.7 + Math.random() * 0.6) + b * sp * 0.6, vz: Math.sin(a) * r * sp, r: col.r, g: col.g, b: col.b, t: 0, life, size: (o.size || 0.3) * (0.7 + Math.random() * 0.6), grav: o.grav || 0, drag: o.drag === undefined ? 1.6 : o.drag, turn: o.spin ? Math.random() * 6 : (Math.random() - 0.5) * 0.5, spin: o.spin ? (Math.random() - 0.5) * o.spin : 0, to: o.to });
      }
    };

    // --- flowers that open where the unicorn has stepped
    const FN = 140, cols = [0xff7fb5, 0xffffff, 0xffc94d, 0xb58cff, 0x7cc8ff, 0xff9a6b], fg = K.merge([K.flower(0.13, 0xffffff, 0xffd84d), K.put(K.ball(0.05, 0x58b84e, undefined, 6), 0, -0.06, 0, [0.5, 1.6, 0.5])]);
    const fm = new T.InstancedMesh(fg, new T.MeshLambertMaterial({ vertexColors: true }), FN), fl = [], M = new T.Matrix4(), Z = new T.Matrix4().makeScale(0, 0, 0), Q = new T.Quaternion(), UP = K.V(0, 1, 0), p0 = K.V(0, 0, 0), s0 = K.V(1, 1, 1); let fi = 0;
    for (let i = 0; i < FN; i++) { fm.setMatrixAt(i, Z); fm.setColorAt(i, col.set(0xffffff)); fl.push(null); } fm.frustumCulled = false; scene.add(fm);
    self.flower = (x, z) => { fl[fi] = { x, y: L.height(x, z), z, t: 0, s: 0.75 + Math.random() * 0.7, a: Math.random() * 6 }; fm.setColorAt(fi, col.set(cols[Math.floor(Math.random() * cols.length)])); fm.instanceColor.needsUpdate = true; fi = (fi + 1) % FN; };

    // --- the rainbow that streams behind
    const SEG = 46, rp = new Float32Array(SEG * 14 * 3), rc = new Float32Array(SEG * 14 * 4), rg = new T.BufferGeometry(), idx = [], trail = [];
    for (let i = 0; i < SEG - 1; i++) for (let k = 0; k < 7; k++) { const a = (i * 7 + k) * 2, b = a + 14; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    rg.setAttribute('position', new T.BufferAttribute(rp, 3).setUsage(T.DynamicDrawUsage)); rg.setAttribute('color', new T.BufferAttribute(rc, 4).setUsage(T.DynamicDrawUsage)); rg.setIndex(idx);
    const rm = new T.Mesh(rg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); rm.frustumCulled = false; rm.visible = false; scene.add(rm); let trailOn = 0, gap = 0; const rain = L.RAINBOW.map(c => new T.Color(c));
    self.rainbow = (dt, on, x, y, z, yaw) => {
      trailOn = L.damp(trailOn, on ? 1 : 0, on ? 6 : 1.2, dt); gap += dt; if (trailOn < 0.01) { rm.visible = false; trail.length = 0; return; }
      if (gap > 0.045 || !trail.length) { gap = 0; trail.unshift({ x, y, z, c: Math.cos(yaw), s: Math.sin(yaw) }); if (trail.length > SEG) trail.pop(); } else { const h = trail[0]; h.x = x; h.y = y; h.z = z; }
      rm.visible = true;
      for (let i = 0; i < SEG; i++) { const q = trail[Math.min(i, trail.length - 1)], fade = trailOn * Math.pow(1 - i / (SEG - 1), 1.3) * 0.85, wob = Math.sin(K.time.value * 5 - i * 0.35) * 0.07 * Math.min(1, i / 8); for (let k = 0; k < 7; k++) for (let e = 0; e < 2; e++) { const v = (i * 7 + k) * 2 + e, h = 0.95 - (k + e) * 0.13 + wob, o = Math.sin(i * 0.3 + K.time.value * 3) * 0.05; rp[v * 3] = q.x + q.c * o; rp[v * 3 + 1] = q.y + h; rp[v * 3 + 2] = q.z - q.s * o; const c = rain[k]; rc[v * 4] = c.r; rc[v * 4 + 1] = c.g; rc[v * 4 + 2] = c.b; rc[v * 4 + 3] = fade; } }
      rg.attributes.position.needsUpdate = rg.attributes.color.needsUpdate = true;
    };

    self.update = dt => {
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i], j = p.id; p.t += dt;
        if (p.t >= p.life) { S[j * 3] = 0; C[j * 4 + 3] = 0; idle.push(j); live[i] = live[live.length - 1]; live.pop(); continue; }
        const q = Math.exp(-p.drag * dt); p.vx *= q; p.vy = p.vy * q - p.grav * dt; p.vz *= q; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.turn += p.spin * dt;
        if (p.kind === 3 || p.kind === 5) p.x += Math.sin(p.t * 3 + j) * dt * 0.3;
        const u = p.t / p.life; P[j * 3] = p.x; P[j * 3 + 1] = p.y; P[j * 3 + 2] = p.z; C[j * 4] = p.r; C[j * 4 + 1] = p.g; C[j * 4 + 2] = p.b; C[j * 4 + 3] = Math.min(1, (1 - u) * 2.5); S[j * 3] = p.size * Math.min(1, u * 7) * (p.kind === 7 ? 1 - u : 1); S[j * 3 + 1] = p.kind; S[j * 3 + 2] = p.turn;
      }
      aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = true;
      let ch = false; for (let i = 0; i < FN; i++) { const f = fl[i]; if (!f) continue; f.t += dt; const a = L.smooth(0, 0.45, f.t), b = 1 - L.smooth(16, 18, f.t), s = f.s * a * b * (1 + Math.sin(Math.min(1, f.t * 1.4) * Math.PI) * 0.35); ch = true; if (b <= 0) { fm.setMatrixAt(i, Z); fl[i] = null; continue; } fm.setMatrixAt(i, M.compose(p0.set(f.x, f.y + 0.13 * s, f.z), Q.setFromAxisAngle(UP, f.a), s0.setScalar(s))); } if (ch) fm.instanceMatrix.needsUpdate = true;
    };
    self.busy = () => live.length;
    return self;
  };
})();
