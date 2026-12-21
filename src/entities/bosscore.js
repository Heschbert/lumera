/**
 * Gemeinsamer Kern aller Endgegner (#73): Bosse sollen nach ihrer Vorstellung auch so wirken.
 * - Größer (Zeichnung ×1,5, Trefferzone ×1,4) und zäher (Leben ×1,55 / ×1,8 / ×2,05 nach Bedeutung).
 * - Zweite Phase ab halbem Leben (`e.p2`, sichtbar seit #31 mit „Zorn erwacht!“ und Glühen): jetzt
 *   handelt der Boss dann auch rund 30 % schneller, trifft härter und bebt beim Wechsel.
 * - Schockwelle in der zweiten Phase: ein roter Ring kündigt sie an (gut lesbar), dann trifft sie
 *   alles in der Nähe. Ausweichen: Abstand halten oder im richtigen Moment rollen.
 * Die eigenen Angriffsmuster der Bosse bleiben; dieser Kern legt sich nur darüber.
 */
import { tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { sfx } from '../audio/audio.js';
import { burst, floatTxt, hurtPlayer } from './combat.js';

const BOSS_SIZE = 1.5,
  BOSS_HIT = 1.4,
  BOSS_HP = 1.8,
  RAGE_SPEED = 1.3,
  WAVE_WARN = 0.9,
  WAVE_R = 46;

/** Beim Erzeugen eines Bosses: größer und zäher, je nach Bedeutung (`BOSS_TIER` 1–3). */
export function bossBuff(e, tier = 1) {
  e.scale = (e.scale || 1) * BOSS_SIZE;
  e.r = Math.round(e.r * BOSS_HIT);
  e.w = e.r * 2 - 2;
  e.h = e.r * 2 - 2;
  e.hp *= BOSS_HP + (tier - 2) * 0.25;
  e.max = e.hp;
  e.rage = 0;
  e.wave = 0;
  e.waveCd = 3.5;
}

/** Zeitfaktor für die KI: in der zweiten Phase läuft alles schneller. */
export const bossTime = (e) => (e.boss && e.p2 ? RAGE_SPEED : 1);

/**
 * Schwachstellen (#83): Jeder Boss trägt einen Panzer, an dem die Klinge abprallt (`ARMOR`).
 * Ein Treffer mit dem passenden Werkzeug (Quelle wie in `hitEnemy`: bomb, arrow, hook, boom) legt
 * ihn für `OPEN_T` Sekunden frei und lässt den Boss taumeln; dann trifft alles voll (`OPEN_MUL`).
 * Danach hält der Panzer `SHUT_T` Sekunden lang auch dem Werkzeug stand.
 * Die Bosse der Epochen verlangen nur Bomben oder Pfeile, die Lio sicher schon hat.
 * Der Schattenhüter (`dimmer`) hat seinen eigenen Schild und bleibt außen vor.
 */
export const WEAK = {
  golem: ['bomb'],
  wyrm: ['bomb'],
  hydra: ['arrow'],
  frostgolem: ['hook'],
  moorhydra: ['arrow'],
  rustking: ['bomb'],
  stormwyrm: ['boom', 'arrow'],
  mammoth: ['bomb'],
  taurox: ['arrow'],
  kraken: ['bomb'],
  automaton: ['arrow'],
  dynamo: ['arrow'],
  glitch: ['bomb'],
  umbra: ['arrow', 'bomb'],
};
export const ARMOR = 0.3,
  OPEN_T = 3,
  OPEN_MUL = 1.15,
  /** Nach dem Schließen hält der Panzer so lange auch dem Werkzeug stand (kein Dauer-Taumel). */
  SHUT_T = 3;
const TOOL_TXT = {
  bomb: 'Eine Bombe',
  arrow: 'Ein Pfeil',
  hook: 'Der Haken',
  boom: 'Der Wendeflügel',
};

/** Gilt der Panzer gerade? (offen nach Werkzeugtreffer oder wenn der Boss ohnehin benommen ist) */
export const armored = (e) => !!WEAK[e.t] && e.boss && !(e.open > 0) && e.st !== 'stun';

/** Hinweis, womit sich der Panzer dieses Bosses öffnen lässt. */
export const weakTip = (t) =>
  WEAK[t] &&
  `Die Klinge prallt am Panzer ab. ${TOOL_TXT[WEAK[t][0]]} legt die Schwachstelle frei – dann zuschlagen!`;

/** Schaden eines Treffers am Boss nach Panzer und Schwachstelle (aus `hitEnemy`). */
export function bossArmor(e, src, dmg) {
  const w = WEAK[e.t];
  if (!e.boss || !w) return dmg;
  if (w.includes(src) && !(e.shut > 0)) {
    if (!(e.open > 0)) {
      e.stun = Math.max(e.stun || 0, 0.9);
      floatTxt(e.x, e.y - e.r - 14, 'Schwachstelle!', '#ffd76a');
      burst(e.x, e.y, '#ffd76a', 26, 150, 0.6, 2.5);
      sfx.secret();
      game.shake = Math.max(game.shake || 0, 0.3);
    }
    e.open = OPEN_T;
    return dmg;
  }
  if (!armored(e)) return dmg * OPEN_MUL;
  e.clank = (e.clank || 0) + 1;
  if (!(game.tm - (e.clankAt ?? -9) < 1.2)) {
    e.clankAt = game.tm;
    floatTxt(e.x, e.y - e.r - 10, 'Abgeprallt', '#b8c4d8');
    tone(900, 0.08, 'square', 0.03, -300);
  }
  return dmg * ARMOR;
}

/** Jedes Bild für Bosse: Phasenwechsel und Schockwelle. */
export function bossTick(e, dt) {
  if (!e.boss || e.hp <= 0) return;
  if (e.open > 0) {
    e.open -= dt;
    if (e.open <= 0) {
      e.shut = SHUT_T;
      floatTxt(e.x, e.y - e.r - 10, 'Panzer schließt sich', '#b8c4d8');
    }
  } else if (e.shut > 0) e.shut -= dt;
  // Phasenwechsel (`e.p2` setzt combat.js beim Treffer): härter und kurz unverwundbar
  if (e.p2 && !e.rage) {
    e.rage = 1;
    e.dmg = (e.dmg || 2) + 1;
    e.inv = Math.max(e.inv, 1);
    e.waveCd = 1.5;
    game.shake = Math.max(game.shake || 0, 0.6);
  }
  if (!e.rage) return;
  if (e.wave > 0) {
    e.wave -= dt;
    if (e.wave <= 0) {
      // Aufschlag
      game.shake = Math.max(game.shake || 0, 0.35);
      tone(70, 0.35, 'sawtooth', 0.06, -30);
      burst(e.x, e.y, '#ff8a6a', 24, 160);
      const d = Math.hypot(game.P.x - e.x, game.P.y - e.y);
      if (d < WAVE_R + e.r && game.P.roll <= 0) hurtPlayer(e.dmg, e.x, e.y);
      e.waveCd = 3.2 + Math.random() * 1.6;
    }
    return;
  }
  e.waveCd -= dt;
  if (e.waveCd <= 0 && Math.hypot(game.P.x - e.x, game.P.y - e.y) < WAVE_R * 2.2) {
    e.wave = WAVE_WARN;
    tone(220, 0.5, 'triangle', 0.04, 140);
  }
}

/** Ankündigung der Schockwelle (im Weltkoordinatensystem, vor dem Boss gezeichnet). */
export function drawBossFx(cx, e) {
  if (!e.boss || e.hp <= 0) return;
  if (WEAK[e.t]) {
    // offen: goldener, pulsierender Ring; gepanzert: schwacher Stahlschimmer
    const open = !armored(e);
    const k = open ? 0.55 + 0.35 * Math.sin(game.tm * 14) : 0.18;
    cx.save();
    cx.strokeStyle = open ? `rgba(255,215,106,${k})` : `rgba(184,196,216,${k})`;
    cx.lineWidth = open ? 2 : 1;
    cx.beginPath();
    cx.ellipse(e.x, e.y + e.r * 0.5, e.r + 4, (e.r + 4) * 0.6, 0, 0, 7);
    cx.stroke();
    cx.restore();
  }
  if (!e.rage) return;
  if (e.wave > 0) {
    // Ring zieht sich zur Reichweite zusammen: je voller, desto näher der Aufschlag
    const k = 1 - e.wave / WAVE_WARN,
      R = WAVE_R + e.r;
    cx.save();
    cx.strokeStyle = `rgba(255,60,60,${0.35 + k * 0.5})`;
    cx.lineWidth = 2;
    cx.beginPath();
    cx.ellipse(e.x, e.y + e.r * 0.5, R, R * 0.6, 0, 0, 7);
    cx.stroke();
    cx.fillStyle = `rgba(255,60,60,${0.08 + k * 0.18})`;
    cx.beginPath();
    cx.ellipse(e.x, e.y + e.r * 0.5, R * k, R * 0.6 * k, 0, 0, 7);
    cx.fill();
    cx.restore();
  }
}
