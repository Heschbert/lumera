/**
 * Spielstand: Anlegen, Speichern, Laden und Prüfen.
 *
 * Alles, was aus dem localStorage kommt, gilt als unsicher (es kann von Hand
 * verändert oder von einer alten Version sein). `sanitizeSave` baut deshalb
 * immer einen frischen Spielstand und übernimmt nur Felder mit gültigem Typ
 * und Wertebereich. Unbekannte Felder fallen weg.
 */
import { game } from './state.js';
import { DIFFICULTIES, settings } from './settings.js';
import { unpackSave } from './pack.js';
import { BLESSINGS, TALENTS, blessedTalents, maxLife } from '../game/progress.js';
import {
  OLD_KINDS,
  UNIQUES,
  growUniques,
  SLOTS as EQ_SLOTS,
  salvageValue,
  sanitizeItem,
  score,
  giveGlutklinge,
} from '../game/loot.js';
import { newComp, sanitizeComp } from '../game/companions.js';
import { newStory, sanitizeStory } from '../game/choices.js';

const SAVE_KEY = 'lumera-v1';
/** Anzahl Speicherplätze. Platz 1 nutzt den alten Schlüssel (kompatibel). */
export const SLOTS = 3;
/** Bei Änderungen am Format erhöhen und in `migrate` nachziehen. */
export const SAVE_VERSION = 26;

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
  'magnet',
  'jet',
  'fire',
  'beam',
  'horn',
  'holo',
  'grav',
];
/** Gegenstände, die man auf B legen kann. */
export const USABLE = [
  'bombs',
  'bow',
  'hook',
  'lantern',
  'boomerang',
  'fire',
  'beam',
  'horn',
  'jet',
  'magnet',
  'holo',
  'grav',
];

/** Oberwelten der Epochen (siehe world/epochs.js). */
export const EPOCH_IDS = ['over', 'stone', 'anti', 'sea', 'steam', 'elec', 'city', 'space'];

export const slotKey = (n) => (n === 1 ? SAVE_KEY : `${SAVE_KEY}-s${n}`);
const MAX_TILE_ID = 82;
const MAX_TILE_INDEX = 1 << 20;
/** Breite der Oberwelt vor v3 und heute (siehe world/overworld.js). */
const OLD_OVER_W = 100;
export const OVER_W = 150;

export function newSave() {
  return {
    v: SAVE_VERSION,
    /** Schwierigkeit dieses Spielstands (#145); null bei alten Ständen: es gilt die zuletzt eingestellte. */
    diff: null,
    hp: 40,
    max: 40, // abgeleitet: maxLife() aus Stufe, Ausdauer und Lebenskristallen
    sparks: 0,
    bombs: 0,
    arrows: 0,
    beat: {},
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
    // Plaudern: je Figur, was sie schon erzählt hat (game/gossip.js)
    talk: {},
    deaths: 0,
    time: 0,
    pos: null,
    // seit v2
    ore: 0, // Erz für den Schmied
    shards: 0, // gefundene Lichtsplitter (je einer +3 Leben, +2 Licht)
    swordLv: 1,
    armor: 0,
    bless: {}, // seit v11: gewählter Flammensegen je Flamme (0 oder 1, game/progress.js)
    talents: {}, // Talentränge, abgeleitet aus `bless` (beim Laden neu berechnet)
    skill: null, // Fähigkeit auf der Lichtkugel
    lp: 999, // Licht (wird auf das Höchste begrenzt)
    // seit v3
    bkeys: {}, // große Schlüssel je Dungeon
    marks: 0, // Bierdeckel aus der BEIZ (game/prizes.js)
    lenses: 0, // Leuchtturm-Linsen (Kapitel 2)
    beacons: {}, // entzündete Leuchtfeuer-Säulen (Schnellreise)
    trade: 0, // Fortschritt der Tauschkette
    kills: 0, // besiegte Gegner (Kopfgeld)
    bushes: 0, // geschnittene Büsche (Geheimnis)
    pets: 0, // wie oft Mika gestreichelt wurde
    // Epochen
    ep: 'over', // Oberwelt, in der Lio gerade unterwegs ist
    // seit v6: Stufen
    lv: 1,
    xp: 0,
    lifeBonus: 0, // dauerhaft mehr Leben durch Lebenskräuter und -kristalle
    // Ausrüstung: vier Plätze, kein Rucksack (seit v11, siehe game/loot.js)
    eq: Object.fromEntries(EQ_SLOTS.map(([k]) => [k, null])),
    alt: Object.fromEntries(EQ_SLOTS.map(([k]) => [k, null])), // Ersatz je Platz (#113)
    relics: {}, // Andenken-Regal: Einzelstücke nach Namen (#114)
    pots: 0, // Heiltränke
    comp: newComp(), // Begleiter (siehe game/companions.js)
    story: newStory(), // Entscheidungen, Waage, Tagebuch (siehe game/choices.js)
    saved: 0, // Zeitpunkt des letzten Speicherns (ms), für die Spielstand-Übersicht
    name: '', // Name des Profils (leer: „Profil 1“ usw.)
  };
}

