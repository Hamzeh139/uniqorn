/* Unicorn Forest: the green forest. Ground, grass, trees, ponds, mushrooms, castle, sky, rainbow, day and night. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit;
  if (!T) return;
  const V = K.V, PI = Math.PI, sin = Math.sin, cos = Math.cos, put = K.put, ball = K.ball, lerp = L.lerp;

  const NOISE = 'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\nvec3 sr(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}\n';
  /** The colour of the ground. The grass uses it too, so blades grow out of their own green. */
  const GROUND = 'vec3 meadow(vec2 p){float a=ns(p*.07),b=ns(p*.31+9.);vec3 c=mix(sr(.38,.72,.33),sr(.60,.85,.38),a);c=mix(c,sr(.33,.66,.38),b*.45);return mix(c,c*.72,smoothstep(80.,98.,length(p))*.6);}\n' +
    'float bare(vec2 p){float w=ns(p*.9)*.7;return max(1.-smoothstep(1.5+w,2.2+w,pathD(p)),1.-smoothstep(.5+w*.6,1.1+w*.6,pondD(p)));}\n';

  /** The smiling sun and the sleeping moon. */
  UF.skyFace = moon => K.canvas(256, 256, g => { const r = g.createRadialGradient(128, 128, 60, 128, 128, 127); r.addColorStop(0, moon ? 'rgba(255,248,214,.75)' : 'rgba(255,236,150,.85)'); r.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); g.fillStyle = moon ? '#fff6d2' : '#ffdf5a'; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); if (moon) { g.fillStyle = 'rgba(226,208,160,.5)'; [[92, 88, 13], [170, 158, 16], [160, 84, 9]].forEach(q => { g.beginPath(); g.arc(q[0], q[1], q[2], 0, 7); g.fill(); }); } g.strokeStyle = g.fillStyle = moon ? '#a88b5a' : '#c9771e'; g.lineCap = 'round'; g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); if (moon) { g.arc(128 + s * 28, 116, 12, PI * 0.1, PI * 0.9); g.stroke(); } else { g.ellipse(128 + s * 28, 116, 8, 12, 0, 0, 7); g.fill(); } } g.beginPath(); g.arc(128, 136, 26, PI * 0.18, PI * 0.82); g.stroke(); g.fillStyle = 'rgba(255,120,110,.4)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 52, 142, 13, 0, 7); g.fill(); } });

  UF.Forest = function (scene) {
    const self = { solids: [], mushrooms: [], night: 0 }, U = { uT: K.time, uP: { value: new T.Vector2() }, uNight: { value: 0 }, uHole: { value: new T.Vector4(0, 0, 0, 1) } };
    let want = 0;

    // ---------------------------------------------------------------- light
    const DAYF = new T.Color(0xd3f1e0), NIGHTF = new T.Color(0x2e2f6b), fog = scene.fog = new T.Fog(0xd3f1e0, 38, 165);
    const hemi = new T.HemisphereLight(0xffffff, 0xb9dca0, 2.0), sun = new T.DirectionalLight(0xfff0d2, 2.1); scene.add(hemi, sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 5, far: 95 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    const hd = new T.Color(0xffffff), hn = new T.Color(0x8f95ff), gd = new T.Color(0xb9dca0), gn = new T.Color(0x3b4a86), sd = new T.Color(0xfff0d2), sn = new T.Color(0xb9c4ff);
    self.sun = sun;

    // ---------------------------------------------------------------- ground
    { const g = new T.PlaneGeometry(272, 272, 150, 150); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, L.height(p.getX(i), p.getZ(i))); g.computeVertexNormals(); g.deleteAttribute('uv');
      const m = new T.MeshLambertMaterial(); m.onBeforeCompile = s => { s.uniforms.uP = U.uP; s.vertexShader = 'varying vec2 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG=position.xz;'); s.fragmentShader = 'varying vec2 vG; uniform vec2 uP;\n' + NOISE + L.GLSL + GROUND + s.fragmentShader.replace('#include <color_fragment>', 'vec3 c=meadow(vG); float n=ns(vG*3.1); c*=.93+.12*n; { float far=distance(vG,uP); vec2 q=vG*1.55, id=floor(q); vec2 o=vec2(hs(id+3.),hs(id+11.))*.6+.2; float r1=hs(id+21.), dt=smoothstep(.24,.12,length(fract(q)-o))*smoothstep(17.,27.,far)*(1.-smoothstep(75.,105.,length(vG)))*step(.12,smoothstep(.28,.42,ns(vG*.13+3.))*.9+step(.8,r1)); float t=fract(ns(vG*.055+6.)*2.6+step(.72,r1)*r1*3.); vec3 fc=t<.2?sr(1.,.45,.7):t<.36?sr(1.,1.,1.):t<.52?sr(.72,.52,1.):t<.68?sr(.42,.72,1.):t<.84?sr(1.,.8,.22):sr(1.,.42,.38); c=mix(c,fc,dt*mix(.95,.55,smoothstep(40.,80.,far))); } vec3 sand=mix(sr(.95,.84,.62),sr(.88,.74,.52),n); c=mix(c,sand,bare(vG)); float pd=pondD(vG); c=mix(c,sr(.62,.66,.52),1.-smoothstep(-1.4,.1,pd)); diffuseColor.rgb=c;'); };
      const o = new T.Mesh(g, m); o.receiveShadow = true; scene.add(o); }

    // ---------------------------------------------------------------- grass and wild flowers that travel with you
    function patch(count, span, base, vert, colour) {
      const g = new T.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); if (base.attributes.color) g.setAttribute('color', base.attributes.color);
      const a = new Float32Array(count * 4), r = L.rng(count); for (let i = 0; i < count * 4; i++) a[i] = i % 4 < 2 ? r() * span : r(); g.setAttribute('aG', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = count;
      const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: !!base.attributes.color });
      m.onBeforeCompile = s => {
        s.uniforms.uT = U.uT; s.uniforms.uP = U.uP;
        s.vertexShader = 'attribute vec4 aG; uniform float uT; uniform vec2 uP; varying vec3 vC2;\n' + NOISE + L.GLSL + GROUND + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', `const float SP=${span.toFixed(1)}; vec2 q=mod(aG.xy-uP+SP*.5,SP)-SP*.5, w=q+uP; float away=length(q), keep=(1.-smoothstep(SP*.36,SP*.49,away))*step(bare(w),.25)*(1.-smoothstep(94.,104.,length(w))); float an=aG.z*6.283, sA=sin(an), cA=cos(an); vec3 transformed=vec3(0.); vC2=vec3(1.);\n${vert}\n transformed.xz=mat2(cA,-sA,sA,cA)*transformed.xz; transformed*=keep; transformed+=vec3(w.x,landH(w)-.02,w.y); if(keep<.02) transformed=vec3(0.,-50.,0.);`);
        s.fragmentShader = 'varying vec3 vC2;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + colour).replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
      };
      m.customProgramCacheKey = () => 'patch-' + count;
      const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; scene.add(o); return o;
    }
    const tuft = new T.BufferGeometry(); { const P = [], N = [], I = []; for (let i = 0; i < 4; i++) { const b = P.length / 3; [[-1, 0], [1, 0], [-0.75, 0.5], [0.75, 0.5], [0, 1]].forEach(q => { P.push(q[0], q[1], i); N.push(0, 1, 0); }); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); } tuft.setAttribute('position', new T.Float32BufferAttribute(P, 3)); tuft.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); tuft.setIndex(I); }
    const GRASS = 8200, grass = patch(GRASS, 58, tuft, 'float i=position.z, y=position.y, an2=i*1.7, ht=(.17+.2*aG.w)*(.75+.25*sin(i*2.1)); vec2 dr=vec2(cos(an2),sin(an2)); float win=sin(uT*1.6+w.x*.35+w.y*.22)*.05+sin(uT*2.7+w.y*.6)*.025; transformed.xz=dr*(.07+y*y*.13)+vec2(-dr.y,dr.x)*position.x*.026*(1.+aG.w*.6); transformed.y=ht*y; transformed.xz+=win*y*y; vC2=meadow(w)*mix(.86,1.42,y);', 'diffuseColor.rgb=vC2;');
    /** Few points each, because there are thousands: petals, a heart, a stem with a leaf. White parts take the colour. */
    function blossom(tulip) {
      const P = [], C = [], tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(...k); }, W = [1, 1, 1], Y = [1, 0.62, 0.06], G = [0.12, 0.45, 0.1], n = tulip ? 5 : 6, top = 0.3;
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2, q = PI / n, at = (r, y, e) => [sin(a + e) * r, top + y, cos(a + e) * r]; if (tulip) { const lo = at(0.012, -0.03, 0), l = at(0.05, 0.03, -q), r = at(0.05, 0.03, q), t = at(0.055, 0.115, 0); tri(lo, r, l, W); tri(l, r, t, W); } else { const m = at(0.02, 0, 0), l = at(0.075, 0.014, -q * 0.8), r = at(0.075, 0.014, q * 0.8), t = at(0.118, 0.03, 0); tri(m, r, l, W); tri(l, r, t, W); const c1 = at(0.036, 0.016, -q), c2 = at(0.036, 0.016, q); tri([0, top + 0.036, 0], c1, c2, Y); } }
      tri([-0.007, 0, 0], [0.007, 0, 0], [0, top, 0], G); tri([0, 0, -0.007], [0, 0, 0.007], [0, top, 0], G); tri([0, 0.03, 0], [0.07, 0.13, 0.02], [0.02, 0.12, -0.02], G);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(P.filter((_, i) => i % 3 === 0).map((_, i) => i)); return g;
    }
    // Each drift of flowers has its own colour, with others mixed in, so the meadow reads as fields of pink, white, blue and gold.
    const petals = 'float isW=step(.99,color.b); float grow=smoothstep(.30,.42,ns(w*.13+PHASE)); transformed=position*(.85+aG.w*.9)*max(grow,step(.86,aG.w)); float win2=sin(uT*1.7+w.x*.4+w.y*.3)*.14; transformed.x+=win2*position.y; float t=fract(ns(w*.055+PHASE*2.)*2.6+step(.72,fract(aG.z*9.1))*aG.w*3.); vec3 c1=t<.2?sr(1.,.45,.7):t<.36?sr(1.,1.,1.):t<.52?sr(.72,.52,1.):t<.68?sr(.42,.72,1.):t<.84?sr(1.,.8,.22):sr(1.,.42,.38); vC2=mix(vec3(1.),c1,isW);';
    const DAISY = 6500, TULIP = 3400, daisies = patch(DAISY, 62, blossom(false), petals.replace(/PHASE/g, '3.'), 'diffuseColor.rgb*=vC2;'), tulips = patch(TULIP, 62, blossom(true), petals.replace(/PHASE/g, '17.').replace('.85+aG.w*.9', '1.1+aG.w*.9'), 'diffuseColor.rgb*=vC2;');

    // ---------------------------------------------------------------- trees
    const leaf = (l, x, y, z, r, a, b, sq) => l.push(put(ball(r, a, b, 11), x, y, z, [1, sq || 0.9, 1])), trunk = (h, r, c) => K.paint(put(new T.CylinderGeometry(r * 0.72, r * 1.25, h, 9, 1, true), 0, h / 2, 0), c || 0x8a5a3c, 0xa8744e);
    const KIND = [() => { const l = [trunk(2.9, 0.25)]; leaf(l, 0, 4.4, 0, 1.6, 0x3f9e4a, 0x8ad65c); leaf(l, 1.05, 3.6, 0.35, 1.08, 0x3a9647, 0x7acb58); leaf(l, -0.95, 3.75, -0.45, 1.15, 0x3a9647, 0x7acb58); leaf(l, 0.1, 3.55, -1.0, 1.0, 0x378f46, 0x74c556); leaf(l, -0.35, 3.5, 1.02, 0.98, 0x378f46, 0x74c556); return K.merge(l); },
      () => { const l = [trunk(1.5, 0.22, 0x7a4e36)], cone = (y, r, h) => { const g = new T.LatheGeometry([[0, -0.12 * h], [r * 0.8, -0.1 * h], [r, 0], [r * 0.93, 0.08 * h], [r * 0.45, 0.55 * h], [r * 0.12, 0.93 * h], [0, h]].map(p => new T.Vector2(p[0], p[1])), 14); K.paint(g, 0x2f8a55, 0x67c477); l.push(put(g, 0, y, 0)); }; cone(1.3, 1.6, 2.3); cone(2.65, 1.28, 2.0); cone(3.9, 0.92, 1.9); return K.merge(l); },
      () => { const l = [trunk(2.7, 0.2, 0xe9dccb)]; leaf(l, 0, 4.2, 0, 1.38, 0x5db84f, 0xb4e66a, 1.42); leaf(l, 0.55, 3.35, 0.5, 0.82, 0x55b04c, 0xa2dd63); leaf(l, -0.55, 3.45, -0.4, 0.86, 0x55b04c, 0xa2dd63); return K.merge(l); },
      () => { const l = [trunk(2.8, 0.24, 0x7b5140)]; leaf(l, 0, 4.2, 0, 1.5, 0xff8fc0, 0xffd0e4); leaf(l, 1.1, 3.6, 0.2, 1.0, 0xff86ba, 0xffc4dd); leaf(l, -1.0, 3.65, -0.35, 1.08, 0xff86ba, 0xffc4dd); leaf(l, 0, 3.5, 1.0, 0.92, 0xff7fb5, 0xffbcd9); return K.merge(l); }].map(f => f());
    const treeMat = new T.MeshLambertMaterial({ vertexColors: true });
    treeMat.onBeforeCompile = s => {
      s.uniforms.uT = U.uT; s.uniforms.uHole = U.uHole;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z; transformed.x+=sin(uT*1.1+ph)*.035*max(0.,position.y-1.5); transformed.z+=cos(uT*.9+ph)*.025*max(0.,position.y-1.5);\n#endif');
      // leaves between the camera and the rider melt away
      s.fragmentShader = 'uniform vec4 uHole;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float dz=vViewPosition.z; if(dz<uHole.z-1.0){ vec2 sc=(gl_FragCoord.xy-uHole.xy)/uHole.w; float al=max(smoothstep(.16,.42,length(sc)),smoothstep(uHole.z-2.4,uHole.z-1.,dz))*smoothstep(1.2,3.2,dz); if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>al) discard; }');
    };
    const trees = self.trees = L.trees(7), groups = new Map(), M = new T.Matrix4(), Q = new T.Quaternion(), UP = V(0, 1, 0), c = new T.Color();
    trees.forEach(t => { const k = t.kind === 2 && t.tint > (t.wall ? 0.75 : 0.45) ? 3 : t.kind, id = k + '|' + (t.wall ? 1 : 0) + '|' + Math.floor((t.x + 200) / 50) + '|' + Math.floor((t.z + 200) / 50); if (!groups.has(id)) groups.set(id, { k, wall: t.wall, list: [] }); groups.get(id).list.push(t); if (!t.wall) self.solids.push({ x: t.x, z: t.z, r: 0.45 * t.size, top: 6.4 * t.size }); });
    groups.forEach(o => { const m = new T.InstancedMesh(KIND[o.k], treeMat, o.list.length); o.list.forEach((t, i) => { m.setMatrixAt(i, M.compose(V(t.x, L.height(t.x, t.z) - 0.1, t.z), Q.setFromAxisAngle(UP, t.turn), V(t.size, t.size * (0.9 + t.tint * 0.25), t.size))); const q = 0.88 + t.tint * 0.16; m.setColorAt(i, c.setRGB(q, q, q * (0.92 + t.tint * 0.1))); }); m.castShadow = !o.wall; m.computeBoundingSphere(); scene.add(m); });

    // ---------------------------------------------------------------- bushes, stones, little mushrooms
    { const r = L.rng(21), spot = (n, gap, f) => { const l = []; for (let i = 0; l.length < n && i < n * 30; i++) { const a = r() * PI * 2, d = 9 + Math.sqrt(r()) * 88, x = cos(a) * d, z = sin(a) * d; if (L.pathDist(x, z) < gap || L.PONDS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + gap * 0.6) || Object.values(L.SPOTS).some(p => Math.hypot(x - p.x, z - p.z) < p.r)) continue; l.push([x, z]); } return l; };
      const bush = []; leaf(bush, 0, 0.32, 0, 0.55, 0x3f9e4a, 0x7fd05a, 0.8); leaf(bush, 0.45, 0.24, 0.1, 0.4, 0x3a9647, 0x74c556, 0.8); leaf(bush, -0.42, 0.26, -0.08, 0.42, 0x3a9647, 0x74c556, 0.8); for (let i = 0; i < 9; i++) { const a = i * 2.4; bush.push(put(ball(0.055, i % 2 ? 0xff5c8f : 0xffffff, undefined, 6), sin(a) * 0.5, 0.35 + (i % 3) * 0.13, cos(a) * 0.42)); }
      const stone = [put(K.paint(new T.IcosahedronGeometry(0.42, 2), 0xb7bcc9, 0xe6e6ef), 0, 0.12, 0, [1.2, 0.65, 0.9]), put(K.paint(new T.IcosahedronGeometry(0.2, 2), 0xa9afbf, 0xdcdde8), 0.48, 0.05, 0.16, [1, 0.7, 1])];
      const shroom = (x, z, h, col) => [put(K.paint(new T.CylinderGeometry(0.035, 0.05, h, 8), 0xfff6e6), x, h / 2, z), put(K.paint(new T.SphereGeometry(0.12, 12, 6, 0, PI * 2, 0, PI / 2), col), x, h - 0.02, z, [1, 0.85, 1]), put(ball(0.022, 0xffffff, undefined, 6), x + 0.05, h + 0.06, z + 0.05), put(ball(0.022, 0xffffff, undefined, 6), x - 0.05, h + 0.06, z + 0.03), put(ball(0.02, 0xffffff, undefined, 6), x, h + 0.08, z - 0.03)];
      const mat = new T.MeshLambertMaterial({ vertexColors: true });
      [[bush, 110, 4.4, 0.7, 0.9], [stone, 60, 3.4, 0.6, 0.9], [[...shroom(0, 0, 0.26, 0xff5c6f), ...shroom(0.2, 0.1, 0.17, 0xff7f8c)], 90, 3.2, 0.8, 0.9]].forEach(([g, n, gap, lo, va]) => { const l = spot(n, gap).filter(([x, z]) => Math.hypot(x - L.CLEARING.x, z - L.CLEARING.z) > L.CLEARING.r), m = new T.InstancedMesh(K.merge(g), mat, l.length); l.forEach(([x, z], i) => { const s = lo + r() * va; m.setMatrixAt(i, M.compose(V(x, L.height(x, z) - 0.03, z), Q.setFromAxisAngle(UP, r() * 6.28), V(s, s, s))); }); m.castShadow = true; m.frustumCulled = false; scene.add(m); }); }

    // ---------------------------------------------------------------- ponds
    self.ponds = L.PONDS.map(p => {
      const g = new T.CircleGeometry(p.r + 0.7, 48); g.rotateX(-PI / 2); const m = new T.MeshBasicMaterial({ transparent: true, opacity: 0.86 });
      m.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.uniforms.uNight = U.uNight; s.uniforms.uCol = { value: new T.Color(p.color) }; s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position.xz;'); s.fragmentShader = 'uniform float uT,uNight; uniform vec3 uCol; varying vec2 vW;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', `float d=length(vW), an=atan(vW.y,vW.x), ed=.16*sin(an*3.+1.)+.1*sin(an*7.)+.03*sin(uT*1.4+an*5.); vec3 c=uCol; ${p.id === 'rainbow' ? 'float h=fract(an/6.2832+d*.09-uT*.05)*6.; c=pow(clamp(vec3(abs(h-3.)-1.,2.-abs(h-2.),2.-abs(h-4.)),0.,1.)*.62+.38,vec3(1.5));' : ''} vec2 q=vW*1.3; float w=ns(q+vec2(uT*.35,uT*.2))+ns(q*1.9-vec2(uT*.3,-uT*.25)); float l=smoothstep(.035,.0,abs(w-1.))*.55; float rg=smoothstep(.1,0.,abs(fract(d*.42-uT*.16)-.5)-.0)*.16; c=mix(c,vec3(1.),l+rg+smoothstep(${(p.r - 0.55).toFixed(2)},${(p.r + 0.1).toFixed(2)},d+ed)*.5); diffuseColor.a*=1.-smoothstep(${(p.r + 0.12).toFixed(2)},${(p.r + 0.26).toFixed(2)},d+ed); diffuseColor.rgb=c*mix(1.,${p.id === 'lake' ? '.35' : '.7'},uNight);`); };
      m.customProgramCacheKey = () => 'pond-' + p.id;
      const o = new T.Mesh(g, m); o.position.set(p.x, p.water, p.z); o.renderOrder = 1; scene.add(o); return o;
    });

    // ---------------------------------------------------------------- bouncing mushrooms, the apple tree, the castle
    const lamb = new T.MeshLambertMaterial({ vertexColors: true });
    [[L.SPOTS.mushrooms, 0], [L.SPOTS.mushrooms2, 2]].forEach(([p, k]) => { for (let i = 0; i < 5; i++) {
      const a = i / 5 * PI * 2 + 0.4, R = i % 2 ? 3.1 : 2.3, x = p.x + cos(a) * R * 1.2, z = p.z + sin(a) * R * 1.2, h = 0.55 + (i * 0.37 % 1) * 0.5, col = [0xff4f6d, 0xff8a3c, 0xb06bff, 0xff6fb5, 0x3fa9ff][(i + k) % 5], l = [put(K.paint(new T.CylinderGeometry(0.2, 0.3, h, 14), 0xfff3df, 0xffffff), 0, h / 2, 0)], cap = new T.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI * 0.53); l.push(put(K.paint(cap, col, new T.Color(col).lerp(new T.Color(0xffffff), 0.3)), 0, h - 0.08, 0, [0.85, 0.55, 0.85]));
      for (let j = 0; j < 8; j++) { const b = j * 2.4, e = 0.25 + (j % 3) * 0.33; l.push(put(ball(0.1 + (j % 2) * 0.04, 0xffffff, undefined, 8), sin(b) * sin(e) * 0.84, h - 0.08 + cos(e) * 0.55, cos(b) * sin(e) * 0.84, [1, 0.5, 1], cos(b) * e, 0, -sin(b) * e)); }
      const o = new T.Mesh(K.merge(l), lamb); o.position.set(x, L.height(x, z), z); o.castShadow = true; scene.add(o); self.mushrooms.push({ x, z, h: h + 0.45, mesh: o, t: 9 });
    } });
    { const p = L.SPOTS.apple, l = [trunk(2.5, 0.34)]; leaf(l, 0, 4.1, 0, 1.75, 0x3a9647, 0x83d158); leaf(l, 1.35, 3.4, 0.3, 1.2, 0x378f46, 0x74c556); leaf(l, -1.3, 3.5, -0.3, 1.25, 0x378f46, 0x74c556); leaf(l, 0.1, 3.3, 1.25, 1.12, 0x378f46, 0x74c556); leaf(l, 0, 3.4, -1.25, 1.12, 0x378f46, 0x74c556);
      for (let i = 0; i < 20; i++) { const a = i * 2.4, y = 2.75 + (i % 5) * 0.42, R = y < 3.6 ? 2.25 : 1.85; l.push(put(ball(0.17, 0xe8283f, 0xff6a5f, 10), sin(a) * R, y, cos(a) * R)); }
      const o = new T.Mesh(K.merge(l), lamb); o.position.set(p.x, L.height(p.x, p.z) - 0.05, p.z); o.castShadow = true; scene.add(o); self.apple = { x: p.x, z: p.z, mesh: o, t: 9 }; self.solids.push({ x: p.x, z: p.z, r: 0.6, top: 6 }); }
    { const l = [], tower = (x, z, r, h, roof) => { l.push(put(K.paint(new T.CylinderGeometry(r, r * 1.08, h, 18), 0xffe3f0, 0xffffff), x, h / 2, z), put(K.paint(new T.CylinderGeometry(r * 1.2, r * 1.05, r * 0.5, 18), 0xffffff), x, h, z), put(K.paint(new T.ConeGeometry(r * 1.32, r * 2.9, 18), roof, new T.Color(roof).lerp(new T.Color(0xffffff), 0.3)), x, h + r * 1.7, z), put(ball(r * 0.17, 0xffd34d, undefined, 8), x, h + r * 3.2, z)); }; tower(0, 0, 3.6, 19, 0xff7fb5); tower(-7.5, 2, 2.6, 13, 0xa98bff); tower(7.5, 2, 2.6, 14.5, 0x6fc3ff); tower(-3.6, -4, 2, 17, 0x6fc3ff); tower(4, -4, 1.8, 22, 0xa98bff);
      l.push(put(K.paint(new T.BoxGeometry(17, 7, 4), 0xffd9ea, 0xffffff), 0, 3.5, 1)); const lit = []; [[0, 12, 0, 3.55], [0, 7.6, 0, 3.6], [-7.5, 8, 2, 2.6], [7.5, 9, 2, 2.6], [4, 17.5, -4, 1.7]].forEach(([x, y, z, r]) => { const h = new T.Shape(); h.moveTo(-0.7, -1); h.lineTo(0.7, -1); h.lineTo(0.7, 0.5); h.absarc(0, 0.5, 0.7, 0, PI, false); lit.push(put(K.paint(new T.ShapeGeometry(h), 0xffffff), x, y, z + r + 0.12)); }); { const h = new T.Shape(); h.moveTo(-1.6, 0); h.lineTo(1.6, 0); h.lineTo(1.6, 2.6); h.absarc(0, 2.6, 1.6, 0, PI, false); l.push(put(K.paint(new T.ShapeGeometry(h), 0xb0689a), 0, 0, 3.75)); }
      const x = 40, z = 112, grp = new T.Group(), win = new T.MeshBasicMaterial({ color: 0x8fb8e8 }); grp.add(new T.Mesh(K.merge(l), lamb), new T.Mesh(K.merge(lit), win)); grp.position.set(x, L.height(x, z) - 1.5, z); grp.rotation.y = Math.atan2(-x, -z); grp.scale.setScalar(1.12); scene.add(grp); self.windows = win; }

    // ---------------------------------------------------------------- sky, sun, moon, clouds, rainbow
    const sky = new T.Group(); scene.add(sky);
    const dome = new T.Mesh(new T.SphereGeometry(400, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uNight: U.uNight, uT: U.uT }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 vD; uniform float uNight,uT;\n' + NOISE + 'void main(){ vec3 d=normalize(vD); float h=clamp(d.y,0.,1.); vec3 day=mix(sr(.83,.945,.88),sr(.99,.93,.95),smoothstep(0.,.07,h)); day=mix(day,sr(.55,.83,1.),smoothstep(.05,.42,h)); vec3 nt=mix(sr(.18,.185,.42),sr(.42,.31,.66),smoothstep(0.,.08,h)); nt=mix(nt,sr(.13,.13,.36),smoothstep(.06,.5,h)); vec2 s=vec2(atan(d.z,d.x)*38.,asin(d.y)*38.); vec2 id=floor(s); float r=hs(id); vec2 o=vec2(hs(id+7.),hs(id+13.))*.6+.2; float st=step(.9,r)*smoothstep(.12,0.,length(fract(s)-o))*(.55+.45*sin(uT*2.+r*90.)); vec3 c=mix(day,nt+st*smoothstep(.02,.12,h),uNight); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); dome.renderOrder = -10; dome.frustumCulled = false; sky.add(dome);
    const faceOf = UF.skyFace;
    const disc = moon => { const m = new T.Mesh(new T.PlaneGeometry(56, 56), new T.MeshBasicMaterial({ map: faceOf(moon), transparent: true, depthWrite: false, fog: false })); m.renderOrder = -8; sky.add(m); return m; }, sunM = disc(false), moonM = disc(true);
    const cloudMat = new T.MeshBasicMaterial({ vertexColors: true, fog: false }), clouds = []; { const r = L.rng(4); for (let i = 0; i < 10; i++) { const l = [], n = 5 + Math.floor(r() * 3); for (let j = 0; j < n; j++) { const u = j / (n - 1) * 2 - 1, q = 5.2 * (1 - u * u * 0.6) * (0.8 + r() * 0.4); l.push(put(ball(q, 0xf3e6f7, 0xffffff, 14), u * 13, q * 0.35, r() * 3 - 1.5, [1.15, 0.8, 0.8])); } const m = new T.Mesh(K.merge(l), cloudMat); m.renderOrder = -6; m.userData = { a: i / 10 * PI * 2 + r() * 0.4, y: 62 + r() * 75, d: 270 + r() * 40 }; m.scale.setScalar(0.9 + r() * 0.7); clouds.push(m); sky.add(m); } }
    // One rainbow is always in the sky. Every star paints one stripe of a second, bigger one above it.
    const bow = { on: new Float32Array(7), goal: new Float32Array(7), all: { value: 0 } }; self.bow = bow;
    const stripes = L.RAINBOW.map((h, i) => { const q = new T.Color(h), v = `vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})`; return i < 6 ? `i==${i}?${v}:` : v; }).join('');
    const arch = (r0, r1, on, base) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 90, 1, 0, PI), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uOn: { value: on }, uAll: bow.all, uT: U.uT, uNight: U.uNight }, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vQ; uniform float uOn[7],uAll,uT,uNight; void main(){ float k=(${r1.toFixed(1)}-length(vQ))/${(r1 - r0).toFixed(1)}*7.; int i=int(clamp(floor(k),0.,6.)); vec3 c=${stripes}, c2=c; if(fract(k)>.86&&i<6){ i=i+1; c2=${stripes}; i=i-1; } c=mix(c,c2,smoothstep(.86,1.,fract(k))*.5); float o=0.; for(int j=0;j<7;j++) if(j==i) o=uOn[j]; float e=smoothstep(0.,.35,k)*smoothstep(7.,6.65,k), sh=pow(max(0.,sin(atan(vQ.y,vQ.x)*3.-uT*2.)),12.)*uAll; gl_FragColor=vec4(mix(c,vec3(1.),sh*.5),${base.toFixed(2)}*o*(1.-.2*uNight)*e);\n#include <colorspace_fragment>\n}` })); m.renderOrder = -7; m.position.set(0, -10, 255); m.rotation.y = PI; sky.add(m); return m; };
    arch(47, 62, new Float32Array(7).fill(1), 0.82); arch(67, 78, bow.on, 0.78);

    // ---------------------------------------------------------------- fireflies
    const FF = 110, fp = new Float32Array(FF * 3); { const r = L.rng(8); for (let i = 0; i < FF * 3; i++) fp[i] = r(); } const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
    const flies = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uP: U.uP, uNight: U.uNight, uH: { value: 800 } }, vertexShader: 'uniform float uT,uNight,uH; uniform vec2 uP; varying float vA;\n' + L.GLSL + 'void main(){ vec3 r=position; vec2 w=r.xy*44.+vec2(sin(uT*.31+r.z*40.),cos(uT*.27+r.x*50.))*2.2; vec2 q=mod(w-uP+22.,44.)-22.; w=q+uP; vec4 m=viewMatrix*vec4(w.x,landH(w)+.5+r.z*2.6+sin(uT*.8+r.x*60.)*.35,w.y,1.); vA=uNight*pow(.5+.5*sin(uT*(1.2+r.z)+r.y*80.),2.)*(1.-smoothstep(16.,22.,length(q))); gl_Position=projectionMatrix*m; gl_PointSize=.42*uH/-m.z; }', fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=(pow(max(0.,1.-d),2.5)+smoothstep(.22,.1,d))*vA; gl_FragColor=vec4(vec3(1.,.85,.35)*a,a); }' })); flies.frustumCulled = false; flies.renderOrder = 4; scene.add(flies);
    self.resize = (h, fov) => { flies.material.uniforms.uH.value = h / (2 * Math.tan(fov * PI / 360)); };

    // ---------------------------------------------------------------- each moment
    self.setNight = n => { want = n ? 1 : 0; }; self.isNight = () => want > 0.5;
    self.boing = i => { self.mushrooms[i].t = 0; }; self.shake = () => { self.apple.t = 0; };
    self.setQuality = q => { grass.geometry.instanceCount = q > 1 ? GRASS : q > 0 ? 5200 : 2600; daisies.geometry.instanceCount = q > 1 ? DAISY : q > 0 ? 4600 : 3000; tulips.geometry.instanceCount = q > 1 ? TULIP : q > 0 ? 2300 : 1500; sun.castShadow = q > 0; };
    const dirD = V(-0.45, 0.78, -0.42).normalize(), tmp = V(0, 0, 0), white = new T.Color(1, 1, 1), nightCloud = new T.Color(0x6d64ad);
    self.update = (dt, x, z, hole) => {
      const n = self.night = L.damp(self.night, want, 1.6, dt); U.uNight.value = n; U.uP.value.set(x, z); if (hole) U.uHole.value.copy(hole);
      fog.color.copy(DAYF).lerp(NIGHTF, n); hemi.color.copy(hd).lerp(hn, n); hemi.groundColor.copy(gd).lerp(gn, n); hemi.intensity = lerp(2.0, 1.55, n); sun.color.copy(sd).lerp(sn, n); sun.intensity = lerp(2.1, 1.25, n);
      const s = 48 / 1536, sx = Math.round(x / s) * s, sz = Math.round(z / s) * s, y = Math.round(L.height(x, z) / s) * s; sun.target.position.set(sx, y, sz); sun.position.set(sx, y, sz).addScaledVector(dirD, 50);
      sky.position.set(x, 0, z); const up = L.smooth(0, 1, n);
      sunM.position.set(sin(-0.37) * 250, lerp(42, -70, up), cos(-0.37) * 250); sunM.lookAt(tmp.set(x, 2, z)); moonM.position.set(sin(-0.37) * 250, lerp(-70, 42, up), cos(-0.37) * 250); moonM.lookAt(tmp);
      cloudMat.color.copy(white).lerp(nightCloud, n); clouds.forEach(q => { const u = q.userData, a = u.a + K.time.value * 0.004; q.position.set(sin(a) * u.d, u.y, cos(a) * u.d); q.lookAt(x, u.y, z); }); self.windows.color.setHex(0x8fb8e8).lerp(new T.Color(0xffdf7a), n);
      let all = 1; for (let i = 0; i < 7; i++) { bow.on[i] = L.damp(bow.on[i], bow.goal[i], 1.6, dt); all = Math.min(all, bow.goal[i]); } bow.all.value = L.damp(bow.all.value, all, 2, dt);
      self.mushrooms.forEach(m => { m.t += dt; const q = Math.exp(-m.t * 4) * sin(m.t * 22) * 0.4; m.mesh.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); }); { const a = self.apple; a.t += dt; a.mesh.rotation.z = Math.exp(-a.t * 3) * sin(a.t * 26) * 0.06; }
    };
    return self;
  };
})();
