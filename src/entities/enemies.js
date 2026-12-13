/** Gegner: Werte (ED), Erzeugung und Verhalten (KI) inklusive Bosse. */
import { sfx } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, hurtPlayer } from './combat.js';
import { move } from './physics.js';
import { VW } from '../render/view.js';

export const ED = {
  slime: { hp: 2, sp: 26, dmg: 1, r: 6 },
  bat: { hp: 1, sp: 55, dmg: 1, r: 5, fly: 1 },
  knight: { hp: 4, sp: 42, dmg: 2, r: 6 },
  archer: { hp: 3, sp: 32, dmg: 1, r: 6 },
  scorp: { hp: 3, sp: 40, dmg: 2, r: 6 },
  golem: { hp: 16, sp: 30, dmg: 2, r: 13, boss: 1, name: 'Moosgolem' },
  wyrm: { hp: 16, sp: 70, dmg: 2, r: 12, boss: 1, name: 'Sandwurm Ruhn' },
  hydra: { hp: 20, sp: 30, dmg: 2, r: 14, boss: 1, name: 'Gezeitenhydra' },
  dimmer: { hp: 26, sp: 0, dmg: 2, r: 11, boss: 1, fly: 1, name: 'Der Verlöscher' },
  // Kapitel 2
  wisp: { hp: 2, sp: 28, dmg: 1, r: 6, fly: 1 },
  warden: { hp: 14, sp: 34, dmg: 2, r: 9, scale: 1.5, name: 'Rostritter', reg: 'ruin' },
  frostgolem: { hp: 22, sp: 34, dmg: 2, r: 13, boss: 1, ai: 'golem', name: 'Frostkoloss' },
  moorhydra: { hp: 24, sp: 30, dmg: 2, r: 14, boss: 1, ai: 'hydra', name: 'Moorhydra' },
  rustking: {
    hp: 28,
    sp: 38,
    dmg: 2,
    r: 14,
    boss: 1,
    ai: 'warden',
    scale: 2.1,
    name: 'Rostkönig',
    reg: 'ruin',
  },
  stormwyrm: { hp: 22, sp: 85, dmg: 2, r: 12, boss: 1, ai: 'wyrm', name: 'Sturmwurm Vael' },
};

export function mkEnemy(t, x, y) {
  const d = ED[t];
  return {
    t,
    ai: d.ai || t,
    scale: d.scale,
    reg: d.reg,
    x,
    y,
    w: d.r * 2 - 2,
    h: d.r * 2 - 2,
    hp: d.hp,
    max: d.hp,
    sp: d.sp,
    dmg: d.dmg,
    r: d.r,
    fly: d.fly,
    boss: d.boss,
    st: 'idle',
    tt: Math.random() * 2,
    vx: 0,
    vy: 0,
    kx: 0,
    ky: 0,
    kt: 0,
    fl: 0,
    dir: Math.random() * 6.28,
    anim: Math.random() * 5,
    cool: 1 + Math.random() * 2,
    inv: 0,
    sx: x,
    sy: y,
  };
}

