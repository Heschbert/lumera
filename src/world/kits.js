/**
 * Zeitwerkzeuge von Steinzeit, Antike, Seefahrt, Moderne und Zukunft: jede Regel als kleine reine
 * Zustandsmaschine. Spiel (`game/kits.js`), Bild (`render/kits.js`) und Löser (`tests/unit/helpers/kits.js`) benutzen
 * denselben Code. Eine Raumkarte `m` hat 9 Zeilen zu 13 Zeichen; Felder sind Zahlen (y · 13 + x).
 *
 * Ein Baukasten hat:
 *   chars   Zeichen → 'solid' | 'floor' | 'pit' (zusätzlich zu ROOM_CHARS)
 *   init(m) Anfangszustand (schlichtes Objekt) · done(m) Zustand eines gelösten Raums
 *   solid(m, s, i) steht dort gerade etwas im Weg? (nur für eigene Zeichen)
 *   act(m, s, i, d) Werkzeug benutzen: neuer Zustand oder null; `at` darin: Lio steht danach dort
 *   step(m, s, i) Lio betritt Feld i: neuer Zustand (oder derselbe)
 *   won(m, s) gelöst?
 */
const W = 13,
  H = 9;
export const VEC = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [1, 0],
];
export const cell = (m, i) => m[Math.floor(i / W)][i % W];
export const find = (m, cs) => {
  const o = [];
  for (let i = 0; i < W * H; i++) if (cs.includes(cell(m, i))) o.push(i);
  return o;
};
/** Nachbarfeld in Richtung d, oder -1 am Rand. */
export const next = (i, d) => {
  const x = (i % W) + VEC[d][0],
    y = Math.floor(i / W) + VEC[d][1];
  return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
};
const add = (a, v) => (a.includes(v) ? a : [...a, v].sort((x, y) => x - y));
const all = (a, b) => a.every((x) => b.includes(x));

// ---------- Steinzeit: Glutfackel ----------

/** So viele Felder weit brennt die Fackel, nachdem Lio ein Feuer verlassen hat (`glut` im Raum ändert es). */
export const GLUT = 12;
const fire = {
  chars: { f: 'solid', k: 'solid', e: 'solid', z: 'floor' },
  init: () => ({ fl: 0, lit: [], ice: [] }),
  done: (m) => ({ fl: 0, lit: find(m, 'k'), ice: find(m, 'e') }),
  solid: (m, s, i) => 'fk'.includes(cell(m, i)) || (cell(m, i) === 'e' && !s.ice.includes(i)),
  step(m, s, i, glut = GLUT) {
    const warm = [0, 1, 2, 3].some((d) => {
      const n = next(i, d);
      return n >= 0 && (cell(m, n) === 'f' || s.lit.includes(n));
    });
    const fl = warm ? glut : cell(m, i) === 'z' ? 0 : Math.max(0, s.fl - 1);
    return fl === s.fl ? s : { ...s, fl };
  },
  act(m, s, i, d) {
    const n = next(i, d);
    if (n < 0 || !s.fl) return null;
    if (cell(m, n) === 'k' && !s.lit.includes(n)) return { ...s, lit: add(s.lit, n), hit: n };
    if (cell(m, n) === 'e' && !s.ice.includes(n)) return { ...s, ice: add(s.ice, n), hit: n };
    return null;
  },
  won: (m, s) => all(find(m, 'k'), s.lit),
};

// ---------- Antike: Bronzespiegel ----------

const SRC = { v: 0, '^': 1, '<': 2, '>': 3 };
/** Richtungswechsel an einem Spiegel: '/' und '\\'. */
const TURN = { '/': [2, 3, 0, 1], '\\': [3, 2, 1, 0] };
const REACH = 7;
/** Spiegel auf Feld i, wie er gerade steht. */
export const mirrorAt = (m, s, i) => {
  const c = cell(m, i);
  if (c !== '/' && c !== '\\') return '';
  return s.flip.includes(i) ? (c === '/' ? '\\' : '/') : c;
};
/** Strahl von Feld i (ausschließlich) in Richtung d: Felder, Ende und getroffene Scheiben oder Schatten. */
export function ray(m, s, i, d) {
  const path = [];
  let hit = -1;
  for (let n = 0; n < 80; n++) {
    const j = next(i, d);
    if (j < 0) break;
    i = j;
    const c = cell(m, i),
      mi = mirrorAt(m, s, i);
    path.push(i);
    if (mi) {
      d = TURN[mi][d];
      continue;
    }
    if (c === 'T' || (c === 'G' && !s.open.includes(i))) hit = i;
    if ('#TSRB'.includes(c) || c in SRC || hit >= 0) break;
  }
  return { path, hit };
}
/** Alle Strahlen der Quellen. */
export const rays = (m, s) => find(m, 'v^<>').map((i) => ray(m, s, i, SRC[cell(m, i)]));
const latch = (m, s, h) =>
  h < 0 ? s : cell(m, h) === 'T' ? { ...s, lit: add(s.lit, h) } : { ...s, open: add(s.open, h) };
