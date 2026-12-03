# Ranura

Juego de carreras para móvil en el navegador, con un solo dedo: mantener para acelerar y soltar para frenar. Versión 2 (2026-12-02), rehecha a partir de dos TikToks del juego real que pasó el usuario. La cámara sigue al vehículo por un mundo grande de islas low-poly. Los circuitos se cruzan consigo mismos con puentes. Mapa del día: uno distinto cada día, cambia a las 00:00 hora de España (`js/maps.js`); cada día tiene su clasificación, que se guarda para siempre, y al cerrarse da copas. 2 vueltas, fantasmas, monedas, XP, medallas, copas, regalos y un garaje de 48 vehículos.

Es un juego original, inspirado en la mecánica de "Race Time" (PeopleFun, ya cerrado). No copia su nombre, sus gráficos, sus circuitos ni sus vehículos (los del original incluyen marcas ajenas; los nuestros son propios).

## Regla fija del usuario: nunca perder resultados ni clasificaciones
El usuario lo pidió el 2026-12-03, para ahora y para cualquier cambio futuro.
- Nunca borrar, vaciar ni reiniciar `scores`/`players` salvo que el usuario lo pida expresamente para filas concretas, ni cambiar lo que genera el mapa de un día ya jugado en `js/maps.js`.
- No subir de versión la clave de localStorage (`ranura.v2`) sin migrar `pb`, `hist`, monedas, garaje, etc.
- Antes de tocar el esquema o la física: copia de `scores` + `players` en `backups/scores-AAAA-MM-DD.json` (no se sube a git, lleva ids). Las migraciones del esquema solo añaden o renombran, nunca borran filas.
- Si un cambio de física o de circuito pudiera dejar los récords viejos fuera de lugar, se mantienen igual y se avisa al usuario antes de hacerlo.

## Estructura
- `index.html`: toda la interfaz y el CSS. Paneles: inicio (barra con el mapa del día y cuenta atrás hasta medianoche, burbujas de clasificación con cintas Maestro/Pro, botones laterales), HUD, registro con casco, resultados, garaje, perfil, tabla completa con pestañas Hoy + días anteriores (los anteriores solo se miran), ajustes, rival (correr contra fantasma / ver repetición) y mensajes.
- `js/maps.js`: calendario de mapas. `today()` = fecha en Europe/Madrid (`?day=YYYY-MM-DD` la fuerza para pruebas). `trackId(día)`: el 2026-12-03 es `m1` (el mapa que todos probaron, con sus récords); el resto `dYYYYMMDD` (= `scores.track`; el SQL `day_track` hace lo mismo). Del 4 al 8 de diciembre se reutilizan los trazados de los antiguos mapas fijos (Cañón Rojo, Arboleda Ocre, Pinar del Lago, Isla Coral, Cráter Ígneo) con id nuevo y tabla vacía; desde el 9, semilla = fecha y tamaño Pro. `FROM` guarda el intento de generación que funciona para cada día hasta el 2027-12-31 (2 cifras base 36); más allá se busca en el momento (unos 0,7 s). No tocar nada de un día ya jugado. Las filas viejas de `m2`–`m6` (de cuando hubo mapas fijos, 2026-12-03 por la tarde) se quedan en la BD sin mostrarse.
- `js/track.js`: generación. Formas base (`loop`, `eight`, `limacon`, `wave`, `knot`), con una forma por semilla y vuelta a `loop` si falla. Se suaviza en una malla de 12 u y se interpola fino (DS = 2). `findCrossings` acepta solo cruces limpios en X (ángulo ≥ 0,85 rad) y rechaza tramos paralelos demasiado cerca. Cada cruce genera un puente (`t.bridges`, rango de índices) y `onBridge(t, s)` dice si un punto está encima. Tamaños en `SIZE`.
- `js/physics.js`: física a 240 Hz (mismo modelo que la v1, reescalado). Parámetros en `P`: VMAX 620, G 1050, etc. Bot y `simulateBot`.
  - Modo libre (`t.free = true`, activo en todos los días desde el 2026-12-03 por la tarde, a petición del usuario con un vídeo de Race Time): el coche va por los 3 carriles. Con gas y agarre mantiene su carril; si se pasa de agarre se abre hacia fuera; al soltar en curva se cierra hacia dentro (`TUCK`, `LAT` de inercia, `EDGE`). Sin derrape no pasa de W−EDGE. Antes de activarlo se comprobó con un optimizador (scratchpad opt.mjs) que el mejor tiempo posible en m1 no cambia (≈19.21 s en ambos modos), así que los récords de ese día siguen siendo justos. El modo clásico (vuelta al carril central) sigue en el código.
