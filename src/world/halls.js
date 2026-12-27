/**
 * Große Räume, die sich beim Spielen verändern: Hallen über zwei Rasterfelder (`span`/`of`, siehe game/rooms.js) mit
 * 28 × 9 Feldern innen. Jede Halle ist eine reine Zustandsmaschine; das Spiel (`game/hall.js`), das Bild
 * (`render/halls.js`) und der Löser (`tests/unit/halls.test.js`) benutzen dieselben Regeln.
 *
 *   k, east    Raumschlüssel (Westhälfte, Osthälfte) · done  Raum, dessen Rätseltür beim Lösen aufgeht
 *   m          9 Zeilen zu 28 Zeichen
 *   init()     Anfangszustand (schlichtes Objekt)
 *   tile(c, st, i)  '.' Boden · '#' fest · '~' Abgrund oder Wasser
 *   use(c, st, i)   Lio benutzt ein Zeichen vor sich (A oder das Zeitwerkzeug `tool`): neuer Zustand oder null
 *   step(c, st, i)  Lio betritt ein Feld: neuer Zustand oder derselbe
 *   beat, next(st)  Takt in Sekunden: Der Raum verändert sich von selbst, `WARN` Sekunden vorher angekündigt
 *   self(st, i)     das Werkzeug wirkt dort, wo Lio steht (Hologramm); sig(st) fasst gleichwertige Zustände zusammen
 *   carry(st, neu, i)  wohin ein Feld fährt, auf dem Lio steht, wenn der Takt schlägt (Plattformen)
 *   won(st)
 */
export const HW = 28,
  HH = 9;
export const WARN = 1.3;
export const at = (H, i) => H.m[Math.floor(i / HW)][i % HW];
export const findIn = (H, cs) => {
  const o = [];
  for (let i = 0; i < HW * HH; i++) if (cs.includes(at(H, i))) o.push(i);
  return o;
};
const flip = (a, v) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v].sort());
const add = (a, v) => (a.includes(v) ? a : [...a, v].sort());

/** Richtungen der Schwerkraft: unten, links, oben, rechts. */
const DOWN = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];
/** Nachbarfeld in Richtung g, oder -1. */
const beside = (i, g) => {
  const x = (i % HW) + DOWN[g][0],
    y = Math.floor(i / HW) + DOWN[g][1];
  return x < 0 || y < 0 || x >= HW || y >= HH ? -1 : y * HW + x;
};

