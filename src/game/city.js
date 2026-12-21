/**
 * Kapitel 6 „Neonnacht“ in Lumen City: Die Läuferin Kira zieht Lio vor einer
 * Drohne in Sicherheit und kommt mit. Glitch löscht Menschen aus Fotos und
 * Erinnerungen. Im Museum ist Lios ganze Reise ausgestellt, und Brick verrät,
 * wer er wirklich ist. Im Fernsehturm entscheidet Lio über Sven Kahl, und
 * Brick opfert sich. Dazu Kemals Imbiss, Mias Selfie und das Terminal.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { choose, consequence, price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { CITY_GATE } from '../world/city.js';
import { CB, FO } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';
import { ally, joinCompanion } from './companions.js';
import { addToBag, nextUid } from './loot.js';
import { diaryPage } from './diary.js';
import { doorFx } from './rooms.js';
import { RH, RW, TS } from '../core/config.js';
import { burst, floatTxt, hurtPlayer } from '../entities/combat.js';

const LINES = {
  ben: [
    'Ben|Ben, Bauleiter. Der Bauzaun geht nur mit Code auf. Den Code hat das Computersystem. Das Computersystem spinnt.',
    'Ben|Wir sollten den Fernsehturm streichen. Jetzt streicht er uns – alle Termine.',
    'Ben|Mein Ur-Ur-Opa hat Pyramiden … nein, Steinkreise gebaut. Ich baue Türme. Die Familie wird immer höher.',
  ],
  tom: [
    'Tom|Taxi gefällig? Geht gerade nicht. Das Navi schickt mich dauernd in den Fluss. Wir haben gar keinen Fluss.',
    'Tom|Die Ampeln blinken heute alle gleichzeitig. Rot, Grün, Gelb, Pink. Pink gab es früher nicht.',
    'Tom|Früher fuhr man Kutsche, dann Straßenbahn, jetzt Auto. Bald fliegen wir, sagt meine Tochter.',
  ],
  erna: [
    'Erna|Ich bin Erna, 84 Jahre. Mein Enkel hat mir ein Telefon geschenkt, das alles kann. Außer still sein.',
    'Erna|Früher hatte die ganze Straße ein Telefon. Beim Fernmeldeamt. Da musste man noch nett sein zum Fräulein.',
    'Erna|Junger Mann, Sie sehen aus wie aus einem alten Märchenbuch. Das ist ein Kompliment.',
  ],
  jonas: [
    'Jonas|Ich bin Jonas! Ich programmiere ein Spiel. Mit einem Helden, der durch die Zeit reist. Total ausgedacht.',
    'Jonas|Die Drohnen im Park waren mal Lieferdrohnen. Jetzt liefern sie nur noch Ärger.',
    'Jonas|Wenn ich groß bin, baue ich einen Roboter, der meine Hausaufgaben macht. Lina sagt, das ist Schummeln.',
  ],
  brick: [
    'Brick|Endlich! Hochhäuser, Neonlicht, Handys! Ich bin fast zu Hause. Nur der Club fehlt noch.',
    'Brick|Mein Telefon hat hier sogar Empfang. Einen Balken. Den nehme ich.',
    'Brick|Der Imbiss hat bis drei Uhr nachts offen. Ich sage ja: fast wie zu Hause.',
    'Brick|Die Leute hier starren alle auf kleine Bildschirme. Ich trage Sonnenbrille, damit ich nicht auch anfange.',
  ],
};

/** Gespräche der Moderne. Liefert true, wenn hier geantwortet wurde. */
export function talkCity(n) {
  const f = game.S.flags;
  if (n.id === 'lina') return (talkLina(), true);
  if (n.id === 'kurator') return (talkKurator(), true);
  if (n.id === 'brick') return (talkBrick(), true);
  if (n.id === 'kemal') return (talkKemal(), true);
  if (n.id === 'mia') return (talkMia(), true);
  if (f.brick_dead && GLASSES[n.id] && wearsGlasses()) return (say([GLASSES[n.id]]), true);
  if (LINES[n.id]) return (say([pick('ci_' + n.id, LINES[n.id])]), true);
  return false;
}

