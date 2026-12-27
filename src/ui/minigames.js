/**
 * Spiele im Spiel (#58): verteilt auf die Szenen in `ui/games/`. Solange eine offen ist, steht die Welt still.
 */
import { game } from '../core/state.js';
import { fireGame } from './games/fire.js';
import { discGame } from './games/disc.js';
import { starsGame } from './games/stars.js';
import { valveGame } from './games/valve.js';
import { switchGame } from './games/switch.js';
import { codeGame } from './games/code.js';
import { landerGame } from './games/lander.js';
import { smokeGame } from './games/smoke.js';
import { punchGame } from './games/punch.js';
import { danceGame } from './games/dance.js';
import { riddleGame } from './games/riddle.js';
import { slotsGame } from './games/slots.js';
import { cardsGame } from './games/cards.js';
import { quizGame } from './games/quiz.js';

const GAMES = {
  slots: slotsGame,
  cards: cardsGame,
  dance: danceGame,
  fire: fireGame,
  disc: discGame,
  smoke: smokeGame,
  punch: punchGame,
  stars: starsGame,
  valve: valveGame,
  switch: switchGame,
  code: codeGame,
  lander: landerGame,
};

/** Öffnet ein Minispiel (mit Rückruf bei Erfolg; mit `onLose` endet es nach einer Niederlage). */
export function openMinigame(k, onWin, onLose) {
  if (game.state !== 'mini') GAMES[k](onWin, onLose);
}

/** Dr. Muntis Quiz; `onDone(right)` nach der letzten Frage. */
export function openQuiz(questions, onDone) {
  if (game.state !== 'mini') quizGame(questions, onDone);
}

/** Denkrätsel aus `world/riddlebook.js` öffnen (#129); `onWin(tips)`. */
export function openRiddle(id, onWin, opt) {
  if (game.state !== 'mini') riddleGame(id, onWin, opt);
}
