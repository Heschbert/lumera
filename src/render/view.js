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
  bRect = null;

export function readLayout() {
  const sa = getComputedStyle(document.getElementById('sa'));
  hudL = parseFloat(sa.paddingLeft) || 0;
  hudT = parseFloat(sa.paddingTop) || 0;
  const r = document.getElementById('bB').getBoundingClientRect();
  bRect = r.width ? { x: r.left + r.width / 2, y: r.top } : null;
}

export function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, view.dprCap);
  view.vigC = null;
  const w = innerWidth,
    h = innerHeight;
  cv.width = Math.round(w * DPR);
  cv.height = Math.round(h * DPR);
  cv.style.width = w + 'px';
  cv.style.height = h + 'px';
  SC = Math.min(cv.height / (12 * TS), cv.width / (15 * TS));
  VW = cv.width / SC;
  VH = cv.height / SC;
  lightC.width = cv.width;
  lightC.height = cv.height;
}

export const lightC = document.createElement('canvas'),
  lx = lightC.getContext('2d');

addEventListener('resize', () => {
  resize();
  setTimeout(readLayout, 50);
});
