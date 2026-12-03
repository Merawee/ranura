// Robot perfecto: busca por ensayo y error cuándo acelerar y cuándo soltar para dar el menor
// tiempo posible con la MISMA física que los jugadores (nada de ir más rápido, sin salirse
// nunca). No cuenta en ninguna clasificación: solo es un fantasma contra el que correr.
// Etapa 1: tope de velocidad por tramo (afinado a saltos). Etapa 2: posiciones exactas de
// cada toque de acelerar/soltar (permite soltar en la curva para cerrarse por dentro).
import { DS } from './track.js';
import { step, newCar, P, LAPS, STEP } from './physics.js';

const NC = 8;   // un control de margen cada NC puntos de la pista
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function optimizeRobot(t, budgetMs = 30000, seed = 1) {
  const n = t.n, goal = t.L * LAPS, nc = Math.ceil(n / NC), t0 = clock();
  let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;

  // etapa 1: piloto con tope de velocidad por tramo
  function bot(m) {
    const vs = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = i / NC, j = Math.floor(a), f = a - j, mm = m[j % nc] * (1 - f) + m[(j + 1) % nc] * f;
      vs[i] = Math.abs(t.k[i]) < 1e-5 ? 9999 : Math.sqrt((P.G * mm) / Math.abs(t.k[i]));
    }
    return (c) => {
      if (c.crash > 0) return false;
      const i0 = Math.floor(c.s / DS), look = Math.ceil((c.v * c.v) / (2 * P.BRAKE) / DS) + 6;
      let lim = 9999;
      for (let j = 0; j < look; j++) {
        const v = vs[(i0 + j) % n], x = j * DS, br = P.BRAKE + P.DRAG * v * 0.5, l = Math.sqrt(v * v + 2 * br * x);
        if (l < lim) lim = l;
      }
      return c.v < lim - 1;
    };
  }
  function run(policy, cap) {
    const c = newCar(); let ticks = 0, prev = 0;
    while (c.s < goal) {
      prev = c.s; step(t, c, policy(c)); ticks++;
      if (c.crashes || ticks * STEP > cap) return 999;
    }
    return (ticks - 1 + (goal - prev) / Math.max(1e-6, c.s - prev)) * STEP;
  }
  let m = new Float32Array(nc).fill(0.97), best = run(bot(m), 120);
  const stage1 = t0 + budgetMs * 0.25;
  while (clock() < stage1) {
    const m2 = m.slice(), k = Math.floor(rnd() * nc), w = 1 + Math.floor(rnd() * 3), dv = (rnd() - 0.5) * 0.12;
    for (let q = 0; q < w; q++) m2[(k + q) % nc] = Math.min(1.4, Math.max(0.6, m2[(k + q) % nc] + dv));
    const r = run(bot(m2), best + 0.3);
    if (r < best) { best = r; m = m2; }
  }

  // etapa 2: lista de posiciones donde cambia acelerar/soltar (empieza acelerando)
  let bd = []; {
    const c = newCar(), b = bot(m); let prevOn = true;
    while (c.s < goal) { const th = b(c); if (th !== prevOn) { bd.push(c.s); prevOn = th; } step(t, c, th); }
  }
  const polB = (b) => { let idx = 0; return (c) => { while (idx < b.length && c.s >= b[idx]) idx++; return idx % 2 === 0; }; };
  let bb = run(polB(bd), 120);
  while (clock() < t0 + budgetMs) {
    const b2 = bd.slice(), u = rnd();
    if (u < 0.08 && b2.length > 2) { b2.splice(Math.floor(rnd() * (b2.length - 1)), 2); }            // quita un toque
    else if (u < 0.16) { const p = rnd() * goal * 0.99; b2.push(p, p + 2 + rnd() * 18); }              // añade un toque
    else {
      const sg = [3, 10, 30][Math.floor(rnd() * 3)];
      b2[Math.floor(rnd() * b2.length)] += (rnd() - 0.5) * 2 * sg;
      if (rnd() < 0.3) b2[Math.floor(rnd() * b2.length)] += (rnd() - 0.5) * 2 * sg;
    }
    b2.sort((x, y) => x - y);
    const r = run(polB(b2), bb + 0.3);
    if (r <= bb) { bb = r; bd = b2; }
  }

  // fantasma de la mejor vuelta: [s, d] cada 8 pasos (30 por segundo), como los jugadores
  const c = newCar(), pol = polB(bd), ghost = []; let ticks = 0, prev = 0;
  while (c.s < goal && ticks < 240 * 200) {
    if (ticks % 8 === 0) ghost.push([Math.round(c.s * 10) / 10, Math.round(c.d)]);
    prev = c.s; step(t, c, pol(c)); ticks++;
  }
  const time = (ticks - 1 + (goal - prev) / Math.max(1e-6, c.s - prev)) * STEP;
  return { time, ghost, crashes: c.crashes };
}
