---
estado: pendiente
necesita: [las demás piezas de esta revisión]
origen: ../visitas/2026-12-15-observaciones-del-autor.md
---

# Cierre

Pruebas en Chromium, Firefox y WebKit; teléfono, teléfono de lado, tableta, portátil bajo (1463 × 746), Full HD, 2560 × 1440 y 4K; claro, oscuro y alto contraste; letra grande (se dice qué fue emulado). Spec, backlog, PRD, deuda técnica, el estado de cada archivo de `docs/trabajo/`, capturas de `img/presentacion/` y la diapositiva de compatibilidad. `npm run verificar` antes de cada subida; vista previa publicada con `export CATALOGO=…`; limpieza de servidores, navegadores y temporales.

**Hecho antes del barrido final (15 de diciembre, noche):** con letra al 150 % y alto contraste ya nada se sale a lo ancho en Chromium (teléfono, teléfono de lado, tableta, portátil): portada, funciones, pestañas del catálogo, barra de fechas, selectores del calendario y cabecera bajan de línea o se encogen. **Queda para el barrido final:** con letra al 200 % en el teléfono aún se salen unos pocos píxeles las tablas del panel (pie de tabla, línea de tiempo de la reserva, ajustes avanzados), la búsqueda de Mis reservas y las pestañas del perfil; y Firefox y WebKit no se han vuelto a probar tras estos cambios.

**Criterios:** [`cabe-al-llegar`](../experiencia/cabe-al-llegar.md), [`cualquier-pantalla-y-navegador`](../experiencia/cualquier-pantalla-y-navegador.md).
