/* Python Lab: păstrează pe telefon doar fișierele site-ului, ca aplicația să se deschidă și fără internet.
 * Cererile către server (Google Apps Script) și către CDN sunt pe alte domenii și trec direct prin rețea:
 * numele, rezultatele, parolele și tokenurile nu ajung niciodată în acest cache. */
'use strict';
const PREFIX = 'pythonlab-';            // unic pentru fiecare aplicație de pe ivailc.github.io
const CACHE = PREFIX + 'v1';
const FILES = ['./', 'index.html', 'admin.html', 'pwa.js', 'manifest.webmanifest', 'manifest-admin.webmanifest',
               'icons/icon-192.png', 'icons/icon-512.png', 'icons/admin-192.png', 'icons/admin-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys
      .filter(function (k) { return k.startsWith(PREFIX) && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// întâi rețeaua (mereu ultima versiune), apoi copia păstrată
self.addEventListener('fetch', function (e) {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin ||
      !url.href.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) {
      const copy = r.clone();
      e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(url.origin + url.pathname, copy); }));
    }
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true })
      .then(function (r) { return r || Response.error(); });
  }));
});
