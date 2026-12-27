/**
 * Rätselbuch (#129): die Aufgaben an den Fundorten vor den Toren. Regeln je `kind` in `riddles.js`,
 * Worte davor und danach in `game/riddles.js`. `rule` erklärt die Regel ohne die Lösung („So geht’s“, höchstens drei Sätze), `tipAt` zieht den ersten Tipp vor (s). `tests/unit/riddles.test.js` beweist Lösbarkeit und Eindeutigkeit.
 */
const dist = (a, b) => Math.abs(a - b);
const MORSE_LETTERS = 'FUNKARSO';

export const RIDDLES = {
  // ---------- Steinzeit: was das Urfeuer braucht ----------
  stones: {
    kind: 'lights',
    tipAt: 15,
    title: 'Der Steinkreis',
    info: 'Jeder Stein bewegt seine Nachbarn mit.',
    msg: 'Antippen kippt. Alle neun müssen stehen.',
    rule: [
      'Ein Stein kippt immer zusammen mit seinen Nachbarn oben, unten, links und rechts.',
      'Schräge Nachbarn bleiben, wie sie sind.',
      'Halte einen Stein gedrückt: Es leuchten alle, die mitkippen.',
    ],
    start: [1, 0, 1, 0, 1, 0, 1, 0, 0],
  },
  bundles: {
    kind: 'scale',
    tipAt: 15,
    title: 'Neun Bündel Zunder',
    info: 'Nur eins ist trocken. Trocken ist leichter.',
    msg: 'Einmal antippen: links. Zweimal: rechts.',
    rule: [
      'Du darfst zweimal wiegen, dann musst du ein Bündel nehmen.',
      'Lege mehrere Bündel zugleich auf, auf beide Seiten gleich viele.',
      'Greifst du daneben, sind es neue Bündel: Was du vorher gewogen hast, gilt nicht mehr.',
    ],
    tries: 2,
  },
  logjam: {
    kind: 'logs',
    tipAt: 15,
    title: 'Verkeilte Stämme',
    info: 'Zieh den hellen Stamm rechts hinaus.',
    msg: 'Stämme rutschen nur der Länge nach.',
    rule: [
      'Zieh einen Stamm mit dem Finger. Er rutscht nur in seine Richtung und nie über einen anderen.',
      'Der helle Stamm muss zum Pfeil rechts. Räum ihm den Weg frei, oft erst einen anderen dafür.',
    ],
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
    rule: [
      'Die Rolle liegt in genau einer Schatulle. Oben steht, wie viele Inschriften wahr sind.',
      'Nimm an, sie läge in der Bronze, und zähle die wahren Sätze. Stimmt die Zahl nicht, versuch Ton, dann Holz.',
      'Öffnest du eine leere, beginnen die drei Siegel von vorn.',
    ],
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
    rule: [
      'Jeder Ring zieht einen anderen mit. Unter dem rechten Pfeil steht, welchen und wie: mit, zurück oder doppelt.',
      'Eine Kerbe wird golden, sobald sie oben steht.',
      'Die Reihenfolge ist egal. Es zählt nur, wie oft du jeden Ring drehst.',
    ],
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
    rule: [
      'Du gießt immer so viel um, bis das eine Gefäß leer oder das andere voll ist.',
      'In irgendeinem der drei müssen am Ende genau 5 Maß stehen.',
      'Merk dir, was im großen Krug übrig bleibt, wenn du die kleinen füllst.',
    ],
    caps: [10, 7, 3],
    start: [10, 0, 0],
    goal: 5,
  },
  // ---------- Industrie: Zeugen und die Liste der Vierzig ----------
  night: {
    kind: 'order',
    title: 'Die Nacht des Brandstifters',
    info: 'Was geschah zuerst, was zuletzt?',
    rule: [
      'Links steht, was zuerst geschah, rechts, was zuletzt geschah. Alle fünf Aussagen stimmen.',
      'Tippe zwei Karten an, dann tauschen sie die Plätze. PRÜFEN sagt, wie viele Aussagen noch nicht passen.',
      'Such zuerst eine Aussage, die einen festen Platz verrät.',
    ],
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
    rule: [
      'Antippen dreht einen Schnipsel, Ziehen auf einen anderen tauscht beide.',
      'Oben steht der Name der Zeitung, unten die Schlagzeile. Schnipsel mit Rand gehören nach außen.',
    ],
    at: [4, 7, 0, 8, 2, 6, 1, 5, 3],
    rot: [1, 2, 3, 0, 1, 3, 2, 1, 2],
  },
  graves: {
    kind: 'order',
    title: 'Kreuze ohne Namen',
    info: 'Wer liegt wo? Der Totengräber hat es notiert.',
    rule: [
      'Alle fünf Sätze stimmen. Tippe zwei Namen an, dann tauschen sie die Plätze.',
      'PRÜFEN sagt, wie viele Sätze noch nicht passen.',
      'Beginne mit dem Satz, der am wenigsten Plätze erlaubt.',
    ],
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
    rule: [
      'Rechts steht das Wort in Geheimschrift. Jeder Buchstabe ist im ABC verschoben, und jeder anders.',
      'Die Notiz sagt, um wie viele Schritte. Ein Schritt zurück macht aus B ein A.',
      'Am Ende steht ein Wort, das zum Orden passt.',
    ],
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
    rule: [
      'Kurzes Licht ist ein Punkt, langes ein Strich. Nach jedem Buchstaben bleibt die Lampe länger dunkel.',
      'Nach dem vierten Buchstaben kommt eine lange Pause, dann beginnt es von vorn.',
      'Die Tafel unter der Lampe zeigt, welches Zeichen zu welchem Buchstaben gehört.',
    ],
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
    rule: [
      'Jeder Ring zieht einen anderen mit. Unter dem rechten Pfeil steht, welchen und wie: mit, zurück oder doppelt.',
      'Eine Marke leuchtet blau, sobald sie oben steht.',
      'Die Reihenfolge ist egal. Es zählt nur, wie oft du jeden Ring drehst.',
    ],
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
