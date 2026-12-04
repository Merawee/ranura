// Estelas de la tienda (2026-12-04, a petición del usuario). Se compran con monedas rosas.
// El id (texto) se guarda en store.trOwned y en store.cust[vehículo].trail: nunca cambiar ni reutilizar un id.
// Las 9 primeras son las de siempre: las dibuja el código antiguo de main.js (spec = null).
// Precio = 40 % del de un vehículo de la misma rareza (un 60 % más baratas). Precio -1 = solo en la ruleta.
// Solo son estéticas: no cambian la física.

export const TR_CATS = [
  { id: 'humo', name: 'Humos' }, { id: 'fuego', name: 'Fuego' }, { id: 'agua', name: 'Agua y hielo' },
  { id: 'luz', name: 'Luz y neón' }, { id: 'natura', name: 'Naturaleza' }, { id: 'fiesta', name: 'Fiesta' },
  { id: 'cosmos', name: 'Cosmos y magia' }, { id: 'leyenda', name: 'Leyendas' }, { id: 'diamante', name: '💎 Diamante' },
];

const C5 = ['#ff5d8f', '#ffd60a', '#4cc9f0', '#7dff9a', '#c77dff'];
// p: lista de sistemas de partículas. Campos: cols, sh (forma), tx (texto/emoji), rate (por s), life (s), sz (radio),
//   gr (tamaño final ×), sp (velocidad hacia atrás), spr (dispersión), wd (ancho de salida), wob (vaivén), rot (giro),
//   glow (suma de luz), a (opacidad), fl (se apaga al final), dr (solo al derrapar, como el humo), on (más con gas).
// r: cinta: cols (franjas), w / w2 (ancho nuevo / viejo), life, a, glow, wave (ondula), gap (entre franjas), hue (colores que giran).
const L = (id, name, cat, rar, price) => ({ id, name, cat, rar, price, s: null });
const T = (id, name, cat, rar, price, s) => ({ id, name, cat, rar, price, s });
// estelas de DIAMANTE: solo con diamantes (price -2), nunca en ruleta, cofres, ofertas ni pase
const D = (id, name, gems, s) => ({ id, name, cat: 'diamante', rar: 'diamante', price: -2, gems, dia: true, s });

