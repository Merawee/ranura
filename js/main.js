import { buildTrack, worldAt, onBridge, W } from './track.js';
import { STEP, LAPS, newCar, step, makeBot, simulateBot } from './physics.js';
import { buildWorld, Ground, drawBridges, drawGantry, CH } from './world.js';
import { VEH, CATS, FREE, drawVehicle, avatarURL, AV_COLORS, AV_PAT, wheeled } from './vehicles.js';
import * as net from './net.js';
import { MAPS, mapById, LEGACY } from './maps.js';

const $ = (id) => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');

// ---------- datos guardados ----------
const KEY = 'ranura.v2';
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let store = load(KEY) || {};
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
if (!store.id) {
  const old = load('ranura.v1');
  if (old && old.id) Object.assign(store, { id: old.id, secret: old.secret, name: old.name, mute: !!old.mute, races: old.races | 0 });
}
store.id ||= uuid();
store.secret ||= uuid() + uuid();
store.avatar ??= Math.floor(Math.random() * AV_COLORS.length) * AV_PAT;
store.veh ??= 0; store.owned ||= [...FREE]; store.coins ??= 150; store.xp ??= 0; store.races ??= 0; store.mute ??= false;
store.pb ||= {}; store.hist ||= {}; store.meds ||= [0, 0, 0]; store.giftAt ??= 0;
// los circuitos diarios de antes pasan a mapas fijos; el resto se descarta
for (const o of ['pb', 'hist']) for (const k of Object.keys(store[o])) {
  if (mapById(k)) continue;
  const to = LEGACY[k];
  if (to && !store[o][to]) { const v = store[o][k]; if (o === 'hist') { delete v.day; delete v.mode; delete v.final; } store[o][to] = v; }
  delete store[o][k];
}
if (!mapById(store.map)) store.map = store.mode === 'pro' ? 'm2' : 'm1';
delete store.mode; delete store.cups;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
save();
const myVeh = () => VEH[store.veh] || VEH[0];
const me = () => ({ id: store.id, secret: store.secret });

