/** Tagebuchseiten von Elias Morr: eine pro Epoche, Texte in `PAGES` (choices.js). */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { PAGES } from './choices.js';
import { showBanner } from './flow.js';

/** Eine Seite aus Elias Morrs Tagebuch (eine pro Epoche). */
export function diaryPage(n, done, intro = '|Im Staub liegt eine alte Tagebuchseite.') {
  const S = game.S;
  if (S.flags['page_' + n]) return done();
  S.flags['page_' + n] = 1;
  store();
  sfx.secret();
  // Die ersten beiden Seiten nur einstecken: Von Elias und Nova weiß man da noch nichts
  if (n <= 2) {
    showBanner('Alte Seite gefunden · Menü: Tagebuch', true);
    return done();
  }
  say(
    [
      intro,
      'Seite|„' + PAGES[n - 1] + '“',
      n === 3
        ? '|Jemand mit den Buchstaben E. M. schreibt über seine Tochter Nova. So heißt auch Morrhans Tochter! Heb diese Seiten gut auf. Du findest sie im Menü unter „Tagebuch“.'
        : '|Du steckst die Seite ein. Im Menü unter „Tagebuch“ kannst du alle Seiten lesen.',
    ],
    done,
  );
}
