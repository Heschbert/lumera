/**
 * Steinzeit: Gespräche im Ur-Dorf, der Tauschhandel bei Ma und das Feuer am
 * Feuerplatz. Die Menschen hier sind die Vorfahren der Leute aus Lumera –
 * gleiche Gesichter, einfachere Sätze.
 */
import { playScene, sfx } from '../audio/audio.js';
import { beat, glide } from './beat.js';
import { bossStage } from './stage.js';
import { store } from '../core/save.js';
import { choose, chosen, consequence, price } from './choices.js';
import { diaryPage } from './diary.js';
import { payPrice, showMemory } from './memory.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { STONE_GATE } from '../world/stone.js';
import { fireBurns } from '../world/epochs.js';
import { transition } from './flow.js';
import { G } from '../world/tiles.js';
import { pick } from './house.js';
import { gossip } from './gossip.js';
import { heal, refreshStats, stat } from './progress.js';
import { flints } from './quests.js';
import { joinCompanion } from './companions.js';

const LINES = {
  gru: [
    'Gru|Ich bin der Stärkste hier! Ich kann zwei Steine tragen. Danach muss ich schlafen.',
    'Gru|Pass im Osten auf die Säbelzahnkatzen auf. Wenn sie sich ducken, springen sie gleich. Dann weich aus!',
    'Gru|Komm, wir machen Armdrücken! … Morgen. Heute ist mein Arm müde.',
  ],
  pi: [
    'Pi|Ich habe einen Käfer gefangen! Er heißt Käfer.',
    'Pi|Du kommst aus dem Wirbel? Ich will auch da rein! Mama sagt nein.',
    'Pi|Ich kann bis drei zählen: eins, zwei, viele!',
    'Pi|Der Mann in Schwarz hat Kroh einen schwarzen Stein geschenkt. Seitdem ist Kroh so komisch.',
  ],
  brick: [
    'Brick|Lass mich raten: Du bist auch nur kurz an diesem Strudel vorbeigelaufen.',
    'Brick|Kein Netz. Kein Strom. Kein Kaffee. Und der Typ da nennt meine Sonnenbrille „Dunkelauge“.',
    'Brick|Ich hab versucht, hier eine Gästeliste einzuführen. Die schreiben alles auf Steine. Dauert.',
    'Brick|Der Häuptling will mich als Wächter für die Palisade. Ich hab gesagt: Nur mit Headset.',
    'Brick|Der Strudel bringt dich zurück. Mich nimmt er nicht mit. Ich bin wohl … zu modern.',
  ],
};

/** Unverständliche Sätze, solange Lio die Zeichen des Stammes nicht kennt. */
const GARBLE = {
  bruk: 'Bruk|Hrrak! Tu-ma feu-ra? Ugh na kra! KRA!',
  ma: 'Ma|Mi-mi tak? Bo-bo. (Sie hält dir eine Beere hin und dann die offene Hand.)',
  hada: 'Hada|Tok. Tok-tok. (Er schlägt zwei Steine aneinander und sieht dich erwartungsvoll an.)',
  gru: 'Gru|GRU! (Er klopft sich auf die Brust.) Gru-gru!',
  pi: 'Pi|Ka-ka-ka! (Pi zeigt auf dein Schwert und lacht.)',
  kroh: 'Kroh|… (Er sieht dich lange an. Dann spuckt er in den Schnee.)',
};

const langOk = (f) => f.st_lang || f.st_met;

