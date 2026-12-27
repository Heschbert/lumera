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
import { TS } from '../core/config.js';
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
    'Gru|Gru stark. Gru trägt Stein. Gru trägt zwei Stein. Dann Gru müde.',
    'Gru|Säbelzahn im Osten. Springt schnell. Du warten, bis er duckt – dann weg!',
    'Gru|Gru fordert dich heraus! Armdrücken! … Morgen. Heute Arm müde.',
  ],
  pi: [
    'Pi|Pi hat Käfer gefangen! Käfer heißt jetzt Käfer.',
    'Pi|Du kommst aus Strudel? Pi will auch in Strudel! Mama sagt nein.',
    'Pi|Pi zählt bis drei: eins, zwei, viele!',
    'Pi|Der Mann in Schwarz redet mit Stein in Hand. Stein antwortet nicht.',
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
        ? '|Du verstehst kein Wort. Ula hat auf die Felswand gezeigt, an der Li malt. Vielleicht helfen die Bilder.'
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
          'Kroh|Fremder hat Feuer im Gesicht. Kroh mag kein Feuer.',
          'Kroh|Kroh jagt allein. Immer allein. Jetzt.',
          'Kroh|Letzter Winter war lang. Nächster Winter … vielleicht kommt nicht.',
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
    '|Kälte. Raureif auf dem Gras, Raureif in deinen Haaren. Du liegst auf dem Rücken und siehst in einen fremden Himmel.',
    '|Das Amulett an deinem Hals ist noch warm. Sonst ist alles kalt. Aldren … Mira …',
    '|Schritte. Eine Frau in Fellen beugt sich über dich, einen Beutel voller Kräuter an der Hüfte. Sie wartet, dass du aufstehst.',
  ]);
}

