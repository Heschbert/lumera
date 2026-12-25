/**
 * Kapitel 3 „Die Sturmlaterne“ in Kap Weißwind: Lio heuert bei der Schmugglerin
 * Maren an, sammelt drei Teile einer Ordenskarte, Brick liest sie, und vor der
 * Nebelgrotte wartet Admiralin Varga mit ihrem Schattenkern. Dazu Talias
 * Schwester, Sabias Gewürzstand, Leonas Erfindungen und die Navigationsprüfung.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { choose, consequence, price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { SEA_GATE } from '../world/sea.js';
import { mapParts } from './quests.js';
import { CB } from '../world/tiles.js';
import { pick } from './house.js';
import { gossip, gossipTurn } from './gossip.js';
import { heal, stat } from './progress.js';
import { ally, joinCompanion, leaveCompanion } from './companions.js';
import { diaryPage } from './diary.js';
import { payPrice, priceHint } from './memory.js';
import { CREW, tooLate } from './sinking.js';

const LINES = {
  brannelli: [
    'Brannelli|Ich gieße Glocken und Kanonen. Die Glocken klingen schöner. Die Kanonen lauter.',
    'Brannelli|Bronze ist was für Großväter. Ich arbeite mit Eisen – und manchmal mit Glück.',
    'Brannelli|Das Kontor zahlt gut. Die Kaufleute wollen alles in Kisten: Pfeffer, Seide, sogar Kartoffeln.',
  ],
  liana: [
    'Liana|Ich zeichne Seekarten. Wo noch keiner war, male ich ein Seeungeheuer hin. Das ist Tradition.',
    'Liana|Die Welt ist rund! Ich habe es ausgerechnet. Mit einer Orange und viel Geduld.',
    'Liana|Jede Karte hat einen Fehler. Meiner ist Absicht. So erkenne ich, wer bei mir abschreibt.',
    'Liana|Siehst du den Fleck auf meiner Karte? Das ist kein Seeungeheuer. Das ist Kaffee. Glaube ich.',
  ],
  grumo: [
    'Grumo|Ahoi! Ich bin Grumo, Matrose. Ich kann jeden Knoten. Außer den in meinem Magen bei Sturm.',
    'Grumo|Mein Bruder Henk ist auf dem Flaggschiff. Er steht drüben auf der Tafel. Das hat nichts zu bedeuten. Gar nichts.',
    'Grumo|Zitronen essen! Sonst fallen dir auf See die Zähne aus. Sagt der Schiffsarzt.',
    'Grumo|Ich hab ein Herz auf den Arm tätowiert. Es sollte ein Anker werden. Der Kahn hat gewackelt.',
  ],
  pimo: [
    'Pimo|Ich werde Schiffsjunge auf der „Morgenstern“! Wenn ich groß genug bin. Und schwimmen kann.',
    'Pimo|Leona hat mir ein Fernrohr gebaut! Damit sehe ich bis zum Leuchtturm. Der ist aber sowieso nah.',
    'Pimo|Die Piraten im Wald sind gar nicht so gefährlich. Nur ein bisschen. Und ziemlich laut.',
  ],
  brick: [
    'Brick|Schiffskoch. Ja, wirklich. Die Suppe heißt „Überraschung“. Die Überraschung ist, dass sie essbar ist.',
    'Brick|Ein Schiff ist wie ein Club: eng, laut, und irgendwer wird immer seekrank.',
    'Brick|Die Piraten wollten mich anheuern. Als Türsteher für ihr Schiff. Schiffe haben keine Türen, hab ich gesagt.',
    'Brick|Leona hat mein Telefon auseinandergenommen. Sie sagt, es sei „Zauberei ohne Zahnräder“.',
  ],
};

/** Grumo, nachdem das Flaggschiff gebrochen ist. */
const GRUMO_AFTER = [
  {
    if: 'sea_s_henk',
    p: [
      'Grumo|Henk schnarcht wieder so laut, dass die Möwen wegfliegen. Mein Bruder. Danke, Junge. Danke.',
    ],
  },
  {
    if: 'sea_s_henk',
    p: [
      'Grumo|Ich lasse ihn jetzt immer zuerst essen. Er merkt es nicht. Er denkt, ich mache Diät.',
    ],
  },
  {
    if: '!sea_s_henk',
    p: [
      'Grumo|Henk konnte jeden Knoten. Außer dem letzten. … Lass mich ein bisschen aufs Wasser schauen, ja?',
    ],
  },
  {
    if: '!sea_s_henk',
    p: [
      'Grumo|Du hast es versucht. Ich weiß das. Frag mich an einem anderen Tag, ob ich es glaube.',
    ],
  },
];

