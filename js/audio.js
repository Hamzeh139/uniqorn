/* Unicorn Forest: every sound is made here. A soft music box, hooves, a whinny, munching, bells. */
(function () {
  'use strict';
  const UF = window.UF;
  UF.Audio = function () {
    const self = { muted: false }; let c = null, out, music, echo, noise, next = 0, step = 0, night = false, chirp = 3;
    const hz = n => 440 * Math.pow(2, (n - 69) / 12);
    /** Browsers only allow sound after a touch. */
    self.wake = () => {
      if (!c) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { c = new A(); } catch (e) { return; }
        const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(c.destination); out = c.createGain(); out.gain.value = self.muted ? 0 : 0.75; out.connect(lim);
        music = c.createGain(); music.gain.value = 0.34; music.connect(out); echo = c.createDelay(1); echo.delayTime.value = 0.34; const fb = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain(); fb.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = 0.35; echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(wet); wet.connect(out);
        noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (c.state !== 'running') c.resume().catch(() => {});
    };
    self.sleep = () => { if (c && c.state === 'running') c.suspend().catch(() => {}); };
    self.mute = m => { self.muted = m; if (c) out.gain.setTargetAtTime(m ? 0 : 0.75, c.currentTime, 0.05); };
    self.night = n => { night = n; };
    const ok = () => c && c.state === 'running' && !self.muted;
    function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    function tone(type, f, t, a, d, v, to, f2) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); env(g, t, a, v, d); o.connect(g); g.connect(to || out); o.start(t); o.stop(t + a + d + 0.05); return g; }
    function hiss(t, d, v, type, f, q, f2) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q || 1; env(g, t, 0.006, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.05); }
    function box(f, t, v, to) { const g = tone('sine', f, t, 0.004, 1.1, v, to || music); g.connect(echo); tone('sine', f * 3.01, t, 0.002, 0.3, v * 0.22, to || music); tone('triangle', f * 2, t, 0.003, 0.5, v * 0.18, to || music); }

    const S = {
      step: t => { hiss(t, 0.05, 0.1, 'lowpass', 700, 1); },
      hoof: t => { const p = 0.9 + Math.random() * 0.25; tone('sine', 210 * p, t, 0.002, 0.07, 0.22, out, 90); hiss(t, 0.04, 0.1, 'bandpass', 1300 * p, 2); },
      pop: t => tone('sine', 420, t, 0.004, 0.09, 0.3, out, 980), tick: t => tone('sine', 760, t, 0.003, 0.08, 0.16, out, 900),
      munch: t => { for (let i = 0; i < 5; i++) { hiss(t + i * 0.2, 0.09, 0.32, 'bandpass', 900 + Math.random() * 700, 1.4); hiss(t + i * 0.2 + 0.05, 0.05, 0.16, 'highpass', 3000, 1); } },
      bell: t => { [0, 0.2, 0.4].forEach((q, i) => { [1, 2.76, 5.4].forEach((m, k) => { const g = tone('sine', 1180 * m * (i % 2 ? 1.12 : 1), t + q, 0.002, 0.8 / (k + 1), 0.15 / (k + 1)); g.connect(echo); }); }); },
      star: t => { [72, 76, 79, 84, 88].forEach((n, i) => box(hz(n + 12), t + i * 0.07, 0.24, out)); },
      note: (t, n) => { box(hz([72, 74, 76, 79, 81, 84, 86][n % 7]), t, 0.4, out); box(hz([76, 77, 79, 83, 84, 88, 91][n % 7]), t + 0.11, 0.3, out); box(hz(96), t + 0.22, 0.14, out); },
      splat: t => { hiss(t, 0.22, 0.5, 'lowpass', 900, 1, 180); tone('sine', 240, t, 0.005, 0.2, 0.4, out, 70); hiss(t + 0.08, 0.3, 0.2, 'bandpass', 1500, 0.8, 500); },
      crunch: t => { hiss(t, 0.06, 0.13, 'bandpass', 2600, 1.2, 1500); hiss(t + 0.05, 0.05, 0.08, 'bandpass', 1900, 1.4); },
      snowpop: (t, n) => { tone('sine', 300 * (1 + (n || 1) * 0.25), t, 0.005, 0.14, 0.3, out, 620 * (1 + (n || 1) * 0.25)); hiss(t, 0.12, 0.16, 'bandpass', 2200, 1); },
      whee: t => { tone('triangle', 420, t, 0.08, 0.9, 0.16, out, 1250); tone('sine', 1250, t + 0.95, 0.03, 0.8, 0.16, out, 380); },
      scrub: t => { hiss(t, 0.09, 0.14, 'bandpass', 1700 + Math.random() * 900, 2.4, 1200); }, shower: t => { hiss(t, 0.16, 0.12, 'highpass', 2600, 0.7); if (Math.random() < 0.3) tone('sine', 700 + Math.random() * 600, t, 0.004, 0.06, 0.07, out, 1500); },
      /** One flower. The higher it grows on the lawn, the higher it sings. */
      petal: (t, n) => box(hz([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84][n % 11]), t, 0.2, out),
      magic: t => { for (let i = 0; i < 12; i++) box(hz(72 + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5)), t + i * 0.045, 0.14, out); },
      boing: t => { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(560, t + 0.35); l.frequency.value = 22; lg.gain.setValueAtTime(70, t); lg.gain.linearRampToValueAtTime(5, t + 0.5); l.connect(lg); lg.connect(o.frequency); env(g, t, 0.01, 0.35, 0.5); o.connect(g); g.connect(out); o.start(t); l.start(t); o.stop(t + 0.6); l.stop(t + 0.6); },
      jump: t => tone('sine', 300, t, 0.01, 0.25, 0.2, out, 720), flap: t => hiss(t, 0.2, 0.13, 'lowpass', 500, 1, 160), splash: t => { hiss(t, 0.35, 0.2, 'bandpass', 1500, 0.8, 500); tone('sine', 500, t + 0.05, 0.01, 0.12, 0.12, out, 950); },
      grow: t => { tone('triangle', 180, t, 0.05, 0.7, 0.25, out, 640); S.magic(t + 0.1); }, shrink: t => tone('triangle', 640, t, 0.03, 0.5, 0.2, out, 200),
      bubble: t => tone('sine', 380 + Math.random() * 300, t, 0.01, 0.1, 0.18, out, 900 + Math.random() * 700),
      squeak: t => { tone('sine', 1300, t, 0.01, 0.08, 0.16, out, 1900); tone('sine', 1500, t + 0.12, 0.01, 0.1, 0.16, out, 2100); },
      quack: t => { for (let i = 0; i < 2; i++) { const o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), q = t + i * 0.19; o.type = 'sawtooth'; o.frequency.setValueAtTime(330, q); o.frequency.exponentialRampToValueAtTime(210, q + 0.13); b.type = 'bandpass'; b.frequency.value = 1150; b.Q.value = 3; env(g, q, 0.01, 0.5, 0.13); o.connect(b); b.connect(g); g.connect(out); o.start(q); o.stop(q + 0.2); } },
      whinny: (t, up) => { // a voice that falls and trembles, through two throats
        const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), g = c.createGain(), d = 0.95, k = up || 1; o.type = 'sawtooth'; o.frequency.setValueAtTime(620 * k, t); o.frequency.linearRampToValueAtTime(1180 * k, t + 0.16); o.frequency.linearRampToValueAtTime(930 * k, t + 0.45); o.frequency.linearRampToValueAtTime(480 * k, t + d);
        v.frequency.setValueAtTime(10, t); v.frequency.linearRampToValueAtTime(15, t + d); vg.gain.setValueAtTime(8, t); vg.gain.linearRampToValueAtTime(120 * k, t + 0.4); vg.gain.linearRampToValueAtTime(70, t + d); v.connect(vg); vg.connect(o.frequency);
        [[1100 * k, 4, 0.5], [2500 * k, 5, 0.26]].forEach(([f, q, a]) => { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = a; o.connect(b); b.connect(bg); bg.connect(g); });
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42, t + 0.07); g.gain.setValueAtTime(0.42, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(out); g.connect(echo); o.start(t); v.start(t); o.stop(t + d + 0.05); v.stop(t + d + 0.05); hiss(t + d - 0.1, 0.25, 0.07, 'bandpass', 900, 1); },
      foal: t => S.whinny(t, 1.55), snort: t => { hiss(t, 0.16, 0.2, 'bandpass', 520, 1.2); hiss(t + 0.18, 0.22, 0.16, 'bandpass', 420, 1.2); },
      party: t => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => box(hz(n + 12), t + i * 0.1, 0.3, out)); [[72, 76, 79], [77, 81, 84], [79, 83, 86], [84, 88, 91]].forEach((ch, i) => ch.forEach(n => box(hz(n), t + 0.9 + i * 0.32, 0.2, out))); },
      rocket: t => { hiss(t, 0.45, 0.14, 'bandpass', 700, 1, 2600); hiss(t + 0.5, 0.4, 0.2, 'lowpass', 1600, 0.7, 200); },
      sun: t => [67, 72, 76, 79].forEach((n, i) => box(hz(n), t + i * 0.12, 0.25, out)), moon: t => [79, 76, 72, 67].forEach((n, i) => box(hz(n), t + i * 0.16, 0.25, out))
    };
    // --- rain on the leaves: one soft noise that never stops while it rains. Little bells when it snows.
    let sky = 0, patter = null; self.weather = k => { sky = k; if (!c) return; if (!patter) { if (k !== 1) return; const s = c.createBufferSource(), b = c.createBiquadFilter(); patter = c.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = 0.4; patter.gain.value = 0; s.connect(b); b.connect(patter); patter.connect(out); s.start(); } patter.gain.setTargetAtTime(k === 1 ? 0.075 : 0, c.currentTime, 0.7); };
    self.play = (name, v) => { if (ok()) S[name](c.currentTime + 0.01, v); };

    // --- the music box: four soft chords, a tune that never quite repeats
    const DAY = [[48, [60, 64, 67, 72, 74, 76]], [45, [60, 64, 69, 72, 74, 76]], [41, [60, 65, 69, 72, 77, 76]], [43, [59, 62, 67, 71, 74, 79]]], beat = () => night ? 0.42 : 0.29;
    let last = 3;
    self.update = dt => {
      if (!ok()) { if (c) next = 0; return; } const now = c.currentTime; if (next < now) next = now + 0.06;
      while (next < now + 0.25) {
        const bar = DAY[Math.floor(step / 8) % 4], s = step % 8, v = night ? 0.75 : 1;
        if (s === 0) { tone('sine', hz(bar[0]), next, 0.05, beat() * 7, 0.3 * v, music); tone('triangle', hz(bar[0] + 12), next, 0.05, beat() * 6, 0.07 * v, music); }
        if (sky === 2 && s % 2 === 0) { hiss(next, 0.05, 0.035, 'highpass', 7500, 1); if (s % 4 === 0) tone('sine', hz(bar[1][0] + 36), next, 0.002, 0.25, 0.03, music); }
        if (s % 2 === 0) box(hz(bar[1][(s / 2) % 3]), next, 0.13 * v, music);
        if (Math.random() < (s % 2 ? 0.28 : 0.6) * (night ? 0.6 : 1) && Math.floor(step / 64) % 3 !== 2) { last = Math.max(0, Math.min(5, last + Math.floor(Math.random() * 4) - 1 - (last > 3 ? 1 : 0))); box(hz(bar[1][last] + 12), next, 0.2 * v, music); }
        step++; next += beat();
      }
      chirp -= dt; if (chirp < 0) { chirp = 2.5 + Math.random() * 6; const t = now + 0.02; if (night) for (let i = 0; i < 6; i++) tone('sine', 4300, t + i * 0.055, 0.008, 0.03, 0.02); else { const f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone('sine', f, t + i * 0.13, 0.01, 0.08, 0.035, out, f * (1.15 + Math.random() * 0.3)); } }
    };
    self.state = () => c ? c.state : 'none';
    return self;
  };
})();
