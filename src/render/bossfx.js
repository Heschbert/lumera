/** Boss-Ringe: Schwachstelle offen/gepanzert und Ankündigung der Schockwelle (Logik: entities/bosscore.js). */
import { game } from '../core/state.js';
import { drawSteamArms } from './bossshots.js';
import { WAVE_R, WAVE_WARN, WEAK, armored } from '../entities/bosscore.js';

/** Ankündigung der Schockwelle (im Weltkoordinatensystem, vor dem Boss gezeichnet). */
export function drawBossFx(cx, e) {
  if (!e.boss || e.hp <= 0) return;
  if (e.sg?.dark && e.hide) return;
  drawSteamArms(e);
  if (e.st === 'wind' && (e.t === 'golem' || (e.t === 'mammoth' && e.mv === 'charge'))) {
    // Bahn des Sturmlaufs: Wer sie sieht, weiß, wohin er ausweicht
    cx.save();
    cx.translate(e.x, e.y + e.r * 0.4);
    cx.rotate(e.dir);
    const g = cx.createLinearGradient(0, 0, 130, 0),
      k = 0.3 + 0.2 * Math.sin(game.tm * 26);
    g.addColorStop(0, `rgba(255,70,50,${k})`);
    g.addColorStop(1, 'rgba(255,70,50,0)');
    cx.fillStyle = g;
    cx.fillRect(0, -e.r * 0.8, 130, e.r * 1.6);
    cx.restore();
  }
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
