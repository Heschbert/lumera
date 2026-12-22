/**
 * Flammensegen anbieten (#100, seit v3.7 ohne Unterbrechung): Für jede befreite Flamme wartet ein Segen, bis
 * Lio ihn von sich aus wählt – im Menü unter Held → Segen (`blessPanel` in ui/menu.js). Das Spiel fragt nie
 * von selbst; der Menüknopf trägt nur einen Punkt, und einmalig erklärt ein kleiner Tipp, wo der Segen liegt.
 */
import { game } from '../core/state.js';
import { store } from '../core/save.js';
import { sfx } from '../audio/audio.js';
import { moment } from '../render/fx.js';
import { dlg } from '../ui/dialog.js';
import { showHint } from '../ui/toast.js';
import { chooseBlessing, openBlessings } from './progress.js';
import { solemn } from './solemn.js';
import { meetDue } from './stranger.js';

let quiet = 0;

/** Segen, die Lio jetzt wählen kann. Der Neonsegen wartet in der BEIZ an Bricks Platz (#108), höchstens bis zum Mond. */
export const waitingBlessings = (S = game.S) =>
  openBlessings(S).filter((b) => b.at !== 'tv' || S.flags.bless_tv || S.ep === 'space');

/** Jedes Bild im Spiel (ohne Dialog): nur Hinweise, nie ein Fenster. */
export function blessTick(dt) {
  const S = game.S;
  if (!S) return;
  if (game.world.inside === 'beiz' && S.done.tv && !S.flags.bless_tv) {
    S.flags.bless_tv = 1;
    if (S.bless.tv === undefined)
      showHint(
        'An der Tür hängt noch Bricks Haken. In dir wird es warm: Sein Segen wartet im Menü.',
      );
  }
  // Der erste Segen: ein Tipp in einer ruhigen Minute, nicht vor der Begegnung am Waldpfad
  const P = game.P;
  const calm =
    !S.flags.bless_hint &&
    game.state === 'play' &&
    game.world.ow &&
    !dlg &&
    !solemn() &&
    !meetDue(S) &&
    !game.ents.some((e) => e.hp > 0 && Math.hypot(e.x - P.x, e.y - P.y) < 100);
  quiet = calm ? quiet + dt : 0;
  if (quiet < 4 || !waitingBlessings(S).length) return;
  S.flags.bless_hint = 1;
  showHint('Ein Segen wartet auf dich: Menü → Held → Segen. Er läuft nicht weg.');
}

/** Lio wählt im Menü Segen `k` der Flamme `at`. */
export function takeBlessing(at, k) {
  if (!chooseBlessing(at, k)) return false;
  store();
  sfx.secret();
  moment('light');
  return true;
}
