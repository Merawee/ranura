// Dibujo: escenario estático (fondo + pista) y coches.
import { W, LANE, DS, mulberry32, worldAt } from './track.js';

export const THEMES = [
  { name: 'Prado', g1: '#79c25a', g2: '#6db44f', deco: 'tree', d1: '#2e8a3c', d2: '#45a94e', asphalt: '#3a3e46', edge: '#f4f4ee', curb: '#e8412f', dot: '#f7e463' },
  { name: 'Desierto', g1: '#ecc57c', g2: '#e2b76b', deco: 'rock', d1: '#b8865a', d2: '#cf9e6c', asphalt: '#4a4440', edge: '#fff7e8', curb: '#d9502b', dot: '#6aa84f' },
  { name: 'Nieve', g1: '#eaf2f8', g2: '#dce8f1', deco: 'pine', d1: '#2f6b5a', d2: '#3f8270', asphalt: '#454b59', edge: '#ffffff', curb: '#d6333a', dot: '#b9cfdf' },
  { name: 'Otoño', g1: '#d99442', g2: '#cd8737', deco: 'tree', d1: '#b5482a', d2: '#e0702f', asphalt: '#3d3a3a', edge: '#fbf1e3', curb: '#2b2b2b', dot: '#f2c14e' },
  { name: 'Costa', g1: '#f1dfae', g2: '#38a7c9', deco: 'palm', d1: '#2e9b57', d2: '#4fbf6e', asphalt: '#3b4049', edge: '#ffffff', curb: '#ff6b3d', dot: '#ffffff' },
  { name: 'Noche', g1: '#1d2843', g2: '#18223a', deco: 'lamp', d1: '#ffd56b', d2: '#2b3a5e', asphalt: '#2a2e38', edge: '#e8ecff', curb: '#ff3d7f', dot: '#8fa3d9' },
];

export const CARS = [
  { name: 'Clásico', body: '#e63946', stripe: '#ffffff', shape: 0, need: 0 },
  { name: 'Azulón', body: '#2667ff', stripe: '#ffd23f', shape: 1, need: 0 },
  { name: 'Limón', body: '#f7d21e', stripe: '#1b1b1b', shape: 2, need: 3 },
  { name: 'Menta', body: '#2ec4a0', stripe: '#0b3d33', shape: 0, need: 6 },
  { name: 'Naranja', body: '#ff7b1c', stripe: '#ffffff', shape: 1, need: 10 },
  { name: 'Uva', body: '#7b3fe4', stripe: '#ff9de2', shape: 2, need: 15 },
  { name: 'Grafito', body: '#2b2d33', stripe: '#ff3d3d', shape: 1, need: 25 },
  { name: 'Oro', body: '#d4a72c', stripe: '#fff3c4', shape: 0, need: 40 },
];

export function themeFor(t) { return THEMES[t.seed % THEMES.length]; }

