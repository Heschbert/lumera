/** Spiel-Logik pro Bild: Eingabe, Held, Gegner, Geschosse, Bomben, Aufsammeln, Partikel. */
import { beatTick, glideTick, gliding, sceneOn, stopStroll } from './beat.js';
import { cutAt, hitCrystal, hookPulling, pushTick, toolsTick } from './tools.js';
import { careTick } from './companions.js';
import { clubTick } from './beiz.js';
import { actionButtons, closeWheel, openWheel, refreshItemUI, selectItem } from '../ui/itembar.js';
import { heal, rank, stat } from './progress.js';
import { castSkill, lightTick } from './skills.js';
import { gear, potMax, RARITY, takeLoot } from './loot.js';
import { hintTick } from './hints.js';
import { blessTick } from './blessing.js';
import { giftTick } from './gifts.js';
import { roomBtnTick } from '../ui/roombtn.js';
import { goalTick } from '../ui/goal.js';
import { secretsTick } from './secrets.js';
import { playSong, sfx, tone } from '../audio/audio.js';
import { introOn } from '../render/fx.js';
import { RH, RW, SPD, TS } from '../core/config.js';
import { USABLE, store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, explode, floatTxt, hitEnemy, hurtPlayer } from '../entities/combat.js';
import { strike, updEnemy } from '../entities/enemies.js';
import { updCompanion } from '../entities/companion.js';
import { move, tileAt, unstick, wallBetween } from '../entities/physics.js';
import {
  attack,
  dirOf,
  interact,
  spinAttack,
  startRoll,
  swapItem,
  useItem,
} from '../entities/player.js';
import { clampCam } from './camera.js';
import { enterHouse, enterWorld, exitDungeon, gotFlame, transition, useVortex } from './flow.js';
import { giveItem } from './items.js';
import { DEBUG } from '../core/debug.js';
import { settings } from '../core/settings.js';
import { checkGate, genDungeonFull, openEyeDoors, roomTick, updRoom } from './rooms.js';
import { inp, isPortrait, jv, keyAxis } from '../input/input.js';
import { setTile } from '../render/chunks.js';
import { VH, VW } from '../render/view.js';
import { dlg, dlgAdvance, dlgTick, say, speaking } from '../ui/dialog.js';
import { close as closeMenu, isReporting, openMenu } from '../ui/menu.js';
import {
  AS,
  CV,
  DG,
  DOOR,
  EN,
  EX,
  EY,
  EYD,
  HOOK_OVER,
  ICE,
  SA,
  SOLID,
  TR,
  VOR,
  WA,
} from '../world/tiles.js';
import { visKey } from '../world/epochs.js';
import { gotLens, visibleNpcs } from './story.js';
import { tutTick } from './tutorial.js';
import { armsTick } from './arms.js';
import { arenaTick } from './anti.js';
import { shadeTick } from './elec.js';
import { feastTick } from './volthafen.js';
import { morrhanTick, novaTick } from './space.js';
import { meetTick, meetWatch } from './stranger.js';
import { nightTick } from './prologue.js';
import { vistaTick } from './vistas.js';
import { sinkTick } from './sinking.js';
import { boatsTick } from './drift.js';
import { guestTick } from './guests.js';
import { hallTick } from './hall.js';
import { RUNS, runTick, startRun } from './run.js';
import { fieldDone } from './kits.js';
import { tideTick } from './tide.js';
import { duelTick, talkVarga } from './varga.js';
import { sailTick } from './voyage.js';
import { flightTick, morrhanOffer } from './city.js';
import { ambientTick } from './ambient.js';
import { barkTick } from '../render/barks.js';
import { cardTick, questWatch } from './questfx.js';

let wasPortrait = false,
  /** Das Drehen hat den Meldebildschirm geöffnet. */
  turned = false;

/** Geworfener Stein zerbricht in Splitter. */
function shatter(s) {
  burst(s.x, s.y, '#6a7080', 14, 80, 0.5, 2.5, 160);
  sfx.door();
  game.shake = Math.max(game.shake, 0.1);
}

/** n-tes Werkzeug, das der Held besitzt (Zifferntasten). */
function pickNth(n) {
  const owned = USABLE.filter((k) => game.S.items[k]);
  if (owned[n - 1]) selectItem(owned[n - 1]);
}

/** Aufsammelbares, das nicht nach einiger Zeit verschwindet. */
const KEEP_PICKS = new Set(['hc', 'flame', 'lens', 'ore', 'shard', 'hp', 'loot']);

/** Größe des Trank-Gürtels: 4, mit angelegtem Gürtel 8. */

/**
 * Gift (#52): zieht jede Sekunde ein wenig Leben ab, tötet aber nie – bei 1 Leben
 * ist Schluss. Der Rand leuchtet grün (render/hud.js).
 */
