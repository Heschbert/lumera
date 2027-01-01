/**
 * Kapitel 3 „Die Sturmlaterne“ in Kap Weißwind: Lio heuert bei der Schmugglerin
 * Maren an, sammelt drei Teile einer Ordenskarte, Brick liest sie, und vor der
 * Nebelgrotte wartet Admiralin Varga mit ihrem Schattenkern. Dazu Talias
 * Schwester, Sabias Gewürzstand, Leonas Erfindungen und die Navigationsprüfung.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { consequence, price } from './choices.js';
import { game } from '../core/state.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { seaAt } from '../world/sea.js';
import { mapParts } from './quests.js';
import { pick } from './house.js';
import { gossip, news } from './gossip.js';
import { heal, stat } from './progress.js';
import { ally, joinCompanion, leaveCompanion } from './companions.js';
import { diaryPage } from './diary.js';
import { CREW, tooLate } from './sinking.js';
import { giveItem } from './items.js';
import { talkVarga } from './varga.js';
import { startVoyage } from './voyage.js';

const LINES = {
  grumo: [
    'Grumo|Ahoi! Ich bin Grumo, Matrose. Ich kann jeden Knoten. Außer den in meinem Magen bei Sturm.',
    'Grumo|Mein Bruder Henk ist auf dem Schiff der Admiralin. Es kam nie zurück. Sein Name steht drüben auf der Tafel der Vermissten.',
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
      'Grumo|Henk ist ertrunken. Er konnte jeden Knoten, den es gibt. … Lass mich ein bisschen aufs Wasser schauen, ja?',
    ],
  },
  {
    if: '!sea_s_henk',
    p: [
      'Grumo|Du hast versucht, Henk zu retten. Ich weiß das. Aber heute kann ich noch nicht darüber reden.',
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
    '|Du bist in der Zeit der Seefahrt. Alle Schiffe liegen im Hafen. Draußen auf dem Meer steht eine Wand aus grauem Nebel.',
  ];
  const lines = [
    'Grumo|Suchst du das große Feuer? Das ist bei uns eine Schiffslaterne: die Sturmlaterne. Sie hängt am Schiff von Admiralin Varga.',
    'Grumo|Seit sie grau brennt, liegt der Nebel auf dem Meer. Wer hineinfährt, kommt nicht zurück. Nur Kapitänin Maren traut sich noch. Sie steht unten am Steg.',
  ];
  if (ally('talia') && f.talia_hurt)
    lines.push(
      'Talia|(Sie zeigt auf ein Schiff im Hafen. Ihre Schulter ist verbunden.) Lio, da auf der Ruderbank! Das ist Nerea, meine Schwester. Sie liegt in Ketten.',
    );
  // erst hinsehen, dann reden: Schiffe am Kai, dahinter die Nebelwand
  const [cx, cy] = seaAt(53, 33);
  game.camFocus = { x: cx * 16, y: cy * 16 };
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
    const lines = [
      'Maren|Ich bin Maren, Kapitänin der „Morgenstern“. Du willst zur Sturmlaterne? Ich auch. Meine Mannschaft hat Brüder auf Vargas Schiff.',
      'Maren|Aber im Nebel finde ich das Schiff nur mit einer Karte. Mein Koch kann sie lesen, aber sie ist in drei Teile zerrissen.',
      'Maren|Ein Teil liegt am Leuchtturm, einer in der Perlentaucher-Bucht, einer auf einem Floß bei den Wracks. Bring sie meinem Koch am Steg.',
      'Maren|Nimm mein Sturmhorn mit. Sein Windstoß schiebt Boote und Flöße weg.',
    ];
    return say(lines, () => giveItem('horn'));
  }
  if (!f.sea_map)
    return say([
      'Maren|' +
        pick('maren_map', [
          `Du hast ${mapParts(S)} von 3 Kartenteilen. Ohne Karte finden wir Vargas Schiff nicht.`,
          'Jonte, mein Erster Maat, hat die Segel geflickt. Jetzt fehlt uns nur noch die Karte.',
          'Mein Koch steht beim Steg. Groß, Anzug, Sonnenbrille, auch nachts. Gib ihm die Kartenteile.',
        ]),
    ]);
  if (!f.sea_sail && !f.sea_varga)
    return ask(
      'Maren',
      'Die Karte ist fertig, die Segel sind gesetzt. Fahren wir in den Nebel zu Vargas Schiff?',
      ['Losfahren', 'Noch nicht'],
      (k) => (k === 0 ? startVoyage() : say(['Maren|Gut. Sag Bescheid, wenn du so weit bist.'])),
    );
  if (!S.done.nebel)
    return say([
      'Maren|Vargas Schiff liegt vor der Nebelgrotte im Norden. Geh durch den Schlagbaum und dann immer geradeaus.',
    ]);
  if (!f.sea_end) return seaFinale();
  say([
    'Maren|' +
      pick('maren_end', [
        f.sea_lost
          ? 'Die Laterne ist verloren. Aber alle hier wissen, dass du für die Männer auf dem Schiff dein Leben riskiert hast.'
          : 'Die Sturmlaterne brennt wieder. Die Fischer singen schon Lieder über dich. Schiefe Lieder.',
        f.jonte_gone
          ? 'Jonte ist fort. Ich habe ihm nie gesagt, dass er der beste Maat war, den ich je hatte.'
          : 'Jonte und seine Mutter reden jeden Tag miteinander. Ich glaube, das tut beiden gut.',
      ]),
  ]);
}

function talkJonte() {
  const f = game.S.flags;
  if (!f.sea_jonte) {
    f.sea_jonte = 1;
    store();
    return say([
      'Jonte|Ich bin Jonte, Marens Erster Maat.',
      '|An seinem Gürtel hängt ein alter Kompass. In den Deckel ist etwas eingraviert: „Für Jonas. Komm immer heim. Mama“.',
      '|Du fragst ihn, wer Jonas ist.',
      'Jonte|Ich. So hieß ich früher. Vor zehn Jahren bin ich vom Schiff meiner Mutter gefallen. Maren hat mich gerettet. Meine Mutter glaubt, ich bin ertrunken. Sag bitte keinem etwas.',
    ]);
  }
  if (f.sea_varga && f.varga_alive)
    return say([
      pick('jonte_mum', [
        'Jonte|Meine Mutter hat mich zehn Jahre lang gesucht, jeden Tag. Ich wusste das nicht.',
        'Jonte|Sie nennt mich wieder Jonas. Ich glaube, ich mag das.',
      ]),
    ]);
  say([
    pick('jonte_idle', [
      'Jonte|In diesem Nebel vergisst man, wohin man wollte. Und dann, wer man ist.',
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
    sfx.flame();
    game.shake = 0.2;
    store();
    return say([
      '|Die drei Teile passen zusammen. In der Ecke der Karte steht ein „B.“. Sie ist dreihundert Jahre alt.',
      'Brick|Der Weg zu Vargas Schiff: nach Nordnordost durch die Klippen, an der zweiten Felsnase rechts, dann gegen die Strömung halten.',
      'Brick|Das „B“? Das kann jeder gewesen sein. Sag Maren, dass wir losfahren können.',
    ]);
  }
  if (f.sea_met && !f.sea_map)
    return say([
      `Brick|Bring mir alle drei Kartenteile, dann sage ich euch den Weg zu Vargas Schiff. (${mapParts(S)}/3)`,
    ]);
  gossip('brick', LINES.brick);
}

/** Die geretteten Männer am Kai. */
function talkCrew(n) {
  if (news(n.id)) return;
  say([
    pick(
      'crew_' + n.id,
      {
        broder: [
          'Broder|Vierzig Jahre war ich Steuermann. Ohne dich wäre ich mit dem Schiff untergegangen. Danke.',
          'Broder|Ich habe gesehen, wie die Laterne ausging. So eine Dunkelheit gibt es sonst nicht.',
        ],
        henk: [
          'Henk|Grumo hat geweint, als ich vom Boot stieg. Er sagt, das war eine Zwiebel. Hier ist keine Zwiebel.',
          'Henk|Ich lag unter dem Mast und bekam keine Luft mehr. Dann hast du das Holz zerschlagen.',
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

/** Nach dem Schattenkraken: zu spät (Story S5), dann eine Seite aus Elias' Tagebuch. */
export function krakenScene(done) {
  tooLate(() =>
    diaryPage(
      3,
      done,
      '|Zwischen den Trümmern treibt ein Blatt Papier. Seltsam: Es ist ganz trocken. Es kommt wohl aus einer anderen Zeit.',
    ),
  );
}

/** Nerea, Talias Schwester, rudert auf einer Galeere im Hafen. */
function talkNerea() {
  const S = game.S;
  const talia = ally('talia');
  if (!talia)
    return say([
      'Nerea|(Eine junge Frau an der Ruderbank, mit einer Kette am Fuß.) Geh weiter, Fremder. Ich bin hier gefangen, da kannst du nichts machen.',
    ]);
  const opts = [`Sie freikaufen (${price(60)} Funken)`];
  const acts = [
    () => {
      if (S.sparks < price(60))
        return say(['Aufseher|Das reicht nicht. Für weniger lasse ich sie nicht frei.']);
      S.sparks -= price(60);
      freeSister('Du zählst dem Aufseher die Funken in die Hand. Er schließt die Kette auf.');
    },
  ];
  if (ally('talia')) {
    opts.push('Talia die Kette sprengen lassen');
    acts.push(() =>
      freeSister(
        'Talia packt die Kette mit beiden Händen und reißt sie entzwei. Der Aufseher sieht ihren Blick und hält sie nicht auf.',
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
    'Talia|Ich habe dir versprochen, dass ich dich hole. Jetzt bin ich da.',
    'Talia|(Leise zu dir.) Danke, Lio. Das vergesse ich dir nie.',
    '|Nerea ist frei. Sie bleibt in Kap Weißwind und hilft Leona in der Werkstatt.',
  ]);
}

/** Zurück bei Maren: Abschied von Kap Weißwind, Maren kommt mit, vielleicht geht jemand. */
function seaFinale() {
  const S = game.S,
    f = S.flags;
  const saved = CREW.filter((c) => f['sea_s_' + c.id]).length;
  const lines = f.sea_lost
    ? [
        'Maren|Morrhan hat die Sturmlaterne gelöscht, und der Nebel geht nicht mehr weg. Wir sind zu spät gekommen, du und ich.',
        saved === 3
          ? 'Maren|Aber Broder, Henk und Tjark leben. Alle drei sitzen bei meinem Koch und essen. Das warst du.'
          : saved
            ? 'Maren|Nicht alle vom Schiff sind zurück. Ich habe ihre Namen auf der Tafel durchgestrichen. Du hast getan, was du konntest.'
            : 'Maren|Von den drei Männern auf dem Schiff lebt keiner mehr. Ich habe ihre Namen auf der Tafel selbst durchgestrichen.',
      ]
    : [
        'Maren|Die Sturmlaterne brennt wieder. Der Nebel zieht sich zurück, und eins nach dem anderen tauchen die Schiffe auf.',
      ];
  if (f.sea_fish)
    lines.push(
      f.sea_fish_all
        ? 'Maren|Und die vier aus dem Nebel? Haben heute Nacht geschlafen. Alle vier.'
        : 'Maren|Die Schiffbrüchigen, die du aus dem Nebel geholt hast, schlafen jetzt. Die anderen höre ich noch rufen.',
    );
  if (f.varga_dead) {
    lines.push(
      '|Am Steg steht Jonte mit einem Seesack. Er hat erfahren, dass Varga tot ist. Und dass du wusstest, wer er ist.',
      'Jonte|Sie hat mich zehn Jahre lang gesucht. Du hättest ihr sagen können, dass ich lebe. Du hast geschwiegen und sie getötet.',
      'Jonte|Ich kann nicht hierbleiben. Leb wohl, Maren.',
      '|Er geht. Maren sieht ihm lange nach.',
    );
  } else
    lines.push(
      '|Am Steg stehen Jonte und Varga. Sie hält die Hand ihres Sohnes und lässt sie nicht los.',
      'Varga|Danke, Lio. Ohne dich hätte ich Jonas nie gefunden.',
    );
  lines.push(
    'Maren|Ich komme mit dir. Morrhan hat unsere Laterne gelöscht. Die nächsten Feuer bekommt er nicht.',
  );
  const leaving = ally('talia') && f.talia_hurt && !f.sea_sister;
  if (leaving)
    lines.push(
      'Talia|Lio, das Schiff mit Nerea ist heute früh ausgelaufen. Ich habe es vom Steg aus gesehen. Wir haben sie nicht befreit.',
      'Talia|Du hattest viel zu tun, ich weiß. Aber ich muss meine Schwester finden. Ab hier gehe ich allein.',
      '|Talia geht den Steg hinunter und dreht sich nicht mehr um. Sie verlässt dich.',
    );
  lines.push(
    'Maren|Hier, 100 Funken und ein Lichtsplitter für dich.',
    '|Kapitel 3 ist geschafft. Das nächste große Feuer wartet in der Zeit der Dampfmaschinen. Geh durch den Wirbel.',
  );
  say(lines, () => {
    // erst jetzt, sonst verschwänden Maren und Jonte mitten im Gespräch
    f.sea_end = 1;
    if (f.varga_dead) f.jonte_gone = 1;
    S.sparks = Math.min(9999, S.sparks + 100);
    S.shards += 1;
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
    say(['|Maren begleitet dich ab jetzt.']);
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
