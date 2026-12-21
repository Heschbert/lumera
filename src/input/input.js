/** Eingabe: Tastatur, Touch-Joystick und Bildschirmtasten. */
import { audio } from '../audio/audio.js';
import { game } from '../core/state.js';

export const inp = { x: 0, y: 0, a: 0, b: 0, ap: 0, bp: 0, sp: 0, cp: 0, pick: 0, mp: 0, lp: 0 };

const keys = {};

/** Tippt der Spieler gerade in ein Textfeld (z. B. „Fehler melden“)? Dann gehören die Tasten nicht dem Spiel. */
export const typing = (e) => {
  const t = e.target;
  return !!t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || !!t.isContentEditable);
};

addEventListener('keydown', (e) => {
  if (typing(e) || keys[e.code]) return;
  keys[e.code] = 1;
  audio();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') inp.rp = 1;
  if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'Enter') {
    inp.ap = 1;
    inp.ah = 1;
    if (e.code !== 'Enter') e.preventDefault();
  }
  if (e.code === 'KeyX' || e.code === 'KeyK') inp.bp = 1;
  if (e.code === 'KeyQ' || e.code === 'KeyL') inp.cp = 1;
  if (e.code === 'KeyH') inp.hp = 1;
  if (e.code === 'KeyF') inp.lp = 1;
  if (e.code === 'Tab') {
    inp.sp = 1;
    e.preventDefault();
  }
  const dg = /^Digit([1-9])$/.exec(e.code);
  if (dg) inp.pick = +dg[1];
  if (e.code === 'KeyM' || e.code === 'Escape') inp.mp = 1;
});

addEventListener('keyup', (e) => {
  keys[e.code] = 0;
  if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'Enter') inp.ah = 0;
});

export function keyAxis() {
  let x = 0,
    y = 0;
  if (keys.ArrowLeft || keys.KeyA) x--;
  if (keys.ArrowRight || keys.KeyD) x++;
  if (keys.ArrowUp || keys.KeyW) y--;
  if (keys.ArrowDown || keys.KeyS) y++;
  return [x, y];
}

const joyEl = document.getElementById('joy'),
  kb = document.getElementById('knobBase'),
  kn = document.getElementById('knob');

let joyId = null,
  jo = { x: 0, y: 0 };

export let jv = { x: 0, y: 0 };

joyEl.addEventListener('pointerdown', (e) => {
  audio();
  joyId = e.pointerId;
  jo = { x: e.clientX, y: e.clientY };
  kn.style.transform = 'none';
  kb.style.display = 'block';
  kb.style.left = jo.x - 60 + 'px';
  kb.style.top = jo.y - 60 + 'px';
  jv = { x: 0, y: 0 };
  joyEl.setPointerCapture(e.pointerId);
  e.preventDefault();
});

joyEl.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerId !== joyId) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    const ev = evs.length ? evs[evs.length - 1] : e;
    let dx = ev.clientX - jo.x,
      dy = ev.clientY - jo.y;
    let d = Math.hypot(dx, dy);
    const m = 34;
    if (d > m) {
      jo.x += dx - (dx * m) / d;
      jo.y += dy - (dy * m) / d;
      dx *= m / d;
      dy *= m / d;
      d = m;
      kb.style.left = jo.x - 60 + 'px';
      kb.style.top = jo.y - 60 + 'px';
    }
    kn.style.transform = `translate(${dx}px,${dy}px)`;
    if (d < 3.5) jv = { x: 0, y: 0 };
    else {
      const mag = Math.min(1, (d - 3.5) / (m * 0.62)),
        k = mag / d;
      jv = { x: dx * k, y: dy * k };
    }
  },
  { passive: false },
);

const joyEnd = (e) => {
  if (e.pointerId !== joyId) return;
  joyId = null;
  jv = { x: 0, y: 0 };
  kb.style.display = 'none';
  kn.style.transform = 'none';
};

joyEl.addEventListener('pointerup', joyEnd);

joyEl.addEventListener('pointercancel', joyEnd);

function btn(id, fn, up) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', (e) => {
    audio();
    el.classList.add('on');
    fn();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* Zeiger existiert nicht mehr – egal. */
    }
    e.preventDefault();
    e.stopPropagation();
  });
  const off = () => {
    el.classList.remove('on');
    up && up();
  };
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('pointerleave', off);
}

btn(
  'bA',
  () => {
    inp.ap = 1;
    inp.ah = 1;
  },
  () => (inp.ah = 0),
);

btn('bR', () => (inp.rp = 1));

btn('bB', () => (inp.bp = 1));

btn('bS', () => (inp.sp = 1));

btn('bM', () => (inp.mp = 1));

btn('bH', () => (inp.hp = 1));

btn('bL', () => (inp.lp = 1));

btn('bU', () => {
  game.music = !game.music;
  document.getElementById('bU').style.opacity = game.music ? 1 : 0.4;
});

const touchUI = ['joy', 'bA', 'bR', 'bB', 'bS', 'bM', 'bU', 'bH', 'bL'].map((i) =>
  document.getElementById(i),
);

export function showTouch(v) {
  touchUI.forEach((e) => e.classList.toggle('hide', !v));
}

/** Gerät hochkant? (für Testmodus und Drehhinweis) */
export const isPortrait = () => window.matchMedia('(orientation: portrait)').matches;
