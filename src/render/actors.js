/** Zeichnen von Figuren und Objekten: Bewohner, Gegner, Truhen, Geschosse, Aufsammelbares. */
import { torn } from '../entities/echo.js';
import { openHoplit } from '../entities/hoplit.js';
import { cold } from '../entities/kessel.js';
import { hoplitFigure } from './cata.js';
import { kesselFigure } from './lore.js';
import { shardFigure } from './eva.js';
import { duskFigure } from './roofs.js';
import { grauFigure } from './wood.js';
import { chestWaits } from '../world/epochs.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { drawRiddleSpot } from './riddles.js';
import { ARCHER_SWAPS, KNIGHT_SWAPS, SLIME_SWAPS } from './art/enemies.js';
import { BOSS_SWAPS } from './art/bosses.js';
import { NPC_BODY, npcSwap } from './art/people.js';
import { drawHeart, drawItemIcon } from './hero.js';
import { RARITY } from '../game/loot.js';
import { OUTLINE, dirFromAngle, drawSprite, facingSprite } from './sprites.js';
import { puffImg } from './ships.js';
import { cx, view } from './view.js';
import { veiled } from '../entities/mist.js';
import { drawBossShot, drawEyes } from './bossshots.js';
import { dlg, pageState, speaking } from '../ui/dialog.js';

const DANCERS = new Set(['fenja', 'tarik', 'djflux', 'mark']);

/** Straßenmusik in Volthafen: Geige oder Trompete, dazu steigende Noten. */
function drawInstrument(n) {
  const T = game.tm;
  if (n.plays === 'violin') {
    cx.fillStyle = '#7a3a1a';
    cx.beginPath();
    cx.ellipse(-5, -3, 4, 2.4, -0.4, 0, 7);
    cx.fill();
    cx.fillRect(-13, -2, 6, 1.4);
    cx.strokeStyle = '#e8e0d0';
    cx.lineWidth = 0.9;
    const s = Math.sin(T * 6) * 5;
    cx.beginPath();
    cx.moveTo(-7 + s, -9);
    cx.lineTo(-1 + s, 3);
    cx.stroke();
  } else {
    cx.fillStyle = '#e0b040';
    cx.fillRect(4, -5, 9, 2);
    cx.beginPath();
    cx.moveTo(12, -8);
    cx.lineTo(17, -10);
    cx.lineTo(17, 2);
    cx.lineTo(12, 0);
    cx.fill();
  }
  cx.font = 'bold 8px sans-serif';
  for (let i = 0; i < 2; i++) {
    const p = (T * 0.45 + i * 0.5 + n.x) % 1;
    cx.fillStyle = `rgba(255,230,160,${1 - p})`;
    cx.fillText(
      i ? '♪' : '♫',
      (n.plays === 'violin' ? -12 : 14) + Math.sin(p * 6) * 4,
      -12 - p * 22,
    );
  }
}

/** Kleine Dinge der Szenen: Novas sieben Mondsteine, Miras halbe Muschelkette. */
function drawProp(k, x, y) {
  if (k === 'cart') return drawCart(x, y);
  if (k === 'chain') {
    // gerissene Schnur mit vier Muscheln
    cx.strokeStyle = '#6a3a2a';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.moveTo(x - 9, y + 2);
    cx.quadraticCurveTo(x, y + 10, x + 11, y + 1);
    cx.stroke();
    for (const [dx, dy, c] of [
      [-7, 3, '#ff8aa8'],
      [-2, 5.5, '#ffffff'],
      [3, 5.5, '#ffb07a'],
      [8, 3, '#ff8aa8'],
    ]) {
      cx.fillStyle = '#5a2a2a';
      cx.fillRect(x + dx - 2.4, y + dy - 2.4, 4.8, 4.8);
      cx.fillStyle = c;
      cx.fillRect(x + dx - 1.7, y + dy - 1.7, 3.4, 3.4);
    }
    return;
  }
  for (let i = 0; i < 7; i++) {
    const px = x - 13 + i * 4.3,
      py = y + 11;
    cx.fillStyle = 'rgba(0,0,0,.3)';
    cx.fillRect(px - 1.2, py + 1, 3.4, 1.2);
    cx.fillStyle = '#cfd8ff';
    cx.fillRect(px - 1, py - 1, 2.8, 2.4);
    cx.fillStyle = '#fff';
    cx.fillRect(px - 0.6, py - 0.8, 1, 0.8);
  }
}

/** Holzkarren mit Gittern, auf dem Pythera die Stadt verlässt. */
function drawCart(x, y) {
  const r = game.tm * 2;
  cx.fillStyle = 'rgba(0,0,0,.35)';
  cx.fillRect(x - 17, y + 9, 36, 4);
  cx.fillStyle = '#5a3a20';
  cx.fillRect(x - 17, y - 2, 34, 8);
  cx.fillStyle = '#7a5230';
  cx.fillRect(x - 17, y - 2, 34, 1.6);
  cx.fillRect(x + 17, y + 2, 12, 1.6);
  for (let k = 0; k < 6; k++) cx.fillRect(x - 17 + k * 6.4, y - 8, 1.6, 7);
  for (const a of [-10, 10]) {
    cx.strokeStyle = '#2a1a10';
    cx.lineWidth = 2;
    cx.beginPath();
    cx.arc(x + a, y + 6, 5.4, 0, 7);
    cx.moveTo(x + a + Math.cos(r) * 5, y + 6 + Math.sin(r) * 5);
    cx.lineTo(x + a - Math.cos(r) * 5, y + 6 - Math.sin(r) * 5);
    cx.moveTo(x + a - Math.sin(r) * 5, y + 6 + Math.cos(r) * 5);
    cx.lineTo(x + a + Math.sin(r) * 5, y + 6 - Math.cos(r) * 5);
    cx.stroke();
  }
}

