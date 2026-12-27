/**
 * Rauchtest-Gruppe: große Spielszenen (game/run.js), Rätselfelder draußen und Hallen, die sich verändern.
 * Felder und Hallen werden mit den Wegen der Löser gespielt (tests/unit/helpers), also so, wie ein Mensch sie löst.
 */
import { DUN } from '../../../src/world/dungeons.js';
import { EPOCHS } from '../../../src/world/epochs.js';
import { HALLS, HW } from '../../../src/world/halls.js';
import { hallDoors, solveHall } from '../../unit/helpers/halls.js';
import { solveKit } from '../../unit/helpers/kits.js';

/** Blickrichtung (0 unten, 1 oben, 2 links, 3 rechts) von Feld a nach b in einem Raster der Breite w. */
const look = (a, b, w) => (b === a + w ? 0 : b === a - w ? 1 : b === a - 1 ? 2 : 3);

export default async function ({ page, step, drain, expect }) {
  /** Lio auf ein Feld (Weltkacheln) stellen, Gegner fort, Leben voll. */
  const put = (x, y, dir) =>
    page.evaluate(
      ([x, y, dir]) => {
        const d = window.__dbg;
        Object.assign(d.P, { x: (x + 0.5) * 16, y: (y + 0.5) * 16, vx: 0, vy: 0, kt: 0, atk: 0 });
        if (dir !== undefined) d.P.dir = dir;
        d.S.hp = d.S.max;
        d.game.ents.length = 0;
      },
      [x, y, dir],
    );
  const tool = async () => {
    await page.waitForFunction(() => !(window.__dbg.P.kitCd > 0) && !window.__dbg.game.floatTo);
    await page.tap('#bB');
    await page.waitForTimeout(80);
    await page.waitForFunction(() => !window.__dbg.game.floatTo);
  };
  /** In eine Zeit reisen; `flags` setzen, `drop` löschen. */
  const go = async (world, flags, drop, item) => {
    await page.evaluate(
      ([world, flags, drop, item]) => {
        const d = window.__dbg;
        for (const k of flags) d.S.flags[k] = 1;
        for (const k of drop) delete d.S.flags[k];
        d.S.items[item] = true;
        d.S.sel = item;
        d.S.max = d.S.hp = 300;
        d.travel(world);
      },
      [world, flags, drop, item],
    );
    await page.waitForFunction(
      (w) => window.__dbg.world.id === w && !window.__dbg.game.fadeDir,
      world,
    );
    await page.waitForTimeout(900);
    await drain();
  };
  const until = (f, a) => page.waitForFunction(f, a, { timeout: 15000 });
  const running = (id) =>
    until((id) => window.__dbg.game.run?.id === id && !window.__dbg.game.fadeDir, id);
  const landed = async (world) => {
    await until((w) => window.__dbg.world.id === w && !window.__dbg.game.fadeDir, world);
    await drain();
  };

  /** Ein Rätselfeld mit dem Weg des Lösers lösen. */
  const field = async (world, k) => {
    const f = EPOCHS[world].gen().fields.find((q) => q.k === k),
      s = solveKit(f.id, f.m, f.start || [6, 8], f);
    for (const m of [{ i: (f.start || [6, 8])[1] * 13 + (f.start || [6, 8])[0] }, ...s.path]) {
      await put(f.ox + (m.i % 13), f.oy + Math.floor(m.i / 13), m.d);
      await until((i) => window.__dbg.game.kit?.i === i, m.i);
      if (m.act) await tool();
    }
    const id = `${world}:${k}:pz`;
    await until((id) => !!window.__dbg.S.cleared[id], id);
  };

  /** Eine Halle mit dem Weg des Lösers lösen; `press`: benutzt mit A statt mit dem Werkzeug. */
  const hall = async (id) => {
    const H = HALLS[id],
      [hx, hy] = H.k.split(',').map(Number),
      [from, ...to] = hallDoors(id, DUN[id].doors),
      s = solveHall(H, from, to),
      at = (i, dir) => put(hx * 15 + 1 + (i % HW), hy * 11 + 1 + Math.floor(i / HW), dir);
    await page.evaluate(
      ([id, done]) => {
        const d = window.__dbg;
        d.enterDun(id);
        delete d.S.cleared[`${id}:${done}:pz`];
      },
      [id, H.done],
    );
    await page.waitForTimeout(900);
    await drain();
    await at(from);
    await until(() => !!window.__dbg.game.hall);
    for (const m of s.path) {
      await until(() => !window.__dbg.game.hall.next);
      const was = await page.evaluate(() => JSON.stringify(window.__dbg.game.hall.st));
      if (m) {
        await at(m[0], look(m[0], m[1], HW));
        if (H.tool && H.tool !== 'any') await tool();
        else await page.tap('#bA');
      }
      await until((was) => JSON.stringify(window.__dbg.game.hall.st) !== was, was);
    }
    const key = `${id}:${H.done}:pz`;
    await until((key) => !!window.__dbg.S.cleared[key], key);
  };

  await step(
    'Steinzeit: durch das Tor in den Schneesturm, drei Feuer, Eis vor der Höhle',
    async () => {
      await go('stone', ['st_ula', 'st_lang', 'st_met', 'st_fire', 'st_sab'], ['st_storm'], 'fire');
      const { STONE_GATE } = await import('../../../src/world/stone.js');
      await page.evaluate(() => (window.__dbg.S.done.mammoth = false));
      await put(STONE_GATE[1][0], STONE_GATE[1][1] + 1, 1);
      await running('storm');
      await drain();
      // Ohne Glut holt ihn die Kälte zurück an den letzten Halt
      await page.evaluate(() => Object.assign(window.__dbg.game.run, { glow: 0, cold: 4.8 }));
      await until(() => window.__dbg.game.run.falls === 1 && !window.__dbg.game.run.over);
      for (let i = 0; i < 3; i++) {
        await page.evaluate((i) => {
          const r = window.__dbg.game.run;
          r.wind = 0; // zwischen den Böen
          r.lastNo = i;
        }, i);
        const f = await page.evaluate((i) => window.__dbg.game.run.last[i], i);
        await put(f.x - 0.5, f.y + 0.6);
        await until((i) => !!window.__dbg.game.run.last[i].on, i);
      }
      const { CAVE } = await import('../../../src/world/storm.js');
      await put(CAVE.x - 0.5, CAVE.y + 0.8);
      await landed('stone');
      expect(await page.evaluate(() => !!window.__dbg.S.flags.st_storm), 'Sturm nicht geschafft');
      // Der Eingang ist zu, bis die vier Schalen brennen
      const den = EPOCHS.stone.gen().ent.find((e) => e.d === 'mammoth');
      await page.evaluate(() => delete window.__dbg.S.cleared['stone:eis:pz']);
      await put(den.x, den.y + 0.4);
      await page.waitForTimeout(700);
      expect(await page.evaluate(() => window.__dbg.world.id === 'stone'), 'Eingang war offen');
      await drain();
      await field('stone', 'eis');
      await put(den.x, den.y);
      await landed('mammoth');
    },
  );
  await step('Bärenhöhle: Eishalle schmelzen und frieren', () => hall('mammoth'));
}
