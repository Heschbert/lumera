/** Dungeon-Räume: Betreten, Türen schließen/öffnen, Rätsel, Bosskämpfe. */
import { lootText, takeLoot } from './loot.js';
import { bossIntro, moment } from '../render/fx.js';
import { bossSong, playScene, playSong, sfx } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { BOSS_SUB, BOSS_TIER, ED, mkEnemy } from '../entities/enemies.js';
import { buildLayer, setTile } from '../render/chunks.js';
import { ending } from '../ui/screens.js';
import { genDungeon, roomSpawns } from '../world/dungeons.js';
import { resetBlocks } from './tools.js';
import { AS, FO, GT } from '../world/tiles.js';
import { applySaved } from '../world/world.js';
import { addLife } from './progress.js';

export function genDungeonFull(id) {
  const w = genDungeon(id);
  applySaved(w);
  buildLayer(w);
  return w;
}

/**
 * Boss-Vorstellung (#29) bei jedem Kampfbeginn, je nach Bedeutung des Gegners größer
 * (`BOSS_TIER`). Läuft auch bei „Bewegung reduzieren“ (iPhone), sonst fehlte sie dort (#53).
 */
export function presentBoss(e, done) {
  const name = ED[e.t].name;
  playScene(bossSong(BOSS_TIER[e.t]));
  bossIntro(e, name, BOSS_SUB[e.t], () => (sfx.boss(), done && done()), BOSS_TIER[e.t] || 1);
}

export function updRoom(force) {
  if (!game.world.def) return;
  let rx = Math.floor(game.P.x / (RW * TS)),
    ry = Math.floor(game.P.y / (RH * TS)),
    k = rx + ',' + ry;
  // Zweites Feld eines Raums mit `span`: gehört zum ersten
  const of = game.world.def.rooms[k]?.of;
  if (of) {
    game.S.visited[game.world.id + ':' + k] = 1;
    [rx, ry] = of.split(',').map(Number);
    k = of;
  }
  if (!force && game.room && game.room.k === k) return;
  const def = game.world.def.rooms[k];
  if (!def) return;
  const prev = game.room;
  // Hat Lio einen gesperrten Raum verlassen (z. B. durch eine gesprengte Wand), gehen dessen
  // Tore wieder auf. Sonst blieben sie zu: Beim nächsten Betreten wird neu gesperrt und nur
  // die dann geschlossenen Tore öffnen sich wieder.
  if (game.shutTiles) {
    game.shutTiles.forEach(([x, y]) => setTile(game.world, x, y, FO));
    game.shutTiles = null;
  }
  game.room = { x: rx, y: ry, k, def, w: def.span || 1 };
  if (prev && prev.k !== k) playScene(null);
  game.roomIn = { x: game.P.x, y: game.P.y, k };
  game.S.visited[game.world.id + ':' + k] = 1;
  openShortcuts(k);
  if (prev) resetBlocks(prev.k);
  resetBlocks(k);
  game.ents = game.ents.filter((e) => false);
  game.shots = [];
  game.bombsA = game.bombsA.filter((b) => false);
  const ox = rx * RW * TS,
    oy = ry * RH * TS,
    ck = game.world.id + ':' + k;
  if (def.boss && !game.S.done[game.world.id] && game.S.cleared[ck]) {
    // Boss schon besiegt, aber den Hauptpreis nicht mitgenommen (z. B. Dungeon vorher verlassen):
    // kein zweiter Kampf, der Preis liegt wieder in der Raummitte.
    if (game.boss) {
      game.boss = null;
      playSong('dun');
    }
    if (!game.pick.some((p) => p.main)) {
      game.pick.push({
        k: rewardOf(game.world),
        x: ox + 7.5 * TS,
        y: oy + 5.5 * TS,
        t: 0,
        main: 1,
      });
    }
    game.shutPend = false;
  } else if (def.boss && !game.S.done[game.world.id]) {
    const e = mkEnemy(def.boss, ox + 7.5 * TS, oy + 3.5 * TS);
    if (def.boss === 'dimmer') {
      e.shield = 1;
      e.st = 'shield';
      e.tt = 1.5;
    }
    game.ents.push(e);
    game.boss = e;
    // Tor zu bei jedem Boss (#80): Lio beim Raumwechsel ganz in den Raum setzen, damit das Tor
    // sofort nach der Vorstellung schließt – an der Schwelle stehen bleiben geht nicht mehr.
    const m = 2.2 * TS;
    game.P.x = Math.max(ox + m, Math.min(ox + RW * TS - m, game.P.x));
    game.P.y = Math.max(oy + m, Math.min(oy + RH * TS - m, game.P.y));
    game.roomIn = { x: game.P.x, y: game.P.y, k };
    e.st = e.st === 'idle' ? 'walk' : e.st;
    sfx.boss();
    presentBoss(e);
    game.shutPend = true;
  } else {
    if (game.boss) {
      game.boss = null;
      playSong('dun');
    }
    if (def.e && !game.S.cleared[ck]) {
      // Startfelder, die Lio auch erreichen kann (nie in Wänden oder abgeschnittenen Ecken)
      const spots = roomSpawns(game.world, k, def.e.length);
      def.e.forEach((t, i) => game.ents.push(mkEnemy(t, spots[i][0] * TS, spots[i][1] * TS)));
    }
    game.shutPend = !!def.shut && !game.S.cleared[ck];
  }
  game.roomCam = { x: ox + (RW * TS * game.room.w) / 2, y: oy + (RH * TS) / 2 };
  if (prev) game.P.tr = 0.25;
}

