/* Run with: node --test */
'use strict';
const test = require('node:test'), assert = require('node:assert'), L = require('../js/logic.js');

test('designs: anything saved comes back drawable', () => {
  for (const bad of [null, undefined, 7, {}, { body: 99 }, { hair: -1 }, { style: 'x' }, { hat: 1.5 }]) {
    const d = L.fixDesign(bad);
    for (const k in L.DEFAULT) assert.ok(d[k] >= 0 && d[k] < L.count(k), k);
  }
  const good = { body: 3, shape: 1, hair: 4, style: 2, horn: 1, pattern: 3, hat: 2, wings: 1, kid: 5 };
  assert.deepEqual(L.fixDesign(good), good);
});
test('the surprise always changes body and hair and keeps the child', () => {
  const r = L.rng(3); let d = L.DEFAULT;
  for (let i = 0; i < 300; i++) { const n = L.surprise(r, d); assert.notEqual(n.body, d.body); assert.notEqual(n.hair, d.hair); assert.equal(n.kid, d.kid); assert.deepEqual(L.fixDesign(n), n); d = n; }
});
test('ponds hold their water and stay off the path', () => {
  for (const p of L.PONDS) {
    assert.ok(L.height(p.x, p.z) < p.water - 0.2, p.id + ' is deep in the middle');
    for (let a = 0; a < 6.28; a += 0.3) { // no island inside, and at the rim the water lies close to the ground
      for (let d = 0; d <= p.r; d += 0.4) assert.ok(L.height(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d) < p.water, p.id + ' is wet at ' + d);
      assert.ok(p.water - L.height(p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r) < 0.3, p.id + ' does not float');
    }
    for (let a = 0; a < 6.28; a += 0.1) assert.ok(L.pathDist(p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r) > 2, p.id + ' is off the path');
    assert.ok(p.hair < L.count('hair'));
  }
});
test('trees leave the path, the ponds and the start free, and close the forest', () => {
  const t = L.trees(7);
  for (const q of t) { assert.ok(L.pathDist(q.x, q.z) > 4); assert.ok(Math.hypot(q.x, q.z) >= 15); }
  const inside = t.filter(q => !q.wall).length, wall = t.length - inside;
  assert.ok(inside > 50 && inside < 200, 'inside ' + inside); assert.ok(wall > 200 && wall < 700, 'wall ' + wall);
});
test('seven stars can always be reached', () => {
  const t = L.trees(7);
  for (let s = 0; s < 40; s++) {
    const a = L.starSpots(s, t); assert.equal(a.length, 7);
    for (const p of a) { assert.ok(Math.hypot(p.x, p.z) < L.EDGE - 4); assert.ok(!L.pondAt(p.x, p.z)); assert.ok(t.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 2)); }
    for (let i = 0; i < 7; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z) > 6);
  }
});
test('a tap finds the ground', () => {
  const n = Math.hypot(0, -0.4, 1), p = L.hitGround([3, 6, -8], [0, -0.4 / n, 1 / n], 200);
  assert.ok(p); assert.ok(Math.abs(6 + (-0.4) * (p[1] + 8) - L.height(p[0], p[1])) < 0.05);
  assert.equal(L.hitGround([0, 6, 0], [0, 1, 0], 100), null);
});
test('angles take the short way', () => { assert.ok(Math.abs(L.wrap(6.1) - (6.1 - 2 * Math.PI)) < 1e-9); assert.ok(L.dampAngle(3, -3, 5, 0.1) > 3); });

test('saved progress handles broken data and preserves valid designs and foals', () => {
  const empty = { design: null, foals: [], mute: false, round: 0, stars: 0, creation: null, decorations: 0 };
  for (const bad of ['true', '5', '"oops"', 'null', '[]', '{']) {
    assert.deepEqual(L.readSave(bad), empty);
  }
  const save = L.readSave(JSON.stringify({ design: { kid: 2 }, foals: Array(8).fill({ hair: 3 }), mute: true, round: 4 }));
  assert.equal(save.design.kid, 2);
  assert.equal(save.foals.length, 5);
  assert.equal(save.foals[0].hair, 3);
  assert.equal(save.mute, true);
  assert.equal(save.round, 4);
});

test('steering avoids the first trunk in the way, leaving a clear path alone', () => {
  const p = { x: 0, z: 0, r: 0.62 }, tree = { x: 0, z: 3, r: 0.6 };
  assert.equal(L.routeAngle(p, 0, 9, []), 0);
  assert.equal(L.routeAngle(p, 0, 2, [tree]), 0);
  assert.equal(L.routeAngle(p, 0, 9, [{ ...tree, x: 2 }]), 0);
  const angle = L.routeAngle(p, 0, 9, [{ ...tree, z: 7 }, tree]);
  assert.ok(Math.abs(Math.sin(angle)) * 3 > p.r + tree.r);
  assert.ok(L.routeAngle(p, 0, 9, [{ ...tree, x: 0.4 }]) < 0);
});

test('the girl keeps the original save and the boy gets a separate dragon', () => {
  const {girl, boy} = L.PLAYERS;
  assert.equal(girl.key, 'unicorn-forest');
  assert.notEqual(boy.key, girl.key);
  assert.deepEqual(girl.design, L.DEFAULT);
  assert.equal(boy.design.kid, 5);
  assert.deepEqual(L.fixDesign(boy.design), boy.design);
});

test('independent rainbow progress survives reload and awards exactly once at seven', () => {
  const save = L.readSave(null);
  for (const i of [6, 2, 1, 5, 3, 4]) L.collectStar(save, i, Math.random);
  const restored = L.readSave(JSON.stringify(save));
  assert.equal(restored.stars, 126);
  assert.equal(L.collectStar(restored, 2, Math.random), null);
  const baby = L.collectStar(restored, 0, L.rng(7));
  const next = L.readSave(JSON.stringify(restored));
  assert.deepEqual(next.foals, [baby]);
  assert.equal(next.stars, 0);
  assert.equal(next.round, 1);
  assert.equal(L.readSave('{"stars":127}').stars, 0);
  assert.equal(L.readSave('{"stars":-1}').stars, 0);
  for (let i = 0; i < 42; i++) L.collectStar(next, i % 7, L.rng(i));
  assert.equal(next.foals.length, 5);
  assert.equal(next.round, 7);
});
