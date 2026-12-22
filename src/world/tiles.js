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

// Werkzeuge & Rätsel (Stufe 3)
export const PIT = 33; // Abgrund (mit dem Enterhaken überwindbar, Block füllt ihn)
export const POST = 34; // Hakenpfosten (Ziel für den Enterhaken)
export const TOU = 35; // erloschene Fackel (mit der Laterne entzünden)
export const TOL = 36; // entzündete Rätselfackel
export const DRY = 37; // Dornengestrüpp (brennt mit Laterne oder Bombe)
export const RK = 38; // schwerer Stein (mit dem Kraftreif heben)
export const BLK = 39; // Schiebeblock
export const PLT = 40; // Druckplatte (Bodenschicht)
export const CRY = 41; // Kristallschalter (aus)
export const CRYON = 42; // Kristallschalter (an)
export const QD = 43; // Rätseltür (öffnet, wenn der Raum gelöst ist)

// Neue Regionen (Stufe 4)
export const SN = 44; // Schnee
export const PI = 45; // verschneite Tanne
export const CL = 46; // Wolkenboden
export const MU = 47; // Moorboden
export const RU = 48; // Ruinenmauer
export const BEA = 49; // Leuchtfeuer-Säule (Schnellreise)
export const CV = 50; // Höhleneingang
export const BKD = 51; // Bosstür (großer Schlüssel)
export const SEAL = 52; // Schattensiegel (vier Linsen)
export const ICE = 53; // Eis (rutschig)
export const REED = 54; // Schilf (schneidbar)

// 55–57 waren bis v3.7 Runensteine und Siegel

// Heimatdorf
export const CB = 58; // Kopfsteinpflaster (Boden)

// Epochen
export const VOR = 59; // Zeitstrudel (begehbar, bringt in eine andere Epoche)
export const PALI = 60; // Palisade (Holzpfähle, öffnet sich durch die Geschichte)
export const MAR = 61; // Marmorpflaster (Boden, Antike)
export const PLK = 62; // Holzplanken (Boden, Steg im Hafen)
export const RL = 63; // Schienen auf Schotter (Boden, Industrie)
export const RD = 64; // Asphaltstraße mit Mittelstreifen (Boden, Moderne)
export const MN = 65; // Mondstaub (Boden, Zukunft)
export const MT = 66; // Metallplatten (Boden, Raumstation)

// Küste (#106)
export const KL = 67; // Klippe (Felswand zwischen Hochfläche und Strand)
export const LTR = 68; // Leiter an der Klippe (begehbar)

// Strom und Magnet (Volt-Kraftwerk, world/strom.js)
export const KAB = 69; // Kabel (Boden; auch als Bodenschicht unter Wänden)
export const GAP = 70; // Kontaktlücke (Boden)
export const EIS = 71; // Eisenblock (mit dem Magneten bewegbar, leitet)
export const SRC = 72; // Stromquelle
export const RCV = 73; // Relais (muss Strom haben)
export const LMP = 74; // Eddas Lampe (muss dunkel sein)
export const ARC = 75; // Lichtbogen (sperrt den Weg)
export const KTOR = 76; // Stahltor, von Hauptleitungen gehalten

// Förderbänder und Dampf (Zeche, world/band.js)
export const BND = 77; // Förderband oder Stampferplatte (Boden)
export const WHL = 78; // Schaufelrad
export const OFN = 79; // Ofen
export const KIS = 80; // Feld, auf dem gerade eine Glutlore steht (nie gespeichert)

// Bauten der übrigen Zeitwerkzeuge (world/kits.js), je nach Zustand fest oder begehbar; nie gespeichert
export const KSO = 81;
export const KFL = 82;

/** Kacheln, durch die man nicht laufen kann. */
// prettier-ignore
export const SOLID = new Set([
  TR, RO, BO, BU, WL, RF, DW, LK, CR, DOOR, SG, ST, WIN, EY, GT, TO, DE, CA, EYD, LM,
  PIT, POST, TOU, TOL, DRY, RK, BLK, CRY, CRYON, QD, PI, RU, BEA, BKD, SEAL, REED,
  PALI, KL, EIS, SRC, RCV, LMP, ARC, KTOR, WHL, OFN, KIS, KSO,
]);

/** Hindernisse, über die fliegende Gegner hinwegkommen (#121). Hauswände, Klippen, Türen halten sie auf. */
// prettier-ignore
export const FLY_OVER = new Set([
  TR, PI, BU, REED, DRY, CA, RO, BO, RK, DE, SG, ST, TO, TOU, TOL, POST, PIT, BLK, WA,
]);

/** Kacheln, über die der Enterhaken hinwegfliegt. */
export const HOOK_OVER = new Set([PIT, WA]);
