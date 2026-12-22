/** Löser für Bandrätsel: Nach jedem Dampfstoß laufen die Bänder aus, dann kommt der nächste. */
import { DIR, beltDir, isBelt, jet } from '../../../src/world/band.js';

const W = 13,
  H = 9;

/**
 * @param {string[]} m Raumkarte
 * @param {[number, number][]} doors Felder vor den Türen (dort hält keine Lore)
 * @param {[number, number]} from Eingang
 * @returns {{steps:number, states:number, path:string[]}|null}
 */
export function solveBand(m, doors, from, cap = 60000) {
  const ch = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : m[y][x]);
  const all = (c) => {
    const o = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x] === c) o.push(y * W + x);
    return o;
  };
  const home = all('K'),
    ovens = all('F'),
    door = new Set(doors.map(([x, y]) => y * W + x));
  const floor = (x, y) => '.K%$'.includes(ch(x, y)) || isBelt(ch(x, y));
  const make = (s) => {
    const lore = (x, y) => x >= 0 && x < W && s.c.includes(y * W + x);
    const lit = (x, y) => s.lit.includes(y * W + x);
    return {
      lore,
      free: (x, y) =>
        !lore(x, y) &&
        !door.has(y * W + x) &&
        (floor(x, y) || ch(x, y) === 'O' || (ch(x, y) === 'F' && !lit(x, y))),
      jetFree(x, y) {
        return ch(x, y) !== 'F' && this.free(x, y);
      },
      ends: (x, y) => ch(x, y) === 'O',
      what: (x, y) =>
        lore(x, y)
          ? 'lore'
          : 'rb'.includes(ch(x, y))
            ? ch(x, y)
            : floor(x, y) || ch(x, y) === 'O'
              ? 'open'
              : 'wall',
      walk: (x, y) => floor(x, y) && !lore(x, y),
    };
  };
  /** Lore `i` steht jetzt auf (x, y): Ofen und Schacht auswerten. */
  const land = (s, i, x, y) => {
    if (ch(x, y) === 'F') {
      s.lit.push(y * W + x);
      s.c[i] = -1;
    } else if (ch(x, y) === 'O') s.c[i] = -2;
    else s.c[i] = y * W + x;
  };
  /** Bänder laufen lassen, bis nichts mehr geschieht. false: läuft im Kreis. */
  const settle = (s) => {
    for (let t = 0; t < 160; t++) {
      let moved = false;
      for (let i = 0; i < s.c.length; i++) {
        if (s.c[i] === -2 && !s.c.includes(home[i])) {
          s.c[i] = home[i];
          moved = true;
          continue;
        }
        if (s.c[i] < 0) continue;
        const x = s.c[i] % W,
          y = (s.c[i] - x) / W,
          d = beltDir(ch(x, y), s.rev);
        if (!d) continue;
        const [dx, dy] = DIR[d];
        if (!make(s).free(x + dx, y + dy)) continue;
        land(s, i, x + dx, y + dy);
        moved = true;
      }
      if (!moved) return true;
    }
    return false;
  };
  const region = (s, x, y) => {
    const v = make(s),
      seen = new Set([y * W + x]),
      st = [[x, y]];
    while (st.length) {
      const [a, b] = st.pop();
      for (const [dx, dy] of Object.values(DIR)) {
        const i = (b + dy) * W + a + dx;
        if (seen.has(i) || !v.walk(a + dx, b + dy)) continue;
        seen.add(i);
        st.push([a + dx, b + dy]);
      }
    }
    return seen;
  };
  const key = (s, r) =>
    [...s.c].sort((a, b) => a - b).join() +
    '|' +
    [...s.lit].sort((a, b) => a - b).join() +
    '|' +
    !!s.rev.r +
    !!s.rev.b +
    '|' +
    Math.min(...r);
  const s0 = { c: [...home], lit: [], rev: {} };
  if (!settle(s0)) return null;
  if (s0.lit.length === ovens.length) return { steps: 0, states: 0, path: [] };
  const r0 = region(s0, ...from),
    seen = new Set([key(s0, r0)]);
  let layer = [{ s: s0, r: r0, path: [] }];
  for (let steps = 1; layer.length; steps++) {
    const next = [];
    for (const { s, r, path } of layer) {
      const v = make(s);
      for (const i of r) {
        const px = i % W,
          py = (i - px) / W;
        for (const [dx, dy] of Object.values(DIR)) {
          const h = jet(px, py, dx, dy, v.what, (x, y) => v.jetFree(x, y), v.ends);
          if (!h || (!h.wheel && h.tx === h.x && h.ty === h.y)) continue;
          const n = { c: [...s.c], lit: [...s.lit], rev: { ...s.rev } };
          if (h.wheel) n.rev[h.wheel] = !n.rev[h.wheel];
          else land(n, s.c.indexOf(h.y * W + h.x), h.tx, h.ty);
          if (!settle(n) || n.c.includes(i)) continue;
          const p = [
            ...path,
            h.wheel
              ? `${px},${py} Rad ${h.x},${h.y}`
              : `${px},${py} Lore ${h.x},${h.y} ${h.tx},${h.ty}`,
          ];
          if (n.lit.length === ovens.length) return { steps, states: seen.size, path: p };
          const nr = region(n, px, py),
            k = key(n, nr);
          if (seen.has(k)) continue;
          seen.add(k);
          if (seen.size > cap) return null;
          next.push({ s: n, r: nr, path: p });
        }
      }
    }
    layer = next;
  }
  return null;
}
