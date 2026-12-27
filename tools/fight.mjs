/**
 * Kampf-Bot als Messlatte für die Balance (#82).
 *
 *   node tools/fight.mjs [--dodge] [--dev ip|px] [--diff normal] moss:1,0:1 mammoth:1,0:10 …
 *
 * Jedes Ziel ist `dungeon:raum:stufe`. Der Bot bekommt Schwert und Grundwerte passend zur Stufe
 * (je Stufe +3 Stärke, +2 Ausdauer), keine Ausrüstung, keine Tränke, keine Werkzeuge. Er läuft zum
 * nächsten Gegner und schlägt. Mit --dodge rollt er weg, wenn ein Gegner ausholt, ein Geschoss
 * naht oder eine Schockwelle angekündigt ist. Ausgabe je Ziel: Sieg/Niederlage, Dauer, Restleben.
 * Ziel der Balance auf Normal: ohne Ausweichen verliert der Bot gegen Bosse, mit Ausweichen gewinnt er.
 */
import { phonePage, launch, serve } from './lib/browser.mjs';

const args = { _: [] };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) args._.push(a);
  else if (a === '--dodge') args.dodge = true;
  else if (a === '--why') args.why = true;
  else if (a === '--tools') args.tools = true;
  else args[a.slice(2)] = process.argv[++i];
}
const face0 = (st) =>
  Math.abs(st.dx) > Math.abs(st.dy) ? (st.dx > 0 ? 'KeyD' : 'KeyA') : st.dy > 0 ? 'KeyS' : 'KeyW';
const DANGER = ['wind', 'charge', 'dash', 'lunge', 'strike', 'spin', 'slam', 'rise'];