function talkUla() {
  const S = game.S,
    f = S.flags;
  if (!f.st_ula) {
    return say(
      [
        'Ula|(Sie legt dir ein Fell um die Schultern und zeigt auf sich.) Ula.',
        '|Sie zeigt auf dich und wartet. „Lio“, sagst du.',
        'Ula|Li-o. (Sie lächelt und zeigt auf eine bemalte Felswand im Dorf. Dann auf ihren Mund. Dann auf dich.)',
        '|Du verstehst: Dort kannst du lernen, wie man hier spricht.',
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
      ? 'Ula|Kroh hat Sohn verloren. Letzter Winter. Seitdem Kroh redet mit Mann in Schwarz. Hilf Kroh. Wenn du kannst.'
      : f.kroh_dead
        ? 'Ula|Wir haben Kroh neben seinen Sohn gelegt. Ula sagt nichts gegen dich. Ula ist nur müde.'
        : pick('ula', [
            'Ula|Kräuter wachsen nur, wo Licht ist. Merk dir das, Li-o.',
            'Ula|Du schläfst unruhig. Du rufst Namen. Mira. Wer ist Mira?',
            'Ula|Dein Stein am Hals ist warm. Ula hat so einen Stein nie gesehen.',
          ]);
  say([line, '|Ula versorgt deine Wunden. Dein Leben ist wieder voll. Gespeichert.']);
}

/** Bilderrätsel an der Felswand: Lio lernt die Zeichen des Stammes. */
const SIGNS = [
  {
    tx: 'Li zeigt auf ein Bild: eine rote Flamme. Sie hält die Hand darüber und zieht sie schnell weg. „Feu-ra!“',
    opts: ['Feuer – heiß', 'Wasser – nass', 'Sonne – hell'],
    ok: 0,
  },
  {
    tx: 'Ein großes Tier mit Hörnern, um es herum viele kleine Gestalten mit Speeren. Li hebt den Arm wie zum Wurf. „Ugh-ugh!“',
    opts: ['Tanz – Feier', 'Jagd – alle zusammen', 'Schlaf – Nacht'],
    ok: 1,
  },
  {
    tx: 'Ganz neu an der Wand: eine Gestalt in Schwarz. Um sie herum ist der Fels grau abgekratzt. Li flüstert: „Kra. Kra-tuk.“',
    opts: ['Freund – gut', 'Häuptling – stark', 'Gefahr – böse'],
    ok: 2,
  },
];

function signPuzzle(i = 0) {
  const S = game.S;
  if (i >= SIGNS.length) {
    S.flags.st_lang = 1;
    store();
    sfx.secret();
    return say([
      '|Li klatscht in die Hände. Mit jedem Bild ergeben die Laute mehr Sinn.',
      'Li|Du lernst schnell, Li-o! Jetzt du verstehst. Mehr oder weniger.',
      'Li|Geh zu Bruk. Bruk ist Häuptling. Bruk redet viel. Jetzt du hörst ihn.',
    ]);
  }
  const q = SIGNS[i];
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
      'Bruk|UGH! Fremder versteht jetzt? Gut! Du siehst aus wie Bruks Enkel. Nur sauberer.',
      'Bruk|Unser Feuer ist aus. Letzter Winter hat zwei Kinder geholt. Ein Mann in Schwarz sagt: Feuer lockt großen Hunger. Manche glauben ihm.',
      'Bruk|Bruk glaubt nicht. Für Feuer braucht man drei Dinge: Feuerstein, Zunder, trockenes Holz.',
      'Bruk|Feuerstein im Urwald im Westen. Zunder in Steppe im Osten, bei großen Katzen. Holz in Felsloch im Südwesten – Felsbrocken davor.',
    ]);
  }
  if (!f.st_fire) {
    const n = flints(S);
    if (n >= 3)
      return say([
        'Bruk|Alles da! Du bist guter Sammler.',
        'Bruk|Jetzt: An den Feuerplatz, A drücken, und reiben, reiben, reiben! Schnell, bevor Glut kalt wird!',
      ]);
    return say([
      'Bruk|' +
        pick('bruk_flint', [
          `Du hast ${n} von drei Dingen. Bruk kann zählen. Bis drei.`,
          'Im Urwald im Westen: ein Kreis aus Büschen. Mitte von Kreis: Feuerstein. Nimm Schwert.',
          'In Steppe im Osten: Felsnase. Oben Zunder. Aber Säbelzähne! Warten, bis Katze springt, dann ausweichen.',
          'Im Südwesten: Felsloch mit trockenem Holz. Felsbrocken davor. Du hast Krach-Kugeln?',
        ]),
    ]);
  }
  if (!f.st_sab && !S.done.mammoth) return sabotage();
  if (!S.done.mammoth)
    return say([
      'Bruk|Kroh ist in Bärenhöhle, hinter Palisade im Norden. Bring ihn zurück.',
      'Bruk|Oder … bring Feuer zurück. Bruk weiß nicht, was er mehr will.',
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
      ? [
          'Bruk|Kroh ist tot. Bruk sagt nichts gegen dich. Aber Bruk sagt auch nichts dafür.',
          'Bruk|Feuer brennt. Das ist, was zählt. Sagt Bruk sich.',
        ]
      : [
          'Bruk|Kroh lebt. Kroh sitzt am Feuer und weint. Bruk wusste nicht, dass Jäger weinen können.',
          'Bruk|Kroh sagt, er hütet jetzt Feuer. Tag und Nacht. Bruk glaubt ihm.',
        ];
    return say(
      [
        'Bruk|UUUGH! Das Urfeuer brennt wieder!',
        ...kroh,
        'Bruk|Hier: 50 Funken und ein Lichtsplitter. Lag in der Bärenhöhle. Frag nicht.',
        'Bruk|Der Strudel im Süden flackert. Vielleicht ruft dich nächste Zeit. Geh, wenn du bereit bist, Li-o.',
      ],
      () => {
        // Hinweis auf Mira: das Kind mit dem Stern (Story S4)
        showMemory('star');
        // Li ist oben an der Felswand: Der Blick geht zu ihr
        const li = game.world.npcs.find((n) => n.id === 'li');
        if (li) game.camFocus = { x: li.x * TS, y: li.y * TS };
        say(
          [
            '|Li malt an der Felswand. Den Mann in Schwarz, so wie Kroh ihn beschrieben hat. Und daneben ein Kind mit einem Stern.',
            'Li|Kroh sagt: Mann in Schwarz sucht Kind. Mann in Schwarz weint, wenn er denkt, keiner sieht.',
          ],
          () => {
            game.memFx = null;
            say([
              '|Das erste Feuer ist gerettet. Der Zeitstrudel führt dich weiter in die Antike. Von dort kommst du jederzeit nach Hause, zu Mira.',
            ]);
          },
        );
      },
    );
  }
  say([
    'Bruk|' +
      pick('bruk_end', [
        'Bruk erzählt jetzt jeden Abend von dir. Geschichte wird jedes Mal länger. Bär jedes Mal größer.',
        'Du kommst aus Zukunft? Sag: Gibt es dort Mammuts? Nein? Arme Zukunft.',
        'Feuer brennt Tag und Nacht. Bruk passt auf. Bruk schläft nur ein bisschen.',
        'Feuer macht Licht. Licht macht Mut. Das weiß Bruk jetzt. Wegen dir.',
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
          '|Mitten in der Nacht weckt dich die Kälte. Das Feuer ist aus. Ula hebt nassen Schnee aus der Asche: „Nicht Wind. Hand.“',
          '|Im Raureif führen Spuren nach Norden. Große Füße, ein nachgeschleifter Speer. Gru knurrt: „Kroh-Speer. Kroh-Füße.“',
          'Ula|Kroh hat Sohn verloren. Seitdem Kroh redet mit Mann in Schwarz. Pi hat schwarzen Stein in Krohs Hand gesehen. Kalt.',
          'Bruk|Palisade offen. Kroh in Bärenhöhle. Fremder, du hast Feuer gemacht. Du holst Feuer zurück.',
        ],
        () => {
          S.flags.st_sab = 1;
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
        '|Der Schattenbär bricht zusammen. Sein Pelz zerfällt zu grauem Staub.',
        '|Darunter liegt ein Mann. Kroh. In seiner Brust pocht ein schwarzer Kern, kalt wie Eis.',
        'Kroh|Sohn … war kalt. So kalt. Mann in Schwarz sagt: Kein Feuer, kein Winter mehr. Nie mehr.',
        'Kroh|Er lügt. Kroh weiß. Aber Kroh wollte … glauben.',
      ],
      () =>
        ask(
          '',
          'Der Kern pocht. Du kannst ihn zerschlagen – oder versuchen, ihn mit dem Licht des Amuletts herauszuziehen.',
          [
            { t: 'Den Kern zerschlagen', tone: 'hart' },
            { t: 'Den Kern mit Licht herausziehen', tone: 'mit' },
          ],
          (k) => {
            S.flags.st_kroh = 1;
            choose('st_kroh', k, {
              t: 'Kroh, der Jäger, trug einen Schattenkern. Sein Sohn war im Winter erfroren.',
              k:
                k === 0
                  ? 'Du hast den Kern zerschlagen.'
                  : 'Du hast den Kern mit Licht herausgezogen.',
              tone: k === 0 ? 'hart' : 'mit',
              shadow: k === 0 ? 2 : 0,
              light: k === 1 ? 2 : 0,
              npc: 'kroh',
            });
            if (k === 0) {
              S.flags.kroh_dead = 1;
              consequence(
                'st_kroh',
                'Kroh ist tot. Ein Splitter des Kerns steckt seitdem in deiner Klinge – kalt und scharf.',
              );
            } else {
              S.flags.kroh_saved = S.flags.st_drain = 1;
              consequence(
                'st_kroh',
                'Kroh lebt und hütet das Urfeuer. Bis es wieder brannte, fehlte dir ein Viertel deiner Kraft.',
              );
            }
            refreshStats(S);
            store();
            act('kroh', k === 0 ? { core: 0, alpha: 0.6 } : { core: 0, pose: 'kneel' });
            say(
              k === 0
                ? [
                    '|Du schlägst zu. Der Kern zerspringt mit einem Laut wie brechendes Eis.',
                    '|Kroh atmet einmal aus. Dann nicht mehr.',
                    '|Ein Splitter des Kerns bleibt an deiner Klinge haften. Er ist kalt – und er macht sie schärfer.',
                  ]
                : [
                    '|Du legst die Hand auf den Kern. Das Amulett glüht. Kälte kriecht deinen Arm hinauf, bis in dein Herz.',
                    '|Der Kern löst sich und zerfällt. Kroh hustet. Er lebt.',
                    '|Du fühlst dich schwächer. Ein Viertel deiner Kraft ist fort – bis das Urfeuer wieder brennt.',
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
      'Kroh|Kroh hütet Feuer. Tag und Nacht. Kroh schläft nicht viel. Kroh will nicht träumen.',
      'Kroh|Mann in Schwarz hatte traurige Augen. Kroh hat sie erkannt. Waren wie Krohs Augen.',
      'Kroh|Kroh ritzt Zeichen in Fels. Für Kinder von Kindern. Damit sie wissen: Feuer ist gut.',
      'Kroh|Du hast Kroh nicht zerschlagen. Kroh vergisst das nicht. Nie.',
    ]),
  ]);
}

/** Ma: Tauschhandel – Funken gegen Beeren, Feuertöpfe und Knochenpfeile. */
function talkMa() {
  const S = game.S,
    opts = [],
    acts = [];
  const trade = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Ma|Zu wenig glitzernde Steinchen. Ma tauscht nicht für Lächeln.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('ma_thx', ['Ma|Guter Tausch! Ma ist zufrieden.', 'Ma|Ugh! Ma hat wieder gewonnen.']),
    ]);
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
  acts.push(() => say(['Ma|Dann eben nicht. Ma hat Zeit. Viel Zeit. Es gibt noch keine Uhren.']));
  ask(
    'Ma',
    pick('ma_hi', [
      `Ma tauscht! Du hast ${S.sparks} glitzernde Steinchen. Was willst du?`,
      `Tauschen, tauschen! ${S.sparks} Steinchen hast du. Ma sieht alles.`,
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
  if (S.flags.st_fire && !fireBurns(S))
    return say(['|Nasse Asche. Jemand hat Schnee auf das Feuer geworfen.']);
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
      '|Ein Funke springt über – das Holz fängt Feuer! Flammen schlagen hoch.',
      'Bruk|FEUER! UUUGH! Du hast Feuer gemacht! Stamm ist gerettet!',
      'Bruk|Heute Nacht alle schlafen am Feuer. Warm! Zum ersten Mal seit langem.',
      '|Nur einer bleibt im Dunkeln stehen und sieht in die Flammen: Kroh, der Jäger.',
      'Bruk|Morgen Bruk öffnet Palisade im Norden. Jäger brauchen Weg. Jetzt schlaf, Fremder.',
    ],
    () => {
      // sie bleiben am Feuer, aber ruhig
      for (const n of game.world.npcs) if (n.hop) n.hop = 0;
    },
  );
}
