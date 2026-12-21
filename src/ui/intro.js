/**
 * Kurze Intro-Animation beim Öffnen der App (gut drei Sekunden, Antippen springt ans Ende):
 * In der Mitte wächst eine Flamme (ohne Aufstieg, ohne Funkenregen – #79), acht Flammen in den Farben
 * der Epochen entzünden sich im Kreis, dann leuchtet der Name auf und alles blendet in
 * den Titel über – erst nach Antippen (#70). Läuft immer zuerst und ganz, auch im Hochformat; dort folgt
 * danach ohne Antippen der Drehhinweis. Nur die große Flamme hat einen (kleinen) Schein, der Name keinen.
 * Eigenes Canvas über dem Titelbildschirm, keine Abhängigkeit vom Spiel. In automatisierten Tests entfällt sie.
 */

/** Farben der acht Flammen: Mittelalter, Steinzeit, Antike, Seefahrt, Industrie, Elektrizität, Moderne, Zukunft. */
const FLAMES = [
  '#ffd77a',
  '#ff8a3a',
  '#b48aff',
  '#5ad0ff',
  '#ff5a3a',
  '#ffe04a',
  '#ff4ab0',
  '#bfe8ff',
];
const DUR = 3.6,
  HOLD = DUR - 0.5,
  PORTRAIT_REST = 1.2;

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/**
 * Eine flackernde Flamme aus drei Schichten. `halo`: Radius des Lichthofs in Flammengrößen
 * (0 = keiner; nur die große Flamme in der Mitte hat einen kleinen Schein).
 */
function flame(g, x, y, s, col, t, seed, halo = 0) {
  const f = (k) => 1 + Math.sin(t * (9 + k) + seed * 3.1 + k) * 0.12;
  g.save();
  g.translate(x, y);
  if (halo > 0) {
    const r = s * halo;
    const glow = g.createRadialGradient(0, -s * 0.8, 0, 0, -s * 0.8, r);
    glow.addColorStop(0, col + '40');
    glow.addColorStop(1, col + '00');
    g.fillStyle = glow;
    g.fillRect(-r, -s * 0.8 - r, r * 2, r * 2);
  }
  const layer = (w, h, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, -h);
    g.quadraticCurveTo(w, -h * 0.35, w * 0.55, 0);
    g.lineTo(-w * 0.55, 0);
    g.quadraticCurveTo(-w, -h * 0.35, 0, -h);
    g.fill();
  };
  layer(s * 0.9 * f(0), s * 2.2 * f(1), col);
  layer(s * 0.6 * f(2), s * 1.55 * f(3), '#fff2c0');
  layer(s * 0.3, s * 0.8 * f(4), '#ffffff');
  g.restore();
}

/**
 * Spielt das Intro einmal ab. `done` wird nach dem Ausblenden aufgerufen.
 * @param {() => void} [done]
 */
