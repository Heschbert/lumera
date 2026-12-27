/** Gespräche mit den Bewohnern von Lumera. */
import { talkCross } from './crossroads.js';
import { tutTalk } from './tutorial.js';
import { armsTalk } from './arms.js';
import { decemberLine, talkCat } from './secrets.js';
import { addLife, buyUpgrade, nextUpgrade, stat } from './progress.js';
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { shop } from './shop.js';
import { ask, say } from '../ui/dialog.js';
import { talkStory, talkVillageExtra, ysoldeHint } from './story.js';
import { pick, talkHouse } from './house.js';
import { quip } from './ambient.js';
import { gossipTurn, news } from './gossip.js';
import { talkAnti } from './anti.js';
import { talkSea } from './sea.js';
import { talkSteam } from './steam.js';
import { talkElec } from './elec.js';
import { talkCity } from './city.js';
import { scrollsTalk } from './aurelia.js';
import { bridgeTalk } from './lumen.js';
import { museumTalk } from './museum.js';
import { talkSpace } from './space.js';
import { talkStone } from './stone.js';
import { talkPrologue, talkYsolde } from './prologue.js';

export function talk(n) {
  // spielbare Augenblicke der Nacht der Leere (#81): kein Gespräch dazwischen
  if (game.nightAct || game.nightAldren || game.flee || game.evening) return;
  if (game.world.id === 'tut') return tutTalk();
  if (game.world.id === 'arms') return armsTalk();
  if (game.world.inside === 'museum') return museumTalk(n);
  if (game.world.inside === 'bruecke') return bridgeTalk(n);
  if (game.world.inside === 'scrolls') return scrollsTalk();
  if (talkCross(n)) return;
  if (game.world.id === 'stone' && talkStone(n)) return;
  if (game.world.id === 'anti' && talkAnti(n)) return;
  if (game.world.id === 'sea' && talkSea(n)) return;
  if (game.world.id === 'steam' && talkSteam(n)) return;
  if (game.world.id === 'elec' && talkElec(n)) return;
  if (game.world.id === 'city' && talkCity(n)) return;
  if (game.world.id === 'space' && talkSpace(n)) return;
  // Nebenfiguren der Zeiten (#137): Neuigkeiten einmal als Gespräch, sonst nur ein Satz im Vorbeigehen
  if (game.world.vortex && game.world.id !== 'over') return void (news(n.id) || quip(n));
  const f = game.S.flags;
  if (n.id === 'cat') return talkCat(n);
  if (talkHouse(n)) return;
  if (n.id === 'bushspirit') return say(['Buschgeist|Schnipp-schnapp!']);
  const xmas = n.id === 'ysolde' && game.S.items.sword && decemberLine();
  if (xmas) return say([xmas]);
  if (talkStory(n) || talkVillageExtra(n)) return;
  if (talkPrologue(n)) return;
  if (n.id === 'ysolde') return talkYsolde(ysoldeHint());
  // Erst der Hinweis, beim nächsten Mal eine Plauderei (#127)
  if (HINTERS.includes(n.id) && game.S.items.sword && gossipTurn(n.id)) return;
  if (n.id === 'brann') {
    let t;
    if (!game.S.items.sword)
      t = [
        'Brann|Lio? Meister Aldren hat nach dir gerufen. Geh erst zu ihm, unten beim Leuchtturm im Westen.',
      ];
    else if (!game.S.done.moss)
      t = [
        'Brann|Der Moostempel liegt am Ende des Waldpfads im Nordwesten. Man sagt, drinnen gibt es Mauern, die Risse haben…',
        'Brann|…und Dinge, die Mauern zum Einsturz bringen. Halte die Augen offen.',
      ];
    else if (!game.S.flags.c0_night)
      t = [
        'Brann|Grauer Staub im Moostempel? Junge, das muss Aldren hören. Er steht unten am Leuchtturm.',
      ];
    else if (!game.S.done.dune)
      t = [
        'Brann|Zwei Leuchtfeuer sind noch aus. Vielleicht kommt die Farbe zurück, wenn sie wieder brennen.',
        'Brann|Mit Bomben sprengst du die losen Felsen im Osten. Dahinter liegt die Wüste und irgendwo darin das Dünengewölbe.',
      ];
    else if (!game.S.done.tide)
      t = [
        'Brann|Mit diesen Flossen kommst du über den Fluss! Im Nordosten liegt ein See mit einem alten Schrein auf einer Insel.',
      ];
    else if (!game.S.flags.gate)
      t = [
        'Brann|Drei Leuchtfeuer und ein Bogen. Am Aschentor im Norden wachen zwei steinerne Augen. Weck sie mit Pfeilen.',
      ];
    else if (game.S.lenses < 4 && game.S.flags.sealSeen)
      t = [
        'Brann|Linsen? Im Eisgebirge hinter dem See, im Moor jenseits des Abgrunds, in der Ruinenstadt hinter dem Gestrüpp und auf der Wolkenhöhe hinter den schweren Steinen.',
        'Brann|Jeder Ort öffnet sich mit dem Werkzeug, das du am vorigen findest. So war es immer in Lumera.',
      ];
    else t = ['Brann|Das Tor ist offen. Wir alle zählen auf dich, Lio.'];
    if (game.S.items.sword)
      t = [
        pick('brann', [
          'Brann|Ah, Lio! Ich hab gerade dem Brunnen erzählt, wie es früher war. Er hat nicht widersprochen.',
          'Brann|Ida sagt, ich soll weniger reden. Also: Hallo. So. Jetzt aber.',
          'Brann|Hast du die Hühner gesehen? Die rennen vor dir weg. Kluge Tiere.',
          'Brann|Dieser Brick vor der BEIZ … in meiner Jugend hießen Türsteher noch „Tür“.',
          'Brann|Meine Knie sagen Regen voraus. Mein Rücken sagt Abenteuer. Ich höre auf die Knie.',
          'Brann|Früher war hier alles Wiese. Jetzt ist hier Pflaster. Fortschritt, sagt Hadra.',
        ]),
        ...t,
      ];
    say(t);
    return;
  }
  if (n.id === 'mavi') {
    const S = game.S;
    shop(
      'Mavi',
      'Willkommen in Mavis Laden! Du hast ' + S.sparks + ' Funken. Was darf es sein?',
      [
        S.items.bombs && {
          t: '5 Bomben',
          c: 15,
          full: () => S.bombs >= stat.maxBombs(),
          fn: () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5)),
          got: '+5 Bomben',
        },
        S.items.bow && {
          t: '10 Pfeile',
          c: 15,
          full: () => S.arrows >= stat.maxArrows(),
          fn: () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10)),
          got: '+10 Pfeile',
        },
        !f.shopHeart && {
          t: 'Lebenskristall (+15 Leben)',
          c: 150,
          full: () => !!f.shopHeart,
          fn: () => {
            f.shopHeart = 1;
            addLife(15);
          },
          got: '+15 Leben',
        },
        { t: 'Nichts', act: () => say(['Mavi|Danke! Viel Glück da draußen.']) },
      ].filter(Boolean),
      {
        poor: 'Das reicht leider nicht. Komm mit mehr Funken wieder!',
        full: 'Mehr passt nicht in deine Taschen.',
      },
    );
    return;
  }
  if (n.id === 'pim') {
    say([
      pick('pim', [
        'Pim|Manche Büsche verstecken etwas! Hinter der Schmiede ist eine Truhe zwischen Büschen.',
        'Pim|Rissige Wände klingen hohl, wenn man genau hinhört. Bumm!',
        'Pim|Wenn du in einem Raum alle Monster besiegst, passiert manchmal was Magisches!',
        'Pim|Ich hab ein Huhn gefangen! … Fast. Es hat mich gefangen.',
        'Pim|Wenn ich groß bin, werd ich Türsteher. Mit Sonnenbrille. Auch nachts.',
        'Pim|Wirf eine Münze in den Brunnen und wünsch dir was! Ich hab mir ein Pony gewünscht. Kam noch nicht.',
        'Pim|Mama sagt, ich darf nicht in die BEIZ. Brick sagt das auch. Die sind sich voll einig.',
        'Pim|Siehst du die Vogelscheuche? Ich hab ihr einen Namen gegeben: Herr Stroh.',
      ]),
    ]);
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
  if (n.id === 'lienne') {
    sfx.secret();
    const t = [
      [
        'Lienne|♪ Drei Feuer brannten hell und klar, bis einer kam, der Dunkel war … ♪',
        'Lienne|Gefällt dir mein Lied? Ich dichte gerade die Strophe über dich.',
      ],
      [
        'Lienne|Seit Brick vor der BEIZ steht, spiel ich lieber draußen. Drinnen ist eh zu laut für Lauten.',
      ],
      [
        'Lienne|Man erzählt, hinter dem Turm des Verlöschers warten noch ganz andere Zeiten. Klingt nach einem neuen Lied!',
      ],
    ];
    t.push(
      ['Lienne|♪ Und Brick, der stand im schwarzen Kleid, viel zu modern für seine Zeit … ♪'],
      ['Lienne|Am Brunnen klingt meine Laute am schönsten. Wegen dem Plätschern. Oder den Münzen.'],
      ['Lienne|Reime auf „Lio“? Trio, Kino … ach nein, das gibt’s ja noch gar nicht.'],
    );
    say(pick('lienne', t));
    return;
  }
  if (n.id === 'ulf') {
    armWrestle();
    return;
  }
  if (n.id === 'tamo') {
    say([
      'Tamo|Das Aschentor. Zwei Augen, die nur ein Pfeil weckt. Ein Siegel, das nur drei Leuchtfeuer lösen.',
      'Tamo|Dahinter steht der Turm, aus dem er kam. Geh erst, wenn du bereit bist.',
    ]);
    return;
  }
}

