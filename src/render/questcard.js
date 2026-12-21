/** Aufgaben-Band oben in der Mitte (Zustand und Ablauf: game/questfx.js). */
import { game } from '../core/state.js';
import { SHOW } from '../game/questfx.js';

/** Das Band oben in der Mitte (aus drawHUD). */
export function drawQuestCard(cx, cv, u) {
  const c = game.questCard;
  if (!c) return;
  const age = (c.show || SHOW) - c.life;
  const side = c.kind === 'side',
    whole = c.kind === 'game',
    col = side ? '#a8c8f0' : '#ffd77a';
  const a = Math.min(1, age * 4, c.life * 2.5);
  const slide = (1 - Math.min(1, age * 3.5)) ** 2;
  const w = Math.min(cv.width * 0.75, (whole ? 480 : c.big ? 420 : side ? 280 : 340) * u),
    h = (whole ? 74 : c.big ? 64 : side ? 38 : 48) * u;
  const x = cv.width / 2,
    y = cv.height * 0.2 - slide * 40 * u;
  cx.save();
  cx.globalAlpha = a;
  // Lichtschein hinter dem Band
  const g = cx.createRadialGradient(x, y, 0, x, y, w * 0.7);
  g.addColorStop(
    0,
    whole
      ? 'rgba(255,215,122,.7)'
      : c.big
        ? 'rgba(255,215,122,.45)'
        : side
          ? 'rgba(168,200,240,.12)'
          : 'rgba(255,215,122,.25)',
  );
  g.addColorStop(1, 'rgba(255,215,122,0)');
  cx.fillStyle = g;
  cx.fillRect(x - w, y - w * 0.5, w * 2, w);
  // Band mit Schwalbenschwänzen
  const L = x - w / 2,
    R = x + w / 2,
    T = y - h / 2,
    B = y + h / 2,
    n = 14 * u;
  cx.beginPath();
  cx.moveTo(L - n, T);
  cx.lineTo(R + n, T);
  cx.lineTo(R, y);
  cx.lineTo(R + n, B);
  cx.lineTo(L - n, B);
  cx.lineTo(L, y);
  cx.closePath();
  cx.fillStyle = 'rgba(28,20,12,.88)';
  cx.fill();
  cx.lineWidth = 2 * u;
  cx.strokeStyle = col;
  cx.stroke();
  // Haken-Siegel links
  const sx = L + h * 0.55,
    r = h * 0.32,
    pop = 1 + Math.max(0, 0.35 - Math.abs(age - 0.35)) * 1.5;
  cx.beginPath();
  cx.arc(sx, y, r * pop, 0, Math.PI * 2);
  cx.fillStyle = col;
  cx.fill();
  cx.strokeStyle = '#3a2410';
  cx.lineWidth = 3 * u;
  cx.lineCap = 'round';
  cx.beginPath();
  cx.moveTo(sx - r * 0.45, y + r * 0.02);
  cx.lineTo(sx - r * 0.1, y + r * 0.38);
  cx.lineTo(sx + r * 0.5, y - r * 0.35);
  cx.stroke();
  // Text
  const tx = sx + r + 12 * u,
    maxW = R - tx - 6 * u;
  cx.textAlign = 'left';
  cx.textBaseline = 'middle';
  cx.fillStyle = col;
  cx.font = `700 ${(c.big ? 13 : side ? 10 : 11) * u}px "Pixelify Sans"`;
  cx.fillText(c.head.toUpperCase(), tx, y - h * 0.2, maxW);
  cx.fillStyle = '#fff6dc';
  cx.font = `700 ${(whole ? 21 : c.big ? 19 : side ? 13 : 15) * u}px "Pixelify Sans"`;
  cx.fillText(c.t, tx, y + h * 0.18, maxW);
  cx.restore();
}