/** Trägt Lio Bricks Sonnenbrille? */
const wearsGlasses = (S = game.S) => S.eq?.head?.n === GLASSES_NAME;
const GLASSES_NAME = 'Bricks Sonnenbrille';
/** Was Figuren zu Bricks Sonnenbrille sagen. */
const GLASSES = {
  tom: 'Tom|Coole Brille. Nachts. Mutig. Der Typ, der hier immer rumstand, hatte genau so eine.',
  erna: 'Erna|Eine Sonnenbrille um Mitternacht? Mein Mann hat das auch gemacht. Er hat damit immer jemanden vermisst.',
  jonas:
    'Jonas|Die Brille! Die bau ich in mein Spiel ein. Wer sie trägt, kann nie mehr verloren gehen.',
  ben: 'Ben|Die Brille steht dir. Aber sie ist dir zu groß. Du wächst da noch rein, Junge.',
};

/** Ankunft mitten in der Nacht: Kira zieht Lio vor einer Drohne in Sicherheit. */
export function cityArrive() {
  const f = game.S.flags;
  if (f.ci_arr) return;
  game.shake = 0.3;
  say(
    [
      '|Nacht. Neonlicht. Und Stille. Ein ganzer Straßenzug ist grau, als hätte jemand die Farbe herausgesaugt.',
      '|Die Menschen gehen mitten hindurch. Sie schauen auf ihre Bildschirme. Sie merken nichts.',
      '|Über dir surrt etwas. Ein roter Lichtkegel tastet nach dir. Eine Drohne.',
      '|Jemand reißt dich am Arm hinter eine Bushaltestelle.',
      'Kira|Runter! Die scannt Gesichter. Und wen sie scannt, den löscht Glitch.',
      'Kira|Ich bin Kira. Ich laufe. Über Dächer, durch Hinterhöfe, schneller als die Drohnen. Meistens.',
      'Kira|Glitch ist ein Programm. Es frisst sich durch die Netze und löscht Menschen. Aus Fotos, aus Akten, aus Erinnerungen. Meine beste Freundin hieß … ich weiß es nicht mehr. Ich weiß nur, dass es sie gab.',
      'Kira|Du siehst aus wie einer, der Ärger sucht. Gut. Ich komme mit.',
    ],
    () => {
      f.ci_arr = 1;
      joinCompanion('kira');
      store();
      say([
        'Kira|Erst mal ins Stadtmuseum an der Hauptstraße. Da ist etwas, das du sehen musst. Glaub mir.',
      ]);
    },
  );
}

/** Das Museum: Lios ganze Reise hängt hier an den Wänden. */
function talkKurator() {
  const S = game.S,
    f = S.flags;
  if (!f.ci_arr) return say(['Kurator|Das Museum öffnet erst wieder morgen früh.']);
  if (f.ci_museum)
    return say([
      'Kurator|' +
        pick('kur_hi', [
          'Die Ausstellung heißt „Der Junge mit dem Licht“. Die meisten halten ihn für eine Legende.',
          'Sie sehen ihm wirklich ähnlich. Sind Sie verwandt? Nein? Hm.',
        ]),
    ]);
  const ex = [
    'Kurator|Willkommen in der Sonderausstellung „Der Junge mit dem Licht“. Er taucht in jeder Epoche auf. Immer derselbe Junge.',
    f.kroh_saved
      ? '|Eine Höhlenmalerei: ein Junge und ein Jäger, Seite an Seite vor einem großen Feuer.'
      : '|Eine Höhlenmalerei: ein Junge vor einem großen Feuer. Neben ihm ein durchgestrichener Jäger.',
    '|Eine Marmorstatue aus Aurelia. Dein Gesicht. Darunter: „Der Fremde aus dem Wirbel“.',
    f.stahl_freed
      ? '|Ein vergilbtes Blatt mit vierzig Namen. Daneben ein Foto: Arbeiter, die in die Sonne blinzeln.'
      : '|Ein Foto aus Rußheim: Automaten mit grauen Augen. Einer hat ein Herz auf dem Handgelenk.',
    f.edda_saved
      ? '|Eine Glühbirne aus Volthafen. „Von Edda Volt persönlich abgeschaltet“, steht auf dem Schild.'
      : '|Eine zerbrochene Glühbirne aus Volthafen. „Der dunkle Winter“, steht darunter.',
    '|Und ganz am Ende: ein Ölbild. Ein Mann in antiker Rüstung, mit einer schwarzen Sonnenbrille.',
    'Kurator|Bricius, Gründer des Ordens der Glut. Etwa 500 vor unserer Zeit. Niemand weiß, woher er die Brille hatte. Experten halten sie für eine spätere Übermalung.',
    'Kira|… Lio. Der Typ am Zeitstrudel. Der mit der Brille. Der sieht genauso aus.',
  ];
  f.ci_museum = 1;
  store();
  say(ex);
}

