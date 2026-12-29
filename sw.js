/* Unicorn Forest: play without internet after the first visit. The newest version from the net always comes first. */
'use strict';
const NAME = 'unicorn-forest-1', THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.159.0/three.min.js';
const FILES = ['./', 'css/style.css', 'manifest.webmanifest', 'img/icon-192.png', THREE].concat(['logic', 'kit', 'unicorn', 'kid', 'fx', 'audio', 'forest', 'friends', 'studio', 'play'].map(n => 'js/' + n + '.js'));
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('unicorn-forest-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), mine = u.origin === location.origin || u.href === THREE || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || !mine) return;
  const get = fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(NAME).then(c => c.put(e.request, copy)); } return r; });
  // On a slow connection the saved copy is used after four seconds.
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(Promise.race([get, new Promise(r => setTimeout(r, 4000)).then(saved).then(r => r || get)]).catch(() => saved().then(r => r || Response.error())));
});
