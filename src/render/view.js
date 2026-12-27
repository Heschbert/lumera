/** Canvas, Skalierung und Bildschirm-Layout (Safe Area auf dem iPhone). */
import { TS } from '../core/config.js';

/** Veränderliche Darstellungs-Werte (Skalierung, Auflösung, Layout). */
export const view = {
  OUTL: false,
  dprCap: 2,
  vigC: null,
  /** Geglättete Bildrate, wird auf der Karte angezeigt. */
  fps: 60,
};

export const cv = document.getElementById('c');

export const cx = cv.getContext('2d');

export let SC = 3,
  VW = 300,
  VH = 180,
  DPR = 1;

export let hudL = 0,
  hudT = 0,
  hudR = 0;

export function readLayout() {
  const sa = getComputedStyle(document.getElementById('sa'));
  hudL = parseFloat(sa.paddingLeft) || 0;
  hudT = parseFloat(sa.paddingTop) || 0;
  hudR = parseFloat(sa.paddingRight) || 0;
}

/** Maßstab ohne Szenen-Zoom (für zwischengespeicherte Grafiken) und der Zoom selbst. */
export let SC0 = 3;
let zoom = 1;

function applyZoom() {
  SC = SC0 * zoom;
  VW = cv.width / SC;
  VH = cv.height / SC;
}

/** Szenen rücken näher heran (game/camera.js): in Richtung `z`, sanft; ab `dt` 1 sofort. */
export function setZoom(z, dt) {
  if (z === zoom) return;
  zoom = dt >= 1 || Math.abs(z - zoom) < 0.0008 ? z : zoom + (z - zoom) * Math.min(1, dt * 3.2);
  applyZoom();
}

export function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, view.dprCap);
  view.vigC = null;
  const w = innerWidth,
    h = innerHeight;
  sizeW = w;
  sizeH = h;
  cv.width = Math.round(w * DPR);
  cv.height = Math.round(h * DPR);
  cv.style.width = w + 'px';
  cv.style.height = h + 'px';
  SC0 = Math.min(cv.height / (12 * TS), cv.width / (15 * TS));
  applyZoom();
  // Lichtebene in Viertelauflösung: weiche Verläufe sehen gleich aus, kostet ein Sechzehntel
  lightC.width = Math.ceil(cv.width / LIGHT_DIV);
  lightC.height = Math.ceil(cv.height / LIGHT_DIV);
}

/** Verkleinerung der Lichtebene gegenüber der Leinwand. */
export const LIGHT_DIV = 4;

let sizeW = 0,
  sizeH = 0;

/**
 * Hält Bild und Fenster deckungsgleich (iOS, #28/#42/#45): Nach Dialog, Menü, Tastatur oder
 * Kinobalken kann Safari die Seite verschieben (scrollX/scrollY) oder die Fenstergröße ändern, ohne
 * dass ein `resize` ankommt – dann steht das Bild oben verrutscht oder rechts ist schwarz.
 * Wird in jedem Bild aufgerufen und kostet nur zwei Vergleiche.
 */
/**
 * Volle Bildschirmhöhe für Vollbild-Ebenen (Intro, Drehhinweis), #79: Als installierte Web-App
 * meldet iOS im Hochformat eine um die Statusleiste kleinere Fensterhöhe – unten bliebe ein
 * schwarzer Balken. Dann gilt die echte Bildschirmhöhe.
 */
let fullH = 0,
  seeH = 0;
function syncFullHeight() {
  const portrait = innerHeight > innerWidth;
  const h = navigator.standalone && portrait ? Math.max(innerHeight, screen.height) : innerHeight;
  // Sichtbare Höhe über der Tastatur (Meldefenster, #142); ohne Tastatur die volle
  const v = window.visualViewport?.height || h,
    see = v < innerHeight * 0.85 ? Math.round(v) : h;
  if (see !== seeH) {
    seeH = see;
    document.documentElement.style.setProperty('--seeh', see + 'px');
  }
  if (h === fullH) return;
  fullH = h;
  document.documentElement.style.setProperty('--fullh', h + 'px');
}

export function syncViewport() {
  syncFullHeight();
  if (window.scrollX || window.scrollY) scrollTo(0, 0);
  if (innerWidth !== sizeW || innerHeight !== sizeH) {
    resize();
    setTimeout(readLayout, 50);
  }
}

export const lightC = document.createElement('canvas'),
  lx = lightC.getContext('2d');

for (const ev of ['orientationchange', 'pageshow', 'focus'])
  addEventListener(ev, () => setTimeout(syncViewport, 60));
document.addEventListener('visibilitychange', () => setTimeout(syncViewport, 60));
if (window.visualViewport) window.visualViewport.addEventListener('resize', syncViewport);
addEventListener('scroll', () => scrollTo(0, 0));

addEventListener('resize', () => {
  resize();
  setTimeout(readLayout, 50);
});
