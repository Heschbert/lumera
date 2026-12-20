/**
 * Zugangscode (Moderne, #58): Terminal mit drei Zahlenrädchen (1–6). Auf einem Rädchen hoch oder
 * runter wischen (oder oben/unten tippen) dreht es; „PRÜFEN“ antippen. ● = richtige Stelle,
 * ○ = Ziffer kommt vor. Jede Ziffer nur einmal, acht Versuche.
 * Tastatur: Ziffern 1–6 füllen die Rädchen, Enter prüft, Rücktaste löscht.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

const LEN = 3,
  TRIES = 8,
  WX = [26, 46, 66],
  WY = 30,
  BTN = [24, 62, 60, 11];

export function codeGame(onWin) {
  const cur = [1, 2, 3];
  let code = [],
    roll = [0, 0, 0],
    hist = [],
    tries = 0,
    keyPos = 0,
    denied = 0;
  const fresh = () => {
    const pool = [1, 2, 3, 4, 5, 6];
    code = [];
    for (let i = 0; i < LEN; i++)
      code.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    hist = [];
    tries = 0;
    sc.info = `Versuche: 0 von ${TRIES}`;
    sc.msg = 'Rädchen hoch/runter wischen, dann PRÜFEN.';
  };
  const turn = (i, d) => {
    cur[i] = ((cur[i] - 1 + d + 6) % 6) + 1;
    roll[i] = d;
    tone(500 + cur[i] * 60, 0.04, 'square', 0.03);
  };
  const check = () => {
    if (new Set(cur).size < LEN) {
      sc.msg = 'Jede Ziffer nur einmal!';
      denied = 0.4;
      return tone(200, 0.12, 'square', 0.03);
    }
    tries++;
    const hit = cur.filter((d, i) => code[i] === d).length,
      near = cur.filter((d, i) => code[i] !== d && code.includes(d)).length;
    hist.push({ g: cur.join(' '), hit, near });
    sc.info = `Versuche: ${tries} von ${TRIES}`;
    if (hit === LEN) return sc.win('Zugang!');
    tone(220, 0.12, 'square', 0.03);
    denied = 0.4;
    sc.msg =
      hit || near
        ? `${hit} richtig platziert, ${near} an falscher Stelle.`
        : 'Keine dieser Ziffern.';
    if (tries >= TRIES) {
      sc.msg = `Der Code war ${code.join(' ')}. Neuer Code wird erzeugt.`;
      sc.lose('Gesperrt!', fresh, 2.2);
    }
  };
  const wheelAt = (x) => WX.findIndex((wx) => x >= wx - 2 && x < wx + 16);
  let downAt = null;
  const sc = openScene({
    title: 'Zugangscode',
    label: 'Zugangscode: Rädchen drehen und prüfen',
    onWin,
    down(x, y) {
      downAt = [x, y];
    },
    swipe(dx, dy) {
      const i = wheelAt(downAt[0]);
      if (i >= 0 && Math.abs(dy) > Math.abs(dx)) turn(i, dy < 0 ? 1 : -1);
    },
    tap(x, y) {
      if (x >= BTN[0] && x <= BTN[0] + BTN[2] && y >= BTN[1] && y <= BTN[1] + BTN[3])
        return check();
      const i = wheelAt(x);
      if (i >= 0 && y > WY - 8 && y < WY + 30) turn(i, y < WY + 11 ? 1 : -1);
    },
    key(e, down) {
      const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
      if (!down) return !!m || e.code === 'Enter' || e.code === 'Backspace';
      if (m) {
        cur[keyPos] = +m[1];
        roll[keyPos] = 1;
        keyPos = (keyPos + 1) % LEN;
        tone(500 + +m[1] * 60, 0.04, 'square', 0.03);
        return true;
      }
      if (e.code === 'Enter') return (check(), (keyPos = 0), true);
      if (e.code === 'Backspace') return ((keyPos = (keyPos + LEN - 1) % LEN), true);
      return false;
    },
    tick(dt) {
      roll = roll.map((r) => r * (1 - Math.min(1, dt * 10)));
      denied = Math.max(0, denied - dt);
    },
    draw(sc) {
      const { px } = sc;
      // Terminalgehäuse
      px(16, 22, 128, 56, '#1e2a2a');
      px(18, 24, 124, 52, '#0a1414');
      sc.glow(80, 50, 60, '60,255,160', 0.05);
      // Rädchen
      WX.forEach((x, i) => {
        px(x - 1, WY - 2, 16, 26, '#2a3a3a');
        px(x, WY, 14, 22, '#102020');
        const off = Math.round(roll[i] * 6);
        const prev = ((cur[i] + 4) % 6) + 1,
          next = (cur[i] % 6) + 1;
        sc.text(String(next), x + 7, WY + 5 + off, 5, '#2a6a4a');
        sc.text(String(cur[i]), x + 7, WY + 15 + off, 9, denied ? '#e05a52' : '#5fffa0');
        sc.text(String(prev), x + 7, WY + 22 + off, 5, '#2a6a4a');
        px(x, WY + 7, 14, 1, '#1e3a30');
        px(x, WY + 17, 14, 1, '#1e3a30');
        px(x + 5, WY - 6, 4, 2, '#3a5a4a');
        px(x + 5, WY + 26, 4, 2, '#3a5a4a');
      });
      // Prüfen
      px(BTN[0], BTN[1], BTN[2], BTN[3], '#1f6a46');
      px(BTN[0], BTN[1], BTN[2], 1, '#5fcf86');
      sc.text('PRÜFEN', BTN[0] + BTN[2] / 2, BTN[1] + 8, 6, '#e8ffe8');
      // Verlauf
      px(96, 26, 1, 48, '#1e3a30');
      hist.slice(-8).forEach((h, i) => {
        const y = 32 + i * 6;
        sc.text(h.g, 100, y, 5, '#8ad8a8', 'left');
        sc.text('●'.repeat(h.hit), 122, y, 4, '#5fffa0', 'left');
        sc.text('○'.repeat(h.near), 122 + h.hit * 4, y, 4, '#ffd77a', 'left');
      });
    },
  });
  fresh();
}
