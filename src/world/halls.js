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

export const HALLS = {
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
};
