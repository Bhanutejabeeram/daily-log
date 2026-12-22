/* Keeps a copy of the app on the phone, so it opens at once and without internet. The log itself is not in here. */
const VERSION = '00f4e86a60';
const CACHE = 'daily-log-00f4e86a60';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    // Right after an upload the server can still hand out the old page: then this copy is no good, and the next look tries again
    if (!(await (await c.match('./')).text()).includes(VERSION)) { await caches.delete(CACHE); throw new Error('The new page is not online yet'); }
    await self.skipWaiting();
  })());
});

// Tells an open page that a newer version is here. The page loads it when nobody is typing.
// A page that does not answer is an old one that cannot do this: it is loaded again from here. What was typed is saved at every key.
const tell = async (client) => {
  const heard = await new Promise((ok) => {
    const line = new MessageChannel();
    line.port1.onmessage = () => ok(true);
    setTimeout(() => ok(false), 1200);
    client.postMessage({ version: VERSION }, [line.port2]);
  });
  if (!heard) await client.navigate(client.url);
};

// Other pages of the same account share this storage: only our own old copies are removed
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(async (keys) => {
    const old = keys.filter((k) => k.startsWith('daily-log-') && k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    if (old.length) (await self.clients.matchAll({ type: 'window' })).forEach((c) => { tell(c).catch(() => {}); });     // not waited for: a page can only load once this is over
  }));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(page ? './' : e.request, { ignoreSearch: page }))
    .then((hit) => hit || fetch(e.request)));
});
