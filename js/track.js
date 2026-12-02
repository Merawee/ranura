// Generación del circuito diario y geometría de carriles.
export const W = 36;        // semiancho de la pista (3 carriles de 24)
export const LANE = 24;
export const DS = 2;        // separación entre muestras de la línea central

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function lerpT(a, b, ta, tb, t) {
  const u = tb - ta < 1e-9 ? 0 : (t - ta) / (tb - ta);
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}
// Catmull-Rom centrípeta cerrada
function spline(pts, per) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const t0 = 0, t1 = t0 + Math.sqrt(dist(p0, p1)), t2 = t1 + Math.sqrt(dist(p1, p2)), t3 = t2 + Math.sqrt(dist(p2, p3));
    for (let k = 0; k < per; k++) {
      const t = t1 + ((t2 - t1) * k) / per;
      const A1 = lerpT(p0, p1, t0, t1, t), A2 = lerpT(p1, p2, t1, t2, t), A3 = lerpT(p2, p3, t2, t3, t);
      const B1 = lerpT(A1, A2, t0, t2, t), B2 = lerpT(A2, A3, t1, t3, t);
      out.push(lerpT(B1, B2, t1, t2, t));
    }
  }
  return out;
}
function resample(pts, ds) {
  const n = pts.length, cum = [0];
  for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i % n]));
  const L = cum[n], m = Math.max(8, Math.round(L / ds)), step = L / m, out = [];
  let j = 0;
  for (let k = 0; k < m; k++) {
    const s = k * step;
    while (cum[j + 1] < s) j++;
    const a = pts[j], b = pts[(j + 1) % n], u = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
  }
  return out;
}
function smooth(pts, passes) {
  let p = pts;
  for (let k = 0; k < passes; k++) {
    const n = p.length;
    p = p.map((q, i) => {
      const a = p[(i - 1 + n) % n], b = p[(i + 1) % n];
      return { x: q.x * 0.5 + (a.x + b.x) * 0.25, y: q.y * 0.5 + (a.y + b.y) * 0.25 };
    });
  }
  return p;
}

function normalize(pts, w, h) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const s = 1 / Math.max((x1 - x0) / w, (y1 - y0) / h), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return pts.map((p) => ({ x: (p.x - cx) * s, y: (p.y - cy) * s }));
}

function geometry(pts) {
  const n = pts.length;
  const tx = new Float32Array(n), ty = new Float32Array(n), k = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    tx[i] = (b.x - a.x) / l; ty[i] = (b.y - a.y) / l;
  }
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const cr = tx[i] * ty[j] - ty[i] * tx[j], dt = tx[i] * tx[j] + ty[i] * ty[j];
    raw[i] = Math.atan2(cr, dt) / DS;
  }
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let o = -3; o <= 3; o++) s += raw[(i + o + n) % n];
    k[i] = s / 7;
  }
  return { tx, ty, k };
}

function valid(pts, k, minR) {
  const n = pts.length;
  for (let i = 0; i < n; i++) if (Math.abs(k[i]) > 1 / minR) return false;
  const need = 2 * W + 34, gap = Math.ceil(170 / DS);
  for (let i = 0; i < n; i += 2) {
    for (let j = i + gap; j < n; j += 2) {
      if (n - (j - i) < gap) break;
      if (dist(pts[i], pts[j]) < need) return false;
    }
  }
  return true;
}

// mode: 'sprint' | 'pro'
export function buildTrack(dayId, mode) {
  const seed = hashStr(dayId + ':' + mode + ':ranura');
  for (let attempt = 0; attempt < 80; attempt++) {
    const rng = mulberry32(seed + attempt * 7919);
    const pro = mode === 'pro';
    const n = pro ? 9 + Math.floor(rng() * 5) : 6 + Math.floor(rng() * 4);
    const rx = 390, ry = 590, ctrl = [];
    const rot = rng() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const th = rot + ((i + (rng() - 0.5) * 0.55) / n) * Math.PI * 2;
      let r = pro ? 0.38 + rng() * 0.62 : 0.45 + rng() * 0.55;
      if (pro && rng() < 0.25) r *= 0.6; // horquillas
      ctrl.push({ x: Math.cos(th) * r * rx, y: Math.sin(th) * r * ry });
    }
    let pts = resample(spline(ctrl, 40), DS);
    const minR = pro ? 58 : 80;
    let g, mk = 0;
    // suaviza hasta que ninguna curva sea más cerrada que minR, reescalando al tamaño objetivo
    for (let pass = 0; pass < 40; pass++) {
      pts = resample(normalize(smooth(pts, 10), rx * 2, ry * 2), DS);
      g = geometry(pts);
      mk = 0; for (const k of g.k) mk = Math.max(mk, Math.abs(k));
      if (1 / mk >= minR && pass >= 1) break;
    }
    if (!pro && 1 / mk > 165 && attempt < 60) continue; // evita óvalos sin gracia
    if (rng() < 0.5) { pts.reverse(); g = geometry(pts); }
    if (!valid(pts, g.k, minR * 0.98)) continue;
    // salida en la recta más larga
    const m = pts.length, win = 50;
    let best = 0, bestV = Infinity;
    for (let i = 0; i < m; i++) {
      let s = 0;
      for (let o = -win; o <= win / 2; o++) s += Math.abs(g.k[(i + o + m) % m]);
      if (s < bestV) { bestV = s; best = i; }
    }
    pts = pts.slice(best).concat(pts.slice(0, best));
    g = geometry(pts);
    return finish(pts, g, dayId, mode, rng);
  }
  throw new Error('no track');
}

function finish(pts, g, dayId, mode, rng) {
  const n = pts.length;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const t = {
    dayId, mode, id: dayId + '-' + mode, n, L: n * DS, pts, tx: g.tx, ty: g.ty, k: g.k,
    box: { x0: minX, y0: minY, x1: maxX, y1: maxY }, seed: Math.floor(rng() * 1e9),
  };
  return t;
}

// muestreo continuo a lo largo de la pista (s en unidades, puede pasar de L)
export function sample(t, s) {
  const n = t.n;
  let u = s / DS;
  u = ((u % n) + n) % n;
  const i = Math.floor(u), j = (i + 1) % n, f = u - i;
  const a = t.pts[i], b = t.pts[j];
  let tx = t.tx[i] + (t.tx[j] - t.tx[i]) * f, ty = t.ty[i] + (t.ty[j] - t.ty[i]) * f;
  const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, tx, ty, k: t.k[i] + (t.k[j] - t.k[i]) * f };
}
// posición en el mundo para (s, d); d > 0 = izquierda del sentido de marcha
export function worldAt(t, s, d) {
  const q = sample(t, s);
  return { x: q.x - q.ty * d, y: q.y + q.tx * d, ang: Math.atan2(q.ty, q.tx), q };
}
