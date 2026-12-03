// Calcula el robot perfecto de un mapa fuera del hilo principal (ver robot.js)
import { buildTrack } from './track.js';
import { optimizeRobot } from './robot.js';
self.onmessage = (e) => {
  const { seed, mode, from, ms } = e.data;
  try {
    const t = buildTrack(seed, mode, from); t.free = true;
    const r = optimizeRobot(t, ms || 40000);
    self.postMessage(r.crashes ? null : { time: r.time, ghost: r.ghost });
  } catch { self.postMessage(null); }
};
