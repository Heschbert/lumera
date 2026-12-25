/**
 * Denkrätsel an den Fundorten vor den Toren (#129): reine Regeln ohne Bild und Ton. Jede Art hat
 * `init(r)`, `act(r, s, …)` (neuer Zustand oder null), `won(r, s)` und `tip(r, s)` (ein sicherer Schritt zur Lösung).
 * Gezeichnet und bedient werden sie in `ui/games/riddle.js`, angeschlossen in `game/riddles.js`.
 */

/** Kürzester Weg zum Ziel (Breitensuche); liefert die Zustände dorthin oder null. */
export function solve(r, s = KINDS[r.kind].init(r)) {
  const K = KINDS[r.kind],
    seen = new Set([JSON.stringify(s)]);
  let layer = [{ s, path: [] }];
  while (layer.length) {
    const nx = [];
    for (const q of layer) {
      if (K.won(r, q.s)) return q.path;
      for (const m of K.moves(r, q.s)) {
        const t = K.act(r, q.s, ...m),
          k = t && JSON.stringify(t);
        if (!t || seen.has(k)) continue;
        seen.add(k);
        nx.push({ s: t, path: [...q.path, t] });
      }
    }
    layer = nx;
  }
  return null;
}
const search = (r, s) => solve(r, s)?.[0] || null;
const range = (n) => [...Array(n).keys()];
const swap = (a, i, j) => a.map((v, k) => (k === i ? a[j] : k === j ? a[i] : v));

