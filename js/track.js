// Generación del circuito diario: circuitos grandes que pueden cruzarse
// sobre sí mismos (con puente), muestreados cada DS unidades.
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

// Formas base. Algunas se cruzan consigo mismas (ocho, lazo, etc.).
const SHAPES = {
  loop: (t) => [Math.cos(t), Math.sin(t)],
  eight: (t) => [Math.cos(t), Math.sin(2 * t) * 0.5],
  limacon: (t) => { const r = 0.3 + Math.cos(t); return [r * Math.cos(t), r * Math.sin(t)]; },
  wave: (t) => [Math.cos(t), Math.sin(3 * t) * 0.5],
  knot: (t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t)],
  // formas solo para la historia (2026-12-04, «hazlos un poquito variados»): no están en MIX, así que no cambian
  // ningún mapa del día, GP, duelo ni freno; solo se usan pasando `force` a buildTrack. No piden cruce.
  trefoil: (t) => { const r = 1 + 0.42 * Math.cos(3 * t); return [r * Math.cos(t), r * Math.sin(t)]; },
  peanut: (t) => { const r = 1 - 0.38 * Math.cos(2 * t); return [r * Math.cos(t) * 1.25, r * Math.sin(t)]; },
  square: (t) => { const c = Math.cos(t), s = Math.sin(t), r = 1 / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), 0.25); return [r * c, r * s]; },
  star: (t) => { const r = 1 + 0.26 * Math.cos(5 * t); return [r * Math.cos(t), r * Math.sin(t)]; },
};
const NOCROSS = new Set(['loop', 'trefoil', 'peanut', 'square', 'star']);
const MIX = {
  sprint: [['loop', 0.45], ['eight', 0.3], ['limacon', 0.25]],
  pro: [['loop', 0.22], ['eight', 0.22], ['limacon', 0.18], ['wave', 0.2], ['knot', 0.18]],
  // mapa del día desde el 2026-12-11 (a petición del usuario: más cortos y algo más sencillos, como m1).
  // La forma se elige en cada intento (no por semilla) para que haya más variedad entre días.
  daily: [['loop', 0.4], ['eight', 0.35], ['limacon', 0.25]],
};
function pick(rng, list) {
  let r = rng(), acc = 0;
  for (const [k, w] of list) { acc += w; if (r < acc) return k; }
  return list[0][0];
}

function segX(a, b, c, d) {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
  const den = r.x * s.y - r.y * s.x;
  if (Math.abs(den) < 1e-9) return false;
  const u = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den, v = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}

// Busca tramos cercanos que no sean vecinos. Solo se aceptan cruces limpios
// (en X, con ángulo amplio); un tramo paralelo demasiado cerca invalida el circuito.
function findCrossings(pts, tx, ty) {
  const n = pts.length, need = 2 * W + 46, gap = Math.ceil(300 / DS);
  const cell = need, grid = new Map();
  const key = (cx, cy) => cx * 100003 + cy;
  for (let i = 0; i < n; i += 2) {
    const p = pts[i], k = key(Math.floor(p.x / cell), Math.floor(p.y / cell));
    let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(i);
  }
  const pairs = [];
  for (let i = 0; i < n; i += 2) {
    const p = pts[i], cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const a = grid.get(key(cx + dx, cy + dy)); if (!a) continue;
      for (const j of a) {
        if (j <= i) continue;
        const dj = j - i; if (dj < gap || n - dj < gap) continue;
        if (dist(p, pts[j]) < need) pairs.push([i, j]);
      }
    }
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cl = [];
  for (const [i, j] of pairs) {
    let c = cl.find((c) => i >= c.i0 - 40 && i <= c.i1 + 40 && j >= c.j0 - 40 && j <= c.j1 + 40);
    if (!c) cl.push((c = { i0: i, i1: i, j0: j, j1: j }));
    c.i0 = Math.min(c.i0, i); c.i1 = Math.max(c.i1, i); c.j0 = Math.min(c.j0, j); c.j1 = Math.max(c.j1, j);
  }
  const out = [];
  for (const c of cl) {
    let hit = null;
    for (let i = c.i0 - 6; i <= c.i1 + 6 && !hit; i++) {
      const a = pts[(i + n) % n], b = pts[(i + 1 + n) % n];
      for (let j = c.j0 - 6; j <= c.j1 + 6; j++) {
        if (segX(a, b, pts[(j + n) % n], pts[(j + 1 + n) % n])) { hit = [(i + n) % n, (j + n) % n]; break; }
      }
    }
    if (!hit) return null;                       // tramos paralelos demasiado juntos
    const [i, j] = hit;
    const cos = Math.abs(tx[i] * tx[j] + ty[i] * ty[j]);
    const ang = Math.acos(Math.min(1, cos));
    if (ang < 0.85) return null;                 // cruce demasiado oblicuo
    if ((c.i1 - c.i0) * DS > (2 * need) / Math.sin(ang) + 60) return null;
    out.push({ i, j, x: pts[i].x, y: pts[i].y, ang });
  }
  for (let a = 0; a < out.length; a++) for (let b = a + 1; b < out.length; b++) if (dist(out[a], out[b]) < 320) return null;
  return out;
}

