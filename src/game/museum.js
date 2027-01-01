/**
 * Stadtmuseum (Kapitel 6): Der Kurator führt Lio und Kira durch die Sonderausstellung, von der Höhlenwand der Steinzeit
 * bis zum Bild des Ordensgründers mit der schwarzen Brille. Danach lässt sich jedes Stück einzeln ansehen.
 */
import { playScene } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { PIECES } from '../world/museum.js';
import { beat, glide } from './beat.js';
import { pick } from './house.js';

/** Was auf den Schildern steht, je nachdem, wie Lios Reise verlaufen ist. */
const TEXT = {
  cave: (f) =>
    f.kroh_saved
      ? '|Eine Höhlenmalerei aus der Steinzeit: Das bist du! Neben dir steht Kroh vor dem großen Feuer.'
      : '|Eine Höhlenmalerei aus der Steinzeit: Das bist du, vor dem großen Feuer! Neben dir ein Jäger. Jemand hat ihn durchgestrichen. Kroh.',
  statue: () =>
    '|Eine Statue aus Aurelia. Sie hat dein Gesicht. Auf dem Sockel steht: „Der Fremde aus dem Wirbel“.',
  storm: () =>
    '|Ein Gemälde: Marens Schiff unter einer riesigen Welle. Daneben brennt eine Laterne.',
  names: (f) =>
    f.stahl_freed
      ? '|Die vierzig Namen aus Stahls Fabrik. Daneben ein Foto: Arbeiter, die wieder Menschen sind.'
      : '|Ein Foto aus Stahls Fabrik: Arbeiter aus Blech. Einer hat ein Herz auf dem Handgelenk. Das ist Hannas Vater.',
  bulb: (f) =>
    f.edda_saved
      ? '|Eine von Eddas Lampen. Auf dem Schild steht: „Von Edda Volt selbst abgeschaltet“.'
      : '|Eine zerbrochene Lampe von Edda Volt. Auf dem Schild steht: „Der dunkle Winter“.',
  film: () =>
    '|Ein alter Film: Ein Junge rennt mit einem Licht durch eine dunkle Stadt. Der Junge bist du.',
  bricius: () =>
    '|Ein Ölbild, zweitausendfünfhundert Jahre alt: ein Mann in Rüstung mit einer kleinen Flamme. Er trägt eine schwarze Sonnenbrille!',
};
/** Was der Kurator dazu sagt; nicht jedes Stück braucht Worte. */
const GUIDE = {
  cave: 'Kurator|Das älteste Stück. Zehntausend Jahre. Achten Sie auf die Hand des Jungen.',
  names: 'Kurator|Hier werden die Besucher immer still.',
  film: 'Kurator|Der Darsteller wurde nie gefunden. Er steht in keinem Vertrag.',
};

/** Gespräche im Museum. */
export function museumTalk(n) {
  if (n.id === 'kurator') return talkKurator();
  say([
    n.id === 'mu_kid'
      ? 'Schulkind|Wir müssen einen Aufsatz schreiben, ob es den Jungen gab. Ich schreib Ja. Der Lehrer will Nein.'
      : 'Besucherin|Den Film gab es schon, als meine Großmutter klein war. Aber das Ende fehlt.',
  ]);
}

/** Ein Stück ansehen (`museum:<n>`). Vor der Führung übernimmt der Kurator. */
export function museumPiece(i) {
  const f = game.S.flags;
  if (!f.ci_museum) return talkKurator();
  say([TEXT[PIECES[i].id](f)]);
}

function talkKurator() {
  const f = game.S.flags;
  if (f.ci_museum)
    return say([
      'Kurator|' +
        pick('kur_hi', [
          'Die Ausstellung heißt „Der Junge mit dem Licht“. Die meisten halten ihn für eine Legende.',
          'Sie sehen ihm wirklich ähnlich. Sind Sie verwandt? Nein? Hm.',
          'Sehen Sie sich ruhig um. Aber bitte hinter der Kordel bleiben.',
        ]),
    ]);
  say(
    [
      'Kurator|Willkommen! Diese Ausstellung handelt von einem Jungen, der in jeder Zeit auftaucht. Immer derselbe, immer mit einem Licht. Kommen Sie, ich zeige es Ihnen.',
    ],
    () => tour(0),
  );
}

/** Zum Stück `i` gehen, schauen, zuhören, weitergehen. */
function tour(i) {
  const w = game.world,
    p = PIECES[i],
    guide = w.npcs.find((n) => n.id === 'kurator'),
    last = i === PIECES.length - 1;
  if (w.inside !== 'museum') return;
  game.stageFocus = {
    x: p.x * TS,
    y: 4 * TS,
    low: 3 * TS,
    head: -0.9 * TS,
    zoom: last ? 1.2 : 1.08,
  };
  if (last) playScene('dread');
  guide.dir = 3;
  game.P.dir = 3;
  glide(guide, p.x - p.w / 2 - 0.3, last ? 4.5 : 4.9, 1.5);
  glide(game.P, p.x + 0.4, last ? 4.8 : 5.4, 1.6);
  beat(last ? 2.6 : 1.8, () => {
    guide.dir = last ? 3 : 1;
    game.P.dir = 1;
    const f = game.S.flags,
      t = [TEXT[p.id](f), GUIDE[p.id]].filter(Boolean);
    if (!last) return say(t, () => tour(i + 1));
    say(
      [
        ...t,
        'Kurator|Das ist Bricius. Er hat vor zweitausendfünfhundert Jahren die Wärter gegründet, die auf die großen Feuer aufpassen. Die Brille kann sich keiner erklären.',
        'Kira|Lio, das ist doch dein Freund Brick! Er steht draußen am Wirbel. Frag ihn, was das soll!',
      ],
      () => {
        f.ci_museum = 1;
        store();
        game.stageFocus = null;
        playScene(null);
      },
    );
  });
}
