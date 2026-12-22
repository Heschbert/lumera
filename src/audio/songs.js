/**
 * Musikstücke als reine Daten (gespielt in audio.js).
 *
 * Leitlinie (v3.12): ruhig, dunkel, viel Luft. Eine Runde sind vier Akkorde zu je `bar` Achteln (sonst 8).
 * `plan` sagt je Runde, welche Phrase erklingt; `-` heißt: nur Klangfläche und einzelne Töne.
 * Phrasen: 'Tonhöhe:Achtel' (MIDI, 0 = Pause), `|` trennt nur optisch. Keine Melodie über MIDI 74.
 * `vol`: Ausgleich der Lautstärke zwischen den Stücken. `beat`: X schwerer Schlag, x leichter, s kleine Trommel, h Besen, . Pause. `ost`: Bassfigur in Achteln (Halbtöne über dem Grundton).
 * `stab`: Streicherstöße (#) · `amb`: Meer oder Wind im Hintergrund · `open`: Obergrenze der Höhen · `hot`: überschreibt Felder im Zorn.
 */
export const SONGS = {
  over: {
    bpm: 66,
    voice: 'harp',
    ch: [
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [41, 57, 60, 65],
      [36, 55, 60, 64],
    ],
    ph: [
      '62:3 65:1 69:4 | 67:3 65:1 62:4 | 65:3 67:1 69:2 72:2 | 67:6 0:2',
      '69:2 67:2 65:4 | 62:6 0:2 | 60:2 65:2 69:4 | 64:4 0:4',
    ],
  },
  vil: {
    bpm: 72,
    voice: 'harp',
    ch: [
      [41, 57, 60, 65],
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [36, 55, 60, 64],
    ],
    ph: [
      '65:2 69:2 72:4 | 69:3 67:1 65:4 | 62:2 65:2 70:3 69:1 | 67:6 0:2',
      '60:2 65:2 67:4 | 69:4 65:4 | 70:2 69:2 65:4 | 64:4 0:4',
    ],
  },
  // Tempel und Höhlen: fast nur Raum, selten ein Ton
  dun: {
    vol: 1.3,
    bpm: 50,
    voice: 'bell',
    plan: '-0--1---',
    ch: [
      [33, 57, 60],
      [33, 57, 64],
      [29, 57, 60],
      [28, 56, 59],
    ],
    ph: ['57:4 0:4 | 60:4 59:4 | 0:8 | 56:6 0:2', '0:8 | 64:6 0:2 | 60:4 57:4 | 0:8'],
  },
  /*
   * Endgegner: treibend, mit Trommeln, Bassgalopp und Streicherstößen. Ab der halben Lebenskraft („Zorn erwacht!“) gilt
   * `hot`: schneller, dichter, heller. Raster hier: Sechzehntel (`bar: 16`).
   * boss: Wächter der alten Tempel, boss2: Träger eines Schattenkerns, boss3: das Finale (mit Miras vier Tönen als Thema).
   */
  boss: {
    vol: 1.8,
    bpm: 232,
    bar: 16,
    open: 2700,
    voice: 'horn',
    plan: '-0-1',
    beat: 'X..hx..hs..hx.h.',
    ost: [0, null, 0, 0, 12, null, 0, null, 0, null, 0, 0, 10, null, 7, null],
    stab: '#.....#.........',
    hot: { bpm: 252, beat: 'X.hxx.hxs.hxx.ss', stab: '#..#..#...#.....' },
    ch: [
      [40, 55, 59, 64],
      [41, 57, 60, 65],
      [39, 54, 57, 60],
      [35, 54, 57, 63],
    ],
    ph: [
      '64:6 67:2 71:8 | 72:6 71:2 69:8 | 66:4 69:4 72:8 | 71:4 69:4 66:8',
      '0:8 64:4 67:4 | 65:8 69:8 | 66:6 69:2 63:8 | 66:4 63:4 59:8',
    ],
  },
  boss2: {
    vol: 1.6,
    bpm: 256,
    bar: 16,
    open: 2900,
    voice: 'horn',
    plan: '-0101',
    beat: 'X.hxs.h.X.hxs.hx',
    ost: [0, 0, null, 0, 12, 0, null, 0, 0, 0, null, 0, 10, null, 7, 12],
    stab: '#..#......#.....',
    hot: { bpm: 276, beat: 'X.xxs.xhX.xxs.ss', stab: '#..#..#.#..#....' },
    ch: [
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [31, 55, 58, 62],
      [33, 55, 61, 64],
    ],
    ph: [
      '62:4 65:4 69:8 | 70:6 69:2 65:8 | 62:4 67:4 70:8 | 69:6 67:2 64:8',
      '69:8 65:4 62:4 | 65:12 62:4 | 67:4 62:4 58:8 | 57:8 61:8',
    ],
  },
  boss3: {
    vol: 1.7,
    bpm: 268,
    bar: 16,
    open: 3100,
    voice: 'horn',
    plan: '01-0',
    beat: 'X.xhs.xhX.xhs.xs',
    ost: [0, 0, 12, 0, 0, 12, 0, 0, 0, 0, 12, 0, 7, 0, 10, 12],
    stab: '#.....#...#.....',
    hot: { bpm: 288, beat: 'X.xxsxxxX.xxsxss', stab: '#..#..#.#..#..#.' },
    ch: [
      [33, 57, 60, 64],
      [29, 57, 60, 65],
      [38, 57, 62, 65],
      [40, 56, 59, 64],
    ],
    ph: [
      '64:4 67:4 69:4 62:4 | 65:8 60:8 | 62:4 65:4 69:8 | 68:8 64:8',
      '69:8 72:8 | 69:4 65:4 60:8 | 74:8 69:8 | 71:4 68:4 64:8',
    ],
  },
  // ---- Szenen (`playScene` in audio.js) ----
  // Flucht: das sinkende Schiff, die Leere im Fernsehturm
  escape: {
    vol: 1.7,
    bpm: 240,
    bar: 16,
    open: 2500,
    voice: 'horn',
    plan: '-01',
    beat: 'X.x.X.x.X.x.X.xx',
    ost: [0, null, 0, 0, null, 0, 0, null, 0, null, 0, 0, null, 0, 12, null],
    ch: [
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [31, 55, 58, 62],
      [33, 55, 61, 64],
    ],
    ph: ['69:12 65:4 | 70:16 | 67:12 70:4 | 69:16', '62:8 65:8 | 65:8 70:8 | 67:8 74:8 | 73:16'],
  },
  // Vorspann, das Boot in der Sturmnacht: rollender Sechsertakt, Wellen, Hörner
  storm: {
    vol: 1.3,
    bpm: 144,
    bar: 12,
    voice: 'horn',
    plan: '01',
    amb: 'sea',
    beat: 'X.....x..x.x',
    ost: [0, null, 7, 12, null, 7, 0, null, 7, 12, null, 7],
    ch: [
      [38, 57, 62, 65],
      [36, 55, 60, 64],
      [34, 58, 62, 65],
      [33, 57, 61, 64],
    ],
    ph: [
      '62:5 64:1 65:3 69:3 | 67:9 64:3 | 65:5 64:1 62:3 58:3 | 61:9 57:3',
      '69:6 74:6 | 72:9 67:3 | 70:6 65:6 | 69:12',
    ],
  },
  // Schnee, ein Mädchen am Strand: Glocken, Wind
  snow: {
    vol: 1.1,
    bpm: 58,
    voice: 'bell',
    plan: '0--1',
    amb: 'wind',
    ch: [
      [33, 57, 60, 64],
      [29, 57, 60, 65],
      [36, 55, 60, 64],
      [31, 55, 59, 62],
    ],
    ph: ['64:4 72:4 | 69:6 0:2 | 0:4 67:4 | 62:8', '0:4 69:4 | 72:4 65:4 | 64:6 0:2 | 59:4 62:4'],
  },
  // Geborgenheit: Aldrens Feuer, der Abend an der Leiter. Beginnt mit Miras vier Tönen, eine Oktave tiefer
  home: {
    vol: 1.1,
    bpm: 68,
    voice: 'harp',
    plan: '01-',
    ch: [
      [36, 55, 60, 64],
      [31, 55, 59, 62],
      [41, 57, 60, 65],
      [36, 55, 60, 64],
    ],
    ph: [
      '64:2 67:2 69:4 | 62:6 0:2 | 65:2 69:2 72:4 | 67:6 0:2',
      '67:4 64:4 | 62:4 59:4 | 60:2 65:2 69:4 | 64:8',
    ],
  },
  // Bedrohung: Morrhan, die Nacht der Leere, das graue Meer. Ein Herzschlag und Reibung
  dread: {
    vol: 1.35,
    bpm: 92,
    bar: 16,
    voice: 'horn',
    plan: '-0',
    beat: 'X.x.............',
    amb: 'wind',
    ch: [
      [38, 57, 62, 63],
      [38, 57, 62, 64],
      [37, 56, 61, 64],
      [38, 57, 61, 62],
    ],
    ph: ['0:16 | 62:8 64:8 | 61:12 0:4 | 0:16'],
  },
  // Verlust: Abschiede, die Szenen nach einem Endgegner
  grief: {
    vol: 1.1,
    bpm: 54,
    voice: 'harp',
    plan: '0-1-',
    ch: [
      [33, 57, 60, 64],
      [38, 57, 62, 65],
      [29, 57, 60, 65],
      [40, 56, 59, 64],
    ],
    ph: ['64:2 67:2 69:4 | 62:8 | 60:2 64:2 65:4 | 59:8', '0:4 69:4 | 65:4 62:4 | 0:4 60:4 | 64:8'],
  },
  // Steinzeit: ferne Trommel und Flöte
  stone: {
    bpm: 60,
    voice: 'flute',
    beat: 'X.....x.X...x...',
    ch: [
      [38, 57, 62],
      [38, 57, 60],
      [36, 55, 60],
      [38, 57, 62],
    ],
    ph: [
      '62:4 65:2 67:2 | 69:6 0:2 | 67:2 64:2 60:4 | 62:6 0:2',
      '0:8 | 69:3 72:1 69:4 | 67:4 60:4 | 62:8',
    ],
  },
  // Antike: Leier in Moll
  anti: {
    vol: 0.9,
    bpm: 63,
    voice: 'harp',
    ch: [
      [33, 57, 60, 64],
      [29, 57, 60, 65],
      [38, 57, 62, 65],
      [40, 56, 59, 64],
    ],
    ph: [
      '57:2 64:2 69:4 | 72:3 71:1 69:4 | 65:2 69:2 74:4 | 71:4 68:4',
      '69:4 64:4 | 65:4 60:4 | 62:2 64:2 65:4 | 64:6 0:2',
    ],
  },
  // Seefahrt: langsames Seemannslied im Dreiertakt
  sea: {
    bpm: 84,
    bar: 6,
    voice: 'horn',
    ch: [
      [36, 55, 60, 64],
      [33, 57, 60, 64],
      [41, 57, 60, 65],
      [43, 55, 59, 62],
    ],
    ph: [
      '55:2 60:1 64:3 | 60:2 64:1 69:3 | 65:2 64:1 60:3 | 62:5 0:1',
      '67:3 64:3 | 64:2 62:1 60:3 | 57:2 60:1 65:3 | 62:3 59:3',
    ],
  },
  // Industrie: müder Maschinentakt
  steam: {
    bpm: 76,
    voice: 'horn',
    beat: 'X...x...X...x.x.',
    ch: [
      [38, 57, 62, 65],
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [33, 57, 61, 64],
    ],
    ph: [
      '62:2 65:2 64:2 62:2 | 57:6 0:2 | 58:2 62:2 65:4 | 64:4 61:4',
      '0:8 | 69:4 65:4 | 67:3 65:1 62:4 | 61:6 0:2',
    ],
  },
  // Zwanziger: verrauchte Bar, Besen auf der Trommel
  elec: {
    bpm: 92,
    voice: 'keys',
    beat: 'x.h...h.',
    ch: [
      [38, 57, 60, 65],
      [31, 53, 59, 65],
      [36, 55, 59, 64],
      [33, 55, 61, 64],
    ],
    ph: [
      '69:2 72:1 69:1 65:4 | 67:2 65:2 62:4 | 64:2 67:1 71:1 67:4 | 64:3 61:1 57:4',
      '0:4 65:2 69:2 | 71:3 69:1 65:4 | 64:6 0:2 | 61:4 64:4',
    ],
  },
  // Moderne: Stadt bei Nacht
  city: {
    vol: 0.9,
    bpm: 88,
    voice: 'keys',
    beat: 'X...h.x.',
    ch: [
      [33, 57, 60, 64],
      [29, 57, 60, 65],
      [36, 55, 60, 64],
      [31, 55, 59, 62],
    ],
    ph: [
      '69:3 67:1 64:4 | 65:2 64:2 60:4 | 64:2 67:2 72:4 | 71:2 67:2 62:4',
      '0:8 | 69:2 72:2 69:4 | 0:8 | 67:6 0:2',
    ],
  },
  // Zukunft: weite, kalte Flächen
  space: {
    vol: 0.8,
    bpm: 54,
    voice: 'bell',
    ch: [
      [40, 55, 59, 66],
      [36, 55, 59, 64],
      [43, 55, 62, 66],
      [38, 54, 57, 64],
    ],
    ph: [
      '64:2 67:2 71:4 | 67:4 64:4 | 62:2 66:2 71:4 | 69:6 0:2',
      '0:4 71:4 | 72:4 67:4 | 0:4 66:4 | 64:8',
    ],
  },
  // BEIZ: Club, aber gedämpft wie hinter der Tür
  club: {
    bpm: 118,
    voice: 'keys',
    plan: '0-10',
    beat: 'X.X.X.X.',
    ost: [null, 0, null, 0, null, 0, null, 12],
    ch: [
      [33, 57, 60, 64],
      [33, 57, 60, 64],
      [36, 55, 60, 64],
      [31, 55, 59, 62],
    ],
    ph: [
      '69:1 0:2 67:1 64:4 | 0:8 | 67:1 0:2 64:1 60:4 | 62:2 59:2 55:4',
      '0:8 | 64:2 0:2 69:4 | 0:8 | 62:4 0:4',
    ],
  },
  club2: {
    vol: 1.3,
    bpm: 108,
    voice: 'keys',
    plan: '0-1-',
    beat: 'X.X.X.X.',
    ost: [null, 0, 0, null, null, 0, 7, null],
    ch: [
      [33, 57, 60],
      [33, 57, 60],
      [31, 55, 58],
      [29, 53, 57],
    ],
    ph: ['57:2 0:2 60:4 | 0:8 | 55:2 0:2 58:4 | 53:8', '0:4 64:4 | 60:8 | 0:4 62:4 | 57:8'],
  },
  // Preise aus der BEIZ-Vitrine (#119): „Sperrstunde“ und „Dale, Mark“
  club3: {
    bpm: 122,
    voice: 'keys',
    plan: '0-10',
    beat: 'X.X.X.X.',
    ost: [null, 0, null, 0, null, 12, null, 0],
    ch: [
      [38, 57, 62, 65],
      [36, 55, 60, 64],
      [34, 58, 62, 65],
      [33, 57, 61, 64],
    ],
    ph: [
      '62:1 65:1 69:2 0:4 | 60:1 64:1 67:2 0:4 | 58:1 62:1 65:2 0:4 | 61:2 64:2 69:4',
      '69:4 65:4 | 67:8 | 65:4 62:4 | 64:8',
    ],
  },
  club4: {
    bpm: 96,
    voice: 'keys',
    plan: '01-0',
    beat: 'X..x..X.',
    ost: [0, null, null, 0, null, null, 7, null],
    ch: [
      [40, 55, 59, 64],
      [33, 57, 60, 64],
      [35, 57, 63, 66],
      [40, 55, 59, 64],
    ],
    ph: [
      '71:3 69:2 67:3 | 64:3 69:2 72:3 | 71:3 69:2 66:3 | 64:8',
      '0:8 | 60:3 64:2 69:3 | 63:3 66:2 69:3 | 67:4 64:4',
    ],
  },
};

