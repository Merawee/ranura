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
// Rarezas: solo cambian el precio, el marco en el garaje y, los legendarios, un aura y su estela.
// 2026-12-04, a petición del usuario: 6 rarezas, por precio (ver `tier` más abajo). El orden importa (garaje y ruleta).
export const RARITY = {
  comun: { name: 'Común', col: '#9fd0ff' },
  especial: { name: 'Especial', col: '#80ed99' },
  super: { name: 'Super especial', col: '#4cc9f0' },
  epico: { name: 'Épico', col: '#c77dff' },
  mitico: { name: 'Mítico', col: '#ff5d8f' },
  legend: { name: 'Legendario', col: '#ffd23f' },
  // 2026-12-04: por encima de todo, solo con diamantes (nunca en ruleta, cofres, ofertas, pase ni premios)
  diamante: { name: 'Diamante', col: '#7df9ff' },
};
export const RAR_ORDER = Object.keys(RARITY).filter((r) => r !== 'diamante');   // rarezas que se venden con oro/rosas
export const VEH = [];
// Los 48 primeros conservan su id (se guarda en scores.car y en el garaje de cada jugador):
// nunca reordenar; los nuevos van siempre al final. Precios ×4 desde el 2026-12-03 y −20 % (×0,8) desde esa misma noche.
for (const c of CATS) DEF[c.id].forEach(([name, c1, c2, c3, price0], v) => {
  const odd = ['duck', 'bug', 'toaster', 'tub', 'ufo', 'cloud'][v];
  let trail = c.trail;
  if (c.id === 'rarezas') trail = ['wake', 'spark', 'smoke', 'bubbles', 'spark', 'rainbow'][v];
  const price = price0 > 0 ? Math.round(price0 * 4 * 0.8 / 10) * 10 : price0;
  const rar = price < 0 ? 'epico' : price0 * 4 > 1200 ? 'raro' : 'comun';
  VEH.push({ id: VEH.length, name, cat: c.id, shape: c.shape === 'odd' ? odd : c.shape, v, c1, c2, c3, price, trail, rar });
});
CATS.push({ id: 'leyendas', name: 'Leyendas', shape: 'odd', trail: 'stars' });
// [categoría, nombre, forma, variante, color1, color2, color3, precio, rareza, estela, aura]
const MORE = [
  ['clasicos', 'Ranchera', 'car', 3, '#8d5524', '#f3e9dc', '#3e2723', 2600, 'raro'],
  ['clasicos', 'Taxi Ámbar', 'car', 1, '#ffc300', '#1b1b1b', '#000814', 2800, 'raro'],
  ['bolidos', 'Kart Neón', 'formula', 0, '#39ff14', '#ff00e5', '#111111', 2600, 'raro'],
  ['bolidos', 'Flecha Plata', 'formula', 4, '#c0c7d1', '#e63946', '#1b263b', 3200, 'epico'],
  ['todoterreno', 'Safari', 'truck', 1, '#e9c46a', '#2a9d8f', '#264653', 2600, 'raro'],
  ['todoterreno', 'Quitanieves', 'truck', 5, '#ff7b00', '#ffffff', '#1b1b1b', 3000, 'epico'],
  ['motos', 'Trail', 'bike', 1, '#4361ee', '#ffd60a', '#14213d', 2600, 'raro'],
  ['motos', 'Gran Turismo', 'bike', 4, '#9d0208', '#f1faee', '#370617', 3000, 'epico'],
  ['lanchas', 'Pesquero', 'boat', 0, '#6a994e', '#f2e8cf', '#386641', 2600, 'raro'],
  ['lanchas', 'Hidrodeslizador', 'boat', 3, '#2ec4b6', '#ff9f1c', '#011627', 2800, 'raro'],
  ['aviones', 'Correo Aéreo', 'plane', 0, '#d62828', '#fcbf49', '#003049', 2800, 'raro'],
  ['aviones', 'Caza', 'plane', 5, '#495057', '#adb5bd', '#e63946', 3400, 'epico'],
  ['naves', 'Sonda', 'ship', 0, '#ffbe0b', '#3a0ca3', '#10002b', 3000, 'raro'],
  ['naves', 'Fragata', 'ship', 5, '#8338ec', '#3a86ff', '#0b090a', 3400, 'epico'],
  ['rarezas', 'Sandía', 'bug', 1, '#2d6a4f', '#e63946', '#000000', 2600, 'raro'],
  ['rarezas', 'Ovni Rosa', 'ufo', 4, '#ff85a1', '#ffc2d1', '#fb6f92', 3200, 'epico'],
  // legendarios: se compran muy caros o se ganan con la liga semanal
  ['clasicos', 'Cupé Dorado', 'car', 2, '#ffd700', '#fff3b0', '#b8860b', 15000, 'legend', 'stars', '#ffd700'],
  ['clasicos', 'Clásico Cromo', 'car', 1, '#e0e6ed', '#7f8c9b', '#2c3e50', 16000, 'legend', 'rainbow', '#bde0fe'],
  ['clasicos', 'Escarabajo Real', 'car', 5, '#6a0dad', '#ffd700', '#2b0040', 17000, 'legend', 'stars', '#c77dff'],
  ['bolidos', 'Fórmula Sol', 'formula', 3, '#ffb703', '#fb8500', '#3d1c00', 18000, 'legend', 'flame', '#ffb703'],
  ['bolidos', 'Sombra Turquesa', 'formula', 4, '#111111', '#00f5d4', '#000000', 19000, 'legend', 'stars', '#00f5d4'],
  ['bolidos', 'Hiper Oro', 'formula', 5, '#ffd700', '#111111', '#b8860b', 20000, 'legend', 'stars', '#ffd700'],
  ['todoterreno', 'Buggy Dorado', 'truck', 0, '#ffd700', '#5c4400', '#fff3b0', 15000, 'legend', 'stars', '#ffd700'],
  ['todoterreno', 'Camión Titán', 'truck', 5, '#2b2d42', '#ffd700', '#8d99ae', 17000, 'legend', 'stars', '#ffd23f'],
  ['todoterreno', 'Monstruo de Lava', 'truck', 4, '#3d0c02', '#ff4800', '#ffba08', 18000, 'legend', 'flame', '#ff4800'],
  ['motos', 'Moto Áurea', 'bike', 2, '#ffd700', '#1b1b1b', '#fff3b0', 15000, 'legend', 'stars', '#ffd700'],
  ['motos', 'Moto Relámpago', 'bike', 4, '#00b4d8', '#ffffff', '#ffd60a', 16000, 'legend', 'stars', '#4cc9f0'],
  ['motos', 'Chopper Infernal', 'bike', 3, '#1b1b1b', '#ff4800', '#ffba08', 17000, 'legend', 'flame', '#ff4800'],
  ['lanchas', 'Velero Arcoíris', 'boat', 2, '#ffffff', '#ff5d8f', '#4cc9f0', 15000, 'legend', 'rainbow', '#ff5d8f'],
  ['lanchas', 'Lancha Abisal', 'boat', 3, '#03045e', '#00f5d4', '#000814', 16000, 'legend', 'bubbles', '#00f5d4'],
  ['lanchas', 'Yate Imperial', 'boat', 5, '#ffd700', '#ffffff', '#7b5800', 20000, 'legend', 'stars', '#ffd700'],
  ['aviones', 'Barón Escarlata', 'plane', 2, '#c1121f', '#1b1b1b', '#fdf0d5', 16000, 'legend', 'flame', '#ff4d5a'],
  ['aviones', 'Avión Aurora', 'plane', 4, '#7209b7', '#4cc9f0', '#f72585', 17000, 'legend', 'rainbow', '#c77dff'],
  ['aviones', 'Jet Dorado', 'plane', 5, '#ffd700', '#b8860b', '#fff3b0', 20000, 'legend', 'stars', '#ffd700'],
  ['naves', 'Cohete Solar', 'ship', 4, '#ffba08', '#d00000', '#370617', 19000, 'legend', 'flame', '#ffba08'],
  ['naves', 'Nave Nova', 'ship', 3, '#ffffff', '#ffd700', '#14213d', 22000, 'legend', 'stars', '#fff3b0'],
  ['naves', 'Crucero Galáctico', 'ship', 5, '#240046', '#c77dff', '#e0aaff', 24000, 'legend', 'stars', '#c77dff'],
  ['rarezas', 'Nube Arcoíris', 'cloud', 5, '#ffffff', '#ffc8dd', '#ff5d8f', 16000, 'legend', 'rainbow', '#ffc8dd'],
  ['rarezas', 'Pato de Oro', 'duck', 0, '#ffd700', '#ff8800', '#1b1b1b', 18000, 'legend', 'stars', '#ffd700'],
  ['rarezas', 'Ovni Dorado', 'ufo', 4, '#ffd700', '#fff3b0', '#b8860b', 20000, 'legend', 'stars', '#ffd700'],
  ['leyendas', 'Bólido de Fuego', 'hotrod', 0, '#b5179e', '#ffba08', '#1b1b1b', 22000, 'legend', 'flame', '#ff7b00'],
  ['leyendas', 'Aerodeslizador', 'hover', 0, '#e0fbfc', '#3a86ff', '#14213d', 22000, 'legend', 'stars', '#00f5d4'],
  ['leyendas', 'Limusina Real', 'limo', 0, '#1b1b1b', '#ffd700', '#3c096c', 23000, 'legend', 'stars', '#ffd700'],
  ['leyendas', 'Tiburón', 'shark', 0, '#5c7c99', '#dbe7f0', '#2b3d4f', 23000, 'legend', 'wake', '#4cc9f0'],
  ['leyendas', 'Fénix', 'phoenix', 0, '#ff4800', '#ffba08', '#ffe66d', 25000, 'legend', 'flame', '#ff7b00'],
  ['leyendas', 'Dragón', 'dragon', 0, '#2d6a4f', '#52b788', '#ffd60a', 25000, 'legend', 'flame', '#7dff9a'],
  // 2026-12-04: legendarios nuevos (ids 94–101)
  ['leyendas', 'Dragón de Hielo', 'dragon', 0, '#caf0f8', '#48cae4', '#ffffff', 27000, 'legend', 'stars', '#90e0ef'],
  ['leyendas', 'Fénix Azul', 'phoenix', 0, '#3a86ff', '#00f5d4', '#ffffff', 27000, 'legend', 'flame', '#4cc9f0'],
  ['leyendas', 'Tiburón Dorado', 'shark', 0, '#ffd700', '#fff3b0', '#7b5800', 26000, 'legend', 'wake', '#ffd700'],
  ['leyendas', 'Limusina Neón', 'limo', 0, '#10002b', '#ff00e5', '#39ff14', 25000, 'legend', 'spark', '#ff00e5'],
  ['leyendas', 'Hot Rod Cromado', 'hotrod', 0, '#e0e6ed', '#ff4800', '#2c3e50', 25000, 'legend', 'flame', '#bde0fe'],
  ['leyendas', 'Aerodeslizador Real', 'hover', 0, '#3c096c', '#ffd700', '#e0aaff', 26000, 'legend', 'stars', '#ffd700'],
  ['naves', 'Estrella Oscura', 'ship', 4, '#000000', '#7b2cbf', '#e0aaff', 28000, 'legend', 'stars', '#9d4edd'],
  ['bolidos', 'Fórmula Arcoíris', 'formula', 5, '#ffffff', '#ff5d8f', '#4cc9f0', 26000, 'legend', 'rainbow', '#ff5d8f'],
];
for (const [cat, name, shape, v, c1, c2, c3, price, rar, trail, aura] of MORE) {
  VEH.push({ id: VEH.length, name, cat, shape, v, c1, c2, c3, price: price > 0 ? Math.round(price * 0.8 / 10) * 10 : price, rar, leg: rar === 'legend', aura,
    trail: trail || CATS.find((c) => c.id === cat).trail });
}
// Rareza según el precio (solo cambia el marco, la ruleta y el orden; nunca el id ni la física)
for (const v of VEH) {
  if (v.leg) v.rar = v.price <= 14400 ? 'mitico' : 'legend';
  else if (v.price < 0) v.rar = 'epico';
  else v.rar = v.price <= 960 ? 'comun' : v.price <= 1600 ? 'especial' : v.price <= 2240 ? 'super' : 'epico';
}
// ---------- vehículos de DIAMANTE (2026-12-04, a petición del usuario: «que lo de diamantes sea más exclusivo») ----------
// Solo se compran con diamantes (gems) en 💎 EXCLUSIVOS. price -2 = no se venden con oro, no salen en la ruleta,
// cofres, ofertas, pase ni premios. Formas propias (crystal, shard, orb), aura prismática y estela de diamante propia.
// Ids 102–107: nunca reordenar.
CATS.push({ id: 'diamante', name: 'Diamante', shape: 'crystal', trail: 'dia_prisma' });
// [nombre, forma, variante, color1, color2, color3, diamantes, estela]
const DIA = [
  ['Prisma', 'crystal', 0, '#bdf3ff', '#7df9ff', '#ffffff', 35, 'dia_prisma'],
  ['Rubí Imperial', 'crystal', 1, '#ff2d55', '#ff8fab', '#ffe0e8', 45, 'dia_rubi'],
  ['Esquirla', 'shard', 0, '#e0aaff', '#9d4edd', '#ffffff', 40, 'dia_aurora'],
  ['Esmeralda Estelar', 'shard', 1, '#2dff9b', '#00b37a', '#eafff5', 50, 'dia_galaxia'],
  ['Corazón de Diamante', 'orb', 0, '#e8fbff', '#9be7ff', '#ffffff', 60, 'dia_cristal'],
  ['Ónix Eterno', 'orb', 1, '#1b1035', '#c77dff', '#ffd700', 75, 'dia_eclipse'],
];
for (const [name, shape, v, c1, c2, c3, gems, trail] of DIA)
  VEH.push({ id: VEH.length, name, cat: 'diamante', shape, v, c1, c2, c3, price: -2, gems, dia: true, rar: 'diamante', trail, aura: c2 });