const server = await serve();
const browser = await launch();
const problems = [];
let lost = 0;
/** Frische Seite mit neuem Spiel (nach einer Niederlage bliebe sonst der Bildschirm „Gefallen“). */
async function fresh() {
  const r = await phonePage(browser, { dev: args.dev || 'ip' });
  r.page.on('pageerror', (e) => problems.push('JS-Fehler: ' + e.message));
  await r.page.goto(server.base + '?debug');
  await r.page.waitForSelector('#slot1');
  await r.page.evaluate(() => localStorage.clear());
  await r.page.reload();
  await r.page.waitForSelector('#slot1');
  await r.page.tap('#slot1');
  if (await r.page.isVisible('#diff-normal')) await r.page.tap('#diff-normal');
  for (let i = 0; i < 5; i++) await r.page.tap('#nx', { timeout: 800 }).catch(() => {});
  await r.page.waitForTimeout(1200);
  return r;
}
try {
  for (const goal of args._) {
    const { ctx, page: p } = await fresh();
    const [dun, room, lv] = goal.split(':');
    const [rx, ry] = room.split(',').map(Number);
    await p.evaluate(
      async ([d, lv, rx, ry, diff, tools]) => {
        const m = await import('/src/game/progress.js');
        const { settings } = await import('/src/core/settings.js');
        const D = window.__dbg,
          S = D.S;
        settings.diff = diff;
        S.lv = lv;
        S.attr = { str: 10 + 3 * (lv - 1), dex: 10, vit: 10 + 2 * (lv - 1), spi: 10 };
        S.items = tools
          ? {
              sword: true,
              bow: true,
              bombs: true,
              hook: true,
              boomerang: true,
              magnet: true,
              jet: true,
            }
          : { sword: true };
        S.arrows = tools ? 20 : 0;
        S.bombs = tools ? 10 : 0;
        S.sel = null;
        S.pots = 0;
        S.done = {};
        S.cleared = {};
        m.refreshStats();
        S.hp = S.max;
        window.__weak = await import('/src/entities/bosscore.js');
        D.enterDun(d);
        D.tp(rx * 15 + 7, ry * 11 + 8);
      },
      [dun, +lv, rx, ry, args.diff || 'normal', !!args.tools],
    );
    await p.waitForTimeout(300);
    const t0 = Date.now();
    let res = 'Zeit um',
      maxHp = 0,
      bossHp = null,
      lastHp = null;
    for (let i = 0; i < 900; i++) {
      if (await p.isVisible('#dlg')) await p.tap('#dlg').catch(() => {});
      const st = await p.evaluate((DANGER) => {
        const D = window.__dbg,
          g = D.game,
          P = D.P;
        const es = g.ents.filter((e) => e.hp > 0);
        let n = null,
          bd = 1e9;
        for (const e of es) {
          const d = Math.hypot(e.x - P.x, e.y - P.y);
          if (d < bd) ((bd = d), (n = e));
        }
        // Fluchtrichtung aus allen Gefahren: Ausholen kurz vor dem Schlag, laufender Ansturm,
        // angekündigte Bodenfelder, fliegende Geschosse, Schockwelle der Bosse
        let ex = 0,
          ey = 0,
          now = false,
          soon = false;
        const away = (x, y, w, perp) => {
          const l = Math.hypot(P.x - x, P.y - y) || 1;
          let ux = (P.x - x) / l,
            uy = (P.y - y) / l;
          if (perp) [ux, uy] = [-uy, ux];
          ex += ux * w;
          ey += uy * w;
        };
        for (const e of es) {
          const d = Math.hypot(e.x - P.x, e.y - P.y);
          const reach = e.r + 40;
          if (d < reach + 30 && DANGER.includes(e.st) && e.st !== 'wind') {
            away(e.x, e.y, 1, true);
            now = true;
          } else if (d < reach && e.st === 'wind' && e.tt < 0.25) {
            away(e.x, e.y, 1, e.mv === 'charge');
            now = true;
          }
          if (e.boss && e.wave > 0 && d < 46 + e.r + 12) {
            away(e.x, e.y, 2);
            if (e.wave < 0.3) now = true;
            else soon = true;
          }
        }
        for (const s of g.shots) {
          if (s.mine || s.pl) continue;
          const d = Math.hypot(s.x - P.x, s.y - P.y);
          if (s.warn > 0 && d < (s.area || 14) + 10) {
            away(s.x, s.y, 1);
            if (s.warn < 0.2) now = true;
            else soon = true;
          } else if (!s.warn && (s.vx || s.vy) && d < 36) {
            const toP = (P.x - s.x) * s.vx + (P.y - s.y) * s.vy;
            if (toP > 0) {
              const l = Math.hypot(s.vx, s.vy);
              ex += -s.vy / l;
              ey += s.vx / l;
              now = true;
            }
          }
        }
        const danger = now ? 'roll' : soon ? 'flee' : '';
        const b = es.find((e) => e.boss);
        const weak = (b && window.__weak && window.__weak.WEAK[b.t]) || [];
        const arm = !!b && !!window.__weak && window.__weak.armored(b) && !b.hide && !(b.shut > 0);
        return {
          n: es.length,
          hp: D.S.hp,
          max: D.S.max,
          state: g.state,
          dx: n ? n.x - P.x : 0,
          dy: n ? n.y - P.y : 0,
          d: bd,
          r: n ? n.r : 0,
          weak,
          arm,
          sel: D.S.sel,
          danger,
          ex,
          ey,
          boss: b ? Math.round((b.hp / b.max) * 100) : null,
          why: b
            ? `${b.st}/${b.mv || ''}${b.open > 0 ? ' OFFEN' : ''} pf=${D.S.arrows} bo=${D.S.bombs} d=${Math.round(Math.hypot(b.x - P.x, b.y - P.y))} ` +
              g.shots
                .filter((s) => !s.mine && Math.hypot(s.x - P.x, s.y - P.y) < 30)
                .map((s) => s.k + (s.warn > 0 ? '~' : ''))
                .join(',')
            : '',
          roll: P.roll,
        };
      }, DANGER);
      if (args.why && lastHp != null && st.hp < lastHp)
        console.log(`  -${lastHp - st.hp} ${st.why} ${st.danger}`);
      lastHp = st.hp;
      if (args.why && i % 8 === 0)
        console.log(`    · ${st.why} d=${Math.round(st.d)} boss ${st.boss}%`);
      maxHp = st.max;
      if (st.boss != null) bossHp = st.boss;
      if (st.hp <= 0 || st.state === 'dead') {
        res = 'NIEDERLAGE';
        break;
      }
      if (st.n === 0 && i > 5) {
        res = 'Sieg';
        break;
      }
      if (st.state !== 'play') {
        await p.waitForTimeout(150);
        continue;
      }
      const keys = [];
      const h = st.dx > 0 ? 'KeyD' : 'KeyA',
        v = st.dy > 0 ? 'KeyS' : 'KeyW';
      if (args.dodge && st.danger) {
        if (Math.abs(st.ex) > 0.3) keys.push(st.ex > 0 ? 'KeyD' : 'KeyA');
        if (Math.abs(st.ey) > 0.3) keys.push(st.ey > 0 ? 'KeyS' : 'KeyW');
        for (const k of keys) await p.keyboard.down(k);
        if (st.danger === 'roll') await p.keyboard.press('ShiftLeft');
        await p.waitForTimeout(st.danger === 'roll' ? 250 : 120);
        for (const k of keys) await p.keyboard.up(k);
        continue;
      }
      // Werkzeug auf die Schwachstelle (#83): Pfeil/Wendeflügel/Haken aus der Ferne, Bombe vor die Füße
      if (args.tools && st.arm && st.weak.length) {
        const k = ['arrow', 'boom', 'hook', 'magnet', 'steam', 'bomb'].find((x) =>
          st.weak.includes(x),
        );
        const sel = {
          arrow: 'bow',
          boom: 'boomerang',
          hook: 'hook',
          magnet: 'magnet',
          steam: 'jet',

          bomb: 'bombs',
        }[k];
        if (st.sel !== sel) await p.evaluate((x) => (window.__dbg.S.sel = x), sel);
        const aligned = Math.min(Math.abs(st.dx), Math.abs(st.dy)) < 10;
        if (k === 'bomb' ? st.d < st.r + 24 : aligned && st.d < 120) {
          await p.keyboard.down(face0(st));
          await p.waitForTimeout(30);
          await p.keyboard.up(face0(st));
          await p.keyboard.press('KeyX');
          if (k === 'bomb') {
            const back =
              Math.abs(st.dx) > Math.abs(st.dy)
                ? st.dx > 0
                  ? 'KeyA'
                  : 'KeyD'
                : st.dy > 0
                  ? 'KeyW'
                  : 'KeyS';
            await p.keyboard.down(back);
            await p.waitForTimeout(700);
            await p.keyboard.up(back);
          }
          continue;
        }
        if (k !== 'bomb' && !aligned) {
          // auf eine Linie mit dem Boss gehen
          const key =
            Math.abs(st.dx) < Math.abs(st.dy)
              ? st.dx > 0
                ? 'KeyD'
                : 'KeyA'
              : st.dy > 0
                ? 'KeyS'
                : 'KeyW';
          await p.keyboard.down(key);
          await p.waitForTimeout(90);
          await p.keyboard.up(key);
          continue;
        }
      }
      // Abstand halten wie ein Spieler: knapp außerhalb des Körpers, innerhalb der Klinge
      const far = st.d > st.r + 17,
        close = st.d < st.r + 9;
      if (far || close) {
        const s = far ? 1 : -1;
        if (Math.abs(st.dx) > 6) keys.push(st.dx * s > 0 ? 'KeyD' : 'KeyA');
        if (Math.abs(st.dy) > 6) keys.push(st.dy * s > 0 ? 'KeyS' : 'KeyW');
      }
      // zum Gegner drehen (kurz antippen)
      const face = Math.abs(st.dx) > Math.abs(st.dy) ? h : v;
      for (const k of keys) await p.keyboard.down(k);
      await p.waitForTimeout(90);
      for (const k of keys) await p.keyboard.up(k);
      if (!far) {
        await p.keyboard.down(face);
        await p.waitForTimeout(20);
        await p.keyboard.up(face);
      }
      if (st.d < st.r + 19) await p.keyboard.press('KeyJ');
    }
    const hp = await p.evaluate(() => window.__dbg.S.hp);
    if (res !== 'Sieg') lost++;
    console.log(
      `${goal.padEnd(16)} ${res.padEnd(10)} ${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ` +
        `Leben ${Math.max(0, hp)}/${maxHp}` +
        (bossHp != null ? `  Boss ${res === 'Sieg' ? 0 : bossHp} %` : ''),
    );
    await ctx.close();
  }
} catch (e) {
  problems.push('Ablauf: ' + e.message.split('\n')[0]);
}
console.log(`${lost} von ${args._.length} verloren`);
if (problems.length) console.log('FEHLER\n  ' + problems.join('\n  '));
await browser.close();
server.close();
process.exit(problems.length ? 1 : 0);
