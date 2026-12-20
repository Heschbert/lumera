/**
 * Kurze Intro-Animation beim Öffnen der App (gut drei Sekunden, Antippen springt ans Ende):
 * Ein Funke steigt aus der Dunkelheit und wird zur Flamme, acht Flammen in den Farben
 * der Epochen entzünden sich im Kreis, dann leuchtet der Name auf und alles blendet in
 * den Titel über – erst nach Antippen (#70). Eigenes Canvas über dem Titelbildschirm, keine
 * Abhängigkeit vom Spiel. In automatisierten Tests entfällt sie.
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
  HOLD = DUR - 0.5;

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** Eine flackernde Flamme aus drei Schichten (Pixel-Look durch kleine Rechtecke). */
function flame(g, x, y, s, col, t, seed) {
  const f = (k) => 1 + Math.sin(t * (9 + k) + seed * 3.1 + k) * 0.12;
  g.save();
  g.translate(x, y);
  // Lichthof
  const halo = g.createRadialGradient(0, -s * 0.6, 0, 0, -s * 0.6, s * 3.2);
  halo.addColorStop(0, col + '66');
  halo.addColorStop(1, col + '00');
  g.fillStyle = halo;
  g.fillRect(-s * 3.2, -s * 3.8, s * 6.4, s * 6.4);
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
  if (!force && navigator.webdriver) return done();
  const cv = document.createElement('canvas');
  cv.id = 'intro';
  cv.setAttribute('aria-label', 'Lumera – Die acht Flammen');
  document.body.append(cv);
  // Drehhinweis erst nach dem Intro (#60)
  document.body.classList.add('introrun');
  const g = cv.getContext('2d');
  // Zeitleiste hält am Ende der Animation an, bis angetippt wird (#70);
  // Tippen vorher springt nur ans Ende, Tippen danach blendet zum Hauptmenü über.
  let t0 = null,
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
  const sparks = Array.from({ length: 40 }, (_, i) => ({
    a: (i / 40) * Math.PI * 2,
    r: Math.random(),
    v: 0.4 + Math.random() * 0.8,
  }));
  const frame = (ms) => {
    if (over) return;
    if (t0 === null) t0 = ms;
    raw = (ms - t0) / 1000;
    const t = go === null ? Math.min(HOLD, raw + jump) : HOLD + (raw - go);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = innerWidth,
      H = innerHeight;
    if (cv.width !== Math.round(W * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const u = Math.min(W, H) / 390;
    const cx = W / 2,
      cy = H * 0.44,
      R = Math.min(H * 0.22, W * 0.2);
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
    // 1) Funke steigt auf (0 – 0.9 s)
    const rise = ease(span(t, 0, 0.9));
    const fy = cy + (1 - rise) * H * 0.45;
    const grow = ease(span(t, 0.7, 1.5));
    const pulse = 1 + Math.sin(raw * 2.2) * 0.04;
    const mainS = (5 + grow * 25) * u * pulse;
    // aufsteigende Glut über der großen Flamme
    if (grow > 0) {
      g.fillStyle = '#ffcf7a';
      for (let i = 0; i < 26; i++) {
        const ph = (raw * 0.22 + i / 26) % 1;
        g.globalAlpha = fade * grow * (1 - ph) * 0.8;
        g.fillRect(
          cx + Math.sin(i * 12.9 + raw * 0.8) * (8 + ph * 40) * u,
          fy - ph * H * 0.42,
          (1 + (i % 3 === 0)) * 1.5 * u,
          (1 + (i % 3 === 0)) * 1.5 * u,
        );
      }
      g.globalAlpha = fade;
    }
    flame(g, cx, fy + mainS * 0.6, mainS, '#ffb84a', raw, 0);
    // 2) Acht Flammen entzünden sich auf einem echten Kreis, gleich weit auseinander (1.3 – 2.3 s)
    const ring = ease(span(t, 1.2, 2.2));
    if (ring > 0) {
      g.globalAlpha = fade * ring * 0.28;
      g.strokeStyle = '#e8c66a';
      g.lineWidth = 1.2 * u;
      g.beginPath();
      g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + ring * Math.PI * 2);
      g.stroke();
      g.globalAlpha = fade;
    }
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
    // Funkenregen beim Zünden
    const burst = span(t, 1.3, 2.6);
    if (burst > 0 && burst < 1) {
      g.fillStyle = '#ffe9a8';
      for (const s of sparks) {
        const d = (40 + s.r * 160) * u * ease(burst) * s.v;
        g.globalAlpha = fade * (1 - burst);
        g.fillRect(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d, 2 * u, 2 * u);
      }
      g.globalAlpha = fade;
    }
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
      g.shadowColor = 'rgba(255,170,60,.85)';
      g.shadowBlur = 26 * u;
      g.fillStyle = gold;
      g.fillText('LUMERA', cx, ny);
      g.shadowBlur = 0;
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
    // Aufforderung, sobald die Animation steht
    if (go === null && t >= HOLD) {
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