// ---------- 2026-12-17, a petición del usuario: 10 más de cada rareza y 20 legendarios (ids 108–187) ----------
// Precio final (sin el ×0,8 de MORE); la rareza sale del precio como siempre. Formas nuevas: bus, heli, sub, snail,
// manta (legendaria) y prism (diamante). Solo estéticos. Nunca reordenar: los próximos, detrás.
// [categoría, nombre, forma, variante, color1, color2, color3, precio, estela, aura (míticos y legendarios)]
const NEW = [
  // comunes
  ['clasicos', 'Utilitario', 'car', 0, '#4ea8de', '#ffffff', '#1b3a57', 560],
  ['clasicos', 'Autobús Escolar', 'bus', 0, '#ffc300', '#1b1b1b', '#3a3a3a', 720],
  ['bolidos', 'Kart Limón', 'formula', 0, '#d4f000', '#2b2d42', '#1b1b1b', 600],
  ['todoterreno', 'Quad', 'truck', 0, '#ff6b35', '#1b1b1b', '#f7c59f', 640],
  ['motos', 'Ciclomotor', 'bike', 1, '#90be6d', '#ffffff', '#277da1', 560],
  ['lanchas', 'Kayak', 'boat', 0, '#f94144', '#ffd166', '#073b4c', 600],
  ['aviones', 'Avioneta Escuela', 'plane', 0, '#f8961e', '#ffffff', '#264653', 760],
  ['naves', 'Cápsula', 'ship', 0, '#e9ecef', '#4361ee', '#212529', 880],
  ['rarezas', 'Caracol', 'snail', 0, '#c9a227', '#7f5539', '#ffe8d6', 720, 'gotas'],
  ['aviones', 'Helicóptero', 'heli', 0, '#e63946', '#f1faee', '#1d3557', 960],
  // especiales
  ['clasicos', 'Autobús Urbano', 'bus', 1, '#2a9d8f', '#e9f5db', '#264653', 1200],
  ['clasicos', 'Coche Patrulla', 'car', 1, '#ffffff', '#1d3557', '#e63946', 1360],
  ['bolidos', 'Fórmula Verde', 'formula', 2, '#2b9348', '#ffd60a', '#081c15', 1280],
  ['todoterreno', 'Pick-up', 'truck', 1, '#9a031e', '#e0e0e0', '#2b2b2b', 1200],
  ['motos', 'Enduro', 'bike', 1, '#ffba08', '#1b1b1b', '#d00000', 1440],
  ['lanchas', 'Submarino Amarillo', 'sub', 0, '#ffd60a', '#ff8800', '#1b1b1b', 1520, 'bubbles'],
  ['aviones', 'Heli Rescate', 'heli', 1, '#ff7b00', '#ffffff', '#1b1b1b', 1600],
  ['naves', 'Explorador', 'ship', 1, '#90e0ef', '#0077b6', '#03045e', 1400],
  ['rarezas', 'Caracol Turbo', 'snail', 1, '#80ed99', '#38a3a5', '#22577a', 1360, 'neon_verde'],
  ['rarezas', 'Patito Azul', 'duck', 0, '#4cc9f0', '#ff8800', '#1b1b1b', 1120, 'wake'],
  // super especiales
  ['clasicos', 'Muscle Car', 'car', 2, '#d00000', '#ffffff', '#111111', 1840],
  ['bolidos', 'Monoplaza Noche', 'formula', 3, '#14213d', '#fca311', '#000000', 2000],
  ['todoterreno', 'Grúa', 'truck', 5, '#ffd000', '#1b1b1b', '#3a3a3a', 1760],
  ['motos', 'Café Racer', 'bike', 2, '#6f1d1b', '#ffe6a7', '#432818', 1920],
  ['lanchas', 'Submarino Militar', 'sub', 1, '#4a5759', '#b0c4b1', '#1b1b1b', 2080, 'bubbles'],
  ['aviones', 'Heli Turbo', 'heli', 1, '#7209b7', '#f72585', '#10002b', 2240],
  ['naves', 'Interceptor', 'ship', 3, '#ef233c', '#2b2d42', '#edf2f4', 2160],
  ['rarezas', 'Bañera Pirata', 'tub', 0, '#5c3d2e', '#4cc9f0', '#1b1b1b', 1840, 'wake'],
  ['clasicos', 'Autobús de Dos Pisos', 'bus', 2, '#c1121f', '#fdf0d5', '#003049', 1920],
  ['lanchas', 'Lancha Patrulla', 'boat', 3, '#003566', '#ffd60a', '#000814', 1680],
  // épicos
  ['clasicos', 'Clásico Medianoche', 'car', 3, '#0b132b', '#5bc0be', '#1c2541', 2560],
  ['bolidos', 'GT Carbono', 'formula', 4, '#1b1b1b', '#e63946', '#6c757d', 2880],
  ['todoterreno', 'Monstruo Tóxico', 'truck', 4, '#70e000', '#1b1b1b', '#9ef01a', 2720, 'toxico'],
  ['motos', 'Moto Neón', 'bike', 4, '#10002b', '#00f5d4', '#f72585', 2800, 'neon_cian'],
  ['lanchas', 'Submarino Abisal', 'sub', 1, '#03045e', '#00b4d8', '#caf0f8', 3040, 'bubbles'],
  ['aviones', 'Heli Furtivo', 'heli', 0, '#2b2d42', '#8d99ae', '#000000', 2960],
  ['naves', 'Destructor', 'ship', 5, '#3c096c', '#ff6d00', '#10002b', 3200],
  ['rarezas', 'Caracol Galáctico', 'snail', 1, '#3a0ca3', '#f72585', '#4cc9f0', 2640, 'galaxia'],
  ['clasicos', 'Autobús Fiesta', 'bus', 1, '#ff5d8f', '#ffd60a', '#7b2cbf', 2480, 'confeti'],
  ['rarezas', 'Tostadora Cromada', 'toaster', 0, '#e0e6ed', '#7f8c9b', '#ffba08', 2400, 'spark'],
  // míticos
  ['clasicos', 'Taxi de Oro', 'car', 1, '#ffd700', '#1b1b1b', '#b8860b', 12000, 'oro', '#ffd700'],
  ['bolidos', 'Kart Infernal', 'formula', 0, '#1b1b1b', '#ff4800', '#ffba08', 12400, 'infierno', '#ff4800'],
  ['todoterreno', 'Rally Polar', 'truck', 2, '#ffffff', '#48cae4', '#03045e', 12800, 'escarcha', '#90e0ef'],
  ['motos', 'Moto Fantasma', 'bike', 4, '#e0e1dd', '#778da9', '#0d1b2a', 13200, 'fantasmas', '#e0e1dd'],
  ['lanchas', 'Submarino Kraken', 'sub', 1, '#5a189a', '#ff6d00', '#240046', 13600, 'abismo', '#9d4edd'],
  ['aviones', 'Heli Real', 'heli', 1, '#3c096c', '#ffd700', '#e0aaff', 14000, 'aurora', '#ffd700'],
  ['naves', 'Cometa Azul', 'ship', 2, '#4cc9f0', '#ffffff', '#03045e', 14400, 'cometa', '#4cc9f0'],
  ['rarezas', 'Caracol Dorado', 'snail', 0, '#ffd700', '#b8860b', '#fff3b0', 12800, 'oro', '#ffd700'],
  ['clasicos', 'Autobús Arcoíris', 'bus', 0, '#ffffff', '#ff5d8f', '#4cc9f0', 13200, 'arco_doble', '#ff5d8f'],
  ['rarezas', 'Nube Tormenta', 'cloud', 0, '#adb5bd', '#495057', '#ffd60a', 13600, 'tormenta', '#ffd60a'],
  // legendarios (20)
  ['leyendas', 'Manta Celeste', 'manta', 0, '#4cc9f0', '#caf0f8', '#03045e', 22000, 'aurora', '#4cc9f0'],
  ['leyendas', 'Manta Infernal', 'manta', 1, '#370617', '#ff4800', '#ffba08', 23000, 'infierno', '#ff4800'],
  ['leyendas', 'Dragón Negro', 'dragon', 0, '#111111', '#5a189a', '#ff006e', 26000, 'agujero', '#9d4edd'],
  ['leyendas', 'Fénix Dorado', 'phoenix', 0, '#ffd700', '#ffb703', '#fff3b0', 27000, 'fenix', '#ffd700'],
  ['leyendas', 'Dragón de Jade', 'dragon', 0, '#2d6a4f', '#95d5b2', '#ffd700', 25000, 'selva', '#52b788'],
  ['leyendas', 'Tiburón Fantasma', 'shark', 0, '#e0e1dd', '#ffffff', '#778da9', 24000, 'fantasmas', '#e0e1dd'],
  ['leyendas', 'Fénix Violeta', 'phoenix', 0, '#7b2cbf', '#c77dff', '#ff5d8f', 26000, 'planetas', '#c77dff'],
  ['leyendas', 'Limusina Galáctica', 'limo', 0, '#10002b', '#7b2cbf', '#4cc9f0', 24000, 'galaxia', '#7b2cbf'],
  ['leyendas', 'Hot Rod Infernal', 'hotrod', 0, '#1b1b1b', '#ff0054', '#ffbd00', 23000, 'infierno', '#ff0054'],
  ['leyendas', 'Aerodeslizador Solar', 'hover', 0, '#ffba08', '#ff4800', '#370617', 24000, 'fenix', '#ffba08'],
  ['clasicos', 'Cupé Eclipse', 'car', 2, '#0d0221', '#ffd23f', '#3a0ca3', 18000, 'rayo_divino', '#ffd23f'],
  ['bolidos', 'Fórmula Unicornio', 'formula', 5, '#ffffff', '#ff99c8', '#a0c4ff', 21000, 'unicornio', '#ff99c8'],
  ['todoterreno', 'Monstruo Real', 'truck', 4, '#3c096c', '#ffd700', '#10002b', 19000, 'corona', '#ffd700'],
  ['motos', 'Moto Rayo Divino', 'bike', 4, '#fff3b0', '#ffd60a', '#ffffff', 20000, 'rayo_divino', '#fff3b0'],
  ['lanchas', 'Yate del Magnate', 'boat', 5, '#1b4332', '#ffd700', '#ffffff', 22000, 'billetes', '#80ed99'],
  ['aviones', 'Jet Arcoíris', 'plane', 5, '#ffffff', '#ff5d8f', '#4cc9f0', 21000, 'arco_neon', '#ff5d8f'],
  ['naves', 'Nave Planetaria', 'ship', 5, '#03045e', '#ffd60a', '#4cc9f0', 25000, 'planetas', '#4cc9f0'],
  ['rarezas', 'Ovni Unicornio', 'ufo', 4, '#ffc8dd', '#cdb4db', '#a2d2ff', 20000, 'unicornio', '#ffc8dd'],
  ['lanchas', 'Submarino Real', 'sub', 0, '#ffd700', '#3a0ca3', '#fff3b0', 19000, 'abismo', '#ffd700'],
  ['aviones', 'Heli Dorado', 'heli', 0, '#ffd700', '#1b1b1b', '#fff3b0', 18000, 'oro', '#ffd700'],
];
for (const [cat, name, shape, v, c1, c2, c3, price, trail, aura] of NEW) {
  const leg = price >= 12000;
  const rar = leg ? (price <= 14400 ? 'mitico' : 'legend') : price <= 960 ? 'comun' : price <= 1600 ? 'especial' : price <= 2240 ? 'super' : 'epico';
  VEH.push({ id: VEH.length, name, cat, shape, v, c1, c2, c3, price, rar, leg, aura: leg ? aura : undefined, trail: trail || CATS.find((c) => c.id === cat).trail });
}
// 10 de diamante más (2026-12-17): [nombre, forma, variante, color1, color2, color3, diamantes, estela]
const DIA2 = [
  ['Zafiro Real', 'crystal', 0, '#1e40ff', '#7da2ff', '#e0e8ff', 50, 'dia_cristal'],
  ['Amatista', 'crystal', 1, '#9d4edd', '#e0aaff', '#ffffff', 45, 'dia_aurora'],
  ['Topacio', 'shard', 0, '#ffb703', '#ffe066', '#fff8e1', 45, 'dia_prisma'],
  ['Aguamarina', 'shard', 1, '#48cae4', '#ade8f4', '#ffffff', 55, 'dia_cristal'],
  ['Ópalo de Fuego', 'orb', 0, '#ff6d00', '#ffb4a2', '#fff1e6', 60, 'dia_rubi'],
  ['Perla Negra', 'orb', 1, '#14121b', '#b8b8d1', '#ffffff', 70, 'dia_eclipse'],
  ['Prisma Lunar', 'prism', 0, '#e0fbfc', '#98c1d9', '#ffffff', 55, 'dia_galaxia'],
  ['Prisma Solar', 'prism', 1, '#ffd23f', '#ff7b00', '#fff3b0', 65, 'dia_rubi'],
  ['Esmeralda Real', 'crystal', 1, '#00b37a', '#2dff9b', '#eafff5', 80, 'dia_galaxia'],
  ['Diamante Supremo', 'prism', 1, '#ffffff', '#7df9ff', '#ffd700', 90, 'dia_eclipse'],
];
for (const [name, shape, v, c1, c2, c3, gems, trail] of DIA2)
  VEH.push({ id: VEH.length, name, cat: 'diamante', shape, v, c1, c2, c3, price: -2, gems, dia: true, rar: 'diamante', trail, aura: c2 });
