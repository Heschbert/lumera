/**
 * Zukunft: Gespräche auf der Mondstation Lumen, Zeds Versorgungsladen,
 * Floras Gewächshaus und die Mondlandung mit Pilot Juri.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { SPACE_GATE } from '../world/space.js';
import { MT } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';

const LINES = {
  ari: [
    'Ari|Ich bin Ari, Astronomin. Von hier oben sieht man die Erde aufgehen. Jeden Morgen. Ich werde es nie leid.',
    'Ari|Siehst du den blauen Punkt da oben? Da unten hast du angefangen. In einem Dorf mit einem Leuchtturm, richtig?',
    'Ari|Das Licht mancher Sterne ist älter als alle Epochen, die du besucht hast. Sterne sind die besten Zeitreisenden.',
  ],
  robbi: [
    'Robbi|PIEP. ICH BIN ROBBI, SERVICEROBOTER. MEINE AUFGABE: STAUB WISCHEN. AUF DEM MOND. PIEP. ES IST VIEL STAUB.',
    'Robbi|ANALYSE: DEIN SCHWERT IST NICHT DIGITAL. FASZINIEREND. DARF ICH ES SCANNEN? … DANKE. ES IST SPITZ.',
    'Robbi|SEIT DER SCHATTENSTERN DA IST, FLACKERN MEINE LAMPEN. ICH NENNE ES: ANGST.EXE.',
  ],
  flora: [
    'Flora|Willkommen im Gewächshaus! Bäume auf dem Mond – wer hätte das gedacht. Sie machen unsere Luft.',
    'Flora|Die Samen hier stammen aus allen Zeiten. Eine Eiche aus dem Mittelalter, Gräser aus der Steinzeit. Alles hat überlebt.',
    'Flora|Pflanzen wachsen hier krumm, weil die Schwerkraft so klein ist. Ich finde, sie tanzen.',
  ],
  nova: [
    'Nova|Ich bin Nova! Ich bin auf dem Mond geboren. Ich kann zwei Meter hoch springen! Du nur einen, oder?',
    'Nova|Auf der Erde soll es Regen geben. Wasser, das einfach vom Himmel fällt! Das glaube ich erst, wenn ich es sehe.',
    'Nova|Wenn ich groß bin, fliege ich zu den Sternen. Bis ganz ans Ende. Und dann schreibe ich eine Postkarte.',
  ],
  brick: [
    'Brick|Ich … stehe auf dem Mond. Mit Sonnenbrille. Das ist das Coolste, was je ein Mensch getan hat.',
    'Brick|Hier gibt es kein Handynetz. Nur Sternennetz. Ich habe trotzdem fünf Balken. Sternbalken.',
    'Brick|Weißt du was? Ich glaube, ich bleibe noch ein bisschen. Zu Hause ist es nett, aber hier ist es … weit.',
    'Brick|Acht Zeiten, ein Held, null Pausen. Wir zwei sind ein gutes Team, Kleiner.',
  ],
};

/** Gespräche der Zukunft. Liefert true, wenn hier geantwortet wurde. */
export function talkSpace(n) {
  if (n.id === 'sola') return (talkSola(), true);
  if (n.id === 'juri') return (talkJuri(), true);
  if (n.id === 'zed') return (talkZed(), true);
  if (n.id === 'nova' && !game.S.flags.space_star) return (talkNova(), true);
  if (LINES[n.id]) return (say([pick('sp_' + n.id, LINES[n.id])]), true);
  return false;
}

function talkSola() {
  const S = game.S,
    f = S.flags;
  if (!f.space_met) {
    f.space_met = 1;
    store();
    return say([
      'Sola|Ein Zeitreisender? Auf meiner Station? Die Sensoren haben gesagt, ein Mittelalter-Ritter sei gelandet. Ich dachte, sie sind kaputt.',
      'Sola|Ich bin Sola, Kommandantin der Mondstation Lumen. Wir sind das Licht am Rand der Menschheit.',
      'Sola|Unser Herz ist die Sternenflamme im Reaktor. Sie gibt Luft, Wärme und Licht. Aber ein Schattenstern hat sich in den Reaktor geschlichen. Umbra.',
      'Sola|Seitdem ist die Luftschleuse zum Reaktor verriegelt. Öffnen kann sie nur der Versorgungslander – er bringt den Schlüsselchip.',
      'Sola|Pilot Juri steht am Landeplatz im Osten. Der Autopilot ist ausgefallen. Hilf ihm, den Lander herunterzubringen!',
    ]);
  }
  if (!f.space_land)
    return say([
      'Sola|' +
        pick('sola_land', [
          'Juri wartet am Landeplatz im Osten. Ohne den Lander bleibt die Schleuse zu.',
          'Bremse nicht zu früh – sonst geht dir oben der Treibstoff aus. Bremse nicht zu spät – sonst … Rumms.',
          'Der Mond hat wenig Schwerkraft. Aber genug, um einen Lander zu zerknautschen.',
        ]),
    ]);
  if (!S.done.reactor)
    return say([
      'Sola|Die Luftschleuse ist offen! Der Sternenreaktor liegt im Norden.',
      'Sola|Umbra versteckt sich als Schatten am Boden. Wenn der Ring aufleuchtet, stürzt er herab. Danach ist er verwundbar.',
    ]);
  if (!f.space_end) {
    f.space_end = 1;
    S.sparks = Math.min(9999, S.sparks + 180);
    S.shards += 1;
    sfx.secret();
    game.flash = 0.6;
    store();
    return say([
      'Sola|Die Sternenflamme! Spürst du das? Die Luft wird wärmer, die Lampen leuchten wieder ruhig.',
      'Sola|Umbra hat sich in Sternenstaub aufgelöst. Ari sagt, daraus wird vielleicht eines Tages ein neuer Stern.',
      'Sola|Nimm 180 Funken und diesen Lichtsplitter. Er lag mitten im Reaktor und leuchtete heller als alle anderen.',
      'Sola|Weißt du, wir erzählen uns hier Geschichten von einem Jungen mit Kapuze, der die Leuchtfeuer entzündet hat. Ich dachte immer, es sei ein Märchen.',
      '|Du hast alle acht Epochen gemeistert – von der Steinzeit bis zu den Sternen! Überall brennt wieder ein Licht.',
      '|Der Zeitstrudel bleibt offen. Besuche deine Freunde in allen Zeiten, wann immer du willst.',
    ]);
  }
  say([
    'Sola|' +
      pick('sola_end', [
        'Die Station läuft wieder rund. Danke, Zeitreisender.',
        'Von hier oben sieht man, dass alle Zeiten zusammengehören. Wie Perlen an einer Kette aus Licht.',
        'Komm uns besuchen, wann immer du willst. Nova will dir noch beibringen, wie man auf dem Mond springt.',
      ]),
  ]);
}