/** Gespräche der Seefahrt. Liefert true, wenn hier geantwortet wurde. */
export function talkSea(n) {
  const f = game.S.flags;
  if (n.id === 'marena') return (talkMaren(), true);
  if (n.id === 'jonte') return (talkJonte(), true);
  if (n.id === 'varga') return (talkVarga(), true);
  if (n.id === 'nerea') return (talkNerea(), true);
  if (n.id === 'brick') return (talkBrick(), true);
  if (n.id === 'ottavio') return (talkOttavio(), true);
  if (n.id === 'sabia') return (talkSabia(), true);
  if (n.id === 'leona') return (talkLeona(), true);
  if (CREW.some((c) => c.id === n.id)) return (talkCrew(n), true);
  // Bricht das Flaggschiff, ist Grumos Bruder gerettet oder ertrunken: nichts Lustiges mehr von vorher
  if (n.id === 'grumo' && f.sea_lost) return gossip('grumo', GRUMO_AFTER);
  if (LINES[n.id]) return gossip(n.id, LINES[n.id]);
  return false;
}

/** Ankunft: grauer Nebel über dem Meer, kein Schiff läuft mehr aus. */
export function seaArrive() {
  const f = game.S.flags;
  if (f.sea_arr) return;
  f.sea_arr = 1;
  store();
  const first = [
    '|Teer. Salz. Ein Hafen voller Schiffe – und keins davon hat die Segel gesetzt.',
    '|Draußen auf dem Meer liegt eine graue Wand. Kein Nebel, wie du ihn kennst. Er bewegt sich gegen den Wind.',
  ];
  const lines = [
    'Grumo|Das Graue Meer. Wer hineinfährt, kommt nicht zurück. Sogar die Admiralin ist mit der ganzen Flotte darin verschwunden.',
    'Grumo|Nur eine fährt noch raus: Maren, die Schmugglerin. Unten am Steg. Die ist entweder mutig oder verrückt.',
  ];
  if (ally('talia') && f.talia_hurt)
    lines.push(
      'Talia|(Sie starrt auf eine Galeere im Hafen, die Hand auf der verbundenen Schulter.) Lio … da. Auf der Ruderbank. Das ist Nerea. Meine Schwester.',
    );
  // erst hinsehen, dann reden: Schiffe am Kai, dahinter die Nebelwand
  game.camFocus = { x: 53 * 16, y: 33 * 16 };
  say(first, () => {
    game.camFocus = null;
    say(lines);
  });
}