/** Bricks Geheimnis – und danach seine letzten Worte in Lumen City. */
function talkBrick() {
  const S = game.S,
    f = S.flags;
  if (!f.ci_museum || f.ci_brick) {
    if (f.ci_brick)
      return say([
        'Brick|' +
          pick('brick_true', [
            'Schau nicht so. Ich bin immer noch Brick. Nur … länger.',
            'Der Fernsehturm, Lio. Da bricht sie durch. Ich spüre es in den Zähnen.',
            'Zweitausendfünfhundert Jahre. Und ich hab immer noch keinen Club eröffnet. Peinlich, oder?',
          ]),
      ]);
    return say([pick('ci_brick', LINES.brick)]);
  }
  f.ci_brick = 1;
  store();
  say([
    'Brick|Du warst im Museum. Ich seh es an deinem Gesicht.',
    'Brick|Ja. Das bin ich. Bricius. Ich habe den Orden der Glut gegründet, damals in Aurelia. Vor zweitausendfünfhundert Jahren.',
    'Brick|Ein Splitter der Orakelflamme steckt in mir. Er lässt mich nicht sterben. Ich habe Kaiser kommen und gehen sehen. Kriege. Pest. Discomusik.',
    'Brick|Pythera hat mir damals etwas gezeigt: einen Jungen, der durch die Zeit reist und die Flammen rettet. Dich.',
    'Brick|Alles, was ich getan habe, diente einem Zweck: dich hierher zu bringen. Die Briefe des Ordens. Die Karte. Der Türsteherjob in Lumera.',
    '|„Du hast mich benutzt.“',
    'Brick|Ja. Und ich hab dich gern gehabt. Beides ist wahr. So ist das, wenn man lange lebt.',
    'Brick|Die Leere bricht heute Nacht im Fernsehturm durch. Kira kann das Terminal am Bauzaun knacken. Ich komme nach. Versprochen.',
  ]);
}

