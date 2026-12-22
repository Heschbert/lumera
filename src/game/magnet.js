/**
 * Magnet und Strom im Volt-Kraftwerk: Der Magnet zieht Eisenblöcke bis direkt vor Lio und stößt sie ab, wenn
 * er schon davor steht. Eisen leitet Strom. Ein Raum mit `pz: 'strom'` ist gelöst, wenn alle Relais
 * (RCV) Strom haben und Eddas Lampen (LMP) dunkel sind; Lichtbögen (ARC) sperren, solange ein Kabel daneben
 * Strom führt. Die Regeln selbst stehen in `world/strom.js`, gezeichnet wird in `render/strom.js`.
 *
 * Zustand: `game.strom` (Stromfluss im Raum), `game.slide` (gleitender Block), `game.magFx` (Strahl).
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hitEnemy } from '../entities/combat.js';
import { WEAK } from '../entities/bosscore.js';
import { setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { REACH, flow, magnetMove, touches } from '../world/strom.js';
import { ARC, EIS, FO, KAB, PIT, SOLID, WA } from '../world/tiles.js';
import { ally } from './companions.js';
import { DIRV, nearDoor, solveRoom } from './tools.js';

/** Gegner aus Metall: Der Magnet reißt sie heran. */
export const METAL = new Set(['bot', 'knight', 'warden', 'drone']);
const SLIDE_V = 300,
  COOL = 0.35,
  RESPAWN = 5;

const at = (x, y) => {
  const w = game.world;
  return x < 0 || y < 0 || x >= w.w || y >= w.h ? -1 : w.t[y * w.w + x];
};
const ground = (x, y) => game.world.g[y * game.world.w + x];
const iron = (x, y) => at(x, y) === EIS;
const sees = (x, y) => {
  const t = at(x, y);
  return t >= 0 && (!SOLID.has(t) || t === PIT);
};
const inRoom = (x, y) =>
  !game.room ||
  (x > game.room.x * RW &&
    y > game.room.y * RH &&
    x < game.room.x * RW + RW - 1 &&
    y < game.room.y * RH + RH - 1);

/** Darf ein Eisenblock auf dem Feld gleiten oder liegen? */
function free(x, y) {
  const t = at(x, y),
    P = game.P;
  if (t < 0 || t === WA || SOLID.has(t) || !inRoom(x, y) || nearDoor(x, y)) return false;
  if (Math.floor(P.x / TS) === x && Math.floor(P.y / TS) === y) return false;
  return !game.world.chests.some(
    (c) =>
      Math.floor(c.x) === x &&
      Math.floor(c.y) === y &&
      !(c.hidden && !game.S.cleared[game.world.id + ':' + c.hidden]),
  );
}

/** Was der Magnet gerade fassen würde (auch für die Zielmarke). Halb versetzt zählt die Nachbarspur mit. */
export function aimMagnet() {
  const P = game.P,
    d = P.dir,
    [dx, dy] = DIRV[d],
    px = Math.floor(P.x / TS),
    py = Math.floor(P.y / TS);
  const off = dx ? P.y / TS - py - 0.5 : P.x / TS - px - 0.5;
  for (const lat of [0, Math.abs(off) > 0.2 ? Math.sign(off) : 0]) {
    const mv = magnetMove(px + (dx ? 0 : lat), py + (dx ? lat : 0), dx, dy, iron, sees, free);
    if (mv) return mv;
  }
  return null;
}

/** Erster Gegner im Strahl. */
function aimEnemy(max) {
  const P = game.P,
    [dx, dy] = DIRV[P.dir];
  let best = null,
    bd = max;
  for (const e of game.ents) {
    if (e.hp <= 0 || e.hide) continue;
    const ex = e.x - P.x,
      ey = e.y - P.y,
      along = ex * dx + ey * dy,
      side = Math.abs(ex * dy) + Math.abs(ey * dx);
    if (along > 0 && along < bd && side < e.r + 8) [best, bd] = [e, along];
  }
  return best;
}