function talkMaren() {
  const S = game.S,
    f = S.flags;
  if (!f.sea_met) {
    f.sea_met = 1;
    store();
    return say([
      'Maren|Maren. Kapitänin der „Morgenstern“. Schmugglerin, sagen die Leute. Ich sage: Händlerin ohne Papiere.',
      'Maren|Du willst ins Graue Meer? Gut. Ich auch. Die Admiralin hat die ganze Flotte hineingeführt, und meine Mannschaft hat Brüder auf diesen Schiffen.',
      'Maren|Aber ohne Karte finde ich das Flaggschiff nie. Es gibt eine alte Karte, in drei Teile gerissen. Die Fischer erzählen davon.',
      'Maren|Ein Teil liegt beim alten Leuchtturm, einer bei den Wracks, einer in der Perlentaucher-Bucht. Bring sie meinem Koch. Er sagt, er kann Karten lesen. Und kochen.',
    ]);
  }
  if (!f.sea_map)
    return say([
      'Maren|' +
        pick('maren_map', [
          `Kartenteile: ${mapParts(S)} von 3. Der Nebel wartet nicht ewig.`,
          'Jonte, mein Erster Maat, hat die Segel schon geflickt. Wir brauchen nur noch den Weg.',
          'Mein Koch steht beim Steg. Groß, Anzug, Sonnenbrille. Nachts. Frag nicht.',
        ]),
    ]);
  if (!S.done.nebel)
    return say([
      'Maren|Die Karte zeigt in die Nebelgrotte im Norden. Dort liegt das Flaggschiff fest, zwischen den Felsen.',
      'Maren|Der Schlagbaum ist offen. Geh vor. Ich bringe die „Morgenstern“ so nah ran, wie ich kann.',
    ]);
  if (!f.sea_end) return seaFinale();
  say([
    'Maren|' +
      pick('maren_end', [
        f.sea_lost
          ? 'Keiner singt ein Lied über diese Nacht. Aber alle wissen, dass du gelaufen bist.'
          : 'Die Sturmlaterne brennt. Die Fischer singen schon Lieder über dich. Schiefe Lieder.',
        f.jonte_gone
          ? 'Jonte ist fort. Ich habe ihm nie gesagt, dass er der beste Maat war, den ich je hatte.'
          : 'Jonte und seine Mutter reden. Stundenlang. Ich glaube, das tut beiden gut.',
      ]),
  ]);
}

function talkJonte() {
  const f = game.S.flags;
  if (!f.sea_jonte) {
    f.sea_jonte = 1;
    store();
    return say([
      'Jonte|Jonte. Erster Maat. Ich rede nicht viel.',
      '|An seinem Gürtel hängt ein alter Kompass. In den Deckel ist etwas eingraviert: „Für Jonas. Komm immer heim. – Mama“.',
      '|„Jonas?“',
      'Jonte|Hieß ich mal. Bin vor zehn Jahren über Bord gegangen. Maren hat mich rausgefischt. Seitdem bin ich Jonte. Jonas ist ertrunken.',
    ]);
  }
  if (f.sea_varga && f.varga_alive)
    return say([
      pick('jonte_mum', [
        'Jonte|Zehn Jahre. Und sie hat jeden Tag gesucht. Ich wusste das nicht.',
        'Jonte|Sie nennt mich Jonas. Ich lasse sie.',
      ]),
    ]);
  say([
    pick('jonte_idle', [
      'Jonte|Der Nebel riecht nach nichts. Das ist das Schlimmste.',
      'Jonte|Maren sagt, du hast Glück. Ich sage, du hast Freunde. Das ist besser.',
    ]),
  ]);
}

/** Brick als Schiffskoch: liest die Ordenskarte, als hätte er sie selbst gezeichnet. */
function talkBrick() {
  const S = game.S,
    f = S.flags;
  if (f.sea_met && !f.sea_map && mapParts(S) >= 3) {
    f.sea_map = 1;
    for (const [x, y] of SEA_GATE) setTile(game.over, x, y, CB);
    sfx.flame();
    game.shake = 0.2;
    store();
    return say([
      '|Du legst die drei Teile vor Brick auf ein Fass. Sie passen genau. In der Ecke: eine eingeritzte Flamme und ein verblasstes „B.“, dreihundert Jahre alt.',
      'Brick|Nordnordost durch die Klippen, an der zweiten Felsnase rechts, gegen die Strömung halten.',
      '|„Du liest die Karte, als hättest du sie selbst gezeichnet.“',
      'Brick|Ich lese viel. Und das B? Gibt viele Bs. Bäcker, Bootsleute. Raus mit dir, der Schlagbaum ist offen.',
    ]);
  }
  if (f.sea_met && !f.sea_map)
    return say([
      `Brick|Kartenteile? Bring mir alle drei. Mit einem halben Ozean kann ich nichts anfangen. (${mapParts(S)}/3)`,
    ]);
  gossip('brick', LINES.brick);
}

