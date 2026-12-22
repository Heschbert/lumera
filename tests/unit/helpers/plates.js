/** Gemeinsames für die Schieberätsel-Tests (puzzles*.test.js). */
import { DUN } from '../../../src/world/dungeons.js';
import { solvePlates } from './sokoban.js';

/** Felder direkt hinter den Türen eines Raums, durch die man hereinkommt. */
export function entries(id, k) {
  const out = [];
  for (const s of DUN[id].doors) {
    const [a, rest] = s.split('>');
    const [b, ty] = rest.split(':');
    if (a !== k && b !== k) continue;
    if (ty === 'q') continue; // öffnet sich erst, wenn das Rätsel gelöst ist
    const other = a === k ? b : a;
    const [kx, ky] = k.split(',').map(Number);
    const [ox, oy] = other.split(',').map(Number);
    if (ox < kx) out.push([0, 4]);
    else if (ox > kx) out.push([12, 4]);
    else if (oy < ky) out.push([6, 0]);
    else out.push([6, 8]);
  }
  if (k === DUN[id].st) out.push([6, 8]);
  return out;
}

/** Alle Schieberätsel-Räume mit Blockanzahl. */
export function plateRooms() {
  const out = [];
  for (const id of Object.keys(DUN))
    for (const [k, r] of Object.entries(DUN[id].rooms)) {
      if (r.pz !== 'plates' || !r.m) continue;
      out.push({ id, k, r, blocks: r.m.join('').split('B').length - 1 });
    }
  return out;
}

/** Ist das Rätsel von einem Zugang aus lösbar? (Truhe `$` steht im Weg, `%` erscheint erst danach.) */
export function plateSolvable({ id, k, r }) {
  const ent = entries(id, k);
  if (!ent.length) return 'Raum hat keinen Zugang';
  const m = r.m.map((row) => row.replace('$', '#'));
  return solvePlates(m, ent, { glove: id === 'ruin' }) || 'keine Lösung gefunden';
}

/** Alle Türen eines Raums (auch Rätseltüren: davor bleibt kein Block liegen). */
export const allDoors = (id, k) => {
  const [kx, ky] = k.split(',').map(Number),
    out = k === DUN[id].st ? [[6, 8]] : [];
  for (const s of DUN[id].doors) {
    const [a, b] = s.split(':')[0].split('>');
    if (a !== k && b !== k) continue;
    const [x, y] = (a === k ? b : a).split(',').map(Number);
    out.push(x < kx ? [0, 4] : x > kx ? [12, 4] : y < ky ? [6, 0] : [6, 8]);
  }
  return out;
};

/** Feld, auf dem Lio den Raum auf dem Weg zum ersten Mal betritt (erste Tür in der Reihenfolge von `doors`). */
export function entryOf(id, k) {
  if (k === DUN[id].st) return [6, 7];
  const [kx, ky] = k.split(',').map(Number);
  for (const s of DUN[id].doors) {
    const [a, b] = s.split(':')[0].split('>');
    if (b !== k || s.endsWith(':z')) continue;
    const [x, y] = a.split(',').map(Number);
    return x < kx ? [0, 4] : x > kx ? [12, 4] : y < ky ? [6, 0] : [6, 8];
  }
  return [6, 7];
}
