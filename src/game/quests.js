import { RUNES } from '../world/regions.js';
import { JUDGE } from '../world/antike.js';
import { CAPTAIN, HARBOR } from '../world/sea.js';
import { ENGINEER, LOCO } from '../world/steam.js';
import { NORA, OPERATOR } from '../world/elec.js';
import { LINA, TERMINAL } from '../world/city.js';
import { PILOT, SOLA } from '../world/space.js';
import { FLINTS } from '../world/stone.js';

/** Gefundene Feuersteine (Steinzeit). */
export const flints = (S) => FLINTS.filter((f) => S.opened[f.id]).length;

/**
 * Aufgaben (Questlog). Rein datengetrieben: Jede Aufgabe beschreibt, wann sie
 * beginnt und wann jeder Schritt erfüllt ist – abgeleitet aus dem Spielstand.
 * Dadurch gibt es keinen eigenen Quest-Zustand, der aus dem Takt geraten kann.
 *
 * Neue Aufgabe: Eintrag in QUESTS ergänzen. `start` und `done` bekommen den
 * Spielstand S und liefern true/false.
 */

/**
 * @typedef {{text:string, short?:string, ch?:number, at?:string|number[], done:(S:any)=>boolean}} Step
 * short: Kurzform für die Zielanzeige, ch: Kapitel, at: Dungeon-Id oder Feld [x,y] für die Karte.
 */
/** @typedef {{id:string, title:string, main?:boolean, start:(S:any)=>boolean, steps:Step[]}} Quest */

