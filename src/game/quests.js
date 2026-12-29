import { game } from '../core/state.js';
import { JUDGE, antiAt } from '../world/anti.js';
import { ARCHIVE_DOOR, HATCH } from '../world/aurelia.js';
import { CAPTAIN, MAP_PARTS, seaAt } from '../world/sea.js';
import { ENGINEER, FORTY, LOCO, steamAt } from '../world/steam.js';
import { ELEC_GATE, NETZ, NORA, RADIO, SUBSTATION, THEO, elecAt } from '../world/elec.js';
import { BRICK, CAMS, LINA, METRO, MUSEUM, TERMINAL } from '../world/city.js';
import { ELIAS, PILOT, SOLA, spaceAt } from '../world/space.js';
import { FLINTS, STONE_GATE, stoneAt } from '../world/stone.js';
import { EPOCHS, EPOCH_ENDS } from '../world/epochs.js';

/** Gefundene Feuersteine (Steinzeit). */
export const flints = (S) => FLINTS.filter((f) => S.opened[f.id]).length;
/** Gefundene Blätter der Liste der Vierzig (Industrie). */
export const fortyFound = (S) => FORTY.filter((m) => S.opened[m.id]).length;
/** Die sieben großen Feuer der anderen Zeiten; ein verlorenes (Story S5) zählt nicht. */
export const firesLit = (S = game.S) =>
  ['mammoth', 'labyr', 'nebel', 'mine', 'plant', 'tv', 'reactor'].filter(
    (d) => S.done[d] && !(d === 'nebel' && S.flags.sea_lost),
  ).length;
/** Worum es geht, in drei Sätzen (Menü „Aufgaben“). */
export const premise = (S = game.S) =>
  S.flags.c0_night
    ? 'Morrhan löscht in jeder Zeit das große Feuer. Wo es ausgeht, vergessen die Menschen alles, auch deine Schwester Mira. Zünde die Feuer wieder an, dann kann sie sich erinnern.'
    : 'Du wirst Wärter. Wärter passen auf die großen Feuer auf. Wo eins ausgeht, wird alles grau, und die Menschen vergessen, wer sie sind.';
/** Hinweise auf Eddas verschwundenen Bruder (Elektrizität). */
export const broHints = (S) => ['el_h1', 'el_h2', 'el_h3'].filter((f) => S.flags[f]).length;
/** Weiß Lio von Eddas Bruder? Sie erzählt es ihm selbst; nach dem Umspannwerk weiß es die ganze Stadt. */
export const theoKnown = (S) =>
  !!(S.flags.el_asked || S.flags.edda_saved || S.flags.edda_dead || broHints(S));
/** Miras sieben Muscheln, eine pro Epoche (Truhen-IDs). */
export const SHELLS = ['st', 'an', 'se', 'sm', 'el', 'ci', 'sp'].map((p) => p + ':shell');
export const shellsFound = (S) => SHELLS.filter((id) => S.opened[id]).length;
/** Gefundene Teile der Ordenskarte (Seefahrt). */
export const mapParts = (S) => MAP_PARTS.filter((m) => S.opened[m.id]).length;

/**
 * Aufgaben (Questlog). Rein datengetrieben: Jede Aufgabe beschreibt, wann sie
 * beginnt und wann jeder Schritt erfüllt ist – abgeleitet aus dem Spielstand.
 * Dadurch gibt es keinen eigenen Quest-Zustand, der aus dem Takt geraten kann.
 *
 * Neue Aufgabe: Eintrag in QUESTS ergänzen. `start` und `done` bekommen den
 * Spielstand S und liefern true/false.
 */

/**
 * @typedef {{text:string, short?:string, ch?:number, at?:string|number[], done:(S:any)=>boolean}} Step
 * short: Kurzform für die Zielanzeige, ch: Kapitel, at: Dungeon-Id oder Feld [x,y] für die Karte.
 */
/** @typedef {{id:string, title:string, main?:boolean, start:(S:any)=>boolean, steps:Step[],
 *   from?:string, why?:string}} Quest */