function talkLina() {
  const S = game.S,
    f = S.flags;
  if (!f.ci_arr) return say(['Lina|Schsch. Nicht so laut. Die Drohnen hören mit.']);
  if (!f.ci_brick)
    return say([
      'Lina|' +
        pick('lina_glitch', [
          'Ich bin Lina, ich arbeite bei den Stadtwerken. Glitch hat gestern meine ganze Abteilung gelöscht. Ich war die Einzige, die sich an sie erinnert.',
          'Der Programmierer von Glitch heißt Sven Kahl. Er ist seit Tagen im Fernsehturm. Niemand kommt an ihn ran.',
          'Das Stadtmuseum an der Hauptstraße hat seit gestern eine seltsame Ausstellung. Geh mal hin.',
        ]),
    ]);
  if (!f.city_code)
    return say([
      'Lina|' +
        pick('lina_code', [
          'Das Terminal steht am Bauzaun im Norden. Ein Punkt heißt: richtige Ziffer an der richtigen Stelle. Ein Kreis: richtig, aber falsche Stelle.',
          'Tipp: Fang mit 1 2 3 an. Dann weißt du, wie viele davon im Code sind.',
        ]),
    ]);
  if (!S.done.tv)
    return say([
      'Lina|Der Bauzaun ist offen! Der Fernsehturm steht im Norden. Glitch schwebt hin und her und schickt Drohnen.',
    ]);
  if (!f.city_end) return cityFinale();
  say([
    'Lina|' +
      pick('lina_end', [
        'Die Leute schauen wieder hoch. Von ihren Bildschirmen. Zum ersten Mal seit Jahren.',
        f.sven_saved
          ? 'Sven arbeitet jetzt bei uns. Glitch hilft ihm. Es sortiert Fotos und findet Vermisste.'
          : 'Svens Schwester war gestern hier. Sie hat nach ihm gefragt. Ich wusste nicht, was ich sagen soll.',
        'Brick hat mir einmal einen Kaffee ausgegeben. Er hat erzählt, er war schon in Aurelia. Ich dachte, das ist ein Witz.',
      ]),
  ]);
}

/** Lio benutzt das Terminal am Bauzaun. */
export function cityTerminal() {
  const f = game.S.flags;
  if (f.city_code)
    return say([
      '|Auf dem Bildschirm steht: „ZUGANG GEWÄHRT. Schönen Tag noch!“ Darunter ein Smiley.',
    ]);
  if (!f.ci_brick)
    return say([
      '|Ein Terminal mit Tastenfeld. Auf dem Bildschirm blinkt: „CODE EINGEBEN“. Kira tippt dagegen. „Noch nicht. Erst will ich wissen, mit wem wir da reingehen.“',
    ]);
  ask(
    'Terminal',
    'ZUGANGSCODE ERFORDERLICH. Kira hat die Abfrage auf drei Ziffern von 1 bis 6 heruntergehackt. Knacken?',
    ['Code knacken', 'Später'],
    (k) => {
      if (k === 0) openMinigame('code', codeDone);
    },
  );
}

/** Code geknackt: der Bauzaun fährt zur Seite. */
function codeDone() {
  const S = game.S;
  S.flags.city_code = 1;
  for (const [x, y] of CITY_GATE) setTile(game.over, x, y, CB);
  sfx.flame();
  game.shake = 0.2;
  store();
  say([
    '|Piep! Das Terminal leuchtet grün. Mit einem Surren fährt der Bauzaun im Norden zur Seite.',
    'Kira|Zu einfach. Glitch will, dass wir kommen. Egal. Wir gehen trotzdem.',
  ]);
}

