'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const read = path => fs.readFileSync(__dirname + '/../' + path, 'utf8');
const scope = 'https://example.org/uniqorn/';
const url = input => new URL(input.url || input, scope).href;

// Exercise the worker's handlers with an in-memory CacheStorage and no live requests.
async function install(fetch) {
  const events = {}, files = new Map(), names = new Set(['unicorn-forest-1', 'another-app']);
  let skipped = false;
  const self = {
    registration: { scope }, clients: { claim() {} },
    addEventListener(type, fn) { events[type] = fn; },
    skipWaiting() { skipped = true; }
  };
  const cache = {
    async addAll(inputs) { for (const input of inputs) files.set(url(input), { ok: true, url: url(input) }); },
    async put(input, response) { files.set(url(input), response); },
    async match(input, opts) { const key = new URL(url(input)); if (opts?.ignoreSearch) key.search = ''; return files.get(key.href); }
  };
  const caches = {
    async open(name) { names.add(name); return cache; },
    async keys() { return [...names]; },
    async delete(name) { return names.delete(name); },
    match: cache.match
  };
  vm.runInNewContext(read('sw.js'), {
    self, caches, fetch, location: new URL('sw.js', scope), URL, Request, Response, setTimeout: fn => fn()
  });
  let pending;
  for (const type of ['install', 'activate']) {
    events[type]({ waitUntil(promise) { pending = promise; } });
    await pending;
  }
  return { names, files, skipped, load(path, method = 'GET') {
    let reply;
    events.fetch({ request: new Request(url(path), { method }), respondWith(promise) { reply = promise; } });
    return reply;
  } };
}

test('both entry points, scripts, style and installed icons work offline under a Pages subdirectory', async () => {
  const { load } = await install(async () => { throw Error('offline'); });
  const scripts = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const choices = [...read('index.html').matchAll(/<img src="([^"]+)"/g)].map(m => m[1]);
  assert.equal(choices.length, 2);
  const icons = JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src);
  for (const path of ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', ...scripts, ...icons, ...choices]) {
    assert.equal((await load(path))?.ok, true, path);
    if (path !== './' && !path.startsWith('https:')) assert.ok(fs.existsSync(__dirname + '/../' + path), path);
  }
});

test('cached game starts without waiting for a flaky network or mixing releases', async () => {
  let requests = 0;
  const { load, names, skipped } = await install(async () => { requests++; return new Response('', { status: 503 }); });
  assert.equal((await load('./?home')).ok, true);
  assert.equal((await load('js/play.js')).ok, true);
  assert.equal(requests, 0);
  assert.equal(skipped, false);
  assert.equal(names.has('unicorn-forest-1'), false);
  assert.equal(names.has('another-app'), true);
});

test('other sites on the same host and non-game requests bypass the worker', async () => {
  const { load } = await install(async () => new Response());
  assert.equal(load('/other/index.html'), undefined);
  assert.equal(load('unknown.js'), undefined);
  assert.equal(load('./', 'POST'), undefined);
});

test('a missing cache entry can still load online', async () => {
  const { files, load } = await install(async req => new Response(req.url));
  files.delete(url('js/play.js'));
  assert.equal(await (await load('js/play.js')).text(), url('js/play.js'));
});
