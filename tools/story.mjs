/**
 * Automatischer Durchlauf der ganzen Hauptgeschichte (#136), vom ersten Gespräch bis zum Abspann.
 *
 *   node tools/story.mjs [--pick first|last] [--verbose] [--dump ordner] [--from datei] [--to kapitel] [--audit]
 *                        [--stands assets/stands.json]
 *
 * `--dump` legt zu Beginn jedes Kapitels den Spielstand ab, `--from` steigt dort wieder ein.
 * `--stands` legt vor jeder Aufgabe den Spielstand ab: die Sprungliste im Testmodus (`ui/devpanel.js`, `ui/jump.js`).
 * `--audit` prüft bei jeder Dialogseite, ob die sprechende Figur im Bild steht (#139), und listet die Ausnahmen.
 * Folgt nur den Zielen aus dem Aufgabenbuch und setzt keine einzige Flagge. Jeder Ort muss mit den Werkzeugen
 * erreichbar sein, die Lio zu diesem Zeitpunkt wirklich hat (Wegsuche über die Kacheln), sonst ist es ein Stopper.
 * Abgekürzt wird nur, was eigene Tests hat: Kämpfe gewinnt Lio sofort, Minispiele und Denkrätsel gelten als gelöst,
 * und im Dungeon werden die Truhen und der Boss direkt angesteuert (Schlüssel, Wege und Rätsel prüft tests/unit).
 */
import { readFile, writeFile } from 'node:fs/promises';
import { launch, phonePage, serve } from './lib/browser.mjs';

const arg = (k) =>
  process.argv.includes('--' + k) && process.argv[process.argv.indexOf('--' + k) + 1];
const PICK = arg('pick') || 'first',
  DUMP = arg('dump'),
  STANDS = arg('stands'),
  FROM = arg('from'),
  TO = +(arg('to') || 99),
  AUDIT = process.argv.includes('--audit'),
  VERBOSE = process.argv.includes('--verbose');
const server = await serve();
const browser = await launch();
const { page, problems } = await phonePage(browser, { dev: 'ip', app: true });

// Minispiele und Rätsel sofort gewinnen (eigene Tests), alles andere bleibt das echte Spiel
await page.route('**/src/ui/minigames.js', async (r) => {
  const body = (await (await r.fetch()).text())
    .replace('export function openMinigame(', 'function openMinigame0(')
    .replace('export function openRiddle(', 'function openRiddle0(');
  const win = `
export const openMinigame = (k, won) => setTimeout(() => won && won(99), 50);
export const openRiddle = (id, won) => setTimeout(() => won(0), 50);
void openMinigame0, openRiddle0;`;
  await r.fulfill({ body: body + win, contentType: 'text/javascript; charset=utf-8' });
});

await page.goto(server.base + '?debug');
await page.waitForSelector('#slot1');
if (FROM) {
  await page.evaluate(
    async (t) => {
      const m = await import('/src/core/save.js');
      m.writeSlot(1, await m.importText(t));
    },
    await readFile(FROM, 'utf8'),
  );
  await page.reload();
  await page.waitForSelector('#slot1');
}
await page.tap('#slot1');
if (await page.isVisible('#diff-normal')) await page.tap('#diff-normal');
while (await page.isVisible('#nx')) await page.tap('#nx');
await page.waitForFunction(() => !!window.__dbg.P);

