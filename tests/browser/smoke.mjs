/**
 * Browser-Rauchtest: startet einen kleinen lokalen Server, öffnet das Spiel in
 * Chromium und spielt die wichtigsten Abläufe an. Schlägt fehl bei JS-Fehlern,
 * CSP-Verstößen oder fehlenden Dateien.
 *
 * Aufruf: npm run test:browser
 * Chromium-Pfad optional über CHROMIUM_PATH.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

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
const base = `http://127.0.0.1:${server.address().port}/`;

const executablePath =
  process.env.CHROMIUM_PATH ||
  (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({ viewport: { width: 844, height: 390 } });

const problems = [];
page.on('pageerror', (e) => problems.push('JS-Fehler: ' + e.message));
page.on('console', (m) => m.type() === 'error' && problems.push('Konsole: ' + m.text()));
page.on('response', (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`));

let failed = 0;
async function step(name, fn) {
  try {
    await fn();
    console.log('ok   ' + name);
  } catch (e) {
    failed++;
    console.log('FAIL ' + name + '\n     ' + e.message);
    // Zustand zur Fehlersuche (z. B. auf langsamen CI-Rechnern)
    const info = await page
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
    if (info) console.log('     Zustand: ' + info);
  }
}
/** Wartet, bis eine laufende Boss-Vorstellung vorbei ist (sie kommt bei jedem Kampf). */
const introDone = () =>
  page.evaluate(async () => {
    const m = await import('/src/render/fx.js');
    for (let i = 0; i < 80 && m.fxState().intro; i++) await new Promise((r) => setTimeout(r, 100));
  });

const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

