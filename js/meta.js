// Progresión (2026-12-04, a petición del usuario): misiones diarias, racha de días, cofres por nivel,
// oferta del día, pase de temporada y la tercera moneda (diamantes). Solo lógica de datos, sin DOM:
// main.js aplica los premios que devuelven estas funciones. Todo vive en `store` (local y nube).
import { hashStr, mulberry32 } from './track.js?v=20261210a';
import { VEH, RAR_ORDER } from './vehicles.js?v=20261207a';
import { TRAILS } from './trails.js?v=20261207a';

export const GEM_START = 0;
const rng = (key) => mulberry32(hashStr(key + ':ranura-meta'));
const pick = (r, list) => list[Math.floor(r() * list.length)];
const addDays = (key, n) => new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) + n * 86400000).toISOString().slice(0, 10);

// ---------- misiones diarias ----------
// Cada día, 3 misiones (las mismas para todos, elegidas por la fecha). Eventos que las avanzan:
// race (carrera terminada), clean (sin salidas), medal (nivel 1–3), beat (récord propio batido),
// ghost (le ganas al rival de arriba), laps (vueltas), spend (oro gastado), gift (regalo abierto), spin (ruleta).
// Desde MIS4 hay 4 misiones al día (antes 3): 3 generales y 1 de Supervivencia o de la carrera online.
// Las de antes de esa fecha no cambian (cada día se eligen solo entre las que ya existían ese día).
export const MIS4 = '2026-12-09';
export const misCount = (day) => (day >= MIS4 ? 4 : 3);
export const MISSIONS = [
  { id: 'races3', name: 'Termina 3 carreras', ev: 'race', goal: 3, gold: 60 },
  { id: 'races5', name: 'Termina 5 carreras', ev: 'race', goal: 5, gold: 100 },
  { id: 'clean1', name: 'Termina una carrera sin salirte', ev: 'clean', goal: 1, gold: 80 },
  { id: 'clean2', name: 'Termina 2 carreras sin salirte', ev: 'clean', goal: 2, gold: 140 },
  { id: 'pro', name: 'Consigue la medalla Pro o mejor', ev: 'medal2', goal: 1, pink: 50 },
  { id: 'master', name: 'Consigue la medalla Maestro', ev: 'medal3', goal: 1, gold: 100, pink: 20 },
  { id: 'beat', name: 'Bate tu propio récord del día', ev: 'beat', goal: 1, gold: 60 },
  { id: 'beat2', name: 'Bate tu récord del día 2 veces', ev: 'beat', goal: 2, gold: 110 },
  { id: 'ghost', name: 'Gana al rival de arriba (si vas 1.º, al 2.º)', ev: 'ghost', goal: 1, gold: 80 },
  { id: 'laps10', name: 'Corre 10 vueltas', ev: 'laps', goal: 10, pink: 40 },
  { id: 'spend300', name: 'Gasta 300 monedas en la tienda', ev: 'spend', goal: 300, pink: 30 },
  { id: 'gift', name: 'Abre un regalo', ev: 'gift', goal: 1, gold: 30 },
  { id: 'spin', name: 'Prueba una ruleta', ev: 'spin', goal: 1, pink: 30 },
  // 2026-12-08 (a petición del usuario: más misiones): generales nuevas y de los modos (mode: true)
  { id: 'races8', name: 'Termina 8 carreras', ev: 'race', goal: 8, gold: 150, pink: 20, from: MIS4 },
  { id: 'laps20', name: 'Corre 20 vueltas', ev: 'laps', goal: 20, gold: 80, pink: 30, from: MIS4 },
  { id: 'story2', name: 'Supera 2 niveles de Historia', ev: 'story', goal: 2, gold: 70, pink: 20, from: MIS4 },
  { id: 'sv3', name: 'Llega a 3 km en Supervivencia', ev: 'svkm', goal: 3, max: true, gold: 70, pink: 20, mode: true, from: MIS4 },
  { id: 'sv8', name: 'Llega a 8 km en Supervivencia', ev: 'svkm', goal: 8, max: true, gold: 120, pink: 40, mode: true, from: MIS4 },
  { id: 'svchest', name: 'Abre un cofre de Supervivencia', ev: 'svchest', goal: 1, gold: 80, pink: 30, mode: true, from: MIS4 },
  { id: 'svtot', name: 'Recorre 15 km en Supervivencia (sumando partidas)', ev: 'svdist', goal: 15, gold: 90, pink: 30, mode: true, from: MIS4 },
  // las del Reto del día (off: retiradas antes de que saliera ningún día con ellas; se quedan solo para leer copias viejas)
  { id: 'reto', name: 'Termina el Reto del día', ev: 'reto', goal: 1, gold: 60, pink: 20, mode: true, from: MIS4, off: true },
  { id: 'reto3', name: 'Termina el Reto del día 3 veces', ev: 'reto', goal: 3, gold: 100, pink: 30, mode: true, from: MIS4, off: true },
  { id: 'retogoal', name: 'Baja del objetivo del Reto del día', ev: 'retogoal', goal: 1, gold: 120, pink: 40, mode: true, from: MIS4, off: true },
  // carrera online (2026-12-08, sustituye al Reto del día)
  { id: 'online', name: 'Termina una carrera online', ev: 'online', goal: 1, gold: 80, pink: 30, mode: true, from: MIS4 },
  { id: 'onlinewin', name: 'Gana una carrera online', ev: 'onlinewin', goal: 1, gold: 150, pink: 50, mode: true, from: MIS4 },
];
export const MIS_ALL = { gems: 1, pink: 40 };   // premio por completar todas las del día
const MIS_PTS = 10, MIS_ALL_PTS = 20;          // puntos de pase

