/**
 * Hinweise: kleine Tipps, die erst erscheinen, wenn man eine Weile feststeckt.
 * Jeder Tipp kommt höchstens einmal pro Raumbesuch; in den Optionen abschaltbar.
 * Nichts davon wird gespeichert.
 */
import { diff, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { showHint } from '../ui/toast.js';
import { currentGoal } from './quests.js';
import { puzzleSolved } from './tools.js';
import { nearBoats } from './drift.js';
import { TS } from '../core/config.js';
import { weakTip } from '../entities/bosscore.js';
import { PIT, RK } from '../world/tiles.js';

/** Sekunden in einem ungelösten Rätselraum, bis ein Tipp kommt (auf „Entspannt“ nach vier). */
const PUZZLE_WAIT = 40;
/** Sekunden im Bosskampf, bis der Tipp zum Boss kommt (beim Moosgolem, dem ersten, schon nach 8). */
const BOSS_WAIT = 25;
/** Sekunden ohne Fortschritt in der Hauptaufgabe, bis an das Ziel erinnert wird. */
const GOAL_WAIT = 300;

const BOSS_TIPS = {
  golem: 'Lock ihn gegen die Wand, dann zuschlagen.',
  wyrm: 'Triff ihn, wenn er auftaucht.',
  hydra: 'In Bewegung bleiben, nah zuschlagen.',
  dimmer: 'Pfeil bricht den Schild.',
  frostgolem: 'Risse und Schatten meiden. An die Wand locken.',
  moorhydra: 'Triff sie aufgetaucht. Durch Lachen rollen.',
  rustking: 'Nach dem Ausfallschritt zuschlagen.',
  stormwyrm: 'Schatten leuchtet: wegrollen, dann zuschlagen.',
  warden: 'Ausweichen, dann zuschlagen.',
  mammoth: 'Wird es dunkel: ans Feuer. Dort blendest du ihn.',
  taurox: 'Der Diskus kommt zurück. Schnaubt er: zur Seite.',
  kraken: 'Das Sturmhorn fegt die Fangarme weg.',
  varga: 'Nach ihrem Ausfall steht sie offen. Das Sturmhorn bricht ihre Deckung.',
  umbra: 'Weg vom schwarzen Loch. Ring leuchtet: rollen!',
  glitch: 'Nur der Echte hat einen Ring am Boden.',
  dynamo: 'Leuchtender Boden: weg da! Stoß ihm Eisen entgegen.',
  automaton: 'Lauf mit dem Dampf mit. Danach steht er still.',
  morrhan: 'Nach jeder Runde hält er inne. Dann zuschlagen.',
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
let raftT = 0;
let fieldT = 0;

/** Sekunden, bis der Tipp kommt, wenn für das Rätsel ein Werkzeug fehlt. */
const TOOL_WAIT = 6;

const TOOL_NAME = {
  bow: 'den Bogen',
  boomerang: 'den Wendeflügel',
  hook: 'den Haken',
  lantern: 'die Laterne',
  magnet: 'den Magneten',
  jet: 'den Dampfstoß',
  fire: 'die Glutfackel',
  beam: 'den Bronzespiegel',
  horn: 'das Sturmhorn',
  holo: 'das Hologramm',
  grav: 'den Schwebegurt',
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
    return `Hier fehlt ${TOOL_NAME[here]}. ${['lantern', 'fire'].includes(here) ? 'Sie' : ['horn', 'holo'].includes(here) ? 'Es' : 'Er'} liegt in einer Truhe in diesem Ort.`;
  return `Hier fehlt ${need.map((t) => TOOL_NAME[t] || t).join(' oder ')}. Komm später wieder.`;
}

const KIT_TIP = {
  fire: 'Alle Schalen entzünden. Am Feuer brennt die Fackel wieder voll, Zugluft löscht sie.',
  beam: 'In den Strahl stellen, zur Scheibe schauen, B. Spiegel vor dir drehen sich mit B.',
  horn: 'Alle Boote fahren zugleich, bis sie anstoßen. Jeder Steg braucht eins.',
  holo: 'Stell das Abbild auf eine Platte, geh durch die offene Wand, tausche zurück.',
  grav: 'Du schwebst, bis dich etwas aufhält. Leuchtende Platten halten dich auch.',
};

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
        ? ' Ein Block im Abgrund wird zum Weg.'
        : n('B') > n('_')
          ? ' Nicht jeder Block muss auf eine Platte.'
          : '';
    return 'Auf jede Platte ein Block: dagegen laufen. Festgesteckt? Tippe auf „Raum neu“.' + extra;
  }
  if (KIT_TIP[def.pz]) return KIT_TIP[def.pz];
  if (def.pz === 'band')
    return (
      'Lore aufs Band blasen, das Band bringt sie in den Ofen.' +
      (/[rb]/.test((def.m || []).join(''))
        ? ' Dampf auf ein Schaufelrad dreht seine Bänder um.'
        : '')
    );
  if (def.pz === 'strom')
    return (
      'Eisen schließt Lücken im Kabel. Magnet: zieht heran, stößt ab, wenn du davorstehst.' +
      ((def.m || []).join('').includes('N') ? ' Eddas Lampe muss dunkel sein.' : '')
    );
  if (def.pz === 'torches')
    return it.lantern
      ? 'Alle Fackeln anzünden: Laterne wählen, B drücken.'
      : 'Die Fackeln brauchen Feuer. Komm später wieder.';
  if (def.pz === 'crystal')
    return it.bow || it.boomerang || it.hook
      ? 'Den Kristall aus der Ferne treffen.'
      : 'Der Kristall braucht ein Fernwerkzeug. Komm später wieder.';
  return null;
}

