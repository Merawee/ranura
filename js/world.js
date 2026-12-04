// Mundo low-poly alrededor del circuito: islas con acantilados sobre agua,
// árboles y rocas, puentes en los cruces y semáforo de salida.
// El suelo se pinta por trozos (CH unidades) y se cachea.
import { W, LANE, DS, mulberry32, hashStr } from './track.js?v=20261205a';

export const CH = 320;

export const THEMES = [
  { id: 'bosque', name: 'Bosque', water: '#2b96ef', wave: 'rgba(255,255,255,.28)', land: '#46b94b', land2: '#3dab44', cliff: '#a8764a', cliff2: '#7d532f',
    flora: ['pine', 'pine', 'pine', 'pine', 'rock', 'bush'], density: 0.5, fill: 14, t1: '#1c8338', t2: '#2fa94d', t3: '#4cc463', r1: '#8f8a84', r2: '#b9b3ab',
    names: ['Pinar del Lago', 'Bosque Alto', 'Ría Esmeralda', 'Valle Verde', 'Sierra Pinar', 'Lago Sereno'] },
  { id: 'nieve', name: 'Nieve', water: '#5db8ea', wave: 'rgba(255,255,255,.4)', land: '#eef3f8', land2: '#e1eaf2', cliff: '#a3b6c8', cliff2: '#7890a6',
    flora: ['snowpine', 'snowpine', 'snowpine', 'rock'], density: 0.45, fill: 26, t1: '#24614f', t2: '#357f69', t3: '#ffffff', r1: '#8c99a6', r2: '#c4ced8',
    names: ['Cumbre Helada', 'Glaciar Azul', 'Pico Nevado', 'Fiordo Blanco', 'Valle Escarcha'] },
  { id: 'desierto', name: 'Desierto', water: '#27c3c0', wave: 'rgba(255,255,255,.35)', land: '#efc679', land2: '#e5b867', cliff: '#c8693a', cliff2: '#9a4a26',
    flora: ['cactus', 'cactus', 'rock', 'rock', 'bush'], density: 0.3, fill: 70, t1: '#3d9549', t2: '#5bb65d', t3: '#7fd17a', r1: '#b5683d', r2: '#d98b55',
    names: ['Cañón Rojo', 'Oasis Dorado', 'Duna Alta', 'Mesa Seca', 'Arena Viva'] },
  { id: 'tropico', name: 'Trópico', water: '#19bedf', wave: 'rgba(255,255,255,.4)', land: '#5fcb5a', land2: '#55bd50', cliff: '#f3dba0', cliff2: '#d9bb78',
    flora: ['palm', 'palm', 'palm', 'bush', 'rock'], density: 0.42, fill: 4, t1: '#1f9447', t2: '#33b75a', t3: '#62d27a', r1: '#9e968d', r2: '#c9c0b4',
    names: ['Isla Coral', 'Bahía Turquesa', 'Cayo Palmera', 'Laguna Azul', 'Atolón'] },
  { id: 'otono', name: 'Otoño', water: '#3592de', wave: 'rgba(255,255,255,.3)', land: '#9cc24e', land2: '#90b545', cliff: '#a06b43', cliff2: '#774c2c',
    flora: ['round', 'round', 'round', 'pine', 'rock'], density: 0.5, fill: 26, t1: '#c9551f', t2: '#ec8a32', t3: '#f6c453', r1: '#8f8a84', r2: '#b9b3ab',
    names: ['Arboleda Ocre', 'Valle Dorado', 'Colina Cobre', 'Hayedo', 'Bosque Ámbar'] },
  { id: 'volcan', name: 'Volcán', water: '#ff6a1c', wave: 'rgba(255,214,80,.55)', land: '#5a5262', land2: '#514959', cliff: '#2f2934', cliff2: '#1d1821',
    flora: ['rock', 'rock', 'dead', 'crystal'], density: 0.35, fill: 50, t1: '#3a3340', t2: '#4b4252', t3: '#7de3ff', r1: '#3b3540', r2: '#5d5466',
    names: ['Cráter Ígneo', 'Río de Lava', 'Ceniza Negra', 'La Fragua', 'Magma'] },
];
const ASPHALT = '#3a3c43', EDGE = '#2b2d33', LINE = '#f3c843';

