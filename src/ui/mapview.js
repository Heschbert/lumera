/**
 * Zoombare Karte im Menü. Oberwelt: ziehen zum Verschieben, zwei Finger,
 * Mausrad oder +/- zum Zoomen, Doppeltipp zoomt hinein. Dungeons zeigen ihren
 * Raumplan mit Türen, Truhen und Boss. Das Ziel der Hauptgeschichte ist als
 * Stern markiert.
 */
import { game } from '../core/state.js';
import { mainProgress } from '../game/quests.js';
import { nextRune } from '../game/runes.js';
import { RUNES } from '../world/regions.js';
import { PLACE, buildMini } from '../render/hud.js';
import { el } from './dom.js';

/** Zoom in CSS-Pixeln pro Feld und Mittelpunkt in Feldern. Bleibt zwischen zwei Öffnungen. */
const cam = { z: 0, x: 0, y: 0 };
const Z_MAX = 20;
let focusGoal = false;

/** Beim nächsten Öffnen auf das Ziel statt auf Lio zentrieren. */
export function focusOnGoal() {
  focusGoal = true;
}

/** Feld des aktuellen Hauptziels auf der Oberwelt, oder null. */
export function goalSpot() {
  const cur = mainProgress(game.S).cur;
  if (!cur || !cur.at || !game.over) return null;
  if (Array.isArray(cur.at)) return { x: cur.at[0], y: cur.at[1], label: cur.short, d: null };
  if (cur.at.startsWith('rune:')) {
    const p = nextRune(game.S, cur.at.slice(5));
    return p ? { ...p, label: 'Runenstein', d: null } : null;
  }
  const e = game.over.ent.find((n) => n.d === cur.at && !n.cave);
  return e ? { x: e.x + 0.5, y: e.y, label: cur.short, d: cur.at } : null;
}

const font = (px, w = 700) => `${w} ${px}px "Pixelify Sans", sans-serif`;

function label(g, t, x, y, size, color = '#fff') {
  g.font = font(size);
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(0,0,0,.85)';
  g.lineJoin = 'round';
  g.strokeText(t, x, y);
  g.fillStyle = color;
  g.fillText(t, x, y);
}

function dot(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
  g.strokeStyle = '#000';
  g.lineWidth = 1.5;
  g.stroke();
}

function star(g, x, y, r, c) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fillStyle = c;
  g.fill();
  g.strokeStyle = '#3a2400';
  g.lineWidth = 1.5;
  g.stroke();
}

function minZoom(W, H) {
  return Math.min(W / game.over.w, H / game.over.h);
}

function clampCam(W, H) {
  const zMin = minZoom(W, H);
  cam.z = Math.max(zMin, Math.min(Z_MAX, cam.z));
  const hw = W / 2 / cam.z,
    hh = H / 2 / cam.z;
  const cl = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  cam.x = cl(cam.x, hw, game.over.w - hw);
  cam.y = cl(cam.y, hh, game.over.h - hh);
}