export function drawNPC(n) {
  const x = n.x * TS,
    y = n.y * TS,
    s = n.kid ? 0.85 : 1,
    zeit = game.world.def?.epoch || game.world.id;
  if (n.prop) return drawProp(n.prop, x, y);
  cx.save();
  cx.translate(x, y);
  if (!view.OUTL) {
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(0, 7, 6, 2.2, 0, 0, 7);
    cx.fill();
  }
  // Wer gerade spricht, steht im warmen Licht, wippt beim Reden und lehnt sich zu Lio (#31)
  const talk = speaking(n) && pageState();
  if (talk) {
    const g = cx.createRadialGradient(0, 4, 1, 0, 4, 16);
    g.addColorStop(0, 'rgba(255,220,150,.32)');
    g.addColorStop(1, 'rgba(255,220,150,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.ellipse(0, 4, 16, 9, 0, 0, 7);
    cx.fill();
  }
  cx.scale(s, s);
  if (talk) {
    const hop = Math.max(0, 1 - talk.t * 4) * (talk.loud ? 4 : 1.5);
    const chat = talk.typing ? Math.abs(Math.sin(game.tm * 13)) * 0.8 : 0;
    cx.translate(0, -hop * Math.sin(Math.min(1, talk.t * 4) * Math.PI) - chat);
    const side = Math.sign(game.P.x - x) || 1;
    cx.translate(0, 8);
    cx.rotate(side * 0.05 * Math.min(1, talk.t * 5));
    cx.translate(0, -8);
  }
  if (n.id === 'nova' && zeit === 'space') drawProp('stones', 0, 0);
  const pose =
    (n.id === 'aldren' && game.aldrenDown) || (n.crew && !n.free)
      ? 'lie'
      : n.id === 'nova' && (!game.S.flags.sp_nova || game.novaKneel)
        ? 'kneel'
        : n.pose;
  if (pose === 'lie') cx.rotate(Math.PI / 2);
  else if (pose === 'kneel') {
    cx.translate(0, 8);
    cx.scale(1.04, 0.78);
    cx.translate(0, -8);
  }
  if (n.alpha) cx.globalAlpha = n.alpha;
  if (n.id === 'mirag') cx.globalAlpha = 0.8;
  // Tänzer in der BEIZ wippen im Takt
  const dancer = (game.world.club && DANCERS.has(n.id)) || n.plays;
  const b = dancer
    ? -Math.abs(Math.sin(game.tm * 6.5 + n.x)) * 3
    : n.walk
      ? -Math.abs(Math.sin(game.tm * 11)) * 1.6
      : n.hop
        ? -Math.abs(Math.sin(game.tm * 7 + n.x * 5 + n.y)) * n.hop * 5
        : Math.sin(game.tm * 2 + n.x) * 0.5;
  cx.translate(0, b);
  if (n.cat) {
    drawSprite(!n.sleep && Math.floor(game.tm * 1.5 + n.x) % 4 === 0 ? 'cat_1' : 'cat_0', 0, 8);
    if (n.sleep) {
      cx.fillStyle = 'rgba(255,255,255,.8)';
      cx.font = 'bold 6px "Pixelify Sans"';
      cx.fillText('z', 5 + ((game.tm * 3) % 3), -6 - ((game.tm * 4) % 6));
    }
    cx.restore();
    return;
  }
  if (n.wolf) {
    // Fenn in der Schlingfalle: zappelt, Seil zum Pflock
    cx.strokeStyle = '#a08050';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.moveTo(-10, 6);
    cx.lineTo(-3, 2);
    cx.stroke();
    cx.fillStyle = '#6a4a2a';
    cx.fillRect(-12, 3, 3, 5);
    drawSprite(Math.floor(game.tm * 4) % 2 ? 'wolf_1' : 'wolf_0', 0, 8, {
      flip: Math.floor(game.tm * 0.7) % 2 === 1,
    });
    cx.restore();
    return;
  }
  if (n.id === 'bushspirit') {
    drawSprite('bushspirit', 0, 4 + Math.sin(game.tm * 5) * 2);
    cx.restore();
    return;
  }
  if (n.id === 'shade') {
    drawShade({ x: n.x * TS, y: n.y * TS, st: 'wind', anim: 0 }, n.dir ?? 0, 0);
    cx.restore();
    return;
  }
  const sw = npcSwap(n);
  drawSprite(NPC_BODY[n.id] || 'npc_plain', 0, 8, { swap: sw, swapKey: n.id });
  if (zeit === 'stone' && n.id !== 'brick') {
    // Steinzeit: Fell über der Schulter, Knochen im Haar
    cx.fillStyle = '#b07a40';
    cx.beginPath();
    cx.moveTo(-5, -4);
    cx.lineTo(4, -5);
    cx.lineTo(5, 3);
    cx.lineTo(-5, 4);
    cx.closePath();
    cx.fill();
    cx.fillStyle = '#5a3a1a';
    for (const [x, y] of [
      [-3, -2],
      [1, -3],
      [2, 1],
      [-2, 2],
    ])
      cx.fillRect(x, y, 1.6, 1.2);
    cx.strokeStyle = '#8a5a2a';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.moveTo(-5, -4);
    cx.lineTo(5, 3);
    cx.stroke();
    if (n.id === 'bruk' || n.id === 'li') {
      cx.fillStyle = '#f4ecd8';
      cx.fillRect(-4, -16, 8, 1.6);
      cx.fillRect(-5, -17, 2, 3);
      cx.fillRect(3, -17, 2, 3);
    }
    if (n.id === 'bruk') {
      // Häuptlingsschmuck: Zahnkette
      cx.fillStyle = '#f4ecd8';
      for (let k = -3; k <= 3; k += 2) cx.fillRect(k, -6 + Math.abs(k) * 0.3, 1, 2);
    }
  }
  if (zeit === 'anti' && n.id !== 'brick' && !n.arm && n.pose !== 'lie') {
    // Antike: Toga über der linken Schulter, goldene Fibel, Lorbeer für Würdenträger
    cx.fillStyle = '#f4f1e8';
    cx.beginPath();
    cx.moveTo(-5, -5);
    cx.lineTo(-1, -6);
    cx.lineTo(5, 2);
    cx.lineTo(5, 5);
    cx.lineTo(1, 5);
    cx.closePath();
    cx.fill();
    cx.fillStyle = 'rgba(0,0,0,.12)';
    cx.fillRect(1, 0, 3, 1);
    cx.fillRect(-1, -3, 3, 1);
    cx.fillStyle = '#e0b050';
    cx.fillRect(-4, -6, 2, 2);
    if (n.id === 'thea' || n.id === 'sophron' || n.id === 'judge' || n.id === 'gruon') {
      cx.fillStyle = '#4a9a3a';
      for (let k = -5; k <= 5; k += 2) cx.fillRect(k - 0.5, -15 + Math.abs(k) * 0.35, 2, 1.6);
      cx.fillStyle = '#7ac050';
      for (let k = -4; k <= 4; k += 4) cx.fillRect(k, -16 + Math.abs(k) * 0.35, 1.4, 1.2);
    }
  }
  if (n.hop) {
    // Arme hoch: Jubel oder Wut
    cx.fillStyle = '#e8b088';
    const u = Math.sin(game.tm * 7 + n.x * 5) * 1.5;
    cx.fillRect(-7, -13 + u, 2, 7);
    cx.fillRect(5, -13 - u, 2, 7);
  }
  if (n.shield) {
    // Schild hoch über dem Kopf, darunter der Bronzerand
    cx.fillStyle = '#6a4a1a';
    cx.beginPath();
    cx.ellipse(1, -12, 11, 6.4, 0, 0, 7);
    cx.fill();
    cx.fillStyle = '#c89a48';
    cx.beginPath();
    cx.ellipse(1, -13, 10, 5.6, 0, 0, 7);
    cx.fill();
    cx.fillStyle = '#f0cf7a';
    cx.beginPath();
    cx.ellipse(-1, -14.4, 4, 1.8, 0, 0, 7);
    cx.fill();
  }
  if (n.hurt) {
    // Der Speer steckt in der Schulter
    cx.strokeStyle = '#6a4a2a';
    cx.lineWidth = 1.6;
    cx.beginPath();
    cx.moveTo(4, -5);
    cx.lineTo(19, -16);
    cx.stroke();
    cx.fillStyle = '#a01c24';
    cx.fillRect(2, -5, 4, 3);
    cx.fillRect(3, -2, 1.6, 5);
  }
  if (n.arm === 'spear') {
    // Wache: Helm mit Kamm und Speer
    cx.fillStyle = '#c89a48';
    cx.fillRect(-5, -16, 10, 3);
    cx.fillStyle = '#b03a2a';
    cx.fillRect(-1.5, -19, 3, 4);
    cx.fillStyle = '#6a4a2a';
    cx.fillRect(7, -17, 1.4, 23);
    cx.fillStyle = '#dfe6ee';
    cx.beginPath();
    cx.moveTo(5.8, -17);
    cx.lineTo(7.7, -22);
    cx.lineTo(9.6, -17);
    cx.fill();
  }
  // Epochen-Kleidung: Koordinaten relativ zum Kopf (Haaransatz bei -10)
  cx.save();
  cx.translate(0, 5);
  if (game.world.id === 'sea' && n.id !== 'brick') {
    // Seefahrt: Weste, Kragen, Hut je nach Beruf
    cx.fillStyle = '#f4f1e8';
    cx.fillRect(-3, -6, 6, 2);
    cx.fillStyle = 'rgba(0,0,0,.25)';
    cx.fillRect(-4, -3, 1, 7);
    cx.fillRect(3, -3, 1, 7);
    cx.fillStyle = '#e0b050';
    cx.fillRect(-1, -2, 1, 1);
    cx.fillRect(-1, 1, 1, 1);
    if (n.id === 'marena' || n.id === 'ottavio') {
      // Dreispitz
      cx.fillStyle = '#1a1a2a';
      cx.beginPath();
      cx.moveTo(-8, -14);
      cx.lineTo(0, -21);
      cx.lineTo(8, -14);
      cx.lineTo(0, -16);
      cx.closePath();
      cx.fill();
      cx.fillStyle = '#e0b050';
      cx.fillRect(-7, -15, 14, 1);
    } else if (n.id === 'grumo' || n.id === 'pimo') {
      // Matrosen-Kopftuch
      cx.fillStyle = '#c03a3a';
      cx.fillRect(-5, -17, 10, 3);
      cx.fillRect(4, -15, 3, 2);
    } else if (n.id === 'leona') {
      // Schutzbrille auf der Stirn
      cx.fillStyle = '#8a5a2a';
      cx.fillRect(-5, -15, 10, 1.4);
      cx.fillStyle = '#9ad8ff';
      cx.fillRect(-4, -16, 3, 2.4);
      cx.fillRect(1, -16, 3, 2.4);
    } else if (n.id === 'liana' || n.id === 'sabia') {
      // Barett
      cx.fillStyle = n.id === 'liana' ? '#3a6a9a' : '#8a3a6a';
      cx.beginPath();
      cx.ellipse(0, -16, 6, 2.4, -0.15, 0, 7);
      cx.fill();
    }
  }
  if (game.world.id === 'steam' && n.id !== 'brick') {
    // Industrie: Hemdkragen, Hosenträger, Hut je nach Beruf
    cx.fillStyle = '#f4f1e8';
    cx.fillRect(-3, -6, 6, 2);
    cx.fillStyle = 'rgba(30,20,10,.55)';
    cx.fillRect(-3, -4, 1, 8);
    cx.fillRect(2, -4, 1, 8);
    if (n.id === 'otto' || n.id === 'marlene') {
      // Zylinder
      cx.fillStyle = '#1a1a22';
      cx.fillRect(-7, -15, 14, 2);
      cx.fillRect(-4.5, -23, 9, 8);
      cx.fillStyle = n.id === 'otto' ? '#c8302a' : '#8a3a8a';
      cx.fillRect(-4.5, -17, 9, 1.5);
    } else if (n.id === 'gruber' || n.id === 'fritz') {
      // Schiebermütze
      cx.fillStyle = n.id === 'gruber' ? '#3a3a40' : '#6a5a40';
      cx.beginPath();
      cx.ellipse(0, -16, 6, 3, 0, Math.PI, 0);
      cx.fill();
      cx.fillRect(-1, -16, 8, 1.6);
      if (n.id === 'gruber') {
        // Grubenlampe
        cx.fillStyle = '#ffd060';
        cx.fillRect(-1, -19, 2, 2);
      }
    } else if (n.id === 'hedda') {
      // Schutzbrille auf der Stirn
      cx.fillStyle = '#5a3a1a';
      cx.fillRect(-5, -15, 10, 1.4);
      cx.fillStyle = '#c8963a';
      cx.fillRect(-4.5, -16.2, 3.4, 3);
      cx.fillRect(1.1, -16.2, 3.4, 3);
      cx.fillStyle = '#9ad8ff';
      cx.fillRect(-4, -15.7, 2.4, 2);
      cx.fillRect(1.6, -15.7, 2.4, 2);
    } else if (n.id === 'sabine') {
      // Haube
      cx.fillStyle = '#f4f1e8';
      cx.beginPath();
      cx.ellipse(0, -16, 6, 3, 0, Math.PI, 0);
      cx.fill();
    } else if (n.id === 'lili') {
      // Barett und Kamera
      cx.fillStyle = '#3a6a6a';
      cx.beginPath();
      cx.ellipse(0, -16, 6, 2.4, -0.15, 0, 7);
      cx.fill();
      cx.fillStyle = '#2a2018';
      cx.fillRect(3, -3, 5, 4);
      cx.fillStyle = '#8ab0c8';
      cx.fillRect(4.5, -2, 2, 2);
    }
  }
  if (game.world.id === 'elec' && n.id !== 'brick' && !n.id.startsWith('slum')) {
    // Zwanziger: Krawatte oder Perlenkette, Hüte je nach Person
    const lady = n.lady || ['nora', 'frieda', 'hanne', 'lotte', 'paula', 'ida'].includes(n.id);
    if (lady) {
      cx.fillStyle = '#f4f1e8';
      for (let k = -2; k <= 2; k++) cx.fillRect(k * 1.4 - 0.5, -5 + Math.abs(k) * -0.4, 1, 1);
    } else {
      cx.fillStyle = '#f4f1e8';
      cx.fillRect(-2, -6, 4, 2);
      cx.fillStyle = '#8a2a3a';
      cx.fillRect(-0.5, -5, 1.4, 6);
    }
    if (n.id === 'max' || n.id === 'emil' || n.id === 'kurt' || n.hat === 'bowler') {
      // Melone, Schirmmütze oder Hut mit Krempe
      cx.fillStyle = n.id === 'emil' ? '#2a3a5a' : '#2a2a30';
      cx.beginPath();
      cx.ellipse(0, -16, 5, 3.5, 0, Math.PI, 0);
      cx.fill();
      cx.fillRect(n.id === 'emil' ? 0 : -6, -16, n.id === 'emil' ? 7 : 12, 1.4);
      if (n.id === 'emil') {
        cx.fillStyle = '#e0b050';
        cx.fillRect(-1, -18, 2, 1.4);
      }
    } else if (n.id === 'lotte' || n.hat === 'band') {
      // Stirnband mit Feder
      cx.fillStyle = '#1a1a20';
      cx.fillRect(-5, -15, 10, 1.6);
      cx.fillStyle = '#f0e0a0';
      cx.fillRect(3, -21, 1.4, 6);
    } else if (n.id === 'frieda' || n.id === 'nora' || n.hat === 'cloche') {
      // Glockenhut bzw. Kopfhörer der Telefonistin
      if (n.id !== 'frieda') {
        cx.fillStyle = n.id === 'nora' ? '#3a5a7a' : n.col;
        cx.beginPath();
        cx.ellipse(0, -15, 6, 4, 0, Math.PI, 0);
        cx.fill();
      } else {
        cx.strokeStyle = '#2a2a30';
        cx.lineWidth = 1.2;
        cx.beginPath();
        cx.arc(0, -13, 6, Math.PI, 0);
        cx.stroke();
        cx.fillStyle = '#2a2a30';
        cx.fillRect(-7, -13, 2.4, 4);
        cx.fillRect(4.6, -13, 2.4, 4);
      }
    }
  }
  if (game.world.id === 'city' && n.id !== 'brick') {
    // Moderne: Kapuze, Helm, Kopfhörer oder Basecap
    if (n.id === 'lina' || n.id === 'jonas') {
      cx.fillStyle = n.id === 'lina' ? '#3a2a5a' : '#2a6a4a';
      cx.fillRect(-5, -6, 10, 2);
      cx.fillRect(-1, -4, 1, 3);
      cx.fillRect(1, -4, 1, 3);
    }
    if (n.id === 'ben') {
      cx.fillStyle = '#ffd040';
      cx.beginPath();
      cx.ellipse(0, -10, 6, 4, 0, Math.PI, 0);
      cx.fill();
      cx.fillRect(-7, -10.5, 14, 1.5);
      cx.fillStyle = '#c8ccd8';
      cx.fillRect(-4, -2, 8, 1);
    } else if (n.id === 'lina') {
      cx.fillStyle = '#e05a8a';
      cx.fillRect(-6, -8, 2, 4);
      cx.fillRect(4, -8, 2, 4);
      cx.fillStyle = '#2a2a30';
      cx.fillRect(-5, -11, 10, 1.2);
    } else if (n.id === 'jonas' || n.id === 'tom') {
      cx.fillStyle = n.id === 'tom' ? '#2a2a30' : '#d83a3a';
      cx.beginPath();
      cx.ellipse(0, -10, 5.5, 3.5, 0, Math.PI, 0);
      cx.fill();
      cx.fillRect(n.id === 'tom' ? -1 : -7, -10.5, 8, 1.6);
    } else if (n.id === 'kemal') {
      cx.fillStyle = '#f4f1e8';
      cx.fillRect(-4.5, -14, 9, 4);
    } else if (n.id === 'mia') {
      cx.fillStyle = '#1a1a20';
      cx.fillRect(5, -6, 2.6, 4);
      cx.fillStyle = '#9ad8ff';
      cx.fillRect(5.5, -5.5, 1.6, 3);
    }
  }
  if ((game.world.id === 'space' || game.world.inside === 'bruecke') && n.id !== 'brick') {
    if (n.id === 'robbi') {
      // Robbi: Roboterkopf mit Antenne und Leuchtaugen
      cx.fillStyle = '#c8ccd8';
      cx.beginPath();
      cx.roundRect(-6, -13, 12, 10, 3);
      cx.fill();
      cx.fillStyle = '#1a2038';
      cx.fillRect(-4.5, -10, 9, 4);
      cx.fillStyle = '#40e0ff';
      cx.fillRect(-3.5, -9, 2, 2);
      cx.fillRect(1.5, -9, 2, 2);
      cx.fillStyle = '#8a94a8';
      cx.fillRect(-0.5, -17, 1, 4);
      cx.fillStyle = Math.floor(game.tm * 3) % 2 ? '#ff4060' : '#ffd040';
      cx.fillRect(-1, -18, 2, 2);
    } else {
      // Zukunft: Anzugkragen und Funk-Headset
      cx.fillStyle = '#d8dce8';
      cx.fillRect(-5, -3, 10, 1.5);
      cx.fillStyle = '#40e0ff';
      cx.fillRect(-1, -3, 2, 1.5);
      cx.fillStyle = '#5a6478';
      cx.fillRect(-6, -8, 1.5, 4);
      cx.fillRect(-5.5, -4.5, 3, 1);
      if (n.id === 'sola') {
        cx.fillStyle = '#ffd040';
        cx.fillRect(2.5, -1, 2, 2);
      }
    }
  }
  cx.restore();
  if (n.id === 'mavi') {
    cx.fillStyle = '#ffd24a';
    cx.beginPath();
    cx.arc(0, -15, 1.8, 0, 7);
    cx.fill();
  }
  if (n.id === 'brick') {
    // Sonnenbrille, Headset, Anzug: viel zu modern für diese Zeit
    cx.fillStyle = '#050505';
    cx.fillRect(-5, -10, 10, 2.5);
    cx.fillStyle = '#4a4a5a';
    cx.fillRect(-4, -10, 3, 1);
    cx.fillRect(1.5, -10, 3, 1);
    cx.fillStyle = '#c0c0c8';
    cx.fillRect(5, -9, 1, 4);
    cx.fillStyle = '#e8e8f0';
    cx.fillRect(-1, -3, 2, 5);
  }
  if (n.id === 'djflux') {
    cx.strokeStyle = '#4ae0ff';
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.arc(0, -10, 6, Math.PI, 0);
    cx.stroke();
    cx.fillStyle = '#ff4ad0';
    cx.fillRect(-7, -10, 3, 4);
    cx.fillRect(4, -10, 3, 4);
  }
  if (n.id === 'pythera') {
    // Lorbeer und violett glimmende Augen: der Schattenkern wirkt schon
    cx.fillStyle = '#6a8a3a';
    cx.fillRect(-5, -13, 10, 1.5);
    cx.fillStyle = '#c070ff';
    cx.fillRect(-3, -9, 1.6, 1.4);
    cx.fillRect(1.4, -9, 1.6, 1.4);
  }
  if (n.id === 'emil' || n.id === 'auto1') {
    // Blechplatten und graue Augen: ein Mensch, der zur Maschine wurde
    cx.fillStyle = '#9aa0aa';
    cx.fillRect(-6, -4, 12, 3);
    cx.fillRect(-5, 2, 3, 4);
    cx.fillStyle = '#d8dce8';
    cx.fillRect(-3, -9, 1.6, 1.4);
    cx.fillRect(1.4, -9, 1.6, 1.4);
  }
  if (n.id === 'stahl') {
    // Zylinder und eiserne Hände
    cx.fillStyle = '#0a0a10';
    cx.fillRect(-5, -19, 10, 6);
    cx.fillRect(-7, -14, 14, 1.5);
    cx.fillStyle = '#8a8a94';
    cx.fillRect(-8, 1, 3, 3);
    cx.fillRect(5, 1, 3, 3);
  }
  if (n.id === 'varga') {
    // Zweispitz der Admiralin, goldene Epauletten, violette Kern-Augen
    cx.fillStyle = '#1a1a24';
    cx.fillRect(-7, -15, 14, 3);
    cx.fillRect(-3, -17, 6, 2);
    cx.fillStyle = '#ffd24a';
    cx.fillRect(-6, -3, 2.5, 1.5);
    cx.fillRect(3.5, -3, 2.5, 1.5);
    cx.fillStyle = '#c070ff';
    cx.fillRect(-3, -9, 1.6, 1.4);
    cx.fillRect(1.4, -9, 1.6, 1.4);
  }
  if (n.id === 'marena') {
    // Kopftuch und Harpune
    cx.fillStyle = '#a83a2a';
    cx.fillRect(-5, -14, 10, 2.5);
    cx.strokeStyle = '#8a6a4a';
    cx.lineWidth = 1.2;
    cx.beginPath();
    cx.moveTo(7, 8);
    cx.lineTo(7, -10);
    cx.stroke();
    cx.fillStyle = '#c8c8d0';
    cx.fillRect(6, -13, 2, 3);
  }
  if (n.plays) drawInstrument(n);
  if (n.id === 'nerea') {
    // Kette am Fuß
    cx.fillStyle = '#8a8a94';
    cx.fillRect(-4, 7, 8, 1.5);
  }
  if (n.id === 'talia0') {
    // Rundschild am Arm
    cx.fillStyle = '#b08a3a';
    cx.beginPath();
    cx.arc(-6, 2, 4, 0, 7);
    cx.fill();
    cx.fillStyle = '#7a5a20';
    cx.fillRect(-6.8, 1.2, 1.6, 1.6);
  }
  if (n.id === 'morrhan') {
    // Kapuze und zwei fahle Augen
    cx.fillStyle = '#15111e';
    cx.beginPath();
    cx.moveTo(-7, -4);
    cx.quadraticCurveTo(0, -20, 7, -4);
    cx.fill();
    cx.fillStyle = '#c8b8ff';
    cx.fillRect(-3, -9, 1.6, 1.4);
    cx.fillRect(1.4, -9, 1.6, 1.4);
  }
  if (n.id === 'ysolde' || (n.id === 'aldren' && !game.aldrenDown)) {
    cx.strokeStyle = '#8a5a32';
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(7, -8);
    cx.lineTo(7, 8);
    cx.stroke();
    cx.fillStyle = n.id === 'aldren' && game.S.flags.c0_grey ? '#555' : '#ffd77a';
    cx.beginPath();
    cx.arc(7, -9, 2, 0, 7);
    cx.fill();
  }
  if (n.core) {
    // Schattenkern: pocht schwarz in der Brust
    const k = 1 + Math.max(0, Math.sin(game.tm * 5)) * 0.35;
    for (const [r, c] of [
      [6, 'rgba(150,80,230,.3)'],
      [2.7, '#a060e0'],
      [1.8, '#05030a'],
    ]) {
      cx.fillStyle = c;
      cx.beginPath();
      cx.arc(0, 0, r * k, 0, 7);
      cx.fill();
    }
  }
  cx.restore();
}

/**
 * Namensschild über einer Figur: in Reichweite deutlich (heller Rand), etwas weiter weg
 * leise, damit man weiß, wer wer ist. Wer für die Hauptgeschichte gesucht wird, trägt Gold.
 */
export function npcPrompt(n) {
  const x = n.x * TS,
    y = n.y * TS;
  if (dlg || !n.name) return;
  const d = Math.hypot(game.P.x - x, game.P.y - y);
  const goal = game.goalNpc === n;
  if (d > (goal ? 120 : 56)) return;
  const close = d < 28;
  const a = close || goal ? 1 : Math.min(1, (56 - d) / 20) * 0.7;
  const by = y - (n.kid ? 23 : 26) + (close ? Math.sin(game.tm * 4) : 0);
  cx.save();
  cx.globalAlpha = a;
  cx.font = 'bold 7px "Pixelify Sans"';
  cx.textAlign = 'center';
  const w = cx.measureText(n.name).width + 8;
  cx.fillStyle = goal ? 'rgba(70,44,0,.88)' : 'rgba(20,20,40,.78)';
  cx.beginPath();
  cx.roundRect(x - w / 2, by, w, 10, 3);
  cx.fill();
  if (goal || close) {
    cx.strokeStyle = goal ? '#ffd77a' : 'rgba(255,215,122,.7)';
    cx.lineWidth = 0.8;
    cx.stroke();
  }
  cx.fillStyle = goal ? '#ffe7a0' : '#fff';
  cx.fillText(n.name, x, by + 7.5);
  cx.restore();
}

export function enemyShadow(e) {
  if (e.hp <= 0) return;
  if (e.hide) return;
  cx.fillStyle = e.fly ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.3)';
  cx.beginPath();
  if (e.fly) cx.ellipse(e.x, e.y + 10, e.r * 0.8, 2, 0, 0, 7);
  else cx.ellipse(e.x, e.y + e.r * 0.8, e.r * 0.9, e.r * 0.35, 0, 0, 7);
  cx.fill();
}