export function roomTick() {
  if (!game.room) return;
  const def = game.room.def,
    ck = game.world.id + ':' + game.room.k;
  if (game.shutPend && game.ents.length) {
    const lx = game.P.x - game.room.x * RW * TS,
      ly = game.P.y - game.room.y * RH * TS;
    if (lx > TS * 1.8 && lx < (RW - 1.8) * TS && ly > TS * 1.8 && ly < (RH - 1.8) * TS) {
      game.shutPend = false;
      game.shutTiles = [];
      for (const d of game.world.doors) {
        if (d.a !== game.room.k && d.b !== game.room.k) continue;
        for (const [x, y] of d.tiles) {
          if (game.world.t[y * game.world.w + x] === FO) {
            game.shutTiles.push([x, y]);
            setTile(game.world, x, y, GT);
          }
        }
      }
      if (game.shutTiles.length) sfx.door();
    }
  }
  if (!game.ents.length && !game.S.cleared[ck] && (def.e || def.boss)) {
    if (def.boss && !game.S.done[game.world.id]) return;
    game.S.cleared[ck] = 1;
    if (game.shutTiles) {
      game.shutTiles.forEach(([x, y]) => setTile(game.world, x, y, FO));
      doorFx(game.shutTiles);
      game.shutTiles = null;
      sfx.door();
    }
    game.shutPend = false;
    if (def.clear) {
      sfx.secret();
      const c = game.world.chests.find((c) => c.hidden === game.room.k);
      if (c) burst(c.x * TS, c.y * TS, '#ffe78a', 20, 60);
    }
  }
}

/** Abkürzungen (#88): Betritt Lio den Raum hinter einem z-Gitter, geht es für immer auf. */
function openShortcuts(k) {
  for (const d of game.world.doors || []) {
    if (d.ty !== 'z' || d.b !== k) continue;
    const [x, y] = d.tiles[0];
    if (game.world.t[y * game.world.w + x] !== GT) continue;
    d.tiles.forEach(([tx, ty]) => setTile(game.world, tx, ty, FO, true));
    doorFx(d.tiles);
    sfx.secret();
    floatTxt(game.P.x, game.P.y - 20, 'Abkürzung frei', '#9ad0a0');
  }
}

export function openEyeDoors(rk) {
  for (const d of game.world.doors) {
    if (d.ty === 'e' && (d.a === rk || d.b === rk)) {
      d.tiles.forEach(([x, y]) => setTile(game.world, x, y, FO, true));
      doorFx(d.tiles);
    }
  }
  sfx.secret();
}

export function checkGate() {
  if (game.world.id !== 'over') return;
  const f = game.S.flags;
  if (f.eyeL && f.eyeR && game.S.flames >= 3 && !f.gate) {
    f.gate = 1;
    [49, 50, 51].forEach((x) => setTile(game.over, x, 22, AS, true));
    game.over.g[22 * game.over.w + 50] = AS;
    sfx.secret();
    game.shake = 0.4;
    return true;
  }
}

