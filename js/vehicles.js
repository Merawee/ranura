// Catálogo de vehículos (estéticos: todos corren igual, como en un contrarreloj justo)
// y su dibujo cenital con el morro hacia +x. Tamaño ≈ 24 x 12 unidades.

export const CATS = [
  { id: 'clasicos', name: 'Clásicos', shape: 'car', trail: 'smoke' },
  { id: 'bolidos', name: 'Bólidos', shape: 'formula', trail: 'smoke' },
  { id: 'todoterreno', name: 'Todoterreno', shape: 'truck', trail: 'dust' },
  { id: 'motos', name: 'Motos', shape: 'bike', trail: 'smoke' },
  { id: 'lanchas', name: 'Lanchas', shape: 'boat', trail: 'wake' },
  { id: 'aviones', name: 'Aviones', shape: 'plane', trail: 'contrail' },
  { id: 'naves', name: 'Naves', shape: 'ship', trail: 'flame' },
  { id: 'rarezas', name: 'Rarezas', shape: 'odd', trail: 'spark' },
];
// [nombre, color1, color2, color3, precio (0 = gratis, -1 = solo ruleta)]
const DEF = {
  clasicos: [['Compacto', '#e63946', '#ffffff', '#1d3557', 0], ['Berlina', '#2667ff', '#ffd23f', '#0d1b4c', 0], ['Cupé', '#ffb703', '#1b1b1b', '#fb8500', 150],
    ['Furgoneta', '#f1f1f1', '#e76f51', '#264653', 200], ['Descapotable', '#2ec4a0', '#fefae0', '#0b3d33', 250], ['Escarabajo', '#ff8fab', '#ffffff', '#c9184a', 350]],
  bolidos: [['Kart', '#ffbe0b', '#3a86ff', '#1b1b1b', 200], ['Fórmula Roja', '#d90429', '#ffffff', '#111111', 300], ['Monoplaza Azul', '#0077ff', '#00e5ff', '#0a1a3a', 350],
    ['Prototipo', '#06d6a0', '#073b4c', '#ffffff', 400], ['Turbo GT', '#ff6b00', '#111111', '#ffd60a', 450], ['Hiperdeportivo', '#7209b7', '#f72585', '#10002b', -1]],
  todoterreno: [['Buggy', '#f4a261', '#264653', '#e9c46a', 200], ['Jeep', '#606c38', '#dda15e', '#283618', 250], ['Rally', '#ffffff', '#0096c7', '#ff006e', 300],
    ['Tractor', '#2b9348', '#ffd000', '#1b1b1b', 300], ['Monstruo', '#9b5de5', '#00f5d4', '#1b1b1b', 400], ['Camión', '#e5383b', '#f5f3f4', '#161a1d', 450]],
  motos: [['Scooter', '#8ecae6', '#ffffff', '#023047', 200], ['Motocross', '#ff7b00', '#ffffff', '#1b1b1b', 250], ['Naked', '#2b2d42', '#ef233c', '#edf2f4', 300],
    ['Chopper', '#3d0e0e', '#c0c0c0', '#ffbf69', 350], ['Superbike', '#00b4d8', '#ffffff', '#03045e', 400], ['Sidecar', '#bc6c25', '#fefae0', '#283618', 450]],
  lanchas: [['Bote', '#e9d8a6', '#9b2226', '#005f73', 250], ['Moto de agua', '#ffd60a', '#003566', '#000814', 300], ['Velero', '#ffffff', '#ff595e', '#1982c4', 300],
    ['Lancha', '#ffffff', '#ef476f', '#118ab2', 350], ['Catamarán', '#caf0f8', '#0077b6', '#03045e', 400], ['Yate', '#f8f9fa', '#212529', '#ffd166', -1]],
  aviones: [['Avioneta', '#e63946', '#f1faee', '#1d3557', 300], ['Planeador', '#f8f9fa', '#3a86ff', '#212529', 300], ['Biplano', '#ffd166', '#ef476f', '#3d2c1e', 350],
    ['Hidroavión', '#00b4d8', '#ffffff', '#ff7b00', 400], ['Acrobático', '#ff006e', '#ffbe0b', '#1b1b1b', 450], ['Jet', '#adb5bd', '#495057', '#ffba08', 500]],
  naves: [['Flecha', '#4cc9f0', '#f72585', '#10002b', 400], ['Lanzadera', '#f8f9fa', '#ff6d00', '#212529', 450], ['Ala delta', '#7b2cbf', '#e0aaff', '#10002b', 450],
    ['Caza estelar', '#e5e5e5', '#d00000', '#14213d', 500], ['Cohete', '#ef233c', '#edf2f4', '#2b2d42', 550], ['Crucero', '#02c39a', '#f0f3bd', '#05668d', -1]],
  rarezas: [['Patito', '#ffd60a', '#ff8800', '#1b1b1b', 350], ['Mariquita', '#e5383b', '#161a1d', '#ffffff', 350], ['Tostadora', '#ced4da', '#6c757d', '#e09f3e', 400],
    ['Bañera', '#ffffff', '#4cc9f0', '#adb5bd', 450], ['Ovni', '#80ffdb', '#7400b8', '#c0c0c0', 500], ['Nube', '#ffffff', '#cdb4db', '#ffafcc', -1]],
};
export const VEH = [];
for (const c of CATS) DEF[c.id].forEach(([name, c1, c2, c3, price], v) => {
  const odd = ['duck', 'bug', 'toaster', 'tub', 'ufo', 'cloud'][v];
  let trail = c.trail;
  if (c.id === 'rarezas') trail = ['wake', 'spark', 'smoke', 'bubbles', 'spark', 'rainbow'][v];
  VEH.push({ id: VEH.length, name, cat: c.id, shape: c.shape === 'odd' ? odd : c.shape, v, c1, c2, c3, price, trail });
});
export const FREE = VEH.filter((x) => x.price === 0).map((x) => x.id);
export const wheeled = (veh) => ['car', 'formula', 'truck', 'bike', 'toaster'].includes(veh.shape);

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fillRR(ctx, x, y, w, h, r, c) { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); }
function el(ctx, x, y, a, b, c, rot = 0) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, 7); ctx.fill(); }
function pg(ctx, c, ...p) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
const TIRE = '#16171a', GLASS = '#1f2a3a', SHINE = 'rgba(255,255,255,.35)';

