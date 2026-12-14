/**
 * Steinzeit: Gespräche im Ur-Dorf, der Tauschhandel bei Ma und das Feuer am
 * Feuerplatz. Die Menschen hier sind die Vorfahren der Leute aus Lumera –
 * gleiche Gesichter, einfachere Sätze.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { choose, chosen, consequence, price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { STONE_GATE } from '../world/stone.js';
import { G } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';
import { flints } from './quests.js';
import { joinCompanion } from './companions.js';

const LINES = {
  hada: [
    'Hada|Hada macht Faustkeil. Faustkeil gut für alles. Schneiden, hauen, Nüsse auf.',
    'Hada|Dein Ding glänzt. Wie heißt? „Schwert“? Komisches Wort. Hada sagt „Langer Faustkeil“.',
    'Hada|Stein schlagen, bis Stein spitz. Dann schlagen weiter. Dann Daumen weh.',
    'Hada|Eines Tages Hada baut Rad. Rad rund. Weiß noch nicht, wofür.',
  ],
  li: [
    'Li|Li malt Mammut an Wand. Mammut hält nicht still. Darum Li malt aus Kopf.',
    'Li|Rote Farbe aus Erde. Gelbe Farbe aus Erde. Blaue Farbe … Li sucht noch.',
    'Li|Du willst auf Wand? Dann tu etwas Großes. Li malt nur große Sachen.',
    'Li|♪ Uh-uh, ah-ah, Feuer weg, alles kalt … ♪ Li übt noch an Lied.',
  ],
  gru: [
    'Gru|Gru stark. Gru trägt Stein. Gru trägt zwei Stein. Dann Gru müde.',
    'Gru|Säbelzahn im Osten. Springt schnell. Du warten, bis er duckt – dann weg!',
    'Gru|Gru fordert dich heraus! Armdrücken! … Morgen. Heute Arm müde.',
  ],
  pi: [
    'Pi|Pi hat Käfer gefangen! Käfer heißt jetzt Käfer.',
    'Pi|Du kommst aus Strudel? Pi will auch in Strudel! Mama sagt nein.',
    'Pi|Pi zählt bis drei: eins, zwei, viele!',
    'Pi|Der Mann in Schwarz redet mit Stein in Hand. Stein antwortet nicht.',
  ],
  brick: [
    'Brick|Lass mich raten: Du bist auch nur kurz an diesem Strudel vorbeigelaufen.',
    'Brick|Kein Netz. Kein Strom. Kein Kaffee. Und der Typ da nennt meine Sonnenbrille „Dunkelauge“.',
    'Brick|Ich hab versucht, hier eine Gästeliste einzuführen. Die schreiben alles auf Steine. Dauert.',
    'Brick|Der Häuptling will mich als Wächter für die Palisade. Ich hab gesagt: Nur mit Headset.',
    'Brick|Der Strudel bringt dich zurück. Mich nimmt er nicht mit. Ich bin wohl … zu modern.',
  ],
};

/** Gespräche der Steinzeit. Liefert true, wenn hier geantwortet wurde. */
export function talkStone(n) {
  if (n.id === 'fennpup') return (talkFenn(), true);
  if (n.id === 'bruk') return (talkBruk(), true);
  if (n.id === 'ma') return (talkMa(), true);
  if (LINES[n.id]) {
    if (n.id === 'li' && game.S.done.mammoth)
      say([
        pick('li_done', [
          'Li|Li malt jetzt dich an Wand! Mit Mammut. Mammut klein, du groß.',
          'Li|Alle kommen gucken. Bild von dir hat schon Fingerabdrücke.',
        ]),
      ]);
    else say([pick('st_' + n.id, LINES[n.id])]);
    return true;
  }
  return false;
}

