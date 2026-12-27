/**
 * Echo (Kapitel 6): Glitchs Kopie von Lio. Sie geht genau dort, wo Lio vor gut einer Sekunde war, und schlägt, wo er
 * geschlagen hat. Nur nach ihrem Schlag flimmert sie und ist zu treffen. Das Hologramm bringt sie durcheinander.
 */
import { sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from './combat.js';
import { move } from './physics.js';

const LAG = 1.1,
  OPEN = 1.5;
/** Lios letzte Schritte: { t, x, y, dir, hit }. */
let steps = [];
function record() {
  const P = game.P,
    last = steps[steps.length - 1];
  if (last && last.t > game.tm) steps = [];
  if (last?.t === game.tm) return;
  const hit = P.atk > 0 && !(last?.atk > 0);
  steps.push({ t: game.tm, x: P.x, y: P.y, dir: P.dir, atk: P.atk, hit });
  while (steps.length && steps[0].t < game.tm - 3) steps.shift();
}
export const torn = (e) => e.open > 0;

export function echoWard(e, src) {
  if (src === 'holo') {
    if (!torn(e)) floatTxt(e.x, e.y - 20, 'Bildstörung!', '#7af0ff');
    e.open = OPEN + 1;
    e.st = 'idle';
    return false;
  }
  if (torn(e) || src === 'bomb') return false;
  burst(e.x, e.y, '#ff5ab8', 8, 60, 0.3, 2);
  tone(980, 0.07, 'square', 0.02, -500);
  if (game.tm - (e.said ?? -9) > 2.5) {
    e.said = game.tm;
    floatTxt(e.x, e.y - 20, 'Er macht nach, was du tust', '#ffb8e0');
  }
  e.inv = 0.2;
  return true;
}

export function echoAI(e, dt, { dist }) {
  record();
  if (e.open > 0) {
    e.open -= dt;
    return;
  }
  if (e.st === 'wind') {
    if (e.tt > 0) return;
    e.st = 'idle';
    sfx.wind();
    const a = [Math.PI / 2, -Math.PI / 2, Math.PI, 0][e.face];
    e.slash = 0.22;
    const hx = e.x + Math.cos(a) * 14,
      hy = e.y + Math.sin(a) * 14;
    burst(hx, hy, '#7af0ff', 10, 70, 0.3, 2);
    if (Math.hypot(hx - game.P.x, hy - game.P.y) < 20) hurtPlayer(e.dmg, e.x, e.y);
    e.open = OPEN;
    return;
  }
  if (dist > 230) return;
  const at = steps.find((s) => s.t >= game.tm - LAG);
  if (!at) return;
  const dx = at.x - e.x,
    dy = at.y - e.y,
    d = Math.hypot(dx, dy);
  e.face = at.dir;
  e.walks = d > 2;
  if (d > 1) {
    const v = Math.min(d / dt, 112) * dt;
    move(e, (dx / d) * v, 0);
    move(e, 0, (dy / d) * v);
  }
  if (at.hit && game.tm - (e.cut ?? -9) > 0.6) {
    e.cut = game.tm;
    e.st = 'wind';
    e.tt = 0.28;
  }
}