// ruido de valores suave en [0,1]
function noise2(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function blob(rng, x, y, r, k = 11) {
  const v = [], a0 = rng() * 6.283;
  for (let i = 0; i < k; i++) { const a = a0 + (i / k) * 6.283, rr = r * (0.86 + rng() * 0.26); v.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  return { x, y, r, v };
}

export function buildWorld(t) {
  const base = hashStr(t.dayId) % THEMES.length;
  const ti = t.mode === 'pro' ? (base + 1 + (hashStr(t.dayId + 'p') % (THEMES.length - 1))) % THEMES.length : base;
  const th = THEMES[ti];
  const rng = mulberry32(t.seed ^ 0x5eed);
  const name = th.names[Math.floor(rng() * th.names.length)];
  const n = t.n, pts = t.pts;

  // rejilla de puntos de la pista para medir distancias
  const TG = 80, tgrid = new Map(), tk = (x, y) => x * 100003 + y;
  for (let i = 0; i < n; i += 3) {
    const p = pts[i], k = tk(Math.floor(p.x / TG), Math.floor(p.y / TG));
    let a = tgrid.get(k); if (!a) tgrid.set(k, (a = [])); a.push(p);
  }
  const trackDist = (x, y) => {
    const cx = Math.floor(x / TG), cy = Math.floor(y / TG); let m = 1e9;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const a = tgrid.get(tk(cx + dx, cy + dy)); if (!a) continue;
      for (const p of a) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < m) m = d; }
    }
    return Math.sqrt(m);
  };

  // tierra: manchas a lo largo de la pista + rellenos sueltos
  const blobs = [];
  for (let i = 0; i < n; i += 40) {
    const p = pts[i], o = (rng() - 0.5) * 70;
    blobs.push(blob(rng, p.x - t.ty[i] * o, p.y + t.tx[i] * o, 150 + rng() * 120));
  }
  const b = t.box, M = 260;
  for (let k = 0; k < th.fill; k++) {
    const x = b.x0 - M + rng() * (b.x1 - b.x0 + 2 * M), y = b.y0 - M + rng() * (b.y1 - b.y0 + 2 * M);
    if (trackDist(x, y) < 520) blobs.push(blob(rng, x, y, 140 + rng() * 170));
  }
  const BG = 300, bgrid = new Map();
  for (const bl of blobs) {
    for (let cx = Math.floor((bl.x - bl.r) / BG); cx <= Math.floor((bl.x + bl.r) / BG); cx++)
      for (let cy = Math.floor((bl.y - bl.r) / BG); cy <= Math.floor((bl.y + bl.r) / BG); cy++) {
        const k = tk(cx, cy); let a = bgrid.get(k); if (!a) bgrid.set(k, (a = [])); a.push(bl);
      }
  }
  const inLand = (x, y, m) => {
    const a = bgrid.get(tk(Math.floor(x / BG), Math.floor(y / BG))); if (!a) return false;
    for (const bl of a) if ((bl.x - x) ** 2 + (bl.y - y) ** 2 < (bl.r * 0.84 - m) ** 2) return true;
    return false;
  };
  let lx0 = Infinity, ly0 = Infinity, lx1 = -Infinity, ly1 = -Infinity;
  for (const bl of blobs) { lx0 = Math.min(lx0, bl.x - bl.r); ly0 = Math.min(ly0, bl.y - bl.r); lx1 = Math.max(lx1, bl.x + bl.r); ly1 = Math.max(ly1, bl.y + bl.r); }

  // manchas de hierba más oscura
  const patches = [];
  const nz = noise2(t.seed | 0);
  for (let k = 0; k < 90; k++) {
    const x = lx0 + rng() * (lx1 - lx0), y = ly0 + rng() * (ly1 - ly0);
    if (inLand(x, y, 30)) patches.push(blob(rng, x, y, 40 + rng() * 70, 7));
  }

  // vegetación
  const items = [];
  const STEP = 27;
  for (let y = ly0; y < ly1; y += STEP) for (let x = lx0; x < lx1; x += STEP) {
    const px = x + (rng() - 0.5) * STEP * 0.9, py = y + (rng() - 0.5) * STEP * 0.9;
    const dense = nz(px / 280, py / 280) > 1 - th.density;
    const r0 = rng();
    if (!dense && r0 > 0.035) continue;
    const kind = th.flora[Math.floor(rng() * th.flora.length)];
    const r = (kind === 'rock' || kind === 'bush' || kind === 'crystal' ? 6 : 10) + rng() * 7;
    if (!inLand(px, py, r + 6)) continue;
    if (trackDist(px, py) < W + 14 + r) continue;
    items.push({ x: px, y: py, r, kind, v: rng() });
  }
  items.sort((a, c) => a.y - c.y);

  return { th, name, blobs, patches, items, inLand, trackDist, land: { x0: lx0, y0: ly0, x1: lx1, y1: ly1 }, chunkCache: null };
}

