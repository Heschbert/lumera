/**
 * iPhone-Testlauf mit knapper Ausgabe (für schnelle Prüfungen ohne eigenes Skript).
 *
 *   node tools/play.mjs [--dev ip|se|pixel|galaxy|hoch] [--flags '{"st_end":1}'] [--world space]
 *        [--do 'talk:elias talk:nova choose:tone-mit dun:reactor wait:900 eval:<js> a'] [--shot name]
 *        [--watch 'sp_*,page_8'] [--save datei] [--dpr 2] [--cpu 4]
 *
 * Startet ein neues Spiel in der Debug-Version (Intro übersprungen) oder lädt mit
 * --save einen Spielstand aus einer Datei (z. B. `lumera-save:1:…` aus einem Fehlerbericht), setzt Flaggen,
 * reist in eine Welt und führt die Schritte aus. Dialoge werden automatisch
 * weitergetippt, bis eine Auswahl erscheint. Ausgabe: Ort, beobachtete oder neue
 * Flaggen, gesehene Dialogzeilen (mit --lines) und Fehler. Screenshot nur mit --shot
 * (Pixeldichte 1, nach /tmp/lumera-<name>.png).
 *
 * Geräte: ip, se, pixel (Pixel 7), galaxy (Galaxy S9+), alle quer; hoch (iPhone 13 hochkant). Schritte: talk:<npc-id>, choose:<css-klasse der Antwort, z. B. tone-mit oder Index 0..3>,
 * dun:<dungeon-id>, travel:<welt>, tp:<x>,<y>, a (A-Taste), wait:<ms>, turn:hoch|quer, eval:<js-ausdruck>,
 * perf:<ms> (misst Bildrate: Mittel, langsamstes 5 %, Anteil Bilder über 33 ms, Render-Auflösung).
 * --cpu N drosselt die CPU N-fach (älteres Smartphone, z. B. 4 oder 6).
 */
import { readFile } from 'node:fs/promises';
import { phonePage, launch, serve } from './lib/browser.mjs';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '');
  const v = process.argv[i + 1];
  if (v === undefined || v.startsWith('--')) args[k] = true;
  else ((args[k] = v), i++);
}

const server = await serve();
const base = server.base + '?debug';
const browser = await launch();
// hoch: startet quer (der Drehhinweis würde den Start verdecken) und dreht vor den Schritten ins Hochformat
const { page: p, problems } = await phonePage(browser, {
  dev: ['se', 'pixel', 'galaxy'].includes(args.dev) ? args.dev : 'ip',
  dpr: +(args.dpr || 1),
});
const errs = problems;
if (args.cpu) {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +args.cpu });
}
const lines = [];

/** Dialoge weitertippen, bis keiner mehr offen ist oder eine Auswahl wartet. */
async function drain(n = 120) {
  for (let i = 0; i < n; i++) {
    if (!(await p.isVisible('#dlg'))) return;
    if (await p.isVisible('#dlg .ch button')) return;
    await p.waitForTimeout(60);
    const t = await p.evaluate(() =>
      document.querySelector('#dlg').innerText.replace(/\s+/g, ' ').replace(' ▼', ''),
    );
    // Schreibmaschinen-Effekt: angefangene Zeile durch die vollständige ersetzen
    const last = lines[lines.length - 1];
    if (t && last && t.startsWith(last)) lines[lines.length - 1] = t;
    else if (t && last !== t) lines.push(t);
    await p.tap('#dlg').catch(() => {});
  }
}

