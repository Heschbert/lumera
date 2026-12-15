/** Bewegung und Kollision mit Kacheln (inkl. Ecken-Rutschen für den Helden). */
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { visibleNpcs } from '../game/story.js';
import { BLK, DW, EN, EX, SOLID, WA } from '../world/tiles.js';

export function tileAt(px, py) {
  const x = Math.floor(px / TS),
    y = Math.floor(py / TS);
  if (x < 0 || y < 0 || x >= game.world.w || y >= game.world.h) return DW;
  return game.world.t[y * game.world.w + x];
}

function solidFor(e, t) {
  if (t === WA) return !(e === game.P && game.S.items.fins) && !e.fly;
  if (e !== game.P && (t === EN || t === EX)) return true;
  return SOLID.has(t);
}

function blocked(e, x, y) {
  const hw = e.w / 2,
    hh = e.h / 2;
  for (const [a, b] of [
    [x - hw, y - hh],
    [x + hw - 0.01, y - hh],
    [x - hw, y + hh - 0.01],
    [x + hw - 0.01, y + hh - 0.01],
  ]) {
    if (solidFor(e, tileAt(a, b))) return true;
  }
  if (e === game.P) {
    for (const n of visibleNpcs().concat(
      game.world.chests.filter((c) => !c.hidden || game.S.cleared[game.world.id + ':' + c.hidden]),
    )) {
      const nx = n.x * TS,
        ny = n.y * TS;
      // Steckt Lio schon darin (z. B. eine Truhe erscheint genau auf ihm), darf er hinauslaufen.
      if (Math.abs(nx - e.x) < hw + 6 && Math.abs(ny - e.y) < hh + 6) continue;
      if (Math.abs(nx - x) < hw + 6 && Math.abs(ny - y) < hh + 6) return true;
    }
  } else if (game.room) {
    const rx = game.room.x * RW * TS,
      ry = game.room.y * RH * TS;
    if (
      x - hw < rx + TS ||
      y - hh < ry + TS ||
      x + hw > rx + (RW - 1) * TS ||
      y + hh > ry + (RH - 1) * TS
    )
      return true;
  }
  return false;
}

export function move(e, dx, dy) {
  let hitX = false,
    hitY = false;
  if (dx) {
    if (!blocked(e, e.x + dx, e.y)) e.x += dx;
    else {
      hitX = true;
      // Gegen Schiebeblöcke nicht um die Ecke rutschen, sonst kann man nicht schieben.
      if (e === game.P && !dy && tileAt(e.x + dx + (Math.sign(dx) * e.w) / 2, e.y) !== BLK) {
        for (const o of [1, 2, 3, 4, 5, 6, 7])
          for (const s of [-1, 1]) {
            if (!blocked(e, e.x + dx, e.y + o * s)) {
              if (!blocked(e, e.x, e.y + Math.sign(s) * Math.min(Math.abs(dx), 1)))
                e.y += s * Math.min(Math.abs(dx), 1);
              return { hitX };
            }
          }
      }
    }
  }
  if (dy) {
    if (!blocked(e, e.x, e.y + dy)) e.y += dy;
    else {
      hitY = true;
      if (e === game.P && !dx && tileAt(e.x, e.y + dy + (Math.sign(dy) * e.h) / 2) !== BLK) {
        for (const o of [1, 2, 3, 4, 5, 6, 7])
          for (const s of [-1, 1]) {
            if (!blocked(e, e.x + o * s, e.y + dy)) {
              if (!blocked(e, e.x + s * Math.min(Math.abs(dy), 1), e.y))
                e.x += s * Math.min(Math.abs(dy), 1);
              return { hitY };
            }
          }
      }
    }
  }
  return { hitX, hitY };
}