/** Gespräche der Steinzeit. Liefert true, wenn hier geantwortet wurde. */
export function talkStone(n) {
  const S = game.S,
    f = S.flags;
  if (n.id === 'fennpup') return (talkFenn(), true);
  if (n.id === 'ula0' || n.id === 'ula') return (talkUla(), true);
  if (n.id === 'krohw') return (talkKrohGuard(), true);
  if (n.id === 'li' && !langOk(f)) return (signPuzzle(), true);
  if (!langOk(f) && GARBLE[n.id]) {
    say([
      GARBLE[n.id],
      f.st_ula
        ? '|Du verstehst kein Wort. Geh zu Li an die Felswand mit den Bildern. Dort kannst du die Sprache lernen.'
        : '|Du verstehst kein Wort.',
    ]);
    return true;
  }
  // Kurz nach der Nacht: Brick macht keine Witze
  if (n.id === 'brick' && !langOk(f))
    return (
      say([
        'Brick|… Du siehst aus, als hättest du gerade jemanden verloren.',
        'Brick|Setz dich. Ich sag nichts. Kann ich auch.',
      ]),
      true
    );
  if (n.id === 'kroh')
    return (
      say([
        pick('kroh', [
          'Kroh|Lass mich in Ruhe. Ich mag kein Feuer.',
          'Kroh|Früher ist mein Sohn mit mir jagen gegangen. Jetzt gehe ich allein.',
          'Kroh|Letzten Winter ist mein Sohn erfroren. Das Feuer hat ihm nicht geholfen.',
        ]),
      ]),
      true
    );
  if (n.id === 'bruk') return (talkBruk(), true);
  if (n.id === 'ma') return (talkMa(), true);
  if (LINES[n.id]) {
    return gossip(n.id, LINES[n.id]);
  }
  return false;
}

/** Lio kommt durch den Riss in der Steinzeit an (nach der Nacht der Leere). */
export function stoneArrive() {
  if (game.S.flags.st_ula) return;
  say([
    '|Es ist eiskalt. Das Amulett hat dich in die Steinzeit gebracht.',
    '|Hier haben die Menschen ihr allererstes Feuer. Aber es ist aus. Morrhan war schon da.',
    '|Eine Frau in Fellen kommt zu dir.',
  ]);
}

function talkUla() {
  const S = game.S,
    f = S.flags;
  if (!f.st_ula) {
    return say(
      [
        'Ula|(Sie zeigt auf sich.) Ula.',
        '|„Lio“, sagst du. Mehr versteht ihr voneinander nicht.',
        '|Sie zeigt auf eine Felswand mit Bildern im Dorf. Dort kannst du ihre Sprache lernen.',
      ],
      () => {
        // erst danach geht sie ins Dorf vor (sonst verschwindet sie mitten im Satz)
        f.st_ula = 1;
        store();
      },
    );
  }
  S.hp = S.max;
  store();
  sfx.heart();
  const line = !langOk(f)
    ? 'Ula|(Sie zeigt wieder auf die Felswand bei Li und nickt dir aufmunternd zu.)'
    : f.st_sab && !S.done.mammoth
      ? 'Ula|Kroh ist kein böser Mensch. Er ist nur traurig, weil sein Sohn tot ist. Hilf ihm, wenn du kannst.'
      : f.kroh_dead
        ? 'Ula|Wir haben Kroh neben seinem Sohn begraben. Ich bin dir nicht böse. Ich bin nur traurig.'
        : pick('ula', [
            'Ula|Komm zu mir, wenn du verletzt bist. Ich mache dich gesund.',
            'Ula|Du rufst im Schlaf nach Mira. Ist das deine Schwester? Du findest bestimmt einen Weg, ihr zu helfen.',
            'Ula|Dein Amulett ist ganz warm. So etwas habe ich noch nie gesehen.',
          ]);
  say([line, '|Ula versorgt deine Wunden. Dein Leben ist wieder voll. Gespeichert.']);
}

