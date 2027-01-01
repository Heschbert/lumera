/**
 * Kapitel 5, Ankunft in Volthafen: Die Stadt liegt im Dunkeln, alle warten auf dem Platz. Wer dort ankommt, erlebt die
 * Eröffnungsfeier: Edda legt den Hebel um, Laterne um Laterne flammt auf, und das Licht nimmt sich, was es braucht.
 */
import { playScene, sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { dlg, say } from '../ui/dialog.js';
import { FRONT_ROW, GUESTS, TRIBUNE } from '../world/volthafen.js';
import { beat, glide, sceneOn } from './beat.js';
import { stage } from './stage.js';

/** Ankunft am Hafen: dunkle Stadt, Stimmen vom Platz. */
export function elecArrive() {
  const f = game.S.flags;
  if (f.el_arr || f.el_dark) return;
  f.el_dark = 1;
  store();
  say([
    '|Du bist in der Zeit der ersten Glühbirnen. Die Stadt Volthafen ist noch dunkel. Aber heute Nacht wird gefeiert, auf dem Platz im Norden.',
  ]);
}

/** Jedes Bild: Lio kommt auf den Platz. */
export function feastTick() {
  const S = game.S;
  if (game.world?.id !== 'elec' || !S || dlg) return;
  if (game.state !== 'play' || sceneOn()) return;
  if (S.flags.el_arr) {
    // Das Fest geht weiter; eine abgebrochene Szene lässt die Stadt nicht dunkel zurück
    if (game.voltAt === Infinity) game.voltAt = -99;
    if (game.leverUp) game.leverUp = 0;
    if (game.sip) game.sip = null;
    if (!S.flags.el_ida) guests().forEach((n) => (n.hop ??= 0.35));
    return;
  }
  const x = game.P.x / TS,
    y = game.P.y / TS;
  if (x > 28 && x < 44 && y > 36 && y < 46.5) feast();
}

const guests = () => game.world.npcs.filter((n) => n.id.startsWith('gast'));

function feast() {
  const f = game.S.flags,
    { x, y } = FRONT_ROW,
    T = TRIBUNE;
  game.voltAt = Infinity; // Edda hat den Hebel noch nicht umgelegt (render/voltnight.js)
  game.leverUp = 1;
  game.lever = 0;
  f.el_arr = 1;
  store();
  stage(
    {
      x,
      y,
      dir: 1,
      stay: 1,
      keep: ['nora', 'hanne', 'lotte', 'emil', ...GUESTS.map((n) => n.id)],
      move: { nora: [T.edda.x, T.edda.y] },
      cast: [
        {
          id: 'x_mutter',
          name: '',
          col: '#5a5a6a',
          hair: '#8a7a6a',
          lady: true,
          x: x - 1.1,
          y,
          dir: 1,
        },
        {
          id: 'x_bote',
          name: '',
          col: '#8a5a2a',
          hair: '#3a2210',
          kid: 1,
          hat: 'bowler',
          x: x + 1.2,
          y: y + 7,
        },
      ],
    },
    (end) => {
      const nora = game.world.npcs.find((n) => n.id === 'nora');
      const wide = { x: T.cx * TS, y: 37 * TS, low: 40 * TS, head: 31.3 * TS, zoom: 0.8 };
      game.stageFocus = wide;
      say(
        [
          '|Der Platz ist voller Menschen. Auf der Bühne steht die Erfinderin Edda Volt neben einem großen Hebel.',
          'Edda Volt|Mein Bruder Theo hat sich als Kind im Dunkeln verlaufen und kam nie zurück. Das soll keinem Kind mehr passieren!',
        ],
        () => {
          glide(nora, T.lever.x - 0.9, T.edda.y, 0.9);
          beat(1.3, () => {
            game.lever = game.tm;
            sfx.arc();
            beat(0.7, () => {
              game.voltAt = game.tm;
              game.shake = 0.2;
              sfx.flame();
              beat(1.1, () => cheer(() => forget(end)));
            });
          });
        },
      );
    },
  );
}

function cheer(next) {
  const T = TRIBUNE;
  guests().forEach((n) => (n.hop = 1));
  sfx.crowd(1.5);
  ['#ffd76a', '#ff8a6a', '#8fe0ff', '#fff2c0', '#e06a8a'].forEach((c, i) =>
    burst((T.x + 0.8 + i * 1.35) * TS, 39.6 * TS, c, 14, 60, 1.8, 2, 26),
  );
  beat(2, () => say(['Edda Volt|Volthafen wird nie wieder dunkel!'], next));
}

/** Zwischen all dem Jubel: eine Frau, der ein Name fehlt. */
function forget(end) {
  const { x, y } = FRONT_ROW,
    her = game.world.npcs.find((n) => n.id === 'x_mutter');
  playScene('dread');
  guests().forEach((n) => (n.hop = 0.35));
  game.stageFocus = { x: (x - 0.5) * TS, y: (y - 2) * TS, low: (y + 0.7) * TS, zoom: 1.05 };
  her.dir = 0;
  game.sip = { x: her.x, y: her.y, t: game.tm + 0.5 };
  beat(1.9, () => {
    game.P.dir = 2;
    say(
      [
        '|Eine Frau neben dir hört auf zu klatschen. „Wie heißt noch mal … mein Sohn?“ Die Lampen nehmen den Menschen die Erinnerung!',
      ],
      () => {
        game.sip = null;
        glide(her, x - 1.6, y + 4.6, 2.2);
        const boy = game.world.npcs.find((n) => n.id === 'x_bote');
        glide(boy, x + 1.1, y + 0.1, 1.5);
        beat(1.8, () => {
          game.P.dir = 3;
          boy.dir = 2;
          say(
            [
              '|Ein Junge gibt dir einen Zettel: „Ich weiß, was mit den Lampen nicht stimmt. Komm zum Funkturm im Osten. Ida, Funkerin“',
            ],
            () => {
              game.leverUp = 0;
              end();
            },
          );
        });
      },
    );
  });
}

/** Was die Festgäste und die Leute im Armenviertel sagen, wenn man sie anspricht. */
export const GUEST_LINES = [
  'So hell! Ich sehe jede Falte. An allen anderen.',
  'Auf Edda Volt! Auf … wie heißt die Straße hier?',
  'Mein Mann ist auch irgendwo. Groß, glaube ich.',
  'Heute geht keiner schlafen. Wozu auch?',
  'Hören Sie das Summen? Das kommt von den Lampen.',
];
export const SLUM_LINES = [
  'Bei uns brennt keine Lampe. Dafür weiß ich noch, wie ich heiße.',
  'Strom war uns zu teuer. Zum Glück, sag ich inzwischen.',
  'Die da drüben vergessen ihre Kinder. Wir teilen uns eine Kerze.',
  'Setz dich ans Fass. Kostet nichts.',
  'Nachts kommen Leute aus der Stadt her. Hier im Dunkeln fällt ihnen wieder ein, wer sie sind.',
];
