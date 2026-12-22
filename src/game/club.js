/**
 * „BRICKS“ (Review-Vorschlag 17): Hat Lio die BEIZ in Bricks Namen eröffnet, ist sie sichtbar umgebaut, und beim
 * nächsten Besuch ist Eröffnungsabend. Es kommen, die noch leben und Lio kennen, aus allen Zeiten.
 */
import { playSong, sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { say } from '../ui/dialog.js';
import { addMarks } from './prizes.js';

/** Gäste: Bedingung, Aussehen, Platz im Raum und ihr Satz. */
export const GUESTS = [
  {
    f: 'kroh_saved',
    id: 'g_kroh',
    name: 'Kroh',
    col: '#3a3030',
    hair: '#1a1410',
    x: 5.5,
    y: 4.5,
    tx: 'Laut. Hell. Viele Leute. … Kroh bleibt.',
  },
  {
    f: 'ally_talia',
    id: 'g_talia',
    name: 'Talia',
    col: '#a83a2a',
    hair: '#2a1c12',
    x: 10.5,
    y: 4.4,
    tx: 'In Aurelia hat er mir in der Pause Wein zugeworfen. Quer durch die Arena. Er hat nie danebengeworfen.',
  },
  {
    f: 'ally_maren',
    id: 'g_maren',
    name: 'Maren',
    col: '#2a5a7a',
    hair: '#c08a3a',
    x: 4.6,
    y: 7.6,
    tx: 'Bester Koch, den ich je hatte. Er hat alles anbrennen lassen. Auf den Koch!',
  },
  {
    f: 'steam_end',
    id: 'g_hanna',
    name: 'Hanna',
    col: '#6a4a2a',
    hair: '#c8642a',
    x: 11.5,
    y: 6.6,
    tx: 'Ich hab die Lichtanlage verkabelt. Wenn es raucht, gehört das so.',
  },
  {
    f: 'ally_ida',
    id: 'g_ida',
    name: 'Ida',
    col: '#4a4a8a',
    hair: '#e8d8a0',
    x: 6.5,
    y: 7.6,
    tx: 'Ich habe eine Aufnahme von ihm. Drei Sekunden. Er sagt: „Nicht auf der Liste.“ Ich spiel sie um Mitternacht.',
  },
  {
    f: 'ally_kira',
    id: 'g_kira',
    name: 'Kira',
    col: '#2a2a3a',
    hair: '#e04ad0',
    x: 12.6,
    y: 7.4,
    tx: 'Er hätte gesagt: „Zu viele Leute, zu wenig Klasse.“ Und dann hätte er alle reingelassen.',
  },
];

/** Umbau: roter Teppich, sein Bild über der Bar. Mehr Licht zeichnet `drawClub`. */
export function dressClub(w) {
  if (!game.S.flags.brick_club) return;
  w.lm.push(
    { k: 'in_carpet', x: 9, y: 8, pw: 1, ph: 2 },
    { k: 'in_photo', x: 10, y: 1, pw: 1, ph: 1 },
  );
}

/** Einmaliger Eröffnungsabend, sobald Lio den umgebauten Club betritt. */
export function openingNight() {
  const S = game.S,
    f = S.flags;
  if (!f.brick_club || f.club_open) return;
  f.club_open = 1;
  const w = game.world,
    here = GUESTS.filter((g) => f[g.f]);
  w.npcs.push(...here.map((g) => ({ ...g })));
  store();
  setTimeout(() => {
    if (game.world !== w) return;
    say(
      [
        '|Der Laden ist voll. An der Wand hängt ein Bild: schwarzer Anzug, schwarze Brille, kein Lächeln.',
        here.length
          ? '|Und dazwischen Gesichter, die es hier gar nicht geben dürfte. Sie sind durch den Strudel gekommen.'
          : '|Du kennst niemanden davon. Die anderen haben es nicht geschafft.',
        'Bodo|Ruhe! … RUHE! Heute zahlt keiner. Er hätte getobt.',
        'Dr. Munti|Ich leg jetzt was auf. Danach ist eine Minute Pause. Keine Schweigeminute. Er hätte sie gehasst.',
      ],
      () => {
        playSong(null);
        setTimeout(() => {
          if (game.world !== w) return;
          say(
            [
              '|Die Musik geht aus. Alle setzen eine Sonnenbrille auf. Einer nach dem anderen.',
              '|Niemand sagt etwas. Dann ruft jemand ganz hinten: „NICHT AUF DER LISTE!“ Und alle lachen, und manche weinen.',
            ],
            () => {
              playSong('club');
              addMarks(5);
              sfx.secret();
              for (let i = 0; i < 6; i++)
                burst(
                  (4 + i * 1.6) * 16,
                  70,
                  ['#ff4ad0', '#4ae0ff', '#ffd24a'][i % 3],
                  16,
                  90,
                  1.4,
                  2.4,
                  40,
                );
              store();
              say([
                'Bodo|Fünf Bierdeckel aufs Haus. Und jetzt red mit den Leuten. Die sind weit gereist.',
              ]);
            },
          );
        }, 1600);
      },
    );
  }, 900);
}

/** Gespräch mit einem Gast des Abends. Liefert true, wenn hier geantwortet wurde. */
export function talkGuest(n) {
  if (!n.tx || !n.id.startsWith('g_')) return false;
  say([`${n.name}|${n.tx}`]);
  return true;
}
