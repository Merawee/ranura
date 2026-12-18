import { buildTrack, buildSurvival, worldAt, onBridge, W } from './track.js?v=20261210a';
import { STEP, LAPS, P as PHYS, newCar, step, makeBot, simulateBot, brakeBudget } from './physics.js?v=20261208a';
import * as reto from './reto.js?v=20261208a';
import * as story from './story.js?v=20261206j';
import { buildWorld, Ground, drawBridges, drawGantry, CH } from './world.js?v=20261206j';
import { VEH, CATS, FREE, LEGS, RARITY, RAR_ORDER, drawVehicle, avatarURL, AV_COLORS, AV_PAT, AV_PATS, avCol, avPat, avId, avDecode, avEncode, AV_PAT_N, AV_ACC, AV_VIS, AV_STK, CUST_COLORS, CUST_EXTRAS, CUST_TIRES, CUST_GLASS, CUST_TRAILS, customVeh, wheeled, PAINTS, PAINT_MAP, DIAS } from './vehicles.js?v=20261217a';
import * as net from './net.js?v=20261218a';
import * as rt from './rt.js?v=20261218a';
import { TRAILS, TR_MAP, TR_CATS, LEGACY_TR, trailSim, trailDraw } from './trails.js?v=20261207a';
import * as meta from './meta.js?v=20261217a';
import { ROBOTS } from './robots.js?v=20261203q';
import { START, today, msToMidnight, mapForDay, trackId, pastDays, addDays, weekStart, weekEnd, dayClosed, pastWeeks, gpSat, nextGpSat, gpId, gpClosed, gpMap, GP_FIRST } from './maps.js?v=20261210a';

const $ = (id) => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d'), gameCtx = ctx;

// ---------- datos guardados ----------
const KEY = 'ranura.v2';
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let store = load(KEY) || {};
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
if (!store.id) {
  const old = load('ranura.v1');
  if (old && old.id) Object.assign(store, { id: old.id, secret: old.secret, name: old.name, mute: !!old.mute, races: old.races | 0 });
}
// valores por defecto y migraciones (también al entrar en otra cuenta o al bajar la de la nube)
function fixStore() {
  store.id ||= uuid();
  store.secret ||= uuid() + uuid();
  store.dev ||= uuid().slice(0, 8);   // id de este dispositivo (solo local) para saber si una subida a la nube llegó (ver pushSave)
  store.cust ||= {};   // personalización de cada vehículo
  store.avatar ??= avId(Math.floor(Math.random() * AV_COLORS.length), 0);
  store.veh ??= 0; store.owned ||= [...FREE]; store.coins ??= 150; store.xp ??= 0; store.races ??= 0; store.mute ??= false;
  store.pb ||= {}; store.hist ||= {}; store.meds ||= [0, 0, 0]; store.cups ||= [0, 0, 0]; store.giftAt ??= 0;
  store.pink ??= 75;   // monedas rosas (estelas), desde el 2026-12-04; se empieza con 75
  store.trOwned ||= [];  // estelas compradas (ids de js/trails.js)
  // quien ya tenía una estela puesta desde «Personalizar» (antes gratis) se la queda
  for (const c of Object.values(store.cust)) if (c && c.trail) { if (!TR_MAP[c.trail]) delete c.trail; else if (!store.trOwned.includes(c.trail)) store.trOwned.push(c.trail); }
  store.weeks ||= {}; store.weekWins ??= 0;   // liga semanal: semanas ya cerradas y semanas ganadas
  // progresión (2026-12-04): diamantes, pinturas, títulos y efectos de meta comprados; cofres desde el nivel actual
  store.gems ??= meta.GEM_START; store.paints ||= []; store.titles ||= []; store.fx ||= [];
  store.chestLv ??= levelInfo(store.xp).lv;
  // divisiones (2026-12-05, quitadas el 2026-12-04 a petición del usuario): se conservan los datos, ya no se usan
  store.div ||= 'bronce'; store.divs ||= {}; store.divs[weekStart(today())] ||= store.div;
  store.duelS ||= { w: 0, l: 0, d: 0 };   // duelos ganados, perdidos y empatados
  store.story ||= { s: {}, t: {} };        // modo historia: estrellas (s) y mejor tiempo en ms (t) de cada nivel
  // premios de hoy de Supervivencia y del Reto del día (2026-12-08): cofres abiertos, reto terminado y objetivo
  if (!store.modes || store.modes.day !== today()) store.modes = { day: today(), chests: 0, done: false, goal: false };
  // cofres de Supervivencia por abrir (2026-12-17): e = conseguidos, o = abiertos (claves «AAAAMMDD:n»); pendientes = e − o
  store.svBox ||= { e: [], o: [] };
  { const lim = addDays(today(), -60).replace(/-/g, ''), b = store.svBox, open = new Set(b.o);
    b.e = b.e.filter((k) => !(open.has(k) && k.slice(0, 8) < lim)); b.o = b.o.filter((k) => b.e.includes(k)); }
  if (!store.owned.includes(store.veh)) store.veh = store.owned[0] ?? 0;
  // historial: cada entrada lleva su día. m1 es el 3 de diciembre; los mapas fijos m2–m6
  // de la versión anterior se quedan guardados pero ya no cuentan para copas.
  if (store.hist.m1) store.hist.m1.day ||= START;
  for (const [k, h] of Object.entries(store.hist)) if (!h.day) h.final = true;
  // los fantasmas de días pasados ocupan espacio: se guardan los de las últimas dos semanas
  { const keep = new Set([today(), ...pastDays(14)].map(trackId)); for (const k of Object.keys(store.pb)) if (/^(m1|d\d{8})$/.test(k) && !keep.has(k)) delete store.pb[k]; }
  // los del Gran Premio se guardan 3 fines de semana; los de duelo no se guardan nunca
  { const lim = addDays(today(), -21).replace(/-/g, ''); for (const k of Object.keys(store.pb)) if (/^gp\d{8}$/.test(k) && k.slice(2) < lim) delete store.pb[k]; }
  // Supervivencia y Freno prohibido: solo se guarda el récord del día
  { const k = today().replace(/-/g, ''); for (const id of Object.keys(store.pb)) if (/^(sv|fp)\d{8}$/.test(id) && id.slice(2) !== k) delete store.pb[id]; }
  delete store.map; delete store.mode;
}
fixStore();
const GIFT_H = 2, SPIN = 600;         // regalo cada 2 h (desde el 2026-12-04; antes 4 h); ruleta de vehículos: 600 de oro (antes 500; subida con los premios nuevos)
const SPIN_TR = 200, GIFT_PINK = 75, RACE_PINK = 2;   // ruleta de estelas (rosas), regalo y carrera en rosas
const WPTS = [5, 3, 2, 1, 0];          // puntos de liga por puesto del día (1.º–5.º)
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
// cada cambio se guarda aquí y, poco después, en la cuenta (nube)
let pushT = 0, pushing = false, changeN = 0;
const save = () => { store.at = Date.now(); store.dirty = true; changeN++; saveLocal(); schedulePush(); };
saveLocal();
const myVeh = () => customVeh(VEH[store.veh] || VEH[0], store.cust[store.veh]);
// vehículo de un fantasma con la estela con la que corrió esa carrera (2026-12-17: antes salía la de serie del vehículo)
const ghostVeh = (car, trail) => { const v = VEH[car] || VEH[0]; return trail && TR_MAP[trail] ? customVeh(v, { trail }) : v; };
let raceTrail = '';   // estela puesta al empezar la carrera (se guarda con el récord y viaja con el fantasma)
const ownVeh = (v) => (store.owned.includes(v.id) ? customVeh(v, store.cust[v.id]) : v);
const me = () => ({ id: store.id, secret: store.secret });

// ---------- cuenta en la nube ----------
// Se entra con solo el nombre (decisión del usuario). El progreso viaja en saves.data con un
// número de revisión: si otro dispositivo guardó antes, se mezclan las dos copias.
const SYNC = ['name', 'avatar', 'veh', 'owned', 'coins', 'xp', 'races', 'pb', 'hist', 'meds', 'cups', 'giftAt', 'giftV', 'weeks', 'weekWins', 'cust', 'fav', 'tries', 'pink', 'trOwned', 'at',
  'gems', 'streak', 'mis', 'chestLv', 'offers', 'pass', 'paints', 'titles', 'title', 'fx', 'fxOn', 'div', 'divs', 'duelS', 'story', 'modes', 'acks', 'svBox', 'svComp'];
function snapshot() {
  const d = {};
  for (const k of SYNC) if (store[k] !== undefined) d[k] = store[k];
  // de los récords personales solo viaja el fantasma de hoy (el único con el que se corre)
  const cur = trackId(today());
  d.pb = {}; for (const [k, p] of Object.entries(store.pb)) d.pb[k] = k === cur ? p : { ms: p.ms };
  d.acks = { ...(store.acks || {}) };
  return d;
}
// a = este dispositivo, b = la nube (la misma cuenta). Lo ganado se suma como unión o máximo;
// monedas, vehículo en uso, nombre y casco vienen de la copia tocada más recientemente.
// Monedas, rosas y diamantes (arreglo 2026-12-05: un PC con una copia vieja de la cuenta que abría el
// regalo antes de bajar la nube era «el más reciente» y pisaba el saldo del móvil): se suma a la nube lo
// que este dispositivo ganó o gastó desde su última copia acordada con ella (`wBase`, solo local).
const WALLET = ['coins', 'pink', 'gems'];
const walletOf = (d) => (d ? { coins: d.coins | 0, pink: d.pink ?? 75, gems: d.gems | 0 } : undefined);
function mergeSave(a, b) {
  const n = (b.at || 0) > (a.at || 0) ? b : a, m = { ...a };
  for (const k of ['name', 'avatar', 'veh', 'cust', 'fav', 'title', 'fxOn', 'div']) if (n[k] !== undefined) m[k] = n[k];
  for (const k of WALLET) {
    if (b[k] === undefined) continue;
    if (!a.dirty) m[k] = b[k];                                                         // aquí no hay nada sin subir: manda la nube
    else if (a.wBase) m[k] = Math.max(0, b[k] + ((a[k] | 0) - (a.wBase[k] | 0)));      // nube + lo hecho aquí
    else if (n === b) m[k] = b[k];                                                     // copias de antes del arreglo
  }
  m.divs = { ...(b.divs || {}), ...(a.divs || {}) };
  m.acks = { ...(a.acks || {}), ...(b.acks || {}) };
  { const x = a.svBox || {}, y = b.svBox || {}; m.svBox = { e: [...new Set([...(x.e || []), ...(y.e || [])])], o: [...new Set([...(x.o || []), ...(y.o || [])])] }; }
  m.svComp = Math.max(a.svComp | 0, b.svComp | 0);   // última subida de cada dispositivo que ya está en la nube
  m.duelS = { w: 0, l: 0, d: 0 }; for (const k of ['w', 'l', 'd']) m.duelS[k] = Math.max((a.duelS || {})[k] | 0, (b.duelS || {})[k] | 0);
  m.tries = {};
  for (const o of [b.tries || {}, a.tries || {}]) for (const [k, v] of Object.entries(o)) m.tries[k] = Math.max(m.tries[k] | 0, v | 0);
  for (const k of ['owned', 'trOwned', 'paints', 'titles', 'fx']) m[k] = [...new Set([...(a[k] || []), ...(b[k] || [])])];
  for (const k of ['xp', 'races', 'weekWins', 'giftAt', 'giftV', 'at', 'chestLv']) m[k] = Math.max(a[k] || 0, b[k] || 0);
  // progresión: racha, misiones, ofertas y pase → la copia más avanzada; si son del mismo día/temporada, lo mejor de cada una
  { const x = a.streak, y = b.streak; m.streak = !x ? y : !y ? x : x.last === y.last ? { ...x, n: Math.max(x.n, y.n), best: Math.max(x.best || 0, y.best || 0) } : x.last > y.last ? x : y; }
  { const x = a.mis, y = b.mis; m.mis = !x ? y : !y ? x : x.day !== y.day ? (x.day > y.day ? x : y)
    : { day: x.day, all: !!(x.all || y.all), m: x.m.map((q) => { const o = (y.m || []).find((z) => z.id === q.id) || q; return { id: q.id, n: Math.max(q.n | 0, o.n | 0), done: !!(q.done || o.done) }; }) }; }
  { const x = a.offers, y = b.offers; m.offers = !x ? y : !y ? x : x.day !== y.day ? (x.day > y.day ? x : y) : { day: x.day, bought: [...new Set([...x.bought, ...y.bought])] }; }
  { const x = a.pass, y = b.pass; m.pass = !x ? y : !y ? x : x.season !== y.season ? (x.season > y.season ? x : y)
    : { season: x.season, pts: Math.max(x.pts | 0, y.pts | 0), claimed: [...new Set([...x.claimed, ...y.claimed])] }; }
  for (const k of ['meds', 'cups']) m[k] = [0, 1, 2].map((i) => Math.max((a[k] || [])[i] || 0, (b[k] || [])[i] || 0));
  m.pb = { ...(b.pb || {}) };
  // en Supervivencia (sv…) el récord es la mayor distancia; en lo demás, el menor tiempo
  for (const [k, p] of Object.entries(a.pb || {})) { const q = m.pb[k], better = k.startsWith('sv') ? q && p.ms > q.ms : q && p.ms < q.ms; if (!q || better || (p.ms === q.ms && p.ghost && !q.ghost)) m.pb[k] = p; }
  m.hist = { ...(b.hist || {}) };
  for (const [k, h] of Object.entries(a.hist || {})) {
    const q = m.hist[k]; if (!q) { m.hist[k] = h; continue; }
    const f = h.final ? h : q.final ? q : h;
    m.hist[k] = { ...q, ...h, medal: Math.max(h.medal || 0, q.medal || 0), ms: Math.min(h.ms ?? 1e9, q.ms ?? 1e9), final: !!(h.final || q.final), rank: f.rank, total: f.total };
  }
  m.weeks = { ...(b.weeks || {}), ...(a.weeks || {}) };
  // premios de los modos de hoy: el día más reciente y, si es el mismo, lo ya cobrado en cualquiera de las dos
  { const x = a.modes, y = b.modes; m.modes = !x ? y : !y ? x : x.day !== y.day ? (x.day > y.day ? x : y)
    : { day: x.day, chests: Math.max(x.chests | 0, y.chests | 0), done: !!(x.done || y.done), goal: !!(x.goal || y.goal) }; }
  // historia: lo mejor de cada nivel (más estrellas, menor tiempo)
  { const x = a.story || { s: {}, t: {} }, y = b.story || { s: {}, t: {} }; m.story = { s: { ...y.s }, t: { ...y.t } };
    for (const [k, v] of Object.entries(x.s || {})) m.story.s[k] = Math.max(v | 0, m.story.s[k] | 0);
    for (const [k, v] of Object.entries(x.t || {})) m.story.t[k] = m.story.t[k] ? Math.min(v, m.story.t[k]) : v; }
  return m;
}
function adopt(data, rev) {
  const keep = { id: store.id, secret: store.secret, mute: store.mute, pending: store.pending, dirty: store.dirty };
  // Arreglo 2026-12-17 (saldos distintos): si nuestra última subida SÍ llegó a la nube aunque no recibimos la respuesta
  // (p. ej. la subida «keepalive» al cerrar la app en el móvil), la nube ya incluye lo ganado/gastado hasta entonces:
  // se cuenta desde ese saldo y no desde wBase, que lo sumaría (o restaría) dos veces.
  const hit = data.acks && store.dev && Array.isArray(store.sent) && store.sent.find((x) => x.sid === data.acks[store.dev]);
  const a = hit ? { ...store, wBase: hit.w } : store;
  store = Object.assign(mergeSave(a, data), keep, { rev, wBase: walletOf(data), sent: [] });
  fixStore(); saveLocal(); afterSync();
}
// repinta lo que esté a la vista tras recibir datos de la nube
function afterSync() {
  wallet();
  if (!$('home').classList.contains('hide')) refreshHome();
  if (!$('pGarage').classList.contains('hide') && !spinning) renderGarage();
  if (!$('pMeta').classList.contains('hide')) renderMeta();
}
// monedas de oro, rosas y diamantes en todas las barras
function wallet() {
  for (const [id, v] of [['coins', store.coins], ['gCoins', store.coins], ['pinks', store.pink], ['gPink', store.pink], ['gems', store.gems], ['gGems', store.gems], ['mGems', store.gems], ['dCoins', store.coins], ['oCoins', store.coins]]) $(id).textContent = v;
  $('metaDot').classList.toggle('hide', !meta.passClaimable(store, day));
}
function schedulePush() { clearTimeout(pushT); pushT = setTimeout(() => pushSave(), 2500); }
async function pushSave(keepalive = false) {
  if (!net.online || !store.name || pushing) return;
  pushing = true; clearTimeout(pushT);
  try {
    for (let i = 0; i < 3; i++) {
      const n0 = changeN, snap = snapshot(), sid = uuid().slice(0, 12);
      snap.acks[store.dev] = sid;
      store.sent = [...(Array.isArray(store.sent) ? store.sent : []), { sid, w: walletOf(snap) }].slice(-8); saveLocal();   // subidas sin respuesta aún (ver adopt)
      const r = await net.putSave(me(), snap, store.rev | 0, keepalive);
      if (r && r.ok) { store.rev = r.rev; store.wBase = walletOf(snap); store.acks = snap.acks; store.sent = []; if (changeN === n0) store.dirty = false; else schedulePush(); saveLocal(); break; }
      if (r && r.error === 'conflict') { adopt(r.data, r.rev); continue; }
      break;   // sin registrar aún (noplayer) o sin permiso: se reintenta en el próximo cambio
    }
  } catch {} finally { pushing = false; }
}
// al abrir: bajar la copia de la nube si es más nueva y subir la nuestra si hay cambios
async function syncCloud() {
  if (!net.online || !store.name) return;
  try {
    const r = await net.loadSave(me());
    if (!r || !r.ok) return;
    if (r.data && r.rev > (store.rev | 0)) adopt(r.data, r.rev);
    if (!r.data || store.dirty) await pushSave();
  } catch {}
}
// entrar en una cuenta que ya existe con su nombre y su PIN
async function switchAccount(name, pin) {
  if (store.name && store.dirty) await pushSave();
  const r = await net.login(name, store.secret, pin);
  if (!r || !r.ok) return r;
  const keep = { secret: store.secret, mute: store.mute, pinOk: true, dev: store.dev };
  // si la cuenta aún no tiene copia en la nube, at = 0: al llegar la de su otro dispositivo, manda esa
  store = Object.assign({ ...(r.data || {}) }, keep, { id: r.id, name: r.name, avatar: r.data && r.data.avatar != null ? r.data.avatar : r.avatar | 0, rev: r.rev | 0, dirty: false, pending: false, wBase: walletOf(r.data) });
  if (!r.data) store.at = 0;
  fixStore(); saveLocal();
  return r;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && store.dirty) pushSave(true); });

// ---------- mapa del día ----------
// Circuitos en juego (2026-12-05): el del día (kind 'day'), el Gran Premio del fin de semana ('gp', 5 vueltas)
// y los de duelo ('duel', 2 vueltas largas, semilla del servidor). Todos con la misma física.
const tracks = {}, shapes = {};
// solo el trazado y el mundo (para nombres de días pasados); m = {id, day, seed, mode, from}
function shapeOf(m) {
  if (!shapes[m.id]) {
    const t = m.surv ? buildSurvival(m.seed) : buildTrack(m.seed, m.mode, m.from, m.shape); t.free = true;
    if (m.laps) t.laps = m.laps;
    if (m.surv) t.vmaxAt = survVmax;
    if (m.ph) t.ph = Object.fromEntries(Object.entries(PHYS).map(([k, v]) => [k, v * (m.ph[k] || 1)]));   // Reto del día
    shapes[m.id] = { t, w: buildWorld(t) };
  }
  return shapes[m.id];
}
// Supervivencia: la velocidad máxima sube un 4 % por km, hasta +40 %
const survVmax = (s) => PHYS.VMAX * (1 + Math.min(0.4, s / 1000 * 0.04));
const getShape = (day) => shapeOf(mapForDay(day));
function trOf(m, kind) {
  if (!tracks[m.id]) {
    const { t, w } = shapeOf(m), bot = m.surv ? { time: 0, ghost: [] } : simulateBot(t);
    const tr = tracks[m.id] = { id: m.id, day: m.day, kind, m, t, w, bot, ground: new Ground(t, w), th3: bot.time * 1.05, th2: bot.time * 1.17 };
    // Freno prohibido (y niveles de historia con frenos contados): cupo de frenadas; las estrellas se miden con ese estilo
    let ref = bot.time;
    if (m.brake) { const bb = brakeBudget(t); tr.brakes = bb.budget; ref = Math.max(ref, bb.time); }
    if (kind === 'story') { tr.level = m.level; tr.th2 = ref * m.f2; tr.th3 = ref * m.f3; }
    if (kind === 'story') { tr.night = !!m.night; tr.clean = !!m.clean; }
  }
  return tracks[m.id];
}
const getT = (day) => trOf(mapForDay(day), 'day');
const getGp = (sat) => trOf(gpMap(sat), 'gp');
const getDuelTR = (seed) => trOf({ id: 'duel:' + seed, day: today(), seed, mode: 'duel', from: 0 }, 'duel');
// carrera online (2026-12-08): circuito pro de 2 vueltas con la semilla que da el servidor a la sala
const getOnlineTR = (seed) => trOf({ id: 'on:' + seed, day: today(), seed, mode: 'pro', from: 0, laps: 2 }, 'online');
// Modos de 2026-12-05: Supervivencia (pista sin fin del día), Freno prohibido (mapa propio del día) e Historia (niveles fijos)
const ymd = (d) => d.replace(/-/g, '');
const getSurv = (d) => trOf({ id: 'sv' + ymd(d), day: d, seed: 'surv-' + d, surv: true }, 'surv');
const getStory = (n) => {
  // solo se guarda en memoria el nivel que se mira (y el que está en pista)
  for (const id of Object.keys(tracks)) if (/^st\d+$/.test(id) && id !== 'st' + n && id !== TR.id) { delete tracks[id]; delete shapes[id]; }
  const L = story.levelDef(n); return trOf({ id: 'st' + n, day: today(), seed: L.seed, mode: L.size, from: L.from, shape: L.shape, laps: L.laps, brake: L.brake, night: L.night, clean: L.clean, level: n, f2: L.f2, f3: L.f3 }, 'story'); };
let day = today();
let TR = getT(day), T = TR.t;
const laps = () => T.laps || LAPS;   // vueltas del circuito en pista (los del día: 2, GP: 5, duelo: 2)
let mode = 'day';                    // qué se ve en el inicio: 'day' | 'gp' | 'surv' (duelos, online e historia van por su panel; el Reto del día 'chal' se quitó el 2026-12-08)
// el circuito que corresponde a lo que se ve en el inicio
const modeTR = () => (mode === 'gp' ? getGp(gpShown()) : mode === 'surv' ? getSurv(day) : getT(day));
const MODE_NAME = { surv: 'Supervivencia', chal: 'el Reto del día' }, MODE_TITLE = { surv: 'Supervivencia', chal: 'Reto del día' };
const gpActive = () => !!gpSat(day);                       // ¿hay Gran Premio en marcha (sábado o domingo)?
const gpShown = () => gpSat(day) || nextGpSat(day);        // el GP que se enseña en la pestaña: el de este finde o el próximo
const fmtDist = (u) => (u >= 10000 ? (u / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(u / 10) * 10 + ' m');
const histName = (h) => (h.gp ? shapeOf(gpMap(h.day)).w.name + ' (GP)' : getShape(h.day).w.name);
const fmtDay = (d) => { const [, m, dd] = d.split('-'); return `${+dd} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][+m - 1]}`; };
const medalFor = (tr, time) => (time <= tr.th3 ? 3 : time <= tr.th2 ? 2 : 1);
const MEDAL = ['', 'Novato', 'Pro', 'Maestro'];

// ---------- vista y cámara ----------
let dpr = 1, cw = 0, ch = 0, S = 1;           // S = píxeles de dispositivo por unidad
const cam = { x: 0, y: 0 };
function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = window.innerWidth; ch = window.innerHeight;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const sc = Math.min(cw / 330, ch / 700);    // unas 330 unidades a lo ancho en vertical
  S = Math.max(4, Math.round(CH * sc * dpr)) / CH;
  TR.ground.setScale(S);
}
window.addEventListener('resize', layout);
function useTR(tr) {
  if (TR !== tr) {
    TR.ground.cache.clear();
    if (TR.kind === 'duel' || TR.kind === 'story' || TR.kind === 'online') { delete tracks[TR.id]; delete shapes[TR.id]; }          // cada duelo y sala son únicos; los niveles se rehacen al instante
    else if ((TR.kind === 'day' || TR.kind === 'surv') && TR.day !== day) { delete tracks[TR.id]; if (TR.kind !== 'day') delete shapes[TR.id]; }   // el día de ayer ya no hace falta
  }
  TR = tr; T = TR.t;
  TR.ground.setScale(S);
  resetDemo();
  trails.clear(); skids.length = 0;
}
const setTrack = (d) => useTR(getT(d));
// cambia lo que se ve en el inicio: el mapa del día o el Gran Premio
function setMode(m) {
  mode = m;
  useTR(modeTR());
  rival = null; board.delete(TR.id);
  refreshHome();
}

// ---------- sonido ----------
let ac = null, eng = null;
function audioInit() {
  if (ac || store.mute) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 7;
    f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination);
    o1.start(); o2.start();
    eng = { o1, o2, f, g };
    loadClips();
  } catch { ac = null; }
}
function engine(v, on, active) {
  if (!eng) return;
  const t = ac.currentTime, fr = 46 + v * 0.26;
  eng.o1.frequency.setTargetAtTime(fr, t, 0.03); eng.o2.frequency.setTargetAtTime(fr * 0.5, t, 0.03);
  eng.f.frequency.setTargetAtTime(400 + v * 2.6 + (on ? 500 : 0), t, 0.05);
  eng.g.gain.setTargetAtTime(active && !store.mute ? 0.03 + (on ? 0.022 : 0) : 0, t, 0.06);
}
function beep(freq, dur = 0.12, vol = 0.12, type = 'square') {
  if (!ac || store.mute) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
}
function noise(dur = 0.35, vol = 0.25) {
  if (!ac || store.mute) return;
  const n = ac.sampleRate * dur, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol;
  s.buffer = b; s.connect(g); g.connect(ac.destination); s.start();
}
// Celebración al cruzar la meta final y voz al descarrilar (si no cargan, suena lo sintetizado)
const CLIPS = { win: 'sonidos/meta.mp3?v=2', fuera: 'sonidos/fuera.mp3?v=5' }, clipBuf = {}, clipNow = {};
function loadClips() {
  for (const [k, url] of Object.entries(CLIPS)) {
    fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => b && new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
      .then((buf) => { if (buf) clipBuf[k] = buf; }).catch(() => {});
  }
}
const clipEl = {};   // respaldo con <audio> si Web Audio no llegó a decodificar el archivo
function clip(k, vol = 1) {
  if (store.mute) return false;
  if (!ac || !clipBuf[k]) {
    try { const a = clipEl[k] || (clipEl[k] = new Audio(CLIPS[k])); a.currentTime = 0; a.volume = 1; a.play().catch(() => {}); return true; } catch { return false; }
  }
  try { clipNow[k]?.stop(); } catch {}
  const s = ac.createBufferSource(), g = ac.createGain();
  g.gain.value = vol; s.buffer = clipBuf[k]; s.connect(g); g.connect(ac.destination); s.start();
  clipNow[k] = s;
  return true;
}
// Sonido al descarrilar: el «Fahhhh» del TikTok que pasó el usuario (2026-12-03), siempre el mismo
function voz() {
  try { clipNow.fuera?.stop(); } catch {} try { clipEl.fuera?.pause(); } catch {}
  clip('fuera', 1);
}
const chime = () => { beep(880, 0.1, 0.1, 'triangle'); setTimeout(() => beep(1320, 0.18, 0.1, 'triangle'), 90); };
const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

// ---------- estado ----------
let state = 'menu';             // menu | count | race | done | watch
let car = newCar(), prevCar = { ...car };
let ticks = 0, countT = 0, lapTimes = [], ghostRec = [], throttle = false, finishTime = 0, lights = 0;
let demo = newCar(), demoPrev = { ...demo }, demoBot = makeBot(T, 0.93);
let rival = null;                // {name, time, ghost, car, avatar, cpu, me}
let watchG = null, watchT = 0;
// Freno prohibido: frenadas que quedan (null = sin límite), si la de ahora cuenta y si el dedo estaba puesto
let brakesLeft = null, braking = false, lastTh = false;
// Supervivencia / niveles sin salirse: la carrera acaba tras salirse (endAt = metros), y km anunciado
let endAt = null, survKm = 0, storyFail = false, runChests = 0;
// Supervivencia (2026-12-08): lápidas de los demás (dónde acabaron hoy) y la siguiente por adelantar
let tombs = [], tombNext = 0;
const modesToday = () => { if (!store.modes || store.modes.day !== day) store.modes = { day, chests: 0, done: false, goal: false }; return store.modes; };
const storyGhost = {};   // mejor fantasma de cada nivel de historia en esta sesión (no se guarda: ocuparía mucho)
const pointers = new Set(); let keyDown = false;
const AUTO = new URLSearchParams(location.search).has('auto'); let autoBot = null;   // depuración
const isThrottle = () => pointers.size > 0 || keyDown;
const pb = () => store.pb[TR.id] || null;
function resetDemo() { demo = newCar(); demoPrev = { ...demo }; demoBot = makeBot(T, 0.93); }

