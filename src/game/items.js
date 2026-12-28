/** Gegenstände: Truhen, Belohnungen und Laden. */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { showBanner } from './flow.js';
import { addLife } from './progress.js';
import { flints, fortyFound, mapParts, shellsFound } from './quests.js';

const ITEM = {
  key: ['Kleiner Schlüssel', 'Öffnet eine verschlossene Tür in diesem Heiligtum.'],
  bombs: ['Bomben', 'Sprengen rissige Wände und lose Felsen. Wähle sie mit ⇄ und lege sie mit B.'],
  fins: ['Wellenflossen', 'Jetzt kannst du durch tiefes Wasser schwimmen!'],
  bow: ['Glutbogen', 'Schießt Pfeile in Blickrichtung. Mit ⇄ wählen, B schießt.'],
  heart: ['Lebenskristall', 'Dein maximales Leben steigt dauerhaft um 15!'],
  hp: ['Lebenskraut', 'Dein maximales Leben steigt dauerhaft um 5.'],
  ore: ['Gluterz', 'Erz für die Schmiedin Hadra im Dorf. Sie macht daraus bessere Ausrüstung.'],
  shard: [
    'Lichtsplitter',
    'Ein Splitter alten Leuchtfeuers. Er stärkt dich dauerhaft: +3 Leben, +2 Licht.',
  ],
  hook: [
    'Enterhaken',
    'Zieht dich zu Hakenpfosten über Abgründe und Wasser, holt Dinge heran und betäubt Gegner. Mit ⇄ auf B.',
  ],
  lantern: ['Sturmlaterne', 'Erhellt dunkle Räume und entzündet Fackeln und dürre Büsche.'],
  glove: ['Kraftreif', 'Jetzt kannst du schwere Steine anheben (A) und werfen.'],
  boomerang: [
    'Wendeflügel',
    'Fliegt zurück, betäubt Gegner, trifft Schalter und holt Funken. Mit ⇄ auf B.',
  ],
  fire: [
    'Glutfackel',
    'Brennt nach jedem Feuer nur eine Strecke weit. Entzündet Schalen, schmilzt Eis, versengt Gegner. Mit ⇄ auf B.',
  ],
  beam: [
    'Bronzespiegel',
    'Steh in einem Sonnenstrahl und schau dorthin, wo er treffen soll. Dreht auch Spiegel und blendet Gegner. Mit ⇄ auf B.',
  ],
  horn: [
    'Sturmhorn',
    'Ein Stoß treibt alle Boote in deine Blickrichtung und wirft Gegner um. Mit ⇄ auf B.',
  ],
  holo: [
    'Hologramm',
    'B stellt dein Abbild auf. Noch einmal B: Ihr tauscht die Plätze. Direkt daneben: einsammeln. Mit ⇄ auf B.',
  ],
  grav: [
    'Schwebegurt',
    'Trägt dich geradeaus über Abgründe, bis dich etwas aufhält. Rammt, was im Weg steht. Mit ⇄ auf B.',
  ],
  jet: [
    'Dampfstoß',
    'Bläst Glutloren drei Felder weit, dreht Schaufelräder und wirft Gegner zurück. Mit ⇄ auf B.',
  ],
  magnet: [
    'Volt-Magnet',
    'Zieht Eisen bis vor deine Füße. Stehst du direkt davor, stößt er es weg. Eisen leitet Strom! Mit ⇄ auf B.',
  ],
  bkey: [
    'Wächteramulett',
    'Es passt in die runde Mulde des Wächtertors. Dahinter wartet der Hüter dieses Ortes.',
  ],
  lens: [
    'Leuchtturm-Linse',
    'Eine der vier Linsen des alten Leuchtturms. Zusammen brechen sie das Schattensiegel.',
  ],
  phone: [
    'Seltsamer Leuchtkasten',
    'Klein, flach, schwarz. Er macht „Pling“. Gehört bestimmt dem Türsteher vor der BEIZ.',
  ],
  flint: ['Feuerstein', 'Schlägt man ihn gegen deine Klinge, sprühen Funken.'],
  tinder: ['Zunder', 'Trockenes Gras und Baumschwamm. Fängt schon beim kleinsten Funken.'],
  map1: [
    'Kartenteil (Leuchtturm)',
    'Ein Stück alter Seekarte, an den Rändern verkohlt. In der Ecke: eine kleine Flamme.',
  ],
  map2: [
    'Kartenteil (Schiffsfriedhof)',
    'Aus einem Wrack geborgen. Die Tinte ist nach Jahrhunderten noch schwarz.',
  ],
  map3: [
    'Kartenteil (Perlentaucher-Bucht)',
    'In eine Muschel gerollt. Jemand wollte, dass es gefunden wird.',
  ],
  list1: [
    'Liste der Vierzig (Zeitung)',
    'Ein vergilbtes Extrablatt: „Kesselunglück bei Stahl – vierzig Tote“. Darunter die ersten Namen.',
  ],
  list2: [
    'Liste der Vierzig (Friedhof)',
    'Namen von schlichten Holzkreuzen, abgeschrieben mit Kohle auf Packpapier.',
  ],
  list3: [
    'Liste der Vierzig (Gewerkschaft)',
    'Die Mitgliederliste der Gewerkschaft. Vierzig Namen sind schwarz umrandet.',
  ],
  shell: [
    'Muschel',
    'Klein, gerippt, mit einem Schimmer wie Perlmutt. Wie kommt eine Muschel hierher? Mira wollte sieben für ihre Kette.',
  ],
  wood: ['Trockenholz', 'Das einzige trockene Holz weit und breit. Es knackt, wenn man es biegt.'],
  s100: ['100 Funken', ''],
  s20: ['20 Funken', ''],
  s30: ['30 Funken', ''],
  s50: ['50 Funken', ''],
};