function strokeOffset(ctx, t, d, from = 0, to = t.n, close = true) {
  ctx.beginPath();
  for (let i = from; i <= to; i++) {
    const j = i % t.n, p = t.pts[j];
    const x = p.x - t.ty[j] * d, y = p.y + t.tx[j] * d;
    i === from ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  if (close && from === 0 && to >= t.n) ctx.closePath();
}

// Ajuste del mundo a la pantalla
export function fit(t, cw, ch, top, bottom) {
  const m = W + 26, b = t.box;
  const bw = b.x1 - b.x0 + 2 * m, bh = b.y1 - b.y0 + 2 * m;
  const ah = ch - top - bottom;
  const scale = Math.min(cw / bw, ah / bh);
  const ox = (cw - bw * scale) / 2 - (b.x0 - m) * scale;
  const oy = top + (ah - bh * scale) / 2 - (b.y0 - m) * scale;
  return { scale, ox, oy };
}

export function drawStatic(cv, t, view, dpr) {
  const ctx = cv.getContext('2d');
  const th = themeFor(t);
  const rng = mulberry32(t.seed);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = th.g1; ctx.fillRect(0, 0, cv.width, cv.height);
  const s = view.scale * dpr;
  ctx.setTransform(s, 0, 0, s, view.ox * dpr, view.oy * dpr);
  const x0 = -view.ox / view.scale, y0 = -view.oy / view.scale;
  const x1 = x0 + cv.width / s, y1 = y0 + cv.height / s;

  // franjas del suelo
  ctx.save();
  if (th.name === 'Costa') {
    // agua a un lado
    ctx.fillStyle = th.g2;
    const sx = Math.max(t.box.x1 + W + 40, x1 - (x1 - x0) * 0.2);
    if (sx < x1) {
      ctx.beginPath(); ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(sx + 30, y1);
      ctx.bezierCurveTo(sx - 10, (y0 + y1) * 0.6, sx + 50, (y0 + y1) * 0.35, sx + 10, y0);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = th.g2;
    const band = 46;
    ctx.translate((x0 + x1) / 2, (y0 + y1) / 2); ctx.rotate(-0.5);
    const R = Math.hypot(x1 - x0, y1 - y0);
    for (let x = -R; x < R; x += band * 2) ctx.fillRect(x, -R, band, 2 * R);
  }
  ctx.restore();

  // puntos decorativos (flores, nieve, estrellas)
  ctx.fillStyle = th.dot; ctx.globalAlpha = 0.55;
  for (let i = 0; i < 260; i++) {
    const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0);
    ctx.beginPath(); ctx.arc(x, y, 1.6 + rng() * 1.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // sombra + arcén + asfalto
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.save(); ctx.translate(5, 8);
  strokeOffset(ctx, t, 0); ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 2 * W + 16; ctx.stroke();
  ctx.restore();
  strokeOffset(ctx, t, 0); ctx.strokeStyle = th.edge; ctx.lineWidth = 2 * W + 10; ctx.stroke();
  strokeOffset(ctx, t, 0); ctx.strokeStyle = th.asphalt; ctx.lineWidth = 2 * W; ctx.stroke();

  // pianos en el exterior de las curvas
  ctx.lineCap = 'butt';
  let i = 0;
  while (i < t.n) {
    if (Math.abs(t.k[i]) > 1 / 170) {
      const sg = Math.sign(t.k[i]); let j = i;
      while (j < t.n && Math.abs(t.k[j]) > 1 / 210 && Math.sign(t.k[j]) === sg) j++;
      strokeOffset(ctx, t, -sg * (W + 2.5), Math.max(0, i - 6), Math.min(t.n, j + 6), false);
      ctx.lineWidth = 7; ctx.strokeStyle = th.edge; ctx.setLineDash([]); ctx.stroke();
      ctx.strokeStyle = th.curb; ctx.setLineDash([7, 7]); ctx.stroke();
      ctx.setLineDash([]);
      i = j + 1;
    } else i++;
  }
  // líneas de carril
  ctx.lineCap = 'butt';
  for (const d of [-LANE / 2, LANE / 2]) {
    strokeOffset(ctx, t, d); ctx.setLineDash([12, 12]); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
  }
  ctx.setLineDash([]);
  // ranuras (guías) en el centro de cada carril
  for (const d of [-LANE, 0, LANE]) {
    strokeOffset(ctx, t, d); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.stroke();
  }

  // salida / meta: damero
  const p = t.pts[0], tx = t.tx[0], ty = t.ty[0], nx = -ty, ny = tx;
  const sq = (2 * W) / 8;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
    const a = -W + c * sq, b = r * sq - sq;
    ctx.beginPath();
    const P = (u, v) => [p.x + nx * u + tx * v, p.y + ny * u + ty * v];
    ctx.moveTo(...P(a, b)); ctx.lineTo(...P(a + sq, b)); ctx.lineTo(...P(a + sq, b + sq)); ctx.lineTo(...P(a, b + sq));
    ctx.closePath(); ctx.fill();
  }

  // decorado (sin pisar la pista)
  const pts = t.pts, clear = W + 30;
  const okAt = (x, y, r) => {
    for (let k = 0; k < t.n; k += 3) { const q = pts[k]; if ((q.x - x) ** 2 + (q.y - y) ** 2 < (clear + r) ** 2) return false; }
    return true;
  };
  const items = [];
  for (let k = 0; k < 140; k++) {
    const r = 10 + rng() * 14, x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0);
    if (okAt(x, y, r)) items.push({ x, y, r });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) deco(ctx, th, it, rng);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function deco(ctx, th, { x, y, r }, rng) {
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(x + r * 0.35, y + r * 0.45, r, r * 0.8, 0, 0, 7); ctx.fill();
  if (th.deco === 'tree' || th.deco === 'palm') {
    ctx.fillStyle = th.d1; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = th.d2; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.62, 0, 7); ctx.fill();
    if (th.deco === 'palm') { ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, 7); ctx.fill(); }
  } else if (th.deco === 'pine') {
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k % 2 ? th.d2 : th.d1;
      const rr = r * (1 - k * 0.28);
      ctx.beginPath(); ctx.arc(x, y - k * r * 0.15, rr, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.45, r * 0.22, 0, 7); ctx.fill();
  } else if (th.deco === 'rock') {
    ctx.fillStyle = th.d1; ctx.beginPath();
    const m = 7;
    for (let k = 0; k < m; k++) { const a = (k / m) * 6.283, rr = r * (0.75 + rng() * 0.3); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = th.d2; ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.2, r * 0.45, r * 0.3, -0.4, 0, 7); ctx.fill();
  } else if (th.deco === 'lamp') {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
    g.addColorStop(0, 'rgba(255,214,107,.45)'); g.addColorStop(1, 'rgba(255,214,107,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = th.d1; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
  }
}

// Coche visto desde arriba, morro hacia +x
export function drawCar(ctx, x, y, ang, car, alpha = 1, glow = false) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha = alpha;
  const L = 32, Wd = 17;
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  rr(ctx, -L / 2 + 2, -Wd / 2 + 3, L, Wd, 5); ctx.fill();
  ctx.fillStyle = '#151515';
  for (const [wx, wy] of [[-10, -9.5], [-10, 6.5], [8, -9.5], [8, 6.5]]) rr(ctx, wx, wy, 6, 3, 1), ctx.fill();
  ctx.fillStyle = car.body;
  if (car.shape === 1) { // cuña
    ctx.beginPath(); ctx.moveTo(L / 2, -3); ctx.lineTo(L / 2, 3); ctx.lineTo(-L / 2, Wd / 2); ctx.lineTo(-L / 2, -Wd / 2); ctx.closePath(); ctx.fill();
    rr(ctx, -L / 2, -Wd / 2, L * 0.55, Wd, 3); ctx.fill();
  } else if (car.shape === 2) { // redondeado
    ctx.beginPath(); ctx.ellipse(0, 0, L / 2, Wd / 2, 0, 0, 7); ctx.fill();
  } else { rr(ctx, -L / 2, -Wd / 2, L, Wd, 5); ctx.fill(); }
  ctx.fillStyle = car.stripe;
  ctx.fillRect(-L / 2 + 2, -1.6, L - 5, 3.2);
  ctx.fillStyle = 'rgba(20,30,45,.85)';
  rr(ctx, 1, -Wd / 2 + 2.5, 6, Wd - 5, 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.fillRect(2, -Wd / 2 + 3.5, 1.5, Wd - 7);
  if (glow) { ctx.fillStyle = '#ffe9a8'; ctx.fillRect(L / 2 - 2, -Wd / 2 + 1.5, 2, 3); ctx.fillRect(L / 2 - 2, Wd / 2 - 4.5, 2, 3); }
  ctx.restore();
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function carPose(t, s, d, ddot, v, ex, sgn) {
  const w = worldAt(t, s, d);
  const ang = w.ang + Math.atan2(ddot, Math.max(v, 40)) + sgn * Math.min(ex, 1) * 0.45;
  return { x: w.x, y: w.y, ang };
}
export { DS };
