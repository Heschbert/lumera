/**
 * Wegkreuzungen (#87): je Epoche eine kurze Begegnung mit einer Wahl, deren Folge man später
 * in der Welt sieht – eine Figur taucht auf oder fehlt, jemand erinnert sich, Jahrhunderte später.
 * Auf dem Mond hält die Archivarin fest, was aus allem geworden ist.
 *
 * Aufbau: `CROSS` beschreibt die Figuren je Welt (Position nahe dem Zeitstrudel, `after`/`until` wie
 * in den Weltdateien). `addCrossNpcs(w)` hängt sie beim Erzeugen einer Epoche an (`epochWorld` in
 * flow.js) und sucht dafür ein freies Feld. `talkCross(n)` führt die Gespräche (aus `npcs.js`).
 * Jede Wahl setzt neben `choose(id, k)` die Flagge `<id>_<k>`, an der die Folgen hängen.
 * Texte höchstens drei Seiten am Stück (#84).
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { ask, say } from '../ui/dialog.js';
import { SOLID } from '../world/tiles.js';
import { choose, chosen, consequence } from './choices.js';
import { lootText, potMax, rollItem, takeLoot } from './loot.js';
import { areaLevel } from './progress.js';

/** Figuren je Epoche. dx/dy: Wunschplatz relativ zum Zeitstrudel. */
export const CROSS = {
  stone: [
    {
      id: 'x_nuk',
      name: 'Nuk',
      col: '#8a6a44',
      hair: '#3a2a1a',
      kid: 1,
      dx: -4,
      dy: -3,
      after: 'st_lang',
    },
  ],
  anti: [
    {
      id: 'x_deser',
      name: 'Kämpfer',
      col: '#7a5a3a',
      hair: '#2a1a10',
      dx: -5,
      dy: -3,
      after: 'an_council',
      until: 'x_deser_1',
    },
    {
      id: 'x_hain',
      name: 'Hüterin',
      col: '#e8e0c8',
      hair: '#c8c0a8',
      dx: 5,
      dy: -4,
      after: 'x_seed_0',
    },
  ],
  sea: [
    {
      id: 'x_hark',
      name: 'Hark',
      col: '#3a5a7a',
      hair: '#5a4a3a',
      dx: -6,
      dy: -3,
      after: 'sea_met',
      until: 'x_garn_done',
    },
    {
      id: 'x_pell',
      name: 'Pell',
      col: '#5a3a3a',
      hair: '#1a1a1a',
      dx: -4,
      dy: -4,
      after: 'sea_met',
      until: 'x_garn_done',
    },
    {
      id: 'x_ove',
      name: 'Ove',
      col: '#4a6a4a',
      hair: '#b8b0a0',
      dx: -2,
      dy: -3,
      after: 'sea_met',
      until: 'x_garn_done',
    },
    {
      id: 'x_hafen',
      name: 'Hafenmeisterin',
      col: '#2a3a5a',
      hair: '#6a5a4a',
      dx: -4,
      dy: -1,
      after: 'sea_met',
    },
    {
      id: 'x_bettler',
      name: 'Bettler',
      col: '#6a6a62',
      hair: '#9a9a90',
      dx: 4,
      dy: -3,
      after: 'x_garn_wrong',
    },
    {
      id: 'x_enkel',
      name: 'Hafenarbeiter',
      col: '#7a5a3a',
      hair: '#2a1a10',
      dx: 6,
      dy: -2,
      after: 'x_deser_0',
    },
  ],
  steam: [
    {
      id: 'x_lene',
      name: 'Lene',
      col: '#5a5a6a',
      hair: '#8a4a2a',
      dx: -5,
      dy: -3,
      after: 'steam_met',
    },
    {
      id: 'x_grause',
      name: 'Vorarbeiter Grause',
      col: '#2a2a2a',
      hair: '#5a5a5a',
      dx: -3,
      dy: -3,
      after: 'steam_met',
      until: 'x_streik_0',
    },
  ],
  elec: [
    {
      id: 'x_ott',
      name: 'Konrad Ott',
      col: '#4a3a2a',
      hair: '#d8d0c0',
      dx: -5,
      dy: -3,
      after: 'el_ida',
    },
  ],
  city: [
    {
      id: 'x_mia',
      name: 'Mia',
      col: '#d85a9a',
      hair: '#f0d070',
      dx: -5,
      dy: -3,
      after: 'ci_museum',
    },
    {
      id: 'x_denkmal',
      name: 'Denkmal',
      col: '#8a8a8a',
      hair: '#8a8a8a',
      dx: 5,
      dy: -4,
      after: 'x_patent',
    },
    {
      id: 'x_riese',
      name: 'Parkgärtner',
      col: '#3a6a3a',
      hair: '#5a4a3a',
      dx: 6,
      dy: -2,
      after: 'x_seed_0',
    },
  ],
  space: [
    {
      id: 'x_flora',
      name: 'Flora',
      col: '#4a8a5a',
      hair: '#e0c080',
      dx: -5,
      dy: -3,
      after: 'sp_robbi',
    },
    {
      id: 'x_archiv',
      name: 'Archivarin',
      col: '#3a3a5a',
      hair: '#c0c0d0',
      dx: 5,
      dy: -3,
      after: 'sp_robbi',
    },
  ],
};

