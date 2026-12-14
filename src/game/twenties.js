/**
 * Elektrizität und Zwanziger: Gespräche in der Lichtstadt Lumina, Hannes
 * Kiosk und die Telefonvermittlung bei Frieda im Fernmeldeamt.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { ELEC_GATE } from '../world/elec.js';
import { CB } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';

const LINES = {
  max: [
    'Max|Willkommen im Lichtspielhaus „Lumina-Palast“! Heute: ein Film ganz ohne Ton. Wie jeden Tag.',
    'Max|Ohne Strom kein Projektor, ohne Projektor kein Film. Ich erzähle den Leuten die Filme gerade selbst.',
    'Max|Man sagt, bald sprechen die Filme. Dann brauche ich keinen Klavierspieler mehr. Der Klavierspieler ist dagegen.',
  ],
  lotte: [
    'Lotte|Ich tanze Charleston! Knie zusammen, Füße auseinander, und dann wackeln, wackeln, wackeln!',
    'Lotte|Ohne Strom spielt das Grammofon trotzdem – das kurbelt man. Nur das Licht im Tanzsaal fehlt.',
    'Lotte|Meine Ur-Ur-Oma hat ums Feuer getanzt. Ich tanze unter Glühbirnen. Die Füße sind dieselben.',
  ],
  emil: [
    'Emil|Straßenbahnfahrer Emil. Meine Bahn fährt mit Strom aus der Leitung da oben. Wenn welcher drin ist.',
    'Emil|Bimm-bimm! Das ist die Klingel. Mehr kann sie gerade nicht.',
    'Emil|Mein Großvater hat Dampfloks gefahren. Er sagt, Strom sei unheimlich. Man sieht ihn ja nicht.',
  ],
  kurt: [
    'Kurt|Ich bastle Radios! Mit einem Draht und einem Kristall hört man Musik aus der Luft. Zauberei? Nein, Physik!',
    'Kurt|Der Funkturm da drüben schickt Nachrichten bis ans Meer. Wenn das Kraftwerk wieder läuft.',
    'Kurt|Die Funken, die hier herumschwirren, sind aus dem Kraftwerk entwischt. Fass sie lieber nicht an.',
  ],
  paula: [
    'Paula|Ich will Pilotin werden! Oder Erfinderin. Oder beides – eine fliegende Erfinderin!',
    'Paula|Im Kino gibt es einen Film über eine Reise zum Mond. Glaubst du, das geht wirklich?',
    'Paula|Mein Bruder sagt, Glühbirnen sind Flaschen voller Blitz. Er hat keine Ahnung.',
  ],
  brick: [
    'Brick|Endlich Musik mit Schwung! Wenn hier ein Club aufmacht, stehe ich vor der Tür. Versprochen.',
    'Brick|Die Leute tanzen hier Charleston. Ich habe es probiert. Mein Knie redet nicht mehr mit mir.',
    'Brick|Frieda vom Fernmeldeamt hat gefragt, ob mein Headset ein Telefon ist. Ich habe Ja gesagt. Jetzt will sie es zerlegen.',
    'Brick|Strom aus der Wand, Musik aus der Luft. Langsam wird es hier fast gemütlich modern.',
  ],
};

/** Gespräche in der Elektrizität. Liefert true, wenn hier geantwortet wurde. */
export function talkElec(n) {
  if (n.id === 'nora') return (talkNora(), true);
  if (n.id === 'frieda') return (talkFrieda(), true);
  if (n.id === 'hanne') return (talkHanne(), true);
  if (LINES[n.id]) return (say([pick('el_' + n.id, LINES[n.id])]), true);
  return false;
}

