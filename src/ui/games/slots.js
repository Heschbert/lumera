/**
 * Funkelautomat (BEIZ): 5 Funken Einsatz, drei Walzen, jede stoppt man selbst. Die Walze rutscht
 * noch aus, das Ergebnis ist also Glück. Tippen irgendwo oder Hebel runterwischen; Leertaste.
 */
import { noise, tone } from '../../audio/audio.js';
import { game } from '../../core/state.js';
import { CYAN, GOLD, GREEN, PINK, RED, clubScene } from './club.js';

const COST = 5,
  STEP = 15; // Abstand der Symbole auf der Walze

const PAL = { r: '#e0384c', R: '#8e1a30', y: '#ffc83a', Y: '#b87a1a', b: '#4aa8f0', B: '#2060b0' };
Object.assign(PAL, { w: '#ffffff', v: '#8a5ae0', V: '#5a34a0', o: '#ff8a2e' });
/** Reihenfolge auf der Walze; die Sieben zahlt den Jackpot. */
const SYM = [
  [
    '....y....',
    '....y....',
    '...yyy...',
    'yyywyyyyy',
    '.yywyyyY.',
    '..yyyyY..',
    '..yyyyY..',
    '.yyY.yYY.',
    '.yY...YY.',
  ],
  [
    '.........',
    '..bbbbb..',
    '.bwwbbbB.',
    'bbwbbbbBB',
    '.bbbbbBB.',
    '..bbbBB..',
    '...bBB...',
    '....B....',
    '.........',
  ],
  [
    '.........',
    '.rr...rr.',
    'rwrr.rrrR',
    'rwrrrrrrR',
    'rrrrrrrRR',
    '.rrrrrRR.',
    '..rrrRR..',
    '...rRR...',
    '....R....',
  ],
  [
    '...vvv...',
    '.vvvV....',
    '.vvV.....',
    'vvV......',
    'vvV......',
    'vvvV....v',
    '.vvvVVvv.',
    '..vvvvv..',
    '.........',
  ],
  [
    'rrrrrrrr.',
    'rwwwwwrR.',
    'rRRRRrrR.',
    '....rrR..',
    '...rrR...',
    '...rrR...',
    '..rrR....',
    '..rrR....',
    '..rrR....',
  ],
  [
    '....o....',
    '.o..o..o.',
    '..yyyyy..',
    '..ywyyY..',
    'ooyyyyYoo',
    '..yyyyY..',
    '..yYYYY..',
    '.o..o..o.',
    '....o....',
  ],
];
const SEVEN = 4;

/** Gewinn für drei Symbole. */
export function slotWin([a, b, c]) {
  if (a === b && b === c) return a === SEVEN ? 100 : 40;
  return a === b || b === c || a === c ? 8 : 0;
}

