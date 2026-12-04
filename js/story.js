// Modo historia (2026-12-05, a petición del usuario): 300 niveles cortos y fijos, ordenados por dificultad,
// con 1–3 estrellas. Solo datos, sin DOM. Cada nivel es siempre el mismo circuito (semilla 'historia-N'):
// nunca cambiar la semilla ni el tamaño de un nivel, porque las estrellas ya ganadas dejarían de tener sentido.
export const STORY_N = 100;   // 100 por ahora (usuario, 2026-12-04); FROM guarda 300 por si se amplía
export const PER_CH = 10;   // niveles por capítulo
// intento de generación que funciona para cada nivel (2 cifras base 36), para que se cree al instante
const FROM = '000f00051a01090008050d0h0i0c0100010106041b02094e1l0c0201010i0a0323550000020c0d0m000c012j00000005040402180a022m0b0k0z0133072n0r01000q000601000501010b0i020x6z0n08050302021003010h010f060003061702010404680b04070e0f0401050e0203000k030m00040m0800130o0205190104010200022u3q000400010f36060301041i00010d0c0003010200050k0t1z04240i052e01000206030u01020w00061o00013k024n050e0d0200000100000h024f00050e01031v0000040d090025030503040629000i00010304020a011k1l000701010403010d051m0003020i0a01052x0g000r030e031r0004060202031l080c020301027g050102001e000501010805000p0f05000t020k020n040004030106000o0p0k0001050f04024l010d';

// Niveles 21–100 rehechos el 2026-12-04 («hazlos un poquito variados»): 9 formas que se van turnando (nunca la
// misma dos niveles seguidos), tamaños y vueltas que cambian. Los 1–20 no se tocan (ya se jugaban).
const SHAPES2 = ['trefoil', 'eight', 'peanut', 'wave', 'square', 'knot', 'limacon', 'star', 'loop'];
const FROM2 = '03000004000000000f0400010207000001000200051j0o000000060500001402000000040500000o000000061o0x00020o000000000900000j0000000005080000000d01000001070300001t00000004';   // intento de generación de los niveles 21–100
function levelDef2(n) {
  const shape = SHAPES2[(n * 5) % SHAPES2.length];
  const k = n % 4;   // 4 y 9 son primos entre sí: cada forma sale con tamaños distintos
  let size = k === 1 ? 'sprint' : k === 3 && n > 40 && shape !== 'square' ? 'gp' : 'pro';
  if (size === 'sprint' && (shape === 'knot' || shape === 'wave')) size = 'pro';
  const laps = size === 'sprint' ? (n > 60 ? 3 : 2) : size === 'gp' ? 1 : n > 55 && n % 3 === 0 ? 2 : 1;
  return { shape, size, laps, seed: 'historia2-' + n, from: FROM2 ? parseInt(FROM2.slice(2 * (n - 21), 2 * (n - 20)), 36) : 0 };
}
// Giros de algunos niveles: brake = frenos contados, clean = salirse es perder, night = de noche siempre
export function levelDef(n) {
  const size = n <= 15 ? 'sprint' : n <= 90 ? 'pro' : n % 2 ? 'pro' : 'gp';
  const laps = n >= 150 ? 2 : 1;
  const brake = n >= 5 && n % 5 === 0;
  const clean = n >= 7 && n % 7 === 0;
  const night = n >= 6 && n % 4 === 2;
  // estrellas: ★ terminar · ★★ y ★★★ por debajo del tiempo de la máquina × f2 / f3 (más exigente al avanzar).
  // Medido: a fondo sin soltar se tarda 1,06–1,38 × la máquina (con salidas); un piloto fino, 0,95–0,99.
  const [f2, f3] = n <= 10 ? [1.12, 1.03] : n <= 40 ? [1.09, 1.01] : n <= 120 ? [1.07, 0.995] : [1.06, 0.985];
  if (n > 20 && n <= STORY_N) return { n, brake, clean, night, f2, f3, ...levelDef2(n) };
  return { n, seed: 'historia-' + n, size, laps, brake, clean, night, f2, f3, from: n <= STORY_N ? parseInt(FROM.slice(2 * n - 2, 2 * n), 36) : 0 };
}
export const twistIcons = (d) => (d.brake ? '🛑' : '') + (d.clean ? '🚫' : '') + (d.night ? '🌙' : '');
export function twistText(d) {
  const t = [];
  if (d.brake) t.push('🛑 Frenos contados');
  if (d.clean) t.push('🚫 Si te sales, pierdes');
  if (d.night) t.push('🌙 De noche');
  return t.join(' · ');
}
// estrellas de un resultado (0 = fallado)
export const starsFor = (time, th2, th3) => (time <= th3 ? 3 : time <= th2 ? 2 : 1);
// premio por estrellas nuevas en un nivel: 3/6/10 de oro acumulado por 1/2/3 estrellas (con los 5 de cada carrera,
// como mucho 15 por nivel: pedido del usuario 2026-12-04); la 1.ª vez de 3 estrellas, 10 rosas;
// al completar por primera vez un nivel múltiplo de 10 (fin de capítulo), 200 de oro y 1 diamante
const STAR_GOLD = [0, 3, 6, 10];
export const CH_GOLD = 100;   // fin de capítulo: 100 de oro, sin diamante (usuario, 2026-12-04; antes 200 + 1 💎)
export function storyReward(n, prev, now) {
  const r = { gold: 0, pink: 0, gems: 0 };
  if (now <= prev) return r;
  r.gold = STAR_GOLD[now] - STAR_GOLD[prev];
  if (now === 3) r.pink += 10;
  if (prev === 0 && n % PER_CH === 0) { r.gold += CH_GOLD; r.ch = true; }
  return r;
}
export const unlocked = (st, n) => n === 1 || (st.s[n - 1] | 0) > 0;
export const totalStars = (st) => Object.values(st.s).reduce((a, b) => a + (b | 0), 0);
// último nivel desbloqueado
export function frontier(st) { let n = 1; while (n < STORY_N && (st.s[n] | 0) > 0) n++; return n; }
