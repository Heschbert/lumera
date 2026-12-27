/**
 * Rauchtest-Gruppe: Systeme und Menüs: Minispiele, Effekte, BEIZ, Waffenplatz, Flammensegen, Spielstände, Testmodus.
 * Läuft in einem eigenen Smartphone-Kontext mit eigenem Spielstand (siehe ../smoke.mjs);
 * Schritte setzen ihre Flaggen selbst und bauen nicht auf anderen Gruppen auf.
 */

import { KINDS, solve } from '../../../src/world/riddles.js';
import { RIDDLES } from '../../../src/world/riddlebook.js';

export default async function ({ page, step, drain, introDone, expect, base }) {
  await step('Feuer bohren: Wischen bringt das Feuer, Aufhören schließt (#58)', async () => {
    const open = () =>
      page.evaluate(async () => {
        const m = await import('/src/ui/minigames.js');
        window.__fire = 0;
        m.openMinigame('fire', () => (window.__fire = 1));
      });
    await open();
    await page.tap('#drillQuit');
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

  await step('BEIZ: Karten kassieren und Quiz zu Ende spielen', async () => {
    await page.evaluate(async () => {
      const m = await import('/src/ui/minigames.js');
      window.__dbg.game.S.sparks = 50;
      m.openMinigame('cards');
      // erst eine Zwei, danach immer ein König
      let n = 0;
      window.__rnd = Math.random;
      Math.random = () => (n++ < 2 ? 0.1 : 0.95);
    });
    await page.keyboard.press('Space');
    await page.waitForTimeout(900);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(900);
    await page.keyboard.press('Space');
    const sparks = await page.evaluate(() => {
      Math.random = window.__rnd;
      return window.__dbg.game.S.sparks;
    });
    expect(sparks === 60, 'Kassiert: ' + sparks);
    await page.tap('#drillQuit');
    await page.evaluate(async () => {
      const { quizRound } = await import('/src/game/beiz.js');
      const m = await import('/src/ui/minigames.js');
      window.__quiz = -1;
      m.openQuiz(quizRound().slice(0, 2), (n) => (window.__quiz = n));
    });
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press('1');
      await page.waitForTimeout(2300);
    }
    await page.waitForFunction(() => window.__quiz >= 0, null, { timeout: 5000 });
    expect(!(await page.isVisible('#drill')), 'Quiz bleibt offen');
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
      'slots',
      'cards',
    ]) {
      await page.evaluate(async (k) => {
        (await import('/src/ui/minigames.js')).openMinigame(k, () => {});
      }, k);
      await page.waitForSelector('#drill', { timeout: 2000 });
      await page.mouse.click(420, 200);
      await page.waitForTimeout(900);
      await page.tap('#drillQuit');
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

  await step(
    'Denkrätsel vor den Toren: Fundort, echte Gesten, Aufhören, Tipps (#129)',
    async () => {
      const at = async (x, y) => {
        const b = await page.locator('#drill').boundingBox();
        const k = Math.floor(Math.min(b.width / 160, b.height / 90));
        return [
          Math.floor((b.width - 160 * k) / 2) + x * k,
          Math.floor((b.height - 90 * k) / 2) + y * k,
        ];
      };
      const tap = async (x, y) => page.touchscreen.tap(...(await at(x, y)));
      const open = (id, opt = {}) =>
        page.evaluate(
          async ([id, opt]) => {
            window.__rz = null;
            (await import('/src/ui/minigames.js')).openRiddle(id, (n) => (window.__rz = n), opt);
          },
          [id, opt],
        );
      const solved = (id) =>
        page
          .waitForFunction(() => window.__rz !== null, null, { timeout: 5000 })
          .catch(() => {
            throw new Error(id + ' nicht gelöst');
          });
      // Steinkreis am Fundort in der Steinzeit: A drücken, aufhören, weiterspielen, Stein bekommen
      await page.evaluate(() => window.__dbg.travel('stone'));
      await page.waitForTimeout(2600);
      await drain();
      await page.waitForTimeout(300);
      await drain();
      const visit = async () => {
        await page.evaluate(async () => {
          const d = window.__dbg,
            { FLINTS } = await import('/src/world/stone.js');
          d.game.ents.length = 0;
          d.P.x = FLINTS[0].x * 16;
          d.P.y = (FLINTS[0].y + 0.9) * 16;
          d.P.dir = 1;
          d.P.ang = -Math.PI / 2;
        });
        await page.tap('#bA');
        await page.waitForTimeout(150);
        await drain();
        await page.waitForSelector('#drill', { timeout: 3000 });
        if (await page.isVisible('#ruleCard')) await page.tap('#ruleCard');
      };
      const steps = solve(RIDDLES.stones);
      let prev = KINDS.lights.init(RIDDLES.stones);
      const press = async (s) => {
        const i = [...Array(9).keys()].find((k) => '' + KINDS.lights.act(null, prev, k) === '' + s);
        prev = s;
        await tap(56 + (i % 3) * 24, 31 + Math.floor(i / 3) * 20);
      };
      // Ohne Bruks Auftrag nur ein Satz, kein Rätsel (#130)
      await page.evaluate(() => (window.__dbg.S.flags.st_met = 0));
      expect(
        await visit()
          .then(() => false)
          .catch(() => true),
        'Fundort offen ohne Auftrag',
      );
      await page.evaluate(() => (window.__dbg.S.flags.st_met = 1));
      await visit();
      expect(await page.isDisabled('#drillTip'), 'Tipp ist sofort frei');
      expect(await page.isDisabled('#drillNew'), '„Von vorn“ vor dem ersten Zug');
      await press(steps[0]);
      await page.tap('#drillNew');
      prev = KINDS.lights.init(RIDDLES.stones);
      await press(steps[0]);
      await page.tap('#drillQuit');
      expect(!(await page.isVisible('#drillTip')), 'Tipp-Knopf bleibt stehen');
      await visit();
      for (const s of steps.slice(1)) await press(s);
      await page.waitForSelector('#drill', { state: 'detached', timeout: 5000 });
      await page.waitForTimeout(200);
      await drain();
      await page.waitForTimeout(200);
      await drain();
      const st = await page.evaluate(() => [
        window.__dbg.S.opened['st:f1'],
        window.__dbg.S.flags.rz_stones,
      ]);
      expect(st[0] && st[1], 'Feuerstein fehlt nach dem Steinkreis');
      // Waage: 1 2 3 gegen 4 5 6, dann 7 gegen 8, übrig bleibt 9 oder eine Seite
      await open('bundles');
      await page.waitForSelector('#drill');
      await page.tap('#ruleCard');
      const b = (i) => [9 + i * 12, 70];
      let sc = KINDS.scale.init(RIDDLES.bundles);
      while (sc.cand.length > 1) {
        const next = KINDS.scale.tip(RIDDLES.bundles, sc),
          h = next.hist.at(-1);
        for (const i of h.l) await tap(...b(i));
        for (const i of h.r) (await tap(...b(i)), await tap(...b(i)));
        await tap(135, 75);
        sc = next;
      }
      await tap(...b(sc.cand[0]));
      await tap(135, 75);
      await solved('Waage');
      // alle übrigen: Tipps allein führen ans Ziel, danach ist die Welt wieder frei
      for (const id of Object.keys(RIDDLES)) {
        await open(id, { tipAfter: 0 });
        for (let n = 0; n < 40 && (await page.evaluate(() => window.__rz === null)); n++) {
          await page.evaluate(() => document.querySelector('#drillTip:not(:disabled)')?.click());
          await page.waitForTimeout(40);
        }
        await solved(id);
        expect(await page.evaluate(() => window.__dbg.game.state !== 'mini'), id + ': Welt steht');
      }
    },
  );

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
        d.S.hp = d.S.max;
        d.game.P.inv = 30;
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
      // Lio steht untätig vor dem Golem: herausholen, sonst fällt er auf langsamen Maschinen
      await page.evaluate(() => {
        const d = window.__dbg;
        d.enterOver(40, 62);
        d.S.hp = d.S.max;
      });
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

  await step('BRICKS: Umbau und einmaliger Eröffnungsabend', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterOver(41, 74);
      d.game.state = 'play';
      Object.assign(d.S.flags, {
        beizIn: 1,
        brick_dead: 1,
        brick_club: 1,
        ally_talia: 1,
        kroh_saved: 1,
      });
      delete d.S.flags.club_open;
      d.S.marks = 0;
      (await import('/src/game/flow.js')).enterHouse(41, 72);
    });
    await page.waitForTimeout(2200);
    for (let i = 0; i < 90 && !(await page.evaluate(() => window.__dbg.S.marks)); i++) {
      await drain();
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(200);
    await drain();
    const r = await page.evaluate(() => ({
      gast: window.__dbg.world.npcs.filter((n) => n.id.startsWith('g_')).length,
      bild: window.__dbg.world.lm.some((l) => l.k === 'in_photo'),
      marks: window.__dbg.S.marks,
    }));
    expect(r.gast === 2 && r.bild && r.marks === 5, JSON.stringify(r));
    await page.evaluate(() => {
      for (const f of ['brick_dead', 'brick_club', 'ally_talia', 'kroh_saved'])
        delete window.__dbg.S.flags[f];
      window.__dbg.enterOver(40, 62);
    });
    await page.waitForTimeout(200);
  });

  await step('BEIZ: Einsatz, Bierdeckel und Vitrine (#119)', async () => {
    await page.evaluate(async () => {
      const d = window.__dbg;
      d.enterOver(41, 74);
      d.game.state = 'play';
      d.S.flags.beizIn = 1;
      d.S.sparks = 25;
      d.S.marks = 3;
      (await import('/src/game/flow.js')).enterHouse(41, 72);
    });
    await page.waitForTimeout(1100);
    await drain();
    const act = (k) =>
      page.evaluate(async (k) => (await import('/src/game/house.js')).useProp(k), k);
    // Antwort nach Text wählen; unter Last nimmt der Dialog den ersten Tipp manchmal nicht an
    const pickOpt = async (tx) => {
      const btn = page.locator('#dlg .ch button', { hasText: tx });
      let seen = false;
      for (let n = 0; n < 100; n++) {
        if (await btn.isVisible()) {
          seen = true;
          // direkt am Knopf: ein Tipp auf die Stelle träfe sonst schon die nächste Auswahl
          await btn.dispatchEvent('pointerdown', {}, { timeout: 300 }).catch(() => {});
        } else if (seen) return;
        else if (await page.isVisible('#dlg'))
          // nur weiterblättern: ein echter Tipp träfe eine Auswahl, die gerade erscheint
          await page.dispatchEvent('#dlg', 'pointerdown', {}, { timeout: 300 }).catch(() => {});
        await page.waitForTimeout(100);
      }
      throw new Error('Antwort fehlt: ' + tx);
    };
    await act('boxsack');
    await pickOpt('Los (10');
    await page.waitForFunction(() => window.__dbg.game.state === 'mini', null, { timeout: 4000 });
    expect((await page.evaluate(() => window.__dbg.S.sparks)) === 15, 'Einsatz nicht abgezogen');
    // drei schwache Schläge; auf langsamen Maschinen dauert jeder länger, darum bis zum Ende der Szene
    for (const end = Date.now() + 25000; Date.now() < end;) {
      if ((await page.evaluate(() => window.__dbg.game.state)) !== 'mini') break;
      await page.touchscreen.tap(330, 200);
      await page.waitForTimeout(400);
    }
    await page.waitForSelector('#dlg', { state: 'visible', timeout: 5000 });
    // meist verloren (15 Funken, Body fragt nach), mit Glück gewonnen (35)
    const won = (await page.evaluate(() => window.__dbg.S.sparks)) === 35;
    if (won) await drain();
    else await pickOpt('Reicht');
    const r = await page.evaluate(() => [window.__dbg.S.sparks, window.__dbg.game.state]);
    expect((won || r[0] === 15) && r[1] === 'play', 'Nach dem Kampf: ' + r);
    await page.evaluate(() => (window.__dbg.S.marks = 3));
    // Neonjacke ist zu teuer, danach reicht es
    await act('prizes');
    await pickOpt('Für mich');
    await pickOpt('Neonjacke');
    await drain();
    expect(!(await page.evaluate(() => window.__dbg.S.flags.bz_neon)), 'Kauf ohne Bierdeckel');
    await page.evaluate(() => (window.__dbg.S.marks = 4));
    await act('prizes');
    await pickOpt('Für mich');
    await pickOpt('Neonjacke');
    await drain();
    const f = await page.evaluate(() => [window.__dbg.S.flags.bzon_neon, window.__dbg.S.marks]);
    expect(f[0] === 1 && f[1] === 0, 'Neonjacke: ' + f);
    await page.evaluate(() => {
      delete window.__dbg.S.flags.bzon_neon;
      window.__dbg.enterOver(40, 62);
    });
  });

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
        // Aldren hört von allen Seiten zu, auch neben den Strohpuppen und mit dem Rücken zu ihm (#144)
        const { interact } = await import('/src/entities/player.js');
        const deaf = [];
        for (const [x, y] of [
          [2.4, 4.6],
          [4.7, 4.6],
          [3.5, 5.8],
          [4.4, 5.5],
          [2.6, 5.5],
          [3.5, 3.4],
        ])
          for (let dir = 0; dir < 4; dir++) {
            Object.assign(d.game.P, { x: x * 16, y: y * 16, dir });
            const old = dm.dlg;
            interact();
            if (dm.dlg === old || dm.dlg?.pages[0].tx !== 'Was willst du?') deaf.push([x, y, dir]);
          }
        for (let i = 0; i < 30 && dm.dlg; i++) {
          const b = [...document.querySelectorAll('#dlg .ch button')].pop();
          if (b)
            b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
          else dm.dlgAdvance();
          await sl(120);
        }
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
          deaf,
          fight,
          out: { w: d.world.id, hook: S.items.hook, arms: !!d.game.arms },
        };
      });
      expect(
        r.inside.w === 'arms' &&
          !r.deaf.length &&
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

  await step('Flammensegen (#100): nach dem Urfeuer Lichtschlag wählen und wirken', async () => {
    await page.evaluate(() => {
      const d = window.__dbg;
      d.enterOver(40, 62);
      d.game.state = 'play';
      Object.assign(d.S, { lv: 6, shards: 0, talents: {}, bless: {}, skill: null });
    });
    await page.waitForTimeout(200);
    expect(!(await page.isVisible('#bL')), 'Lichtkugel ohne Fähigkeit sichtbar');
    // Der Segen wartet still: Punkt am Menüknopf, aber kein Fenster mitten im Spiel
    await page.evaluate(() => (window.__dbg.S.done.mammoth = true));
    await page.waitForSelector('#bM.news', { timeout: 4000 });
    await page.waitForTimeout(1800);
    expect(!(await page.isVisible('#dlg')), 'Segen unterbricht das Spiel');
    await page.tap('#bM');
    await page.waitForTimeout(200);
    await page.tap('#menu .tabs [data-tab="powers"]');
    await page.tap('#menu .takebless >> nth=0');
    await page.waitForTimeout(100);
    await page.tap('#menu .tabs .close');
    await page.waitForTimeout(200);
    const t = await page.evaluate(() => [window.__dbg.S.talents.bolt, window.__dbg.S.skill]);
    expect(t[0] === 3 && t[1] === 'bolt', 'Lichtschlag nicht gewählt: ' + JSON.stringify(t));
    await page.tap('#bM');
    await page.waitForTimeout(200);
    await page.tap('#menu .tabs [data-tab="powers"]');
    expect(await page.isVisible('#menu .row.have'), 'Segen fehlt im Menü');
    await page.tap('#menu .tabs .close');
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
    await page.tap('#bL');
    await page.waitForTimeout(250);
    const after = await page.evaluate(
      (i) => ({ hp: window.__dbg.game.ents[i]?.hp ?? -1, lp: window.__dbg.S.lp }),
      r.i,
    );
    expect(after.hp < r.hp, 'Lichtschlag trifft nicht: ' + JSON.stringify([r, after]));
  });

  await step(
    'Händler: nach dem Kauf bleibt das Angebot offen, voll kostet nichts (#105)',
    async () => {
      await page.evaluate(async () => {
        const d = window.__dbg;
        Object.assign(d.S, { sparks: 100, bombs: 0 });
        d.S.items.bombs = true;
        (await import('/src/game/npcs.js')).talk({ id: 'mavi', name: 'Mavi', x: 40, y: 60 });
      });
      for (let i = 0; i < 3; i++) {
        await page.waitForSelector('#dlg .ch button', { timeout: 3000 });
        await page.tap('#dlg .ch button >> nth=0');
      }
      await page.waitForSelector('#dlg .ch button', { timeout: 3000 });
      const r = await page.evaluate(() => ({
        tx: document.querySelector('#dlg').innerText,
        bombs: window.__dbg.S.bombs,
        sparks: window.__dbg.S.sparks,
      }));
      expect(r.bombs === 15 && r.tx.includes('Noch etwas?'), 'Laden: ' + JSON.stringify(r));
      await page.tap('#dlg .ch button >> nth=-1');
      for (let i = 0; i < 10 && (await page.isVisible('#dlg')); i++) {
        await page.tap('#dlg').catch(() => {});
        await page.waitForTimeout(100);
      }
    },
  );

  await step('Debug: Fehler melden – Tippen im Textfeld steuert nicht das Spiel', async () => {
    await page.evaluate(async () => (await import('/src/ui/menu.js')).openMenu('report'));
    await page.waitForTimeout(200);
    await page.tap('textarea.report');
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
    const ok = await page.evaluate(async () => {
      const m = await import('/src/core/save.js');
      window.__dbg.S.items.sword = true;
      m.store();
      const raw = JSON.parse(localStorage.getItem('lumera-v1'));
      return raw && raw.v === m.SAVE_VERSION && raw.items.sword === true && raw.lv >= 1;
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
    await page.tap('#prof1');
    await page.fill('#profName', 'Probe');
    await page.tap('#profRename');
    await page.tap('#profCopy');
    await page.tap('#profBack');
    await page.waitForSelector('#prof2');
    const t = (await page.textContent('#slot1')) + '|' + (await page.textContent('#slot2'));
    expect(t.includes('Probe') && t.includes('(Kopie)') && t.includes('%'), t);
    await page.tap('#prof2');
    await page.tap('#profDel');
    await page.tap('#profDel');
    await page.waitForSelector('#slot2');
    expect((await page.textContent('#slot2')).includes('Neues Spiel'), 'Kopie nicht gelöscht');
  });

  await step(
    'Neues Spiel fragt nach der Schwierigkeit, der Spielstand zeigt sie (#145)',
    async () => {
      await page.tap('#slot3');
      await page.waitForSelector('#diff-hard');
      await page.tap('#diffBack');
      await page.waitForSelector('#slot3');
      await page.evaluate(async () => {
        const m = await import('/src/core/save.js');
        m.writeSlot(3, { ...m.newSave(), diff: 'hard' });
        m.writeSlot(2, { ...m.newSave(), diff: 'easy' });
      });
      await page.reload();
      await page.waitForSelector('#slot3');
      const t = (await page.textContent('#slot3')) + '|' + (await page.textContent('#slot2'));
      expect(/Heldenhaft.*\|.*Entspannt/s.test(t), t);
      await page.evaluate(async () => {
        const m = await import('/src/core/save.js');
        for (const n of [2, 3]) localStorage.removeItem(m.slotKey(n));
      });
      await page.reload();
      await page.waitForSelector('#slot1');
    },
  );

  await step('Kaputter Spielstand bricht den Titel nicht', async () => {
    await page.evaluate(() => localStorage.setItem('lumera-v1', '{"items":1,"__proto__":{}}'));
    await page.reload();
    await page.waitForSelector('#slot1');
    expect(
      (await page.textContent('#slot1')).includes('Neues Spiel'),
      'ungültiger Spielstand wurde angeboten',
    );
  });

  await step(
    'Intro: wartet auch im Hochformat auf das Antippen, erst danach der Drehhinweis',
    async () => {
      const quer = page.viewportSize();
      const hoch = { width: quer.height, height: quer.width };
      const rot = () =>
        page.evaluate(() => getComputedStyle(document.querySelector('#rot')).display);
      await page.setViewportSize(hoch);
      await page.evaluate(async () => {
        window.__intro = 0;
        (await import('/src/ui/intro.js')).playIntro(() => (window.__intro = 1), true);
      });
      await page.waitForTimeout(1500);
      expect((await rot()) === 'none', 'Drehhinweis während des Intros');
      expect(
        await page.evaluate(
          () => getComputedStyle(document.getElementById('bA')).visibility === 'hidden',
        ),
        'Steuertasten während des Intros sichtbar',
      );
      expect(await page.evaluate(() => !!document.querySelector('#intro')), 'Intro läuft nicht');
      // Die Animation steht (gut 3 s) und wartet: ohne Antippen kommt kein Hinweis (#134)
      await page.waitForTimeout(3500);
      expect(await page.evaluate(() => !!document.querySelector('#intro')), 'Intro wartet nicht');
      expect((await rot()) === 'none', 'Drehhinweis vor dem Antippen');
      await page.tap('#intro');
      for (let i = 0; i < 40 && !(await page.evaluate(() => window.__intro)); i++)
        await page.waitForTimeout(150);
      expect(await page.evaluate(() => window.__intro === 1), 'Intro endet im Hochformat nicht');
      expect((await rot()) !== 'none', 'kein Drehhinweis nach dem Intro');
      await page.setViewportSize(quer);
      await page.waitForTimeout(200);
      expect((await rot()) === 'none', 'Drehhinweis quer');
    },
  );

  await step('Ohne ?debug gibt es keinen Debug-Zugang', async () => {
    await page.goto(base);
    await page.waitForSelector('#slot1');
    expect(await page.evaluate(() => window.__dbg === undefined), '__dbg sichtbar');
  });

  await step(
    'Intro bleibt beim Drehen heil, auch wenn die Größe in zwei Schritten kommt (#142)',
    async () => {
      const old = page.viewportSize();
      await page.evaluate(async () => {
        (await import('/src/ui/intro.js')).playIntro(() => {}, true);
      });
      for (const [width, height] of [
        [390, 844],
        [844, 844],
        [844, 390],
        [390, 390],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(
          () => {
            const c = document.querySelector('#intro');
            return c.width === c.clientWidth && c.height === c.clientHeight;
          },
          null,
          { timeout: 8000 },
        );
      }
      await page.setViewportSize(old);
      await page.evaluate(() => {
        document.querySelector('#intro').remove();
        document.body.classList.remove('introrun');
      });
    },
  );
  await step('Testmodus: zu einer Aufgabe springen und zurück zum eigenen Stand', async () => {
    // eigenständig: Andere Schritte enden im Titel oder auf einer Seite ohne Testzugang
    await page.goto(base + '?debug');
    await page.waitForSelector('#slot1');
    await page.tap('#slot1');
    if (await page.isVisible('#diff-normal')) await page.tap('#diff-normal');
    for (let i = 0; i < 8 && (await page.isVisible('#nx')); i++) await page.tap('#nx');
    await page.waitForFunction(() => window.__dbg?.P && window.__dbg.game.state === 'play');
    await drain();
    const own = await page.evaluate(async () => {
      const d = window.__dbg,
        { store } = await import('/src/core/save.js');
      d.S.sparks = 4321;
      store();
      return d.game.slot || 1;
    });
    const again = async (f) => {
      await Promise.all([page.waitForEvent('load'), page.evaluate(f)]);
      await page.waitForFunction(() => window.__dbg?.P && window.__dbg.game.state === 'play');
    };
    await again(async () => {
      const j = await import('/src/ui/jump.js'),
        l = await j.stands();
      window.setTimeout(() => j.jumpTo(l.find((q) => q.ch === 0 && q.at === 'moss')), 50);
    });
    // Der Sprung landet auf dem Waldpfad; ein paar Schritte, und die Szene beginnt
    await page.waitForFunction(() => window.__dbg.game.run?.id === 'wood');
    await again(async () => {
      const j = await import('/src/ui/jump.js');
      window.setTimeout(() => j.jumpBack(), 50);
    });
    const r = await page.evaluate(() => [window.__dbg.S.sparks, window.__dbg.game.slot]);
    expect(r[0] === 4321 && r[1] === own, 'eigener Stand verloren: ' + r);
  });
}