const shine = (m, s) => {
  for (let n = 0; n < 6; n++) {
    const before = s;
    for (const r of rays(m, s)) s = latch(m, s, r.hit);
    if (s.lit.length === before.lit.length && s.open.length === before.open.length) break;
  }
  return s;
};
const beam = {
  chars: {
    v: 'solid',
    '^': 'solid',
    '<': 'solid',
    '>': 'solid',
    '/': 'solid',
    '\\': 'solid',
    T: 'solid',
    G: 'solid',
  },
  init: (m) => shine(m, { flip: [], lit: [], open: [] }),
  done: (m) => ({ flip: [], lit: find(m, 'T'), open: find(m, 'G') }),
  solid: (m, s, i) => cell(m, i) !== 'G' || !s.open.includes(i),
  step: (m, s) => s,
  act(m, s, i, d) {
    // im Strahl: Lio lenkt ihn dorthin, wohin er schaut
    if (rays(m, s).some((r) => r.path.includes(i))) {
      const r = ray(m, s, i, d);
      return { ...shine(m, latch(m, s, r.hit)), shot: r.path };
    }
    // sonst: den nächsten Spiegel in Blickrichtung drehen
    for (let n = 0, j = next(i, d); n < REACH && j >= 0; n++, j = next(j, d)) {
      if (mirrorAt(m, s, j)) {
        const flip = s.flip.includes(j) ? s.flip.filter((x) => x !== j) : add(s.flip, j);
        return { ...shine(m, { ...s, flip }), turned: j };
      }
      const c = cell(m, j);
      if ('#STRB'.includes(c) || c in SRC || (c === 'G' && !s.open.includes(j))) break;
    }
    return null;
  },
  won: (m, s) => all(find(m, 'T'), s.lit),
};

// ---------- Seefahrt: Sturmhorn ----------

const isSea = (c) => 'wLD@'.includes(c);
const horn = {
  chars: { w: 'solid', L: 'solid', D: 'solid', '@': 'solid', o: 'solid' },
  /** `b`: Feld je Laternenboot, vertäut als negatives Feld (−1 − Feld). */
  init: (m) => ({ b: find(m, 'L') }),
  done: (m) => ({ b: find(m, 'D').map((i) => -1 - i) }),
  solid: () => true,
  step: (m, s) => s,
  act(m, s, i, d) {
    const b = [...s.b],
      home = find(m, 'L'),
      [dx, dy] = VEC[d];
    // die vordersten Boote zuerst
    const key = (j) => (b[j] % W) * dx + Math.floor(b[j] / W) * dy;
    const order = b
      .map((_, j) => j)
      .filter((j) => b[j] >= 0)
      .sort((p, q) => key(q) - key(p));
    const sunk = [];
    for (const j of order)
      for (;;) {
        const n = next(b[j], d);
        if (n < 0 || !isSea(cell(m, n)) || b.includes(n) || b.includes(-1 - n)) break;
        b[j] = n;
        if (cell(m, n) === 'D') {
          b[j] = -1 - n;
          break;
        }
        if (cell(m, n) === '@') {
          sunk.push(j);
          b[j] = -999;
          break;
        }
      }
    // Strudel: zurück an den Anfang, sobald der Platz frei ist
    for (const j of sunk)
      b[j] = home.find((h) => h === home[j] && !b.includes(h)) ?? home.find((h) => !b.includes(h));
    return b.join() === s.b.join() ? null : { b, from: s.b, sunk };
  },
  won: (m, s) => find(m, 'D').every((i) => s.b.includes(-1 - i)),
};

// ---------- Moderne: Hologramm ----------