/** Die geretteten Männer am Kai. */
function talkCrew(n) {
  if (gossipTurn(n.id)) return;
  say([
    pick(
      'crew_' + n.id,
      {
        broder: [
          'Broder|Vierzig Jahre Steuermann, und dann rettet mich einer, der das Schwert hält wie ein Ruder.',
          'Broder|Ich habe die Laterne ausgehen sehen. So eine Dunkelheit gibt es sonst nicht.',
        ],
        henk: [
          'Henk|Grumo hat geweint. Er sagt, das war die Zwiebel. Welche Zwiebel?',
          'Henk|Drei Schläge. Ich hab mitgezählt. Beim dritten hab ich wieder Luft bekommen.',
        ],
        tjark: [
          'Tjark|Ich bin elf! Ich hatte überhaupt keine Angst. … Bleibst du noch kurz hier?',
          'Tjark|Wenn ich groß bin, renne ich auch zu Leuten hin statt weg.',
        ],
      }[n.id],
    ),
  ]);
}

/** Die Tafel am Kai: vorher Vermisste, danach, wer zurückkam. */
export function missingBoard() {
  const f = game.S.flags;
  say([
    f.sea_lost
      ? 'Tafel am Kai|' +
        CREW.map((c) => (f['sea_s_' + c.id] ? `${c.name}: ZURÜCK` : `${c.name}, ${c.job} †`)).join(
          ' · ',
        )
      : 'Tafel am Kai|VERMISST, Flotte der Admiralin: ' +
        CREW.map((c) => `${c.name}, ${c.job}`).join(' · '),
  ]);
  return true;
}