export function store() {
  // Im Übungshof (game/tutorial.js) liegen Leihgaben im Spielstand: nicht speichern
  if (game.tut || game.arms) return;
  try {
    game.S.saved = Date.now();
    game.S.diff = settings.diff;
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
  if (!s) return null;
  const comp = s.comp.act;
  return { time: s.time, lv: s.lv, ep: s.ep, saved: s.saved, comp, name: s.name, S: s };
}

/** Profilname bereinigen: keine Steuerzeichen, höchstens 20 Zeichen. */
export const cleanName = (v) =>
  typeof v === 'string'
    ? [...v]
        .filter((c) => c.charCodeAt(0) >= 32 && c !== '\u007f')
        .join('')
        .trim()
        .slice(0, 20)
    : '';

/** Rohen Spielstand eines Platzes schreiben (z. B. kopiert oder aus einer Datei). */
export function writeSlot(slot, S) {
  try {
    localStorage.setItem(slotKey(slot), JSON.stringify(S));
    return true;
  } catch {
    return false;
  }
}

/** Erster freier Speicherplatz, oder 0. */
export function freeSlot() {
  for (let n = 1; n <= SLOTS; n++) if (!load(n)) return n;
  return 0;
}

/** Spielstand als Datei-Inhalt (lesbares JSON mit Kennung). */
export const exportText = (S) => JSON.stringify({ lumera: 1, ...S });

/**
 * Spielstand aus einer Datei lesen: JSON oder ein gepackter Stand aus einem
 * Fehlerbericht. @returns {ReturnType<typeof newSave>|null}
 */
export async function importText(text) {
  if (typeof text !== 'string' || text.length > 400_000) return null;
  let raw = null;
  try {
    raw = JSON.parse(text);
  } catch {
    raw = await unpackSave(text);
  }
  if (!isObj(raw)) return null;
  return sanitizeSave(raw);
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
  // v2 → v3: die Oberwelt ist breiter geworden (100 → OVER_W Kacheln). Gespeicherte
  // Kachel-Änderungen der Oberwelt sind nach Index abgelegt und werden umgerechnet.
  if ((typeof s.v !== 'number' || s.v < 3) && isObj(s.tiles) && isObj(s.tiles.over)) {
    const moved = {};
    for (const k of Object.keys(s.tiles.over)) {
      const i = Number(k);
      if (!Number.isInteger(i) || i < 0) continue;
      moved[Math.floor(i / OLD_OVER_W) * OVER_W + (i % OLD_OVER_W)] = s.tiles.over[k];
    }
    s = { ...s, tiles: { ...s.tiles, over: moved } };
  }
  // v3 → v4: sieben Dungeons haben einen Ostflügel bekommen und sind 4 statt 3 Räume
  // breit (45 → 60 Kacheln). Ihre gespeicherten Kachel-Änderungen werden umgerechnet.
  if ((typeof s.v !== 'number' || s.v < 4) && isObj(s.tiles)) {
    const tiles = { ...s.tiles };
    for (const id of WIDER_DUNGEONS) {
      if (!isObj(tiles[id])) continue;
      const moved = {};
      for (const k of Object.keys(tiles[id])) {
        const i = Number(k);
        if (!Number.isInteger(i) || i < 0) continue;
        moved[Math.floor(i / 45) * 60 + (i % 45)] = tiles[id][k];
      }
      tiles[id] = moved;
    }
    s = { ...s, tiles };
  }
  // v4 → v5: In Frostfeste, Moorgrund, Ruinenhalle und Himmelsstiege lag der große
  // Schlüssel früher in einer Truhe, die seit dem Ostflügel einen kleinen Schlüssel
  // enthält (der große liegt jetzt im Flügel). Wer die Truhe noch nach altem Stand
  // geöffnet hat, hat den großen, aber keinen kleinen Schlüssel für die Flügeltür.
  if ((typeof s.v !== 'number' || s.v < 5) && isObj(s.opened) && isObj(s.bkeys)) {
    const keys = isObj(s.keys) ? { ...s.keys } : {};
    for (const [id, [oldRoom, wingRoom]] of Object.entries(OLD_BKEY_CHESTS)) {
      if (s.opened[id + ':' + oldRoom] && s.bkeys[id] && !s.opened[id + ':' + wingRoom + ':c'])
        keys[id] = (Number.isInteger(keys[id]) ? keys[id] : 0) + 1;
    }
    s = { ...s, keys };
  }
  // v5 → v6: Herzen werden zu Lebenspunkten. Gefundene Herzcontainer und -teile
  // bleiben als Lebensbonus erhalten (ein Herz = 10 Leben).
  if (typeof s.v !== 'number' || s.v < 6) {
    const hearts = (num(s.max, 6, 40, 6) - 6) / 2 + int(s.hpieces, 0, 3, 0) / 4;
    s = { ...s, lifeBonus: Math.round(hearts * 10), hp: undefined };
  }
  // v6 → v7: Talentbaum. Früher kosteten Talente Lichtsplitter; jetzt gibt jeder
  // Splitter einen Talentpunkt. Gelernte Talente bleiben auf Rang 1, die
  // ausgegebenen Splitter kommen zurück in den Vorrat.
  if (typeof s.v !== 'number' || s.v < 7) {
    const talents = isObj(s.talents) ? s.talents : {};
    let back = 0;
    for (const [id, cost] of Object.entries(OLD_TALENT_COST)) if (talents[id]) back += cost;
    s = { ...s, shards: int(s.shards, 0, 99, 0) + back };
  }
  // v7 → v8: das Dorf ist neu angeordnet. Gespeicherte Kachel-Änderungen im
  // Dorfbereich (Büsche, Steine …) passen nicht mehr zu den neuen Häusern.
  if ((typeof s.v !== 'number' || s.v < 8) && isObj(s.tiles) && isObj(s.tiles.over)) {
    const over = {};
    for (const k of Object.keys(s.tiles.over)) {
      const i = Number(k),
        x = i % OVER_W,
        y = Math.floor(i / OVER_W);
      if (x >= VILLAGE_OLD.x0 && x <= VILLAGE_OLD.x1 && y >= VILLAGE_OLD.y0 && y <= VILLAGE_OLD.y1)
        continue;
      over[k] = s.tiles.over[k];
    }
    s = { ...s, tiles: { ...s.tiles, over } };
  }
  // v8 → v9: nur noch Doggo läuft mit (#33). Fenn wird Doggo, die anderen
  // Begleiter werden Weggefährten der Geschichte (Flagge ally_<id>), ihre
  // Ausrüstung kommt zurück in den Rucksack.
  if ((typeof s.v !== 'number' || s.v < 9) && isObj(s.comp) && isObj(s.comp.have)) {
    const flags = isObj(s.flags) ? { ...s.flags } : {};
    const inv = Array.isArray(s.inv) ? [...s.inv] : [];
    const have = {};
    for (const [id, c] of Object.entries(s.comp.have)) {
      if (!isObj(c)) continue;
      const eq = isObj(c.eq) ? c.eq : {};
      if (id === 'fenn') {
        have.doggo = { ...c, eq: { body: eq.body || null, trinket: eq.trinket || null } };
        if (eq.weapon) inv.push(eq.weapon);
      } else {
        flags['ally_' + id] = 1;
        for (const it of Object.values(eq)) if (it) inv.push(it);
      }
    }
    if (flags.gone_fenn) flags.gone_doggo = 1;
    const map = (id) => (id === 'fenn' ? 'doggo' : '');
    s = {
      ...s,
      flags,
      inv,
      comp: { have, act: map(s.comp.act) || (have.doggo ? 'doggo' : ''), heart: map(s.comp.heart) },
    };
  }
  // v9 → v10: Die Dungeons der Epochen haben eigene Grundrisse (#88, world/layouts.js). Gespeicherte
  // Kacheln, Truhen und Räume passen nicht mehr; der Dungeon beginnt frisch. Wer den Boss schon
  // besiegt hat, bekommt beide Schlüssel, damit die Schlosstüren beim Wiederkommen aufgehen.
  if (typeof s.v !== 'number' || s.v < 10) {
    const pick = (o, id) =>
      isObj(o) ? Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(id + ':'))) : o;
    const tiles = isObj(s.tiles) ? { ...s.tiles } : s.tiles;
    const keys = isObj(s.keys) ? { ...s.keys } : {};
    let { opened, cleared, visited } = s;
    for (const id of EPOCH_DUNS) {
      if (isObj(tiles)) delete tiles[id];
      opened = pick(opened, id);
      cleared = pick(cleared, id);
      visited = pick(visited, id);
      keys[id] = isObj(s.done) && s.done[id] ? 2 : 0;
    }
    s = { ...s, tiles, keys, opened, cleared, visited };
  }
  // v10 → v11 (#100): vier Ausrüstungsplätze, kein Rucksack, keine Begleiter-Ausrüstung. Je Platz
  // bleibt das stärkste Teil, alles andere wird zu Funken. Bricks Sonnenbrille wird ein Andenken.
  // Talente und Grundwerte entfallen; die Flammensegen wählt man im Spiel nach.
  if (typeof s.v !== 'number' || s.v < 11) {
    const flags = isObj(s.flags) ? { ...s.flags } : {};
    const all = [];
    if (isObj(s.eq)) for (const [k, it] of Object.entries(s.eq)) all.push([it, k]);
    if (Array.isArray(s.inv)) for (const it of s.inv.slice(0, 200)) all.push([it, '']);
    if (isObj(s.comp) && isObj(s.comp.have))
      for (const c of Object.values(s.comp.have))
        if (isObj(c) && isObj(c.eq)) for (const it of Object.values(c.eq)) all.push([it, '']);
    const eq = {};
    let sparks = typeof s.sparks === 'number' ? s.sparks : 0,
      ore = typeof s.ore === 'number' ? s.ore : 0;
    const drop = (it) => {
      const v = salvageValue(it);
      sparks += v.sparks;
      ore += v.ore;
    };
    for (const [x, slot] of all) {
      if (!isObj(x)) continue;
      if (x.n === 'Bricks Sonnenbrille') {
        flags.glasses = 1;
        if (slot === 'head') flags.glassesOn = 1;
        continue;
      }
      const it = sanitizeItem(OLD_KINDS.includes(x.s) ? { ...x, s: 'ring' } : x);
      if (!it) continue;
      if (OLD_KINDS.includes(x.s)) drop(it);
      else if (score(it) > score(eq[it.s])) {
        if (eq[it.s]) drop(eq[it.s]);
        eq[it.s] = it;
      } else drop(it);
    }
    s = { ...s, flags, eq, inv: [], sparks, ore, talents: {}, bless: {} };
  }
  // v11 → v12 (#117): „Adlerauge“ wechselt vom Sandfeuer zum Gezeitenfeuer. Wer es hatte, behält es dort
  // und wählt beim Sandfeuer neu.
  if ((typeof s.v !== 'number' || s.v < 12) && isObj(s.bless) && s.bless.dune === 1) {
    const bless = { ...s.bless };
    delete bless.dune;
    if (isObj(s.done) && s.done.tide) bless.tide = 1;
    s = { ...s, bless };
  }
  // v12 → v13: Das Volt-Kraftwerk ist neu gebaut (Magnet und Strom), v13 → v14: die Zeche (Dampf und
  // Bänder). Sie beginnen frisch; geholte Lichtsplitter und Lebenskräuter bleiben geholt, auch wenn ihre
  // Truhe jetzt in einem anderen Raum steht.
  const ver = typeof s.v === 'number' ? s.v : 0;
  if (ver < 13)
    s = rebuilt(s, 'plant', { 'plant:2,2:pz': 'plant:2,2:pz', 'plant:2,0': 'plant:1,0' });
  // v25 → v26: Der Moostempel ist kleiner und hat eine Herzkammer. Wer schon dort war, hat den Waldpfad hinter sich
  if (ver < 26) {
    const been =
        (isObj(s.done) && s.done.moss) ||
        Object.keys(isObj(s.visited) ? s.visited : {}).some((k) => k.startsWith('moss:')),
      won = isObj(s.done) && s.done.moss;
    s = rebuilt(s, 'moss', {
      'moss:2,2': 'moss:2,2',
      'moss:2,2:pz': 'moss:2,2:pz',
      'moss:0,1': 'moss:0,1',
      'moss:2,0': 'moss:0,0',
    });
    const keys = { ...(isObj(s.keys) ? s.keys : {}) },
      bkeys = { ...(isObj(s.bkeys) ? s.bkeys : {}) },
      cleared = { ...(isObj(s.cleared) ? s.cleared : {}) };
    delete keys.moss;
    delete bkeys.moss;
    if (won) ((keys.moss = 1), (bkeys.moss = 1), (cleared['moss:1,1:pz'] = 1));
    s = { ...s, keys, bkeys, cleared };
    if (been) s.flags = { ...(isObj(s.flags) ? s.flags : {}), c0_wood: 1 };
  }
  if (ver < 14) s = rebuilt(s, 'mine', { 'mine:1,2:pz': 'mine:2,2:pz', 'mine:0,1': 'mine:0,0' });
  // v14 → v15: die übrigen fünf Epochen-Dungeons (world/kits.js)
  if (ver < 15) {
    const same = (id, ...ks) => Object.fromEntries(ks.map((k) => [`${id}:${k}`, `${id}:${k}`]));
    s = rebuilt(s, 'mammoth', same('mammoth', '2,1:pz', '4,1', '4,0', '4,0:pz'));
    s = rebuilt(s, 'labyr', {
      ...same('labyr', '2,3:pz', '1,1', '1,1:pz'),
      'labyr:2,1': 'labyr:0,1',
    });
    s = rebuilt(s, 'nebel', same('nebel', '3,1:pz', '4,0', '0,1', '0,1:pz'));
    s = rebuilt(s, 'tv', {
      ...same('tv', '1,1:pz', '0,0:pz'),
      'tv:0,1': 'tv:1,2',
      'tv:0,0': 'tv:1,1',
    });
    s = rebuilt(s, 'reactor', same('reactor', '1,2:pz', '0,0', '0,1', '2,1', '2,1:pz'));
  }
  // v15 → v16: Dünengewölbe und Gezeitenschrein sind ohne Ostflügel wieder 45 Kacheln breit. Ihre Türen
  // sind neu zu öffnen; fehlende Schlüssel reicht game/repair.js nach, geöffnete Truhen bleiben offen.
  if (ver < 16 && isObj(s.tiles)) {
    const tiles = { ...s.tiles };
    delete tiles.dune;
    delete tiles.tide;
    s = { ...s, tiles };
  }
  // v16 → v17: Das Meer reicht bis an den linken Kartenrand (#122). Alte Kachel-Änderungen lägen als
  // Wiesenstücke im Wasser.
  if (ver < 17 && isObj(s.tiles) && isObj(s.tiles.over)) {
    const over = Object.fromEntries(
      Object.entries(s.tiles.over).filter(([k]) => {
        const x = k % OVER_W,
          y = Math.floor(k / OVER_W);
        return !((x < 15 && y >= 46 && y <= 76) || (x < 37 && y >= 74 && y <= 76));
      }),
    );
    s = { ...s, tiles: { ...s.tiles, over } };
  }
  // v17 → v18: Die sieben Zeiten sind größer und neu geschnitten (#137). Kachel-Änderungen, die aufgedeckte Karte
  // und der Standort passen nicht mehr; offene Truhen und alles aus der Geschichte bleiben. Lio steht am Strudel.
  if (typeof s.v !== 'number' || s.v < 18) {
    const times = EPOCH_IDS.slice(1);
    const tiles = isObj(s.tiles) ? { ...s.tiles } : s.tiles;
    if (isObj(tiles)) for (const id of times) delete tiles[id];
    const visited = isObj(s.visited)
      ? Object.fromEntries(
          Object.entries(s.visited).filter(([k]) => !times.some((id) => k.startsWith(`o_${id}:`))),
        )
      : s.visited;
    s = { ...s, tiles, visited, pos: times.includes(s.ep) ? null : s.pos };
  }
  return s;
}

