import { buildTrack, worldAt, W } from './track.js';
import { STEP, LAPS, newCar, step, makeBot, simulateBot } from './physics.js';
import { fit, drawStatic, drawCar, carPose, themeFor, CARS } from './render.js';
import * as net from './net.js';

const $ = (id) => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
const staticCv = document.createElement('canvas');
const skidCv = document.createElement('canvas'), skidCtx = skidCv.getContext('2d');

// ---------- datos guardados ----------
const KEY = 'ranura.v1';
let store;
try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
store.id ||= uuid();
store.secret ||= uuid() + uuid();
store.car ??= 0; store.races ??= 0; store.mute ??= false; store.pb ||= {}; store.unlock ||= {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
save();

// ---------- día y circuitos ----------
const dbgDay = new URLSearchParams(location.search).get('day');
const dayNow = () => (/^\d{4}-\d{2}-\d{2}$/.test(dbgDay || '') ? dbgDay : new Date().toISOString().slice(0, 10));
let day = dayNow();
const tracks = {}, bots = {};
function getTrack(mode) {
  const id = day + '-' + mode;
  if (!tracks[id]) { tracks[id] = buildTrack(day, mode); bots[id] = simulateBot(tracks[id]); }
  return tracks[id];
}
function prune() {
  for (const k of Object.keys(store.pb)) if (!k.startsWith(day)) delete store.pb[k];
  for (const k of Object.keys(store.unlock)) if (k !== day) delete store.unlock[k];
  save();
}
prune();

let mode = store.mode === 'pro' && store.unlock[day] ? 'pro' : 'sprint';
let T = getTrack(mode);
let rival = null;               // {name, time, ghost, car, cpu}
const rivalCache = {};

// ---------- vista ----------
let view = { scale: 1, ox: 0, oy: 0 }, dpr = 1, cw = 0, ch = 0, reserveBottom = 0;
function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = window.innerWidth; ch = window.innerHeight;
  cv.width = staticCv.width = skidCv.width = Math.round(cw * dpr);
  cv.height = staticCv.height = skidCv.height = Math.round(ch * dpr);
  const safeTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0;
  view = fit(T, cw, ch, 74 + safeTop, reserveBottom + 10);
  drawStatic(staticCv, T, view, dpr);
  skidCtx.setTransform(1, 0, 0, 1, 0, 0); skidCtx.clearRect(0, 0, skidCv.width, skidCv.height);
}
function setReserve(px) { if (Math.abs(px - reserveBottom) > 2) { reserveBottom = px; layout(); } }
window.addEventListener('resize', () => { layout(); });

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
  } catch { ac = null; }
}
function engine(v, on, active) {
  if (!eng) return;
  const t = ac.currentTime, fr = 48 + v * 0.42;
  eng.o1.frequency.setTargetAtTime(fr, t, 0.03); eng.o2.frequency.setTargetAtTime(fr * 0.5, t, 0.03);
  eng.f.frequency.setTargetAtTime(400 + v * 4 + (on ? 500 : 0), t, 0.05);
  eng.g.gain.setTargetAtTime(active && !store.mute ? 0.035 + (on ? 0.025 : 0) : 0, t, 0.06);
}
function beep(freq, dur = 0.12, vol = 0.12, type = 'square') {
  if (!ac || store.mute) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
}
function crashSound() {
  if (!ac || store.mute) return;
  const n = ac.sampleRate * 0.35, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0.25;
  s.buffer = b; s.connect(g); g.connect(ac.destination); s.start();
}
const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

// ---------- estado de carrera ----------
let state = 'menu';             // menu | count | race | done
let car = newCar(), prevCar = { ...car };
let ticks = 0, countT = 0, lapTimes = [], ghostRec = [], throttle = false, finishTime = 0;
let demoCar = newCar(), demoPrev = { ...demoCar }, demoBot = makeBot(T, 0.95);
const pointers = new Set(); let keyDown = false;
const isThrottle = () => pointers.size > 0 || keyDown;

function pb() { return store.pb[T.id] || null; }