/** B mit dem Magneten. */
export function useMagnet() {
  const P = game.P;
  if (game.slide || P.magCd > 0) return;
  P.magCd = COOL;
  const [dx, dy] = DIRV[P.dir];
  let reach = 0;
  while (
    reach < REACH &&
    sees(Math.floor(P.x / TS) + dx * (reach + 1), Math.floor(P.y / TS) + dy * (reach + 1))
  )
    reach++;
  const mv = aimMagnet();
  const e = aimEnemy(
    mv ? Math.hypot((mv.x + 0.5) * TS - P.x, (mv.y + 0.5) * TS - P.y) : (reach + 0.6) * TS,
  );
  tone(140, 0.22, 'sawtooth', 0.03, 120);
  tone(420, 0.16, 'sine', 0.03, -200);
  // Lose Funken, Herzen und Pfeile in der Nähe fliegen heran
  game.magPull = game.pick.filter(
    (p) => !p.got && !p.main && Math.hypot(p.x - P.x, p.y - P.y) < 80,
  );
  const fx = (x, y, push) => (game.magFx = { x, y, t: 0.25, push });
  if (e) {
    fx(e.x, e.y, false);
    if (e.boss) {
      // Dem Dynamo reißt der Magnet eine Platte vom Panzer
      if ((WEAK[e.t] || []).includes('magnet')) hitEnemy(e, 1, P.x, P.y, 'magnet', 0);
    } else if (METAL.has(e.t)) {
      const d = Math.hypot(e.x - P.x, e.y - P.y) || 1;
      e.kx = ((P.x - e.x) / d) * Math.min(330, d * 5);
      e.ky = ((P.y - e.y) / d) * Math.min(330, d * 5);
      e.kt = 0.18;
      e.st = 'idle';
      e.stun = 1.4;
      burst(e.x, e.y, '#9ad8ff', 8, 60);
    }
    return;
  }
  if (!mv)
    return fx(
      (Math.floor(P.x / TS) + 0.5 + dx * reach) * TS,
      (Math.floor(P.y / TS) + 0.5 + dy * reach) * TS,
      false,
    );
  fx((mv.x + 0.5) * TS, (mv.y + 0.5) * TS, mv.push);
  if (mv.tx === mv.x && mv.ty === mv.y) return tone(140, 0.08, 'square', 0.03);
  setTile(game.world, mv.x, mv.y, ground(mv.x, mv.y));
  game.slide = {
    w: game.world,
    from: [mv.x, mv.y],
    tx: mv.tx,
    ty: mv.ty,
    x: (mv.x + 0.5) * TS,
    y: (mv.y + 0.5) * TS,
    hit: new Set(),
  };
  noise(0.25, 0.07, 700);
}

/** Boss getroffen: Der Block zerspringt und erscheint später wieder an seinem Platz. */
function shatter(s) {
  burst(s.x, s.y, '#8a92a4', 24, 130, 0.7, 3);
  sfx.bomb();
  game.shake = Math.max(game.shake || 0, 0.3);
  const home = (game.world.blocks || []).find(
    (b) =>
      b.t === EIS &&
      !iron(b.x, b.y) &&
      !(game.ironBack || []).some((q) => q.x === b.x && q.y === b.y),
  );
  if (home) (game.ironBack ||= []).push({ x: home.x, y: home.y, t: RESPAWN, w: game.world });
  game.slide = null;
}

function slideTick(dt) {
  const s = game.slide;
  if (s.w !== game.world) return (game.slide = null);
  const gx = (s.tx + 0.5) * TS - s.x,
    gy = (s.ty + 0.5) * TS - s.y,
    d = Math.hypot(gx, gy),
    step = Math.min(d, SLIDE_V * dt);
  if (d > 0) {
    s.x += (gx / d) * step;
    s.y += (gy / d) * step;
  }
  if (Math.random() < 0.5) burst(s.x, s.y + 6, '#ffe680', 1, 40, 0.25, 1.5);
  for (const e of game.ents) {
    if (e.hp <= 0 || e.hide || s.hit.has(e) || Math.hypot(e.x - s.x, e.y - s.y) > e.r + 9) continue;
    s.hit.add(e);
    hitEnemy(e, 4, s.x - gx, s.y - gy, 'magnet', 1.6);
    if (e.boss) return shatter(s);
  }
  if (d > step) return;
  setTile(game.world, s.tx, s.ty, EIS);
  game.slide = null;
  burst(s.x, s.y + 7, 'rgba(200,190,170,.7)', 6, 34);
  tone(90, 0.12, 'square', 0.05, -30);
  game.shake = Math.max(game.shake || 0, 0.06);
  refresh(true);
}

/** Lio soll beim Ziehen stehen bleiben (sonst liefe er dem Block in den Weg). */
export const magnetBusy = () => !!game.slide;