export function drawChest(c) {
  if (c.hidden && !game.S.cleared[game.world.id + ':' + c.hidden]) return;
  const x = c.x * TS,
    y = c.y * TS,
    op = game.S.opened[c.id];
  cx.save();
  cx.translate(x, y);
  if (c.rz || c.run) {
    drawRiddleSpot(cx, c.rz || c.run, op, chestWaits(c, game.S) ? null : game.tm + c.x);
    return cx.restore();
  }
  cx.fillStyle = 'rgba(0,0,0,.3)';
  cx.beginPath();
  cx.ellipse(0, 6, 8, 2.5, 0, 0, 7);
  cx.fill();
  cx.fillStyle = '#8a5226';
  cx.fillRect(-7, -3, 14, 9);
  cx.fillStyle = '#e8c66a';
  cx.fillRect(-7, -3, 14, 1.5);
  cx.fillRect(-7, 4.5, 14, 1.5);
  if (op) {
    cx.fillStyle = '#3a2410';
    cx.fillRect(-6, -5, 12, 3);
    cx.fillStyle = '#a8682e';
    cx.fillRect(-7, -10, 14, 5);
  } else {
    cx.fillStyle = '#a8682e';
    cx.beginPath();
    cx.roundRect(-7, -8, 14, 6, [4, 4, 0, 0]);
    cx.fill();
    cx.fillStyle = '#e8c66a';
    cx.fillRect(-1.5, -4, 3, 3.5);
    if (Math.sin(game.tm * 3 + c.x) > 0.7) {
      cx.fillStyle = 'rgba(255,255,255,.8)';
      cx.fillRect(4, -7, 1.5, 1.5);
    }
  }
  cx.restore();
}