/** Admiralin Varga vor der Nebelgrotte: Wahrheit oder Schweigen. */
export function talkVarga() {
  const S = game.S,
    f = S.flags;
  const truth = f.an_truth
    ? 'Die Wahrheit hat schon einmal viel gekostet. Ich sage sie trotzdem.'
    : 'Ihr die Wahrheit über Jonte sagen';
  say(
    [
      '|Eine Frau in grauer Uniform steht vor dem Bug ihres Schiffs, als hätte sie auf dich gewartet. In ihrer Brust pocht ein schwarzer Kern.',
      'Varga|Admiralin Varga. Kehr um, Junge. Das Graue Meer gehört mir. Es hat mir versprochen, meinen Sohn zurückzugeben.',
      'Varga|Zehn Jahre. Jonas war zwölf, als ihn die Welle holte. Der Mann in Schwarz sagt: Füttere das Meer mit Licht, und es gibt ihn frei.',
      '|Du denkst an den Kompass an Jontes Gürtel. „Für Jonas. Komm immer heim.“',
    ],
    () =>
      ask(
        '',
        'Varga zieht den Säbel. Der Kern pocht im Takt ihres Herzens.' + priceHint('varga'),
        [
          { t: truth, tone: 'ehrlich' },
          { t: 'Schweigen und kämpfen', tone: 'hart' },
        ],
        (k) => {
          f.sea_varga = 1;
          choose('sea_varga', k, {
            t: 'Admiralin Varga trug einen Schattenkern. Sie suchte ihren Sohn im Grauen Meer.',
            k:
              k === 0
                ? 'Du hast ihr die Wahrheit über Jonte gesagt.'
                : 'Du hast geschwiegen und gekämpft.',
            tone: k === 0 ? 'ehrlich' : 'hart',
            light: k === 0 ? (f.an_truth ? 3 : 2) : 0,
            shadow: k === 1 ? 2 : 0,
            npc: 'varga',
          });
          if (k === 0) {
            f.varga_alive = 1;
            consequence(
              'sea_varga',
              'Varga hat den Kern freiwillig abgelegt. Jonte musste sich seiner Mutter stellen – und ist an Bord der „Morgenstern“ geblieben.',
            );
          } else {
            f.varga_dead = 1;
            consequence(
              'sea_varga',
              'Varga ist im Kampf gestorben. Als Jonte erfuhr, wer sie war, hat er Marens Schiff verlassen.',
            );
          }
          store();
          say(
            k === 0
              ? [
                  '|„Dein Sohn lebt. Er heißt jetzt Jonte. Er ist Erster Maat auf der ‚Morgenstern‘. Er trägt deinen Kompass.“',
                  'Varga|… Lüg nicht. Lüg mich nicht an.',
                  '|Ihr Säbel zittert. Dann fällt er auf die Planken.',
                  'Varga|Der Kompass. Den habe ich ihm geschenkt. Oh, ich Närrin. Eine Mutter erkennt ihr Kind. Immer.',
                  '|Sie greift sich an die Brust und reißt den Kern heraus. Er zischt, windet sich – und gleitet ins Wasser der Grotte.',
                  'Varga|Er ist nicht fort. Er ist hinab in die Tiefe. Dort unter meinem Schiff wartet er. Ich kann ihn nicht aufhalten. Du schon.',
                ]
              : [
                  '|Du sagst nichts. Du ziehst das Schwert.',
                  '|Varga kämpft wie jemand, der nichts mehr zu verlieren hat. Am Ende liegt sie auf den nassen Planken.',
                  'Varga|Jonas … ich hab dich gesucht …',
                  '|Der Kern löst sich aus ihrer Brust und gleitet ins Wasser der Grotte. Tief unten, unter dem Flaggschiff, wartet er.',
                ],
            () => k === 0 && payPrice('varga', () => {}),
          );
        },
      ),
  );
}

/** Nach dem Schattenkraken: zu spät (Story S5), dann eine Seite aus Elias' Tagebuch. */
export function krakenScene(done) {
  tooLate(() =>
    diaryPage(
      3,
      done,
      '|Zwischen den Trümmern treibt ein Blatt Papier. Es ist trocken. Kein Tropfen hat es berührt.',
    ),
  );
}

/** Nerea, Talias Schwester, rudert auf einer Galeere im Hafen. */
function talkNerea() {
  const S = game.S;
  const talia = ally('talia');
  if (!talia)
    return say([
      'Nerea|(Eine junge Frau an der Ruderbank, eine Kette am Fuß.) Geh weiter, Fremder. Hier gibt es nichts zu sehen.',
    ]);
  const opts = [`Sie freikaufen (${price(60)} Funken)`];
  const acts = [
    () => {
      if (S.sparks < price(60))
        return say([
          'Aufseher|Das reicht nicht. Ruderer sind teuer. Vor allem die, die nicht jammern.',
        ]);
      S.sparks -= price(60);
      freeSister('Du zählst dem Aufseher die Funken in die Hand. Er schließt die Kette auf.');
    },
  ];
  if (ally('talia')) {
    opts.push('Talia die Kette sprengen lassen');
    acts.push(() =>
      freeSister(
        'Talia packt die Kette mit beiden Händen. Ein Ruck, ein Knall – das Glied bricht. Der Aufseher sieht ihren Blick und tritt einen Schritt zurück.',
      ),
    );
  }
  opts.push('Später');
  acts.push(() => say(['Nerea|Später. Das sagen alle.']));
  ask(
    'Nerea',
    'Talia? … Talia! Du lebst! Sie haben gesagt, du bist in der Arena gestorben.',
    opts,
    (k) => acts[k](),
  );
}