/** Bilderrätsel an der Felswand: Lio lernt die Zeichen des Stammes. `pic`: Bild in render/memory.js. */
const SIGNS = [
  {
    pic: 'fire',
    tx: 'Li fasst das Bild an und zieht schnell die Hand weg. „Aua!“ Was bedeutet das?',
    opts: ['Feuer', 'Wasser', 'Schlafen'],
    ok: 0,
  },
  {
    pic: 'hunt',
    tx: 'Li wirft einen unsichtbaren Speer. Was bedeutet das?',
    opts: ['Tanzen', 'Jagen', 'Schlafen'],
    ok: 1,
  },
  {
    pic: 'black',
    tx: 'Li zeigt auf den schwarzen Mann und zittert vor Angst. Was bedeutet das?',
    opts: ['Freund', 'Häuptling', 'Gefahr'],
    ok: 2,
  },
];

function signPuzzle(i = 0) {
  const S = game.S;
  if (i >= SIGNS.length) {
    game.memFx = null;
    S.flags.st_lang = 1;
    store();
    sfx.secret();
    return say([
      '|Jetzt verstehst du die Sprache des Stammes.',
      'Li|Du lernst schnell! Geh zu Bruk an den Feuerplatz. Er ist unser Häuptling.',
    ]);
  }
  const q = SIGNS[i];
  if (game.memFx?.k !== q.pic) showMemory(q.pic, false, true);
  ask('Li', q.tx, q.opts, (k) => {
    if (k === q.ok) {
      sfx.pick();
      signPuzzle(i + 1);
    } else say(['|Li schüttelt den Kopf und zeigt noch einmal auf das Bild.'], () => signPuzzle(i));
  });
}

function talkBruk() {
  const S = game.S,
    f = S.flags;
  if (!f.st_met) {
    f.st_met = 1;
    store();
    return say([
      'Bruk|UGH! Du verstehst mich? Gut! Ich bin Bruk, der Häuptling.',
      'Bruk|Unser Feuer ist aus. Letzten Winter sind zwei Kinder erfroren.',
      'Bruk|Ein Mann in Schwarz war hier, Morrhan. Er sagt, Feuer ist böse. Viele glauben ihm. Ich nicht.',
      'Bruk|Hilf uns, ein neues zu machen! Wir brauchen drei Dinge: Feuerstein, Zunder und trockenes Holz.',
      'Bruk|Der Feuerstein liegt im Westen, der Zunder im Osten bei der großen Katze, das Holz im Südwesten hinter Felsen.',
    ]);
  }
  if (!f.st_fire) {
    const n = flints(S);
    if (n >= 3)
      return say([
        'Bruk|Du hast alles! Geh an den Feuerplatz und drück A. Dann reib, so schnell du kannst!',
      ]);
    return say([
      'Bruk|' +
        pick('bruk_flint', [
          `Du hast ${n} von drei Dingen. Dann können wir Feuer machen.`,
          'Der Feuerstein liegt im Wald im Westen, in einem Kreis aus Büschen. Schlag sie mit dem Schwert weg.',
          'Der Zunder liegt im Osten bei der großen Katze. Sie schläft. Sei ganz leise.',
          'Das Holz liegt im Südwesten. Felsen versperren den Weg. Spreng sie mit einer Bombe.',
        ]),
    ]);
  }
  if (!f.st_sab && !S.done.mammoth) return sabotage();
  if (!S.done.mammoth)
    return say([
      'Bruk|Kroh ist mit unserer Glut in die Bärenhöhle gelaufen, durch das Tor im Norden. Hol sie zurück!',
    ]);
  if (!f.st_end) {
    f.st_end = 1;
    S.sparks = Math.min(9999, S.sparks + 50);
    S.shards += 1;
    refreshStats(S);
    S.hp = S.max;
    sfx.secret();
    store();
    const kroh = f.kroh_dead
      ? ['Bruk|Um Kroh trauern wir. Aber ohne dich wären wir alle erfroren.']
      : ['Bruk|Und Kroh lebt! Er passt jetzt selbst auf das Feuer auf, Tag und Nacht.'];
    return say(
      [
        'Bruk|Unser Feuer brennt wieder! Danke, Lio!',
        ...kroh,
        'Bruk|Nimm das: 50 Funken und einen Lichtsplitter.',
        'Bruk|Morrhan ist im Wirbel im Süden verschwunden. Geh ihm nach!',
      ],
      () => {
        say(['|Der Wirbel bringt dich zum nächsten Feuer, oder nach Hause zu Mira.']);
      },
    );
  }
  say([
    'Bruk|' +
      pick('bruk_end', [
        'Ich erzähle jetzt jeden Abend von dir. Und der Bär wird jedes Mal größer.',
        'Du kommst aus der Zukunft? Gibt es da Mammuts? Nein? Schade.',
        'Das Feuer brennt Tag und Nacht. Dafür sorgen wir jetzt.',
        'Morrhan ist durch den Wirbel im Süden verschwunden. Halt ihn auf, Lio!',
      ]),
  ]);
}

