/** Gespräche mit den Bewohnern von Lumera. */
import { decemberLine, talkCat } from './secrets.js';
import { buyUpgrade, nextUpgrade, stat } from './progress.js';
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { buy } from './items.js';
import { ask, say } from '../ui/dialog.js';
import { talkStory, talkVillageExtra, ysoldeHint } from './story.js';

export function talk(n) {
  const f = game.S.flags,
    fl = game.S.flames;
  if (n.id === 'cat') return talkCat(n);
  if (n.id === 'bushspirit') return say(['Buschgeist|Schnipp-schnapp!']);
  const xmas = n.id === 'ysolde' && game.S.items.sword && decemberLine();
  if (xmas) return say([xmas]);
  if (talkStory(n) || talkVillageExtra(n)) return;
  if (n.id === 'ysolde') {
    if (!game.S.items.sword) {
      say(
        [
          'Ysolde|Lio! Endlich bist du wach. Siehst du es? Der Leuchtturm ist erloschen – das letzte Licht von Lumera.',
          'Ysolde|Der Verlöscher hat die drei Leuchtfeuer geraubt und in den alten Heiligtümern versiegelt. Ohne sie verblasst die Welt.',
          'Ysolde|Ich bin zu alt für diese Reise. Aber du trägst die Glut in dir, das spüre ich schon lange.',
          'Ysolde|Nimm diese Klinge. Sie wurde in der Glut des ersten Feuers geschmiedet.',
        ],
        () => {
          game.S.items.sword = true;
          game.P.hold = { it: 'sword', t: 1.4 };
          sfx.chest();
          say(
            [
              '|Du erhältst: die Glutklinge!',
              '|Drücke A, um zuzuschlagen – mehrmals schnell hintereinander für eine Kombo. Halte A gedrückt und lass los für einen Rundumschlag.',
              '|Mit „Rolle“ weichst du blitzschnell aus und bist dabei unverwundbar. Mit A sprichst du auch mit Leuten und öffnest Truhen.',
              'Ysolde|Die Moosflamme ruht im Moostempel, tief im Moosforst im Nordwesten. Folge dem Pfad hinter dem Dorf.',
              'Ysolde|Und Lio… komm zurück, wenn du verletzt bist. Bei mir kannst du dich ausruhen.',
            ],
            () => store(),
          );
        },
      );
      return;
    }
    game.S.hp = game.S.max;
    store();
    sfx.heart();
    const h =
      ysoldeHint() ||
      [
        'Der Moosforst liegt im Nordwesten. Pass auf dich auf.',
        'Ich spüre die Moosflamme! Sieh nur, das Grün kehrt zurück. Brann weiß sicher, wohin es als Nächstes geht.',
        'Zwei Flammen brennen wieder. Die Gezeitenflamme soll in einem Schrein inmitten eines Sees im Nordosten ruhen.',
        'Alle drei Flammen… Der Aschenturm im Norden wartet. Ich glaube an dich, Lio.',
      ][Math.min(fl, 3)];
    say(['Ysolde|' + h, '|Deine Herzen sind wieder voll. Dein Fortschritt wurde gespeichert.']);
    return;
  }
  if (n.id === 'brann') {
    let t;
    if (!game.S.items.sword)
      t = [
        'Brann|Lio? Ysolde hat nach dir gerufen. Geh erst zu ihr, unten beim Leuchtturm im Westen.',
      ];
    else if (!game.S.done.moss)
      t = [
        'Brann|Der Moostempel liegt am Ende des Waldpfads im Nordwesten. Man sagt, drinnen gibt es Mauern, die Risse haben…',
        'Brann|…und Dinge, die Mauern zum Einsturz bringen. Halte die Augen offen.',
      ];
    else if (!game.S.done.dune)
      t = [
        'Brann|Bomben! Damit kannst du die losen Felsen im Osten des Dorfes sprengen.',
        'Brann|Dahinter liegt die Wüste und irgendwo darin das Dünengewölbe. Die Sandflamme wartet.',
      ];
    else if (!game.S.done.tide)
      t = [
        'Brann|Mit diesen Flossen kommst du über den Fluss! Im Nordosten liegt ein See mit einem alten Schrein auf einer Insel.',
      ];
    else if (!game.S.flags.gate)
      t = [
        'Brann|Drei Flammen und ein Bogen. Am Aschentor im Norden wachen zwei steinerne Augen. Weck sie mit Pfeilen.',
      ];
    else if (game.S.lenses < 4 && game.S.flags.sealSeen)
      t = [
        'Brann|Linsen? Im Eisgebirge hinter dem See, im Moor jenseits des Abgrunds, in der Ruinenstadt hinter dem Gestrüpp und auf der Wolkenhöhe hinter den schweren Steinen.',
        'Brann|Jeder Ort öffnet sich mit dem Werkzeug, das du am vorigen findest. So war es immer in Lumera.',
      ];
    else t = ['Brann|Das Tor ist offen. Wir alle zählen auf dich, Lio.'];
    say(t);
    return;
  }
  if (n.id === 'mavi') {
    const opts = [];
    const acts = [];
    if (game.S.items.bombs) {
      opts.push('5 Bomben – 15');
      acts.push(() => buy(15, () => (game.S.bombs = Math.min(stat.maxBombs(), game.S.bombs + 5))));
    }
    if (game.S.items.bow) {
      opts.push('10 Pfeile – 15');
      acts.push(() =>
        buy(15, () => (game.S.arrows = Math.min(stat.maxArrows(), game.S.arrows + 10))),
      );
    }
    if (!f.shopHeart) {
      opts.push('Herzcontainer – 150');
      acts.push(() =>
        buy(150, () => {
          f.shopHeart = 1;
          game.S.max += 2;
          game.S.hp = game.S.max;
        }),
      );
    }
    opts.push('Nichts');
    acts.push(() => say(['Mavi|Komm wieder, wenn du mehr Funken hast!']));
    ask(
      'Mavi',
      'Willkommen in Mavis Laden! Du hast ' + game.S.sparks + ' Funken. Was darf es sein?',
      opts,
      (k) => acts[k](),
    );
    return;
  }
  if (n.id === 'pim') {
    const t = [
      [
        'Pim|Manche Büsche verstecken etwas! Ich hab südlich vom Dorf eine Truhe zwischen Büschen gesehen.',
      ],
      ['Pim|Rissige Wände klingen hohl, wenn man genau hinhört. Bumm!'],
      ['Pim|Wenn du in einem Raum alle Monster besiegst, passiert manchmal was Magisches!'],
    ];
    say(t[Math.floor(game.tm / 7) % 3]);
    return;
  }
  if (n.id === 'oke') {
    say(
      game.S.items.fins
        ? [
            'Oke|Du schwimmst ja wie ein Fisch! Drüben im Nordosten wohnen Bogenschützen. Sei vorsichtig.',
          ]
        : [
            'Oke|Der Fluss trägt niemanden ans andere Ufer. Schon gar keine Fischer.',
            'Oke|Man erzählt sich von magischen Flossen, tief in einem Gewölbe in der Wüste.',
          ],
    );
    return;
  }
  if (n.id === 'sefa') {
    say(
      game.S.done.dune
        ? ['Sefa|Du hast das Gewölbe bezwungen? Die Wüste spricht schon von dir.']
        : [
            'Sefa|Das Dünengewölbe liegt im Südosten, hinter den Steinsäulen.',
            'Sefa|Drinnen soll es Wasser geben, mitten in der Wüste. Wer nicht schwimmen kann, kommt nicht weit.',
          ],
    );
    return;
  }
  if (n.id === 'hadra') {
    talkSmith();
    return;
  }
  if (n.id === 'bodo') return talkTavern();
  if (n.id === 'lienne') {
    sfx.secret();
    const t = [
      [
        'Lienne|♪ Drei Feuer brannten hell und klar, bis einer kam, der Dunkel war … ♪',
        'Lienne|Gefällt dir mein Lied? Ich dichte gerade die Strophe über dich.',
      ],
      [
        'Lienne|Wer im Funkelkrug würfelt, sollte wissen, wann Schluss ist. Bodo gewinnt erstaunlich oft.',
      ],
      [
        'Lienne|Man erzählt, hinter dem Turm des Verlöschers warten noch ganz andere Zeiten. Klingt nach einem neuen Lied!',
      ],
    ];
    say(t[Math.floor(game.tm / 9) % t.length]);
    return;
  }
  if (n.id === 'ulf') {
    armWrestle();
    return;
  }
  if (n.id === 'tamo') {
    say([
      'Tamo|Das Aschentor. Zwei Augen, die nur ein Pfeil weckt. Ein Siegel, das nur drei Flammen lösen.',
      'Tamo|Dahinter steht der Turm, aus dem er kam. Geh erst, wenn du bereit bist.',
    ]);
    return;
  }
}

