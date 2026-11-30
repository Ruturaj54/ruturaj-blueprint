// Ruturaj Blueprint service worker: phone notifications only.
// No fetch handler and no cache, on purpose: the app is never served stale,
// and a new deploy shows up on the next open exactly as before.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'Ruturaj Blueprint';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/favicon-64.png',
      tag: data.tag || 'blueprint',
      renotify: true,
      data: { url: data.url || '/#/home' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/#/home';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if ('focus' in client) {
          try {
            if ('navigate' in client) await client.navigate(url);
          } catch {
            /* an uncontrolled window cannot be navigated; focusing it is enough */
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