let poisonT = 0;
function poisonTick(dt) {
  const P = game.P;
  if (!(P.poison > 0)) return;
  P.poison -= dt;
  poisonT -= dt;
  if (poisonT > 0) return;
  poisonT = 1;
  const S = game.S,
    d = Math.max(1, Math.round(S.max * 0.03));
  if (S.hp > 1) {
    S.hp = Math.max(1, S.hp - d);
    floatTxt(P.x, P.y - 18, '-' + d, '#9cff6a');
    burst(P.x, P.y - 4, '#7adf4a', 5, 30);
  }
}

/** Heiltrank trinken (Taste H oder der rote Knopf). */
function drinkPotion() {
  const S = game.S;
  if (S.pots <= 0) return floatTxt(game.P.x, game.P.y - 22, 'Keine Tränke', '#ffb0b0');
  if (S.hp >= S.max && !(game.P.poison > 0))
    return floatTxt(game.P.x, game.P.y - 22, 'Leben ist voll', '#ffb0b0');
  S.pots--;
  heal(0.45);
  game.P.poison = 0; // Heiltrank hilft auch gegen Gift
  sfx.heart();
  burst(game.P.x, game.P.y, '#ff6a7a', 14, 60);
}

let regenT = 0;
/** Lebensregeneration der Ausrüstung: alle 5 Sekunden. */
function regenTick(dt) {
  regenT += dt;
  if (regenT < 5) return;
  regenT = 0;
  const r = gear().regen;
  if (r && game.S.hp < game.S.max) game.S.hp = Math.min(game.S.max, game.S.hp + r);
}

/** Staub, Funken, Schriftzüge und der rote Trefferrand: laufen auch in Gesprächen und Pausen weiter. */
function drift(dt) {
  if (game.hurtFx > 0) game.hurtFx = Math.max(0, game.hurtFx - dt * 1.6);
  for (const p of game.parts) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.gr || 0) * dt;
    p.vx *= 0.96;
    p.vy *= p.gr ? 1 : 0.96;
  }
  game.parts = game.parts.filter((p) => p.life > 0);
  if (game.parts.length > 500) game.parts.splice(0, game.parts.length - 500);
  for (const f of game.floats) {
    if (f.wait > 0) {
      f.wait -= dt;
      continue;
    }
    f.life -= dt;
    f.y -= 20 * dt;
  }
  game.floats = game.floats.filter((f) => f.life > 0);
  // Begonnene Schriftzüge laufen auch im Gespräch aus, sonst blieben sie blass im Bild stehen
  if (game.banner?.life < 2.6) {
    game.banner.life -= dt;
    if (game.banner.life <= 0) game.banner = null;
  }
}

/** Wo die großen Spielszenen beginnen: Lio geht einfach hin (game/run.js). */
function runGates() {
  if (game.run || dlg || game.fadeDir || !game.world.ow) return;
  const x = game.P.x / TS,
    y = game.P.y / TS;
  for (const id of Object.keys(RUNS))
    if (RUNS[id].gate?.(game.S, game.world, x, y)) return startRun(id);
}
/** Eingänge, die erst aufgehen, wenn das Rätselfeld davor gelöst ist (`k.field` in world/lands.js). */
const SEALED = {
  reactor: ['zellen', 'Die Schleuse ist tot. Vier Energiezellen schweben draußen über dem Krater.'],
  plant: [
    'netz',
    'Die Schalttafel ist tot. Ohne das Netz aus dem Armenviertel geht hier keine Tür auf.',
  ],
  mine: ['rohre', 'Der Förderkorb hat keinen Druck. Auf dem Hof liegen die Rohre kreuz und quer.'],
  mammoth: ['eis', 'Eine Wand aus Eis. Dahinter atmet etwas. Vier kalte Schalen stehen davor.'],
  labyr: [
    'sonne',
    'Pytheras Siegel: drei blinde Sonnenscheiben, und das Tor bleibt zu. Auf dem Platz davor stehen Spiegel.',
  ],
};

/** Leiser Ton, wenn ein Gegner in der Nähe ausholt: Man hört den Schlag, bevor er kommt. */
function windCue(e) {
  const was = e.stWas;
  e.stWas = e.st;
  if (e.st !== 'wind' || was === 'wind') return;
  if (Math.hypot(e.x - game.P.x, e.y - game.P.y) < (e.boss ? 200 : 110)) sfx.wind(!!e.boss);
}