/** Freies, begehbares Feld möglichst nah am Wunschplatz (nicht auf anderen Figuren). */
function freeSpot(w, x, y) {
  for (let r = 0; r < 6; r++)
    for (let oy = -r; oy <= r; oy++)
      for (let ox = -r; ox <= r; ox++) {
        if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
        const tx = x + ox,
          ty = y + oy;
        if (tx < 1 || ty < 1 || tx >= w.w - 1 || ty >= w.h - 1) continue;
        if (SOLID.has(w.t[ty * w.w + tx])) continue;
        if (
          (w.npcs || []).some(
            (n) => Math.abs(n.x - (tx + 0.5)) < 1.2 && Math.abs(n.y - (ty + 0.5)) < 1.2,
          )
        )
          continue;
        return [tx + 0.5, ty + 0.5];
      }
  return [x + 0.5, y + 0.5];
}

/** Hängt die Figuren der Wegkreuzungen an eine frisch erzeugte Epoche. */
export function addCrossNpcs(w) {
  const list = CROSS[w.id];
  if (!list || !w.vortex) return;
  w.npcs ||= [];
  const at = w.crossAt || w.vortex;
  for (const d of list) {
    if (w.npcs.some((n) => n.id === d.id)) continue;
    const [x, y] = freeSpot(w, at.x + d.dx, at.y + d.dy);
    const n = { ...d, x, y };
    delete n.dx;
    delete n.dy;
    w.npcs.push(n);
  }
}

/** Wahl festhalten und Folge-Flagge setzen. */
function decide(id, k, o) {
  if (!choose(id, k, o)) return false;
  game.S.flags[id + '_' + k] = 1;
  store();
  return true;
}

const once = (f) => !game.S.flags[f] && (game.S.flags[f] = 1);

function reward(min = 2, kind) {
  const it = rollItem(areaLevel(), { min, kind });
  it.got = lootText(takeLoot(it));
  sfx.chest();
  return it;
}