function showOnly(...ids) {
  for (const id of ['home', 'hud', 'pReg', 'pRes', 'pGarage', 'pProfile', 'pBoard', 'pSet', 'pRival', 'pMsg', 'pGift', 'pMeta', 'pDuel', 'pStory', 'pOnline']) $(id).classList.toggle('hide', !ids.includes(id));
}

// Supervivencia ya acabada (trompo de «¡FIN!» en pantalla): repetir o salir primero cierra la partida
// y enseña los resultados, para no perder los metros, el oro ni el récord (2026-12-17)
function survEnding() { if (TR.kind === 'surv' && state === 'race' && endAt != null) { finishTime = ticks * STEP; finish(); return true; } return false; }
function startRace() {
  if (survEnding()) return;
  if (TR.kind === 'gp' && !gpActive()) { toast('El Gran Premio se corre el sábado y el domingo'); return; }
  audioInit();
  showOnly('hud');
  car = newCar(); prevCar = { ...car };
  raceTrail = curTrail();
  ticks = 0; countT = 0; lapTimes = []; ghostRec = []; finishTime = 0; acc = 0; lights = 0;
  trails.clear(); skids.length = 0;
  brakesLeft = TR.brakes ?? null; braking = false; lastTh = false; endAt = null; survKm = 0; storyFail = false; runChests = 0;
  state = 'count';
  if (!AUTO) {   // el piloto automático (pruebas) no cuenta carreras ni intentos
    store.races++;
    if (TR.kind === 'day') store.tries = { [TR.id]: ((store.tries || {})[TR.id] | 0) + 1 };   // intentos del mapa de hoy; se reinicia con cada mapa
    save();
  }
  $('hRestart').classList.toggle('hide', noRepeat());   // en un duelo o una carrera online no se repite: una sola carrera
  $('hLap').textContent = TR.kind === 'surv' ? '0 m' : `VUELTA 1/${laps()}`; $('hTime').textContent = '00.00'; $('hDelta').textContent = '';
  $('hBrakes').classList.toggle('hide', brakesLeft == null); $('hBrakes').classList.remove('out');
  if (TR.kind === 'surv') { rival = null; loadBoard(TR.id); buildTombs(); }
  else if (TR.kind === 'story') { const g = storyGhost[TR.level]; rival = g ? { name: 'Tu mejor', time: g.ms, ghost: g.ghost, car: g.car ?? store.veh, trail: g.tr, avatar: store.avatar, me: true } : null; }
  const h = $('hint'); h.classList.toggle('hide', store.races > 3); h.style.opacity = 1;
  if (TR.kind === 'online') { rival = null; onRemote.clear(); onSendT = 0; if (onLate > 0) countT = Math.min(LIGHT * 2 - STEP, onLate); onLate = 0; }   // los rivales van en directo
  else if (TR.kind !== 'surv' && TR.kind !== 'story' && (!rival || rival.auto)) { pickDefaultRival(); loadBoard(TR.id); }
  autoBot = AUTO ? makeBot(T, 0.985) : null;
  showRivalPill();
  const p = worldAt(T, 0, 0); cam.x = p.x; cam.y = p.y;
}
function exitToMenu() { if (survEnding()) return; state = 'menu'; banner(''); if (TR.kind === 'duel' && duel) abandonDuel(); if (TR.kind === 'online') { leaveOnline(true); toast('Has abandonado la carrera online'); } if (TR.kind === 'story') openStory(TR.level); else openHome(); }

let bannerT = 0;
function banner(text, ms = 1000) {
  const m = $('banner'); m.textContent = text; m.classList.toggle('show', !!text);
  clearTimeout(bannerT); if (text) bannerT = setTimeout(() => m.classList.remove('show'), ms);
}

const LIGHT = 0.6;
function tick() {
  if (state === 'count') {
    countT += STEP;
    const l = Math.min(3, Math.floor(countT / LIGHT) + 1);
    if (l !== lights) { lights = l; if (l < 3) beep(440, 0.14); }
    if (countT >= LIGHT * 2) { state = 'race'; lights = 3; beep(880, 0.35, 0.14); banner('¡YA!', 600); }
    return;
  }
  if (state !== 'race') return;
  // Supervivencia y niveles «sin salirse»: tras la salida se ve el trompo un momento y se acaba
  if (endAt != null && car.crash <= 0.35) { finishTime = ticks * STEP; finish(); return; }
  if (ticks % 8 === 0) ghostRec.push([Math.round(car.s * 10) / 10, Math.round(car.d)]);
  prevCar = { ...car };
  const lapBefore = Math.floor(car.s / T.L);
  // Freno prohibido: cada vez que se levanta el dedo gasta una frenada; sin frenadas, soltar no frena
  let th = throttle;
  if (brakesLeft != null) {
    if (!th && lastTh) {
      if (brakesLeft > 0) { brakesLeft--; braking = true; if (!brakesLeft) { banner('¡ÚLTIMO FRENO!', 900); $('hBrakes').classList.add('out'); } }
      else { braking = false; banner('¡SIN FRENOS!', 900); buzz(40); }
    }
    lastTh = th;
    if (!th && !braking) th = true;
  }
  const r = step(T, car, th);
  ticks++;
  if (ticks === 240) lights = 0;
  if (r === 'crash') {
    car.bridge = onBridge(T, car.s); noise(0.2, 0.08); voz(); buzz(60);
    if (TR.kind === 'surv' || TR.clean) { endAt = car.s; storyFail = TR.kind !== 'surv'; banner(TR.kind === 'surv' ? '¡FIN!' : '¡FUERA! NIVEL FALLADO', 1400); }
    else banner('¡FUERA!', 800);
  }
  if (TR.kind === 'surv' && endAt == null) {
    const km = Math.floor(car.s / 1000);
    if (km > survKm) {
      survKm = km;
      // cada 5 km, un cofre (se cobran al acabar; los de hoy ya abiertos no se repiten)
      if (km % 5 === 0 && km / 5 <= reto.SV_CHEST_MAX) {
        const i = km / 5, c = reto.svChest(i), md = modesToday(), got = i <= (md.chests | 0);
        // 2026-12-17: el cofre se guarda en el momento (antes solo se cobraba al ver los resultados y se
        // perdía al repetir o salir durante el trompo); se abre luego desde 🎁, como los de nivel
        if (!got && !AUTO) { md.chests = i; svEarn(day, i); runChests++; save(); }
        banner(got ? `${km} KM · cofre de hoy ya conseguido` : `🎁 ¡COFRE DE ${c.name}! · guardado`, 1500); if (!got) { chime(); buzz(30); }
      } else { banner(`${km} KM · ¡MÁS RÁPIDO!`, 1000); beep(990, 0.12, 0.1, 'triangle'); }
    }
    // has adelantado la lápida de alguien
    while (tombNext < tombs.length && car.s > tombs[tombNext].s) {
      const tb = tombs[tombNext++];
      if (tb.me) banner('⭐ ¡Superas tu récord de hoy!', 1100); else banner(`🪦 ¡Has superado a ${tb.name}!`, 1100);
      beep(1180, 0.09, 0.1, 'triangle');
    }
  }
  const lap = Math.floor(car.s / T.L);
  if (lap > lapBefore) {
    const f = (lap * T.L - prevCar.s) / Math.max(1e-6, car.s - prevCar.s);
    const tCross = (ticks - 1 + f) * STEP;
    lapTimes.push(tCross - lapTimes.reduce((a, b) => a + b, 0));
    if (lap >= laps()) { finishTime = tCross; finish(); return; }
    beep(660, 0.1); banner('¡ÚLTIMA VUELTA!', 1200);
  }
  if (ticks > 240 * (TR.kind === 'surv' ? 900 : 240)) { exitToMenu(); toast('Carrera demasiado larga'); }
}

// ---------- progreso ----------
function levelInfo(xp) {
  let lv = 1, need = 100, rest = xp;
  while (rest >= need) { rest -= need; lv++; need = 100 + (lv - 1) * 60; }
  return { lv, rest, need };
}
function addCoins(n) { store.coins = Math.max(0, store.coins + n); save(); wallet(); }
function addPink(n) { store.pink = Math.max(0, store.pink + n); save(); wallet(); }
function addGems(n) { store.gems = Math.max(0, (store.gems | 0) + n); save(); wallet(); }
// texto de un premio {gold, pink, gems}
const rewardText = (o) => [o.gold ? `+${o.gold} <span class="coin"></span>` : '', o.pink ? `+${o.pink} <span class="pcoin"></span>` : '', o.gems ? `+${o.gems} <span class="gcoin"></span>` : ''].filter(Boolean).join(' &nbsp;');
// Puntos del pase por carrera (pedido del usuario 2026-12-04): solo +10 si ganas y +15 si terminas sin salirte nunca.
const PASS_WIN = 10, PASS_CLEAN = 15;
// extra / why: puntos de más de Supervivencia y del Reto del día (2026-12-08), en la misma línea
function passLines(won, clean, lines, extra = 0, why = []) {
  const pts = (won ? PASS_WIN : 0) + (clean ? PASS_CLEAN : 0) + extra;
  if (!pts) return;
  grant({ pts });
  lines.push(`🎫 Pase de temporada: +${pts} puntos (${[won && `${PASS_WIN} por ganar`, clean && `${PASS_CLEAN} por no salirte`, ...why].filter(Boolean).join(' + ')})`);
}
// aplica un premio {gold, pink, gems, pts} (pts = puntos del pase de temporada)
function grant(o) {
  if (o.gold) store.coins += o.gold; if (o.pink) store.pink += o.pink; if (o.gems) store.gems = (store.gems | 0) + o.gems;
  if (o.pts) meta.addPassPts(store, day, o.pts);
  save(); wallet();
}
// resultado de meta.missionEvent → premios y líneas de texto (lines) o avisos (toast)
function applyMissions(r, lines) {
  if (!r.done.length && !r.all) return;
  grant(r);
  for (const m of r.done) { const t = `✅ Misión: ${m.name} · ${rewardText(m)}`; lines ? lines.push(t) : toast(t.replace(/<[^>]+>/g, (s) => (s.includes('pcoin') ? '🩷' : s.includes('gcoin') ? '💎' : '🪙'))); }
  if (r.all) { const t = `🏅 ¡Todas las misiones de hoy! ${rewardText(meta.MIS_ALL)}`; lines ? lines.push(t) : toast('🏅 ¡Todas las misiones de hoy! +1 💎 +40 🩷'); }
  if (!lines) chime();
}
const missionEv = (ev, n = 1) => applyMissions(meta.missionEvent(store, day, ev, n), null);

// ---------- fin de carrera ----------
async function finish() {
  if (TR.kind === 'surv' || TR.kind === 'story') return finishMode();
  if (TR.kind === 'online') return finishOnline();
  $('bCont').textContent = 'CONTINUAR'; $('bAgain').textContent = 'REPETIR';
  state = 'done';
  ghostRec.push([Math.round(T.L * laps() * 10) / 10, Math.round(car.d)]);
  const time = finishTime, ms = Math.round(time * 1000);
  const isDuel = TR.kind === 'duel';
  const old = pb(), improved = !AUTO && !isDuel && (!old || ms < old.ms);
  if (improved) store.pb[TR.id] = raceTrail ? { ms, ghost: ghostRec, tr: raceTrail } : { ms, ghost: ghostRec };
  const medal = medalFor(TR, time);
  // el piloto automático (?auto, solo pruebas) no da premios ni guarda récords: así no se pueden
  // sacar monedas, medallas ni un récord del bot que luego se enviaría con flushPending.
  // Los duelos no dan medallas ni entran en el historial (solo oro, rosas, XP y misiones).
  const h = AUTO || isDuel ? { ms, medal: 3 } : (store.hist[TR.id] ||= { day: TR.day, gp: TR.kind === 'gp' || undefined, ms, medal: 0 });
  let coins = AUTO ? 0 : 5, xp = AUTO ? 0 : isDuel ? 25 : 20 + medal * 10;
  if (medal > h.medal) {
    for (let m = h.medal + 1; m <= medal; m++) { coins += [0, 10, 25, 50][m]; store.meds[m - 1]++; }
    h.medal = medal;
  }
  if (improved && old) coins += 5;
  h.ms = Math.min(h.ms, ms);
  const lvBefore = levelInfo(store.xp).lv;
  if (!AUTO) { store.xp += xp; addCoins(coins); addPink(RACE_PINK); save(); }
  if (!clip('win')) improved ? chime() : beep(520, 0.25, 0.12, 'triangle');
  // progresión: misiones, racha y pase de temporada (nunca con el piloto automático)
  const lines = [];
  if (!AUTO) {
    const ev = [['race', 1], ['laps', laps()]];
    if (!isDuel) ev.push(['medal', medal]);
    if (!car.crashes) ev.push(['clean', 1]);
    if (improved && old) ev.push(['beat', 1]);
    if (time < ghostTarget() / 1000) ev.push(['ghost', 1]);
    for (const [e, n] of ev) applyMissions(meta.missionEvent(store, day, e, n), lines);
    const st = meta.touchStreak(store, day);
    if (st) { grant(st.reward); lines.push(`🔥 Racha: día ${st.n}${st.k === 7 ? ' · ¡semana completa, premio doble!' : ''} · ${rewardText(st.reward)}${st.lost ? `<br><span class="muted">Se perdió la racha anterior de ${st.lost} días</span>` : ''}`); }
    // pase: 10 por ganar al fantasma con el que corres y 15 por no salirte nunca (los duelos ganados dan sus 10 al resolverse)
    passLines(!isDuel && time < ghostTarget() / 1000, !car.crashes, lines);
  }
  $('rExtra').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');

  $('rHead').textContent = isDuel ? '⚔️ ¡DUELO!' : TR.kind === 'gp' ? '🏁 ¡GRAN PREMIO!' : '¡META!';
  $('rMedalBox').classList.toggle('hide', isDuel); $('bAgain').classList.toggle('hide', isDuel);
  $('rTime').textContent = isDuel && duel && duel.role === 'b' ? fmtVs(ms, duel.a.time) : fmt(time);
  const tag = $('rTag');
  if (isDuel) { tag.textContent = duel && duel.role === 'b' ? `Contra ${duel.a.name}: ${fmtVs(duel.a.time, ms)}` : 'TU TIEMPO QUEDA COMO RETO'; tag.className = 'tag'; }
  else if (improved && old) { tag.textContent = 'NUEVO RÉCORD PERSONAL'; tag.className = 'tag ok'; }
  else if (improved) { tag.textContent = TR.kind === 'gp' ? 'PRIMER TIEMPO DEL GRAN PREMIO' : 'PRIMER TIEMPO DEL DÍA'; tag.className = 'tag ok'; }
  else if (AUTO) { tag.textContent = 'PILOTO AUTOMÁTICO · NO CUENTA'; tag.className = 'tag'; }
  else { tag.textContent = `Tu récord: ${fmt(old.ms / 1000)} (+${(time - old.ms / 1000).toFixed(2)})`; tag.className = 'tag'; }
  const sp = $('rSplits'); sp.textContent = '';
  lapTimes.forEach((l, i) => { const s = document.createElement('span'); s.textContent = `V${i + 1} ${fmt(l)}`; sp.append(s); });
  if (car.crashes) { const s = document.createElement('span'); s.textContent = `${car.crashes} salida${car.crashes > 1 ? 's' : ''}`; sp.append(s); }
  $('rMedal').className = 'mico m' + medal; $('rMedal').textContent = '★';
  $('rMedalName').textContent = 'Medalla ' + MEDAL[medal];
  $('rNext').textContent = medal === 3 ? '¡La mejor medalla!' : `${MEDAL[medal + 1]}: baja de ${fmt(medal === 2 ? TR.th3 : TR.th2)}`;
  $('rCoins').textContent = '+' + coins; $('rPink').textContent = '+' + (AUTO ? 0 : RACE_PINK); $('rXp').textContent = `+${xp} XP`;
  const li = levelInfo(store.xp);
  $('rLevel').textContent = li.lv > lvBefore ? `¡SUBES A NIVEL ${li.lv}!` : `Nivel ${li.lv} · ${li.rest} / ${li.need} XP`;
  $('rBar').style.width = '0';
  requestAnimationFrame(() => requestAnimationFrame(() => { $('rBar').style.width = (100 * li.rest / li.need).toFixed(1) + '%'; }));
  if (rival && !rival.cpu && !rival.me) $('rPlace').textContent = time < rival.time / 1000 ? `Has batido a ${rival.name}` : `${rival.name} sigue delante (${fmt(rival.time / 1000)})`;
  else $('rPlace').textContent = '';
  showOnly('pRes');
  if (store.fxOn && !AUTO) finishFx(store.fxOn);
  // cofre por nivel: se ofrece abrirlo ya; si no, se queda guardado en 🎁 Regalos
  offerChest();

  if (isDuel) { duelAfterRace(ms); return; }
  if (!net.online || AUTO) return;               // el piloto automático nunca puntúa
  try {
    const r = improved ? await submitScore(ms) : await net.rank(me(), TR.id);
    // carrera empezada antes de medianoche y terminada después: el servidor ya no acepta el mapa de ayer
    if (r && r.error === 'track') { $('rPlace').textContent = TR.kind === 'gp' ? 'El Gran Premio ya se cerró (o aún no está activo en el servidor): el tiempo se reenviará' : 'El mapa de ayer ya se cerró: este tiempo no entra en la tabla'; if (TR.kind === 'gp') { store.pending = true; save(); } return; }
    if (r && r.rank) { $('rPlace').textContent = `Puesto ${r.rank} de ${r.total}${TR.kind === 'gp' ? ' en el GP' : ' hoy'}` + ($('rPlace').textContent ? ' · ' + $('rPlace').textContent : ''); h.rank = r.rank; h.total = r.total; save(); }
    loadBoard(TR.id);
  } catch { store.pending = true; save(); }
}
// Fin de carrera de los modos (Supervivencia e Historia; el Reto del día se quitó el 2026-12-08).
// Mismos premios básicos que una carrera normal; no dan medallas ni copas ni entran en el historial.
async function finishMode() {
  state = 'done';
  const k = TR.kind, surv = k === 'surv', sto = k === 'story';
  const time = finishTime, ms = Math.round(time * 1000);
  const dist = surv ? Math.max(1, Math.min(200000, Math.floor(endAt ?? car.s))) : 0;
  const failed = sto && storyFail;   // nivel «sin salirse» en el que te saliste
  if (!surv) ghostRec.push([Math.round((failed ? car.s : T.L * laps()) * 10) / 10, Math.round(car.d)]);
  // salirse a propósito en segundos no da nada: el nivel fallado no paga y la supervivencia paga por km
  const pays = !AUTO && !failed && (!surv || dist >= 1000);
  let coins = pays && !surv ? 5 : 0, pink = pays ? RACE_PINK : 0, gems = 0, xp = pays ? 20 : 0;
  let improved = false, old = null, stars = 0, prevStars = 0, passPts = 0;
  const lines = [], passWhy = [];
  if (surv) {
    old = store.pb[TR.id] || null; improved = !AUTO && (!old || dist > old.ms);
    if (improved) store.pb[TR.id] = { ms: dist };
    // 2026-12-04, a petición del usuario: oro −60 % (antes 4 por km) y XP −50 % (antes 20 + 5 por km, máx. 60)
    if (!AUTO) { const km = Math.floor(dist / 1000); coins += Math.round(km * 4 * 0.4); xp = Math.round((xp + Math.min(60, km * 5)) * 0.5); }
    if (!AUTO) {
      // cofres de cada 5 km: ya se guardaron al pasar por el pórtico; se abren desde 🎁 (2026-12-17)
      if (runChests) lines.push(`🎁 ${runChests === 1 ? 'Has conseguido 1 cofre' : `Has conseguido ${runChests} cofres`}: ábre${runChests === 1 ? 'lo' : 'los'} en 🎁`);
      // pase: 2 puntos por km, como mucho 40
      const kp = Math.min(40, Math.floor(dist / 1000) * 2); if (kp) { passPts += kp; passWhy.unshift(`${kp} por los km`); }
    }
  } else {
    const n = TR.level;
    prevStars = store.story.s[n] | 0;
    stars = failed ? 0 : story.starsFor(time, TR.th2, TR.th3);
    if (!AUTO && !failed) {
      const rw = story.storyReward(n, prevStars, stars);
      coins += rw.gold; pink += rw.pink; gems += rw.gems; xp += stars * 5;
      if (stars > prevStars) store.story.s[n] = stars;
      if (!store.story.t[n] || ms < store.story.t[n]) store.story.t[n] = ms;
      if (!storyGhost[n] || ms < storyGhost[n].ms) storyGhost[n] = { ms, ghost: ghostRec, car: store.veh, tr: raceTrail };
      if (rw.ch) lines.push(`📖 ¡Capítulo ${n / story.PER_CH} completado! ${rewardText({ gold: story.CH_GOLD })}`);
    }
  }
  const lvBefore = levelInfo(store.xp).lv;
  if (!AUTO) { store.xp += xp; store.coins += coins; store.pink += pink; store.gems = (store.gems | 0) + gems; save(); wallet(); }
  if (failed) beep(220, 0.35, 0.12, 'sawtooth'); else if (!clip('win')) improved || stars > prevStars ? chime() : beep(520, 0.25, 0.12, 'triangle');
  if (!AUTO && !failed) {
    const ev = [['race', 1], ['laps', surv ? Math.floor(dist / 4000) : laps()]];
    if (sto) ev.push(['medal', stars]);
    if (!car.crashes) ev.push(['clean', 1]);
    if (sto && stars > 0) ev.push(['story', 1]);
    if (surv) { const km = Math.floor(dist / 1000); ev.push(['svkm', km], ['svdist', km]); }   // «abre un cofre» cuenta al abrirlo (svOpen)
    for (const [e, n] of ev) if (n > 0) applyMissions(meta.missionEvent(store, day, e, n), lines);
    const st = meta.touchStreak(store, day);
    if (st) { grant(st.reward); lines.push(`🔥 Racha: día ${st.n}${st.k === 7 ? ' · ¡semana completa, premio doble!' : ''} · ${rewardText(st.reward)}${st.lost ? `<br><span class="muted">Se perdió la racha anterior de ${st.lost} días</span>` : ''}`); }
    passLines(sto && !failed, !surv && !car.crashes, lines, passPts, passWhy);
  }
  $('rExtra').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
  $('rHead').textContent = surv ? '♾️ SUPERVIVENCIA' : `📖 NIVEL ${TR.level}${failed ? ' · FALLADO' : ''}`;
  $('rTime').textContent = surv ? fmtDist(dist) : fmt(time);
  const tag = $('rTag');
  if (AUTO) { tag.textContent = 'PILOTO AUTOMÁTICO · NO CUENTA'; tag.className = 'tag'; }
  else if (failed) { tag.textContent = 'Te has salido: en este nivel no se puede'; tag.className = 'tag'; }
  else if (sto) { tag.textContent = stars > prevStars ? (prevStars ? '¡MÁS ESTRELLAS!' : '¡NIVEL SUPERADO!') : `Tu mejor: ${fmt((store.story.t[TR.level] || ms) / 1000)}`; tag.className = stars > prevStars ? 'tag ok' : 'tag'; }
  else if (improved && old) { tag.textContent = 'NUEVO RÉCORD PERSONAL'; tag.className = 'tag ok'; }
  else if (improved) { tag.textContent = 'PRIMERA MARCA DE HOY'; tag.className = 'tag ok'; }
  else { tag.textContent = surv ? `Tu récord de hoy: ${fmtDist(old.ms)}` : `Tu récord: ${fmt(old.ms / 1000)} (+${(time - old.ms / 1000).toFixed(2)})`; tag.className = 'tag'; }
  const sp = $('rSplits'); sp.textContent = '';
  const chip = (t) => { const e = document.createElement('span'); e.textContent = t; sp.append(e); };
  if (surv) { chip(`Tiempo ${fmt(time)}`); chip(`Vel. máx. +${Math.round((survVmax(dist) / PHYS.VMAX - 1) * 100)} %`); }
  else lapTimes.forEach((l, i) => chip(`V${i + 1} ${fmt(l)}`));
  if (sto && TR.brakes != null) chip(`Frenos: ${TR.brakes - Math.max(0, brakesLeft)} de ${TR.brakes}`);
  if (car.crashes && !surv) chip(`${car.crashes} salida${car.crashes > 1 ? 's' : ''}`);
  $('rMedalBox').classList.toggle('hide', !sto);
  if (sto) {
    $('rMedal').className = 'mico m' + Math.max(1, stars); $('rMedal').textContent = stars ? '★' : '✖';
    $('rMedalName').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('rNext').textContent = failed ? 'Termina sin salirte para pasar' : stars === 3 ? '¡Tres estrellas!' : `${'★'.repeat(stars + 1)}: baja de ${fmt(stars === 2 ? TR.th3 : TR.th2)}`;
  }
  $('bAgain').classList.remove('hide'); $('bAgain').textContent = 'REPETIR';
  $('bCont').textContent = sto ? (!failed && TR.level < story.STORY_N ? 'SIGUIENTE' : 'NIVELES') : 'CONTINUAR';
  $('rCoins').textContent = '+' + coins; $('rPink').textContent = '+' + pink; $('rXp').textContent = `+${xp} XP`;
  const li = levelInfo(store.xp);
  $('rLevel').textContent = li.lv > lvBefore ? `¡SUBES A NIVEL ${li.lv}!` : `Nivel ${li.lv} · ${li.rest} / ${li.need} XP`;
  $('rBar').style.width = '0';
  requestAnimationFrame(() => requestAnimationFrame(() => { $('rBar').style.width = (100 * li.rest / li.need).toFixed(1) + '%'; }));
  $('rPlace').textContent = '';
  showOnly('pRes');
  if (store.fxOn && !AUTO && !failed) finishFx(store.fxOn);
  offerChest(runChests > 0);
  if (sto || !net.online || AUTO) return;
  // tabla del día del modo (si el servidor aún no tiene las tablas nuevas, no pasa nada: queda el récord local)
  try {
    const r = improved ? await submitScore(surv ? dist : ms) : await net.rank(me(), TR.id);
    if (r && r.rank) $('rPlace').textContent = `Puesto ${r.rank} de ${r.total} hoy`;
    loadBoard(TR.id);
  } catch { if (improved) { store.pending = true; save(); } }   // sin red: se reenvía al volver (flushPending)
}
async function submitScore(ms) {
  const p = pb();
  let r = await net.submit(me(), TR.id, ms, store.veh, store.avatar, p ? p.ghost : ghostRec);
  if (r && r.error === 'noplayer') {
    const g = await net.register(me(), store.name, store.avatar);
    if (g && g.ok) r = await net.submit(me(), TR.id, ms, store.veh, store.avatar, p ? p.ghost : ghostRec);
  }
  // la estela con la que se hizo la marca (para que los demás vean el fantasma con ella)
  const tr = p ? p.tr : raceTrail;
  if (r && r.ok && tr && TR.kind !== 'surv') net.setTrail(me(), TR.id, ms, tr).catch(() => {});
  return r;
}
async function flushPending() {
  if (!net.online || !store.pending || !store.name) return;
  try {
    await net.register(me(), store.name, store.avatar);   // por si el registro se quedó sin hacer
    const ids = [trackId(day), 'sv' + ymd(day), 'fp' + ymd(day)]; if (gpActive()) ids.push(gpId(gpSat(day)));
    for (const id of ids) {
      const p = store.pb[id];
      if (!p || (!p.ghost && !id.startsWith('sv'))) continue;   // la supervivencia no lleva fantasma (solo metros)
      let r = await net.submit(me(), id, p.ms, store.veh, store.avatar, p.ghost);
      if (r && r.error === 'noplayer') { await net.register(me(), store.name, store.avatar); r = await net.submit(me(), id, p.ms, store.veh, store.avatar, p.ghost); }
      if (r && r.ok && p.tr) await net.setTrail(me(), id, p.ms, p.tr).catch(() => {});
    }
    store.pending = false; save();
  } catch {}
}
// Copas de los días ya cerrados: puesto final en el mapa de ese día
async function settleTournaments() {
  if (!net.online) return;
  const done = [];
  for (const [id, h] of Object.entries(store.hist)) {
    if (h.final || !h.day || !(h.gp ? gpClosed(h.day) : dayClosed(h.day))) continue;
    try {
      const r = await net.rank(me(), id);
      h.final = true;
      if (r && r.rank) {
        h.rank = r.rank; h.total = r.total;
        let c = 0, pk = 0;
        if (h.gp) { settleGp(h, r); continue; }
        if (r.rank <= 3) { store.cups[r.rank - 1]++; c = [200, 100, 50][r.rank - 1]; pk = [80, 40, 20][r.rank - 1]; }
        addCoins(c); addPink(pk);
        done.push({ h, c, pk });
      }
    } catch { break; }
  }
  save();
  if (done.length) {
    const best = done.reduce((a, b) => (a.h.rank <= b.h.rank ? a : b));
    const total = done.reduce((a, b) => a + b.c, 0), tpk = done.reduce((a, b) => a + b.pk, 0);
    const lines = done.map((d) => `${histName(d.h)} (${fmtDay(d.h.day)}): puesto ${d.h.rank} de ${d.h.total}`).join('<br>');
    const wp = done.reduce((a, d) => a + (WPTS[d.h.rank - 1] || 0), 0);
    const pts = wp ? `<br><span class="muted">👑 +${wp} punto${wp !== 1 ? 's' : ''} en la liga semanal</span>` : '';
    message(best.h.rank <= 3 ? '🏆' : '🏁', best.h.rank <= 3 ? ['¡CAMPEÓN!', '¡SEGUNDO PUESTO!', '¡TERCER PUESTO!'][best.h.rank - 1] : 'MAPA CERRADO', `${lines}<br><br><span class="coin"></span> <b>+${total}</b>${tpk ? ` &nbsp;<span class="pcoin"></span> <b>+${tpk}</b>` : ''}${pts}`);
  }
}

