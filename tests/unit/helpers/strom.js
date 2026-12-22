/** Löser für Stromrätsel: Breitensuche über Blockstellungen und die Gegend, in der Lio steht. */
import { N4, flow, magnetMove, touches } from '../../../src/world/strom.js';

/**
 * @param {string[]} m Raumkarte (13 × 9)
 * @param {[number, number][]} doors Felder vor den Türen (dort bleibt kein Block liegen)
 * @param {[number, number]} from Eingang
 * @returns {{steps:number, states:number, path:string[]}|null} kürzeste Lösung in Magnetstößen
 */
export function solveStrom(m, doors, from, cap = 400000) {
  const W = 13,
    H = 9,
    ch = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : m[y][x]);
  const all = (c) => {
    const o = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x] === c) o.push([x, y]);
    return o;
  };
  const src = all('Q'),
    want = all('E'),
    not = all('N'),
    door = new Set(doors.map((d) => d.join()));
  const floor = (x, y) => '.=u%$_AIi'.includes(ch(x, y));
  const start = [...all('I'), ...all('i')].map(([x, y]) => y * W + x).sort((a, b) => a - b);
  const view = (blocks) => {
    const b = new Set(blocks),
      iron = (x, y) => x >= 0 && x < W && b.has(y * W + x);
    const live = flow(src, (x, y) => '=xi'.includes(ch(x, y)) || iron(x, y));
    const arc = (x, y) => ch(x, y) === 'A' && touches(live, x, y);
    return {
      iron,
      live,
      walk: (x, y) => floor(x, y) && !iron(x, y) && !arc(x, y),
      sees: (x, y) => (floor(x, y) || 'O~'.includes(ch(x, y))) && !arc(x, y),
      ok: want.every(([x, y]) => touches(live, x, y)) && !not.some(([x, y]) => touches(live, x, y)),
    };
  };
  const region = (v, x, y) => {
    const seen = new Set([y * W + x]),
      st = [[x, y]];
    while (st.length) {
      const [a, b] = st.pop();
      for (const [dx, dy] of N4) {
        const i = (b + dy) * W + a + dx;
        if (seen.has(i) || !v.walk(a + dx, b + dy)) continue;
        seen.add(i);
        st.push([a + dx, b + dy]);
      }
    }
    return seen;
  };
  const key = (bl, r) => bl.join() + '|' + Math.min(...r);
  const v0 = view(start);
  if (v0.ok) return { steps: 0, states: 0, path: [] };
  const r0 = region(v0, ...from);
  const seen = new Set([key(start, r0)]);
  let layer = [{ bl: start, r: r0, path: [] }];
  for (let steps = 1; layer.length; steps++) {
    const next = [];
    for (const { bl, r, path } of layer) {
      const v = view(bl);
      for (const i of r) {
        const px = i % W,
          py = (i - px) / W;
        for (const [dx, dy] of N4) {
          const mv = magnetMove(
            px,
            py,
            dx,
            dy,
            v.iron,
            v.sees,
            (x, y) => v.walk(x, y) && !door.has(x + ',' + y),
          );
          if (!mv || (mv.tx === mv.x && mv.ty === mv.y)) continue;
          const nb = bl
            .filter((b) => b !== mv.y * W + mv.x)
            .concat(mv.ty * W + mv.tx)
            .sort((a, b) => a - b);
          const nv = view(nb),
            p = [...path, `${px},${py}${mv.push ? '»' : '«'}${mv.x},${mv.y}→${mv.tx},${mv.ty}`];
          if (nv.ok) return { steps, states: seen.size, path: p };
          const nr = region(nv, px, py),
            k = key(nb, nr);
          if (seen.has(k)) continue;
          seen.add(k);
          if (seen.size > cap) return null;
          next.push({ bl: nb, r: nr, path: p });
        }
      }
    }
    layer = next;
  }
  return null;
}