/** Region eines Gegners für Farbvarianten. */
function regionOf(e) {
  const id = game.world.id;
  if (id !== 'over') return game.world.def ? game.world.def.pal : id;
  if (e.y > 76 * TS) return e.x < 62 * TS ? 'bog' : 'ruin';
  if (e.x > 100 * TS) return e.y < 50 * TS ? 'frost' : 'sky';
  if (e.x > 64 * TS && e.y > 50 * TS) return 'dune';
  if (e.x > 64 * TS && e.y < 48 * TS) return 'tide';
  if (e.y < 24 * TS && e.x > 38 * TS && e.x < 62 * TS) return 'ash';
  return 'moss';
}

/** Lios Schatten: dasselbe Gesicht, aber aus Dunkelheit und mit schwarzen Augen. */
const SHADE_LOOK = {
  h: '#1a1420',
  H: '#2a2232',
  k: '#0a0810',
  s: '#8a8498',
  S: '#6a6478',
  e: '#000000',
  w: '#000000',
  o: '#3a1a4a',
  O: '#22102c',
  t: '#1a1a2a',
  T: '#0e0e18',
  u: '#2a2a40',
  b: '#120a14',
  y: '#7a3aa0',
  p: '#141420',
  f: '#0a0a10',
};

/** Morrhan: grauer Bart, schwarzer Mantel, violette Augen. */
const MORRHAN_LOOK = {
  h: '#8a8a94',
  H: '#b8b8c0',
  k: '#5a5a64',
  s: '#c8b8a8',
  S: '#a08a7a',
  e: '#b04aff',
  w: '#e8c0ff',
  o: '#3a1a4a',
  O: '#22102c',
  t: '#1a1420',
  T: '#0e0a12',
  u: '#3a2a4a',
  b: '#5a2a6a',
  y: '#b04aff',
  p: '#141018',
  f: '#0a0a10',
};

/** Admiralin Varga: graues Haar, graue Uniform, der Kern in der Brust. */
const VARGA_LOOK = {
  h: '#c8c8cc',
  H: '#e8e8ec',
  k: '#8a8a92',
  s: '#e0c0a8',
  S: '#b8947c',
  e: '#2a2a3a',
  w: '#f0f0f4',
  o: '#3a3c46',
  O: '#26282f',
  t: '#5c5e6a',
  T: '#40424c',
  u: '#8a8c98',
  b: '#c8a040',
  y: '#c8a040',
  p: '#30323a',
  f: '#1c1c22',
};

/** Nebelgänger: im Nebel nur zwei matte Lichter; ohne Nebel ein ertrunkener Matrose. */
/** Echo: Lio aus Bildstörungen, in Streifen gegeneinander verschoben; nach dem Schlag zerrissen. */
function drawEcho(e, flash) {
  const T = game.tm,
    open = torn(e),
    spr = facingSprite('hero', e.face ?? 0, e.walks && !open ? Math.floor(e.anim * 6) : null),
    look = { t: '#ff5ab8', T: '#a82a78', u: '#ffc0e8', o: '#ffe8f8', p: '#6a2a9a', f: '#3a1a5a' };
  if (e.st === 'wind') cx.translate(Math.round(Math.sin(T * 60)), 0);
  for (let k = 0; k < 6; k++) {
    const off =
      (open ? 5 : 1.4) * Math.sin(T * (open ? 21 : 6) + k * 2.3) * (rndStep(T, k) > 0.45 ? 1 : 0);
    cx.save();
    cx.beginPath();
    cx.rect(-16, -20 + k * 5, 32, 5);
    cx.clip();
    drawSprite(spr.name, off, 8, { flip: spr.flip, flash, swap: look, swapKey: 'echo' });
    cx.restore();
  }
  cx.fillStyle = 'rgba(122,240,255,.35)';
  for (let k = 0; k < 4; k++) cx.fillRect(-8, -14 + ((T * 26 + k * 7) % 24), 16, 1);
  if (e.slash > 0) {
    e.slash -= 1 / 60;
    const a = [Math.PI / 2, -Math.PI / 2, Math.PI, 0][e.face];
    cx.strokeStyle = '#7af0ff';
    cx.lineWidth = 2.4;
    cx.beginPath();
    cx.arc(0, 0, 17, a - 0.9, a + 0.9);
    cx.stroke();
  }
}
const rndStep = (t, k) => {
  const s = Math.sin(Math.floor(t * 9) * 12.9 + k * 78.2) * 43758.5;
  return s - Math.floor(s);
};

function drawMist(e, faceDir, flash) {
  const T = game.tm,
    solid = !veiled(e);
  if (e.st === 'wind') cx.translate(Math.round(Math.sin(e.anim * 50)), 0);
  cx.globalAlpha *= solid ? 0.95 : 0.3;
  const spr = facingSprite('archer', faceDir, e.st === 'wind' ? null : Math.floor(e.anim * 4));
  drawSprite(spr.name, 0, 8, { flip: spr.flip, flash, swap: ARCHER_SWAPS.mist, swapKey: 'mist' });
  cx.globalAlpha = 1;
  if (solid) {
    // Wasser rinnt an ihm herab
    cx.fillStyle = 'rgba(170,214,232,.8)';
    for (let k = 0; k < 3; k++) cx.fillRect(-4 + k * 4, -4 + ((T * 16 + k * 5) % 12), 1, 2.4);
    return;
  }
  const img = puffImg();
  for (let k = 0; k < 4; k++) {
    const a = T * 0.7 + k * 1.6 + e.sx,
      r = 26 + Math.sin(T * 1.3 + k * 2) * 4;
    cx.drawImage(img, Math.cos(a) * 7 - r / 2, Math.sin(a) * 4 - 3 - r / 2, r, r);
  }
  cx.fillStyle = `rgba(190,240,255,${0.65 + Math.sin(T * 3 + e.sx) * 0.3})`;
  cx.fillRect(-3.4, -6, 1.8, 1.8);
  cx.fillRect(1.6, -6, 1.8, 1.8);
}

function drawVarga(e, faceDir, flash) {
  if (e.st === 'wind') cx.translate(Math.round(Math.sin(e.anim * 60)), 0);
  const still = ['wind', 'guard', 'call', 'open'].includes(e.st);
  const spr = facingSprite('hero', faceDir, still ? null : Math.floor(e.anim * 7));
  drawSprite(spr.name, 0, 8, { flip: spr.flip, flash, swap: VARGA_LOOK, swapKey: 'varga' });
  const T = game.tm;
  cx.fillStyle = `rgba(120,50,170,${0.65 + Math.sin(T * 7) * 0.3})`;
  cx.fillRect(-1.6, 0, 3.2, 3.2);
  // Säbel: gehoben, quer in Deckung oder gestreckt im Ausfall
  const a =
      e.st === 'call'
        ? -1.57
        : e.st === 'guard'
          ? e.la + 1.57
          : e.st === 'open'
            ? 1.2
            : (e.la ?? 0),
    out = e.st === 'lunge' ? 9 : e.st === 'guard' ? 7 : 5;
  const hx = e.st === 'guard' ? Math.cos(e.la) * out : Math.cos(a) * out,
    hy = (e.st === 'guard' ? Math.sin(e.la) * out : Math.sin(a) * out) - 1;
  cx.save();
  cx.translate(hx, hy);
  cx.rotate(a);
  const from = e.st === 'guard' ? -9 : 0;
  cx.strokeStyle = '#e8ecf4';
  cx.lineWidth = 1.8;
  cx.beginPath();
  cx.moveTo(from, 0);
  cx.quadraticCurveTo(from + 9, -2.4, from + 18, 0);
  cx.stroke();
  cx.fillStyle = '#c8a040';
  cx.fillRect(from - 1.4, -2.2, 2.2, 4.4);
  cx.restore();
  if (e.st === 'guard') {
    cx.strokeStyle = `rgba(232,240,255,${0.5 + Math.sin(T * 10) * 0.25})`;
    cx.lineWidth = 1.6;
    cx.beginPath();
    cx.arc(0, -1, 14, e.la - 0.9, e.la + 0.9);
    cx.stroke();
  }
  cx.lineWidth = 1;
}