// Premios del Gran Premio al cerrarse (lunes 00:00): 1.º legendario + 3 💎, 2.º 1500 + 2 💎, 3.º 800 + 1 💎, top 10 300, el resto 100
function settleGp(h, r) {
  const rank = r.rank, g = { gold: 0, gems: 0 };
  let car = null;
  if (rank === 1) { const pool = LEGS.filter((v) => !store.owned.includes(v.id)); if (pool.length) { car = pool[Math.floor(Math.random() * pool.length)]; store.owned.push(car.id); } else g.gold += 5000; g.gems = 3; store.cups[0]++; }
  else if (rank === 2) { g.gold = 1500; g.gems = 2; store.cups[1]++; }
  else if (rank === 3) { g.gold = 800; g.gems = 1; store.cups[2]++; }
  else if (rank <= 10) g.gold = 300; else g.gold = 100;
  grant(g);
  message(rank <= 3 ? '🏆' : '🏁', rank === 1 ? '¡GANADOR DEL GRAN PREMIO!' : rank <= 3 ? `${rank}.º EN EL GRAN PREMIO` : 'GRAN PREMIO CERRADO',
    `${histName(h)} · fin de semana del ${fmtDay(h.day)}: puesto ${rank} de ${r.total}<br><br>${car ? `👑 <b>${car.name}</b> ya está en tu garaje<br>` : ''}${rewardText(g)}`);
}

// ---------- liga semanal ----------
// Tabla de una semana a partir de los 5 primeros de cada día (net.week): 1.º 5 puntos,
// 2.º 3, 3.º 2, 4.º 1, 5.º 0. Solo cuentan los días cerrados. Empate a puntos: más
// victorias, luego mejores puestos, y si no, quien llegó antes a esos puntos.
// casco de una fila: el tuyo siempre sale del perfil (en la BD puede estar viejo o recortado)
const avOf = (r) => (r && (r.me || (store.id && r.player_id === store.id)) ? store.avatar : r ? r.avatar | 0 : 0);
const rowPos = (r) => r.pos || 1;   // por si responde la función vieja (solo el 1.º)
// withLive: suma también los días aún abiertos (puntos provisionales, en e.live)
function weekTable(rows, withLive = false) {
  const t = new Map();
  for (const r of rows) {
    if (!r.player_id || (!r.closed && !withLive)) continue;
    const e = t.get(r.player_id) || { player_id: r.player_id, pts: 0, live: 0, wins: 0, pos: [0, 0, 0, 0, 0], last: '' };
    const k = rowPos(r) - 1, p = WPTS[k] || 0;
    if (!r.closed) e.live += p;
    Object.assign(e, { name: r.name, avatar: r.avatar | 0 }); e.pts += p; e.pos[k]++;
    if (k === 0) e.wins++;
    if (p > 0 && r.day > e.last) e.last = r.day;
    t.set(r.player_id, e);
  }
  const byPos = (a, b) => { for (let i = 0; i < 5; i++) if (a.pos[i] !== b.pos[i]) return b.pos[i] - a.pos[i]; return 0; };
  return [...t.values()].sort((a, b) => b.pts - a.pts || byPos(a, b) || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0));
}
const fmtWeek = (ws) => { const a = fmtDay(ws), b = fmtDay(weekEnd(ws)); return a.split(' ')[1] === b.split(' ')[1] ? `${a.split(' ')[0]}–${b}` : `${a} – ${b}`; };
let settling = false;
async function settleAll() {
  if (settling) return; settling = true;
  try { await settleTournaments(); await settleWeeks(); } finally { settling = false; }
}
// Liga semanal (sin divisiones desde el 2026-12-04, a petición del usuario): todos juntos; el 1.º gana un legendario.
const WEEK_PRIZE = { leg: true, gems: 2 };
async function settleWeeks() {
  if (!net.online) return;
  for (const ws of pastWeeks(4).reverse()) {
    if (store.weeks[ws] || !dayClosed(weekEnd(ws))) continue;
    let rows; try { rows = await net.week(ws); } catch { break; }
    const tab = weekTable(rows), i = tab.findIndex((e) => e.player_id === store.id);
    const rec = store.weeks[ws] = { pts: i >= 0 ? tab[i].pts : 0, rank: i >= 0 ? i + 1 : 0, total: tab.length };
    if (i < 0 || i > 2) { save(); continue; }
    // premios del podio
    let prize = '';
    if (i === 0) {
      store.weekWins++;
      const P = WEEK_PRIZE;
      if (P.leg) {
        const pool = LEGS.filter((v) => !store.owned.includes(v.id));
        if (pool.length) { const v = pool[Math.floor(Math.random() * pool.length)]; store.owned.push(v.id); rec.car = v.id; prize = `<b>${v.name}</b><br><span class="muted">Vehículo legendario · ya está en tu garaje</span>`; }
        else { store.coins += 5000; prize = `<span class="coin"></span> <b>+5000</b><br><span class="muted">Ya tenías todos los legendarios</span>`; }
        grant({ gems: P.gems }); prize += `<br>${rewardText({ gems: P.gems })}`;
      } else { grant(P); prize = rewardText(P); }
    } else { const P = i === 1 ? { gold: 800, gems: 1 } : { gold: 400 }; grant(P); prize = rewardText(P); }
    save(); chime();
    message(i === 0 ? '👑' : '🏅', i === 0 ? '¡CAMPEÓN DE LA SEMANA!' : `${i + 1}.º DE LA SEMANA`, `Semana ${fmtWeek(ws)} · ${rec.pts} punto${rec.pts !== 1 ? 's' : ''}<br><br>${prize}`);
  }
}

// tiempo con milésimas, tal como está en la base de datos (time_ms)
function fmtMs(ms) {
  const m = Math.floor(ms / 60000), r = ms - m * 60000, sec = String(Math.floor(r / 1000)).padStart(m ? 2 : 2, '0'), mil = String(Math.round(r % 1000)).padStart(3, '0');
  return m ? `${m}:${sec}.${mil}` : `${sec}.${mil}`;
}
// tiempo en ms comparado con otro: con milésimas si a dos decimales se verían iguales (duelos ganados por muy poco)
const fmtVs = (ms, other) => (fmt(ms / 1000) === fmt(other / 1000) && ms !== other ? fmtMs(ms) : fmt(ms / 1000));
function fmt(t) {
  if (t >= 60) { const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`; }
  return t.toFixed(2).padStart(5, '0');
}

// ---------- fantasmas ----------
function ghostAt(g, t) {
  if (!Array.isArray(g)) return null;
  if (t < 0) t = 0;
  const u = t * 30, i = Math.floor(u);
  if (i >= g.length - 1) return null;
  const f = u - i, a = g[i], b = g[i + 1];
  return { s: a[0] + (b[0] - a[0]) * f, d: a[1] + (b[1] - a[1]) * f, v: (b[0] - a[0]) * 30, dd: (b[1] - a[1]) * 30 };
}
function ghostTimeAt(g, s) {
  let lo = 0, hi = g.length - 1;
  if (!g.length || s > g[hi][0]) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g[m][0] < s) lo = m; else hi = m; }
  const a = g[lo], b = g[hi], f = (s - a[0]) / Math.max(1e-6, b[0] - a[0]);
  return (lo + Math.min(1, Math.max(0, f))) / 30;
}
const ghostDur = (g) => (g.length - 1) / 30;

const board = new Map();       // id -> filas online
// ---------- robot perfecto (solo de prueba) ----------
// Un «sexto jugador» que no cuenta en ninguna clasificación: la máquina conduciendo el mapa con la
// misma física que todos y el menor tiempo que ha encontrado (js/robot.js). Solo existe para el mapa
// de 2026-12-03 (petición del usuario: una prueba, no uno por día); está calculado en js/robots.js.
const robots = ROBOTS;
const robotRival = (d) => { const r = robots[d]; return r && r.ghost ? { name: 'ROBOT', time: Math.round(r.time * 1000), ghost: r.ghost, car: 7, avatar: 7 * AV_PAT + 4, cpu: true } : null; };
// misión «Gana al rival de arriba»: el rival elegido; si vas 1.º (tu rival eres tú) o no hay nadie, el mejor de los demás o la máquina
function ghostTarget() {
  if (rival && !rival.cpu && !rival.me) return rival.time;
  const o = (board.get(TR.id) || []).find((r) => r.player_id !== store.id);
  return o ? o.time_ms : cpuRival(TR).time;
}
function cpuRival(tr) { return { name: 'Rayo (CPU)', time: Math.round(tr.bot.time * 1000), ghost: tr.bot.ghost, car: 7, avatar: 7 * AV_PAT + 4, cpu: true }; }
// Rival por defecto: el récord absoluto del día (aunque sea tuyo), con su fantasma.
function pickDefaultRival() {
  const top = (board.get(TR.id) || [])[0], p = pb();
  if (p && (!top || p.ms <= top.time_ms)) rival = { name: store.name, time: p.ms, ghost: p.ghost, car: store.veh, trail: p.tr, avatar: store.avatar, me: true, auto: true };
  else if (top) {
    rival = { name: top.name, time: top.time_ms, ghost: top.ghost || null, car: top.car | 0, trail: top.trail, avatar: top.avatar | 0, me: top.player_id === store.id, auto: true };
    if (!top.ghost && net.online) {
      const want = rival;
      net.ghost(TR.id, top.player_id).then((g) => { if (g && Array.isArray(g.ghost)) { top.ghost = g.ghost; if (rival === want) want.ghost = g.ghost; } }).catch(() => {});
    }
  } else rival = { ...cpuRival(TR), auto: true };
}
async function loadLeaderGhost(id) {
  const rows = board.get(id); if (!rows || !net.online) return;
  const lead = rows.find((r) => r.player_id !== store.id);
  if (!lead || lead.ghost) return;
  try { const g = await net.ghost(id, lead.player_id); if (g && Array.isArray(g.ghost)) lead.ghost = g.ghost; } catch {}
}
function showRivalPill() {
  const el = $('hRival');
  if (!rival) { el.classList.add('hide'); return; }
  el.classList.remove('hide');
  $('hrAv').src = avatarURL(avOf(rival)); $('hrName').textContent = rival.name; $('hrTime').textContent = fmt(rival.time / 1000);
}

// ---------- estelas, humo y marcas ----------
const trails = new Map(), skids = [];
function trailFor(key) { let t = trails.get(key); if (!t) trails.set(key, (t = { pts: [], parts: [], acc: 0 })); return t; }
const COLORS = ['#ff5d8f', '#ffd60a', '#4cc9f0', '#7dff9a', '#c77dff'];
function updateTrail(key, veh, p, v, drift, on, now, dt, ghost = false) {
  const tr = trailFor(key), type = veh.trail;
  const back = (veh.shape === 'boat' ? 12 : 10), bx = p.x - Math.cos(p.ang) * back, by = p.y - Math.sin(p.ang) * back;
  const spec = TR_MAP[type] && TR_MAP[type].s;
  if (spec) trailSim(tr, spec, bx, by, p.ang, v, drift, on, now, dt, ghost);   // estelas nuevas (js/trails.js)
  else {
  if (['wake', 'contrail', 'rainbow', 'bubbles'].includes(type) && v > 20) tr.pts.push({ x: bx, y: by, t: now });
  const life = type === 'contrail' ? 0.9 : type === 'rainbow' ? 0.7 : 0.55;
  while (tr.pts.length && now - tr.pts[0].t > life) tr.pts.shift();
  if (ghost) return;
  let rate = 0;
  if (type === 'flame') rate = on ? 70 : v > 60 ? 18 : 0;
  else if (type === 'spark' || type === 'stars') rate = v > 30 ? 28 : 0;
  else if (type === 'wake' || type === 'bubbles') rate = v > 30 ? 16 + (type === 'bubbles' ? 14 : 0) : 0;
  else if (type === 'smoke' || type === 'dust') rate = drift > 0.04 ? 50 : on && v < 200 ? 10 : 0;
  tr.acc += rate * dt;
  while (tr.acc >= 1) {
    tr.acc--;
    const j = (Math.random() - 0.5) * 6, nx = -Math.sin(p.ang), ny = Math.cos(p.ang);
    tr.parts.push({ x: bx + nx * j, y: by + ny * j, vx: -Math.cos(p.ang) * 30 + (Math.random() - 0.5) * 30, vy: -Math.sin(p.ang) * 30 + (Math.random() - 0.5) * 30, t: now, c: type === 'stars' ? (Math.random() < 0.35 ? '#ffffff' : veh.aura || '#ffd700') : COLORS[(Math.random() * COLORS.length) | 0] });
  }
  if (tr.parts.length > 200) tr.parts.splice(0, tr.parts.length - 200);
  }
  if (!ghost && key[0] !== '~' && wheeled(veh) && drift > 0.1) {   // '~' = vistas previas de la tienda (sin marcas)
    for (const side of [-5, 5]) {
      const x = p.x - Math.cos(p.ang) * 7 - Math.sin(p.ang) * side, y = p.y - Math.sin(p.ang) * 7 + Math.cos(p.ang) * side;
      skids.push({ x, y, a: Math.min(0.32, 0.08 + drift * 0.3), k: key + side });
    }
    if (skids.length > 3000) skids.splice(0, 400);
  }
}
function drawTrail(key, veh, now, ctx = gameCtx) {
  const tr = trails.get(key); if (!tr) return;
  const type = veh.trail, pts = tr.pts, spec = TR_MAP[type] && TR_MAP[type].s;
  if (spec) { trailDraw(ctx, tr, spec, now); return; }
  if (pts.length > 1) {
    const life = type === 'contrail' ? 0.9 : type === 'rainbow' ? 0.7 : 0.55;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (type === 'rainbow') {
      for (let c = 0; c < 4; c++) {
        ctx.strokeStyle = ['#ff5d8f', '#ffd60a', '#7dff9a', '#4cc9f0'][c]; ctx.lineWidth = 3;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], u = 1 - (now - b.t) / life, o = (c - 1.5) * 3.2;
          const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l * o, ny = dx / l * o;
          ctx.globalAlpha = Math.max(0, u) * 0.9; ctx.beginPath(); ctx.moveTo(a.x + nx, a.y + ny); ctx.lineTo(b.x + nx, b.y + ny); ctx.stroke();
        }
      }
    } else {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], u = Math.max(0, 1 - (now - b.t) / life);
        if (type === 'contrail') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5 + (1 - u) * 3; ctx.globalAlpha = u * 0.7; }
        else { ctx.strokeStyle = type === 'bubbles' ? '#ffffff' : '#bfe8ff'; ctx.lineWidth = 6 + (1 - u) * 12; ctx.globalAlpha = u * 0.45; }
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  const keep = [];
  for (const q of tr.parts) {
    const age = now - q.t;
    const lifeP = type === 'flame' ? 0.28 : type === 'spark' || type === 'stars' ? 0.6 : type === 'smoke' || type === 'dust' ? 0.7 : 0.6;
    if (age > lifeP) continue;
    keep.push(q);
    const u = age / lifeP, x = q.x + q.vx * age, y = q.y + q.vy * age;
    if (type === 'flame') { ctx.fillStyle = u < 0.35 ? '#fff3a0' : u < 0.65 ? '#ffb02e' : '#ff5a1f'; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(x, y, 4.5 * (1 - u) + 1, 0, 7); ctx.fill(); }
    else if (type === 'stars') { ctx.fillStyle = q.c; ctx.globalAlpha = 1 - u; const r = 3.4 * (1 - u) + 0.8; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.3, y - r * 0.3); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.3, y + r * 0.3); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.3); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.3, y - r * 0.3); ctx.fill(); }
    else if (type === 'spark') { ctx.fillStyle = q.c; ctx.globalAlpha = 1 - u; const r = 2.6 * (1 - u) + 0.6; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
    else if (type === 'smoke' || type === 'dust') { ctx.fillStyle = type === 'dust' ? '#c9a16b' : '#e8e8e8'; ctx.globalAlpha = 0.55 * (1 - u); ctx.beginPath(); ctx.arc(x, y, 3 + u * 9, 0, 7); ctx.fill(); }
    else { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1; ctx.globalAlpha = 0.85 * (1 - u); ctx.beginPath(); ctx.arc(x, y, 1.4 + u * 2.4, 0, 7); ctx.stroke(); }
  }
  tr.parts = keep; ctx.globalAlpha = 1;
}

// ---------- dibujo ----------
function pose(s, d, ddot, v, ex, sgn) {
  const w = worldAt(T, s, d);
  return { x: w.x, y: w.y, ang: w.ang + Math.atan2(ddot, Math.max(v, 40)) + sgn * Math.min(ex, 1) * 0.5 };
}
// ---------- Supervivencia: lápidas y pórticos de cofre (2026-12-08) ----------
// Una lápida donde acabó hoy cada jugador de la tabla (y la tuya, dorada, en tu récord). Van a un lado u otro de la pista.
function buildTombs() {
  if (TR.kind !== 'surv') { tombs = []; tombNext = 0; return; }
  const out = [], p = pb();
  for (const r of board.get(TR.id) || []) if (r.player_id !== store.id && r.time_ms > 150) out.push({ s: r.time_ms, name: r.name, av: avOf(r) });
  if (p && p.ms > 150) out.push({ s: p.ms, name: 'Tu récord', me: true });
  out.sort((a, b) => a.s - b.s);
  tombs = out.slice(-40);
  tombs.forEach((t, i) => { t.d = (i % 2 ? 1 : -1) * (W + 18); });
  tombNext = 0;
  while (tombNext < tombs.length && tombs[tombNext].s < car.s) tombNext++;
}
function drawTomb(c, x, y, me) {
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x + 3, y + 7, 11, 5, 0, 0, 7); c.fill();
  c.fillStyle = me ? '#f5c542' : '#8e95a3'; c.strokeStyle = me ? '#8a5a00' : '#3d4350'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(x - 8, y + 7); c.lineTo(x - 8, y - 6); c.arc(x, y - 6, 8, Math.PI, 0); c.lineTo(x + 8, y + 7); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = me ? '#8a5a00' : '#4b5260'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x, y + 2); c.moveTo(x - 4, y - 5); c.lineTo(x + 4, y - 5); c.stroke();
}
// pórtico de cofre cada 5 km: dos postes y una banda; brilla si el cofre de hoy aún está por abrir
function drawChestGates(c, view, now) {
  const got = modesToday().chests | 0;
  for (let i = 1; i <= reto.SV_CHEST_MAX; i++) {
    const s = i * reto.SV_CHEST_M; if (s > T.L) break;
    const a = worldAt(T, s, -W - 8), b = worldAt(T, s, W + 8);
    if (Math.max(a.x, b.x) < view.x0 - 40 || Math.min(a.x, b.x) > view.x1 + 40 || Math.max(a.y, b.y) < view.y0 - 40 || Math.min(a.y, b.y) > view.y1 + 40) continue;
    const ch = reto.svChest(i), open = i <= got;
    const col = open ? '#7a7f8a' : ['#b06a2c', '#cfd6e0', '#f5c542', '#7fe8ff'][Math.min(i, 4) - 1];
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 14; c.beginPath(); c.moveTo(a.x + 3, a.y + 4); c.lineTo(b.x + 3, b.y + 4); c.stroke();
    c.strokeStyle = col; c.lineWidth = 11; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    if (!open) { c.strokeStyle = `rgba(255,255,255,${0.35 + 0.35 * Math.sin(now * 6)})`; c.lineWidth = 4; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    for (const p of [a, b]) { c.fillStyle = '#2a2140'; c.beginPath(); c.arc(p.x, p.y, 9, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); }
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    c.font = '34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.globalAlpha = open ? 0.5 : 1; c.fillText(ch.gems ? '💎' : '🎁', m.x, m.y - 2); c.globalAlpha = 1;
    c.lineCap = 'butt'; c.textBaseline = 'alphabetic';
  }
}
let lastNow = 0;
function render(alpha, dt) {
  const now = performance.now() / 1000;
  const ents = [];
  // quién está en pista
  if (state === 'menu') {
    const s = demoPrev.s + (demo.s - demoPrev.s) * alpha, d = demoPrev.d + (demo.d - demoPrev.d) * alpha;
    const p = pose(s, d, demo.ddot, demo.v, demo.ex, demo.sgn);
    ents.push({ key: 'demo', veh: myVeh(), p, v: demo.v, drift: demo.ex, on: true, br: onBridge(T, s) });
  } else if (state === 'watch') {
    const q = ghostAt(watchG.ghost, watchT) || ghostAt(watchG.ghost, ghostDur(watchG.ghost) - 0.01);
    if (q) ents.push({ key: 'watch', veh: ghostVeh(watchG.car, watchG.trail), p: pose(q.s, q.d, q.dd, q.v, 0, 0), v: q.v, drift: 0, on: true, br: onBridge(T, q.s), label: watchG.name });
  } else {
    const t = state === 'race' ? (ticks + alpha) * STEP : state === 'done' ? finishTime : 0;
    const gs = [];
    const mine = pb();
    if (rival && rival.ghost) gs.push({ g: rival.ghost, name: rival.name, car: rival.car, trail: rival.trail, key: 'rival' });
    // solo el fantasma del líder; el récord personal solo sale si no hay otro rival
    // (en Supervivencia el récord son solo metros, sin fantasma: 2026-12-04, se quedaba congelado al repetir)
    if (mine && Array.isArray(mine.ghost) && !(rival && rival.ghost)) gs.push({ g: mine.ghost, name: 'Tu récord', car: store.veh, trail: mine.tr, key: 'pb' });
    if (state !== 'done') for (const x of gs) {
      const q = ghostAt(x.g, t) || (t > 0 ? null : { s: 0, d: x.g[0]?.[1] || 0, v: 0, dd: 0 });
      if (!q) continue;
      ents.push({ key: x.key, veh: ghostVeh(x.car, x.trail), p: pose(q.s, q.d, q.dd, q.v, 0, 0), v: q.v, drift: 0, on: true, br: onBridge(T, q.s), alpha: 0.25, label: x.name, ghost: true });
    }
    if (TR.kind === 'online' && room) onEnts(ents, dt);   // los rivales de la sala, en directo
    if (car.crash > 0) {
      const k = 1 - car.crash / 1.0;
      ents.push({ key: 'me', veh: myVeh(), p: { x: car.cx, y: car.cy, ang: car.crot }, v: 0, drift: 1, on: false, br: !!car.bridge, alpha: k > 0.75 ? 1 - (k - 0.75) * 4 : 1, me: true });
    } else {
      const s = prevCar.s + (car.s - prevCar.s) * alpha, d = prevCar.d + (car.d - prevCar.d) * alpha;
      ents.push({ key: 'me', veh: myVeh(), p: pose(s, d, car.ddot, car.v, car.ex, car.sgn), v: car.v, drift: car.ex, on: throttle && state === 'race', br: onBridge(T, s), me: true });
    }
  }
  // cámara: sigue al protagonista mirando un poco hacia delante
  const hero = ents.find((e) => e.me) || ents.find((e) => e.key === 'demo' || e.key === 'watch');
  if (hero) {
    const look = Math.min(130, hero.v * 0.22);
    const tx = hero.p.x + Math.cos(hero.p.ang) * look, ty = hero.p.y + Math.sin(hero.p.ang) * look;
    const k = state === 'count' ? 1 : 1 - Math.exp(-dt * 7);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }
  for (const e of ents) if (state !== 'count' && state !== 'done') updateTrail(e.key, e.veh, e.p, e.v, e.drift, e.on, now, dt, e.ghost);

  const ox = Math.round(cv.width / 2 - cam.x * S), oy = Math.round(cv.height / 2 - cam.y * S);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  TR.ground.draw(ctx, ox, oy, cv.width, cv.height, state === 'menu' ? 2 : 4);
  ctx.setTransform(S, 0, 0, S, ox, oy);
  const view = { x0: -ox / S, y0: -oy / S, x1: (cv.width - ox) / S, y1: (cv.height - oy) / S };
  // marcas de derrape
  for (const k of skids) { if (k.x < view.x0 || k.x > view.x1 || k.y < view.y0 || k.y > view.y1) continue; ctx.fillStyle = `rgba(20,20,24,${k.a})`; ctx.fillRect(k.x - 1.6, k.y - 1.6, 3.2, 3.2); }
  const drawEnt = (e) => { drawTrail(e.key, e.veh, now); drawVehicle(ctx, e.veh, e.p.x, e.p.y, e.p.ang, { alpha: e.alpha ?? 1, tm: now, lift: e.br ? 10 : 0 }); };
  const tombVis = [];
  if (TR.kind === 'surv') {
    drawChestGates(ctx, view, now);
    for (const tb of tombs) {
      const w = worldAt(T, tb.s, tb.d);
      if (w.x < view.x0 - 30 || w.x > view.x1 + 30 || w.y < view.y0 - 30 || w.y > view.y1 + 30) continue;
      drawTomb(ctx, w.x, w.y, tb.me); tombVis.push({ tb, w });
    }
  }
  ents.sort((a, b) => (a.me ? 1 : 0) - (b.me ? 1 : 0));
  for (const e of ents) if (!e.br) drawEnt(e);
  drawBridges(ctx, T, view);
  for (const e of ents) if (e.br) drawEnt(e);
  drawGantry(ctx, T, state === 'count' || state === 'race' ? lights : 0);
  // de noche (por la hora de España, o siempre en los niveles de historia nocturnos)
  const nt = TR.night ? 1 : nightT;
  if (nt > 0) drawNight(ents, ox, oy, nt);
  // etiquetas
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '700 12px "Baloo 2", sans-serif'; ctx.textAlign = 'center';
  ctx.font = '700 10px "Baloo 2", sans-serif';
  for (const { tb, w } of tombVis) {
    const x = (w.x * S + ox) / dpr, y = (w.y * S + oy) / dpr - 18, t = tb.me ? 'Tu récord' : tb.name;
    const bw = ctx.measureText(t).width + 10;
    ctx.fillStyle = tb.me ? 'rgba(120,80,0,.75)' : 'rgba(20,20,30,.6)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - bw / 2, y - 10, bw, 14, 7) : ctx.rect(x - bw / 2, y - 10, bw, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(t, x, y + 1);
  }
  ctx.font = '700 12px "Baloo 2", sans-serif';
  for (const e of ents) {
    if (!e.label) continue;
    const x = (e.p.x * S + ox) / dpr, y = (e.p.y * S + oy) / dpr - 22;
    const w = ctx.measureText(e.label).width + 12;
    ctx.globalAlpha = e.ghost ? 0.4 : 1;
    ctx.fillStyle = 'rgba(10,30,70,.6)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 12, w, 17, 8) : ctx.rect(x - w / 2, y - 12, w, 17); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(e.label, x, y + 1);
    ctx.globalAlpha = 1;
  }
}

// ---------- noche (2026-12-05, a petición del usuario) ----------
// Hora de España: a las 17:30 empieza a oscurecer, a las 18:00 es noche cerrada y a las 7:00 vuelve el día.
// Es solo visual (la física no cambia). ?hora=HH:MM la fuerza para pruebas.
const HORA = new URLSearchParams(location.search).get('hora');
const fmtHM = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
function nightLevel() {
  let m;
  if (HORA) { const [h, mm] = HORA.split(':'); m = +h * 60 + (+mm || 0); }
  else { const [h, mm, ss] = fmtHM.format(new Date()).split(':').map(Number); m = h * 60 + mm + ss / 60; }
  if (m >= 18 * 60 || m < 7 * 60) return 1;
  if (m >= 17 * 60 + 30) return (m - (17 * 60 + 30)) / 30;
  return 0;
}
let nightT = nightLevel();
setInterval(() => { nightT = nightLevel(); }, 5000);
const nightCv = document.createElement('canvas'), nctx = nightCv.getContext('2d');
// cono de luz: un sector de círculo con degradado radial
function lightCone(c, x, y, ang, len, spread, a) {
  const g = c.createRadialGradient(x, y, 2, x, y, len);
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.55, `rgba(255,255,255,${a * 0.7})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, len, ang - spread, ang + spread); c.closePath(); c.fill();
}
function lightGlow(c, x, y, r, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}
function drawNight(ents, ox, oy, nt) {
  const w = cv.width, h = cv.height;
  if (nightCv.width !== w || nightCv.height !== h) { nightCv.width = w; nightCv.height = h; }
  const n = nctx;
  n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'source-over';
  n.clearRect(0, 0, w, h);
  n.fillStyle = `rgba(3,6,26,${0.86 * nt})`; n.fillRect(0, 0, w, h);
  // la luz «borra» la oscuridad: faros hacia delante y un halo alrededor de cada coche
  n.globalCompositeOperation = 'destination-out';
  n.setTransform(S, 0, 0, S, ox, oy);
  const p0 = T.pts[0];
  lightGlow(n, p0.x, p0.y, 70, 0.55);   // focos del pórtico de salida
  for (const e of ents) {
    const k = e.ghost ? 0.35 : 1, a = e.p.ang, fx = e.p.x + Math.cos(a) * 8, fy = e.p.y + Math.sin(a) * 8;
    lightCone(n, fx, fy, a, 250, 0.42, 0.95 * k);
    lightGlow(n, e.p.x, e.p.y, 42, 0.8 * k);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(nightCv, 0, 0);
  // un toque cálido de los faros encima del asfalto
  ctx.globalCompositeOperation = 'lighter';
  ctx.setTransform(S, 0, 0, S, ox, oy);
  for (const e of ents) {
    if (e.ghost) continue;
    const a = e.p.ang;
    const g = ctx.createRadialGradient(e.p.x, e.p.y, 4, e.p.x, e.p.y, 230);
    g.addColorStop(0, `rgba(255,214,140,${0.16 * nt})`); g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(e.p.x, e.p.y); ctx.arc(e.p.x, e.p.y, 230, a - 0.38, a + 0.38); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function hud() {
  if (state === 'watch') { $('hTime').textContent = fmt(Math.max(0, Math.min(watchT, ghostDur(watchG.ghost)))); return; }
  if (state !== 'race' && state !== 'count') return;
  const t = ticks * STEP;
  $('hTime').textContent = fmt(t);
  if (TR.kind === 'surv') {
    const nx = (Math.floor((endAt ?? car.s) / reto.SV_CHEST_M) + 1) * reto.SV_CHEST_M;
    $('hLap').textContent = fmtDist(endAt ?? car.s) + (nx / reto.SV_CHEST_M <= reto.SV_CHEST_MAX ? ` · 🎁 ${Math.ceil((nx - (endAt ?? car.s)) / 100) / 10} km`.replace('.', ',') : '');
    const d = $('hDelta'); d.className = ''; d.textContent = `VEL. MÁX. +${Math.round((survVmax(car.s) / PHYS.VMAX - 1) * 100)} %`;
    if (state === 'race' && ticks > 240 * 4) $('hint').style.opacity = 0;
    return;
  }
  $('hLap').textContent = (TR.kind === 'story' ? `NIVEL ${TR.level} · ` : '') + `VUELTA ${Math.min(laps(), Math.floor(car.s / T.L) + 1)}/${laps()}`;
  if (brakesLeft != null) $('hBrakes').textContent = `🛑 ${brakesLeft}`;
  if (TR.kind === 'online') { const lp = onLivePlace(), d = $('hDelta'); d.className = lp && lp.place === 1 ? 'dn' : ''; d.textContent = lp ? `${ordinal(lp.place)} de ${lp.n}` : ''; return; }
  const ref = (TR.kind === 'story' ? null : pb()?.ghost) || (rival && rival.ghost);
  const d = $('hDelta');
  if (state === 'race' && ref && car.s > 60) {
    const gt = ghostTimeAt(ref, car.s);
    if (gt != null) { const x = t - gt; d.textContent = (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2); d.className = x >= 0 ? 'up' : 'dn'; }
  } else d.textContent = '';
  if (state === 'race' && ticks > 240 * 4 && !$('hint').classList.contains('hide')) $('hint').style.opacity = 0;
}

// ---------- bucle ----------
let last = performance.now(), acc = 0;
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;
  throttle = isThrottle() || (!!autoBot && state === 'race' && autoBot(car));
  if (state === 'count' || state === 'race') {
    acc += dt;
    while (acc >= STEP) { tick(); acc -= STEP; if (state !== 'race' && state !== 'count') break; }
    if (state === 'race' && TR.kind === 'online') onSend(now);
  } else if (state === 'menu') {
    acc += dt;
    while (acc >= STEP) { demoPrev = { ...demo }; step(T, demo, demoBot(demo)); if (T.open ? demo.s > T.L - 400 : demo.s > T.L * 40) { if (T.open) resetDemo(); else { demo.s -= T.L * 40; demoPrev.s -= T.L * 40; } } acc -= STEP; }
  } else if (state === 'watch') {
    watchT += dt;
    if (watchT > ghostDur(watchG.ghost) + 1.2) { state = 'menu'; openHome(); }
  }
  // un error al dibujar no debe parar el bucle (si no, el juego se queda congelado y no cambia de pantalla)
  try { render(state === 'race' || state === 'menu' ? acc / STEP : 1, dt); hud(); } catch (e) { console.error(e); }
  engine(state === 'menu' ? 0 : car.v, throttle, state === 'race' || state === 'count');
  if (!$('pGarage').classList.contains('hide')) { drawPreview(now / 1000); if (gTab === 'vip') drawPaintSwatches(now / 1000); }
  requestAnimationFrame(frame);
}

// ---------- entrada ----------
const racing = () => state === 'race' || state === 'count';
const noRepeat = () => TR.kind === 'duel' || TR.kind === 'online';
window.addEventListener('pointerdown', (e) => {
  audioInit();
  if (state === 'watch' && !e.target.closest('button')) { state = 'menu'; openHome(); return; }
  if (!racing() || e.target.closest('button')) return;
  pointers.add(e.pointerId); throttle = true;
  if (e.cancelable) e.preventDefault();
}, { passive: false });
const up = (e) => { pointers.delete(e.pointerId); };
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', up);
window.addEventListener('blur', () => { pointers.clear(); keyDown = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pointers.clear(); keyDown = false; } });
for (const ev of ['touchstart', 'touchmove']) document.addEventListener(ev, (e) => { if (racing() && !e.target.closest('button')) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { keyDown = true; audioInit(); e.preventDefault(); if (state === 'menu' && !$('home').classList.contains('hide') && ['pMsg', 'pGift', 'pRival', 'pSet', 'pPin'].every((id) => $(id).classList.contains('hide'))) startRace(); }
  else if ((e.key === 'r' || e.key === 'R') && (racing() || state === 'done') && !noRepeat()) startRace();
  else if (e.key === 'Escape' && (racing() || state === 'watch')) exitToMenu();
  else if (e.key === 'Enter' && state === 'done' && !noRepeat()) startRace();
});
window.addEventListener('keyup', (e) => { if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) keyDown = false; });

