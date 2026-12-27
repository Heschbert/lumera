/**
 * Gemeinsame Browser-Hilfen für den Rauchtest (tests/browser/smoke.mjs) und tools/play.mjs:
 * kleiner statischer Server über dem Repository und Chromium mit emuliertem iPhone (quer, Touch).
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright-core';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

/** Startet den Server auf einem freien Port; liefert die Basis-URL und `close()`. */
export async function serve() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
    if (!file.startsWith(ROOT)) return res.writeHead(403).end();
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

/** Geräte (alle quer, mit Touch): iPhone 13, iPhone SE, Pixel 7, Galaxy S9+. */
export const DEVICES = {
  ip: 'iPhone 13 landscape',
  se: 'iPhone SE landscape',
  pixel: 'Pixel 7 landscape',
  galaxy: 'Galaxy S9+ landscape',
};

/** Startet Chromium (vorinstalliert unter /opt/pw-browsers oder CHROMIUM_PATH). */
export function launch() {
  const executablePath =
    process.env.CHROMIUM_PATH ||
    (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  return chromium.launch({ executablePath });
}

/**
 * Neue Seite auf einem emulierten Smartphone (Pixeldichte 1, schneller als 3).
 * `app`: als Web-App vom Home-Bildschirm (Vollbild ohne Browserleisten, z. B. iPhone 13: 844×390 mit Kerbe).
 * `problems` sammelt JS-Fehler, Konsolenfehler und fehlende Dateien.
 */
export async function phonePage(browser, { dev = 'ip', dpr = 1, app = false } = {}) {
  const d = devices[DEVICES[dev]];
  const s = app && d.screen;
  const full = s && { width: Math.max(s.width, s.height), height: Math.min(s.width, s.height) };
  const ctx = await browser.newContext({
    ...d,
    ...(full ? { viewport: full } : {}),
    deviceScaleFactor: dpr,
  });
  const page = await ctx.newPage();
  // Kerbe: Vollbild quer verdeckt sie links 47 Punkte (iPhone 12 bis 14), rechts lässt iOS ebenso viel frei
  if (app && dev === 'ip') {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { left: 47, right: 47, bottom: 21 },
    });
  }
  const problems = [];
  page.on('pageerror', (e) => problems.push('JS-Fehler: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push('Konsole: ' + m.text()));
  page.on('response', (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`));
  return { ctx, page, problems };
}
