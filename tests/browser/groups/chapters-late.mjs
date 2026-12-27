/**
 * Rauchtest-Gruppe: Kapitel 5–7 (Elektrizität bis Zukunft) und Miras Muscheln.
 * Läuft in einem eigenen Smartphone-Kontext mit eigenem Spielstand (siehe ../smoke.mjs);
 * Schritte setzen ihre Flaggen selbst und bauen nicht auf anderen Gruppen auf.
 */

export default async function ({ page, step, introDone, drain, talk, expect }) {
  await step('Kapitel 5: Feier, Ida, der dunkle Lio und die Wahl über Edda', async () => {
    // Segen schon gewählt, sonst fragt das Spiel nach jeder gesetzten Flamme (#100)
    await page.evaluate(async () => {
      for (const b of (await import('/src/game/progress.js')).BLESSINGS)
        window.__dbg.S.bless[b.at] = 0;
    });
    await page.evaluate(() => window.__dbg.travel('elec'));
    await page.waitForTimeout(2600);
    await drain();
    // Eröffnungsfeier: Lio kommt auf den Platz, Edda legt den Hebel um
    await page.evaluate(() => window.__dbg.tp(35, 45));
    for (let i = 0; i < 300; i++) {
      const done = await page.evaluate(() => {
        const g = window.__dbg.game;
        return (
          g.voltAt > 0 &&
          g.voltAt < Infinity &&
          !g.fadeDir &&
          !g.stageFocus &&
          !g.beats?.length &&
          g.state === 'play'
        );
      });
      if (await page.isVisible('#dlg')) await page.tap('#dlg');
      else if (done) break;
      await page.waitForTimeout(70);
    }
    expect(
      await page.evaluate(async () => (await import('/src/render/voltnight.js')).lampLit(35, 37)),
      'Nach der Feier brennt kein Licht',
    );
    // Denkrätsel (#129) prüft die Gruppe „Systeme“
    await page.evaluate(() => (window.__dbg.S.flags.rz_morse = 1));
    await talk('ida');
    await drain();
    await page.waitForTimeout(200);
    await drain();
    // Schaltkreis und Dächer spielt scenes.mjs
    await page.evaluate(() => {
      window.__dbg.S.cleared['elec:netz:pz'] = 1;
      window.__dbg.S.flags.el_roofs = 1;
    });
    await page.evaluate(async () => {
      const g = window.__dbg.game,
        { SUBSTATION: s } = await import('/src/world/elec.js');
      g.P.x = s.x * 16;
      g.P.y = (s.y + 0.5) * 16;
    });
    await page.waitForTimeout(500);
    await drain();
    await page.tap('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
    await page.waitForTimeout(600);
    await introDone();
    const fight = await page.evaluate(() => !!window.__dbg.game.shade?.e);
    expect(fight, 'Der dunkle Lio erscheint nicht');
    // Im Duell steht das Tor unter Strom
    const arcs = () => page.evaluate(() => !!window.__dbg.game.world.arcs);
    for (let i = 0; i < 30 && !(await arcs()); i++) {
      await introDone();
      await page.waitForTimeout(100);
    }
    expect(await arcs(), 'Das Tor des Umspannwerks bleibt offen');
    await page.evaluate(() => {
      const e = window.__dbg.game.shade.e;
      e.hp = 0;
      e.dead = 0.3;
    });
    await page.waitForTimeout(400);
    await drain();
    await page.tap('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
    await page.waitForTimeout(400);
    expect(!(await arcs()), 'Das Tor bleibt nach dem Duell zu');
    await page.evaluate(async () =>
      (await import('/src/game/elec.js')).eddaScene(() => (window.__edDone = 1)),
    );
    await drain();
    await page.tap('#dlg .ch button.tone-mit');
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
    await page.evaluate(() => window.__dbg.travel('city'));
    await page.waitForTimeout(2600);
    await drain();
    await page.waitForTimeout(200);
    await drain();
    // Führung durch das Museum: hinein, alle Stücke ansehen, wieder hinaus
    await page.evaluate(async () => (await import('/src/game/flow.js')).enterHouse(32, 29));
    await page.waitForFunction(() => window.__dbg.world.id === 'in:museum');
    await page.waitForTimeout(700);
    await talk('kurator');
    for (let i = 0; i < 300; i++) {
      if (await page.evaluate(() => !!window.__dbg.S.flags.ci_museum)) break;
      if (await page.isVisible('#dlg')) await page.tap('#dlg');
      await page.waitForTimeout(90);
    }
    await drain();
    await page.waitForTimeout(400);
    await drain();
    await page.evaluate(() => window.__dbg.travel('city'));
    await page.waitForTimeout(2600);
    await drain();
    await talk('brick');
    await drain();
    const mid = await page.evaluate(() => ({
      f: window.__dbg.S.flags,
      kira: !!window.__dbg.S.flags.ally_kira,
    }));
    expect(mid.kira && mid.f.ci_museum && mid.f.ci_brick, 'Kira, Museum oder Brick fehlen');
    await page.evaluate(async () =>
      (await import('/src/game/city.js')).svenScene(() => (window.__svDone = 1)),
    );
    await drain();
    await page.tap('#dlg .ch button.tone-mit');
    await page.waitForTimeout(200);
    await drain();
    // Bricks letzte Worte: eine Wahl (#81), die Flucht entfällt außerhalb des Fernsehturms
    for (let i = 0; i < 60; i++) {
      const st = await page.evaluate(() => window.__dbg.S.story.ch.ci_brick_last);
      if (st !== undefined && !(await page.isVisible('#dlg'))) break;
      if (await page.isVisible('#dlg .ch button')) await page.tap('#dlg .ch button >> nth=0');
      else if (await page.isVisible('#dlg')) await page.tap('#dlg');
      await page.waitForTimeout(120);
    }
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
    }));
    expect(r.done === 1 && r.f.sven_saved && r.f.page_6, 'Svens Entscheidung fehlt');
    expect(r.f.brick_dead && r.f.glasses, 'Bricks Abschied fehlt');
    expect(r.f.city_end, 'Ende der Moderne fehlt');
  });

  await step('Kapitel 7: Elias, Robbi, Sola, Morrhan und ein Ende', async () => {
    await page.evaluate(() => window.__dbg.travel('space'));
    await page.waitForTimeout(3600);
    await drain();
    await page.waitForTimeout(300);
    await drain();
    // Denkrätsel (#129) prüft die Gruppe „Systeme“
    await page.evaluate(() => (window.__dbg.S.flags.rz_memory = 1));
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
      (await import('/src/game/space.js')).morrhanFight(() => (window.__morDone = 1));
    });
    await drain();
    await page.tap('#dlg .ch button.tone-hart');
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
    // Nur das normale Ende steht offen: keine Frage mit einem einzigen Knopf
    const r = await page.evaluate(() => ({ done: window.__morDone, f: window.__dbg.S.flags }));
    expect(r.done === 1 && r.f.sp_final && r.f.end_normal, 'Ende fehlt');
  });

  await step('Szenen nach dem Boss: Figuren im Bild, Epilog am Strand von Lumera', async () => {
    const cast = await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterDun('tv');
      await new Promise((r) => setTimeout(r, 700));
      d.S.cleared['tv:1,0'] = 1;
      d.tp(22, 6);
      await new Promise((r) => setTimeout(r, 400));
      d.game.ents = [];
      d.game.boss = null;
      (await import('/src/game/city.js')).svenScene(() => {});
      await new Promise((r) => setTimeout(r, 1500));
      return d.world.npcs.map((n) => n.id + (n.core ? '*' : ''));
    });
    expect(cast.includes('sven*'), 'Sven fehlt im Bild: ' + cast);
    await page.evaluate(async () => {
      // die angefangene Szene im Turm abbrechen
      (await import('/src/ui/dialog.js')).say(['|…']);
      (await import('/src/game/space.js')).epilogue();
    });
    await page.tap('#dlg');
    await page.tap('#dlg').catch(() => {});
    await page.waitForTimeout(3600);
    const at = await page.evaluate(() => [window.__dbg.world.id, window.__dbg.S.flags.space_end]);
    expect(at[0] === 'over' && at[1], 'Epilog nicht in Lumera: ' + at);
    await drain();
    await page.waitForTimeout(900);
    const over = await page.evaluate(() => [
      window.__dbg.game.epilog,
      window.__dbg.S.flags.mira_gone,
    ]);
    expect(!over[0], 'Epilog endet nicht');
  });

  await step('Miras Muscheln und Tagebuchseite 8', async () => {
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
}