// ---------- interfaz ----------
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
let msgBack = null;
const msgQueue = [];
function message(icon, title, html, back) {
  if (!$('pMsg').classList.contains('hide')) { msgQueue.push([icon, title, html, back]); return; }
  $('mIcon').textContent = icon; $('mTitle').textContent = title; $('mText').innerHTML = html;
  $('mIcon').classList.remove('pop'); void $('mIcon').offsetWidth; $('mIcon').classList.add('pop');
  msgBack = back || null;
  $('pMsg').classList.remove('hide');
}
$('mOk').onclick = () => { $('pMsg').classList.add('hide'); if (msgBack) msgBack(); if (msgQueue.length) message(...msgQueue.shift()); };

function openHome() {
  state = 'menu';
  if (!store.name) { openReg(); return; }
  rival = null;
  if (TR.kind === 'duel' || TR.kind === 'story' || TR.kind === 'online') useTR(modeTR());   // un duelo, una sala online o un nivel de historia nunca se quedan de fondo
  showOnly('home');
  refreshHome();
}
function refreshHome() {
  const gp = TR.kind === 'gp', surv = TR.kind === 'surv';
  $('tourName').textContent = gp ? `Gran Premio · ${TR.w.name} · ${laps()} vueltas` : surv ? `Supervivencia · ${TR.w.name}` : `Mapa del día · ${TR.w.name}`;
  $('mDay').classList.toggle('sel', mode === 'day'); $('mGp').classList.toggle('sel', mode === 'gp');
  $('mSurv').classList.toggle('sel', mode === 'surv'); onCountRefresh();
  $('gpDot').classList.toggle('hide', !gpActive());
  wallet();
  { const ms = meta.missionsFor(store, day), n = ms.filter((m) => m.done).length; $('metaT').textContent = n === ms.length ? 'Misiones ✓' : `Misiones ${n}/${ms.length}`; }
  $('meAv').src = avatarURL(store.avatar);
  const p = pb();
  $('myInfo').textContent = '';   // a petición del usuario, encima de CORRER solo salen los intentos
  const nt = (store.tries || {})[TR.id] | 0;
  if (gp) $('myTries').textContent = gpActive() ? (p ? `Tu mejor: ${fmt(p.ms / 1000)} · ${fmtDist(T.L * laps())} en total` : `${laps()} vueltas · ${fmtDist(T.L * laps())} · sábado y domingo`) : `Se corre el sábado y el domingo · premio: legendario + 3 diamantes`;
  else if (surv) { const c = modesToday().chests | 0, nx = Math.min(reto.SV_CHEST_MAX, c + 1); $('myTries').textContent = (p ? `Tu récord de hoy: ${fmtDist(p.ms)}` : 'Si te sales, se acaba') + (c >= reto.SV_CHEST_MAX ? ' · ¡todos los cofres de hoy!' : ` · 🎁 próximo cofre a ${nx * 5} km`); }
  else $('myTries').textContent = `Intentos totales: ${nt}`;
  $('bRace').textContent = gp && !gpActive() ? 'ABRE EL SÁBADO' : 'CORRER';
  $('bRace').disabled = gp && !gpActive();
  updateClock();
  renderBubbles();
  loadBoard(TR.id);
}
$('mDay').onclick = () => { if (mode !== 'day') setMode('day'); };
$('mGp').onclick = () => { if (mode !== 'gp') setMode('gp'); };
$('mDuel').onclick = () => openDuels();
$('mSurv').onclick = () => { if (mode !== 'surv') setMode('surv'); };
$('mOnline').onclick = () => openOnline();   // carrera online en salas (2026-12-08; antes aquí estaba el Reto del día)
$('mStory').onclick = () => openStory();

