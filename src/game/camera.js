/**
 * Kamera: folgt Lio im Spiel und führt in Gesprächen und Szenen Regie (#96, #97, #125).
 * Im Gespräch gehören Lio und wer spricht zusammen ins Bild, über die Dialogbox. Steht Lio zu weit weg,
 * geht er selbst hin (`gather`); die Kamera zeigt nie eine Szene ohne ihn, außer sie gibt ein Blickziel vor.
 */
import { RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { DPR, SC, VH, VW, hudL, hudR, setZoom } from '../render/view.js';
import { route, walkable } from '../world/path.js';
import { dlg, speaking } from '../ui/dialog.js';
import { gliding, sceneOn, stroll } from './beat.js';
import { visibleNpcs } from './story.js';

/** Bei offenem Dialog steht die unterste Figur höchstens so tief (Anteil der Bildhöhe; darunter liegt die Box). */
const DLG_FREE = 0.46;
/** Kamerafahrt: Ziel (Bildmitte), Abstand dazu und wie weit er schon abgebaut ist; `z` Bildausschnitt. */
export const camAt = { x: 0, y: 0, dx: 0, dy: 0, t: 1, d: 1, dlg: false, z: 1 };
/** Mit wem Lio gerade spricht: bleibt über Erzählseiten hinweg im Bild. */
let partner = null;

/** Wie weit Lio und Sprecher auseinander stehen dürfen (Pixel), damit beide gut ins Bild passen. */
const reach = (a, b) => Math.abs(a.x - b.x) < VW * 0.5 && Math.abs(a.y - b.y) < VH * 0.26;
const px = (n) => ({ x: n.x * TS, y: n.y * TS });

/** Wer spricht auf dieser Seite, oder als Nächstes, falls gerade erzählt wird? */
function talker() {
  if (!dlg) return partner;
  const all = visibleNpcs(),
    far = (n) => Math.hypot(n.x * TS - game.P.x, n.y * TS - game.P.y),
    to = all.includes(game.talkTo) ? game.talkTo : null;
  // Namensvettern (#132): Es spricht, wen Lio angesprochen hat, sonst wer am nächsten steht
  const now = to && speaking(to) ? to : all.filter(speaking).sort((a, b) => far(a) - far(b))[0];
  // Im Gespräch mit jemandem läuft Lio nie quer durch die Stadt zu einem anderen
  if (now && to && now !== to && far(now) > 8 * TS) return to;
  if (now) return now;
  if (partner && all.includes(partner)) return partner;
  for (const p of dlg.pages.slice(dlg.i)) {
    const n = p.who && all.find((m) => speaking(m, p.who));
    if (n && Math.hypot(n.x * TS - game.P.x, n.y * TS - game.P.y) < 14 * TS) return n;
  }
  return null;
}

let page = null;
/**
 * Neue Gesprächsseite: Steht der Sprecher außer Reichweite, geht Lio zu ihm. Kein Fußweg oder sehr weit
 * weg (Stimme aus der Ferne): Lio bleibt, und das Bild bleibt bei ihm.
 */
function gather() {
  const p = dlg && dlg.pages[dlg.i];
  if (p === page) return;
  page = p;
  partner = talker();
  const n = partner,
    P = game.P,
    w = game.world;
  if (!n || n.comp || game.room || game.stageFocus || game.camFocus || gliding(P)) return;
  if (reach(px(n), P)) return;
  const others = visibleNpcs().map((m) => Math.floor(m.x) + ',' + Math.floor(m.y));
  const way = route(
    Math.floor(P.x / TS),
    Math.floor(P.y / TS),
    (x, y) => Math.abs(x + 0.5 - n.x) < 2.6 && Math.abs(y + 0.5 - n.y) < 1.6,
    (x, y) => walkable(w, x, y) && !others.includes(x + ',' + y),
    24,
  );
  if (way?.length)
    stroll(
      P,
      way.map(([x, y]) => [x + 0.5, y + 0.5]),
    );
}

/** Worauf die Kamera schaut: Mitte des Bildes, tiefste Figur (`low`) und Punkte, die zu sehen sein müssen. */
function camFocus() {
  const P = game.P;
  if (!dlg && !(sceneOn() && (camAt.dlg || game.stageFocus))) {
    game.camFocus = null;
    partner = page = game.talkTo = null;
    // auf der Fahrt schaut die Kamera voraus (game/run.js)
    return { x: P.x + (game.run?.look || 0), y: P.y, low: P.y, dlg: false };
  }
  if (dlg) gather();
  // Blickziel der Szene: das Ziel muss frei stehen; Lio kommt mit ins Bild, wenn er nah genug ist
  const at = game.camFocus;
  if (at) {
    const both = Math.abs(P.y - at.y) < 3.4 * TS && Math.abs(P.x - at.x) < VW * 0.7;
    return {
      x: (at.x + P.x) / 2,
      y: at.y,
      low: both ? Math.max(at.y, P.y) : at.y,
      // so weit oben, dass auch der Kopf des Blickziels unter dem Filmbalken bleibt
      top: at.y - TS * 1.7,
      dlg: true,
    };
  }
  // Story-Bühne (game/stage.js): der Blick bleibt auf der Szene
  const sf = game.stageFocus;
  if (sf) return { x: sf.x, y: sf.y, low: sf.low, dlg: true };
  // Geht Lio gerade hin, zeigt die Kamera schon, wo er ankommt
  const me = gliding(P) || P,
    n = partner && px(partner);
  if (!n || !reach(n, me)) return { x: me.x, y: me.y, low: me.y, dlg: true, see: [me] };
  return {
    x: (n.x + me.x) / 2,
    y: (n.y + me.y) / 2,
    low: Math.max(n.y, me.y),
    dlg: true,
    see: [n, me],
  };
}

/** Steht die Figur beim Kameraziel gut im Bild (über der Dialogbox)? */
const inFrame = ({ x, y }) =>
  Math.abs(x - camAt.x) < VW * 0.3 &&
  y > camAt.y - VH / 2 + VH * 0.15 &&
  y < camAt.y - VH / 2 + VH * DLG_FREE;

/** Szenen rücken näher heran, Gespräche ein wenig; Fragen brauchen Platz für die Antworten. */
function wantZoom(f) {
  if (!f.dlg || game.camFocus) return 1;
  if (game.stageFocus) return game.stageFocus.zoom ?? 1.14;
  return f.see?.length === 2 && !game.world.inside && dlg?.pages.length >= 3 ? 1.1 : camAt.z;
}

/**
 * Bildmitte einer Halle (Mitte `mid`, halbe Überbreite `slack`), wenn Lio bei `x` steht. An den Enden rückt sie weiter,
 * als die Halle reicht: `left` und `right` sind dort verdeckt (Kerbe des iPhones, Knöpfe), sonst lägen Türen darunter.
 */
export const hallMid = (mid, slack, x, left, right) =>
  slack > 0 ? mid + Math.max(-slack - left, Math.min(slack + right, x - mid)) : mid;

export function clampCam(snap, dt = 1 / 60) {
  // neuer Ort: Ein Gespräch von vorher zählt nicht mehr
  if (snap && !dlg) camAt.dlg = false;
  const f = camFocus();
  camAt.z = wantZoom(f);
  setZoom(camAt.z, snap ? 1 : dt);
  const W = game.world.w * TS,
    H = game.world.h * TS;
  let mx, my;
  if (game.room && game.world.id !== 'over') {
    mx = game.roomCam.x;
    // Halle über zwei Felder: Das Bild läuft mit, soweit sie breiter ist als der Bildschirm
    const slack = ((game.room.w || 1) * RW * TS - VW) / 2;
    if (game.room.w > 1)
      mx = hallMid(mx, slack, f.x, ((hudL + 6) * DPR) / SC, ((hudR + 70) * DPR) / SC);
    my = game.roomCam.y + 6;
    // Bühne im Bossraum: Figuren über die Dialogbox heben, bei einer Frage noch höher
    if (f.dlg && game.stageFocus)
      my = Math.max(
        my,
        game.stageFocus.low + TS * 0.7 - VH * (dlg?.opts ? 0.3 : DLG_FREE) + VH / 2,
      );
    // Lio findet etwas ganz unten im Raum: Er rückt über die Box
    else if (f.dlg) my = Math.max(my, f.low + TS * 0.8 - VH * DLG_FREE + VH / 2);
  } else if (game.world.inside) {
    // Innenräume: mittig, wenn sie kleiner als das Bild sind, sonst mitlaufen. Ist Platz, rückt der
    // Raum ein Stück nach links, weg vom Tastenblock rechts (rund 180 CSS-Pixel breit).
    const btnW = (180 * DPR) / SC;
    const shift = Math.max(0, Math.min((VW - W) / 2, btnW / 2));
    mx = W <= VW ? W / 2 + shift : Math.max(VW / 2, Math.min(W - VW / 2, f.x));
    my = H <= VH ? H / 2 + 4 : Math.max(VH / 2, Math.min(H - VH / 2, f.y));
    if (f.dlg) my = Math.max(my, f.low + TS - VH * DLG_FREE + VH / 2);
  } else {
    mx = f.x + (f.dlg ? 0 : game.P.vx * 0.1);
    my = f.y + (f.dlg ? 0 : game.P.vy * 0.08);
    if (f.dlg) my = Math.max(my, f.low + TS - VH * DLG_FREE + VH / 2);
    if (f.top) my = Math.min(my, f.top + VH * 0.4);
    mx = Math.max(VW / 2, Math.min(W - VW / 2, mx));
    // mit Dialog darf das Bild über den Kartenrand hinaus, damit niemand unter der Box steht
    my = Math.max(VH / 2, Math.min(H - VH * (f.dlg ? 0.5 - DLG_FREE : 0.5), my));
  }
  // Szenen vor einer Wand: Oberkante des Bildes fest, der Filmbalken verdeckt rund ein Feld
  if (game.stageFocus?.head !== undefined && (!game.room || f.dlg))
    my = game.stageFocus.head + VH / 2;
  // im Bossraum rückt eine Frage mit Antworten die Figuren noch etwas höher
  if (game.room && f.dlg && dlg?.opts && game.stageFocus)
    my = Math.max(my, game.stageFocus.low + TS * 0.7);
  // Im Gespräch wandert der Blick nur, wenn sonst jemand nicht zu sehen wäre
  if (f.see && camAt.dlg && !snap && !game.room && f.see.every(inFrame)) {
    mx = camAt.x;
    my = camAt.y;
  }
  const cam = game.cam;
  if (snap) Object.assign(camAt, { dx: 0, dy: 0, t: 1, d: 1 });
  else {
    // Springt das Ziel (Sprecher, Szene, Raum, Gesprächsende), fährt die Kamera weich hinüber
    const jump = Math.hypot(mx - camAt.x, my - camAt.y),
      change = f.dlg !== camAt.dlg;
    if (jump > (f.dlg ? 1.5 + 70 * dt : change ? 1 : 26)) {
      const dx = cam.x + VW / 2 - mx,
        dy = cam.y + VH / 2 - my,
        far = Math.hypot(dx, dy);
      // Szenen mit Blickziel dürfen schwenken, im Gespräch ist die Kamera schnell da
      const calm = game.stageFocus || game.camFocus;
      const d =
        !f.dlg && !change && game.room
          ? 0.35
          : calm
            ? Math.min(1.4, 0.55 + far / 260)
            : Math.min(0.8, 0.32 + far / 420);
      Object.assign(camAt, { dx, dy, t: 0, d });
    }
    camAt.t = Math.min(camAt.d, camAt.t + dt);
  }
  const q = camAt.t / camAt.d,
    k = game.stageFocus || game.camFocus ? 1 - q * q * (3 - 2 * q) : (1 - q) ** 2 * (1 + 2 * q);
  cam.x = mx + camAt.dx * k - VW / 2;
  cam.y = my + camAt.dy * k - VH / 2;
  Object.assign(camAt, { x: mx, y: my, dlg: f.dlg });
}
