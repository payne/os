/* Service worker: makes the site work offline.
   Strategy: network first (so you always get the latest notes when online), falling back to the
   cached copy when offline or when the network takes longer than NET_TIMEOUT. Every successful
   GET is cached, so anything you've opened once is available offline.
   Bump VERSION to force old caches to be dropped. */
const VERSION = 'v4';
const CACHE = `ex280-${VERSION}`;
const NET_TIMEOUT = 4000;
const PRECACHE = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'bookmarks.md', 'concepts.md', 'commands.md', 'concepts-quiz.md', 'commands-quiz.md', 'practice-exams.md', 'where-to-practice.md', 'practice-exam-1.md', 'practice-exam-2.md', 'practice-exam-3.md', 'claude-log.md', 'log.md',
  'https://cdn.jsdelivr.net/npm/marked@12/marked.min.js',
];

// one missing file must not stop the install
const precache = () => caches.open(CACHE).then(c =>
  Promise.all(PRECACHE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))));

self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())); });

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('ex280-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
  // "Full reload" in the page menu: download a fresh copy of everything, replacing the cache only once it has arrived
  if (e.data === 'refresh') e.waitUntil(refresh().finally(() => e.ports[0]?.postMessage('done')));
});

async function refresh() {
  const fresh = await Promise.all(PRECACHE.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok || r.type === 'opaque' ? [u, r] : null).catch(() => null)));
  await caches.delete(CACHE);
  const c = await caches.open(CACHE);
  await Promise.all(fresh.filter(Boolean).map(([u, r]) => c.put(u, r)));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !/^https?:/.test(req.url)) return;
  // every page URL (?doc=…, any #hash) is the same index.html
  const key = req.mode === 'navigate' ? new URL('./', self.registration.scope).href : req;
  e.respondWith(networkFirst(req, key));
});

async function networkFirst(req, key) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') cache.put(key, res.clone()).catch(() => {});
    return res;
  });
  const cached = () => cache.match(key, { ignoreSearch: req.mode === 'navigate' });
  try {
    // don't hang on a slow network if there is a cached copy to show
    return await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), NET_TIMEOUT))]);
  } catch {
    const hit = await cached();
    if (hit) return hit;
    return net;   // nothing cached: wait for the network (or fail like a normal offline fetch)
  }
}