/* ---------- Steinzeit: Nuk und das glimmende Korn ---------- */
function talkNuk() {
  const c = chosen('x_seed');
  if (c === 0) return say(['Nuk|Jeden Morgen gieße ich ihn. Er ist schon so groß wie meine Hand!']);
  if (c === 1)
    return say(['Nuk|Ich bin diesen Winter nicht krank geworden. Ula sagt, das war dein Korn.']);
  if (c === 2) return say(['|Nuk dreht sich weg, als du näher kommst.']);
  say(
    [
      '|Ein Junge hält dir etwas hin. Ein Samenkorn – und es glimmt, wie dein Amulett.',
      'Nuk|Lag in der Asche, wo du aus dem Wirbel gefallen bist. Ula sagt, was leuchtet, isst man nicht.',
      'Nuk|Aber ich hab Hunger. Schon lange.',
    ],
    () =>
      ask(
        'Nuk',
        'Was machen wir damit?',
        [
          { t: 'Am Fluss pflanzen', tone: 'ehrlich' },
          { t: 'Iss es. Der Winter ist lang', tone: 'mit' },
          { t: 'Gib es mir', tone: 'hart' },
        ],
        (k) => {
          decide('x_seed', k, {
            t: 'In der Steinzeit fand Nuk ein glimmendes Samenkorn.',
            k: [
              'Ihr habt es am Fluss gepflanzt.',
              'Nuk hat es gegessen.',
              'Du hast es ihm abgenommen.',
            ][k],
            tone: ['ehrlich', 'mit', 'hart'][k],
            light: k === 1 ? 1 : 0,
            shadow: k === 2 ? 1 : 0,
            npc: 'nuk',
          });
          if (k === 0)
            return say([
              '|Ihr drückt das Korn in die feuchte Erde. Nuk legt einen Stein daneben, damit ihr es wiederfindet.',
            ]);
          if (k === 1) {
            game.S.pots = Math.min(potMax(), game.S.pots + 1);
            return say([
              '|Nuk schluckt es mit einem Bissen. Für einen Moment leuchten seine Augen.',
              '|Ula hat es gesehen. Sie drückt dir wortlos einen Heiltrank in die Hand.',
            ]);
          }
          game.S.shards += 1;
          sfx.chest();
          say([
            '|Das Korn zerfällt in deiner Hand zu einem Lichtsplitter. Nuk sieht dich lange an.',
          ]);
        },
      ),
  );
}

/* ---------- Antike: der Kämpfer, der aus der Arena floh; der Hain ---------- */
function talkDeser() {
  if (chosen('x_deser') === 0)
    return say(['Kämpfer|Heute Nacht geht ein Schiff. Ich werde es nie vergessen, Fremder.']);
  say(
    [
      'Kämpfer|Nicht schreien. Ich bin aus der Arena geflohen. Morgen sollte ich gegen den Löwen.',
      '|Hinter der Säule ruft eine Wache: „Ein Mann mit Brandmal! Fünfzig Drachmen für ihn!“',
    ],
    () =>
      ask(
        'Kämpfer',
        'Bitte.',
        [
          { t: 'Ihn verstecken', tone: 'mit' },
          { t: 'Die Wache rufen', tone: 'hart' },
        ],
        (k) => {
          decide('x_deser', k, {
            t: 'In Aurelia versteckte sich ein Kämpfer, der aus der Arena geflohen war.',
            k: ['Du hast ihn versteckt.', 'Du hast ihn der Wache gezeigt.'][k],
            tone: ['mit', 'hart'][k],
            light: k === 0 ? 1 : 0,
            shadow: k === 1 ? 1 : 0,
          });
          if (k === 0)
            return say([
              '|Du stellst dich vor die Säule, bis die Schritte verhallen. Er atmet aus, als hätte er es lange nicht getan.',
            ]);
          game.S.sparks += 50;
          sfx.chest();
          say([
            '|Die Wachen nehmen ihn mit. Er wehrt sich nicht. Er sieht dich nur an.',
            '|Fünfzig Drachmen. Sie wiegen weniger, als du dachtest. (+50 Funken)',
          ]);
        },
        // die Wache kommt näher (#86): wer zögert, steht einfach vor der Säule
        { timer: 7, def: 0 },
      ),
  );
}

function talkHain() {
  if (!once('x_hain_got'))
    return say([
      'Hüterin|Der Baum ist älter als die Stadt. Manche sagen, ein Kind hat ihn gepflanzt.',
    ]);
  game.S.shards += 1;
  sfx.chest();
  consequence('x_seed', 'Aus dem Korn wurde ein heiliger Hain in Aurelia.');
  say([
    'Hüterin|Du stehst da, als wärst du schon einmal hier gewesen. Unter diesem Baum.',
    'Hüterin|Er wirft jedes Jahr ein einziges leuchtendes Blatt ab. Dieses Jahr ist es für dich.',
    '|Du erhältst einen Lichtsplitter.',
  ]);
}

