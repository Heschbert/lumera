/**
 * Runensteine (Kapitel 2): Vor jeder Linsen-Halle müssen die drei Steine der
 * Gegend leuchten. Der Zustand steht nur in Flags (`rune_<d>_<x>_<y>`,
 * `runes_<d>`); die Kacheln werden beim Laden daraus abgeleitet.
 */
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { RUNES } from '../world/regions.js';
import { EN, RSEAL, RUN, RUNON } from '../world/tiles.js';

export const RUNE_REGION = {
  frost: 'im Eisgebirge',
  bog: 'im Moor',
  ruin: 'in der Ruinenstadt',
  sky: 'auf der Wolkenhöhe',
};

const key = (d, [x, y]) => `rune_${d}_${x}_${y}`;

export const runeLit = (S, d, p) => !!S.flags[key(d, p)];

export const runeCount = (S, d) => RUNES[d].filter((p) => runeLit(S, d, p)).length;

/** Siegel offen? Auch für ältere Spielstände, in denen die Halle schon betreten wurde. */
export function runesOpen(S, d) {
  return (
    !!S.flags['runes_' + d] ||
    !!S.done[d] ||
    Object.keys(S.visited).some((k) => k.startsWith(d + ':'))
  );
}

/** Erster noch dunkler Stein der Gegend (für Karte und Ziel), sonst null. */
export function nextRune(S, d) {
  const p = RUNES[d].find((q) => !runeLit(S, d, q));
  return p ? { x: p[0] + 0.5, y: p[1] + 0.5 } : null;
}

/** Kacheln der Oberwelt an den Spielstand anpassen (nach dem Erzeugen). */
export function applyRunes(w) {
  const S = game.S;
  for (const d in RUNES) {
    const open = runesOpen(S, d);
    for (const p of RUNES[d]) if (open || runeLit(S, d, p)) w.t[p[1] * w.w + p[0]] = RUNON;
    const e = w.ent.find((n) => n.d === d && !n.cave);
    if (open) w.t[e.y * w.w + e.x] = EN;
  }
}

function regionOf(tx, ty) {
  for (const d in RUNES) {
    const p = RUNES[d].find(([x, y]) => x === tx && y === ty);
    if (p) return [d, p];
  }
  return [null, null];
}

/** Mit A an einem Runenstein oder am Siegel. Liefert true, wenn etwas passiert ist. */
export function touchRune(tx, ty, t) {
  const S = game.S;
  if (t === RSEAL) {
    const d = Object.keys(RUNES).find((k) => {
      const e = game.over.ent.find((n) => n.d === k && !n.cave);
      return e.x === tx && e.y === ty;
    });
    if (!d) return false;
    say([
      `Runensiegel|Drei Runensteine ${RUNE_REGION[d]} müssen leuchten, dann öffnet sich das Tor. (${runeCount(S, d)}/3)`,
    ]);
    return true;
  }
  if (t !== RUN) return false;
  const [d, p] = regionOf(tx, ty);
  if (!d) return false;
  S.flags[key(d, p)] = 1;
  setTile(game.over, tx, ty, RUNON);
  S.sparks += 5;
  burst(tx * TS + 8, ty * TS + 6, '#9ff6ff', 22, 70);
  sfx.secret();
  const n = runeCount(S, d);
  if (n >= 3) {
    S.flags['runes_' + d] = 1;
    const e = game.over.ent.find((q) => q.d === d && !q.cave);
    setTile(game.over, e.x, e.y, EN);
    game.shake = 0.4;
    say([
      `|Der dritte Runenstein leuchtet auf! (+5 Funken)`,
      `|Irgendwo ${RUNE_REGION[d]} löst sich mit einem Grollen das Runensiegel – die Halle ist offen.`,
    ]);
  } else {
    say([
      `|Der Runenstein leuchtet auf. (+5 Funken)`,
      `|${n} von 3 Runensteinen ${RUNE_REGION[d]} leuchten.`,
    ]);
  }
  store();
  return true;
}
