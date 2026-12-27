/** Löser für die Hallen (world/halls.js): Breitensuche über Zustand und erreichbare Gegend, dazu alle Sackgassen. */
import { HALLS, HH, HW, at } from '../../../src/world/halls.js';
/** Türen einer Halle als Felder: [Eingang, Ausgang]. */
export function hallDoors(id, doors) {
  const H = HALLS[id],
    [hx] = H.k.split(',').map(Number),
    keys = [H.k, H.east],
    out = [];
  for (const s of doors) {
    const [a, rest] = s.split('>'),
      b = rest.split(':')[0];
    if (keys.includes(a) === keys.includes(b)) continue;
    const [k, o] = keys.includes(a) ? [a, b] : [b, a],
      [x, y] = k.split(',').map(Number),
      [ox, oy] = o.split(',').map(Number),
      cx = (x - hx) * 15 + (ox < x ? 0 : ox > x ? 12 : 6),
      cy = oy < y ? 0 : oy > y ? HH - 1 : 4;
    out.push(cy * HW + cx);
  }
  return out;
}

export function solveHall(H, from, goals) {
  const key = (s, r) => JSON.stringify(s) + '|' + r;
  const N = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const nb = (i) => {
    const x = i % HW,
      y = Math.floor(i / HW);
    return N.map(([a, b]) => [x + a, y + b])
      .filter(([a, b]) => a >= 0 && b >= 0 && a < HW && b < HH)
      .map(([a, b]) => b * HW + a);
  };
  const region = (st, i) => {
    let s = st;
    const on = [],
      seen = new Set([i]),
      q = [i];
    while (q.length) {
      const j = q.pop();
      const t = H.step?.(at(H, j), s, j);
      if (t && JSON.stringify(t) !== JSON.stringify(s)) ((s = t), on.push([j]));
      for (const n of nb(j))
        if (!seen.has(n) && H.tile(at(H, n), s, n) === '.') (seen.add(n), q.push(n));
    }
    return [s, seen, on];
  };
  const states = new Map();
  const start = region(H.init(), from);
  const q = [{ s: start[0], r: start[1], d: 0, p: '', path: start[2] }];
  let win = null;
  const id = (o) => key(H.sig ? H.sig(o.s) : o.s, Math.min(...o.r));
  states.set(id(q[0]), { o: q[0], next: [] });
  for (let k = 0; k < q.length; k++) {
    const o = q[k];
    if (H.won(o.s)) {
      if (goals.every((g) => region(o.s, [...o.r][0])[1].has(g))) {
        win ||= o;
        states.get(id(o)).win = 1;
      }
      continue;
    }
    const add = (s, froms, p, move) => {
      const done = new Set();
      for (const f of froms) {
        if (f < 0) continue;
        if (H.tile(at(H, f), s, f) !== '.' || done.has(f)) continue;
        const [a, b, on] = region(s, f);
        b.forEach((v) => done.add(v));
        const n = { s: a, r: b, d: o.d + 1, p: o.p + p, path: [...o.path, move, ...on] };
        const kk = id(n);
        states.get(id(o)).next.push(kk);
        if (!states.has(kk)) {
          states.set(kk, { o: n, next: [] });
          q.push(n);
        }
      }
    };
    const seen = new Set();
    for (const i of o.r)
      for (const n of nb(i)) {
        const c = at(H, n);
        const s = H.use?.(c, o.s, n);
        if (!s) continue;
        const u = c + n + '';
        if (!seen.has(u + i)) {
          seen.add(u + i);
          add(s, [H.carry ? H.carry(o.s, s, i) : i], c, [i, n]);
        }
      }
    if (H.self) {
      // Werkzeug am eigenen Platz (Hologramm): je Wirkung ein Feld genügt
      const sig = new Set();
      for (const i of o.r) {
        const s = H.self(o.s, i),
          k = s && H.sig(s);
        if (!s || sig.has(k)) continue;
        sig.add(k);
        add(s, [i], 'H', [i, 'self']);
      }
    }
    if (H.next) {
      const s = H.next(o.s);
      if (!H.carry) add(s, [...o.r], '·', null);
      // Plattformen nehmen mit: von jedem Feld aus, das woanders landet, nur einmal
      else for (const i of o.r) add(s, [H.carry(o.s, s, i)], '·', [i, 'wait']);
    }
  }
  // Sackgassen
  const good = new Set([...states].filter(([, v]) => v.win).map(([k]) => k));
  for (let ch = 1; ch;) {
    ch = 0;
    for (const [k, v] of states)
      if (!good.has(k) && v.next.some((n) => good.has(n))) (good.add(k), (ch = 1));
  }
  return {
    win: win && win.p,
    steps: win && win.d,
    /** Handgriffe: [Feld, auf dem Lio steht, Feld davor]; [Feld] = betreten; null = den nächsten Takt abwarten. */
    path: win && win.path,
    states: states.size,
    dead: [...states.keys()].filter((k) => !good.has(k)).length,
  };
}
