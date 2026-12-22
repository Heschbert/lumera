/**
 * Strom und Magnet im Volt-Kraftwerk (Zeitwerkzeug-Probe): reine Regeln ohne Zeichnen und ohne Zustand,
 * damit Spiel (`game/magnet.js`) und Tests denselben Code benutzen.
 *
 * Zeichen in Raumkarten: Q Quelle · = Kabel · x Kabel in der Wand · u Kontaktlücke (nur Markierung)
 * · E Empfänger (muss leuchten) · N Eddas Lampe (muss dunkel sein) · A Lichtbogen (sperrt, solange ein
 * Kabel daneben Strom führt) · I Eisenblock. Eisen leitet, egal wo es liegt.
 */
export const N4 = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [1, 0],
];
/** So weit reicht der Magnet in Feldern. */
export const REACH = 7;

/**
 * Welche Felder führen Strom? Breitensuche von allen Quellen über Kabel und Eisen.
 * @param {[number, number][]} sources
 * @param {(x:number, y:number) => boolean} conducts Kabel oder Eisen auf dem Feld?
 * @returns {Set<string>} Felder als 'x,y' (ohne die Quellen)
 */
export function flow(sources, conducts) {
  const live = new Set(),
    todo = [...sources];
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const [dx, dy] of N4) {
      const k = x + dx + ',' + (y + dy);
      if (live.has(k) || !conducts(x + dx, y + dy)) continue;
      live.add(k);
      todo.push([x + dx, y + dy]);
    }
  }
  return live;
}

/** Berührt das Feld ein stromführendes Feld? */
export const touches = (live, x, y) => N4.some(([dx, dy]) => live.has(x + dx + ',' + (y + dy)));

/**
 * Was der Magnet von (px, py) in Richtung (dx, dy) mit dem ersten Eisenblock macht: Ein Block mit Abstand
 * gleitet heran bis direkt vor Lio, ein Block direkt davor gleitet weg bis zum nächsten Hindernis.
 * @param {(x:number, y:number) => boolean} iron liegt dort ein Eisenblock?
 * @param {(x:number, y:number) => boolean} sees kommt der Strahl über das Feld (Boden, Abgrund, Wasser)?
 * @param {(x:number, y:number) => boolean} free darf ein Block auf dem Feld gleiten?
 * @returns {{x:number, y:number, tx:number, ty:number, push:boolean}|null}
 */
export function magnetMove(px, py, dx, dy, iron, sees, free) {
  for (let k = 1; k <= REACH; k++) {
    const x = px + dx * k,
      y = py + dy * k;
    if (iron(x, y)) {
      const push = k === 1,
        s = push ? 1 : -1;
      let tx = x,
        ty = y;
      for (let n = push ? 99 : k - 1; n > 0 && free(tx + dx * s, ty + dy * s); n--) {
        tx += dx * s;
        ty += dy * s;
      }
      return { x, y, tx, ty, push };
    }
    if (!sees(x, y)) return null;
  }
  return null;
}