function freeSister(how) {
  const f = game.S.flags;
  f.sea_sister = 1;
  sfx.secret();
  store();
  say([
    '|' + how,
    'Nerea|Talia …',
    'Talia|Ich hab dir versprochen, dass ich dich hole. Hat nur ein paar hundert Jahre gedauert. Gefühlt.',
    'Talia|(Leise zu dir.) Danke, Lio. Das vergesse ich dir nie.',
    '|Nerea bleibt in Kap Weißwind. Leona braucht jemanden mit starken Armen in der Werkstatt.',
  ]);
}

/** Zurück bei Maren: Abschied von Kap Weißwind, Maren kommt mit, vielleicht geht jemand. */
function seaFinale() {
  const S = game.S,
    f = S.flags;
  f.sea_end = 1;
  S.sparks = Math.min(9999, S.sparks + 100);
  S.shards += 1;
  const saved = CREW.filter((c) => f['sea_s_' + c.id]).length;
  const lines = f.sea_lost
    ? [
        'Maren|Die Laterne ist aus, und der Nebel bleibt. Du bist zu spät gekommen. Ich auch.',
        saved === 3
          ? 'Maren|Aber drei Männer sitzen in der Küche meines Kochs und essen seine Suppe. Freiwillig. Das warst du.'
          : saved
            ? 'Maren|Nicht alle sind zurück. Ich habe die Namen auf der Tafel selbst durchgestrichen. Es war nicht deine Hand, die losgelassen hat.'
            : 'Maren|Ich habe die drei Namen auf der Tafel durchgestrichen. Frag mich nicht, wie das geht.',
      ]
    : [
        'Maren|Die Sturmlaterne brennt wieder. Der Nebel zieht sich zurück, und eins nach dem anderen tauchen die Schiffe auf.',
      ];
  if (f.varga_dead) {
    f.jonte_gone = 1;
    lines.push(
      '|Am Steg steht Jonte mit einem Seesack. Er hat es erfahren. Von wem, sagt er nicht.',
      'Jonte|Sie hat mich gesucht. Zehn Jahre. Und ich hab mich versteckt, und du hast geschwiegen.',
      'Jonte|Ich kann nicht mehr auf diesem Schiff sein. Leb wohl, Maren.',
      '|Er geht. Maren sieht ihm lange nach.',
    );
  } else
    lines.push(
      '|Am Steg stehen Jonte und Varga. Sie hält seine Hand und lässt sie nicht los.',
      'Varga|Danke, Lio. Ich schulde dir mehr als ein Schiff.',
    );
  lines.push(
    'Maren|Ich komme mit dir. Irgendwer muss ja wissen, wohin dieser Strudel eigentlich führt. Und ich mag keine Häfen.',
  );
  const leaving = ally('talia') && f.talia_hurt && !f.sea_sister;
  if (leaving)
    lines.push(
      'Talia|Lio. Die Galeere mit Nerea ist heute früh ausgelaufen. Ins offene Meer. Ich hab es vom Steg aus gesehen.',
      'Talia|Du hattest so viel zu tun. Ich weiß. Aber ich kann nicht mitkommen. Ich muss sie finden. Allein.',
      '|Talia geht den Steg hinunter, ohne sich umzudrehen. Ihr Schild schlägt bei jedem Schritt gegen ihre verletzte Schulter.',
    );
  lines.push(
    'Maren|Nimm 100 Funken und einen Lichtsplitter. Ehrlich verdient. Fast.',
    '|Kapitel 3 ist abgeschlossen. Der Zeitstrudel führt dich jetzt weiter – in die Zeit von Dampf und Maschinen.',
  );
  say(lines, () => {
    joinCompanion('maren');
    if (leaving) {
      leaveCompanion('talia');
      consequence(
        'an_truth',
        'Aufruhr auf der Agora. Talia wurde verletzt. Weil ihre Schwester nicht frei kam, hat sie dich in Kap Weißwind verlassen.',
      );
    }
    sfx.secret();
    store();
    say(['|Maren schließt sich dir an. Ihr Schiff liegt bereit, wann immer du sie brauchst.']);
  });
}

