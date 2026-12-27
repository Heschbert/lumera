/**
 * Rauchtest-Gruppe: Zeitwerkzeuge. Spielt die Rätselräume von Bärenhöhle, Tempelberg, Nebelgrotte, Fernsehturm
 * und Reaktor mit den Wegen des Lösers durch (tests/unit/helpers/kits.js) und trifft jeden Boss mit seinem Werkzeug.
 */
import { DUN } from '../../../src/world/dungeons.js';
import { solveBand } from '../../unit/helpers/band.js';
import { allDoors, entryOf } from '../../unit/helpers/plates.js';
import { solveStrom } from '../../unit/helpers/strom.js';
import { solveApart } from '../../unit/helpers/kits-worker.js';

const NAME = {
  mammoth: 'Bärenhöhle: Glutfackel',
  labyr: 'Tempelberg: Bronzespiegel',
  nebel: 'Nebelgrotte: Sturmhorn',
  tv: 'Fernsehturm: Hologramm',
  reactor: 'Reaktor: Schwebegurt',
};

export default async function ({ page, step, drain, expect, shot = async () => {} }) {
  const put = (k, i, d) =>
    page.evaluate(
      ([k, i, d]) => {
        const [rx, ry] = k.split(',').map(Number),
          P = window.__dbg.P;
        P.x = (rx * 15 + 1.5 + (i % 13)) * 16;
        P.y = (ry * 11 + 1.5 + Math.floor(i / 13)) * 16;
        if (d !== undefined) P.dir = d;
        window.__dbg.game.ents.length = 0;
      },
      [k, i, d],
    );
  const use = async () => {
    await page.waitForFunction(() => !(window.__dbg.P.kitCd > 0) && !window.__dbg.game.floatTo);
    await page.tap('#bB');
    await page.waitForTimeout(90);
    await page.waitForFunction(() => !window.__dbg.game.floatTo);
  };
  for (const id of Object.keys(NAME))
    await step(`${NAME[id]} holen, Rätsel lösen, Boss treffen`, async () => {
      const def = DUN[id],
        kit = def.kit;
      await page.evaluate(
        ([id, kit]) => {
          const d = window.__dbg;
          for (const f of ['an_in', 'sp_in']) d.S.flags[f] = 1;
          d.S.items[kit] = false;
          d.S.max = d.S.hp = 300;
          d.enterDun(id);
        },
        [id, kit],
      );
      await page.waitForTimeout(500);
      await drain();
      await page.evaluate(async (kit) => {
        const c = window.__dbg.world.chests.find((q) => q.it === kit);
        const m = await import('/src/game/items.js');
        // das Sturmhorn gibt Maren schon am Hafen
        c ? m.openChest(c) : m.giveItem(kit);
      }, kit);
      await page.waitForTimeout(200);
      await drain();
      expect((await page.evaluate(() => window.__dbg.S.sel)) === kit, 'Werkzeug nicht gewählt');
      // Hallen, die sich verändern, spielt scenes.mjs; hier zählen sie als gelöst
      await page.evaluate(
        (ks) => ks.forEach((k) => (window.__dbg.S.cleared[k + ':pz'] = 1)),
        Object.keys(def.rooms)
          .filter((k) => def.rooms[k].pz === 'halle')
          .map((k) => id + ':' + k),
      );
      for (const [k, r] of Object.entries(def.rooms)) {
        if (r.pz !== kit) continue;
        const [x, y] = entryOf(id, k),
          sol = await solveApart(kit, r.m, [x, y]);
        await put(k, y * 13 + x);
        await page.waitForTimeout(300);
        await drain();
        await shot(`${id}_${k}a`);
        for (const a of sol.path) {
          if (a.act) {
            await put(k, a.i, a.d);
            await page.waitForTimeout(40);
            await use();
          } else {
            await put(k, a.i, a.d);
            await page.waitForFunction((i) => window.__dbg.game.kit.i === i, a.i);
          }
          if (a === sol.path[Math.floor(sol.path.length * 0.6)]) await shot(`${id}_${k}m`);
        }
        if (kit === 'holo' || kit === 'grav') {
          // Terminale und Zellen am Weg nimmt der Löser im Vorbeigehen mit: übrige ablaufen
          const left = await page.evaluate(() => {
            const q = window.__dbg.game.kit;
            const o = [];
            q.m.forEach((row, y) =>
              [...row].forEach(
                (c, x) =>
                  'm*'.includes(c) &&
                  !(q.s.on || q.s.got).includes(y * 13 + x) &&
                  o.push(y * 13 + x),
              ),
            );
            return o;
          });
          for (const i of left) {
            await put(k, i);
            await page.waitForTimeout(80);
          }
        }
        await page.waitForTimeout(150);
        const ok = await page.evaluate(
          ([id, k]) => !!window.__dbg.S.cleared[`${id}:${k}:pz`],
          [id, k],
        );
        expect(ok, `${id} ${k} nicht gelöst`);
        if (r.par) {
          const star = await page.evaluate(
            (f) => !!window.__dbg.S.flags[f],
            `mz_${id}_${k.replace(',', '_')}`,
          );
          expect(star, `${id} ${k}: kein Meisterstern trotz kürzestem Weg`);
        }
        await drain();
      }
      if (def.main) {
        const tor = await page.evaluate(() => {
          const w = window.__dbg.world;
          return w.doors
            .find((q) => q.ty === 'h')
            .tiles.map(([x, y]) => w.t[y * w.w + x])
            .join();
        });
        expect(tor === '13,13', 'Tor zu: ' + tor);
      }
      // Der Boss reagiert auf das Werkzeug: Panzer offen
      const open = await page.evaluate(
        async ([kit, t]) => {
          const { mkEnemy } = await import('/src/entities/enemies.js');
          const { hitEnemy } = await import('/src/entities/combat.js');
          const e = mkEnemy(t, window.__dbg.P.x + 40, window.__dbg.P.y);
          hitEnemy(e, 1, 0, 0, kit, 0);
          return e.open > 0;
        },
        [kit, def.boss],
      );
      expect(open, 'Der Boss bleibt gepanzert');
    });

  await step('Zeche: Dampfstoß holen, vier Bandrätsel lösen, Wächtertor geht auf', async () => {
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
      d.S.flags.mi_in = 1;
      d.S.done.mine = false;
      d.S.items.jet = false;
      d.enterDun('mine');
    });
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
      // Hanna gibt ihn schon in der Stadt; das Presswerk spielt scenes.mjs
      (await import('/src/game/items.js')).giveItem('jet');
      window.__dbg.S.cleared['mine:0,3:pz'] = 1;
    });
    await page.waitForTimeout(200);
    await drain();
    expect((await page.evaluate(() => window.__dbg.S.sel)) === 'jet', 'Dampfstoß nicht gewählt');
    /** Wartet, bis die Bänder leer gelaufen sind (der Löser rechnet ebenso). */
    const calm = async () => {
      let last = '';
      for (const end = Date.now() + 12000; Date.now() < end;) {
        const q = await page.evaluate(() =>
          window.__dbg.game.band.lores.map((l) => [l.px, l.py, l.back > 0 ? l.back : 0]).join(),
        );
        if (q === last) return;
        last = q;
        await page.waitForTimeout(260);
      }
    };
    const from = { '1,2': [6, 7], '0,1': [11, 4], '2,1': [1, 4], '2,2': [6, 1] };
    for (const [k, at] of Object.entries(from)) {
      const sol = solveBand(DUN.mine.rooms[k].m, allDoors('mine', k), at);
      await go(k, ...at);
      await page.waitForTimeout(300);
      for (const st of sol.path) {
        const [px, py, x, y] = st.match(/\d+/g).map(Number);
        await calm();
        await go(k, px, py, x > px ? 3 : x < px ? 2 : y > py ? 0 : 1);
        await page.waitForFunction(() => !(window.__dbg.P.jetCd > 0));
        await page.tap('#bB');
        await page.waitForTimeout(250);
      }
      await calm();
      const ok = await page.evaluate((k) => !!window.__dbg.S.cleared['mine:' + k + ':pz'], k);
      expect(ok, `Bandrätsel ${k} nicht gelöst: ${sol.path.join(' · ')}`);
      await drain();
    }
    const tor = await page.evaluate(() => {
      const w = window.__dbg.world;
      return w.doors
        .find((q) => q.ty === 'h')
        .tiles.map(([x, y]) => w.t[y * w.w + x])
        .join();
    });
    expect(tor === '13,13', 'Stahltor zu: ' + tor);
    // Bänder nehmen Lio mit
    await go('1,1', 3, 2);
    const x0 = await page.evaluate(() => window.__dbg.P.x);
    await page.waitForTimeout(400);
    expect((await page.evaluate(() => window.__dbg.P.x)) > x0 + 6, 'Das Band trägt Lio nicht');
    await page.evaluate(() => window.__dbg.enterOver(40, 62));
    await page.waitForTimeout(200);
  });

  await step('Kraftwerk: Magnet holen, vier Stromrätsel lösen, Wächtertor geht auf', async () => {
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
      // Ida gibt ihn schon in der Stadt; die Generatorhalle spielt scenes.mjs
      (await import('/src/game/items.js')).giveItem('magnet');
      window.__dbg.S.cleared['plant:0,3:pz'] = 1;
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
}
