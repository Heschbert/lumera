/** Bedienung des Vorspanns: Tippen springt zur nächsten Einstellung, der Knopf oben rechts beendet ihn. */
import { endOpening, nextShot, startOpening } from '../game/opening.js';
import { el } from './dom.js';

let layer = null;

function close() {
  layer?.remove();
  layer = null;
  removeEventListener('keydown', onKey);
  document.body.classList.remove('cine');
}
function onKey(e) {
  if (e.code === 'Escape') return endOpening();
  if (['Space', 'Enter', 'KeyJ'].includes(e.code)) nextShot();
}

/** Vorspann zeigen; `done` läuft, sobald der Spieler übernimmt. */
export function playOpening(done) {
  close();
  layer = el(
    'div',
    { id: 'cine' },
    el(
      'button',
      {
        id: 'nx',
        onclick: (e) => {
          e.stopPropagation();
          endOpening();
        },
      },
      'Überspringen',
    ),
  );
  layer.addEventListener('click', () => nextShot());
  document.body.append(layer);
  document.body.classList.add('cine');
  addEventListener('keydown', onKey);
  startOpening(() => {
    close();
    done();
  });
}
