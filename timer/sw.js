// Lets the workout timer open without a connection. Only covers /timer/.
const CACHE = 'pt-alish-timer';
const PAGE = new URL('./', self.location).href;

const update = async () => {
  const res = await fetch(PAGE, { cache: 'no-cache' });
  if (res.ok) await (await caches.open(CACHE)).put(PAGE, res);
};

self.addEventListener('install', e => e.waitUntil(update().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// Open instantly from the saved copy, and fetch any new version for next time.
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.waitUntil(update().catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(PAGE)).then(hit => hit || fetch(e.request)));
});