/** Nach Glitch: Sven Kahl und sein Kern, dann Bricks Opfer. */
export function svenScene(done) {
  const S = game.S,
    f = S.flags;
  const kira = ally('kira');
  const opts = [{ t: 'Den Kern zerschlagen', tone: 'hart' }];
  if (kira) opts.push({ t: 'Mit Kira den Code knacken und Glitch umschreiben', tone: 'mit' });
  say(
    [
      '|Glitch zerfällt in flackernde Pixel. Hinter einem Wall aus Bildschirmen sitzt ein junger Mann im Kapuzenpulli. Sven Kahl.',
      '|Auf allen Bildschirmen dasselbe Foto: eine junge Frau. Bei jedem Flackern verschwindet ein Stück von ihr.',
      'Sven|Meine Schwester. Ich habe Glitch geschrieben, um Arbeit zu sparen. Es hat ihre Stelle gestrichen. Sie ist weggezogen und ruft nicht mehr an.',
      'Sven|Die Leere hat gesagt, sie kann das löschen. Die Vergangenheit. Alles, was ich falsch gemacht habe.',
      'Sven|Und dann muss ich mich nie wieder daran erinnern.',
      '|In seiner Brust pocht ein schwarzer Kern, im Takt eines Cursors.',
    ],
    () =>
      ask('', 'Der Kern blinkt. Löschen? J/N', opts, (k) => {
        f.ci_sven = 1;
        choose('ci_sven', k, {
          t: 'Sven Kahl trug einen Schattenkern. Er wollte die Vergangenheit löschen, damit er nie mehr an seine Schuld denken muss.',
          k: k === 0 ? 'Du hast den Kern zerschlagen.' : 'Du hast mit Kira Glitch umgeschrieben.',
          tone: k === 0 ? 'hart' : 'mit',
          shadow: k === 0 ? 2 : 0,
          light: k === 1 ? 3 : 0,
          npc: 'sven',
        });
        if (k === 0) {
          f.sven_dead = 1;
          consequence('ci_sven', 'Sven ist tot, und Glitch wurde mit ihm gelöscht.');
        } else {
          f.sven_saved = 1;
          consequence(
            'ci_sven',
            'Sven lebt. Glitch hilft jetzt, Vermisste zu finden. In der Zukunft lebt es als Robbis Persönlichkeit weiter.',
          );
        }
        store();
        say(
          k === 0
            ? [
                '|Du schlägst zu. Der Kern zerspringt. Alle Bildschirme werden schwarz.',
                '|Sven sinkt vom Stuhl. Auf dem letzten Bildschirm, der noch flackert, lächelt seine Schwester. Dann ist auch er dunkel.',
              ]
            : [
                'Kira|Rück mal. … Okay, Glitch löscht, was nicht passt. Was, wenn wir ihm sagen, dass Vermisste nicht passen? Dass es sie zurückholen soll?',
                '|Kira tippt. Sven starrt sie an. Dann tippt er mit. Zeile um Zeile.',
                '|Auf den Bildschirmen setzt sich das Foto seiner Schwester wieder zusammen. Pixel für Pixel.',
                'Sven|… Sie heißt Jule. Ich rufe sie an. Heute noch.',
                '|Der Kern in seiner Brust flackert und erlischt wie ein ausgeschalteter Monitor.',
              ],
          () => brickScene(done),
        );
      }),
  );
}

/** Die Leere bricht durch. Brick hält sie auf (#81: Wahl und Flucht spielbar). */
function brickScene(done) {
  game.shake = 0.6;
  sfx.boss();
  say(
    [
      '|Der Boden bebt. Durch die Wand des Turms reißt ein Spalt, und dahinter ist … nichts. Einfach nichts.',
      '|Die Leere fließt in den Raum wie kaltes Wasser.',
      '|Brick steht im Türrahmen. Er nimmt die Sonnenbrille ab. Seine Augen leuchten wie die Orakelflamme.',
      'Brick|Hier. Mein Splitter, zweitausendfünfhundert Jahre alt. Und die Brille. Nicht zerkratzen.',
    ],
    () =>
      ask(
        'Brick',
        'Geh, Lio.',
        [
          { t: '„Komm mit!“', tone: 'mit' },
          { t: '„Ich halte sie mit dir auf!“', tone: 'hart' },
        ],
        (k) => {
          choose('ci_brick_last', k, {
            t: 'Im Fernsehturm brach die Leere durch. Brick blieb an der Tür.',
            k:
              k === 0 ? 'Du hast ihn gebeten mitzukommen.' : 'Du wolltest an seiner Seite bleiben.',
            tone: k === 0 ? 'mit' : 'hart',
            npc: 'brick',
          });
          say(
            [
              k === 0
                ? 'Brick|Kann ich nicht. Ohne Splitter bin ich nur ein alter Mann. Aber ein alter Mann kann eine Tür zuhalten.'
                : 'Brick|Du? Du hältst noch ganz andere Türen auf, Kleiner. Diese hier ist meine.',
              'Brick|Mach einen Club auf, für mich. Gute Musik. Strenger Türsteher.',
              'Kira|LIO! JETZT! Zur Treppe!',
            ],
            () => brickFlight(() => brickEnd(done)),
          );
        },
      ),
  );
}

