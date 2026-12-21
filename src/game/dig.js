/**
 * Doggo als Spürhund (#92): In jeder Epoche liegen drei Schätze vergraben (in Lumera fünf), unsichtbar.
 * Doggo wittert eine Stelle in seiner Nähe, läuft hin und scharrt; sobald Lio dazukommt, gräbt er sie aus.
 * Die Stellen werden je Welt fest aus der Karte bestimmt (`digSpots`), gefunden wird je Stelle einmal
 * (`S.opened['dig:<welt>:<i>']`). Inhalt: Stelle 0 seltene Ausrüstung, 1 Funken, 2 Leckerli und Heiltrank,
 * in Lumera zusätzlich Funken und ein Lichtsplitter.
 */
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { DG, FL, G, SOLID } from '../world/tiles.js';
import { lootText, potMax, rollItem, takeLoot } from './loot.js';
import { areaLevel } from './progress.js';

const COUNT = { over: 5 },
  KINDS = ['gear', 'sparks', 'treat', 'sparks', 'shard'];

/** Kleiner, fester Zufall aus Weltname und Zahl. */
function seeded(id, k) {
  let h = 2166136261 ^ k;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

/** Die Grabstellen einer Oberwelt: Wiesenfelder abseits von Figuren und vom sicheren Dorf. */
export function digSpots(w) {
  if (!w || !w.ow) return [];
  if (w.digs) return w.digs;
  const n = COUNT[w.id] || 3,
    out = [],
    safe = w.safe;
  for (let k = 0; out.length < n && k < 4000; k++) {
    const x = 3 + Math.floor(seeded(w.id, k * 2) * (w.w - 6)),
      y = 3 + Math.floor(seeded(w.id, k * 2 + 1) * (w.h - 6));
    const t = w.t[y * w.w + x];
    if (t !== G && t !== DG && t !== FL) continue;
    // frei zugänglich: alle Nachbarn begehbar (nicht mitten im Dickicht)
    if ([1, -1, w.w, -w.w].some((o) => SOLID.has(w.t[y * w.w + x + o]))) continue;
    if (safe && x >= safe.x0 && x < safe.x1 && y >= safe.y0 && y < safe.y1) continue;
    if ((w.npcs || []).some((m) => Math.abs(m.x - x) < 3 && Math.abs(m.y - y) < 3)) continue;
    // nicht zu dicht beieinander (auf kleinen Karten mit wenig Wiese wie dem Mond darf es enger sein)
    if (out.some((o) => Math.abs(o.x - x) + Math.abs(o.y - y) < (k < 2000 ? 12 : 5))) continue;
    out.push({ x: x + 0.5, y: y + 0.5, i: out.length, id: `dig:${w.id}:${out.length}` });
  }
  return (w.digs = out);
}

/** Nächste noch nicht gefundene Grabstelle in `r` Pixeln um (x, y). */
export function nearDig(x, y, r) {
  let best = null,
    bd = r;
  for (const s of digSpots(game.world)) {
    if (game.S.opened[s.id]) continue;
    const d = Math.hypot(s.x * TS - x, s.y * TS - y);
    if (d < bd) ((bd = d), (best = s));
  }
  return best;
}

/** Wie viele Schätze sind schon ausgegraben (für das Menü). */
export function digsFound(S = game.S) {
  return Object.keys(S.opened).filter((k) => k.startsWith('dig:')).length;
}

/** Ausgraben: Fund vergeben und zeigen. */
export function digUp(s) {
  const S = game.S;
  if (S.opened[s.id]) return;
  S.opened[s.id] = 1;
  const px = s.x * TS,
    py = s.y * TS;
  burst(px, py, '#a07a4a', 20, 70, 0.7, 2.5);
  sfx.chest();
  const kind = KINDS[s.i] || 'sparks';
  let text;
  if (kind === 'gear') {
    const it = rollItem(areaLevel(), { min: 2 });
    text = lootText(takeLoot(it));
  } else if (kind === 'treat') {
    S.comp.treats = Math.min(99, (S.comp.treats || 0) + 2);
    S.pots = Math.min(potMax(), S.pots + 1);
    text = '2 Leckerli, 1 Heiltrank';
  } else if (kind === 'shard') {
    S.shards += 1;
    text = 'Lichtsplitter';
  } else {
    const v = 20 + Math.round(areaLevel() * 3);
    S.sparks += v;
    text = `${v} Funken`;
  }
  floatTxt(px, py - 16, 'Ausgegraben: ' + text, '#ffe0a0');
  store();
}