/** Schneiden sich zwei Seile, die keinen Knoten gemeinsam haben? */
function crosses(p, [a, b], [c, d]) {
  if (a === c || a === d || b === c || b === d) return false;
  const o = (i, j, k) =>
    Math.sign(
      (p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) - (p[j][1] - p[i][1]) * (p[k][0] - p[i][0]),
    );
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
/** Seile, die noch über einem anderen liegen. */
export const tangled = (r, p) =>
  r.edges.map((e, i) => r.edges.some((f, j) => i !== j && crosses(p, e, f)));

/** Drei Runden aus dem Vorrat; `n` bestimmt die Auswahl. */
const threeOf = (r, n) => range(3).map((i) => (n * 2 + i * (1 + (n % 2))) % r.rounds.length);

export const KINDS = {
  /** Steine kippen: jeder kippt seine Nachbarn mit. Ziel: alle stehen. */
  lights: {
    init: (r) => [...r.start],
    moves: () => range(9).map((i) => [i]),
    act: (r, s, i) =>
      s.map((v, k) => {
        const dx = Math.abs((k % 3) - (i % 3)),
          dy = Math.abs(Math.floor(k / 3) - Math.floor(i / 3));
        return dx + dy < 2 ? 1 - v : v;
      }),
    won: (r, s) => s.every(Boolean),
    tip: search,
  },
  /** Verkeilte Stämme (6×6): Stamm 0 muss rechts hinaus. `r.logs`: [x, y, Länge, 'h'|'v'], Zustand: Lage je Stamm. */
  logs: {
    init: (r) => r.logs.map(([x, y, , d]) => (d === 'h' ? x : y)),
    moves: (r) =>
      r.logs.flatMap((_, i) => [
        [i, 1],
        [i, -1],
      ]),
    act(r, s, i, d) {
      const cells = (k, p) => {
        const [x, y, n, dir] = r.logs[k];
        return range(n).map((j) => (dir === 'h' ? y * 6 + p + j : (p + j) * 6 + x));
      };
      const p = s[i] + d;
      if (p < 0 || p + r.logs[i][2] > 6) return null;
      const mine = cells(i, p);
      if (s.some((q, k) => k !== i && cells(k, q).some((c) => mine.includes(c)))) return null;
      return s.map((q, k) => (k === i ? p : q));
    },
    won: (r, s) => s[0] + r.logs[0][2] === 6,
    tip: search,
  },
  /** Ringe mit `n` Rasten; `link[i]` = wie weit jeder Ring mitläuft, wenn Ring i eine Raste weiterdreht. */
  rings: {
    init: (r) => [...r.start],
    moves: (r) =>
      r.link.flatMap((_, i) => [
        [i, 1],
        [i, -1],
      ]),
    act: (r, s, i, d) => s.map((v, k) => (v + d * r.link[i][k] + r.n * 2) % r.n),
    won: (r, s) => s.every((v) => v === 0),
    tip: search,
  },
  /** Umschütten zwischen Gefäßen; Ziel: genau `goal` in irgendeinem. */
  pour: {
    init: (r) => [...r.start],
    moves: (r) => r.caps.flatMap((_, a) => r.caps.map((_, b) => [a, b])),
    act(r, s, a, b) {
      const n = Math.min(s[a], r.caps[b] - s[b]);
      return a === b || !n ? null : s.map((v, k) => (k === a ? v - n : k === b ? v + n : v));
    },
    won: (r, s) => s.includes(r.goal),
    tip: search,
  },
  /** Seile entwirren: Knoten ziehen, bis sich keine zwei Seile kreuzen. */
  knots: {
    init: (r) => r.start.map((p) => [...p]),
    act: (r, s, i, x, y) => s.map((p, k) => (k === i ? [x, y] : p)),
    won: (r, s) => !tangled(r, s).includes(true),
    tip(r, s) {
      const i = s.findIndex((p, k) => p[0] !== r.sol[k][0] || p[1] !== r.sol[k][1]);
      return i < 0 ? null : KINDS.knots.act(r, s, i, ...r.sol[i]);
    },
  },
  /** Zerrissenes Blatt: Schnipsel tauschen (a ≠ b) oder drehen (a = b). `at[Feld]` = Schnipsel, `rot[Feld]` = Vierteldrehungen. */
  torn: {
    init: (r) => ({ at: [...r.at], rot: [...r.rot] }),
    act: (r, s, a, b) =>
      a === b
        ? { at: s.at, rot: s.rot.map((v, k) => (k === a ? (v + 1) % 4 : v)) }
        : { at: swap(s.at, a, b), rot: swap(s.rot, a, b) },
    won: (r, s) => s.at.every((v, k) => v === k && !s.rot[k]),
    tip(r, s) {
      const k = s.at.findIndex((v, i) => v !== i || s.rot[i]);
      if (k < 0) return null;
      const t = KINDS.torn.act(r, s, k, s.at.indexOf(k));
      const u = s.at[k] === k ? s : t;
      return { at: u.at, rot: u.rot.map((v, i) => (i === k ? 0 : v)) };
    },
  },
  /** Reihenfolge erschließen: `clues` = [Text, Prüfung(Platz je Ding)], Zustand: Ding je Platz. */
  order: {
    init: (r) => [...r.start],
    act: (r, s, a, b) => swap(s, a, b),
    wrong: (r, s) => r.clues.filter(([, ok]) => !ok(r.items.map((_, i) => s.indexOf(i)))).length,
    won: (r, s) => !KINDS.order.wrong(r, s),
    tip(r, s) {
      const k = s.findIndex((v, i) => v !== r.sol[i]);
      return k < 0 ? null : swap(s, k, s.indexOf(r.sol[k]));
    },
  },
  /** Buchstabenräder: `wheels` = Buchstaben je Rad, Ziel ist `word`. */
  word: {
    init: (r) => r.wheels.map(() => 0),
    act: (r, s, i, d) =>
      s.map((v, k) => (k === i ? (v + d + r.wheels[i].length) % r.wheels[i].length : v)),
    won: (r, s) => s.every((v, i) => r.wheels[i][v] === r.word[i]),
    tip(r, s) {
      const k = s.findIndex((v, i) => r.wheels[i][v] !== r.word[i]);
      return k < 0 ? null : s.map((v, i) => (i === k ? r.wheels[i].indexOf(r.word[i]) : v));
    },
  },
  /**
   * Waage: Eines von neun Bündeln ist leichter. Es steht nicht vorher fest: Die Waage zeigt immer das, was am meisten
   * offenlässt. Raten hilft also nie, sauberes Denken immer. `side`: 0 Boden, 1 links, 2 rechts.
   */
  scale: {
    init: () => ({ cand: range(9), side: Array(9).fill(0), hist: [], won: 0 }),
    place: (s, i) => ({ ...s, side: s.side.map((v, k) => (k === i ? (v + 1) % 3 : v)) }),
    act(r, s) {
      const on = (n) => range(9).filter((i) => s.side[i] === n),
        l = on(1),
        rr = on(2);
      if (!l.length || l.length !== rr.length || s.hist.length >= r.tries) return null;
      const parts = [on(0), l, rr].map((g) => g.filter((i) => s.cand.includes(i)));
      const out = [0, 1, 2].reduce((a, b) => (parts[b].length > parts[a].length ? b : a));
      return {
        ...s,
        cand: parts[out],
        side: Array(9).fill(0),
        hist: [...s.hist, { l, r: rr, out }],
      };
    },
    /** Ein Bündel nehmen: nur richtig, wenn es das einzig mögliche ist. */
    take: (s, i) => (s.cand.length === 1 && s.cand[0] === i ? { ...s, won: 1 } : null),
    won: (r, s) => !!s.won,
    tip(r, s) {
      if (s.cand.length === 1) return { ...s, won: 1 };
      const n = Math.ceil(s.cand.length / 3);
      if ((r.tries - s.hist.length - 1 ? 9 : 3) < s.cand.length) return KINDS.scale.init(r);
      const side = range(9).map((i) => {
        const k = s.cand.indexOf(i);
        return k < 0 ? 0 : k < n ? 1 : k < 2 * n ? 2 : 0;
      });
      return KINDS.scale.act(r, { ...s, side });
    },
  },
  /** Drei Schatullen, `truth` Inschriften sind wahr. `rounds`: [truth, [Text, wo die Aussage stimmt] × 3]. */
  lies: {
    init: (r, n = 0) => ({ ids: threeOf(r, n), n, round: 0 }),
    /** Schatulle öffnen: richtig → nächste Runde, falsch → drei neue Runden. */
    act: (r, s, i) =>
      'BTH'[i] === KINDS.lies.where(r.rounds[s.ids[s.round]])
        ? { ...s, round: s.round + 1 }
        : KINDS.lies.init(r, s.n + 1),
    /** Wo die Rolle liegt, wenn genau `truth` Inschriften stimmen (eindeutig, sonst ''). */
    where: ([truth, ...c]) => {
      const w = [...'BTH'].filter((x) => c.filter(([, at]) => at.includes(x)).length === truth);
      return w.length === 1 ? w[0] : '';
    },
    won: (r, s) => s.round >= 3,
    tip: (r, s) => (s.round >= 3 ? null : { ...s, round: s.round + 1 }),
  },
};