/** Sekunden, die die Leere bis zur Treppe braucht; danach zieht Kira Lio mit. */
export const FLIGHT_T = 7;

/**
 * Flucht (#81): Von Osten fließt die Leere durch den Raum, Lio rennt zur Treppe im Westen.
 * Nur im Bossraum des Fernsehturms; sonst (z. B. im Test) geht es gleich weiter.
 */
function brickFlight(next) {
  const r = game.room;
  if (game.world.id !== 'tv' || !r) return next();
  // Das Tor des Bossraums steht noch (der Dungeon gilt erst nach der Szene als erledigt): auf
  if (game.shutTiles) {
    game.shutTiles.forEach(([x, y]) => setTile(game.world, x, y, FO));
    doorFx(game.shutTiles);
    game.shutTiles = null;
  }
  game.shutPend = false;
  game.flight = { t: 0, k: r.k, ox: r.x * RW * TS, oy: r.y * RH * TS, next, hit: 0 };
}

/** Jedes Bild (aus update.js): Front der Leere, Treffer, Ziel erreicht. */
export function flightTick(dt) {
  const fl = game.flight;
  if (!fl || game.state !== 'play') return;
  fl.t += dt;
  const front = fl.ox + RW * TS * (1 - Math.min(1, fl.t / FLIGHT_T));
  // dichte, dunkle Front und Schleier dahinter
  for (let i = 0; i < 6; i++) {
    const y = fl.oy + TS + Math.random() * (RH - 2) * TS;
    burst(
      front + Math.random() * 6,
      y,
      Math.random() < 0.5 ? '#0a0610' : '#3a2a5a',
      1,
      30,
      0.9,
      3.5,
    );
  }
  if (Math.random() < 0.5) {
    const y = fl.oy + TS + Math.random() * (RH - 2) * TS;
    burst(front + Math.random() * (fl.ox + RW * TS - front), y, '#05030a', 1, 10, 1.2, 4);
  }
  const left = game.room && game.room.k !== fl.k;
  if (!left && game.P.x > front - 6 && !fl.hit) {
    fl.hit = 1;
    hurtPlayer(1, game.P.x + 20, game.P.y);
    floatTxt(game.P.x, game.P.y - 20, 'Kira reißt dich weiter!', '#ffd0e8');
  }
  if (left || fl.hit || fl.t > FLIGHT_T + 0.5) {
    game.flight = null;
    game.shake = 0.5;
    fl.next();
  }
}

function brickEnd(done) {
  const S = game.S,
    f = S.flags;
  say(
    [
      '|Hinter dir stemmt sich Brick gegen die Leere. Er lacht. Er lacht wirklich.',
      '|Dann schließt sich der Spalt. Und Brick ist nicht mehr da.',
    ],
    () => {
      f.brick_dead = 1;
      f.beizIn = 1;
      S.shards += 1;
      const it = {
        u: nextUid(),
        s: 'head',
        b: 'Sonnenbrille',
        n: GLASSES_NAME,
        lv: Math.max(1, Math.min(60, S.lv)),
        r: 4,
        m: {},
      };
      if (!S.eq.head) S.eq.head = it;
      else if (!addToBag(it, S)) S.inv.push(it);
      choose('ci_brick_dead', 0, {
        t: 'Brick war Bricius, der Gründer des Ordens der Glut. Im Fernsehturm hielt er die Leere auf.',
        k: 'Brick ist gestorben, damit du entkommst.',
      });
      consequence(
        'ci_brick_dead',
        'Du trägst seinen Splitter und seine Sonnenbrille. In der BEIZ hängt jetzt sein Bild.',
      );
      store();
      say(
        [
          '|Du hast Bricks Splitter bekommen (ein Lichtsplitter) und Bricks Sonnenbrille.',
          '|Die Brille gibt keine Werte. Aber die Leute werden dich darauf ansprechen.',
        ],
        () =>
          diaryPage(
            6,
            done,
            '|Auf der Treppe nach unten liegt ein Blatt. Brick muss es die ganze Zeit bei sich getragen haben.',
          ),
      );
    },
  );
}

