/**
 * Kapitel 2: Nachts summt Morrhan Miras Lied in der leeren Arena. Im Sand liegen drei, die zu Staub zerfallen. Wer bei ihnen
 * bleibt, rettet sie, und jedes Mal löst sich eines der vier Lichter um Lio, und dem Lied fehlt ein Ton. So lernt Lio den
 * Preis des Rettens, bevor Morrhan ihn ausspricht. Verlieren kann man nicht: Auch vorbeigehen ist eine Antwort (`r.saved`).
 */
import { hum, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { ask, say } from '../ui/dialog.js';
import { ARENA } from '../world/arena.js';
import { FALLEN, SEAT, genLied } from '../world/lied.js';
import { choose, consequence } from './choices.js';
import { enterWorld } from './flow.js';
import { endRun } from './run.js';
import { MORRHAN } from './stage.js';

/** Sekunden bei jemandem, bis er gerettet ist, und bis er ohne Hilfe zerfällt. */
export const HOLD = 1.5,
  DUST = 13;
const NEAR = 21;

const call = (r, tx, sub = '', life = 5) => (r.call = { tx, sub, t: 0, life });
const dist = (o) => Math.hypot(o.x * TS - game.P.x, o.y * TS - game.P.y);

/** Morrhans Sätze nach jedem Geretteten. */
const COUNT = [
  'Er atmet. Hör hin: Ein Ton fehlt.',
  'Noch einer. Und noch ein Ton.',
  'Ein Kind. Natürlich.',
];
const LEFT = [
  'Den lässt du liegen. Interessant.',
  'Du lernst schnell.',
  'Selbst das Kind. Für sie, ja?',
];

export const lied = {
  flag: 'an_mor',
  dir: 1,
  gen: genLied,
  gate: (S, w) =>
    w.id === 'anti' && S.flags.an_talia && !S.flags.an_mor && !S.flags.an_oracle && !S.done.labyr,
  init(w) {
    game.comp = null; // Talia schläft
    const m = { ...MORRHAN, x: SEAT.x, y: SEAT.y, pose: 'kneel', guest: 1 };
    w.npcs = [m];
    return {
      dark: 0.84,
      light: 74,
      i: -1,
      wait: 0,
      notes: 4,
      saved: 0,
      sing: 1.2,
      flies: [],
      body: null,
      m,
      back: { ...game.S.pos },
    };
  },
  begin(r) {
    say(['|In der Nacht weckt dich ein Lied. Es kommt aus der leeren Arena.'], () =>
      call(r, 'Geh dem Lied nach', '', 6),
    );
  },
  tick(r, dt) {
    const P = game.P;
    if (r.call && (r.call.t += dt) > r.call.life) r.call = null;
    // Das Lied: so viele Töne, wie Lichter um Lio kreisen
    if ((r.sing -= dt) < 0) {
      r.sing = 3.6;
      if (r.notes && r.i < FALLEN.length) hum(r.notes, 0.045);
    }
    for (const f of [...r.flies]) if ((f.t += dt / 0.9) >= 1) r.flies.splice(r.flies.indexOf(f), 1);
    if (r.i < 0) {
      if (P.y > (ARENA.y + ARENA.ry - 1.6) * TS) return;
      call(r, '„Komm nur. Heute tue ich dir nichts.“', 'Morrhan', 3.4);
      r.i = 0;
      r.wait = 3;
      return;
    }
    if (r.i < FALLEN.length) return fallen(r, dt);
    if (r.wait > 0) return void (r.wait -= dt);
    if (!r.up) {
      r.up = 1;
      call(r, 'Geh zu ihm', '', 30);
    }
    if (dist(r.m) < 30) talk(r);
  },
  land(r) {
    const f = game.S.flags,
      { x, y } = r.back;
    f.mem_known = 1;
    enterWorld(game.over, x, y, 0);
    game.S.pos = { x, y };
    store();
  },
};

function fallen(r, dt) {
  if (r.wait > 0) return void (r.wait -= dt);
  const w = game.world;
  if (!r.body) {
    const o = FALLEN[r.i],
      n = {
        ...o,
        id: 'sand' + r.i,
        pose: 'lie',
        col: '#8e8e9c',
        hair: '#6c6c7a',
        alpha: 1,
        guest: 1,
      };
    w.npcs.push(n);
    r.body = { n, o, t: 0, hold: 0 };
    tone(220, 1.2, 'sine', 0.05, -60);
    burst(o.x * TS, o.y * TS, '#b8b8c6', 16, 40, 0.9, 2);
    if (!r.i) call(r, 'Da zerfällt jemand zu Staub!', 'Lauf hin und bleib bei ihm', 6);
    else call(r, r.i === 1 ? 'Dort drüben, noch einer!' : 'Ein Kind!', '', 3.5);
    return;
  }
  const b = r.body,
    { n, o } = b;
  if (b.done) {
    // aufstehen und im Dunkel verschwinden, oder verwehen
    b.done += dt;
    if (b.saved) {
      if (b.done > 0.6) n.alpha = Math.max(0.01, 1 - (b.done - 0.6) / 1.6);
    } else n.alpha = 0.01;
    if (b.done < 3) return;
    w.npcs = w.npcs.filter((q) => q !== n);
    r.body = null;
    r.i++;
    r.wait = 0.5;
    return;
  }
  b.t += dt;
  const by = dist(o) < NEAR;
  b.hold = by ? b.hold + dt : Math.max(0, b.hold - dt * 0.6);
  n.alpha = Math.max(0.25, 1 - (b.t / DUST) * 0.75);
  if (Math.random() < dt * (6 + b.t))
    burst(o.x * TS + 4, o.y * TS, '#a8a8b8', 1, 22, 0.8, 1.6, -14);
  if (b.hold >= HOLD) {
    r.saved++;
    r.notes--;
    r.flies.push({ t: 0, k: r.notes, x: o.x * TS, y: o.y * TS });
    Object.assign(n, { pose: undefined, col: o.col, hair: o.hair, alpha: 1 });
    b.done = 0.01;
    b.saved = 1;
    sfx.heart();
    burst(o.x * TS, o.y * TS, '#ffe9a8', 22, 60, 0.9, 2);
    call(r, `„${COUNT[r.i]}“`, 'Morrhan', 3.4);
  } else if (b.t > DUST && !by) {
    b.done = 0.01;
    burst(o.x * TS, o.y * TS, '#a8a8b8', 34, 54, 1.4, 2.4);
    call(r, `„${LEFT[r.i]}“`, 'Morrhan', 3.4);
  }
}

function talk(r) {
  const f = game.S.flags,
    n = r.saved;
  if (r.said) return;
  r.said = 1;
  r.call = null;
  r.m.pose = undefined;
  say(
    [
      n === 3
        ? 'Morrhan|Nur Sand. Aber du hast gehört, was übrig ist: ein Ton. Es war Miras Lied.'
        : n
          ? 'Morrhan|Nur Sand. Aber du hast gehört, was fehlt. Es war Miras Lied.'
          : 'Morrhan|Nur Sand. Das Lied ist noch ganz, es ist Miras. Und drei liegen da. So habe ich auch angefangen.',
      'Morrhan|So rechnet dein Amulett. Ein Mensch gerettet, eine Erinnerung weniger. Nicht deine. Ihre.',
      'Morrhan|Frag das Orakel. Ich lüge dich nicht an. Das habe ich nur einmal getan. Bei meiner Tochter.',
    ],
    () =>
      ask(
        'Morrhan',
        'Du würdest für sie auch alles auslöschen. Sag nicht, dass es anders ist.',
        [
          { t: '„Ich bin nicht wie du.“', tone: 'hart' },
          { t: '„Wie hieß sie?“', tone: 'mit' },
        ],
        (k) => {
          f.an_mor = f.mem_known = 1;
          choose('an_mor', k, {
            t: 'In der leeren Arena von Aurelia saß Morrhan. Er zeigte dir, was das Retten kostet.',
            k:
              k === 0
                ? 'Du hast gesagt, du bist nicht wie er.'
                : 'Du hast nach seiner Tochter gefragt.',
            tone: k === 0 ? 'hart' : 'mit',
            npc: 'morrhan',
          });
          consequence(
            'an_mor',
            'Jede Rettung nimmt Mira eine Erinnerung. Die Muscheln können sie festhalten.',
          );
          store();
          say(
            [
              k === 0
                ? 'Morrhan|Das habe ich auch gesagt. Am Anfang.'
                : 'Morrhan|… Nova. Das hat mich lange keiner mehr gefragt. Sie hat Steine gesammelt. Sterne, hat sie gesagt.',
              '|Dann ist er fort. „Muscheln vergessen das Meer nie“, sagt Mira immer. Vielleicht vergessen sie auch sonst nichts.',
            ],
            endRun,
          );
        },
      ),
  );
}
