/**
 * Einstiegspunkt: startet das Spiel und treibt die Hauptschleife an.
 *
 * Pro Bildschirmbild: Zeitschritt berechnen → Spiel aktualisieren → zeichnen.
 * Läuft das Gerät zu langsam, wird die Render-Auflösung schrittweise gesenkt.
 */
import { fxTick, timeScale } from './render/fx.js';
import { musicTick } from './audio/audio.js';
import { game } from './core/state.js';
import { defineArt } from './render/art/index.js';
import { enterWorld, travel } from './game/flow.js';
import { genDungeonFull } from './game/rooms.js';
import { DUN } from './world/dungeons.js';
import { ED, mkEnemy } from './entities/enemies.js';
import { useItem } from './entities/player.js';
import { update } from './game/update.js';
import { openingOn, openingTick } from './game/opening.js';
import { render } from './render/scene.js';
import { resize, syncViewport, view } from './render/view.js';
import { dlg } from './ui/dialog.js';
import { sceneOn } from './game/beat.js';
import { renderTitle, startJump, title } from './ui/screens.js';
import { pendingJump } from './ui/jump.js';
import { applySettings, close as closeMenu, initMenu } from './ui/menu.js';
import { playIntro } from './ui/intro.js';
import { loadSettings } from './core/settings.js';
import { initGoal } from './ui/goal.js';
import { installErrorLog } from './core/log.js';

/** Längster Zeitschritt pro Bild (verhindert Sprünge nach Tab-Wechsel). */
const MAX_DT = 0.05;
/** Ab dieser mittleren Bildzeit (s) wird die Auflösung reduziert. */
const SLOW_FRAME = 0.0195;
const PERF_WINDOW = 90;

let last = performance.now();
let perfN = 0;
let perfT = 0;

/** Senkt die Render-Auflösung, wenn die letzten Bilder im Schnitt zu langsam waren. */
function adaptResolution(raw) {
  if (game.state !== 'play' || dlg || raw >= 0.2) return;
  perfN++;
  perfT += raw;
  if (perfN < PERF_WINDOW) return;
  if (perfT / perfN > SLOW_FRAME && view.dprCap > 1.01) {
    view.dprCap = Math.max(1, Math.min(window.devicePixelRatio || 1, view.dprCap) - 0.25);
    resize();
  }
  perfN = 0;
  perfT = 0;
}

/** Kinobalken: bei langen Gesprächen und Bühnenszenen; in kurzen Sätzen und Pausen dazwischen bleiben sie, wie sie sind. */
let bars = false;
function cinema() {
  if (!dlg && !sceneOn()) return (bars = false);
  if (game.stageFocus || dlg?.pages?.length >= 3) bars = true;
  return bars;
}

function frame(now) {
  const raw = (now - last) / 1000;
  const dt = Math.min(MAX_DT, raw);
  last = now;
  if (raw > 0 && raw < 0.5) view.fps += (1 / raw - view.fps) * 0.05;
  adaptResolution(raw);
  syncViewport();
  const onTitle = game.state === 'title' || (game.state === 'end' && !dlg && !game.P);
  if (onTitle || !game.P) {
    renderTitle(dt);
  } else if (openingOn()) {
    openingTick(dt);
    render();
  } else {
    fxTick(dt, cinema());
    update(dt * timeScale());
    // Tasten bleiben auch in den Atempausen einer Szene weg, sonst flackern sie zwischen den Sätzen
    document.body.classList.toggle('talk', !!dlg || sceneOn());
    document.body.classList.toggle('sail', !!game.sail);
    render();
  }
  musicTick();
  requestAnimationFrame(frame);
}

installErrorLog();
defineArt();
loadSettings();
initMenu({
  onClose: () => {
    game.state = 'play';
    closeMenu();
  },
  onTitle: () => title(),
});
initGoal();
applySettings();
resize();
title();
const jump = pendingJump();
if (jump) startJump(jump);
else playIntro();
requestAnimationFrame(frame);

// Frische Dateien nach Updates und Start ohne Netz (nicht in Tests/eingebettet).
if ('serviceWorker' in navigator && !navigator.webdriver && window.top === window) {
  navigator.serviceWorker.register('sw.js').catch(() => {
    /* ohne Service Worker weiter */
  });
}

// Test- und Entwicklerzugang, nur mit ?debug in der Adresse.
if (new URLSearchParams(location.search).has('debug')) {
  import('./debug/editor.js');
  window.__dbg = {
    get S() {
      return game.S;
    },
    get P() {
      return game.P;
    },
    get world() {
      return game.world;
    },
    get game() {
      return game;
    },
    DUN,
    view,
    ED,
    mkEnemy,
    useItem,
    update,
    enterOver(x, y) {
      enterWorld(game.over, x, y, 0);
    },
    /** Zeitreise in Epoche id (wie durch den Zeitstrudel). */
    travel(id) {
      travel(id);
    },
    enterDun(id) {
      const w = genDungeonFull(id);
      enterWorld(w, w.start.x, w.start.y, 1);
    },
    /** Held an Kachel (x, y) der aktuellen Welt setzen. */
    tp(x, y) {
      game.P.x = (x + 0.5) * 16;
      game.P.y = (y + 0.5) * 16;
    },
  };
}