export function playIntro(done = () => {}, force = false) {
  // Läuft auch bei „Bewegung reduzieren“ (iPhone), sonst fehlt es dort ganz (#53).
  // `introrun` steht schon im HTML, damit der Drehhinweis nicht vor dem Intro aufblitzt
  if (!force && navigator.webdriver) {
    document.body.classList.remove('introrun');
    return done();
  }
  const cv = document.createElement('canvas');
  cv.id = 'intro';
  cv.setAttribute('aria-label', 'Lumera – Die acht Flammen');
  document.body.append(cv);
  // Das Intro läuft immer zuerst und ganz, auch im Hochformat; der Drehhinweis kommt erst danach.
  // Im Hochformat geht es am Ende ohne Antippen weiter (dann direkt in den Drehhinweis).
  const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');
  document.body.classList.add('introrun');
  const g = cv.getContext('2d');
  // Zeitleiste hält am Ende der Animation an, bis angetippt wird (#70);
  // Tippen vorher springt nur ans Ende, Tippen danach blendet zum Hauptmenü über.
  let last = null,
    raw = 0,
    jump = 0,
    go = null,
    over = false;
  const end = () => {
    if (over) return;
    over = true;
    cv.remove();
    document.body.classList.remove('introrun');
    removeEventListener('keydown', onKey, true);
    done();
  };
  const tap = () => {
    if (raw + jump < HOLD - 0.05) jump = HOLD - raw;
    else if (go === null) {
      go = raw;
      // im Hochformat blendet das Intro direkt in den Drehhinweis über, nicht ins Menü (#74)
      document.body.classList.remove('introrun');
    }
  };
  const onKey = (e) => {
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    tap();
  };
  cv.addEventListener('pointerdown', tap);
  addEventListener('keydown', onKey, true);
  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.9,
    s: Math.random() < 0.15 ? 2 : 1,
    v: 1 + Math.random() * 2.5,
    p: Math.random() * 7,
    c: Math.random() < 0.2 ? '#ffe9a8' : '#a8b8e8',
  }));
  const frame = (ms) => {
    if (over) return;
    if (last !== null) raw += Math.min(0.1, (ms - last) / 1000);
    last = ms;
    const t = go === null ? Math.min(HOLD, raw + jump) : HOLD + (raw - go);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // tatsächliche Größe der Leinwand (bis unter die Home-Leiste, #79)
    const W = cv.clientWidth || innerWidth,
      H = cv.clientHeight || innerHeight;
    if (cv.width !== Math.round(W * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const u = Math.min(W, H) / 390;
    const cx = W / 2,
      cy = H * 0.44,
      R = Math.min(H * 0.22, W * 0.3);
    // Hintergrund: Nachthimmel mit warmem Kern, wird zum Ende hin durchsichtig (Titel darunter)
    const fade = 1 - ease(span(t, DUR - 0.5, DUR));
    g.clearRect(0, 0, W, H);
    g.globalAlpha = fade;
    const sky = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
    sky.addColorStop(0, '#1c1430');
    sky.addColorStop(0.5, '#0c0a1a');
    sky.addColorStop(1, '#04050a');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // funkelnde Sterne (fest verteilt, Hochglanz #74)
    for (const st of stars) {
      g.globalAlpha = fade * (0.25 + 0.6 * (0.5 + 0.5 * Math.sin(raw * st.v + st.p)));
      g.fillStyle = st.c;
      g.fillRect(st.x * W, st.y * H, st.s * u, st.s * u);
    }
    g.globalAlpha = fade;
    // 1) Die große Flamme wächst in der Mitte (0,2 – 1,4 s)
    // die große Flamme entsteht an Ort und Stelle, ohne aufsteigende Spur (#79)
    const fy = cy;
    const grow = ease(span(t, 0.2, 1.4));
    const pulse = 1 + Math.sin(raw * 2.2) * 0.04;
    const mainS = (5 + grow * 25) * u * pulse;
    // Fußpunkt so, dass die Mitte der großen Flamme genau in der Kreismitte liegt (#79)
    flame(g, cx, fy + mainS, mainS, '#ffb84a', raw, 0, 1.6);
    // 2) Acht Flammen entzünden sich auf einem echten Kreis, gleich weit auseinander (1.3 – 2.3 s)
    FLAMES.forEach((col, i) => {
      const on = ease(span(t, 1.3 + i * 0.12, 1.55 + i * 0.12));
      if (on <= 0) return;
      const a = -Math.PI / 2 + (i / 8) * Math.PI * 2;
      // Fußpunkt so gesetzt, dass die Mitte der kleinen Flamme auf dem Kreis liegt
      flame(
        g,
        cx + Math.cos(a) * R,
        cy + Math.sin(a) * R + 10 * u * on,
        10 * u * on,
        col,
        raw,
        i + 1,
      );
    });
    // 3) Name (2.1 – 2.8 s)
    const name = ease(span(t, 2.1, 2.8));
    if (name > 0) {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.globalAlpha = fade * name;
      const ny = H * 0.78 - (1 - name) * 12 * u;
      g.font = `700 ${Math.round(54 * u)}px "Pixelify Sans", sans-serif`;
      // Goldverlauf mit Schein
      const gold = g.createLinearGradient(0, ny - 26 * u, 0, ny + 26 * u);
      gold.addColorStop(0, '#fff6d0');
      gold.addColorStop(0.55, '#ffd77a');
      gold.addColorStop(1, '#e89a3a');
      // ohne Schein: Safari zeichnet Canvas-Schatten ungeskaliert, der gelbe Schweif lief über den Text
      g.fillStyle = gold;
      g.fillText('LUMERA', cx, ny);
      g.fillStyle = '#bfe6ff';
      g.font = `700 ${Math.round(16 * u)}px "Pixelify Sans", sans-serif`;
      if ('letterSpacing' in g) g.letterSpacing = `${Math.round(3 * u)}px`;
      g.fillText('DIE ACHT FLAMMEN', cx, H * 0.78 + 32 * u);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.globalAlpha = 1;
    }
    // Vignette rahmt das Bild
    g.globalAlpha = fade;
    const vig = g.createRadialGradient(
      cx,
      H / 2,
      Math.min(W, H) * 0.35,
      cx,
      H / 2,
      Math.max(W, H) * 0.7,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
    // Hochformat: kurz stehen lassen, dann ohne Antippen weiter in den Drehhinweis
    if (go === null && t >= HOLD && portrait.matches) {
      if (raw + jump >= HOLD + PORTRAIT_REST) tap();
    }
    // Aufforderung, sobald die Animation steht (nur quer, hochkant gibt es nichts zu starten)
    else if (go === null && t >= HOLD) {
      g.globalAlpha = 0.55 + Math.sin(raw * 4) * 0.35;
      g.fillStyle = '#f4ead2';
      g.font = `600 ${Math.round(14 * u)}px "Pixelify Sans", sans-serif`;
      g.textAlign = 'center';
      g.fillText('Antippen zum Starten', cx, Math.min(H - 12 * u, H * 0.78 + 60 * u));
      g.globalAlpha = 1;
    }
    if (t >= DUR) return end();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
