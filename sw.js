/* Keeps a copy of the app on the phone, so it opens without internet. The log itself is not in here. */
const CACHE = 'daily-log-1a58a5f8a5';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

// Other pages of the same account share this storage: only our own old copies are removed
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('daily-log-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(page ? './' : e.request, { ignoreSearch: page }))
    .then((hit) => hit || fetch(e.request)));
});