/** @type {Quest[]} */
export const QUESTS = [
  {
    id: 'main',
    title: 'Die drei Leuchtfeuer',
    main: true,
    start: () => true,
    steps: [
      {
        text: 'Sprich mit Ysolde am Leuchtturm.',
        short: 'Zu Ysolde am Leuchtturm',
        ch: 0,
        at: [31.5, 58.5],
        done: (S) => S.items.sword,
      },
      {
        text: 'Befreie die Moosflamme im Moostempel (Nordwesten).',
        short: 'Moosflamme im Moostempel',
        ch: 0,
        at: 'moss',
        done: (S) => S.done.moss,
      },
      {
        text: 'Sprenge die Felsen östlich des Dorfes und befreie die Sandflamme.',
        short: 'Sandflamme im Dünengewölbe',
        ch: 0,
        at: 'dune',
        done: (S) => S.done.dune,
      },
      {
        text: 'Überquere den Fluss und befreie die Gezeitenflamme.',
        short: 'Gezeitenflamme im Schrein',
        ch: 0,
        at: 'tide',
        done: (S) => S.done.tide,
      },
      {
        text: 'Wecke die Augen am Aschentor im Norden.',
        short: 'Aschentor im Norden öffnen',
        ch: 1,
        at: 'ash',
        done: (S) => S.flags.gate,
      },
      {
        text: 'Erkunde den Aschenturm.',
        short: 'Aschenturm erkunden',
        ch: 1,
        at: 'ash',
        done: (S) => S.flags.sealSeen,
      },
      {
        text: 'Entzünde die drei Runensteine im Eisgebirge (mit A), um das Siegel zu lösen.',
        short: 'Runensteine im Eisgebirge',
        ch: 1,
        at: 'rune:frost',
        done: (S) => runesDone(S, 'frost'),
      },
      {
        text: 'Hole die Linse aus der Frostfeste (Eisgebirge, hinter dem See).',
        short: 'Linse in der Frostfeste',
        ch: 1,
        at: 'frost',
        done: (S) => S.done.frost,
      },
      {
        text: 'Entzünde die drei Runensteine im Moor (mit A), um das Siegel zu lösen.',
        short: 'Runensteine im Moor',
        ch: 1,
        at: 'rune:bog',
        done: (S) => runesDone(S, 'bog'),
      },
      {
        text: 'Hole die Linse aus dem Moorgrund (mit dem Enterhaken).',
        short: 'Linse im Moorgrund',
        ch: 1,
        at: 'bog',
        done: (S) => S.done.bog,
      },
      {
        text: 'Entzünde die drei Runensteine in der Ruinenstadt (mit A), um das Siegel zu lösen.',
        short: 'Runensteine in den Ruinen',
        ch: 1,
        at: 'rune:ruin',
        done: (S) => runesDone(S, 'ruin'),
      },
      {
        text: 'Hole die Linse aus der Ruinenhalle (Laterne verbrennt das Gestrüpp).',
        short: 'Linse in der Ruinenhalle',
        ch: 1,
        at: 'ruin',
        done: (S) => S.done.ruin,
      },
      {
        text: 'Entzünde die drei Runensteine auf der Wolkenhöhe (mit A), um das Siegel zu lösen.',
        short: 'Runensteine Wolkenhöhe',
        ch: 1,
        at: 'rune:sky',
        done: (S) => runesDone(S, 'sky'),
      },
      {
        text: 'Hole die Linse aus der Himmelsstiege (Kraftreif hebt die Steine).',
        short: 'Linse in der Himmelsstiege',
        ch: 1,
        at: 'sky',
        done: (S) => S.done.sky,
      },
      {
        text: 'Brich das Schattensiegel im Aschenturm.',
        short: 'Schattensiegel brechen',
        ch: 2,
        at: 'ash',
        done: (S) => S.flags.sealBroken,
      },
      {
        text: 'Stelle dich dem Verlöscher.',
        short: 'Den Verlöscher besiegen',
        ch: 2,
        at: 'ash',
        done: (S) => S.done.ash,
      },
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
    id: 'vortex',
    title: 'Der Zeitstrudel',
    start: (S) => S.done.moss,
    steps: [
      {
        text: 'Untersuche den Zeitstrudel am westlichen Rand des Dorfes.',
        done: (S) => S.flags.ep_stone,
      },
    ],
  },
  {
    id: 'stone',
    title: 'Das Urfeuer (Steinzeit)',
    ep: 'stone',
    start: (S) => S.flags.ep_stone,
    steps: [
      {
        text: 'Sprich mit Häuptling Bruk am Feuerplatz im Ur-Dorf.',
        short: 'Zu Häuptling Bruk',
        at: [31.8, 33.8],
        done: (S) => S.flags.st_met,
      },
      {
        text: 'Finde drei Feuersteine: im Urwald (Westen), in der Steppe (Osten) und in einer Felsnische im Südwesten.',
        short: (S) => `Feuersteine ${flints(S)}/3`,
        at: (S) => {
          const f = FLINTS.find((q) => !S.opened[q.id]);
          return f ? [f.x, f.y] : null;
        },
        done: (S) => flints(S) >= 3,
      },
      {
        text: 'Entfache am Feuerplatz das Feuer (A am Feuer).',
        short: 'Feuer entfachen',
        at: [30, 32.4],
        done: (S) => S.flags.st_fire,
      },
      {
        text: 'Bezwinge das Mammut in der Mammuthöhle (Norden, hinter der Palisade).',
        short: 'Mammut in der Mammuthöhle',
        at: 'mammoth',
        done: (S) => S.done.mammoth,
      },
      {
        text: 'Erzähl Häuptling Bruk von deinem Sieg.',
        short: 'Zurück zu Bruk',
        at: [31.8, 33.8],
        done: (S) => S.flags.st_end,
      },
    ],
  },
  {
    id: 'anti',
    title: 'Die Ewige Flamme (Antike)',
    ep: 'anti',
    prev: 'stone',
    start: (S) => S.flags.st_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die Antike.',
        short: 'Durch den Zeitstrudel',
        at: [30.5, 41.5],
        done: (S) => S.flags.ep_anti,
      },
      {
        text: 'Sprich mit Archontin Thea vor dem Tempel auf der Agora.',
        short: 'Zu Archontin Thea',
        at: [31.8, 28.6],
        done: (S) => S.flags.ant_met,
      },
      {
        text: 'Gewinne den Diskuswurf im Stadion im Osten (sprich mit Kampfrichter Nikandros).',
        short: 'Diskuswurf im Stadion',
        at: [JUDGE.x, JUDGE.y],
        done: (S) => S.flags.ant_games,
      },
      {
        text: 'Bezwinge den Stierkoloss im Labyrinth (Norden, hinter dem Bronzetor).',
        short: 'Taurox im Labyrinth',
        at: 'labyr',
        done: (S) => S.done.labyr,
      },
      {
        text: 'Bring die Ewige Flamme zu Thea.',
        short: 'Zurück zu Thea',
        at: [31.8, 28.6],
        done: (S) => S.flags.ant_end,
      },
    ],
  },
  {
    id: 'sea',
    title: 'Das Leuchtturmfeuer (Seefahrt)',
    ep: 'sea',
    prev: 'anti',
    start: (S) => S.flags.ant_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter zur Seefahrt.',
        short: 'Durch den Zeitstrudel',
        at: [30.5, 41.5],
        done: (S) => S.flags.ep_sea,
      },
      {
        text: 'Sprich mit Kapitänin Marena am Steg im Hafen.',
        short: 'Zu Kapitänin Marena',
        at: [CAPTAIN.x, CAPTAIN.y],
        done: (S) => S.flags.sea_met,
      },
      {
        text: 'Bestehe beim Hafenmeister Ottavio die Prüfung in Sternennavigation.',
        short: 'Prüfung beim Hafenmeister',
        at: [HARBOR.x, HARBOR.y],
        done: (S) => S.flags.sea_nav,
      },
      {
        text: 'Besiege die Tiefenkrake in der Nebelgrotte (Norden, hinter dem Schlagbaum).',
        short: 'Krake in der Nebelgrotte',
        at: 'nebel',
        done: (S) => S.done.nebel,
      },
      {
        text: 'Bring das Leuchtturmfeuer zu Marena.',
        short: 'Zurück zu Marena',
        at: [CAPTAIN.x, CAPTAIN.y],
        done: (S) => S.flags.sea_end,
      },
    ],
  },
  {
    id: 'steam',
    title: 'Das Kesselfeuer (Industrie)',
    ep: 'steam',
    prev: 'sea',
    start: (S) => S.flags.sea_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die Zeit von Dampf und Maschinen.',
        short: 'Durch den Zeitstrudel',
        at: [30.5, 41.5],
        done: (S) => S.flags.ep_steam,
      },
      {
        text: 'Sprich mit der Ingenieurin Hedda am Bahnsteig.',
        short: 'Zu Ingenieurin Hedda',
        at: [ENGINEER.x, ENGINEER.y],
        done: (S) => S.flags.steam_met,
      },
      {
        text: 'Bring die Dampflok am Bahnhof auf Druck – halte die Nadel im grünen Bereich.',
        short: 'Dampflok auf Druck bringen',
        at: [LOCO.x, LOCO.y],
        done: (S) => S.flags.steam_valve,
      },
      {
        text: 'Besiege den Dampfkoloss in der Zeche (Norden, hinter dem Eisentor).',
        short: 'Dampfkoloss in der Zeche',
        at: 'mine',
        done: (S) => S.done.mine,
      },
      {
        text: 'Bring das Kesselfeuer zu Hedda.',
        short: 'Zurück zu Hedda',
        at: [ENGINEER.x, ENGINEER.y],
        done: (S) => S.flags.steam_end,
      },
    ],
  },
  {
    id: 'elec',
    title: 'Die Funkenflamme (Elektrizität)',
    ep: 'elec',
    prev: 'steam',
    start: (S) => S.flags.steam_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die Zeit von Strom und Glühbirnen.',
        short: 'Durch den Zeitstrudel',
        at: [30.5, 41.5],
        done: (S) => S.flags.ep_elec,
      },
      {
        text: 'Sprich mit der Ingenieurin Nora an der Straßenbahn.',
        short: 'Zu Ingenieurin Nora',
        at: [NORA.x, NORA.y],
        done: (S) => S.flags.elec_met,
      },
      {
        text: 'Hilf Frieda im Fernmeldeamt, alle Anrufe durchzustellen.',
        short: 'Telefonvermittlung',
        at: [OPERATOR.x, OPERATOR.y],
        done: (S) => S.flags.elec_call,
      },
      {
        text: 'Besiege das Dynamo-Ungetüm im Kraftwerk (Norden, hinter der Schranke).',
        short: 'Ungetüm im Kraftwerk',
        at: 'plant',
        done: (S) => S.done.plant,
      },
      {
        text: 'Bring die Funkenflamme zu Nora.',
        short: 'Zurück zu Nora',
        at: [NORA.x, NORA.y],
        done: (S) => S.flags.elec_end,
      },
    ],
  },
  {
    id: 'city',
    title: 'Die Neonflamme (Moderne)',
    ep: 'city',
    prev: 'elec',
    start: (S) => S.flags.elec_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die moderne Stadt.',
        short: 'Durch den Zeitstrudel',
        at: [30.5, 41.5],
        done: (S) => S.flags.ep_city,
      },
      {
        text: 'Sprich mit der Programmiererin Lina an der Hauptstraße.',
        short: 'Zu Programmiererin Lina',
        at: [LINA.x, LINA.y],
        done: (S) => S.flags.city_met,
      },
      {
        text: 'Knacke den Zugangscode am Terminal vor dem Bauzaun.',
        short: 'Zugangscode knacken',
        at: [TERMINAL.x, TERMINAL.y],
        done: (S) => S.flags.city_code,
      },
      {
        text: 'Besiege den Störgeist im Fernsehturm (Norden, hinter dem Bauzaun).',
        short: 'Störgeist im Fernsehturm',
        at: 'tv',
        done: (S) => S.done.tv,
      },
      {
        text: 'Bring die Neonflamme zu Lina.',
        short: 'Zurück zu Lina',
        at: [LINA.x, LINA.y],
        done: (S) => S.flags.city_end,
      },
    ],
  },
  {
    id: 'space',
    title: 'Die Sternenflamme (Zukunft)',
    ep: 'space',
    prev: 'city',
    start: (S) => S.flags.city_end,
    steps: [
      {
        text: 'Reise mit dem Zeitstrudel weiter in die ferne Zukunft.',
        short: 'Durch den Zeitstrudel',
        at: [30.5, 41.5],
        done: (S) => S.flags.ep_space,
      },
      {
        text: 'Sprich mit Kommandantin Sola im Atrium der Mondstation.',
        short: 'Zu Kommandantin Sola',
        at: [SOLA.x, SOLA.y],
        done: (S) => S.flags.space_met,
      },
      {
        text: 'Lande den Versorgungslander am Landeplatz – Pilot Juri gibt dir die Fernsteuerung.',
        short: 'Lander sanft landen',
        at: [PILOT.x, PILOT.y],
        done: (S) => S.flags.space_land,
      },
      {
        text: 'Besiege den Schattenstern im Sternenreaktor (Norden, hinter der Luftschleuse).',
        short: 'Schattenstern im Reaktor',
        at: 'reactor',
        done: (S) => S.done.reactor,
      },
      {
        text: 'Bring die Sternenflamme zu Sola.',
        short: 'Zurück zu Sola',
        at: [SOLA.x, SOLA.y],
        done: (S) => S.flags.space_end,
      },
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

/** Alle drei Runensteine einer Gegend entzündet (oder die Halle schon betreten). */
function runesDone(S, d) {
  if (S.flags['runes_' + d] || S.done[d]) return true;
  if (Object.keys(S.visited).some((k) => k.startsWith(d + ':'))) return true;
  return RUNES[d].every(([x, y]) => S.flags[`rune_${d}_${x}_${y}`]);
}

function runeShort(S, st) {
  const sh = st.short || st.text;
  if (typeof st.at !== 'string' || !st.at.startsWith('rune:')) return sh;
  const d = st.at.slice(5);
  const n = RUNES[d].filter(([x, y]) => S.flags[`rune_${d}_${x}_${y}`]).length;
  return `${sh} ${n}/3`;
}

/** Aufgaben mit Status für die Anzeige. */
export function questStatus(S) {
  return QUESTS.filter((q) => q.start(S)).map((q) => {
    const steps = q.steps.map((st) => ({
      text: st.text,
      short: typeof st.short === 'function' ? st.short(S) : runeShort(S, st),
      ch: st.ch || 0,
      at: (typeof st.at === 'function' ? st.at(S) : st.at) || null,
      done: !!st.done(S),
    }));
    const cur = steps.findIndex((st) => !st.done);
    return {
      id: q.id,
      title: q.title,
      main: !!q.main,
      ep: q.ep || null,
      prev: q.prev || null,
      steps,
      current: cur,
      finished: cur < 0,
    };
  });
}

/** Text des aktuellen Hauptziels (für Hinweise im Spiel). */
export function currentGoal(S) {
  const m = questStatus(S).find((q) => q.main);
  return m && !m.finished ? m.steps[m.current].text : null;
}

/** Kapitel der Hauptgeschichte. */
export const CHAPTERS = ['Die drei Flammen', 'Das Schattensiegel', 'Der Verlöscher'];

/**
 * Ziel für Anzeige und Richtungspfeil in der aktuellen Epoche: in Lumera die
 * Hauptgeschichte, sonst die Aufgabe der Epoche.
 */
export function curProgress(S, ep = 'over') {
  if (ep === 'over') return mainProgress(S);
  const all = questStatus(S);
  // Ist die Aufgabe dieser Epoche erledigt, zeigt der Pfeil schon zur nächsten.
  let q = all.find((x) => x.ep === ep);
  if (!q || q.finished) q = all.find((x) => x.prev === ep && !x.finished) || q;
  if (!q) return { steps: [], done: 0, total: 0, cur: null, ch: 0 };
  const cur = q.finished ? null : q.steps[q.current];
  return {
    steps: q.steps,
    done: q.steps.filter((s) => s.done).length,
    total: q.steps.length,
    cur,
    ch: 0,
  };
}

/** Aktueller Hauptschritt mit Kapitel und Fortschritt, oder null, wenn alles geschafft ist. */
export function mainProgress(S) {
  const m = questStatus(S).find((q) => q.main);
  const done = m.steps.filter((st) => st.done).length;
  const cur = m.finished ? null : m.steps[m.current];
  return { steps: m.steps, done, total: m.steps.length, cur, ch: cur ? cur.ch : CHAPTERS.length };
}
