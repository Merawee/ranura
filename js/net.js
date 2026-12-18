// Capa online: registro de nombre, envío de tiempos, tabla y fantasmas.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js?v=20261218a';

export const online = !!(SUPABASE_URL && SUPABASE_KEY);
const H = () => ({ apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json' });

async function withTimeout(p, ms = 8000) {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout')), ms); })]).finally(() => clearTimeout(t));
}
async function rpc(fn, body, keepalive = false) {
  const txt = JSON.stringify(body);
  // keepalive deja terminar el envío aunque se cierre la página (el navegador lo limita a 64 KB)
  const r = await withTimeout(fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(), body: txt, keepalive: keepalive && txt.length < 60000 }));
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
async function get(q) {
  const r = await withTimeout(fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: H() }));
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function register(me, name, avatar) {
  return rpc('register_player', { p_id: me.id, p_secret: me.secret, p_name: name, p_avatar: avatar | 0 });
}
// Modos (2026-12-05): Supervivencia (sv + fecha, metros, más es mejor) y Freno prohibido (fp + fecha, ms)
// van a la tabla `mode_scores`; el valor se lee como time_ms para que el resto del código no cambie.
export const isMode = (track) => /^(sv|fp)\d{8}$/.test(track);
export async function submit(me, track, ms, car, avatar, ghost) {
  if (isMode(track)) return rpc('mode_submit', { p_id: me.id, p_secret: me.secret, p_board: track, p_value: ms, p_car: car, p_avatar: avatar | 0, p_ghost: ghost || null });
  return rpc('submit_score', { p_id: me.id, p_secret: me.secret, p_track: track, p_time: ms, p_car: car, p_avatar: avatar | 0, p_ghost: ghost });
}
// estela con la que se hizo una marca ya enviada (2026-12-17): board = mapa, sv…/fp… o 'duel:<id>'
export async function setTrail(me, board, ms, trail) {
  return rpc('set_trail', { p_id: me.id, p_secret: me.secret, p_board: board, p_time: ms | 0, p_trail: trail || null });
}
// mejor marca de Supervivencia de un jugador entre dos tableros (sv + AAAAMMDD), para devolver cofres perdidos
export async function svBest(id, from, to) {
  const r = await get(`mode_scores?select=value&player_id=eq.${encodeURIComponent(id)}&board=gte.${from}&board=lt.${to}&order=value.desc&limit=1`);
  return r[0] ? r[0].value | 0 : 0;
}
// perfil público (estadísticas y vehículo favorito) de cualquier jugador
export async function profile(id) {
  return rpc('public_profile', { p_id: id });
}
export async function rank(me, track) {
  if (isMode(track)) return rpc('mode_rank', { p_board: track, p_id: me.id });
  return rpc('player_rank', { p_track: track, p_id: me.id });
}
export async function top(track, limit = 100) {
  if (isMode(track)) return get(`mode_scores?select=player_id,name,time_ms:value,car,avatar,trail&board=eq.${encodeURIComponent(track)}&order=value.${track.startsWith('sv') ? 'desc' : 'asc'},updated_at.asc&limit=${limit}`);
  return get(`scores?select=player_id,name,time_ms,car,avatar,trail&track=eq.${encodeURIComponent(track)}&order=time_ms.asc,updated_at.asc&limit=${limit}`);
}
// Cuentas: entrar por nombre + PIN de 4 números (desde el 2026-12-04) y guardar el progreso
export async function login(name, secret, pin) {
  return rpc('login_by_name', { p_name: name, p_secret: secret, p_pin: pin });
}
export async function hasPin(me) {
  return rpc('has_pin', { p_id: me.id, p_secret: me.secret });
}
export async function setPin(me, pin, old = null) {
  return rpc('set_pin', { p_id: me.id, p_secret: me.secret, p_pin: pin, p_old: old });
}
export async function loadSave(me) {
  return rpc('load_progress', { p_id: me.id, p_secret: me.secret });
}
export async function putSave(me, data, base, keepalive = false) {
  return rpc('save_progress', { p_id: me.id, p_secret: me.secret, p_data: data, p_base: base | 0 }, keepalive);
}
// Los 5 primeros de cada día de la semana que empieza en `start` (YYYY-MM-DD), con `pos`
export async function week(start) {
  return rpc('week_top', { p_start: start });
}
// Divisiones (2026-12-05): los 5 primeros de cada día entre los jugadores de una división.
// Si el servidor aún no tiene la función, se usa la liga general (todos cuentan como bronce).
export async function weekDiv(start, div) {
  try { return await rpc('week_top_div', { p_start: start, p_div: div }); }
  catch (e) { if (/week_top_div|404|PGRST202/.test(String(e.message))) return div === 'bronce' ? week(start) : []; throw e; }
}
// Carrera online en salas públicas (2026-12-08): ver supabase/2026-12-08-online.sql
export const roomJoin = (me, car, avatar) => rpc('room_join', { p_id: me.id, p_secret: me.secret, p_car: car | 0, p_avatar: avatar | 0 });
export const roomReady = (me, room, ready) => rpc('room_ready', { p_id: me.id, p_secret: me.secret, p_room: room, p_ready: !!ready });
export const roomState = (me, room) => rpc('room_state', { p_id: me.id, p_secret: me.secret, p_room: room });
export const roomLeave = (me, room, keepalive = false) => rpc('room_leave', { p_id: me.id, p_secret: me.secret, p_room: room }, keepalive);
export const roomFinish = (me, room, ms, crashes) => rpc('room_finish', { p_id: me.id, p_secret: me.secret, p_room: room, p_ms: ms | 0, p_crashes: crashes | 0 });
export const roomCount = () => rpc('room_count', {});
// Duelos 1 contra 1 (2026-12-05)
export const duelOpen = (me, bet, target) => rpc('duel_open', { p_id: me.id, p_secret: me.secret, p_bet: bet | 0, p_target: target || null });
export const duelPost = (me, id, ms, ghost, car, avatar) => rpc('duel_post', { p_id: me.id, p_secret: me.secret, p_duel: id, p_time: ms, p_ghost: ghost, p_car: car | 0, p_avatar: avatar | 0 });
export const duelCancel = (me, id) => rpc('duel_cancel', { p_id: me.id, p_secret: me.secret, p_duel: id });
export const duelList = (me) => rpc('duel_list', { p_id: me.id, p_secret: me.secret });
export const duelAccept = (me, id) => rpc('duel_accept', { p_id: me.id, p_secret: me.secret, p_duel: id });
export const duelRelease = (me, id) => rpc('duel_release', { p_id: me.id, p_secret: me.secret, p_duel: id });
export const duelFinish = (me, id, ms, ghost, car, avatar) => rpc('duel_finish', { p_id: me.id, p_secret: me.secret, p_duel: id, p_time: ms, p_ghost: ghost, p_car: car | 0, p_avatar: avatar | 0 });
export const duelAck = (me, id) => rpc('duel_ack', { p_id: me.id, p_secret: me.secret, p_duel: id });
export async function ghost(track, playerId) {
  if (isMode(track)) { const r = await get(`mode_scores?select=name,time_ms:value,car,avatar,ghost,trail&board=eq.${encodeURIComponent(track)}&player_id=eq.${encodeURIComponent(playerId)}`); return r[0] || null; }
  const r = await get(`scores?select=name,time_ms,car,avatar,ghost,trail&track=eq.${encodeURIComponent(track)}&player_id=eq.${encodeURIComponent(playerId)}`);
  return r[0] || null;
}
