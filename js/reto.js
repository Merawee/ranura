// Reto del día (2026-12-08, a petición del usuario; sustituye a Freno prohibido): un circuito propio cada día
// con un modificador principal que cambia la conducción y, a veces, una regla extra. Igual para todos.
// Sin DOM: main.js construye el circuito con estos datos. La tabla online sigue siendo la de Freno prohibido
// (`mode_scores`, board 'fp' + AAAAMMDD: menos tiempo es mejor), así no hizo falta tocar la base de datos.
// No cambiar MAIN, EXTRA ni la semilla de un día ya jugado.
import { hashStr, mulberry32 } from './track.js?v=20261206j';

// ph = multiplicadores de los parámetros de js/physics.js (P) solo en este circuito
export const MODS = {
  hielo: { icon: '🧊', name: 'Pista helada', desc: 'Menos agarre: frena antes de cada curva', ph: { G: 0.74 } },
  turbo: { icon: '🚀', name: 'Turbo', desc: 'Más velocidad punta y más aceleración', ph: { VMAX: 1.2, ACC: 1.35 } },
  frenos: { icon: '🥵', name: 'Frenos gastados', desc: 'Al soltar frenas la mitad', ph: { BRAKE: 0.5, DRAG: 0.5 } },
  freno: { icon: '🛑', name: 'Freno prohibido', desc: 'Solo puedes soltar el dedo unas pocas veces', brake: true },
  limpio: { icon: '🚫', name: 'Sin salirse', desc: 'Si te sales, se acaba el intento', clean: true },
  noche: { icon: '🌙', name: 'Noche cerrada', desc: 'Solo ves lo que alumbran tus faros', night: true },
  maraton: { icon: '🔁', name: 'Maratón', desc: '3 vueltas en vez de 2', laps: 3 },
};
const MAIN = ['hielo', 'turbo', 'frenos', 'freno'];
// RETO_FROM: intento de generación que funciona para cada día desde RETO_FIRST (2 cifras base 36), como FROM en maps.js:
// el circuito sale idéntico pero al instante (sin buscar, algunos días tardaban 2–3 s). Más allá se busca en el momento.
export const RETO_FIRST = '2026-12-08';
const RETO_FROM = '0407030f0203004r0b00030q0f00000a0i01051x01000700430j1p0101040002080g2m2302010w00080003001p0a0f0c091h0002030772020a100101030d1l0001010e0d020x0202090a070e09025t03160804060001010r0803000c0100010r0b050016074l020401020100010408004c000d050702000w0001010d06000r0v060339000604000601030l0d0000025k034f1t000902000b0g0700000102061e0d000e1y011p0502090p00070k09080000010n03020105030h1j00000b0303030y010501001x00060e0005004q2003060c16020306030501010l030102080e03080200020003057100010s0900010f0055001y020e1d0301040b01040009000800050b0003050800082m01000002031u0b086000030f000000040a06010w030c0001054301020202000b0100060d0202040s05000o00020k07090c020200006z090819090000050101020c02000f4004020300020b00000c0805020902000001004002022d052p040i030610030300060001093f0d01000507000005030k0001063e030801';
const EXTRA = [null, 'limpio', 'noche', 'maraton'];
export const GOAL_F = 1.1;    // objetivo del reto: tiempo de referencia de la máquina × 1,10 (entre Maestro ×1,05 y Pro ×1,17)

const dayN = (d) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000);
// El modificador principal va rotando (nunca el mismo dos días seguidos); la regla extra sale por sorteo.
export function retoFor(day) {
  const r = mulberry32(hashStr('reto:' + day));
  const main = MAIN[(dayN(day) + 1) % MAIN.length];
  let extra = EXTRA[Math.floor(r() * EXTRA.length)];
  if (main === 'freno' && extra === 'maraton') extra = null;   // demasiado largo contando frenadas
  const mods = [main, extra].filter(Boolean);
  const j = dayN(day) - dayN(RETO_FIRST);
  const from = j >= 0 && 2 * j + 2 <= RETO_FROM.length ? parseInt(RETO_FROM.slice(2 * j, 2 * j + 2), 36) : 0;
  const def = { day, seed: 'reto-' + day, from, mods, laps: 2, ph: null, brake: false, clean: false, night: false };
  for (const k of mods) {
    const m = MODS[k];
    if (m.ph) def.ph = { ...(def.ph || {}), ...m.ph };
    if (m.brake) def.brake = true;
    if (m.clean) def.clean = true;
    if (m.night) def.night = true;
    if (m.laps) def.laps = m.laps;
  }
  return def;
}
export const retoTitle = (def) => def.mods.map((k) => `${MODS[k].icon} ${MODS[k].name}`).join(' + ');

// Premios del reto, una vez al día cada uno: terminarlo y bajar del objetivo
export const RETO_DONE = { gold: 60, pink: 25, pts: 20 };
export const RETO_GOAL = { gold: 100, pink: 40, pts: 25 };

// Cofres de Supervivencia: uno cada 5 km, una vez al día cada uno (como mucho 10, hasta 50 km)
export const SV_CHEST_M = 5000, SV_CHEST_MAX = 10;
const CHEST_T = [
  { name: 'BRONCE', icon: '🟫', gold: 25, pink: 10, pts: 10 },
  { name: 'PLATA', icon: '⬜', gold: 40, pink: 20, pts: 10 },
  { name: 'ORO', icon: '🟨', gold: 60, pink: 30, pts: 15 },
  { name: 'DIAMANTE', icon: '💎', gold: 80, pink: 40, pts: 15 },
];
export function svChest(i) {   // i = 1, 2, … (5 km, 10 km…)
  const t = CHEST_T[Math.min(i, 4) - 1];
  return { ...t, i, km: i * 5, gems: i === 5 ? 1 : 0 };   // el de 25 km da además 1 diamante
}
