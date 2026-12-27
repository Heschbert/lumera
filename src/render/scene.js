/** Szene zusammensetzen: Welt, Figuren, Licht, Vignette und Effekte. */
import { drawBarks } from './barks.js';
import { lookOf } from './epochlook.js';
import { drawBossFx } from './bossfx.js';
import { drawDeath } from './death.js';
import { drawFxScreen, drawFxWorld, introOn, introView, setIntroPt } from './fx.js';
import { drawCompanion } from './companion.js';
import { drawSecrets } from './secrets.js';
import { RH, RW, TS } from '../core/config.js';
import { hash } from '../core/rng.js';
import { game } from '../core/state.js';
import { sceneOn } from '../game/beat.js';
import { dlg } from '../ui/dialog.js';
import {
  drawChest,
  drawEnemy,
  drawNPC,
  drawPick,
  drawShot,
  enemyShadow,
  npcPrompt,
} from './actors.js';
import { drawLayer, prewarmLayer } from './chunks.js';
import { drawHero, drawItemIcon, drawTrail, heroGlow } from './hero.js';
import { drawHUD } from './hud.js';
import { SC, SC0, VH, VW, cv, cx, LIGHT_DIV, lightC, lx, view } from './view.js';
import { BEA, CRYON, EN, EY, TO, TOL, TR, VOR, WA } from '../world/tiles.js';
import { darkness, drawTools } from './tools.js';
import { visibleNpcs } from '../game/story.js';
import { arenaFx, arenaGate } from './arena.js';
import { substationFx, substationSky, substationTall } from './substation.js';
import { aureliaFx, scrollsFx, thrownFx } from './aurelia.js';
import { bridgeFx, lumenSky, lumenTall } from './lumen.js';
import { museumFx } from './museum.js';
import { wrecksFx, wrecksTall } from './wrecks.js';
import { coastFx } from './coast.js';
import { voltFx, voltOn } from './voltnight.js';
import { volthafenFx, volthafenTall } from './volthafen.js';
import { drawOpeningScreen, drawOpeningWorld, openSea, openingLights } from './opening.js';
import { drawLair } from './lairs.js';
import { mossPale, paleTree } from './moss.js';
import { drawMemory, drawRift, drawVoid } from './memory.js';
import { fogFx, lanternOut, sinkFx, sinkTop } from './ships.js';
import { boatsFx, tideFx } from './drift.js';
import { hallFx } from './halls.js';
import { duskPools } from './roofs.js';
import { eveningStar } from './wood.js';
import { runGround, runSky, runTop } from './runs.js';
import { voyageFog, voyageSea } from './voyage.js';
import { kitFx, kitGround } from './kits.js';
import { bandFx, bandGround } from './band.js';
import { magnetFx, stromGround } from './strom.js';
import { drawBossGate } from './bossgate.js';
import { metroFx, metroGround } from './metro.js';
import { fireBurns, greyLevel } from '../world/epochs.js';
import { spaceAt } from '../world/space.js';
import { addHens } from './hens.js';
import { drawArmsScreen, drawArmsWorld, drawTutScreen, drawTutWorld } from './yard.js';

/** BEIZ: blinkende Tanzfläche und kreisende Scheinwerfer. */
function drawClub(w) {
  const fl = w.lm.find((l) => l.k === 'in_dance');
  if (fl) {
    const cols = ['#ff4ad0', '#4ae0ff', '#ffd24a', '#4ae0a0', '#9a6aff'];
    const beat = Math.floor(game.tm * 2.07);
    for (let y = 0; y < fl.ph; y++)
      for (let x = 0; x < fl.pw; x++) {
        const k = (x * 3 + y * 5 + beat) % cols.length;
        cx.globalAlpha = 0.35 + ((x + y + beat) % 2) * 0.25;
        cx.fillStyle = cols[k];
        cx.fillRect((fl.x + x) * TS + 1, (fl.y + y) * TS + 1, TS - 2, TS - 2);
      }
    cx.globalAlpha = 1;
  }
  cx.save();
  cx.globalCompositeOperation = 'lighter';
  // als BRICKS: mehr Scheinwerfer und eine Discokugel
  const big = !!game.S.flags.brick_club;
  for (let i = 0; i < (big ? 5 : 3); i++) {
    const a = game.tm * (0.7 + i * 0.25) + i * 2;
    const ox = (big ? 2 + i * 3.4 : 4 + i * 5) * TS,
      oy = TS;
    const ex = ox + Math.sin(a) * 90,
      ey = oy + 120 + Math.cos(a * 1.3) * 30;
    const gr = cx.createLinearGradient(ox, oy, ex, ey);
    const c = ['255,74,208', '74,224,255', '255,210,74'][i % 3];
    gr.addColorStop(0, `rgba(${c},.35)`);
    gr.addColorStop(1, `rgba(${c},0)`);
    cx.fillStyle = gr;
    cx.beginPath();
    cx.moveTo(ox, oy);
    cx.lineTo(ex - 18, ey);
    cx.lineTo(ex + 18, ey);
    cx.closePath();
    cx.fill();
  }
  if (big) {
    const bx = 8 * TS,
      by = 3.6 * TS;
    for (let n = 0; n < 14; n++) {
      const a = game.tm * 0.6 + n * 0.45;
      cx.fillStyle = 'rgba(255,255,255,.5)';
      cx.fillRect(
        bx + Math.cos(a) * (30 + ((n * 17) % 60)),
        by + 20 + Math.sin(a * 1.3) * (14 + ((n * 11) % 40)),
        2,
        2,
      );
    }
    cx.fillStyle = 'rgba(200,215,240,.85)';
    cx.beginPath();
    cx.arc(bx, by, 6, 0, 7);
    cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.9)';
    for (let n = 0; n < 5; n++)
      cx.fillRect(bx - 4 + ((n * 3 + game.tm * 5) % 8), by - 3 + ((n * 2) % 6), 1.5, 1.5);
  }
  cx.restore();
}