/* ---------- Seefahrt: Seemannsgarn (wer lügt?) ---------- */
const GARN = {
  x_hark:
    'Hark|Ich hab gerudert, die ganze Nacht. Ove hat den Arm in der Schlinge, der konnte nichts.',
  x_pell:
    'Pell|Hark hat geschlafen wie ein Stein. Ich hab gerudert. Und Ove hat das Wasser geschöpft.',
  x_ove:
    'Ove|Mir hat der Mast den Arm gebrochen. Ich hab nur gebetet. Pell hat geschöpft, sonst wären wir gesunken.',
};
function talkGarn(n) {
  if (chosen('x_garn') !== undefined) return say([GARN[n.id]]);
  say([GARN[n.id], '|(Die Hafenmeisterin will wissen, wer lügt.)']);
}

function talkHafen() {
  const c = chosen('x_garn');
  if (c === 1)
    return say([
      'Hafenmeisterin|Pell ist mit dem ersten Schiff weg. Hark und Ove haben ihre Heuer. Gutes Auge.',
    ]);
  if (c !== undefined)
    return say([
      'Hafenmeisterin|Pell hat die doppelte Heuer genommen und ist weg. Ich glaube, wir haben uns geirrt.',
    ]);
  say(
    [
      'Hafenmeisterin|Die „Möwe“ ist im Grauen Meer geblieben. Drei sind im Beiboot zurückgekommen.',
      'Hafenmeisterin|Wer gerudert hat, kriegt die doppelte Heuer. Und jetzt hat jeder gerudert. Einer lügt.',
    ],
    () =>
      ask(
        'Hafenmeisterin',
        'Hör sie dir an, wenn du willst. Wer lügt?',
        ['Hark', 'Pell', 'Ove', 'Später'],
        (k) => {
          if (k === 3) return;
          decide('x_garn', k, {
            t: 'In Kap Weißwind stritten drei Schiffbrüchige, wer gerudert hatte.',
            k: [
              'Du hast Hark beschuldigt.',
              'Du hast Pell beschuldigt.',
              'Du hast Ove beschuldigt.',
            ][k],
            tone: 'ehrlich',
          });
          game.S.flags.x_garn_done = 1;
          if (k === 1) {
            const it = reward(2);
            consequence('x_garn', 'Pell hatte gelogen. Hark und Ove bekamen ihre Heuer.');
            return say([
              'Pell|… Ja doch. Ich hab geschöpft, nicht gerudert. Zufrieden?',
              'Ove|Hier. Das lag im Beiboot. Uns bringt es kein Glück mehr. (' + it.n + ')',
              '|' + it.got + '.',
            ]);
          }
          game.S.flags.x_garn_wrong = 1;
          consequence('x_garn', 'Ein Unschuldiger verlor seine Heuer. Pell hatte gelogen.');
          say([
            '|Die Hafenmeisterin nickt. Pell grinst nur kurz, aber du siehst es.',
            '|Der andere sagt nichts. Er nimmt seinen Seesack und geht.',
          ]);
        },
      ),
  );
}

function talkBettler() {
  say([
    'Bettler|Ohne Heuer nimmt mich kein Schiff. Hab nur die Wahrheit gesagt, damals. Hat keiner geglaubt.',
  ]);
}

function talkEnkel() {
  if (!once('x_enkel_got'))
    return say([
      'Hafenarbeiter|Mein Urahn sagte immer: Wer dich versteckt, dem schuldest du dein Leben.',
    ]);
  const it = reward(2, 'body');
  consequence('x_deser', 'Seine Nachfahren schleppen heute Säcke in Kap Weißwind.');
  say([
    'Hafenarbeiter|Du trägst ja das Amulett aus der Geschichte. Ein Fremder hat meinen Urahn versteckt, in Aurelia.',
    'Hafenarbeiter|Der Harnisch hängt seitdem bei uns an der Wand. Nimm ihn. Er gehört eher dir. (' +
      it.n +
      ')',
    '|' + it.got + '.',
  ]);
}

