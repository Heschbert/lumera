/**
 * Begleiter: sieben Gefährten, einer pro Epoche. Einer läuft mit Lio mit, die
 * anderen warten im Lager. Begleiter steigen mit Lio auf, tragen drei eigene
 * Ausrüstungsteile, bauen Bindung auf und fallen im Kampf nur aus.
 *
 * Spielstand: S.comp = { have: { id: { bond, eq: {weapon, body, trinket}, talk } }, act, heart }
 * Laufzustand (nicht gespeichert): game.comp = { id, x, y, hp, max, down, cd, ... }
 */
import { DIFFICULTIES, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { MODS } from './loot.js';
import { areaLevel } from './progress.js';

/**
 * Wer mitkommen kann.
 * `kind`: wolf, human oder robot (fürs Zeichnen); `range`: Angriffsweite in Pixeln.
 */
export const COMPANIONS = {
  fenn: {
    name: 'Fenn',
    ep: 'stone',
    epName: 'Steinzeit',
    role: 'Wolf',
    kind: 'wolf',
    col: '#8a8a94',
    hp: 26,
    dmg: 0.9,
    range: 14,
    cd: 0.8,
    sp: 100,
    fight: 'Schneller Biss',
    special: 'Umreißen: Bisse werfen Gegner kurz zu Boden.',
    outside: 'Wittert Truhen und Verstecke in der Nähe.',
  },
  talia: {
    name: 'Talia',
    ep: 'anti',
    epName: 'Antike',
    role: 'Gladiatorin',
    kind: 'human',
    body: 'npc_long',
    col: '#a83a2a',
    hair: '#2a1c12',
    hp: 40,
    dmg: 1.1,
    range: 16,
    cd: 1,
    sp: 80,
    fight: 'Nahkampf mit Schild',
    special: 'Schildwall: Sie nimmt nur noch halben Schaden.',
    outside: 'Schiebt schwere Steine und bricht Türen auf.',
  },
  maren: {
    name: 'Maren',
    ep: 'sea',
    epName: 'Seefahrt',
    role: 'Schmugglerin',
    kind: 'human',
    body: 'npc_long',
    col: '#2a5a7a',
    hair: '#c08a3a',
    hp: 28,
    dmg: 0.8,
    range: 75,
    cd: 1.3,
    sp: 85,
    fight: 'Harpune auf Abstand',
    special: 'Durchschuss: Die Harpune trifft auch den Gegner dahinter.',
    outside: 'Segelt und kennt Schleichwege.',
  },
  kessel: {
    name: 'Kessel',
    ep: 'steam',
    epName: 'Industrie',
    role: 'Dampfroboter',
    kind: 'robot',
    col: '#a87a3a',
    hp: 46,
    dmg: 1,
    range: 24,
    cd: 1.6,
    sp: 70,
    fight: 'Dampfstoß gegen alle in der Nähe',
    special: 'Überdruck: Der Dampfstoß schleudert Gegner weit weg.',
    outside: 'Öffnet Mechanismen und heizt Maschinen an.',
  },
  ida: {
    name: 'Ida',
    ep: 'elec',
    epName: 'Elektrizität',
    role: 'Funkerin',
    kind: 'human',
    body: 'npc_long',
    col: '#4a4a8a',
    hair: '#e8d8a0',
    hp: 26,
    dmg: 0.6,
    range: 65,
    cd: 1.2,
    sp: 85,
    fight: 'Stromstoß, der kurz betäubt',
    special: 'Kettenblitz: Der Stromstoß springt auf einen zweiten Gegner.',
    outside: 'Ortet Signale und versteckte Gegenstände.',
  },
  kira: {
    name: 'Kira',
    ep: 'city',
    epName: 'Moderne',
    role: 'Läuferin',
    kind: 'human',
    body: 'npc_plain',
    col: '#2a2a2a',
    hair: '#d8287a',
    hp: 30,
    dmg: 0.7,
    range: 15,
    cd: 0.55,
    sp: 115,
    fight: 'Schnelle Tritte',
    special: 'Störsender: Getroffene Gegner taumeln kurz.',
    outside: 'Hackt Terminals und klettert an Wänden.',
  },
  robbi: {
    name: 'Robbi',
    ep: 'space',
    epName: 'Zukunft',
    role: 'Roboter',
    kind: 'robot',
    col: '#c8d0dc',
    hp: 36,
    dmg: 0.5,
    range: 60,
    cd: 1.4,
    sp: 80,
    fight: 'Laser und Schutzschild',
    special: 'Reparatur: heilt Lio alle 10 Sekunden ein wenig.',
    outside: 'Öffnet Schleusen und übersetzt.',
  },
};
export const COMP_IDS = Object.keys(COMPANIONS);

/** Ausrüstungsplätze der Begleiter und welche Arten dort passen. */
export const COMP_SLOTS = [
  ['weapon', 'Waffe', ['weapon']],
  ['body', 'Rüstung', ['body']],
  ['trinket', 'Schmuck', ['amulet', 'ring']],
];

/** Bindungspunkte für Bindungsstufe 1 … 5. */
export const BOND_AT = [0, 15, 45, 90, 150, 230];
export const BOND_MAX = 5;
/** Ab dieser Bindungsstufe ist die Spezialfähigkeit frei. */
export const SPECIAL_AT = 3;

export const newComp = () => ({ have: {}, act: '', heart: '' });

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
  // Talias Wunde aus dem Aufruhr in Aurelia heilt nie ganz
  const scar = id === 'talia' && S.flags.talia_hurt ? 0.8 : 1;
  // Kessels Elektromotor aus Volthafen
  const motor = id === 'kessel' && S.flags.kessel_motor ? 1.2 : 1;
  const lv = S.lv;
  return {
    max: Math.round((d.hp * (1 + (lv - 1) * 0.12) + g.life + g.vit * 3) * heart * scar * motor),
    dmg:
      d.dmg *
      1.6 *
      (1 + (lv - 1) * 0.05) *
      (1 + (g.dmg + g.rng + g.tool) / 100) *
      (1 + (g.str + g.dex) * 0.02) *
      heart *
      motor,
    def: g.def,
  };
}

