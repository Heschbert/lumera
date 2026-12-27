/**
 * Dr. Muntis Quiz als kleine Show am DJ-Pult (BEIZ): Leuchttafel mit der Frage, vier Antworten zum
 * Antippen, fünf Lampen für die Runde. `questions`: [Frage, richtig, drei falsche]; `onDone(right)`
 * kommt nach der letzten Frage. Tastatur: 1 bis 4.
 */
import { noise, tone } from '../../audio/audio.js';
import { CYAN, GOLD, GREEN, PINK, RED, clubScene } from './club.js';

export const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

const YES = ['Richtig!', 'Sitzt!', 'Jawoll!', 'Weltklasse!'];

export function quizGame(questions, onDone) {
  let i = 0,
    opts = [],
    pickd = -1,
    mood = 0,
    right = 0;
  const marks = [];
  const load = () => {
    opts = shuffle(questions[i].slice(1));
    pickd = -1;
    sc.info = `Frage ${i + 1} von ${questions.length}`;
    sc.msg = '';
    tone(330, 0.08, 'triangle', 0.04);
    tone(440, 0.12, 'triangle', 0.04, 0, 0.09);
  };
  const answer = (j) => {
    if (pickd >= 0 || sc.locked || !opts[j]) return;
    pickd = j;
    const ok = opts[j] === questions[i][1];
    marks.push(ok);
    if (ok) {
      right++;
      mood = 1;
      sc.msg = `Dr. Munti: „${YES[i % YES.length]}“`;
      [0, 7, 12].forEach((n, k) => tone(523 * 2 ** (n / 12), 0.12, 'triangle', 0.05, 0, k * 0.07));
      sc.burst(80, 66, 18, [GREEN, GOLD, '#fff'], 70);
    } else {
      sc.msg = `Dr. Munti: „Falsch. Es ist ${questions[i][1]}.“`;
      sc.shake = 0.2;
      tone(150, 0.35, 'sawtooth', 0.04, -50);
      noise(0.2, 0.05, 900, 200);
    }
    sc.after(ok ? 1.1 : 2, () => {
      if (++i < questions.length) return load();
      sc.win(`${right} von ${questions.length}`, 1.6);
    });
  };
  const sc = clubScene({
    title: 'Dr. Muntis Quiz',
    label: 'Quiz: die richtige Antwort antippen',
    onWin: () => onDone(right),
    key(e, down) {
      const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      if (!n) return false;
      if (down) answer(+n[1] - 1);
      return true;
    },
    buttons: () =>
      opts.map((label, j) => {
        const good = pickd >= 0 && label === questions[i]?.[1],
          bad = pickd === j && !good;
        return {
          id: 'a' + j,
          x: j % 2 ? 82 : 4,
          y: j < 2 ? 51 : 66,
          w: 74,
          h: 13,
          label,
          size: 6,
          edge: good ? '#b8ffd0' : bad ? '#ffb0a8' : CYAN,
          col: good ? '#1f8a4a' : bad ? '#a02a2a' : pickd >= 0 ? '#1a1430' : '#2a1e54',
          ink: pickd >= 0 && !good && !bad ? '#7a6a9a' : '#fff6d8',
          act: () => answer(j),
        };
      }),
    wall(px) {
      // DJ-Pult links und blau-weißer Schal an der Wand
      for (let k = 0; k < 8; k++) px(1 + k * 4, 25, 4, 5, k % 2 ? '#ffffff' : '#2a5ac8');
    },
    tick: (dt) => (mood = Math.max(0, mood - dt)),
    draw(sc) {
      const { px, g, s } = sc;
      // Leuchttafel mit der Frage
      px(36, 25, 120, 23, PINK);
      px(37, 26, 118, 21, '#0e0a1c');
      const q = questions[Math.min(i, questions.length - 1)][0];
      g.font = `700 ${7 * s}px "Pixelify Sans",sans-serif`;
      const lines = [''];
      for (const word of q.split(' ')) {
        const next = (lines.at(-1) + ' ' + word).trim();
        if (g.measureText(next).width > 110 * s && lines.at(-1)) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      lines.forEach((l, n) =>
        sc.text(l, 96, 39 - (lines.length - 1) * 4.2 + n * 8.4, 7, '#fff6d8', 'center', 118),
      );
      // Munti wippt am Pult, bei richtigen Antworten springt Doktor Ambiente
      sc.who('djflux', 17, 46, {
        hop: mood ? Math.abs(Math.sin(sc.t * 12)) * 5 : Math.abs(Math.sin(sc.t * 6.5)) * 1.5,
      });
      px(1, 38, 33, 10, '#0e0a1c');
      px(2, 39, 31, 9, '#241a44');
      px(2, 39, 31, 1, PINK);
      for (const x of [5, 20]) {
        px(x, 41, 10, 6, '#0e0a1c');
        px(x + 4 + Math.cos(sc.t * 5) * 3, 44 + Math.sin(sc.t * 5) * 2, 1, 1, CYAN);
      }
      // Rundenlampen
      questions.forEach((_, n) => {
        const c = marks[n] === undefined ? (n === i ? GOLD : '#4a3a6a') : marks[n] ? GREEN : RED;
        px(106 + n * 7, 12, 5, 5, '#1a1224');
        px(107 + n * 7, 13, 3, 3, c);
      });
    },
  });
  load();
}