export const TRAILS = [
  // las de siempre
  L('smoke', 'Humo', 'humo', 'comun', 190),
  L('dust', 'Polvo', 'humo', 'comun', 190),
  L('wake', 'Espuma', 'agua', 'comun', 230),
  L('contrail', 'Estela blanca', 'luz', 'comun', 270),
  L('bubbles', 'Burbujas', 'agua', 'especial', 450),
  L('spark', 'Chispas', 'fiesta', 'especial', 480),
  L('flame', 'Fuego', 'fuego', 'especial', 520),
  L('rainbow', 'Arcoíris', 'luz', 'super', 760),
  L('stars', 'Estrellas', 'cosmos', 'epico', 980),

  // Humos
  T('humo_negro', 'Humo negro', 'humo', 'comun', 230, { p: [{ cols: ['#2b2b2b', '#454545'], rate: 45, life: 0.8, sz: 3, gr: 3.5, sp: 25, spr: 25, a: 0.6, dr: true }] }),
  T('humo_rosa', 'Humo rosa', 'humo', 'comun', 270, { p: [{ cols: ['#ffb3d9', '#ff8fc7'], rate: 45, life: 0.75, sz: 3, gr: 3.5, sp: 25, spr: 25, a: 0.6, dr: true }] }),
  T('vapor', 'Vapor', 'humo', 'comun', 310, { p: [{ cols: ['#ffffff', '#dff6ff'], rate: 30, life: 0.6, sz: 2.5, gr: 4, sp: 20, spr: 20, a: 0.4 }] }),
  T('toxico', 'Humo tóxico', 'humo', 'especial', 560, { p: [{ cols: ['#7dff6a', '#3fbf2f', '#b6ff9e'], rate: 40, life: 0.8, sz: 3, gr: 3.5, sp: 20, spr: 25, a: 0.5 }] }),
  T('ceniza', 'Ceniza', 'humo', 'especial', 600, { p: [{ cols: ['#6c6c6c', '#9a9a9a', '#ff7a1a'], sh: 'sq', rate: 35, life: 0.9, sz: 1.3, gr: 0.7, sp: 20, spr: 45, rot: 6 }, { cols: ['#555'], rate: 15, life: 0.7, sz: 2.5, gr: 3, sp: 20, spr: 20, a: 0.35 }] }),
  T('niebla', 'Niebla violeta', 'humo', 'super', 820, { p: [{ cols: ['#c77dff', '#9d4edd', '#e0aaff'], rate: 45, life: 1, sz: 4, gr: 4, sp: 15, spr: 20, a: 0.45 }] }),
  T('humo_color', 'Humo de colores', 'humo', 'epico', 1000, { p: [{ cols: C5, rate: 55, life: 0.8, sz: 3.5, gr: 3.5, sp: 25, spr: 30, a: 0.55 }] }),
  T('tormenta', 'Nube de tormenta', 'humo', 'mitico', 5200, { p: [{ cols: ['#5c677d', '#33415c', '#7d8597'], rate: 45, life: 0.9, sz: 4, gr: 3.5, sp: 15, spr: 25, a: 0.6 }, { cols: ['#fff7a0', '#ffffff'], sh: 'bolt', rate: 7, life: 0.22, sz: 7, sp: 10, spr: 20, wd: 14, glow: true }] }),

  // Fuego
  T('brasas', 'Brasas', 'fuego', 'comun', 350, { p: [{ cols: ['#ff5a1f', '#ffb02e', '#ff2d00'], rate: 32, life: 0.7, sz: 1.6, gr: 0.4, sp: 25, spr: 50, glow: true }] }),
  T('llama_azul', 'Llama azul', 'fuego', 'especial', 560, { p: [{ cols: ['#e0f7ff', '#4cc9f0', '#1a63d6'], rate: 70, life: 0.28, sz: 4.5, gr: 0.25, sp: 30, spr: 30, on: true, glow: true }] }),
  T('llama_verde', 'Fuego verde', 'fuego', 'super', 860, { p: [{ cols: ['#eaffd0', '#7dff6a', '#1fa63a'], rate: 70, life: 0.3, sz: 4.5, gr: 0.25, sp: 30, spr: 30, on: true, glow: true }] }),
  T('soldar', 'Chispas de soldar', 'fuego', 'super', 780, { p: [{ cols: ['#fff3a0', '#ffd23f', '#ffffff'], sh: 'sq', rate: 55, life: 0.35, sz: 1, gr: 0.5, sp: 20, spr: 130, glow: true }] }),
  T('infierno', 'Infierno', 'fuego', 'epico', 1040, { p: [{ cols: ['#ffe066', '#ff7b00', '#d00000'], rate: 80, life: 0.35, sz: 6, gr: 0.3, sp: 35, spr: 35, wd: 10, on: true, glow: true }, { cols: ['#ff5a1f', '#ffb02e'], rate: 20, life: 0.8, sz: 1.4, gr: 0.4, sp: 20, spr: 60, glow: true }] }),
  T('plasma', 'Plasma', 'fuego', 'epico', 1090, { r: { cols: ['#ff5dff'], w: 5, w2: 1, life: 0.5, glow: true }, p: [{ cols: ['#ff9dff', '#ffffff'], rate: 25, life: 0.4, sz: 1.5, sp: 10, spr: 40, glow: true }] }),
  T('dragon', 'Aliento de dragón', 'fuego', 'mitico', 5600, { p: [{ cols: ['#fff3a0', '#ff9e00', '#ff3c00'], rate: 90, life: 0.45, sz: 7, gr: 0.3, sp: 60, spr: 40, wd: 12, on: true, glow: true }, { cols: ['#3d3d3d', '#5a5a5a'], rate: 25, life: 0.9, sz: 3, gr: 3.5, sp: 15, spr: 20, a: 0.5 }] }),
  T('fenix', 'Alas de fénix', 'fuego', 'legend', 7200, { r: { cols: ['#ffb02e', '#ff5a1f'], w: 6, w2: 1, life: 0.7, glow: true, wave: 4, gap: 6 }, p: [{ cols: ['#ffd23f', '#ff7b00', '#ff2d00'], sh: 'leaf', rate: 28, life: 0.9, sz: 2.6, gr: 0.5, sp: 20, spr: 50, rot: 4, wob: 4, glow: true }] }),

  // Agua y hielo
  T('gotas', 'Gotas', 'agua', 'comun', 310, { p: [{ cols: ['#7ec8e3', '#4cc9f0', '#bde0fe'], sh: 'drop', rate: 25, life: 0.7, sz: 2, gr: 0.6, sp: 25, spr: 35 }] }),
  T('nieve', 'Copos de nieve', 'agua', 'especial', 640, { p: [{ cols: ['#ffffff', '#dff6ff'], sh: 'flake', rate: 20, life: 1, sz: 3, sp: 15, spr: 30, rot: 2, wob: 6 }] }),
  T('escarcha', 'Escarcha', 'agua', 'especial', 600, { r: { cols: ['#bfe8ff'], w: 4, w2: 10, life: 0.8, a: 0.55 }, p: [{ cols: ['#ffffff', '#caf0f8'], sh: 'dia', rate: 15, life: 0.6, sz: 1.4, sp: 10, spr: 20, glow: true }] }),
  T('hielo', 'Cristales de hielo', 'agua', 'super', 900, { p: [{ cols: ['#e0fbff', '#90e0ef', '#48cae4'], sh: 'dia', rate: 24, life: 0.8, sz: 3, gr: 0.6, sp: 20, spr: 35, rot: 4, glow: true }] }),
  T('ola', 'Ola gigante', 'agua', 'epico', 960, { r: { cols: ['#ffffff', '#90e0ef', '#0096c7'], w: 6, w2: 16, life: 0.9, a: 0.5, gap: 5 }, p: [{ cols: ['#ffffff'], sh: 'ring', rate: 18, life: 0.6, sz: 1.6, gr: 1.6, sp: 25, spr: 40, a: 0.8 }] }),
  T('medusas', 'Medusas', 'agua', 'epico', -1, { p: [{ cols: ['#ff8fe0', '#c77dff', '#7df9ff'], sh: 'ring', rate: 12, life: 1.2, sz: 3, gr: 1.4, sp: 10, spr: 20, wob: 7, glow: true }] }),
  T('abismo', 'Abismo', 'agua', 'mitico', 4800, { r: { cols: ['#03045e', '#0077b6'], w: 8, w2: 14, life: 0.9, a: 0.6, gap: 5 }, p: [{ cols: ['#7df9ff', '#48cae4'], sh: 'ring', rate: 22, life: 0.9, sz: 1.5, gr: 1.6, sp: 15, spr: 35, wob: 3, glow: true }] }),

  // Luz y neón
  T('neon_rosa', 'Neón rosa', 'luz', 'comun', 380, { r: { cols: ['#ff5dc8'], w: 3, life: 0.6, glow: true } }),
  T('neon_cian', 'Neón cian', 'luz', 'comun', 380, { r: { cols: ['#3df2ff'], w: 3, life: 0.6, glow: true } }),
  T('neon_verde', 'Neón verde', 'luz', 'especial', 460, { r: { cols: ['#5dff7a'], w: 3, life: 0.7, glow: true } }),
  T('laser', 'Láser rojo', 'luz', 'especial', 520, { r: { cols: ['#ff1f3d', '#ff1f3d'], w: 1.6, life: 1, glow: true, gap: 9 } }),
  T('luciernagas', 'Luciérnagas', 'luz', 'super', 700, { p: [{ cols: ['#f6ff8a', '#d4ff5a', '#fff3a0'], rate: 14, life: 1.4, sz: 1.6, sp: 5, spr: 25, wob: 10, fl: true, glow: true }] }),
  T('disco', 'Bola de disco', 'luz', 'super', 880, { p: [{ cols: ['#ff5dc8', '#3df2ff', '#ffd60a', '#7dff9a', '#ffffff'], sh: 'sq', rate: 32, life: 0.8, sz: 2, sp: 20, spr: 40, rot: 5, glow: true }] }),
  T('rayos', 'Rayos', 'luz', 'epico', 1060, { r: { cols: ['#ffffff'], w: 1.5, life: 0.4, glow: true }, p: [{ cols: ['#fff7a0', '#bde0fe'], sh: 'bolt', rate: 18, life: 0.22, sz: 6, sp: 10, spr: 30, wd: 12, glow: true }] }),
  T('aurora', 'Aurora boreal', 'luz', 'mitico', 5400, { r: { cols: [0, 0, 0], hue: true, w: 4, w2: 8, life: 1.2, a: 0.7, wave: 4, gap: 5, glow: true } }),
  T('arco_neon', 'Arcoíris neón', 'luz', 'legend', 6400, { r: { cols: ['#ff2d55', '#ff9500', '#ffd60a', '#34c759', '#0a84ff', '#bf5af2'], w: 2.6, life: 1, glow: true, gap: 3 } }),

  // Naturaleza
  T('hierba', 'Hierba', 'natura', 'comun', 230, { p: [{ cols: ['#7dc95e', '#4f9d2d', '#a7c957'], sh: 'leaf', rate: 30, life: 0.5, sz: 1.6, sp: 20, spr: 55, rot: 6 }] }),
  T('arena', 'Arena', 'natura', 'comun', 270, { p: [{ cols: ['#e9c46a', '#d4a373', '#f4e1a1'], rate: 60, life: 0.6, sz: 1, gr: 2, sp: 25, spr: 50, a: 0.8, dr: true }] }),
  T('hojas', 'Hojas de otoño', 'natura', 'comun', 350, { p: [{ cols: ['#e76f51', '#f4a261', '#e9c46a', '#bc6c25'], sh: 'leaf', rate: 16, life: 1.1, sz: 3, sp: 15, spr: 30, rot: 5, wob: 8 }] }),
  T('polen', 'Polen dorado', 'natura', 'especial', 500, { p: [{ cols: ['#ffe066', '#ffd23f'], rate: 30, life: 1, sz: 1, sp: 8, spr: 25, wob: 5, glow: true }] }),
  T('petalos', 'Pétalos de sakura', 'natura', 'especial', 620, { p: [{ cols: ['#ffc8dd', '#ffafcc', '#fff0f6'], sh: 'petal', rate: 18, life: 1.3, sz: 2.4, sp: 12, spr: 30, rot: 4, wob: 9 }] }),
  T('flores', 'Flores', 'natura', 'super', 840, { p: [{ tx: ['🌸', '🌼', '🌺'], cols: ['#fff'], rate: 9, life: 1.1, sz: 4, sp: 10, spr: 25, rot: 2, fl: true }] }),
  T('mariposas', 'Mariposas', 'natura', 'epico', 1020, { p: [{ tx: ['🦋'], cols: ['#fff'], rate: 6, life: 1.5, sz: 5, sp: 10, spr: 20, wob: 12, fl: true }] }),
  T('selva', 'Selva', 'natura', 'mitico', 5000, { r: { cols: ['#2d6a4f', '#52b788'], w: 3, life: 0.7, wave: 5, gap: 4 }, p: [{ cols: ['#74c69d', '#40916c', '#b7e4c7'], sh: 'leaf', rate: 30, life: 1, sz: 2.8, sp: 15, spr: 40, rot: 5, wob: 8 }, { tx: ['🌿', '🍃'], cols: ['#fff'], rate: 5, life: 1.2, sz: 4, sp: 10, spr: 20, rot: 2, fl: true }] }),

  // Fiesta
  T('confeti', 'Confeti', 'fiesta', 'comun', 380, { p: [{ cols: C5, sh: 'sq', rate: 40, life: 0.9, sz: 1.6, sp: 20, spr: 60, rot: 10, wob: 4 }] }),
  T('caramelos', 'Caramelos', 'fiesta', 'especial', 540, { p: [{ tx: ['🍬', '🍭'], cols: ['#fff'], rate: 8, life: 1, sz: 4, sp: 15, spr: 30, rot: 3, fl: true }] }),
  T('corazones', 'Corazones', 'fiesta', 'especial', 580, { p: [{ cols: ['#ff4d6d', '#ff8fab', '#ff5dc8'], sh: 'heart', rate: 16, life: 1, sz: 3, sp: 15, spr: 25, wob: 5 }] }),
  T('notas', 'Notas musicales', 'fiesta', 'super', 720, { p: [{ tx: ['♪', '♫', '♬'], cols: ['#ffffff', '#ffd60a', '#ff8fab'], rate: 10, life: 1.1, sz: 4, sp: 12, spr: 25, wob: 6, fl: true }] }),
  T('serpentina', 'Serpentinas', 'fiesta', 'super', 800, { r: { cols: ['#ff5d8f', '#ffd60a', '#4cc9f0'], w: 2.4, life: 0.8, wave: 6, gap: 4 } }),
  T('purpurina', 'Purpurina', 'fiesta', 'epico', 980, { p: [{ cols: ['#ffd700', '#ff8fe0', '#ffffff', '#c77dff'], sh: 'spark', rate: 50, life: 0.7, sz: 1.8, sp: 15, spr: 35, glow: true }] }),
  T('pizza', 'Lluvia de pizza', 'fiesta', 'epico', -1, { p: [{ tx: ['🍕', '🍔', '🍟'], cols: ['#fff'], rate: 8, life: 1.1, sz: 4.5, sp: 15, spr: 30, rot: 3, fl: true }] }),
  T('globos', 'Globos', 'fiesta', 'mitico', -1, { p: [{ tx: ['🎈'], cols: ['#fff'], rate: 5, life: 1.6, sz: 6, sp: 2, spr: 15, wob: 8, fl: true }] }),
  T('fuegos', 'Fuegos artificiales', 'fiesta', 'mitico', 5000, { p: [{ cols: C5, rate: 30, life: 0.7, sz: 1.6, gr: 0.5, sp: 0, spr: 170, glow: true }, { cols: ['#ffffff', '#fff3a0'], sh: 'spark', rate: 10, life: 0.5, sz: 3, sp: 10, spr: 40, glow: true }] }),

  // Cosmos y magia
  T('polvo_hada', 'Polvo de hada', 'cosmos', 'especial', 620, { p: [{ cols: ['#e0aaff', '#ffffff', '#a0f0ff'], sh: 'spark', rate: 30, life: 0.8, sz: 1.8, sp: 10, spr: 25, wob: 4, glow: true }] }),
  T('cometa', 'Cola de cometa', 'cosmos', 'super', 900, { r: { cols: ['#bde0fe'], w: 8, w2: 0.5, life: 0.7, glow: true }, p: [{ cols: ['#ffffff', '#bde0fe'], sh: 'star', rate: 14, life: 0.6, sz: 1.6, sp: 15, spr: 25, glow: true }] }),
  T('galaxia', 'Galaxia', 'cosmos', 'epico', 1080, { r: { cols: ['#5a189a', '#3a0ca3', '#7209b7'], w: 5, w2: 12, life: 1, a: 0.55, gap: 4, glow: true }, p: [{ cols: ['#ffffff', '#ffd6ff', '#bde0fe'], rate: 30, life: 1, sz: 0.9, sp: 8, spr: 30, fl: true, glow: true }] }),
  T('runas', 'Runas', 'cosmos', 'epico', 1000, { p: [{ tx: ['ᚠ', 'ᚱ', 'ᛟ', 'ᚦ', 'ᛉ', 'ᛞ'], cols: ['#7df9ff', '#b8f2ff'], rate: 10, life: 1.1, sz: 4, sp: 10, spr: 20, wob: 4, fl: true, glow: true }] }),
  T('fantasmas', 'Fantasmas', 'cosmos', 'mitico', 4800, { p: [{ tx: ['👻'], cols: ['#fff'], rate: 5, life: 1.4, sz: 5, sp: 8, spr: 20, wob: 10, a: 0.8, fl: true }, { cols: ['#e9ecef'], rate: 20, life: 0.8, sz: 2.5, gr: 3, sp: 15, spr: 20, a: 0.3 }] }),
  T('agujero', 'Agujero negro', 'cosmos', 'mitico', 5800, { r: { cols: ['#10002b'], w: 9, w2: 3, life: 0.9, a: 0.75 }, p: [{ cols: ['#9d4edd', '#c77dff', '#ff5dff'], sh: 'ring', rate: 20, life: 0.7, sz: 1.5, gr: 3, sp: 10, spr: 15, glow: true }] }),
  T('planetas', 'Planetas', 'cosmos', 'legend', 6800, { r: { cols: ['#3a0ca3'], w: 6, w2: 12, life: 0.9, a: 0.4, glow: true }, p: [{ tx: ['🪐', '🌍', '🌙', '⭐'], cols: ['#fff'], rate: 6, life: 1.3, sz: 5, sp: 8, spr: 20, rot: 1, fl: true }, { cols: ['#ffffff'], rate: 25, life: 0.9, sz: 0.8, sp: 5, spr: 30, glow: true }] }),

  // Leyendas
  T('oro', 'Oro líquido', 'leyenda', 'mitico', 5600, { r: { cols: ['#ffd23f', '#ffb703'], w: 5, w2: 2, life: 0.8, glow: true, gap: 3 }, p: [{ cols: ['#ffd23f', '#ffe680'], sh: 'coin', rate: 14, life: 0.8, sz: 2.4, sp: 20, spr: 40, rot: 3 }] }),
  T('calaveras', 'Calaveras', 'leyenda', 'mitico', 5200, { p: [{ tx: ['💀', '☠️'], cols: ['#fff'], rate: 7, life: 1.1, sz: 4.5, sp: 12, spr: 25, rot: 2, fl: true }, { cols: ['#1b1b1b', '#3c3c3c'], rate: 30, life: 0.8, sz: 3, gr: 3.5, sp: 15, spr: 20, a: 0.5 }] }),
  T('arco_doble', 'Arcoíris doble', 'leyenda', 'mitico', 6000, { r: { cols: ['#ff2d55', '#ff9500', '#ffd60a', '#34c759', '#0a84ff', '#bf5af2', '#ff2d55', '#ff9500', '#ffd60a', '#34c759'], w: 2.6, life: 1.1, gap: 2.6, wave: 3 } }),
  T('unicornio', 'Unicornio', 'leyenda', 'legend', 6800, { r: { cols: ['#ff8fab', '#ffd60a', '#7dff9a', '#4cc9f0', '#c77dff'], w: 2.4, life: 0.9, gap: 2.6, glow: true }, p: [{ tx: ['✨', '🦄'], cols: ['#fff'], rate: 7, life: 1.1, sz: 4, sp: 10, spr: 25, wob: 5, fl: true }] }),
  T('corona', 'Corona real', 'leyenda', 'legend', 7000, { p: [{ tx: ['👑'], cols: ['#fff'], rate: 5, life: 1.2, sz: 5, sp: 10, spr: 20, rot: 1.5, fl: true }, { cols: ['#ffd700', '#fff3a0'], sh: 'spark', rate: 35, life: 0.7, sz: 2, sp: 15, spr: 35, glow: true }] }),
  T('rayo_divino', 'Rayo divino', 'leyenda', 'legend', 7400, { r: { cols: ['#ffffff'], w: 10, w2: 2, life: 0.8, glow: true }, p: [{ cols: ['#ffd700', '#fff7a0'], sh: 'bolt', rate: 14, life: 0.25, sz: 7, sp: 10, spr: 30, wd: 16, glow: true }, { cols: ['#ffffff'], sh: 'spark', rate: 20, life: 0.6, sz: 1.8, sp: 10, spr: 30, glow: true }] }),
  T('diamantes', 'Diamantes', 'leyenda', 'legend', 7600, { p: [{ tx: ['💎'], cols: ['#fff'], rate: 8, life: 1.1, sz: 4, sp: 12, spr: 25, rot: 2.5, fl: true }, { cols: ['#ffffff', '#a0f0ff'], sh: 'spark', rate: 30, life: 0.6, sz: 1.8, sp: 10, spr: 35, glow: true }] }),
  // 💎 Diamante (2026-12-04): varias capas a la vez (cinta + partículas + destellos). Ids fijos: nunca cambiarlos.
  D('dia_prisma', 'Prisma', 15, { r: { cols: ['#ff2d55', '#ffd60a', '#34c759', '#0a84ff', '#bf5af2'], w: 3, w2: 0.6, life: 1, gap: 2.4, glow: true, hue: true },
    p: [{ cols: ['#ffffff', '#bdf3ff'], sh: 'dia', rate: 26, life: 0.8, sz: 2.6, gr: 0.4, sp: 15, spr: 40, rot: 5, glow: true }, { cols: ['#ffffff'], sh: 'spark', rate: 18, life: 0.5, sz: 2.4, sp: 5, spr: 50, glow: true }] }),
  D('dia_rubi', 'Lluvia de rubíes', 18, { r: { cols: ['#ff2d55', '#ff8fab'], w: 6, w2: 1, life: 0.8, glow: true, gap: 4, wave: 2 },
    p: [{ cols: ['#ff2d55', '#ff4d6d', '#ffb3c1'], sh: 'dia', rate: 30, life: 1, sz: 3.2, gr: 0.5, sp: 20, spr: 50, rot: 4, glow: true }, { tx: ['❤️‍🔥', '💎'], cols: ['#fff'], rate: 4, life: 1.1, sz: 4, sp: 10, spr: 25, rot: 2, fl: true }] }),
  D('dia_aurora', 'Aurora boreal', 20, { r: { cols: ['#7dff9a', '#4cc9f0', '#c77dff', '#ff5dff'], w: 7, w2: 14, life: 1.4, a: 0.55, gap: 4, wave: 6, glow: true, hue: true },
    p: [{ cols: ['#e0aaff', '#ffffff', '#7df9ff'], sh: 'star', rate: 14, life: 1.2, sz: 2.4, sp: 6, spr: 30, rot: 2, wob: 4, glow: true }] }),
  D('dia_galaxia', 'Polvo de galaxia', 20, { r: { cols: ['#240046', '#5a189a', '#9d4edd'], w: 9, w2: 16, life: 1.2, a: 0.7, gap: 3 },
    p: [{ cols: ['#ffffff', '#fff3a0', '#a0f0ff'], sh: 'star', rate: 30, life: 1.2, sz: 2.2, gr: 0.4, sp: 5, spr: 35, rot: 3, glow: true },
      { cols: ['#c77dff', '#7df9ff'], sh: 'ring', rate: 10, life: 0.9, sz: 1.5, gr: 3, sp: 5, spr: 20, glow: true }] }),
  D('dia_cristal', 'Lluvia de cristal', 25, { r: { cols: ['#ffffff'], w: 8, w2: 1, life: 0.9, glow: true },
    p: [{ cols: ['#ffffff', '#caf0f8', '#9be7ff', '#ffe0f0'], sh: 'dia', rate: 40, life: 1.1, sz: 3.6, gr: 0.3, sp: 20, spr: 60, rot: 6, glow: true },
      { tx: ['💎'], cols: ['#fff'], rate: 6, life: 1.2, sz: 4.5, sp: 10, spr: 30, rot: 2.5, fl: true }, { cols: ['#ffffff'], sh: 'spark', rate: 25, life: 0.4, sz: 3, sp: 0, spr: 70, glow: true }] }),
  D('dia_eclipse', 'Eclipse dorado', 25, { r: { cols: ['#1b1035', '#ffd700', '#1b1035'], w: 5, w2: 10, life: 1.1, a: 0.85, gap: 3.5, wave: 3 },
    p: [{ cols: ['#ffd700', '#fff3a0'], sh: 'ring', rate: 16, life: 0.9, sz: 2, gr: 2.6, sp: 8, spr: 25, glow: true },
      { cols: ['#c77dff', '#ffd700', '#ffffff'], sh: 'spark', rate: 30, life: 0.7, sz: 2.2, sp: 10, spr: 45, glow: true }] }),
  T('billetes', 'Lluvia de billetes', 'leyenda', 'legend', 8000, { p: [{ tx: ['💵', '💸', '💰'], cols: ['#fff'], rate: 10, life: 1.3, sz: 4.5, sp: 12, spr: 30, rot: 3, wob: 6, fl: true }, { cols: ['#ffd23f'], sh: 'coin', rate: 10, life: 0.8, sz: 2, sp: 20, spr: 40, rot: 3 }] }),
];
export const TR_MAP = Object.fromEntries(TRAILS.map((t) => [t.id, t]));
export const LEGACY_TR = new Set(TRAILS.filter((t) => !t.s).map((t) => t.id));