const SHAPES = {
  car(ctx, k) {
    const dims = [[21, 11], [24, 11.5], [23, 11], [25, 12.5], [23, 11.5], [20, 12]][k.v];
    const [L, Wd] = dims, hl = L / 2, hw = Wd / 2;
    for (const [x, y] of [[-hl + 3, -hw - 1], [-hl + 3, hw - 2], [hl - 7, -hw - 1], [hl - 7, hw - 2]]) fillRR(ctx, x, y, 5, 3, 1, TIRE);
    if (k.v === 5) { el(ctx, 0, 0, hl, hw, k.c1); el(ctx, -1, 0, hl * 0.55, hw * 0.75, k.c3); el(ctx, 1, 0, hl * 0.35, hw * 0.6, GLASS); el(ctx, hl - 3, -hw + 2.5, 1.3, 1.3, '#fff'); el(ctx, hl - 3, hw - 2.5, 1.3, 1.3, '#fff'); return; }
    fillRR(ctx, -hl, -hw, L, Wd, 3.5, k.c1);
    ctx.fillStyle = k.c2; ctx.fillRect(-hl + 1, -1.2, L - 2, 2.4);
    if (k.v === 4) { fillRR(ctx, -4, -hw + 1.5, 8, Wd - 3, 2, '#3b2a20'); fillRR(ctx, 3.5, -hw + 1.5, 2, Wd - 3, 1, GLASS); return; }
    const roofL = k.v === 3 ? L * 0.62 : L * 0.42, rx = k.v === 3 ? -hl + 1.5 : -roofL / 2 - 1;
    fillRR(ctx, rx, -hw + 1.3, roofL, Wd - 2.6, 2.5, GLASS);
    fillRR(ctx, rx + 2, -hw + 2.2, roofL - 4.5, Wd - 4.4, 1.5, k.v === 2 ? k.c3 : k.c1);
    ctx.fillStyle = SHINE; ctx.fillRect(rx + roofL - 2, -hw + 2, 1, Wd - 4);
    ctx.fillStyle = '#fff6c9'; ctx.fillRect(hl - 1.2, -hw + 1.2, 1.2, 2.2); ctx.fillRect(hl - 1.2, hw - 3.4, 1.2, 2.2);
  },
  formula(ctx, k) {
    if (k.v === 0) { // kart
      for (const [x, y] of [[-8, -7], [-8, 4], [5, -7], [5, 4]]) fillRR(ctx, x, y, 5, 3, 1, TIRE);
      fillRR(ctx, -10, -5, 20, 10, 3, k.c1); fillRR(ctx, 6, -6, 5, 12, 2, k.c2);
      el(ctx, -2, 0, 3.3, 3.3, k.c2); el(ctx, -1.6, -0.6, 1.2, 1.2, SHINE); return;
    }
    const long = k.v >= 3;
    for (const [x, y] of [[-10, -8], [-10, 5], [6, -7.5], [6, 4.5]]) fillRR(ctx, x, y, 6, 3, 1, TIRE);
    fillRR(ctx, 9, -7, 4, 14, 1.5, k.c2);
    fillRR(ctx, -14, -6.5, 4, 13, 1.5, k.c2);
    if (long) { pg(ctx, k.c1, 13, 0, 4, -4.5, -12, -5.5, -12, 5.5, 4, 4.5); }
    else { el(ctx, 0, 0, 13, 3.4, k.c1); fillRR(ctx, -7, -5, 9, 10, 3, k.c1); }
    ctx.fillStyle = k.c3; ctx.fillRect(-11, -0.8, 22, 1.6);
    el(ctx, -2, 0, 2.6, 2.6, k.c3); el(ctx, -1.6, -0.7, 1, 1, SHINE);
  },
  truck(ctx, k) {
    const big = k.v === 4, tr = k.v === 3;
    if (tr) {
      fillRR(ctx, -10, -9.5, 9, 4.5, 1.5, TIRE); fillRR(ctx, -10, 5, 9, 4.5, 1.5, TIRE); fillRR(ctx, 6, -7, 5, 3, 1, TIRE); fillRR(ctx, 6, 4, 5, 3, 1, TIRE);
      fillRR(ctx, -9, -5, 21, 10, 2.5, k.c1); fillRR(ctx, -9, -5.5, 8, 11, 2, k.c3); fillRR(ctx, -7.5, -4, 5, 8, 1.5, GLASS); ctx.fillStyle = k.c2; ctx.fillRect(3, -1, 9, 2); return;
    }
    const tw = big ? 6.5 : 5, th = big ? 4.2 : 3.2;
    for (const [x, y] of [[-11, -8 - (big ? 1.5 : 0)], [-11, 8 - th + (big ? 1.5 : 0)], [5, -8 - (big ? 1.5 : 0)], [5, 8 - th + (big ? 1.5 : 0)]]) fillRR(ctx, x, y, tw, th, 1.2, TIRE);
    const L = k.v === 5 ? 27 : 23;
    fillRR(ctx, -L / 2, -6.5, L, 13, 2.5, k.c1);
    if (k.v === 5) { fillRR(ctx, -L / 2, -6.5, 15, 13, 1.5, k.c2); fillRR(ctx, 5, -5, 4, 10, 1.5, GLASS); return; }
    fillRR(ctx, -4, -5, 9, 10, 2, GLASS); fillRR(ctx, -2.5, -4, 6, 8, 1.5, k.c3);
    ctx.fillStyle = k.c2; ctx.fillRect(-L / 2 + 1, -6.5, 4, 13);
    if (k.v === 0) { ctx.strokeStyle = k.c3; ctx.lineWidth = 1.4; ctx.strokeRect(-6, -5.5, 12, 11); }
  },
  bike(ctx, k) {
    el(ctx, 9, 0, 4, 1.6, TIRE); el(ctx, -9, 0, 4, 1.8, TIRE);
    if (k.v === 5) { fillRR(ctx, -6, 3, 12, 7, 3, k.c2); el(ctx, 2, 10, 3, 1.4, TIRE); el(ctx, -1, 6.5, 2.4, 2.4, k.c3); }
    fillRR(ctx, -9, -2.2, 18, 4.4, 2, k.c1);
    ctx.fillStyle = k.c3; ctx.fillRect(7, -5, 1.6, 10);
    el(ctx, -1, 0, 3.4, 4.2, k.c2); el(ctx, 2.5, 0, 2.8, 2.8, k.v === 3 ? '#222' : k.c3); el(ctx, 3, -0.8, 1, 1, SHINE);
  },
  boat(ctx, k) {
    if (k.v === 4) { // catamarán
      for (const y of [-6, 6]) pg(ctx, k.c1, 13, y, 6, y - 2.6, -12, y - 2.6, -12, y + 2.6, 6, y + 2.6);
      fillRR(ctx, -8, -6, 14, 12, 2, k.c2); fillRR(ctx, -4, -3, 6, 6, 1.5, GLASS); return;
    }
    if (k.v === 1) { // moto de agua
      pg(ctx, k.c1, 12, 0, 5, -5, -9, -5, -9, 5, 5, 5); fillRR(ctx, -6, -2, 10, 4, 2, k.c2); el(ctx, -1, 0, 2.6, 2.6, k.c3); return;
    }
    const L = k.v === 5 ? 30 : 26, hw = k.v === 5 ? 7.5 : 6.5;
    pg(ctx, k.c1, L / 2, 0, L / 2 - 8, -hw, -L / 2, -hw, -L / 2, hw, L / 2 - 8, hw);
    pg(ctx, k.c2, L / 2 - 3, 0, L / 2 - 9, -hw + 1.6, -L / 2 + 1.5, -hw + 1.6, -L / 2 + 1.5, -hw + 3);
    if (k.v === 2) { // velero
      ctx.fillStyle = '#5b4636'; ctx.fillRect(-1, -0.6, 2, 1.2);
      pg(ctx, '#ffffff', 1, 0, -11, 0, -6, -12); pg(ctx, k.c3, 2, 0, 11, 0, 4, 9);
      return;
    }
    fillRR(ctx, -L / 2 + 3, -hw + 2.5, 11, 2 * hw - 5, 2, k.c3);
    fillRR(ctx, -L / 2 + 10, -hw + 3, 3, 2 * hw - 6, 1, GLASS);
    if (k.v === 5) { fillRR(ctx, -8, -4, 9, 8, 2, '#ffffff'); fillRR(ctx, -1, -4, 2, 8, 1, GLASS); }
    if (k.v === 0) { ctx.fillStyle = '#3a3a3a'; ctx.fillRect(-L / 2 - 2, -1.5, 3, 3); }
  },
  plane(ctx, k, tm) {
    const jet = k.v === 5, bi = k.v === 2, glide = k.v === 1;
    if (jet) {
      pg(ctx, k.c1, 14, 0, -2, -12, -8, -12, -4, 0, -8, 12, -2, 12);
      pg(ctx, k.c2, -6, 0, -12, -6, -14, -6, -12, 0, -14, 6, -12, 6);
      el(ctx, 0, 0, 13, 2.8, k.c1); el(ctx, 6, 0, 3.5, 1.7, GLASS);
      return;
    }
    const span = glide ? 34 : 26;
    el(ctx, -1, 0, 12, 2.8, k.c1);
    fillRR(ctx, -1, -span / 2, 6, span, 2.5, k.c2);
    if (bi) fillRR(ctx, 0, -span / 2 + 2, 5, span - 4, 2, k.c1);
    fillRR(ctx, -12, -6, 4, 12, 1.5, k.c2);
    if (k.v === 3) { el(ctx, 2, -8, 7, 1.8, '#ffffff'); el(ctx, 2, 8, 7, 1.8, '#ffffff'); }
    el(ctx, 5, 0, 2.6, 1.6, GLASS);
    if (!glide) { ctx.fillStyle = 'rgba(30,30,30,.45)'; const a = (tm * 40) % 6.283; ctx.save(); ctx.translate(11.5, 0); ctx.rotate(a); ctx.fillRect(-0.8, -6, 1.6, 12); ctx.restore(); el(ctx, 11.5, 0, 1.4, 1.4, k.c3); }
    if (k.v === 4) { ctx.fillStyle = k.c3; ctx.fillRect(-1, -span / 2, 6, 2); ctx.fillRect(-1, span / 2 - 2, 6, 2); }
  },
  ship(ctx, k) {
    const v = k.v;
    if (v === 4) { // cohete
      pg(ctx, k.c2, -8, -4, -13, -8, -11, 0, -13, 8, -8, 4);
      el(ctx, 0, 0, 13, 4.5, k.c1); pg(ctx, k.c2, 14, 0, 9, -3.6, 9, 3.6); el(ctx, 3, 0, 2, 2, GLASS); el(ctx, 3, 0, 1.2, 1.2, '#8ecae6'); return;
    }
    if (v === 1) { // lanzadera
      pg(ctx, k.c1, 13, 0, 8, -3.5, -2, -4, -10, -11, -12, -11, -12, 11, -10, 11, -2, 4, 8, 3.5);
      fillRR(ctx, -6, -3, 12, 6, 2, '#ffffff'); el(ctx, 9, 0, 2.4, 1.6, GLASS); ctx.fillStyle = k.c2; ctx.fillRect(-13, -2.5, 2, 5); return;
    }
    const wings = [[14, 0, -6, -12, -10, -12, -6, 0, -10, 12, -6, 12], [12, 0, -4, -9, -11, -14, -8, 0, -11, 14, -4, 9],
      [10, 0, -12, -14, -8, 0, -12, 14], [14, 0, 0, -6, -8, -13, -11, -13, -8, 0, -11, 13, -8, 13, 0, 6], [], [15, 0, 2, -9, -12, -10, -9, 0, -12, 10, 2, 9]][v];
    pg(ctx, k.c1, ...wings);
    el(ctx, -1, 0, 10, 3.2, k.c2);
    el(ctx, 4, 0, 3.2, 2, GLASS); el(ctx, 4.6, -0.6, 1, 0.8, SHINE);
    if (v === 3) { ctx.fillStyle = k.c2; ctx.fillRect(-11, -14, 7, 2); ctx.fillRect(-11, 12, 7, 2); }
  },
  duck(ctx, k) { el(ctx, -2, 0, 11, 8, k.c1); el(ctx, -9, 0, 3.5, 5, k.c1); el(ctx, 7, 0, 5.2, 5, k.c1); pg(ctx, k.c2, 15, 0, 11, -2.4, 11, 2.4); el(ctx, 8.5, -2.4, 1, 1, k.c3); el(ctx, 8.5, 2.4, 1, 1, k.c3); el(ctx, -3, -5, 5, 2.4, '#f2c200', -0.2); el(ctx, -3, 5, 5, 2.4, '#f2c200', 0.2); },
  bug(ctx, k) { el(ctx, 9, 0, 3.6, 4, k.c2); el(ctx, -1, 0, 10, 8, k.c1); ctx.fillStyle = k.c2; ctx.fillRect(-11, -0.4, 21, 0.8); for (const [x, y] of [[-5, -4], [-5, 4], [2, -4.5], [2, 4.5], [-1, 0]]) el(ctx, x, y, 1.7, 1.7, k.c2); el(ctx, 10.5, -2, 0.9, 0.9, k.c3); el(ctx, 10.5, 2, 0.9, 0.9, k.c3); },
  toaster(ctx, k) { for (const [x, y] of [[-8, -7.5], [-8, 4.5], [4, -7.5], [4, 4.5]]) fillRR(ctx, x, y, 5, 3, 1, TIRE); fillRR(ctx, -11, -7, 22, 14, 4, k.c1); fillRR(ctx, -8, -4.5, 16, 3, 1.2, '#3c3f44'); fillRR(ctx, -8, 1.5, 16, 3, 1.2, '#3c3f44'); fillRR(ctx, -7, -4, 14, 2, 1, k.c3); ctx.fillStyle = SHINE; ctx.fillRect(-10, -6, 1.5, 12); },
  tub(ctx, k) { fillRR(ctx, -13, -7.5, 26, 15, 7, k.c1); fillRR(ctx, -11, -5.5, 22, 11, 5.5, k.c2); el(ctx, -4, -2, 2.4, 2, '#ffffff'); el(ctx, 2, 2, 2.8, 2.3, '#ffffff'); el(ctx, 5, -2.5, 1.6, 1.4, '#ffffff'); ctx.fillStyle = k.c3; ctx.fillRect(10, -1.2, 4, 2.4); },
  ufo(ctx, k, tm) { el(ctx, 0, 0, 12, 12, k.c3); el(ctx, 0, 0, 10, 10, k.c2); el(ctx, 0, 0, 5.5, 5.5, k.c1); el(ctx, -1.5, -1.5, 2, 2, SHINE); for (let i = 0; i < 8; i++) { const a = tm * 3 + (i * Math.PI) / 4; el(ctx, Math.cos(a) * 8, Math.sin(a) * 8, 1.2, 1.2, i % 2 ? '#ffee32' : '#ff5d8f'); } },
  cloud(ctx, k) { for (const [x, y, r] of [[-6, 0, 7], [2, -3, 7], [3, 4, 6.5], [9, 0, 5.5], [-11, 2, 4.5]]) el(ctx, x + 1, y + 1.5, r, r, k.c2); for (const [x, y, r] of [[-6, 0, 7], [2, -3, 7], [3, 4, 6.5], [9, 0, 5.5], [-11, 2, 4.5]]) el(ctx, x, y, r, r, k.c1); el(ctx, 7, -1.5, 0.9, 0.9, '#333'); el(ctx, 7, 1.8, 0.9, 0.9, '#333'); el(ctx, 9, 0, 1.6, 1, k.c3); },
};

