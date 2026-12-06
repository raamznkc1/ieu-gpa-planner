// Hizmet çalışanı: uygulamayı telefona yüklenebilir yapar ve bağlantı yokken arayüzü açar.
// - API (/api/...) isteklerine hiç dokunulmaz: notlar ve GNO her zaman sunucudan gelir, önbelleğe yazılmaz.
// - Sayfa açılışları önce ağdan; ağ yoksa önbellekteki arayüz (index.html) açılır.
// - /assets/ altındaki dosyaların adları içeriklerine göre değişir; önce önbellekten verilir.
// - Diğer dosyalar (simgeler, ekran görüntüleri) önbellekten verilir, arkada güncellenir.
const CACHE = 'gno-planlayici-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const response = await fetch('/', { cache: 'no-store' });
      const html = await response.clone().text();
      await cache.put('/', response);
      // Arayüzün JS/CSS dosyalarını da baştan al: ilk açılıştan sonra çevrimdışı da çalışsın
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
      await cache.addAll([...new Set(assets), '/favicon.svg', '/manifest.webmanifest']);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) (await caches.open(CACHE)).put('/', response.clone());
          return response;
        } catch {
          return (await caches.match('/')) ?? Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => undefined);
      if (cached) {
        if (!url.pathname.startsWith('/assets/')) event.waitUntil(network);
        return cached;
      }
      return (await network) ?? Response.error();
    })(),
  );
});
