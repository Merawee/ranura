// Canal en directo de Supabase Realtime (broadcast) sin la librería de Supabase: un WebSocket con el
// protocolo de Phoenix. Lo usa la carrera online (2026-12-08) para pasarse las posiciones de los coches.
// Si se corta, se reconecta solo. Nada de esto pasa por la base de datos.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js?v=20261218a';

export function channel(name, onMsg) {
  const topic = 'realtime:' + name;
  let ws = null, ref = 0, hb = 0, closed = false, joined = false;
  const raw = (t, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref) })); };
  function open() {
    if (closed) return;
    try { ws = new WebSocket(SUPABASE_URL.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + SUPABASE_KEY + '&vsn=1.0.0'); } catch { setTimeout(open, 2000); return; }
    ws.onopen = () => {
      raw(topic, 'phx_join', { config: { broadcast: { self: false }, presence: { key: '' }, private: false }, access_token: SUPABASE_KEY });
      hb = setInterval(() => raw('phoenix', 'heartbeat', {}), 25000);
    };
    ws.onmessage = (m) => {
      let d; try { d = JSON.parse(m.data); } catch { return; }
      if (d.topic !== topic) return;
      if (d.event === 'phx_reply' && d.payload && d.payload.response && d.payload.status) { if (!joined) joined = d.payload.status === 'ok'; }
      else if (d.event === 'broadcast' && d.payload) { try { onMsg(d.payload.event, d.payload.payload || {}); } catch {} }
    };
    ws.onclose = () => { clearInterval(hb); joined = false; if (!closed) setTimeout(open, 1500); };
    ws.onerror = () => {};
  }
  open();
  return {
    send(event, payload) { if (joined) raw(topic, 'broadcast', { type: 'broadcast', event, payload }); },
    close() { closed = true; clearInterval(hb); try { ws && ws.close(); } catch {} },
  };
}
