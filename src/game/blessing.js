/**
 * Flammensegen anbieten (#100): Ist für eine befreite Flamme noch kein Segen gewählt – gleich nach
 * dem Bosskampf oder nach dem Laden eines alten Spielstands –, fragt das Spiel in einer ruhigen
 * Sekunde nach. Die Wahl gilt; nur das Orakel in der Antike kann sie später umkehren.
 */
import { game } from '../core/state.js';
import { store } from '../core/save.js';
import { sfx } from '../audio/audio.js';
import { moment } from '../render/fx.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { chooseBlessing, ofThe, openBlessings, withThe } from './progress.js';

let quiet = 0;

/** Jedes Bild im Spiel (ohne Dialog). */
export function blessTick(dt) {
  // nie mitten in einer spielbaren Szene (Nacht der Leere, Flucht aus dem Turm)
  const scene = game.nightAct || game.nightAldren || game.flight || game.night;
  const ok = !scene && game.state === 'play' && !dlg && !game.boss && !game.fadeDir && game.S;
  quiet = ok ? quiet + dt : 0;
  if (quiet < 1.2) return;
  // Der Neonsegen wartet, bis Lio in der BEIZ an Bricks Platz steht (#108), spätestens auf dem Mond
  const S = game.S,
    beiz = game.world.inside === 'beiz';
  const b = openBlessings().find((x) => x.at !== 'tv' || beiz || S.ep === 'space');
  if (!b) return;
  quiet = 0;
  ask(
    withThe(b.flame).replace(/^d/, 'D'),
    b.at === 'tv' && beiz
      ? 'An der Tür hängt noch sein Haken. Du hängst nichts daran. In dir wird es warm. Welchen Segen gibt er dir mit?'
      : b.at === 'nebel' && S.flags.sea_lost
        ? 'Die Laterne ist aus. Aber ein Funke glimmt noch in deinem Amulett. Wähle seinen Segen.'
        : b.at === 'lens'
          ? 'Vier Linsen, und zum ersten Mal fällt das Licht gerade. Auch durch dich. Wähle seinen Segen.'
          : 'Das Feuer brennt in dir weiter. Wähle seinen Segen – er bleibt dir.',
    b.opts.map((o) => `${o.n}: ${o.d}`),
    (k) => {
      chooseBlessing(b.at, k);
      store();
      sfx.secret();
      moment('light');
      say([`|Segen ${ofThe(b.flame)}: ${b.opts[k].n}. Du findest ihn im Menü unter Held.`]);
    },
  );
}
