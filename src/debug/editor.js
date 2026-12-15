/**
 * Kleiner Karten-Editor, nur mit ?debug in der Adresse.
 *
 *  E        Editor an/aus
 *  [ / ]    Kachel wechseln
 *  Klick    Kachel unter dem Zeiger setzen (nur in dieser Sitzung)
 *  P        Änderungen als JSON in die Konsole (und, wenn erlaubt, in die Zwischenablage)
 *
 * Gedacht zum Ausprobieren von Rätseln und Wegen; dauerhafte Änderungen
 * gehören danach in world/overworld.js, world/regions.js oder world/dungeons.js.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { SC, cv } from '../render/view.js';
import { el } from '../ui/dom.js';
import * as T from '../world/tiles.js';

const NAMES = Object.entries(T)
  .filter(([, v]) => typeof v === 'number')
  .sort((a, b) => a[1] - b[1]);

const state = { on: false, i: 0, edits: [] };
const panel = el('div', { id: 'editor' });
panel.style.cssText =
  'position:fixed;z-index:20;left:50%;top:6px;transform:translateX(-50%);' +
  'background:#121527ee;color:#ffe9a8;font:600 13px Nunito,sans-serif;' +
  'padding:6px 12px;border-radius:10px;border:2px solid #e8c66a;display:none';
document.body.append(panel);

function show() {
  const [n, v] = NAMES[state.i];
  panel.style.display = state.on ? 'block' : 'none';
  panel.textContent = `Editor · Kachel ${v} (${n}) · [ ] wechseln · Klick setzt · P exportiert · ${state.edits.length} Änderungen`;
}

function toWorld(e) {
  const r = cv.getBoundingClientRect();
  const dpr = cv.width / r.width;
  const wx = game.cam.x + ((e.clientX - r.left) * dpr) / SC;
  const wy = game.cam.y + ((e.clientY - r.top) * dpr) / SC;
  return [Math.floor(wx / TS), Math.floor(wy / TS)];
}

addEventListener('keydown', (e) => {
  if (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return; // Tippen im Textfeld
  if (e.code === 'KeyE') {
    state.on = !state.on;
    show();
  } else if (state.on && (e.key === '[' || e.key === ']')) {
    state.i = (state.i + (e.key === ']' ? 1 : NAMES.length - 1)) % NAMES.length;
    show();
  } else if (state.on && e.code === 'KeyP') {
    const json = JSON.stringify(state.edits);
    console.log('Lumera-Editor:', json);
    navigator.clipboard?.writeText(json).catch(() => {});
  }
});

addEventListener(
  'pointerdown',
  (e) => {
    if (!state.on || !game.world || e.target.closest('button, #menu, #dlg, #editor')) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const [x, y] = toWorld(e);
    if (x < 0 || y < 0 || x >= game.world.w || y >= game.world.h) return;
    const t = NAMES[state.i][1];
    setTile(game.world, x, y, t);
    state.edits.push({ w: game.world.id, x, y, t });
    show();
  },
  true,
);