/** Juri: übergibt die Fernsteuerung des Landers. */
function talkJuri() {
  const f = game.S.flags;
  if (f.space_land)
    return say([
      'Juri|' +
        pick('juri_end', [
          'Butterweiche Landung! Ich erzähle allen, dass ich es war. Nur Spaß.',
          'Der Lander ist vollgetankt. Falls du je zum Mars willst – sag Bescheid.',
          'Mein Uropa hat Dampfloks gefahren. Ich fliege Raumschiffe. Geschwindigkeit liegt bei uns in der Familie.',
        ]),
    ]);
  if (!f.space_met)
    return say([
      'Juri|Hey! Pilot Juri. Ich warte auf den Versorgungslander. Frag lieber erst Kommandantin Sola im Atrium, was hier los ist.',
    ]);
  ask(
    'Juri',
    'Der Lander kommt runter, aber der Autopilot ist tot! Ich habe hier die Fernsteuerung. Halt den Schub, um zu bremsen – und lande sanft. Übernimmst du?',
    ['Steuer übernehmen', 'Später'],
    (k) => {
      if (k === 0) openMinigame('lander', landDone);
    },
  );
}

/** Lander sicher gelandet: die Luftschleuse zum Reaktor öffnet sich. */
export function landDone() {
  const S = game.S;
  S.flags.space_land = 1;
  for (const [x, y] of SPACE_GATE) setTile(game.over, x, y, MT);
  sfx.flame();
  game.shake = 0.2;
  store();
  say([
    '|Der Lander setzt auf. Juri holt den Schlüsselchip heraus – im Norden zischt die Luftschleuse und gleitet auf.',
    'Juri|Wahnsinn! Du hast Hände wie ein Weltraumprofi. Wo hast du fliegen gelernt? … Auf einem Drachen? Na klar.',
  ]);
}

/** Zed: Versorgungsladen der Station. */
function talkZed() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Zed|Nicht genug Funken. Auf dem Mond gibt es leider keinen Kredit.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('zed_thx', [
        'Zed|Danke! Vakuumverpackt und frisch – naja, frisch für Mondverhältnisse.',
        'Zed|Gute Wahl. Komm gut durch die Schleuse!',
      ]),
    ]);
  };
  opts.push('Astronautennahrung (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Plasmaladungen – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Lichtpfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nur umschauen');
  acts.push(() =>
    say([
      'Zed|Schau ruhig. Das Eis am Stiel ist gefriergetrocknet. Schmeckt wie Pappe mit Erdbeer.',
    ]),
  );
  ask(
    'Zed',
    pick('zed_hi', [
      `Versorgungsdepot Lumen! Du hast ${S.sparks} Funken. Was brauchst du?`,
      `Hallo, Reisender! ${S.sparks} Funken – damit kommst du hier oben weit.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Nova: schenkt einmal ihre Sternschnuppen-Sammlung (Funken). */
function talkNova() {
  const S = game.S;
  ask(
    'Nova',
    'Du bist der aus den Geschichten! Willst du meinen Mondstein sehen? Der funkelt, wenn man ihn schüttelt!',
    ['Zeig mal!', 'Später'],
    (k) => {
      if (k) return say(['Nova|Okay … aber nicht vergessen! Der funkelt wirklich!']);
      S.flags.space_star = 1;
      S.sparks = Math.min(9999, S.sparks + 20);
      game.flash = 0.4;
      sfx.secret();
      store();
      say([
        'Nova|Schau! Schüttel, schüttel … Glitzer! Huch, da sind ein paar Funken rausgefallen.',
        'Nova|Behalt sie! 20 Funken. Ich habe noch einen ganzen Krater voller Mondsteine.',
      ]);
    },
  );
}