// sombra + vehículo. alpha para fantasmas.
export function drawVehicle(ctx, veh, x, y, ang, opts = {}) {
  const { alpha = 1, scale = 1, tm = 0, lift = 0, sil = false } = opts;
  ctx.save();
  ctx.translate(x, y); ctx.globalAlpha = alpha;
  const flying = veh.shape === 'plane' || veh.shape === 'ship' || veh.shape === 'ufo' || veh.shape === 'cloud';
  const sh = (flying ? 8 : 3) + lift;
  ctx.save(); ctx.translate(sh * 0.6, sh); ctx.rotate(ang); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 6.5, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.rotate(ang); ctx.scale(scale, scale);
  if (sil) { ctx.filter = 'brightness(0)'; ctx.globalAlpha = alpha * 0.35; }
  (SHAPES[veh.shape] || SHAPES.car)(ctx, veh, tm);
  ctx.restore();
}

// ---------- avatares (casco visto de frente) ----------
export const AV_COLORS = ['#e63946', '#2667ff', '#ffbe0b', '#2ec4a0', '#ff7b1c', '#7b3fe4', '#ff5d8f', '#1b1b1b', '#f1f1f1', '#06d6a0', '#8d99ae', '#00b4d8'];
export const AV_PAT = 6;
export const AV_N = AV_COLORS.length * AV_PAT;
const avCache = new Map();
export function avatarURL(id) {
  id = ((id | 0) % AV_N + AV_N) % AV_N;
  if (avCache.has(id)) return avCache.get(id);
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d'); x.scale(96 / 64, 96 / 64);
  const col = AV_COLORS[Math.floor(id / AV_PAT)], pat = id % AV_PAT;
  const alt = ['#ffffff', '#ffd23f', '#1b1b1b'][Math.floor(id / AV_PAT) % 3 === 2 ? 2 : pat % 2];
  x.save(); x.beginPath(); x.arc(32, 33, 28, 0, 7); x.clip();
  x.fillStyle = col; x.fillRect(0, 0, 64, 64);
  x.fillStyle = col === '#f1f1f1' || col === '#ffbe0b' ? '#e63946' : alt;
  if (pat === 1) x.fillRect(27, 0, 10, 64);
  if (pat === 2) { x.fillRect(18, 0, 6, 64); x.fillRect(40, 0, 6, 64); }
  if (pat === 3) x.fillRect(32, 0, 32, 64);
  if (pat === 4) { x.beginPath(); x.moveTo(32, 2); x.lineTo(46, 22); x.lineTo(18, 22); x.closePath(); x.fill(); }
  if (pat === 5) for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) x.fillRect(i * 8, j * 7, 8, 7);
  x.restore();
  x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.arc(32, 33, 28, 0.2, Math.PI - 0.2); x.fill();
  // visera
  x.fillStyle = '#1d2433'; x.beginPath(); x.moveTo(10, 30); x.quadraticCurveTo(32, 22, 54, 30); x.lineTo(52, 42); x.quadraticCurveTo(32, 36, 12, 42); x.closePath(); x.fill();
  x.fillStyle = 'rgba(140,200,255,.55)'; x.beginPath(); x.moveTo(14, 31); x.quadraticCurveTo(24, 27, 30, 27); x.lineTo(28, 31); x.quadraticCurveTo(20, 32, 15, 35); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(22, 15, 8, 4, -0.5, 0, 7); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.beginPath(); x.arc(32, 33, 28, 0, 7); x.stroke();
  const u = c.toDataURL(); avCache.set(id, u); return u;
}