// ---------- motor de las estelas nuevas ----------
const TAU = Math.PI * 2;
// estado por entidad: { pts: [], parts: [], acc: 0, accs: [] } (lo crea main.js)
export function trailSim(tr, s, bx, by, ang, v, drift, on, now, dt, ghost) {
  if (s.r && v > 20) tr.pts.push({ x: bx, y: by, t: now });
  const rl = s.r ? s.r.life : 0;
  while (tr.pts.length && now - tr.pts[0].t > rl) tr.pts.shift();
  if (ghost || !s.p) return;
  tr.accs ||= [];
  const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
  s.p.forEach((p, k) => {
    let rate = v > 30 ? p.rate : 0;
    if (p.dr) rate = drift > 0.04 ? p.rate : on && v < 200 ? p.rate * 0.25 : v > 30 ? p.rate * 0.12 : 0;
    else if (p.on) rate = on ? p.rate : v > 60 ? p.rate * 0.25 : 0;
    tr.accs[k] = (tr.accs[k] || 0) + rate * dt;
    while (tr.accs[k] >= 1) {
      tr.accs[k]--;
      const j = (Math.random() - 0.5) * (p.wd ?? 6), sp = p.sp ?? 30, spr = p.spr ?? 30;
      tr.parts.push({ k, x: bx + nx * j, y: by + ny * j, vx: -ca * sp + (Math.random() - 0.5) * spr, vy: -sa * sp + (Math.random() - 0.5) * spr,
        t: now, c: p.cols[(Math.random() * p.cols.length) | 0], s: 0.7 + Math.random() * 0.6, r: Math.random() * TAU, w: Math.random() * TAU, nx, ny,
        e: p.tx ? p.tx[(Math.random() * p.tx.length) | 0] : 0 });
    }
  });
  if (tr.parts.length > 220) tr.parts.splice(0, tr.parts.length - 220);
}
function shape(c, sh, r) {
  switch (sh) {
    case 'sq': c.fillRect(-r, -r, 2 * r, 2 * r); break;
    case 'ring': c.lineWidth = Math.max(0.7, r * 0.35); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); break;
    case 'star': c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); break;
    case 'spark': c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.3, -r * 0.3); c.lineTo(r, 0); c.lineTo(r * 0.3, r * 0.3); c.lineTo(0, r); c.lineTo(-r * 0.3, r * 0.3); c.lineTo(-r, 0); c.lineTo(-r * 0.3, -r * 0.3); c.closePath(); c.fill(); break;
    case 'heart': c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.6, -r * 1.2, 0, -r * 0.45); c.bezierCurveTo(r * 0.6, -r * 1.2, r * 1.4, -r * 0.1, 0, r * 0.9); c.fill(); break;
    case 'dia': c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(r * 0.8, 0); c.lineTo(0, r * 1.3); c.lineTo(-r * 0.8, 0); c.closePath(); c.fill(); break;
    case 'leaf': c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 0.6, 0, 0, TAU); c.fill(); break;
    case 'petal': c.beginPath(); c.ellipse(0, 0, r, r * 0.55, 0, 0, TAU); c.fill(); break;
    case 'drop': c.beginPath(); c.arc(0, r * 0.3, r * 0.7, 0, Math.PI); c.lineTo(0, -r * 1.2); c.closePath(); c.fill(); break;
    case 'flake': c.lineWidth = Math.max(0.6, r * 0.22); c.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); } c.stroke(); break;
    case 'bolt': c.lineWidth = Math.max(0.8, r * 0.22); c.beginPath(); c.moveTo(-r, -r * 0.2); c.lineTo(-r * 0.3, r * 0.35); c.lineTo(r * 0.2, -r * 0.35); c.lineTo(r, r * 0.2); c.stroke(); break;
    case 'coin': c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(150,90,0,.6)'; c.lineWidth = r * 0.25; c.beginPath(); c.arc(0, 0, r * 0.6, 0, TAU); c.stroke(); break;
    default: c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  }
}
function ribbon(c, pts, r, now) {
  const n = r.cols.length, w2 = r.w2 ?? r.w, gap = r.gap ?? 3;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (r.glow) c.globalCompositeOperation = 'lighter';
  for (let pass = r.glow ? 0 : 1; pass < 2; pass++) {
    for (let k = 0; k < n; k++) {
      const o0 = (k - (n - 1) / 2) * gap;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], u = Math.max(0, 1 - (now - b.t) / r.life);
        const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        const oa = o0 + (r.wave ? Math.sin(a.t * 14) * r.wave : 0), ob = o0 + (r.wave ? Math.sin(b.t * 14) * r.wave : 0);
        const w = w2 + (r.w - w2) * u;
        c.lineWidth = pass === 0 ? w * 2.6 : w;
        c.globalAlpha = (r.a ?? 0.9) * u * (pass === 0 ? 0.25 : 1);
        c.strokeStyle = r.hue ? `hsl(${(b.t * 90 + k * 55) % 360},100%,60%)` : r.cols[k];
        c.beginPath(); c.moveTo(a.x + nx * oa, a.y + ny * oa); c.lineTo(b.x + nx * ob, b.y + ny * ob); c.stroke();
      }
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
export function trailDraw(c, tr, s, now) {
  if (s.r && tr.pts.length > 1) ribbon(c, tr.pts, s.r, now);
  if (!s.p) return;
  const keep = [];
  for (const q of tr.parts) {
    const p = s.p[q.k], age = now - q.t;
    if (!p || age > p.life || age < 0) continue;
    keep.push(q);
    const u = age / p.life, wob = p.wob ? Math.sin(age * 7 + q.w) * p.wob : 0;
    const x = q.x + q.vx * age + q.nx * wob, y = q.y + q.vy * age + q.ny * wob;
    const r = (p.sz ?? 2) * q.s * (1 + ((p.gr ?? 1) - 1) * u);
    c.globalAlpha = Math.max(0, (p.a ?? 1) * (p.fl ? (u < 0.6 ? 1 : (1 - u) / 0.4) : 1 - u));
    c.globalCompositeOperation = p.glow ? 'lighter' : 'source-over';
    c.fillStyle = c.strokeStyle = q.c;
    if (p.tx) {
      c.save(); c.translate(x, y); if (p.rot) c.rotate(Math.sin(q.r) * 0.5 + age * p.rot * 0.3);
      c.font = `${Math.max(4, Math.round(r * 2.4))}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.e, 0, 0);
      c.restore();
    } else if (!p.sh) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    else { c.save(); c.translate(x, y); c.rotate(q.r + age * (p.rot || 0)); shape(c, p.sh, r); c.restore(); }
  }
  tr.parts = keep; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
