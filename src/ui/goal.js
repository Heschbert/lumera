/**
 * Zielanzeige oben links unter den Herzen: das aktuelle Ziel der
 * Hauptgeschichte. Antippen öffnet den Reise-Überblick im Menü. Wechselt das
 * Ziel, leuchtet die Anzeige kurz auf.
 */
import { settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { mainProgress } from '../game/quests.js';
import { hudL, hudT } from '../render/view.js';
import { dlg } from './dialog.js';
import { el } from './dom.js';
import { openMenu } from './menu.js';
import { wheelOpen } from './itembar.js';

const hintBox = () => document.getElementById('hint');

let node = null,
  txt = null,
  lastText = null,
  glowT = 0;

export function initGoal() {
  txt = el('span', {});
  node = el(
    'button',
    {
      id: 'goal',
      class: 'hide',
      onclick: () => {
        if (game.state !== 'play' || dlg) return;
        game.state = 'map';
        openMenu('journey');
      },
    },
    el('i', {}, '★'),
    txt,
  );
  node.setAttribute('aria-label', 'Aktuelles Ziel, antippen für den Überblick');
  document.body.append(node);
}

/** Pro Bild aufrufen: Text, Sichtbarkeit und Aufleuchten aktualisieren. */
export function goalTick(dt) {
  if (!node) return;
  const show =
    settings.goal &&
    game.state === 'play' &&
    !dlg &&
    !game.boss &&
    !wheelOpen() &&
    game.S &&
    !(hintBox() && !hintBox().classList.contains('hide'));
  node.classList.toggle('hide', !show);
  if (show) {
    // direkt unter dem Herzkasten aus render/hud.js (gleiche Skalierung u)
    const u = Math.max(1, Math.min(1.4, innerHeight / 390));
    node.style.top = Math.round(hudT + 70 * u) + 'px';
    node.style.left = Math.round(hudL + 6 * u) + 'px';
  }
  if (!game.S) return;
  const cur = mainProgress(game.S).cur;
  const t = cur ? cur.short : 'Frei erkunden';
  if (t !== lastText) {
    if (lastText !== null) glowT = 5;
    lastText = t;
    txt.textContent = t;
  }
  if (glowT > 0) glowT -= dt;
  node.classList.toggle('new', glowT > 0);
}

/** Nach dem Laden eines Spielstands: nicht aufleuchten lassen. */
export function resetGoal() {
  lastText = null;
  glowT = 0;
}
