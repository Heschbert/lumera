/**
 * Ausblicke (#106, „Kein Satz ohne Bild“): Betritt Lio zum ersten Mal einen großen Ort, schwenkt die
 * Kamera kurz hin, dazu ein Satz. Je Ausblick einmal (Flagge `v_<id>`).
 */
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { dlg, say } from '../ui/dialog.js';
import { antiAt } from '../world/anti.js';
import { cityAt } from '../world/city.js';
import { elecAt } from '../world/elec.js';
import { seaAt } from '../world/sea.js';
import { spaceAt } from '../world/space.js';
import { steamAt } from '../world/steam.js';
import { stoneAt } from '../world/stone.js';

/** id, Welt, Bedingung am Ort, Blickziel (Feld), Text; `until`: danach nicht mehr zeigen. */
export const VISTAS = [
  {
    id: 'stone',
    w: 'stone',
    below: stoneAt(30.5, 13.5)[1],
    until: (S) => S.done.mammoth,
    at: stoneAt(30.5, 5),
    tx: '|Eine Höhle im Fels. Über dem Eingang hängt ein Mammutschädel. Aus dem Dunkel riecht es nach kalter Asche.',
  },
  {
    id: 'anti',
    w: 'anti',
    below: antiAt(30.5, 13.5)[1],
    until: (S) => S.done.labyr,
    at: antiAt(30.5, 5),
    tx: '|Der Tempelberg. Oben brennt die Orakelflamme, und sie wärmt nichts mehr.',
  },
  {
    id: 'elec',
    w: 'elec',
    below: elecAt(30.5, 13.5)[1],
    until: (S) => S.done.plant,
    at: elecAt(30.5, 6),
    tx: '|Das Volt-Kraftwerk. Alle Leitungen der Stadt laufen hier zusammen. Du hörst sie summen.',
  },
  {
    id: 'space',
    w: 'space',
    below: spaceAt(30.5, 13.5)[1],
    until: (S) => S.done.reactor,
    at: spaceAt(30.5, 5),
    tx: '|Der Sternenreaktor. Hinter dieser Tür fängt alles an.',
  },
  {
    id: 'steam',
    w: 'steam',
    below: steamAt(30.5, 13.5)[1],
    until: (S) => S.done.mine,
    at: steamAt(35.5, 5),
    tx: '|Der Fabrikhof. Schlote, Bänder, Eisen. Dazwischen der Hochofen – und die Glut darin ist grau.',
  },
  {
    id: 'city',
    w: 'city',
    below: cityAt(30.5, 14.5)[1],
    until: (S) => S.done.tv,
    at: cityAt(30.5, 4),
    tx: 'Kira|Da oben sitzt er. Glitch. Von da sendet er in jeden Bildschirm der Stadt.',
  },
  {
    id: 'sea',
    w: 'sea',
    below: seaAt(30.5, 13.5)[1],
    until: (S) => S.flags.sea_varga,
    at: seaAt(34.5, 7),
    tx: '|Zwischen den Felsen liegt ein graues Kriegsschiff. Die Laterne an seinem Bug brennt ohne Farbe.',
  },
];

/** Jedes Bild im Spiel (ohne Dialog). */
export function vistaTick() {
  const S = game.S,
    w = game.world;
  if (!w || !w.ow || dlg || game.state !== 'play' || game.fadeDir) return;
  const v = VISTAS.find(
    (x) => x.w === w.id && game.P.y < x.below * TS && !S.flags['v_' + x.id] && !x.until(S),
  );
  // nicht mitten im Kampf
  if (!v || game.ents.some((e) => e.hp > 0 && Math.hypot(e.x - game.P.x, e.y - game.P.y) < 70))
    return;
  S.flags['v_' + v.id] = 1;
  store();
  game.camFocus = { x: v.at[0] * TS, y: v.at[1] * TS };
  say([v.tx]);
}
