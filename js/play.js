/* Unicorn Forest: the game. One finger, no reading, nothing to lose. */
window.UF.startGame = function (player) {
  'use strict';
  const UF = window.UF, L = UF.logic, T = window.THREE, $ = id => document.getElementById(id), game = $('game');
  const fail = () => { $('problem').hidden = false; };
  if (!T) { fail(); return; }
  const K = UF.kit, V = K.V, PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = L.clamp, lerp = L.lerp, damp = L.damp, KD = UF.KIND, RB = L.RAINBOW;

  // ---------------------------------------------------------------- what is remembered
  const profile = L.PLAYERS[player], dragon = player === 'boy';
  const Companion = dragon ? UF.Dragon : UF.Unicorn;
  const voice = dragon ? 'snort' : 'whinny', babyVoice = dragon ? 'squeak' : 'foal';
  const KEY = profile.key; let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { /* private mode */ }
  const save = L.readSave(raw, player);
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode: play on without */ } };
  let design = save.design || Object.assign({}, profile.design);

  // ---------------------------------------------------------------- the stage
  const canvas = $('view'); let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail(); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 700), sound = new UF.Audio(), fx = new UF.Fx(scene), forest = new UF.Forest(scene), friends = new UF.Friends(scene, fx, sound);
  const dinosaurs = dragon ? new UF.Dinosaurs(scene, fx, sound) : null;
  const uni = new Companion(design), kid = new UF.Kid(design.kid); scene.add(uni.group, kid.group); uni.group.rotation.order = kid.group.rotation.order = 'YXZ';
  sound.muted = save.mute; game.classList.toggle('mute', save.mute);

  const mover = (group, r) => ({ group, r, x: 0, z: 0, y: 0, yaw: 0, sp: 0, vy: 0, air: false, turn: 0, slope: 0 });
  const U = mover(uni.group, 0.62), C = mover(kid.group, 0.3); U.x = 1.7; U.z = 0.5; U.yaw = -0.7; C.x = -0.6;
  let mode = 'title', riding = false, flying = false, soft = false, mount = null, wish = null, clock = 0, idle = 0, everTapped = !!save.design, everRode = false, tab = 'body', spin = 0.6;
  const mind = { mode: 'idle', t: 2, x: 0, z: 0 }, power = { carrot: 0, cupcake: 0, melon: 0, lolly: 0 }, foals = [], apples = [];
  const lead = () => riding ? U : C;

  // ---------------------------------------------------------------- size and quality
  let W = 1, H = 1, ratio = Math.min(window.devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.6 : 2), level = 2, slow = 0, frames = 0, strikes = 0;
  function size() {
    W = game.clientWidth || innerWidth; H = game.clientHeight || innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); cam.aspect = W / H; cam.fov = W <= H ? 62 : 50; cam.updateProjectionMatrix(); fx.resize(H * ratio, cam.fov); forest.resize(H * ratio, cam.fov); weather.resize(H * ratio, cam.fov); clearing.resize(W, H, ratio); view(); if (mode === 'studio') studio.fit();
  }
  /** While she designs, the unicorn moves into the free part of the screen. */
  let studioDistance = 6.1;
  function view() {
    if (mode === 'title') { cam.clearViewOffset(); return; }
    if (mode === 'play' || mode === 'toy') { cam.setViewOffset(W, H, W > H ? W * 0.05 : 0, 0, W, H); return; }
    // Match the CSS orientation, including a square viewport and compact controls.
    const panel = $('studio');
    studioDistance = W > H ? Math.max(6.1, 3.4 * H / (W - panel.offsetWidth)) : 6.4;
    cam.setViewOffset(W, H, W > H ? panel.offsetWidth / 2 : 0, W > H ? 0 : panel.offsetHeight / 2, W, H);
  }
  function pace(dt) { // if the tablet is struggling, draw less before it stutters
    if (dt > 0.2 || document.hidden || (mode !== 'play' && mode !== 'toy') || studio.waiting()) return; slow += dt; if (++frames < 70) return; const ms = slow / frames * 1000; slow = frames = 0;
    strikes = ms > 25 ? strikes + 1 : 0; // twice in a row, so that one hiccup changes nothing
    if (strikes > 1) { strikes = 0; if (ratio > 1.3) ratio = Math.max(1.25, ratio * 0.8); else if (level > 0) { level--; forest.setQuality(level); } else if (ratio > 0.8) ratio = Math.max(0.75, ratio * 0.85); else return; size(); }
  }

  // ---------------------------------------------------------------- picture buttons
  const studio = new UF.Studio({ renderer, Companion, el: { studio: $('studio'), tabs: $('tabs'), picks: $('picks') }, sound,
    onChange: (d, part, same) => { dress(d); sound.play('pop'); const h = uni.headAt(V(0, 0, 0)); if (part === 'kid') { kid.wave(1.2); return; } fx.puff(KD.star, h.x, h.y - 0.3, h.z, { n: same ? 6 : 16, color: part === 'hair' ? L.PARTS.hair[d.hair] : RB, size: 0.24, spread: 1.7, up: 0.8, life: 0.9, spin: 5 }); uni.play(same ? 'twirl' : part === 'shape' ? 'hop' : part === 'style' || part === 'hat' ? 'shake' : 'nod'); uni.smile(0.9); },
    onTab: t => { tab = t; seat(t === 'kid'); } });
  function buttons() { studio.picture($('rideBtn').firstElementChild, 'ride', design); studio.picture($('offBtn').firstElementChild, 'off', design); }
  L.RAINBOW.forEach(c => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); s.innerHTML = '<path d="m20 3 5 11 12 1.500-9 8 2.500 12L20 29.500 9.500 35.500l2.500-12-9-8L15 14z"/>'.replace(/\.500/g, '.5'); $('stars').append(s); });
  L.FOODS.forEach(n => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.className = 'round big'; b.setAttribute('aria-label', n); c.width = c.height = 192; b.append(c); b.dataset.food = n; $('tray').append(b); studio.food(c, n); }); studio.food($('feedBtn').firstElementChild, 'apple');

  // ---------------------------------------------------------------- the family clearing: a toy of its own, and the castle
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, weather = new UF.Weather({ scene, forest, fx, sound, dragon, reduced: calm }), coat = new UF.Coat(uni, 'mud'); let mud = 0, winter = false, gleam = 0;
  const WEATHER = ['<g stroke="#ffb01f" stroke-width="5" stroke-linecap="round"><path d="M32 5v7M32 52v7M5 32h7M52 32h7M13 13l5 5M46 46l5 5M13 51l5-5M46 18l5-5"/></g><circle cx="32" cy="32" r="14" fill="#ffc93a"/>', '<path d="M18 38a11 11 0 0 1 1-22 15 15 0 0 1 28 3 10 10 0 0 1 0 19z" fill="#a9b9d8" stroke="#7f92ba" stroke-width="3"/><g stroke="#3f9bff" stroke-width="5" stroke-linecap="round"><path d="m21 45-3 8M33 45l-3 11M45 45l-3 8"/></g>', '<g stroke="#5fb4ff" stroke-width="5" stroke-linecap="round"><path d="M32 6v52M9.5 19l45 26M54.5 19l-45 26"/><path d="m25 11 7 7 7-7M25 53l7-7 7 7M10 28l9-3-2-9M54 36l-9 3 2 9M47 16l-2 9 9 3M17 48l2-9-9-3" stroke-width="4" fill="none"/></g>'];
  let turned = false; function turnWeather() { turned = true; $('weatherBtn').classList.remove('call-me'); weather.set(weather.next()); const k = weather.next(); $('weatherBtn').innerHTML = '<svg viewBox="0 0 64 64">' + WEATHER[k] + '</svg>'; $('weatherBtn').setAttribute('aria-label', ['Sunshine', 'Rain', 'Snow'][k]); sound.play(['sun', 'splash', 'moon'][weather.kind]); }
  $('weatherBtn').innerHTML = '<svg viewBox="0 0 64 64">' + WEATHER[1] + '</svg>';
  const muddy = v => { mud = Math.min(1, mud + v); coat.level(mud); kid.mud(mud); if (mud > 0.3) $('bathBtn').classList.add('call-me'); };
  let treat = null, rode = false, toyKind = 'make';
  const night = n => { forest.setNight(n); sound.night(n); sound.play(n ? 'moon' : 'sun'); game.classList.toggle('night', n); };
  const clearing = new UF.Clearing({ scene, forest, sound, dragon, save, keep, reduced: calm, coat, washed: () => { mud = 0; kid.mud(0); gleam = 60; }, family: () => [uni, ...foals.map(f => f.b)], design: () => design, setNight: night, isNight: forest.isNight, food: studio.food,
    treat: v => { if (v === null) treat = null; return treat; } });
  const canVisit = () => mode === 'play' && !mount && !party && !flying && !U.air && !ride;
  function visit(kind) {
    if (!canVisit()) return; toyKind = kind === 'bath' ? 'bath' : 'make'; closeTray(); hint(false); goal = press = null; wish = null; clearing.poke(); sound.play('magic');
    wipe(() => {
      if (mode !== 'play' || mount || party) return; goal = press = null; wish = null; if (meal) { scene.remove(meal.m); meal = null; } power.cupcake = 0; uni.size = 1; if (uni.wingKind !== design.wings) uni.setWings(design.wings); flying = soft = false; $('flyBtn').classList.remove('lit');
      for (const e of [U, C]) { e.y = L.height(e.x, e.z); e.air = false; e.vy = e.sp = 0; } rode = riding; seat(true); kid.wear(null); mode = 'toy'; classes(); clearing.enter(toyKind);
    });
  }
  function comeBack() { // from the castle to the toy, from the toy to the forest
    if (mode !== 'toy') return; sound.play('pop'); if (clearing.inCastle()) { wipe(clearing.fromCastle); return; }
    wipe(() => { if (mode !== 'toy') return; clearing.leave(); if (toyKind === 'bath') { mud = coat.total(); kid.mud(mud); $('bathBtn').classList.toggle('call-me', mud > 0.3); } mode = 'play'; press = goal = null; riding = rode; seat(rode); mind.mode = 'stay'; mind.t = 3; idle = 0; view(); place(U); if (!rode) place(C); classes(); setCam(1); });
  }

  // ---------------------------------------------------------------- putting on the design, getting on and off
  function sit() { const s = uni.seat(); s.bone.add(kid.group); const k = 1 / uni.size; kid.group.position.set(0, s.y, s.z); kid.group.rotation.set(0, 0, 0); kid.group.scale.setScalar(k); }
  function seat(on) { if (on) sit(); else { scene.add(kid.group); kid.group.scale.setScalar(1); } kid.group.visible = on || mode !== 'studio'; kidOn = on; }
  let kidOn = false;
  uni.onRebuild = () => { if (kidOn) sit(); coat.attach(); uni.scarf(winter); };
  function dress(d) { const k = d.kid !== design.kid; design = Object.assign({}, d); uni.setDesign(design); if (k) kid.setLook(design.kid); if (power.lolly <= 0 && uni.wingKind !== design.wings) uni.setWings(design.wings); if (flying && !design.wings) uni.setWings(2); }
  const remember = () => { save.design = Object.assign({}, design); keep(); };
  const place = o => { o.group.position.set(o.x, o.y, o.z); o.group.rotation.set(o.slope, o.yaw, 0); };

  function getOn() {
    if (riding || mount || ride) return; const d = Math.hypot(U.x - C.x, U.z - C.z); closeTray();
    if (d > 2.7 || U.air) { wish = { what: 'ride' }; mind.mode = 'come'; sound.play('bell'); kid.wave(1); return; }
    wish = null; mind.mode = 'stay'; goal = null; mount = { t: 0, x: C.x, y: C.y, z: C.z }; sound.play('jump');
  }
  function mounted() { mount = null; riding = true; everRode = true; U.sp = 0; seat(true); classes(); uni.play('hop'); sound.play(voice); hearts(8); $('rideBtn').classList.remove('call-me'); }
  function getOff() {
    if (!riding || ride) return; if (flying || U.air) { fly(false); wish = { what: 'off' }; return; }
    riding = false; wish = null; goal = null; C.yaw = U.yaw; const s = U.yaw + PI / 2, r = 1.15 * uni.size; C.x = U.x + sin(s) * r; C.z = U.z + cos(s) * r; C.y = U.y + 1; C.vy = 0; C.air = true; C.sp = 0; C.slope = 0; seat(false); classes(); mind.mode = 'stay'; mind.t = 3; sound.play('pop'); closeTray();
  }
  function fly(on) {
    if (!riding || on === flying || ride) return; flying = on; $('flyBtn').classList.toggle('lit', on);
    if (on) { wish = null; soft = true; U.air = true; U.vy = 3.5; if (!design.wings) { uni.setWings(2); burst(U, 26); } sound.play('magic'); uni.smile(1.5); } else sound.play('shrink');
  }
  function jump() { if (!riding || ride) return; if (flying) { U.vy += 4; uni.play('twirl'); sound.play('magic'); burst(U, 14); return; } if (U.air) { if (!uni.acting()) { uni.play('twirl'); sound.play('star'); burst(U, 12); } return; } U.vy = 6.4; U.air = true; sound.play('jump'); fx.puff(KD.star, U.x, U.y + 0.3, U.z, { n: 8, color: RB, size: 0.22, spread: 1.6, up: 1, spin: 5 }); }
  function call() { if (riding || ride) return; kid.wave(1.8); sound.play('bell'); fx.puff(KD.note, C.x, C.y + 1.4, C.z, { n: 4, color: [0xffc42e, 0xff7fb5], size: 0.34, up: 1.2, spread: 0.7, life: 1.4 }); mind.mode = 'come'; if (!wish) wish = { what: 'greet' }; foals.forEach(f => { f.come = 6; }); }
  const hearts = (n, o) => { const h = (o || uni).headAt(V(0, 0, 0)); fx.puff(KD.heart, h.x, h.y + 0.35, h.z, { n, color: [0xff4f8f, 0xff8fc0, 0xff6f9f], size: 0.34, up: 1.6, spread: 1, life: 1.5 }); };
  const burst = (o, n) => fx.puff(KD.star, o.x, o.y + 1.1, o.z, { n, color: RB, size: 0.3, spread: 3, up: 1.4, life: 1.1, wide: 0.5, spin: 6 });
  function pet(o) { o = o || uni; const own = o === uni; if (flying && own) { o.smile(1.5); hearts(6, o); sound.play(voice); return; } const k = ['rear', 'twirl', 'nod', 'hop', 'shake']; if (o.play(k[Math.floor(Math.random() * (riding && own ? 1 : 0) + Math.random() * 4) % 5])) sound.play(own ? voice : babyVoice); else sound.play('pop'); o.smile(1.8); hearts(7, o); const p = o.group.position; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; bloom(p.x + cos(a) * (0.8 + Math.random()), p.z + sin(a) * (0.8 + Math.random())); } }
  const bloom = (x, z) => { if (!L.PONDS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 0.5)) fx.flower(x, z); };

  // ---------------------------------------------------------------- food
  let meal = null, backT = 0; const closeTray = () => { $('tray').hidden = true; $('feedBtn').classList.remove('lit'); };
  function tray() { const o = $('tray').hidden; if (!o) { closeTray(); return; } $('tray').hidden = false; $('feedBtn').classList.add('lit'); sound.play('pop'); if (!riding && !wish && Math.hypot(U.x - C.x, U.z - C.z) > 3) { mind.mode = 'come'; } }
  function feed(name) {
    if (meal || ride) { sound.play('tick'); return; } closeTray(); sound.play('pop');
    if (!riding && Math.hypot(U.x - C.x, U.z - C.z) > 3.1) { wish = { what: 'feed', name }; mind.mode = 'come'; return; }
    if (!riding) wish = null;
    const m = UF.food(name); m.scale.setScalar(1.5); scene.add(m); meal = { name, m, t: 0, bite: 0, from: V(0, 0, 0) }; kid.give(1.3); if (!riding) { mind.mode = 'stay'; mind.t = 3; goal = null; C.sp = 0; }
    kid.hand.getWorldPosition(meal.from);
  }
  const mouth = V(0, 0, 0), hv = V(0, 0, 0);
  function eating(dt) {
    if (!meal) return; const m = meal; m.t += dt; uni.mouthAt(mouth);
    if (!riding) { C.yaw = L.dampAngle(C.yaw, Math.atan2(U.x - C.x, U.z - C.z), 10, dt); U.yaw = L.dampAngle(U.yaw, Math.atan2(C.x - U.x, C.z - U.z), 8, dt); if (m.t < 0.35) kid.hand.getWorldPosition(m.from); }
    const a = L.smooth(0.3, 0.85, m.t); m.m.position.lerpVectors(m.from, mouth, a); m.m.position.y += sin(a * PI) * (riding ? 1.1 : 0.35) * uni.size; m.m.rotation.y += dt * 3;
    if (m.t > 0.75 && !m.ate) { m.ate = true; uni.play('eat', true); sound.play('munch'); }
    const b = Math.floor(clamp((m.t - 0.9) / 0.32, 0, 4)); if (b > m.bite) { m.bite = b; m.m.scale.setScalar(1.5 * uni.size * (1 - b * 0.25) + 0.001); fx.puff(KD.dot, mouth.x, mouth.y, mouth.z, { n: 6, color: { apple: 0xffe9b0, carrot: 0xff9a3a, cupcake: 0xffa9d4, melon: 0xff5f70, lolly: RB }[m.name], size: 0.12, spread: 1.1, up: 0.8, grav: 5, life: 0.6 }); }
    if (m.t > 2.3) { scene.remove(m.m); meal = null; backT = 3.4; magic(m.name); }
  }
  function magic(name) {
    hearts(9); uni.smile(2); treat = name; // the toy in the clearing knows what was eaten last
    if (name === 'apple') { uni.play('hop', true); sound.play(voice); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; bloom(U.x + cos(a) * 1.7, U.z + sin(a) * 1.7); } }
    if (name === 'carrot') { power.carrot = 14; sound.play('magic'); uni.play('rear', true); burst(U, 24); }
    if (name === 'cupcake') { power.cupcake = 15; sound.play('grow'); burst(U, 30); }
    if (name === 'melon') { power.melon = 9; uni.play('sneeze', true); sound.play('snort'); }
    if (name === 'lolly') { power.lolly = 18; sound.play('magic'); uni.play('twirl', true); burst(U, 40); }
  }

  // ---------------------------------------------------------------- stars, rainbow, party, babies
  const starGeo = K.solid(K.starShape(0.5, 0.56), 0.16, 0.1), beamGeo = new T.CylinderGeometry(0.75, 0.75, 26, 20, 1, true); beamGeo.translate(0, 13, 0);
  let stars = [], got = 0, party = 0, reward = null, boom = 0;
  function sow() {
    stars.forEach(s => { scene.remove(s.o); s.o.traverse(m => m.material && m.material.dispose()); }); got = 0; [...$('stars').children].forEach(s => s.classList.remove('got')); forest.bow.goal.fill(0);
    stars = L.starSpots(100 + save.round * 17, forest.trees).map((p, i) => { const o = new T.Group(), m = new T.Mesh(starGeo, new T.MeshStandardMaterial({ color: RB[i], roughness: 0.35, emissive: RB[i], emissiveIntensity: 0.35 })), b = new T.Mesh(beamGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color(RB[i]) } }, vertexShader: 'varying float y; varying vec3 n,e; void main(){ y=position.y/26.; vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; e=-m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float y; varying vec3 n,e; uniform vec3 c; void main(){ float f=pow(abs(dot(normalize(n),normalize(e))),1.6); gl_FragColor=vec4(mix(c,vec3(1.),.35),f*.42*pow(1.-y,1.5));\n#include <colorspace_fragment>\n}' })); m.castShadow = true; o.add(m, b); const y = L.height(p.x, p.z); o.position.set(p.x, y, p.z); scene.add(o); return { x: p.x, z: p.z, y, o, m, b, i, got: 0 }; });
    for (const s of stars) {
      if (!(save.stars & (1 << s.i))) continue;
      s.got = 1; s.o.visible = false; got++;
      $('stars').children[s.i].classList.add('got');
      forest.bow.goal[s.i] = 1;
    }
  }
  function starry(dt) {
    const p = lead();
    for (const s of stars) {
      if (s.got) { if (s.got < 1) { s.got += dt * 0.9; s.m.position.y = 1.3 + s.got * s.got * 34; s.m.rotation.y += dt * 16; s.b.scale.set(1 - s.got, 1, 1 - s.got); if (Math.random() < 0.6) fx.puff(KD.glint, s.x, s.y + s.m.position.y, s.z, { color: [RB[s.i], 0xffffff], size: 0.5, spread: 0.8 }); if (s.got >= 1) s.o.visible = false; } continue; }
      s.m.position.y = 1.35 + sin(clock * 2 + s.i) * 0.15; s.m.rotation.y = clock * 1.4 + s.i;
      if (Math.hypot(p.x - s.x, p.z - s.z) < (riding ? 2.5 * Math.sqrt(uni.size) : 1.9)) { // from the ground or from the air
        s.got = 0.01; got++;
        reward = L.collectStar(save, s.i, Math.random);
        keep();
        sound.play('note', s.i); $('stars').children[s.i].classList.add('got'); forest.bow.goal[s.i] = 1; fx.puff(KD.star, s.x, s.y + 1.4, s.z, { n: 26, color: [RB[s.i], 0xffffff, RB[s.i]], size: 0.34, spread: 3.4, up: 2, life: 1.2, spin: 6 }); uni.smile(1.6); if (!riding) kid.cheer(1.4); if (goal && goal.star === s) goal = null; if (got === 7) { party = 0.01; boom = 0.9; }
      }
    }
  }
  const nearest = () => { const p = lead(); let b = null, bd = 1e9; for (const s of stars) if (!s.got) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; b = s; } } return b; };
  function partying(dt) {
    if (!party) return; const was = party; party += dt; const p = lead();
    if (was < 0.9 && party >= 0.9) { sound.play('party'); kid.cheer(5); uni.play('rear', true); }
    if (was < 3.2 && party >= 3.2 && reward) { baby(true, reward); reward = null; }
    if ((boom -= dt) < 0 && party < 9) { boom = 0.5 + Math.random() * 0.45; const a = (Math.random() - 0.5) * 1.1, x = p.x + sin(a) * 24, z = p.z + cos(a) * 24, y = p.y + 9 + Math.random() * 6, c = [RB[Math.floor(Math.random() * 7)], 0xffffff]; fx.puff(Math.random() < 0.4 ? KD.heart : KD.star, x, y, z, { n: 38, color: c, size: 1.0, spread: 9, life: 1.5, grav: 2.2, drag: 1.5, spin: 3 }); sound.play('rocket'); }
    if (party > 15) { party = 0; sow(); sound.play('star'); if (weather.kind === 0) weather.showSlide(true); }
  }
  function baby(born, d) {
    const p = lead(), r = Math.random, b = new Companion(d, { scale: 0.6, saddle: false, shape: 1 }), f = Object.assign(mover(b.group, 0.35), { b, i: foals.length, t: 1 + r() * 3, come: 3 });
    b.group.rotation.order = 'YXZ'; const a = p.yaw + (born ? 0.5 : PI + (f.i % 2 ? -1 : 1) * (1.05 + (f.i >> 1) * 0.55)), q = born ? 2.6 : 3; f.x = p.x + sin(a) * q; f.z = p.z + cos(a) * q; f.y = L.height(f.x, f.z); f.yaw = a + PI; scene.add(b.group); foals.push(f);
    if (winter) b.scarf(true); if (born) { fx.puff(KD.star, f.x, f.y + 0.7, f.z, { n: 50, color: RB, size: 0.4, spread: 4, up: 2, life: 1.6, wide: 0.3, spin: 6 }); fx.puff(KD.heart, f.x, f.y + 1.2, f.z, { n: 12, color: 0xff6fa8, size: 0.4, up: 1.6 }); b.play('twirl'); sound.play(babyVoice); }
  }

  // ---------------------------------------------------------------- moving
  let goal = null; // { x, z, hold, star }
  /** Walk e toward a place. top: how fast it may go. stop: how close is there. Returns true on arrival. */
  function walk(e, tx, tz, top, stop, dt, direct = false) {
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz), want = direct ? Math.atan2(dx, dz) : L.routeAngle(e, dx, dz, forest.solids), off = L.wrap(want - e.yaw);
    if (d < stop) { e.sp = damp(e.sp, 0, 8, dt); e.turn = 0; return true; }
    const v = Math.min(top, 0.7 + (d - stop) * 2.1) * Math.max(0.22, cos(off)); e.sp = damp(e.sp, v, e.sp > v ? 6 : 3.2, dt); const rate = lerp(6.5, 3.4, clamp(e.sp / 10, 0, 1)); e.turn = clamp(off * 1.4, -1, 1); e.yaw += clamp(off, -1, 1) * (1 - Math.exp(-rate * dt)) * (Math.abs(off) > 1 ? 1.5 : 1); return false;
  }
  /** The ground under the feet. The frozen lake carries everybody. */
  const icy = () => forest.snow > 0.6, onLake = (x, z) => Math.hypot(x - L.PONDS[0].x, z - L.PONDS[0].z) < L.PONDS[0].r - 0.1, floor = (x, z) => { const h = L.height(x, z); return icy() && onLake(x, z) ? Math.max(h, L.PONDS[0].water + 0.02) : h; };
  function move(e, dt, high) {
    e.x += sin(e.yaw) * e.sp * dt; e.z += cos(e.yaw) * e.sp * dt;
    for (const s of forest.solids) { const dx = e.x - s.x, dz = e.z - s.z, r = s.r + e.r; if (Math.abs(dx) > r || Math.abs(dz) > r) continue; const d = Math.hypot(dx, dz) || 0.01; if (d < r && e.y < L.height(s.x, s.z) + s.top - 1) { e.x = s.x + dx / d * r; e.z = s.z + dz / d * r;
        // A destination inside a solid trunk is reached at its surface.
        if (e === lead() && goal && !goal.hold && Math.hypot(goal.x - s.x, goal.z - s.z) <= r) {
          goal = null;
          e.sp = 0;
        }
      }
    }
    const d = Math.hypot(e.x, e.z); if (d > L.EDGE) { e.x *= L.EDGE / d; e.z *= L.EDGE / d; }
    const g = floor(e.x, e.z); let a = g;
    if (high) { const w = g + 8.6; e.vy = damp(e.vy, clamp((w - e.y) * 1.3, -4, 5.5), 3, dt); e.y += e.vy * dt; e.air = true; }
    else if (e.air) { e.vy -= (soft && e === U ? 7 : 14) * dt; if (soft && e === U) e.vy = Math.max(e.vy, -5); e.y += e.vy * dt; if (e.y <= g) { e.dropped = e.vy < -3; e.y = g; e.air = false; e.vy = 0; return 'land'; } }
    else { e.y = a; const q = 0.5, u = L.height(e.x + sin(e.yaw) * q, e.z + cos(e.yaw) * q) - L.height(e.x - sin(e.yaw) * q, e.z - cos(e.yaw) * q); e.slope = damp(e.slope, clamp(-Math.atan2(u, q * 2), -0.3, 0.3), 8, dt); }
    if (e.air) e.slope = damp(e.slope, high ? 0 : clamp(-e.vy * 0.04, -0.3, 0.25), 6, dt); return null;
  }
  function mushrooms(e, o) { if (e.air && e.vy > 0) return; forest.mushrooms.forEach((m, i) => { if (Math.hypot(e.x - m.x, e.z - m.z) < 0.85 + e.r * 0.5 && e.y < L.height(m.x, m.z) + m.h + 0.4) { e.y = L.height(m.x, m.z) + m.h; e.vy = e === C ? 8 : 9.5; e.air = true; e.sp = Math.max(e.sp, 3.2); if (e === U) soft = false; forest.boing(i); sound.play('boing'); fx.puff(KD.star, m.x, e.y, m.z, { n: 12, color: RB, size: 0.26, spread: 2.2, up: 1.6, spin: 6 }); if (o) o.smile(1); } }); }
  const wet = new Map();
  const sliding = new Map();
  function ponds(e, isUni) {
    const o = isUni ? uni : null, k = weather.puddleAt(e.x, e.z), low = e.y < L.height(e.x, e.z) + 0.25;
    if (k >= 0 && low && (e.dropped || wet.get(e) !== 'mud' + k)) { const big = !!e.dropped; weather.splat(k, big); muddy(big ? 0.36 : 0.14); if (o) o.smile(1.6); if (!isUni || riding) kid.cheer(big ? 1.4 : 0.6); }
    e.dropped = false; if (k >= 0 && low) { wet.set(e, 'mud' + k); return; } if (typeof wet.get(e) === 'string') wet.delete(e);
    if (icy() && onLake(e.x, e.z) && !e.air) { if (!sliding.get(e)) { sliding.set(e, true); sound.play('whee'); if (o) { o.play('twirl', true); o.smile(2); } else kid.cheer(1.6); } if (e.sp > 1 && Math.random() < 0.4) fx.puff(KD.glint, e.x, e.y + 0.1, e.z, { color: 0xffffff, size: 0.3, spread: 0.6, up: 0.4, life: 0.6 }); return; } sliding.delete(e);
    const p = e.y < L.height(e.x, e.z) + 0.3 ? L.pondAt(e.x, e.z) : null, was = wet.get(e) || null; if (p === was) { if (p && e.sp > 1 && Math.random() < 0.12) fx.puff(KD.dot, e.x, p.water + 0.1, e.z, { n: 2, color: [0xffffff, p.color], size: 0.18, spread: 1.4, up: 2, grav: 7, life: 0.6 }); return; }
    wet.set(e, p); if (!p) return; sound.play('splash'); fx.puff(KD.dot, e.x, p.water + 0.1, e.z, { n: 18, color: [0xffffff, p.color], size: 0.24, spread: 2.4, up: 3.4, grav: 8, life: 0.9 });
    if (isUni && p.hair >= 0 && design.hair !== p.hair) { dress(Object.assign({}, design, { hair: p.hair })); remember(); buttons(); sound.play('magic'); uni.smile(2); const h = uni.headAt(V(0, 0, 0)); fx.puff(KD.star, h.x, h.y, h.z, { n: 36, color: L.PARTS.hair[p.hair], size: 0.34, spread: 2.6, up: 1.6, life: 1.4, wide: 0.5, spin: 6 }); if (!uni.acting()) uni.play('shake'); }
  }
  let beat = 0, foot = 0;
  function hooves(e, o, main) { if (e.air || e.sp < 0.6) return; const g = o.gait(), n = g.gallop > 0.5 ? 3 : 4, q = Math.floor(g.phase * n); if (main) { if (q !== beat) { beat = q; const white = forest.snow > 0.5; if (!L.pondAt(e.x, e.z)) sound.play(white ? 'crunch' : 'hoof'); if (white && !onLake(e.x, e.z)) { const s = q % 2 ? 0.24 : -0.24, f = q < 2 ? -0.35 : 0.4; weather.print(e.x + cos(e.yaw) * s * o.size + sin(e.yaw) * f, e.z - sin(e.yaw) * s * o.size + cos(e.yaw) * f, e.yaw, 0.13 * o.size); } } foot += e.sp; if (foot > 34 && forest.snow < 0.5) { foot = 0; bloom(e.x - sin(e.yaw) * 0.6 + (Math.random() - 0.5) * 0.9, e.z - cos(e.yaw) * 0.6 + (Math.random() - 0.5) * 0.9); } } }
  let step = 0, side = 1;

  // ---------------------------------------------------------------- the unicorn on its own
  function wander(dt) {
    const d = Math.hypot(C.x - U.x, C.z - U.z); let look = null, rest = false, graze = false; const toKid = () => { const a = L.wrap(Math.atan2(C.x - U.x, C.z - U.z) - U.yaw); return { y: a, x: 0.12 }; };
    // Catch up early enough to step out of the camera's way.
    if (d > 7 && mind.mode !== 'come' && mind.mode !== 'follow' && !meal) mind.mode = 'follow';
    mind.t -= dt; const sleepy = forest.isNight() && idle > 9 && d < 14 && !wish;
    if (mind.mode === 'come') {
      if (walk(U, C.x, C.z, d > 5 ? 11 : 5, 2.0, dt) || d < 2.1) { U.sp = damp(U.sp, 0, 10, dt);
        // Wait quietly for landing instead of reissuing the ride request every frame.
        if (U.air && wish && wish.what === 'ride') return { look: toKid() };
        const w = wish; wish = null; mind.mode = 'stay'; mind.t = 4; if (!w || w.what === 'greet') { if (w) { uni.play('rear', true); sound.play(voice); hearts(12); } } else if (w.what === 'ride') getOn(); else if (w.what === 'feed') feed(w.name); }
    } else if (mind.mode === 'stay') { U.sp = damp(U.sp, 0, 8, dt); look = toKid(); if (d < 4 && Math.abs(look.y) > 0.7) U.yaw = L.dampAngle(U.yaw, U.yaw + look.y, 2.4, dt); if (mind.t < 0 && !meal && !mount) { mind.mode = 'idle'; mind.t = 1; } }
    else if (mind.mode === 'follow') {
      // Stop beside the child. Stopping directly behind her fills the camera with the unicorn.
      const x = 2.2 * cos(camYaw), z = -2.2 * sin(camYaw);
      const side = Math.hypot(C.x + x, C.z + z) > L.EDGE ? -1 : 1;
      const tx = C.x + side * x + sin(camYaw), tz = C.z + side * z + cos(camYaw);
      if (walk(U, tx, tz, d > 12 ? 9 : 5.5, d < 3.5 ? 1.3 : 0.8, dt)) {
        mind.mode = 'idle'; mind.t = 2;
      }
    }
    else if (mind.mode === 'wander') { if (walk(U, mind.x, mind.z, 2, 0.5, dt) || mind.t < 0) { mind.mode = Math.random() < 0.6 ? 'graze' : 'idle'; mind.t = 3 + Math.random() * 3; } }
    else { U.sp = damp(U.sp, 0, 8, dt); graze = mind.mode === 'graze' && !sleepy; rest = sleepy; if (!graze) look = d < 9 ? toKid() : null; if (look && Math.abs(look.y) > 1.5) look = null; if (mind.t < 0 && !rest) { const a = Math.random() * 6.28, q = 2.5 + Math.random() * 3.5; mind.x = C.x + cos(a) * q; mind.z = C.z + sin(a) * q; mind.mode = 'wander'; mind.t = 6; } }
    return { look, rest, graze };
  }
  function babies(dt) {
    const p = lead(), moving = p.sp > 1;
    foals.forEach(f => {
      const a = p.yaw + PI + (f.i % 2 ? -1 : 1) * (1.05 + (f.i >> 1) * 0.55), q = 2.4 + (f.i >> 1) * 0.7, // beside her, never in front of the camera
         d = Math.hypot(p.x - f.x, p.z - f.z); f.t -= dt; f.come = Math.max(0, f.come - dt); let look = null;
      if (moving || d > 6.5 || f.come > 0) { if (walk(f, p.x + sin(a) * q, p.z + cos(a) * q, d > 7 ? 14 : 8, 0.7, dt)) f.come = 0; f.mx = null; }
      else if (f.mx != null) { if (walk(f, f.mx, f.mz, 3.4, 0.4, dt)) { f.mx = null; f.t = 1 + Math.random() * 4; } } else { f.sp = damp(f.sp, 0, 8, dt); const o = L.wrap(Math.atan2(p.x - f.x, p.z - f.z) - f.yaw); if (Math.abs(o) < 1.3) look = { x: -0.15, y: o }; if (f.t < 0) { f.t = 1.5 + Math.random() * 4; const k = Math.random(); if (k < 0.45) f.b.play(['hop', 'twirl', 'rear', 'nod'][Math.floor(Math.random() * 4)]); else { const b = Math.random() * 6.28; f.mx = p.x + cos(b) * (2 + Math.random() * 2.5); f.mz = p.z + sin(b) * (2 + Math.random() * 2.5); } } }
      const up = carried(f); if (!up) { if (!f.air && f.sp > 4 && Math.random() < dt * 0.35) { f.vy = 4.5; f.air = true; } move(f, dt); mushrooms(f, f.b); } place(f); f.b.update(dt, { speed: f.sp, air: f.air, look, turn: f.turn, rest: forest.isNight() && idle > 11 && !riding && d < 7 });
    });
  }

  // ---------------------------------------------------------------- the rainbow slide
  let ride = null, away = true; const pulled = [];
  function climb(from) { const e = lead(); ride = { e, from, u: 0, v: 4, note: -1 }; goal = press = null; wish = null; closeTray(); away = false; e.sp = 0; e.air = true; e.vy = 0; sound.play('whee'); pulled.length = 0; foals.forEach((f, i) => { if (Math.hypot(f.x - e.x, f.z - e.z) < 14) pulled.push({ f, u: -(i + 1) * 0.085 }); }); }
  const onRainbow = (e, u, from) => { const w = from ? 1 - u : u, p = L.slideAt(w), s = from ? -1 : 1, { a, b } = L.SLIDE; e.x = p.x; e.z = p.z; e.y = p.y + 0.06; e.yaw = Math.atan2((b[0] - a[0]) * s, (b[1] - a[1]) * s); e.slope = clamp(-Math.atan(p.rise * s), -0.95, 0.95); return p.rise * s; };
  function sliding2(dt) { // up as if by magic, down faster and faster
    // It takes her again only after she has walked away, or when she asks for it. Otherwise it would never let go.
    if (!ride) { const p = lead(); if (!away && weather.foot(p.x, p.z, 2.2) < 0) away = true; const k = !(away || goal && goal.slide) || flying || mount || meal || party && party < 9 ? -1 : weather.foot(p.x, p.z, 1.15); if (k >= 0 && !p.air) climb(k); if (!ride) return; }
    const r = ride, e = r.e, up = onRainbow(e, clamp(r.u, 0, 1), r.from); r.v = damp(r.v, (up > 0 ? 6.2 : 13) * (calm ? 0.6 : 1), up > 0 ? 2.5 : 1.1, dt); const flat = Math.hypot(L.SLIDE.b[0] - L.SLIDE.a[0], L.SLIDE.b[1] - L.SLIDE.a[1]), du = r.v * dt / (flat * Math.hypot(1, up)); r.u += du; e.sp = r.v; e.air = true;
    const n = Math.floor(r.u * 14); if (n !== r.note) { r.note = n; sound.play('petal', up > 0 ? n : 14 - n); fx.puff(KD.star, e.x, e.y + 0.2, e.z, { n: 4, color: RB, size: 0.3, spread: 1.2, up: 0.8, life: 0.9, spin: 6 }); } kid.cheer(0.35); uni.smile(0.4);
    for (const q of pulled) if (q.f) { q.u += du; if (q.u > 0 && q.u < 1) { onRainbow(q.f, q.u, r.from); q.f.sp = r.v; q.f.air = true; } }
    if (r.u < 1) return; ride = null; e.vy = 5.6; e.sp = 6.5; e.slope = 0; soft = false; sound.play('star'); fx.puff(KD.star, e.x, e.y + 0.8, e.z, { n: 36, color: RB, size: 0.36, spread: 4, up: 2.4, life: 1.3, wide: 0.4, spin: 6 }); fx.puff(KD.dot, e.x, e.y + 0.2, e.z, { n: 14, color: 0xffffff, size: 0.5, spread: 2.4, up: 1, life: 0.8 }); pulled.forEach(q => { if (q.u < 1) { q.late = r.from; } else q.f = null; }); }
  /** The babies that were still on it when she jumped off. */
  function stragglers(dt) { for (const q of pulled) { if (!q.f || q.late === undefined) continue; q.u += dt * 0.55; if (q.u >= 1) { q.f.vy = 4.5; q.f.air = true; q.f.sp = 4; q.f.slope = 0; q.f = null; } else if (q.u > 0) onRainbow(q.f, q.u, q.late); } }
  const carried = f => pulled.some(q => q.f === f && q.u > 0 && q.u < 1);

  // ---------------------------------------------------------------- touch
  const ray = new T.Raycaster(), nd = new T.Vector2(), pr = V(0, 0, 0); let press = null;
  const ground = (x, y) => { nd.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(nd, cam); const o = ray.ray.origin, d = ray.ray.direction; let p = L.hitGround([o.x, o.y, o.z], [d.x, d.y, d.z], 130); if (!p) { const n = Math.hypot(d.x, d.z) || 1; p = [o.x + d.x / n * 45, o.z + d.z / n * 45]; } const r = Math.hypot(p[0], p[1]); if (r > L.EDGE - 1) { p[0] *= (L.EDGE - 1) / r; p[1] *= (L.EDGE - 1) / r; } return p; };
  /** What did she touch? Generous: a finger that lands near something means it. */
  function pick(x, y) {
    let best = null, bs = 1; const test = (px, py, pz, r, what, bias) => { pr.set(px, py, pz).project(cam); if (pr.z > 1 || pr.z < -1) return; const dist = Math.hypot(px - cam.position.x, py - cam.position.y, pz - cam.position.z); if (dist > 42) return; const R = Math.max(Math.min(46, H * 0.06), r / dist * H / (2 * Math.tan(cam.fov * PI / 360))), s = Math.hypot((pr.x + 1) / 2 * W - x, (1 - pr.y) / 2 * H - y) / R * (bias || 1); if (s < bs) { bs = s; best = what; } };
    test(U.x, U.y + 1.15 * uni.size, U.z, (riding ? 0.95 : 1.2) * uni.size, { uni }); foals.forEach(f => test(f.x, f.y + 0.6, f.z, 0.7, { foal: f }, 0.9)); friends.list.forEach(f => test(f.x, f.y + 0.35, f.z, f.r + 0.15, { friend: f }, 0.85)); if (!riding) test(C.x, C.y + 0.7, C.z, 0.45, { me: 1 }, 0.95);
    if (dinosaurs) dinosaurs.list.forEach(f => test(f.x, f.y + f.pickY, f.z, f.r, { dinosaur: f }));
    forest.mushrooms.forEach((m, i) => test(m.x, L.height(m.x, m.z) + m.h * 0.6, m.z, 0.9, { mushroom: m, i })); test(forest.apple.x, L.height(forest.apple.x, forest.apple.z) + 3.4, forest.apple.z, 2.1, { apple: 1 }, 1.15); stars.forEach(s => { if (!s.got) test(s.x, s.y + 1.4, s.z, 0.9, { star: s }, 0.8); }); if (canVisit()) { const t = clearing.target; test(t.x, t.y, t.z, t.r, { clearing: 1 }, 0.95); }
    if (forest.snow > 0.5) weather.heaps.forEach((h, i) => test(h.x, h.y + (h.stage ? 1 : 0.4), h.z, h.stage === 3 ? 1.1 : 0.95, { heap: i }, 0.85)); if (weather.wet > 0.45) weather.puddles.forEach((q, i) => test(q.x, q.y, q.z, q.r * 0.75, { puddle: q }, 1.05));
    if (weather.slide.s > 0.98 && !ride) for (let i = 0; i <= 8; i++) { const q = L.slideAt(i / 8); test(q.x, q.y + (i % 8 ? 0 : 0.7), q.z, 1.25, { slide: 1 }, 1.1); } const g = nearest(); if (g && !party) test(friends.guide.x, friends.guide.y, friends.guide.z, 0.5, { star: g }, 0.9);
    return best;
  }
  function touch(w) {
    if (w.uni) { if (!riding && Math.hypot(U.x - C.x, U.z - C.z) > 7) { mind.mode = 'come'; } pet(); }
    else if (w.clearing) visit('make');
    else if (w.heap !== undefined) { weather.touchHeap(w.heap); if (!riding) kid.cheer(0.7); } else if (w.puddle) goal = { x: w.puddle.x, z: w.puddle.z, puddle: w.puddle };
    else if (w.slide) { const { a, b } = L.SLIDE, p = lead(), near = Math.hypot(p.x - a[0], p.z - a[1]) < Math.hypot(p.x - b[0], p.z - b[1]) ? a : b; fly(false); goal = { x: near[0], z: near[1], slide: true }; sound.play('star'); }
    else if (w.dinosaur) dinosaurs.touch(w.dinosaur);
    else if (w.foal) { pet(w.foal.b); w.foal.t = 2; w.foal.mx = null; } else if (w.friend) friends.touch(w.friend); else if (w.me) { kid.cheer(1.5); sound.play('star'); fx.puff(KD.heart, C.x, C.y + 1.4, C.z, { n: 5, color: 0xff6fa8, size: 0.28, up: 1.3 }); }
    else if (w.mushroom) { forest.boing(w.i); sound.play('boing'); goal = { x: w.mushroom.x, z: w.mushroom.z }; } else if (w.star) goal = { x: w.star.x, z: w.star.z, star: w.star };
    else if (w.apple) { forest.shake(); sound.play('pop'); const a = forest.apple; for (let i = 0; i < 3 && apples.length < 9; i++) { const m = UF.food('apple'), b = Math.random() * 6.28, r = 1.7 + Math.random() * 1.1; m.scale.setScalar(1.35); scene.add(m); apples.push({ m, x: a.x + cos(b) * r, z: a.z + sin(b) * r, y: L.height(a.x, a.z) + 3 + Math.random(), vy: 0, t: 0 }); } if (Math.hypot(lead().x - a.x, lead().z - a.z) > 5) { const p = lead(), d = Math.hypot(p.x - a.x, p.z - a.z); goal = { x: a.x + (p.x - a.x) / d * 3, z: a.z + (p.z - a.z) / d * 3 }; } }
  }
  function fallen(dt) {
    for (let i = apples.length - 1; i >= 0; i--) { const a = apples[i], g = L.height(a.x, a.z) + 0.16; a.t += dt; a.vy -= 12 * dt; a.y += a.vy * dt; if (a.y < g) { a.y = g; a.vy = a.vy < -1.5 ? -a.vy * 0.45 : 0; if (a.vy > 1) sound.play('tick'); } a.m.position.set(a.x, a.y, a.z); a.m.rotation.x += a.vy * dt;
      const near = o => Math.hypot(o.x - a.x, o.z - a.z) < 1.5 && a.t > 0.7 && a.y < o.y + 1.6; let e = null; if (near(U)) e = uni; else { const f = foals.find(near); if (f) e = f.b; }
      if (e || a.t > 40) { scene.remove(a.m); apples.splice(i, 1); if (e) { e.play('eat', true); sound.play('munch'); hearts(5, e); } } else if (!riding && !wish && !meal && a.t > 0.9 && mind.mode !== 'come' && Math.hypot(U.x - a.x, U.z - a.z) < 16) { mind.mode = 'wander'; mind.x = a.x; mind.z = a.z; mind.t = 5; } }
  }
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault(); sound.wake(); idle = 0;
    if (press) { // A palm that only rests gives way to a finger. A finger that is steering or drawing is left alone.
      if (e.pointerId === press.id || press.far) return; const old = press; press = null; if (goal && goal.hold) goal = null; if (mode === 'toy' && old.toy) clearing.up(true);
    }
    if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* a finger that has already gone */ }
    if (mode === 'title') return; if (mode === 'toy') { press = { id: e.pointerId, toy: true, ox: e.clientX, oy: e.clientY }; clearing.down(e.clientX, e.clientY); return; } if (mode === 'studio') { press = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, spin, ox: e.clientX, oy: e.clientY }; return; } if (mode !== 'play') return;
    const w = pick(e.clientX, e.clientY); press = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: 0, w, ox: e.clientX, oy: e.clientY }; hint(false);
    if (w) { touch(w); return; } closeTray(); everTapped = true; const p = ground(press.x, press.y); goal = { x: p[0], z: p[1] }; if (wish && wish.what !== 'off') wish = null; fx.puff(KD.glint, p[0], L.height(p[0], p[1]) + 0.25, p[1], { n: 5, color: [0xffffff, 0xffe98a], size: 0.45, spread: 0.7, up: 0.5, life: 0.6 });
  });
  addEventListener('pointermove', e => { if (!press || e.pointerId !== press.id) return; press.x = e.clientX; press.y = e.clientY; if (Math.hypot(press.x - press.ox, press.y - press.oy) > 12) press.far = true; if (mode === 'toy') { // every point between two frames, so that a quick scribble stays round
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of all.length ? all : [e]) clearing.move(q.clientX, q.clientY); return; }
    if (mode === 'studio' && press.spin !== undefined) spin = press.spin + (press.x - press.sx) * 0.012; });
  const lift = e => { if (!press || e.pointerId !== press.id) return; if (mode === 'toy') { press = null; clearing.up(e.type !== 'pointerup'); return; } if (mode === 'studio' && Math.abs(press.x - press.sx) < 8 && e.type === 'pointerup') pet(); if (goal && goal.hold) goal = null; press = null; };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift); canvas.addEventListener('lostpointercapture', lift);
  // Browsers count a touch as consent only when the finger leaves the glass.
  let asked = false; for (const n of ['pointerup', 'touchend', 'click']) addEventListener(n, () => { sound.wake(); if (!asked && mode !== 'title') { asked = true; big(); } }, true);
  ['contextmenu', 'gesturestart', 'dblclick', 'selectstart', 'dragstart'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  document.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  /** Buttons answer when touched. A keyboard's Enter works as well. */
  const press1 = (id, f) => { const b = $(id); const go = () => { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 160); sound.wake(); idle = 0; f(); }; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); go(); }); b.addEventListener('click', e => { if (e.detail === 0) go(); }); };
  press1('rideBtn', getOn); press1('offBtn', getOff); press1('callBtn', call); press1('feedBtn', tray); press1('jumpBtn', jump); press1('flyBtn', () => fly(!flying)); press1('okBtn', finish);
  press1('guideBtn', () => {
    const star = nearest();
    if (!star || party) return;
    closeTray(); hint(false); everTapped = true;
    touch({ star }); sound.play('tick');
  });
  press1('paintBtn', () => design1()); press1('diceBtn', () => { const d = L.surprise(Math.random, design); dress(d); studio.set(d); sound.play('magic'); uni.play('twirl', true); burst(U, 34); });
  press1('skyBtn', () => night(!forest.isNight()));
  press1('clearingBtn', () => visit('make')); press1('bathBtn', () => visit('bath')); press1('weatherBtn', turnWeather); press1('leaveToy', comeBack); press1('replayToy', clearing.replay); press1('skyRide', clearing.skyRide); press1('toySky', clearing.sky);
  press1('toCastle', () => { if (mode !== 'toy') return; sound.play('magic'); wipe(() => { if (mode === 'toy') { press = null; clearing.toCastle(); } }); });
  const pickToy = e => { const b = e.target.closest('button'); if (!b || (e.type === 'click' && e.detail !== 0)) return; e.preventDefault(); sound.wake(); b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 160); clearing.choose(+b.dataset.i); };
  $('choices').addEventListener('pointerdown', pickToy); $('choices').addEventListener('click', pickToy);
  press1('soundBtn', () => { save.mute = !save.mute; sound.mute(save.mute); game.classList.toggle('mute', save.mute); keep(); sound.play('pop'); });
  $('tray').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); idle = 0; feed(b.dataset.food); }); $('tray').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) feed(b.dataset.food); });
  const keys = new Set(); addEventListener('keydown', e => { if (e.repeat) return; keys.add(e.code); if (mode !== 'play') return; if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return; (({ Space: jump, KeyE: () => riding ? getOff() : getOn(), KeyF: () => fly(!flying), KeyC: call })[e.code] || (() => {}))(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', releaseControls);
  function releaseControls() {
    keys.clear();
    if (mode === 'toy' && press) clearing.up(true);
    press = null;
    if (goal && goal.hold) goal = null;
  }
  function steering(dt) { // a held finger, or arrow keys
    const kx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0), ky = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0), p = lead();
    if (kx || ky) { const a = camYaw + Math.atan2(-kx, ky), q = keys.has('ShiftLeft') ? 9 : 5; goal = { x: p.x + sin(a) * q, z: p.z + cos(a) * q, hold: true, key: true }; idle = 0; hint(false); return; } if (goal && goal.key) goal = null;
    if (!press || mode !== 'play') return; press.t += dt; const moved = Math.hypot(press.x - press.sx, press.y - press.sy) > 34; if (press.w && !moved) return; if (press.t < 0.2 && !moved) return; idle = 0; const g = ground(press.x, press.y); goal = Math.hypot(g[0] - p.x, g[1] - p.z) > 1.1 ? { x: g[0], z: g[1], hold: true } : null;
  }

  // ---------------------------------------------------------------- from one screen to the next
  const classes = () => { game.classList.toggle('riding', riding && mode === 'play'); game.classList.toggle('walking', !riding && mode === 'play'); game.classList.toggle('play', mode === 'play'); };
  function wipe(f) { const w = $('wipe'); if (w.classList.contains('on')) return; w.classList.add('on'); setTimeout(() => { try { f(); } finally { requestAnimationFrame(() => w.classList.remove('on')); } }, 300); }
  function big() { // the whole screen, on tablets and phones
    if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return; const d = document.documentElement; if (d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
  function start() { if (mode !== 'title') return; sound.wake(); sound.play('magic'); if (save.design) wipe(enter); else design1(); }
  function design1() { if (mode === 'studio') return; closeTray(); goal = press = null; wipe(() => { goal = press = null; ride = null; pulled.length = 0; fly(false); soft = false; riding = false; mount = null; wish = null; meal && scene.remove(meal.m); meal = null; power.cupcake = 0; uni.size = 1; mode = 'studio'; $('title').hidden = true; if (uni.wingKind !== design.wings) uni.setWings(design.wings); U.y = L.height(U.x, U.z); U.air = false; U.sp = 0; U.slope = 0; spin = 0.6; classes(); seat(false); studio.open(design, 'body'); view(); }); }
  function finish() { if (mode !== 'studio') return; remember(); sound.play('star'); wipe(() => { studio.close(); enter(); }); }
  function enter() { mode = 'play'; $('title').hidden = true; view(); seat(false); riding = false; press = goal = null; C.x = U.x; C.z = U.z; C.sp = 0; C.yaw = camYaw = 0; U.x += 1.5; U.z += 2.5; const e = Math.hypot(U.x, U.z); if (e > L.EDGE) { U.x *= L.EDGE / e; U.z *= L.EDGE / e; } U.yaw = PI + 0.75; U.y = L.height(U.x, U.z); C.y = L.height(C.x, C.z); C.air = false; mind.mode = 'stay'; mind.t = 4; classes(); buttons(); idle = 0; setCam(1); kid.wave(1.5); if (!stars.length) sow(); if (!foals.length && !reward) save.foals.forEach(d => baby(false, d)); if (!everRode) $('rideBtn').classList.add('call-me'); }

  // ---------------------------------------------------------------- the little hand that shows what to do
  let hand = false; function hint(on) { hand = on; $('hand').classList.toggle('on', on); }
  function helping() { if (mode !== 'play') { if (hand) hint(false); return; } if (!hand && ((!everTapped && idle > 2.2) || idle > 24) && !meal && !party && !(forest.isNight() && idle > 9)) hint(true); if (!hand) return; const p = lead(), a = camYaw - 0.5, x = p.x + sin(a) * 4.5, z = p.z + cos(a) * 4.5; pr.set(x, L.height(x, z), z).project(cam); $('hand').style.transform = `translate(${((pr.x + 1) / 2 * W).toFixed(1)}px, ${((1 - pr.y) / 2 * H).toFixed(1)}px)`; }

  // A child cannot rotate the camera. Keep the butterfly tappable when it flies out of view.
  const guideBtn = $('guideBtn');
  function guideHint() {
    if (mode !== 'play' || party || !$('tray').hidden) { if (!guideBtn.hidden) guideBtn.hidden = true; return; }
    pr.copy(friends.guide).project(cam);
    const behind = pr.z > 1 || pr.z < -1;
    const visible = !behind && Math.abs(pr.x) < 1 - 36 / W && Math.abs(pr.y) < 1 - 36 / H;
    if (guideBtn.hidden !== visible) guideBtn.hidden = visible;
    if (!visible) guideBtn.classList.toggle('left', behind ? pr.x > 0 : pr.x < 0);
  }

  // ---------------------------------------------------------------- camera
  let camYaw = 0, camDist = 7, camUp = 2.6, focus = V(0, 1, 0); const eye = V(0, 0, 0), at = V(0, 0, 0), hole = new T.Vector4(0, 0, 0, 1);
  function setCam(dt) {
    const tall = clamp(1.25 / cam.aspect, 1, 1.45);
    if (mode === 'title' || mode === 'studio') { const s = mode === 'studio', t = uni.spec.tall, a = U.yaw + (s ? spin : 0.75 + sin(clock * 0.25) * 0.35), kidTab = s && tab === 'kid', r = (s ? (kidTab ? 1.15 : 1) * studioDistance : 6.4) * lerp(1, t / 2.3, 0.7) * (s ? 1 : tall), y = U.y + t * (kidTab ? 0.56 : 0.47); camDist = damp(camDist, r, 5, dt); at.set(U.x, y + (s ? 0 : 0.12), U.z); cam.position.set(U.x + sin(a) * camDist, y + 0.75, U.z + cos(a) * camDist); cam.lookAt(at); hole.set(0, 0, 0, 1); focus.set(U.x, y, U.z); return; }
    const p = lead(), v = clamp(p.sp / 10, 0, 1), big = riding ? uni.size : 1, r = (riding ? 7.0 + v * 1.4 + (flying ? 2.4 : 0) : 5.6) * lerp(1, big, 0.62) * tall, u = (riding ? 2.35 + (flying ? 1.1 : 0) : 1.75) * lerp(1, big, 0.6);
    if (party > 0.9 && party < 9.5) camYaw = L.dampAngle(camYaw, 0, 1.4, dt); else if (meal && meal.t < 2.2) camYaw = L.dampAngle(camYaw, riding ? U.yaw + 2.35 : C.yaw + 0.8, 3.2, dt); else if (riding && !goal && backT > 0) { backT -= dt; camYaw = L.dampAngle(camYaw, U.yaw, 2.6, dt); } else if (p.sp > 0.4) camYaw = L.dampAngle(camYaw, p.yaw, (press ? 1.05 : 1.5) * clamp(p.sp / 3, 0.2, 1), dt);
    camDist = damp(camDist, r, 2.4, dt); camUp = damp(camUp, u, 2.4, dt); const k = dt >= 1 ? 1 : 1 - Math.exp(-9 * dt), ky = dt >= 1 ? 1 : 1 - Math.exp(-(p.air ? 5 : 9) * dt); if (dt >= 1) { camDist = r; camUp = u; } focus.x += (p.x - focus.x) * k; focus.z += (p.z - focus.z) * k; focus.y += (p.y + (riding ? 1.45 * lerp(1, big, 0.7) : 0.95) - focus.y) * ky;
    eye.set(focus.x - sin(camYaw) * camDist, focus.y + camUp, focus.z - cos(camYaw) * camDist); eye.y = Math.max(eye.y, L.height(eye.x, eye.z) + 0.9); cam.position.copy(eye); at.set(focus.x + sin(camYaw) * 2.2, focus.y + 0.35 + (party > 0.9 && party < 9.5 ? 1.2 : 0), focus.z + cos(camYaw) * 2.2); cam.lookAt(at);
    cam.updateMatrixWorld();
    pr.copy(focus).project(cam); hole.set((pr.x + 1) / 2 * W * ratio, (pr.y + 1) / 2 * H * ratio, eye.distanceTo(focus), H * ratio);
  }

  // ---------------------------------------------------------------- every moment
  let bub = 0, zz = 0, twinkle = 0, breath = 4;
  function tick(dt) {
    if (mode === 'toy') { // the forest waits
      clock += dt; K.time.value = clock; clearing.update(dt); uni.glow(lerp(0.12, 1.5, clearing.night())); { const g = uni.gait(); kid.update(dt, { speed: 0, ride: true, gallop: g.gallop, phase: g.phase }); } sound.update(dt); studio.update(); return;
    }
    clock += dt; K.time.value = clock; idle += dt; for (const k in power) power[k] = Math.max(0, power[k] - dt); uni.size = damp(uni.size, power.cupcake > 0 ? 1.95 : 1, 4, dt); if (kidOn) kid.group.scale.setScalar(1 / uni.size); if (power.cupcake > 0 && power.cupcake - dt <= 0) sound.play('shrink');
    let m = {};
    if (mode === 'play') {
      sliding2(dt); if (!ride) stragglers(dt); steering(dt); const p = lead(); if (ride) goal = null;
      if (mount) { mount.t += dt * 2.1; const a = Math.min(1, mount.t), s = uni.seat(); hv.set(0, s.y + 0.0, s.z); s.bone.localToWorld(hv); C.x = lerp(mount.x, hv.x, a); C.z = lerp(mount.z, hv.z, a); C.y = lerp(mount.y, hv.y, a) + sin(a * PI) * 0.7; C.yaw = L.dampAngle(C.yaw, U.yaw, 8, dt); place(C); if (a >= 1) mounted(); }
      else if (ride) { /* the rainbow carries her */ }
      else if (goal && !meal || goal && riding) { if (!turned && clock > 40) $('weatherBtn').classList.add('call-me'); if (goal.puddle && !p.air && !flying) { const q = goal.puddle, far = Math.hypot(q.x - p.x, q.z - p.z); if (far < (riding ? 2.6 : 1.7) + p.sp * 0.12) { p.vy = riding ? 6 : 5; p.air = true; soft = false; p.sp = Math.min(p.sp, far * (riding ? 1.35 : 1.6)); sound.play('jump'); } } const d = Math.hypot(goal.x - p.x, goal.z - p.z), fast = power.carrot > 0 ? 1.55 : 1; let top = riding ? (d < 3.2 ? 2.4 : d < 7.5 ? 5.4 : 9.6) * fast : (d < 4 ? 2.3 : 4.1); if (flying) top = Math.max(top, 6.5); if (walk(p, goal.x, goal.z, top, goal.hold ? 0.5 : 0.45, dt, goal.hold || flying)) { if (!goal.hold) { goal = null; } } }
      else { p.sp = damp(p.sp, flying ? 1.1 : 0, flying ? 1.5 : p.air ? 0.5 : 5, dt); p.turn = 0; } // a jump keeps its speed
      if (!riding && !mount) { if (ride) { place(C); } else { const l = move(C, dt); if (l) sound.play('step'); mushrooms(C); ponds(C, false); place(C); } step += C.sp * dt; if (step > 0.55 && !C.air) { step = 0; side = -side; if (forest.snow > 0.5) { sound.play('crunch'); if (!onLake(C.x, C.z)) weather.print(C.x + cos(C.yaw) * 0.08 * side, C.z - sin(C.yaw) * 0.08 * side, C.yaw, 0.075); } else if (side > 0) sound.play('step'); } m = wander(dt); } else if (mount) m = { look: { x: 0, y: 0.5 } };
      const carry = ride && riding, l = carry ? null : move(U, dt, flying && riding); if (l === 'land') { sound.play('hoof'); if (soft && !flying) { if (!design.wings) { uni.setWings(0); burst(U, 14); } soft = false; } fx.puff(KD.dot, U.x, U.y + 0.1, U.z, { n: 10, color: 0xf3ead2, size: 0.35, spread: 2, up: 0.5, life: 0.6 }); if (wish && wish.what === 'off') getOff(); }
      if (!flying && !carry) mushrooms(U, uni); if (!carry) ponds(U, true); place(U); hooves(U, uni, true); if (riding && Math.random() < dt * 0.1) sound.play('snort'); eating(dt); fallen(dt); starry(dt); partying(dt); babies(dt); m.turn = U.turn;
      if (forest.isNight() && m.rest && (zz -= dt) < 0) { zz = 1.1; const h = uni.headAt(V(0, 0, 0)); fx.puff(KD.sleep, h.x, h.y + 0.35, h.z, { color: 0xe8e2ff, size: 0.36, up: 0.7, spread: 0.15, life: 2.2, drag: 0.3 }); }
      if (power.melon > 0 && (bub -= dt) < 0) { bub = 0.12; uni.mouthAt(mouth); fx.puff(KD.bubble, mouth.x, mouth.y, mouth.z, { n: 2, color: [0xffffff, 0xbfeaff, 0xffd0ea], size: 0.42, up: 1.1, spread: 0.9, life: 3, drag: 0.9 }); if (Math.random() < 0.35) sound.play('bubble'); }
      if (power.carrot > 0 && U.sp > 3 && Math.random() < 0.6) fx.puff(KD.glint, U.x, U.y + 0.7, U.z, { color: [0xffb347, 0xffe98a, 0xffffff], size: 0.42, spread: 0.6, wide: 0.5, life: 0.7 });
      if (flying && (twinkle -= dt) < 0) { twinkle = 0.38; sound.play('flap'); fx.puff(KD.glint, U.x, U.y + 0.8, U.z, { n: 4, color: RB, size: 0.4, spread: 0.6, wide: 0.7, life: 1.1, grav: 0.8 }); }
      if (dinosaurs) dinosaurs.update(dt, p);
      friends.update(dt, { x: p.x, z: p.z, y: p.y, slow: p.sp < 3 }, party || flying && !nearest() ? null : nearest(), forest.night);
    } else { place(U); if ((breath -= dt) < 0) { breath = 5 + Math.random() * 4; uni.play(['nod', 'rear', 'shake'][Math.floor(Math.random() * 3)]); } friends.update(dt, { x: U.x, z: U.z, y: U.y, slow: false }, null, forest.night); m.look = { x: 0.05, y: mode === 'studio' ? clamp(L.wrap(spin), -0.8, 0.8) : 0.6 }; }
    m.speed = mode === 'play' ? U.sp : 0; m.fly = flying && riding; m.air = U.air && !m.fly; uni.update(dt, m); uni.glow(lerp(0.12, 1.5, forest.night)); fx.rainbow(dt, power.lolly > 0 && U.sp > 0.8, U.x - sin(U.yaw) * 0.7 * uni.size, U.y + 0.35 * uni.size, U.z - cos(U.yaw) * 0.7 * uni.size, U.yaw);
    kid.update(dt, { speed: kidOn ? U.sp : ride ? 0 : C.sp, ride: kidOn || !!ride, gallop: kidOn ? uni.gait().gallop * (U.air ? 0 : 1) : 0, phase: uni.gait().phase, air: !kidOn && (C.air || !!mount) && !ride, fly: kidOn && flying });
    setCam(dt); guideHint(); { const b = $('clearingBtn'), off = !canVisit() || !$('tray').hidden; if (b.hidden !== off) b.hidden = off; b.classList.toggle('call-me', !save.creation && everRode); } clearing.roam(dt, clock); { const p = lead(); weather.update(dt, { x: focus.x, y: focus.y, z: focus.z }, clock); coat.update(dt); const cold = forest.snow > 0.45; if (cold !== winter) { winter = cold; uni.scarf(cold); foals.forEach(f => f.b.scarf(cold)); } kid.wear(forest.rain > 0.4 ? 'rain' : cold ? 'snow' : null); kid.fold(flying || !!ride || p.air); if (mode === 'play') { const b = $('bathBtn'), off = !canVisit() || mud < 0.3 || !$('tray').hidden; if (b.hidden !== off) b.hidden = off; } if (gleam > 0) { gleam -= dt; if (Math.random() < dt * 5) { coat.at(Math.floor(Math.random() * coat.want.length), hv); fx.puff(KD.glint, hv.x, hv.y, hv.z, { color: [0xffffff, 0xffe98a], size: 0.36, spread: 0.2, life: 0.7 }); } } } forest.update(dt, focus.x, focus.z, hole); fx.update(dt); sound.update(dt); helping(); studio.update();
  }
  const draw = () => { if (mode === 'toy') clearing.draw(renderer); else renderer.render(scene, cam); };
  let last = 0; function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016), real = (now - last) / 1000; last = now; if (UF.hold) return; pace(real); tick(dt); draw(); }

  document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.sleep(); releaseControls(); } else if (mode !== 'title') sound.wake(); });
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe(game);
  if (dragon) {
    $('paintBtn').setAttribute('aria-label', 'Design the dragon');
    $('callBtn').setAttribute('aria-label', 'Call the dragon');
    canvas.setAttribute('aria-label', 'Dragon Forest');
  }
  // Begin only after the player has picked a world.
  U.y = L.height(U.x, U.z); C.y = L.height(C.x, C.z); size(); seat(true); setCam(1); classes(); requestAnimationFrame(t => { last = t; frame(t); game.classList.remove('loading'); });
  start();

  /** For the tests. */
  UF.game = { player, dinosaurs, U, C, uni, kid, foals, forest, friends, studio, power, renderer, cam, sound, stars: () => stars, tick, call, getOn, getOff, feed, fly, jump, go: (x, z) => { goal = { x, z }; }, draw, clearing, visit, comeBack, save, weather, coat, turnWeather, climb, riding: () => ride, mud: () => mud, screen: (x, y, z) => { const p = V(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }, state: () => ({ mode, riding, flying, got, party, foals: foals.length, design, mind: mind.mode, wish: wish && wish.what, meal: meal && meal.name, goal: !!goal, camYaw, ratio, level, apples: apples.length, idle, kidOn }) };
};
