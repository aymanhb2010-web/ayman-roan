const APP_VERSION = 'mutanafisun-pwa-v1.5.4';
const CORE_CACHE = `${APP_VERSION}-core`;
const RUNTIME_CACHE = `${APP_VERSION}-runtime`;

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './preview.png'
];

function isCoreAsset(pathname) {
  return ASSETS_TO_CACHE.some((asset) => {
    if (asset === './') {
      return pathname === '/' || pathname.endsWith('/index.html');
    }
    const cleanPath = asset.replace(/^\.\//, '');
    return pathname === `/${cleanPath}` || pathname.endsWith(`/${cleanPath}`);
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CORE_CACHE && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // تجاهل الطلبات غير المدعومة مثل chrome-extension
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // عدم حجز طلبات Supabase أو واجهات البيانات الخارجية في الكاش حتى تبقى حية ومحدّثة
  if (url.hostname.includes('supabase.co') || url.hostname.includes('api.telegram.org')) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const resClone = res.clone();
          const targetCache = isCoreAsset(url.pathname) ? CORE_CACHE : RUNTIME_CACHE;

          caches.open(targetCache)
            .then((cache) => cache.put(request, resClone))
            .catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        if (request.mode === 'navigate') {
          const fallbackIndex = await caches.match('./index.html');
          if (fallbackIndex) return fallbackIndex;
        }

        return new Response('غير متصل بالإنترنت', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});