/** Begleiter neu aufnehmen. Ist noch keiner aktiv, läuft er sofort mit. */
export function joinCompanion(id, S = game.S) {
  if (!COMPANIONS[id] || S.comp.have[id] || S.flags['gone_' + id]) return false;
  S.comp.have[id] = { bond: 0, eq: { weapon: null, body: null, trinket: null }, talk: 0 };
  if (!S.comp.act) S.comp.act = id;
  spawnCompanion();
  return true;
}

/** Ein Begleiter verlässt Lio für immer (Folge einer Entscheidung). */
export function leaveCompanion(id, S = game.S) {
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
    heal: 10,
    near: 0,
  };
}

/** Schaden, den ein Begleiter durch einen Gegner mit Grundstärke `dmg` nimmt. */
export function compDamage(dmg, def, L = areaLevel()) {
  const pts = dmg * 4 * (1 + (L - 1) * 0.1) * DIFFICULTIES[settings.diff].dmg;
  return Math.max(1, Math.round(pts * (1 - def / (def + 50 + 10 * L))));
}

/** Gesprächszeilen je Bindungsstufe (0 fremd … 5 vertraut). */
export const TALK = {
  fenn: [
    'Fenn schnuppert an deiner Hand und weicht zurück.',
    'Fenn wedelt kurz. Dann tut er, als wäre nichts gewesen.',
    'Fenn legt sich auf deine Füße. Sie werden warm.',
    'Fenn heult leise in Richtung Mond. Dann sieht er dich an, als wolle er sagen: du auch.',
    'Fenn bringt dir einen Stock. Er ist fast so groß wie du.',
    'Fenn weicht dir nicht mehr von der Seite. Auch nicht im Schlaf.',
  ],
  talia: [
    'Talia|Du redest viel für jemanden, der kaum ein Schwert halten kann.',
    'Talia|Halt den Schild höher. Nein. Höher.',
    'Talia|In der Arena hat mir nie jemand den Rücken freigehalten. Du schon.',
    'Talia|Meine Schwester hätte dich gemocht. Sie mochte Leute, die nicht aufgeben.',
    'Talia|Wenn das hier vorbei ist … zeigst du mir dein Lumera?',
    'Talia|Ich kämpfe nicht mehr für die Menge. Ich kämpfe für dich.',
  ],
  maren: [
    'Maren|Ich helfe dir, solange es sich lohnt. Klar?',
    'Maren|Du hast eine ehrliche Nase. Selten bei Leuten, die ich kenne.',
    'Maren|Das Graue Meer. Mein Vater ist hineingesegelt. Mehr sag ich nicht.',
    'Maren|Ich hab dir die Hälfte meiner Schleichwege gezeigt. Die andere Hälfte gibt’s beim nächsten Sturm.',
    'Maren|Weißt du was? Es lohnt sich.',
    'Maren|Wenn du fällst, hol ich dich raus. Egal aus welcher Zeit.',
  ],
  kessel: [
    'Kessel|PFFT. Befehl erwartet.',
    'Kessel|Druck stabil. Gesellschaft … angenehm. Wort neu gelernt.',
    'Kessel|Ich habe gezählt: Du sagst 14-mal am Tag „gleich“. Es ist nie gleich.',
    'Kessel|Wenn ich überhitze, sing bitte. Das kühlt. Glaube ich.',
    'Kessel|Mein Kessel tickt anders, wenn du da bist. Ist das ein Fehler?',
    'Kessel|Kein Fehler. Habe nachgesehen. Das nennt man Freundschaft.',
  ],
  ida: [
    'Ida|Bitte leise. Ich höre gerade das Rauschen ab.',
    'Ida|Zwischen den Sendern ist eine Stimme. Sie sagt deinen Namen.',
    'Ida|Ich funke jeden Abend nach Hause. Niemand antwortet. Ich funke trotzdem.',
    'Ida|Du bist der erste, der fragt, was ich höre.',
    'Ida|Ich hab dir eine eigene Frequenz gegeben. Nur für dich.',
    'Ida|Wenn du je verloren gehst: Ich finde dein Signal.',
  ],
  kira: [
    'Kira|Lauf mit oder bleib zurück. Ich warte nicht.',
    'Kira|Okay, du bist schneller, als du aussiehst.',
    'Kira|Die Stadt war immer laut. Mit dir ist sie zum ersten Mal still.',
    'Kira|Ich hack mich überall rein. Nur nicht in dein Vertrauen. Das hast du mir geschenkt.',
    'Kira|Hey. Danke. Sag’s keinem.',
    'Kira|Wohin du auch rennst, ich bin einen Schritt neben dir.',
  ],
  robbi: [
    'Robbi|Einheit R-0881 bereit. Bitte Auftrag nennen.',
    'Robbi|Analyse: Dein Lächeln erhöht meine Rechenleistung um 3 %.',
    'Robbi|Ich habe Sterne gezählt. Es sind zu viele. Willst du helfen?',
    'Robbi|Speicher fast voll. Ich lösche lieber alte Handbücher als Erinnerungen an dich.',
    'Robbi|Ich weiß nicht, ob Roboter Freunde haben. Ich habe beschlossen: ja.',
    'Robbi|Schutzschild gilt ab jetzt auch für Gefühle. Deine.',
  ],
};

/** Ein Gespräch mit dem Begleiter: Zeile passend zur Bindung, einmal pro 2 Minuten mehr Bindung. */
export function talkLine(id, S = game.S) {
  const c = S.comp.have[id];
  const lines = TALK[id];
  const line = lines[Math.min(lines.length - 1, bondLevel(c.bond))];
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
    const eq = { weapon: null, body: null, trinket: null };
    for (const [slot, , kinds] of COMP_SLOTS) {
      const it = c.eq && sanitizeItem(c.eq[slot]);
      if (it && kinds.includes(it.s)) eq[slot] = it;
    }
    const talk = Number(c.talk);
    out.have[id] = {
      bond: Number.isFinite(bond) ? Math.max(0, Math.min(BOND_AT[BOND_MAX], bond)) : 0,
      eq,
      talk: Number.isFinite(talk) ? Math.max(0, Math.min(1e9, talk)) : 0,
    };
  }
  out.act = out.have[x.act] ? x.act : '';
  out.heart = out.have[x.heart] ? x.heart : '';
  return out;
}