/** Nachts geht das Feuer aus: Spuren führen zu Kroh und in die Bärenhöhle. */
function sabotage() {
  const S = game.S;
  transition(() => {
    game.night = 1;
    playScene('dread');
    beat(0.8, () =>
      say(
        [
          '|Du wachst auf, weil dir kalt ist. Jemand hat die Glut gestohlen und Schnee auf das Feuer geworfen. Fußspuren führen nach Norden.',
          'Ula|Das war Kroh. Sein Sohn ist letzten Winter erfroren. Seitdem hört er auf Morrhan.',
          'Ula|Nimm diese Fackel. Sie brennt nicht lange, aber sie hält die Wölfe fern. Hol unser Feuer zurück!',
        ],
        () => {
          S.flags.st_sab = 1;
          S.items.fire = true;
          S.sel = 'fire';
          store();
          transition(() => {
            game.night = 0;
            playScene(null);
            tribeToFire(true);
          }, 1);
        },
      ),
    );
  }, 1);
}

/** Nach dem Schattenbären: Kroh liegt im Staub, Lio entscheidet über den Kern. */
export function krohScene(done) {
  const S = game.S;
  bossStage([{ id: 'kroh', x: 1, y: 0.2, pose: 'lie', core: 1 }], (act) => {
    say(
      [
        '|Der Schattenbär zerfällt zu Staub. Darunter liegt ein Mensch: Kroh!',
        '|In seiner Brust steckt ein schwarzer Stein, ein Schattenkern. Den hat ihm Morrhan gegeben.',
        'Kroh|Morrhan hat gesagt, er bringt mir meinen Sohn zurück, wenn ich das Feuer lösche.',
        'Kroh|Er hat gelogen. Mein Sohn kommt nicht zurück.',
      ],
      () =>
        ask(
          '',
          'Der schwarze Stein bringt Kroh um. Was tust du?',
          [
            { t: 'Stein zerschlagen: Kroh stirbt, du wirst stärker', tone: 'hart' },
            { t: 'Stein herausziehen: Kroh lebt, das kostet dich Kraft', tone: 'mit' },
          ],
          (k) => {
            S.flags.st_kroh = 1;
            choose('st_kroh', k, {
              t: 'Kroh hat das Feuer gestohlen, weil Morrhan ihm seinen toten Sohn versprochen hat.',
              k:
                k === 0
                  ? 'Du hast den schwarzen Stein zerschlagen.'
                  : 'Du hast den schwarzen Stein herausgezogen.',
              tone: k === 0 ? 'hart' : 'mit',
              shadow: k === 0 ? 2 : 0,
              light: k === 1 ? 2 : 0,
              npc: 'kroh',
            });
            if (k === 0) {
              S.flags.kroh_dead = 1;
              consequence(
                'st_kroh',
                'Kroh ist tot. Ein Splitter des Steins steckt in deiner Klinge und macht sie stärker.',
              );
            } else {
              S.flags.kroh_saved = S.flags.st_drain = 1;
              consequence('st_kroh', 'Kroh lebt und passt auf das Feuer auf.');
            }
            refreshStats(S);
            store();
            act('kroh', k === 0 ? { core: 0, alpha: 0.6 } : { core: 0, pose: 'kneel' });
            say(
              k === 0
                ? [
                    '|Du zerschlägst den Stein. Kroh stirbt.',
                    '|Ein Splitter bleibt in deiner Klinge stecken. Sie ist jetzt stärker.',
                  ]
                : [
                    '|Dein Amulett zieht den Stein heraus. Kroh lebt!',
                    '|Dir fehlt jetzt Kraft. Sie kommt zurück, sobald das Feuer im Dorf wieder brennt.',
                  ],
              () => (k === 0 ? diaryPage(1, done) : payPrice('kroh', () => diaryPage(1, done))),
            );
          },
        ),
    );
  });
}

