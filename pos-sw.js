/* Service Worker — POS Offline cache */
const CACHE_NAME = 'pos-offline-v1';
const ASSETS = [
  './pos-offline.html',
  './pos-offline.css',
  './pos-offline.js',
  './config.js',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  event.respondWith(
    fetch(request).then(res => {
      if (res.ok && request.url.startsWith(self.location.origin)) {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(request, resClone));
      }
      return res;
    }).catch(() => caches.match(request).then(cached => cached || caches.match('./pos-offline.html')))
  );
});
