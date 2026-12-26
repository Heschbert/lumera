/** Fundorte mit Denkrätsel (#129) in der Spielwelt: jeder sieht aus wie das, was dort zu lösen ist, statt wie eine Truhe. */
const box = (cx, list) => {
  for (const [x, y, w, h, c] of list) {
    cx.fillStyle = c;
    cx.fillRect(x, y, w, h);
  }
};

const LOOK = {
  stones(cx, open) {
    for (let i = 0; i < 9; i++) {
      const x = -9 + (i % 3) * 7,
        y = -9 + Math.floor(i / 3) * 6;
      if (open || i % 2)
        box(cx, [
          [x, y - 3, 4, 7, '#8a8478'],
          [x + 3, y - 3, 1, 7, '#5e5a52'],
          [x, y - 3, 4, 1, '#a8a294'],
        ]);
      else
        box(cx, [
          [x - 1, y + 1, 6, 3, '#6e6a60'],
          [x - 1, y + 1, 6, 1, '#8a8478'],
        ]);
    }
  },
  bundles(cx, open) {
    box(cx, [
      [-1, -10, 2, 15, '#6a4a26'],
      [-8, -9, 16, 1, '#8a6234'],
      [-8, -8, 1, 5, '#8a8478'],
      [7, -8, 1, 5, '#8a8478'],
    ]);
    for (const [x, y] of open
      ? [
          [-9, 1],
          [4, 2],
        ]
      : [
          [-10, -4],
          [5, -4],
          [-9, 2],
          [3, 3],
          [-3, 4],
        ])
      box(cx, [
        [x, y, 6, 4, '#b89a4a'],
        [x, y + 2, 6, 1, '#5a3a1c'],
        [x + 2, y - 1, 2, 1, '#d8bc68'],
      ]);
  },
  logjam(cx, open) {
    box(cx, [
      [-10, 2, 20, 4, '#5c3d22'],
      [-10, 2, 20, 1, '#83592f'],
      [-8, -3, 16, 4, '#6a4626'],
      [-8, -3, 16, 1, '#83592f'],
      [-9, -9, 4, 14, '#4e331c'],
      [4, -10, 4, 15, '#5c3d22'],
      [4, -10, 1, 15, '#76502c'],
    ]);
    if (!open)
      box(cx, [
        [-4, -7, 11, 3, '#d8b070'],
        [-4, -7, 11, 1, '#f0d098'],
        [6, -7, 1, 3, '#a87c44'],
      ]);
  },
  compass(cx, open) {
    box(cx, [
      [-8, -9, 16, 15, '#5e5a58'],
      [-8, -9, 16, 1, '#807a76'],
    ]);
    for (const [r, c] of [
      [6.5, '#83602f'],
      [4.7, '#5a3e1e'],
      [3, '#a87c3c'],
      [1.4, '#ffe08a'],
    ]) {
      cx.fillStyle = c;
      cx.beginPath();
      cx.arc(0, -2, r, 0, 7);
      cx.fill();
    }
    if (open) box(cx, [[-1, -8, 2, 6, '#fff0c8']]);
  },
  ropes(cx, open) {
    box(cx, [
      [-7, -4, 14, 9, '#5c3d22'],
      [-7, -4, 14, 1, '#83592f'],
      [-1, -1, 2, 3, '#c8a860'],
    ]);
    if (open)
      return box(cx, [
        [-7, -7, 14, 3, '#76502c'],
        [-6, -4, 12, 2, '#1a120a'],
      ]);
    cx.strokeStyle = '#d8c090';
    cx.lineWidth = 1;
    cx.beginPath();
    for (const [a, b, c, d] of [
      [-10, -11, 7, 6],
      [10, -10, -8, 5],
      [-11, 0, 10, -5],
      [0, -12, -3, 7],
    ]) {
      cx.moveTo(a, b);
      cx.lineTo(c, d);
    }
    cx.stroke();
  },
  clam(cx, open) {
    box(cx, [
      [-7, 0, 14, 4, '#b890a8'],
      [-9, -1, 18, 2, '#d8b0c4'],
      [-5, 4, 10, 1, '#7a5a70'],
    ]);
    if (open)
      box(cx, [
        [-8, -9, 16, 5, '#d8b0c4'],
        [-6, -4, 12, 3, '#5a3a50'],
        [-1, -3, 3, 3, '#fff6ff'],
      ]);
    else
      box(cx, [
        [-7, -5, 14, 4, '#d8b0c4'],
        [-5, -7, 10, 2, '#e8c8d8'],
        [-3, -6, 1, 5, '#b890a8'],
        [2, -6, 1, 5, '#b890a8'],
      ]);
    box(cx, [
      [-12, 1, 3, 5, '#8a5a34'],
      [9, 0, 4, 6, '#8a5a34'],
      [9, 0, 4, 1, '#3a8ab8'],
    ]);
  },
  headline(cx, open) {
    box(cx, [
      [-8, 0, 16, 6, '#7a6c54'],
      [-8, 0, 16, 1, '#a89878'],
      [-8, 3, 16, 1, '#a89878'],
    ]);
    if (open) box(cx, [[-6, -3, 12, 3, '#b8a880']]);
    else
      for (const [x, y] of [
        [-7, -4],
        [-2, -6],
        [3, -4],
        [-4, -1],
        [2, -1],
        [7, 2],
        [-10, 3],
      ])
        box(cx, [
          [x, y, 4, 3, '#e4d6b2'],
          [x + 1, y + 1, 2, 1, '#4a3c2c'],
        ]);
  },
  graves(cx, open) {
    for (const x of [-9, -1, 7])
      box(cx, [
        [x, -8, 2, 13, '#6a4a2c'],
        [x - 2, -5, 6, 2, '#7a5834'],
      ]);
    if (open)
      box(cx, [
        [-10, -5, 4, 1, '#e4d6b2'],
        [-2, -5, 4, 1, '#e4d6b2'],
        [6, -5, 4, 1, '#e4d6b2'],
      ]);
    else
      box(cx, [
        [2, 1, 6, 5, '#3a2a4a'],
        [3, 2, 4, 3, '#e4d6b2'],
      ]);
  },
  cipher(cx, open) {
    box(cx, [
      [-8, -5, 16, 11, '#3a3e48'],
      [-8, -5, 16, 1, '#6a7080'],
      [-8, 5, 16, 1, '#22252c'],
    ]);
    if (open)
      box(cx, [
        [-8, -9, 16, 4, '#4a4f5c'],
        [-6, -5, 12, 3, '#14161a'],
      ]);
    else
      for (let i = 0; i < 4; i++)
        box(cx, [
          [-6 + i * 3.2, -2, 2.4, 4, '#ffe08a'],
          [-5.4 + i * 3.2, -1, 1, 2, '#3a2a10'],
        ]);
  },
};

/** Fundort zeichnen (Ursprung: Mitte der Kachel); ungelöst glimmt ab und zu ein Punkt. */
export function drawRiddleSpot(cx, id, open, t) {
  cx.fillStyle = 'rgba(0,0,0,.3)';
  cx.beginPath();
  cx.ellipse(0, 6, 11, 3, 0, 0, 7);
  cx.fill();
  LOOK[id](cx, open);
  if (!open && t !== null && Math.sin(t * 3) > 0.6) box(cx, [[5, -11, 2, 2, '#fff0c8']]);
}