/** Ein Tipp, der gerade nicht passt (Kampf), wartet hier, bis Ruhe ist (#101). */
let pending = null;
let calmT = 0;

/** Ruhe: kein Gegner (außer dem Boss) in der Nähe, Lio nicht gerade getroffen. */
function calm() {
  const P = game.P;
  if (!P || P.inv > 0) return false;
  const r = 6 * TS;
  return !game.ents.some(
    (e) => e.hp > 0 && !e.boss && Math.abs(e.x - P.x) < r && Math.abs(e.y - P.y) < r,
  );
}

function hint(id, text) {
  if (shown.has(id) || !text) return;
  shown.add(id);
  // Bosstipps sind ein paar Wörter und kommen sofort; alles andere wartet auf Ruhe
  if (id === 'boss' || id === 'weak' || calmT > 1.5) showHint(text);
  else pending = text;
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
  if (t === RK) hint('rk', 'Zu schwer. Der Kraftreif liegt in der Ruinenhalle.');
  else hint('pit', 'Zu tief. Der Enterhaken liegt in der Frostfeste.');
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
    pending = null;
    if (game.P) game.P.pushFail = 0;
  }
  roomT += dt;
  calmT = calm() ? calmT + dt : 0;
  if (pending && calmT > 1.5) {
    showHint(pending);
    pending = null;
  }
  // Hindernis, für das noch ein Werkzeug fehlt (#39)
  obstacleTip(dt, w);
  // Floß im Schiffsfriedhof (game/drift.js)
  const raft = game.boats?.raft && !game.boats.done && game.S.items.horn && nearBoats();
  raftT = raft ? raftT + dt : 0;
  if (raftT > Math.min(20, diff().tip[0] + 4))
    hint(
      'raft',
      'Blas ins Horn: Das Floß treibt in deine Blickrichtung, bis es anstößt. Es muss zum gelben Rahmen am Steg.',
    );
  // Rätselfeld draußen (game/kits.js)
  const q = game.kit?.field && !game.kit.solved ? game.kit : null;
  fieldT = q ? fieldT + dt : 0;
  if (q && fieldT > Math.min(PUZZLE_WAIT, diff().tip[0] + 4)) hint('feld' + q.k, KIT_TIP[q.id]);
  if (q?.dead) hint('dead', 'So geht es nicht mehr auf. „Raum neu“ stellt alles zurück.');
  // Rätselraum
  const def = w.def && game.room && w.def.rooms[game.room.k];
  if (
    def &&
    def.pz &&
    !game.S.cleared[w.id + ':' + game.room.k + ':pz'] &&
    !puzzleSolved(game.room.k)
  ) {
    if (roomT > (toolTip(def) ? TOOL_WAIT : Math.min(PUZZLE_WAIT, diff().tip[0] + 4)))
      hint('pz', puzzleTip(def));
    if (game.kit?.dead) hint('dead', 'So geht es nicht mehr auf. „Raum neu“ stellt alles zurück.');
    if (def.pz === 'plates' && game.P.pushFail >= 3)
      hint('stuck', 'Block steckt fest? Tippe auf „Raum neu“.');
  }
  if (def && def.dark && !game.S.items.lantern && roomT > 15)
    hint('dark', 'Stockdunkel. Eine Laterne würde helfen.');
  // Bosskampf
  if (game.boss && game.boss.hp > 0) {
    bossT += dt;
    // Panzer (#83): nach ein paar abgeprallten Hieben sagen, welches Werkzeug hilft
    if ((game.boss.clank || 0) >= 4 && weakTip(game.boss.t)) hint('weak', weakTip(game.boss.t));
    if (
      game.S.hp < hurtSeen - game.S.max * 0.3 ||
      bossT > (game.boss.t === 'golem' ? 8 : BOSS_WAIT)
    )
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
    hint('goal:' + goal, 'Ziel: ' + goal);
  }
}