/** Phrase in Einsätze zerlegen: { Achtel: [Tonhöhe, Dauer] } und Gesamtlänge. */
export function parsePhrase(text) {
  const at = {};
  let len = 0;
  for (const w of text.split(/[\s|]+/)) {
    const [m, d] = w.split(':').map(Number);
    if (m) at[len] = [m, d];
    len += d;
  }
  return { at, len };
}

const PLAN = '0-1--01-';
const parsed = new Map();

/** Was im Achtel `i` seit Beginn des Stücks erklingt (rein rechnerisch, ohne Ton). */
export function stepOf(key, i, hot = false) {
  const s = hot && SONGS[key].hot ? { ...SONGS[key], ...SONGS[key].hot } : SONGS[key],
    bar = s.bar || 8,
    len = s.ch.length * bar,
    pos = i % len,
    round = Math.floor(i / len),
    plan = s.plan || PLAN,
    p = plan[round % plan.length],
    ch = s.ch[Math.floor(pos / bar)],
    out = { bar };
  if (!parsed.has(key)) parsed.set(key, s.ph.map(parsePhrase));
  if (pos % bar === 0) out.pad = ch;
  if (s.amb && pos % bar === 0) out.amb = s.amb;
  if (s.stab && s.stab[pos % bar] === '#') out.stab = ch.slice(1);
  if (s.beat) out.hit = s.beat[i % s.beat.length];
  if (s.ost && s.ost[pos % bar] != null) out.bass = ch[0] + s.ost[pos % bar];
  if (p !== '-') out.note = parsed.get(key)[+p].at[pos];
  else if (bar < 16 && pos % bar === bar / 2) {
    // Runde ohne Melodie: ab und zu ein einzelner Ton aus dem Akkord
    const h = (round * 7 + Math.floor(pos / bar) * 5) % 11;
    if (h < 4) out.note = [ch[1 + (h % (ch.length - 1))], bar / 2, 0.55];
  }
  return out;
}
