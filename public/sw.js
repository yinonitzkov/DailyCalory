const CACHE_NAME = 'calories-pwa-v2';
const APP_SHELL = '/index.html';
const STATIC_ASSETS = [APP_SHELL, '/manifest.json', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('calories-pwa-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function loadPage(request, pathname) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok && !response.redirected &&
        (pathname === '/' || pathname === APP_SHELL) &&
        response.headers.get('content-type')?.includes('text/html')) {
      await cache.put(APP_SHELL, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return (await cache.match(APP_SHELL)) || Response.error();
  }
}

async function loadAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok && !response.redirected) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(request).catch(() => Response.json({
      error: 'offline',
      message: 'אין כרגע חיבור לאינטרנט. אפשר לנסות שוב כשהחיבור יחזור.',
    }, { status: 503 })));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(loadPage(request, url.pathname));
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(loadAsset(request));
  } else if (STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => {
      return (await caches.match(request, { cacheName: CACHE_NAME })) || Response.error();
    }));
  }
});

// Push Event: Handle incoming Web Push
self.addEventListener('push', (event) => {
  let data = {
    title: 'קלוריות — תזכורת יומית 🥗',
    body: 'הגיע הזמן לעדכן את יומן התזונה שלך!',
    icon: '/icon.svg',
    badge: '/icon.svg',
    data: { url: '/?tab=today' },
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/icon.svg',
    badge: data.badge || '/icon.svg',
    vibrate: [100, 50, 100],
    data: data.data || { url: '/?tab=today' },
    dir: 'rtl',
    lang: 'he',
    actions: [
      { action: 'open_report', title: 'רשום ארוחה' },
      { action: 'close', title: 'סגור' },
    ],
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Notification Click Event: Focus or Open Window
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (new URL(client.url).origin === self.location.origin) {
          const updatedClient = await client.navigate(targetUrl);
          return (updatedClient || client).focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

