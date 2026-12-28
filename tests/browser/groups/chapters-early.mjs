/**
 * Rauchtest-Gruppe: Kapitel 0–4 (Lumera bis Industrie).
 * Läuft in einem eigenen Smartphone-Kontext mit eigenem Spielstand (siehe ../smoke.mjs);
 * Schritte setzen ihre Flaggen selbst und bauen nicht auf anderen Gruppen auf.
 */
export default async function ({ page, step, drain, talk, expect }) {
  await step('Kapitel 0: Der Fremde am Waldpfad nach dem Moostempel (#94)', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      // Segen schon gewählt, sonst fragt das Spiel nach jeder gesetzten Flamme (#100)
      for (const b of (await import('/src/game/progress.js')).BLESSINGS) d.S.bless[b.at] = 0;
      if (d.world.id !== 'over') d.travel('over');
      await new Promise((r) => setTimeout(r, 1200));
      d.S.done.moss = true;
      d.S.items.sword = true;
      d.tp(18, 17);
    });
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!window.__dbg.game.meet)); i++)
      await page.waitForTimeout(100);
    await drain();
    // drei Hiebe: die Klinge fährt durch Rauch, kein Schaden
    const hp = await page.evaluate(async () => {
      const { ghostHit } = await import('/src/game/stranger.js');
      const e = window.__dbg.game.meet.e;
      for (let i = 0; i < 3; i++) ghostHit(e);
      return e.hp === e.max;
    });
    expect(hp, 'der Fremde nimmt Schaden');
    for (let i = 0; i < 60; i++) {
      if (await page.isVisible('#dlg .ch button')) {
        await page.tap('#dlg .ch button >> nth=0');
        break;
      }
      if (await page.isVisible('#dlg')) await page.tap('#dlg');
      await page.waitForTimeout(100);
    }
    await drain();
    const r = await page.evaluate(() => {
      const d = window.__dbg;
      return { f: d.S.flags.c0_meet, ch: d.S.story.ch.c0_meet, left: !!d.game.meet };
    });
    expect(r.f && r.ch === 0 && !r.left, 'Begegnung nicht sauber beendet: ' + JSON.stringify(r));
  });

  await step('Kapitel 0: Der letzte Abend, an Miras Hand über den Strand', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      if (d.world.id !== 'over') d.travel('over');
      await new Promise((r) => setTimeout(r, 1200));
      (await import('/src/game/prologue.js')).ladderEvening();
    });
    await page.waitForSelector('#dlg', { state: 'visible', timeout: 8000 });
    await drain();
    await page.waitForFunction(() => window.__dbg.game.evening, null, { timeout: 4000 });
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction((i) => window.__dbg.game.evening?.i === i, i, { timeout: 4000 });
      await page.evaluate(async (i) => {
        const { SPOTS } = await import('/src/game/evening.js'),
          { evening: e, P } = window.__dbg.game;
        [e.mira.x, e.mira.y] = [SPOTS[i].x + 0.8, SPOTS[i].y];
        [P.x, P.y] = [SPOTS[i].x * 16, SPOTS[i].y * 16];
      }, i);
    }
    await page.waitForSelector('#dlg .ch button', { state: 'visible', timeout: 9000 });
    await page.waitForTimeout(600);
    await page.tap('#dlg .ch button >> nth=0');
    await page.waitForFunction(() => window.__dbg.S.flags.c0_ladder, null, { timeout: 4000 });
    await drain();
    // danach beginnt die Nacht; der nächste Schritt spielt sie von vorn
    await page.waitForFunction(() => window.__dbg.game.night === 1, null, { timeout: 8000 });
    expect(await page.evaluate(() => !window.__dbg.game.dusk), 'Abendlicht bleibt an');
  });

  await step('Kapitel 0: Die Nacht der Leere führt in die Steinzeit', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      if (d.world.id !== 'over') d.travel('over');
      await new Promise((r) => setTimeout(r, 1200));
      const pr = await import('/src/game/prologue.js');
      pr.nightOfVoid();
    });
    // spielbar (#81): Lio bleibt stehen (der Staub erreicht Mira: Wahl 2) und geht dann zu Aldren
    // nach Zeit statt nach Versuchen: der CI-Rechner spielt langsamer
    for (const end = Date.now() + 75000; Date.now() < end;) {
      const w = await page.evaluate(() => {
        const d = window.__dbg,
          f = d.game.flee;
        // Flucht: Miras Hand nehmen und nach Osten laufen
        if (f) d.P.x = f.mira.x * 16 + (f.hand ? 24 : 4);
        if (f) d.P.y = f.mira.y * 16;
        if (f) window.__fled = 1;
        if (d.game.nightAldren) d.tp(33, 63);
        return d.world.id;
      });
      if (w === 'stone') break;
      if (await page.isVisible('#dlg .ch button')) await page.tap('#dlg .ch button >> nth=2');
      else await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
    }
    const r = await page.evaluate(() => {
      const d = window.__dbg;
      return {
        w: d.world.id,
        f: d.S.flags,
        ch: d.S.story.ch.c0_night,
        night: d.game.night,
        fled: window.__fled,
      };
    });
    expect(r.w === 'stone', 'nicht in der Steinzeit: ' + r.w);
    expect(r.fled, 'keine Flucht mit Mira');
    expect(r.f.c0_night && r.f.c0_grey && r.ch === 2 && !r.night, 'Nacht nicht sauber beendet');
  });

  await step('Kapitel 1: Ula, Lis Zeichen, Bruk und die Wahl über Kroh', async () => {
    await page.waitForTimeout(1800);
    await drain();
    await talk('ula0');
    await drain();
    await talk('li');
    for (let i = 0; i < 3; i++) {
      await drain();
      await page.tap(`#dlg .ch button >> nth=${i}`);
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
      (await import('/src/game/stone.js')).krohScene(() => (window.__krohDone = 1));
      return d.S.max;
    });
    await drain();
    await page.tap('#dlg .ch button.tone-mit');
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

  await step('Kapitel 2: Arena, Orakel, Archiv und die Wahrheit über Pythera', async () => {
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
    await page.tap('#dlg .ch button >> nth=0');
    // Drei Runden mit Atempause dazwischen; am Ende geht das Fallgitter wieder auf
    for (let w = 0; w < 40; w++) {
      await page.waitForTimeout(200);
      const won = await page.evaluate(() => {
        const d = window.__dbg;
        d.S.hp = d.S.max;
        if (d.game.arena && !d.game.world.bars) throw new Error('Fallgitter steht im Kampf offen');
        for (const e of d.game.ents) if (e.arena) e.hp = 0;
        return d.S.flags.an_arena;
      });
      if (won) break;
    }
    expect(await page.evaluate(() => window.__dbg.S.flags.an_arena), 'Arena nicht gewonnen');
    await page.waitForTimeout(300);
    await drain();
    // Noch auf dem Sand: Nach der Siegesszene muss der Weg hinaus frei sein
    let open = false;
    for (let i = 0; i < 40 && !open; i++) {
      await drain();
      await page.waitForTimeout(150);
      open = await page.evaluate(() => !window.__dbg.game.world.bars);
    }
    expect(open, 'Fallgitter bleibt zu');
    await talk('thea');
    // Die leere Arena bei Nacht: einen retten, zwei zerfallen lassen, dann zu Morrhan
    for (
      let i = 0;
      i < 60 && !(await page.evaluate(() => window.__dbg.game.run?.id === 'lied'));
      i++
    ) {
      if (await page.isVisible('#dlg')) await page.tap('#dlg');
      await page.waitForTimeout(100);
    }
    await page.waitForFunction(() => window.__dbg.game.run && !window.__dbg.game.fadeDir);
    await drain();
    await page.evaluate(() => (window.__dbg.P.y = 34 * 16));
    await page.waitForFunction(() => window.__dbg.game.run.body);
    await page.evaluate(() => {
      const { P, game } = window.__dbg,
        o = game.run.body.o;
      Object.assign(P, { x: o.x * 16, y: o.y * 16 + 6 });
    });
    await page.waitForFunction(
      () => window.__dbg.game.run.saved === 1 && window.__dbg.game.run.notes === 3,
    );
    await page.evaluate(() => Object.assign(window.__dbg.P, { x: 13.5 * 16, y: 36 * 16 }));
    for (let i = 1; i < 3; i++) {
      await page.waitForFunction(
        (i) => window.__dbg.game.run.i === i && window.__dbg.game.run.body,
        i,
      );
      await page.evaluate(() => (window.__dbg.game.run.body.t = 12.8));
    }
    await page.waitForFunction(() => window.__dbg.game.run.up);
    expect(await page.evaluate(() => window.__dbg.game.run.notes === 3), 'Töne stimmen nicht');
    await page.evaluate(() => {
      const { P, game } = window.__dbg;
      Object.assign(P, { x: game.run.m.x * 16, y: game.run.m.y * 16 + 22 });
    });
    for (let i = 0; i < 140; i++) {
      const st = await page.evaluate(() => ({
        f: window.__dbg.S.flags.an_mor,
        free:
          !window.__dbg.game.run &&
          !window.__dbg.game.fadeDir &&
          !window.__dbg.world.npcs.some((n) => n.guest || n.hidden),
      }));
      if (st.f && st.free && !(await page.isVisible('#dlg'))) break;
      if (await page.isVisible('#dlg .ch button')) await page.tap('#dlg .ch button.tone-mit');
      else if (await page.isVisible('#dlg')) await page.tap('#dlg');
      await page.waitForTimeout(90);
    }
    expect(
      await page.evaluate(() => window.__dbg.S.flags.mem_known),
      'Morrhan hat den Preis nicht erklärt',
    );
    // Denkrätsel (#129) prüft die Gruppe „Systeme“
    await page.evaluate(() => (window.__dbg.S.flags.rz_caskets = 1));
    // Szenen mit Pausen: weitertippen, bis die Bedingung gilt
    const until = async (fn) => {
      for (let i = 0; i < 300; i++) {
        if (!(await page.isVisible('#dlg')) && (await page.evaluate(fn))) return;
        if (await page.isVisible('#dlg .ch button')) return;
        if (await page.isVisible('#dlg')) await page.tap('#dlg');
        // Pausen zwischen den Sätzen im Zeitraffer
        else await page.evaluate(() => [1, 2, 3].forEach(() => window.__dbg.update(1 / 30)));
        await page.waitForTimeout(60);
      }
    };
    await talk('pythera');
    await until(() => !!window.__dbg.S.flags.an_oracle && !window.__dbg.game.stageFocus);
    // Der Weg durch die Katakomben hat einen eigenen Schritt (scenes.mjs)
    await page.evaluate(() => (window.__dbg.S.flags.an_cata = 1));
    await page.evaluate(async () => (await import('/src/game/flow.js')).enterHouse(40, 33));
    await page.waitForFunction(() => window.__dbg.world.id === 'in:scrolls');
    await page.waitForTimeout(700);
    await talk('kleon');
    await until(
      () =>
        !!window.__dbg.S.flags.an_sealed &&
        window.__dbg.world.id === 'anti' &&
        !window.__dbg.game.stageFocus,
    );
    const mid = await page.evaluate(() => ({
      f: window.__dbg.S.flags,
      talia: !!window.__dbg.S.flags.ally_talia,
    }));
    expect(mid.f.an_arena && mid.f.an_council && mid.f.an_sealed, 'Hauptweg der Antike hängt');
    expect(mid.talia, 'Talia ist nicht mitgekommen');
    await page.evaluate(async () => {
      (await import('/src/game/anti.js')).pytheraScene(() => (window.__pyDone = 1));
    });
    await drain();
    await page.tap('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
    await page.evaluate(() => (window.__dbg.S.done.labyr = true));
    await talk('thea');
    await until(() => false);
    await page.tap('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await until(() => !window.__dbg.game.stageFocus);
    const r = await page.evaluate(() => ({
      done: window.__pyDone,
      f: window.__dbg.S.flags,
      ch: window.__dbg.S.story.ch,
    }));
    expect(r.done === 1 && r.f.an_proph && r.f.page_2, 'Pytheras Prophezeiung fehlt');
    expect(r.ch.an_truth === 1 && r.f.ant_end && !r.f.talia_hurt, 'Ende der Antike stimmt nicht');
  });

  await step('Kapitel 3: Ordenskarte, Varga und Marens Abschied vom Hafen', async () => {
    await page.evaluate(() => {
      window.__dbg.S.flags.ally_talia ||= 1; // aus Kapitel 2
      window.__dbg.travel('sea');
    });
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
    // Überfahrt: Maren fragt, das Horn öffnet den Nebel, am Flaggschiff geht es an Land
    const wait = async (fn, was, ms = 15000) => {
      for (const end = Date.now() + ms; Date.now() < end;) {
        if (await page.evaluate(fn)) return;
        await page.waitForTimeout(80);
      }
      throw new Error('Seefahrt: ' + was);
    };
    await talk('marena');
    await drain();
    await page.tap('#dlg .ch button');
    await wait(
      () => window.__dbg.world.id === 'voyage' && !window.__dbg.game.fadeDir,
      'legt nicht ab',
    );
    await drain();
    await page.waitForTimeout(300);
    for (const b of ['#bR', '#bS', '#bH', '#bL'])
      expect(!(await page.isVisible(b)), b + ' ist auf See zu sehen');
    await page.tap('#bB');
    await wait(() => window.__dbg.game.sail.clear.length > 0, 'Horn bläst keinen Nebel weg');
    // In der Strömung taucht der Kraken auf: Ein Arm trifft den Rumpf, das Horn treibt ihn zurück
    await page.evaluate(() => {
      const s = window.__dbg.game.sail;
      Object.assign(s, { x: 18 * 32, y: 12 * 32, vx: 0, vy: 0, inv: 0 });
    });
    await wait(() => !!window.__dbg.game.sail.beast, 'der Kraken bleibt weg');
    await page.evaluate(() => {
      const s = window.__dbg.game.sail;
      s.inv = 0;
      s.beast.next = 99;
      s.beast.arms = [{ x: s.x, y: s.y, t: 1.3, side: 1 }];
      window.__hull = s.hull;
    });
    await wait(() => window.__dbg.game.sail.hull < window.__hull, 'der Arm trifft nicht');
    await page.evaluate(() => {
      const s = window.__dbg.game.sail;
      s.cd = 0;
      s.beast.arms = [{ x: s.x + 40, y: s.y, t: 0, side: 1 }];
    });
    await page.tap('#bB');
    await wait(() => window.__dbg.game.sail.beast.calm > 0, 'das Horn vertreibt ihn nicht');
    await page.evaluate(async () => {
      const s = window.__dbg.game.sail,
        { GOAL } = await import('/src/world/voyage.js');
      s.x = GOAL.x * 16;
      s.y = GOAL.y * 16 + 60;
      s.vy = -30;
    });
    await page.keyboard.down('KeyW');
    await wait(
      () => window.__dbg.world.id === 'sea' && !window.__dbg.game.fadeDir,
      'keine Landung',
    );
    await page.keyboard.up('KeyW');
    await drain();
    // Duell: erst wenn Varga kniet, fällt die Entscheidung
    await talk('varga');
    await drain();
    for (let i = 0; i < 40 && !(await page.evaluate(() => !!window.__dbg.game.duel)); i++) {
      await page.waitForTimeout(150);
      await drain();
    }
    await page.evaluate(async () => {
      const d = window.__dbg,
        e = d.game.duel.e;
      Object.assign(e, { st: 'open', tt: 1, inv: 0 });
      (await import('/src/entities/combat.js')).hitEnemy(e, 9999, d.P.x, d.P.y, 'sword', 0);
    });
    for (let i = 0; i < 60 && !(await page.isVisible('#dlg .ch button')); i++) {
      await drain();
      await page.waitForTimeout(120);
    }
    await page.tap('#dlg .ch button.tone-ehrlich');
    await page.waitForTimeout(200);
    await drain();
    await wait(() => window.__dbg.world.id === 'sea', 'nicht zurück am Steg');
    await page.waitForTimeout(900);
    await drain();
    await page.evaluate(async () => {
      (await import('/src/game/sea.js')).krakenScene(() => (window.__krDone = 1));
    });
    // „Zu spät“ (#111): Deck, sinkendes Schiff; Broder wird befreit, dann holt das Wasser Lio ein
    const until = async (fn, was) => {
      for (const end = Date.now() + 30000; Date.now() < end;) {
        if (await page.evaluate(fn)) return;
        await drain();
        await page.waitForTimeout(100);
      }
      throw new Error('Zu spät: ' + was);
    };
    await until(() => !!window.__dbg.game.sink, 'das Deck sinkt nicht');
    expect(await page.evaluate(() => window.__dbg.world.id === 'deck'), 'Lio ist nicht an Deck');
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => {
        const g = window.__dbg,
          n = g.world.npcs.find((m) => m.id === 'broder');
        g.P.x = n.x * 16 - 14;
        g.P.y = n.y * 16;
        g.P.atk = 0;
      });
      await page.waitForTimeout(120);
      await page.evaluate(() => (window.__dbg.P.atk = 0.2));
      await page.waitForTimeout(350);
    }
    expect(await page.evaluate(() => !!window.__dbg.S.flags.sea_s_broder), 'Broder nicht frei');
    await page.evaluate(() => (window.__dbg.game.sink.t = window.__dbg.game.sink.total));
    await until(() => !!window.__krDone, 'keine Rettung ins Boot');
    // zurück an den Hafen (das macht sonst gotEpochFire)
    await page.evaluate(() => {
      window.__dbg.S.done.nebel = true;
      window.__dbg.travel('sea');
    });
    await page.waitForTimeout(2600);
    await drain();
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
    expect(r.f.sea_lost && !r.f.sea_s_henk && !r.f.sea_s_tjark, 'Verlust der Sturmlaterne fehlt');
    expect(r.f.sea_end && r.f.ally_maren && r.f.ally_talia, 'Ende der Seefahrt stimmt nicht');
  });
  await step('Seefahrt: Floß anblasen, Flutkammer fluten und leeren', async () => {
    const horn = async (d) => {
      await page.waitForFunction(() => !(window.__dbg.P.kitCd > 0));
      await page.evaluate((d) => {
        const g = window.__dbg;
        g.P.dir = d;
        g.S.hp = g.S.max;
        g.S.sel = 'horn';
        g.game.ents.length = 0;
      }, d);
      await page.tap('#bB');
      await page.waitForTimeout(80);
    };
    await page.evaluate(() => {
      const d = window.__dbg;
      delete d.S.opened['se:m2'];
      delete d.S.cleared['sea:raft'];
      d.game.boats = null;
      d.S.items.horn = true;
      d.tp(63, 26);
    });
    await page.waitForFunction(() => window.__dbg.game.boats?.raft);
    // Endet ein Hieb genau auf 0, geht die vorgemerkte Kombo trotzdem weiter
    const combo = await page.evaluate(() => {
      const d = window.__dbg;
      d.S.items.sword = true;
      d.game.hs = 0;
      d.game.ents.length = 0;
      Object.assign(d.P, { atk: 1 / 64, spin: 0, roll: 0, combo: 0, cT: 0, queue: true });
      d.update(1 / 64);
      const r = [d.P.combo, d.P.atk > 0];
      Object.assign(d.P, { atk: 0, queue: false, cT: 0 });
      return r;
    });
    expect(combo[0] === 1 && combo[1], 'Kombo reißt ab: ' + combo);
    for (const d of [0, 3, 1, 2, 1]) await horn(d);
    expect(await page.evaluate(() => !!window.__dbg.S.cleared['sea:raft']), 'Floß legt nicht an');
    await page.evaluate(() => {
      const d = window.__dbg;
      d.S.opened['se:m2'] = 1;
      d.enterDun('nebel');
      for (const k of ['3,2', '4,2:pz']) delete d.S.cleared['nebel:' + k];
      d.P.x = 61 * 16;
      d.P.y = 28 * 16;
    });
    await page.waitForFunction(() => window.__dbg.game.tide);
    await page.evaluate(() => (window.__dbg.game.ents.length = 0));
    await page.waitForFunction(() => window.__dbg.game.tide.ph === 'flood', null, {
      timeout: 15000,
    });
    const x = await page.evaluate(() => window.__dbg.P.x / 16);
    expect(x < 54 || x >= 67, 'Die Flut spült Lio nicht ans Ufer: ' + x);
    for (const d of [0, 2, 0, 3, 1, 3]) await horn(d);
    await page.waitForFunction(() => window.__dbg.game.tide.ph === 'dry', null, { timeout: 15000 });
    expect(await page.evaluate(() => !!window.__dbg.S.cleared['nebel:4,2:pz']), 'Tor bleibt zu');
    await page.evaluate(() => {
      window.__dbg.game.ents.length = 0;
      window.__dbg.travel('sea');
    });
    await page.waitForTimeout(2600);
    await drain();
  });

  await step('Kapitel 4: Hanna, die Zeugen und die Liste der Vierzig', async () => {
    await page.evaluate(() => window.__dbg.travel('steam'));
    await page.waitForTimeout(2600);
    await drain();
    await page.waitForTimeout(900);
    await drain();
    await page.waitForTimeout(200);
    await drain();
    // Denkrätsel (#129) prüft die Gruppe „Systeme“
    await page.evaluate(() => (window.__dbg.S.flags.rz_night = 1));
    for (const id of ['otto', 'marlene', 'gruber', 'hedda']) {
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
      (await import('/src/game/steam.js')).stahlScene(() => (window.__stDone = 1));
    });
    await drain();
    await page.tap('#dlg .ch button.tone-mit');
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

  await step('Wegkreuzung Industrie: Lene, Grause und der Streik (#87)', async () => {
    await page.evaluate(() => (window.__dbg.S.flags.steam_met = 1));
    await drain();
    await talk('x_lene');
    await drain();
    await page.tap('#dlg .ch button.tone-ehrlich');
    await page.waitForTimeout(200);
    await drain();
    const r = await page.evaluate(() => ({
      ch: window.__dbg.S.story.ch.x_streik,
      f: window.__dbg.S.flags.x_streik_2,
    }));
    expect(r.ch === 2 && r.f, 'Streik-Wahl nicht festgehalten: ' + JSON.stringify(r));
  });
}
