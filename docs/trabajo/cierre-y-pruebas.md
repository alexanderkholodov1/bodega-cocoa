---
estado: hecha
necesita: [las demás piezas de esta revisión]
origen: ../visitas/2026-12-15-observaciones-del-autor.md
---

# Cierre

Pruebas en Chromium, Firefox y WebKit; teléfono, teléfono de lado, tableta, portátil bajo (1463 × 746), Full HD, 2560 × 1440 y 4K; claro, oscuro y alto contraste; letra grande (se dice qué fue emulado). Spec, backlog, PRD, deuda técnica, el estado de cada archivo de `docs/trabajo/`, capturas de `img/presentacion/` y la diapositiva de compatibilidad. `npm run verificar` antes de cada subida; vista previa publicada con `export CATALOGO=…`; limpieza de servidores, navegadores y temporales.

**Hecho antes del barrido final (15 de diciembre, noche):** con letra al 150 % y alto contraste ya nada se sale a lo ancho en Chromium (teléfono, teléfono de lado, tableta, portátil): portada, funciones, pestañas del catálogo, barra de fechas, selectores del calendario y cabecera bajan de línea o se encogen. **Queda para el barrido final:** con letra al 200 % en el teléfono aún se salen unos pocos píxeles las tablas del panel (pie de tabla, línea de tiempo de la reserva, ajustes avanzados), la búsqueda de Mis reservas y las pestañas del perfil; y Firefox y WebKit no se han vuelto a probar tras estos cambios.

**Barrido final (15 de diciembre, noche):** Chromium, Firefox y WebKit en teléfono, tableta y portátil, y letra al 200 % en Chromium y Firefox: sin errores y nada se sale a lo ancho (lo último, la tarjeta de la cuenta demo en la entrada). Las historias H3.6, H4.5 y H5.8 y sus specs están escritas. Vista previa publicada.

**Criterios:** [`cabe-al-llegar`](../experiencia/cabe-al-llegar.md), [`cualquier-pantalla-y-navegador`](../experiencia/cualquier-pantalla-y-navegador.md).

## Para el cierre (2026-12-15, noche)
- Los specs y el backlog del lado del administrador (reportes, inventario y etiquetas, cuentas y contraseñas, calendario
  por colores, «Nueva reserva») no tienen todavía sus historias DADO/CUANDO/ENTONCES; el PRD ya tiene D30 a D33.
- La demostración no aplica sola las reglas del reloj (`reloj.js` lo usa el servidor): una reserva sembrada para hoy a
  las 17:00 sigue «en curso» de noche. El texto ya dice la verdad («Debías devolverla hace…»); decidir si la demo las
  aplica al cargar.