function talkOttavio() {
  const S = game.S;
  if (S.flags.sea_nav)
    return say([
      'Ottavio|' +
        pick('ottavio_end', [
          'Dein Seepatent ist gültig. Gestempelt, unterschrieben, gesiegelt. Dreifach.',
          'Ich habe dein Patent eingerahmt. Also die Abschrift. Das Original gehört dir.',
        ]),
    ]);
  ask(
    'Ottavio',
    'Hafenamt Kap Weißwind. Navigationsprüfung fürs Seepatent! Die Sterne zeigen einen Kurs – du steuerst ihn nach. Drei Runden. Bereit?',
    ['Prüfung starten', 'Später'],
    (k) => {
      if (k === 0) openMinigame('stars', navPassed);
      else say(['Ottavio|Wie du willst. Das Hafenamt hat Zeit. Das Hafenamt hat immer Zeit.']);
    },
  );
}

/** Prüfung bestanden: Seepatent und eine Belohnung vom Hafenamt. */
function navPassed() {
  const S = game.S;
  S.flags.sea_nav = 1;
  S.sparks = Math.min(9999, S.sparks + 40);
  sfx.flame();
  store();
  say([
    'Ottavio|Bestanden! Hiermit erhältst du das Seepatent von Kap Weißwind. Stempel … Stempel … und noch ein Stempel.',
    'Ottavio|Das Hafenamt zahlt Lotsen eine Prämie. 40 Funken. Ordentlich quittiert.',
  ]);
}

/** Sabia: Gewürzstand mit Zitronen, Pulverfässchen und Armbrustbolzen. */
function talkSabia() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Sabia|Zu wenig, mein Lieber. Pfeffer ist teurer als Gold!']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('sabia_thx', [
        'Sabia|Frisch aus fernen Ländern! Na gut, aus dem Lagerhaus.',
        'Sabia|Beehre uns bald wieder. Wir haben jeden Tag neue Kisten.',
      ]),
    ]);
  };
  opts.push('Zitronen und Schiffszwieback (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Pulverfässchen – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Armbrustbolzen – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Plaudern');
  acts.push(() => gossip('sabia'));
  opts.push('Nur schnuppern');
  acts.push(() => say(['Sabia|Riech ruhig. Zimt, Nelke, Muskat. Das Riechen ist umsonst.']));
  ask(
    'Sabia',
    pick('sabia_hi', [
      `Gewürze aus aller Welt! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Pfeffer, Zitronen, Pulver! ${S.sparks} Funken – das reicht für etwas Feines.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Leona: Erfinderin. Erzählt von ihren Plänen (und verrät einen Tipp). */
function talkLeona() {
  const S = game.S;
  if (!S.flags.sea_leona) {
    S.flags.sea_leona = 1;
    store();
    return say([
      'Leona|Vorsicht, nicht auf die Zahnräder treten! Ich bin Leona, Erfinderin.',
      'Leona|Ich arbeite an einer Flugmaschine. Sie fliegt schon fast. Also … sie fällt sehr elegant.',
      'Leona|Ein Tipp für die Navigationsprüfung: Sag dir die Richtungen leise vor. „Nord, Nord, West …“ Das hilft dem Kopf.',
    ]);
  }
  say([
    'Leona|' +
      pick('leona', [
        'Wenn man Wasser genug erhitzt, entsteht Dampf. Und Dampf hat Kraft! Damit könnte man … ach, eines Tages.',
        'Mein Taucheranzug ist fast fertig. Er ist nur noch ein bisschen undicht. Und schwer. Und rostig.',
        'Ich habe eine Uhr gebaut, die auch auf See richtig geht. Damit weiß man, wo man ist! Ungefähr.',
        'Pimos Fernrohr war mein bisher bestes Werk. Er sieht jetzt Sterne, Schiffe – und meine Fehler.',
      ]),
  ]);
}
