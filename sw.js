/**
 * Service Worker: holt jede Datei zuerst frisch vom Server (mit Revalidierung,
 * meist nur ein kurzes 304) und legt sie zusätzlich in den Cache. So bekommt die
 * App vom Home-Bildschirm nach einem Update sofort alle neuen Dateien – nie eine
 * Mischung aus alten und neuen Modulen – und startet ohne Netz aus dem Cache.
 * Antwortet das Netz nicht (Bord-WLAN ohne Verbindung), entscheidet schon die Seite selbst:
 * Danach kommt bis zum nächsten Start alles aus dem Cache.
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

/** So lange darf das Netz schweigen, in ms: die Seite selbst, danach jede einzelne Datei. */
const PATIENCE = { page: 3500, file: 8000 };
/** Wahr: Das Netz schweigt, alles kommt aus dem Cache. Gilt bis zum nächsten Öffnen der Seite. */
let away = false;

const net = (url, ms) => {
  const stop = new AbortController(),
    t = setTimeout(() => stop.abort(), ms);
  return fetch(url, {
    cache: 'no-cache',
    credentials: 'same-origin',
    signal: stop.signal,
  }).finally(() => clearTimeout(t));
};

/**
 * Den ganzen Modulbaum ab src/main.js in den Cache legen (Importe werden aus dem Quelltext gelesen). So läuft das
 * Spiel nach dem ersten Besuch auch im Flugzeug, nicht nur die Teile, die man schon gesehen hat.
 * `fresh`: alles neu holen, sonst nur, was fehlt. Liefert, ob alles da ist.
 */
async function fill(fresh) {
  const cache = await caches.open(CACHE);
  const seen = new Set();
  let whole = true;
  let batch = STATIC.map((p) => new URL(p, self.registration.scope).href);
  while (batch.length) {
    const next = [];
    await Promise.all(
      batch.map(async (url) => {
        if (seen.has(url)) return;
        seen.add(url);
        let res = fresh ? null : await cache.match(url);
        try {
          if (!res) {
            res = await net(url, PATIENCE.file);
            if (!res.ok) throw new Error(url);
            await cache.put(url, res.clone());
          }
        } catch {
          whole = false;
          return;
        }
        if (!url.endsWith('.js')) return;
        const src = await res.text();
        for (const m of src.matchAll(/(?:from\s*|import\(\s*)['"](\.{1,2}\/[^'"]+\.js)['"]/g))
          next.push(new URL(m[1], url).href);
      }),
    );
    batch = next;
  }
  return whole;
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(fill(true));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Die Seite fragt, ob alles für ein Spiel ohne Netz da ist; Fehlendes wird dabei nachgeholt
self.addEventListener('message', (e) => {
  if (e.data === 'offline?') e.waitUntil(fill(false).then((ok) => e.ports[0].postMessage(ok)));
});

/** Aus dem Cache; die Seite selbst auch mit Zusätzen in der Adresse (`?debug`). */
const stored = async (r) =>
  (await caches.match(r.url, { ignoreSearch: true })) ||
  (r.mode === 'navigate' && (await caches.match(new URL('./', self.registration.scope).href))) ||
  Response.error();

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  const page = r.mode === 'navigate';
  if (page) away = false;
  if (away) return e.respondWith(stored(r));
  e.respondWith(
    net(r.url, page ? PATIENCE.page : PATIENCE.file)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(r.url, copy));
        }
        return res;
      })
      .catch(() => {
        away = true;
        return stored(r);
      }),
  );
});
