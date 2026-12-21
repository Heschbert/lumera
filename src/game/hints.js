/**
 * Hinweise: kleine Tipps, die erst erscheinen, wenn man eine Weile feststeckt.
 * Jeder Tipp kommt höchstens einmal pro Raumbesuch; in den Optionen abschaltbar.
 * Nichts davon wird gespeichert.
 */
import { settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { showHint } from '../ui/toast.js';
import { currentGoal } from './quests.js';
import { puzzleSolved } from './tools.js';
import { TS } from '../core/config.js';
import { weakTip } from '../entities/bosscore.js';
import { PIT, RK } from '../world/tiles.js';

/** Sekunden in einem ungelösten Rätselraum, bis ein Tipp kommt. */
const PUZZLE_WAIT = 40;
/** Sekunden im Bosskampf, bis der Tipp zum Boss kommt. */
const BOSS_WAIT = 25;
/** Sekunden ohne Fortschritt in der Hauptaufgabe, bis an das Ziel erinnert wird. */
const GOAL_WAIT = 300;

const BOSS_TIPS = {
  golem: 'Lock den Golem gegen eine Wand. Danach ist er kurz benommen – jetzt zuschlagen!',
  wyrm: 'Nur wenn der Wurm aus dem Sand kommt, kannst du ihn treffen. Roll durch den Steinring.',
  hydra: 'Bleib in Bewegung und triff die Hydra mit Pfeilen oder dem Schwert, wenn sie nah ist.',
  dimmer: 'Ein Pfeil bricht seinen Schild – oder vier Schwerthiebe. Dann hast du kurz Zeit.',
  frostgolem:
    'Risse im Boden warnen vor Eisdornen, Schatten vor Eiszapfen. Kracht er gegen die Wand, ist er lange benommen.',
  moorhydra:
    'Triff sie, solange sie aufgetaucht ist. Meide die grünen Lachen – mit einer Rolle kommst du gefahrlos durch.',
  rustking: 'Nach seinem Ausfallschritt braucht er einen Moment. Dann zuschlagen und wieder weg.',
  stormwyrm:
    'Leuchtet sein Schatten auf, roll zur Seite. Danach steht er eine Weile am Boden – deine Chance.',
  warden: 'Nach dem Ausfallschritt ist der Ritter kurz offen. Weich aus und schlag dann zu.',
  mammoth:
    'Schatten am Boden warnen vor Felsbrocken. Rennt der Bär gegen die Wand, ist er benommen – jetzt zuschlagen!',
  taurox:
    'Schnaubt der Stier, stürmt er gleich los. Weich zur Seite aus und schlag zu, wenn er steht.',
  kraken:
    'Die Krake schwimmt hin und her und spuckt Tinte. Bleib in Bewegung und triff sie, wenn sie dir nah kommt.',
  umbra:
    'Der Schattenstern versteckt sich als Schatten. Leuchtet der Ring auf, stürzt er herab – weg da! Danach ist er kurz verwundbar.',
  glitch:
    'Der Störgeist schwebt hin und her und schießt pinke Kugeln. Weich aus, schlag die Drohnen weg und triff ihn, wenn er nah ist.',
  dynamo:
    'Leuchten Stellen am Boden auf, schlägt dort gleich ein Blitz ein – geh weg! Prallt es gegen die Wand, ist es benommen.',
  automaton:
    'Zischt der Koloss, rollt er gleich los. Weich aus – kracht er gegen die Wand, steht er still. Jetzt zuschlagen!',
};

let roomKey = '';
let roomT = 0;
let shown = new Set();
let goal = '';
let goalT = 0;
let goalShown = '';
let bossT = 0;
let nearT = 0;
let hurtSeen = 0;

/** Sekunden, bis der Tipp kommt, wenn für das Rätsel ein Werkzeug fehlt. */
const TOOL_WAIT = 6;

const TOOL_NAME = {
  bow: 'den Bogen',
  boomerang: 'den Wendeflügel',
  hook: 'den Haken',
  lantern: 'die Laterne',
};

/**
 * Fehlt für das Rätsel ein Werkzeug (`pzNeed`), sagt dieser Tipp welches – und ob
 * es noch ungeöffnet in einer Truhe dieses Ortes liegt. Sonst null.
 */
function toolTip(def) {
  if (!def.pzNeed) return null;
  const need = def.pzNeed.split('|');
  if (need.some((t) => game.S.items[t])) return null;
  const w = game.world;
  const here = need.find((t) => w.chests.some((c) => c.it === t && !game.S.opened[c.id]));
  if (here)
    return `Hier brauchst du ${TOOL_NAME[here]}. ${here === 'lantern' ? 'Sie' : 'Er'} liegt in einer Truhe hier in diesem Ort – schau in die Räume, in denen du noch nicht warst, und komm dann zurück.`;
  return `Hier brauchst du ${need.map((t) => TOOL_NAME[t] || t).join(' oder ')}. Das findest du erst später – komm dann wieder.`;
}

/** Tipp für das Rätsel im aktuellen Raum (oder null). */
function puzzleTip(def) {
  const it = game.S.items;
  const tool = toolTip(def);
  if (tool) return tool;
  if (def.pz === 'plates') {
    const m = (def.m || []).join('');
    const n = (c) => m.split(c).length - 1;
    // Varianten (#23): Abgrund als Brücke, mehr Blöcke als Platten
    const extra =
      n('O') && n('B') > n('_')
        ? ' Ein Block im Abgrund füllt ihn – so wird er zum Weg.'
        : n('B') > n('_')
          ? ' Nicht jeder Block gehört auf eine Platte.'
          : '';
    return (
      'Auf jede Druckplatte gehört ein Block. Lauf gegen einen Block oder drück A davor. Steckt einer fest: Raum kurz verlassen, dann springen alle zurück.' +
      extra
    );
  }
  if (def.pz === 'torches')
    return it.lantern
      ? 'Alle Fackeln im Raum wollen brennen. Wähl die Laterne und drück B vor einer Fackel.'
      : 'Diese Fackeln brauchen eine Flamme. Vielleicht findest du später ein Werkzeug dafür.';
  if (def.pz === 'crystal' && def.timed && (it.bow || it.boomerang))
    return 'Die Kristalle erlöschen nach ein paar Sekunden wieder. Triff alle schnell nacheinander – am besten mit dem Bogen.';
  if (def.pz === 'crystal')
    return it.bow || it.boomerang || it.hook
      ? 'Der Kristall reagiert auf Treffer – auch aus der Ferne mit Pfeil, Wendeflügel oder Haken.'
      : 'Der Kristall ist zu weit weg. Ein Werkzeug, das aus der Ferne trifft, würde helfen.';
  return null;
}

function hint(id, text) {
  if (shown.has(id) || !text) return;
  shown.add(id);
  showHint(text);
}

/** Steht Lio vor einem schweren Stein oder Abgrund und fehlt das Werkzeug, sagt ein Tipp, wo es liegt. */
function obstacleTip(dt, w) {
  const P = game.P,
    S = game.S;
  if (!P || !w.t || w.id !== 'over' || game.state !== 'play') return;
  const v = [
    [0, 1],
    [0, -1],
    [-1, 0],
    [1, 0],
  ][P.dir];
  if (!v) return;
  const tx = Math.floor(P.x / TS) + v[0],
    ty = Math.floor(P.y / TS) + v[1];
  const t = w.t[ty * w.w + tx];
  const need = (t === RK && !S.items.glove) || (t === PIT && !S.items.hook);
  nearT = need ? nearT + dt : 0;
  if (nearT < 1.2) return;
  if (t === RK)
    hint(
      'rk',
      'Ein schwerer Stein. Den Kraftreif findest du in der Ruinenhalle – komm dann hierher zurück.',
    );
  else
    hint(
      'pit',
      'Ein tiefer Abgrund. Mit dem Enterhaken aus der Frostfeste ziehst du dich an Hakenpfosten hinüber.',
    );
}

/** Jedes Bild im Spiel (ohne Dialog) aufrufen. */
export function hintTick(dt) {
  if (!settings.hints || !game.S) return;
  const w = game.world;
  const key = w.id + ':' + (game.room ? game.room.k : '');
  if (key !== roomKey) {
    roomKey = key;
    roomT = 0;
    bossT = 0;
    hurtSeen = game.S.hp;
    shown = new Set([...shown].filter((s) => s.startsWith('goal:')));
    if (game.P) game.P.pushFail = 0;
  }
  roomT += dt;
  // Hindernis, für das noch ein Werkzeug fehlt (#39)
  obstacleTip(dt, w);
  // Rätselraum
  const def = w.def && game.room && w.def.rooms[game.room.k];
  if (
    def &&
    def.pz &&
    !game.S.cleared[w.id + ':' + game.room.k + ':pz'] &&
    !puzzleSolved(game.room.k)
  ) {
    if (roomT > (toolTip(def) ? TOOL_WAIT : PUZZLE_WAIT)) hint('pz', puzzleTip(def));
    if (def.pz === 'plates' && game.P.pushFail >= 3)
      hint(
        'stuck',
        'Ein Block steckt fest? Geh kurz aus dem Raum – dann stehen alle Blöcke wieder am Anfang.',
      );
  }
  if (def && def.dark && !game.S.items.lantern && roomT > 15)
    hint('dark', 'Stockdunkel hier. Mit einer Laterne sähest du mehr.');
  // Bosskampf
  if (game.boss && game.boss.hp > 0) {
    bossT += dt;
    // Panzer (#83): nach ein paar abgeprallten Hieben sagen, welches Werkzeug hilft
    if ((game.boss.clank || 0) >= 4) hint('weak', weakTip(game.boss.t));
    if (game.S.hp < hurtSeen - game.S.max * 0.3 || bossT > BOSS_WAIT)
      hint('boss', BOSS_TIPS[game.boss.t]);
  }
  // Hauptaufgabe: lange kein Fortschritt
  const g = currentGoal(game.S) || '';
  if (g !== goal) {
    goal = g;
    goalT = 0;
  }
  goalT += dt;
  if (goal && goalT > GOAL_WAIT && goalShown !== goal && w.id === 'over') {
    goalShown = goal;
    showHint('Nächstes Ziel: ' + goal + ' (Alle Aufgaben stehen im Menü.)');
  }
}
