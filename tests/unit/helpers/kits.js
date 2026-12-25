/** Löser für die Rätsel der Zeitwerkzeuge (world/kits.js): Breitensuche mit denselben Regeln wie im Spiel. */
import { KITS, cell, next, plain } from '../../../src/world/kits.js';

const idx = ([x, y]) => y * 13 + x;

/**
 * @param {string} id Baukasten
 * @param {string[]} m Raumkarte
 * @param {[number, number]} from Eingang
 * @returns {{steps:number, states:number, path:{i:number, d:number, act:boolean}[]}|null} `steps`: Werkzeugzüge
 *   (bei der Fackel: Schritte und Züge zusammen)
 */
export function solveKit(id, m, from, o = {}) {
  const K = KITS[id],
    cap = o.cap || 150000,
    byStep = id === 'fire';
  const walk = (s, i, lio) => {
    const c = cell(m, i);
    if (c in K.chars)
      return K.chars[c] !== 'pit' && !(K.chars[c] === 'solid' && K.solid(m, s, i, lio));
    return '.%$_'.includes(c);
  };
  const key = (s, w) => JSON.stringify(plain(s)) + w;
  if (byStep) {
    let s = K.step(m, K.init(m), idx(from), o.glut);
    const seen = new Set([key(s, idx(from))]);
    let layer = [{ s, i: idx(from), path: null }];
    for (let steps = 1; layer.length; steps++) {
      const nx = [];
      for (const q of layer)
        for (let d = 0; d < 4; d++) {
          const n = next(q.i, d);
          if (n < 0) continue;
          for (const t of walk(q.s, n)
            ? [{ s: K.step(m, q.s, n, o.glut), i: n, act: false }]
            : [{ s: K.act(m, q.s, q.i, d), i: q.i, act: true }]) {
            if (!t.s) continue;
            const path = { i: t.i, d, act: t.act, prev: q.path };
            if (K.won(m, t.s)) {
              const out = [];
              for (let p = path; p; p = p.prev) out.unshift({ i: p.i, d: p.d, act: p.act });
              return { steps, states: seen.size, path: out };
            }
            const k = key(t.s, t.i);
            if (seen.has(k)) continue;
            seen.add(k);
            if (seen.size > cap) return null;
            nx.push({ s: t.s, i: t.i, path });
          }
        }
      layer = nx;
    }
    return null;
  }
  /** Gegend, die Lio zu Fuß erreicht; was er dabei betritt, wirkt sofort. */
  const region = (s, i) => {
    const seen = new Set([i]),
      st = [i];
    s = K.step(m, s, i);
    while (st.length) {
      const j = st.pop();
      for (let d = 0; d < 4; d++) {
        const n = next(j, d);
        if (n < 0 || seen.has(n) || !walk(s, n, n)) continue;
        seen.add(n);
        st.push(n);
        s = K.step(m, s, n);
      }
    }
    return [s, seen];
  };
  const [s0, r0] = region(K.init(m), idx(from));
  if (K.won(m, s0)) return { steps: 0, states: 0, path: [] };
  const seen = new Set([key(s0, Math.min(...r0))]);
  let layer = [{ s: s0, r: r0, path: [] }];
  // Spiegel: Derselbe Zustand entsteht von vielen Feldern aus, die Gegend nur einmal berechnen
  const raw = new Set();
  for (let steps = 1; layer.length; steps++) {
    const nx = [];
    for (const q of layer)
      for (const i of id === 'horn' ? [idx(from)] : q.r)
        for (const d of id === 'holo' ? [0] : [0, 1, 2, 3]) {
          const t = K.act(m, q.s, i, d);
          if (!t) continue;
          if (id === 'beam') {
            const rk = key(t, Math.min(...q.r));
            if (raw.has(rk)) continue;
            raw.add(rk);
          }
          const [s, r] = region(plain(t), t.at ?? i),
            path = [...q.path, { i, d, act: true }];
          if (K.won(m, s)) return { steps, states: seen.size, path };
          const k = key(s, Math.min(...r));
          if (seen.has(k)) continue;
          seen.add(k);
          if (seen.size > cap) return null;
          nx.push({ s, r, path });
        }
    layer = nx;
  }
  return null;
}
