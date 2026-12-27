/**
 * Browser-Rauchtest: startet einen kleinen lokalen Server, öffnet das Spiel in
 * Chromium und spielt die wichtigsten Abläufe an. Schlägt fehl bei JS-Fehlern,
 * CSP-Verstößen oder fehlenden Dateien.
 *
 * Aufruf: npm run test:browser [-- Gruppenname [Schritt]]
 * Je Rechenkern laufen anderthalb Gruppen nebeneinander, die langen zuerst, jede in einem eigenen emulierten Smartphone (quer, Touch, Web-App-Vollbild)
 * mit eigenem Spielstand: alle auf dem iPhone 13 (844×390), die Grundlagen zusätzlich auf dem Pixel 7 (915×412).
 * Gruppen bauen nicht aufeinander auf. Schritte stehen in `groups/*.mjs`; neue Gruppe: Datei anlegen,
 * oben importieren und in `GROUPS` eintragen.
 * Chromium-Pfad optional über CHROMIUM_PATH.
 */
import { cpus } from 'node:os';
import { phonePage, launch, serve } from '../../tools/lib/browser.mjs';
import basics from './groups/basics.mjs';
import chaptersEarly from './groups/chapters-early.mjs';
import chaptersLate from './groups/chapters-late.mjs';
import scenes from './groups/scenes.mjs';
import systems from './groups/systems.mjs';
import tools from './groups/tools.mjs';

const server = await serve();
const base = server.base;
const browser = await launch();

const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

/** Neues Spiel in der Debug-Version bis zur Steuerung (Gruppen außer der ersten). */
async function startGame(page) {
  await page.goto(base + '?debug');
  await page.waitForSelector('#slot1');
  await page.tap('#slot1');
  if (await page.isVisible('#diff-normal')) await page.tap('#diff-normal');
  // Erzähltafeln weitertippen, bis keine mehr kommt (Anzahl prüft tests/unit/dialog.test.js)
  while (await page.isVisible('#nx')) await page.tap('#nx');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
  }
  if (!(await page.evaluate(() => !!window.__dbg.P))) throw new Error('kein Held');
}

/** Spielszenen je Hälfte; was in keine passt, läuft in „Spielszenen 4–5“ mit. */
const SCENES_A = /^(Steinzeit|Bärenhöhle|Antike|Tempelberg):/,
  SCENES_B = /^(Moderne|Fernsehturm|Zukunft|Reaktor):/;
const GROUPS = [
  // geteilt, damit sie nebeneinander laufen: das vierte Feld wählt die Schritte aus; die langen stehen vorn
  ['Systeme und Menüs', systems],
  ['Zeitwerkzeuge 1–3', tools, 'ip', (t) => /^(Bärenhöhle|Tempelberg|Nebelgrotte)/.test(t)],
  ['Zeitwerkzeuge 4–7', tools, 'ip', (t) => !/^(Bärenhöhle|Tempelberg|Nebelgrotte)/.test(t)],
  ['Spielszenen 4–5', scenes, 'ip', (t) => !SCENES_A.test(t) && !SCENES_B.test(t)],
  ['Kapitel 0–2', chaptersEarly, 'ip', (t) => /^Kapitel [012]:/.test(t)],
  ['Kapitel 3–4', chaptersEarly, 'ip', (t) => !/^Kapitel [012]:/.test(t)],
  ['Kapitel 7 und Epilog', chaptersLate, 'ip', (t) => !/^Kapitel [56]:/.test(t)],
  ['Spielszenen 6–7', scenes, 'ip', (t) => SCENES_B.test(t)],
  ['Spielszenen 1–2', scenes, 'ip', (t) => SCENES_A.test(t)],
  ['Grundlagen', basics],
  ['Grundlagen auf Android (Pixel 7)', basics, 'pixel'],
  ['Kapitel 5–6', chaptersLate, 'ip', (t) => /^Kapitel [56]:/.test(t)],
];

/**
 * Jede Gruppe läuft in einem eigenen iPhone-Kontext (eigener Spielstand), alle parallel.
 * Ausgabe gesammelt je Gruppe, damit sie lesbar bleibt.
 */