const holo = {
  chars: { a: 'floor', b: 'floor', c: 'floor', A: 'solid', B: 'solid', C: 'solid', m: 'floor' },
  init: () => ({ h: -1, on: [] }),
  done: (m) => ({ h: -1, on: find(m, 'm') }),
  /** `lio`: Feld, auf dem Lio steht (seine Platte hält die Wand nur, solange er darauf steht). */
  solid(m, s, i, lio = -1) {
    const c = cell(m, i);
    if (!'ABC'.includes(c)) return false;
    if (s.on.length && all(find(m, 'm'), s.on)) return false;
    const p = c.toLowerCase();
    return !((s.h >= 0 && cell(m, s.h) === p) || (lio >= 0 && cell(m, lio) === p));
  },
  step: (m, s, i) => (cell(m, i) === 'm' && !s.on.includes(i) ? { ...s, on: add(s.on, i) } : s),
  act(m, s, i) {
    if ('ABC'.includes(cell(m, i))) return null;
    if (s.h < 0) return { ...s, h: i };
    const dx = Math.abs((s.h % W) - (i % W)),
      dy = Math.abs(Math.floor(s.h / W) - Math.floor(i / W));
    if (dx <= 1 && dy <= 1) return { ...s, h: -1 };
    return holo.step(m, { ...s, h: i, at: s.h }, s.h);
  },
  won: (m, s) => all(find(m, 'm'), s.on),
};

// ---------- Zukunft: Schwebegurt ----------

const grav = {
  chars: { '+': 'floor', '*': 'floor', O: 'pit' },
  init: () => ({ got: [] }),
  done: (m) => ({ got: find(m, '*') }),
  solid: () => false,
  step: (m, s, i) => (cell(m, i) === '*' && !s.got.includes(i) ? { ...s, got: add(s.got, i) } : s),
  act(m, s, i, d) {
    let at = i,
      t = s;
    for (;;) {
      const n = next(at, d);
      if (n < 0 || '#STR'.includes(cell(m, n))) break;
      at = n;
      t = grav.step(m, t, at);
      if (cell(m, at) === '+') break;
    }
    // über dem Abgrund gibt es keinen Halt: Der Gurt zieht Lio zurück
    if (at === i || cell(m, at) === 'O') return null;
    return { got: t.got, at };
  },
  won: (m, s) => all(find(m, '*'), s.got),
};

// ---------- Rohre und Leitungen (Industrie mit dem Dampfstoß, Elektrizität mit dem Magneten) ----------

/** Offene Seiten je Drehung 0 (0 unten, 1 oben, 2 links, 3 rechts); eine Drehung geht im Uhrzeigersinn. */
const CW = [2, 3, 1, 0],
  BACK = [1, 0, 3, 2];
const BEND = [1, 3],
  LONG = [0, 1],
  TEE = [0, 1, 3];
const TURNS = '0123456789';
const shapeOf = (c) => (+c < 4 ? [BEND, +c] : +c < 6 ? [LONG, +c - 4] : [TEE, +c - 6]);
/** Offene Seiten des Rohrs auf Feld i. `|` und `-` liegen fest im Boden. */
export function sides(m, s, i) {
  const c = cell(m, i);
  if (c === 'Q' || c === 'Z' || c === 'X') return [0, 1, 2, 3];
  if (c === '|') return [0, 1];
  if (c === '-') return [2, 3];
  if (c === '+') return [0, 1, 2, 3];
  if (!TURNS.includes(c)) return [];
  const [base, r0] = shapeOf(c);
  let o = base;
  for (let n = (r0 + (s.rot[i] || 0)) % 4; n > 0; n--) o = o.map((d) => CW[d]);
  return o;
}
/** Alle Felder, die unter Druck (Strom) stehen, und die offenen Enden: [Feld, Seite]. */
export function flow(m, s) {
  const wet = new Set(find(m, 'Q')),
    todo = [...wet],
    leaks = [];
  while (todo.length) {
    const i = todo.pop();
    if ('ZX'.includes(cell(m, i))) continue;
    for (const d of sides(m, s, i)) {
      const n = next(i, d);
      if (n >= 0 && sides(m, s, n).includes(BACK[d])) {
        if (!wet.has(n)) (wet.add(n), todo.push(n));
      } else if (cell(m, i) !== 'Q') leaks.push([i, d]);
    }
  }
  return { wet, leaks };
}
const litPipes = (m, s) => {
  const { wet } = flow(m, s);
  return {
    ...s,
    lit: find(m, 'Z').filter((i) => wet.has(i)),
    bad: find(m, 'X').filter((i) => wet.has(i)),
  };
};
/** Gelöste Stellung (für Felder, die Lio schon geschafft hat): alle Drehungen durchgehen, je Karte einmal. */
const DONE = new Map();
function solvedPipes(m) {
  const id = m.join('');
  if (DONE.has(id)) return DONE.get(id);
  const at = find(m, TURNS),
    mod = at.map((i) => ('45'.includes(cell(m, i)) ? 2 : 4)),
    n = mod.reduce((a, b) => a * b, 1);
  let s = litPipes(m, { rot: {} });
  for (let k = 0; k < n && !pipes.won(m, s); k++) {
    const rot = {};
    let q = k;
    at.forEach((i, j) => {
      if (q % mod[j]) rot[i] = q % mod[j];
      q = Math.floor(q / mod[j]);
    });
    s = litPipes(m, { rot });
  }
  DONE.set(id, s);
  return s;
}
const pipes = {
  chars: Object.fromEntries(
    [...TURNS, 'Q', 'Z', 'X'].map((c) => [c, 'solid']).concat([...'|-+'].map((c) => [c, 'floor'])),
  ),
  init: (m) => litPipes(m, { rot: {} }),
  done: (m) => solvedPipes(m),
  solid: () => true,
  step: (m, s) => s,
  act(m, s, i, d) {
    const n = next(i, d);
    if (n < 0 || !TURNS.includes(cell(m, n))) return null;
    const mod = '45'.includes(cell(m, n)) ? 2 : 4,
      rot = { ...s.rot, [n]: ((s.rot[n] || 0) + 1) % mod };
    if (!rot[n]) delete rot[n];
    return { ...litPipes(m, { rot }), turned: n };
  },
  won: (m, s) => all(find(m, 'Z'), s.lit) && !s.bad.length,
};

