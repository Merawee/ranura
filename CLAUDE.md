# Ranura

Juego de carreras para móvil en el navegador, con un solo dedo: mantener para acelerar y soltar para frenar. Vista cenital tipo scalextric con 3 carriles, 2 vueltas contrarreloj y un circuito nuevo cada día (Sprint y Pro, generados con semilla a partir de la fecha UTC). Tabla de récords diaria y fantasmas.

Es un juego original, inspirado en la mecánica de "Race Time" (PeopleFun, ya cerrado). No copia su nombre, sus gráficos ni sus circuitos.

## Estructura
- `index.html`: interfaz y CSS (fichas: registro, menú, resultado, récords, garaje).
- `js/track.js`: generación del circuito (Catmull-Rom, suavizado hasta radio mínimo, comprobación de cruces) y muestreo `sample/worldAt`.
- `js/physics.js`: física a paso fijo de 240 Hz. Derrape hacia fuera si `v²·κ > G`, deriva hacia dentro despacio en curva y salida si `|d| > W+3`. Incluye el bot (tiempo objetivo para desbloquear el Pro y rival CPU).
- `js/render.js`: escenario estático por temas (6 temas), coches y pianos.
- `js/main.js`: bucle, entrada, fantasmas (`[s,d]` a 30 Hz), interfaz y flujo online.
- `js/net.js` + `js/config.js`: Supabase por REST/RPC. Si `config.js` está vacío, el juego funciona sin conexión.
- `supabase/schema.sql`: tablas `players` y `scores`, y las RPC `register_player`, `submit_score` y `player_rank`. La identidad es un uuid más un secreto guardados en localStorage.

## Desarrollo
- Servir con `python -m http.server` (usa módulos ES).
- `?day=YYYY-MM-DD` fuerza el circuito de un día (para depurar).
- Despliegue: GitHub Pages (https://merawee.github.io/ranura/), repo Merawee/ranura, rama main.
- Supabase: proyecto propio "ranura" (ref nphijuaqzhuhkxcqlgxx, org Mera), contraseña de la BD en `.env.local`. No mezclar con otros proyectos (instrucción del usuario). Se pausó aiddocs para liberar la plaza gratis.
