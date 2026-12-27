/**
 * Testspieler: spielt ein Kapitel wie ein Mensch am Handy und misst, wo es hakt (Skill `.claude/skills/testspieler`).
 *
 *   node tools/tester.mjs --ch 1 [--from 'Schneesturm'] [--pick first|last] [--diff normal]
 *                         [--dev ip|se|pixel|galaxy] [--out ordner] [--runs 3]
 *
 * Er läuft jeden Weg über den Bildschirm-Joystick, kämpft mit Schrecksekunde, verliert Leben und fällt
 * (`tools/lib/player.js`). Beginn: echter Spielstand aus `assets/stands.json`. Ausgabe: Tabelle je Aufgabe, Auffälliges,
 * dazu im Ordner Bilder, `text.txt` (alles Gelesene) und `bericht.json`. `--runs` spielt mehrere Läufe nebeneinander:
 * Zufall in Kämpfen gleicht sich erst über mehrere Läufe aus.
 * Rückgabe 1 bei Spielfehlern oder wenn der Testspieler stecken bleibt.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, launch, phonePage, serve } from './lib/browser.mjs';

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i < 0 ? d : process.argv[i + 1];
};
const CH = +arg('ch', 1),
  FROM = arg('from', ''),
  OUT = arg('out', join(tmpdir(), `lumera-tester-${CH}`)),
  RUNS = +arg('runs', 1),
  LIMIT = +arg('limit', 280) * 1000;

const list = JSON.parse(await readFile(join(ROOT, 'assets/stands.json'), 'utf8'));
const stand = list.find((s) => s.ch === CH && s.t.includes(FROM));
if (!stand) {
  console.log(
    `Keine Aufgabe „${FROM}“ in Kapitel ${CH}. Es gibt:\n  ` +
      list
        .filter((s) => s.ch === CH)
        .map((s) => s.t)
        .join('\n  '),
  );
  process.exit(1);
}

const server = await serve();
const browser = await launch();

async function play(no) {
  const dir = join(OUT, String(no));
  await mkdir(dir, { recursive: true });
  const { ctx, page, problems } = await phonePage(browser, { dev: arg('dev', 'ip'), app: true });
  // Minispiele bleiben echt, melden sich aber beim Testspieler
  await page.route('**/src/ui/minigames.js', async (r) => {
    const body = (await (await r.fetch()).text())
      .replace('export function openMinigame(', 'function openMinigame0(')
      .replace('export function openRiddle(', 'function openRiddle0(');
    const tell = `
export const openMinigame = (id, won, lose) => (openMinigame0(id, won, lose), (window.__mini = { id, won }));
export const openRiddle = (id, won, o) => (openRiddle0(id, won, o), (window.__mini = { id, won, riddle: 1 }));`;
    await r.fulfill({ body: body + tell, contentType: 'text/javascript; charset=utf-8' });
  });
  await page.goto(server.base + '?debug');
  await page.waitForSelector('#slot1');
  await page.evaluate(async (s) => {
    const m = await import('/src/core/save.js');
    const S = m.sanitizeSave(s);
    S.hp = S.max;
    m.writeSlot(1, S);
    sessionStorage.setItem('lumera-jump', JSON.stringify({ slot: 1, at: null }));
  }, stand.s);
  await page.reload();
  await page.waitForFunction(() => !!window.__dbg?.P);
  await page.evaluate(
    async ([o]) => {
      const { settings } = await import('/src/core/settings.js');
      settings.diff = o.diff;
      const m = (window.__tester = await import('/tools/lib/player.js'));
      m.takeClock();
      m.start(o);
    },
    [
      {
        pick: arg('pick', 'first'),
        to: CH,
        diff: arg('diff', 'normal'),
      },
    ],
  );
  const t0 = Date.now(),
    shots = [];
  let r;
  do {
    r = await page.evaluate(() => window.__tester.advance(900));
    if (r.shot) {
      const file = `${String(shots.length).padStart(2, '0')}-${r.shot}.png`;
      await page.screenshot({ path: join(dir, file), animations: 'disabled' });
      shots.push(file);
    }
    if (Date.now() - t0 > LIMIT) {
      r.late = true;
      break;
    }
  } while (!r.finished);
  const log = await page.evaluate(() => window.__tester.log);
  if (r.late) log.stop ||= `Zeit um bei „${r.stage}“`;
  await writeFile(join(dir, 'text.txt'), log.text.join('\n'));
  await writeFile(join(dir, 'bericht.json'), JSON.stringify({ ...log, problems, shots }, null, 1));
  await ctx.close();
  return { ...log, problems, shots, dir, secs: Math.round((Date.now() - t0) / 1000) };
}

const runs = await Promise.all(Array.from({ length: RUNS }, (_, i) => play(i + 1)));
await browser.close();
server.close();

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const KINDS = ['lauf', 'kampf', 'raetsel', 'szene', 'lesen'];
const whole = (s) => KINDS.reduce((a, k) => a + s[k], 0);
for (const [i, r] of runs.entries()) {
  console.log(`\nLauf ${i + 1} (${r.secs} s gerechnet) → ${r.dir}`);
  console.log(
    'Aufgabe'.padEnd(26) +
      'gesamt  laufen  kampf  rätsel  zusehen  lesen  leer  Weg  Zeichen  Leben min  Treffer',
  );
  for (const s of r.stages) {
    const hits = Object.entries(s.treffer).map(([k, n]) => `${k}×${n}`);
    console.log(
      s.name.slice(0, 25).padEnd(26) +
        mmss(whole(s)).padStart(6) +
        mmss(s.lauf).padStart(8) +
        mmss(s.kampf).padStart(7) +
        mmss(s.raetsel).padStart(8) +
        mmss(s.szene).padStart(9) +
        mmss(s.lesen).padStart(7) +
        `${Math.round(s.leer)}s`.padStart(6) +
        String(Math.round(s.weg)).padStart(5) +
        String(s.zeichen).padStart(9) +
        `${Math.round(s.hpMin * 100)} %`.padStart(11) +
        '  ' +
        (hits.join(' ') || '-') +
        (s.tode ? `  GEFALLEN×${s.tode}` : '') +
        (s.falls ? `  Rückschlag×${s.falls}` : ''),
    );
    if (s.boss) console.log(`    · Bosskampf ${mmss(s.boss)}`);
    for (const n of s.notes) console.log('    · ' + n);
  }
  const sum = Object.fromEntries(KINDS.map((k) => [k, r.stages.reduce((a, s) => a + s[k], 0)])),
    all = whole(sum) || 1;
  console.log(
    `Summe ${mmss(all)}: ` +
      KINDS.map((k) => `${k} ${Math.round((100 * sum[k]) / all)} %`).join(', '),
  );
  if (r.skipped.length) console.log('Nicht selbst gespielt: ' + r.skipped.join(', '));
  if (r.problems.length) console.log('SPIELFEHLER\n  ' + r.problems.join('\n  '));
  if (r.where) console.log('Lage: ' + JSON.stringify(r.where));
  console.log(r.stop ? 'STECKT FEST: ' + r.stop : 'ok: Kapitel durchgespielt');
}
process.exit(runs.some((r) => r.stop || r.problems.length) ? 1 : 0);
