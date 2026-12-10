// Mapa del día: uno distinto cada día, que cambia a las 00:00 hora de España.
// Cada día tiene su clasificación (scores.track = id del día) y se guarda para siempre.
// No cambiar nada de un día ya jugado: invalidaría sus récords y fantasmas.
export const TZ = 'Europe/Madrid';
export const START = '2026-12-03';
// Primeros días: el 3 de diciembre es el mapa que todos probaron (id m1, con sus récords);
// los siguientes reutilizan los trazados que se crearon después (con id nuevo, tabla vacía).
const FIRST = [
  { seed: '2026-12-03', mode: 'sprint', from: 69 },  // Cumbre Helada (nieve)
  { seed: 'dia4-22', mode: 'pro', from: 62 },        // 2026-12-04: trazado propio, a petición del usuario (algo mayor que m1, 2 puentes)
  { seed: 'mapa-20', mode: 'pro', from: 1 },         // Arboleda Ocre (otoño)
  { seed: 'mapa-3', mode: 'pro', from: 97 },         // Pinar del Lago (bosque)
  { seed: 'mapa-11', mode: 'pro', from: 0 },         // Isla Coral (trópico)
  { seed: 'mapa-10', mode: 'pro', from: 30 },        // Cráter Ígneo (volcán)
];
// Después: semilla = fecha, tamaño Pro. FROM guarda (2 cifras en base 36 por día, desde
// el 2026-12-09) el intento de generación que funciona, para generar al instante.
// Más allá de la tabla se busca en el momento (tarda algo más, el resultado es el mismo).
const FROM0 = '2026-12-09';
const FROM = '00040402001500000n0g000604000219010008021p000000020k00020300060a2k02003800010f06040403020002030n011g010302000102056z51020p2d03042i0802190i0c080102036z01000000011o0000010i042m1q00080202013v0f0504070000023f03000a040004050r00001j01000m4m05030602030k0n0k010b0f001c00010j00000102025v02030000010a0000000903021v002706040007000109080101010414002f07060n0100701o000o0w0808030g0g0800041v050606163i480m0009384z0201000c0d035r000400000100012z03011q0h052q0h0q060d090000030801000g01066y0o0c010505060g0o5e020d5c05010403000306010h060000020g000008000017030705030200010a042x01050a010a05000u04010400030400321n000g0101040000000002051b07040000000z01020e06070000020i070e0l02106z0001050404011j1q0a00040c040k09020g040n0b000l0c0c0103011t010g0a070000096i084q0100230g020k2p025300040p0202217304010109000j01';
// Desde el 2026-12-11 (a petición del usuario, el 2026-12-10): mapas más cortos y algo más sencillos, tamaño
// 'daily' de js/track.js. Referencia: m1, el del primer día. Cada día se eligió con la máquina (simulateBot) entre
// 15,3 y 16,9 s (récord esperado ≈ 15 s), como mucho 2 curvas muy cerradas, la mitad con puente, y que no se parezca
// a ninguno de los 60 días anteriores. DFROM = intento elegido de cada día (2 cifras base 36) hasta el 2027-02-28;
// más allá se usa el primer intento válido (sin esos filtros). No cambiar nada de un día ya jugado.
const DFROM0 = '2026-12-11';
const DFROM = '080v000i0e1j030157010w0rka0qd90116180i1y3m1uex0f150x3f1o1q4w0q0l4a1u2l3l0u5y5f0bhcif1yh60e7c4h6yek9bft5x0bcg3yvh6e904140oda84slx4z0g9npn3l3a182lhn6y3h304v1h0w3u';

const dayMs = (key) => Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10));
const keyOf = (ms) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (key, n) => keyOf(dayMs(key) + n * 86400000);

// Fecha de hoy en España (YYYY-MM-DD). ?day=YYYY-MM-DD la fuerza (pruebas).
const dbg = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('day') : null;
const fmtDay = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
export function today() {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dbg || '') && dbg >= START) return dbg;
  return fmtDay.format(new Date());
}
// Milisegundos hasta la próxima medianoche de España
const fmtTime = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
export function msToMidnight() {
  const [h, m, s] = fmtTime.format(new Date()).split(':').map(Number);
  return Math.max(0, (86400 - (h * 3600 + m * 60 + s)) * 1000);
}

