/* Unicorn Forest: the designer. Every choice is a picture of her own unicorn. */
(function () {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, K = UF.kit, D = L.PARTS;
  if (!T) return;
  const ICON = {
    body: '<svg viewBox="0 0 64 64"><path d="M32 6c10 14 18 23 18 34a18 18 0 0 1-36 0C14 29 22 20 32 6z" fill="#ff8fc0" stroke="#e0559a" stroke-width="3.5"/><path d="M23 39c0 6 3 10 8 11" stroke="#fff" stroke-width="4.5" stroke-linecap="round" fill="none"/></svg>',
    hair: '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-width="8"><path d="M14 10c16 6 2 20 10 30 4 6 2 12-3 15" stroke="#ff5c9d"/><path d="M29 9c16 7 2 21 10 31 4 6 2 12-3 15" stroke="#ffc42e"/><path d="M44 9c14 7 2 21 9 31 3 6 1 12-3 15" stroke="#46a8ff"/></svg>',
    horn: '<svg viewBox="0 0 64 64"><path d="M34 4 47 54c-8 6-22 6-30 0z" fill="#ffcf3f" stroke="#e39c12" stroke-width="3.5" stroke-linejoin="round"/><path d="m29 23 12 5M25 35l19 6M21 46l24 6" stroke="#e39c12" stroke-width="4" stroke-linecap="round"/></svg>',
    pattern: '<svg viewBox="0 0 64 64"><path d="M22 34C4 22 10 8 22 16c12-8 18 6 0 18z" fill="#ff5c9d"/><path d="m46 8 3.500 7.500 8 1-6 5.500 1.500 8-7-4-7 4 1.500-8-6-5.500 8-1z" fill="#ffc42e"/><circle cx="22" cy="49" r="8" fill="#46a8ff"/><path d="M47 57c-13-9-9-19 0-13 9-6 13 4 0 13z" fill="#a86bff"/></svg>'.replace(/\.500/g, '.5'),
    dress: '<svg viewBox="0 0 64 64"><path d="m8 18 12 12L32 10l12 20 12-12-5 34H13z" fill="#ffcf3f" stroke="#e39c12" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="41" r="5" fill="#ff5c9d"/><circle cx="19" cy="42" r="3.500" fill="#46a8ff"/><circle cx="45" cy="42" r="3.500" fill="#4fc46a"/></svg>'.replace(/\.500/g, '.5'),
    kid: '<svg viewBox="0 0 64 64"><circle cx="8.500" cy="31" r="7" fill="#8a5a3c"/><circle cx="55.500" cy="31" r="7" fill="#8a5a3c"/><circle cx="32" cy="34" r="21" fill="#ffd9bd"/><path d="M10 32C10 6 54 6 54 32c-8-2-13-6-16-11-6 7-17 11-28 11z" fill="#8a5a3c"/><circle cx="24" cy="38" r="3.500" fill="#3d2a3c"/><circle cx="40" cy="38" r="3.500" fill="#3d2a3c"/><path d="M26 46c3 4 9 4 12 0" stroke="#c4526a" stroke-width="3.500" stroke-linecap="round" fill="none"/></svg>'.replace(/\.500/g, '.5')
  };
  const TABS = [['body', ['body', 'shape']], ['hair', ['hair', 'style']], ['horn', ['horn']], ['pattern', ['pattern']], ['dress', ['hat', 'wings']], ['kid', ['kid']]];
  // where the little camera stands for each kind of picture: angle, height, distance, what it looks at (in head, body or whole)
  const LOOK = { shape: [0.95, 0.25, 6.0, 'all'], style: [1.35, 0.35, 3.9, 'mane'], horn: [0.6, 0.25, 2.7, 'head'], pattern: [1.45, 0.2, 4.0, 'body'], hat: [0.5, 0.2, 2.6, 'head'], wings: [2.3, 0.55, 6.0, 'all'], kid: [0.35, 0.1, 3.1, 'kid'], ride: [0.8, 0.2, 6.4, 'ride'], off: [0.4, 0.1, 3.4, 'kid'] };

  /** api: renderer, el (id → element), sound, onChange(design, part), onDone(), onTab(name) */
  UF.Studio = function (api) {
    const self = { tab: 'body' }, el = api.el, SIZE = 192, lut = new Uint8ClampedArray(4096), queue = [];
    for (let i = 0; i < 4096; i++) { const c = i / 4095; lut[i] = Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); }
    let design = null, rt = null, scene, cam, uni, kid, buf;

    // ---------------------------------------------------------------- little pictures
    function room() {
      rt = new T.WebGLRenderTarget(SIZE, SIZE, { samples: 4, type: T.UnsignedByteType }); buf = new Uint8Array(SIZE * SIZE * 4); scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, 0.1, 50);
      scene.add(new T.HemisphereLight(0xffffff, 0xe6dcf2, 2.3)); const d = new T.DirectionalLight(0xfff4e0, 1.9); d.position.set(3, 5, 5); scene.add(d); uni = new api.Companion(L.DEFAULT, { saddle: false }); kid = new UF.Kid(0); scene.add(uni.group, kid.group);
    }
    function snap(canvas) {
      const R = api.renderer, old = R.getRenderTarget(), a = R.getClearAlpha(), c = new T.Color(); R.getClearColor(c); const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, buf); R.setRenderTarget(old); R.setClearColor(c, a); R.shadowMap.enabled = sh;
      const g = canvas.getContext('2d'), im = g.createImageData(SIZE, SIZE), o = im.data;
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const s = ((SIZE - 1 - y) * SIZE + x) * 4, t = (y * SIZE + x) * 4, al = buf[s + 3]; if (!al) continue; for (let k = 0; k < 3; k++) o[t + k] = lut[Math.min(4095, Math.round(buf[s + k] / al * 4095))]; o[t + 3] = al; }
      g.putImageData(im, 0, 0);
    }
    /** Draw one picture. part: which kind. d: the design in it. */
    function draw(canvas, part, d) {
      if (!rt) room(); const [a, up, dist, what] = LOOK[part], wantKid = what === 'kid' || what === 'ride'; uni.group.visible = what !== 'kid'; kid.group.visible = wantKid;
      let at, q = 1;
      if (what !== 'kid') { uni.setDesign(d); for (let i = 0; i < 3; i++) uni.update(0.3, { speed: 0, look: { x: 0, y: 0 }, fly: part === 'wings' }); uni.smile(part === 'ride' ? 1 : 0); const s = uni.spec, C = s.C; q = s.hs; at = what === 'head' ? [0, C[1] + 0.17 * q, C[2] + 0.06] : what === 'mane' ? [0, C[1] - 0.25, C[2] - 0.42] : what === 'body' ? [0, s.H + 0.03, 0] : [0, (s.tall + 0.1) * (what === 'ride' ? 0.6 : 0.5), 0.08]; q = part === 'shape' ? 1 : s.tall / 2.3; }
      else at = [0, 0.62, 0];
      if (wantKid) { kid.setLook(d.kid); if (what === 'ride') { const s = uni.seat(); s.bone.add(kid.group); kid.group.position.set(0, s.y, s.z); } else { scene.add(kid.group); kid.group.position.set(0, 0, 0); } for (let i = 0; i < 12; i++) kid.update(0.1, { ride: what === 'ride' }); }
      const wide = api.Companion === UF.Dragon && (part === 'shape' || part === 'wings');
      const r = dist * q * (wide ? 1.25 : 1); cam.position.set(at[0] + Math.sin(a) * r, at[1] + up * r * 0.6, at[2] + Math.cos(a) * r); cam.lookAt(at[0], at[1], at[2]); snap(canvas);
      if (what === 'ride') scene.add(kid.group);
    }
    self.picture = (canvas, part, d) => queue.push([canvas, part, Object.assign({}, d)]);
    self.food = (canvas, name) => { if (!rt) room(); const f = UF.food(name); uni.group.visible = kid.group.visible = false; scene.add(f); f.rotation.set(0.25, -0.35, name === 'carrot' ? 0.5 : name === 'lolly' ? 0.2 : 0); cam.position.set(0, 0.25, 1.35); cam.lookAt(0, name === 'lolly' ? -0.03 : 0.035, 0); snap(canvas); scene.remove(f); };
    /** At most one picture for each frame, so that nothing stutters. */
    self.update = () => { const q = queue.shift(); if (q) draw(q[0], q[1], q[2]); };
    self.waiting = () => queue.length;

    // ---------------------------------------------------------------- the panel
    const swatch = cols => cols.length === 1 ? cols[0] : cols.length === 2 ? `linear-gradient(135deg, ${cols[0]} 35%, ${cols[1]})` : `conic-gradient(from 200deg, ${cols.concat(cols[0]).join(',')})`;
    function mark() { el.picks.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(design[b.dataset.part] === +b.dataset.i))); }
    function pictures() { queue.length = 0; el.picks.querySelectorAll('.pic').forEach(b => { const d = Object.assign({}, design); d[b.dataset.part] = +b.dataset.i; if (b.dataset.part !== 'wings' && b.dataset.part !== 'shape') d.wings = 0; if (b.dataset.part === 'horn') d.hat = 0; queue.push([b.firstChild, b.dataset.part, d]); }); }
    self.open = (d, tab) => {
      design = Object.assign({}, d); self.tab = tab || 'body'; el.studio.hidden = false; build();
    };
    self.close = () => { el.studio.hidden = true; queue.length = 0; };
    self.set = d => { design = Object.assign({}, d); mark(); pictures(); };
    function fit() { // the biggest pictures that fit the panel
      const panel = el.picks, gap = parseFloat(getComputedStyle(panel).gap);
      // CSS uses the same gap between buttons, between rows and for the panel padding.
      const width = panel.clientWidth - 2 * gap - 1, height = panel.clientHeight - 2 * gap - 1;
      if (width <= 0 || height <= 0) return;
      const parts = TABS.find(t => t[0] === self.tab)[1];
      const dots = parts[0] === 'body' || parts[0] === 'hair' ? L.count(parts[0]) : 0;
      const counts = parts.slice(dots ? 1 : 0).map(L.count);
      function rowHeight(count, size) {
        const columns = Math.floor((width + gap) / (size + gap));
        return columns ? Math.ceil(count / columns) * (size + gap) - gap : Infinity;
      }
      let best = -1, dot = 24, pic = 24;
      for (let d = dots ? 96 : 0; d >= (dots ? 24 : 0); d -= 2) {
        const space = height - (dots ? rowHeight(dots, d) : 0) - gap * (parts.length - 1);
        if (space < 24) continue;
        for (let p = 230; p >= 24; p -= 2) {
          if (counts.reduce((sum, n) => sum + rowHeight(n, p), 0) > space) continue;
          // Prefer a usable minimum for every choice before enlarging the pictures.
          const score = Math.min(d || p, p, 72) * 5 + d + p;
          if (score > best) { best = score; dot = d; pic = p; }
          break;
        }
      }
      panel.style.setProperty('--dot', dot + 'px');
      panel.style.setProperty('--pic', pic + 'px');
    }
    self.fit = fit;
    function build() {
      el.tabs.textContent = ''; TABS.forEach(([name]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = ICON[name]; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', name); b.setAttribute('aria-selected', String(name === self.tab)); b.dataset.tab = name; el.tabs.append(b); });
      el.picks.textContent = ''; TABS.find(t => t[0] === self.tab)[1].forEach(part => { const row = document.createElement('div'); row.className = 'row'; for (let i = 0; i < L.count(part); i++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.part = part; b.dataset.i = i; b.setAttribute('aria-label', part + ' ' + (i + 1)); if (part === 'body' || part === 'hair') { b.className = 'dot'; b.style.background = swatch(part === 'hair' ? D.hair[i] : D.body[i] === 'rainbow' ? D.hair[8] : [D.body[i]]); } else { b.className = 'pic'; const c = document.createElement('canvas'); c.width = c.height = SIZE; b.append(c); } row.append(b); } el.picks.append(row); });
      fit(); mark(); pictures(); api.onTab(self.tab);
    }
    // Answer on touch, not on release: small fingers rest on the glass.
    el.tabs.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || b.dataset.tab === self.tab) return; api.sound.wake(); api.sound.play('tick'); self.tab = b.dataset.tab; build(); });
    el.picks.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; api.sound.wake(); const p = b.dataset.part, v = +b.dataset.i, same = design[p] === v; design[p] = v; mark(); if (p === 'body' || p === 'hair') pictures(); api.onChange(Object.assign({}, design), p, same); });
    el.studio.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest('#tabs button, #picks button'); if (b) { e.preventDefault(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } });
    return self;
  };
})();