// ---------- pintado del suelo ----------
function blobPath(ctx, list) {
  ctx.beginPath();
  for (const bl of list) {
    const v = bl.v; ctx.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) ctx.lineTo(v[i], v[i + 1]);
    ctx.closePath();
  }
}
function overlaps(x0, y0, x1, y1, bl, m = 0) { return bl.x + bl.r * 1.15 + m > x0 && bl.x - bl.r * 1.15 - m < x1 && bl.y + bl.r * 1.15 + m > y0 && bl.y - bl.r * 1.15 - m < y1; }

function trackRuns(t, x0, y0, x1, y1) {
  const m = W + 40, runs = []; let cur = null;
  for (let i = 0; i <= t.n; i++) {
    const p = t.pts[i % t.n];
    const inside = p.x > x0 - m && p.x < x1 + m && p.y > y0 - m && p.y < y1 + m;
    if (inside) { if (!cur) runs.push((cur = [Math.max(0, i - 1), i])); cur[1] = i; }
    else if (cur) { cur[1] = i; cur = null; }
  }
  return runs;
}
function strokeRun(ctx, t, a, b, d = 0) {
  ctx.beginPath();
  for (let i = a; i <= b; i++) {
    const j = ((i % t.n) + t.n) % t.n, p = t.pts[j], x = p.x - t.ty[j] * d, y = p.y + t.tx[j] * d;
    i === a ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
}
export function drawTrackRange(ctx, t, a, b, layer) {
  ctx.lineJoin = 'round';
  if (layer === 'base') {
    ctx.lineCap = 'round';
    strokeRun(ctx, t, a, b); ctx.strokeStyle = EDGE; ctx.lineWidth = 2 * W + 6; ctx.stroke();
    ctx.strokeStyle = ASPHALT; ctx.lineWidth = 2 * W - 2; ctx.stroke();
  } else {
    ctx.lineCap = 'butt';
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.7;
    for (const d of [-LANE / 2, LANE / 2]) { strokeRun(ctx, t, a, b, d); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 2 * W - 22;
    strokeRun(ctx, t, a, b); ctx.stroke();
  }
}

function checker(ctx, t) {
  const p = t.pts[0], tx = t.tx[0], ty = t.ty[0], nx = -ty, ny = tx, sq = (2 * W) / 9;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#15171b' : '#ffffff';
    const a = -W + c * sq, b = r * sq - sq;
    const P = (u, v) => [p.x + nx * u + tx * v, p.y + ny * u + ty * v];
    ctx.beginPath(); ctx.moveTo(...P(a, b)); ctx.lineTo(...P(a + sq, b)); ctx.lineTo(...P(a + sq, b + sq)); ctx.lineTo(...P(a, b + sq)); ctx.closePath(); ctx.fill();
  }
}

function drawChunk(c, t, w, cx, cy, s) {
  const x0 = cx * CH, y0 = cy * CH, x1 = x0 + CH, y1 = y0 + CH, th = w.th;
  const ctx = c.getContext('2d');
  ctx.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
  ctx.fillStyle = th.water; ctx.fillRect(x0, y0, CH, CH);
  // olas
  const rng = mulberry32((cx * 7349 + cy * 1931) ^ t.seed);
  ctx.strokeStyle = th.wave; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    const x = x0 + rng() * CH, y = y0 + rng() * CH, l = 8 + rng() * 14;
    ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y - 4, x + l, y); ctx.stroke();
  }
  // tierra con acantilado visible por el lado sur
  const bl = w.blobs.filter((q) => overlaps(x0, y0 - 30, x1, y1, q));
  if (bl.length) {
    ctx.save(); ctx.translate(0, 20); blobPath(ctx, bl); ctx.fillStyle = th.cliff2; ctx.fill('nonzero'); ctx.restore();
    ctx.save(); ctx.translate(0, 10); blobPath(ctx, bl); ctx.fillStyle = th.cliff; ctx.fill('nonzero'); ctx.restore();
    blobPath(ctx, bl); ctx.fillStyle = th.land; ctx.fill('nonzero');
    const pa = w.patches.filter((q) => overlaps(x0, y0, x1, y1, q));
    if (pa.length) { blobPath(ctx, pa); ctx.fillStyle = th.land2; ctx.fill('nonzero'); }
  }
  // pista
  const runs = trackRuns(t, x0, y0, x1, y1);
  ctx.save(); ctx.translate(3, 9); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [a, b] of runs) { strokeRun(ctx, t, a, b); ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 2 * W + 8; ctx.stroke(); }
  ctx.restore();
  for (const [a, b] of runs) drawTrackRange(ctx, t, a, b, 'base');
  for (const [a, b] of runs) drawTrackRange(ctx, t, a, b, 'lines');
  const p0 = t.pts[0];
  if (p0.x > x0 - 80 && p0.x < x1 + 80 && p0.y > y0 - 80 && p0.y < y1 + 80) checker(ctx, t);
  // vegetación
  for (const it of w.items) {
    if (it.y - it.r * 3 > y1 || it.y + it.r * 1.6 < y0 || it.x - it.r * 2.2 > x1 || it.x + it.r * 2.2 < x0) continue;
    drawFlora(ctx, th, it);
  }
}

