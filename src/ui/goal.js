/**
 * Zielanzeige oben links unter den Herzen: das aktuelle Ziel der
 * Hauptgeschichte. Antippen öffnet den Reise-Überblick im Menü. Wechselt das
 * Ziel, leuchtet die Anzeige kurz auf und wird dann langsam blass (#124), ebenso der Pfeil (`game.goalCalm`).
 */
import { settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { sceneOn } from '../game/beat.js';
import { pinnedStep } from '../game/goal.js';
import { solemn } from '../game/solemn.js';
import { curProgress, questStatus } from '../game/quests.js';
import { hudL, hudT } from '../render/view.js';
import { dlg } from './dialog.js';
import { el } from './dom.js';
import { openMenu } from './menu.js';
import { wheelOpen } from './itembar.js';

const hintBox = () => document.getElementById('hint');

let node = null,
  txt = null,
  lastText = null,
  glowT = 0,
  freshT = 0;

/** Sekunden in voller Stärke nach einem neuen Ziel oder nach dem Laden. */
const FRESH = 6;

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
        openMenu('quests', 'now');
      },
    },
    el('i', {}, '★'),
    txt,
  );
  node.setAttribute('aria-label', 'Aktuelles Ziel, antippen für den Überblick');
  document.body.append(node);
}

/** Zuletzt geschriebene Werte: das DOM wird nur bei Änderungen angefasst. */
const shown = { vis: null, pos: '', glow: null, calm: null };
let checkT = 0;

/**
 * Pro Bild aufrufen. Schreibt nur ins DOM, wenn sich etwas geändert hat, und
 * berechnet das Ziel höchstens viermal pro Sekunde – auf dem iPhone kostet
 * jeder Stil-Zugriff pro Bild spürbar Zeit.
 */
export function goalTick(dt) {
  if (!node) return;
  const hb = hintBox();
  const vis = !!(
    settings.goal &&
    game.state === 'play' &&
    !dlg &&
    !sceneOn() &&
    !game.boss &&
    !solemn() &&
    !wheelOpen() &&
    game.S &&
    !(hb && !hb.classList.contains('hide'))
  );
  if (vis !== shown.vis) {
    shown.vis = vis;
    node.classList.toggle('hide', !vis);
  }
  if (!vis || !game.S) return;
  // direkt unter dem Herzkasten aus render/hud.js (gleiche Skalierung u)
  const u = Math.max(1, Math.min(1.4, innerHeight / 390));
  const pos = Math.round(hudT + 70 * u) + ',' + Math.round(hudL + 6 * u);
  if (pos !== shown.pos) {
    shown.pos = pos;
    const [top, left] = pos.split(',');
    node.style.top = top + 'px';
    node.style.left = left + 'px';
  }
  checkT -= dt;
  if (checkT <= 0 || lastText === null) {
    checkT = 0.25;
    const cur = curProgress(game.S, game.over ? game.over.id : 'over').cur;
    const pin =
      settings.arrow && pinnedStep() ? questStatus(game.S).find((q) => q.id === game.pin) : null;
    const t = !settings.arrow
      ? 'Frei erkunden'
      : pin
        ? pin.title
        : cur
          ? cur.short
          : 'Frei erkunden';
    if (!!pin !== shown.pin) {
      shown.pin = !!pin;
      node.classList.toggle('side', shown.pin);
    }
    if (t !== lastText) {
      if (lastText !== null && settings.arrow) glowT = 5;
      freshT = FRESH;
      lastText = t;
      txt.textContent = t;
    }
  }
  if (shown.free !== !settings.arrow) {
    shown.free = !settings.arrow;
    node.classList.toggle('free', shown.free);
  }
  if (freshT > 0) freshT -= dt;
  const calm = freshT <= 0;
  if (calm !== shown.calm) {
    shown.calm = game.goalCalm = calm;
    node.classList.toggle('calm', calm);
  }
  if (glowT > 0) glowT -= dt;
  const glow = glowT > 0;
  if (glow !== shown.glow) {
    shown.glow = glow;
    node.classList.toggle('new', glow);
  }
}

/** Nach dem Laden eines Spielstands: nicht aufleuchten lassen. */
export function resetGoal() {
  lastText = null;
  glowT = 0;
  checkT = 0;
  freshT = FRESH;
}