/* ---------- Industrie: Streik ---------- */
function talkLene() {
  const c = chosen('x_streik');
  if (c === 0) {
    if (once('x_lene_got')) {
      game.S.bombs = Math.max(game.S.bombs, 10);
      return say([
        'Lene|Die Kumpel sagen: Wer für uns spricht, kriegt Sprengpulver. (Bomben aufgefüllt)',
      ]);
    }
    return say(['Lene|Grause lässt uns jetzt in Ruhe. Für eine Weile.']);
  }
  if (c === 1)
    return say(['|Lene steht nicht mehr am Tor. Jemand sagt, sie hat keine Arbeit mehr.']);
  if (c === 2) return say(['Lene|Ein Tag mehr Lohn. Kein Streik. Besser als nichts, oder?']);
  say(
    [
      'Lene|Der Schacht ist nicht sicher. Wir streiken morgen, alle.',
      'Vorarbeiter Grause|(laut) Und ich will die Namen der Rädelsführer. Du da, Fremder. Du hast doch zugehört.',
    ],
    () =>
      ask(
        'Grause',
        'Die Namen. Es soll dein Schaden nicht sein.',
        [
          { t: 'Für die Arbeiter sprechen', tone: 'mit' },
          { t: 'Die Namen nennen', tone: 'hart' },
          { t: 'Beide an einen Tisch', tone: 'ehrlich' },
        ],
        (k) => {
          decide('x_streik', k, {
            t: 'In Rußheim wollten die Bergleute streiken. Der Vorarbeiter wollte Namen.',
            k: [
              'Du hast für die Arbeiter gesprochen.',
              'Du hast ihm die Namen genannt.',
              'Du hast vermittelt.',
            ][k],
            tone: ['mit', 'hart', 'ehrlich'][k],
            light: k === 0 ? 1 : 0,
            shadow: k === 1 ? 1 : 0,
          });
          if (k === 0)
            return say(['|Grause spuckt aus und geht. Hinter dir klatscht jemand, dann alle.']);
          if (k === 1) {
            game.S.sparks += 80;
            sfx.chest();
            return say([
              '|Grause zahlt in Münzen. Lene sagt nichts. Sie zieht nur die Mütze tiefer. (+80 Funken)',
            ]);
          }
          say(['|Es dauert eine Stunde. Am Ende gibt es einen Tag mehr Lohn und keinen Streik.']);
        },
      ),
  );
}

/* ---------- Elektrizität: wessen Glühfaden? ---------- */
function talkOtt() {
  const c = chosen('x_patent');
  if (c !== undefined)
    return say([
      c === 0
        ? 'Ott|Mein Name auf dem Patent. Edda redet nicht mehr mit mir.'
        : 'Ott|Edda hat ihr Patent. Und ich meine Werkstatt im Keller.',
    ]);
  say(
    [
      'Ott|Der Glühfaden ist meiner. Edda hat ihn mir abgekauft – und dann vergessen, wem er gehört.',
      '|Er zeigt dir ein Heft voller Skizzen. Datiert zwei Jahre vor Eddas Lampen.',
      'Ott|Morgen entscheidet das Amt. Sie werden dich fragen. Du warst in ihrer Werkstatt.',
    ],
    () =>
      ask(
        'Ott',
        'Was sagst du ihnen?',
        [
          { t: 'Die Wahrheit: Es war Ott', tone: 'ehrlich' },
          { t: 'Edda soll es behalten', tone: 'mit' },
        ],
        (k) => {
          decide('x_patent', k, {
            t: 'In Volthafen stritten Edda und Konrad Ott um das Patent für den Glühfaden.',
            k: ['Du hast für Ott ausgesagt.', 'Du hast für Edda ausgesagt.'][k],
            tone: ['ehrlich', 'mit'][k],
            npc: 'edda',
          });
          game.S.flags.x_patent = 1;
          if (k === 0) {
            const it = reward(2);
            return say([
              'Ott|Danke. Nimm das, aus meiner Werkstatt. (' + it.n + ')',
              '|' + it.got + '.',
            ]);
          }
          say(['|Ott klappt das Heft zu. „Natürlich“, sagt er leise.']);
        },
      ),
  );
}

