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
    await page.waitForFunction(
      () =>
        !(window.__dbg.P.kitCd > 0 || window.__dbg.P.jetCd > 0 || window.__dbg.P.magCd > 0) &&
        !window.__dbg.game.floatTo,
    );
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
  const until = (f, a) => page.waitForFunction(f, a, { timeout: 45000 });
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
    // Terminale und Zellen am Weg nimmt der Löser im Vorbeigehen mit: übrige ablaufen
    for (let i = 0; i < 117; i++) {
      if (!'m*'.includes(f.m[Math.floor(i / 13)][i % 13])) continue;
      await put(f.ox + (i % 13), f.oy + Math.floor(i / 13));
      await until((i) => window.__dbg.game.kit?.i === i, i);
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
      ([id, done, tool]) => {
        const d = window.__dbg;
        d.S.max = d.S.hp = 300;
        d.S.items[tool] = true;
        d.S.sel = tool;
        d.enterDun(id);
        delete d.S.cleared[`${id}:${done}:pz`];
      },
      [id, H.done, H.tool || 'bombs'],
    );
    await page.waitForTimeout(900);
    await drain();
    await at(from);
    await until(() => !!window.__dbg.game.hall);
    // Der Takt läuft nur, wenn der Weg ihn braucht (sonst überholt er den Test auf langsamen Rechnern)
    await page.evaluate(() => {
      window.__beat = window.__armed = 0;
      window.__clock = setInterval(() => {
        const h = window.__dbg.game.hall;
        if (!h) return;
        // genau ein Takt je Auftrag: Sobald er angekündigt ist, steht die Uhr wieder
        // die Ankündigung kürzer: Bei wenigen Bildern je Sekunde dauerte sie sonst viele Sekunden
        if (h.next) {
          h.warn = Math.min(h.warn, 0.15);
          return void (window.__armed = 0);
        }
        if (window.__beat) ((window.__beat = 0), (window.__armed = 1));
        h.tm = window.__armed ? 99 : 0;
      }, 10);
    });
    for (const m of s.path) {
      await until(() => !window.__dbg.game.hall.next);
      const was = await page.evaluate(() => JSON.stringify(window.__dbg.game.hall.st));
      if (m?.length === 1 || m?.[1] === 'wait') await at(m[0]);
      else if (m) {
        // Geht ein Druck unter (Atempause, Fahrt), drückt ein Mensch noch einmal
        for (let n = 0; n < 5; n++) {
          await at(m[0], m[1] === 'self' ? undefined : look(m[0], m[1], HW));
          if (H.tool && H.tool !== 'any') await tool();
          else await page.tap('#bA');
          const took = await page
            .waitForFunction(
              (was) => {
                const h = window.__dbg.game.hall;
                return !!h.next || JSON.stringify(h.st) !== was;
              },
              was,
              { timeout: 2500 },
            )
            .catch(() => null);
          if (took) break;
        }
      }
      if (!m || m[1] === 'wait') await page.evaluate(() => (window.__beat = 1));
      await until((was) => JSON.stringify(window.__dbg.game.hall.st) !== was, was);
      await until(() => !window.__dbg.game.hall.ride);
    }
    await page.evaluate(() => clearInterval(window.__clock));
    const key = `${id}:${H.done}:pz`;
    await until((key) => !!window.__dbg.S.cleared[key], key);
  };

  await step('Mittelalter: Waldpfad mit dem Reh, Graulinge, Ankunft am Moostempel', async () => {
    const { GLADE, GLADE_S, WOOD_END } = await import('../../../src/world/wood.js');
    await go('over', ['amulet'], ['c0_wood', 'c0_deer', 'c0_deer_lost', 'c0_night'], 'bombs');
    await page.evaluate(() => {
      const { S } = window.__dbg;
      S.done.moss = false;
      S.items.sword = true;
    });
    await put(19, 27);
    await running('wood');
    await drain();
    // Angesehen steht der Grauling still, sonst kommt er näher
    const moved = await page.evaluate(async () => {
      const d = window.__dbg,
        { P, game: g } = d,
        way = (dir) => {
          const e = d.mkEnemy('grau', P.x - 90, P.y);
          Object.assign(e, { thru: 1, cool: 0 });
          P.dir = dir;
          g.ents = [e];
          for (let i = 0; i < 20; i++) d.update(1 / 60);
          return e.x - P.x + 90;
        };
      return [way(2), way(3)];
    });
    expect(moved[0] === 0 && moved[1] > 5, 'Grauling: ' + moved);
    // Auf der Lichtung: beide zerschlagen, bevor sie beim Reh sind
    await page.evaluate((s) => (window.__dbg.game.run.deer.s = s), GLADE_S);
    await put(GLADE.x + 4, GLADE.y);
    await until(() => !!window.__dbg.game.run.pair);
    await page.evaluate(() => window.__dbg.game.run.pair.forEach((e) => (e.hp = 0)));
    await until(() => !!window.__dbg.game.run.free);
    await put(WOOD_END.x - 0.5, WOOD_END.y - 0.5);
    await landed('over');
    const f = await page.evaluate(() => window.__dbg.S.flags);
    expect(f.c0_wood && f.c0_deer && !f.c0_deer_lost, 'Waldpfad nicht geschafft');
  });
  await step('Moostempel: Farben durch die Herzkammer tragen', () => hall('moss'));

  await step(
    'Steinzeit: Katzenrevier, entdeckt werden, Zunder nehmen, Flucht nach Westen',
    async () => {
      const { CAT, EARSHOT, GRASS, NEST } = await import('../../../src/world/lair.js');
      const { FLINTS } = await import('../../../src/world/stone.js');
      await go('stone', ['st_ula', 'st_lang', 'st_met'], ['st_lair', 'st_fire', 'st_cat'], 'bombs');
      await page.evaluate(() => delete window.__dbg.S.opened['st:f2']);
      await put(FLINTS[1].x - 0.5, FLINTS[1].y + 0.4, 1);
      await page.tap('#bA');
      await running('lair');
      await drain();
      // Im Gras fällt Lio beim Blick nicht auf und hat einen neuen Halt
      await put(GRASS[0].x - 0.5, GRASS[0].y - 0.5);
      await until(() => window.__dbg.game.run.cover === 0);
      await page.evaluate(() => Object.assign(window.__dbg.game.run, { nap: 'look', nt: 1.5 }));
      await until(() => window.__dbg.game.run.nap === 'calm');
      expect(await page.evaluate(() => !window.__dbg.game.run.heat), 'im Gras gesehen');
      // Vor ihrer Nase wacht sie immer auf: zurück zum Halt
      await put(CAT.x - 1.3, CAT.y - 0.5);
      await until(() => window.__dbg.game.run.falls === 1 && !window.__dbg.game.run.over);
      const x = await page.evaluate(() => window.__dbg.P.x / 16);
      expect(x > EARSHOT && Math.abs(x - GRASS[0].x) < 1, 'falscher Halt: ' + x);
      await put(NEST.x - 0.5, NEST.y - 0.3);
      await until(() => window.__dbg.game.run.st === 'flee' && window.__dbg.game.run.cat?.hp > 0);
      await page.evaluate(() => Object.assign(window.__dbg.P, { x: 5 * 16, y: 9 * 16 }));
      await landed('stone');
      const r = await page.evaluate(() => [
        window.__dbg.S.flags.st_lair,
        window.__dbg.S.opened['st:f2'],
        window.__dbg.S.flags.st_cat,
      ]);
      expect(r[0] && r[1] && !r[2], 'Zunder fehlt nach der Flucht: ' + r);
    },
  );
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

  await step('Antike: Luke, Wachen, Koloss, Käfige, Winde, Sonnenplatz', async () => {
    const { HATCH } = await import('../../../src/world/aurelia.js'),
      C = await import('../../../src/world/cata.js');
    await go(
      'anti',
      ['an_spy', 'an_arena', 'an_council', 'an_talia', 'an_mor', 'an_oracle'],
      ['an_cata', 'an_sealed'],
      'beam',
    );
    await page.evaluate(() => (window.__dbg.S.done.labyr = false));
    await put(HATCH.x - 0.5, HATCH.y - 0.5);
    await running('cata');
    await drain();
    // Im Lampenlicht: erst gesehen, dann zurück; geblendet sieht die Wache nichts
    await page.evaluate(() => {
      const { game: g, P } = window.__dbg,
        w = g.run.guards[0];
      P.x = w.x * 16 + 10;
      P.y = w.y * 16;
      g.run.eye = 0.9;
    });
    await until(() => window.__dbg.game.run.falls === 1 && !window.__dbg.game.run.over);
    await put(C.BREACH.x + 6, C.BREACH.y - 0.5);
    await until(() => !!window.__dbg.game.run.boss);
    // Er wartet, bis der Test so weit ist (auf langsamen Rechnern holt er Lio sonst zwischendurch ein)
    await page.evaluate(() => {
      const r = window.__dbg.game.run;
      r.boss.stun = 60;
      r.rockT = 999;
    });
    await drain();
    const s = C.SHAFTS.find((q) => q.x > C.BREACH.x + 6);
    await page.evaluate(
      ([x, y]) =>
        Object.assign(window.__dbg.game.run.boss, { x: x * 16 - 190, y: y * 16, stun: 0.5 }),
      [s.x, s.y],
    );
    await put(s.x - 0.5, s.y - 0.5, 2);
    await tool();
    expect(
      await page.evaluate(() => window.__dbg.game.run.boss.stun > 1),
      'Koloss nicht geblendet',
    );
    for (const c of C.CELLS) {
      await page.evaluate(() => (window.__dbg.game.run.boss.stun = 60));
      await put(c.x - 0.5, c.y < 8 ? c.y + 0.4 : c.y - 1.4);
      await until((x) => window.__dbg.game.run.cells.find((q) => q.x === x).open, c.x);
    }
    await page.evaluate(() => (window.__dbg.game.run.boss.stun = 30));
    await put(C.WINCH.x - 0.5, C.WINCH.y - 0.5);
    await until(() => !!window.__dbg.game.run.opened);
    await put(C.STAIRS.x - 0.5, C.STAIRS.y - 0.5);
    await landed('anti');
    const f = await page.evaluate(() => window.__dbg.S.flags);
    expect(f.an_cata && f.an_cell_0 && f.an_cell_1 && f.an_cell_2, 'Katakomben nicht geschafft');
    // Vor dem Tempelberg: Das Siegel hält, bis alle drei Scheiben leuchten
    await page.evaluate(() => {
      window.__dbg.S.flags.an_sealed = 1;
      delete window.__dbg.S.cleared['anti:sonne:pz'];
    });
    const berg = EPOCHS.anti.gen().ent.find((e) => e.d === 'labyr');
    await put(berg.x, berg.y);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => window.__dbg.world.id === 'anti'), 'Siegel war offen');
    await drain();
    await field('anti', 'sonne');
    await put(berg.x, berg.y);
    await landed('labyr');
  });
  await step('Industrie: Rohre, Lorenfahrt durch das Feuer, Ankunft in der Zeche', async () => {
    const L = await import('../../../src/world/lore.js');
    await go('steam', ['steam_hid', 'steam_wit', 'steam_valve'], ['steam_lore'], 'jet');
    await page.evaluate(() => {
      window.__dbg.S.done.mine = false;
      delete window.__dbg.S.cleared['steam:rohre:pz'];
    });
    const pit = EPOCHS.steam.gen().ent.find((e) => e.d === 'mine');
    await put(pit.x, pit.y);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => window.__dbg.world.id === 'steam'), 'Zeche war offen');
    await drain();
    await field('steam', 'rohre');
    await put(pit.x, pit.y + 0.6);
    await running('lore');
    await drain();
    // Ein Unfall wirft zurück zum letzten Halt
    await page.evaluate(() => (window.__dbg.game.run.hull = 1));
    await until(() => window.__dbg.game.run.falls === 1 && !window.__dbg.game.run.over);
    // Ausweichen, ducken, löschen: vor jedem Hindernis das richtige Gleis, die Fahrt läuft schneller als im Spiel
    await page.evaluate(
      ([seg, end]) => {
        const d = window.__dbg,
          r = d.game.run;
        r.men = 0;
        window.__ride = setInterval(() => {
          if (d.game.run !== r || r.over) return clearInterval(window.__ride);
          const t = r.things.find((q) => !q.hit && q.x > d.P.x - 8);
          if (t && t.x - d.P.x < 34) {
            const m = t.row.indexOf('m');
            const ok = m >= 0 ? m : t.row.findIndex((c) => '.f='.includes(c));
            Object.assign(r, { lane: ok, from: ok, hop: 0 });
            if (t.row[ok] === '=') r.duck = 0.5;
            if (t.row[ok] === 'f') t.row[ok] = '.';
          } else if (t) d.P.x = Math.min(t.x - 26, d.P.x + 60);
          else d.P.x = Math.min(end * seg * 16 + 20, d.P.x + 60);
        }, 30);
      },
      [L.SEG, L.LORE_END],
    );
    await landed('mine');
    const f = await page.evaluate(() => window.__dbg.S.flags);
    expect(f.steam_lore && f.steam_m_2, 'Kumpel nicht gerettet');
  });
  await step('Zeche: Presswerk verriegeln', () => hall('mine'));
  await step('Elektrizität: Schaltkreis, über die Dächer vor der Dunkelheit her', async () => {
    const R = await import('../../../src/world/roofs.js'),
      { ELEC_GATE } = await import('../../../src/world/elec.js');
    await go('elec', ['el_arr', 'el_ida'], ['el_shade', 'el_roofs'], 'magnet');
    await page.evaluate(() => {
      window.__dbg.S.done.plant = false;
      delete window.__dbg.S.cleared['elec:netz:pz'];
    });
    await field('elec', 'netz');
    await page.evaluate(() => (window.__dbg.S.flags.el_shade = 1));
    await put(ELEC_GATE[1][0], ELEC_GATE[1][1] + 2);
    await running('roofs');
    await drain();
    // Vor der ersten Gondel wartet die Dunkelheit
    const front = () => page.evaluate(() => window.__dbg.game.run.front),
      f0 = await front();
    await page.waitForTimeout(500);
    expect((await front()) === f0, 'Dunkelheit läuft schon vor der ersten Gondel');
    // In der Dunkelheit verliert er sich und fängt am letzten Halt neu an
    await page.evaluate(() => {
      const r = window.__dbg.game.run;
      Object.assign(r, { front: 0, fear: 0.9 });
      for (const s of r.signs) s.left = 0;
    });
    await until(() => window.__dbg.game.run.falls === 1 && !window.__dbg.game.run.over);
    // Der Test nimmt sich Zeit: Die Dunkelheit wartet so lange
    await page.evaluate(() => {
      window.__hold = setInterval(() => {
        const r = window.__dbg.game.run;
        if (!r) return clearInterval(window.__hold);
        r.front = 99999;
        r.fear = 0;
        for (const p of r.lost) if (p.st === 2) p.st = 0;
      }, 10);
    });
    for (const l of R.LIFTS) {
      await put(l.x - 0.5, l.y + 1.6, 1);
      await tool();
      await until((c) => !!window.__dbg.game.run.lifts.find((q) => q.c === c).on, l.c);
    }
    for (const p of R.LOST) {
      await put(p.x - 0.5, p.y - 0.5);
      await until((y) => window.__dbg.game.run.lost.find((q) => q.y === y).st === 1, p.y);
    }
    await put(R.ROOF_END.x - 0.5, R.ROOF_END.y - 0.5);
    await landed('elec');
    const f = await page.evaluate(() => window.__dbg.S.flags);
    expect(f.el_roofs && f.el_r_0 && f.el_r_1 && f.el_r_2, 'Dächer nicht geschafft');
  });
  await step('Kraftwerk: Lichtinseln in der Generatorhalle', () => hall('plant'));
  await step('Moderne: Kameras, U-Bahn mit Zügen, Alarm und Schwarm', async () => {
    const U = await import('../../../src/world/tube.js'),
      { METRO } = await import('../../../src/world/city.js');
    await go('city', ['ci_museum', 'ci_brick'], ['city_code', 'ci_metro'], 'holo');
    await page.evaluate(() => {
      window.__dbg.S.done.tv = false;
      delete window.__dbg.S.cleared['city:kameras:pz'];
    });
    await field('city', 'kameras');
    await page.evaluate(() => (window.__dbg.S.flags.city_code = 1));
    await put(METRO.x - 0.5, METRO.y - 0.5);
    await running('tube');
    await drain();
    // Suchlicht: gesehen werden wirft zurück, das Abbild lockt die Drohne weg
    await page.evaluate(() => {
      const { game: g, P } = window.__dbg,
        d = g.run.drones[0];
      P.x = d.px;
      P.y = d.py;
      g.run.eye = 0.97;
    });
    await until(() => window.__dbg.game.run.falls === 1 && !window.__dbg.game.run.over);
    // Ruhe für den Test: Drohnen blind, Züge im Depot; der Schwarm kommt später dran
    await page.evaluate(() => {
      window.__calm = setInterval(() => {
        const r = window.__dbg.game.run;
        if (!r) return clearInterval(window.__calm);
        r.eye = 0;
        r.t = 0;
        if (r.alarm && !window.__swarm) r.swarm = -400;
      }, 10);
    });
    await tool();
    expect(await page.evaluate(() => !!window.__dbg.game.run.holo), 'Kein Abbild');
    for (const f of U.SLEEPERS) {
      await put(f.x - 0.5, f.y - 0.5);
      await until((x) => window.__dbg.game.run.folk.find((q) => q.x === x).st === 1, f.x);
    }
    expect(await page.evaluate(() => !!window.__dbg.game.run.alarm), 'Kein Alarm');
    // Der Schwarm bleibt am Abbild hängen
    await page.evaluate(() => (window.__dbg.game.run.holo = null));
    await tool();
    await page.evaluate(() => {
      window.__swarm = 1;
      const { game: g, P } = window.__dbg;
      g.run.swarm = g.run.holo.x - 20;
      P.x += 90;
    });
    await until(() => window.__dbg.game.run.hold > 0);
    await put(U.TUBE_END.x - 0.5, U.TUBE_END.y - 0.5);
    await landed('city');
    const f = await page.evaluate(() => window.__dbg.S.flags);
    expect(f.ci_metro && f.ci_z_0 && f.ci_z_1 && f.ci_z_2, 'U-Bahn nicht geschafft');
  });
  await step('Fernsehturm: Sendesaal mit dem Hologramm festhalten', () => hall('tv'));
  await step('Zukunft: Energiezellen, außenbords mit Riss, Tanks und Kapseln', async () => {
    const V = await import('../../../src/world/eva.js');
    await go('space', ['sp_elias', 'sp_robbi', 'sp_sola'], ['sp_eva'], 'grav');
    await page.evaluate(() => {
      window.__dbg.S.done.reactor = false;
      delete window.__dbg.S.cleared['space:zellen:pz'];
    });
    const core = EPOCHS.space.gen().ent.find((e) => e.d === 'reactor');
    await put(core.x, core.y);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => window.__dbg.world.id === 'space'), 'Schleuse war offen');
    await drain();
    await field('space', 'zellen');
    await put(core.x, core.y + 0.6);
    await running('eva');
    await drain();
    // Der Riss verschluckt, die Boje holt zurück
    await put(V.RIFTS[0].x - 0.5, V.RIFTS[0].y - 0.5);
    await until(() => window.__dbg.game.run.falls === 1 && !window.__dbg.game.run.over);
    // Schub mit dem Gurt
    const x = await page.evaluate(() => window.__dbg.P.x);
    await page.evaluate(() => (window.__dbg.P.dir = 3));
    await page.tap('#bB');
    await until((x) => window.__dbg.P.x > x + 20, x);
    await page.evaluate(() => {
      window.__calm = setInterval(() => {
        const r = window.__dbg.game.run;
        if (!r) return clearInterval(window.__calm);
        r.air = 1;
        r.hurt = 1;
      }, 10);
    });
    for (let i = 0; i < 3; i++) {
      await page.evaluate((i) => {
        const { game: g, P } = window.__dbg,
          p = g.run.pods[i];
        Object.assign(P, { x: p.x * 16, y: p.y * 16, vx: 0, vy: 0 });
      }, i);
      await until((i) => window.__dbg.game.run.pods[i].st === 1, i);
    }
    await put(V.HATCH_EVA.x - 0.5, V.HATCH_EVA.y - 0.5);
    await landed('reactor');
    const f = await page.evaluate(() => window.__dbg.S.flags);
    expect(f.sp_eva && f.sp_p_0 && f.sp_p_1 && f.sp_p_2, 'Außenbordgang nicht geschafft');
  });
  await step('Reaktor: Kerne mit kippender Schwerkraft', () => hall('reactor'));
  await step('Tempelberg: Tempelsaal mit der Sonnenuhr drehen', () => hall('labyr'));
}
