/**
 * Aussehen je Epoche (#90): Rasen, Halme, Baumkronen und Randfelsen. Vorher sahen alle Epochen
 * wie Lumera aus (gleiches Gras, gleiche violette Felsen, gleiche Bäume). Lumera (`over`) und
 * Dungeons haben keinen Eintrag und bleiben unverändert.
 * g: Grundfarben des Rasens · blade: [dunkle, helle] Halme · tree: [dunkel, mittel, hell, Rand]
 * · rock: [oben, unten] · fruit: Farbe der Früchte am dritten Baum (null = keine).
 */
export const LOOK = {
  storm: {
    g: ['#dbe6f0', '#d3dfeb'],
    blade: ['rgba(120,150,180,.4)', 'rgba(255,255,255,.6)'],
    tree: ['#2a4a52', '#3a626a', '#a8c8d4', '#152a32'],
    rock: ['#c6d4e2', '#5d7088'],
    fruit: null,
  },
  stone: {
    g: ['#4fb544', '#49ac40'],
    blade: ['rgba(20,80,25,.5)', 'rgba(190,240,140,.5)'],
    tree: ['#0f6a30', '#1b9142', '#4fcf5c', '#0a3a1e'],
    rock: ['#a7a1b8', '#5f5a78'],
    fruit: '#ff5a4a',
  },
  anti: {
    g: ['#a6bf5c', '#9fb756'],
    blade: ['rgba(80,90,30,.5)', 'rgba(240,235,160,.55)'],
    tree: ['#2e5a2a', '#3f7a34', '#86b25e', '#1c3818'],
    rock: ['#f1ece0', '#b9ae98'],
    fruit: '#3a2a4a',
  },
  sea: {
    g: ['#b9c47e', '#b1bc76'],
    blade: ['rgba(90,100,40,.5)', 'rgba(250,240,180,.6)'],
    tree: ['#2f7a4a', '#3d9a5a', '#93d27e', '#1c4a2c'],
    rock: ['#dcc48e', '#9a7e52'],
    fruit: null,
  },
  steam: {
    g: ['#6b7650', '#65704b'],
    blade: ['rgba(30,34,24,.55)', 'rgba(150,160,120,.4)'],
    tree: ['#3a4a2a', '#4f5f36', '#7a8a5a', '#22281a'],
    rock: ['#7a6560', '#3e3230'],
    fruit: null,
  },
  elec: {
    g: ['#5aa04c', '#559a48'],
    blade: ['rgba(30,80,30,.4)', 'rgba(200,240,160,.35)'],
    tree: ['#1f6a3a', '#2c8a4a', '#6ac070', '#123a22'],
    rock: ['#bdb8ae', '#7a766e'],
    fruit: null,
  },
  city: {
    g: ['#3b5a46', '#36543f'],
    blade: ['rgba(10,30,24,.55)', 'rgba(120,230,210,.28)'],
    tree: ['#1a3e34', '#255546', '#4f8f78', '#0c201a'],
    rock: ['#8e939c', '#50545e'],
    fruit: null,
  },
  space: {
    g: ['#4fae7a', '#49a674'],
    blade: ['rgba(20,80,60,.45)', 'rgba(180,255,230,.45)'],
    tree: ['#1a6a5a', '#22907a', '#5fd0b0', '#0e3a32'],
    rock: ['#a2acc0', '#4e586c'],
    fruit: '#ffe07a',
  },
};

/** Aussehen der Welt `w` (oder null für Lumera und Dungeons). */
export const lookOf = (w) => (w && LOOK[w.id]) || null;
