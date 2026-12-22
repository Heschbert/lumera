/**
 * „Raum neu“ in Rätselräumen: stellt Blöcke, Boote und Loren zurück, ohne Umweg über das Menü. Leuchtet auf,
 * sobald das Rätsel nicht mehr zu lösen ist (`game.kit.dead`). Steht unter der Zielanzeige, weg von den Daumen.
 */
import { game } from '../core/state.js';
import { sceneOn } from '../game/beat.js';
import { restartRoom } from '../game/rooms.js';
import { puzzleSolved } from '../game/tools.js';
import { dlg } from './dialog.js';
import { el } from './dom.js';
import { wheelOpen } from './itembar.js';

/** Rätsel, die sich zurückstellen lassen. */
const RESET = ['plates', 'fire', 'beam', 'horn', 'holo', 'grav', 'band', 'strom'];
const btn = el(
  'button',
  {
    id: 'roomNew',
    class: 'hide',
    onclick: () => {
      if (game.state === 'play' && !dlg) restartRoom();
    },
  },
  '↺ Raum neu',
);
document.body.append(btn);

let vis = false,
  glow = false;

/** Jedes Bild: schreibt nur bei Änderung ins DOM. */
export function roomBtnTick() {
  const def = game.world?.def && game.room?.def;
  const v = !!(
    def &&
    RESET.includes(def.pz) &&
    game.state === 'play' &&
    !dlg &&
    !sceneOn() &&
    !game.boss &&
    !wheelOpen() &&
    !game.S.cleared[game.world.id + ':' + game.room.k + ':pz'] &&
    !puzzleSolved(game.room.k)
  );
  if (v !== vis) btn.classList.toggle('hide', !(vis = v));
  const g = v && !!game.kit?.dead;
  if (g !== glow) btn.classList.toggle('dead', (glow = g));
}