function talkNora() {
  const S = game.S,
    f = S.flags;
  if (!f.elec_met) {
    f.elec_met = 1;
    store();
    return say([
      'Nora|Na, so was! Jemand aus dem Wirbel – und das ausgerechnet heute, wo alles dunkel ist.',
      'Nora|Ich bin Nora, Ingenieurin am Elektrizitätswerk. Lumina ist die erste Stadt mit elektrischem Licht in jeder Straße.',
      'Nora|Aber im Kraftwerk ist das Dynamo-Ungetüm Ampera erwacht – eine Maschine, die Strom frisst. Es hat die Funkenflamme verschluckt.',
      'Nora|Die Schranke zum Kraftwerk öffnet nur der Wärter, und den erreicht man nur per Telefon.',
      'Nora|Das Fernmeldeamt ist völlig überlastet. Hilf Frieda an der Vermittlung, dann stellt sie mich zum Wärter durch.',
    ]);
  }
  if (!f.elec_call)
    return say([
      'Nora|' +
        pick('nora_call', [
          'Das Fernmeldeamt ist das Gebäude mit dem Antennenmast. Frieda steht davor und rauft sich die Haare.',
          'Ein Telefon ist ein Wunder: Man spricht hier hinein, und dort kommt es heraus. Wenn jemand richtig steckt.',
          'Ohne Strom fährt keine Bahn, läuft kein Film, spielt kein Radio. Wir sind ganz schön abhängig geworden.',
        ]),
    ]);
  if (!S.done.plant)
    return say([
      'Nora|Der Wärter hat die Schranke geöffnet! Das Kraftwerk liegt im Norden.',
      'Nora|Wo der Boden aufleuchtet, schlägt gleich ein Blitz ein. Und wenn Ampera gegen die Wand kracht, ist es benommen.',
    ]);
  if (!f.elec_end) {
    f.elec_end = 1;
    S.sparks = Math.min(9999, S.sparks + 140);
    S.shards += 1;
    sfx.secret();
    store();
    return say([
      'Nora|Die Funkenflamme! Schau – die Laternen gehen an, eine nach der anderen!',
      'Nora|Die Straßenbahn klingelt, im Kino flimmert der Film und aus jedem Fenster dudelt das Radio.',
      'Nora|Hier, 140 Funken und ein Lichtsplitter. Er lag mitten in der Turbine und hat ganz ohne Strom geleuchtet.',
      'Nora|Weißt du, was als Nächstes kommt? Hochhäuser, Autos, Bildschirme. Licht, wohin man schaut.',
      '|Du hast die Elektrizität gemeistert! Der Zeitstrudel kann dich weitertragen – jetzt in eine Stadt aus Glas und Neon.',
    ]);
  }
  say([
    'Nora|' +
      pick('nora_end', [
        'Die ganze Stadt leuchtet. Die Leute gehen jetzt sogar nachts spazieren. Einfach weil sie es können.',
        'Ich habe Ampera umgebaut. Jetzt lädt es Akkus auf und brummt dabei ein Lied.',
        'Kurt baut ein Radio, mit dem man Bilder empfängt. Bilder! Durch die Luft! Verrückt, oder?',
      ]),
  ]);
}

function talkFrieda() {
  const S = game.S;
  if (!S.flags.elec_met)
    return say([
      'Frieda|Fernmeldeamt, guten Tag! Bitte warten … bitte warten … Entschuldigung, hier brennt gerade die Luft!',
    ]);
  if (S.flags.elec_call)
    return say([
      'Frieda|' +
        pick('frieda_end', [
          'Du warst großartig am Klappenschrank! Willst du nicht hier anfangen? Die Bezahlung ist schlecht, aber die Gespräche sind spannend.',
          'Seit du mir geholfen hast, kommen die Anrufe wieder durch. Und ich darf sogar Mittagspause machen.',
        ]),
    ]);
  ask(
    'Frieda',
    'Hilfe! Alle wollen gleichzeitig telefonieren! Leuchtet eine Lampe, steck den Stöpsel in ihre Buchse. Zwölf Anrufe – dann stelle ich Nora zum Kraftwerk durch.',
    ['Ich helfe!', 'Später'],
    (k) => {
      if (k === 0) openMinigame('switch', callDone);
      else say(['Frieda|Bitte warten … bitte warten … ach, du auch.']);
    },
  );
}

/** Alle Anrufe durchgestellt: der Wärter öffnet die Schranke. */
export function callDone() {
  const S = game.S;
  S.flags.elec_call = 1;
  for (const [x, y] of ELEC_GATE) setTile(game.over, x, y, CB);
  sfx.flame();
  game.shake = 0.2;
  store();
  say([
    'Frieda|Geschafft! Und jetzt: Leitung zum Kraftwerk … Hallo? Hier Nora vom Elektrizitätswerk für den Wärter!',
    '|In der Ferne klingelt eine Glocke. Dann hebt sich mit lautem Rattern die Schranke im Norden.',
  ]);
}

/** Hanne: Kiosk mit Limonade, Knallkörpern und Pfeilen. */
function talkHanne() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Hanne|Das reicht nicht, Schätzchen. Komm wieder, wenn du flüssig bist.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('hanne_thx', [
        'Hanne|Danke schön! Die Zeitung gibt es gratis dazu. Ist von gestern.',
        'Hanne|Beehren Sie uns bald wieder! Das sage ich zu allen. Zu dir meine ich es ernst.',
      ]),
    ]);
  };
  opts.push('Limonade und Brezel (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Knallkörper – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Pfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nur die Schlagzeilen lesen');
  acts.push(() =>
    say([
      'Hanne|„Lumina im Dunkeln!“ – „Ungetüm im Kraftwerk!“ – „Charleston gefährlich für Kniegelenke?“',
    ]),
  );
  ask(
    'Hanne',
    pick('hanne_hi', [
      `Kiosk am Platz! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Zeitungen, Limo, Knallkörper! ${S.sparks} Funken – such dir was aus.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}