export function missionsFor(store, day) {
  if (!store.mis || store.mis.day !== day) {
    const r = rng('mis:' + day), all = MISSIONS.filter((q) => !q.off && (!q.from || day >= q.from)), m = [];
    const four = misCount(day) === 4, pool = all.filter((q) => !four || !q.mode);
    // distintas, sin dos del mismo evento (p. ej. races3 y races5 juntas)
    while (m.length < 3 && pool.length) {
      const i = Math.floor(r() * pool.length), d = pool.splice(i, 1)[0];
      if (m.some((x) => MISSIONS.find((q) => q.id === x.id).ev === d.ev)) continue;
      m.push({ id: d.id, n: 0, done: false });
    }
    if (four) { const mp = all.filter((q) => q.mode); m.push({ id: mp[Math.floor(r() * mp.length)].id, n: 0, done: false }); }
    store.mis = { day, m, all: false };
  }
  return store.mis.m.map((x) => ({ ...MISSIONS.find((q) => q.id === x.id), ...x }));
}
// Avanza las misiones de hoy con un evento. Devuelve { done: [misiones recién completadas], all: bool, reward }
export function missionEvent(store, day, ev, n = 1) {
  const list = missionsFor(store, day), done = [];
  let gold = 0, pink = 0, gems = 0, pts = 0;
  for (const m of list) {
    if (m.done) continue;
    const hit = m.ev === ev || (m.ev === 'medal2' && ev === 'medal' && n >= 2) || (m.ev === 'medal3' && ev === 'medal' && n >= 3);
    if (!hit) continue;
    const st = store.mis.m.find((x) => x.id === m.id);
    st.n = Math.min(m.goal, m.max ? Math.max(st.n, n) : st.n + (m.ev.startsWith('medal') ? 1 : n));
    if (st.n >= m.goal) { st.done = true; done.push(m); gold += m.gold || 0; pink += m.pink || 0; pts += MIS_PTS; }
  }
  let all = false;
  if (!store.mis.all && store.mis.m.every((x) => x.done)) { store.mis.all = all = true; gems += MIS_ALL.gems; pink += MIS_ALL.pink; pts += MIS_ALL_PTS; }
  return { done, all, gold, pink, gems, pts };
}

// ---------- racha de días seguidos ----------
// Se cuenta el primer día que terminas una carrera. Día 1 → 7: premio creciente; el 7.º vale el doble y da un diamante.
// Después sigue contando (día 8 = premio del 1.º, 14 = del 7.º…) sin perder la racha mientras juegues cada día.
export const STREAK_GOLD = [40, 60, 80, 100, 120, 140, 480];
export function streakDayReward(k) {   // k = 1..7
  const g = STREAK_GOLD[k - 1];
  return { gold: g, pink: k === 7 ? 50 : 10 + k * 2, gems: k === 7 ? 1 : 0, pts: 10 };
}
// Devuelve null si hoy ya contó; si no, { n, k, reward, lost } (lost = se rompió una racha anterior)
export function touchStreak(store, day) {
  const s = store.streak || (store.streak = { last: '', n: 0 });
  if (s.last === day) return null;
  const lost = s.last && s.last !== addDays(day, -1) && s.n > 1 ? s.n : 0;
  s.n = s.last === addDays(day, -1) ? s.n + 1 : 1;
  s.last = day; s.best = Math.max(s.best || 0, s.n);
  const k = ((s.n - 1) % 7) + 1;
  return { n: s.n, k, reward: streakDayReward(k), lost };
}
export const streakAlive = (store, day) => !!store.streak && (store.streak.last === day || store.streak.last === addDays(day, -1)) && store.streak.n > 0;

