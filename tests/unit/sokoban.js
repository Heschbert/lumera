/**
 * Löst ein Platten-Rätsel (Raumkarte 13x9) per Breitensuche über Block-Stellungen.
 * Der Spieler wird pro Stellung zu seinem erreichbaren Bereich zusammengefasst.
 * Blöcke rutschen ein Feld pro Stoß; ein Block in einem Abgrund (O) füllt ihn.
 */
export function solvePlates(m, entries, opts = {}) {
  const W = 13,
    H = 9;
  const ch = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : m[y][x]);
  const plates = [],
    blocks0 = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (m[y][x] === '_') plates.push(y * W + x);
      if (m[y][x] === 'B') blocks0.push(y * W + x);
    }
  const ground = (c) => c === '.' || c === '_' || c === 'B' || (opts.glove && c === 'R');
  const walkable = (i, c, f) => ground(c) || c === '%' || c === '$' || (c === 'O' && f.has(i));
  const pushable = (i, c, f) => ground(c) || (c === 'O' && f.has(i));
  const flood = (starts, b, f) => {
    const seen = new Set();
    const st = [];
    for (const s of starts)
      if (!b.has(s)) {
        seen.add(s);
        st.push(s);
      }
    while (st.length) {
      const p = st.pop(),
        x = p % W,
        y = (p - x) / W;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy,
          i = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(i) || b.has(i)) continue;
        if (walkable(i, ch(nx, ny), f)) {
          seen.add(i);
          st.push(i);
        }
      }
    }
    return seen;
  };
  const enter = entries.map(([x, y]) => y * W + x);
  // Wie im Spiel: vor einer Tür darf kein Block landen.
  const noBlock = new Set(enter);
  const key = (b, f, r) =>
    [...b].sort((a, c) => a - c).join(',') + '|' + [...f].sort().join(',') + '|' + Math.min(...r);
  const q = [{ b: new Set(blocks0), f: new Set(), r: flood(enter, new Set(blocks0), new Set()) }];
  const seen = new Set([key(q[0].b, q[0].f, q[0].r)]);
  for (let h = 0; h < q.length && h < 300000; h++) {
    const { b, f, r } = q[h];
    if (plates.every((i) => b.has(i))) return true;
    for (const bi of b) {
      const bx = bi % W,
        by = (bi - bx) / W;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const from = (by - dy) * W + bx - dx;
        if (!r.has(from) || bx - dx < 0 || bx - dx >= W) continue;
        const tx = bx + dx,
          ty = by + dy,
          ti = ty * W + tx,
          tc = ch(tx, ty);
        if (b.has(ti) || noBlock.has(ti)) continue;
        const nb = new Set(b);
        nb.delete(bi);
        let nf = f;
        if (tc === 'O' && !f.has(ti)) {
          nf = new Set(f);
          nf.add(ti);
        } else if (pushable(ti, tc, f)) nb.add(ti);
        else continue;
        const nr = flood([bi], nb, nf);
        const k = key(nb, nf, nr);
        if (!seen.has(k)) {
          seen.add(k);
          q.push({ b: nb, f: nf, r: nr });
        }
      }
    }
  }
  return false;
}