function talkDenkmal() {
  const c = chosen('x_patent');
  consequence(
    'x_patent',
    c === 0 ? 'Heute steht Otts Denkmal in Lumen City.' : 'Ott wurde vergessen.',
  );
  say(
    c === 0
      ? ['|„Konrad Ott, Erfinder des Glühfadens.“ Jemand hat Blumen hingelegt.']
      : [
          '|„Edda Volt, die der Stadt das Licht gab.“ Darunter, klein und fast weggewischt: „und andere“.',
        ],
  );
}

function talkRiese() {
  if (!once('x_riese_got'))
    return say(['Parkgärtner|Der größte Baum der Stadt. Niemand weiß, wie alt er ist.']);
  const it = reward(3);
  consequence('x_seed', 'Aus dem Korn wurde der Riese im Stadtpark.');
  say([
    'Parkgärtner|Zwischen den Wurzeln steckte das hier. Als hätte es jemand für dich dort versteckt.',
    '|Du erhältst: ' + it.got + '.',
  ]);
}

/* ---------- Moderne: Mia will das perfekte Foto ---------- */
function talkMia() {
  const c = chosen('x_mia');
  if (c === 0)
    return say([
      'Mia|Zwei Millionen Leute haben das Foto gesehen. Und plötzlich sehen sie die grauen Straßen.',
    ]);
  if (c === 1) return say(['Mia|Katzenfoto. Lief super. Ist doch auch was.']);
  say(
    [
      'Mia|Ich brauch das Foto, das alle teilen. Etwas, das noch keiner gesehen hat.',
      '|Hinter ihr liegt die graue Straße. Die Leute laufen hindurch, ohne aufzusehen.',
    ],
    () =>
      ask(
        'Mia',
        'Weißt du was?',
        [
          { t: 'Ihr die graue Straße zeigen', tone: 'ehrlich' },
          { t: 'Nichts sagen', tone: 'still' },
        ],
        (k) => {
          decide('x_mia', k, {
            t: 'In Lumen City suchte Mia das perfekte Foto.',
            k: ['Du hast ihr die graue Straße gezeigt.', 'Du hast geschwiegen.'][k],
            tone: ['ehrlich', 'still'][k],
            light: k === 0 ? 1 : 0,
          });
          say([
            k === 0
              ? '|Mia hebt das Handy. Ihr Gesicht wird blass, während sie fotografiert.'
              : '|Mia zuckt mit den Schultern und fotografiert eine Katze.',
          ]);
        },
      ),
  );
}

/* ---------- Zukunft: Floras letzter Samen; die Archivarin ---------- */
function talkFlora() {
  const c = chosen('x_flora');
  if (c === 0)
    return say([
      'Flora|Er keimt. Der erste Baum auf dem Mond. Ich werde ihn nicht mehr groß sehen, aber du vielleicht.',
    ]);
  if (c === 1)
    return say([
      'Flora|Die Kinder haben ihn gegessen. Geröstet. Sie haben gelacht dabei. Auch das zählt.',
    ]);
  const seed = chosen('x_seed') === 0;
  say(
    [
      'Flora|Mein letztes Samenkorn von der Erde. Für das Gewächshaus – oder für die Kinder in Kuppel C. Die Rationen sind knapp.',
      ...(seed ? ['Flora|Merkwürdig. Es glimmt. Als käme es von einem sehr alten Baum.'] : []),
    ],
    () =>
      ask(
        'Flora',
        'Du entscheidest. Ich kann es nicht.',
        [
          { t: 'Ins Gewächshaus', tone: 'ehrlich' },
          { t: 'Den Kindern geben', tone: 'mit' },
        ],
        (k) => {
          decide('x_flora', k, {
            t: 'Auf dem Mond hatte Flora ein letztes Samenkorn von der Erde.',
            k: ['Es kam ins Gewächshaus.', 'Die Kinder bekamen es.'][k],
            tone: ['ehrlich', 'mit'][k],
            light: 1,
          });
          if (k === 1) game.S.pots = Math.min(potMax(), game.S.pots + 1);
          say([
            k === 0
              ? '|Flora drückt das Korn in die Erde. Ihre Hände zittern.'
              : '|Floras Lächeln kommt spät, aber es kommt. Sie gibt dir einen Heiltrank aus ihrem Vorrat.',
          ]);
        },
      ),
  );
}