// gp (Gran Premio del fin de semana, 5 vueltas) y duel (duelos 1 contra 1, 2 vueltas de un circuito muy largo): añadidos el 2026-12-05;
// usan la misma generación que `pro` con tamaños mayores (`big`). No tocan sprint/pro (sus mapas y récords no cambian).
const SIZE = { daily: { rx: 560, ry: 760, minR: 84 }, sprint: { rx: 700, ry: 940, minR: 105 }, pro: { rx: 760, ry: 1020, minR: 82 }, gp: { rx: 900, ry: 1200, minR: 86, big: true }, duel: { rx: 1150, ry: 1550, minR: 88, big: true } };
// daily: parámetros del mapa del día desde el 2026-12-11. No cambiarlos: cambiarían los mapas ya jugados.
export const DAILY = { n0: 9, nr: 5, jit: 0.22, hp: 0.15, maxX: 2, sc: { loop: 1, eight: 0.85, limacon: 0.72 } };
export const LAPS_OF = { daily: 2, sprint: 2, pro: 2, gp: 5, duel: 2 };

// mode: 'sprint' | 'pro' | 'gp' | 'duel'
// `from`: intento por el que empezar (los mapas fijos guardan el que funcionó
// para generarse al instante; el resultado es idéntico)
export function buildTrack(dayId, mode, from = 0, force = null) {
  const seed = hashStr(dayId + ':' + mode + ':ranura2');
  const pro = mode !== 'sprint';
  const { rx, ry, minR } = SIZE[mode];
  const big = !!SIZE[mode].big, daily = mode === 'daily';
  const want = force || pick(mulberry32(seed), MIX[mode] || MIX.pro);
  for (let attempt = from; attempt < (daily ? 1296 : 400); attempt++) {
    const rng = mulberry32(seed + attempt * 7919);
    const shape = daily && !force ? pick(rng, MIX.daily) : attempt < 250 ? want : 'loop';
    const f = SHAPES[shape], sc = daily ? DAILY.sc[shape] || 1 : 1;
    const n = (daily ? DAILY.n0 : big ? 17 : pro ? 14 : 10) + Math.floor(rng() * (daily ? DAILY.nr : 6));
    const rot = rng() * Math.PI * 2, cr = Math.cos(rot), sr = Math.sin(rot);
    const jit = (daily ? DAILY.jit : pro ? 0.26 : 0.16) * (shape === 'loop' ? 1 : 0.55);
    const ctrl = [];
    for (let i = 0; i < n; i++) {
      const t = ((i + (rng() - 0.5) * 0.5) / n) * Math.PI * 2;
      let [x, y] = f(t);
      let m = 1 + (rng() - 0.5) * 2 * jit;
      if (shape === 'loop' && pro && rng() < (daily ? DAILY.hp : 0.22)) m *= 0.55;     // horquillas
      x = x * m + (rng() - 0.5) * jit * 0.6; y = y * m + (rng() - 0.5) * jit * 0.6;
      ctrl.push({ x: x * cr - y * sr, y: x * sr + y * cr });
    }
    // se suaviza en una malla gruesa (12 u) y se interpola fino al final
    let crs = resample(normalize(spline(ctrl, 24), rx * 2 * sc, ry * 2 * sc), 12), pts, g, mk = 0, ok = false;
    for (let pass = 0; pass < 40; pass++) {
      crs = resample(normalize(smooth(crs, 3), rx * 2 * sc, ry * 2 * sc), 12);
      pts = resample(spline(crs, 6), DS);
      g = geometry(pts);
      mk = 0; for (const k of g.k) mk = Math.max(mk, Math.abs(k));
      if (1 / mk >= minR) { ok = true; break; }
    }
    if (!ok) continue;
    if (!pro && shape === 'loop' && 1 / mk > 220 && attempt < 350) continue;            // nada de óvalos sosos
    if (rng() < 0.5) { pts.reverse(); g = geometry(pts); }
    // salida en la recta más larga
    const m = pts.length, win = 60;
    // daily: la salida no puede quedar junto a un puente (en los circuitos pequeños el ocho lo tiene en su recta larga)
    const pre = daily ? findCrossings(pts, g.tx, g.ty) : null;
    if (daily && !pre) continue;
    const cyc = (a, b) => { const d = Math.abs(a - b) % m; return Math.min(d, m - d); };
    let best = 0, bestV = Infinity;
    for (let i = 0; i < m; i += 2) {
      if (pre && pre.some((c) => cyc(i, c.i) < Math.ceil(340 / DS) || cyc(i, c.j) < Math.ceil(340 / DS))) continue;
      let s = 0;
      for (let o = -win; o <= win / 2; o++) s += Math.abs(g.k[(i + o + m) % m]);
      if (s < bestV) { bestV = s; best = i; }
    }
    pts = pts.slice(best).concat(pts.slice(0, best));
    g = geometry(pts);
    const xs = findCrossings(pts, g.tx, g.ty);
    if (!xs) continue;
    if (!NOCROSS.has(shape) && xs.length === 0) continue;  // la forma pedía cruce
    if (xs.length > (daily ? DAILY.maxX : big ? 4 : pro ? 3 : 2)) continue;
    const clear = Math.ceil(320 / DS);
    const near0 = (i) => Math.min(i, m - i) < clear;
    if (xs.some((c) => near0(c.i) || near0(c.j))) continue;
    const out = finish(pts, g, xs, dayId, mode, rng, shape);
    out.attempt = attempt;
    return out;
  }
  throw new Error('no track');
}