// ---------- modo historia (2026-12-05) ----------
let stSel = 0;
function openStory(sel) {
  state = 'menu';
  if (TR.kind === 'story' || TR.kind === 'duel' || TR.kind === 'online') useTR(modeTR());   // de fondo, el mapa del inicio
  stSel = sel || story.frontier(store.story);
  showOnly('pStory');
  renderStory(true);
}
function renderStory(scroll) {
  const st = store.story, top = story.frontier(st);
  $('stCount').textContent = `★ ${story.totalStars(st)} de ${story.STORY_N * 3}`;
  const list = $('stList'); list.textContent = '';
  const last = story.STORY_N;   // se ven todos los niveles (los no abiertos, con candado)
  let grid = null, selEl = null;
  for (let n = 1; n <= last; n++) {
    if ((n - 1) % story.PER_CH === 0) {
      const ch = (n - 1) / story.PER_CH + 1, h = document.createElement('div'); h.className = 'stch sh';
      let cs = 0; for (let i = n; i < n + story.PER_CH; i++) cs += st.s[i] | 0;
      h.textContent = `CAPÍTULO ${ch} · ★ ${cs}/${story.PER_CH * 3}`; list.append(h);
      grid = document.createElement('div'); grid.className = 'stgrid'; list.append(grid);
    }
    const d = story.levelDef(n), open = story.unlocked(st, n), sv = st.s[n] | 0;
    const b = document.createElement('button');
    b.className = 'stlv' + (open ? '' : ' lock') + (n === stSel ? ' sel' : '') + (open && !sv ? ' next' : '');
    b.innerHTML = `<b>${open ? n : '🔒'}</b><span class="st">${open ? '★'.repeat(sv) + `<i>${'★'.repeat(3 - sv)}</i>` : ''}</span>${story.twistIcons(d) ? `<span class="tw">${story.twistIcons(d)}</span>` : ''}`;
    b.onclick = () => { if (!open) { toast('Supera el nivel anterior para abrir este'); return; } stSel = n; renderStory(false); };
    grid.append(b);
    if (n === stSel) selEl = b;
  }
  if (scroll && selEl) selEl.scrollIntoView({ block: 'center' });
  storyCard();
}
function storyCard() {
  const n = stSel, card = $('stCard');
  if (!n || !story.unlocked(store.story, n)) { card.classList.add('hide'); return; }
  card.classList.remove('hide');
  const d = story.levelDef(n), tr = getStory(n), sv = store.story.s[n] | 0, best = store.story.t[n];
  $('stTitle').textContent = `NIVEL ${n} · ${tr.w.name}`;
  $('stInfo').textContent = [`${tr.t.laps} vuelta${tr.t.laps > 1 ? 's' : ''} · ${fmtDist(tr.t.L * tr.t.laps)}`, tr.brakes != null ? `🛑 ${tr.brakes} frenos` : '', d.clean ? '🚫 Si te sales, pierdes' : '', d.night ? '🌙 De noche' : '', best ? `Tu mejor: ${fmt(best / 1000)}` : ''].filter(Boolean).join(' · ');
  const g = $('stGoals'); g.textContent = '';
  for (const [k, t] of [[1, 'Termina'], [2, `Baja de ${fmt(tr.th2)}`], [3, `Baja de ${fmt(tr.th3)}`]]) {
    const e = document.createElement('span'); e.textContent = `${sv >= k ? '✅ ' : ''}${'★'.repeat(k)} ${t}`; g.append(e);
  }
}
$('stPlay').onclick = () => { const tr = getStory(stSel); useTR(tr); startRace(); };
$('bStBack').onclick = () => openHome();
// % de maricona: fijo para cada jugador (según su id), de 1 a 100
function maricona(id) {
  let h = 2166136261;
  for (const c of String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100) + 1;
}
const mapFacts = (t) => `${Math.round(t.L / 10) * 10} m por vuelta · ${t.bridges.length ? t.bridges.length + (t.bridges.length > 1 ? ' puentes' : ' puente') : 'sin cruces'}`;
// pestañas de días en la tabla: hoy y los anteriores
function renderDayChips(box, sel, onPick) {
  box.textContent = '';
  for (const d of [day, ...pastDays(13)]) {
    const b = document.createElement('button'); b.className = 'chip' + (d === sel ? ' sel' : '');
    const t = document.createElement('span'); t.textContent = d === day ? 'Hoy' : fmtDay(d);
    b.append(t);
    const h = store.hist[trackId(d)];
    if (h && h.medal) { const i = document.createElement('i'); i.textContent = '★'; i.style.color = ['', '#e59a5f', '#c8d1de', '#ffc400'][h.medal]; b.append(i); }
    b.onclick = () => { if (d !== sel) onPick(d); };
    box.append(b);
  }
}
// las esperas que quedaban de cuando el regalo era cada 8 h se acortan a 4 h
// 2026-12-04, a petición del usuario: al pasar a cada 2 h, el siguiente regalo de todos se puede abrir ya.
// giftV = 2 marca que el último regalo se abrió con la regla nueva; hasta entonces, cualquier espera se borra.
function fixGift() {
  if ((store.giftV | 0) < 2 && store.giftAt > Date.now()) { store.giftAt = 0; saveLocal(); }
  const m = Date.now() + GIFT_H * 3600 * 1000; if (store.giftAt > m) { store.giftAt = m; saveLocal(); }
}
function updateClock() {
  let ms = msToMidnight(), pre = '';
  if (TR.kind === 'gp') {   // hasta el cierre del GP (lunes 00:00) o hasta que abra el próximo (sábado 00:00)
    const sat = gpShown(), dd = Math.round((Date.parse(sat) - Date.parse(day)) / 86400000);
    if (gpActive()) { ms += (dd + 1) * 86400000; pre = 'cierra en '; } else { ms += (dd - 1) * 86400000; pre = 'abre en '; }
  }
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
  $('tourClock').textContent = `${pre}${d ? d + 'd ' : ''}${String(Math.floor(s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  $('tourClock').style.fontSize = pre ? '17px' : '';
  fixGift();
  const g = store.giftAt - Date.now();
  $('giftT').textContent = g <= 0 ? '¡Listo!' : `${Math.floor(g / 3600000)}:${String(Math.floor(g / 60000) % 60).padStart(2, '0')}`;
  const nb = chestsLeft() + svLeft() + (g <= 0 ? 1 : 0);   // cosas por abrir: cofres guardados (de nivel y de Supervivencia) + el regalo si está listo
  $('giftDot').classList.toggle('hide', !nb); $('giftDot').textContent = nb || '';
  if (!$('pGift').classList.contains('hide')) $('giftNext').textContent = g > 0 ? `🎁 Próximo regalo en ${Math.floor(g / 3600000)} h ${String(Math.floor(g / 60000) % 60).padStart(2, '0')} min` : '🎁 ¡El regalo de siempre está listo!';
}
let settleTick = 0;
setInterval(() => {
  if (!$('home').classList.contains('hide')) updateClock();
  // a medianoche (hora de España) llega el mapa nuevo; si se está corriendo, al volver al menú
  if (today() !== day && state === 'menu') {
    day = today(); fixStore(); useTR(modeTR()); board.clear();
    if (!$('home').classList.contains('hide')) refreshHome();
    settleAll(); toast(mode === 'gp' ? (gpActive() ? '¡Gran Premio en marcha!' : '¡Mapa nuevo!') : '¡Mapa nuevo!');
  }
  // a las 00:15 se cierran de verdad el día y, si toca, la semana
  if (++settleTick % 120 === 0 && state === 'menu') settleAll();
}, 1000);

async function loadBoard(id) {
  if (!net.online) return;
  try {
    const rows = await net.top(id, 50);
    const prev = board.get(id);
    if (prev) for (const r of rows) { const o = prev.find((q) => q.player_id === r.player_id && q.time_ms === r.time_ms); if (o && o.ghost) r.ghost = o.ghost; }
    board.set(id, rows);
    if (id === TR.id && !$('home').classList.contains('hide')) renderBubbles();
    if (id === TR.id && state === 'count' && rival && rival.auto) { pickDefaultRival(); showRivalPill(); }
    if (id === TR.id && TR.kind === 'surv' && state !== 'race') buildTombs();
    loadLeaderGhost(id);
  } catch {}
}
function renderBubbles() {
  const box = $('bubbles'); box.textContent = '';
  const rows = (board.get(TR.id) || []).map((r) => ({ ...r }));
  const p = pb();
  if (p && !rows.some((r) => r.player_id === store.id)) rows.push({ player_id: store.id, name: store.name, time_ms: p.ms, car: store.veh, avatar: store.avatar, local: true });
  { const rb = TR.kind === 'day' && robotRival(TR.day); if (rb) rows.push({ player_id: 'robot', name: rb.name, time_ms: rb.time, car: rb.car, avatar: rb.avatar, cpu: true, robot: true }); }
  const sv = TR.kind === 'surv';
  rows.sort((a, b) => (sv ? b.time_ms - a.time_ms : a.time_ms - b.time_ms));
  const ribs = [];   // sin cintas Maestro/Pro en el inicio (petición del usuario, 2026-12-03)
  let pos = 0, ri = 0;
  const addRib = (r) => { const d = document.createElement('div'); d.className = 'rib ' + r[2]; d.textContent = `${r[1]} ${fmt(r[0])}`; box.append(d); };
  for (const r of rows) {
    while (ri < ribs.length && r.time_ms / 1000 > ribs[ri][0]) addRib(ribs[ri++]);
    if (!r.cpu) pos++;
    const b = document.createElement('button');
    b.className = 'bub' + (r.player_id === store.id ? ' me' : '') + (r.cpu ? ' cpu' : '');
    const ps = document.createElement('span'); ps.className = 'ps' + (!r.cpu && pos <= 3 ? ' p' + pos : ''); ps.textContent = r.robot ? '🤖' : r.cpu ? '·' : pos;
    const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(avOf(r)); im.alt = '';
    const tx = document.createElement('span'); tx.className = 'tx';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
    const tm = document.createElement('span'); tm.className = 'tm'; tm.textContent = sv ? fmtDist(r.time_ms) : fmtMs(r.time_ms);
    tx.append(nm, tm); b.append(ps, im, tx);
    b.onclick = () => (sv ? openPlayer(r, `Supervivencia · ${fmtDist(r.time_ms)}`) : openRival(r));
    box.append(b);
  }
  while (ri < ribs.length) addRib(ribs[ri++]);
  const n = (board.get(TR.id) || []).length;
  if (!n && net.online) { const d = document.createElement('div'); d.className = 'muted'; d.style.cssText = 'font-size:13px;text-shadow:0 1px 3px #000'; d.textContent = TR.kind === 'gp' ? 'Nadie ha corrido aún el Gran Premio. ¡Estrénalo!' : MODE_NAME[TR.kind] ? `Nadie ha jugado aún ${MODE_NAME[TR.kind]} hoy. ¡Estrénalo!` : 'Nadie ha corrido aún el mapa de hoy. ¡Estrénalo!'; box.append(d); }
}

let rvRow = null;
async function rowGhost(r) {
  if (r.robot) return robotRival(TR.day);
  if (r.cpu) return cpuRival(TR);
  if (r.player_id === store.id) { const p = pb(); return p ? { name: 'Tu récord', time: p.ms, ghost: p.ghost, car: store.veh, trail: p.tr, avatar: store.avatar, me: true } : null; }
  if (!r.ghost) { const g = await net.ghost(TR.id, r.player_id); if (!g || !Array.isArray(g.ghost)) return null; r.ghost = g.ghost; r.trail ??= g.trail; }
  return { name: r.name, time: r.time_ms, ghost: r.ghost, car: r.car | 0, trail: r.trail, avatar: r.avatar | 0 };
}
function openRival(r) {
  rvRow = r;
  $('rvRace').classList.remove('hide'); $('rvWatch').classList.remove('hide');
  $('rvAv').src = avatarURL(avOf(r)); $('rvName').textContent = r.name;
  $('rvTime').textContent = `${fmt(r.time_ms / 1000)} · ${(VEH[r.car] || VEH[0]).name}`;
  $('pRival').classList.remove('hide');
  loadProfile(r);
}
// Desde la liga semanal: solo el perfil (sin fantasma que correr)
function openPlayer(r, sub) {
  rvRow = r;
  $('rvRace').classList.add('hide'); $('rvWatch').classList.add('hide');
  $('rvAv').src = avatarURL(avOf(r)); $('rvName').textContent = r.name; $('rvTime').textContent = sub || '';
  $('pRival').classList.remove('hide');
  loadProfile(r);
}
// Perfil de un jugador: estadísticas y su vehículo favorito personalizado
let rvProfVeh = null, rvAnim = 0;
async function loadProfile(r) {
  const box = $('rvProf'); box.classList.add('hide'); rvProfVeh = null;
  const id = r.me ? store.id : r.player_id;
  if (!id || r.cpu || r.robot) return;
  let p = null;
  if (id === store.id) p = { xp: store.xp, races: store.races, cups: store.cups, meds: store.meds, weekWins: store.weekWins, owned: store.owned,
    fav: store.fav, cust: store.cust[store.fav], days: Object.values(store.hist).filter((h) => h.day && !h.gp).length, title: store.title, div: store.div, duelW: store.duelS.w, duelL: store.duelS.l };
  else if (net.online) { try { p = await net.profile(id); } catch {} if (!p || !p.ok) return; }
  if (!p || rvRow !== r) return;
  // solo el favorito elegido en el garaje (nunca el vehículo en uso)
  const v = p.fav != null ? VEH[p.fav | 0] : null, owned = p.owned || [], cups = p.cups || [0, 0, 0], meds = p.meds || [0, 0, 0];
  rvProfVeh = v ? customVeh(v, p.cust || null) : null;
  $('rvCar').classList.toggle('hide', !v);
  $('rvFav').innerHTML = '';
  if (v) {
    const rb = document.createElement('span'); rb.className = 'rb'; rb.style.background = RARITY[v.rar].col; rb.textContent = RARITY[v.rar].name;
    $('rvFav').append(`★ Favorito: ${v.name} `, rb);
  } else $('rvFav').textContent = '☆ Sin coche favorito';
  $('rvTitle').textContent = p.title && meta.TITLE_MAP[p.title] ? meta.TITLE_MAP[p.title].name : '';
  const st = $('rvStats'); st.textContent = '';
  const legs = owned.filter((i) => VEH[i] && VEH[i].leg).length;
  for (const [t, val] of [['NIVEL', levelInfo(p.xp | 0).lv], ['% DE MARICONA', maricona(id) + '%'], ['DÍAS', p.days | 0],
    ['🏆 1.º', cups[0] | 0], ['🏆 2.º', cups[1] | 0], ['🏆 3.º', cups[2] | 0],
    ['SEMANAS', p.weekWins | 0], ['GARAJE', `${owned.length}/${VEH.length}`], ['LEGEND.', `${legs}/${LEGS.length}`], ['DUELOS', `${p.duelW | 0}-${p.duelL | 0}`]]) {
    const d = document.createElement('div'); const sm = document.createElement('small'); sm.textContent = t; const b = document.createElement('b'); b.textContent = val; d.append(sm, b); st.append(d);
  }
  box.classList.remove('hide');
  cancelAnimationFrame(rvAnim);
  const cv = $('rvCar'), cx = cv.getContext('2d');
  const tick = (now) => {
    if ($('pRival').classList.contains('hide') || !rvProfVeh) return;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h);
    const t = now / 1000; cx.save(); cx.translate(w / 2, h / 2); cx.scale(2.6, 2.6);
    drawVehicle(cx, rvProfVeh, 0, 0, -Math.PI / 2 + 0.5 + Math.sin(t * 0.8) * 0.25, { tm: t }); cx.restore();
    rvAnim = requestAnimationFrame(tick);
  };
  rvAnim = requestAnimationFrame(tick);
}
$('rvClose').onclick = () => $('pRival').classList.add('hide');
$('rvRace').onclick = async () => {
  try { const g = await rowGhost(rvRow); if (!g) throw 0; rival = g; startRace(); }
  catch { toast('No se pudo cargar su fantasma'); }
};
$('rvWatch').onclick = async () => {
  try {
    const g = await rowGhost(rvRow); if (!g) throw 0;
    watchG = g; watchT = -0.6; trails.clear(); skids.length = 0;
    state = 'watch'; showOnly('hud');
    $('hRival').classList.add('hide'); $('hint').classList.add('hide'); $('hDelta').textContent = '';
    $('hLap').textContent = `REPETICIÓN · ${g.name}`;
  } catch { toast('No se pudo cargar la repetición'); }
};

$('bRace').onclick = () => startRace();
$('hBack').onclick = () => exitToMenu();
$('hRestart').onclick = () => { if (state === 'watch') { watchT = -0.6; trails.clear(); } else if (!noRepeat()) startRace(); };
$('bAgain').onclick = () => { if (TR.kind === 'online') { onResultsLeave(); openOnline(); } else if (TR.kind !== 'duel') startRace(); };
$('bCont').onclick = () => {
  if (TR.kind === 'online') onResultsLeave();
  if (TR.kind !== 'story') { openHome(); return; }
  const n = TR.level, next = n < story.STORY_N && story.unlocked(store.story, n + 1) ? n + 1 : n;
  openStory(next);
};

// regalo (cada 2 h desde el 2026-12-04; antes 4 h): se abre una pantalla con la caja y «REGALO PARA GAY» encima;
// al tocarla se abre y da 150 monedas de oro y 75 rosas (estelas)
// Cofres de nivel (2026-12-06, a petición del usuario): al subir de nivel sale el cofre para abrirlo en el acto;
// si se pulsa GUARDAR se queda en 🎁 con un número en la esquina, y se abre desde ahí sin parar el contador del regalo.
// Pendientes = nivel actual − store.chestLv (último cofre abierto), así se sincroniza solo con mergeSave (máximo).
let giftOpen = false, boxKind = 'gift';
function chestsLeft() { return AUTO || store.chestLv == null ? 0 : Math.max(0, levelInfo(store.xp).lv - store.chestLv); }
const giftReady = () => { fixGift(); return store.giftAt <= Date.now(); };
// Cofres de Supervivencia (2026-12-17): se guardan al pasar por el pórtico y se abren aquí, como los de nivel
const svKey = (d, i) => d.replace(/-/g, '') + ':' + i;
function svEarn(d, i) { const k = svKey(d, i); if (!store.svBox.e.includes(k)) store.svBox.e.push(k); }
function svPending() { if (AUTO || !store.svBox) return []; const o = new Set(store.svBox.o); return store.svBox.e.filter((k) => !o.has(k)); }
const svLeft = () => svPending().length;
const svChestOf = (k) => reto.svChest(Math.max(1, Math.min(reto.SV_CHEST_MAX, +k.split(':')[1] || 1)));
// Una sola vez por cuenta: los cofres que se perdían antes del arreglo (al repetir o salir durante el trompo final,
// o al cerrar la app, no se cobraban). No queda registro de cuáles fueron, así que se devuelven los cofres de su
// mejor partida de Supervivencia desde que hay cofres (2026-12-08) hasta el día del arreglo.
// Solo para Merapepote (decisión del usuario el 2026-12-17: fue el único que avisó del problema).
const SV_COMP_IDS = ['0e4c47c5-a2de-49b3-b97a-8892fe93de18'];
async function svCompensate() {
  if (store.svComp || !net.online || !store.name || AUTO || !SV_COMP_IDS.includes(store.id)) return;
  try {
    const best = await net.svBest(store.id, 'sv20261208', 'sv20261218');
    const n = Math.min(reto.SV_CHEST_MAX, Math.floor(best / reto.SV_CHEST_M));
    for (let i = 1; i <= n; i++) { const k = 'comp:' + i; if (!store.svBox.e.includes(k)) store.svBox.e.push(k); }
    store.svComp = 1; save(); updateClock();
    if (n) message('🎁', 'COFRES DE SUPERVIVENCIA', `Algunos cofres de Supervivencia se perdían si repetías o salías antes de ver los resultados. Ya está arreglado: ahora se guardan en cuanto pasas por el pórtico.<br><br>Para compensarte, tienes <b>${n} cofre${n > 1 ? 's' : ''}</b> esperándote en 🎁.`);
  } catch {}
}
function showBox(kind) {
  audioInit();
  giftOpen = false; boxKind = kind;
  const n = kind === 'sv' ? svLeft() : chestsLeft(), sv = kind === 'sv' && svPending()[0];
  $('giftBox').textContent = '🎁'; $('giftBox').className = 'giftbox' + (kind !== 'gift' ? ' chest' : '');
  $('giftTitle').textContent = kind === 'chest' ? `COFRE DE NIVEL ${store.chestLv + 1}` : sv ? `COFRE DE ${svChestOf(sv).name}` : 'REGALO PARA GAY';
  $('giftHint').textContent = kind !== 'gift' ? `${sv ? `Supervivencia · ${svChestOf(sv).km} km. ` : ''}Tócalo para abrirlo${n > 1 ? ` · tienes ${n} cofres` : ''}. Si lo guardas, lo tendrás en 🎁` : 'Toca el regalo para abrirlo';
  $('giftTitle').classList.remove('hide'); $('giftHint').classList.remove('hide'); $('giftRew').classList.add('hide');
  $('giftOk').textContent = kind !== 'gift' ? 'GUARDAR' : 'LUEGO'; $('giftFx').textContent = '';
  $('pGift').classList.remove('hide');
  updateClock();
}
// tras una carrera: si hay cofre nuevo, se ofrece abrirlo ya
// sv = la partida de Supervivencia que acaba de terminar trajo cofres: se ofrecen también
function offerChest(sv = false) {
  if (!$('pGift').classList.contains('hide')) return;
  if (chestsLeft()) showBox('chest'); else if (sv && svLeft()) showBox('sv');
}
$('bGift').onclick = () => {
  if (chestsLeft()) return showBox('chest');
  if (svLeft()) return showBox('sv');
  if (giftReady()) return showBox('gift');
  const g = store.giftAt - Date.now();
  toast(`Próximo puto regalo en ${Math.floor(g / 3600000)} h ${Math.floor(g / 60000) % 60} min`);
};
$('giftBox').onclick = () => {
  if (giftOpen) return;
  let head, body;
  if (boxKind === 'chest') {
    const c = meta.openChest(store, levelInfo(store.xp).lv);
    if (!c) { $('pGift').classList.add('hide'); return; }
    giftOpen = true;
    grant(c);   // el premio se guarda ya, antes de la animación
    const got = [c.trail ? `💨 Estela <b>${TR_MAP[c.trail].name}</b>` : '', c.car != null ? `🚗 Vehículo <b>${VEH[c.car].name}</b>` : ''].filter(Boolean).join('<br>');
    head = `¡COFRE DE NIVEL ${c.lv}!`;
    body = `<div class="rew" style="font-size:24px">${rewardText(c)}</div>${got ? `<div style="margin:6px 0">${got}</div>` : ''}<div class="muted">Cada nivel trae un cofre; cada 5 una estela y cada 10 un vehículo.</div>`;
  } else if (boxKind === 'sv') {
    const k = svPending()[0];
    if (!k) { $('pGift').classList.add('hide'); return; }
    giftOpen = true;
    const c = svChestOf(k);
    store.svBox.o.push(k); grant(c);   // oro, rosas, diamante y puntos del pase; se guarda antes de la animación
    setTimeout(() => missionEv('svchest'), 1200);
    head = `¡COFRE DE ${c.name}!`;
    body = `<div class="rew" style="font-size:24px">${rewardText(c)}</div><div style="margin:6px 0">🎫 +${c.pts} puntos del pase</div><div class="muted">Supervivencia: un cofre cada 5 km, una vez al día cada uno.</div>`;
  } else {
    if (!giftReady()) { $('pGift').classList.add('hide'); return; }
    giftOpen = true;
    const n = 150;
    // el premio se guarda ya, antes de la animación
    store.giftAt = Date.now() + GIFT_H * 3600 * 1000; store.giftV = 2; store.coins += n; store.pink += GIFT_PINK; save();
    setTimeout(() => missionEv('gift'), 1200);
    head = '¡REGALO ABIERTO!';
    body = `<div class="rew" style="font-size:26px"><span><span class="coin"></span> <b>+${n}</b></span><span><span class="pcoin"></span> <b>+${GIFT_PINK}</b></span></div><div class="muted">Las monedas rosas son para estelas. Vuelve en ${GIFT_H} horas a por otro.</div>`;
  }
  wallet(); updateClock();
  $('giftHint').classList.add('hide'); $('giftBox').classList.add('shake');
  [0, 140, 280, 420].forEach((d, i) => setTimeout(() => beep(480 + i * 110, 0.06, 0.08, 'triangle'), d));
  setTimeout(() => {
    $('giftTitle').classList.add('hide');
    $('giftBox').className = 'giftbox pop'; $('giftBox').textContent = '🎉';
    chime();
    const fx = $('giftFx'); fx.textContent = '';
    for (let i = 0; i < 28; i++) {
      const e = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 120;
      e.style.setProperty('--x', `${Math.cos(a) * d}px`); e.style.setProperty('--y', `${Math.sin(a) * d}px`);
      e.style.background = COLORS[i % COLORS.length]; e.style.animationDelay = `${Math.random() * 0.12}s`; fx.append(e);
    }
    $('gRewH').textContent = head; $('gRewB').innerHTML = body;
    $('giftRew').classList.remove('hide');
    $('giftOk').textContent = chestsLeft() || svLeft() || giftReady() ? 'SIGUIENTE' : '¡GENIAL!';
  }, 650);
};
// tras abrir uno, SIGUIENTE pasa al próximo cofre (o al regalo si está listo); GUARDAR / LUEGO cierran sin abrir
$('giftOk').onclick = () => {
  if (giftOpen && chestsLeft()) return showBox('chest');
  if (giftOpen && svLeft()) return showBox('sv');
  if (giftOpen && giftReady()) return showBox('gift');
  $('pGift').classList.add('hide');
};

// ajustes
$('bSet').onclick = () => { $('bSound').textContent = store.mute ? 'SONIDO: NO' : 'SONIDO: SÍ'; $('pSet').classList.remove('hide'); };
$('bSetClose').onclick = () => $('pSet').classList.add('hide');
$('bSound').onclick = () => { store.mute = !store.mute; save(); if (!store.mute) audioInit(); $('bSound').textContent = store.mute ? 'SONIDO: NO' : 'SONIDO: SÍ'; };
$('bSetEdit').onclick = () => openReg(true);

// registro
let regAv = store.avatar;
function openReg(editing = false) {
  $('name').value = store.name || '';
  $('pin').value = '';
  $('regErr').textContent = '';
  regAv = store.avatar;
  loginAsk = null; setLoginMode(false);
  $('bRegBack').classList.toggle('hide', !store.name);
  $('pReg').classList.toggle('edit', !!store.name);
  $('avLbl').textContent = store.name ? 'Tu casco · se guarda al tocarlo' : 'Elige casco';
  renderAvGrid();
  showOnly('pReg');
}
function renderAvGrid() {
  const g = $('avGrid'), top = g.scrollTop; g.textContent = '';
  const D = avDecode(regAv);
  $('avPrev').src = avatarURL(regAv);
  const head = (t) => { const h = document.createElement('div'); h.className = 'avh'; h.textContent = t; g.append(h); };
  const add = (id, sel, tip) => {
    const b = document.createElement('button'); if (sel) b.className = 'sel'; if (tip) b.title = tip;
    const i = document.createElement('img'); i.className = 'av'; i.src = avatarURL(id); i.alt = ''; b.append(i);
    b.onclick = () => pickAv(id); g.append(b);
  };
  head('Color'); for (let c = 0; c < AV_COLORS.length; c++) add(avEncode(c, D.pat, D.acc, D.vis, D.stk), c === D.col);
  head('Dibujo'); for (let p = 0; p < AV_PAT_N; p++) add(avEncode(D.col, p, D.acc, D.vis, D.stk), p === D.pat);
  head('Color del dibujo'); for (let a = 0; a < AV_ACC.length; a++) add(avEncode(D.col, D.pat, a, D.vis, D.stk), a === D.acc);
  head('Visera'); for (let v = 0; v < AV_VIS.length; v++) add(avEncode(D.col, D.pat, D.acc, v, D.stk), v === D.vis);
  head('Pegatina'); for (let k = 0; k < AV_STK.length; k++) add(avEncode(D.col, D.pat, D.acc, D.vis, k), k === D.stk, AV_STK[k]);
  g.scrollTop = top;   // que no salte arriba al elegir
}
// Con cuenta ya creada, el casco se guarda al momento (perfil local, nube y tabla de jugadores).
let avRegT = 0;
function pickAv(id) {
  regAv = id; renderAvGrid();
  if (!store.name || loginMode) return;
  store.avatar = id; save();
  clearTimeout(avRegT);
  avRegT = setTimeout(() => { if (net.online) net.register(me(), store.name, store.avatar).catch(() => { store.pending = true; }); }, 800);
}
const NAME_RE = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.\-]{3,16}$/;
let loginAsk = null;   // nombre de una cuenta existente que se ha ofrecido abrir
let loginMode = false;  // panel en modo «entrar en una cuenta que ya existe»
const regLabel = () => { $('bReg').textContent = loginMode ? 'ENTRAR' : store.name ? 'GUARDAR' : '¡A CORRER!'; };
function setLoginMode(on) {
  loginMode = on; loginAsk = null;
  $('regErr').textContent = '';
  $('regLbl').textContent = on ? 'Escribe el nombre de la cuenta en la que quieres entrar'
    : store.name ? 'Tu nombre de piloto · para entrar en otra cuenta, pulsa abajo' : 'Tu nombre de piloto · si ya tienes cuenta, pulsa abajo para entrar';
  $('avTop').classList.toggle('hide', on); $('avGrid').classList.toggle('hide', on);
  $('bLoginMode').textContent = on ? (store.name ? '← Cambiar nombre o casco' : '← Crear cuenta nueva') : store.name ? 'ENTRAR EN OTRA CUENTA' : '¿Ya tienes cuenta? ENTRAR';
  $('name').value = on ? '' : store.name || '';
  showPinBox(on || !store.name, on);
  regLabel();
}
// casilla del PIN: al crear cuenta (elegir PIN) y al entrar en una (el PIN de esa cuenta)
function showPinBox(show, entering) {
  $('pinBox').classList.toggle('hide', !show);
  $('pin').value = '';
  $('pinLbl').textContent = entering ? 'PIN de la cuenta (4 números)' : 'Crea un PIN de 4 números · te lo pediremos para entrar en tu cuenta desde otro móvil';
}
const PIN_RE = /^[0-9]{4}$/;
const pinVal = () => $('pin').value.trim();
for (const id of ['pin', 'pin1', 'pin2']) $(id).addEventListener('input', (e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v !== e.target.value) e.target.value = v; });
$('bLoginMode').onclick = () => setLoginMode(!loginMode);
async function doLogin(name, pin) {
  const l = await switchAccount(name, pin);
  if (!l || !l.ok) {
    const e = l && l.error, mins = Math.max(1, Math.ceil(((l && l.wait) | 0) / 60));
    $('regErr').textContent = e === 'none' ? `No existe ninguna cuenta «${name}».`
      : e === 'pin' ? `PIN incorrecto. Te quedan ${l.left} intento${l.left === 1 ? '' : 's'}.`
      : e === 'locked' ? `Demasiados intentos con un PIN incorrecto. Prueba dentro de ${mins} min.`
      : e === 'nopin' ? `«${name}» aún no tiene PIN: su dueño tiene que abrir el juego en su móvil y crearlo.`
      : 'No se pudo entrar en esa cuenta. Prueba otra vez.';
    if (e === 'pin') $('pin').value = '';
    return false;
  }
  loginAsk = null; loginMode = false; board.clear(); openHome();
  message('👋', `¡HOLA, ${store.name.toUpperCase()}!`, `Has entrado en tu cuenta.<br><span class="coin"></span> <b>${store.coins}</b> · 🚗 <b>${store.owned.length}</b> vehículos`);
  return true;
}
$('bReg').onclick = async () => {
  audioInit();
  const name = $('name').value.trim().replace(/\s+/g, ' ');
  if (!NAME_RE.test(name)) { $('regErr').textContent = 'De 3 a 16 caracteres: letras, números, espacio, _ . -'; return; }
  const btn = $('bReg'); btn.disabled = true;
  try {
    if (loginMode) {
      if (store.name && name.toLowerCase() === store.name.toLowerCase()) { $('regErr').textContent = 'Ya estás en esa cuenta.'; return; }
      if (!PIN_RE.test(pinVal())) { $('regErr').textContent = 'Escribe el PIN de 4 números de esa cuenta.'; return; }
      if (!net.online) { $('regErr').textContent = 'Para entrar en una cuenta hace falta conexión.'; return; }
      try { await doLogin(name, pinVal()); } catch { $('regErr').textContent = 'Sin conexión. Prueba otra vez.'; }
      return;
    }
    // cuenta nueva: el PIN se elige ahora, junto con el nombre
    const fresh = !store.name;
    if (fresh && !PIN_RE.test(pinVal()) && loginAsk !== name.toLowerCase()) { $('regErr').textContent = 'Elige un PIN de 4 números.'; return; }
    let pinSet = false;
    if (net.online) {
      try {
        const r = await net.register(me(), name, regAv);
        if (!r.ok && r.error === 'taken') {
          // el nombre ya tiene cuenta: se ofrece entrar en ella con su PIN
          if (loginAsk !== name.toLowerCase()) {
            loginAsk = name.toLowerCase();
            const typed = pinVal();
            showPinBox(true, true); $('pin').value = typed;
            $('regErr').textContent = `Ya existe la cuenta «${name}». Si es tuya, escribe su PIN y pulsa ENTRAR.`;
            $('bReg').textContent = 'ENTRAR'; return;
          }
          if (!PIN_RE.test(pinVal())) { $('regErr').textContent = 'Escribe el PIN de 4 números de esa cuenta.'; return; }
          await doLogin(name, pinVal()); return;
        }
        if (!r.ok) { $('regErr').textContent = 'Nombre no válido.'; return; }
        if (fresh) { const k = await net.setPin(me(), pinVal()).catch(() => null); pinSet = !!(k && k.ok); }
      } catch { toast('Sin conexión: se registrará cuando vuelva la red'); store.pending = true; }
    }
    if (fresh) { if (pinSet) { store.pinOk = true; delete store.pinNew; } else store.pinNew = pinVal(); }   // pinNew: solo en este móvil, se envía al volver la red
    store.name = name; store.avatar = regAv; save();
    board.clear();
    openHome();
    flushPending();
  } finally { btn.disabled = false; }
};
$('bRegBack').onclick = () => openHome();
$('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bReg').click(); });
$('name').addEventListener('input', () => { if (loginAsk) { loginAsk = null; $('regErr').textContent = ''; if (!loginMode) showPinBox(!store.name, false); regLabel(); } });
$('pin').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bReg').click(); });

// PIN de las cuentas creadas antes del 2026-12-04: al abrir el juego se pide crearlo (una sola vez)
async function checkPin() {
  if (!net.online || !store.name || store.pinOk) return;
  try {
    const r = await net.hasPin(me());
    if (!r || !r.ok) return;   // registro aún pendiente o sin permiso: se mira en la próxima apertura
    if (!r.pin && store.pinNew) { const k = await net.setPin(me(), store.pinNew); if (k && k.ok) r.pin = true; }
    if (r.pin) { store.pinOk = true; delete store.pinNew; saveLocal(); return; }
    openPinSetup();
  } catch {}
}
function openPinSetup() {
  $('pinTxt').innerHTML = `Hola, <b></b>. Para que nadie más pueda entrar en tu cuenta y tu progreso esté a salvo, crea un PIN de 4 números. Te lo pediremos al entrar en tu cuenta desde otro móvil.`;
  $('pinTxt').querySelector('b').textContent = store.name;
  $('pin1').value = ''; $('pin2').value = ''; $('pinErr').textContent = '';
  $('pPin').classList.remove('hide');
}
$('bPin').onclick = async () => {
  const a = $('pin1').value.trim(), b = $('pin2').value.trim(), err = $('pinErr');
  if (!PIN_RE.test(a)) { err.textContent = 'El PIN son 4 números.'; return; }
  if (a !== b) { err.textContent = 'Los dos PIN no coinciden.'; $('pin2').value = ''; return; }
  const btn = $('bPin'); btn.disabled = true; err.textContent = '';
  try {
    const r = await net.setPin(me(), a);
    if (r && (r.ok || r.error === 'old')) {   // 'old': ya tenía PIN (puesto desde otro móvil)
      store.pinOk = true; delete store.pinNew; saveLocal();
      $('pPin').classList.add('hide');
      if (r.ok) toast('🔐 PIN guardado. ¡Tu cuenta está a salvo!');
      else toast('Tu cuenta ya tenía un PIN puesto desde otro móvil');
    } else err.textContent = 'No se pudo guardar. Prueba otra vez.';
  } catch { err.textContent = 'Sin conexión. Prueba otra vez.'; } finally { btn.disabled = false; }
};
$('pin2').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bPin').click(); });

// tabla completa
let boardMode = null;
$('bGlobal').onclick = () => (MODE_NAME[TR.kind] ? openModeBoard() : openBoard(day));
// tabla del día de Supervivencia o Freno prohibido (solo hoy; mismo panel sin pestañas)
async function openModeBoard() {
  const id = TR.id, sv = TR.kind === 'surv', m = 'mode:' + id;
  boardMode = m;
  boardTab(false);
  $('pBoard').querySelector('.seg').classList.add('hide'); $('bbTabs').classList.add('hide');
  $('bbName').textContent = `${MODE_TITLE[TR.kind]} · ${TR.w.name} · hoy`;
  showOnly('pBoard');
  const list = $('list'), foot = $('boardFoot');
  list.innerHTML = '<div class="empty">Cargando…</div>'; foot.textContent = '';
  let rows = [], offline = !net.online;
  if (net.online) { try { rows = await net.top(id, 100); } catch { offline = true; } }
  if (boardMode !== m) return;
  if (offline) { const p = store.pb[id]; rows = p ? [{ player_id: store.id, name: store.name, time_ms: p.ms, car: store.veh, avatar: store.avatar }] : []; foot.textContent = 'Sin conexión: solo se ven tus marcas.'; }
  list.textContent = '';
  if (!rows.length) list.innerHTML = '<div class="empty">Nadie ha jugado aún hoy. ¡Estrénalo!</div>';
  rows.forEach((r, i) => {
    const b = document.createElement('button'); b.className = 'lr' + (r.player_id === store.id ? ' me' : '');
    const ps = document.createElement('span'); ps.className = 'ps'; ps.textContent = i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1;
    const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(avOf(r)); im.alt = '';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
    const t = document.createElement('span'); t.className = 't'; t.textContent = sv ? fmtDist(r.time_ms) : fmt(r.time_ms / 1000);
    b.append(ps, im, nm, t);
    b.onclick = () => { showOnly('home'); refreshHome(); sv ? openPlayer(r, `Supervivencia · ${fmtDist(r.time_ms)}`) : openRival(r); };
    list.append(b);
  });
  if (!offline && rows.length) foot.textContent = `${rows.length} piloto${rows.length > 1 ? 's' : ''} · en juego hasta las 00:00`;
}
$('bWeek').onclick = () => openWeek(weekStart(day));
$('bmDay').onclick = () => { if (!$('bmDay').classList.contains('sel')) openBoard(day); };
$('bmWeek').onclick = () => { if (!$('bmWeek').classList.contains('sel')) openWeek(weekStart(day)); };
function boardTab(week) {
  $('pBoard').querySelector('.seg').classList.remove('hide'); $('bbTabs').classList.remove('hide');
  $('bmDay').classList.toggle('sel', !week); $('bmWeek').classList.toggle('sel', week);
  $('wkStrip').classList.toggle('hide', !week); $('wkStrip').textContent = '';
}
$('bBoardBack').onclick = () => openHome();
async function openBoard(d) {
  const m = d, isToday = d === day;
  boardMode = d;
  boardTab(false);
  renderDayChips($('bbTabs'), d, openBoard);
  $('bbName').textContent = `${getShape(d).w.name} · ${isToday ? 'hoy' : fmtDay(d)}`;
  showOnly('pBoard');
  const list = $('list'), foot = $('boardFoot');
  list.innerHTML = '<div class="empty">Cargando…</div>'; foot.textContent = '';
  const id = trackId(d);
  let rows = [], offline = !net.online;
  if (net.online) { try { rows = await net.top(id, 100); } catch { offline = true; } }
  if (boardMode !== m) return;
  if (offline) {
    const p = store.pb[id];
    rows = p ? [{ player_id: store.id, name: store.name, time_ms: p.ms, car: store.veh, avatar: store.avatar }] : [];
    foot.textContent = 'Sin conexión: solo se ven tus tiempos.';
  }
  list.textContent = '';
  if (!rows.length) list.innerHTML = '<div class="empty">' + (isToday ? 'Nadie ha corrido aún el mapa de hoy. ¡Estrénalo!' : 'Nadie corrió este día.') + '</div>';
  rows.forEach((r, i) => {
    const b = document.createElement('button'); b.className = 'lr' + (r.player_id === store.id ? ' me' : '');
    const ps = document.createElement('span'); ps.className = 'ps'; ps.textContent = i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1;
    const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(avOf(r)); im.alt = '';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
    const t = document.createElement('span'); t.className = 't'; t.textContent = fmt(r.time_ms / 1000);
    b.append(ps, im, nm, t);
    if (isToday) b.onclick = () => { showOnly('home'); refreshHome(); openRival(r); };
    list.append(b);
  });
  if (!offline && rows.length) foot.textContent = `${rows.length >= 100 ? 'Top 100' : rows.length + ' piloto' + (rows.length > 1 ? 's' : '')} · ${isToday ? 'en juego hasta las 00:00' : 'resultado final'}`;
  if (!offline && store.pb[id] && !rows.some((r) => r.player_id === store.id)) net.rank(me(), id).then((r) => { if (r && r.rank && boardMode === m) foot.textContent = `Tu puesto: ${r.rank} de ${r.total}`; }).catch(() => {});
}

// liga semanal: cada día puntúan los 5 primeros (5·3·2·1·0) de todos los jugadores; el 1.º de la semana gana un legendario
async function openWeek(ws) {
  const m = 'w' + ws, cur = ws === weekStart(day);
  boardMode = m;
  boardTab(true);
  const box = $('bbTabs'); box.textContent = '';
  for (const w of [weekStart(day), ...pastWeeks(4)]) {
    const b = document.createElement('button'); b.className = 'chip' + (w === ws ? ' sel' : '');
    b.textContent = w === weekStart(day) ? 'Esta semana' : fmtWeek(w);
    const r = store.weeks[w]; if (r && r.rank === 1) { const i = document.createElement('i'); i.textContent = '👑'; b.append(i); }
    b.onclick = () => { if (w !== ws) openWeek(w); };
    box.append(b);
  }
  $('bbName').textContent = `Liga semanal · ${fmtWeek(ws)}`;
  showOnly('pBoard');
  const list = $('list'), foot = $('boardFoot');
  list.innerHTML = '<div class="empty">Cargando…</div>'; foot.textContent = '';
  let rows = null;
  if (net.online) { try { rows = await net.week(ws); } catch {} }
  if (boardMode !== m) return;
  if (!rows) { list.innerHTML = '<div class="empty">Sin conexión: la liga semanal necesita internet.</div>'; return; }
  // arriba: los 5 primeros de la semana con sus puntos de los días ya cerrados
  const strip = $('wkStrip'); strip.textContent = '';
  const top5 = weekTable(rows).slice(0, 5);   // solo días cerrados: los de hoy se suman al cerrarse
  for (let i = 0; i < 5; i++) {
    const r = top5[i];
    const c = document.createElement('div'); c.className = 'wd' + (r && r.player_id === store.id ? ' now' : '');
    if (r) { c.style.cursor = 'pointer'; c.onclick = () => openPlayer(r, `Liga semanal · ${r.pts} pt${r.pts !== 1 ? 's' : ''}`); }
    const l = document.createElement('small'); l.textContent = i === 0 ? '👑 1.º' : `${i + 1}.º`; c.append(l);
    if (r) {
      const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(avOf(r)); im.alt = ''; im.title = r.name; c.append(im);
      const n = document.createElement('span'); n.textContent = r.name; c.append(n);
      const p = document.createElement('b'); p.className = 'wpts'; p.textContent = `${r.pts} pt${r.pts !== 1 ? 's' : ''}`; c.append(p);
      if (r.live) { const h = document.createElement('small'); h.className = 'muted'; h.textContent = `+${r.live} en juego`; c.append(h); }
    } else { const q = document.createElement('i'); q.textContent = '–'; c.append(q); }
    strip.append(c);
  }
  const tab = weekTable(rows);
  list.textContent = '';
  const live = rows.find((r) => !r.closed && r.player_id && rowPos(r) === 1);
  if (live) { const d = document.createElement('div'); d.className = 'live'; d.textContent = `${live.day === day ? 'Hoy' : fmtDay(live.day)} va ganando ${live.name} · en juego 5·3·2·1·0 puntos`; list.append(d); }
  if (!tab.length) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = cur ? `Aún no se ha cerrado ningún día de esta semana. Cada día: 1.º 5 puntos, 2.º 3, 3.º 2, 4.º 1, 5.º 0.` : 'Nadie puntuó esta semana.'; list.append(e); }
  tab.forEach((r, i) => {
    const b = document.createElement('div'); b.className = 'lr' + (r.player_id === store.id ? ' me' : '');
    b.style.cursor = 'pointer'; b.onclick = () => openPlayer(r, `Liga semanal · ${i + 1}.º · ${r.pts} pt${r.pts !== 1 ? 's' : ''}`);
    const ps = document.createElement('span'); ps.className = 'ps'; ps.textContent = i === 0 ? '👑' : i + 1;
    const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(avOf(r)); im.alt = '';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
    const t = document.createElement('span'); t.className = 't'; t.textContent = `${r.pts} pt${r.pts !== 1 ? 's' : ''}`;
    if (r.wins) { const w = document.createElement('small'); w.className = 'muted'; w.textContent = ` ${r.wins}👑`; nm.append(w); }
    b.append(ps, im, nm, t); list.append(b);
  });
  if (cur) {
    const ms = Math.round((Date.parse(weekEnd(ws)) - Date.parse(day)) / 86400000) * 86400000 + msToMidnight();
    const dd = Math.floor(ms / 86400000), hh = Math.floor(ms / 3600000) % 24;
    foot.textContent = `Termina en ${dd ? dd + ' d ' : ''}${hh} h · 1.º: legendario + ${WEEK_PRIZE.gems} 💎`;
  } else foot.textContent = tab.length ? `Ganador: ${tab[0].name} 👑` : '';
}

// perfil
$('bProfile').onclick = openProfile;
$('bProBack').onclick = () => openHome();
$('bEdit').onclick = () => openReg(true);
function openProfile() {
  $('pAv').src = avatarURL(store.avatar); $('pName').textContent = store.name;
  $('pTitle').textContent = store.title && meta.TITLE_MAP[store.title] ? meta.TITLE_MAP[store.title].name : '';
  { const d = store.duelS || { w: 0, l: 0, d: 0 }; $('sDuels').textContent = `${d.w | 0} - ${d.l | 0}${d.d ? ` (${d.d} emp.)` : ''}`; }
  const li = levelInfo(store.xp);
  $('pLevel').textContent = `Nivel ${li.lv} · ${li.rest} / ${li.need} XP · ${store.xp} XP en total`;
  $('pBar').style.width = (100 * li.rest / li.need).toFixed(1) + '%';
  for (let i = 0; i < 3; i++) { $('cup' + (i + 1)).textContent = store.cups[i]; }
  $('sRaces').textContent = maricona(store.id) + '%'; $('sGarage').textContent = `${store.owned.length} / ${VEH.length}`;
  $('sWeeks').textContent = store.weekWins; $('sLegs').textContent = `${LEGS.filter((v) => store.owned.includes(v.id)).length} / ${LEGS.length}`;
  const hs = $('pHist'); hs.textContent = '';
  const ent = Object.values(store.hist).filter((h) => h.day).sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 14);
  if (!ent.length) hs.innerHTML = '<div><span class="muted">Aún no has corrido ningún mapa del día.</span></div>';
  for (const h of ent) {
    const d = document.createElement('div');
    const a = document.createElement('span'); a.textContent = `${h.day === day ? 'Hoy' : fmtDay(h.day)} · ${histName(h)}`;
    const b = document.createElement('span'); b.textContent = `${fmt(h.ms / 1000)} · ${MEDAL[h.medal] || ''}${h.rank ? ` · ${h.rank}.º de ${h.total}` : ''}`;
    d.append(a, b); hs.append(d);
  }
  showOnly('pProfile');
}

// tienda (2026-12-04): pestañas COCHES, ESTELAS y ADQUIRIDOS. Los vehículos se pagan con oro y las
// estelas con monedas rosas. Una estela se pone en el vehículo en uso (store.cust[veh].trail).
let gSel = 0, tSel = 'smoke', selKind = 'car', spinning = false;   // selKind: 'car' | 'tr'
$('bGarage').onclick = openGarage;
$('bGarBack').onclick = () => { if (!spinning) openHome(); };
const curTrail = (vid = store.veh) => (store.cust[vid] && store.cust[vid].trail) || '';
function openGarage() {
  gSel = store.veh; gTab = 'cars'; selKind = 'car';
  tSel = curTrail() || store.trOwned[0] || TRAILS[0].id;
  showOnly('pGarage');
  renderGarage(); $('gList').scrollTop = 0;
}
function vehThumb(v) {
  const k = document.createElement('canvas'); k.width = 120; k.height = 78;
  const x = k.getContext('2d'); x.translate(60, 40); x.scale(2.2, 2.2);
  drawVehicle(x, ownVeh(v), 0, 0, -Math.PI / 2 + 0.6);   // todos a la vista (antes sombra: Safari no la pintaba)
  return k;
}
// el vehículo en uso con una estela puesta (para vistas previas)
function trailVeh(id) { const b = myVeh(); return { ...b, trail: id, aura: b.aura || (id === 'stars' ? b.c2 : undefined) }; }
// miniatura de una estela: se simula un segundo detrás del vehículo en uso (en caché)
const trThumbCache = new Map();
function trailThumbSrc(t) {
  const key = t.id + ':' + store.veh;
  let src = trThumbCache.get(key);
  if (src) return src;
  src = document.createElement('canvas'); src.width = 120; src.height = 78;
  const x = src.getContext('2d'), veh = trailVeh(t.id), K = '~th', V = 115, dt = 1 / 30;
  trails.delete(K);
  let now = 0, X = 0, Y = 0, ang = 0;
  for (let i = 0; i <= 36; i++) {
    now = i * dt; X = now * V; Y = Math.sin(now * 4) * 10; ang = Math.atan2(Math.cos(now * 4) * 40, V);
    updateTrail(K, veh, { x: X, y: Y, ang }, V, 0.12, true, now, dt);
  }
  x.save(); x.translate(98, 40); x.scale(0.9, 0.9); x.translate(-X, -Y); drawTrail(K, veh, now, x); x.restore();
  x.save(); x.translate(98, 40); x.scale(1.3, 1.3); drawVehicle(x, veh, 0, 0, ang, { tm: 0 }); x.restore();
  trails.delete(K); trThumbCache.set(key, src);
  return src;
}
function trailThumb(t) { const k = document.createElement('canvas'); k.width = 120; k.height = 78; k.getContext('2d').drawImage(trailThumbSrc(t), 0, 0); return k; }

let gTab = 'cars', tCat = 'all';   // gTab: 'cars' | 'tr' | 'own'; tCat: categoría de estelas
$('gtCars').onclick = () => { if (spinning) return; gTab = 'cars'; selKind = 'car'; renderGarage(); $('gList').scrollTop = 0; };
$('gtTr').onclick = () => { if (spinning) return; gTab = 'tr'; selKind = 'tr'; renderGarage(); $('gList').scrollTop = 0; };
$('gtOwn').onclick = () => { if (spinning) return; gTab = 'own'; renderGarage(); $('gList').scrollTop = 0; };
$('gtOffer').onclick = () => { if (spinning) return; gTab = 'offer'; renderGarage(); $('gList').scrollTop = 0; };
$('gtVip').onclick = () => { if (spinning) return; gTab = 'vip'; renderGarage(); $('gList').scrollTop = 0; };
const sortPrice = (v) => (v.price < 0 ? 5000 : v.price);
const sortTrPrice = (t) => (t.price < 0 ? 2000 : t.price);
function renderGarage() {
  const nt = store.trOwned.length;
  $('gCount').textContent = gTab === 'tr' ? `${nt}/${TRAILS.length}` : gTab === 'cars' ? `${store.owned.length}/${VEH.length}` : '';
  wallet();
  for (const [id, t] of [['gtCars', 'cars'], ['gtTr', 'tr'], ['gtOwn', 'own'], ['gtOffer', 'offer'], ['gtVip', 'vip']]) $(id).classList.toggle('sel', gTab === t);
  $('gtOwn').textContent = `ADQUIRIDOS ${store.owned.length + nt}`;
  $('gBot').classList.toggle('hide', gTab === 'offer' || gTab === 'vip');
  if (gTab === 'offer' || gTab === 'vip') {
    $('gtCats').classList.add('hide');
    const list = $('gList'); list.textContent = '';
    if (gTab === 'offer') offerSection(list); else vipSection(list);
    return;
  }
  // categorías de estelas (solo en ESTELAS)
  const cb = $('gtCats'); cb.classList.toggle('hide', gTab !== 'tr');
  if (gTab === 'tr') {
    cb.textContent = '';
    for (const [id, name] of [['all', 'Todas'], ...TR_CATS.map((c) => [c.id, c.name])]) {
      const b = document.createElement('button'); b.className = 'chip' + (tCat === id ? ' sel' : ''); b.textContent = name;
      b.onclick = () => { if (spinning) return; tCat = id; renderGarage(); $('gList').scrollTop = 0; };
      cb.append(b);
    }
  }
  const list = $('gList'); const top = list.scrollTop; list.textContent = '';
  if (gTab !== 'tr') carSections(list, gTab === 'own');
  if (gTab !== 'cars') trailSections(list, gTab === 'own');
  list.scrollTop = top;
  updateGarageAction();
}
function bigHead(list, t) { const h = document.createElement('h2'); h.className = 'gsec sh'; h.textContent = t; list.append(h); }
function carSections(list, own) {
  if (own) bigHead(list, `🚗 VEHÍCULOS · ${store.owned.length}`);
  // por rareza (de común a legendario) y, dentro, por precio; en ADQUIRIDOS el favorito va primero
  for (const r of [...RAR_ORDER, 'diamante']) {
    let cars = VEH.filter((v) => v.rar === r && (!own || store.owned.includes(v.id)));
    if (!cars.length) continue;
    cars.sort((a, b) => sortPrice(a) - sortPrice(b) || a.id - b.id);
    if (own) cars.sort((a, b) => (b.id === store.fav) - (a.id === store.fav));
    const sec = document.createElement('div'); sec.className = 'cat';
    const h = document.createElement('h3'); h.textContent = `${RARITY[r].name} · ${cars.filter((v) => store.owned.includes(v.id)).length}/${VEH.filter((v) => v.rar === r).length}`; h.style.color = RARITY[r].col; sec.append(h);
    const g = document.createElement('div'); g.className = 'vgrid';
    for (const v of cars) {
      const owned = store.owned.includes(v.id);
      const b = document.createElement('button');
      b.className = 'vc r-' + v.rar + (selKind === 'car' && gSel === v.id ? ' sel' : '') + (store.veh === v.id ? ' use' : '');
      b.append(vehThumb(v));
      if (store.fav === v.id && owned) { const f = document.createElement('i'); f.className = 'fav'; f.textContent = '★'; b.append(f); }
      const n = document.createElement('span'); n.textContent = v.name; b.append(n);
      if (!owned) { const p = document.createElement('span'); p.className = 'pr' + (v.dia ? ' gem' : v.price < 0 ? ' spin' : ''); p.innerHTML = v.dia ? `${v.gems} <span class="gcoin" style="width:12px;height:12px"></span>` : v.price < 0 ? 'RULETA' : `${price(v.price)} <span class="coin" style="width:12px;height:12px"></span>`; b.append(p); }
      b.onclick = () => { if (spinning) return; gSel = v.id; selKind = 'car'; renderGarage(); };
      g.append(b);
    }
    sec.append(g); list.append(sec);
  }
}
function trailSections(list, own) {
  if (own) bigHead(list, `💨 ESTELAS · ${store.trOwned.length}`);
  const eq = curTrail();
  let any = false;
  for (const r of [...RAR_ORDER, 'diamante']) {
    const ts = TRAILS.filter((t) => t.rar === r && (own ? store.trOwned.includes(t.id) : tCat === 'all' || t.cat === tCat));
    if (!ts.length) continue;
    any = true;
    ts.sort((a, b) => sortTrPrice(a) - sortTrPrice(b));
    const sec = document.createElement('div'); sec.className = 'cat';
    const h = document.createElement('h3'); h.textContent = `${RARITY[r].name} · ${TRAILS.filter((t) => t.rar === r && store.trOwned.includes(t.id)).length}/${TRAILS.filter((t) => t.rar === r).length}`; h.style.color = RARITY[r].col; sec.append(h);
    const g = document.createElement('div'); g.className = 'vgrid';
    for (const t of ts) {
      const owned = store.trOwned.includes(t.id);
      const b = document.createElement('button');
      b.className = 'vc r-' + t.rar + (selKind === 'tr' && tSel === t.id ? ' sel' : '') + (eq === t.id ? ' use' : '');
      b.append(trailThumb(t));
      const n = document.createElement('span'); n.textContent = t.name; b.append(n);
      if (!owned) { const p = document.createElement('span'); p.className = 'pr pk' + (t.dia ? ' gem' : t.price < 0 ? ' spin' : ''); p.innerHTML = t.dia ? `${t.gems} <span class="gcoin" style="width:12px;height:12px"></span>` : t.price < 0 ? 'RULETA' : `${price(t.price)} <span class="pcoin" style="width:12px;height:12px"></span>`; b.append(p); }
      b.onclick = () => { if (spinning) return; tSel = t.id; selKind = 'tr'; renderGarage(); };
      g.append(b);
    }
    sec.append(g); list.append(sec);
  }
  if (!any) { const e = document.createElement('div'); e.className = 'empty muted'; e.textContent = own ? 'Aún no tienes estelas: cómpralas en ESTELAS o prueba la ruleta.' : 'No hay estelas aquí.'; list.append(e); }
}
const price = (n) => n.toLocaleString('es-ES').replace(/ /g, '.');
// ---------- oferta del día (3 rebajas, las mismas para todos, cambian a las 00:00) ----------
function offerSection(list) {
  const h = document.createElement('div'); h.className = 'offhead';
  const s = Math.floor(msToMidnight() / 1000);
  h.innerHTML = `🔥 <b>OFERTAS DEL DÍA</b><br><span class="muted">Cambian en ${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')} · solo una compra de cada</span>`;
  list.append(h);
  const box = document.createElement('div'); box.className = 'offgrid'; list.append(box);
  meta.offersFor(day).forEach((o, i) => {
    const isCar = o.k === 'car', item = isCar ? VEH[o.id] : TR_MAP[o.id];
    if (!item) return;
    const owned = isCar ? store.owned.includes(o.id) : store.trOwned.includes(o.id), bought = meta.offerBought(store, day, i);
    const c = document.createElement('div'); c.className = 'offc r-' + item.rar;
    const tag = document.createElement('span'); tag.className = 'offpct'; tag.textContent = `−${o.pct} %`; c.append(tag);
    c.append(isCar ? vehThumb(item) : trailThumb(item));
    const n = document.createElement('div'); n.className = 'offn'; n.textContent = item.name; c.append(n);
    const rb = document.createElement('span'); rb.className = 'rb'; rb.style.background = RARITY[item.rar].col; rb.textContent = (isCar ? '🚗 ' : '💨 ') + RARITY[item.rar].name; c.append(rb);
    const p = document.createElement('div'); p.className = 'offp';
    p.innerHTML = `<s>${price(o.was)}</s> <b>${price(o.price)}</b> <span class="${isCar ? 'coin' : 'pcoin'}"></span>`; c.append(p);
    const b = document.createElement('button'); b.className = 'gbtn'; b.style.fontSize = '18px';
    const have = isCar ? store.coins : store.pink;
    if (bought) { b.textContent = 'COMPRADO'; b.disabled = true; }
    else if (owned) { b.textContent = isCar ? 'YA LO TIENES' : 'YA LA TIENES'; b.disabled = true; }
    else { b.textContent = 'COMPRAR'; b.disabled = have < o.price; }
    b.onclick = () => {
      if (spinning || bought || owned || (isCar ? store.coins : store.pink) < o.price) return;
      meta.markOffer(store, day, i);
      if (isCar) { addCoins(-o.price); store.owned.push(o.id); store.veh = o.id; save(); missionEv('spend', o.price); }
      else { addPink(-o.price); store.trOwned.push(o.id); setTrail(o.id, true); }
      chime(); renderGarage(); toast(isCar ? `¡${item.name} es tuyo! Listo para correr` : `¡${item.name} es tuya! Puesta en ${VEH[store.veh].name}`);
    };
    c.append(b); box.append(c);
  });
}
// ---------- exclusivos (diamantes): pinturas animadas, títulos y efectos de meta ----------
function setCustField(k, val) {
  const n = { ...(store.cust[store.veh] || {}) }; if (val === undefined) delete n[k]; else n[k] = val;
  if (Object.keys(n).length) store.cust[store.veh] = n; else delete store.cust[store.veh];
  save();
}
const FX_ICON = { confeti: '🎊', fuegos: '🎆', oro: '🪙', estrellas: '🌠', corazones: '💖', rayos: '⚡' };
const DIA_SHAPE = { crystal: 'Hiperdeportivo tallado', shard: 'Nave esquirla', orb: 'Diamante flotante', prism: 'Prisma flotante' };
function buyDiaCar(v) {
  if (spinning || store.owned.includes(v.id)) return;
  if ((store.gems | 0) < v.gems) { toast(`Te faltan ${v.gems - (store.gems | 0)} 💎 para ${v.name}`); return; }
  addGems(-v.gems); store.owned.push(v.id); store.veh = v.id; save(); chime(); renderGarage();
  message('💎', '¡EXCLUSIVO DE DIAMANTE!', `<b>${v.name}</b> ya es tuyo y está listo para correr.<br><span class="muted">Todos lo verán con su aura prismática y su estela ${TR_MAP[v.trail] ? `«${TR_MAP[v.trail].name}»` : ''}.</span>`);
}
function buyDiaTrail(t) {
  if (spinning || store.trOwned.includes(t.id)) return;
  if ((store.gems | 0) < t.gems) { toast(`Te faltan ${t.gems - (store.gems | 0)} 💎 para ${t.name}`); return; }
  addGems(-t.gems); store.trOwned.push(t.id); setTrail(t.id, true); chime();
  toast(`💎 ¡${t.name} es tuya! Puesta en ${VEH[store.veh].name}`);
}
function vipSection(list) {
  const h = document.createElement('div'); h.className = 'offhead viphead';
  h.innerHTML = `<b>💎 EXCLUSIVOS DE DIAMANTE</b><br><span class="muted">Lo más raro del juego: no salen en la ruleta, ni en cofres, ni en ofertas, ni en premios. Solo se consiguen aquí.</span><div class="vipbal">Tienes <b>${store.gems | 0}</b> <span class="gcoin"></span></div><span class="muted" style="font-size:11px">Diamantes: todas las misiones del día, 7.º día de racha, cofres de nivel, pase, Gran Premio y liga semanal.</span>`;
  list.append(h);
  const row = (icon, name, desc, gems, state, onTap, swatch, cls) => {
    const c = document.createElement('div'); c.className = 'vipc' + (state === 'on' ? ' on' : '') + (cls ? ' ' + cls : '');
    if (swatch) c.append(swatch); else { const i = document.createElement('div'); i.className = 'vipi'; i.textContent = icon; c.append(i); }
    const t = document.createElement('div'); t.className = 'vipt'; t.innerHTML = `<b>${name}</b><br><span class="muted">${desc}</span>`; c.append(t);
    const b = document.createElement('button'); b.className = state === 'buy' ? 'bbtn' : 'gbtn'; b.style.cssText = 'width:auto;padding:8px 12px 5px;font-size:15px;white-space:nowrap';
    if (state === 'buy') { b.innerHTML = `${gems} <span class="gcoin"></span>`; b.classList.toggle('poor', (store.gems | 0) < gems); }
    else if (state === 'on') b.textContent = '✓ PUESTO';
    else b.textContent = state;
    b.onclick = onTap; c.append(b); list.append(c);
  };
  const buy = (g, ok) => { if ((store.gems | 0) < g) { toast(`Te faltan ${g - (store.gems | 0)} 💎`); return; } addGems(-g); ok(); chime(); renderGarage(); };
  // vehículos de diamante: lo más caro y lo que más se ve (aura, forma y estela propias, también en tu fantasma)
  bigHead(list, '🚘 VEHÍCULOS DE DIAMANTE');
  for (const v of DIAS) {
    const owned = store.owned.includes(v.id);
    const sw = document.createElement('canvas'); sw.className = 'vipsw big'; sw.width = 96; sw.height = 66; sw.dataset.veh = v.id;
    sw.onclick = () => { if (spinning) return; gTab = 'cars'; gSel = v.id; selKind = 'car'; renderGarage(); };
    row('', v.name, `${DIA_SHAPE[v.shape] || ''} · aura prismática · estela «${TR_MAP[v.trail] ? TR_MAP[v.trail].name : ''}» incluida`, v.gems,
      !owned ? 'buy' : store.veh === v.id ? 'on' : 'USAR',
      () => { if (!owned) buyDiaCar(v); else if (store.veh !== v.id) { store.veh = v.id; save(); renderGarage(); toast(`${v.name} listo para correr`); } }, sw, 'dia');
  }
  bigHead(list, '✨ ESTELAS DE DIAMANTE');
  const sub0 = document.createElement('div'); sub0.className = 'muted'; sub0.style.margin = '2px 0 6px'; sub0.textContent = `Varias capas a la vez: cinta, cristales y destellos. Se ponen en ${VEH[store.veh].name} o en cualquiera desde 🎨 Personalizar.`; list.append(sub0);
  const eq = curTrail();
  for (const t of TRAILS.filter((q) => q.dia)) {
    const owned = store.trOwned.includes(t.id);
    const sw = trailThumb(t); sw.className = 'vipsw big';
    row('', t.name, owned ? (eq === t.id ? `Puesta en ${VEH[store.veh].name}` : 'Tuya') : 'Exclusiva de diamante', t.gems,
      !owned ? 'buy' : eq === t.id ? 'on' : 'EQUIPAR',
      () => { if (!owned) buyDiaTrail(t); else setTrail(eq === t.id ? undefined : t.id); }, sw, 'dia');
  }
  bigHead(list, '🎨 PINTURAS ANIMADAS');
  const sub = document.createElement('div'); sub.className = 'muted'; sub.style.margin = '2px 0 6px'; sub.textContent = `Se ponen en el vehículo en uso (${VEH[store.veh].name}) y, en 🎨 Personalizar, en cualquiera que tengas.`; list.append(sub);
  const cur = (store.cust[store.veh] || {}).paint || '';
  for (const p of PAINTS) {
    const owned = store.paints.includes(p.id);
    const sw = document.createElement('canvas'); sw.className = 'vipsw'; sw.width = 64; sw.height = 44; sw.dataset.paint = p.id;
    row('', p.name, p.desc, p.gems, !owned ? 'buy' : cur === p.id ? 'on' : 'PONER',
      () => { if (!owned) buy(p.gems, () => { store.paints.push(p.id); setCustField('paint', p.id); toast(`¡Pintura ${p.name} puesta en ${VEH[store.veh].name}!`); }); else { setCustField('paint', cur === p.id ? undefined : p.id); renderGarage(); } }, sw);
  }
  bigHead(list, '🏷️ TÍTULOS DE PERFIL');
  for (const t of meta.TITLES) {
    const owned = store.titles.includes(t.id);
    row('🏷️', t.name, 'Sale bajo tu nombre en el perfil', t.gems, !owned ? 'buy' : store.title === t.id ? 'on' : 'USAR',
      () => { if (!owned) buy(t.gems, () => { store.titles.push(t.id); store.title = t.id; save(); }); else { store.title = store.title === t.id ? undefined : t.id; save(); renderGarage(); } });
  }
  bigHead(list, '🎆 EFECTOS DE META');
  for (const f of meta.FINFX) {
    const owned = store.fx.includes(f.id);
    row(FX_ICON[f.id] || '🎆', f.name, f.desc, f.gems, !owned ? 'buy' : store.fxOn === f.id ? 'on' : 'USAR',
      () => { if (!owned) buy(f.gems, () => { store.fx.push(f.id); store.fxOn = f.id; save(); finishFx(f.id); }); else { store.fxOn = store.fxOn === f.id ? undefined : f.id; save(); renderGarage(); if (store.fxOn) finishFx(f.id); } });
  }
}
// muestras animadas de las pinturas (se pintan en el bucle mientras la pestaña EXCLUSIVOS está abierta)
function drawPaintSwatches(t) {
  for (const cv of document.querySelectorAll('canvas.vipsw')) {
    if (cv.dataset.veh) {   // vehículos de diamante: girando despacio
      const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
      x.save(); x.translate(cv.width / 2, cv.height / 2); x.scale(1.55, 1.55); drawVehicle(x, ownVeh(VEH[+cv.dataset.veh]), 0, 0, -Math.PI / 2 + 0.6 + Math.sin(t * 0.8) * 0.5, { tm: t }); x.restore();
      continue;
    }
    if (!cv.dataset.paint) continue;
    const x = cv.getContext('2d'); x.clearRect(0, 0, 64, 44);
    x.save(); x.translate(32, 22); x.scale(1.5, 1.5); drawVehicle(x, { ...myVeh(), paint: cv.dataset.paint }, 0, 0, -Math.PI / 2 + 0.6, { tm: t }); x.restore();
  }
}
// ---------- efecto al cruzar la meta (DOM, sobre la pantalla de resultados) ----------
function finishFx(id) {
  const old = document.getElementById('ffx'); if (old) old.remove();
  const box = document.createElement('div'); box.id = 'ffx'; box.className = 'ffx ' + id;
  const EM = { fuegos: ['🎆', '🎇', '✨'], oro: ['🪙'], estrellas: ['🌟', '⭐', '💫'], corazones: ['💖', '💗', '💘', '💕'], rayos: ['⚡'] };
  const n = id === 'rayos' ? 10 : 36;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i');
    e.style.left = `${Math.random() * 100}%`; e.style.animationDelay = `${Math.random() * (id === 'rayos' ? 1.4 : 0.9)}s`; e.style.animationDuration = `${1.3 + Math.random() * 1.2}s`;
    if (id === 'confeti') { e.style.background = COLORS[i % COLORS.length]; e.style.width = e.style.height = `${6 + Math.random() * 8}px`; e.style.setProperty('--rx', `${Math.random() * 1080 - 540}deg`); }
    else { e.textContent = (EM[id] || ['✨'])[i % (EM[id] || ['✨']).length]; e.style.fontSize = `${18 + Math.random() * 22}px`; }
    box.append(e);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3200);
}
// ---------- misiones, racha y pase de temporada (panel) ----------
let metaTab = 'mis';
$('bMeta').onclick = () => { metaTab = 'mis'; showOnly('pMeta'); renderMeta(); };
$('bMetaBack').onclick = () => openHome();
for (const [id, t] of [['mtMis', 'mis'], ['mtStreak', 'streak'], ['mtPass', 'pass']]) $(id).onclick = () => { metaTab = t; renderMeta(); $('metaBody').scrollTop = 0; };
function renderMeta() {
  wallet();
  for (const [id, t] of [['mtMis', 'mis'], ['mtStreak', 'streak'], ['mtPass', 'pass']]) $(id).classList.toggle('sel', metaTab === t);
  const n = meta.passClaimable(store, day); $('mtPass').textContent = n ? `PASE (${n})` : 'PASE';
  const box = $('metaBody'); box.textContent = '';
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; box.append(d); return d; };
  if (metaTab === 'mis') {
    const s = Math.floor(msToMidnight() / 1000);
    el('offhead', `📋 <b>MISIONES DE HOY</b><br><span class="muted">Se renuevan en ${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')} · las premian al momento</span>`);
    const ms = meta.missionsFor(store, day);
    for (const m of ms) {
      const d = el('misc' + (m.done ? ' done' : ''), `<div class="mist"><b>${m.done ? '✅ ' : ''}${m.name}</b><span class="muted">${m.done ? 'Completada' : `${m.n}/${m.goal}`}</span></div><div class="bar"><i style="width:${(100 * Math.min(1, m.n / m.goal)).toFixed(0)}%"></i></div><div class="misr">${rewardText(m)}</div>`);
    }
    const all = store.mis.all;
    el('misc' + (all ? ' done' : ''), `<div class="mist"><b>${all ? '🏅 ' : ''}Las ${ms.length} misiones</b><span class="muted">${all ? 'Completado' : `${ms.filter((m) => m.done).length}/${ms.length}`}</span></div><div class="misr">${rewardText(meta.MIS_ALL)} &nbsp;· +20 puntos de pase</div>`);
    el('muted center', 'Cada misión suma 10 puntos al pase de temporada.').style.marginTop = '10px';
  } else if (metaTab === 'streak') {
    const st = store.streak || { n: 0, last: '', best: 0 }, alive = meta.streakAlive(store, day), today = st.last === day;
    const n = alive ? st.n : 0, k = n ? ((n - 1) % 7) + 1 : 0;
    el('offhead', `🔥 <b>RACHA: ${n} DÍA${n === 1 ? '' : 'S'}</b><br><span class="muted">${today ? 'Hoy ya has contado. ¡Vuelve mañana para seguirla!' : alive ? 'Termina una carrera hoy para seguir la racha' : 'Termina una carrera hoy para empezar una racha'} · récord: ${st.best || 0}</span>`);
    const g = document.createElement('div'); g.className = 'stgrid';
    for (let i = 1; i <= 7; i++) {
      const r = meta.streakDayReward(i), c = document.createElement('div');
      c.className = 'std' + (i < k || (i === k && today) ? ' got' : '') + (i === (today ? k + 1 : k || 1) && !(today && k === 7) ? ' next' : '');
      c.innerHTML = `<small>Día ${i}</small><b>${r.gold}</b><span class="coin"></span>${r.gems ? '<span class="gcoin"></span>' : ''}<small>+${r.pink} <span class="pcoin" style="width:10px;height:10px"></span></small>`;
      g.append(c);
    }
    box.append(g);
    el('muted center', 'El premio se da con la primera carrera terminada de cada día. El 7.º día vale el doble y da un diamante; después la racha sigue y vuelve a empezar la escalera sin perderse. Si faltas un día, vuelve al día 1.').style.marginTop = '10px';
  } else {
    const p = meta.passFor(store, day), lv = meta.passLevel(p), rest = p.pts - lv * meta.PASS_STEP;
    el('offhead', `🎫 <b>PASE DE TEMPORADA · ${meta.seasonName(p.season).toUpperCase()}</b><br><span class="muted">Nivel ${lv}/${meta.PASS_LEVELS} · ${p.pts} puntos${lv < meta.PASS_LEVELS ? ` · ${rest}/${meta.PASS_STEP} para el siguiente` : ' · ¡completo!'}</span>`);
    const bar = el('bar', `<i style="width:${lv >= meta.PASS_LEVELS ? 100 : (100 * rest / meta.PASS_STEP).toFixed(1)}%"></i>`); bar.style.margin = '6px 0 10px';
    el('muted', 'Puntos por carrera: 10 si ganas al rival y 15 si terminas sin salirte ni una vez (las dos cosas: 25). 10 por misión (+20 las tres), 10 por día de racha. Todo gratis; la temporada cambia cada mes.').style.marginBottom = '8px';
    for (let i = 1; i <= meta.PASS_LEVELS; i++) {
      const d = meta.passRewardDef(i), got = p.claimed.includes(i), can = i <= lv && !got;
      const what = d.leg ? '👑 Vehículo legendario' + (d.gems ? ` + ${d.gems} <span class="gcoin"></span>` : '') : d.car ? '🚗 Vehículo sorpresa' + (d.gold ? ` + ${d.gold} <span class="coin"></span>` : '') : d.trail ? '💨 Estela sorpresa' : rewardText(d);
      const c = el('passl' + (got ? ' got' : can ? ' can' : ''), `<span class="plv">${i}</span><span class="plt">${what}</span>`);
      const b = document.createElement('button'); b.className = can ? 'gbtn' : 'tag'; b.style.cssText = 'width:auto;padding:6px 12px 3px;font-size:14px';
      b.textContent = got ? '✓' : can ? 'RECLAMAR' : '🔒'; b.disabled = !can;
      b.onclick = () => {
        const r = meta.claimPass(store, day, i, store.id); if (!r) return;
        grant(r); chime(); renderMeta();
        if (r.car != null || r.trail) message('🎫', `NIVEL ${i} DEL PASE`, `${r.car != null ? `🚗 <b>${VEH[r.car].name}</b> ya está en tu garaje` : ''}${r.trail ? `💨 Estela <b>${TR_MAP[r.trail].name}</b> ya es tuya` : ''}${rewardText(r) ? '<br>' + rewardText(r) : ''}`);
        else toast(`Nivel ${i}: premio cobrado`);
      };
      c.append(b);
    }
  }
}
function updateGarageAction() {
  const btn = $('gAct'), sb = $('gSpin');
  $('gName').innerHTML = '';
  if (selKind === 'tr') {
    const t = TR_MAP[tSel] || TRAILS[0], owned = store.trOwned.includes(t.id), on = curTrail() === t.id;
    const rb = document.createElement('span'); rb.className = 'rb'; rb.style.background = RARITY[t.rar].col; rb.textContent = RARITY[t.rar].name;
    $('gName').append(t.price >= 0 || owned || t.dia ? `${t.name} · ${t.dia ? 'Exclusiva de diamante' : TR_CATS.find((c) => c.id === t.cat).name} ` : `${t.name} · Solo en la ruleta `, rb);
    const who = document.createElement('div'); who.className = 'muted';
    who.textContent = on ? `Puesta en ${VEH[store.veh].name}` : owned ? `Toca EQUIPAR para ponerla en ${VEH[store.veh].name}` : `Se verá así en ${VEH[store.veh].name}`;
    $('gName').append(who);
    $('gCustB').classList.add('hide'); $('gFav').classList.add('hide'); $('gCust').classList.add('hide');
    btn.disabled = false; btn.classList.toggle('long', !owned && t.price >= 1000);
    if (owned) btn.textContent = on ? 'QUITAR' : 'EQUIPAR';
    else if (t.dia) { btn.innerHTML = `COMPRAR ${t.gems} <span class="gcoin"></span>`; btn.disabled = (store.gems | 0) < t.gems; }
    else if (t.price < 0) { btn.textContent = 'SOLO RULETA'; btn.disabled = true; }
    else { btn.innerHTML = `COMPRAR ${price(t.price)} <span class="pcoin"></span>`; btn.disabled = store.pink < t.price; }
    sb.innerHTML = `RULETA <span class="pcoin"></span> ${SPIN_TR}`;
    return;
  }
  sb.innerHTML = `RULETA <span class="coin"></span> ${SPIN}`;
  const v = VEH[gSel], owned = store.owned.includes(v.id);
  const rb = document.createElement('span'); rb.className = 'rb'; rb.style.background = RARITY[v.rar].col; rb.textContent = RARITY[v.rar].name;
  $('gName').append(v.price >= 0 || owned || v.dia ? `${v.name} · ${v.dia ? 'Exclusivo de diamante' : CATS.find((c) => c.id === v.cat).name} ` : `${v.name} · Solo en la ruleta `, rb);
  btn.disabled = false; btn.classList.toggle('long', !owned && v.price >= 10000);
  $('gCustB').classList.toggle('hide', !owned); $('gFav').classList.toggle('hide', !owned);
  $('gFav').classList.toggle('on', store.fav === v.id); $('gFav').textContent = store.fav === v.id ? '★' : '☆';
  if (owned) { btn.textContent = store.veh === v.id ? 'EN USO' : 'USAR'; btn.disabled = store.veh === v.id; }
  else if (v.dia) { btn.innerHTML = `COMPRAR ${v.gems} <span class="gcoin"></span>`; btn.disabled = (store.gems | 0) < v.gems; }
  else if (v.price < 0) { btn.textContent = 'SOLO RULETA'; btn.disabled = true; }
  else { btn.innerHTML = `COMPRAR ${price(v.price)} <span class="coin"></span>`; btn.disabled = store.coins < v.price; }
}
// pone (o quita, con id vacío) una estela en el vehículo en uso
function setTrail(id, quiet) {
  const n = { ...(store.cust[store.veh] || {}) };
  if (id) n.trail = id; else delete n.trail;
  if (Object.keys(n).length) store.cust[store.veh] = n; else delete store.cust[store.veh];
  save(); renderGarage();
  if (!quiet) toast(id ? `${TR_MAP[id].name} puesta en ${VEH[store.veh].name}` : `${VEH[store.veh].name} vuelve a su estela original`);
}
// personalizar: colores y un extra por vehículo (se guarda en el perfil y en la nube)
// favorito: el vehículo (personalizado) que ven los demás en tu perfil
$('gFav').onclick = () => {
  if (spinning || !store.owned.includes(gSel)) return;
  store.fav = store.fav === gSel ? undefined : gSel; save(); renderGarage();
  toast(store.fav === gSel ? `★ ${VEH[gSel].name} es tu favorito: lo verán en tu perfil` : 'Favorito quitado');
};
$('gCustB').onclick = () => { if (spinning || !store.owned.includes(gSel)) return; renderCust(); $('gCust').classList.remove('hide'); };
$('gCustOk').onclick = () => { $('gCust').classList.add('hide'); renderGarage(); };
$('gCustReset').onclick = () => { delete store.cust[gSel]; save(); renderCust(); };
function renderCust() {
  const v = VEH[gSel], c = store.cust[gSel] || {}, box = $('gCustBody'), top = $('gCust').scrollTop; box.textContent = '';
  $('gCustName').textContent = v.name;
  const set = (k, val) => { const n = { ...(store.cust[gSel] || {}) }; if (val === undefined) delete n[k]; else n[k] = val; store.cust[gSel] = n; save(); renderCust(); };
  const head = (t) => { const h = document.createElement('div'); h.className = 'avh'; h.textContent = t; box.append(h); };
  const swatches = (k, t, def, list) => {
    head(t); const row = document.createElement('div'); row.className = 'sw';
    for (const col of [def, ...list.filter((q) => q !== def)]) {
      const b = document.createElement('button'); b.style.background = col;
      if ((c[k] || def) === col) b.className = 'sel';
      b.onclick = () => set(k, col === def ? undefined : col); row.append(b);
    }
    box.append(row);
  };
  const chips = (t, items, isSel, onTap) => {
    head(t); const row = document.createElement('div'); row.className = 'xt';
    items.forEach(([val, name]) => { const b = document.createElement('button'); b.className = 'chip' + (isSel(val) ? ' sel' : ''); b.textContent = name; b.onclick = () => onTap(val); row.append(b); });
    box.append(row);
  };
  swatches('c1', 'Color principal', v.c1, CUST_COLORS);
  swatches('c2', 'Color secundario', v.c2, CUST_COLORS);
  swatches('c3', 'Detalles', v.c3, CUST_COLORS);
  swatches('tire', 'Ruedas', CUST_TIRES[0], CUST_TIRES);
  swatches('glass', 'Cristales', CUST_GLASS[0], CUST_GLASS);
  // extras: varios a la vez (antes uno solo, guardado como número)
  const xs = Array.isArray(c.x) ? c.x : c.x ? [c.x | 0] : [];
  chips(`Extras (${xs.length} puestos · toca para poner o quitar)`, CUST_EXTRAS.map((n, i) => [i, n]).slice(1), (i) => xs.includes(i),
    (i) => { const n = xs.includes(i) ? xs.filter((q) => q !== i) : [...xs, i]; set('x', n.length ? n : undefined); });
  if (xs.includes(3)) swatches('neon', 'Color del neón', c.c2 || v.c2, CUST_COLORS);
  // pintura animada (se compran con diamantes en EXCLUSIVOS)
  chips(store.paints.length ? 'Pintura animada' : 'Pintura animada (cómpralas en EXCLUSIVOS)',
    [['', 'Normal'], ...store.paints.filter((id) => PAINT_MAP[id]).map((id) => [id, PAINT_MAP[id].name])],
    (p) => (c.paint || '') === p, (p) => set('paint', p || undefined));
  // estela: la original del vehículo o una de las compradas en la tienda (pestaña ESTELAS)
  chips(store.trOwned.length ? 'Estela (compra más en ESTELAS)' : 'Estela (cómpralas en la pestaña ESTELAS)',
    [['', 'Original'], ...store.trOwned.filter((id) => TR_MAP[id]).map((id) => [id, TR_MAP[id].name])],
    (t) => (c.trail || '') === t, (t) => set('trail', t || undefined));
  $('gCust').scrollTop = top;
}
$('gAct').onclick = () => {
  if (spinning) return;
  if (selKind === 'tr') {
    const t = TR_MAP[tSel]; if (!t) return;
    if (store.trOwned.includes(t.id)) { setTrail(curTrail() === t.id ? undefined : t.id); return; }
    if (t.dia) { buyDiaTrail(t); return; }
    if (t.price > 0 && store.pink >= t.price) {
      addPink(-t.price); store.trOwned.push(t.id); setTrail(t.id, true); chime();
      toast(`¡${t.name} es tuya! Puesta en ${VEH[store.veh].name}`);
    }
    return;
  }
  const v = VEH[gSel];
  if (store.owned.includes(v.id)) { store.veh = v.id; save(); renderGarage(); toast(`${v.name} listo para correr`); return; }
  if (v.dia) { buyDiaCar(v); return; }
  if (v.price > 0 && store.coins >= v.price) {
    addCoins(-v.price); store.owned.push(v.id); store.veh = v.id; save(); chime(); renderGarage(); toast(`¡${v.name} es tuyo!`);
    missionEv('spend', v.price);
  }
};
// Ruletas (vehículos con oro, estelas con rosas): sale cualquier cosa que no tengas.
// Primero se elige la rareza con estas probabilidades (entre las que te queden por conseguir,
// repartiendo lo que sobre) y luego una al azar de esa rareza. Legendario: siempre 1 %.
const TIER_P = { comun: 45, especial: 25, super: 15, epico: 9, mitico: 5, legend: 1 };
let spinPend = [];   // misiones avanzadas durante una ruleta: se avisan al acabar la animación
function spinMissions() { const l = spinPend; spinPend = []; for (const r of l) applyMissions(r, null); }
function tierProbs(pool) {
  const left = RAR_ORDER.filter((r) => pool.some((v) => v.rar === r)), P = {};
  const others = left.filter((r) => r !== 'legend'), sum = others.reduce((a, r) => a + TIER_P[r], 0);
  const legP = left.includes('legend') ? (others.length ? 1 : 100) : 0;
  for (const r of others) P[r] = (TIER_P[r] / sum) * (100 - legP);
  if (legP) P.legend = legP;
  return P;   // % por rareza
}
const spinPct = (pool, v) => tierProbs(pool)[v.rar] / pool.filter((q) => q.rar === v.rar).length;
function pickW(pool) {
  const P = tierProbs(pool); let r = Math.random() * 100, tier = null;
  for (const t of RAR_ORDER) if (P[t] && (r -= P[t]) <= 0) { tier = t; break; }
  const c = pool.filter((v) => v.rar === (tier || Object.keys(P).pop()));
  return c[Math.floor(Math.random() * c.length)];
}
$('gSpin').onclick = () => {
  if (spinning) return;
  const isTr = selKind === 'tr';
  const pool = isTr ? TRAILS.filter((t) => !t.dia && !store.trOwned.includes(t.id)) : VEH.filter((v) => !v.dia && !store.owned.includes(v.id));
  if (!pool.length) { toast(isTr ? '¡Ya tienes todas las estelas!' : '¡Ya tienes todos los vehículos!'); return; }
  const cost = isTr ? SPIN_TR : SPIN;
  if ((isTr ? store.pink : store.coins) < cost) { toast(isTr ? `Necesitas ${price(cost)} monedas rosas para la ruleta de estelas` : `Necesitas ${price(cost)} monedas para la ruleta`); return; }
  audioInit();
  if (isTr) addPink(-cost); else { addCoins(-cost); spinPend.push(meta.missionEvent(store, day, 'spend', cost)); }
  spinPend.push(meta.missionEvent(store, day, 'spin'));   // las misiones se avisan al terminar la animación (finish)
  spinning = true; wallet();
  const P = tierProbs(pool);
  const win = pickW(pool), pct = spinPct(pool, win);
  // el premio se guarda ya, por si se cierra la página a media animación
  if (isTr) { store.trOwned.push(win.id); store.cust[store.veh] = { ...(store.cust[store.veh] || {}), trail: win.id }; }
  else { store.owned.push(win.id); store.veh = win.id; }
  save();
  $('spinTitle').textContent = isTr ? 'RULETA DE ESTELAS' : 'RULETA';
  // probabilidades por rareza
  const odds = $('spinOdds'); odds.innerHTML = '';
  for (const r of RAR_ORDER) {
    if (!P[r]) continue;
    const e = document.createElement('b'); e.style.background = RARITY[r].col; e.textContent = `${RARITY[r].name} ${P[r] < 2 ? +P[r].toFixed(1) : Math.round(P[r])} %`; odds.append(e);
  }
  // tira de cartas: relleno al azar con los mismos pesos y el premio en la posición WIN
  const N = 44, WIN = 38, cards = [];
  for (let i = 0; i < N; i++) cards.push(i === WIN ? win : pickW(pool));
  const box = $('spinBox'), cv = $('reelC'), cx = cv.getContext('2d');
  box.classList.remove('hide');
  const CW = 112, DUR = 5200, jit = (Math.random() - 0.5) * CW * 0.7;
  let t0 = 0, lastIdx = -1, done = false, doneAt = 0;
  const ease = (u) => 1 - Math.pow(1 - u, 4);
  function draw(now) {
    if (!t0) t0 = now;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h);
    const u = Math.min(1, (now - t0) / DUR);
    const off = ease(u) * (WIN * CW + jit);          // desplazamiento de la tira (px)
    const center = w / 2, base = center - CW / 2 - off; // x de la carta 0
    const idx = Math.floor((off + CW / 2) / CW);       // carta bajo la aguja
    if (idx !== lastIdx && !done) { lastIdx = idx; beep(420 + (idx % 6) * 40, 0.035, 0.05); }
    const tm = now / 1000;
    for (let i = 0; i < N; i++) {
      const x = base + i * CW;
      if (x > w || x + CW < 0) continue;
      const v = cards[i], col = RARITY[v.rar].col, hit = done && i === WIN;
      cx.fillStyle = 'rgba(255,255,255,.06)'; cx.strokeStyle = col; cx.lineWidth = hit ? 5 : 3;
      cx.beginPath(); if (cx.roundRect) cx.roundRect(x + 5, 10, CW - 10, h - 20, 12); else cx.rect(x + 5, 10, CW - 10, h - 20); cx.fill(); cx.stroke();
      cx.globalAlpha = 0.35; cx.fillStyle = col; cx.fillRect(x + 7, h - 34, CW - 14, 22); cx.globalAlpha = 1;
      if (isTr) {
        const sc = hit ? 1 + Math.sin(tm * 8) * 0.06 : 0.92;
        cx.drawImage(trailThumbSrc(v), x + CW / 2 - 60 * sc, h / 2 - 12 - 39 * sc, 120 * sc, 78 * sc);
      } else {
        cx.save(); cx.translate(x + CW / 2, h / 2 - 12); const sc = hit ? 2.3 + Math.sin(tm * 8) * 0.12 : 2.1; cx.scale(sc, sc);
        drawVehicle(cx, v, 0, 0, 0, { tm });
        cx.restore();
      }
      cx.fillStyle = '#fff'; cx.font = '12px system-ui, sans-serif'; cx.textAlign = 'center';
      cx.fillText(v.name.length > 14 ? v.name.slice(0, 13) + '…' : v.name, x + CW / 2, h - 18);
    }
    // sombreado en los bordes
    const g1 = cx.createLinearGradient(0, 0, w, 0);
    g1.addColorStop(0, 'rgba(13,27,51,.9)'); g1.addColorStop(0.22, 'rgba(13,27,51,0)'); g1.addColorStop(0.78, 'rgba(13,27,51,0)'); g1.addColorStop(1, 'rgba(13,27,51,.9)');
    cx.fillStyle = g1; cx.fillRect(0, 0, w, h);
    if (u >= 1 && !done) { done = true; doneAt = now; chime(); }
    if (done && now - doneAt > 1300) { finish(); return; }
    requestAnimationFrame(draw);
  }
  function finish() {
    box.classList.add('hide');
    spinning = false;
    const pc = pct < 1 ? pct.toFixed(2) : pct.toFixed(1);
    spinMissions();
    if (isTr) {
      tSel = win.id; selKind = 'tr'; renderGarage();
      message('🎉', '¡NUEVA ESTELA!', `<b>${win.name}</b><br><span class="muted">${TR_CATS.find((c) => c.id === win.cat).name} · ${RARITY[win.rar].name} · probabilidad ${pc} %<br>Puesta en ${VEH[store.veh].name}</span>`);
    } else {
      gSel = win.id; selKind = 'car'; renderGarage();
      message('🎉', '¡NUEVO VEHÍCULO!', `<b>${win.name}</b><br><span class="muted">${CATS.find((c) => c.id === win.cat).name} · ${RARITY[win.rar].name} · probabilidad ${pc} %</span>`);
    }
  }
  // las miniaturas de estelas se preparan antes de girar (así la animación no da tirones)
  if (isTr) for (const c of new Set(cards)) trailThumbSrc(c);
  requestAnimationFrame(draw);
};
// vista previa animada en la tienda: el vehículo elegido (o el tuyo con la estela elegida) con su estela de verdad
const pv = $('gPrev'), pctx = pv.getContext('2d');
let pvLast = 0, pvKey = '';
function drawPreview(t) {
  if (gTab === 'offer' || gTab === 'vip') return;
  const w = pv.clientWidth, h = pv.clientHeight;
  if (pv.width !== Math.round(w * dpr)) { pv.width = Math.round(w * dpr); pv.height = Math.round(h * dpr); }
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0); pctx.clearRect(0, 0, w, h);
  const veh = selKind === 'tr' ? trailVeh(tSel) : ownVeh(VEH[gSel]);
  const k = `${selKind}:${selKind === 'tr' ? tSel : gSel}:${veh.trail}:${store.veh}`;
  if (k !== pvKey) { pvKey = k; trails.delete('~pv'); }
  const dt = Math.min(0.05, Math.max(0.001, t - pvLast)); pvLast = t;
  const V = 230, X = t * V, Y = Math.sin(t * 1.7) * 12, ang = Math.atan2(Math.cos(t * 1.7) * 12 * 1.7, V);
  updateTrail('~pv', veh, { x: X, y: Y, ang }, V, 0.06 + 0.06 * Math.sin(t * 2.3), Math.sin(t * 0.9) > -0.5, t, dt);
  pctx.save(); pctx.translate(w * 0.66, h / 2); pctx.scale(1.7, 1.7); pctx.translate(-X, -Y);
  drawTrail('~pv', veh, t, pctx);
  drawVehicle(pctx, veh, X, Y, ang, { tm: t });
  pctx.restore();
}