/** @type {Quest[]} */
export const QUESTS = [
  {
    id: 'main',
    title: 'Die Nacht der Leere',
    main: true,
    start: () => true,
    steps: [
      {
        text: 'Sprich mit Meister Aldren am Leuchtturm.',
        short: 'Zu Meister Aldren',
        ch: 0,
        at: [33.5, 62.5],
        done: (S) => S.items.sword,
      },
      {
        text: 'Das Feuer im Moostempel ist ausgegangen, der Wald wird grau. Geh nach Nordwesten und zünde es wieder an.',
        short: 'Moostempel erkunden',
        ch: 0,
        at: 'moss',
        done: (S) => S.done.moss,
      },
      {
        text: 'Morrhan will das Feuer im Leuchtturm löschen. Warne Aldren!',
        short: 'Zurück zu Aldren',
        ch: 0,
        at: [33.5, 62.5],
        done: (S) => S.flags.c0_night,
      },
    ],
  },
  {
    // Freigestellt: Lumeras übrige Leuchtfeuer, wenn Lio zwischen zwei Zeiten heimkommt (Review 3)
    id: 'fires',
    title: 'Das ergraute Lumera',
    from: 'freiwillig, wenn du zu Hause bist',
    why: 'Jedes Leuchtfeuer gibt Lumera ein Stück Farbe zurück.',
    start: (S) => !!S.flags.c0_night,
    steps: [
      {
        text: 'Sprenge die Felsen östlich des Dorfes und entzünde das Sandfeuer im Dünengewölbe.',
        short: 'Dünengewölbe',
        at: 'dune',
        done: (S) => S.done.dune,
      },
      {
        text: 'Schwimm mit den Wellenflossen über den Fluss und entzünde das Gezeitenfeuer im Schrein im See.',
        short: 'Gezeitenschrein',
        at: 'tide',
        done: (S) => S.done.tide,
      },
    ],
  },
  {
    id: 'seal',
    title: 'Das Schattensiegel',
    from: 'freiwillig, wenn du zu Hause bist',
    why: 'Im Aschenturm sitzt der Verlöscher, der Lumeras Feuer frisst.',
    start: (S) => !!S.flags.c0_night && !!S.done.dune && !!S.done.tide,
    steps: [
      {
        text: 'Wecke die Augen am Aschentor im Norden.',
        short: 'Aschentor im Norden öffnen',
        at: 'ash',
        done: (S) => S.flags.gate,
      },
      {
        text: 'Erkunde den Aschenturm.',
        short: 'Aschenturm erkunden',
        at: 'ash',
        done: (S) => S.flags.sealSeen,
      },
      {
        text: 'Hole die Linse aus der Frostfeste (Eisgebirge, hinter dem See).',
        short: 'Linse in der Frostfeste',
        at: 'frost',
        done: (S) => S.done.frost,
      },
      {
        text: 'Hole die Linse aus dem Moorgrund (mit dem Enterhaken).',
        short: 'Linse im Moorgrund',
        at: 'bog',
        done: (S) => S.done.bog,
      },
      {
        text: 'Hole die Linse aus der Ruinenhalle (Laterne verbrennt das Gestrüpp).',
        short: 'Linse in der Ruinenhalle',
        at: 'ruin',
        done: (S) => S.done.ruin,
      },
      {
        text: 'Hole die Linse aus der Himmelsstiege (Kraftreif hebt die Steine).',
        short: 'Linse in der Himmelsstiege',
        at: 'sky',
        done: (S) => S.done.sky,
      },
      {
        text: 'Brich das Schattensiegel im Aschenturm.',
        short: 'Schattensiegel brechen',
        at: 'ash',
        done: (S) => S.flags.sealBroken,
      },
      {
        text: 'Stelle dich dem Verlöscher.',
        short: 'Den Verlöscher besiegen',
        at: 'ash',
        done: (S) => S.done.ash,
      },
    ],
  },
  {
    id: 'trade',
    title: 'Ein Fisch auf Reisen',
    from: 'die Leute von Lumera',
    why: 'Jeder tauscht, was er hat, gegen das, was ihm fehlt. Am Ende bekommst du etwas Gutes.',
    start: (S) => S.trade > 0,
    steps: [
      { text: 'Bring den Silberfisch zu Frida im Eisgebirge.', done: (S) => S.trade >= 2 },
      { text: 'Bring den Wollschal zu Morra im Moor.', done: (S) => S.trade >= 3 },
      { text: 'Bring das Moorlicht zu Quill in der Ruinenstadt.', done: (S) => S.trade >= 4 },
      { text: 'Bring die Sternkarte zu Nel auf der Wolkenhöhe.', done: (S) => S.trade >= 5 },
      { text: 'Bring die Wolkenfeder zu Ysolde.', done: (S) => S.trade >= 6 },
    ],
  },
  {
    id: 'stone',
    title: 'Das erste Feuer (Steinzeit)',
    ep: 'stone',
    start: (S) => S.flags.ep_stone,
    steps: [
      {
        text: 'Du bist in der Steinzeit. Hier ist das erste Feuer der Menschen ausgegangen. Sprich mit der Frau, die dich gefunden hat.',
        short: 'Zu Ula',
        at: stoneAt(28.5, 39.4),
        done: (S) => S.flags.st_ula || S.flags.st_met,
      },
      {
        text: 'Niemand versteht dich. Lerne an Lis Felswand die Sprache des Stammes.',
        short: 'Zeichen lernen bei Li',
        at: stoneAt(33.5, 25.7),
        done: (S) => S.flags.st_lang || S.flags.st_met,
      },
      {
        text: 'Frag Häuptling Bruk am Feuerplatz, was mit dem Feuer passiert ist.',
        short: 'Zu Häuptling Bruk',
        at: stoneAt(31.8, 33.8),
        done: (S) => S.flags.st_met,
      },
      {
        text: 'Für ein neues Feuer brauchst du drei Dinge: Feuerstein (Wald im Westen), Zunder (bei der großen Katze im Osten) und trockenes Holz (hinter Felsen im Südwesten).',
        short: (S) => `Fürs Urfeuer ${flints(S)}/3`,
        at: (S) => {
          const f = FLINTS.find((q) => !S.opened[q.id]);
          return f ? [f.x, f.y] : null;
        },
        done: (S) => flints(S) >= 3,
      },
      {
        text: 'Du hast alles. Geh an den Feuerplatz, drück A und mach Feuer.',
        short: 'Urfeuer entfachen',
        at: stoneAt(30, 32.4),
        done: (S) => S.flags.st_fire,
      },
      {
        text: 'Sprich mit Bruk am Feuer.',
        short: 'Zu Bruk ans Feuer',
        at: stoneAt(31.8, 33.8),
        done: (S) => S.flags.st_sab || S.done.mammoth,
      },
      {
        text: 'Kroh hat die Glut gestohlen. Folge ihm nach Norden durch den Schneesturm und hol das Feuer zurück.',
        short: 'In den Schneesturm',
        at: [STONE_GATE[1][0] + 0.5, STONE_GATE[1][1] + 0.5],
        done: (S) => S.flags.st_storm || S.done.mammoth,
      },
      {
        text: 'Kroh ist mit der Glut in der Bärenhöhle. Zünde die vier Schalen davor an, dann taut der Eingang auf.',
        short: 'Kroh in der Bärenhöhle',
        at: 'mammoth',
        done: (S) => S.done.mammoth,
      },
      {
        text: 'Bring das Feuer zurück zu Bruk ins Dorf.',
        short: 'Zurück zu Bruk',
        at: stoneAt(31.8, 33.8),
        done: (S) => S.flags.st_end,
      },
    ],
  },
  {
    id: 'anti',
    title: 'Die Stimme des Orakels (Antike)',
    ep: 'anti',
    prev: 'stone',
    start: (S) => S.flags.st_end,
    steps: [
      {
        text: 'Das erste Feuer brennt wieder. Geh durch den Wirbel zum nächsten, in die Antike.',
        short: 'Durch den Zeitstrudel',
        at: 'vortex',
        done: (S) => S.flags.ep_anti,
      },
      {
        text: 'Sie halten dich für einen Spion. Überlebe die Arena, dann bist du frei. Sprich mit Nikandros.',
        short: 'Kampf in der Arena',
        at: [JUDGE.x, JUDGE.y],
        done: (S) => S.flags.an_arena,
      },
      {
        text: 'Archontin Thea regiert die Stadt. Frag sie vor dem Tempel nach dem großen Feuer.',
        short: 'Zu Archontin Thea',
        at: antiAt(31.8, 28.6),
        done: (S) => S.flags.an_council,
      },
      {
        text: 'Pythera hütet das große Feuer der Stadt. Sprich mit ihr an der Prachtstraße im Norden.',
        short: 'Zum Orakel Pythera',
        at: antiAt(31.5, 19.6),
        done: (S) => S.flags.an_oracle,
      },
      {
        text: 'Wachen versperren das Archiv. Talia kennt einen anderen Weg: die Luke hinter der Arena, unter der Erde durch.',
        short: 'Durch die Katakomben',
        at: [HATCH.x, HATCH.y],
        done: (S) => S.flags.an_cata || S.flags.an_sealed,
      },
      {
        text: 'Im Archiv steht, wer die großen Feuer gebaut hat. Frag Kleon danach.',
        short: 'Ins Tempelarchiv',
        at: [ARCHIVE_DOOR.x, ARCHIVE_DOOR.y],
        done: (S) => S.flags.an_sealed,
      },
      {
        text: 'Das große Feuer auf dem Tempelberg ist ausgegangen. Lenk Sonnenlicht auf die drei Scheiben davor, dann geht das Tor auf.',
        short: 'Der Tempelberg',
        at: 'labyr',
        done: (S) => S.done.labyr,
      },
      {
        text: 'Geh zu Thea vor den Tempel. Die Leute wollen wissen, warum das Feuer aus war.',
        short: 'Zurück zu Thea',
        at: antiAt(31.8, 28.6),
        done: (S) => S.flags.ant_end,
      },
    ],
  },
  {
    id: 'sea',
    title: 'Die Sturmlaterne (Seefahrt)',
    ep: 'sea',
    prev: 'anti',
    start: (S) => S.flags.ant_end,
    steps: [
      {
        text: 'Zwei Feuer brennen wieder. Geh durch den Wirbel zum nächsten, in die Zeit der Seefahrt.',
        short: 'Durch den Zeitstrudel',
        at: 'vortex',
        done: (S) => S.flags.ep_sea,
      },
      {
        text: 'Heuere bei der Schmugglerin Maren am Steg an. Sie ist die Einzige, die noch hinausfährt.',
        short: 'Zu Maren am Steg',
        at: [CAPTAIN.x, CAPTAIN.y],
        done: (S) => S.flags.sea_met,
      },
      {
        text: 'Finde die drei Teile der Ordenskarte: hinter dem Schloss am alten Leuchtturm, auf dem treibenden Floß im Schiffsfriedhof (blas es mit dem Sturmhorn an den Steg) und bei der Riesenmuschel in der Perlentaucher-Bucht.',
        short: (S) => `Ordenskarte ${mapParts(S)}/3`,
        at: (S) => {
          const m = MAP_PARTS.find((q) => !S.opened[q.id]);
          return m ? [m.x, m.y] : null;
        },
        done: (S) => mapParts(S) >= 3,
      },
      {
        text: 'Bring die Kartenteile zu Marens Schiffskoch am Steg.',
        short: 'Zum Schiffskoch',
        at: seaAt(44.5, 31.6),
        done: (S) => S.flags.sea_map,
      },
      {
        text: 'Leg mit Maren ab und steuere die „Morgenstern“ durch das Graue Meer. Brick kennt den Weg: Nordnordost durch die Klippen, an der zweiten Felsnase rechts, gegen die Strömung halten.',
        short: 'Mit Maren ablegen',
        at: [CAPTAIN.x, CAPTAIN.y],
        done: (S) => S.flags.sea_sail || S.flags.sea_varga,
      },
      {
        text: 'Vor der Nebelgrotte liegt das Flaggschiff. Jemand wartet dort auf dem Steg.',
        short: 'Zur Nebelgrotte',
        at: seaAt(30.5, 9.6),
        done: (S) => S.flags.sea_varga,
      },
      {
        text: 'Besiege den Schattenkraken unter dem Flaggschiff in der Nebelgrotte.',
        short: 'Der Schattenkraken',
        at: 'nebel',
        done: (S) => S.done.nebel,
      },
      {
        text: 'Kehr zu Maren an den Steg zurück.',
        short: 'Zurück zu Maren',
        at: [CAPTAIN.x, CAPTAIN.y],
        done: (S) => S.flags.sea_end,
      },
    ],
  },
  {
    id: 'steam',
    title: 'Das Glutherz (Industrie)',
    ep: 'steam',
    prev: 'sea',
    start: (S) => S.flags.sea_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die Zeit von Dampf und Maschinen.',
        short: 'Durch den Zeitstrudel',
        at: 'vortex',
        done: (S) => S.flags.ep_steam,
      },
      {
        text: 'Versteck dich vor der Wache. Die Erfinderin Hanna hilft dir.',
        short: 'Zu Hanna',
        at: [ENGINEER.x, ENGINEER.y],
        done: (S) => S.flags.steam_hid,
      },
      {
        text: 'Frag die Zeugen nach dem Jungen mit deinem Gesicht: Otto am Bahnhof, Marlene an der Tuchfabrik, Gruber am Kohlenhof. Ordne dann mit Hanna, was in jener Nacht geschah.',
        short: (S) => {
          const n = ['otto', 'marlene', 'gruber'].filter((k) => S.flags['steam_w_' + k]).length;
          return n < 3 ? `Zeugen ${n}/3` : 'Mit Hanna die Nacht ordnen';
        },
        at: (S) => {
          const w = {
            otto: steamAt(42.5, 29.6),
            marlene: steamAt(22.5, 24.8),
            gruber: steamAt(45.5, 33.6),
          };
          const k = Object.keys(w).find((id) => !S.flags['steam_w_' + id]);
          return k ? w[k] : [ENGINEER.x, ENGINEER.y];
        },
        done: (S) => S.flags.steam_wit,
      },
      {
        text: 'Bring die Lok am Bahnhof auf Druck. Der Kohlenzug zieht das Eisentor auf.',
        short: 'Lok auf Druck bringen',
        at: [LOCO.x, LOCO.y],
        done: (S) => S.flags.steam_valve,
      },
      {
        text: 'Dreh auf dem Hof vor der Zeche die Druckrohre mit dem Dampfstoß, bis alle drei Messer grün sind. Dann hinunter zum Hochofen.',
        short: (S) => (S.cleared['steam:rohre:pz'] ? 'Zum Hochofen' : 'Druck auf die Zeche geben'),
        at: 'mine',
        done: (S) => S.done.mine,
      },
      {
        text: 'Kehr zu Hanna zurück.',
        short: 'Zurück zu Hanna',
        at: [ENGINEER.x, ENGINEER.y],
        done: (S) => S.flags.steam_end,
      },
    ],
  },
  {
    id: 'forty',
    title: 'Die Liste der Vierzig',
    from: 'Hanna in der Fabrikstadt',
    why: 'Mit den Namen der Toten kannst du Baron Stahl vielleicht noch erreichen.',
    start: (S) => !!S.flags.steam_hid,
    steps: [
      {
        text: 'Sammle die Namen der vierzig Toten: ein zerrissenes Extrablatt in den Zeitungsstapeln am Weg zum Park, die Kreuze ohne Namen auf dem Armenfriedhof im Stadtpark und die verschlossene Kassette im Gewerkschaftshaus im Südosten. Fritz weiß mehr.',
        short: (S) => `Liste der Vierzig ${fortyFound(S)}/3`,
        done: (S) => fortyFound(S) >= 3,
      },
    ],
  },
  {
    id: 'theo',
    title: 'Der verschwundene Bruder',
    from: 'Edda Volt in Volthafen',
    why: 'Edda sucht ihn, seit sie ein Kind war. Vielleicht ist er noch zu finden.',
    start: theoKnown,
    steps: [
      {
        text: 'Edda Volts kleiner Bruder Theo verschwand vor fünfzig Jahren. Frag Frieda am Klappenschrank, Max am Kino und Hanne am Kiosk.',
        short: (S) => `Hinweise auf Theo ${broHints(S)}/3`,
        done: (S) => broHints(S) >= 3,
      },
      {
        text: 'Besuche Theo im Armenviertel am Westrand des Stadtparks.',
        short: 'Zu Theo ins Armenviertel',
        at: [THEO.x, THEO.y],
        done: (S) => S.flags.el_bro,
      },
    ],
  },
  {
    id: 'elec',
    title: 'Funkenflug (Elektrizität)',
    ep: 'elec',
    prev: 'steam',
    start: (S) => S.flags.steam_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die Zeit von Strom und Glühbirnen.',
        short: 'Durch den Zeitstrudel',
        at: 'vortex',
        done: (S) => S.flags.ep_elec,
      },
      {
        text: 'Erlebe die Eröffnungsfeier von Edda Volt auf dem Platz.',
        short: 'Zur Feier',
        at: [NORA.x, NORA.y],
        done: (S) => S.flags.el_arr,
      },
      {
        text: 'Ida, die Funkerin, wartet am Funkturm im Osten.',
        short: 'Zu Ida am Funkturm',
        at: [RADIO.x, RADIO.y],
        done: (S) => S.flags.el_ida,
      },
      {
        text: 'Edda hat das Armenviertel im Westen abgeklemmt. Schließ dort mit dem Magneten den Schaltkreis; die rote Sicherung darf keinen Strom bekommen.',
        short: 'Schaltkreis im Armenviertel',
        at: [NETZ.x, NETZ.y],
        done: (S) => S.cleared['elec:netz:pz'],
      },
      {
        text: 'Um Mitternacht im Umspannwerk zwischen den Strommasten: Stell dich deinem Schatten.',
        short: 'Ins Umspannwerk',
        at: [SUBSTATION.x, SUBSTATION.y],
        done: (S) => S.flags.el_shade,
      },
      {
        text: 'Edda lässt die Stadt dunkel werden, Viertel für Viertel. Auf der Straße kommst du nicht durch. Geh zur Schranke im Norden und nimm den Weg über die Dächer.',
        short: 'Über die Dächer',
        at: [ELEC_GATE[1][0] + 0.5, ELEC_GATE[1][1] + 2],
        done: (S) => S.flags.el_roofs || S.done.plant,
      },
      {
        text: 'Schalte Eddas Netz ab: Lenke im Kraftwerk den Strom um und besiege den Dynamo (Norden, hinter der Schranke).',
        short: 'Der Dynamo',
        at: 'plant',
        done: (S) => S.done.plant,
      },
      {
        text: 'Geh zu Kurt am Funkturm.',
        short: 'Zurück zu Kurt',
        at: elecAt(45.5, 33.6),
        done: (S) => S.flags.elec_end,
      },
    ],
  },
  {
    id: 'club',
    title: 'Bricks Club',
    from: 'Brick',
    why: 'Es war sein letzter Wunsch.',
    start: (S) => !!S.flags.brick_dead,
    steps: [
      {
        text: 'Brick wollte immer einen Club eröffnen. Sprich mit Bodo in der BEIZ in Lumera.',
        short: 'Zu Bodo in die BEIZ',
        done: (S) => S.flags.brick_club,
      },
    ],
  },
  {
    id: 'city',
    title: 'Neonnacht (Moderne)',
    ep: 'city',
    prev: 'elec',
    start: (S) => S.flags.elec_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die moderne Stadt.',
        short: 'Durch den Zeitstrudel',
        at: 'vortex',
        done: (S) => S.flags.ep_city,
      },
      {
        text: 'Geh mit Kira ins Stadtmuseum an der Hauptstraße.',
        short: 'Ins Stadtmuseum',
        at: [MUSEUM.x, MUSEUM.y],
        done: (S) => S.flags.ci_museum,
      },
      {
        text: 'Stell Brick am Zeitstrudel zur Rede.',
        short: 'Brick zur Rede stellen',
        at: [BRICK.x, BRICK.y],
        done: (S) => S.flags.ci_brick,
      },
      {
        text: 'Auf dem Platz westlich der Videowand überwachen Kameras das Terminal. Schalte alle drei Schränke aus; dein Abbild hält die Laserschranken offen.',
        short: 'Kameras täuschen',
        at: [CAMS.x, CAMS.y],
        done: (S) => S.cleared['city:kameras:pz'] || S.flags.city_code,
      },
      {
        text: 'Knacke mit Kira den Zugangscode am Terminal vor dem Bauzaun.',
        short: 'Zugangscode knacken',
        at: [TERMINAL.x, TERMINAL.y],
        done: (S) => S.flags.city_code,
      },
      {
        text: 'Der Bauzaun bleibt zu, aber der Rollladen der gesperrten U-Bahn ist offen. Der Abgang liegt an der Hauptstraße, neben dem Terminal.',
        short: 'Durch die U-Bahn',
        at: [METRO.x, METRO.y],
        done: (S) => S.flags.ci_metro || S.done.tv,
      },
      {
        text: 'Stell dich Glitch im Fernsehturm (Norden, hinter dem Bauzaun).',
        short: 'Glitch im Fernsehturm',
        at: 'tv',
        done: (S) => S.done.tv,
      },
      {
        text: 'Geh zu Lina an der Hauptstraße.',
        short: 'Zurück zu Lina',
        at: [LINA.x, LINA.y],
        done: (S) => S.flags.city_end,
      },
    ],
  },
  {
    id: 'space',
    title: 'Die Sternenflamme (Zukunft, Finale)',
    ep: 'space',
    prev: 'city',
    start: (S) => S.flags.city_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die ferne Zukunft.',
        short: 'Durch den Zeitstrudel',
        at: 'vortex',
        done: (S) => S.flags.ep_space,
      },
      {
        text: 'Sprich mit Dr. Elias Morr im Atrium, neben seiner Tochter Nova.',
        short: 'Zu Elias und Nova',
        at: [ELIAS.x, ELIAS.y],
        done: (S) => S.flags.sp_elias,
      },
      {
        text: 'Robbi, der Serviceroboter, hat etwas aufgezeichnet. Sprich mit ihm.',
        short: 'Zu Robbi',
        at: spaceAt(27.5, 28.6),
        done: (S) => S.flags.sp_robbi,
      },
      {
        text: 'Zeig Kommandantin Sola die Seiten aus dem Tagebuch von Elias.',
        short: 'Sola überzeugen',
        at: [SOLA.x, SOLA.y],
        done: (S) => S.flags.sp_sola,
      },
      {
        text: 'Sammle vor dem Sternenreaktor (Norden) mit dem Schwebegurt vier Energiezellen ein, dann öffnet die Schleuse. Halte Morrhan auf.',
        short: (S) =>
          S.cleared['space:zellen:pz'] ? 'Morrhan im Reaktor' : 'Energiezellen für die Schleuse',
        at: 'reactor',
        done: (S) => S.done.reactor,
      },
      {
        text: 'Kehr zu Sola zurück.',
        short: 'Zurück zu Sola',
        at: [SOLA.x, SOLA.y],
        done: (S) => S.flags.space_end,
      },
    ],
  },
  {
    id: 'shells',
    title: 'Miras Muschelkette',
    from: 'Mira',
    why: 'Jede Muschel hält eine von Miras Erinnerungen fest, bevor sie verblasst.',
    start: (S) => shellsFound(S) > 0 || !!S.flags.page_8,
    steps: [
      {
        text: 'Mira wollte sich eine Kette aus sieben Muscheln fädeln. In jeder Zeit liegt eine, meist in einem stillen, abgelegenen Winkel. Bring sie Mira an den Leuchtturm.',
        short: (S) => `Muscheln ${shellsFound(S)}/7`,
        done: (S) => shellsFound(S) >= 7,
      },
      {
        text: 'Bring Mira die letzte Muschel an den Leuchtturm in Lumera.',
        short: 'Kette zu Mira bringen',
        done: (S) => S.flags.mira_chain,
      },
    ],
  },
  {
    id: 'lander',
    title: 'Mondlandung',
    from: 'Pilot Juri auf der Mondstation',
    why: 'Im Lander stecken die Vorräte der Station für einen Monat.',
    start: (S) => !!(S.flags.sp_juri || S.flags.space_land),
    steps: [
      {
        text: 'Pilot Juri am Landeplatz braucht Hilfe: Der Autopilot des Versorgungslanders ist ausgefallen.',
        short: 'Lander sanft landen',
        at: [PILOT.x, PILOT.y],
        done: (S) => S.flags.space_land,
      },
    ],
  },
  {
    id: 'kids',
    title: 'Verirrte Kinder',
    from: 'Pim im Dorf',
    why: 'Drei Kinder sind nicht nach Hause gekommen.',
    start: (S) => S.flags.kidsAsked,
    steps: [
      { text: 'Finde Lotti (im Osten, in den Bergen).', done: (S) => S.flags.kid_lina },
      { text: 'Finde Bo (im Moor).', done: (S) => S.flags.kid_bo },
      { text: 'Finde Tiki (in der Ruinenstadt).', done: (S) => S.flags.kid_tiki },
      { text: 'Erzähl Pim davon.', done: (S) => S.flags.kidsDone },
    ],
  },
  {
    id: 'bounty',
    title: 'Branns Kopfgeld',
    from: 'Brann im Dorf',
    why: 'Er zahlt für jedes erledigte Ziel.',
    start: (S) => S.flags.bounty,
    steps: [
      {
        at: [48.5, 57.5],
        text: 'Besiege 30 Ungeheuer und melde dich bei Brann.',
        done: (S) => S.flags.b1,
      },
      {
        at: [48.5, 57.5],
        text: 'Besiege einen Rostritter und melde dich bei Brann.',
        done: (S) => S.flags.b2,
      },
      {
        at: [48.5, 57.5],
        text: 'Besiege 80 Ungeheuer und melde dich bei Brann.',
        done: (S) => S.flags.b3,
      },
    ],
  },
  {
    id: 'beacons',
    title: 'Leuchtfeuer der Reisenden',
    from: 'selbst entdeckt',
    why: 'Zwischen brennenden Säulen kannst du sofort hin und her reisen.',
    start: (S) => Object.keys(S.beacons).length > 0,
    steps: [
      {
        text: 'Entzünde alle acht Leuchtfeuer-Säulen (A an einer Säule).',
        done: (S) => Object.keys(S.beacons).length >= 8,
      },
    ],
  },
  {
    id: 'smith',
    title: 'Hadras Schmiede',
    from: 'Schmiedin Hadra',
    why: 'Dein Schwert und deine Rüstung werden stärker.',
    start: (S) => S.flags.metHadra,
    steps: [
      {
        at: [50.5, 66.5],
        text: 'Bring Hadra Gluterz (Bosse lassen es fallen).',
        done: (S) => S.swordLv >= 2,
      },
      { at: [50.5, 66.5], text: 'Lass Hadra deine Rüstung verstärken.', done: (S) => S.armor >= 1 },
      {
        at: [50.5, 66.5],
        text: 'Hol dir bei Hadra den Meisterschliff.',
        done: (S) => S.swordLv >= 3,
      },
    ],
  },
];

