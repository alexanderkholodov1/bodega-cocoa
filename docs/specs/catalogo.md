# Spec · Catálogo

**Historia:** H2.1 · **Reglas:** 5, 6, 8, 10 · **Código:** `studentView()`, `freeCount()`, `usable()`, `squares()` en
`prototipo/js/app.js`; artículos en `seedItems()` de `prototipo/js/data.js`

## Comportamiento

- Arriba, la fecha y hora de retiro y de devolución (horas de 08:30 a 17:20), y debajo la misma elección escrita en
  palabras («Retiro jueves 3 de diciembre de 2026, 09:00 · devolución…»), en formato de 24 horas.
- Un buscador que filtra por nombre y área del artículo, sin distinguir mayúsculas, y fichas de categoría: Todo,
  Cámaras, Audio, Soporte y estabilización, Realidad virtual, Cables y accesorios, Espacios.
- Cada tarjeta muestra foto (o «Foto de la bodega, pronto»), nombre, área y disponibilidad para las fechas elegidas:
  - **Equipo con unidades o ítem por cantidad:** `freeCount()` = unidades utilizables (sin las que están en
    mantenimiento o dañadas) menos las apartadas por reservas en revisión, aprobadas, en curso o vencidas que se
    cruzan con las fechas. Hasta 10 unidades se dibujan como cuadros; más de 10, como una barra.
  - **Espacio:** «Libre en ese horario» u «Ocupado en ese horario»; el laboratorio cuenta sus 16 computadoras.
  - **Solo profesores:** para un estudiante, el aviso «Lo reservan los profesores…» en lugar del botón.
- Cambiar una fecha recalcula todas las tarjetas al instante y vuelve a validar la reserva en armado.

## Verificación

- Meta Quest 2 tiene 17 unidades, una en mantenimiento (QST-09) y una dañada (QST-14): nunca muestra más de 15 libres.
- Buscar «zoom» deja solo la Grabadora Zoom H6.
- Con la cuenta de estudiante, el Estudio de TV y la Sala de sonido no tienen botón de añadir; con la de profesor, sí.
