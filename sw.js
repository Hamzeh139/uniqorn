/* Unicorn Forest: install one complete version, then play it without waiting for the network. */
'use strict';
// Bump VERSION whenever a game file changes. Let open tabs finish on their current version.
const VERSION = 5, PREFIX = 'unicorn-forest-' + self.registration.scope + ':', NAME = PREFIX + VERSION;
const FILES = new Set([
  './', 'index.html', 'img/girl.webp', 'img/boy.webp', 'css/style.css', 'manifest.webmanifest', 'img/icon-192.png', 'img/icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.159.0/three.min.js',
  ...['logic', 'kit', 'unicorn', 'dragon', 'dinosaurs', 'kid', 'fx', 'audio', 'forest', 'friends', 'studio', 'stage', 'parade', 'clay', 'castle', 'weather', 'bath', 'clearing', 'play', 'start'].map(n => 'js/' + n + '.js')
].map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', e => {
  const requests = Array.from(FILES, url => new Request(url, { cache: 'reload' }));
  e.waitUntil(caches.open(NAME).then(cache => cache.addAll(requests)));
});

async function activate() {
  for (const name of await caches.keys()) {
    if (name === 'unicorn-forest-1' || (name.startsWith(PREFIX) && name !== NAME)) await caches.delete(name);
  }
  await self.clients.claim();
}
self.addEventListener('activate', e => e.waitUntil(activate()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  url.search = '';
  if (!FILES.has(url.href)) return;
  const saved = caches.open(NAME).then(cache => cache.match(url.href)).catch(() => undefined);
  e.respondWith(saved.then(response => response || fetch(e.request)));
});