export const trackId = (key) => (key === START ? 'm1' : 'd' + key.replace(/-/g, ''));
export function mapForDay(key) {
  const i = Math.round((dayMs(key) - dayMs(START)) / 86400000);
  if (i >= 0 && i < FIRST.length) return { id: trackId(key), day: key, ...FIRST[i] };
  if (key >= DFROM0) {
    const k = Math.round((dayMs(key) - dayMs(DFROM0)) / 86400000);
    const from = 2 * k + 2 <= DFROM.length ? parseInt(DFROM.slice(2 * k, 2 * k + 2), 36) : 0;
    return { id: trackId(key), day: key, seed: key, mode: 'daily', from };
  }
  const j = Math.round((dayMs(key) - dayMs(FROM0)) / 86400000);
  const from = j >= 0 && 2 * j + 2 <= FROM.length ? parseInt(FROM.slice(2 * j, 2 * j + 2), 36) : 0;
  return { id: trackId(key), day: key, seed: key, mode: 'pro', from };
}
// Liga semanal: bloques de 7 días desde START (jueves a miércoles). El 1.º de cada día suma
// un punto; la semana se cierra a las 00:15 del día siguiente a su último día.
export const weekStart = (key) => addDays(START, 7 * Math.floor(Math.round((dayMs(key) - dayMs(START)) / 86400000) / 7));
export const weekEnd = (start) => addDays(start, 6);
// ¿Se ha cerrado ya el día `key`? (a las 00:00 del día siguiente, hora de España)
export function dayClosed(key) {
  const t = today();
  if (t > addDays(key, 1)) return true;
  return t === addDays(key, 1);   // desde el 2026-12-04 el día cierra a las 00:00 (antes 00:15)
}
// Semanas anteriores a la actual, de la más reciente a la más antigua
export function pastWeeks(n = 4) {
  const out = []; let k = addDays(weekStart(today()), -7);
  while (k >= START && out.length < n) { out.push(k); k = addDays(k, -7); }
  return out;
}

// Gran Premio del fin de semana (2026-12-05): un circuito largo de 5 vueltas que se corre sábado y domingo
// (hora de España) y cierra el lunes a las 00:00. Id = 'gp' + fecha del sábado (scores.track).
const dow = (key) => new Date(dayMs(key)).getUTCDay();   // 0 = domingo … 6 = sábado
export const GP_FIRST = '2026-12-05';   // primer Gran Premio: fin de semana del 5–6 de diciembre de 2026 (el 5 es sábado)
export const gpSat = (key) => { const d = dow(key); const s = d === 6 ? key : d === 0 ? addDays(key, -1) : null; return s && s >= GP_FIRST ? s : null; };
export const nextGpSat = (key) => { let k = key; while (dow(k) !== 6 || k < GP_FIRST) k = addDays(k, 1); return k; };
export const gpId = (sat) => 'gp' + sat.replace(/-/g, '');
export const gpClosed = (sat) => today() > addDays(sat, 1);
// GP_FROM: intento de generación que funciona para cada fin de semana desde GP_FIRST (2 cifras base 36), como FROM
const GP_FROM = '0004050002050o0h010f0a0405010757040t05050o0a020008030201221b02000006052r0200050j010u091200030i010s0e0l0o020a07220100000f';
export function gpMap(sat) {
  const j = Math.round((dayMs(sat) - dayMs(GP_FIRST)) / (7 * 86400000));
  const from = j >= 0 && 2 * j + 2 <= GP_FROM.length ? parseInt(GP_FROM.slice(2 * j, 2 * j + 2), 36) : 0;
  return { id: gpId(sat), day: sat, seed: 'gp-' + sat, mode: 'gp', from };
}
// Grandes Premios ya cerrados, del más reciente al más antiguo
export function pastGps(n = 6) {
  const out = []; let k = nextGpSat(today());
  k = addDays(k, -7);
  while (k >= GP_FIRST && out.length < n) { if (gpClosed(k)) out.push(k); k = addDays(k, -7); }
  return out;
}

// Días ya jugados antes de hoy, del más reciente al más antiguo
export function pastDays(n = 14) {
  const out = []; let k = addDays(today(), -1);
  while (k >= START && out.length < n) { out.push(k); k = addDays(k, -1); }
  return out;
}