/** Hadra, die Schmiedin: verbessert Schwert und Rüstung gegen Erz und Funken. */
function talkSmith() {
  const S = game.S;
  if (!S.flags.metHadra) {
    S.flags.metHadra = 1;
    store();
    say([
      'Hadra|Ein Lehrling vom Leuchtturm? Dann brauchst du mehr als ein Übungsschwert.',
      'Hadra|Bring mir Gluterz. Die Wächter in den Heiligtümern tragen es in sich – besiegst du einen, fällt es zu Boden.',
      'Hadra|Mit Erz und ein paar Funken schmiede ich dir eine bessere Klinge oder eine Rüstung.',
    ]);
    return;
  }
  const opts = [];
  const acts = [];
  for (const kind of ['sword', 'armor']) {
    const u = nextUpgrade(kind);
    if (!u) continue;
    opts.push(`${u.name} – ${u.ore} Erz, ${u.sparks} Funken`);
    acts.push(() => {
      const err = buyUpgrade(kind);
      if (err) say(['Hadra|' + err]);
      else {
        sfx.chest();
        store();
        say(['Hadra|*Klang! Klang!* Fertig: ' + u.name + '.', '|' + u.desc]);
      }
    });
  }
  opts.push('Nichts');
  acts.push(() => say(['Hadra|Das Feuer brennt, wenn du wiederkommst.']));
  ask(
    'Hadra',
    `Du hast ${S.ore} Gluterz und ${S.sparks} Funken. Was soll ich schmieden?`,
    opts,
    (k) => acts[k](),
  );
}