try {
  await step('Titel lädt mit lokalen Schriften', async () => {
    await page.goto(base + '?debug');
    await page.waitForSelector('#slot1');
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.fonts.check('16px "Pixelify Sans"')),
      'Pixelschrift fehlt',
    );
    const text = await page.evaluate(() => document.getElementById('screen').innerText);
    expect(!/false|undefined|null/.test(text), 'Platzhalter-Text im Titel: ' + text);
  });

  await step('Prolog und Spielstart', async () => {
    await page.click('#slot1');
    for (let i = 0; i < 5; i++) await page.click('#nx');
    await page.waitForTimeout(1200);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
    }
    expect(await page.evaluate(() => !!window.__dbg.P), 'kein Held');
  });

  await step('Übungshof: Aldren bietet Übung an, ablehnen und abbrechen geht (#41)', async () => {
    const drain = async () => {
      for (let i = 0; i < 40; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(100);
      }
    };
    const talkAldren = () =>
      page.evaluate(async () => {
        const d = window.__dbg;
        d.S.items.sword = false;
        const n = d.world.npcs.find((n) => n.id === 'aldren');
        (await import('/src/game/npcs.js')).talk(n);
      });
    // 1. ablehnen: kein Übungshof, Steuerung kurz erklärt
    await talkAldren();
    await drain();
    await page.click('#dlg .ch button >> nth=1');
    await drain();
    const skip = await page.evaluate(() => ({
      w: window.__dbg.world.id,
      skip: window.__dbg.S.flags.tut_skip,
      sword: window.__dbg.S.items.sword,
      glove: window.__dbg.S.items.glove,
      bombs: window.__dbg.S.bombs,
    }));
    // 2. üben, dann bei Aldren abbrechen: zurück am Leuchtturm, Leihgaben weg
    await talkAldren();
    await drain();
    await page.click('#dlg .ch button >> nth=0');
    await page.waitForTimeout(1200);
    await drain();
    const inside = await page.evaluate(() => ({
      w: window.__dbg.world.id,
      step: window.__dbg.game.tut && window.__dbg.game.tut.step,
      dummies: window.__dbg.game.ents.filter((e) => e.t === 'dummy').length,
    }));
    await page.evaluate(async () => {
      const d = window.__dbg;
      (await import('/src/game/npcs.js')).talk(d.world.npcs[0]);
    });
    await page.click('#dlg .ch button >> nth=1');
    await page.waitForTimeout(1500);
    await drain();
    await page.waitForTimeout(800);
    for (let i = 0; i < 10 && (await page.isVisible('#dlg')); i++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
    }
    const out = await page.evaluate(() => {
      const d = window.__dbg;
      return {
        w: d.world.id,
        tut: !!d.game.tut,
        done: d.S.flags.tut_done,
        glove: d.S.items.glove,
        bombs: d.S.bombs,
        tiles: !!d.S.tiles.tut,
      };
    });
    expect(
      skip.w === 'over' &&
        skip.skip &&
        skip.sword &&
        inside.w === 'tut' &&
        inside.step === 0 &&
        inside.dummies === 2 &&
        out.w === 'over' &&
        !out.tut &&
        out.done &&
        out.glove === skip.glove &&
        out.bombs === skip.bombs &&
        !out.tiles,
      JSON.stringify({ skip, inside, out }),
    );
  });

  await step('Laufen und Angreifen', async () => {
    await page.evaluate(() => (window.__dbg.S.items.sword = true));
    const x0 = await page.evaluate(() => window.__dbg.P.x);
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(400);
    await page.keyboard.up('ArrowRight');
    const x1 = await page.evaluate(() => window.__dbg.P.x);
    expect(x1 > x0, `Held bewegt sich nicht (${x0} → ${x1})`);
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(60);
    }
  });

  await step('Alle Dungeons und Höhlen betretbar', async () => {
    const ids = await page.evaluate(() => Object.keys(window.__dbg.DUN));
    expect(ids.length >= 13, `zu wenige Dungeons (${ids.length})`);
    for (const id of ids) {
      await page.evaluate((d) => window.__dbg.enterDun(d), id);
      await page.waitForTimeout(500);
      const wid = await page.evaluate(() => window.__dbg.world.id);
      expect(wid === id, `Dungeon ${id} nicht betreten (${wid})`);
    }
  });

  await step('Alle Gegner und Bosse laufen ohne Fehler', async () => {
    const n = await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterDun('ruin');
      const types = Object.keys(d.ED);
      d.game.ents = types.map((t, i) =>
        d.mkEnemy(t, 32 + (i % 6) * 30, 400 + Math.floor(i / 6) * 30),
      );
      await new Promise((r) => setTimeout(r, 800));
      return types.length;
    });
    expect(n >= 15, 'Gegnertypen fehlen');
  });

  await step('Oberwelt mit allen Werkzeugen', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      Object.assign(d.S.items, { hook: true, lantern: true, glove: true, boomerang: true });
      d.enterOver(120, 30);
      for (const sel of ['hook', 'lantern', 'boomerang']) {
        d.S.sel = sel;
        d.useItem();
        await new Promise((r) => setTimeout(r, 400));
      }
      d.S.flags.wish = true; // keine zufällige Sternschnuppe, die später Dialoge öffnet
      d.S.time += 300; // Nacht
      await new Promise((r) => setTimeout(r, 300));
    });
  });

  await step('Zeichnen bleibt im Gleichgewicht (save/restore) mit allen Gegnern', async () => {
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterDun('ruin');
      await new Promise((ok) => setTimeout(ok, 400));
      const g = d.game;
      const rx = g.room.x * 15 * 16,
        ry = g.room.y * 11 * 16;
      g.ents = Object.keys(d.ED).map((t, i) =>
        d.mkEnemy(t, rx + 40 + (i % 6) * 28, ry + 40 + Math.floor(i / 6) * 28),
      );
      g.P.inv = 5;
      const cx = document.getElementById('c').getContext('2d');
      let depth = 0;
      const save = cx.save,
        restore = cx.restore;
      cx.save = function () {
        depth++;
        return save.call(this);
      };
      cx.restore = function () {
        depth--;
        return restore.call(this);
      };
      await new Promise((ok) => setTimeout(ok, 300));
      delete cx.save;
      delete cx.restore;
      const t = cx.getTransform();
      return { depth, identity: t.isIdentity };
    });
    expect(r.depth === 0, `save/restore unausgeglichen: ${r.depth}`);
  });

  await step('Schiebeblock: schräg versetzt dagegenlaufen und mit A schieben', async () => {
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterDun('moss');
      await new Promise((ok) => setTimeout(ok, 400));
      const w = d.world;
      // einen Block mit freiem Feld rechts daneben und links davon suchen
      let bx = -1,
        by = -1;
      for (let i = 0; i < w.t.length && bx < 0; i++) {
        const x = i % w.w,
          y = Math.floor(i / w.w);
        if (w.t[i] === 39) {
          const free = (t) => t === 13 || t === 40;
          if (free(w.t[i - 1]) && free(w.t[i + 1]) && free(w.t[i + 2])) {
            bx = x;
            by = y;
          }
        }
      }
      if (bx < 0) return { skip: true };
      d.tp(bx - 1, by);
      await new Promise((ok) => setTimeout(ok, 300));
      d.game.ents = []; // Fledermäuse könnten das Zielfeld belegen
      d.tp(bx - 1, by);
      d.P.y += 5; // absichtlich nicht mittig
      return { bx, by };
    });
    if (r.skip) throw new Error('kein Block gefunden');
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(700);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.up('ArrowRight');
    const moved = await page.evaluate(
      ({ bx, by }) => window.__dbg.world.t[by * window.__dbg.world.w + bx] !== 39,
      r,
    );
    expect(moved, `Block bei ${r.bx},${r.by} hat sich nicht bewegt`);
    // Mit A direkt schieben
    const movedA = await page.evaluate(async ({ bx, by }) => {
      const d = window.__dbg;
      d.game.ents = [];
      d.tp(bx, by);
      d.P.dir = 3;
      d.P.ang = 0;
      return d.world.t[by * d.world.w + bx + 1] === 39;
    }, r);
    expect(movedA, 'Block liegt nicht dort, wo er hingeschoben wurde');
    {
      await page.keyboard.press('Space');
      await page.waitForTimeout(150);
      const ok = await page.evaluate(
        ({ bx, by }) => window.__dbg.world.t[by * window.__dbg.world.w + bx + 1] !== 39,
        r,
      );
      expect(ok, 'A schiebt den Block nicht');
    }
  });

  await step('Boss-Beute geht nicht verloren (auch in alten Spielständen)', async () => {
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      const rooms = await import('./src/game/rooms.js');
      d.enterDun('moss');
      await new Promise((ok) => setTimeout(ok, 300));
      const S = d.S;
      const max0 = S.max,
        ore0 = S.ore,
        sh0 = S.shards;
      d.game.pick.push(
        { k: 'hc', x: 0, y: 0, t: 0 },
        { k: 'ore', x: 0, y: 0, t: 0 },
        { k: 'shard', x: 0, y: 0, t: 0 },
      );
      const lines = rooms.collectBossLoot();
      return {
        dMax: S.max - max0,
        dOre: S.ore - ore0,
        dSh: S.shards - sh0,
        lines: lines.length,
      };
    });
    expect(r.dMax === 15 && r.dOre === 2 && r.dSh === 1 && r.lines === 1, JSON.stringify(r));
  });

  await step('Werkzeugleiste: öffnen, wählen, B-Taste zeigt Vorrat', async () => {
    await page.evaluate(() => {
      const d = window.__dbg;
      Object.assign(d.S.items, { bombs: true, bow: true });
      d.S.arrows = 7;
      d.S.sel = 'bombs';
    });
    await page.click('#bS');
    await page.waitForTimeout(150);
    expect(await page.isVisible('#wheel'), 'Leiste öffnet sich nicht');
    const n = await page.locator('#wheel .slot').count();
    expect(n >= 4, `zu wenige Werkzeuge in der Leiste (${n})`);
    await page.click('#wheel .slot:nth-child(2)');
    await page.waitForTimeout(150);
    expect(!(await page.isVisible('#wheel')), 'Leiste schließt nicht');
    expect((await page.evaluate(() => window.__dbg.S.sel)) === 'bow', 'Bogen nicht gewählt');
    expect((await page.textContent('#bB .ammo')) === '7', 'Pfeilzahl fehlt auf B');
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(100);
    expect((await page.evaluate(() => window.__dbg.S.sel)) === 'bombs', 'Taste 1 wählt nicht');
  });

  await step('Runensteine öffnen das Siegel der Frostfeste', async () => {
    const stones = [
      [104, 30],
      [133, 46],
      [146, 14],
    ];
    const tileAt = (x, y) =>
      page.evaluate(([a, b]) => window.__dbg.game.over.t[b * window.__dbg.game.over.w + a], [x, y]);
    const ent = await page.evaluate(() => {
      const d = window.__dbg;
      for (const k of Object.keys(d.S.flags)) if (k.startsWith('rune')) delete d.S.flags[k];
      for (const k of Object.keys(d.S.visited)) if (k.startsWith('frost:')) delete d.S.visited[k];
      d.S.done.frost = false;
      const e = d.game.over.ent.find((n) => n.d === 'frost');
      return [e.x, e.y];
    });
    for (const [x, y] of stones) {
      await page.evaluate(
        ([a, b]) => {
          const d = window.__dbg;
          d.enterOver(a + 0.5, b + 1.6);
          d.game.state = 'play';
          d.P.dir = 1;
        },
        [x, y],
      );
      await page.waitForTimeout(150);
      await page.keyboard.press('Space');
      await page.waitForTimeout(150);
      for (let i = 0; i < 15 && (await page.isVisible('#dlg')); i++) {
        await page.keyboard.press('Enter');
        await page.waitForTimeout(150);
      }
    }
    const lit = await page.evaluate(() =>
      Object.keys(window.__dbg.S.flags).filter((k) => k.startsWith('rune_frost')),
    );
    expect(lit.length === 3, 'nicht alle Steine entzündet: ' + lit.join(','));
    expect((await tileAt(...ent)) === 12, 'Siegel nicht geöffnet');
    expect(
      await page.evaluate(() => window.__dbg.S.flags.runes_frost === 1),
      'Flag runes_frost fehlt',
    );
  });

  await step('Überblick: Zielanzeige, Reise-Reiter und zoombare Karte', async () => {
    await page.evaluate(() => {
      const d = window.__dbg;
      d.enterOver(40, 62);
      d.game.state = 'play';
    });
    await page.waitForTimeout(300);
    expect(await page.isVisible('#goal'), 'Zielanzeige fehlt');
    expect(((await page.textContent('#goal')) || '').length > 4, 'Zielanzeige leer');
    await page.click('#goal');
    await page.waitForTimeout(200);
    expect(await page.isVisible('#menu .nowbox'), 'Reise-Überblick fehlt');
    expect(!(await page.isVisible('#bA')), 'Tasten liegen über dem Menü');
    await page.click('#goalMapBtn');
    await page.waitForTimeout(300);
    const snap = () =>
      page.$eval('.mapcv', (c) => c.toDataURL().length + ':' + c.toDataURL().slice(-200));
    const a = await snap();
    await page.click('.mapctl button:first-child');
    await page.waitForTimeout(150);
    expect(a !== (await snap()), 'Zoom ändert die Karte nicht');
    expect(!(await page.isVisible('#menu .tabs')), 'Karte ist nicht bildschirmfüllend');
    await page.click('.maptop button:first-child');
    await page.waitForTimeout(150);
    expect(await page.isVisible('#menu .tabs'), 'Verkleinern führt nicht ins Menü zurück');
    // #27: sechs Reiter, Unterreiter, jede Seite passt auf einen Bildschirm
    const tabs = await page.$$eval('#menu .tabs [data-tab]', (b) => b.map((x) => x.dataset.tab));
    expect(tabs.join() === 'char,gear,talents,quests,diary,options', 'Reiter: ' + tabs);
    for (const [t, s] of [
      ['char', 'attr'],
      ['gear', 'bag'],
      ['quests', 'story'],
    ]) {
      await page.click(`#menu .tabs [data-tab="${t}"]`);
      await page.click(`#menu .subs [data-sub="${s}"]`);
      const fit = await page.$eval('#menu .panel', (p) => p.scrollHeight - p.clientHeight);
      expect(fit <= 2, `${t}/${s} ist ${fit}px zu hoch`);
    }
    await page.click('#menu .tabs .close');
    await page.waitForTimeout(150);
    expect(await page.isVisible('#bA'), 'Tasten kommen nach dem Menü nicht zurück');
    expect(
      (await page.evaluate(() => window.__dbg.game.state)) === 'play',
      'Spiel läuft nicht weiter',
    );
  });

  await step('Neue Bosse: alle Angriffsmuster laufen', async () => {
    const seen = await page.evaluate(async () => {
      const d = window.__dbg;
      const out = new Set();
      for (const t of ['frostgolem', 'moorhydra', 'stormwyrm']) {
        d.enterDun('sky');
        const g = d.game;
        const rx = g.room.x * 15 * 16,
          ry = g.room.y * 11 * 16;
        const b = d.mkEnemy(t, rx + 7.5 * 16, ry + 3.5 * 16);
        g.ents = [b];
        for (let i = 0; i < 2400; i++) {
          if (i === 1200) b.hp = Math.floor(b.max / 2) - 1;
          g.S.hp = g.S.max;
          g.P.inv = 1;
          g.P.x = rx + 7.5 * 16;
          g.P.y = ry + 7.5 * 16;
          d.update(1 / 60);
          out.add(t + ':' + b.st);
          g.shots.forEach((s) => out.add(s.k));
        }
      }
      return [...out];
    });
    for (const k of ['spike', 'icicle', 'puddle', 'bolt', 'moorhydra:under', 'stormwyrm:sky'])
      expect(seen.includes(k), `fehlt: ${k} (${seen.join(' ')})`);
  });

  await step('Dungeon verlassen speichert den Spielstand', async () => {
    await page.evaluate(() => window.__dbg.enterDun('moss'));
    await page.waitForTimeout(500);
    // Held direkt auf den Ausgang (eine Kachel unter dem Startpunkt) stellen
    await page.evaluate(() => {
      const { P, world } = window.__dbg;
      P.x = world.start.x * 16;
      P.y = (world.start.y + 1) * 16;
    });
    await page.waitForTimeout(1500);
    expect((await page.evaluate(() => window.__dbg.world.id)) === 'over', 'nicht in der Oberwelt');
  });

  await step(
    'Doggo läuft mit, setzt sich, lässt sich streicheln und fällt nur aus (#33)',
    async () => {
      const res = await page.evaluate(async () => {
        const d = window.__dbg;
        const c = await import('/src/game/companions.js');
        const dc = await import('/src/entities/companion.js');
        const en = await import('/src/entities/enemies.js');
        const dm = await import('/src/ui/dialog.js');
        // warten und dabei aufpoppende Story-Dialoge schließen
        const sl = async (ms) => {
          for (let t = 0; t < ms; t += 100) {
            if (dm.dlg) dm.dlgAdvance();
            await new Promise((r) => setTimeout(r, 100));
          }
        };
        if (!d.world.ow) {
          d.travel('over');
          await sl(3000);
        }
        d.game.ents.length = 0;
        c.joinCompanion('doggo');
        c.setActive('doggo');
        await sl(2500);
        const sits = d.game.comp && d.game.comp.pose === 'sit';
        const bond = d.S.comp.have.doggo.bond;
        d.S.time += 60;
        dc.petCompanion();
        const petted = d.S.comp.have.doggo.bond > bond;
        const foes = [];
        for (let i = 0; i < 2; i++) {
          const e = en.mkEnemy('slime', d.P.x + 30 + i * 8, d.P.y);
          e.stun = 99;
          d.game.ents.push(e);
          foes.push([e, e.hp]);
        }
        await sl(3000);
        // gebissen: ein Schleim hat Leben verloren
        const fights = foes.some(([e, hp]) => e.hp < hp || e.dead);
        d.game.ents.length = 0;
        d.game.comp.hp = 0;
        d.game.comp.down = 1;
        await sl(1300);
        return { sits, petted, fights, up: d.game.comp.down <= 0 && d.game.comp.hp > 0 };
      });
      expect(res.sits && res.petted && res.fights && res.up, JSON.stringify(res));
    },
  );

  await step('Entscheidung mit Ton landet im Tagebuch', async () => {
    const res = await page.evaluate(async () => {
      const dlg = await import('/src/ui/dialog.js');
      const ch = await import('/src/game/choices.js');
      let got = -1;
      dlg.ask('', 'Test?', [{ t: 'Helfen', tone: 'mit' }, 'Nein'], (k) => {
        got = k;
        ch.choose('smoke_test', k, { t: 'Test', k: 'Geholfen', tone: 'mit', light: 1 });
      });
      return got;
    });
    expect(res === -1, 'Auswahl ohne Tippen');
    await page.waitForSelector('#dlg .ch button.tone-mit', { timeout: 4000 });
    await page.click('#dlg .ch button.tone-mit');
    const ok = await page.evaluate(async () => {
      const st = window.__dbg.S.story;
      const m = await import('/src/ui/menu.js');
      m.openMenu('diary');
      const shown = [...document.querySelectorAll('#menu .dentry')].some((x) =>
        x.textContent.includes('Geholfen'),
      );
      m.close();
      return st.ch.smoke_test === 0 && st.light >= 1 && shown;
    });
    expect(ok, 'Entscheidung nicht gespeichert');
  });

  await step('Kapitel 0: Die Nacht der Leere führt in die Steinzeit', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      if (d.world.id !== 'over') d.travel('over');
      await new Promise((r) => setTimeout(r, 1200));
      const pr = await import('/src/game/prologue.js');
      pr.nightOfVoid();
    });
    for (let i = 0; i < 80; i++) {
      const w = await page.evaluate(() => window.__dbg.world.id);
      if (w === 'stone') break;
      if (await page.isVisible('#dlg .ch button')) await page.click('#dlg .ch button >> nth=2');
      else await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
    }
    const r = await page.evaluate(() => {
      const d = window.__dbg;
      return { w: d.world.id, f: d.S.flags, ch: d.S.story.ch.c0_night, night: d.game.night };
    });
    expect(r.w === 'stone', 'nicht in der Steinzeit: ' + r.w);
    expect(r.f.c0_night && r.f.c0_grey && r.ch === 2 && !r.night, 'Nacht nicht sauber beendet');
  });

  await step('Kapitel 1: Ula, Lis Zeichen, Bruk und die Wahl über Kroh', async () => {
    const drain = async (n = 40) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(120);
      }
    };
    const talk = (id) =>
      page.evaluate(async (id) => {
        const m = await import('/src/game/npcs.js');
        m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
      }, id);
    await page.waitForTimeout(1800);
    await drain();
    await talk('ula0');
    await drain();
    await talk('li');
    for (let i = 0; i < 3; i++) {
      await drain();
      await page.click(`#dlg .ch button >> nth=${i}`);
      await page.waitForTimeout(200);
    }
    await drain();
    await talk('bruk');
    await drain();
    const mid = await page.evaluate(() => window.__dbg.S.flags);
    expect(mid.st_ula && mid.st_lang, 'Ula oder Lis Zeichen fehlen');
    const max0 = await page.evaluate(async () => {
      const d = window.__dbg;
      d.S.flags.st_sab = 1;
      (await import('/src/game/stoneage.js')).krohScene(() => (window.__krohDone = 1));
      return d.S.max;
    });
    await drain();
    await page.click('#dlg .ch button.tone-mit');
    await page.waitForTimeout(200);
    await drain();
    const r = await page.evaluate(() => {
      const d = window.__dbg;
      return { done: window.__krohDone, f: d.S.flags, ch: d.S.story.ch.st_kroh, max: d.S.max };
    });
    expect(r.done === 1 && r.ch === 1, 'Kroh-Wahl nicht abgeschlossen');
    expect(r.f.kroh_saved && r.f.st_drain && r.f.page_1, 'Folgen der Wahl fehlen');
    expect(r.max < max0, 'Kraftverlust nach der Rettung fehlt');
  });

  await step('Feuer bohren: Wischen bringt das Feuer, Aufhören schließt (#58)', async () => {
    const open = () =>
      page.evaluate(async () => {
        const m = await import('/src/ui/minigames.js');
        window.__fire = 0;
        m.openMinigame('fire', () => (window.__fire = 1));
      });
    await open();
    await page.click('#drillQuit');
    expect(
      !(await page.isVisible('#drill')) && !(await page.evaluate(() => window.__fire)),
      'Aufhören',
    );
    await open();
    const box = await page.locator('#drill').boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.35, y);
    await page.mouse.down();
    for (let i = 0; i < 40 && (await page.isVisible('#drill')); i++) {
      await page.mouse.move(box.x + box.width * (i % 2 ? 0.35 : 0.65), y, { steps: 2 });
    }
    await page.mouse.up();
    await page.waitForTimeout(2200);
    expect(await page.evaluate(() => window.__fire === 1), 'Feuer brennt nicht');
    expect(!(await page.isVisible('#drill')), 'Szene bleibt offen');
  });

  await step('Alle Minispiele als Wischszene: öffnen, laufen, Aufhören (#58)', async () => {
    for (const k of [
      'disc',
      'stars',
      'valve',
      'switch',
      'code',
      'lander',
      'smoke',
      'punch',
      'dance',
    ]) {
      await page.evaluate(async (k) => {
        (await import('/src/ui/minigames.js')).openMinigame(k, () => {});
      }, k);
      await page.waitForSelector('#drill', { timeout: 2000 });
      await page.mouse.click(420, 200);
      await page.waitForTimeout(900);
      await page.click('#drillQuit');
      expect(!(await page.isVisible('#drill')), k + ' bleibt offen');
      expect(
        await page.evaluate(() => window.__dbg.game.state !== 'mini'),
        k + ': Spiel bleibt angehalten',
      );
    }
    // Diskus per Tastatur: Schwung bis in den goldenen Bereich, loslassen
    await page.evaluate(async () => {
      window.__disc = 0;
      (await import('/src/ui/minigames.js')).openMinigame('disc', () => (window.__disc = 1));
    });
    await page.keyboard.down('Space');
    await page.waitForTimeout(1700);
    await page.keyboard.up('Space');
    await page.waitForTimeout(3600);
    expect(await page.evaluate(() => window.__disc === 1), 'Diskus-Rekord nicht erreicht');
  });

  await step('Kapitel 2: Arena, Orakel, Archiv und die Wahrheit über Pythera', async () => {
    const drain = async (n = 40) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(120);
      }
    };
    const talk = (id) =>
      page.evaluate(async (id) => {
        const m = await import('/src/game/npcs.js');
        m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
      }, id);
    await page.evaluate(() => {
      const d = window.__dbg;
      d.S.flags.st_end = 1;
      d.S.hp = d.S.max;
      d.travel('anti');
    });
    await page.waitForTimeout(2600);
    await drain();
    await page.waitForTimeout(900);
    await drain();
    expect(await page.evaluate(() => window.__dbg.S.flags.an_spy), 'Verhaftung fehlt');
    await talk('judge');
    await drain();
    await page.click('#dlg .ch button >> nth=0');
    for (let w = 0; w < 4; w++) {
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        const d = window.__dbg;
        d.S.hp = d.S.max;
        for (const e of d.game.ents) if (e.arena) e.hp = 0;
      });
    }
    await page.waitForTimeout(300);
    await drain();
    for (const id of ['thea', 'pythera', 'kleon']) {
      await talk(id);
      await drain();
      await page.waitForTimeout(200);
      await drain();
    }
    const mid = await page.evaluate(() => ({
      f: window.__dbg.S.flags,
      talia: !!window.__dbg.S.flags.ally_talia,
    }));
    expect(mid.f.an_arena && mid.f.an_council && mid.f.an_sealed, 'Hauptweg der Antike hängt');
    expect(mid.talia, 'Talia ist nicht mitgekommen');
    await page.evaluate(async () => {
      (await import('/src/game/antiquity.js')).pytheraScene(() => (window.__pyDone = 1));
    });
    await drain();
    await page.click('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(() => (window.__dbg.S.done.labyr = true));
    await talk('thea');
    await drain();
    await page.click('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
    const r = await page.evaluate(() => ({
      done: window.__pyDone,
      f: window.__dbg.S.flags,
      ch: window.__dbg.S.story.ch,
    }));
    expect(r.done === 1 && r.f.an_proph && r.f.page_2, 'Pytheras Prophezeiung fehlt');
    expect(r.ch.an_truth === 1 && r.f.ant_end && !r.f.talia_hurt, 'Ende der Antike stimmt nicht');
  });

  await step('Kapitel 3: Ordenskarte, Varga und Marens Abschied vom Hafen', async () => {
    const drain = async (n = 50) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(120);
      }
    };
    const talk = (id) =>
      page.evaluate(async (id) => {
        const m = await import('/src/game/npcs.js');
        m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
      }, id);
    await page.evaluate(() => window.__dbg.travel('sea'));
    await page.waitForTimeout(2600);
    await drain();
    await talk('marena');
    await drain();
    await page.evaluate(() => {
      for (const id of ['se:m1', 'se:m2', 'se:m3']) window.__dbg.S.opened[id] = 1;
    });
    await talk('brick');
    await drain();
    expect(
      await page.evaluate(() => window.__dbg.S.flags.sea_map),
      'Brick hat die Karte nicht gelesen',
    );
    await talk('varga');
    await drain();
    await page.click('#dlg .ch button.tone-ehrlich');
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(async () => {
      (await import('/src/game/seafaring.js')).krakenScene(() => (window.__krDone = 1));
    });
    await drain();
    await page.evaluate(() => (window.__dbg.S.done.nebel = true));
    await talk('marena');
    await drain();
    await page.waitForTimeout(200);
    await drain();
    const r = await page.evaluate(() => ({
      done: window.__krDone,
      f: window.__dbg.S.flags,
      comp: window.__dbg.S.comp.have,
    }));
    expect(r.done === 1 && r.f.page_3, 'Tagebuchseite 3 fehlt');
    expect(r.f.varga_alive && !r.f.jonte_gone, 'Varga sollte leben');
    expect(r.f.sea_end && r.f.ally_maren && r.f.ally_talia, 'Ende der Seefahrt stimmt nicht');
  });

  await step('Kapitel 4: Hanna, die Zeugen und die Liste der Vierzig', async () => {
    const drain = async (n = 60) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(110);
      }
    };
    const talk = (id) =>
      page.evaluate(async (id) => {
        const m = await import('/src/game/npcs.js');
        m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
      }, id);
    await page.evaluate(() => window.__dbg.travel('steam'));
    await page.waitForTimeout(2600);
    await drain();
    await page.waitForTimeout(900);
    await drain();
    await page.waitForTimeout(200);
    await drain();
    for (const id of ['otto', 'marlene', 'gruber']) {
      await talk(id);
      await drain();
    }
    const mid = await page.evaluate(() => ({
      f: window.__dbg.S.flags,
      kessel: !!window.__dbg.S.flags.ally_kessel,
    }));
    expect(mid.f.steam_hid && mid.f.steam_wit && mid.kessel, 'Hanna, Zeugen oder Kessel fehlen');
    await page.evaluate(async () => {
      for (const id of ['sm:l1', 'sm:l2', 'sm:l3']) window.__dbg.S.opened[id] = 1;
      (await import('/src/game/industry.js')).stahlScene(() => (window.__stDone = 1));
    });
    await drain();
    await page.click('#dlg .ch button.tone-mit');
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(() => {
      window.__dbg.S.flags.steam_valve = 1;
      window.__dbg.S.done.mine = true;
    });
    await talk('hedda');
    await drain();
    const r = await page.evaluate(() => ({ done: window.__stDone, f: window.__dbg.S.flags }));
    expect(r.done === 1 && r.f.stahl_freed && r.f.page_4, 'Stahls Entscheidung fehlt');
    expect(r.f.steam_end, 'Ende der Industrie fehlt');
  });

  await step('Kapitel 5: Feier, Ida, der dunkle Lio und die Wahl über Edda', async () => {
    const drain = async (n = 60) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(110);
      }
    };
    const talk = (id) =>
      page.evaluate(async (id) => {
        const m = await import('/src/game/npcs.js');
        m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
      }, id);
    await page.evaluate(() => window.__dbg.travel('elec'));
    await page.waitForTimeout(2600);
    await drain();
    await talk('ida');
    await drain();
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(() => {
      const g = window.__dbg.game;
      g.P.x = 50.5 * 16;
      g.P.y = 36 * 16;
    });
    await page.waitForTimeout(500);
    await drain();
    await page.click('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
    await page.waitForTimeout(600);
    await introDone();
    const fight = await page.evaluate(() => !!window.__dbg.game.shade?.e);
    expect(fight, 'Der dunkle Lio erscheint nicht');
    await page.evaluate(() => {
      const e = window.__dbg.game.shade.e;
      e.hp = 0;
      e.dead = 0.3;
    });
    await page.waitForTimeout(400);
    await drain();
    await page.click('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(async () =>
      (await import('/src/game/twenties.js')).eddaScene(() => (window.__edDone = 1)),
    );
    await drain();
    await page.click('#dlg .ch button.tone-mit');
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(() => (window.__dbg.S.done.plant = true));
    await talk('kurt');
    await drain();
    const r = await page.evaluate(() => ({
      done: window.__edDone,
      f: window.__dbg.S.flags,
      ida: !!window.__dbg.S.flags.ally_ida,
    }));
    expect(r.ida && r.f.el_shade && r.f.morrhan_weak, 'Ida oder der Schatten fehlen');
    expect(r.done === 1 && r.f.edda_saved && r.f.page_5, 'Eddas Entscheidung fehlt');
    expect(r.f.elec_end, 'Ende der Elektrizität fehlt');
  });

  await step('Kapitel 6: Kira, Museum, Bricks Geheimnis, Sven und Bricks Opfer', async () => {
    const drain = async (n = 80) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(100);
      }
    };
    const talk = (id) =>
      page.evaluate(async (id) => {
        const m = await import('/src/game/npcs.js');
        m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
      }, id);
    await page.evaluate(() => window.__dbg.travel('city'));
    await page.waitForTimeout(2600);
    await drain();
    await page.waitForTimeout(200);
    await drain();
    await talk('kurator');
    await drain();
    await talk('brick');
    await drain();
    const mid = await page.evaluate(() => ({
      f: window.__dbg.S.flags,
      kira: !!window.__dbg.S.flags.ally_kira,
    }));
    expect(mid.kira && mid.f.ci_museum && mid.f.ci_brick, 'Kira, Museum oder Brick fehlen');
    await page.evaluate(async () =>
      (await import('/src/game/modern.js')).svenScene(() => (window.__svDone = 1)),
    );
    await drain();
    await page.click('#dlg .ch button.tone-mit');
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(() => {
      window.__dbg.S.flags.city_code = 1;
      window.__dbg.S.done.tv = true;
    });
    await talk('lina');
    await drain();
    const r = await page.evaluate(() => ({
      done: window.__svDone,
      f: window.__dbg.S.flags,
      head: window.__dbg.S.eq.head && window.__dbg.S.eq.head.n,
      inv: window.__dbg.S.inv.some((it) => it.n === 'Bricks Sonnenbrille'),
    }));
    expect(r.done === 1 && r.f.sven_saved && r.f.page_6, 'Svens Entscheidung fehlt');
    expect(r.f.brick_dead && (r.head === 'Bricks Sonnenbrille' || r.inv), 'Bricks Abschied fehlt');
    expect(r.f.city_end, 'Ende der Moderne fehlt');
  });

  await step('Kapitel 7: Elias, Robbi, Sola, Morrhan und ein Ende', async () => {
    const drain = async (n = 80) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(100);
      }
    };
    const talk = (id) =>
      page.evaluate(async (id) => {
        const m = await import('/src/game/npcs.js');
        m.talk(window.__dbg.world.npcs.find((n) => n.id === id));
      }, id);
    await page.evaluate(() => window.__dbg.travel('space'));
    await page.waitForTimeout(3600);
    await drain();
    await page.waitForTimeout(300);
    await drain();
    for (const id of ['elias', 'nova', 'robbi', 'sola']) {
      await talk(id);
      await drain();
      await page.waitForTimeout(200);
      await drain();
    }
    const mid = await page.evaluate(() => window.__dbg.S.flags);
    expect(mid.sp_elias && mid.page_7 && mid.sp_robbi && mid.sp_sola, 'Vorgeschichte fehlt');
    await page.evaluate(() => window.__dbg.enterDun('reactor'));
    await page.waitForTimeout(900);
    await page.evaluate(async () => {
      window.__dbg.game.ents = [];
      window.__dbg.game.boss = null;
      (await import('/src/game/future.js')).morrhanFight(() => (window.__morDone = 1));
    });
    await drain();
    await page.click('#dlg .ch button.tone-hart');
    await page.waitForTimeout(200);
    await drain();
    for (let k = 0; k < 2; k++) {
      await introDone();
      await page.evaluate(() => {
        const m = window.__dbg.game.mor;
        if (m) {
          m.e.hp = 0;
          m.e.dead = 0.3;
        }
      });
      await page.waitForTimeout(400);
      await drain();
    }
    await page.click('#dlg .ch button.tone-ehrlich');
    await page.waitForTimeout(200);
    await drain();
    const r = await page.evaluate(() => ({ done: window.__morDone, f: window.__dbg.S.flags }));
    expect(r.done === 1 && r.f.sp_final && r.f.end_normal, 'Ende fehlt');
  });

  await step('Miras Muscheln und Tagebuchseite 8', async () => {
    const drain = async (n = 80) => {
      for (let i = 0; i < n; i++) {
        if (!(await page.isVisible('#dlg')) || (await page.isVisible('#dlg .ch button'))) return;
        await page.keyboard.press('Enter');
        await page.waitForTimeout(100);
      }
    };
    await page.evaluate(() => {
      for (const k of ['st', 'an', 'se', 'sm', 'el', 'ci', 'sp'])
        delete window.__dbg.S.opened[k + ':shell'];
      Object.assign(window.__dbg.S.flags, {
        mira_shells: 0,
        mira_chain: 0,
        page_8: 0,
        mira_gone: 0,
      });
      window.__dbg.travel('over');
    });
    await page.waitForTimeout(2500);
    await drain();
    await page.evaluate(async () => {
      const d = window.__dbg;
      for (const k of ['st', 'an', 'se', 'sm', 'el', 'ci', 'sp']) d.S.opened[k + ':shell'] = 1;
      const m = await import('/src/game/npcs.js');
      m.talk(d.world.npcs.find((n) => n.id === 'mirag'));
    });
    await drain();
    await page.waitForTimeout(200);
    await drain();
    const f = await page.evaluate(() => window.__dbg.S.flags);
    expect(f.mira_shells === 7 && f.mira_chain && f.page_8, 'Muschelkette oder Seite 8 fehlt');
  });

  await step(
    'Gesperrter Raum: wer flieht und zurückkommt, findet danach alle Tore offen (#8)',
    async () => {
      const tile = () =>
        page.evaluate(() => {
          const w = window.__dbg.world;
          return [w.t[16 * w.w + 14], w.t[16 * w.w + 15]];
        });
      await page.evaluate(() => {
        const d = window.__dbg;
        delete d.S.cleared['moss:0,1'];
        d.enterDun('moss');
      });
      await page.waitForTimeout(400);
      await page.evaluate(() => window.__dbg.tp(7, 16));
      await page.waitForTimeout(700);
      const shut = await tile();
      await page.evaluate(() => window.__dbg.tp(7, 5));
      await page.waitForTimeout(500);
      await page.evaluate(() => window.__dbg.tp(7, 16));
      await page.waitForTimeout(700);
      await page.evaluate(() => (window.__dbg.game.ents.length = 0));
      await page.waitForTimeout(300);
      const open = await tile();
      expect(shut[0] !== open[0], 'Tor war gar nicht zu: ' + JSON.stringify(shut));
      expect(open[0] === open[1] && open[0] === 13, 'Osttür bleibt zu: ' + JSON.stringify(open));
    },
  );

  await step('Boss besiegt, Dungeon ohne Flamme verlassen: kein zweiter Kampf (#22)', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      delete d.S.done.dune;
      delete d.S.cleared['dune:1,0'];
      d.enterDun('dune');
      await new Promise((ok) => setTimeout(ok, 300));
      d.tp(22, 7);
      await new Promise((ok) => setTimeout(ok, 500));
      const rooms = await import('/src/game/rooms.js');
      d.game.ents = [];
      rooms.bossDefeated({ ai: 'wyrm', x: 0, y: 0 });
      d.travel('over');
    });
    await page.waitForTimeout(3500);
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterDun('dune');
      await new Promise((ok) => setTimeout(ok, 300));
      d.tp(22, 7);
      await new Promise((ok) => setTimeout(ok, 600));
      return {
        boss: d.game.ents.some((e) => e.boss),
        flame: d.game.pick.some((p) => p.main && p.k === 'flame'),
      };
    });
    expect(!r.boss && r.flame, 'Boss erscheint erneut oder Flamme fehlt: ' + JSON.stringify(r));
  });

  await step('Effekte: Kinobalken im Gespräch, Zeitlupe beim Bosssieg (#15)', async () => {
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterOver(40, 62);
      d.game.state = 'play';
      const [dl, fx, rooms] = await Promise.all([
        import('/src/ui/dialog.js'),
        import('/src/render/fx.js'),
        import('/src/game/rooms.js'),
      ]);
      dl.say(['|Eins.', '|Zwei.', '|Drei.']);
      await new Promise((ok) => setTimeout(ok, 700));
      const bars = fx.fxState().bars;
      fx.moment('boss');
      const st = fx.fxState();
      void rooms;
      return { bars, slow: st.slow, rays: st.rays, waves: st.waves };
    });
    for (let i = 0; i < 30 && (await page.isVisible('#dlg')); i++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(120);
    }
    expect(r.bars > 0.5 && r.slow && r.rays > 0 && r.waves > 0, JSON.stringify(r));
  });

  await step(
    'Boss-Vorstellung: Kinobalken, Name, Spiel steht, läuft ganz durch, jedes Mal (#29)',
    async () => {
      const r = await page.evaluate(async () => {
        const d = window.__dbg;
        const fx = await import('/src/render/fx.js');
        const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
        d.enterDun('moss');
        d.game.state = 'play';
        await wait(500);
        d.tp(22, 8);
        await wait(500);
        const st = fx.fxState();
        const b = d.game.boss;
        const pos = b && b.x + ',' + b.y;
        await wait(400);
        const still = b && b.x + ',' + b.y === pos;
        window.dispatchEvent(new PointerEvent('pointerdown'));
        await wait(700);
        const kept = !!fx.fxState().intro;
        await wait(2200);
        const after = fx.fxState();
        // Zweites Betreten: wieder eine Vorstellung (#29: bei jedem Versuch)
        d.game.room = null;
        d.tp(7, 8);
        await wait(300);
        d.tp(22, 8);
        await wait(300);
        return {
          name: st.intro && st.intro.name,
          bars: st.bars,
          still,
          kept,
          off: !after.intro,
          again: !!fx.fxState().intro,
        };
      });
      expect(
        r.name === 'Moosgolem' && r.bars > 0.5 && r.still && r.kept && r.off && r.again,
        JSON.stringify(r),
      );
      await introDone();
    },
  );

  await step(
    'BEIZ: neue Figuren, nichts Wichtiges unter Tasten oder Lebensanzeige (#19, #20)',
    async () => {
      const r = await page.evaluate(async () => {
        const d = window.__dbg;
        d.S.flags.beizIn = 1;
        d.enterOver(41, 74);
        d.game.state = 'play';
        (await import('/src/game/flow.js')).enterHouse(41, 72);
        await new Promise((ok) => setTimeout(ok, 900));
        const { SC, DPR } = await import('/src/render/view.js');
        const w = d.world;
        const scr = (tx, ty) => ({
          x: ((tx * 16 - d.game.cam.x) * SC) / DPR,
          y: ((ty * 16 - d.game.cam.y) * SC) / DPR,
        });
        const btns = ['bA', 'bB', 'bR', 'bS', 'bH', 'bL', 'bM', 'bU']
          .map((id) => document.getElementById(id))
          .filter((b) => b && b.offsetParent)
          .map((b) => b.getBoundingClientRect());
        const hud = { right: 200, bottom: 75 };
        const hit = [];
        for (const l of w.lm) {
          if (!/in_(cards|boxsack|bar|slots|dj)/.test(l.k)) continue;
          for (const [tx, ty] of [
            [l.x, l.y],
            [l.x + l.pw, l.y + l.ph],
          ]) {
            const p = scr(tx, ty);
            if (btns.some((b) => p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom))
              hit.push(l.k);
            if (p.x < hud.right && p.y < hud.bottom) hit.push(l.k + ' (Lebensanzeige)');
          }
        }
        return { ids: w.npcs.map((n) => n.id), hit };
      });
      for (const id of ['djflux', 'gebo', 'mark', 'body', 'vera', 'rocco'])
        expect(r.ids.includes(id), 'Figur fehlt: ' + id);
      expect(!r.ids.includes('sid') && !r.ids.includes('zora'), 'Sid/Zora sind raus (#24)');
      expect(!r.hit.length, 'Verdeckt: ' + r.hit.join(', '));
      await page.evaluate(() => window.__dbg.enterOver(40, 62));
    },
  );

  await step(
    'Waffenübungsplatz: alles geliehen, Arena nur mit Besiegten, nichts bleibt',
    async () => {
      const r = await page.evaluate(async () => {
        const d = window.__dbg;
        const sl = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const arms = await import('/src/game/arms.js');
        const cb = await import('/src/entities/combat.js');
        const fx = await import('/src/render/fx.js');
        const dm = await import('/src/ui/dialog.js');
        const close = async () => {
          for (let i = 0; i < 20 && dm.dlg; i++) (dm.dlgAdvance(), await sl(50));
        };
        d.enterOver(34, 64);
        d.game.state = 'play';
        const S = d.S;
        S.items.hook = false;
        S.cleared['moss:1,0'] = 1;
        const before = { hook: S.items.hook, kills: S.kills, xp: S.xp };
        arms.enterArms();
        await sl(1200);
        await close();
        const inside = {
          w: d.world.id,
          hook: S.items.hook,
          bosses: arms.beatenBosses().map((b) => b.t),
        };
        // Bosskampf ohne Lohn
        const boss = { t: 'golem', lv: 1 };
        const e = (await import('/src/entities/enemies.js')).mkEnemy(boss.t, 37 * 16, 64);
        e.arena = 1;
        d.game.ents.push(e);
        for (let i = 0; i < 80 && fx.fxState().intro; i++) await sl(100);
        cb.hitEnemy(e, 9999, d.game.P.x, d.game.P.y);
        await sl(300);
        const fight = { kills: S.kills, xp: S.xp, w: d.world.id };
        arms.leaveArms();
        await sl(1500);
        await close();
        return {
          before,
          inside,
          fight,
          out: { w: d.world.id, hook: S.items.hook, arms: !!d.game.arms },
        };
      });
      expect(
        r.inside.w === 'arms' &&
          r.inside.hook &&
          r.inside.bosses.includes('golem') &&
          !r.inside.bosses.includes('umbra') &&
          r.fight.kills === r.before.kills &&
          r.fight.xp === r.before.xp &&
          r.out.w === 'over' &&
          r.out.hook === false &&
          !r.out.arms,
        JSON.stringify(r),
      );
    },
  );

  await step('Gift zieht Leben nur bis 1, Aufgabe erfüllt zeigt ein Band (#50, #52)', async () => {
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      const sl = (ms) => new Promise((res) => setTimeout(res, ms));
      const cb = await import('/src/entities/combat.js');
      const dm = await import('/src/ui/dialog.js');
      for (let i = 0; i < 20 && dm.dlg; i++) (dm.dlgAdvance(), await sl(50));
      const S = d.S;
      d.game.state = 'play';
      d.game.P.inv = 0;
      S.hp = 3;
      cb.hurtPlayer(0.01, d.game.P.x + 10, d.game.P.y, 4);
      const poisoned = d.game.P.poison > 0;
      await sl(3500);
      const floor = S.hp;
      S.pots = 1;
      d.game.P.inv = 0;
      // Leuchtfeuer-Aufgabe erst beginnen, dann abschließen
      S.beacons = { a: 1 };
      await sl(800);
      S.beacons = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1 };
      await sl(900);
      const card = d.game.questCard && d.game.questCard.t;
      S.hp = S.max;
      d.game.P.poison = 0;
      return { poisoned, floor, card };
    });
    expect(
      r.poisoned && r.floor === 1 && r.card === 'Leuchtfeuer der Reisenden',
      JSON.stringify(r),
    );
  });

  await step('Talentbaum: Lichtschlag lernen und mit der Lichtkugel wirken', async () => {
    await page.evaluate(() => {
      const d = window.__dbg;
      d.enterOver(40, 62);
      d.game.state = 'play';
      Object.assign(d.S, { lv: 6, shards: 0, talents: {}, skill: null });
    });
    await page.waitForTimeout(200);
    expect(!(await page.isVisible('#bL')), 'Lichtkugel ohne Fähigkeit sichtbar');
    await page.click('#bM');
    await page.waitForTimeout(200);
    await page.click('#menu .tabs [data-tab="talents"]');
    await page.waitForTimeout(150);
    await page.click('#menu .tbr button:nth-child(3)');
    await page.click('#menu .tnode[data-t="bolt"]');
    await page.click('#menu [data-learn="bolt"]');
    await page.waitForTimeout(150);
    const t = await page.evaluate(() => [window.__dbg.S.talents.bolt, window.__dbg.S.skill]);
    expect(t[0] === 1 && t[1] === 'bolt', 'Lichtschlag nicht gelernt: ' + JSON.stringify(t));
    await page.click('#menu .tabs .close');
    await page.waitForTimeout(200);
    expect(await page.isVisible('#bL'), 'Lichtkugel fehlt');
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      const { mkEnemy } = await import('/src/entities/enemies.js');
      const e = mkEnemy('knight', d.game.P.x + 20, d.game.P.y);
      e.hp = 50;
      d.game.ents.push(e);
      d.S.lp = 999;
      return { hp: e.hp, i: d.game.ents.length - 1 };
    });
    await page.click('#bL');
    await page.waitForTimeout(250);
    const after = await page.evaluate(
      (i) => ({ hp: window.__dbg.game.ents[i]?.hp ?? -1, lp: window.__dbg.S.lp }),
      r.i,
    );
    expect(after.hp < r.hp, 'Lichtschlag trifft nicht: ' + JSON.stringify([r, after]));
  });

  await step('Debug: Fehler melden – Tippen im Textfeld steuert nicht das Spiel', async () => {
    await page.evaluate(async () => (await import('/src/ui/menu.js')).openMenu('report'));
    await page.waitForTimeout(200);
    await page.click('textarea.report');
    await page.keyboard.type('Menü bleibt offen');
    const r = await page.evaluate(() => ({
      open: !document.getElementById('menu').classList.contains('hide'),
      text: document.querySelector('textarea.report').value,
    }));
    expect(r.open && r.text === 'Menü bleibt offen', 'Tastatur im Textfeld geht ans Spiel');
    await page.evaluate(async () => {
      (await import('/src/ui/menu.js')).close();
      window.__dbg.game.state = 'play';
    });
  });

  await step('Spielstand wird gespeichert und geprüft geladen', async () => {
    const ok = await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem('lumera-v1'));
      return raw && raw.v === 9 && raw.items.sword === true && raw.lv >= 1;
    });
    expect(ok, 'Spielstand fehlt oder ist unvollständig');
  });

  await step('Profile: Karte, umbenennen, kopieren und löschen', async () => {
    await page.evaluate(async () => {
      for (const k of ['lumera-v1-s2', 'lumera-v1-s3']) localStorage.removeItem(k);
      (await import('/src/core/save.js')).store();
      (await import('/src/ui/screens.js')).title();
    });
    await page.waitForSelector('#prof1');
    await page.click('#prof1');
    await page.fill('#profName', 'Probe');
    await page.click('#profRename');
    await page.click('#profCopy');
    await page.click('#profBack');
    await page.waitForSelector('#prof2');
    const t = (await page.textContent('#slot1')) + '|' + (await page.textContent('#slot2'));
    expect(t.includes('Probe') && t.includes('(Kopie)') && t.includes('%'), t);
    await page.click('#prof2');
    await page.click('#profDel');
    await page.click('#profDel');
    await page.waitForSelector('#slot2');
    expect((await page.textContent('#slot2')).includes('Neues Spiel'), 'Kopie nicht gelöscht');
  });

  await step('Kaputter Spielstand bricht den Titel nicht', async () => {
    await page.evaluate(() => localStorage.setItem('lumera-v1', '{"items":1,"__proto__":{}}'));
    await page.reload();
    await page.waitForSelector('#slot1');
    expect(
      (await page.textContent('#slot1')).includes('Neues Spiel'),
      'ungültiger Spielstand wurde angeboten',
    );
  });

  await step('Ohne ?debug gibt es keinen Debug-Zugang', async () => {
    await page.goto(base);
    await page.waitForSelector('#slot1');
    expect(await page.evaluate(() => window.__dbg === undefined), '__dbg sichtbar');
  });

  await step('Keine Fehler, CSP-Verstöße oder fehlenden Dateien', async () => {
    expect(problems.length === 0, problems.join('\n     '));
  });
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