/** Zeitstrudel: wirbelnde Arme um ein schwarzes Herz, mit leuchtendem Rand. */
function drawVortex(x, y) {
  const t = game.tm;
  cx.save();
  cx.translate(x, y);
  const g = cx.createRadialGradient(0, 0, 2, 0, 0, 16);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.45, 'rgba(40,10,70,.9)');
  g.addColorStop(0.8, 'rgba(120,60,220,.45)');
  g.addColorStop(1, 'rgba(120,60,220,0)');
  cx.fillStyle = g;
  cx.beginPath();
  cx.ellipse(0, 0, 16, 11, 0, 0, 7);
  cx.fill();
  cx.lineWidth = 1.3;
  for (let a = 0; a < 4; a++) {
    cx.strokeStyle = a % 2 ? 'rgba(127,224,255,.75)' : 'rgba(255,122,228,.7)';
    cx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const r = 2 + i * 0.95,
        an = -t * 3 + a * 1.57 + i * 0.32;
      const px = Math.cos(an) * r,
        py = Math.sin(an) * r * 0.68;
      if (i) cx.lineTo(px, py);
      else cx.moveTo(px, py);
    }
    cx.stroke();
  }
  for (let k = 0; k < 6; k++) {
    const ph = (t * 0.7 + k / 6) % 1,
      an = k * 1.05 + t * 2;
    cx.fillStyle = `rgba(230,210,255,${ph})`;
    cx.fillRect(Math.cos(an) * 18 * (1 - ph), Math.sin(an) * 12 * (1 - ph), 1.4, 1.4);
  }
  cx.fillStyle = '#000';
  cx.beginPath();
  cx.ellipse(0, 0, 3.5, 2.5, 0, 0, 7);
  cx.fill();
  cx.restore();
}

