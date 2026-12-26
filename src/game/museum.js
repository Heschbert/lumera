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
      ? '|Ein Stück Höhlenwand: ein Junge und ein Jäger, Seite an Seite vor einem großen Feuer.'
      : '|Ein Stück Höhlenwand: ein Junge vor einem großen Feuer. Neben ihm ein durchgestrichener Jäger.',
  statue: () => '|Eine Marmorstatue. Dein Gesicht. Auf dem Sockel: „Der Fremde aus dem Wirbel“.',
  storm: () =>
    '|Ein Seestück. Ein winziges Schiff unter einer riesigen Welle, am Mast eine Laterne. Du riechst wieder das Salz.',
  names: (f) =>
    f.stahl_freed
      ? '|Ein vergilbtes Blatt mit vierzig Namen. Daneben ein Foto: Arbeiter, die in die Sonne blinzeln.'
      : '|Ein Foto aus Rußheim: Automaten mit grauen Augen. Einer hat ein Herz auf dem Handgelenk. Der Rahmen für die Namen ist leer.',
  bulb: (f) =>
    f.edda_saved
      ? '|Eine Glühbirne aus Volthafen. „Von Edda Volt persönlich abgeschaltet“, steht auf dem Schild.'
      : '|Eine zerbrochene Glühbirne aus Volthafen. „Der dunkle Winter“, steht darunter.',
  film: () =>
    '|Ein Stummfilm, immer dieselben Sekunden: Ein Junge rennt mit einem Licht durch eine dunkle Stadt. Er kommt nie an.',
  bricius: () =>
    '|Ein Ölbild. Ein Mann in antiker Rüstung, in der Hand eine kleine Flamme. Und auf der Nase eine schwarze Sonnenbrille.',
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
      : 'Besucherin|Den Film gab es schon, als meine Großmutter klein war. Sie hat gesagt, am Ende kommt er an. Aber das Ende fehlt.',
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
      'Kurator|Willkommen in der Sonderausstellung. Er taucht in jeder Epoche auf. Immer derselbe Junge. Kommen Sie, ich zeige es Ihnen.',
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
        'Kurator|Bricius, Gründer des Ordens der Glut. Etwa 500 vor unserer Zeit. Niemand weiß, woher er die Brille hatte. Experten halten sie für eine spätere Übermalung.',
        'Kira|… Lio. Der Typ am Zeitstrudel. Der mit der Brille. Der sieht genauso aus.',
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
