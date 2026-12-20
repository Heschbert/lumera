/**
 * Spiele im Spiel (BEIZ): Funkelautomat, Höher/Tiefer bei Vera und das
 * Dance-Battle mit Mark Travolta. Sie laufen in einem eigenen Fenster über dem Spiel;
 * solange es offen ist, steht die Welt still.
 */
import { tone } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { el } from './dom.js';

let box = null,
  onKey = null;

function close() {
  if (!box) return;
  box.remove();
  box = null;
  document.body.classList.remove('inmenu');
  if (onKey) window.removeEventListener('keydown', onKey, true);
  onKey = null;
  game.state = 'play';
  store();
}

function frame(title, ...body) {
  box = el(
    'div',
    { id: 'mini' },
    el(
      'div',
      { class: 'minibox' },
      el('h2', {}, title),
      ...body,
      el('button', { class: 'miniclose', onclick: close }, 'Fertig'),
    ),
  );
  document.body.append(box);
  document.body.classList.add('inmenu');
  game.state = 'mini';
}

/**
 * Rundenende sichtbar machen (#58): Knopf kurz sperren, damit Dauertippen nicht sofort den
 * nächsten Versuch startet; bei `stamp` erscheint groß ein Ergebnis wie „Vorbei!“.
 */
function rest(btn, label, ms = 1200, stamp = 'Vorbei!') {
  btn.textContent = label;
  btn.disabled = true;
  const st = stamp && box ? el('div', { class: 'ministamp' }, stamp) : null;
  if (st) box.firstChild.append(st);
  setTimeout(() => {
    btn.disabled = false;
    st?.remove();
  }, ms);
}

/** Leertaste/Enter löst die Hauptaktion aus, Escape schließt; `other` bekommt alle übrigen Tasten. */
function keys(main, other) {
  onKey = (e) => {
    if (other && other(e)) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
      // das Spiel selbst soll diese Taste nicht auch noch sehen (z. B. Menü öffnen)
      e.stopImmediatePropagation();
    }
    if (e.code === 'Escape') close();
    else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (box?.querySelector('.minimain')?.disabled) return;
      main();
    }
  };
  window.addEventListener('keydown', onKey, true);
}

const sparksLine = () => el('p', { class: 'minisparks' }, `Funken: ${game.S.sparks}`);
const refreshSparks = (n) => (n.textContent = `Funken: ${game.S.sparks}`);

// ---------- Funkelautomat ----------
const SYM = ['★', '♦', '♥', '☾', '7', '☀'];

function slots() {
  const S = game.S;
  const reels = [0, 1, 2].map(() => el('div', { class: 'reel' }, '★'));
  const msg = el(
    'p',
    { class: 'minimsg' },
    'Einsatz 5 Funken. Drehen, dann jede Walze einzeln stoppen.',
  );
  const sp = sparksLine();
  const btn = el('button', { class: 'minimain' }, 'Drehen (5)');
  const val = [0, 0, 0];
  let spin = [false, false, false],
    raf = 0,
    stopped = 3;
  const loop = () => {
    for (let i = 0; i < 3; i++)
      if (spin[i]) {
        val[i] = (val[i] + 1) % SYM.length;
        reels[i].textContent = SYM[val[i]];
      }
    if (spin.some(Boolean)) raf = setTimeout(loop, 70);
  };
  const main = () => {
    if (stopped === 3) {
      if (S.sparks < 5)
        return (msg.textContent = 'Zu wenig Funken. Der Automat schaut dich traurig an.');
      S.sparks -= 5;
      refreshSparks(sp);
      spin = [true, true, true];
      for (let i = 0; i < 3; i++) val[i] = Math.floor(Math.random() * SYM.length);
      stopped = 0;
      btn.textContent = 'Stopp';
      msg.textContent = '…';
      loop();
      return;
    }
    // Glücksmünze: manchmal rutscht die Walze auf das Symbol der ersten
    // die Walze rutscht noch ein Stück nach – schnelles Tippen bringt also nichts
    val[stopped] = Math.floor(Math.random() * SYM.length);
    // Glücksmünze: manchmal rutscht die Walze auf das Symbol der ersten
    if (stopped > 0 && S.flags.luckyCoin && Math.random() < 0.3) val[stopped] = val[0];
    spin[stopped] = false;
    reels[stopped].textContent = SYM[val[stopped]];
    tone(500 + stopped * 150, 0.08, 'square', 0.04);
    stopped++;
    if (stopped < 3) return;
    clearTimeout(raf);
    btn.textContent = 'Nochmal (5)';
    const [a, b, c] = val;
    let win = 0;
    if (a === b && b === c) win = SYM[a] === '7' ? 100 : 40;
    else if (a === b || b === c || a === c) win = 8;
    S.sparks += win;
    refreshSparks(sp);
    msg.textContent = win
      ? win >= 100
        ? `JACKPOT! ${win} Funken! Die ganze BEIZ jubelt.`
        : `Gewonnen: ${win} Funken!`
      : 'Nichts. Der Automat kichert leise.';
    if (win)
      [0, 4, 7].forEach((n, i) => tone(523 * 2 ** (n / 12), 0.15, 'triangle', 0.05, 0, i * 0.1));
  };
  btn.addEventListener('click', main);
  frame('Funkelautomat', el('div', { class: 'reels' }, ...reels), msg, sp, btn);
  keys(main);
}

// ---------- Höher / Tiefer ----------
const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'];
const SUIT = ['♠', '♥', '♦', '♣'];