/** Spielstand für einen neu gebauten Dungeon: alles zurück, nur die Truhen in `keep` (alt → neu) bleiben offen. */
function rebuilt(s, id, keep) {
  const not = (o) =>
    isObj(o) ? Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(id + ':'))) : o;
  const tiles = isObj(s.tiles) ? { ...s.tiles } : s.tiles;
  if (isObj(tiles)) delete tiles[id];
  const opened = not(s.opened);
  if (isObj(s.opened)) for (const [a, b] of Object.entries(keep)) if (s.opened[a]) opened[b] = 1;
  return { ...s, tiles, opened, cleared: not(s.cleared), visited: not(s.visited) };
}

/** Dungeons der Epochen, die Version 10 neu anordnet (#88). */
const EPOCH_DUNS = ['mammoth', 'labyr', 'nebel', 'mine', 'plant', 'tv', 'reactor'];

/** Dorfbereich, dessen Kachel-Änderungen Version 8 verwirft. */
const VILLAGE_OLD = { x0: 22, y0: 47, x1: 61, y1: 75 };

/** Was die Talente bis Spielstand-Version 6 in Lichtsplittern kosteten. */
const OLD_TALENT_COST = {
  swiftRoll: 1,
  magnet: 1,
  quickSpin: 2,
  finisher: 2,
  bombBag: 1,
  quiver: 1,
  heartBloom: 2,
  luck: 1,
};

