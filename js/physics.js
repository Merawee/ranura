// Física: acelerar manteniendo, frenar soltando; salida si se cruza el borde.
// Dos modos según el circuito (t.free):
//  - clásico (días antiguos): el coche vuelve siempre al carril central.
//  - libre: el coche se mueve por los 3 carriles. Si va demasiado rápido en una
//    curva se abre hacia fuera; al soltar en una curva se cierra hacia dentro
//    (por dentro el recorrido es más corto). Con gas y agarre mantiene su carril.
import { W, DS, sample } from './track.js?v=20261206j';

export const STEP = 1 / 240;
export const LAPS = 2;
export const P = {
  VMAX: 620,      // velocidad máxima (u/s)
  ACC: 470,       // aceleración base
  BRAKE: 560,     // frenada al soltar
  DRAG: 0.55,     // frenada proporcional a la velocidad al soltar
  ROLL: 0.03,     // rozamiento con gas
  G: 1050,        // agarre lateral (u/s²)
  SLIDE: 300,     // velocidad de derrape por exceso de agarre
  RET: 7,        // vuelta al carril tras un derrape (1/s)
  RETMAX: 180,   // velocidad máxima de vuelta al carril (u/s)
  CRASH_T: 1.0,   // segundos fuera de pista
  // modo libre
  TUCK: 120,      // velocidad máxima de cierre hacia dentro al soltar en curva (u/s)
  LAT: 9,         // inercia lateral (1/s): cuanto más alto, más rápido responde
  EDGE: 8,        // sin derrape el coche no pasa de W - EDGE del centro
};

export function newCar() {
  return { s: 0, d: 0, v: 0, ddot: 0, ex: 0, sgn: 0, crash: 0, cx: 0, cy: 0, cvx: 0, cvy: 0, crot: 0, cspin: 0, crashes: 0, slideT: 0 };
}

// Avanza un paso. Devuelve 'crash' si el coche se sale en este paso.
export function step(t, c, throttle) {
  const dt = STEP;
  // t.ph (solo el Reto del día, 2026-12-08): parámetros propios de ese circuito. Los demás usan P y no cambian.
  const Q = t.ph || P;
  if (c.crash > 0) {
    c.crash -= dt;
    c.cx += c.cvx * dt; c.cy += c.cvy * dt;
    const f = Math.pow(0.06, dt); c.cvx *= f; c.cvy *= f;
    c.crot += c.cspin * dt; c.cspin *= Math.pow(0.2, dt);
    if (c.crash <= 0) { c.crash = 0; c.v = 0; c.d = 0; c.ddot = 0; c.ex = 0; }
    return null;
  }
  // velocidad longitudinal
  // t.vmaxAt (solo Supervivencia, 2026-12-05): velocidad máxima que sube con la distancia. Los demás circuitos no lo tienen.
  const VM = t.vmaxAt ? t.vmaxAt(c.s) : Q.VMAX;
  if (throttle) c.v += (Q.ACC * (1 - c.v / VM) - Q.ROLL * c.v) * dt;
  else c.v -= (Q.BRAKE + Q.DRAG * c.v) * dt;
  if (c.v < 0) c.v = 0;

  const q = sample(t, c.s);
  const k = q.k;
  const den = Math.max(0.25, 1 - k * c.d);
  const keff = k / den;
  const alat = c.v * c.v * Math.abs(keff);
  const sgn = Math.sign(k);
  let ddot = 0;
  c.ex = 0;
  const slide = alat > Q.G && sgn !== 0;
  if (slide) {
    const ex = (alat - Q.G) / Q.G;
    c.ex = ex;
    ddot = -sgn * Math.min(P.SLIDE * ex + 20, 420);
    c.v -= c.v * 0.55 * Math.min(ex, 1.5) * dt; // el derrape come velocidad
  }
  if (t.free) {
    // al soltar en curva el coche se cierra hacia dentro (más fuerte cuanto más cerrada)
    if (!slide && !throttle && sgn !== 0 && c.v > 5) ddot = sgn * P.TUCK * Math.min(1, Math.abs(k) * 110);
    ddot = c.ddot + (ddot - c.ddot) * (1 - Math.exp(-P.LAT * dt));
  } else if (!slide && c.d !== 0) {
    // con agarre, el coche vuelve a su carril (el central): nunca cambia solo
    ddot = Math.max(-P.RETMAX, Math.min(P.RETMAX, -c.d * P.RET));
    if (Math.abs(c.d) < 0.3) { c.d = 0; ddot = 0; }
  }
  c.ddot = ddot;
  c.d += ddot * dt;
  if (t.free && !slide && Math.abs(c.d) > W - P.EDGE) { c.d = Math.sign(c.d) * (W - P.EDGE); if (c.d * c.ddot > 0) c.ddot = 0; }
  c.sgn = sgn || c.sgn;
  c.s += (c.v / den) * dt;

  if (Math.abs(c.d) > W + 3) {
    // fuera: sale despedido en la dirección de marcha
    const ang = Math.atan2(q.ty, q.tx) + Math.atan2(ddot, Math.max(c.v, 1));
    const out = c.d > 0 ? 1 : -1;
    c.sgn = -out;
    c.cx = q.x - q.ty * c.d; c.cy = q.y + q.tx * c.d;
    const sp = Math.max(c.v, 120);
    c.cvx = Math.cos(ang) * sp - q.ty * out * 60;
    c.cvy = Math.sin(ang) * sp + q.tx * out * 60;
    c.crot = ang; c.cspin = (out > 0 ? -1 : 1) * 14;
    c.crash = P.CRASH_T;
    c.crashes++;
    c.d = out * (W - 10);
    return 'crash';
  }
  return null;
}