/** Ein Tor geht auf: Staub, Druckwelle und Beben an jeder Tür (Paare benachbarter Kacheln). */
export function doorFx(tiles) {
  for (let i = 0; i < tiles.length; i += 2) {
    const [x, y] = tiles[i],
      [x2, y2] = tiles[i + 1] || tiles[i];
    moment('gate', ((x + x2) / 2 + 0.5) * TS, ((y + y2) / 2 + 0.5) * TS);
  }
}

/** Hauptpreis eines Dungeons: Linse oder Flamme. */
const rewardOf = (w) => (w.def.item === 'Linse' ? 'lens' : 'flame');

export function bossDefeated(e) {
  moment('boss', e.x || game.P.x, e.y || game.P.y);
  sfx.bossDown();
  sfx.flame();
  game.shake = 0.6;
  game.S.cleared[game.world.id + ':' + game.room.k] = 1;
  game.boss = null;
  if (game.shutTiles) {
    game.shutTiles.forEach(([x, y]) => setTile(game.world, x, y, FO));
    game.shutTiles = null;
  }
  const cx0 = game.room.x * RW * TS + (RW * TS) / 2,
    cy0 = game.room.y * RH * TS + (RH * TS) / 2;
  if (e.ai === 'dimmer') {
    game.S.done.ash = true;
    store();
    setTimeout(() => ending(), 1500);
    for (let i = 0; i < 6; i++)
      setTimeout(() => {
        burst(
          e.x + (Math.random() - 0.5) * 40,
          e.y + (Math.random() - 0.5) * 40,
          '#ffd77a',
          30,
          160,
          0.8,
          3,
        );
        sfx.bomb();
      }, i * 220);
    game.ents = [];
    game.shots = [];
    return;
  }
  const reward = rewardOf(game.world);
  // Erst die Beute, dann der Hauptpreis (er führt hinaus): `main` wartet, solange `boss`-Beute liegt.
  game.pick.push(
    { k: 'hc', x: cx0 - 24, y: cy0, t: 0, boss: 1 },
    { k: reward, x: cx0 + 24, y: cy0, t: 0, main: 1 },
    { k: 'ore', x: cx0, y: cy0 + 22, t: 0, boss: 1 },
    { k: 'shard', x: cx0, y: cy0 - 22, t: 0, boss: 1 },
  );
  game.ents = [];
  game.shots = [];
  playSong('dun');
}

/**
 * Beute des Bosses, die noch im Raum liegt, mitnehmen – Flamme bzw. Linse
 * bringen Lio sofort hinaus, und nichts soll dabei verloren gehen.
 * @returns {string[]} Dialogzeilen über das Mitgenommene
 */
export function collectBossLoot() {
  const S = game.S;
  const names = [];
  for (const p of game.pick) {
    if (p.got) continue;
    if (p.k === 'hc') {
      addLife(15);
      S.flags['hc_' + game.world.id] = true;
      names.push('Lebenskristall (+15 Leben)');
    } else if (p.k === 'ore') {
      S.ore += 2;
      names.push('Gluterz');
    } else if (p.k === 'shard') {
      S.shards += 1;
      names.push('Lichtsplitter');
    } else if (p.k === 'loot') {
      // Ausrüstung des Bosses ging früher verloren, wenn Lio sie liegen ließ
      names.push(lootText(takeLoot(p.it, S)));
    } else continue;
    p.got = 1;
  }
  return names.length ? ['|Unterwegs eingesteckt: ' + names.join(', ') + '.'] : [];
}

/**
 * Notausgang, falls man sich festgeschoben hat: setzt die Blöcke des Raums
 * zurück und stellt Lio an die Stelle, an der er den Raum betreten hat.
 * @returns {boolean} ob ein Raum neu gestartet wurde
 */
export function restartRoom() {
  if (!game.world.def || !game.room || game.boss) return false;
  const k = game.room.k;
  resetBlocks(k, true);
  const at = game.roomIn && game.roomIn.k === k ? game.roomIn : null;
  if (at) {
    game.P.x = at.x;
    game.P.y = at.y;
  }
  game.P.carry = 0;
  game.P.pushFail = 0;
  if (game.shutTiles) {
    game.shutTiles.forEach(([x, y]) => setTile(game.world, x, y, FO));
    game.shutTiles = null;
  }
  updRoom(true);
  burst(game.P.x, game.P.y, '#bfe8ff', 18, 60);
  sfx.secret();
  return true;
}
