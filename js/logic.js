/* Unicorn Forest: pure rules. No drawing here, so Node can test it. */
(function (root) {
  'use strict';
  const UF = root.UF = root.UF || {}, L = UF.logic = {};

  // ---------------------------------------------------------------- numbers
  L.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  L.lerp = (a, b, t) => a + (b - a) * t;
  L.smooth = (a, b, x) => { const t = L.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /** Move a toward b so that it feels the same at every frame rate. */
  L.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  L.wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
  L.dampAngle = (a, b, k, dt) => a + L.wrap(b - a) * (1 - Math.exp(-k * dt));
  L.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------- the land
  L.EDGE = 86; // she can go this far from the middle
  L.PONDS = [ // hair: which hair colour the pond gives. The lake gives none: ducks live there.
    { id: 'lake', x: 24, z: -10, r: 9, hair: -1, color: 0x7fd4ff },
    { id: 'pink', x: -21, z: -13, r: 3.6, hair: 0, color: 0xff7ab8 },
    { id: 'blue', x: -12, z: 24, r: 3.6, hair: 2, color: 0x5aa9ff },
    { id: 'gold', x: 15, z: 22, r: 3.6, hair: 5, color: 0xffd23f },
    { id: 'purple', x: 58, z: 28, r: 4.2, hair: 1, color: 0xa86bff },
    { id: 'mint', x: -60, z: -26, r: 4.2, hair: 3, color: 0x35dcc4 },
    { id: 'rainbow', x: 6, z: -67, r: 5.2, hair: 8, color: 0xffffff }
  ];
  /** The family clearing: beside the first path, in the first picture. No tree grows this close to the middle. */
  L.CLEARING = { x: -5.3, z: 9.2, r: 3.3 };
  /** Puddles that grow when it rains: four near the start, six along the path. */
  L.PUDDLES = [[-1.8, 3.4, 1.1], [6.8, 0.6, 1.3], [-7.2, -2.2, 1.2], [1.4, -7, 1.4]].concat([0.35, 1.45, 2.5, 3.55, 4.75, 5.8].map((a, i) => { const r = 42 + 5 * Math.sin(3 * a + 1) + 3 * Math.sin(5 * a); return [Math.cos(a) * r, Math.sin(a) * r, 1.15 + (i % 3) * 0.12]; })).map(([x, z, r]) => ({ x, z, r }));
  /** Heaps of snow that want to become somebody. */
  L.HEAPS = [{ x: 6.4, z: 5.0 }, { x: -11, z: 2.6 }, { x: -3.4, z: -10.5 }];
  /** The rainbow slide: from one foot to the other over the open meadow. */
  L.SLIDE = { a: [-0.6, 13.6], b: [11.9, 7.4], high: 5.6 };
  L.slideAt = u => { const { a, b, high } = L.SLIDE, x = L.lerp(a[0], b[0], u), z = L.lerp(a[1], b[1], u), g = L.lerp(L.height(a[0], a[1]), L.height(b[0], b[1]), u); return { x, z, y: g + high * 4 * u * (1 - u), rise: high * 4 * (1 - 2 * u) / Math.hypot(b[0] - a[0], b[1] - a[1]) }; };
  L.SPOTS = { apple: { x: -27, z: 7, r: 6 }, mushrooms: { x: -3, z: -26, r: 6 }, mushrooms2: { x: -22, z: 62, r: 6 } };

  const S = L.smooth;
  function base(x, z) { return 1.3 * Math.sin(x * 0.042 + 0.7) * Math.cos(z * 0.047 - 0.4) + 0.55 * Math.sin(x * 0.093 + z * 0.071); }
  L.PONDS.forEach(p => { p.level = base(p.x, p.z) - 0.15; p.water = p.level - 0.1; });
  L.height = (x, z) => {
    let h = base(x, z) + S(84, 130, Math.hypot(x, z)) * 10;
    for (const p of L.PONDS) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d > p.r + 7) continue;
      h = L.lerp(h, p.level - 0.5 * (1 - S(p.r * 0.35, p.r + 2.4, d)), 1 - S(p.r, p.r + 7, d));
    }
    return h;
  };
  L.pathR = a => 42 + 5 * Math.sin(3 * a + 1) + 3 * Math.sin(5 * a);
  L.pathDist = (x, z) => Math.abs(Math.hypot(x, z) - L.pathR(Math.atan2(z, x)));
  /** The same land for the graphics card. Written from the same numbers, so grass and feet always meet the ground. */
  const f = n => { const s = String(+n.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
  L.GLSL = 'float landH(vec2 p){float h=1.3*sin(p.x*.042+.7)*cos(p.y*.047-.4)+.55*sin(p.x*.093+p.y*.071)+smoothstep(84.,130.,length(p))*10.;float d;\n' +
    L.PONDS.map(p => `d=distance(p,vec2(${f(p.x)},${f(p.z)}));h=mix(h,${f(p.level)}-.5*(1.-smoothstep(${f(p.r * 0.35)},${f(p.r + 2.4)},d)),1.-smoothstep(${f(p.r)},${f(p.r + 7)},d));`).join('\n') + 'return h;}\n' +
    'float pathD(vec2 p){float a=atan(p.y,p.x);return abs(length(p)-(42.+5.*sin(3.*a+1.)+3.*sin(5.*a)));}\n' +
    'float pondD(vec2 p){float d=99.;' + L.PONDS.map(p => `d=min(d,distance(p,vec2(${f(p.x)},${f(p.z)}))-${f(p.r)});`).join('') + 'return d;}\n';
  L.pondAt = (x, z) => L.PONDS.find(p => Math.hypot(x - p.x, z - p.z) < p.r - 0.3) || null;

  /** Where a tapped line of sight meets the ground. o, d: arrays of three. */
  L.hitGround = (o, d, far) => {
    let t = 0, last = 0;
    for (let i = 0; i < 160; i++) {
      const y = o[1] + d[1] * t - L.height(o[0] + d[0] * t, o[2] + d[2] * t);
      if (y < 0) { // step back and halve
        let a = last, b = t;
        for (let j = 0; j < 12; j++) { const m = (a + b) / 2; if (o[1] + d[1] * m < L.height(o[0] + d[0] * m, o[2] + d[2] * m)) b = m; else a = m; }
        return [o[0] + d[0] * a, o[2] + d[2] * a];
      }
      last = t; t += Math.max(0.3, y * 0.6);
      if (t > far) break;
    }
    return null;
  };

  /** Trees: a thick wall outside, room to ride inside. */
  L.trees = seed => {
    const r = L.rng(seed), out = [], cell = new Map(), C = 4, key = (a, b) => a * 1000 + b;
    const free = (x, z, gap) => {
      const cx = Math.floor(x / C), cz = Math.floor(z / C), n = Math.ceil(gap / C);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const t of cell.get(key(cx + i, cz + j)) || []) if (Math.hypot(t.x - x, t.z - z) < gap) return false;
      return true;
    };
    for (let i = 0; i < 9000; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 122, x = Math.cos(a) * d, z = Math.sin(a) * d, wall = d > L.EDGE + 3;
      if (d < 15 || (d > L.EDGE - 3 && !wall)) continue;
      if (L.pathDist(x, z) < 4.2) continue;
      if (L.PONDS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 4)) continue;
      if (Object.values(L.SPOTS).some(p => Math.hypot(x - p.x, z - p.z) < p.r + 2.5)) continue;
      if (!free(x, z, wall ? 4.1 + (d - L.EDGE) * 0.05 : 8.5)) continue;
      const t = { x, z, kind: r() < 0.5 ? 0 : r() < 0.62 ? 1 : 2, size: (wall ? 1.05 : 0.8) + r() * 0.5, turn: r() * 6.28, tint: r(), wall };
      out.push(t);
      const k = key(Math.floor(x / C), Math.floor(z / C)); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(t);
    }
    return out;
  };

  // Aim just outside the nearest trunk on an automatic walk. Recheck as the target moves.
  L.routeAngle = (p, dx, dz, solids) => {
    const heading = Math.atan2(dx, dz), distance = Math.hypot(dx, dz);
    if (!distance) return heading;
    const ux = dx / distance, uz = dz / distance;
    let nearest = distance, angle = heading;
    for (const s of solids) {
      const x = s.x - p.x, z = s.z - p.z, along = x * ux + z * uz;
      if (along <= 0 || along >= nearest) continue;
      const side = x * uz - z * ux, clearance = p.r + s.r;
      if (Math.abs(side) >= clearance || Math.hypot(dx - x, dz - z) < clearance) continue;
      nearest = along;
      const tangent = Math.asin(Math.min(1, (clearance + 0.35) / Math.hypot(x, z)));
      angle = Math.atan2(x, z) + (side > 0 ? -tangent : tangent);
    }
    return angle;
  };

  /** Seven open places for the stars, well spread, the first ones close to the middle. */
  L.starSpots = (seed, trees) => {
    const r = L.rng(seed), out = [];
    for (let i = 0; i < 7; i++) {
      const near = 11 + i * 7.5; let best = null, score = -1;
      for (let j = 0; j < 60; j++) {
        const a = r() * Math.PI * 2, d = Math.min(L.EDGE - 8, near + r() * 9), x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (L.PONDS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 2)) continue;
        if (trees.some(t => !t.wall && Math.hypot(x - t.x, z - t.z) < 3.4)) continue;
        if (Object.values(L.SPOTS).some(p => Math.hypot(x - p.x, z - p.z) < p.r)) continue;
        let s = 60; for (const o of out) s = Math.min(s, Math.hypot(o.x - x, o.z - z));
        if (s > score) { score = s; best = { x, z }; }
      }
      out.push(best || { x: near, z: 0 });
    }
    return out;
  };

  // ---------------------------------------------------------------- designs
  const D = L.PARTS = {
    body: ['#fff4fa', '#ffb0d3', '#cfb4ff', '#a6d8ff', '#a8eccb', '#ffe48f', '#ffc09a', '#ff8fa6', '#8f7ae6', '#5b5478', 'rainbow'],
    hair: [ // from root to tip, or from the first lock to the last
      ['#ff4f9a', '#ff9ccb'], ['#8e4dff', '#c79bff'], ['#2f8cff', '#8fd0ff'], ['#12c4b8', '#8df5dc'], ['#4cc551', '#b9f27a'],
      ['#ffbe1f', '#ffe98a'], ['#ff7a2e', '#ffc073'], ['#ffffff', '#e6dcff'],
      ['#ff4d6d', '#ff9a3d', '#ffdf3f', '#5fd365', '#3fb2ff', '#8a63ff', '#ff6cc4'], ['#ff7fc0', '#c79bff', '#74cfff'], ['#ffe25a', '#ff9a4d', '#ff5c93', '#a55cff'], ['#3b3560', '#6f5cd6', '#ff7ad0']],
    horn: [['#ffd34d', '#fff0a8'], ['#ff7fbf', '#ffd6ea'], ['#7cc8ff', '#e0f5ff'], ['#b58cff', '#eadcff'], ['#ff5d73', '#ffb347', '#ffe45c', '#6fdc7a', '#55b8ff', '#a274ff']],
    shape: 3, style: 4, pattern: 5, hat: 5, wings: 4, kid: 6
  };
  L.count = k => typeof D[k] === 'number' ? D[k] : D[k].length;
  L.DEFAULT = { body: 0, shape: 0, hair: 8, style: 0, horn: 0, pattern: 0, hat: 0, wings: 0, kid: 0 };
  /** Whatever was saved, or damaged, comes back as a design that can be drawn. */
  L.fixDesign = d => { const o = {}; for (const k in L.DEFAULT) { const v = d && d[k]; o[k] = Number.isInteger(v) && v >= 0 && v < L.count(k) ? v : L.DEFAULT[k]; } return o; };
  L.surprise = (r, old) => { const o = {}; for (const k in L.DEFAULT) o[k] = Math.floor(r() * L.count(k)); if (old) { o.kid = old.kid; if (o.body === old.body) o.body = (o.body + 1) % L.count('body'); if (o.hair === old.hair) o.hair = (o.hair + 1) % L.count('hair'); } return o; };

  L.PLAYERS = {
    girl: { key: 'unicorn-forest', design: L.DEFAULT },
    boy: { key: 'dragon-forest', design: { ...L.DEFAULT, body: 4, hair: 5, wings: 2, kid: 5 } }
  };

  // Save the reward and next seed together before any celebration can be interrupted.
  L.collectStar = (save, index, random) => {
    save.stars |= 1 << index;
    if (save.stars !== 127) return null;
    save.stars = 0;
    save.round++;
    if (save.foals.length >= 5) {
      save.decorations = Math.min(7, (save.decorations || 0) + 1);
      return null;
    }
    const baby = { ...L.surprise(random), shape: 1, hat: random() < 0.5 ? 0 : Math.floor(random() * 4), style: Math.floor(random() * 4) };
    save.foals.push(baby);
    return baby;
  };

  const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  // Record the drawing by distance, independent of the speed of a finger or the device.
  L.flowerPath = raw => {
    const path = raw.map(([x,z]) => [L.clamp(x,-4,4), L.clamp(z,-2.6,2.6)]);
    if (!path.length) return [];
    const lengths = [0];
    for (let i=1; i<path.length; i++) lengths.push(lengths[i-1]+distance(path[i-1],path[i]));
    const total = lengths[lengths.length-1];
    if (total < 0.45) {
      const x = L.clamp(path[0][0],-2.75,2.75), z = L.clamp(path[0][1],-1.35,1.35);
      return Array.from({length: 29}, (_,i) => [x+1.2*Math.cos(i*Math.PI/14), z+1.2*Math.sin(i*Math.PI/14)]);
    }
    const steps = Math.min(47, Math.ceil(total / 0.21));
    const result = [path[0]];
    for (let n=1, i=1; n<steps; n++) {
      const at = total * n / steps;
      while (lengths[i] < at) i++;
      const t = (at-lengths[i-1]) / (lengths[i]-lengths[i-1]);
      result.push(path[i].map((v,j) => L.lerp(path[i-1][j],v,t)));
    }
    result.push(path[path.length-1]);
    return result;
  };

  const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
  L.flowerGag = points => {
    if (points.length < 4) return 'bounce';
    if (distance(points[0],points[points.length-1]) < 0.65 && points.some(p => distance(p,points[0]) > 1)) return 'loop';
    for (let i=1; i<points.length; i++) for (let j=i+3; j<points.length; j++) {
      const a=points[i-1], b=points[i], c=points[j-1], d=points[j];
      if (cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0) return 'cross';
    }
    // Sample broad turns to avoid classifying small hand tremors as zigzags.
    let last = 0;
    for (let i=3; i<points.length-3; i++) {
      const turn = cross(points[i-3],points[i],points[i+3]);
      if (Math.abs(turn)<0.17) continue;
      if (last * turn < 0) return 'zigzag';
      last = turn;
    }
    return 'bounce';
  };

  L.SPECIES = ['longneck','stegosaur','triceratops'];
  L.stampClay = (c,type) => ({ figures: [...(c ? c.figures : []),type].slice(-3), moves: [] });
  L.moveClay = (c,type) => ({ figures: c.figures.slice(), moves: [...c.moves,type].slice(-6) });
  function readCreation(c, player) {
    if (!c || typeof c !== 'object') return null;
    if (player === 'boy') {
      const valid = (items,limit) => Array.isArray(items) && items.length<=limit && items.every(t => L.SPECIES.includes(t));
      if (!valid(c.figures,3) || !c.figures.length || !valid(c.moves,6) || c.moves.some(t => !c.figures.includes(t))) return null;
      return {figures:c.figures, moves:c.moves};
    }
    if (!Array.isArray(c.points) || c.points.length<2 || c.points.length>48 ||
        !Number.isInteger(c.color) || c.color<0 || c.color>=L.count('hair')) return null;
    if (!c.points.every(p => Array.isArray(p) && p.length===2 && p.every(Number.isFinite) &&
        Math.abs(p[0])<=4 && Math.abs(p[1])<=2.6) || c.points.every(p => distance(p,c.points[0])<0.001)) return null;
    return {points:c.points, color:c.color};
  }
  L.readSave = (raw, player = 'girl') => {
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) data = {};
    return {
      design: data.design ? L.fixDesign(data.design) : null,
      foals: Array.isArray(data.foals) ? data.foals.slice(0, 5).map(L.fixDesign) : [],
      mute: !!data.mute,
      creation: readCreation(data.creation, player),
      decorations: Number.isInteger(data.decorations) && data.decorations >= 0 && data.decorations <= 7 ? data.decorations : 0,
      stars: Number.isInteger(data.stars) && data.stars >= 0 && data.stars < 127 ? data.stars : 0,
      round: Number.isSafeInteger(data.round) && data.round >= 0 ? data.round : 0
    };
  };

  L.FOODS = ['apple', 'carrot', 'cupcake', 'melon', 'lolly'];
  L.RAINBOW = [0xff4d6d, 0xff9a3d, 0xffdf3f, 0x5fd365, 0x3fb2ff, 0x5b6cff, 0xa863ff];

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