function cards() {
  const S = game.S;
  const draw = () => ({ r: 1 + Math.floor(Math.random() * 13), s: Math.floor(Math.random() * 4) });
  let cur = null,
    pot = 0,
    round = 0;
  const card = el('div', { class: 'card' }, '?');
  const msg = el(
    'p',
    { class: 'minimsg' },
    'Vera: „Einsatz 10. Kommt die nächste Karte höher oder tiefer?“',
  );
  const sp = sparksLine();
  const show = (c) => {
    card.textContent = RANK[c.r] + SUIT[c.s];
    card.classList.toggle('red', c.s === 1 || c.s === 2);
  };
  const hi = el('button', {}, 'Höher ▲'),
    lo = el('button', {}, 'Tiefer ▼'),
    cash = el('button', {}, 'Kassieren'),
    start = el('button', { class: 'minimain' }, 'Spielen (10)');
  const playing = (on) => {
    hi.disabled = lo.disabled = cash.disabled = !on;
    start.disabled = on;
  };
  const begin = () => {
    if (S.sparks < 10) return (msg.textContent = 'Vera: „Ohne Einsatz kein Spiel, Süßer.“');
    S.sparks -= 10;
    refreshSparks(sp);
    pot = 10;
    round = 0;
    cur = draw();
    show(cur);
    playing(true);
    msg.textContent = `Im Topf: ${pot}. Höher oder tiefer?`;
  };
  const guess = (up) => {
    const nx = draw();
    show(nx);
    round++;
    if (nx.r === cur.r) msg.textContent = `Gleich! Im Topf bleiben ${pot}. Weiter?`;
    else if (nx.r > cur.r === up) {
      pot *= 2;
      tone(660, 0.1, 'triangle', 0.05);
      msg.textContent =
        round >= 5
          ? `Fünf richtig! Vera zahlt ${pot} aus.`
          : `Richtig! Im Topf: ${pot}. Weiter oder kassieren?`;
      if (round >= 5) return payout();
    } else {
      pot = 0;
      tone(160, 0.2, 'square', 0.04);
      msg.textContent = 'Daneben. Vera lächelt und schiebt den Topf zu sich.';
      playing(false);
      start.textContent = 'Nochmal (10)';
    }
    cur = nx;
  };
  const payout = () => {
    S.sparks += pot;
    refreshSparks(sp);
    if (!msg.textContent.startsWith('Fünf')) msg.textContent = `Du kassierst ${pot} Funken.`;
    pot = 0;
    playing(false);
    start.textContent = 'Nochmal (10)';
  };
  hi.addEventListener('click', () => guess(true));
  lo.addEventListener('click', () => guess(false));
  cash.addEventListener('click', payout);
  start.addEventListener('click', begin);
  playing(false);
  frame('Höher oder Tiefer', card, msg, sp, el('div', { class: 'minirow' }, hi, lo, cash), start);
  keys(() => (start.disabled ? null : begin()));
}

// ---------- Tanz-Duell ----------
function dance() {
  const S = game.S;
  const BEATS = 16;
  // Der Takt zieht an: Marks Beats werden von 100 auf etwa 140 BPM schneller.
  const times = [];
  for (let i = 0, t = 0; i <= BEATS; i++) {
    times.push(t);
    t += 60 / (100 + i * 2.7);
  }
  const ring = el('div', { class: 'ring' });
  const target = el('div', { class: 'target' }, ring);
  const msg = el(
    'p',
    { class: 'minimsg' },
    'Tippe „Tanz!“, wenn der Ring genau auf dem Kreis liegt. Perfekte Treffer in Folge geben Combo!',
  );
  const score = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Los!');
  let t0 = 0,
    hits = 0,
    combo = 0,
    best = 0,
    done = new Set(),
    raf = 0,
    running = false;
  const nowT = () => performance.now() / 1000 - t0;
  // nächster Beat zur Zeit t (Index 1..BEATS), sonst 0
  const nearest = (t) => {
    let bi = 0,
      bd = 9;
    for (let i = 1; i <= BEATS; i++) {
      const d = Math.abs(t - times[i]);
      if (d < bd) ((bd = d), (bi = i));
    }
    return [bi, bd];
  };
  const loop = () => {
    if (!box) return;
    const t = nowT();
    const [i] = nearest(t);
    // Ring schrumpft auf den nächsten Beat zu
    let nx = 1;
    while (nx < BEATS && times[nx] < t - 0.14) nx++;
    const prev = times[nx - 1] - 0.3;
    const ph = Math.max(0, Math.min(1, (t - prev) / (times[nx] - prev)));
    ring.style.setProperty('transform', `scale(${(1 + (1 - ph) * 1.8).toFixed(3)})`);
    if (i > 0 && !done.has('b' + i) && t >= times[i]) {
      done.add('b' + i);
      tone(i % 4 === 1 ? 110 : 90, 0.08, 'sine', 0.08, -50);
    }
    if (t > times[BEATS] + 0.5) return finish();
    raf = requestAnimationFrame(loop);
  };
  const finish = () => {
    running = false;
    cancelAnimationFrame(raf);
    const won = hits >= 12;
    let reward = '';
    if (won && !S.flags.danceWon) {
      S.flags.danceWon = 1;
      S.sparks += 40;
      reward = ' Mark ist so gerührt, dass er dir 40 Funken schenkt. Und Wasser spuckt.';
    }
    msg.textContent = won
      ? `${hits}/${BEATS} Treffer, beste Combo ${best}! Die Tanzfläche tobt.${reward}`
      : `${hits}/${BEATS} Treffer, beste Combo ${best}. Mark: „PFFFF! Nicht schlecht … für einen Schwertschwinger.“`;
    rest(btn, 'Nochmal', 1200, won ? 'Gewonnen!' : 'Vorbei!');
  };
  const main = () => {
    if (!running) {
      running = true;
      hits = combo = best = 0;
      done = new Set();
      t0 = performance.now() / 1000 + 0.9;
      btn.textContent = 'Tanz!';
      score.textContent = 'Treffer: 0';
      loop();
      return;
    }
    const t = nowT();
    const [i, off] = nearest(t);
    if (i < 1 || off > 0.3 || done.has('h' + i)) return;
    done.add('h' + i);
    if (off < 0.14) {
      hits++;
      combo++;
      best = Math.max(best, combo);
      target.classList.remove('miss');
      target.classList.add('hit');
      tone(off < 0.06 ? 1040 : 880, 0.06, 'triangle', 0.05);
      msg.textContent = off < 0.06 ? 'PERFEKT!' : 'Gut!';
    } else {
      combo = 0;
      target.classList.remove('hit');
      target.classList.add('miss');
      msg.textContent = t < times[i] ? 'Zu früh!' : 'Zu spät!';
    }
    score.textContent = `Treffer: ${hits} · Combo: ${combo}`;
  };
  btn.addEventListener('click', main);
  frame('Dance-Battle mit Mark Travolta', target, msg, score, btn);
  keys(main);
}