/** Die Archivarin: was aus Lios Entscheidungen geworden ist (Echo aller Wegkreuzungen). */
export function archiveLines(S = game.S) {
  const ch = (id) => S.story.ch[id];
  const L = [];
  if (ch('x_seed') === 0)
    L.push(
      'Ein Baum, der in der Steinzeit gepflanzt wurde, stand bis zum Großen Grau im Stadtpark.',
    );
  if (ch('x_seed') === 1)
    L.push(
      'Ein Steinzeitkind namens Nuk taucht in Höhlenbildern als Ahnherr eines ganzen Stammes auf.',
    );
  if (ch('x_deser') === 0)
    L.push(
      'Eine Familie von Hafenarbeitern erzählt seit 2000 Jahren von einem Fremden mit leuchtendem Amulett.',
    );
  if (ch('x_deser') === 1)
    L.push('In den Arenalisten von Aurelia steht ein Name mit dem Vermerk „verraten“.');
  if (ch('x_garn') !== undefined)
    L.push(
      ch('x_garn') === 1
        ? 'Kap Weißwind: Ein Lügner wurde entlarvt. Klein, aber es steht da.'
        : 'Kap Weißwind: Ein Seemann starb als Bettler. Daneben: „unschuldig“, später nachgetragen.',
    );
  if (ch('x_streik') === 0)
    L.push('Rußheim: Der erste Streik, der gewonnen wurde. Jemand Fremdes soll gesprochen haben.');
  if (ch('x_streik') === 1)
    L.push('Rußheim: Eine Namensliste. Sieben Familien verloren ihre Arbeit.');
  if (ch('x_patent') !== undefined)
    L.push(
      ch('x_patent') === 0
        ? 'Volthafen: Konrad Ott, Erfinder des Glühfadens.'
        : 'Volthafen: Edda Volt, Patent Nr. 1. Kein anderer Name.',
    );
  if (ch('x_mia') === 0)
    L.push('Ein Foto, das um die Welt ging: eine graue Straße. Danach haben die Leute hingesehen.');
  return L;
}

function talkArchiv() {
  const L = archiveLines();
  if (!L.length)
    return say(['Archivarin|Ich sammle, was von der Erde übrig ist. Viel ist es nicht.']);
  say(
    [
      'Archivarin|Ich sammle, was von der Erde übrig ist. Seltsam: Ein Name kommt in allen Zeiten vor. Ein Fremder mit Amulett.',
      ...L.slice(0, 3).map((t) => 'Archivarin|' + t),
    ],
    () => L.length > 3 && say(L.slice(3).map((t) => 'Archivarin|' + t)),
  );
}

const TALK = {
  x_nuk: talkNuk,
  x_deser: talkDeser,
  x_hain: talkHain,
  x_hark: talkGarn,
  x_pell: talkGarn,
  x_ove: talkGarn,
  x_hafen: talkHafen,
  x_bettler: talkBettler,
  x_enkel: talkEnkel,
  x_lene: talkLene,
  x_grause: talkLene,
  x_ott: talkOtt,
  x_denkmal: talkDenkmal,
  x_riese: talkRiese,
  x_mia: talkMia,
  x_flora: talkFlora,
  x_archiv: talkArchiv,
};

/** Gespräch mit einer Figur der Wegkreuzungen; true, wenn behandelt. */
export function talkCross(n) {
  const f = TALK[n.id];
  if (!f) return false;
  f(n);
  return true;
}

/** Figur der Wegkreuzungen in Welt `w` (für Tests). */
export const crossNpc = (w, id) => (w.npcs || []).find((n) => n.id === id);
