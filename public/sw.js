/* Shop Management Pro — Offline-First Service Worker */
const CACHE_NAME = 'smp-app-shell-v8';
const FONT_CACHE_NAME = 'smp-fonts-v1';
const PRECACHE_URLS = ['/', '/icon.svg', '/manifest.webmanifest', '/styles.css', '/qr-lib.js', '/app-core.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== FONT_CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never cache API, WebSocket, health check, or Vite internal endpoints
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/ws/') ||
      url.pathname.startsWith('/@vite') ||
      url.pathname === '/healthz' ||
      url.pathname === '/sw.js')
  ) {
    return;
  }

  // Cache-first for Google Fonts (enables offline Bengali & English typography)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && (fresh.ok || fresh.type === 'opaque')) {
            cache.put(req, fresh.clone()).catch(() => undefined);
          }
          return fresh;
        } catch {
          return cached || Response.error();
        }
      }),
    );
    return;
  }

  // Only cache same-origin app shell & static assets
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigations so updates arrive promptly while working offline
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(req)
        .then((fresh) => {
          if (fresh && fresh.ok) {
            const copy = fresh.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy)).catch(() => undefined);
          }
          return fresh;
        })
        .catch(async () => {
          const cached = (await caches.match(req)) || (await caches.match('/'));
          return cached || Response.error();
        }),
    );
    return;
  }

  // Stale-while-revalidate for static assets (/assets/*, icons, scripts, styles)
  if (
    url.pathname.startsWith('/assets/') ||
    /\.(?:js|css|svg|png|jpg|jpeg|webp|woff2?|ico)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((fresh) => {
            if (fresh && fresh.ok) {
              cache.put(req, fresh.clone()).catch(() => undefined);
            }
            return fresh;
          })
          .catch(() => undefined);
        return cached || (await networkPromise) || Response.error();
      }),
    );
  }
});
