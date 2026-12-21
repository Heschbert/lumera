/**
 * Eigene Grundrisse für die Dungeons der Epochen (#88). Bis v1.60 waren alle sieben Raum für Raum
 * gleich (3 × 3, Start unten Mitte, Boss oben Mitte). Die Rauminhalte (Gegner, Rätsel, Truhen) bleiben,
 * sie werden nur neu angeordnet; dazu kommen ruhige Nebenräume ohne Kampf und Abkürzungen.
 *
 * Kürzel der alten Räume: S Start (1,2) · A Schlüssel nach dem Leeren (0,2) · P Rätsel (2,2)
 * · C Mitte (1,1) · D Kampf mit Truhe (0,1) · K Schlüsseltruhe (0,0) · E Kampf (2,1) · H Lebenstruhe (2,0)
 * · B Boss (1,0). Türen wie in dungeons.js (o offen, l Schloss, b Bombenwand), dazu z: Abkürzung –
 * ein Gitter, das sich öffnet, sobald Lio den Raum hinter ihm (zweiter Raum) betritt.
 * Jeder Grundriss hat genau zwei Schlosstüren und zwei Schlüssel (Spielstand v10 rechnet darauf).
 */
const OLD = {
  S: '1,2',
  A: '0,2',
  P: '2,2',
  C: '1,1',
  D: '0,1',
  K: '0,0',
  E: '2,1',
  H: '2,0',
  B: '1,0',
};

/**
 * Zeitkristalle (#89): Kristalle auf Inseln hinter Abgründen erlöschen nach `timed` Sekunden wieder;
 * nur wer alle schnell nacheinander mit Pfeil oder Wendeflügel trifft, löst das Rätsel (game/tools.js).
 */
const TIMED = (m, l) => ({
  chest: 's50',
  l,
  pz: 'crystal',
  timed: 5,
  pzNeed: 'bow|boomerang',
  pzChest: 'shard',
  m,
});
const CRY_MAPS = {
  V1: [
    '.............',
    '.OOO.....OOO.',
    '.OCO.....OCO.',
    '.OOO.....OOO.',
    '.............',
    '.OOO.....OOO.',
    '.OCO..%..OCO.',
    '.OOO.....OOO.',
    '.............',
  ],
  V2: [
    '.............',
    '.OOO.....OOO.',
    '.OCO.....OCO.',
    '.OOO.....OOO.',
    '.............',
    '..%..........',
    '...OOO.OOO...',
    '...OCO.OCO...',
    '...OOO.OOO...',
  ],
  V3: [
    '.............',
    'OOO.......OOO',
    'OCO.......OCO',
    'OOO.......OOO',
    '.............',
    '.............',
    '.....%.......',
    '.OOO.....OOO.',
    '.OCO.....OCO.',
  ],
  V4: [
    '...OOO.OOO...',
    '...OCO.OCO...',
    '...OOO.OOO...',
    '.............',
    '.............',
    '.OOO.....OOO.',
    '.OCO..%..OCO.',
    '.OOO.....OOO.',
    '.............',
  ],
  V5: [
    '.............',
    '.OOO.........',
    '.OCO.........',
    '.OOO.....OOO.',
    '.........OCO.',
    '..%......OOO.',
    '.............',
    '....OOO......',
    '....OCO......',
  ],
};

/** Ruhiger Raum ohne Gegner: Atempause mit kleiner Belohnung. */
const QUIET = (l = 'statues') => ({ chest: 's50', l, quiet: 1 });