function drawWorld() {
  const w = game.world;
  const sx = Math.max(0, game.cam.x),
    sy = Math.max(0, game.cam.y),
    ex = Math.min(w.w * TS, game.cam.x + VW),
    ey = Math.min(w.h * TS, game.cam.y + VH);
  // der Waldpfad ist ganz gemalt (render/forest.js)
  if (ex > sx && ey > sy && w.id !== 'wood') {
    drawLayer(w, sx, sy, ex, ey);
    prewarmLayer(w, sx, sy, ex, ey);
  }
  coastFx(w, sx, sy, ex, ey);
  metroGround(w);
  const lights = [];
  drawLair(lights);
  drawRift();
  drawVoid();
  drawOpeningWorld();
  sinkFx();
  tideFx(lights);
  hallFx(lights);
  runGround(lights);
  duskPools(lights);
  boatsFx(lights);
  voyageSea();
  // water shimmer + torches + entrances
  const tx0 = Math.floor(sx / TS),
    ty0 = Math.floor(sy / TS),
    tx1 = Math.ceil(ex / TS),
    ty1 = Math.ceil(ey / TS);
  drawBossGate(lights);
  stromGround(sx, sy, ex, ey, lights);
  bandGround(sx, sy, ex, ey, lights);
  kitGround(sx, sy, ex, ey, lights);
  for (let y = ty0; y < ty1; y++)
    for (let x = tx0; x < tx1; x++) {
      const t = w.t[y * w.w + x];
      if (t === WA) {
        const ph = game.tm * 0.7 + x * 0.7 + y * 1.3;
        cx.fillStyle = 'rgba(255,255,255,.12)';
        cx.fillRect(x * TS + 4 + Math.sin(ph) * 3, y * TS + 5 + Math.cos(ph * 0.7) * 1, 5, 1);
        cx.fillRect(x * TS + 9 + Math.cos(ph) * 3, y * TS + 11, 4, 1);
      } else if (t === TO || t === TOL) {
        const fx = x * TS + 8,
          fy = y * TS + (t === TOL ? 2 : 4);
        drawFlameFx(fx, fy, t === TOL ? 0.8 : 1, w.pal && t === TO ? w.pal.ac : '#ffb24a');
        lights.push([fx, fy, 60]);
      } else if (t === BEA) {
        const b = w.beacons && w.beacons.find((b) => b.x === x && b.y === y);
        if (b && game.S.beacons[b.id]) {
          drawFlameFx(x * TS + 8, y * TS + 2, 1.1, '#7fe0ff');
          lights.push([x * TS + 8, y * TS + 4, 70]);
        }
      } else if (t === CRYON) {
        lights.push([x * TS + 8, y * TS + 7, 26]);
      } else if (t === EN) {
        lights.push([x * TS + 8, y * TS + 8, 30]);
        if (w.id === 'over') {
          const en = game.over.ent.find((e) => e.x === x && e.y === y);
          if (en && game.S.done[en.d] && en.d !== 'ash')
            drawFlameFx(
              x * TS + 8,
              y * TS - 14,
              1.3,
              { moss: '#9fd86a', dune: '#ffcf6a', tide: '#7fe0ff' }[en.d],
            );
        }
      } else if (t === VOR) {
        if (w.id !== 'over' || game.S.flags.c0_night) {
          drawVortex(x * TS + 8, y * TS + 8);
          lights.push([x * TS + 8, y * TS + 8, 60]);
        }
      } else if (t === EY) {
        cx.fillStyle = `rgba(255,60,40,${0.25 + Math.sin(game.tm * 4) * 0.15})`;
        cx.beginPath();
        cx.arc(x * TS + 8, y * TS + 8, 9, 0, 7);
        cx.fill();
      }
    }
  if (w.id === 'stone') {
    // Feuerplatz im Ur-Dorf: kalt, bis Lio das Feuer entfacht
    const fl = w.lm.find((l) => l.k === 'firepit');
    const fx = (fl.x + 1) * TS,
      fy = (fl.y + 1) * TS + 4;
    // in der Nacht, in der es gelöscht wird, ist es schon beim Aufwachen aus
    if (fireBurns(game.S) && !(game.night && !game.S.done.mammoth)) {
      // Beim Entfachen schlagen die Flammen mannshoch, danach brennt es groß und ruhig (game/stone.js)
      const up = Math.max(0, 1 - (game.tm - (game.fireAt ?? -99)) / 7),
        s = 2 + up * up * 2.6;
      if (up > 0) drawFlameFx(fx, fy - 6, s * 1.15, '#ff7a2a');
      drawFlameFx(fx - 5, fy - 3, s * 0.72, '#ff9a34');
      drawFlameFx(fx + 5, fy - 3, s * 0.66, '#ff9a34');
      drawFlameFx(fx, fy - 5, s, '#ffb040');
      const n = 5 + Math.round(up * 14);
      for (let k = 0; k < n; k++) {
        const ph = (game.tm * 0.6 + k / n) % 1;
        cx.fillStyle = `rgba(255,${150 + (k % 3) * 30},60,${0.9 * (1 - ph)})`;
        cx.fillRect(
          fx - 4 + Math.sin(ph * 9 + k) * (6 + up * 8),
          fy - 10 - ph * (30 + up * 46),
          1.5,
          1.5,
        );
      }
      lights.push([fx, fy - 4, 110 + up * 110]);
    } else {
      for (let k = 0; k < 2; k++) {
        const ph = (game.tm * 0.25 + k / 2) % 1;
        cx.fillStyle = `rgba(160,160,170,${0.35 * (1 - ph)})`;
        cx.beginPath();
        cx.arc(fx + Math.sin(ph * 5 + k) * 3, fy - 6 - ph * 22, 2 + ph * 4, 0, 7);
        cx.fill();
      }
    }
  }
  if (w.id === 'anti') {
    // Ewige Flamme im Tempel und Fackeln am Labyrinth
    const tp = w.lm.find((l) => l.k === 'parthenon');
    const tx = tp.x * TS + 3.5 * TS,
      ty = tp.y * TS + 30;
    if (game.S.done.labyr) {
      drawFlameFx(tx, ty, 1.3, '#ffcf60');
      lights.push([tx, ty, 80]);
    }
    arenaFx(lights, drawFlameFx);
    aureliaFx(lights);
    const lb = w.lm.find((l) => l.k === 'labyrinth');
    // Orakelflamme auf dem Berg: golden, nach Morrhans Besuch grau, bis Lio sie befreit (#106)
    const ash = (game.S.flags.an_sealed || game.oracleGrey) && !game.S.done.labyr;
    drawFlameFx(lb.x * TS + 4.5 * TS, lb.y * TS - 6, 1.7, ash ? '#8a8a96' : '#ffcf60');
    lights.push([lb.x * TS + 4.5 * TS, lb.y * TS - 6, ash ? 40 : 90]);
    for (const fx of [lb.x * TS + 3 * TS - 2, lb.x * TS + 6 * TS + 2]) {
      drawFlameFx(fx + 0.5, lb.y * TS + 26, 0.6, '#ffb040');
      lights.push([fx, lb.y * TS + 26, 40]);
    }
  }
  if (w.id === 'sea' && game.S.done.nebel && !lanternOut()) {
    // Leuchtturm: Feuer in der Laterne und kreisender Lichtkegel
    const fr = w.lm.find((l) => l.k === 'farol');
    const lx = (fr.x + 1) * TS,
      ly = fr.y * TS + 2 * TS - 4 - 66 - 7;
    const ang = game.tm * 0.9;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.fillStyle = 'rgba(255,230,140,.16)';
    cx.beginPath();
    cx.moveTo(lx, ly);
    cx.arc(lx, ly, 120, ang - 0.18, ang + 0.18);
    cx.closePath();
    cx.fill();
    cx.restore();
    drawFlameFx(lx, ly + 2, 0.7, '#ffe070');
    lights.push([lx, ly, 110]);
  }
  if (w.id === 'steam') {
    // Lumenstadt: Uhrzeiger, Dampf aus Lok und Fabrik, Gaslaternen
    const S = game.S;
    const puff = (x, y, rate, k0, col) => {
      for (let k = 0; k < 4; k++) {
        const ph = (game.tm * rate + k / 4 + k0) % 1;
        cx.fillStyle = col.replace('A', (0.5 * (1 - ph)).toFixed(2));
        cx.beginPath();
        cx.arc(x + Math.sin(ph * 4 + k) * 4 + ph * 10, y - ph * 34, 3 + ph * 7, 0, 7);
        cx.fill();
      }
    };
    const ct = w.lm.find((l) => l.k === 'clocktower');
    const cxp = (ct.x + 1) * TS,
      cyp = ct.y * TS - 22;
    cx.strokeStyle = '#1a1a22';
    cx.lineWidth = 1;
    cx.beginPath();
    const ah = game.tm * 0.05,
      am = game.tm * 0.6;
    cx.moveTo(cxp, cyp);
    cx.lineTo(cxp + Math.sin(ah) * 3.5, cyp - Math.cos(ah) * 3.5);
    cx.moveTo(cxp, cyp);
    cx.lineTo(cxp + Math.sin(am) * 5.5, cyp - Math.cos(am) * 5.5);
    cx.stroke();
    const lo = w.lm.find((l) => l.k === 'loco');
    if (S.flags.steam_valve) puff(lo.x * TS + 11, lo.y * TS - 14, 0.8, 0, 'rgba(240,240,245,A)');
    // Solange die Fabrik läuft, glühen die Fenster (Rauch: metroFx); nach dem Sieg steht sie still
    const fa = w.lm.find((l) => l.k === 'factory');
    if (!S.done.mine) {
      cx.fillStyle = `rgba(255,190,90,${0.55 + Math.sin(game.tm * 3) * 0.1})`;
      for (let k = 0; k < 6; k++) cx.fillRect(fa.x * TS + 5 + k * 15, fa.y * TS + 27, 9, 9);
    }
    for (const l of w.lm) if (l.k === 'gaslamp') lights.push([l.x * TS + 8, l.y * TS - 11, 40]);
  }
  if (w.id === 'elec') {
    // Volthafen bei Nacht: Laternen, Fenster und Lichterketten in render/voltnight.js
    const on = voltOn();
    substationFx(lights);
    for (const l of w.lm) {
      if (l.k === 'cinema' && on) {
        for (let k = 0; k < 15; k++) {
          cx.fillStyle = (k + Math.floor(game.tm * 6)) % 3 ? '#fff6c0' : '#ffb040';
          cx.fillRect(l.x * TS + 6 + k * 6, l.y * TS + 29.5, 2, 2);
        }
        lights.push([l.x * TS + 3 * TS, l.y * TS + 30, 70]);
      }
      if (l.k === 'radiotower' && (on ? Math.floor(game.tm * 2) % 2 : 0)) {
        cx.fillStyle = '#ff4030';
        cx.beginPath();
        cx.arc(l.x * TS + TS, l.y * TS - 71, 2, 0, 7);
        cx.fill();
        lights.push([l.x * TS + TS, l.y * TS - 71, 24]);
      }
    }
  }
  if (w.id === 'city') {
    // Lumen City: Videowand (Störbild oder Bild), Ampeln, Turm-Warnlicht
    const ok = game.S.done.tv;
    for (const l of w.lm) {
      const px = l.x * TS,
        py = l.y * TS;
      if (l.k === 'videowall') {
        if (!ok) {
          for (let r = 0; r < 9; r++)
            for (let c = 0; c < 16; c++) {
              const v = Math.floor(((c * 13 + r * 7 + Math.floor(game.tm * 20) * 31) % 97) * 2.6);
              cx.fillStyle = `rgb(${v},${v},${v})`;
              cx.fillRect(px + c * 2, py - 8 + r * 2, 2, 2);
            }
          cx.fillStyle = '#ff40c0';
          cx.fillRect(px + 9, py - 4, 4, 3);
          cx.fillRect(px + 19, py - 4, 4, 3);
        } else {
          const hue = Math.floor(game.tm * 40) % 360;
          cx.fillStyle = `hsl(${hue},70%,55%)`;
          cx.fillRect(px, py - 8, 32, 18);
          cx.fillStyle = '#fff';
          cx.fillRect(px + 10, py - 3, 3, 3);
          cx.fillRect(px + 19, py - 3, 3, 3);
          cx.fillRect(px + 10, py + 3, 12, 2);
          cx.fillRect(px + 8, py + 1, 2, 2);
          cx.fillRect(px + 22, py + 1, 2, 2);
        }
        lights.push([px + 16, py, 40]);
      }
      if (l.k === 'trafficlight') {
        const ph = ok ? Math.floor(game.tm / 2) % 3 : Math.floor(game.tm * 6) % 3;
        const col = ['#ff3a3a', '#ffc030', '#3aff6a'][ph];
        cx.fillStyle = ok ? col : ['#ff40c0', '#40e0ff', '#ffc030'][ph];
        cx.beginPath();
        cx.arc(px + 8, py - 16 + ph * 4, 2.2, 0, 7);
        cx.fill();
      }
      if (l.k === 'streetlight') {
        cx.fillStyle = ok
          ? 'rgba(240,248,255,.95)'
          : `rgba(255,64,192,${0.3 + Math.random() * 0.5})`;
        cx.fillRect(px + 10, py - 16, 5, 1.5);
        lights.push([px + 12, py - 12, 36]);
      }
      if (l.k === 'tvtower' && Math.floor(game.tm * 1.5) % 2) {
        cx.fillStyle = '#ff3a3a';
        cx.fillRect(px + 3.5 * TS - 1.5, py - 120, 3, 3);
        lights.push([px + 3.5 * TS, py - 119, 20]);
      }
    }
  }
  if (w.id === 'space') {
    // Glaskuppel über dem Gewächshaus
    const gd = w.lm.find((l) => l.k === 'glassdome'),
      gx = gd.x * TS,
      gy = gd.y * TS,
      gw = gd.gw * TS,
      gh = gd.gh * TS;
    cx.strokeStyle = 'rgba(190,235,255,.34)';
    cx.lineWidth = 2;
    cx.beginPath();
    cx.roundRect(gx, gy, gw, gh, 60);
    cx.stroke();
    cx.lineWidth = 1;
    cx.beginPath();
    for (let k = 1; k < 4; k++) {
      cx.moveTo(gx + (gw * k) / 4, gy);
      cx.quadraticCurveTo(
        gx + (gw * k) / 4 + (k - 2) * 26,
        gy + gh / 2,
        gx + (gw * k) / 4,
        gy + gh,
      );
    }
    for (let k = 1; k < 6; k++) {
      cx.moveTo(gx, gy + (gh * k) / 6);
      cx.quadraticCurveTo(gx + gw / 2, gy + (gh * k) / 6 - 16, gx + gw, gy + (gh * k) / 6);
    }
    cx.stroke();
    // Mondstation: Hologramm-Planet, Baken, gelandeter Lander, Reaktorglühen
    const S = game.S;
    for (const l of w.lm) {
      const px = l.x * TS,
        py = l.y * TS;
      if (l.k === 'beacon') {
        const on = Math.floor(game.tm * 2 + l.x) % 3 === 0;
        cx.fillStyle = on ? '#ff4060' : '#5a2030';
        cx.beginPath();
        cx.arc(px + 8, py - 10, 2, 0, 7);
        cx.fill();
        if (on) lights.push([px + 8, py - 10, 22]);
      }
      if (l.k === 'reactor') {
        const ok = S.done.reactor,
          pulse = 0.5 + Math.sin(game.tm * (ok ? 2 : 9)) * 0.3;
        cx.fillStyle = ok ? `rgba(120,240,255,${pulse})` : `rgba(160,80,255,${pulse})`;
        cx.beginPath();
        cx.arc(px + 3.5 * TS, py + 2, 6, 0, 7);
        cx.fill();
        lights.push([px + 3.5 * TS, py + 2, ok ? 70 : 40]);
      }
    }
    if (S.flags.space_land) {
      // der Versorgungslander auf dem Landeplatz
      const [lx, ly] = LANDER;
      cx.fillStyle = 'rgba(0,0,0,.25)';
      cx.beginPath();
      cx.ellipse(lx, ly + 10, 18, 4, 0, 0, 7);
      cx.fill();
      cx.strokeStyle = '#8a94a8';
      cx.lineWidth = 2;
      cx.beginPath();
      cx.moveTo(lx - 10, ly);
      cx.lineTo(lx - 15, ly + 10);
      cx.moveTo(lx + 10, ly);
      cx.lineTo(lx + 15, ly + 10);
      cx.stroke();
      cx.fillStyle = '#e8ecf4';
      cx.beginPath();
      cx.roundRect(lx - 12, ly - 14, 24, 16, [10, 10, 3, 3]);
      cx.fill();
      cx.fillStyle = '#1a3050';
      cx.fillRect(lx - 6, ly - 10, 12, 5);
      cx.fillStyle = '#40e0ff';
      cx.fillRect(lx - 12, ly, 24, 2);
      lights.push([lx, ly - 6, 30]);
    }
  }
  if (w.id === 'over') {
    // waterfall
    const fx = 66 * TS,
      fy = 0;
    cx.fillStyle = 'rgba(230,248,255,.22)';
    for (let k = 0; k < 8; k++) {
      const yy = (game.tm * 90 + k * 23) % 60;
      cx.fillRect(fx + k * 8, fy + yy, 3, 12);
    }
    cx.fillStyle = 'rgba(255,255,255,.35)';
    for (let k = 0; k < 5; k++) {
      cx.beginPath();
      cx.arc(
        fx + 6 + k * 13,
        58 + Math.sin(game.tm * 5 + k) * 2,
        4 + Math.sin(game.tm * 3 + k),
        0,
        7,
      );
      cx.fill();
    }
    // big tree fireflies glow
    const bt = game.over.lm.find((l) => l.k === 'bigtree');
    for (let k = 0; k < 6; k++) {
      const a = game.tm * 0.6 + k;
      cx.fillStyle = `rgba(255,240,140,${0.5 + Math.sin(game.tm * 3 + k) * 0.4})`;
      cx.beginPath();
      cx.arc(bt.x * TS + Math.cos(a) * 30, bt.y * TS - 50 + Math.sin(a * 1.3) * 20, 1.4, 0, 7);
      cx.fill();
    }
    // lighthouse lamp
    const lh = game.over.lm.find((l) => l.k === 'lighthouse'),
      lx0 = lh.x * TS,
      ly0 = lh.y * TS - 104;
    // Solange Aldren wacht, brennt es hell (auch im Vorspann); danach nur so weit, wie Lio Flammen geholt hat
    const lit = game.opening || !game.S.flags.c0_grey ? 1 : game.S.flames / 3;
    cx.fillStyle = `rgba(255,${200 + lit * 40},120,${0.15 + lit * 0.6})`;
    cx.beginPath();
    cx.arc(lx0, ly0, 4 + lit * 3, 0, 7);
    cx.fill();
    if (lit > 0) {
      drawFlameFx(lx0, ly0 + 5, 0.8 + lit * 0.9, '#ffb24a');
      lights.push([lx0, ly0, 40 + lit * 40]);
      cx.save();
      cx.globalCompositeOperation = 'lighter';
      const ba = game.tm * 0.8;
      const g = cx.createRadialGradient(lx0, ly0, 0, lx0, ly0, 140);
      g.addColorStop(0, `rgba(255,230,150,${0.25 * lit})`);
      g.addColorStop(1, 'rgba(255,230,150,0)');
      cx.fillStyle = g;
      cx.beginPath();
      cx.moveTo(lx0, ly0);
      cx.arc(lx0, ly0, 140, ba - 0.18, ba + 0.18);
      cx.fill();
      cx.restore();
    }
    // Dorf: Esse glüht, Kamin raucht, Hadra lässt Funken fliegen
    const fx0 = 50 * TS + 16,
      fy0 = 64 * TS + 22;
    const glow = 0.35 + Math.sin(game.tm * 7) * 0.08 + Math.sin(game.tm * 13) * 0.05;
    cx.fillStyle = `rgba(255,140,50,${glow})`;
    cx.beginPath();
    cx.arc(fx0, fy0, 12, 0, 7);
    cx.fill();
    for (let k = 0; k < 4; k++) {
      const ph = (game.tm * 0.35 + k / 4) % 1;
      cx.fillStyle = `rgba(150,150,160,${0.45 * (1 - ph)})`;
      cx.beginPath();
      cx.arc(54 * TS + 65 + Math.sin(ph * 6 + k) * 4, 64 * TS - 14 - ph * 34, 3 + ph * 6, 0, 7);
      cx.fill();
    }
    const hit = (game.tm * 1.4) % 1;
    if (hit < 0.25) {
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.5,
          r = 3 + hit * 40;
        cx.fillStyle = `rgba(255,210,90,${1 - hit * 4})`;
        cx.fillRect(49 * TS + 8 + Math.cos(a) * r, 65 * TS + 4 + Math.sin(a) * r, 1.5, 1.5);
      }
    }
    // BEIZ: Neonlicht an den Laternen
    for (const lx of [2.3, 4.7]) {
      cx.fillStyle = `rgba(255,215,122,${0.18 + Math.sin(game.tm * 2 + lx) * 0.05})`;
      cx.beginPath();
      cx.arc(38 * TS + lx * TS + 0.5, 72 * TS + 5, 9, 0, 7);
      cx.fill();
    }
    // Dorfplatz: Brunnen plätschert, Laternen leuchten
    const fx1 = 50 * TS,
      fy1 = 61 * TS + 2;
    for (let k = 0; k < 6; k++) {
      const ph = (game.tm * 0.9 + k / 6) % 1,
        a = (k / 6) * Math.PI * 2;
      cx.fillStyle = `rgba(190,235,255,${0.9 * (1 - ph)})`;
      cx.fillRect(
        fx1 + Math.cos(a) * (2 + ph * 7),
        fy1 - 13 + ph * ph * 14 - Math.sin(ph * Math.PI) * 4,
        1.3,
        1.3,
      );
    }
    for (let k = 0; k < 2; k++) {
      const ph = (game.tm * 0.5 + k / 2) % 1;
      cx.strokeStyle = `rgba(220,245,255,${0.5 * (1 - ph)})`;
      cx.lineWidth = 0.8;
      cx.beginPath();
      cx.ellipse(fx1, fy1, 3 + ph * 8, 1.5 + ph * 4.5, 0, 0, 7);
      cx.stroke();
    }
    for (const l of game.over.lm)
      if (l.k === 'lamp') {
        const lx1 = l.x * TS + 8,
          ly1 = l.y * TS - 6;
        cx.fillStyle = `rgba(255,224,138,${0.16 + Math.sin(game.tm * 2.3 + l.x) * 0.04})`;
        cx.beginPath();
        cx.arc(lx1, ly1, 8, 0, 7);
        cx.fill();
        lights.push([lx1, ly1, 44]);
      }
    // flames at shrine fronts handled above
  }
  if (w.club) drawClub(w);
  if (w.inside === 'museum') museumFx(lights);
  if (w.inside === 'bruecke') bridgeFx(lights);
  if (w.inside === 'scrolls') scrollsFx(lights, drawFlameFx);
  // entities sorted
  const list = [];
  for (let y = Math.max(0, ty0 - 1); y < Math.min(w.h, ty1 + 2); y++)
    for (let x = Math.max(0, tx0 - 1); x < Math.min(w.w, tx1 + 1); x++) {
      if (openSea() && x < 15) continue;
      if (w.t[y * w.w + x] === TR) list.push([y * TS + 13, () => drawTree(x, y)]);
    }
  visibleNpcs().forEach((n) =>
    list.push([
      n.y * TS,
      () => {
        cx.fillStyle = `rgba(0,0,0,${0.28 * (n.alpha || 1)})`;
        cx.beginPath();
        cx.ellipse(n.x * TS, n.y * TS + 7, 6, 2.2, 0, 0, 7);
        cx.fill();
        outlined(() => drawNPC(n), n.x * TS, n.y * TS - 5, 13, 18);
        view.OUTL = true;
        view.OUTL = false;
        npcPrompt(n);
      },
    ]),
  );
  addHens(list);
  if (w.id === 'anti') arenaGate(list);
  if (w.id === 'elec') {
    substationTall(list, lights);
    volthafenTall(list, lights);
  }
  if (w.id === 'space') lumenTall(list, lights);
  if (w.id === 'sea') wrecksTall(list);
  game.world.chests.forEach((c) => list.push([c.y * TS, () => drawChest(c)]));
  game.ents.forEach((e) =>
    list.push([
      e.y + (e.fly ? 20 : 0),
      () => {
        enemyShadow(e);
        if (e.p2 && !e.hide) rageGlow(e);
        drawBossFx(cx, e);
        if (e.hide) drawEnemy(e);
        else outlined(() => drawEnemy(e), e.x, e.y - 6, e.r + 16, e.r + 18);
      },
    ]),
  );
  if (game.comp && !game.heroHide && !game.sail)
    list.push([game.comp.y, () => outlined(drawCompanion, game.comp.x, game.comp.y - 4, 22, 24)]);
  list.push([
    game.P.y,
    () => {
      if (game.heroHide || game.sail) return; // dunkler Epilog: Lio ist jetzt der Fremde
      if (!game.P.swim) {
        cx.fillStyle = 'rgba(0,0,0,.3)';
        cx.beginPath();
        cx.ellipse(game.P.x, game.P.y + 7, 6, 2.2, 0, 0, 7);
        cx.fill();
      }
      if (game.P.atk > 0 || game.P.spin > 0 || game.P.trail.length) drawTrail();
      outlined(drawHero, game.P.x, game.P.y - 4, 25, 25);
      if (game.P.charge > 0.1) {
        view.OUTL = false;
      }
      heroGlow();
    },
  ]);
  game.bombsA.forEach((b) =>
    list.push([
      b.y,
      () => {
        cx.save();
        cx.translate(b.x, b.y);
        const s = 1 + (b.t < 0.5 ? Math.sin(game.tm * 40) * 0.15 : 0);
        cx.scale(s, s);
        if (b.t < 0.5 && Math.floor(game.tm * 20) % 2) {
          cx.filter = 'none';
          cx.globalAlpha = 1;
        }
        cx.fillStyle = 'rgba(0,0,0,.3)';
        cx.beginPath();
        cx.ellipse(0, 5, 5, 2, 0, 0, 7);
        cx.fill();
        drawItemIcon('bombs', 1);
        if (b.t < 0.5 && Math.floor(game.tm * 20) % 2) {
          cx.fillStyle = 'rgba(255,80,60,.5)';
          cx.beginPath();
          cx.arc(0, 1, 6, 0, 7);
          cx.fill();
        }
        cx.restore();
      },
    ]),
  );
  game.pick.forEach((p) => list.push([p.y, () => drawPick(p)]));
  list.push([game.P.y + 1, drawTools]);
  list.push([game.P.y + 1.1, magnetFx]);
  list.push([game.P.y + 1.2, bandFx]);
  list.push([game.P.y + 1.3, kitFx]);
  game.shots.forEach((s) => onGround(s) && drawShot(s));
  list.sort((a, b) => a[0] - b[0]).forEach((f) => f[1]());
  game.shots.forEach((s) => !onGround(s) && drawShot(s));
  for (const p of game.parts) {
    const a = Math.max(0, p.life / p.ml);
    if (p.col === 'spark') {
      cx.save();
      cx.translate(p.x, p.y);
      cx.globalCompositeOperation = 'lighter';
      cx.strokeStyle = `rgba(255,245,200,${a})`;
      cx.lineWidth = 2 * a + 0.5;
      const r = p.sz * (1.2 - a * 0.6);
      cx.beginPath();
      for (let k = 0; k < 6; k++) {
        const an = p.a + k * 1.047 + (k % 2 ? 0.3 : 0),
          r1 = k % 2 ? r * 0.55 : r;
        cx.moveTo(Math.cos(an) * r * 0.25, Math.sin(an) * r * 0.25);
        cx.lineTo(Math.cos(an) * r1, Math.sin(an) * r1);
      }
      cx.stroke();
      cx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
      cx.beginPath();
      cx.arc(0, 0, r * 0.35 * a, 0, 7);
      cx.fill();
      cx.restore();
      continue;
    }
    if (p.col === 'ghost') {
      cx.fillStyle = `rgba(60,210,195,${a * 0.35})`;
      cx.beginPath();
      cx.ellipse(p.x, p.y - 1, 6, 8, 0, 0, 7);
      cx.fill();
      continue;
    }
    if (p.col === 'leaf') {
      cx.save();
      cx.translate(p.x + Math.sin(game.tm * 3 + p.sz * 9) * 3, p.y);
      cx.rotate(game.tm * 2 + p.sz * 5);
      cx.globalAlpha = Math.min(1, a * 2);
      cx.fillStyle = '#7fbf4f';
      cx.beginPath();
      cx.ellipse(0, 0, 2.2, 1, 0, 0, 7);
      cx.fill();
      cx.restore();
      continue;
    }
    if (p.col === 'ring' || p.col === 'lring') {
      cx.strokeStyle = p.col === 'ring' ? `rgba(255,220,150,${a})` : `rgba(190,228,255,${a})`;
      cx.lineWidth = 3 * a;
      cx.beginPath();
      cx.arc(p.x, p.y, p.sz * (1 - a) + 4, 0, 7);
      cx.stroke();
      continue;
    }
    cx.globalAlpha = a;
    cx.fillStyle = p.col;
    if (p.glow) {
      cx.globalAlpha = a * (0.5 + Math.sin(game.tm * 5 + p.x) * 0.5);
      cx.beginPath();
      cx.arc(p.x, p.y, p.sz, 0, 7);
      cx.fill();
    } else cx.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
  }
  cx.globalAlpha = 1;
  for (const f of game.floats) {
    if (f.wait > 0) continue;
    cx.globalAlpha = Math.min(1, f.life * 2);
    cx.font = 'bold 7px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillStyle = '#000';
    cx.fillText(f.t, f.x + 0.5, f.y + 0.5);
    cx.fillStyle = f.c;
    cx.fillText(f.t, f.x, f.y);
  }
  cx.globalAlpha = 1;
  if (w.id === 'sea') wrecksFx(lights);
  fogFx(game.world);
  voyageFog();
  runTop(lights);
  sinkTop();
  if (w.id === 'elec') {
    substationSky(lights);
    voltFx(w, lights);
    volthafenFx();
  }
  if (w.id === 'space') lumenSky(lights);
  metroFx(game.world, lights);
  thrownFx();
  if (!game.dusk) drawBarks();
  // Dungeon: außerhalb des Raums abdunkeln. Nicht ganz schwarz, damit breite Telefone links und rechts
  // die Nachbarräume ahnen lassen, statt schwarzer Balken.
  if (game.room && game.world.id !== 'over') {
    const rx = game.room.x * RW * TS,
      ry = game.room.y * RH * TS,
      rw = RW * TS * (game.room.w || 1);
    cx.fillStyle = 'rgba(7,8,12,.8)';
    const x0 = game.cam.x - 10,
      y0 = game.cam.y - 10,
      x1 = game.cam.x + VW + 10,
      y1 = game.cam.y + VH + 10;
    cx.fillRect(x0, y0, x1 - x0, Math.max(0, ry - y0));
    cx.fillRect(x0, ry + RH * TS, x1 - x0, Math.max(0, y1 - ry - RH * TS));
    cx.fillRect(x0, ry, Math.max(0, rx - x0), RH * TS);
    cx.fillRect(rx + rw, ry, Math.max(0, x1 - rx - rw), RH * TS);
  }
  return lights;
}