export const KITS = { fire, beam, horn, holo, grav, pipes };
/** Was im Raum schon geschafft ist (Felder): brennende Feuer, Scheiben, vertäute Boote, Terminale, Zellen. */
export const marks = (id, s) =>
  id === 'horn'
    ? s.b.filter((v) => v < 0 && v > -900).map((v) => -1 - v)
    : { fire: s.lit, beam: s.lit, holo: s.on, grav: s.got, pipes: s.lit }[id];
/** Alle Ziele eines Raums. */
export const goals = (id, m) =>
  find(m, { fire: 'k', beam: 'T', horn: 'D', holo: 'm', grav: '*', pipes: 'Z' }[id]);
/** So viele Züge erlaubt der Meisterstern: kürzester Weg (`par`) plus ein Viertel. */
export const starAt = (par) => par + Math.max(1, Math.round(par / 4));
/** Zustand ohne die flüchtigen Angaben für das Bild. */
export const plain = ({ at: _a, hit: _h, shot: _s, turned: _t, from: _f, sunk: _k, ...s }) => s;

/**
 * Lässt sich der Raum von hier aus noch lösen? Nur für Boote und Schwebegurt, dort kann man sich verfahren.
 * `i`: Lios Feld (−1 in der Tür: gilt als lösbar). Bricht bei `cap` Zuständen mit „ja“ ab.
 */
export function solvable(id, m, s0, i0, cap = 2500) {
  if ((id !== 'horn' && id !== 'grav') || i0 < 0) return true;
  const K = KITS[id],
    walk = (s, i) => {
      const c = cell(m, i);
      if (c in K.chars)
        return K.chars[c] !== 'pit' && !(K.chars[c] === 'solid' && K.solid(m, s, i, i));
      return '.%$_'.includes(c);
    };
  const region = (s, i) => {
    if (id === 'horn') return [s, [i]]; // Der Stoß wirkt von überall gleich
    const seen = new Set([i]),
      st = [i];
    s = K.step(m, s, i);
    while (st.length) {
      const j = st.pop();
      for (let d = 0; d < 4; d++) {
        const n = next(j, d);
        if (n < 0 || seen.has(n) || !walk(s, n)) continue;
        seen.add(n);
        st.push(n);
        s = K.step(m, s, n);
      }
    }
    return [s, [...seen]];
  };
  const seen = new Set(),
    todo = [region(plain(s0), i0)];
  while (todo.length) {
    const [s, r] = todo.pop();
    if (K.won(m, s)) return true;
    const key = JSON.stringify(s) + Math.min(...r);
    if (seen.has(key)) continue;
    seen.add(key);
    if (seen.size > cap) return true;
    for (const i of r)
      for (let d = 0; d < 4; d++) {
        const t = K.act(m, s, i, d);
        if (t) todo.push(region(plain(t), t.at ?? i));
      }
  }
  return false;
}