/** Kroh als Wächter am Urfeuer (wenn Lio ihn gerettet hat). */
function talkKrohGuard() {
  say([
    pick('krohw', [
      'Kroh|Ich passe auf das Feuer auf. Es geht nie wieder aus.',
      'Kroh|Morrhan sah selbst traurig aus. Ich glaube, er hat auch jemanden verloren.',
      'Kroh|Ich ritze Zeichen in den Fels, für unsere Kinder und Enkel. Damit sie wissen: Feuer ist gut.',
      'Kroh|Du hast mir das Leben gerettet. Das vergesse ich dir nie.',
    ]),
  ]);
}

/** Ma: Tauschhandel – Funken gegen Beeren, Feuertöpfe und Knochenpfeile. */
function talkMa() {
  const S = game.S,
    opts = [],
    acts = [];
  const trade = (c, fn) => () => {
    if (S.sparks < price(c)) return say(['Ma|Du hast zu wenig Funken.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([pick('ma_thx', ['Ma|Guter Tausch!', 'Ma|Danke! Komm bald wieder.'])]);
  };
  opts.push('Beeren (heilt viel) – 5');
  acts.push(trade(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Feuertöpfe – 15');
    acts.push(trade(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Knochenpfeile – 15');
    acts.push(trade(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nichts');
  acts.push(() => say(['Ma|Dann eben nicht. Ich habe Zeit. Es gibt ja noch keine Uhren.']));
  ask(
    'Ma',
    pick('ma_hi', [
      `Willst du tauschen? Du hast ${S.sparks} Funken.`,
      `Such dir was aus! Du hast ${S.sparks} Funken.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Der Welpe in der Schlingfalle – wird Doggo. */
function talkFenn() {
  const back = chosen('st_fenn') === 1;
  ask(
    '',
    back
      ? 'Der Welpe hängt noch immer in der Schlinge. Er knurrt nicht mehr. Er hebt nur kurz den Kopf.'
      : 'Ein Welpe, halb Wolf, halb etwas anderes, hängt mit der Pfote in einer Schlingfalle. Er knurrt, aber er zittert mehr, als er knurrt.',
    [
      { t: 'Falle vorsichtig öffnen', tone: 'mit' },
      { t: 'Weitergehen', tone: 'hart' },
    ],
    (k) => {
      const first = choose('st_fenn', k, {
        t: 'Ein Welpe hing in einer Schlingfalle.',
        k: k === 0 ? 'Du hast die Falle geöffnet.' : 'Du bist weitergegangen.',
        tone: k === 0 ? 'mit' : 'hart',
        light: k === 0 ? 1 : 0,
        shadow: k === 0 ? 0 : 1,
      });
      if (k !== 0) {
        if (first) consequence('st_fenn', 'Der Welpe blieb allein in der Falle zurück.');
        store();
        return say(['Der Welpe sieht dir nach. Er knurrt nicht mehr. Er winselt.']);
      }
      consequence(
        'st_fenn',
        first
          ? 'Doggo folgt dir seitdem. Er hat dir den Biss nie übel genommen, du ihm auch nicht.'
          : 'Du bist umgekehrt. Doggo hat es dir nicht nachgetragen, aber er weiß es noch.',
      );
      joinCompanion('doggo');
      store();
      sfx.secret();
      say([
        'Du lockerst die Schlinge. Der Welpe beißt dich in den Finger, nicht fest. Dann leckt er die Stelle.',
        'Er humpelt ein paar Schritte, bleibt stehen und schaut, ob du mitkommst.',
        'Er braucht einen Namen. „Doggo“, sagst du. Er niest. Das gilt als Ja.',
        'Doggo begleitet dich jetzt. Er setzt sich, wenn du stehen bleibst, und bellt, wenn Gefahr kommt. Mit A neben ihm streichelst du ihn.',
      ]);
    },
  );
}

/** A am Feuerplatz. */
export function stoneFire() {
  const S = game.S;
  if (S.flags.st_fire && !fireBurns(S)) return say(['|Nasse Asche. Kroh hat die Glut gestohlen.']);
  if (S.flags.st_fire)
    return say([
      pick('fire_lit', [
        '|Das Feuer prasselt warm. Ein paar Kinder rösten Wurzeln daran.',
        '|Du wärmst dir die Hände. Irgendwer hat eine Nuss ins Feuer geworfen. PLOPP.',
      ]),
    ]);
  if (!S.flags.st_met) return say(['|Ein kalter Feuerplatz. Nur Asche und ein paar Stöcke.']);
  const n = flints(S);
  if (n < 3)
    return say([`|Ohne Feuerstein, Zunder und Trockenholz wird das nichts. Du hast ${n} von 3.`]);
  openMinigame('fire', fireLit);
}

/** Das Feuer brennt: Palisade öffnen, Stamm jubelt. */
function fireLit() {
  const S = game.S;
  S.flags.st_fire = 1;
  for (const [x, y] of STONE_GATE) setTile(game.over, x, y, G);
  sfx.flame();
  game.shake = 0.3;
  store();
  game.fireAt = game.tm;
  tribeToFire();
  // Erst sehen, dann lesen: Die Flammen schlagen hoch, der Stamm kommt gelaufen
  beat(1.8, fireTalk);
}

/** Wer ans Urfeuer läuft und wohin (Felder neben der Feuermitte); Kroh bleibt im Dunkeln stehen. */
const AT_FIRE = {
  ma: [-3.4, -1.7],
  li: [-1.2, -2.7],
  hada: [1.6, -2.5],
  pi: [3.1, -0.8],
  gru: [-3.3, 2.1],
};

/** Der Stamm läuft zum Feuer und hüpft vor Freude; `home` bringt alle zurück an ihren Platz. */
function tribeToFire(home) {
  const w = game.world,
    fl = w.lm?.find((l) => l.k === 'firepit');
  if (!fl) return;
  for (const n of w.npcs) {
    const at = AT_FIRE[n.id];
    if (home) {
      if (n.fireHome) [n.x, n.y] = n.fireHome;
      delete n.fireHome;
      if (at || n.id === 'bruk') delete n.hop;
    } else if (at) {
      n.fireHome = [n.x, n.y];
      n.hop = 0.8;
      glide(n, fl.x + 1 + at[0], fl.y + 1.3 + at[1], 1.7);
    } else if (n.id === 'bruk') n.hop = 0.8;
  }
}

function fireTalk() {
  say(
    [
      'Bruk|FEUER! Du hast es geschafft! Heute Nacht friert keiner!',
      '|Nur einer freut sich nicht: Kroh, der Jäger. Er steht allein im Dunkeln.',
      'Bruk|Schlaf jetzt, Lio. Morgen feiern wir.',
    ],
    () => {
      // sie bleiben am Feuer, aber ruhig
      for (const n of game.world.npcs) if (n.hop) n.hop = 0;
    },
  );
}
