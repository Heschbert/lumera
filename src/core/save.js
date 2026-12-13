/**
 * Spielstand: Anlegen, Speichern, Laden und Prüfen.
 *
 * Alles, was aus dem localStorage kommt, gilt als unsicher (es kann von Hand
 * verändert oder von einer alten Version sein). `sanitizeSave` baut deshalb
 * immer einen frischen Spielstand und übernimmt nur Felder mit gültigem Typ
 * und Wertebereich. Unbekannte Felder fallen weg.
 */
import { game } from './state.js';

export const SAVE_KEY = 'lumera-v1';
/** Anzahl Speicherplätze. Platz 1 nutzt den alten Schlüssel (kompatibel). */
export const SLOTS = 3;
/** Bei Änderungen am Format erhöhen und in `migrate` nachziehen. */
export const SAVE_VERSION = 2;

/** Alle Gegenstände (Werkzeuge) im Spiel. */
export const ITEM_NAMES = [
  'sword',
  'bombs',
  'fins',
  'bow',
  'hook',
  'lantern',
  'glove',
  'boomerang',
];
/** Gegenstände, die man auf B legen kann. */
export const USABLE = ['bombs', 'bow', 'hook', 'lantern', 'boomerang'];

export const slotKey = (n) => (n === 1 ? SAVE_KEY : `${SAVE_KEY}-s${n}`);
const MAX_TILE_ID = 63;
const MAX_TILE_INDEX = 1 << 20;

export function newSave() {
  return {
    v: SAVE_VERSION,
    hp: 6,
    max: 6,
    sparks: 0,
    bombs: 0,
    arrows: 0,
    items: Object.fromEntries(ITEM_NAMES.map((n) => [n, false])),
    sel: 'bombs',
    flames: 0,
    done: {},
    keys: {},
    opened: {},
    cleared: {},
    tiles: {},
    flags: {},
    visited: {},
    deaths: 0,
    time: 0,
    pos: null,
    // seit v2
    hpieces: 0, // Herzteile (4 = neues Herz)
    ore: 0, // Erz für den Schmied
    shards: 0, // Lichtsplitter für Talente
    swordLv: 1,
    armor: 0,
    talents: {},
  };
}

export function store() {
  try {
    localStorage.setItem(slotKey(game.slot || 1), JSON.stringify(game.S));
  } catch {
    /* Speicher voll oder privat-Modus: Spiel läuft ohne Speichern weiter. */
  }
}

/** @returns {ReturnType<typeof newSave> | null} */
export function load(slot = 1) {
  try {
    const raw = localStorage.getItem(slotKey(slot));
    if (!raw || raw.length > 200_000) return null;
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Kurzinfo für die Speicherplatz-Auswahl, oder null bei leerem Platz. */
export function slotInfo(slot) {
  const s = load(slot);
  return s && { flames: s.flames, time: s.time, max: s.max };
}

export function clearSave(slot = game.slot || 1) {
  try {
    localStorage.removeItem(slotKey(slot));
  } catch {
    /* nichts zu tun */
  }
}

// ---------- Prüfung ----------

const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const safeKey = (k) =>
  k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && k.length <= 64;
const num = (v, min, max, def) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
const int = (v, min, max, def) => Math.round(num(v, min, max, def));

/** Kopiert eine flache Zuordnung (Schlüssel → Wert), nur mit gültigen Werten. */
function cleanMap(src, check) {
  const out = {};
  if (!isObj(src)) return out;
  for (const k of Object.keys(src).slice(0, 5000)) {
    if (safeKey(k) && check(src[k])) out[k] = src[k];
  }
  return out;
}

const flagValue = (v) => v === true || v === 1;
const smallInt = (v) => Number.isInteger(v) && v >= 0 && v <= 99;

/** Hebt ältere Spielstände auf das aktuelle Format. */
function migrate(s) {
  // v1 → v2: neue Felder (Herzteile, Erz, Splitter, Schmied, Talente) bekommen
  // ihre Startwerte automatisch aus newSave(); nichts umzurechnen.
  return s;
}

/**
 * Prüft einen (unsicheren) Spielstand und gibt einen sauberen zurück,
 * oder `null`, wenn er unbrauchbar ist.
 */
export function sanitizeSave(input) {
  if (!isObj(input) || !isObj(input.items)) return null;
  if (typeof input.v === 'number' && input.v > SAVE_VERSION) return null;
  const s = migrate(input);
  const out = newSave();

  out.max = int(s.max, 6, 40, 6);
  out.max -= out.max % 2;
  out.hp = int(s.hp, 1, out.max, out.max);
  out.sparks = int(s.sparks, 0, 9999, 0);
  out.bombs = int(s.bombs, 0, 30, 0);
  out.arrows = int(s.arrows, 0, 60, 0);
  out.flames = int(s.flames, 0, 3, 0);
  out.deaths = int(s.deaths, 0, 1e6, 0);
  out.time = num(s.time, 0, 1e8, 0);
  for (const it of ITEM_NAMES) out.items[it] = s.items[it] === true;
  out.sel = USABLE.includes(s.sel) ? s.sel : 'bombs';
  out.hpieces = int(s.hpieces, 0, 3, 0);
  out.ore = int(s.ore, 0, 99, 0);
  out.shards = int(s.shards, 0, 99, 0);
  out.swordLv = int(s.swordLv, 1, 3, 1);
  out.armor = int(s.armor, 0, 2, 0);
  out.talents = cleanMap(s.talents, flagValue);

  out.done = cleanMap(s.done, flagValue);
  out.opened = cleanMap(s.opened, flagValue);
  out.cleared = cleanMap(s.cleared, flagValue);
  out.flags = cleanMap(s.flags, flagValue);
  out.visited = cleanMap(s.visited, flagValue);
  out.keys = cleanMap(s.keys, smallInt);

  if (isObj(s.tiles)) {
    for (const wid of Object.keys(s.tiles)) {
      if (!safeKey(wid)) continue;
      out.tiles[wid] = cleanMap(
        s.tiles[wid],
        (t) => Number.isInteger(t) && t >= 0 && t <= MAX_TILE_ID,
      );
      for (const i of Object.keys(out.tiles[wid])) {
        const n = Number(i);
        if (!Number.isInteger(n) || n < 0 || n >= MAX_TILE_INDEX) delete out.tiles[wid][i];
      }
    }
  }

  if (isObj(s.pos) && Number.isFinite(s.pos.x) && Number.isFinite(s.pos.y)) {
    out.pos = { x: num(s.pos.x, 0, 1000, 0), y: num(s.pos.y, 0, 1000, 0) };
  }
  return out;
}