export const DIAS = VEH.filter((x) => x.dia);
export const FREE = VEH.filter((x) => x.price === 0).map((x) => x.id);
export const wheeled = (veh) => ['car', 'formula', 'truck', 'bike', 'toaster', 'hotrod', 'limo', 'bus'].includes(veh.shape);
export const LEGS = VEH.filter((x) => x.leg);

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fillRR(ctx, x, y, w, h, r, c) { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); }
function el(ctx, x, y, a, b, c, rot = 0) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, 7); ctx.fill(); }
function pg(ctx, c, ...p) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
const TIRE0 = '#16171a', GLASS0 = '#1f2a3a', SHINE = 'rgba(255,255,255,.35)';
let TIRE = TIRE0, GLASS = GLASS0;   // se cambian al dibujar un vehículo personalizado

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
  // ---- leyendas ----
  hotrod(ctx, k) {
    fillRR(ctx, -12, -9.5, 8, 4.5, 1.5, TIRE); fillRR(ctx, -12, 5, 8, 4.5, 1.5, TIRE);
    fillRR(ctx, 7, -7.5, 4.5, 2.6, 1, TIRE); fillRR(ctx, 7, 4.9, 4.5, 2.6, 1, TIRE);
    fillRR(ctx, -13, -5.5, 27, 11, 3.5, k.c1);
    pg(ctx, k.c2, 14, 0, 8, -4.6, 3, -2.2, 5, -1, 0, 0, 5, 1, 3, 2.2, 8, 4.6);
    fillRR(ctx, 1, -2.2, 5, 4.4, 1, '#d9dde3'); ctx.fillStyle = '#7d848f'; ctx.fillRect(2, -1.4, 3, 0.7); ctx.fillRect(2, 0.7, 3, 0.7);
    fillRR(ctx, -10, -4.5, 8, 9, 2, GLASS); fillRR(ctx, -9, -3.5, 5.5, 7, 1.5, k.c3);
    ctx.fillStyle = '#fff6c9'; ctx.fillRect(13, -4.5, 1.2, 2); ctx.fillRect(13, 2.5, 1.2, 2);
  },
  hover(ctx, k, tm) {
    const g = 0.5 + 0.5 * Math.sin(tm * 8);
    el(ctx, 0, 0, 14.5, 9, `rgba(0,245,212,${0.18 + 0.22 * g})`);
    el(ctx, 0, 0, 13, 7.6, k.c3); el(ctx, 0, 0, 11.5, 6.3, k.c1);
    pg(ctx, k.c2, 12, 0, 4, -4.4, -8, -3.4, -8, 3.4, 4, 4.4);
    el(ctx, 3, 0, 3.6, 2.7, GLASS); el(ctx, 3.6, -0.9, 1.1, 0.8, SHINE);
    el(ctx, -10.5, 0, 2.4, 4.6, '#20242c');
    ctx.save(); ctx.translate(-10.5, 0); ctx.rotate(tm * 30); ctx.fillStyle = 'rgba(200,220,255,.5)'; ctx.fillRect(-0.6, -4, 1.2, 8); ctx.restore();
  },
  limo(ctx, k) {
    for (const [x, y] of [[-13, -7.5], [-13, 4.5], [9, -7.5], [9, 4.5]]) fillRR(ctx, x, y, 5, 3, 1, TIRE);
    fillRR(ctx, -16, -6.5, 32, 13, 3.5, k.c1);
    ctx.fillStyle = k.c2; ctx.fillRect(-15, -6.5, 30, 1.2); ctx.fillRect(-15, 5.3, 30, 1.2);
    fillRR(ctx, -10, -5, 17, 10, 2, GLASS); fillRR(ctx, -9, -4, 15, 8, 1.5, k.c3);
    pg(ctx, k.c2, 1, -2.4, 2.5, -1, 4, -2.4, 4, 2.4, 2.5, 1, 1, 2.4);
    ctx.fillStyle = k.c2; ctx.fillRect(15, -5, 1.2, 10);
    ctx.fillStyle = '#fff6c9'; ctx.fillRect(14.8, -4.8, 1.2, 2.2); ctx.fillRect(14.8, 2.6, 1.2, 2.2);
  },
  shark(ctx, k, tm) {
    const w = Math.sin(tm * 9) * 2.2;
    pg(ctx, k.c1, -10, 0, -17, -6 + w, -14.5, w * 0.4, -17, 6 + w);
    pg(ctx, k.c1, 3, -4, -3, -11, -1, -4); pg(ctx, k.c1, 3, 4, -3, 11, -1, 4);
    el(ctx, 0, 0, 13, 5, k.c1); pg(ctx, k.c1, 10, -3.4, 16, 0, 10, 3.4);
    el(ctx, 2, 0, 10, 2.2, k.c3);
    pg(ctx, k.c2, -2, 0, -7, -1.6, -8, 0, -7, 1.6);
    el(ctx, 10, -2.8, 0.9, 0.9, '#0b0b0b'); el(ctx, 10, 2.8, 0.9, 0.9, '#0b0b0b');
  },
  phoenix(ctx, k, tm) {
    const f = Math.sin(tm * 6) * 0.3 + 0.7;
    for (const s of [-1, 1]) {
      pg(ctx, k.c2, 3, s * 2, -1, s * 16 * f, -9, s * 14 * f, -5, s * 2);
      pg(ctx, k.c3, 1, s * 2, -2, s * 10 * f, -7, s * 9 * f, -4, s * 2);
    }
    pg(ctx, k.c2, -5, 0, -17, -6, -13, 0, -17, 6); pg(ctx, k.c3, -5, 0, -14, -2.5, -12, 0, -14, 2.5);
    el(ctx, 0, 0, 7.5, 3, k.c1); el(ctx, 7, 0, 3.2, 2.5, k.c1);
    pg(ctx, '#ffd60a', 9.6, -1.1, 13, 0, 9.6, 1.1);
    el(ctx, 8, -1.1, 0.7, 0.7, '#1b1b1b'); el(ctx, 8, 1.1, 0.7, 0.7, '#1b1b1b');
  },
  dragon(ctx, k, tm) {
    const f = Math.sin(tm * 7) * 0.35 + 0.65;
    for (const s of [-1, 1]) {
      pg(ctx, k.c2, 3, s * 2, -3, s * 15 * f, -7, s * 11 * f, -11, s * 12 * f, -7, s * 2);
      ctx.strokeStyle = k.c1; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(1, s * 2); ctx.lineTo(-3, s * 15 * f); ctx.moveTo(-2, s * 2); ctx.lineTo(-7, s * 11 * f); ctx.stroke();
    }
    pg(ctx, k.c1, -7, -2.2, -18, 0, -7, 2.2); pg(ctx, k.c3, -16, 0, -20, -2.5, -19, 0, -20, 2.5);
    el(ctx, -1, 0, 9, 3.6, k.c1); el(ctx, 9, 0, 4, 2.8, k.c1); pg(ctx, k.c1, 12, -1.6, 15.5, 0, 12, 1.6);
    for (const x of [-6, -3, 0, 3]) pg(ctx, k.c3, x + 1, 0, x - 1, -1.1, x - 1, 1.1);
    pg(ctx, k.c3, 8, -2.2, 5.5, -5, 7, -1.6); pg(ctx, k.c3, 8, 2.2, 5.5, 5, 7, 1.6);
    el(ctx, 10.5, -1.4, 0.8, 0.8, '#ff3b30'); el(ctx, 10.5, 1.4, 0.8, 0.8, '#ff3b30');
  },
  // --- formas de diamante: carrocería de facetas (triángulos con luz y sombra encima del color) ---
  crystal(ctx, k, tm) {   // hiperdeportivo tallado
    for (const [x, y] of [[-9, -7], [-9, 4.6], [5, -7], [5, 4.6]]) fillRR(ctx, x, y, 5, 2.4, 1, TIRE);
    const P = [13, 0, 8, -6, -4, -6.5, -12, -4, -12, 4, -4, 6.5, 8, 6];
    pg(ctx, k.c1, ...P);
    facets(ctx, [0, 0], P, tm, k.id);
    pg(ctx, k.c3, 6, 0, 1, -3, -5, -2.4, -5, 2.4, 1, 3);       // cabina de cristal
    pg(ctx, 'rgba(255,255,255,.55)', 5, -0.4, 1, -2.4, -2, -1.4);
    if (k.v === 1) { ctx.fillStyle = k.c2; ctx.fillRect(-12, -1, 25, 2); }
    pg(ctx, k.c2, -12, -6, -15, -7.5, -15, 7.5, -12, 6);         // alerón
  },
  shard(ctx, k, tm) {     // nave en forma de esquirla
    pg(ctx, k.c2, -2, -3, -11, -12, -6, -3); pg(ctx, k.c2, -2, 3, -11, 12, -6, 3);
    const P = [15, 0, 3, -4.5, -10, -3, -13, 0, -10, 3, 3, 4.5];
    pg(ctx, k.c1, ...P);
    facets(ctx, [1, 0], P, tm, k.id);
    pg(ctx, k.c3, 9, 0, 3, -1.8, 1, 0, 3, 1.8);
    const f = 0.6 + 0.4 * Math.sin(tm * 18);
    pg(ctx, 'rgba(255,255,255,.85)', -13, 0, -13 - 5 * f, -1.5, -13 - 7 * f, 0, -13 - 5 * f, 1.5);
  },
  orb(ctx, k, tm) {       // diamante talla brillante, flotando y girando despacio
    const R = 10, n = 8, a0 = tm * 0.8, P = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i * Math.PI * 2) / n; P.push(Math.cos(a) * R, Math.sin(a) * R); }
    ctx.globalAlpha *= 0.9; pg(ctx, k.c2, ...P.map((q) => q * 1.08)); ctx.globalAlpha /= 0.9;
    pg(ctx, k.c1, ...P);
    facets(ctx, [0, 0], P, tm, k.id);
    const T = []; for (let i = 0; i < n; i++) { const a = a0 + Math.PI / n + (i * Math.PI * 2) / n; T.push(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5); }
    pg(ctx, k.c3, ...T); ctx.globalAlpha *= 0.5; pg(ctx, k.c2, ...T.map((q) => q * 0.6)); ctx.globalAlpha /= 0.5;
    if (k.v === 1) { ctx.strokeStyle = k.c3; ctx.lineWidth = 0.8; ctx.beginPath(); for (let i = 0; i <= n; i++) ctx.lineTo(P[(i % n) * 2], P[(i % n) * 2 + 1]); ctx.stroke(); }
  },
  // --- formas nuevas (2026-12-17) ---
  bus(ctx, k) {
    const L = k.v === 2 ? 30 : 28;
    for (const x of [-12, -3, 8]) { fillRR(ctx, x, -7.5, 5, 2.6, 1, TIRE); fillRR(ctx, x, 4.9, 5, 2.6, 1, TIRE); }
    fillRR(ctx, -L / 2, -6.5, L, 13, 2.5, k.c1);
    if (k.v === 2) fillRR(ctx, -L / 2 + 1, -5.5, L - 6, 11, 2, k.c3);   // piso de arriba
    ctx.fillStyle = GLASS; for (let x = -L / 2 + 3; x < L / 2 - 7; x += 4.2) { ctx.fillRect(x, -5.7, 3, 1.6); ctx.fillRect(x, 4.1, 3, 1.6); }
    fillRR(ctx, L / 2 - 4.5, -5, 3, 10, 1, GLASS);
    ctx.fillStyle = k.c2; ctx.fillRect(-L / 2 + 1, -0.8, L - 6, 1.6);
    if (k.v === 1) { ctx.fillStyle = k.c3; ctx.fillRect(-L / 2 + 2, -3, 3, 6); }
    ctx.fillStyle = '#fff6c9'; ctx.fillRect(L / 2 - 1, -5, 1, 2); ctx.fillRect(L / 2 - 1, 3, 1, 2);
  },
  heli(ctx, k, tm) {
    ctx.fillStyle = k.c2; ctx.fillRect(-16, -1, 12, 2);                  // cola
    ctx.save(); ctx.translate(-16, 0); ctx.rotate(tm * 30); ctx.fillStyle = 'rgba(40,40,40,.6)'; ctx.fillRect(-0.5, -3.5, 1, 7); ctx.restore();
    ctx.fillStyle = k.c3; ctx.fillRect(-4, -7, 11, 1); ctx.fillRect(-4, 6, 11, 1);   // patines
    el(ctx, 1, 0, 9, 5.5, k.c1); el(ctx, 5.5, 0, 3.8, 4, GLASS); el(ctx, 6.4, -1.3, 1.2, 0.9, SHINE);
    if (k.v === 1) { ctx.fillStyle = k.c2; ctx.fillRect(-5, -5.3, 2, 10.6); }
    ctx.save(); ctx.rotate(tm * 22); ctx.fillStyle = 'rgba(25,25,25,.5)';
    ctx.fillRect(-15, -0.9, 30, 1.8); ctx.fillRect(-0.9, -15, 1.8, 30); ctx.restore();
    el(ctx, 0, 0, 1.7, 1.7, k.c3);
  },
  sub(ctx, k, tm) {
    pg(ctx, k.c2, -11, 0, -16, -5.5, -16, 5.5);                          // timón
    el(ctx, 0, 0, 14, 5.5, k.c1);
    if (k.v === 1) { ctx.fillStyle = k.c3; ctx.fillRect(-11, -0.5, 22, 1); }
    for (const x of [-7, 7]) el(ctx, x, 0, 1.4, 1.4, GLASS);
    fillRR(ctx, -3, -2.6, 8, 5.2, 2.4, k.c2); el(ctx, 3, 0, 1, 1, k.c3);   // torreta y periscopio
    el(ctx, 4, -3.4, 1.5, 0.9, SHINE);
    ctx.save(); ctx.translate(-14.5, 0); ctx.rotate(tm * 14); ctx.fillStyle = k.c3; ctx.fillRect(-0.6, -3, 1.2, 6); ctx.restore();
  },
  snail(ctx, k, tm) {
    const w = Math.sin(tm * 4) * 0.6;
    el(ctx, 1, 0, 13, 4.2, k.c3); el(ctx, 12, 0, 3.4, 3, k.c3);          // cuerpo
    ctx.strokeStyle = k.c3; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(13, -1.5); ctx.lineTo(17, -3.5 + w); ctx.moveTo(13, 1.5); ctx.lineTo(17, 3.5 - w); ctx.stroke();
    el(ctx, 17, -3.5 + w, 0.9, 0.9, '#1b1b1b'); el(ctx, 17, 3.5 - w, 0.9, 0.9, '#1b1b1b');
    if (k.v === 1) pg(ctx, '#ff7b00', -9, -2, -15 - 3 * Math.abs(Math.sin(tm * 20)), 0, -9, 2);   // turbo
    el(ctx, -2, 0, 8.5, 8.5, k.c1);                                      // concha
    ctx.strokeStyle = k.c2; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let a = 0; a < 12; a += 0.3) { const r = 0.6 * a; ctx.lineTo(-2 + Math.cos(a + tm) * r, Math.sin(a + tm) * r); }
    ctx.stroke(); el(ctx, -4, -3, 2, 1.4, SHINE);
  },
  manta(ctx, k, tm) {     // legendaria: raya gigante que vuela batiendo las alas
    const f = 0.75 + 0.25 * Math.sin(tm * 5);
    ctx.strokeStyle = k.c1; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-13, Math.sin(tm * 6) * 3, -20, Math.sin(tm * 6 + 1) * 2); ctx.stroke();
    pg(ctx, k.c1, 10, 0, 4, -3, -2, -16 * f, -7, -12 * f, -6, 0, -7, 12 * f, -2, 16 * f, 4, 3);
    pg(ctx, k.c2, 7, 0, 2, -2, -2, -10 * f, -4, -7 * f, -4, 7 * f, -2, 10 * f, 2, 2);
    pg(ctx, k.c1, 9, -2.5, 13, -4, 10.5, -1); pg(ctx, k.c1, 9, 2.5, 13, 4, 10.5, 1);   // cuernos
    el(ctx, 7.5, -1.8, 0.8, 0.8, k.c3); el(ctx, 7.5, 1.8, 0.8, 0.8, k.c3);
    if (k.v === 1) for (const s of [-1, 1]) el(ctx, -2, s * 7 * f, 1.3, 1.3, k.c3);
  },
  prism(ctx, k, tm) {     // diamante: prisma triangular que flota con dos luces detrás
    const b = Math.sin(tm * 2) * 0.8, P = [14, 0, -10, -10 - b, -6, 0, -10, 10 + b];
    ctx.globalAlpha *= 0.9; pg(ctx, k.c2, ...P.map((q) => q * 1.1)); ctx.globalAlpha /= 0.9;
    pg(ctx, k.c1, ...P); facets(ctx, [1, 0], P, tm, k.id);
    pg(ctx, k.c3, 7, 0, 0, -2.4, -2, 0, 0, 2.4);
    const f = 0.6 + 0.4 * Math.sin(tm * 16);
    for (const s of [-1, 1]) el(ctx, -9, s * 8, 2 * f, 2 * f, k.v === 1 ? '#ffd23f' : '#ffffff');
  },
  cloud(ctx, k) { for (const [x, y, r] of [[-6, 0, 7], [2, -3, 7], [3, 4, 6.5], [9, 0, 5.5], [-11, 2, 4.5]]) el(ctx, x + 1, y + 1.5, r, r, k.c2); for (const [x, y, r] of [[-6, 0, 7], [2, -3, 7], [3, 4, 6.5], [9, 0, 5.5], [-11, 2, 4.5]]) el(ctx, x, y, r, r, k.c1); el(ctx, 7, -1.5, 0.9, 0.9, '#333'); el(ctx, 7, 1.8, 0.9, 0.9, '#333'); el(ctx, 9, 0, 1.6, 1, k.c3); },
};

