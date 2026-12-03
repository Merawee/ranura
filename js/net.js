// Capa online: registro de nombre, envío de tiempos, tabla y fantasmas.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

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
export async function submit(me, track, ms, car, avatar, ghost) {
  return rpc('submit_score', { p_id: me.id, p_secret: me.secret, p_track: track, p_time: ms, p_car: car, p_avatar: avatar | 0, p_ghost: ghost });
}
// perfil público (estadísticas y vehículo favorito) de cualquier jugador
export async function profile(id) {
  return rpc('public_profile', { p_id: id });
}
export async function rank(me, track) {
  return rpc('player_rank', { p_track: track, p_id: me.id });
}
export async function top(track, limit = 100) {
  return get(`scores?select=player_id,name,time_ms,car,avatar&track=eq.${encodeURIComponent(track)}&order=time_ms.asc,updated_at.asc&limit=${limit}`);
}
// Cuentas: entrar por nombre (sin contraseña, decisión del usuario) y guardar el progreso
export async function login(name, secret) {
  return rpc('login_by_name', { p_name: name, p_secret: secret });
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
export async function ghost(track, playerId) {
  const r = await get(`scores?select=name,time_ms,car,avatar,ghost&track=eq.${encodeURIComponent(track)}&player_id=eq.${encodeURIComponent(playerId)}`);
  return r[0] || null;
}