function drawShade(e, faceDir, flash, look = SHADE_LOOK, key = 'shade') {
  const moving = e.st !== 'wind';
  cx.save();
  cx.globalCompositeOperation = 'lighter';
  cx.fillStyle = `rgba(120,60,180,${0.18 + Math.sin(game.tm * 4) * 0.06})`;
  cx.beginPath();
  cx.arc(0, -2, 13, 0, 7);
  cx.fill();
  cx.restore();
  if (e.st === 'wind') cx.translate(Math.round(Math.sin(e.anim * 60)), 0);
  const spr = facingSprite('hero', faceDir, moving ? Math.floor(e.anim * 7) : null);
  drawSprite(spr.name, 0, 8, { flip: spr.flip, flash, swap: look, swapKey: key });
  if (Math.random() < 0.3)
    game.parts.push({
      x: e.x + (Math.random() - 0.5) * 10,
      y: e.y + 4,
      vx: 0,
      vy: -18,
      life: 0.6,
      ml: 0.6,
      col: '#2a1a3a',
      sz: 2,
    });
}

export function drawEnemy(e) {
  cx.save();
  cx.translate(e.x, e.y);
  const a = e.anim;
  if (e.sg?.dark && e.hide) {
    drawEyes(e);
    return cx.restore();
  }
  if (e.t === 'morrhan' && e.hide) return cx.restore();
  if (e.fake) cx.globalAlpha = 0.78;
  if (e.hp <= 0) {
    const k = 1 - e.dead / 0.3;
    cx.globalAlpha = Math.max(0, 1 - k);
    cx.scale(1 + k * 0.6, 1 - k * 0.5);
    e.fl = 1;
  } else if (e.sq > 0) {
    cx.scale(1 + e.sq * 0.35, 1 - e.sq * 0.25);
  }
  if (e.st === 'wind') {
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.fillStyle = `rgba(255,60,40,${0.35 + Math.sin(game.tm * 40) * 0.25})`;
    cx.beginPath();
    cx.arc(0, 0, e.r + 5, 0, 7);
    cx.fill();
    cx.restore();
    cx.fillStyle = '#ff4a3a';
    cx.font = 'bold 10px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillText('!', 0, -e.r - 6);
  }
  if (!view.OUTL && !e.hide && !e.fly && e.ai !== 'storm') {
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(0, e.r * 0.8, e.r * 0.9, e.r * 0.35, 0, 0, 7);
    cx.fill();
  }
  if (!view.OUTL && e.fly) {
    cx.fillStyle = 'rgba(0,0,0,.2)';
    cx.beginPath();
    cx.ellipse(0, 10, e.r * 0.8, 2, 0, 0, 7);
    cx.fill();
  }
  if (e.stun > 0 && e.hp > 0) {
    for (let k = 0; k < 3; k++) {
      const an = game.tm * 5 + (k * 6.28) / 3;
      cx.fillStyle = k % 2 ? '#ffe9a8' : '#fff';
      cx.fillRect(Math.cos(an) * 7 - 1, -e.r * (e.scale || 1) - 6 + Math.sin(an) * 2, 2, 2);
    }
  }
  if (e.scale) cx.scale(e.scale, e.scale);
  const flash = e.fl > 0;
  const reg = e.reg || regionOf(e);
  const P = game.P;
  const faceDir = dirFromAngle(
    e.st === 'lunge' || e.st === 'wind' ? (e.la ?? e.dir) : Math.atan2(P.y - e.y, P.x - e.x),
  );
  switch (e.ai) {
    case 'shard':
      shardFigure(e, flash);
      break;
    case 'echo':
      drawEcho(e, flash);
      break;
    case 'dusk':
      duskFigure(e, flash);
      break;
    case 'kessel':
      kesselFigure(e, cold(e), flash);
      break;
    case 'hoplit':
      if (e.st === 'wind') cx.translate(Math.round(Math.sin(a * 50)), 0);
      if (flash) cx.globalAlpha *= 0.55;
      hoplitFigure(e.face ?? 1.57, a * (e.st === 'lunge' ? 9 : 4), openHoplit(e));
      break;
    case 'grau':
      grauFigure(e, flash);
      break;
    case 'wolf': {
      const left = Math.cos(e.st === 'lunge' ? e.dir : Math.atan2(P.y - e.y, P.x - e.x)) < 0;
      if (e.st === 'wind') cx.translate(Math.round(Math.sin(a * 50)), 1.5);
      cx.scale(1.25, 1.25);
      drawSprite(
        Math.floor(a * (e.st === 'lunge' || e.flee > 0 ? 13 : 5)) % 2 ? 'wolf_1' : 'wolf_0',
        0,
        6,
        {
          flash,
          flip: left !== e.flee > 0,
          swap: { g: '#7d8798', G: '#4b5464', w: '#d8e2ee', e: '#ffd23a', n: '#1a1e28' },
          swapKey: 'winter',
        },
      );
      break;
    }
    case 'mist':
      drawMist(e, faceDir, flash);
      break;
    case 'varga':
      drawVarga(e, faceDir, flash);
      break;
    case 'dummy': {
      // Strohpuppe im Übungshof: Pfahl, Strohleib, Sackkopf; wackelt bei Treffern
      cx.rotate(Math.sin(game.tm * 30) * 0.18 * Math.min(1, e.fl * 8));
      cx.fillStyle = '#6a4a2a';
      cx.fillRect(-1, -2, 2, 10);
      cx.fillRect(-6, -6, 12, 2);
      cx.fillStyle = flash ? '#fff' : '#c8a860';
      cx.beginPath();
      cx.ellipse(0, -3, 5, 6, 0, 0, 7);
      cx.fill();
      cx.fillStyle = flash ? '#fff' : '#d8c8a0';
      cx.beginPath();
      cx.arc(0, -11, 4, 0, 7);
      cx.fill();
      cx.strokeStyle = '#8a6a3a';
      cx.lineWidth = 1;
      cx.beginPath();
      cx.moveTo(-3, -4);
      cx.lineTo(3, -2);
      cx.moveTo(-3, -1);
      cx.lineTo(3, 1);
      cx.stroke();
      cx.fillStyle = '#3a2a1a';
      cx.fillRect(-2, -12, 1, 1);
      cx.fillRect(1, -12, 1, 1);
      break;
    }
    case 'slime': {
      const sq = e.hop > 0 ? Math.sin(((0.45 - e.hop) / 0.45) * Math.PI) : 0;
      cx.translate(0, -Math.round(sq * 6));
      const squash = e.hop > 0 ? sq < 0.25 : Math.floor(a * 2) % 2 === 1;
      if (e.t === 'crab') {
        drawSprite(squash ? 'crab_1' : 'crab_0', 0, 6, { flash });
        break;
      }
      if (e.t === 'rat') {
        const left = Math.cos(Math.atan2(P.y - e.y, P.x - e.x)) < 0;
        drawSprite(squash ? 'rat_1' : 'rat_0', 0, 6, { flash, flip: !left });
        break;
      }
      const sw = SLIME_SWAPS[reg];
      drawSprite(squash ? 'slime_1' : 'slime_0', 0, 6, { flash, swap: sw, swapKey: sw && reg });
      break;
    }
    case 'bat': {
      if (e.t === 'drone') {
        // Drohne: Rumpf mit vier surrenden Rotoren und rotem Auge
        cx.translate(0, Math.round(Math.sin(a * 5) * 1.5 - 6));
        cx.fillStyle = 'rgba(0,0,0,.15)';
        cx.fillRect(-7, 9, 14, 2);
        cx.strokeStyle = '#3a3c44';
        cx.lineWidth = 1.4;
        cx.beginPath();
        cx.moveTo(-6, -4);
        cx.lineTo(6, 4);
        cx.moveTo(6, -4);
        cx.lineTo(-6, 4);
        cx.stroke();
        for (const [rx, ry] of [
          [-6, -4],
          [6, -4],
          [-6, 4],
          [6, 4],
        ]) {
          cx.fillStyle = 'rgba(200,210,230,.55)';
          cx.fillRect(rx - 3.5 + Math.sin(a * 60 + rx) * 0.8, ry - 0.6, 7, 1.2);
        }
        cx.fillStyle = flash ? '#fff' : '#e8ecf4';
        cx.beginPath();
        cx.roundRect(-4, -3, 8, 6, 2);
        cx.fill();
        cx.fillStyle = '#ff3a3a';
        cx.fillRect(-1, -0.5, 2, 2);
        break;
      }
      if (e.t === 'spark') {
        // Funke: zuckende gelbe Kugel mit kleinen Blitzen
        cx.translate(0, Math.round(Math.sin(a * 6) * 2 - 4));
        cx.save();
        cx.globalCompositeOperation = 'lighter';
        cx.fillStyle = 'rgba(255,240,120,.3)';
        cx.beginPath();
        cx.arc(0, 0, 8, 0, 7);
        cx.fill();
        cx.restore();
        cx.fillStyle = flash ? '#fff' : '#ffe040';
        cx.beginPath();
        cx.arc(0, 0, 4, 0, 7);
        cx.fill();
        cx.fillStyle = '#fff';
        cx.fillRect(-1, -2, 2, 2);
        cx.strokeStyle = '#fff6a0';
        cx.lineWidth = 1;
        cx.beginPath();
        for (let k = 0; k < 3; k++) {
          const q = a * 9 + k * 2.1;
          cx.moveTo(Math.cos(q) * 4, Math.sin(q) * 4);
          cx.lineTo(Math.cos(q + 0.4) * 7, Math.sin(q + 0.4) * 7);
          cx.lineTo(Math.cos(q - 0.2) * 9, Math.sin(q - 0.2) * 9);
        }
        cx.stroke();
        cx.fillStyle = '#1a1010';
        cx.fillRect(-2, 0, 1, 1);
        cx.fillRect(1, 0, 1, 1);
        break;
      }
      cx.translate(0, Math.round(Math.sin(a * 6) * 2 - 4));
      drawSprite(Math.floor(a * 12) % 2 ? 'bat_1' : 'bat_0', 0, 2, { flash });
      break;
    }
    case 'knight':
    case 'archer': {
      if (e.t === 'shade') {
        drawShade(e, faceDir, flash);
        break;
      }
      const moving = e.st !== 'wind';
      const spr = facingSprite(e.ai, faceDir, moving ? Math.floor(a * 6) : null);
      const sw = (e.ai === 'knight' ? KNIGHT_SWAPS : ARCHER_SWAPS)[reg];
      if (e.st === 'wind') cx.translate(Math.round(Math.sin(a * 60)), 0);
      drawSprite(spr.name, 0, 8, { flip: spr.flip, flash, swap: sw, swapKey: sw && reg });
      break;
    }
    case 'wisp': {
      cx.translate(0, Math.round(Math.sin(a * 3) * 2 - 4));
      cx.save();
      cx.globalCompositeOperation = 'lighter';
      cx.fillStyle = 'rgba(127,224,208,.25)';
      cx.beginPath();
      cx.arc(0, -4, 9, 0, 7);
      cx.fill();
      cx.restore();
      drawSprite(Math.floor(a * 5) % 2 ? 'wisp_1' : 'wisp_0', 0, 4, { flash });
      break;
    }
    case 'morrhan':
    case 'warden': {
      if (e.t === 'morrhan') {
        drawShade(e, faceDir, flash, MORRHAN_LOOK, 'morrhan');
        break;
      }
      if (e.t === 'taurox') {
        // Stierkoloss: stampft, schaut zum Helden, zittert vor dem Ansturm
        const left = Math.cos(e.st === 'lunge' ? e.dir : Math.atan2(P.y - e.y, P.x - e.x)) < 0;
        if (e.st === 'wind') cx.translate(Math.round(Math.sin(a * 60) * 1.5), 0);
        const walk = e.st !== 'wind' && Math.floor(a * (e.st === 'lunge' ? 12 : 5)) % 2;
        drawSprite(walk ? 'taurox_1' : 'taurox_0', 0, 12, { flash, flip: left });
        break;
      }
      const moving = e.st !== 'wind';
      const spr = facingSprite('knight', faceDir, moving ? Math.floor(a * 5) : null);
      const sw = KNIGHT_SWAPS[e.reg || reg];
      if (e.st === 'wind') cx.translate(Math.round(Math.sin(a * 60)), 0);
      drawSprite(spr.name, 0, 8, {
        flip: spr.flip,
        flash,
        swap: sw,
        swapKey: sw && 'w' + (e.reg || reg),
      });
      break;
    }
    case 'cat': {
      // Säbelzahnkatze im eigenen Revier: duckt sich, springt lang, liegt benommen am Fels
      const left =
          Math.cos(e.st === 'lunge' || e.st === 'wind' ? e.dir : Math.atan2(P.y - e.y, P.x - e.x)) <
          0,
        low = e.st === 'wind' || e.st === 'rest';
      if (e.st === 'wind') cx.translate(Math.sin(a * 50) * 0.5, 0);
      drawSprite(
        low || e.home
          ? 'cat_up'
          : Math.floor(a * (e.st === 'lunge' ? 5 : 11)) % 2
            ? 'saber_1'
            : 'saber_0',
        0,
        5,
        { flash, flip: left },
      );
      break;
    }
    case 'scorp': {
      if (e.t === 'saber') {
        // Säbelzahnkatze: schaut zum Helden, duckt sich vor dem Sprung
        const left =
          Math.cos(e.st === 'dash' || e.st === 'wind' ? e.dir : Math.atan2(P.y - e.y, P.x - e.x)) <
          0;
        if (e.st === 'wind') cx.translate(0, 1);
        drawSprite(Math.floor(a * (e.st === 'dash' ? 14 : 5)) % 2 ? 'saber_1' : 'saber_0', 0, 6, {
          flash,
          flip: left,
        });
        break;
      }
      if (e.t === 'boar') {
        const left =
          Math.cos(e.st === 'dash' || e.st === 'wind' ? e.dir : Math.atan2(P.y - e.y, P.x - e.x)) <
          0;
        if (e.st === 'wind') cx.translate(Math.round(Math.sin(a * 50)), 0);
        drawSprite(Math.floor(a * (e.st === 'dash' ? 14 : 5)) % 2 ? 'boar_1' : 'boar_0', 0, 6, {
          flash,
          flip: left,
        });
        break;
      }
      drawSprite(Math.floor(a * 6) % 2 ? 'scorp_1' : 'scorp_0', 0, 6, { flash });
      break;
    }
    case 'frost':
      if (e.t === 'dynamo') {
        if (e.st === 'spin') cx.translate(Math.round(Math.sin(a * 30) * 2), 0);
        if (e.st === 'wind') cx.translate(Math.round(Math.sin(a * 60) * 1.5), 0);
        const walk = e.st === 'walk' || e.st === 'charge' || e.st === 'spin';
        const stun = e.st === 'stun';
        drawSprite(walk && Math.floor(a * 5) % 2 ? 'dynamo_1' : 'dynamo_0', 0, 14, {
          flash,
          swap: stun ? { b: '#6a7080', B: '#4a5060', y: '#888888', Y: '#666666' } : null,
          swapKey: stun ? 'stun' : '',
        });
        if (!stun && Math.floor(a * 8) % 3 === 0) {
          // Lichtbogen zwischen den Antennen
          cx.strokeStyle = '#fff6a0';
          cx.lineWidth = 1;
          cx.beginPath();
          cx.moveTo(-8, -7);
          for (let k = 1; k < 5; k++)
            cx.lineTo(-8 + k * 3.2, -9 - ((k * 7 + Math.floor(a * 20)) % 5));
          cx.lineTo(7, -7);
          cx.stroke();
        }
        if (stun) {
          cx.fillStyle = '#fff';
          for (let k = 0; k < 3; k++) {
            const aa = a * 5 + k * 2.1;
            cx.fillRect(Math.cos(aa) * 10 - 1, -12 + Math.sin(aa) * 3, 2, 2);
          }
        }
        break;
      }
      if (e.t === 'mammoth') {
        if (e.st === 'spin') cx.translate(Math.round(Math.sin(a * 30) * 2), 0);
        const sh = e.st === 'wind' ? Math.round(Math.sin(a * 60) * 1.5) : 0;
        cx.translate(sh, 0);
        const walk = e.st === 'walk' || e.st === 'charge' || e.st === 'spin';
        const left = Math.cos(e.st === 'charge' ? e.dir : Math.atan2(P.y - e.y, P.x - e.x)) < 0;
        // Der Schattenbär: Kroh, vom Schattenkern verschlungen (Spielwerte des alten Mammuts)
        drawSprite(walk && Math.floor(a * 5) % 2 ? 'bear_1' : 'bear_0', 0, 14, {
          flash,
          flip: left,
          swap: e.st === 'stun' ? { b: '#6a6270', l: '#8a8292', c: '#9a90b0' } : null,
          swapKey: e.st === 'stun' ? 'stun' : '',
        });
        if (e.st === 'stun') {
          cx.fillStyle = '#fff';
          for (let k = 0; k < 3; k++) {
            const aa = a * 5 + k * 2.1;
            cx.fillRect(Math.cos(aa) * 10 - 1, -24 + Math.sin(aa) * 3, 2, 2);
          }
        }
        break;
      }
    // falls through – Frostkoloss
    case 'golem': {
      if (e.st === 'spin') cx.scale(Math.cos(a * 18) < 0 ? -1 : 1, 1);
      const sh = e.st === 'wind' ? Math.round(Math.sin(a * 60) * 1.5) : 0;
      cx.translate(sh, 0);
      const walk = e.st === 'walk' || e.st === 'charge' || e.st === 'spin';
      const stun = e.st === 'stun';
      if (e.t === 'automaton') {
        // Dampfkoloss: zischt Dampf aus dem Schlot
        const left = Math.cos(Math.atan2(P.y - e.y, P.x - e.x)) < 0;
        drawSprite(walk && Math.floor(a * 5) % 2 ? 'automaton_1' : 'automaton_0', 0, 12, {
          flash,
          flip: left,
          swap: stun ? { e: '#555555', E: '#777777' } : null,
          swapKey: stun ? 'stun' : '',
        });
        cx.fillStyle = 'rgba(235,235,240,.55)';
        for (let k = 0; k < 3; k++) {
          const q = (a * 0.9 + k / 3) % 1;
          cx.beginPath();
          cx.arc((left ? 3 : -3) + Math.sin(q * 6 + k) * 2, -12 - q * 14, 2 + q * 3, 0, 7);
          cx.fill();
        }
        if (stun) {
          cx.fillStyle = '#fff';
          for (let k = 0; k < 3; k++) {
            const aa = a * 5 + k * 2.1;
            cx.fillRect(Math.cos(aa) * 10 - 1, -12 + Math.sin(aa) * 3, 2, 2);
          }
        }
        break;
      }
      const bs = BOSS_SWAPS[e.t];
      drawSprite(walk && Math.floor(a * 5) % 2 ? 'golem_1' : 'golem_0', 0, 12, {
        flash,
        swap: stun ? { ...bs, y: '#777777', Y: '#555555' } : bs,
        swapKey: (stun ? 'stun' : '') + (bs ? e.t : ''),
      });
      if (stun) {
        cx.fillStyle = '#fff';
        for (let k = 0; k < 3; k++) {
          const aa = a * 5 + k * 2.1;
          cx.fillRect(Math.cos(aa) * 10 - 1, -14 + Math.sin(aa) * 3, 2, 2);
        }
      }
      break;
    }
    case 'wyrm': {
      if (e.st === 'under') {
        cx.fillStyle = 'rgba(120,80,30,.45)';
        cx.beginPath();
        cx.ellipse(0, 4, 12, 5, 0, 0, 7);
        cx.fill();
        break;
      }
      const rise = e.st === 'rise' ? (0.5 - e.tt) / 0.5 : 1;
      cx.save();
      cx.beginPath();
      cx.rect(-20, -40, 40, 46);
      cx.clip();
      cx.translate(0, Math.round((1 - rise) * 30));
      drawSprite('wyrm', 0, 6, { flash, swap: BOSS_SWAPS[e.t], swapKey: e.t });
      cx.restore();
      cx.fillStyle = 'rgba(120,80,30,.45)';
      cx.beginPath();
      cx.ellipse(0, 6, 14, 4, 0, 0, 7);
      cx.fill();
      break;
    }
    case 'bog':
    case 'hydra': {
      if (e.t === 'glitch') {
        // Störgeist: schwebender Bildschirm mit Pixelgesicht und Bildfehlern
        cx.translate(0, Math.round(Math.sin(a * 2) * 3) - 6);
        const jit = Math.floor(a * 12) % 7 === 0 ? 3 : 0;
        cx.fillStyle = 'rgba(255,64,192,.25)';
        cx.fillRect(-22 + jit, -16, 44, 30);
        cx.fillStyle = OUTLINE;
        cx.fillRect(-21, -15, 42, 28);
        cx.fillStyle = flash ? '#fff' : '#2a2c38';
        cx.fillRect(-20, -14, 40, 26);
        cx.fillStyle = flash ? '#fff' : '#101828';
        cx.fillRect(-17, -11, 34, 20);
        // Bildfehler-Streifen
        for (let k = 0; k < 3; k++) {
          const yy = -11 + ((Math.floor(a * 9) * 7 + k * 6) % 19);
          cx.fillStyle = ['#ff40c0', '#40e0ff', '#f0f060'][k];
          cx.globalAlpha = 0.45;
          cx.fillRect(-17 + ((k * 5 + Math.floor(a * 13)) % 8), yy, 26 - k * 5, 1.5);
          cx.globalAlpha = 1;
        }
        // böses Pixelgesicht
        cx.fillStyle = '#ff40c0';
        cx.fillRect(-11, -6, 6, 4);
        cx.fillRect(5, -6, 6, 4);
        cx.fillStyle = '#fff';
        cx.fillRect(-9, -5, 2, 2);
        cx.fillRect(7, -5, 2, 2);
        cx.fillStyle = '#40e0ff';
        for (let k = 0; k < 6; k++) cx.fillRect(-9 + k * 3, 2 + (k % 2) * 2, 3, 2);
        // Antennen
        cx.strokeStyle = '#9aa0ac';
        cx.lineWidth = 1;
        cx.beginPath();
        cx.moveTo(-6, -15);
        cx.lineTo(-12, -24);
        cx.moveTo(6, -15);
        cx.lineTo(12, -24);
        cx.stroke();
        cx.fillStyle = Math.floor(a * 4) % 2 ? '#ff40c0' : '#40e0ff';
        cx.fillRect(-13, -26, 3, 3);
        cx.fillRect(10, -26, 3, 3);
        break;
      }
      if (e.t === 'kraken') {
        // Tiefenkrake: sechs wogende Arme um den Kopf, darunter Wellen
        for (let i = 0; i < 6; i++) {
          const side = i < 3 ? -1 : 1,
            k = i % 3,
            ph = a * 2.4 + i * 1.3;
          const x0 = side * (6 + k * 4),
            y0 = 2;
          const x1 = side * (16 + k * 6) + Math.sin(ph) * 4,
            y1 = -4 + k * 8 + Math.cos(ph) * 4;
          const x2 = side * (22 + k * 5) + Math.sin(ph + 1) * 6,
            y2 = 6 + k * 6 + Math.sin(ph * 1.3) * 5;
          for (const [lw, c] of [
            [6, OUTLINE],
            [4, flash ? '#fff' : '#b04a7a'],
          ]) {
            cx.strokeStyle = c;
            cx.lineWidth = lw;
            cx.lineCap = 'round';
            cx.beginPath();
            cx.moveTo(x0, y0);
            cx.quadraticCurveTo(x1, y1, x2, y2);
            cx.stroke();
          }
          cx.fillStyle = '#f0b0c8';
          cx.fillRect((x0 + x1) / 2 - 1, (y0 + y1) / 2, 1.6, 1.6);
          cx.fillRect((x1 + x2) / 2 - 1, (y1 + y2) / 2, 1.6, 1.6);
        }
        cx.lineCap = 'butt';
        drawSprite('kraken', 0, 6 + Math.round(Math.sin(a * 2) * 2), { flash });
        cx.fillStyle = 'rgba(200,240,255,.5)';
        cx.beginPath();
        cx.ellipse(0, 12, 26, 3, 0, 0, 7);
        cx.fill();
        break;
      }
      const hs = BOSS_SWAPS[e.t];
      let sink = 0;
      if (e.ai === 'bog') {
        if (e.st === 'under') {
          cx.fillStyle = 'rgba(60,90,30,.5)';
          cx.beginPath();
          cx.ellipse(0, 10, 16 + Math.sin(a * 6) * 2, 5, 0, 0, 7);
          cx.fill();
          break;
        }
        sink = e.st === 'sink' ? 1 - e.tt / 0.6 : e.st === 'rise' ? e.tt / 0.5 : 0;
        cx.save();
        cx.beginPath();
        cx.rect(-40, -60, 80, 74);
        cx.clip();
        cx.translate(0, Math.round(sink * 34));
      }
      drawSprite('hydra_body', 0, 10, { flash, swap: hs, swapKey: e.t });
      const heads =
        e.ai === 'bog' ? [[-14, 0, 14], [-8, 8], [0]][3 - (e.heads || 3)] : [-14, 0, 14];
      heads.forEach((hx, i) => {
        const yy = -14 + Math.sin(a * 3 + i) * 3;
        for (const [w, c] of [
          [7, OUTLINE],
          [5, flash ? '#fff' : hs ? hs.t : '#3f8faa'],
        ]) {
          cx.strokeStyle = c;
          cx.lineWidth = w;
          cx.beginPath();
          cx.moveTo(hx * 0.5, 6);
          cx.quadraticCurveTo(hx, -2, hx, yy + 3);
          cx.stroke();
        }
        drawSprite('hydra_head', hx, yy, { flash, swap: hs, swapKey: e.t });
      });
      if (e.ai === 'bog') cx.restore();
      cx.fillStyle = e.ai === 'bog' ? 'rgba(150,190,90,.5)' : 'rgba(200,240,255,.5)';
      cx.beginPath();
      cx.ellipse(0, 15, 22, 3, 0, 0, 7);
      cx.fill();
      break;
    }
    case 'storm': {
      if (e.hide) {
        // Schatten des Wurms in den Wolken
        const k = e.st === 'strike' ? 1 - e.tt / 0.75 : 0;
        cx.fillStyle = `rgba(20,10,50,${0.28 + k * 0.3})`;
        cx.beginPath();
        cx.ellipse(0, 8, 14 + k * 6, 5 + k * 2, 0, 0, 7);
        cx.fill();
        if (k > 0) {
          cx.strokeStyle = `rgba(255,246,160,${k})`;
          cx.lineWidth = 1.5;
          cx.beginPath();
          cx.ellipse(0, 8, 22 - k * 6, 8 - k * 2, 0, 0, 7);
          cx.stroke();
        }
        break;
      }
      cx.fillStyle = 'rgba(20,10,50,.35)';
      cx.beginPath();
      cx.ellipse(0, 8, 14, 5, 0, 0, 7);
      cx.fill();
      const drop = e.st === 'rise' ? e.tt / 0.25 : 0;
      cx.translate(0, Math.round(-drop * 60 + Math.sin(a * 3) * 1.5));
      if (e.mv === 'gust' && e.st === 'up') {
        cx.strokeStyle = 'rgba(230,240,255,.5)';
        cx.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          cx.beginPath();
          cx.arc(0, -6, 18 + k * 6 + ((a * 30) % 6), a * 4 + k, a * 4 + k + 2);
          cx.stroke();
        }
      }
      if (e.t === 'umbra') {
        // Schattenstern: schwarze Kugel mit violetter Korona und kreisenden Splittern
        const gl = cx.createRadialGradient(0, -6, 4, 0, -6, 24);
        gl.addColorStop(0, 'rgba(160,80,255,.55)');
        gl.addColorStop(1, 'rgba(160,80,255,0)');
        cx.fillStyle = gl;
        cx.beginPath();
        cx.arc(0, -6, 24, 0, 7);
        cx.fill();
        cx.fillStyle = OUTLINE;
        cx.beginPath();
        cx.arc(0, -6, 12, 0, 7);
        cx.fill();
        cx.fillStyle = flash ? '#fff' : '#0a0612';
        cx.beginPath();
        cx.arc(0, -6, 11, 0, 7);
        cx.fill();
        cx.strokeStyle = '#b070ff';
        cx.lineWidth = 1;
        cx.beginPath();
        cx.arc(0, -6, 11, 0, 7);
        cx.stroke();
        cx.fillStyle = '#ff5ae0';
        cx.fillRect(-5, -9, 3, 2);
        cx.fillRect(2, -9, 3, 2);
        for (let k = 0; k < 6; k++) {
          const q = a * 1.6 + (k / 6) * 6.28;
          cx.fillStyle = k % 2 ? '#d8b8ff' : '#7a40c8';
          cx.save();
          cx.translate(Math.cos(q) * 19, -6 + Math.sin(q) * 7);
          cx.rotate(q);
          cx.fillRect(-2, -1, 4, 2);
          cx.restore();
        }
        break;
      }
      drawSprite('wyrm', 0, 6, { flash, swap: BOSS_SWAPS[e.t], swapKey: e.t });
      break;
    }
    case 'dimmer': {
      cx.translate(0, Math.round(Math.sin(a * 3) * 2) - 6);
      const g = cx.createRadialGradient(0, 0, 2, 0, 0, 20);
      g.addColorStop(0, 'rgba(80,40,120,.6)');
      g.addColorStop(1, 'rgba(80,40,120,0)');
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(0, 0, 20, 0, 7);
      cx.fill();
      drawSprite(Math.floor(a * 4) % 2 ? 'dimmer_1' : 'dimmer_0', 0, 8, { flash });
      if (e.shield) {
        cx.strokeStyle = `rgba(176,106,255,${0.5 + Math.sin(a * 8) * 0.3})`;
        cx.lineWidth = 1.5;
        cx.beginPath();
        cx.arc(0, -2, 17, 0, 7);
        cx.stroke();
      }
      break;
    }
  }
  cx.restore();
  if (!e.boss && e.hp < e.max && e.hp > 0) {
    if (e.scale) {
      cx.fillStyle = 'rgba(0,0,0,.5)';
      cx.fillRect(e.x - 12, e.y - e.r - 14, 24, 3);
      cx.fillStyle = '#ffb24a';
      cx.fillRect(e.x - 12, e.y - e.r - 14, (24 * e.hp) / e.max, 3);
    } else {
      cx.fillStyle = 'rgba(0,0,0,.5)';
      cx.fillRect(e.x - 7, e.y - e.r - 8, 14, 2);
      cx.fillStyle = '#ff5a5a';
      cx.fillRect(e.x - 7, e.y - e.r - 8, (14 * e.hp) / e.max, 2);
    }
  }
}