function drawOver(g, W, H, t) {
  const S = game.S,
    o = game.over;
  if (!game.miniC) buildMini();
  clampCam(W, H);
  const z = cam.z,
    ox = W / 2 - cam.x * z,
    oy = H / 2 - cam.y * z;
  const px = (x) => ox + x * z,
    py = (y) => oy + y * z;
  g.fillStyle = '#0a0c18';
  g.fillRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  g.drawImage(game.miniC, ox, oy, o.w * z, o.h * z);
  g.fillStyle = 'rgba(10,12,24,.9)';
  for (let y = 0; y < Math.ceil(o.h / 8); y++)
    for (let x = 0; x < Math.ceil(o.w / 8); x++)
      if (!S.visited['o:' + x + ',' + y])
        g.fillRect(
          Math.floor(px(x * 8)),
          Math.floor(py(y * 8)),
          Math.ceil(8 * z) + 1,
          Math.ceil(8 * z) + 1,
        );
  const seen = (x, y) => S.visited['o:' + Math.floor(x / 8) + ',' + Math.floor(y / 8)];
  const small = z >= 7;
  const lbl = [];
  const goal = goalSpot();
  for (const e of o.ent) {
    if (e.cave) {
      if (!seen(e.x, e.y)) continue;
      const vis = Object.keys(S.visited).some((k) => k.startsWith(e.d + ':'));
      dot(g, px(e.x + 0.5), py(e.y), 4, vis ? '#c9a0ff' : '#6a5a8a');
      if (small) lbl.push(['Höhle', px(e.x + 0.5), py(e.y) - 6, 11, '#e2d0ff']);
    } else {
      dot(g, px(e.x + 0.5), py(e.y), 6, S.done[e.d] ? '#ffd24a' : '#ff5a5a');
      if (!goal || goal.d !== e.d) lbl.push([PLACE[e.d] || e.d, px(e.x + 0.5), py(e.y) - 8, 12]);
    }
  }
  for (const d in RUNES)
    for (const [x, y] of RUNES[d]) {
      const lit = S.flags[`rune_${d}_${x}_${y}`] || S.flags['runes_' + d] || S.done[d];
      if (lit || seen(x, y)) {
        g.fillStyle = lit ? '#9ff6ff' : '#5a5a7a';
        g.save();
        g.translate(px(x + 0.5), py(y + 0.5));
        g.rotate(Math.PI / 4);
        g.fillRect(-3.5, -3.5, 7, 7);
        g.strokeStyle = '#000';
        g.lineWidth = 1;
        g.strokeRect(-3.5, -3.5, 7, 7);
        g.restore();
      }
    }
  for (const b of o.beacons || [])
    if (S.beacons[b.id]) dot(g, px(b.x + 0.5), py(b.y + 0.5), 4, '#7fe0ff');
  if (small)
    for (const c of o.chests || [])
      if (seen(c.x, c.y) && !S.opened[c.id]) {
        g.fillStyle = '#e8b04a';
        g.fillRect(px(c.x + 0.5) - 3, py(c.y + 0.5) - 3, 6, 6);
        g.strokeStyle = '#000';
        g.lineWidth = 1;
        g.strokeRect(px(c.x + 0.5) - 3, py(c.y + 0.5) - 3, 6, 6);
      }
  dot(g, px(31.5), py(58), 5, '#bfe6ff');
  if (!goal || goal.d || goal.y !== 58.5) lbl.push(['Leuchtturm', px(31.5), py(58) - 7, 12]);
  lbl.push(['Dorf', px(50), py(62) - 2, 13, '#fff6c8']);
  if (goal) {
    const r = 9 + Math.sin(t * 5) * 1.5;
    star(g, px(goal.x), py(goal.y), r, '#ffd77a');
    const name = goal.d ? PLACE[goal.d] : goal.label;
    lbl.push(['★ ' + name, px(goal.x), py(goal.y) - 11, 13, '#ffd77a']);
  }
  for (const l of lbl) label(g, ...l);
  // Lio
  const lx = px(game.P.x / 16),
    ly = py(game.P.y / 16);
  g.fillStyle = 'rgba(43,211,197,.35)';
  g.beginPath();
  g.arc(lx, ly, 9 + Math.sin(t * 6) * 2, 0, 7);
  g.fill();
  dot(g, lx, ly, 5, '#2bd3c5');
}

function drawDungeon(g, W, H) {
  const S = game.S,
    w = game.world,
    d = w.def;
  g.fillStyle = '#0a0c18';
  g.fillRect(0, 0, W, H);
  label(g, w.pal.name, W / 2, 30, 18, '#ffe9a8');
  if (!d || !d.rooms) return;
  const s = Math.min((W - 40) / d.gw, (H - 104) / d.gh, 110),
    mx = W / 2 - (d.gw * s) / 2,
    my = 42 + (H - 104 - d.gh * s) / 2;
  const vis = (k) => S.visited[w.id + ':' + k];
  const mid = (k) => {
    const [x, y] = k.split(',').map(Number);
    return [mx + x * s + s / 2, my + y * s + s / 2];
  };
  const DOOR_C = {
    o: '#8a9ab8',
    l: '#ffd24a',
    k: '#ff9a3a',
    b: '#c08060',
    e: '#7fe0ff',
    q: '#c9a0ff',
    s: '#ff5a8a',
  };
  for (const dr of d.doors || []) {
    const [ab, ty] = dr.split(':'),
      [a, b] = ab.split('>');
    if (!vis(a) && !vis(b)) continue;
    const [x1, y1] = mid(a),
      [x2, y2] = mid(b);
    g.strokeStyle = DOOR_C[ty] || '#8a9ab8';
    g.lineWidth = Math.max(3, s * 0.08);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }
  let seenN = 0;
  for (const k in d.rooms) {
    const [x, y] = k.split(',').map(Number);
    const v = vis(k);
    if (v) seenN++;
    const here = game.room && game.room.k === k;
    g.fillStyle = here ? '#2bd3c5' : v ? '#4a5a7a' : 'rgba(255,255,255,.07)';
    g.beginPath();
    g.roundRect(mx + x * s + s * 0.12, my + y * s + s * 0.12, s * 0.76, s * 0.76, 6);
    g.fill();
    const r = d.rooms[k],
      [cx2, cy2] = mid(k);
    if (r.boss) {
      dot(g, cx2, cy2, Math.max(6, s * 0.12), S.done[w.id] ? '#ffd24a' : '#ff5a5a');
    } else if (v) {
      const open = (id) => S.opened[id];
      const chestLeft =
        (r.chest && !open(w.id + ':' + k)) || (r.pzChest && !open(w.id + ':' + k + ':pz'));
      if (chestLeft) {
        g.fillStyle = '#e8b04a';
        g.fillRect(cx2 - 5, cy2 - 4, 10, 8);
        g.strokeStyle = '#000';
        g.lineWidth = 1;
        g.strokeRect(cx2 - 5, cy2 - 4, 10, 8);
      }
    }
    if (here) dot(g, cx2, cy2 + (r.boss ? s * 0.22 : 0), 5, '#fff');
  }
  const total = Object.keys(d.rooms).length;
  label(
    g,
    `Schlüssel ${S.keys[w.id] || 0}${S.bkeys[w.id] ? ' · Großer Schlüssel ✓' : ''} · Räume ${seenN}/${total}`,
    W / 2,
    H - 34,
    13,
  );
}

