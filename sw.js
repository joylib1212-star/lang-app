// Lang App Service Worker
// Cache-first strategy for static assets. Bump CACHE version when files change.

const CACHE = 'lang-app-cache-v1';

const PRECACHE = [
  './',
  './index.html',
  './study.html',
  './test.html',
  './review.html',
  './css/style.css',
  './js/dom.js',
  './js/storage.js',
  './js/sentences.js',
  './js/tts.js',
  './js/home.js',
  './js/study.js',
  './js/test.js',
  './js/review.js',
  './js/sw-register.js',
  './data/sentences-en.json',
  './data/sentences-ja.json',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;

  // Only handle GET requests within scope
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        // Cache same-origin successful responses opportunistically
        if (res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        // Offline + not cached: just fail (TTS-style requests)
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