/** Eisdorn, Eiszapfen und Blitz: Warnung am Boden, dann der Einschlag. */
function drawHazard(s) {
  const w = s.warn > 0;
  const k = w ? 1 - s.warn / s.wmax : 1;
  if (w) {
    const col = s.k === 'bolt' ? '255,240,120' : s.k === 'icicle' ? '20,30,60' : '30,70,140';
    cx.fillStyle = `rgba(${col},${0.15 + k * 0.35})`;
    cx.beginPath();
    cx.ellipse(0, 0, 4 + k * 7, 2 + k * 3, 0, 0, 7);
    cx.fill();
    // Zielring in voller Größe: zeigt früh, wo es gleich einschlägt (#31)
    cx.strokeStyle = `rgba(255,80,60,${0.35 + 0.45 * k * (0.6 + 0.4 * Math.sin(game.tm * 18))})`;
    cx.lineWidth = 1;
    cx.beginPath();
    cx.ellipse(0, 0, 11, 5, 0, 0, 7);
    cx.stroke();
    if (s.k === 'bolt' && Math.floor(game.tm * 14) % 2) {
      cx.strokeStyle = 'rgba(255,250,200,.8)';
      cx.lineWidth = 1;
      cx.beginPath();
      cx.ellipse(0, 0, 11, 5, 0, 0, 7);
      cx.stroke();
    }
    if (s.k === 'spike') {
      // Risse im Eis
      cx.strokeStyle = `rgba(20,50,110,${0.4 + k * 0.5})`;
      cx.lineWidth = 1;
      cx.beginPath();
      for (let i = 0; i < 4; i++) {
        const an = i * 1.57 + s.x;
        cx.moveTo(0, 0);
        cx.lineTo(Math.cos(an) * (3 + k * 6), Math.sin(an) * (2 + k * 3));
      }
      cx.stroke();
    }
    if (s.k === 'icicle' && s.warn < 0.3 && s.rock) {
      const y = -(s.warn / 0.3) * 70;
      cx.fillStyle = '#8a7058';
      cx.beginPath();
      cx.ellipse(0, y - 5, 5, 4, 0, 0, 7);
      cx.fill();
      cx.fillStyle = '#b09878';
      cx.fillRect(-2, y - 8, 3, 2);
      return;
    }
    if (s.k === 'icicle' && s.warn < 0.3) {
      const y = -(s.warn / 0.3) * 70;
      cx.fillStyle = '#d8f4ff';
      cx.beginPath();
      cx.moveTo(-3, y - 10);
      cx.lineTo(3, y - 10);
      cx.lineTo(0, y);
      cx.fill();
    }
    return;
  }
  const t = Math.max(0, s.life / 0.35);
  if (s.k === 'spike') {
    cx.fillStyle = s.rock ? '#a08a6a' : '#e8f8ff';
    cx.strokeStyle = s.rock ? '#4a3a2a' : '#1f3f70';
    cx.lineWidth = 1.2;
    for (const [dx, h] of [
      [-5, 10],
      [0, 15],
      [5, 9],
    ]) {
      cx.beginPath();
      cx.moveTo(dx - 3, 2);
      cx.lineTo(dx, 2 - h * Math.min(1, t * 2));
      cx.lineTo(dx + 3, 2);
      cx.closePath();
      cx.fill();
      cx.stroke();
    }
  } else if (s.k === 'icicle') {
    cx.fillStyle = s.rock ? `rgba(150,120,90,${t})` : `rgba(216,244,255,${t})`;
    for (let i = 0; i < 5; i++) {
      const an = i * 1.3;
      cx.fillRect(Math.cos(an) * (1 - t) * 10 - 1, Math.sin(an) * (1 - t) * 5 - 1, 3, 2);
    }
  } else {
    cx.globalAlpha = t;
    for (const [lw, c] of [
      [5, 'rgba(255,240,120,.5)'],
      [2, '#fffbe0'],
    ]) {
      cx.strokeStyle = c;
      cx.lineWidth = lw;
      cx.beginPath();
      cx.moveTo(0, 0);
      let y = 0;
      for (let i = 0; i < 6; i++) {
        y -= 22;
        cx.lineTo((Math.sin(s.x + i * 7.1 + game.tm * 30) * 6) | 0, y);
      }
      cx.stroke();
    }
    cx.globalAlpha = 1;
  }
}