// ---------- Feuerbohren (Steinzeit) ----------
function fire(onWin) {
  const LIMIT = 12;
  const bar = el('div', { class: 'heat' });
  const msg = el(
    'p',
    { class: 'minimsg' },
    'Reibe den Stock so schnell du kannst! Die Glut kühlt ab, wenn du langsamer wirst.',
  );
  const time = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Los!');
  let heat = 0,
    t0 = 0,
    raf = 0,
    state = 'ready',
    last = performance.now();
  const show = () => bar.style.setProperty('width', Math.min(100, heat).toFixed(1) + '%');
  const loop = () => {
    if (!box) return;
    const now = performance.now(),
      dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    heat = Math.max(0, heat - dt * 17);
    show();
    const left = LIMIT - (now / 1000 - t0);
    time.textContent = `Zeit: ${Math.max(0, left).toFixed(1)} s`;
    if (left <= 0) {
      state = 'lost';
      msg.textContent = 'Nur ein bisschen Rauch … Versuch es nochmal, schneller!';
      rest(btn, 'Nochmal');
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  const main = () => {
    if (state === 'won') {
      close();
      onWin();
      return;
    }
    if (state !== 'run') {
      state = 'run';
      heat = 0;
      t0 = performance.now() / 1000;
      last = performance.now();
      btn.textContent = 'Reiben!';
      msg.textContent = 'Schneller! Schneller!';
      cancelAnimationFrame(raf);
      loop();
      return;
    }
    heat += 6.5;
    tone(180 + heat * 4, 0.04, 'sawtooth', 0.025);
    if (heat >= 100) {
      heat = 100;
      show();
      cancelAnimationFrame(raf);
      state = 'won';
      [0, 4, 7, 12].forEach((n, i) =>
        tone(392 * 2 ** (n / 12), 0.18, 'triangle', 0.05, 0, i * 0.09),
      );
      msg.textContent = 'Rauch … Glut … FEUER!';
      btn.textContent = 'Weiter';
      setTimeout(() => state === 'won' && box && main(), 1400);
    }
  };
  btn.addEventListener('click', main);
  frame('Feuer bohren', el('div', { class: 'heatbar' }, bar), msg, time, btn);
  box.firstChild.classList.add('fire');
  keys(main);
}

/**
 * Diskuswurf (Antike): Ein Zeiger pendelt über die Kraftleiste. Im richtigen
 * Moment werfen – je näher am goldenen Bereich, desto weiter fliegt die
 * Scheibe. Drei Würfe; der beste muss den Rekord von Gruon schlagen.
 */
function disc(onWin) {
  const RECORD = 66,
    SWEET = 0.85;
  const needle = el('div', { class: 'needle' });
  const msg = el(
    'p',
    { class: 'minimsg' },
    `Drei Würfe. Halte im goldenen Bereich an! Rekord von Gruon: ${RECORD} m.`,
  );
  const info = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Los!');
  let pos = 0,
    dir = 1,
    raf = 0,
    state = 'ready',
    tries = 0,
    best = 0,
    last = performance.now();
  const show = () => needle.style.setProperty('left', (pos * 100).toFixed(1) + '%');
  const loop = () => {
    if (!box || state !== 'run') return;
    const now = performance.now(),
      dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    pos += dir * dt * (1.05 + tries * 0.15);
    if (pos >= 1) ((pos = 1), (dir = -1));
    if (pos <= 0) ((pos = 0), (dir = 1));
    show();
    raf = requestAnimationFrame(loop);
  };
  const main = () => {
    if (state === 'won') {
      close();
      onWin();
      return;
    }
    if (state !== 'run') {
      if (state === 'lost') ((tries = 0), (best = 0));
      state = 'run';
      pos = 0;
      dir = 1;
      last = performance.now();
      btn.textContent = 'Werfen!';
      msg.textContent = `Wurf ${tries + 1} von 3 – jetzt!`;
      cancelAnimationFrame(raf);
      loop();
      return;
    }
    cancelAnimationFrame(raf);
    tries++;
    const m = Math.round(28 + 46 * Math.max(0, 1 - Math.abs(pos - SWEET) / 0.5));
    best = Math.max(best, m);
    tone(300 + m * 6, 0.12, 'triangle', 0.05);
    info.textContent = `Bester Wurf: ${best} m`;
    if (best > RECORD) {
      state = 'won';
      [0, 4, 7, 12].forEach((n, i) =>
        tone(392 * 2 ** (n / 12), 0.18, 'triangle', 0.05, 0, i * 0.09),
      );
      msg.textContent = `${m} m! Neuer Rekord! Die Menge jubelt!`;
      btn.textContent = 'Weiter';
      setTimeout(() => state === 'won' && box && main(), 1600);
      return;
    }
    if (tries >= 3) {
      state = 'lost';
      msg.textContent = `${m} m. Knapp daneben ist auch vorbei. Nochmal von vorn?`;
      rest(btn, 'Nochmal');
      return;
    }
    state = 'pause';
    msg.textContent =
      m >= RECORD - 6 ? `${m} m – fast! Noch ein Wurf.` : `${m} m. Da geht noch was!`;
    rest(btn, 'Nächster Wurf', 700, null);
  };
  btn.addEventListener('click', main);
  frame(
    'Diskuswurf',
    el('div', { class: 'powerbar' }, el('div', { class: 'sweet' }), needle),
    msg,
    info,
    btn,
  );
  box.firstChild.classList.add('disc');
  show();
  keys(main);
}

/**
 * Wettrauchen gegen Don Gebo: Halten zieht, Loslassen im grünen Bereich gibt eine dicke Wolke.
 * Wer zu lange zieht, hustet. Drei Züge, die größere Wolke gewinnt.
 */
function smoke(onWin) {
  const gebo = [0, 1, 2].map(() => 70 + Math.round(Math.random() * 18));
  const goal = gebo.reduce((a, b) => a + b, 0);
  const fill = el('div', { class: 'needle' });
  const msg = el(
    'p',
    { class: 'minimsg' },
    `Don Gebo legt vor: ${goal} Wolkenpunkte. Halt gedrückt zum Ziehen, lass im grünen Bereich los – er wandert!`,
  );
  const info = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Gedrückt halten');
  const sweet = el('div', { class: 'sweet smoke' });
  let c = 0.82; // Mitte des grünen Bereichs: wandert bei jedem Zug
  const moveSweet = () => {
    c = tries === 0 ? 0.82 : 0.55 + Math.random() * 0.33;
    sweet.style.setProperty('left', ((c - 0.12) * 100).toFixed(1) + '%');
  };
  let v = 0,
    holding = false,
    raf = 0,
    tries = 0,
    sum = 0,
    done = false,
    last = performance.now();
  const show = () => fill.style.setProperty('left', (Math.min(1, v) * 100).toFixed(1) + '%');
  const loop = () => {
    if (!box || !holding) return;
    const now = performance.now();
    v += Math.min(0.1, (now - last) / 1000) * (0.55 + tries * 0.12);
    last = now;
    show();
    if (v >= 1) return release();
    raf = requestAnimationFrame(loop);
  };
  const press = () => {
    if (done || holding) return;
    holding = true;
    v = 0;
    last = performance.now();
    loop();
  };
  const release = () => {
    if (!holding) return;
    holding = false;
    cancelAnimationFrame(raf);
    tries++;
    let pts = 0;
    if (v >= 1) {
      msg.textContent = 'Hust! Hust! Don Gebo lacht sich kaputt: „Des isch nix für Anfänger.“';
      tone(160, 0.3, 'sawtooth', 0.05, -60);
    } else {
      pts =
        Math.round(100 * Math.max(0, 1 - Math.abs(v - c) / 0.35)) +
        (Math.abs(v - c) < 0.03 ? 20 : 0);
      msg.textContent =
        pts > 100
          ? `PERFEKTER RING! ${pts} Punkte.`
          : pts > 80
            ? `Dicke Wolke! ${pts} Punkte.`
            : `Nur ein Wölkchen. ${pts} Punkte.`;
      tone(220 + pts * 3, 0.2, 'sine', 0.04);
    }
    sum += pts;
    info.textContent = `Deine Wolke: ${sum} · Don Gebo: ${goal} · Zug ${tries} von 3`;
    if (tries < 3) moveSweet();
    if (tries >= 3) {
      done = true;
      if (sum > goal) {
        msg.textContent = `${sum} zu ${goal}! Don Gebo: „Haja gut … dann paff ich halt noch eine. Auf dich.“`;
        btn.textContent = 'Gewonnen!';
        onWin && onWin();
      } else {
        msg.textContent = `${sum} zu ${goal}. Don Gebo: „Legsch mir noch ne Kleene, Bürschle. Nächstes Mal.“`;
        rest(btn, 'Nochmal');
        done = false;
        tries = 0;
        sum = 0;
        moveSweet();
      }
    }
  };
  btn.addEventListener('pointerdown', (e) => (e.preventDefault(), press()));
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
  frame('Wettrauchen', el('div', { class: 'powerbar' }, sweet, fill), msg, info, btn);
  box.firstChild.classList.add('disc');
  show();
  const up = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') release();
  };
  window.addEventListener('keyup', up, true);
  const off = new MutationObserver(() => {
    if (!box) {
      window.removeEventListener('keyup', up, true);
      off.disconnect();
    }
  });
  off.observe(document.body, { childList: true });
  keys(press);
}

/** Kraftprobe am Boxsack gegen Body: drei Schläge, im goldenen Moment zuschlagen. */
function punch(onWin) {
  const RECORD = 780,
    SWEET = 0.5;
  const needle = el('div', { class: 'needle' });
  const msg = el(
    'p',
    { class: 'minimsg' },
    `Bodys Rekord: ${RECORD} kg aus drei Schlägen. Hau im goldenen Bereich drauf – er wandert, die Mitte gibt Bonus!`,
  );
  const info = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Los!');
  const sweet = el('div', { class: 'sweet mid' });
  let sc = SWEET;
  const moveSweet = () => {
    sc = tries === 0 ? SWEET : 0.2 + Math.random() * 0.6;
    sweet.style.setProperty('left', ((sc - 0.08) * 100).toFixed(1) + '%');
  };
  let pos = 0,
    dir = 1,
    raf = 0,
    run = false,
    tries = 0,
    sum = 0,
    last = performance.now();
  const show = () => needle.style.setProperty('left', (pos * 100).toFixed(1) + '%');
  const loop = () => {
    if (!box || !run) return;
    const now = performance.now();
    pos += dir * Math.min(0.1, (now - last) / 1000) * (1.3 + tries * 0.25);
    last = now;
    if (pos >= 1) ((pos = 1), (dir = -1));
    if (pos <= 0) ((pos = 0), (dir = 1));
    show();
    raf = requestAnimationFrame(loop);
  };
  const main = () => {
    if (!run) {
      if (tries >= 3) ((tries = 0), (sum = 0));
      run = true;
      last = performance.now();
      btn.textContent = 'Zuschlagen!';
      loop();
      return;
    }
    run = false;
    cancelAnimationFrame(raf);
    tries++;
    const kg =
      Math.round(120 + 180 * Math.max(0, 1 - Math.abs(pos - sc) / 0.5)) +
      (Math.abs(pos - sc) < 0.04 ? 60 : 0);
    sum += kg;
    game.shake = 0.3;
    tone(90, 0.25, 'square', 0.06, -40);
    info.textContent = `Schlag ${tries}: ${kg} kg · gesamt ${sum} kg`;
    if (tries < 3) {
      msg.textContent =
        kg > 330
          ? 'TREFFER IN DIE MITTE! +60 kg Bonus.'
          : kg > 260
            ? 'BOOM! Der Sack schwingt bis zur Decke.'
            : 'Der Sack wackelt. Ein bisschen.';
      rest(btn, 'Nächster Schlag', 700, null);
      moveSweet();
      return;
    }
    if (sum > RECORD) {
      msg.textContent = `${sum} kg! Body: „Ey, mit dir bau ich in Argentinien das erste Hochhaus. Mit Kran!“`;
      rest(btn, 'Nochmal', 1200, 'Rekord!');
      onWin && onWin();
    } else {
      msg.textContent = `${sum} kg. Body: „Süß. Wie ein Minibagger.“`;
      rest(btn, 'Nochmal');
    }
    moveSweet();
  };
  btn.addEventListener('click', main);
  frame('Boxsack', el('div', { class: 'powerbar' }, sweet, needle), msg, info, btn);
  box.firstChild.classList.add('disc');
  show();
  keys(main);
}

/**
 * Sternennavigation (Seefahrt): Die Kompassnadel zeigt eine Folge von
 * Himmelsrichtungen. Lio wiederholt sie – drei Runden, jede länger.
 */
function stars(onWin) {
  const DIRS = ['N', 'O', 'S', 'W'],
    NAMES = { N: 'Nord', O: 'Ost', S: 'Süd', W: 'West' },
    PITCH = { N: 660, O: 550, S: 440, W: 495 },
    LENS = [3, 4, 5];
  const msg = el(
    'p',
    { class: 'minimsg' },
    'Merk dir den Kurs, den die Sterne zeigen, und steuere ihn nach.',
  );
  const info = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Los!');
  const pads = {};
  for (const d of DIRS) pads[d] = el('button', { class: 'cpad c' + d }, d);
  const rose = el(
    'div',
    { class: 'rose' },
    pads.N,
    pads.W,
    el('div', { class: 'cstar' }, '✦'),
    pads.O,
    pads.S,
  );
  let seq = [],
    pos = 0,
    round = 0,
    state = 'ready';
  const timers = [];
  const later = (f, ms) => timers.push(setTimeout(() => box && f(), ms));
  const flash = (d, ms = 380) => {
    pads[d].classList.add('on');
    tone(PITCH[d], ms / 1000, 'triangle', 0.05);
    later(() => pads[d].classList.remove('on'), ms);
  };
  const play = () => {
    state = 'show';
    pos = 0;
    info.textContent = `Runde ${round + 1} von ${LENS.length}`;
    msg.textContent = 'Beobachte die Sterne …';
    seq.forEach((d, i) => later(() => flash(d), 600 + i * 620));
    later(
      () => {
        state = 'input';
        msg.textContent = 'Jetzt du! Steuere den Kurs.';
      },
      600 + seq.length * 620,
    );
  };
  const start = () => {
    round = 0;
    seq = Array.from({ length: LENS[0] }, () => DIRS[Math.floor(Math.random() * 4)]);
    btn.textContent = 'Nochmal zeigen';
    play();
  };
  const press = (d) => {
    if (state !== 'input') return;
    flash(d, 220);
    if (d !== seq[pos]) {
      state = 'lost';
      msg.textContent = `Falscher Kurs! Richtig wäre ${NAMES[seq[pos]]} gewesen. Das Schiff läuft auf eine Sandbank.`;
      btn.textContent = 'Neu beginnen';
      tone(160, 0.4, 'sawtooth', 0.04);
      return;
    }
    pos++;
    if (pos < seq.length) return;
    round++;
    if (round >= LENS.length) {
      state = 'won';
      msg.textContent = 'Kurs gehalten! Du kannst nach den Sternen navigieren.';
      btn.textContent = 'Weiter';
      [0, 4, 7, 12].forEach((n, i) =>
        tone(392 * 2 ** (n / 12), 0.18, 'triangle', 0.05, 0, i * 0.09),
      );
      later(() => state === 'won' && main(), 1600);
      return;
    }
    state = 'show';
    msg.textContent = 'Gut gesteuert! Der Kurs wird länger …';
    while (seq.length < LENS[round]) seq.push(DIRS[Math.floor(Math.random() * 4)]);
    later(play, 700);
  };
  const main = () => {
    if (state === 'won') {
      timers.forEach(clearTimeout);
      close();
      onWin();
      return;
    }
    if (state === 'ready' || state === 'lost') return start();
    if (state === 'input') play();
  };
  for (const d of DIRS) pads[d].addEventListener('click', () => press(d));
  btn.addEventListener('click', main);
  frame('Sternennavigation', rose, msg, info, btn);
  box.firstChild.classList.add('stars');
  const ARROWS = { ArrowUp: 'N', ArrowRight: 'O', ArrowDown: 'S', ArrowLeft: 'W' };
  keys(main, (e) => {
    if (!ARROWS[e.code]) return false;
    press(ARROWS[e.code]);
    return true;
  });
}

/** Öffnet ein Minispiel: 'slots', 'cards', 'dance', 'fire', 'disc' oder 'stars' (mit Rückruf bei Erfolg). */
/**
 * Druckventil (Industrie): Lio pumpt Dampf in den Kessel. Die Nadel fällt
 * ständig und springt manchmal; sie muss lange genug im grünen Bereich
 * bleiben. Über 95 % pfeift das Sicherheitsventil – dann von vorn.
 */
function valve(onWin) {
  const LO = 45,
    HI = 70,
    BURST = 95,
    NEED = 8,
    LIMIT = 25;
  const needle = el('div', { class: 'needle' });
  const fill = el('div', { class: 'vfill' });
  const msg = el(
    'p',
    { class: 'minimsg' },
    `Pumpe Dampf in den Kessel und halte die Nadel im grünen Bereich, bis die Lok anfährt. Nicht über ${BURST} %!`,
  );
  const info = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Anheizen!');
  let p = 0,
    ok = 0,
    t = 0,
    gust = 2,
    raf = 0,
    state = 'ready',
    last = performance.now();
  const show = () => {
    needle.style.setProperty('left', Math.min(100, p).toFixed(1) + '%');
    fill.style.setProperty('width', Math.min(100, (ok / NEED) * 100).toFixed(1) + '%');
    info.textContent =
      state === 'run'
        ? `Druck ${Math.round(p)} % · Zeit ${Math.max(0, LIMIT - t).toFixed(0)} s`
        : '';
  };
  const end = (won, text) => {
    cancelAnimationFrame(raf);
    state = won ? 'won' : 'lost';
    msg.textContent = text;
    if (won) btn.textContent = 'Weiter';
    else rest(btn, 'Nochmal');
    if (won) {
      [0, 4, 7, 12].forEach((n, i) => tone(330 * 2 ** (n / 12), 0.18, 'square', 0.04, 0, i * 0.09));
      setTimeout(() => state === 'won' && box && main(), 1800);
    } else tone(1400, 0.5, 'sawtooth', 0.04);
    show();
  };
  const loop = () => {
    if (!box || state !== 'run') return;
    const now = performance.now(),
      dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    t += dt;
    p = Math.max(0, p - 14 * dt);
    gust -= dt;
    if (gust <= 0) {
      // der Kessel zischt: Druck springt nach oben oder fällt durch ein Leck
      const up = Math.random() < 0.5;
      p = Math.max(0, p + (up ? 9 : -12));
      msg.textContent = up
        ? 'Pfffft! Der Druck springt nach oben!'
        : 'Zisch! Ein Leck – der Druck fällt!';
      gust = 1.6 + Math.random() * 1.6;
    }
    if (p >= LO && p <= HI) ok += dt;
    needle.classList.toggle('hot', p > HI);
    if (p >= BURST)
      return end(false, 'Überdruck! Das Sicherheitsventil pfeift und lässt alles ab. Nochmal?');
    if (ok >= NEED) return end(true, 'Tschuff, tschuff! Die Lok fährt an!');
    if (t >= LIMIT) return end(false, 'Zu langsam – der Kessel ist wieder kalt. Nochmal?');
    show();
    raf = requestAnimationFrame(loop);
  };
  const main = () => {
    if (state === 'won') {
      close();
      onWin();
      return;
    }
    if (state !== 'run') {
      state = 'run';
      p = 20;
      ok = 0;
      t = 0;
      gust = 2;
      last = performance.now();
      btn.textContent = 'Pumpen!';
      msg.textContent = 'Pumpen! Grün halten!';
      cancelAnimationFrame(raf);
      loop();
      return;
    }
    p += 9;
    tone(180 + p * 4, 0.06, 'square', 0.03);
  };
  btn.addEventListener('click', main);
  frame(
    'Druckventil',
    el(
      'div',
      { class: 'powerbar gauge' },
      el('div', { class: 'zone' }),
      el('div', { class: 'danger' }),
      needle,
    ),
    el('div', { class: 'vbar' }, fill),
    msg,
    info,
    btn,
  );
  box.firstChild.classList.add('valve');
  show();
  keys(main);
}

/**
 * Telefonvermittlung (Zwanziger): Am Klappenschrank leuchtet eine Lampe auf –
 * Lio steckt schnell den Stöpsel in die passende Buchse. Zwölf Anrufe, jeder
 * etwas eiliger; drei verpasste Anrufe und die Leitung bricht zusammen.
 */
function switchboard(onWin) {
  const N = 6,
    CALLS = 12,
    MISS = 3;
  const msg = el(
    'p',
    { class: 'minimsg' },
    'Leuchtet eine Lampe, tippe schnell auf ihre Buchse (oder Taste 1–6).',
  );
  const info = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain' }, 'Schicht beginnen');
  const jacks = [];
  let state = 'ready',
    cur = -1,
    hits = 0,
    miss = 0,
    timer = 0;
  const show = () => {
    jacks.forEach((j, i) => j.classList.toggle('on', i === cur));
    info.textContent =
      state === 'ready' ? '' : `Durchgestellt: ${hits}/${CALLS} · Verpasst: ${miss}/${MISS}`;
  };
  const stop = () => {
    clearTimeout(timer);
    cur = -1;
  };
  const next = () => {
    if (!box || state !== 'run') return;
    let n;
    do n = Math.floor(Math.random() * N);
    while (n === cur);
    cur = n;
    tone(880, 0.08, 'square', 0.03);
    tone(880, 0.08, 'square', 0.03, 0, 0.12);
    show();
    timer = setTimeout(() => answer(-1), Math.max(850, 1700 - hits * 70));
  };
  const finish = () => {
    if (hits >= CALLS) {
      state = 'won';
      msg.textContent = '„Danke, Fräulein vom Amt!“ – Alle Anrufe durchgestellt!';
      btn.textContent = 'Weiter';
      [0, 4, 7, 12].forEach((k, i) =>
        tone(523 * 2 ** (k / 12), 0.15, 'triangle', 0.05, 0, i * 0.09),
      );
      setTimeout(() => state === 'won' && box && main(), 1600);
    } else if (miss >= MISS) {
      state = 'lost';
      msg.textContent = 'Zu viele Anrufer haben aufgelegt. Frieda seufzt. Nochmal?';
      rest(btn, 'Nochmal');
    }
  };
  const answer = (i) => {
    if (state !== 'run' || cur < 0) return;
    clearTimeout(timer);
    if (i === cur) {
      hits++;
      tone(660, 0.06, 'triangle', 0.05);
      msg.textContent = ['Verbunden!', 'Bitte sprechen!', 'Sie sind verbunden.'][hits % 3];
    } else {
      miss++;
      tone(140, 0.2, 'sawtooth', 0.04);
      msg.textContent = i < 0 ? 'Aufgelegt! Zu langsam.' : 'Falsche Buchse!';
    }
    cur = -1;
    show();
    finish();
    if (state === 'run') timer = setTimeout(next, 350);
  };
  const main = () => {
    if (state === 'won') {
      stop();
      close();
      onWin();
      return;
    }
    if (state === 'run') return;
    state = 'run';
    hits = 0;
    miss = 0;
    btn.textContent = 'Läuft …';
    msg.textContent = 'Es klingelt!';
    show();
    timer = setTimeout(next, 600);
  };
  for (let i = 0; i < N; i++) {
    const j = el('button', { class: 'jack', onclick: () => answer(i) }, String(i + 1));
    jacks.push(j);
  }
  btn.addEventListener('click', main);
  frame('Fernmeldeamt', el('div', { class: 'board' }, ...jacks), msg, info, btn);
  box.firstChild.classList.add('switch');
  show();
  keys(main, (e) => {
    const m = /^Digit([1-6])$/.exec(e.code) || /^Numpad([1-6])$/.exec(e.code);
    if (!m) return false;
    answer(+m[1] - 1);
    return true;
  });
  // Fenster zu: Zeitgeber anhalten
  box.querySelector('.miniclose').addEventListener('click', stop);
}

/**
 * Zugangscode (Moderne): Ein dreistelliger Code aus den Ziffern 1–6, jede
 * Ziffer nur einmal. Nach jedem Versuch zeigt das Terminal, wie viele
 * Ziffern an der richtigen Stelle stehen (●) und wie viele nur im Code
 * vorkommen (○). Acht Versuche.
 */
function codebreak(onWin) {
  const LEN = 3,
    TRIES = 8;
  const slots = [],
    hist = el('div', { class: 'chist' });
  const msg = el(
    'p',
    { class: 'minimsg' },
    'Gib drei verschiedene Ziffern ein. ● = richtige Stelle, ○ = Ziffer kommt vor.',
  );
  const btn = el('button', { class: 'minimain' }, 'Prüfen');
  let code = [],
    cur = [],
    tries = 0,
    state = 'run';
  const fresh = () => {
    const pool = [1, 2, 3, 4, 5, 6];
    code = [];
    for (let i = 0; i < LEN; i++)
      code.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    cur = [];
    tries = 0;
    hist.replaceChildren();
    state = 'run';
    btn.textContent = 'Prüfen';
  };
  const show = () => slots.forEach((sl, i) => (sl.textContent = cur[i] ? String(cur[i]) : '·'));
  const press = (d) => {
    if (state !== 'run' || cur.length >= LEN || cur.includes(d)) return;
    cur.push(d);
    tone(500 + d * 60, 0.05, 'square', 0.03);
    show();
  };
  const del = () => {
    if (state !== 'run') return;
    cur.pop();
    show();
  };
  const main = () => {
    if (state === 'won') {
      close();
      onWin();
      return;
    }
    if (state === 'lost') {
      fresh();
      msg.textContent = 'Neuer Code erzeugt. Viel Glück!';
      show();
      return;
    }
    if (cur.length < LEN) {
      msg.textContent = 'Erst drei Ziffern eingeben.';
      return;
    }
    tries++;
    const hit = cur.filter((d, i) => code[i] === d).length,
      near = cur.filter((d, i) => code[i] !== d && code.includes(d)).length;
    hist.append(
      el(
        'div',
        { class: 'crow' },
        el('span', { class: 'cguess' }, cur.join(' ')),
        el('span', { class: 'chit' }, '●'.repeat(hit)),
        el('span', { class: 'cnear' }, '○'.repeat(near)),
      ),
    );
    cur = [];
    show();
    if (hit === LEN) {
      state = 'won';
      msg.textContent = `ZUGANG GEWÄHRT. Geknackt in ${tries} Versuchen!`;
      btn.textContent = 'Weiter';
      [0, 4, 7, 12].forEach((k, i) => tone(523 * 2 ** (k / 12), 0.15, 'square', 0.04, 0, i * 0.08));
      setTimeout(() => state === 'won' && box && main(), 1800);
      return;
    }
    tone(220, 0.12, 'square', 0.03);
    if (tries >= TRIES) {
      state = 'lost';
      msg.textContent = `ZUGANG GESPERRT. Der Code war ${code.join(' ')}. Nochmal?`;
      btn.textContent = 'Neuer Versuch';
      return;
    }
    msg.textContent = `Noch ${TRIES - tries} Versuche.`;
  };
  for (let i = 0; i < LEN; i++) slots.push(el('span', { class: 'cslot' }, '·'));
  const pad = [];
  for (let d = 1; d <= 6; d++)
    pad.push(el('button', { class: 'ckey', onclick: () => press(d) }, String(d)));
  pad.push(el('button', { class: 'ckey cdel', onclick: del }, '⌫'));
  btn.addEventListener('click', main);
  frame(
    'Zugangsterminal',
    el('div', { class: 'cslots' }, ...slots),
    el('div', { class: 'ckeys' }, ...pad),
    hist,
    msg,
    btn,
  );
  box.firstChild.classList.add('code');
  fresh();
  show();
  keys(main, (e) => {
    const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
    if (m) return (press(+m[1]), true);
    if (e.code === 'Backspace') return (del(), true);
    return false;
  });
}

/**
 * Mondlandung: Schub halten bremst den Lander, Treibstoff ist knapp.
 * Aufsetzen mit höchstens 4 m/s gewinnt.
 */
function lander(onWin) {
  const H = 100,
    G = 4.5,
    THRUST = 11,
    BURN = 18,
    SAFE = 4;
  const ship = el('div', { class: 'lship' }, el('div', { class: 'lflame' }));
  const sky = el('div', { class: 'lsky' }, ship, el('div', { class: 'lpad' }));
  const fuelBar = el('div', { class: 'vfill' });
  const msg = el(
    'p',
    { class: 'minimsg' },
    `Halte den Schub-Knopf, um zu bremsen. Setz mit höchstens ${SAFE} m/s auf – und spar Treibstoff!`,
  );
  const info = el('p', { class: 'minisparks' }, '');
  const btn = el('button', { class: 'minimain lthrust' }, 'Start');
  let h = H,
    v = 6,
    fuel = 100,
    hold = false,
    raf = 0,
    state = 'ready',
    last = performance.now();
  const show = () => {
    ship.style.setProperty('top', ((1 - Math.max(0, h) / H) * 82).toFixed(1) + '%');
    ship.classList.toggle('burn', hold && fuel > 0 && state === 'run');
    fuelBar.style.setProperty('width', Math.max(0, fuel).toFixed(1) + '%');
    info.textContent = `Höhe ${Math.max(0, h).toFixed(0)} m · Tempo ${v.toFixed(1)} m/s · Treibstoff ${Math.max(0, fuel).toFixed(0)} %`;
    info.classList.toggle('lfast', v > SAFE);
  };
  const up = (e) => {
    if (!box) return window.removeEventListener('keyup', up, true);
    if (e.code === 'Space' || e.code === 'ArrowUp') hold = false;
  };
  window.addEventListener('keyup', up, true);
  const end = (won, text) => {
    cancelAnimationFrame(raf);
    state = won ? 'won' : 'lost';
    hold = false;
    msg.textContent = text;
    if (won) btn.textContent = 'Weiter';
    else rest(btn, 'Nochmal');
    ship.classList.toggle('crash', !won);
    if (won) {
      [0, 4, 7, 12, 16].forEach((n, i) =>
        tone(440 * 2 ** (n / 12), 0.2, 'triangle', 0.05, 0, i * 0.09),
      );
      setTimeout(() => state === 'won' && box && main(), 1800);
    } else tone(90, 0.6, 'sawtooth', 0.05, -60);
    show();
  };
  const loop = () => {
    if (!box || state !== 'run') return;
    const now = performance.now(),
      dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    let a = G;
    if (hold && fuel > 0) {
      a -= THRUST;
      fuel -= BURN * dt;
    }
    v += a * dt;
    h -= v * dt;
    if (h <= 0) {
      h = 0;
      if (v <= SAFE)
        return end(
          true,
          `Sanft aufgesetzt mit ${Math.max(0, v).toFixed(1)} m/s! Der Lander steht sicher.`,
        );
      return end(false, `Rumms! Mit ${v.toFixed(1)} m/s viel zu schnell. Nochmal?`);
    }
    if (h > H + 20) return end(false, 'Zu viel Schub – der Lander fliegt davon! Nochmal?');
    show();
    raf = requestAnimationFrame(loop);
  };
  const main = () => {
    if (state === 'won') {
      close();
      onWin();
      return;
    }
    if (state === 'run') return;
    state = 'run';
    h = H;
    v = 6;
    fuel = 100;
    hold = false;
    last = performance.now();
    ship.classList.remove('crash');
    btn.textContent = 'Schub (halten)';
    msg.textContent = 'Der Lander sinkt! Schub halten zum Bremsen.';
    cancelAnimationFrame(raf);
    loop();
  };
  const press = (on) => (e) => {
    if (state !== 'run') return;
    e.preventDefault();
    hold = on;
    if (on) tone(70, 0.08, 'sawtooth', 0.03);
  };
  btn.addEventListener('pointerdown', press(true));
  btn.addEventListener('pointerup', press(false));
  btn.addEventListener('pointerleave', press(false));
  btn.addEventListener('pointercancel', press(false));
  btn.addEventListener('click', main);
  frame('Mondlandung', sky, el('div', { class: 'vbar lfuel' }, fuelBar), msg, info, btn);
  box.firstChild.classList.add('lander');
  keys(main, (e) => {
    if (e.code !== 'Space' && e.code !== 'ArrowUp') return false;
    if (state === 'run') hold = true;
    else if (!e.repeat) main();
    return true;
  });
  show();
}

export function openMinigame(k, onWin) {
  if (box) return;
  ({
    slots,
    cards,
    dance,
    fire,
    disc,
    smoke,
    punch,
    stars,
    valve,
    switch: switchboard,
    code: codebreak,
    lander,
  })[k](onWin);
}
