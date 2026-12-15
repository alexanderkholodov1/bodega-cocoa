# Spec · Ficha del artículo con calendario

**Alcance:** §3.4 · **Trabajo:** [`catalogo`](../trabajo/catalogo.md) · **Código:** `ficha()`, `elegirDia()` en
`prototipo/js/admin.js`; el calendario en `prototipo/js/disponibilidad.js` (el mismo de la página del artículo del
administrador); el botón «Ver ficha y fechas» de cada tarjeta del catálogo

## Comportamiento

- Muestra la foto (o el ícono dibujado), el área y el tipo (de un espacio: «Espacio» y quién lo reserva), la
  descripción, lo que incluye y cuántas unidades están libres para las fechas de la reserva en armado.
- **Calendario de las próximas cuatro semanas, de lunes a viernes,** como tabla de verdad: una fila por semana, el mes
  escrito donde cambia, hoy con borde rojo y los días pasados apagados. Si hoy es sábado o domingo, empieza el lunes
  siguiente. Cada día cuenta el horario de la bodega (08:30 a 17:20) y dice cuántas unidades quedan («3 de 4»), o si
  un espacio está libre u ocupado; las computadoras de un laboratorio se cuentan una a una. Borde negro todo libre,
  rayado quedan algunas, borde rojo sin cupo (siempre con el número escrito), con su leyenda.
- Tocar un día elige ese día de 09:00 a 17:00, añade el artículo a la reserva y vuelve al catálogo. Los días que ya
  no se pueden pedir (menos de 2 horas de aviso) o sin cupo están desactivados.
- En la página del artículo del administrador, el mismo calendario: tocar un día abre ese día en el Calendario.

## Verificación

- Abrir la ficha de un espacio: el calendario tiene 4 filas y las columnas lun, mar, mié, jue, vie; tocar un día
  libre deja el espacio en la reserva con esas fechas y lo dice abajo.
- En la página de un artículo del inventario, los días son enlaces al calendario de ese día.