/** Dungeon → [Raum der früheren Großschlüssel-Truhe, Kampfraum im Flügel]. */
const OLD_BKEY_CHESTS = {
  frost: ['0,0', '3,0'],
  bog: ['0,0', '3,0'],
  ruin: ['0,0', '3,0'],
  sky: ['2,1', '3,0'],
};

/** Dungeons, die mit Spielstand-Version 4 breiter wurden (siehe world/wings.js). */
const WIDER_DUNGEONS = ['moss', 'dune', 'tide', 'frost', 'bog', 'ruin', 'sky'];

/**
 * Prüft einen (unsicheren) Spielstand und gibt einen sauberen zurück,
 * oder `null`, wenn er unbrauchbar ist.
 */
export function sanitizeSave(input) {
  if (!isObj(input) || !isObj(input.items)) return null;
  if (typeof input.v === 'number' && input.v > SAVE_VERSION) return null;
  const s = migrate(input);
  const out = newSave();

  out.sparks = int(s.sparks, 0, 9999, 0);
  // Obergrenzen mit Segen (stat.maxBombs, stat.maxArrows)
  out.bombs = int(s.bombs, 0, 50, 0);
  out.arrows = int(s.arrows, 0, 99, 0);
  // Besiegte Gegnerarten (Waffenübungsplatz): Art → höchste Gebietsstufe
  out.beat = cleanMap(s.beat, (v) => Number.isInteger(v) && v >= 1 && v <= 99);
  out.flames = int(s.flames, 0, 3, 0);
  out.deaths = int(s.deaths, 0, 1e6, 0);
  out.time = num(s.time, 0, 1e8, 0);
  out.saved = num(s.saved, 0, 1e14, 0);
  out.name = cleanName(s.name);
  out.diff = Object.hasOwn(DIFFICULTIES, s.diff) ? s.diff : null;
  for (const it of ITEM_NAMES) out.items[it] = s.items[it] === true;
  out.sel = USABLE.includes(s.sel) ? s.sel : 'bombs';
  out.ore = int(s.ore, 0, 99, 0);
  out.shards = int(s.shards, 0, 99, 0);
  out.swordLv = int(s.swordLv, 1, 3, 1);
  out.armor = int(s.armor, 0, 2, 0);
  // Flammensegen: nur bekannte Flammen und Wahl 0 oder 1; die Talentränge folgen daraus
  if (isObj(s.bless))
    for (const b of BLESSINGS)
      if (s.bless[b.at] === 0 || s.bless[b.at] === 1) out.bless[b.at] = s.bless[b.at];
  out.talents = blessedTalents(out.bless);
  const skills = TALENTS.filter((t) => t.skill && out.talents[t.id]).map((t) => t.id);
  out.skill = skills.includes(s.skill) ? s.skill : skills[0] || null;
  out.lp = num(s.lp, 0, 999, 999);
  out.bkeys = cleanMap(s.bkeys, flagValue);
  out.beacons = cleanMap(s.beacons, flagValue);
  out.marks = int(s.marks, 0, 999, 0);
  out.lenses = int(s.lenses, 0, 4, 0);
  out.trade = int(s.trade, 0, 20, 0);
  out.kills = int(s.kills, 0, 1e6, 0);
  out.bushes = int(s.bushes, 0, 1e6, 0);
  out.pets = int(s.pets, 0, 1e6, 0);
  out.ep = EPOCH_IDS.includes(s.ep) ? s.ep : 'over';
  out.lv = int(s.lv, 1, 50, 1);
  out.xp = int(s.xp, 0, 1e7, 0);
  out.lifeBonus = int(s.lifeBonus, 0, 500, 0);
  out.pots = int(s.pots, 0, 6, 0);
  const seen = new Set();
  const fresh = (x) => {
    const it = sanitizeItem(x);
    if (!it || seen.has(it.u)) return null;
    seen.add(it.u);
    return it;
  };
  if (isObj(s.eq))
    for (const [slot, , kind] of EQ_SLOTS) {
      const it = fresh(s.eq[slot]);
      out.eq[slot] = it && it.s === kind ? it : null;
    }
  if (isObj(s.alt))
    for (const [slot, , kind] of EQ_SLOTS) {
      const it = fresh(s.alt[slot]);
      out.alt[slot] = it && it.s === kind && it.r !== 4 ? it : null;
    }
  // Andenken-Regal: nur bekannte Einzelstücke, jedes einmal
  if (isObj(s.relics))
    for (const u of UNIQUES) {
      const it = Object.hasOwn(s.relics, u.n) ? fresh(s.relics[u.n]) : null;
      const worn = Object.values(out.eq).some((x) => x && x.r === 4 && x.n === u.n);
      if (it && it.r === 4 && it.n === u.n && it.s === u.s && !worn) out.relics[u.n] = it;
    }
  if (out.items.sword) giveGlutklinge(out); // seit v12 (#115)
  growUniques(out);
  out.comp = sanitizeComp(s.comp);
  out.story = sanitizeStory(s.story);
  out.max = maxLife(out);
  out.hp = int(s.hp, 1, out.max, out.max);

  out.talk = cleanMap(s.talk, (v) => Number.isInteger(v) && v > 0 && v < 2 ** 31);
  out.done = cleanMap(s.done, flagValue);
  out.opened = cleanMap(s.opened, flagValue);
  out.cleared = cleanMap(s.cleared, flagValue);
  out.flags = cleanMap(s.flags, flagValue);
  // Ältere Spielstände: wer schon weiter war, hat die neuen Szenen hinter sich
  // Mitten in der Nacht der Leere geladen: Sie beginnt neu bei Aldren, das Dorf ist noch wach
  delete out.flags.c0_stranger;
  if (out.flags.ep_stone && !out.flags.c0_night) out.flags.c0_night = out.flags.c0_grey = 1;
  if (out.flags.ant_met && !out.flags.an_spy)
    for (const k of ['an_spy', 'an_arena', 'an_council', 'an_talia', 'an_oracle']) out.flags[k] = 1;
  if ((out.flags.ant_games || out.done.labyr) && !out.flags.an_sealed) out.flags.an_sealed = 1;
  if (out.done.labyr) out.flags.an_pyth = 1;
  if ((out.flags.sea_nav || out.done.nebel) && !out.flags.sea_map)
    out.flags.sea_met = out.flags.sea_map = 1;
  if (out.done.nebel && !out.flags.sea_varga) out.flags.sea_varga = out.flags.varga_alive = 1;
  // v18 → v19: Der Weg zur Nebelgrotte ist eine Seefahrt, und Maren gibt das Sturmhorn schon am Steg. Wer den
  // Schlagbaum schon offen hatte, behält ihn offen.
  if (!(s.v >= 19)) {
    if (out.flags.sea_map) out.flags.sea_sail = 1;
    if (out.flags.sea_met) out.items.horn = true;
  }
  // v19 → v20: Die Glutfackel gibt Ula schon nach der Sabotage; wer schon in der Höhle war, hat den Sturm hinter sich
  if (!(s.v >= 20)) {
    if (out.flags.st_sab) out.items.fire = true;
    if (Object.keys(isObj(s.visited) ? s.visited : {}).some((k) => k.startsWith('mammoth:'))) {
      out.flags.st_storm = 1;
      out.cleared['stone:eis:pz'] = 1;
    }
  }
  // v20 → v21: Der Bronzespiegel kommt aus den Katakomben; wer schon am Tempelberg war, hat Wege und Siegel hinter sich
  if (!(s.v >= 21)) {
    if (out.flags.an_sealed || out.done.labyr) {
      out.flags.an_cata = 1;
      out.items.beam = true;
    }
    if (Object.keys(isObj(s.visited) ? s.visited : {}).some((k) => k.startsWith('labyr:')))
      out.cleared['anti:sonne:pz'] = 1;
  }
  // v21 → v22: Hanna gibt den Dampfstoß schon vor der Zeche; wer dort war, hat Rohre und Stollen hinter sich
  if (!(s.v >= 22)) {
    if (out.flags.steam_wit) out.items.jet = true;
    if (Object.keys(isObj(s.visited) ? s.visited : {}).some((k) => k.startsWith('mine:'))) {
      out.flags.steam_lore = 1;
      out.cleared['steam:rohre:pz'] = 1;
    }
  }
  // v22 → v23: Ida gibt den Magneten schon in der Stadt; wer weiter war, hat Schaltkreis und Dächer hinter sich
  if (!(s.v >= 23)) {
    if (out.flags.el_ida) out.items.magnet = true;
    if (out.flags.el_shade || out.done.plant) out.cleared['elec:netz:pz'] = 1;
    if (Object.keys(isObj(s.visited) ? s.visited : {}).some((k) => k.startsWith('plant:')))
      out.flags.el_roofs = 1;
  }
  // v23 → v24: Kira gibt das Hologramm schon in der Stadt; war der Bauzaun offen, bleiben Kameras und U-Bahn erledigt
  if (!(s.v >= 24)) {
    if (out.flags.ci_brick) out.items.holo = true;
    if (out.flags.city_code || out.done.tv) {
      out.cleared['city:kameras:pz'] = 1;
      out.flags.ci_metro = 1;
    }
  }
  // v24 → v25: Sola gibt den Schwebegurt; wer schon im Reaktor war, hat Krater und Außenbordgang hinter sich
  if (!(s.v >= 25)) {
    if (out.flags.sp_sola) out.items.grav = true;
    if (Object.keys(isObj(s.visited) ? s.visited : {}).some((k) => k.startsWith('reactor:'))) {
      out.flags.sp_eva = 1;
      out.cleared['space:zellen:pz'] = 1;
    }
  }
  if ((out.flags.steam_valve || out.done.mine) && !out.flags.steam_wit)
    out.flags.steam_hid = out.flags.steam_wit = 1;
  if (out.done.mine) out.flags.steam_stahl = 1;
  // Kapitel 5 neu: alte Stände mit Telefon-Schranke oder Kraftwerk überspringen die neuen Szenen
  if (out.flags.elec_call || out.done.plant)
    out.flags.el_arr = out.flags.el_ida = out.flags.el_shade_talk = out.flags.el_shade = 1;
  if (out.done.plant) out.flags.el_edda = 1;
  // Kapitel 6 neu: geknackter Bauzaun oder Fernsehturm überspringen Kira, Museum und Brick
  if (out.flags.city_code || out.done.tv)
    out.flags.ci_arr = out.flags.ci_museum = out.flags.ci_brick = 1;
  if (out.done.tv) out.flags.ci_sven = 1;
  // Kapitel 7 neu: gelandeter Lander oder Reaktor überspringen Ankunft und Beweise
  if (out.flags.space_land || out.done.reactor)
    out.flags.sp_arr = out.flags.sp_elias = out.flags.sp_robbi = out.flags.sp_sola = 1;
  if (out.done.reactor) out.flags.sp_final = out.flags.end_normal = 1;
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