function startRace() {
  closeSheets();
  setReserve(0);
  skidCtx.setTransform(1, 0, 0, 1, 0, 0); skidCtx.clearRect(0, 0, skidCv.width, skidCv.height);
  car = newCar(); prevCar = { ...car };
  ticks = 0; countT = 0; lapTimes = []; ghostRec = []; finishTime = 0; acc = 0;
  state = 'count';
  $('hud').classList.remove('hide'); $('count').classList.remove('hide', 'go');
  $('pedal').classList.remove('hide');
  for (const i of $('count').children) i.classList.remove('on');
  $('lap').textContent = `1/${LAPS}`; $('tm').textContent = '0.00'; $('delta').textContent = '';
  $('tmL').textContent = 'Tiempo';
  const h = $('hint'); h.classList.toggle('hide', store.races >= 3); h.style.opacity = 1;
  lightsShown = 0;
}
let lightsShown = 0;
const LIGHT = 0.55;

function exitToMenu() {
  state = 'menu';
  hideHud();
  openMenu();
}
function hideHud() { for (const id of ['hud', 'count', 'hint', 'pedal']) $(id).classList.add('hide'); msg(''); }

let msgTimer = 0;
function msg(text, ms = 900) {
  const m = $('msg'); m.textContent = text; m.classList.toggle('show', !!text);
  clearTimeout(msgTimer); if (text) msgTimer = setTimeout(() => m.classList.remove('show'), ms);
}

function tick() {
  if (state === 'count') {
    countT += STEP;
    const on = Math.min(3, Math.floor(countT / LIGHT) + 1);
    if (on > lightsShown && countT < LIGHT * 3) { lightsShown = on; $('count').children[on - 1].classList.add('on'); beep(440, 0.12); }
    if (countT >= LIGHT * 3.4) {
      state = 'race'; $('count').classList.add('go'); beep(880, 0.35, 0.14);
      setTimeout(() => $('count').classList.add('hide'), 500);
    }
    return;
  }
  if (state !== 'race') return;
  if (ticks % 8 === 0) ghostRec.push([Math.round(car.s * 10) / 10, Math.round(car.d)]);
  prevCar = { ...car };
  const lapBefore = Math.floor(car.s / T.L);
  const r = step(T, car, throttle);
  ticks++;
  if (r === 'crash') { crashSound(); buzz(60); msg('¡Fuera!'); }
  if (car.ex > 0.12 && car.crash === 0) skid();
  const lap = Math.floor(car.s / T.L);
  if (lap > lapBefore) {
    const f = (lap * T.L - prevCar.s) / Math.max(1e-6, car.s - prevCar.s);
    const tCross = (ticks - 1 + f) * STEP;
    lapTimes.push(tCross - lapTimes.reduce((a, b) => a + b, 0));
    if (lap >= LAPS) { finishTime = tCross; finish(); return; }
    beep(660, 0.1); msg('Última vuelta', 1100);
  }
  if (ticks > 240 * 180) { exitToMenu(); toast('Carrera demasiado larga'); }
}