// ---------- cofres por nivel ----------
// Al subir de nivel se abre un cofre. Cada 5 niveles trae una estela y cada 10 un vehículo (siempre que te falte).
export function chestFor(store, lv, seed) {
  const r = rng(`chest:${seed}:${lv}`);
  // oro: 120 + 15 por nivel, como mucho 200 (usuario, 2026-12-04; antes subía sin tope: 300 en el nivel 12)
  const c = { lv, gold: Math.min(200, 120 + 15 * lv), pink: 40 + 5 * lv, gems: 0, trail: null, car: null };
  if (r() < 0.2 || lv % 10 === 0) c.gems = 1;
  if (lv % 5 === 0) {
    const pool = TRAILS.filter((t) => t.price > 0 && !store.trOwned.includes(t.id) && RAR_ORDER.indexOf(t.rar) <= 3);
    if (pool.length) c.trail = pick(r, pool).id;
  }
  if (lv % 10 === 0) {
    const pool = VEH.filter((v) => v.price > 0 && !store.owned.includes(v.id) && RAR_ORDER.indexOf(v.rar) <= 3);
    if (pool.length) c.car = pick(r, pool).id;
  }
  return c;
}
// Abre el siguiente cofre pendiente (uno por cada nivel entre store.chestLv y el actual) o devuelve null.
// Desde el 2026-12-06 los cofres no se cobran solos: se abren al subir de nivel o se guardan en 🎁 Regalos.
export function openChest(store, lvNow) {
  if (store.chestLv == null) { store.chestLv = lvNow; return null; }   // jugadores de antes: desde su nivel actual
  if (store.chestLv >= lvNow) return null;
  store.chestLv++;
  const c = chestFor(store, store.chestLv, store.id);
  if (c.trail) store.trOwned.push(c.trail);
  if (c.car != null) store.owned.push(c.car);
  return c;
}

// ---------- oferta del día ----------
// 3 cosas rebajadas, las mismas para todos, que cambian a las 00:00: un vehículo, una estela y un mítico/legendario.
const off = (p, pct) => Math.max(10, Math.round((p * (1 - pct)) / 10) * 10);
export function offersFor(day) {
  const r = rng('offer:' + day);
  const cars = VEH.filter((v) => v.price > 0 && ['comun', 'especial', 'super', 'epico'].includes(v.rar));
  const big = VEH.filter((v) => v.price > 0 && (v.rar === 'mitico' || v.rar === 'legend'));
  const trs = TRAILS.filter((t) => t.price > 0 && t.rar !== 'legend');
  const a = pick(r, cars), b = pick(r, trs), c = pick(r, big);
  return [
    { k: 'car', id: a.id, was: a.price, price: off(a.price, 0.35), pct: 35 },
    { k: 'tr', id: b.id, was: b.price, price: off(b.price, 0.4), pct: 40 },
    { k: 'car', id: c.id, was: c.price, price: off(c.price, 0.25), pct: 25 },
  ];
}
export function offerBought(store, day, i) {
  const o = store.offers; return !!(o && o.day === day && o.bought.includes(i));
}
export function markOffer(store, day, i) {
  if (!store.offers || store.offers.day !== day) store.offers = { day, bought: [] };
  if (!store.offers.bought.includes(i)) store.offers.bought.push(i);
}