// Piloto automático: frena justo a tiempo antes de cada curva (para el
// tiempo objetivo y para tener un rival cuando aún no hay récords).
export function makeBot(t, margin = 0.97) {
  const n = t.n, vs = new Float32Array(n), Q = t.ph || P;
  for (let i = 0; i < n; i++) vs[i] = Math.abs(t.k[i]) < 1e-5 ? 9999 : Math.sqrt((Q.G * margin) / Math.abs(t.k[i]));
  const vAt = (i, d) => {
    if (!t.free || !d) return vs[i];
    const k = Math.abs(t.k[i] / Math.max(0.25, 1 - t.k[i] * d));
    return k < 1e-5 ? 9999 : Math.sqrt((Q.G * margin) / k);
  };
  return (c) => {
    if (c.crash > 0) return false;
    const i0 = Math.floor(c.s / DS);
    const look = Math.ceil((c.v * c.v) / (2 * Q.BRAKE) / DS) + 6;
    let lim = 9999;
    for (let j = 0; j < look; j++) {
      const v = vAt((i0 + j) % n, c.d), x = j * DS;
      const braking = Q.BRAKE + Q.DRAG * v * 0.5;
      const l = Math.sqrt(v * v + 2 * braking * x);
      if (l < lim) lim = l;
    }
    return c.v < lim - 1;
  };
}

export function simulateBot(t) {
  const c = newCar(), bot = makeBot(t), ghost = [];
  const goal = t.L * (t.laps || LAPS);   // gp: 5 vueltas, duel: 1 (2026-12-05)
  let ticks = 0, prev = 0;
  while (c.s < goal && ticks < 240 * 900) {
    if (ticks % 8 === 0) ghost.push([Math.round(c.s * 10) / 10, Math.round(c.d)]);
    prev = c.s;
    step(t, c, bot(c));
    ticks++;
  }
  const f = (goal - prev) / Math.max(1e-6, c.s - prev);
  return { time: (ticks - 1 + f) * STEP, ghost };
}

// Freno prohibido, cupo ajustado (2026-12-04, a petición del usuario: «sin tanto margen»).
// curves = curvas de la carrera que piden frenar (zonas donde el bot al 95 % suelta; dos zonas a menos
// de 150 u cuentan como una). min = menos frenadas con las que un piloto de frenadas largas (suelta hasta
// bajar HYS) termina sin salirse. Cupo = curvas + 1, y nunca menos de min + 2 (siempre se puede terminar).
function brakeRun(t, budget, HYS) {
  const c = newCar(), bot = makeBot(t, 0.95), goal = t.L * (t.laps || LAPS);
  let ticks = 0, braking = false, left = budget, lim = 0, slow = 0;
  while (c.s < goal && ticks < 240 * 900 && c.crashes === 0 && slow < 240) {
    const want = bot(c);
    if (!want && !braking && left > 0) { braking = true; left--; lim = c.v - HYS; }
    if (braking && c.v <= lim) braking = false;
    step(t, c, !braking);
    slow = c.v < 40 ? slow + 1 : 0;   // frenó hasta pararse: esta estrategia no sirve
    ticks++;
  }
  return { ok: c.crashes === 0 && c.s >= goal, used: budget - left, time: ticks * STEP };
}
export function brakeCurves(t, GAP = 150) {
  const c = newCar(), bot = makeBot(t, 0.95), goal = t.L * (t.laps || LAPS);
  let ticks = 0, z = 0, prev = false, end = -1e9;
  while (c.s < goal && ticks < 240 * 900) {
    const w = bot(c);
    if (!w && !prev && c.s - end > GAP) z++;
    if (w && prev) end = c.s;
    prev = !w;
    step(t, c, w);
    ticks++;
  }
  return z;
}
export function brakeBudget(t) {
  const curves = brakeCurves(t), runs = [];
  for (const H of [150, 200, 250, 300, 350, 400, 450]) { const r = brakeRun(t, 999, H); if (r.ok) runs.push(r); }
  const min = Math.min(...runs.map((r) => r.used));
  const budget = Math.max(curves + 1, min + 2);
  const fit = runs.filter((r) => r.used <= budget);
  return { curves, need: min, budget, time: Math.min(...fit.map((r) => r.time)) };
}
// Cupo de antes (18–31; histéresis 150 × 1,2 + 2), solo como referencia
export function brakeBudgetOld(t, slack = 1.2, extra = 2, HYS = 150) {
  const c = newCar(), bot = makeBot(t, 0.95), goal = t.L * (t.laps || LAPS);
  let ticks = 0, braking = false, n = 0, lim = 0;
  while (c.s < goal && ticks < 240 * 900) {
    const want = bot(c);
    if (!want && !braking) { braking = true; n++; lim = c.v - HYS; }
    if (braking && c.v <= lim) braking = false;
    step(t, c, !braking);
    ticks++;
  }
  return { need: n, budget: Math.ceil(n * slack) + extra, crashes: c.crashes, time: ticks * STEP };
}
// comprueba que se puede terminar con `budget` frenadas sin salirse (misma estrategia)
export function brakeCheck(t, budget, HYS = 150) {
  const c = newCar(), bot = makeBot(t, 0.95), goal = t.L * (t.laps || LAPS);
  let ticks = 0, braking = false, left = budget, lim = 0;
  while (c.s < goal && ticks < 240 * 900) {
    const want = bot(c);
    if (!want && !braking && left > 0) { braking = true; left--; lim = c.v - HYS; }
    if (braking && c.v <= lim) braking = false;
    step(t, c, !braking);
    ticks++;
  }
  return { ok: c.crashes === 0 && c.s >= goal, crashes: c.crashes, left };
}