// ---------- duelos 1 contra 1 (2026-12-05) ----------
// Mapas exclusivos (semilla del servidor, 2 vueltas largas), una sola carrera, con o sin apuesta de oro.
// El creador corre primero y deja su tiempo y fantasma; quien acepta corre contra ese fantasma y se decide.
// Las monedas las mueve el cliente: la apuesta se paga al crear o aceptar y el ganador cobra el doble.
const DUEL_BETS = [0, 100, 300, 1000];
// el piloto automático (?auto) solo puede correr duelos en local (pruebas): en la web no publica tiempos
const DUEL_AUTO_OK = !AUTO || ['127.0.0.1', 'localhost'].includes(location.hostname);
// duelo en curso en este dispositivo (store.duelLive, no viaja a la nube): si la app se cierra a medias,
// al volver se anula en el servidor y se devuelve la apuesta
function setDuelLive(d) { store.duelLive = d ? { id: d.id, bet: d.bet, role: d.role } : null; save(); }
async function duelRecover() {
  const d = store.duelLive;
  if (!d || duel || !net.online) return;
  let r; try { r = await (d.role === 'a' ? net.duelCancel(me(), d.id) : net.duelRelease(me(), d.id)); } catch { return; }   // sin red: se reintenta la próxima vez
  setDuelLive(null);
  if (r && r.ok && d.bet) { addCoins(d.bet); message('⚔️', 'DUELO SIN TERMINAR', `Cerraste el juego en mitad de un duelo: queda anulado.<br>Te devolvemos la apuesta: ${rewardText({ gold: d.bet })}`); }
}
let duel = null;        // duelo en pista: {id, seed, bet, role: 'a' | 'b', a: {name, time, ghost, car, avatar}}
let duelBet = 100, duelTab = 'open', duelData = null;
$('bDuelBack').onclick = () => openHome();
for (const [id, t] of [['dtOpen', 'open'], ['dtMine', 'mine'], ['dtNew', 'new']]) $(id).onclick = () => { duelTab = t; renderDuels(); };
async function openDuels() {
  duelTab = duelData && duelData.open.length ? 'open' : 'new';
  showOnly('pDuel'); renderDuels();
  await loadDuels();
}
async function loadDuels() {
  if (!net.online || !store.name) { duelData = null; renderDuels(); return; }
  try {
    const r = await net.duelList(me());
    if (r && r.ok) { duelData = r; await duelSettle(r.mine); }
    else duelData = { open: [], mine: [], played: [], err: r && r.error };
  } catch (e) { duelData = { open: [], mine: [], played: [], err: /duel_list|PGRST202/.test(String(e.message)) ? 'nofn' : 'net' }; }
  if (!$('pDuel').classList.contains('hide')) renderDuels();
}
// resultados y caducidades de mis duelos que aún no he visto: se cobran y se marcan como vistos
async function duelSettle(mine) {
  for (const d of mine || []) {
    if (d.seen || (d.status !== 'done' && d.status !== 'expired')) continue;
    try { const a = await net.duelAck(me(), d.id); if (!a || !a.ok) continue; } catch { continue; }
    d.seen = true;
    if (d.status === 'expired') { if (d.bet) { addCoins(d.bet); } message('⌛', 'DUELO CADUCADO', `Nadie aceptó tu duelo en 48 h.${d.bet ? `<br>Te devolvemos la apuesta: ${rewardText({ gold: d.bet })}` : ''}`); continue; }
    if (d.draw) { store.duelS.d++; if (d.bet) addCoins(d.bet); save(); message('🤝', 'EMPATE EN EL DUELO', `${d.rival} ha hecho exactamente tu tiempo (${fmt(d.time / 1000)}).${d.bet ? `<br>Apuesta devuelta: ${rewardText({ gold: d.bet })}` : ''}`); }
    else if (d.won) { store.duelS.w++; grant({ gold: d.bet * 2, pts: PASS_WIN }); chime(); message('⚔️', '¡DUELO GANADO!', `${d.rival} no ha podido con tu ${fmtVs(d.time, d.rivalTime)} (hizo ${fmtVs(d.rivalTime, d.time)}).${d.bet ? `<br>${rewardText({ gold: d.bet * 2 })}` : ''}<br><span class="muted">+${PASS_WIN} puntos de pase</span>`); }
    else { store.duelS.l++; save(); message('💀', 'DUELO PERDIDO', `${d.rival} ha batido tu ${fmtVs(d.time, d.rivalTime)} con ${fmtVs(d.rivalTime, d.time)}.${d.bet ? `<br>Pierdes la apuesta de ${d.bet}` : ''}`); }
  }
}
function renderDuels() {
  wallet();
  for (const [id, t] of [['dtOpen', 'open'], ['dtMine', 'mine'], ['dtNew', 'new']]) $(id).classList.toggle('sel', duelTab === t);
  const n = duelData ? duelData.open.length : 0; $('dtOpen').textContent = n ? `ABIERTOS (${n})` : 'ABIERTOS';
  const box = $('duelBody'); box.textContent = '';
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; box.append(d); return d; };
  const card = (av, name, sub, right) => {
    const c = document.createElement('div'); c.className = 'duelc';
    const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(av | 0); im.alt = ''; c.append(im);
    const t = document.createElement('div'); t.className = 'vipt'; t.innerHTML = `<b>${name}</b><br><span class="muted">${sub}</span>`; c.append(t);
    if (right) c.append(right); box.append(c); return c;
  };
  const btn = (txt, cls, on, dis) => { const b = document.createElement('button'); b.className = cls; b.style.cssText = 'width:auto;padding:8px 12px 5px;font-size:15px;white-space:nowrap'; b.innerHTML = txt; b.disabled = !!dis; b.onclick = on; return b; };
  if (!net.online || !store.name) { el('empty', 'Los duelos necesitan conexión.'); return; }
  if (duelTab === 'new') {
    el('offhead', `⚔️ <b>NUEVO DUELO</b><br><span class="muted">Un circuito nuevo y muy largo (2 vueltas) que nadie ha visto. Corres tú primero; quien acepte correrá contra tu fantasma. Una sola carrera, sin repetir.</span>`);
    el('avh muted', 'Apuesta (oro)').style.marginTop = '10px';
    const row = document.createElement('div'); row.className = 'xt';
    for (const b of DUEL_BETS) { const c = document.createElement('button'); c.className = 'chip' + (duelBet === b ? ' sel' : ''); c.innerHTML = b ? `${b} <span class="coin" style="width:12px;height:12px"></span>` : 'Sin apuesta'; c.onclick = () => { duelBet = b; renderDuels(); }; row.append(c); }
    box.append(row);
    el('muted', 'El ganador se lleva el doble; en empate se devuelve.').style.margin = '4px 0 10px';
    el('avh muted', 'Retar a alguien (opcional: su nombre; si lo dejas vacío, lo verá todo el mundo)');
    const inp = document.createElement('input'); inp.type = 'text'; inp.id = 'duelTarget'; inp.maxLength = 16; inp.placeholder = 'Nombre del rival'; inp.autocomplete = 'off'; inp.value = window.__duelTarget || ''; inp.oninput = () => { window.__duelTarget = inp.value; }; box.append(inp);
    const go = btn('CREAR DUELO Y CORRER', 'gbtn', () => createDuel(duelBet, inp.value.trim()), store.coins < duelBet);
    go.style.cssText = 'width:100%;margin-top:12px;font-size:22px;padding:12px 0 9px';
    box.append(go);
    if (store.coins < duelBet) el('err center', `Te faltan ${duelBet - store.coins} monedas para esa apuesta`);
    return;
  }
  if (!duelData) { el('empty', 'Cargando…'); return; }
  if (duelData.err) { el('empty', duelData.err === 'nofn' ? 'Los duelos aún no están activados en el servidor.' : 'No se pudo conectar. Prueba otra vez.'); return; }
  if (duelTab === 'open') {
    el('offhead', `⚔️ <b>DUELOS ABIERTOS</b><br><span class="muted">Acepta uno y corre contra el fantasma de quien lo creó. Solo una carrera.</span>`);
    if (!duelData.open.length) el('empty', 'No hay duelos abiertos ahora mismo. ¡Crea tú uno!');
    for (const d of duelData.open) {
      const b = btn(d.bet ? `ACEPTAR · ${d.bet} <span class="coin" style="width:12px;height:12px"></span>` : 'ACEPTAR', 'gbtn', () => acceptDuel(d), store.coins < d.bet);
      card(d.avatar, `${d.name}${d.target ? ' · te reta a ti' : ''}`, `${fmt(d.time / 1000)} con ${(VEH[d.car] || VEH[0]).name}${d.bet ? ` · apuesta ${d.bet}` : ' · sin apuesta'}`, b);
    }
    return;
  }
  el('offhead', `⚔️ <b>MIS DUELOS</b><br><span class="muted">Récord: ${store.duelS.w} ganados · ${store.duelS.l} perdidos${store.duelS.d ? ` · ${store.duelS.d} empates` : ''}</span>`);
  if (!duelData.mine.length && !duelData.played.length) el('empty', 'Aún no tienes duelos. Crea uno o acepta uno abierto.');
  if (duelData.mine.length) el('avh muted', 'Creados por ti');
  for (const d of duelData.mine) {
    let sub, right = null;
    if (d.status === 'open') { sub = `Esperando rival${d.target ? ` (${d.target})` : ''} · tu tiempo ${fmt(d.time / 1000)}${d.bet ? ` · apuesta ${d.bet}` : ''}`; right = btn('CANCELAR', 'bbtn', () => cancelDuel(d)); }
    else if (d.status === 'taken') sub = `${d.rival || 'Alguien'} lo está corriendo ahora · tu tiempo ${fmt(d.time / 1000)}`;
    else if (d.status === 'done') sub = d.draw ? `Empate con ${d.rival} · ${fmt(d.time / 1000)}` : d.won ? `✅ Ganado a ${d.rival} · ${fmtVs(d.time, d.rivalTime)} vs ${fmtVs(d.rivalTime, d.time)}${d.bet ? ` · +${d.bet * 2}` : ''}` : `❌ Perdido contra ${d.rival} · ${fmtVs(d.time, d.rivalTime)} vs ${fmtVs(d.rivalTime, d.time)}${d.bet ? ` · −${d.bet}` : ''}`;
    else sub = 'Caducado (48 h sin rival)';
    card(store.avatar, d.status === 'done' ? (d.won ? 'Victoria' : d.draw ? 'Empate' : 'Derrota') : d.status === 'open' ? 'Abierto' : d.status === 'taken' ? 'En juego' : 'Caducado', sub, right);
  }
  if (duelData.played.length) el('avh muted', 'Aceptados por ti').style.marginTop = '10px';
  for (const d of duelData.played) card(d.avatar, `${d.draw ? 'Empate' : d.won ? 'Victoria' : 'Derrota'} contra ${d.name}`, `${fmtVs(d.myTime, d.time)} vs ${fmtVs(d.time, d.myTime)}${d.bet ? ` · ${d.won ? '+' + d.bet * 2 : d.draw ? 'devuelta' : '−' + d.bet}` : ''}`);
}
async function createDuel(bet, target) {
  if (!DUEL_AUTO_OK) { toast('El piloto automático no puede correr duelos'); return; }
  if (store.coins < bet) { toast('No tienes oro suficiente para esa apuesta'); return; }
  toast('Preparando el duelo…');
  let r; try { r = await net.duelOpen(me(), bet, target); } catch { toast('Sin conexión. Prueba otra vez.'); return; }
  if (!r || !r.ok) { toast(r && r.error === 'notarget' ? `No existe ningún piloto «${target}»` : r && r.error === 'self' ? 'No puedes retarte a ti mismo' : r && r.error === 'toomany' ? 'Ya tienes 5 duelos abiertos' : 'No se pudo crear el duelo'); return; }
  if (bet) addCoins(-bet);
  duel = { id: r.id, seed: r.seed, bet, role: 'a', target: r.target }; setDuelLive(duel);
  useTR(getDuelTR(r.seed));
  rival = { ...cpuRival(TR), auto: false };   // referencia: la máquina
  startRace();
}
async function acceptDuel(d) {
  if (!DUEL_AUTO_OK) { toast('El piloto automático no puede correr duelos'); return; }
  if (store.coins < d.bet) { toast('No tienes oro suficiente para esa apuesta'); return; }
  toast('Preparando el duelo…');
  let r; try { r = await net.duelAccept(me(), d.id); } catch { toast('Sin conexión. Prueba otra vez.'); return; }
  if (!r || !r.ok) { toast('Ese duelo ya no está disponible'); loadDuels(); return; }
  if (r.bet) addCoins(-r.bet);
  duel = { id: r.id, seed: r.seed, bet: r.bet, role: 'b', a: { name: r.name, time: r.time, ghost: r.ghost, car: r.car | 0, trail: r.trail, avatar: r.avatar | 0 } }; setDuelLive(duel);
  useTR(getDuelTR(r.seed));
  rival = { name: r.name, time: r.time, ghost: Array.isArray(r.ghost) ? r.ghost : null, car: r.car | 0, trail: r.trail, avatar: r.avatar | 0 };
  startRace();
}
async function cancelDuel(d) {
  try { const r = await net.duelCancel(me(), d.id); if (r && r.ok) { if (r.bet) addCoins(r.bet); toast(r.bet ? `Duelo cancelado · apuesta devuelta (+${r.bet})` : 'Duelo cancelado'); } else toast('Ya no se puede cancelar'); } catch { toast('Sin conexión'); }
  loadDuels();
}
// salir a medias: el creador lo anula y quien aceptó lo libera; la apuesta vuelve
function abandonDuel() {
  const d = duel; duel = null;
  if (!d) return;
  // la apuesta solo vuelve si el servidor anula el duelo; sin red queda en duelLive y se reintenta al volver a abrir
  (d.role === 'a' ? net.duelCancel(me(), d.id) : net.duelRelease(me(), d.id))
    .then((r) => { setDuelLive(null); if (r && r.ok && d.bet) addCoins(d.bet); }).catch(() => {});
  useTR(modeTR());
  toast(d.bet ? 'Duelo anulado · se devuelve la apuesta' : 'Duelo anulado');
}
// al cruzar la meta en un duelo
async function duelAfterRace(ms) {
  const d = duel; duel = null;
  const place = $('rPlace');
  if (!d) return;
  try {
    if (d.role === 'a') {
      const r = await net.duelPost(me(), d.id, ms, ghostRec, store.veh, store.avatar); setDuelLive(null);
      if (r && r.ok && raceTrail) net.setTrail(me(), 'duel:' + d.id, ms, raceTrail).catch(() => {});
      if (r && r.ok) place.textContent = d.target ? `Reto enviado a ${d.target} · ${d.bet ? `apuesta ${d.bet}` : 'sin apuesta'} · te avisaremos del resultado` : `Duelo abierto · ${d.bet ? `apuesta ${d.bet}` : 'sin apuesta'} · en cuanto alguien lo corra verás el resultado`;
      else { if (d.bet) addCoins(d.bet); place.textContent = 'No se pudo registrar el duelo: apuesta devuelta'; }
    } else {
      const r = await net.duelFinish(me(), d.id, ms, ghostRec, store.veh, store.avatar); setDuelLive(null);
      if (!r || !r.ok) { if (d.bet) addCoins(d.bet); place.textContent = 'El duelo ya no era válido: apuesta devuelta'; }
      else if (r.draw) { store.duelS.d++; if (d.bet) addCoins(d.bet); save(); place.textContent = `🤝 Empate con ${d.a.name}: mismo tiempo${d.bet ? ' · apuesta devuelta' : ''}`; }
      else if (r.won) { store.duelS.w++; grant({ gold: d.bet * 2, pts: PASS_WIN }); chime(); place.innerHTML = `⚔️ ¡HAS GANADO EL DUELO a ${d.a.name}! ${d.bet ? rewardText({ gold: d.bet * 2 }) : ''} · +${PASS_WIN} puntos de pase`; }
      else { store.duelS.l++; save(); place.textContent = `💀 Has perdido el duelo: ${d.a.name} hizo ${fmtVs(d.a.time, ms)}${d.bet ? ` · pierdes ${d.bet}` : ''}`; }
    }
  } catch { store.duelLive = { id: d.id, bet: d.bet, role: d.role }; save(); place.textContent = 'Sin conexión: el duelo no cuenta; la apuesta se devolverá al recuperar la conexión'; duelRecover(); }
  useTR(modeTR());
  duelData = null;
}