function finish(pts, g, xs, dayId, mode, rng, shape) {
  const n = pts.length;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const bridges = xs.map((c) => {
    const up = rng() < 0.5 ? c.i : c.j;
    const half = Math.ceil(((W + 22) / Math.sin(c.ang) + 46) / DS);
    return { c: up, a: up - half, b: up + half, x: c.x, y: c.y };
  });
  return {
    dayId, mode, shape, id: dayId + '-' + mode, n, L: n * DS, pts, tx: g.tx, ty: g.ty, k: g.k, bridges, laps: LAPS_OF[mode] || 2,
    box: { x0: minX, y0: minY, x1: maxX, y1: maxY }, seed: Math.floor(rng() * 1e9),
  };
}

// ¿Está la posición s (en unidades) sobre un puente?
export function onBridge(t, s) {
  const i = ((Math.floor(s / DS) % t.n) + t.n) % t.n;
  for (const b of t.bridges) {
    const a = ((b.a % t.n) + t.n) % t.n, len = b.b - b.a;
    if ((((i - a) % t.n) + t.n) % t.n <= len) return true;
  }
  return false;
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

// ---------- Supervivencia (2026-12-05): pista abierta y muy larga, sin cruces ----------
// Se avanza siempre hacia el norte (el rumbo nunca pasa de ±72° respecto a esa dirección), así que la
// pista no puede cruzarse consigo misma. Cuanto más lejos, curvas más cerradas y rectas más cortas.
// No toca los demás circuitos: es una función aparte.
export const SURV_LEN = 60000;
export function buildSurvival(seedStr, len = SURV_LEN) {
  const rng = mulberry32(hashStr(seedStr + ':surv'));
  const pts = [], ks = [];
  let x = 0, y = 0, h = 0, k = 0, s = 0;   // h = rumbo respecto al norte (rad, + = derecha)
  const HMAX = 1.25, RAMP = 40;           // rumbo máximo y longitud de la transición de curvatura
  const push = () => { pts.push({ x, y }); ks.push(k); };
  const go = (dist, kTarget) => {
    const n = Math.max(1, Math.round(dist / DS));
    const k0 = k;
    for (let i = 0; i < n; i++) {
      const r = Math.min(1, ((i + 1) * DS) / RAMP);
      k = k0 + (kTarget - k0) * r;
      h += k * DS;
      x += Math.sin(h) * DS; y -= Math.cos(h) * DS; s += DS;
      push();
    }
  };
  push();
  go(420, 0);                                    // recta de salida
  while (s < len) {
    const d = Math.min(1, s / 15000);            // dificultad 0 → 1 en los primeros 15 km
    // radio: 105–160 al principio, 92–115 al final; al principio rectas largas (se coge mucha velocidad
    // y hay que frenar a tiempo), al final rectas cortas y curvas encadenadas
    const R = 105 - 13 * d + rng() * (55 - 32 * d);
    // rumbo objetivo: al otro lado, sin alejarse demasiado del eje (x) para no crecer sin fin
    let tgt = (rng() * 2 - 1) * HMAX;
    if (Math.abs(x) > 1400) tgt = -Math.sign(x) * (0.3 + rng() * 0.9);
    if (Math.abs(tgt - h) < 0.75) tgt = h + (tgt >= h ? 0.95 : -0.95);   // nada de curvas de trámite
    if (Math.abs(tgt) > HMAX) tgt = h - Math.sign(tgt) * 0.95;
    tgt = Math.max(-HMAX, Math.min(HMAX, tgt));
    const turn = tgt - h;
    // las dos rampas giran k·RAMP; si el giro es pequeño se usa una curvatura menor para no pasarse
    const kc = Math.abs(turn) * R < RAMP ? turn / RAMP : Math.sign(turn) / R;
    const arc = Math.max(0, (Math.abs(turn) - Math.abs(kc) * RAMP) / Math.abs(kc || 1));
    go(RAMP, kc); go(arc, kc); go(RAMP, 0);
    go(Math.max(30, (480 - 400 * d) * (0.6 + rng() * 0.8)), 0);   // recta
  }
  const n = pts.length;
  const tx = new Float32Array(n), ty = new Float32Array(n), kk = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    tx[i] = (b.x - a.x) / l; ty[i] = (b.y - a.y) / l;
  }
  // misma convención de signo que geometry(): curvatura con signo del giro de la tangente
  for (let i = 0; i < n; i++) {
    let sm = 0, c = 0;
    for (let o = -3; o <= 3; o++) {
      const j = i + o; if (j < 0 || j >= n - 1) continue;
      const cr = tx[j] * ty[j + 1] - ty[j] * tx[j + 1], dt = tx[j] * tx[j + 1] + ty[j] * ty[j + 1];
      sm += Math.atan2(cr, dt) / DS; c++;
    }
    kk[i] = c ? sm / c : 0;
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  return {
    dayId: seedStr, mode: 'surv', shape: 'surv', id: seedStr + '-surv', n, L: n * DS, pts, tx, ty, k: kk, bridges: [], laps: 1, open: true,
    box: { x0: minX, y0: minY, x1: maxX, y1: maxY }, seed: Math.floor(rng() * 1e9),
  };
}