/** Bodo, der Wirt vom „Funkelkrug“: Getränke und ein Würfelspiel. */
function talkTavern() {
  const S = game.S;
  const drink = (cost, heal, secs, line) => () => {
    if (S.sparks < cost)
      return say(['Bodo|Anschreiben gibt’s hier nicht, Held. Erst Funken, dann Krug!']);
    S.sparks -= cost;
    S.hp = Math.min(S.max, S.hp + heal);
    game.tipsy = Math.max(game.tipsy, secs);
    sfx.pick();
    store();
    say([line]);
  };
  ask(
    'Bodo',
    `Willkommen im Funkelkrug! Du hast ${S.sparks} Funken. Was darf’s sein?`,
    ['Funkelmet – 5', 'Moorbräu (stark) – 12', 'Würfeln um 10 Funken', 'Nur gucken'],
    (k) =>
      [
        drink(
          5,
          4,
          10,
          'Bodo|Ein Funkelmet! Süß wie Honig, warm wie ein Leuchtfeuer. Zwei Herzen gehen auf.',
        ),
        drink(
          12,
          40,
          22,
          'Bodo|Moorbräu! Dunkel wie der Moorgrund … hoppla, steh lieber nicht zu nah am Abgrund.',
        ),
        dice,
        () => say(['Bodo|Setz dich ruhig. Lienne spielt gleich wieder.']),
      ][k](),
  );
}

/** Würfeln gegen Bodo: zwei Würfel, die höhere Summe gewinnt den Einsatz. */
function dice() {
  const S = game.S;
  if (S.sparks < 10) return say(['Bodo|Ohne Einsatz kein Spiel. Zehn Funken, bitte.']);
  const roll = () => 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6);
  const me = roll(),
    him = roll();
  let res;
  if (me > him) {
    S.sparks += 10;
    res = 'Bodo|Na sowas! Du gewinnst zehn Funken. Noch eine Runde?';
    sfx.secret();
  } else if (me < him) {
    S.sparks -= 10;
    res = 'Bodo|Pech gehabt! Die zehn Funken gehören dem Haus.';
  } else res = 'Bodo|Gleichstand! Jeder behält seinen Einsatz.';
  store();
  say([`|Du würfelst ${me}. Bodo würfelt ${him}.`, res]);
}

/** Ulf will Armdrücken: Wer stärker ist (Schwert, Herzen), hat bessere Chancen. */
function armWrestle() {
  const S = game.S;
  ask(
    'Ulf',
    'Na, Kleiner? Armdrücken um eine Runde Ruhm?',
    ['Los geht’s!', 'Lieber nicht'],
    (k) => {
      if (k) return say(['Ulf|Kluge Entscheidung. Meine Arme sind wie Baumstämme.']);
      const power = 0.25 + (S.swordLv - 1) * 0.15 + (S.max - 6) * 0.02;
      if (Math.random() < Math.min(0.85, power)) {
        S.flags.ulfBeaten = (S.flags.ulfBeaten || 0) + 1;
        store();
        sfx.secret();
        say([
          '|Ihr drückt … und drückt … Ulfs Arm kippt!',
          S.flags.ulfBeaten === 1
            ? 'Ulf|Unglaublich! Hier, der Krug geht auf mich. Und das hier hab ich mal im Moor gefunden.'
            : 'Ulf|Schon wieder! Du wirst mir unheimlich.',
        ]);
        if (S.flags.ulfBeaten === 1) S.sparks += 25;
      } else
        say([
          '|Ihr drückt … Ulf grinst und legt deinen Arm sanft auf den Tisch.',
          'Ulf|Komm wieder, wenn du stärker bist. Die Schmiedin kann helfen!',
        ]);
    },
  );
}
