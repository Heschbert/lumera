/**
 * Kachel-IDs der Spielwelt.
 *
 * Jede Welt besteht aus zwei Uint8Arrays: `t` (Objekt-/Kachelschicht) und
 * `g` (Bodenschicht). Die Zahlen werden im Spielstand gespeichert
 * (`S.tiles`), deshalb dürfen bestehende IDs nie umnummeriert werden –
 * neue Kacheln bekommen eine freie Nummer.
 */

// Böden
export const G = 0; // Gras
export const FL = 1; // Blumenwiese
export const PA = 2; // Weg
export const SA = 3; // Sand
export const DG = 20; // dunkles Gras / Waldboden
export const AS = 28; // Asche

// Natur & Hindernisse
export const TR = 4; // Baum
export const WA = 5; // Wasser (mit Flossen schwimmbar)
export const RO = 6; // Fels
export const BO = 7; // Felsbrocken (mit Bomben sprengbar)
export const BU = 8; // Busch (mit dem Schwert schneidbar)
// 9 war früher BR (Brücke) und ist frei.
export const DE = 29; // Wüstenfels
export const CA = 30; // Kaktus
export const LM = 32; // Wahrzeichen (großes Bauwerk, separat gezeichnet)

// Gebäude & Dungeons
export const WL = 10; // Hauswand
export const RF = 11; // Dach
export const EN = 12; // Dungeon-Eingang
export const FO = 13; // Dungeon-Boden (auch geöffnete Tür)
export const DW = 14; // Dungeon-Wand (auch geschlossene Raumtür)
export const LK = 15; // verschlossene Tür (Schlüssel)
export const CR = 16; // rissige Wand (mit Bomben sprengbar)
export const EX = 17; // Dungeon-Ausgang
export const DOOR = 18; // Haustür
export const SG = 19; // Schild
export const ST = 21; // Säule / Statue
export const WIN = 22; // Fenster
export const EY = 24; // Steinauge (mit Pfeil aktivierbar)
export const GT = 25; // Aschentor
export const TO = 26; // Fackel
export const EYD = 31; // aktiviertes Steinauge

/** Kacheln, durch die man nicht laufen kann. */
// prettier-ignore
export const SOLID = new Set([
  TR, RO, BO, BU, WL, RF, DW, LK, CR, DOOR, SG, ST, WIN, EY, GT, TO, DE, CA, EYD, LM,
]);
