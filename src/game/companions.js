/**
 * Begleiter (#33): Nur Doggo läuft mit – der Hund aus der Steinzeit, den Lio aus
 * einer Falle befreit. Er steigt mit Lio auf, trägt Halsband und Weste, baut
 * Bindung auf, fällt im Kampf nur aus und wittert Truhen. Die Gefährten der
 * Geschichte (Talia, Maren, Kessel, Ida, Kira, Robbi) laufen nicht mehr mit; ob
 * sie sich Lio angeschlossen haben, steht in den Flaggen `ally_<id>` (siehe `ally`).
 *
 * Spielstand: S.comp = { have: { doggo: { bond, eq: {body, trinket}, talk, pet } }, act, heart }
 * Laufzustand (nicht gespeichert): game.comp = { id, x, y, hp, max, down, cd, pose, ... }
 */
import { DIFFICULTIES, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { MODS } from './loot.js';
import { areaLevel } from './progress.js';

/** Wer mitläuft. `range`: Angriffsweite in Pixeln. */
export const COMPANIONS = {
  doggo: {
    name: 'Doggo',
    ep: 'stone',
    epName: 'Steinzeit',
    role: 'Hund',
    kind: 'dog',
    col: '#b07a44',
    hp: 30,
    dmg: 1,
    range: 14,
    cd: 1.1,
    sp: 104,
    fight: 'Schneller Biss, bellt Gegner an',
    special: 'Umreißen: Bisse werfen Gegner kurz zu Boden.',
    outside: 'Wittert Truhen und Verstecke in der Nähe. Streicheln: A neben ihm.',
  },
};

/** Gefährten der Geschichte (laufen nicht mit, Namen für Texte und das Finale). */
export const ALLY_NAMES = {
  talia: 'Talia',
  maren: 'Maren',
  kessel: 'Kessel',
  ida: 'Ida',
  kira: 'Kira',
  robbi: 'Robbi',
};

/** Hat sich dieser Gefährte der Geschichte Lio angeschlossen (und ist noch da)? */
export const ally = (id, S = game.S) => !!S.flags['ally_' + id];

export const COMP_IDS = Object.keys(COMPANIONS);

/** Ausrüstungsplätze der Begleiter und welche Arten dort passen. */
export const COMP_SLOTS = [
  ['trinket', 'Halsband', ['amulet', 'ring']],
  ['body', 'Weste', ['body']],
];

/** Bindungspunkte für Bindungsstufe 1 … 5. */
export const BOND_AT = [0, 15, 45, 90, 150, 230];
export const BOND_MAX = 5;
/** Ab dieser Bindungsstufe ist die Spezialfähigkeit frei. */
export const SPECIAL_AT = 3;

export const newComp = () => ({ have: {}, act: '', heart: '', treats: 3 });

/** Bindungsstufe 0 … 5 aus Bindungspunkten. */
export function bondLevel(p) {
  let lv = 0;
  while (lv < BOND_MAX && p >= BOND_AT[lv + 1]) lv++;
  return lv;
}

/** Summe der Eigenschaften der Ausrüstung eines Begleiters. */
export function compGear(c) {
  const g = {};
  for (const k of Object.keys(MODS)) g[k] = 0;
  for (const it of Object.values(c?.eq || {})) {
    if (!it) continue;
    for (const [k, v] of Object.entries(it.m)) g[k] += v;
  }
  return g;
}

/** Werte eines Begleiters: Leben, Schaden je Treffer (wie Lio, in Zehnteln), Abwehr. */
export function compStats(id, S = game.S) {
  const d = COMPANIONS[id];
  const c = S.comp.have[id];
  const g = compGear(c);
  const heart = S.comp.heart === id ? 1.15 : 1;
  const lv = S.lv;
  return {
    max: Math.round((d.hp * (1 + (lv - 1) * 0.12) + g.life + g.vit * 3) * heart),
    dmg:
      d.dmg *
      1.6 *
      (1 + (lv - 1) * 0.05) *
      (1 + (g.dmg + g.rng + g.tool) / 100) *
      (1 + (g.str + g.dex) * 0.02) *
      heart,
    def: g.def,
  };
}

/**
 * Begleiter neu aufnehmen. Doggo läuft sofort mit; ein Gefährte der Geschichte
 * wird nur vermerkt (`ally_<id>`).
 */
export function joinCompanion(id, S = game.S) {
  if (S.flags['gone_' + id]) return false;
  if (ALLY_NAMES[id]) {
    if (S.flags['ally_' + id]) return false;
    S.flags['ally_' + id] = 1;
    return true;
  }
  if (!COMPANIONS[id] || S.comp.have[id]) return false;
  S.comp.have[id] = {
    bond: 0,
    eq: { body: null, trinket: null },
    talk: 0,
    pet: 0,
    food: 80,
    mood: 80,
  };
  if (!S.comp.act) S.comp.act = id;
  spawnCompanion();
  return true;
}

/** Ein Begleiter verlässt Lio für immer (Folge einer Entscheidung). */
export function leaveCompanion(id, S = game.S) {
  if (ALLY_NAMES[id] && S.flags['ally_' + id]) {
    delete S.flags['ally_' + id];
    S.flags['gone_' + id] = 1;
    return true;
  }
  if (!S.comp.have[id]) return false;
  delete S.comp.have[id];
  if (S.comp.heart === id) S.comp.heart = '';
  if (S.comp.act === id) S.comp.act = Object.keys(S.comp.have)[0] || '';
  S.flags['gone_' + id] = 1;
  spawnCompanion();
  return true;
}

/** Darf hier gewechselt werden? Nicht in Verliesen und nicht während eines Bosskampfs. */
export const canSwitch = () => !!game.world && !!game.world.ow && !game.boss;

/** Aktiven Begleiter wählen (oder mit '' ins Lager schicken). */
export function setActive(id, S = game.S) {
  if (id && !S.comp.have[id]) return false;
  S.comp.act = id;
  spawnCompanion();
  return true;
}

/** Gefährte des Herzens: bekommt mehr Kraft, eigene Gespräche und eine Rolle im Finale. */
export function setHeart(id, S = game.S) {
  if (id && !S.comp.have[id]) return false;
  S.comp.heart = id;
  if (game.comp && game.comp.id === id) game.comp.max = compStats(id, S).max;
  return true;
}

/** Bindung erhöhen; meldet true bei einer neuen Bindungsstufe. */
export function addBond(id, n, S = game.S) {
  const c = S.comp.have[id];
  if (!c) return false;
  const before = bondLevel(c.bond);
  const mul = S.comp.heart === id ? 1.5 : 1;
  c.bond = Math.min(BOND_AT[BOND_MAX], c.bond + n * mul);
  return bondLevel(c.bond) > before;
}

/** Teil aus Lios Rucksack einem Begleiter anlegen; das alte wandert zurück. */
export function compEquip(id, slot, u, S = game.S) {
  const c = S.comp.have[id];
  const def = COMP_SLOTS.find((s) => s[0] === slot);
  const i = S.inv.findIndex((x) => x.u === u);
  if (!c || !def || i < 0 || !def[2].includes(S.inv[i].s)) return false;
  const it = S.inv.splice(i, 1)[0];
  if (c.eq[slot]) S.inv.splice(i, 0, c.eq[slot]);
  c.eq[slot] = it;
  if (game.comp && game.comp.id === id) game.comp.max = compStats(id, S).max;
  return true;
}

/** Teil eines Begleiters zurück in den Rucksack legen. */
export function compUnequip(id, slot, S = game.S) {
  const c = S.comp.have[id];
  if (!c || !c.eq[slot] || S.inv.length >= 40) return false;
  S.inv.push(c.eq[slot]);
  c.eq[slot] = null;
  if (game.comp && game.comp.id === id) game.comp.max = compStats(id, S).max;
  return true;
}

/** Laufzustand des aktiven Begleiters neben Lio erzeugen (beim Weltwechsel und Wechsel). */
export function spawnCompanion() {
  const S = game.S;
  const id = S && S.comp.act;
  if (!id || !game.P) {
    game.comp = null;
    return;
  }
  const keep = game.comp && game.comp.id === id ? game.comp : null;
  const st = compStats(id, S);
  game.comp = {
    id,
    x: game.P.x - 14,
    y: game.P.y + 6,
    w: 10,
    h: 8,
    hp: keep ? Math.min(keep.hp, st.max) : st.max,
    max: st.max,
    down: keep ? keep.down : 0,
    cd: 1,
    inv: 0,
    dir: 0,
    anim: 0,
    moving: false,
    atk: 0,
    tgt: null,
    sniff: 0,
    near: 0,
    // Doggos Verhalten: stand/sit/lie/sniff, Wedeln, Bellen, Streicheln
    pose: 'stand',
    idle: 0,
    wag: 0,
    bark: 0,
    pet: 0,
    hop: 0,
    side: 1,
  };
}

/** Schaden, den ein Begleiter durch einen Gegner mit Grundstärke `dmg` nimmt. */
export function compDamage(dmg, def, L = areaLevel()) {
  const pts = dmg * 4 * (1 + (L - 1) * 0.1) * DIFFICULTIES[settings.diff].dmg;
  return Math.max(1, Math.round(pts * (1 - def / (def + 50 + 10 * L))));
}

/** Gesprächszeilen je Bindungsstufe (0 fremd … 5 vertraut). */
export const TALK = {
  doggo: [
    'Doggo schnuppert an deiner Hand und weicht zurück.',
    'Doggo wedelt kurz. Dann tut er, als wäre nichts gewesen.',
    'Doggo legt sich auf deine Füße. Sie werden warm.',
    'Doggo heult leise in Richtung Mond. Dann sieht er dich an, als wolle er sagen: du auch.',
    'Doggo bringt dir einen Stock. Er ist fast so groß wie er selbst.',
    'Doggo weicht dir nicht mehr von der Seite. Auch nicht im Schlaf.',
  ],
};

/**
 * Doggo streicheln (A neben ihm): Herzchen, und alle 30 Sekunden ein wenig Bindung.
 * Meldet { up } bei neuer Bindungsstufe.
 */
export function petDoggo(S = game.S) {
  const c = S.comp.have.doggo;
  if (!c) return { up: false };
  let up = false;
  c.mood = Math.min(100, (c.mood ?? 80) + 15);
  if (S.time - (c.pet || 0) >= 30 || !c.pet) {
    c.pet = Math.max(1, S.time);
    up = addBond('doggo', 2, S);
  }
  return { up };
}

/** Ein Gespräch mit dem Begleiter: Zeile passend zur Bindung, einmal pro 2 Minuten mehr Bindung. */
export function talkLine(id, S = game.S) {
  const c = S.comp.have[id];
  const lines = TALK[id];
  const line = lines[Math.min(lines.length - 1, bondLevel(c.bond))];
  c.mood = Math.min(100, (c.mood ?? 80) + 10);
  let up = false;
  if (S.time - (c.talk || 0) >= 120 || !c.talk) {
    c.talk = Math.max(1, S.time);
    up = addBond(id, 4, S);
  }
  return { line, up };
}

/** Spielstand-Daten der Begleiter prüfen. `sanitizeItem` prüft ein Teil und verhindert doppelte Nummern. */
export function sanitizeComp(x, sanitizeItem) {
  const out = newComp();
  if (!x || typeof x !== 'object') return out;
  const have = x.have && typeof x.have === 'object' ? x.have : {};
  for (const id of COMP_IDS) {
    const c = have[id];
    if (!c || typeof c !== 'object') continue;
    const bond = Number(c.bond);
    const eq = { body: null, trinket: null };
    for (const [slot, , kinds] of COMP_SLOTS) {
      const it = c.eq && sanitizeItem(c.eq[slot]);
      if (it && kinds.includes(it.s)) eq[slot] = it;
    }
    const talk = Number(c.talk),
      pet = Number(c.pet),
      food = Number(c.food),
      mood = Number(c.mood);
    out.have[id] = {
      bond: Number.isFinite(bond) ? Math.max(0, Math.min(BOND_AT[BOND_MAX], bond)) : 0,
      eq,
      talk: Number.isFinite(talk) ? Math.max(0, Math.min(1e9, talk)) : 0,
      pet: Number.isFinite(pet) ? Math.max(0, Math.min(1e9, pet)) : 0,
      // Pflege (#68); ältere Spielstände starten gut versorgt
      food: Number.isFinite(food) ? Math.max(0, Math.min(100, food)) : 80,
      mood: Number.isFinite(mood) ? Math.max(0, Math.min(100, mood)) : 80,
    };
  }
  const treats = Number(x.treats);
  out.treats = Number.isFinite(treats) ? Math.max(0, Math.min(99, Math.floor(treats))) : 3;
  out.act = out.have[x.act] ? x.act : '';
  out.heart = out.have[x.heart] ? x.heart : '';
  return out;
}

/*
 * Pflege (#68), bewusst leicht: Sattheit und Laune (0–100) sinken nur, solange Doggo mitläuft
 * (in etwa 30 bzw. 25 Minuten Spielzeit von voll auf leer). Im Dorf füttern ihn die Leute, dort
 * erholt er sich. Füttern mit Leckerli (fallen manchmal von Gegnern), Streicheln hebt die Laune.
 * Satt und froh beißt er fester; vernachlässigt wird er träge und wittert nichts mehr.
 * Er stirbt nie und wird nie dauerhaft schlechter.
 */
const FOOD_DROP = 100 / 1800,
  MOOD_DROP = 100 / 1500,
  HOME_GAIN = 100 / 300;

/** Zustand der Pflege: 'happy', 'ok' oder 'sad'. */
export function careState(id = 'doggo', S = game.S) {
  const c = S.comp.have[id];
  if (!c) return 'ok';
  const f = c.food ?? 80,
    m = c.mood ?? 80;
  if (f < 15 || m < 15) return 'sad';
  return f >= 50 && m >= 50 ? 'happy' : 'ok';
}

/** Pro Bild: Werte sinken unterwegs, steigen im Dorf. */
export function careTick(dt, S = game.S) {
  for (const [id, c] of Object.entries(S.comp.have)) {
    if (S.comp.act === id) {
      c.food = Math.max(0, (c.food ?? 80) - FOOD_DROP * dt);
      c.mood = Math.max(0, (c.mood ?? 80) - MOOD_DROP * dt);
    } else {
      c.food = Math.min(100, (c.food ?? 80) + HOME_GAIN * dt);
      c.mood = Math.min(100, (c.mood ?? 80) + HOME_GAIN * dt);
    }
  }
}

/** Ein Leckerli geben. Gibt einen Text zurück, warum es nicht geht, sonst ''. */
export function feedComp(id = 'doggo', S = game.S) {
  const c = S.comp.have[id];
  if (!c) return 'Niemand da zum Füttern.';
  if (!(S.comp.treats > 0)) return 'Keine Leckerli. Manche Gegner lassen welche fallen.';
  if ((c.food ?? 80) >= 98) return 'Doggo ist satt und schnüffelt nur höflich daran.';
  S.comp.treats--;
  c.food = Math.min(100, (c.food ?? 80) + 40);
  c.mood = Math.min(100, (c.mood ?? 80) + 10);
  addBond(id, 1, S);
  return '';
}

/** Nach einem Sieg: manchmal ein Leckerli (nur mit Doggo dabei). */
export function treatDrop(S = game.S) {
  if (!S.comp.act || Math.random() > 0.12) return false;
  S.comp.treats = Math.min(99, (S.comp.treats || 0) + 1);
  return true;
}
