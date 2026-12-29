'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), L = require('../js/logic.js');

test('a single tap at any corner makes a complete, playable flower loop', () => {
  for (const point of [[4, 2.6], [-4, -2.6], [0, 0]]) {
    const path = L.flowerPath([point, point]);
    assert.equal(L.flowerGag(path), 'loop');
    assert.ok(path.length > 8 && path.length <= 48);
    assert.ok(path.every(([x, z]) => Math.abs(x) <= 4 && Math.abs(z) <= 2.6));
  }
});

test('bounded distance-based sampling keeps both ends and recognises the drawings', () => {
  const path = L.flowerPath(Array.from({length: 2001}, (_, i) => [i / 250 - 4, 0]));
  assert.ok(path.length <= 48);
  assert.deepEqual(path[0], [-4, 0]);
  assert.deepEqual(path.at(-1), [4, 0]);
  assert.equal(L.flowerGag(path), 'bounce');
  assert.equal(L.flowerGag(L.flowerPath([[-3,-1],[3,1],[3,-1],[-3,1]])), 'cross');
  assert.equal(L.flowerGag(L.flowerPath([[-3,1],[-1,-1],[1,1],[3,-1]])), 'zigzag');
});

test('clay keeps only the latest three figures and six moves including repeats', () => {
  let c = null;
  for (const t of ['longneck','stegosaur','triceratops','stegosaur']) c = L.stampClay(c,t);
  assert.deepEqual(c.figures,['stegosaur','triceratops','stegosaur']);
  for (let i=0;i<8;i++) c = L.moveClay(c,'stegosaur');
  assert.deepEqual(c.moves,Array(6).fill('stegosaur'));
  assert.deepEqual(L.stampClay(c,'longneck').moves,[]);
  assert.deepEqual(L.readSave(JSON.stringify({creation:c}), 'boy').creation,c);
  assert.equal(L.readSave(JSON.stringify({creation:c}), 'girl').creation,null);
});

test('V2 progress survives migration and malformed V3 fields', () => {
  const before = { design:L.DEFAULT, mute:true, foals:[L.DEFAULT], stars:63, round:9 };
  const creation = {color:8,points:L.flowerPath([[3,1],[-2,0]])};
  const read = (c, p='girl') => L.readSave(JSON.stringify({...before,creation:c,decorations:44}),p);
  assert.deepEqual(read(creation).creation, creation);
  for (const bad of [{points:[[0,8],[4,5]],color:3}, {points:Array(200).fill([1,0]),color:0}, {figures:['x'],moves:[]}, null]) {
    assert.deepEqual(read(bad), {...before,creation:null,decorations:0});
  }
  assert.equal(read({figures:['longneck'],moves:['bad']},'boy').creation,null);
});

test('the fifth baby and the first decoration are separate saves, capped at seven', () => {
  const save = L.readSave(JSON.stringify({foals:Array(4).fill(L.DEFAULT),stars:63,round:4}));
  assert.ok(L.collectStar(save,6,L.rng(8)));
  assert.equal(save.decorations,0);
  for (let i=1;i<=9;i++) {
    for(let k=0;k<7;k++) L.collectStar(save,k,Math.random);
    const restored = L.readSave(JSON.stringify(save));
    assert.equal(restored.decorations,Math.min(7,i));
    assert.equal(restored.foals.length,5);
    assert.equal(restored.round,5+i);
    assert.equal(restored.stars,0);
  }
});

test('the game uses nothing that an iPad with iOS 15.0 does not know', () => {
  const fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '../js');
  for (const file of fs.readdirSync(dir)) {
    const found = fs.readFileSync(path.join(dir, file), 'utf8').match(/\.at\(-|\.findLast(Index)?\(|structuredClone\(|Object\.hasOwn\(|\.toSorted\(|\.toReversed\(|\(\?<[=!]/);
    assert.equal(found && found[0], null, file);
  }
});

test('puddles, snow heaps and the rainbow slide stand in open places', () => {
  const trees = L.trees(7), dry = (x, z, r) => L.PONDS.every(p => Math.hypot(p.x - x, p.z - z) > p.r + r), free = (x, z, r) => trees.every(t => Math.hypot(t.x - x, t.z - z) > r);
  assert.equal(L.PUDDLES.length, 10);
  for (const p of L.PUDDLES) { assert.ok(dry(p.x, p.z, p.r), 'puddle in a pond'); assert.ok(free(p.x, p.z, p.r + 0.7), 'puddle under a tree'); assert.ok(Math.hypot(p.x, p.z) < L.EDGE - 4); }
  for (const h of L.HEAPS) { assert.ok(dry(h.x, h.z, 1.5)); assert.ok(free(h.x, h.z, 2.5)); assert.ok(Math.hypot(h.x - L.CLEARING.x, h.z - L.CLEARING.z) > L.CLEARING.r + 1); for (const p of L.PUDDLES) assert.ok(Math.hypot(h.x - p.x, h.z - p.z) > p.r + 1); }
  const { a, b, high } = L.SLIDE; for (const f of [a, b]) { assert.ok(dry(f[0], f[1], 2)); assert.ok(free(f[0], f[1], 1.6)); }
  for (const [u, f] of [[0, a], [1, b]]) { const p = L.slideAt(u); assert.ok(Math.hypot(p.x - f[0], p.z - f[1]) < 1e-9); assert.ok(Math.abs(p.y - L.height(f[0], f[1])) < 1e-9, 'it starts and ends on the ground'); }
  for (let u = 0.12; u < 0.89; u += 0.04) { const p = L.slideAt(u); assert.ok(p.y > L.height(p.x, p.z) + 0.6, 'never through the ground'); } assert.ok(Math.abs(L.slideAt(0.5).rise) < 1e-9 && L.slideAt(0.5).y > high);
});
