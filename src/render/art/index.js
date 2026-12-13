/** Registriert alle Pixel-Art-Sprites. Einmal beim Start aufrufen. */
import { defineEnemies } from './enemies.js';
import { defineBosses } from './bosses.js';
import { defineHero } from './hero.js';
import { defineItems } from './items.js';
import { definePeople } from './people.js';

let done = false;
export function defineArt() {
  if (done) return;
  done = true;
  defineHero();
  defineEnemies();
  definePeople();
  defineBosses();
  defineItems();
}
