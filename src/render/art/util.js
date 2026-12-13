/** Hilfen zum Bauen von Sprite-Varianten aus wenigen Zeilen. */

/** Ersetzt die letzten Zeilen eines Rasters (z. B. die Beine für Laufbilder). */
export const withTail = (rows, tail) => [...rows.slice(0, rows.length - tail.length), ...tail];

/** Ersetzt Zeilen ab einem Index. */
export const withRows = (rows, at, repl) => [
  ...rows.slice(0, at),
  ...repl,
  ...rows.slice(at + repl.length),
];