// facetas: abanico de triángulos desde el centro c con luz/sombra alternas y un brillo que da la vuelta
function facets(ctx, c, P, tm, seed) {
  const n = P.length / 2, ga = ctx.globalAlpha, hit = (tm * 1.6 + seed * 0.3) % n;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, d = Math.min(Math.abs(i - hit), n - Math.abs(i - hit));
    ctx.globalAlpha = ga * (i % 2 ? 0.16 : 0.3);
    pg(ctx, i % 2 ? '#000' : '#fff', c[0], c[1], P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]);
    if (d < 1) { ctx.globalAlpha = ga * 0.6 * (1 - d); pg(ctx, '#fff', c[0], c[1], P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]); }
  }
  ctx.globalAlpha = ga;
}
// aura de los vehículos de diamante: anillo de colores que gira, rombos que orbitan y destellos
function diaAura(ctx, veh, alpha, tm) {
  const h = (tm * 90 + veh.id * 40) % 360, pu = 0.5 + 0.5 * Math.sin(tm * 3 + veh.id);
  ctx.save();
  ctx.globalAlpha = alpha * (0.22 + 0.14 * pu); ctx.fillStyle = veh.aura || '#7df9ff';
  ctx.beginPath(); ctx.ellipse(0, 0, 19 + 2 * pu, 12 + 1.5 * pu, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = alpha * 0.75; ctx.lineWidth = 1.3;
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `hsl(${(h + i * 60) % 360},100%,65%)`;
    const a = tm * 1.2 + (i * Math.PI) / 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 20 + 2 * pu, 13 + 1.5 * pu, 0, a, a + 0.8); ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const a = -tm * 2 + (i * Math.PI * 2) / 3, x = Math.cos(a) * 21, y = Math.sin(a) * 13, r = 1.8 + 0.6 * Math.sin(tm * 5 + i);
    ctx.globalAlpha = alpha; ctx.fillStyle = `hsl(${(h + i * 120) % 360},100%,80%)`;
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.3); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.3); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// sombra + vehículo. alpha para fantasmas.
export function drawVehicle(ctx, veh, x, y, ang, opts = {}) {
  const { alpha = 1, scale = 1, tm = 0, lift = 0, sil = false } = opts;
  ctx.save();
  ctx.translate(x, y); ctx.globalAlpha = alpha;
  const flying = ['plane', 'ship', 'ufo', 'cloud', 'dragon', 'phoenix', 'shard', 'orb', 'heli', 'manta', 'prism'].includes(veh.shape);
  const sh = (flying ? 8 : veh.shape === 'hover' ? 5 : 3) + lift;
  ctx.save(); ctx.translate(sh * 0.6, sh); ctx.rotate(ang); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 6.5, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.rotate(ang); ctx.scale(scale, scale);
  // aura de los legendarios: un halo que late y un destello que pasa
  if (veh.leg && !sil) {
    const pu = 0.5 + 0.5 * Math.sin(tm * 4 + veh.id);
    ctx.globalAlpha = alpha * (0.22 + 0.2 * pu); ctx.fillStyle = veh.aura;
    ctx.beginPath(); ctx.ellipse(0, 0, 17 + 2 * pu, 10 + 1.5 * pu, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = alpha;
  }
  if (veh.dia && !sil) diaAura(ctx, veh, alpha, tm);
  if (sil) { ctx.filter = 'brightness(0)'; ctx.globalAlpha = alpha * 0.35; }
  const xs = veh.xs || NOX;
  if (xs.includes(3) && !sil) { ctx.save(); ctx.globalAlpha = alpha * (0.35 + 0.15 * Math.sin(tm * 6)); ctx.fillStyle = veh.neon || veh.c2; ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, 7); ctx.fill(); ctx.restore(); }
  TIRE = veh.tire || TIRE0; GLASS = veh.glass || GLASS0;
  if (veh.paint && PAINT_MAP[veh.paint] && !sil) {   // pintura animada: solo cambia el color principal
    const pv = { ...veh, c1: paintColor(veh.paint, veh.c1, tm, veh.id) };
    (SHAPES[veh.shape] || SHAPES.car)(ctx, pv, tm);
    paintSparkle(ctx, veh.paint, tm, veh.id);
    ctx.globalAlpha = alpha;
  } else (SHAPES[veh.shape] || SHAPES.car)(ctx, veh, tm);
  TIRE = TIRE0; GLASS = GLASS0;
  if (!sil) for (const k of xs) if (k !== 3) drawExtra(ctx, veh, k, tm);
  if ((veh.leg || veh.dia) && !sil) {
    const s = (tm * (veh.dia ? 1.6 : 0.9) + veh.id * 0.37) % 1;
    if (s < 0.3) { const r = Math.sin((s / 0.3) * Math.PI) * 3.2, x = 9 - 18 * (s / 0.3), y = -3;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.3, y - r * 0.3); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.3, y + r * 0.3);
      ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.3); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.3, y - r * 0.3); ctx.closePath(); ctx.fill(); }
  }
  ctx.restore();
}

