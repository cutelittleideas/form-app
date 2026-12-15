// FORM. V7.6.1 offline reliability update.
// Change the release ID whenever the app files change.
const CACHE = 'form-v7.6.1-offline-1';
const BASE = new URL(self.registration.scope);
const url = name => new URL(name, BASE).href;
const ENTRY = url('index.html');
const ASSETS = [ENTRY, url('manifest.webmanifest'), url('icon.png'), url('icon-512.png')];
const ASSET_SET = new Set(ASSETS);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Fetch fresh release files; install only when the entire shell is available.
    await cache.addAll(ASSETS.map(asset => new Request(asset, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('form-v') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const target = new URL(request.url);
  if (target.origin !== BASE.origin) return;
  const clean = new URL(target);
  clean.search = '';
  clean.hash = '';
  const entryNavigation = request.mode === 'navigate' && (clean.href === BASE.href || clean.href === ENTRY);
  if (!entryNavigation && !ASSET_SET.has(clean.href)) return;
  const key = entryNavigation ? ENTRY : clean.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    if (saved) return saved;
    try {
      const response = await fetch(key, {cache: 'reload'});
      if (response.ok) await cache.put(key, response.clone());
      return response;
    } catch (error) {
      return new Response('FORM needs one online launch to finish offline setup. Please reconnect and reopen the app.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
    }
  })());
});
