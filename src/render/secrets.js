/** Kleine Geheimnisse zeichnen: Sternschnuppe, Schlaf-Z über Lio (Ablauf: game/secrets.js). */
import { game } from '../core/state.js';
import { secretFx } from '../game/secrets.js';

/** Über allem zeichnen (Bildschirm-Koordinaten). */
export function drawSecrets(cx, w, h, toScreen) {
  const { star, still } = secretFx();
  if (star) {
    const k = star.t / 1.2;
    const x = (star.x + k * 0.35) * w,
      y = (star.y + k * 0.18) * h;
    const g = cx.createLinearGradient(x - w * 0.12, y - h * 0.06, x, y);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, `rgba(255,250,220,${1 - k * 0.6})`);
    cx.strokeStyle = g;
    cx.lineWidth = Math.max(2, h / 200);
    cx.beginPath();
    cx.moveTo(x - w * 0.12, y - h * 0.06);
    cx.lineTo(x, y);
    cx.stroke();
  }
  if (still > 20 && game.P && game.state === 'play') {
    const [sx, sy] = toScreen(game.P.x, game.P.y - 16);
    const t = (still - 20) % 3;
    cx.fillStyle = `rgba(255,255,255,${0.9 - t * 0.25})`;
    cx.font = `700 ${Math.round(h / 32)}px "Pixelify Sans"`;
    cx.textAlign = 'left';
    cx.fillText('z', sx + 6 + t * 6, sy - t * 8);
    if (t > 1) cx.fillText('Z', sx + 14 + t * 5, sy - 10 - t * 8);
  }
}