/** Leute mit Hinweisen, die dazwischen auch plaudern. */
const HINTERS = ['brann', 'pim', 'oke', 'sefa', 'lienne', 'tamo'];

/** Hadra, die Schmiedin: verbessert Schwert und Rüstung gegen Erz und Funken. */
function talkSmith() {
  const S = game.S;
  if (!S.flags.metHadra) {
    S.flags.metHadra = 1;
    store();
    say([
      'Hadra|Ein Lehrling vom Leuchtturm? Dann brauchst du mehr als ein Übungsschwert.',
      'Hadra|Bring mir Gluterz. Die Wächter in den Heiligtümern tragen es in sich – besiegst du einen, fällt es zu Boden.',
      'Hadra|Mit Erz und ein paar Funken schärfe ich deine Klinge und verstärke deine Rüstung. Das hält, egal welche du später trägst.',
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
    `Du hast ${S.ore} Gluterz und ${S.sparks} Funken. Was soll ich verbessern?`,
    opts,
    (k) => acts[k](),
  );
}

/** Ulf will Armdrücken: Wer stärker ist (Schwert, Stärke, Stufe), hat bessere Chancen. */
function armWrestle() {
  const S = game.S;
  ask(
    'Ulf',
    'Na, Kleiner? Armdrücken um eine Runde Ruhm?',
    ['Los geht’s!', 'Lieber nicht'],
    (k) => {
      if (k) return say(['Ulf|Kluge Entscheidung. Meine Arme sind wie Baumstämme.']);
      const power = 0.25 + (S.swordLv - 1) * 0.15 + (S.lv - 1) * 0.03;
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