function skid() {
  const ws = view.scale * dpr;
  skidCtx.setTransform(ws, 0, 0, ws, view.ox * dpr, view.oy * dpr);
  const p = carPose(T, car.s, car.d, car.ddot, car.v, car.ex, car.sgn);
  const c = Math.cos(p.ang), s = Math.sin(p.ang);
  skidCtx.fillStyle = `rgba(20,20,20,${Math.min(0.35, 0.1 + car.ex * 0.3)})`;
  for (const side of [-6, 6]) {
    const x = p.x - c * 9 - s * side, y = p.y - s * 9 + c * side;
    skidCtx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
}

// ---------- fin de carrera ----------
async function finish() {
  state = 'done';
  ghostRec.push([Math.round(T.L * LAPS * 10) / 10, Math.round(car.d)]);
  hideHud();
  const time = finishTime, ms = Math.round(time * 1000);
  const old = pb();
  const improved = !old || ms < old.ms;
  store.races++;
  if (improved) store.pb[T.id] = { ms, ghost: ghostRec, laps: lapTimes.map((x) => Math.round(x * 1000)) };
  let unlockedNow = false;
  if (mode === 'sprint' && !store.unlock[day] && time <= bots[T.id].time) { store.unlock[day] = true; unlockedNow = true; }
  save();
  beep(improved ? 990 : 520, 0.25, 0.12, 'triangle');

  $('resTime').textContent = fmt(time);
  const tag = $('resTag');
  if (improved && old) { tag.textContent = 'Nuevo récord personal'; tag.className = 'tag ok'; }
  else if (improved) { tag.textContent = 'Primer tiempo del día'; tag.className = 'tag ok'; }
  else { tag.textContent = `Tu récord: ${fmt(old.ms / 1000)}  (+${(time - old.ms / 1000).toFixed(2)})`; tag.className = 'tag'; }
  $('resSplits').textContent = '';
  lapTimes.forEach((l, i) => { const s = document.createElement('span'); s.textContent = `V${i + 1} ${fmt(l)}`; $('resSplits').append(s); });
  if (car.crashes) { const s = document.createElement('span'); s.textContent = `${car.crashes} salida${car.crashes > 1 ? 's' : ''}`; $('resSplits').append(s); }
  const notes = [];
  if (unlockedNow) notes.push('¡Has desbloqueado el circuito Pro de hoy!');
  else if (mode === 'sprint' && !store.unlock[day]) notes.push(`Baja de ${fmt(bots[T.id].time)} para desbloquear el Pro.`);
  if (rival && !rival.cpu) notes.push(time < rival.time / 1000 ? `Has batido a ${rival.name}.` : `${rival.name} sigue por delante (${fmt(rival.time / 1000)}).`);
  $('resNote').textContent = notes.join(' ');
  $('resPlace').textContent = net.online ? 'Calculando puesto…' : '';
  openSheet('sRes');

  if (!net.online) return;
  try {
    let r;
    if (improved) r = await submitScore(ms);
    else r = await net.rank(me(), T.id);
    if (r && r.rank) $('resPlace').textContent = `Puesto ${r.rank} de ${r.total} hoy`;
    else $('resPlace').textContent = '';
    delete rivalCache[T.id];
  } catch { $('resPlace').textContent = 'Sin conexión: tu tiempo se queda guardado aquí'; store.pending = true; save(); }
}
const me = () => ({ id: store.id, secret: store.secret });
async function submitScore(ms) {
  const p = pb();
  let r = await net.submit(me(), T.id, ms, store.car, p ? p.ghost : ghostRec);
  if (r && r.error === 'noplayer') {
    const g = await net.register(me(), store.name);
    if (g && g.ok) r = await net.submit(me(), T.id, ms, store.car, p ? p.ghost : ghostRec);
  }
  return r;
}
async function flushPending() {
  if (!net.online || !store.pending || !store.name) return;
  try {
    for (const m of ['sprint', 'pro']) {
      const id = day + '-' + m, p = store.pb[id];
      if (!p) continue;
      const r = await net.submit(me(), id, p.ms, store.car, p.ghost);
      if (r && r.error === 'noplayer') { await net.register(me(), store.name); await net.submit(me(), id, p.ms, store.car, p.ghost); }
    }
    store.pending = false; save();
  } catch {}
}

function fmt(t) {
  if (t >= 60) { const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`; }
  return t.toFixed(2);
}

// ---------- fantasmas ----------
function ghostAt(g, t) {
  const u = t * 30, i = Math.floor(u);
  if (i >= g.length - 1) return null;
  const f = u - i, a = g[i], b = g[i + 1];
  const s = a[0] + (b[0] - a[0]) * f, d = a[1] + (b[1] - a[1]) * f;
  const v = (b[0] - a[0]) * 30, dd = (b[1] - a[1]) * 30;
  return { s, d, v, dd };
}
// tiempo en el que un fantasma alcanzó la distancia s
function ghostTimeAt(g, s) {
  let lo = 0, hi = g.length - 1;
  if (!g.length || s > g[hi][0]) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g[m][0] < s) lo = m; else hi = m; }
  const a = g[lo], b = g[hi], f = (s - a[0]) / Math.max(1e-6, b[0] - a[0]);
  return (lo + Math.min(1, Math.max(0, f))) / 30;
}

async function loadRival() {
  const id = T.id;
  if (rivalCache[id]) { rival = rivalCache[id]; updateRivalInfo(); return; }
  const b = bots[id];
  rival = { name: 'Piloto CPU', time: Math.round(b.time * 1000), ghost: b.ghost, car: 6, cpu: true };
  updateRivalInfo();
  if (!net.online) return;
  try {
    const top = await net.top(id, 1);
    if (top[0] && top[0].player_id !== store.id) {
      const g = await net.ghost(id, top[0].player_id);
      if (g && Array.isArray(g.ghost) && T.id === id) {
        rival = rivalCache[id] = { name: g.name, time: g.time_ms, ghost: g.ghost, car: g.car | 0, leader: true };
        updateRivalInfo();
      }
    }
  } catch {}
}
function updateRivalInfo() {
  const el = $('rivalInfo');
  if (!rival) { el.textContent = ''; return; }
  el.textContent = rival.cpu ? `Rival: Piloto CPU (${fmt(rival.time / 1000)})` : `Rival: ${rival.name}${rival.leader ? ', líder del día' : ''} (${fmt(rival.time / 1000)})`;
}

// ---------- dibujo ----------
function render(alpha) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(staticCv, 0, 0);
  ctx.drawImage(skidCv, 0, 0);
  const ws = view.scale * dpr;
  ctx.setTransform(ws, 0, 0, ws, view.ox * dpr, view.oy * dpr);
  const labels = [];

  if (state === 'menu') {
    const s = demoPrev.s + (demoCar.s - demoPrev.s) * alpha;
    const p = carPose(T, s, demoCar.d, demoCar.ddot, demoCar.v, demoCar.ex, demoCar.sgn);
    drawCar(ctx, p.x, p.y, p.ang, CARS[store.car] || CARS[0]);
  } else {
    const t = state === 'race' ? (ticks + alpha) * STEP : state === 'done' ? finishTime + 0 : 0;
    const gs = [];
    const mine = pb();
    if (rival) gs.push({ g: rival.ghost, name: rival.name, car: CARS[rival.car] || CARS[6] });
    if (mine && !(rival && rival.ghost === mine.ghost)) gs.push({ g: mine.ghost, name: 'Tu récord', car: CARS[store.car] || CARS[0] });
    if (state !== 'done') for (const x of gs) {
      const q = ghostAt(x.g, t) || (t > 0 ? null : { s: 0, d: x.g[0]?.[1] || 0, v: 0, dd: 0 });
      if (!q) continue;
      const p = carPose(T, q.s, q.d, q.dd, q.v, 0, 0);
      drawCar(ctx, p.x, p.y, p.ang, x.car, 0.42);
      labels.push({ x: p.x, y: p.y, text: x.name });
    }
    if (car.crash > 0) {
      const k = 1 - car.crash / 1.05;
      drawCar(ctx, car.cx, car.cy, car.crot, CARS[store.car] || CARS[0], k > 0.75 ? 1 - (k - 0.75) * 4 : 1);
    } else {
      const s = prevCar.s + (car.s - prevCar.s) * alpha, d = prevCar.d + (car.d - prevCar.d) * alpha;
      const p = carPose(T, s, d, car.ddot, car.v, car.ex, car.sgn);
      drawCar(ctx, p.x, p.y, p.ang, CARS[store.car] || CARS[0], 1, throttle);
    }
  }
  // etiquetas de fantasmas en píxeles de pantalla
  if (labels.length) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '800 11px Nunito, sans-serif'; ctx.textAlign = 'center';
    for (const l of labels) {
      const x = l.x * view.scale + view.ox, y = l.y * view.scale + view.oy - 16;
      const w = ctx.measureText(l.text).width + 10;
      ctx.fillStyle = 'rgba(15,17,22,.55)'; ctx.fillRect(x - w / 2, y - 11, w, 15);
      ctx.fillStyle = '#fff'; ctx.fillText(l.text, x, y);
    }
  }
}

function hud() {
  if (state !== 'race' && state !== 'count') return;
  const t = ticks * STEP;
  $('tm').textContent = fmt(t);
  $('lap').textContent = `${Math.min(LAPS, Math.floor(car.s / T.L) + 1)}/${LAPS}`;
  const ref = pb()?.ghost || (rival && rival.ghost);
  const d = $('delta');
  if (state === 'race' && ref && car.s > 40) {
    const gt = ghostTimeAt(ref, car.s);
    if (gt != null) { const x = t - gt; d.textContent = (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2); d.className = x >= 0 ? 'up' : 'dn'; }
  } else d.textContent = '';
  $('pedal').classList.toggle('on', throttle);
  if (state === 'race' && ticks > 240 * 4 && !$('hint').classList.contains('hide')) $('hint').style.opacity = 0;
}

// ---------- bucle ----------
let last = performance.now(), acc = 0;
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;
  throttle = isThrottle();
  if (state === 'count' || state === 'race') {
    acc += dt;
    while (acc >= STEP) { tick(); acc -= STEP; if (state !== 'race' && state !== 'count') break; }
  } else if (state === 'menu') {
    acc += dt;
    while (acc >= STEP) { demoPrev = { ...demoCar }; step(T, demoCar, demoBot(demoCar)); if (demoCar.s > T.L * 50) demoCar.s -= T.L * 50; acc -= STEP; }
  }
  render(state === 'race' || state === 'menu' ? acc / STEP : 1);
  hud();
  engine(state === 'menu' ? 0 : car.v, throttle, state === 'race' || state === 'count');
  requestAnimationFrame(frame);
}

// ---------- entrada táctil / ratón / teclado ----------
const racing = () => state === 'race' || state === 'count';
window.addEventListener('pointerdown', (e) => {
  audioInit();
  if (!racing() || e.target.closest('button')) return;
  pointers.add(e.pointerId);
  throttle = true;
  if (e.cancelable) e.preventDefault();
}, { passive: false });
const up = (e) => { pointers.delete(e.pointerId); };
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', up);
window.addEventListener('blur', () => { pointers.clear(); keyDown = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pointers.clear(); keyDown = false; } });
// iOS: evitar zoom, lupa y desplazamiento mientras se corre
for (const ev of ['touchstart', 'touchmove']) document.addEventListener(ev, (e) => { if (racing() && !e.target.closest('button')) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { keyDown = true; audioInit(); e.preventDefault(); }
  else if ((e.key === 'r' || e.key === 'R') && (racing() || state === 'done')) startRace();
  else if (e.key === 'Escape' && racing()) exitToMenu();
  else if (e.key === 'Enter' && state === 'done') startRace();
});
window.addEventListener('keyup', (e) => { if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) keyDown = false; });

// ---------- interfaz ----------
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
function closeSheets() { for (const s of document.querySelectorAll('.sheet')) s.classList.remove('open'); }
function openSheet(id) {
  closeSheets();
  const el = $(id); el.classList.add('open');
  if (id === 'sMenu' || id === 'sReg') requestAnimationFrame(() => setReserve(el.offsetHeight));
}

function setMode(m) {
  if (m === 'pro' && !store.unlock[day]) { toast(`Baja de ${fmt(bots[getTrack('sprint').id].time)} en Sprint para desbloquear el Pro`); return; }
  mode = m; store.mode = m; save();
  T = getTrack(m);
  demoCar = newCar(); demoPrev = { ...demoCar }; demoBot = makeBot(T, 0.95);
  rival = null;
  layout();
  refreshMenu();
  loadRival();
}

function refreshMenu() {
  const th = themeFor(T);
  $('trkName').textContent = `Circuito ${th.name}`;
  $('meName').textContent = store.name || '';
  $('meDot').style.background = (CARS[store.car] || CARS[0]).body;
  $('mSprint').classList.toggle('sel', mode === 'sprint');
  $('mPro').classList.toggle('sel', mode === 'pro');
  $('mPro').classList.toggle('lock', !store.unlock[day]);
  const s = store.pb[day + '-sprint'], p = store.pb[day + '-pro'];
  $('pbSprint').textContent = s ? `Tu mejor: ${fmt(s.ms / 1000)}` : 'Sin tiempo';
  $('rkSprint').textContent = store.unlock[day] ? 'Pro desbloqueado' : `Objetivo: ${fmt(bots[getTrack('sprint').id].time)}`;
  $('pbPro').textContent = !store.unlock[day] ? 'Bloqueado' : p ? `Tu mejor: ${fmt(p.ms / 1000)}` : 'Sin tiempo';
  $('rkPro').textContent = store.unlock[day] ? 'Más curvas, más técnica' : 'Bate el objetivo Sprint';
  $('bSound').textContent = store.mute ? 'Sonido: no' : 'Sonido: sí';
  updateNextIn();
  updateRivalInfo();
  for (const m of ['sprint', 'pro']) {
    if (!net.online) continue;
    const el = $(m === 'sprint' ? 'rkSprint' : 'rkPro');
    if (!store.pb[day + '-' + m]) continue;
    net.rank(me(), day + '-' + m).then((r) => { if (r && r.rank) el.textContent = `Puesto ${r.rank} de ${r.total}`; }).catch(() => {});
  }
}
function updateNextIn() {
  const now = new Date(), next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const m = Math.max(0, Math.floor((next - now) / 60000));
  $('nextIn').textContent = `Nuevo en ${Math.floor(m / 60)} h ${m % 60} min`;
}
setInterval(() => {
  updateNextIn();
  if (dayNow() !== day && state === 'menu') { day = dayNow(); prune(); mode = 'sprint'; setMode('sprint'); toast('¡Circuito nuevo!'); }
}, 30000);

function openMenu() {
  state = 'menu';
  if (!store.name) { openReg(); return; }
  refreshMenu();
  openSheet('sMenu');
}
function openReg() {
  $('name').value = store.name || '';
  $('regErr').textContent = '';
  $('bReg').textContent = store.name ? 'Guardar' : 'Empezar';
  openSheet('sReg');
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
        const r = await net.register(me(), name);
        if (!r.ok) { $('regErr').textContent = r.error === 'taken' ? 'Ese nombre ya está cogido. Prueba otro.' : 'Nombre no válido.'; return; }
      } catch { toast('Sin conexión: se registrará cuando vuelva la red'); store.pending = true; }
    }
    store.name = name; save();
    openMenu();
    flushPending();
  } finally { btn.disabled = false; }
};
$('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bReg').click(); });
$('bRename').onclick = openReg;
$('mSprint').onclick = () => setMode('sprint');
$('mPro').onclick = () => setMode('pro');
$('bPlay').onclick = () => { audioInit(); startRace(); };
$('bAgain').onclick = () => { audioInit(); startRace(); };
$('bResMenu').onclick = () => openMenu();
$('bRestart').onclick = () => startRace();
$('bExit').onclick = () => exitToMenu();
$('bSound').onclick = () => { store.mute = !store.mute; save(); if (!store.mute) audioInit(); refreshMenu(); };

// récords
let boardMode = 'sprint';
$('bBoard').onclick = () => openBoard(mode);
$('bResBoard').onclick = () => openBoard(mode);
$('bBoardClose').onclick = () => (state === 'done' ? openSheet('sRes') : openMenu());
$('tS').onclick = () => openBoard('sprint');
$('tP').onclick = () => openBoard('pro');
async function openBoard(m) {
  boardMode = m;
  $('tS').classList.toggle('sel', m === 'sprint'); $('tP').classList.toggle('sel', m === 'pro');
  openSheet('sBoard');
  const list = $('list'), foot = $('boardFoot');
  list.textContent = ''; foot.textContent = '';
  const id = day + '-' + m;
  getTrack(m);
  const loading = document.createElement('div'); loading.className = 'empty'; loading.textContent = 'Cargando…'; list.append(loading);
  let rows = [];
  let offline = !net.online;
  if (net.online) {
    try { rows = await net.top(id, 100); } catch { offline = true; }
  }
  if (boardMode !== m) return;
  if (offline) {
    const p = store.pb[id];
    rows = p ? [{ player_id: store.id, name: store.name, time_ms: p.ms, car: store.car }] : [];
    foot.textContent = net.online ? 'Sin conexión: solo se ven tus tiempos.' : 'Modo sin conexión: la tabla mundial se activa al configurar el servidor.';
  }
  const cpu = { player_id: 'cpu', name: 'Piloto CPU (objetivo)', time_ms: Math.round(bots[id].time * 1000), car: 6, cpu: true };
  const all = [...rows];
  list.textContent = '';
  if (!all.length) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = 'Nadie ha corrido aún este circuito. ¡Estrénalo!'; list.append(e); }
  let pos = 0;
  const withCpu = [...all, cpu].sort((a, b) => a.time_ms - b.time_ms);
  for (const r of withCpu) {
    if (!r.cpu) pos++;
    const b = document.createElement('button'); b.className = 'lr' + (r.player_id === store.id ? ' me' : '');
    const ps = document.createElement('span'); ps.className = 'pos' + (r.cpu ? '' : pos <= 3 ? ' p' + pos : ''); ps.textContent = r.cpu ? '—' : pos;
    const nm = document.createElement('span'); nm.className = 'nm';
    const dt = document.createElement('span'); dt.className = 'dot'; dt.style.background = (CARS[r.car] || CARS[0]).body;
    const tx = document.createElement('span'); tx.textContent = r.name; if (r.cpu) tx.style.color = 'var(--mut)';
    nm.append(dt, tx);
    const tm = document.createElement('span'); tm.className = 't'; tm.textContent = fmt(r.time_ms / 1000);
    b.append(ps, nm, tm);
    b.onclick = () => raceAgainst(m, r);
    list.append(b);
  }
  if (net.online && !offline && store.pb[id] && !rows.some((r) => r.player_id === store.id)) {
    net.rank(me(), id).then((r) => { if (r && r.rank && boardMode === m) foot.textContent = `Tu puesto: ${r.rank} de ${r.total}`; }).catch(() => {});
  } else if (!offline) foot.textContent = rows.length ? `${rows.length >= 100 ? 'Top 100' : rows.length + ' piloto' + (rows.length > 1 ? 's' : '')} · circuito de hoy` : '';
}
async function raceAgainst(m, r) {
  if (m === 'pro' && !store.unlock[day]) { toast('Primero desbloquea el Pro en Sprint'); return; }
  if (m !== mode) setMode(m);
  const id = day + '-' + m;
  if (r.cpu) { rival = { name: 'Piloto CPU', time: r.time_ms, ghost: bots[id].ghost, car: 6, cpu: true }; startRace(); return; }
  if (r.player_id === store.id && store.pb[id]) { rival = { name: 'Tu récord', time: store.pb[id].ms, ghost: store.pb[id].ghost, car: store.car }; startRace(); return; }
  toast('Cargando fantasma…');
  try {
    const g = await net.ghost(id, r.player_id);
    if (!g || !Array.isArray(g.ghost)) throw 0;
    rival = { name: g.name, time: g.time_ms, ghost: g.ghost, car: g.car | 0 };
    startRace();
  } catch { toast('No se pudo cargar su fantasma'); }
}

// garaje
$('bGarage').onclick = openGarage;
$('bGarClose').onclick = openMenu;
function openGarage() {
  const box = $('cars'); box.textContent = '';
  CARS.forEach((c, i) => {
    const b = document.createElement('button');
    const locked = store.races < c.need;
    b.className = 'car' + (store.car === i ? ' sel' : '') + (locked ? ' lock' : '');
    const k = document.createElement('canvas'); k.width = 128; k.height = 80;
    const x = k.getContext('2d'); x.scale(2, 2); drawCar(x, 32, 20, 0, c); x.setTransform(1, 0, 0, 1, 0, 0);
    const n = document.createElement('span'); n.textContent = c.name;
    const s = document.createElement('small'); s.textContent = locked ? `${c.need - store.races} carreras más` : store.car === i ? 'En uso' : 'Elegir';
    b.append(k, n, s);
    b.onclick = () => { if (locked) { toast(`Termina ${c.need} carreras para desbloquearlo`); return; } store.car = i; save(); openGarage(); };
    box.append(b);
  });
  openSheet('sGarage');
}

// ---------- arranque ----------
layout();
openMenu();
loadRival();
flushPending();
requestAnimationFrame(frame);