// ---------- carrera online en salas (2026-12-08, a petición del usuario; sustituye al Reto del día) ----------
// Salas públicas de 2 a 6 pilotos (sin fantasmas ni máquina: si no hay nadie más, no se corre). El servidor
// (supabase/2026-12-08-online.sql) lleva quién está en cada sala, el LISTO, la hora de salida y los tiempos;
// las posiciones en directo van por Realtime (js/rt.js). Cada móvil calcula su propio coche con la física de
// siempre y su tiempo es el de su carrera; la clasificación se ordena por esos tiempos. Los coches de los demás
// se ven semitransparentes y no chocan. Premios al acabar la sala: ON_PRIZE por puesto (el último no cobra),
// como mucho ON_PRIZE_DAY carreras con premio al día. store.onLive (solo local) guarda la sala pendiente de cobrar.
const ON_PRIZE = [{ gold: 120, pink: 40 }, { gold: 60, pink: 20 }, { gold: 30, pink: 10 }];
const ON_PRIZE_DAY = 10, ON_MAX = 6;
let room = null;              // {id, seed, status, players, me, startAt (performance.now), kickAt}
let onPoll = 0, onChan = null, onSendT = 0, onLate = 0, onJoining = false, onCount = 0, onCountAt = 0;
const onRemote = new Map();   // id -> {s, d, v, t, at, ds, dd} posición en directo de cada rival
const ordinal = (n) => n + '.º';
function onCountRefresh() {
  const b = $('mOnline'); b.innerHTML = '🌐 ONLINE' + (onCount ? ` <span class="onN">${onCount}</span>` : '');
  if (!net.online || performance.now() - onCountAt < 20000) return;
  onCountAt = performance.now();
  net.roomCount().then((n) => { onCount = n | 0; b.innerHTML = '🌐 ONLINE' + (onCount ? ` <span class="onN">${onCount}</span>` : ''); }).catch(() => {});
}
async function openOnline() {
  if (!net.online || !store.name) { toast('La carrera online necesita conexión'); return; }
  if (!DUEL_AUTO_OK) { toast('El piloto automático no puede correr online'); return; }
  if (onJoining) return;
  state = 'menu';
  if (TR.kind === 'duel' || TR.kind === 'story') useTR(modeTR());
  if (room) leaveOnline(!(store.onLive && store.onLive.id === room.id && state === 'done'));
  showOnly('pOnline'); renderOnline('Buscando sala…');
  onJoining = true;
  let r = null;
  try {
    r = await net.roomJoin(me(), store.veh, store.avatar);
    if (r && r.error === 'noplayer') { const g = await net.register(me(), store.name, store.avatar); if (g && g.ok) r = await net.roomJoin(me(), store.veh, store.avatar); }
  } catch (e) { r = { ok: false, error: /room_join|PGRST202/.test(String(e.message)) ? 'nofn' : 'net' }; }
  onJoining = false;
  if ($('pOnline').classList.contains('hide')) { if (r && r.ok) net.roomLeave(me(), r.id).catch(() => {}); return; }   // salió mientras buscaba
  if (!r || !r.ok) { renderOnline(r && r.error === 'nofn' ? 'La carrera online aún no está activada en el servidor.' : 'No se pudo conectar. Prueba otra vez.'); return; }
  room = { id: r.id, seed: r.seed };
  roomApply(r, 0);
  onChan = rt.channel('ranura-room-' + r.id, onMsg);
  onChan.send('poke', {});
  // el circuito se prepara mientras se espera (puede tardar 1–2 s en generarse)
  setTimeout(() => { if (room && room.seed === r.seed && state === 'menu') { useTR(getOnlineTR(r.seed)); renderOnline(); } }, 60);
  onTimer();
}
// deja la sala (keep = false: solo deja de mirarla, p. ej. tras llegar a la meta y cobrar)
function leaveOnline(quit) {
  const r = room; room = null;
  clearTimeout(onPoll);
  if (onChan) { onChan.close(); onChan = null; }
  onRemote.clear();
  if (r && quit) { net.roomLeave(me(), r.id).catch(() => {}); if (store.onLive && store.onLive.id === r.id) { store.onLive = null; save(); } }
}
// al salir de la pantalla de resultados: si la sala aún no ha acabado, se sigue mirando en segundo plano para cobrar
function onResultsLeave() {
  const r = room; leaveOnline(false);
  if (r && r.status !== 'done' && store.onLive && store.onLive.id === r.id) bgWatch(r.id);
}
// mira cada 3 s una sala en la que ya llegaste a la meta hasta que acabe, y entonces paga el puesto
function bgWatch(id) {
  setTimeout(async () => {
    if (!store.onLive || store.onLive.id !== id) return;
    if (room && room.id === id) return;   // se está mirando en primer plano
    let r = null; try { r = await net.roomState(me(), id); } catch { bgWatch(id); return; }
    if (!r || !r.ok || !r.me) { if (store.onLive && store.onLive.id === id) { store.onLive = null; save(); } return; }
    if (r.status === 'done') onPay({ id, players: r.players || [] }, true); else bgWatch(id);
  }, 3000);
}
function onMsg(ev, p) {
  if (!room) return;
  if (ev === 'pos' && p.id && p.id !== store.id) {
    const o = onRemote.get(p.id) || {};
    Object.assign(o, { s: +p.s || 0, d: +p.d || 0, v: +p.v || 0, at: performance.now(), fin: !!p.fin, tr: typeof p.tr === 'string' ? p.tr : o.tr });
    if (o.ds == null) { o.ds = o.s; o.dd = o.d; }
    onRemote.set(p.id, o);
  } else if (ev === 'poke') { clearTimeout(onPoll); onTimer(0); }
}
function onTimer(wait) {
  clearTimeout(onPoll);
  if (!room) return;
  const id = room.id;
  onPoll = setTimeout(async () => {
    if (!room || room.id !== id) return;
    const t0 = performance.now();
    let r = null; try { r = await net.roomState(me(), id); } catch {}
    if (!room || room.id !== id) return;
    if (r) roomApply(r, performance.now() - t0);
    if (room) onTimer();
  }, wait ?? (room.status === 'wait' ? 1000 : 2000));
}
function inLobby() { return !$('pOnline').classList.contains('hide') && state === 'menu'; }
function roomApply(r, rtt) {
  if (!room) return;
  if (!r.ok) {   // la sala ya no existe (p. ej. el móvil estuvo dormido en la sala de espera)
    if (inLobby()) { leaveOnline(false); openOnline(); }
    else if (state === 'done') { const id = room.id; leaveOnline(false); if (store.onLive && store.onLive.id === id) { store.onLive = null; save(); } }
    return;
  }
  const now = performance.now();
  Object.assign(room, { status: r.status, players: r.players || [], me: r.me });
  room.startAt = r.start_in != null ? now + r.start_in - rtt / 2 : null;
  room.kickAt = r.kick_in != null ? now + r.kick_in - rtt / 2 : null;
  if (inLobby()) {
    if (!r.me) { leaveOnline(false); toast('La carrera empezó sin ti: había que pulsar ESTOY LISTO'); openOnline(); return; }
    renderOnline();
    if (r.status === 'race') onSchedule();
  }
  if (r.status === 'done') onDone();
  else if (state === 'done' && TR.kind === 'online') renderOnResults();
}
// salida sincronizada: las luces (1,2 s) arrancan para que el «¡YA!» caiga a la hora que dio el servidor
let onStartT = 0;
function onSchedule() {
  clearTimeout(onStartT);
  if (!room || !room.startAt) return;
  const id = room.id;
  onStartT = setTimeout(() => {
    if (!room || room.id !== id || !inLobby()) return;
    if (TR.id !== 'on:' + room.seed) useTR(getOnlineTR(room.seed));
    onLate = Math.max(0, performance.now() - (room.startAt - LIGHT * 2 * 1000)) / 1000;
    store.onLive = { id: room.id, day }; save();
    startRace();
  }, Math.max(0, room.startAt - LIGHT * 2 * 1000 - performance.now()));
}
async function onReadyToggle() {
  if (!room || room.status !== 'wait') return;
  const mine = (room.players || []).find((q) => q.id === store.id), want = !(mine && mine.ready);
  if (mine) mine.ready = want; renderOnline();
  try { const r = await net.roomReady(me(), room.id, want); if (room) { roomApply(r, 0); if (onChan) onChan.send('poke', {}); } } catch { toast('Sin conexión'); }
}
$('bOnBack').onclick = () => { leaveOnline(true); openHome(); };
$('onReady').onclick = () => onReadyToggle();
window.addEventListener('pagehide', () => { if (room && room.status === 'wait') net.roomLeave(me(), room.id, true).catch(() => {}); });
setInterval(() => { if (room && inLobby()) renderOnClock(); }, 250);
function renderOnClock() {
  const el = $('onInfo'); if (!room || !room.players) return;
  const ps = room.players, nr = ps.filter((q) => q.ready).length, mine = ps.find((q) => q.id === store.id);
  if (room.status === 'race' && room.startAt) { const s = Math.max(0, Math.ceil((room.startAt - performance.now()) / 1000)); el.innerHTML = `<b class="onGo">¡SALIDA EN ${s}!</b>`; return; }
  if (ps.length < 2) el.textContent = 'Esperando a más pilotos… hacen falta al menos 2';
  else if (room.kickAt && !(mine && mine.ready)) el.textContent = `Pulsa ESTOY LISTO: en ${Math.max(0, Math.ceil((room.kickAt - performance.now()) / 1000))} s se corre sin ti`;
  else if (room.kickAt && nr < ps.length) el.textContent = `En ${Math.max(0, Math.ceil((room.kickAt - performance.now()) / 1000))} s se corre con los que estén listos (${nr} de ${ps.length})`;
  else el.textContent = `Listos ${nr} de ${ps.length} · la carrera empieza cuando todos lo estén`;
}
function renderOnline(msg) {
  wallet();
  const box = $('onBody'); box.textContent = '';
  $('onName').textContent = room && TR.id === 'on:' + room.seed ? `${TR.w.name} · 2 vueltas` : 'Salas de 2 a 6 pilotos';
  const btn = $('onReady');
  if (msg || !room || !room.players) {
    const d = document.createElement('div'); d.className = 'empty'; d.textContent = msg || 'Buscando sala…'; box.append(d);
    btn.classList.add('hide'); $('onInfo').textContent = ''; return;
  }
  const ps = room.players;
  for (let i = 0; i < ON_MAX; i++) {
    const q = ps[i], c = document.createElement('div'); c.className = 'duelc onSlot' + (q ? '' : ' empty') + (q && q.id === store.id ? ' me' : '');
    if (q) {
      const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(q.id === store.id ? store.avatar : q.avatar | 0); im.alt = ''; c.append(im);
      const t = document.createElement('div'); t.className = 'vipt'; t.innerHTML = `<b></b><br><span class="muted"></span>`;
      t.querySelector('b').textContent = q.name + (q.id === store.id ? ' (tú)' : ''); t.querySelector('span').textContent = (VEH[q.car] || VEH[0]).name; c.append(t);
      const st = document.createElement('span'); st.className = 'onSt' + (q.ready ? ' ok' : ''); st.textContent = q.ready ? '✓ LISTO' : 'esperando'; c.append(st);
    } else { const t = document.createElement('div'); t.className = 'muted'; t.textContent = 'Sitio libre'; c.append(t); }
    box.append(c);
  }
  const pr = document.createElement('div'); pr.className = 'muted onPrize';
  pr.innerHTML = `Premios: 1.º ${rewardText(ON_PRIZE[0])} · 2.º ${rewardText(ON_PRIZE[1])} · 3.º ${rewardText(ON_PRIZE[2])}<br>El último no cobra premio de puesto · ${ON_PRIZE_DAY} carreras con premio al día`;
  box.append(pr);
  const mine = ps.find((q) => q.id === store.id);
  btn.classList.remove('hide');
  btn.disabled = room.status !== 'wait';
  btn.textContent = room.status !== 'wait' ? '¡A CORRER!' : mine && mine.ready ? 'NO ESTOY LISTO' : 'ESTOY LISTO';
  btn.className = mine && mine.ready && room.status === 'wait' ? 'bbtn' : 'gbtn';
  renderOnClock();
}
// en carrera: mandar mi posición (unas 6 veces por segundo) y calcular el puesto en directo
function onSend(now) {
  if (!onChan || !room || TR.kind !== 'online') return;
  if (now - onSendT < 160) return;
  onSendT = now;
  onChan.send('pos', { id: store.id, s: Math.round(car.s * 10) / 10, d: Math.round(car.d * 10) / 10, v: Math.round(car.v), fin: state === 'done', tr: raceTrail || undefined });
}
function onLivePlace() {
  if (!room || !room.players) return null;
  const goal = T.L * laps(); let ahead = 0, n = 1;
  for (const q of room.players) {
    if (q.id === store.id || q.left) continue;
    n++;
    const o = onRemote.get(q.id);
    if (q.fin != null || (o && (o.fin || o.s >= goal)) || (o && o.s > car.s)) ahead++;
  }
  return { place: ahead + 1, n };
}
// coches de los demás para render(): se dibujan donde iban, adelantando un poco con su velocidad
function onEnts(ents, dt) {
  const now = performance.now(), goal = T.L * laps();
  for (const [id, o] of onRemote) {
    const q = room && room.players && room.players.find((x) => x.id === id);
    if (!q || q.left) continue;
    const ext = Math.min(0.5, (now - o.at) / 1000);
    const ts = Math.min(goal, o.s + (o.fin ? 0 : o.v * ext));
    const k = 1 - Math.exp(-dt * 10);
    o.ds += Math.abs(ts - o.ds) > 150 ? ts - o.ds : (ts - o.ds) * k; o.dd += (o.d - o.dd) * k;
    ents.push({ key: 'on' + id, veh: ghostVeh(q.car, o.tr), p: pose(o.ds, o.dd, 0, o.v, 0, 0), v: o.v, drift: 0, on: true, br: onBridge(T, o.ds), alpha: 0.55, label: q.name, ghost: true });
  }
}
// fin de carrera online: los premios de siempre al momento; el del puesto cuando acaba la sala
async function finishOnline() {
  state = 'done';
  const time = finishTime, ms = Math.round(time * 1000);
  const lvBefore = levelInfo(store.xp).lv;
  const coins = AUTO ? 0 : 5, xp = AUTO ? 0 : 25;   // el piloto automático (solo en local) no cobra nada
  if (!AUTO) { store.xp += xp; addCoins(coins); addPink(RACE_PINK); save(); }
  if (!clip('win')) chime();
  const lines = [];
  if (!AUTO) for (const [e, n] of [['race', 1], ['laps', laps()], ['online', 1], ...(car.crashes ? [] : [['clean', 1]])]) applyMissions(meta.missionEvent(store, day, e, n), lines);
  const st = !AUTO && meta.touchStreak(store, day);
  if (st) { grant(st.reward); lines.push(`🔥 Racha: día ${st.n}${st.k === 7 ? ' · ¡semana completa, premio doble!' : ''} · ${rewardText(st.reward)}${st.lost ? `<br><span class="muted">Se perdió la racha anterior de ${st.lost} días</span>` : ''}`); }
  if (!AUTO) passLines(false, !car.crashes, lines);
  $('rExtra').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
  $('rHead').textContent = '🌐 CARRERA ONLINE';
  $('rMedalBox').classList.add('hide');
  $('bAgain').classList.remove('hide'); $('bAgain').textContent = 'OTRA CARRERA'; $('bCont').textContent = 'SALIR';
  $('rTime').textContent = fmt(time);
  const sp = $('rSplits'); sp.textContent = '';
  lapTimes.forEach((l, i) => { const s = document.createElement('span'); s.textContent = `V${i + 1} ${fmt(l)}`; sp.append(s); });
  if (car.crashes) { const s = document.createElement('span'); s.textContent = `${car.crashes} salida${car.crashes > 1 ? 's' : ''}`; sp.append(s); }
  $('rCoins').textContent = '+' + coins; $('rPink').textContent = '+' + (AUTO ? 0 : RACE_PINK); $('rXp').textContent = `+${xp} XP`;
  const li = levelInfo(store.xp);
  $('rLevel').textContent = li.lv > lvBefore ? `¡SUBES A NIVEL ${li.lv}!` : `Nivel ${li.lv} · ${li.rest} / ${li.need} XP`;
  $('rBar').style.width = '0';
  requestAnimationFrame(() => requestAnimationFrame(() => { $('rBar').style.width = (100 * li.rest / li.need).toFixed(1) + '%'; }));
  if (room) room.myMs = ms;
  renderOnResults();
  showOnly('pRes');
  if (store.fxOn && !AUTO) finishFx(store.fxOn);
  offerChest();
  if (onChan) onSend(1e12);
  if (!room) { $('rTag').textContent = 'La sala ya no existe: el puesto no cuenta'; return; }
  const id = room.id;
  try {
    const r = await net.roomFinish(me(), id, ms, car.crashes | 0);
    if (!room || room.id !== id) return;
    if (r && r.ok) roomApply(r, 0);
    else { room.status = 'done'; room.void = true; if (store.onLive && store.onLive.id === id) { store.onLive = null; save(); } renderOnResults(); }
  } catch { toast('Sin conexión: se intentará de nuevo'); }
}
function onStandings(ps) {
  const fin = ps.filter((q) => q.fin != null).sort((a, b) => a.fin - b.fin);
  const run = ps.filter((q) => q.fin == null && !q.left), out = ps.filter((q) => q.fin == null && q.left);
  return { fin, run, out };
}
function renderOnResults() {
  if (!room || !room.players || TR.kind !== 'online' || state !== 'done') return;
  const { fin, run, out } = onStandings(room.players), n = room.players.length;
  const tag = $('rTag'), my = fin.findIndex((q) => q.id === store.id);
  if (room.void) { tag.textContent = 'Llegaste tarde (estuviste fuera de la carrera): el puesto no cuenta'; tag.className = 'tag'; }
  else if (my >= 0) { tag.textContent = room.status === 'done' ? `${my === 0 ? '🥇' : my === 1 ? '🥈' : my === 2 ? '🥉' : ''} ${ordinal(my + 1)} de ${n}` : `Vas ${ordinal(my + 1)} de ${n} · esperando a los demás…`; tag.className = my === 0 ? 'tag ok' : 'tag'; }
  else { tag.textContent = 'Esperando a los demás…'; tag.className = 'tag'; }
  const rows = [...fin.map((q, i) => [ordinal(i + 1), q, fmt(q.fin / 1000)]), ...run.map((q) => ['…', q, 'en carrera']), ...out.map((q) => ['—', q, 'abandonó'])];
  const pl = $('rPlace'); pl.textContent = '';
  const list = document.createElement('div'); list.className = 'onRes';
  for (const [pos, q, t] of rows) {
    const r = document.createElement('div'); r.className = q.id === store.id ? 'me' : '';
    const a = document.createElement('b'); a.textContent = pos;
    const nm = document.createElement('span'); nm.textContent = q.name;
    const tt = document.createElement('i'); tt.textContent = t;
    r.append(a, nm, tt); list.append(r);
  }
  pl.append(list);
}
// la sala ha terminado (la estoy mirando en primer plano)
function onDone() {
  const r = room; if (!r) return;
  onPay(r, !(state === 'done' && TR.kind === 'online'));
  clearTimeout(onPoll); if (onChan) { onChan.close(); onChan = null; }
  if (state === 'done' && TR.kind === 'online') renderOnResults(); else leaveOnline(false);
}
// premio por puesto, una sola vez por sala (store.onLive marca la sala pendiente); bg = fuera de la pantalla de resultados
function onPay(r, bg) {
  if (!store.onLive || store.onLive.id !== r.id || r.void) return;
  store.onLive = null;
  const { fin } = onStandings(r.players), n = r.players.length, my = fin.findIndex((q) => q.id === store.id);
  if (my < 0 || AUTO) { save(); return; }
  if (!store.onDay || store.onDay.day !== day) store.onDay = { day, n: 0 };
  const last = my === n - 1, pz = !last && ON_PRIZE[my] && store.onDay.n < ON_PRIZE_DAY ? ON_PRIZE[my] : null;
  const lines = [];
  if (pz) { store.onDay.n++; grant(my === 0 ? { ...pz, pts: PASS_WIN } : pz); lines.push(`${['🥇', '🥈', '🥉'][my]} Premio por quedar ${ordinal(my + 1)}: ${rewardText(pz)}${my === 0 ? ` · +${PASS_WIN} puntos de pase` : ''}`); }
  else if (!last && ON_PRIZE[my]) lines.push(`Ya has cobrado hoy ${ON_PRIZE_DAY} premios de carrera online`);
  if (my === 0) applyMissions(meta.missionEvent(store, day, 'onlinewin', 1), lines);
  store.onS = store.onS || { r: 0, w: 0 }; store.onS.r++; if (my === 0) store.onS.w++;
  save();
  if (my === 0) chime();
  if (!bg) $('rExtra').insertAdjacentHTML('afterbegin', lines.map((l) => `<div>${l}</div>`).join(''));
  else message(my === 0 ? '🥇' : '🌐', `CARRERA ONLINE · ${ordinal(my + 1)} DE ${n}`, lines.join('<br>') || 'La carrera ha terminado.');
}
// al abrir el juego: una sala que quedó a medias (se cerró la app en la pantalla de resultados)
async function onRecover() {
  const l = store.onLive; if (!l || !net.online || room) return;
  try {
    const r = await net.roomState(me(), l.id);
    if (!r || !r.ok || !r.me) { store.onLive = null; save(); return; }
    const mine = r.players.find((q) => q.id === store.id);
    if (!mine || mine.fin == null) { store.onLive = null; save(); if (r.status !== 'done') net.roomLeave(me(), l.id).catch(() => {}); return; }
    if (r.status === 'done') onPay({ id: l.id, players: r.players || [] }, true); else bgWatch(l.id);
  } catch {}
}

// ---------- arranque ----------
layout();
{ const p = worldAt(T, 0, 0); cam.x = p.x; cam.y = p.y; }
openHome();
syncCloud().then(flushPending).then(checkPin).then(svCompensate).then(settleAll).then(duelRecover).then(onRecover).then(loadDuels);
requestAnimationFrame(frame);
