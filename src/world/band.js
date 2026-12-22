/**
 * Förderbänder und Dampfstoß in der Zeche von Rußheim: reine Regeln ohne Zeichnen und ohne Zustand,
 * gemeinsam genutzt von `game/steamjet.js` und dem Löser im Unit-Test.
 *
 * Zeichen in Raumkarten: > < ^ v graue Bänder (laufen immer gleich) · 1 2 3 4 rote Bänder (rechts, links,
 * hoch, runter) · 5 6 7 8 blaue Bänder · r b Schaufelrad der roten und blauen Bänder: ein Dampfstoß kehrt
 * sie um · K Glutlore · F Ofen (braucht eine Lore und nimmt nur, was ein Band bringt) · O Schacht (die Lore kommt an ihrem Platz neu).
 */
export const DIR = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
const OPP = { r: 'l', l: 'r', u: 'd', d: 'u' };
const BELT = {
  '>': ['', 'r'],
  '<': ['', 'l'],
  '^': ['', 'u'],
  v: ['', 'd'],
  1: ['r', 'r'],
  2: ['r', 'l'],
  3: ['r', 'u'],
  4: ['r', 'd'],
  5: ['b', 'r'],
  6: ['b', 'l'],
  7: ['b', 'u'],
  8: ['b', 'd'],
};
/** Reichweite des Dampfs und wie weit er eine Lore treibt, in Feldern. */
export const JET = 4,
  PUSH = 3;

/** Ist das Zeichen ein Band? */
export const isBelt = (c) => c in BELT;
/** Farbe des Bands ('' | 'r' | 'b'). */
export const beltGroup = (c) => BELT[c]?.[0] ?? null;
/** Laufrichtung ('r' | 'l' | 'u' | 'd'), wenn `rev` die umgekehrten Farben nennt; null ohne Band. */
export function beltDir(c, rev) {
  const b = BELT[c];
  if (!b) return null;
  return b[0] && rev[b[0]] ? OPP[b[1]] : b[1];
}

/**
 * Was der Dampfstoß von (px, py) in Richtung (dx, dy) trifft.
 * @param {(x:number,y:number)=>string} what 'lore' | 'r' | 'b' (Rad) | 'open' (Dampf zieht durch) | 'wall'
 * @param {(x:number,y:number)=>boolean} free darf die Lore dorthin (auch in den Schacht, nicht in den Ofen)?
 * @param {(x:number,y:number)=>boolean} ends hält die Lore dort an (Schacht)?
 * @returns {{x:number, y:number, wheel?:string, tx?:number, ty?:number}|null}
 */
export function jet(px, py, dx, dy, what, free, ends) {
  for (let k = 1; k <= JET; k++) {
    const x = px + dx * k,
      y = py + dy * k,
      w = what(x, y);
    if (w === 'open') continue;
    if (w === 'r' || w === 'b') return { x, y, wheel: w };
    if (w !== 'lore') return null;
    let tx = x,
      ty = y;
    for (let n = 0; n < PUSH && free(tx + dx, ty + dy); n++) {
      tx += dx;
      ty += dy;
      if (ends(tx, ty)) break;
    }
    return { x, y, tx, ty };
  }
  return null;
}
