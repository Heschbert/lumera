/**
 * Kleine Geheimnisse, die niemand erklärt:
 * - Mika, die Dorfkatze, lässt sich streicheln (und schläft nachts vor einer Haustür).
 * - Wer 100 Büsche schneidet, weckt den Buschgeist.
 * - Wer nachts auf der Oberwelt still steht, sieht eine Sternschnuppe.
 * - Steht Lio lange still, schläft er ein.
 * - Im Dezember schneit es im Dorf, und Ysolde freut sich aufs Lichterfest.
 */
import { sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { nightFactor } from '../render/tools.js';
import { VH, VW } from '../render/view.js';
import { dlg, say } from '../ui/dialog.js';

/** Mika: tagsüber am Brunnen, nachts auf einer Türschwelle. */
export const CAT_SPOTS = { day: [48.5, 63.5], night: [43.5, 56.5] };

export const isDecember = () => new Date().getMonth() === 11;

/** Mika an den richtigen Platz setzen (aus syncNpcs und jede Sekunde). */
export function placeCat(w = game.over) {
  const cat = w && w.npcs && w.npcs.find((n) => n.id === 'cat');
  if (!cat || !game.S) return;
  const [x, y] = nightFactor() > 0.5 ? CAT_SPOTS.night : CAT_SPOTS.day;
  cat.x = x;
  cat.y = y;
  cat.sleep = nightFactor() > 0.5;
}

const PET_LINES = [
  '|Mika schnurrt leise und reibt den Kopf an deiner Hand.',
  '|Mika rollt sich auf den Rücken. Eine Falle? Du streichelst vorsichtig den Bauch.',
  '|Mika blinzelt dich langsam an. Bei Katzen heißt das: Ich mag dich.',
  '|Mika schnurrt so laut, dass ein Spatz vom Dach flattert.',
];

/** Mika streicheln. */
export function talkCat(n) {
  const S = game.S;
  S.pets++;
  for (let i = 0; i < 6; i++)
    game.parts.push({
      x: n.x * TS + (Math.random() - 0.5) * 10,
      y: n.y * TS - 8,
      vx: (Math.random() - 0.5) * 20,
      vy: -25 - Math.random() * 15,
      life: 0.9,
      ml: 0.9,
      col: '#ff8aa8',
      sz: 2,
    });
  tone(90, 0.35, 'sine', 0.05, 70);
  if (n.sleep) {
    say(['|Mika schläft zusammengerollt auf der warmen Schwelle. Psst.']);
    return;
  }
  if (S.pets === 20) {
    S.sparks += 30;
    say(
      [
        '|Mika trabt davon und kommt mit etwas Glänzendem im Maul zurück.',
        '|Sie legt dir 30 Funken vor die Füße. Ein Geschenk – oder eine Bezahlung fürs Streicheln?',
      ],
      store,
    );
    return;
  }
  say([PET_LINES[S.pets % PET_LINES.length]], store);
}

/** Wird bei jedem geschnittenen Busch aufgerufen. */
export function bushCut(tx, ty) {
  const S = game.S;
  S.bushes++;
  if (S.bushes < 100 || S.flags.bushspirit) return;
  S.flags.bushspirit = true;
  const n = { id: 'bushspirit', x: tx + 0.5, y: ty + 0.5, name: 'Buschgeist', temp: 1 };
  game.world.npcs.push(n);
  burst(n.x * TS, n.y * TS, '#6fd06a', 30, 90);
  sfx.secret();
  say(
    [
      'Buschgeist|Hundert! HUNDERT Büsche! Weißt du, wie lange so ein Busch zum Wachsen braucht?',
      'Buschgeist|…Na gut. Die meisten wachsen ja nach. Und du hast dabei nie einen Baum angerührt.',
      'Buschgeist|Hier, nimm das. Das ist alles, was die Büsche in ihren Wurzeln versteckt hatten. Und jetzt: Schnipp-schnapp, weiter so.',
      '|Du erhältst 100 Funken!',
    ],
    () => {
      S.sparks += 100;
      game.world.npcs = game.world.npcs.filter((x) => x !== n);
      burst(n.x * TS, n.y * TS, '#6fd06a', 20, 70);
      store();
    },
  );
}

// ---------- Kleinigkeiten pro Bild ----------

let still = 0;
let star = null;
let catT = 0;

/** Jedes Bild im Spiel aufrufen. */
export function secretsTick(dt, moving) {
  const S = game.S;
  const over = game.world.id === 'over';
  // Stillstand: Zzz und Sternschnuppe
  still = moving || dlg || game.boss ? 0 : still + dt;
  if (over && still > 12 && nightFactor() > 0.8 && !star && Math.random() < dt * 0.4) {
    star = { t: 0, x: 0.2 + Math.random() * 0.5, y: 0.08 + Math.random() * 0.15 };
    tone(1800, 0.6, 'sine', 0.025, 2600);
  }
  if (star) {
    star.t += dt;
    if (star.t > 1.2) {
      star = null;
      if (!S.flags.wish) {
        S.flags.wish = true;
        S.sparks += 50;
        say(
          [
            '|Eine Sternschnuppe! Du schließt die Augen und wünschst dir etwas.',
            '|Als du sie wieder öffnest, glitzern 50 Funken im Gras. Wünsche werden in Lumera offenbar ernst genommen.',
          ],
          store,
        );
      }
    }
  }
  // Mika folgt der Tageszeit
  catT -= dt;
  if (catT <= 0 && over) {
    catT = 1;
    placeCat(game.world);
  }
  // Dezember: Schnee über dem Dorf und den Wiesen
  if (over && isDecember() && game.P.y < 76 * TS && Math.random() < dt * 30)
    game.parts.push({
      x: game.cam.x + Math.random() * VW,
      y: game.cam.y - 4,
      vx: -6 + Math.random() * 12,
      vy: 14 + Math.random() * 10,
      life: VH / 18,
      ml: VH / 18,
      col: 'rgba(255,255,255,.85)',
      sz: 1 + Math.random(),
      gr: 0,
    });
}

/** Über allem zeichnen (Bildschirm-Koordinaten). */
export function drawSecrets(cx, w, h, toScreen) {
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

/** Zeigt den Weihnachtsgruß von Ysolde (einmal pro Dezember-Besuch). */
let greeted = false;
export function decemberLine() {
  if (!isDecember() || greeted) return null;
  greeted = true;
  return 'Ysolde|Riechst du das, Lio? Schnee liegt in der Luft. Bald ist Lichterfest – dann stellt jedes Haus eine Kerze ins Fenster.';
}
