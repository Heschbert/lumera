/**
 * Höher oder Tiefer bei Vera (BEIZ): 10 Funken Einsatz, jede richtige Ansage verdoppelt den Topf,
 * kassieren geht jederzeit, nach fünf Richtigen zahlt Vera aus. Hoch oder runter wischen, oder die
 * Knöpfe. Tastatur: Pfeile hoch/runter, Leertaste spielt oder kassiert.
 */
import { noise, tone } from '../../audio/audio.js';
import { game } from '../../core/state.js';
import { CYAN, GOLD, GREEN, PINK, RED, clubScene } from './club.js';

const COST = 10,
  RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'],
  PIP = [
    ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '.x.x.x.', '...x...', '..xxx..'],
    ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...', '.......'],
    ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...', '.......'],
    ['..xxx..', '..xxx..', 'xx.x.xx', 'xxxxxxx', 'xx.x.xx', '...x...', '..xxx..', '.......'],
  ],
  CW = 24,
  CH = 33;

export function cardsGame() {
  const S = game.S;
  const draw = () => ({ r: 1 + Math.floor(Math.random() * 13), s: Math.floor(Math.random() * 4) });
  let cur = null,
    old = null,
    pot = 0,
    right = 0,
    fly = 1, // 0 → 1: neue Karte kommt vom Stapel und dreht sich um
    on = false,
    nod = 0,
    then = null;

  const deal = (c, f) => {
    old = cur;
    cur = c;
    fly = 0;
    then = f;
    noise(0.12, 0.1, 2400, 700);
  };
  const begin = () => {
    if (on || fly < 1) return;
    if (S.sparks < COST) return (sc.msg = 'Vera: „Ohne Einsatz kein Spiel, Süßer.“');
    S.sparks -= COST;
    pot = COST;
    right = 0;
    on = true;
    cur = null;
    sc.msg = 'Vera mischt …';
    deal(draw(), () => (sc.msg = 'Kommt die nächste Karte höher oder tiefer?'));
  };
  const payout = (all) => {
    S.sparks += pot;
    sc.msg = all ? `Fünf richtig! Vera zahlt ${pot} aus.` : `Du kassierst ${pot} Funken.`;
    sc.burst(80, 58, Math.min(70, 10 + pot / 4), [GOLD, '#fff6d8', '#ff9a2e'], 90);
    [0, 4, 7, 12].forEach((n, i) => tone(523 * 2 ** (n / 12), 0.15, 'triangle', 0.05, 0, i * 0.09));
    pot = 0;
    on = false;
    nod = 1;
  };
  const guess = (up) => {
    if (!on || fly < 1) return;
    const was = cur.r;
    sc.msg = up ? 'Höher …' : 'Tiefer …';
    deal(draw(), () => {
      if (cur.r === was) return (sc.msg = `Gleich! Im Topf bleiben ${pot}. Weiter?`);
      if (cur.r > was === up) {
        pot *= 2;
        right++;
        tone(520 + right * 90, 0.12, 'triangle', 0.06);
        sc.burst(92, 40, 8 + right * 4, [GREEN, GOLD], 50);
        if (right >= 5) return payout(true);
        sc.msg = `Richtig! ${pot} im Topf. Weiter oder kassieren?`;
      } else {
        pot = 0;
        on = false;
        nod = 1;
        sc.shake = 0.25;
        tone(160, 0.25, 'square', 0.04, -40);
        sc.msg = 'Daneben. Vera lächelt und schiebt den Topf zu sich.';
      }
    });
  };
  const cash = () => on && fly >= 1 && right > 0 && payout(false);

  const sc = clubScene({
    title: 'Höher oder Tiefer',
    label: 'Höher oder Tiefer: hoch oder runter wischen, oder die Knöpfe',
    flick: (dx, dy) => Math.abs(dy) > Math.abs(dx) && guess(dy < 0),
    key(e, down) {
      if (!['ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(e.code)) return false;
      if (!down || e.repeat) return true;
      if (e.code === 'ArrowUp') guess(true);
      else if (e.code === 'ArrowDown') guess(false);
      else if (on) cash();
      else begin();
      return true;
    },
    buttons: () => [
      {
        id: 'hi',
        off: !on,
        x: 121,
        y: 36,
        w: 37,
        h: 16,
        label: 'Höher',
        edge: GREEN,
        col: '#1a4a34',
        act: () => guess(true),
      },
      {
        id: 'lo',
        off: !on,
        x: 121,
        y: 56,
        w: 37,
        h: 16,
        label: 'Tiefer',
        edge: PINK,
        col: '#4a1a40',
        act: () => guess(false),
      },
      {
        id: 'cash',
        off: !on || !right || fly < 1,
        x: 2,
        y: 58,
        w: 35,
        h: 14,
        label: `${pot} nehmen`,
        edge: GOLD,
        col: '#5a3a10',
        act: cash,
      },
      {
        id: 'go',
        off: on || fly < 1,
        x: 121,
        y: 46,
        w: 37,
        h: 18,
        label: cur ? 'Nochmal (10)' : 'Spielen (10)',
        edge: '#ffd0f4',
        col: '#a81e86',
        act: begin,
      },
    ],
    wall(px) {
      // Grüner Tisch mit Holzrand
      px(38, 45, 82, 36, '#1a1224');
      px(39, 44, 80, 36, '#5a3a22');
      px(39, 44, 80, 1, '#8a5a34');
      px(42, 47, 74, 30, '#17573a');
      px(43, 48, 72, 28, '#1f6a46');
      for (let i = 0; i < 40; i++) px(44 + ((i * 37) % 70), 49 + ((i * 17) % 26), 1, 1, '#1a5c3c');
    },
    tick(dt) {
      nod = Math.max(0, nod - dt);
      if (fly < 1) {
        fly = Math.min(1, fly + dt / 0.55);
        if (fly >= 1) {
          const f = then;
          then = null;
          f?.();
        }
      }
    },
    draw(sc) {
      const { px, g, s } = sc;
      sc.who('vera', 80, 50, { hop: nod ? Math.abs(Math.sin(nod * 9)) * 2 : 0 });
      px(39, 44, 80, 3, '#5a3a22');
      px(39, 44, 80, 1, '#8a5a34');
      /** Karte; `turn` −1 … 1: schmaler beim Umdrehen, unter 0 sieht man die Rückseite. */
      const card = (c, x, y, turn = 1, dim = 0) => {
        const w = Math.max(2, Math.round(CW * Math.abs(turn)));
        const l = Math.round(x - w / 2);
        px(l + 1, y + 2, w, CH, 'rgba(0,0,0,.4)');
        px(l - 1, y - 1, w + 2, CH + 2, '#1a1224');
        if (turn < 0) {
          px(l, y, w, CH, '#8a1e5a');
          for (let j = 2; j < CH - 2; j += 3)
            for (let i = 2 + (j % 2); i < w - 2; i += 3) px(l + i, y + j, 1, 1, PINK);
          return;
        }
        px(l, y, w, CH, '#fff8e8');
        px(l, y + CH - 2, w, 2, '#d8ccb0');
        if (w > CW * 0.7) {
          const col = c.s === 1 || c.s === 2 ? '#c02840' : '#221a30';
          g.font = `700 ${12 * s}px "Pixelify Sans",sans-serif`;
          g.textAlign = 'center';
          g.fillStyle = col;
          g.fillText(RANK[c.r], sc.ox + x * s, sc.oy + (y + 12) * s);
          sc.sprite(PIP[c.s], { x: col }, x - 7, y + 15, 2);
        }
        if (dim) px(l, y, w, CH, `rgba(20,40,30,${dim})`);
      };
      // Stapel
      for (let i = 0; i < 3; i++) card(null, 109 - i, 43 - i, -0.45);
      if (old) card(old, 58, 42, 1, 0.35);
      if (cur) {
        const e = 1 - (1 - fly) ** 3;
        card(
          cur,
          107 + (84 - 107) * e,
          42 - Math.sin(fly * Math.PI) * 8,
          fly < 1 ? e * 2 - 1 || 0.1 : 1,
        );
      }
      // Topfleiter: jede richtige Ansage eine Stufe höher
      for (let i = 0; i < 6; i++) {
        const y = 52 - i * 5,
          here = on && i === right;
        if (here) px(2, y - 4, 34, 5, '#5a3a10');
        sc.text(
          String(COST * 2 ** i),
          32,
          y,
          5,
          here ? GOLD : i < right && on ? GREEN : '#8a7aa8',
          'right',
        );
        px(4, y - 3, 3, 3, here ? GOLD : i < right && on ? GREEN : '#4a3a6a');
      }
      sc.text(`Funken: ${S.sparks}`, 139, 31, 5, GOLD);
      if (!on && cur && fly >= 1 && sc.msg.startsWith('Daneben')) px(71, 41, 26, 1, RED);
      sc.glow(80, 30, 40, '74,224,255', 0.08);
      px(39, 80, 80, 1, CYAN);
    },
  });
  sc.msg = 'Vera: „Zehn Funken. Höher oder tiefer, Süßer?“';
}
