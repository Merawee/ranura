# Ranura

Juego de carreras para móvil en el navegador, con un solo dedo: mantener para acelerar y soltar para frenar. Versión 2 (2026-12-02), rehecha a partir de dos TikToks del juego real que pasó el usuario. La cámara sigue al vehículo por un mundo grande de islas low-poly. Los circuitos se cruzan consigo mismos con puentes. Torneo diario Sprint + Pro (semilla = fecha UTC), 2 vueltas, fantasmas, monedas, XP, medallas, copas, regalos y un garaje de 48 vehículos.

Es un juego original, inspirado en la mecánica de "Race Time" (PeopleFun, ya cerrado). No copia su nombre, sus gráficos, sus circuitos ni sus vehículos (los del original incluyen marcas ajenas; los nuestros son propios).

## Estructura
- `index.html`: toda la interfaz y el CSS. Paneles: inicio (barra de torneo con cuenta atrás, pestañas Sprint/Pro, burbujas de clasificación con cintas Maestro/Pro, botones laterales), HUD, registro con casco, resultados, garaje, perfil, tabla completa, ajustes, rival (correr contra fantasma / ver repetición) y mensajes.
- `js/track.js`: generación. Formas base (`loop`, `eight`, `limacon`, `wave`, `knot`), con una forma por día y vuelta a `loop` si falla. Se suaviza en una malla de 12 u y se interpola fino (DS = 2). `findCrossings` acepta solo cruces limpios en X (ángulo ≥ 0,85 rad) y rechaza tramos paralelos demasiado cerca. Cada cruce genera un puente (`t.bridges`, rango de índices) y `onBridge(t, s)` dice si un punto está encima. Tamaños en `SIZE`.
- `js/physics.js`: física a 240 Hz (mismo modelo que la v1, reescalado). Parámetros en `P`: VMAX 620, G 1050, etc. Bot y `simulateBot`.
- `js/world.js`: temas (6), islas (manchas de tierra a lo largo de la pista + rellenos), acantilados (la tierra desplazada hacia el sur), vegetación low-poly, suelo en trozos de CH = 320 u cacheados (`Ground`, máx. 48), puentes dibujados en cada fotograma y pórtico con semáforo.
- `js/vehicles.js`: 8 categorías × 6 vehículos (`VEH`, el id es el índice y se guarda en `scores.car`). Son solo estéticos, todos corren igual. Los de precio -1 solo salen en la ruleta. Cada uno tiene su estela (smoke, dust, wake, contrail, flame, spark, rainbow, bubbles). Avatares de casco: 12 colores × 6 dibujos, id = color·6 + dibujo.
- `js/main.js`: bucle, cámara con mirada adelantada, entidades encima o debajo de los puentes, estelas y marcas, fantasmas y repeticiones, economía y pantallas. Datos en localStorage `ranura.v2`, que migra id, secreto y nombre de `ranura.v1`.
- `js/net.js` + `js/config.js`: Supabase por REST/RPC.
- `supabase/schema.sql`: tablas `players` y `scores` (con `avatar`), y las RPC `register_player(id, secret, name, avatar)`, `submit_score(id, secret, track, time, car, avatar, ghost)` y `player_rank`.

## Economía (todo local en localStorage)
- Medallas por circuito y día, según el tiempo del bot perfecto: Maestro ≤ bot×1,05, Pro ≤ bot×1,17, Novato al terminar. La primera vez que consigues cada una da 10, 25 o 50 monedas. Cada carrera da 5 monedas más y 20 XP + 10 por nivel de medalla.
- Copas al cerrar el torneo (`settleTournaments`, al abrir el juego un día posterior): 1.º 500, 2.º 300, 3.º 200, top 10 % 100 y el resto 25 monedas.
- Regalo cada 3 h (40–120 monedas). Ruleta: 100 monedas por un vehículo al azar que no tengas. Precios de 150 a 600.
- Se empieza con 150 monedas y 2 vehículos.

## Desarrollo
- Servir con `python -m http.server` (usa módulos ES).
- `?day=YYYY-MM-DD` fuerza el circuito de un día. `?auto` conduce con el bot (para pruebas; nunca envía tiempos).
- Prueba de punta a punta: playwright-core con el Chrome instalado, vista 390×844 y supabase.co bloqueado (`page.route(...abort)`).
- Despliegue: GitHub Pages (https://merawee.github.io/ranura/), repo Merawee/ranura, rama main.
- Supabase: proyecto propio "ranura" (ref nphijuaqzhuhkxcqlgxx, org Mera), contraseña de la BD en `.env.local`. No mezclar con otros proyectos (instrucción del usuario). Se pausó aiddocs para liberar la plaza gratis.

## Estado (2026-12-02)
- Versión 2 publicada el 2026-12-03 (commit b842d41) con el esquema nuevo aplicado. Probada en local y en la web publicada contra el Supabase real (registro, envío y tabla). Los datos de prueba `Zz*` están borrados.
- Pendiente: que el usuario la pruebe en su móvil y ajustar el tacto (parámetros en `P` de `js/physics.js`) y los umbrales de medalla (`th3`/`th2` en `getT`).
- Límite conocido: el tiempo lo calcula el cliente. El servidor solo valida rangos, el día y el tamaño del fantasma. Mejora posible: volver a simular el fantasma en el servidor.
- Para probar la física sin navegador: importar `js/track.js` y `js/physics.js` desde Node (`type: module`).
- Para cambiar el esquema: editar `supabase/schema.sql` y ejecutarlo con la Management API (`POST /v1/projects/<ref>/database/query`, con el token de `~/.supabase/access-token`).