/** Aufgaben mit Status für die Anzeige. */
export function questStatus(S) {
  return QUESTS.filter((q) => q.start(S)).map((q) => {
    const steps = q.steps.map((st) => ({
      text: st.text,
      short: typeof st.short === 'function' ? st.short(S) : st.short || st.text,
      ch: st.ch || 0,
      at: (typeof st.at === 'function' ? st.at(S) : st.at) || null,
      done: !!st.done(S),
    }));
    const cur = steps.findIndex((st) => !st.done);
    return {
      id: q.id,
      title: q.title,
      from: q.from || '',
      why: q.why || '',
      main: !!q.main,
      ep: q.ep || null,
      prev: q.prev || null,
      steps,
      current: cur,
      finished: cur < 0,
    };
  });
}

/** Text des aktuellen Hauptziels (für Hinweise im Spiel). */
export function currentGoal(S) {
  const m = questStatus(S).find((q) => q.main);
  return m && !m.finished ? m.steps[m.current].text : null;
}

/** Kapitel der Hauptgeschichte. */
export const CHAPTERS = [
  'Die Nacht der Leere',
  'Das erste Feuer',
  'Die Orakelflamme',
  'Die Sturmlaterne',
  'Das Glutherz',
  'Die Funkenflamme',
  'Die Neonflamme',
  'Die Sternenflamme',
];