/** Stromfluss im aktuellen Raum neu berechnen; `moved`: nach einem Zug (mit Klang und Prüfung). */
export function refresh(moved) {
  const r = game.room,
    def = r && r.def;
  if (!def || def.pz !== 'strom') return (game.strom = null);
  const ox = r.x * RW + 1,
    oy = r.y * RH + 1,
    src = [],
    want = [],
    lamps = [],
    arcs = [];
  def.m.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const list = { Q: src, E: want, N: lamps, A: arcs }[c];
      if (list) list.push([ox + x, oy + y]);
    }),
  );
  const live = flow(src, (x, y) => inRoom(x, y) && (ground(x, y) === KAB || iron(x, y)));
  const on = ([x, y]) => touches(live, x, y);
  const solved = !!game.S.cleared[game.world.id + ':' + r.k + ':pz'];
  const ok = want.every(on) && !lamps.some(on);
  const old = game.strom;
  game.strom = { k: r.k, w: game.world, live, src, want, lamps, arcs, ok, solved: solved || ok };
  if (moved && old) {
    const n = (s) => s.want.filter(([x, y]) => touches(s.live, x, y)).length;
    if (n(game.strom) > n(old)) (tone(660, 0.12, 'square', 0.03, 300), (game.flash = 0.06));
    else if (live.size < old.live.size) tone(300, 0.25, 'sawtooth', 0.025, -220);
  }
  if (ok && !solved) {
    // Die Blöcke bleiben, wo sie sind, auch beim Wiederkommen
    for (const b of game.world.blocks)
      if (b.k === r.k && !iron(b.x, b.y)) setTile(game.world, b.x, b.y, ground(b.x, b.y), true);
    for (let y = oy; y < oy + 9; y++)
      for (let x = ox; x < ox + 13; x++) if (iron(x, y)) setTile(game.world, x, y, EIS, true);
    solveRoom(r.k);
    const main = game.world.def.main || [];
    if (main.includes(r.k))
      floatTxt(game.P.x, game.P.y - 22, `Leitung ${mainDone()} von ${main.length}`, '#ffe680');
  }
}

/** Wie viele Hauptleitungen sind umgelegt? */
export const mainDone = (w = game.world) =>
  (w.def?.main || []).filter((k) => game.S.cleared[w.id + ':' + k + ':pz']).length;

/** Lichtbögen an- und ausschalten; nie auf dem Feld, auf dem gerade jemand steht. */
function arcTick() {
  const s = game.strom;
  for (const [x, y] of s.arcs) {
    const on = !s.solved && touches(s.live, x, y),
      is = at(x, y) === ARC;
    if (on === is) continue;
    const P = game.P;
    if (on && (iron(x, y) || Math.hypot(P.x - (x + 0.5) * TS, P.y - (y + 0.5) * TS) < 15)) continue;
    setTile(game.world, x, y, on ? ARC : FO);
    tone(on ? 200 : 500, 0.2, 'sawtooth', 0.03, on ? 400 : -350);
    burst((x + 0.5) * TS, (y + 0.5) * TS, '#9ad8ff', 14, 70, 0.4, 2);
  }
}

/** Ida erklärt das Tor beim ersten Betreten. */
function firstWords() {
  const S = game.S,
    def = game.world.def;
  if (!def.main || S.flags.pl_in || game.state !== 'play' || game.fadeDir || S.done[game.world.id])
    return;
  S.flags.pl_in = 1;
  const d = game.world.doors.find((q) => q.ty === 'h');
  if (d) game.camFocus = { x: (d.tiles[1][0] + 0.5) * TS, y: (d.tiles[1][1] + 1.5) * TS };
  say([
    '|Ein Stahltor, darüber drei Lampen. Alle drei brennen.',
    ally('ida')
      ? 'Ida|Drei Hauptleitungen halten das Tor zu. Dahinter steht der Dynamo. Wir kommen nur rein, wenn wir ihren Strom umlenken.'
      : '|Drei dicke Kabel laufen von dort in die Wände. Wer das Tor öffnen will, muss den Strom umlenken.',
  ]);
}

/** Jedes Bild (aus `toolsTick`). */
export function magnetTick(dt) {
  const P = game.P;
  if (P.magCd > 0) P.magCd -= dt;
  if (game.magFx && (game.magFx.t -= dt) <= 0) game.magFx = null;
  if (game.slide) slideTick(dt);
  if (game.magPull) {
    for (const p of game.magPull) {
      p.x += (P.x - p.x) * Math.min(1, dt * 9);
      p.y += (P.y - p.y) * Math.min(1, dt * 9);
    }
    game.magPull = game.magPull.filter((p) => !p.got && Math.hypot(p.x - P.x, p.y - P.y) > 8);
    if (!game.magPull.length) game.magPull = null;
  }
  if (game.ironBack?.length) {
    for (const b of game.ironBack) {
      b.t -= dt;
      if (b.t > 0 || b.w !== game.world || !free(b.x, b.y)) continue;
      setTile(game.world, b.x, b.y, EIS);
      burst((b.x + 0.5) * TS, (b.y + 0.5) * TS, '#9ad8ff', 16, 60);
      b.done = 1;
    }
    game.ironBack = game.ironBack.filter((b) => !b.done && b.w === game.world);
  }
  if (!game.world.def) return (game.strom = null);
  firstWords();
  const s = game.strom;
  if (
    !game.slide &&
    (game.room?.def.pz === 'strom' ? !s || s.k !== game.room.k || s.w !== game.world : s)
  )
    refresh(false);
  if (game.strom) arcTick();
}
