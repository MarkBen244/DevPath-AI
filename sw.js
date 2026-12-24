// DevPath service worker: lets the app open offline and be installed.
// Network first for every same-origin GET, so a new deploy is always picked up when online; the
// cache is only a fallback. Supabase, GitHub and the CDN are never cached here.
const CACHE = 'devpath-v1';
const scope = new URL(self.registration.scope).pathname; // "/DevPath-AI/" or "/"
const CORE = ['', 'styles.css', 'supabase-config.js', 'src/main.js', 'manifest.webmanifest', 'assets/fonts/archivo-latin.woff2', 'assets/icon-192.png'].map((path) => scope + path);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(scope)) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
        if (cached) return cached;
        // An uncached page offline: the app shell renders any route from the URL.
        if (request.mode === 'navigate') return (await caches.match(scope)) || Response.error();
        return Response.error();
      }),
  );
});
