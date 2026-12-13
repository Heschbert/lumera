/**
 * Service Worker: holt jede Datei zuerst frisch vom Server (mit Revalidierung,
 * meist nur ein kurzes 304) und legt sie zusätzlich in den Cache. So bekommt die
 * App vom Home-Bildschirm nach einem Update sofort alle neuen Dateien – nie eine
 * Mischung aus alten und neuen Modulen – und startet ohne Netz aus dem Cache.
 */
const CACHE = 'lumera';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(r.url, copy));
        }
        return res;
      })
      .catch(() => caches.match(r.url).then((hit) => hit || Response.error())),
  );
});
