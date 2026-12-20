/**
 * Sichtbarer Abschluss von Aufgaben (#50): beobachtet den Aufgabenstand und
 * zeigt ein Band „Aufgabe erfüllt“ bzw. „Ziel erreicht“, sobald sich etwas
 * schließt. Wartet, bis kein Dialog mehr offen ist, damit man es auch sieht.
 */
import { sfx } from '../audio/audio.js';
import { game } from '../core/state.js';
import { introOn, moment } from '../render/fx.js';
import { CHAPTERS, mainProgress, questStatus } from './quests.js';

const SHOW = 3.4,
  SHOW_SIDE = 2.4;
let seenS = null,
  snap = null,
  mainKey = '',
  tick = 0;
const queue = [];

function snapshot(S) {
  const m = {};
  for (const q of questStatus(S)) m[q.id] = { f: q.finished, t: q.title, main: q.main, ep: q.ep };
  return m;
}

const stepKey = (mp) => mp.ch + ':' + mp.done;

/** Pro Bild aufrufen; prüft zweimal je Sekunde. */
export function questWatch(dt) {
  const S = game.S;
  if (!S || game.state !== 'play' || game.tut || game.arms) return;
  if (seenS !== S) {
    // neuer oder geladener Spielstand: nur den Stand merken, nichts melden
    seenS = S;
    snap = snapshot(S);
    mainKey = stepKey(mainProgress(S));
    queue.length = 0;
    game.questCard = null;
  }
  tick -= dt;
  if (tick <= 0) {
    tick = 0.5;
    const now = snapshot(S);
    let chapterDone = false;
    for (const [id, q] of Object.entries(now)) {
      const before = snap[id];
      if (!q.f || !before || before.f) continue;
      // Art der Meldung (#61): Nebenaufgabe dezent, Kapitel groß
      const chapter = !!(q.ep || q.main);
      if (chapter) chapterDone = true;
      queue.push({
        kind: chapter ? 'chapter' : 'side',
        head: chapter ? 'Kapitel abgeschlossen' : 'Nebenaufgabe erfüllt',
        t: q.t,
        big: chapter,
      });
    }
    snap = now;
    const mp = mainProgress(S);
    // letztes Kapitel geschafft: die ganze Geschichte ist abgeschlossen
    if (chapterDone && mp.ch >= CHAPTERS.length) {
      const last = queue.filter((n) => n.kind === 'chapter').pop();
      if (last) Object.assign(last, { kind: 'game', head: 'Geschichte abgeschlossen' });
    }
    const key = stepKey(mp);
    if (key !== mainKey) {
      const [ch, done] = mainKey.split(':').map(Number);
      // ein Hauptschritt mehr im selben Kapitel (Kapitelende meldet schon die Aufgabe)
      if (!chapterDone && mp.ch === ch && mp.done > done) {
        const last = mp.steps[mp.done - 1];
        queue.push({
          kind: 'step',
          head: 'Ziel erreicht',
          t: last ? last.short : CHAPTERS[mp.ch] || '',
          big: false,
        });
      }
      mainKey = key;
    }
  }
  const c = game.questCard;
  if (c) {
    c.life -= dt;
    if (c.life <= 0) game.questCard = null;
  } else if (queue.length && !game.dlg && !introOn()) {
    const n = queue.shift();
    game.questCard = {
      ...n,
      life: n.kind === 'side' ? SHOW_SIDE : SHOW,
      show: n.kind === 'side' ? SHOW_SIDE : SHOW,
    };
    if (n.big) {
      sfx.quest();
      moment('light');
      moment('level');
    } else sfx.step();
  }
}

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
