/**
 * Rauchtest-Gruppe: Grundlagen: Start, Steuerung, Dungeons, Werkzeuge, Doggo, Entscheidungen.
 * Läuft in einem eigenen Smartphone-Kontext mit eigenem Spielstand (siehe ../smoke.mjs);
 * Schritte setzen ihre Flaggen selbst und bauen nicht auf anderen Gruppen auf.
 */
export default async function ({ page, step, drain, expect, base }) {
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
    await page.tap('#slot1');
    if (await page.isVisible('#diff-normal')) await page.tap('#diff-normal');
    // Vorspann: läuft in der Welt, Tippen geht zur nächsten Einstellung
    await page.waitForSelector('#cine');
    await page.waitForTimeout(500);
    const cine = () =>
      page.evaluate(() => {
        const g = window.__dbg.game;
        return [g.state, g.opening?.id, g.opening?.t > 0];
      });
    const a = await cine();
    expect(a[0] === 'cine' && a[1] === 'boat' && a[2], 'Vorspann läuft nicht: ' + a);
    await page.tap('#cine', { position: { x: 200, y: 200 } });
    expect((await cine())[1] === 'winter', 'Tippen geht nicht weiter');
    while (await page.isVisible('#nx')) await page.tap('#nx');
    await page.waitForTimeout(1200);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
    }
    expect(await page.evaluate(() => !!window.__dbg.P), 'kein Held');
  });

  await step('Übungshof: Aldren bietet Übung an, ablehnen und abbrechen geht (#41)', async () => {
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
    await page.tap('#dlg .ch button >> nth=1');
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
    await page.tap('#dlg .ch button >> nth=0');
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
    await page.tap('#dlg .ch button >> nth=1');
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

  await step('Touch: Joystick ziehen bewegt Lio, A-Taste schlägt zu', async () => {
    const box = await page.locator('#joy').boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
      });
    const x0 = await page.evaluate(() => window.__dbg.P.x);
    const cx = box.x + box.width * 0.4,
      cy = box.y + box.height * 0.6;
    await touch('touchStart', cx, cy);
    for (let i = 1; i <= 4; i++) await touch('touchMove', cx + i * 15, cy);
    await page.waitForTimeout(400);
    await touch('touchEnd');
    const x1 = await page.evaluate(() => window.__dbg.P.x);
    expect(x1 > x0, `Joystick bewegt Lio nicht (${x0} → ${x1})`);
    await page.tap('#bA');
    await cdp.detach();
  });

  await step('Alle Dungeons und Höhlen betretbar', async () => {
    // Die Worte am Stahltor (Zeche, Kraftwerk) würden in die nächsten Schritte platzen
    await page.evaluate(() =>
      Object.assign(window.__dbg.S.flags, { pl_in: 1, mi_in: 1, an_in: 1, sp_in: 1 }),
    );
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
      g.P.inv = 999; // stockt der Rechner, darf Lio hier nicht sterben: die nächsten Schritte bräuchten ihn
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
      g.ents = [];
      g.P.inv = 0;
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
    // loslassen, sobald der Block ein Feld weiter ist: auf langsamen Rechnern schöbe eine feste Zeit zweimal
    await page.evaluate(({ bx, by }) => {
      const d = window.__dbg,
        end = performance.now() + 4000;
      const tick = () => {
        const moved = d.world.t[by * d.world.w + bx] !== 39;
        if (moved || performance.now() > end)
          for (const code of ['ArrowRight', 'ArrowUp'])
            dispatchEvent(new KeyboardEvent('keyup', { code }));
        else requestAnimationFrame(tick);
      };
      tick();
    }, r);
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(
      ({ bx, by }) => window.__dbg.world.t[by * window.__dbg.world.w + bx] !== 39,
      r,
      { timeout: 4000 },
    );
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
    await page.tap('#bS');
    await page.waitForTimeout(150);
    expect(await page.isVisible('#wheel'), 'Leiste öffnet sich nicht');
    const n = await page.locator('#wheel .slot').count();
    expect(n >= 4, `zu wenige Werkzeuge in der Leiste (${n})`);
    // auch mit allen Zeitwerkzeugen bleibt jeder Platz im Bild
    const out = await page.$$eval(
      '#wheel .slot',
      (b) =>
        b.filter((x) => {
          const r = x.getBoundingClientRect();
          return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight;
        }).length,
    );
    expect(!out, `${out} von ${n} Werkzeugen außerhalb des Bildes`);
    await page.tap('#wheel .slot:nth-child(2)');
    await page.waitForTimeout(150);
    expect(!(await page.isVisible('#wheel')), 'Leiste schließt nicht');
    expect((await page.evaluate(() => window.__dbg.S.sel)) === 'bow', 'Bogen nicht gewählt');
    expect((await page.textContent('#bB .ammo')) === '7', 'Pfeilzahl fehlt auf B');
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(100);
    expect((await page.evaluate(() => window.__dbg.S.sel)) === 'bombs', 'Taste 1 wählt nicht');
  });

  await step('Überblick: Zielanzeige, Menü mit Karte zuerst, jede Seite', async () => {
    await page.evaluate(() => {
      const d = window.__dbg;
      d.enterOver(40, 62);
      d.game.state = 'play';
    });
    await page.waitForTimeout(300);
    expect(await page.isVisible('#goal'), 'Zielanzeige fehlt');
    expect(((await page.textContent('#goal')) || '').length > 4, 'Zielanzeige leer');
    await page.tap('#goal');
    await page.waitForTimeout(200);
    expect(
      (await page.getAttribute('#menu .detail', 'data-for')) === 'story',
      'Aufgabe der Geschichte ist nicht offen',
    );
    expect(!(await page.isVisible('#bA')), 'Tasten liegen über dem Menü');
    await page.tap('#menu .detail .acts button:first-child');
    await page.waitForTimeout(300);
    const snap = () =>
      page.$eval('.mapcv', (c) => c.toDataURL().length + ':' + c.toDataURL().slice(-200));
    const a = await snap();
    await page.tap('.mapctl button:first-child');
    await page.waitForTimeout(150);
    expect(a !== (await snap()), 'Zoom ändert die Karte nicht');
    // Heimreise fragt nach: Ein Tipp allein bewirkt nichts
    await page.tap('.mapacts button:last-child');
    expect(await page.isVisible('.mapacts .armed'), 'Heimreise fragt nicht nach');
    // #135: Karte zuerst, eine Ebene; jeder Eintrag öffnet rechts seine Beschreibung ohne Querscrollen
    await page.tap('#menu .tabs .close');
    await page.waitForTimeout(150);
    await page.tap('#bM');
    await page.waitForTimeout(200);
    expect(await page.isVisible('.mapcv'), 'Menü öffnet nicht mit der Karte');
    const tabs = await page.$$eval('#menu .tabs [data-tab]', (b) => b.map((x) => x.dataset.tab));
    expect(tabs.join() === 'map,quests,held,powers,diary,options', 'Seiten: ' + tabs);
    for (const t of tabs.slice(1)) {
      await page.tap(`#menu .tabs [data-tab="${t}"]`);
      const ids = await page.$$eval('#menu .pick [data-id]', (b) => b.map((x) => x.dataset.id));
      for (const id of ids) {
        await page.tap(`#menu .pick [data-id="${id}"]`);
        const r = await page.$eval('#menu .detail', (d) => [
          d.dataset.for,
          d.innerText.trim().length,
          d.scrollWidth - d.clientWidth,
        ]);
        expect(r[0] === id && r[1] > 3 && r[2] <= 1, `${t}/${id}: ${r}`);
      }
    }
    await page.tap('#menu .tabs .close');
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
        // setzt sich nach 1,2 s Stillstand; auf langsamen CI-Rechnern bis zu 5 s abwarten
        let sits = false;
        for (let t = 0; t < 50 && !sits; t++) {
          await sl(100);
          sits = !!d.game.comp && d.game.comp.pose === 'sit';
        }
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
        // gebissen: ein Schleim hat Leben verloren. Auf das Ereignis warten statt auf eine feste
        // Zeit, und die (betäubten) Schleime bei Lio halten: Story-Szenen oder Wände können Lio
        // versetzen, dann stünden sie außer Reichweite und der Test wackelte.
        const bit = () => foes.some(([e, hp]) => e.hp < hp || e.dead);
        for (let t = 0; t < 100 && !bit(); t++) {
          foes.forEach(([e], i) => {
            if (Math.hypot(e.x - d.P.x, e.y - d.P.y) > 40) {
              e.x = d.P.x + 20 + i * 8;
              e.y = d.P.y;
            }
          });
          await sl(100);
        }
        const fights = bit();
        d.game.ents.length = 0;
        d.game.comp.hp = 0;
        d.game.comp.down = 1;
        // steht nach DOWN_TIME wieder auf; auf langsamen Rechnern läuft die Spielzeit langsamer
        const up = () => d.game.comp.down <= 0 && d.game.comp.hp > 0;
        for (let t = 0; t < 60 && !up(); t++) await sl(100);
        return { sits, petted, fights, up: up() };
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
    await page.tap('#dlg .ch button.tone-mit');
    const ok = await page.evaluate(async () => {
      const st = window.__dbg.S.story;
      const m = await import('/src/ui/menu.js');
      const { chosen } = await import('/src/ui/menu-kit.js');
      delete chosen.diary;
      m.openMenu('diary');
      const shown = [...document.querySelectorAll('#menu .dentry')].some((x) =>
        x.textContent.includes('Geholfen'),
      );
      m.close();
      return st.ch.smoke_test === 0 && st.light >= 1 && shown;
    });
    expect(ok, 'Entscheidung nicht gespeichert');
  });

  await step('Ohne Netz: Das Spiel startet nach dem ersten Besuch vom Gerät', async () => {
    const ctx = await page.context().browser().newContext();
    // Der Service Worker meldet sich in Tests sonst nicht an
    await ctx.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }),
    );
    const p = await ctx.newPage();
    await p.goto(base);
    await p.waitForSelector('#offline.yes', { state: 'attached', timeout: 20000 });
    await ctx.setOffline(true);
    // auch mit Zusatz in der Adresse, wie ihn manche Apps beim Teilen anhängen
    for (const url of ['', '?von=chat']) {
      await p.goto(base + url);
      await p.waitForSelector('#slot1', { state: 'attached', timeout: 10000 });
    }
    await ctx.close();
  });
}