function talkBruk() {
  const S = game.S,
    f = S.flags;
  if (!f.st_met) {
    f.st_met = 1;
    store();
    return say([
      'Bruk|UGH! Fremder fällt aus Himmelsloch! Bruk hat gesehen!',
      'Bruk|Du siehst aus wie Bruks Enkel. Nur sauberer. Und mit glänzendem Stock.',
      'Bruk|Hör, Fremder: Unser Feuer ist aus. Ein großes Mammut hat es zertrampelt. Ohne Feuer – kalt, dunkel, Angst.',
      'Bruk|Feuer machen braucht Feuersteine. Drei Stück. Einer liegt im Urwald im Westen, einer in der Steppe im Osten bei den großen Katzen …',
      'Bruk|… und einer in Felsloch im Südwesten. Felsbrocken davor. Du hast Krach-Kugeln? Gut.',
      'Bruk|Bring drei Steine, dann wir machen Feuer. Hier, am Feuerplatz.',
    ]);
  }
  if (!f.st_fire) {
    const n = flints(S);
    if (n >= 3)
      return say([
        'Bruk|Drei Feuersteine! Du bist guter Sammler.',
        'Bruk|Jetzt: An den Feuerplatz, A drücken, und reiben, reiben, reiben! Schnell, bevor Glut kalt wird!',
      ]);
    return say([
      'Bruk|' +
        pick('bruk_flint', [
          `Du hast ${n} Feuerstein${n === 1 ? '' : 'e'}. Bruk braucht drei. Bruk kann zählen. Bis drei.`,
          'Im Urwald im Westen: ein Kreis aus Büschen. Mitte von Kreis: Stein. Nimm Schwert.',
          'In Steppe im Osten: Felsnase. Oben Stein. Aber Säbelzähne! Warten, bis Katze springt, dann ausweichen.',
          'Im Südwesten: Felsloch. Felsbrocken davor. Du hast Krach-Kugeln?',
        ]),
    ]);
  }
  if (!S.done.mammoth)
    return say([
      'Bruk|Feuer brennt! Stamm ist warm! Bruk hat Palisade im Norden geöffnet.',
      'Bruk|Hinter Palisade: Mammuthöhle. Darin Mammut Grollzahn. Er hat unser erstes Feuer gestohlen – das Urfeuer.',
      'Bruk|Er rennt gegen Wände, wenn er wütend ist. Dann ist er dumm im Kopf. Dann du haust!',
    ]);
  if (!f.st_end) {
    f.st_end = 1;
    S.sparks = Math.min(9999, S.sparks + 50);
    S.shards += 1;
    sfx.secret();
    store();
    return say([
      'Bruk|UUUGH! Du hast Grollzahn besiegt! Das Urfeuer brennt in der Höhle!',
      'Bruk|Ganzer Stamm singt heute. Li malt dich an Wand. Gru trägt dich auf Schultern. Na gut, Gru ist müde.',
      'Bruk|Hier: 50 Funken und ein Lichtsplitter. Wir haben sie im Mammutbauch gefunden. Frag nicht.',
      'Bruk|Der Strudel im Süden flackert. Vielleicht ruft dich die nächste Zeit. Geh, wenn du bereit bist, Fremder.',
      '|Du hast die Steinzeit gemeistert! Der Zeitstrudel im Süden führt dich jetzt weiter – in die Antike.',
    ]);
  }
  say([
    'Bruk|' +
      pick('bruk_end', [
        'Bruk erzählt jetzt jeden Abend von dir. Geschichte wird jedes Mal länger. Mammut jedes Mal größer.',
        'Du kommst aus Zukunft? Sag: Gibt es dort Mammuts? Nein? Arme Zukunft.',
        'Feuer brennt Tag und Nacht. Bruk passt auf. Bruk schläft nur ein bisschen.',
        'Feuer macht Licht. Licht macht Mut. Das weiß Bruk jetzt. Wegen dir.',
      ]),
  ]);
}