let failed = 0;
/** So lange darf ein Schritt höchstens dauern (der längste braucht lokal gut eine Minute). */
const STEP_MAX = +process.env.STEP_MAX || 180_000;
async function runGroup([name, fn, dev = 'ip', only], first) {
  const { ctx, page, problems } = await phonePage(browser, { dev, app: true });
  const log = ['== ' + name];
  let inGroup = false;
  let dead = false;
  const later = (ms) => new Promise((ok) => setTimeout(() => ok('Seite antwortet nicht'), ms));
  const look = () =>
    page
      .evaluate(() => {
        const d = window.__dbg;
        const dlg = document.querySelector('#dlg');
        return JSON.stringify({
          body: document.body.className,
          state: d?.game.state,
          world: d?.world.id,
          hp: d && [d.S.hp, d.S.max, d.S.lv],
          dlg: dlg && !dlg.classList.contains('hide') ? dlg.innerText.slice(0, 120) : '',
        });
      })
      .catch(() => '');
  const step = async (title, body) => {
    if (dead || (inGroup && only && !only(title))) return;
    if (inGroup && process.argv[3] && !title.includes(process.argv[3])) return;
    const t0 = Date.now();
    let bell;
    try {
      await Promise.race([
        body(),
        new Promise((_, no) => {
          bell = setTimeout(() => {
            dead = true;
            no(new Error(`hängt seit ${STEP_MAX / 1000} s, Rest der Gruppe entfällt`));
          }, STEP_MAX);
        }),
      ]);
      log.push(`ok   ${title} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) {
      failed++;
      log.push('FAIL ' + title + '\n     ' + e.message);
      // Zustand zur Fehlersuche (z. B. auf langsamen CI-Rechnern)
      const info = await (dead ? Promise.race([look(), later(3000)]) : look());
      if (info) log.push('     Zustand: ' + info);
    } finally {
      clearTimeout(bell);
    }
  };
  /** Dialog weitertippen (wie am iPhone), bis er zu ist oder eine Auswahl wartet; Atempausen und Blenden abwarten. */
  const drain = async (n = 200) => {
    // zwischen zwei Szenen liegt manchmal ein kurzer Leerlauf (z. B. bis der Boss zerfällt): zweimal nachsehen
    for (let i = 0, idle = 0; i < n; i++) {
      if (await page.isVisible('#dlg .ch button')) return;
      if (!(await page.isVisible('#dlg'))) {
        const on = await page.evaluate(() => {
          const g = window.__dbg?.game;
          return !!g && g.state === 'play' && (g.beats.length > 0 || g.fadeDir !== 0);
        });
        if (!on && ++idle > 2) return;
        if (on) idle = 0;
        await page.waitForTimeout(100);
        continue;
      }
      idle = 0;
      // an der Ecke tippen: In der Mitte träfe der Finger eine Antwort, die gerade erst erscheint
      await page.tap('#dlg', { timeout: 1000, position: { x: 6, y: 6 } }).catch(() => {});
      await page.waitForTimeout(100);
    }
  };
  /** Gespräch mit einer Figur der aktuellen Welt beginnen. */
  const talk = (id) =>
    page.evaluate(async (id) => {
      const m = await import('/src/game/npcs.js');
      m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
    }, id);
  /** Wartet, bis eine laufende Boss-Vorstellung vorbei ist (sie kommt bei jedem Kampf). */
  const introDone = () =>
    page.evaluate(async () => {
      const m = await import('/src/render/fx.js');
      for (let i = 0; i < 80 && m.fxState().intro; i++)
        await new Promise((r) => setTimeout(r, 100));
    });
  try {
    if (!first) await step('Spielstart', () => startGame(page));
    inGroup = true;
    await fn({ page, step, introDone, drain, talk, expect, base });
    inGroup = false;
    await step('Keine Fehler, CSP-Verstöße oder fehlenden Dateien', async () => {
      expect(problems.length === 0, problems.join('\n     '));
    });
  } finally {
    // eine hängende Seite schließt nicht mehr: nicht darauf warten
    if (dead) ctx.close().catch(() => {});
    else await ctx.close();
  }
  return log.join('\n');
}

const t0 = Date.now();
try {
  // Optional nur Gruppen, deren Name den Suchtext enthält: node tests/browser/smoke.mjs Kapitel
  const only = process.argv[2];
  const run = GROUPS.filter(([name]) => !only || name.includes(only));
  // Höchstens anderthalb Gruppen je Rechenkern: Mehr bringt Schritte aus dem Takt, die auf Spielzeit warten
  const lanes = Math.max(3, Math.round(cpus().length * 1.5)),
    logs = [],
    todo = run.map((g, i) => [g, i]);
  await Promise.all(
    Array.from({ length: Math.min(lanes, run.length) }, async () => {
      for (let q = todo.shift(); q; q = todo.shift())
        logs[q[1]] = await runGroup(q[0], q[0][1] === basics);
    }),
  );
  console.log(logs.join('\n'));
} finally {
  await browser.close();
  server.close();
}
console.log(`${failed ? 'FEHLER' : 'fertig'} nach ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(failed ? 1 : 0);