/** Baut die Karte für das Menü-Panel. */
export function mapView() {
  const cv = el('canvas', { class: 'mapcv' });
  const btn = (txt, title, fn) => {
    const b = el('button', { title, onclick: fn }, txt);
    b.setAttribute('aria-label', title);
    return b;
  };
  const isOver = game.world.id === 'over';
  const zoomBy = (f, fx, fy) => {
    const W = cv.clientWidth,
      H = cv.clientHeight;
    fx ??= W / 2;
    fy ??= H / 2;
    const tx = cam.x + (fx - W / 2) / cam.z,
      ty = cam.y + (fy - H / 2) / cam.z;
    cam.z *= f;
    clampCam(W, H);
    cam.x = tx - (fx - W / 2) / cam.z;
    cam.y = ty - (fy - H / 2) / cam.z;
  };
  const center = (x, y) => {
    cam.x = x;
    cam.y = y;
  };
  const toLio = () => center(game.P.x / 16, game.P.y / 16);
  const toGoal = () => {
    const gs = goalSpot();
    if (gs) center(gs.x, gs.y);
  };
  const controls = isOver
    ? el(
        'div',
        { class: 'mapctl' },
        btn('+', 'Hineinzoomen', () => zoomBy(1.5)),
        btn('−', 'Herauszoomen', () => zoomBy(1 / 1.5)),
        btn('◎', 'Zu Lio', toLio),
        ...(goalSpot() ? [btn('★', 'Zum Ziel', toGoal)] : []),
      )
    : null;
  const chip = (c, txt, sq) => {
    const n = el('span', { class: 'lg' + (sq ? ' sq' : '') }, txt);
    n.style.setProperty('--c', c);
    return n;
  };
  const legend = isOver
    ? el(
        'div',
        { class: 'maplegend' },
        chip('#2bd3c5', 'Lio'),
        chip('#ffd77a', 'Ziel'),
        chip('#ff5a5a', 'offen'),
        chip('#ffd24a', 'geschafft'),
        chip('#7fe0ff', 'Leuchtfeuer'),
        chip('#9ff6ff', 'Runenstein', 1),
        chip('#e8b04a', 'Truhe', 1),
      )
    : el(
        'div',
        { class: 'maplegend' },
        chip('#2bd3c5', 'Lio', 1),
        chip('#ffd24a', 'Schlüsseltür'),
        chip('#ff9a3a', 'Bosstür'),
        chip('#c9a0ff', 'Rätseltür'),
        chip('#c08060', 'Bombenwand'),
        chip('#7fe0ff', 'Auge'),
        chip('#e8b04a', 'Truhe', 1),
      );
  const wrap = el('div', { class: 'mapwrap' }, cv, ...(controls ? [controls] : []), legend);

  // Gesten
  const pts = new Map();
  let last = null,
    lastTap = 0;
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    last = null;
    const now = performance.now();
    if (pts.size === 1 && now - lastTap < 300 && isOver) zoomBy(2, e.offsetX, e.offsetY);
    lastTap = now;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !isOver) return;
    const prev = pts.get(e.pointerId);
    pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (pts.size === 1) {
      cam.x -= (e.offsetX - prev.x) / cam.z;
      cam.y -= (e.offsetY - prev.y) / cam.z;
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y),
        mxp = (a.x + b.x) / 2,
        myp = (a.y + b.y) / 2;
      if (last) {
        cam.x -= (mxp - last.mx) / cam.z;
        cam.y -= (myp - last.my) / cam.z;
        if (last.d > 0) zoomBy(dist / last.d, mxp, myp);
      }
      last = { d: dist, mx: mxp, my: myp };
    }
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    last = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (isOver) zoomBy(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.offsetX, e.offsetY);
    },
    { passive: false },
  );

  let first = true,
    wait = 0;
  const frame = (ms) => {
    if (!wrap.isConnected) {
      if (!first || ++wait > 120) return;
    } else {
      const dpr = Math.min(window.devicePixelRatio || 1, 2),
        W = cv.clientWidth,
        H = cv.clientHeight;
      if (W > 0 && H > 0) {
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr);
          cv.height = Math.round(H * dpr);
        }
        if (first && isOver) {
          if (!cam.z) cam.z = Math.max(minZoom(W, H), 6);
          if (focusGoal && goalSpot()) toGoal();
          else toLio();
          focusGoal = false;
        }
        first = false;
        const g = cv.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (isOver) drawOver(g, W, H, ms / 1000);
        else drawDungeon(g, W, H);
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return wrap;
}