// ---------- pase de temporada ----------
// Una temporada por mes. Puntos: carreras (5 + 5 por nivel de medalla), misiones, racha. 30 niveles de 150 puntos (100 hasta el 2026-12-05: un jugador diario lo acababa en 18 días),
// todos gratis. Premios: oro/rosas, diamantes (7, 14, 21, 28), estela (5, 15, 25), vehículo (10, 20) y legendario (30).
export const PASS_LEVELS = 30, PASS_STEP = 150;
export const seasonOf = (day) => day.slice(0, 7);
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const seasonName = (s) => `${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
export function passRewardDef(i) {   // i = 1..30
  if (i === 30) return { leg: true, gems: 3 };
  if (i % 10 === 0) return { car: true, gold: 300 };
  if (i % 7 === 0) return { gems: i === 28 ? 2 : 1 };
  if (i % 5 === 0) return { trail: true };
  return i % 2 ? { gold: 150 + 10 * i } : { pink: 60 + 5 * i };
}
export function passFor(store, day) {
  const s = seasonOf(day);
  if (!store.pass || store.pass.season !== s) store.pass = { season: s, pts: 0, claimed: [] };
  return store.pass;
}
export const passLevel = (p) => Math.min(PASS_LEVELS, Math.floor(p.pts / PASS_STEP));
export function addPassPts(store, day, n) { const p = passFor(store, day); p.pts += n; return p; }
// Cobra el premio del nivel i si está alcanzado y no cobrado. Devuelve el premio concreto o null.
export function claimPass(store, day, i, seed) {
  const p = passFor(store, day);
  if (i < 1 || i > passLevel(p) || p.claimed.includes(i)) return null;
  const d = passRewardDef(i), r = rng(`pass:${p.season}:${seed}:${i}`), out = { lv: i, gold: d.gold || 0, pink: d.pink || 0, gems: d.gems || 0, trail: null, car: null };
  if (d.trail) { const pool = TRAILS.filter((t) => !t.dia && !store.trOwned.includes(t.id) && RAR_ORDER.indexOf(t.rar) >= 0 && RAR_ORDER.indexOf(t.rar) <= 3); if (pool.length) { out.trail = pick(r, pool).id; store.trOwned.push(out.trail); } else out.pink += 300; }
  if (d.car) { const pool = VEH.filter((v) => !v.dia && !store.owned.includes(v.id) && v.price !== 0 && RAR_ORDER.indexOf(v.rar) >= 0 && RAR_ORDER.indexOf(v.rar) <= 3); if (pool.length) { out.car = pick(r, pool).id; store.owned.push(out.car); } else out.gold += 2000; }
  if (d.leg) { const pool = VEH.filter((v) => v.leg && !store.owned.includes(v.id)); if (pool.length) { out.car = pick(r, pool).id; store.owned.push(out.car); } else out.gold += 5000; }
  p.claimed.push(i);
  return out;
}
// ---------- exclusivos con diamantes: títulos de perfil y efectos de meta ----------
export const TITLES = [
  { id: 'novato', name: 'Novato con ganas', gems: 1 }, { id: 'derrape', name: 'Rey del derrape', gems: 2 },
  { id: 'fantasma', name: 'Cazafantasmas', gems: 2 }, { id: 'rayo', name: 'Más rápido que el rayo', gems: 3 },
  { id: 'noche', name: 'Piloto nocturno', gems: 2 }, { id: 'leyenda', name: 'Leyenda viva', gems: 5 },
  { id: 'puente', name: 'Señor de los puentes', gems: 3 }, { id: 'fuera', name: 'Fahhhh', gems: 2 },
  { id: 'crono', name: 'Dueño del crono', gems: 4 }, { id: 'isla', name: 'Rey de la isla', gems: 4 },
  { id: 'maestro', name: 'Maestro absoluto', gems: 5 }, { id: 'turbo', name: 'Turbo humano', gems: 3 },
];
export const TITLE_MAP = Object.fromEntries(TITLES.map((t) => [t.id, t]));
export const FINFX = [
  { id: 'confeti', name: 'Confeti', gems: 2, desc: 'Lluvia de papelitos al cruzar la meta' },
  { id: 'fuegos', name: 'Fuegos artificiales', gems: 4, desc: 'Explosiones de colores' },
  { id: 'oro', name: 'Lluvia dorada', gems: 3, desc: 'Monedas que caen del cielo' },
  { id: 'estrellas', name: 'Estrellas fugaces', gems: 3, desc: 'Estrellas que cruzan la pantalla' },
  { id: 'corazones', name: 'Corazones', gems: 2, desc: 'Amor en la meta' },
  { id: 'rayos', name: 'Tormenta', gems: 4, desc: 'Rayos y truenos' },
];
export const FINFX_MAP = Object.fromEntries(FINFX.map((t) => [t.id, t]));

export const passClaimable = (store, day) => { const p = passFor(store, day), lv = passLevel(p); let n = 0; for (let i = 1; i <= lv; i++) if (!p.claimed.includes(i)) n++; return n; };
