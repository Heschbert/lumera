/**
 * Service Worker: holt jede Datei zuerst frisch vom Server (mit Revalidierung,
 * meist nur ein kurzes 304) und legt sie zusätzlich in den Cache. So bekommt die
 * App vom Home-Bildschirm nach einem Update sofort alle neuen Dateien – nie eine
 * Mischung aus alten und neuen Modulen – und startet ohne Netz aus dem Cache.
 */
const CACHE = 'lumera';

/** Feste Dateien, die nicht über Importe erreichbar sind. */
const STATIC = [
  './',
  'index.html',
  'manifest.webmanifest',
  'styles/main.css',
  'styles/menu.css',
  'assets/fonts/nunito-latin.woff2',
  'assets/fonts/pixelify-sans-latin.woff2',
  'assets/icon-180.png',
  'assets/icon-512.png',
  'src/main.js',
];

/**
 * Beim Installieren alles vorladen: die festen Dateien und den ganzen Modulbaum ab src/main.js
 * (Importe werden aus dem Quelltext gelesen). So läuft das Spiel nach dem ersten Besuch auch
 * im Flugzeug – nicht nur die Teile, die man schon gesehen hat.
 */
async function precache() {
  const cache = await caches.open(CACHE);
  const seen = new Set();
  const queue = STATIC.map((p) => new URL(p, self.registration.scope).href);
  while (queue.length) {
    const url = queue.pop();
    if (seen.has(url)) continue;
    seen.add(url);
    try {
      const res = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
      if (!res.ok) continue;
      await cache.put(url, res.clone());
      if (url.endsWith('.js')) {
        const src = await res.text();
        for (const m of src.matchAll(/(?:from\s*|import\(\s*)['"](\.{1,2}\/[^'"]+\.js)['"]/g))
          queue.push(new URL(m[1], url).href);
      }
    } catch {
      /* offline beim Installieren: der normale Abruf füllt den Cache später */
    }
  }
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(precache());
});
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
