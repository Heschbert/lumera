/**
 * Fortschritt ohne Levelsystem: Ausrüstung beim Schmied und Talente aus
 * Lichtsplittern. Alle davon abhängigen Spielwerte werden hier berechnet –
 * der restliche Code fragt nur `stat.*` ab statt Zahlen fest einzubauen.
 */
import { game } from '../core/state.js';
import { DIFFICULTIES, settings } from '../core/settings.js';

/** Talente: Kosten in Lichtsplittern. */
export const TALENTS = [
  {
    id: 'swiftRoll',
    name: 'Flinke Rolle',
    desc: 'Die Rolle ist schneller wieder bereit.',
    cost: 1,
  },
  {
    id: 'magnet',
    name: 'Funkenmagnet',
    desc: 'Funken und Herzen fliegen dir von weiter her zu.',
    cost: 1,
  },
  {
    id: 'quickSpin',
    name: 'Wirbelwind',
    desc: 'Der Rundumschlag lädt deutlich schneller.',
    cost: 2,
  },
  {
    id: 'finisher',
    name: 'Schlussstreich',
    desc: 'Der dritte Kombo-Schlag trifft deutlich härter.',
    cost: 2,
  },
  {
    id: 'bombBag',
    name: 'Große Bombentasche',
    desc: 'Du kannst 50 statt 30 Bomben tragen.',
    cost: 1,
  },
  { id: 'quiver', name: 'Großer Köcher', desc: 'Du kannst 99 statt 60 Pfeile tragen.', cost: 1 },
  { id: 'heartBloom', name: 'Herzblüte', desc: 'Aufgesammelte Herzen heilen doppelt.', cost: 2 },
  { id: 'luck', name: 'Glückskind', desc: 'Besiegte Gegner lassen öfter etwas fallen.', cost: 1 },
];

/** Schmied-Stufen: was die nächste Stufe kostet. */
export const SMITH = {
  sword: [
    null,
    null,
    { ore: 2, sparks: 60, name: 'Lichtklinge', desc: 'Jeder Schwerthieb macht mehr Schaden.' },
    {
      ore: 4,
      sparks: 150,
      name: 'Leuchtfeuerklinge',
      desc: 'Noch mehr Schaden und größere Reichweite.',
    },
  ],
  armor: [
    null,
    {
      ore: 2,
      sparks: 80,
      name: 'Lederwams',
      desc: 'Starke Treffer kosten nur noch ein halbes Herz.',
    },
    {
      ore: 4,
      sparks: 160,
      name: 'Schuppenpanzer',
      desc: 'Zusätzlich wehrt jeder vierte Treffer ganz ab.',
    },
  ],
};

const has = (id) => !!game.S?.talents[id];

export const stat = {
  rollCooldown: () => (has('swiftRoll') ? 0.3 : 0.5),
  spinCharge: () => (has('quickSpin') ? 0.38 : 0.55),
  magnet: () => (has('magnet') ? 56 : 28),
  maxBombs: () => (has('bombBag') ? 50 : 30),
  maxArrows: () => (has('quiver') ? 99 : 60),
  heartHeal: () => (has('heartBloom') ? 4 : 2),
  dropBonus: () => (has('luck') ? 0.25 : 0),
  /** Zusätzlicher Schwertschaden durch Schmiedestufe. */
  swordBonus: () => (game.S ? game.S.swordLv - 1 : 0),
  /** Reichweiten-Faktor des Schwerts. */
  swordReach: () => (game.S?.swordLv >= 3 ? 1.15 : 1),
  finisher: () => has('finisher'),
};

let armorHits = 0;
let carry = 0;
/** Schaden nach Rüstung und Schwierigkeit (in halben Herzen). */
export function damageTaken(dmg) {
  const S = game.S;
  if (S.armor >= 2 && ++armorHits % 4 === 0) return 0;
  if (S.armor >= 1 && dmg >= 2) dmg -= 1;
  const k = DIFFICULTIES[settings.diff].dmg;
  // Bruchteile werden über einen Merker fair verteilt statt immer abgerundet.
  carry += dmg * k;
  const out = Math.floor(carry);
  carry -= out;
  return dmg > 0 && out === 0 && k >= 1 ? 1 : out;
}

/** Talent kaufen. @returns {string|null} Fehlertext oder null bei Erfolg */
export function learnTalent(id) {
  const t = TALENTS.find((x) => x.id === id);
  if (!t || has(id)) return 'Schon gelernt.';
  if (game.S.shards < t.cost) return `Dafür brauchst du ${t.cost} Lichtsplitter.`;
  game.S.shards -= t.cost;
  game.S.talents[id] = 1;
  return null;
}

/** Nächste Schmiedestufe für 'sword' oder 'armor', oder null. */
export function nextUpgrade(kind) {
  const lv = kind === 'sword' ? game.S.swordLv : game.S.armor;
  return SMITH[kind][lv + 1] || null;
}

/** Schmiedestufe kaufen. @returns {string|null} Fehlertext oder null */
export function buyUpgrade(kind) {
  const up = nextUpgrade(kind);
  if (!up) return 'Besser geht es nicht.';
  if (game.S.ore < up.ore || game.S.sparks < up.sparks)
    return `Dafür brauche ich ${up.ore} Erz und ${up.sparks} Funken.`;
  game.S.ore -= up.ore;
  game.S.sparks -= up.sparks;
  if (kind === 'sword') game.S.swordLv++;
  else game.S.armor++;
  return null;
}

/** Herzteil gefunden: bei 4 Teilen gibt es ein neues Herz. @returns {boolean} neues Herz? */
export function addHeartPiece() {
  game.S.hpieces++;
  if (game.S.hpieces >= 4) {
    game.S.hpieces = 0;
    game.S.max += 2;
    game.S.hp = game.S.max;
    return true;
  }
  return false;
}