function tri(ctx, ax, ay, bx, by, cx, cy, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill(); }
function poly(ctx, arr, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(arr[0], arr[1]); for (let i = 2; i < arr.length; i += 2) ctx.lineTo(arr[i], arr[i + 1]); ctx.closePath(); ctx.fill(); }
const SH = 'rgba(0,0,0,.2)';

export function drawFlora(ctx, th, { x, y, r, kind, v }) {
  if (kind === 'pine' || kind === 'snowpine' || kind === 'dead') {
    ctx.fillStyle = SH; ctx.beginPath(); ctx.ellipse(x + r * 0.9, y + r * 0.25, r * 1.25, r * 0.55, -0.35, 0, 7); ctx.fill();
    if (kind === 'dead') {
      ctx.strokeStyle = '#2a2430'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - r * 2); ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x - r * 0.6, y - r * 1.7); ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x + r * 0.7, y - r * 1.4); ctx.stroke();
      return;
    }
    for (let k = 0; k < 2; k++) {
      const by = y - k * r * 0.75, rr = r * (1 - k * 0.3), ay = by - rr * 1.75, my = by + rr * 0.38;
      tri(ctx, x - rr, by, x, ay, x, my, th.t2);
      tri(ctx, x, my, x, ay, x + rr, by, th.t1);
      if (kind === 'snowpine') tri(ctx, x - rr * 0.38, ay + rr * 0.66, x, ay, x + rr * 0.38, ay + rr * 0.66, '#ffffff');
    }
  } else if (kind === 'round') {
    ctx.fillStyle = SH; ctx.beginPath(); ctx.ellipse(x + r * 0.8, y + r * 0.3, r * 1.15, r * 0.6, -0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x - r * 0.12, y - r * 0.6, r * 0.24, r * 0.7);
    const cy = y - r * 1.1, h = [];
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52; h.push(x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92); }
    poly(ctx, h, v < 0.5 ? th.t1 : th.t2);
    tri(ctx, h[8], h[9], h[10], h[11], x, cy, th.t3);
    tri(ctx, h[10], h[11], h[0], h[1], x, cy, th.t3);
    tri(ctx, h[2], h[3], h[4], h[5], x, cy, 'rgba(0,0,0,.12)');
  } else if (kind === 'palm') {
    ctx.fillStyle = SH; ctx.beginPath(); ctx.ellipse(x + r * 1.1, y + r * 0.2, r * 1.3, r * 0.5, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#9a6a3c'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round';
    const tx = x + r * 0.35, ty = y - r * 1.7;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - r * 0.1, y - r, tx, ty); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + v * 2, ex = tx + Math.cos(a) * r * 1.15, ey = ty + Math.sin(a) * r * 0.85;
      const nx = -Math.sin(a) * r * 0.28, ny = Math.cos(a) * r * 0.22;
      tri(ctx, tx, ty, ex + nx, ey + ny, ex, ey, i % 2 ? th.t1 : th.t2);
      tri(ctx, tx, ty, ex - nx, ey - ny, ex, ey, th.t3);
    }
  } else if (kind === 'cactus') {
    ctx.fillStyle = SH; ctx.beginPath(); ctx.ellipse(x + r * 0.7, y + r * 0.15, r * 0.9, r * 0.35, -0.3, 0, 7); ctx.fill();
    const w = r * 0.42;
    ctx.fillStyle = th.t1; rrect(ctx, x - w / 2, y - r * 2, w, r * 2, w / 2); ctx.fill();
    ctx.fillStyle = th.t2; rrect(ctx, x - w / 2, y - r * 2, w * 0.5, r * 2, w / 4); ctx.fill();
    ctx.fillStyle = th.t1;
    rrect(ctx, x - w * 1.6, y - r * 1.4, w * 0.8, r * 0.8, w * 0.4); ctx.fill(); ctx.fillRect(x - w * 1.2, y - r * 0.8, w, w * 0.6);
    if (v > 0.4) { rrect(ctx, x + w * 0.8, y - r * 1.65, w * 0.8, r * 0.7, w * 0.4); ctx.fill(); ctx.fillRect(x + w * 0.3, y - r * 1.15, w * 0.9, w * 0.6); }
  } else if (kind === 'rock' || kind === 'crystal') {
    ctx.fillStyle = SH; ctx.beginPath(); ctx.ellipse(x + r * 0.5, y + r * 0.35, r * 1.1, r * 0.55, 0, 0, 7); ctx.fill();
    if (kind === 'crystal') {
      tri(ctx, x - r * 0.5, y, x - r * 0.1, y - r * 2.2, x + r * 0.2, y, th.t3);
      tri(ctx, x - r * 0.1, y - r * 2.2, x + r * 0.2, y, x + r * 0.45, y - r * 0.2, '#3fb6dd');
      tri(ctx, x + r * 0.1, y, x + r * 0.7, y - r * 1.3, x + r * 0.9, y, th.t3);
      return;
    }
    const k = [x - r, y, x - r * 0.6, y - r * 0.8, x + r * 0.2, y - r * 1.05, x + r, y - r * 0.4, x + r * 0.8, y + r * 0.3, x - r * 0.3, y + r * 0.35];
    poly(ctx, k, th.r1);
    tri(ctx, k[2], k[3], k[4], k[5], x, y - r * 0.25, th.r2);
    tri(ctx, k[0], k[1], k[2], k[3], x, y - r * 0.25, th.r2);
  } else if (kind === 'bush') {
    ctx.fillStyle = SH; ctx.beginPath(); ctx.ellipse(x + r * 0.5, y + r * 0.3, r * 1.1, r * 0.55, 0, 0, 7); ctx.fill();
    const h = [];
    for (let i = 0; i < 7; i++) { const a = i * 0.8976; h.push(x + Math.cos(a) * r, y - r * 0.4 + Math.sin(a) * r * 0.75); }
    poly(ctx, h, th.t1);
    tri(ctx, h[8], h[9], h[10], h[11], x, y - r * 0.4, th.t2);
    tri(ctx, h[10], h[11], h[12], h[13], x, y - r * 0.4, th.t2);
  }
}
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Caché de trozos de suelo. s = píxeles de dispositivo por unidad (CH*s entero).
export class Ground {
  constructor(t, w) { this.t = t; this.w = w; this.s = 0; this.cache = new Map(); }
  setScale(s) { if (s !== this.s) { this.s = s; this.cache.clear(); } }
  draw(ctx, ox, oy, wpx, hpx, budget = 3) {
    const s = this.s, P = Math.round(CH * s);
    const cx0 = Math.floor(-ox / P), cy0 = Math.floor(-oy / P), cx1 = Math.floor((wpx - ox) / P), cy1 = Math.floor((hpx - oy) / P);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const key = cx + ',' + cy;
      let c = this.cache.get(key);
      if (c) { this.cache.delete(key); this.cache.set(key, c); }
      else if (budget-- > 0) {
        c = document.createElement('canvas'); c.width = c.height = P;
        drawChunk(c, this.t, this.w, cx, cy, s);
        this.cache.set(key, c);
        if (this.cache.size > 48) this.cache.delete(this.cache.keys().next().value);
      }
      if (c) ctx.drawImage(c, cx * P + ox, cy * P + oy);
      else { ctx.fillStyle = this.w.th.land; ctx.fillRect(cx * P + ox, cy * P + oy, P, P); }
    }
  }
}