/** Ma: Tauschhandel – Funken gegen Beeren, Feuertöpfe und Knochenpfeile. */
function talkMa() {
  const S = game.S,
    opts = [],
    acts = [];
  const trade = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Ma|Zu wenig glitzernde Steinchen. Ma tauscht nicht für Lächeln.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('ma_thx', ['Ma|Guter Tausch! Ma ist zufrieden.', 'Ma|Ugh! Ma hat wieder gewonnen.']),
    ]);
  };
  opts.push('Beeren (heilt viel) – 5');
  acts.push(trade(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Feuertöpfe – 15');
    acts.push(trade(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Knochenpfeile – 15');
    acts.push(trade(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nichts');
  acts.push(() => say(['Ma|Dann eben nicht. Ma hat Zeit. Viel Zeit. Es gibt noch keine Uhren.']));
  ask(
    'Ma',
    pick('ma_hi', [
      `Ma tauscht! Du hast ${S.sparks} glitzernde Steinchen. Was willst du?`,
      `Tauschen, tauschen! ${S.sparks} Steinchen hast du. Ma sieht alles.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Der Wolfswelpe in der Schlingfalle. */
function talkFenn() {
  const back = chosen('st_fenn') === 1;
  ask(
    '',
    back
      ? 'Der Welpe hängt noch immer in der Schlinge. Er knurrt nicht mehr. Er hebt nur kurz den Kopf.'
      : 'Ein Wolfswelpe hängt mit der Pfote in einer Schlingfalle. Er knurrt, aber er zittert mehr, als er knurrt.',
    [
      { t: 'Falle vorsichtig öffnen', tone: 'mit' },
      { t: 'Weitergehen', tone: 'hart' },
    ],
    (k) => {
      const first = choose('st_fenn', k, {
        t: 'Ein Wolfswelpe hing in einer Schlingfalle.',
        k: k === 0 ? 'Du hast die Falle geöffnet.' : 'Du bist weitergegangen.',
        tone: k === 0 ? 'mit' : 'hart',
        light: k === 0 ? 1 : 0,
        shadow: k === 0 ? 0 : 1,
      });
      if (k !== 0) {
        if (first) consequence('st_fenn', 'Der Welpe blieb allein in der Falle zurück.');
        store();
        return say(['Der Welpe sieht dir nach. Er knurrt nicht mehr. Er winselt.']);
      }
      consequence(
        'st_fenn',
        first
          ? 'Fenn folgt dir seitdem. Er hat dir den Biss nie übel genommen, du ihm auch nicht.'
          : 'Du bist umgekehrt. Fenn hat es dir nicht nachgetragen, aber er weiß es noch.',
      );
      joinCompanion('fenn');
      store();
      sfx.secret();
      say([
        'Du lockerst die Schlinge. Der Welpe beißt dich in den Finger, nicht fest. Dann leckt er die Stelle.',
        'Er humpelt ein paar Schritte, bleibt stehen und schaut, ob du mitkommst.',
        'Fenn begleitet dich jetzt. Im Menü unter „Begleiter“ siehst du, was er kann.',
      ]);
    },
  );
}

/** A am Feuerplatz. */
export function stoneFire() {
  const S = game.S;
  if (S.flags.st_fire)
    return say([
      pick('fire_lit', [
        '|Das Feuer prasselt warm. Ein paar Kinder rösten Wurzeln daran.',
        '|Du wärmst dir die Hände. Irgendwer hat eine Nuss ins Feuer geworfen. PLOPP.',
      ]),
    ]);
  if (!S.flags.st_met) return say(['|Ein kalter Feuerplatz. Nur Asche und ein paar Stöcke.']);
  const n = flints(S);
  if (n < 3) return say([`|Ohne Feuersteine wird das nichts. Du hast ${n} von 3.`]);
  openMinigame('fire', fireLit);
}

/** Das Feuer brennt: Palisade öffnen, Stamm jubelt. */
export function fireLit() {
  const S = game.S;
  S.flags.st_fire = 1;
  for (const [x, y] of STONE_GATE) setTile(game.over, x, y, G);
  sfx.flame();
  game.shake = 0.3;
  store();
  say([
    '|Ein Funke springt über – das Holz fängt Feuer! Flammen schlagen hoch.',
    'Bruk|FEUER! UUUGH! Du hast Feuer gemacht! Stamm ist gerettet!',
    'Bruk|Bruk lässt Palisade im Norden öffnen. Dahinter: Mammuthöhle. Hol unser Urfeuer zurück!',
  ]);
}