/** Zurück bei Lina: Abschied von Lumen City ohne Brick. */
function cityFinale() {
  const S = game.S,
    f = S.flags;
  f.city_end = 1;
  S.sparks = Math.min(9999, S.sparks + 160);
  S.shards += 1;
  sfx.secret();
  store();
  say([
    'Lina|Die Neonflamme brennt wieder. Die grauen Straßen bekommen ihre Farbe zurück. Die Leute schauen hoch.',
    ...(f.sven_saved
      ? [
          'Lina|Sven sitzt bei uns im Büro. Er hat mit seiner Schwester telefoniert. Zwei Stunden lang.',
        ]
      : [
          'Lina|Sven ist tot. Und mit Glitch sind auch alle Daten weg, die es gelöscht hatte. Für immer.',
        ]),
    'Lina|Kira hat mir von Brick erzählt. Es tut mir so leid, Lio.',
    'Kira|Er hat gelacht. Am Ende. Ich hab noch nie jemanden so lachen sehen.',
    'Lina|Hier, 160 Funken und ein Lichtsplitter. Und … wenn du einen Club aufmachen willst: Bodo in deiner BEIZ hätte bestimmt Platz für ein Bild an der Wand.',
    '|Kapitel 6 ist abgeschlossen. Der Zeitstrudel führt dich jetzt ganz weit nach vorn. Zum Mond. Zum Ursprung der Leere.',
  ]);
}

/** Kemal: Imbiss mit Pommes, Feuerwerk und Pfeilen. */
function talkKemal() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Kemal|Tut mir leid, Kartenzahlung geht gerade nicht. Und bar reicht es nicht.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('kemal_thx', [
        'Kemal|Guten Appetit! Mit allem und scharf, wie immer.',
        'Kemal|Danke dir! Komm wieder, für Stammkunden gibt es Extra-Soße.',
      ]),
    ]);
  };
  opts.push('Pommes und Apfelschorle (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Feuerwerkskörper – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Carbonpfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nur die Karte anschauen');
  acts.push(() =>
    say(['Kemal|Lies ruhig. Die Karte hat 48 Gerichte. Alle bestellen trotzdem Pommes.']),
  );
  ask(
    'Kemal',
    pick('kemal_hi', [
      `Kemals Imbiss, 24 Stunden offen! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Hunger? ${S.sparks} Funken – dafür gibt es hier richtig was.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Mia: macht ein Selfie mit dem Helden – einmal gibt es Funken. */
function talkMia() {
  const S = game.S;
  if (!S.flags.city_selfie) {
    return ask(
      'Mia',
      'OMG, dein Outfit! Mittelalter-Look ist voll im Trend. Ein Selfie zusammen? Meine Follower drehen durch!',
      ['Na gut!', 'Lieber nicht'],
      (k) => {
        if (k) return say(['Mia|Schade! Dann poste ich halt wieder meinen Kaffee.']);
        S.flags.city_selfie = 1;
        S.sparks = Math.min(9999, S.sparks + 20);
        game.flash = 0.4;
        sfx.secret();
        store();
        say([
          'Mia|Lächeln! … Und noch eins mit Schwert! … Und eins, wo du nachdenklich in die Ferne schaust!',
          'Mia|Schon 2000 Herzen! Hier, 20 Funken – mein Sponsor zahlt, wenn ich etwas Spannendes poste.',
        ]);
      },
    );
  }
  say([
    'Mia|' +
      pick('mia', [
        'Unser Selfie hat 50.000 Herzen! Die Leute wollen wissen, wo man so ein Schwert kauft.',
        'Liana hat Karten gezeichnet, Lili Fotos gemacht. Ich mache Videos. Bilder machen liegt bei uns in der Familie.',
        'Ohne Netz kein Video, ohne Video keine Follower. Danke, dass du das Netz gerettet hast!',
      ]),
  ]);
}