// Puentes (se pintan encima de lo que pasa por debajo)
export function drawBridges(ctx, t, view) {
  for (const b of t.bridges) {
    const p = t.pts[((b.c % t.n) + t.n) % t.n];
    if (p.x < view.x0 - 300 || p.x > view.x1 + 300 || p.y < view.y0 - 300 || p.y > view.y1 + 300) continue;
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    ctx.save(); ctx.translate(7, 16); strokeRun(ctx, t, b.a + 6, b.b - 6); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2 * W + 10; ctx.stroke(); ctx.restore();
    strokeRun(ctx, t, b.a, b.b); ctx.strokeStyle = '#8d939c'; ctx.lineWidth = 2 * W + 14; ctx.stroke();
    ctx.strokeStyle = '#dfe3e8'; ctx.lineWidth = 2 * W + 9; ctx.stroke();
    ctx.strokeStyle = ASPHALT; ctx.lineWidth = 2 * W - 2; ctx.stroke();
    drawTrackRange(ctx, t, b.a, b.b, 'lines');
  }
}

// Pórtico de salida con semáforo. lights: 0 apagado, 1 rojo, 2 naranja, 3 verde
export function drawGantry(ctx, t, lights) {
  const p = t.pts[0], tx = t.tx[0], ty = t.ty[0], nx = -ty, ny = tx;
  const P = (u, v) => [p.x + nx * u + tx * v, p.y + ny * u + ty * v];
  const pw = W + 12;
  ctx.save();
  ctx.translate(6, 14);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(...P(-pw, 4)); ctx.lineTo(...P(pw, 4)); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#30343b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(...P(-pw, 4)); ctx.lineTo(...P(pw, 4)); ctx.stroke();
  for (const u of [-pw, pw]) { ctx.fillStyle = '#30343b'; ctx.beginPath(); ctx.arc(...P(u, 4), 5, 0, 7); ctx.fill(); }
  // caja de luces
  const ang = Math.atan2(ny, nx);
  const [cx, cy] = P(0, 4);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  ctx.fillStyle = '#1b1e24'; rrect(ctx, -22, -9, 44, 18, 8); ctx.fill();
  const cols = [['#ff3b30', '#5a1d1b'], ['#ff9f0a', '#5a3d12'], ['#34c759', '#18452a']];
  for (let i = 0; i < 3; i++) {
    const on = lights === i + 1 || (lights === 3 && i === 2);
    ctx.fillStyle = on ? cols[i][0] : cols[i][1];
    ctx.beginPath(); ctx.arc(-13 + i * 13, 0, 5.2, 0, 7); ctx.fill();
    if (on) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-14.5 + i * 13, -1.5, 1.6, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