await page.evaluate(
  async ([PICK, FROM, AUDIT]) => {
    const [quests, combat, items, dialog, voyage, run] = await Promise.all(
      ['game/quests', 'entities/combat', 'game/items', 'ui/dialog', 'game/voyage', 'game/run'].map(
        (m) => import(`/src/${m}.js`),
      ),
    );
    const d = window.__dbg,
      asked = {};
    // Der Testmodus schenkt alle Werkzeuge; hier zählt nur, was die Geschichte gibt
    const save = await import('/src/core/save.js'),
      evening = await import('/src/game/evening.js');
    d.S.items = FROM ? (await save.importText(FROM)).items : save.newSave().items;
    const bot = (window.__bot = { log: [], talk: [] });
    if (AUDIT) {
      const [{ camAt }, view, { visibleNpcs }] = await Promise.all(
        ['game/camera', 'render/view', 'game/story'].map((m) => import(`/src/${m}.js`)),
      );
      const seen = new Set();
      let page = null,
        wait = 0;
      bot.off = [];
      bot.pages = 0;
      bot.chars = 0;
      /** Lässt der Kamera Zeit und merkt Seiten, auf denen der Sprecher nicht zu sehen ist; wahr = noch warten. */
      bot.look = () => {
        const p = dialog.dlg?.pages[dialog.dlg.i];
        if (!p) return false;
        if (p !== page) ((page = p), (wait = 3), (bot.chars += p.tx.length));
        for (let i = 0; i < 6; i++) d.update(1 / 30);
        if (wait-- > 0) return true;
        if (!p.who || seen.has(p.tx)) return false;
        seen.add(p.tx);
        bot.pages++;
        const top = camAt.y - view.VH / 2,
          same = (n) =>
            n.name === p.who || n.name?.split(' ').includes(p.who) || p.who.includes(n.name);
        const all = visibleNpcs().filter((n) => n.name && same(n));
        const inside = all.some(
          (n) =>
            Math.abs(n.x * 16 - camAt.x) < view.VW / 2 - 6 &&
            n.y * 16 > top + 14 &&
            n.y * 16 < top + view.VH * 0.66,
        );
        if (!inside)
          bot.off.push(
            `${d.world.id} · ${p.who} ${all.length ? 'außerhalb' : 'fehlt'}: ${p.tx.slice(0, 70)}`,
          );
        return false;
      };
    }
    const vis = (e) => !!e && e.getClientRects().length > 0;

    /** Dialoge weitertippen, Fragen beantworten, Kämpfe gewinnen, Lio am Leben halten. */
    bot.timer = setInterval(() => {
      const g = d.game,
        dlg = document.querySelector('#dlg');
      if (!g.S || !g.P) return;
      g.S.hp = g.S.max;
      if (vis(dlg)) {
        if (bot.look?.()) return;
        const ch = [...dlg.querySelectorAll('.ch button')].filter(vis);
        if (!ch.length) {
          for (let i = 0; i < 2; i++) d.update(1 / 30);
          return dialog.dlgAdvance();
        }
        const q = dlg.innerText.replace(/\s+/g, ' ');
        // Antworten sind kurz gesperrt (#69): erst lesen, dann tippen
        if (bot.q !== q) return void ((bot.q = q), (bot.at = performance.now()));
        if (performance.now() - bot.at < 700) return;
        bot.q = '';
        asked[q] = (asked[q] || 0) + 1;
        const tone = ch.some((b) => /tone-/.test(b.className));
        // Haltung je nach Lauf; sonst zuerst zusagen, bei derselben Frage die nächste Antwort probieren
        const skip = ch.find((o) => /Ich weiß, wie es geht/.test(o.innerText)); // Übungshof
        const b = skip
          ? skip
          : tone
            ? PICK === 'last'
              ? ch[ch.length - 1]
              : ch[0]
            : ch[(asked[q] - 1) % ch.length];
        bot.log.push('» ' + b.innerText.replace(/\s+/g, ' '));
        return b.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
        );
      }
      if (g.nightAldren) d.tp(33, 63);
      if (g.evening) {
        const s = evening.SPOTS[g.evening.i];
        if (s) [g.P.x, g.P.y] = [s.x * 16, s.y * 16];
      }
      // Floß und Überfahrt gelten wie Denkrätsel als gelöst (eigene Tests)
      if (g.boats?.raft && !g.boats.done && d.S.flags.sea_met)
        ((g.boats.done = true), g.boats.won());
      if (g.sail && !g.sail.done) voyage.landVoyage();
      if (g.run && !g.run.over) run.endRun();
      // Zeitraffer: die Spielzeit läuft etwa dreimal so schnell
      for (let i = 0; i < 4; i++) d.update(1 / 30);
      // Draußen keine Zufallsgegner; Kämpfe der Geschichte gewinnt Lio sofort
      if (!d.world.def && !g.arena && !g.shade && !g.mor && !g.sink && !g.duel && !g.run)
        return void (g.ents.length = 0);
      for (const e of [...g.ents]) if (e.hp > 0) combat.hitEnemy(e, 9999, g.P.x, g.P.y, 'sword', 0);
    }, 60);

    bot.busy = () => {
      const g = d.game;
      return (
        vis(document.querySelector('#dlg')) ||
        g.state !== 'play' ||
        !!(
          g.arena ||
          g.sink ||
          g.night ||
          g.epilog ||
          g.shade ||
          g.mor ||
          g.sail ||
          g.duel ||
          g.run
        )
      );
    };
    bot.goal = () => {
      const m = quests.mainProgress(d.S);
      if (!m.cur) return null;
      const at = typeof m.cur.at === 'function' ? m.cur.at(d.S) : m.cur.at;
      return { ch: m.ch, done: m.done, short: m.cur.short, at, world: d.world.id };
    };

    /** Alle Felder, die Lio mit seinen Werkzeugen zu Fuß erreicht. */
    function reach() {
      const w = d.world,
        it = d.S.items,
        T = bot.T;
      const free = (x, y) => {
        if (x < 0 || y < 0 || x >= w.w || y >= w.h) return false;
        const t = w.t[y * w.w + x];
        if (t === T.BU) return !!it.sword;
        if (t === T.BO) return !!it.bombs;
        if (t === T.WA) return !!it.fins;
        return !T.SOLID.has(t);
      };
      const s = [Math.floor(d.P.x / 16), Math.floor(d.P.y / 16)],
        seen = new Map([[s[1] * w.w + s[0], 0]]),
        q = [s];
      for (let i = 0; i < q.length; i++) {
        const [x, y] = q[i];
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const k = (y + b) * w.w + x + a;
          if (!seen.has(k) && free(x + a, y + b)) (seen.set(k, i), q.push([x + a, y + b]));
        }
      }
      return q;
    }
    /** Neben (x, y) stellen und hinsehen; false, wenn kein Weg hinführt. */
    bot.go = (x, y) => {
      const spots = reach()
        .map(([a, b]) => ({ a: a + 0.5, b: b + 0.5, r: Math.hypot(a + 0.5 - x, b + 0.5 - y) }))
        .sort((p, q) => p.r - q.r);
      const s = spots.find((p) => p.r >= 0.7) || spots[0];
      if (!s || s.r > 2.3) return false;
      const len = s.r || 1;
      d.P.x = (x + ((s.a - x) / len) * Math.min(1.1, s.r)) * 16;
      d.P.y = (y + ((s.b - y) / len) * Math.min(1.1, s.r)) * 16;
      d.P.ang = Math.atan2(y * 16 - d.P.y, x * 16 - d.P.x);
      d.P.dir =
        Math.abs(Math.sin(d.P.ang)) > 0.7 ? (d.P.ang < 0 ? 1 : 0) : Math.cos(d.P.ang) < 0 ? 2 : 3;
      return true;
    };
    /** Auf ein Feld treten (Eingang, Strudel); false, wenn kein Weg hinführt. */
    bot.step = (x, y) => {
      if (!reach().some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) <= 1)) return false;
      d.tp(x, y);
      return true;
    };
    /** Vor eine Raumtür stellen und nach oben schauen. */
    bot.knock = (x, y) => {
      if (!bot.step(x, y + 1)) return false;
      d.P.dir = 1;
      d.P.ang = -Math.PI / 2;
      return true;
    };
    /** Einen Raum durch den Ausgang verlassen. */
    bot.out = () => {
      const w = d.world,
        k = w.t.indexOf(bot.T.EX);
      return k >= 0 && bot.step(k % w.w, Math.floor(k / w.w));
    };
    /** Im Dungeon: eine Truhe je Aufruf, danach in den Bossraum, danach zum Preis. */
    bot.dungeon = () => {
      const w = d.world,
        c = w.chests.find((q) => !d.S.opened[q.id]);
      if (c) return (items.openChest(c), 'Truhe');
      const open = d.game.pick.filter((p) => !p.got && (p.main || p.boss)),
        prize = open[(bot.n = (bot.n || 0) + 1) % (open.length || 1)];
      if (prize) return ((d.P.x = prize.x), (d.P.y = prize.y), 'Beute');
      const k = Object.keys(w.def.rooms).find((r) => w.def.rooms[r].boss);
      const [x, y] = k.split(',').map(Number);
      d.tp(x * RW + 7, y * RH + 6);
      return 'Bossraum';
    };
    bot.here = (n) => npcShown(n, d.S);
    const { npcShown } = await import('/src/world/epochs.js');
    bot.T = await import('/src/world/tiles.js');
    const { RW, RH } = await import('/src/core/config.js');
  },
  [PICK, FROM && (await readFile(FROM, 'utf8')), AUDIT],
);

