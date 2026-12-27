/**
 * Sprungliste des Testmodus (`ui/devpanel.js`): vor jede Aufgabe der Hauptgeschichte springen und sie direkt spielen.
 * `assets/stands.json` enthält je Aufgabe einen echten Spielstand (erzeugt mit `node tools/story.mjs --stands …`).
 * Der eigene Spielstand liegt solange unter `BACK` und kommt mit `jumpBack` zurück. Gesprungen wird über einen
 * Neustart der Seite: So bleibt nichts aus der laufenden Szene hängen.
 */
import { load, sanitizeSave, slotKey, writeSlot } from '../core/save.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { SOLID, WA } from '../world/tiles.js';

const JUMP = 'lumera-jump',
  BACK = 'lumera-back';
let list = null;

/** Alle Stände: [{ ch, t, at, s }]; wird erst geladen, wenn jemand die Liste öffnet. */
export async function stands() {
  if (!list) {
    const r = await fetch('assets/stands.json');
    if (!r.ok) throw new Error('Sprungliste fehlt');
    list = await r.json();
  }
  return list;
}

/** Wartet ein eigener Spielstand auf die Rückkehr (in diesem Platz)? */
export const hasBack = () => localStorage.getItem(BACK + game.slot) !== null;

function go(at) {
  sessionStorage.setItem(JUMP, JSON.stringify({ slot: game.slot || 1, at }));
  location.reload();
}

/** Vor die Aufgabe springen. Falsch, wenn der Stand nicht lesbar ist. */
export function jumpTo(stand) {
  const S = sanitizeSave(JSON.parse(JSON.stringify(stand.s)));
  if (!S) return false;
  const slot = game.slot || 1;
  if (!hasBack()) localStorage.setItem(BACK + slot, localStorage.getItem(slotKey(slot)) || '');
  S.name = game.S?.name || S.name;
  S.hp = S.max;
  if (!writeSlot(slot, S)) return false;
  go(stand.at);
  return true;
}

/** Zurück zum eigenen Spielstand. */
export function jumpBack() {
  const slot = game.slot || 1,
    raw = localStorage.getItem(BACK + slot);
  if (raw === null) return false;
  localStorage.removeItem(BACK + slot);
  if (raw) localStorage.setItem(slotKey(slot), raw);
  else localStorage.removeItem(slotKey(slot));
  sessionStorage.setItem(JUMP, JSON.stringify({ slot, at: null }));
  location.reload();
  return true;
}

/** Nach dem Neustart: der Sprung, der noch aussteht ({ slot, at }), oder null. */
export function pendingJump() {
  try {
    const j = JSON.parse(sessionStorage.getItem(JUMP) || 'null');
    sessionStorage.removeItem(JUMP);
    return j && load(j.slot) ? j : null;
  } catch {
    return null;
  }
}

/**
 * Platz wenige Schritte vor dem Ziel (`at`: Dungeon-Id, 'vortex' oder Feld): begehbar und von dort zu Fuß erreichbar.
 * Bevorzugt unterhalb, dort stehen Türen und Leute offen.
 */
export function spotBefore(w, at, far = 5) {
  let x, y;
  if (Array.isArray(at)) [x, y] = at;
  else if (at === 'vortex' && w.vortex) ((x = w.vortex.x + 0.5), (y = w.vortex.y + 0.5));
  else {
    const e = w.ent?.find((n) => n.d === at);
    if (!e) return null;
    x = e.x + 0.5;
    y = e.y + 0.5;
  }
  const free = (a, b) => {
    const t = w.t[b * w.w + a];
    return a >= 0 && b >= 0 && a < w.w && b < w.h && !SOLID.has(t) && t !== WA;
  };
  // Startfeld: das begehbare Feld, das dem Ziel am nächsten liegt
  let from = null;
  for (let b = -3; b <= 3; b++)
    for (let a = -3; a <= 3; a++) {
      const p = [Math.floor(x) + a, Math.floor(y) + b],
        d = Math.hypot(p[0] + 0.5 - x, p[1] + 0.5 - y) - (b > 0 ? 0.4 : 0);
      if (free(...p) && (!from || d < from.d)) from = { p, d };
    }
  if (!from) return null;
  const seen = new Set([from.p.join()]),
    todo = [[...from.p, 0]];
  let best = null;
  for (let i = 0; i < todo.length; i++) {
    const [a, b, n] = todo[i],
      score = Math.abs(n - far) + (b + 0.5 < y ? 1.5 : 0);
    if (!best || score < best.score) best = { x: a + 0.5, y: b + 0.5, score };
    if (n > far + 1) break;
    for (const [c, d] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ])
      if (free(a + c, b + d) && !seen.has(a + c + ',' + (b + d)))
        (seen.add(a + c + ',' + (b + d)), todo.push([a + c, b + d, n + 1]));
  }
  return best;
}

/** Lio vor das Ziel stellen (nach dem Laden). */
export function placeBefore(at) {
  const p = at && spotBefore(game.over, at);
  if (!p) return;
  game.P.x = p.x * TS;
  game.P.y = p.y * TS;
  game.S.pos = { x: p.x, y: p.y };
}