// ---------- personalización (2026-12-04) ----------
// store.cust[id] = { c1, c2, c3, x }: colores propios y un extra. Solo cambia el dibujo, nunca la física.
export const CUST_COLORS = ['#e63946', '#ff7b1c', '#ffbe0b', '#ffd60a', '#a7c957', '#2ec4a0', '#06d6a0', '#00b4d8', '#2667ff', '#3d348b',
  '#7b3fe4', '#c77dff', '#ff5d8f', '#f72585', '#6a040f', '#bc6c25', '#f1f1f1', '#8d99ae', '#495057', '#1b1b1b', '#d4af37', '#c0c0c0'];
// Extras: se pueden poner varios a la vez (índice 0 = antes «Nada», ya no se usa)
export const CUST_EXTRAS = ['Nada', 'Alerón', 'Dorsal', 'Neón', 'Llamas', 'Bandera', 'Faros', 'Corona', 'Rayas',
  'Toma de aire', 'Baca', 'Antena', 'Escapes', 'Estrellas', 'Rayo', 'Cuernos', 'Aleta', 'Sirena', 'Barra LED', 'Pegatina 7', 'Retrovisores'];
export const CUST_TIRES = ['#16171a', '#f1f1f1', '#e63946', '#2667ff', '#ffd23f', '#2ec4a0', '#ff5d8f', '#d4af37', '#c0c0c0'];
export const CUST_GLASS = ['#1f2a3a', '#0a0a0a', '#3a6ea5', '#7ec8e3', '#6a040f', '#2b9348', '#d4af37', '#7b3fe4', '#ff7b1c'];
export const CUST_TRAILS = [['', 'Original'], ['smoke', 'Humo'], ['dust', 'Polvo'], ['flame', 'Fuego'], ['spark', 'Chispas'], ['rainbow', 'Arcoíris'],
  ['bubbles', 'Burbujas'], ['stars', 'Estrellas'], ['contrail', 'Estela blanca'], ['wake', 'Espuma']];