/** Baumkronen je Epoche (#90), zwischengespeichert nach Aussehen und Bildschirmmaßstab. */
const treeCaches = {};
/** Landeplatz des Versorgungslanders (Pixel). */
const LANDER = spaceAt(42.5, 31.5).map((v) => v * TS);

function buildTrees(look) {
  const treeCache = [];
  const r0 = 11;
  for (let v = 0; v < 3; v++) {
    const c = document.createElement('canvas'),
      S2 = Math.ceil(30 * SC0);
    c.width = c.height = S2;
    const g = c.getContext('2d');
    g.setTransform(SC0, 0, 0, SC0, 15 * SC0, 17 * SC0);
    const h = v === 0 ? 0.3 : v === 1 ? 0.6 : 0.9,
      r = r0;
    const T = look && look.tree;
    const dark = T ? T[0] : h < 0.5 ? '#137a3a' : '#126f37',
      mid = T ? T[1] : h < 0.5 ? '#21a64c' : '#1f9c49',
      lite = T ? T[2] : h < 0.5 ? '#5fdc68' : '#58d464';
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.moveTo(-5.5 + r * 0.62, 2);
    g.arc(-5.5, 2, r * 0.62, 0, 7);
    g.moveTo(5.5 + r * 0.62, 2);
    g.arc(5.5, 2, r * 0.62, 0, 7);
    g.strokeStyle = T ? T[3] : '#0c3a22';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = dark;
    g.fill();
    g.fillStyle = mid;
    g.beginPath();
    g.arc(-1, -2, r * 0.82, 0, 7);
    g.fill();
    g.fillStyle = lite;
    g.beginPath();
    g.arc(-3, -5, r * 0.45, 0, 7);
    g.moveTo(2 + r * 0.3, -6);
    g.arc(2, -6, r * 0.3, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,200,.55)';
    g.beginPath();
    g.arc(-4, -6.5, 1.8, 0, 7);
    g.fill();
    const fruit = look ? look.fruit : '#ff5a4a';
    if (v === 2 && fruit) {
      g.fillStyle = fruit;
      [
        [3, 1],
        [-4, -1],
        [-6, 3],
        [6, -3],
      ].forEach(([q, w]) => {
        g.beginPath();
        g.arc(q, w, 1.5, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)';
        g.fillRect(q - 0.6, w - 0.8, 0.6, 0.6);
        g.fillStyle = fruit;
      });
    }
    treeCache.push(c);
  }
  return treeCache;
}

