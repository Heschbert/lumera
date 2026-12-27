import test from 'node:test';
import assert from 'node:assert/strict';
import { DUN } from '../../src/world/dungeons.js';

/**
 * Schlüsselbilanz je Dungeon (Regression #35/#47, Ruinenhalle): Der Spieler darf in beliebiger
 * Reihenfolge Schlosstüren öffnen und sich dabei nie festfahren. Gesucht wird jede Reihenfolge,
 * bei der ein Raum (vor allem der Bossraum) nicht mehr erreichbar wird.
 */
const TOOLS = new Set([
  'bombs',
  'fins',
  'bow',
  'hook',
  'glove',
  'lantern',
  'boomerang',
  'magnet',
  'jet',
  'fire',
  'beam',
  'horn',
  'holo',
  'grav',
]);
const ITEM_FIELDS = ['chest', 'clear', 'pzChest'];

function parse(id) {
  const d = DUN[id];
  const doors = d.doors.map((s) => {
    const [a, rest] = s.split('>');
    const [b, ty, tool] = rest.split(':');
    return { a, b, ty, tool };
  });
  const own = new Set();
  for (const r of Object.values(d.rooms))
    for (const f of ITEM_FIELDS) if (TOOLS.has(r[f])) own.add(r[f]);
  return { d, doors, own };
}

function stuck(id) {
  const { d, doors, own } = parse(id);
  const seen = new Set();
  const dfs = (open) => {
    // erreichbare Räume und gesammelte Dinge
    const rooms = new Set([d.st]);
    let keys = 0,
      bkeys = 0;
    const tools = new Set();
    for (let again = true; again;) {
      again = false;
      keys = bkeys = 0;
      tools.clear();
      for (const k of rooms)
        for (const f of ITEM_FIELDS) {
          const it = d.rooms[k]?.[f];
          if (it === 'key') keys++;
          else if (it === 'bkey') bkeys++;
          else if (TOOLS.has(it)) tools.add(it);
        }
      for (const [i, dr] of doors.entries()) {
        const ok = (dr.ty !== 'l' && dr.ty !== 'k') || open.has(i);
        const toolOk = !dr.tool || !own.has(dr.tool) || tools.has(dr.tool);
        if (!ok || !toolOk) continue;
        // Abkürzung (z) nur von der Rückseite her
        for (const [x, y] of dr.ty === 'z'
          ? [[dr.b, dr.a]]
          : [
              [dr.a, dr.b],
              [dr.b, dr.a],
            ])
          if (rooms.has(x) && !rooms.has(y)) {
            rooms.add(y);
            again = true;
          }
      }
    }
    // die Osthälfte einer Halle ist mit der Westhälfte betreten
    const all = Object.keys(d.rooms).filter((k) => !rooms.has(d.rooms[k].of));
    if (all.every((k) => rooms.has(k))) return null;
    const key = [...open].sort().join();
    if (seen.has(key)) return null;
    seen.add(key);
    const spent = (ty) => [...open].filter((i) => doors[i].ty === ty).length;
    let moved = false;
    for (const [i, dr] of doors.entries()) {
      if (open.has(i) || (dr.ty !== 'l' && dr.ty !== 'k')) continue;
      if (!rooms.has(dr.a) && !rooms.has(dr.b)) continue;
      const toolOk = !dr.tool || !own.has(dr.tool) || tools.has(dr.tool);
      if (!toolOk) continue;
      const left = dr.ty === 'l' ? keys - spent('l') : bkeys - spent('k');
      if (left <= 0) continue;
      moved = true;
      const r = dfs(new Set([...open, i]));
      if (r) return r;
    }
    return moved ? null : { open: [...open], rooms: [...rooms] };
  };
  return dfs(new Set());
}

for (const id of Object.keys(DUN))
  test(`Schlüsselbilanz ${id}: kein Festfahren in beliebiger Reihenfolge`, () => {
    const bad = stuck(id);
    assert.equal(bad, null, bad && `festgefahren nach Türen ${bad.open} in Räumen ${bad.rooms}`);
  });