const NOX = [];
export function customVeh(v, c) {
  if (!v || !c) return v;
  const xs = Array.isArray(c.x) ? c.x : c.x ? [c.x | 0] : NOX;   // antes un solo extra (número)
  return { ...v, c1: c.c1 || v.c1, c2: c.c2 || v.c2, c3: c.c3 || v.c3, xs, tire: c.tire, glass: c.glass, neon: c.neon, paint: c.paint,
    trail: c.trail || v.trail, aura: c.trail === 'stars' && !v.aura ? (c.c2 || v.c2) : v.aura };
}

// ---------- pinturas animadas (2026-12-04, sección «Exclusivos» de la tienda, se pagan con diamantes) ----------
// store.cust[id].paint = id de PAINTS; store.paints = las compradas. Solo cambian el color principal con el tiempo.
export const PAINTS = [
  { id: 'cromo', name: 'Cromo', gems: 3, desc: 'Brillo metálico que recorre el coche' },
  { id: 'holo', name: 'Holográfica', gems: 5, desc: 'Cambia de color según se mueve' },
  { id: 'arcoiris', name: 'Arcoíris', gems: 4, desc: 'Todos los colores, sin parar' },
  { id: 'oro', name: 'Oro líquido', gems: 6, desc: 'Dorado con destellos' },
  { id: 'neonp', name: 'Neón pulsante', gems: 4, desc: 'Late entre tu color y el blanco' },
  { id: 'galaxia', name: 'Galaxia', gems: 6, desc: 'Noche violeta con estrellas que parpadean' },
  { id: 'lava', name: 'Lava', gems: 5, desc: 'Rojo y naranja que hierven' },
  { id: 'hielo', name: 'Hielo', gems: 4, desc: 'Azul glacial con escarcha' },
];
export const PAINT_MAP = Object.fromEntries(PAINTS.map((p) => [p.id, p]));
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
const mix = (a, b, u) => rgb(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`;
// color principal de una pintura en el instante tm (segundos)
export function paintColor(id, base, tm, seed = 0) {
  const t = tm + seed * 0.7;
  switch (id) {
    case 'cromo': { const u = 0.5 + 0.5 * Math.sin(t * 3); return mix(hexRgb('#6b7280'), hexRgb('#f8fafc'), u * u); }
    case 'holo': return hsl(t * 70 + seed * 40, 90, 62);
    case 'arcoiris': return hsl(t * 160, 100, 55);
    case 'oro': { const u = 0.5 + 0.5 * Math.sin(t * 2.4); return mix(hexRgb('#b8860b'), hexRgb('#fff1a8'), u * u * u); }
    case 'neonp': { const u = 0.5 + 0.5 * Math.sin(t * 5); return mix(hexRgb(base), hexRgb('#ffffff'), u * 0.7); }
    case 'galaxia': { const u = 0.5 + 0.5 * Math.sin(t * 1.3); return mix(hexRgb('#1b1240'), hexRgb('#5b2a86'), u); }
    case 'lava': { const u = 0.5 + 0.5 * Math.sin(t * 4); return mix(hexRgb('#b91c1c'), hexRgb('#fb923c'), u); }
    case 'hielo': { const u = 0.5 + 0.5 * Math.sin(t * 2); return mix(hexRgb('#60a5fa'), hexRgb('#e0f2fe'), u); }
  }
  return base;
}
// destellos encima del coche para algunas pinturas (se dibuja tras la carrocería)
function paintSparkle(ctx, id, tm, seed) {
  if (id !== 'oro' && id !== 'galaxia' && id !== 'hielo') return;
  ctx.fillStyle = id === 'galaxia' ? '#ffffff' : id === 'oro' ? '#fffbe6' : '#f0f9ff';
  for (let i = 0; i < 5; i++) {
    const ph = (tm * 1.4 + i * 0.37 + seed * 0.11) % 1, a = Math.sin(ph * Math.PI);
    if (a <= 0) continue;
    const x = -8 + ((i * 7.3 + seed) % 16), y = -4 + ((i * 4.1 + seed * 2) % 8), r = 0.5 + 1.1 * a;
    ctx.globalAlpha = a * 0.9; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.35, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.35, y); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawExtra(ctx, v, k, tm) {
  ctx.save();
  if (k === 1) { ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-13, -4, 2, 1.2); ctx.fillRect(-13, 2.8, 2, 1.2); ctx.fillStyle = v.c3; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-16, -7.5, 3.5, 15, 1) : ctx.rect(-16, -7.5, 3.5, 15); ctx.fill(); }
  if (k === 2) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-1, 0, 3.6, 0, 7); ctx.fill(); ctx.fillStyle = '#1b1b1b'; ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(-1, 0); ctx.rotate(Math.PI / 2); ctx.fillText(String(1 + (v.id % 9)), 0, 0.3); ctx.restore(); }
  if (k === 4) { const f = 1 + 0.25 * Math.sin(tm * 30); for (const y of [-3, 3]) { ctx.fillStyle = '#ff7b1c'; ctx.beginPath(); ctx.moveTo(-12, y - 2); ctx.lineTo(-12 - 7 * f, y); ctx.lineTo(-12, y + 2); ctx.fill(); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(-12, y - 1); ctx.lineTo(-12 - 4 * f, y); ctx.lineTo(-12, y + 1); ctx.fill(); } }
  if (k === 5) { const w = Math.sin(tm * 8) * 1.2; ctx.strokeStyle = '#333'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6, -9); ctx.stroke(); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#1b1b1b' : '#ffffff'; ctx.fillRect(-6 - (i + 1) * 2.2, -9 + j * 2 + (i % 2 ? w * 0.4 : 0), 2.2, 2); } }
  if (k === 6) { ctx.globalAlpha = 0.28; ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(30, -9); ctx.lineTo(30, 9); ctx.lineTo(12, 4); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = '#fff6b0'; for (const y of [-3.5, 3.5]) { ctx.beginPath(); ctx.arc(11.5, y, 1.6, 0, 7); ctx.fill(); } }
  if (k === 7) { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#8a6a00'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(3, -4); ctx.lineTo(1, -2); ctx.lineTo(3, 0); ctx.lineTo(1, 2); ctx.lineTo(3, 4); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (k === 8) { ctx.fillStyle = v.c3; ctx.globalAlpha = 0.9; ctx.fillRect(-12, -4.5, 24, 1.3); ctx.fillRect(-12, 3.2, 24, 1.3); }
  if (k === 9) { ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.moveTo(6, -2.2); ctx.lineTo(10, -1.4); ctx.lineTo(10, 1.4); ctx.lineTo(6, 2.2); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#555'; ctx.fillRect(8.6, -1, 1, 2); }
  if (k === 10) { ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 0.9; ctx.strokeRect(-6, -4, 9, 8); for (const x of [-4, -1, 2]) { ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x, 4); ctx.stroke(); } ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-5, -2.5, 4, 3); }
  if (k === 11) { ctx.strokeStyle = '#222'; ctx.lineWidth = 0.6; const w = Math.sin(tm * 9) * 2; ctx.beginPath(); ctx.moveTo(-9, 4); ctx.quadraticCurveTo(-15, 5 + w, -20, 6 + w); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(-20, 6 + w, 0.9, 0, 7); ctx.fill(); }
  if (k === 12) { ctx.fillStyle = '#c0c0c0'; for (const y of [-3, 3]) { ctx.fillRect(-14.5, y - 0.9, 3, 1.8); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(-14.5, y, 0.7, 0, 7); ctx.fill(); ctx.fillStyle = '#c0c0c0'; } }
  if (k === 13) { ctx.fillStyle = v.c3; for (const [x, y] of [[-7, -3], [4, 3.2], [-2, 3.4]]) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.7 : 1.7, t = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + r * Math.cos(t), y + r * Math.sin(t)); } ctx.fill(); } }
  if (k === 14) { ctx.fillStyle = '#ffd60a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-8, s * 4.6); ctx.lineTo(-1, s * 3.6); ctx.lineTo(-2, s * 4.8); ctx.lineTo(7, s * 3.8); ctx.lineTo(0, s * 5.4); ctx.lineTo(1, s * 4.4); ctx.closePath(); ctx.fill(); } }
  if (k === 15) { ctx.fillStyle = '#f1e3c6'; ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 0.5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(9, s * 3); ctx.quadraticCurveTo(15, s * 6, 16, s * 9); ctx.quadraticCurveTo(12, s * 6, 8, s * 5); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  if (k === 16) { ctx.fillStyle = v.c1; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-3, -0.9); ctx.lineTo(-3, 0.9); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (k === 17) { const on = Math.floor(tm * 6) % 2; ctx.fillStyle = on ? '#ff1f3d' : '#5a0a14'; ctx.fillRect(-1, -2.6, 2.4, 2.4); ctx.fillStyle = on ? '#16325c' : '#2f7bff'; ctx.fillRect(-1, 0.2, 2.4, 2.4); ctx.globalAlpha = 0.25; ctx.fillStyle = on ? '#ff1f3d' : '#2f7bff'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); }
  if (k === 18) { ctx.fillStyle = '#222'; ctx.fillRect(3, -5, 1.6, 10); for (let i = 0; i < 4; i++) { ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(3.8, -3.8 + i * 2.5, 0.8, 0, 7); ctx.fill(); } }
  if (k === 19) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-9, -5.6, 5, 2.4); ctx.fillStyle = '#1b1b1b'; ctx.font = 'bold 2.6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('777', -6.5, -4.3); }
  if (k === 20) { ctx.fillStyle = v.c1; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 0.5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(4, s * 7, 1.6, 1, 0, 0, 7); ctx.fill(); ctx.stroke(); } }
  ctx.restore();
}

// ---------- avatares (casco visto de frente) ----------
export const AV_COLORS = ['#e63946', '#2667ff', '#ffbe0b', '#2ec4a0', '#ff7b1c', '#7b3fe4', '#ff5d8f', '#1b1b1b', '#f1f1f1', '#06d6a0', '#8d99ae', '#00b4d8',
  '#a7c957', '#c77dff', '#ffd6a5', '#40916c', '#6a040f', '#f72585',   // 12–17: añadidos el 2026-12-03
  '#3d348b', '#bc6c25', '#90e0ef', '#ffafcc', '#386641', '#ffd60a',   // 18–23
  '#ff4d6d', '#4361ee', '#4cc9f0', '#80ed99', '#fb5607', '#8338ec', '#b5838d', '#e9c46a'];   // 24–31
export const AV_PAT = 6;            // dibujos originales
export const AV_PATS = 12;          // 6 originales + 6 nuevos
const AV_OLD = 12 * AV_PAT;         // ids 0–71: 12 colores × 6 dibujos (no cambian)
export const AV_N = AV_OLD + 12 * (AV_PATS - AV_PAT) + (AV_COLORS.length - 12) * AV_PATS;   // 216, cabe en smallint/255
// id <-> (color, dibujo). Los ids viejos se conservan; lo nuevo va detrás.
export function avCol(id) { id = ((id | 0) % AV_N + AV_N) % AV_N; if (id < AV_OLD) return Math.floor(id / AV_PAT); if (id < AV_OLD + 72) return Math.floor((id - AV_OLD) / 6); return 12 + Math.floor((id - AV_OLD - 72) / AV_PATS); }
export function avPat(id) { id = ((id | 0) % AV_N + AV_N) % AV_N; if (id < AV_OLD) return id % AV_PAT; if (id < AV_OLD + 72) return AV_PAT + (id - AV_OLD) % 6; return (id - AV_OLD - 72) % AV_PATS; }
export function avId(col, pat) { if (col >= 12) return AV_OLD + 72 + (col - 12) * AV_PATS + pat; return pat < AV_PAT ? col * AV_PAT + pat : AV_OLD + col * 6 + (pat - AV_PAT); }
// Casco completo (2026-12-03, a petición del usuario): color × dibujo × color del dibujo × visera.
// Ids < 256: los de antes (se ven igual). Ids >= 256: id = 256 + ((col·18 + dibujo)·12 + acento)·6 + visera.
// Cabe en smallint (máx. 31 359). Acento 0 = automático (como antes), visera 0 = oscura (como antes).
export const AV_PAT_N = 26;
export const AV_ACC = [null, '#ffffff', '#1b1b1b', '#ffd23f', '#e63946', '#2667ff', '#2ec4a0', '#ff7b1c', '#7b3fe4', '#ff5d8f', '#00b4d8', '#d4af37',
  '#c0c0c0', '#80ed99', '#ff4d6d', '#14213d'];
export const AV_VIS = ['#1d2433', '#d4af37', '#b8c4d0', '#c1121f', '#1e4fd8', '#1a8f6a', '#ff7b1c', '#7b3fe4', '#f72585', '#050505'];
// Pegatinas (2026-12-04): 0 nada, 1 estrella, 2 rayo, 3 corazón, 4 corona, 5 dorsal 7, 6 cuernos, 7 orejas, 8 alas, 9 antena
export const AV_STK = ['Nada', 'Estrella', 'Rayo', 'Corazón', 'Corona', 'Dorsal', 'Cuernos', 'Orejas', 'Alas', 'Antena'];
// v1 (2026-12-03): 256 + ((col·18 + dibujo)·12 + acento)·6 + visera, hasta 31 359. No cambiar: hay perfiles guardados así.
// v2 (2026-12-04): 40 000 + (((col·26 + dibujo)·16 + acento)·10 + visera)·10 + pegatina. Necesita avatar integer en la BD.
const V1 = 256, V2 = 40000;
export function avDecode(id) {
  id = Math.floor(Number(id) || 0);
  if (id >= V2) {
    let r = id - V2; const stk = r % 10; r = Math.floor(r / 10);
    const vis = r % 10; r = Math.floor(r / 10);
    const acc = r % 16; r = Math.floor(r / 16);
    return { col: Math.floor(r / 26) % AV_COLORS.length, pat: r % 26, acc, vis, stk };
  }
  if (id >= V1 && id < V1 + 24 * 18 * 12 * 6) {
    let r = id - V1; const vis = r % 6; r = Math.floor(r / 6);
    const acc = r % 12; r = Math.floor(r / 12);
    return { col: Math.floor(r / 18), pat: r % 18, acc, vis, stk: 0 };
  }
  id = ((id % AV_N) + AV_N) % AV_N;
  return { col: avCol(id), pat: avPat(id), acc: 0, vis: 0, stk: 0 };
}
export function avEncode(col, pat, acc = 0, vis = 0, stk = 0) {
  if (!acc && !vis && !stk && col < 18 && pat < AV_PATS) return avId(col, pat);   // los de siempre: id viejo
  if (!stk && col < 24 && pat < 18 && acc < 12 && vis < 6) return V1 + ((col * 18 + pat) * 12 + acc) * 6 + vis;
  return V2 + ((((col * 26 + pat) * 16 + acc) * 10 + vis) * 10) + stk;
}
function avSticker(x, k, acc, col) {
  const star = (a, b, r1, r2) => { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, t = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(a + r * Math.cos(t), b + r * Math.sin(t)); } x.closePath(); x.fill(); x.stroke(); };
  x.save(); x.lineWidth = 1.5; x.strokeStyle = 'rgba(0,0,0,.45)'; x.fillStyle = acc;
  if (k === 1) star(46, 50, 7, 3);
  if (k === 2) { x.beginPath(); x.moveTo(48, 42); x.lineTo(40, 52); x.lineTo(45, 52); x.lineTo(42, 60); x.lineTo(51, 48); x.lineTo(46, 48); x.closePath(); x.fill(); x.stroke(); }
  if (k === 3) { x.fillStyle = '#ff2d55'; x.beginPath(); x.moveTo(46, 58); x.bezierCurveTo(36, 50, 40, 42, 46, 47); x.bezierCurveTo(52, 42, 56, 50, 46, 58); x.fill(); x.stroke(); }
  if (k === 4) { x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(20, 9); x.lineTo(22, 0); x.lineTo(27, 6); x.lineTo(32, -1); x.lineTo(37, 6); x.lineTo(42, 0); x.lineTo(44, 9); x.closePath(); x.fill(); x.stroke(); }
  if (k === 5) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(46, 51, 8, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#1b1b1b'; x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('7', 46, 52); }
  if (k === 6) { x.fillStyle = '#f1e3c6'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32 + s * 12, 10); x.quadraticCurveTo(32 + s * 26, 4, 32 + s * 24, -2); x.quadraticCurveTo(32 + s * 18, 6, 32 + s * 6, 7); x.closePath(); x.fill(); x.stroke(); } }
  if (k === 7) for (const s of [-1, 1]) { x.fillStyle = col; x.beginPath(); x.moveTo(32 + s * 8, 7); x.lineTo(32 + s * 20, -1); x.lineTo(32 + s * 22, 14); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ff9ebb'; x.beginPath(); x.moveTo(32 + s * 12, 8); x.lineTo(32 + s * 19, 3); x.lineTo(32 + s * 20, 11); x.closePath(); x.fill(); }
  if (k === 8) { x.fillStyle = '#ffffff'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32 + s * 27, 30); x.quadraticCurveTo(32 + s * 36, 16, 32 + s * 31, 8); x.quadraticCurveTo(32 + s * 30, 20, 32 + s * 24, 24); x.closePath(); x.fill(); x.stroke(); } }
  if (k === 9) { x.strokeStyle = '#333'; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 8); x.lineTo(48, -2); x.stroke(); x.fillStyle = '#ff2d55'; x.beginPath(); x.arc(48, -1, 3.5, 0, 7); x.fill(); }
  x.restore();
}
const avCache = new Map();
export function avatarURL(id) {
  id = Math.floor(Number(id) || 0);
  if (avCache.has(id)) return avCache.get(id);
  const D = avDecode(id);
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d'); x.scale(96 / 64, 96 / 64);
  const ci = D.col, col = AV_COLORS[ci], pat = D.pat;
  const alt = ['#ffffff', '#ffd23f', '#1b1b1b'][ci % 3 === 2 ? 2 : pat % 2];
  x.save(); x.beginPath(); x.arc(32, 33, 28, 0, 7); x.clip();
  x.fillStyle = col; x.fillRect(0, 0, 64, 64);
  x.fillStyle = D.acc ? AV_ACC[D.acc] : ['#f1f1f1', '#ffbe0b', '#ffd6a5', '#a7c957', '#90e0ef', '#ffafcc', '#ffd60a'].includes(col) ? '#e63946' : alt;
  if (pat === 1) x.fillRect(27, 0, 10, 64);
  if (pat === 2) { x.fillRect(18, 0, 6, 64); x.fillRect(40, 0, 6, 64); }
  if (pat === 3) x.fillRect(32, 0, 32, 64);
  if (pat === 4) { x.beginPath(); x.moveTo(32, 2); x.lineTo(46, 22); x.lineTo(18, 22); x.closePath(); x.fill(); }
  if (pat === 5) for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) x.fillRect(i * 8, j * 7, 8, 7);
  if (pat === 6) { x.beginPath(); x.moveTo(36, 2); x.lineTo(20, 24); x.lineTo(30, 24); x.lineTo(24, 40); x.lineTo(44, 18); x.lineTo(33, 18); x.closePath(); x.fill(); }
  if (pat === 7) { x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4.5 : 11, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(32 + r * Math.cos(a), 15 + r * Math.sin(a)); } x.closePath(); x.fill(); }
  if (pat === 8) { x.beginPath(); x.moveTo(0, 10); x.lineTo(10, 0); x.lineTo(64, 54); x.lineTo(54, 64); x.closePath(); x.fill(); }
  if (pat === 9) for (const [a, b] of [[14, 14], [32, 8], [50, 14], [8, 50], [56, 50], [32, 58], [20, 56], [44, 56]]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }
  if (pat === 10) { x.fillRect(0, 8, 64, 7); x.fillRect(0, 50, 64, 7); }
  if (pat === 11) for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(i * 14 - 4, 0); x.lineTo(i * 14 + 10, 0); x.lineTo(i * 14 + 3, 18); x.closePath(); x.fill(); }
  if (pat === 12) for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 8, j * 8, 8, 8);
  if (pat === 13) { x.lineWidth = 4; x.strokeStyle = x.fillStyle; for (const r of [5, 12]) { x.beginPath(); x.arc(32, 16, r, 0, 7); x.stroke(); } }
  if (pat === 14) { x.beginPath(); x.moveTo(8, 0); x.lineTo(32, 18); x.lineTo(56, 0); x.lineTo(56, 9); x.lineTo(32, 27); x.lineTo(8, 9); x.closePath(); x.fill(); }
  if (pat === 15) { x.beginPath(); x.moveTo(0, 14); for (let i = 0; i <= 8; i++) x.lineTo(i * 8, i % 2 ? 6 : 14); x.lineTo(64, 20); for (let i = 8; i >= 0; i--) x.lineTo(i * 8, i % 2 ? 12 : 20); x.closePath(); x.fill(); }
  if (pat === 16) { x.beginPath(); x.arc(32, 15, 11, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(37, 12, 10, 0, 7); x.fill(); }
  if (pat === 17) { x.fillRect(28, 0, 8, 64); x.fillRect(0, 12, 64, 8); }
  if (pat === 18) { x.beginPath(); x.moveTo(32, 2); x.lineTo(44, 14); x.lineTo(32, 26); x.lineTo(20, 14); x.closePath(); x.fill(); }
  if (pat === 19) for (let y = 4; y < 64; y += 10) x.fillRect(0, y, 64, 4);
  if (pat === 20) for (const [a, b] of [[16, 16], [32, 9], [48, 16]]) { x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 2.5 : 6, t = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(a + r * Math.cos(t), b + r * Math.sin(t)); } x.closePath(); x.fill(); }
  if (pat === 21) { x.beginPath(); x.moveTo(0, 0); x.lineTo(22, 32); x.lineTo(0, 64); x.closePath(); x.fill(); x.beginPath(); x.moveTo(64, 0); x.lineTo(42, 32); x.lineTo(64, 64); x.closePath(); x.fill(); }
  if (pat === 22) { for (let i = 0; i < 64; i += 10) { x.fillRect(i, 0, 2, 64); x.fillRect(0, i, 64, 2); } }
  if (pat === 23) x.fillRect(0, 0, 64, 22);
  if (pat === 24) for (const [a, b] of [[14, 12], [30, 6], [46, 12], [22, 20], [40, 20]]) { x.beginPath(); x.moveTo(a, b - 6); x.quadraticCurveTo(a + 5, b + 2, a, b + 4); x.quadraticCurveTo(a - 5, b + 2, a, b - 6); x.fill(); }
  if (pat === 25) for (const d of [-12, 12]) { x.beginPath(); x.moveTo(34 + d, 0); x.lineTo(24 + d, 16); x.lineTo(31 + d, 16); x.lineTo(26 + d, 30); x.lineTo(38 + d, 12); x.lineTo(31 + d, 12); x.closePath(); x.fill(); }
  x.restore();
  x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.arc(32, 33, 28, 0.2, Math.PI - 0.2); x.fill();
  // visera
  x.fillStyle = AV_VIS[D.vis]; x.beginPath(); x.moveTo(10, 30); x.quadraticCurveTo(32, 22, 54, 30); x.lineTo(52, 42); x.quadraticCurveTo(32, 36, 12, 42); x.closePath(); x.fill();
  x.fillStyle = 'rgba(140,200,255,.55)'; x.beginPath(); x.moveTo(14, 31); x.quadraticCurveTo(24, 27, 30, 27); x.lineTo(28, 31); x.quadraticCurveTo(20, 32, 15, 35); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(22, 15, 8, 4, -0.5, 0, 7); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.beginPath(); x.arc(32, 33, 28, 0, 7); x.stroke();
  if (D.stk) avSticker(x, D.stk, D.acc ? AV_ACC[D.acc] : '#ffd23f', col);
  const u = c.toDataURL(); avCache.set(id, u); return u;
}