function drawTree(x, y) {
  const look = lookOf(game.world),
    key = (look ? game.world.id : 'over') + ':' + SC0;
  const treeCache = (treeCaches[key] ||= buildTrees(look));
  const h = hash(x, y),
    px = x * TS + 8,
    py = y * TS + 6,
    sw = 0,
    sc = (8.5 + h * 2) / 11;
  const cover = Math.abs(game.P.x - px) < 12 && game.P.y < py + 6 && game.P.y > py - 22;
  let img = treeCache[h > 0.8 ? 2 : h < 0.5 ? 0 : 1];
  if (game.world.id === 'over') img = paleTree(img, x, y);
  if (cover) cx.globalAlpha = 0.55;
  cx.drawImage(img, px + sw - 15 * sc, py - 17 * sc, 30 * sc, 30 * sc);
  cx.globalAlpha = 1;
}

function outlined(fn) {
  view.OUTL = true;
  try {
    fn();
  } finally {
    view.OUTL = false;
  }
}

function drawFlameFx(x, y, s, c) {
  cx.save();
  cx.translate(x, y);
  cx.scale(s, s);
  const f = Math.sin(game.tm * 14 + x) * 1;
  const g = cx.createRadialGradient(0, 0, 0, 0, 0, 12);
  g.addColorStop(0, 'rgba(255,230,160,.5)');
  g.addColorStop(1, 'rgba(255,160,60,0)');
  cx.fillStyle = g;
  cx.beginPath();
  cx.arc(0, 0, 12, 0, 7);
  cx.fill();
  cx.fillStyle = c;
  cx.beginPath();
  cx.moveTo(0, -7 - f);
  cx.quadraticCurveTo(5, 0, 0, 4);
  cx.quadraticCurveTo(-5, 0, 0, -7 - f);
  cx.fill();
  cx.fillStyle = '#fff6c8';
  cx.beginPath();
  cx.moveTo(0, -3 - f * 0.5);
  cx.quadraticCurveTo(2.5, 1, 0, 3);
  cx.quadraticCurveTo(-2.5, 1, 0, -3 - f * 0.5);
  cx.fill();
  cx.restore();
}

