/** Bilder der großen Spielszenen (`game/run.js`): `ground` unter den Figuren, `top` darüber,
 * `sky` erst nach der Dunkelheit (Wetter, das man auch im Dunkeln sieht). */
import { game } from '../core/state.js';
import { cataGround, cataTop } from './cata.js';
import { evaGround, evaTop } from './eva.js';
import { lairGround, lairTop } from './lair.js';
import { liedGround, liedTop } from './lied.js';
import { loreGround, loreTop } from './lore.js';
import { roofsGround, roofsTop } from './roofs.js';
import { tubeDoor, tubeGround, tubeTop } from './tube.js';
import { deerAtTemple, eveningHands, nightDust, woodGround, woodTop } from './wood.js';
import { stormGround, stormTop } from './storm.js';

const DRAW = {
  wood: [woodGround, woodTop],
  lair: [lairGround, lairTop],
  lied: [liedGround, liedTop],
  storm: [stormGround, null, stormTop],
  tube: [tubeGround, tubeTop],
  eva: [evaGround, evaTop],
  cata: [cataGround, cataTop],
  lore: [loreGround, loreTop],
  roofs: [roofsGround, roofsTop],
};

export function runGround(lights) {
  const r = game.run;
  if (!r && game.world.id === 'city') tubeDoor(lights);
  if (!r) deerAtTemple();
  eveningHands();
  if (r && r.w === game.world) DRAW[r.id]?.[0]?.(r, lights);
}
export function runTop(lights) {
  const r = game.run;
  if (r && r.w === game.world) DRAW[r.id]?.[1]?.(r, lights);
}
export function runSky() {
  nightDust();
  const r = game.run;
  if (r && r.w === game.world) DRAW[r.id]?.[2]?.(r);
}