- `js/world.js`: temas (6), islas (manchas de tierra a lo largo de la pista + rellenos), acantilados (la tierra desplazada hacia el sur), vegetación low-poly, suelo en trozos de CH = 320 u cacheados (`Ground`, máx. 48), puentes dibujados en cada fotograma y pórtico con semáforo.
- `js/vehicles.js`: 8 categorías × 6 vehículos (`VEH`, el id es el índice y se guarda en `scores.car`). Son solo estéticos, todos corren igual. Los de precio -1 solo salen en la ruleta. Cada uno tiene su estela (smoke, dust, wake, contrail, flame, spark, rainbow, bubbles). Avatares de casco: 12 colores × 6 dibujos, id = color·6 + dibujo.
- `js/main.js`: bucle, cámara con mirada adelantada, entidades encima o debajo de los puentes, estelas y marcas, fantasmas y repeticiones, economía y pantallas. Datos en localStorage `ranura.v2`, que migra id, secreto y nombre de `ranura.v1`.
- `js/net.js` + `js/config.js`: Supabase por REST/RPC.
- `supabase/schema.sql`: tablas `players` y `scores` (con `avatar`), y las RPC `register_player(id, secret, name, avatar)`, `submit_score(id, secret, track, time, car, avatar, ghost)` y `player_rank`.

## Economía (todo local en localStorage)
- Medallas por mapa del día, según el tiempo del bot perfecto: Maestro ≤ bot×1,05, Pro ≤ bot×1,17, Novato al terminar. La primera vez que consigues cada una da 10, 25 o 50 monedas. Cada carrera da 5 monedas más y 20 XP + 10 por nivel de medalla.
- Copas al cerrarse cada día (`settleTournaments`, al abrir el juego o a medianoche): 1.º 500, 2.º 300, 3.º 200, top 10 % 100 y el resto 25 monedas. `store.hist[id]` lleva `day`; las entradas sin día (m2–m6 antiguos) se marcan `final`.
- Regalo cada 3 h (40–120 monedas). Ruleta: 100 monedas por un vehículo al azar que no tengas. Precios de 150 a 600.
- Se empieza con 150 monedas y 2 vehículos.

## Desarrollo
- Servir con `python -m http.server` (usa módulos ES).
- `?auto` conduce con el bot (para pruebas; nunca envía tiempos).
- Prueba de punta a punta: playwright-core con el Chrome instalado, vista 390×844 y supabase.co bloqueado (`page.route(...abort)`).
- Despliegue: GitHub Pages (https://merawee.github.io/ranura/), repo Merawee/ranura, rama main.
- Supabase: proyecto propio "ranura" (ref nphijuaqzhuhkxcqlgxx, org Mera), contraseña de la BD en `.env.local`. No mezclar con otros proyectos (instrucción del usuario). Se pausó aiddocs para liberar la plaza gratis.

## Estado (2026-12-03)
- 2026-12-03 (tarde): vuelta al mapa del día, a petición del usuario (los mapas fijos se quitaron). Se borraron, a petición suya, los récords de "merawe" dejando solo el mejor de "mera…" (Merayou, m1); copia previa en `backups/scores-2026-12-03b.json`.
- 2026-12-03: al cruzar la meta final suena `sonidos/meta.mp3` ("HUS HUS HUS" recortado del TikTok del usuario; al descarrilar se queda el ruido sintetizado, decisión del usuario).
- 2026-12-03: el coche va siempre por el carril central y vuelve a él tras derrapar (antes parecía cambiar de carril solo).
- Versión 2 publicada el 2026-12-03 (commit b842d41) con el esquema nuevo aplicado. Probada en local y en la web publicada contra el Supabase real (registro, envío y tabla). Los datos de prueba `Zz*` están borrados.
- Pendiente: que el usuario la pruebe en su móvil y ajustar el tacto (parámetros en `P` de `js/physics.js`) y los umbrales de medalla (`th3`/`th2` en `getT`).
- Límite conocido: el tiempo lo calcula el cliente. El servidor solo valida rangos, que el mapa sea el del día en España (con 15 min de margen tras medianoche para el de ayer) y el tamaño del fantasma. Mejora posible: volver a simular el fantasma en el servidor.
- Para probar la física sin navegador: importar `js/track.js` y `js/physics.js` desde Node (`type: module`).
- Para cambiar el esquema: editar `supabase/schema.sql` y ejecutarlo con la Management API (`POST /v1/projects/<ref>/database/query`, con el token de `~/.supabase/access-token`).
