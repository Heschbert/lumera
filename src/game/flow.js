/** Ablauf: Weltwechsel, Überblendungen, Banner, Flammen-Belohnung und Kamera. */
import { beat, clearGlides, sceneOn } from './beat.js';
import { dressClub, openingNight } from './club.js';
import { withThe } from './progress.js';
import { addCrossNpcs } from './crossroads.js';
import { placeEpochCave } from '../world/epochcaves.js';
import { moment, tripKind } from '../render/fx.js';
import { krohScene } from './stone.js';
import { enterArms } from './arms.js';
import { antArrive, pytheraScene } from './anti.js';
import { krakenScene, seaArrive } from './sea.js';
import { stahlScene, steamArrive } from './steam.js';
import { eddaScene, elecArrive } from './elec.js';
import { cityArrive, svenScene } from './city.js';
import { epilogue, morrhanFight, spaceArrive } from './space.js';
import { playScene, playSong, sceneSong, sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { inVillage, mkEnemy } from '../entities/enemies.js';
import { checkGate, collectBossLoot, updRoom } from './rooms.js';
import { repairKeys } from './repair.js';
import { miraNews } from './memory.js';
import { resetTools } from './tools.js';
import { spawnCompanion } from './companions.js';
import { syncNpcs, visibleNpcs } from './story.js';
import { buildLayer } from '../render/chunks.js';
import { DPR, SC, VH, VW } from '../render/view.js';
import { ask, dlg, say, speaking } from '../ui/dialog.js';
import { EPOCHS, applyEpochState, epochOpen } from '../world/epochs.js';
import { applySaved } from '../world/world.js';
import { genInterior, interiorAt } from '../world/interiors.js';
import { SOLID, WA } from '../world/tiles.js';

export function enterWorld(w, x, y, dir) {
  game.world = w;
  game.P.x = x * TS;
  game.P.y = y * TS;
  game.P.dir = dir || 0;
  game.ents = [];
  game.shots = [];
  game.pick = [];
  game.bombsA = [];
  game.parts = [];
  game.floats = [];
  game.boss = null;
  game.room = null;
  game.shutTiles = null;
  game.stageFocus = null;
  game.voidFx = null;
  clearGlides();
  playScene(null);
  resetTools();
  spawnCompanion();
  if (w.ow) {
    if (w.id === 'over') syncNpcs(w);
    (w.spawns || []).forEach(([t, sx, sy]) => {
      if (inVillage(sx * TS + 8, sy * TS + 8)) return;
      if (!SOLID.has(w.t[sy * w.w + sx]) && w.t[sy * w.w + sx] !== WA)
        game.ents.push(mkEnemy(t, sx * TS + 8, sy * TS + 8));
    });
    if (w.song) playSong(w.song);
    else playSong(game.P.y > 48 * TS && game.P.y < 76 * TS && game.P.x < 64 * TS ? 'vil' : 'over');
    if (w.id === 'over') {
      checkGate();
      vortexNews();
    }
  } else if (w.inside) {
    playSong(w.club ? 'club' : 'vil');
    showBanner(w.pal.name);
  } else {
    playSong('dun');
    updRoom(true);
    showBanner(w.pal.name);
    const fix = repairKeys(w);
    if (fix.keys || fix.bkey) {
      store();
      const got = [
        fix.keys === 1 ? 'einen kleinen Schlüssel' : fix.keys ? fix.keys + ' kleine Schlüssel' : '',
        fix.bkey ? 'das Wächteramulett' : '',
      ].filter(Boolean);
      say([
        `|Seit deinem letzten Besuch hat sich dieser Ort verändert. Du hast jetzt ${got.join(' und ')} dabei.`,
      ]);
    }
  }
  game.cam.x = game.P.x - VW / 2;
  game.cam.y = game.P.y - VH / 2;
  clampCam(true);
}

/** Einblendung oben; `small` für kurze Fundmeldungen (#56). */
export function showBanner(t, small = false) {
  game.banner = { t, life: 2.6, small };
}

/** Abblenden, `cb` im Schwarzen, aufblenden. `slow` für Szenen und Reisen (1 = rund zwei Sekunden), Türen ohne. */
export function transition(cb, slow = 0) {
  game.fadeDir = 1;
  game.fadeCb = cb;
  game.fadeSlow = slow;
  game.fadeHold = 0;
}

export function exitDungeon() {
  if (game.world.inside && game.lastDoor) {
    const d = game.lastDoor;
    transition(() => {
      enterWorld(game.over, d.x + 0.5, d.y + 1.5, 0);
      store();
    });
    return;
  }
  const en = game.over.ent.find((e) => e.d === game.world.id) || game.lastDun;
  transition(() => {
    enterWorld(game.over, en.x + 0.5, en.y + 1.6, 0);
    store();
  });
}

export function gotFlame() {
  const id = game.world.id,
    n = game.world.def.item;
  moment('flame');
  if (game.world.def.epoch) return gotEpochFire(id, n);
  game.S.done[id] = true;
  game.S.flames++;
  const loot = collectBossLoot();
  game.S.hp = game.S.max;
  buildLayer(game.over);
  sfx.flame();
  store();
  const next = {
    moss: [
      'Ein warmes Grün strömt zurück in die Welt.',
      'Aber überall lag grauer Staub. Meister Aldren am Leuchtturm muss davon wissen.',
    ],
    dune: [
      'Goldenes Licht wärmt das Land. In Lumera wird ein Stück Grau wieder bunt.',
      'Mit den Wellenflossen erreichst du jetzt das Ufer jenseits des Flusses im Nordosten.',
    ],
    tide: [
      'Das Blau der Flüsse und Seen leuchtet wieder.',
      'In Lumera wird ein Stück Grau wieder bunt.',
    ],
  }[id];
  game.P.hold = { it: 'flame', t: 2 };
  say(['|Du hast ' + withThe(n) + ' befreit!', ...loot, ...next.map((t) => '|' + t)], () =>
    transition(() => {
      enterWorld(
        game.over,
        game.over.ent.find((e) => e.d === id).x + 0.5,
        game.over.ent.find((e) => e.d === id).y + 1.6,
        0,
      );
      if (game.S.flames >= 3) showBanner('Drei Leuchtfeuer brennen');
      store();
    }),
  );
}

/** Feuer einer Epoche (z. B. das Urfeuer der Steinzeit): kein Lumera-Leuchtfeuer. */
function gotEpochFire(id, n) {
  if (id === 'mammoth' && !game.S.flags.st_kroh) return krohScene(() => gotEpochFire(id, n));
  if (id === 'labyr' && !game.S.flags.an_pyth) return pytheraScene(() => gotEpochFire(id, n));
  if (id === 'nebel' && !game.S.flags.page_3) return krakenScene(() => gotEpochFire(id, n));
  if (id === 'mine' && !game.S.flags.steam_stahl) return stahlScene(() => gotEpochFire(id, n));
  if (id === 'plant' && !game.S.flags.el_edda) return eddaScene(() => gotEpochFire(id, n));
  if (id === 'tv' && !game.S.flags.ci_sven) return svenScene(() => gotEpochFire(id, n));
  if (id === 'reactor' && !game.S.flags.sp_final) return morrhanFight(() => gotEpochFire(id, n));
  game.S.done[id] = true;
  const loot = collectBossLoot();
  game.S.hp = game.S.max;
  sfx.flame();
  store();
  // Nach dem Ende geht es ohne Umweg nach Hause
  if (id === 'reactor' && !game.S.flags.space_end) return epilogue();
  const next = {
    mammoth: [
      'Tief in der Höhle glimmt noch Glut. Du trägst sie zurück ins Dorf – das Urfeuer brennt wieder.',
      'Häuptling Bruk wartet am Feuerplatz.',
    ],
    labyr: [
      'Die Orakelflamme färbt sich wieder golden. Ihr Licht fällt den Berg hinab bis auf die Agora.',
      'Archontin Thea wartet vor dem Tempel. Das Volk will wissen, was mit dem Orakel geschehen ist.',
    ],
    nebel: [
      'Die Sturmlaterne im Bug des Flaggschiffs lodert golden auf. Draußen reißt der graue Nebel auf.',
      'Maren wartet am Steg im Hafen.',
    ],
    mine: [
      'Das Glutherz im Hochofen glüht wieder rot statt grau. Zum ersten Mal seit Monaten steht die Fabrik still.',
      'Hanna wartet in ihrer Werkstatt am Bahnhof.',
    ],
    plant: [
      'Die Funkenflamme brennt wieder rein. Eddas Netz schweigt, und die Menschen von Volthafen erinnern sich.',
      'Kurt wartet am Funkturm.',
    ],
    tv: [
      'Die Neonflamme brennt wieder. Aber im Turm ist es still. Viel zu still ohne Bricks schlechte Witze.',
      'Lina wartet an der Hauptstraße in Lumen City.',
    ],
    reactor: [
      'Die Sternenflamme brennt ruhig im Reaktor. Der Countdown ist verstummt.',
      'Kommandantin Sola wartet im Atrium der Mondstation.',
    ],
  }[id] || ['Ein neues Licht brennt in dieser Zeit.'];
  if (id === 'nebel' && game.S.flags.sea_lost)
    // Story S5: Die Flamme ist verloren, das Flaggschiff versunken
    return say(
      ['|Die Sturmlaterne ist aus. Der Nebel bleibt. Maren wartet am Steg im Hafen.'],
      () =>
        transition(() => {
          const en = game.over.ent.find((e) => e.d === id);
          applyEpochState(game.over, game.S);
          buildLayer(game.over);
          enterWorld(game.over, en.x + 0.5, en.y + 1.6, 0);
          store();
        }),
    );
  if (id === 'tv' && game.quiet) {
    // Nach Bricks Tod (#108): kein Jubel, keine Beuteliste, keine Musik – nur der Weg hinaus
    game.quiet = 0;
    return say(['|Im Turm brennt die Neonflamme. Niemand macht einen Witz darüber.'], () =>
      transition(() => {
        const en = game.over.ent.find((e) => e.d === id);
        enterWorld(game.over, en.x + 0.5, en.y + 1.6, 0);
        playScene('');
        setTimeout(() => sceneSong() === '' && playScene(null), 25000);
        store();
      }),
    );
  }
  game.P.hold = { it: 'flame', t: 2 };
  say(
    [
      '|Du hast ' + (/flamme$/i.test(n) ? 'die ' : 'das ') + n + ' entfacht!',
      ...loot,
      ...next.map((t) => '|' + t),
    ],
    () =>
      transition(() => {
        const en = game.over.ent.find((e) => e.d === id);
        enterWorld(game.over, en.x + 0.5, en.y + 1.6, 0);
        showBanner(n);
        store();
      }),
  );
}

/** Oberwelt einer Epoche (wird beim ersten Besuch erzeugt und dann behalten). */
export function epochWorld(id) {
  if (id === 'over') return game.home;
  if (!game.epw[id]) {
    const w = EPOCHS[id].gen();
    addCrossNpcs(w);
    placeEpochCave(w);
    applySaved(w);
    applyEpochState(w, game.S);
    buildLayer(w);
    game.epw[id] = w;
  }
  return game.epw[id];
}

/** Durch den Zeitstrudel in eine andere Epoche reisen. */
export function travel(id, then) {
  const w = epochWorld(id);
  // Easter Egg: im Rausch durch den Strudel – man bleibt drauf, bis Don Gebo ein Gegenmittel gibt
  const high = tripKind();
  if (high && !game.S.flags['trip_' + high]) {
    game.S.flags['trip_' + high] = 1;
    setTimeout(
      () =>
        say([
          '|Der Strudel hat den Rausch mitgenommen. Er geht nicht mehr weg. Don Gebo hätte was dagegen.',
        ]),
      2600,
    );
  }
  sfx.secret();
  game.shake = 0.5;
  transition(() => {
    game.over = w;
    game.S.ep = id;
    game.S.flags['ep_' + id] = 1;
    game.miniC = null;
    game.vortexIn = true; // erst wieder auslösen, wenn Lio den Strudel verlassen hat
    enterWorld(w, w.vortex.x + 0.5, w.vortex.y + 0.5, 0);
    game.S.pos = { x: w.vortex.x + 0.5, y: w.vortex.y - 0.6 };
    store();
    if (!game.epilog) showBanner(EPOCHS[id].name);
    // Eine Szene schließt noch im Schwarzen an (Epilog)
    if (then) return then();
    // erst das Bild der neuen Zeit, dann der erste Satz
    const [seen, arrive] =
      {
        anti: ['an_spy', antArrive],
        sea: ['sea_arr', seaArrive],
        steam: ['steam_hid', steamArrive],
        elec: ['el_arr', elecArrive],
        city: ['ci_arr', cityArrive],
        space: ['sp_arr', spaceArrive],
      }[id] || [];
    if (!arrive || game.S.flags[seen]) return;
    // Auf dem Mond wacht Lio gleich im Gewächshaus auf: kein Zwischenbild am Strudel
    if (id === 'space') arrive();
    else beat(0.7, arrive);
  }, 0.8);
}

/** Lio steht im Zeitstrudel: Ziel wählen (oder nur erklären, wenn er noch zu ist). */
export function useVortex() {
  const S = game.S,
    here = game.over.id;
  const dest = Object.keys(EPOCHS).filter((id) => id !== here && epochOpen(id, S));
  if (!dest.length) {
    say([
      '|Ein seltsames Flimmern in der Luft. Es zieht leicht an deinen Haaren … aber noch passiert nichts.',
    ]);
    return;
  }
  if (dest.length === 1 && here !== 'over') return travel(dest[0]);
  // Hinweis, wenn Mira etwas Neues zu sagen hat (#107)
  const names = dest.map(
    (id) =>
      EPOCHS[id].name +
      ' (' +
      (id === 'over' && miraNews(S) ? 'Mira fragt nach dir' : EPOCHS[id].place) +
      ')',
  );
  ask('Zeitstrudel', 'Der Strudel zieht dich hinein. Wohin?', [...names, 'Lieber nicht'], (k) => {
    if (k < dest.length) travel(dest[k]);
  });
}

/** Einmaliger Hinweis bei der ersten Rückkehr nach Lumera nach der Nacht der Leere. */
function vortexNews() {
  const S = game.S;
  if (!S.flags.c0_night || S.flags.vortexSeen) return;
  S.flags.vortexSeen = 1;
  store();
  setTimeout(
    () =>
      say([
        '|Lumera ist nicht mehr, wie du es verlassen hast. Die Farben sind blass, als hätte jemand Asche darüber gestreut.',
        '|Am Leuchtturm steht Mira. Ysolde, eine alte Freundin von Aldren, hält dort jetzt die Wache.',
        '|Der Zeitstrudel unten am Strand ist geblieben. Er bringt dich zurück, wann immer du willst.',
      ]),
    900,
  );
}

/** Bei offenem Dialog steht die unterste Figur höchstens so tief (Anteil der Bildhöhe; darunter liegt die Box). */
const DLG_FREE = 0.46;
/** Kamerafahrt: letztes Ziel, Abstand dazu und wie weit er schon abgebaut ist. */
const camAt = { x: 0, y: 0, dx: 0, dy: 0, t: 1, d: 1, dlg: false };

/**
 * Worauf die Kamera schaut (#96, #97): ohne Dialog der Held; mit Dialog die Mitte zwischen Held und
 * Sprecher oder ein Blickziel der Szene (`game.camFocus`, z. B. der Fremde am Leuchtturm).
 */
function camFocus() {
  const P = game.P;
  if (!dlg && !(sceneOn() && (camAt.dlg || game.stageFocus))) {
    game.camFocus = null;
    return { x: P.x, y: P.y, low: P.y, dlg: false };
  }
  // Blickziel der Szene in Pixeln, Figuren stehen in Kacheln
  const n = !game.camFocus && visibleNpcs().find(speaking);
  const at = game.camFocus || (n && { x: n.x * TS, y: n.y * TS });
  // Story-Bühne (game/stage.js): ohne Sprecher bleibt der Blick auf der Szene
  const sf = game.stageFocus;
  if (sf && !game.camFocus) return { x: sf.x, y: sf.y, low: sf.low, dlg: true };
  if (!at) return { x: P.x, y: P.y, low: P.y, dlg: true };
  // Blickziel der Szene: das Ziel muss frei stehen, Lio darf dafür tiefer rücken
  if (game.camFocus) return { x: (at.x + P.x) / 2, y: at.y, low: at.y, dlg: true };
  const ax = at.x,
    ay = at.y;
  // zu weit weg: nur den Sprecher zeigen
  if (Math.abs(ax - P.x) > VW * 0.8 || Math.abs(ay - P.y) > VH * 0.4)
    return { x: ax, y: ay, low: ay, dlg: true };
  return { x: (ax + P.x) / 2, y: (ay + P.y) / 2, low: Math.max(ay, P.y), dlg: true, at };
}

/** Steht die Figur schon gut im Bild (über der Dialogbox)? Dann bleibt die Kamera, wo sie ist. */
const inFrame = (x, y) =>
  x > camAt.x + VW * 0.16 &&
  x < camAt.x + VW * 0.84 &&
  y > camAt.y + VH * 0.14 &&
  y < camAt.y + VH * DLG_FREE;

export function clampCam(snap, dt = 1 / 60) {
  let tx, ty;
  const f = camFocus();
  if (game.room && game.world.id !== 'over') {
    tx = game.roomCam.x - VW / 2;
    ty = game.roomCam.y - VH / 2 + 6;
    // Bühne im Bossraum: Figuren über die Dialogbox heben, bei einer Frage noch höher
    if (f.dlg && game.stageFocus)
      ty = Math.max(ty, game.stageFocus.low + TS * 0.7 - VH * (dlg?.opts ? 0.3 : DLG_FREE));
  } else if (game.world.inside) {
    // Innenräume: mittig, wenn sie kleiner als das Bild sind, sonst mitlaufen. Ist Platz, rückt der
    // Raum ein Stück nach links, weg vom Tastenblock rechts (rund 180 CSS-Pixel breit).
    const W = game.world.w * TS,
      H = game.world.h * TS;
    const btnW = (180 * DPR) / SC;
    const shift = Math.max(0, Math.min((VW - W) / 2, btnW / 2));
    tx = W <= VW ? (W - VW) / 2 + shift : Math.max(0, Math.min(W - VW, f.x - VW / 2));
    ty = H <= VH ? (H - VH) / 2 + 4 : Math.max(0, Math.min(H - VH, f.y - VH / 2));
    if (f.dlg) ty = Math.max(ty, f.low + TS - VH * DLG_FREE);
  } else {
    tx = f.x - VW / 2 + (f.dlg ? 0 : game.P.vx * 0.1);
    ty = f.y - VH / 2 + (f.dlg ? 0 : game.P.vy * 0.08);
    if (f.dlg) ty = Math.max(ty, f.low + TS - VH * DLG_FREE);
    tx = Math.max(0, Math.min(game.world.w * TS - VW, tx));
    // mit Dialog darf das Bild über den Kartenrand hinaus, damit niemand unter der Box steht
    ty = Math.max(0, Math.min(game.world.h * TS - VH * (f.dlg ? 1 - DLG_FREE : 1), ty));
  }
  // Im Gespräch wandert der Blick nur, wenn die nächste Figur sonst nicht zu sehen wäre
  if (f.dlg && camAt.dlg && !snap && !game.room && !game.stageFocus && !game.camFocus) {
    const at = f.at || (dlg?.pages[dlg.i].who ? null : { x: game.P.x, y: game.P.y });
    if (!dlg || (at && inFrame(at.x, at.y))) ((tx = camAt.x), (ty = camAt.y));
  }
  const cam = game.cam;
  if (snap) Object.assign(camAt, { dx: 0, dy: 0, t: 1, d: 1 });
  else {
    // Springt das Ziel (Sprecher, Szene, Raum, Gesprächsende), fährt die Kamera weich hinüber
    const jump = Math.hypot(tx - camAt.x, ty - camAt.y),
      change = f.dlg !== camAt.dlg;
    if (jump > (f.dlg ? 1.5 + 70 * dt : change ? 1 : 26)) {
      const dx = cam.x - tx,
        dy = cam.y - ty,
        far = Math.hypot(dx, dy);
      const d = f.dlg || change || !game.room ? Math.min(1.4, 0.55 + far / 260) : 0.35;
      Object.assign(camAt, { dx, dy, t: 0, d });
    }
    camAt.t = Math.min(camAt.d, camAt.t + dt);
  }
  const q = camAt.t / camAt.d,
    k = 1 - q * q * (3 - 2 * q);
  cam.x = tx + camAt.dx * k;
  cam.y = ty + camAt.dy * k;
  Object.assign(camAt, { x: tx, y: ty, dlg: f.dlg });
}

/** Heimreise: von überall (außer im Bosskampf) zurück auf den Dorfplatz. */
export function goHome() {
  if (!game.over || game.boss) return false;
  transition(() => {
    enterWorld(game.over, game.over.home.x, game.over.home.y, 0);
    store();
    showBanner(game.over.id === 'over' ? 'Heimatdorf' : 'Ur-Dorf');
  });
  return true;
}

/** Haustür an (tx, ty) betreten. Die BEIZ lässt nur der Türsteher rein. */
export function enterHouse(tx, ty) {
  const name = interiorAt(tx, ty);
  if (!name) {
    const lines = [
      '|Abgeschlossen. Drinnen schnarcht jemand.',
      '|Die Tür klemmt. Durch das Schlüsselloch riecht es nach Kohlsuppe.',
      '|Niemand zu Hause. Auf der Fußmatte steht: „Bin Pilze sammeln.“',
      '|Verschlossen. Ein Hund bellt einmal und gibt dann auf.',
    ];
    say([lines[Math.floor(Math.random() * lines.length)]]);
    return true;
  }
  if (name === 'arms') {
    if (!game.S.items.sword)
      return (say(['|Das Tor ist verriegelt. Aldren hat den Schlüssel.']), true);
    sfx.door();
    enterArms({ x: tx + 0.5, y: ty + 1.5 });
    return true;
  }
  if (name === 'beiz' && !game.S.flags.beizIn) {
    say([
      '|Der Türsteher stellt sich breitbeinig vor die Tür. Ohne ihn kommst du hier nicht rein.',
    ]);
    return true;
  }
  game.lastDoor = { x: tx, y: ty };
  game.S.pos = { x: tx + 0.5, y: ty + 1.5 };
  sfx.door();
  transition(() => {
    const w = genInterior(name);
    if (name === 'beiz') dressClub(w);
    buildLayer(w);
    enterWorld(w, w.start.x, w.start.y, 1);
    if (name === 'beiz') openingNight();
  });
  return true;
}