/** Aufgaben der Kapitel 1–7, in Reihenfolge der Epochen (Id der Aufgabe = Id der Epoche). */
const EPOCH_QUESTS = Object.keys(EPOCHS).slice(1);

/**
 * Ziel für Anzeige und Richtungspfeil in der aktuellen Epoche: in Lumera die
 * Hauptgeschichte, sonst die Aufgabe der Epoche.
 */
export function curProgress(S, ep = 'over') {
  if (ep === 'over') {
    const m = mainProgress(S);
    // Nach Kapitel 0 geht es in Lumera immer zum Zeitstrudel
    if (m.ch > 0 && m.cur)
      return {
        ...m,
        cur: {
          ...m.cur,
          text: `Reise mit dem Zeitstrudel weiter: ${CHAPTERS[m.ch]}.`,
          short: 'Zum Zeitstrudel',
          at: 'vortex',
        },
      };
    return m;
  }
  const all = questStatus(S);
  // Ist die Aufgabe dieser Epoche erledigt, zeigt der Pfeil schon zur nächsten.
  let q = all.find((x) => x.ep === ep);
  if (!q || q.finished) q = all.find((x) => x.prev === ep && !x.finished) || q;
  if (!q) return { steps: [], done: 0, total: 0, cur: null, ch: 0 };
  const cur = q.finished ? null : q.steps[q.current];
  return {
    steps: q.steps,
    done: q.steps.filter((s) => s.done).length,
    total: q.steps.length,
    cur,
    ch: 0,
  };
}