export const LAYOUTS = {
  // Die Höhle windet sich nach Westen; der Bär wartet ganz hinten, unten links.
  mammoth: {
    gw: 5,
    gh: 2,
    st: '3,1',
    at: {
      S: '3,1',
      A: '3,0',
      P: '2,1',
      C: '2,0',
      E: '1,0',
      K: '0,0',
      D: '1,1',
      B: '0,1',
      H: '4,1',
    },
    extra: { '4,0': TIMED(CRY_MAPS.V1, 'pool') },
    doors: [
      '3,1>3,0:o',
      '3,1>2,1:o',
      '3,0>2,0:l',
      '2,0>1,0:o',
      '1,0>0,0:b',
      '1,0>1,1:o',
      '1,1>0,1:l',
      '3,1>4,1:b',
      '4,1>4,0:o',
      '2,1>1,1:z',
    ],
  },
  // Labyrinth mit Rundgang: zwei Wege führen zur stillen Säulenhalle, der Koloss steht oben links.
  labyr: {
    gw: 3,
    gh: 4,
    st: '1,3',
    at: {
      S: '1,3',
      A: '0,3',
      P: '2,3',
      C: '1,2',
      D: '0,2',
      K: '0,1',
      E: '2,2',
      H: '2,1',
      B: '0,0',
    },
    extra: { '1,1': TIMED(CRY_MAPS.V2, 'pillars') },
    doors: [
      '1,3>0,3:o',
      '1,3>2,3:o',
      '1,3>1,2:l',
      '1,2>0,2:o',
      '0,2>0,1:b',
      '1,2>2,2:o',
      '2,2>2,1:b',
      '2,1>1,1:o',
      '0,1>1,1:o',
      '0,1>0,0:l',
      '1,2>1,1:z',
    ],
  },
  // Lange Grotte nach Osten; die Krake liegt im letzten Becken.
  nebel: {
    gw: 5,
    gh: 2,
    st: '2,1',
    at: {
      S: '2,1',
      A: '1,1',
      P: '3,1',
      C: '2,0',
      D: '1,0',
      K: '0,0',
      E: '3,0',
      H: '4,0',
      B: '4,1',
    },
    extra: { '0,1': TIMED(CRY_MAPS.V3, 'pool') },
    doors: [
      '2,1>1,1:o',
      '2,1>3,1:o',
      '2,1>2,0:l',
      '2,0>1,0:o',
      '1,0>0,0:b',
      '1,1>0,1:b',
      '2,0>3,0:o',
      '3,0>4,0:b',
      '4,0>4,1:l',
      '3,1>3,0:z',
    ],
  },
  // Bergwerk: erst hinauf in die Stollen, dann tief hinunter zum Automaten unten links.
  mine: {
    gw: 3,
    gh: 3,
    st: '2,2',
    at: {
      S: '2,2',
      A: '2,1',
      C: '1,1',
      D: '1,0',
      K: '0,0',
      E: '2,0',
      H: '0,1',
      P: '1,2',
      B: '0,2',
    },
    extra: {},
    doors: [
      '2,2>2,1:o',
      '2,1>2,0:o',
      '2,0>1,0:o',
      '2,1>1,1:l',
      '1,0>0,0:b',
      '1,1>0,1:b',
      '1,1>1,2:o',
      '1,2>0,2:l',
      '2,2>1,2:z',
    ],
  },
  // Kraftwerk: ein Ring um den Kern, in dem das Ungetüm summt.
  plant: {
    gw: 3,
    gh: 3,
    st: '1,2',
    at: {
      S: '1,2',
      A: '0,2',
      P: '2,2',
      D: '0,1',
      K: '0,0',
      E: '1,0',
      H: '2,0',
      C: '2,1',
      B: '1,1',
    },
    extra: {},
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '0,2>0,1:l',
      '0,1>0,0:o',
      '0,0>1,0:b',
      '1,0>2,0:o',
      '2,0>2,1:o',
      '2,1>1,1:l',
      '2,2>2,1:z',
    ],
  },
  // Fernsehturm: Stockwerk um Stockwerk nach oben, die Sendezentrale ganz oben rechts.
  tv: {
    gw: 2,
    gh: 5,
    st: '0,4',
    at: {
      S: '0,4',
      A: '1,4',
      C: '0,3',
      D: '1,3',
      K: '1,2',
      E: '0,2',
      H: '0,1',
      P: '1,1',
      B: '1,0',
    },
    extra: { '0,0': TIMED(CRY_MAPS.V4, 'pillars') },
    doors: [
      '0,4>1,4:o',
      '0,4>0,3:l',
      '0,3>1,3:o',
      '1,3>1,2:b',
      '0,3>0,2:o',
      '0,2>0,1:b',
      '0,1>1,1:o',
      '0,1>0,0:o',
      '0,0>1,0:l',
      '1,4>1,3:z',
    ],
  },
  // Reaktor: eine Spirale nach innen, der Schattenstern im Kern.
  reactor: {
    gw: 4,
    gh: 3,
    st: '3,2',
    at: {
      S: '3,2',
      A: '2,2',
      E: '3,1',
      C: '3,0',
      D: '2,0',
      K: '1,0',
      H: '0,0',
      P: '1,2',
      B: '1,1',
    },
    extra: { '0,1': QUIET('pillars'), '0,2': { l: 'pool' }, '2,1': TIMED(CRY_MAPS.V5, 'pool') },
    doors: [
      '3,2>2,2:o',
      '3,2>3,1:o',
      '3,1>3,0:l',
      '3,0>2,0:o',
      '2,0>1,0:b',
      '1,0>0,0:o',
      '0,0>0,1:o',
      '0,1>0,2:b',
      '0,2>1,2:o',
      '0,1>1,1:l',
      '2,0>2,1:o',
      '2,2>2,1:z',
    ],
  },
};

/** Ordnet die Räume der Epochen-Dungeons nach `LAYOUTS` neu an (nach dem Anlegen von DUN). */
export function applyLayouts(DUN) {
  for (const [id, L] of Object.entries(LAYOUTS)) {
    const d = DUN[id];
    if (!d) continue;
    const rooms = {};
    for (const [k, at] of Object.entries(L.at)) rooms[at] = d.rooms[OLD[k]];
    Object.assign(rooms, L.extra);
    Object.assign(d, { gw: L.gw, gh: L.gh, st: L.st, rooms, doors: L.doors });
  }
}
