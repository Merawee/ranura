// Mapas fijos. Cada uno tiene su clasificación para siempre (scores.track = id).
// seed + mode generan siempre el mismo circuito y el mismo tema; `from` es el
// intento de generación que funcionó (solo acelera, no cambia el resultado).
// No cambiar seed/mode/from de un mapa publicado: invalidaría sus récords y fantasmas.
export const MAPS = [
  { id: 'm1', seed: '2026-12-03', mode: 'sprint', from: 69 },  // Cumbre Helada (nieve, ocho)
  { id: 'm2', seed: '2026-12-03', mode: 'pro', from: 0 },      // Cañón Rojo (desierto)
  { id: 'm3', seed: 'mapa-20', mode: 'pro', from: 1 },         // Arboleda Ocre (otoño)
  { id: 'm4', seed: 'mapa-3', mode: 'pro', from: 97 },         // Pinar del Lago (bosque)
  { id: 'm5', seed: 'mapa-11', mode: 'pro', from: 0 },         // Isla Coral (trópico)
  { id: 'm6', seed: 'mapa-10', mode: 'pro', from: 30 },        // Cráter Ígneo (volcán)
];
export const mapById = (id) => MAPS.find((m) => m.id === id);
// Antiguos ids diarios que pasan a ser mapas fijos
export const LEGACY = { '2026-12-03-sprint': 'm1', '2026-12-03-pro': 'm2' };
