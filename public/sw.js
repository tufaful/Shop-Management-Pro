/* Shop Management Pro — Offline-First Service Worker */
const CACHE_NAME = 'smp-app-shell-v25';
const FONT_CACHE_NAME = 'smp-fonts-v1';
const PRECACHE_URLS = [
  '/',
  '/icon.svg',
  '/manifest.webmanifest',
  '/qr-lib.js?v=25',
  '/css/01-core-base.css?v=25',
  '/css/02-layout-desktop.css?v=25',
  '/css/03-screen-components.css?v=25',
  '/css/04-print-thermal.css?v=25',
  '/js/01-core-db-i18n.js?v=25',
  '/js/02-ui-helpers.js?v=25',
  '/js/03-views-sales-inventory.js?v=25',
  '/js/04-views-parties-cash.js?v=25',
  '/js/05-views-reports-ledgers.js?v=25',
  '/js/06-views-finance-tools.js?v=25',
  '/js/07-views-admin-misc.js?v=25',
  '/js/08-app-controller-core.js?v=25',
  '/js/09-app-security-print-audit.js?v=25',
  '/js/10-vouchers-expansion.js?v=25',
  '/js/11-accounting-engine.js?v=25',
  '/js/12-staff-erp-permissions.js?v=25',
];

function hasExpectedContentType(pathname, res) {
  if (!res || !res.ok) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (pathname === '/' || pathname === '/index.html') {
    return ct.includes('text/html');
  }
  if (/\.(?:js|mjs)$/i.test(pathname)) {
    return ct.includes('javascript') || ct.includes('ecmascript');
  }
  if (/\.css$/i.test(pathname)) {
    return ct.includes('text/css');
  }
  if (/\.webmanifest$/i.test(pathname)) {
    return ct.includes('json') || ct.includes('manifest');
  }
  return !ct.includes('text/html');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        PRECACHE_URLS.map(async (u) => {
          try {
            const pathOnly = u.split('?')[0];
            const fresh = await fetch(u, { cache: 'no-store' });
            if (hasExpectedContentType(pathOnly, fresh)) {
              await cache.put(u, fresh);
            }
          } catch {
            // Skip unavailable precache entries safely
          }
        }),
      );
    }).catch(() => undefined),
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

  // Never cache API, WebSocket, health check, Vite internal, or raw source TS endpoints
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/ws/') ||
      url.pathname.startsWith('/@vite') ||
      url.pathname.startsWith('/@id') ||
      url.pathname.startsWith('/@fs') ||
      url.pathname.startsWith('/src/') ||
      url.pathname.startsWith('/node_modules/') ||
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
      fetch(req, { cache: 'no-store' })
        .then((fresh) => {
          if (hasExpectedContentType('/', fresh)) {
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

  // Network-first for core app shell scripts & modular stylesheets so UI updates show up immediately on reload
  if (
    url.pathname === '/qr-lib.js' ||
    url.pathname.startsWith('/css/') ||
    url.pathname.startsWith('/js/')
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const fresh = await fetch(req, { cache: 'no-store' });
          if (hasExpectedContentType(url.pathname, fresh)) {
            cache.put(req, fresh.clone()).catch(() => undefined);
            return fresh;
          }
          throw new Error('Unexpected response status/content-type for ' + url.pathname);
        } catch {
          const cached =
            (await cache.match(req)) ||
            (await caches.match(req, { ignoreSearch: true }));
          if (cached && hasExpectedContentType(url.pathname, cached)) return cached;
          return Response.error();
        }
      }),
    );
    return;
  }

  // Stale-while-revalidate for other static assets (/assets/*, icons, fonts)
  // Guard strictly against caching or returning HTML fallbacks under JS/CSS URLs.
  if (
    url.pathname.startsWith('/assets/') ||
    /\.(?:js|mjs|css|svg|png|jpg|jpeg|webp|woff2?|ico)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        let cached = await cache.match(req);
        if (cached && !hasExpectedContentType(url.pathname, cached)) {
          cache.delete(req).catch(() => undefined);
          cached = undefined;
        }
        const networkPromise = fetch(req)
          .then((fresh) => {
            if (hasExpectedContentType(url.pathname, fresh)) {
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