export function drawShot(s) {
  cx.save();
  cx.translate(s.x, s.y);
  if (drawBossShot(s)) return cx.restore();
  if (s.k === 'arrow' || s.k === 'earrow') {
    cx.rotate(Math.atan2(s.vy, s.vx));
    cx.fillStyle = s.pl ? '#f0e0c0' : '#aab';
    cx.fillRect(-6, -0.7, 10, 1.4);
    cx.fillStyle = s.pl ? '#ff7a4a' : '#556';
    cx.beginPath();
    cx.moveTo(6, 0);
    cx.lineTo(3, -2.5);
    cx.lineTo(3, 2.5);
    cx.fill();
    cx.fillStyle = '#ddd';
    cx.fillRect(-7, -1.8, 2, 3.6);
  } else if (s.k === 'blade') {
    // Klinge aus Sand (Flammensegen)
    cx.rotate(Math.atan2(s.vy, s.vx));
    cx.globalAlpha = Math.min(1, s.life * 6);
    for (const [r, c] of [
      [9, 'rgba(232,190,110,.55)'],
      [7, '#fff0c0'],
    ]) {
      cx.fillStyle = c;
      cx.beginPath();
      cx.arc(-3, 0, r, -1.2, 1.2);
      cx.quadraticCurveTo(r * 0.45, 0, -3 + r * 0.36, -r * 0.93);
      cx.fill();
    }
  } else if (s.k === 'thrown') {
    cx.rotate(game.tm * 8);
    drawSprite('rock_held', 0, 4);
  } else if (s.k === 'spike' || s.k === 'icicle' || s.k === 'bolt') {
    drawHazard(s);
  } else if (s.k === 'glob') {
    const z = Math.sin(Math.min(1, s.t / s.lob) * Math.PI) * 40;
    cx.fillStyle = 'rgba(0,0,0,.3)';
    cx.beginPath();
    cx.ellipse(0, 2, 4, 1.6, 0, 0, 7);
    cx.fill();
    cx.fillStyle = '#6a8a2a';
    cx.beginPath();
    cx.arc(0, -z, 4, 0, 7);
    cx.fill();
    cx.fillStyle = '#c8f080';
    cx.fillRect(-2, -z - 2, 2, 2);
  } else if (s.k === 'puddle') {
    const f = Math.min(1, s.life / 0.6, (s.age || 0) * 4);
    cx.globalAlpha = f;
    cx.fillStyle = 'rgba(110,160,40,.55)';
    cx.beginPath();
    cx.ellipse(0, 0, 13, 6, 0, 0, 7);
    cx.fill();
    cx.fillStyle = 'rgba(190,240,110,.7)';
    for (let k = 0; k < 3; k++) {
      const ph = (game.tm * 1.5 + k * 0.33) % 1;
      cx.beginPath();
      cx.arc(-7 + k * 7, -ph * 3, 1 + ph * 1.2, 0, 7);
      cx.fill();
    }
    cx.globalAlpha = 1;
  } else if (s.k === 'rock') {
    cx.fillStyle = '#8a7a5a';
    cx.beginPath();
    cx.arc(0, 0, 3, 0, 7);
    cx.fill();
  } else {
    const g = cx.createRadialGradient(0, 0, 0, 0, 0, 6);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.4, s.col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(0, 0, 6, 0, 7);
    cx.fill();
  }
  cx.restore();
}