// ---------- mapas ----------
const tracks = {}, shapes = {};
// solo el trazado (para las miniaturas del menú de mapas)
function getShape(id) {
  const m = mapById(id);
  if (!shapes[id]) { const t = buildTrack(m.seed, m.mode, m.from); shapes[id] = { t, w: buildWorld(t) }; }
  return shapes[id];
}
function getT(id) {
  if (!tracks[id]) {
    const { t, w } = getShape(id), bot = simulateBot(t);
    tracks[id] = { id, idx: MAPS.findIndex((m) => m.id === id), t, w, bot, ground: new Ground(t, w), th3: bot.time * 1.05, th2: bot.time * 1.17 };
  }
  return tracks[id];
}
let mapId = store.map;
let TR = getT(mapId), T = TR.t;
const mapLabel = (tr) => `Mapa ${tr.idx + 1} · ${tr.w.name}`;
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
function setTrack(id) {
  if (TR.id !== id) TR.ground.cache.clear();
  mapId = id; store.map = id; save();
  TR = getT(id); T = TR.t;
  TR.ground.setScale(S);
  resetDemo();
  trails.clear(); skids.length = 0;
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
// Sonidos propios: si existe el archivo se usa; si no, el sonido sintetizado de siempre
const CLIPS = { crash: 'sonidos/descarrilar.mp3', win: 'sonidos/meta.mp3' }, clipBuf = {}, clipNow = {};
function loadClips() {
  for (const [k, url] of Object.entries(CLIPS)) {
    fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => b && new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
      .then((buf) => { if (buf) clipBuf[k] = buf; }).catch(() => {});
  }
}
function clip(k, vol = 1) {
  if (!ac || store.mute || !clipBuf[k]) return false;
  try { clipNow[k]?.stop(); } catch {}
  const s = ac.createBufferSource(), g = ac.createGain();
  g.gain.value = vol; s.buffer = clipBuf[k]; s.connect(g); g.connect(ac.destination); s.start();
  clipNow[k] = s;
  return true;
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
const pointers = new Set(); let keyDown = false;
const AUTO = new URLSearchParams(location.search).has('auto'); let autoBot = null;   // depuración
const isThrottle = () => pointers.size > 0 || keyDown;
const pb = () => store.pb[TR.id] || null;
function resetDemo() { demo = newCar(); demoPrev = { ...demo }; demoBot = makeBot(T, 0.93); }

function showOnly(...ids) {
  for (const id of ['home', 'hud', 'pReg', 'pRes', 'pGarage', 'pProfile', 'pBoard', 'pSet', 'pRival', 'pMsg', 'pMaps']) $(id).classList.toggle('hide', !ids.includes(id));
}

function startRace() {
  audioInit();
  showOnly('hud');
  car = newCar(); prevCar = { ...car };
  ticks = 0; countT = 0; lapTimes = []; ghostRec = []; finishTime = 0; acc = 0; lights = 0;
  trails.clear(); skids.length = 0;
  state = 'count';
  $('hLap').textContent = `VUELTA 1/${LAPS}`; $('hTime').textContent = '00.00'; $('hDelta').textContent = '';
  const h = $('hint'); h.classList.toggle('hide', store.races >= 3); h.style.opacity = 1;
  if (!rival) pickDefaultRival();
  autoBot = AUTO ? makeBot(T, 0.985) : null;
  showRivalPill();
  const p = worldAt(T, 0, 0); cam.x = p.x; cam.y = p.y;
}
function exitToMenu() { state = 'menu'; banner(''); openHome(); }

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
  if (ticks % 8 === 0) ghostRec.push([Math.round(car.s * 10) / 10, Math.round(car.d)]);
  prevCar = { ...car };
  const lapBefore = Math.floor(car.s / T.L);
  const r = step(T, car, throttle);
  ticks++;
  if (ticks === 240) lights = 0;
  if (r === 'crash') { car.bridge = onBridge(T, car.s); if (!clip('crash')) noise(); buzz(60); banner('¡FUERA!', 800); }
  const lap = Math.floor(car.s / T.L);
  if (lap > lapBefore) {
    const f = (lap * T.L - prevCar.s) / Math.max(1e-6, car.s - prevCar.s);
    const tCross = (ticks - 1 + f) * STEP;
    lapTimes.push(tCross - lapTimes.reduce((a, b) => a + b, 0));
    if (lap >= LAPS) { finishTime = tCross; finish(); return; }
    beep(660, 0.1); banner('¡ÚLTIMA VUELTA!', 1200);
  }
  if (ticks > 240 * 240) { exitToMenu(); toast('Carrera demasiado larga'); }
}

// ---------- progreso ----------
function levelInfo(xp) {
  let lv = 1, need = 100, rest = xp;
  while (rest >= need) { rest -= need; lv++; need = 100 + (lv - 1) * 60; }
  return { lv, rest, need };
}
function addCoins(n) { store.coins = Math.max(0, store.coins + n); save(); $('coins').textContent = store.coins; }

// ---------- fin de carrera ----------
async function finish() {
  state = 'done';
  ghostRec.push([Math.round(T.L * LAPS * 10) / 10, Math.round(car.d)]);
  const time = finishTime, ms = Math.round(time * 1000);
  const old = pb(), improved = !old || ms < old.ms;
  store.races++;
  if (improved) store.pb[TR.id] = { ms, ghost: ghostRec };
  const medal = medalFor(TR, time);
  const h = store.hist[TR.id] ||= { ms, medal: 0 };
  let coins = 5, xp = 20 + medal * 10;
  if (medal > h.medal) {
    for (let m = h.medal + 1; m <= medal; m++) { coins += [0, 10, 25, 50][m]; store.meds[m - 1]++; }
    h.medal = medal;
  }
  if (improved && old) coins += 5;
  h.ms = Math.min(h.ms, ms);
  const lvBefore = levelInfo(store.xp).lv;
  store.xp += xp; addCoins(coins);
  save();
  if (!clip('win')) improved ? chime() : beep(520, 0.25, 0.12, 'triangle');

  $('rTime').textContent = fmt(time);
  const tag = $('rTag');
  if (improved && old) { tag.textContent = 'NUEVO RÉCORD PERSONAL'; tag.className = 'tag ok'; }
  else if (improved) { tag.textContent = 'PRIMER TIEMPO EN ESTE MAPA'; tag.className = 'tag ok'; }
  else { tag.textContent = `Tu récord: ${fmt(old.ms / 1000)} (+${(time - old.ms / 1000).toFixed(2)})`; tag.className = 'tag'; }
  const sp = $('rSplits'); sp.textContent = '';
  lapTimes.forEach((l, i) => { const s = document.createElement('span'); s.textContent = `V${i + 1} ${fmt(l)}`; sp.append(s); });
  if (car.crashes) { const s = document.createElement('span'); s.textContent = `${car.crashes} salida${car.crashes > 1 ? 's' : ''}`; sp.append(s); }
  $('rMedal').className = 'mico m' + medal; $('rMedal').textContent = '★';
  $('rMedalName').textContent = 'Medalla ' + MEDAL[medal];
  $('rNext').textContent = medal === 3 ? '¡La mejor medalla!' : `${MEDAL[medal + 1]}: baja de ${fmt(medal === 2 ? TR.th3 : TR.th2)}`;
  $('rCoins').textContent = '+' + coins; $('rXp').textContent = `+${xp} XP`;
  const li = levelInfo(store.xp);
  $('rLevel').textContent = li.lv > lvBefore ? `¡SUBES A NIVEL ${li.lv}!` : `Nivel ${li.lv} · ${li.rest} / ${li.need} XP`;
  $('rBar').style.width = '0';
  requestAnimationFrame(() => requestAnimationFrame(() => { $('rBar').style.width = (100 * li.rest / li.need).toFixed(1) + '%'; }));
  if (rival && !rival.cpu && !rival.me) $('rPlace').textContent = time < rival.time / 1000 ? `Has batido a ${rival.name}` : `${rival.name} sigue delante (${fmt(rival.time / 1000)})`;
  else $('rPlace').textContent = '';
  showOnly('pRes');

  if (!net.online || AUTO) return;               // el piloto automático nunca puntúa
  try {
    const r = improved ? await submitScore(ms) : await net.rank(me(), TR.id);
    if (r && r.rank) { $('rPlace').textContent = `Puesto ${r.rank} de ${r.total}` + ($('rPlace').textContent ? ' · ' + $('rPlace').textContent : ''); h.rank = r.rank; h.total = r.total; save(); }
    board.delete(TR.id);
  } catch { store.pending = true; save(); }
}
async function submitScore(ms) {
  const p = pb();
  let r = await net.submit(me(), TR.id, ms, store.veh, store.avatar, p ? p.ghost : ghostRec);
  if (r && r.error === 'noplayer') {
    const g = await net.register(me(), store.name, store.avatar);
    if (g && g.ok) r = await net.submit(me(), TR.id, ms, store.veh, store.avatar, p ? p.ghost : ghostRec);
  }
  return r;
}
async function flushPending() {
  if (!net.online || !store.pending || !store.name) return;
  try {
    for (const { id } of MAPS) {
      const p = store.pb[id];
      if (!p) continue;
      let r = await net.submit(me(), id, p.ms, store.veh, store.avatar, p.ghost);
      if (r && r.error === 'noplayer') { await net.register(me(), store.name, store.avatar); await net.submit(me(), id, p.ms, store.veh, store.avatar, p.ghost); }
    }
    store.pending = false; save();
  } catch {}
}
// Puesto actual en cada mapa con tiempo (para el perfil)
async function refreshRanks() {
  if (!net.online) return;
  for (const { id } of MAPS) {
    if (!store.pb[id]) continue;
    try { const r = await net.rank(me(), id); const h = store.hist[id]; if (h && r && r.rank) { h.rank = r.rank; h.total = r.total; } } catch { break; }
  }
  save();
}

function fmt(t) {
  if (t >= 60) { const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`; }
  return t.toFixed(2).padStart(5, '0');
}

// ---------- fantasmas ----------
function ghostAt(g, t) {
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
function cpuRival(tr) { return { name: 'Rayo (CPU)', time: Math.round(tr.bot.time * 1000), ghost: tr.bot.ghost, car: 7, avatar: 7 * AV_PAT + 4, cpu: true }; }
function pickDefaultRival() {
  const rows = board.get(TR.id) || [];
  const lead = rows.find((r) => r.player_id !== store.id);
  if (lead && lead.ghost) rival = { name: lead.name, time: lead.time_ms, ghost: lead.ghost, car: lead.car, avatar: lead.avatar };
  else rival = cpuRival(TR);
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
  $('hrAv').src = avatarURL(rival.avatar); $('hrName').textContent = rival.name; $('hrTime').textContent = fmt(rival.time / 1000);
}

// ---------- estelas, humo y marcas ----------
const trails = new Map(), skids = [];
function trailFor(key) { let t = trails.get(key); if (!t) trails.set(key, (t = { pts: [], parts: [], acc: 0 })); return t; }
const COLORS = ['#ff5d8f', '#ffd60a', '#4cc9f0', '#7dff9a', '#c77dff'];
function updateTrail(key, veh, p, v, drift, on, now, dt, ghost = false) {
  const tr = trailFor(key), type = veh.trail;
  const back = (veh.shape === 'boat' ? 12 : 10), bx = p.x - Math.cos(p.ang) * back, by = p.y - Math.sin(p.ang) * back;
  if (['wake', 'contrail', 'rainbow', 'bubbles'].includes(type) && v > 20) tr.pts.push({ x: bx, y: by, t: now });
  const life = type === 'contrail' ? 0.9 : type === 'rainbow' ? 0.7 : 0.55;
  while (tr.pts.length && now - tr.pts[0].t > life) tr.pts.shift();
  if (ghost) return;
  let rate = 0;
  if (type === 'flame') rate = on ? 70 : v > 60 ? 18 : 0;
  else if (type === 'spark') rate = v > 30 ? 28 : 0;
  else if (type === 'wake' || type === 'bubbles') rate = v > 30 ? 16 + (type === 'bubbles' ? 14 : 0) : 0;
  else if (type === 'smoke' || type === 'dust') rate = drift > 0.04 ? 50 : on && v < 200 ? 10 : 0;
  tr.acc += rate * dt;
  while (tr.acc >= 1) {
    tr.acc--;
    const j = (Math.random() - 0.5) * 6, nx = -Math.sin(p.ang), ny = Math.cos(p.ang);
    tr.parts.push({ x: bx + nx * j, y: by + ny * j, vx: -Math.cos(p.ang) * 30 + (Math.random() - 0.5) * 30, vy: -Math.sin(p.ang) * 30 + (Math.random() - 0.5) * 30, t: now, c: COLORS[(Math.random() * COLORS.length) | 0] });
  }
  if (tr.parts.length > 200) tr.parts.splice(0, tr.parts.length - 200);
  if (wheeled(veh) && drift > 0.1) {
    for (const side of [-5, 5]) {
      const x = p.x - Math.cos(p.ang) * 7 - Math.sin(p.ang) * side, y = p.y - Math.sin(p.ang) * 7 + Math.cos(p.ang) * side;
      skids.push({ x, y, a: Math.min(0.32, 0.08 + drift * 0.3), k: key + side });
    }
    if (skids.length > 3000) skids.splice(0, 400);
  }
}
function drawTrail(key, veh, now) {
  const tr = trails.get(key); if (!tr) return;
  const type = veh.trail, pts = tr.pts;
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
    const lifeP = type === 'flame' ? 0.28 : type === 'spark' ? 0.6 : type === 'smoke' || type === 'dust' ? 0.7 : 0.6;
    if (age > lifeP) continue;
    keep.push(q);
    const u = age / lifeP, x = q.x + q.vx * age, y = q.y + q.vy * age;
    if (type === 'flame') { ctx.fillStyle = u < 0.35 ? '#fff3a0' : u < 0.65 ? '#ffb02e' : '#ff5a1f'; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(x, y, 4.5 * (1 - u) + 1, 0, 7); ctx.fill(); }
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
    if (q) ents.push({ key: 'watch', veh: VEH[watchG.car] || VEH[0], p: pose(q.s, q.d, q.dd, q.v, 0, 0), v: q.v, drift: 0, on: true, br: onBridge(T, q.s), label: watchG.name });
  } else {
    const t = state === 'race' ? (ticks + alpha) * STEP : state === 'done' ? finishTime : 0;
    const gs = [];
    const mine = pb();
    if (rival) gs.push({ g: rival.ghost, name: rival.name, car: rival.car, key: 'rival' });
    if (mine && !(rival && rival.ghost === mine.ghost)) gs.push({ g: mine.ghost, name: 'Tu récord', car: store.veh, key: 'pb' });
    if (state !== 'done') for (const x of gs) {
      const q = ghostAt(x.g, t) || (t > 0 ? null : { s: 0, d: x.g[0]?.[1] || 0, v: 0, dd: 0 });
      if (!q) continue;
      ents.push({ key: x.key, veh: VEH[x.car] || VEH[0], p: pose(q.s, q.d, q.dd, q.v, 0, 0), v: q.v, drift: 0, on: true, br: onBridge(T, q.s), alpha: 0.45, label: x.name, ghost: true });
    }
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
  ents.sort((a, b) => (a.me ? 1 : 0) - (b.me ? 1 : 0));
  for (const e of ents) if (!e.br) drawEnt(e);
  drawBridges(ctx, T, view);
  for (const e of ents) if (e.br) drawEnt(e);
  drawGantry(ctx, T, state === 'count' || state === 'race' ? lights : 0);
  // etiquetas
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '700 12px "Baloo 2", sans-serif'; ctx.textAlign = 'center';
  for (const e of ents) {
    if (!e.label) continue;
    const x = (e.p.x * S + ox) / dpr, y = (e.p.y * S + oy) / dpr - 22;
    const w = ctx.measureText(e.label).width + 12;
    ctx.fillStyle = 'rgba(10,30,70,.6)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 12, w, 17, 8) : ctx.rect(x - w / 2, y - 12, w, 17); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(e.label, x, y + 1);
  }
}

function hud() {
  if (state === 'watch') { $('hTime').textContent = fmt(Math.max(0, Math.min(watchT, ghostDur(watchG.ghost)))); return; }
  if (state !== 'race' && state !== 'count') return;
  const t = ticks * STEP;
  $('hTime').textContent = fmt(t);
  $('hLap').textContent = `VUELTA ${Math.min(LAPS, Math.floor(car.s / T.L) + 1)}/${LAPS}`;
  const ref = pb()?.ghost || (rival && rival.ghost);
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
  } else if (state === 'menu') {
    acc += dt;
    while (acc >= STEP) { demoPrev = { ...demo }; step(T, demo, demoBot(demo)); if (demo.s > T.L * 40) { demo.s -= T.L * 40; demoPrev.s -= T.L * 40; } acc -= STEP; }
  } else if (state === 'watch') {
    watchT += dt;
    if (watchT > ghostDur(watchG.ghost) + 1.2) { state = 'menu'; openHome(); }
  }
  render(state === 'race' || state === 'menu' ? acc / STEP : 1, dt);
  hud();
  engine(state === 'menu' ? 0 : car.v, throttle, state === 'race' || state === 'count');
  if (!$('pGarage').classList.contains('hide')) drawPreview(now / 1000);
  requestAnimationFrame(frame);
}

// ---------- entrada ----------
const racing = () => state === 'race' || state === 'count';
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
  if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { keyDown = true; audioInit(); e.preventDefault(); if (state === 'menu' && !$('home').classList.contains('hide')) startRace(); }
  else if ((e.key === 'r' || e.key === 'R') && (racing() || state === 'done')) startRace();
  else if (e.key === 'Escape' && (racing() || state === 'watch')) exitToMenu();
  else if (e.key === 'Enter' && state === 'done') startRace();
});
window.addEventListener('keyup', (e) => { if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) keyDown = false; });

// ---------- interfaz ----------
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
let msgBack = null;
function message(icon, title, html, back) {
  $('mIcon').textContent = icon; $('mTitle').textContent = title; $('mText').innerHTML = html;
  $('mIcon').classList.remove('pop'); void $('mIcon').offsetWidth; $('mIcon').classList.add('pop');
  msgBack = back || null;
  $('pMsg').classList.remove('hide');
}
$('mOk').onclick = () => { $('pMsg').classList.add('hide'); if (msgBack) msgBack(); };

function openHome() {
  state = 'menu';
  if (!store.name) { openReg(); return; }
  rival = null;
  showOnly('home');
  refreshHome();
}
function refreshHome() {
  $('tourName').textContent = `Mapa ${TR.idx + 1} de ${MAPS.length} · ${TR.w.th.name}`;
  $('tourClock').textContent = TR.w.name;
  $('coins').textContent = store.coins;
  renderChips($('tabs'), TR.id, (id) => { setTrack(id); refreshHome(); });
  $('meAv').src = avatarURL(store.avatar);
  const p = pb(), h = store.hist[TR.id];
  $('myInfo').textContent = p ? `Tu mejor: ${fmt(p.ms / 1000)} · ${MEDAL[h?.medal || 1]}${h?.rank ? ` · Puesto ${h.rank} de ${h.total}` : ''}` : mapFacts(T);
  updateClock();
  renderBubbles();
  loadBoard(TR.id);
}
const mapFacts = (t) => `${Math.round(t.L / 10) * 10} m por vuelta · ${t.bridges.length ? t.bridges.length + (t.bridges.length > 1 ? ' puentes' : ' puente') : 'sin cruces'}`;
// tira de mapas (inicio y tabla); el nombre sale de la semilla, así que se genera el trazado
function renderChips(box, sel, onPick) {
  box.textContent = '';
  for (const m of MAPS) {
    const b = document.createElement('button'); b.className = 'chip' + (m.id === sel ? ' sel' : '');
    const n = document.createElement('b'); n.textContent = MAPS.indexOf(m) + 1;
    const t = document.createElement('span'); t.textContent = getShape(m.id).w.name;
    b.append(n, t);
    const h = store.hist[m.id];
    if (h && h.medal) { const i = document.createElement('i'); i.textContent = '★'; i.style.color = ['', '#e59a5f', '#c8d1de', '#ffc400'][h.medal]; b.append(i); }
    b.onclick = () => { if (m.id !== sel) onPick(m.id); };
    box.append(b);
    if (m.id === sel) requestAnimationFrame(() => { box.scrollLeft = Math.max(0, b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2); });
  }
}
function updateClock() {
  const g = store.giftAt - Date.now();
  $('giftT').textContent = g <= 0 ? '¡Listo!' : `${Math.floor(g / 3600000)}:${String(Math.floor(g / 60000) % 60).padStart(2, '0')}`;
  $('giftDot').classList.toggle('hide', g > 0);
}
setInterval(() => {
  if (!$('home').classList.contains('hide')) updateClock();
}, 1000);

async function loadBoard(id) {
  if (!net.online) return;
  try {
    const rows = await net.top(id, 50);
    const prev = board.get(id);
    if (prev) for (const r of rows) { const o = prev.find((q) => q.player_id === r.player_id && q.time_ms === r.time_ms); if (o && o.ghost) r.ghost = o.ghost; }
    board.set(id, rows);
    if (id === TR.id && !$('home').classList.contains('hide')) renderBubbles();
    loadLeaderGhost(id);
  } catch {}
}
function renderBubbles() {
  const box = $('bubbles'); box.textContent = '';
  const rows = (board.get(TR.id) || []).map((r) => ({ ...r }));
  const p = pb();
  if (p && !rows.some((r) => r.player_id === store.id)) rows.push({ player_id: store.id, name: store.name, time_ms: p.ms, car: store.veh, avatar: store.avatar, local: true });
  const cpu = cpuRival(TR);
  rows.push({ player_id: 'cpu', name: cpu.name, time_ms: cpu.time, car: cpu.car, avatar: cpu.avatar, cpu: true });
  rows.sort((a, b) => a.time_ms - b.time_ms);
  const ribs = [[TR.th3, 'MAESTRO', 'm3'], [TR.th2, 'PRO', 'm2']];
  let pos = 0, ri = 0;
  const addRib = (r) => { const d = document.createElement('div'); d.className = 'rib ' + r[2]; d.textContent = `${r[1]} ${fmt(r[0])}`; box.append(d); };
  for (const r of rows) {
    while (ri < ribs.length && r.time_ms / 1000 > ribs[ri][0]) addRib(ribs[ri++]);
    if (!r.cpu) pos++;
    const b = document.createElement('button');
    b.className = 'bub' + (r.player_id === store.id ? ' me' : '') + (r.cpu ? ' cpu' : '');
    const ps = document.createElement('span'); ps.className = 'ps' + (!r.cpu && pos <= 3 ? ' p' + pos : ''); ps.textContent = r.cpu ? '·' : pos;
    const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(r.avatar | 0); im.alt = '';
    const tx = document.createElement('span'); tx.className = 'tx';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
    const tm = document.createElement('span'); tm.className = 'tm'; tm.textContent = fmt(r.time_ms / 1000);
    tx.append(nm, tm); b.append(ps, im, tx);
    b.onclick = () => openRival(r);
    box.append(b);
  }
  while (ri < ribs.length) addRib(ribs[ri++]);
  const n = (board.get(TR.id) || []).length;
  if (!n && net.online) { const d = document.createElement('div'); d.className = 'muted'; d.style.cssText = 'font-size:13px;text-shadow:0 1px 3px #000'; d.textContent = 'Nadie ha corrido aún este mapa. ¡Estrénalo!'; box.append(d); }
}

let rvRow = null;
async function rowGhost(r) {
  if (r.cpu) return cpuRival(TR);
  if (r.player_id === store.id) { const p = pb(); return p ? { name: 'Tu récord', time: p.ms, ghost: p.ghost, car: store.veh, avatar: store.avatar, me: true } : null; }
  if (!r.ghost) { const g = await net.ghost(TR.id, r.player_id); if (!g || !Array.isArray(g.ghost)) return null; r.ghost = g.ghost; }
  return { name: r.name, time: r.time_ms, ghost: r.ghost, car: r.car | 0, avatar: r.avatar | 0 };
}
function openRival(r) {
  rvRow = r;
  $('rvAv').src = avatarURL(r.avatar | 0); $('rvName').textContent = r.name;
  $('rvTime').textContent = `${fmt(r.time_ms / 1000)} · ${(VEH[r.car] || VEH[0]).name}`;
  $('pRival').classList.remove('hide');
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

// menú de mapas
$('bMaps').onclick = openMaps;
$('tourBtn').onclick = openMaps;
$('bMapsBack').onclick = () => openHome();
const recs = {};                 // id -> mejor fila de la clasificación (null si no hay)
function openMaps() {
  showOnly('pMaps');
  const g = $('mGrid'); g.textContent = '';
  MAPS.forEach((m, i) => {
    const { t, w } = getShape(m.id), h = store.hist[m.id], p = store.pb[m.id];
    const b = document.createElement('button'); b.className = 'mc' + (m.id === TR.id ? ' sel' : '');
    const c = document.createElement('canvas'); c.width = 240; c.height = 240; drawThumb(c, t, w);
    const n = document.createElement('div'); n.className = 'mn'; n.textContent = `${i + 1}. ${w.name}`;
    const f = document.createElement('div'); f.className = 'ms'; f.textContent = `${w.th.name} · ${mapFacts(t)}`;
    const mine = document.createElement('div'); mine.className = 'mb';
    if (p) { const md = document.createElement('span'); md.className = 'mico m' + (h?.medal || 1); md.textContent = '★'; mine.append(md, `Tu mejor ${fmt(p.ms / 1000)}${h?.rank ? ` · ${h.rank}.º` : ''}`); }
    else mine.append('Sin tiempo aún');
    const rc = document.createElement('div'); rc.className = 'ms';
    const showRec = () => { const r = recs[m.id]; rc.textContent = r === undefined ? (net.online ? 'Récord: …' : '') : r ? `🏆 ${r.name} ${fmt(r.time_ms / 1000)}` : '🏆 Récord libre'; };
    showRec();
    if (recs[m.id] === undefined && net.online) net.top(m.id, 1).then((rows) => { recs[m.id] = rows[0] || null; showRec(); }).catch(() => {});
    b.append(c, n, f, mine, rc);
    b.onclick = () => { setTrack(m.id); openHome(); };
    g.append(b);
  });
}
function drawThumb(c, t, w) {
  const x = c.getContext('2d'), th = w.th, size = c.width;
  const bw = t.box.x1 - t.box.x0, bh = t.box.y1 - t.box.y0, k = (size - 40) / Math.max(bw, bh);
  const ox = size / 2 - (t.box.x0 + bw / 2) * k, oy = size / 2 - (t.box.y0 + bh / 2) * k;
  const at = (i) => t.pts[((i % t.n) + t.n) % t.n];
  const line = (a, b, close) => { x.beginPath(); for (let i = a; i <= b; i++) { const p = at(i); i === a ? x.moveTo(p.x * k + ox, p.y * k + oy) : x.lineTo(p.x * k + ox, p.y * k + oy); } if (close) x.closePath(); };
  const road = (a, b, close) => { line(a, b, close); x.strokeStyle = '#fff'; x.lineWidth = 10; x.stroke(); x.strokeStyle = '#3a3f4b'; x.lineWidth = 7; x.stroke(); };
  x.fillStyle = th.water; x.fillRect(0, 0, size, size);
  x.lineJoin = 'round'; x.lineCap = 'round';
  line(0, t.n - 1, true); x.strokeStyle = th.cliff; x.lineWidth = 34; x.stroke();
  x.strokeStyle = th.land; x.lineWidth = 30; x.stroke();
  road(0, t.n - 1, true);
  // puentes: el tramo de arriba se repinta encima con sombra
  for (const b of t.bridges) {
    line(b.a, b.b); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 14; x.stroke();
    road(b.a, b.b);
  }
  const s0 = t.pts[0]; x.fillStyle = '#ffd23f'; x.strokeStyle = '#0d1b33'; x.lineWidth = 2;
  x.beginPath(); x.arc(s0.x * k + ox, s0.y * k + oy, 7, 0, 7); x.fill(); x.stroke();
}
$('bRace').onclick = () => startRace();
$('hBack').onclick = () => exitToMenu();
$('hRestart').onclick = () => { if (state === 'watch') { watchT = -0.6; trails.clear(); } else startRace(); };
$('bAgain').onclick = () => startRace();
$('bCont').onclick = () => openHome();

// regalo
$('bGift').onclick = () => {
  const g = store.giftAt - Date.now();
  if (g > 0) { toast(`Próximo regalo en ${Math.floor(g / 3600000)} h ${Math.floor(g / 60000) % 60} min`); return; }
  const n = 40 + Math.floor(Math.random() * 17) * 5;
  store.giftAt = Date.now() + 3 * 3600 * 1000; addCoins(n); save(); updateClock();
  chime();
  message('🎁', '¡REGALO!', `<span class="coin"></span> <b>+${n}</b><br><span class="muted">Vuelve en 3 horas a por otro.</span>`);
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
  $('regErr').textContent = '';
  regAv = store.avatar;
  $('bReg').textContent = store.name ? 'GUARDAR' : '¡A CORRER!';
  $('bRegBack').classList.toggle('hide', !store.name);
  renderAvGrid();
  showOnly('pReg');
}
function renderAvGrid() {
  const g = $('avGrid'); g.textContent = '';
  const col = Math.floor(regAv / AV_PAT), pat = regAv % AV_PAT;
  const add = (id, sel) => { const b = document.createElement('button'); if (sel) b.className = 'sel'; const i = document.createElement('img'); i.className = 'av'; i.src = avatarURL(id); i.alt = ''; b.append(i); b.onclick = () => { regAv = id; renderAvGrid(); }; g.append(b); };
  for (let c = 0; c < AV_COLORS.length; c++) add(c * AV_PAT + pat, c === col);
  for (let p = 0; p < AV_PAT; p++) add(col * AV_PAT + p, p === pat);
}
const NAME_RE = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.\-]{3,16}$/;
$('bReg').onclick = async () => {
  audioInit();
  const name = $('name').value.trim().replace(/\s+/g, ' ');
  if (!NAME_RE.test(name)) { $('regErr').textContent = 'De 3 a 16 caracteres: letras, números, espacio, _ . -'; return; }
  const btn = $('bReg'); btn.disabled = true;
  try {
    if (net.online) {
      try {
        const r = await net.register(me(), name, regAv);
        if (!r.ok) { $('regErr').textContent = r.error === 'taken' ? 'Ese nombre ya está cogido. Prueba otro.' : 'Nombre no válido.'; return; }
      } catch { toast('Sin conexión: se registrará cuando vuelva la red'); store.pending = true; }
    }
    store.name = name; store.avatar = regAv; save();
    board.clear();
    openHome();
    flushPending();
  } finally { btn.disabled = false; }
};
$('bRegBack').onclick = () => openHome();
$('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bReg').click(); });

// tabla completa
let boardMode = null;
$('bGlobal').onclick = () => openBoard(mapId);
$('bBoardBack').onclick = () => openHome();
async function openBoard(m) {
  boardMode = m;
  renderChips($('bbTabs'), m, openBoard);
  $('bbName').textContent = getShape(m).w.name;
  showOnly('pBoard');
  const list = $('list'), foot = $('boardFoot');
  list.innerHTML = '<div class="empty">Cargando…</div>'; foot.textContent = '';
  const id = m;
  let rows = [], offline = !net.online;
  if (net.online) { try { rows = await net.top(id, 100); } catch { offline = true; } }
  if (boardMode !== m) return;
  if (offline) {
    const p = store.pb[id];
    rows = p ? [{ player_id: store.id, name: store.name, time_ms: p.ms, car: store.veh, avatar: store.avatar }] : [];
    foot.textContent = 'Sin conexión: solo se ven tus tiempos.';
  }
  list.textContent = '';
  if (!rows.length) list.innerHTML = '<div class="empty">Nadie ha corrido aún este circuito. ¡Estrénalo!</div>';
  rows.forEach((r, i) => {
    const b = document.createElement('button'); b.className = 'lr' + (r.player_id === store.id ? ' me' : '');
    const ps = document.createElement('span'); ps.className = 'ps'; ps.textContent = i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1;
    const im = document.createElement('img'); im.className = 'av'; im.src = avatarURL(r.avatar | 0); im.alt = '';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
    const t = document.createElement('span'); t.className = 't'; t.textContent = fmt(r.time_ms / 1000);
    b.append(ps, im, nm, t);
    b.onclick = () => { if (m !== mapId) setTrack(m); showOnly('home'); refreshHome(); openRival(r); };
    list.append(b);
  });
  if (!offline && rows.length) foot.textContent = `${rows.length >= 100 ? 'Top 100' : rows.length + ' piloto' + (rows.length > 1 ? 's' : '')} · récords de siempre`;
  if (!offline && store.pb[id] && !rows.some((r) => r.player_id === store.id)) net.rank(me(), id).then((r) => { if (r && r.rank && boardMode === m) foot.textContent = `Tu puesto: ${r.rank} de ${r.total}`; }).catch(() => {});
}

// perfil
$('bProfile').onclick = openProfile;
$('bProBack').onclick = () => openHome();
$('bEdit').onclick = () => openReg(true);
function openProfile() {
  $('pAv').src = avatarURL(store.avatar); $('pName').textContent = store.name;
  const li = levelInfo(store.xp);
  $('pLevel').textContent = `Nivel ${li.lv} · ${li.rest} / ${li.need} XP · ${store.xp} XP en total`;
  $('pBar').style.width = (100 * li.rest / li.need).toFixed(1) + '%';
  const cups = () => { for (let i = 0; i < 3; i++) $('cup' + (i + 1)).textContent = MAPS.filter((m) => store.pb[m.id] && store.hist[m.id]?.rank === i + 1).length; };
  for (let i = 0; i < 3; i++) $('med' + (i + 1)).textContent = store.meds[i];
  $('sRaces').textContent = store.races; $('sGarage').textContent = `${store.owned.length} / ${VEH.length}`;
  const hist = () => {
    const hs = $('pHist'); hs.textContent = '';
    MAPS.forEach((m, i) => {
      const h = store.hist[m.id], p = store.pb[m.id];
      const d = document.createElement('div');
      const a = document.createElement('span'); a.textContent = `${i + 1}. ${getShape(m.id).w.name}`;
      const b = document.createElement('span'); b.textContent = p ? `${fmt(p.ms / 1000)} · ${MEDAL[h?.medal || 1]}${h?.rank ? ` · ${h.rank}.º de ${h.total}` : ''}` : '—';
      d.append(a, b); hs.append(d);
    });
    cups();
  };
  hist();
  refreshRanks().then(() => { if (!$('pProfile').classList.contains('hide')) hist(); });
  showOnly('pProfile');
}

// garaje
let gSel = 0, spinning = false;
$('bGarage').onclick = openGarage;
$('bGarBack').onclick = () => { if (!spinning) openHome(); };
function openGarage() {
  gSel = store.veh;
  showOnly('pGarage');
  renderGarage();
}
function vehThumb(v, owned) {
  const k = document.createElement('canvas'); k.width = 120; k.height = 78;
  const x = k.getContext('2d'); x.translate(60, 40); x.scale(2.2, 2.2);
  drawVehicle(x, v, 0, 0, -Math.PI / 2 + 0.6, { sil: !owned });
  return k;
}
function renderGarage() {
  $('gCount').textContent = `${store.owned.length}/${VEH.length}`;
  $('gCoins').textContent = store.coins;
  const list = $('gList'); const top = list.scrollTop; list.textContent = '';
  for (const c of CATS) {
    const sec = document.createElement('div'); sec.className = 'cat';
    const h = document.createElement('h3'); h.textContent = c.name; sec.append(h);
    const g = document.createElement('div'); g.className = 'vgrid';
    for (const v of VEH.filter((q) => q.cat === c.id)) {
      const owned = store.owned.includes(v.id);
      const b = document.createElement('button');
      b.className = 'vc' + (gSel === v.id ? ' sel' : '') + (store.veh === v.id ? ' use' : '');
      b.append(vehThumb(v, owned));
      const n = document.createElement('span'); n.textContent = owned ? v.name : '???'; b.append(n);
      if (!owned) { const p = document.createElement('span'); p.className = 'pr' + (v.price < 0 ? ' spin' : ''); p.innerHTML = v.price < 0 ? 'RULETA' : `${v.price} <span class="coin" style="width:12px;height:12px"></span>`; b.append(p); }
      b.onclick = () => { if (spinning) return; gSel = v.id; renderGarage(); };
      g.append(b);
    }
    sec.append(g); list.append(sec);
  }
  list.scrollTop = top;
  updateGarageAction();
}
function updateGarageAction() {
  const v = VEH[gSel], owned = store.owned.includes(v.id), btn = $('gAct');
  $('gName').textContent = owned || v.price >= 0 ? `${v.name} · ${CATS.find((c) => c.id === v.cat).name}` : '??? · Solo en la ruleta';
  btn.disabled = false;
  if (owned) { btn.textContent = store.veh === v.id ? 'EN USO' : 'USAR'; btn.disabled = store.veh === v.id; }
  else if (v.price < 0) { btn.textContent = 'SOLO RULETA'; btn.disabled = true; }
  else { btn.innerHTML = `COMPRAR ${v.price} <span class="coin"></span>`; btn.disabled = store.coins < v.price; }
}
$('gAct').onclick = () => {
  const v = VEH[gSel];
  if (store.owned.includes(v.id)) { store.veh = v.id; save(); renderGarage(); toast(`${v.name} listo para correr`); return; }
  if (v.price > 0 && store.coins >= v.price) {
    addCoins(-v.price); store.owned.push(v.id); store.veh = v.id; save(); chime(); renderGarage(); toast(`¡${v.name} es tuyo!`);
  }
};
$('gSpin').onclick = () => {
  if (spinning) return;
  const pool = VEH.filter((v) => !store.owned.includes(v.id));
  if (!pool.length) { toast('¡Ya tienes todos los vehículos!'); return; }
  if (store.coins < 100) { toast('Necesitas 100 monedas para la ruleta'); return; }
  addCoins(-100); spinning = true; $('gCoins').textContent = store.coins;
  const win = pool[Math.floor(Math.random() * pool.length)];
  let n = 0; const total = 18;
  $('gBot').classList.add('spinning');
  const tickSpin = () => {
    gSel = n < total - 1 ? pool[Math.floor(Math.random() * pool.length)].id : win.id;
    $('gName').textContent = n < total - 1 ? '…' : '';
    beep(500 + n * 30, 0.05, 0.06);
    if (++n < total) setTimeout(tickSpin, 50 + n * 9);
    else {
      spinning = false; $('gBot').classList.remove('spinning');
      store.owned.push(win.id); store.veh = win.id; gSel = win.id; save(); chime();
      renderGarage();
      message('🎉', '¡NUEVO VEHÍCULO!', `<b>${win.name}</b><br><span class="muted">${CATS.find((c) => c.id === win.cat).name}</span>`);
    }
  };
  tickSpin();
};
// vista previa animada en el garaje
const pv = $('gPrev'), pctx = pv.getContext('2d');
function drawPreview(t) {
  const w = pv.clientWidth, h = pv.clientHeight;
  if (pv.width !== Math.round(w * dpr)) { pv.width = Math.round(w * dpr); pv.height = Math.round(h * dpr); }
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0); pctx.clearRect(0, 0, w, h);
  const v = VEH[gSel], owned = store.owned.includes(v.id) || v.price >= 0 || spinning;
  const x = w / 2 + Math.sin(t * 1.3) * Math.min(60, w * 0.15), y = h / 2 + Math.sin(t * 2.6) * 6;
  const ang = Math.cos(t * 2.6) * 0.18;
  // estela sencilla
  const col = { wake: '#bfe8ff', contrail: '#ffffff', flame: '#ffb02e', spark: '#ff5d8f', rainbow: '#ffd60a', bubbles: '#ffffff', smoke: '#dddddd', dust: '#c9a16b' }[v.trail];
  for (let i = 0; i < 14; i++) { pctx.globalAlpha = (1 - i / 14) * 0.5; pctx.fillStyle = v.trail === 'rainbow' || v.trail === 'spark' ? COLORS[i % 5] : col; pctx.beginPath(); pctx.arc(x - 30 - i * 9, y + Math.sin(t * 6 + i) * 2, 5 - i * 0.25, 0, 7); pctx.fill(); }
  pctx.globalAlpha = 1;
  pctx.save(); pctx.translate(x, y); pctx.scale(2.2, 2.2);
  drawVehicle(pctx, v, 0, 0, ang, { tm: t, sil: !owned && !store.owned.includes(v.id) && v.price < 0 });
  pctx.restore();
}

// ---------- arranque ----------
layout();
{ const p = worldAt(T, 0, 0); cam.x = p.x; cam.y = p.y; }
openHome();
flushPending();
requestAnimationFrame(frame);