export function slotsGame() {
  const S = game.S;
  // Walze: `pos` in Symbolen, `to` Ziel beim Ausrutschen, `st` 0 steht, 1 dreht, 2 rutscht aus
  const reels = [0, 1, 2].map((i) => ({ pos: i * 2, st: 0, v: 0, to: 0, bump: 0 }));
  let stopped = 3,
    lever = 0,
    flash = 0,
    win = 0,
    paid = 0,
    idle = 0;
  const at = (r) => ((Math.round(r.pos) % 6) + 6) % 6;
  const settled = () => stopped === 3 && reels.every((r) => !r.st);

  const done = () => {
    win = slotWin(reels.map(at));
    paid = 0;
    S.sparks += win;
    if (!win) {
      sc.msg = 'Nichts. Der Automat kichert leise.';
      return tone(180, 0.25, 'triangle', 0.05, -60);
    }
    flash = win >= 40 ? 3 : 1.2;
    sc.msg =
      win >= 100 ? 'JACKPOT! Die ganze BEIZ jubelt.' : win >= 40 ? 'Drei Gleiche!' : 'Ein Paar!';
    sc.burst(80, 62, win >= 40 ? 60 : 14, [GOLD, '#fff6d8', '#ff9a2e'], win >= 40 ? 110 : 60);
    if (win >= 100) sc.shake = 0.6;
    const notes = win >= 40 ? [0, 4, 7, 12, 16, 19, 24] : [0, 4, 7];
    notes.forEach((n, i) => tone(523 * 2 ** (n / 12), 0.15, 'triangle', 0.05, 0, i * 0.1));
  };
  const act = () => {
    if (settled()) {
      if (S.sparks < COST) return (sc.msg = 'Zu wenig Funken. Der Automat schaut dich traurig an.');
      S.sparks -= COST;
      stopped = win = flash = 0;
      lever = 0.4;
      reels.forEach((r) => Object.assign(r, { st: 1, v: 11 + Math.random() * 4 }));
      sc.msg = 'Tippen stoppt die erste Walze.';
      noise(0.3, 0.1, 1200, 300);
      return;
    }
    const r = reels[stopped];
    if (!r) return;
    r.st = 2;
    // rutscht zwei bis sieben Symbole weiter; schnelles Tippen bringt also nichts
    r.to = Math.ceil(r.pos) + 2 + Math.floor(Math.random() * 6);
    stopped++;
    sc.msg = ['', 'Noch zwei …', 'Und die letzte!', '…'][stopped];
  };
  const sc = clubScene({
    title: 'Funkelautomat',
    label: 'Funkelautomat: tippen dreht, tippen stoppt jede Walze',
    tap: act,
    flick: (dx, dy) => dy > 0 && act(),
    key(e, down) {
      if (e.code !== 'Space' && e.code !== 'Enter') return false;
      if (down && !e.repeat) act();
      return true;
    },
    wall(px) {
      // Gehäuse
      px(39, 25, 82, 54, '#1a1224');
      px(40, 24, 80, 54, '#8a1e34');
      px(40, 24, 80, 2, '#d04a5a');
      px(40, 24, 2, 54, '#b03048');
      px(116, 26, 4, 52, '#5a1024');
      px(46, 30, 68, 32, '#3a2410');
      px(47, 31, 66, 30, GOLD);
      px(49, 33, 62, 26, '#2a1a08');
      px(50, 64, 60, 12, '#3a0c1c');
      px(121, 46, 5, 8, '#5a5a66');
    },
    tick(dt) {
      lever = Math.max(0, lever - dt);
      flash = Math.max(0, flash - dt);
      idle += dt;
      if (paid < win) paid = Math.min(win, paid + dt * Math.max(20, win));
      reels.forEach((r, i) => {
        r.bump = Math.max(0, r.bump - dt * 5);
        const before = Math.floor(r.pos);
        if (r.st === 1) r.pos += r.v * dt;
        else if (r.st === 2) {
          const rest = r.to - r.pos;
          // Letzte Walze bei einem Paar: länger zittern lassen
          const tense = i === 2 && at(reels[0]) === at(reels[1]) ? 0.55 : 1;
          r.pos += Math.max(1.6, Math.min(r.v, rest * 5)) * tense * dt;
          if (r.pos >= r.to) {
            r.pos = r.to;
            r.st = 0;
            r.bump = 1;
            noise(0.08, 0.14, 500, 120);
            tone(500 + i * 150, 0.08, 'square', 0.04);
            if (settled()) done();
          }
        }
        if (Math.floor(r.pos) !== before && i === reels.findIndex((q) => q.st))
          tone(260, 0.02, 'square', 0.012);
      });
    },
    draw(sc) {
      const { px, g, s } = sc;
      reels.forEach((r, i) => {
        const x = 50 + i * 21;
        px(x, 34, 18, 24, '#fff6d8');
        g.save();
        g.beginPath();
        g.rect(sc.ox + x * s, sc.oy + 34 * s, 18 * s, 24 * s);
        g.clip();
        const base = Math.floor(r.pos);
        for (let k = -1; k <= 2; k++) {
          const y = 46 + (r.pos - base - k) * STEP + Math.sin(r.bump * 6) * r.bump * 2;
          sc.sprite(SYM[(((base + k) % 6) + 6) % 6], PAL, x + 4.5, y - 4.5);
        }
        g.restore();
        // Wölbung der Walze
        px(x, 34, 18, 3, 'rgba(40,20,0,.45)');
        px(x, 37, 18, 2, 'rgba(40,20,0,.2)');
        px(x, 53, 18, 2, 'rgba(40,20,0,.2)');
        px(x, 55, 18, 3, 'rgba(40,20,0,.45)');
        if (!settled() && i === stopped) {
          px(x - 1, 33, 20, 1, CYAN);
          px(x - 1, 58, 20, 1, CYAN);
        }
      });
      const hot = flash > 0 && Math.sin(sc.t * 20) > 0;
      px(48, 46, 2, 1, RED);
      px(111, 46, 2, 1, RED);
      if (hot) sc.glow(80, 46, 50, '255,215,122', 0.4);
      // Lauflichter
      for (let i = 0; i < 17; i++) {
        const on = flash > 0 ? hot : (i + Math.floor(sc.t * 6)) % 3 === 0;
        for (const y of [27, 62]) px(44 + i * 4.5, y, 2, 2, on ? '#fff2b0' : '#7a4a1a');
      }
      // Anzeige
      sc.text(
        win ? `+${Math.round(paid)}` : settled() ? 'Einsatz 5' : '· · ·',
        80,
        72.5,
        8,
        win ? GOLD : '#ffb0c0',
      );
      // Hebel
      const pull = Math.sin((lever / 0.4) * Math.PI) * 22;
      px(125, Math.min(50, 30 + pull), 2, Math.abs(20 - pull) + 1, '#c8c8d4');
      px(123, 26 + pull, 6, 6, '#1a1224');
      px(124, 27 + pull, 4, 4, RED);
      px(124, 27 + pull, 2, 1, '#ffb0b8');
      // Gewinnplan
      const row = (y, t, n, on) => {
        sc.text(t, 3, y, 5, on ? GOLD : '#c8bcd8', 'left');
        sc.text(String(n), 37, y, 5, on ? GOLD : '#f4ead2', 'right');
      };
      sc.sprite(SYM[SEVEN], PAL, 3, 31);
      sc.text('× 3', 14, 38, 5, win === 100 ? GOLD : '#c8bcd8', 'left');
      sc.text('100', 37, 38, 5, win === 100 ? GOLD : '#f4ead2', 'right');
      row(49, 'Drei', 40, win === 40);
      row(59, 'Paar', 8, win === 8);
      sc.text('Funken', 146, 58, 5, '#c8bcd8');
      sc.text(String(Math.round(S.sparks - win + paid)), 146, 67, 8, GOLD);
      if (settled() && idle % 1.2 < 0.8) sc.text('Tippen!', 146, 76, 5, GREEN);
      sc.glow(80, 24, 40, '255,74,208', 0.12);
      px(40, 23, 80, 1, PINK);
    },
  });
  sc.msg = 'Fünf Funken. Tippen dreht, dann stoppst du jede Walze selbst.';
}
