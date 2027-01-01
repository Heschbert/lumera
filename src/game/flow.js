/** Ablauf: Weltwechsel, Überblendungen, Banner, Flammen-Belohnung und Kamera. */
import { beat, clearGlides } from './beat.js';
import { dressClub, openingNight } from './club.js';
import { withThe } from './progress.js';
import { firesLit } from './quests.js';
import { addCrossNpcs } from './crossroads.js';
import { placeEpochCave } from '../world/epochcaves.js';
import { moment, tripKind } from '../render/fx.js';
import { krohScene } from './stone.js';
import { enterArms } from './arms.js';
import { antArrive, pytheraScene } from './anti.js';
import { krakenScene, seaArrive } from './sea.js';
import { stahlScene, steamArrive } from './steam.js';
import { eddaScene } from './elec.js';
import { elecArrive } from './volthafen.js';
import { cityArrive, svenScene } from './city.js';
import { spaceArrive } from './lumen.js';
import { epilogue, morrhanFight } from './space.js';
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
import { syncNpcs } from './story.js';
import { buildLayer } from '../render/chunks.js';
import { VH, VW } from '../render/view.js';
import { clampCam } from './camera.js';
import { ask, say } from '../ui/dialog.js';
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
  game.barks = []; // Zurufe gehören an ihren Ort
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
    playSong(w.club ? 'club' : w.song || 'vil');
    showBanner(w.pal?.name || w.name);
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
    moss: ['Der Wald bekommt seine Farbe zurück. Geh zu Aldren und erzähl es ihm.'],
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
  say(
    ['|Du hast ' + withThe(n) + ' wieder angezündet!', ...loot, ...next.map((t) => '|' + t)],
    () =>
      transition(() => {
        enterWorld(
          game.over,
          game.over.ent.find((e) => e.d === id).x + 0.5,
          game.over.ent.find((e) => e.d === id).y + 1.6,
          0,
        );
        if (id === 'moss') {
          // Erst ist der Wald noch grau, dann läuft die Farbe vom Tempel aus durch ihn (render/moss.js)
          game.mossWave = game.tm + 0.7;
          beat(0.7, () => {
            sfx.flame();
            beat(3, () => {});
          });
        }
        if (game.S.flames >= 3) showBanner('Drei Leuchtfeuer brennen');
        store();
      }),
  );
}

/** Woran sich Mira nach jedem Feuer erinnert: So sieht man nach jedem Kapitel, wofür man spielt. */
const MIRA_HEARS = {
  mammoth: 'Da war ein Feuer. In einer Höhle.',
  labyr: 'Ein Junge hat mir Muscheln gebracht.',
  nebel: 'Das Meer … ich mag das Meer.',
  mine: 'Ich kenne ein Lied.',
  plant: 'Leuchtturm. Laterne. Leiter.',
  tv: 'Ich hatte einen Bruder.',
};
function miraHears(id) {
  if (!MIRA_HEARS[id]) return [];
  return [
    `|Großes Feuer ${firesLit()} von 7 brennt wieder. Zu Hause in Lumera sagt Mira leise: „${MIRA_HEARS[id]}“`,
  ];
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
    mammoth: ['Du bringst es zurück ins Dorf. Geh zu Bruk an den Feuerplatz.'],
    labyr: ['Geh zu Thea vor den Tempel. Die Leute wollen wissen, was passiert ist.'],
    nebel: [
      'Die Sturmlaterne leuchtet wieder golden, und der graue Nebel verschwindet.',
      'Geh zu Maren an den Steg im Hafen.',
    ],
    mine: [
      'Das Feuer im Hochofen glüht wieder rot. Die Maschinen der Fabrik stehen still.',
      'Geh zu Hanna in ihre Werkstatt am Bahnhof.',
    ],
    plant: [
      'Die Funkenflamme brennt wieder. Eddas Lampen sind aus, und die Menschen von Volthafen erinnern sich an ihre Namen.',
      'Geh zu Kurt am Funkturm.',
    ],
    tv: [
      'Die Neonflamme brennt wieder. Aber Brick ist tot.',
      'Geh zu Lina an der Hauptstraße in Lumen City.',
    ],
    reactor: [
      'Die Sternenflamme brennt ruhig im Reaktor. Der Unfall ist verhindert.',
      'Geh zu Kommandantin Sola ins Atrium der Mondstation.',
    ],
  }[id] || ['Ein neues Licht brennt in dieser Zeit.'];
  if (id === 'nebel' && game.S.flags.sea_lost)
    // Story S5: Die Flamme ist verloren, das Flaggschiff versunken
    return say(
      [
        '|Die Sturmlaterne ist für immer aus. Dieses Feuer kannst du nicht mehr anzünden.',
        '|Aber ihr letzter Funke steckt in deinem Amulett. Er reicht für eine Erinnerung: Zu Hause in Lumera sagt Mira leise: „Das Meer … ich mag das Meer.“',
        '|Geh zu Maren an den Steg im Hafen.',
      ],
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
    return say(
      [
        '|Die Neonflamme brennt wieder. Niemand macht einen Witz darüber. Brick ist tot.',
        '|Zu Hause in Lumera sagt Mira leise: „Ich hatte einen Bruder.“ Ein Feuer fehlt noch. Geh zu Lina an der Hauptstraße.',
      ],
      () =>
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
      id === 'mammoth'
        ? '|Du hast das gestohlene Feuer gefunden!'
        : '|Du hast ' + (/flamme$/i.test(n) ? 'die ' : 'das ') + n + ' wieder angezündet!',
      ...loot,
      ...next.map((t) => '|' + t),
      ...miraHears(id),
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
/** Nächste Zeit nach `here`, wenn sie offen und noch nie betreten ist (#123), sonst null. */
export function nextEpoch(here, S) {
  const ids = Object.keys(EPOCHS),
    id = ids[ids.indexOf(here) + 1];
  return here !== 'over' && id && epochOpen(id, S) && !S.flags['ep_' + id] ? id : null;
}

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
  // Nach einem Kapitelende geht es ohne Rückfrage weiter; die Wahl kommt ab dem zweiten Mal
  const next = nextEpoch(here, S);
  if (next) return travel(next);
  if (dest.length === 1 && here !== 'over') return travel(dest[0]);
  // Hinweis, wenn Mira etwas Neues zu sagen hat (#107)
  const names = dest.map(
    (id) =>
      EPOCHS[id].name +
      ' (' +
      (id === 'over' && miraNews(S) ? 'Mira fragt nach dir' : EPOCHS[id].place) +
      ')',
  );
  ask('Zeitstrudel', 'Der Wirbel zieht dich hinein. Wohin?', [...names, 'Lieber nicht'], (k) => {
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
        '|Der Wirbel unten am Strand ist geblieben. Er bringt dich zurück, wann immer du willst.',
      ]),
    900,
  );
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
  const name = interiorAt(game.world, tx, ty);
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
  const f = game.S.flags;
  if (name === 'scrolls' && f.an_oracle && !f.an_cata && !f.an_sealed) {
    say([
      '|Zwei Wachen versperren die Tür. „Niemand darf ins Archiv. Pythera hat es befohlen.“',
      '|Talia zupft dich am Ärmel und nickt nach Westen, zur Luke hinter der Arena.',
    ]);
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