/** Lachen und Warnmarken liegen am Boden, unter allen Figuren. */
/** Boss in der zweiten Phase: roter, pulsierender Schein am Boden (#31). */
function rageGlow(e) {
  const p = 0.5 + 0.5 * Math.sin(game.tm * 5);
  const r = e.r * (1.5 + 0.25 * p);
  const g = cx.createRadialGradient(e.x, e.y + 4, 2, e.x, e.y + 4, r);
  g.addColorStop(0, `rgba(255,60,40,${0.35 + 0.2 * p})`);
  g.addColorStop(1, 'rgba(255,60,40,0)');
  cx.fillStyle = g;
  cx.beginPath();
  cx.ellipse(e.x, e.y + 4, r, r * 0.55, 0, 0, 7);
  cx.fill();
}

const onGround = (s) => s.k === 'puddle' || s.k === 'dust' || s.warn > 0;

export function render() {
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = '#07080c';
  cx.fillRect(0, 0, cv.width, cv.height);
  if (!game.world) return;
  let sx = 0,
    sy = 0;
  if (game.shake > 0) {
    // in Gesprächen und Szenen nur ein Zittern: Man soll lesen können
    const k = game.shake * (dlg || sceneOn() ? 2.6 : 6);
    sx = (Math.random() - 0.5) * k;
    sy = (Math.random() - 0.5) * k;
  }
  if (game.tipsy > 0) {
    // nach einem Krug Funkelmet schwankt die Welt ein wenig
    const k = Math.min(1, game.tipsy / 3);
    sx += Math.sin(game.tm * 1.1) * 5 * k;
    sy += Math.sin(game.tm * 0.7) * 2.5 * k;
  }
  const camX = Math.round((game.cam.x + sx) * SC) / SC,
    camY = Math.round((game.cam.y + sy) * SC) / SC;
  cx.setTransform(SC, 0, 0, SC, -camX * SC, -camY * SC);
  const savedCam = { x: game.cam.x, y: game.cam.y };
  game.cam.x = camX;
  game.cam.y = camY;
  const lights = drawWorld();
  drawFxWorld();
  drawTutWorld();
  drawArmsWorld();
  game.cam.x = savedCam.x;
  game.cam.y = savedCam.y;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  // Lumera nach der Nacht der Leere: Farben verblassen, jede gerettete Flamme bringt sie zurück
  const grey = game.world.id === 'over' ? greyLevel(game.S) : 0;
  if (grey > 0) {
    cx.save();
    cx.globalCompositeOperation = 'saturation';
    cx.fillStyle = `rgba(0,0,0,${grey})`;
    cx.fillRect(0, 0, cx.canvas.width, cx.canvas.height);
    cx.restore();
  }
  mossPale(camX, camY, SC);
  // Steinzeit ohne Urfeuer: Raureif über allem, einzelne Flocken
  if (game.world.id === 'stone' && !game.S.done.mammoth) {
    const { width: W, height: H } = cx.canvas;
    // brennt das Urfeuer, weicht die Kälte – bis es in der Nacht gelöscht wird
    const warm =
      fireBurns(game.S) && !game.night ? Math.min(1, (game.tm - (game.fireAt ?? -99)) / 2) : 0;
    cx.save();
    cx.globalCompositeOperation = 'saturation';
    cx.fillStyle = `rgba(0,0,0,${0.45 - 0.35 * warm})`;
    cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'source-over';
    cx.fillStyle = `rgba(205,225,250,${0.26 - 0.2 * warm})`;
    cx.fillRect(0, 0, W, H);
    cx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 40; i++) {
      const s = 1.5 + (i % 3),
        x = (i * 97.3 + Math.sin(game.tm * 0.7 + i) * 18 - game.cam.x * SC * 0.6) % W,
        y = (i * 61.7 + game.tm * (22 + (i % 5) * 7) - game.cam.y * SC * 0.6) % H;
      cx.fillRect((x + W) % W, (y + H) % H, s, s);
    }
    cx.restore();
  }
  // lighting
  // die Augen des Schattenbären leuchten durch das Dunkel
  const eyes = game.boss?.sg?.dark && game.boss.hide && game.boss;
  if (eyes) lights.push([eyes.x, eyes.y - 4, eyes.sg.eyes ? 38 : 26]);
  openingLights(lights);
  const dk = darkness();
  const dark = dk.a;
  if (dark > 0) {
    lx.setTransform(1, 0, 0, 1, 0, 0);
    lx.globalCompositeOperation = 'source-over';
    lx.clearRect(0, 0, lightC.width, lightC.height);
    lx.fillStyle = `rgba(5,4,12,${dark})`;
    lx.fillRect(0, 0, lightC.width, lightC.height);
    lx.globalCompositeOperation = 'destination-out';
    const L = (x, y, r) => {
      const X = ((x - camX) * SC) / LIGHT_DIV,
        Y = ((y - camY) * SC) / LIGHT_DIV,
        R = (r * SC) / LIGHT_DIV;
      const g = lx.createRadialGradient(X, Y, 0, X, Y, R);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lx.fillStyle = g;
      lx.beginPath();
      lx.arc(X, Y, R, 0, 7);
      lx.fill();
    };
    L(game.P.x, game.P.y, dk.r + Math.sin(game.tm * 8) * 2);
    // In der Nacht der Leere gehen die Lichter hinter der Staubwand aus
    const lit = game.flee ? lights.filter((l) => l[0] > game.flee.front) : lights;
    lit.forEach((l) => L(l[0], l[1], l[2] + Math.sin(game.tm * 9 + l[0]) * 3));
    game.shots.forEach((s) => {
      if (s.k === 'orb') L(s.x, s.y, 24);
      else if (s.k === 'puddle' || s.k === 'glob') L(s.x, s.y, 18);
      else if (s.k === 'bolt' && !(s.warn > 0)) L(s.x, s.y, 50);
    });
    game.bombsA.forEach((b) => L(b.x, b.y, 20));
    game.parts.forEach((p) => {
      if (p.col === 'ring' || p.col === 'lring') L(p.x, p.y, 60);
    });
    const smooth = cx.imageSmoothingEnabled;
    cx.imageSmoothingEnabled = true;
    cx.drawImage(lightC, 0, 0, lightC.width * LIGHT_DIV, lightC.height * LIGHT_DIV);
    cx.imageSmoothingEnabled = smooth;
  }
  if (game.run || game.flee) {
    game.cam.x = camX;
    game.cam.y = camY;
    cx.setTransform(SC, 0, 0, SC, -camX * SC, -camY * SC);
    runSky();
    cx.setTransform(1, 0, 0, 1, 0, 0);
    game.cam.x = savedCam.x;
    game.cam.y = savedCam.y;
  }
  if (game.flash > 0) {
    game.flash -= 1 / 60;
    cx.fillStyle = `rgba(255,255,255,${Math.max(0, game.flash) * 1.2})`;
    cx.fillRect(0, 0, cv.width, cv.height);
  }
  // Boss-Vorstellung: das fertige Bild zum Boss hin vergrößern (Kamerafahrt)
  const iv = introView();
  if (iv) {
    const bx = (iv.x - camX) * SC,
      by = (iv.y - camY) * SC;
    const w = cv.width / iv.z,
      h = cv.height / iv.z;
    const fx0 = cv.width / 2 + (bx - cv.width / 2) * iv.k,
      fy0 = cv.height / 2 + (by - cv.height / 2) * iv.k;
    const x0 = Math.max(0, Math.min(cv.width - w, fx0 - w / 2)),
      y0 = Math.max(0, Math.min(cv.height - h, fy0 - h * 0.45));
    if (iv.z > 1.001) cx.drawImage(cv, x0, y0, w, h, 0, 0, cv.width, cv.height);
    setIntroPt((bx - x0) * iv.z, (by - y0) * iv.z);
  }
  drawDeath(camX, camY);
  drawFxScreen();
  drawMemory();
  if (game.dusk) {
    // Stern und Sprechblasen über dem Abendlicht, sonst sind sie kaum zu lesen
    cx.setTransform(SC, 0, 0, SC, -camX * SC, -camY * SC);
    eveningStar();
    drawBarks();
    cx.setTransform(1, 0, 0, 1, 0, 0);
  }
  // vignette
  if (!view.vigC) {
    view.vigC = document.createElement('canvas');
    view.vigC.width = cv.width;
    view.vigC.height = cv.height;
    const vx = view.vigC.getContext('2d'),
      vg = vx.createRadialGradient(
        cv.width / 2,
        cv.height / 2,
        cv.height * 0.45,
        cv.width / 2,
        cv.height / 2,
        cv.width * 0.7,
      );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,10,.3)');
    vx.fillStyle = vg;
    vx.fillRect(0, 0, cv.width, cv.height);
  }
  cx.drawImage(view.vigC, 0, 0);
  drawSecrets(cx, cv.width, cv.height, (x, y) => [(x - camX) * SC, (y - camY) * SC]);
  // Beim Fall (#102) nur Schwarz: keine Lebensanzeige, kein Bossbalken
  if (!introOn() && !game.death && !game.opening) drawHUD();
  drawOpeningScreen();
  drawTutScreen();
  drawArmsScreen();
  if (game.state === 'map') {
    cx.fillStyle = 'rgba(5,6,14,.7)';
    cx.fillRect(0, 0, cv.width, cv.height);
  }
  if (game.fade > 0) {
    cx.fillStyle = `rgba(0,0,0,${game.fade})`;
    cx.fillRect(0, 0, cv.width, cv.height);
  }
}