export function drawPick(p) {
  const b = Math.sin(p.t * 5) * 1.5;
  cx.save();
  // Wartender Hauptpreis (erst die übrige Beute einsammeln): blass
  if (p.wait) cx.globalAlpha = 0.4 + Math.sin(p.t * 3) * 0.1;
  cx.translate(p.x, p.y - 3 + b);
  cx.fillStyle = 'rgba(0,0,0,.25)';
  cx.beginPath();
  cx.ellipse(0, 6 - b, 4, 1.5, 0, 0, 7);
  cx.fill();
  if (p.k === 'spark') {
    cx.rotate(p.t * 2);
    cx.fillStyle = p.v > 1 ? '#7fd0ff' : '#ffd24a';
    cx.beginPath();
    cx.moveTo(0, -5);
    cx.lineTo(3, 0);
    cx.lineTo(0, 5);
    cx.lineTo(-3, 0);
    cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.7)';
    cx.fillRect(-1, -3, 1.5, 2);
  } else if (p.k === 'heart') drawHeart(cx, 0, 0, 0.75, 1);
  else if (p.k === 'bomb') drawItemIcon('bombs', 0.7);
  else if (p.k === 'arrow') {
    cx.rotate(-0.7);
    cx.fillStyle = '#f0e0c0';
    cx.fillRect(-5, -0.7, 9, 1.4);
    cx.fillStyle = '#ff7a4a';
    cx.beginPath();
    cx.moveTo(6, 0);
    cx.lineTo(3, -2.5);
    cx.lineTo(3, 2.5);
    cx.fill();
  } else if (p.k === 'loot') {
    // Beutel in der Farbe der Seltenheit; seltene Stücke werfen einen Lichtstrahl
    const col = RARITY[p.it.r].col;
    if (p.it.r >= 2) {
      cx.fillStyle = col;
      cx.globalAlpha = 0.25 + Math.sin(p.t * 4) * 0.1;
      cx.fillRect(-2, -40, 4, 40);
      cx.globalAlpha = 1;
    }
    cx.fillStyle = '#5a3a20';
    cx.beginPath();
    cx.ellipse(0, 1, 5, 4, 0, 0, 7);
    cx.fill();
    cx.fillRect(-2, -5, 4, 3);
    cx.strokeStyle = col;
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.ellipse(0, 1, 5, 4, 0, 0, 7);
    cx.stroke();
    cx.fillStyle = col;
    cx.fillRect(-3, -3, 6, 1.5);
  } else if (p.k === 'potion') {
    cx.fillStyle = '#e8ecf4';
    cx.fillRect(-1.5, -6, 3, 3);
    cx.fillStyle = '#d8283a';
    cx.beginPath();
    cx.arc(0, 0, 3.8, 0, 7);
    cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.6)';
    cx.fillRect(-2, -2, 1.5, 1.5);
  } else if (p.k === 'hc') {
    cx.scale(1.4, 1.4);
    drawHeart(cx, 0, 0, 1, 1);
  } else if (p.k === 'flame') {
    cx.scale(1.4, 1.4);
    drawItemIcon('flame', 1);
  } else drawItemIcon(p.k, 1);
  cx.restore();
}