try {
  await p.goto(base);
  await p.waitForSelector('#slot1');
  await p.evaluate(() => localStorage.clear());
  if (args.save) {
    const text = await readFile(args.save, 'utf8');
    const ok = await p.evaluate(async (t) => {
      const m = await import('/src/core/save.js');
      const S = await m.importText(t.trim());
      return !!S && m.writeSlot(1, S);
    }, text);
    if (!ok) throw new Error('Spielstand unlesbar: ' + args.save);
  }
  await p.reload();
  await p.waitForSelector('#slot1');
  await p.tap('#slot1');
  if (await p.isVisible('#diff-normal')) await p.tap('#diff-normal');
  for (let i = 0; i < 5; i++) await p.tap('#nx', { timeout: 800 }).catch(() => {});
  await p.waitForTimeout(1200);
  await drain();
  const before = await p.evaluate(() => ({ ...window.__dbg.S.flags }));
  if (args.flags)
    await p.evaluate((f) => Object.assign(window.__dbg.S.flags, JSON.parse(f)), args.flags);
  if (args.world) {
    await p.evaluate((w) => window.__dbg.travel(w), args.world);
    await p.waitForTimeout(3200);
    await drain();
    await p.waitForTimeout(300);
    await drain();
  }
  if (args.dev === 'hoch') {
    const { width, height } = p.viewportSize();
    await p.setViewportSize({ width: Math.min(width, height), height: Math.max(width, height) });
    await p.waitForTimeout(300);
  }
  for (const s of String(args.do || '')
    .split(/\s+(?=\w+(?::|$))/)
    .filter(Boolean)) {
    const [cmd, ...rest] = s.split(':');
    const v = rest.join(':');
    if (cmd === 'talk')
      await p.evaluate(async (id) => {
        const n = window.__dbg.world.npcs.find((x) => x.id === id);
        if (!n) throw new Error('NPC fehlt: ' + id);
        (await import('/src/game/npcs.js')).talk(n);
      }, v);
    else if (cmd === 'choose') {
      const sel = /^\d$/.test(v) ? `#dlg .ch button >> nth=${v}` : `#dlg .ch button.${v}`;
      lines.push('» ' + (await p.locator(sel).innerText()));
      await p.tap(sel);
    } else if (cmd === 'dun') await p.evaluate((d) => window.__dbg.enterDun(d), v);
    else if (cmd === 'travel') {
      await p.evaluate((w) => window.__dbg.travel(w), v);
      await p.waitForTimeout(3000);
    } else if (cmd === 'tp') await p.evaluate(([x, y]) => window.__dbg.tp(+x, +y), v.split(','));
    else if (cmd === 'a') await p.tap('#bA');
    else if (cmd === 'wait') await p.waitForTimeout(+v);
    else if (cmd === 'turn') {
      // Gerät drehen: turn:hoch oder turn:quer
      const { width: w, height: h } = p.viewportSize();
      const [a, b] = [Math.min(w, h), Math.max(w, h)];
      await p.setViewportSize(v === 'hoch' ? { width: a, height: b } : { width: b, height: a });
      await p.waitForTimeout(400);
    } else if (cmd === 'perf') {
      const m = await p.evaluate(
        (ms) =>
          new Promise((done) => {
            const d = [];
            let t0 = performance.now();
            const end = t0 + ms;
            const step = (t) => {
              d.push(t - t0);
              t0 = t;
              if (t < end) requestAnimationFrame(step);
              else {
                d.shift();
                d.sort((a, b) => a - b);
                const avg = d.reduce((a, b) => a + b, 0) / d.length;
                done({
                  fps: Math.round(1000 / avg),
                  p95: Math.round(d[Math.floor(d.length * 0.95)]),
                  slow: Math.round((100 * d.filter((x) => x > 33.4).length) / d.length),
                  cap: window.__dbg.view?.dprCap,
                });
              }
            };
            requestAnimationFrame(step);
          }),
        +v || 3000,
      );
      console.log(
        `perf  ${m.fps} fps, 95 % unter ${m.p95} ms, ${m.slow} % über 33 ms` +
          (m.cap ? `, Auflösung ${m.cap}` : ''),
      );
    } else if (cmd === 'eval') console.log('eval  ' + JSON.stringify(await p.evaluate(v)));
    await p.waitForTimeout(150);
    await drain();
  }
  const r = await p.evaluate(() => {
    const d = window.__dbg;
    return {
      w: d.world.id,
      x: Math.floor(d.P.x / 16),
      y: Math.floor(d.P.y / 16),
      f: { ...d.S.flags },
    };
  });
  console.log(`ort   ${r.w} ${r.x},${r.y}`);
  const pats = String(args.watch || '')
    .split(',')
    .filter(Boolean)
    .map((w) => new RegExp('^' + w.replace(/\*/g, '.*') + '$'));
  const shown = Object.entries(r.f).filter(([k, v]) =>
    pats.length
      ? pats.some((re) => re.test(k))
      : v && !before[k] && !(args.flags || '').includes(`"${k}"`),
  );
  console.log(
    'flags ' + (shown.map(([k, v]) => (v === 1 || v === true ? k : `${k}=${v}`)).join(' ') || '-'),
  );
  if (args.lines) for (const l of lines) console.log('  | ' + l.slice(0, 160));
  if (args.shot) {
    await p.screenshot({ path: `/tmp/lumera-${args.shot}.png` });
    console.log(`shot  /tmp/lumera-${args.shot}.png`);
  }
} catch (e) {
  errs.push('Ablauf: ' + e.message.split('\n')[0]);
}
console.log(errs.length ? 'FEHLER\n  ' + errs.join('\n  ') : 'ok');
await browser.close();
server.close();
process.exit(errs.length ? 1 : 0);
