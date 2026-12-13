/**
 * Selbstheilung für Spielstände nach Updates: Wenn in einem Dungeon mehr
 * verschlossene Türen übrig sind, als es noch Schlüssel gibt (im Gepäck oder in
 * ungeöffneten Truhen), fehlen die Schlüssel durch eine geänderte Dungeon-Karte.
 * Dann werden genau so viele nachgereicht, dass jede Tür wieder zu öffnen ist.
 */
import { game } from '../core/state.js';
import { BKD, LK } from '../world/tiles.js';

/** @returns {{keys:number, bkey:boolean}} was nachgereicht wurde */
export function repairKeys(w, S = game.S) {
  const out = { keys: 0, bkey: false };
  if (!w || !w.def || !w.doors) return out;
  const id = w.id;
  const tileOf = (d) => w.t[d.tiles[0][1] * w.w + d.tiles[0][0]];
  const closed = (tile) => w.doors.filter((d) => tileOf(d) === tile).length;
  const inChests = (it) => w.chests.filter((c) => c.it === it && !S.opened[c.id]).length;

  const missing = closed(LK) - (S.keys[id] || 0) - inChests('key');
  if (missing > 0) {
    S.keys[id] = (S.keys[id] || 0) + missing;
    out.keys = missing;
  }
  if (closed(BKD) && !S.bkeys[id] && !inChests('bkey')) {
    S.bkeys[id] = 1;
    out.bkey = true;
  }
  return out;
}
