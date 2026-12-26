/**
 * Rätselbuch (#129): die Aufgaben an den Fundorten vor den Toren. Regeln je `kind` in `riddles.js`,
 * Worte davor und danach in `game/riddles.js`. `tests/unit/riddles.test.js` beweist Lösbarkeit und Eindeutigkeit.
 */
const dist = (a, b) => Math.abs(a - b);
const MORSE_LETTERS = 'FUNKARSO';

export const RIDDLES = {
  // ---------- Steinzeit: was das Urfeuer braucht ----------
  stones: {
    kind: 'lights',
    title: 'Der Steinkreis',
    info: 'Jeder Stein bewegt seine Nachbarn mit.',
    msg: 'Antippen kippt. Alle neun müssen stehen.',
    start: [1, 0, 1, 0, 1, 0, 1, 0, 0],
  },
  bundles: {
    kind: 'scale',
    title: 'Neun Bündel Zunder',
    info: 'Nur eins ist trocken. Trocken ist leichter.',
    msg: 'Antippen: links, rechts, Boden. Zweimal wiegen.',
    tries: 2,
  },
  logjam: {
    kind: 'logs',
    title: 'Verkeilte Stämme',
    info: 'Zieh den hellen Stamm rechts hinaus.',
    msg: 'Stämme rutschen nur der Länge nach.',
    logs: [
      [1, 2, 2, 'h'],
      [3, 2, 2, 'v'],
      [1, 5, 2, 'h'],
      [3, 5, 2, 'h'],
      [2, 1, 2, 'h'],
      [0, 0, 2, 'h'],
      [3, 4, 2, 'h'],
      [0, 3, 3, 'v'],
      [0, 1, 2, 'v'],
      [4, 1, 3, 'v'],
    ],
  },
  // ---------- Antike: das Archiv des Ordens ----------
  caskets: {
    kind: 'lies',
    title: 'Die drei Schatullen',
    msg: 'Wähle eine Schatulle, dann ÖFFNEN.',
    rounds: [
      [
        1,
        ['Die Rolle liegt hier.', 'B'],
        ['Hier liegt sie nicht.', 'BH'],
        ['Nicht in der Bronze.', 'TH'],
      ],
      [
        1,
        ['Sie liegt im Ton.', 'T'],
        ['Hier liegt sie nicht.', 'BH'],
        ['Hier liegt sie nicht.', 'BT'],
      ],
      [
        2,
        ['Hier oder im Ton.', 'BT'],
        ['Hier liegt sie nicht.', 'BH'],
        ['Hier liegt sie nicht.', 'BT'],
      ],
      [1, ['Nicht im Holz.', 'BT'], ['Sie liegt im Holz.', 'H'], ['Nicht im Ton.', 'BH']],
      [2, ['Nicht im Ton.', 'BH'], ['Hier liegt sie nicht.', 'BH'], ['Sie liegt hier.', 'H']],
      [1, ['Hier liegt sie nicht.', 'TH'], ['Nicht im Holz.', 'BT'], ['Sie liegt hier.', 'H']],
    ],
  },
  // ---------- Seefahrt: die Ordenskarte ----------
  compass: {
    kind: 'rings',
    title: 'Das Kompassschloss',
    info: 'Alle Kerben nach oben. Die Ringe ziehen einander mit.',
    msg: 'Ring antippen, dann mit den Pfeilen drehen.',
    n: 8,
    link: [
      [1, -1, 0, 0],
      [0, 1, 2, 0],
      [0, 0, 1, -1],
      [1, 0, 0, 1],
    ],
    start: [4, 2, 7, 2],
  },
  clam: {
    kind: 'pour',
    title: 'Die Riesenmuschel',
    info: 'Sie öffnet sich bei genau 5 Maß Meerwasser.',
    msg: 'Erst das volle Gefäß antippen, dann das Ziel.',
    caps: [10, 7, 3],
    start: [10, 0, 0],
    goal: 5,
  },
  // ---------- Industrie: Zeugen und die Liste der Vierzig ----------
  night: {
    kind: 'order',
    title: 'Die Nacht des Brandstifters',
    info: 'Was geschah zuerst, was zuletzt?',
    items: [
      'Kohlenhof|brennt',
      'Webstühle|zerstört',
      'Stellwerk|brennt',
      'Alle|gewarnt',
      'Förderkorb|fällt',
    ],
    ends: ['zuerst', 'zuletzt'],
    clues: [
      [
        'Gruber: „Er hat alle gewarnt. Gleich danach fiel der Korb.“',
        ([, , , a, f]) => f === a + 1,
      ],
      ['Marlene: „Als der Korb fiel, liefen meine Webstühle noch.“', ([, w, , , f]) => w > f],
      ['Otto: „Nach meinem Stellwerk war Ruhe.“', ([, , s]) => s === 4],
      ['Otto: „Kohlenhof und Stellwerk? Dazwischen war noch etwas.“', ([k, , s]) => dist(k, s) > 1],
      ['Hanna: „Angefangen hat es nicht mit einem Feuer.“', ([k, , s]) => k > 0 && s > 0],
    ],
    start: [2, 0, 4, 1, 3],
    sol: [3, 4, 0, 1, 2],
  },
  headline: {
    kind: 'torn',
    title: 'Das zerrissene Extrablatt',
    info: 'Neun Schnipsel, eine Schlagzeile.',
    msg: 'Antippen dreht, Ziehen tauscht.',
    at: [4, 7, 0, 8, 2, 6, 1, 5, 3],
    rot: [1, 2, 3, 0, 1, 3, 2, 1, 2],
  },
  graves: {
    kind: 'order',
    title: 'Kreuze ohne Namen',
    info: 'Wer liegt wo? Der Totengräber hat es notiert.',
    items: ['August|Brenner', 'Liesel|Krause', 'Johann|Weber', 'Martha|Kohl', 'Georg|Lenz'],
    ends: ['links', 'rechts'],
    clues: [
      ['Zwischen August und Liesel liegen genau zwei.', ([a, l]) => dist(a, l) === 3],
      ['Johann und Martha liegen nebeneinander.', ([, , j, m]) => dist(j, m) === 1],
      ['Georg liegt weiter links als August.', ([a, , , , g]) => g < a],
      ['Martha liegt weiter rechts als Liesel.', ([, l, , m]) => m > l],
      ['In der Mitte liegt nicht Johann.', ([, , j]) => j !== 2],
    ],
    start: [3, 0, 2, 4, 1],
    sol: [4, 1, 3, 2, 0],
  },
  cipher: {
    kind: 'word',
    title: 'Das Schloss der Gewerkschaft',
    info: 'Vier Buchstaben. Der Baron liest mit.',
    msg: 'Räder oben oder unten antippen.',
    word: 'GLUT',
    note: [
      'H N X X',
      '„Der Erste geht einen',
      'Schritt zurück im ABC.',
      'Jeder Genosse danach',
      'einen Schritt weiter',
      'als der vor ihm.“',
    ],
    wheels: ['HAGEBFOK', 'NIMOLERS', 'XAVEUWOT', 'XSURTENV'],
  },
  // ---------- Elektrizität: Idas Funkspruch ----------
  morse: {
    kind: 'word',
    title: 'Der Funkspruch',
    info: 'Dieselben vier Buchstaben, immer wieder.',
    msg: 'Lampe lesen, Räder oben oder unten antippen.',
    word: 'FUNK',
    morse: { F: '··−·', U: '··−', N: '−·', K: '−·−', A: '·−', R: '·−·', S: '···', O: '−−−' },
    wheels: ['A', 'S', 'O', 'R'].map((c) => {
      const i = MORSE_LETTERS.indexOf(c);
      return MORSE_LETTERS.slice(i) + MORSE_LETTERS.slice(0, i);
    }),
  },
  // ---------- Zukunft: Robbis Aufzeichnung ----------
  memory: {
    kind: 'rings',
    title: 'Robbis Speicherringe',
    info: 'Alle Marken nach oben. Die Ringe ziehen einander mit.',
    msg: 'Ring antippen, dann mit den Pfeilen drehen.',
    look: 'data',
    n: 8,
    link: [
      [1, 1, 0, 0, 0],
      [0, 1, -1, 0, 0],
      [0, 0, 1, 2, 0],
      [0, 0, 0, 1, 1],
      [-1, 0, 0, 0, 1],
    ],
    start: [1, 4, 1, 3, 6],
  },
};