/** Was ein Werkzeug kann (Menü); das Schwert liegt in keiner Truhe. */
export const itemInfo = (it) =>
  it === 'sword'
    ? 'Deine Klinge. A schlägt zu, A halten ist der Rundumschlag. Hadra im Dorf schmiedet sie besser.'
    : ITEM[it][1];

/** Funde, die sich in einer Zeile erklären: kurze Einblendung mit der Wirkung, keine Seite zum Wegtippen. */
const QUICK = {
  key: 'öffnet hier eine Tür',
  heart: 'Leben +15',
  hp: 'Leben +5',
  ore: 'für Hadras Schmiede',
  shard: 'Leben +3, Licht +2',
};

export function giveItem(it, done) {
  sfx.chest();
  const [n, d] = ITEM[it];
  if (it === 'key') {
    game.S.keys[game.world.id] = (game.S.keys[game.world.id] || 0) + 1;
  }
  if (it === 'bombs') {
    game.S.items.bombs = true;
    game.S.bombs = 10;
    game.S.sel = 'bombs';
  }
  if (it === 'fins') game.S.items.fins = true;
  if (it === 'bow') {
    game.S.items.bow = true;
    game.S.arrows = 25;
    game.S.sel = 'bow';
  }
  if (it === 'heart') addLife(15);
  if (it === 'hp') addLife(5);
  if (/^s\d+$/.test(it)) game.S.sparks += +it.slice(1);
  if (it === 'ore') game.S.ore += 2;
  if (it === 'bkey') game.S.bkeys[game.world.id] = 1;
  if (it === 'lens') game.S.lenses = Math.min(4, game.S.lenses + 1);
  if (it === 'shard') game.S.shards += 1;
  if (it === 'phone') game.S.flags.phone = 1;
  let extra = [];
  if (
    [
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
    ].includes(it)
  ) {
    game.S.items[it] = true;
    if (it !== 'glove') game.S.sel = it;
  }
  if (it === 'lens') extra = [`|Linsen: ${game.S.lenses}/4`];
  let count = '';
  if (['flint', 'tinder', 'wood'].includes(it)) count = ` Für das Urfeuer: ${flints(game.S)}/3.`;
  if (/^list\d$/.test(it)) extra = [`|Blätter der Liste: ${fortyFound(game.S)}/3`];
  if (it === 'shell') extra = [`|Muscheln für Miras Kette: ${shellsFound(game.S)}/7`];
  if (/^map\d$/.test(it)) extra = [`|Teile der Ordenskarte: ${mapParts(game.S)}/3`];
  // Erster Fund: Dialog mit Erklärung (#30). Danach nur kurz einblenden, ohne Bestätigen (#56).
  // Kartenteile und Funken erklären sich selbst: kurze Einblendung statt Seiten zum Wegtippen
  const first = !game.S.flags['seen_' + it] && !/^(map|s)\d+$/.test(it);
  game.S.flags['seen_' + it] = 1;
  game.P.hold = { it, t: first ? 1.4 : 0.7 };
  if (!first || QUICK[it]) {
    showBanner(
      [n, ...(QUICK[it] ? [QUICK[it]] : []), ...extra.map((l) => l.slice(1))].join(' · '),
      true,
    );
    return done && done();
  }
  say([`|Du erhältst: ${n}! ${d}${count}`, ...extra], done);
}

export function openChest(c) {
  game.S.opened[c.id] = 1;
  store();
  giveItem(c.it);
}
