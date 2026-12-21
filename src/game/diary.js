/** Tagebuchseiten von Elias Morr: eine pro Epoche, Texte in `PAGES` (choices.js). */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { PAGES } from './choices.js';

/** Eine Seite aus Elias Morrs Tagebuch (eine pro Epoche). */
export function diaryPage(
  n,
  done,
  intro = '|Im Staub liegt ein Fetzen Papier. Papier – hier, tausende Jahre bevor jemand Papier kennt.',
) {
  const S = game.S;
  if (S.flags['page_' + n]) return done();
  S.flags['page_' + n] = 1;
  store();
  sfx.secret();
  say(
    [
      intro,
      'Seite|„' + PAGES[n - 1] + '“',
      '|Du steckst die Seite ein. Im Menü unter „Tagebuch“ kannst du sie wieder lesen.',
    ],
    done,
  );
}