export function update(dt) {
  refreshItemUI();
  goalTick(dt);
  roomBtnTick();
  if (game.wheel) {
    if (game.state !== 'play' || dlg || inp.sp || inp.mp || inp.bp) closeWheel();
    else if (inp.pick) {
      pickNth(inp.pick);
      closeWheel();
    }
    inp.ap = inp.bp = inp.lp = inp.sp = inp.cp = inp.mp = inp.rp = inp.pick = 0;
    inp.ah = 0;
    return;
  }
  game.tm += dt;
  game.S.time += dt;
  cardTick(dt, !!dlg || game.state !== 'play' || sceneOn() || introOn());
  // Entwicklermodus: im Hochformat öffnet sich „Fehler melden“ (#25), auch mitten im
  // Gespräch oder im Menü (#64) – einmal je Drehung, erst wieder nach dem Querformat
  const portrait = isPortrait();
  if (!portrait) {
    // zurück ins Querformat: der hochkant geöffnete Meldebildschirm schließt sich, es geht weiter
    // (quer selbst geöffnet, bleibt er offen, #142)
    if (turned && game.state === 'map') {
      game.state = 'play';
      closeMenu();
    }
    wasPortrait = turned = false;
  } else if (
    !wasPortrait &&
    (game.state === 'play' || game.state === 'map') &&
    (settings.dev || DEBUG)
  ) {
    wasPortrait = true;
    if (!isReporting()) {
      turned = true;
      game.state = 'map';
      openMenu('report');
    }
  }
  if (inp.mp) {
    inp.mp = 0;
    if (game.state === 'play' && !dlg) {
      game.state = 'map';
      openMenu();
      return;
    } else if (game.state === 'map') {
      game.state = 'play';
      closeMenu();
      return;
    }
  }
  if (game.state === 'map') {
    inp.ap = inp.bp = inp.lp = inp.sp = inp.cp = inp.pick = 0;
    return;
  }
  if (game.fadeDir) {
    // Türen blenden schnell, Szenen langsam (`fadeSlow`): abdunkeln, kurz schwarz, sanft aufblenden
    const slow = game.fadeSlow;
    if (game.fadeHold > 0) game.fadeHold -= dt;
    else game.fade += game.fadeDir * dt * (slow ? (game.fadeDir > 0 ? 1.45 : 0.95) / slow : 3.2);
    if (game.fade >= 1 && game.fadeDir > 0) {
      game.fade = 1;
      game.fadeDir = -1;
      game.fadeHold = slow * 0.35;
      // erst leeren, dann rufen: Eine Szene darf im Schwarzen gleich die nächste beginnen
      const cb = game.fadeCb;
      game.fadeCb = null;
      cb && cb();
    }
    if (game.fade <= 0 && game.fadeDir < 0) {
      game.fade = 0;
      game.fadeDir = 0;
      game.fadeSlow = 0;
    }
  }
  if (!dlg) stopStroll();
  guestTick();
  if (game.state === 'play') glideTick(dt);
  if (dlg) {
    dlgTick(dt);
    // Lio sieht die Figur an, die gerade spricht (#31)
    const sp = visibleNpcs().find(
      (n) => speaking(n) && Math.hypot(n.x * TS - game.P.x, n.y * TS - game.P.y) < 90,
    );
    if (sp && !gliding(game.P))
      game.P.dir = dirOf(Math.atan2(sp.y * TS - game.P.y, sp.x * TS - game.P.x));
    if (inp.ap) {
      inp.ap = 0;
      dlgAdvance();
    }
    inp.bp = inp.lp = inp.sp = inp.cp = inp.pick = 0;
    if (game.P.hold) game.P.hold.t -= dt;
    if (!gliding(game.P)) game.P.moving = false;
    drift(dt);
    if (game.shake > 0) game.shake -= dt; // sonst zitterte das Bild das ganze Gespräch lang
    // Kamera rückt Sprecher und Lio über die Dialogbox (#96)
    clampCam(false, dt);
    return;
  }
  if (game.state !== 'play') {
    inp.ap = inp.bp = inp.lp = inp.sp = inp.cp = inp.pick = 0;
    // Lios Fall: die Welt steht, nur die Szene läuft weiter (render/death.js)
    if (game.death) {
      game.death.t += dt;
      if (game.shake > 0) game.shake -= dt;
    }
    return;
  }
  if (introOn()) {
    // Boss-Vorstellung: alles steht, sie läuft immer ganz durch
    inp.ap = inp.bp = inp.rp = inp.lp = inp.sp = inp.cp = inp.pick = 0;
    game.P.moving = false;
    if (game.shake > 0) game.shake -= dt;
    clampCam(false, dt);
    return;
  }
  if (sceneOn()) {
    // Atempause oder langsame Blende (game/beat.js): das Bild wirkt, niemand handelt
    inp.ap = inp.bp = inp.rp = inp.lp = inp.sp = inp.cp = inp.pick = 0;
    game.P.vx = game.P.vy = 0;
    if (!game.glides?.length) game.P.moving = false;
    drift(dt);
    if (game.shake > 0) game.shake -= dt;
    if (!game.fadeDir) beatTick(dt);
    clampCam(false, dt);
    return;
  }
  if (game.P.hold) {
    game.P.hold.t -= dt;
    if (game.P.hold.t <= 0) game.P.hold = null;
  }
  hintTick(dt);
  if (game.grief > 0) game.grief -= dt;
  blessTick(dt);
  giftTick(dt);
  if (game.tut) tutTick(dt);
  if (game.arms) armsTick(dt);
  questWatch(dt);
  poisonTick(dt);
  clubTick(dt);
  secretsTick(dt, game.P.moving || game.P.atk || game.P.roll > 0);
  // input
  const [kx, ky] = keyAxis();
  let ix = kx || jv.x,
    iy = ky || jv.y;
  const il = Math.hypot(ix, iy);
  if (il > 1) {
    ix /= il;
    iy /= il;
  }
  if (game.run?.R.drive) {
    // Fahrzeug oder Schwerelosigkeit: Die Szene bewegt Lio selbst (game/run.js)
    if (!game.run.over) game.run.R.drive(game.run, dt, ix, iy, inp);
    inp.ap = inp.bp = inp.rp = inp.lp = inp.sp = inp.cp = inp.hp = inp.pick = 0;
    runTick(dt);
    barkTick(dt);
    if (game.banner?.life >= 2.6) game.banner.life -= dt;
    game.P.inv = Math.max(0, game.P.inv - dt);
    drift(dt);
    if (game.shake > 0) game.shake -= dt;
    clampCam(false, dt);
    return;
  }
  if (game.sail) {
    // Auf See: Lio steht am Ruder, A und B blasen ins Horn (game/voyage.js)
    sailTick(dt, ix, iy, inp.ap || inp.bp);
    inp.ap = inp.bp = inp.rp = inp.lp = inp.sp = inp.cp = inp.hp = inp.pick = 0;
    barkTick(dt);
    ambientTick(dt);
    if (game.banner?.life >= 2.6) game.banner.life -= dt; // Ortsname gleich beim Ablegen
    drift(dt);
    if (game.shake > 0) game.shake -= dt;
    clampCam(false, dt);
    return;
  }
  if (game.hs > 0) {
    game.hs -= dt;
    inp.bp = inp.lp = inp.sp = inp.cp = inp.pick = 0;
    return;
  }
  game.P.cT = Math.max(0, game.P.cT - dt);
  game.P.rcd = Math.max(0, game.P.rcd - dt);
  if (game.P.carry) inp.rp = 0;
  if (hookPulling()) {
    inp.ap = inp.bp = inp.rp = 0;
    game.P.charge = 0;
  }
  if (inp.rp) {
    inp.rp = 0;
    if (game.P.roll <= 0 && game.P.rcd <= 0 && game.P.kt <= 0) startRoll(ix, iy);
  }
  if (inp.ap) {
    inp.ap = 0;
    if (game.P.roll > 0) {
      game.P.queue = true;
    } else if (game.P.atk > 0 || game.P.spin > 0) attack(ix, iy);
    else if (!interact()) attack(ix, iy);
  }
  if (
    inp.ah &&
    game.S.items.sword &&
    !game.P.carry &&
    !game.P.atk &&
    !game.P.spin &&
    game.P.roll <= 0 &&
    !game.P.queue
  ) {
    const was = game.P.charge;
    game.P.charge += dt;
    if (was < stat.spinCharge() && game.P.charge >= stat.spinCharge()) {
      tone(600, 0.1, 'triangle', 0.05);
      burst(
        game.P.x + Math.cos(game.P.ang) * 12,
        game.P.y + Math.sin(game.P.ang) * 12 - 2,
        '#ffe9a8',
        8,
        50,
        0.3,
      );
    }
  } else if (!inp.ah && game.P.charge > 0) {
    if (game.P.charge >= stat.spinCharge() && !game.P.atk && game.P.roll <= 0) spinAttack();
    game.P.charge = 0;
  }
  if (inp.bp) {
    inp.bp = 0;
    if (!game.P.atk && !game.P.spin && game.P.roll <= 0) useItem(ix, iy);
  }
  if (inp.sp) {
    inp.sp = 0;
    openWheel();
    return;
  }
  if (inp.cp) {
    inp.cp = 0;
    swapItem();
  }
  if (inp.hp) {
    inp.hp = 0;
    drinkPotion();
  }
  if (inp.lp) {
    inp.lp = 0;
    if (!game.P.carry) castSkill();
  }
  actionButtons();
  lightTick(dt);
  regenTick(dt);
  if (inp.pick) {
    pickNth(inp.pick);
    inp.pick = 0;
  }
  if (game.P.tr > 0) {
    game.P.tr -= dt;
  }
  // player move
  game.P.moving = false;
  toolsTick(dt);
  if (hookPulling()) {
    game.P.moving = true;
  } else if (game.P.roll > 0) {
    game.P.roll -= dt;
    move(game.P, game.P.rx * dt, 0);
    move(game.P, 0, game.P.ry * dt);
    game.P.moving = true;
    if (Math.random() < 0.7)
      game.parts.push({
        x: game.P.x,
        y: game.P.y,
        vx: 0,
        vy: 0,
        life: 0.18,
        ml: 0.18,
        col: 'ghost',
        sz: 1,
        d: game.P.dir,
      });
    if (Math.random() < 0.5)
      game.parts.push({
        x: game.P.x,
        y: game.P.y + 6,
        vx: -game.P.rx * 0.1,
        vy: -8,
        life: 0.35,
        ml: 0.35,
        col: 'rgba(230,220,190,.6)',
        sz: 2.2,
      });
    if (game.P.roll <= 0) {
      game.P.vx = game.P.rx * 0.3;
      game.P.vy = game.P.ry * 0.3;
      if (game.P.queue) {
        game.P.queue = false;
        attack(ix, iy);
      }
    }
  } else if (game.P.kt > 0) {
    game.P.kt -= dt;
    move(game.P, game.P.kx * dt, 0);
    move(game.P, 0, game.P.ky * dt);
    game.P.vx = game.P.vy = 0;
  } else {
    const mv = (Math.abs(ix) > 0.12 || Math.abs(iy) > 0.12) && !game.fadeDir,
      sp =
        SPD *
        (1 + gear().spd / 100) *
        (game.P.swim ? 0.75 : 1) *
        (game.P.atk > 0 || game.P.spin > 0 ? 0.3 : game.P.charge > 0.12 ? 0.55 : 1);
    // Auf Eis reagiert der Held träge und rutscht nach.
    const ice = tileAt(game.P.x, game.P.y + 4) === ICE;
    const k = Math.min(1, dt * (ice ? (mv ? 5 : 1.5) : mv ? 42 : 34));
    game.P.vx += ((mv ? ix * sp : 0) - game.P.vx) * k;
    game.P.vy += ((mv ? iy * sp : 0) - game.P.vy) * k;
    let mx = game.P.vx,
      my = game.P.vy;
    if (game.P.lt > 0) {
      game.P.lt -= dt;
      mx = game.P.lx;
      my = game.P.ly;
    }
    move(game.P, mx * dt, 0);
    move(game.P, 0, my * dt);
    game.P.moving = Math.hypot(game.P.vx, game.P.vy) > 14;
    pushTick(dt, ix, iy);
    if (mv && !game.P.atk && !game.P.spin && game.P.charge < 0.12) {
      game.P.ang = Math.atan2(iy, ix);
      game.P.dir = dirOf(game.P.ang);
    }
  }
  // Schritt-Staub: bei jedem zweiten Schritt ein kleines Wölkchen hinter den Füßen
  const stepBefore = Math.floor(game.P.anim * 7);
  game.P.anim += dt;
  if (
    game.P.moving &&
    !game.P.swim &&
    stepBefore !== Math.floor(game.P.anim * 7) &&
    stepBefore % 2
  ) {
    game.parts.push({
      x: game.P.x - Math.cos(game.P.ang) * 3,
      y: game.P.y + 7,
      vx: -Math.cos(game.P.ang) * 8,
      vy: -6,
      life: 0.35,
      ml: 0.35,
      col: 'rgba(230,220,190,.7)',
      sz: 1.6,
    });
  }
  game.P.inv = Math.max(0, game.P.inv - dt);
  game.P.swim = tileAt(game.P.x, game.P.y + 3) === WA;
  if (game.P.swim && game.P.moving && Math.random() < 0.2)
    game.parts.push({
      x: game.P.x + (Math.random() - 0.5) * 10,
      y: game.P.y + 5,
      vx: 0,
      vy: -5,
      life: 0.5,
      ml: 0.5,
      col: 'rgba(220,245,255,.8)',
      sz: 1.5,
    });
  if (game.P.moving && !game.P.swim && Math.random() < 0.08)
    game.parts.push({
      x: game.P.x,
      y: game.P.y + 6,
      vx: (Math.random() - 0.5) * 10,
      vy: -6,
      life: 0.4,
      ml: 0.4,
      col: game.world.ow ? 'rgba(230,220,180,.6)' : 'rgba(200,200,200,.4)',
      sz: 1.6,
    });
  // sword
  if (game.P.atk > 0 || game.P.spin > 0) {
    let ang, reach;
    const swing = !(game.P.spin > 0);
    if (!swing) {
      game.P.spin -= dt;
      const pr = 1 - Math.max(0, game.P.spin) / 0.36;
      ang = game.P.ang + pr * Math.PI * 2.25;
      reach = 19 * stat.swordReach();
    } else {
      game.P.atk -= dt;
      const x = 1 - Math.max(0, game.P.atk) / game.P.atkDur,
        pr = 1 - (1 - x) ** 3;
      ang = game.P.a0 + (game.P.a1 - game.P.a0) * pr;
      reach = game.P.reach * (game.P.combo === 2 ? 0.55 + 0.45 * Math.min(1, x * 2.2) : 1);
    }
    game.P.sang = ang;
    game.P.sreach = reach;
    game.P.trail.push({ a: ang, r: reach });
    if (game.P.trail.length > (game.P.spin > 0 ? 12 : 8)) game.P.trail.shift();
    const pts = [0.35, 0.7, 1].map((f) => [
      game.P.x + Math.cos(ang) * reach * f,
      game.P.y - 2 + Math.sin(ang) * reach * f,
    ]);
    for (const e of game.ents) {
      if (e.hp <= 0 || game.P.hitSet.has(e)) continue;
      if (
        pts.some(([a, b]) => Math.hypot(e.x - a, e.y - b) < e.r + 4.5) &&
        !wallBetween(game.P.x, game.P.y - 2, e.x, e.y, e.fly)
      ) {
        game.P.hitSet.add(e);
        hitEnemy(e, game.P.dmg, game.P.x, game.P.y, 'sword', game.P.kb);
      }
    }
    for (const [a, b] of pts.slice(1)) {
      const tx = Math.floor(a / TS),
        ty = Math.floor(b / TS);
      cutAt(tx, ty);
      hitCrystal(tx, ty);
    }
    if (game.P.spin < 0) game.P.spin = 0;
    if (game.P.atk <= 0 && game.P.spin <= 0) {
      game.P.atk = 0;
      game.P.spin = 0;
      // auch wenn der Hieb genau auf 0 endet, geht die Kombo weiter
      if (swing) {
        game.P.cT = game.P.combo === 2 ? 0 : 0.3;
        if (game.P.queue) {
          game.P.queue = false;
          attack(ix, iy);
        }
      }
    }
  } else if (game.P.trail.length) {
    game.P.trail.shift();
  }
  // triggers
  const pt = tileAt(game.P.x, game.P.y);
  if (!game.fadeDir && (pt === EN || pt === CV) && game.world.ow) {
    const tx = Math.floor(game.P.x / TS),
      ty = Math.floor(game.P.y / TS),
      en = game.over.ent.find((e) => e.x === tx && e.y === ty);
    if (en) {
      if (en.d === 'ash' && !game.S.flags.gate) return;
      const seal = SEALED[en.d];
      if (seal && !fieldDone(seal[0]) && !game.S.done[en.d]) {
        game.P.y += TS * 0.7;
        if (!dlg) say(['|' + seal[1]]);
        return;
      }
      if (en.d === 'nebel' && !game.S.flags.sea_varga) {
        // Admiralin Varga versperrt die Grotte, bis Lio mit ihr gesprochen hat
        game.P.y += TS * 0.7;
        if (!dlg) talkVarga();
        return;
      }
      if (en.d === 'tv' && !game.S.flags.ci_offer && !game.S.done.tv) {
        // Morrhans Angebot (Story S2), einmal vor dem Turm
        game.P.y += TS * 0.7;
        if (!dlg) morrhanOffer();
        return;
      }
      game.lastDun = en;
      game.S.pos = { x: en.x + 0.5, y: en.y + 1.6 };
      store();
      transition(() => {
        const w = genDungeonFull(en.d);
        enterWorld(w, w.start.x, w.start.y, 1);
      });
    }
  }
  // gegen eine Haustür laufen: hineingehen
  game.doorCd = Math.max(0, (game.doorCd || 0) - dt);
  if (
    !game.fadeDir &&
    !dlg &&
    !game.flee &&
    !game.evening &&
    game.world.ow &&
    iy < -0.5 &&
    !game.doorCd
  ) {
    const tx = Math.floor(game.P.x / TS),
      ty = Math.floor((game.P.y - 9) / TS);
    const door =
      game.world.rooms?.[tx + ',' + ty] ||
      (game.world.id === 'over' && game.world.t[ty * game.world.w + tx] === DOOR);
    if (door && Math.abs(game.P.x - (tx + 0.5) * TS) < 7) {
      game.doorCd = 1.5;
      enterHouse(tx, ty);
    }
  }
  if (!game.fadeDir && pt === EX && !game.world.ow) {
    exitDungeon();
  }
  // Zeitstrudel: beim Hineinlaufen (nicht, solange man nach der Ankunft darin steht)
  if (game.world.ow) {
    if (pt === VOR && !game.vortexIn && !game.fadeDir && !dlg) {
      game.vortexIn = true;
      useVortex();
    } else if (pt !== VOR) game.vortexIn = false;
  }
  if (!game.world.ow) updRoom(false);
  else {
    const vk = Math.floor(game.P.x / TS / 8) + ',' + Math.floor(game.P.y / TS / 8);
    game.S.visited[visKey(game.world) + vk] = 1;
    if (game.world.song) playSong(game.world.song);
    else
      playSong(
        game.P.y > 48 * TS && game.P.y < 76 * TS && game.P.x < 62 * TS && game.P.x > 26 * TS
          ? 'vil'
          : 'over',
      );
  }
  // enemies
  for (const e of game.ents) {
    if (e.hp <= 0) {
      e.dead -= dt;
      continue;
    }
    unstick(e);
    updEnemy(e, dt);
    windCue(e);
  }
  game.ents = game.ents.filter((e) => e.hp > 0 || e.dead > 0);
  updCompanion(dt);
  if (game.S.comp) careTick(dt);
  roomTick();
  arenaTick(dt);
  shadeTick();
  feastTick();
  morrhanTick();
  meetWatch();
  vistaTick();
  novaTick();
  sinkTick(dt);
  boatsTick(dt);
  tideTick(dt);
  duelTick();
  hallTick(dt);
  runTick(dt);
  runGates();
  meetTick(dt);
  nightTick(dt);
  flightTick(dt);
  ambientTick(dt);
  barkTick(dt);
  // shots
  for (const s of game.shots) {
    if (s.warn > 0) {
      // Bodengefahr in der Warnphase: harmlos, ggf. dem Helden folgend
      s.warn -= dt;
      if (s.follow && s.warn > 0.45) {
        s.x += (game.P.x - s.x) * Math.min(1, dt * 4);
        s.y += (game.P.y - s.y) * Math.min(1, dt * 4);
      }
      if (s.warn <= 0) strike(s);
      continue;
    }
    s.life -= dt;
    if (s.tick) {
      s.tick(s, dt);
      continue;
    }
    if (s.lob) {
      s.t += dt;
      const f = Math.min(1, s.t / s.lob);
      s.x = s.sx + (s.tx - s.sx) * f;
      s.y = s.sy + (s.ty - s.sy) * f;
      if (f >= 1) {
        s.lob = 0;
        s.k = 'puddle';
        s.area = 11;
        s.life = 4.5;
        s.age = 0;
        burst(s.x, s.y, '#8ab050', 8, 50, 0.4);
        tone(140, 0.12, 'sine', 0.05, 80);
      }
      continue;
    }
    if (s.area) {
      s.age = (s.age || 0) + dt;
      const dx = Math.abs(game.P.x - s.x),
        dy = Math.abs(game.P.y - (s.y - 2));
      const in_ = s.rect ? dx < s.rect[0] && dy < s.rect[1] : Math.hypot(dx, dy) < s.area;
      if (in_) hurtPlayer(s.dmg, s.x, s.y);
      continue;
    }
    const nx = s.x + s.vx * dt,
      ny = s.y + s.vy * dt;
    const t = tileAt(nx, ny);
    if (s.pl && s.k !== 'blade' && t === EY) {
      const tx = Math.floor(nx / TS),
        ty = Math.floor(ny / TS);
      // #112: Vor der Nacht der Leere bleiben die Augen am Aschentor blind (Lio soll erst zu Aldren)
      if (game.world.id === 'over' && !game.S.flags.c0_night) {
        s.life = 0;
        burst(nx, ny, '#8a8a94', 10, 40);
        say([
          '|Der Pfeil prallt ab. Das steinerne Auge bleibt blind. Als würde es auf etwas warten.',
        ]);
        continue;
      }
      setTile(game.world, tx, ty, EYD, true);
      s.life = 0;
      burst(nx, ny, '#3fbf5a', 14, 60);
      if (game.world.id === 'over') {
        if (tx < 50) game.S.flags.eyeL = 1;
        else game.S.flags.eyeR = 1;
        sfx.secret();
        if (game.S.flags.eyeL && game.S.flags.eyeR) {
          if (!checkGate())
            say(['|Beide Augen leuchten grün … doch das Siegel hält. Es fehlen noch Flammen.']);
          else say(['|Mit einem Grollen öffnet sich das Aschentor!']);
        }
      } else if (game.room) openEyeDoors(game.room.k);
      else sfx.secret();
      store();
      continue;
    }
    if (s.pl && s.k !== 'blade' && hitCrystal(Math.floor(nx / TS), Math.floor(ny / TS))) {
      s.life = 0;
      continue;
    }
    if (SOLID.has(t) && !HOOK_OVER.has(t)) {
      s.life = 0;
      burst(s.x, s.y, s.pl ? '#e8d0a0' : '#9ad', 4, 40);
      if (s.k === 'thrown') shatter(s);
      continue;
    }
    s.x = nx;
    s.y = ny;
    if (s.pl) {
      for (const e of game.ents) {
        if (e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) < e.r + 3 && !(s.hits && s.hits.has(e))) {
          hitEnemy(
            e,
            s.dmg,
            s.x - s.vx,
            s.y - s.vy,
            s.k === 'thrown' ? 'rock' : s.k === 'blade' ? 'sword' : 'arrow',
          );
          if (s.k === 'blade') {
            s.hits.add(e);
            continue;
          }
          // Durchschlag (#93): Pfeile fliegen durch weitere Gegner
          if (s.k === 'arrow' && (s.hits ||= new Set()).size < rank('pierce') && !e.boss) {
            s.hits.add(e);
            continue;
          }
          s.life = 0;
          break;
        }
      }
      if (s.k === 'thrown' && s.life <= 0) shatter(s);
    } else if (Math.hypot(game.P.x - s.x, game.P.y - s.y) < 7) {
      hurtPlayer(s.dmg, s.x - s.vx * 0.1, s.y - s.vy * 0.1, s.poison || 0);
      s.life = 0;
    }
    if (s.k === 'orb' && Math.random() < 0.5)
      game.parts.push({
        x: s.x,
        y: s.y,
        vx: 0,
        vy: 0,
        life: 0.25,
        ml: 0.25,
        col: s.col || '#7fe0ff',
        sz: 2,
      });
  }
  game.shots = game.shots.filter((s) => s.life > 0);
  // bombs
  for (const b of game.bombsA) {
    b.t -= dt;
    if (Math.random() < 0.5)
      game.parts.push({
        x: b.x + 3,
        y: b.y - 8,
        vx: (Math.random() - 0.5) * 20,
        vy: -20,
        life: 0.3,
        ml: 0.3,
        col: '#ffd24a',
        sz: 1.5,
      });
    if (b.t <= 0) explode(b);
  }
  game.bombsA = game.bombsA.filter((b) => b.t > 0);
  // pickups
  const bossLootLeft = game.pick.some((q) => q.boss && !q.got);
  for (const p of game.pick) {
    p.t += dt;
    const d = Math.hypot(game.P.x - p.x, game.P.y - p.y);
    // Der Hauptpreis bringt Lio hinaus – vorher die übrige Beute einsammeln
    p.wait = !!p.main && bossLootLeft;
    if (p.wait) {
      if (d < 16 && game.tm - (p.said || -9) > 3) {
        p.said = game.tm;
        floatTxt(p.x, p.y - 16, 'Erst die übrige Beute!', '#ffe9a8');
      }
      continue;
    }
    if (d < stat.magnet() && p.t > 0.3) {
      p.x += (game.P.x - p.x) * dt * 6;
      p.y += (game.P.y - p.y) * dt * 6;
    }
    if (d < 9 && p.t > 0.3) {
      p.got = 1;
      if (p.k === 'spark') {
        game.S.sparks += p.v;
        sfx.pick();
      } else if (p.k === 'heart') {
        heal(stat.heartHeal());
        sfx.heart();
      } else if (p.k === 'bomb') {
        game.S.bombs = Math.min(stat.maxBombs(), game.S.bombs + 3);
        sfx.pick();
      } else if (p.k === 'arrow') {
        game.S.arrows = Math.min(stat.maxArrows(), game.S.arrows + 5);
        sfx.pick();
      } else if (p.k === 'loot') {
        const r = takeLoot(p.it);
        floatTxt(
          p.x,
          p.y - 12,
          { eq: p.it.n + ' ▲', alt: p.it.n + ' → Ersatz', relic: p.it.n + ' → Andenken' }[
            r.where
          ] || `+${r.v.sparks} Funken`,
          RARITY[p.it.r].col,
        );
        sfx.pick();
      } else if (p.k === 'potion') {
        if (game.S.pots >= potMax()) {
          p.got = 0;
          p.t = 0.31;
          continue;
        }
        game.S.pots++;
        floatTxt(p.x, p.y - 12, 'Heiltrank', '#ff8a9a');
        sfx.pick();
      } else if (p.k === 'hc') {
        game.S.flags['hc_' + game.world.id] = true;
        giveItem('heart');
      } else if (p.k === 'ore' || p.k === 'shard' || p.k === 'hp') {
        giveItem(p.k);
      } else if (p.k === 'flame') {
        gotFlame();
      } else if (p.k === 'lens') {
        gotLens();
      }
    }
    if (p.t > 14 && !KEEP_PICKS.has(p.k)) p.got = 1;
  }
  game.pick = game.pick.filter((p) => !p.got);
  // particles
  drift(dt);
  // ambient
  if (game.world.ow) {
    if (Math.random() < 0.07) {
      const x = game.cam.x + Math.random() * VW,
        y = game.cam.y + Math.random() * VH,
        t = tileAt(x, y);
      if (t === TR && Math.random() < 0.35)
        game.parts.push({
          x,
          y: y - 20,
          vx: 8 + Math.random() * 6,
          vy: 12,
          life: 2.5,
          ml: 2.5,
          col: 'leaf',
          sz: Math.random(),
        });
      else if (t === DG || t === TR)
        game.parts.push({
          x,
          y,
          vx: Math.random() * 8 - 4,
          vy: Math.random() * 8 - 4,
          life: 2,
          ml: 2,
          col: '#fff59a',
          sz: 1.2,
          glow: 1,
        });
      else if (t === SA && Math.random() < 0.4)
        game.parts.push({
          x,
          y,
          vx: 30,
          vy: -3,
          life: 1.5,
          ml: 1.5,
          col: 'rgba(240,220,160,.6)',
          sz: 1.4,
        });
      else if (t === AS)
        game.parts.push({ x, y, vx: 2, vy: -12, life: 2, ml: 2, col: '#ff8a5a', sz: 1.2, glow: 1 });
    }
  } else if (Math.random() < 0.15 && game.room) {
    game.parts.push({
      x: game.room.x * RW * TS + TS + Math.random() * (RW - 2) * TS,
      y: game.room.y * RH * TS + TS + Math.random() * (RH - 2) * TS,
      vx: 0,
      vy: -4,
      life: 2.5,
      ml: 2.5,
      col: game.world.pal.ac,
      sz: 1,
      glow: 1,
    });
  }
  if (game.shake > 0) game.shake -= dt;
  if (game.tipsy > 0) game.tipsy -= dt;
  if (game.banner?.life >= 2.6) game.banner.life -= dt; // neu: beginnt erst, wenn gespielt wird
  clampCam(false, dt);
}
