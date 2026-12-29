/* Unicorn Forest: modelling tools. Round shapes melt into each other and become one smooth skin. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE;
  if (!T) return;
  const K = UF.kit = {}, clamp = L.clamp, V = (x, y, z) => new T.Vector3(x, y, z);
  K.V = V;

  // During stance the foot moves straight back at the body's forward speed.
  // The swing returns it forward with matching velocity at both contacts.
  K.groundStep = (phase, stance, stride, height, out) => {
    const t = phase % 1, swing = clamp((t - stance) / (1 - stance), 0, 1);
    return out.set(0, height * Math.sin(swing * Math.PI) ** 2, stride * (stance / 2 - t + L.smooth(0, 1, swing)));
  };
  // Aim two segments along local -Y at a foot target. The knee bends around X.
  K.legAngles = (target, upper, lower, bend, out) => {
    const down = Math.hypot(target.x, target.y);
    const lengthSq = down * down + target.z * target.z;
    const knee = bend * Math.acos(clamp((lengthSq - upper * upper - lower * lower) / (2 * upper * lower), -1, 1));
    const hip = Math.atan2(-target.z, down) - Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee));
    return out.set(hip, knee, Math.atan2(target.x, -target.y));
  };

  // ---------------------------------------------------------------- distance to shapes
  /** A cone with round ends, from a (radius r1) to b (radius r2). */
  K.cone = (a, b, r1, r2, bone, k) => {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, sr = Math.sign(rr) * rr * rr;
    return { bone, k: k || 0.12, d: (x, y, z) => {
      const px = x - a[0], py = y - a[1], pz = z - a[2], yy = px * bx + py * by + pz * bz, zz = yy - l2;
      const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy, x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2, kk = sr * x2;
      if (Math.sign(zz) * a2 * z2 > kk) return Math.sqrt(x2 + z2) * il2 - r2;
      if (Math.sign(yy) * a2 * y2 < kk) return Math.sqrt(x2 + y2) * il2 - r1;
      return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
    } };
  };
  K.egg = (c, r, bone, k) => ({ bone, k: k || 0.12, d: (x, y, z) => {
    const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2], k0 = Math.sqrt(px * px + py * py + pz * pz);
    if (k0 < 1e-5) return -Math.min(r[0], r[1], r[2]);
    const qx = px / r[0], qy = py / r[1], qz = pz / r[2]; return k0 * (k0 - 1) / Math.sqrt(qx * qx + qy * qy + qz * qz);
  } });
  K.field = parts => (x, y, z) => {
    let d = parts[0].d(x, y, z);
    for (let i = 1; i < parts.length; i++) { const e = parts[i].d(x, y, z), k = parts[i].k, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
    return d;
  };

  /** Surface nets: one smooth closed mesh around everything where the field is below zero. */
  K.skin = (parts, min, max, cell, bones) => {
    const F = K.field(parts), nx = Math.ceil((max[0] - min[0]) / cell) + 1, ny = Math.ceil((max[1] - min[1]) / cell) + 1, nz = Math.ceil((max[2] - min[2]) / cell) + 1, B = 4;
    const g = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
    // Far from the surface one look at a whole block is enough.
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const c = F(min[0] + (i + 1.5) * cell, min[1] + (j + 1.5) * cell, min[2] + (k + 1.5) * cell), far = Math.abs(c) > cell * 5.5;
      for (let c2 = k; c2 < Math.min(k + B, nz); c2++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++) g[id(a, b, c2)] = far ? c : F(min[0] + a * cell, min[1] + b * cell, min[2] + c2 * cell);
    }
    const P = [], I = [], at = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0; for (let c = 0; c < 8; c++) { v[c] = g[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      at[id(i, j, k)] = P.length / 3; P.push(min[0] + (i + x / n) * cell, min[1] + (j + y / n) * cell, min[2] + (k + z / n) * cell);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = g[id(i, j, k)] < 0;
      if (s !== g[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s);
      if (s !== g[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s);
      if (s !== g[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s);
    }
    const n = P.length / 3, N = new Float32Array(n * 3), e = cell * 0.5;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = F(x + e, y, z) - F(x - e, y, z), b = F(x, y + e, z) - F(x, y - e, z), c = F(x, y, z + e) - F(x, y, z - e), l = Math.hypot(a, b, c) || 1;
      N[i * 3] = a / l; N[i * 3 + 1] = b / l; N[i * 3 + 2] = c / l;
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setIndex(I);
    if (bones) { // every point follows the bones whose shapes are nearest
      const W = new Float32Array(n * 4), J = new Uint16Array(n * 4), d = new Float32Array(bones);
      for (let i = 0; i < n; i++) {
        d.fill(9); let lo = 9;
        for (const p of parts) { const q = p.d(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (q < d[p.bone]) d[p.bone] = q; if (q < lo) lo = q; }
        const o = []; for (let b = 0; b < bones; b++) { const w = Math.max(0, 1 - (d[b] - lo) / 0.15); if (w > 0) o.push([w * w, b]); }
        o.sort((a, b) => b[0] - a[0]); let s = 0; for (let c = 0; c < 4 && c < o.length; c++) s += o[c][0];
        for (let c = 0; c < 4 && c < o.length; c++) { W[i * 4 + c] = o[c][0] / s; J[i * 4 + c] = o[c][1]; }
      }
      G.setAttribute('skinWeight', new T.BufferAttribute(W, 4)); G.setAttribute('skinIndex', new T.BufferAttribute(J, 4));
    }
    return G;
  };

  /** A sticker that lies exactly on the skin: eyes, cheeks, mouth. dir: which way it looks. */
  K.sticker = (F, center, dir, w, h, seg, lift) => {
    const d = V(...dir).normalize(), r = V(0, 1, 0).cross(d).normalize(), u = d.clone().cross(r), g = new T.PlaneGeometry(1, 1, seg, seg), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const o = V(...center).addScaledVector(r, p.getX(i) * w).addScaledVector(u, p.getY(i) * h).addScaledVector(d, 0.5);
      // A point beside the shape stays where it came closest.
      let best = 9, bx = o.x, by = o.y, bz = o.z; for (let j = 0; j < 40; j++) { const q = F(o.x, o.y, o.z); if (q < best) { best = q; bx = o.x; by = o.y; bz = o.z; } if (q < 0.002) break; o.addScaledVector(d, -q * 0.8); } o.set(bx, by, bz);
      o.addScaledVector(d, lift || 0.008); p.setXYZ(i, o.x, o.y, o.z);
    }
    g.computeVertexNormals(); return g;
  };

  // ---------------------------------------------------------------- locks of hair
  /** One lock along a curve. radius(t), color(t) → T.Color. flat: how much thinner it is than wide. */
  K.lock = (points, radius, color, o) => {
    o = o || {};
    const curve = new T.CatmullRomCurve3(points), seg = o.seg || 14, sides = o.sides || 8, P = [], C = [], S = [], I = [], f = curve.computeFrenetFrames(seg, false), flat = o.flat || 1, ph = o.phase || 0;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, c = curve.getPointAt(t), r = radius(t), col = color(t), n = f.normals[i], b = f.binormals[i];
      for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r * flat; P.push(c.x + n.x * x + b.x * y, c.y + n.y * x + b.y * y, c.z + n.z * x + b.z * y); C.push(col.r, col.g, col.b); S.push(t * t * (o.sway === undefined ? 1 : o.sway), ph); }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; I.push(a, b, a + sides, b, b + sides, a + sides); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aSway', new T.Float32BufferAttribute(S, 2)); g.setIndex(I); g.computeVertexNormals();
    // which way round the curve ran decides which side is out: look, and turn it if needed
    const q = g.attributes.position, m = g.attributes.normal, mid = Math.floor(seg / 2) * sides, cc = curve.getPointAt(Math.floor(seg / 2) / seg);
    if ((q.getX(mid) - cc.x) * m.getX(mid) + (q.getY(mid) - cc.y) * m.getY(mid) + (q.getZ(mid) - cc.z) * m.getZ(mid) < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } g.computeVertexNormals(); }
    return g;
  };

  /** Many shapes, one draw. Every shape gets a colour; missing attributes are filled in. */
  K.merge = list => {
    const P = [], N = [], C = [], S = [], I = [], hasS = list.some(g => g.attributes.aSway); let base = 0;
    for (const g of list) {
      const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, s = g.attributes.aSway;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (c) C.push(c.getX(i), c.getY(i), c.getZ(i)); else C.push(1, 1, 1); if (hasS) S.push(s ? s.getX(i) : 0, s ? s.getY(i) : 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
      base += p.count;
    }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); if (hasS) o.setAttribute('aSway', new T.Float32BufferAttribute(S, 2)); o.setIndex(I); return o;
  };
  K.paint = (g, col, col2) => { // col2: a second colour toward the top of the shape
    const a = new T.Color(col), b = col2 === undefined ? a : new T.Color(col2), p = g.attributes.position, C = [], c = new T.Color(); g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = g.boundingBox.max.y - lo || 1;
    for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, (p.getY(i) - lo) / hi); C.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  };
  const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler();
  /** Move, turn and scale a shape. s: number or [x, y, z]. */
  K.put = (g, x, y, z, s, rx, ry, rz) => { const k = s === undefined ? 1 : s; M.compose(V(x, y, z), Q.setFromEuler(EU.set(rx || 0, ry || 0, rz || 0)), typeof k === 'number' ? V(k, k, k) : V(...k)); return g.applyMatrix4(M); };
  K.ball = (r, col, col2, d) => K.paint(new T.SphereGeometry(r, d || 14, Math.ceil((d || 14) * 0.7)), col, col2);
  K.mix = (list, t) => { const n = list.length - 1, x = clamp(t, 0, 1) * n, i = Math.min(Math.floor(x), Math.max(0, n - 1)); return new T.Color(list[i]).lerp(new T.Color(list[Math.min(i + 1, n)]), x - i); };

  K.heartShape = s => { const h = new T.Shape(); h.moveTo(0, -s); h.bezierCurveTo(-s * 1.5, 0, -s * 0.9, s * 1.1, 0, s * 0.45); h.bezierCurveTo(s * 0.9, s * 1.1, s * 1.5, 0, 0, -s); return h; };
  K.starShape = (r, q, n) => { const h = new T.Shape(); n = n || 5; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + Math.PI / 2, d = i % 2 ? r * (q || 0.5) : r; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } h.closePath(); return h; };
  K.solid = (shape, depth, bevel, light) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: light ? 1 : 3, curveSegments: light ? 3 : 10 }); g.translate(0, 0, -depth / 2); g.deleteAttribute('uv'); return g; };
  K.flower = (r, col, mid) => { const l = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; l.push(K.put(K.ball(r * 0.52, col, undefined, 8), Math.cos(a) * r * 0.6, 0, Math.sin(a) * r * 0.6, [1, 0.45, 1])); } l.push(K.put(K.ball(r * 0.4, mid || 0xffd84d, undefined, 8), 0, r * 0.12, 0, [1, 0.7, 1])); return K.merge(l); };

  /** A picture drawn with a pen, used as a texture. */
  K.canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  K.free = o => o.traverse(m => { if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose(); });

  /** Shared time and wind for everything that sways. */
  K.time = { value: 0 };
  /** Hair: a soft plastic look, moved by the graphics card. uWind: how fast it is running. */
  K.hairMaterial = () => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
    m.userData.wind = { value: 0 };
    m.onBeforeCompile = s => {
      s.uniforms.uT = K.time; s.uniforms.uWind = m.userData.wind;
      s.vertexShader = 'attribute vec2 aSway; uniform float uT,uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float sw=aSway.x*(1.+uWind*1.4); transformed.x+=sin(uT*(1.9+uWind*7.)+aSway.y+position.y*3.)*.045*sw; transformed.z+=(cos(uT*(1.6+uWind*6.)+aSway.y*1.7)*.03-uWind*.22)*sw; transformed.y+=(uWind*.16+sin(uT*(2.+uWind*8.)+aSway.y)*.02)*sw;');
      K.rim(s);
    };
    return m;
  };
  /** Snow settles on whatever faces up. snow: a shared { value } from 0 to 1. */
  K.SNOWCAP = 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,1.),smoothstep(.12,.55,vUpw+uSnow*.25-.12)*uSnow);';
  K.snowy = (m, snow) => { m.onBeforeCompile = s => { s.uniforms.uSnow = snow; s.vertexShader = 'varying float vUpw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUpw=objectNormal.y;'); s.fragmentShader = 'varying float vUpw; uniform float uSnow;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n ' + K.SNOWCAP); }; m.customProgramCacheKey = () => 'snowy'; return m; };
  /** Painted things that shine in their own colour after dark. glow: a shared { value }. */
  K.lantern = glow => { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.uGlow = glow; s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*uGlow;'); }; m.customProgramCacheKey = () => 'lantern'; return m; };
  /** A soft light around the outline, as on a toy in a bright room. */
  K.rim = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', ' float rimF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6); outgoingLight+=(diffuseColor.rgb*.9+vec3(.07,.055,.08))*rimF*.6;\n#include <opaque_fragment>'); };
  K.toy = o => { const m = new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.55 }, o || {})); m.onBeforeCompile = K.rim; return m; };
})();
