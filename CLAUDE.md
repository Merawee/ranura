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

## Estado (2026-12-02)
- Versión 1 publicada y probada de principio a fin en un móvil simulado (Chrome headless con playwright-core) contra el Supabase real. Los datos de prueba (`Zz*`) están borrados.
- Pendiente: probarlo en un móvil de verdad y ajustar el tacto con el usuario. Los parámetros están en `P` de `js/physics.js`: VMAX, ACC, BRAKE, DRAG, G, SLIDE y CREEP.
- Límite conocido: el tiempo lo calcula el cliente. El servidor solo valida rangos, el día y el tamaño del fantasma, así que alguien con conocimientos técnicos podría enviar un tiempo falso. Mejora posible: volver a simular el fantasma en el servidor.
- Para probar la física sin navegador: importar `js/track.js` y `js/physics.js` desde Node (el paquete es `type: module`). `simulateBot` da el tiempo objetivo.
- Para cambiar el esquema: editar `supabase/schema.sql` y ejecutarlo con la Management API (`POST /v1/projects/<ref>/database/query`, con el token de `~/.supabase/access-token`).