export const HALLS = {
  /**
   * Herzkammer (Moostempel): Lio trägt Farbe. Blüten (y Gelb, b Blau) geben ihm ihre, beide zusammen sind Grün; der
   * graue Quell (w) wäscht ihn ab. Wurzeln weichen genau der Farbe, die er trägt (Y, B, G). Das graue Herz (H) braucht Grün.
   */
  moss: {
    k: '1,1',
    east: '2,1',
    done: '1,1',
    m: [
      '.........#........#.ZZZ.....',
      '.........Y..H.....B.....b...',
      '.........Y.....y..B.......w.',
      '.........#........#.........',
      '.........####YY########GG###',
      '.........#........#.........',
      '...y.....Y........Y.........',
      '.........Y........Y......b..',
      '.........#........#.........',
    ],
    init: () => ({ c: '', done: 0 }),
    tile(c, st) {
      if ('#ybwH'.includes(c)) return '#';
      if (st.done || c === '.') return '.';
      return { Y: 'y', B: 'b', G: 'by' }[c] === st.c ? '.' : '#';
    },
    use(c, st) {
      if (st.done) return null;
      if (c === 'H') return st.c === 'by' ? { c: '', done: 1 } : null;
      if (c === 'w') return st.c ? { ...st, c: '' } : null;
      return 'yb'.includes(c) && !st.c.includes(c)
        ? { ...st, c: [...st.c, c].sort().join('') }
        : null;
    },
    end: () => ({ c: '', done: 1 }),
    won: (st) => !!st.done,
  },
  /**
   * Eishöhle (Steinzeit): Vier Feuerschalen. Brennt eine, schmilzt ihre Eiswand (Großbuchstabe) und ihr dünnes Eis am
   * Boden bricht (Ziffer). Noch einmal: Lio löscht sie mit Schnee, und alles friert wieder zu. Brennen alle vier,
   * schmilzt das Tor zum Bären (D).
   */
  mammoth: {
    k: '0,2',
    east: '1,2',
    done: '0,2',
    tool: 'fire',
    m: [
      '....#.......#......#........',
      '....#.......#..b...B.a......',
      '....#DDD....C......#........',
      '######......#......#11111111',
      '.W....#..W..A......#........',
      '......#33333#......#........',
      '333333#..4..#......C........',
      '......#..4d.#..W...#.....c..',
      '......E..4..#......#...W....',
    ],
    init: () => ({ lit: [] }),
    tile(c, st) {
      if ('ABCE'.includes(c)) return st.lit.includes(c === 'E' ? 'd' : c.toLowerCase()) ? '.' : '#';
      if ('1234'.includes(c)) return st.lit.includes('abcd'[c - 1]) ? '~' : '.';
      if (c === 'D') return st.lit.length === 4 ? '.' : '#';
      // Wölfe im Eis: Beim dritten Feuer tauen sie auf
      if (c === 'W') return st.lit.length > 2 ? '.' : '#';
      return '#abcd'.includes(c) ? '#' : '.';
    },
    use: (c, st) => ('abcd'.includes(c) && st.lit.length < 4 ? { lit: flip(st.lit, c) } : null),
    end: () => ({ lit: ['a', 'b', 'c', 'd'] }),
    won: (st) => st.lit.length === 4,
  },
  /**
   * Tempelsaal (Antike): Vier Sonnenstände. Eine Wand (A–D) ist offen und eine Lichtbrücke (0–3) trägt nur, solange die
   * Sonne in ihrer Farbe steht. Die Sonnenuhren S drehen sie weiter, R dreht sie zurück. Auf x, y und z liegen Siegel:
   * betreten genügt. Mit dem dritten steht die Sonne im Mittag, und nichts wirft mehr Schatten.
   */
  labyr: {
    k: '0,4',
    east: '1,4',
    done: '0,4',
    tool: 'beam',
    m: [
      '...~~~...#........#.........',
      '.x.333...A......R.#.........',
      '...222...A........A.........',
      '...~~~.S.#........A.........',
      '###BBB#######BBB#######DDDZZ',
      '...~~~...#........#....~~~..',
      '...333...D........#....333..',
      '...222.z.D.S....y.D....000..',
      '...~~~...#........D....~~~..',
    ],
    init: () => ({ sun: 0, lit: [] }),
    tile(c, st) {
      if ('#SR'.includes(c)) return '#';
      if (st.lit.length === 3) return '.';
      if (c === 'Z') return '#';
      if (c === '~') return '~';
      if ('ABCD'.includes(c)) return 'ABCD'[st.sun] === c ? '.' : '#';
      if ('0123'.includes(c)) return +c === st.sun ? '.' : '~';
      return '.';
    },
    use: (c, st) =>
      c === 'S' || c === 'R' ? { ...st, sun: (st.sun + (c === 'S' ? 1 : 3)) % 4 } : null,
    step: (c, st) => ('xyz'.includes(c) ? { ...st, lit: add(st.lit, c) } : st),
    end: () => ({ sun: 0, lit: ['x', 'y', 'z'] }),
    won: (st) => st.lit.length === 3,
  },
  /**
   * Presswerk (Industrie): Drei Pressen (A, B, C) heben und senken sich im Takt; ihr Gegenstück (a, b, c) steht immer
   * umgekehrt. Ein Dampfstoß auf das Rad P, Q oder R verriegelt die Presse seiner Farbe so, wie sie gerade steht, der
   * nächste löst sie wieder. Drei Druckventile (x, y, z) öffnen, dann halten alle Pressen an, und das Tor (Z) fährt auf.
   */
  mine: {
    k: '0,3',
    east: '1,3',
    done: '0,3',
    tool: 'jet',
    beat: 3.4,
    m: [
      '.......##.....#......##.....',
      '.x.....Bb.....##.....Cb.....',
      '.......Bb.....bA.....Cb.....',
      '.......##.....bA...P.##.....',
      '##AA######AA#####BB#####CCZZ',
      '.......#......#......#......',
      '.......C......#......B......',
      '.Q...z.C......#.y..R.B......',
      '.......#......#......#......',
    ],
    init: () => ({ ph: 0, lk: ['', '', ''], lit: [] }),
    tile(c, st) {
      if ('#PQRxyz'.includes(c)) return '#';
      if (st.lit.length === 3) return '.';
      if (c === 'Z') return '#';
      const k = 'ABCabc'.indexOf(c);
      if (k < 0) return '.';
      const g = k % 3,
        now = st.lk[g] === '' ? st.ph : st.lk[g];
      return now === (k < 3 ? 0 : 1) ? '.' : '#';
    },
    use(c, st) {
      const k = 'PQR'.indexOf(c);
      if (k >= 0) return { ...st, lk: st.lk.map((v, i) => (i !== k ? v : v === '' ? st.ph : '')) };
      return 'xyz'.includes(c) && !st.lit.includes(c) ? { ...st, lit: add(st.lit, c) } : null;
    },
    next: (st) => ({ ...st, ph: 1 - st.ph }),
    end: () => ({ ph: 0, lk: ['', '', ''], lit: ['x', 'y', 'z'] }),
    won: (st) => st.lit.length === 3,
  },
  /**
   * Generatorhalle (Elektrizität): Zwei Lichtinseln (3 × 3 Felder) wandern im Takt über den Abgrund, jede auf ihrem Weg
   * (`rails`, Blöcke eines 9 × 3-Rasters), und nehmen Lio mit. Der Magnet hält eine Insel an ihrem Schalter an (S, T) oder
   * lässt sie weiterfahren. Drei Sicherungen (x, y, z) ziehen, dann geht das Licht überall an.
   */
  plant: {
    k: '0,3',
    east: '1,3',
    done: '0,3',
    tool: 'magnet',
    beat: 1.1,
    rails: [
      [4, 3, 12, 11, 12, 3],
      [22, 13, 14, 5, 6, 5, 14, 13],
    ],
    m: [
      '~~~~~~...~~~~~~~~~~~~......#',
      '~~~~~~...~~~~~~~~~~~~.z....#',
      '~~~~~~...~~~~~~~~~~~~......#',
      '......~~~~~~~~~~~~~~~~~~...#',
      '.S..y.~~~~~~~~~~~~~~~~~~...Z',
      '......~~~~~~~~~~~~~~~~~~...#',
      '~~~...~~~~~~~~~...~~~~~~~~~#',
      '~~~.T.~~~~~~~~~.x.~~~~~~~~~#',
      '~~~...~~~~~~~~~...~~~~~~~~~#',
    ],
    init: () => ({ p: [0, 0], on: [1, 1], lit: [] }),
    /** Insel auf diesem Feld, oder -1. */
    raft(st, i) {
      const b = Math.floor(Math.floor(i / HW) / 3) * 9 + Math.floor((i % HW) / 3);
      return i % HW > 26 ? -1 : this.rails.findIndex((r, k) => r[st.p[k]] === b);
    },
    tile(c, st, i) {
      if ('#STxyz'.includes(c)) return '#';
      if (st.lit.length === 3) return '.';
      if (c === 'Z') return '#';
      return c === '~' && this.raft(st, i) < 0 ? '~' : '.';
    },
    use(c, st) {
      const k = 'ST'.indexOf(c);
      if (k >= 0) return { ...st, on: st.on.map((v, i) => (i === k ? 1 - v : v)) };
      return 'xyz'.includes(c) && !st.lit.includes(c) ? { ...st, lit: add(st.lit, c) } : null;
    },
    next(st) {
      return { ...st, p: st.p.map((v, k) => (st.on[k] ? (v + 1) % this.rails[k].length : v)) };
    },
    carry(st, to, i) {
      const k = this.raft(st, i);
      if (k < 0 || st.p[k] === to.p[k]) return i;
      const a = this.rails[k][st.p[k]],
        b = this.rails[k][to.p[k]];
      return i + ((b % 9) - (a % 9)) * 3 + (Math.floor(b / 9) - Math.floor(a / 9)) * 3 * HW;
    },
    end: () => ({ p: [0, 0], on: [0, 0], lit: ['x', 'y', 'z'] }),
    won: (st) => st.lit.length === 3,
  },
  /**
   * Sendesaal (Moderne): Zwei Bilder wechseln sich im Takt ab. Im ersten ist A offen, im zweiten a. Das Hologramm hält das
   * Bild in seinem Umkreis (zwei Felder) so fest, wie es beim Aufstellen war; noch einmal B holt es von überall zurück.
   * Drei Sender (x, y, z) betreten, dann steht das Bild.
   */
  tv: {
    k: '0,5',
    east: '1,5',
    done: '0,5',
    tool: 'holo',
    beat: 2.2,
    m: [
      '.......##.....#......#......',
      '.......aA...x.##.....A......',
      '.......aA.....Aa.....A......',
      '.#AA#..##.....Aa.....#......',
      '##aa#############aa#######ZZ',
      '.......##.....#......#......',
      '.......aA.....#......#......',
      '.......aAy....#.z....#......',
      '.......##.....#......#......',
    ],
    init: () => ({ ch: 0, h: -1, hc: 0, lit: [] }),
    /** Hält das Hologramm das Bild auf Feld i fest? */
    held: (st, i) =>
      st.h >= 0 &&
      Math.abs((st.h % HW) - (i % HW)) <= 2 &&
      Math.abs(Math.floor(st.h / HW) - Math.floor(i / HW)) <= 2,
    tile(c, st, i) {
      if (c === '#') return '#';
      if (st.lit.length === 3) return '.';
      if (c === 'Z') return '#';
      if (c !== 'A' && c !== 'a') return '.';
      return (this.held(st, i) ? st.hc : st.ch) === (c === 'A' ? 0 : 1) ? '.' : '#';
    },
    /** Werkzeug am eigenen Platz: aufstellen oder zurückholen. */
    self: (st, i, ch = st.ch) =>
      st.lit.length === 3 ? null : st.h >= 0 ? { ...st, h: -1, hc: 0 } : { ...st, h: i, hc: ch },
    /** Was am Zustand zählt: welche Wände gerade festgehalten werden (für den Löser). */
    sig(st) {
      const hold = st.h < 0 ? [] : findIn(this, 'Aa').filter((i) => this.held(st, i));
      return JSON.stringify([st.ch, hold.length ? st.hc : 0, hold, st.h >= 0, st.lit]);
    },
    step: (c, st) => ('xyz'.includes(c) ? { ...st, lit: add(st.lit, c) } : st),
    next: (st) => ({ ...st, ch: 1 - st.ch }),
    end: () => ({ ch: 0, h: -1, hc: 0, lit: ['x', 'y', 'z'] }),
    won: (st) => st.lit.length === 3,
  },
  /**
   * Reaktorkammer (Zukunft): Die Schwerkraft zeigt in eine von vier Richtungen (`g`: unten, links, oben, rechts). Schalter S
   * dreht sie im Uhrzeigersinn, R zurück. Die Kerne (`k`, Start K) rutschen, bis etwas sie aufhält, und rasten in D ein;
   * Lio rutscht mit (`carry`). Sitzen beide Kerne, steht der Reaktor.
   */
  reactor: {
    k: '2,3',
    east: '3,3',
    done: '2,3',
    tool: 'grav',
    m: [
      '................#...##......',
      '.......#..S..#..............',
      '.......#.#...D...#..........',
      '.......#....S....#.....#...#',
      '.......#..........##.....#..',
      '...#............KK.........#',
      '.....#R.#.........#...#..#..',
      '.D............#.#.##........',
      '..........##.......#........',
    ],
    init() {
      return { g: 0, k: findIn(this, 'K') };
    },
    tile: (c, st, i) => ('#SR'.includes(c) || st.k.includes(i) ? '#' : '.'),
    use(c, st) {
      if ((c !== 'S' && c !== 'R') || this.won(st)) return null;
      const g = (st.g + (c === 'S' ? 1 : 3)) % 4;
      return { g, k: this.slide(st, g) };
    },
    /** Kerne in Richtung `g` rutschen lassen, die vordersten zuerst. */
    slide(st, g) {
      const k = [...st.k],
        [dx, dy] = DOWN[g],
        key = (j) => (k[j] % HW) * dx + Math.floor(k[j] / HW) * dy;
      for (const j of k.map((_, n) => n).sort((a, b) => key(b) - key(a))) {
        while (at(this, k[j]) !== 'D') {
          const n = beside(k[j], g);
          if (n < 0 || '#SR'.includes(at(this, n)) || k.includes(n)) break;
          k[j] = n;
        }
      }
      return k;
    },
    carry(st, to, i) {
      if (st.g === to.g) return i;
      const open = (n) => n >= 0 && this.tile(at(this, n), to, n) === '.';
      // Kommt ein Kern dort zu liegen, wo Lio steht, schiebt er ihn vor sich her
      while (i >= 0 && !open(i)) i = beside(i, (to.g + 2) % 4);
      while (i >= 0 && open(beside(i, to.g))) i = beside(i, to.g);
      return i;
    },
    end() {
      return { g: 0, k: findIn(this, 'D') };
    },
    won(st) {
      return findIn(this, 'D').every((i) => st.k.includes(i));
    },
  },
};
