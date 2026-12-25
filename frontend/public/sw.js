// Hizmet çalışanı: uygulamayı telefona yüklenebilir yapar ve bağlantı yokken arayüzü açar.
// - API (/api/...) isteklerine hiç dokunulmaz: notlar ve GNO her zaman sunucudan gelir, önbelleğe yazılmaz.
// - Sayfa açılışları önce ağdan; ağ yoksa önbellekteki arayüz (index.html) açılır.
// - /assets/ altındaki dosyaların adları içeriklerine göre değişir; önce önbellekten verilir.
// - Diğer dosyalar (simgeler, ekran görüntüleri) önbellekten verilir, arkada güncellenir.
const CACHE = 'gno-planlayici-v2';
// Uygulama sayfalarının ortak iskeleti; '/' hazır tanıtım sayfasıdır
const SHELL = '/app.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const response = await fetch(SHELL, { cache: 'no-store' });
      const html = await response.clone().text();
      await cache.put(SHELL, response);
      await cache.add('/');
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
    // Anlatım sayfaları hazır HTML'dir, ağdan gelir
    if (/^\/(en(\/|$)|sss$|[a-z]+-hesaplama$)/.test(url.pathname)) return;
    const key = url.pathname === '/' ? '/' : SHELL;
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) (await caches.open(CACHE)).put(key, response.clone());
          return response;
        } catch {
          return (await caches.match(key)) ?? Response.error();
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

// Web Push: sunucu { title, body, url, tag, absence? } gönderir. absence yalnızca ders hatırlatmasında doludur.
self.addEventListener('push', (event) => {
  let message;
  try {
    message = event.data.json();
  } catch {
    return;
  }
  const { title, body, url, tag, absence } = message;
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      renotify: true,
      icon: '/icons/icon-192.png',
      data: { url, absence },
      actions: absence ? [{ action: 'absent', title: absence.label }] : [],
    }),
  );
});

/** Açık bir uygulama penceresi varsa onu sayfaya götürüp odaklar, yoksa yeni pencere açar. */
async function openPage(url) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const open = windows.find((w) => new URL(w.url).pathname === url) ?? windows[0];
  if (!open) return self.clients.openWindow(url);
  await open.focus();
  if (new URL(open.url).pathname !== url) {
    await open.navigate(url).catch(() => self.clients.openWindow(url));
  }
}

self.addEventListener('notificationclick', (event) => {
  const { notification } = event;
  const { url = '/', absence } = notification.data ?? {};
  notification.close();
  event.waitUntil(
    (async () => {
      if (event.action === 'absent' && absence) {
        try {
          const response = await fetch('/api/push/absence', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: absence.token }),
          });
          if (response.ok) {
            await self.registration.showNotification(absence.done, { body: notification.body, tag: notification.tag });
            return;
          }
        } catch {
          // bağlantı yoksa sayfa açılır; oradan elle işaretlenir
        }
      }
      await openPage(url);
    })(),
  );
});
