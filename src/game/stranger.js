/**
 * Kapitel 0, „Der Fremde“ (#94): Nach dem Moostempel wartet Morrhan am Waldpfad.
 * Kein Kampf, den man gewinnen kann: Er schickt Staubwellen, Lios Klinge fährt durch ihn
 * hindurch wie durch Rauch. Nach drei Hieben oder einer Weile bemerkt er das Amulett,
 * zerfällt zu Staub und zieht nach Süden, zum Leuchtturm. Danach eine kurze Wahl.
 * Flaggen: c0_meet (Begegnung vorbei). Wahl: choose('c0_meet', …), die Nacht greift sie auf.
 */
import { playScene, sfx } from '../audio/audio.js';
import { beat } from './beat.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { choose } from './choices.js';

/** Wo er steht: der Waldpfad unterhalb des Moostempels. */
export const MEET = { x: 18.5, y: 21.5 };
/** Sekunden, bis er von selbst aufhört; Hiebe, nach denen er das Amulett bemerkt. */
export const MEET_T = 14,
  MEET_HITS = 3;
const WAVE_T = 1.5;
/** Bis hierher nach Norden lässt der Staub Lio während der Begegnung (Tempeleingang bei y = 13). */
const BACK = 15.8;

/** Soll die Begegnung jetzt beginnen? (nach dem Moostempel, einmalig, vor der Nacht) */
export const meetDue = (S) => !!S.done.moss && !S.flags.c0_meet && !S.flags.c0_night;

/** Jedes Bild: beginnt die Begegnung, sobald Lio nach dem Moostempel in die Nähe kommt. */
export function meetWatch() {
  const S = game.S;
  if (game.meet || !S || !meetDue(S) || game.world !== game.over || game.world.id !== 'over')
    return;
  if (game.state !== 'play' || dlg) return;
  const d = Math.hypot(game.P.x / TS - MEET.x, game.P.y / TS - MEET.y);
  // erst ein Stück vom Tempeleingang weg, sonst schöbe ihn ein Treffer zurück hinein
  if (d < 6 && game.P.y / TS > 16.5) startMeet();
}

/** Startet die Begegnung. */
export function startMeet() {
  const S = game.S;
  if (!meetDue(S) || game.meet) return;
  const e = mkEnemy('morrhan', MEET.x * TS, MEET.y * TS);
  e.ghost = 1;
  e.hits = 0;
  e.hp = e.max = 1e6;
  game.ents = game.ents.filter((o) => o.boss);
  game.ents.push(e);
  game.meet = { e, t: 0, wave: 0.8, end: false };
  burst(e.x, e.y, '#6a6478', 30, 60, 1.2, 2.5);
  sfx.boss();
  playScene('dread');
  beat(1.1, () =>
    say([
      '|Am Waldpfad steht jemand in einem langen Mantel. Wo er steht, verliert das Moos seine Farbe.',
      'Fremder|Du hast meine Saat ausgerissen. Wie lästig.',
    ]),
  );
}

/** Treffer auf den Fremden (aus `hitEnemy`): kein Schaden, nur Rauch. */
export function ghostHit(e) {
  e.hits++;
  e.inv = 0.35;
  burst(e.x, e.y, '#9a9aa4', 14, 70, 0.8, 2);
  floatTxt(e.x, e.y - 22, e.hits === 1 ? 'Wie durch Rauch …' : '…', '#c8c4d4');
  sfx.door();
}

/** Jedes Bild: Staubwellen, Ende nach Hieben oder Zeit. */
export function meetTick(dt) {
  const m = game.meet;
  if (!m || m.end) return;
  if (game.world !== game.over) return endMeet(true);
  if (game.state !== 'play') return;
  const e = m.e,
    P = game.P;
  m.t += dt;
  m.wave -= dt;
  // Staubwand vor dem Tempeleingang: Treffer schieben Lio nicht zurück hinein
  if (P.y < BACK * TS) {
    P.y = BACK * TS;
    if (Math.random() < dt * 20) burst(P.x, P.y - 8, '#8a8a96', 2, 30, 0.6, 1.5);
  }
  // langsam näher, aber nie ganz heran
  const a = Math.atan2(P.y - e.y, P.x - e.x),
    d = Math.hypot(P.x - e.x, P.y - e.y);
  if (d > 44) {
    e.x += Math.cos(a) * 14 * dt;
    e.y += Math.sin(a) * 14 * dt;
  }
  // wo er steht, verliert alles die Farbe
  if (Math.random() < dt * 10) burst(e.x, e.y + 8, '#8a8a96', 1, 18, 0.9, 1.5);
  if (m.wave <= 0) {
    m.wave = WAVE_T;
    // Fächer aus Staubkugeln: langsam genug zum Ausweichen oder Durchrollen
    for (let i = -2; i <= 2; i++) {
      const fa = a + i * 0.3;
      game.shots.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(fa) * 75,
        vy: Math.sin(fa) * 75,
        k: 'orb',
        life: 2.6,
        dmg: 1,
        col: '#8a8a96',
      });
    }
    burst(e.x, e.y, '#6a6478', 10, 40);
  }
  if (e.hits >= MEET_HITS || m.t > MEET_T || game.S.hp < game.S.max * 0.3) {
    m.end = true;
    game.shots = game.shots.filter((s) => s.k !== 'orb');
    meetEnd(e.hits >= MEET_HITS);
  }
}

function meetEnd(struck) {
  say(
    [
      struck
        ? '|Deine Klinge fährt durch ihn hindurch. Kein Widerstand, nur kalter Rauch.'
        : '|Der Staub legt sich. Er hat dich nicht einmal ernst genommen.',
      'Fremder|… Dieses Licht an deinem Hals.',
      'Fremder|Behalt es noch ein wenig. Es wird mir mehr nützen, wenn es heller brennt.',
      '|Er zerfällt zu grauem Staub. Der Wind trägt ihn nach Süden – dorthin, wo der Leuchtturm steht.',
    ],
    () =>
      ask(
        '',
        'Der Staub ist fort. Das Moos bleibt grau.',
        [
          { t: '„Wer bist du?!“ rufen', tone: 'ehrlich' },
          { t: 'Die Klinge fester greifen', tone: 'still' },
        ],
        (k) => {
          choose('c0_meet', k, {
            t: 'Nach dem Moostempel stand ein Fremder aus Staub am Waldpfad. Er sah das Amulett.',
            k: ['Du hast ihm nachgerufen. Keine Antwort.', 'Du hast geschwiegen und gewartet.'][k],
            tone: ['ehrlich', 'still'][k],
          });
          endMeet(false);
          say([
            k === 0
              ? '|Nur das Echo antwortet. Aldren sollte davon wissen.'
              : '|Deine Hand zittert erst, als er weg ist. Aldren sollte davon wissen.',
          ]);
          store();
        },
        { timer: 6, def: 1 },
      ),
  );
}

/** Räumt auf; `abort`: Lio hat die Oberwelt verlassen, die Begegnung kommt beim nächsten Mal. */
export function endMeet(abort) {
  const m = game.meet;
  if (!m) return;
  game.ents = game.ents.filter((o) => o !== m.e);
  game.meet = null;
  playScene(null);
  if (abort) return;
  burst(m.e.x, m.e.y, '#9a9aa4', 40, 90, 1.4, 2.5, -20);
  game.S.flags.c0_meet = 1;
}
