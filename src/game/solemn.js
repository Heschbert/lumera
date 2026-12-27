/**
 * Stille in den schweren Szenen: Solange `solemn()` gilt, zeigen Zielanzeige, Zielstern und Aufgabenband nichts.
 * `game.grief` hält die Stille nach einem Verlust noch einige Sekunden (zählt in `update.js` herunter).
 */
import { game } from '../core/state.js';

export const solemn = () =>
  !!(
    game.nightAct ||
    game.nightAldren ||
    game.flee ||
    game.evening ||
    game.flight ||
    game.sink ||
    game.sail ||
    game.run ||
    game.duel ||
    game.meet ||
    game.mor ||
    game.epilog ||
    game.grief > 0 ||
    (game.night && !game.S?.flags.c0_night)
  );
