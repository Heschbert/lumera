/**
 * „Raum neu“ in Rätselräumen: stellt Blöcke, Boote und Loren zurück, ohne Umweg über das Menü. Leuchtet auf,
 * sobald das Rätsel nicht mehr zu lösen ist (`game.kit.dead`). Steht unter der Zielanzeige, weg von den Daumen.
 */
import { game } from '../core/state.js';
import { sceneOn } from '../game/beat.js';
import { replayKit, resetField, starOpen } from '../game/kits.js';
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
      if (game.state !== 'play' || dlg) return;
      if (game.kit?.field) return resetField();
      if (game.kit?.pz && (game.kit.solved || game.kit.replay)) replayKit();
      restartRoom();
    },
  },
  '↺ Raum neu',
);
document.body.append(btn);

let vis = false,
  glow = false,
  text = '';
/** Beschriftung: Züge und Meisterstern, sobald der Raum einen hat. */
function label() {
  const q = game.kit;
  if (!q?.pz || !q.star) return '↺ Raum neu';
  if (q.solved) return '↺ Noch mal für den ★';
  return `↺ Raum neu · Züge ${q.n} · ★ bis ${q.star}`;
}

/** Jedes Bild: schreibt nur bei Änderung ins DOM. */
export function roomBtnTick() {
  const def = game.world?.def && game.room?.def,
    field = game.kit?.field && !game.kit.solved;
  const v = !!(
    (field || (def && RESET.includes(def.pz))) &&
    game.state === 'play' &&
    !dlg &&
    !sceneOn() &&
    !game.boss &&
    !wheelOpen() &&
    (field ||
      starOpen() ||
      ((game.kit?.replay || !game.S.cleared[game.world.id + ':' + game.room.k + ':pz']) &&
        !puzzleSolved(game.room.k)))
  );
  if (v !== vis) btn.classList.toggle('hide', !(vis = v));
  if (!v) return;
  const tx = label();
  if (tx !== text) btn.textContent = text = tx;
  btn.classList.toggle('late', !!game.kit?.star && game.kit.n > game.kit.star);
  const g = !!game.kit?.dead;
  if (g !== glow) btn.classList.toggle('dead', (glow = g));
}
