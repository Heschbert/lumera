/**
 * Aufgaben (Questlog). Rein datengetrieben: Jede Aufgabe beschreibt, wann sie
 * beginnt und wann jeder Schritt erfüllt ist – abgeleitet aus dem Spielstand.
 * Dadurch gibt es keinen eigenen Quest-Zustand, der aus dem Takt geraten kann.
 *
 * Neue Aufgabe: Eintrag in QUESTS ergänzen. `start` und `done` bekommen den
 * Spielstand S und liefern true/false.
 */

/** @typedef {{text:string, done:(S:any)=>boolean}} Step */
/** @typedef {{id:string, title:string, main?:boolean, start:(S:any)=>boolean, steps:Step[]}} Quest */

/** @type {Quest[]} */
export const QUESTS = [
  {
    id: 'main',
    title: 'Die drei Leuchtfeuer',
    main: true,
    start: () => true,
    steps: [
      { text: 'Sprich mit Ysolde am Leuchtturm.', done: (S) => S.items.sword },
      { text: 'Befreie die Moosflamme im Moostempel (Nordwesten).', done: (S) => S.done.moss },
      {
        text: 'Sprenge die Felsen östlich des Dorfes und befreie die Sandflamme.',
        done: (S) => S.done.dune,
      },
      { text: 'Überquere den Fluss und befreie die Gezeitenflamme.', done: (S) => S.done.tide },
      { text: 'Wecke die Augen am Aschentor im Norden.', done: (S) => S.flags.gate },
      { text: 'Erkunde den Aschenturm.', done: (S) => S.flags.sealSeen },
      {
        text: 'Hole die Linse aus der Frostfeste (Eisgebirge, hinter dem See).',
        done: (S) => S.done.frost,
      },
      { text: 'Hole die Linse aus dem Moorgrund (mit dem Enterhaken).', done: (S) => S.done.bog },
      {
        text: 'Hole die Linse aus der Ruinenhalle (Laterne verbrennt das Gestrüpp).',
        done: (S) => S.done.ruin,
      },
      {
        text: 'Hole die Linse aus der Himmelsstiege (Kraftreif hebt die Steine).',
        done: (S) => S.done.sky,
      },
      { text: 'Brich das Schattensiegel im Aschenturm.', done: (S) => S.flags.sealBroken },
      { text: 'Stelle dich dem Verlöscher.', done: (S) => S.done.ash },
    ],
  },
  {
    id: 'trade',
    title: 'Ein Fisch auf Reisen',
    start: (S) => S.trade > 0,
    steps: [
      { text: 'Bring den Silberfisch zu Frida im Eisgebirge.', done: (S) => S.trade >= 2 },
      { text: 'Bring den Wollschal zu Morra im Moor.', done: (S) => S.trade >= 3 },
      { text: 'Bring das Moorlicht zu Quill in der Ruinenstadt.', done: (S) => S.trade >= 4 },
      { text: 'Bring die Sternkarte zu Nel auf der Wolkenhöhe.', done: (S) => S.trade >= 5 },
      { text: 'Bring die Wolkenfeder zu Ysolde.', done: (S) => S.trade >= 6 },
    ],
  },
  {
    id: 'kids',
    title: 'Verirrte Kinder',
    start: (S) => S.flags.kidsAsked,
    steps: [
      { text: 'Finde Lina (im Osten, in den Bergen).', done: (S) => S.flags.kid_lina },
      { text: 'Finde Bo (im Moor).', done: (S) => S.flags.kid_bo },
      { text: 'Finde Tiki (in der Ruinenstadt).', done: (S) => S.flags.kid_tiki },
      { text: 'Erzähl Pim davon.', done: (S) => S.flags.kidsDone },
    ],
  },
  {
    id: 'bounty',
    title: 'Branns Kopfgeld',
    start: (S) => S.flags.bounty,
    steps: [
      { text: 'Besiege 30 Ungeheuer und melde dich bei Brann.', done: (S) => S.flags.b1 },
      { text: 'Besiege einen Rostritter und melde dich bei Brann.', done: (S) => S.flags.b2 },
      { text: 'Besiege 80 Ungeheuer und melde dich bei Brann.', done: (S) => S.flags.b3 },
    ],
  },
  {
    id: 'beacons',
    title: 'Leuchtfeuer der Reisenden',
    start: (S) => Object.keys(S.beacons).length > 0,
    steps: [
      {
        text: 'Entzünde alle acht Leuchtfeuer-Säulen (A an einer Säule).',
        done: (S) => Object.keys(S.beacons).length >= 8,
      },
    ],
  },
  {
    id: 'smith',
    title: 'Hadras Schmiede',
    start: (S) => S.flags.metHadra,
    steps: [
      { text: 'Bring Hadra Gluterz (Bosse lassen es fallen).', done: (S) => S.swordLv >= 2 },
      { text: 'Lass dir einen Lederwams schmieden.', done: (S) => S.armor >= 1 },
      { text: 'Schmiede die Leuchtfeuerklinge.', done: (S) => S.swordLv >= 3 },
    ],
  },
  {
    id: 'shards',
    title: 'Splitter alten Lichts',
    start: (S) => S.shards > 0 || Object.keys(S.talents).length > 0,
    steps: [
      {
        text: 'Lerne ein Talent im Menü unter „Talente“.',
        done: (S) => Object.keys(S.talents).length > 0,
      },
      {
        text: 'Lerne vier Talente.',
        done: (S) => Object.keys(S.talents).length >= 4,
      },
    ],
  },
];

/** Aufgaben mit Status für die Anzeige. */
export function questStatus(S) {
  return QUESTS.filter((q) => q.start(S)).map((q) => {
    const steps = q.steps.map((st) => ({ text: st.text, done: !!st.done(S) }));
    const cur = steps.findIndex((st) => !st.done);
    return { id: q.id, title: q.title, main: !!q.main, steps, current: cur, finished: cur < 0 };
  });
}

/** Text des aktuellen Hauptziels (für Hinweise im Spiel). */
export function currentGoal(S) {
  const m = questStatus(S).find((q) => q.main);
  return m && !m.finished ? m.steps[m.current].text : null;
}
