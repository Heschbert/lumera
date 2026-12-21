/**
 * Löst ein Platten-Rätsel (Raumkarte 13x9) per Breitensuche über Block-Stellungen.
 * Der Spieler wird pro Stellung zu seinem erreichbaren Bereich zusammengefasst.
 * Blöcke rutschen ein Feld pro Stoß; ein Block in einem Abgrund (O) füllt ihn.
 *
 * Beschleunigung: Felder, von denen ein Block nie mehr eine Platte oder einen Abgrund
 * erreichen kann (Ecken, Wandränder), heißen tot. Stehen zu wenige Blöcke auf lebenden
 * Feldern, um alle Platten zu belegen, wird die Stellung verworfen. Die Prüfung schätzt
 * großzügig (andere Blöcke und Türfelder zählen nicht), verwirft also nie eine lösbare Stellung.
 */
const W = 13,
  H = 9,
  N = W * H;
const DIRS = [1, -1, W, -W];

/** Liegt das Nachbarfeld von i in Richtung d noch im Raum? */
const inside = (i, d) => {
  const n = i + d;
  if (n < 0 || n >= N) return false;
  const x = i % W;
  return !((d === 1 && x === W - 1) || (d === -1 && x === 0));
};

export function solvePlates(m, entries, opts = {}) {
  const ch = (i) => m[(i / W) | 0][i % W];
  const plates = [],
    blocks0 = [];
  const ground = new Uint8Array(N); // Boden: Blöcke rutschen, Lio geht
  const hole = new Uint8Array(N);
  const extra = new Uint8Array(N); // nur begehbar (Truhenplätze)
  const isPlate = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const c = ch(i);
    if (c === '_') (plates.push(i), (isPlate[i] = 1));
    if (c === 'B') blocks0.push(i);
    if (c === '.' || c === '_' || c === 'B' || (opts.glove && c === 'R')) ground[i] = 1;
    if (c === 'O') hole[i] = 1;
    if (c === '%' || c === '$') extra[i] = 1;
  }

  // Lebende Felder: Rückwärtssuche (Ziehen) von Platten und Abgründen aus.
  const live = new Uint8Array(N);
  const stack = [];
  for (let i = 0; i < N; i++)
    if (isPlate[i] || hole[i]) {
      live[i] = 1;
      stack.push(i);
    }
  const roomy = (i) => ground[i] || hole[i];
  while (stack.length) {
    const t = stack.pop();
    for (const d of DIRS) {
      // Der Block kam von c = t - d, Lio stand auf c - d.
      if (!inside(t, -d)) continue;
      const c = t - d;
      if (live[c] || !roomy(c) || !inside(c, -d)) continue;
      const p = c - d;
      if (!roomy(p) && !extra[p]) continue;
      live[c] = 1;
      stack.push(c);
    }
  }

  const enter = entries.map(([x, y]) => y * W + x);
  // Wie im Spiel: vor einer Tür darf kein Block landen.
  const noBlock = new Uint8Array(N);
  for (const e of enter) noBlock[e] = 1;

  const occ = new Uint8Array(N);
  const filled = new Uint8Array(N);
  const setState = (b, f) => {
    occ.fill(0);
    filled.fill(0);
    for (const i of b) occ[i] = 1;
    for (const i of f) filled[i] = 1;
  };
  const walkable = (i) => ground[i] || extra[i] || (hole[i] && filled[i]);
  /** Bereich, den Lio von `starts` aus erreicht: Feldmarken und kleinstes Feld (für den Schlüssel). */
  const flood = (starts) => {
    const seen = new Uint8Array(N);
    const st = [];
    let min = N;
    for (const s of starts)
      if (!occ[s] && !seen[s]) {
        seen[s] = 1;
        st.push(s);
      }
    while (st.length) {
      const p = st.pop();
      if (p < min) min = p;
      for (const d of DIRS) {
        if (!inside(p, d)) continue;
        const i = p + d;
        if (seen[i] || occ[i] || !walkable(i)) continue;
        seen[i] = 1;
        st.push(i);
      }
    }
    return { seen, min };
  };
  const code = (arr) => String.fromCharCode(...arr.map((i) => 48 + i));
  const byNum = (a, c) => a - c;

  setState(blocks0, []);
  const r0 = flood(enter);
  const q = [{ b: [...blocks0].sort(byNum), f: [], r: r0.seen }];
  const seen = new Set([code(q[0].b) + '||' + r0.min]);
  for (let h = 0; h < q.length && h < 300000; h++) {
    const { b, f, r } = q[h];
    if (plates.every((i) => b.includes(i))) return true;
    for (let k = 0; k < b.length; k++) {
      const bi = b[k];
      for (const d of DIRS) {
        if (!inside(bi, -d) || !r[bi - d] || !inside(bi, d)) continue;
        const ti = bi + d;
        if (b.includes(ti) || noBlock[ti]) continue;
        const isFilled = f.includes(ti);
        const fillsHole = hole[ti] && !isFilled;
        if (!fillsHole && !ground[ti] && !(hole[ti] && isFilled)) continue;
        const nb = b.slice(0, k).concat(b.slice(k + 1));
        let nf = f;
        if (fillsHole) nf = [...f, ti].sort(byNum);
        else (nb.push(ti), nb.sort(byNum));
        let alive = 0;
        for (const i of nb) if (live[i]) alive++;
        if (alive < plates.length) continue;
        setState(nb, nf);
        const nr = flood([bi]);
        const key = code(nb) + '|' + code(nf) + '|' + nr.min;
        if (!seen.has(key)) {
          seen.add(key);
          q.push({ b: nb, f: nf, r: nr.seen });
        }
      }
    }
  }
  return false;
}