/**
 * Fortschritt je Kapitel als [geschafft, gesamt] – auch für abgeschlossene und
 * noch gesperrte Kapitel (Kapitel 0 = Hauptaufgabe, 1–7 = Epochenaufgaben).
 */
export function chapterTally(S) {
  const all = questStatus(S);
  const count = (id, doneFlag) => {
    const def = QUESTS.find((q) => q.id === id);
    const total = def ? def.steps.length : 1;
    if (doneFlag && S.flags[doneFlag]) return [total, total];
    const q = all.find((x) => x.id === id);
    return [q ? q.steps.filter((st) => st.done).length : 0, total];
  };
  return CHAPTERS.map((_, i) =>
    i ? count(EPOCH_QUESTS[i - 1], EPOCH_ENDS[i - 1]) : count('main'),
  );
}

/** Anteil der ganzen Hauptgeschichte (0..1). */
export function storyShare(S) {
  const t = chapterTally(S);
  return t.reduce((sum, [a, b]) => sum + (b ? a / b : 1), 0) / t.length;
}

/** Aktueller Hauptschritt mit Kapitel und Fortschritt, oder null, wenn alles geschafft ist. */
export function mainProgress(S) {
  const all = questStatus(S);
  const main = all.find((q) => q.main);
  const pack = (steps, ch) => {
    const cur = steps.find((st) => !st.done) || null;
    const done = steps.filter((st) => st.done).length;
    return { steps, done, total: steps.length, cur, ch: cur ? ch : CHAPTERS.length };
  };
  if (!main.finished) return pack(main.steps, 0);
  // Nach Kapitel 0 führt die Aufgabe der nächsten Epoche die Hauptgeschichte weiter
  for (let i = 0; i < EPOCH_QUESTS.length; i++) {
    const q = all.find((x) => x.id === EPOCH_QUESTS[i]);
    if (S.flags[EPOCH_ENDS[i]] || (q && q.finished)) continue;
    const ch = i + 1;
    if (!q)
      return pack(
        [
          {
            text: `Reise mit dem Zeitstrudel weiter: ${CHAPTERS[ch]}.`,
            short: 'Zum Zeitstrudel',
            ch,
            at: 'vortex',
            done: false,
          },
        ],
        ch,
      );
    return pack(
      q.steps.map((st) => ({ ...st, ch })),
      ch,
    );
  }
  return pack([], CHAPTERS.length);
}