const idle = async (ms = 25000) => {
  let calm = 0;
  for (const end = Date.now() + ms; Date.now() < end;) {
    calm = (await page.evaluate(() => window.__bot.busy())) ? 0 : calm + 1;
    if (calm >= 6) return true;
    await page.waitForTimeout(60);
  }
  return false;
};

let fail = '',
  last = '',
  tries = 0;
const stands = [];
let steps = 0;
const t0 = Date.now();
while (!fail) {
  if (!(await idle(60000))) {
    fail =
      'Spiel hängt: ' +
      (await page.evaluate(() =>
        JSON.stringify([
          window.__bot.goal(),
          window.__dbg.game.state,
          document.querySelector('#dlg')?.innerText,
        ]),
      ));
    break;
  }
  const g = await page.evaluate(() => window.__bot.goal());
  if (!g || g.ch > TO) break;
  const key = g.ch + ':' + g.done + ' ' + g.short;
  if (key !== last) {
    if (DUMP && g.ch !== +last.split(':')[0])
      await writeFile(
        `${DUMP}/${PICK}-${g.ch}.txt`,
        await page.evaluate(async () =>
          (await import('/src/core/save.js')).exportText(window.__dbg.S),
        ),
      );
    if (STANDS && !stands.some((q) => q.ch === g.ch && q.t === g.short))
      stands.push({
        ch: g.ch,
        t: g.short,
        at: g.at ?? null,
        s: await page.evaluate(() => JSON.parse(JSON.stringify(window.__dbg.S))),
      });
    if (VERBOSE || g.ch !== +last.split(':')[0]) console.log(`Kapitel ${g.ch}: ${g.short}`);
    last = key;
    tries = 0;
    steps++;
  }
  if (++tries > 90) {
    fail = `kein Fortschritt bei „${g.short}“ (Kapitel ${g.ch}, Welt ${g.world})`;
    break;
  }
  const did = await page.evaluate((g) => {
    const d = window.__dbg,
      b = window.__bot,
      w = d.world;
    if (w.def) return b.dungeon();
    // Begehbarer Raum: zu seinem Ziel, sonst zur Tür hinaus
    if (w.id.startsWith('in:')) {
      const r = w.goal?.(d.S);
      if (r) return b.go(...r) ? 'A' : 'KEIN WEG';
      return b.out() ? 'hinaus' : 'KEIN WEG';
    }
    if (!g.at) return 'ohne Ort';
    let [x, y] = Array.isArray(g.at) ? g.at : [];
    if (g.at === 'vortex') return b.step(w.vortex.x, w.vortex.y) ? 'Strudel' : 'KEIN WEG';
    if (typeof g.at === 'string') {
      // Rätselfelder vor dem Eingang gelten wie Denkrätsel als gelöst (tests/unit/halls.test.js)
      for (const q of w.fields || []) d.S.cleared[`${w.id}:${q.k}:pz`] = 1;
      const e = w.ent.find((n) => n.d === g.at);
      if (!e) return 'Eingang fehlt: ' + g.at;
      return b.step(e.x, e.y) ? 'Eingang' : 'KEIN WEG';
    }
    // Ziel ist ein Rätselfeld in der Stadt: hingehen genügt (gelöst wird es in tests/browser, Gruppe „Spielszenen“)
    const field = (w.fields || []).find(
      (q) =>
        x > q.ox - 3 &&
        x < q.ox + 15 &&
        y > q.oy - 3 &&
        y < q.oy + 11 &&
        !d.S.cleared[`${w.id}:${q.k}:pz`],
    );
    if (field) {
      if (!b.go(x, y)) return 'KEIN WEG';
      d.S.cleared[`${w.id}:${field.k}:pz`] = 1;
      return 'Rätselfeld';
    }
    const door = Object.keys(w.rooms || {})
      .map((k) => k.split(',').map(Number))
      .find(([a, c]) => Math.hypot(a + 0.5 - x, c + 1.6 - y) < 1.2);
    if (door) return b.knock(...door) ? 'A' : 'KEIN WEG';
    if (w.vortex && Math.hypot(w.vortex.x + 0.5 - x, w.vortex.y + 0.5 - y) < 1.5)
      return b.step(w.vortex.x, w.vortex.y) ? 'Strudel' : 'KEIN WEG';
    // Das Ziel zeigt manchmal ein Feld neben die Figur
    const thing = Object.keys(w.acts || {}).some((k) => {
      const [a, c] = k.split(',').map(Number);
      return Math.hypot(a + 0.5 - x, c + 0.5 - y) < 1.2;
    });
    const n = (thing ? [] : w.npcs)
      .filter((q) => !q.hid && b.here(q) && Math.hypot(q.x - x, q.y - y) < 1.6)
      .sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
    return b.go(n ? n.x : x, n ? n.y : y) ? 'A' : 'KEIN WEG';
  }, g);
  if (VERBOSE && did !== 'Truhe')
    console.log(
      '   ',
      did,
      await page.evaluate(() => {
        const { P, world, game } = window.__dbg;
        return [world.id, Math.floor(P.x / 16), Math.floor(P.y / 16), game.ents.length].join(' ');
      }),
    );
  if (did === 'KEIN WEG' && tries > 5)
    fail = `kein Weg zu „${g.short}“ (Kapitel ${g.ch}, Welt ${g.world})`;
  if (did === 'A') await page.keyboard.press('KeyJ');
  await page.waitForTimeout(150);
}
if (STANDS && !fail) await writeFile(STANDS, JSON.stringify(stands));
const end = await page.evaluate(() => {
  clearInterval(window.__bot.timer);
  const { S } = window.__dbg;
  return {
    picks: window.__bot.log.length,
    items: Object.keys(S.items).filter((k) => S.items[k]),
    end: S.flags.space_end,
    pages: window.__bot.pages,
    chars: window.__bot.chars,
    off: window.__bot.off,
  };
});
if (AUDIT)
  console.log(
    `${end.pages} Seiten mit Sprecher, nicht im Bild: ${end.off.length}, ${end.chars} Zeichen Text\n  ${end.off.join('\n  ')}`,
  );
if (!fail && !end.end && TO === 99) fail = 'Aufgaben fertig, aber der Epilog fehlt';
console.log(
  `${steps} Ziele, ${end.picks} Antworten, ${Math.round((Date.now() - t0) / 1000)} s · Werkzeuge: ${end.items.join(', ')}`,
);
if (problems.length) console.log('Fehler im Spiel:\n  ' + problems.join('\n  '));
console.log(
  fail ? 'STOPPER: ' + fail : 'ok: Geschichte von Anfang bis Ende spielbar (' + PICK + ')',
);
await browser.close();
server.close();
process.exit(fail || problems.length ? 1 : 0);
