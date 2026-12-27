/** Lio fällt: Szene (render/death.js), dann die Tafel (ui/screens.js → fallScreen), dann Neustart. */
import { playScene, playSong, sfx } from '../audio/audio.js';
import { game } from '../core/state.js';
import { DEATH_T } from '../render/death.js';
import { fallScreen, fallStart, hideScreen } from '../ui/screens.js';
import { waitingBlessings } from './blessing.js';
import { enterWorld } from './flow.js';
import { failRun } from './run.js';
import { genDungeonFull } from './rooms.js';

/** Aus `hurtPlayer`, wenn das Leben auf 0 fällt. */
export function die() {
  // In den großen Spielszenen geht es am letzten Halt weiter (game/run.js)
  if (game.run) {
    game.S.hp = 1;
    return failRun('Noch einmal.');
  }
  game.state = 'dead';
  game.P.poison = 0;
  game.S.deaths++;
  const foe = game.ents.find((e) => e.boss && e.hp > 0),
    boss = !!foe;
  // Stürze am selben Endgegner zählen (`bossBite`)
  if (foe) game.fell = { t: foe.t, n: game.fell?.t === foe.t ? game.fell.n + 1 : 1 };
  // Lios Fall als kurze Szene (render/death.js), erst danach die Tafel
  game.death = { t: 0, boss };
  fallStart();
  game.shake = 0.5;
  playScene(null);
  playSong(null);
  sfx.die();
  setTimeout(() => fallScreen(boss, revive, waitingBlessings().length > 0), DEATH_T * 1000);
}

/** „Weiter“: zurück an den Anfang des Dungeons oder ins Dorf, immer mit vollem Leben (#95). */
function revive() {
  hideScreen();
  game.death = null;
  game.beats = [];
  game.S.hp = game.S.max;
  if (!game.world.ow && !game.world.inside) {
    const w = genDungeonFull(game.world.id);
    enterWorld(w, w.start.x, w.start.y, 1);
  } else {
    game.vortexIn = true;
    // manche Szenen legen fest, wo es weitergeht (`w.back`)
    const at = game.world.back || game.over.start;
    enterWorld(game.over, at.x, at.y, 0);
  }
  game.state = 'play';
}
