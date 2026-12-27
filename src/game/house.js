/**
 * Leben im Dorf: Bewohner in den Häusern, der Türsteher vor der BEIZ, die
 * Gäste drinnen und Möbel, mit denen man etwas tun kann. Viele Figuren haben
 * mehrere Sätze und sagen nicht zweimal hintereinander dasselbe.
 */
import { talkGuest } from './club.js';
import { ownedTracks, prizeShelf } from './prizes.js';
import { missingBoard } from './sea.js';
import { barDrink, punchBag, talkBeiz } from './beiz.js';
import { playSong, sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { stoneFire } from './stone.js';
import { steamValve } from './steam.js';
import { cityTerminal } from './city.js';
import { bridgeLook } from './lumen.js';
import { museumPiece } from './museum.js';
import { scrollsLook } from './aurelia.js';
import { heal } from './progress.js';
import { price } from './choices.js';
import { gossip } from './gossip.js';
import { potMax } from './loot.js';

const bags = {};
/** Zufälliger Eintrag; wiederholt sich erst, wenn alle an der Reihe waren (#127). */
export function pick(key, list) {
  const b = (bags[key] ||= { used: new Set(), last: -1 });
  let open = list.map((x, i) => i).filter((i) => !b.used.has(i));
  if (!open.length) {
    b.used.clear();
    open = list.map((x, i) => i).filter((i) => list.length < 2 || i !== b.last);
  }
  b.last = open[Math.floor(Math.random() * open.length)];
  b.used.add(b.last);
  return list[b.last];
}

const BOUNCER_NO = [
  'Heute nur mit Gästeliste. Du stehst nicht drauf. Niemand steht drauf. Es gibt keine Liste.',
  'Sandalen und Schwert? Nee. Hier drin trägt man Sneaker.',
  'Ich hab schon Drachen abgewiesen. Na gut, eine Echse mit Umhang.',
  'Mein Funkgerät sagt Nein. Mein Bauch sagt Nein. Ich sag: Nein.',
  'Ich komm aus einer Zeit mit Strom. Hier gibt’s nur Fackeln. Ich vermisse mein WLAN.',
  'Dresscode ist schwarz. Du bist grün. Grün ist nicht schwarz. Kurze Rechnung.',
  'Der Held von Lumera? Kenn ich nicht. Stehst auch nicht auf der Liste, die es nicht gibt.',
  'Die Sonnenbrille bleibt auf. Auch nachts. Gerade nachts.',
  'Ich zähl bis drei. Eins … zwei … ähm. Was kam nach zwei?',
  'Du riechst nach Moor. Die BEIZ riecht nach Neon.',
  'Ich hab nur einen Job: Nein sagen. Und ich bin sehr, sehr gut in meinem Job.',
  'Mein Chef sagt, ich soll lächeln. *lächelt* So. Trotzdem nein.',
  'Hast du einen Termin? Nein? Termine gibt’s erst in sechshundert Jahren.',
  'Psst. Hinter dieser Tür ist die Zukunft. Und die hat einen Dresscode.',
  'Halt. Du kommsch hier net rein. Warum? Weil ich hier steh. So einfach isch des.',
  'Personalausweis? „Auserwählter“ isch kein Geburtsdatum, Kerle.',
  'Isch des Schwert echt? Dann bleibt’s draußen. Isch’s net echt, bleibsch du draußen.',
  'Guck mich net so an. Ich guck zurück. Und ich hab die dunklere Brille.',
  'Die Welt geht unter? Dann stell dich hinten an. Die Schlange isch da drüben.',
  'Ich hab nix gegen dich. Ich hab bloß au nix für dich.',
  'Zehn Jahr steh ich an der Tür. Weisch, was ich gelernt hab? Stehen.',
  'Prophezeiung? Zeig her. … Da steht nix von „plus eins“.',
  'Ganz ruhig bleiben. Ich bin au ruhig. Des hier isch mein ruhiges Gsicht.',
  'Mit dem Umhang bleibsch mir an der Discokugel hängen. Alles schon erlebt.',
];
const BOUNCER_YES = [
  'Du schon wieder. Rein mit dir, bevor ich’s mir anders überlege.',
  'VIP. Very Important Pilzsammler. Geh durch.',
  'Bändchen sitzt? Dann ab auf die Tanzfläche.',
  'Kein Ärger da drin, klar? Und nicht an meine Sonnenbrille fassen.',
  'Ah, der Kleine mit der Laterne. Nei mit dir, aber Füß abputzen!',
  'Heut mit Schwert? Von mir aus. Aber getanzt wird ohne.',
  'Du stehsch auf der Liste. Ganz oben. Isch au sonst keiner drauf.',
  'Wenn einer fragt: Du warsch nie hier, und ich hab dich nie gsehen.',
  'Drin isch’s laut, dunkel und teuer. Also alles, wie’s ghört.',
  'Heut schon die Welt gerettet? Na also. Dann hasch dir a Limo verdient.',
  'Geh nei. Aber wenn der Tarik singt, kommsch wieder raus. Zu deinem Schutz.',
  'Der Letzte, der hier gestolpert isch, war ein König. Hab ich au net aufgehoben.',
];

/** Brick, der Türsteher vor der BEIZ – viel zu modern für diese Zeit. */
function talkBouncer() {
  const f = game.S.flags;
  if (f.beizIn) return say(['Brick|' + pick('brickY', BOUNCER_YES)]);
  if (f.phone) {
    f.beizIn = 1;
    f.vip = 1;
    store();
    sfx.secret();
    return say([
      'Brick|Mein Leuchtkasten! Klein, flach, schwarz, macht „Pling“. Wo war der?',
      'Brick|Beim großen Baum? Ich war da nur … Pilze sammeln. Egal.',
      'Brick|Du bist ab jetzt auf der Liste. Hier, dein VIP-Bändchen. Der erste Drink geht aufs Haus.',
    ]);
  }
  ask(
    'Brick',
    pick('brickN', BOUNCER_NO),
    ['Bestechen (80 Funken)', 'Gibt’s einen anderen Weg?', 'Schon gut'],
    (k) => {
      if (k === 0) {
        if (game.S.sparks < 80)
          return say(['Brick|Achtzig. Nicht siebzig, nicht „bald“. Achtzig.']);
        game.S.sparks -= 80;
        f.beizIn = 1;
        store();
        sfx.pick();
        return say(['Brick|*zählt die Funken zweimal* … Hab dich nie gesehen. Rein da.']);
      }
      if (k === 1) {
        f.phoneQuest = 1;
        store();
        return say([
          'Brick|Hm. Ich hab meinen Leuchtkasten verloren. Klein, flach, schwarz. Macht „Pling“.',
          'Brick|Zuletzt hatte ich ihn beim großen Baum im Moosforst. Ich war da … Pilze sammeln.',
          'Brick|Bring ihn mir, und du stehst auf der Liste. Für immer.',
        ]);
      }
      say(['Brick|' + pick('brickN', BOUNCER_NO)]);
    },
  );
}

const LINES = {
  ida: [
    'Irma|Brann ist schon wieder draußen und erzählt allen von früher. Früher war alles nasser, sagt er.',
    'Irma|Wenn du müde bist, leg dich ruhig ins Bett. Für dich ist immer Platz.',
    'Irma|Ich hab Kuchen gebacken. Er ist leider im Kamin gelandet. Brann hat ihn trotzdem gegessen.',
    'Irma|Pass auf dich auf da draußen. Und bring mir keine Schleime mehr mit, die kleben überall.',
    'Irma|Seit der Leuchtturm dunkel ist, schläft niemand mehr richtig. Du machst das schon.',
  ],
  kasimir: [
    'Kasimir|Ich bin Hadras Lehrling. Ich darf schon die Kohlen schippen! Seit drei Jahren.',
    'Kasimir|Siehst du die Rüstung da? Die hab ich poliert. Fast ohne Kratzer.',
    'Kasimir|Hadra sagt, gutes Erz singt, wenn man draufhaut. Meins hustet eher.',
    'Kasimir|Bring Hadra Erz und Funken, dann wird deine Klinge schärfer. Draußen am Amboss!',
    'Kasimir|Einmal hab ich ein Schwert geschmiedet. Es war ein Löffel.',
  ],
  mara: [
    'Mara|Pim ist schon wieder unterwegs. Wenn du ihn siehst, schick ihn zum Essen heim.',
    'Mara|Möchtest du Suppe? Sie steht auf dem Herd. Nimm dir ruhig.',
    'Mara|Die Kinder spielen „Lio gegen den Verlöscher“. Pim ist immer der Verlöscher.',
    'Mara|Früher war der Leuchtturm so hell, dass man nachts Wäsche aufhängen konnte.',
  ],
  greta: [
    'Greta|Frische Äpfel! Knackig wie ein Schleim, nur gesünder.',
    'Greta|Die Moorbeeren sind heute besonders matschig. Das ist ein gutes Zeichen. Glaub ich.',
    'Greta|Mavi drinnen hat Bomben und Pfeile. Ich hab Obst. Jeder, wie er kann.',
  ],
  fenja: [
    'Fenja|Ich war schon in allen drei Tempeln. Na gut, davor. Drinnen waren Schleime.',
    'Fenja|Bei Vera am Kartentisch hab ich mal hundert Funken gewonnen. Und hundertzwanzig verloren.',
    'Fenja|Die Musik ist so laut, ich kann meine eigenen Gedanken nicht hören. Herrlich.',
    'Fenja|Don Gebo in der Ecke verkauft Sachen, die es eigentlich nicht gibt. Frag nicht, woher.',
  ],
  tarik: [
    'Tarik|Ich bin Tarik. Ich tanz nicht, ich wippe. Das ist ein Unterschied.',
    'Tarik|Rocco mixt einen Neonfizz, danach siehst du Farben, die es noch nicht gibt.',
    'Tarik|Einmal hat Brick einen Ritter rausgeworfen. Mit Rüstung. Durchs Fenster. Es gibt kein Fenster.',
  ],
  bodo: [
    'Bodo|Willkommen in der BEIZ! Früher war das eine ehrliche Kneipe. Dann kamen Brick und der DJ.',
    'Bodo|Die Lichter an der Decke? Hat der DJ mitgebracht. Ich versteh sie nicht, aber sie sind bunt.',
    'Bodo|Mein Würfeltisch ist jetzt Veras Kartentisch. Fortschritt nennen die das.',
    'Bodo|Wenn du Ärger machst, kümmert sich Brick. Wenn Brick Ärger macht, kümmert sich niemand.',
  ],
};

/** Nach Bricks Tod: Lio kann die BEIZ in seinem Namen zum Club machen. */
function talkBodoClub() {
  const S = game.S,
    f = S.flags;
  if (f.brick_club)
    return say([
      'Bodo|' +
        pick('bodo_club', [
          'Seit an der Tür „BRICKS“ steht, kommen doppelt so viele Leute. Und alle tragen Sonnenbrillen.',
          'Ich hab sein Bild über die Bar gehängt. Er schaut streng. Die Gäste benehmen sich jetzt.',
          'Der DJ spielt jeden Abend um Mitternacht ein Lied für ihn. Ganz laut.',
        ]),
    ]);
  ask(
    'Bodo',
    'Brick kommt nicht wieder, oder? Ich hab es an deinem Gesicht gesehen. Er wollte immer einen richtigen Club. Für 100 Funken machen wir die BEIZ zu seinem.',
    ['In Bricks Namen eröffnen (100)', 'Noch nicht'],
    (k) => {
      if (k)
        return say([
          'Bodo|Lass dir Zeit. Die Tür bleibt offen. Das hätte er so gewollt. Nein, hätte er nicht. Aber trotzdem.',
        ]);
      if (S.sparks < price(100))
        return say(['Bodo|Hundert. Er hätte gesagt: „Nicht neunzig, nicht bald. Hundert.“']);
      S.sparks -= price(100);
      f.brick_club = 1;
      sfx.secret();
      store();
      say([
        '|Bodo schraubt das alte Schild ab. Darunter malt er mit Neonfarbe: BRICKS.',
        'Bodo|Und hier, an die Tür: „Dresscode: Sonnenbrille.“ Er hätte gelacht.',
        '|Die Musik wird lauter. Irgendwo in der Menge hebt jemand ein Glas.',
      ]);
    },
  );
}

/** Antworten der Bewohner aus diesem Modul. Liefert true, wenn hier geantwortet wurde. */
export function talkHouse(n) {
  if (talkGuest(n)) return true;
  if (n.id === 'brick') return (talkBouncer(), true);
  if (n.id === 'bodo' && game.S.flags.brick_dead) return (talkBodoClub(), true);
  if (n.id === 'rocco') return (talkBar(), true);
  if (talkBeiz(n, talkDj)) return true;
  if (n.id === 'vera') return (useProp('cards'), true);
  if (n.id === 'greta') return (talkGreta(), true);
  if (n.id === 'wenna') return (talkWenna(), true);
  if (n.id === 'oswin') return (talkOswin(), true);
  if (LINES[n.id]) {
    return gossip(n.id, LINES[n.id]);
  }
  return false;
}

function talkBar() {
  const S = game.S,
    f = S.flags;
  const drink = (cost, amt, secs, line) => () => {
    // VIP: der erste Drink geht aufs Haus
    if (f.vip === 1) {
      f.vip = 2;
      S.sparks += cost;
    }
    barDrink(cost, amt, secs, line);
  };
  ask(
    'Rocco',
    pick('rocco', [
      'Was darf’s sein? Du hast ' + S.sparks + ' Funken.',
      'Durst? Ich hab Sachen, die gibt’s erst in ein paar hundert Jahren. Du hast ' +
        S.sparks +
        ' Funken.',
      'Bar ist offen. ' + S.sparks + ' Funken in der Tasche, seh ich.',
    ]),
    ['Funkelmet – 5', 'Moorbräu – 12', 'Neonfizz – 20', 'Roccos Spezial – 30', 'Nichts'],
    (k) =>
      [
        drink(5, 4, 10, '|Süß wie Honig, warm wie ein Leuchtfeuer. Das tut gut.'),
        drink(12, 40, 20, '|Dunkel wie der Moorgrund. Die Welt fängt an zu schaukeln.'),
        drink(
          20,
          40,
          30,
          '|Es blubbert, es leuchtet, es schmeckt nach … Zukunft? Alles dreht sich.',
        ),
        () => {
          // Roccos Spezial: sofort der volle Mix
          game.beizDrinks = Math.max(game.beizDrinks || 0, 2);
          drink(30, 20, 40, 'Rocco|Frag nicht, was drin ist. Ich weiß es selber nicht.')();
        },
        () => say(['Rocco|Wasser gibt’s auch. Aus dem Brunnen. Kostenlos. Langweilig.']),
      ][k](),
  );
}

const TRACKS = ['club', 'club2', 'vil'];
function talkDj() {
  const list = [...TRACKS, ...ownedTracks()],
    i = (list.indexOf(game.djTrack || 'club') + 1) % list.length;
  game.djTrack = list[i];
  playSong(game.djTrack);
  sfx.secret();
  say([
    'Dr. Munti|' +
      {
        club: 'Nächster Track: „Funkenflug“, Remix aus dem Jahr 3000! Hände hoch!',
        club2: 'Jetzt was Tiefes. Bass wie ein Golem, der Treppen läuft.',
        vil: 'Retro-Runde! Das Dorflied, nur … lauter.',
        club3: '„Sperrstunde“. Wer jetzt noch steht, hat nichts verstanden.',
        club4: '„Dale, Mark“. Es tut mir leid. Für alle.',
      }[game.djTrack],
  ]);
}

function talkGreta() {
  const S = game.S;
  ask('Greta', pick('greta', LINES.greta).split('|')[1], ['Apfel – 3', 'Nichts'], (k) => {
    if (k) return;
    if (S.sparks < 3) return say(['Greta|Drei Funken. Für dich auch nicht zwei.']);
    S.sparks -= 3;
    heal(0.2);
    sfx.pick();
    store();
    say(['|Knackig und frisch. Das tut gut.']);
  });
}

/** Heilerin Wenna: verbindet umsonst, Tränke kosten. */
function talkWenna() {
  const S = game.S,
    cost = price(25);
  const hurt = S.hp < S.max;
  ask(
    'Wenna',
    pick('wenna', [
      hurt ? 'Setz dich. Du blutest mir auf den Boden.' : 'Heil wie ein Ei. Das bleibt nicht so.',
      'Ich flicke, was die Wildnis übrig lässt. Meistens.',
      'Kräuter vom Moorrand. Die guten wachsen da, wo keiner hingeht.',
    ]),
    ['Verbinden', 'Heiltrank – ' + cost, 'Nichts'],
    (k) => {
      if (k === 0) {
        const sick = game.P.poison > 0;
        if (!hurt && !sick)
          return say(['Wenna|Da ist nichts zu verbinden. Komm wieder, wenn es wehtut.']);
        S.hp = S.max;
        game.P.poison = 0;
        sfx.secret();
        store();
        return say([
          '|Wenna wäscht die Wunden mit etwas, das brennt wie Feuer. Dann ist es vorbei. Leben voll.',
          'Wenna|Kostet nichts. Ich hab schon zu viele begraben, die zu stolz zum Fragen waren.',
        ]);
      }
      if (k !== 1) return;
      if (S.pots >= potMax())
        return say(['Wenna|Deine Taschen sind voll. Trink erst mal, was du hast.']);
      if (S.sparks < cost)
        return say(['Wenna|' + cost + ' Funken. Die Kräuter pflücken sich nicht allein.']);
      S.sparks -= cost;
      S.pots++;
      sfx.pick();
      store();
      say(['|Ein Heiltrank, bitter und grün. (' + S.pots + '/' + potMax() + ')']);
    },
  );
}

/** Oswin im Archiv: erzählt, was die Wärter aufgeschrieben haben – je nach Fortschritt. */
function talkOswin() {
  const S = game.S,
    d = S.done,
    lines = [
      'Oswin|Jedes Buch hier hat einer geschrieben, der nicht mehr lebt. Lies leise.',
      'Oswin|Die Wärter hüteten die Flammen, lange bevor es das Dorf gab. Wir sind nur die, die übrig sind.',
    ];
  if (!S.flags.c0_night)
    lines.push(
      'Oswin|Die Nacht ist unruhig. In den alten Büchern steht, was das heißt. Ich hoffe, sie irren sich.',
    );
  else
    lines.push(
      'Oswin|Seit jener Nacht ist das Grau in den Straßen. Ich schreibe auf, wer es zuerst gesehen hat. Die Liste wird lang.',
    );
  if (d.moss || d.dune || d.tide)
    lines.push(
      'Oswin|Ein Leuchtfeuer zurück. Ich habe es eingetragen, mit deinem Namen. Tinte ist geduldig, aber sie vergisst nichts.',
    );
  if (d.moss && d.dune && d.tide)
    lines.push(
      'Oswin|Drei Flammen. Weiter haben es die Wärter in keinem Buch geschafft. Ab hier sind die Seiten leer.',
    );
  if (d.ash)
    lines.push(
      'Oswin|Die Asche hat keine Bücher. Wer dort war, schreibt nicht mehr. Du schon. Vergiss das nicht.',
    );
  say([pick('oswin', lines)]);
}

/** Möbel benutzen. */
export function useProp(kind) {
  const S = game.S;
  if (kind === 'boat')
    return (
      say([
        S.flags.c0_night
          ? '|Das alte Boot. Aldren hat es nie weggeworfen. „Es hat mir etwas Gutes gebracht“, hat er immer gesagt.'
          : '|Ein altes Boot mit einem Loch im Rumpf. Darin hat Aldren dich gefunden, vor fünfzehn Jahren. Es ist kleiner, als du dachtest.',
      ]),
      true
    );
  if (kind === 'grave')
    return (
      say(
        S.flags.c0_night
          ? [
              '|Aldrens Grab. Steine vom Strand, darauf seine Laterne. Ysolde zündet sie jeden Abend an.',
              '|Von hier sieht man das ganze Meer. Es ist sein Platz geblieben.',
            ]
          : [
              '|Aldrens Bank. Von hier sieht man das ganze Meer. Weit draußen treiben graue Flecken, wie Löcher in einem Bild.',
            ],
      ),
      true
    );
  if (kind === 'missing') return missingBoard();
  if (kind === 'fire') return stoneFire();
  if (kind === 'valve') return steamValve();
  if (kind === 'code') return cityTerminal();
  if (kind.startsWith('scrolls:')) return (scrollsLook(kind.slice(8)), true);
  if (kind.startsWith('bridge:')) return (bridgeLook(kind.slice(7)), true);
  if (kind.startsWith('museum:')) return (museumPiece(+kind.slice(7)), true);
  if (kind === 'bed') {
    S.hp = S.max;
    game.P.poison = 0;
    store();
    sfx.secret();
    say(['|Du legst dich kurz hin … und wachst ausgeruht auf. Leben voll, Spiel gespeichert.']);
    return true;
  }
  if (kind === 'stove') {
    if (S.hp >= S.max) return (say(['|Die Suppe riecht gut. Du bist aber gerade satt.']), true);
    heal(0.35);
    sfx.pick();
    say(['|Kartoffelsuppe mit zu viel Pfeffer. Das wärmt richtig.']);
    return true;
  }
  if (kind === 'slots') return (openMinigame('slots'), true);
  if (kind === 'boxsack') return (punchBag(), true);
  if (kind === 'prizes') return (prizeShelf(), true);
  if (kind === 'cards') return (openMinigame('cards'), true);
  return false;
}