export function updEnemy(e, dt) {
  e.anim += dt;
  e.inv = Math.max(0, e.inv - dt);
  e.fl = Math.max(0, e.fl - dt);
  e.sq = Math.max(0, (e.sq || 0) - dt * 5);
  if (game.world.id === 'over' && Math.hypot(e.x - game.P.x, e.y - game.P.y) > VW) return;
  if (e.stun > 0) {
    e.stun -= dt;
    if (e.kt > 0) {
      e.kt -= dt;
      move(e, e.kx * dt, 0);
      move(e, 0, e.ky * dt);
    }
    return;
  }
  if (e.kt > 0) {
    e.kt -= dt;
    move(e, e.kx * dt, 0);
    move(e, 0, e.ky * dt);
    return;
  }
  const dx = game.P.x - e.x,
    dy = game.P.y - e.y,
    dist = Math.hypot(dx, dy),
    ang = Math.atan2(dy, dx);
  e.tt -= dt;
  if (dist < e.r + 5 && !(e.ai === 'wyrm' && e.st === 'under') && e.kt <= 0)
    hurtPlayer(e.dmg, e.x, e.y);
  switch (e.ai) {
    case 'slime': {
      if (e.tt <= 0) {
        e.tt = 0.8 + Math.random() * 1.2;
        e.dir = dist < 90 && Math.random() < 0.6 ? ang : Math.random() * 6.28;
        e.hop = 0.45;
      }
      if (e.hop > 0) {
        e.hop -= dt;
        move(e, Math.cos(e.dir) * e.sp * 1.8 * dt, Math.sin(e.dir) * e.sp * 1.8 * dt);
      }
      break;
    }
    case 'bat': {
      if (dist < 110) {
        e.dir += Math.sin(e.anim * 3) * dt * 2;
        const a = ang + Math.sin(e.anim * 4) * 0.8;
        move(e, Math.cos(a) * e.sp * dt, Math.sin(a) * e.sp * dt);
      } else {
        if (e.tt <= 0) {
          e.tt = 1 + Math.random();
          e.dir = Math.random() * 6.28;
        }
        move(e, Math.cos(e.dir) * 20 * dt, Math.sin(e.dir) * 20 * dt);
      }
      break;
    }
    case 'knight': {
      e.cool -= dt;
      if (e.st === 'wind') {
        if (e.tt <= 0) {
          e.st = 'lunge';
          e.tt = 0.28;
          e.dir = e.la;
        }
        break;
      }
      if (e.st === 'lunge') {
        const r = move(e, Math.cos(e.dir) * 165 * dt, Math.sin(e.dir) * 165 * dt);
        if (e.tt <= 0 || r.hitX || r.hitY) {
          e.st = 'idle';
          e.tt = 0.7;
          e.cool = 1.2;
        }
        break;
      }
      if (dist < 46 && e.cool <= 0) {
        e.st = 'wind';
        e.tt = 0.4;
        e.la = ang;
        break;
      }
      if (dist < 120) {
        move(e, Math.cos(ang) * e.sp * dt, 0);
        move(e, 0, Math.sin(ang) * e.sp * dt);
      } else {
        if (e.tt <= 0) {
          e.tt = 1.5 + Math.random() * 2;
          e.dir = [0, 1.57, 3.14, 4.71][Math.floor(Math.random() * 4)];
        }
        const r = move(e, Math.cos(e.dir) * 22 * dt, Math.sin(e.dir) * 22 * dt);
        if (r.hitX || r.hitY) e.tt = 0;
      }
      break;
    }
    case 'scorp': {
      if (e.st === 'dash') {
        const r = move(e, Math.cos(e.dir) * 150 * dt, Math.sin(e.dir) * 150 * dt);
        if (e.tt <= 0 || r.hitX || r.hitY) {
          e.st = 'idle';
          e.tt = 1 + Math.random();
        }
      } else {
        if (e.st === 'wind') {
          if (e.tt <= 0) {
            e.st = 'dash';
            e.tt = 0.45;
          }
          break;
        }
        if (e.tt <= 0) {
          if (dist < 110) {
            e.st = 'wind';
            e.dir = ang;
            e.tt = 0.3;
          } else {
            e.dir = Math.random() * 6.28;
            e.tt = 1;
          }
        }
        move(e, Math.cos(e.dir) * 15 * dt, Math.sin(e.dir) * 15 * dt);
      }
      break;
    }
    case 'archer': {
      e.cool -= dt;
      if (dist < 70) move(e, -Math.cos(ang) * e.sp * dt, -Math.sin(ang) * e.sp * dt);
      else if (dist > 130)
        move(e, Math.cos(ang) * e.sp * 0.6 * dt, Math.sin(ang) * e.sp * 0.6 * dt);
      else {
        if (e.tt <= 0) {
          e.tt = 1;
          e.dir = ang + 1.57 * (Math.random() < 0.5 ? 1 : -1);
        }
        move(e, Math.cos(e.dir) * 18 * dt, Math.sin(e.dir) * 18 * dt);
      }
      if (e.cool <= 0 && dist < 170) {
        e.cool = 2 + Math.random();
        const a =
            Math.abs(dx) > Math.abs(dy)
              ? dx < 0
                ? Math.PI
                : 0
              : dy < 0
                ? -Math.PI / 2
                : Math.PI / 2,
          aa = dist < 120 ? ang : a;
        game.shots.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(aa) * 140,
          vy: Math.sin(aa) * 140,
          k: 'earrow',
          life: 2,
          dmg: 1,
        });
        sfx.bow();
      }
      break;
    }
    case 'golem': {
      if (e.st === 'walk') {
        move(e, Math.cos(ang) * e.sp * dt, Math.sin(ang) * e.sp * dt);
        if (e.tt <= 0) {
          e.st = 'wind';
          e.tt = 0.7;
          e.dir = ang;
        }
      } else if (e.st === 'wind') {
        if (e.tt <= 0) {
          e.st = 'charge';
          e.tt = 1.6;
        }
      } else if (e.st === 'charge') {
        const r = move(e, Math.cos(e.dir) * 170 * dt, Math.sin(e.dir) * 170 * dt);
        if (Math.random() < 0.5) burst(e.x, e.y + 10, '#8a7a5a', 1, 30, 0.4);
        if (r.hitX || r.hitY || e.tt <= 0) {
          e.st = 'stun';
          e.tt = 1.2;
          game.shake = 0.3;
          sfx.door();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * 6.28;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 90,
              vy: Math.sin(a) * 90,
              k: 'rock',
              life: 1.2,
              dmg: 1,
            });
          }
        }
      } else if (e.st === 'stun') {
        if (e.tt <= 0) {
          e.st = 'walk';
          e.tt = 2 + Math.random();
        }
      }
      if (e.hp <= 8 && !e.split) {
        e.split = 1;
        game.ents.push(mkEnemy('slime', e.x - 20, e.y), mkEnemy('slime', e.x + 20, e.y));
      }
      break;
    }
    case 'wyrm': {
      if (e.st === 'walk' || e.st === 'idle') {
        e.st = 'under';
        e.tt = 2;
      }
      if (e.st === 'under') {
        move(e, Math.cos(ang) * e.sp * dt, Math.sin(ang) * e.sp * dt);
        if (Math.random() < 0.6)
          game.parts.push({
            x: e.x + (Math.random() - 0.5) * 20,
            y: e.y + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 40,
            vy: -30,
            life: 0.4,
            ml: 0.4,
            col: '#e1bf80',
            sz: 2,
            gr: 120,
          });
        if (e.tt <= 0) {
          e.st = 'rise';
          e.tt = 0.5;
        }
      } else if (e.st === 'rise') {
        if (e.tt <= 0) {
          e.st = 'up';
          e.tt = 2.2;
          game.shake = 0.3;
          sfx.door();
          const n = e.hp < 8 ? 12 : 8;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.28;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 100,
              vy: Math.sin(a) * 100,
              k: 'rock',
              life: 1.6,
              dmg: 1,
            });
          }
        }
      } else if (e.st === 'up') {
        if (e.tt <= 0) {
          e.st = 'under';
          e.tt = 1.8 + Math.random();
        }
      }
      break;
    }
    case 'hydra': {
      const ox = game.room.x * RW * TS + (RW * TS) / 2;
      e.x = ox + Math.sin(e.anim * 0.6) * 60;
      e.y = game.room.y * RH * TS + 3 * TS;
      e.cool -= dt;
      if (e.cool <= 0) {
        e.cool = e.hp < 10 ? 0.9 : 1.3;
        e.shotN = (e.shotN || 0) + 1;
        const head = [-14, 0, 14][e.shotN % 3];
        if (e.shotN % 4 === 0) {
          for (let i = -2; i <= 2; i++) {
            const a = ang + i * 0.28;
            game.shots.push({
              x: e.x + head,
              y: e.y,
              vx: Math.cos(a) * 95,
              vy: Math.sin(a) * 95,
              k: 'orb',
              life: 3,
              dmg: 1,
              col: '#7fe0ff',
            });
          }
        } else {
          const a = Math.atan2(game.P.y - e.y, game.P.x - e.x - head);
          game.shots.push({
            x: e.x + head,
            y: e.y,
            vx: Math.cos(a) * 125,
            vy: Math.sin(a) * 125,
            k: 'orb',
            life: 3,
            dmg: 1,
            col: '#7fe0ff',
          });
        }
        sfx.bow();
      }
      break;
    }
    case 'wisp': {
      e.cool -= dt;
      const a = ang + Math.sin(e.anim * 1.7) * 1.2;
      const want = dist > 70 ? 1 : dist < 45 ? -1 : 0.2;
      move(e, Math.cos(a) * e.sp * want * dt, Math.sin(a) * e.sp * want * dt);
      if (e.cool <= 0 && dist < 130) {
        e.cool = 2.4 + Math.random();
        game.shots.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 80,
          vy: Math.sin(ang) * 80,
          k: 'orb',
          life: 2.5,
          dmg: 1,
          col: '#7fe0d0',
        });
        sfx.bow();
      }
      break;
    }
    case 'warden': {
      // Gepanzerter Ritter: schwerer Ausfallschritt mit Schockwelle
      e.cool -= dt;
      if (e.st === 'wind') {
        if (e.tt <= 0) {
          e.st = 'lunge';
          e.tt = 0.34;
          e.dir = e.la;
        }
        break;
      }
      if (e.st === 'lunge') {
        const r = move(e, Math.cos(e.dir) * 150 * dt, Math.sin(e.dir) * 150 * dt);
        if (e.tt <= 0 || r.hitX || r.hitY) {
          e.st = 'idle';
          e.tt = 0.9;
          e.cool = e.boss ? 1.1 : 1.6;
          game.shake = 0.2;
          sfx.door();
          const n = e.boss ? 10 : 6;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.28;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 85,
              vy: Math.sin(a) * 85,
              k: 'rock',
              life: 1,
              dmg: 1,
            });
          }
          if (e.boss && e.hp < e.max / 2 && game.ents.length < 4) {
            game.ents.push(mkEnemy('knight', e.x - 30, e.y), mkEnemy('knight', e.x + 30, e.y));
            burst(e.x, e.y, '#ffb24a', 20, 80);
          }
        }
        break;
      }
      if (dist < 70 && e.cool <= 0) {
        e.st = 'wind';
        e.tt = 0.55;
        e.la = ang;
        break;
      }
      move(e, Math.cos(ang) * e.sp * dt, 0);
      move(e, 0, Math.sin(ang) * e.sp * dt);
      break;
    }
    case 'dimmer': {
      const rx = game.room.x * RW * TS,
        ry = game.room.y * RH * TS;
      e.cool -= dt;
      if (e.st === 'shield' || e.st === 'walk' || e.st === 'idle') {
        e.st = 'shield';
        if (e.tt <= 0) {
          burst(e.x, e.y, '#8a6aff', 16, 90);
          e.x = rx + (3 + Math.random() * 9) * TS;
          e.y = ry + (2.5 + Math.random() * 4) * TS;
          if (Math.hypot(e.x - game.P.x, e.y - game.P.y) < 50) {
            e.x = rx + RW * TS - e.x + rx;
          }
          e.tt = e.hp < 13 ? 2 : 2.8;
          e.tele = (e.tele || 0) + 1;
          burst(e.x, e.y, '#8a6aff', 16, 90);
          const n = e.hp < 13 ? 7 : 3;
          for (let i = 0; i < n; i++) {
            const a = ang + (i - (n - 1) / 2) * 0.32;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 110,
              vy: Math.sin(a) * 110,
              k: 'orb',
              life: 3,
              dmg: 2,
              col: '#b06aff',
            });
          }
          if (e.hp < 13 && e.tele % 2 === 0 && game.ents.length < 5) {
            game.ents.push(mkEnemy('bat', e.x - 16, e.y), mkEnemy('bat', e.x + 16, e.y));
          }
          if (game.S.items.bow && game.S.arrows < 2 && !game.pick.some((p) => p.k === 'arrow'))
            game.pick.push({
              k: 'arrow',
              x: rx + (2 + Math.random() * 11) * TS,
              y: ry + 8 * TS,
              t: 0,
            });
        }
      } else if (e.st === 'open') {
        if (e.tt <= 0) {
          e.st = 'shield';
          e.shield = 1;
          e.tt = 0.5;
        }
      }
      break;
    }
  }
}
