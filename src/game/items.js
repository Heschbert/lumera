/** Gegenstände: Truhen, Belohnungen und Laden. */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { addHeartPiece } from './progress.js';
import { flints } from './quests.js';

const ITEM = {
  key: ['Kleiner Schlüssel', 'Öffnet eine verschlossene Tür in diesem Heiligtum.'],
  bombs: ['Bomben', 'Sprengen rissige Wände und lose Felsen. Wähle sie mit ⇄ und lege sie mit B.'],
  fins: ['Wellenflossen', 'Jetzt kannst du durch tiefes Wasser schwimmen!'],
  bow: [
    'Glutbogen',
    'Pfeile treffen Gegner aus der Ferne und wecken steinerne Augen. Wähle ihn mit ⇄, schieß mit B.',
  ],
  heart: ['Herzcontainer', 'Deine maximale Lebenskraft steigt um ein Herz!'],
  hp: ['Herzteil', 'Sammle vier Herzteile für ein neues Herz.'],
  ore: ['Gluterz', 'Erz für die Schmiedin Hadra im Dorf. Sie macht daraus bessere Ausrüstung.'],
  shard: [
    'Lichtsplitter',
    'Ein Splitter alten Leuchtfeuers. Im Menü unter „Talente“ lernst du damit neue Fähigkeiten.',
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
  flint: [
    'Feuerstein',
    'Schlägt man zwei davon aneinander, sprühen Funken. Bruk braucht drei für das Feuer.',
  ],
  s100: ['100 Funken', 'Eine Schatztruhe voller Funken!'],
  s20: ['20 Funken', 'Funken sind die Währung von Lumera.'],
  s30: ['30 Funken', 'Funken sind die Währung von Lumera.'],
  s50: ['50 Funken', 'Ein ganzer Beutel voller Funken!'],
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
  if (it === 'heart') {
    game.S.max += 2;
    game.S.hp = game.S.max;
  }
  if (/^s\d+$/.test(it)) game.S.sparks += +it.slice(1);
  if (it === 'ore') game.S.ore += 2;
  if (it === 'bkey') game.S.bkeys[game.world.id] = 1;
  if (it === 'lens') game.S.lenses = Math.min(4, game.S.lenses + 1);
  if (it === 'shard') game.S.shards += 1;
  if (it === 'phone') game.S.flags.phone = 1;
  let extra = [];
  if (it === 'hp') {
    const full = addHeartPiece();
    extra = [
      full
        ? '|Vier Teile fügen sich zusammen – du hast ein neues Herz!'
        : `|Herzteile: ${game.S.hpieces}/4`,
    ];
  }
  if (['hook', 'lantern', 'glove', 'boomerang'].includes(it)) {
    game.S.items[it] = true;
    if (it !== 'glove') game.S.sel = it;
  }
  if (it === 'lens') extra = [`|Linsen: ${game.S.lenses}/4`];
  if (it === 'flint') extra = [`|Feuersteine: ${flints(game.S)}/3`];
  game.P.hold = { it, t: 1.4 };
  say(['|Du erhältst: ' + n + '!', '|' + d, ...extra], done);
}

export function openChest(c) {
  game.S.opened[c.id] = 1;
  store();
  giveItem(c.it);
}

export function buy(c, fn) {
  if (game.S.sparks >= c) {
    game.S.sparks -= c;
    fn();
    sfx.pick();
    store();
    say(['Mavi|Danke! Viel Glück da draußen.']);
  } else say(['Mavi|Das reicht leider nicht. Komm mit mehr Funken wieder!']);
}
