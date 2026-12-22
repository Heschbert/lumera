/**
 * Rauchtest-Gruppe: Kapitel 5–7 (Elektrizität bis Zukunft) und Miras Muscheln.
 * Läuft in einem eigenen Smartphone-Kontext mit eigenem Spielstand (siehe ../smoke.mjs);
 * Schritte setzen ihre Flaggen selbst und bauen nicht auf anderen Gruppen auf.
 */
import { DUN } from '../../../src/world/dungeons.js';
import { solveStrom } from '../../unit/helpers/strom.js';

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
    await page.tap('#dlg .ch button.tone-still');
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
    await page.tap('#dlg .ch button.tone-still');
    await page.waitForTimeout(200);
    await drain();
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

  await step('Kraftwerk: Magnet holen, vier Stromrätsel lösen, Stahltor geht auf', async () => {
    const go = (k, x, y, dir) =>
      page.evaluate(
        ([k, x, y, dir]) => {
          const [rx, ry] = k.split(',').map(Number),
            P = window.__dbg.P;
          P.x = (rx * 15 + 1.5 + x) * 16;
          P.y = (ry * 11 + 1.5 + y) * 16;
          if (dir !== undefined) P.dir = dir;
          window.__dbg.game.ents.length = 0;
        },
        [k, x, y, dir],
      );
    await page.evaluate(() => {
      const d = window.__dbg;
      d.S.done.plant = false;
      for (const o of [d.S.cleared, d.S.opened])
        for (const k of Object.keys(o)) if (k.startsWith('plant:')) delete o[k];
      d.S.items.magnet = false;
      d.enterDun('plant');
    });
    await page.waitForTimeout(700);
    await drain();
    await page.evaluate(async () => {
      const c = window.__dbg.world.chests.find((q) => q.it === 'magnet');
      (await import('/src/game/items.js')).openChest(c);
    });
    await page.waitForTimeout(200);
    await drain();
    expect((await page.evaluate(() => window.__dbg.S.sel)) === 'magnet', 'Magnet nicht gewählt');
    // Eingang und Türfelder je Raum; den Weg liefert der Löser aus dem Unit-Test
    const plan = {
      '1,2': [
        [6, 8],
        [0, 4],
        [12, 4],
        [6, 0],
      ],
      '2,2': [
        [0, 4],
        [6, 0],
      ],
      '2,0': [
        [6, 8],
        [0, 4],
      ],
      '0,0': [
        [12, 4],
        [6, 8],
      ],
    };
    for (const [k, doors] of Object.entries(plan)) {
      const sol = solveStrom(DUN.plant.rooms[k].m, doors, k === '1,2' ? [6, 7] : doors[0]);
      await go(k, ...(k === '1,2' ? [6, 7] : doors[0]));
      await page.waitForTimeout(400);
      await drain();
      for (const st of sol.path) {
        const [px, py, x, y] = st.match(/\d+/g).map(Number);
        await go(k, px, py, x > px ? 3 : x < px ? 2 : y > py ? 0 : 1);
        await page.waitForFunction(() => !(window.__dbg.P.magCd > 0) && !window.__dbg.game.slide);
        await page.tap('#bB');
        await page.waitForTimeout(150);
        await page.waitForFunction(() => !window.__dbg.game.slide);
      }
      const ok = await page.evaluate((k) => !!window.__dbg.S.cleared['plant:' + k + ':pz'], k);
      expect(ok, `Stromrätsel ${k} nicht gelöst: ${sol.path.join(' ')}`);
      await drain();
    }
    // neu betreten: Lösung und offenes Tor bleiben
    const r = await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterDun('plant');
      await new Promise((ok) => setTimeout(ok, 500));
      const w = d.world,
        h = w.doors.find((q) => q.ty === 'h');
      return { tor: h.tiles.map(([x, y]) => w.t[y * w.w + x]).join(), ok: d.game.strom?.ok };
    });
    expect(r.tor === '13,13', 'Stahltor zu: ' + r.tor);
    expect(r.ok, 'Der gelöste Startraum hat nach dem Laden keinen Strom');
    await page.evaluate(() => (window.__dbg.S.done.plant = true));
  });

  await step('Kapitel 6: Kira, Museum, Bricks Geheimnis, Sven und Bricks Opfer', async () => {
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
    await page.tap('#dlg .ch button.tone-ehrlich');
    await page.waitForTimeout(200);
    await drain();
    const r = await page.evaluate(() => ({ done: window.__morDone, f: window.__dbg.S.flags }));
    expect(r.done === 1 && r.f.sp_final && r.f.end_normal, 'Ende fehlt');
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
