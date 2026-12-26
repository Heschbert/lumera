/**
 * Die Flutkammer der Nebelgrotte (`world/tide.js`): eine Halle, die sich beim Spielen verändert.
 *   ebb    trocken; in der Mitte liegen zwei gestrandete Laternenboote, Gegner kommen aus dem Nebel
 *   rise   das Flaggschiff über der Decke ächzt, das Wasser steigt von unten nach oben
 *   flood  das Becken ist tief, die Boote schwimmen: mit dem Sturmhorn an die beiden Ketten treiben
 *   drain  das Siel öffnet sich, das Wasser läuft ab
 *   dry    fertig: Das Tor zum Kraken ist offen, auf dem Grund liegt eine Kiste
 * Verlässt Lio die Halle, beginnt sie von vorn; gelöst bleibt gelöst. Zustand: `game.tide`.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { setTile } from '../render/chunks.js';
import { BASIN, BASIN_MAP, HALL } from '../world/tide.js';
import { FO, WA } from '../world/tiles.js';
import { setBoats } from './drift.js';
import { showBanner } from './flow.js';
import { solveRoom } from './tools.js';

const EAST = '4,2',
  /** Sekunden: Vorwarnung, Steigen, Ablaufen, Abstand der Nebelgänger während der Flut. */
  WARN = 2.6,
  RISE = 3.2,
  DRAIN = 3.4,
  WAVE = 13;

const { ox, oy, w: BW, h: BH } = BASIN;
const isOpen = () => !!game.S.cleared['nebel:' + EAST + ':pz'];

/** `n` Reihen des Beckens stehen unter Wasser, von unten gezählt. */
function level(t, n) {
  if (n === t.rows) return;
  const wet = n > t.rows;
  for (let k = Math.min(n, t.rows); k < Math.max(n, t.rows); k++)
    for (let x = 0; x < BW; x++) setTile(game.world, ox + x, oy + BH - 1 - k, wet ? WA : FO);
  t.rows = n;
}

const inBasin = (P) =>
  P.x > ox * TS - 4 && P.x < (ox + BW) * TS + 4 && P.y >= oy * TS && P.y < (oy + BH) * TS;

/** Wen die Flut im Becken erwischt, den spült sie ans nähere Ufer. */
function sweep() {
  const P = game.P;
  if (!inBasin(P)) return;
  const left = P.x < (ox + BW / 2) * TS;
  hurtPlayer(1, P.x, P.y);
  burst(P.x, P.y, '#dff4ff', 26, 70, 0.8, 2.4);
  P.x = (left ? ox - 0.8 : ox + BW + 0.8) * TS;
  P.kt = P.roll = 0;
  P.vx = P.vy = 0;
  floatTxt(P.x, P.y - 20, 'Die Flut spült dich ans Ufer', '#a8d8e8');
}

function fromTheFog(n) {
  const P = game.P;
  for (let i = 0; i < n; i++) {
    const e = mkEnemy('mist', (ox + BW / 2 + (i - (n - 1) / 2) * 5) * TS, (oy + 2 + i * 4) * TS);
    e.dir = Math.atan2(P.y - e.y, P.x - e.x);
    game.ents.push(e);
  }
}

const go = (t, ph) => {
  t.ph = ph;
  t.t = 0;
};

/** Jedes Bild. */
export function tideTick(dt) {
  const w = game.world;
  if (w?.id !== 'nebel' || game.room?.k !== HALL) {
    if (game.tide) {
      // Halle verlassen: zurück auf Anfang
      if (game.tide.w === w) level(game.tide, 0);
      game.tide = game.deep = game.boats = null;
    }
    return;
  }
  let t = game.tide;
  if (!t || t.w !== w) {
    t = game.tide = { w, ph: isOpen() ? 'dry' : 'ebb', t: 0, rows: 0, wave: 0 };
    const q = setBoats({ ox, oy, h: BH, m: BASIN_MAP, won: () => go(t, 'drain') }, isOpen());
    q.off = 1;
  }
  t.t += dt;
  if (t.ph === 'ebb') {
    if (game.ents.length || t.t < 1.6) return;
    go(t, 'rise');
    t.step = 0;
    game.shake = 0.5;
    noise(1.6, 0.09, 220);
    tone(70, 1.4, 'sine', 0.09, -12);
    showBanner('Das Wasser kommt! Raus aus dem Becken!', true);
  } else if (t.ph === 'rise') {
    const up = Math.max(0, Math.min(1, (t.t - WARN) / RISE));
    level(t, Math.floor(up * BH));
    // jede überspülte Reihe drückt Lio nach oben; am Ende holt ihn das Wasser
    if (t.rows && game.P.y > (oy + BH - t.rows) * TS) sweep();
    if (up < 1) return;
    sweep();
    game.deep = { world: w, x0: ox, y0: oy, x1: ox + BW - 1, y1: oy + BH - 1 };
    game.boats.off = 0;
    t.wave = 5;
    go(t, 'flood');
    showBanner('Zwei Boote, zwei Ketten: das Horn!', true);
  } else if (t.ph === 'flood') {
    t.wave -= dt;
    if (t.wave > 0) return;
    t.wave = WAVE;
    if (game.ents.length < 2) fromTheFog(1);
  } else if (t.ph === 'drain') {
    if (!t.on) {
      t.on = 1;
      game.shake = 0.5;
      sfx.door();
      noise(2.4, 0.08, 400);
    }
    level(t, Math.ceil(BH * (1 - Math.min(1, t.t / DRAIN))));
    if (t.t < DRAIN) return;
    game.deep = null;
    go(t, 'dry');
    solveRoom(EAST);
    showBanner('Das Siel ist offen. Der Weg ist frei.', true);
  }
}
